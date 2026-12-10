// Schichtenquerschnitt (Entwurf doku/entwurf/schichtenstab_entwurf.md, Abschnitt „Schichtenquerschnitt“)
//
// Symmetrisches Polygon aus Zeilen (b_i, z̄_i) von oben nach unten [cm], z̄ ab Oberkante. Zwischen zwei Zeilen ändert
// sich die Breite linear; ein Sprung sind zwei Zeilen mit gleichem z̄. Bewehrungslagen als Punktflächen A_s in z̄_s,
// dort wird der Beton abgezogen (Nettoquerschnitt, wie in s3d).

import type { TBetonKlasse, TStahlSorte } from './normen';

export interface TPolygonZeile { b: number; z: number }            // [cm]
export interface TLage { As: number; z: number; Es?: number }      // [cm²], [cm], [MN/m²]

export interface TSchichtQuerschnitt {
    name: string;
    zeilen: TPolygonZeile[];
    Ecm: number;            // [MN/m²]
    wichte: number;         // [kN/m³]
    klasse: string;         // Festigkeitsklasse (Eingabehilfe), '' = frei
    norm?: string;          // Norm, aus der die Klasse stammt (normen.ts)
    beton_nl?: TBetonKlasse | null;   // Werte der Klasse für die nichtlineare Rechnung (kopiert), null = frei
    offset: number | null;  // Bezugsachse ab Oberkante [cm], null = ideelle Schwerachse
    dz_max: number;         // größte Schichtdicke [cm] für die Integration über die Höhe
}

export const ES_DEFAULT = 200000.0;   // MN/m², Betonstahl

//------------------------------------------------------------------------------------------------
export function polygon_pruefen(zeilen: TPolygonZeile[]): string {
    //------------------------------------------------------------------------------------------------
    // '' = in Ordnung, sonst Fehlertext (deutsch, Übersetzung beim Anzeigen)
    if (zeilen.length < 2) return 'mindestens 2 Zeilen';
    for (let i = 0; i < zeilen.length; i++) {
        if (!(zeilen[i].b >= 0)) return `Zeile ${i + 1}: Breite < 0`;
        if (i > 0 && zeilen[i].z < zeilen[i - 1].z) return `Zeile ${i + 1}: z̄ kleiner als darüber`;
    }
    if (zeilen[zeilen.length - 1].z <= zeilen[0].z) return 'Höhe 0';
    return '';
}

//------------------------------------------------------------------------------------------------
export function brutto_werte(zeilen: TPolygonZeile[]): { A: number; S: number; zs: number; I: number; h: number } {
    //------------------------------------------------------------------------------------------------
    // exakt für trapezförmige Streifen: A [cm²], S = ∫ z̄ dA [cm³], zs [cm] ab Oberkante, I [cm⁴] um den Schwerpunkt
    let A = 0, S = 0, I0 = 0;
    for (let i = 1; i < zeilen.length; i++) {
        const z1 = zeilen[i - 1].z, z2 = zeilen[i].z, b1 = zeilen[i - 1].b, b2 = zeilen[i].b;
        const d = z2 - z1;
        if (d <= 0) continue;
        // b(z) = b1 + (b2 − b1) t, z = z1 + d t, t ∈ [0, 1]; Momente von 0., 1., 2. Grad exakt
        A += d * (b1 + b2) / 2;
        S += d * (b1 * (z1 / 2 + d / 6) + b2 * (z1 / 2 + d / 3));
        I0 += d * (b1 * (z1 * z1 / 2 + z1 * d / 3 + d * d / 12) + b2 * (z1 * z1 / 2 + 2 * z1 * d / 3 + d * d / 4));
    }
    const zs = A > 0 ? S / A : 0;
    const h = zeilen.length ? zeilen[zeilen.length - 1].z - zeilen[0].z : 0;
    return { A, S, zs, I: I0 - A * zs * zs, h };
}

//------------------------------------------------------------------------------------------------
export function ideelle_werte(zeilen: TPolygonZeile[], Ec: number, lagen: TLage[]) {
    //------------------------------------------------------------------------------------------------
    // ideelle Werte bezogen auf Beton, Nettoquerschnitt: je Lage (E_s − E_c) A_s
    // EA [MN], ES [MN·cm] ab Oberkante, zs_i [cm], EI [MN·cm²] um zs_i
    const br = brutto_werte(zeilen);
    let EA = Ec * br.A / 1e4, ES = Ec * br.S / 1e4, EI0 = Ec * (br.I + br.A * br.zs * br.zs) / 1e4;
    for (const l of lagen) {
        const dE = (l.Es ?? ES_DEFAULT) - Ec;
        EA += dE * l.As / 1e4;
        ES += dE * l.As * l.z / 1e4;
        EI0 += dE * l.As * l.z * l.z / 1e4;
    }
    const zs = EA > 0 ? ES / EA : 0;
    return { EA, zs, EI: EI0 - EA * zs * zs };
}

