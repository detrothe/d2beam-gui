// Timoshenko-Stab mit Bewehrung und Spannglied: ideelle Querschnittswerte und Vorspannung (sofortiger Verbund)
//
// Der linear-elastische Querschnitt (A, I, Schwerpunkt z_so ab Oberkante, Höhe h, E) bekommt die Bewehrungslagen des
// Teilelements mit n = E_s / E und das Spannglied mit n_p = E_p / E (Lagen als Punktflächen, Beton dort mitgezählt:
// Faktor n − 1):
//   ideelle Schwerachse z_i aus Beton und Betonstahl (das Spannglied läuft in x schräg und zählt dort nicht mit,
//   wie beim Schichtenstab), die Systemlinie liegt dort; die Verschiebung gegen den Betonschwerpunkt wird nicht als
//   Exzentrizität angesetzt
//   A_i = A + Σ (n − 1) A_s + (n_p − 1) A_p
//   I_i = I + A (z_so − z_i)² + Σ (n − 1) A_s (z_s − z_i)² + (n_p − 1) A_p · Mittel über das Teilelement von (z_p − z_i)²
// Vorspannung σ_p0 im Spannglied: Vordehnung ε_p0 = σ_p0 / E_p der Lage, also im Querschnitt die Schnittgrößen aus der
// Vordehnung N_V(x) = P_0 a(x), M_V(x) = P_0 a(x) e(x) mit P_0 = σ_p0 A_p, a = Anteil (Übertragungslänge),
// e = z_p − z_i (nach unten positiv). N = EA_i ε + N_V und M = EI_i κ + M_V sind Schnittgrößen des Gesamtquerschnitts
// (statisch bestimmt null, sonst Zwang), wie beim Schichtenstab. Je Teilelement ist z_p quadratisch und a linear
// (Teilung an den Punkten des Spannglieds), M_V also ein Polynom 3. Grades.
// Spannglied ohne Verbund (P3): zählt nicht zu A_i und I_i, nur N_V und M_V aus seiner Kraft; der Zuwachs ΔP kommt aus
// spannglieder_ohne_verbund_rechnen (rechnen.ts) als eigene Elementlast.
// Kriechen, Schwinden und Relaxation (Zeitschritte im Timoshenko-Stab, kr_…): Der Beton bekommt eine freie Dehnung, die
// linear über die Höhe verläuft, ε_0(e) = e0 + k0 e, das Spannglied den Spannungsverlust Δσ_pr. Der Verbund hält beides
// zusammen, im Querschnitt entstehen Eigenspannungen. Nach außen wirkt das wie eine Vordehnung eps und Vorkrümmung kap des
// ganzen Querschnitts (ideell_zeit_vordehnung).
// Temperatur: T(e) = T_s + T' e, T_s in der ideellen Schwerachse. Der ganze Querschnitt dehnt sich mit α_T des Betons (im
// Timoshenko-Stab: ε_T = α_T T_s, κ_T = α_T T'). Dehnt sich der Stahl stärker (α_s > α_T), drückt der Unterschied wie eine negative
// Vordehnung: σ = −E_s (α_s − α_T) T(e_s), also N_V und M_V wie bei der Vorspannung (waerme_polynome).
// Reine Rechnung ohne DOM.

import type { TSchichtLage } from './schicht_rechnen';
import type { TRelaxation } from './spannstahl_relaxation';
import { ALPHA_T_STAHL, type TPolygonZeile } from './schichtquerschnitt';

// Daten eines Teilelements (gesetzt in cad_rechnen, gelesen in rechnen)
export interface TIdeellElement {
    lagen: TSchichtLage[];      // Betonstahl- und Spannstahllagen im Teilelement
    x0: number; x1: number;     // Lage im elastischen Stabteil [m]
    mit_spannglied: boolean;    // durch den Stab läuft ein Spannglied: Vorspannung über das Spannglied, nicht zentrisch
    stab: string;
}

