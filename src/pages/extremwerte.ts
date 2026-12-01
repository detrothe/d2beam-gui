// Extremwerte der Schnittgrößen entlang der Stäbe
// ------------------------------------------------
// Für jeden Lastfall bzw. jede Kombination werden je FE-Element die lokalen Maxima und Minima von
// N, V und M gesucht (bei Th. II. O. zusätzlich die Nachweisschnittgrößen Nb, Vb).
//
// - Im Inneren eines Elements: Vorzeichenwechsel der Steigung auf einem feinen Raster suchen, dann die
//   Stelle mit dem Goldenen Schnitt auf Rechengenauigkeit bestimmen. Ausgewertet wird dieselbe Funktion,
//   mit der das Element seine Stützstellen berechnet (sg_punkt), die Werte sind also exakt.
//   Liegt die Stelle nicht auf einer Stützstelle, wird sie als zusätzliche Zeile eingefügt.
// - An den Zwischenknoten eines geteilten Stabes (Einzellasten, Elementteilung): Knick bzw. Sprung,
//   die Endzeilen der beiden Teilelemente werden markiert.
// - An den Enden eines Eingabestabes wird nicht markiert (Stabendgrößen stehen in eigener Tabelle).
//
// Ausgabe (Tabellen, PDF, Grafik) holt die Zeilen über sg_zeilen(), dort werden die zusätzlichen
// Stellen nach x einsortiert.

import { el_gruppe } from "./elementnamen"

export type TGroesse = 'N' | 'V' | 'M' | 'Nb' | 'Vb'

export interface TSGPunkt {
    N: number; V: number; M: number; Nb: number; Vb: number
    u: number; w: number; phi: number; uG: number; wG: number; phiG: number
    press: number
}

export interface TMarke { g: TGroesse; max: boolean }

/** Extremwerte eines Elements in einem Lastfall bzw. einer Kombination */
export class TExtremaElement {
    punkte: { x: number; p: TSGPunkt; marken: TMarke[] }[] = []     // zusätzliche Stellen im Inneren, nach x sortiert
    marken: TMarke[][] = []                                          // Marken an vorhandenen Stützstellen (Index iteil)
    flach = new Set<TGroesse>()                                     // Schnittgrößen ohne nennenswerte Änderung im Element
    constructor(n: number) {
        for (let i = 0; i < n; i++) this.marken.push([])
    }
}

/** Was ein Element für die Extremwertsuche bereitstellen muss (CTimoshenko_beam) */
export interface IExtremElement {
    isActive: boolean
    nTeilungen: number
    x_: number[]
    sl: number
    nod1: number
    nod2: number
    extrema: (TExtremaElement | undefined)[]
    hat_sg_punkt(lf_index: number): boolean
    sg_punkt(lf_index: number, x: number): TSGPunkt
    sg_stuetzstelle(lf_index: number, i: number): TSGPunkt
}

const N_ZWISCHEN = 4          // Rasterintervalle je Stützstellenintervall
const REL_TOL = 1e-8          // Toleranz relativ zum Größtwert der Schnittgröße im Lastfall
const REL_X = 1e-6            // Stellen näher als REL_X * L gelten als gleich
const REL_NACHBAR = 1e-3      // Abstand der Vergleichsstelle neben einem Knoten, relativ zur Elementlänge
// Schwankt eine Schnittgröße innerhalb eines Elements weniger als REL_ELEM * (Größtwert im Element) bzw.
// REL_GESAMT * (Größtwert im Lastfall), werden dort keine Extremwerte ausgewiesen (z. B. die nur durch
// V·φ veränderliche Normalkraft der Nachweisschnittgrößen, Ausklingen der Biegelinie bei Bettung)
const REL_ELEM = 1e-3
const REL_GESAMT = 1e-4
// Ein Sprung an einem Zwischenknoten (z. B. Einzelmoment) muss größer sein als REL_SPRUNG * (Größtwert im
// Lastfall). Bei Th. II. O. passen die Endwerte benachbarter Elemente wegen der Gleichgewichtsiteration nur
// auf etwa 1e-8 relativ zusammen; das ist kein Sprung und darf keine Extremwerte am Knoten erzeugen.
const REL_SPRUNG = 1e-4


