// Schichtenstab, Stufe 4 (Modell 3): nichtlineare Kennlinien der Schichten für die Materialschnittstelle
// TSchichtMaterial (schicht_rechnen.ts). Vorzeichen: Zug positiv, ε mechanisch (ohne Wärmedehnung), σ und E in N/mm².
//
// Beton (EN 1992-1-1, 3.1.5, Rechenwerte mit Mittelwerten f_cm, f_ctm, E_cm):
//   Druck   σ = −f_cm (k η − η²) / (1 + (k − 2) η),  η = |ε| / ε_c1,  k = 1,05 E_cm ε_c1 / f_cm,  bis ε_cu1,
//           darüber σ = 0 (Druckversagen)
//   Zug     σ = E_cm ε bis zur Rissdehnung ε_cr = f_ctm / E_cm, danach σ = 0 (gerissen; die Zugversteifung steckt im Zuggurt der Lagen)
// Ohne Betonklasse (freie Werte): Druck linear mit E_cm, keine Zugfestigkeit.
//
// Betonstahl bilinear mit Verfestigung (wie DIN_Stahl_7_01 in s3d, charakteristische Werte der Sorte):
//   σ = E_s ε bis f_yk, dann linear bis f_t = k f_yk bei ε_uk, darüber σ = f_t (Bruch, gemeldet)
// Ohne Stahlsorte (freie Werte): linear.
//
// Zugversteifung mit dem Zuggurtmodell (Entwurf, „Ausblick: Verbund“, V1; Marti, Alvarez, Kaufmann & Sigrist 1998)
// als Kennlinie der Lage, sobald der Beton auf ihrer Höhe gerissen ist: Die Dehnung aus der Kinematik ist die
// mittlere Stahldehnung ε_sm zwischen zwei Rissen, die Spannung für das Gleichgewicht ist die Stahlspannung σ_sr im
// Riss (dort trägt der gerissene Beton nichts, deshalb ist die Zugversteifung genau einmal drin). Verbundspannung
// starr-plastisch τ_b0 = 2 f_ctm (Stahl elastisch), τ_b1 = f_ctm (Stahl fließt), Rissabstand s_r = λ s_r0 mit
// s_r0 = Ø (1 − ρ) / (4 ρ), ρ = A_s / A_c,eff (EC 2 7.3.2: h_c,eff = min(2,5 (h − d), h/2) vom näheren Rand).
// Ohne Ø oder ohne f_ctm (keine Betonklasse): blanker Stahl.
//
// Noch ohne Gedächtnis (Entlastung); das folgt mit der nichtlinearen Systemrechnung.

import { type TSchichtElement, type TSchichtLage, type TSchichtMaterial, type TMaterialPunkt, zeilen_bei } from './schicht_rechnen';
import { lage_z, type TPolygonZeile } from './schichtquerschnitt';
import type { TBetonKlasse, TStahlSorte } from './normen';

export const LAMBDA_SR = 2 / 3          // Voreinstellung Rissabstand s_r = λ s_r0 (Bandbreite 0,5 … 1)

export function beton_ec2(eps: number, Ec: number, k: TBetonKlasse | null | undefined): TMaterialPunkt {
    if (eps >= 0) {
        const fct = k ? k.fctm : 0
        if (Ec * eps <= fct) return { s: Ec * eps, Et: Ec }
        return { s: 0, Et: 0, riss: true }
    }
    if (!k) return { s: Ec * eps, Et: Ec }
    const ec1 = k.eps_c1 / 1000, ecu = k.eps_cu1 / 1000, fc = k.fcm
    const eta = -eps / ec1
    if (-eps > ecu) return { s: 0, Et: 0, versagt: true }
    const kk = 1.05 * Ec * ec1 / fc
    const n = 1 + (kk - 2) * eta
    const f = (kk * eta - eta * eta) / n
    const df = ((kk - 2 * eta) * n - (kk * eta - eta * eta) * (kk - 2)) / (n * n)
    return { s: -fc * f, Et: fc * df / ec1 }
}

