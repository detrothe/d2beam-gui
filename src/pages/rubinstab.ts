// Rubin-Stab, Stabtyp 8 (Entwurf doku/entwurf/rubinstab_entwurf.md, Theorie-Handbuch 11.6): die Biegung wird mit der exakten
// Lösung der Differentialgleichung gerechnet (rubin_funktionen.ts), eine Elementteilung ist nicht nötig. Gültig für konstante
// Werte EI, GA_s, k_0, k_1 und N im Stab; ist N nicht konstant, gilt der Mittelwert.
//
// Geometrie, Gelenke, Federgelenke, starre Enden, Längsanteil und Ausgabe kommen vom Timoshenko-Stab. Unterschiede:
// - Steifigkeit und Lastvektoren hängen bei Th. II. O. von N ab und werden in jeder Iteration neu berechnet
// - auch eine Zugkraft N zählt (Zugversteifung), beim Timoshenko-Stab nicht
// - w, φ, M, V im Stab kommen aus der Übertragungsmatrix statt aus den Ansatzfunktionen
// - Knicklasten und Knickfiguren rechnet rubin_knicken.ts mit K(α·N), auch die Schiefstellung benutzt die exakte Knickfigur

import { type TNormalkraftKopplung } from './element';
import { CTimoshenko_beam } from './timoshenko_beam';
import { kombiTabelle, stabvorverformung_komb } from './rechnen_system';
import { type TKnickStab } from './rubin_knicken';
import { THIIO_flag, matprop_flag } from './rechnen_optionen';
import { eload, neloads } from './rechnen_zustand';
import {
    rubin_anzahl_teile, rubin_knickt_im_stab, rubin_lastvektor, rubin_leere_last, rubin_loesung, rubin_neigung, rubin_schub_versagt,
    rubin_steifigkeit, rubin_zustand, type TRubinLast, type TRubinLoesung, type TRubinWerte
} from './rubin_funktionen';

const IDX = [1, 2, 4, 5];                      // Biegeanteile w_a, φ_a, w_e, φ_e in den lokalen Freiheitsgraden

// Knickfigur im Stab, zugleich Verlauf der Schiefstellung: Lösung der Differentialgleichung ohne Lasten für die Normalkraft
// lsg.werte.N = α·N
interface TRubinFigur {
    lsg: TRubinLoesung;
    d: number[];                               // Wege [w_a, φ_a, w_e, φ_e] der Stabenden
    F: number[];                               // Kräfte [−T_a, −M_a, T_e, M_e] dazu
}

export class CRubinStab extends CTimoshenko_beam implements TKnickStab {

    N_K = 0.0                                  // Normalkraft der zuletzt aufgestellten Steifigkeit
    N_S = 0.0                                  // Normalkraft der Steifigkeit, aus der die Stabendkräfte stammen (K wird für α_cr
                                               // danach noch einmal mit N = 0 aufgestellt)
    K_N = NaN                                  // Normalkraft, zu der KL gehört
    KL: number[][] = []                        // Biegesteifigkeit 4 × 4 für N = K_N
    w0 = [0.0, 0.0, 0.0, 0.0]                  // Vorverformung w0(x) = c0 + c1·x + c2·x² + c3·x³ (Stabvorverformung)
    ohne_biegung = false                       // Steifigkeit nur mit Längsanteil, Federn und starren Enden aufstellen
    knickfiguren: TRubinFigur[][] = []         // [Kombination][Eigenwert], beide ab 0
    form0: TRubinFigur | null = null           // erste Knickfigur im ersten Iterationsschritt, daraus wird die Schiefstellung
    schief: (TRubinFigur | null)[] = []        // Schiefstellung je Kombination

    //---------------------------------------------------------------------------------------------
    protected zug_zaehlt(): boolean { return true }

    lasten_haengen_von_N(): boolean { return true }

    private werte(N: number): TRubinWerte {
        const EI = this.emodul * this.Iy
        return { EI: EI, S: this.eta / EI, N: N, k0: this.k_0 > 0.0 ? this.k_0 : 0.0, k1: this.k_1 }
    }

    // Druckkraft (mit der Schubbettung) erreicht fast GA_s
    schub_versagt(): boolean { return rubin_schub_versagt(this.werte(this.N_S)) }

    // Druckkraft über der Knicklast des Stabes mit festgehaltenen Enden
    knickt_im_stab(): boolean { return rubin_knickt_im_stab(this.werte(this.N_S), this.sl) > 0 }

