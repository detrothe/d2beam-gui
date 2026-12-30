// Einflusslinien (Berechnungsart '4'): Sammeln der eingegebenen Linien, Auswertung der Biegelinien und CSV.
// Satz von Betti: Der Sprung +1 an der Stelle der gesuchten Größe erzeugt eine Biegelinie, deren Ordinaten in Richtung der
// Last die Einflusslinie sind (Theorie-Handbuch, Kapitel Einflusslinien). Jede Einflusslinie ist ein Lastfall, der nur ihren Sprung
// enthält. Den Sprung setzt cad_rechnen.ts an, gerechnet wird mit statik_th1 in rechnen.ts.
// Verformungen u, w und φ (Satz von Maxwell): statt des Sprungs wirkt an der Stelle x die Last bzw. das Moment 1.
// Eingegeben werden die Linien an den Stäben und Lagern (TCAD_Stab.einfluss, TCAD_Lager.einfluss in CCAD_element.ts).
import { msg, str } from '@lit/localize'
import { CADNodes } from './cad_node'
import { CAD_LAGER, CAD_STAB, list } from './cad_zustand'
import { disp_print } from './rechnen_ergebnisse'
import { FACHWERK, System } from './globals'
import { el } from './rechnen_system'
import { node } from './rechnen_zustand'
import { ist_biegestab } from './stabtypen'
import { myFormat } from './utility'

// Sprung, mit dem gerechnet wird: 1000 mm = 1 m bzw. 1000 mrad = 1
export const EINHEITSSPRUNG = 1000.0
// Last für die Einflusslinien der Verformungen in kN bzw. kNm: Die Wege in m sind dann die Ordinaten in mm/kN bzw. mrad/kN
export const EINHEITSLAST = 1000.0

// Größen am Stab, der Index ist TEinflusslinie.richtung: Schnittgrößen, ab ERSTE_VERFORMUNG Verformungen (u nach rechts, w nach
// unten, φ gegen den Uhrzeigersinn wie die Knotenverdrehung)
export const GROESSEN_STAB: ('N' | 'V' | 'M' | 'u' | 'w' | 'phi')[] = ['N', 'V', 'M', 'u', 'w', 'phi']
export const ERSTE_VERFORMUNG = 3

export type TLastrichtung = 'vertikal' | 'horizontal' | 'senkrecht'      // nach unten, nach rechts, zur gestrichelten Faser

export interface TEinflusslinie {
    name: string                 // eindeutig, für die Auswahl
    groesse: string              // N, V, M, u, w, φ, Ax, Az, My (bei gedrehtem Lager Ax', Az')
    einheit: string              // '' oder 'm', bei Verformungen 'mm/kN' oder 'mrad/kN'
    verformung: boolean          // u, w, φ
    obj: any                     // Stab bzw. Lager aus dem Tab System
    richtung: number             // Stab: Index in GROESSEN_STAB; Lager: 0 = x', 1 = z', 2 = φ
    am_lager: boolean
    x: number                    // nur Stab: Stelle ab Beginn des elastischen Stabteils
}

export interface TEinflussPunkt {
    x: number                    // ab Beginn des elastischen Stabteils, im starren Ende am Anfang negativ
    vertikal: number             // Ordinate für die Last 1 lotrecht nach unten
    horizontal: number           // nach rechts
    senkrecht: number            // Ordinate für die Last 1 senkrecht zum Stab (lokale z-Richtung)
}
export interface TEinflussExtrem { x: number, wert: number }

// Ein Eingabestab mit den Ordinaten einer Einflusslinie. An einem Sprung stehen zwei Punkte mit gleichem x hintereinander
export interface TEinflussStabErgebnis {
    stab: TEinflussStabPlan
    punkte: TEinflussPunkt[]
    abschnitte: TEinflussPunkt[][]       // dieselben Punkte je Element bzw. starrem Ende, innerhalb verläuft η glatt
    max: { vertikal: TEinflussExtrem, horizontal: TEinflussExtrem, senkrecht: TEinflussExtrem }
    min: { vertikal: TEinflussExtrem, horizontal: TEinflussExtrem, senkrecht: TEinflussExtrem }
}

