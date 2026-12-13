// Lastfall-Kategorien nach EC 0 (Stufe 7, Schritt 1): Kategorie, ψ0/ψ1/ψ2, Gruppe und „liefert Masse“ je Lastfall.
//
// Die Werte stehen in der Lastfalltabelle (id_lastfaelle_tabelle) in den Spalten
//   1 Bezeichnung, 2 Kategorie, 3 ψ0, 4 ψ1, 5 ψ2, 6 Gruppe, 7 liefert Masse
// und in der Datei als Zeilen von loadcases in derselben Reihenfolge (ab Dateiversion 11; ältere Dateien haben nur
// die Bezeichnung, dann gilt: keine Kategorie, keine ψ, keine Gruppe, keine Masse).
//
// ψ-Werte nach DIN EN 1990/NA:2010-12, Tabelle NA.A.1.1 (stimmen für diese Kategorien mit den empfohlenen Werten
// der EN 1990, Tabelle A1.1, überein). Ohne Kategorie verhält sich ein Lastfall wie bisher.
// Ausgewertet werden die Werte erst in den nächsten Schritten (Massen aus Lasten, Faktoren nach EC 0).

import { msg } from '@lit/localize';
import { testNumber } from './utility';

export interface TKategorie {
    kuerzel: string;                       // gespeicherter Wert, '' = keine Kategorie
    text: () => string;                    // angezeigter Text (übersetzt)
    psi: [number, number, number] | null;  // ψ0, ψ1, ψ2 (null: ständig, Vorspannung, außergewöhnlich, Erdbeben)
    masse: boolean;                        // Voreinstellung „liefert Masse“ (EC 8, 3.2.4)
}

export const KATEGORIEN: TKategorie[] = [
    { kuerzel: '', text: () => '–', psi: null, masse: false },
    { kuerzel: 'G', text: () => msg('G ständig'), psi: null, masse: true },
    { kuerzel: 'P', text: () => msg('P Vorspannung'), psi: null, masse: false },
    { kuerzel: 'QA', text: () => msg('Nutzlast A Wohnräume'), psi: [0.7, 0.5, 0.3], masse: true },
    { kuerzel: 'QB', text: () => msg('Nutzlast B Büros'), psi: [0.7, 0.5, 0.3], masse: true },
    { kuerzel: 'QC', text: () => msg('Nutzlast C Versammlungsräume'), psi: [0.7, 0.7, 0.6], masse: true },
    { kuerzel: 'QD', text: () => msg('Nutzlast D Verkaufsräume'), psi: [0.7, 0.7, 0.6], masse: true },
    { kuerzel: 'QE', text: () => msg('Nutzlast E Lager'), psi: [1.0, 0.9, 0.8], masse: true },
    { kuerzel: 'QF', text: () => msg('Nutzlast F Fahrzeuge ≤ 30 kN'), psi: [0.7, 0.7, 0.6], masse: true },
    { kuerzel: 'QG', text: () => msg('Nutzlast G Fahrzeuge 30–160 kN'), psi: [0.7, 0.5, 0.3], masse: true },
    { kuerzel: 'QH', text: () => msg('Nutzlast H Dächer'), psi: [0, 0, 0], masse: false },
    { kuerzel: 'S1', text: () => msg('Schnee bis 1000 m ü. NN'), psi: [0.5, 0.2, 0], masse: true },
    { kuerzel: 'S2', text: () => msg('Schnee über 1000 m ü. NN'), psi: [0.7, 0.5, 0.2], masse: true },
    { kuerzel: 'W', text: () => msg('Wind'), psi: [0.6, 0.2, 0], masse: false },
    { kuerzel: 'T', text: () => msg('Temperatur'), psi: [0.6, 0.5, 0], masse: false },
    { kuerzel: 'SE', text: () => msg('Baugrundsetzungen'), psi: [1.0, 1.0, 1.0], masse: false },
    { kuerzel: 'Q', text: () => msg('sonstige veränderliche'), psi: [0.8, 0.7, 0.5], masse: false },
    { kuerzel: 'A', text: () => msg('A außergewöhnlich'), psi: null, masse: false },
    { kuerzel: 'AE', text: () => msg('AE Erdbeben'), psi: null, masse: false },
];

// Spalten der Lastfalltabelle
export const SP_BEZ = 1, SP_KAT = 2, SP_PSI0 = 3, SP_GRUPPE = 6, SP_MASSE = 7;
export const N_SPALTEN_LASTFALL = 7;

/** Kategorie zum Kürzel, unbekannte Kürzel wie „keine Kategorie“ */
export function kategorie(kuerzel: string): TKategorie {
    return KATEGORIEN.find((k) => k.kuerzel === kuerzel) ?? KATEGORIEN[0];
}

/** ψ-Wert als Text für das Zahlenfeld der Tabelle (Dezimalpunkt, '' für keinen Wert) */
export function psi_text(wert: number | null): string {
    return wert === null ? '' : String(wert);
}

