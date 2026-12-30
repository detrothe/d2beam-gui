// Lastfall-Kategorien nach EC 0 (Stufe 7): Kategorie, ψ0/ψ1/ψ2, „liefert Masse“ und φ je Lastfall.
// Gedacht für die Massen aus Lasten beim Erdbebennachweis (EN 1998-1, 3.2.4); die Kombinationen geben die
// Studierenden selbst ein (keine automatische Kombinatorik, Entscheidung des Nutzers 14.12.2026). Außerdem
// unterscheidet die Kategorie am Bauablauf ständige und veränderliche Lastfälle (faktor_bau_q).
//
// Die Werte stehen in der Lastfalltabelle (id_lastfaelle_tabelle) in den Spalten
//   1 Bezeichnung, 2 Kategorie, 3 ψ0, 4 ψ1, 5 ψ2, 6 liefert Masse, 7 φ nach EN 1998-1, 4.2.4
// und in der Datei als Zeilen von loadcases (ab Dateiversion 11) in der Reihenfolge
//   Bezeichnung, Kategorie, ψ0, ψ1, ψ2, Gruppe, Masse, φ
// Die Gruppe gibt es nicht mehr; ihr Platz bleibt leer, damit alte Dateien und ältere Programmstände passen.
// Ältere Dateien haben nur die Bezeichnung, dann gilt: keine Kategorie, keine ψ, keine Masse.
//
// Vorbelegung der ψ-Werte wählbar (Auswahl über der Tabelle, Datei: psi_norm):
//   'DE' DIN EN 1990/NA:2010-12, Tabelle NA.A.1.1 (gilt nur in Deutschland),
//   'EN' empfohlene Werte der EN 1990, Tabelle A1.1 (dieselben Zahlen, aber ohne Baugrundsetzungen und sonstige
//        veränderliche, die gibt es dort nicht); andere Länder: Werte des Nationalen Anhangs selbst eintragen.
// Ohne Kategorie verhält sich ein Lastfall wie bisher.
// „liefert Masse“, ψ2 und φ bestimmen die Massen aus Lasten (Schritt 2, lastmassen.ts): Faktor ψ_E = φ·ψ2 für
// Lastfälle mit ψ-Werten, sonst 1.
// Schnee bei Erdbeben: mit der Vorbelegung 'DE' gilt ψ2 = 0,5 statt des Tabellenwerts (psi2_erdbeben).

import { msg } from '@lit/localize';
import { testNumber } from './utility';
import { getLocale } from './localization';

interface TKategorie {
    kuerzel: string;                       // gespeicherter Wert, '' = keine Kategorie
    text: () => string;                    // angezeigter Text (übersetzt)
    psi: [number, number, number] | null;  // ψ0, ψ1, ψ2 (null: ständig, Vorspannung, außergewöhnlich, Erdbeben)
    masse: boolean;                        // Voreinstellung „liefert Masse“ (EC 8, 3.2.4)
}

type TPsiNorm = 'DE' | 'EN';
let psi_norm: TPsiNorm = 'DE';
export function get_psi_norm(): TPsiNorm { return psi_norm; }

/** Voreinstellung aus der Sprache: Deutsch -> NA Deutschland, sonst empfohlene Werte */
function psi_norm_aus_sprache(): TPsiNorm {
    return getLocale().startsWith('de') ? 'DE' : 'EN';
}

