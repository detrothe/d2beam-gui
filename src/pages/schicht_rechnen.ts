// Schichtenstab, Rechenteil ohne Element-Klasse (Entwurf doku/entwurf/schichtenstab_entwurf.md):
// Querschnitt an einer Stelle als Fasern (Beton mit Simpson je Schicht, Bewehrung als Punktflächen), Bezugsachse,
// Daten eines Teilelements aus der Elementteilung, Integrationspunkte, Polynome der Ansatzfunktionen.
//
// Einheiten im Element: m, kN. Eingabe: Querschnitt in cm, E in MN/m², A_s in cm².

import {
    TBewehrungZuordnung, TBewehrungsLage, TPolygonZeile, TSchichtQuerschnitt, bewehrungssaetze, lage_z, polygon_bei,
    schichtquerschnitte, zuordnung_bereich,
} from './schichtquerschnitt';
import { ALPHA_T_BETON, ALPHA_T_STAHL, ES_DEFAULT } from './schichtquerschnitt';

export { ALPHA_T_BETON };
export const alpha_beton = (q: TSchichtQuerschnitt) => q.alpha_T ?? ALPHA_T_BETON;

// Bewehrungslage eines Teilelements: Lage aus dem Satz, Fläche und E-Modul des Stahls
export interface TSchichtLage { lage: TBewehrungsLage; As: number; Es: number; alphaT?: number; satz?: string }   // As [cm²], Es [MN/m²], α_T [1/K]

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

// Faser: Abstand von der Bezugsachse z [m] (nach unten), Fläche [m²], E [kN/m²]; beton: Betonfaser (sonst Stahl als
// Differenz Es - Ec, der Beton ist an der Stelle abgezogen); Ea = E·α_T für Temperatur (Stahl: Es αs − Ec αc)
export interface TFaser { z: number; A: number; E: number; Ea: number; beton: boolean; zbar: number }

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
// Fasern an der Stelle x: Beton je Schicht mit Simpson (oben, Mitte, unten), exakt für lineares Material bei
// linear veränderlicher Breite; Bewehrung als Punktfläche mit (Es - Ec)
export function fasern(sd: TSchichtElement, x: number): TFaser[] {
    const Z = zeilen_bei(sd, x);
    const zr = zref_bei(sd, x);
    const Ec = sd.q.Ecm * 1000.0, ac = alpha_beton(sd.q);
    const f: TFaser[] = [];
    for (let i = 0; i + 1 < Z.length; i++) {
        const z1 = Z[i].z, z2 = Z[i + 1].z, dz = z2 - z1;
        if (dz <= 1e-12) continue;
        const b1 = Z[i].b, b2 = Z[i + 1].b, zm = (z1 + z2) / 2, bm = (b1 + b2) / 2;
        for (const [zz, bb, g] of [[z1, b1, 1], [zm, bm, 4], [z2, b2, 1]]) {
            const A = (g / 6) * dz * bb / 1e4;       // cm² -> m²
            if (A !== 0) f.push({ z: (zz - zr) / 100, A, E: Ec, Ea: Ec * ac, beton: true, zbar: zz });
        }
    }
    for (const l of sd.lagen) {
        const zs = lage_z(l.lage, Z);
        f.push({ z: (zs - zr) / 100, A: l.As / 1e4, E: l.Es * 1000.0 - Ec, Ea: l.Es * 1000.0 * (l.alphaT ?? ALPHA_T_STAHL) - Ec * ac, beton: false, zbar: zs });
    }
    return f;
}

// Steifigkeit des Querschnitts bezogen auf die Bezugsachse: EA, ES, EI [kN, kNm, kNm²]
export function steifigkeit(f: TFaser[]): { EA: number; ES: number; EI: number } {
    let EA = 0, ES = 0, EI = 0;
    for (const s of f) { const k = s.E * s.A; EA += k; ES += k * s.z; EI += k * s.z * s.z; }
    return { EA, ES, EI };
}

