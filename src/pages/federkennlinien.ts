// Federkennlinien für Federgelenke (Entwurf: doku/entwurf/federgelenke_entwurf.md)
//
// Eine Kennlinie wird einmal mit Namen definiert (Tab Querschnitte) und an Stabenden ausgewählt
// (TCAD_Stab.feder[i], i = 0..5 wie gelenk[i]). Für die Berechnung erzeugt jede Kennlinie ein
// Federgesetz (Objekt mit Zustand), das Kraft und Tangente zur Federverformung s liefert.
//
// Stufe 1: lineare Federn, Stufe 2: elastisch-plastisch (unsymmetrisch). Die Felder für Polygon und
// M-N-Interaktion sind im Datenmodell schon vorgesehen, damit das Dateiformat nicht wieder geändert werden muss.
//
// Vorzeichen: Die Kennlinie beschreibt die Schnittgröße am Gelenk nach Konvention I (wie in den Zustandslinien)
// über der Federverformung s mit demselben Vorzeichen, an beiden Stabenden gleich. Positive Fließgrenze F_y+
// gilt also z. B. für ein positives Moment (Zug unten), F_y- für ein negatives Moment.

// Keine Importe aus cad/CCAD_element/verlauf: dieses Modul wird von Dialogen früh geladen (Reihenfolge der
// Modulinitialisierung). Zugriff auf die Stäbe und den Undo-Verlauf über Hooks, die verlauf.ts setzt.

import { msg } from '@lit/localize';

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
    // elastisch-plastisch (Stufe 2), Fy_plus > 0, Fy_minus < 0 (bei symmetrisch: Fy_minus = -Fy_plus)
    Fy_plus = 0.0;
    Fy_minus = 0.0;
    symmetrisch = true;
    // Polygon (ab Stufe 3): Punkte [s, F], nach s sortiert
    punkte: number[][] = [];
    spiegeln = true;
    nach_letztem_punkt_plus: NachLetztemPunkt = 'konstant';
    nach_letztem_punkt_minus: NachLetztemPunkt = 'konstant';
    // M-N-Interaktion (Stufe 2a, nur Momentenfedern): 'keine' | 'rechteck' | 'i_profil' (später 'polygon'),
    // Npl_zug, Npl_druck > 0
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
    setze_normalkraft?(N: number): void;     // nur bei M-N-Interaktion, vor kraft()/tangente() gerufen
    fliessgrenze?(F: number): number;        // wirksame Fließgrenze in Richtung von F (für die Ausgabe)
}

//------------------------------------------------------------------------------------------------
export type Interaktion = 'keine' | 'rechteck' | 'i_profil';

//------------------------------------------------------------------------------------------------
export function eta_interaktion(art: Interaktion, N: number, Npl_zug: number, Npl_druck: number): number {
    //--------------------------------------------------------------------------------------------
    // Abminderung der Fließgrenze einer Momentenfeder durch die Normalkraft N (Zug positiv):
    // Rechteck eta = 1 - n², I-Profil (Näherung) eta = min(1; 1,11 (1 - n)), n = N / Npl_zug bzw. |N| / Npl_druck
    if (art === 'keine') return 1.0
    const Npl = N >= 0.0 ? Npl_zug : Npl_druck
    if (!(Npl > 0.0)) return 1.0
    const n = Math.abs(N) / Npl
    if (n >= 1.0) return 0.0
    if (art === 'rechteck') return 1.0 - n * n
    return Math.min(1.0, 1.11 * (1.0 - n))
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
export class FederElastoPlastisch implements Federgesetz {
    //--------------------------------------------------------------------------------------------
    // linear elastisch - ideal plastisch, unsymmetrisch: Fy_plus > 0, Fy_minus < 0.
    // Zustand: plastische Verformung s_pl. kraft()/tangente() rechnen vom bestätigten s_pl aus
    // (Rückprojektion auf die Fließgrenze), bestaetigen() übernimmt das neue s_pl.
    // Mit M-N-Interaktion werden beide Fließgrenzen mit eta(N) abgemindert; N kommt explizit aus dem
    // Iterationsstand (setze_normalkraft), ohne Ableitung nach N in der Tangente.
    private s_pl = 0.0                       // bestätigt
    private plastisch = false                // beim letzten Aufruf von kraft()/tangente()
    private eta = 1.0

    constructor(public c: number, public Fy_plus: number, public Fy_minus: number,
        private interaktion: Interaktion = 'keine', private Npl_zug = 0.0, private Npl_druck = 0.0) {
        if (interaktion !== 'keine') this.setze_normalkraft = (N: number) => {
            this.eta = eta_interaktion(this.interaktion, N, this.Npl_zug, this.Npl_druck)
        }
    }

    setze_normalkraft?: (N: number) => void

    fliessgrenze(F: number) { return (F >= 0.0 ? this.Fy_plus : this.Fy_minus) * this.eta; }

    private versuch(s: number): { F: number, cT: number, s_pl: number } {
        const F = this.c * (s - this.s_pl)
        const Fp = this.Fy_plus * this.eta, Fm = this.Fy_minus * this.eta
        if (F > Fp) return { F: Fp, cT: 0.0, s_pl: s - Fp / this.c }
        if (F < Fm) return { F: Fm, cT: 0.0, s_pl: s - Fm / this.c }
        return { F: F, cT: this.c, s_pl: this.s_pl }
    }
    kraft(s: number) { const v = this.versuch(s); this.plastisch = v.cT === 0.0; return v.F; }
    tangente(s: number) { const v = this.versuch(s); this.plastisch = v.cT === 0.0; return v.cT; }
    bestaetigen(s: number) { this.s_pl = this.versuch(s).s_pl; }
    zuruecksetzen() { }
    anfangszustand() { this.s_pl = 0.0; this.plastisch = false; this.eta = 1.0; }
    ist_plastisch() { return this.plastisch; }
    ist_ausgefallen() { return false; }
    ist_linear() { return false; }
}

//------------------------------------------------------------------------------------------------
export function erzeuge_federgesetz(k: TFederkennlinie, nichtlinear: boolean): Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Nichtlineare Kennlinien nur bei „Materialeigenschaften nichtlinear“ (Kombinationen, Newton-Iteration).
    // Sonst wird mit der elastischen Steigung c gerechnet (Hinweis in cad_rechnen).
    if (nichtlinear && k.typ === 'elastoplastisch') {
        const Fy_minus = k.symmetrisch ? -k.Fy_plus : k.Fy_minus
        const ia = (k.art === 'M' ? k.interaktion : 'keine') as Interaktion
        return new FederElastoPlastisch(k.c, k.Fy_plus, Fy_minus, ia === 'rechteck' || ia === 'i_profil' ? ia : 'keine', k.Npl_zug, k.Npl_druck)
    }
    return new FederLinear(k.c)
}

