// Zeitintegration am vollen System (Entwurf doku/entwurf/zeitintegration_entwurf.md)
//
// Implizite Verfahren nach Newmark und Hilber-Hughes-Taylor (HHT-α):
//   M a_{n+1} + (1+α) (C v_{n+1} + K u_{n+1} + B r_{n+1} - F_{n+1}) - α (C v_n + K u_n + B r_n - F_n) = 0
//   u_{n+1} = u_n + h v_n + h² ((1/2 - β) a_n + β a_{n+1}),   v_{n+1} = v_n + h ((1 - γ) a_n + γ a_{n+1})
// Mit α = 0 ist das Newmark mit frei wählbarem β und γ, bei HHT-α folgen β = (1-α)²/4 und γ = (1-2α)/2.
//
// Explizit mit zentralen Differenzen (Stufe 4), M diagonal oder fast diagonal (konzentrierte Massen):
//   v_{n+1/2} = v_{n-1/2} + h a_n,   u_{n+1} = u_n + h v_{n+1/2},   M a_n = F_n - K u_n - B r_n - C v_{n-1/2}
// Start mit v_{1/2} = v_0 + h/2 a_0. Stabil nur bis zum kritischen Zeitschritt (kritischer_zeitschritt).
//
// Nichtlineare Federn (Stufe 2) stehen mit ihrer Anfangssteifigkeit c in K, der Rest wirkt als Pseudokraft
// r = F(s) - c s - r_0 (Spalten von B: Richtung b der Federn). Der Newton-Schritt am vollen System lässt sich damit exakt auf
// die Federverformungen s = s_0 + Bᵀ u zurückführen: u = û - (1+α) K*⁻¹ B r, also s = ŝ - H r mit H = (1+α) Bᵀ K*⁻¹ B. K* bleibt
// konstant und wird nur einmal je Schrittweite zerlegt. Findet der Newton keine Lösung, wird der Schritt halbiert (bis h/64).
//
// Ein Stoßkörper (Stufe 3) ist eine weitere Gleichung hinter denen des Tragwerks (Weg y der Punktmasse, Steifigkeit null) und
// eine weitere Feder mit c = 0 zwischen Körper und Knoten. Solange Kontakt besteht oder im nächsten Schritt möglich ist, wird
// der Zeitschritt in gleiche Teile geteilt.
//
// P-Δ mit veränderlicher Normalkraft (Stufe 5, zv_pdelta.ts): K enthält K_G mit der Normalkraft des Ausgangszustands, die
// Änderung wirkt als Kraft p(u) und wird in jedem Schritt mit festem K* iteriert.
//
// Starre Lager mit Ausfall (Stufe 5) sind sehr steife Federn. Setzt ein Knoten mit Masse wieder auf, ist das ein vollkommen
// plastischer Stoß gegen ein starres Hindernis: siehe aufsetzen(). Ohne diese Behandlung bringt der Kraftstoß des einen
// Zeitschritts im nächsten Schritt Energie ins System.
//
// Die Lösung kommt wie beim modalen Verfahren als „Koordinaten mal Formen“ zurück. Die Koordinaten sind hier die
// Verschiebungen der Freiheitsgrade selbst, die Formen Einheitsvektoren.
//
// Keine Importe aus rechnen oder cad.

import { TFederSatz, type TDynSystem, type TDynLoesung, type TFederwerte, type TNLFeder, type Zeitintegrator } from './zv_integration';
import { extrem_neu, extrem_dazu, type TEnergie } from './zeitverlauf';
import { gauss } from './gauss';
import { pdelta_kraefte } from './zv_pdelta';
import { FederStoss, stoss_steilste, type TKontakt, type TStossLoesung } from './stoss';

//------------------------------------------------------------------------------------------------
export interface TDirektParameter {
    //--------------------------------------------------------------------------------------------
    name: string;              // Text für die Ausgabe
    alpha: number;             // HHT-α, -1/3 <= α <= 0
    beta: number;
    gamma: number;
    explizit: boolean;         // zentrale Differenzen, α, β und γ dann ohne Bedeutung
    ausgabe_k: number;         // jeder k-te Rechenschritt wird gespeichert
}

// schwach besetzte Matrix: je Zeile die Spalten und Werte ungleich null
interface TZeilen { spalte: Int32Array[]; wert: Float64Array[] }

//------------------------------------------------------------------------------------------------
function zeilen_aus_matrix(A: number[][]): TZeilen {
    //--------------------------------------------------------------------------------------------
    const spalte: Int32Array[] = [];
    const wert: Float64Array[] = [];
    for (let i = 0; i < A.length; i++) {
        const s: number[] = [];
        const w: number[] = [];
        for (let j = 0; j < A.length; j++) {
            if (A[i][j] !== 0.0) {
                s.push(j);
                w.push(A[i][j]);
            }
        }
        spalte.push(Int32Array.from(s));
        wert.push(Float64Array.from(w));
    }
    return { spalte: spalte, wert: wert };
}

//------------------------------------------------------------------------------------------------
function mal_vektor(A: TZeilen, x: Float64Array, y: Float64Array) {
    //--------------------------------------------------------------------------------------------
    // y = A x
    for (let i = 0; i < y.length; i++) {
        const s = A.spalte[i];
        const w = A.wert[i];
        let summe = 0.0;
        for (let k = 0; k < s.length; k++) summe += w[k] * x[s[k]];
        y[i] = summe;
    }
}

//------------------------------------------------------------------------------------------------
function skalarprodukt(a: Float64Array, b: Float64Array): number {
    //--------------------------------------------------------------------------------------------
    let summe = 0.0;
    for (let i = 0; i < a.length; i++) summe += a[i] * b[i];
    return summe;
}

//------------------------------------------------------------------------------------------------
class TProfilCholesky {
    //--------------------------------------------------------------------------------------------
    // Zerlegung A = L Lᵀ einer symmetrischen, positiv definiten Matrix, einmal je Zeitschrittweite. L hat dasselbe
    // Profil wie A (je Zeile ab dem ersten Wert ungleich null). Mit ohne_null_pivot = true werden Zeilen mit
    // Pivot null übersprungen (Freiheitsgrade ohne Masse in der Massenmatrix), ihre Lösung ist dann null.
    readonly ok: boolean;
    readonly uebersprungen: boolean[] = [];
    private readonly n: number;
    private readonly erste: Int32Array;
    private readonly L: Float64Array[] = [];

    constructor(A: number[][], ohne_null_pivot = false) {
        const n = A.length;
        this.n = n;
        this.erste = new Int32Array(n);
        let ok = true;
        for (let i = 0; i < n; i++) {
            let k0 = 0;
            while (k0 < i && A[i][k0] === 0.0) k0++;
            this.erste[i] = k0;
            const zeile = new Float64Array(i - k0 + 1);
            for (let j = k0; j < i; j++) {
                const zj = this.L[j];
                const j0 = this.erste[j];
                let s = A[i][j];
                for (let k = Math.max(k0, j0); k < j; k++) s -= zeile[k - k0] * zj[k - j0];
                if (this.uebersprungen[j]) zeile[j - k0] = 0.0;
                else zeile[j - k0] = s / zj[j - j0];
            }
            let d = A[i][i];
            for (let k = k0; k < i; k++) d -= zeile[k - k0] * zeile[k - k0];
            const grenze = ohne_null_pivot ? 1.0e-12 * Math.abs(A[i][i]) : 0.0;
            const klein = !(d > grenze);
            this.uebersprungen.push(klein);
            if (klein) {
                if (!ohne_null_pivot) ok = false;
                zeile[i - k0] = 1.0;
            } else {
                zeile[i - k0] = Math.sqrt(d);
            }
            this.L.push(zeile);
        }
        this.ok = ok;
    }