// Bruttofläche Beton [m²] an der Stelle x (für das Eigengewicht)
export function brutto_flaeche(sd: TSchichtElement, x: number): number {
    const Z = zeilen_bei(sd, x);
    let A = 0;
    for (let i = 0; i + 1 < Z.length; i++) A += (Z[i].b + Z[i + 1].b) / 2 * (Z[i + 1].z - Z[i].z);
    return A / 1e4;
}

//------------------------------------------------------------------------------------------------
// Temperatur über die Höhe: To an der Oberkante, Tu an der Unterkante, linear dazwischen. Schnittgrößen der behinderten
// Wärmedehnung N_T = Σ E α T A, M_T = Σ E α T A z [kN, kNm] an der Stelle x
export function temperatur_schnittgroessen(sd: TSchichtElement, x: number, To: number, Tu: number): { NT: number; MT: number } {
    const Z = zeilen_bei(sd, x);
    const zo = Z[0].z, zu = Z[Z.length - 1].z;
    let NT = 0, MT = 0;
    for (const fa of fasern(sd, x)) {
        const T = To + (Tu - To) * (fa.zbar - zo) / (zu - zo);
        NT += fa.Ea * fa.A * T; MT += fa.Ea * fa.A * T * fa.z;
    }
    return { NT, MT };
}

//------------------------------------------------------------------------------------------------
// Spannungen im Querschnitt an der Stelle x des Eingabestabes aus N [kN] (in der Bezugsachse), M [kNm] und der
// Temperatur To/Tu [K] des Lastfalls bzw. der Kombination: Gesamtdehnung [ε0, κ] = D⁻¹ [N + N_T, M + M_T],
// σ = E (ε0 + z κ − α_T T(z)). Mit verschiedenem α_T von Beton und Stahl erzeugt auch eine lineare Temperatur
// Eigenspannungen zwischen Beton und Stahl. z [m] ab Bezugsachse nach unten, σ [N/mm²]: Beton an Ober- und Unterkante
// (dazwischen linear), Stahl je Lage.
export interface TSchichtSpannungen {
    zo: number; zu: number;          // Ober- und Unterkante (zo < 0 < zu, wenn die Achse im Querschnitt liegt)
    so: number; su: number;          // Beton oben und unten
    eps0: number; kappa: number;     // Gesamtdehnung in der Bezugsachse, Krümmung [1/m]
    stahl: { z: number; zbar: number; s: number; As: number; satz: string }[];   // As [cm²], z̄ [cm] ab Oberkante
    zeilen: { z: number; zbar: number; b: number; s: number }[];   // Polygonzeilen: z [m], z̄ [cm], b [m], σ Beton
}

export function schichtspannungen(sd: TSchichtElement, x: number, N: number, M: number, To = 0, Tu = 0): TSchichtSpannungen {
    const D = steifigkeit(fasern(sd, x));
    const t = (To !== 0 || Tu !== 0) ? temperatur_schnittgroessen(sd, x, To, Tu) : { NT: 0, MT: 0 };
    const Nt = N + t.NT, Mt = M + t.MT;
    const det = D.EA * D.EI - D.ES * D.ES;
    const eps0 = det !== 0 ? (D.EI * Nt - D.ES * Mt) / det : 0;
    const kappa = det !== 0 ? (D.EA * Mt - D.ES * Nt) / det : 0;
    const Z = zeilen_bei(sd, x), zr = zref_bei(sd, x);
    const T = (zbar: number) => To + (Tu - To) * (zbar - Z[0].z) / (Z[Z.length - 1].z - Z[0].z);
    const Ec = sd.q.Ecm, ac = alpha_beton(sd.q);                 // MN/m² = N/mm²
    const zo = (Z[0].z - zr) / 100, zu = (Z[Z.length - 1].z - zr) / 100;
    const stahl = sd.lagen.map((l) => {
        const zbar = lage_z(l.lage, Z), z = (zbar - zr) / 100;
        return { z, zbar, s: l.Es * (eps0 + z * kappa - (l.alphaT ?? ALPHA_T_STAHL) * T(zbar)), As: l.As, satz: l.satz ?? '' };
    });
    return {
        zo, zu, so: Ec * (eps0 + zo * kappa - ac * To), su: Ec * (eps0 + zu * kappa - ac * Tu), eps0, kappa, stahl,
        zeilen: Z.map((r) => {
            const z = (r.z - zr) / 100;
            return { z, zbar: r.z, b: r.b / 100, s: Ec * (eps0 + z * kappa - ac * T(r.z)) };
        }),
    };
}

