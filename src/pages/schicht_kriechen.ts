// Kriechen und Schwinden im Schichtenstab mit linearem Material (Stufe K2, Entwurf doku/entwurf/schicht_kriechen_entwurf.md)
//
// Je Integrationspunkt entlang des Stabes und je fester Höhe (oben, Mitte, unten jeder Teilschicht) stehen
//   eps  freie Dehnung des Betons aus Kriechen und Schwinden (mit dem Zusatz aus E(t)), der Stahl bekommt sie nicht
//   e_n  elastische Dehnung σ/E_cm des Betons am letzten bestätigten Zeitpunkt
// Der Zuwachs der Spannung im laufenden Schritt kriecht mit φ_h: mit c = φ_h und der Dehnung ε_m (ohne Wärmedehnung) gilt
//   ε_m − eps + c e_n = (1 + c) σ/E,
// der Beton hat also den effektiven Modul E/(1 + c), der Stahl behält E_s. Am Ende des Schritts geht c (σ − σ_n)/E in eps.
//
// Einheiten: z in m ab Bezugsachse, z̄ in cm ab Oberkante, Flächen in m², Schnittgrößen in kN und kNm.

import { feste_hoehen, freie_dehnung_bei, lage_zbar, zeilen_bei, zref_bei, breite_bei_zeilen, type TFreieDehnung, type TSchichtElement } from './schicht_rechnen';

export interface TKriechStelle {
    xi: number; x: number;             // Lage im Teilelement (0 … 1) und im elastischen Stabteil [m]
    zbar: number[]; z: number[];       // feste Höhen
    t: number[];                       // Anteil über die Höhe (0 oben, 1 unten) für die Temperatur
    A: number[];                       // Betonfläche je Höhe (Simpson), an den Lagen abgezogen [m²]
    eps: number[];
    e_n: number[];
}

// Stand am Ende einer Kombination für die Spannungen: freie Dehnungen der Stellen, schwind = Anteil aus dem Schwinden
export interface TKriechStand {
    xi: number[]; zbar: number[][]; eps: number[][]; schwind: number;
}

//------------------------------------------------------------------------------------------------
export function kriech_stelle(sd: TSchichtElement, xi: number): TKriechStelle {
    //------------------------------------------------------------------------------------------------
    const x = sd.xa + xi * (sd.xe - sd.xa);
    const Z = zeilen_bei(sd, x);
    const zr = zref_bei(sd, x);
    const zbar = feste_hoehen(sd, x).zbar;
    const n = zbar.length;
    const oben = Z[0].z;
    const h = Z[Z.length - 1].z - oben;
    const st: TKriechStelle = { xi, x, zbar, z: [], t: [], A: new Array(n).fill(0.0), eps: new Array(n).fill(0.0), e_n: new Array(n).fill(0.0) };
    for (const zb of zbar) {
        st.z.push((zb - zr) / 100.0);
        st.t.push((zb - oben) / h);
    }
    // Simpson je Teilschicht, die Breite ist darin linear (am Sprung zählt die Seite der Teilschicht)
    for (let i = 0; i < n; i += 3) {
        const dz = (zbar[i + 2] - zbar[i]) / 100.0;
        const [b1, b2] = breite_bei_zeilen(Z, zbar[i], zbar[i + 2]);
        st.A[i] = dz / 6.0 * b1;
        st.A[i + 1] = dz / 6.0 * 4.0 * (b1 + b2) / 2.0;
        st.A[i + 2] = dz / 6.0 * b2;
    }
    // Beton an den Lagen abziehen, auf die beiden Höhen darüber und darunter verteilt (wie die lineare Interpolation)
    for (const la of sd.lagen) {
        if (la.ohne_verbund) continue;
        const zs = lage_zbar(la, Z, x);
        const A_s = la.As / 1.0e4;
        if (zs <= zbar[0]) { st.A[0] -= A_s; continue; }
        if (zs >= zbar[n - 1]) { st.A[n - 1] -= A_s; continue; }
        for (let i = 0; i + 1 < n; i++) {
            if (!(zbar[i + 1] > zbar[i]) || zs > zbar[i + 1]) continue;
            const t = (zs - zbar[i]) / (zbar[i + 1] - zbar[i]);
            st.A[i] -= A_s * (1.0 - t);
            st.A[i + 1] -= A_s * t;
            break;
        }
    }
    return st;
}