//------------------------------------------------------------------------------------------------
// Liste der Schichtenquerschnitte (Datei: schichtquerschnitte, ab Version 9)
export const schichtquerschnitte: TSchichtQuerschnitt[] = [];

export function schichtquerschnitte_aus_datei(daten: any) {
    schichtquerschnitte.length = 0;
    if (Array.isArray(daten)) for (const q of daten) if (q && Array.isArray(q.zeilen)) schichtquerschnitte.push(q);
}

//------------------------------------------------------------------------------------------------
// Generator für typische Querschnitte: Rechteck bzw. Plattenbalken (T), Breite des Rechtecks bzw. Stegs von oben nach
// unten linear veränderlich, jeder Abschnitt in n gleich dicke Schichten geteilt
export interface TVorlage {
    art: 'rechteck' | 't';
    b_o: number; b_u: number; h: number; n: number;      // Rechteck bzw. Steg: Breite oben/unten, Gesamthöhe, Teilungen
    bf: number; hf: number; nf: number;                  // nur T: Plattenbreite, Plattendicke, Teilungen der Platte
}

export const VORLAGE_STANDARD: TVorlage = { art: 'rechteck', b_o: 30, b_u: 30, h: 60, n: 6, bf: 150, hf: 20, nf: 2 };

export function vorlage_pruefen(v: TVorlage): string {
    if (!(v.h > 0) || !(v.b_o >= 0) || !(v.b_u >= 0) || !(v.n >= 1)) return 'h > 0, b ≥ 0, n ≥ 1';
    if (v.art === 't' && (!(v.hf > 0) || !(v.hf < v.h) || !(v.bf > 0) || !(v.nf >= 1))) return '0 < h_f < h, b_f > 0, n_f ≥ 1';
    return '';
}

export function vorlage_zeilen(v: TVorlage): TPolygonZeile[] {
    const z: TPolygonZeile[] = [];
    const r = (x: number) => Math.round(x * 1e6) / 1e6;
    let z0 = 0;
    if (v.art === 't') {
        const nf = Math.round(v.nf);
        for (let k = 0; k <= nf; k++) z.push({ b: v.bf, z: r(v.hf * k / nf) });
        z0 = v.hf;
    }
    const n = Math.round(v.n);
    for (let k = 0; k <= n; k++) z.push({ b: r(v.b_o + (v.b_u - v.b_o) * k / n), z: r(z0 + (v.h - z0) * k / n) });
    return z;
}

//------------------------------------------------------------------------------------------------
// Bewehrungssätze (Entwurf, Abschnitt „Bewehrungssätze“): Name, Stahlwerte, Lagen; kennt keinen Querschnitt
// Datei: bewehrungssaetze, ab Version 9
export interface TBewehrungsLage {
    n: number | null;       // Anzahl Stäbe (Eingabehilfe), null = A_s direkt
    d: number | null;       // Ø [mm], für Eingabehilfe, Verbund und Verankerung
    As: number;             // [cm²]
    z: number;              // z̄ ab Oberkante [cm]
}

export interface TBewehrungssatz {
    name: string;
    sorte: string;          // Bezeichnung nach der gewählten Norm, '' = frei
    norm?: string;          // Norm, aus der die Sorte stammt (normen.ts)
    Es: number;             // [MN/m²]
    stahl_nl?: TStahlSorte | null;    // Werte der Sorte für die nichtlineare Rechnung (kopiert), null = frei
    lagen: TBewehrungsLage[];
}

export const bewehrungssaetze: TBewehrungssatz[] = [];

export function bewehrungssaetze_aus_datei(daten: any) {
    bewehrungssaetze.length = 0;
    if (Array.isArray(daten)) for (const b of daten) if (b && Array.isArray(b.lagen)) bewehrungssaetze.push(b);
}

export function as_aus_n_d(n: number, d: number) { return n * Math.PI * d * d / 400; }   // cm², d in mm

export function bewehrungssatz_pruefen(b: TBewehrungssatz): string {
    if (b.lagen.length === 0) return 'mindestens eine Lage';
    for (let i = 0; i < b.lagen.length; i++) {
        const l = b.lagen[i];
        if (!(l.As > 0)) return `Lage ${i + 1}: A_s > 0`;
        if (!(l.z >= 0)) return `Lage ${i + 1}: z̄ ≥ 0`;
    }
    if (!(b.Es > 0)) return 'E_s > 0';
    return '';
}

//------------------------------------------------------------------------------------------------
// Namen aller Querschnitte müssen eindeutig sein (Stäbe speichern nur den Namen)
export function schicht_name_frei(name: string, ausser: string | null, andere_namen: string[]) {
    if (name.trim() === '') return false;
    if (andere_namen.includes(name)) return false;
    return !schichtquerschnitte.some((q) => q.name === name && q.name !== ausser);
}

// Voreinstellung Querschnitt für neue Schichtenstäbe (Auswahl in der Querschnitts-Box im Tab System)
export let default_schichtquerschnitt = '';
export function set_default_schichtquerschnitt(name: string) { default_schichtquerschnitt = name; }
