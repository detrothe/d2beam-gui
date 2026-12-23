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
export type Hysterese = 'elastisch' | 'masing' | 'takeda';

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
    // Entlastung beim Polygon (Stufe 5a): elastisch = auf derselben Kurve zurück (keine Energiedissipation),
    // Masing = kinematisch (Äste = doppelt gestreckte Erstbelastungskurve ab dem Umkehrpunkt, mit Gedächtnis),
    // Takeda = Steifigkeitsabbau (Entlastung mit k0·(s_y/s_max)^alpha, Wiederbelastung zum größten Punkt der
    // Gegenseite). Fehlt in älteren Dateien = elastisch.
    hysterese: Hysterese = 'elastisch';
    takeda_alpha = 0.4;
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
    steilste(): number;                      // größte Steigung der ganzen Kennlinie (kritischer Zeitschritt, zentrale Differenzen)
    bestaetigen(s: number): void;
    zuruecksetzen(): void;
    anfangszustand(): void;
    ist_plastisch(): boolean;
    ist_ausgefallen(): boolean;
    ist_linear(): boolean;
    zustand?(): string;                      // Text für die Ausgabe (elastisch, plastisch, Ast 2, ausgefallen, ...)
    setze_normalkraft?(N: number): void;     // nur bei M-N-Interaktion, vor kraft()/tangente() gerufen
    fliessgrenze?(F: number): number;        // wirksame Fließgrenze in Richtung von F (für die Ausgabe)
}

//------------------------------------------------------------------------------------------------
type Interaktion = 'keine' | 'rechteck' | 'i_profil' | 'polygon';

//------------------------------------------------------------------------------------------------
function eta_interaktion(art: Interaktion, N: number, Npl_zug: number, Npl_druck: number, punkte: number[][] = []): number {
    //--------------------------------------------------------------------------------------------
    // Abminderung der Fließgrenze einer Momentenfeder durch die Normalkraft N (Zug positiv):
    // Rechteck eta = 1 - n², I-Profil (Näherung) eta = min(1; 1,11 (1 - n)), n = N / Npl_zug bzw. |N| / Npl_druck,
    // Polygon: Punkte [N, eta] nach N sortiert, linear interpoliert, außerhalb eta = 0
    if (art === 'keine') return 1.0
    if (art === 'polygon') {
        if (punkte.length === 0) return 1.0
        if (N < punkte[0][0] || N > punkte[punkte.length - 1][0]) return 0.0
        for (let i = 1; i < punkte.length; i++) {
            const [N0, e0] = punkte[i - 1], [N1, e1] = punkte[i]
            if (N <= N1) return N1 > N0 ? e0 + (e1 - e0) * (N - N0) / (N1 - N0) : e1
        }
        return punkte[punkte.length - 1][1]
    }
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
    steilste() { return this.c; }
    bestaetigen(_s: number) { }
    zuruecksetzen() { }
    anfangszustand() { }
    ist_plastisch() { return false; }
    ist_ausgefallen() { return false; }
    ist_linear() { return true; }
}

//------------------------------------------------------------------------------------------------
class FederElastoPlastisch implements Federgesetz {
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
        private interaktion: Interaktion = 'keine', private Npl_zug = 0.0, private Npl_druck = 0.0,
        private interaktion_punkte: number[][] = []) {
        if (interaktion !== 'keine') this.setze_normalkraft = (N: number) => {
            this.eta = eta_interaktion(this.interaktion, N, this.Npl_zug, this.Npl_druck, this.interaktion_punkte)
        }
    }

    zustand() { return this.plastisch ? msg('plastisch') : msg('elastisch'); }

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
    steilste() { return this.c; }
    bestaetigen(s: number) { this.s_pl = this.versuch(s).s_pl; }
    zuruecksetzen() { }
    anfangszustand() { this.s_pl = 0.0; this.plastisch = false; this.eta = 1.0; }
    ist_plastisch() { return this.plastisch; }
    ist_ausgefallen() { return false; }
    ist_linear() { return false; }
}

// Wegsteuerung aktiv (Stufe 4a): fallende Äste mit ihrer echten (negativen) Tangente, sonst Sekante
let wegsteuerung = false
export function set_wegsteuerung(an: boolean) { wegsteuerung = an }

