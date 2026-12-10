// Schichtenstab (Stufe 2 des Entwurfs doku/entwurf/schichtenstab_entwurf.md): Bernoulli-Stab mit Querschnitt aus
// Schichten und Bewehrungslagen, lineares Material, Theorie I. Ordnung.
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

import { CTimoshenko_beam } from './timoshenko_beam';
import { eload, neloads, THIIO_flag, matprop_flag, nlastfaelle, kombiTabelle } from './rechnen';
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

export class CSchichtStab extends CTimoshenko_beam {

    sd!: TSchichtElement
    ansatz: TAnsatz[] = []
    nfg = 6                            // Freiheitsgrade des Elements vor der Kondensation
    Kii_inv: number[][] = []           // innere Steifigkeit, invertiert
    Kib: number[][] = []               // Kopplung innen - Rand (ni × 6)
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
            const f = lf < nlastfaelle ? (l.lf - 1 === lf ? 1 : 0) : (kombiTabelle[lf - nlastfaelle]?.[l.lf - 1] ?? 0)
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

        // statische Kondensation der inneren Freiheitsgrade
        const ni = n - 6
        const Kii = Array.from(Array(ni), (_, i) => K[6 + i].slice(6))
        this.Kib = Array.from(Array(ni), (_, i) => K[6 + i].slice(0, 6))
        this.Kii_inv = ni > 0 ? (inverse(Kii) ?? Array.from(Array(ni), () => new Array(ni).fill(0.0))) : []
        for (let a = 0; a < 6; a++) {
            for (let b = 0; b < 6; b++) {
                let s = K[a][b]
                for (let i = 0; i < ni; i++) for (let j = 0; j < ni; j++) s -= K[a][6 + i] * this.Kii_inv[i][j] * this.Kib[j][b]
                this.estm[a][b] = s
            }
        }
        for (let i = 0; i < 6; i++) this.ksig[i].fill(0.0)
    }

    //---------------------------------------------------------------------------------------------
    // voller Lastvektor f (n) -> lokaler Elementlastvektor re (6, Vorzeichen wie Timoshenko-Stab: K u + re = F),
    // innerer Anteil wird für die Verformungen im Stab gemerkt
    private lastvektor_setzen(ieload: number, f: number[]) {
        const ni = this.nfg - 6
        const fi = f.slice(6)
        const h = new Array(ni).fill(0.0)                 // Kii⁻¹ f_i
        for (let i = 0; i < ni; i++) for (let j = 0; j < ni; j++) h[i] += this.Kii_inv[i][j] * fi[j]
        for (let a = 0; a < 6; a++) {
            let s = f[a]
            for (let i = 0; i < ni; i++) s -= this.Kib[i][a] * h[i]        // K_bi = K_ibᵀ
            eload[ieload].re[a] = -s
        }
        this.f_innen.set(ieload, fi)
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
    private freiheitsgrade(ctx: any): number[] {
        const ielem = ctx.ielem, iLastf = ctx.iLastf
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        const d = ctx.edisp.slice(0, 6)
        const ni = this.nfg - 6
        const fi = new Array(ni).fill(0.0)
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== ielem) continue
            if (theorie1 && l.lf - 1 !== iLastf) continue
            if (l.art === 8) { for (let i = 0; i < 6; i++) d[i] += l.dispL0[i]; continue }
            const g = this.f_innen.get(ie)
            if (g) for (let i = 0; i < ni; i++) fi[i] += g[i]
        }
        const r = fi.slice()
        for (let i = 0; i < ni; i++) for (let b = 0; b < 6; b++) r[i] -= this.Kib[i][b] * d[b]
        const di = new Array(ni).fill(0.0)
        for (let i = 0; i < ni; i++) for (let j = 0; j < ni; j++) di[i] += this.Kii_inv[i][j] * r[j]
        return [...d, ...di]
    }

    sg_wert(ctx: any, x: number, iteil: number, xPrev: number): any {
        const p = super.sg_wert(ctx, x, iteil, xPrev)      // N, V, M aus dem Gleichgewicht
        const d = this.freiheitsgrade(ctx)
        const L = this.sl, xi = L > 0 ? x / L : 0
        let u = 0, w = 0, dw = 0
        for (let a = 0; a < this.nfg; a++) {
            const fn = this.ansatz[a]
            if (fn.u) u += p_wert(fn.N, xi) * d[a]
            else { w += p_wert(fn.N, xi) * d[a]; dw += p_wert(fn.d1, xi) / L * d[a] }
        }
        p.u = p.uG = u
        p.w = p.wG = w
        p.phi = p.phiG = dw                                  // wie im Timoshenko-Stab: w'
        p.disp = Math.sqrt(u * u + w * w) * 1000.0
        return p
    }
}
