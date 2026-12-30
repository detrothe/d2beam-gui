// Wandernde Last (V4.9.0): Kasten mit Abspielknopf, Regler und wachsender Einflusslinie, dazu Last und Zustandslinie im Tab Ergebnisse.
// Das System zeichnet grafik.ts auf die Zeichenfläche. Was sich mit der Last bewegt, liegt als SVG darüber, darum wird je Bild nur diese
// Schicht neu gezeichnet. rechnen.ts und grafik.ts melden sich mit ihren Aufrufen an, dieses Modul lädt beide nicht.
import { msg, str } from '@lit/localize'
import { FACHWERK, System } from './globals'
import { alertdialog } from './confirm_dialog'
import { einfluss_stellen, eta_text } from './einfluss_ausgabe'
import { einfluss_liste, stab_text, type TEinflussStabPlan, type TLastrichtung } from './einflusslinien'
import { mit_sanduhr } from './sanduhr'
import type { CTrans } from './trans'
import { myFormat } from './utility'
import { set_wander_lauf, set_wanderlast, wander_planen, wander_richtung, wander_wert, wanderlast, type TWanderStab, type TWanderlast } from './wanderlast'

type TLinie = 'M' | 'V' | 'N' | 'w'                       // w = Biegelinie

const FARBE_POSITIV = '#00AEFF'
const FARBE_NEGATIV = '#FF0000'
const FARBE_LAST = '#ba0000'
const FARBE_WERT = '#7a00a8'
const FARBE_ETA = '#0b4d0b'
const DAUER = [5, 10, 20, 40]                             // s

let rechnen_aufruf: () => Promise<string> = () => { throw new Error('wanderlast_anzeige: rechnen.ts ist nicht angemeldet') }
let grafik_aufrufe: { zeichnen: () => void, ansicht_merken: () => () => void, lastfall: () => number, lastrichtung: () => TLastrichtung } | null = null

export function set_wander_rechnen(fn: () => Promise<string>) { rechnen_aufruf = fn }
export function set_wander_grafik_aufrufe(aufrufe: NonNullable<typeof grafik_aufrufe>) { grafik_aufrufe = aufrufe }

let offen = false                                         // Kasten sichtbar
let rechnet = false                                       // eigener Lauf und die gewöhnliche Rechnung danach
let stelle = 0                                            // Index in stellungen
let weg_gewaehlt = 0
let linie_gewaehlt: TLinie = 'M'
let linie_fuer = -1                                       // Einflusslinie, für die die Vorauswahl gesetzt wurde
let spielt = false
let dauer = 10
let start_zeit = 0.0
let start_s = 0.0
let tr: CTrans | null = null
let slmax = 1.0
let faktor = 1.0
let groesste: Record<string, number> = {}                 // größter Betrag je Linie über alle Laststellungen, fester Maßstab
let eta: number[] = []                                    // Werte der gewählten Einflusslinie in allen Laststellungen

//---------------------------------------------------------------------------------------------------------------
function grafik() {
    //-----------------------------------------------------------------------------------------------------------
    if (grafik_aufrufe === null) throw new Error('wanderlast_anzeige: grafik.ts ist nicht angemeldet')
    return grafik_aufrufe
}

//---------------------------------------------------------------------------------------------------------------
function element(id: string): HTMLElement | null {
    //-----------------------------------------------------------------------------------------------------------
    return document.getElementById('id_haupt')?.shadowRoot?.getElementById(id) ?? null
}

//---------------------------------------------------------------------------------------------------------------
export function wander_offen(): boolean {
    //-----------------------------------------------------------------------------------------------------------
    return offen
}

//---------------------------------------------------------------------------------------------------------------
export function wander_schliessen() {
    //-----------------------------------------------------------------------------------------------------------
    // Kasten und bewegte Schicht weg, Ergebnis verwerfen: Knopf ✕, neue Rechnung, neue Eingabe
    if (rechnet) return
    offen = false
    spielt = false
    linie_fuer = -1
    set_wanderlast(null)
    element('id_wander_box')?.remove()
    element('id_wander_bild')?.remove()
}

