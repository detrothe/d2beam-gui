// Schichtenstab, Rechenteil ohne Element-Klasse (Entwurf doku/entwurf/schichtenstab_entwurf.md):
// Querschnitt an einer Stelle als Fasern (Beton in Teilschichten mit Simpson, Bewehrung als Punktflächen) über die
// Materialschnittstelle (Steifigkeit, Spannungen, Schubfluss, Hauptspannungen), Bezugsachse,
// Daten eines Teilelements aus der Elementteilung, Integrationspunkte, Polynome der Ansatzfunktionen.
//
// Einheiten im Element: m, kN. Eingabe: Querschnitt in cm, E in MN/m², A_s in cm².

import type { TRelaxation } from './spannstahl_relaxation';
import {
    TBewehrungZuordnung, TBewehrungsLage, TPolygonZeile, TSchichtQuerschnitt, bewehrungssaetze, lage_z, polygon_bei,
    schichtquerschnitte, zuordnung_bereich,
} from './schichtquerschnitt';
import { ALPHA_T_BETON, ALPHA_T_STAHL, ES_DEFAULT } from './schichtquerschnitt';
import type { TStahlSorte } from './normen';
import { ist_bernoullistab } from './stabtypen';

export { ALPHA_T_BETON };
export const alpha_beton = (q: TSchichtQuerschnitt) => q.alpha_T ?? ALPHA_T_BETON;

// Bewehrungslage eines Teilelements: Lage aus dem Satz, Fläche und E-Modul des Stahls
export interface TSchichtLage {
    lage: TBewehrungsLage; As: number; Es: number; alphaT?: number; satz?: string   // As [cm²], Es [MN/m²], α_T [1/K]
    stahl?: TStahlSorte | null       // Werte der Sorte für die nichtlineare Rechnung (null = frei, dann linear)
    // Spannglied (vorspannung_entwurf.md, P1): Name, Höhe z̄ [cm ab Oberkante] an der Stelle x des Eingabestabes und
    // Anteil der Vordehnung dort (Übertragungslänge); ohne Zuggurt
    spann?: string
    z_bei?: (x: number, Z: TPolygonZeile[]) => number
    vd_anteil?: (x: number) => number
    ohne_verbund?: boolean           // Spannglied ohne Verbund (P3): nur Kraft E_p ε_p0 A_p, keine Steifigkeit im Querschnitt
    fpk?: number                     // Spannglied: Zugfestigkeit [N/mm²], 0 = nicht bekannt (Sorte „frei“)
    relaxation?: TRelaxation         // Spannglied: Relaxation des Spannstahls, fehlt = keine
}

// Zwang außer Temperatur im Lastfall bzw. in der Kombination: vd = Vordehnung je Lage (Index wie sd.lagen; Spannglied
// ε_p0 = σ_p0 / E_p, die mechanische Dehnung der Lage ist ε + ε_p0), ef = zusätzliche mechanische Dehnung aller Fasern
// (Spannschloss: δ_s / L, der Stab will um δ_s kürzer sein)
// vd_zuwachs = davon der Anteil aus ΔP der Spannglieder ohne Verbund (nur für die Ausgabe von σ_p0)
// frei = freie Dehnung des Betons aus Kriechen und Schwinden über die Höhe (Stahl ohne sie), fehlt = keine
// relax = Relaxationsverlust Δσ_pr / E_p je Lage an der betrachteten Stelle, geht von der Vordehnung ab
export interface TZwang { vd?: number[]; vd_zuwachs?: number[]; ef?: number; frei?: TFreieDehnung; relax?: number[] }

// Freie Dehnung des Betons an festen Höhen z̄ [cm ab Oberkante, aufsteigend], dazwischen linear. Zwei gleiche Höhen: Sprung
// (Fuge zwischen zwei Betonen), es gilt die Seite des Stücks
export interface TFreieDehnung { zbar: number[]; eps: number[] }

// Feste Höhen eines Querschnitts für die Spannungsgeschichte: oben, Mitte und unten jeder Teilschicht (dz_max), z̄ in cm.
// betonteil = Nummer des Betons je Höhe (eigenes Alter, vorerst überall 0)
export interface TFesteHoehen { zbar: number[]; betonteil: number[] }

// Daten eines Teilelements (gesetzt in cad_rechnen, gelesen von CSchichtStab)
export interface TSchichtElement {
    q: TSchichtQuerschnitt;
    lagen: TSchichtLage[];         // im Teilelement wirksame Lagen (konstant, Teilung an den Bewehrungsgrenzen)
    L: number;                     // elastische Länge des Eingabestabes [m]
    xa: number; xe: number;        // Lage des Teilelements im elastischen Stabteil [m]
    umgekehrt: boolean;            // Querschnitt umgekehrt: Anfangspolygon am Stabende
    zref_a: number; zref_e: number;   // Bezugsachse ab Oberkante am Stabanfang/-ende [cm] (Gerade im Stab)
    p: number;                     // Grad von ε0 und κ (Schichtenstab 1–4)
    int_art: number; n_int: number;
    stab: string;                  // Stabbezeichnung für Meldungen
}

//------------------------------------------------------------------------------------------------
// Querschnitt an der Stelle x des Eingabestabes (ab Beginn des elastischen Teils)
export function zeilen_bei(sd: TSchichtElement, x: number): TPolygonZeile[] {
    const xi = sd.L > 0 ? Math.min(1, Math.max(0, x / sd.L)) : 0;
    return polygon_bei(sd.q, sd.umgekehrt ? 1 - xi : xi);
}

export function zref_bei(sd: TSchichtElement, x: number): number {
    const xi = sd.L > 0 ? Math.min(1, Math.max(0, x / sd.L)) : 0;
    return sd.zref_a + (sd.zref_e - sd.zref_a) * xi;   // cm ab Oberkante
}

//------------------------------------------------------------------------------------------------
// Steifigkeit des Querschnitts an der Stelle x bezogen auf die Bezugsachse: EA, ES, EI [kN, kNm, kNm²] als Tangente
// des Materialgesetzes über die Fasern (integriere). Ohne Zustand q im spannungslosen Zustand (Anfangssteifigkeit).
export function querschnitt_steifigkeit(sd: TSchichtElement, x: number, mat: TSchichtMaterial = material_linear(sd),
    q: TQuerschnittZustand = zustand_geometrie(sd, x, 0, 0)): { EA: number; ES: number; EI: number } {
    const r = integriere(q, mat)
    return { EA: r.EA * 1000, ES: r.ES * 1000, EI: r.EI * 1000 }
}

// Bruttofläche Beton [m²] an der Stelle x (für das Eigengewicht)
export function brutto_flaeche(sd: TSchichtElement, x: number): number {
    const Z = zeilen_bei(sd, x);
    let A = 0;
    for (let i = 0; i + 1 < Z.length; i++) A += (Z[i].b + Z[i + 1].b) / 2 * (Z[i + 1].z - Z[i].z);
    return A / 1e4;
}

