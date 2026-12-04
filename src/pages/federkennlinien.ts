// Federkennlinien für Federgelenke (Entwurf: doku/entwurf/federgelenke_entwurf.md)
//
// Eine Kennlinie wird einmal mit Namen definiert (Tab Querschnitte) und an Stabenden ausgewählt
// (TCAD_Stab.feder[i], i = 0..5 wie gelenk[i]). Für die Berechnung erzeugt jede Kennlinie ein
// Federgesetz (Objekt mit Zustand), das Kraft und Tangente zur Federverformung s liefert.
//
// Stufe 1: nur lineare Federn. Die Felder für elastisch-plastisch, Polygon und M-N-Interaktion sind im
// Datenmodell schon vorgesehen, damit das Dateiformat nicht wieder geändert werden muss.

// Keine Importe aus cad/CCAD_element/verlauf: dieses Modul wird von Dialogen früh geladen (Reihenfolge der
// Modulinitialisierung). Zugriff auf die Stäbe und den Undo-Verlauf über Hooks, die verlauf.ts setzt.

interface StabMitFedern { feder: (string | null)[]; multiSelected: boolean }

let staebe_liefern: () => StabMitFedern[] = () => [];
let umbenannt_melden: (alt: string, neu: string) => void = () => { };

export function set_federkennlinien_hooks(staebe: () => StabMitFedern[], umbenannt: (alt: string, neu: string) => void) {
    staebe_liefern = staebe;
    umbenannt_melden = umbenannt;
}

export type FederArt = 'N' | 'V' | 'M';
export type FederTyp = 'linear' | 'elastoplastisch' | 'polygon';
export type NachLetztemPunkt = 'konstant' | 'verlaengern' | 'versagen';

//------------------------------------------------------------------------------------------------
export class TFederkennlinie {
    //--------------------------------------------------------------------------------------------
    name = '';
    art: FederArt = 'M';
    typ: FederTyp = 'linear';
    c = 0.0;                                  // Steifigkeit in kN/m bzw. kNm/rad
    // elastisch-plastisch (ab Stufe 2), Fy_minus < 0
    Fy_plus = 0.0;
    Fy_minus = 0.0;
    symmetrisch = true;
    // Polygon (ab Stufe 3): Punkte [s, F], nach s sortiert
    punkte: number[][] = [];
    spiegeln = true;
    nach_letztem_punkt_plus: NachLetztemPunkt = 'konstant';
    nach_letztem_punkt_minus: NachLetztemPunkt = 'konstant';
    // M-N-Interaktion (ab Stufe 2): 'keine' | 'rechteck' | 'i_profil' | 'polygon'
    interaktion = 'keine';
    Npl_zug = 0.0;
    Npl_druck = 0.0;
    interaktion_punkte: number[][] = [];
}

export let federkennlinien = [] as TFederkennlinie[];

