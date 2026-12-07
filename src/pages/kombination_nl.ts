// Kombinationen mit Ausgangszustand und Laststeigerung (Stufe 4, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Je Kombination (Index wie in der Kombinationstabelle): Ausgangszustand (0 = unbelastet, k = Ende von
// Kombination k, nur k kleiner als die eigene Nummer), Aufbringen voll (in n Schritten) oder steigern
// (Laststeuerung mit Δλ bis λ_max) oder Wegsteuerung (Stufe 4a: Kontrollverschiebung in n Schritten auf u_ziel,
// λ wird mitbestimmt) oder zyklisch (Stufe 5b: Wegsteuerung nacheinander auf eine Liste von Zielverschiebungen,
// je Abschnitt n Schritte), Kontrollknoten und Richtung für die Last-Verformungs-Kurve.
// Gilt nur für die nichtlineare Rechnung (Th. II. O. oder Materialeigenschaften nichtlinear).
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
}

export let kombination_nl = [] as TKombinationNL[];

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
    for (let i = 0; i < Math.min(n, kombination_nl.length); i++) if (kombination_nl[i].bauphase) return true;
    return false;
}

//------------------------------------------------------------------------------------------------
export function hat_zeiteffekte(n: number): boolean {
    //--------------------------------------------------------------------------------------------
    // Kriechen und Schwinden (Stufe 6b): eine Kombination hat eine Dauer
    for (let i = 0; i < Math.min(n, kombination_nl.length); i++) if (kombination_nl[i].dauer > 0) return true;
    return false;
}

// FE-Knotenindex des Kontrollknotens je Kombination (-1 = größte Verschiebung), gesetzt in cad_rechnen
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
    return k.ausgangszustand === 0 && k.aufbringen === 'voll' && k.n_schritte <= 1 && !k.bauphase && !(k.dauer > 0);
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_text(k: TKombinationNL): string {
    //--------------------------------------------------------------------------------------------
    let t = k.ausgangszustand === 0 ? msg('unbelastet') : msg('Ausgangszustand') + ' K' + k.ausgangszustand;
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
    else if (k.kontrollknoten !== '') t += ', ' + msg('Kontrollknoten') + ' ' + k.kontrollknoten + ' ' + ['u', 'w', 'φ'][k.richtung];
    if (k.bauphase) {
        t += '; ' + msg('Bauphase');
        if (k.stab_ein !== '') t += ', ' + msg('Stäbe einbauen') + ' ' + k.stab_ein + ' (' + einbau_text(k.einbau) + ')';
        if (k.stab_aus !== '') t += ', ' + msg('Stäbe ausbauen') + ' ' + k.stab_aus;
        if (k.lager_ein !== '') t += ', ' + msg('Lager setzen') + ' ' + k.lager_ein;
        if (k.lager_aus !== '') t += ', ' + msg('Lager entfernen') + ' ' + k.lager_aus;
        if (k.gelenk_zu !== '') t += ', ' + msg('Gelenke schließen') + ' ' + k.gelenk_zu;
        if (k.gelenk_auf !== '') t += ', ' + msg('Gelenke öffnen') + ' ' + k.gelenk_auf;
    }
    if (k.dauer > 0) t += '; ' + msg('Dauer') + ' ' + k.dauer + ' ' + msg('Tage') + ' (Δφ ≤ ' + k.dphi + ')';
    return t;
}

//------------------------------------------------------------------------------------------------
export function einbau_text(e: EinbauModus): string {
    //--------------------------------------------------------------------------------------------
    if (e === 'soll') return msg('neue Knoten auf Soll');
    if (e === 'folgt') return msg('neue Knoten folgen in x und z');
    return msg('neue Knoten folgen in x, Höhe auf Soll');
}

//------------------------------------------------------------------------------------------------
export function kette(i: number, n: number): number[] {
    //--------------------------------------------------------------------------------------------
    // Indizes (0-basiert) der Kombinationen, die für Kombination i nacheinander gerechnet werden,
    // vom unbelasteten Zustand bis i. Ungültige Verweise (>= eigene Nummer) brechen die Kette ab.
    const erg = [i];
    let k = i;
    for (let schutz = 0; schutz < n; schutz++) {
        const a = get_kombination_nl(k).ausgangszustand;
        if (a <= 0 || a - 1 >= k) break;
        k = a - 1;
        erg.unshift(k);
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_fuer_datei(n: number): any[] | undefined {
    //--------------------------------------------------------------------------------------------
    // nur speichern, wenn mindestens eine Kombination vom Standard abweicht
    const liste = Array.from({ length: n }, (_, i) => ({ ...get_kombination_nl(i) }));
    return liste.some((k) => !ist_standard(k) || k.kontrollknoten !== '') ? liste : undefined;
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
        k.stab_ein = String(k.stab_ein ?? '');
        k.stab_aus = String(k.stab_aus ?? '');
        k.lager_ein = String(k.lager_ein ?? '');
        k.lager_aus = String(k.lager_aus ?? '');
        k.gelenk_zu = String(k.gelenk_zu ?? '');
        k.gelenk_auf = String(k.gelenk_auf ?? '');
        if (k.einbau !== 'soll' && k.einbau !== 'folgt') k.einbau = 'lage';
        k.bauphase = k.bauphase === true;
        k.dauer = Number.isFinite(Number(k.dauer)) && Number(k.dauer) > 0 ? Number(k.dauer) : 0.0;
        k.dphi = Number.isFinite(Number(k.dphi)) && Number(k.dphi) > 0 ? Number(k.dphi) : 0.1;
        kombination_nl.push(k);
    }
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_loeschen() {
    //--------------------------------------------------------------------------------------------
    kombination_nl.length = 0;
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
export function kombination_nl_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_kombination_nl') as any;
    el?.aktualisieren?.();
}
