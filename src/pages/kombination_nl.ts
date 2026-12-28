// Kombinationen mit Ausgangszustand und Laststeigerung (Stufe 4, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Je Kombination (Index wie in der Kombinationstabelle): Ausgangszustand (0 = unbelastet, k = Ende von
// Kombination k, nur k kleiner als die eigene Nummer), Aufbringen voll (in n Schritten) oder steigern
// (Laststeuerung mit Δλ bis λ_max) oder Wegsteuerung (Stufe 4a: Kontrollverschiebung in n Schritten auf u_ziel,
// λ wird mitbestimmt) oder zyklisch (Stufe 5b: Wegsteuerung nacheinander auf eine Liste von Zielverschiebungen,
// je Abschnitt n Schritte), Kontrollknoten und Richtung für die Last-Verformungs-Kurve.
// Gilt nur für die nichtlineare Rechnung (Th. II. O. oder Materialeigenschaften nichtlinear).
//
// Bauablauf (Stufe 6c): eigene Liste von Bauphasen B1 … Bn (Lastfaktoren in der Tabelle „Bauablauf“, Systemänderung
// hier in TBauphase). Jede Phase setzt die vorige fort. Eine Kombination kann vom Ende einer Phase ausgehen
// (ausgang_bau). Für die Rechnung stellt rechenliste_aufbauen() die Phasen als Kombinationen mit Bauphase vor die
// Kombinationen der Tabelle (komb_r, Index 0 … nbau_r - 1 = B1 … Bn, danach K1 …); die Rechnung arbeitet nur mit
// dieser Liste.
//
// Keine Importe aus cad: wird von Dialogen früh geladen.

import { msg } from '@lit/localize';

export type Aufbringen = 'voll' | 'steigern' | 'weg' | 'zyklisch';

// Bauzustände (Stufe 6a): Einbau-Modus neuer Knoten (soll = auf der Sollkoordinate, lage = in x wie der
// Bezugsknoten verschoben, Höhe z auf Soll, folgt = in x und z wie der Bezugsknoten)
export type EinbauModus = 'soll' | 'lage' | 'folgt';

//------------------------------------------------------------------------------------------------
export class TKombinationNL {
    //--------------------------------------------------------------------------------------------
    ausgangszustand = 0;                     // 0 = unbelastet, sonst Nummer der Kombination (1-basiert)
    aufbringen: Aufbringen = 'voll';
    n_schritte = 1;                          // bei voll und weg
    dlambda = 0.1;                           // bei steigern
    lambda_max = 10.0;
    u_ziel = 0.0;                            // bei weg: Zielverschiebung des Kontrollknotens in mm bzw. mrad (gesamt)
    zyklus = '';                             // bei zyklisch: Zielverschiebungen (gesamt) in mm bzw. mrad, durch ; getrennt
    kontrollknoten = '';                     // Knoten-ID wie im Knotendialog, leer = größte Verschiebung
    richtung = 1;                            // 0 = x, 1 = z, 2 = phi
    achse: 'knoten' | 'stab' = 'knoten';     // waagerechte Achse der Kurve: Kontrollknoten oder größte Durchbiegung im Stab
    ausgang_bau = 0;                         // Stufe 6c: Ausgangszustand Ende der Bauphase B(ausgang_bau), 0 = keine
    faktor_bau = 1.0;                        // Stufe 6c: Faktor auf alle Lasten des Bauablaufs (nur mit ausgang_bau)
    faktor_bau_q: number | null = null;      // Stufe 7: Faktor auf die veränderlichen Lastfälle (Kategorie) des Bauablaufs,
                                             // null = wie faktor_bau
    // nur in der Rechenliste komb_r (aus dem Bauablauf), nicht in der Eingabe der Kombinationen:
    bauphase = false;                        // Stufe 6a: Bauphase mit Systemänderung
    stab_ein = '';                           // Nummern der Eingabestäbe, die in dieser Phase eingebaut werden ("3; 5-7")
    stab_aus = '';                           // … ausgebaut werden
    einbau: EinbauModus = 'lage';
    lager_ein = '';                          // Knoten-IDs, deren Lager in dieser Phase gesetzt werden
    lager_aus = '';                          // … entfernt werden
    gelenk_zu = '';                          // Stabenden, deren Gelenke geschlossen werden ("3; 4a; 5e")
    gelenk_auf = '';                         // … geöffnet werden
    dauer = 0.0;                             // Stufe 6b: Dauer der Phase in Tagen (Kriechen und Schwinden nach den Lasten)
    dphi = 0.1;                              // größter Zuwachs der Kriechzahl je Zeitschritt
    bis_unendlich = false;                   // Stufe 6c: Kriechen und Schwinden bis t = ∞ (statt dauer, nur Kombinationen)
}