// Aufteilung der Eingabestäbe in FE-Elemente, setzt cad_rechnen.ts
export interface TEinflussStabPlan {
    obj: any                     // TCAD_Stab
    elNo: number                 // Nummer im Tab Ergebnisse
    ID: number                   // Nummer im Tab System
    lastgurt: boolean
    biegestab: boolean           // sonst Fachwerkstab: η linear zwischen den Knoten
    knoten: number[]             // FE-Knoten
    elemente: number[]           // FE-Elemente
    xs: number[]                 // Teilungspunkte ab Beginn des elastischen Stabteils
    L_el: number
    aL: number
    aR: number
    x1: number                   // Stabanfang
    z1: number
    co: number
    si: number
}

export let einfluss_liste: TEinflusslinie[] = []
export let einfluss_staebe: TEinflussStabPlan[] = []
export let einfluss_ergebnisse: TEinflussStabErgebnis[][] = []       // je Einflusslinie die Stäbe mit „Last fährt über diesen Stab“

export function set_einfluss_staebe(staebe: TEinflussStabPlan[]) { einfluss_staebe = staebe }

//---------------------------------------------------------------------------------------------------------------
export function lager_groesse(richtung: number, phi: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Bezeichnung wie in der Tabelle „Lagerreaktionen“, mit Strich beim gedrehten Lager
    if (richtung === 2) return 'My'
    let text = 'Ax'
    if (richtung === 1) text = 'Az'
    if (phi !== 0.0) text += "'"
    return text
}

//---------------------------------------------------------------------------------------------------------------
export function groesse_text(groesse: string): string {
    //-----------------------------------------------------------------------------------------------------------
    if (groesse === 'phi') return 'φ'
    return groesse
}

//---------------------------------------------------------------------------------------------------------------
export function vorgabename_stab(groesse: string, stab_ID: number, x: number, biegestab: boolean): string {
    //-----------------------------------------------------------------------------------------------------------
    // Die Normalkraft eines Fachwerkstabs hat keine Stelle x
    const text = groesse_text(groesse)
    const verformung = GROESSEN_STAB.findIndex((g) => g === groesse) >= ERSTE_VERFORMUNG
    if (!biegestab && !verformung) return msg(str`${text} Stab ${stab_ID}`)
    return msg(str`${text} Stab ${stab_ID}, x = ${myFormat(x, 0, 3)} m`)
}

//---------------------------------------------------------------------------------------------------------------
export function vorgabename_lager(richtung: number, phi: number, knoten_ID: number): string {
    //-----------------------------------------------------------------------------------------------------------
    return msg(str`${lager_groesse(richtung, phi)} Knoten ${knoten_ID}`)
}

//---------------------------------------------------------------------------------------------------------------
export function stab_ist_biegestab(obj: any): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // sonst Fachwerkstab: System Fachwerk oder Stabtyp 1–3
    return System !== FACHWERK && ist_biegestab(obj.get_stabtyp())
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_sammeln() {
    //-----------------------------------------------------------------------------------------------------------
    // alle Einflusslinien des Systems in der Reihenfolge der Eingabe; gleiche Namen bekommen eine Nummer
    einfluss_liste = []
    einfluss_ergebnisse = []
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_STAB) {
            for (const linie of obj.einfluss) {
                const richtung = GROESSEN_STAB.indexOf(linie.groesse)
                const verformung = richtung >= ERSTE_VERFORMUNG
                let einheit = ''
                if (linie.groesse === 'M') einheit = 'm'
                if (verformung) einheit = 'mm/kN'
                if (linie.groesse === 'phi') einheit = 'mrad/kN'
                let name = linie.name
                if (name === '') name = vorgabename_stab(linie.groesse, obj.ID, linie.x, stab_ist_biegestab(obj))
                einfluss_liste.push({ name, groesse: groesse_text(linie.groesse), einheit, verformung, obj, richtung, am_lager: false, x: linie.x })
            }
        } else if (obj.elTyp === CAD_LAGER) {
            for (const linie of obj.einfluss) {
                let einheit = ''
                if (linie.richtung === 2) einheit = 'm'
                let name = linie.name
                if (name === '') name = vorgabename_lager(linie.richtung, obj.node.phi, CADNodes[obj.index1].ID)
                const groesse = lager_groesse(linie.richtung, obj.node.phi)
                einfluss_liste.push({ name, groesse, einheit, verformung: false, obj, richtung: linie.richtung, am_lager: true, x: 0.0 })
            }
        }
    }
    const vergeben = new Set<string>()
    for (const linie of einfluss_liste) {
        const grundname = linie.name
        let nr = 2
        while (vergeben.has(linie.name)) {
            linie.name = grundname + ' (' + nr + ')'
            nr++
        }
        vergeben.add(linie.name)
    }
}

