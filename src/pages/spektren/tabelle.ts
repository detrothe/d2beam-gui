// Spektrum als Wertetabelle (T, S_d), eingefügt aus der Zwischenablage, linear interpoliert, außerhalb konstant.
// Zwei Einträge in der Liste: frei und „aus der GFZ-Abfrage“ mit dem GFZ als Quelle (Standortspektrum des GFZ;
// das Normspektrum nach DIN EN 1998-1/NA:2023-11 steht in na2023.ts, dort genügt S_aP,R; Faktor z. B. γ_I/q).
// Eingefügte Daten der GFZ-Seite (gfz.ts) werden erkannt; dann gilt die gewählte Fraktile, Einheit m/s².

import { msg } from '@lit/localize';
import { G_ERDE } from '../zeitverlauf';
import { interpoliere, tabelle_lesen, zahl_aus, type TKennwert, type TParameter, type TRichtung, type TSpektrum, type TWerte } from './spektrum';
import { gfz_auswahl, gfz_lesen, type TFraktil, type TGfzDaten } from './gfz';

/** Werte der Tabelle: zwei Spalten T, S oder Daten der GFZ-Seite (dann die gewählte Fraktile, Einheit m/s²) */
function werte_lesen(p: TWerte): { T: number[]; S: number[]; fehler: string; gfz: TGfzDaten | null } {
    const g = gfz_lesen(p.tabelle);
    if (g) {
        const fr = (p.fraktil ?? 'mean') as TFraktil;
        const S = g.werte[fr] ?? [];
        const fehler = S.length !== g.T.length ? msg('GFZ-Daten: zu den Perioden fehlen Werte der gewählten Fraktile') : '';
        return { T: g.T, S, fehler, gfz: g };
    }
    return { ...tabelle_lesen(p.tabelle), gfz: null };
}

function einheit_faktor(p: TWerte, gfz: boolean): number {
    return (p.einheit === 'g' && !gfz ? G_ERDE : 1.0) * zahl_aus(p.faktor);
}

function tabellen_spektrum(id: string, name: () => string, quelle?: TSpektrum['quelle'], mit_fraktil = false): TSpektrum {
    const parameter: TParameter[] = [
        {
            id: 'tabelle', text: () => msg('Wertetabelle T [s], S'), art: 'tabelle', vorgabe: '',
            hilfe: () => msg('Zwei Spalten T und S je Zeile, aus der Zwischenablage einfügen (Tabulator, Semikolon oder Leerzeichen; Komma oder Punkt). Daten der GFZ-Seite (download as Text/CSV oder JSON) werden erkannt.'),
        },
        {
            id: 'einheit', text: () => msg('Einheit von S'), art: 'auswahl', vorgabe: 'ms2',
            auswahl: [{ wert: 'ms2', text: () => 'm/s²' }, { wert: 'g', text: () => 'g (9,81 m/s²)' }],
        },
        { id: 'faktor', text: () => msg('Faktor'), art: 'zahl', vorgabe: '1', hilfe: () => msg('z. B. γ_I/q, wenn ein elastisches Spektrum eingefügt wird') },
    ];
    if (mit_fraktil) parameter.splice(1, 0, {
        id: 'fraktil', text: () => msg('GFZ-Werte'), art: 'auswahl', vorgabe: 'mean',
        auswahl: [{ wert: 'mean', text: () => msg('Mittelwert (mean)') }, { wert: 'median', text: () => msg('Median') },
        { wert: 'fractile84', text: () => msg('84%-Fraktile') }],
        hilfe: () => msg('nur bei eingefügten GFZ-Daten; nach DIN EN 1998-1/NA:2023-11 gilt der Mittelwert'),
    });
    return {
        id, name, quelle, parameter,
        richtungen: ['h'],
        sd(T: number, p: TWerte, _r: TRichtung): number {
            const t = werte_lesen(p);
            return interpoliere(t.T, t.S, T) * einheit_faktor(p, !!t.gfz);
        },
        kennwerte(p: TWerte, _r: TRichtung): TKennwert[] {
            const t = werte_lesen(p);
            if (t.T.length === 0) return [];
            const f = einheit_faktor(p, !!t.gfz);
            return [
                { name: t.gfz ? msg('GFZ-Daten, Perioden') : msg('Zeilen'), wert: t.T.length, einheit: '' },
                { name: 'T_min', wert: t.T[0], einheit: 's' }, { name: 'T_max', wert: t.T[t.T.length - 1], einheit: 's' },
                { name: 'max S_d', wert: Math.max(...t.S) * f, einheit: 'm/s²' },
            ];
        },
        pruefen(p: TWerte): string[] {
            const f: string[] = [];
            const t = werte_lesen(p);
            if (t.fehler) f.push(t.gfz ? t.fehler : msg('Wertetabelle: Zahlen nicht lesbar in') + ' ' + t.fehler);
            if (t.T.length < 2) f.push(msg('Die Wertetabelle braucht mindestens zwei Zeilen.'));
            for (let i = 1; i < t.T.length; i++) if (!(t.T[i] > t.T[i - 1])) { f.push(msg('Die Perioden T müssen aufsteigend sein.')); break; }
            if (t.S.some((s) => !(s >= 0))) f.push(msg('Die Spektralwerte dürfen nicht negativ sein.'));
            if (!(zahl_aus(p.faktor) > 0)) f.push(msg('Der Faktor muss größer als null sein.'));
            return f;
        },
    };
}

export const tabelle_frei = tabellen_spektrum('TABELLE', () => msg('Wertetabelle'));

export const tabelle_gfz = tabellen_spektrum('GFZ_TABELLE', () => msg('Wertetabelle aus der GFZ-Abfrage (Standortspektrum)'),
    { text: () => msg('Spektrum beim GFZ abfragen'), url: 'https://d-eqhaz16.gfz.de/', hinweis: gfz_auswahl }, true);