// Bruttoquerschnitt Beton an der Stelle x bezogen auf die Bezugsachse (z nach unten): A [m²], S = ∫ z dA [m³],
// I = ∫ z² dA [m⁴] (Massenmatrix des Schichtenstabes); je Schicht Simpson, exakt für b linear in z
export function brutto_momente(sd: TSchichtElement, x: number): { A: number; S: number; I: number } {
    const Z = zeilen_bei(sd, x), zr = zref_bei(sd, x);
    let A = 0, S = 0, I = 0;
    for (let i = 0; i + 1 < Z.length; i++) {
        const h = Z[i + 1].z - Z[i].z;
        if (h <= 0) continue;
        const z0 = Z[i].z - zr, z2 = Z[i + 1].z - zr, z1 = (z0 + z2) / 2;
        const b0 = Z[i].b, b2 = Z[i + 1].b, b1 = (b0 + b2) / 2;
        A += h / 6 * (b0 + 4 * b1 + b2);
        S += h / 6 * (b0 * z0 + 4 * b1 * z1 + b2 * z2);
        I += h / 6 * (b0 * z0 * z0 + 4 * b1 * z1 * z1 + b2 * z2 * z2);
    }
    return { A: A / 1e4, S: S / 1e6, I: I / 1e8 };
}

//------------------------------------------------------------------------------------------------
// Temperatur über die Höhe: To an der Oberkante, Tu an der Unterkante, linear dazwischen. Schnittgrößen der behinderten
// Wärmedehnung N_T = Σ E α T A, M_T = Σ E α T A z [kN, kNm] an der Stelle x (Stahl mit Es αs − Ec αc): die Spannungen
// des Querschnitts mit ε0 = κ = 0, mit umgekehrtem Vorzeichen
export function temperatur_schnittgroessen(sd: TSchichtElement, x: number, To: number, Tu: number,
    mat: TSchichtMaterial = material_linear(sd), zw: TZwang = {}): { NT: number; MT: number } {
    const r = integriere(zustand_geometrie(sd, x, To, Tu, zw), mat)
    return { NT: -r.N * 1000, MT: -r.M * 1000 }
}

//------------------------------------------------------------------------------------------------
// Spannungen im Querschnitt an der Stelle x des Eingabestabes aus N [kN] (in der Bezugsachse), M [kNm] und der
// Temperatur To/Tu [K] des Lastfalls bzw. der Kombination: ε0, κ aus der Querschnittsiteration (querschnitt_loesen),
// σ aus dem Materialgesetz mit der mechanischen Dehnung ε0 + z κ − α_T T(z). Mit verschiedenem α_T von Beton und
// Stahl erzeugt auch eine lineare Temperatur Eigenspannungen zwischen Beton und Stahl. z [m] ab Bezugsachse nach
// unten, σ [N/mm²]: Beton an Ober- und Unterkante und an den Polygonzeilen, Stahl je Lage.
export interface TSchichtSpannungen {
    zo: number; zu: number;          // Ober- und Unterkante (zo < 0 < zu, wenn die Achse im Querschnitt liegt)
    so: number; su: number;          // Beton oben und unten
    eps0: number; kappa: number;     // Gesamtdehnung in der Bezugsachse, Krümmung [1/m]
    stahl: { z: number; zbar: number; s: number; As: number; satz: string; fliesst?: boolean; bruch?: boolean
        riss?: boolean; sr?: number; w?: number; Ac?: number; spann?: string; s0?: number; cs?: number; pr?: number }[];
    // spann: Name des Spannglieds, s0: dort die eingeprägte Vorspannung σ_p0 · Anteil (Übertragungslänge) [N/mm²]
    // mit Zeitschritten: cs = Änderung aus Kriechen und Schwinden, pr = Relaxation (negativ) [N/mm²]
    // nichtlinear: s im Riss, Rissabstand, Rissbreite [mm], A_c,wirk [cm²]   // As [cm²], z̄ [cm] ab Oberkante
    zeilen: { z: number; zbar: number; b: number; s: number; e: number }[];   // Polygonzeilen: z [m], z̄ [cm], b [m], σ Beton, mechanische Dehnung
    // nur nichtlinear: Betonspannung über die Höhe (Ränder und Mitte jedes Stücks, am Riss beide Seiten) und Zustand
    verlauf: { z: number; s: number }[];
    // mit Kriechen und Schwinden gerechnet: Dehnungen des Betons an den Polygonzeilen, σ/E_cm bzw. gerissen ε_σ der Kennlinie
    // einschließlich der Rissöffnung, Kriechen, Schwinden [-]
    Ecm?: number;                    // dazu der E-Modul des Betons [N/mm²]
    dehnungen?: { zbar: number; sigma: number; kriechen: number; schwinden: number }[];
    mit_rissen?: boolean;              // mit Kriechen und nichtlinearem Material: sigma ist die Dehnung nach der Kennlinie, im Riss die Öffnung
    zustand?: {
        konvergiert: boolean;
        nulllinie: number | null;      // Höhe mit mechanischer Dehnung 0 [m ab Bezugsachse], null = nicht im Querschnitt
        riss_von: number | null;       // gerissener Bereich [m ab Bezugsachse] (Beton über der Rissdehnung)
        riss_bis: number | null;
        druckversagen: boolean;
        ohne_zuggurt: boolean;         // Lage im gerissenen Beton ohne Zuggurt (kein Ø, keine Betonklasse): blanker Stahl
    };
}

export function schichtspannungen(sd: TSchichtElement, x: number, N: number, M: number, To = 0, Tu = 0,
    mat: TSchichtMaterial = material_linear(sd), zw: TZwang = {}): TSchichtSpannungen {
    const q = querschnitt_loesen(sd, x, N, M, To, Tu, mat, zw)
    const stahl = sd.lagen.map((l, j) => {
        const z = lage_z_m(q, l)
        const eps = eps_stahl(q, z, l, j)
        // ohne Verbund: die Vordehnung ist σ_p / E_p (die Kennlinie steckt schon in σ_p, spann_ohne_verbund.ts)
        const r = l.ohne_verbund ? stahl_ohne_verbund(eps, l) : mat.stahl(eps, l, eps_beton(q, z), q)
        return { z, zbar: q.zr + z * 100, s: r.s, As: l.As, satz: l.satz ?? '', fliesst: r.fliesst, bruch: r.bruch, riss: r.riss, sr: r.sr, w: r.w, Ac: r.Ac, spann: l.spann,
            s0: l.spann ? ((q.zw.vd?.[j] ?? 0) - (q.zw.vd_zuwachs?.[j] ?? 0)) * (l.vd_anteil ? l.vd_anteil(q.x) : 1) * l.Es : undefined }
    })
    const erg: TSchichtSpannungen = {
        zo: q.zo, zu: q.zu, so: beton_spannung(q, q.zo, mat), su: beton_spannung(q, q.zu, mat), eps0: q.eps0, kappa: q.kappa,
        stahl,
        zeilen: q.Z.map((r) => {
            const z = (r.z - q.zr) / 100
            return { z, zbar: r.z, b: r.b / 100, s: beton_spannung(q, z, mat), e: eps_beton(q, z) }
        }),
        verlauf: [],
    }
    if (mat.nichtlinear) {
        let riss_von: number | null = null, riss_bis: number | null = null, versagt = false, nulllinie: number | null = null
        for (const st of beton_stuecke(q, mat)) {
            const zm = (st.za + st.zb) / 2
            for (const z of [st.za, zm, st.zb]) {
                const r = mat.beton(eps_innen(q, z, zm), q.zr + z * 100)
                erg.verlauf.push({ z, s: r.s })
                if (r.riss) { riss_von = Math.min(riss_von ?? z, z); riss_bis = Math.max(riss_bis ?? z, z) }
                if (r.versagt) versagt = true
            }
            const e1 = eps_beton(q, st.za), e2 = eps_beton(q, st.zb)
            if (e1 * e2 <= 0 && e1 !== e2) nulllinie = st.za + (st.zb - st.za) * e1 / (e1 - e2)
        }
        const ohne_zuggurt = sd.lagen.some((l) => {
            if (l.spann) return false                       // Spannglied: ohne Zuggurt (P1), kein Hinweis
            const z = lage_z_m(q, l)
            return mat.beton(eps_beton(q, z), q.zr + z * 100).riss === true && !mat.zuggurte?.get(l)
        })
        erg.zustand = { konvergiert: q.konvergiert, nulllinie, riss_von, riss_bis, druckversagen: versagt, ohne_zuggurt }
    }
    return erg
}

