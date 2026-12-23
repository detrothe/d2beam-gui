// Zeitintegration am vollen System (Entwurf doku/entwurf/zeitintegration_entwurf.md)
//
// Stufe 1: implizite Verfahren nach Newmark und Hilber-Hughes-Taylor (HHT-α), linear:
//   M a_{n+1} + (1+α) (C v_{n+1} + K u_{n+1} - F_{n+1}) - α (C v_n + K u_n - F_n) = 0
//   u_{n+1} = u_n + h v_n + h² ((1/2 - β) a_n + β a_{n+1}),   v_{n+1} = v_n + h ((1 - γ) a_n + γ a_{n+1})
// Mit α = 0 ist das Newmark mit frei wählbarem β und γ, bei HHT-α folgen β = (1-α)²/4 und γ = (1-2α)/2.
//
// Die Lösung kommt wie beim modalen Verfahren als „Koordinaten mal Formen“ zurück. Die Koordinaten sind hier die
// Verschiebungen der Freiheitsgrade selbst, die Formen Einheitsvektoren.
//
// Keine Importe aus rechnen oder cad.

import type { TDynSystem, TDynLoesung, Zeitintegrator } from './zv_integration';
import type { TEnergie } from './zeitverlauf';

//------------------------------------------------------------------------------------------------
export interface TDirektParameter {
    //--------------------------------------------------------------------------------------------
    name: string;              // Text für die Ausgabe
    alpha: number;             // HHT-α, -1/3 <= α <= 0
    beta: number;
    gamma: number;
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
function omega_max(K: TZeilen, M: TProfilCholesky, n: number): number {
    //--------------------------------------------------------------------------------------------
    // größte Eigenkreisfrequenz aus der Vektoriteration mit M⁻¹ K; unendlich bei Freiheitsgraden ohne Masse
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
    return Math.sqrt(lambda);
}

//------------------------------------------------------------------------------------------------
export class NewmarkHHT implements Zeitintegrator {
    //--------------------------------------------------------------------------------------------
    readonly name: string;

    constructor(private readonly p: TDirektParameter) {
        this.name = p.name;
    }

    rechnen(sys: TDynSystem, t: Float64Array): TDynLoesung | string {
        if (sys.federn.length > 0) return 'nichtlineare Federn gehen mit diesem Verfahren noch nicht';
        const neq = sys.neq;
        const nt = t.length;
        const h = t[1] - t[0];
        const { alpha, beta, gamma, ausgabe_k } = this.p;
        const hinweise: string[] = [];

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
        };

        // ---- wirksame Steifigkeit K* = M/(β h²) + (1+α) (γ/(β h) C + K), einmal zerlegt ---------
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
        if (!zerlegung.ok) return 'wirksame Steifigkeitsmatrix nicht positiv definit';
        const M_zerlegt = new TProfilCholesky(sys.M, true);

        // ---- Stabilitätsgrenze, wenn β < γ/2 (Newmark nur bedingt stabil) -------------------------
        if (alpha === 0.0 && beta < 0.5 * gamma - 1.0e-12) {
            const w = omega_max(K, M_zerlegt, neq);
            const dt_cr = w > 0.0 ? 1.0 / (w * Math.sqrt(0.5 * gamma - beta)) : Infinity;
            hinweise.push('dt_cr=' + dt_cr);
        }

        // ---- Anfangswerte -----------------------------------------------------------------------
        const u = new Float64Array(neq);
        const v = new Float64Array(neq);
        const a = new Float64Array(neq);
        if (sys.u0) {
            for (let e = 0; e < neq; e++) u[e] = sys.u0[e];
        }
        const F_alt = new Float64Array(neq);
        const F_neu = new Float64Array(neq);
        const Ku = new Float64Array(neq);
        const Cv = new Float64Array(neq);
        lastvektor(0, F_alt);

