// Spektrum als Wertetabelle (T, S_d), eingefügt aus der Zwischenablage, linear interpoliert, außerhalb konstant.
// Zwei Einträge in der Liste: frei und „DIN EN 1998-1/NA:2023-11“ mit der GFZ-Abfrage als Quelle (die Werte des
// Standorts gibt das GFZ aus; wie daraus das Bemessungsspektrum wird, regelt der NA, z. B. Faktor γ_I/q).

import { msg } from '@lit/localize';
import { G_ERDE } from '../zeitverlauf';
import { interpoliere, tabelle_lesen, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

function einheit_faktor(p: TWerte): number {
    return (p.einheit === 'g' ? G_ERDE : 1.0) * zahl_aus(p.faktor);
}

function tabellen_spektrum(id: string, name: () => string, quelle?: { text: () => string; url: string }): TSpektrum {
    return {
        id, name, quelle,
        parameter: [
            {
                id: 'tabelle', text: () => msg('Wertetabelle T [s], S'), art: 'tabelle', vorgabe: '',
                hilfe: () => msg('Zwei Spalten T und S je Zeile, aus der Zwischenablage einfügen (Tabulator, Semikolon oder Leerzeichen; Komma oder Punkt).'),
            },
            {
                id: 'einheit', text: () => msg('Einheit von S'), art: 'auswahl', vorgabe: 'ms2',
                auswahl: [{ wert: 'ms2', text: () => 'm/s²' }, { wert: 'g', text: () => 'g (9,81 m/s²)' }],
            },
            { id: 'faktor', text: () => msg('Faktor'), art: 'zahl', vorgabe: '1', hilfe: () => msg('z. B. γ_I/q, wenn ein elastisches Spektrum eingefügt wird') },
        ],
        richtungen: ['h'],
        sd(T: number, p: TWerte, _r: TRichtung): number {
            const t = tabelle_lesen(p.tabelle);
            return interpoliere(t.T, t.S, T) * einheit_faktor(p);
        },
        kennwerte(p: TWerte, _r: TRichtung): TKennwert[] {
            const t = tabelle_lesen(p.tabelle);
            if (t.T.length === 0) return [];
            const f = einheit_faktor(p);
            return [
                { name: msg('Zeilen'), wert: t.T.length, einheit: '' },
                { name: 'T_min', wert: t.T[0], einheit: 's' }, { name: 'T_max', wert: t.T[t.T.length - 1], einheit: 's' },
                { name: 'max S_d', wert: Math.max(...t.S) * f, einheit: 'm/s²' },
            ];
        },
        pruefen(p: TWerte): string[] {
            const f: string[] = [];
            const t = tabelle_lesen(p.tabelle);
            if (t.fehler) f.push(msg('Wertetabelle: Zahlen nicht lesbar in') + ' ' + t.fehler);
            if (t.T.length < 2) f.push(msg('Die Wertetabelle braucht mindestens zwei Zeilen.'));
            for (let i = 1; i < t.T.length; i++) if (!(t.T[i] > t.T[i - 1])) { f.push(msg('Die Perioden T müssen aufsteigend sein.')); break; }
            if (t.S.some((s) => s < 0)) f.push(msg('Die Spektralwerte dürfen nicht negativ sein.'));
            if (!(zahl_aus(p.faktor) > 0)) f.push(msg('Der Faktor muss größer als null sein.'));
            return f;
        },
    };
}

export const tabelle_frei = tabellen_spektrum('TABELLE', () => msg('Wertetabelle'));

export const tabelle_na2023 = tabellen_spektrum('NA2023_TABELLE', () => msg('DIN EN 1998-1/NA:2023-11 (Wertetabelle aus der GFZ-Abfrage)'),
    { text: () => msg('Spektrum beim GFZ abfragen'), url: 'https://d-eqhaz16.gfz.de/' });
