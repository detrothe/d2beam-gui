// Schichtenstab (Stufe 2 des Entwurfs doku/entwurf/schichtenstab_entwurf.md): Bernoulli-Stab mit Querschnitt aus
// Schichten und Bewehrungslagen, lineares Material, Theorie I. Ordnung und Th. II. O. Art A (Stufe 3a).
//
// Ansätze, innere Freiheitsgrade, Bettung, geometrische Matrix, Massenmatrix, Lasten und Verformungsverlauf stehen in der
// Oberklasse CBernoulliStab (bernoullistab.ts), hier alles, was vom Schichtquerschnitt abhängt.
//
// D = [[EA, ES], [ES, EI]] bezogen auf die Bezugsachse aus Fasern (Beton in Teilschichten mit Simpson, Bewehrung als
// Punktfläche) über die Materialschnittstelle (schicht_rechnen.ts: integriere); Integration entlang des Stabes Gauss oder
// Lobatto, je Stab einstellbar.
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
// Kriechen und Schwinden (Stufen K2 und K3): freie Dehnungen des Betons je Integrationspunkt und Höhe
// (schicht_kriechen.ts), Ablauf in rechnen.ts wie beim Timoshenko-Stab (kr_anfang, kr_merken, kr_schritt, kr_bestaetigen).
// Im laufenden Schritt hat der Beton den effektiven Modul E/(1 + c), der Stahl den vollen. Mit nichtlinearem Material wird
// stattdessen die Kennlinie des Betons gestreckt (beton_gestreckt in schicht_material.ts), die Kräfte kommen wie sonst aus nl_auswerten.
//
// Dynamik (Stufe 3b): Massen aus dem Bruttoquerschnitt Beton (Wichte des Schichtenquerschnitts).

import type { TNormalkraftKopplung } from './element';
import { CBernoulliStab, GAUSS_LAST } from './bernoullistab';
import { kombiTabelle } from './rechnen_system';
import { THIIO_flag, bauphasen_erzwungen, matprop_flag, P_delta, stadyn } from './rechnen_optionen';
import { eload, neloads, nlastfaelle } from './rechnen_zustand';
import {
    alpha_beton, TSchichtElement, brutto_flaeche, brutto_momente, integrationspunkte,
    p_wert, schichtspannungen, querschnitt_steifigkeit, temperatur_schnittgroessen, zeilen_bei, zref_bei, type TSchichtSpannungen,
    hauptspannungen, type THauptspannung, material_linear, type TSchichtMaterial,
} from './schicht_rechnen';
import { material_nichtlinear, neues_gedaechtnis, zuggurte, type TKriechBeton, type TRissGedaechtnis } from './schicht_material';
import { querschnitt_antwort, type TFaserZustaende, type TSchichtLage, type TZwang } from './schicht_rechnen';
import { beton_steifigkeit, freie_dehnung_bei, lage_zbar, spannstahl_ohne_verlust, zustand_geometrie, type TFreieDehnung, type TQuerschnittZustand } from './schicht_rechnen';
import {
    kriech_beton, kriech_festigkeit, kriech_freie_dehnung, kriech_lagenwerte, kriech_schnittgroessen, kriech_stelle, kriech_uebernehmen, kriech_uebernehmen_nl,
    lagrange_gewichte, naechste_stelle, type TKriechStand, type TKriechStelle,
} from './schicht_kriechen';
import { e_faktor, faktor_nichtlinear, fck_bezug, festigkeit_faktoren, kriechspannung_pruefen, kriechzahl, schwindmass } from './kriechen_ec2';
import { relaxation_schritt } from './spannstahl_relaxation';
import { zustand_kopie } from './zustand';
import { ist_weglast } from './rechnen_typen';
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

export class CSchichtStab extends CBernoulliStab {

    sd!: TSchichtElement
    ideell = { EA: 0, ES: 0, EI: 0, zs: 0, h: 0 }   // in der Elementmitte, für Ausgabe und Anzeige
    nl = false                         // nichtlineares Material (Stufe 4b)
    private mat_ip: TSchichtMaterial[] = []           // Kennlinien der Systemrechnung je Integrationspunkt (nicht gesichert, zustand.ts)
    private gedaechtnis: TRissGedaechtnis[] = []      // gemerkte Risse je Integrationspunkt (wird mit dem Zustand gesichert)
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
    // dazu mit Zeitschritten je Lage: Änderung aus Kriechen und Schwinden und Relaxation [N/mm²], null = keine (nur für die Ausgabe)
    private ov_verluste: ({ cs: number; pr: number } | null)[] = []
    // Dehnungen der bestätigten Schritte nach dem Fließen des Stahls bzw. dem Druckversagen des Betons je Integrationspunkt und ob
    // danach entlastet wurde (Hinweis im Protokoll, dafür haben die Kennlinien kein Gedächtnis)
    private eps_fliess: number[] = []
    private eps_versagt: number[] = []
    entlastung = { stahl: false, beton: false }
    N_ip: number[] = []                               // Normalkraft in den Integrationspunkten [kN] (Ausgabe, Test)
    // Th. II. O. mit nichtlinearem Material (Art B, von Kármán): Vorverformung als lokale Endwerte (Schiefstellung und
    // Stabvorverformung, w-Anteile 1, 2, 4, 5 wie in berechneElementlasten_Vorverformung)
    private d0_imp: number[] = new Array(6).fill(0.0)

    // Kriechen und Schwinden: Stellen entlang des Stabes, c des laufenden Schritts (φ_h und Zusatz aus E(t)), Schwindmaß seit dem
    // Einbau; K0 mit vollem Modul und der Anteil des Betons daran (für K0 mit dem effektiven Modul)
    private kr_stelle: TKriechStelle[] = []
    private kr_c = 0.0
    private kr_schwind = 0.0
    // c je Stelle und Höhe; beim nichtlinearen Kriechen (Gl. (3.7)) k_σ = Σ Δσ/f_ck(τ), Druck positiv, und der Faktor φ_nl/φ daraus
    private kr_ci: number[][] = []
    private kr_ksi: number[][] = []
    private kr_gi: number[][] = []
    // mit Rissen: Festigkeiten im Alter des Schritts, Dehnung der Bezugsachse, Krümmung und Zwang der letzten Auswertung je
    // Integrationspunkt, Beton mit Kriechen für die Kennlinien (vor jeder Auswertung neu)
    private kr_f_druck = 1.0
    private kr_f_zug = 1.0
    private kr_riss_sperre = false
    private kr_zst: { eps0: number; kappa: number; To: number; Tu: number; ef: number }[] = []
    private kr_faser: { beton: TKriechBeton; frei: TFreieDehnung }[] = []
    private K0_voll: number[][] = []
    private K0_beton: number[][] | null = null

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