export function stahl_bilinear(eps: number, Es: number, st: TStahlSorte | null | undefined): TMaterialPunkt {
    if (!st) return { s: Es * eps, Et: Es }
    const e = Math.abs(eps), sg = Math.sign(eps)
    const fy = st.fyk, ey = fy / Es, ft = st.k * fy, eu = st.eps_uk / 1000
    if (e <= ey) return { s: Es * eps, Et: Es }
    if (e <= eu && eu > ey) {
        const Eh = (ft - fy) / (eu - ey)
        return { s: sg * (fy + Eh * (e - ey)), Et: Eh, fliesst: true }
    }
    return { s: sg * ft, Et: 0, fliesst: true, bruch: true }
}

//------------------------------------------------------------------------------------------------
// Zuggurt einer Lage: Ø [mm], ρ_eff, Rissabstand s_r [mm], Verbundspannungen [N/mm²], Stahl, E_c
export interface TZuggurt {
    d: number; rho: number; sr: number; tb0: number; tb1: number; Es: number; st: TStahlSorte | null | undefined; Ec: number
    Ac_eff: number; hc_eff: number     // [cm²], [cm]
}

// mittlere Stahldehnung ε_sm zur Stahlspannung im Riss σ_sr ≥ 0 (Stahlspannung über die halbe Rissabstand a linear mit
// der Steigung 4 τ_b / Ø, im fließenden Bereich mit τ_b1)
export function zuggurt_eps_m(s: number, p: TZuggurt): number {
    const a = p.sr / 2, k0 = 4 * p.tb0 / p.d, k1 = 4 * p.tb1 / p.d, Es = p.Es
    const fy = p.st ? p.st.fyk : Infinity
    if (s <= fy) return (s - k0 * a / 2) / Es
    const ey = fy / Es, ft = p.st!.k * fy, eu = p.st!.eps_uk / 1000
    const Esh = eu > ey ? (ft - fy) / (eu - ey) : 1e-6 * Es
    const x1 = (s - fy) / k1
    if (x1 < a) return (x1 * (ey + (s - fy) / (2 * Esh)) + (a - x1) * (fy - k0 * (a - x1) / 2) / Es) / a
    return ey + (s - fy - k1 * a / 2) / Esh
}

// Stahlspannung im Riss zur mittleren Dehnung (Umkehrung von zuggurt_eps_m), mit Rissbreite w = s_r (ε_sm − ε_cm) [mm]
export function stahl_zuggurt(eps: number, p: TZuggurt): TMaterialPunkt {
    const a = p.sr / 2, k0 = 4 * p.tb0 / p.d
    const fy = p.st ? p.st.fyk : Infinity
    const ecm = k0 * a / 2 * p.rho / ((1 - p.rho) * p.Ec)          // mittlere Betondehnung zwischen den Rissen
    const w = (e: number) => Math.max(0, p.sr * (e - ecm))
    let s = p.Es * eps + k0 * a / 2
    if (s <= fy) return { s, Et: p.Es, riss: true, sr: p.sr, w: w(eps) }
    const ft = p.st!.k * fy
    if (eps >= zuggurt_eps_m(ft, p)) return { s: ft, Et: 0, riss: true, fliesst: true, bruch: true, sr: p.sr, w: w(eps) }
    let lo = fy, hi = ft
    for (let i = 0; i < 60; i++) { s = (lo + hi) / 2; if (zuggurt_eps_m(s, p) < eps) lo = s; else hi = s }
    s = (lo + hi) / 2
    const h = 1e-6 * ft, s1 = Math.max(fy, s - h), s2 = Math.min(ft, s + h)
    const Et = (s2 - s1) / (zuggurt_eps_m(s2, p) - zuggurt_eps_m(s1, p))
    return { s, Et, riss: true, fliesst: true, sr: p.sr, w: w(eps) }
}