//---------------------------------------------------------------------------------------------------------------
export async function wander_starten(weg_nr = weg_gewaehlt): Promise<void> {
    //-----------------------------------------------------------------------------------------------------------
    // Knopf „Wandernde Last“: rechnen und den Kasten öffnen
    if (rechnet) return
    const zeichnen = await mit_sanduhr('id_tab-grafik', true, () => lauf(weg_nr), false)
    if (zeichnen) grafik().zeichnen()
}

//---------------------------------------------------------------------------------------------------------------
async function lauf(weg_nr: number): Promise<boolean> {
    //-----------------------------------------------------------------------------------------------------------
    spielt = false
    const zurueck = grafik().ansicht_merken()
    if (element('rechnen')?.getAttribute('variant') === 'primary') {        // Eingabe geändert: erst die Einflusslinien
        const status = await rechnen_aufruf()
        if (status !== 'ok') return false
    }
    const plan = wander_planen(grafik().lastrichtung(), weg_nr)
    if (plan === null) {
        zurueck()
        alertdialog('ok', msg('In dieser Richtung fährt die Last über keinen Stab. Wähle eine andere Lastrichtung.'))
        return offen
    }

    rechnet = true
    set_wanderlast(null)
    try {
        set_wander_lauf(plan)
        try {
            await rechnen_aufruf()                         // übernimmt die Zustandslinien mit wander_auslesen()
        } finally {
            set_wander_lauf(null)
        }
        await rechnen_aufruf()                             // Einflusslinien wieder herstellen
    } finally {
        rechnet = false
    }
    zurueck()
    if (wanderlast === null) {
        alertdialog('ok', msg('Die wandernde Last konnte nicht gerechnet werden.'))
        return offen
    }
    weg_gewaehlt = plan.weg_nr
    stelle = 0
    offen = true
    groesste = groesste_werte(wanderlast)
    kasten_bauen()
    return true
}

//---------------------------------------------------------------------------------------------------------------
function groesste_werte(w: TWanderlast): Record<string, number> {
    //-----------------------------------------------------------------------------------------------------------
    const g: Record<string, number> = { N: 0.0, V: 0.0, M: 0.0, w: 0.0 }
    for (const stab of w.staebe) {
        for (const name of ['N', 'V', 'M'] as const) {
            for (const feld of stab.werte[name]) {
                for (const wert of feld) g[name] = Math.max(g[name], Math.abs(wert))
            }
        }
        for (let lf = 0; lf < stab.werte.u.length; lf++) {
            for (let i = 0; i < stab.x.length; i++) g.w = Math.max(g.w, Math.hypot(stab.werte.u[lf][i], stab.werte.w[lf][i]))
        }
    }
    return g
}

//---------------------------------------------------------------------------------------------------------------
function passt(): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // gehört das Ergebnis zur gewählten Lastrichtung?
    return wanderlast !== null && wanderlast.art === grafik().lastrichtung()
}

//---------------------------------------------------------------------------------------------------------------
export function wander_zeichnen(tr_neu: CTrans, slmax_neu: number, faktor_neu: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Aufruf am Ende von drawsystem(): neue Einflusslinie, Zoom, Verschiebung, Skalierung
    if (!offen) return
    tr = tr_neu
    slmax = slmax_neu
    faktor = faktor_neu
    const nr = grafik().lastfall() - 1
    const linie = einfluss_liste[nr]
    if (!linie) return
    if (linie_fuer !== nr) {                               // Vorauswahl passend zur gesuchten Größe
        linie_fuer = nr
        linie_gewaehlt = 'w'
        if (linie.groesse === 'N' || linie.groesse === 'V' || linie.groesse === 'M') linie_gewaehlt = linie.groesse
        const wahl = element('id_wander_linie') as HTMLSelectElement | null
        if (wahl) wahl.value = linie_gewaehlt
    }
    eta = []
    if (passt()) eta = wanderlast!.stellungen.map((s) => wander_wert(wanderlast!, linie, s))
    const kopf = element('id_wander_kopf')
    if (kopf) kopf.textContent = msg('Wandernde Last') + ': ' + linie.name
    bild_zeichnen()
}

