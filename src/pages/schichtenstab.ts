// Schichtenstab (Stufe 2 des Entwurfs doku/entwurf/schichtenstab_entwurf.md): Bernoulli-Stab mit Querschnitt aus
// Schichten und Bewehrungslagen, lineares Material, Theorie I. Ordnung und Th. II. O. Art A (Stufe 3a).
//
// Ansatz „Schichtenstab p“: u vom Grad p+1, w vom Grad p+2, Dehnung ε0 = u' und Krümmung κ = -w'' vom Grad p.
// Die inneren Freiheitsgrade (Blasen) werden statisch kondensiert; das Element hat nach außen die 6 Freiheitsgrade
// des Timoshenko-Stabes. Gelenke, Federgelenke, starre Enden, Lastverteilung, Kombinationen und Ausgabe kommen vom
// Timoshenko-Stab (Unterklasse). N, V, M entlang des Stabes folgen dort aus dem Gleichgewicht mit den Stabendgrößen,
// die Verformungen u, w, φ werden hier aus den Ansatzfunktionen mit den zurückgerechneten Blasen bestimmt.
//
// Steifigkeit k = ∫ Bᵀ D B dx mit D = [[EA, ES], [ES, EI]] bezogen auf die Bezugsachse, numerisch integriert
// (Gauss/Lobatto, je Stab einstellbar); D aus Fasern (Beton in Teilschichten mit Simpson, Bewehrung
// als Punktfläche) über die Materialschnittstelle (schicht_rechnen.ts: integriere).
//
// Th. II. O. Art A (linearisiert, Stufe 3a): geometrische Matrix G = ∫ w_a' w_b' dx über alle Ansatzfunktionen
// (auch die inneren), Steifigkeit K0 + N G mit der konstanten Druckkraft N des Teilelements (Zug versteift nicht, wie
// beim Timoshenko-Stab). Die inneren Freiheitsgrade werden mit K0 + N G kondensiert, also abhängig von N; das gilt
// auch für die Elementlasten und die Verformungen im Stab. Für α_cr ist K_σ die Sekante (K(αN) − K(0))/(αN); α wird
// in eigenwertberechnung (rechnen.ts) iteriert, bis der erste Eigenwert zu seiner Sekante passt.

import { CTimoshenko_beam } from './timoshenko_beam';
import {
    eload, neloads, THIIO_flag, matprop_flag, nlastfaelle, kombiTabelle, P_delta, stabvorverformung, nstabvorverfomungen,
    stabvorverformung_komb,
} from './rechnen';
import {
    alpha_beton, TAnsatz, TSchichtElement, ansatzfunktionen, brutto_flaeche, integrationspunkte, inverse,
    p_wert, schichtspannungen, querschnitt_steifigkeit, temperatur_schnittgroessen, zeilen_bei, zref_bei, type TSchichtSpannungen,
    hauptspannungen, type THauptspannung, material_linear, type TSchichtMaterial,
} from './schicht_rechnen';
import { material_nichtlinear } from './schicht_material';

// Anzeige der Spannungen im Schichtenstab: gerissen = Nachlauf mit den nichtlinearen Kennlinien (Stufe 4, Beton mit
// Riss und Druckparabel, Stahl bilinear) für die Schnittgrößen der linearen Rechnung (Bedienfeld „Zustand II“)
export const schicht_optionen = { gerissen: false }

const GAUSS_LAST = integrationspunkte(0, 8);   // Lasten: Polynome bis Grad 15 exakt

// kondensierte Steifigkeit des Elements für die Normalkraft N (Th. II. O.: K0 + N G)
interface TKond { N: number; K6: number[][]; Kii_inv: number[][]; Kib: number[][] }

export class CSchichtStab extends CTimoshenko_beam {