let kombination_nl = [] as TKombinationNL[];

//------------------------------------------------------------------------------------------------
export class TBauphase {
    //--------------------------------------------------------------------------------------------
    // Stufe 6c: Bauphase des Bauablaufs (Bezeichnung und Lastfaktoren stehen in der Tabelle „Bauablauf“)
    n_schritte = 1;                          // Lasten der Phase in n Schritten aufbringen
    stab_ein = '';                           // Nummern der Eingabestäbe, die in dieser Phase eingebaut werden ("3; 5-7")
    stab_aus = '';                           // … ausgebaut werden
    einbau: EinbauModus = 'lage';
    lager_ein = '';                          // Knoten-IDs, deren Lager in dieser Phase gesetzt werden
    lager_aus = '';                          // … entfernt werden
    gelenk_zu = '';                          // Stabenden, deren Gelenke geschlossen werden ("3; 4a; 5e")
    gelenk_auf = '';                         // … geöffnet werden
    dauer = 0.0;                             // Dauer der Phase in Tagen (Kriechen und Schwinden nach den Lasten)
    dphi = 0.1;                              // größter Zuwachs der Kriechzahl je Zeitschritt
}

export let bauablauf = [] as TBauphase[];

//------------------------------------------------------------------------------------------------
export function get_bauphase(i: number): TBauphase {
    //--------------------------------------------------------------------------------------------
    while (bauablauf.length <= i) bauablauf.push(new TBauphase());
    return bauablauf[i];
}

// Rechenliste: Bauphasen gefolgt von den Kombinationen der Tabelle, gesetzt in rechnen() vor cad_rechnen()
export let komb_r = [] as TKombinationNL[];
export let nbau_r = 0;

//------------------------------------------------------------------------------------------------
export function rechenliste_aufbauen(nbau: number, nkomb: number) {
    //--------------------------------------------------------------------------------------------
    nbau_r = nbau;
    komb_r = [];
    for (let i = 0; i < nbau; i++) {
        const p = get_bauphase(i);
        const k = new TKombinationNL();
        k.ausgangszustand = i;               // Ende der vorigen Phase (B1: unbelastet)
        k.n_schritte = Math.max(1, p.n_schritte);
        k.bauphase = true;
        k.stab_ein = p.stab_ein; k.stab_aus = p.stab_aus; k.einbau = p.einbau;
        k.lager_ein = p.lager_ein; k.lager_aus = p.lager_aus;
        k.gelenk_zu = p.gelenk_zu; k.gelenk_auf = p.gelenk_auf;
        k.dauer = bau_modus === 2 ? p.dauer : 0.0; k.dphi = p.dphi;
        komb_r.push(k);
    }
    for (let j = 0; j < nkomb; j++) {
        const e = get_kombination_nl(j);
        const k = Object.assign(new TKombinationNL(), e);
        k.ausgangszustand = (e.ausgang_bau > 0 && e.ausgang_bau <= nbau) ? e.ausgang_bau
            : (e.ausgangszustand > 0 && e.ausgangszustand <= j) ? nbau + e.ausgangszustand : 0;
        k.faktor_bau = e.ausgang_bau > 0 && e.ausgang_bau <= nbau && e.faktor_bau > 0 ? e.faktor_bau : 1.0;
        k.faktor_bau_q = e.ausgang_bau > 0 && e.ausgang_bau <= nbau && e.faktor_bau_q !== null && e.faktor_bau_q > 0 ? e.faktor_bau_q : null;
        k.ausgang_bau = 0;
        k.bauphase = false;
        k.stab_ein = ''; k.stab_aus = ''; k.lager_ein = ''; k.lager_aus = ''; k.gelenk_zu = ''; k.gelenk_auf = '';
        if (bau_modus !== 2) { k.dauer = 0.0; k.bis_unendlich = false; }     // ohne Kriechen und Schwinden
        komb_r.push(k);
    }
}