export interface TIdeellSpann {
    name: string; satz: string;
    Ap: number;                     // [m²]
    e: [number, number, number];    // Abstand von der Systemlinie [m], nach unten positiv, bei x = 0, L/2, L (lokal)
    a: [number, number];            // Anteil der Vorspannung bei x = 0 und L
    ohne_verbund: boolean;
    e2: number;                     // Mittel von e² über das Teilelement [m²]
    fpk: number;                    // Zugfestigkeit [kN/m²], 0 = nicht bekannt
    relaxation?: TRelaxation;       // fehlt = keine
    alphaT: number;                 // Wärmedehnzahl [1/K]
}

export interface TIdeellWerte {
    A: number; I: number;           // [m²], [m⁴]
    zi: number;                     // ideelle Schwerachse ab Oberkante [m]
    stahl: { As: number; e: number; Es: number; satz: string; alphaT: number }[];     // Betonstahl [m²], Abstand von der Achse [m], [MN/m²], [1/K]
    h: number;                      // Höhe [m]
    Es_p: number[];                 // E_p je Spannglied [MN/m²]
    spann: TIdeellSpann[];
    Ec: number;                     // [MN/m²]
}

//------------------------------------------------------------------------------------------------
// A, I [m², m⁴], zso, h [m] ab Oberkante, Ec [MN/m²]
export function ideelle_werte(A: number, I: number, zso: number, h: number, Ec: number, el: TIdeellElement): TIdeellWerte {
    const Z: TPolygonZeile[] = [{ b: 0, z: 0 }, { b: 0, z: h * 100 }]
    const stahl_z = (l: TSchichtLage) => (l.lage.bezug === 'u' ? h * 100 - l.lage.z : l.lage.z) / 100
    let Ai = A, S = A * zso
    const stahl = el.lagen.filter((l) => !l.spann)
    for (const l of stahl) {
        const dA = (l.Es / Ec - 1) * l.As / 1e4
        Ai += dA; S += dA * stahl_z(l)
    }
    const zi = S / Ai
    let Ii = I + A * (zso - zi) ** 2
    for (const l of stahl) Ii += (l.Es / Ec - 1) * l.As / 1e4 * (stahl_z(l) - zi) ** 2
    const spann: TIdeellSpann[] = [], Es_p: number[] = []
    for (const l of el.lagen) {
        if (!l.spann) continue
        const zp = (x: number) => (l.z_bei ? l.z_bei(x, Z) : stahl_z(l) * 100) / 100 - zi
        const e: [number, number, number] = [zp(el.x0), zp((el.x0 + el.x1) / 2), zp(el.x1)]
        const a: [number, number] = [l.vd_anteil?.(el.x0) ?? 1, l.vd_anteil?.(el.x1) ?? 1]
        const dA = (l.Es / Ec - 1) * l.As / 1e4
        if (!l.ohne_verbund) Ai += dA
        // Mittel von e² über das Teilelement, e quadratisch: Gauss mit 3 Punkten (exakt bis Grad 5)
        const c = poly_quadratisch(e, 1)
        const g = [0.5 - Math.sqrt(0.15), 0.5, 0.5 + Math.sqrt(0.15)], w = [5 / 18, 8 / 18, 5 / 18]
        let m = 0
        for (let i = 0; i < 3; i++) m += w[i] * poly_wert(c, g[i]) ** 2
        if (!l.ohne_verbund) Ii += dA * m
        spann.push({ name: l.spann, satz: l.satz ?? '', Ap: l.As / 1e4, e, a, ohne_verbund: l.ohne_verbund === true, e2: m, fpk: (l.fpk ?? 0) * 1000, relaxation: l.relaxation, alphaT: l.alphaT ?? ALPHA_T_STAHL })
        Es_p.push(l.Es)
    }
    return { A: Ai, I: Ii, zi, stahl: stahl.map((l) => ({ As: l.As / 1e4, e: stahl_z(l) - zi, Es: l.Es, satz: l.satz ?? '', alphaT: l.alphaT ?? ALPHA_T_STAHL })), spann, Ec, h, Es_p }
}