//------------------------------------------------------------------------------------------------
// Hauptspannungen im Beton als Nachlauf (Entwurf, Ausblick Schub S1). Die Schubspannung folgt aus dem Gleichgewicht
// des Querschnittsteils oberhalb der Höhe z (z ab Bezugsachse, fest im Stab) an einem Stabstück dx:
//     τ(z) b(z) = −dF/dx,   F(x, z) = ∫_oben^z σx b dz' + Σ_Lagen oberhalb As (σs − σc)
// Ungerissen und bei konstantem Querschnitt ist das V S/(I b); bei der Voute ist der schräge Rand lastfrei und
// steckt mit in dF/dx. Ebener Spannungszustand mit σz = 0: σ1,2 = σx/2 ± √((σx/2)² + τ²), Richtung von σ1 gegen
// die Stabachse θ1 = ½ atan2(2τ, σx) (z nach unten). Risse stehen senkrecht zu σ1.

//------------------------------------------------------------------------------------------------
// Materialschnittstelle der Schichten: linear (material_linear) oder mit den Kennlinien aus schicht_material.ts
// (Stufe 4), ohne dass Querschnittsiteration, Schubfluss und Hauptspannungen sich ändern.
// eps: mechanische Dehnung (Gesamtdehnung minus Wärmedehnung) [-], s: Spannung [N/mm²], Et: Tangente [N/mm²];
// riss: Beton gerissen, versagt: Beton auf Druck versagt, fliesst/bruch: Stahl fließt bzw. über ε_uk
// Stahl: riss = Beton auf der Höhe der Lage gerissen (Zuggurt), s = Spannung im Riss, sr Rissabstand, w Rissbreite [mm]
export interface TMaterialPunkt {
    s: number; Et: number; riss?: boolean; versagt?: boolean; fliesst?: boolean; bruch?: boolean; sr?: number; w?: number
    Ac?: number                 // Zuggurt: wirksame Betonfläche A_c,wirk [cm²]
    eps_s?: number              // mit Kriechen: Dehnung ε_σ der Kennlinie im Beton, ohne das Kriechen des laufenden Schritts
}
export interface TSchichtMaterial {
    beton(eps: number, zbar: number): TMaterialPunkt;
    // eps_c: Beton auf der Höhe der Lage, q: Zustand des Querschnitts (Zuggurt: gerissene Fläche)
    stahl(eps: number, lage: TSchichtLage, eps_c?: number, q?: TQuerschnittZustand): TMaterialPunkt;
    knicke?: number[];          // mechanische Dehnungen, an denen die Betonkennlinie einen Knick oder Sprung hat
    // mit Kriechen hängen die Knicke von der Höhe z̄ ab (gleiche Anzahl und Reihenfolge an jeder Höhe); null = knicke gilt
    knicke_bei?: (zbar: number) => number[] | null;
    nichtlinear?: boolean;
    // Gedächtnis (Systemrechnung, je Integrationspunkt): Höhen z̄ [cm], an denen sich das Verhalten ändert (Grenzen der
    // gemerkten Risszone), Zustand nach einer Auswertung merken, bestätigen (konvergierter Schritt), verwerfen
    z_grenzen?: () => number[];
    zustand_merken?: (q: TQuerschnittZustand, bis_schrittende?: boolean) => void;
    iteration_beginnen?: () => void;
    // Anteil der wandernden Risskante an der Tangente [MN, MNm, MNm²] (die Spannung springt dort von f_ctm auf 0)
    sprung_tangente?: (q: TQuerschnittZustand) => { EA: number; ES: number; EI: number } | null;
    bestaetigen?: () => void;
    verwerfen?: () => void;
    // mit Kriechen: Höhe des Betons [cm], der im Zustand q über der Rissdehnung liegt und noch nicht als gerissen gemerkt ist
    neuer_riss?: (q: TQuerschnittZustand) => number;
    abfallender_ast?: boolean;         // Spannung fällt nach dem Reißen allmählich ab, statt auf null zu springen
    zuggurte?: Map<TSchichtLage, { d: number; rho: number; sr: number; Ac_eff: number; hc_eff: number } | null>;   // ungerissen gerechnet
}

export function material_linear(sd: TSchichtElement): TSchichtMaterial {
    const Ec = sd.q.Ecm
    return {
        beton: (eps) => ({ s: Ec * eps, Et: Ec }),
        stahl: (eps, l) => ({ s: l.Es * eps, Et: l.Es }),
    }
}

// Zustand eines Querschnitts an der Stelle x: Gesamtdehnung in der Bezugsachse ε0 und Krümmung κ [1/m], Temperatur
// oben/unten [K]; Geometrie an der Stelle: Polygonzeilen (z̄ [cm], b [cm]), Bezugsachse z_r [cm ab Oberkante]
export interface TQuerschnittZustand {
    sd: TSchichtElement; x: number; eps0: number; kappa: number; To: number; Tu: number;
    zw: TZwang;                        // Vordehnung der Spannglieder, Spannschloss
    Z: TPolygonZeile[]; zr: number;
    zo: number; zu: number;            // Ober- und Unterkante [m ab Bezugsachse]
    konvergiert: boolean;              // Gleichgewicht gefunden (querschnitt_loesen)
}

export function zustand_geometrie(sd: TSchichtElement, x: number, To: number, Tu: number, zw: TZwang = {}): TQuerschnittZustand {
    const Z = zeilen_bei(sd, x), zr = zref_bei(sd, x)
    return { sd, x, eps0: 0, kappa: 0, To, Tu, zw, Z, zr, zo: (Z[0].z - zr) / 100, zu: (Z[Z.length - 1].z - zr) / 100, konvergiert: true }
}

// Temperatur [K] auf der Höhe z [m ab Bezugsachse], linear zwischen Ober- und Unterkante
function temp_bei(q: TQuerschnittZustand, z: number): number {
    return q.zu > q.zo ? q.To + (q.Tu - q.To) * (z - q.zo) / (q.zu - q.zo) : q.To
}

// freie Dehnung des Betons auf der Höhe z̄ [cm], außerhalb der festen Höhen der Randwert
export function freie_dehnung_bei(f: TFreieDehnung, zbar: number): number {
    const n = f.zbar.length
    if (n === 0) return 0
    if (zbar <= f.zbar[0]) return f.eps[0]
    if (zbar > f.zbar[n - 1]) return f.eps[n - 1]
    let oben = 0, unten = n - 1                          // halbieren bis f.zbar[oben] < zbar <= f.zbar[unten]
    while (unten - oben > 1) {
        const mitte = (oben + unten) >> 1
        if (f.zbar[mitte] < zbar) oben = mitte
        else unten = mitte
    }
    const z1 = f.zbar[oben], z2 = f.zbar[unten]
    return f.eps[oben] + (f.eps[unten] - f.eps[oben]) * (zbar - z1) / (z2 - z1)
}

// mechanische Dehnung des Betons bzw. einer Lage auf der Höhe z
export function eps_beton(q: TQuerschnittZustand, z: number): number {
    const eps = q.eps0 + z * q.kappa - alpha_beton(q.sd.q) * temp_bei(q, z) + (q.zw.ef ?? 0)
    if (!q.zw.frei) return eps
    return eps - freie_dehnung_bei(q.zw.frei, q.zr + z * 100)
}