    // N an den Stabenden weicht deutlich vom Mittelwert ab und beeinflusst die Biegung spürbar
    normalkraft_veraenderlich(): boolean {
        const N = (this.FL[0] + this.FL[3]) / 2.0
        const abweichung = Math.abs(this.FL[0] - this.FL[3]) / 2.0
        const N_max = Math.max(Math.abs(this.FL[0]), Math.abs(this.FL[3]))
        const einfluss = N_max * this.sl * this.sl / (this.emodul * this.Iy)
        return einfluss > 0.05 && abweichung > 0.05 * Math.abs(N)
    }

    reset_element(): void {
        super.reset_element()
        this.w0 = [0.0, 0.0, 0.0, 0.0]
    }

    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {
        super.berechneLokaleElementsteifigkeitmatrix()          // Längsanteil, ψ, η, geometrische Matrix
        this.K_N = NaN
        this.N_K = 0.0
        this.biegesteifigkeit_einsetzen(0.0, this.estm)
    }

    private biegesteifigkeit_einsetzen(N: number, ziel: number[][]) {
        if (N !== this.K_N) {
            this.KL = rubin_steifigkeit(this.werte(N), this.sl)
            this.K_N = N
        }
        for (let i = 0; i < 4; i++) {
            for (let k = 0; k < 4; k++) ziel[IDX[i]][IDX[k]] = this.KL[i][k]
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix(theorie: number) {

        this.N_K = theorie === 0 ? 0.0 : this.normalkraft

        for (let i = 0; i < 6; i++) {
            for (let k = 0; k < 6; k++) this.estmL2[i][k] = this.estm[i][k]
        }
        if (this.ohne_biegung) {
            for (const i of IDX) {
                for (const k of IDX) this.estmL2[i][k] = 0.0
            }
        } else {
            this.biegesteifigkeit_einsetzen(this.N_K, this.estmL2)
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
            last.kappa += f * this.alphaT * (l.Tu - l.To) / this.h
        } else if (l.art === 6) {
            last.einzel.push({ x: l.x, P: f * l.P, M: f * l.M })
        }
    }

    // Vorverformung: N·w0' wirkt wie ein Streckenmoment, M' = T + D·w' − N·w0'
    private vorverformung_addieren(last: TRubinLast, N: number) {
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

        super.berechneElementlasten(ieload)                     // Längsanteil; Knotenverformung (8) mit estmL2
        const l = eload[ieload]
        if (l.art === 8) return

        const last = rubin_leere_last()
        this.last_addieren(last, ieload, 1.0)
        const r = rubin_lastvektor(this.werte(this.N_K), this.sl, last)
        for (let i = 0; i < 4; i++) l.re[IDX[i]] = r[i]
        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 6; k++) sum += this.transU[k][j] * l.re[k]
            l.el_r[j] = sum
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneInterneKraefte(ielem: number, iLastf: number, iter: number, u: number[], nur_steifigkeit = false) {
        if (!nur_steifigkeit) this.N_S = this.N_K
        return super.berechneInterneKraefte(ielem, iLastf, iter, u, nur_steifigkeit)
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
        this.vorverformung_addieren(last, this.normalkraft)
        const r = rubin_lastvektor(this.werte(this.normalkraft), L, last)
        const rs = this.schief_kraefte(ikomb, this.normalkraft)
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
    private schief_faktor(ikomb: number, N: number): number {
        const s = this.schief[ikomb]
        if (!s || N === 0.0) return 0.0
        const nenner = s.lsg.werte.N - N
        if (nenner === 0.0) return 0.0
        return N / nenner
    }

    // Stabendkräfte aus der Schiefstellung bei festgehaltenen Enden
    private schief_kraefte(ikomb: number, N: number): number[] {
        const r = [0.0, 0.0, 0.0, 0.0]
        const c = this.schief_faktor(ikomb, N)
        if (c === 0.0) return r
        const s = this.schief[ikomb]!
        const K = rubin_steifigkeit(this.werte(N), this.sl)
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
        const kraefte: number[][] = []
        for (const N_h of [N - h, N + h]) {
            const w = this.werte(N_h)
            const last = this.lasten_kombination(ikomb)
            this.vorverformung_addieren(last, N_h)
            const K = rubin_steifigkeit(w, this.sl)
            const F = rubin_lastvektor(w, this.sl, last)
            for (let i = 0; i < 4; i++) {
                for (let k = 0; k < 4; k++) F[i] += K[i][k] * d[IDX[k]]
            }
            const Fs = this.schief_kraefte(ikomb, N_h)
            for (let i = 0; i < 4; i++) F[i] += Fs[i]
            kraefte.push(F)
        }
        const dF: number[] = []
        for (let i = 0; i < 4; i++) dF.push((kraefte[1][i] - kraefte[0][i]) / (2.0 * h))

        kopplung.g.fill(0.0)
        this.biegung_auf_element(dF, kopplung.g)
        kopplung.g[2] += this.aL * (this.u[2] + this.phi0_starr[0])
        kopplung.g[5] += this.aR * (this.u[5] + this.phi0_starr[1])
        return kopplung
    }

    // Wege der elastischen Stabenden in der Kombination ikomb mit den vorgegebenen Knotenverformungen
    private wege_lokal(ikomb: number): number[] {
        const d = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
        for (let i = 0; i < 6; i++) {
            for (let j = 0; j < this.neqeG; j++) d[i] += this.transU[i][j] * this.u[j]
        }
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== this.ielem || eload[ieload].art !== 8) continue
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
                if (l.art === 8) for (let i = 0; i < 6; i++) d[i] += l.dispL0[i]
            }
        } else {
            last = this.lasten_kombination(iLastf)
        }

        const N = THIIO_flag === 1 ? this.N_S : 0.0
        this.vorverformung_addieren(last, N)
        ctx.w0 = this.w0.slice()
        ctx.last = last
        const enden = IDX.map((i) => d[i])
        ctx.c = 0.0
        ctx.schief = null
        if (THIIO_flag === 1 && this.schief[iLastf]) {
            ctx.c = this.schief_faktor(iLastf, N)
            ctx.schief = this.schief[iLastf]
            for (let i = 0; i < 4; i++) enden[i] -= ctx.c * ctx.schief.d[i]
        }
        ctx.lsg = rubin_loesung(this.werte(N), this.sl, enden, last)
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

        const m0 = last.m[0] + last.m[1] * x + last.m[2] * x * x / 2.0
        let dw = rubin_neigung(w, z, m0)
        const c = ctx.w0
        let wv = c[0] + x * (c[1] + x * (c[2] + x * c[3]))      // Vorverformung w0 und ihre Neigung
        let dwv = c[1] + x * (2.0 * c[2] + x * 3.0 * c[3])
        let ddw_s = 0.0
        if (ctx.schief) {                                       // Schiefstellung und ihre Teillösung c·z0
            const w_s: TRubinWerte = ctx.schief.lsg.werte
            const z0 = rubin_zustand(ctx.schief.lsg, x, rechts)
            const dw0 = rubin_neigung(w_s, z0, 0.0)
            wv += z0[0]
            dwv += dw0
            for (let i = 0; i < 4; i++) z[i] += ctx.c * z0[i]
            dw += ctx.c * dw0
            ddw_s = ctx.c * (-z0[2] / w_s.EI + w_s.S * w_s.k0 * z0[0]) / (1.0 + (w_s.N + w_s.k1) * w_s.S)
        }
        p.w = z[0]
        p.phi = z[1]
        p.M = z[2]
        p.V = z[3] - w.k1 * dw                                  // T enthält den Anteil der Schubbettung
        p.disp = Math.sqrt(p.u * p.u + p.w * p.w) * 1000.0

        p.press = 0.0
        if (w.k0 !== 0.0 || w.k1 !== 0.0) {
            // Bodenpressung p = k_0·w − k_1·w'' (Ausgabe −p); w'' aus w' = g·(β + S·(T + m))
            const D = -w.N - w.k1
            const q = last.q[0] + last.q[1] * x
            const dbeta = -zh[2] / w.EI - last.kappa
            const dT = w.k0 * zh[0] - q
            const dm = last.m[1] + last.m[2] * x
            const ddw = (dbeta + w.S * (dT + dm)) / (1.0 - D * w.S) + ddw_s
            p.press = -w.k0 * z[0] + w.k1 * ddw
        }

        p.wG = p.w + wv
        p.phiG = p.phi + dwv
        p.Nb = p.N
        p.Vb = p.V
        if (THIIO_flag === 1 && w.N !== 0.0) {
            p.Nb = p.N + p.V * p.phiG
            p.Vb = p.V - p.N * p.phiG
        }
        return p
    }