function ist_extrem_element(e: any): e is IExtremElement {
    return e && typeof e.sg_punkt === 'function' && typeof e.hat_sg_punkt === 'function'
}

//---------------------------------------------------------------------------------------------
function golden(f: (x: number) => number, a: number, b: number, tolx: number): number {
    // Maximum von f in [a, b] (f dort unimodal)
    const gr = (Math.sqrt(5.0) - 1.0) / 2.0
    let c = b - gr * (b - a), d = a + gr * (b - a)
    let fc = f(c), fd = f(d)
    for (let iter = 0; iter < 200 && (b - a) > tolx; iter++) {
        if (fc >= fd) { b = d; d = c; fd = fc; c = b - gr * (b - a); fc = f(c) }
        else { a = c; c = d; fc = fd; d = a + gr * (b - a); fd = f(d) }
    }
    return (a + b) / 2.0
}

//---------------------------------------------------------------------------------------------
function marke_dazu(liste: TMarke[], m: TMarke) {
    if (!liste.some(k => k.g === m.g && k.max === m.max)) liste.push(m)
}

//---------------------------------------------------------------------------------------------
function extrema_innen(e: IExtremElement, lf_index: number, groessen: TGroesse[], tol: Record<string, number>): TExtremaElement {

    const n = e.nTeilungen
    const xs = e.x_
    const L = e.sl
    const erg = new TExtremaElement(n)
    const dx_gleich = REL_X * L

    // Abschnitte mit streng steigendem x (doppelte Stützstellen = Sprungstelle, nur bei alten Dateien im Inneren)
    const abschnitte: [number, number][] = []
    let i0 = 0
    for (let i = 1; i < n; i++) {
        if (xs[i] - xs[i - 1] < 1e-12 * L) {
            if (i - 1 > i0) abschnitte.push([i0, i - 1])
            i0 = i
        }
    }
    if (n - 1 > i0) abschnitte.push([i0, n - 1])

    for (const [ia, ib] of abschnitte) {

        // Raster: Stützstellen (gespeicherte Werte), Zwischenpunkte und Punkte dicht an den Abschnittsenden
        const raster: { x: number; p: TSGPunkt }[] = []
        for (let i = ia; i <= ib; i++) {
            raster.push({ x: xs[i], p: e.sg_stuetzstelle(lf_index, i) })
            if (i === ib) break
            const xa = xs[i], xb = xs[i + 1], h = xb - xa
            if (i === ia) { const x = xa + 1e-4 * h; raster.push({ x, p: e.sg_punkt(lf_index, x) }) }
            for (let k = 1; k < N_ZWISCHEN; k++) {
                const x = xa + h * k / N_ZWISCHEN
                raster.push({ x, p: e.sg_punkt(lf_index, x) })
            }
            if (i + 1 === ib) { const x = xb - 1e-4 * h; raster.push({ x, p: e.sg_punkt(lf_index, x) }) }
        }

        const xA = xs[ia], xB = xs[ib]

        for (const g of groessen) {
            const t = tol[g]
            if (!(t > 0.0)) continue
            const v = raster.map(r => r.p[g])
            let vmin = Infinity, vmax = -Infinity, amax = 0.0
            for (const w of v) { vmin = Math.min(vmin, w); vmax = Math.max(vmax, w); amax = Math.max(amax, Math.abs(w)) }
            if (vmax - vmin < Math.max(REL_ELEM * amax, REL_GESAMT * t / REL_TOL)) {
                erg.flach.add(g)
                continue
            }
            // Steigungsvorzeichen der Rasterintervalle (0 = innerhalb der Toleranz flach)
            const s: number[] = []
            for (let j = 0; j < v.length - 1; j++) {
                const d = v[j + 1] - v[j]
                s.push(d > t ? 1 : (d < -t ? -1 : 0))
            }
            let j = 0
            while (j < s.length) {
                if (s[j] === 0) { j++; continue }
                // Ende der Folge gleichen Vorzeichens, dann höchstens 2 flache Intervalle, dann Gegenvorzeichen
                let k = j
                while (k + 1 < s.length && s[k + 1] === s[j]) k++
                let m = k + 1, nflach = 0
                while (m < s.length && s[m] === 0 && nflach < 3) { m++; nflach++ }
                if (m < s.length && s[m] === -s[j] && nflach <= 2) {
                    const istMax = s[j] > 0
                    const a = raster[k].x, b = raster[m + 1].x
                    const f = istMax ? (x: number) => e.sg_punkt(lf_index, x)[g] : (x: number) => -e.sg_punkt(lf_index, x)[g]
                    const xe = golden(f, a, b, 1e-12 * L)

                    if (xe - xA > dx_gleich && xB - xe > dx_gleich) {
                        const marke: TMarke = { g, max: istMax }
                        // auf einer Stützstelle?
                        let iStuetz = -1
                        for (let i = ia + 1; i < ib; i++) if (Math.abs(xs[i] - xe) <= dx_gleich) { iStuetz = i; break }
                        if (iStuetz >= 0) {
                            marke_dazu(erg.marken[iStuetz], marke)
                        } else {
                            const vorh = erg.punkte.find(q => Math.abs(q.x - xe) <= dx_gleich)
                            if (vorh) marke_dazu(vorh.marken, marke)
                            else erg.punkte.push({ x: xe, p: e.sg_punkt(lf_index, xe), marken: [marke] })
                        }
                    }
                }
                j = m
            }
        }
    }
    erg.punkte.sort((a, b) => a.x - b.x)
    return erg
}