// Abschnitte [za, ze] [m ab Bezugsachse] zwischen z1 und z2, in denen die mechanische Dehnung des Betons linear ist: ohne freie
// Dehnung einer, sonst geteilt an deren festen Höhen
export function lineare_abschnitte(q: TQuerschnittZustand, z1: number, z2: number): [number, number][] {
    if (!q.zw.frei) return [[z1, z2]]
    const erg: [number, number][] = []
    let za = z1
    for (const zbar of q.zw.frei.zbar) {
        const z = (zbar - q.zr) / 100
        if (z <= za + 1e-12 || z >= z2 - 1e-12) continue
        erg.push([za, z])
        za = z
    }
    erg.push([za, z2])
    return erg
}
// (Spannglied ohne Verbund: nur die Vordehnung, die Dehnung des Querschnitts an der Stelle x geht nicht ein)
function eps_stahl(q: TQuerschnittZustand, z: number, l: TSchichtLage, j: number): number {
    const vordehnung = (q.zw.vd?.[j] ?? 0) * (l.vd_anteil ? l.vd_anteil(q.x) : 1) - (q.zw.relax?.[j] ?? 0)
    if (l.ohne_verbund) return vordehnung
    return q.eps0 + z * q.kappa - (l.alphaT ?? ALPHA_T_STAHL) * temp_bei(q, z) + (q.zw.ef ?? 0) + vordehnung
}

// Spannung der Spannglieder im Verbund [N/mm²] ohne ihren Relaxationsverlust je Lage (Betonstahl 0) zum Zustand q
export function spannstahl_ohne_verlust(q: TQuerschnittZustand, mat: TSchichtMaterial): number[] {
    const erg: number[] = []
    for (let j = 0; j < q.sd.lagen.length; j++) {
        const l = q.sd.lagen[j]
        if (!l.spann || l.ohne_verbund) {
            erg.push(0.0)
            continue
        }
        const z = lage_z_m(q, l)
        const sigma = mat.stahl(eps_stahl(q, z, l, j), l, eps_beton(q, z), q).s
        erg.push(sigma + (q.zw.relax?.[j] ?? 0) * l.Es)
    }
    return erg
}

// Spannstahl ohne Verbund: Spannung aus der Vordehnung σ_p / E_p, Zustand aus der Spannung
function stahl_ohne_verbund(eps: number, l: TSchichtLage): TMaterialPunkt {
    const s = l.Es * eps
    const erg: TMaterialPunkt = { s, Et: 0 }
    if (l.stahl && Math.abs(s) > l.stahl.fyk * (1 + 1e-9)) {
        erg.fliesst = true
        if (Math.abs(s) >= l.stahl.k * l.stahl.fyk * (1 - 1e-9)) erg.bruch = true
    }
    return erg
}

// Betonschichten zwischen den Polygonzeilen, jede in Teilschichten von höchstens dz_max geteilt (für nichtlineares
// Material; linear ist schon eine Teilschicht exakt): z1, z2 [m ab Bezugsachse], b1, b2 [m]
function betonschichten(q: TQuerschnittZustand): { z1: number; z2: number; b1: number; b2: number }[] {
    const dz_max = q.sd.q.dz_max > 0 ? q.sd.q.dz_max : 5          // cm
    const erg: { z1: number; z2: number; b1: number; b2: number }[] = []
    for (let i = 0; i + 1 < q.Z.length; i++) {
        const za = q.Z[i].z, ze = q.Z[i + 1].z
        if (ze - za <= 1e-12) continue
        const n = Math.max(1, Math.ceil((ze - za) / dz_max - 1e-9))
        for (let k = 0; k < n; k++) {
            const t1 = k / n, t2 = (k + 1) / n
            const b = (t: number) => (q.Z[i].b + (q.Z[i + 1].b - q.Z[i].b) * t) / 100
            erg.push({ z1: (za + (ze - za) * t1 - q.zr) / 100, z2: (za + (ze - za) * t2 - q.zr) / 100, b1: b(t1), b2: b(t2) })
        }
    }
    return erg
}

// feste Höhen des Querschnitts an der Stelle x (dieselbe Teilung wie betonschichten)
export function feste_hoehen(sd: TSchichtElement, x: number): TFesteHoehen {
    const q = zustand_geometrie(sd, x, 0, 0)
    const erg: TFesteHoehen = { zbar: [], betonteil: [] }
    for (const t of betonschichten(q)) {
        for (const z of [t.z1, (t.z1 + t.z2) / 2, t.z2]) {
            erg.zbar.push(q.zr + z * 100)
            erg.betonteil.push(0)
        }
    }
    return erg
}

// Lage einer Bewehrung [m ab Bezugsachse]
export const lage_zbar = (l: TSchichtLage, Z: TPolygonZeile[], x: number) => l.z_bei ? l.z_bei(x, Z) : lage_z(l.lage, Z)
const lage_z_m = (q: TQuerschnittZustand, l: TSchichtLage) => (lage_zbar(l, q.Z, q.x) - q.zr) / 100

// Integration über den Querschnitt bis zur Höhe z_bis [m] (Infinity = ganzer Querschnitt): Beton mit Simpson je
// (abgeschnittener) Teilschicht, Stahl als Punktfläche mit σs − σc (der Beton ist dort mitgezählt). Die Teilschichten
// werden zusätzlich dort geteilt, wo die mechanische Dehnung (linear in z) einen Knick der Betonkennlinie erreicht
// (Riss, ε = 0, ε_cu1): so ist der Verlauf je Stück glatt und F(x, z) ändert sich stetig, wenn Nulllinie und Risskante
// entlang des Stabes wandern (wichtig für τ b = −dF/dx).
// Ergebnis: Kraft [MN], Moment um die Bezugsachse [MNm] und Tangente [MN, MNm, MNm²] (EA, ES, EI)
function integriere(q: TQuerschnittZustand, mat: TSchichtMaterial, z_bis = Infinity, zst?: TFaserZustaende) {
    let N = 0, M = 0, EA = 0, ES = 0, EI = 0
    let nEA = 0, nES = 0, nEI = 0               // Anteil negativer Tangenten (abfallender Ast des Betons)
    const add = (z: number, A: number, s: number, Et: number, Et_neg = 0) => {
        N += s * A; M += s * A * z; EA += Et * A; ES += Et * A * z; EI += Et * A * z * z
        nEA += Et_neg * A; nES += Et_neg * A * z; nEI += Et_neg * A * z * z
    }
    for (const st of beton_stuecke(q, mat, z_bis)) {
        const dz = st.zb - st.za, zm = (st.za + st.zb) / 2
        for (const [z, g] of [[st.za, 1], [zm, 4], [st.zb, 1]]) {
            const e = eps_innen(q, z, zm)
            const r = mat.beton(e, q.zr + z * 100)
            add(z, g / 6 * dz * st.b(z), r.s, r.Et, Math.min(r.Et, 0))
            if (zst) { if (r.riss) zst.riss = true; if (r.versagt) zst.versagt = true; zst.eps_c_min = Math.min(zst.eps_c_min, r.eps_s ?? e) }
        }
    }
    for (let j = 0; j < q.sd.lagen.length; j++) {
        const l = q.sd.lagen[j]
        const z = lage_z_m(q, l)
        if (!(z < z_bis)) continue
        if (l.ohne_verbund) {
            // nur die Kraft des Spannglieds; der Beton bleibt ganz (Hüllrohr vernachlässigt)
            add(z, l.As / 1e4, l.Es * eps_stahl(q, z, l, j), 0)
            continue
        }
        const ec = eps_beton(q, z)
        const es = eps_stahl(q, z, l, j)
        const rs = mat.stahl(es, l, ec, q), rc = mat.beton(ec, q.zr + z * 100)
        add(z, l.As / 1e4, rs.s - rc.s, rs.Et - rc.Et, -Math.min(rc.Et, 0))
        if (zst) { if (rs.fliesst) { zst.fliesst = true; zst.eps_s_max = Math.max(zst.eps_s_max, Math.abs(es)) } if (rs.bruch) zst.bruch = true }
    }
    return { N, M, EA, ES, EI, neg: { EA: nEA, ES: nES, EI: nEI } }
}