const KATEGORIEN: TKategorie[] = [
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
export const SP_BEZ = 1, SP_KAT = 2, SP_PSI0 = 3, SP_MASSE = 6, SP_PHI = 7;
/** Tabellenspalte je Eintrag einer Zeile von loadcases in der Datei (0: früher Gruppe, bleibt leer) */
const DATEI_SPALTEN = [SP_BEZ, SP_KAT, SP_PSI0, SP_PSI0 + 1, SP_PSI0 + 2, 0, SP_MASSE, SP_PHI];

type TArt = '' | 'G' | 'P' | 'Q' | 'A' | 'AE';

/** Art der Einwirkung aus der Kategorie: ständig, Vorspannung, veränderlich, außergewöhnlich, Erdbeben */
export function kategorie_art(kuerzel: string): TArt {
    const k = kategorie(kuerzel).kuerzel;
    if (k === '' || k === 'G' || k === 'P' || k === 'A' || k === 'AE') return k as TArt;
    return 'Q';
}

/** Kategorie zum Kürzel, unbekannte Kürzel wie „keine Kategorie“ */
export function kategorie(kuerzel: string): TKategorie {
    return KATEGORIEN.find((k) => k.kuerzel === kuerzel) ?? KATEGORIEN[0];
}

/** Vorbelegung der ψ-Werte einer Kategorie nach der gewählten Norm */
function psi_vorbelegung(kat: TKategorie, norm: TPsiNorm = psi_norm): [number, number, number] | null {
    if (norm === 'EN' && (kat.kuerzel === 'SE' || kat.kuerzel === 'Q')) return null;   // nur im NA Deutschland
    return kat.psi;
}

/** ψ-Wert als Text für das Zahlenfeld der Tabelle (Dezimalpunkt, '' für keinen Wert) */
function psi_text(wert: number | null): string {
    return wert === null ? '' : String(wert);
}

/** Überschriften der Lastfalltabelle als Attributwert für columns bzw. columns_languagechanged */
export function lastfall_columns(): string {
    return JSON.stringify(['Lf', msg('Bezeichnung'), msg('Kategorie'),
        'ψ<sub>0</sub>', 'ψ<sub>1</sub>', 'ψ<sub>2</sub>', msg('Masse'), 'φ']);
}

function tabelle(shadow: ShadowRoot): any {
    return shadow.getElementById('id_lastfaelle_tabelle');
}

/** Auswahlliste der Kategorien (beim Start und nach Sprachwechsel), gewählte Werte bleiben */
export function lastfall_tabelle_init(shadow: ShadowRoot) {
    const tab = tabelle(shadow);
    tab?.set_auswahl?.(SP_KAT, KATEGORIEN.map((k) => ({ wert: k.kuerzel, text: k.text() })));
}

/** Spalten Kategorie bis φ ein- oder ausblenden (Funktionsumfang), die Werte bleiben erhalten */
export function lastfall_spalten_zeigen(shadow: ShadowRoot, zeigen: boolean) {
    const tab = tabelle(shadow);
    if (!tab?.shadowRoot?.getElementById('mytable')) return;
    for (let spalte = SP_KAT; spalte <= SP_PHI; spalte++) {
        if (zeigen) tab.show_column(spalte);
        else tab.hide_column(spalte);
    }
}

/** Ereignis 'zelle-geaendert' der Lastfalltabelle: neue Kategorie belegt ψ und „liefert Masse“ vor */
export function lastfall_zelle_geaendert(ev: CustomEvent) {
    const { zeile, spalte, wert } = ev.detail as { zeile: number; spalte: number; wert: string };
    if (spalte !== SP_KAT) return;
    const tab = (ev.currentTarget ?? ev.target) as any;
    const kat = kategorie(wert);
    const psi = psi_vorbelegung(kat);
    for (let j = 0; j < 3; j++) tab.set_wert(zeile, SP_PSI0 + j, psi ? psi_text(psi[j]) : '');
    tab.set_wert(zeile, SP_MASSE, kat.masse);
    tab.set_wert(zeile, SP_PHI, psi && kat.masse ? '1' : '');
}

/**
 * Norm der ψ-Vorbelegung setzen (Auswahl, Datei). Mit umstellen = true werden Zeilen, deren ψ-Werte noch der
 * Vorbelegung der alten Norm entsprechen, auf die neue umgestellt; von Hand geänderte Werte bleiben.
 */
export function set_psi_norm(shadow: ShadowRoot, norm: string | undefined | null, umstellen = false) {
    const neu: TPsiNorm = norm === 'EN' || norm === 'DE' ? norm : psi_norm_aus_sprache();
    const alt = psi_norm;
    psi_norm = neu;
    const sel = shadow.getElementById('id_psi_norm') as HTMLSelectElement | null;
    if (sel) sel.value = neu;
    if (!umstellen || alt === neu) return;
    const tab = tabelle(shadow);
    const n = Number(tab?.nZeilen ?? 0);
    for (let i = 1; i <= n; i++) {
        const kat = kategorie(tab.get_wert(i, SP_KAT));
        const pa = psi_vorbelegung(kat, alt), pn = psi_vorbelegung(kat, neu);
        const ist = [0, 1, 2].map((j) => String(tab.get_wert(i, SP_PSI0 + j)).trim());
        const war = [0, 1, 2].map((j) => pa ? psi_text(pa[j]) : '');
        if (ist.some((t, j) => t !== war[j] && !(t !== '' && war[j] !== '' && Number(t) === Number(war[j])))) continue;
        for (let j = 0; j < 3; j++) tab.set_wert(i, SP_PSI0 + j, pn ? psi_text(pn[j]) : '');
        if (!pn && String(tab.get_wert(i, SP_PHI)).trim() === '1') tab.set_wert(i, SP_PHI, '');
        else if (pn && !pa && kat.masse && String(tab.get_wert(i, SP_PHI)).trim() === '') tab.set_wert(i, SP_PHI, '1');
    }
}

/** Zeile von loadcases aus der Datei in die Tabelle (fehlende Spalten älterer Dateien: leer bzw. ohne Masse) */
export function lastfall_zeile_setzen(shadow: ShadowRoot, iZeile: number, zeile: unknown) {
    const tab = tabelle(shadow);
    const z = Array.isArray(zeile) ? zeile : [zeile];
    DATEI_SPALTEN.forEach((j, i) => {
        if (j === 0) return;
        let wert = z[i];
        if (wert === undefined || wert === null) wert = j === SP_MASSE ? 'false' : '';
        if (j === SP_KAT && !KATEGORIEN.some((k) => k.kuerzel === wert)) wert = '';
        tab?.set_wert(iZeile, j, String(wert));
    });
}

/** Zeile der Tabelle für loadcases in der Datei */
export function lastfall_zeile_lesen(shadow: ShadowRoot, iZeile: number): string[] {
    const tab = tabelle(shadow);
    return DATEI_SPALTEN.map((j) => j === 0 ? '' : tab?.get_wert(iZeile, j) ?? '');
}

//---------------------------------------------------------------------------------------------------------------
// Werte für die Rechnung und die Ausgabe, gelesen in rechnen.ts (read_lastfaelle)
//---------------------------------------------------------------------------------------------------------------

export let lastfall_kategorie: string[] = [];
export let lastfall_psi: ([number, number, number] | null)[] = [];   // null: keine ψ eingegeben
export let lastfall_masse: boolean[] = [];
export let lastfall_phi: (number | null)[] = [];                       // null: nicht eingegeben (= 1)

/** Kategorie, ψ, Masse und φ aller Lastfälle aus der Tabelle lesen */
export function lastfall_daten_lesen(shadow: ShadowRoot, nlastfaelle: number) {
    const tab = tabelle(shadow);
    const shad = tab?.shadowRoot?.getElementById('mytable');
    lastfall_kategorie = []; lastfall_psi = []; lastfall_masse = []; lastfall_phi = [];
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
        lastfall_masse.push(tab?.get_wert(i, SP_MASSE) === 'true');
        const t = String(tab?.get_wert(i, SP_PHI) ?? '').trim();
        lastfall_phi.push(t === '' ? null : Number(testNumber(t, i, SP_PHI, shad)));
    }
}

