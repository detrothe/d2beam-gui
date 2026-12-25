// Schichtenstab (Stufe 2 des Entwurfs doku/entwurf/schichtenstab_entwurf.md): Bernoulli-Stab mit Querschnitt aus
// Schichten und Bewehrungslagen, lineares Material, Theorie I. Ordnung und Th. II. O. Art A (Stufe 3a).
//
// Ansatz „Schichtenstab p“: u vom Grad p+1, w vom Grad p+2, Dehnung ε0 = u' und Krümmung κ = -w'' vom Grad p.
// Die inneren Freiheitsgrade (Blasen) bleiben erhalten wie in s3d: eigene Gleichungen im Gesamtsystem hinter den
// Gelenkfreiheitsgraden, ohne Transformation (an ihnen hängt nichts). Die 6 Endfreiheitsgrade laufen wie beim
// Timoshenko-Stab über transU (Gelenke, Federgelenke, starre Enden). Lastverteilung, Kombinationen und Ausgabe kommen
// vom Timoshenko-Stab (Unterklasse). N, V, M entlang des Stabes folgen dort aus dem Gleichgewicht mit den
// Stabendgrößen, die Verformungen u, w, φ werden hier aus den Ansatzfunktionen mit den inneren Freiheitsgraden bestimmt.
//
// Steifigkeit k = ∫ Bᵀ D B dx mit D = [[EA, ES], [ES, EI]] bezogen auf die Bezugsachse, numerisch integriert
// (Gauss/Lobatto, je Stab einstellbar); D aus Fasern (Beton in Teilschichten mit Simpson, Bewehrung
// als Punktfläche) über die Materialschnittstelle (schicht_rechnen.ts: integriere).
//
// Th. II. O. Art A (linearisiert, Stufe 3a): geometrische Matrix G = ∫ w_a' w_b' dx über alle Ansatzfunktionen
// (auch die inneren), Steifigkeit K0 + N G mit der konstanten Druckkraft N des Teilelements (Zug versteift nicht, wie
// beim Timoshenko-Stab); K_σ = −N G über alle Freiheitsgrade, das Knickeigenwertproblem bleibt damit linear.
//
// Nichtlineares Material (Stufe 4b, „Materialeigenschaften nichtlinear“, Th. I. O.): in jedem Integrationspunkt
// Schnittgrößen und Tangente des Querschnitts aus den Kennlinien (querschnitt_antwort, mit Rissgedächtnis), innere
// Kräfte und Tangente für den Newton in nonlinear() (Laststeigerung, Wegsteuerung). Zwei Formulierungen (Entwurf,
// Abschnitt „Normalkraft bei stark gerissenem Querschnitt“), schicht_optionen.formulierung:
//   gemischt (Weg (b), Voreinstellung): Normalkraft als eigenes Feld vom Grad p, ε0 aus N_QS(ε0, κ) = N, Verträglichkeit
//     ∫ P_i (u' − ε0) dx = 0, im Element gelöst und herauskondensiert (nl_gemischt); N ist im Gleichgewicht
//   weg (Weg (a), wie s3d): ε0 = u', κ = −w'' aus den Ansätzen (nl_weg)
// Temperatur über die mechanische Dehnung im Querschnitt.
//
// Dynamik (Stufe 3b): konsistente Massenmatrix aus dem Bruttoquerschnitt Beton (Wichte des Schichtenquerschnitts,
// g = 10 m/s²) über alle Ansatzfunktionen: ρA N_a N_b für u-u und w-w; mit Drehträgheit aus u(z) = u0 − z w' dazu
// ρI w_a' w_b' und −ρS (u_a w_b' + w_a' u_b), S und I bezogen auf die Bezugsachse.

import { massen_konzentriert } from './element';
import { CTimoshenko_beam } from './timoshenko_beam';
import { kombiTabelle, stabvorverformung_komb } from './rechnen_system';
import { drehmasse } from './rechnen_optionen';
import { THIIO_flag, matprop_flag, P_delta, stadyn } from './rechnen_optionen';
import { eload, neloads, nlastfaelle, stabvorverformung, nstabvorverfomungen } from './rechnen_zustand';
import {
    alpha_beton, TAnsatz, TSchichtElement, ansatzfunktionen, brutto_flaeche, brutto_momente, integrationspunkte,
    p_wert, schichtspannungen, querschnitt_steifigkeit, temperatur_schnittgroessen, zeilen_bei, zref_bei, type TSchichtSpannungen,
    hauptspannungen, type THauptspannung, material_linear, type TSchichtMaterial,
} from './schicht_rechnen';
import { material_nichtlinear, zuggurte } from './schicht_material';
import { querschnitt_antwort, type TFaserZustaende, type TSchichtLage, type TZwang } from './schicht_rechnen';
import { msg } from '@lit/localize';

// Anzeige der Spannungen im Schichtenstab: gerissen = Nachlauf mit den nichtlinearen Kennlinien (Stufe 4, Beton mit
// Riss und Druckparabel, Stahl bilinear) für die Schnittgrößen der linearen Rechnung (Bedienfeld „Zustand II“)
// formulierung: nichtlineares Material im Element, 'gemischt' (Normalkraft als eigenes Feld, Weg (b) im Entwurf) oder
// 'weg' (reines Weggrößenelement wie s3d, Weg (a), zum Vergleich; App-Test: Modell-Feld apptest.schicht_formulierung)
// gedaechtnis: Rissgedächtnis während der Iteration eines Schritts, 'zustand' (jede Iteration vom bestätigten Stand aus,
// die Antwort hängt nur von der aktuellen Verformung ab; Risse am Sprung von N bleiben bis zum Schrittende gemerkt) oder
// 'wachsend' (bis Commit 3d932dd: alle Risse der Iterationen bleiben gemerkt, zum Vergleich; Modell-Feld
// apptest.schicht_gedaechtnis)
export const schicht_optionen = { gerissen: false, formulierung: 'gemischt' as 'gemischt' | 'weg', gedaechtnis: 'zustand' as 'zustand' | 'wachsend' }

// Legendre-Polynom P_i(t), t in [−1, 1] (Basis des Normalkraftfeldes)
function legendre_p(i: number, t: number): number {
    let p0 = 1.0, p1 = t
    if (i === 0) return p0
    for (let k = 2; k <= i; k++) { const p2 = ((2 * k - 1) * t * p1 - (k - 1) * p0) / k; p0 = p1; p1 = p2 }
    return p1
}

// kleines symmetrisches Gleichungssystem A x = b (Gauss ohne Pivotsuche, A positiv definit)
function loese_klein(A: number[][], b: number[]): number[] {
    const n = b.length, M = A.map((r, i) => [...r, b[i]])
    for (let k = 0; k < n; k++) for (let i = k + 1; i < n; i++) {
        const f = M[i][k] / M[k][k]
        for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]
    }
    const x = new Array(n).fill(0.0)
    for (let i = n - 1; i >= 0; i--) {
        let t = M[i][n]
        for (let j = i + 1; j < n; j++) t -= M[i][j] * x[j]
        x[i] = t / M[i][i]
    }
    return x
}

const GAUSS_LAST = integrationspunkte(0, 8);   // Lasten: Polynome bis Grad 15 exakt

export class CSchichtStab extends CTimoshenko_beam {

    sd!: TSchichtElement
    ansatz: TAnsatz[] = []
    nfg = 6                            // Freiheitsgrade des Elements: 6 Endfreiheitsgrade, dann die inneren
    io = 6                             // Index des ersten inneren Freiheitsgrades in lm, estiffG, el_r (hinter den Gelenken)
    K0: number[][] = []                // Steifigkeit (n × n, Endfreiheitsgrade lokal, dann innen)
    G: number[][] = []                 // geometrische Matrix für N = 1 (Th. II. O.)
    KB: number[][] | null = null       // Bettung k_0 ∫ w_a w_b dx + Schubbettung k_1 ∫ w_a' w_b' dx (n × n), steckt in K0
    K: number[][] = []                 // K0 + N G der laufenden Iteration
    N_K = 0.0                          // Normalkraft von K
    M: number[][] = []                 // konsistente Massenmatrix (n × n), nur bei Dynamik
    ideell = { EA: 0, ES: 0, EI: 0, zs: 0, h: 0 }   // in der Elementmitte, für Ausgabe und Anzeige
    nl = false                         // nichtlineares Material (Stufe 4b)
    private mat_ip: TSchichtMaterial[] = []           // Kennlinien der Systemrechnung je Integrationspunkt (mit Gedächtnis)
    private KT: number[][] | null = null              // Tangente (n × n) im zuletzt berechneten Zustand
    private KG: number[][] | null = null              // Art B: Anteil ∫ N b_w b_wᵀ dx darin (Spannungssteifigkeit, n × n)
    private Fint: number[] = []                       // innere Kräfte ∫ Bᵀ (N, M) dx (n)
    zustand_ip: TFaserZustaende[] = []                // Zustände der Integrationspunkte
    ohne_loesung = false                              // gemischt: zu N in einem Integrationspunkt kein ε0 gefunden
    // gemischte Formulierung: Koeffizienten des Normalkraftfeldes und ε0 der Integrationspunkte (Startwerte der
    // nächsten Auswertung), dazu der Stand des letzten bestätigten Schritts
    private n_koef: number[] = []
    private eps_ip: number[] = []
    private n_koef_best: number[] = []
    private eps_ip_best: number[] = []
    // Spannglieder ohne Verbund, nichtlinear oder Th. II. O.: Zuwachs Δσ_p / E_p je Kombination und Lage („komb“ im Namen: gehört zu den
    // Ergebnissen je Kombination und wird mit den Laststufen gespeichert)
    vd_zuwachs_komb: number[][] = []
    N_ip: number[] = []                               // Normalkraft in den Integrationspunkten [kN] (Ausgabe, Test)
    // Th. II. O. mit nichtlinearem Material (Art B, von Kármán): Vorverformung als lokale Endwerte (Schiefstellung und
    // Stabvorverformung, w-Anteile 1, 2, 4, 5 wie in berechneElementlasten_Vorverformung)
    private d0_imp: number[] = new Array(6).fill(0.0)