//------------------------------------------------------------------------------------------------
// Polynome als Koeffizienten c[0] + c[1] x + c[2] x² + …
function poly_wert(c: number[], x: number): number {
    let s = 0
    for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]
    return s
}
function poly_mal(a: number[], b: number[]): number[] {
    const c = new Array(a.length + b.length - 1).fill(0)
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i + j] += a[i] * b[j]
    return c
}
// Stammfunktion mit Wert 0 bei x = 0
function poly_int(c: number[]): number[] {
    return [0, ...c.map((v, i) => v / (i + 1))]
}
// Quadratisches Polynom durch die Werte bei 0, L/2, L
function poly_quadratisch(v: [number, number, number], L: number): number[] {
    return [v[0], (-3 * v[0] + 4 * v[1] - v[2]) / L, (2 * v[0] - 4 * v[1] + 2 * v[2]) / (L * L)]
}

//------------------------------------------------------------------------------------------------
// Vorspannung im Teilelement der Länge L: Schnittgrößen aus der Vordehnung als Polynome in x [kN, kNm];
// sigma [kN/m²], name '' = alle Spannglieder im Teilelement
export function vorspann_polynome(spann: TIdeellSpann[], sigma: number, name: string, L: number): { NV: number[]; MV: number[] } {
    let NV = [0, 0], MV = [0, 0, 0, 0]
    for (const s of spann) {
        if (name !== '' && s.name !== name) continue
        const P0 = sigma * s.Ap
        const a = [s.a[0] * P0, (s.a[1] - s.a[0]) * P0 / L]
        NV = NV.map((v, i) => v + a[i])
        const m = poly_mal(a, poly_quadratisch(s.e, L))
        MV = MV.map((v, i) => v + (m[i] ?? 0))
    }
    return { NV, MV }
}

//------------------------------------------------------------------------------------------------
// Temperatur linear über die Höhe, auf die ideelle Schwerachse bezogen
export interface TIdeellTemperatur {
    Ts: number;                     // Temperatur in der Achse [K]
    dT: number;                     // Zunahme nach unten (T_u − T_o) / h [K/m]
    alphaT: number;                 // α_T des Betons [1/K]
}

// Spannung σ_V [kN/m²] im Stahl (E_s [MN/m²], α_s) bei e aus seiner gegenüber dem Beton größeren Wärmedehnung
function waerme_spannung(temp: TIdeellTemperatur, e: number, Es: number, alpha_s: number): number {
    return -Es * 1000 * (alpha_s - temp.alphaT) * (temp.Ts + temp.dT * e)
}

// Schnittgrößen N_V, M_V daraus als Polynome in x [kN, kNm]: Betonstahl konstant, Spannglied im Verbund mit e(x) quadratisch
export function waerme_polynome(w: TIdeellWerte, temp: TIdeellTemperatur, L: number): { NV: number[]; MV: number[] } {
    const NV = [0, 0, 0], MV = [0, 0, 0, 0, 0]
    for (const st of w.stahl) {
        const N = st.As * waerme_spannung(temp, st.e, st.Es, st.alphaT)
        NV[0] += N
        MV[0] += N * st.e
    }
    for (let i = 0; i < w.spann.length; i++) {
        const sp = w.spann[i]
        if (sp.ohne_verbund) continue
        const e = poly_quadratisch(sp.e, L)
        const steif = w.Es_p[i] * 1000 * sp.Ap * (sp.alphaT - temp.alphaT)
        const n = [-steif * (temp.Ts + temp.dT * e[0]), -steif * temp.dT * e[1], -steif * temp.dT * e[2]]
        const m = poly_mal(n, e)
        for (let k = 0; k < n.length; k++) NV[k] += n[k]
        for (let k = 0; k < m.length; k++) MV[k] += m[k]
    }
    return { NV, MV }
}