//------------------------------------------------------------------------------------------------
class FederPolygon implements Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Polygonale Kennlinie ohne Hysterese (Stufe 3: Entlastung auf derselben Kurve). Punkte [s, F] in m bzw. rad
    // und kN bzw. kNm, ohne Ursprung; der Ursprung gehört immer dazu. Negativer Ast: Punkte mit s < 0 oder
    // Spiegelung des positiven Astes. Ohne negativen Ast (und ohne Spiegelung) ist F = 0 für s < 0.
    // Nach dem letzten Punkt je Richtung: konstant, verlängern (letzte Steigung) oder versagen (F = 0).
    //
    // Tangente für Newton: Steigung, wenn positiv. Im Bereich F = 0 vor dem ersten Punkt mit F ≠ 0 (Spiel) die
    // Sekante zu diesem Punkt, damit die Matrix nicht singulär wird; bei fallenden Ästen die Sekante F/s;
    // waagerechte Äste mit F ≠ 0, Versagen und fehlender Ast: 0.
    protected pts: number[][] = []           // sortiert, mit Ursprung
    protected hat_negativ = false
    protected letzter = ''                   // Zustand beim letzten Aufruf
    protected gebrochen = false              // bestätigtes Versagen (Laststeigerung): bleibt ausgefallen

    constructor(punkte: number[][], spiegeln: boolean, private nach_plus: NachLetztemPunkt, private nach_minus: NachLetztemPunkt) {
        const pos = punkte.filter((p) => p[0] > 0.0).sort((a, b) => a[0] - b[0])
        let neg = punkte.filter((p) => p[0] < 0.0).sort((a, b) => a[0] - b[0])
        if (spiegeln) {
            neg = pos.map((p) => [-p[0], -p[1]]).reverse()
            this.nach_minus = nach_plus
        }
        this.hat_negativ = neg.length > 0
        this.pts = [...neg, [0.0, 0.0], ...pos]
    }

    // Erstbelastungskurve (Rückgrat) an der Stelle s
    rueckgrat(s: number): { F: number, cT: number, zustand: string } {
        if (this.gebrochen) return { F: 0.0, cT: 0.0, zustand: msg('ausgefallen') }
        const p = this.pts, n = p.length
        const i0 = p.findIndex((q) => q[0] === 0.0)
        if (s > p[n - 1][0]) return this.danach(s, n - 1, n - 2, this.nach_plus, +1)
        if (s < p[0][0]) {
            if (!this.hat_negativ) return { F: 0.0, cT: 0.0, zustand: msg('ohne Ast') }
            return this.danach(s, 0, 1, this.nach_minus, -1)
        }
        // Abschnitt p[k-1] .. p[k]: erster Punkt mit s <= p[k]; bei s = 0 der erste Abschnitt des positiven Astes
        let k = s === 0.0 ? i0 + 1 : p.findIndex((q, j) => j > 0 && s <= q[0])
        const [s0, F0] = p[k - 1], [s1, F1] = p[k]
        const m = (F1 - F0) / (s1 - s0)
        const F = F0 + m * (s - s0)
        const ast = k > i0 ? k - i0 : -(i0 - k + 1)
        return { F: F, cT: this.tangente_waehlen(s, F, m), zustand: msg('Ast') + ' ' + ast }
    }

    private danach(s: number, iEnde: number, iVor: number, art: NachLetztemPunkt, richtung: number): { F: number, cT: number, zustand: string } {
        const [sE, FE] = this.pts[iEnde], [sV, FV] = this.pts[iVor]
        if (art === 'versagen') return { F: 0.0, cT: 0.0, zustand: msg('ausgefallen') }
        if (art === 'konstant') return { F: FE, cT: 0.0, zustand: msg('nach letztem Punkt') }
        const m = (FE - FV) / (sE - sV)
        const F = FE + m * (s - sE)
        void richtung
        return { F: F, cT: this.tangente_waehlen(s, F, m), zustand: msg('nach letztem Punkt') }
    }

    private tangente_waehlen(s: number, F: number, m: number): number {
        if (m > 0.0) return m
        if (F === 0.0) {
            // Spiel: Sekante zum ersten Punkt mit F ≠ 0 auf dieser Seite
            const seite = s >= 0.0 ? this.pts.filter((q) => q[0] > 0.0) : this.pts.filter((q) => q[0] < 0.0).reverse()
            const q = seite.find((q) => q[1] !== 0.0)
            return q ? q[1] / q[0] : 0.0
        }
        if (m < 0.0 && wegsteuerung) return m     // Wegsteuerung: echte Tangente auf fallenden Ästen
        if (m < 0.0 && s !== 0.0 && F / s > 0.0) return F / s
        return 0.0
    }

    kraft(s: number) { const v = this.rueckgrat(s); this.letzter = v.zustand; return v.F; }
    tangente(s: number) { const v = this.rueckgrat(s); this.letzter = v.zustand; return v.cT; }
    // gilt auch mit Hysterese: Masing streckt das Rückgrat nur, Takeda entlastet höchstens mit der Sekante zum ersten Punkt
    steilste() {
        let k = 0.0
        for (let i = 1; i < this.pts.length; i++) {
            k = Math.max(k, (this.pts[i][1] - this.pts[i - 1][1]) / (this.pts[i][0] - this.pts[i - 1][0]))
        }
        return k
    }
    bestaetigen(s: number) { if (this.rueckgrat(s).zustand === msg('ausgefallen')) this.gebrochen = true; }
    zuruecksetzen() { }
    anfangszustand() { this.letzter = ''; this.gebrochen = false; }
    ist_plastisch() { return false; }
    ist_ausgefallen() { return this.letzter === msg('ausgefallen'); }
    ist_linear() { return false; }
    zustand() { return this.letzter; }
}