//---------------------------------------------------------------------------------------------------------------
function kasten_bauen() {
    //-----------------------------------------------------------------------------------------------------------
    element('id_wander_box')?.remove()
    const w = wanderlast!
    const box = document.createElement('div')
    box.id = 'id_wander_box'
    let linien = `<option value="M">${msg('Momentenlinie')}</option><option value="V">${msg('Querkraftlinie')}</option>`
    if (System === FACHWERK) linien = ''
    linien += `<option value="N">${msg('Normalkraftlinie')}</option><option value="w">${msg('Biegelinie')}</option>`
    let wege = ''
    for (let i = 0; i < w.wege.length; i++) wege += `<option value="${i}">${msg(str`Fahrweg: Stab ${w.wege[i]}`)}</option>`
    box.innerHTML = `
        <div class="wander_kopf"><span id="id_wander_kopf"></span><button id="id_wander_zu" type="button" title="${msg('Schließen')}">✕</button></div>
        <div class="wander_zeile">
          <button id="id_wander_spielen" type="button" title="${msg('Abspielen bzw. anhalten')}">▶</button>
          <input id="id_wander_regler" type="range" min="0" max="${w.stellungen.length - 1}" step="1" value="0" title="${msg('Stellung der Last, du kannst die Last auch im Bild ziehen')}">
          <select id="id_wander_dauer" title="${msg('Dauer des Abspielens')}">${DAUER.map((d) => `<option value="${d}">${d} s</option>`).join('')}</select>
        </div>
        <div class="wander_zeile">
          <select id="id_wander_linie" title="${msg('Zustandslinie am System')}">${linien}</select>
          <select id="id_wander_weg" title="${msg('Stäbe, über die die Last fährt')}">${wege}</select>
        </div>
        <div id="id_wander_text"></div>
        <div id="id_wander_kurve"></div>`
    element('id_grafik')?.appendChild(box)

    const dauer_wahl = element('id_wander_dauer') as HTMLSelectElement
    dauer_wahl.value = String(dauer)
    dauer_wahl.addEventListener('change', () => {
        dauer = Number(dauer_wahl.value)
        zeit_setzen()
    })
    const linie_wahl = element('id_wander_linie') as HTMLSelectElement
    linie_wahl.value = linie_gewaehlt
    linie_wahl.addEventListener('change', () => {
        linie_gewaehlt = linie_wahl.value as TLinie
        bild_zeichnen()
    })
    const weg_wahl = element('id_wander_weg') as HTMLSelectElement
    weg_wahl.value = String(w.weg_nr)
    if (w.wege.length < 2) weg_wahl.style.display = 'none'
    weg_wahl.addEventListener('change', () => void wander_starten(Number(weg_wahl.value)))
    const regler = element('id_wander_regler') as HTMLInputElement
    regler.addEventListener('input', () => {
        spielt = false
        stelle_setzen(Number(regler.value))
    })
    element('id_wander_spielen')!.addEventListener('click', () => void spielen_umschalten())
    element('id_wander_zu')!.addEventListener('click', () => {
        wander_schliessen()
        grafik().zeichnen()
    })
    kasten_verschiebbar(box)
}

