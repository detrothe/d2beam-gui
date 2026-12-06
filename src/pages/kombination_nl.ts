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
}

export let kombination_nl = [] as TKombinationNL[];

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
    return k.ausgangszustand === 0 && k.aufbringen === 'voll' && k.n_schritte <= 1;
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
    return t;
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
        kombination_nl.push(k);
    }
}

//------------------------------------------------------------------------------------------------
export function kombination_nl_loeschen() {
    //--------------------------------------------------------------------------------------------
    kombination_nl.length = 0;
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