// Zustände der Fasern eines Querschnitts: Beton gerissen bzw. auf Druck versagt, Stahl fließt bzw. über ε_uk
// eps_c_min: größte Betonstauchung (kleinste mechanische Dehnung des Betons, ≤ 0), eps_s_max: größter Betrag der Dehnung
// des fließenden Stahls, 0 = nichts fließt
export interface TFaserZustaende { riss: boolean; versagt: boolean; fliesst: boolean; bruch: boolean; eps_c_min: number; eps_s_max: number }

//------------------------------------------------------------------------------------------------
// Antwort des Querschnitts an der Stelle x auf die Gesamtdehnung der Bezugsachse ε0 und die Krümmung κ [1/m] bei der
// Temperatur To, Tu (nichtlineare Systemrechnung, Stufe 4): Schnittgrößen N [kN], M [kNm] um die Bezugsachse,
// Tangente EA, ES, EI [kN, kNm, kNm²] und die Zustände der Fasern
// Wegsteuerung: Tangente mit dem Anteil der Risskante ohne Begrenzung (fallende Äste mit ihrer echten Steigung)
let wahre_tangente = false
export function set_wahre_tangente(an: boolean) { wahre_tangente = an }

export function querschnitt_antwort(sd: TSchichtElement, x: number, eps0: number, kappa: number, To: number, Tu: number,
    mat: TSchichtMaterial, merken: boolean | 'schritt' = true, zw: TZwang = {}): { N: number; M: number; EA: number; ES: number; EI: number; roh: { EA: number; ES: number; EI: number }; zst: TFaserZustaende } {
    const q = zustand_geometrie(sd, x, To, Tu, zw)
    q.eps0 = eps0; q.kappa = kappa
    const zst: TFaserZustaende = { riss: false, versagt: false, fliesst: false, bruch: false, eps_c_min: 0, eps_s_max: 0 }
    const r = integriere(q, mat, Infinity, zst)
    // Risskante, die beim Weiterbelasten wandert: ihr Anteil macht die Tangente konsistent (der Newton konvergiert
    // dann quadratisch statt linear). Er ist negativ; kurz nach dem Reißen fällt die M-κ-Linie (oder sie ist fast
    // waagerecht), dann wird die Biegesteifigkeit k22 − k12²/k11 auf 5 % des Werts ohne diesen Anteil begrenzt: so
    // findet der Newton unter Laststeuerung den ansteigenden Ast, und auf einem fast waagerechten Stück konvergiert er
    // nicht nur mit dem Faktor 1 − k_wahr/k (ganz ohne den Anteil wäre das fast 1)
    // Der abfallende Ast des Betons (ohne Zuggurt) wirkt genauso: sein negativer Anteil r.neg wird wie der der
    // Risskante behandelt (Bezug für die 5 % ist die Tangente ohne ihn)
    let sp = mat.sprung_tangente?.(q) ?? null
    if (r.neg.EA !== 0 || r.neg.EI !== 0) {
        sp = { EA: (sp?.EA ?? 0) + r.neg.EA, ES: (sp?.ES ?? 0) + r.neg.ES, EI: (sp?.EI ?? 0) + r.neg.EI }
        r.EA -= r.neg.EA; r.ES -= r.neg.ES; r.EI -= r.neg.EI
    }
    // Tangente mit dem Anteil der Risskante, ungefiltert (gemischte Formulierung: dort wird nur gebraucht, dass k11 und
    // k22 − k12²/k11 positiv sind)
    const roh = sp ? { EA: (r.EA + sp.EA) * 1000, ES: (r.ES + sp.ES) * 1000, EI: (r.EI + sp.EI) * 1000 }
        : { EA: r.EA * 1000, ES: r.ES * 1000, EI: r.EI * 1000 }
    if (sp && r.EA > 0) {
        const EA = r.EA + sp.EA, ES = r.ES + sp.ES, EI = r.EI + sp.EI
        if (EA > 0) {
            const k22_0 = r.EI - r.ES * r.ES / r.EA
            const k22 = wahre_tangente ? EI - ES * ES / EA : Math.max(EI - ES * ES / EA, 0.05 * k22_0)
            r.EA = EA; r.ES = ES; r.EI = k22 + ES * ES / EA
        }
    }
    if (merken) mat.zustand_merken?.(q, merken === 'schritt')
    return { N: r.N * 1000, M: r.M * 1000, EA: r.EA * 1000, ES: r.ES * 1000, EI: r.EI * 1000, roh, zst }
}

// Dehnung am Rand z eines Stücks, ein klein wenig zur Mitte zm hin (am Sprung der Kennlinie gilt die Seite des Stücks)
export const eps_innen = (q: TQuerschnittZustand, z: number, zm: number) => eps_beton(q, z + (zm - z) * 1e-9)

// Stücke der Betonschichten bis z_bis, an den Knicken der Kennlinie geteilt; b(z) Breite [m]
function beton_stuecke(q: TQuerschnittZustand, mat: TSchichtMaterial, z_bis = Infinity) {
    const erg: { za: number; zb: number; b: (z: number) => number }[] = []
    const knicke = mat.knicke ?? []
    for (const t of betonschichten(q)) {
        const ze = Math.min(t.z2, z_bis)
        if (ze <= t.z1) continue
        const b = (z: number) => t.b1 + (t.b2 - t.b1) * (z - t.z1) / (t.z2 - t.z1)
        const abschnitte = lineare_abschnitte(q, t.z1, ze)
        const punkte = [t.z1, ze]
        for (let i = 1; i < abschnitte.length; i++) punkte.push(abschnitte[i][0])
        for (const zg of mat.z_grenzen?.() ?? []) {
            const z = (zg - q.zr) / 100
            if (z > t.z1 && z < ze) punkte.push(z)
        }
        if (knicke.length > 0) {
            for (const [za, zb] of abschnitte) {
                let e1 = eps_beton(q, za), e2 = eps_beton(q, zb)
                if (q.zw.frei) {                                // an einer Fuge gilt die Seite des Abschnitts
                    e1 = eps_innen(q, za, (za + zb) / 2)
                    e2 = eps_innen(q, zb, (za + zb) / 2)
                }
                const k1 = mat.knicke_bei?.(q.zr + za * 100)
                const k2 = mat.knicke_bei?.(q.zr + zb * 100)
                if (k1 && k2) {                                 // Abstand vom Knick, im Abschnitt fast linear
                    for (let i = 0; i < k1.length; i++) {
                        const d1 = e1 - k1[i], d2 = e2 - k2[i]
                        if (d1 * d2 < 0) punkte.push(za + (zb - za) * d1 / (d1 - d2))
                    }
                    continue
                }
                for (const ek of knicke) if ((e1 - ek) * (e2 - ek) < 0) punkte.push(za + (zb - za) * (ek - e1) / (e2 - e1))
            }
        }
        if (knicke.length > 0 || abschnitte.length > 1) punkte.sort((u, v) => u - v)
        for (let i = 0; i + 1 < punkte.length; i++) if (punkte[i + 1] > punkte[i]) erg.push({ za: punkte[i], zb: punkte[i + 1], b })
    }
    return erg
}

