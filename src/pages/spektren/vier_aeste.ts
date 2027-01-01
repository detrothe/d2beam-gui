// Freies Spektrum mit vier Ästen: a_g, S, T_B, T_C, T_D, q, β und der Faktor β_0 als Zahlen, für Länder, deren Norm
// oder Nationaler Anhang hier nicht als eigener Eintrag steht. Die Form ist die von EN 1998-1, 3.2.2.5, Gleichungen
// (3.13) bis (3.16): der erste Ast beginnt bei 2/3 · a_g · S, Untergrenze β · a_g in den Ästen 3 und 4.
// a_g ist der Bemessungswert, der Bedeutungsbeiwert γ_I ist also schon enthalten.
// Nur waagerecht: die Normen legen das vertikale Spektrum zu verschieden fest.

import { msg } from '@lit/localize';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

const A0 = 2 / 3;                        // Beginn des ersten Astes, EN 1998-1, Gl. (3.13)

function werte(p: TWerte) {
    return {
        ag: zahl_aus(p.ag), S: zahl_aus(p.S), TB: zahl_aus(p.TB), TC: zahl_aus(p.TC), TD: zahl_aus(p.TD),
        q: zahl_aus(p.q), beta0: zahl_aus(p.beta0), beta: zahl_aus(p.beta),
    };
}

export const vier_aeste: TSpektrum = {
    id: 'VIER_AESTE',
    name: () => msg('Vier Äste, eigene Werte'),
    parameter: [
        {
            id: 'ag', text: () => msg('Bodenbeschleunigung a_g'), art: 'zahl', einheit: 'm/s²', vorgabe: '1.0',
            hilfe: () => msg('Bemessungswert mit Bedeutungsbeiwert: a_g = γ_I · a_gR'),
        },
        { id: 'S', text: () => msg('Bodenparameter S'), art: 'zahl', vorgabe: '1.0' },
        { id: 'TB', text: () => msg('Kontrollperiode T_B'), art: 'zahl', einheit: 's', vorgabe: '0.15' },
        { id: 'TC', text: () => msg('Kontrollperiode T_C'), art: 'zahl', einheit: 's', vorgabe: '0.4' },
        { id: 'TD', text: () => msg('Kontrollperiode T_D'), art: 'zahl', einheit: 's', vorgabe: '2.0' },
        {
            id: 'beta0', text: () => msg('Faktor β_0'), art: 'zahl', vorgabe: '2.5',
            hilfe: () => msg('Plateau des elastischen Spektrums: β_0 · a_g · S; nach EN 1998-1 ist β_0 = 2,5'),
        },
        { id: 'q', text: () => msg('Verhaltensbeiwert q'), art: 'zahl', vorgabe: '1.5' },
        { id: 'beta', text: () => msg('Untergrenze β'), art: 'zahl', vorgabe: '0.2', hilfe: () => msg('S_d ≥ β · a_g für T > T_C; 0 = keine Untergrenze') },
    ],
    richtungen: ['h'],
    sd(T: number, p: TWerte, _r: TRichtung): number {
        const w = werte(p);
        return sd_vier_aeste(T, w.ag, w.S, w.TB, w.TC, w.TD, w.q, w.beta0, A0, w.beta * w.ag);
    },
    se(T: number, p: TWerte, _r: TRichtung): number {
        const w = werte(p);
        return se_vier_aeste(T, w.ag, w.S, w.TB, w.TC, w.TD, w.beta0);
    },
    kennwerte(p: TWerte, _r: TRichtung): TKennwert[] {
        const w = werte(p);
        return [
            { name: 'a_g·S', wert: w.ag * w.S, einheit: 'm/s²' },
            { name: 'a_g·S·β_0/q', wert: w.ag * w.S * w.beta0 / w.q, einheit: 'm/s²' },
            { name: 'β·a_g', wert: w.beta * w.ag, einheit: 'm/s²' },
        ];
    },
    pruefen(p: TWerte): string[] {
        const w = werte(p);
        const f: string[] = [];
        if (!(w.ag >= 0)) f.push(msg('a_g muss eine Zahl ≥ 0 sein.'));
        if (!(w.S > 0)) f.push(msg('Der Bodenparameter S muss größer als null sein.'));
        if (!(w.TB >= 0 && w.TC > 0 && w.TB <= w.TC && w.TC <= w.TD)) f.push(msg('Die Kontrollperioden müssen der Größe nach geordnet sein: 0 ≤ T_B ≤ T_C ≤ T_D, T_C > 0.'));
        if (!(w.beta0 >= 1)) f.push(msg('Der Faktor β_0 muss mindestens 1 sein.'));
        if (!(w.q > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
        if (!(w.beta >= 0)) f.push(msg('β muss eine Zahl ≥ 0 sein.'));
        return f;
    },
    hinweise(_p: TWerte): string[] {
        return [msg('Die Form des Spektrums ist die von EN 1998-1, 3.2.2.5, der erste Ast beginnt bei 2/3 · a_g · S. Auch das Ersatzkraftverfahren mit seiner Grenze für T_1, der Beiwert θ und die Stockwerksverschiebung folgen EN 1998-1. Prüfe selbst, ob deine Norm davon abweicht. Ein vertikales Spektrum gibt es hier nicht.')];
    },
    tc: (p: TWerte) => werte(p).TC,
    t1_grenze: (p: TWerte) => ({ T: Math.min(4 * werte(p).TC, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
};