//------------------------------------------------------------------------------------------------
class FederMasing extends FederPolygon {
    //--------------------------------------------------------------------------------------------
    // Polygon mit Hysterese nach Masing (kinematisch, Stufe 5a). Erstbelastung auf dem Polygon (Rückgrat). Nach
    // einer Umkehr bei (s_r, F_r) gilt F = F_r + 2·F_R((s - s_r)/2): die doppelt gestreckte Erstbelastungskurve
    // (für s < s_r deren negativer Ast). Gedächtnis: erreicht ein Ast den Umkehrpunkt, an dem der vorige Ast begann,
    // ist die innere Schleife geschlossen und es geht auf dem älteren Ast weiter. Der erste Ast nach dem Verlassen
    // des Rückgrats geht auf der Gegenseite wieder ins Rückgrat über, sobald er es erreicht, frühestens beim
    // Spiegelpunkt des Umkehrpunkts bzw. bei der bisher größten Verformung dieser Seite (bei symmetrischem Polygon
    // genau dort, bei unsymmetrischem näherungsweise).
    // Bei elastisch-ideal-plastischem Polygon ergibt sich genau die Schleife von FederElastoPlastisch.
    private stapel: { s: number, F: number }[] = []      // bestätigte Umkehrpunkte
    private d = 0                                        // bestätigte Laufrichtung (+1, -1, 0 = noch keine)
    private sc = 0.0
    private Fc = 0.0
    private smax = [0.0, 0.0]                            // bisher größte Verformung auf dem Rückgrat: [+, -]

    private bahn(s: number): { F: number, cT: number, zustand: string, st: { s: number, F: number }[], d: number } {
        const st = this.stapel.slice()
        let d = this.d
        if (this.gebrochen) return { F: 0.0, cT: 0.0, zustand: msg('ausgefallen'), st, d }
        const ds = s - this.sc
        if (ds !== 0.0) {
            const r = Math.sign(ds)
            if (d !== 0 && r !== d) st.push({ s: this.sc, F: this.Fc })
            d = r
        }
        for (; ;) {
            if (st.length === 0) return { ...this.rueckgrat(s), st, d }
            if (st.length >= 2 && (s - st[st.length - 2].s) * d > 0.0) { st.length -= 2; continue }   // Schleife geschlossen
            const top = st[st.length - 1]
            const h = this.rueckgrat((s - top.s) / 2.0)
            const F = top.F + 2.0 * h.F
            if (st.length === 1 && s * d >= Math.max(Math.abs(top.s), Math.abs(this.smax[d > 0 ? 0 : 1]))) {
                const b = this.rueckgrat(s)
                if (d * (F - b.F) >= 0.0) { st.length = 0; return { ...b, st, d } }
            }
            return { F, cT: h.cT, zustand: F === 0.0 || Math.sign(F) === d ? msg('Wiederbelastung') : msg('Entlastung'), st, d }
        }
    }

    kraft(s: number) { const v = this.bahn(s); this.letzter = v.zustand; return v.F; }
    tangente(s: number) { const v = this.bahn(s); this.letzter = v.zustand; return v.cT; }
    bestaetigen(s: number) {
        const v = this.bahn(s)
        if (v.zustand === msg('ausgefallen')) this.gebrochen = true
        if (v.st.length === 0 && s !== 0.0) {
            const i = s > 0.0 ? 0 : 1
            if (Math.abs(s) > Math.abs(this.smax[i])) this.smax[i] = s
        }
        this.stapel = v.st; this.d = v.d; this.sc = s; this.Fc = v.F
    }
    anfangszustand() { super.anfangszustand(); this.stapel = []; this.d = 0; this.sc = 0.0; this.Fc = 0.0; this.smax = [0.0, 0.0]; }
}