// Querschnittsiteration: ε0, κ so, dass die Spannungen die Schnittgrößen N [kN], M [kNm] (um die Bezugsachse)
// ergeben. Newton mit der Tangente (linear nach einem Schritt fertig) und Schrittweitenhalbierung, wenn das Residuum
// wächst. Ist die Tangente singulär oder sehr weich (gerissener Beton bei ε = 0, Fließen), Schritt mit der
// Anfangssteifigkeit. Findet der Weg von ε = 0 aus kein Gleichgewicht (z. B. knapp über dem Rissmoment, wo die
// M-κ-Linie springt), zweiter Versuch vom gerissenen Zustand aus (Beton ohne Zug, sonst linear).
export function querschnitt_loesen(sd: TSchichtElement, x: number, N: number, M: number, To = 0, Tu = 0,
    mat: TSchichtMaterial = material_linear(sd), zw: TZwang = {}): TQuerschnittZustand {
    const q = zustand_geometrie(sd, x, To, Tu, zw)
    // mit Kriechen und Schwinden vom linearen Zustand aus: bei ε = 0 läge der Beton schon durch das Schwinden über der Rissdehnung
    if (zw.frei && mat.nichtlinear) newton(q, N, M, material_linear(sd))
    newton(q, N, M, mat)
    if (q.konvergiert || !mat.nichtlinear) return q
    const lin = material_linear(sd)
    const ohne_zug: TSchichtMaterial = {
        beton: (e, zb) => e > 0 ? { s: 0, Et: 0 } : lin.beton(e, zb), stahl: lin.stahl, knicke: [0], nichtlinear: true,
    }
    const q2 = zustand_geometrie(sd, x, To, Tu, zw)
    newton(q2, N, M, ohne_zug)
    newton(q2, N, M, mat)
    return q2.konvergiert ? q2 : q
}

function newton(q: TQuerschnittZustand, N: number, M: number, mat: TSchichtMaterial) {
    const Nz = N / 1000, Mz = M / 1000                              // MN, MNm
    const h = Math.max(q.zu - q.zo, 1e-3)
    const D0 = integriere(zustand_geometrie(q.sd, q.x, 0, 0), material_linear(q.sd))   // Anfangssteifigkeit
    const det0 = D0.EA * D0.EI - D0.ES * D0.ES
    const skala = Math.abs(Nz) + Math.abs(Mz) / h + 1e-12 * D0.EA
    const norm = (r: { N: number; M: number }) => Math.abs(Nz - r.N) + Math.abs(Mz - r.M) / h
    let r = integriere(q, mat), f = norm(r)
    q.konvergiert = false
    for (let it = 0; it < 200; it++) {
        if (f <= 1e-11 * skala) { q.konvergiert = true; return }
        const rN = Nz - r.N, rM = Mz - r.M
        let t = { EA: r.EA, ES: r.ES, EI: r.EI }, det = t.EA * t.EI - t.ES * t.ES
        if (!(det > 1e-6 * det0)) { t = D0; det = det0 }
        if (!(det > 0)) return
        const d0 = (t.EI * rN - t.ES * rM) / det, dk = (t.EA * rM - t.ES * rN) / det
        const e0 = q.eps0, k0 = q.kappa
        let lam = 1, ok = false
        for (let ls = 0; ls < 12; ls++) {
            q.eps0 = e0 + lam * d0; q.kappa = k0 + lam * dk
            const r2 = integriere(q, mat), f2 = norm(r2)
            if (f2 < f || !mat.nichtlinear) { r = r2; f = f2; ok = true; break }
            lam /= 2
        }
        if (!ok) {
            // kein Abstieg mit der Tangente: gedämpfter Schritt mit der Anfangssteifigkeit
            q.eps0 = e0 + 0.5 * (D0.EI * rN - D0.ES * rM) / det0; q.kappa = k0 + 0.5 * (D0.EA * rM - D0.ES * rN) / det0
            r = integriere(q, mat); f = norm(r)
        }
    }
    q.konvergiert = f <= 1e-6 * skala
}

// Betonspannung [N/mm²] auf der Höhe z [m ab Bezugsachse]
function beton_spannung(q: TQuerschnittZustand, z: number, mat: TSchichtMaterial): number {
    return mat.beton(eps_beton(q, z), q.zr + z * 100).s
}

// Breite [m] auf der Höhe z (bei einem Sprung die Breite darunter)
export function breite_bei(q: TQuerschnittZustand, z: number): number {
    const zb = q.zr + z * 100
    for (let i = 0; i + 1 < q.Z.length; i++) {
        const z1 = q.Z[i].z, z2 = q.Z[i + 1].z
        if (zb >= z1 && zb < z2 && z2 > z1) return (q.Z[i].b + (q.Z[i + 1].b - q.Z[i].b) * (zb - z1) / (z2 - z1)) / 100
    }
    return 0
}

// Breiten [m] an den Rändern einer Teilschicht zwischen den Höhen z1 < z2 [cm], die in einem Abschnitt der Zeilen Z liegt
export function breite_bei_zeilen(Z: TPolygonZeile[], z1: number, z2: number): [number, number] {
    const zm = (z1 + z2) / 2
    for (let i = 0; i + 1 < Z.length; i++) {
        const za = Z[i].z, ze = Z[i + 1].z
        if (!(ze > za) || zm < za || zm > ze) continue
        const b = (z: number) => (Z[i].b + (Z[i + 1].b - Z[i].b) * (z - za) / (ze - za)) / 100
        return [b(z1), b(z2)]
    }
    return [0, 0]
}

// Steifigkeit des Betons allein (an den Lagen abgezogen) an der Stelle x [kN, kNm, kNm²], wie querschnitt_steifigkeit
export function beton_steifigkeit(sd: TSchichtElement, x: number): { EA: number; ES: number; EI: number } {
    const nur_beton: TSchichtMaterial = { beton: material_linear(sd).beton, stahl: () => ({ s: 0, Et: 0 }) }
    return querschnitt_steifigkeit(sd, x, nur_beton)
}

// Kraft [MN] im Querschnittsteil oberhalb der Höhe z [m]: Beton über die Fasern mit σ aus dem Materialgesetz,
// Bewehrung oberhalb mit σs − σc
function kraft_oberhalb(q: TQuerschnittZustand, z: number, mat: TSchichtMaterial): number {
    return integriere(q, mat, z).N
}

export interface THauptspannung {
    z: number; zbar: number;          // Höhe ab Bezugsachse [m], ab Oberkante [cm]
    sx: number; tau: number;          // σx, τxz [N/mm²]
    s1: number; s2: number;           // Hauptspannungen [N/mm²], σ1 ≥ σ2
    theta: number;                    // Richtung von σ1 gegen die Stabachse [rad], z nach unten
    biegeriss?: boolean;              // nichtlinear: Beton auf der Höhe durch Biegung gerissen (Riss senkrecht zur Achse)
}

function hauptspannung(sx: number, tau: number): { s1: number; s2: number; theta: number } {
    const m = sx / 2, r = Math.hypot(m, tau)
    return { s1: m + r, s2: m - r, theta: 0.5 * Math.atan2(2 * tau, sx) }
}