    // Art B: ε0 = u' + w0' w' + ½ w'², Gleichgewicht am verformten Element in den festen lokalen Achsen (kleine Drehungen)
    karman(): boolean { return this.nl && THIIO_flag !== 0 }

    // w' an der Stelle ξ je Ansatz für die geometrischen Terme (P-Δ: nur die Sehnendrehung), dazu w' und w0'
    private w_strich(xi: number, d: number[]): { bw: number[]; wp: number; w0p: number } {
        const L = this.sl
        const bw = P_delta ? this.ansatz.map((_, a) => a === 1 ? -1.0 / L : a === 4 ? 1.0 / L : 0.0)
            : this.ansatz.map((f) => f.u ? 0.0 : p_wert(f.d1, xi) / L)
        let wp = 0.0, w0p = 0.0
        for (let a = 0; a < this.nfg; a++) wp += bw[a] * d[a]
        for (const a of [1, 2, 4, 5]) w0p += bw[a] * this.d0_imp[a]
        return { bw, wp, w0p }
    }

    anzahl_innere_fg(): number { return 2 * this.sd.p - 1 }     // p für u, p − 1 für w

    ich_bin(_ielem: number) { }

    //---------------------------------------------------------------------------------------------
    setSchichtDaten(sd: TSchichtElement) {
        this.sd = sd
        this.mat_lin = this.mat_nl = null
        const Ec = sd.q.Ecm * 1000.0
        const xm = (sd.xa + sd.xe) / 2
        const D = querschnitt_steifigkeit(sd, xm)
        const Z = zeilen_bei(sd, xm)
        const h = (Z[Z.length - 1].z - Z[0].z) / 100
        const e = D.EA > 0 ? D.ES / D.EA : 0                       // ideeller Schwerpunkt unter der Bezugsachse [m]
        this.ideell = { EA: D.EA, ES: D.ES, EI: D.EI, zs: zref_bei(sd, xm) / 100 + e, h }
        // Werte für die übrigen Programmteile: ideell, I um den Schwerpunkt; zso = Abstand der Bezugsachse (Systemlinie)
        // von der Oberkante, für den Umriss in der Grafik. Spannungen: spannungen_bei
        this.setQuerschnittsdaten(Ec, (D.EI - D.ES * e) / Ec, D.EA / Ec, sd.q.wichte, 0, 0.2, 0.0, h,
            (zref_bei(sd, xm) - Z[0].z) / 100, alpha_beton(sd.q))
    }

    //---------------------------------------------------------------------------------------------
    // Spannungen an der Stelle x [m] im elastischen Teil des Elements aus N, M und der Temperatur von Lastfall bzw.
    // Kombination lf (Index wie in der Grafik: Lastfälle, dann Kombinationen) (Grafik, Umhüllende)
    spannungen_bei(x: number, N: number, M: number, lf: number): TSchichtSpannungen {
        const [To, Tu] = this.temperatur(lf)
        return schichtspannungen(this.sd, this.sd.xa + Math.min(Math.max(x, 0), this.sl), N, M, To, Tu, this.material(), this.zwang(lf))
    }

    // Materialgesetz der Spannungsanzeige (linear oder gerissen, schicht_optionen)
    private mat_lin: TSchichtMaterial | null = null
    private mat_nl: TSchichtMaterial | null = null
    material(): TSchichtMaterial {
        if (schicht_optionen.gerissen || this.nl) return this.mat_nl ??= material_nichtlinear(this.sd)
        return this.mat_lin ??= material_linear(this.sd)
    }

    // Hauptspannungen im Beton an der Stelle x [m] im elastischen Teil auf den Höhen zs [m ab Bezugsachse] aus N, M,
    // dN/dx und V = dM/dx (Grafik, Ausgabe)
    hauptspannungen_bei(x: number, N: number, M: number, dN: number, V: number, zs: number[], lf: number): THauptspannung[] {
        const [To, Tu] = this.temperatur(lf)
        return hauptspannungen(this.sd, this.sd.xa + Math.min(Math.max(x, 0), this.sl), N, M, dN, V, zs, To, Tu, this.material(), this.zwang(lf))
    }

    // Abstand der Bezugsachse (Systemlinie) von Ober- und Unterkante [m] an der Stelle x im elastischen Teil
    // (Umriss in der Grafik, bei der Voute veränderlich)
    oben_unten_bei(x: number): [number, number] {
        const xx = this.sd.xa + Math.min(Math.max(x, 0), this.sl)
        const Z = zeilen_bei(this.sd, xx), zr = zref_bei(this.sd, xx)
        return [(zr - Z[0].z) / 100, (Z[Z.length - 1].z - zr) / 100]
    }

    // Zugfestigkeit des Betons f_ctm [N/mm²] aus der Festigkeitsklasse, 0 = unbekannt (freie Werte)
    fctm(): number { return this.sd.q.beton_nl?.fctm ?? 0 }