//---------------------------------------------------------------------------------------------------------------
function kasten_verschiebbar(box: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------
    // Ziehen an der Kopfzeile, der Kasten bleibt in der Grafik
    const kopf = box.querySelector('.wander_kopf') as HTMLDivElement
    let dx = 0.0
    let dy = 0.0
    let zieht = false
    kopf.addEventListener('pointerdown', (ev) => {
        if ((ev.target as HTMLElement).id === 'id_wander_zu') return
        ev.preventDefault()
        dx = ev.clientX - box.offsetLeft
        dy = ev.clientY - box.offsetTop
        zieht = true
        kopf.setPointerCapture(ev.pointerId)
    })
    kopf.addEventListener('pointermove', (ev) => {
        if (!zieht) return
        const eltern = box.parentElement!
        const links = Math.min(Math.max(0, ev.clientX - dx), Math.max(0, eltern.clientWidth - box.offsetWidth))
        const oben = Math.min(Math.max(0, ev.clientY - dy), Math.max(0, eltern.clientHeight - box.offsetHeight))
        box.style.left = links + 'px'
        box.style.top = oben + 'px'
        box.style.right = 'auto'
        box.style.bottom = 'auto'
    })
    kopf.addEventListener('pointerup', () => { zieht = false })
    kopf.addEventListener('pointercancel', () => { zieht = false })
}

//---------------------------------------------------------------------------------------------------------------
function stelle_setzen(i: number) {
    //-----------------------------------------------------------------------------------------------------------
    if (wanderlast === null) return
    stelle = Math.min(Math.max(0, i), wanderlast.stellungen.length - 1)
    bild_zeichnen()
}

//---------------------------------------------------------------------------------------------------------------
function zeit_setzen() {
    //-----------------------------------------------------------------------------------------------------------
    // ab der jetzigen Stellung weiterspielen
    start_zeit = performance.now()
    start_s = wanderlast?.stellungen[stelle]?.s ?? 0.0
}

//---------------------------------------------------------------------------------------------------------------
async function spielen_umschalten() {
    //-----------------------------------------------------------------------------------------------------------
    if (spielt) {
        spielt = false
        bild_zeichnen()
        return
    }
    if (!passt()) await wander_starten()                   // andere Lastrichtung gewählt
    if (!offen || !passt()) return
    if (stelle >= wanderlast!.stellungen.length - 1) stelle = 0
    spielt = true
    zeit_setzen()
    bild_zeichnen()
    requestAnimationFrame(naechstes_bild)
}

//---------------------------------------------------------------------------------------------------------------
function naechstes_bild(jetzt: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Die Stellung folgt aus der Zeit. Zeichnet das Gerät langsam, fallen Stellungen aus, die Dauer bleibt
    if (!spielt) return
    const flaeche = element('id_grafik')
    if (!offen || !passt() || !flaeche || flaeche.offsetParent === null) {       // Tab gewechselt
        spielt = false
        if (offen) bild_zeichnen()
        return
    }
    const stellungen = wanderlast!.stellungen
    const s = start_s + wanderlast!.L * Math.max(0.0, jetzt - start_zeit) / 1000.0 / dauer
    let i = stelle
    while (i < stellungen.length - 1 && stellungen[i + 1].s <= s + 1.0e-9) i++
    if (i >= stellungen.length - 1) spielt = false
    if (i !== stelle || !spielt) stelle_setzen(i)
    if (spielt) requestAnimationFrame(naechstes_bild)
}

//---------------------------------------------------------------------------------------------------------------
function zahl(x: number): string {
    //-----------------------------------------------------------------------------------------------------------
    return x.toFixed(1)
}

//---------------------------------------------------------------------------------------------------------------
function pfeil(x0: number, z0: number, x1: number, z1: number, farbe: string): string {
    //-----------------------------------------------------------------------------------------------------------
    const sl = Math.hypot(x1 - x0, z1 - z0)
    const ex = (x1 - x0) / sl
    const ez = (z1 - z0) / sl
    const spitze = `${zahl(x1)},${zahl(z1)} ${zahl(x1 - ex * 11 - ez * 5)},${zahl(z1 - ez * 11 + ex * 5)} ${zahl(x1 - ex * 11 + ez * 5)},${zahl(z1 - ez * 11 - ex * 5)}`
    return `<line x1="${zahl(x0)}" y1="${zahl(z0)}" x2="${zahl(x1 - ex * 9)}" y2="${zahl(z1 - ez * 9)}" stroke="${farbe}" stroke-width="3"/><polygon points="${spitze}" fill="${farbe}"/>`
}

