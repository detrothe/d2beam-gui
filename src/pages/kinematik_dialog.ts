// Dialog „Das System ist kinematisch“: zeigt die Starrkörperbewegungen (kinematik.ts) als animierte Figuren.
// rechnen.ts stellt die Zeichendaten zusammen, dieses Modul zeichnet nur. Die Figuren gelten für kleine Wege: alle Punkte
// bewegen sich auf Geraden, deshalb wirken gedrehte Stäbe vergrößert gezeichnet etwas länger.

import { msg, str } from '@lit/localize';
import { sanduhr_ausblenden } from './sanduhr';

export type TKinStab = {
    x1: number, z1: number, x2: number, z2: number,          // unverformt
    dx1: number, dz1: number, dx2: number, dz2: number,      // Verschiebungen, größte aller Punkte = 1
    art: 'stab' | 'starr' | 'feder',                         // starr = starres Stabende, feder = Koppelfeder
    gelenk: number[],                                        // N, V, M am Anfang, N, V, M am Ende (> 0: Gelenk)
}
export type TKinLager = { x: number, z: number, phi: number, fest: boolean[], feder: boolean[] }    // je Richtung x', z', φ
export type TKinFigur = {
    staebe: TKinStab[],
    drehknoten: number[],                                    // nur Verdrehung dieser Knoten (ab 1), kein Stab bewegt sich
}
export type TKinematik = { lager: TKinLager[], knoten: { x: number, z: number }[], figuren: TKinFigur[] }

const FREQUENZ = 0.4               // Hz, Schwingung der Figur auf dem Bildschirm
const RAND = 45                    // Pixel

let dialog: HTMLDialogElement | null = null
let daten: TKinematik | null = null
let figur_nr = 0
let laeuft = true
let phase = 0.0
let letztes_bild = 0.0
let bild_nr = 0

//------------------------------------------------------------------------------------------------------------
export function kinematik_dialog(kin: TKinematik, einleitung: string): Promise<void> {
    //--------------------------------------------------------------------------------------------------------
    // öffnen, die Promise ist erfüllt, sobald der Dialog geschlossen ist (Knopf oder Escape)
    if (dialog !== null) dialog.remove()
    dialog = document.createElement('dialog')
    dialog.id = 'id_kinematik_dialog'
    dialog.style.cssText = 'padding:0.8rem 1rem;border:1px solid #888;border-radius:6px;font-family:system-ui,sans-serif;font-size:1rem;max-width:96vw;box-sizing:border-box;'
    dialog.innerHTML = `
        <div style="font-weight:bold;margin-bottom:0.3rem" id="kin_kopf"></div>
        <div id="kin_einleitung" style="margin-bottom:0.3rem"></div>
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem 1rem;align-items:center;margin-bottom:0.4rem">
          <select id="kin_wahl" style="font-size:1rem"></select>
          <button id="kin_pause" type="button" style="font-size:1rem;padding:0.3rem 1rem"></button>
          <label style="display:flex;gap:0.4rem;align-items:center"><span id="kin_text_ausschlag"></span>
            <input id="kin_ausschlag" type="range" min="2" max="30" value="10"></label>
        </div>
        <canvas id="kin_bild" style="display:block;border:1px solid #ccc"></canvas>
        <div id="kin_hinweis" style="margin-top:0.4rem"></div>
        <div style="text-align:right;margin-top:0.4rem">
          <button id="kin_ok" type="button" style="font-size:1rem;padding:0.3rem 1.2rem">ok</button>
        </div>`
    document.body.appendChild(dialog)

    daten = kin
    figur_nr = 0
    laeuft = true
    phase = 0.0
    letztes_bild = 0.0

    const breite = Math.min(720, Math.floor(document.documentElement.clientWidth * 0.96) - 40)       // 40: Innenabstand und Rand
    const hoehe = Math.min(Math.round(breite * 0.6), Math.floor(window.innerHeight * 0.5))
    const bild = element('kin_bild') as HTMLCanvasElement
    bild.style.width = breite + 'px'
    bild.style.height = hoehe + 'px'
    bild.width = Math.round(breite * window.devicePixelRatio)
    bild.height = Math.round(hoehe * window.devicePixelRatio)
    for (const id of ['kin_kopf', 'kin_einleitung', 'kin_hinweis']) element(id).style.maxWidth = breite + 'px'

    element('kin_kopf').textContent = msg(str`Das System ist kinematisch: ${kin.figuren.length}-fach verschieblich`)
    element('kin_einleitung').textContent = einleitung
    element('kin_text_ausschlag').textContent = msg('Ausschlag')

    const wahl = element('kin_wahl') as HTMLSelectElement
    for (let i = 0; i < kin.figuren.length; i++) {
        const option = document.createElement('option')
        option.value = String(i)
        option.textContent = msg('Bewegungsfigur') + ' ' + (i + 1)
        wahl.appendChild(option)
    }
    if (kin.figuren.length < 2) wahl.style.display = 'none'
    wahl.addEventListener('change', () => {
        figur_nr = Number(wahl.value)
        texte_setzen()
    })
    element('kin_pause').addEventListener('click', () => {
        laeuft = !laeuft
        texte_setzen()
    })
    element('kin_ok').addEventListener('click', () => dialog!.close())
    texte_setzen()

    const offen = dialog
    return new Promise<void>((fertig) => {
        offen.addEventListener('close', () => {
            cancelAnimationFrame(bild_nr)
            offen.remove()
            dialog = null
            daten = null
            fertig()
        }, { once: true })
        sanduhr_ausblenden()
        offen.showModal()
        bild_nr = requestAnimationFrame(naechstes_bild)
    })
}