    // löst A x = b, b wird mit x überschrieben
    loesen(b: Float64Array) {
        for (let i = 0; i < this.n; i++) {
            const zeile = this.L[i];
            const k0 = this.erste[i];
            if (this.uebersprungen[i]) {
                b[i] = 0.0;
                continue;
            }
            let s = b[i];
            for (let k = k0; k < i; k++) s -= zeile[k - k0] * b[k];
            b[i] = s / zeile[i - k0];
        }
        for (let i = this.n - 1; i >= 0; i--) {
            if (this.uebersprungen[i]) continue;
            const zeile = this.L[i];
            const k0 = this.erste[i];
            b[i] /= zeile[i - k0];
            const x = b[i];
            for (let k = k0; k < i; k++) b[k] -= zeile[k - k0] * x;
        }
        for (let i = 0; i < this.n; i++) {
            if (this.uebersprungen[i]) b[i] = 0.0;
        }
    }
}

//------------------------------------------------------------------------------------------------
export function massen_loeser(M: number[][]): (kraft: number[]) => number[] {
    //--------------------------------------------------------------------------------------------
    // löst M a = Kraft, Freiheitsgrade ohne Masse bekommen a = 0
    const zerlegung = new TProfilCholesky(M, true);
    return (kraft: number[]) => {
        const x = Float64Array.from(kraft);
        zerlegung.loesen(x);
        return Array.from(x);
    };
}

//------------------------------------------------------------------------------------------------
function omega_max(K: TZeilen, M: TProfilCholesky, n: number, form: Float64Array | null = null): number {
    //--------------------------------------------------------------------------------------------
    // größte Eigenkreisfrequenz aus der Vektoriteration mit M⁻¹ K; unendlich bei Freiheitsgraden ohne Masse. In form kommt auf
    // Wunsch die Eigenform zurück
    if (M.uebersprungen.some((x) => x)) return Infinity;
    const x = new Float64Array(n);
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) x[i] = 1.0 + 0.37 * Math.sin(1.7 * i + 0.3);
    let lambda = 0.0;
    for (let it = 0; it < 2000; it++) {
        mal_vektor(K, x, y);
        M.loesen(y);
        const norm = Math.sqrt(skalarprodukt(y, y));
        if (!(norm > 0.0)) return 0.0;
        const neu = norm / Math.sqrt(skalarprodukt(x, x));
        for (let i = 0; i < n; i++) x[i] = y[i] / norm;
        const fertig = Math.abs(neu - lambda) <= 1.0e-8 * neu;
        lambda = neu;
        if (fertig) break;
    }
    if (form) form.set(x);
    return Math.sqrt(lambda);
}

//------------------------------------------------------------------------------------------------
function feder_mal_vektor(fe: TNLFeder, u: Float64Array): number {
    //--------------------------------------------------------------------------------------------
    // bᵀ u: Verformung der Feder aus den Verschiebungen
    let s = 0.0;
    for (let k = 0; k < fe.ieq.length; k++) {
        if (fe.ieq[k] >= 0) s += fe.b[k] * u[fe.ieq[k]];
    }
    return s;
}

//------------------------------------------------------------------------------------------------
function feder_dazu(fe: TNLFeder, faktor: number, x: Float64Array) {
    //--------------------------------------------------------------------------------------------
    // x = x + faktor b
    for (let k = 0; k < fe.ieq.length; k++) {
        if (fe.ieq[k] >= 0) x[fe.ieq[k]] += faktor * fe.b[k];
    }
}

//------------------------------------------------------------------------------------------------
function normalkraft_anteil(fe: TNLFeder, u: Float64Array): number {
    //--------------------------------------------------------------------------------------------
    // aᵀ u: Normalkraft an der Feder aus den Verschiebungen (M-N-Interaktion)
    const a = fe.normalkraft!.a;
    let N = 0.0;
    for (let e = 0; e < u.length; e++) N += a[e] * u[e];
    return N;
}

// Nachgiebigkeit der Federn: X = A⁻¹ B, H = f Bᵀ X und E = D - f aᵀ X (Normalkraft aus den Pseudokräften)
interface TFederNachgiebigkeit { X: Float64Array[]; H: number[][]; E: number[][] }

//------------------------------------------------------------------------------------------------
function feder_nachgiebigkeit(federn: TNLFeder[], mitN: boolean[], neq: number, faktor: number,
    loesen: (x: Float64Array) => void): TFederNachgiebigkeit {
    //--------------------------------------------------------------------------------------------
    const X: Float64Array[] = [];
    for (const fe of federn) {
        const x = new Float64Array(neq);
        feder_dazu(fe, 1.0, x);
        loesen(x);
        X.push(x);
    }
    const H: number[][] = [];
    const E: number[][] = [];
    for (let i = 0; i < federn.length; i++) {
        const h_zeile: number[] = [];
        const e_zeile: number[] = [];
        for (let j = 0; j < federn.length; j++) {
            h_zeile.push(faktor * feder_mal_vektor(federn[i], X[j]));
            if (mitN[i]) {
                const d = federn[i].normalkraft!.d[j] ?? 0.0;
                e_zeile.push(d - faktor * normalkraft_anteil(federn[i], X[j]));
            }
        }
        H.push(h_zeile);
        E.push(e_zeile);
    }
    return { X: X, H: H, E: E };
}

//------------------------------------------------------------------------------------------------
function matrix_erweitert(A: number[][]): number[][] {
    //--------------------------------------------------------------------------------------------
    // eine Zeile und Spalte mit Nullen dazu
    const B = A.map((zeile) => [...zeile, 0.0]);
    B.push(new Array(A.length + 1).fill(0.0));
    return B;
}

//------------------------------------------------------------------------------------------------
function vektor_erweitert(x: number[] | null): number[] | null {
    //--------------------------------------------------------------------------------------------
    if (!x) return null;
    return [...x, 0.0];
}

//------------------------------------------------------------------------------------------------
function system_mit_stoss(sys: TDynSystem): TDynSystem {
    //--------------------------------------------------------------------------------------------
    // Tragwerk und Stoßkörper: letzte Gleichung = Weg y des Körpers, letzte Feder = Kontakt s = y - nᵀ u_k - g_0
    const stoss = sys.stoss!;
    const iy = sys.neq;
    const M = matrix_erweitert(sys.M);
    M[iy][iy] = stoss.eingabe.masse;
    const federn: TNLFeder[] = [];
    for (const fe of sys.federn) {
        if (fe.normalkraft) {
            const nk = fe.normalkraft;
            federn.push({ ...fe, normalkraft: { N0: nk.N0, a: [...nk.a, 0.0], d: nk.d, N_f: nk.N_f } });
        } else federn.push(fe);
    }
    federn.push({
        name: 'Stoß', art: 'N', ieq: [iy, ...stoss.ieq], b: [1.0, ...stoss.n.map((x) => -x)], c: 0.0,
        gesetz: new FederStoss(stoss.eingabe), sigma: 1.0, s0: -stoss.eingabe.abstand
    });
    return {
        ...sys, neq: iy + 1, M: M, K: matrix_erweitert(sys.K), C: sys.C ? matrix_erweitert(sys.C) : undefined,
        F: vektor_erweitert(sys.F), Mrx: vektor_erweitert(sys.Mrx), Mrz: vektor_erweitert(sys.Mrz),
        u0: vektor_erweitert(sys.u0), u_stat: vektor_erweitert(sys.u_stat), federn: federn
    };
}