    // Temperatur oben/unten [K] des Elements im Lastfall bzw. in der Kombination (Faktoren der Kombinationstabelle)
    temperatur(lf: number): [number, number] {
        let To = 0, Tu = 0
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.art !== 5) continue
            const f = this.lastfaktor(lf, l.lf)
            To += f * l.To; Tu += f * l.Tu
        }
        return [To, Tu]
    }

    // Faktor des Lastfalls lf_last (1 …) im Lastfall bzw. in der Kombination lf (Index wie bei temperatur)
    private lastfaktor(lf: number, lf_last: number): number {
        // Th. I. O.: Lastfälle, dann Kombinationen; Th. II. O. und nichtlinear: nur Kombinationen
        return !(THIIO_flag === 0 && matprop_flag === 0) ? (kombiTabelle[lf]?.[lf_last - 1] ?? 0)
            : lf < nlastfaelle ? (lf_last - 1 === lf ? 1 : 0) : (kombiTabelle[lf - nlastfaelle]?.[lf_last - 1] ?? 0)
    }

    // Vorspannung (Vordehnung der Spannglieder) und Spannschloss des Elements im Lastfall bzw. in der Kombination lf
    // (Index wie bei temperatur), lf < 0: ohne
    zwang(lf: number): TZwang {
        if (lf < 0) return {}
        let zw: TZwang = {}
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || (l.art !== 9 && l.art !== 10)) continue
            const f = this.lastfaktor(lf, l.lf)
            if (f !== 0) zw = this.zwang_addieren(zw, l.art, l.sigmaV, l.delta_s, l.spannglied, f, l.ist_zuwachs)
        }
        // Spannglieder ohne Verbund, nichtlinear oder Th. II. O.: Zuwachs aus der laufenden Rechnung (spann_ohne_verbund.ts)
        const zuwachs = this.vd_zuwachs_komb[lf]
        if ((this.nl || THIIO_flag !== 0) && zuwachs) {
            const vd = zw.vd ? zw.vd.slice() : new Array(this.sd.lagen.length).fill(0.0)
            for (let j = 0; j < vd.length; j++) vd[j] += zuwachs[j]
            zw = { ...zw, vd, vd_zuwachs: zuwachs }
        }
        return zw
    }

    // Spannglied ohne Verbund, nichtlinear oder Th. II. O.: Zuwachs Δσ_p / E_p in der Kombination lf (Index ab 0) setzen
    spann_zuwachs_setzen(name: string, lf: number, eps: number) {
        this.sd.lagen.forEach((la, j) => {
            if (la.spann === name) this.vd_zuwachs_komb[lf][j] = eps
        })
    }

    // σ_V [kN/m²] auf die Spannglieder (name '' = alle im Element): ε_p0 = σ_V / E_p; Spannschloss δ_s [m]: δ_s / L
    private zwang_addieren(zw: TZwang, art: number, sigmaV: number, delta_s: number, name: string, f: number, ist_zuwachs = false): TZwang {
        if (art === 10) return { ...zw, ef: (zw.ef ?? 0) + f * delta_s / this.sl }
        const vd = zw.vd ? zw.vd.slice() : new Array(this.sd.lagen.length).fill(0.0)
        this.sd.lagen.forEach((la, j) => {
            if (la.spann && (name === '' || name === la.spann)) vd[j] += f * sigmaV / 1000 / la.Es
        })
        if (!ist_zuwachs) return { ...zw, vd }
        const vd_zuwachs = zw.vd_zuwachs ? zw.vd_zuwachs.slice() : new Array(this.sd.lagen.length).fill(0.0)
        this.sd.lagen.forEach((la, j) => {
            if (la.spann === name) vd_zuwachs[j] += f * sigmaV / 1000 / la.Es
        })
        return { ...zw, vd, vd_zuwachs }
    }

    // Verlängerung der Achse des Spannglieds im Element ohne seine Wärmedehnung [m] im Lastfall lf_index: ∫ (ε0 + z_p κ) dx mit den Ansätzen des
    // Elements, das ist der negative Lastvektor der Spanngliedkraft 1 mal Verformungen (die Kraft zieht die Enden
    // zusammen; Th. I. O., nach berechneInterneKraefte)
    verlaengerung_spannglied(name: string, lf_index: number): number {
        if (!this.isActive) return 0.0
        const la = this.sd.lagen.find((l) => l.spann === name)
        if (!la) return 0.0
        const d = this.freiheitsgrade(this.sg_kontext(this.ielem, lf_index))
        const f = this.lastvektor_einheitskraft(la, name)
        let summe = 0.0
        for (let a = 0; a < this.nfg; a++) summe -= f[a] * d[a]
        return summe - this.waermedehnung_spannglied(la, lf_index)
    }

    // dasselbe als Vektor auf den Elementfreiheitsgraden (Verlängerung = hᵀ u), für die nichtlineare Rechnung
    verlaengerungsvektor(name: string): number[] {
        const h = new Array(this.neqeG).fill(0.0)
        const la = this.sd.lagen.find((l) => l.spann === name)
        if (!la) return h
        this.vektor_auf_element(this.lastvektor_einheitskraft(la, name).map((v) => -v), h)
        return h
    }

    // Art B: geometrischer Anteil der Verlängerung ∫ (w0' w' + ½ w'²) dx zu den Systemverschiebungen u und seine Ableitung
    // ∫ (w' + w0') b_w dx auf den Elementfreiheitsgraden, integriert wie in nl_weg bzw. nl_gemischt; sonst null
    verlaengerung_geometrisch(u: number[]): { delta: number; h: number[] } | null {
        if (!this.isActive || !this.karman()) return null
        const uel = new Array(this.neqeG).fill(0.0)
        for (let j = 0; j < this.neqeG; j++) {
            if (this.lm[j] >= 0) uel[j] = u[this.lm[j]]
        }
        const d = this.lokal(uel)
        const ip = schicht_optionen.formulierung === 'gemischt' ? GAUSS_LAST : integrationspunkte(this.sd.int_art, this.sd.n_int)
        const r = new Array(this.nfg).fill(0.0)
        let delta = 0.0
        for (let g = 0; g < ip.xi.length; g++) {
            const w = ip.w[g] * this.sl
            const { bw, wp, w0p } = this.w_strich(ip.xi[g], d)
            delta += w * (w0p + 0.5 * wp) * wp
            for (let a = 0; a < this.nfg; a++) r[a] += w * (wp + w0p) * bw[a]
        }
        const h = new Array(this.neqeG).fill(0.0)
        this.vektor_auf_element(r, h)
        return { delta, h }
    }

    // Anteile der Verlängerung, die nicht in u stecken: vorgegebene Knotenverformungen und Wärmedehnung des Spannglieds
    // (nichtlineare Rechnung und Th. II. O., Kombination lf ab 0)
    verlaengerung_ohne_u(name: string, lf: number): number {
        const la = this.sd.lagen.find((l) => l.spann === name)
        if (!la) return 0.0
        let summe = -this.waermedehnung_spannglied(la, lf)
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.art !== 8) continue
            const faktor = this.lastfaktor(lf, l.lf)
            if (faktor === 0) continue
            const f = this.lastvektor_einheitskraft(la, name)
            for (let i = 0; i < 6; i++) summe -= faktor * f[i] * l.dispL0[i]
        }
        return summe
    }

    private lastvektor_einheitskraft(la: TSchichtLage, name: string): number[] {
        return this.lastvektor_zwang(9, 0, 0, this.zwang_addieren({}, 9, 1.0 / (la.As / 1e4), 0, name, 1.0))
    }

    private waermedehnung_spannglied(la: TSchichtLage, lf_index: number): number {
        let summe = 0.0
        const [To, Tu] = this.temperatur(lf_index)
        if (To !== 0 || Tu !== 0) {
            const alpha = la.alphaT ?? alpha_beton(this.sd.q)
            for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                const x = this.sd.xa + GAUSS_LAST.xi[g] * (this.sd.xe - this.sd.xa)
                const Z = zeilen_bei(this.sd, x)
                const zo = Z[0].z, zu = Z[Z.length - 1].z
                const zp = la.z_bei ? la.z_bei(x, Z) : la.lage.z
                summe += GAUSS_LAST.w[g] * this.sl * alpha * (To + (Tu - To) * (zp - zo) / (zu - zo))
            }
        }
        return summe
    }

    // Lastvektor aus den Schnittgrößen des Zwangs bei ε0 = κ = 0: Temperatur (To oben, Tu unten, linear über die Höhe),
    // Vorspannung (Vordehnung der Spannglieder, z̄ der Spannglieder quadratisch in x, daher mehr Punkte), Spannschloss
    private lastvektor_zwang(art: number, To: number, Tu: number, zw: TZwang): number[] {
        const L = this.sl, n = this.nfg
        const f = new Array(n).fill(0.0)
        const ip = integrationspunkte(0, Math.max(4, this.sd.p + 3) + (art === 9 ? 2 : 0))
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            const x = this.sd.xa + xi * (this.sd.xe - this.sd.xa)
            const { NT, MT } = temperatur_schnittgroessen(this.sd, x, To, Tu, undefined, zw)   // α_T je Faser (Beton, Stahl)
            for (let a = 0; a < n; a++) {
                const fn = this.ansatz[a]
                f[a] += wg * (fn.u ? p_wert(fn.d1, xi) / L * NT : -p_wert(fn.d2, xi) / (L * L) * MT)
            }
        }
        return f
    }

    //---------------------------------------------------------------------------------------------
    initialisiereElementdaten(ielem: number) {
        super.initialisiereElementdaten(ielem)
        if (!this.isActive) return
        this.io = this.neqeG - this.anzahl_innere_fg()
        this.nl = matprop_flag === 1 && stadyn !== 1
        this.KT = null
        // Eigengewicht aus der Bruttofläche am Anfang und Ende des Teilelements (Voute: trapezförmig)
        eload[ielem].pL = brutto_flaeche(this.sd, this.sd.xa) * this.wichte
        eload[ielem].pR = brutto_flaeche(this.sd, this.sd.xe) * this.wichte
        this.stabgewicht = (eload[ielem].pL + eload[ielem].pR) / 2
        if (stadyn > 0) {                        // Masse aus der Bruttofläche (der Timoshenko-Stab nimmt die ideelle)
            let m = 0.0
            for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                m += GAUSS_LAST.w[g] * this.sl * brutto_flaeche(this.sd, this.sd.xa + GAUSS_LAST.xi[g] * (this.sd.xe - this.sd.xa))
            }
            this.mass_gesamt = m * this.wichte / 10
            this.mue = this.sl > 0 ? this.mass_gesamt / this.sl : 0.0
        }
    }

    //---------------------------------------------------------------------------------------------
    // konsistente Massenmatrix über alle Freiheitsgrade (Gauss mit 8 Punkten: Polynome bis Grad 15 exakt)
    berechneLokaleElementmassenmatrix() {
        const n = this.nfg, L = this.sl, rho = this.wichte / 10                    // t/m³
        const mue_last = this.mue_last                                              // t/m aus Lasten (Stufe 7)
        const M = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
            const xi = GAUSS_LAST.xi[g], wg = GAUSS_LAST.w[g] * L
            const q = brutto_momente(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
            const N = this.ansatz.map((f) => p_wert(f.N, xi))
            const d = this.ansatz.map((f) => f.u ? 0.0 : p_wert(f.d1, xi) / L)       // w'
            for (let a = 0; a < n; a++) {
                const fa = this.ansatz[a]
                for (let b = 0; b < n; b++) {
                    const fb = this.ansatz[b]
                    let s = fa.u === fb.u ? q.A * N[a] * N[b] : 0.0
                    if (drehmasse) {
                        if (!fa.u && !fb.u) s += q.I * d[a] * d[b]
                        else if (fa.u && !fb.u) s -= q.S * N[a] * d[b]
                        else if (!fa.u && fb.u) s -= q.S * d[a] * N[b]
                    }
                    M[a][b] += wg * (rho * s + (fa.u === fb.u ? mue_last * N[a] * N[b] : 0.0))
                }
            }
        }
        this.M = M
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) this.emass[a][b] = M[a][b]
    }

    berechneElementmassenmatrix(konzentriert = false) {
        let M = this.M
        if (konzentriert) M = massen_konzentriert(this.M, this.ansatz.map((f) => f.u ? 0 : 1), [[0, 3], [1, 4]])
        this.auf_element(M, 1.0, this.emassG)
    }

    // Masse mal Beschleunigung je Länge im Zeitverlauf, mit allen Ansätzen wie in der Massenmatrix (u(z) = u0 − z w')
    protected traegheit_dichte(a: number[]): (x: number) => number[] {
        const d = this.lokal(a)
        const L = this.sl
        const rho = this.wichte / 10
        const mue_last = this.mue_last
        return (x: number) => {
            const xi = x / L
            const q = brutto_momente(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
            const [u, w] = this.uw_lokal(d, x)
            const mue = rho * q.A + mue_last
            if (!drehmasse) return [mue * u, mue * w, 0.0]
            let phi = 0.0                              // -w'
            for (let i = 0; i < this.nfg; i++) {
                if (!this.ansatz[i].u) phi -= p_wert(this.ansatz[i].d1, xi) / L * d[i]
            }
            return [mue * u + rho * q.S * phi, mue * w, rho * (q.S * u + q.I * phi)]
        }
    }

    //---------------------------------------------------------------------------------------------
    // Querschnitt an der Stelle ξ des Teilelements
    private D_bei(xi: number) {
        return querschnitt_steifigkeit(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
    }

    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {

        const L = this.sl
        const sd = this.sd
        this.psi = 1.0
        this.eta = 0.0
        this.gmodul = 0.0
        this.ansatz = ansatzfunktionen(sd.p, L)
        const n = this.ansatz.length
        this.nfg = n
        const K = Array.from(Array(n), () => new Array(n).fill(0.0))

        const ip = integrationspunkte(sd.int_art, sd.n_int)
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            const D = this.D_bei(xi)
            const Be = this.ansatz.map((f) => f.u ? p_wert(f.d1, xi) / L : 0.0)
            const Bk = this.ansatz.map((f) => f.u ? 0.0 : -p_wert(f.d2, xi) / (L * L))
            for (let a = 0; a < n; a++) {
                const sa = D.EA * Be[a] + D.ES * Bk[a], ma = D.ES * Be[a] + D.EI * Bk[a]
                if (sa === 0 && ma === 0) continue
                for (let b = 0; b < n; b++) K[a][b] += wg * (sa * Be[b] + ma * Bk[b])
            }
        }

        // Bettung nach Winkler und Schubbettung (Zwei-Parameter-Modell, Theorie-Handbuch 10.5–10.7) über alle
        // w-Ansätze, auch die inneren: k_0 ∫ w_a w_b dx + k_1 ∫ w_a' w_b' dx (Grad bis 2p + 4, Gauss mit 8 Punkten
        // exakt). Die Schubbettung immer mit dem vollen w', auch bei der Option P-Δ (wie beim Timoshenko-Stab)
        const k0 = this.k_0 > 0.0 ? this.k_0 : 0.0, k1 = this.k_1
        this.KB = null
        if (k0 !== 0.0 || k1 !== 0.0) {
            const KB = Array.from(Array(n), () => new Array(n).fill(0.0))
            for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                const xi = GAUSS_LAST.xi[g], wg = GAUSS_LAST.w[g] * L
                const Nw = this.ansatz.map((f) => f.u ? 0.0 : p_wert(f.N, xi))
                const Bw = this.ansatz.map((f) => f.u ? 0.0 : p_wert(f.d1, xi) / L)
                for (let a = 0; a < n; a++) {
                    if (Nw[a] === 0 && Bw[a] === 0) continue
                    for (let b = 0; b < n; b++) KB[a][b] += wg * (k0 * Nw[a] * Nw[b] + k1 * Bw[a] * Bw[b])
                }
            }
            for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) K[a][b] += KB[a][b]
            this.KB = KB
        }

        this.K0 = K

        // geometrische Matrix G = ∫ w_a' w_b' dx (Integrand vom Grad 2p + 2, Gauss mit 8 Punkten exakt);
        // P-Δ: nur die Sehnendrehung (w an den Enden)
        const G = Array.from(Array(n), () => new Array(n).fill(0.0))
        if (P_delta) {
            G[1][1] = G[4][4] = 1.0 / L
            G[1][4] = G[4][1] = -1.0 / L
        } else {
            for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                const xi = GAUSS_LAST.xi[g], wg = GAUSS_LAST.w[g] * L
                const Bw = this.ansatz.map((f) => f.u ? 0.0 : p_wert(f.d1, xi) / L)
                for (let a = 0; a < n; a++) {
                    if (Bw[a] === 0) continue
                    for (let b = 0; b < n; b++) G[a][b] += wg * Bw[a] * Bw[b]
                }
            }
        }
        this.G = G
        this.K = K
        this.N_K = 0.0
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { this.estm[a][b] = K[a][b]; this.ksig[a][b] = G[a][b] }
    }

    //---------------------------------------------------------------------------------------------
    // Matrix A (n × n, lokal) auf die Elementfreiheitsgrade: Endteil über transU, innere Freiheitsgrade direkt
    private auf_element(A: number[][], faktor: number, ziel: number[][]) {
        const ni = this.nfg - 6, io = this.io
        const ne = io                                     // 6 Knoten- und die Gelenkfreiheitsgrade
        for (let j = 0; j < this.neqeG; j++) ziel[j].fill(0.0)
        const h = Array.from(Array(6), () => new Array(ne).fill(0.0))          // A_bb transU
        for (let l = 0; l < 6; l++) for (let k = 0; k < ne; k++) {
            let s = 0.0
            for (let m = 0; m < 6; m++) s += A[l][m] * this.transU[m][k]
            h[l][k] = s
        }
        for (let j = 0; j < ne; j++) {
            for (let k = 0; k < ne; k++) {
                let s = 0.0
                for (let l = 0; l < 6; l++) s += this.transU[l][j] * h[l][k]
                ziel[j][k] = faktor * s
            }
            for (let i = 0; i < ni; i++) {
                let s = 0.0
                for (let l = 0; l < 6; l++) s += this.transU[l][j] * A[l][6 + i]
                ziel[j][io + i] = ziel[io + i][j] = faktor * s
            }
        }
        for (let i = 0; i < ni; i++) for (let k = 0; k < ni; k++) ziel[io + i][io + k] = faktor * A[6 + i][6 + k]
    }

    // lokaler Vektor r (n) -> Elementfreiheitsgrade
    private vektor_auf_element(r: number[], ziel: number[]) {
        for (let j = 0; j < this.io; j++) {
            let s = 0.0
            for (let k = 0; k < 6; k++) s += this.transU[k][j] * r[k]
            ziel[j] = s
        }
        for (let i = 0; i < this.nfg - 6; i++) ziel[this.io + i] = r[6 + i]
    }

    //---------------------------------------------------------------------------------------------
    // lokale Freiheitsgrade (6 Enden über transU, dann innen) aus den Elementfreiheitsgraden (this.u)
    private lokal(uel: number[] = this.u): number[] {
        const d = new Array(this.nfg).fill(0.0)
        for (let i = 0; i < 6; i++) {
            let s = 0.0
            for (let j = 0; j < this.io; j++) s += this.transU[i][j] * uel[j]
            d[i] = s
        }
        for (let i = 0; i < this.nfg - 6; i++) d[6 + i] = uel[this.io + i]
        return d
    }

    // innere Kräfte, Tangente und Zustände der Integrationspunkte zu den lokalen Freiheitsgraden d, Temperatur aus der
    // Kombination lf (Index ab 0, −1 = keine)
    private nl_auswerten(d: number[], lf: number) {
        if (schicht_optionen.gedaechtnis === 'zustand') {     // vom bestätigten Stand aus (auch die Startwerte von (b))
            for (const m of this.mat_ip) m.iteration_beginnen?.()
            this.n_koef = this.n_koef_best.slice(); this.eps_ip = this.eps_ip_best.slice()
        }
        if (schicht_optionen.formulierung === 'gemischt') this.nl_gemischt(d, lf)
        else this.nl_weg(d, lf)
        // Bettung und Schubbettung sind linear: KB d in den inneren Kräften, KB in der Tangente
        const KB = this.KB
        if (KB) {
            for (let a = 0; a < this.nfg; a++) {
                let s = 0.0
                for (let b = 0; b < this.nfg; b++) { s += KB[a][b] * d[b]; this.KT![a][b] += KB[a][b] }
                this.Fint[a] += s
            }
        }
    }

    // Weg (a): ε0 = u', κ = −w'' aus den Ansätzen; Th. II. O. (Art B): ε0 = u' + w0' w' + ½ w'²
    private nl_weg(d: number[], lf: number) {
        const n = this.nfg, L = this.sl
        const [To, Tu] = lf >= 0 ? this.temperatur(lf) : [0, 0]
        const zw = this.zwang(lf)
        const F = new Array(n).fill(0.0)
        const K = Array.from(Array(n), () => new Array(n).fill(0.0))
        const KG = this.karman() ? Array.from(Array(n), () => new Array(n).fill(0.0)) : null
        const zst: TFaserZustaende[] = []
        const ip = integrationspunkte(this.sd.int_art, this.sd.n_int)
        if (this.mat_ip.length !== ip.xi.length) {
            const zg = zuggurte(this.sd)
            this.mat_ip = ip.xi.map(() => material_nichtlinear(this.sd, true, zg))
        }
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            const Be = this.ansatz.map((f) => f.u ? p_wert(f.d1, xi) / L : 0.0)
            const Bk = this.ansatz.map((f) => f.u ? 0.0 : -p_wert(f.d2, xi) / (L * L))
            let e0 = 0.0, ka = 0.0
            for (let a = 0; a < n; a++) { e0 += Be[a] * d[a]; ka += Bk[a] * d[a] }
            // Art B: Dehnung mit w0' w' + ½ w'², B_u wird zu B_u + (w' + w0') B_w (in den Integrationspunkten)
            const geo = this.karman() ? this.w_strich(xi, d) : null
            if (geo) {
                e0 += (geo.w0p + 0.5 * geo.wp) * geo.wp
                for (let a = 0; a < n; a++) Be[a] += (geo.wp + geo.w0p) * geo.bw[a]
            }
            const r = querschnitt_antwort(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa), e0, ka, To, Tu, this.mat_ip[g], true, zw)
            zst.push(r.zst)
            this.N_ip[g] = r.N
            for (let a = 0; a < n; a++) {
                F[a] += wg * (Be[a] * r.N + Bk[a] * r.M)
                const sa = r.EA * Be[a] + r.ES * Bk[a], ma = r.ES * Be[a] + r.EI * Bk[a]
                if (geo && geo.bw[a] !== 0) for (let b = 0; b < n; b++) {
                    K[a][b] += wg * r.N * geo.bw[a] * geo.bw[b]
                    KG![a][b] += wg * r.N * geo.bw[a] * geo.bw[b]
                }
                if (sa === 0 && ma === 0) continue
                for (let b = 0; b < n; b++) K[a][b] += wg * (sa * Be[b] + ma * Bk[b])
            }
        }
        this.Fint = F
        this.KT = K
        this.KG = KG
        this.zustand_ip = zst
    }

    // Weg (b), gemischt: die Normalkraft ist ein eigenes Feld N(x) = Σ n_i P_i vom Grad p (wie u'), ε0 folgt in jedem
    // Integrationspunkt aus N_QS(ε0, κ) = N(x), κ = −w'' aus den Ansätzen. Verträglichkeit schwach:
    // ∫ P_i (u' − ε0) dx = 0. Gleichgewicht: F = ∫ (B_u N + B_κ M) dx, die inneren u-Gleichungen erzwingen mit den
    // Lasten den Verlauf von N (ohne Längslast konstant). Die Koeffizienten n_i werden im Element bestimmt (Newton
    // über n und die ε0 der Integrationspunkte) und herauskondensiert; linearisiert mit der Querschnittstangente
    // [k11, k12; k12, k22]: dε0 = (dN − k12 dκ)/k11, dM = k12/k11 dN + (k22 − k12²/k11) dκ, damit
    // H dn = G dd mit H = ∫ P Pᵀ/k11, G = ∫ P (B_u + k12/k11 B_κ)ᵀ und K = Gᵀ H⁻¹ G + ∫ B_κ k̄22 B_κᵀ.
    // Bei linearem Material ist N = EA u' − ES κ ein Polynom vom Grad p, also dasselbe wie Weg (a).
    // Th. II. O. (Art B, von Kármán): in der Verträglichkeit u' + w0' w' + ½ w'² statt u'; die geometrischen Anteile
    // werden genau integriert (Gauß mit 8 Punkten). Weil ½ w'² dabei schwach auf den Grad p von N projiziert wird,
    // tritt kein Membranlocking auf (im Weggrößenelement (a) stehen sie in den Integrationspunkten des Materials).
    private nl_gemischt(d: number[], lf: number) {
        const n = this.nfg, L = this.sl
        const [To, Tu] = lf >= 0 ? this.temperatur(lf) : [0, 0]
        const zw = this.zwang(lf)
        const ip = integrationspunkte(this.sd.int_art, this.sd.n_int)
        const ng = ip.xi.length
        const np = Math.min(this.sd.p + 1, ng)          // Grad des Normalkraftfeldes höchstens wie die Integration erlaubt
        if (this.mat_ip.length !== ng) {
            const zg = zuggurte(this.sd)
            this.mat_ip = ip.xi.map(() => material_nichtlinear(this.sd, true, zg))
        }
        const wg: number[] = [], x: number[] = [], P: number[][] = [], Be: number[][] = [], Bk: number[][] = []
        const eu: number[] = [], ka: number[] = []
        for (let g = 0; g < ng; g++) {
            const xi = ip.xi[g]
            wg.push(ip.w[g] * L)
            x.push(this.sd.xa + xi * (this.sd.xe - this.sd.xa))
            P.push(Array.from({ length: np }, (_, i) => legendre_p(i, 2 * xi - 1)))
            Be.push(this.ansatz.map((f) => f.u ? p_wert(f.d1, xi) / L : 0.0))
            Bk.push(this.ansatz.map((f) => f.u ? 0.0 : -p_wert(f.d2, xi) / (L * L)))
            let e = 0.0, k = 0.0
            for (let a = 0; a < n; a++) { e += Be[g][a] * d[a]; k += Bk[g][a] * d[a] }
            eu.push(e); ka.push(k)
        }
        if (this.eps_ip.length !== ng || this.n_koef.length !== np) { this.eps_ip = eu.slice(); this.n_koef = new Array(np).fill(0.0) }
        // Art B (von Kármán): die geometrischen Anteile genau (Gauß mit 8 Punkten, N(x) ist ein Polynom):
        // Verträglichkeit c_i += ∫ P_i (w0' + ½ w') w' dx, G += ∫ P (w' + w0') B_wᵀ, F += ∫ N (w' + w0') B_w,
        // K += ∫ N B_w B_wᵀ
        const g8: { w: number; P: number[]; bw: number[]; wt: number }[] = []
        const cg = new Array(np).fill(0.0)
        if (this.karman()) {
            for (let k = 0; k < GAUSS_LAST.xi.length; k++) {
                const xi = GAUSS_LAST.xi[k], w = GAUSS_LAST.w[k] * L
                const { bw, wp, w0p } = this.w_strich(xi, d)
                const Pk = Array.from({ length: np }, (_, i) => legendre_p(i, 2 * xi - 1))
                g8.push({ w, P: Pk, bw, wt: wp + w0p })
                for (let i = 0; i < np; i++) cg[i] += w * Pk[i] * (w0p + 0.5 * wp) * wp
            }
        }
        const eps = this.eps_ip, nk = this.n_koef
        const N_von = (g: number) => { let t = 0.0; for (let i = 0; i < np; i++) t += nk[i] * P[g][i]; return t }
        type TAntwort = ReturnType<typeof querschnitt_antwort>
        // Tangente des Querschnitts (mit dem Anteil der Risskante, k22 − k12²/k11 nach unten begrenzt, siehe
        // querschnitt_antwort); k11 nicht unter einen kleinen Ersatzwert
        const tangente = (q: TAntwort) => {
            return { EA: Math.max(q.EA, 1e-6 * k_ref), ES: q.ES, EI: q.EI }
        }
        const antwort = (g: number, e: number, merken: boolean | 'schritt' = false) =>
            querschnitt_antwort(this.sd, x[g], e, ka[g], To, Tu, this.mat_ip[g], merken, zw)
        const k_ref = Math.max(this.ideell.EA * 1000, 1e-12)            // Bezug der Toleranzen [kN]
        const tolN = 1e-17 * k_ref, tolc = 1e-13 * L
        // ε0 im Integrationspunkt g zu N_QS(ε0, κ_g) = Nz: Newton mit Einschluss (Halbieren, wenn der Schritt das
        // Intervall verlässt oder die Tangente nicht positiv ist; N wächst mit ε0, abgesehen vom Druckversagen)
        const loese_eps = (g: number, Nz: number) => {
            let e = eps[g], lo = -Infinity, hi = Infinity, schritt = 1e-4, gemerkt = false
            let a: TAntwort = antwort(g, e)
            for (let k = 0; k < 100; k++) {
                const f = a.N - Nz
                if (Math.abs(f) <= tolN) break
                if (f < 0) lo = e; else hi = e
                let en = a.roh.EA > 0 ? e - f / a.roh.EA : a.EA > 0 ? e - f / a.EA : NaN
                if (!(en > lo && en < hi)) {
                    if (Number.isFinite(lo) && Number.isFinite(hi)) en = (lo + hi) / 2
                    else { en = e + (f < 0 ? schritt : -schritt); schritt *= 2 }
                }
                if (en === e || hi - lo <= 1e-14 * Math.max(Math.abs(e), 1e-3)) {
                    // N springt über Nz (der Beton reißt an einer Lage, der Stahl springt auf den Zuggurt): auf der
                    // gerissenen Seite den Riss merken, dann ist N stetig; sonst Ende (keine Lösung)
                    if (gemerkt) break
                    gemerkt = true
                    e = hi; lo = -Infinity; hi = Infinity
                    a = antwort(g, e, 'schritt')
                    continue
                }
                e = en
                a = antwort(g, e)
            }
            eps[g] = e
            return a
        }
        let r: TAntwort[] = []
        const k11 = new Array(ng).fill(0.0)
        // alle ε0 zum Normalkraftfeld nk, Rest der Verträglichkeit c_i = ∫ P_i (u' − ε0) dx
        const zu_feld = () => {
            r = x.map((_, g) => loese_eps(g, N_von(g)))
            for (let g = 0; g < ng; g++) k11[g] = tangente(r[g]).EA
            const c = cg.slice()
            for (let g = 0; g < ng; g++) for (let i = 0; i < np; i++) c[i] += wg[g] * P[g][i] * (eu[g] - eps[g])
            return c
        }
        const norm = (c: number[]) => Math.sqrt(c.reduce((t, v) => t + v * v, 0.0))
        const H_aus = () => {
            const H = Array.from(Array(np), () => new Array(np).fill(0.0))
            for (let g = 0; g < ng; g++) for (let i = 0; i < np; i++)
                for (let j = 0; j < np; j++) H[i][j] += wg[g] * P[g][i] * P[g][j] / k11[g]
            return H
        }
        // 1. Newton über nk und alle ε0 zugleich (schnell, meist wenige Schritte); mindestens ein Schritt, sonst
        // bleibt eine kleine Änderung von d ohne Wirkung
        const nk_start = nk.slice(), eps_start = eps.slice()
        const newton = (n_max: number) => {
        let fertig = false, rest_alt = Infinity
        for (let it = 0; it < n_max && !fertig; it++) {
            r = x.map((_, g) => antwort(g, eps[g]))
            for (let g = 0; g < ng; g++) k11[g] = tangente(r[g]).EA
            const rg = r.map((q, g) => q.N - N_von(g))
            const c = cg.slice()
            for (let g = 0; g < ng; g++) for (let i = 0; i < np; i++) c[i] += wg[g] * P[g][i] * (eu[g] - eps[g])
            fertig = rg.every((v) => Math.abs(v) <= tolN) && c.every((v) => Math.abs(v) <= tolc)
            // an einem Knick der Kennlinie springt der Newton hin und her: dann den Schritt halbieren
            const rest = Math.max(...rg.map(Math.abs)) / tolN + Math.max(...c.map(Math.abs)) / tolc
            const t = rest < rest_alt ? 1.0 : 0.5
            rest_alt = rest
            const b = c.slice()
            for (let g = 0; g < ng; g++) for (let i = 0; i < np; i++) b[i] += wg[g] * P[g][i] * rg[g] / k11[g]
            const dn = loese_klein(H_aus(), b)
            for (let i = 0; i < np; i++) nk[i] += t * dn[i]
            for (let g = 0; g < ng; g++) {
                let s = 0.0
                for (let i = 0; i < np; i++) s += P[g][i] * dn[i]
                eps[g] += t * (s - rg[g]) / k11[g]
            }
        }
        return fertig
        }
        const fertig = newton(20)
        // 2. sonst (Kennlinie stark gekrümmt, Druckversagen) vom Start aus robust: ε0 je Integrationspunkt mit
        // Einschluss, Newton über nk mit dc/dn = −H, Schritt halbieren, solange der Rest nicht kleiner wird
        if (!fertig) {
            for (let i = 0; i < np; i++) nk[i] = nk_start[i]
            for (let g = 0; g < ng; g++) eps[g] = eps_start[g]
            let c = zu_feld()
            for (let it = 0; it < 50; it++) {
                const c0 = norm(c)
                if (c0 <= tolc) break
                const dn = loese_klein(H_aus(), c)
                const nk0 = nk.slice(), eps0 = eps.slice()
                let t = 1.0, besser = false
                for (let ls = 0; ls < 12 && !besser; ls++) {
                    for (let i = 0; i < np; i++) nk[i] = nk0[i] + t * dn[i]
                    c = zu_feld()
                    besser = norm(c) < c0
                    if (!besser) { for (let g = 0; g < ng; g++) eps[g] = eps0[g]; t /= 2 }
                }
                if (!besser) { for (let i = 0; i < np; i++) nk[i] = nk0[i]; c = zu_feld(); break }
            }
            newton(10)                                   // nachschärfen (der Einschluss endet oft etwas vor der Toleranz)
        }
        r = x.map((_, g) => antwort(g, eps[g], true))                  // Endzustand, Risse merken
        // kein ε0 zu N (Querschnitt kann N bei dieser Krümmung nicht aufnehmen, meist ein Iterationsschritt über das
        // Druckversagen hinaus): der globale Newton bricht den Versuch dann ab
        this.ohne_loesung = r.some((q, g) => !(Math.abs(q.N - N_von(g)) <= 1e-8 * k_ref))
        const F = new Array(n).fill(0.0)
        const K = Array.from(Array(n), () => new Array(n).fill(0.0))
        const H = Array.from(Array(np), () => new Array(np).fill(0.0))
        const G = Array.from(Array(np), () => new Array(n).fill(0.0))
        for (let g = 0; g < ng; g++) {
            const t = tangente(r[g])
            k11[g] = t.EA
            const Ng = N_von(g), Mg = r[g].M, e12 = t.ES / t.EA, k22 = t.EI - t.ES * e12
            this.N_ip[g] = Ng
            for (let a = 0; a < n; a++) {
                F[a] += wg[g] * (Be[g][a] * Ng + Bk[g][a] * Mg)
                if (Bk[g][a] !== 0.0) for (let b = 0; b < n; b++) K[a][b] += wg[g] * k22 * Bk[g][a] * Bk[g][b]
            }
            for (let i = 0; i < np; i++) {
                for (let j = 0; j < np; j++) H[i][j] += wg[g] * P[g][i] * P[g][j] / k11[g]
                for (let a = 0; a < n; a++) G[i][a] += wg[g] * P[g][i] * (Be[g][a] + e12 * Bk[g][a])
            }
        }
        const KG = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (const q of g8) {
            let Nq = 0.0
            for (let i = 0; i < np; i++) Nq += nk[i] * q.P[i]
            for (let a = 0; a < n; a++) {
                if (q.bw[a] === 0) continue
                F[a] += q.w * Nq * q.wt * q.bw[a]
                for (let i = 0; i < np; i++) G[i][a] += q.w * q.P[i] * q.wt * q.bw[a]
                for (let b = 0; b < n; b++) { K[a][b] += q.w * Nq * q.bw[a] * q.bw[b]; KG[a][b] += q.w * Nq * q.bw[a] * q.bw[b] }
            }
        }
        // Gᵀ H⁻¹ G spaltenweise
        for (let b = 0; b < n; b++) {
            const y = loese_klein(H, G.map((zeile) => zeile[b]))
            for (let a = 0; a < n; a++) {
                let t = 0.0
                for (let i = 0; i < np; i++) t += G[i][a] * y[i]
                K[a][b] += t
            }
        }
        this.Fint = F
        this.KT = K
        this.KG = this.karman() ? KG : null
        this.zustand_ip = r.map((q) => q.zst)
    }

    // Kräfte aus den Verformungen: nichtlinear über die Querschnitte. Die Temperatur steckt dann schon in den
    // Spannungen (mechanische Dehnung); ihr Lastvektor in der rechten Seite wird hier wieder addiert, damit
    // R − R_innen stimmt und die Stabendkräfte (dort kommt er mit umgekehrtem Vorzeichen dazu) richtig sind
    protected kraft_aus_verformung(iLastf: number, nur_steifigkeit: boolean) {
        if (!this.nl || nur_steifigkeit) {
            super.kraft_aus_verformung(iLastf, nur_steifigkeit)
            if (!nur_steifigkeit && THIIO_flag !== 0) this.spann_zuwachs_kraft(iLastf - 1)
            return
        }
        this.nl_auswerten(this.lokal(), iLastf - 1)
        this.vektor_auf_element(this.Fint, this.F)
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || (l.art !== 5 && l.art !== 9 && l.art !== 10)) continue
            const f = kombiTabelle[iLastf - 1]?.[l.lf - 1] ?? 0.0
            if (f !== 0.0) for (let j = 0; j < this.neqeG; j++) this.F[j] -= f * l.el_r[j]
        }
        for (const f of this.gelenkfedern) {
            let s = 0.0
            for (let j = 0; j < this.neqeG; j++) s += f.b[j] * this.u[j]
            for (let j = 0; j < this.neqeG; j++) this.F[j] += f.cT * s * f.b[j]
        }
        this.F[2] += this.k_starr[0] * this.u[2]            // Abtriebskraft an den starren Enden (Th. II. O.)
        this.F[5] += this.k_starr[1] * this.u[5]
    }

    // lineares Material nach Th. II. O.: Kräfte aus dem Zuwachs ΔP der Spannglieder ohne Verbund (Kombination lf ab 0),
    // Vorzeichen wie bei den Elementlasten: ΔP mal Ableitung der Verlängerung
    private spann_zuwachs_kraft(lf: number) {
        const zuwachs = this.vd_zuwachs_komb[lf]
        if (!zuwachs) return
        for (let l = 0; l < this.sd.lagen.length; l++) {
            const la = this.sd.lagen[l]
            if (!la.spann || zuwachs[l] === 0.0) continue
            const dP = zuwachs[l] * la.Es * 1000.0 * la.As / 1.0e4                   // [kN]
            const h = this.verlaengerungsvektor(la.spann)
            for (let j = 0; j < this.neqeG; j++) this.F[j] += dP * h[j]
        }
    }

    reset_element(): void {
        super.reset_element()
        this.KT = null; this.KG = null
        this.mat_ip = []                                   // Gedächtnis zurücksetzen (Beginn einer Kombination)
        this.n_koef = []; this.eps_ip = []; this.n_koef_best = []; this.eps_ip_best = []
        this.d0_imp = new Array(6).fill(0.0)
    }

    // Laststeigerung: Schritt konvergiert bzw. verworfen (Gedächtnis der Integrationspunkte)
    bestaetigen_schritt(): void {
        super.bestaetigen_schritt()
        for (const m of this.mat_ip) m.bestaetigen?.()
        this.n_koef_best = this.n_koef.slice(); this.eps_ip_best = this.eps_ip.slice()
    }
    schritt_verwerfen(): void {
        for (const m of this.mat_ip) m.verwerfen?.()
        this.n_koef = this.n_koef_best.slice(); this.eps_ip = this.eps_ip_best.slice()
    }

    wirkt_linear(): boolean { return !this.nl && super.wirkt_linear() }

    // größte Betonstauchung im letzten Zustand (Integrationspunkte) und ε_cu1 [‰] der Betonklasse, sonst null
    betonstauchung(): { eps: number, ecu: number } | null {
        const k = this.sd.q.beton_nl
        if (!this.nl || !k || this.zustand_ip.length === 0) return null
        return { eps: Math.min(...this.zustand_ip.map((q) => q.eps_c_min)), ecu: k.eps_cu1 }
    }

    // Ereignisse der Laststeigerung: erster Riss, Fließen, Versagen im Teilelement
    feder_zustaende(): { stelle: string, zustand: string }[] {
        const z = super.feder_zustaende()
        if (!this.nl) return z
        const t: string[] = []
        if (this.zustand_ip.some((q) => q.riss)) t.push(msg('Riss'))
        if (this.zustand_ip.some((q) => q.fliesst)) t.push(msg('Stahl fließt'))
        if (this.zustand_ip.some((q) => q.versagt)) t.push(msg('Beton auf Druck versagt'))
        z.push({ stelle: msg('Querschnitt'), zustand: t.join(', ') })
        return z
    }

    //---------------------------------------------------------------------------------------------
    // Th. I. O.: K0, Th. II. O.: K0 + N G; nichtlineares Material: Tangente im letzten Zustand (am Anfang der
    // Kombination im spannungslosen Zustand); Federgelenke wie beim Timoshenko-Stab (b hat innen keine Einträge)
    // ohne_kg (Knickeigenwerte bei Art B): Tangente ohne die Spannungssteifigkeit ∫ N b_w b_wᵀ dx, die steht in K_σ
    berechneElementsteifigkeitsmatrix(theorie: number, ohne_kg = false) {
        if (this.nl) {
            if (!this.KT) this.nl_auswerten(new Array(this.nfg).fill(0.0), -1)
            const KG = this.KG
            this.K = ohne_kg && KG ? this.KT!.map((r, a) => r.map((v, b) => v - KG[a][b])) : this.KT!
            this.N_K = NaN
        } else {
            const N = theorie === 0 ? 0.0 : this.normalkraft
            if (N !== this.N_K) {
                this.K = N === 0.0 ? this.K0 : this.K0.map((r, a) => r.map((v, b) => v + N * this.G[a][b]))
                this.N_K = N
            }
        }
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) this.estmL2[a][b] = this.K[a][b]   // Knotenverformungen
        this.auf_element(this.K, 1.0, this.estiffG)
        for (const f of this.gelenkfedern) {
            const cT = this.feder_tangente(f, f.s)
            f.cT = cT
            for (let j = 0; j < this.neqeG; j++) {
                if (f.b[j] === 0.0) continue
                for (let k = 0; k < this.neqeG; k++) this.estiffG[j][k] += cT * f.b[j] * f.b[k]
            }
        }
        this.starre_enden_steifigkeit(theorie !== 0 && !ohne_kg)
    }

    // K_σ für α_cr: −N G über alle Freiheitsgrade; Art B (nichtlineares Material): −∫ N(x) b_w b_wᵀ dx im erreichten
    // Zustand, mit dem Normalkraftverlauf der Integration (gemischt: Feld N(x), Weg: N in den Integrationspunkten)
    berechneElementsteifigkeitsmatrix_Ksig() {
        if (this.nl && this.KG) this.auf_element(this.KG, -1.0, this.estiff_sig)
        else this.auf_element(this.G, -this.normalkraft, this.estiff_sig)
        this.starre_enden_ksig()
    }

    //---------------------------------------------------------------------------------------------
    // voller Lastvektor f (n) -> re = −f (Vorzeichen wie Timoshenko-Stab: K u + re = F), lokal am Stabende (6) und auf
    // den Elementfreiheitsgraden (el_r, innen direkt)
    private lastvektor_setzen(ieload: number, f: number[]) {
        const r = f.map((v) => -v)
        for (let a = 0; a < 6; a++) eload[ieload].re[a] = r[a]
        this.vektor_auf_element(r, eload[ieload].el_r)
        eload[ieload].C1 = eload[ieload].C2 = 0.0
        eload[ieload].CwP = eload[ieload].CphiP = eload[ieload].CwM = eload[ieload].CphiM = 0.0
    }


    // lokale Streckenlast (px längs, pz quer) am Anfang und Ende des Teilelements, wie im Timoshenko-Stab
    private streckenlast_lokal(ieload: number): [number, number, number, number] | null {
        const l = eload[ieload]
        const c = this.cosinus, s = this.sinus
        switch (l.art) {
            case 0: return [0, 0, l.pL, l.pR]
            case 1: return [s * l.pL, s * l.pR, c * l.pL, c * l.pR]
            case 2: { const f = this.dx / this.sl0; return [s * l.pL * f, s * l.pR * f, c * l.pL * f, c * l.pR * f] }
            case 3: return [c * l.pL, c * l.pR, -s * l.pL, -s * l.pR]
            case 4: { const f = this.dz / this.sl0; return [c * l.pL * f, c * l.pR * f, -s * l.pL * f, -s * l.pR * f] }
        }
        return null
    }

    berechneElementlasten(ieload: number) {

        const art = eload[ieload].art
        if (art === 8) {                         // Knotenverformung: re = K d0, innen K_ib d0
            super.berechneElementlasten(ieload)
            const d0 = eload[ieload].dispL0
            for (let i = 0; i < this.nfg - 6; i++) {
                let s = 0.0
                for (let k = 0; k < 6; k++) s += this.K[6 + i][k] * d0[k]
                eload[ieload].el_r[this.io + i] = s
            }
            return
        }

        const L = this.sl, n = this.nfg
        const f = new Array(n).fill(0.0)
        const l = eload[ieload]

        const strecke = this.streckenlast_lokal(ieload)
        if (strecke) {
            const [pxa, pxe, pza, pze] = strecke
            for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                const xi = GAUSS_LAST.xi[g], wg = GAUSS_LAST.w[g] * L
                const px = pxa + (pxe - pxa) * xi, pz = pza + (pze - pza) * xi
                for (let a = 0; a < n; a++) f[a] += wg * p_wert(this.ansatz[a].N, xi) * (this.ansatz[a].u ? px : pz)
            }
        }
        else if (art === 5 || art === 9 || art === 10) {
            const zw = art === 5 ? {} : this.zwang_addieren({}, art, l.sigmaV, l.delta_s, l.spannglied, 1.0)
            const [To, Tu] = art === 5 ? [l.To, l.Tu] : [0, 0]
            const fz = this.lastvektor_zwang(art, To, Tu, zw)
            for (let a = 0; a < n; a++) f[a] += fz[a]
        }
        else if (art === 6) {                    // Einzellast P (lokal z) und Moment M an der Stelle x
            const xi = L > 0 ? l.x / L : 0
            for (let a = 0; a < n; a++) {
                const fn = this.ansatz[a]
                if (fn.u) continue
                f[a] += l.P * p_wert(fn.N, xi) - l.M * p_wert(fn.d1, xi) / L
            }
        }

        this.lastvektor_setzen(ieload, f)
    }

    //---------------------------------------------------------------------------------------------
    // alle Freiheitsgrade (Rand und innen) im Lastfall bzw. in der Kombination des Kontexts; Th. I. O.: ctx.edisp ohne,
    // Th. II. O.: mit den vorgegebenen Knotenverformungen
    private freiheitsgrade(ctx: any): number[] {
        const d = ctx.edisp.slice(0, 6)
        if (THIIO_flag === 0 && matprop_flag === 0) {
            for (let ie = 0; ie < neloads; ie++) {
                const l = eload[ie]
                if (l.element === ctx.ielem && l.lf - 1 === ctx.iLastf && l.art === 8) for (let i = 0; i < 6; i++) d[i] += l.dispL0[i]
            }
        }
        return [...d, ...(ctx.innen ?? new Array(this.nfg - 6).fill(0.0))]
    }

    // u, w an der Stelle x mit allen Ansätzen (Endwerte und innere Freiheitsgrade), Eigenformen in der Grafik
    uw_lokal(d: number[], x: number): [number, number] {
        const xi = this.sl > 0 ? x / this.sl : 0
        let u = 0.0, w = 0.0
        for (let a = 0; a < this.nfg; a++) {
            const fn = this.ansatz[a], v = p_wert(fn.N, xi) * (d[a] ?? 0.0)
            if (fn.u) u += v; else w += v
        }
        return [u, w]
    }

    sg_kontext(ielem: number, iLastf: number): any {
        return Object.assign(super.sg_kontext(ielem, iLastf), { innen: this.u.slice(this.io, this.io + this.nfg - 6) })
    }

    //---------------------------------------------------------------------------------------------
    // Th. II. O.: Ersatzlasten aus Schiefstellung (Knotenverformungen u, Eigenform skaliert) und Stabvorverformung:
    // r = N G d0 mit d0 = Endwerte der Vorverformung (die Parabel liegt im Raum der Hermite-Funktionen), innen direkt
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {
        for (let i = 0; i < 6; i++) {
            let s = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                const ieq = this.lm[j]
                if (ieq >= 0) s += this.transU[i][j] * u[ieq]
            }
            this.edisp0[i] = s
        }
        const v = stabvorverformung_komb[this.ielem]?.[ikomb]
        const d0 = this.edisp0.slice()
        if (v) {
            const L = this.sl
            const phi = -(v.w0e - v.w0a) / L
            d0[1] += v.w0a; d0[4] += v.w0e
            d0[2] += phi - 4.0 * v.w0m / L; d0[5] += phi + 4.0 * v.w0m / L
        }
        if (this.nl) {
            // nichtlineares Material: die Vorverformung steckt in der Dehnung (Art B), keine Ersatzlast
            this.d0_imp = d0
            this.Fe.fill(0.0)
            const M0 = this.starre_enden_vorverformung(u, ikomb)  // nur die starren Enden
            for (let j = 0; j < this.neqeG; j++) Fe[j] = 0.0
            this.Fe[2] = Fe[2] = M0[0]
            this.Fe[5] = Fe[5] = M0[1]
            return
        }
        const n = this.nfg, N = this.normalkraft
        const r = new Array(n).fill(0.0)
        for (let a = 0; a < n; a++) {
            let s = 0.0
            for (let b = 0; b < 6; b++) s += this.G[a][b] * d0[b]
            r[a] = N * s
        }
        this.vektor_auf_element(r, this.Fe)
        const M0 = this.starre_enden_vorverformung(u, ikomb)
        this.Fe[2] += M0[0]
        this.Fe[5] += M0[1]
        for (let j = 0; j < this.neqeG; j++) Fe[j] = this.Fe[j]
    }


    sg_wert(ctx: any, x: number, iteil: number, xPrev: number): any {
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        // N, V, M aus dem Gleichgewicht; Th. II. O.: ohne die Anteile N·w des Timoshenko-Stabes, die kommen unten
        // mit dem Verformungsverlauf dieses Elements dazu
        // Die Bettung rechnet der Timoshenko-Stab mit seiner kubischen Biegelinie (ctx.bw), hier ohne; sie kommt unten
        // mit dem Verlauf dieses Elements (mit den inneren Freiheitsgraden) dazu
        const bw0 = [0.0, 0.0, 0.0, 0.0]
        const p = super.sg_wert(theorie1 ? { ...ctx, bw: bw0 } : { ...ctx, bw: bw0, NL: 0.0, normalkraft: 0.0 }, x, iteil, xPrev)
        const d = this.freiheitsgrade(ctx)
        const L = this.sl
        const verlauf = (xx: number): [number, number, number, number] => {      // u, w, w', w''
            const xi = L > 0 ? xx / L : 0
            let u = 0, w = 0, dw = 0, ddw = 0
            for (let a = 0; a < this.nfg; a++) {
                const fn = this.ansatz[a]
                if (fn.u) u += p_wert(fn.N, xi) * d[a]
                else { w += p_wert(fn.N, xi) * d[a]; dw += p_wert(fn.d1, xi) / L * d[a]; ddw += p_wert(fn.d2, xi) / (L * L) * d[a] }
            }
            return [u, w, dw, ddw]
        }
        const [u, w, dw, ddw] = verlauf(x)
        p.u = p.uG = u
        p.w = p.wG = w
        p.phi = p.phiG = dw                                  // wie im Timoshenko-Stab: w'
        p.disp = Math.sqrt(u * u + w * w) * 1000.0
        // Bettung: V += k_0 ∫₀ˣ w ds, M += k_0 ∫₀ˣ w(s) (x − s) ds; Schubbettung: die Stabendkräfte sind verallgemeinerte
        // Querkräfte V_G = V + k_1 w' (Theorie-Handbuch 10.8), also V −= k_1 w'(x), M −= k_1 (w(x) − w(0));
        // Bodenpressung p = k_0 w − k_1 w'' (Ausgabe −p wie beim Timoshenko-Stab)
        const k0 = this.k_0 > 0.0 ? this.k_0 : 0.0, k1 = this.k_1
        if (k0 !== 0.0 || k1 !== 0.0) {
            if (k0 !== 0.0 && x > 0) {
                let IV = 0.0, IM = 0.0
                for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                    const s = GAUSS_LAST.xi[g] * x, ws = verlauf(s)[1]
                    IV += GAUSS_LAST.w[g] * x * ws
                    IM += GAUSS_LAST.w[g] * x * ws * (x - s)
                }
                p.V += k0 * IV
                p.M += k0 * IM
            }
            if (k1 !== 0.0) {
                p.V -= k1 * dw
                p.M -= k1 * (w - verlauf(0)[1])
            }
            p.press = -k0 * w + k1 * ddw
        }
        if (theorie1) return p

        // Th. II. O.: Gesamtverformung wG mit Schiefstellung (Endwerte, Hermite) und Stabvorverformung (Parabel)
        const iLastf = ctx.iLastf
        const d0 = ctx.edispG.map((v: number, i: number) => v - ctx.edisp[i])
        const vor: [number, number, number][] = []
        for (let i = 0; i < nstabvorverfomungen; i++) {
            const sv = stabvorverformung[i]
            if (sv.element !== this.ielem) continue
            const f = kombiTabelle[iLastf]?.[sv.lf - 1] ?? 0.0
            if (f !== 0.0) vor.push([sv.p[0] * f, sv.p[1] * f, sv.p[2] * f])
        }
        const gesamt = (xx: number): [number, number] => {             // wG, wG'
            let [, wg, dwg] = verlauf(xx)
            const xi = L > 0 ? xx / L : 0
            for (const a of [1, 2, 4, 5]) {
                const fn = this.ansatz[a]
                wg += p_wert(fn.N, xi) * d0[a]; dwg += p_wert(fn.d1, xi) / L * d0[a]
            }
            for (const [w0a, w0e, w0m] of vor) {
                wg += w0a + (w0e - w0a) * xi + 4.0 * w0m * xi * (1.0 - xi)
                dwg += (w0e - w0a) / L + 4.0 * w0m / L * (1.0 - 2.0 * xi)
            }
            return [wg, dwg]
        }
        const [wG, dwG] = gesamt(x)
        p.wG = wG
        p.phiG = dwG
        p.N += ctx.NL
        if (ctx.normalkraft < 0.0 || this.karman()) {          // Art B: auch mit Zug
            // M(x) = M_I(x) − N_L (wG(x) − wG(0)) + ∫₀ˣ p_x(s) (wG(x) − wG(s)) ds
            p.M -= ctx.NL * (wG - gesamt(0)[0])
            if (x > 0) {
                const strecken: [number, number][] = []
                for (let ie = 0; ie < neloads; ie++) {
                    if (eload[ie].element !== this.ielem) continue
                    const f = kombiTabelle[iLastf]?.[eload[ie].lf - 1] ?? 0.0
                    const s = f !== 0.0 ? this.streckenlast_lokal(ie) : null
                    if (s && (s[0] !== 0 || s[1] !== 0)) strecken.push([s[0] * f, s[1] * f])
                }
                if (strecken.length > 0) {
                    let I = 0.0
                    for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
                        const s = GAUSS_LAST.xi[g] * x
                        let px = 0.0
                        for (const [pa, pe] of strecken) px += pa + (pe - pa) * s / L
                        I += GAUSS_LAST.w[g] * x * px * (wG - gesamt(s)[0])
                    }
                    p.M += I
                }
            }
            p.Nb = p.N + p.V * dwG
            p.Vb = p.V - p.N * dwG
        } else {
            p.Nb = p.N
            p.Vb = p.V
        }
        return p
    }
}