    sd!: TSchichtElement
    ansatz: TAnsatz[] = []
    nfg = 6                            // Freiheitsgrade des Elements vor der Kondensation
    K0: number[][] = []                // volle Steifigkeit (Rand und innen, n × n)
    G: number[][] = []                 // volle geometrische Matrix für N = 1 (Th. II. O.)
    kond0!: TKond                      // kondensiert für N = 0 (Th. I. O.)
    akt!: TKond                        // kondensiert für die Normalkraft der laufenden Iteration
    ksig0: number[][] = []             // K_σ bei N = 0: Tᵀ G T mit den statischen Moden T von K0
    fi_vor: number[] = []              // innerer Lastvektor aus Schiefstellung und Stabvorverformung (Th. II. O.)
    alpha_ksig = 1.0                   // K_σ als Sekante bei α N (Eigenwertiteration in rechnen.ts)
    f_innen = new Map<number, number[]>()   // innerer Lastvektor je Elementlast (für die Verformungen im Stab)
    ideell = { EA: 0, ES: 0, EI: 0, zs: 0, h: 0 }   // in der Elementmitte, für Ausgabe und Anzeige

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
        return schichtspannungen(this.sd, this.sd.xa + Math.min(Math.max(x, 0), this.sl), N, M, To, Tu, this.material())
    }

    // Materialgesetz der Spannungsanzeige (linear oder gerissen, schicht_optionen)
    private mat_lin: TSchichtMaterial | null = null
    private mat_nl: TSchichtMaterial | null = null
    material(): TSchichtMaterial {
        if (schicht_optionen.gerissen) return this.mat_nl ??= material_nichtlinear(this.sd)
        return this.mat_lin ??= material_linear(this.sd)
    }

    // Hauptspannungen im Beton an der Stelle x [m] im elastischen Teil auf den Höhen zs [m ab Bezugsachse] aus N, M,
    // dN/dx und V = dM/dx (Grafik, Ausgabe)
    hauptspannungen_bei(x: number, N: number, M: number, dN: number, V: number, zs: number[], lf: number): THauptspannung[] {
        const [To, Tu] = this.temperatur(lf)
        return hauptspannungen(this.sd, this.sd.xa + Math.min(Math.max(x, 0), this.sl), N, M, dN, V, zs, To, Tu, this.material())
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
            // Th. I. O.: Lastfälle, dann Kombinationen; Th. II. O.: nur Kombinationen
            const f = !(THIIO_flag === 0 && matprop_flag === 0) ? (kombiTabelle[lf]?.[l.lf - 1] ?? 0)
                : lf < nlastfaelle ? (l.lf - 1 === lf ? 1 : 0) : (kombiTabelle[lf - nlastfaelle]?.[l.lf - 1] ?? 0)
            To += f * l.To; Tu += f * l.Tu
        }
        return [To, Tu]
    }

    //---------------------------------------------------------------------------------------------
    initialisiereElementdaten(ielem: number) {
        super.initialisiereElementdaten(ielem)
        if (!this.isActive) return
        // Eigengewicht aus der Bruttofläche am Anfang und Ende des Teilelements (Voute: trapezförmig)
        eload[ielem].pL = brutto_flaeche(this.sd, this.sd.xa) * this.wichte
        eload[ielem].pR = brutto_flaeche(this.sd, this.sd.xe) * this.wichte
        this.stabgewicht = (eload[ielem].pL + eload[ielem].pR) / 2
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

        this.K0 = K

        // geometrische Matrix G = ∫ w_a' w_b' dx (Integrand vom Grad 2p + 2, Gauss mit 8 Punkten exakt);
        // P-Δ: nur die Sehnendrehung (w an den Enden), die inneren Freiheitsgrade bleiben unberührt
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

        // statische Kondensation der inneren Freiheitsgrade (Th. I. O.)
        const ni = n - 6
        const k0 = this.kondensiere(0.0) ?? {
            N: 0.0, K6: K.slice(0, 6).map((r) => r.slice(0, 6)),
            Kii_inv: Array.from(Array(ni), () => new Array(ni).fill(0.0)), Kib: Array.from(Array(ni), (_, i) => K[6 + i].slice(0, 6)),
        }
        this.kond0 = this.akt = k0
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) this.estm[a][b] = k0.K6[a][b]

        // K_σ bei N = 0 (Ableitung der kondensierten Matrix nach N): Tᵀ G T, T = [I; −Kii⁻¹ Kib]
        const T = Array.from(Array(n), () => new Array(6).fill(0.0))
        for (let a = 0; a < 6; a++) T[a][a] = 1.0
        for (let i = 0; i < ni; i++) for (let b = 0; b < 6; b++) {
            let s = 0.0
            for (let j = 0; j < ni; j++) s -= k0.Kii_inv[i][j] * k0.Kib[j][b]
            T[6 + i][b] = s
        }
        this.ksig0 = Array.from(Array(6), () => new Array(6).fill(0.0))
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
            let s = 0.0
            for (let r = 0; r < n; r++) {
                if (T[r][a] === 0) continue
                for (let c = 0; c < n; c++) s += T[r][a] * G[r][c] * T[c][b]
            }
            this.ksig0[a][b] = s
        }
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) this.ksig[i][j] = this.ksig0[i][j]
        this.fi_vor = new Array(ni).fill(0.0)
        this.alpha_ksig = 1.0
    }

    //---------------------------------------------------------------------------------------------
    // statische Kondensation von K0 + N G; null, wenn der innere Teil singulär ist (N an der Knicklast der Blasen)
    private kondensiere(N: number): TKond | null {
        const n = this.nfg, ni = n - 6
        const K = (a: number, b: number) => this.K0[a][b] + N * this.G[a][b]
        const Kib = Array.from(Array(ni), (_, i) => Array.from(Array(6), (_, b) => K(6 + i, b)))
        let Kii_inv: number[][] = []
        if (ni > 0) {
            const inv = inverse(Array.from(Array(ni), (_, i) => Array.from(Array(ni), (_, j) => K(6 + i, 6 + j))))
            if (!inv) return null
            Kii_inv = inv
        }
        const K6 = Array.from(Array(6), () => new Array(6).fill(0.0))
        for (let a = 0; a < 6; a++) {
            for (let b = 0; b < 6; b++) {
                let s = K(a, b)
                for (let i = 0; i < ni; i++) {
                    const kai = K(a, 6 + i)
                    if (kai === 0) continue
                    for (let j = 0; j < ni; j++) s -= kai * Kii_inv[i][j] * Kib[j][b]
                }
                K6[a][b] = s
            }
        }
        return { N, K6, Kii_inv, Kib }
    }

    // Kondensation für die Normalkraft N einstellen; ändert sie sich, die Elementlasten neu kondensieren
    private setze_kondensation(N: number) {
        if (this.akt.N === N) return
        this.akt = N === 0.0 ? this.kond0 : (this.kondensiere(N) ?? this.kond0)
        for (let ie = 0; ie < neloads; ie++) {
            if (eload[ie].element === this.ielem && eload[ie].art !== 8) this.berechneElementlasten(ie)
        }
    }

    //---------------------------------------------------------------------------------------------
    // Th. II. O.: K0 + N G kondensiert statt estm + N ksig (der Timoshenko-Stab transformiert und addiert die Federgelenke)
    berechneElementsteifigkeitsmatrix(theorie: number) {
        this.setze_kondensation(theorie === 0 ? 0.0 : this.normalkraft)
        const estm = this.estm
        this.estm = this.akt.K6
        super.berechneElementsteifigkeitsmatrix(0)
        this.estm = estm
    }

    // K_σ für α_cr: Sekante der kondensierten Matrix zwischen 0 und α N
    berechneElementsteifigkeitsmatrix_Ksig() {
        const Na = this.alpha_ksig * this.normalkraft
        const k = Na < 0.0 && !P_delta ? this.kondensiere(Na) : null
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
            this.ksig[a][b] = k ? (k.K6[a][b] - this.kond0.K6[a][b]) / Na : this.ksig0[a][b]
        }
        super.berechneElementsteifigkeitsmatrix_Ksig()
    }

    reset_element(): void {
        super.reset_element()
        this.fi_vor.fill(0.0)
        this.alpha_ksig = 1.0
    }

    //---------------------------------------------------------------------------------------------
    // voller Lastvektor f (n) -> lokaler Elementlastvektor re (6, Vorzeichen wie Timoshenko-Stab: K u + re = F),
    // innerer Anteil wird für die Verformungen im Stab gemerkt
    private kondensiere_last(f: number[], re: number[]) {
        const ni = this.nfg - 6, k = this.akt
        const h = new Array(ni).fill(0.0)                 // Kii⁻¹ f_i
        for (let i = 0; i < ni; i++) for (let j = 0; j < ni; j++) h[i] += k.Kii_inv[i][j] * f[6 + j]
        for (let a = 0; a < 6; a++) {
            let s = f[a]
            for (let i = 0; i < ni; i++) s -= k.Kib[i][a] * h[i]        // K_bi = K_ibᵀ
            re[a] = -s
        }
    }

    private lastvektor_setzen(ieload: number, f: number[]) {
        this.kondensiere_last(f, eload[ieload].re)
        this.f_innen.set(ieload, f.slice(6))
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
        if (art === 8 || art === 9 || art === 10) { super.berechneElementlasten(ieload); return }   // 9, 10: in cad_rechnen abgewiesen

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
        else if (art === 5) {                    // Temperatur: To oben, Tu unten, linear über die Höhe
            const ip = integrationspunkte(0, Math.max(4, this.sd.p + 3))
            for (let g = 0; g < ip.xi.length; g++) {
                const xi = ip.xi[g], wg = ip.w[g] * L
                const x = this.sd.xa + xi * (this.sd.xe - this.sd.xa)
                const { NT, MT } = temperatur_schnittgroessen(this.sd, x, l.To, l.Tu)   // α_T je Faser (Beton, Stahl)
                for (let a = 0; a < n; a++) {
                    const fn = this.ansatz[a]
                    f[a] += wg * (fn.u ? p_wert(fn.d1, xi) / L * NT : -p_wert(fn.d2, xi) / (L * L) * MT)
                }
            }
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

        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 6; k++) sum += this.transU[k][j] * eload[ieload].re[k]
            eload[ieload].el_r[j] = sum
        }
    }

    //---------------------------------------------------------------------------------------------
    // alle Freiheitsgrade (Rand und innen) eines Lastfalls aus den Randverformungen und den Lasten
    // Th. I. O.: ctx.edisp ohne, Th. II. O.: mit den vorgegebenen Knotenverformungen (Faktor der Kombination)
    private freiheitsgrade(ctx: any): number[] {
        const ielem = ctx.ielem, iLastf = ctx.iLastf
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        const k: TKond = ctx.kond ?? this.akt
        const d = ctx.edisp.slice(0, 6)
        const ni = this.nfg - 6
        const fi = new Array(ni).fill(0.0)
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== ielem) continue
            let f = 1.0
            if (theorie1) {
                if (l.lf - 1 !== iLastf) continue
                if (l.art === 8) { for (let i = 0; i < 6; i++) d[i] += l.dispL0[i]; continue }
            } else {
                f = kombiTabelle[iLastf]?.[l.lf - 1] ?? 0.0
                if (f === 0.0 || l.art === 8) continue
            }
            const g = this.f_innen.get(ie)
            if (g) for (let i = 0; i < ni; i++) fi[i] += f * g[i]
        }
        if (!theorie1 && ctx.fi_vor) for (let i = 0; i < ni; i++) fi[i] += ctx.fi_vor[i]
        const r = fi.slice()
        for (let i = 0; i < ni; i++) for (let b = 0; b < 6; b++) r[i] -= k.Kib[i][b] * d[b]
        const di = new Array(ni).fill(0.0)
        for (let i = 0; i < ni; i++) for (let j = 0; j < ni; j++) di[i] += k.Kii_inv[i][j] * r[j]
        return [...d, ...di]
    }

    //---------------------------------------------------------------------------------------------
    // Th. II. O.: Ersatzlasten aus Schiefstellung (Knotenverformungen u, Eigenform skaliert) und Stabvorverformung:
    // r = N G d0 mit d0 = Endwerte der Vorverformung (die Parabel liegt im Raum der Hermite-Funktionen), kondensiert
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
        const n = this.nfg, N = this.normalkraft
        const f = new Array(n).fill(0.0)               // Last (wie Elementlasten): −N G d0
        for (let a = 0; a < n; a++) {
            let s = 0.0
            for (let b = 0; b < 6; b++) s += this.G[a][b] * d0[b]
            f[a] = -N * s
        }
        const FeL = new Array(6).fill(0.0)
        this.kondensiere_last(f, FeL)
        this.fi_vor = f.slice(6)
        for (let i = 0; i < this.neqeG; i++) {
            let s = 0.0
            for (let j = 0; j < 6; j++) s += this.transU[j][i] * FeL[j]
            this.Fe[i] = Fe[i] = s
        }
    }

    sg_kontext(ielem: number, iLastf: number): any {
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        return Object.assign(super.sg_kontext(ielem, iLastf), { kond: this.akt, fi_vor: theorie1 ? null : this.fi_vor.slice() })
    }

    sg_wert(ctx: any, x: number, iteil: number, xPrev: number): any {
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        // N, V, M aus dem Gleichgewicht; Th. II. O.: ohne die Anteile N·w des Timoshenko-Stabes, die kommen unten
        // mit dem Verformungsverlauf dieses Elements dazu
        const p = super.sg_wert(theorie1 ? ctx : { ...ctx, NL: 0.0, normalkraft: 0.0 }, x, iteil, xPrev)
        const d = this.freiheitsgrade(ctx)
        const L = this.sl
        const verlauf = (xx: number): [number, number, number] => {      // u, w, w'
            const xi = L > 0 ? xx / L : 0
            let u = 0, w = 0, dw = 0
            for (let a = 0; a < this.nfg; a++) {
                const fn = this.ansatz[a]
                if (fn.u) u += p_wert(fn.N, xi) * d[a]
                else { w += p_wert(fn.N, xi) * d[a]; dw += p_wert(fn.d1, xi) / L * d[a] }
            }
            return [u, w, dw]
        }
        const [u, w, dw] = verlauf(x)
        p.u = p.uG = u
        p.w = p.wG = w
        p.phi = p.phiG = dw                                  // wie im Timoshenko-Stab: w'
        p.disp = Math.sqrt(u * u + w * w) * 1000.0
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
        if (ctx.normalkraft < 0.0) {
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