//------------------------------------------------------------------------------------------------
function zeitschritt_kontakt(sys: TDynSystem): number {
    //--------------------------------------------------------------------------------------------
    // t_c/30 mit der Kontaktdauer t_c = π √(m_red/k) aus Körper und Knotenmasse. Bei einem fast masselosen Knoten bestimmt der
    // Körper die Dauer, seine kurze Eigenschwingung wird dann nicht mehr aufgelöst (m_red zählt mit mindestens m_s/100)
    const stoss = sys.stoss!;
    const m_s = stoss.eingabe.masse;
    let k = stoss_steilste(stoss.eingabe);
    if (stoss.eingabe.entlastung === 'plastisch') k = Math.max(k, stoss.eingabe.ke);
    let m_k = 0.0;
    let beweglich = false;
    for (let i = 0; i < stoss.ieq.length; i++) {
        if (stoss.ieq[i] < 0 || Math.abs(stoss.n[i]) < 1.0e-9) continue;
        beweglich = true;
        for (let j = 0; j < stoss.ieq.length; j++) {
            if (stoss.ieq[j] >= 0) m_k += stoss.n[i] * sys.M[stoss.ieq[i]][stoss.ieq[j]] * stoss.n[j];
        }
    }
    let m_red = m_s;
    if (beweglich) m_red = Math.max(m_s * m_k / (m_s + m_k), 0.01 * m_s);
    return Math.PI * Math.sqrt(m_red / k) / 30.0;
}

//------------------------------------------------------------------------------------------------
export interface TKritisch {
    //--------------------------------------------------------------------------------------------
    dt_cr: number;             // kritischer Zeitschritt der zentralen Differenzen in s
    dt_cr_ungedaempft: number; // ohne C
    gleichung: number;         // Freiheitsgrad mit dem größten Anteil an der höchsten Eigenform (neq = Stoßkörper)
    ohne_masse: number[];      // Freiheitsgrade ohne Masse, dann ist kein Zeitschritt klein genug
}

//------------------------------------------------------------------------------------------------
export function kritischer_zeitschritt(tragwerk: TDynSystem): TKritisch {
    //--------------------------------------------------------------------------------------------
    // Zentrale Differenzen sind stabil, solange 4 M - h² K - 2 h C positiv definit ist, für einen Einmassenschwinger also bis
    //   h = 2/ω (√(1 + ξ²) - ξ),   ohne Dämpfung bis h = 2/ω_max.
    // K mit der steilsten Steigung aller nichtlinearen Federn und des Kontakts: so gilt die Grenze in jedem Zustand. ω_max aus der
    // Vektoriteration liegt etwas unter dem genauen Wert, deshalb entscheidet die Zerlegung.
    let sys = tragwerk;
    if (tragwerk.stoss) sys = system_mit_stoss(tragwerk);
    const n = sys.neq;
    const M_zerlegt = new TProfilCholesky(sys.M, true);
    const ohne_masse: number[] = [];
    for (let i = 0; i < n; i++) {
        if (M_zerlegt.uebersprungen[i]) ohne_masse.push(i);
    }
    if (ohne_masse.length > 0) return { dt_cr: 0.0, dt_cr_ungedaempft: 0.0, gleichung: ohne_masse[0], ohne_masse: ohne_masse };

    const K_max = sys.K.map((zeile) => zeile.slice());
    for (const fe of sys.federn) {
        const dc = Math.max(0.0, fe.gesetz.steilste() - fe.c);
        for (let i = 0; i < fe.ieq.length; i++) {
            for (let j = 0; j < fe.ieq.length; j++) {
                if (fe.ieq[i] >= 0 && fe.ieq[j] >= 0) K_max[fe.ieq[i]][fe.ieq[j]] += dc * fe.b[i] * fe.b[j];
            }
        }
    }
    // P-Δ mit N(t): am steifsten ohne Druck, dann fällt der Anteil N_ref G in K weg
    for (const st of sys.pdelta ?? []) {
        for (let i = 0; i < st.ieq.length; i++) {
            for (let j = 0; j < st.ieq.length; j++) {
                if (st.ieq[i] >= 0 && st.ieq[j] >= 0) K_max[st.ieq[i]][st.ieq[j]] -= st.N_ref * st.G[i][j];
            }
        }
    }
    const form = new Float64Array(n);
    const omega = omega_max(zeilen_aus_matrix(K_max), M_zerlegt, n, form);
    if (!(omega > 0.0)) return { dt_cr: Infinity, dt_cr_ungedaempft: Infinity, gleichung: 0, ohne_masse: [] };
    let gleichung = 0;
    for (let i = 1; i < n; i++) {
        if (sys.M[i][i] * form[i] * form[i] > sys.M[gleichung][gleichung] * form[gleichung] * form[gleichung]) gleichung = i;
    }

    const stabil = (h: number, C: number[][] | undefined): boolean => {
        const A: number[][] = [];
        for (let i = 0; i < n; i++) {
            const zeile = new Array(n).fill(0.0);
            for (let j = 0; j < n; j++) {
                zeile[j] = 4.0 * sys.M[i][j] - h * h * K_max[i][j];
                if (C) zeile[j] -= 2.0 * h * C[i][j];
            }
            A.push(zeile);
        }
        return new TProfilCholesky(A).ok;
    };
    const grenze = (C: number[][] | undefined): number => {
        const oben = 2.0 / omega;
        if (stabil(oben * (1.0 - 1.0e-6), C)) return oben * (1.0 - 1.0e-6);
        let a = 0.0;
        let b = oben;
        for (let k = 0; k < 24; k++) {
            const mitte = 0.5 * (a + b);
            if (stabil(mitte, C)) a = mitte;
            else b = mitte;
        }
        return a;
    };
    const ungedaempft = grenze(undefined);
    let dt_cr = ungedaempft;
    if (sys.C) dt_cr = grenze(sys.C);
    return { dt_cr: dt_cr, dt_cr_ungedaempft: ungedaempft, gleichung: gleichung, ohne_masse: [] };
}

// Zerlegung von K* und Beiwerte für eine Schrittweite
interface TSchrittweite { c0: number; c1: number; zerlegung: TProfilCholesky; federn: TFederNachgiebigkeit }

//------------------------------------------------------------------------------------------------
class TKontaktverlauf {
    //--------------------------------------------------------------------------------------------
    // Kontakte des Stoßkörpers aus allen Rechenschritten: Beginn und Ende linear im Schritt interpoliert
    readonly gesetz: FederStoss;
    private readonly g: number;
    private readonly kontakte: TKontakt[] = [];
    private n_kontakte = 0;
    private aktuell: TKontakt | null = null;
    private t = -1.0;                        // Werte am Ende des letzten Schritts
    private s = 0.0;
    private F = 0.0;
    private v = 0.0;
    private grenze = 0.0;                    // Eindrückung, ab der Kontakt besteht
    private F_max = 0.0;
    private t_F_max = 0.0;
    private s_max = 0.0;
    private t_s_max = 0.0;

    constructor(gesetz: FederStoss, g: number) {
        this.gesetz = gesetz;
        this.g = g;
    }

    private beginnen(t0: number, v: number) {
        this.aktuell = { t0: t0, dauer: 0.0, F_max: 0.0, s_max: 0.0, impuls: 0.0, v_vor: v, v_nach: v, offen: false };
        this.n_kontakte++;
        if (this.kontakte.length < 200) this.kontakte.push(this.aktuell);
    }

