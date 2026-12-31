// Exakte Lösung des geraden Stabes mit konstanten Werten nach H. Rubin (Theorie-Handbuch 11.6, Entwurf
// doku/entwurf/rubinstab_entwurf.md): Theorie II. Ordnung mit Normalkraft N (Zug positiv), Bettung k0, Schubbettung k1 und
// Schubverformung S = 1/GA_s. Nur Formeln, ohne Bezug auf die App.
//
// Zustand z = [w, β, M, T] mit w' = β + S·Q, β' = −M/EI − κ, M' = Q = T + D·w' + m, T' = k0·w − q, D = −N − k1.
// Die Verdrehung φ des Elements ist −β. T enthält die Anteile N·w' und k1·w'.
//
// Alle Größen sind Reihen in den Funktionen b_j = Σ α_t · a_{j+2t}, a_j = x^j/j!. Eine Last mit dem Verlauf a_j(x) wirkt wie die
// passende Spalte der Übertragungsmatrix, in der jeder Index von b um j + 1 erhöht ist (Faltung von a_l mit a_j ist a_{l+j+1}).
//
// Ändert sich N längs des Stabes (Längslast, N höchstens quadratisch), gibt es keine Funktionen b_j. Dann werden w, β, M, T
// selbst als Potenzreihen angesetzt, die Differentialgleichungen liefern ein Glied nach dem anderen (zustand_reihe).
//
// Ebenso bei veränderlichem Querschnitt (Voute): EI(x) ist ein Polynom, mit linearen Maßen höchstens vom Grad 4. Die
// Krümmung aus Temperatur κ = α_T·ΔT/h(x) ist mit linearem h(x) eine geometrische Reihe und geht Glied für Glied ein.
//
// Schwingung mit der Kreisfrequenz ω (Handbuch 13): Die Trägheitskraft μ·ω²·w wirkt wie eine negative Bettung, k0 − μ·ω² steht
// dann in k0. Die Drehträgheit gibt das Streckenmoment r·β mit r = ω²·J, also M' = Q + r·β. Bei einer Voute sind auch
// k0(x) = k0 − μ(x)·ω² und r(x) Polynome.

export interface TRubinWerte {
    EI: number;             // bei veränderlichem Querschnitt der Wert am Anfang
    dEI: number[] | null;   // EI(x) = EI + dEI[0]·x + dEI[1]·x² + …, null = konstant
    S: number;              // 1/GA_s, 0 = schubstarr
    N: number;              // Normalkraft, Zug positiv; bei veränderlichem N der Wert am Anfang
    dN: number[] | null;    // N(x) = N + dN[0]·x + dN[1]·x²/2, null = konstant
    k0: number;             // Bettung, bei einer Schwingung mit veränderlicher Masse der Wert am Anfang
    dk0: number[] | null;   // k0(x) = k0 + dk0[0]·x + dk0[1]·x² + …, null = konstant
    k1: number;
    r: number;              // Drehträgheit ω²·J, 0 in der Statik
    dr: number[] | null;    // r(x) wie dk0
}

// Lasten eines Stabes bzw. Stabteils, Verläufe als Beiwerte der a_j (Ableitungen am Anfang)
export interface TRubinLast {
    q: number[];                                        // Querlast
    m: number[];                                        // Streckenmoment, M' = Q
    kappa: number;                                      // eingeprägte Krümmung (Temperatur)
    kappa_s: number;                                    // bei veränderlicher Höhe: κ(x) = kappa/(1 + kappa_s·x), 0 = konstant
    einzel: { x: number; P: number; M: number }[];      // Einzellast und Moment an der Stelle x
    schief: { werte: TRubinWerte; z: number[] } | null; // nur bei veränderlichem N, nach dem Teilen: Schiefstellung w0 als Lösung
                                                        // ohne Lasten zu werte, z = ihr Zustand am Anfang. Wirkt wie m = −N·w0'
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
    return { q: [0.0, 0.0], m: [0.0, 0.0, 0.0], kappa: 0.0, kappa_s: 0.0, einzel: [], schief: null };
}

//------------------------------------------------------------------------------------------------
// Σ f_j·a_j(x); für die Ableitung den ersten Beiwert weglassen
export function rubin_verlauf(f: number[], x: number): number {
    let summe = 0.0;
    let a = 1.0;
    for (let j = 0; j < f.length; j++) {
        summe += f[j] * a;
        a *= x / (j + 1);
    }
    return summe;
}