//------------------------------------------------------------------------------------------------
// Hauptspannungen im Beton als Nachlauf (Entwurf, Ausblick Schub S1). Die Schubspannung folgt aus dem Gleichgewicht
// des Querschnittsteils oberhalb der Höhe z (z ab Bezugsachse, fest im Stab) an einem Stabstück dx:
//     τ(z) b(z) = −dF/dx,   F(x, z) = ∫_oben^z σx b dz' + Σ_Lagen oberhalb As (σs − σc)
// Ungerissen und bei konstantem Querschnitt ist das V S/(I b); bei der Voute ist der schräge Rand lastfrei und
// steckt mit in dF/dx. Ebener Spannungszustand mit σz = 0: σ1,2 = σx/2 ± √((σx/2)² + τ²), Richtung von σ1 gegen
// die Stabachse θ1 = ½ atan2(2τ, σx) (z nach unten). Risse stehen senkrecht zu σ1.

//------------------------------------------------------------------------------------------------
// Materialschnittstelle der Schichten. Heute linear; in Stufe 4 kommen hier die Kennlinien hinein (Beton mit Riss und
// Tension Stiffening, Betonstahl), ohne dass Querschnittsiteration, Schubfluss und Hauptspannungen sich ändern.
// eps: mechanische Dehnung (Gesamtdehnung minus Wärmedehnung) [-], s: Spannung [N/mm²], Et: Tangente [N/mm²]
export interface TSchichtMaterial {
    beton(eps: number, zbar: number): { s: number; Et: number };
    stahl(eps: number, lage: TSchichtLage): { s: number; Et: number };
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
    Z: TPolygonZeile[]; zr: number;
    zo: number; zu: number;            // Ober- und Unterkante [m ab Bezugsachse]
}

function zustand_geometrie(sd: TSchichtElement, x: number, To: number, Tu: number): TQuerschnittZustand {
    const Z = zeilen_bei(sd, x), zr = zref_bei(sd, x)
    return { sd, x, eps0: 0, kappa: 0, To, Tu, Z, zr, zo: (Z[0].z - zr) / 100, zu: (Z[Z.length - 1].z - zr) / 100 }
}

// Temperatur [K] auf der Höhe z [m ab Bezugsachse], linear zwischen Ober- und Unterkante
function temp_bei(q: TQuerschnittZustand, z: number): number {
    return q.zu > q.zo ? q.To + (q.Tu - q.To) * (z - q.zo) / (q.zu - q.zo) : q.To
}

// mechanische Dehnung des Betons bzw. einer Lage auf der Höhe z
const eps_beton = (q: TQuerschnittZustand, z: number) => q.eps0 + z * q.kappa - alpha_beton(q.sd.q) * temp_bei(q, z)
const eps_stahl = (q: TQuerschnittZustand, z: number, l: TSchichtLage) => q.eps0 + z * q.kappa - (l.alphaT ?? ALPHA_T_STAHL) * temp_bei(q, z)