// dasselbe an der Stelle x
export function waerme_schnittgroessen(w: TIdeellWerte, temp: TIdeellTemperatur, x: number, L: number): { NV: number; MV: number } {
    const p = waerme_polynome(w, temp, L)
    return { NV: poly_wert(p.NV, x), MV: poly_wert(p.MV, x) }
}

// Spannung σ_V [kN/m²] im Spannglied i (im Verbund) an der Stelle x
export function waerme_spannung_spannglied(w: TIdeellWerte, temp: TIdeellTemperatur, i: number, x: number, L: number): number {
    if (w.spann[i].ohne_verbund) return 0
    return waerme_spannung(temp, spann_e_bei(w, i, x, L), w.Es_p[i], w.spann[i].alphaT)
}

//------------------------------------------------------------------------------------------------
// Verlängerung der Spanngliedachse im Teilelement [m] aus der Verformung des Stabes (Spannglied ohne Verbund):
//   Δ = ∫ (u' + e β') dx = [u] + [e β] − ∫ e' β dx mit β = −φ (φ im Uhrzeigersinn)
// feld(x) = u, φ im Stab; φ ist zwischen den Stellen knicke (Einzellasten) glatt: dort Gauss mit 5 Punkten
export function spannglied_verlaengerung(e: [number, number, number], L: number, knicke: number[],
    feld: (x: number) => { u: number; phi: number }): number {
    const c = poly_quadratisch(e, L)
    const a = feld(0), b = feld(L)
    let summe = b.u - a.u - e[2] * b.phi + e[0] * a.phi
    const xi = [-0.906179845938664, -0.538469310105683, 0, 0.538469310105683, 0.906179845938664]
    const w = [0.236926885056189, 0.478628670499366, 0.568888888888889, 0.478628670499366, 0.236926885056189]
    const grenzen = [0]
    for (const x of [...knicke].sort((p, q) => p - q)) {
        if (x > 0 && x < L) grenzen.push(x)
    }
    grenzen.push(L)
    for (let i = 0; i + 1 < grenzen.length; i++) {
        const h = (grenzen[i + 1] - grenzen[i]) / 2, xm = (grenzen[i + 1] + grenzen[i]) / 2
        for (let k = 0; k < 5; k++) {
            const x = xm + h * xi[k]
            summe += h * w[k] * (c[1] + 2 * c[2] * x) * feld(x).phi
        }
    }
    return summe
}

//------------------------------------------------------------------------------------------------
// Beidseitig eingespannter Timoshenko-Stab (Länge L, EI, eta = EI / GA_s, EA) mit den Schnittgrößen N_V, M_V aus einer
// Vordehnung: N = N̄, V = V̄, M = M̄0 + V̄ x aus u(L) = 0, β(L) = 0, w(L) = 0 mit
//   ε = (N − N_V) / EA, κ = β' = (M − M_V) / EI, w' = −β + V / GA_s (β gegen den Uhrzeigersinn)
// Ergebnis: Einspannschnittgrößen und die Verschiebungen u, w, φ (φ im Uhrzeigersinn = −β) im Stab
export function einspannung_vordehnung(NV: number[], MV: number[], L: number, EA: number, EI: number, eta: number) {
    const JN = poly_int(NV), J = poly_int(MV), K = poly_int(J)
    const I0 = poly_wert(J, L), I1 = poly_wert(poly_int(poly_mal([0, 1], MV)), L)
    const N = poly_wert(JN, L) / L
    const V = 12 * (I1 - I0 * L / 2) / (L * L * L + 12 * eta * L)
    const M0 = I0 / L - V * L / 2
    const feld = (x: number) => {
        const beta = (M0 * x + V * x * x / 2 - poly_wert(J, x)) / EI
        const w = -(M0 * x * x / 2 + V * x ** 3 / 6 - poly_wert(K, x)) / EI + V * x * eta / EI
        const u = (N * x - poly_wert(JN, x)) / EA
        return { u, w, phi: -beta }
    }
    return { N, V, M0, ML: M0 + V * L, feld }
}

