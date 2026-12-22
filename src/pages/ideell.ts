// Biegestab d2beam mit Bewehrung und Spannglied: ideelle Querschnittswerte und Vorspannung (sofortiger Verbund)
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
// Reine Rechnung ohne DOM.

import type { TSchichtLage } from './schicht_rechnen';
import type { TPolygonZeile } from './schichtquerschnitt';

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
}

export interface TIdeellWerte {
    A: number; I: number;           // [m²], [m⁴]
    zi: number;                     // ideelle Schwerachse ab Oberkante [m]
    stahl: { As: number; e: number; Es: number; satz: string }[];     // Betonstahl [m²], Abstand von der Achse [m], [MN/m²]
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
        spann.push({ name: l.spann, satz: l.satz ?? '', Ap: l.As / 1e4, e, a, ohne_verbund: l.ohne_verbund === true })
        Es_p.push(l.Es)
    }
    return { A: Ai, I: Ii, zi, stahl: stahl.map((l) => ({ As: l.As / 1e4, e: stahl_z(l) - zi, Es: l.Es, satz: l.satz ?? '' })), spann, Ec, h, Es_p }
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
// Spannungen [N/mm²] an der Stelle x (lokal im Teilelement der Länge L) aus N, M des Gesamtquerschnitts [kN, kNm] und
// der Vorspannung sigma_f [kN/m²] je Spannglied (schon mit dem Faktor des Lastfalls bzw. der Kombination):
//   σ(e) = (N − N_V) / A_i + (M − M_V) e / I_i   im Beton, n σ(e) im Betonstahl, n_p σ(e_p) + σ_p0 a im Spannglied
// Spannglied ohne Verbund: nur σ_p0 a + Δσ_p; zuwachs = Δσ_p aus ΔP
// (Temperatur linear über die Höhe und gleiches α_T für Beton und Stahl: keine Eigenspannungen)
export interface TIdeellSpannung {
    zbar: number; text: string; s: number; stahl: boolean; spann?: string; As?: number; satz?: string
    s0?: number                     // Spannglied: eingeprägte Vorspannung σ_p0 · a(x) [N/mm²] (ohne Verbundanteil)
}

export function ideell_spannungen(w: TIdeellWerte, x: number, L: number, N: number, M: number,
    sigma: { name: string; s: number; zuwachs: boolean }[]): TIdeellSpannung[] {
    let NV = 0, MV = 0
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
    const sc = (e: number) => ((N - NV) / w.A + (M - MV) * e / w.I) / 1000
    const erg: TIdeellSpannung[] = [
        { zbar: 0, text: 'Beton', s: sc(-w.zi), stahl: false },
        { zbar: w.h * 100, text: 'Beton', s: sc(w.h - w.zi), stahl: false },
    ]
    for (const st of w.stahl) erg.push({ zbar: (st.e + w.zi) * 100, text: 'Stahl', s: st.Es / w.Ec * sc(st.e), stahl: true, As: st.As * 1e4, satz: st.satz })
    w.spann.forEach((sp, i) => {
        let zuwachs = w.Es_p[i] / w.Ec * sc(ep[i])
        if (sp.ohne_verbund) zuwachs = ds[i] / 1000
        erg.push({
            zbar: (ep[i] + w.zi) * 100, text: 'Spannglied', s: zuwachs + s0[i] * ap[i] / 1000, stahl: true,
            spann: sp.name, As: sp.Ap * 1e4, satz: sp.satz, s0: s0[i] * ap[i] / 1000,
        })
    })
    return erg
}
