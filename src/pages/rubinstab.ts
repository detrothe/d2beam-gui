// Rubin-Stab, Stabtyp 8 (Entwurf doku/entwurf/rubinstab_entwurf.md, Theorie-Handbuch 11.6): die Biegung wird mit der exakten
// Lösung der Differentialgleichung gerechnet (rubin_funktionen.ts), eine Elementteilung ist nicht nötig. Gültig für konstante
// Werte GA_s, k_0 und k_1 im Stab, EI ist konstant oder bei einer Voute ein Polynom. N darf sich durch Längslasten ändern: N(x) = Mittelwert + ΔN(x). Der Mittelwert ist wie
// beim Timoshenko-Stab die Unbekannte der Iteration, ΔN(x) folgt allein aus den Lasten der Kombination.
//
// Geometrie, Gelenke, Federgelenke, starre Enden, Längsanteil und Ausgabe kommen vom Timoshenko-Stab. Unterschiede:
// - Steifigkeit und Lastvektoren hängen bei Th. II. O. von N ab und werden in jeder Iteration neu berechnet
// - auch eine Zugkraft N zählt (Zugversteifung), beim Timoshenko-Stab nicht
// - w, φ, M, V im Stab kommen aus der Übertragungsmatrix statt aus den Ansatzfunktionen
// - Knicklasten und Knickfiguren rechnet rubin_knicken.ts mit K(α·N), auch die Schiefstellung benutzt die exakte Knickfigur
// - Voute (Rechteck, I-Querschnitt, Rohr, Vollkreis mit linearen Maßen, voute.ts): EI(x) ist ein Polynom höchstens vierten Grades und geht ohne Näherung in die Reihen ein,
//   längs wird 1/EA(x) integriert. Schubstarr, Eigengewicht trapezförmig
// - Eigenfrequenzen ebenso mit der dynamischen Steifigkeit K(ω²), längs und quer exakt. Die Massenmatrix des Timoshenko-Stabes
//   dient nur der Ausgabe der Matrizen und der Gesamtmasse. Bei einer Voute sind Masse und Drehträgheit Polynome wie EA(x) und EI(x)

import { type TNormalkraftKopplung } from './element';
import { CTimoshenko_beam } from './timoshenko_beam';
import { eigenform_dyn, kombiTabelle, stabvorverformung_komb } from './rechnen_system';
import { type TKnickStab } from './rubin_knicken';
import { THIIO_flag, drehmasse, matprop_flag, nelTeilungen, stadyn } from './rechnen_optionen';
import { eload, neloads } from './rechnen_zustand';
import { ist_weglast, type TVoute } from './rechnen_typen';
import { voute_polynome, voute_steigung, voute_werte } from './voute';
import {
    rubin_ab, rubin_anzahl_teile, rubin_EI_min, rubin_kappa, rubin_knickt_im_stab, rubin_laengs_anfangskraft, rubin_laengs_fest,
    rubin_laengs_ruhig, rubin_laengs_steifigkeit, rubin_laengs_zustand, rubin_lastvektor, rubin_leere_last, rubin_loesung, rubin_N, rubin_N_grenzen,
    rubin_neigung, rubin_schub_versagt, rubin_steifigkeit, rubin_traegheit_grenzen, rubin_verlauf, rubin_zustand, type TRubinLaengs, type TRubinLast, type TRubinLoesung, type TRubinWerte
} from './rubin_funktionen';

const IDX = [1, 2, 4, 5];                      // Biegeanteile w_a, φ_a, w_e, φ_e in den lokalen Freiheitsgraden

// Gauß-Punkte und Gewichte im Bereich −1 … 1 (Massenintegrale der Eigenformen)
const GAUSS_X = [-0.932469514203152, -0.661209386466265, -0.238619186083197, 0.238619186083197, 0.661209386466265, 0.932469514203152];
const GAUSS_W = [0.171324492379170, 0.360761573048139, 0.467913934572691, 0.467913934572691, 0.360761573048139, 0.171324492379170];

// Abweichung der Normalkraft vom Mittelwert: ΔN(x) = a + b·x + c·x²/2, null = konstante Normalkraft
type TVerlaufN = [number, number, number] | null

// Knickfigur im Stab, zugleich Verlauf der Schiefstellung: Lösung der Differentialgleichung ohne Lasten für die Normalkraft
// lsg.werte.N = α·N
interface TRubinFigur {
    lsg: TRubinLoesung;
    d: number[];                               // Wege [w_a, φ_a, w_e, φ_e] der Stabenden
    F: number[];                               // Kräfte [−T_a, −M_a, T_e, M_e] dazu
}

// Eigenform der Schwingung im Stab, geteilt wie lsg: quer lsg, längs aus den Verschiebungen u der Teilungspunkte
interface TRubinEigenform {
    lsg: TRubinLoesung;
    u: number[];
    s: number;                                 // Längsschwingung: s² = ω²·μ/EA
    laengs: TRubinLaengs | null;               // dasselbe bei einer Voute, sonst null
    Na: number[];                              // Voute: Normalkraft der Schwingung am Anfang jedes Teils
}

export class CRubinStab extends CTimoshenko_beam implements TKnickStab {

    N_K = 0.0                                  // Normalkraft der zuletzt aufgestellten Steifigkeit
    N_S = 0.0                                  // Normalkraft der Steifigkeit, aus der die Stabendkräfte stammen (K wird für α_cr
                                               // danach noch einmal mit N = 0 aufgestellt)
    dN: TVerlaufN = null                       // ΔN(x) zu normalkraft, N_K und N_S
    dN_K: TVerlaufN = null
    dN_S: TVerlaufN = null
    K_N = NaN                                  // Normalkraft, zu der KL gehört
    K_dN: TVerlaufN = null
    KL: number[][] = []                        // Biegesteifigkeit 4 × 4 für N = K_N
    w0 = [0.0, 0.0, 0.0, 0.0]                  // Vorverformung w0(x) = c0 + c1·x + c2·x² + c3·x³ (Stabvorverformung)
    ohne_biegung = false                       // Steifigkeit nur mit Längsanteil, Federn und starren Enden aufstellen
    knickfiguren: TRubinFigur[][] = []         // [Kombination][Eigenwert], beide ab 0
    form0: TRubinFigur | null = null           // erste Knickfigur im ersten Iterationsschritt, daraus wird die Schiefstellung
    schief: (TRubinFigur | null)[] = []        // Schiefstellung je Kombination
    readonly innere_fg = 2                     // Knickfigur: w und φ je Zwischenpunkt
    dyn_basis: number[][] = []                 // Schwingung: Federgelenke und starre Enden, hängen nicht von ω ab
    eigenformen: TRubinEigenform[] = []        // Schwingung, je Eigenwert ab 0
    T_ende = [0.0, 0.0]                        // Querkraft an den Stabenden (senkrecht zur unverformten Achse), wie normalkraft aus dem letzten Schritt
    voute: TVoute | null = null                // veränderlicher Querschnitt, Maße an den Enden des elastischen Teils in m
    private EI_x: number[] = []                // Voute: Beiwerte der x^k von EI(x) und A(x)
    private A_x: number[] = []

    //---------------------------------------------------------------------------------------------
    protected zug_zaehlt(): boolean { return true }

    lasten_haengen_von_N(): boolean { return true }