const PSI2_SCHNEE_ERDBEBEN = 0.5;

/**
 * true, wenn für den Lastfall bei Erdbeben ψ2 = 0,5 statt des Tabellenwerts gilt: Schnee, Vorbelegung 'DE'
 * (DIN EN 1998-1/NA, NDP zu 4.2.4(2)P) und ψ2 nicht von Hand geändert. Ein geänderter Wert bleibt maßgebend.
 */
function schneeregel_erdbeben(kuerzel: string, psi: [number, number, number]): boolean {
    if (psi_norm !== 'DE') return false;
    if (kuerzel !== 'S1' && kuerzel !== 'S2') return false;
    const vorbelegung = psi_vorbelegung(kategorie(kuerzel));
    return vorbelegung !== null && psi[2] === vorbelegung[2];
}

/** ψ2 eines Lastfalls für Erdbeben: Massen (EN 1998-1, Gl. 4.2) und Kombination 6.12; sonst gilt psi[2] */
export function psi2_erdbeben(kuerzel: string, psi: [number, number, number]): number {
    if (schneeregel_erdbeben(kuerzel, psi)) return PSI2_SCHNEE_ERDBEBEN;
    return psi[2];
}

/** Hinweis für Protokoll, PDF und Dialog, für welche Lastfälle die Schneeregel gilt ('' = für keinen) */
export function schneeregel_hinweis(): string {
    const nummern: string[] = [];
    for (let i = 0; i < lastfall_kategorie.length; i++) {
        const psi = lastfall_psi[i];
        if (psi && schneeregel_erdbeben(lastfall_kategorie[i], psi)) nummern.push(String(i + 1));
    }
    if (nummern.length === 0) return '';
    return msg('Schnee bei Erdbeben mit ψ2 = 0,5 nach DIN EN 1998-1/NA, NDP zu 4.2.4(2)P') + ': Lf ' + nummern.join(', ');
}

/**
 * Faktor, mit dem die Lasten des Lastfalls i (0-basiert) als Masse zählen (EN 1998-1, 3.2.4 (2)):
 * 0 ohne „liefert Masse“, φ·ψ2 bei Lastfällen mit ψ-Werten (veränderliche), sonst 1 (ständige).
 * ψ2 kommt aus psi2_erdbeben, für Schnee in Deutschland also 0,5.
 */
export function lastfall_massenfaktor(i: number): number {
    if (!lastfall_masse[i] || lastfall_kategorie[i] === 'AE') return 0.0;   // Erdbeben ist keine Masse
    const psi = lastfall_psi[i];
    if (!psi) return 1.0;
    return (lastfall_phi[i] ?? 1.0) * psi2_erdbeben(lastfall_kategorie[i], psi);
}

/** true, wenn irgendein Lastfall Kategorie, ψ oder Masse hat (dann erweiterte Ausgabe) */
export function hat_lastfall_kategorien(): boolean {
    return lastfall_kategorie.some((k) => k !== '') || lastfall_psi.some((p) => p !== null)
        || lastfall_masse.some((m) => m) || lastfall_phi.some((p) => p !== null);
}