//------------------------------------------------------------------------------------------------
// Zeitabhängige Dehnungen an einer Stelle (Zustand im Zeitschritt bzw. am Ende der Kombination)
export interface TIdeellZeit {
    e0: number; k0: number;         // freie Dehnung des Betons aus Kriechen und Schwinden: e0 + k0 e [-], [1/m]
    eps: number; kap: number;       // daraus und aus der Relaxation: Vordehnung und Vorkrümmung des ganzen Querschnitts
    relax: number[];                // je Spannglied: Verlust Δσ_pr aus Relaxation [kN/m²], positiv
    verlust_cs: number[];           // je Spannglied: Änderung von σ_p aus Kriechen und Schwinden [kN/m²], negativ = Verlust
}

//------------------------------------------------------------------------------------------------
// Abstand des Spannglieds i von der Systemlinie an der Stelle x [m] und Anteil seiner Vorspannung dort
export function spann_e_bei(w: TIdeellWerte, i: number, x: number, L: number): number {
    return poly_wert(poly_quadratisch(w.spann[i].e, L), x)
}
export function spann_anteil_bei(w: TIdeellWerte, i: number, x: number, L: number): number {
    const a = w.spann[i].a
    return a[0] + (a[1] - a[0]) * x / L
}

//------------------------------------------------------------------------------------------------
// Vordehnung und Vorkrümmung des ganzen Querschnitts aus der freien Dehnung des Betons und der Relaxation:
//   eps = (E_c A_cn e0 + E_c S_cn k0 + Σ A_p Δσ_pr) / EA_i,  kap = (E_c S_cn e0 + E_c I_cn k0 + Σ A_p Δσ_pr e_p) / EI_i
// A_cn, S_cn, I_cn = Beton ohne die Flächen der Lagen. S_cn und I_cn als Rest aus A_i, I_i: eine gleichmäßige freie Dehnung
// aller Teile gibt dann keine Krümmung, passend zu N = EA_i ε und M = EI_i κ ohne Kopplung
export function ideell_zeit_vordehnung(w: TIdeellWerte, x: number, L: number, e0: number, k0: number, relax: number[]): { eps: number; kap: number } {
    let A = w.A, S = 0, I = w.I
    for (const st of w.stahl) {
        const nA = st.Es / w.Ec * st.As
        A -= nA
        S -= nA * st.e
        I -= nA * st.e * st.e
    }
    let N = 0, M = 0
    for (let i = 0; i < w.spann.length; i++) {
        const sp = w.spann[i]
        const ep = spann_e_bei(w, i, x, L)
        if (!sp.ohne_verbund) {
            const nA = w.Es_p[i] / w.Ec * sp.Ap
            A -= nA
            S -= nA * ep
            I -= nA * sp.e2                // wie in I_i
        }
        N += sp.Ap * relax[i]
        M += sp.Ap * relax[i] * ep
    }
    const Ec = w.Ec * 1000                 // kN/m²
    return { eps: (A * e0 + S * k0 + N / Ec) / w.A, kap: (S * e0 + I * k0 + M / Ec) / w.I }
}