//---------------------------------------------------------------------------------------------------------------
export function knotenweg(knoten: number, lf: number): { u: number, w: number, phi: number } {
    //-----------------------------------------------------------------------------------------------------------
    // Weg eines FE-Knotens in m bzw. rad, global (disp_print liegt im Koordinatensystem des Knotens vor, in mm und mrad)
    const ur = disp_print._(knoten + 1, 1, lf) / 1000.0
    const wr = disp_print._(knoten + 1, 2, lf) / 1000.0
    const phi = disp_print._(knoten + 1, 3, lf) / 1000.0
    const co = node[knoten].co, si = node[knoten].si
    return { u: co * ur + si * wr, w: -si * ur + co * wr, phi }
}

//---------------------------------------------------------------------------------------------------------------
function kubisch(xs: number[], ys: number[], x: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Polynom nach Lagrange durch die Punkte (xs, ys)
    let summe = 0.0
    for (let i = 0; i < xs.length; i++) {
        let anteil = ys[i]
        for (let j = 0; j < xs.length; j++) {
            if (j !== i) anteil *= (x - xs[j]) / (xs[i] - xs[j])
        }
        summe += anteil
    }
    return summe
}

//---------------------------------------------------------------------------------------------------------------
export function eta_im_abschnitt(punkte: TEinflussPunkt[], art: TLastrichtung, x: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Ordinate an der Stelle x zwischen den Punkten eines Abschnitts: durch die vier nächsten Punkte ein Polynom dritten Grades
    // (ohne Bettung und Voute genau), bei zwei Punkten (starres Ende, Fachwerkstab) linear
    let i = 0
    while (i < punkte.length - 2 && punkte[i + 1].x < x) i++
    if (punkte.length < 4) {
        const a = punkte[i]
        const b = punkte[i + 1]
        return a[art] + (b[art] - a[art]) * (x - a.x) / (b.x - a.x)
    }
    const anfang = Math.min(Math.max(i - 1, 0), punkte.length - 4)
    let summe = 0.0
    for (let j = anfang; j < anfang + 4; j++) {
        let anteil = punkte[j][art]
        for (let k = anfang; k < anfang + 4; k++) {
            if (k !== j) anteil *= (x - punkte[k].x) / (punkte[j].x - punkte[k].x)
        }
        summe += anteil
    }
    return summe
}

//---------------------------------------------------------------------------------------------------------------
function extremwert_zwischen(xs: number[], ys: number[], a: number, b: number, vorzeichen: number): TEinflussExtrem {
    //-----------------------------------------------------------------------------------------------------------
    // größter Wert von vorzeichen·y im Intervall a bis b, Suche mit dem Goldenen Schnitt
    const g = (Math.sqrt(5.0) - 1.0) / 2.0
    const f = (x: number) => vorzeichen * kubisch(xs, ys, x)
    let x1 = b - g * (b - a)
    let x2 = a + g * (b - a)
    let f1 = f(x1)
    let f2 = f(x2)
    for (let k = 0; k < 60; k++) {
        if (f1 > f2) {
            b = x2
            x2 = x1; f2 = f1
            x1 = b - g * (b - a); f1 = f(x1)
        } else {
            a = x1
            x1 = x2; f1 = f2
            x2 = a + g * (b - a); f2 = f(x2)
        }
    }
    const x = (a + b) / 2.0
    return { x, wert: kubisch(xs, ys, x) }
}