    // N = Mittelwert
    private werte(N: number, dN: TVerlaufN): TRubinWerte {
        let EI = this.emodul * this.Iy
        const S = this.eta / EI
        let dEI: number[] | null = null
        if (this.voute) {
            EI = this.EI_x[0]
            dEI = this.EI_x.slice(1)
        }
        let N_a = N
        let verlauf: number[] | null = null
        if (dN) {
            N_a = N + dN[0]
            verlauf = [dN[1], dN[2]]
        }
        return { EI: EI, dEI: dEI, S: S, N: N_a, dN: verlauf, k0: this.k_0 > 0.0 ? this.k_0 : 0.0, dk0: null, k1: this.k_1, r: 0.0, dr: null }
    }

    // Druckkraft (mit der Schubbettung) erreicht fast GA_s
    schub_versagt(): boolean { return rubin_schub_versagt(this.werte(this.N_S, this.dN_S), this.sl) }

    // Druckkraft über der Knicklast des Stabes mit festgehaltenen Enden
    knickt_im_stab(): boolean { return rubin_knickt_im_stab(this.werte(this.N_S, this.dN_S), this.sl) > 0 }

    // größte Druckkraft im Stab, negativ = überall Zug
    groesste_druckkraft(): number { return -rubin_N_grenzen(this.werte(this.normalkraft, this.dN), this.sl).min }

    // ΔN(x) aus den Längslasten mit den Lastfaktoren faktoren. N' = −p_x, der Mittelwert der Stabenden gehört zu normalkraft
    private verlauf_N(faktoren: number[]): TVerlaufN {
        const [pa, pe] = this.laengslast((lf) => faktoren[lf])
        const L = this.sl
        const groesse = Math.max(Math.abs(pa), Math.abs(pe)) * L
        if (groesse * L * L < 1.0e-10 * this.emodul * this.Iy) return null       // auch Rundung von sin und cos
        return [(pa + pe) * L / 4.0, -pa, -(pe - pa) / L]
    }