    //---------------------------------------------------------------------------------------------
    // Knicklasten (rubin_knicken.ts). α vergrößert alle Normalkräfte, auch den Zug. Sehr großer Zug wird begrenzt, der Stab ist
    // dann ohnehin gerade
    private knick_werte(alpha: number): TRubinWerte {
        const grenze = 90000.0 * this.emodul * this.Iy / (this.sl * this.sl)
        return this.werte(Math.min(alpha * this.normalkraft, grenze))
    }

    knick_fest(alpha: number): number { return rubin_knickt_im_stab(this.knick_werte(alpha), this.sl) }

    knick_schub(alpha: number): boolean { return rubin_schub_versagt(this.knick_werte(alpha)) }

    // so viele Teile, dass die Druckkraft höchstens die halbe Knicklast eines eingespannten Teils ist
    knick_teile(alpha: number): number {
        const w = this.knick_werte(alpha)
        const D = -w.N - w.k1
        let n = rubin_anzahl_teile(w, this.sl)
        while (n < 256) {
            const l = this.sl / n
            if (D * l * l / (4.0 * Math.PI * Math.PI * w.EI) <= 0.5 * (1.0 - D * w.S)) break
            n *= 2
        }
        return n
    }

    // K(α·N) an den Element-FG, dahinter w und φ der Zwischenpunkte
    knick_matrix(alpha: number, teile: number): number[][] {
        const w = this.knick_werte(alpha)
        const N = this.normalkraft
        this.normalkraft = w.N
        this.ohne_biegung = teile > 1
        this.berechneElementsteifigkeitsmatrix(1)
        this.ohne_biegung = false
        this.normalkraft = N

        const n = this.neqeG + 2 * (teile - 1)
        const A: number[][] = Array.from(Array(n), () => new Array(n).fill(0.0))
        for (let i = 0; i < this.neqeG; i++) {
            for (let k = 0; k < this.neqeG; k++) A[i][k] = this.estiffG[i][k]
        }
        if (teile === 1) return A

        // Wege der Teilungspunkte als Vielfache der Freiheitsgrade: [Nummer, Faktor]
        const wege: [number, number][][] = []
        for (let i = 0; i < 2 * teile + 2; i++) {
            const zeile: [number, number][] = []
            if (i < 2 || i >= 2 * teile) {
                const lokal = i < 2 ? IDX[i] : IDX[i - 2 * teile + 2]
                for (let j = 0; j < this.neqeG; j++) {
                    if (this.transU[lokal][j] !== 0.0) zeile.push([j, this.transU[lokal][j]])
                }
            } else {
                zeile.push([this.neqeG + i - 2, 1.0])
            }
            wege.push(zeile)
        }
        const K = rubin_steifigkeit(w, this.sl / teile)
        for (let t = 0; t < teile; t++) {
            for (let i = 0; i < 4; i++) {
                for (let k = 0; k < 4; k++) {
                    for (const [zi, fi] of wege[2 * t + i]) {
                        for (const [zk, fk] of wege[2 * t + k]) A[zi][zk] += fi * K[i][k] * fk
                    }
                }
            }
        }
        return A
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
            const teil = rubin_loesung(w, l, wege.slice(2 * t, 2 * t + 4), rubin_leere_last())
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
    // Grafik: hinter den 6 lokalen Endwerten stehen N, die Länge eines Teils und die Zustände am Anfang jedes Teils (für uw_lokal)
    private figur_anhaengen(edispL: number[], figur: TRubinFigur | null | undefined) {
        edispL.length = 6
        if (!figur) return
        edispL.push(figur.lsg.werte.N, figur.lsg.laenge)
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
        if (d.length < 12) return null
        const lsg: TRubinLoesung = { werte: this.werte(d[6]), laenge: d[7], anfang: [], lasten: [] }
        for (let i = 8; i < d.length; i += 4) {
            lsg.anfang.push(d.slice(i, i + 4))
            lsg.lasten.push(rubin_leere_last())
        }
        const u = d[0] + (d[3] - d[0]) * x / this.sl
        return [u, rubin_zustand(lsg, x, true)[0]]
    }

    max_uw_innen(d: number[], n = 40): number {
        let m = 0.0
        for (let i = 0; i <= n; i++) {
            const uw = this.uw_lokal(d, i * this.sl / n)
            if (uw) m = Math.max(m, Math.hypot(uw[0], uw[1]))
        }
        return m
    }
}
