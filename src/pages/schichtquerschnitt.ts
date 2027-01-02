// Schichtenquerschnitt (Entwurf doku/entwurf/schichtenstab_entwurf.md, Abschnitt „Schichtenquerschnitt“)
//
// Symmetrisches Polygon aus Zeilen (b_i, z̄_i) von oben nach unten [cm], z̄ ab Oberkante. Zwischen zwei Zeilen ändert
// sich die Breite linear; ein Sprung sind zwei Zeilen mit gleichem z̄. Bewehrungslagen als Punktflächen A_s in z̄_s,
// dort wird der Beton abgezogen (Nettoquerschnitt, wie in s3d).

import type { TRelaxation } from './spannstahl_relaxation';
import type { TBetonKlasse, TStahlSorte } from './normen';
import { beton_aktiv, beton_aus_datei, TBeton } from './kriechen_ec2';
import { msg } from '@lit/localize';

export interface TPolygonZeile { b: number; z: number }            // [cm]
export interface TLage { As: number; z: number; Es?: number }      // [cm²], [cm], [MN/m²]

export interface TSchichtQuerschnitt {
    name: string;
    zeilen: TPolygonZeile[];            // am Stabanfang (bzw. überall, wenn nicht veränderlich)
    veraenderlich?: boolean;            // über die Stablänge linear veränderlich (Voute)
    zeilen_e?: TPolygonZeile[];         // am Stabende, gleiche Zeilenzahl; jede Zeile wird linear interpoliert
    Ecm: number;            // [MN/m²]
    wichte: number;         // [kN/m³]
    klasse: string;         // Festigkeitsklasse (Eingabehilfe), '' = frei (linear, ohne Zug), EIGENE_WERTE = beton_nl frei eingegeben
    norm?: string;          // Norm, aus der die Klasse stammt (normen.ts)
    beton_nl?: TBetonKlasse | null;   // Werte der Klasse für die nichtlineare Rechnung (kopiert), null = frei
    offset: number | null;  // Bezugsachse ab Oberkante [cm], null = ideelle Schwerachse
    dz_max: number;         // größte Schichtdicke [cm] für die Integration über die Höhe
    alpha_T?: number;       // Wärmedehnzahl Beton [1/K], fehlt = ALPHA_T_BETON
    lambda_sr?: number;     // Zuggurtmodell: Rissabstand s_r = λ s_r0 (0,5 … 1), fehlt = 2/3
    eps_e?: number;         // Ende des abfallenden Astes auf Zug [‰], nur ohne Ø in allen Lagen; fehlt = EPS_E_AST (1 ‰)
    beton?: TBeton | null;  // Kriechen und Schwinden nach EC 2, fehlt = ohne; fck gilt nur ohne Festigkeitsklasse
}

export const EIGENE_WERTE = '*';     // klasse bzw. sorte mit frei eingegebenen Werten für die nichtlineare Rechnung
export const ES_DEFAULT = 200000.0;   // MN/m², Betonstahl
export const ALPHA_T_BETON = 1.0e-5;   // Wärmedehnzahl Beton [1/K] (EC 2, 3.1.3)
export const ALPHA_T_STAHL = 1.2e-5;   // Wärmedehnzahl Betonstahl [1/K] (wie Baustahl, EC 3)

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
export function schicht_pruefen(q: TSchichtQuerschnitt): string {
    //------------------------------------------------------------------------------------------------
    const f = polygon_pruefen(q.zeilen);
    if (f !== '' || !q.veraenderlich) return f;
    const e = q.zeilen_e ?? [];
    if (e.length !== q.zeilen.length) return 'Anfang und Ende: gleiche Zeilenzahl';
    const fe = polygon_pruefen(e);
    return fe === '' ? '' : 'Ende: ' + fe;
}

//------------------------------------------------------------------------------------------------
export function polygon_bei(q: TSchichtQuerschnitt, xi: number): TPolygonZeile[] {
    //------------------------------------------------------------------------------------------------
    // Polygon an der Stelle xi = x / L (0 … 1, Stabrichtung bzw. umgekehrt vom Aufrufer)
    if (!q.veraenderlich || !q.zeilen_e) return q.zeilen;
    return q.zeilen.map((a, i) => {
        const e = q.zeilen_e![i];
        return { b: a.b + (e.b - a.b) * xi, z: a.z + (e.z - a.z) * xi };
    });
}

//------------------------------------------------------------------------------------------------
export function schicht_fck(q: TSchichtQuerschnitt): number | null {
    //------------------------------------------------------------------------------------------------
    // f_ck [N/mm²] der Festigkeitsklasse, null bei „frei“ und „eigene Werte“ (dann eigene Eingabe)
    if (q.klasse === '' || q.klasse === EIGENE_WERTE || !q.beton_nl) return null;
    return q.beton_nl.fck;
}

