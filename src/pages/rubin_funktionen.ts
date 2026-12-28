// Exakte Lösung des geraden Stabes mit konstanten Werten nach H. Rubin (Theorie-Handbuch 11.6, Entwurf
// doku/entwurf/rubinstab_entwurf.md): Theorie II. Ordnung mit Normalkraft N (Zug positiv), Bettung k0, Schubbettung k1 und
// Schubverformung S = 1/GA_s. Nur Formeln, ohne Bezug auf die App.
//
// Zustand z = [w, β, M, T] mit w' = β + S·Q, β' = −M/EI − κ, M' = Q = T + D·w' + m, T' = k0·w − q, D = −N − k1.
// Die Verdrehung φ des Elements ist −β. T enthält die Anteile N·w' und k1·w'.
//
// Alle Größen sind Reihen in den Funktionen b_j = Σ α_t · a_{j+2t}, a_j = x^j/j!. Eine Last mit dem Verlauf a_j(x) wirkt wie die
// passende Spalte der Übertragungsmatrix, in der jeder Index von b um j + 1 erhöht ist (Faltung von a_l mit a_j ist a_{l+j+1}).

export interface TRubinWerte {
    EI: number;
    S: number;              // 1/GA_s, 0 = schubstarr
    N: number;              // Normalkraft, Zug positiv
    k0: number;
    k1: number;
}

// Lasten eines Stabes bzw. Stabteils, Verläufe als Beiwerte der a_j (Ableitungen am Anfang)
export interface TRubinLast {
    q: number[];                                        // Querlast
    m: number[];                                        // Streckenmoment, M' = Q
    kappa: number;                                      // eingeprägte Krümmung (Temperatur)
    einzel: { x: number; P: number; M: number }[];      // Einzellast und Moment an der Stelle x
}

// Lösung eines Stabes: Zustand am Anfang jedes Teils, damit lässt sich jede Stelle auswerten
export interface TRubinLoesung {
    werte: TRubinWerte;
    laenge: number;                                     // Länge eines Teils
    anfang: number[][];                                 // z am Anfang jedes Teils
    lasten: TRubinLast[];                               // Lasten jedes Teils
}

const J_MAX = 6;                    // höchster gebrauchter Index: b_3 mit Verschiebung 3 (Streckenmoment quadratisch)
const ROH_L_MAX = 8.0;              // größtes ρ·l eines Teils, darüber heben sich in den Reihen große Zahlen auf
const SCHUB_GRENZE = 0.99;          // Druckkraft D höchstens 0,99·GA_s
export const RUBIN_VIELE = 1000000; // Anzahl der Knicklasten an der Schubgrenze

//------------------------------------------------------------------------------------------------
export function rubin_leere_last(): TRubinLast {
    return { q: [0.0, 0.0], m: [0.0, 0.0, 0.0], kappa: 0.0, einzel: [] };
}

//------------------------------------------------------------------------------------------------
// true: die Druckkraft erreicht fast die Schubsteifigkeit GA_s, es gibt keine brauchbare Lösung (Schubknicken)
export function rubin_schub_versagt(w: TRubinWerte): boolean {
    const D = -w.N - w.k1;
    return D * w.S >= SCHUB_GRENZE;
}

//------------------------------------------------------------------------------------------------
function beiwerte(w: TRubinWerte) {
    let D = -w.N - w.k1;
    if (D * w.S > SCHUB_GRENZE) D = SCHUB_GRENZE / w.S;     // damit die Iteration nicht mit Unendlich endet
    const g = 1.0 / (1.0 - D * w.S);
    const K1 = g * (w.k0 * w.S - D / w.EI);
    const K2 = -g * w.k0 / w.EI;
    return { D, g, K1, K2 };
}

//------------------------------------------------------------------------------------------------
// Anzahl gleich langer Teile, damit die Reihen genau bleiben. ρ² = größter Betrag der Wurzeln von r⁴ = K1·r² + K2
export function rubin_anzahl_teile(w: TRubinWerte, L: number): number {
    const { K1, K2 } = beiwerte(w);
    const rho2 = Math.abs(K1) / 2.0 + Math.sqrt(K1 * K1 / 4.0 + Math.abs(K2));
    const n = Math.ceil(Math.sqrt(rho2) * L / ROH_L_MAX);
    return Math.max(1, n);
}