//------------------------------------------------------------------------------------------------------------
function element(id: string): HTMLElement {
    //--------------------------------------------------------------------------------------------------------
    return dialog!.querySelector('#' + id) as HTMLElement
}

//------------------------------------------------------------------------------------------------------------
function texte_setzen() {
    //--------------------------------------------------------------------------------------------------------
    if (laeuft) element('kin_pause').textContent = msg('Anhalten')
    else element('kin_pause').textContent = msg('Weiter')

    const figur = daten!.figuren[figur_nr]
    if (figur.drehknoten.length > 0) {
        element('kin_hinweis').textContent = msg(str`Knoten ${figur.drehknoten.join(', ')} kann sich frei drehen, weil dort kein Stab biegesteif angeschlossen ist. Die Stäbe bewegen sich dabei nicht. Lass an einem der Stäbe das Momentengelenk weg.`)
    } else {
        element('kin_hinweis').textContent = msg('Das System kann sich so bewegen, ohne dass sich ein Stab verformt. Die Bewegung gilt für kleine Wege, stark vergrößert wirken gedrehte Stäbe länger. Abhilfe: Lager ergänzen oder Gelenke entfernen.')
    }
}

//------------------------------------------------------------------------------------------------------------
function naechstes_bild(jetzt: number) {
    //--------------------------------------------------------------------------------------------------------
    if (dialog === null || !dialog.open) return
    if (letztes_bild > 0.0 && laeuft) {
        const dt = Math.min(jetzt - letztes_bild, 100.0) / 1000.0        // nach einer Pause des Browsers nicht springen
        phase = (phase + 2.0 * Math.PI * FREQUENZ * dt) % (2.0 * Math.PI)
    }
    letztes_bild = jetzt
    zeichnen(Math.sin(phase))
    bild_nr = requestAnimationFrame(naechstes_bild)
}