//------------------------------------------------------------------------------------------------
export function einheit_federkraft(art: FederArt): string {
    //--------------------------------------------------------------------------------------------
    return art === 'M' ? 'kNm' : 'kN';
}

//------------------------------------------------------------------------------------------------
export function kennlinie_typ_text(k: TFederkennlinie): string {
    //--------------------------------------------------------------------------------------------
    if (k.typ === 'elastoplastisch') return msg('elastisch-plastisch');
    if (k.typ === 'polygon') return msg('Polygon');
    return msg('linear elastisch');
}

//------------------------------------------------------------------------------------------------
export function kennlinie_beschreibung(k: TFederkennlinie, format: (x: number) => string): string {
    //--------------------------------------------------------------------------------------------
    // z. B. "elastisch-plastisch, c = 24.000 kNm/rad, Fy+ = 50 kNm, Fy- = -40 kNm"
    let t = kennlinie_typ_text(k) + ', c = ' + format(k.c) + ' ' + einheit_federsteifigkeit(k.art)
    if (k.typ === 'elastoplastisch') {
        const e = einheit_federkraft(k.art)
        t += ', Fy+ = ' + format(k.Fy_plus) + ' ' + e + ', Fy- = ' + format(fy_minus(k)) + ' ' + e
        const ia = interaktion_text(k)
        if (ia) t += ', ' + ia
    }
    return t
}

//------------------------------------------------------------------------------------------------
export function hat_interaktion(k: TFederkennlinie): boolean {
    //--------------------------------------------------------------------------------------------
    return k.typ === 'elastoplastisch' && k.art === 'M' && (k.interaktion === 'rechteck' || k.interaktion === 'i_profil')
}

//------------------------------------------------------------------------------------------------
export function interaktion_text(k: TFederkennlinie): string {
    //--------------------------------------------------------------------------------------------
    // z. B. "M-N: Rechteck, Npl Zug = 3000 kN, Npl Druck = 3000 kN", leer ohne Interaktion
    if (!hat_interaktion(k)) return ''
    const art = k.interaktion === 'rechteck' ? msg('Rechteckquerschnitt') : msg('I-Querschnitt')
    return 'M-N: ' + art + ', Npl ' + msg('Zug') + ' = ' + k.Npl_zug + ' kN, Npl ' + msg('Druck') + ' = ' + k.Npl_druck + ' kN'
}

//------------------------------------------------------------------------------------------------
export function fy_minus(k: TFederkennlinie): number {
    //--------------------------------------------------------------------------------------------
    return k.symmetrisch ? -k.Fy_plus : k.Fy_minus;
}

//------------------------------------------------------------------------------------------------
export function federkennlinien_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_federkennlinien') as any;
    el?.aktualisieren?.();
}
