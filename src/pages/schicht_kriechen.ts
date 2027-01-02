// Kriechen und Schwinden im Schichtenstab mit linearem Material (Stufe K2) und mit den Kennlinien des gerissenen Querschnitts
// (Stufe K3), Entwurf doku/entwurf/schicht_kriechen_entwurf.md
//
// Je Integrationspunkt entlang des Stabes und je fester Höhe (oben, Mitte, unten jeder Teilschicht) stehen
//   eps  freie Dehnung des Betons aus Kriechen und Schwinden (mit dem Zusatz aus E(t)), der Stahl bekommt sie nicht
//   e_n  elastische Dehnung σ/E_cm des Betons am letzten bestätigten Zeitpunkt
// Der Zuwachs der Spannung im laufenden Schritt kriecht mit φ_h: mit c = φ_h und der Dehnung ε_m (ohne Wärmedehnung) gilt
//   ε_m − eps + c e_n = (1 + c) σ/E,
// der Beton hat also den effektiven Modul E/(1 + c), der Stahl behält E_s. Am Ende des Schritts geht c (σ − σ_n)/E in eps.
// c hat an jeder Höhe einen Wert: Beim nichtlinearen Kriechen (Gl. (3.7)) kriecht jede Faser nach ihrer eigenen Spannung.
// Mit Kennlinie steht links dasselbe ε*, rechts ε_σ(σ) + c σ/E (schicht_material.ts). Reißt eine Faser oder versagt sie auf Druck, ist
// ihre Spannung null, ihr Kriechen bleibt stehen, und ihre Spannungsgeschichte wird gelöscht.
//
// Einheiten: z in m ab Bezugsachse, z̄ in cm ab Oberkante, Flächen in m², Schnittgrößen in kN und kNm.

import { feste_hoehen, freie_dehnung_bei, lage_zbar, zeilen_bei, zref_bei, breite_bei_zeilen, type TFreieDehnung, type TSchichtElement, type TSchichtMaterial } from './schicht_rechnen';
import { druck_dehnung, type TKriechBeton, type TRissGedaechtnis } from './schicht_material';

export interface TKriechStelle {
    xi: number; x: number;             // Lage im Teilelement (0 … 1) und im elastischen Stabteil [m]
    zbar: number[]; z: number[];       // feste Höhen
    t: number[];                       // Anteil über die Höhe (0 oben, 1 unten) für die Temperatur
    A: number[];                       // Betonfläche je Höhe (Simpson), an den Lagen abgezogen [m²]
    eps: number[];
    e_n: number[];
    e_s: number[];                     // mit Kennlinie: Dehnung ε_σ dazu
}