    auswerten(t: number, s: number, v: number) {
        if (t <= this.t) return;             // Zeitpunkt schon ausgewertet
        const F = this.gesetz.kraft(s);
        const h = t - this.t;
        const erster = this.t < 0.0;
        if (F > 0.0 && !this.aktuell) {
            let t0 = t;
            let v0 = v;
            if (!erster) {
                let anteil = 0.0;
                if (s > this.s) anteil = Math.min(Math.max((this.grenze - this.s) / (s - this.s), 0.0), 1.0);
                t0 = this.t + anteil * h;
                v0 = this.v + this.g * anteil * h;
            }
            this.beginnen(t0, v0);
            this.aktuell!.impuls += 0.5 * F * (t - t0);
        } else if (F > 0.0 && this.aktuell) {
            this.aktuell.impuls += 0.5 * (this.F + F) * h;
        } else if (this.aktuell) {
            const grenze = this.gesetz.bleibend();
            let anteil = 1.0;
            if (s < this.s) anteil = Math.min(Math.max((this.s - grenze) / (this.s - s), 0.0), 1.0);
            this.aktuell.impuls += 0.5 * this.F * anteil * h;
            this.aktuell.dauer = this.t + anteil * h - this.aktuell.t0;
            this.aktuell.v_nach = v - this.g * (1.0 - anteil) * h;
            this.aktuell = null;
        }
        if (this.aktuell) {
            this.aktuell.F_max = Math.max(this.aktuell.F_max, F);
            this.aktuell.s_max = Math.max(this.aktuell.s_max, s);
        }
        if (F > this.F_max) {
            this.F_max = F;
            this.t_F_max = t;
        }
        if (s > this.s_max) {
            this.s_max = s;
            this.t_s_max = t;
        }
        this.t = t;
        this.s = s;
        this.F = F;
        this.v = v;
        this.grenze = this.gesetz.bleibend();
    }

    ergebnis(y: Float64Array, v: Float64Array, s: Float64Array, F: Float64Array, h: number, t_ende: number, v_ende: number): TStossLoesung {
        if (this.aktuell) {
            this.aktuell.offen = true;
            this.aktuell.dauer = t_ende - this.aktuell.t0;
            this.aktuell.v_nach = v_ende;
        }
        return {
            y: y, v: v, s: s, F: F, F_max: this.F_max, t_F_max: this.t_F_max, s_max: this.s_max, t_s_max: this.t_s_max,
            bleibend: this.gesetz.bleibend(), E_diss: this.gesetz.dissipiert(), h: h, kontakte: this.kontakte, n_kontakte: this.n_kontakte
        };
    }
}

//------------------------------------------------------------------------------------------------
export class DirekteIntegration implements Zeitintegrator {
    //--------------------------------------------------------------------------------------------
    // Newmark und HHT-α (implizit) sowie zentrale Differenzen (explizit). Anfangswerte, Federn, Stoßkörper, Energien und
    // Ausgabe sind gemeinsam, verschieden ist nur der einzelne Zeitschritt
    readonly name: string;

    constructor(private readonly p: TDirektParameter) {
        this.name = p.name;
    }