// Hauptspannungen an der Stelle x [m] des Eingabestabes auf den Höhen zs [m ab Bezugsachse]; N, M, dN = dN/dx,
// V = dM/dx an der Stelle, Temperatur To/Tu. Die Querschnitte bei x − δ, x, x + δ werden für die linear fortgesetzten
// Schnittgrößen iterativ gelöst (gerissen: Risstiefe und Nulllinie an jeder der drei Stellen aus dem Materialgesetz),
// dF/dx als Differenzenquotient. Die Dehnungen kommen damit aus dem Gleichgewicht, nicht aus dem
// Verschiebungsansatz des Elements.
export function hauptspannungen(sd: TSchichtElement, x: number, N: number, M: number, dN: number, V: number,
    zs: number[], To = 0, Tu = 0, mat: TSchichtMaterial = material_linear(sd), zw: TZwang = {},
    zeit_bei: ((x: number) => TZwang) | null = null): THauptspannung[] {
    // zeit_bei: Kriechen, Schwinden und Relaxation, sie ändern sich entlang des Stabes und gehören deshalb mit zu dF/dx
    const zwang_bei = (xx: number): TZwang => {
        if (!zeit_bei) return zw
        return { ...zw, ...zeit_bei(xx) }
    }
    const d = 1e-4 * Math.max(sd.L, 1)
    let xa = x - d, xb = x + d
    if (xa < 0) { xa = x; xb = x + 2 * d } else if (xb > sd.L) { xa = x - 2 * d; xb = x }
    const q = querschnitt_loesen(sd, x, N, M, To, Tu, mat, zwang_bei(x))
    const qa = querschnitt_loesen(sd, xa, N + (xa - x) * dN, M + (xa - x) * V, To, Tu, mat, zwang_bei(xa))
    const qb = querschnitt_loesen(sd, xb, N + (xb - x) * dN, M + (xb - x) * V, To, Tu, mat, zwang_bei(xb))
    return zs.map((z) => {
        const b = breite_bei(q, z)
        const dF = (kraft_oberhalb(qb, z, mat) - kraft_oberhalb(qa, z, mat)) / (xb - xa)
        const tau = b > 0 ? -dF / b : 0
        const rb = mat.beton(eps_beton(q, z), q.zr + z * 100)
        return { z, zbar: q.zr + z * 100, sx: rb.s, tau, ...hauptspannung(rb.s, tau), biegeriss: !!rb.riss }
    })
}

//------------------------------------------------------------------------------------------------
// Bauzustände: Zuwachs der Spannungen gegenüber dem Ausgangszustand vor. Gerissen ist das nicht die Spannung aus dem Zuwachs
// von N und M, darum die Differenz der beiden Gesamtzustände
export function spannungen_zuwachs(jetzt: TSchichtSpannungen, vor: TSchichtSpannungen): TSchichtSpannungen {
    const erg: TSchichtSpannungen = { ...jetzt, so: jetzt.so - vor.so, su: jetzt.su - vor.su, zustand: undefined, verlauf: [] }
    erg.stahl = jetzt.stahl.map((l, j) => {
        const a = vor.stahl[j]
        const zeile = { ...l, s: l.s - (a?.s ?? 0.0), fliesst: undefined, riss: undefined, w: undefined }
        // Spannglied: eingeprägte Vorspannung und Verluste ebenso
        if (l.s0 !== undefined) zeile.s0 = l.s0 - (a?.s0 ?? 0.0)
        if (l.cs !== undefined) zeile.cs = l.cs - (a?.cs ?? 0.0)
        if (l.pr !== undefined) zeile.pr = l.pr - (a?.pr ?? 0.0)
        return zeile
    })
    erg.zeilen = jetzt.zeilen.map((r, k) => ({ ...r, s: r.s - (vor.zeilen[k]?.s ?? 0.0) }))
    if (jetzt.dehnungen) {
        erg.dehnungen = jetzt.dehnungen.map((d, k) => {
            const a = vor.dehnungen?.[k] ?? { sigma: (vor.zeilen[k]?.s ?? 0.0) / (jetzt.Ecm ?? 1.0), kriechen: 0.0, schwinden: 0.0 }
            return { zbar: d.zbar, sigma: d.sigma - a.sigma, kriechen: d.kriechen - a.kriechen, schwinden: d.schwinden - a.schwinden }
        })
    }
    if (jetzt.verlauf.length > 1 && vor.verlauf.length > 1) {
        // alle Höhen beider Verläufe, an jeder inneren Höhe knapp darüber und darunter (Sprung am Riss)
        const eps = 1e-6 * (jetzt.zu - jetzt.zo)
        const hoehen: number[] = [jetzt.zo, jetzt.zu]
        for (const p of [...jetzt.verlauf, ...vor.verlauf]) {
            if (p.z > jetzt.zo + 2 * eps && p.z < jetzt.zu - 2 * eps) hoehen.push(p.z - eps, p.z + eps)
        }
        hoehen.sort((a, b) => a - b)
        for (const z of hoehen) erg.verlauf.push({ z, s: verlauf_bei(jetzt.verlauf, z) - verlauf_bei(vor.verlauf, z) })
    }
    return erg
}

// Betonspannung auf der Höhe z aus dem Verlauf, linear zwischen den Punkten
function verlauf_bei(verlauf: { z: number; s: number }[], z: number): number {
    for (let i = 1; i < verlauf.length; i++) {
        const a = verlauf[i - 1], b = verlauf[i]
        if (b.z > a.z && z >= a.z && z <= b.z) return a.s + (b.s - a.s) * (z - a.z) / (b.z - a.z)
    }
    if (z < verlauf[0].z) return verlauf[0].s
    return verlauf[verlauf.length - 1].s
}

// dasselbe für die Hauptspannungen: Zuwachs von σx und τ, daraus σ1, σ2 und die Richtung
export function hauptspannungen_zuwachs(jetzt: THauptspannung[], vor: THauptspannung[]): THauptspannung[] {
    return jetzt.map((p, k) => {
        const sx = p.sx - vor[k].sx
        const tau = p.tau - vor[k].tau
        return { ...p, sx, tau, ...hauptspannung(sx, tau) }
    })
}

//------------------------------------------------------------------------------------------------
// ideeller Schwerpunkt ab Oberkante [cm] aus Beton und Lagen (Netto, Es - Ec)
function ideeller_schwerpunkt(Z: TPolygonZeile[], Ec: number, lagen: { lage: TBewehrungsLage; As: number; Es: number }[]): number {
    let EA = 0, ES = 0;
    for (let i = 0; i + 1 < Z.length; i++) {
        const z1 = Z[i].z, z2 = Z[i + 1].z, dz = z2 - z1;
        if (dz <= 0) continue;
        const b1 = Z[i].b, b2 = Z[i + 1].b;
        const A = (b1 + b2) / 2 * dz;
        const S = dz * (b1 * (2 * z1 + z2) + b2 * (z1 + 2 * z2)) / 6;   // ∫ b z dz, exakt für Trapez
        EA += Ec * A; ES += Ec * S;
    }
    for (const l of lagen) {
        const zs = lage_z(l.lage, Z), k = (l.Es - Ec) * l.As;
        EA += k; ES += k * zs;
    }
    return EA > 0 ? ES / EA : 0;
}