//---------------------------------------------------------------------------------------------------------------
function text(x: number, z: number, inhalt: string, farbe: string, anker = 'start'): string {
    //-----------------------------------------------------------------------------------------------------------
    // weißer Rand, damit der Text auf den Linien lesbar bleibt
    return `<text x="${zahl(x)}" y="${zahl(z)}" fill="${farbe}" text-anchor="${anker}" font-size="0.9375rem" font-weight="bold" stroke="#ffffff" stroke-width="3" paint-order="stroke">${inhalt}</text>`
}

//---------------------------------------------------------------------------------------------------------------
function achspunkt(plan: TEinflussStabPlan, x: number): [number, number] {
    //-----------------------------------------------------------------------------------------------------------
    const s = plan.aL + x
    return [tr!.xPix(plan.x1 + plan.co * s), tr!.zPix(plan.z1 + plan.si * s)]
}

//---------------------------------------------------------------------------------------------------------------
function flaechen(stab: TWanderStab, feld: Float64Array, massstab: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Schnittgröße als Fläche, positiv auf der Seite der gestrichelten Faser; an jedem Vorzeichenwechsel getrennt
    const plan = stab.plan
    const punkt = (p: [number, number]) => zahl(p[0]) + ',' + zahl(p[1])
    const ordinate = (x: number, wert: number): [number, number] => {
        const s = plan.aL + x
        return [tr!.xPix(plan.x1 + plan.co * s - plan.si * wert * massstab), tr!.zPix(plan.z1 + plan.si * s + plan.co * wert * massstab)]
    }
    let svg = ''
    let ecken = punkt(achspunkt(plan, stab.x[0]))
    let vorzeichen = 0
    const abschliessen = () => {
        let farbe = FARBE_POSITIV
        if (vorzeichen < 0) farbe = FARBE_NEGATIV
        if (vorzeichen !== 0) svg += `<polygon points="${ecken}" fill="${farbe}" fill-opacity="0.5" stroke="#000000" stroke-width="0.8"/>`
    }
    for (let i = 0; i < stab.x.length; i++) {
        let wert = feld[i]
        if (Math.abs(wert * massstab) < 1.0e-6 * slmax) wert = 0.0
        const v = Math.sign(wert)
        if (v !== 0 && vorzeichen !== 0 && v !== vorzeichen) {
            const vorher = feld[i - 1]
            const x0 = stab.x[i - 1] + (stab.x[i] - stab.x[i - 1]) * vorher / (vorher - wert)
            ecken += ' ' + punkt(achspunkt(plan, x0))
            abschliessen()
            ecken = punkt(achspunkt(plan, x0))
        }
        if (v !== 0) vorzeichen = v
        ecken += ' ' + punkt(ordinate(stab.x[i], wert))
    }
    ecken += ' ' + punkt(achspunkt(plan, stab.x[stab.x.length - 1]))
    abschliessen()
    return svg
}

//---------------------------------------------------------------------------------------------------------------
function biegelinie(stab: TWanderStab, lf: number, massstab: number): string {
    //-----------------------------------------------------------------------------------------------------------
    const plan = stab.plan
    let punkte = ''
    for (let i = 0; i < stab.x.length; i++) {
        const s = plan.aL + stab.x[i]
        const x = tr!.xPix(plan.x1 + plan.co * s + stab.werte.u[lf][i] * massstab)
        const z = tr!.zPix(plan.z1 + plan.si * s + stab.werte.w[lf][i] * massstab)
        punkte += zahl(x) + ',' + zahl(z) + ' '
    }
    return `<polyline points="${punkte}" fill="none" stroke="#006400" stroke-width="2.5"/>`
}