    rechnen(tragwerk: TDynSystem, t: Float64Array): TDynLoesung | string {
        const stoss = tragwerk.stoss;
        let sys = tragwerk;
        if (stoss) sys = system_mit_stoss(tragwerk);
        const neq = sys.neq;
        const nt = t.length;
        const dt = t[1] - t[0];
        const { alpha, beta, gamma, explizit, ausgabe_k } = this.p;
        const hinweise: string[] = [];
        const federn = sys.federn;
        const ns = federn.length;
        const nf = tragwerk.federn.length;          // davon Federn des Tragwerks, danach der Kontakt
        const iy = tragwerk.neq;                    // Gleichung des Stoßkörpers
        const satz = new TFederSatz(sys);

        const M = zeilen_aus_matrix(sys.M);
        const K = zeilen_aus_matrix(sys.K);
        const mit_C = sys.C !== undefined;
        const C = zeilen_aus_matrix(sys.C ?? []);

        // ---- Lastvektor F(t_i) = P f(t_i) - M r_x a_gx(t_i) - M r_z a_gz(t_i) -------------------
        const lastvektor = (i: number, F: Float64Array) => {
            F.fill(0.0);
            if (sys.F && sys.f) {
                for (let e = 0; e < neq; e++) F[e] += sys.F[e] * sys.f[i];
            }
            if (sys.Mrx && sys.agx) {
                for (let e = 0; e < neq; e++) F[e] -= sys.Mrx[e] * sys.agx[i];
            }
            if (sys.Mrz && sys.agz) {
                for (let e = 0; e < neq; e++) F[e] -= sys.Mrz[e] * sys.agz[i];
            }
            if (stoss) F[iy] += stoss.eingabe.masse * stoss.g;
        };

        // ---- wirksame Steifigkeit K* = M/(β h²) + (1+α) (γ/(β h) C + K), einmal je Schrittweite zerlegt --------
        const schrittweiten = new Map<number, TSchrittweite>();
        const schrittweite = (h: number): TSchrittweite | null => {
            const vorhanden = schrittweiten.get(h);
            if (vorhanden) return vorhanden;
            const c0 = 1.0 / (beta * h * h);
            const c1 = gamma / (beta * h);
            const K_stern = sys.K.map((zeile) => zeile.slice());
            for (let i = 0; i < neq; i++) {
                for (let j = 0; j < neq; j++) {
                    let s = (1.0 + alpha) * sys.K[i][j] + c0 * sys.M[i][j];
                    if (sys.C) s += (1.0 + alpha) * c1 * sys.C[i][j];
                    K_stern[i][j] = s;
                }
            }
            const zerlegung = new TProfilCholesky(K_stern);
            if (!zerlegung.ok) return null;
            const nachgiebigkeit = feder_nachgiebigkeit(federn, satz.mitN, neq, 1.0 + alpha, (x) => zerlegung.loesen(x));
            const neu: TSchrittweite = { c0: c0, c1: c1, zerlegung: zerlegung, federn: nachgiebigkeit };
            schrittweiten.set(h, neu);
            return neu;
        };
        if (!explizit && !schrittweite(dt)) return 'wirksame Steifigkeitsmatrix nicht positiv definit';
        const M_zerlegt = new TProfilCholesky(sys.M, true);
        if (explizit && M_zerlegt.uebersprungen.some((x) => x)) return 'Freiheitsgrade ohne Masse';

        // ---- Stabilitätsgrenze, wenn β < γ/2 (Newmark nur bedingt stabil) -------------------------
        if (!explizit && alpha === 0.0 && beta < 0.5 * gamma - 1.0e-12) {
            const w = omega_max(K, M_zerlegt, neq);
            const dt_cr = w > 0.0 ? 1.0 / (w * Math.sqrt(0.5 * gamma - beta)) : Infinity;
            hinweise.push('dt_cr=' + dt_cr);
        }

        // Federn zu den Verschiebungen x ohne Pseudokräfte: Verformungen und Kräfte im Gleichgewicht, danach ist
        // x = x - faktor X r. null = Newton ohne Lösung, x ist dann unverändert
        const federn_gleichgewicht = (x: Float64Array, nach: TFederNachgiebigkeit, faktor: number): { s: number[], r: number[] } | null => {
            const sh: number[] = [];
            const Nh: number[] = [];
            for (let j = 0; j < ns; j++) {
                sh.push(satz.s0[j] + feder_mal_vektor(federn[j], x));
                if (satz.mitN[j]) Nh.push(federn[j].normalkraft!.N0 + normalkraft_anteil(federn[j], x));
                else Nh.push(0.0);
            }
            const l = satz.loesen(sh, nach.H, Nh, nach.E);
            if (!l) return null;
            for (let j = 0; j < ns; j++) {
                const rj = faktor * l.r[j];
                if (rj === 0.0) continue;
                for (let e = 0; e < neq; e++) x[e] -= rj * nach.X[j][e];
            }
            return l;
        };

        // P-Δ mit N(t): Kräfte p und Normalkraftänderungen zum letzten berechneten Zustand
        const pdelta = sys.pdelta ?? [];
        const nichtlinear = ns > 0 || pdelta.length > 0;
        const p_delta = new Float64Array(neq);
        const dN = new Float64Array(pdelta.length);
        const x_basis = new Float64Array(neq);
        const x_vorher = new Float64Array(neq);
        const lastfaktor = (tz: number): number => {
            if (!sys.f) return 0.0;
            const i = Math.min(Math.max(Math.floor((tz - t[0]) / dt + 1.0e-9), 0), nt - 2);
            return sys.f[i] + (sys.f[i + 1] - sys.f[i]) * (tz - t[i]) / dt;
        };

        // Gleichgewicht mit Federn und P-Δ zu den Verschiebungen x ohne beide. loesen: x = A⁻¹ x wie in nach. p hängt von den
        // gesuchten Verschiebungen ab, darum Iteration; false = keine Lösung, der Zustand der Federn bleibt unverändert
        const nichtlinear_loesen = (x: Float64Array, nach: TFederNachgiebigkeit, faktor: number, tz: number,
            loesen: (x: Float64Array) => void): boolean => {
            satz.set_lastfaktor(lastfaktor(tz));
            if (pdelta.length === 0) {
                const l = federn_gleichgewicht(x, nach, faktor);
                if (!l) return false;
                satz.uebernehmen(l.s, l.r, tz);
                return true;
            }
            const f = lastfaktor(tz);
            x_basis.set(x);
            x_vorher.set(u);
            let r = satz.r;
            for (let it = 0; it < 60; it++) {
                pdelta_kraefte(pdelta, x_vorher, r, f, p_delta, dN);
                for (let e = 0; e < neq; e++) x[e] = -faktor * p_delta[e];
                loesen(x);
                for (let e = 0; e < neq; e++) x[e] += x_basis[e];
                let s = satz.s;
                if (ns > 0) {
                    const l = federn_gleichgewicht(x, nach, faktor);
                    if (!l) return false;
                    s = l.s;
                    r = l.r;
                }
                let groesste = 0.0;
                let unterschied = 0.0;
                for (let e = 0; e < neq; e++) {
                    groesste = Math.max(groesste, Math.abs(x[e]));
                    unterschied = Math.max(unterschied, Math.abs(x[e] - x_vorher[e]));
                }
                if (!Number.isFinite(groesste)) return false;
                if (unterschied <= 1.0e-11 * groesste) {
                    pdelta_kraefte(pdelta, x, r, f, p_delta, dN);
                    if (ns > 0) satz.uebernehmen(s, r, tz);
                    return true;
                }
                x_vorher.set(x);
            }
            return false;
        };

        // ---- Anfangswerte -----------------------------------------------------------------------
        const u = new Float64Array(neq);
        const v = new Float64Array(neq);
        const a = new Float64Array(neq);
        if (sys.u0) {
            for (let e = 0; e < neq; e++) u[e] = sys.u0[e];
        }
        if (stoss) v[iy] = stoss.eingabe.v0;
        const F_alt = new Float64Array(neq);
        const Ku = new Float64Array(neq);           // K u + B r + p: innere Kräfte
        const Cv = new Float64Array(neq);
        lastvektor(0, F_alt);

        // Freiheitsgrade ohne Masse folgen dem Gleichgewicht: u_f aus K_ff u_f = F_f - K_fm u_m - B_f r
        const frei: number[] = [];
        for (let e = 0; e < neq; e++) {
            if (M_zerlegt.uebersprungen[e]) frei.push(e);
        }
        let ff_loesen = (x: Float64Array) => { x.fill(0.0); };
        if (frei.length > 0) {
            const Kff = frei.map((zeile) => frei.map((spalte) => sys.K[zeile][spalte]));
            const zf = new TProfilCholesky(Kff);
            if (!zf.ok) return 'Steifigkeitsmatrix der Freiheitsgrade ohne Masse singulär';
            ff_loesen = (x: Float64Array) => {
                const xf = Float64Array.from(frei.map((e) => x[e]));
                zf.loesen(xf);
                x.fill(0.0);
                for (let k = 0; k < frei.length; k++) x[frei[k]] = xf[k];
            };
            for (const e of frei) u[e] = 0.0;
            mal_vektor(K, u, Ku);
            const uf = new Float64Array(neq);
            for (let e = 0; e < neq; e++) uf[e] = F_alt[e] - Ku[e];
            ff_loesen(uf);
            for (const e of frei) u[e] = uf[e];
        }
        if (nichtlinear) {
            const nach0 = feder_nachgiebigkeit(federn, satz.mitN, neq, 1.0, ff_loesen);
            if (!nichtlinear_loesen(u, nach0, 1.0, t[0], ff_loesen)) return 'keine Konvergenz bei t = 0';
        }
        const innere_kraefte = () => {
            mal_vektor(K, u, Ku);
            for (let j = 0; j < ns; j++) feder_dazu(federn[j], satz.r[j], Ku);
            if (pdelta.length > 0) {
                for (let e = 0; e < neq; e++) Ku[e] += p_delta[e];
            }
        };

        // Anfangsbeschleunigung M a = F - K u - B r (Tragwerk v = 0), ohne Masse a = 0
        innere_kraefte();
        for (let e = 0; e < neq; e++) a[e] = F_alt[e] - Ku[e];
        M_zerlegt.loesen(a);

        // ---- Energien der Federn (s, F im Sinn der Kennlinie) -------------------------------------
        // E_hyst = ∫F ds - (F² - F_a²)/(2c) ab t = 0; der Anteil (F - F_0)²/(2c) ist elastisch gespeichert, relativ zum
        // Ausgangszustand (s_0, F_0). Dessen Lasten bleiben stehen und leisten an bleibenden Verformungen die Arbeit
        // F_0 Δs_pl, sie gehört zu W.
        const federwerte: TFederwerte[] = [];
        let kontakt: TKontaktverlauf | null = null;
        if (stoss) kontakt = new TKontaktverlauf(federn[nf].gesetz as FederStoss, stoss.g);
        const F_0: number[] = [];                   // Federkraft im Ausgangszustand
        const F_a: number[] = [];                   // bei t = 0
        const F_f: number[] = [];                   // aktuell
        const s_f: number[] = [];
        const s_pl_a: number[] = [];                // bleibende Verformung gegenüber dem Ausgangszustand bei t = 0
        const W_f: number[] = [];
        const bleibend = (j: number) => s_f[j] - federn[j].sigma * satz.s0[j] - (F_f[j] - F_0[j]) / federn[j].c;
        const F_start = satz.kraefte_anfang();
        for (let j = 0; j < nf; j++) {
            const fe = federn[j];
            const F = fe.gesetz.kraft(fe.sigma * satz.s[j]);
            F_0.push(F_start[j]);
            F_a.push(F);
            F_f.push(F);
            s_f.push(fe.sigma * satz.s[j]);
            s_pl_a.push(bleibend(j));
            W_f.push(0.0);
            federwerte.push({ s: extrem_neu(), F: extrem_neu(), N: satz.mitN[j] ? extrem_neu() : null, E_hyst: 0.0 });
        }
        const federn_auswerten = (tz: number) => {
            for (let j = 0; j < nf; j++) {
                const fe = federn[j];
                const s_neu = fe.sigma * satz.s[j];
                const F_neu = fe.gesetz.kraft(s_neu);
                W_f[j] += 0.5 * (F_neu + F_f[j]) * (s_neu - s_f[j]);
                s_f[j] = s_neu;
                F_f[j] = F_neu;
                const w = federwerte[j];
                w.E_hyst = W_f[j] - (F_neu * F_neu - F_a[j] * F_a[j]) / (2.0 * fe.c);
                extrem_dazu(w.s, s_neu, tz);
                extrem_dazu(w.F, F_neu, tz);
                if (w.N) extrem_dazu(w.N, satz.N[j], tz);
            }
            kontakt?.auswerten(tz, satz.s[nf], v[iy]);
        };

        // ---- Ergebnisfelder ---------------------------------------------------------------------
        const n_aus = Math.floor((nt - 1) / ausgabe_k) + 1;
        const q: Float64Array[] = [];
        for (let e = 0; e < neq; e++) q.push(new Float64Array(n_aus));
        // Beschleunigung aus dem Gleichgewicht M a = F - K u - B r am Ende des Schritts: enthält die Dämpfungskräfte und bei HHT-α
        // den Unterschied zum gewichteten Gleichgewicht, damit sind die Stabendgrößen an jedem Knoten im Gleichgewicht
        const a_gl: Float64Array[] = [];
        for (let e = 0; e < tragwerk.neq; e++) a_gl.push(new Float64Array(n_aus));
        const rest_kraft = new Float64Array(neq);
        const dN_aus = pdelta.map(() => new Float64Array(n_aus));
        satz.speicher_anlegen(n_aus);
        const energie: TEnergie = {
            kin: new Float64Array(n_aus), el: new Float64Array(n_aus), daempfung: new Float64Array(n_aus),
            federn: ns > 0 ? new Float64Array(n_aus) : null, W: new Float64Array(n_aus), E0: 0.0, rest: 0.0
        };
        let y_v: Float64Array | null = null;         // Geschwindigkeit des Stoßkörpers
        if (stoss) y_v = new Float64Array(n_aus);
        const Mv = new Float64Array(neq);
        const K_linear = new Float64Array(neq);
        // Zentrale Differenzen: Für die Kontrolle zählt ½ v_{n-1/2}ᵀ M v_{n+1/2} = ½ v_nᵀ M v_n - h²/8 a_nᵀ M a_n, damit geht die
        // Bilanz linear genau auf. h_alt: letzter Zeitschritt, E_wechsel: Ausgleich beim Start und bei wechselnder Schrittweite
        const Ma = new Float64Array(neq);
        let h_alt = 0.0;
        let E_wechsel = 0.0;
        let W = 0.0;
        let E_d = 0.0;
        let E_max = 0.0;
        let rest_max = 0.0;
        const bilanz = (i: number) => {
            federn_auswerten(t[i]);
            mal_vektor(M, v, Mv);
            const E_kin = 0.5 * skalarprodukt(v, Mv);
            let E_el = 0.0;
            let E_hyst = 0.0;
            let W_ges = W;
            if (ns === 0 && pdelta.length === 0) {
                E_el = 0.5 * skalarprodukt(u, Ku);
            } else {
                // Tragwerk ohne die Federn, dazu die Federn mit ihrer elastischen Energie
                mal_vektor(K, u, K_linear);
                E_el = 0.5 * skalarprodukt(u, K_linear);
                for (let j = 0; j < nf; j++) {
                    const c = federn[j].c;
                    const ds = satz.s[j] - satz.s0[j];
                    const dF = F_f[j] - F_0[j];
                    E_el += 0.5 * dF * dF / c - 0.5 * c * ds * ds;
                    E_hyst += federwerte[j].E_hyst;
                    W_ges += F_0[j] * (bleibend(j) - s_pl_a[j]);
                }
                if (kontakt) {
                    E_el += kontakt.gesetz.gespeichert(satz.s[nf]);
                    E_hyst += kontakt.gesetz.dissipiert();
                }
            }
            if (i === 0) energie.E0 = E_el + E_kin;
            E_max = Math.max(E_max, E_kin + E_el, Math.abs(W_ges), E_d, E_hyst);
            let E_versatz = 0.0;
            if (explizit) {
                mal_vektor(M, a, Ma);
                E_versatz = E_wechsel - h_alt * h_alt / 8.0 * skalarprodukt(a, Ma);
            }
            rest_max = Math.max(rest_max, Math.abs(energie.E0 + W_ges - E_kin - E_versatz - E_el - E_d - E_hyst));
            if (i % ausgabe_k === 0) {
                const k = i / ausgabe_k;
                for (let e = 0; e < neq; e++) q[e][k] = u[e];
                for (let e = 0; e < neq; e++) rest_kraft[e] = F_alt[e] - Ku[e];
                M_zerlegt.loesen(rest_kraft);
                for (let e = 0; e < tragwerk.neq; e++) a_gl[e][k] = rest_kraft[e];
                for (let j = 0; j < pdelta.length; j++) dN_aus[j][k] = dN[j];
                satz.speichern(k);
                if (y_v) y_v[k] = v[iy];
                energie.kin[k] = E_kin;
                energie.el[k] = E_el;
                energie.daempfung[k] = E_d;
                if (energie.federn) energie.federn[k] = E_hyst;
                energie.W[k] = W_ges;
            }
        };
        bilanz(0);

        // ---- Zeitschritte -----------------------------------------------------------------------
        const faktor_a = 0.5 / beta - 1.0;
        const faktor_Cv = gamma / beta - 1.0;
        const hilf = new Float64Array(neq);
        const M_hilf = new Float64Array(neq);
        const C_hilf = new Float64Array(neq);
        const x = new Float64Array(neq);
        const Cv_alt = new Float64Array(neq);
        const p_alt = new Float64Array(neq);
        let geteilt = 0;

        // Arbeit der Abtriebskräfte p aus der Änderung der Normalkraft, zählt wie eine äußere Kraft (hilf = Δu)
        const arbeit_pdelta = (): number => {
            let summe = 0.0;
            if (pdelta.length > 0) {
                for (let e = 0; e < neq; e++) summe -= 0.5 * (p_alt[e] + p_delta[e]) * hilf[e];
            }
            return summe;
        };

        // Starre Lager mit Ausfall: Aufsetzen als plastischer Stoß. Die Geschwindigkeit der Lagerknoten springt auf null, die der
        // übrigen Freiheitsgrade über die Massenmatrix mit: v = v - M⁻¹ B (Bᵀ M⁻¹ B)⁻¹ Bᵀ v. Danach kommen Beschleunigung und
        // Lagerkraft aus dem Gleichgewicht mit festgehaltenen Lagerknoten. Freiheitsgrade ohne Masse haben keinen Stoß.
        const kontakte: { feder: number, ieq: number, richtung: number, M_inv: Float64Array }[] = [];
        for (let j = 0; j < nf; j++) {
            const richtung = federn[j].starr;
            const ieq = federn[j].ieq[0];
            if (!richtung || ieq < 0 || M_zerlegt.uebersprungen[ieq]) continue;
            const M_inv = new Float64Array(neq);
            M_inv[ieq] = 1.0;
            M_zerlegt.loesen(M_inv);
            kontakte.push({ feder: j, ieq: ieq, richtung: richtung, M_inv: M_inv });
        }
        const geschlossen = (j: number) => !federn[j].gesetz.ist_ausgefallen();
        let war_zu = kontakte.map((k) => geschlossen(k.feder));
        // löst (Bᵀ M⁻¹ B) x = Bᵀ w für die Lager der Liste
        const lager_loesen = (liste: typeof kontakte, w: Float64Array): number[] => {
            const A = liste.map((zeile) => liste.map((spalte) => spalte.M_inv[zeile.ieq]));
            const x = liste.map((k) => w[k.ieq]);
            if (liste.length > 0) gauss(liste.length, A, x);
            return x;
        };
        const aufsetzen = (tz: number) => {
            if (kontakte.length === 0) return;
            const ist_zu = kontakte.map((k) => geschlossen(k.feder));
            const neu_zu = ist_zu.some((zu, i) => zu && !war_zu[i]);
            war_zu = ist_zu;
            if (!neu_zu) return;
            let liste = kontakte.filter((_, i) => ist_zu[i]);

            // Arbeit des Kraftstoßes in diesem Zeitschritt
            for (const k of liste) {
                const j = k.feder;
                const F = federn[j].gesetz.kraft(satz.s[j]);
                W_f[j] += 0.5 * (F + F_f[j]) * (satz.s[j] - s_f[j]);
                Ku[k.ieq] -= F;                                // bleibt: innere Kräfte ohne diese Lager
            }
            // Geschwindigkeiten nach dem Stoß, die verlorene Bewegungsenergie zählt zum Lager
            mal_vektor(M, v, Mv);
            const E_vor = 0.5 * skalarprodukt(v, Mv);
            const stoss_lager = lager_loesen(liste, v);
            liste.forEach((k, i) => {
                for (let e = 0; e < neq; e++) v[e] -= stoss_lager[i] * k.M_inv[e];
            });
            mal_vektor(M, v, Mv);
            W_f[liste[0].feder] += E_vor - 0.5 * skalarprodukt(v, Mv);
            if (mit_C) mal_vektor(C, v, Cv);

            // Beschleunigung und Lagerkräfte F: M a = P - C v - K u - B F mit a = 0 an den Lagern. Käme Zug heraus, bleibt das Lager offen
            const g = new Float64Array(neq);
            for (let e = 0; e < neq; e++) g[e] = F_alt[e] - Cv[e] - Ku[e];
            M_zerlegt.loesen(g);
            let kraft: number[] = [];
            for (;;) {
                kraft = lager_loesen(liste, g);
                const bleibt = liste.filter((k, i) => kraft[i] * k.richtung <= 0.0);
                if (bleibt.length === liste.length) break;
                liste = bleibt;
            }
            a.set(g);
            liste.forEach((k, i) => {
                for (let e = 0; e < neq; e++) a[e] -= kraft[i] * k.M_inv[e];
            });

            // Federn der Lager auf die neuen Kräfte einstellen
            kontakte.forEach((k, i) => {
                if (!ist_zu[i]) return;
                const nr = liste.indexOf(k);
                const j = k.feder;
                let s = k.richtung * 1.0e-15;                  // offen
                if (nr >= 0) s = kraft[nr] / federn[j].c;
                u[k.ieq] = s - satz.s0[j];
                satz.feder_setzen(j, s, tz);
            });
            for (const k of kontakte) {
                s_f[k.feder] = satz.s[k.feder];
                F_f[k.feder] = federn[k.feder].gesetz.kraft(satz.s[k.feder]);
            }
            war_zu = kontakte.map((k) => geschlossen(k.feder));
            innere_kraefte();
        };

        // ein Schritt von tA nach tA + h mit der Last F_neu am Ende (dazwischen linear)
        const schritt = (F_neu: Float64Array, tA: number, h: number, stufe: number): string => {
            const w = schrittweite(h);
            if (!w) return 'wirksame Steifigkeitsmatrix nicht positiv definit';
            const { c0, c1 } = w;
            const faktor_v = 1.0 / (beta * h);
            const faktor_Ca = h * (0.5 * gamma / beta - 1.0);

            // rechte Seite
            for (let e = 0; e < neq; e++) hilf[e] = c0 * u[e] + faktor_v * v[e] + faktor_a * a[e];
            mal_vektor(M, hilf, M_hilf);
            if (mit_C) {
                for (let e = 0; e < neq; e++) hilf[e] = c1 * u[e] + faktor_Cv * v[e] + faktor_Ca * a[e];
                mal_vektor(C, hilf, C_hilf);
            }
            for (let e = 0; e < neq; e++) {
                x[e] = (1.0 + alpha) * (F_neu[e] + C_hilf[e]) - alpha * (F_alt[e] - Cv[e] - Ku[e]) + M_hilf[e];
            }
            w.zerlegung.loesen(x);
            if (!Number.isFinite(skalarprodukt(x, x))) return 'instabil';

            p_alt.set(p_delta);
            if (nichtlinear && !nichtlinear_loesen(x, w.federn, 1.0 + alpha, tA + h, (y) => w.zerlegung.loesen(y))) {
                p_delta.set(p_alt);
                if (stufe >= 6) return 'keine Konvergenz bei t = ' + (tA + h).toFixed(4) + ' s';
                if (stufe === 0) geteilt++;
                const F_mitte = new Float64Array(neq);
                for (let e = 0; e < neq; e++) F_mitte[e] = 0.5 * (F_alt[e] + F_neu[e]);
                const fehler = schritt(F_mitte, tA, 0.5 * h, stufe + 1);
                if (fehler !== '') return fehler;
                return schritt(F_neu, tA + 0.5 * h, 0.5 * h, stufe + 1);
            }

            // neuer Zustand, Arbeiten nach der Trapezregel
            let dW = 0.0;
            for (let e = 0; e < neq; e++) {
                const du = x[e] - u[e];
                const a_neu = c0 * (du - h * v[e]) - faktor_a * a[e];
                v[e] += h * ((1.0 - gamma) * a[e] + gamma * a_neu);
                a[e] = a_neu;
                u[e] = x[e];
                hilf[e] = du;
                dW += 0.5 * (F_alt[e] + F_neu[e]) * du;
            }
            W += dW + arbeit_pdelta();
            innere_kraefte();
            if (mit_C) {
                Cv_alt.set(Cv);
                mal_vektor(C, v, Cv);
                for (let e = 0; e < neq; e++) E_d += 0.5 * (Cv_alt[e] + Cv[e]) * hilf[e];
            }
            F_alt.set(F_neu);
            aufsetzen(tA + h);
            if (stufe > 0) federn_auswerten(tA + h);
            return '';
        };

        // dasselbe mit zentralen Differenzen
        const v_halb = v.slice();                   // Geschwindigkeit in der Mitte des letzten Schritts
        const null_loesen = (y: Float64Array) => { y.fill(0.0); };
        const federn_direkt = feder_nachgiebigkeit(federn, satz.mitN, neq, 1.0, null_loesen);
        const schritt_explizit = (F_neu: Float64Array, tA: number, h: number): string => {
            if (h !== h_alt) {
                mal_vektor(M, a, Ma);
                E_wechsel += (h * h - h_alt * h_alt) / 8.0 * skalarprodukt(a, Ma);
            }
            for (let e = 0; e < neq; e++) {
                v_halb[e] += 0.5 * (h_alt + h) * a[e];
                hilf[e] = h * v_halb[e];
                x[e] = u[e] + hilf[e];
            }
            h_alt = h;
            if (!Number.isFinite(skalarprodukt(x, x))) return 'instabil';
            p_alt.set(p_delta);
            if (nichtlinear && !nichtlinear_loesen(x, federn_direkt, 1.0, tA + h, null_loesen)) return 'keine Konvergenz bei t = ' + (tA + h).toFixed(4) + ' s';

            let dW = 0.0;
            for (let e = 0; e < neq; e++) {
                dW += 0.5 * (F_alt[e] + F_neu[e]) * hilf[e];
                u[e] = x[e];
            }
            W += dW + arbeit_pdelta();
            innere_kraefte();
            if (mit_C) {
                Cv_alt.set(Cv);
                mal_vektor(C, v_halb, Cv);
                for (let e = 0; e < neq; e++) E_d += 0.5 * (Cv_alt[e] + Cv[e]) * hilf[e];
            }
            for (let e = 0; e < neq; e++) a[e] = F_neu[e] - Ku[e] - Cv[e];
            M_zerlegt.loesen(a);
            for (let e = 0; e < neq; e++) v[e] = v_halb[e] + 0.5 * h * a[e];
            F_alt.set(F_neu);
            return '';
        };
        const weiter = (F_neu: Float64Array, tA: number, h: number): string => {
            if (explizit) return schritt_explizit(F_neu, tA, h);
            return schritt(F_neu, tA, h, 0);
        };

        // Stoßkörper: Teilung des Zeitschritts bei Kontakt und Vorhersage, ob er im nächsten Schritt möglich ist
        let n_teil = 1;
        if (stoss) n_teil = Math.max(1, Math.ceil(dt / zeitschritt_kontakt(sys) - 1.0e-9));
        const max_teilschritte = 5000000;
        let n_teilschritte = 0;
        const kontakt_moeglich = (): boolean => {
            const fe = federn[nf];
            const weg = dt * Math.abs(feder_mal_vektor(fe, v)) + 0.5 * dt * dt * Math.abs(feder_mal_vektor(fe, a));
            return satz.s[nf] + 1.5 * weg > kontakt!.gesetz.bleibend();
        };

        const F_ende = new Float64Array(neq);
        const F_anfang = new Float64Array(neq);
        const F_teil = new Float64Array(neq);
        for (let i = 1; i < nt; i++) {
            lastvektor(i, F_ende);
            let n = 1;
            if (n_teil > 1 && kontakt_moeglich()) n = n_teil;
            if (n === 1) {
                const fehler = weiter(F_ende, t[i - 1], dt);
                if (fehler !== '') return fehler;
            } else {
                n_teilschritte += n;
                if (n_teilschritte > max_teilschritte) return 'zu viele Zeitschritte bei Kontakt';
                F_anfang.set(F_alt);
                for (let k = 1; k <= n; k++) {
                    for (let e = 0; e < neq; e++) F_teil[e] = F_anfang[e] + (F_ende[e] - F_anfang[e]) * k / n;
                    const fehler = weiter(F_teil, t[i - 1] + (k - 1) * dt / n, dt / n);
                    if (fehler !== '') return fehler;
                    if (k < n) federn_auswerten(t[i - 1] + k * dt / n);
                }
            }
            bilanz(i);
        }
        if (E_max > 0.0) energie.rest = rest_max / E_max;

        const formen: number[][] = [];
        for (let e = 0; e < tragwerk.neq; e++) {
            const form = new Array(tragwerk.neq).fill(0.0);
            form[e] = 1.0;
            formen.push(form);
        }
        // der Kontakt ist die letzte Feder und kommt getrennt zurück
        const fed = satz.ergebnis();
        let stoss_loesung: TStossLoesung | undefined = undefined;
        if (kontakt) stoss_loesung = kontakt.ergebnis(q[iy], y_v!, fed.s[nf], fed.F[nf], dt / n_teil, t[nt - 1], v[iy]);
        return {
            formen: formen, q: q.slice(0, tragwerk.neq), a: a_gl, r: fed.r.slice(0, nf), s: fed.s.slice(0, nf), F: fed.F.slice(0, nf),
            N: fed.N.slice(0, nf), Fy: fed.Fy.slice(0, nf), ereignisse: fed.ereignisse,
            zustand: { liste: fed.zustand.liste, index: fed.zustand.index.slice(0, nf) }, stoss: stoss_loesung, omega: sys.eigen.omega.slice(), xi: [], n_eigen: sys.eigen.phi.length,
            n_statisch: frei.length, teilschritte: geteilt, hinweise: hinweise, energie: energie, federwerte: federwerte,
            dN: dN_aus
        };
    }
}