// Stand am Ende einer Kombination für die Spannungen: freie Dehnungen der Stellen, schwind = Anteil aus dem Schwinden
export interface TKriechStand {
    xi: number[]; zbar: number[][]; eps: number[][]; schwind: number;
    // mit Rissen: Gedächtnis je Integrationspunkt und Festigkeiten im erreichten Alter (Faktoren auf f_cm und f_ctm)
    riss?: TRissGedaechtnis[]; f_druck: number; f_zug: number;
    // Spannglieder im Verbund, je Lage und Stelle [N/mm²]: Relaxationsverlust (positiv) und Änderung aus Kriechen und Schwinden
    relax: number[][]; verlust_cs: number[][];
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
    const st: TKriechStelle = { xi, x, zbar, z: [], t: [], A: new Array(n).fill(0.0), eps: new Array(n).fill(0.0), e_n: new Array(n).fill(0.0), e_s: new Array(n).fill(0.0) };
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
export function kriech_schnittgroessen(st: TKriechStelle, E: number, c_i: number[], alpha: number, To: number, Tu: number, ef: number): { N: number; M: number } {
    let N = 0.0, M = 0.0;
    for (let i = 0; i < st.z.length; i++) {
        const c = c_i[i];
        const E_eff = E / (1.0 + c);
        const frei = st.eps[i] - c * st.e_n[i] + c * zwang_dehnung(st, i, alpha, To, Tu, ef);
        const kraft = -E_eff * frei * st.A[i];
        N += kraft;
        M += kraft * st.z[i];
    }
    return { N, M };
}

//------------------------------------------------------------------------------------------------
// Ende eines Schritts: neue elastische Dehnungen aus der Gesamtdehnung ε0 + z κ, Rückgabe = Zuwachs je Höhe
export function kriech_uebernehmen(st: TKriechStelle, c_i: number[], eps0: number, kappa: number, alpha: number, To: number, Tu: number, ef: number): number[] {
    const zuwachs: number[] = [];
    for (let i = 0; i < st.z.length; i++) {
        const c = c_i[i];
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
// dasselbe mit der Kennlinie mat (E in N/mm²). frei[i] = true: Die Faser ist in diesem Schritt ohne Spannung (gerissen oder versagt)
export function kriech_uebernehmen_nl(st: TKriechStelle, mat: TSchichtMaterial, c_i: number[], E: number, eps0: number, kappa: number,
    alpha: number, To: number, Tu: number, ef: number): { zuwachs: number[]; frei: boolean[] } {
    const zuwachs: number[] = [];
    const frei: boolean[] = [];
    for (let i = 0; i < st.z.length; i++) {
        const c = c_i[i];
        const eps_m = eps0 + st.z[i] * kappa + zwang_dehnung(st, i, alpha, To, Tu, ef);
        const r = mat.beton(eps_m - st.eps[i] + c * st.e_n[i], st.zbar[i]);
        const ohne_spannung = r.s === 0.0 && (r.riss === true || r.versagt === true);
        frei.push(ohne_spannung);
        if (ohne_spannung) {
            st.e_n[i] = 0.0;
            st.e_s[i] = 0.0;
            zuwachs.push(0.0);
            continue;
        }
        const e_neu = r.s / E;
        const de = e_neu - st.e_n[i];
        st.eps[i] += c * de;
        st.e_n[i] = e_neu;
        st.e_s[i] = eps_m - st.eps[i];
        zuwachs.push(de);
    }
    return { zuwachs, frei };
}

//------------------------------------------------------------------------------------------------
// Festigkeit mit dem Alter geändert (Faktor auf f_cm von alt auf neu): Die Kennlinie wird steifer, die vorhandene Dehnung geht davon
// nicht zurück. Der Unterschied kommt zur freien Dehnung, nur neue Spannungen folgen der neuen Kennlinie
export function kriech_festigkeit(st: TKriechStelle, sd: TSchichtElement, neu: number): void {
    const k = sd.q.beton_nl;
    if (!k) return;
    const E = sd.q.Ecm;
    for (let i = 0; i < st.e_n.length; i++) {
        if (!(st.e_n[i] < 0.0)) continue;
        const fallend = -st.e_s[i] > k.eps_c1 / 1000.0;
        const e_s = druck_dehnung(E * st.e_n[i], E, k, neu, fallend);
        st.eps[i] += st.e_s[i] - e_s;
        st.e_s[i] = e_s;
    }
}

//------------------------------------------------------------------------------------------------
// Beton mit Kriechen für die Kennlinien und freie Dehnung ε_frei = eps − c e_n im laufenden Schritt
export function kriech_beton(st: TKriechStelle, c_i: number[], schwind: number, f_druck: number, f_zug: number,
    ohne_neue_risse: boolean): { beton: TKriechBeton; frei: TFreieDehnung } {
    const eps: number[] = [];
    for (let i = 0; i < st.eps.length; i++) eps.push(st.eps[i] - c_i[i] * st.e_n[i]);
    return { beton: { zbar: st.zbar, c: c_i, eps: st.eps, schwind, f_druck, f_zug, ohne_neue_risse }, frei: { zbar: st.zbar, eps } };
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
// Gewichte der Stellen xi für den Wert an der Stelle t, zwischen zwei Stellen linear (am Riss springt das Kriechen, ein Polynom
// würde dort schwingen), außerhalb der Wert der äußeren Stelle
function lineare_gewichte(xi: number[], t: number): number[] {
    const g = new Array(xi.length).fill(0.0);
    const n = xi.length;
    if (t <= xi[0]) { g[0] = 1.0; return g; }
    if (t >= xi[n - 1]) { g[n - 1] = 1.0; return g; }
    for (let i = 0; i + 1 < n; i++) {
        if (t > xi[i + 1]) continue;
        const f = (t - xi[i]) / (xi[i + 1] - xi[i]);
        g[i] = 1.0 - f;
        g[i + 1] = f;
        break;
    }
    return g;
}

// Lage von x [m im elastischen Stabteil] im Teilelement (0 … 1)
function lage_im_element(sd: TSchichtElement, x: number): number {
    if (!(sd.xe > sd.xa)) return 0.0;
    return (x - sd.xa) / (sd.xe - sd.xa);
}

// Index des Integrationspunkts, der der Stelle x am nächsten liegt
export function naechste_stelle(sd: TSchichtElement, stand: TKriechStand, x: number): number {
    const t = lage_im_element(sd, x);
    let best = 0;
    for (let i = 1; i < stand.xi.length; i++) {
        if (Math.abs(stand.xi[i] - t) < Math.abs(stand.xi[best] - t)) best = i;
    }
    return best;
}

//------------------------------------------------------------------------------------------------
// Wert an der Stelle x [m im elastischen Stabteil] aus den Werten der Integrationspunkte (je Lage eine Zeile)
export function kriech_lagenwerte(sd: TSchichtElement, stand: TKriechStand, x: number, werte: number[][]): number[] {
    const t = lage_im_element(sd, x);
    let g = lagrange_gewichte(stand.xi, t);
    if (stand.riss) g = lineare_gewichte(stand.xi, t);
    const erg: number[] = [];
    for (const zeile of werte) {
        let summe = 0.0;
        for (let s = 0; s < g.length; s++) summe += g[s] * zeile[s];
        erg.push(summe);
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
// freie Dehnung an der Stelle x [m im elastischen Stabteil], zwischen den Integrationspunkten als Polynom, mit Rissen linear
export function kriech_freie_dehnung(sd: TSchichtElement, stand: TKriechStand, x: number): TFreieDehnung {
    const zbar = feste_hoehen(sd, x).zbar;
    const n = zbar.length;
    const h = zbar[n - 1] - zbar[0];
    const t = lage_im_element(sd, x);
    let g = lagrange_gewichte(stand.xi, t);
    if (stand.riss) g = lineare_gewichte(stand.xi, t);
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
