// Bemessungsspektrum nach DIN 4149:2005-04, 5.4.3, Gleichungen (6) bis (9) (Normtext in vorlagen/).
//   a_g nach Tabelle 2 (Erdbebenzone), γ_I nach Tabelle 3, S, T_B, T_C, T_D nach Tabelle 4 (horizontal) bzw.
//   Tabelle 5 (vertikal, a_g · 0,7 nach 5.4.1 (4)), β0 = 2,5, keine Untergrenze.

import { msg } from '@lit/localize';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const AG: Record<string, number> = { '1': 0.4, '2': 0.6, '3': 0.8 };                       // Tabelle 2, m/s²

// Tabelle 4 (horizontal) und Tabelle 5 (vertikal): S, T_B, T_C, T_D
const TAB_H: Record<string, [number, number, number, number]> = {
    'A-R': [1.00, 0.05, 0.20, 2.0], 'B-R': [1.25, 0.05, 0.25, 2.0], 'C-R': [1.50, 0.05, 0.30, 2.0],
    'B-T': [1.00, 0.10, 0.30, 2.0], 'C-T': [1.25, 0.10, 0.40, 2.0], 'C-S': [0.75, 0.10, 0.50, 2.0],
};
const TAB_V: Record<string, [number, number, number, number]> = {
    'A-R': [1.00, 0.05, 0.20, 2.0], 'B-R': [1.25, 0.05, 0.20, 2.0], 'C-R': [1.50, 0.05, 0.20, 2.0],
    'B-T': [1.00, 0.10, 0.20, 2.0], 'C-T': [1.25, 0.10, 0.20, 2.0], 'C-S': [0.75, 0.10, 0.20, 2.0],
};
const BETA0 = 2.5;

function werte(p: TWerte, r: TRichtung) {
    const ag = (AG[p.zone] ?? NaN) * (r === 'v' ? 0.7 : 1.0);
    const gI = zahl_aus(p.gamma_I), q = zahl_aus(p.q);
    const [S, TB, TC, TD] = (r === 'v' ? TAB_V : TAB_H)[p.untergrund] ?? [NaN, NaN, NaN, NaN];
    return { ag, gI, q, S, TB, TC, TD };
}

export const din4149: TSpektrum = {
    id: 'DIN4149',
    name: () => 'DIN 4149:2005-04',
    parameter: [
        {
            id: 'zone', text: () => msg('Erdbebenzone'), art: 'auswahl', vorgabe: '1',
            auswahl: ['1', '2', '3'].map((z) => ({ wert: z, text: () => z + ' (a_g = ' + String(AG[z]).replace('.', ',') + ' m/s²)' })),
            hilfe: () => msg('Zone des Bauorts: GFZ-Abfrage oder Karte der Norm (Bild 2)'),
        },
        {
            id: 'untergrund', text: () => msg('Untergrundverhältnisse'), art: 'auswahl', vorgabe: 'A-R',
            auswahl: Object.keys(TAB_H).map((k) => ({ wert: k, text: () => k })),
            hilfe: () => msg('Baugrundklasse A–C und geologische Untergrundklasse R, T, S (Karten der Landesämter)'),
        },
        {
            id: 'gamma_I', text: () => msg('Bedeutungsbeiwert γ_I'), art: 'auswahl', vorgabe: '1.0',
            auswahl: [['0.8', 'I'], ['1.0', 'II'], ['1.2', 'III'], ['1.4', 'IV']].map(([w, k]) =>
                ({ wert: w, text: () => w.replace('.', ',') + ' (' + msg('Kategorie') + ' ' + k + ')' })),
        },
        { id: 'q', text: () => msg('Verhaltensbeiwert q'), art: 'zahl', vorgabe: '1.0', hilfe: () => msg('Abschnitte 8 bis 12 der Norm') },
    ],
    richtungen: ['h', 'v'],
    sd(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);
        return sd_vier_aeste(T, w.ag * w.gI, w.S, w.TB, w.TC, w.TD, w.q, BETA0, 1.0, 0.0);
    },
    se(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);
        return se_vier_aeste(T, w.ag * w.gI, w.S, w.TB, w.TC, w.TD, BETA0);
    },
    kennwerte(p: TWerte, r: TRichtung): TKennwert[] {
        const w = werte(p, r);
        return [
            { name: 'a_g', wert: w.ag, einheit: 'm/s²' }, { name: 'S', wert: w.S, einheit: '' },
            { name: 'T_B', wert: w.TB, einheit: 's' }, { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_g·γ_I·S·β_0/q', wert: w.ag * w.gI * w.S * BETA0 / w.q, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const f: string[] = [];
        if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        if (!(AG[p.zone] > 0)) f.push(msg('Bitte eine Erdbebenzone wählen.'));
        return f;
    },
    quelle: { text: () => msg('Erdbebenzone beim GFZ abfragen'), url: 'https://www.gfz.de/din4149-erdbebenzonenabfrage' },
    tc: (p: TWerte) => werte(p, 'h').TC,
    t1_grenze: (p: TWerte) => ({ T: 4 * werte(p, 'h').TC, text: 'T_1 ≤ 4 T_C (DIN 4149, 6.2.2.1, Gl. 13)' }),
};
