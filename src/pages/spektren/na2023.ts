// Bemessungsspektrum nach DIN EN 1998-1/NA:2023-11 (spektrale Antwortbeschleunigung S_aP,R statt Erdbebenzonen).
// Grundlage: Normtext vorlagen/DIN EN 1998-1-NA.pdf (Ausgabe 2023-11; die Ausgabe 2021-07 wurde nie eingeführt,
// ihre Tabellen NA.1–NA.5 und NA.E.1 sind gleich, 2023 sind nur die Baugrundklassen und die Karte der geologischen
// Untergrundklassen neu). Zum Abgleich Folien (DIN EN 1998-1-NA 2020.pptx) und vorlagen/Antwortspektrum.xlsm
// (VBA SD_2020, erster Ast dort mit 1 statt 2/3).
//   a_gR = S_aP,R / 2,5 (Gl. NA.1), a_g = γ_I a_gR (NDP 3.2.1(5)P, Anm. 2), γ_I nach Tabelle NA.5
//   T_B, T_C, T_D nach Tabelle NA.1 (475 Jahre) bzw. Tabelle NA.E.1 (975 und 2 475 Jahre, informativ)
//   S nach Tabelle NA.2 in drei Stufen von S_aP,R (≤ 1,0; ≤ 2,0; > 2,0), B-S wie C-S (Fußnote a)
//   geologische Untergrundklasse unbekannt: einhüllend S der Klasse R, T_C der Klasse S (Text nach Tabelle NA.2)
//   S_d nach EN 1998-1, Gl. (3.13)–(3.16), der NA ändert nur β = 0 (NDP 3.2.2.5(4)P):
//     0 ≤ T ≤ T_B: a_g S [2/3 + T/T_B (2,5/q − 2/3)], dann a_g S 2,5/q · (1; T_C/T; T_C T_D/T²), keine Untergrenze
//   T_A = 0,02 s aus Bild NA.2 nur „zur Darstellung im Frequenzbereich“ (darf), hier nicht verwendet
// Vertikal nach Tabelle NA.3: a_vg = 0,7 a_g, S = 1, T_B = 0,05 s, T_C = 0,2 s, T_D = 1,2 s; elastisch β0 = 3,0
// (EN 3.2.2.3), Bemessung nach EN 3.2.2.5(5) mit Gl. (3.13)–(3.16), β0 = 2,5 und q = q_v (der Aufrufer setzt p.q). Ersatzkraftverfahren wie EN 1998-1, 4.3.3.2: T_1 ≤ min(4 T_C; 2,0 s).

import { msg } from '@lit/localize';
import { gfz_auswahl, gfz_sapr } from './gfz';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const BETA0 = 2.5;

// T_C nach Tabelle NA.1 (475 Jahre) und Tabelle NA.E.1 (975 und 2 475 Jahre); S nach Tabelle NA.2
// für S_aP,R ≤ 1,0 / ≤ 2,0 / > 2,0. „B-?“, „C-?“: geologische Untergrundklasse unbekannt (S von R, T_C von S).
const TAB: Record<string, { TC: [number, number]; S: [number, number, number] }> = {
    'A-R': { TC: [0.20, 0.20], S: [1.00, 1.00, 1.00] }, 'B-R': { TC: [0.25, 0.25], S: [1.25, 1.20, 1.20] },
    'C-R': { TC: [0.30, 0.35], S: [1.50, 1.30, 1.15] }, 'B-T': { TC: [0.25, 0.30], S: [1.05, 1.00, 1.00] },
    'C-T': { TC: [0.40, 0.50], S: [1.45, 1.25, 1.10] }, 'B-S': { TC: [0.40, 0.50], S: [1.30, 1.15, 0.95] },
    'C-S': { TC: [0.50, 0.60], S: [1.30, 1.15, 0.95] },
    'B-?': { TC: [0.40, 0.50], S: [1.25, 1.20, 1.20] }, 'C-?': { TC: [0.50, 0.60], S: [1.50, 1.30, 1.15] },
};

function werte(p: TWerte, r: TRichtung) {
    const sap = zahl_aus(p.SaPR);
    const ag = sap / BETA0 * zahl_aus(p.gamma_I);
    // vertikal: Bemessungsspektrum nach EN 3.2.2.5(5) (Gl. 3.13–3.16 mit a_vg, S = 1, β0 = 2,5, q = q_v vom Aufrufer)
    if (r === 'v') return { a: 0.7 * ag, q: zahl_aus(p.q), S: 1.0, TB: 0.05, TC: 0.2, TD: 1.2, beta0: BETA0, ag };
    const t = TAB[p.untergrund];
    const S = t ? t.S[sap <= 1.0 ? 0 : sap <= 2.0 ? 1 : 2] : NaN;
    const TC = t ? t.TC[(p.wiederkehr ?? '475') === '475' ? 0 : 1] : NaN;
    return { a: ag, q: zahl_aus(p.q), S, TB: 0.10, TC, TD: 2.0, beta0: BETA0, ag };
}