/** Überschriften der Lastfalltabelle als Attributwert für columns bzw. columns_languagechanged */
export function lastfall_columns(): string {
    return JSON.stringify([msg('Lastfall'), msg('Bezeichnung (optional)'), msg('Kategorie (EC 0)'),
        'ψ<sub>0</sub>', 'ψ<sub>1</sub>', 'ψ<sub>2</sub>', msg('Gruppe'), msg('liefert Masse')]);
}

function tabelle(shadow: ShadowRoot): any {
    return shadow.getElementById('id_lastfaelle_tabelle');
}

/** Auswahlliste der Kategorien (beim Start und nach Sprachwechsel), gewählte Werte bleiben */
export function lastfall_tabelle_init(shadow: ShadowRoot) {
    const tab = tabelle(shadow);
    tab?.set_auswahl?.(SP_KAT, KATEGORIEN.map((k) => ({ wert: k.kuerzel, text: k.text() })));
}

/** Ereignis 'zelle-geaendert' der Lastfalltabelle: neue Kategorie belegt ψ und „liefert Masse“ vor */
export function lastfall_zelle_geaendert(ev: CustomEvent) {
    const { zeile, spalte, wert } = ev.detail as { zeile: number; spalte: number; wert: string };
    if (spalte !== SP_KAT) return;
    const tab = (ev.currentTarget ?? ev.target) as any;
    const kat = kategorie(wert);
    for (let j = 0; j < 3; j++) tab.set_wert(zeile, SP_PSI0 + j, kat.psi ? psi_text(kat.psi[j]) : '');
    tab.set_wert(zeile, SP_MASSE, kat.masse);
}

/** Zeile von loadcases aus der Datei in die Tabelle (fehlende Spalten älterer Dateien: leer bzw. ohne Masse) */
export function lastfall_zeile_setzen(shadow: ShadowRoot, iZeile: number, zeile: unknown) {
    const tab = tabelle(shadow);
    const z = Array.isArray(zeile) ? zeile : [zeile];
    for (let j = 1; j <= N_SPALTEN_LASTFALL; j++) {
        let wert = z[j - 1];
        if (wert === undefined || wert === null) wert = j === SP_MASSE ? 'false' : '';
        if (j === SP_KAT && !KATEGORIEN.some((k) => k.kuerzel === wert)) wert = '';
        tab?.set_wert(iZeile, j, String(wert));
    }
}

/** Zeile der Tabelle für loadcases in der Datei */
export function lastfall_zeile_lesen(shadow: ShadowRoot, iZeile: number): string[] {
    const tab = tabelle(shadow);
    const z: string[] = [];
    for (let j = 1; j <= N_SPALTEN_LASTFALL; j++) z.push(tab?.get_wert(iZeile, j) ?? '');
    return z;
}

//---------------------------------------------------------------------------------------------------------------
// Werte für die Rechnung und die Ausgabe, gelesen in rechnen.ts (read_lastfaelle)
//---------------------------------------------------------------------------------------------------------------

export let lastfall_kategorie: string[] = [];
export let lastfall_psi: ([number, number, number] | null)[] = [];   // null: keine ψ eingegeben
export let lastfall_gruppe: string[] = [];
export let lastfall_masse: boolean[] = [];

/** Kategorie, ψ, Gruppe und Masse aller Lastfälle aus der Tabelle lesen */
export function lastfall_daten_lesen(shadow: ShadowRoot, nlastfaelle: number) {
    const tab = tabelle(shadow);
    const shad = tab?.shadowRoot?.getElementById('mytable');
    lastfall_kategorie = []; lastfall_psi = []; lastfall_gruppe = []; lastfall_masse = [];
    for (let i = 1; i <= nlastfaelle; i++) {
        lastfall_kategorie.push(kategorie(tab?.get_wert(i, SP_KAT) ?? '').kuerzel);
        const psi: number[] = [];
        let leer = true;
        for (let j = 0; j < 3; j++) {
            const t = String(tab?.get_wert(i, SP_PSI0 + j) ?? '').trim();
            if (t !== '') leer = false;
            psi.push(t === '' ? 0 : Number(testNumber(t, i, SP_PSI0 + j, shad)));
        }
        lastfall_psi.push(leer ? null : psi as [number, number, number]);
        lastfall_gruppe.push(String(tab?.get_wert(i, SP_GRUPPE) ?? '').trim());
        lastfall_masse.push(tab?.get_wert(i, SP_MASSE) === 'true');
    }
}

/** true, wenn irgendein Lastfall Kategorie, ψ, Gruppe oder Masse hat (dann erweiterte Ausgabe) */
export function hat_lastfall_kategorien(): boolean {
    return lastfall_kategorie.some((k) => k !== '') || lastfall_psi.some((p) => p !== null)
        || lastfall_gruppe.some((g) => g !== '') || lastfall_masse.some((m) => m);
}