//---------------------------------------------------------------------------------------------------------------
function feldwert(stab: TWanderStab, feld: Float64Array, x: number): number {
    //-----------------------------------------------------------------------------------------------------------
    let naechster = 0
    for (let i = 0; i < stab.x.length; i++) {
        if (Math.abs(stab.x[i] - x) < Math.abs(stab.x[naechster] - x)) naechster = i
    }
    return feld[naechster]
}

//---------------------------------------------------------------------------------------------------------------
function bild_zeichnen() {
    //-----------------------------------------------------------------------------------------------------------
    // Text, Regler, Einflusslinie im Kasten und die bewegte Schicht am System
    if (!offen || tr === null) return
    const nr = grafik().lastfall() - 1
    const linie = einfluss_liste[nr]
    const zeile = element('id_wander_text')
    const knopf = element('id_wander_spielen')
    const regler = element('id_wander_regler') as HTMLInputElement | null
    if (!linie || !zeile || !knopf || !regler) return
    if (spielt) knopf.textContent = '⏸'
    else knopf.textContent = '▶'

    const schicht = schicht_holen()
    if (!passt()) {
        zeile.textContent = msg('Du hast die Lastrichtung geändert. Beim Abspielen rechnet d2beam neu.')
        element('id_wander_kurve')!.innerHTML = ''
        regler.disabled = true
        if (schicht) schicht.innerHTML = ''
        return
    }
    const w = wanderlast!
    const stellung = w.stellungen[stelle]
    regler.disabled = false
    regler.value = String(stelle)

    let einheit = ''
    if (linie.einheit !== '') einheit = ' ' + linie.einheit
    const wert_text = linie.groesse + ' = ' + eta_text(eta[stelle], einfluss_stellen(nr)) + einheit
    const stab_nr = stab_text(stellung.stab)
    let ort = msg(str`Last 1 auf Stab ${stab_nr} bei x = ${myFormat(stellung.x, 2, 2)} m`)
    if (stellung.knoten === 1) ort = msg(str`Last 1 am Anfang von Stab ${stab_nr}`)
    if (stellung.knoten === 2) ort = msg(str`Last 1 am Ende von Stab ${stab_nr}`)
    zeile.textContent = ort + ': ' + wert_text
    if (linie.groesse === 'V' && linie.obj.k_1 > 0.0) zeile.textContent += ' ' + msg('(ohne den Anteil V_G der Schubbettung, darum etwas anders als die Einflusslinie)')
    kurve_zeichnen(nr)
    if (schicht) schicht_zeichnen(schicht, nr, wert_text)
}

//---------------------------------------------------------------------------------------------------------------
function schicht_holen(): SVGSVGElement | null {
    //-----------------------------------------------------------------------------------------------------------
    // SVG genau über der Zeichenfläche, lässt Maus und Finger durch, nur die Last selbst lässt sich ziehen
    const flaeche = element('artboard')
    const grafik_div = element('id_grafik')
    if (!flaeche || !grafik_div) return null
    let schicht = element('id_wander_bild') as unknown as SVGSVGElement | null
    if (!schicht) {
        schicht = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        schicht.id = 'id_wander_bild'
        flaeche.insertAdjacentElement('afterend', schicht)
        last_ziehbar(schicht)
    }
    schicht.style.left = flaeche.offsetLeft + 'px'
    schicht.style.top = flaeche.offsetTop + 'px'
    schicht.setAttribute('width', String(tr!.width + 1))
    schicht.setAttribute('height', String(tr!.height + 1))
    return schicht
}