// Betonschichten zwischen den Polygonzeilen, jede in Teilschichten von höchstens dz_max geteilt (für nichtlineares
// Material; linear ist schon eine Teilschicht exakt): z1, z2 [m ab Bezugsachse], b1, b2 [m]
export function betonschichten(q: TQuerschnittZustand): { z1: number; z2: number; b1: number; b2: number }[] {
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

// Lage einer Bewehrung [m ab Bezugsachse]
const lage_z_m = (q: TQuerschnittZustand, l: TSchichtLage) => (lage_z(l.lage, q.Z) - q.zr) / 100

// Integration über den Querschnitt bis zur Höhe z_bis [m] (Infinity = ganzer Querschnitt): Beton mit Simpson je
// (abgeschnittener) Teilschicht, Stahl als Punktfläche mit σs − σc (der Beton ist dort mitgezählt).
// Ergebnis: Kraft [MN], Moment um die Bezugsachse [MNm] und Tangente [MN, MNm, MNm²] (EA, ES, EI)
function integriere(q: TQuerschnittZustand, mat: TSchichtMaterial, z_bis = Infinity) {
    let N = 0, M = 0, EA = 0, ES = 0, EI = 0
    const add = (z: number, A: number, s: number, Et: number) => {
        N += s * A; M += s * A * z; EA += Et * A; ES += Et * A * z; EI += Et * A * z * z
    }
    for (const t of betonschichten(q)) {
        const z2 = Math.min(t.z2, z_bis)
        if (z2 <= t.z1) continue
        const b = (z: number) => t.b1 + (t.b2 - t.b1) * (z - t.z1) / (t.z2 - t.z1)
        const zm = (t.z1 + z2) / 2, dz = z2 - t.z1
        for (const [z, g] of [[t.z1, 1], [zm, 4], [z2, 1]]) {
            const r = mat.beton(eps_beton(q, z), q.zr + z * 100)
            add(z, g / 6 * dz * b(z), r.s, r.Et)
        }
    }
    for (const l of q.sd.lagen) {
        const z = lage_z_m(q, l)
        if (!(z < z_bis)) continue
        const rs = mat.stahl(eps_stahl(q, z, l), l), rc = mat.beton(eps_beton(q, z), q.zr + z * 100)
        add(z, l.As / 1e4, rs.s - rc.s, rs.Et - rc.Et)
    }
    return { N, M, EA, ES, EI }
}

// Querschnittsiteration: ε0, κ so, dass die Spannungen die Schnittgrößen N [kN], M [kNm] (um die Bezugsachse)
// ergeben (Newton mit der Tangente; linear nach einem Schritt fertig)
export function querschnitt_loesen(sd: TSchichtElement, x: number, N: number, M: number, To = 0, Tu = 0,
    mat: TSchichtMaterial = material_linear(sd)): TQuerschnittZustand {
    const q = zustand_geometrie(sd, x, To, Tu)
    const Nz = N / 1000, Mz = M / 1000                              // MN, MNm
    let D0: { EA: number; ES: number; EI: number } | null = null      // Anfangssteifigkeit (linear), Rückfall
    for (let it = 0; it < 100; it++) {
        const r = integriere(q, mat)
        const rN = Nz - r.N, rM = Mz - r.M
        let t = r, det = r.EA * r.EI - r.ES * r.ES
        // Tangente singulär oder sehr weich (z. B. gerissener Beton bei ε = 0): Schritt mit der Anfangssteifigkeit
        if (!(det > 1e-8 * Math.max(r.EA * r.EI, 1e-300))) {
            D0 ??= integriere(zustand_geometrie(sd, x, 0, 0), material_linear(sd))
            t = { ...r, EA: D0.EA, ES: D0.ES, EI: D0.EI }; det = t.EA * t.EI - t.ES * t.ES
            if (!(det > 0)) break
        }
        const d0 = (t.EI * rN - t.ES * rM) / det, dk = (t.EA * rM - t.ES * rN) / det
        q.eps0 += d0; q.kappa += dk
        if (Math.abs(d0) + Math.abs(dk) * Math.max(q.zu - q.zo, 1e-3) < 1e-14) break
    }
    return q
}

// Betonspannung [N/mm²] auf der Höhe z [m ab Bezugsachse]
export function beton_spannung(q: TQuerschnittZustand, z: number, mat: TSchichtMaterial): number {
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

// Kraft [MN] im Querschnittsteil oberhalb der Höhe z [m]: Beton über die Fasern mit σ aus dem Materialgesetz,
// Bewehrung oberhalb mit σs − σc
export function kraft_oberhalb(q: TQuerschnittZustand, z: number, mat: TSchichtMaterial): number {
    return integriere(q, mat, z).N
}

export interface THauptspannung {
    z: number; zbar: number;          // Höhe ab Bezugsachse [m], ab Oberkante [cm]
    sx: number; tau: number;          // σx, τxz [N/mm²]
    s1: number; s2: number;           // Hauptspannungen [N/mm²], σ1 ≥ σ2
    theta: number;                    // Richtung von σ1 gegen die Stabachse [rad], z nach unten
}

export function hauptspannung(sx: number, tau: number): { s1: number; s2: number; theta: number } {
    const m = sx / 2, r = Math.hypot(m, tau)
    return { s1: m + r, s2: m - r, theta: 0.5 * Math.atan2(2 * tau, sx) }
}

// Hauptspannungen an der Stelle x [m] des Eingabestabes auf den Höhen zs [m ab Bezugsachse]; N, M, dN = dN/dx,
// V = dM/dx an der Stelle, Temperatur To/Tu. Die Querschnitte bei x − δ, x, x + δ werden für die linear fortgesetzten
// Schnittgrößen iterativ gelöst (gerissen: Risstiefe und Nulllinie an jeder der drei Stellen aus dem Materialgesetz),
// dF/dx als Differenzenquotient. Die Dehnungen kommen damit aus dem Gleichgewicht, nicht aus dem
// Verschiebungsansatz des Elements.
export function hauptspannungen(sd: TSchichtElement, x: number, N: number, M: number, dN: number, V: number,
    zs: number[], To = 0, Tu = 0, mat: TSchichtMaterial = material_linear(sd)): THauptspannung[] {
    const d = 1e-4 * Math.max(sd.L, 1)
    let xa = x - d, xb = x + d
    if (xa < 0) { xa = x; xb = x + 2 * d } else if (xb > sd.L) { xa = x - 2 * d; xb = x }
    const q = querschnitt_loesen(sd, x, N, M, To, Tu, mat)
    const qa = querschnitt_loesen(sd, xa, N + (xa - x) * dN, M + (xa - x) * V, To, Tu, mat)
    const qb = querschnitt_loesen(sd, xb, N + (xb - x) * dN, M + (xb - x) * V, To, Tu, mat)
    return zs.map((z) => {
        const b = breite_bei(q, z)
        const dF = (kraft_oberhalb(qb, z, mat) - kraft_oberhalb(qa, z, mat)) / (xb - xa)
        const tau = b > 0 ? -dF / b : 0
        const sx = beton_spannung(q, z, mat)
        return { z, zbar: q.zr + z * 100, sx, tau, ...hauptspannung(sx, tau) }
    })
}

//------------------------------------------------------------------------------------------------
// ideeller Schwerpunkt ab Oberkante [cm] aus Beton und Lagen (Netto, Es - Ec)
export function ideeller_schwerpunkt(Z: TPolygonZeile[], Ec: number, lagen: { lage: TBewehrungsLage; As: number; Es: number }[]): number {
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
        if (!satz) continue;
        const [a, e] = zuordnung_bereich(z, L);
        if (a > x0 + tol || e < x1 - tol) continue;
        for (const l of satz.lagen) if (l.As > 0) erg.push({ lage: l, As: l.As, Es: satz.Es > 0 ? satz.Es : ES_DEFAULT, alphaT: satz.alpha_T ?? ALPHA_T_STAHL, satz: satz.name });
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
export type TPoly = number[];
export function p_mal(a: TPoly, b: TPoly): TPoly {
    const r = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j];
    return r;
}
export function p_abl(a: TPoly): TPoly { return a.length <= 1 ? [0] : a.slice(1).map((c, i) => c * (i + 1)); }
export function p_wert(a: TPoly, x: number): number { let s = 0; for (let i = a.length - 1; i >= 0; i--) s = s * x + a[i]; return s; }
export function p_skal(a: TPoly, f: number): TPoly { return a.map((c) => c * f); }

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

//------------------------------------------------------------------------------------------------
// Lösung eines kleinen Gleichungssystems / Inverse (Gauss-Jordan mit Pivotsuche)
export function inverse(A: number[][]): number[][] | null {
    const n = A.length;
    const M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
        let piv = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
        if (Math.abs(M[piv][c]) < 1e-300) return null;
        [M[c], M[piv]] = [M[piv], M[c]];
        const d = M[c][c];
        for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
        for (let r = 0; r < n; r++) {
            if (r === c) continue;
            const f = M[r][c];
            if (f !== 0) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j];
        }
    }
    return M.map((r) => r.slice(n));
}