        // Freiheitsgrade ohne Masse folgen dem Gleichgewicht: u_f aus K_ff u_f = F_f - K_fm u_m
        const frei: number[] = [];
        for (let e = 0; e < neq; e++) {
            if (M_zerlegt.uebersprungen[e]) frei.push(e);
        }
        if (frei.length > 0) {
            const Kff = frei.map((zeile) => frei.map((spalte) => sys.K[zeile][spalte]));
            for (const e of frei) u[e] = 0.0;
            mal_vektor(K, u, Ku);
            const uf = Float64Array.from(frei.map((e) => F_alt[e] - Ku[e]));
            const zf = new TProfilCholesky(Kff);
            if (!zf.ok) return 'Steifigkeitsmatrix der Freiheitsgrade ohne Masse singulär';
            zf.loesen(uf);
            for (let k = 0; k < frei.length; k++) u[frei[k]] = uf[k];
        }

        // Anfangsbeschleunigung M a = F - K u (v = 0), ohne Masse a = 0
        mal_vektor(K, u, Ku);
        for (let e = 0; e < neq; e++) a[e] = F_alt[e] - Ku[e];
        M_zerlegt.loesen(a);

        // ---- Ergebnisfelder ---------------------------------------------------------------------
        const n_aus = Math.floor((nt - 1) / ausgabe_k) + 1;
        const q: Float64Array[] = [];
        for (let e = 0; e < neq; e++) q.push(new Float64Array(n_aus));
        const energie: TEnergie = {
            kin: new Float64Array(n_aus), el: new Float64Array(n_aus), daempfung: new Float64Array(n_aus),
            W: new Float64Array(n_aus), E0: 0.5 * skalarprodukt(u, Ku), rest: 0.0
        };
        const Mv = new Float64Array(neq);
        let W = 0.0;
        let E_d = 0.0;
        let E_max = 0.0;
        let rest_max = 0.0;
        const bilanz = (i: number) => {
            mal_vektor(M, v, Mv);
            const E_kin = 0.5 * skalarprodukt(v, Mv);
            const E_el = 0.5 * skalarprodukt(u, Ku);
            E_max = Math.max(E_max, E_kin + E_el, Math.abs(W), E_d);
            rest_max = Math.max(rest_max, Math.abs(energie.E0 + W - E_kin - E_el - E_d));
            if (i % ausgabe_k === 0) {
                const k = i / ausgabe_k;
                for (let e = 0; e < neq; e++) q[e][k] = u[e];
                energie.kin[k] = E_kin;
                energie.el[k] = E_el;
                energie.daempfung[k] = E_d;
                energie.W[k] = W;
            }
        };
        bilanz(0);

        // ---- Zeitschritte -----------------------------------------------------------------------
        const faktor_v = 1.0 / (beta * h);
        const faktor_a = 0.5 / beta - 1.0;
        const faktor_Cv = gamma / beta - 1.0;
        const faktor_Ca = h * (0.5 * gamma / beta - 1.0);
        const hilf = new Float64Array(neq);
        const M_hilf = new Float64Array(neq);
        const C_hilf = new Float64Array(neq);
        const x = new Float64Array(neq);
        const Cv_alt = new Float64Array(neq);
        for (let i = 1; i < nt; i++) {
            lastvektor(i, F_neu);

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
            zerlegung.loesen(x);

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
            W += dW;
            if (!Number.isFinite(W + u[0])) return 'instabil';
            mal_vektor(K, u, Ku);
            if (mit_C) {
                Cv_alt.set(Cv);
                mal_vektor(C, v, Cv);
                for (let e = 0; e < neq; e++) E_d += 0.5 * (Cv_alt[e] + Cv[e]) * hilf[e];
            }
            F_alt.set(F_neu);
            bilanz(i);
        }
        if (E_max > 0.0) energie.rest = rest_max / E_max;

        const formen: number[][] = [];
        for (let e = 0; e < neq; e++) {
            const form = new Array(neq).fill(0.0);
            form[e] = 1.0;
            formen.push(form);
        }
        return {
            formen: formen, q: q, r: [], s: [], F: [], N: [], Fy: [], zustand: { liste: [], index: [] },
            omega: sys.eigen.omega.slice(), xi: [], n_eigen: sys.eigen.phi.length, n_statisch: frei.length,
            teilschritte: 0, ereignisse: [], hinweise: hinweise, energie: energie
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