//------------------------------------------------------------------------------------------------
// b_0 … b_6 an der Stelle x: die vier höchsten aus der Reihe, die übrigen aus b_j = a_j + K1·b_{j+2} + K2·b_{j+4}
export function rubin_b(K1: number, K2: number, x: number): number[] {
    const a: number[] = [1.0];
    for (let j = 1; j <= J_MAX; j++) a.push(a[j - 1] * x / j);

    const b: number[] = new Array(J_MAX + 1).fill(0.0);
    for (let j = J_MAX; j > J_MAX - 4; j--) {
        let alpha_vor = 0.0;
        let alpha = 1.0;
        let potenz = a[j];                              // a_{j+2t}
        let summe = potenz;
        let klein = 0;                                  // zwei kleine Glieder hintereinander: fertig
        for (let t = 1; t <= 200 && klein < 2; t++) {
            const alpha_neu = K1 * alpha + K2 * alpha_vor;
            alpha_vor = alpha;
            alpha = alpha_neu;
            potenz *= x * x / ((j + 2 * t - 1) * (j + 2 * t));
            const glied = alpha * potenz;
            summe += glied;
            if (Math.abs(glied) <= 1.0e-17 * Math.abs(summe)) klein++;
            else klein = 0;
        }
        b[j] = summe;
    }
    for (let j = J_MAX - 4; j >= 0; j--) b[j] = a[j] + K1 * b[j + 2] + K2 * b[j + 4];
    return b;
}

//------------------------------------------------------------------------------------------------
// Übertragungsmatrix (Handbuch 11.6), alle Indizes von b um n erhöht: n = 0 homogene Lösung, n = j + 1 Last mit Verlauf a_j
function uebertragung(w: TRubinWerte, b: number[], n: number): number[][] {
    const { D, g } = beiwerte(w);
    const EI = w.EI, S = w.S, k0 = w.k0;
    const b0 = b[n], b1 = b[n + 1], b2 = b[n + 2], b3 = b[n + 3];

    const u11 = b0 + g * D / EI * b2;
    const u12 = g * b1;
    const u13 = -g / EI * b2;
    const u14 = -g * (b3 / EI - b1 * S);
    const u21 = -g * k0 / EI * b3;
    const u22 = b0 - g * k0 * S * b2;
    const u23 = -(b1 - g * k0 * S * b3) / EI;
    const u31 = g * k0 * b2;
    const u32 = g * (D * b1 + k0 * b3);
    const u41 = k0 * (b1 + g * D / EI * b3);
    return [
        [u11, u12, u13, u14],
        [u21, u22, u23, u13],
        [u31, u32, u22, u12],
        [u41, u31, u21, u11]];
}

//------------------------------------------------------------------------------------------------
// Zustand an der Stelle x eines Teils aus dem Zustand za am Anfang und den Lasten des Teils.
// mit_einzel(xP): zählt die Einzellast an der Stelle xP schon mit?
function zustand(w: TRubinWerte, za: number[], last: TRubinLast, x: number, mit_einzel: (xP: number) => boolean): number[] {
    const { K1, K2, g } = beiwerte(w);
    const b = rubin_b(K1, K2, x);
    const z = [0.0, 0.0, 0.0, 0.0];

    const U = uebertragung(w, b, 0);
    for (let i = 0; i < 4; i++) {
        for (let k = 0; k < 4; k++) z[i] += U[i][k] * za[k];
    }
    for (let j = 0; j < last.q.length; j++) {           // T' = … − q
        if (last.q[j] === 0.0) continue;
        const Uj = uebertragung(w, b, j + 1);
        for (let i = 0; i < 4; i++) z[i] -= Uj[i][3] * last.q[j];
    }
    for (let j = 0; j < last.m.length; j++) {           // w' = … + g·S·m, M' = … + g·m
        if (last.m[j] === 0.0) continue;
        const Uj = uebertragung(w, b, j + 1);
        for (let i = 0; i < 4; i++) z[i] += (g * w.S * Uj[i][0] + g * Uj[i][2]) * last.m[j];
    }
    if (last.kappa !== 0.0) {                           // β' = … − κ
        const U1 = uebertragung(w, b, 1);
        for (let i = 0; i < 4; i++) z[i] -= U1[i][1] * last.kappa;
    }
    for (const e of last.einzel) {                      // Sprung in M und T
        if (!mit_einzel(e.x)) continue;
        const UP = uebertragung(w, rubin_b(K1, K2, x - e.x), 0);
        for (let i = 0; i < 4; i++) z[i] -= UP[i][2] * e.M + UP[i][3] * e.P;
    }
    return z;
}

