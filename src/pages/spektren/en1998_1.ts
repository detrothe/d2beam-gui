// Bemessungsspektrum nach EN 1998-1:2004, 3.2.2.5, Gleichungen (3.13) bis (3.16), mit den empfohlenen Werten:
//   Tabelle 3.2 (Typ 1) und 3.3 (Typ 2) für S, T_B, T_C, T_D, β = 0,2, a_g = γ_I · a_gR.
//   Vertikal (3.2.2.5 (6)): a_vg statt a_g (a_vg/a_g = 0,90 Typ 1, 0,45 Typ 2, Tabelle 3.4), S = 1,0,
//   T_B = 0,05, T_C = 0,15, T_D = 1,0 s.
// Die Zahlen sind die empfohlenen Werte der EN (geprüft am Text von DIN EN 1998-1:2010-12 in vorlagen/);
// Nationale Anhänge können abweichen (Deutschland: na2011.ts, sonst Wertetabelle).

import { msg } from '@lit/localize';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const TAB: Record<string, Record<string, [number, number, number, number]>> = {
    '1': { A: [1.0, 0.15, 0.4, 2.0], B: [1.2, 0.15, 0.5, 2.0], C: [1.15, 0.20, 0.6, 2.0], D: [1.35, 0.20, 0.8, 2.0], E: [1.4, 0.15, 0.5, 2.0] },
    '2': { A: [1.0, 0.05, 0.25, 1.2], B: [1.35, 0.05, 0.25, 1.2], C: [1.5, 0.10, 0.25, 1.2], D: [1.8, 0.10, 0.30, 1.2], E: [1.6, 0.05, 0.25, 1.2] },
};
const AVG: Record<string, number> = { '1': 0.90, '2': 0.45 };
const BETA0 = 2.5;

function werte(p: TWerte, r: TRichtung) {
    const ag = zahl_aus(p.agR) * zahl_aus(p.gamma_I);
    const q = zahl_aus(p.q), beta = zahl_aus(p.beta);
    const typ = TAB[p.typ] ? p.typ : '1';
    if (r === 'v') return { a: ag * AVG[typ], ag, q, beta, S: 1.0, TB: 0.05, TC: 0.15, TD: 1.0 };
    const [S, TB, TC, TD] = TAB[typ][p.baugrund] ?? [NaN, NaN, NaN, NaN];
    return { a: ag, ag, q, beta, S, TB, TC, TD };
}

export const en1998_1: TSpektrum = {
    id: 'EN1998_1',
    name: () => msg('EN 1998-1 (empfohlene Werte)'),
    parameter: [
        {
            id: 'typ', text: () => msg('Spektrum'), art: 'auswahl', vorgabe: '1',
            auswahl: [{ wert: '1', text: () => msg('Typ 1 (M_s > 5,5)') }, { wert: '2', text: () => msg('Typ 2 (M_s ≤ 5,5)') }],
        },
        {
            id: 'baugrund', text: () => msg('Baugrundklasse'), art: 'auswahl', vorgabe: 'A',
            auswahl: ['A', 'B', 'C', 'D', 'E'].map((k) => ({ wert: k, text: () => k })),
            hilfe: () => msg('Für S_1 und S_2 gibt die Norm keine Werte an, dafür ist eine besondere Untersuchung nötig (3.1.2(4)). Ihre Werte kannst du unter „Vier Äste, eigene Werte“ eingeben.'),
        },
        { id: 'agR', text: () => msg('Referenz-Bodenbeschleunigung a_gR'), art: 'zahl', einheit: 'm/s²', vorgabe: '1.0' },
        {
            id: 'gamma_I', text: () => msg('Bedeutungsbeiwert γ_I'), art: 'zahl', vorgabe: '1.0',
            hilfe: () => msg('EN 1998-1 empfiehlt 0,8 / 1,0 / 1,2 / 1,4 für die Bedeutungskategorien I / II / III / IV. Der Nationale Anhang deines Landes kann andere Werte festlegen.'),
        },
        { id: 'q', text: () => msg('Verhaltensbeiwert q'), art: 'zahl', vorgabe: '1.5' },
        { id: 'beta', text: () => msg('Untergrenze β'), art: 'zahl', vorgabe: '0.2' },
    ],
    richtungen: ['h', 'v'],
    sd(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);
        return sd_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, w.q, BETA0, 2 / 3, w.beta * w.a);
    },
    se(T: number, p: TWerte, r: TRichtung): number {
        const w = werte(p, r);           // EN (3.2)–(3.5), vertikal (3.8)–(3.11) mit 3,0
        return se_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, r === 'v' ? 3.0 : BETA0);
    },
    kennwerte(p: TWerte, r: TRichtung): TKennwert[] {
        const w = werte(p, r);
        return [
            { name: r === 'v' ? 'a_vg' : 'a_g', wert: w.a, einheit: 'm/s²' }, { name: 'S', wert: w.S, einheit: '' },
            { name: 'T_B', wert: w.TB, einheit: 's' }, { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_g·S·2,5/q', wert: w.a * w.S * BETA0 / w.q, einheit: 'm/s²' },
            { name: 'β·a_g', wert: w.beta * w.a, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const f: string[] = [];
        if (!(zahl_aus(p.agR) >= 0)) f.push(msg('a_gR muss eine Zahl ≥ 0 sein.'));
        if (!(zahl_aus(p.gamma_I) > 0)) f.push(msg('Der Bedeutungsbeiwert γ_I muss größer als null sein.'));
        if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        if (!(zahl_aus(p.beta) >= 0)) f.push(msg('β muss eine Zahl ≥ 0 sein.'));
        return f;
    },
    tc: (p: TWerte) => werte(p, 'h').TC,
    t1_grenze: (p: TWerte) => ({ T: Math.min(4 * werte(p, 'h').TC, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
};