//---------------------------------------------------------------------------------------------------------------
function groesstwert(abschnitte: TEinflussPunkt[][], art: TLastrichtung, vorzeichen: number): TEinflussExtrem {
    //-----------------------------------------------------------------------------------------------------------
    // Größtwert (vorzeichen = 1) bzw. Kleinstwert (−1) eines Stabes. Innerhalb eines Elements ist die Biegelinie ein Polynom
    // dritten Grades (mit Bettung fast), darum je Element neben dem größten Punkt mit den vier nächsten Punkten nachrechnen
    let bester: TEinflussExtrem = { x: abschnitte[0][0].x, wert: abschnitte[0][0][art] }
    for (const punkte of abschnitte) {
        let stelle = 0
        for (let i = 1; i < punkte.length; i++) {
            if (vorzeichen * (punkte[i][art] - punkte[stelle][art]) > 1.0e-12) stelle = i
        }
        let neu: TEinflussExtrem = { x: punkte[stelle].x, wert: punkte[stelle][art] }
        if (punkte.length >= 4) {                               // sonst starres Ende oder Fachwerkstab: linear
            const anfang = Math.min(Math.max(stelle - 1, 0), punkte.length - 4)
            const xs: number[] = []
            const ys: number[] = []
            for (let i = anfang; i < anfang + 4; i++) {
                xs.push(punkte[i].x)
                ys.push(punkte[i][art])
            }
            const a = punkte[Math.max(stelle - 1, 0)].x
            const b = punkte[Math.min(stelle + 1, punkte.length - 1)].x
            const zwischen = extremwert_zwischen(xs, ys, a, b, vorzeichen)
            if (vorzeichen * (zwischen.wert - neu.wert) > 1.0e-9 * Math.max(1.0, Math.abs(neu.wert))) neu = zwischen
        }
        if (vorzeichen * (neu.wert - bester.wert) > 1.0e-12) bester = neu
    }
    return bester
}