export function rubin_N(w: TRubinWerte, x: number): number {
    if (!w.dN) return w.N;
    return w.N + rubin_verlauf([0.0, ...w.dN], x);
}

// a + da[0]·x + da[1]·x² + …
function polynom(a: number, da: number[] | null, x: number): number {
    if (!da) return a;
    let summe = 0.0;
    for (let k = da.length - 1; k >= 0; k--) summe = (summe + da[k]) * x;
    return a + summe;
}

// Beiwerte desselben Polynoms p[0] + p[1]·x + … mit dem Anfang an der Stelle x0 (vollständiges Horner-Schema)
function polynom_ab(p: number[], x0: number): number[] {
    const neu = p.slice();
    for (let i = 0; i < neu.length - 1; i++) {
        for (let k = neu.length - 2; k >= i; k--) neu[k] += x0 * neu[k + 1];
    }
    return neu;
}

// sichere Schranken des Polynoms im Bereich 0 … L: Es liegt immer zwischen dem kleinsten und dem größten Beiwert seiner
// Darstellung mit Bernstein-Polynomen
function polynom_grenzen(p: number[], L: number): { min: number; max: number } {
    const n = p.length - 1;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i <= n; i++) {
        let summe = 0.0;
        let faktor = 1.0;                               // (i über k)/(n über k)·L^k
        for (let k = 0; k <= i; k++) {
            summe += faktor * p[k];
            faktor *= (i - k) / (n - k) * L;
        }
        min = Math.min(min, summe);
        max = Math.max(max, summe);
    }
    return { min, max };
}

export function rubin_EI(w: TRubinWerte, x: number): number { return polynom(w.EI, w.dEI, x); }

// kleinste und größte Bettung k0(x) = k0 − μ·ω² und größte Drehträgheit r(x) im Bereich 0 … L
export function rubin_traegheit_grenzen(w: TRubinWerte, L: number): { k0_min: number; k0_max: number; r_max: number } {
    const k0 = polynom_grenzen([w.k0, ...(w.dk0 ? w.dk0 : [])], L);
    const r = polynom_grenzen([w.r, ...(w.dr ? w.dr : [])], L);
    return { k0_min: k0.min, k0_max: k0.max, r_max: r.max };
}

// sichere untere Schranke der Biegesteifigkeit im Bereich 0 … L. Beim Rechteck liegt der kleinste Wert immer an einem der Enden, beim
// I-Querschnitt kann er innen liegen
export function rubin_EI_min(w: TRubinWerte, L: number): number {
    if (!w.dEI) return w.EI;
    return polynom_grenzen([w.EI, ...w.dEI], L).min;
}

// alle Werte konstant: geschlossene Lösung mit den Funktionen b_j, sonst Potenzreihen
function ist_konstant(w: TRubinWerte): boolean { return !w.dN && !w.dEI && !w.dk0 && !w.dr; }

// kleinste und größte Normalkraft im Bereich 0 … L
export function rubin_N_grenzen(w: TRubinWerte, L: number): { min: number; max: number } {
    let min = w.N;
    let max = w.N;
    if (w.dN) {
        const stellen = [L];
        if (w.dN[1] !== 0.0) {                          // Scheitel der Parabel
            const xs = -w.dN[0] / w.dN[1];
            if (xs > 0.0 && xs < L) stellen.push(xs);
        }
        for (const x of stellen) {
            const N = rubin_N(w, x);
            min = Math.min(min, N);
            max = Math.max(max, N);
        }
    }
    return { min, max };
}

// dieselben Werte mit dem Anfang an der Stelle x0
export function rubin_ab(w: TRubinWerte, x0: number): TRubinWerte {
    if (ist_konstant(w) || x0 === 0.0) return w;
    const neu = { ...w };
    if (w.dN) {
        neu.N = rubin_N(w, x0);
        neu.dN = [w.dN[0] + w.dN[1] * x0, w.dN[1]];
    }
    if (w.dEI) {
        const p = polynom_ab([w.EI, ...w.dEI], x0);
        neu.EI = p[0];
        neu.dEI = p.slice(1);
    }
    if (w.dk0) {
        const p = polynom_ab([w.k0, ...w.dk0], x0);
        neu.k0 = p[0];
        neu.dk0 = p.slice(1);
    }
    if (w.dr) {
        const p = polynom_ab([w.r, ...w.dr], x0);
        neu.r = p[0];
        neu.dr = p.slice(1);
    }
    return neu;
}