//------------------------------------------------------------------------------------------------
// Spannungen [N/mm²] an der Stelle x (lokal im Teilelement der Länge L) aus N, M des Gesamtquerschnitts [kN, kNm] und
// der Vorspannung sigma_f [kN/m²] je Spannglied (schon mit dem Faktor des Lastfalls bzw. der Kombination):
//   σ(e) = (N − N_V) / A_i + (M − M_V) e / I_i   im Beton, n σ(e) im Betonstahl, n_p σ(e_p) + σ_p0 a im Spannglied
// Spannglied ohne Verbund: nur σ_p0 a + Δσ_p; zuwachs = Δσ_p aus ΔP
// Mit zeit (Kriechen, Schwinden, Relaxation): Dehnung des Querschnitts um eps + kap e größer, Beton davon ohne e0 + k0 e,
// Spannglied ohne den Relaxationsverlust
// Mit temp: N_V und M_V aus der größeren Wärmedehnung des Stahls dazu, seine Spannung um σ_V kleiner (bei gleichem α_T: keine
// Eigenspannungen)
export interface TIdeellSpannung {
    zbar: number; text: string; s: number; stahl: boolean; spann?: string; As?: number; satz?: string
    s0?: number                     // Spannglied: eingeprägte Vorspannung σ_p0 · a(x) [N/mm²] (ohne Verbundanteil)
    cs?: number; pr?: number        // Spannglied: Änderung aus Kriechen und Schwinden bzw. aus Relaxation [N/mm²], negativ = Verlust
}

export function ideell_spannungen(w: TIdeellWerte, x: number, L: number, N: number, M: number,
    sigma: { name: string; s: number; zuwachs: boolean }[], zeit?: TIdeellZeit | null, temp?: TIdeellTemperatur | null): TIdeellSpannung[] {
    let NV = 0, MV = 0
    if (temp) {
        const sg = waerme_schnittgroessen(w, temp, x, L)
        NV = sg.NV
        MV = sg.MV
    }
    const ep = w.spann.map((sp) => poly_wert(poly_quadratisch(sp.e, L), x))
    const ap = w.spann.map((sp) => sp.a[0] + (sp.a[1] - sp.a[0]) * x / L)
    const s0 = w.spann.map(() => 0)
    const ds = w.spann.map(() => 0)
    for (const sg of sigma) w.spann.forEach((sp, i) => {
        if (sg.name !== '' && sg.name !== sp.name) return
        if (sg.zuwachs) ds[i] += sg.s
        else s0[i] += sg.s
        NV += sg.s * sp.Ap * ap[i]
        MV += sg.s * sp.Ap * ap[i] * ep[i]
    })
    // Stahl: aus der Dehnung des Querschnitts, auf E_c bezogen; Beton: ohne seine freie Dehnung
    const ss = (e: number) => {
        let s = ((N - NV) / w.A + (M - MV) * e / w.I) / 1000
        if (zeit) s += w.Ec * (zeit.eps + zeit.kap * e)
        return s
    }
    const sc = (e: number) => {
        let s = ss(e)
        if (zeit) s -= w.Ec * (zeit.e0 + zeit.k0 * e)
        return s
    }
    const erg: TIdeellSpannung[] = [
        { zbar: 0, text: 'Beton', s: sc(-w.zi), stahl: false },
        { zbar: w.h * 100, text: 'Beton', s: sc(w.h - w.zi), stahl: false },
    ]
    for (const st of w.stahl) {
        let s = st.Es / w.Ec * ss(st.e)
        if (temp) s += waerme_spannung(temp, st.e, st.Es, st.alphaT) / 1000
        erg.push({ zbar: (st.e + w.zi) * 100, text: 'Stahl', s, stahl: true, As: st.As * 1e4, satz: st.satz })
    }
    w.spann.forEach((sp, i) => {
        let zuwachs = w.Es_p[i] / w.Ec * ss(ep[i])
        if (temp) zuwachs += waerme_spannung_spannglied(w, temp, i, x, L) / 1000
        if (sp.ohne_verbund) zuwachs = ds[i] / 1000
        if (zeit) zuwachs -= zeit.relax[i] / 1000
        const zeile: TIdeellSpannung = {
            zbar: (ep[i] + w.zi) * 100, text: 'Spannglied', s: zuwachs + s0[i] * ap[i] / 1000, stahl: true,
            spann: sp.name, As: sp.Ap * 1e4, satz: sp.satz, s0: s0[i] * ap[i] / 1000,
        }
        if (zeit) {
            zeile.cs = zeit.verlust_cs[i] / 1000
            zeile.pr = -zeit.relax[i] / 1000
        }
        erg.push(zeile)
    })
    return erg
}