//---------------------------------------------------------------------------------------------------------------
function stab_auswerten(plan: TEinflussStabPlan, lf: number): TEinflussStabErgebnis {
    //-----------------------------------------------------------------------------------------------------------
    const punkt = (x: number, u: number, w: number): TEinflussPunkt => {      // u, w global
        return { x: x, vertikal: w, horizontal: u, senkrecht: -plan.si * u + plan.co * w }
    }
    const abschnitte: TEinflussPunkt[][] = []
    const A = knotenweg(plan.knoten[0], lf)
    const E = knotenweg(plan.knoten[plan.knoten.length - 1], lf)

    if (!plan.biegestab) {
        abschnitte.push([punkt(0.0, A.u, A.w), punkt(plan.L_el, E.u, E.w)])
    } else {
        // Knoten am Anfang bzw. starres Ende
        if (plan.aL > 0.0) {
            abschnitte.push([punkt(-plan.aL, A.u, A.w), punkt(0.0, A.u + plan.aL * A.phi * plan.si, A.w - plan.aL * A.phi * plan.co)])
        } else {
            abschnitte.push([punkt(0.0, A.u, A.w)])
        }
        for (let k = 0; k < plan.elemente.length; k++) {
            const e = el[plan.elemente[k]]
            const n = e.nTeilungen
            const u: number[] = new Array(n)
            const w: number[] = new Array(n)
            const phi: number[] = new Array(n)
            e.get_elementSchnittgroesse_u_w_phi(u, w, phi, lf - 1, false)
            const punkte: TEinflussPunkt[] = []
            for (let i = 0; i < n; i++) {
                const x = plan.xs[k] + e.x_[i]
                punkte.push(punkt(x, plan.co * u[i] - plan.si * w[i], plan.si * u[i] + plan.co * w[i]))
            }
            abschnitte.push(punkte)
        }
        if (plan.aR > 0.0) {
            const am_stab = punkt(plan.L_el, E.u - plan.aR * E.phi * plan.si, E.w + plan.aR * E.phi * plan.co)
            abschnitte.push([am_stab, punkt(plan.L_el + plan.aR, E.u, E.w)])
        } else {
            abschnitte.push([punkt(plan.L_el, E.u, E.w)])
        }
    }

    // doppelte Punkte an den Elementgrenzen nur behalten, wenn die Linie dort springt
    const alle: TEinflussPunkt[] = []
    for (const punkte of abschnitte) {
        for (const p of punkte) {
            if (Math.abs(p.vertikal) < 1.0e-12) p.vertikal = 0.0
            if (Math.abs(p.horizontal) < 1.0e-12) p.horizontal = 0.0
            if (Math.abs(p.senkrecht) < 1.0e-12) p.senkrecht = 0.0
            if (alle.length > 0) {
                const letzter = alle[alle.length - 1]
                const gleiche_stelle = Math.abs(letzter.x - p.x) < 1.0e-9 * Math.max(1.0, plan.L_el)
                const sprung = Math.max(Math.abs(letzter.vertikal - p.vertikal), Math.abs(letzter.horizontal - p.horizontal))
                if (gleiche_stelle && sprung < 1.0e-7) continue
            }
            alle.push(p)
        }
    }

    return {
        stab: plan,
        punkte: alle,
        abschnitte,
        max: { vertikal: groesstwert(abschnitte, 'vertikal', 1.0), horizontal: groesstwert(abschnitte, 'horizontal', 1.0), senkrecht: groesstwert(abschnitte, 'senkrecht', 1.0) },
        min: { vertikal: groesstwert(abschnitte, 'vertikal', -1.0), horizontal: groesstwert(abschnitte, 'horizontal', -1.0), senkrecht: groesstwert(abschnitte, 'senkrecht', -1.0) },
    }
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_auswerten() {
    //-----------------------------------------------------------------------------------------------------------
    // nach statik_th1: Ordinaten aller Einflusslinien
    einfluss_ergebnisse = []
    for (let i = 0; i < einfluss_liste.length; i++) {
        const staebe: TEinflussStabErgebnis[] = []
        for (const plan of einfluss_staebe) {
            if (plan.lastgurt) staebe.push(stab_auswerten(plan, i + 1))
        }
        einfluss_ergebnisse.push(staebe)
    }
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_extrem(nr: number, art: TLastrichtung): { max: TEinflussExtrem, max_stab: string, min: TEinflussExtrem, min_stab: string } | null {
    //-----------------------------------------------------------------------------------------------------------
    // größte und kleinste Ordinate über alle Stäbe der Einflusslinie nr (ab 0)
    const staebe = einfluss_ergebnisse[nr]
    if (!staebe || staebe.length === 0) return null
    let max = staebe[0].max[art]
    let min = staebe[0].min[art]
    let max_stab = stab_text(staebe[0].stab)
    let min_stab = max_stab
    for (const s of staebe) {
        if (s.max[art].wert > max.wert + 1.0e-9) {
            max = s.max[art]
            max_stab = stab_text(s.stab)
        }
        if (s.min[art].wert < min.wert - 1.0e-9) {
            min = s.min[art]
            min_stab = stab_text(s.stab)
        }
    }
    return { max, max_stab, min, min_stab }
}

//---------------------------------------------------------------------------------------------------------------
export function stab_text(stab: TEinflussStabPlan): string {
    //-----------------------------------------------------------------------------------------------------------
    // Nummer wie im Tab Ergebnisse, dazu die ID aus dem Tab System, wenn sie abweicht (nach dem Löschen von Stäben)
    if (stab.ID === stab.elNo) return String(stab.elNo)
    return stab.elNo + ' (ID ' + stab.ID + ')'
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_csv(nr: number, sprache: string): string {
    //-----------------------------------------------------------------------------------------------------------
    // eine Einflusslinie: Stab, x, η vertikal, η horizontal, η senkrecht. Trennzeichen wie csv_text in zv_export.ts
    const komma = (1.5).toLocaleString(sprache).includes(',')
    let trenner = ','
    if (komma) trenner = ';'
    const zahl = (x: number) => {
        let text = String(Number(x.toFixed(9)))
        if (komma) text = text.replace('.', ',')
        return text
    }
    const linie = einfluss_liste[nr]
    let einheit = '[-]'
    if (linie.einheit !== '') einheit = '[' + linie.einheit + ']'
    const kopf = [msg('Stab'), 'x [m]', 'η ' + msg('vertikal') + ' ' + einheit, 'η ' + msg('horizontal') + ' ' + einheit, 'η ' + msg('senkrecht zum Stab') + ' ' + einheit]
    const zeilen: string[] = ['"' + linie.name.replace(/"/g, '""') + '"', kopf.join(trenner)]
    for (const s of einfluss_ergebnisse[nr]) {
        for (const p of s.punkte) {
            zeilen.push([stab_text(s.stab), zahl(p.x), zahl(p.vertikal), zahl(p.horizontal), zahl(p.senkrecht)].join(trenner))
        }
    }
    return '\uFEFF' + zeilen.join('\r\n') + '\r\n'       // mit BOM, sonst liest Excel Umlaute falsch
}