//------------------------------------------------------------------------------------------------
type TakedaModus =
    { art: 'r' } |                                                       // auf dem Rückgrat
    { art: 'e', sr: number, Fr: number, ku: number, vorher: TakedaModus } |   // Entlastung ab (sr, Fr)
    { art: 'w', s0: number, seite: number }                              // Wiederbelastung ab (s0, 0) zur Seite ±1

class FederTakeda extends FederPolygon {
    //--------------------------------------------------------------------------------------------
    // Polygon mit Hysterese nach Takeda (Steifigkeitsabbau, vereinfacht, Stufe 5a). Erstbelastung auf dem Polygon.
    // Entlastung geradlinig mit k_u = k0·(s_y/s_max)^alpha (k0, s_y: Sekante zum ersten Punkt mit F ≠ 0 dieser
    // Seite, s_max: bisher größte Verformung dieser Seite auf dem Rückgrat; k_u = k0, solange s_max <= s_y) bis
    // F = 0. Danach Wiederbelastung geradlinig zum größten bisher erreichten Rückgratpunkt der Gegenseite (anfangs
    // deren erster Punkt), dahinter auf dem Rückgrat weiter. Kehrt die Verformung während der Entlastung um, geht
    // es auf der Entlastungsgeraden zurück und am Umkehrpunkt auf dem vorherigen Ast weiter. Ohne Ast auf einer
    // Seite (F = 0) bleibt die Feder dort schlaff.
    private modus: TakedaModus = { art: 'r' }
    private d = 0
    private sc = 0.0
    private Fc = 0.0
    private smax = [0.0, 0.0]                // bisher größte Verformung auf dem Rückgrat: [+, -]
    private fliess: ({ s: number, F: number } | null)[] = [null, null]   // erster Punkt mit F ≠ 0 je Seite

    constructor(punkte: number[][], spiegeln: boolean, nach_plus: NachLetztemPunkt, nach_minus: NachLetztemPunkt, private alpha: number) {
        super(punkte, spiegeln, nach_plus, nach_minus)
        const pos = this.pts.find((q) => q[0] > 0.0 && q[1] !== 0.0)
        const neg = [...this.pts].reverse().find((q) => q[0] < 0.0 && q[1] !== 0.0)
        this.fliess = [pos ? { s: pos[0], F: pos[1] } : null, neg ? { s: neg[0], F: neg[1] } : null]
    }

    private idx(seite: number) { return seite > 0 ? 0 : 1 }

    private ku(seite: number): number {
        const f = this.fliess[this.idx(seite)]
        if (!f) return 0.0
        const k0 = f.F / f.s
        const sm = Math.abs(this.smax[this.idx(seite)])
        return sm > Math.abs(f.s) ? k0 * Math.pow(Math.abs(f.s) / sm, this.alpha) : k0
    }

    private ziel(seite: number): { s: number, F: number } | null {
        const f = this.fliess[this.idx(seite)]
        if (!f) return null
        const sm = this.smax[this.idx(seite)]
        if (Math.abs(sm) > Math.abs(f.s)) return { s: sm, F: this.rueckgrat(sm).F }
        return f
    }

