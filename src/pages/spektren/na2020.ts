// Bemessungsspektrum nach DIN EN 1998-1/NA 2020 (Fassung mit spektraler Antwortbeschleunigung statt Erdbebenzonen).
// Grundlage: vorlagen/DIN EN 1998-1-NA 2020.pptx (Stand 16.5.2021) und vorlagen/Antwortspektrum.xlsm (Blatt
// „DIN EN 2020“, VBA-Modul DIN_EN_1998_2020, Funktion SD_2020; das Blatt rechnet damit, die Werte stimmen überein):
//   a_g = S_aP,R / β0 mit β0 = 2,5 (Gl. NA.1), S_aP,R für A-R, 475 Jahre (Karte NA.1 bzw. GFZ D-EQHAZ16)
//   S nach Tabelle NA.3 in drei Stufen von S_aP,R (≤ 1,0; ≤ 2,0; > 2,0), B-S wie C-S (Fußnote a); unter 0,6 m/s²
//   wie die erste Stufe (VBA, die Tabelle beginnt erst bei 0,6)
//   T_B = 0,10 s, T_C nach Tabelle NA.2, T_D = 2,0 s
//   S_d: 0 ≤ T ≤ T_B: a_g γ_I S [1 + T/T_B (β0/q − 1)], dann a_g γ_I S β0/q · (1; T_C/T; T_C T_D/T²), keine Untergrenze
// Vertikal (Blatt „Hilfswerte 2020“, elastisch, ohne q): a_vg = 0,7 a_g γ_I, S = 1, β0 = 3,0, T_B = 0,05 s,
// T_C = 0,2 s, T_D = 1,2 s.
// Offen, bis der Normtext vorliegt: T_A und der Ast a_g·S bis T_A (Bild der Folien), Untergrenze des
// Bemessungsspektrums, Vertikalspektrum. Ersatzkraftverfahren wie EN 1998-1, 4.3.3.2: T_1 ≤ min(4 T_C; 2,0 s).

import { msg } from '@lit/localize';
import { sd_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const BETA0 = 2.5;

// Tabelle NA.2: T_C; Tabelle NA.3: S für S_aP,R ≤ 1,0 / ≤ 2,0 / > 2,0
const TAB: Record<string, { TC: number; S: [number, number, number] }> = {
    'A-R': { TC: 0.20, S: [1.00, 1.00, 1.00] }, 'B-R': { TC: 0.25, S: [1.25, 1.20, 1.20] },
    'C-R': { TC: 0.30, S: [1.50, 1.30, 1.15] }, 'B-T': { TC: 0.25, S: [1.05, 1.00, 1.00] },
    'C-T': { TC: 0.40, S: [1.45, 1.25, 1.10] }, 'B-S': { TC: 0.40, S: [1.30, 1.15, 0.95] },
    'C-S': { TC: 0.50, S: [1.30, 1.15, 0.95] },
};

function werte(p: TWerte, r: TRichtung) {
    const sap = zahl_aus(p.SaPR);
    const ag = sap / BETA0;
    const gI = zahl_aus(p.gamma_I);
    if (r === 'v') return { a: 0.7 * ag * gI, q: 1.0, S: 1.0, TB: 0.05, TC: 0.2, TD: 1.2, beta0: 3.0, ag };
    const t = TAB[p.untergrund];
    const S = t ? t.S[sap <= 1.0 ? 0 : sap <= 2.0 ? 1 : 2] : NaN;
    return { a: ag * gI, q: zahl_aus(p.q), S, TB: 0.10, TC: t ? t.TC : NaN, TD: 2.0, beta0: BETA0, ag };
}

export const na2020: TSpektrum = {
    id: 'NA2020',
    name: () => 'DIN EN 1998-1/NA 2020',
    parameter: [
        {
            id: 'SaPR', text: () => msg('Spektralbeschleunigung S_aP,R'), art: 'zahl', einheit: 'm/s²', vorgabe: '',
            hilfe: () => msg('Plateauwert für A-R und 475 Jahre: GFZ-Abfrage (Wert über dem Diagramm) oder Karte Bild NA.1'),
        },
        {
            id: 'untergrund', text: () => msg('Untergrundverhältnisse'), art: 'auswahl', vorgabe: 'A-R',
            auswahl: Object.keys(TAB).map((k) => ({ wert: k, text: () => k })),
            hilfe: () => msg('Baugrundklasse A–C und geologische Untergrundklasse R, T, S'),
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
        return sd_vier_aeste(T, w.a, w.S, w.TB, w.TC, w.TD, w.q, w.beta0, 1.0, 0.0);
    },
    kennwerte(p: TWerte, r: TRichtung): TKennwert[] {
        const w = werte(p, r);
        if (r === 'v') return [
            { name: 'a_vg', wert: w.a, einheit: 'm/s²' }, { name: 'T_B', wert: w.TB, einheit: 's' },
            { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_vg·3,0', wert: w.a * w.beta0, einheit: 'm/s²' },
        ];
        return [
            { name: 'a_g', wert: w.ag, einheit: 'm/s²' }, { name: 'S', wert: w.S, einheit: '' },
            { name: 'T_B', wert: w.TB, einheit: 's' }, { name: 'T_C', wert: w.TC, einheit: 's' }, { name: 'T_D', wert: w.TD, einheit: 's' },
            { name: 'a_g·γ_I·S·2,5/q', wert: w.a * w.S * BETA0 / w.q, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const f: string[] = [];
        if (!(zahl_aus(p.SaPR) > 0)) f.push(msg('Bitte die Spektralbeschleunigung S_aP,R eingeben (größer als null).'));
        if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        return f;
    },
    quelle: { text: () => msg('Spektrum beim GFZ abfragen'), url: 'https://d-eqhaz16.gfz.de/' },
    tc: (p: TWerte) => werte(p, 'h').TC,
    t1_grenze: (p: TWerte) => ({ T: Math.min(4 * werte(p, 'h').TC, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
};