    //---------------------------------------------------------------------------------------------
    setSchichtDaten(sd: TSchichtElement) {
        this.sd = sd
        this.grad = sd.p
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
        const sp = this.spannungen_mit_zeit(x, N, M, lf)
        if (THIIO_flag === 0 && matprop_flag === 0) return sp
        const ctx = this.sg_kontext_komb[lf] as any
        const verluste: ({ cs: number; pr: number } | null)[] = ctx?.ov_verluste ?? []
        for (let j = 0; j < verluste.length; j++) {             // Spannglieder ohne Verbund: über die Länge konstant
            const v = verluste[j]
            if (!v) continue
            sp.stahl[j].cs = v.cs
            sp.stahl[j].pr = v.pr
        }
        return sp
    }

    private spannungen_mit_zeit(x: number, N: number, M: number, lf: number): TSchichtSpannungen {
        const [To, Tu] = this.temperatur(lf)
        const xx = this.sd.xa + Math.min(Math.max(x, 0), this.sl)
        const stand = this.kr_stand(lf)
        if (!stand) return schichtspannungen(this.sd, xx, N, M, To, Tu, this.material(), this.zwang(lf))
        // mit Kriechen und Schwinden: linear gerechnet immer ungerissen, sonst mit den Rissen der Rechnung
        const zeit = this.zwang_zeit(stand, xx)
        const frei = zeit.frei!
        const sp = schichtspannungen(this.sd, xx, N, M, To, Tu, this.material_kriechen(stand, xx), { ...this.zwang(lf), ...zeit })
        const verlust_cs = kriech_lagenwerte(this.sd, stand, xx, stand.verlust_cs)
        this.sd.lagen.forEach((la, j) => {
            if (!la.spann || la.ohne_verbund) return
            sp.stahl[j].cs = verlust_cs[j]
            sp.stahl[j].pr = -zeit.relax![j] * la.Es
        })
        sp.Ecm = this.sd.q.Ecm
        sp.mit_rissen = stand.riss ? true : false
        sp.dehnungen = sp.zeilen.map((zeile) => {
            const gesamt = freie_dehnung_bei(frei, zeile.zbar)
            const sigma = stand.riss ? zeile.e : zeile.s / this.sd.q.Ecm
            return { zbar: zeile.zbar, sigma, kriechen: gesamt - stand.schwind, schwinden: stand.schwind }
        })
        return sp
    }

    // Kriechen, Schwinden und Relaxation am Ende der Kombination an der Stelle xx
    private zwang_zeit(stand: TKriechStand, xx: number): TZwang {
        const verlust = kriech_lagenwerte(this.sd, stand, xx, stand.relax)
        const relax: number[] = []
        for (let j = 0; j < verlust.length; j++) relax.push(verlust[j] / this.sd.lagen[j].Es)
        return { frei: kriech_freie_dehnung(this.sd, stand, xx), relax }
    }

    // Materialgesetz der Spannungsanzeige (linear oder gerissen, schicht_optionen)
    private mat_lin: TSchichtMaterial | null = null
    private mat_nl: TSchichtMaterial | null = null
    material(): TSchichtMaterial {
        if (schicht_optionen.gerissen || this.nl) return this.mat_nl ??= material_nichtlinear(this.sd)
        return this.material_ungerissen()
    }
    private material_ungerissen(): TSchichtMaterial {
        return this.mat_lin ??= material_linear(this.sd)
    }

    // Materialgesetz zu einem Stand mit Kriechen: an der Stelle xx gelten die Risse des nächsten Integrationspunkts
    private material_kriechen(stand: TKriechStand, xx: number): TSchichtMaterial {
        if (!stand.riss) return this.material_ungerissen()
        const s = naechste_stelle(this.sd, stand, xx)
        const gedaechtnis = stand.riss[s]
        const beton: TKriechBeton = {
            zbar: stand.zbar[s], c: new Array(stand.zbar[s].length).fill(0.0), eps: stand.eps[s], schwind: stand.schwind,
            f_druck: stand.f_druck, f_zug: stand.f_zug, ohne_neue_risse: false,
        }
        return material_nichtlinear(this.sd, () => gedaechtnis, undefined, () => beton)
    }

    // Hauptspannungen im Beton an der Stelle x [m] im elastischen Teil auf den Höhen zs [m ab Bezugsachse] aus N, M,
    // dN/dx und V = dM/dx (Grafik, Ausgabe)
    hauptspannungen_bei(x: number, N: number, M: number, dN: number, V: number, zs: number[], lf: number): THauptspannung[] {
        const [To, Tu] = this.temperatur(lf)
        const xx = this.sd.xa + Math.min(Math.max(x, 0), this.sl)
        const stand = this.kr_stand(lf)
        if (!stand) return hauptspannungen(this.sd, xx, N, M, dN, V, zs, To, Tu, this.material(), this.zwang(lf))
        const zeit_bei = (xf: number): TZwang => this.zwang_zeit(stand, xf)
        return hauptspannungen(this.sd, xx, N, M, dN, V, zs, To, Tu, this.material_kriechen(stand, xx), this.zwang(lf), zeit_bei)
    }

    // Stand aus Kriechen und Schwinden in der Kombination lf (Index ab 0), null = keine Zeitschritte gerechnet
    private kr_stand(lf: number): TKriechStand | null {
        if (THIIO_flag === 0 && matprop_flag === 0) return null
        const ctx = this.sg_kontext_komb[lf] as any
        return ctx?.kr_schicht ?? null
    }

