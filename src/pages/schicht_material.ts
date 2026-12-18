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
// Noch ohne Gedächtnis (Entlastung); das folgt mit der nichtlinearen Systemrechnung.

import { type TSchichtElement, type TSchichtLage, type TSchichtMaterial, type TMaterialPunkt, type TQuerschnittZustand,
    breite_bei, eps_beton, zeilen_bei } from './schicht_rechnen';
import { lage_z, type TPolygonZeile } from './schichtquerschnitt';
import type { TBetonKlasse, TStahlSorte } from './normen';

export const LAMBDA_SR = 2 / 3          // Voreinstellung Rissabstand s_r = λ s_r0 (Bandbreite 0,5 … 1)
export const EPS_E_AST = 1.0            // Voreinstellung Ende des abfallenden Astes ε_e [‰] (Beton ohne Zuggurt)

// abfallender Ast des Betons auf Zug nach dem Reißen: σ = a/ε² + b ε + c zwischen ε_r = f_ct/E_c und ε_e mit
// σ(ε_r) = f_ct, σ(ε_e) = σ_e = 0 und der Anfangssteigung dσ/dε(ε_r) = −E_cf (E_cf = E_c)
export interface TAst { er: number; ee: number; a: number; b: number; c: number }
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

// Zuggurt einer Lage im Polygon Z (z̄ [cm]). A_c,eff aus h_c,eff = min(2,5 (h − d), h/2) vom näheren Rand; mit
// risszone [z̄_von, z̄_bis] nur der gerissene Teil davon (A_c,wirk = A_c,eff ∩ Rissfläche): Der Beton zwischen den
// Rissen kann höchstens f_ctm über die gerissene Fläche aufnehmen. Größte Betonkraft zwischen zwei Rissen
// A_s Δσ_s = λ f_ctm (A_c,wirk − A_s) ≤ f_ctm A_riss, weil λ ≤ 1 und A_c,wirk ≤ A_riss.
// null = ohne Ø, ohne f_ctm oder ohne gerissenen Beton im Streifen
export function zuggurt_aus(sd: TSchichtElement, l: TSchichtLage, Z: TPolygonZeile[], risszone?: [number, number]): TZuggurt | null {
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
    const Ac = risszone ? flaeche_zwischen(Z, Math.max(b1, risszone[0]), Math.min(b2, risszone[1])) : flaeche_zwischen(Z, b1, b2)
    // alle Lagen im selben Zuggurt tragen gemeinsam
    const As = sd.lagen.filter((m) => { if (m.spann) return false; const z = lage_z(m.lage, Z); return z >= b1 - 1e-9 && z <= b2 + 1e-9 }).reduce((s, m) => s + m.As, 0)
    const rho = Ac > 0 ? Math.min(As / Ac, 0.5) : 0
    if (!(rho > 0)) return null
    const sr = lambda * d * (1 - rho) / (4 * rho)
    return { d, rho, sr, tb0: 2 * k.fctm, tb1: k.fctm, Es: l.Es, st: l.stahl, Ec: sd.q.Ecm, Ac_eff: Ac, hc_eff: hc }
}

// Zuggurte aller Lagen des Teilelements, ungerissen gerechnet (Geometrie in der Elementmitte); null = ohne Ø oder f_ctm
export function zuggurte(sd: TSchichtElement): Map<TSchichtLage, TZuggurt | null> {
    const erg = new Map<TSchichtLage, TZuggurt | null>()
    const Z = zeilen_bei(sd, (sd.xa + sd.xe) / 2)
    for (const l of sd.lagen) erg.set(l, zuggurt_aus(sd, l, Z))
    return erg
}

// gerissener Bereich [z̄_von, z̄_bis] (cm ab Oberkante) im Zustand q: mechanische Betondehnung > ε_cr (linear in z)
export function risszone(q: TQuerschnittZustand, ecr: number): [number, number] | null {
    const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
    const eo = eps_beton(q, (zo - q.zr) / 100), eu = eps_beton(q, (zu - q.zr) / 100)
    if (eo <= ecr && eu <= ecr) return null
    if (eo > ecr && eu > ecr) return [zo, zu]
    const zc = zo + (zu - zo) * (ecr - eo) / (eu - eo)
    return eo > ecr ? [zo, zc] : [zc, zu]
}

// Risszone als Gedächtnis eines Querschnitts: Weil die Dehnung linear in z ist, reicht ein Riss immer von einem Rand
// nach innen. Die Vereinigung über den Verlauf ist deshalb je Rand ein Bereich bis zur tiefsten Risskante:
// oben = gerissen von der Oberkante bis z̄ [cm], unten = gerissen ab z̄ bis zur Unterkante (null = kein Riss)
export interface TRissGedaechtnis { oben: number | null; unten: number | null }

