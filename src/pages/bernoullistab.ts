// Bernoulli-Stab mit Ansätzen vom Grad p (Entwurf doku/entwurf/bernoullistab_entwurf.md): Stabtypen 4–7. Der Querschnitt
// kommt über die Methoden steifigkeit_bei, masse_bei, stuetzstellen und lastvektor_aus_zwang: hier der normale Querschnitt
// (linear elastisch, über die Stablänge konstant, Bezugsachse = Schwerachse, Dehnfaktor wie beim Timoshenko-Stab), mit
// Schichtquerschnitt in der Unterklasse CSchichtStab (schichtenstab.ts).
//
// Ansatz: u vom Grad p+1, w vom Grad p+2, Dehnung ε0 = u' und Krümmung κ = -w'' vom Grad p.
// Die inneren Freiheitsgrade (Blasen) sind eigene Gleichungen im Gesamtsystem hinter den Gelenkfreiheitsgraden, ohne
// Transformation (an ihnen hängt nichts). Die 6 Endfreiheitsgrade laufen wie beim Timoshenko-Stab über transU (Gelenke,
// Federgelenke, starre Enden). Lastverteilung, Kombinationen und Ausgabe kommen vom Timoshenko-Stab. N, V, M entlang des
// Stabes folgen dort aus dem Gleichgewicht mit den Stabendgrößen, die Verformungen u, w, φ werden hier aus den
// Ansatzfunktionen mit den inneren Freiheitsgraden bestimmt.
//
// Steifigkeit k = ∫ Bᵀ D B dx mit D = [[EA, ES], [ES, EI]] bezogen auf die Bezugsachse, numerisch integriert.
//
// Th. II. O. Art A (linearisiert): geometrische Matrix G = ∫ w_a' w_b' dx über alle Ansatzfunktionen (auch die inneren),
// Steifigkeit K0 + N G mit der konstanten Druckkraft N des Teilelements (Zug versteift nicht, wie beim Timoshenko-Stab);
// K_σ = −N G über alle Freiheitsgrade, das Knickeigenwertproblem bleibt damit linear.
//
// Dynamik: konsistente Massenmatrix (g = 10 m/s²) über alle Ansatzfunktionen: ρA N_a N_b für u-u und w-w; mit Drehträgheit aus
// u(z) = u0 − z w' dazu ρI w_a' w_b' und −ρS (u_a w_b' + w_a' u_b), S und I bezogen auf die Bezugsachse.

import { massen_konzentriert } from './element';
import { CTimoshenko_beam } from './timoshenko_beam';
import { kombiTabelle, stabvorverformung_komb } from './rechnen_system';
import { drehmasse } from './rechnen_optionen';
import { THIIO_flag, matprop_flag, P_delta } from './rechnen_optionen';
import { eload, neloads, stabvorverformung, nstabvorverfomungen } from './rechnen_zustand';
import { TAnsatz, ansatzfunktionen, integrationspunkte, p_wert } from './schicht_rechnen';

export const GAUSS_LAST = integrationspunkte(0, 8);   // Lasten: Polynome bis Grad 15 exakt

export class CBernoulliStab extends CTimoshenko_beam {

    grad = 1                           // Grad p von ε0 und κ (Stabtypen 4–7: p = 1 … 4)
    ansatz: TAnsatz[] = []
    nfg = 6                            // Freiheitsgrade des Elements: 6 Endfreiheitsgrade, dann die inneren
    io = 6                             // Index des ersten inneren Freiheitsgrades in lm, estiffG, el_r (hinter den Gelenken)
    K0: number[][] = []                // Steifigkeit (n × n, Endfreiheitsgrade lokal, dann innen)
    G: number[][] = []                 // geometrische Matrix für N = 1 (Th. II. O.)
    KB: number[][] | null = null       // Bettung k_0 ∫ w_a w_b dx + Schubbettung k_1 ∫ w_a' w_b' dx (n × n), steckt in K0
    K: number[][] = []                 // K0 + N G der laufenden Iteration
    N_K = 0.0                          // Normalkraft von K
    M: number[][] = []                 // konsistente Massenmatrix (n × n), nur bei Dynamik