//------------------------------------------------------------------------------------------------
// Beiwerte eines Verlaufs Σ f_j·a_j auf den neuen Anfang x0 umrechnen
function verschieben(f: number[], x0: number): number[] {
    const neu: number[] = [];
    for (let j = 0; j < f.length; j++) {
        let summe = 0.0;
        let a = 1.0;
        for (let s = j; s < f.length; s++) {
            summe += f[s] * a;
            a *= x0 / (s - j + 1);
        }
        neu.push(summe);
    }
    return neu;
}

//------------------------------------------------------------------------------------------------
function lasten_teilen(last: TRubinLast, n: number, l: number): TRubinLast[] {
    const teile: TRubinLast[] = [];
    for (let i = 0; i < n; i++) {
        teile.push({ q: verschieben(last.q, i * l), m: verschieben(last.m, i * l), kappa: last.kappa, einzel: [] });
    }
    for (const e of last.einzel) {
        let i = Math.floor(e.x / l);
        if (i > n - 1) i = n - 1;
        teile[i].einzel.push({ x: e.x - i * l, P: e.P, M: e.M });
    }
    return teile;
}

//------------------------------------------------------------------------------------------------
// Kräfte am Anfang (M, T) eines Teils aus den Wegen (w, β) an beiden Enden; zp = Zustand am Ende nur aus Lasten
function anfangskraefte(U: number[][], wa: number, ba: number, we: number, be: number, zp: number[]): [number, number] {
    const r1 = we - U[0][0] * wa - U[0][1] * ba - zp[0];
    const r2 = be - U[1][0] * wa - U[1][1] * ba - zp[1];
    const det = U[0][2] * U[1][3] - U[0][3] * U[1][2];
    return [(U[1][3] * r1 - U[0][3] * r2) / det, (U[0][2] * r2 - U[1][2] * r1) / det];
}

// Stabendkräfte [−T_a, −M_a, T_e, M_e] eines Teils, sie gehören zu den Wegen [w_a, φ_a, w_e, φ_e] mit φ = −β
function endkraefte(U: number[][], d: number[], zp: number[]): number[] {
    const [M, T] = anfangskraefte(U, d[0], -d[1], d[2], -d[3], zp);
    const Me = U[2][0] * d[0] - U[2][1] * d[1] + U[2][2] * M + U[2][3] * T + zp[2];
    const Te = U[3][0] * d[0] - U[3][1] * d[1] + U[3][2] * M + U[3][3] * T + zp[3];
    return [-T, -M, Te, Me];
}

//------------------------------------------------------------------------------------------------
// lineares Gleichungssystem A·X = B mit Zeilentausch (klein, nur die Zwischenpunkte eines Stabes)
function loesen(A: number[][], B: number[][]) {
    const n = A.length;
    for (let i = 0; i < n; i++) {
        let p = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
        }
        const zeile_A = A[i]; A[i] = A[p]; A[p] = zeile_A;
        const zeile_B = B[i]; B[i] = B[p]; B[p] = zeile_B;
        for (let k = i + 1; k < n; k++) {
            const f = A[k][i] / A[i][i];
            if (f === 0.0) continue;
            for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
            for (let j = 0; j < B[k].length; j++) B[k][j] -= f * B[i][j];
        }
    }
    for (let i = n - 1; i >= 0; i--) {
        for (let j = 0; j < B[i].length; j++) {
            let summe = B[i][j];
            for (let k = i + 1; k < n; k++) summe -= A[i][k] * B[k][j];
            B[i][j] = summe / A[i][i];
        }
    }
}

