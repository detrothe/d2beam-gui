// Schichtenquerschnitt (Entwurf doku/entwurf/schichtenstab_entwurf.md, Abschnitt „Schichtenquerschnitt“)
//
// Symmetrisches Polygon aus Zeilen (b_i, z̄_i) von oben nach unten [cm], z̄ ab Oberkante. Zwischen zwei Zeilen ändert
// sich die Breite linear; ein Sprung sind zwei Zeilen mit gleichem z̄. Bewehrungslagen als Punktflächen A_s in z̄_s,
// dort wird der Beton abgezogen (Nettoquerschnitt, wie in s3d).

export interface TPolygonZeile { b: number; z: number }            // [cm]
export interface TLage { As: number; z: number; Es?: number }      // [cm²], [cm], [MN/m²]

export interface TSchichtQuerschnitt {
    name: string;
    zeilen: TPolygonZeile[];
    Ecm: number;            // [MN/m²]
    wichte: number;         // [kN/m³]
    klasse: string;         // Festigkeitsklasse (Eingabehilfe), '' = frei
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