    private bahn(s: number): { F: number, cT: number, zustand: string, modus: TakedaModus, d: number } {
        let modus = this.modus
        let d = this.d
        if (this.gebrochen) return { F: 0.0, cT: 0.0, zustand: msg('ausgefallen'), modus, d }
        const r = Math.sign(s - this.sc)
        if (r !== 0) {
            if (d !== 0 && r !== d) {
                // Umkehr am bestätigten Punkt
                if (this.Fc === 0.0) {
                    if (modus.art !== 'r') modus = { art: 'w', s0: this.sc, seite: r }
                } else if (Math.sign(this.Fc) === -r && modus.art !== 'e') {
                    modus = { art: 'e', sr: this.sc, Fr: this.Fc, ku: this.ku(Math.sign(this.Fc)), vorher: modus }
                }
            }
            d = r
        }
        for (let schutz = 0; schutz < 20; schutz++) {
            if (modus.art === 'r') {
                const b = this.rueckgrat(s)
                return { ...b, modus, d }
            }
            if (modus.art === 'e') {
                const F = modus.Fr + modus.ku * (s - modus.sr)
                if ((s - modus.sr) * Math.sign(modus.Fr) > 0.0) { modus = modus.vorher; continue }   // zurück über den Umkehrpunkt
                if (modus.ku > 0.0 && Math.sign(F) === -Math.sign(modus.Fr)) {                           // durch null: Wiederbelastung
                    modus = { art: 'w', s0: modus.sr - modus.Fr / modus.ku, seite: -Math.sign(modus.Fr) }
                    continue
                }
                if (modus.ku === 0.0) return { F: modus.Fr, cT: 0.0, zustand: msg('Entlastung'), modus, d }
                return { F, cT: modus.ku, zustand: msg('Entlastung'), modus, d }
            }
            // Wiederbelastung zum Zielpunkt der Seite
            const z = this.ziel(modus.seite)
            if (!z || (s - modus.s0) * modus.seite <= 0.0) return { F: 0.0, cT: 0.0, zustand: msg('Wiederbelastung'), modus, d }
            if ((s - z.s) * modus.seite >= 0.0 || (z.s - modus.s0) * modus.seite <= 0.0) { modus = { art: 'r' }; continue }
            const m = z.F / (z.s - modus.s0)
            return { F: m * (s - modus.s0), cT: m, zustand: msg('Wiederbelastung'), modus, d }
        }
        return { ...this.rueckgrat(s), modus: { art: 'r' }, d }
    }

    kraft(s: number) { const v = this.bahn(s); this.letzter = v.zustand; return v.F; }
    tangente(s: number) { const v = this.bahn(s); this.letzter = v.zustand; return v.cT; }
    bestaetigen(s: number) {
        const v = this.bahn(s)
        if (v.zustand === msg('ausgefallen')) this.gebrochen = true
        if (v.modus.art === 'r' && s !== 0.0) {
            const i = this.idx(Math.sign(s))
            if (Math.abs(s) > Math.abs(this.smax[i])) this.smax[i] = s
        }
        this.modus = v.modus; this.d = v.d; this.sc = s; this.Fc = v.F
    }
    anfangszustand() {
        super.anfangszustand(); this.modus = { art: 'r' }; this.d = 0; this.sc = 0.0; this.Fc = 0.0; this.smax = [0.0, 0.0]
    }
}

//------------------------------------------------------------------------------------------------
export class FederAusfall implements Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Knotenfeder, die in einer Richtung ausfällt (Stufe 3a): richtung = -1 fällt bei s < 0 aus, +1 bei s > 0.
    // Auf der wirksamen Seite gilt das innere Federgesetz (linear oder Kennlinie). Bei s = 0 wirksam, damit die
    // erste Iteration die lineare Lösung ist.
    private aus = false

    constructor(private innen: Federgesetz, private richtung: number) { }

    private faellt_aus(s: number) { return this.richtung * s > 0.0; }
    kraft(s: number) { this.aus = this.faellt_aus(s); return this.aus ? 0.0 : this.innen.kraft(s); }
    tangente(s: number) { this.aus = this.faellt_aus(s); return this.aus ? 0.0 : this.innen.tangente(s); }
    steilste() { return this.innen.steilste(); }
    bestaetigen(s: number) { if (!this.faellt_aus(s)) this.innen.bestaetigen(s); }
    zuruecksetzen() { this.innen.zuruecksetzen(); }
    anfangszustand() { this.aus = false; this.innen.anfangszustand(); }
    ist_plastisch() { return !this.aus && this.innen.ist_plastisch(); }
    ist_ausgefallen() { return this.aus || this.innen.ist_ausgefallen(); }
    ist_linear() { return false; }
    zustand() { return this.aus ? msg('ausgefallen') : (this.innen.zustand?.() || msg('wirksam')); }
}

//------------------------------------------------------------------------------------------------
export function knotenfeder_passt(art: FederArt, richtung: number): boolean {
    //--------------------------------------------------------------------------------------------
    // Knotenfeder: x' und z' brauchen eine Kraftkennlinie (N oder V), phi eine Momentenkennlinie
    return richtung === 2 ? art === 'M' : art !== 'M';
}

//------------------------------------------------------------------------------------------------
export function steigung_erster_ast(punkte: number[][]): number {
    //--------------------------------------------------------------------------------------------
    // c einer Polygon-Kennlinie für die lineare Rechnung: Sekante zum ersten Punkt mit F ≠ 0 (s > 0)
    const q = punkte.filter((p) => p[0] > 0.0).sort((a, b) => a[0] - b[0]).find((p) => p[1] !== 0.0)
    return q ? q[1] / q[0] : 0.0
}