    // Längslast [p_a, p_e] an den Stabenden, faktor(lf) = Faktor des Lastfalls lf (ab 0)
    private laengslast(faktor: (lf: number) => number): [number, number] {
        let pa = 0.0, pe = 0.0
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== this.ielem) continue
            const strecke = this.streckenlast_lokal(ieload)
            if (!strecke) continue
            const f = faktor(eload[ieload].lf - 1)
            pa += f * strecke[0]
            pe += f * strecke[1]
        }
        return [pa, pe]
    }

    //---------------------------------------------------------------------------------------------
    // Voute: Querschnitt mit linear veränderlichen Maßen, nach setQuerschnittsdaten und vor initialisiereElementdaten aufrufen.
    // area = L/∫dx/A, damit stimmt die Dehnsteifigkeit EA/L. Iy und h gelten in Stabmitte (nur für Anzeige und Toleranzen)
    set_voute(v: TVoute) {
        this.voute = v
        this.schubfaktor = 0.0
        const mitte = this.voute_bei(0.5, 1.0)!
        this.Iy = mitte.I
        this.h = 0.5 * (v.a.h + v.e.h)
        this.zso = 0.5 * this.h
        this.area_g = 0.5 * (voute_werte(v, 0.0).A + voute_werte(v, 1.0).A)
        this.area = 1.0 / this.voute_integral(1.0, 1.0, () => 1.0)
    }

    // Querschnittswerte an der Stelle x im elastischen Teil, null = konstanter Querschnitt
    voute_bei(x: number, L = this.sl): { A: number, I: number, h: number } | null {
        if (!this.voute) return null
        return voute_werte(this.voute, x / L)
    }

    // ∫ f(s)/A(s) ds von 0 bis x, L = Stablänge. Gauß-Punkte in so kurzen Abschnitten, dass 1/A dort glatt ist
    private voute_integral(x: number, L: number, f: (s: number) => number): number {
        const n = Math.max(1, Math.ceil(4.0 * voute_steigung(this.voute!) * x / L))
        const l = x / n
        let summe = 0.0
        for (let i = 0; i < n; i++) {
            for (let g = 0; g < GAUSS_X.length; g++) {
                const s = (i + 0.5 + 0.5 * GAUSS_X[g]) * l
                summe += 0.5 * l * GAUSS_W[g] * f(s) / this.voute_bei(s, L)!.A
            }
        }
        return summe
    }

    initialisiereElementdaten(ielem: number) {
        super.initialisiereElementdaten(ielem)
        if (!this.voute || !this.isActive) return
        // Eigengewicht trapezförmig aus den Flächen an den Enden
        const A_a = this.voute_bei(0.0)!.A
        const A_e = this.voute_bei(this.sl)!.A
        eload[ielem].pL = A_a * this.wichte
        eload[ielem].pR = A_e * this.wichte
        if (stadyn > 0) {
            // Masse aus der genauen mittleren Fläche (A(x) ist höchstens quadratisch, Simpson-Regel)
            const A_mitte = this.voute_bei(0.5, 1.0)!.A
            const A = (A_a + 4.0 * A_mitte + A_e) / 6.0
            this.mue = this.wichte * A / 10
            this.mass_gesamt = this.mue * this.sl
            this.berechneLokaleElementmassenmatrix()
        }
    }

    // Schwerachse neben den Knoten (Voute, eigene Werte): der Arm vom Knoten zur Schwerachse steht quer zum Stab. Dreht er sich, zählt neben N auch die
    // Querkraft am Stabende (Handbuch 11.6)
    protected starr_moment(ende: number): number {
        const N = this.normalkraft_ende(ende)
        const ex = this.achsversatz[2 * ende]
        const ez = this.achsversatz[2 * ende + 1]
        const laengs = this.cosinus * ex + this.sinus * ez
        const quer = -this.sinus * ex + this.cosinus * ez
        const versatz = N * laengs + this.T_ende[ende] * quer
        if (ende === 0) return N * this.aL + versatz
        return N * this.aR - versatz
    }

    protected normalkraft_ende(ende: number): number {
        if (!this.dN) return this.normalkraft
        if (ende === 0) return this.normalkraft + this.dN[0]
        return this.normalkraft - this.dN[0]
    }

    reset_element(): void {
        super.reset_element()
        this.T_ende = [0.0, 0.0]
        this.w0 = [0.0, 0.0, 0.0, 0.0]
        this.dN = null
        this.dN_K = null
        this.dN_S = null
    }

    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {
        super.berechneLokaleElementsteifigkeitmatrix()          // Längsanteil, ψ, η, geometrische Matrix
        if (this.voute) {
            const p = voute_polynome(this.voute, this.sl)
            this.A_x = p.A
            this.EI_x = p.I.map((I) => this.emodul * I)
        }
        this.K_N = NaN
        this.N_K = 0.0
        this.dN_K = null
        this.biegesteifigkeit_einsetzen(0.0, null, this.estm)
    }

    private biegesteifigkeit_einsetzen(N: number, dN: TVerlaufN, ziel: number[][]) {
        if (N !== this.K_N || dN !== this.K_dN) {
            this.KL = rubin_steifigkeit(this.werte(N, dN), this.sl)
            this.K_N = N
            this.K_dN = dN
        }
        for (let i = 0; i < 4; i++) {
            for (let k = 0; k < 4; k++) ziel[IDX[i]][IDX[k]] = this.KL[i][k]
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix(theorie: number) {

        this.N_K = theorie === 0 ? 0.0 : this.normalkraft
        this.dN_K = theorie === 0 ? null : this.dN

        for (let i = 0; i < 6; i++) {
            for (let k = 0; k < 6; k++) this.estmL2[i][k] = this.estm[i][k]
        }
        if (this.ohne_biegung) {
            for (const i of IDX) {
                for (const k of IDX) this.estmL2[i][k] = 0.0
            }
        } else {
            this.biegesteifigkeit_einsetzen(this.N_K, this.dN_K, this.estmL2)
        }

        const help: number[][] = Array.from(Array(6), () => new Array(this.neqeG).fill(0.0))
        for (let i = 0; i < 6; i++) {
            for (let k = 0; k < this.neqeG; k++) {
                for (let l = 0; l < 6; l++) help[i][k] += this.estmL2[i][l] * this.transU[l][k]
            }
        }
        for (let j = 0; j < this.neqeG; j++) {
            for (let k = 0; k < this.neqeG; k++) {
                let sum = 0.0
                for (let l = 0; l < 6; l++) sum += this.transU[l][j] * help[l][k]
                this.estiffG[j][k] = sum
            }
        }

        // Federgelenke: c_T · b · b^T
        for (const f of this.gelenkfedern) {
            const cT = this.feder_tangente(f, f.s)
            f.cT = cT
            for (let j = 0; j < this.neqeG; j++) {
                if (f.b[j] === 0.0) continue
                for (let k = 0; k < this.neqeG; k++) this.estiffG[j][k] += cT * f.b[j] * f.b[k]
            }
        }

        this.starre_enden_steifigkeit(theorie !== 0)
    }

    // K_σ für α_cr: nur Druckkräfte, wie bei den anderen Stabtypen
    berechneElementsteifigkeitsmatrix_Ksig() {
        const N = this.normalkraft
        if (N > 0.0) this.normalkraft = 0.0
        super.berechneElementsteifigkeitsmatrix_Ksig()
        this.normalkraft = N
    }

    //---------------------------------------------------------------------------------------------
    // Queranteil der Elementlast ieload mit dem Faktor f auf last addieren
    private last_addieren(last: TRubinLast, ieload: number, f: number) {
        const l = eload[ieload]
        const strecke = this.streckenlast_lokal(ieload)
        if (strecke) {
            const pza = strecke[2], pze = strecke[3]
            last.q[0] += f * pza
            last.q[1] += f * (pze - pza) / this.sl
        } else if (l.art === 5) {
            if (this.voute) {                                   // κ(x) = α_T·ΔT/h(x), h linear
                last.kappa += f * this.alphaT * (l.Tu - l.To) / this.voute.a.h
                last.kappa_s = (this.voute.e.h - this.voute.a.h) / (this.voute.a.h * this.sl)
            } else {
                last.kappa += f * this.temperatur_kruemmung(l.To, l.Tu)
            }
        } else if (l.art === 6) {
            last.einzel.push({ x: l.x, P: f * l.P, M: f * l.M })
        }
    }

    // Vorverformung: N·w0' wirkt wie ein Streckenmoment, M' = T + D·w' − N·w0'
    private vorverformung_addieren(last: TRubinLast, N: number, dN: TVerlaufN) {
        if (dN) {
            // N(x)·w0'(x) ausmultiplizieren, Beiwerte der x^j; danach mit j! auf die Verläufe a_j = x^j/j! umrechnen
            const Nx = [N + dN[0], dN[1], dN[2] / 2.0]
            const dw0 = [this.w0[1], 2.0 * this.w0[2], 3.0 * this.w0[3]]
            const produkt = [0.0, 0.0, 0.0, 0.0, 0.0]
            for (let i = 0; i < 3; i++) {
                for (let k = 0; k < 3; k++) produkt[i + k] += Nx[i] * dw0[k]
            }
            let fakultaet = 1.0
            for (let j = 0; j < 5; j++) {
                if (j > 0) fakultaet *= j
                if (last.m.length <= j) last.m.push(0.0)
                last.m[j] -= produkt[j] * fakultaet
            }
            return
        }
        last.m[0] -= N * this.w0[1]
        last.m[1] -= N * 2.0 * this.w0[2]
        last.m[2] -= N * 6.0 * this.w0[3]
    }

    // lokale Stabendkräfte r (Biegeanteile) auf die Elementfreiheitsgrade addieren
    private biegung_auf_element(r: number[], ziel: number[]) {
        for (let j = 0; j < this.neqeG; j++) {
            for (let i = 0; i < 4; i++) ziel[j] += this.transU[IDX[i]][j] * r[i]
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneElementlasten(ieload: number) {

        super.berechneElementlasten(ieload)                     // Längsanteil; Knotenverformung (8) und Versetzung (11) mit estmL2
        const l = eload[ieload]
        if (ist_weglast(l.art)) return

        const last = rubin_leere_last()
        this.last_addieren(last, ieload, 1.0)
        const r = rubin_lastvektor(this.werte(this.N_K, this.dN_K), this.sl, last)
        for (let i = 0; i < 4; i++) l.re[IDX[i]] = r[i]
        const strecke = this.streckenlast_lokal(ieload)
        if (this.voute && strecke) {
            // Längslast bei festgehaltenen Enden: N(x) = N_a − ∫p_x, N_a aus ∫N/EA = 0
            const N_p = this.kraft_laengslast(strecke[0], strecke[1])
            const N_a = -this.voute_integral(this.sl, this.sl, N_p) / this.voute_integral(this.sl, this.sl, () => 1.0)
            l.re[0] = -N_a
            l.re[3] = N_a + N_p(this.sl)
        }
        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 6; k++) sum += this.transU[k][j] * l.re[k]
            l.el_r[j] = sum
        }
    }

    // Normalkraft aus der Längslast p_a … p_e, null am Stabanfang
    private kraft_laengslast(pa: number, pe: number): (s: number) => number {
        return (s: number) => -pa * s - (pe - pa) * s * s / (2.0 * this.sl)
    }

    //---------------------------------------------------------------------------------------------
    berechneInterneKraefte(ielem: number, iLastf: number, iter: number, u: number[], nur_steifigkeit = false) {
        if (!nur_steifigkeit) {
            this.N_S = this.N_K
            this.dN_S = this.dN_K
        }
        const erg = super.berechneInterneKraefte(ielem, iLastf, iter, u, nur_steifigkeit)
        if (!nur_steifigkeit) {                                 // wie normalkraft: gilt für den nächsten Schritt
            this.T_ende = [0.0, 0.0]
            if (THIIO_flag === 1) {
                this.dN = this.verlauf_N(kombiTabelle[iLastf - 1])
                this.T_ende = [this.FL[1], this.FL[4]]
            } else {
                this.dN = null
            }
        }
        return erg
    }

    //---------------------------------------------------------------------------------------------
    // Th. II. O.: Ersatzlasten aus Schiefstellung (Knotenverformungen u, Verlauf im Stab aus der Knickfigur) und Stabvorverformung
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {

        for (let i = 0; i < 6; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                const ieq = this.lm[j]
                if (ieq >= 0) sum += this.transU[i][j] * u[ieq]
            }
            this.edisp0[i] = sum
        }

        const L = this.sl
        this.w0 = [0.0, 0.0, 0.0, 0.0]
        const v = stabvorverformung_komb[this.ielem]?.[ikomb]
        if (v) {
            this.w0[0] += v.w0a
            this.w0[1] += (v.w0e - v.w0a) / L + 4.0 * v.w0m / L
            this.w0[2] -= 4.0 * v.w0m / (L * L)
        }

        const last = rubin_leere_last()
        this.vorverformung_addieren(last, this.normalkraft, this.dN)
        const r = rubin_lastvektor(this.werte(this.normalkraft, this.dN), L, last)
        const rs = this.schief_kraefte(ikomb, this.normalkraft, this.dN)
        for (let i = 0; i < 4; i++) r[i] += rs[i]

        this.Fe.fill(0.0)
        this.biegung_auf_element(r, this.Fe)
        const M0 = this.starre_enden_vorverformung(u, ikomb)
        this.Fe[2] += M0[0]
        this.Fe[5] += M0[1]
        for (let j = 0; j < this.neqeG; j++) Fe[j] = this.Fe[j]
    }

    // Schiefstellung z0 (Lösung für die Normalkraft N0 = α·N aus dem ersten Schritt), Stab jetzt mit N: Die Teillösung ist c·z0 mit
    // c = N/(N0 − N), denn N·w0' = c·(N0 − N)·w0' (Handbuch 12.3). Ohne Änderung von N ist c = 1/(α − 1)
    // Nur wenn beide Normalkräfte konstant sind, sonst geht die Schiefstellung als Last in die Lösung ein (schief_als_last)
    private schief_faktor(ikomb: number, N: number): number {
        const s = this.schief[ikomb]
        if (!s || N === 0.0) return 0.0
        const nenner = s.lsg.werte.N - N
        if (nenner === 0.0) return 0.0
        return N / nenner
    }

    // Schiefstellung der Kombination, wenn N veränderlich ist, sonst null
    private schief_als_last(ikomb: number, N: number, dN: TVerlaufN): TRubinLoesung | null {
        const s = this.schief[ikomb]
        if (!s) return null
        if (!dN && !s.lsg.werte.dN) return null
        if (!dN && N === 0.0) return null
        return s.lsg
    }

    // Stabendkräfte aus der Schiefstellung bei festgehaltenen Enden
    private schief_kraefte(ikomb: number, N: number, dN: TVerlaufN): number[] {
        const r = [0.0, 0.0, 0.0, 0.0]
        const als_last = this.schief_als_last(ikomb, N, dN)
        if (als_last) return rubin_lastvektor(this.werte(N, dN), this.sl, rubin_leere_last(), als_last)
        const c = this.schief_faktor(ikomb, N)
        if (c === 0.0) return r
        const s = this.schief[ikomb]!
        const K = rubin_steifigkeit(this.werte(N, null), this.sl)
        for (let i = 0; i < 4; i++) {
            r[i] = c * s.F[i]
            for (let k = 0; k < 4; k++) r[i] -= c * K[i][k] * s.d[k]
        }
        return r
    }

    //---------------------------------------------------------------------------------------------
    // Wegsteuerung nach Th. II. O.: Ableitung der Knotenkräfte nach N als Differenzenquotient. Sie steuert nur die Konvergenz
    protected normalkraft_kopplung_rechnen(c: number[], u0: number[], ikomb: number, faktoren: number[]): TNormalkraftKopplung {

        const kopplung = super.normalkraft_kopplung_rechnen(c, u0, ikomb, faktoren)

        const d = this.wege_lokal(ikomb)
        const N = this.normalkraft
        const h = 1.0e-4 * Math.max(Math.abs(N), 0.01 * this.emodul * this.Iy / (this.sl * this.sl))
        // Kräfte der Stabenden für die Normalkraft N_h und den Verlauf dN
        const kraefte = (N_h: number, dN: TVerlaufN): number[] => {
            const w = this.werte(N_h, dN)
            const last = this.lasten_kombination(ikomb)
            this.vorverformung_addieren(last, N_h, dN)
            const K = rubin_steifigkeit(w, this.sl)
            const F = rubin_lastvektor(w, this.sl, last)
            for (let i = 0; i < 4; i++) {
                for (let k = 0; k < 4; k++) F[i] += K[i][k] * d[IDX[k]]
            }
            const Fs = this.schief_kraefte(ikomb, N_h, dN)
            for (let i = 0; i < 4; i++) F[i] += Fs[i]
            return F
        }
        const differenz = (Fm: number[], Fp: number[], schritt: number): number[] => {
            const dF: number[] = []
            for (let i = 0; i < 4; i++) dF.push((Fp[i] - Fm[i]) / (2.0 * schritt))
            return dF
        }
        const dF = differenz(kraefte(N - h, this.dN), kraefte(N + h, this.dN), h)

        // gesteigerte Längslasten ändern auch den Verlauf ΔN(x)
        const dN_lam = this.verlauf_N(faktoren)
        if (dN_lam) {
            const hl = h / Math.max(Math.abs(dN_lam[0]), Math.abs(dN_lam[1]) * this.sl, Math.abs(dN_lam[2]) * this.sl * this.sl)
            const alt: number[] = this.dN ? this.dN : [0.0, 0.0, 0.0]
            const verlauf = (f: number): TVerlaufN => [alt[0] + f * dN_lam[0], alt[1] + f * dN_lam[1], alt[2] + f * dN_lam[2]]
            const dF_lam: number[] = new Array(this.neqeG).fill(0.0)
            this.biegung_auf_element(differenz(kraefte(N, verlauf(-hl)), kraefte(N, verlauf(hl)), hl), dF_lam)
            dF_lam[2] += dN_lam[0] * this.aL * (this.u[2] + this.phi0_starr[0])
            dF_lam[5] -= dN_lam[0] * this.aR * (this.u[5] + this.phi0_starr[1])
            kopplung.dF_dlam = dF_lam
        }

        kopplung.g.fill(0.0)
        this.biegung_auf_element(dF, kopplung.g)
        kopplung.g[2] += this.aL * (this.u[2] + this.phi0_starr[0])
        kopplung.g[5] += this.aR * (this.u[5] + this.phi0_starr[1])
        return kopplung
    }

    // Wege der elastischen Stabenden in der Kombination ikomb mit den vorgegebenen Knotenverformungen und Versetzungen
    private wege_lokal(ikomb: number): number[] {
        const d = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
        for (let i = 0; i < 6; i++) {
            for (let j = 0; j < this.neqeG; j++) d[i] += this.transU[i][j] * this.u[j]
        }
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== this.ielem || !ist_weglast(eload[ieload].art)) continue
            const f = kombiTabelle[ikomb][eload[ieload].lf - 1]
            for (let i = 0; i < 6; i++) d[i] += f * eload[ieload].dispL0[i]
        }
        return d
    }

    private lasten_kombination(ikomb: number): TRubinLast {
        const last = rubin_leere_last()
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== this.ielem) continue
            const f = kombiTabelle[ikomb][eload[ieload].lf - 1]
            if (f !== 0.0) this.last_addieren(last, ieload, f)
        }
        return last
    }

    //---------------------------------------------------------------------------------------------
    // Lösung im Stab zu den Stabendverformungen des Lastfalls bzw. der Kombination
    sg_kontext(ielem: number, iLastf: number): any {

        const ctx: any = super.sg_kontext(ielem, iLastf)
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0

        let last: TRubinLast
        const d = ctx.edisp.slice()
        if (theorie1) {
            last = rubin_leere_last()
            for (let ieload = 0; ieload < neloads; ieload++) {
                const l = eload[ieload]
                if (l.element !== ielem || l.lf - 1 !== iLastf) continue
                this.last_addieren(last, ieload, 1.0)
                if (ist_weglast(l.art)) for (let i = 0; i < 6; i++) d[i] += l.dispL0[i]
            }
        } else {
            last = this.lasten_kombination(iLastf)
        }

        const N = THIIO_flag === 1 ? this.N_S : 0.0
        const dN = THIIO_flag === 1 ? this.dN_S : null
        this.vorverformung_addieren(last, N, dN)
        if (this.voute) {
            // u(x) = u_a + ∫N/EA + ε_0·x, ε_0 (Temperatur, Spannschloss) folgt aus der Verschiebung am Stabende
            let p: [number, number]
            if (theorie1) p = this.laengslast((lf) => lf === iLastf ? 1.0 : 0.0)
            else p = this.laengslast((lf) => kombiTabelle[iLastf][lf])
            const N_p = this.kraft_laengslast(p[0], p[1])
            const EA = this.emodul * this.faktor_dehn
            const dehnung = (x: number) => this.voute_integral(x, this.sl, (s) => ctx.NL + N_p(s)) / EA
            const eps0 = (d[3] - d[0] - dehnung(this.sl)) / this.sl
            ctx.u_voute = (x: number) => d[0] + dehnung(x) + eps0 * x
        }
        ctx.w0 = this.w0.slice()
        ctx.last = last
        const enden = IDX.map((i) => d[i])
        ctx.c = 0.0
        ctx.schief = null
        ctx.als_last = null
        if (THIIO_flag === 1 && this.schief[iLastf]) {
            ctx.als_last = this.schief_als_last(iLastf, N, dN)
            if (!ctx.als_last) ctx.c = this.schief_faktor(iLastf, N)
            ctx.schief = this.schief[iLastf]
            for (let i = 0; i < 4; i++) enden[i] -= ctx.c * ctx.schief.d[i]
        }
        ctx.lsg = rubin_loesung(this.werte(N, dN), this.sl, enden, last, ctx.als_last)
        return ctx
    }

    //---------------------------------------------------------------------------------------------
    sg_wert(ctx: any, x: number, iteil: number, xPrev: number): any {

        const p = super.sg_wert(ctx, x, iteil, xPrev)           // N, u; die Biegung kommt unten neu

        const w: TRubinWerte = ctx.lsg.werte
        const last: TRubinLast = ctx.last
        // Einzellast an einer Stützstelle: erster Wert davor, zweiter dahinter; am Stabanfang dahinter
        const rechts = iteil === 0 || Math.abs(x - xPrev) < 1.0e-12
        const zh = rubin_zustand(ctx.lsg, x, rechts)            // ohne Schiefstellung
        const z = zh.slice()

        const q = rubin_verlauf(last.q, x)
        let m = rubin_verlauf(last.m, x)
        let dm = rubin_verlauf(last.m.slice(1), x)
        let z0 = [0.0, 0.0, 0.0, 0.0]                           // Schiefstellung an der Stelle x
        let neigung0 = { dw: 0.0, ddw: 0.0 }
        if (ctx.schief) {
            z0 = rubin_zustand(ctx.schief.lsg, x, rechts)
            neigung0 = rubin_neigung(ctx.schief.lsg.werte, x, z0, 0.0, 0.0, 0.0, 0.0)
        }
        if (ctx.als_last) {                                     // wirkt wie das Streckenmoment −N·w0'
            const Nx = rubin_N(w, x)
            m -= Nx * neigung0.dw
            dm -= Nx * neigung0.ddw
            if (w.dN) dm -= (w.dN[0] + w.dN[1] * x) * neigung0.dw
        }
        const neigung = rubin_neigung(w, x, zh, m, dm, q, rubin_kappa(last, x))
        let dw = neigung.dw
        let ddw = neigung.ddw
        const c = ctx.w0
        let wv = c[0] + x * (c[1] + x * (c[2] + x * c[3]))      // Vorverformung w0 und ihre Neigung
        let dwv = c[1] + x * (2.0 * c[2] + x * 3.0 * c[3])
        if (ctx.schief) {                                       // Schiefstellung und ihre Teillösung c·z0
            wv += z0[0]
            dwv += neigung0.dw
            for (let i = 0; i < 4; i++) z[i] += ctx.c * z0[i]
            dw += ctx.c * neigung0.dw
            ddw += ctx.c * neigung0.ddw
        }
        if (ctx.u_voute) {
            const u = ctx.u_voute(x)
            p.uG += u - p.u
            p.u = u
        }
        p.w = z[0]
        p.phi = z[1]
        p.M = z[2]
        p.V = z[3] - w.k1 * dw                                  // T enthält den Anteil der Schubbettung
        p.disp = Math.sqrt(p.u * p.u + p.w * p.w) * 1000.0

        p.press = 0.0
        if (w.k0 !== 0.0 || w.k1 !== 0.0) {
            // Bodenpressung p = k_0·w − k_1·w'' (Ausgabe −p)
            p.press = -w.k0 * z[0] + w.k1 * ddw
        }

        p.wG = p.w + wv
        p.phiG = p.phi + dwv
        p.Nb = p.N
        p.Vb = p.V
        if (THIIO_flag === 1 && (w.N !== 0.0 || w.dN)) {
            p.Nb = p.N + p.V * p.phiG
            p.Vb = p.V - p.N * p.phiG
        }
        return p
    }

    //---------------------------------------------------------------------------------------------
    // Knicklasten (rubin_knicken.ts). α vergrößert alle Normalkräfte, auch den Zug. Sehr großer Zug wird begrenzt, der Stab ist
    // dann ohnehin gerade. Mit Zug und Druck im selben Stab liegt die Grenze höher, der Druck wird sonst zu früh gekappt
    private knick_faktor(alpha: number): number {
        const N = rubin_N_grenzen(this.werte(this.normalkraft, this.dN), this.sl)
        let grenze = 90000.0 * this.emodul * this.Iy / (this.sl * this.sl)
        if (N.min < 0.0) grenze *= 25.0
        if (alpha * N.max > grenze) return grenze / N.max
        return alpha
    }

    private mal_verlauf(f: number): TVerlaufN {
        if (!this.dN) return null
        return [f * this.dN[0], f * this.dN[1], f * this.dN[2]]
    }

    private knick_werte(alpha: number): TRubinWerte {
        const f = this.knick_faktor(alpha)
        return this.werte(f * this.normalkraft, this.mal_verlauf(f))
    }

    knick_fest(alpha: number): number { return rubin_knickt_im_stab(this.knick_werte(alpha), this.sl) }

    knick_schub(alpha: number): boolean { return rubin_schub_versagt(this.knick_werte(alpha), this.sl) }

    // so viele Teile, dass die Druckkraft höchstens die halbe Knicklast eines eingespannten Teils ist
    knick_teile(alpha: number): number {
        const w = this.knick_werte(alpha)
        const D = -rubin_N_grenzen(w, this.sl).min - w.k1
        const EI = rubin_EI_min(w, this.sl)
        let n = rubin_anzahl_teile(w, this.sl)
        while (n < 256) {
            const l = this.sl / n
            if (D * l * l / (4.0 * Math.PI * Math.PI * EI) <= 0.5 * (1.0 - D * w.S)) break
            n *= 2
        }
        return n
    }

    // K(α·N) an den Element-FG, dahinter w und φ der Zwischenpunkte
    knick_matrix(alpha: number, teile: number): number[][] {
        const w = this.knick_werte(alpha)
        const f = this.knick_faktor(alpha)
        const N = this.normalkraft
        const dN = this.dN
        this.dN = this.mal_verlauf(f)
        this.normalkraft = f * N
        const T_ende = this.T_ende
        this.T_ende = [f * T_ende[0], f * T_ende[1]]
        this.ohne_biegung = teile > 1
        this.berechneElementsteifigkeitsmatrix(1)
        this.ohne_biegung = false
        this.normalkraft = N
        this.T_ende = T_ende
        this.dN = dN

        const n = this.neqeG + 2 * (teile - 1)
        const A: number[][] = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (let i = 0; i < this.neqeG; i++) {
            for (let k = 0; k < this.neqeG; k++) A[i][k] = this.estiffG[i][k]
        }
        if (teile === 1) return A

        this.teile_addieren(A, teile, [[IDX[0], IDX[1]], [IDX[2], IDX[3]]], (t) => {
            return rubin_steifigkeit(rubin_ab(w, t * this.sl / teile), this.sl / teile)
        }, w.dN !== null || w.dEI !== null)
        return A
    }

    // Steifigkeiten der Teile auf A addieren (Element-FG, dahinter die Zwischenpunkte). enden: lokale Freiheitsgrade am Anfang und
    // am Ende des Stabes, K_teil(t): Steifigkeit des Teils t, verschieden = false: alle Teile sind gleich
    private teile_addieren(A: number[][], teile: number, enden: number[][], K_teil: (t: number) => number[][], verschieden: boolean) {
        // Wege der Teilungspunkte als Vielfache der Freiheitsgrade: [Nummer, Faktor]
        const m = enden[0].length                              // Freiheitsgrade je Punkt
        const wege: [number, number][][] = []
        for (let i = 0; i < m * (teile + 1); i++) {
            const zeile: [number, number][] = []
            if (i < m || i >= m * teile) {
                const lokal = i < m ? enden[0][i] : enden[1][i - m * teile]
                for (let j = 0; j < this.neqeG; j++) {
                    if (this.transU[lokal][j] !== 0.0) zeile.push([j, this.transU[lokal][j]])
                }
            } else {
                zeile.push([this.neqeG + i - m, 1.0])
            }
            wege.push(zeile)
        }
        let K = K_teil(0)
        for (let t = 0; t < teile; t++) {
            if (verschieden && t > 0) K = K_teil(t)
            for (let i = 0; i < 2 * m; i++) {
                for (let k = 0; k < 2 * m; k++) {
                    if (K[i][k] === 0.0) continue
                    for (const [zi, fi] of wege[m * t + i]) {
                        for (const [zk, fk] of wege[m * t + k]) A[zi][zk] += fi * K[i][k] * fk
                    }
                }
            }
        }
    }

    // Knickfigur aus rubin_knicken.ts übernehmen: v = Element-FG, dahinter w und φ der Zwischenpunkte
    knick_figur(alpha: number, teile: number, v: number[]): TRubinFigur {
        const w = this.knick_werte(alpha)
        const wege: number[] = []
        for (const i of [IDX[0], IDX[1]]) wege.push(this.transU_mal(i, v))
        for (let i = 0; i < 2 * (teile - 1); i++) wege.push(v[this.neqeG + i])
        for (const i of [IDX[2], IDX[3]]) wege.push(this.transU_mal(i, v))

        const l = this.sl / teile
        const lsg: TRubinLoesung = { werte: w, laenge: l, anfang: [], lasten: [] }
        for (let t = 0; t < teile; t++) {
            const teil = rubin_loesung(rubin_ab(w, t * l), l, wege.slice(2 * t, 2 * t + 4), rubin_leere_last())
            lsg.anfang.push(teil.anfang[0])
            lsg.lasten.push(rubin_leere_last())
        }
        const a = lsg.anfang[0]
        const e = rubin_zustand(lsg, this.sl, true)
        return { lsg, d: [wege[0], wege[1], wege[2 * teile], wege[2 * teile + 1]], F: [-a[3], -a[2], e[3], e[2]] }
    }

    private transU_mal(zeile: number, v: number[]): number {
        let summe = 0.0
        for (let j = 0; j < this.neqeG; j++) summe += this.transU[zeile][j] * v[j]
        return summe
    }

    //---------------------------------------------------------------------------------------------
    // Eigenfrequenzen (rechnen.ts, rubin_knicken.ts mit α = ω²)

    // Masse je Länge aus Wichte und Lasten in t/m, Drehträgheit je Länge in tm. Voute: Mittelwert bzw. Wert in Stabmitte
    private massen(): { mue: number, J: number } {
        let J = 0.0
        if (drehmasse) J = this.wichte * this.Iy / 10
        return { mue: this.mue + this.mue_last, J: J }
    }

    // Masse und Drehträgheit je Länge an der Stelle x
    private massen_bei(): (x: number) => { mue: number, J: number } {
        const m = this.massen()
        if (!this.voute) return () => m
        return (x: number) => {
            const qs = this.voute_bei(x)!
            let J = 0.0
            if (drehmasse) J = this.wichte * qs.I / 10
            return { mue: this.wichte * qs.A / 10 + this.mue_last, J: J }
        }
    }

    hat_masse(): boolean { return this.mue + this.mue_last > 0.0 }

    // Normalkraft für K − K_G setzen: N = Mittelwert (Zug positiv), faktoren = Lastfaktoren des Zustands, null = Th. I. O.
    dyn_vorbereiten(N: number, faktoren: number[] | null, T_ende: number[]) {
        this.normalkraft = N
        this.T_ende = T_ende
        this.dN = null
        if (faktoren) this.dN = this.verlauf_N(faktoren)

        // Federgelenke und starre Enden ohne den Stab selbst
        const estm = this.estm
        this.estm = Array.from(Array(6), () => new Array(6).fill(0.0))
        this.ohne_biegung = true
        this.berechneElementsteifigkeitsmatrix(faktoren ? 1 : 0)
        this.ohne_biegung = false
        this.estm = estm
        this.dyn_basis = this.estiffG.map((zeile) => zeile.slice())
        this.eigenformen = []
    }

    private dyn_werte(omega2: number): TRubinWerte {
        const w = this.werte(this.normalkraft, this.dN)
        if (this.voute) {
            const k0 = this.A_x.map((A) => -omega2 * this.wichte * A / 10)      // Beiwerte von −μ(x)·ω²
            w.k0 += k0[0] - omega2 * this.mue_last
            w.dk0 = k0.slice(1)
            if (drehmasse) {
                const r = this.EI_x.map((EI) => omega2 * this.wichte * EI / this.emodul / 10)
                w.r = r[0]
                w.dr = r.slice(1)
            }
            return w
        }
        const m = this.massen()
        w.k0 -= m.mue * omega2
        w.r = m.J * omega2
        return w
    }

    // Voute: Längsschwingung mit EA(x) und μ(x)·ω², sonst null
    private dyn_laengs(omega2: number): TRubinLaengs | null {
        if (!this.voute) return null
        const A = this.A_x
        const E = this.estm[0][0] * this.sl / this.area         // mit dem Faktor für die Dehnsteifigkeit
        const mue = A.map((wert) => omega2 * this.wichte * wert / 10)
        mue[0] += omega2 * this.mue_last
        return { EA: A.map((wert) => E * wert), mue: mue }
    }

    // Längsschwingung: s = ω·√(μ/EA)
    private dyn_s(omega2: number): number { return Math.sqrt(omega2 * this.massen().mue / (this.estm[0][0] * this.sl)) }

    // Eigenfrequenzen unter ω bei festgehaltenen Enden, längs und quer
    dyn_fest(omega2: number): number {
        let laengs = Math.max(0, Math.ceil(this.dyn_s(omega2) * this.sl / Math.PI) - 1)
        const voute = this.dyn_laengs(omega2)
        if (voute) laengs = rubin_laengs_fest(voute, this.sl)
        return laengs + rubin_knickt_im_stab(this.dyn_werte(omega2), this.sl)
    }

    // so viele Teile, dass kein Teil für sich allein schwingen kann, längs höchstens eine viertel Welle
    private dyn_teile(omega2: number): number {
        const w = this.dyn_werte(omega2)
        const voute = this.dyn_laengs(omega2)
        if (voute) {
            let teile = rubin_anzahl_teile(w, this.sl)
            while (teile < 256 && !this.teile_ruhig(w, voute, teile)) teile++
            return teile
        }
        let n = Math.max(rubin_anzahl_teile(w, this.sl), Math.ceil(this.dyn_s(omega2) * this.sl / (0.5 * Math.PI)))
        const D = -rubin_N_grenzen(w, this.sl).min - w.k1
        while (n < 256) {
            const l2 = (this.sl / n) ** 2 / (Math.PI * Math.PI)
            const last = D - Math.min(w.k0, 0.0) * l2
            if (Math.max(last, 0.0) * (l2 / (4.0 * w.EI) + w.S) + w.r * l2 / w.EI <= 0.5) break
            n++
        }
        return n
    }

    // Voute: Bedingung wie in dyn_teile, aber mit den Werten jedes Teils
    private teile_ruhig(w: TRubinWerte, laengs: TRubinLaengs, teile: number): boolean {
        const l = this.sl / teile
        const l2 = l * l / (Math.PI * Math.PI)
        for (let t = 0; t < teile; t++) {
            if (!rubin_laengs_ruhig(laengs, t * l, l)) return false
            const wt = rubin_ab(w, t * l)
            const { k0_min, r_max } = rubin_traegheit_grenzen(wt, l)
            const EI = rubin_EI_min(wt, l)
            const last = -rubin_N_grenzen(wt, l).min - wt.k1 - Math.min(k0_min, 0.0) * l2
            if (Math.max(last, 0.0) * l2 / (4.0 * EI) + r_max * l2 / EI > 0.5) return false
        }
        return true
    }

    // K(ω²) an den Element-FG, dahinter u, w und φ der Zwischenpunkte
    private dyn_matrix(omega2: number, teile: number): number[][] {
        const n = this.neqeG + 3 * (teile - 1)
        const A: number[][] = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (let i = 0; i < this.neqeG; i++) {
            for (let k = 0; k < this.neqeG; k++) A[i][k] = this.dyn_basis[i][k]
        }

        const l = this.sl / teile
        const w = this.dyn_werte(omega2)
        const s = this.dyn_s(omega2)
        let k_aa = this.estm[0][0] * teile                      // längs: EA·s/sin(s·l)·[cos(s·l), −1; −1, cos(s·l)]
        let k_ae = -k_aa
        if (s * l > 1.0e-6) {
            let sinus = Math.sin(s * l)
            if (Math.abs(sinus) < 1.0e-14) sinus = 1.0e-14
            const f = this.estm[0][0] * this.sl * s / sinus
            k_aa = f * Math.cos(s * l)
            k_ae = -f
        }
        const voute = this.dyn_laengs(omega2)
        this.teile_addieren(A, teile, [[0, 1, 2], [3, 4, 5]], (t) => {
            const K: number[][] = Array.from(Array(6), () => new Array(6).fill(0.0))
            const KB = rubin_steifigkeit(rubin_ab(w, t * l), l)
            for (let i = 0; i < 4; i++) {
                for (let k = 0; k < 4; k++) K[IDX[i]][IDX[k]] = KB[i][k]
            }
            K[0][0] = K[3][3] = k_aa
            K[0][3] = K[3][0] = k_ae
            if (voute) {
                const k = rubin_laengs_steifigkeit(voute, t * l, l)
                K[0][0] = k[0]
                K[0][3] = K[3][0] = k[1]
                K[3][3] = k[2]
            }
            return K
        }, w.dN !== null || voute !== null)
        return A
    }

    // der Stab, wie ihn rubin_knicken.ts für die Eigenfrequenzen braucht
    dyn_stab(): TKnickStab {
        return {
            lm: this.lm,
            neqeG: this.neqeG,
            innere_fg: 3,
            knick_fest: (omega2: number) => this.dyn_fest(omega2),
            knick_schub: () => false,
            knick_teile: (omega2: number) => this.dyn_teile(omega2),
            knick_matrix: (omega2: number, teile: number) => this.dyn_matrix(omega2, teile),
        }
    }

    // Eigenform aus rubin_knicken.ts: v = Element-FG, dahinter u, w und φ der Zwischenpunkte
    dyn_eigenform(omega2: number, teile: number, v: number[]): TRubinEigenform {
        const w = this.dyn_werte(omega2)
        const wege: number[] = []
        for (let i = 0; i < 3; i++) wege.push(this.transU_mal(i, v))
        for (let i = 0; i < 3 * (teile - 1); i++) wege.push(v[this.neqeG + i])
        for (let i = 3; i < 6; i++) wege.push(this.transU_mal(i, v))

        const l = this.sl / teile
        const lsg: TRubinLoesung = { werte: w, laenge: l, anfang: [], lasten: [] }
        const u: number[] = [wege[0]]
        const laengs = this.dyn_laengs(omega2)
        const Na: number[] = []
        for (let t = 0; t < teile; t++) {
            const d = [wege[3 * t + 1], wege[3 * t + 2], wege[3 * t + 4], wege[3 * t + 5]]
            const teil = rubin_loesung(rubin_ab(w, t * l), l, d, rubin_leere_last())
            lsg.anfang.push(teil.anfang[0])
            lsg.lasten.push(rubin_leere_last())
            u.push(wege[3 * t + 3])
            if (laengs) Na.push(rubin_laengs_anfangskraft(laengs, t * l, l, u[t], u[t + 1]))
        }
        return { lsg, u, s: this.dyn_s(omega2), laengs, Na }
    }

    // Eigenform an der Stelle x: [u, w, φ] lokal
    private dyn_weg(form: TRubinEigenform, x: number): [number, number, number] {
        const l = form.lsg.laenge
        let t = Math.floor(x / l)
        if (t > form.u.length - 2) t = form.u.length - 2
        if (t < 0) t = 0
        const xt = x - t * l
        const ua = form.u[t], ue = form.u[t + 1]
        let u = ua + (ue - ua) * xt / l
        if (form.laengs) u = rubin_laengs_zustand(form.laengs, t * l, xt, [ua, form.Na[t]]).u
        else if (form.s * l > 1.0e-6) u = (ua * Math.sin(form.s * (l - xt)) + ue * Math.sin(form.s * xt)) / Math.sin(form.s * l)
        const z = rubin_zustand(form.lsg, x, true)
        return [u, z[0], -z[1]]
    }

    // ∫ f(x) dx über den Stab, je Teil der Eigenform vier Abschnitte mit sechs Gauß-Punkten
    private dyn_integral(form: TRubinEigenform, f: (x: number) => number): number {
        const abschnitte = 4 * (form.u.length - 1)
        const h = this.sl / abschnitte
        let summe = 0.0
        for (let i = 0; i < abschnitte; i++) {
            for (let g = 0; g < GAUSS_X.length; g++) summe += 0.5 * h * GAUSS_W[g] * f((i + 0.5 + 0.5 * GAUSS_X[g]) * h)
        }
        return summe
    }

    // ∫ (μ·u1·u2 + μ·w1·w2 + J·φ1·φ2) dx, für form1 = form2 der Anteil an der generalisierten Masse
    dyn_masse(form1: TRubinEigenform, form2: TRubinEigenform): number {
        const massen = this.massen_bei()
        return this.dyn_integral(form1, (x) => {
            const m = massen(x)
            const a = this.dyn_weg(form1, x)
            let b = a
            if (form2 !== form1) b = this.dyn_weg(form2, x)
            return m.mue * (a[0] * b[0] + a[1] * b[1]) + m.J * a[2] * b[2]
        })
    }

    // ∫ μ·(Eigenform in der globalen Richtung (rx, rz)) dx, Anteil am Beteiligungsfaktor
    dyn_anteil(form: TRubinEigenform, rx: number, rz: number): number {
        const ru = this.cosinus * rx + this.sinus * rz
        const rw = -this.sinus * rx + this.cosinus * rz
        const massen = this.massen_bei()
        return this.dyn_integral(form, (x) => {
            const d = this.dyn_weg(form, x)
            return massen(x).mue * (d[0] * ru + d[1] * rw)
        })
    }

    // betragsgrößte globale Verschiebung (x oder z) im Stab, mit Vorzeichen
    dyn_groesste(form: TRubinEigenform): number {
        const wert = (x: number): number => {
            const [u, w] = this.dyn_weg(form, x)
            const ux = this.cosinus * u - this.sinus * w
            const uz = this.sinus * u + this.cosinus * w
            if (Math.abs(ux) > Math.abs(uz)) return ux
            return uz
        }
        const n = 20 * (form.u.length - 1)
        const h = this.sl / n
        let i_max = 0
        for (let i = 1; i <= n; i++) {
            if (Math.abs(wert(i * h)) > Math.abs(wert(i_max * h)) * (1.0 + 1.0e-9)) i_max = i
        }
        // Scheitel zwischen den Nachbarstellen eingrenzen
        let a = Math.max(0.0, (i_max - 1) * h)
        let b = Math.min(this.sl, (i_max + 1) * h)
        for (let k = 0; k < 30; k++) {
            const x1 = a + (b - a) / 3.0
            const x2 = b - (b - a) / 3.0
            if (Math.abs(wert(x1)) < Math.abs(wert(x2))) a = x1
            else b = x2
        }
        const innen = wert(0.5 * (a + b))
        const stelle = wert(i_max * h)
        if (Math.abs(innen) > Math.abs(stelle)) return innen
        return stelle
    }

    dyn_skalieren(ieigv: number, faktor: number) {
        const form = this.eigenformen[ieigv]
        if (!form) return
        for (let i = 0; i < form.u.length; i++) form.u[i] *= faktor
        for (let i = 0; i < form.Na.length; i++) form.Na[i] *= faktor
        for (const z of form.lsg.anfang) {
            for (let i = 0; i < 4; i++) z[i] *= faktor
        }
    }

    // Grafik: hinter den 6 lokalen Endwerten steht nur die Nummer der Eigenform (für uw_lokal)
    get_edispL_dyn_eigenform(edispL: number[], ieigv: number, form?: number[]) {
        super.get_edispL_dyn_eigenform(edispL, ieigv, form)
        if (this.eigenformen[ieigv] && (!form || form === eigenform_dyn[ieigv])) edispL.push(ieigv)
    }

    // Intervalle zum Zeichnen der Eigenform, genug auch für mehrere Wellen im Stab
    teilungen_eigenform(ieigv: number): number {
        const form = this.eigenformen[ieigv]
        if (!form) return nelTeilungen
        return Math.max(nelTeilungen, 12 * (form.u.length - 1))
    }

    // größter Betrag von w im Stab in der ersten Knickfigur, seine Stelle und der Wert dort
    form0_groesstes_w(): { w: number, x: number } {
        const erg = { w: 0.0, x: 0.0 }
        if (!this.form0) return erg
        for (let i = 0; i <= 40; i++) {
            const x = i * this.sl / 40
            const w = rubin_zustand(this.form0.lsg, x, true)[0]
            if (Math.abs(w) > Math.abs(erg.w)) {
                erg.w = w
                erg.x = x
            }
        }
        return erg
    }

    // Schiefstellung der Kombination ikomb (ab 0) = faktor · erste Knickfigur, faktor 0: keine
    schiefstellung_setzen(ikomb: number, faktor: number) {
        this.schief[ikomb] = null
        if (!this.form0 || faktor === 0.0) return
        const mal = (z: number[]) => z.map((wert) => wert * faktor)
        const f = this.form0
        this.schief[ikomb] = { lsg: { ...f.lsg, anfang: f.lsg.anfang.map(mal) }, d: mal(f.d), F: mal(f.F) }
    }

    //---------------------------------------------------------------------------------------------
    // Grafik: hinter den 6 lokalen Endwerten stehen N(0), N', N'', die Länge eines Teils und die Zustände am Anfang jedes Teils (für uw_lokal)
    private figur_anhaengen(edispL: number[], figur: TRubinFigur | null | undefined) {
        edispL.length = 6
        if (!figur) return
        const w = figur.lsg.werte
        if (w.dN) edispL.push(w.N, w.dN[0], w.dN[1], figur.lsg.laenge)
        else edispL.push(w.N, 0.0, 0.0, figur.lsg.laenge)
        for (const z of figur.lsg.anfang) edispL.push(...z)
    }

    get_edispL_eigenform(edispL: number[], iKomb: number, ieigv: number) {
        super.get_edispL_eigenform(edispL, iKomb, ieigv)
        this.figur_anhaengen(edispL, this.knickfiguren[iKomb - 1]?.[ieigv - 1])
    }

    get_edispL_schiefstellung(edispL: number[], iKomb: number) {
        super.get_edispL_schiefstellung(edispL, iKomb)
        this.figur_anhaengen(edispL, this.schief[iKomb])
    }

    uw_lokal(d: number[], x: number): [number, number] | null {
        if (d.length === 7) {                                   // Eigenform der Schwingung
            const weg = this.dyn_weg(this.eigenformen[d[6]], x)
            return [weg[0], weg[1]]
        }
        if (d.length < 14) return null
        const w = this.werte(d[6], null)
        if (d[7] !== 0.0 || d[8] !== 0.0) w.dN = [d[7], d[8]]
        const lsg: TRubinLoesung = { werte: w, laenge: d[9], anfang: [], lasten: [] }
        for (let i = 10; i < d.length; i += 4) {
            lsg.anfang.push(d.slice(i, i + 4))
            lsg.lasten.push(rubin_leere_last())
        }
        const u = d[0] + (d[3] - d[0]) * x / this.sl
        return [u, rubin_zustand(lsg, x, true)[0]]
    }

    max_uw_innen(d: number[], n = 40): number {
        let m = 0.0
        if (d.length === 7) n = Math.max(n, this.teilungen_eigenform(d[6]))
        for (let i = 0; i <= n; i++) {
            const uw = this.uw_lokal(d, i * this.sl / n)
            if (uw) m = Math.max(m, Math.hypot(uw[0], uw[1]))
        }
        return m
    }
}