// Fläche [cm²] des Polygons zwischen z̄1 und z̄2 [cm] (Breite je Abschnitt linear)
function flaeche_zwischen(Z: TPolygonZeile[], z1: number, z2: number): number {
    let A = 0
    for (let i = 0; i + 1 < Z.length; i++) {
        const za = Z[i].z, ze = Z[i + 1].z
        if (ze <= za) continue
        const a = Math.max(za, z1), e = Math.min(ze, z2)
        if (e <= a) continue
        const b = (z: number) => Z[i].b + (Z[i + 1].b - Z[i].b) * (z - za) / (ze - za)
        A += (b(a) + b(e)) / 2 * (e - a)
    }
    return A
}

// Zuggurte aller Lagen des Teilelements (Geometrie in der Elementmitte); null = ohne Ø oder ohne f_ctm
export function zuggurte(sd: TSchichtElement): Map<TSchichtLage, TZuggurt | null> {
    const erg = new Map<TSchichtLage, TZuggurt | null>()
    const k = sd.q.beton_nl ?? null
    const Z = zeilen_bei(sd, (sd.xa + sd.xe) / 2)
    const zo = Z[0].z, h = Z[Z.length - 1].z - zo
    const lambda = sd.q.lambda_sr ?? LAMBDA_SR
    for (const l of sd.lagen) {
        const d = l.lage.d ?? 0
        if (!k || !(k.fctm > 0) || !(d > 0) || !(h > 0)) { erg.set(l, null); continue }
        const zl = lage_z(l.lage, Z) - zo
        const unten = zl > h / 2
        const c = unten ? h - zl : zl                               // Abstand vom näheren Rand (h − d)
        const hc = Math.min(2.5 * c, h / 2)
        const [b1, b2] = unten ? [zo + h - hc, zo + h] : [zo, zo + hc]
        const Ac = flaeche_zwischen(Z, b1, b2)
        // alle Lagen im selben Zuggurt tragen gemeinsam
        const As = sd.lagen.filter((m) => { const z = lage_z(m.lage, Z); return z >= b1 - 1e-9 && z <= b2 + 1e-9 }).reduce((s, m) => s + m.As, 0)
        const rho = Ac > 0 ? Math.min(As / Ac, 0.5) : 0
        if (!(rho > 0)) { erg.set(l, null); continue }
        const sr = lambda * d * (1 - rho) / (4 * rho)
        erg.set(l, { d, rho, sr, tb0: 2 * k.fctm, tb1: k.fctm, Es: l.Es, st: l.stahl, Ec: sd.q.Ecm, Ac_eff: Ac, hc_eff: hc })
    }
    return erg
}

// Materialschnittstelle mit den Kennlinien oben für ein Teilelement. Stahl: blank, solange der Beton auf der Höhe
// der Lage ungerissen ist, danach Zuggurt (σ springt beim Reißen auf die Spannung im Riss)
export function material_nichtlinear(sd: TSchichtElement): TSchichtMaterial {
    const Ec = sd.q.Ecm, k = sd.q.beton_nl ?? null
    const knicke = [0]                                        // Knicke und Sprünge der Betonkennlinie (mechanische Dehnung)
    const ecr = k && k.fctm > 0 ? k.fctm / Ec : 0
    if (ecr > 0) knicke.push(ecr)
    if (k) knicke.push(-k.eps_cu1 / 1000)
    const zg = zuggurte(sd)
    return {
        beton: (eps) => beton_ec2(eps, Ec, k),
        stahl: (eps, l: TSchichtLage, eps_c?: number) => {
            const p = zg.get(l)
            if (p && eps_c !== undefined && eps_c > ecr && eps > 0) return stahl_zuggurt(eps, p)
            return stahl_bilinear(eps, l.Es, l.stahl)
        },
        knicke,
        nichtlinear: true,
        zuggurte: zg,
    }
}