    //---------------------------------------------------------------------------------------------
    // Querschnitt an der Stelle ξ des Teilelements, bezogen auf die Bezugsachse
    protected steifigkeit_bei(_xi: number): { EA: number; ES: number; EI: number } {
        return { EA: this.emodul * this.area * this.faktor_dehn, ES: 0.0, EI: this.emodul * this.Iy }
    }

    protected masse_bei(_xi: number): { A: number; S: number; I: number } {
        return { A: this.area, S: 0.0, I: this.Iy }
    }

    // Stützstellen der Integration von K entlang des Stabes (Integrand vom Grad 2p, Gauss mit p + 1 Punkten exakt)
    protected stuetzstellen(): { xi: number[]; w: number[] } {
        return integrationspunkte(0, this.grad + 1)
    }

    // Lastvektor (n) aus Temperatur (art 5), zentrischer Vorspannung (9) und Spannschloss (10) der Elementlast ieload:
    // ∫ (B_ε N + B_κ M) dx mit den über das Element konstanten Schnittgrößen N, M, Werte wie beim Timoshenko-Stab
    protected lastvektor_aus_zwang(ieload: number): number[] {
        const l = eload[ieload]
        const L = this.sl
        const D = this.steifigkeit_bei(0.0)
        let N = 0.0, M = 0.0
        if (l.art === 5) {
            const kappa_dT = this.alphaT * (l.Tu - l.To) / this.h
            const eps_Ts = this.alphaT * ((l.Tu - l.To) * this.zso / this.h + l.To)
            N = D.EA * eps_Ts
            M = D.EI * kappa_dT
        }
        else if (l.art === 9) N = -this.area * l.sigmaV * this.faktor_dehn
        else if (l.art === 10) N = -D.EA * l.delta_s / L

        const f = new Array(this.nfg).fill(0.0)
        const ip = this.stuetzstellen()
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            for (let a = 0; a < this.nfg; a++) {
                const fn = this.ansatz[a]
                if (fn.u) f[a] += wg * N * p_wert(fn.d1, xi) / L
                else f[a] -= wg * M * p_wert(fn.d2, xi) / (L * L)
            }
        }
        return f
    }

    // Th. II. O. Art B (von Kármán): nur beim Schichtenstab mit nichtlinearem Material
    karman(): boolean { return false }

    anzahl_innere_fg(): number { return 2 * this.grad - 1 }     // p für u, p − 1 für w

    ich_bin(_ielem: number) { }

    //---------------------------------------------------------------------------------------------
    initialisiereElementdaten(ielem: number) {
        super.initialisiereElementdaten(ielem)
        if (!this.isActive) return
        this.io = this.neqeG - this.anzahl_innere_fg()
    }

    //---------------------------------------------------------------------------------------------
    // konsistente Massenmatrix über alle Freiheitsgrade (Gauss mit 8 Punkten: Polynome bis Grad 15 exakt)
    berechneLokaleElementmassenmatrix() {
        const n = this.nfg, L = this.sl, rho = this.wichte / 10                    // t/m³
        const mue_last = this.mue_last                                              // t/m aus Lasten (Stufe 7)
        const M = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (let g = 0; g < GAUSS_LAST.xi.length; g++) {
            const xi = GAUSS_LAST.xi[g], wg = GAUSS_LAST.w[g] * L
            const q = this.masse_bei(xi)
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
            const q = this.masse_bei(xi)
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
    berechneLokaleElementsteifigkeitmatrix() {

        const L = this.sl
        this.psi = 1.0
        this.eta = 0.0
        this.gmodul = 0.0
        this.ansatz = ansatzfunktionen(this.grad, L)
        const n = this.ansatz.length
        this.nfg = n
        const K = Array.from(Array(n), () => new Array(n).fill(0.0))

        const ip = this.stuetzstellen()
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            const D = this.steifigkeit_bei(xi)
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
    protected auf_element(A: number[][], faktor: number, ziel: number[][]) {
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
    protected vektor_auf_element(r: number[], ziel: number[]) {
        for (let j = 0; j < this.io; j++) {
            let s = 0.0
            for (let k = 0; k < 6; k++) s += this.transU[k][j] * r[k]
            ziel[j] = s
        }
        for (let i = 0; i < this.nfg - 6; i++) ziel[this.io + i] = r[6 + i]
    }

    //---------------------------------------------------------------------------------------------
    // lokale Freiheitsgrade (6 Enden über transU, dann innen) aus den Elementfreiheitsgraden (this.u)
    protected lokal(uel: number[] = this.u): number[] {
        const d = new Array(this.nfg).fill(0.0)
        for (let i = 0; i < 6; i++) {
            let s = 0.0
            for (let j = 0; j < this.io; j++) s += this.transU[i][j] * uel[j]
            d[i] = s
        }
        for (let i = 0; i < this.nfg - 6; i++) d[6 + i] = uel[this.io + i]
        return d
    }

    //---------------------------------------------------------------------------------------------
    // Steifigkeit K im laufenden Zustand: Th. I. O. K0, Th. II. O. K0 + N G
    protected lokale_steifigkeit(theorie: number, _ohne_kg: boolean) {
        const N = theorie === 0 ? 0.0 : this.normalkraft
        if (N !== this.N_K) {
            this.K = N === 0.0 ? this.K0 : this.K0.map((r, a) => r.map((v, b) => v + N * this.G[a][b]))
            this.N_K = N
        }
    }

    // Steifigkeit auf den Elementfreiheitsgraden; Federgelenke wie beim Timoshenko-Stab (b hat innen keine Einträge)
    // ohne_kg (Knickeigenwerte bei Art B): ohne die Spannungssteifigkeit, die steht in K_σ
    berechneElementsteifigkeitsmatrix(theorie: number, ohne_kg = false) {
        this.lokale_steifigkeit(theorie, ohne_kg)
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

    // K_σ für α_cr: −N G über alle Freiheitsgrade
    berechneElementsteifigkeitsmatrix_Ksig() {
        this.auf_element(this.G, -this.normalkraft, this.estiff_sig)
        this.starre_enden_ksig()
    }

    //---------------------------------------------------------------------------------------------
    // voller Lastvektor f (n) -> re = −f (Vorzeichen wie Timoshenko-Stab: K u + re = F), lokal am Stabende (6) und auf
    // den Elementfreiheitsgraden (el_r, innen direkt)
    protected lastvektor_setzen(ieload: number, f: number[]) {
        const r = f.map((v) => -v)
        for (let a = 0; a < 6; a++) eload[ieload].re[a] = r[a]
        this.vektor_auf_element(r, eload[ieload].el_r)
        eload[ieload].C1 = eload[ieload].C2 = 0.0
        eload[ieload].CwP = eload[ieload].CphiP = eload[ieload].CwM = eload[ieload].CphiM = 0.0
    }

    // lokale Streckenlast (px längs, pz quer) am Anfang und Ende des Teilelements, wie im Timoshenko-Stab
    protected streckenlast_lokal(ieload: number): [number, number, number, number] | null {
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
            const fz = this.lastvektor_aus_zwang(ieload)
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
    protected freiheitsgrade(ctx: any): number[] {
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
    // Th. II. O.: lokale Endwerte d0 der Vorverformung aus Schiefstellung (Knotenverformungen u, Eigenform skaliert) und
    // Stabvorverformung (die Parabel liegt im Raum der Hermite-Funktionen)
    protected vorverformung_endwerte(u: number[], ikomb: number): number[] {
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
        return d0
    }

    // Th. II. O.: Ersatzlasten aus Schiefstellung und Stabvorverformung r = N G d0, innen direkt
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {
        const d0 = this.vorverformung_endwerte(u, ikomb)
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