const NULL4 = [0.0, 0.0, 0.0, 0.0];
const ALLE = () => true;

//------------------------------------------------------------------------------------------------
// Wege [w, φ] aller Teilungspunkte aus den Wegen d = [w_a, φ_a, w_e, φ_e] der Stabenden, je Spalte von d ein Lastfall
function teilungspunkte(U: number[][], K: number[][], n: number, d: number[][], zp: number[][]): number[][] {
    const nr = d[0].length;
    const ni = 2 * (n - 1);
    const V: number[][] = Array.from(Array(2 * n + 2), () => new Array(nr).fill(0.0));
    for (let s = 0; s < nr; s++) {
        V[0][s] = d[0][s];
        V[1][s] = d[1][s];
        V[2 * n][s] = d[2][s];
        V[2 * n + 1][s] = d[3][s];
    }
    if (n === 1) return V;

    const A: number[][] = Array.from(Array(ni), () => new Array(ni).fill(0.0));
    const B: number[][] = Array.from(Array(ni), () => new Array(nr).fill(0.0));
    for (let t = 0; t < n; t++) {
        const r = endkraefte(U, NULL4, zp[t]);
        for (let i = 0; i < 4; i++) {
            const zeile = 2 * t + i - 2;
            if (zeile < 0 || zeile >= ni) continue;
            for (let s = 0; s < nr; s++) B[zeile][s] -= r[i];
            for (let k = 0; k < 4; k++) {
                const spalte = 2 * t + k - 2;
                if (spalte >= 0 && spalte < ni) A[zeile][spalte] += K[i][k];
                else for (let s = 0; s < nr; s++) B[zeile][s] -= K[i][k] * V[2 * t + k][s];
            }
        }
    }
    loesen(A, B);
    for (let i = 0; i < ni; i++) V[i + 2] = B[i];
    return V;
}

function teil_steifigkeit(U: number[][]): number[][] {
    const K: number[][] = Array.from(Array(4), () => new Array(4).fill(0.0));
    for (let k = 0; k < 4; k++) {
        const d = [0.0, 0.0, 0.0, 0.0];
        d[k] = 1.0;
        const F = endkraefte(U, d, NULL4);
        for (let i = 0; i < 4; i++) K[i][k] = F[i];
    }
    for (let i = 0; i < 4; i++) {                       // Rundung: genau symmetrisch
        for (let k = 0; k < i; k++) K[i][k] = K[k][i] = 0.5 * (K[i][k] + K[k][i]);
    }
    return K;
}

//------------------------------------------------------------------------------------------------
// Steifigkeit 4 × 4 zu [w_a, φ_a, w_e, φ_e]
export function rubin_steifigkeit(w: TRubinWerte, L: number): number[][] {
    const { K1, K2 } = beiwerte(w);
    const n = rubin_anzahl_teile(w, L);
    const U = uebertragung(w, rubin_b(K1, K2, L / n), 0);
    const KT = teil_steifigkeit(U);
    if (n === 1) return KT;

    const einheit = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const V = teilungspunkte(U, KT, n, einheit, new Array(n).fill(NULL4));
    const K: number[][] = Array.from(Array(4), () => new Array(4).fill(0.0));
    for (let s = 0; s < 4; s++) {
        for (let k = 0; k < 4; k++) {
            K[0][s] += KT[0][k] * V[k][s];
            K[1][s] += KT[1][k] * V[k][s];
            K[2][s] += KT[2][k] * V[2 * n - 2 + k][s];
            K[3][s] += KT[3][k] * V[2 * n - 2 + k][s];
        }
    }
    for (let i = 0; i < 4; i++) {
        for (let k = 0; k < i; k++) K[i][k] = K[k][i] = 0.5 * (K[i][k] + K[k][i]);
    }
    return K;
}