//---------------------------------------------------------------------------------------------
function extrema_knoten(links: IExtremElement, rechts: IExtremElement, lf_index: number, groessen: TGroesse[], tol: Record<string, number>) {
    // Zwischenknoten eines geteilten Stabes: Ende von "links" = Anfang von "rechts"

    const nL = links.nTeilungen
    const pL = links.sg_stuetzstelle(lf_index, nL - 1)
    const pR = rechts.sg_stuetzstelle(lf_index, 0)
    const qL = links.sg_punkt(lf_index, links.sl * (1.0 - REL_NACHBAR))
    const qR = rechts.sg_punkt(lf_index, rechts.sl * REL_NACHBAR)
    const exL = links.extrema[lf_index]!, exR = rechts.extrema[lf_index]!

    for (const g of groessen) {
        const t = tol[g]
        if (!(t > 0.0)) continue
        const vL = pL[g], vR = pR[g], aL = qL[g], aR = qR[g]
        const sprung = Math.abs(vL - vR) > t * (REL_SPRUNG / REL_TOL)
        if (exL.flach.has(g) && exR.flach.has(g) &&
            Math.abs(vL - vR) < Math.max(REL_ELEM * Math.max(Math.abs(vL), Math.abs(vR)), REL_GESAMT * t / REL_TOL)) continue
        // Wert v mit Nachbarwert a auf der eigenen Seite und Wert o auf der anderen Seite:
        // Extremwert, wenn der Verlauf auf der eigenen Seite echt zum Knoten hin steigt (fällt)
        // und auf der anderen Seite nicht darüber (darunter) liegt
        const pruefe = (v: number, a: number, o: number, liste: TMarke[]) => {
            if (v > a + t && v >= o - t) marke_dazu(liste, { g, max: true })
            if (v < a - t && v <= o + t) marke_dazu(liste, { g, max: false })
        }
        pruefe(vL, aL, sprung ? vR : aR, exL.marken[nL - 1])
        pruefe(vR, aR, sprung ? vL : aL, exR.marken[0])
    }
}