// Druckkraft an der Schubgrenze: mit konstantem N weiterrechnen, damit die Iteration nicht mit Unendlich endet
function begrenzt(w: TRubinWerte, L: number): TRubinWerte {
    if (!w.dN || !rubin_schub_versagt(w, L)) return w;
    return { ...w, N: rubin_N_grenzen(w, L).min, dN: null };
}

//------------------------------------------------------------------------------------------------
// true: die Druckkraft erreicht fast die Schubsteifigkeit GA_s, es gibt keine brauchbare Lösung (Schubknicken)
export function rubin_schub_versagt(w: TRubinWerte, L: number): boolean {
    const D = -rubin_N_grenzen(w, L).min - w.k1;
    return D * w.S >= SCHUB_GRENZE;
}

//------------------------------------------------------------------------------------------------
function beiwerte(w: TRubinWerte) {
    let D = -w.N - w.k1;
    if (D * w.S > SCHUB_GRENZE) D = SCHUB_GRENZE / w.S;     // damit die Iteration nicht mit Unendlich endet
    const g = 1.0 / (1.0 - D * w.S);
    const s = 1.0 - w.S * w.r;                              // 1 ohne Drehträgheit
    const K1 = g * (w.k0 * w.S - D / w.EI) - w.r / w.EI;
    const K2 = -g * w.k0 / w.EI * s;
    return { D, g, K1, K2, s };
}

//------------------------------------------------------------------------------------------------
// Anzahl gleich langer Teile, damit die Reihen genau bleiben. ρ² = größter Betrag der Wurzeln von r⁴ = K1·r² + K2
export function rubin_anzahl_teile(w: TRubinWerte, L: number): number {
    if (w.dEI) {
        // so genau wie mit der kleinsten Biegesteifigkeit, und jeder Teil bleibt weit genug von der Stelle weg, an der EI(x) null
        // würde: dort hört die Konvergenz der Reihen auf
        const t = rubin_traegheit_grenzen(w, L);
        let k0 = t.k0_max;
        if (Math.abs(t.k0_min) > Math.abs(k0)) k0 = t.k0_min;
        let n = rubin_anzahl_teile({ ...w, EI: rubin_EI_min(w, L), dEI: null, k0: k0, dk0: null, r: t.r_max, dr: null }, L);
        while (n < 1000 && !(voute_konvergiert(w, L / n) && voute_konvergiert(rubin_ab(w, L - L / n), L / n))) n++;
        return n;
    }
    if (w.dN) {
        const grenzen = rubin_N_grenzen(w, L);
        let n = 1;
        for (const N of [grenzen.min, grenzen.max]) n = Math.max(n, rubin_anzahl_teile({ ...w, N: N, dN: null }, L));
        // die Reihen konvergieren nur, solange 1 − D(x)·S nicht null wird: genug Abstand halten
        const steigung = Math.abs(w.dN[0]) + Math.abs(w.dN[1]) * L;
        const rest = 1.0 - (-grenzen.min - w.k1) * w.S;
        if (rest > 0.0) n = Math.max(n, Math.ceil(3.0 * w.S * steigung * L / rest));
        return n;
    }
    const { K1, K2 } = beiwerte(w);
    const rho2 = Math.abs(K1) / 2.0 + Math.sqrt(K1 * K1 / 4.0 + Math.abs(K2));
    const n = Math.ceil(Math.sqrt(rho2) * L / ROH_L_MAX);
    return Math.max(1, n);
}

// Summe der Beträge aller veränderlichen Anteile von EI(x) höchstens so groß wie EI am Anfang des Teils
function voute_konvergiert(w: TRubinWerte, l: number): boolean {
    let summe = 0.0;
    let potenz = 1.0;
    for (const beiwert of w.dEI!) {
        potenz *= l;
        summe += Math.abs(beiwert) * potenz;
    }
    return summe <= w.EI;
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
    const { D, g, s } = beiwerte(w);
    const EI = w.EI, S = w.S, k0 = w.k0;
    const P = g * D + w.r;                              // M' = P·β + g·T
    const b0 = b[n], b1 = b[n + 1], b2 = b[n + 2], b3 = b[n + 3];

    const u11 = b0 + P / EI * b2;
    const u12 = g * b1;
    const u13 = -g / EI * b2;
    const u14 = -g * (s * b3 / EI - b1 * S);
    const u21 = -g * k0 / EI * b3;
    const u22 = b0 - g * k0 * S * b2;
    const u23 = -(b1 - g * k0 * S * b3) / EI;
    const u31 = g * k0 * b2;
    const u32 = P * b1 + g * k0 * s * b3;
    const u41 = k0 * (b1 + P / EI * b3);
    return [
        [u11, u12, u13, u14],
        [u21, u22, u23, u13],
        [u31, u32, u22, u12],
        [u41, u31, u21, u11]];
}