export const na2023: TSpektrum = {
    id: 'NA2023',
    name: () => 'DIN EN 1998-1/NA:2023-11',
    parameter: [
        {
            id: 'SaPR', text: () => msg('Spektralbeschleunigung S_aP,R'), art: 'zahl', einheit: 'm/s²', vorgabe: '',
            hilfe: () => msg('Plateauwert für A-R: GFZ-Abfrage (Wert über dem Diagramm) oder Karte Bild NA.1 (475 Jahre), NA.E.1, NA.E.2'),
        },
        {
            id: 'wiederkehr', text: () => msg('Wiederkehrperiode'), art: 'auswahl', vorgabe: '475',
            auswahl: ['475', '975', '2475'].map((w) => ({ wert: w, text: () => w + ' ' + msg('Jahre') })),
            hilfe: () => msg('975 und 2 475 Jahre: T_C nach Tabelle NA.E.1 (informativ), S_aP,R für diese Wiederkehrperiode eingeben'),
        },
        {
            id: 'untergrund', text: () => msg('Untergrundverhältnisse'), art: 'auswahl', vorgabe: 'A-R',
            auswahl: Object.keys(TAB).map((k) => ({
                wert: k, text: () => k.endsWith('?') ? k[0] + ', ' + msg('geologische Klasse unbekannt') : k,
            })),
            hilfe: () => msg('Baugrundklasse A–C und geologische Untergrundklasse R, T, S (Karte Bild NA.G.1, digital Anhang NA.K); unbekannt: S wie R, T_C wie S'),
        },
        {
            id: 'gamma_I', text: () => msg('Bedeutungsbeiwert γ_I'), art: 'auswahl', vorgabe: '1.0',
            auswahl: [['0.8', 'I'], ['1.0', 'II'], ['1.2', 'III'], ['1.4', 'IV']].map(([w, k]) =>
                ({ wert: w, text: () => w.replace('.', ',') + ' (' + msg('Kategorie') + ' ' + k + ')' })),
        },
        { id: 'q', text: () => msg('Verhaltensbeiwert q'), art: 'zahl', vorgabe: '1.0', hilfe: () => msg('Abschnitte 5 bis 9 der Norm mit NA') },
    ],
    richtungen: ['h', 'v'],
    sd(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);
        // horizontal Bemessungsspektrum (EN Gl. 3.13: 2/3), vertikal elastisch (Beginn bei a_vg)
        return sd_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, w.q, w.beta0, 2 / 3, 0.0);
    },
    se(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);           // T_B = 0,10 s (Tabelle NA.1), vertikal β0 = 3,0 (EN 3.2.2.3)
        return se_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, r === 'v' ? 3.0 : w.beta0);
    },
    kennwerte(p: TWerte, r: TRichtung): TKennwert[] {
        const w = werte(p, r);
        if (r === 'v') return [
            { name: 'a_vg', wert: w.a, einheit: 'm/s²' }, { name: 'T_B', wert: w.TB, einheit: 's' },
            { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_vg·2,5/q_v', wert: w.a * w.beta0 / w.q, einheit: 'm/s²' },
        ];
        return [
            { name: 'a_gR', wert: zahl_aus(p.SaPR) / BETA0, einheit: 'm/s²' }, { name: 'a_g', wert: w.ag, einheit: 'm/s²' }, { name: 'S', wert: w.S, einheit: '' },
            { name: 'T_B', wert: w.TB, einheit: 's' }, { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_g·S·2,5/q', wert: w.a * w.S * BETA0 / w.q, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const f: string[] = [];
        if (!(zahl_aus(p.SaPR) > 0)) f.push(msg('Bitte die Spektralbeschleunigung S_aP,R eingeben (größer als null).'));
        if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        return f;
    },
    hinweise(p: TWerte): string[] {
        const w = werte(p, 'h');
        if (!(w.ag * w.S <= 0.5)) return [];
        return [msg('a_g·S ist nicht größer als 0,5 m/s²: Fall sehr geringer Seismizität (NDP zu 3.2.1(5)P, Anmerkung 1 beachten).')];
    },
    quelle: { text: () => msg('Spektrum beim GFZ abfragen'), url: 'https://d-eqhaz16.gfz.de/', hinweis: () => gfz_auswahl() + ' ' + gfz_sapr() },
    sd_max_na_d: (p: TWerte) => { const w = werte(p, 'h'); return w.a * w.S * BETA0 / 1.5; },
    tc: (p: TWerte) => werte(p, 'h').TC,
    t1_grenze: (p: TWerte) => ({ T: Math.min(4 * werte(p, 'h').TC, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
};