//------------------------------------------------------------------------------------------------
// Lagen aller Zuordnungen, deren Bereich das Intervall [x0, x1] ganz enthält (alle Sätze addiert)
export function lagen_im_bereich(bewehrung: TBewehrungZuordnung[], L: number, x0: number, x1: number, tol: number): TSchichtLage[] {
    const erg: TSchichtLage[] = [];
    for (const z of bewehrung) {
        const satz = bewehrungssaetze.find((b) => b.name === z.satz);
        if (!satz || satz.art === 'spann') continue;
        const [a, e] = zuordnung_bereich(z, L);
        if (a > x0 + tol || e < x1 - tol) continue;
        for (const l of satz.lagen) if (l.As > 0) erg.push({ lage: l, As: l.As, Es: satz.Es > 0 ? satz.Es : ES_DEFAULT, alphaT: satz.alpha_T ?? ALPHA_T_STAHL, satz: satz.name, stahl: satz.stahl_nl ?? null });
    }
    return erg;
}

// Grenzen der Bewehrungsbereiche im Stab (für die Elementteilung)
export function bewehrung_grenzen(bewehrung: TBewehrungZuordnung[], L: number): number[] {
    const p: number[] = [];
    for (const z of bewehrung) {
        if (!bewehrungssaetze.some((b) => b.name === z.satz)) continue;
        const [a, e] = zuordnung_bereich(z, L);
        p.push(a, e);
    }
    return p;
}

//------------------------------------------------------------------------------------------------
// Bezugsachse eines Stabes [cm ab Oberkante] am Stabanfang und -ende: fester offset, sonst ideelle Schwerachse aus
// Beton und durchgehender Bewehrung (Gerade durch die Werte an Anfang und Ende)
export function bezugsachse(q: TSchichtQuerschnitt, bewehrung: TBewehrungZuordnung[], L: number, umgekehrt: boolean): [number, number] {
    const Za = polygon_bei(q, umgekehrt ? 1 : 0), Ze = polygon_bei(q, umgekehrt ? 0 : 1);
    if (q.offset !== null && q.offset !== undefined && isFinite(q.offset)) return [Za[0].z + q.offset, Ze[0].z + q.offset];
    const durch = lagen_im_bereich(bewehrung, L, 0, L, 1e-6 * Math.max(1, L));
    const Ec = q.Ecm;
    return [ideeller_schwerpunkt(Za, Ec, durch), ideeller_schwerpunkt(Ze, Ec, durch)];
}

export function schichtquerschnitt_von(name: string): TSchichtQuerschnitt | undefined {
    return schichtquerschnitte.find((q) => q.name === name);
}

// Schichtenstab = Bernoulli-Stab mit Schichtquerschnitt. Gibt es den Namen auch bei den normalen Querschnitten, hat der
// Schichtquerschnitt Vorrang (alte Dateien)
export function hat_schichtquerschnitt(stabtyp: number, name_querschnitt: string): boolean {
    return ist_bernoullistab(stabtyp) && schichtquerschnitt_von(name_querschnitt) !== undefined;
}

//------------------------------------------------------------------------------------------------
// Integrationspunkte auf [0, 1]: Gauss (n ≥ 1) bzw. Lobatto (n ≥ 2), Gewichte summieren zu 1
function legendre(n: number, x: number): [number, number] {   // P_n(x), P_n'(x)
    let p0 = 1, p1 = x;
    if (n === 0) return [1, 0];
    for (let k = 2; k <= n; k++) { const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k; p0 = p1; p1 = p2; }
    const dp = Math.abs(x) < 1 ? n * (p0 - x * p1) / (1 - x * x) : 0.5 * n * (n + 1) * (x > 0 ? 1 : (n % 2 ? 1 : -1));
    return [p1, dp];
}

export function integrationspunkte(art: number, n: number): { xi: number[]; w: number[] } {
    const xs: number[] = [], ws: number[] = [];
    if (art === 0) {                                     // Gauss
        for (let i = 1; i <= n; i++) {
            let x = Math.cos(Math.PI * (i - 0.25) / (n + 0.5));
            for (let it = 0; it < 100; it++) {
                const [p, dp] = legendre(n, x);
                const dx = p / dp; x -= dx;
                if (Math.abs(dx) < 1e-15) break;
            }
            const [, dp] = legendre(n, x);
            xs.push(x); ws.push(2 / ((1 - x * x) * dp * dp));
        }
    } else {                                             // Lobatto: Enden und Nullstellen von P'_{n-1}
        const m = n - 1;
        xs.push(-1); ws.push(2 / (n * m));
        for (let i = 1; i < m; i++) {
            let x = -Math.cos(Math.PI * i / m);
            for (let it = 0; it < 100; it++) {
                // Nullstelle von P'_m: Newton mit (1-x²)P'' = 2xP' - m(m+1)P
                const [p, dp] = legendre(m, x);
                const d2p = (2 * x * dp - m * (m + 1) * p) / (1 - x * x);
                const dx = dp / d2p; x -= dx;
                if (Math.abs(dx) < 1e-15) break;
            }
            const [p] = legendre(m, x);
            xs.push(x); ws.push(2 / (n * m * p * p));
        }
        xs.push(1); ws.push(2 / (n * m));
    }
    const ord = xs.map((x, i) => [x, ws[i]]).sort((a, b) => a[0] - b[0]);
    return { xi: ord.map((o) => (o[0] + 1) / 2), w: ord.map((o) => o[1] / 2) };
}

//------------------------------------------------------------------------------------------------
// Polynome in ξ als Koeffizienten [c0, c1, ...]
type TPoly = number[];
function p_mal(a: TPoly, b: TPoly): TPoly {
    const r = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j];
    return r;
}
function p_abl(a: TPoly): TPoly { return a.length <= 1 ? [0] : a.slice(1).map((c, i) => c * (i + 1)); }
export function p_wert(a: TPoly, x: number): number { let s = 0; for (let i = a.length - 1; i >= 0; i--) s = s * x + a[i]; return s; }
function p_skal(a: TPoly, f: number): TPoly { return a.map((c) => c * f); }

// Ansatzfunktionen des Schichtenstabes p (1–4): Reihenfolge u1, w1, φ1, u2, w2, φ2, dann p Blasen für u
// (ξ(1-ξ)(2ξ-1)^j), dann p-1 Blasen für w (ξ²(1-ξ)²(2ξ-1)^j). φ = -w' (wie im Timoshenko-Stab von d2beam).
export interface TAnsatz { u: boolean; N: TPoly; d1: TPoly; d2: TPoly }
export function ansatzfunktionen(p: number, L: number): TAnsatz[] {
    const mk = (u: boolean, N: TPoly): TAnsatz => { const d1 = p_abl(N); return { u, N, d1, d2: p_abl(d1) }; };
    const h1: TPoly = [1, 0, -3, 2], h2: TPoly = [0, 1, -2, 1], h3: TPoly = [0, 0, 3, -2], h4: TPoly = [0, 0, -1, 1];
    const f: TAnsatz[] = [
        mk(true, [1, -1]), mk(false, h1), mk(false, p_skal(h2, -L)),
        mk(true, [0, 1]), mk(false, h3), mk(false, p_skal(h4, -L)),
    ];
    const g: TPoly = [-1, 2];                 // 2ξ - 1
    let gj: TPoly = [1];
    for (let j = 0; j < p; j++) { f.push(mk(true, p_mal([0, 1, -1], gj))); gj = p_mal(gj, g); }
    gj = [1];
    const b2 = p_mal([0, 0, 1], [1, -2, 1]);  // ξ²(1-ξ)²
    for (let j = 0; j < p - 1; j++) { f.push(mk(false, p_mal(b2, gj))); gj = p_mal(gj, g); }
    return f;
}