//------------------------------------------------------------------------------------------------
export function daempfungsmatrix_modal(Mphi: number[][], m: number[], omega: number[], xi: number[]): number[][] {
    //--------------------------------------------------------------------------------------------
    // C = Σ 2 ξ_n ω_n / m_n (M φ_n)(M φ_n)ᵀ: Dämpfungsgrad ξ_n in den gerechneten Eigenformen, die übrigen sind
    // ungedämpft
    const neq = Mphi[0].length;
    const C: number[][] = [];
    for (let i = 0; i < neq; i++) C.push(new Array(neq).fill(0.0));
    for (let n = 0; n < Mphi.length; n++) {
        const faktor = 2.0 * xi[n] * omega[n] / m[n];
        for (let i = 0; i < neq; i++) {
            const zeile = C[i];
            const c = faktor * Mphi[n][i];
            if (c === 0.0) continue;
            for (let j = 0; j < neq; j++) zeile[j] += c * Mphi[n][j];
        }
    }
    return C;
}

//------------------------------------------------------------------------------------------------
export function daempfungsmatrix_rayleigh(M: number[][], K: number[][], a0: number, a1: number): number[][] {
    //--------------------------------------------------------------------------------------------
    // C = a0 M + a1 K
    const C: number[][] = [];
    for (let i = 0; i < M.length; i++) {
        const zeile = new Array(M.length).fill(0.0);
        for (let j = 0; j < M.length; j++) zeile[j] = a0 * M[i][j] + a1 * K[i][j];
        C.push(zeile);
    }
    return C;
}

