// Daten der GFZ-Seite D-EQHAZ16 (https://d-eqhaz16.gfz.de/, Grünthal et al.) aus der Zwischenablage lesen.
// Nach „Search“ bzw. „Plot“ zeigt die Seite die Werte unter „download as“ als Text/CSV oder JSON:
//
//   location,Darmstadt, Wissenschaftsstadt
//   lon,8.65
//   lat,49.87
//   returnperiod,10% in 50a: RP=475a
//   xvalues_spectralperiod,0.02,0.04,...
//   yvalues_fractile84,0.6063,...
//   yvalues_mean,0.409,...
//   yvalues_median,0.3563,...
//
// bzw. {"location":…,"lon":…,"lat":…,"returnperiod":…,"xvalues":{"spectralperiod":[…]},"yvalues":{"fractile84":[…],
// "mean":[…],"median":[…]},…,"unit":{"xvalues":"s","yvalues":"m/s/s"}}.
// Die Werte sind elastische Spektralbeschleunigungen in m/s² (5 % Dämpfung, Referenzuntergrund) für die
// angegebene Wiederkehrperiode, kein Bemessungsspektrum.
// Die App kann die Seite nicht selbst abfragen (der GFZ-Server erlaubt keine Abrufe von anderen Seiten, CORS).

import { msg } from '@lit/localize';

export type TFraktil = 'mean' | 'median' | 'fractile84';

export interface TGfzDaten {
    ort: string;
    lon: number;
    lat: number;
    wiederkehr: string;                  // z. B. „10% in 50a: RP=475a“
    T: number[];
    werte: Partial<Record<TFraktil, number[]>>;
    einheit: string;                     // Einheit der Werte laut Datei, '' = nicht angegeben (CSV)
}

const zahlen = (a: unknown[]) => a.map((v) => Number(String(v).trim().replace(',', '.')));

function aus_json(text: string): TGfzDaten | null {
    let j: any;
    try { j = JSON.parse(text); } catch { return null; }
    const T = j?.xvalues?.spectralperiod;
    if (!Array.isArray(T) || !j.yvalues || typeof j.yvalues !== 'object') return null;
    const werte: TGfzDaten['werte'] = {};
    for (const f of ['mean', 'median', 'fractile84'] as TFraktil[]) if (Array.isArray(j.yvalues[f])) werte[f] = zahlen(j.yvalues[f]);
    return {
        ort: String(j.location ?? ''), lon: Number(j.lon), lat: Number(j.lat), wiederkehr: String(j.returnperiod ?? ''),
        T: zahlen(T), werte, einheit: String(j.unit?.yvalues ?? ''),
    };
}

function aus_csv(text: string): TGfzDaten | null {
    const d: TGfzDaten = { ort: '', lon: NaN, lat: NaN, wiederkehr: '', T: [], werte: {}, einheit: '' };
    // Zeilen „schlüssel,wert,…“; ein Zeilenumbruch mitten in einer Zahlenreihe (aus einem schmalen Textfeld kopiert)
    // gehört zur Zeile davor
    const zeilen: string[] = [];
    for (const roh of text.split(/\r?\n/)) {
        const z = roh.trim();
        if (z === '') continue;
        if (/^[A-Za-z_]+\d*,/.test(z) || zeilen.length === 0) zeilen.push(z);
        else zeilen[zeilen.length - 1] += (zeilen[zeilen.length - 1].endsWith(',') ? '' : ',') + z;
    }
    for (const z of zeilen) {
        const i = z.indexOf(',');
        if (i < 0) continue;
        const k = z.slice(0, i).trim(), rest = z.slice(i + 1).trim();
        const liste = () => zahlen(rest.split(',').filter((t) => t.trim() !== ''));
        if (k === 'location') d.ort = rest;
        else if (k === 'lon') d.lon = Number(rest);
        else if (k === 'lat') d.lat = Number(rest);
        else if (k === 'returnperiod') d.wiederkehr = rest;
        else if (k === 'xvalues_spectralperiod') d.T = liste();
        else if (k === 'yvalues_mean') d.werte.mean = liste();
        else if (k === 'yvalues_median') d.werte.median = liste();
        else if (k === 'yvalues_fractile84') d.werte.fractile84 = liste();
    }
    return d.T.length > 0 && Object.keys(d.werte).length > 0 ? d : null;
}

/** GFZ-Daten erkennen (CSV oder JSON); null = kein GFZ-Format */
export function gfz_lesen(text: string): TGfzDaten | null {
    const t = String(text ?? '').trim();
    if (t.startsWith('{')) return aus_json(t);
    if (!/xvalues_spectralperiod/.test(t)) return null;
    return aus_csv(t);
}

/** Welche Auswahl auf der GFZ-Seite für DIN EN 1998-1/NA:2023-11 nötig ist (NDP zu 2.1(1)P und Anhang NA.I) */
export function gfz_auswahl(): string {
    const auswahl = msg('Beim GFZ für übliche Hochbauten 10 % in 50 Jahren (RP = 475 Jahre) wählen. Es gilt die Kurve Mittelwert (mean, grün), nicht Median (blau) und nicht 84-%-Fraktile (rot). Die Bedeutung des Bauwerks erfasst γ_I, darum bleibt es auch bei Schulen und Krankenhäusern bei 475 Jahren.');
    // Die Werte liegen im Raster von 0,1° vor, dazwischen wird linear interpoliert (Anhang NA.I)
    const lage = msg('Mit der genauen Lage des Bauwerks abfragen, nicht nur mit dem Namen der Stadt: Der Wert kann sich auch innerhalb einer Stadt ändern.');
    return auswahl + ' ' + lage;
}

// Geprüft für Darmstadt, 475 Jahre: (0,9924 + 0,9616 + 0,7749) / 3 = 0,9096 m/s², so steht es auch über dem Diagramm
// (Median 0,780, 84 % 1,343).
/** Was S_aP,R ist und woher der Wert kommt, wenn die GFZ-Seite nicht erreichbar ist */
export function gfz_sapr(): string {
    return msg('S_aP,R steht dort fertig über dem Diagramm: Mittel der grünen Werte bei T = 0,1 s, 0,15 s und 0,2 s für Fels (Anhang NA.I). Ist die Seite nicht erreichbar: Karte Bild NA.1 oder Datei SapR.csv zur Norm.');
}

/** Text für „Quelle der Standortwerte“ */
export function gfz_quelle(d: TGfzDaten): string {
    const lage = Number.isFinite(d.lon) && Number.isFinite(d.lat) ? ' (' + d.lon + '° O, ' + d.lat + '° N)' : '';
    return 'GFZ D-EQHAZ16, ' + d.ort + lage + (d.wiederkehr ? ', ' + d.wiederkehr : '');
}