//---------------------------------------------------------------------------------------------
/**
 * Extremwerte aller Elemente für einen Lastfall bzw. eine Kombination berechnen.
 * lf_index wie bei get_elementSchnittgroesse_*: Th. I. O. Lastfall 0..nlf-1, Kombination nlf + k;
 * Th. II. O. Kombination k.
 */
export function berechne_extremwerte(el: any[], nelem: number, lf_index: number, theorie2: boolean) {

    const groessen: TGroesse[] = theorie2 ? ['N', 'V', 'M', 'Nb', 'Vb'] : ['N', 'V', 'M']

    const elemente: IExtremElement[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        const e = el[ielem]
        if (ist_extrem_element(e)) e.extrema[lf_index] = undefined
        if (ist_extrem_element(e) && e.isActive && e.hat_sg_punkt(lf_index)) elemente[ielem] = e
    }

    // Toleranz je Schnittgröße aus dem Größtwert an den Stützstellen
    const tol: Record<string, number> = {}
    for (const g of groessen) {
        let S = 0.0
        for (const e of elemente) {
            if (!e) continue
            for (let i = 0; i < e.nTeilungen; i++) S = Math.max(S, Math.abs(e.sg_stuetzstelle(lf_index, i)[g]))
        }
        tol[g] = S > 1e-12 ? REL_TOL * S : 0.0
    }

    for (let ielem = 0; ielem < nelem; ielem++) {
        const e = elemente[ielem]
        if (e) e.extrema[lf_index] = extrema_innen(e, lf_index, groessen, tol)
    }

    for (let ielem = 0; ielem < nelem - 1; ielem++) {
        const a = elemente[ielem], b = elemente[ielem + 1]
        if (!a || !b) continue
        const g = el_gruppe(ielem)
        if (g < 0 || g !== el_gruppe(ielem + 1) || a.nod2 !== b.nod1) continue
        extrema_knoten(a, b, lf_index, groessen, tol)
    }

    // je Eingabestab zusätzlich das größte und das kleinste Moment, auch am Stabende (Stützmoment);
    // für die Bemessung (Stahlbeton) werden beide Seiten gebraucht. Werte ≈ 0 werden nicht markiert.
    if (tol['M'] > 0.0) {
        let i0 = 0
        while (i0 < nelem) {
            if (!elemente[i0]) { i0++; continue }
            let i1 = i0
            const g = el_gruppe(i0)
            while (g >= 0 && i1 + 1 < nelem && elemente[i1 + 1] && el_gruppe(i1 + 1) === g && elemente[i1]!.nod2 === elemente[i1 + 1]!.nod1) i1++
            stab_max_min_M(elemente.slice(i0, i1 + 1) as IExtremElement[], lf_index, tol['M'])
            i0 = i1 + 1
        }
    }
}

//---------------------------------------------------------------------------------------------
function stab_max_min_M(teile: IExtremElement[], lf_index: number, t: number) {

    // alle Stellen des Stabes: Stützstellen und eingefügte Punkte
    const stellen: { v: number; liste: TMarke[] }[] = []
    for (const e of teile) {
        const ex = e.extrema[lf_index]!
        for (let i = 0; i < e.nTeilungen; i++) stellen.push({ v: e.sg_stuetzstelle(lf_index, i).M, liste: ex.marken[i] })
        for (const q of ex.punkte) stellen.push({ v: q.p.M, liste: q.marken })
    }
    if (stellen.length === 0) return
    let vmax = -Infinity, vmin = Infinity
    for (const st of stellen) { vmax = Math.max(vmax, st.v); vmin = Math.min(vmin, st.v) }

    for (const [wert, max] of [[vmax, true], [vmin, false]] as [number, boolean][]) {
        if (Math.abs(wert) <= REL_GESAMT * t / REL_TOL) continue      // praktisch 0 (z. B. gelenkiges Stabende)
        for (const st of stellen) {
            if (Math.abs(st.v - wert) <= t) marke_dazu(st.liste, { g: 'M', max })
        }
    }
}