//---------------------------------------------------------------------------------------------------------------
function last_ziehbar(schicht: SVGSVGElement) {
    //-----------------------------------------------------------------------------------------------------------
    let zieht = false
    schicht.addEventListener('pointerdown', (ev) => {
        if (!(ev.target as Element).classList.contains('wander_griff')) return
        ev.preventDefault()
        zieht = true
        spielt = false
        schicht.setPointerCapture(ev.pointerId)
    })
    schicht.addEventListener('pointermove', (ev) => {
        if (!zieht || !passt() || tr === null) return
        // Fußpunkt auf dem Fahrweg, dann die nächste Laststellung
        const w = wanderlast!
        const rand = schicht.getBoundingClientRect()
        const x = tr.xWorld(ev.clientX - rand.left)
        const z = tr.zWorld(ev.clientY - rand.top)
        const s = (x - w.x0) * w.ex + (z - w.z0) * w.ez
        let naechste = 0
        for (let i = 0; i < w.stellungen.length; i++) {
            if (Math.abs(w.stellungen[i].s - s) < Math.abs(w.stellungen[naechste].s - s)) naechste = i
        }
        if (naechste !== stelle) stelle_setzen(naechste)
    })
    schicht.addEventListener('pointerup', () => { zieht = false })
    schicht.addEventListener('pointercancel', () => { zieht = false })
}

//---------------------------------------------------------------------------------------------------------------
function schicht_zeichnen(schicht: SVGSVGElement, nr: number, wert_text: string) {
    //-----------------------------------------------------------------------------------------------------------
    // Zustandslinie, Last 1 und der Wert der gesuchten Größe
    const w = wanderlast!
    const linie = einfluss_liste[nr]
    const stellung = w.stellungen[stelle]
    const lf = stellung.lf - 1
    let massstab = 0.0
    if (groesste[linie_gewaehlt] > 1.0e-9) massstab = 0.1 * slmax / groesste[linie_gewaehlt] * faktor
    let svg = ''
    for (const stab of w.staebe) {
        if (linie_gewaehlt === 'w') svg += biegelinie(stab, lf, massstab)
        else svg += flaechen(stab, stab.werte[linie_gewaehlt][lf], massstab)
    }

    // Wert an der Stelle x, nur wenn die gezeigte Linie zur gesuchten Größe gehört. Der Text bleibt neben dem Stab
    if (linie.am_lager) {
        const lager = tr!
        const plan = w.staebe.find((s) => s.plan.obj.index1 === linie.obj.index1 || s.plan.obj.index2 === linie.obj.index1)?.plan
        if (plan) {
            let x = -plan.aL
            if (plan.obj.index1 !== linie.obj.index1) x = plan.L_el + plan.aR
            const [xl, zl] = achspunkt(plan, x)
            svg += text(Math.min(xl + 14, lager.width - 130), zl + 46, wert_text, FARBE_WERT)
        }
    } else {
        const stab = w.staebe.find((s) => s.plan.obj === linie.obj)
        const gehoert = (linie.verformung && linie_gewaehlt === 'w') || linie.groesse === linie_gewaehlt
        if (stab && gehoert) {
            const plan = stab.plan
            let x = linie.x
            if (!plan.biegestab && !linie.verformung) x = plan.L_el / 2.0         // Fachwerkstab: N überall gleich
            const s = plan.aL + x
            const [xa, za] = achspunkt(plan, x)
            let xw = tr!.xPix(plan.x1 + plan.co * s - plan.si * eta[stelle] * massstab)
            let zw = tr!.zPix(plan.z1 + plan.si * s + plan.co * eta[stelle] * massstab)
            if (linie.verformung) {
                xw = tr!.xPix(plan.x1 + plan.co * s + feldwert(stab, stab.werte.u[lf], x) * massstab)
                zw = tr!.zPix(plan.z1 + plan.si * s + feldwert(stab, stab.werte.w[lf], x) * massstab)
            }
            svg += `<line x1="${zahl(xa)}" y1="${zahl(za)}" x2="${zahl(xw)}" y2="${zahl(zw)}" stroke="${FARBE_WERT}" stroke-width="2.5"/>`
            svg += `<circle cx="${zahl(xw)}" cy="${zahl(zw)}" r="5" fill="${FARBE_WERT}"/>`
            let unten = 20
            if (zw < za - 2) unten = -10
            svg += text(xw + 8, zw + unten, wert_text, FARBE_WERT)
        }
    }

    // Last 1, die Spitze berührt den Stab
    const [xl, zl] = achspunkt(stellung.stab, stellung.x)
    const [px, pz] = wander_richtung(w.art, stellung.stab)
    let versatz = 0
    if (w.art === 'horizontal' && Math.abs(stellung.stab.si) < 0.5) versatz = -12        // sonst läge der Pfeil auf dem Stab
    svg += pfeil(xl - px * 55, zl - pz * 55 + versatz, xl - px * 3, zl - pz * 3 + versatz, FARBE_LAST)
    svg += text(xl - px * 66, zl - pz * 66 + versatz + 5, '1', FARBE_LAST, 'middle')
    svg += `<circle class="wander_griff" cx="${zahl(xl - px * 28)}" cy="${zahl(zl - pz * 28 + versatz)}" r="30" fill="#ffffff" fill-opacity="0"/>`
    schicht.innerHTML = svg
}

