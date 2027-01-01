// Eigene Normen: Der Benutzer gibt die Werte seiner Norm (Baugrundklassen mit S, T_B, T_C, T_D, dazu β_0, Beginn des ersten
// Astes und β) einmal ein, danach steht sie wie die eingebauten Normen in der Auswahlliste. Dialog in
// components/dr-eigene-normen.ts.
//
// Die Liste steht im localStorage und kann als JSON-Datei gesichert, von Hand ergänzt und wieder eingelesen werden:
//   { "format": "d2beam-eigene-normen", "version": 1, "normen": [ { "name", "quelle", "beta0", "a0", "beta",
//     "klassen": [ { "name", "S", "T_B", "T_C", "T_D" }, … ] }, … ] }
// Unbekannte Felder (z. B. Bemerkungen) bleiben in der Liste und in der Datei erhalten.
//
// Ein Projekt speichert die Werte seiner Norm selbst (TAntwortspektrum.norm, TSpektrumBeben.norm). Eine spätere Änderung
// der Liste ändert ein Projekt deshalb nicht, und auf einem anderen Rechner rechnet es ohne die Liste.

import { msg, str } from '@lit/localize';
import { sd_vier_aeste, se_vier_aeste, zahl_aus, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from './spektrum';

export interface TNormKlasse {
    name: string;
    S: number;
    T_B: number;                         // s
    T_C: number;
    T_D: number;
}

export interface TEigeneNorm {
    name: string;
    quelle: string;                      // Bemerkung, z. B. Fundstelle der Werte
    beta0: number;                       // Plateau des elastischen Spektrums β_0 · a_g · S
    a0: number;                          // Beginn des ersten Astes bei T = 0: a0 · a_g · S
    beta: number;                        // Untergrenze β · a_g, 0 = keine
    klassen: TNormKlasse[];
}

export const NAME_MAX = 60;
export const KLASSE_MAX = 12;
export const QUELLE_MAX = 200;

const SCHLUESSEL = 'd2beam_eigene_normen';
const FORMAT = 'd2beam-eigene-normen';
const KENNUNG = 'EIGEN:';                // id des Spektrums: EIGEN:<Name>

//------------------------------------------------------------------------------------------------
export function norm_id(norm: TEigeneNorm): string {
    //--------------------------------------------------------------------------------------------
    return KENNUNG + norm.name;
}

//------------------------------------------------------------------------------------------------
export function neue_norm(): TEigeneNorm {
    //--------------------------------------------------------------------------------------------
    // Vorlage für eine neue Norm: empfohlene Werte der EN 1998-1, Tabelle 3.2 (Typ 1)
    return {
        name: '', quelle: '', beta0: 2.5, a0: 0.6667, beta: 0.2,
        klassen: [
            { name: 'A', S: 1.0, T_B: 0.15, T_C: 0.4, T_D: 2.0 },
            { name: 'B', S: 1.2, T_B: 0.15, T_C: 0.5, T_D: 2.0 },
            { name: 'C', S: 1.15, T_B: 0.2, T_C: 0.6, T_D: 2.0 },
            { name: 'D', S: 1.35, T_B: 0.2, T_C: 0.8, T_D: 2.0 },
            { name: 'E', S: 1.4, T_B: 0.15, T_C: 0.5, T_D: 2.0 },
        ],
    };
}

//------------------------------------------------------------------------------------------------
function ist_objekt(d: any): boolean {
    //--------------------------------------------------------------------------------------------
    return d !== null && typeof d === 'object' && !Array.isArray(d);
}

//------------------------------------------------------------------------------------------------
function text_aus(wert: any): string {
    //--------------------------------------------------------------------------------------------
    if (typeof wert === 'string' || typeof wert === 'number') return String(wert).trim();
    return '';
}

//------------------------------------------------------------------------------------------------
function zahl_mit_vorgabe(wert: any, vorgabe: number): number {
    //--------------------------------------------------------------------------------------------
    // ein fehlendes Feld ergibt die Vorgabe, ein leeres oder falsches NaN
    if (wert === undefined) return vorgabe;
    return zahl_aus(text_aus(wert));
}

//------------------------------------------------------------------------------------------------
function klasse_lesen(d: any, nr: number, namen: string[], fehler: string[]): TNormKlasse {
    //--------------------------------------------------------------------------------------------
    const name = text_aus(d.name);
    const k: TNormKlasse = {
        ...d, name: name, S: zahl_aus(text_aus(d.S)), T_B: zahl_aus(text_aus(d.T_B)), T_C: zahl_aus(text_aus(d.T_C)), T_D: zahl_aus(text_aus(d.T_D)),
    };
    let wo = msg(str`Baugrundklasse ${name}`);
    if (name === '') {
        wo = msg(str`Zeile ${nr}`);
        fehler.push(wo + ': ' + msg('Der Name der Baugrundklasse fehlt.'));
    } else if (namen.includes(name)) {
        fehler.push(wo + ': ' + msg('Diese Baugrundklasse gibt es schon.'));
    }
    if (name.length > KLASSE_MAX) fehler.push(wo + ': ' + msg(str`Der Name darf höchstens ${KLASSE_MAX} Zeichen haben.`));
    if (/[<>]/.test(name)) fehler.push(wo + ': ' + msg('Der Name darf die Zeichen < und > nicht enthalten.'));
    if (!(k.S > 0)) fehler.push(wo + ': ' + msg('Der Bodenparameter S muss größer als null sein.'));
    if (!(k.T_B >= 0 && k.T_C > 0 && k.T_B <= k.T_C && k.T_C <= k.T_D)) {
        fehler.push(wo + ': ' + msg('Die Kontrollperioden müssen der Größe nach geordnet sein: 0 ≤ T_B ≤ T_C ≤ T_D, T_C > 0.'));
    }
    return k;
}

//------------------------------------------------------------------------------------------------
export function norm_lesen(d: any): { norm: TEigeneNorm | null; fehler: string[] } {
    //--------------------------------------------------------------------------------------------
    // Norm aus dem Dialog, einer Datei oder dem Projekt prüfen; Zahlen dürfen auch Texte sein. norm = null bei Fehlern
    const fehler: string[] = [];
    if (!ist_objekt(d)) return { norm: null, fehler: [msg('Das ist keine Norm.')] };

    const name = text_aus(d.name);
    if (name === '') fehler.push(msg('Der Name der Norm fehlt.'));
    if (name.length > NAME_MAX) fehler.push(msg(str`Der Name darf höchstens ${NAME_MAX} Zeichen haben.`));
    if (/[<>]/.test(name)) fehler.push(msg('Der Name darf die Zeichen < und > nicht enthalten.'));
    const quelle = text_aus(d.quelle).slice(0, QUELLE_MAX);

    const beta0 = zahl_mit_vorgabe(d.beta0, 2.5);
    const a0 = zahl_mit_vorgabe(d.a0, 0.6667);
    const beta = zahl_mit_vorgabe(d.beta, 0.2);
    if (!(beta0 >= 1)) fehler.push(msg('Der Faktor β_0 muss mindestens 1 sein.'));
    if (!(a0 >= 0)) fehler.push(msg('Der Beginn des ersten Astes muss eine Zahl ≥ 0 sein.'));
    if (!(beta >= 0)) fehler.push(msg('β muss eine Zahl ≥ 0 sein.'));

    const klassen: TNormKlasse[] = [];
    const namen: string[] = [];
    if (Array.isArray(d.klassen)) {
        for (let i = 0; i < d.klassen.length; i++) {
            if (!ist_objekt(d.klassen[i])) {
                fehler.push(msg(str`Zeile ${i + 1}`) + ': ' + msg('Das ist keine Baugrundklasse.'));
                continue;
            }
            const klasse = klasse_lesen(d.klassen[i], i + 1, namen, fehler);
            klassen.push(klasse);
            namen.push(klasse.name);
        }
    }
    if (klassen.length === 0) fehler.push(msg('Die Norm braucht mindestens eine Baugrundklasse.'));

    if (fehler.length > 0) return { norm: null, fehler: fehler };
    // erst die bekannten Felder (Reihenfolge in der Datei), dann die unbekannten aus d
    const bekannt = { name: name, quelle: quelle, beta0: beta0, a0: a0, beta: beta };
    const norm: TEigeneNorm = Object.assign({}, bekannt, d, bekannt, { klassen: klassen });
    return { norm: norm, fehler: fehler };
}

//------------------------------------------------------------------------------------------------
export function norm_fuer_projekt(norm: TEigeneNorm): TEigeneNorm {
    //--------------------------------------------------------------------------------------------
    // Kopie nur mit den Feldern, die d2beam kennt, immer in derselben Reihenfolge
    const klassen: TNormKlasse[] = [];
    for (const k of norm.klassen) klassen.push({ name: k.name, S: k.S, T_B: k.T_B, T_C: k.T_C, T_D: k.T_D });
    return { name: norm.name, quelle: norm.quelle, beta0: norm.beta0, a0: norm.a0, beta: norm.beta, klassen: klassen };
}

//------------------------------------------------------------------------------------------------
export function norm_aus_projekt(d: any, id: string): TEigeneNorm | null {
    //--------------------------------------------------------------------------------------------
    // Norm aus einer Eingabedatei; null, wenn sie fehlt, fehlerhaft ist oder nicht zur id des Spektrums gehört
    if (d === undefined || d === null) return null;
    const { norm } = norm_lesen(d);
    if (!norm || norm_id(norm) !== id) return null;
    return norm_fuer_projekt(norm);
}

//------------------------------------------------------------------------------------------------
export function gleiche_werte(a: TEigeneNorm | null | undefined, b: TEigeneNorm | null | undefined): boolean {
    //--------------------------------------------------------------------------------------------
    // rechnen beide Normen gleich? Die Bemerkung zur Quelle zählt nicht
    if (!a || !b) return !a && !b;
    const text_a = JSON.stringify({ ...norm_fuer_projekt(a), quelle: '' });
    const text_b = JSON.stringify({ ...norm_fuer_projekt(b), quelle: '' });
    return text_a === text_b;
}

//------------------------------------------------------------------------------------------------
// Liste im Browser
//------------------------------------------------------------------------------------------------
export function normen_text(normen: TEigeneNorm[]): string {
    //--------------------------------------------------------------------------------------------
    // Inhalt der JSON-Datei, eingerückt, damit man sie im Texteditor ergänzen kann; jede Baugrundklasse in einer Zeile.
    // Zeilenumbrüche innerhalb von Texten schreibt JSON.stringify als \n, echte Umbrüche gehören also immer zur Einrückung
    const text = JSON.stringify({ format: FORMAT, version: 1, normen: normen }, null, 2);
    const kompakt = text.replace(/\{\n\s+[^{}[\]]*\n\s+\}/g, (objekt) => objekt.replace(/\n\s*/g, ' '));
    return kompakt + '\n';
}

//------------------------------------------------------------------------------------------------
export function normen_aus_text(text: string): { normen: TEigeneNorm[]; fehler: string[] } {
    //--------------------------------------------------------------------------------------------
    // JSON-Datei lesen: ganze Liste, nur das Feld normen oder eine einzelne Norm
    let daten: any;
    try {
        daten = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch (error: any) {
        return { normen: [], fehler: [msg('Die Datei ist kein gültiges JSON:') + ' ' + String(error?.message ?? error)] };
    }
    let liste: any[] = [];
    if (Array.isArray(daten)) liste = daten;
    else if (Array.isArray(daten?.normen)) liste = daten.normen;
    else if (ist_objekt(daten) && Array.isArray(daten.klassen)) liste = [daten];
    if (liste.length === 0) return { normen: [], fehler: [msg('Die Datei enthält keine Normen.')] };

    const normen: TEigeneNorm[] = [];
    const fehler: string[] = [];
    for (let i = 0; i < liste.length; i++) {
        const gelesen = norm_lesen(liste[i]);
        let wo = text_aus(liste[i]?.name);
        if (wo === '') wo = msg(str`Norm ${i + 1}`);
        for (const f of gelesen.fehler) fehler.push(wo + ': ' + f);
        if (!gelesen.norm) continue;
        if (normen.some((n) => n.name === gelesen.norm!.name)) {
            fehler.push(wo + ': ' + msg('Dieser Name kommt in der Datei mehrmals vor.'));
            continue;
        }
        normen.push(gelesen.norm);
    }
    return { normen: normen, fehler: fehler };
}

//------------------------------------------------------------------------------------------------
export function gespeicherte_normen(): TEigeneNorm[] {
    //--------------------------------------------------------------------------------------------
    let text: string | null = null;
    try {
        text = window.localStorage.getItem(SCHLUESSEL);
    } catch (error) {
        console.error('gespeicherte_normen', error);
    }
    if (!text) return [];
    return normen_aus_text(text).normen;
}

//------------------------------------------------------------------------------------------------
export function normen_speichern(normen: TEigeneNorm[]): boolean {
    //--------------------------------------------------------------------------------------------
    // false = der Browser hat nicht gespeichert (Speicher voll oder gesperrt)
    const sortiert = normen.slice();
    sortiert.sort((a, b) => a.name.localeCompare(b.name));
    try {
        if (sortiert.length === 0) window.localStorage.removeItem(SCHLUESSEL);
        else window.localStorage.setItem(SCHLUESSEL, normen_text(sortiert));
    } catch (error) {
        console.error('normen_speichern', error);
        return false;
    }
    return true;
}

//------------------------------------------------------------------------------------------------
export function gespeicherte_norm(name: string): TEigeneNorm | undefined {
    //--------------------------------------------------------------------------------------------
    return gespeicherte_normen().find((n) => n.name === name);
}

//------------------------------------------------------------------------------------------------
export function normen_auswahl(projekt: TEigeneNorm | null | undefined): TEigeneNorm[] {
    //--------------------------------------------------------------------------------------------
    // Normen für die Auswahlliste: die gespeicherten; die Norm des Projekts geht der gespeicherten mit gleichem Namen vor
    const liste: TEigeneNorm[] = [];
    let gefunden = false;
    for (const n of gespeicherte_normen()) {
        if (projekt && n.name === projekt.name) {
            liste.push(projekt);
            gefunden = true;
        } else {
            liste.push(norm_fuer_projekt(n));
        }
    }
    if (projekt && !gefunden) liste.push(projekt);
    return liste;
}

//------------------------------------------------------------------------------------------------
export function norm_zu_id(id: string, projekt: TEigeneNorm | null | undefined): TEigeneNorm | null {
    //--------------------------------------------------------------------------------------------
    for (const n of normen_auswahl(projekt)) {
        if (norm_id(n) === id) return n;
    }
    return null;
}

//------------------------------------------------------------------------------------------------
export function werte_mit_klasse(norm: TEigeneNorm, werte: TWerte | undefined): TWerte | undefined {
    //--------------------------------------------------------------------------------------------
    // gibt es die gewählte Baugrundklasse in dieser Norm nicht, gilt die erste
    if (!werte || werte.klasse === undefined) return werte;
    if (norm.klassen.some((k) => k.name === werte.klasse)) return werte;
    return { ...werte, klasse: norm.klassen[0].name };
}

//------------------------------------------------------------------------------------------------
export function eigenes_spektrum(norm: TEigeneNorm): TSpektrum {
    //--------------------------------------------------------------------------------------------
    // Spektrum mit vier Ästen wie EN 1998-1, 3.2.2.5, nur waagerecht
    let a0 = norm.a0;
    if (Math.abs(a0 - 2 / 3) < 1e-4) a0 = 2 / 3;        // im Dialog und in der Datei steht 0.6667

    const klasse = (p: TWerte): TNormKlasse => {
        const k = norm.klassen.find((x) => x.name === p.klasse);
        if (k) return k;
        return { name: '', S: NaN, T_B: NaN, T_C: NaN, T_D: NaN };
    };
    const bemessung_ag = (p: TWerte) => zahl_aus(p.gamma_I) * zahl_aus(p.agR);

    return {
        id: norm_id(norm),
        name: () => norm.name,
        parameter: [
            {
                id: 'klasse', text: () => msg('Baugrundklasse'), art: 'auswahl', vorgabe: norm.klassen[0].name,
                auswahl: norm.klassen.map((k) => ({ wert: k.name, text: () => k.name })),
            },
            { id: 'agR', text: () => msg('Referenz-Bodenbeschleunigung a_gR'), art: 'zahl', einheit: 'm/s²', vorgabe: '1.0' },
            { id: 'gamma_I', text: () => msg('Bedeutungsbeiwert γ_I'), art: 'zahl', vorgabe: '1.0' },
            { id: 'q', text: () => msg('Verhaltensbeiwert q'), art: 'zahl', vorgabe: '1.5' },
        ],
        richtungen: ['h'],
        sd(T: number, p: TWerte, _r: TRichtung): number {
            const k = klasse(p);
            const ag = bemessung_ag(p);
            return sd_vier_aeste(T, ag, k.S, k.T_B, k.T_C, k.T_D, zahl_aus(p.q), norm.beta0, a0, norm.beta * ag);
        },
        se(T: number, p: TWerte, _r: TRichtung): number {
            const k = klasse(p);
            return se_vier_aeste(T, bemessung_ag(p), k.S, k.T_B, k.T_C, k.T_D, norm.beta0);
        },
        kennwerte(p: TWerte, _r: TRichtung): TKennwert[] {
            const k = klasse(p);
            const ag = bemessung_ag(p);
            return [
                { name: 'a_g', wert: ag, einheit: 'm/s²' }, { name: 'S', wert: k.S, einheit: '' },
                { name: 'T_B', wert: k.T_B, einheit: 's' }, { name: 'T_C', wert: k.T_C, einheit: 's' }, { name: 'T_D', wert: k.T_D, einheit: 's' },
                { name: 'β_0', wert: norm.beta0, einheit: '' },
                { name: 'a_g·S·β_0/q', wert: ag * k.S * norm.beta0 / zahl_aus(p.q), einheit: 'm/s²' },
                { name: 'β·a_g', wert: norm.beta * ag, einheit: 'm/s²' },
            ];
        },
        pruefen(p: TWerte): string[] {
            const f: string[] = [];
            if (klasse(p).name === '') f.push(msg(str`Die Baugrundklasse „${p.klasse}“ gibt es in dieser Norm nicht.`));
            if (!(zahl_aus(p.agR) >= 0)) f.push(msg('a_gR muss eine Zahl ≥ 0 sein.'));
            if (!(zahl_aus(p.gamma_I) > 0)) f.push(msg('Der Bedeutungsbeiwert γ_I muss größer als null sein.'));
            if (!(zahl_aus(p.q) > 0)) f.push(msg('Der Verhaltensbeiwert q muss größer als null sein.'));
            return f;
        },
        hinweise(_p: TWerte): string[] {
            const h: string[] = [];
            if (norm.quelle !== '') h.push(norm.quelle);
            h.push(msg('Eigene Norm: Die Form des Spektrums, das Ersatzkraftverfahren mit seiner Grenze für T_1, der Beiwert θ und die Stockwerksverschiebung folgen EN 1998-1. Prüfe selbst, ob deine Norm davon abweicht. Ein vertikales Spektrum gibt es hier nicht.'));
            return h;
        },
        tc: (p: TWerte) => klasse(p).T_C,
        t1_grenze: (p: TWerte) => ({ T: Math.min(4 * klasse(p).T_C, 2.0), text: 'T_1 ≤ min(4 T_C; 2,0 s) (EN 1998-1, 4.3.3.2.1, Gl. 4.4)' }),
    };
}
