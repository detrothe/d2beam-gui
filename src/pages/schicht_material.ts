// Schichtenstab, Stufe 4 (Modell 3): nichtlineare Kennlinien der Schichten für die Materialschnittstelle
// TSchichtMaterial (schicht_rechnen.ts). Vorzeichen: Zug positiv, ε mechanisch (ohne Wärmedehnung), σ und E in N/mm².
//
// Beton (EN 1992-1-1, 3.1.5, Rechenwerte mit Mittelwerten f_cm, f_ctm, E_cm):
//   Druck   σ = −f_cm (k η − η²) / (1 + (k − 2) η),  η = |ε| / ε_c1,  k = 1,05 E_cm ε_c1 / f_cm,  bis ε_cu1,
//           darüber σ = 0 (Druckversagen)
//   Zug     σ = E_cm ε bis zur Rissdehnung ε_cr = f_ctm / E_cm, danach σ = 0 (gerissen; die Zugversteifung steckt im Zuggurt der Lagen)
//           Hat keine Lage des Teilelements ein Ø (kein Zuggurt), abfallender Ast bis ε_e (Eingabe im Querschnitt, ‰):
//           σ = a/ε² + b ε + c mit σ(ε_cr) = f_ctm, σ(ε_e) = 0 und dσ/dε(ε_cr) = −E_cm, darüber σ = 0
// Ohne Betonklasse („frei (linear)“): Druck linear mit E_cm, keine Zugfestigkeit. „Eigene Werte“ (klasse = EIGENE_WERTE):
// f_cm, f_ctm, ε_c1, ε_cu1 frei eingegeben, sonst wie eine Klasse (Versuche nachrechnen).
//
// Betonstahl bilinear mit Verfestigung (wie DIN_Stahl_7_01 in s3d, charakteristische Werte der Sorte):
//   σ = E_s ε bis f_yk, dann linear bis f_t = k f_yk bei ε_uk, darüber σ = f_t (Bruch, gemeldet)
// Ohne Stahlsorte („frei (linear)“): linear. „Eigene Werte“: f_y, k, ε_u, E_s frei eingegeben.
//
// Zugversteifung mit dem Zuggurtmodell (Entwurf, „Ausblick: Verbund“, V1; Marti, Alvarez, Kaufmann & Sigrist 1998)
// als Kennlinie der Lage, sobald der Beton auf ihrer Höhe gerissen ist: Die Dehnung aus der Kinematik ist die
// mittlere Stahldehnung ε_sm zwischen zwei Rissen, die Spannung für das Gleichgewicht ist die Stahlspannung σ_sr im
// Riss (dort trägt der gerissene Beton nichts, deshalb ist die Zugversteifung genau einmal drin). Verbundspannung
// starr-plastisch τ_b0 = 2 f_ctm (Stahl elastisch), τ_b1 = f_ctm (Stahl fließt), Rissabstand s_r = λ s_r0 mit
// s_r0 = Ø (1 − ρ) / (4 ρ), ρ = A_s / A_c,wirk (EC 2 7.3.2: h_c,eff = min(2,5 (h − d), h/2) vom näheren Rand, davon
// nur der gerissene Teil, λ auf 0,5 … 1 begrenzt; damit bleibt die Kraft aus der Zugversteifung ≤ f_ctm A_riss).
// Ohne Ø oder ohne f_ctm (keine Betonklasse): blanker Stahl.
//
// Kriechen und Schwinden (Stufe K3, TKriechBeton): Die Dehnung ε*, die hier ankommt, enthält nicht mehr das Kriechen und Schwinden
// bis zum Schrittanfang, aber das Kriechen des laufenden Schritts: ε* = ε_σ(σ) + c σ/E_cm (beton_gestreckt). ε_σ(σ) ist die Kennlinie
// oben, Rissdehnung und ε_cu1 gelten für ε_σ.

import { type TSchichtElement, type TSchichtLage, type TSchichtMaterial, type TMaterialPunkt, type TQuerschnittZustand,
    breite_bei, eps_beton, eps_innen, freie_dehnung_bei, lineare_abschnitte, zeilen_bei } from './schicht_rechnen';
import { lage_z, type TPolygonZeile } from './schichtquerschnitt';
import type { TBetonKlasse, TStahlSorte } from './normen';

export const LAMBDA_SR = 2 / 3          // Voreinstellung Rissabstand s_r = λ s_r0 (Bandbreite 0,5 … 1)
export const EPS_E_AST = 1.0            // Voreinstellung Ende des abfallenden Astes ε_e [‰] (Beton ohne Zuggurt)