//---------------------------------------------------------------------------------------------
export interface TZeile {
    x: number
    N: number; V: number; M: number
    u: number; w: number; phi: number; press: number
    neu: boolean                      // zusätzlich eingefügte Stelle
    max: Set<string>                  // 'N' | 'V' | 'M': Maximum an dieser Stelle
    min: Set<string>
}

/**
 * Zeilen der Schnittgrößentabelle eines Elements: Stützstellen und eingefügte Extremstellen, nach x sortiert.
 * V und N wie bei get_elementSchnittgroesse_*: bei Th. II. O. mit use_gleichgewichtSG die
 * Gleichgewichtsschnittgrößen, sonst die Nachweisschnittgrößen.
 * gesamt: Verformungen mit Schiefstellung/Vorverformung (nur Th. II. O.)
 */
export function sg_zeilen(e: any, lf_index: number, use_gleichgewichtSG: boolean, theorie2: boolean, gesamt = false): TZeile[] {

    const n: number = e.nTeilungen
    const M = new Array(n), V = new Array(n), N = new Array(n), u = new Array(n), w = new Array(n), phi = new Array(n)
    const press = new Array(n).fill(0.0)
    e.get_elementSchnittgroesse_Moment(M, lf_index)
    e.get_elementSchnittgroesse_Querkraft(V, lf_index, use_gleichgewichtSG)
    e.get_elementSchnittgroesse_Normalkraft(N, lf_index, use_gleichgewichtSG)
    e.get_elementSchnittgroesse_u_w_phi(u, w, phi, lf_index, gesamt)
    if (typeof e.get_elementSchnittgroesse_bettung === 'function') e.get_elementSchnittgroesse_bettung(press, lf_index)

    const gV: TGroesse = (theorie2 && !use_gleichgewichtSG) ? 'Vb' : 'V'
    const gN: TGroesse = (theorie2 && !use_gleichgewichtSG) ? 'Nb' : 'N'
    const anzeige = (g: TGroesse): string | null => g === 'M' ? 'M' : (g === gV ? 'V' : (g === gN ? 'N' : null))
    const setze = (z: TZeile, marken: TMarke[]) => {
        for (const m of marken) {
            const a = anzeige(m.g)
            if (a) (m.max ? z.max : z.min).add(a)
        }
    }

    const ex: TExtremaElement | undefined = ist_extrem_element(e) ? e.extrema[lf_index] : undefined

    const zeilen: TZeile[] = []
    let ip = 0
    for (let i = 0; i < n; i++) {
        // eingefügte Stellen vor dieser Stützstelle
        if (ex) {
            while (ip < ex.punkte.length && ex.punkte[ip].x < e.x_[i]) {
                const q = ex.punkte[ip]
                const p = q.p
                const z: TZeile = {
                    x: q.x, M: p.M, V: p[gV], N: p[gN],
                    u: gesamt ? p.uG : p.u, w: gesamt ? p.wG : p.w, phi: gesamt ? p.phiG : p.phi, press: p.press,
                    neu: true, max: new Set(), min: new Set()
                }
                setze(z, q.marken)
                zeilen.push(z)
                ip++
            }
        }
        const z: TZeile = {
            x: e.x_[i], M: M[i], V: V[i], N: N[i], u: u[i], w: w[i], phi: phi[i], press: press[i],
            neu: false, max: new Set(), min: new Set()
        }
        if (ex && ex.marken[i]) setze(z, ex.marken[i])
        zeilen.push(z)
    }
    return zeilen
}

/** Text für die Spalte „Extremwert“, z. B. "max M, min V" */
export function marken_text(z: TZeile, symbolV = 'V'): string {
    const teile: string[] = []
    const sym = (g: string) => g === 'V' ? symbolV : g
    for (const g of ['M', 'V', 'N']) {
        if (z.max.has(g)) teile.push('max ' + sym(g))
        if (z.min.has(g)) teile.push('min ' + sym(g))
    }
    return teile.join(', ')
}