//------------------------------------------------------------------------------------------------------------
function zeichnen(faktor: number) {
    //--------------------------------------------------------------------------------------------------------
    const bild = element('kin_bild') as HTMLCanvasElement
    const ctx = bild.getContext('2d')
    if (!ctx || daten === null) return
    const breite = bild.width / window.devicePixelRatio
    const hoehe = bild.height / window.devicePixelRatio
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0)
    ctx.clearRect(0, 0, breite, hoehe)

    // Maßstab: System mittig, Platz für den größten Ausschlag
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity
    for (const k of daten.knoten) {
        xmin = Math.min(xmin, k.x)
        xmax = Math.max(xmax, k.x)
        zmin = Math.min(zmin, k.z)
        zmax = Math.max(zmax, k.z)
    }
    const groesse = Math.hypot(xmax - xmin, zmax - zmin)
    const ausschlag = groesse * Number((element('kin_ausschlag') as HTMLInputElement).value) / 100.0
    const m = Math.min((breite - 2 * RAND) / (xmax - xmin + 2 * ausschlag), (hoehe - 2 * RAND) / (zmax - zmin + 2 * ausschlag))
    const xp = (x: number) => breite / 2 + (x - (xmin + xmax) / 2) * m
    const zp = (z: number) => hoehe / 2 + (z - (zmin + zmax) / 2) * m

    const staebe = daten.figuren[figur_nr].staebe
    ctx.lineCap = 'round'

    // unverformtes System
    for (const s of staebe) linie(ctx, xp(s.x1), zp(s.z1), xp(s.x2), zp(s.z2), '#b0b0b0', 2, s.art === 'feder')
    for (const l of daten.lager) lager_zeichnen(ctx, xp(l.x), zp(l.z), l)

    // bewegte Lage
    const f = faktor * ausschlag
    for (const s of staebe) {
        const x1 = xp(s.x1 + f * s.dx1), z1 = zp(s.z1 + f * s.dz1)
        const x2 = xp(s.x2 + f * s.dx2), z2 = zp(s.z2 + f * s.dz2)
        let farbe = '#000000'                                // bewegte Stäbe blau, ruhende schwarz
        if (Math.hypot(s.dx1, s.dz1) + Math.hypot(s.dx2, s.dz2) > 1.0e-6) farbe = '#0057b8'
        linie(ctx, x1, z1, x2, z2, farbe, s.art === 'starr' ? 6 : 3.5, s.art === 'feder')
        gelenke_zeichnen(ctx, x1, z1, x2, z2, s.gelenk)
    }

    // frei drehbare Knoten: Kreis mit drehendem Strich
    for (const nr of daten.figuren[figur_nr].drehknoten) {
        const k = daten.knoten[nr - 1]
        ctx.strokeStyle = '#0057b8'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(xp(k.x), zp(k.z), 14, 0, 2 * Math.PI)
        ctx.stroke()
        linie(ctx, xp(k.x), zp(k.z), xp(k.x) + 14 * Math.cos(faktor), zp(k.z) - 14 * Math.sin(faktor), '#0057b8', 3, false)
    }
}

//------------------------------------------------------------------------------------------------------------
function linie(ctx: CanvasRenderingContext2D, x1: number, z1: number, x2: number, z2: number, farbe: string, dicke: number, gestrichelt: boolean) {
    //--------------------------------------------------------------------------------------------------------
    ctx.strokeStyle = farbe
    ctx.lineWidth = dicke
    if (gestrichelt) ctx.setLineDash([6, 6])
    else ctx.setLineDash([])
    ctx.beginPath()
    ctx.moveTo(x1, z1)
    ctx.lineTo(x2, z2)
    ctx.stroke()
    ctx.setLineDash([])
}