// abfallender Ast des Betons auf Zug nach dem Reißen: σ = a/ε² + b ε + c zwischen ε_r = f_ct/E_c und ε_e mit
// σ(ε_r) = f_ct, σ(ε_e) = σ_e = 0 und der Anfangssteigung dσ/dε(ε_r) = −E_cf (E_cf = E_c)
interface TAst { er: number; ee: number; a: number; b: number; c: number }
export function abfallender_ast(fct: number, Ec: number, ee: number): TAst | null {
    const er = fct / Ec, se = 0, Ecf = Ec
    if (!(er > 0) || !(ee > er)) return null
    const a = (fct - se + Ecf * (er - ee)) / (3 / (er * er) - 1 / (ee * ee) - 2 * ee / (er * er * er))
    const b = -Ecf + 2 * a / (er * er * er)
    const c = fct - a / (er * er) - b * er
    return { er, ee, a, b, c }
}
// Spannung und Tangente auf dem Ast (ε_r ≤ ε ≤ ε_e)
const ast_punkt = (p: TAst, eps: number) => ({ s: Math.max(0, p.a / (eps * eps) + p.b * eps + p.c), Et: -2 * p.a / (eps * eps * eps) + p.b })

// Ast des Teilelements: nur mit Betonklasse und wenn keine Lage ein Ø hat (sonst Zugversteifung im Zuggurt)
export function ast_fuer(sd: TSchichtElement): TAst | null {
    const k = sd.q.beton_nl ?? null
    if (!k || !(k.fctm > 0) || sd.lagen.some((l) => !l.spann && (l.lage.d ?? 0) > 0)) return null
    return abfallender_ast(k.fctm, sd.q.Ecm, (sd.q.eps_e ?? EPS_E_AST) / 1000)
}