//------------------------------------------------------------------------------------------------
// Zustand an der Stelle x bei veränderlichem N oder EI, ohne Einzellasten. Ansatz für w, β, M, T und die Neigung v = w':
//      w = Σ w_n·x^n usw.
// Eingesetzt in die Differentialgleichungen folgt aus den Gliedern bis n das Glied n + 1:
//      (1 − D_0·S)·v_n = β_n + S·(T_n + m_n + Σ D_k·v_{n−k}),    Q_n = T_n + m_n + Σ D_k·v_{n−k}  (mit k = 0)
//      EI_0·γ_n = −M_n − Σ EI_k·γ_{n−k}  (k ab 1, γ = β' + κ),
//      w_{n+1} = v_n/(n+1),  β_{n+1} = (γ_n − κ_n)/(n+1),  M_{n+1} = (Q_n + r·β_n)/(n+1),  T_{n+1} = (k0·w_n − q_n)/(n+1)
// Sind k0 und r veränderlich, stehen für k0·w_n und r·β_n die Summen Σ k0_k·w_{n−k} und Σ r_k·β_{n−k}.
// Die Potenz x^n steckt schon in den gespeicherten Gliedern.
function zustand_reihe(w: TRubinWerte, za: number[], last: TRubinLast, x: number): number[] {

    // Verlauf Σ f_j·a_j(x) in Glieder x^n zerlegen
    const glieder = (f: number[]): number[] => {
        const erg: number[] = [];
        let a = 1.0;
        for (let j = 0; j < f.length; j++) {
            erg.push(f[j] * a);
            a *= x / (j + 1);
        }
        return erg;
    };
    const druck = (wt: TRubinWerte): number[] => {      // D = −N − k1
        const dN = wt.dN ? wt.dN : [];
        const D = glieder([-wt.N - wt.k1]);
        for (const g of glieder([0.0, ...dN]).slice(1)) D.push(-g);
        return D;
    };
    // Glied n der Neigung v, r = β_n + S·(T_n + m_n)
    const neigung_glied = (D: number[], S: number, v: number[], r: number, n: number): number => {
        let summe = 0.0;
        for (let k = 1; k < D.length && k <= n; k++) summe += D[k] * v[n - k];
        return (r + S * summe) / (1.0 - D[0] * S);
    };

    // Glieder eines Polynoms a + da[0]·x + …
    const polynom_glieder = (a: number, da: number[] | null): number[] => {
        const erg = [a];
        let potenz = 1.0;
        for (const beiwert of da ? da : []) {
            potenz *= x;
            erg.push(beiwert * potenz);
        }
        return erg;
    };
    // Glied n des Produkts aus einem Polynom und einer Reihe
    const produkt_glied = (p: number[], reihe: number[], n: number): number => {
        let summe = 0.0;
        for (let k = 0; k < p.length && k <= n; k++) summe += p[k] * reihe[n - k];
        return summe;
    };
    // Glied n von γ aus dem Moment M_n
    const kruemmung_glied = (EI: number[], gamma: number[], M: number, n: number): number => {
        let summe = -M;
        for (let k = 1; k < EI.length && k <= n; k++) summe -= EI[k] * gamma[n - k];
        return summe / EI[0];
    };

    const D = druck(w);
    const EI = polynom_glieder(w.EI, w.dEI);
    const k0 = polynom_glieder(w.k0, w.dk0);
    const r = polynom_glieder(w.r, w.dr);
    const wn: number[] = [];                            // Glieder von w und β
    const bn: number[] = [];
    const gamma: number[] = [];
    const N = glieder([w.N, ...(w.dN ? w.dN : [])]);
    const q = glieder(last.q);
    const m = glieder(last.m);
    const v: number[] = [];
    let g = za.slice();                                 // Glied n von w, β, M, T
    const z = za.slice();
    const groesste = za.map((wert) => Math.abs(wert));

    // Schiefstellung w0, Glied n von w0, β, M, T und Neigung v0
    const s = last.schief;
    const Ds = s ? druck(s.werte) : [];
    const EIs = s ? polynom_glieder(s.werte.EI, s.werte.dEI) : [];
    const gammas: number[] = [];
    const vs: number[] = [];
    let gs = s ? s.z.slice() : [];

    let kappa = last.kappa;
    let klein = 0;
    for (let n = 0; n < 400 && klein < 5; n++) {
        const f = x / (n + 1);
        wn.push(g[0]);
        bn.push(g[1]);

        let mn = n < m.length ? m[n] : 0.0;
        if (s) {
            const ws = s.werte;
            vs.push(neigung_glied(Ds, ws.S, vs, gs[1] + ws.S * gs[3], n));
            let Qs = gs[3];
            for (let k = 0; k < Ds.length && k <= n; k++) Qs += Ds[k] * vs[n - k];
            for (let k = 0; k < N.length && k <= n; k++) mn -= N[k] * vs[n - k];
            gammas.push(kruemmung_glied(EIs, gammas, gs[2], n));
            gs = [vs[n] * f, gammas[n] * f, Qs * f, ws.k0 * gs[0] * f];
        }

        v.push(neigung_glied(D, w.S, v, g[1] + w.S * (g[3] + mn), n));
        let Q = g[3] + mn;
        for (let k = 0; k < D.length && k <= n; k++) Q += D[k] * v[n - k];
        if (n > 0) kappa *= -last.kappa_s * x;          // Glied n von κ(x)
        const qn = n < q.length ? q[n] : 0.0;
        gamma.push(kruemmung_glied(EI, gamma, g[2], n));
        g = [v[n] * f, (gamma[n] - kappa) * f, (Q + produkt_glied(r, bn, n)) * f, (produkt_glied(k0, wn, n) - qn) * f];

        let fertig = n >= 6;                            // mehrere kleine Glieder hintereinander
        for (let i = 0; i < 4; i++) {
            z[i] += g[i];
            groesste[i] = Math.max(groesste[i], Math.abs(g[i]));
            if (Math.abs(g[i]) > 1.0e-17 * groesste[i]) fertig = false;
        }
        if (fertig) klein++;
        else klein = 0;
    }
    return z;
}

