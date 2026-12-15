// Bemessungsspektrum nach DIN EN 1998-1/NA:2011-01 (Nationaler Anhang Deutschland, Normtext in vorlagen/):
//   NDP zu 3.2.2.5(4)P, Gleichungen (NA.10) bis (NA.13): erster Ast ab a_gR·γ_I·S (wie DIN 4149), β = 0
//   (Anmerkung zu NA.13), Plateau a_gR·γ_I·S·2,5/q.
//   a_gR je Erdbebenzone nach Tabelle NA.3, γ_I nach Tabelle NA.6, S, T_C, T_D nach Tabelle NA.4 (dieselben Zahlen wie
//   DIN 4149, Tabelle 4); für das Bemessungsspektrum gilt T_B = 0,01 s (NA.4.4).
//   Vertikal (NDP zu 3.2.2.3(1)P und EN 1998-1, 3.2.2.5(5)): a_vg = 0,5·a_gR·γ_I, S = 1,0, T_B = 0,05 s, T_C = 0,2 s,
//   T_D = 2,0 s, sonst wie horizontal.
// Ersatzkraftverfahren nach EN 1998-1, 4.3.3.2 (der NA ändert dort nichts): T_1 ≤ min(4 T_C; 2,0 s).

import { msg } from '@lit/localize';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const AGR: Record<string, number> = { '1': 0.4, '2': 0.6, '3': 0.8 };                      // Tabelle NA.3, m/s²

// Tabelle NA.4: S, T_C, T_D (T_B für das Bemessungsspektrum 0,01 s)
const TAB: Record<string, [number, number, number]> = {
    'A-R': [1.00, 0.20, 2.0], 'B-R': [1.25, 0.25, 2.0], 'C-R': [1.50, 0.30, 2.0],
    'B-T': [1.00, 0.30, 2.0], 'C-T': [1.25, 0.40, 2.0], 'C-S': [0.75, 0.50, 2.0],
};
const BETA0 = 2.5;

function werte(p: TWerte, r: TRichtung) {
    const ag = (AGR[p.zone] ?? NaN) * zahl_aus(p.gamma_I);
    const q = zahl_aus(p.q);
    if (r === 'v') return { a: 0.5 * ag, q, S: 1.0, TB: 0.05, TC: 0.2, TD: 2.0 };
    const [S, TC, TD] = TAB[p.untergrund] ?? [NaN, NaN, NaN];
    return { a: ag, q, S, TB: 0.01, TC, TD };
}

export const na2011: TSpektrum = {
    id: 'NA2011',
    name: () => 'DIN EN 1998-1/NA:2011-01',
    parameter: [
        {
            id: 'zone', text: () => msg('Erdbebenzone'), art: 'auswahl', vorgabe: '1',
            auswahl: ['1', '2', '3'].map((z) => ({ wert: z, text: () => z + ' (a_gR = ' + String(AGR[z]).replace('.', ',') + ' m/s²)' })),
            hilfe: () => msg('Zone des Bauorts: GFZ-Abfrage oder Karte des NA (Bild NA.1)'),
        },
        {
            id: 'untergrund', text: () => msg('Untergrundverhältnisse'), art: 'auswahl', vorgabe: 'A-R',
            auswahl: Object.keys(TAB).map((k) => ({ wert: k, text: () => k })),
            hilfe: () => msg('Baugrundklasse A–C und geologische Untergrundklasse R, T, S (Bild NA.2)'),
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
        return sd_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, w.q, BETA0, 1.0, 0.0);
    },
    se(T: number, p: TWerte, r: TRichtung): number {
        // elastisch: T_B nach Tabelle NA.4 (0,05 s für R, 0,1 s für T und S), vertikal 0,05 s (NA.3.2)
        const w = werte(p, r);
        const TB = r === 'v' ? 0.05 : (p.untergrund ?? '').endsWith('R') ? 0.05 : 0.1;
        return se_vier_aeste(T, w.a, w.S, TB, w.TC, w.TD, r === 'v' ? 3.0 : BETA0);
    },
    kennwerte(p: TWerte, r: TRichtung): TKennwert[] {
        const w = werte(p, r);
        return [
            { name: r === 'v' ? 'a_vg' : 'a_gR·γ_I', wert: w.a, einheit: 'm/s²' }, { name: 'S', wert: w.S, einheit: '' },
            { name: 'T_B', wert: w.TB, einheit: 's' }, { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a·S·2,5/q', wert: w.a * w.S * BETA0 / w.q, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const f: string[] = [];
        if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        if (!(AGR[p.zone] > 0)) f.push(msg('Bitte eine Erdbebenzone wählen.'));
        return f;
    },
    quelle: { text: () => msg('Erdbebenzone beim GFZ abfragen'), url: 'https://www.gfz.de/din4149-erdbebenzonenabfrage' },
    tc: (p: TWerte) => werte(p, 'h').TC,
    t1_grenze: (p: TWerte) => ({ T: Math.min(4 * werte(p, 'h').TC, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
};