//------------------------------------------------------------------------------------------------
// Dehnung aus Temperatur [K] und Spannschloss ef an der Höhe i: −α_T T + ef
function zwang_dehnung(st: TKriechStelle, i: number, alpha: number, To: number, Tu: number, ef: number): number {
    return ef - alpha * (To + (Tu - To) * st.t[i]);
}

//------------------------------------------------------------------------------------------------
// Schnittgrößen [kN, kNm], die im laufenden Schritt zu K_eff d und den Lastvektoren des Zwangs (mit vollem E gerechnet) dazukommen
export function kriech_schnittgroessen(st: TKriechStelle, E: number, c: number, alpha: number, To: number, Tu: number, ef: number): { N: number; M: number } {
    let N = 0.0, M = 0.0;
    const E_eff = E / (1.0 + c);
    for (let i = 0; i < st.z.length; i++) {
        const frei = st.eps[i] - c * st.e_n[i] + c * zwang_dehnung(st, i, alpha, To, Tu, ef);
        const kraft = -E_eff * frei * st.A[i];
        N += kraft;
        M += kraft * st.z[i];
    }
    return { N, M };
}

//------------------------------------------------------------------------------------------------
// Ende eines Schritts: neue elastische Dehnungen aus der Gesamtdehnung ε0 + z κ, Rückgabe = Zuwachs je Höhe
export function kriech_uebernehmen(st: TKriechStelle, c: number, eps0: number, kappa: number, alpha: number, To: number, Tu: number, ef: number): number[] {
    const zuwachs: number[] = [];
    for (let i = 0; i < st.z.length; i++) {
        const eps_m = eps0 + st.z[i] * kappa + zwang_dehnung(st, i, alpha, To, Tu, ef);
        const e_neu = (eps_m - st.eps[i] + c * st.e_n[i]) / (1.0 + c);
        const de = e_neu - st.e_n[i];
        st.eps[i] += c * de;
        st.e_n[i] = e_neu;
        zuwachs.push(de);
    }
    return zuwachs;
}

//------------------------------------------------------------------------------------------------
// Polynom durch die Stellen xi: Gewichte für den Wert an der Stelle t
export function lagrange_gewichte(xi: number[], t: number): number[] {
    const g: number[] = [];
    for (let i = 0; i < xi.length; i++) {
        let w = 1.0;
        for (let j = 0; j < xi.length; j++) {
            if (j !== i) w *= (t - xi[j]) / (xi[i] - xi[j]);
        }
        g.push(w);
    }
    return g;
}

//------------------------------------------------------------------------------------------------
// freie Dehnung an der Stelle x [m im elastischen Stabteil], zwischen den Integrationspunkten als Polynom
export function kriech_freie_dehnung(sd: TSchichtElement, stand: TKriechStand, x: number): TFreieDehnung {
    const zbar = feste_hoehen(sd, x).zbar;
    const n = zbar.length;
    const h = zbar[n - 1] - zbar[0];
    const t = sd.xe > sd.xa ? (x - sd.xa) / (sd.xe - sd.xa) : 0.0;
    const g = lagrange_gewichte(stand.xi, t);
    const eps = new Array(n).fill(0.0);
    for (let s = 0; s < g.length; s++) {
        const zs = stand.zbar[s];
        const gleich_viele = zs.length === n;
        for (let i = 0; i < n; i++) {
            if (gleich_viele) {
                eps[i] += g[s] * stand.eps[s][i];
            } else {
                // Voute: andere Zahl von Teilschichten, gleicher Anteil über die Höhe
                const zb = zs[0] + (zbar[i] - zbar[0]) / h * (zs[zs.length - 1] - zs[0]);
                eps[i] += g[s] * freie_dehnung_bei({ zbar: zs, eps: stand.eps[s] }, zb);
            }
        }
    }
    return { zbar, eps };
}