// Übertragungsmatrix eines Teils der Länge x bei veränderlichen Werten: die vier Einheitszustände am Anfang
function uebertragung_reihe(w: TRubinWerte, x: number): number[][] {
    const U: number[][] = [[], [], [], []];
    for (let k = 0; k < 4; k++) {
        const za = [0.0, 0.0, 0.0, 0.0];
        za[k] = 1.0;
        const z = zustand_reihe(w, za, rubin_leere_last(), x);
        for (let i = 0; i < 4; i++) U[i].push(z[i]);
    }
    return U;
}

// Übertragungsmatrizen der n Teile (Länge l), bei konstantem N und EI für alle dieselbe
function uebertragung_teile(w: TRubinWerte, n: number, l: number): number[][][] {
    if (ist_konstant(w)) {
        const { K1, K2 } = beiwerte(w);
        return new Array(n).fill(uebertragung(w, rubin_b(K1, K2, l), 0));
    }
    const U: number[][][] = [];
    for (let t = 0; t < n; t++) U.push(uebertragung_reihe(rubin_ab(w, t * l), l));
    return U;
}

//------------------------------------------------------------------------------------------------
// Zustand an der Stelle x eines Teils aus dem Zustand za am Anfang und den Lasten des Teils.
// mit_einzel(xP): zählt die Einzellast an der Stelle xP schon mit?
function zustand(w: TRubinWerte, za: number[], last: TRubinLast, x: number, mit_einzel: (xP: number) => boolean): number[] {
    if (!ist_konstant(w)) {
        const zr = zustand_reihe(w, za, last, x);
        for (const e of last.einzel) {                  // Sprung in M und T, von dort bis x
            if (!mit_einzel(e.x)) continue;
            const zP = zustand_reihe(rubin_ab(w, e.x), [0.0, 0.0, -e.M, -e.P], rubin_leere_last(), x - e.x);
            for (let i = 0; i < 4; i++) zr[i] += zP[i];
        }
        return zr;
    }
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
// eingeprägte Krümmung κ an der Stelle x
export function rubin_kappa(last: TRubinLast, x: number): number {
    return last.kappa / (1.0 + last.kappa_s * x);
}

//------------------------------------------------------------------------------------------------
function lasten_teilen(last: TRubinLast, n: number, l: number, schief: TRubinLoesung | null): TRubinLast[] {
    const teile: TRubinLast[] = [];
    for (let i = 0; i < n; i++) {
        const teil: TRubinLast = { q: verschieben(last.q, i * l), m: verschieben(last.m, i * l), kappa: rubin_kappa(last, i * l), kappa_s: last.kappa_s / (1.0 + last.kappa_s * i * l), einzel: [], schief: null };
        if (schief) teil.schief = { werte: rubin_ab(schief.werte, i * l), z: rubin_zustand(schief, i * l, true) };
        teile.push(teil);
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
function teilungspunkte(U: number[][][], K: number[][][], n: number, d: number[][], zp: number[][]): number[][] {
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
        const r = endkraefte(U[t], NULL4, zp[t]);
        for (let i = 0; i < 4; i++) {
            const zeile = 2 * t + i - 2;
            if (zeile < 0 || zeile >= ni) continue;
            for (let s = 0; s < nr; s++) B[zeile][s] -= r[i];
            for (let k = 0; k < 4; k++) {
                const spalte = 2 * t + k - 2;
                if (spalte >= 0 && spalte < ni) A[zeile][spalte] += K[t][i][k];
                else for (let s = 0; s < nr; s++) B[zeile][s] -= K[t][i][k] * V[2 * t + k][s];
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

// Steifigkeiten aller Teile, gleiche Übertragungsmatrizen nur einmal
function teil_steifigkeiten(U: number[][][]): number[][][] {
    const K: number[][][] = [];
    for (let t = 0; t < U.length; t++) {
        if (t > 0 && U[t] === U[t - 1]) K.push(K[t - 1]);
        else K.push(teil_steifigkeit(U[t]));
    }
    return K;
}

//------------------------------------------------------------------------------------------------
// Steifigkeit 4 × 4 zu [w_a, φ_a, w_e, φ_e]
export function rubin_steifigkeit(werte: TRubinWerte, L: number): number[][] {
    const w = begrenzt(werte, L);
    const n = rubin_anzahl_teile(w, L);
    const U = uebertragung_teile(w, n, L / n);
    const KT = teil_steifigkeiten(U);
    if (n === 1) return KT[0];

    const einheit = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const V = teilungspunkte(U, KT, n, einheit, new Array(n).fill(NULL4));
    const K: number[][] = Array.from(Array(4), () => new Array(4).fill(0.0));
    for (let s = 0; s < 4; s++) {
        for (let k = 0; k < 4; k++) {
            K[0][s] += KT[0][0][k] * V[k][s];
            K[1][s] += KT[0][1][k] * V[k][s];
            K[2][s] += KT[n - 1][2][k] * V[2 * n - 2 + k][s];
            K[3][s] += KT[n - 1][3][k] * V[2 * n - 2 + k][s];
        }
    }
    for (let i = 0; i < 4; i++) {
        for (let k = 0; k < i; k++) K[i][k] = K[k][i] = 0.5 * (K[i][k] + K[k][i]);
    }
    return K;
}

//------------------------------------------------------------------------------------------------
// Lösung zu den Wegen d = [w_a, φ_a, w_e, φ_e] der Stabenden und den Lasten. schief: Schiefstellung als Last (nur bei
// veränderlichem N, sonst rechnet rubinstab.ts mit der Teillösung c·w0)
export function rubin_loesung(werte: TRubinWerte, L: number, d: number[], last: TRubinLast, schief: TRubinLoesung | null = null): TRubinLoesung {
    let w = begrenzt(werte, L);
    if (schief && !w.dN) w = { ...w, dN: [0.0, 0.0] };  // die Schiefstellung als Last kennt nur die Reihe
    let n = rubin_anzahl_teile(w, L);
    if (last.kappa !== 0.0 && last.kappa_s !== 0.0) {   // die Reihe von κ(x) soll in jedem Teil schnell konvergieren
        const s_max = Math.abs(last.kappa_s) / Math.min(1.0, 1.0 + last.kappa_s * L);
        n = Math.max(n, Math.ceil(2.0 * s_max * L));
    }
    const l = L / n;
    const U = uebertragung_teile(w, n, l);
    const lasten = lasten_teilen(last, n, l, schief);
    const zp: number[][] = [];
    for (let t = 0; t < n; t++) zp.push(zustand(rubin_ab(w, t * l), NULL4, lasten[t], l, ALLE));

    const V = teilungspunkte(U, teil_steifigkeiten(U), n, d.map((v) => [v]), zp);
    const anfang: number[][] = [];
    for (let t = 0; t < n; t++) {
        const wa = V[2 * t][0], ba = -V[2 * t + 1][0];
        const we = V[2 * t + 2][0], be = -V[2 * t + 3][0];
        const [M, T] = anfangskraefte(U[t], wa, ba, we, be, zp[t]);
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
    return zustand(rubin_ab(lsg.werte, t * lsg.laenge), lsg.anfang[t], lsg.lasten[t], xt, mit_einzel);
}

//------------------------------------------------------------------------------------------------
// Neigung w' und w'' an der Stelle x aus dem Zustand z; m, dm = Streckenmoment und seine Ableitung, q, kappa an dieser Stelle.
// Aus w'·(1 − D·S) = β + S·(T + m), einmal abgeleitet. kappa steht für κ(x), siehe rubin_kappa
export function rubin_neigung(w: TRubinWerte, x: number, z: number[], m: number, dm: number, q: number, kappa: number): { dw: number; ddw: number } {
    const { g } = beiwerte({ ...w, N: rubin_N(w, x) });
    const dw = g * (z[1] + w.S * (z[3] + m));
    const dbeta = -z[2] / rubin_EI(w, x) - kappa;
    const dT = polynom(w.k0, w.dk0, x) * z[0] - q;
    let dD = 0.0;
    if (w.dN) dD = -(w.dN[0] + w.dN[1] * x);
    const ddw = g * (dbeta + w.S * (dT + dm + dD * dw));
    return { dw, ddw };
}

// Lastvektor der Stabenden [−T_a, −M_a, T_e, M_e] bei festgehaltenen Enden
export function rubin_lastvektor(w: TRubinWerte, L: number, last: TRubinLast, schief: TRubinLoesung | null = null): number[] {
    const lsg = rubin_loesung(w, L, NULL4, last, schief);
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
    // Bei einer Schwingung (k0 negativ, r > 0) sind es die Eigenfrequenzen unter ω bei festgehaltenen Enden. Mit ∫w² ≤ (L/π)²·∫w'²
    // und ∫β² ≤ (L/π)²·∫β'² lassen sich beide Trägheitskräfte ebenso abschätzen

    const D = -rubin_N_grenzen(w, L).min - w.k1         // größte Druckkraft im Stab
    const { k0_min, r_max } = rubin_traegheit_grenzen(w, L)
    let last = D
    if (k0_min < 0.0) last -= k0_min * L * L / (Math.PI * Math.PI)
    if (last <= 0.0 && r_max === 0.0) return 0
    if (rubin_schub_versagt(w, L)) return RUBIN_VIELE      // vor GA_s häufen sich unendlich viele Knicklasten
    const EI = rubin_EI_min(w, L)
    const nachgiebigkeit = L * L / (4.0 * Math.PI * Math.PI * EI) + w.S
    const dreh = r_max * L * L / (Math.PI * Math.PI * EI)
    if (Math.max(last, 0.0) * nachgiebigkeit + dreh < 0.999) return 0

    const haelfte = L / 2.0
    const rechts = rubin_ab(w, haelfte)
    const Kl = rubin_steifigkeit(w, haelfte)
    const Kr = ist_konstant(w) ? Kl : rubin_steifigkeit(rechts, haelfte)
    const k11 = Kl[2][2] + Kr[0][0]                 // Knoten in der Mitte: Ende der linken und Anfang der rechten Hälfte
    const k12 = Kl[2][3] + Kr[0][1]
    const k22 = Kl[3][3] + Kr[1][1]
    let negative = 0
    if (k11 < 0.0) negative++
    if (k11 !== 0.0 && k22 - k12 * k12 / k11 < 0.0) negative++
    const links = rubin_knickt_im_stab(w, haelfte)
    if (ist_konstant(w)) return 2 * links + negative
    return links + rubin_knickt_im_stab(rechts, haelfte) + negative
}

//---------------------------------------------------------------------------------------------------------------
// Längsschwingung bei veränderlichem Querschnitt: N = EA(x)·u', N' = −μ(x)·ω²·u. EA und μ·ω² sind Polynome, u und N wieder
// Potenzreihen. Sind EA und μ konstant, genügen Sinus und Kosinus (rubinstab.ts)
export interface TRubinLaengs {
    EA: number[];           // Beiwerte der x^k
    mue: number[];          // dasselbe für μ·ω²
}

// Quadrat der Wellenzahl mal l², sichere Obergrenze im Bereich x0 … x0 + l. EA mit seiner unteren Schranke
function laengs_welle(w: TRubinLaengs, x0: number, l: number): number {
    const EA_min = polynom_grenzen(polynom_ab(w.EA, x0), l).min;
    return Math.max(polynom_grenzen(polynom_ab(w.mue, x0), l).max, 0.0) * l * l / EA_min;
}

// Zustand [u, N] an der Stelle x0 + l aus dem Zustand za an der Stelle x0, dazu die Anzahl der Nullstellen von u dazwischen
// (ohne die beiden Enden). Schritte so kurz, dass die Reihen schnell konvergieren und u in jedem höchstens einmal null wird
export function rubin_laengs_zustand(w: TRubinLaengs, x0: number, l: number, za: number[]): { u: number; N: number; nullstellen: number } {
    let u = za[0];
    let N = za[1];
    let vorzeichen = Math.sign(u);
    if (vorzeichen === 0.0) vorzeichen = Math.sign(N);
    let nullstellen = 0;
    let x = 0.0;
    while (x < l) {
        const EA = polynom_ab(w.EA, x0 + x);
        const mue = polynom_ab(w.mue, x0 + x);
        let h = l - x;
        while (true) {
            let summe = 0.0;
            for (let k = 1; k < EA.length; k++) summe += Math.abs(EA[k]) * h ** k;
            if (summe <= 0.5 * EA[0] && laengs_welle(w, x0 + x, h) <= 1.0) break;
            h /= 2.0;
        }
        const letzter = x + h >= l * (1.0 - 1.0e-14);

        // Glieder: EA_0·ε_n = N_n − Σ EA_k·ε_{n−k}, u_{n+1} = ε_n/(n+1), N_{n+1} = −Σ μ_k·u_{n−k}/(n+1)
        const un = [u];
        const Nn = [N];
        const eps: number[] = [];
        let klein = 0;
        for (let n = 0; n < 400 && klein < 5; n++) {
            let zaehler = Nn[n];
            for (let k = 1; k < EA.length && k <= n; k++) zaehler -= EA[k] * h ** k * eps[n - k];
            eps.push(zaehler / EA[0]);
            let kraft = 0.0;
            for (let k = 0; k < mue.length && k <= n; k++) kraft -= mue[k] * h ** k * un[n - k];
            const u_neu = eps[n] * h / (n + 1);
            const N_neu = kraft * h / (n + 1);
            un.push(u_neu);
            Nn.push(N_neu);
            u += u_neu;
            N += N_neu;
            if (Math.abs(u_neu) <= 1.0e-17 * Math.abs(u) && Math.abs(N_neu) <= 1.0e-17 * Math.abs(N)) klein++;
            else klein = 0;
        }
        x += h;
        if (letzter) x = l;
        if (u * vorzeichen < 0.0 || (u === 0.0 && !letzter)) {
            nullstellen++;
            vorzeichen = -vorzeichen;
        }
    }
    return { u, N, nullstellen };
}

// Eigenfrequenzen der Längsschwingung unter ω bei festgehaltenen Enden: so oft wird die Lösung mit u(0) = 0 im Stab null
export function rubin_laengs_fest(w: TRubinLaengs, L: number): number {
    return rubin_laengs_zustand(w, 0.0, L, [0.0, 1.0]).nullstellen;
}

// true: der Bereich x0 … x0 + l ist höchstens eine viertel Welle lang
export function rubin_laengs_ruhig(w: TRubinLaengs, x0: number, l: number): boolean {
    return laengs_welle(w, x0, l) <= Math.PI * Math.PI / 4.0;
}

// Kraft N am Anfang des Bereichs aus den Verschiebungen seiner Enden
export function rubin_laengs_anfangskraft(w: TRubinLaengs, x0: number, l: number, ua: number, ue: number): number {
    const aus_u = rubin_laengs_zustand(w, x0, l, [1.0, 0.0]).u;
    return (ue - aus_u * ua) / laengs_nachgiebigkeit(w, x0, l);
}

// Verschiebung am Ende aus der Kraft 1 am festgehaltenen Anfang
function laengs_nachgiebigkeit(w: TRubinLaengs, x0: number, l: number): number {
    const u = rubin_laengs_zustand(w, x0, l, [0.0, 1.0]).u;
    const klein = 1.0e-14 * l / w.EA[0];                // genau bei einer Eigenfrequenz des festgehaltenen Stabes
    if (Math.abs(u) < klein) return klein;
    return u;
}

// dynamische Steifigkeit [k_aa, k_ae, k_ee] des Bereichs
export function rubin_laengs_steifigkeit(w: TRubinLaengs, x0: number, l: number): [number, number, number] {
    const f = laengs_nachgiebigkeit(w, x0, l);
    const aus_u = rubin_laengs_zustand(w, x0, l, [1.0, 0.0]);
    const aus_N = rubin_laengs_zustand(w, x0, l, [0.0, 1.0]);
    return [aus_u.u / f, -1.0 / f, aus_N.N / f];
}