//------------------------------------------------------------------------------------------------
export function get_komb_r(i: number): TKombinationNL {
    //--------------------------------------------------------------------------------------------
    // i = 0-basierter Index der Rechenliste
    return komb_r[i] ?? new TKombinationNL();
}

//------------------------------------------------------------------------------------------------
export function komb_name(i: number): string {
    //--------------------------------------------------------------------------------------------
    // Kurzname zum Index der Rechenliste (0-basiert): B1 … Bn, K1 …
    return i < nbau_r ? 'B' + (i + 1) : 'K' + (i - nbau_r + 1);
}

//------------------------------------------------------------------------------------------------
export function komb_titel(i: number): string {
    //--------------------------------------------------------------------------------------------
    return i < nbau_r ? msg('Bauphase') + ' ' + (i + 1) : msg('Kombination') + ' ' + (i - nbau_r + 1);
}

// Bauzustände berücksichtigen (Auswahl im Tab Haupt): 0 = nein (Bauablauf ausgeblendet und nicht gerechnet),
// 1 = ja, ohne Kriechen und Schwinden (Dauer und Betonparameter wirken nicht), 2 = ja, mit Kriechen und Schwinden
type BauModus = 0 | 1 | 2;
export let bau_modus: BauModus = 0;
export function set_bau_modus(m: number) { bau_modus = (m === 1 || m === 2 ? m : 0) as BauModus; }

//------------------------------------------------------------------------------------------------
export function bau_modus_aus_datei(jobj: any): BauModus {
    //--------------------------------------------------------------------------------------------
    // Dateien ohne Eintrag: aus dem Inhalt (Betonparameter oder Dauer -> mit Kriechen, Bauphasen -> ohne)
    const m = Number(jobj?.bauzustaende);
    if (m === 0 || m === 1 || m === 2) return m;
    const bau: any[] = Array.isArray(jobj?.bauablauf) ? jobj.bauablauf : [];
    const kombis: any[] = Array.isArray(jobj?.kombination_nl) ? jobj.kombination_nl : [];
    const qs: any[] = Array.isArray(jobj?.qswerte) ? jobj.qswerte : [];
    const zeit = bau.some((p) => Number(p?.dauer) > 0) || kombis.some((k) => Number(k?.dauer) > 0 || k?.bis_unendlich === true)
        || qs.some((q) => Array.isArray(q) && q[19] && typeof q[19] === 'object' && (q[19].kriechen || q[19].schwinden));
    return zeit ? 2 : bau.length > 0 ? 1 : 0;
}

// Bauzustände: Versatz (Exzentrizität) beim Einbau in die verformte Lage ansetzen (Standard), abschaltbar
export let bau_versatz = true;
export function set_bau_versatz(v: boolean) { bau_versatz = v; }

