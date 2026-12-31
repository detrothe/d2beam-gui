// Antwortspektren als austauschbare Bausteine (Entwurf doku/entwurf/antwortspektrum_entwurf.md).
//
// Jede Norm ist eine Datei in diesem Ordner mit einem Objekt TSpektrum. Sie wird in liste.ts eingetragen; Dialog,
// Grafik, Datei und Rechnung kennen nur diese Schnittstelle. Parameterwerte sind Texte (wie in den Tabellen), damit
// eine Norm neue Parameter bekommen kann, ohne dass sich das Dateiformat ändert.

export type TRichtung = 'h' | 'v';
export type TWerte = Record<string, string>;

interface TAuswahl {
    wert: string;
    text: () => string;
}

export interface TParameter {
    id: string;                          // Schlüssel in der Datei
    text: () => string;                  // Beschriftung (übersetzt)
    art: 'zahl' | 'auswahl' | 'tabelle';
    einheit?: string;
    auswahl?: TAuswahl[];
    vorgabe: string;
    hilfe?: () => string;
}

export interface TKennwert {
    name: string;                        // z. B. 'a_g', 'T_B' (wird mit Index dargestellt)
    wert: number;
    einheit: string;
}

export interface TSpektrum {
    id: string;
    name: () => string;
    parameter: TParameter[];
    richtungen: TRichtung[];
    /** Bemessungsspektrum S_d(T) in m/s² */
    sd(T: number, p: TWerte, richtung: TRichtung): number;
    /** elastisches Spektrum S_e(T) in m/s², 5 % Dämpfung (η = 1); für die Begrenzung von d_s (EN 4.3.4), undefined = nicht bekannt */
    se?(T: number, p: TWerte, richtung: TRichtung): number;
    /** Kennwerte für Anzeige und Protokoll */
    kennwerte(p: TWerte, richtung: TRichtung): TKennwert[];
    /** Fehlermeldungen, leer = in Ordnung */
    pruefen(p: TWerte): string[];
    /** Hinweise zu gültigen Werten (z. B. sehr geringe Seismizität), leer = keine */
    hinweise?(p: TWerte): string[];
    /** externe Abfrage der Standortwerte (eigenes Fenster) */
    quelle?: { text: () => string; url: string; hinweis?: () => string };   // hinweis: welche Auswahl auf der Seite nötig ist
    /** Ersatzkraftverfahren: Kontrollperiode T_C (für λ und die Grenze von T_1), undefined = nicht bekannt */
    tc?(p: TWerte): number | undefined;
    /** Ersatzkraftverfahren: größte zulässige Periode T_1 mit Fundstelle, z. B. min(4 T_C, 2 s) nach EN 1998-1 (4.4) */
    t1_grenze?(p: TWerte): { T: number; text: string } | undefined;
    /** DIN EN 1998-1/NA Anhang NA.D, Gl. NA.D.4: S_dmax = S_aP,R · S · γ_I / 1,5 in m/s² (nur Spektren mit S_aP,R) */
    sd_max_na_d?(p: TWerte): number;
}

/** Zahl aus einem Parametertext (Komma oder Punkt), NaN wenn keine Zahl */
export function zahl_aus(text: string | undefined): number {
    const t = String(text ?? '').trim().replace(',', '.');
    if (t === '') return NaN;
    const z = Number(t);
    return Number.isFinite(z) ? z : NaN;
}

/** Werte eines Spektrums mit den Vorgaben ergänzt */
export function mit_vorgaben(s: TSpektrum, p: TWerte | undefined): TWerte {
    const w: TWerte = {};
    for (const par of s.parameter) w[par.id] = p && p[par.id] !== undefined ? String(p[par.id]) : par.vorgabe;
    return w;
}

/**
 * Bemessungsspektrum mit vier Ästen wie EN 1998-1 (3.13)–(3.16) und DIN 4149 (6)–(9):
 *   0 ≤ T ≤ T_B:   a S [a0 + T/T_B (β0/q − a0)]   (EN: a0 = 2/3, DIN 4149: a0 = 1)
 *   T_B ≤ T ≤ T_C: a S β0/q
 *   T_C ≤ T ≤ T_D: a S β0/q · T_C/T
 *   T_D ≤ T:       a S β0/q · T_C T_D/T²
 * mit der Untergrenze untergrenze (EN: β·a_g, DIN 4149: keine = 0) in den Ästen 3 und 4.
 */
export function sd_vier_aeste(T: number, a: number, S: number, TB: number, TC: number, TD: number, q: number,
    beta0: number, a0: number, untergrenze: number): number {
    const plateau = a * S * beta0 / q;
    if (T <= TB) return a * S * (a0 + (TB > 0 ? T / TB : 1) * (beta0 / q - a0));
    if (T <= TC) return plateau;
    if (T <= TD) return Math.max(plateau * TC / T, untergrenze);
    return Math.max(plateau * TC * TD / (T * T), untergrenze);
}

/**
 * Elastisches Spektrum EN 1998-1 (3.2)–(3.5), DIN 4149 (2)–(5), η = 1:
 *   0 ≤ T ≤ T_B: a S [1 + T/T_B (β0 − 1)],  T_B ≤ T ≤ T_C: a S β0,  T_C ≤ T ≤ T_D: a S β0 T_C/T,  T_D ≤ T: a S β0 T_C T_D/T²
 */
export function se_vier_aeste(T: number, a: number, S: number, TB: number, TC: number, TD: number, beta0: number): number {
    if (T <= TB) return a * S * (1.0 + (TB > 0 ? T / TB : 1) * (beta0 - 1.0));
    if (T <= TC) return a * S * beta0;
    if (T <= TD) return a * S * beta0 * TC / T;
    return a * S * beta0 * TC * TD / (T * T);
}

/** Zeilen „T  S“ aus eingefügtem Text: Tabulator, Semikolon oder Leerzeichen trennen, Komma oder Punkt als Dezimalzeichen */
export function tabelle_lesen(text: string): { T: number[]; S: number[]; fehler: string } {
    const T: number[] = [], S: number[] = [];
    let fehler = '';
    const zeilen = String(text ?? '').split(/\r?\n/);
    zeilen.forEach((zeile, i) => {
        const z = zeile.trim();
        if (z === '' || z.startsWith('#')) return;
        let teile = z.split(/[\t; ]+/).filter((t) => t !== '');
        if (teile.length === 1 && (teile[0].match(/,/g) ?? []).length === 1) teile = teile[0].split(',');   // „0.1,2.5“
        const zahlen = teile.map((t) => Number(t.replace(',', '.')));
        if (zahlen.length < 2 || !Number.isFinite(zahlen[0]) || !Number.isFinite(zahlen[1])) {
            if (T.length === 0 && fehler === '') return;            // Kopfzeile vor den Zahlen übergehen
            if (fehler === '') fehler = 'Zeile ' + (i + 1);
            return;
        }
        T.push(zahlen[0]); S.push(zahlen[1]);
    });
    return { T, S, fehler };
}

/** lineare Interpolation in (T, S), außerhalb konstant */
export function interpoliere(T: number[], S: number[], t: number): number {
    const n = T.length;
    if (n === 0) return 0;
    if (t <= T[0]) return S[0];
    if (t >= T[n - 1]) return S[n - 1];
    let i = 1;
    while (i < n - 1 && T[i] < t) i++;
    const dt = T[i] - T[i - 1];
    return dt > 0 ? S[i - 1] + (S[i] - S[i - 1]) * (t - T[i - 1]) / dt : S[i];
}