export function beton_ec2(eps: number, Ec: number, k: TBetonKlasse | null | undefined, ast: TAst | null = null): TMaterialPunkt {
    if (eps >= 0) {
        const fct = k ? k.fctm : 0
        if (Ec * eps <= fct) return { s: Ec * eps, Et: Ec }
        if (ast && eps < ast.ee) return { ...ast_punkt(ast, eps), riss: true }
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

//------------------------------------------------------------------------------------------------
// Beton mit Kriechen im laufenden Zeitschritt (Stufe K3), je Integrationspunkt an den festen Höhen
export interface TKriechBeton {
    zbar: number[]                 // feste Höhen [cm]
    c: number[]                    // Kriechen des Zuwachses: φ_h (mal Faktor nach Gl. (3.7)) und Zusatz aus E(t)
    eps: number[]                  // freie Dehnung aus Kriechen und Schwinden
    schwind: number                // davon Schwinden seit dem Einbau
    f_druck: number                // f_cm(t) / f_cm
    f_zug: number                  // f_ctm(t) / f_ctm
    ohne_neue_risse: boolean       // bisher ungerissener Beton bleibt auch über f_ctm elastisch (erster Teil eines Zeitschritts)
}

// Kennwerte der Druckparabel im Alter t: f_c [N/mm²], k, ε_c1, größtes η = ε_cu1/ε_c1. f_c steigt nur so weit, dass die Parabel ihre
// Form behält (k ≥ 1,05), weil hier E_cm(28) steht; E(t) steckt in c
interface TParabel { fc: number; k: number; ec1: number; eta_u: number }
function parabel(Ec: number, k: TBetonKlasse, f_druck: number): TParabel {
    const ec1 = k.eps_c1 / 1000
    const fc = f_druck === 1 ? k.fcm : Math.min(f_druck * k.fcm, Ec * ec1)
    return { fc, k: 1.05 * Ec * ec1 / fc, ec1, eta_u: k.eps_cu1 / k.eps_c1 }
}

// kleinste Dehnung ε* (negativ), zu der es noch eine Druckspannung gibt: bei ε_cu1 oder vorher, wenn die Spannung auf dem
// fallenden Ast schneller nachlässt, als das Kriechen zunimmt (Versagen unter Dauerlast)
export function druckgrenze(Ec: number, k: TBetonKlasse, c: number, f_druck: number): number {
    const p = parabel(Ec, k, f_druck)
    const kappa = c * p.fc / (Ec * p.ec1)
    const m = p.k - 2
    const f = (eta: number) => (p.k * eta - eta * eta) / (1 + m * eta)
    const df = (eta: number) => ((p.k - 2 * eta) * (1 + m * eta) - (p.k * eta - eta * eta) * m) / (1 + m * eta) ** 2
    let eta = p.eta_u
    if (1 + kappa * df(eta) < 0) {
        let lo = 1, hi = p.eta_u
        for (let i = 0; i < 50; i++) {
            eta = (lo + hi) / 2
            if (1 + kappa * df(eta) > 0) lo = eta
            else hi = eta
        }
        eta = lo
    }
    return -p.ec1 * (eta + kappa * f(eta))
}

// Dehnung ε_σ (negativ) zur Druckspannung s < 0 auf dem steigenden bzw. fallenden Ast der Parabel
export function druck_dehnung(s: number, Ec: number, k: TBetonKlasse, f_druck: number, fallend: boolean): number {
    const p = parabel(Ec, k, f_druck)
    const f = Math.min(1, -s / p.fc)
    const b = p.k - (p.k - 2) * f
    const wurzel = Math.sqrt(Math.max(0, b * b - 4 * f))
    if (fallend) return -p.ec1 * (b + wurzel) / 2
    return -p.ec1 * 2 * f / (b + wurzel)
}

// Spannung zu ε* = ε_σ(σ) + c σ/E_c, Tangente 1/E* = 1/E_t + c/E_c. eps_s = ε_σ, bei gerissenem Beton ohne Spannung ε* selbst
export function beton_gestreckt(eps: number, c: number, Ec: number, k: TBetonKlasse | null, ast: TAst | null, f_druck: number, f_zug: number): TMaterialPunkt {
    if (eps >= 0) {
        const fct = k ? f_zug * k.fctm : 0
        if (eps * Ec <= (1 + c) * fct) {
            const s = Ec * eps / (1 + c)
            return { s, Et: Ec / (1 + c), eps_s: s / Ec }
        }
        if (ast && eps < ast.ee) {
            // abfallender Ast: die Lösung mit der größten Dehnung, dort steigt ε* mit ε_σ
            let lo = ast.er, hi = eps
            if (c > 0) {
                const e_min = Math.cbrt(-2 * ast.a / (-Ec / c - ast.b))      // Steigung −E_c/c: ab hier steigt ε* wieder
                if (e_min > lo && e_min < hi) lo = e_min
            } else {
                hi = ast.ee                                                  // c < 0 (junger Beton ausgehärtet): ε_σ > ε*
            }
            for (let i = 0; i < 60; i++) {
                const e = (lo + hi) / 2
                if (e + c * ast_punkt(ast, e).s / Ec < eps) lo = e
                else hi = e
            }
            const e = (lo + hi) / 2
            const r = ast_punkt(ast, e)
            return { s: r.s, Et: r.Et / Math.max(0.05, 1 + c * r.Et / Ec), riss: true, eps_s: e }
        }
        return { s: 0, Et: 0, riss: true, eps_s: eps }
    }
    if (!k) {
        const s = Ec * eps / (1 + c)
        return { s, Et: Ec / (1 + c), eps_s: s / Ec }
    }
    // Druck: (η − η*)(1 + m η) + κ (k η − η²) = 0 mit η* = |ε*|/ε_c1, κ = c f_c / (E_c ε_c1)
    const p = parabel(Ec, k, f_druck)
    const kappa = c * p.fc / (Ec * p.ec1)
    const m = p.k - 2
    const eta_s = -eps / p.ec1
    const b = 1 - m * eta_s + kappa * p.k
    const disk = b * b + 4 * (m - kappa) * eta_s
    const nenner = b + Math.sqrt(Math.max(0, disk))
    const eta = disk >= 0 && nenner > 0 ? 2 * eta_s / nenner : Infinity
    if (!(eta <= p.eta_u * (1 + 1e-12))) return { s: 0, Et: 0, versagt: true, eps_s: eps }
    const n = 1 + m * eta
    const f = (p.k * eta - eta * eta) / n
    const df = ((p.k - 2 * eta) * n - (p.k * eta - eta * eta) * m) / (n * n)
    const Et = p.fc * df / p.ec1
    return { s: -p.fc * f, Et: Et / Math.max(0.05, 1 + c * Et / Ec), eps_s: -eta * p.ec1 }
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
interface TZuggurt {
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

// Stahlspannung im Riss zur mittleren Dehnung (Umkehrung von zuggurt_eps_m), mit Rissbreite w = s_r (ε_sm − ε_cm − ε_cs) [mm],
// ε_cs = Schwinden des Betons seit dem Einbau (negativ)
export function stahl_zuggurt(eps: number, p: TZuggurt, eps_cs = 0): TMaterialPunkt {
    const a = p.sr / 2, k0 = 4 * p.tb0 / p.d
    const fy = p.st ? p.st.fyk : Infinity
    const ecm = k0 * a / 2 * p.rho / ((1 - p.rho) * p.Ec)          // mittlere Betondehnung zwischen den Rissen
    const w = (e: number) => Math.max(0, p.sr * (e - ecm - eps_cs))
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

// Zuggurt einer Lage im Polygon Z (z̄ [cm]). A_c,eff aus h_c,eff = min(2,5 (h − d), h/2) vom näheren Rand; mit
// risse (Liste der Risszonen) nur der gerissene Teil davon (A_c,wirk = A_c,eff ∩ Rissfläche): Der Beton zwischen den
// Rissen kann höchstens f_ctm über die gerissene Fläche aufnehmen. Größte Betonkraft zwischen zwei Rissen
// A_s Δσ_s = λ f_ctm (A_c,wirk − A_s) ≤ f_ctm A_riss, weil λ ≤ 1 und A_c,wirk ≤ A_riss.
// null = ohne Ø, ohne f_ctm oder ohne gerissenen Beton im Streifen
// f_zug = f_ctm(t) / f_ctm für die Verbundspannungen
function zuggurt_aus(sd: TSchichtElement, l: TSchichtLage, Z: TPolygonZeile[], risse?: TRisszone[], f_zug = 1): TZuggurt | null {
    const k = sd.q.beton_nl ?? null
    const zo = Z[0].z, h = Z[Z.length - 1].z - zo
    const lambda = Math.min(1, Math.max(0.5, sd.q.lambda_sr ?? LAMBDA_SR))
    const d = l.lage.d ?? 0
    if (l.spann || !k || !(k.fctm > 0) || !(d > 0) || !(h > 0)) return null      // Spannglied: ohne Zuggurt (P1)
    const zl = lage_z(l.lage, Z) - zo
    const unten = zl > h / 2
    const c = unten ? h - zl : zl                               // Abstand vom näheren Rand (h − d)
    const hc = Math.min(2.5 * c, h / 2)
    const [b1, b2] = unten ? [zo + h - hc, zo + h] : [zo, zo + hc]
    let Ac = 0
    if (risse) {
        for (const [von, bis] of risse) Ac += flaeche_zwischen(Z, Math.max(b1, von), Math.min(b2, bis))
    } else {
        Ac = flaeche_zwischen(Z, b1, b2)
    }
    // alle Lagen im selben Zuggurt tragen gemeinsam
    const As = sd.lagen.filter((m) => { if (m.spann) return false; const z = lage_z(m.lage, Z); return z >= b1 - 1e-9 && z <= b2 + 1e-9 }).reduce((s, m) => s + m.As, 0)
    const rho = Ac > 0 ? Math.min(As / Ac, 0.5) : 0
    if (!(rho > 0)) return null
    const sr = lambda * d * (1 - rho) / (4 * rho)
    return { d, rho, sr, tb0: 2 * k.fctm * f_zug, tb1: k.fctm * f_zug, Es: l.Es, st: l.stahl, Ec: sd.q.Ecm, Ac_eff: Ac, hc_eff: hc }
}

// Zuggurte aller Lagen des Teilelements, ungerissen gerechnet (Geometrie in der Elementmitte); null = ohne Ø oder f_ctm
export function zuggurte(sd: TSchichtElement): Map<TSchichtLage, TZuggurt | null> {
    const erg = new Map<TSchichtLage, TZuggurt | null>()
    const Z = zeilen_bei(sd, (sd.xa + sd.xe) / 2)
    for (const l of sd.lagen) erg.set(l, zuggurt_aus(sd, l, Z))
    return erg
}

// gerissener Bereich [z̄_von, z̄_bis] in cm ab Oberkante. Im Gedächtnis reicht ein Riss vom Rand bis −∞ bzw. ∞
export type TRisszone = [number, number]

// gerissener Teil des Abschnitts [zo, zu] (z̄ in cm), in dem die Betondehnung linear von eo auf eu läuft; null = kein Riss
function riss_im_abschnitt(zo: number, zu: number, eo: number, eu: number, ecr: number): TRisszone | null {
    if (eo <= ecr && eu <= ecr) return null
    if (eo > ecr && eu > ecr) return [zo, zu]
    const zc = zo + (zu - zo) * (ecr - eo) / (eu - eo)
    return eo > ecr ? [zo, zc] : [zc, zu]
}

// gerissene Bereiche im Zustand q: mechanische Betondehnung > ε_cr. Ohne freie Dehnung (Kriechen, Schwinden) ist sie linear über
// die Höhe, dann gibt es höchstens einen Bereich, und er reicht bis zum Rand
function risszonen(q: TQuerschnittZustand, ecr: number): TRisszone[] {
    const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
    if (!q.zw.frei) {
        const zone = riss_im_abschnitt(zo, zu, eps_beton(q, (zo - q.zr) / 100), eps_beton(q, (zu - q.zr) / 100), ecr)
        if (!zone) return []
        return [zone]
    }
    let erg: TRisszone[] = []
    for (const [za, ze] of lineare_abschnitte(q, (zo - q.zr) / 100, (zu - q.zr) / 100)) {
        const zm = (za + ze) / 2
        const zone = riss_im_abschnitt(q.zr + za * 100, q.zr + ze * 100, eps_innen(q, za, zm), eps_innen(q, ze, zm), ecr)
        if (zone) erg = zone_dazu(erg, zone)
    }
    return erg
}

// Bereiche, in denen abstand(z̄, ε*) > 0 ist (mit Kriechen: über der Rissgrenze bzw. unter der Druckgrenze). Zwischen den festen
// Höhen ist die Dehnung linear, die Grenze fast
function zonen_mit_kriechen(q: TQuerschnittZustand, abstand: (zbar: number, eps: number) => number): TRisszone[] {
    let erg: TRisszone[] = []
    for (const [za, ze] of lineare_abschnitte(q, q.zo, q.zu)) {
        const zm = (za + ze) / 2
        const zb_a = q.zr + za * 100, zb_e = q.zr + ze * 100
        const zone = riss_im_abschnitt(zb_a, zb_e, abstand(zb_a, eps_innen(q, za, zm)), abstand(zb_e, eps_innen(q, ze, zm)), 0)
        if (zone) erg = zone_dazu(erg, zone)
    }
    return erg
}

// Vereinigung: die Liste bleibt aufsteigend und ohne Überschneidung, was sich berührt, wird ein Bereich (1e-9 cm Spiel)
export function zone_dazu(zonen: TRisszone[], neu: TRisszone): TRisszone[] {
    let von = neu[0], bis = neu[1]
    const erg: TRisszone[] = []
    for (const z of zonen) {
        if (z[1] < von - 1e-9 || z[0] > bis + 1e-9) {
            erg.push([z[0], z[1]])
        } else {
            von = Math.min(von, z[0])
            bis = Math.max(bis, z[1])
        }
    }
    erg.push([von, bis])
    erg.sort((a, b) => a[0] - b[0])
    return erg
}

// Gedächtnis eines Querschnitts als reine Daten: Es steht am Element und wird mit ihm gesichert (zustand.ts), die Kennlinien
// greifen nur darauf zu. Die Listen werden nie geteilt, sondern kopiert, weil zustand_laden sie an Ort und Stelle überschreibt.
// huelle: abfallender Ast, größte mechanische Dehnung je Höhe als obere Hülle der gemerkten Dehnungsebenen ε(z̄) = a + c z̄
// (z̄ [cm], am Integrationspunkt fest). Mit Kriechen sind das keine Ebenen mehr, dann steht in e_max die größte Dehnung ε_σ an
// den festen Höhen. druck: auf Druck versagter Beton (nur mit Kriechen gemerkt, sonst trüge er im nächsten Zeitschritt wieder)
type TGerade = [number, number]
interface TRissStand { zonen: TRisszone[]; huelle: TGerade[]; e_max: number[]; druck: TRisszone[] }
export interface TRissGedaechtnis {
    best: TRissStand        // bestätigt
    vers: TRissStand        // Versuch (seit dem letzten bestätigten Schritt)
    schritt: TRissStand     // bis zum Schrittende gemerkt (Sprung von N)
}

function leerer_stand(): TRissStand {
    return { zonen: [], huelle: [], e_max: [], druck: [] }
}

function stand_kopie(s: TRissStand): TRissStand {
    return {
        zonen: zonen_kopie(s.zonen), huelle: s.huelle.map(([a, c]): TGerade => [a, c]),
        e_max: s.e_max.slice(), druck: zonen_kopie(s.druck),
    }
}

function zonen_kopie(zonen: TRisszone[]): TRisszone[] {
    return zonen.map(([von, bis]): TRisszone => [von, bis])
}

// größere der beiden Dehnungen je feste Höhe
function e_max_dazu(alt: number[], neu: number[]): number[] {
    if (alt.length !== neu.length) return neu.slice()
    return alt.map((e, i) => Math.max(e, neu[i]))
}

// Zone bis zum Rand des Querschnitts [zo, zu]: reicht im Gedächtnis bis −∞ bzw. ∞
function bis_rand(zone: TRisszone, zo: number, zu: number): TRisszone {
    let [von, bis] = zone
    if (von <= zo + 1e-9) von = -Infinity
    if (bis >= zu - 1e-9) bis = Infinity
    return [von, bis]
}

function in_zone(zonen: TRisszone[], zb: number): boolean {
    for (const [von, bis] of zonen) {
        if (zb > von && zb < bis) return true
    }
    return false
}

export function neues_gedaechtnis(): TRissGedaechtnis {
    return { best: leerer_stand(), vers: leerer_stand(), schritt: leerer_stand() }
}

// Materialschnittstelle mit den Kennlinien oben für ein Teilelement. Stahl: blank, solange der Beton auf der Höhe
// der Lage ungerissen ist, danach Zuggurt mit der gerissenen Fläche des Zustands (σ springt beim Reißen auf die
// Spannung im Riss).
// Mit Gedächtnis (Systemrechnung, Stufe 4b, je Integrationspunkt): einmal gerissener Beton trägt keinen Zug mehr
// (Entlastung über die Sekante, die bei σ = 0 im Riss null ist), Druck überträgt er wie vorher (der Riss schließt
// sich); die Lage rechnet dort weiter mit dem Zuggurt. Gemerkt wird die Risszone der Auswertungen seit dem letzten
// bestätigten Schritt; iteration_beginnen setzt auf den bestätigten Stand zurück (dazu die bis zum Schrittende
// gemerkten Risse, gemischte Formulierung am Sprung von N), so hängt die Antwort nur von der aktuellen Verformung ab
// (ohne diesen Aufruf wächst das Gedächtnis über die Iterationen). verwerfen setzt auf den bestätigten Stand zurück.
// Druckversagen (außer mit Kriechen) und Fließen noch ohne Gedächtnis.
// gedaechtnis liefert bei jedem Zugriff den aktuellen Stand (er kann mit dem Element neu geladen werden), null = ohne
// kriechen ebenso den Beton mit Kriechen im laufenden Schritt, null = ohne Kriechen und Schwinden
export function material_nichtlinear(sd: TSchichtElement, gedaechtnis: (() => TRissGedaechtnis) | null = null,
    zg: Map<TSchichtLage, TZuggurt | null> = zuggurte(sd), kriechen: (() => TKriechBeton | null) | null = null): TSchichtMaterial {
    const Ec = sd.q.Ecm, k = sd.q.beton_nl ?? null
    const knicke = [0]                                        // Knicke und Sprünge der Betonkennlinie (mechanische Dehnung)
    const ecr = k && k.fctm > 0 ? k.fctm / Ec : 0
    const ast = ast_fuer(sd)
    if (ecr > 0) knicke.push(ecr)
    if (ast) knicke.push(ast.ee)
    if (k) knicke.push(-k.eps_cu1 / 1000)
    // abfallender Ast: Entlastung und Wiederbelastung über die Sekante zum Ursprung
    const huelle = (h: TGerade[], zb: number) => h.reduce((m, [a, c]) => Math.max(m, a + c * zb), -Infinity)
    const gerade_dazu = (h: TGerade[], g: TGerade, zo: number, zu: number): TGerade[] => {
        const w = (x: TGerade, z: number) => x[0] + x[1] * z
        if (h.some((x) => w(x, zo) >= w(g, zo) && w(x, zu) >= w(g, zu))) return h      // schon darunter
        return [...h.filter((x) => !(w(g, zo) >= w(x, zo) && w(g, zu) >= w(x, zu))), g]
    }
    const beton_ast = (eps: number, zbar: number): TMaterialPunkt => {
        if (eps <= 0 || !ast || !gedaechtnis) return beton_ec2(eps, Ec, k, ast)
        const emax = huelle(gedaechtnis().vers.huelle, zbar)
        if (!(emax > ast.er) || eps >= emax) return beton_ec2(eps, Ec, k, ast)     // ungerissen oder auf dem Ast
        const Es = beton_ec2(emax, Ec, k, ast).s / emax                             // Sekante (0 nach ε_e)
        return { s: Es * eps, Et: Es, riss: true }
    }
    const gerissen = (zb: number): boolean => {
        if (!gedaechtnis) return false
        return in_zone(gedaechtnis().vers.zonen, zb)
    }
    // Risszonen für den Zuggurt: die des Zustands und die gemerkten; undefined = kein Riss
    const alle_risse = (q: TQuerschnittZustand): TRisszone[] | undefined => {
        const kr = kriechen ? kriechen() : null
        let zonen = kr ? zonen_mit_kriechen(q, (zb, e) => e - rissgrenze(kr, zb)) : risszonen(q, ecr)
        if (gedaechtnis) {
            for (const zone of gedaechtnis().vers.zonen) zonen = zone_dazu(zonen, zone)
        }
        return zonen.length > 0 ? zonen : undefined
    }
    // mit Kriechen: c auf der Höhe z̄, Grenzen von ε* für Riss und Druckversagen, Beton mit Gedächtnis
    const c_bei = (kr: TKriechBeton, zb: number) => freie_dehnung_bei({ zbar: kr.zbar, eps: kr.c }, zb)
    const rissgrenze = (kr: TKriechBeton, zb: number) => {
        if (kr.ohne_neue_risse) return Infinity
        return (1 + c_bei(kr, zb)) * ecr * kr.f_zug
    }
    let ast_alter: { f_zug: number; ast: TAst | null } = { f_zug: 1, ast }       // abfallender Ast mit f_ctm(t)
    const ast_kr = (kr: TKriechBeton): TAst | null => {
        if (!ast || !k) return null
        if (ast_alter.f_zug !== kr.f_zug) ast_alter = { f_zug: kr.f_zug, ast: abfallender_ast(kr.f_zug * k.fctm, Ec, ast.ee) }
        return ast_alter.ast
    }
    let grenzen = new Map<number, number>()                                       // Druckgrenze zu c, für ein Betonalter
    let grenzen_f = 1
    const druckgrenze_bei = (kr: TKriechBeton, zb: number): number => {
        if (!k) return -Infinity
        if (grenzen_f !== kr.f_druck || grenzen.size > 1000) { grenzen = new Map(); grenzen_f = kr.f_druck }
        const c = c_bei(kr, zb)
        let g = grenzen.get(c)
        if (g === undefined) { g = druckgrenze(Ec, k, c, kr.f_druck); grenzen.set(c, g) }
        return g
    }
    const beton_kr = (kr: TKriechBeton, eps: number, zb: number): TMaterialPunkt => {
        const c = c_bei(kr, zb)
        const a = ast_kr(kr)
        const g = gedaechtnis ? gedaechtnis().vers : null
        if (g && g.druck.length > 0 && in_zone(g.druck, zb)) {
            if (eps > 0) return { s: 0, Et: 0, riss: true, versagt: true, eps_s: eps }
            return { s: 0, Et: 0, versagt: true, eps_s: eps }
        }
        if (eps > 0 && g) {
            if (!a) {
                if (in_zone(g.zonen, zb)) return { s: 0, Et: 0, riss: true, eps_s: eps }
            } else if (g.e_max.length > 0) {
                const e_max = freie_dehnung_bei({ zbar: kr.zbar, eps: g.e_max }, zb)
                if (e_max > a.er) {                              // Sekante zum Ursprung, mit Kriechen gestreckt
                    const Es = e_max < a.ee ? ast_punkt(a, e_max).s / e_max : 0
                    const e = eps / (1 + c * Es / Ec)
                    if (e < e_max || kr.ohne_neue_risse) return { s: Es * e, Et: Es / (1 + c * Es / Ec), riss: true, eps_s: e }
                }
            }
        }
        if (eps > 0 && kr.ohne_neue_risse && ecr > 0) {
            const s = Ec * eps / (1 + c)
            return { s, Et: Ec / (1 + c), eps_s: s / Ec }
        }
        return beton_gestreckt(eps, c, Ec, k, a, kr.f_druck, kr.f_zug)
    }
    const mat: TSchichtMaterial = {
        beton: (eps, zbar) => {
            const kr = kriechen ? kriechen() : null
            if (kr) return beton_kr(kr, eps, zbar)
            return beton_kurzzeit(eps, zbar)
        },
        stahl: (eps, l: TSchichtLage, eps_c?: number, q?: TQuerschnittZustand) => {
            if (l.spann) return stahl_bilinear(eps, l.Es, l.stahl)       // Spannstahl blank (Kennlinie nach EC 2 3.3.6)
            const kr = kriechen ? kriechen() : null
            if (kr && q) return stahl_kr(kr, eps, l, eps_c, q)
            const an_riss = eps_c !== undefined && (eps_c > ecr || (q !== undefined && gerissen(lage_z(l.lage, q.Z))))
            if (zg.get(l) && an_riss && eps > 0) {
                const p = q ? zuggurt_aus(sd, l, q.Z, alle_risse(q)) : zg.get(l)!
                if (p) return { ...stahl_zuggurt(eps, p), Ac: p.Ac_eff }
            }
            return stahl_bilinear(eps, l.Es, l.stahl)
        },
        knicke,
        nichtlinear: true,
        zuggurte: zg,
    }
    function beton_kurzzeit(eps: number, zbar: number): TMaterialPunkt {
        return ast ? (gedaechtnis ? beton_ast(eps, zbar) : beton_ec2(eps, Ec, k, ast))
            : eps > 0 && gerissen(zbar) ? { s: 0, Et: 0, riss: true } : beton_ec2(eps, Ec, k)
    }
    // Lage mit Kriechen: Der Zuggurt wirkt, solange sich der Stahl gegen den freien Beton verlängert, auch wenn das Schwinden ihn
    // noch drückt. Die Verbundspannung folgt f_ctm(t) nur bis zum Alter von 28 Tagen
    function stahl_kr(kr: TKriechBeton, eps: number, l: TSchichtLage, eps_c: number | undefined, q: TQuerschnittZustand): TMaterialPunkt {
        const zb = lage_z(l.lage, q.Z)
        const an_riss = eps_c !== undefined && (eps_c > rissgrenze(kr, zb) || gerissen(zb))
        if (zg.get(l) && an_riss && eps > freie_dehnung_bei(kr, zb)) {
            const p = zuggurt_aus(sd, l, q.Z, alle_risse(q), Math.min(1, kr.f_zug))
            if (p) return { ...stahl_zuggurt(eps, p, kr.schwind), Ac: p.Ac_eff }
        }
        return stahl_bilinear(eps, l.Es, l.stahl)
    }
    if (kriechen) {
        mat.knicke_bei = (zb) => {
            const kr = kriechen()
            if (!kr) return null
            const erg = [0]
            if (ecr > 0) erg.push(rissgrenze(kr, zb))
            if (ast) erg.push(kr.ohne_neue_risse ? Infinity : ast.ee)
            if (k) erg.push(druckgrenze_bei(kr, zb))
            return erg
        }
    }
    if (gedaechtnis) {
        mat.z_grenzen = () => {
            const grenzen: number[] = []
            const { zonen, druck } = gedaechtnis().vers
            for (const zone of zonen) for (const z of zone) if (Number.isFinite(z)) grenzen.push(z)
            for (const zone of druck) for (const z of zone) if (Number.isFinite(z)) grenzen.push(z)
            return grenzen
        }
        mat.zustand_merken = (q, bis_schrittende = false) => {
            const kr = kriechen ? kriechen() : null
            if (kr) { merken_mit_kriechen(kr, q, bis_schrittende); return }
            if (!(ecr > 0) && k) return
            const zonen = risszonen(q, ecr)                      // ohne Betonklasse: ecr = 0, Risszone = Zugzone
            if (zonen.length === 0) return
            const { vers, schritt } = gedaechtnis()
            const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
            if (ast) {                                           // Dehnungsebene in z̄ [cm] für die Hülle
                const e0 = eps_beton(q, 0), c = (eps_beton(q, 1) - e0) / 100
                const g: TGerade = [e0 - c * q.zr, c]
                vers.huelle = gerade_dazu(vers.huelle, g, zo, zu)
                if (bis_schrittende) schritt.huelle = gerade_dazu(schritt.huelle, [g[0], g[1]], zo, zu)
            }
            for (const zone of zonen) {
                const z = bis_rand(zone, zo, zu)
                vers.zonen = zone_dazu(vers.zonen, z)
                if (bis_schrittende) schritt.zonen = zone_dazu(schritt.zonen, z)
            }
        }
        const merken_mit_kriechen = (kr: TKriechBeton, q: TQuerschnittZustand, bis_schrittende: boolean) => {
            const { vers, schritt } = gedaechtnis()
            const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
            if (ecr > 0 || !k) {
                for (const zone of zonen_mit_kriechen(q, (zb, e) => e - rissgrenze(kr, zb))) {
                    const z = bis_rand(zone, zo, zu)
                    vers.zonen = zone_dazu(vers.zonen, z)
                    if (bis_schrittende) schritt.zonen = zone_dazu(schritt.zonen, z)
                }
            }
            if (k) {
                for (const zone of zonen_mit_kriechen(q, (zb, e) => druckgrenze_bei(kr, zb) - e)) {
                    const z = bis_rand(zone, zo, zu)
                    vers.druck = zone_dazu(vers.druck, z)
                    if (bis_schrittende) schritt.druck = zone_dazu(schritt.druck, z)
                }
            }
            if (ast) {
                const e_max = kr.zbar.map((zb) => {
                    const r = beton_kr(kr, eps_beton(q, (zb - q.zr) / 100), zb)
                    return Math.max(0, r.eps_s ?? 0)
                })
                vers.e_max = e_max_dazu(vers.e_max, e_max)
                if (bis_schrittende) schritt.e_max = e_max_dazu(schritt.e_max, e_max)
            }
        }
        // neue Iteration: Gedächtnis = bestätigter Stand und die bis zum Schrittende gemerkten Risse
        mat.iteration_beginnen = () => {
            const g = gedaechtnis()
            g.vers = stand_kopie(g.best)
            for (const zone of g.schritt.zonen) g.vers.zonen = zone_dazu(g.vers.zonen, zone)
            for (const [a, c] of g.schritt.huelle) g.vers.huelle = gerade_dazu(g.vers.huelle, [a, c], -1e9, 1e9)
            for (const zone of g.schritt.druck) g.vers.druck = zone_dazu(g.vers.druck, zone)
            if (g.schritt.e_max.length > 0) g.vers.e_max = e_max_dazu(g.vers.e_max, g.schritt.e_max)
        }
        // wandernde Risskante: ε(z) = a + c z mechanisch (linear, auch mit Temperatur); Kante z_f bei ε = ε_cr. Sie
        // wandert beim Weiterbelasten, wenn sie nicht hinter der gemerkten Kante liegt (Riss wächst gerade); dabei
        // fällt die Spannung f_ctm auf der Breite b(z_f) weg: dN = −f_ctm b/|c| (dε0 + z_f dκ), dM = z_f dN
        // Mit freier Dehnung gilt das in jedem ihrer Abschnitte, es kann mehrere Risskanten geben
        mat.sprung_tangente = (q) => {
            if (!(ecr > 0) || !k || ast) return null             // mit abfallendem Ast springt σ nicht
            const { vers } = gedaechtnis()
            const kr = kriechen ? kriechen() : null
            if (kr?.ohne_neue_risse) return null
            let fct = k.fctm
            if (kr) fct *= kr.f_zug
            let summe: { EA: number; ES: number; EI: number } | null = null
            for (const [za, ze] of lineare_abschnitte(q, q.zo, q.zu)) {
                let a = eps_beton(q, 0), c = eps_beton(q, 1) - a
                if (q.zw.frei) {
                    const zm = (za + ze) / 2
                    const e1 = eps_innen(q, za, zm)
                    c = (eps_innen(q, ze, zm) - e1) / (ze - za)
                    a = e1 - c * za
                }
                let grenze = ecr
                if (kr) {                                        // mit Kriechen ändert sich auch die Rissgrenze über die Höhe
                    const g1 = rissgrenze(kr, q.zr + za * 100)
                    const steigung = (rissgrenze(kr, q.zr + ze * 100) - g1) / (ze - za)
                    c -= steigung
                    a -= g1 - steigung * za
                    grenze = 0
                }
                if (Math.abs(c) < 1e-12) continue
                const zf = (grenze - a) / c
                if (!(zf > za && zf < ze)) continue
                const zfb = q.zr + zf * 100
                let im_riss = false                              // Kante im gemerkten Riss
                for (const [von, bis] of vers.zonen) if (zfb > von + 1e-6 && zfb < bis - 1e-6) im_riss = true
                if (im_riss) continue
                const f = -fct * breite_bei(q, zf) / Math.abs(c)
                if (!summe) summe = { EA: 0, ES: 0, EI: 0 }
                summe.EA += f; summe.ES += f * zf; summe.EI += f * zf * zf
            }
            return summe
        }
        mat.abfallender_ast = ast !== null
        mat.neuer_riss = (q) => {
            const kr = kriechen ? kriechen() : null
            if (!kr || !(ecr > 0) || ast) return 0
            const { vers } = gedaechtnis()
            const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
            const hoehe = (zonen: TRisszone[]) => {
                let summe = 0
                for (const [von, bis] of zonen) summe += Math.max(0, Math.min(bis, zu) - Math.max(von, zo))
                return summe
            }
            let alle = vers.zonen
            for (const zone of zonen_mit_kriechen(q, (zb, e) => e - rissgrenze(kr, zb))) alle = zone_dazu(alle, zone)
            return hoehe(alle) - hoehe(vers.zonen)
        }
        mat.bestaetigen = () => {
            const g = gedaechtnis()
            g.best = stand_kopie(g.vers)
            g.schritt = leerer_stand()
        }
        mat.verwerfen = () => {
            const g = gedaechtnis()
            g.vers = stand_kopie(g.best)
            g.schritt = leerer_stand()
        }
    }
    return mat
}