// Bauzustände: je FE-Stab (Index wie el[]) die 0-basierte Kombination, in der er eingebaut bzw. ausgebaut wird
// (-1 = keine), gesetzt in cad_rechnen
export const bau_ein_el: number[] = [];
export const bau_aus_el: number[] = [];
// Knotenfolge (FE-Knotenindizes) und FE-Elemente je Eingabestab, für den Bezugsknoten beim Einbau
export const bau_eingabestaebe: { elNo: number, knoten: number[], elemente: number[] }[] = [];
// je FE-Knoten die Kombination, in der sein Lager gesetzt bzw. entfernt wird (-1 = keine)
export const bau_lager_ein: number[] = [];
export const bau_lager_aus: number[] = [];
// je FE-Stab und Gelenk (Na, Va, Ma, Ne, Ve, Me) die Kombination, in der es geschlossen bzw. geöffnet wird
export const bau_gelenk_zu: number[][] = [];
export const bau_gelenk_auf: number[][] = [];

//------------------------------------------------------------------------------------------------
export function gelenkliste(text: string): { nr: number, ende: 'a' | 'e' | 'ae' }[] | null {
    //--------------------------------------------------------------------------------------------
    // "3; 4a, 5e-7e" -> Stab 3 beide Enden, 4 Anfang, 5..7 Ende; null bei ungültiger Eingabe
    const erg: { nr: number, ende: 'a' | 'e' | 'ae' }[] = [];
    for (const teil of text.split(/[;,\s]+/).filter((t) => t !== '')) {
        const m = /^(\d+)([ae]?)(?:-(\d+)([ae]?))?$/.exec(teil);
        if (!m) return null;
        const a = Number(m[1]), b = m[3] !== undefined ? Number(m[3]) : a;
        const ende = (m[2] || m[4] || 'ae') as 'a' | 'e' | 'ae';
        if (m[3] !== undefined && m[2] !== '' && m[4] !== '' && m[2] !== m[4]) return null;
        if (a < 1 || b < a || b - a > 100000) return null;
        for (let i = a; i <= b; i++) erg.push({ nr: i, ende: ende });
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function stabliste(text: string): number[] | null {
    //--------------------------------------------------------------------------------------------
    // "3; 5-7, 9" -> [3, 5, 6, 7, 9]; null bei ungültiger Eingabe
    const erg: number[] = [];
    for (const teil of text.split(/[;,\s]+/).filter((t) => t !== '')) {
        const m = /^(\d+)(?:-(\d+))?$/.exec(teil);
        if (!m) return null;
        const a = Number(m[1]), b = m[2] !== undefined ? Number(m[2]) : a;
        if (a < 1 || b < a || b - a > 100000) return null;
        for (let i = a; i <= b; i++) erg.push(i);
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function hat_bauphasen(n: number): boolean {
    //--------------------------------------------------------------------------------------------
    for (let i = 0; i < Math.min(n, komb_r.length); i++) if (komb_r[i].bauphase) return true;
    return false;
}

//------------------------------------------------------------------------------------------------
export function hat_zeiteffekte(n: number): boolean {
    //--------------------------------------------------------------------------------------------
    // Kriechen und Schwinden (Stufe 6b): eine Kombination hat eine Dauer
    for (let i = 0; i < Math.min(n, komb_r.length); i++) if (komb_r[i].dauer > 0 || komb_r[i].bis_unendlich) return true;
    return false;
}

// FE-Knotenindex des Kontrollknotens je Eintrag der Rechenliste (-1 = größte Verschiebung), gesetzt in cad_rechnen
export const kontrollknoten_index: number[] = [];

//------------------------------------------------------------------------------------------------
export function get_kombination_nl(i: number): TKombinationNL {
    //--------------------------------------------------------------------------------------------
    // i = 0-basierter Index der Kombination, fehlende Einträge = Standard (unbelastet, voll)
    while (kombination_nl.length <= i) kombination_nl.push(new TKombinationNL());
    return kombination_nl[i];
}

//------------------------------------------------------------------------------------------------
export function zyklus_ziele(text: string): number[] {
    //--------------------------------------------------------------------------------------------
    // "10; -10; 20; -20" (Dezimalkomma erlaubt) -> [10, -10, 20, -20]; ungültige Einträge ergeben NaN
    return text.split(';').map((t) => t.trim()).filter((t) => t !== '').map((t) => Number(t.replace(/,/g, '.')));
}

//------------------------------------------------------------------------------------------------
export function ist_wegsteuerung(k: TKombinationNL): boolean {
    //--------------------------------------------------------------------------------------------
    return k.aufbringen === 'weg' || k.aufbringen === 'zyklisch';
}

//------------------------------------------------------------------------------------------------
export function ist_standard(k: TKombinationNL): boolean {
    //--------------------------------------------------------------------------------------------
    return k.ausgangszustand === 0 && !(k.ausgang_bau > 0) && k.aufbringen === 'voll' && k.n_schritte <= 1 && !k.bauphase && !(k.dauer > 0) && !k.bis_unendlich;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_text(k: TKombinationNL): string {
    //--------------------------------------------------------------------------------------------
    let t = k.ausgang_bau > 0 && bau_modus > 0 ? msg('Bauablauf, Ende von') + ' B' + k.ausgang_bau
        + (k.faktor_bau_q !== null && k.faktor_bau_q !== k.faktor_bau
            ? ' (' + msg('Faktor') + ' ' + k.faktor_bau + ', ' + msg('veränderliche') + ' ' + k.faktor_bau_q + ')'
            : k.faktor_bau !== 1.0 ? ' (' + msg('Faktor') + ' ' + k.faktor_bau + ')' : '')
        : k.ausgangszustand === 0 ? msg('unbelastet') : msg('Ausgangszustand') + ' K' + k.ausgangszustand;
    if (k.aufbringen === 'voll') {
        t += ', ' + msg('voll');
        if (k.n_schritte > 1) t += ' ' + msg('in') + ' ' + k.n_schritte + ' ' + msg('Schritten');
    } else if (k.aufbringen === 'weg') {
        t += ', ' + msg('Wegsteuerung') + ' ' + msg('bis') + ' ' + ['u', 'w', 'φ'][k.richtung] + ' = ' + k.u_ziel + (k.richtung === 2 ? ' mrad' : ' mm')
            + ' ' + msg('in') + ' ' + k.n_schritte + ' ' + msg('Schritten');
    } else if (k.aufbringen === 'zyklisch') {
        t += ', ' + msg('zyklisch') + ' ' + ['u', 'w', 'φ'][k.richtung] + ' = ' + zyklus_ziele(k.zyklus).join('; ') + (k.richtung === 2 ? ' mrad' : ' mm')
            + ', ' + k.n_schritte + ' ' + msg('Schritte je Abschnitt');
    } else {
        t += ', ' + msg('steigern') + ' Δλ = ' + k.dlambda + ', λmax = ' + k.lambda_max;
    }
    if (k.kontrollknoten !== '' && ist_wegsteuerung(k)) t += ', ' + msg('Kontrollknoten') + ' ' + k.kontrollknoten;
    else if (k.achse === 'stab' && !ist_wegsteuerung(k)) t += ', ' + msg('Durchbiegung im Stab');
    else if (k.kontrollknoten !== '') t += ', ' + msg('Kontrollknoten') + ' ' + k.kontrollknoten + ' ' + ['u', 'w', 'φ'][k.richtung];
    if (bau_modus !== 2) { /* ohne Kriechen und Schwinden: Dauer wirkt nicht */ }
    else if (k.bis_unendlich) t += '; ' + msg('Kriechen und Schwinden bis t = ∞') + ' (Δφ ≤ ' + k.dphi + ')';
    else if (k.dauer > 0) t += '; ' + msg('Dauer') + ' ' + k.dauer + ' ' + msg('Tage') + ' (Δφ ≤ ' + k.dphi + ')';
    return t;
}

//------------------------------------------------------------------------------------------------
export function bauphase_text(p: TBauphase): string {
    //--------------------------------------------------------------------------------------------
    const teile: string[] = [];
    if (p.n_schritte > 1) teile.push(msg('Lasten in') + ' ' + p.n_schritte + ' ' + msg('Schritten'));
    if (p.stab_ein !== '') teile.push(msg('Stäbe einbauen') + ' ' + p.stab_ein + ' (' + einbau_text(p.einbau) + ')');
    if (p.stab_aus !== '') teile.push(msg('Stäbe ausbauen') + ' ' + p.stab_aus);
    if (p.lager_ein !== '') teile.push(msg('Lager setzen') + ' ' + p.lager_ein);
    if (p.lager_aus !== '') teile.push(msg('Lager entfernen') + ' ' + p.lager_aus);
    if (p.gelenk_zu !== '') teile.push(msg('Gelenke schließen') + ' ' + p.gelenk_zu);
    if (p.gelenk_auf !== '') teile.push(msg('Gelenke öffnen') + ' ' + p.gelenk_auf);
    if (p.dauer > 0 && bau_modus === 2) teile.push(msg('Dauer') + ' ' + p.dauer + ' ' + msg('Tage') + ' (Δφ ≤ ' + p.dphi + ')');
    return teile.length > 0 ? teile.join(', ') : msg('nur Lasten');
}

//------------------------------------------------------------------------------------------------
function einbau_text(e: EinbauModus): string {
    //--------------------------------------------------------------------------------------------
    if (e === 'soll') return msg('neue Knoten auf Soll');
    if (e === 'folgt') return msg('neue Knoten folgen in x und z');
    return msg('neue Knoten folgen in x, Höhe auf Soll');
}

//------------------------------------------------------------------------------------------------
export function kette(i: number, n: number): number[] {
    //--------------------------------------------------------------------------------------------
    // Indizes (0-basiert, Rechenliste) der Einträge, die für Eintrag i nacheinander gerechnet werden,
    // vom unbelasteten Zustand bis i. Ungültige Verweise (>= eigene Nummer) brechen die Kette ab.
    const erg = [i];
    let k = i;
    for (let schutz = 0; schutz < n; schutz++) {
        const a = get_komb_r(k).ausgangszustand;
        if (a <= 0 || a - 1 >= k) break;
        k = a - 1;
        erg.unshift(k);
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_fuer_datei(n: number): any[] | undefined {
    //--------------------------------------------------------------------------------------------
    // nur speichern, wenn mindestens eine Kombination vom Standard abweicht; ohne die Felder der Bauphasen
    const liste = Array.from({ length: n }, (_, i) => {
        const { bauphase, stab_ein, stab_aus, einbau, lager_ein, lager_aus, gelenk_zu, gelenk_auf, ...rest } = get_kombination_nl(i);
        void bauphase; void stab_ein; void stab_aus; void einbau; void lager_ein; void lager_aus; void gelenk_zu; void gelenk_auf;
        return rest;
    });
    return liste.some((k) => !ist_standard(k as TKombinationNL) || k.kontrollknoten !== '' || k.achse === 'stab') ? liste : undefined;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_aus_datei(daten: any[] | undefined) {
    //--------------------------------------------------------------------------------------------
    kombination_nl.length = 0;
    if (!Array.isArray(daten)) return;
    for (const d of daten) {
        const k = new TKombinationNL();
        Object.assign(k, d);
        k.kontrollknoten = String(k.kontrollknoten ?? '');
        k.achse = d.achse === 'stab' ? 'stab' : 'knoten';
        k.ausgang_bau = Number(k.ausgang_bau) > 0 ? Math.round(Number(k.ausgang_bau)) : 0;
        k.faktor_bau = Number.isFinite(Number(k.faktor_bau)) && Number(k.faktor_bau) > 0 ? Number(k.faktor_bau) : 1.0;
        k.faktor_bau_q = d.faktor_bau_q !== null && d.faktor_bau_q !== undefined && Number(d.faktor_bau_q) > 0 ? Number(d.faktor_bau_q) : null;
        k.dauer = Number.isFinite(Number(k.dauer)) && Number(k.dauer) > 0 ? Number(k.dauer) : 0.0;
        k.dphi = Number.isFinite(Number(k.dphi)) && Number(k.dphi) > 0 ? Number(k.dphi) : 0.1;
        k.bis_unendlich = k.bis_unendlich === true;
        kombination_nl.push(k);
    }
}

//------------------------------------------------------------------------------------------------
function bauphase_aus_daten(d: any): TBauphase {
    //--------------------------------------------------------------------------------------------
    const p = new TBauphase();
    const text = (v: any) => String(v ?? '');
    p.n_schritte = Number(d?.n_schritte) >= 1 ? Math.round(Number(d.n_schritte)) : 1;
    p.stab_ein = text(d?.stab_ein); p.stab_aus = text(d?.stab_aus);
    p.einbau = d?.einbau === 'soll' || d?.einbau === 'folgt' ? d.einbau : 'lage';
    p.lager_ein = text(d?.lager_ein); p.lager_aus = text(d?.lager_aus);
    p.gelenk_zu = text(d?.gelenk_zu); p.gelenk_auf = text(d?.gelenk_auf);
    p.dauer = Number.isFinite(Number(d?.dauer)) && Number(d.dauer) > 0 ? Number(d.dauer) : 0.0;
    p.dphi = Number.isFinite(Number(d?.dphi)) && Number(d.dphi) > 0 ? Number(d.dphi) : 0.1;
    return p;
}

//------------------------------------------------------------------------------------------------
export function bauablauf_fuer_datei(zeilen: string[][]): any[] | undefined {
    //--------------------------------------------------------------------------------------------
    // zeilen: Inhalt der Tabelle „Bauablauf“ (Bezeichnung, Faktoren je Lastfall)
    if (zeilen.length === 0) return undefined;
    return zeilen.map((z, i) => ({ name: z[0] ?? '', faktoren: z.slice(1), ...get_bauphase(i) }));
}

//------------------------------------------------------------------------------------------------
export function bauablauf_aus_datei(daten: any[] | undefined) {
    //--------------------------------------------------------------------------------------------
    // Parameter der Phasen; Bezeichnung und Faktoren trägt dateien.ts in die Tabelle ein
    bauablauf.length = 0;
    if (!Array.isArray(daten)) return;
    for (const d of daten) bauablauf.push(bauphase_aus_daten(d));
}

//------------------------------------------------------------------------------------------------
export function bauphasen_aus_alter_datei(kombis: any[] | undefined, combination: any[][] | undefined):
    { bauablauf: any[], kombination_nl: any[], combination: any[][], entfallen: number } | null {
    //--------------------------------------------------------------------------------------------
    // Dateien vom Branch federgelenke vor Stufe 6c: Bauphasen als Kombinationen mit bauphase = true. Die
    // führenden Bauphasen, die jeweils die vorige fortsetzen, werden zum Bauablauf; Verweise der übrigen
    // Kombinationen auf diese Phasen werden zu ausgang_bau. Bauphasen weiter hinten verlieren die Systemänderung
    // (Anzahl in entfallen). null = nichts umzuwandeln.
    if (!Array.isArray(kombis) || !kombis.some((k) => k?.bauphase === true)) return null;
    const tab = Array.isArray(combination) ? combination : [];
    let nbau = 0;
    while (nbau < kombis.length && kombis[nbau]?.bauphase === true && Number(kombis[nbau].ausgangszustand ?? 0) === nbau) nbau++;
    const phasen = kombis.slice(0, nbau).map((k, i) => {
        const z = tab[i] ?? [];
        return { name: String(z[0] ?? ''), faktoren: z.slice(1), ...bauphase_aus_daten(k) };
    });
    let entfallen = 0;
    const rest = kombis.slice(nbau).map((k) => {
        const neu: any = { ...k };
        if (neu.bauphase === true) entfallen++;
        for (const f of ['bauphase', 'stab_ein', 'stab_aus', 'einbau', 'lager_ein', 'lager_aus', 'gelenk_zu', 'gelenk_auf']) delete neu[f];
        const a = Number(k.ausgangszustand ?? 0);
        neu.ausgang_bau = a >= 1 && a <= nbau ? a : 0;
        neu.ausgangszustand = a > nbau ? a - nbau : 0;
        return neu;
    });
    return { bauablauf: phasen, kombination_nl: rest, combination: tab.slice(nbau), entfallen };
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_loeschen() {
    //--------------------------------------------------------------------------------------------
    kombination_nl.length = 0;
    bauablauf.length = 0;
    bau_versatz = true;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_zeilen_verschieben(alt: string[][], neu: string[][]) {
    //--------------------------------------------------------------------------------------------
    // Die Kombinationstabelle hat eine Zeile gelöscht oder eingefügt (auch durch Rückgängig): Einträge und
    // Verweise auf Ausgangszustände mitziehen. Die betroffene Zeile ist die erste, die sich unterscheidet.
    const gleich = (a: string[] | undefined, b: string[] | undefined) => !!a && !!b && a.length === b.length && a.every((x, j) => x === b[j]);
    let i = 0;
    while (i < Math.min(alt.length, neu.length) && gleich(alt[i], neu[i])) i++;
    if (neu.length === alt.length - 1) {
        // Zeile i gelöscht
        if (i < kombination_nl.length) kombination_nl.splice(i, 1);
        for (const k of kombination_nl) {
            if (k.ausgangszustand === i + 1) k.ausgangszustand = 0;
            else if (k.ausgangszustand > i + 1) k.ausgangszustand--;
        }
    } else if (neu.length === alt.length + 1) {
        // Zeile i eingefügt
        if (i <= kombination_nl.length) kombination_nl.splice(i, 0, new TKombinationNL());
        for (const k of kombination_nl) if (k.ausgangszustand >= i + 1) k.ausgangszustand++;
    } else if (neu.length < kombination_nl.length) {
        kombination_nl.length = neu.length;
    }
    for (let j = 0; j < kombination_nl.length; j++) {
        if (kombination_nl[j].ausgangszustand > j) kombination_nl[j].ausgangszustand = 0;
    }
}

//------------------------------------------------------------------------------------------------
export function bauablauf_zeilen_verschieben(alt: string[][], neu: string[][]) {
    //--------------------------------------------------------------------------------------------
    // Die Tabelle „Bauablauf“ hat eine Zeile gelöscht oder eingefügt: Phasen und Verweise der Kombinationen
    // (ausgang_bau) mitziehen.
    const gleich = (a: string[] | undefined, b: string[] | undefined) => !!a && !!b && a.length === b.length && a.every((x, j) => x === b[j]);
    let i = 0;
    while (i < Math.min(alt.length, neu.length) && gleich(alt[i], neu[i])) i++;
    if (neu.length === alt.length - 1) {
        if (i < bauablauf.length) bauablauf.splice(i, 1);
        for (const k of kombination_nl) {
            if (k.ausgang_bau === i + 1) k.ausgang_bau = 0;
            else if (k.ausgang_bau > i + 1) k.ausgang_bau--;
        }
    } else if (neu.length === alt.length + 1) {
        if (i <= bauablauf.length) bauablauf.splice(i, 0, new TBauphase());
        for (const k of kombination_nl) if (k.ausgang_bau >= i + 1) k.ausgang_bau++;
    } else if (neu.length < bauablauf.length) {
        bauablauf.length = neu.length;
    }
    for (const k of kombination_nl) if (k.ausgang_bau > neu.length) k.ausgang_bau = 0;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const root = document.getElementById('id_haupt')?.shadowRoot;
    (root?.getElementById('id_kombination_nl') as any)?.aktualisieren?.();
    (root?.getElementById('id_bauablauf') as any)?.aktualisieren?.();
}