//------------------------------------------------------------------------------------------------
export function get_federkennlinie(name: string | null | undefined): TFederkennlinie | null {
    //--------------------------------------------------------------------------------------------
    if (!name) return null;
    return federkennlinien.find((k) => k.name === name) ?? null;
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_namen(art?: FederArt): string[] {
    //--------------------------------------------------------------------------------------------
    return federkennlinien.filter((k) => art === undefined || k.art === art).map((k) => k.name);
}

//------------------------------------------------------------------------------------------------
export function federkennlinie_setzen(k: TFederkennlinie, alter_name: string | null) {
    //--------------------------------------------------------------------------------------------
    // neue Kennlinie anlegen (alter_name = null) oder vorhandene ersetzen; bei Umbenennung auch die
    // Verweise in den Stäben umbenennen
    if (alter_name === null) {
        federkennlinien.push(k);
        return;
    }
    const index = federkennlinien.findIndex((f) => f.name === alter_name);
    if (index < 0) federkennlinien.push(k);
    else federkennlinien[index] = k;
    if (alter_name !== k.name) {
        federkennlinie_in_staeben_ersetzen(alter_name, k.name, false);
        umbenannt_melden(alter_name, k.name);
    }
}

//------------------------------------------------------------------------------------------------
export function federkennlinie_loeschen(name: string) {
    //--------------------------------------------------------------------------------------------
    const index = federkennlinien.findIndex((k) => k.name === name);
    if (index >= 0) federkennlinien.splice(index, 1);
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_loeschen() {
    //--------------------------------------------------------------------------------------------
    federkennlinien.length = 0;
}

//------------------------------------------------------------------------------------------------
export function federkennlinie_verwendet(name: string): boolean {
    //--------------------------------------------------------------------------------------------
    return staebe_liefern().some((stab) => stab.feder.some((f) => f === name));
}

//------------------------------------------------------------------------------------------------
export function federkennlinie_in_staeben_ersetzen(alt: string, neu: string, nur_selektierte: boolean): number {
    //--------------------------------------------------------------------------------------------
    // ersetzt jede Verwendung von alt durch neu, liefert die Anzahl ersetzter Freigaben
    let anzahl = 0;
    for (const stab of staebe_liefern()) {
        if (nur_selektierte && !stab.multiSelected) continue;
        for (let i = 0; i < 6; i++) {
            if (stab.feder[i] === alt) { stab.feder[i] = neu; anzahl++; }
        }
    }
    return anzahl;
}

//------------------------------------------------------------------------------------------------
export function art_der_freigabe(i: number): FederArt {
    //--------------------------------------------------------------------------------------------
    // i = 0..5: N, V, M am Stabanfang, N, V, M am Stabende
    return (['N', 'V', 'M'] as FederArt[])[i % 3];
}

//------------------------------------------------------------------------------------------------
export function einheit_federsteifigkeit(art: FederArt): string {
    //--------------------------------------------------------------------------------------------
    return art === 'M' ? 'kNm/rad' : 'kN/m';
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_fuer_datei(): any[] {
    //--------------------------------------------------------------------------------------------
    return federkennlinien.map((k) => ({ ...k }));
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_aus_datei(daten: any[] | undefined) {
    //--------------------------------------------------------------------------------------------
    federkennlinien.length = 0;
    if (!Array.isArray(daten)) return;
    for (const d of daten) {
        const k = new TFederkennlinie();
        Object.assign(k, d);
        federkennlinien.push(k);
    }
}


//================================================================================================
// Federgesetz: Kraft und Tangente zur Federverformung s, mit Zustand (für Hysterese und
// Laststeigerung ab Stufe 2). kraft()/tangente() beschreiben den Iterationsstand, bestaetigen()
// übernimmt ihn als Ausgangspunkt für den nächsten Last- oder Zeitschritt.
//================================================================================================

export interface Federgesetz {
    kraft(s: number): number;
    tangente(s: number): number;
    bestaetigen(s: number): void;
    zuruecksetzen(): void;
    anfangszustand(): void;
    ist_plastisch(): boolean;
    ist_ausgefallen(): boolean;
    ist_linear(): boolean;
}

//------------------------------------------------------------------------------------------------
export class FederLinear implements Federgesetz {
    //--------------------------------------------------------------------------------------------
    constructor(public c: number) { }
    kraft(s: number) { return this.c * s; }
    tangente(_s: number) { return this.c; }
    bestaetigen(_s: number) { }
    zuruecksetzen() { }
    anfangszustand() { }
    ist_plastisch() { return false; }
    ist_ausgefallen() { return false; }
    ist_linear() { return true; }
}

//------------------------------------------------------------------------------------------------
export function erzeuge_federgesetz(k: TFederkennlinie): Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Stufe 1: alle Typen werden mit ihrer elastischen Steigung c gerechnet (siehe Prüfung in cad_rechnen)
    return new FederLinear(k.c);
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_federkennlinien') as any;
    el?.aktualisieren?.();
}