//---------------------------------------------------------------------------------------------------------------
function kurve_zeichnen(nr: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Einflusslinie über der Lauflänge, gezeichnet bis zur jetzigen Laststellung, positiv nach unten wie am System
    const w = wanderlast!
    const ziel = element('id_wander_kurve')!
    const linie = einfluss_liste[nr]
    const breite = Math.max(220, ziel.clientWidth)
    const hoehe = 120
    const rand = 12
    let oben = 0.0
    let unten = 0.0
    for (const wert of eta) {
        oben = Math.min(oben, wert)
        unten = Math.max(unten, wert)
    }
    if (unten - oben < 1.0e-9) unten = oben + 1.0
    const px = (s: number) => rand + (breite - 2 * rand) * s / w.L
    const pz = (wert: number) => rand + 12 + (hoehe - 2 * rand - 12) * (wert - oben) / (unten - oben)

    let svg = `<svg width="${breite}" height="${hoehe}" xmlns="http://www.w3.org/2000/svg">`
    svg += `<text x="${rand}" y="14" font-size="0.8125rem" fill="#000000">η(${linie.groesse})</text>`
    // Stabgrenzen und Stelle x
    let vorher: TEinflussStabPlan | null = null
    for (const stellung of w.stellungen) {
        if (vorher !== null && stellung.stab !== vorher) svg += `<line x1="${zahl(px(stellung.s))}" y1="${zahl(pz(0.0) - 5)}" x2="${zahl(px(stellung.s))}" y2="${zahl(pz(0.0) + 5)}" stroke="#000000"/>`
        vorher = stellung.stab
    }
    const schnitt = w.stellungen.find((s) => !linie.am_lager && s.stab.obj === linie.obj && s.stab.biegestab && Math.abs(s.x - linie.x) < 1.0e-6)
    if (schnitt) svg += `<line x1="${zahl(px(schnitt.s))}" y1="16" x2="${zahl(px(schnitt.s))}" y2="${hoehe - 4}" stroke="${FARBE_WERT}" stroke-dasharray="4 3"/>`
    svg += `<line x1="${px(0.0)}" y1="${zahl(pz(0.0))}" x2="${zahl(px(w.L))}" y2="${zahl(pz(0.0))}" stroke="#000000" stroke-width="1.5"/>`
    let punkte = ''
    for (let i = 0; i <= stelle; i++) punkte += zahl(px(w.stellungen[i].s)) + ',' + zahl(pz(eta[i])) + ' '
    svg += `<polyline points="${punkte}" fill="none" stroke="${FARBE_ETA}" stroke-width="2"/>`
    const x = px(w.stellungen[stelle].s)
    svg += `<line x1="${zahl(x)}" y1="${zahl(pz(0.0))}" x2="${zahl(x)}" y2="${zahl(pz(eta[stelle]))}" stroke="${FARBE_WERT}" stroke-width="2.5"/>`
    svg += `<circle cx="${zahl(x)}" cy="${zahl(pz(eta[stelle]))}" r="5" fill="${FARBE_WERT}"/></svg>`
    ziel.innerHTML = svg
}