//------------------------------------------------------------------------------------------------
export function erzeuge_federgesetz(k: TFederkennlinie, nichtlinear: boolean): Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Nichtlineare Kennlinien nur bei „Materialeigenschaften nichtlinear“ (Kombinationen, Newton-Iteration).
    // Sonst wird mit der elastischen Steigung c gerechnet (Hinweis in cad_rechnen).
    if (nichtlinear && k.typ === 'elastoplastisch') {
        const Fy_minus = k.symmetrisch ? -k.Fy_plus : k.Fy_minus
        const ia = hat_interaktion(k) ? k.interaktion as Interaktion : 'keine'
        return new FederElastoPlastisch(k.c, k.Fy_plus, Fy_minus, ia, k.Npl_zug, k.Npl_druck, k.interaktion_punkte)
    }
    if (nichtlinear && k.typ === 'polygon') {
        if (k.hysterese === 'masing') return new FederMasing(k.punkte, k.spiegeln, k.nach_letztem_punkt_plus, k.nach_letztem_punkt_minus)
        if (k.hysterese === 'takeda') return new FederTakeda(k.punkte, k.spiegeln, k.nach_letztem_punkt_plus, k.nach_letztem_punkt_minus, k.takeda_alpha)
        return new FederPolygon(k.punkte, k.spiegeln, k.nach_letztem_punkt_plus, k.nach_letztem_punkt_minus)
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
    if (k.typ === 'polygon') t = kennlinie_typ_text(k) + ', ' + polygon_text(k, format)
    return t
}

//------------------------------------------------------------------------------------------------
function nach_letztem_punkt_text(n: NachLetztemPunkt): string {
    //--------------------------------------------------------------------------------------------
    if (n === 'verlaengern') return msg('letzte Steigung weiter');
    if (n === 'versagen') return msg('Versagen');
    return msg('konstant');
}

//------------------------------------------------------------------------------------------------
export function polygon_text(k: TFederkennlinie, format: (x: number) => string = (x) => String(x)): string {
    //--------------------------------------------------------------------------------------------
    // z. B. "(s [mrad]; F [kNm]) = (1; 0) (3; 40) (5; 50), gespiegelt, danach konstant"
    const es = k.art === 'M' ? 'mrad' : 'mm'
    const pkt = [...k.punkte].sort((a, b) => a[0] - b[0]).map((p) => '(' + format(p[0] * 1000.0) + '; ' + format(p[1]) + ')').join(' ')
    let t = '(s [' + es + ']; F [' + einheit_federkraft(k.art) + ']) = ' + pkt
    if (k.spiegeln) t += ', ' + msg('gespiegelt') + ', ' + msg('danach') + ' ' + nach_letztem_punkt_text(k.nach_letztem_punkt_plus)
    else {
        t += ', ' + msg('danach') + ' + ' + nach_letztem_punkt_text(k.nach_letztem_punkt_plus)
        if (k.punkte.some((p) => p[0] < 0.0)) t += ', − ' + nach_letztem_punkt_text(k.nach_letztem_punkt_minus)
        else t += ', ' + msg('kein negativer Ast (F = 0)')
    }
    if (k.hysterese === 'masing') t += ', ' + msg('Hysterese Masing')
    else if (k.hysterese === 'takeda') t += ', ' + msg('Hysterese Takeda') + ' α = ' + format(k.takeda_alpha)
    return t
}

//------------------------------------------------------------------------------------------------
export function hat_interaktion(k: TFederkennlinie): boolean {
    //--------------------------------------------------------------------------------------------
    return k.typ === 'elastoplastisch' && k.art === 'M' &&
        (k.interaktion === 'rechteck' || k.interaktion === 'i_profil' || (k.interaktion === 'polygon' && k.interaktion_punkte.length > 0))
}

//------------------------------------------------------------------------------------------------
export function interaktion_text(k: TFederkennlinie): string {
    //--------------------------------------------------------------------------------------------
    // z. B. "M-N: Rechteck, Npl Zug = 3000 kN, Npl Druck = 3000 kN", leer ohne Interaktion
    if (!hat_interaktion(k)) return ''
    if (k.interaktion === 'polygon') {
        return 'M-N: ' + msg('Polygon') + ' (N; η) = ' + k.interaktion_punkte.map((p) => '(' + p[0] + '; ' + p[1] + ')').join(' ')
    }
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