//------------------------------------------------------------------------------------------------
export function schicht_beton(q: TSchichtQuerschnitt): TBeton | null {
    //------------------------------------------------------------------------------------------------
    // Werte für Kriechen und Schwinden mit f_ck aus der Festigkeitsklasse, null = weder Kriechen noch Schwinden.
    // Das nichtlineare Kriechen (Gl. (3.7)) gibt es beim Schichtenstab noch nicht
    if (!beton_aktiv(q.beton)) return null;
    const b = Object.assign(new TBeton(), q.beton);
    b.fck = schicht_fck(q) ?? b.fck;
    b.nichtlinear = false;
    return b;
}

//------------------------------------------------------------------------------------------------
export function lage_z(l: TBewehrungsLage, zeilen: TPolygonZeile[]): number {
    // z̄ der Lage ab Oberkante im Polygon an der Stelle x
    if (l.bezug !== 'u' || zeilen.length === 0) return l.z;
    return zeilen[zeilen.length - 1].z - l.z;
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
export function schubfaktor_polygon(zeilen: TPolygonZeile[]): number {
    //------------------------------------------------------------------------------------------------
    // κ_s = A_s / A aus der Formänderungsarbeit der Schubspannungen τ = V S / (I b), gleichmäßig über die Breite:
    //   1 / κ_s = A / I² · ∫ S² / b dz (Rechteck: 5/6); 0 = nicht berechenbar (Breite null im Inneren)
    const w = brutto_werte(zeilen);
    if (!(w.A > 0 && w.I > 0)) return 0;
    const n = 200;
    let S = 0, summe = 0;
    for (let i = 1; i < zeilen.length; i++) {
        const z1 = zeilen[i - 1].z, b1 = zeilen[i - 1].b, b2 = zeilen[i].b;
        const dz = (zeilen[i].z - z1) / n;
        if (!(dz > 0)) continue;
        for (let k = 0; k < n; k++) {
            // S in der Mitte des Streifens, dann bis zu seinem Ende (Breite linear)
            const ba = b1 + (b2 - b1) * k / n, be = b1 + (b2 - b1) * (k + 1) / n, bm = (ba + be) / 2;
            const za = z1 + k * dz - w.zs;                      // Abstand des Streifenanfangs vom Schwerpunkt
            const h = dz / 2;
            const S_mitte = S + h * (ba * (za / 2 + h / 6) + bm * (za / 2 + h / 3));
            if (bm > 0) summe += S_mitte * S_mitte / bm * dz;
            else if (Math.abs(S_mitte) > 1e-9 * w.I / w.h) return 0;
            S += dz * (ba * (za / 2 + dz / 6) + be * (za / 2 + dz / 3));
        }
    }
    return summe > 0 ? w.I * w.I / (w.A * summe) : 0;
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
    if (Array.isArray(daten)) for (const q of daten) if (q && Array.isArray(q.zeilen)) {
        if (q.beton) q.beton = beton_aus_datei(q.beton);
        schichtquerschnitte.push(q);
    }
}

//------------------------------------------------------------------------------------------------
// Generator für typische Querschnitte: Rechteck bzw. Plattenbalken (T), Breite des Rechtecks bzw. Stegs von oben nach
// unten linear veränderlich, jeder Abschnitt in n gleich dicke Schichten geteilt
export interface TVorlage {
    art: 'rechteck' | 't';
    b_o: number; b_u: number; h: number; n: number;      // Rechteck bzw. Steg: Breite oben/unten, Gesamthöhe, Teilungen
    bf: number; hf: number; nf: number;                  // nur T: Plattenbreite, Plattendicke, Teilungen der Platte
    // Stabende bei veränderlichem Querschnitt (Voute); Plattendicke und Teilungen wie am Anfang
    b_o_e: number; b_u_e: number; h_e: number; bf_e: number;
}

export function vorlage_ende(v: TVorlage): TVorlage {
    return { ...v, b_o: v.b_o_e, b_u: v.b_u_e, h: v.h_e, bf: v.bf_e };
}

export const VORLAGE_STANDARD: TVorlage = { art: 'rechteck', b_o: 30, b_u: 30, h: 60, n: 6, bf: 150, hf: 20, nf: 2, b_o_e: 30, b_u_e: 30, h_e: 90, bf_e: 150 };

export function vorlage_pruefen(v: TVorlage): string {
    if (!(v.h > 0) || !(v.b_o >= 0) || !(v.b_u >= 0) || !(v.n >= 1)) return 'h > 0, b ≥ 0, n ≥ 1';
    if (v.art === 't' && (!(v.hf > 0) || !(v.hf < v.h) || !(v.bf > 0) || !(v.nf >= 1))) return '0 < h_f < h, b_f > 0, n_f ≥ 1';
    return '';
}

export function vorlage_zeilen(v: TVorlage): TPolygonZeile[] {
    const z: TPolygonZeile[] = [];
    const r = (x: number) => Math.round(x * 1e3) / 1e3;   // 3 Nachkommastellen (0,01 mm), lesbar in der Tabelle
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
    z: number;              // Abstand [cm] von der Oberkante bzw. (bezug 'u') von der Unterkante an der Stelle x
    bezug?: 'o' | 'u';      // fehlt = 'o'
}

export interface TBewehrungssatz {
    name: string;
    art?: 'spann';          // fehlt = Betonstahl; 'spann' = Spannstahl (Lage nur über ein Spannglied, Höhe aus dem Spannglied)
    sorte: string;          // Bezeichnung nach der gewählten Norm, '' = frei
    norm?: string;          // Norm, aus der die Sorte stammt (normen.ts)
    Es: number;             // [MN/m²]
    stahl_nl?: TStahlSorte | null;    // Werte der Sorte für die nichtlineare Rechnung (kopiert), null = frei
    alpha_T?: number;       // Wärmedehnzahl [1/K], fehlt = ALPHA_T_STAHL
    relaxation?: TRelaxation;         // Spannstahl: Relaxation nach EN 1992-1-1, 3.3.2, fehlt = keine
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
        if (!(l.z >= 0) && b.art !== 'spann') return `Lage ${i + 1}: z̄ ≥ 0`;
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

// Voreinstellung Querschnitt für neue Bernoulli-Stäbe (Auswahl in der Querschnitts-Box im Tab System), seit V3.19.0 auch ein
// normaler Querschnitt
export let default_schichtquerschnitt = '';
export function set_default_schichtquerschnitt(name: string) { default_schichtquerschnitt = name; }

//------------------------------------------------------------------------------------------------
// Bewehrung auf einen Stab legen: Bereich wie eine Teilstreckenlast, ab Beginn des elastischen Stabteils
// xa, xe [m] ab Stabanfang, bei vom_ende ab Stabende gemessen; xe < 0 = bis zum anderen Stabende.
// Mehrere Zuordnungen an einem Stab überlagern sich. verankert_a/_e: Ende mit Haken/Ankerkörper (ab Stufe 4).
export interface TBewehrungZuordnung {
    satz: string; xa: number; xe: number; vom_ende: boolean; verankert_a: boolean; verankert_e: boolean;
}

export function zuordnung_bereich(z: TBewehrungZuordnung, L: number): [number, number] {
    // Bereich [x1, x2] in m ab Stabanfang, auf die Stablänge begrenzt
    const a = Math.max(0, z.xa), e = z.xe < 0 ? L : Math.min(L, z.xe);
    return z.vom_ende ? [Math.max(0, L - e), L - a] : [a, e];
}

export function zuordnung_pruefen(z: TBewehrungZuordnung): string {
    const satz = bewehrungssaetze.find((b) => b.name === z.satz);
    if (!satz) return msg('Bewehrungssatz fehlt');
    if (satz.art === 'spann') return msg('Ein Spannstahlsatz wird über ein Spannglied auf die Stäbe gelegt, nicht als Bewehrung');
    if (!isFinite(z.xa) || z.xa < 0) return msg('x_a muss ≥ 0 sein');
    if (z.xe >= 0 && z.xe <= z.xa) return msg('x_e muss größer als x_a sein (oder leer = bis zum Ende)');
    return '';
}

export function satz_seite(satz: string, q_name: string): 'o' | 'u' {
    // Seite, an der ein Bewehrungssatz im Stab liegt (für die Zeichnung): Schwerpunkt der Lagen über oder unter dem
    // Schwerpunkt des Betons am Stabanfang; ohne Querschnitt nach dem Bezug der Lagen
    const b = bewehrungssaetze.find((x) => x.name === satz);
    if (!b || b.lagen.length === 0) return 'u';
    const q = schichtquerschnitte.find((x) => x.name === q_name);
    if (!q || polygon_pruefen(q.zeilen) !== '') return b.lagen.every((l) => l.bezug !== 'u') ? 'o' : 'u';
    const zs = brutto_werte(q.zeilen).zs;
    let m = 0;
    for (const l of b.lagen) m += (l.As > 0 ? l.As : 0) * (lage_z(l, q.zeilen) - zs);
    return m < 0 ? 'o' : 'u';
}