//------------------------------------------------------------------------------------------------------------
function gelenke_zeichnen(ctx: CanvasRenderingContext2D, x1: number, z1: number, x2: number, z2: number, gelenk: number[]) {
    //--------------------------------------------------------------------------------------------------------
    // Momentengelenk = Kreis, Normalkraftgelenk = zwei Striche längs, Querkraftgelenk = zwei Striche quer zum Stab
    const laenge = Math.hypot(x2 - x1, z2 - z1)
    if (laenge < 1.0) return
    const co = (x2 - x1) / laenge, si = (z2 - z1) / laenge
    for (let ende = 0; ende < 2; ende++) {
        const x0 = ende === 0 ? x1 : x2
        const z0 = ende === 0 ? z1 : z2
        const richtung = ende === 0 ? 1.0 : -1.0             // vom Knoten in den Stab
        let abstand = 11
        if (gelenk[3 * ende + 2] > 0) {
            ctx.fillStyle = '#ffffff'
            ctx.strokeStyle = '#000000'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.arc(x0 + richtung * abstand * co, z0 + richtung * abstand * si, 5, 0, 2 * Math.PI)
            ctx.fill()
            ctx.stroke()
            abstand += 12
        }
        if (gelenk[3 * ende + 1] > 0) {
            for (const a of [abstand, abstand + 4]) {
                const x = x0 + richtung * a * co, z = z0 + richtung * a * si
                linie(ctx, x - 8 * si, z + 8 * co, x + 8 * si, z - 8 * co, '#000000', 1.5, false)
            }
            abstand += 12
        }
        if (gelenk[3 * ende] > 0) {
            for (const q of [-5, 5]) {
                const x = x0 + richtung * abstand * co - q * si, z = z0 + richtung * abstand * si + q * co
                linie(ctx, x, z, x + richtung * 12 * co, z + richtung * 12 * si, '#000000', 1.5, false)
            }
        }
    }
}

//------------------------------------------------------------------------------------------------------------
function lager_zeichnen(ctx: CanvasRenderingContext2D, x: number, z: number, l: TKinLager) {
    //--------------------------------------------------------------------------------------------------------
    // im gedrehten Koordinatensystem des Lagers, z nach unten
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-l.phi)
    const farbe = '#707070'
    ctx.fillStyle = '#dddddd'
    ctx.strokeStyle = farbe
    ctx.lineWidth = 1.5
    if (l.fest[0] && !l.fest[1]) ctx.rotate(Math.PI / 2)     // nur in x gehalten: Symbol um 90° gedreht
    if (l.fest[2]) {
        ctx.beginPath()
        ctx.rect(-10, -10, 20, 20)
        ctx.fill()
        ctx.stroke()
    } else if (l.fest[0] || l.fest[1]) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(-10, 16)
        ctx.lineTo(10, 16)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
    }
    if (l.fest[0] !== l.fest[1]) {                           // verschieblich: Gleitlinie
        const unten = l.fest[2] ? 14 : 20
        linie(ctx, -13, unten, 13, unten, farbe, 1.5, false)
    }
    ctx.restore()

    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-l.phi)
    for (let j = 0; j < 2; j++) {
        if (!l.feder[j]) continue
        ctx.save()
        if (j === 0) ctx.rotate(Math.PI / 2)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        for (let i = 0; i < 6; i++) ctx.lineTo(i % 2 === 0 ? -5 : 5, 5 + 4 * i)
        ctx.lineTo(0, 30)
        ctx.stroke()
        linie(ctx, -8, 30, 8, 30, farbe, 1.5, false)
        ctx.restore()
    }
    if (l.feder[2]) {
        ctx.beginPath()
        ctx.arc(0, 0, 9, 0.2 * Math.PI, 1.5 * Math.PI)
        ctx.stroke()
    }
    ctx.restore()
}

//------------------------------------------------------------------------------------------------------------
export function kinematik_dialog_stand(): { phase: number, kopf: string, einleitung: string, hinweis: string, figur: TKinFigur } | null {
    //--------------------------------------------------------------------------------------------------------
    // App-Test: Zustand des offenen Dialogs
    if (dialog === null || daten === null) return null
    return {
        phase: phase, kopf: element('kin_kopf').textContent ?? '', einleitung: element('kin_einleitung').textContent ?? '',
        hinweis: element('kin_hinweis').textContent ?? '', figur: daten!.figuren[figur_nr]
    }
}