    // Spannungsanzeige der Kombination lf wahlweise ungerissen oder gerissen (Bedienfeld „Zustand II“)
    zustand2_waehlbar(lf: number): boolean {
        if (this.nl) return false                          // die Risse stecken schon in der Rechnung
        return this.kr_stand(lf) === null
    }

    sg_kontext(ielem: number, iLastf: number): any {
        const ctx = super.sg_kontext(ielem, iLastf)
        ctx.kr_schicht = null
        ctx.ov_verluste = this.ov_verluste.slice()
        if (THIIO_flag === 0 && matprop_flag === 0) return ctx
        if (!this.kr_aktiv()) return ctx
        const ohne_dehnung = this.kr_stelle.every((st) => st.eps.every((v) => v === 0.0))
        const ohne_relaxation = this.kr_relax.every((zeile) => zeile.every((v) => v === 0.0))
        if (ohne_dehnung && ohne_relaxation) return ctx
        const stand: TKriechStand = { xi: [], zbar: [], eps: [], schwind: this.kr_schwind, f_druck: this.kr_f_druck, f_zug: this.kr_f_zug,
            relax: this.kr_relax.map((zeile) => zeile.slice()), verlust_cs: this.kr_cs.map((zeile) => zeile.slice()) }
        if (this.nl) stand.riss = zustand_kopie(this.gedaechtnis)
        for (const st of this.kr_stelle) {
            stand.xi.push(st.xi)
            stand.zbar.push(st.zbar)
            stand.eps.push(st.eps.slice())
        }
        ctx.kr_schicht = stand
        return ctx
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
        if ((matprop_flag !== 0 || THIIO_flag !== 0) && zuwachs) {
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

    // Spannglied ohne Verbund mit Zeitschritten: Verluste für die Ausgabe setzen, null = keine
    spann_verluste_setzen(name: string, verluste: { cs: number; pr: number } | null) {
        for (let j = 0; j < this.sd.lagen.length; j++) {
            if (this.sd.lagen[j].spann === name) this.ov_verluste[j] = verluste
        }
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
            if (this.lm[j] < 0) continue
            uel[j] = u[this.lm[j]]
            if (this.bau_verschoben) uel[j] -= this.u_akt[j]        // Bauphasen: ab dem Einbau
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
        this.nl = matprop_flag === 1 && stadyn !== 1 && !bauphasen_erzwungen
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
    // Querschnitt an der Stelle ξ des Teilelements
    protected steifigkeit_bei(xi: number) {
        return querschnitt_steifigkeit(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
    }

    protected masse_bei(xi: number) {                          // Bruttoquerschnitt Beton
        return brutto_momente(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
    }

    protected stuetzstellen() { return integrationspunkte(this.sd.int_art, this.sd.n_int) }

    protected lastvektor_aus_zwang(ieload: number): number[] {
        const l = eload[ieload]
        const art = l.art
        const zw = art === 5 ? {} : this.zwang_addieren({}, art, l.sigmaV, l.delta_s, l.spannglied, 1.0)
        const [To, Tu] = art === 5 ? [l.To, l.Tu] : [0, 0]
        return this.lastvektor_zwang(art, To, Tu, zw)
    }

    // Kennlinien und Gedächtnis der Integrationspunkte, falls noch nicht da (ein geladenes Gedächtnis bleibt)
    private kennlinien_anlegen(anzahl: number) {
        if (this.gedaechtnis.length !== anzahl) {
            this.gedaechtnis = []
            for (let g = 0; g < anzahl; g++) this.gedaechtnis.push(neues_gedaechtnis())
        }
        if (this.mat_ip.length !== anzahl) {
            const zg = zuggurte(this.sd)
            this.mat_ip = []
            for (let g = 0; g < anzahl; g++) this.mat_ip.push(material_nichtlinear(this.sd, () => this.gedaechtnis_von(g), zg, () => this.kr_faser[g]?.beton ?? null))
        }
    }

    private gedaechtnis_von(g: number): TRissGedaechtnis {
        if (!this.gedaechtnis[g]) this.gedaechtnis[g] = neues_gedaechtnis()      // Zustand ohne Gedächtnis geladen
        return this.gedaechtnis[g]
    }

    // innere Kräfte, Tangente und Zustände der Integrationspunkte zu den lokalen Freiheitsgraden d, Temperatur aus der
    // Kombination lf (Index ab 0, −1 = keine)
    private nl_auswerten(d: number[], lf: number) {
        if (schicht_optionen.gedaechtnis === 'zustand') {     // vom bestätigten Stand aus (auch die Startwerte von (b))
            for (const m of this.mat_ip) m.iteration_beginnen?.()
            this.n_koef = this.n_koef_best.slice(); this.eps_ip = this.eps_ip_best.slice()
        }
        this.kr_faser = []
        this.kr_zst = []
        if (this.kr_aktiv()) {
            for (let g = 0; g < this.kr_stelle.length; g++) {
                this.kr_faser.push(kriech_beton(this.kr_stelle[g], this.kr_ci[g], this.kr_schwind, this.kr_f_druck, this.kr_f_zug, this.kr_riss_sperre))
            }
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

    // Zwang im Integrationspunkt g: mit der freien Dehnung aus Kriechen und Schwinden und der Relaxation
    private zwang_ip(zw: TZwang, g: number): TZwang {
        const faser = this.kr_faser[g]
        if (!faser) return zw
        return { ...zw, frei: faser.frei, relax: this.relax_dehnung(g) }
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
        this.kennlinien_anlegen(ip.xi.length)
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
            const r = querschnitt_antwort(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa), e0, ka, To, Tu, this.mat_ip[g], true, this.zwang_ip(zw, g))
            this.kr_zst.push({ eps0: e0, kappa: ka, To, Tu, ef: zw.ef ?? 0.0 })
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
        this.kennlinien_anlegen(ng)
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
        const zw_ip = x.map((_, g) => this.zwang_ip(zw, g))
        const antwort = (g: number, e: number, merken: boolean | 'schritt' = false) =>
            querschnitt_antwort(this.sd, x[g], e, ka[g], To, Tu, this.mat_ip[g], merken, zw_ip[g])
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
        for (let g = 0; g < ng; g++) this.kr_zst.push({ eps0: eps[g], kappa: ka[g], To, Tu, ef: zw.ef ?? 0.0 })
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
            if (!nur_steifigkeit && (THIIO_flag !== 0 || matprop_flag !== 0)) this.spann_zuwachs_kraft(iLastf - 1)
            if (!nur_steifigkeit) this.kr_kraft(iLastf - 1)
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

    // lineares Material nach Th. II. O., mit Bauphasen oder Kriechen: Kräfte aus dem Zuwachs ΔP der Spannglieder ohne Verbund (Kombination lf ab 0),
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
        this.spannungslos()                                // Beginn einer Kombination
    }

    // Bauzustände: ein neu eingebauter Stab ist spannungslos und hat keine Risse
    einbauen(u: number[], lage: number[], versatz: number[]) {
        super.einbauen(u, lage, versatz)
        this.spannungslos()
    }

    // Zustand des Materials und der Formulierung am unbelasteten, ungerissenen Stab
    private spannungslos() {
        this.KT = null; this.KG = null
        this.mat_ip = []
        this.gedaechtnis = []
        this.zustand_ip = []
        this.n_koef = []; this.eps_ip = []; this.n_koef_best = []; this.eps_ip_best = []
        this.d0_imp = new Array(6).fill(0.0)
        this.eps_fliess = []; this.eps_versagt = []
        this.entlastung = { stahl: false, beton: false }
    }

    // Laststeigerung: Schritt konvergiert bzw. verworfen (Gedächtnis der Integrationspunkte)
    bestaetigen_schritt(): void {
        super.bestaetigen_schritt()
        for (const m of this.mat_ip) m.bestaetigen?.()
        this.n_koef_best = this.n_koef.slice(); this.eps_ip_best = this.eps_ip.slice()
        if (this.nl) this.entlastung_pruefen()
    }

    // wird Stahl nach dem Fließen oder Beton nach dem Druckversagen entlastet? Erst ab 1 % der Dehnung, sonst meldete schon die
    // Umlagerung innerhalb eines Schritts eine Entlastung
    private entlastung_pruefen() {
        for (let g = 0; g < this.zustand_ip.length; g++) {
            const zst = this.zustand_ip[g]
            const stahl_vor = this.eps_fliess[g] ?? 0.0
            const beton_vor = this.eps_versagt[g] ?? 0.0
            if (stahl_vor > 0.0 && zst.eps_s_max < 0.99 * stahl_vor) this.entlastung.stahl = true
            if (beton_vor < 0.0 && zst.eps_c_min > 0.99 * beton_vor) this.entlastung.beton = true
            this.eps_fliess[g] = Math.max(stahl_vor, zst.eps_s_max)
            if (zst.versagt) this.eps_versagt[g] = Math.min(beton_vor, zst.eps_c_min)
            else this.eps_versagt[g] = beton_vor
        }
    }

    schritt_verwerfen(): void {
        for (const m of this.mat_ip) m.verwerfen?.()
        this.n_koef = this.n_koef_best.slice(); this.eps_ip = this.eps_ip_best.slice()
    }

    wirkt_linear(): boolean { return !this.nl && super.wirkt_linear() }

    // Wegsteuerung nach Th. II. O.: bei nichtlinearem Material (Art B) steckt der Einfluss von N schon in der Tangente
    normalkraft_kopplung(u0: number[], ikomb: number, faktoren: number[]): TNormalkraftKopplung | null {
        if (this.nl) return null
        return super.normalkraft_kopplung(u0, ikomb, faktoren)
    }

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
    // nichtlineares Material: Tangente im letzten Zustand (am Anfang der Kombination im spannungslosen Zustand)
    // ohne_kg (Knickeigenwerte bei Art B): Tangente ohne die Spannungssteifigkeit ∫ N b_w b_wᵀ dx, die steht in K_σ
    protected lokale_steifigkeit(theorie: number, ohne_kg: boolean) {
        if (!this.nl) {
            super.lokale_steifigkeit(theorie, ohne_kg)
            return
        }
        if (!this.KT) this.nl_auswerten(new Array(this.nfg).fill(0.0), -1)
        const KG = this.KG
        this.K = ohne_kg && KG ? this.KT!.map((r, a) => r.map((v, b) => v - KG[a][b])) : this.KT!
        this.N_K = NaN
    }

    // K_σ bei Art B (nichtlineares Material): −∫ N(x) b_w b_wᵀ dx im erreichten Zustand, mit dem Normalkraftverlauf der
    // Integration (gemischt: Feld N(x), Weg: N in den Integrationspunkten)
    berechneElementsteifigkeitsmatrix_Ksig() {
        if (!this.nl || !this.KG) {
            super.berechneElementsteifigkeitsmatrix_Ksig()
            return
        }
        this.auf_element(this.KG, -1.0, this.estiff_sig)
        this.starre_enden_ksig()
    }

    //---------------------------------------------------------------------------------------------
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {
        if (!this.nl) {
            super.berechneElementlasten_Vorverformung(Fe, u, ikomb)
            return
        }
        // nichtlineares Material: die Vorverformung steckt in der Dehnung (Art B), keine Ersatzlast
        this.d0_imp = this.vorverformung_endwerte(u, ikomb)
        this.Fe.fill(0.0)
        const M0 = this.starre_enden_vorverformung(u, ikomb)  // nur die starren Enden
        for (let j = 0; j < this.neqeG; j++) Fe[j] = 0.0
        this.Fe[2] = Fe[2] = M0[0]
        this.Fe[5] = Fe[5] = M0[1]
    }

    //---------------------------------------------------------------------------------------------
    // Kriechen und Schwinden nach EC 2. Spannungsgeschichte kr_hist wie beim Timoshenko-Stab, s hier die Zuwächse der elastischen
    // Betondehnung σ/E_cm je Stelle und Höhe
    // Spannglieder im Verbund (Stufe K4): kr_relax, kr_relax_n, kr_sp_n und kr_cs wie beim Timoshenko-Stab, hier je Lage und
    // Integrationspunkt in N/mm². kr_sp_n = σ_p ohne Relaxationsverlust am letzten bestätigten Zeitpunkt
    hat_relaxation(): boolean {
        for (let j = 0; j < this.sd.lagen.length; j++) {
            const la = this.sd.lagen[j]
            if (la.spann && la.relaxation && (la.fpk ?? 0.0) > 0.0) return true
        }
        return false
    }

    // im Verbund je Integrationspunkt, ohne Verbund relaxiert das ganze Spannglied (spann_ohne_verbund.ts)
    private lage_relaxiert(j: number): boolean {
        const la = this.sd.lagen[j]
        return !!la.spann && !la.ohne_verbund && !!la.relaxation && (la.fpk ?? 0.0) > 0.0
    }

    // die Relaxation eines Zeitschritts hängt von der Spannung an seinem Ende ab (Fixpunkt)
    kr_ideell(): boolean { return this.kr_aktiv() && this.hat_relaxation() }

    // Relaxationsverlust je Lage im Integrationspunkt g als Dehnung
    private relax_dehnung(g: number): number[] {
        const erg: number[] = []
        for (let j = 0; j < this.sd.lagen.length; j++) erg.push((this.kr_relax[j]?.[g] ?? 0.0) / this.sd.lagen[j].Es)
        return erg
    }

    // σ_p ohne Relaxationsverlust [N/mm²] je Lage und Integrationspunkt im letzten Gleichgewicht
    private kr_spannung_spannstahl(lf: number): number[][] {
        const erg: number[][] = this.sd.lagen.map(() => [])
        const zw = this.zwang(lf)
        const [To, Tu] = this.temperatur(lf)
        let d: number[] = []
        if (!this.nl) d = this.kr_verformung(lf)
        for (let g = 0; g < this.kr_stelle.length; g++) {
            const st = this.kr_stelle[g]
            const q = zustand_geometrie(this.sd, st.x, To, Tu, { ...zw, relax: this.relax_dehnung(g) })
            let mat = this.material_ungerissen()
            if (this.nl) {
                mat = this.mat_ip[g]
                q.eps0 = this.kr_zst[g].eps0
                q.kappa = this.kr_zst[g].kappa
            } else {
                const r = this.dehnung_bei(st.xi, d)
                q.eps0 = r.eps0
                q.kappa = r.kappa
            }
            const sigma = spannstahl_ohne_verlust(q, mat)
            for (let j = 0; j < sigma.length; j++) erg[j].push(sigma[j])
        }
        return erg
    }

    // nach jeder Gleichgewichtsrechnung im laufenden Schritt: Relaxation mit dem Mittel der Spannung am Anfang und am Ende des
    // Schritts neu ansetzen, Rückgabe = größte relative Änderung
    kr_ideell_korrektur(lf: number): number {
        if (!this.kr_ideell()) return 0.0
        const vd = this.zwang(lf).vd
        const sp = this.kr_spannung_spannstahl(lf)
        let d_max = 0.0, groesster = 1.0e-9
        for (let j = 0; j < this.sd.lagen.length; j++) {
            if (!this.lage_relaxiert(j)) continue
            const la = this.sd.lagen[j]
            for (let g = 0; g < this.kr_stelle.length; g++) {
                const anteil = la.vd_anteil ? la.vd_anteil(this.kr_stelle[g].x) : 1.0
                if (!((vd?.[j] ?? 0.0) * anteil > 0.0)) continue            // noch nicht gespannt
                const mittel = (this.kr_sp_n[j][g] + sp[j][g]) / 2.0
                const neu = relaxation_schritt(la.relaxation!, la.fpk!, mittel, this.kr_relax_n[j][g], this.kr_dt)
                d_max = Math.max(d_max, Math.abs(neu - this.kr_relax[j][g]))
                groesster = Math.max(groesster, neu)
                this.kr_relax[j][g] = neu
            }
        }
        return d_max / groesster
    }

    // Spannungen des Spannstahls am Ende der Belastung bzw. des Zeitschritts merken, zeitschritt: Änderung zu Kriechen und Schwinden
    private kr_spannstahl_merken(lf: number, zeitschritt: boolean) {
        const sp = this.kr_spannung_spannstahl(lf)
        if (zeitschritt) {
            for (let j = 0; j < sp.length; j++) {
                for (let g = 0; g < sp[j].length; g++) this.kr_cs[j][g] += sp[j][g] - this.kr_sp_n[j][g]
            }
        }
        this.kr_sp_n = sp
    }

    berechneLokaleElementsteifigkeitmatrix() {
        super.berechneLokaleElementsteifigkeitmatrix()
        this.K0_voll = this.K0
        this.K0_beton = null
        if (!this.kr_beton) return
        const n = this.nfg, L = this.sl
        const K = Array.from(Array(n), () => new Array(n).fill(0.0))
        const ip = this.stuetzstellen()
        for (let g = 0; g < ip.xi.length; g++) {
            const xi = ip.xi[g], wg = ip.w[g] * L
            const D = beton_steifigkeit(this.sd, this.sd.xa + xi * (this.sd.xe - this.sd.xa))
            const { Be, Bk } = this.b_matrix(xi)
            for (let a = 0; a < n; a++) {
                const sa = D.EA * Be[a] + D.ES * Bk[a], ma = D.ES * Be[a] + D.EI * Bk[a]
                for (let b = 0; b < n; b++) K[a][b] += wg * (sa * Be[b] + ma * Bk[b])
            }
        }
        this.K0_beton = K
    }

    // Ansätze für ε0 = u' und κ = −w'' an der Stelle ξ
    private b_matrix(xi: number): { Be: number[]; Bk: number[] } {
        const L = this.sl
        const Be: number[] = [], Bk: number[] = []
        for (const f of this.ansatz) {
            if (f.u) {
                Be.push(p_wert(f.d1, xi) / L)
                Bk.push(0.0)
            } else {
                Be.push(0.0)
                Bk.push(-p_wert(f.d2, xi) / (L * L))
            }
        }
        return { Be, Bk }
    }

    // c des laufenden Schritts: Steifigkeit mit dem effektiven Modul E/(1 + c) des Betons, Stahl und Bettung bleiben.
    // phi_h = Anteil aus dem Kriechen in c, beim nichtlinearen Kriechen je Höhe mit dem Faktor φ_nl/φ
    private kr_c_setzen(c: number, phi_h = 0.0) {
        this.kr_c = c
        const je_faser = phi_h !== 0.0 && !!this.kr_beton?.nichtlinear
        this.kr_ci = this.kr_stelle.map((st, g) => st.zbar.map((_, i) => je_faser ? c + (this.kr_gi[g][i] - 1.0) * phi_h : c))
        if (!this.K0_beton || this.nl) return
        this.K0 = this.K0_voll
        if (je_faser) {
            this.K0 = this.K0_je_faser()
        } else if (c !== 0.0) {
            const weniger = c / (1.0 + c)
            this.K0 = this.K0_voll.map((zeile, a) => zeile.map((wert, b) => wert - weniger * this.K0_beton![a][b]))
        }
        this.K = this.K0
        this.N_K = NaN                                     // K mit N G in der nächsten Iteration neu
    }

    // K0 mit dem effektiven Modul E/(1 + c) an jeder Höhe: vom Anteil des Betons geht c/(1 + c) ab, summiert über die festen Höhen
    private K0_je_faser(): number[][] {
        const E = this.sd.q.Ecm * 1000.0
        const K = this.K0_voll.map((zeile) => zeile.slice())
        const ip = this.stuetzstellen()
        for (let g = 0; g < this.kr_stelle.length; g++) {
            const st = this.kr_stelle[g]
            let EA = 0.0, ES = 0.0, EI = 0.0
            for (let i = 0; i < st.z.length; i++) {
                const c = this.kr_ci[g][i]
                const k = c / (1.0 + c) * E * st.A[i]
                EA += k
                ES += k * st.z[i]
                EI += k * st.z[i] * st.z[i]
            }
            const { Be, Bk } = this.b_matrix(ip.xi[g])
            const wg = ip.w[g] * this.sl
            for (let a = 0; a < this.nfg; a++) {
                const sa = EA * Be[a] + ES * Bk[a], ma = ES * Be[a] + EI * Bk[a]
                for (let b = 0; b < this.nfg; b++) K[a][b] -= wg * (sa * Be[b] + ma * Bk[b])
            }
        }
        return K
    }

    // innere Kräfte aus den freien Dehnungen und der Spannung am Schrittanfang (Kombination lf ab 0)
    private kr_kraft(lf: number) {
        if (this.nl || !this.kr_aktiv() || (THIIO_flag === 0 && matprop_flag === 0)) return
        const [To, Tu] = this.temperatur(lf)
        const ef = this.zwang(lf).ef ?? 0.0
        const E = this.sd.q.Ecm * 1000.0
        const alpha = alpha_beton(this.sd.q)
        const f = new Array(this.nfg).fill(0.0)
        const ip = this.stuetzstellen()
        for (let g = 0; g < this.kr_stelle.length; g++) {
            let { N, M } = kriech_schnittgroessen(this.kr_stelle[g], E, this.kr_ci[g], alpha, To, Tu, ef)
            const x = this.kr_stelle[g].x
            for (let j = 0; j < this.sd.lagen.length; j++) {             // Relaxation: die Spanngliedkraft nimmt ab
                const verlust = this.kr_relax[j][g]
                if (verlust === 0.0) continue
                const la = this.sd.lagen[j]
                const dP = verlust * la.As / 10.0                        // [kN]
                const z = (lage_zbar(la, zeilen_bei(this.sd, x), x) - zref_bei(this.sd, x)) / 100.0
                N -= dP
                M -= dP * z
            }
            const { Be, Bk } = this.b_matrix(ip.xi[g])
            const wg = ip.w[g] * this.sl
            for (let a = 0; a < this.nfg; a++) f[a] += wg * (Be[a] * N + Bk[a] * M)
        }
        const F_kr = new Array(this.neqeG).fill(0.0)
        this.vektor_auf_element(f, F_kr)
        for (let j = 0; j < this.neqeG; j++) this.F[j] += F_kr[j]
    }

    kr_anfang(T_ein: number) {
        super.kr_anfang(T_ein)
        this.kr_stelle = []
        this.kr_schwind = 0.0
        if (this.kr_beton) {
            for (const xi of this.stuetzstellen().xi) this.kr_stelle.push(kriech_stelle(this.sd, xi))
        }
        const leer = () => this.sd.lagen.map(() => this.kr_stelle.map(() => 0.0))
        this.kr_relax = leer()
        this.kr_relax_n = leer()
        this.kr_sp_n = leer()
        this.kr_cs = leer()
        this.kr_ksi = this.kr_stelle.map((st) => st.zbar.map(() => 0.0))
        this.kr_gi = this.kr_stelle.map((st) => st.zbar.map(() => 1.0))
        this.kr_g = [1.0]
        this.kr_f_druck = 1.0
        this.kr_f_zug = 1.0
        this.kr_c_setzen(0.0)
    }

    // Festigkeiten mit Rissen auf das Betonalter setzen
    private kr_festigkeit(alter: number) {
        const f = festigkeit_faktoren(alter, this.kr_beton!)
        if (f.f_druck !== this.kr_f_druck) {
            for (const st of this.kr_stelle) kriech_festigkeit(st, this.sd, f.f_druck)
        }
        this.kr_f_druck = f.f_druck
        this.kr_f_zug = f.f_zug
    }

    // mit Rissen: Die Lasten des nächsten Glieds wirken im Alter zur Zeit T. Festigkeit und E(t) müssen vorher feststehen, ein Riss
    // lässt sich nicht zurücknehmen (linear genügt danach kr_et_korrektur)
    kr_belastung(T: number) {
        if (!this.nl || !this.kr_aktiv() || !this.kr_beton!.e_t) return
        const alter = this.kr_alter(T)
        this.kr_festigkeit(alter)
        this.kr_c_setzen(1.0 / e_faktor(alter, this.kr_beton!) - 1.0)
    }

    kr_ohne_neue_risse(an: boolean, auch_ast = false) {
        this.kr_riss_sperre = an
        if (an && !auch_ast && this.kr_hat_ast()) this.kr_riss_sperre = false
    }

    // Zustand des Integrationspunkts g in der letzten Auswertung, für den Beton sind dann neue Risse erlaubt (danach zurücksetzen)
    private kr_zustand_bei(g: number): TQuerschnittZustand {
        const z = this.kr_zst[g]
        const q = zustand_geometrie(this.sd, this.kr_stelle[g].x, z.To, z.Tu, { ef: z.ef, frei: this.kr_faser[g].frei })
        q.eps0 = z.eps0
        q.kappa = z.kappa
        this.kr_faser[g].beton.ohne_neue_risse = false
        return q
    }

    kr_hat_ast(): boolean { return this.nl && this.mat_ip.some((m) => m.abfallender_ast) }

    kr_neuer_riss(): number {
        if (!this.nl || !this.kr_aktiv()) return 0.0
        let groesster = 0.0
        for (let g = 0; g < this.kr_zst.length; g++) {
            const q = this.kr_zustand_bei(g)
            const neu = this.mat_ip[g].neuer_riss?.(q) ?? 0.0
            this.kr_faser[g].beton.ohne_neue_risse = this.kr_riss_sperre
            groesster = Math.max(groesster, neu / (100.0 * this.ideell.h))
        }
        return groesster
    }

    kr_risse_merken() {
        if (!this.nl || !this.kr_aktiv() || this.kr_hat_ast()) return
        for (let g = 0; g < this.kr_zst.length; g++) {
            const q = this.kr_zustand_bei(g)
            this.mat_ip[g].zustand_merken?.(q, true)
            this.kr_faser[g].beton.ohne_neue_risse = this.kr_riss_sperre
        }
    }

    kr_betonalter(T: number): number { return this.kr_alter(T) }

    // Zustand vor einem Zeitschritt: nur was kr_schritt ändert
    kr_sichern(): any {
        return {
            stelle: this.kr_stelle.map((st) => ({ eps: st.eps.slice(), e_n: st.e_n.slice(), e_s: st.e_s.slice() })),
            hist: this.kr_hist.slice(), schwind: this.kr_schwind, schwind_vor: this.kr_schwind_vor, tau_mitte: this.kr_tau_mitte,
            f_druck: this.kr_f_druck, f_zug: this.kr_f_zug, g_max: this.kr_g_max, ks_max: this.kr_ks_max,
            relax: this.kr_relax.map((zeile) => zeile.slice()),
        }
    }

    kr_zurueck(s: any) {
        for (let g = 0; g < this.kr_stelle.length; g++) Object.assign(this.kr_stelle[g], s.stelle[g])
        this.kr_hist = s.hist
        this.kr_schwind = s.schwind
        this.kr_schwind_vor = s.schwind_vor
        this.kr_tau_mitte = s.tau_mitte
        this.kr_f_druck = s.f_druck
        this.kr_f_zug = s.f_zug
        this.kr_g_max = s.g_max
        this.kr_ks_max = s.ks_max
        this.kr_relax = s.relax
        this.kr_c_setzen(0.0)
    }

    // lineares Material: lokale Verformungen mit den vorgegebenen Knotenverformungen, die nicht in u stecken
    private kr_verformung(lf: number): number[] {
        const d = this.lokal()
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || !ist_weglast(l.art)) continue
            const faktor = this.lastfaktor(lf, l.lf)
            for (let i = 0; i < 6; i++) {
                if (faktor !== 0.0) d[i] += faktor * l.dispL0[i]
            }
        }
        return d
    }

    // Dehnung der Bezugsachse und Krümmung an der Stelle ξ zu den lokalen Verformungen d
    private dehnung_bei(xi: number, d: number[]): { eps0: number; kappa: number } {
        const { Be, Bk } = this.b_matrix(xi)
        let eps0 = 0.0, kappa = 0.0
        for (let a = 0; a < this.nfg; a++) {
            eps0 += Be[a] * d[a]
            kappa += Bk[a] * d[a]
        }
        return { eps0, kappa }
    }

    // Ende der Belastung bzw. des Zeitschritts: elastische Dehnungen übernehmen, Zuwachs im Alter tau in die Spannungsgeschichte,
    // danach gilt wieder der volle Modul
    private kr_uebernehmen(lf: number, tau: number, last: boolean) {
        this.kr_spannstahl_merken(lf, !last)
        if (this.nl) {
            this.kr_uebernehmen_nl(tau, last)
            return
        }
        const [To, Tu] = this.temperatur(lf)
        const ef = this.zwang(lf).ef ?? 0.0
        const alpha = alpha_beton(this.sd.q)
        const d = this.kr_verformung(lf)
        const zuwachs: number[][] = []
        let geaendert = false
        for (const st of this.kr_stelle) {
            const { eps0, kappa } = this.dehnung_bei(st.xi, d)
            const de = kriech_uebernehmen(st, this.kr_ci[zuwachs.length], eps0, kappa, alpha, To, Tu, ef)
            if (de.some((v) => v !== 0.0)) geaendert = true
            zuwachs.push(de)
        }
        if (this.kr_beton!.kriechen && geaendert) this.kr_zuwachs_merken(tau, zuwachs, last)
        if (this.kr_c === 0.0) return
        this.kr_c_setzen(0.0)
        // Steifigkeit und Lasten aus vorgegebenen Verformungen passend zum vollen Modul, falls die inneren Kräfte vor der nächsten
        // Iteration gebraucht werden (Systemänderung einer Bauphase)
        this.berechneElementsteifigkeitsmatrix(THIIO_flag)
        for (let ie = 0; ie < neloads; ie++) {
            if (eload[ie].element === this.ielem && ist_weglast(eload[ie].art)) this.berechneElementlasten(ie)
        }
    }

    // Zuwachs der elastischen Betondehnungen im Alter tau in die Spannungsgeschichte, dazu k_σ und Faktor nach Gl. (3.7) je Höhe
    private kr_zuwachs_merken(tau: number, zuwachs: number[][], last: boolean) {
        this.kr_hist.push({ tau, s: zuwachs, last })
        if (!this.kr_beton!.nichtlinear) return
        const fck = fck_bezug(tau, this.kr_beton!)
        let g_max = 1.0
        for (let g = 0; g < zuwachs.length; g++) {
            for (let i = 0; i < zuwachs[g].length; i++) {
                this.kr_ksi[g][i] -= zuwachs[g][i] * this.sd.q.Ecm / fck
                this.kr_gi[g][i] = faktor_nichtlinear(this.kr_ksi[g][i])
                g_max = Math.max(g_max, this.kr_gi[g][i])
            }
        }
        this.kr_g = [g_max]                                // für die Schrittweite (kr_dphi, kr_rest)
    }

    // dasselbe mit Rissen: Zustand der letzten Auswertung mit der Kennlinie. Wo der Beton keine Spannung mehr hat, hört das Kriechen auf
    private kr_uebernehmen_nl(tau: number, last: boolean) {
        const alpha = alpha_beton(this.sd.q)
        const zuwachs: number[][] = []
        let geaendert = false
        for (let g = 0; g < this.kr_stelle.length; g++) {
            const z = this.kr_zst[g]
            const r = kriech_uebernehmen_nl(this.kr_stelle[g], this.mat_ip[g], this.kr_ci[g], this.sd.q.Ecm, z.eps0, z.kappa, alpha, z.To, z.Tu, z.ef)
            if (r.zuwachs.some((v) => v !== 0.0)) geaendert = true
            zuwachs.push(r.zuwachs)
            for (let i = 0; i < r.frei.length; i++) {
                if (!r.frei[i]) continue
                for (const h of this.kr_hist) h.s[g][i] = 0.0
                this.kr_ksi[g][i] = 0.0
                this.kr_gi[g][i] = 1.0
            }
        }
        if (this.kr_beton!.kriechen && geaendert) this.kr_zuwachs_merken(tau, zuwachs, last)
        this.kr_c_setzen(0.0)
    }

    // E(t): Belastung mit dem Modul E(t) statt E_cm, c = E_cm/E(t) − 1. Rückgabe 1, wenn das Gleichgewicht neu zu rechnen ist
    kr_et_korrektur(T: number, _ikomb: number): number {
        if (this.nl) return 0.0                            // steht schon in kr_belastung
        if (!this.kr_aktiv() || !this.kr_beton!.e_t) return 0.0
        const c = 1.0 / e_faktor(this.kr_alter(T), this.kr_beton!) - 1.0
        if (Math.abs(c - this.kr_c) < 1.0e-12) return 0.0
        this.kr_c_setzen(c)
        return 1.0
    }

    kr_merken(T: number, ikomb: number) {
        if (!this.kr_aktiv()) return
        this.kr_uebernehmen(ikomb, this.kr_alter(T), true)
    }

    // Zeitschritt T0 -> T1: Kriechen der bisherigen Spannungen und Schwinden als freie Dehnung, der Zuwachs kriecht über c
    kr_schritt(T0: number, T1: number, _ikomb = 0) {
        if (!this.kr_aktiv()) return
        const b = this.kr_beton!
        const a0 = this.kr_alter(T0), a1 = this.kr_alter(T1)
        this.kr_tau_mitte = Math.sqrt(a0 * a1)
        this.kr_dt = T1 - T0
        this.kr_relax_n = this.kr_relax.map((zeile) => zeile.slice())
        let c = 0.0, phi_h = 0.0
        if (this.nl) this.kr_festigkeit(a1)
        if (b.kriechen) {
            for (const h of this.kr_hist) {
                const f = (kriechzahl(a1, h.tau, b, this.kr_h0) - kriechzahl(a0, h.tau, b, this.kr_h0)) / 1.05
                if (f === 0.0) continue
                for (let g = 0; g < this.kr_stelle.length; g++) {
                    const eps = this.kr_stelle[g].eps
                    for (let i = 0; i < eps.length; i++) eps[i] += f * this.kr_gi[g][i] * h.s[g][i]
                }
            }
            phi_h = kriechzahl(a1, this.kr_tau_mitte, b, this.kr_h0) / 1.05
            c = phi_h
            for (const ks of this.kr_ksi) this.kr_ks_max = Math.max(this.kr_ks_max, ...ks)
            this.kr_g_max = Math.max(this.kr_g_max, ...this.kr_g)
        }
        if (b.e_t) c += 1.0 / e_faktor(this.kr_tau_mitte, b) - 1.0
        if (b.schwinden) {
            let de = schwindmass(a1, b, this.kr_h0)
            if (!this.kr_schwind_vor) de -= schwindmass(a0, b, this.kr_h0)
            this.kr_schwind_vor = false
            this.kr_schwind += de
            for (const st of this.kr_stelle) {
                for (let i = 0; i < st.eps.length; i++) st.eps[i] += de
            }
        }
        this.kr_c_setzen(c, phi_h)
    }

    kr_bestaetigen(ikomb = 0) {
        if (!this.kr_aktiv()) return
        this.kr_uebernehmen(ikomb, this.kr_tau_mitte, false)
    }

    // größte Betondruckspannung zu Beginn eines Zeitabschnitts mit 0,45 f_ck(t0) vergleichen (Enden, Mitte und Integrationspunkte)
    kr_druckspannung_pruefen(T: number) {
        if (!this.kr_aktiv() || !this.kr_beton!.kriechen) return
        const xi = this.kr_stelle.map((st) => st.xi)
        let e_min = 0.0
        let stellen = [0.0, 0.5, 1.0, ...xi]
        if (this.nl) stellen = xi                          // am Riss springt die Spannung, zwischen den Punkten nicht interpolieren
        for (const t of stellen) {
            const g = lagrange_gewichte(xi, t)
            for (const rand of ['oben', 'unten']) {
                let e = 0.0
                for (let s = 0; s < g.length; s++) {
                    const e_n = this.kr_stelle[s].e_n
                    e += g[s] * (rand === 'oben' ? e_n[0] : e_n[e_n.length - 1])
                }
                e_min = Math.min(e_min, e)
            }
        }
        this.kr_ueber = kriechspannung_pruefen(-e_min * this.sd.q.Ecm, this.kr_alter(T), this.kr_beton!, this.kr_ueber)
    }
}