// Materialschnittstelle mit den Kennlinien oben für ein Teilelement. Stahl: blank, solange der Beton auf der Höhe
// der Lage ungerissen ist, danach Zuggurt mit der gerissenen Fläche des Zustands (σ springt beim Reißen auf die
// Spannung im Riss).
// Mit Gedächtnis (Systemrechnung, Stufe 4b, je Integrationspunkt): einmal gerissener Beton trägt keinen Zug mehr
// (Entlastung über die Sekante, die bei σ = 0 im Riss null ist), Druck überträgt er wie vorher (der Riss schließt
// sich); die Lage rechnet dort weiter mit dem Zuggurt. Gemerkt wird die Risszone der Auswertungen seit dem letzten
// bestätigten Schritt; iteration_beginnen setzt auf den bestätigten Stand zurück (dazu die bis zum Schrittende
// gemerkten Risse, gemischte Formulierung am Sprung von N), so hängt die Antwort nur von der aktuellen Verformung ab
// (ohne diesen Aufruf wächst das Gedächtnis über die Iterationen). verwerfen setzt auf den bestätigten Stand zurück.
// Druckversagen und Fließen noch ohne Gedächtnis.
export function material_nichtlinear(sd: TSchichtElement, mit_gedaechtnis = false,
    zg: Map<TSchichtLage, TZuggurt | null> = zuggurte(sd)): TSchichtMaterial {
    const Ec = sd.q.Ecm, k = sd.q.beton_nl ?? null
    const knicke = [0]                                        // Knicke und Sprünge der Betonkennlinie (mechanische Dehnung)
    const ecr = k && k.fctm > 0 ? k.fctm / Ec : 0
    const ast = ast_fuer(sd)
    if (ecr > 0) knicke.push(ecr)
    if (ast) knicke.push(ast.ee)
    if (k) knicke.push(-k.eps_cu1 / 1000)
    const best: TRissGedaechtnis = { oben: null, unten: null }      // bestätigt
    const vers: TRissGedaechtnis = { oben: null, unten: null }      // Versuch (seit dem letzten bestätigten Schritt)
    const schritt: TRissGedaechtnis = { oben: null, unten: null }   // bis zum Schrittende gemerkt (Sprung von N)
    // Gedächtnis des abfallenden Astes: größte mechanische Dehnung je Höhe als obere Hülle der gemerkten Dehnungsebenen
    // ε(z̄) = a + c z̄ (z̄ [cm], am Integrationspunkt fest); Entlastung und Wiederbelastung über die Sekante zum Ursprung
    type TGerade = [number, number]
    let best_h: TGerade[] = [], vers_h: TGerade[] = [], schritt_h: TGerade[] = []
    const huelle = (h: TGerade[], zb: number) => h.reduce((m, [a, c]) => Math.max(m, a + c * zb), -Infinity)
    const gerade_dazu = (h: TGerade[], g: TGerade, zo: number, zu: number): TGerade[] => {
        const w = (x: TGerade, z: number) => x[0] + x[1] * z
        if (h.some((x) => w(x, zo) >= w(g, zo) && w(x, zu) >= w(g, zu))) return h      // schon darunter
        return [...h.filter((x) => !(w(g, zo) >= w(x, zo) && w(g, zu) >= w(x, zu))), g]
    }
    const beton_ast = (eps: number, zbar: number): TMaterialPunkt => {
        if (eps <= 0 || !ast) return beton_ec2(eps, Ec, k, ast)
        const emax = huelle(vers_h, zbar)
        if (!(emax > ast.er) || eps >= emax) return beton_ec2(eps, Ec, k, ast)     // ungerissen oder auf dem Ast
        const Es = beton_ec2(emax, Ec, k, ast).s / emax                             // Sekante (0 nach ε_e)
        return { s: Es * eps, Et: Es, riss: true }
    }
    const gerissen = (zb: number) => mit_gedaechtnis && ((vers.oben !== null && zb < vers.oben) || (vers.unten !== null && zb > vers.unten))
    const zone = (q: TQuerschnittZustand): [number, number] | undefined => {      // Risszone für den Zuggurt (mit Gedächtnis)
        const rz = risszone(q, ecr)
        if (!mit_gedaechtnis) return rz ?? undefined
        const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
        let a = rz ? rz[0] : Infinity, b = rz ? rz[1] : -Infinity
        if (vers.oben !== null) { a = Math.min(a, zo); b = Math.max(b, vers.oben) }
        if (vers.unten !== null) { a = Math.min(a, vers.unten); b = Math.max(b, zu) }
        return b > a ? [a, b] : undefined
    }
    const mat: TSchichtMaterial = {
        beton: (eps, zbar) => ast ? (mit_gedaechtnis ? beton_ast(eps, zbar) : beton_ec2(eps, Ec, k, ast))
            : eps > 0 && gerissen(zbar) ? { s: 0, Et: 0, riss: true } : beton_ec2(eps, Ec, k),
        stahl: (eps, l: TSchichtLage, eps_c?: number, q?: TQuerschnittZustand) => {
            if (l.spann) return stahl_bilinear(eps, l.Es, l.stahl)       // Spannstahl blank (Kennlinie nach EC 2 3.3.6)
            const an_riss = eps_c !== undefined && (eps_c > ecr || (q !== undefined && gerissen(lage_z(l.lage, q.Z))))
            if (zg.get(l) && an_riss && eps > 0) {
                const p = q ? zuggurt_aus(sd, l, q.Z, zone(q)) : zg.get(l)!
                if (p) return { ...stahl_zuggurt(eps, p), Ac: p.Ac_eff }
            }
            return stahl_bilinear(eps, l.Es, l.stahl)
        },
        knicke,
        nichtlinear: true,
        zuggurte: zg,
    }
    if (mit_gedaechtnis) {
        mat.z_grenzen = () => [vers.oben, vers.unten].filter((z): z is number => z !== null)
        const vereinigen = (g: TRissGedaechtnis, o: number | null, u: number | null) => {
            if (o !== null) g.oben = Math.max(g.oben ?? -Infinity, o)
            if (u !== null) g.unten = Math.min(g.unten ?? Infinity, u)
        }
        mat.zustand_merken = (q, bis_schrittende = false) => {
            if (!(ecr > 0) && k) return
            const rz = risszone(q, ecr)                          // ohne Betonklasse: ecr = 0, Risszone = Zugzone
            if (!rz) return
            const zo = q.Z[0].z, zu = q.Z[q.Z.length - 1].z
            if (ast) {                                           // Dehnungsebene in z̄ [cm] für die Hülle
                const e0 = eps_beton(q, 0), c = (eps_beton(q, 1) - e0) / 100
                const g: TGerade = [e0 - c * q.zr, c]
                vers_h = gerade_dazu(vers_h, g, zo, zu)
                if (bis_schrittende) schritt_h = gerade_dazu(schritt_h, g, zo, zu)
            }
            const o = rz[0] <= zo + 1e-9 ? rz[1] : null, u = rz[1] >= zu - 1e-9 ? rz[0] : null
            vereinigen(vers, o, u)
            if (bis_schrittende) vereinigen(schritt, o, u)
        }
        // neue Iteration: Gedächtnis = bestätigter Stand und die bis zum Schrittende gemerkten Risse
        mat.iteration_beginnen = () => {
            vers.oben = best.oben; vers.unten = best.unten; vereinigen(vers, schritt.oben, schritt.unten)
            vers_h = best_h
            for (const g of schritt_h) vers_h = gerade_dazu(vers_h, g, -1e9, 1e9)
        }
        // wandernde Risskante: ε(z) = a + c z mechanisch (linear, auch mit Temperatur); Kante z_f bei ε = ε_cr. Sie
        // wandert beim Weiterbelasten, wenn sie nicht hinter der gemerkten Kante liegt (Riss wächst gerade); dabei
        // fällt die Spannung f_ctm auf der Breite b(z_f) weg: dN = −f_ctm b/|c| (dε0 + z_f dκ), dM = z_f dN
        mat.sprung_tangente = (q) => {
            if (!(ecr > 0) || !k || ast) return null             // mit abfallendem Ast springt σ nicht
            const a = eps_beton(q, 0), c = eps_beton(q, 1) - a
            if (Math.abs(c) < 1e-12) return null
            const zf = (ecr - a) / c
            if (!(zf > q.zo && zf < q.zu)) return null
            const zfb = q.zr + zf * 100
            if (c > 0 && vers.unten !== null && zfb > vers.unten + 1e-6) return null       // Riss unten, Kante im gemerkten Riss
            if (c < 0 && vers.oben !== null && zfb < vers.oben - 1e-6) return null
            const f = -k.fctm * breite_bei(q, zf) / Math.abs(c)
            return { EA: f, ES: f * zf, EI: f * zf * zf }
        }
        mat.bestaetigen = () => { best.oben = vers.oben; best.unten = vers.unten; schritt.oben = schritt.unten = null; best_h = vers_h; schritt_h = [] }
        mat.verwerfen = () => { vers.oben = best.oben; vers.unten = best.unten; schritt.oben = schritt.unten = null; vers_h = best_h; schritt_h = [] }
    }
    return mat
}