//------------------------------------------------------------------------------------------------
// Lösung zu den Wegen d = [w_a, φ_a, w_e, φ_e] der Stabenden und den Lasten
export function rubin_loesung(w: TRubinWerte, L: number, d: number[], last: TRubinLast): TRubinLoesung {
    const { K1, K2 } = beiwerte(w);
    const n = rubin_anzahl_teile(w, L);
    const l = L / n;
    const U = uebertragung(w, rubin_b(K1, K2, l), 0);
    const lasten = lasten_teilen(last, n, l);
    const zp: number[][] = [];
    for (let t = 0; t < n; t++) zp.push(zustand(w, NULL4, lasten[t], l, ALLE));

    const V = teilungspunkte(U, teil_steifigkeit(U), n, d.map((v) => [v]), zp);
    const anfang: number[][] = [];
    for (let t = 0; t < n; t++) {
        const wa = V[2 * t][0], ba = -V[2 * t + 1][0];
        const we = V[2 * t + 2][0], be = -V[2 * t + 3][0];
        const [M, T] = anfangskraefte(U, wa, ba, we, be, zp[t]);
        anfang.push([wa, ba, M, T]);
    }
    return { werte: w, laenge: l, anfang, lasten };
}

//------------------------------------------------------------------------------------------------
// Zustand [w, β, M, T] an der Stelle x. rechts: Einzellast genau an der Stelle x zählt schon mit
export function rubin_zustand(lsg: TRubinLoesung, x: number, rechts: boolean): number[] {
    let t = Math.floor(x / lsg.laenge);
    if (t > lsg.anfang.length - 1) t = lsg.anfang.length - 1;
    if (t < 0) t = 0;
    const xt = x - t * lsg.laenge;
    const mit_einzel = (xP: number) => {
        if (Math.abs(xt - xP) < 1.0e-12) return rechts;
        return xt > xP;
    };
    return zustand(lsg.werte, lsg.anfang[t], lsg.lasten[t], xt, mit_einzel);
}

//------------------------------------------------------------------------------------------------
// w' aus dem Zustand z, m0 = Streckenmoment an dieser Stelle
export function rubin_neigung(w: TRubinWerte, z: number[], m0: number): number {
    const { g } = beiwerte(w);
    return g * (z[1] + w.S * (z[3] + m0));
}

// Lastvektor der Stabenden [−T_a, −M_a, T_e, M_e] bei festgehaltenen Enden
export function rubin_lastvektor(w: TRubinWerte, L: number, last: TRubinLast): number[] {
    const lsg = rubin_loesung(w, L, NULL4, last);
    const a = lsg.anfang[0];
    const e = rubin_zustand(lsg, L, true);
    return [-a[3], -a[2], e[3], e[2]];
}

//---------------------------------------------------------------------------------------------------------------
export function rubin_knickt_im_stab(w: TRubinWerte, L: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Anzahl der Knicklasten unter der vorhandenen Druckkraft bei festgehaltenen Stabenden (Wittrick/Williams). Ist sie
    // größer als 0, dann ist der Stab zwischen seinen Knoten ausgeknickt. Die Steifigkeitsmatrix der Knoten kann dabei positiv
    // definit bleiben, der Gleichungslöser merkt es also nicht.
    // Der Stab wird halbiert, bis die Hälften sicher unter ihrer Knicklast 1/(L²/(4π²·EI) + S) liegen (die Bettung erhöht sie nur)

    const D = -w.N - w.k1
    if (D <= 0.0) return 0
    if (rubin_schub_versagt(w)) return RUBIN_VIELE      // vor GA_s häufen sich unendlich viele Knicklasten
    const nachgiebigkeit = L * L / (4.0 * Math.PI * Math.PI * w.EI) + w.S
    if (D * nachgiebigkeit < 0.999) return 0

    const haelfte = L / 2.0
    const K = rubin_steifigkeit(w, haelfte)
    const k11 = K[2][2] + K[0][0]                   // Knoten in der Mitte: Ende der linken und Anfang der rechten Hälfte
    const k12 = K[2][3] + K[0][1]
    const k22 = K[3][3] + K[1][1]
    let negative = 0
    if (k11 < 0.0) negative++
    if (k11 !== 0.0 && k22 - k12 * k12 / k11 < 0.0) negative++
    return 2 * rubin_knickt_im_stab(w, haelfte) + negative
}
