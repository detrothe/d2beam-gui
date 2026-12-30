// Auswertung der Einflusslinien (V4.7.0): Gleichlast in ungünstigster Stellung und Lastzug.
// S = Σ F·η + q·∫η ds. Die Gleichlast steht für max S nur auf den positiven, für min S nur auf den negativen Bereichen. Der Lastzug fährt
// als Ganzes über jeden Fahrweg, gesucht wird die Stellung mit dem größten und dem kleinsten Wert (Theorie-Handbuch, Kapitel Einflusslinien).
import { msg, str } from '@lit/localize'
import { einfluss_ergebnisse, eta_im_abschnitt, stab_text, type TEinflussPunkt, type TEinflussStabErgebnis, type TEinflussStabPlan, type TLastrichtung } from './einflusslinien'

const MAX_LASTEN = 50
export const LASTRICHTUNGEN: TLastrichtung[] = ['vertikal', 'horizontal', 'senkrecht']

export interface TEinflussLasten {
    q: number                    // Gleichlast [kN/m]
    projektion: boolean          // q je m Grundriss (Last vertikal) bzw. Ansicht (Last horizontal), sonst je m Stablänge
    F: number[]                  // Lastzug [kN], in Fahrwegrichtung von links nach rechts
    d: number[]                  // Abstand jeder Last von der ersten [m]
    umkehren: boolean            // Lastzug auch in umgekehrter Reihenfolge
}

// Bereich eines Stabes mit gleichem Vorzeichen, x ab Beginn des elastischen Stabteils
export interface TEinflussBereich { a: number, b: number, flaeche: number }

export interface TEinflussAchse { F: number, stab: TEinflussStabPlan | null, x: number, eta: number }      // stab = null: Last steht nicht auf dem Fahrweg
export interface TEinflussStellung { wert: number, weg: string, umgekehrt: boolean, achsen: TEinflussAchse[] }

export interface TEinflussAuswertung {
    flaeche_pos: number          // ∫η ds der positiven bzw. negativen Bereiche
    flaeche_neg: number
    zug_max: TEinflussStellung | null      // null: kein Lastzug, oder er wirkt nirgends mit diesem Vorzeichen
    zug_min: TEinflussStellung | null
}

interface TWegAbschnitt {        // Stück des Fahrwegs, auf dem η glatt verläuft
    sa: number                   // Lauflänge ab Beginn des Fahrwegs
    se: number
    stab: TEinflussStabPlan
    punkte: TEinflussPunkt[]
    gegen: boolean               // Stab läuft gegen die Fahrwegrichtung
}
interface TFahrweg { abschnitte: TWegAbschnitt[], L: number, text: string }

export let einfluss_lasten: TEinflussLasten = { q: 0.0, projektion: true, F: [], d: [], umkehren: true }
export let einfluss_auswertungen: Record<TLastrichtung, TEinflussAuswertung>[] = []      // je Einflusslinie

//---------------------------------------------------------------------------------------------------------------
export function einfluss_mit_lasten(): boolean {
    //-----------------------------------------------------------------------------------------------------------
    return einfluss_lasten.q > 0.0 || einfluss_lasten.F.length > 0
}

//---------------------------------------------------------------------------------------------------------------
function feld(shadow: ShadowRoot, id: string): HTMLInputElement {
    //-----------------------------------------------------------------------------------------------------------
    return shadow.getElementById(id) as HTMLInputElement
}