//------------------------------------------------------------------------------------------------
export function steifigkeit_ohne_federn(K: number[][], federn: TNLFeder[]): number[][] {
    //--------------------------------------------------------------------------------------------
    // K ohne die nichtlinearen Federn (Anteile b c bᵀ) für den steifigkeitsproportionalen Teil der Dämpfung: sonst wirkten in
    // einem fließenden Gelenk Dämpfungsmomente über der Fließgrenze
    const Kd = K.map((zeile) => zeile.slice());
    for (const fe of federn) {
        for (let i = 0; i < fe.ieq.length; i++) {
            for (let j = 0; j < fe.ieq.length; j++) {
                if (fe.ieq[i] >= 0 && fe.ieq[j] >= 0) Kd[fe.ieq[i]][fe.ieq[j]] -= fe.c * fe.b[i] * fe.b[j];
            }
        }
    }
    return Kd;
}

//------------------------------------------------------------------------------------------------
export function daempfungsgrade(C: number[][], phi: number[][], m: number[], omega: number[]): number[] {
    //--------------------------------------------------------------------------------------------
    // Dämpfungsgrad ξ_n = φ_nᵀ C φ_n / (2 ω_n m_n) je Eigenform
    const xi: number[] = [];
    for (let n = 0; n < phi.length; n++) {
        let summe = 0.0;
        for (let i = 0; i < C.length; i++) {
            let zeile = 0.0;
            for (let j = 0; j < C.length; j++) zeile += C[i][j] * phi[n][j];
            summe += phi[n][i] * zeile;
        }
        xi.push(summe / (2.0 * omega[n] * m[n]));
    }
    return xi;
}
