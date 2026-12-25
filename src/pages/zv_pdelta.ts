// P-Δ mit veränderlicher Normalkraft N(t) in der Zeitintegration (Stufe 5, Entwurf doku/entwurf/zeitintegration_entwurf.md)
//
// K enthält je Stab die geometrische Steifigkeit N_ref G mit der Normalkraft des Ausgangszustands (nur Druck, wie bei den
// Eigenwerten mit K − K_G). Ändert sich die Normalkraft, kommen dazu die inneren Kräfte
//   p = Σ (N_c(t) - N_ref) G (u_s + u),   N_c = min(N, 0),   N(t) = N0 + n·u + N_f f(t) + Σ d_k r_k
// u ist die Verschiebung relativ zum Ausgangszustand, u_s dessen Verschiebung, r_k sind die Pseudokräfte der Federn im Stab.
// Der Ausgangszustand selbst ist im Gleichgewicht, darum steht hier nur die Änderung.
//
// Keine Importe aus rechnen oder cad.

//------------------------------------------------------------------------------------------------
export interface TPDeltaStab {
    //--------------------------------------------------------------------------------------------
    element: number;
    ieq: number[];             // Gleichungen der Element-Freiheitsgrade (-1 = gehalten)
    G: number[][];             // geometrische Steifigkeit für N = 1 an den Element-Freiheitsgraden
    S: number[][];             // [Na, Va, Ma, Ne, Ve, Me] aus Verschiebungen der Element-Freiheitsgrade für N = 1
    n: number[];               // Normalkraft aus Verschiebungen
    d: number[];               // Normalkraft aus den Pseudokräften aller Federn
    N0: number;                // Normalkraft im Ausgangszustand, auch Zug
    N_ref: number;             // in K enthalten (nur Druck)
    N_f: number;               // Volleinspann-Normalkraft der Elementlasten der Kraftanregung für f = 1
    u_s: number[];             // Verschiebungen im Ausgangszustand
}

//------------------------------------------------------------------------------------------------
export interface TZVPDelta {
    //--------------------------------------------------------------------------------------------
    // für die Auswertung zu den gespeicherten Zeitpunkten
    staebe: TPDeltaStab[];
    dN: Float64Array[];        // N_c - N_ref je Stab
    u: Float64Array[];         // Verschiebung je Gleichung
    nr: number[];              // Element -> Nummer in staebe, -1 = keiner
    lager: [number, number][][][];   // [Knoten][Richtung] -> [Nummer in staebe, Freiheitsgrad im Element]
}

//------------------------------------------------------------------------------------------------
function produkt(zeile: number[], st: TPDeltaStab, u: Float64Array): number {
    //--------------------------------------------------------------------------------------------
    // zeile · (u_s + u) am Stab
    let summe = 0.0;
    for (let k = 0; k < zeile.length; k++) {
        if (zeile[k] === 0.0) continue;
        let w = st.u_s[k];
        if (st.ieq[k] >= 0) w += u[st.ieq[k]];
        summe += zeile[k] * w;
    }
    return summe;
}

//------------------------------------------------------------------------------------------------
export function pdelta_kraefte(staebe: TPDeltaStab[], u: Float64Array, r: number[], f: number, p: Float64Array, dN: Float64Array) {
    //--------------------------------------------------------------------------------------------
    // innere Kräfte p und Normalkraftänderungen dN zu den Verschiebungen u, den Pseudokräften r und dem Faktor f der Last
    p.fill(0.0);
    for (let e = 0; e < staebe.length; e++) {
        const st = staebe[e];
        let N = st.N0 + st.N_f * f;
        for (let k = 0; k < st.ieq.length; k++) {
            if (st.ieq[k] >= 0) N += st.n[k] * u[st.ieq[k]];
        }
        for (let j = 0; j < st.d.length; j++) {
            if (st.d[j] !== 0.0) N += st.d[j] * r[j];
        }
        dN[e] = Math.min(N, 0.0) - st.N_ref;
        if (dN[e] === 0.0) continue;
        for (let k = 0; k < st.ieq.length; k++) {
            if (st.ieq[k] >= 0) p[st.ieq[k]] += dN[e] * produkt(st.G[k], st, u);
        }
    }
}

//------------------------------------------------------------------------------------------------
function produkt_zeitpunkt(zeile: number[], st: TPDeltaStab, u: Float64Array[], i: number): number {
    //--------------------------------------------------------------------------------------------
    let summe = 0.0;
    for (let k = 0; k < zeile.length; k++) {
        if (zeile[k] === 0.0) continue;
        let w = st.u_s[k];
        if (st.ieq[k] >= 0) w += u[st.ieq[k]][i];
        summe += zeile[k] * w;
    }
    return summe;
}

//------------------------------------------------------------------------------------------------
export function pdelta_stab(pd: TZVPDelta | null, element: number, c: number, i: number): number {
    //--------------------------------------------------------------------------------------------
    // Anteil an der Stabendgröße c (Na, Va, Ma, Ne, Ve, Me) zum Zeitpunkt i
    if (pd === null) return 0.0;
    const e = pd.nr[element];
    if (e < 0) return 0.0;
    const st = pd.staebe[e];
    return pd.dN[e][i] * produkt_zeitpunkt(st.S[c], st, pd.u, i);
}

//------------------------------------------------------------------------------------------------
export function pdelta_lager(pd: TZVPDelta | null, knoten: number, richtung: number, i: number): number {
    //--------------------------------------------------------------------------------------------
    // Anteil an der Lagerkraft zum Zeitpunkt i
    if (pd === null) return 0.0;
    let summe = 0.0;
    for (const [e, k] of pd.lager[knoten][richtung]) {
        const st = pd.staebe[e];
        summe -= pd.dN[e][i] * produkt_zeitpunkt(st.G[k], st, pd.u, i);
    }
    return summe;
}