//---------------------------------------------------------------------------------------------------------------
function zahlen_lesen(text: string): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // „100; 100; 62,5“, NaN bei einem Eintrag, der keine Zahl ist
    const teile = text.replace(/,/g, '.').trim().replace(/;\s*$/, '').split(';')
    if (teile.length === 1 && teile[0].trim() === '') return []
    const werte: number[] = []
    for (const teil of teile) {
        if (teil.trim() === '') werte.push(NaN)
        else werte.push(Number(teil))
    }
    return werte
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_lesen(shadow: ShadowRoot): string {
    //-----------------------------------------------------------------------------------------------------------
    // Eingabe im Tab Haupt lesen und prüfen, '' = in Ordnung
    einfluss_lasten = { q: 0.0, projektion: true, F: [], d: [], umkehren: true }
    const q = Number(feld(shadow, 'id_einfluss_q').value.replace(/,/g, '.').trim())
    const F = zahlen_lesen(feld(shadow, 'id_einfluss_F').value)
    const abstaende = zahlen_lesen(feld(shadow, 'id_einfluss_abstand').value)

    if (!Number.isFinite(q) || q < 0.0) return msg('Einflusslinien: Die Gleichlast q muss eine Zahl sein und darf nicht negativ sein')
    for (const wert of F) {
        if (!Number.isFinite(wert) || wert <= 0.0) return msg('Einflusslinien: Die Lasten F des Lastzugs müssen positive Zahlen sein, getrennt durch Semikolon, zum Beispiel 100; 100; 50')
    }
    for (const wert of abstaende) {
        if (!Number.isFinite(wert) || wert < 0.0) return msg('Einflusslinien: Die Abstände des Lastzugs müssen Zahlen sein, getrennt durch Semikolon, zum Beispiel 1,2; 3')
    }
    if (F.length > MAX_LASTEN) return msg(str`Einflusslinien: Der Lastzug darf höchstens ${MAX_LASTEN} Lasten haben`)
    if (abstaende.length !== Math.max(0, F.length - 1)) {
        return msg(str`Einflusslinien: Der Lastzug hat ${F.length} Lasten und ${abstaende.length} Abstände. Es muss immer ein Abstand weniger sein als Lasten.`)
    }

    const d: number[] = []
    let summe = 0.0
    for (let i = 0; i < F.length; i++) {
        if (i > 0) summe += abstaende[i - 1]
        d.push(summe)
    }
    const projektion = feld(shadow, 'id_einfluss_bezug').value === 'projektion'
    const umkehren = feld(shadow, 'id_einfluss_umkehren').checked
    einfluss_lasten = { q, projektion, F, d, umkehren }
    return ''
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_fuer_datei(shadow: ShadowRoot): any | undefined {
    //-----------------------------------------------------------------------------------------------------------
    // Texte wie eingegeben; undefined, solange nichts eingegeben ist
    const q = feld(shadow, 'id_einfluss_q').value.replace(/,/g, '.').trim()
    const F = feld(shadow, 'id_einfluss_F').value.trim()
    const abstand = feld(shadow, 'id_einfluss_abstand').value.trim()
    const bezug = feld(shadow, 'id_einfluss_bezug').value
    const umkehren = feld(shadow, 'id_einfluss_umkehren').checked
    if (q === '' && F === '' && abstand === '' && bezug === 'projektion' && umkehren) return undefined
    return { q, bezug, F, abstand, umkehren }
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_aus_datei(shadow: ShadowRoot, daten: any) {
    //-----------------------------------------------------------------------------------------------------------
    // ab Dateiversion 19, fehlt = keine Lasten
    feld(shadow, 'id_einfluss_q').value = String(daten?.q ?? '')
    feld(shadow, 'id_einfluss_F').value = String(daten?.F ?? '')
    feld(shadow, 'id_einfluss_abstand').value = String(daten?.abstand ?? '')
    let bezug = 'projektion'
    if (daten?.bezug === 'stab') bezug = 'stab'
    feld(shadow, 'id_einfluss_bezug').value = bezug
    feld(shadow, 'id_einfluss_umkehren').checked = daten?.umkehren !== false
}

//---------------------------------------------------------------------------------------------------------------
export function q_faktor(stab: TEinflussStabPlan, art: TLastrichtung): number {
    //-----------------------------------------------------------------------------------------------------------
    // Umrechnung von q auf die Stablänge
    if (!einfluss_lasten.projektion || art === 'senkrecht') return 1.0
    let faktor = Math.abs(stab.co)
    if (art === 'horizontal') faktor = Math.abs(stab.si)
    if (faktor < 1.0e-9) return 0.0
    return faktor
}

//---------------------------------------------------------------------------------------------------------------
function nullstelle(punkte: TEinflussPunkt[], art: TLastrichtung, a: number, b: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Vorzeichenwechsel von η zwischen a und b, Halbierung
    const positiv_a = eta_im_abschnitt(punkte, art, a) > 0.0
    for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2.0
        if ((eta_im_abschnitt(punkte, art, m) > 0.0) === positiv_a) a = m
        else b = m
    }
    return (a + b) / 2.0
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_bereiche(ergebnis: TEinflussStabErgebnis, art: TLastrichtung): TEinflussBereich[] {
    //-----------------------------------------------------------------------------------------------------------
    // Bereiche eines Stabes mit positiven und negativen Ordinaten und ihre Flächen ∫η dx entlang des Stabes. Zwischen zwei Punkten
    // ist η ein Polynom dritten Grades, dafür ist die Integration nach Gauss mit drei Punkten genau
    const g = Math.sqrt(0.6)
    const bereiche: TEinflussBereich[] = []
    const dazu = (a: number, b: number, flaeche: number) => {
        if (Math.abs(flaeche) < 1.0e-12) return
        const letzter = bereiche[bereiche.length - 1]
        if (letzter && Math.sign(letzter.flaeche) === Math.sign(flaeche) && Math.abs(letzter.b - a) < 1.0e-9) {
            letzter.b = b
            letzter.flaeche += flaeche
        } else {
            bereiche.push({ a, b, flaeche })
        }
    }
    for (const punkte of ergebnis.abschnitte) {
        for (let i = 1; i < punkte.length; i++) {
            const h = (punkte[i].x - punkte[i - 1].x) / 4.0
            const grenzen: number[] = [punkte[i - 1].x]
            for (let k = 0; k < 4; k++) {
                const a = punkte[i - 1].x + k * h
                const b = a + h
                const eta_a = eta_im_abschnitt(punkte, art, a)
                const eta_b = eta_im_abschnitt(punkte, art, b)
                if (eta_a * eta_b < 0.0) grenzen.push(nullstelle(punkte, art, a, b))
            }
            grenzen.push(punkte[i].x)
            for (let k = 1; k < grenzen.length; k++) {
                const m = (grenzen[k] + grenzen[k - 1]) / 2.0
                const r = (grenzen[k] - grenzen[k - 1]) / 2.0
                const mitte = eta_im_abschnitt(punkte, art, m)
                const aussen = eta_im_abschnitt(punkte, art, m - g * r) + eta_im_abschnitt(punkte, art, m + g * r)
                dazu(grenzen[k - 1], grenzen[k], r * (8.0 * mitte + 5.0 * aussen) / 9.0)
            }
        }
    }
    return bereiche
}

//---------------------------------------------------------------------------------------------------------------
export function fahrwege_bilden(staebe: TEinflussStabErgebnis[], art: TLastrichtung): TFahrweg[] {
    //-----------------------------------------------------------------------------------------------------------
    // Zusammenhängende Stäbe auf einer Geraden, von links nach rechts (lotrecht: von oben nach unten). Eine lotrechte Last fährt nicht über einen
    // lotrechten Stab. „senkrecht zum Stab“: nur Stäbe, die gleich herum eingegeben sind, sonst wechselte die Last ihre Richtung
    const frei: TEinflussStabErgebnis[] = []
    for (const s of staebe) {
        if (art === 'vertikal' && Math.abs(s.stab.co) < 1.0e-6) continue
        frei.push(s)
    }
    const passt = (a: TEinflussStabPlan, b: TEinflussStabPlan) => {
        if (Math.abs(a.co * b.si - a.si * b.co) > 1.0e-6) return false
        return art !== 'senkrecht' || a.co * b.co + a.si * b.si > 0.0
    }
    const wege: TFahrweg[] = []
    while (frei.length > 0) {
        const erster = frei.shift()!
        let ex = erster.stab.co
        let ez = erster.stab.si
        if (ex < -1.0e-6 || (Math.abs(ex) <= 1.0e-6 && ez < 0.0)) {
            ex = -ex
            ez = -ez
        }
        const gegen = (p: TEinflussStabPlan) => p.co * ex + p.si * ez < 0.0
        const anfang = (p: TEinflussStabPlan) => {
            if (gegen(p)) return p.knoten[p.knoten.length - 1]
            return p.knoten[0]
        }
        const ende = (p: TEinflussStabPlan) => {
            if (gegen(p)) return p.knoten[0]
            return p.knoten[p.knoten.length - 1]
        }
        const kette = [erster]
        let gefunden = true
        while (gefunden) {
            gefunden = false
            for (let i = 0; i < frei.length; i++) {
                if (!passt(erster.stab, frei[i].stab)) continue
                if (anfang(frei[i].stab) === ende(kette[kette.length - 1].stab)) kette.push(frei[i])
                else if (ende(frei[i].stab) === anfang(kette[0].stab)) kette.unshift(frei[i])
                else continue
                frei.splice(i, 1)
                gefunden = true
                break
            }
        }

        const weg: TFahrweg = { abschnitte: [], L: 0.0, text: '' }
        const namen: string[] = []
        for (const s of kette) {
            const p = s.stab
            const L = p.aL + p.L_el + p.aR
            const stuecke: TWegAbschnitt[] = []
            for (const punkte of s.abschnitte) {
                if (punkte.length < 2) continue
                let sa = weg.L + p.aL + punkte[0].x
                let se = weg.L + p.aL + punkte[punkte.length - 1].x
                if (gegen(p)) {
                    sa = weg.L + L - p.aL - punkte[punkte.length - 1].x
                    se = weg.L + L - p.aL - punkte[0].x
                }
                stuecke.push({ sa, se, stab: p, punkte, gegen: gegen(p) })
            }
            if (gegen(p)) stuecke.reverse()
            weg.abschnitte.push(...stuecke)
            weg.L += L
            namen.push(stab_text(p))
        }
        weg.text = namen.join(', ')
        wege.push(weg)
    }
    return wege
}

//---------------------------------------------------------------------------------------------------------------
function x_im_stab(a: TWegAbschnitt, s: number): number {
    //-----------------------------------------------------------------------------------------------------------
    const erster = a.punkte[0].x
    const letzter = a.punkte[a.punkte.length - 1].x
    let x = erster + (s - a.sa)
    if (a.gegen) x = letzter - (s - a.sa)
    return Math.min(Math.max(x, erster), letzter)
}

//---------------------------------------------------------------------------------------------------------------
function lastzug_stellen(weg: TFahrweg, art: TLastrichtung, F: number[], d: number[], umgekehrt: boolean, bester: { max: TEinflussStellung | null, min: TEinflussStellung | null }) {
    //-----------------------------------------------------------------------------------------------------------
    // Ungünstigste Stellungen auf einem Fahrweg. s0 ist die Lauflänge der ersten Last. Steht eine Last auf der Grenze eines Abschnitts
    // (Stabende, Lager, Sprung), kann S(s0) springen oder knicken. Zwischen zwei solchen Stellungen ist S(s0) glatt.
    const grenzen: number[] = []
    for (let i = 0; i < F.length; i++) {
        for (const a of weg.abschnitte) grenzen.push(a.sa - d[i], a.se - d[i])
    }
    grenzen.sort((a, b) => a - b)

    // auf welchem Abschnitt steht jede Last? In einem Intervall bleibt das gleich, darum gilt an seinen Enden der Wert von innen
    const abschnitte_bei = (s0: number) => {
        const liste: (TWegAbschnitt | null)[] = []
        for (const abstand of d) {
            const s = s0 + abstand
            liste.push(weg.abschnitte.find((a) => s >= a.sa && s <= a.se) ?? null)
        }
        return liste
    }
    const summe = (s0: number, auf: (TWegAbschnitt | null)[]) => {
        let S = 0.0
        for (let i = 0; i < F.length; i++) {
            const a = auf[i]
            if (a !== null) S += F[i] * eta_im_abschnitt(a.punkte, art, x_im_stab(a, s0 + d[i]))
        }
        return S
    }
    const stellung = (s0: number, auf: (TWegAbschnitt | null)[], wert: number): TEinflussStellung => {
        const achsen: TEinflussAchse[] = []
        for (let i = 0; i < F.length; i++) {
            const a = auf[i]
            if (a === null) {
                achsen.push({ F: F[i], stab: null, x: 0.0, eta: 0.0 })
            } else {
                const x = x_im_stab(a, s0 + d[i])
                achsen.push({ F: F[i], stab: a.stab, x, eta: eta_im_abschnitt(a.punkte, art, x) })
            }
        }
        return { wert, weg: weg.text, umgekehrt, achsen }
    }

    const N = 8
    const g = (Math.sqrt(5.0) - 1.0) / 2.0
    for (let k = 1; k < grenzen.length; k++) {
        const a = grenzen[k - 1]
        const b = grenzen[k]
        if (b - a < 1.0e-9) continue
        const auf = abschnitte_bei((a + b) / 2.0)
        const S: number[] = []
        for (let i = 0; i <= N; i++) S.push(summe(a + (b - a) * i / N, auf))

        for (const vorzeichen of [1.0, -1.0]) {
            let bisher = 0.0
            if (vorzeichen > 0.0 && bester.max !== null) bisher = bester.max.wert
            if (vorzeichen < 0.0 && bester.min !== null) bisher = -bester.min.wert
            let stelle = 0
            for (let i = 1; i <= N; i++) {
                if (vorzeichen * (S[i] - S[stelle]) > 1.0e-9 * Math.abs(S[stelle])) stelle = i
            }
            let s0 = a + (b - a) * stelle / N
            let wert = S[stelle]
            // zwischen den Rasterpunkten liegt der Wert nur wenig höher, das Nachrechnen lohnt sich nur in der Nähe des besten
            const streuung = Math.max(...S) - Math.min(...S)
            if (vorzeichen * wert + streuung > bisher && streuung > 0.0) {
                let x1 = a + (b - a) * Math.max(stelle - 1, 0) / N
                let x2 = a + (b - a) * Math.min(stelle + 1, N) / N
                for (let i = 0; i < 45; i++) {
                    const m1 = x2 - g * (x2 - x1)
                    const m2 = x1 + g * (x2 - x1)
                    if (vorzeichen * summe(m1, auf) > vorzeichen * summe(m2, auf)) x2 = m2
                    else x1 = m1
                }
                const fein = summe((x1 + x2) / 2.0, auf)
                if (vorzeichen * (fein - wert) > 1.0e-8 * Math.abs(wert)) {
                    wert = fein
                    s0 = (x1 + x2) / 2.0
                }
            }
            if (vorzeichen * wert <= bisher + 1.0e-8 * Math.max(1.0, bisher)) continue
            if (vorzeichen > 0.0) bester.max = stellung(s0, auf, wert)
            else bester.min = stellung(s0, auf, wert)
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_auswerten() {
    //-----------------------------------------------------------------------------------------------------------
    // nach einfluss_auswerten: Flächen und ungünstigste Laststellungen aller Einflusslinien für alle Lastrichtungen
    einfluss_auswertungen = []
    const { F, d, umkehren } = einfluss_lasten
    const F_um: number[] = []
    const d_um: number[] = []
    for (let i = F.length - 1; i >= 0; i--) {
        F_um.push(F[i])
        d_um.push(d[F.length - 1] - d[i])
    }
    for (const staebe of einfluss_ergebnisse) {
        const auswerten = (art: TLastrichtung): TEinflussAuswertung => {
            const ergebnis: TEinflussAuswertung = { flaeche_pos: 0.0, flaeche_neg: 0.0, zug_max: null, zug_min: null }
            for (const s of staebe) {
                for (const bereich of einfluss_bereiche(s, art)) {
                    const flaeche = bereich.flaeche * q_faktor(s.stab, art)
                    if (flaeche > 0.0) ergebnis.flaeche_pos += flaeche
                    else ergebnis.flaeche_neg += flaeche
                }
            }
            if (F.length > 0) {
                const bester: { max: TEinflussStellung | null, min: TEinflussStellung | null } = { max: null, min: null }
                for (const weg of fahrwege_bilden(staebe, art)) {
                    lastzug_stellen(weg, art, F, d, false, bester)
                    if (umkehren && F.length > 1) lastzug_stellen(weg, art, F_um, d_um, true, bester)
                }
                ergebnis.zug_max = bester.max
                ergebnis.zug_min = bester.min
            }
            return ergebnis
        }
        einfluss_auswertungen.push({ vertikal: auswerten('vertikal'), horizontal: auswerten('horizontal'), senkrecht: auswerten('senkrecht') })
    }
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_groesstwert(nr: number, art: TLastrichtung, vorzeichen: number): { q: number, zug: number, S: number } {
    //-----------------------------------------------------------------------------------------------------------
    // max S (vorzeichen = 1) bzw. min S (−1) aus Gleichlast und Lastzug zusammen, in kN bzw. kNm
    const a = einfluss_auswertungen[nr][art]
    let q = einfluss_lasten.q * a.flaeche_pos
    let zug = a.zug_max?.wert ?? 0.0
    if (vorzeichen < 0.0) {
        q = einfluss_lasten.q * a.flaeche_neg
        zug = a.zug_min?.wert ?? 0.0
    }
    return { q, zug, S: q + zug }
}
