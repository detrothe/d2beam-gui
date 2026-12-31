// Datenklassen des Rechenmodells (Knoten, Elemente, Lasten, Massen, Vorverformungen), aus rechnen.ts ausgelagert,
// damit Eingabe-, CAD- und Elementmodule sie ohne Importzyklus über rechnen.ts nutzen können.
// Diese Datei darf nur Typen importieren.

import type { TSchichtElement } from "./schicht_rechnen"
import type { TIdeellElement } from "./ideell"

export class TNode {
    x: number = 1.0                                 // Knotenkoordinaten bezogen auf Hilfskoordinatensystem
    z: number = 1.0

    L = [0, 0, 0]                                   // Lagerbedingung  bei Eingabe: 0=frei, 1=fest, später enthält L() die Gleichungsnummern
    L_org = [0, 0, 0]                               // Lagerbedingung  bei Eingabe unverändert
    kx = 0.0
    kz = 0.0
    kphi = 0.0
    // Knotenfedern nichtlinear (Stufe 3a, nur bei „Materialeigenschaften nichtlinear“), je Richtung x', z', phi:
    // Name einer Federkennlinie (sonst linear mit k) und Ausfall: 0 = wirkt immer, -1 = fällt bei negativer,
    // +1 = bei positiver Verschiebung aus (z nach unten positiv: Abheben nach oben = -1)
    feder: (string | null)[] = [null, null, null]
    ausfall = [0, 0, 0]
    starr_aus = [false, false, false]               // starre Richtung mit Ausfall, nichtlinear als steife Feder (calc_neq_and_springs)
    nel: number = 0                                 // Anzahl der Elemente, die an dem Knoten hängen

    is_used = false

    phi = 0.0                                       // Drehung des Lagers im Gegenuhrzeigersinn
    co = 1.0
    si = 0.0
    show_phi = true
    spring_index = -1                               // interne Federnummer , index in el[]
}

export class TNodeDisp {                                   // Knotenzwangsverformungen, analog zu Knotenkräften
    node = 0                                        // werden aber mit TElDisp0 wie Elementlasten verarbeitet
    lf = 0
    dispx0 = 0.0                                    // Knotenvorverformungen gedreht in Richtung eines gedrehten Lagers
    dispz0 = 0.0
    phi0 = 0.0
    ux = 0.0                                        // Knotenvorverformungen in globale x-Richtung
    uz = 0.0                                        // Knotenvorverformungen in globale z-Richtung
    dispL = [false, false, false]                   // leere Zellen enthalten keine vorverformungen
}

// Stab mit veränderlichem Querschnitt (Voute, Rubin-Stab): Querschnittsart und Maße an beiden Enden in m, dazwischen linear (voute.ts).
// Maße wie TQuerschnittsform in querschnittsformen.ts, art = 1 Rechteck mit h und b
export interface TVouteForm { art: number; h: number; b: number; tw: number; tf: number; t: number; r: number }
export interface TVoute { a: TVouteForm; e: TVouteForm }

export class TElement {
    qname: string = ''
    qname_ende = ''             // Rubin-Stab mit Voute: Querschnitt am Stabende, sonst ''
    isActive = true;
    elTyp: number = 0           // Stabtyp (stabtypen.ts): 0 Biegestab, 1–3 Fachwerkstab, 4–7 Schichtenstab, 8 Rubin-Stab
    schicht: TSchichtElement | null = null   // Schichtenstab: Querschnitt und Bewehrung des Teilelements (cad_rechnen)
    voute: TVoute | null = null              // Rubin-Stab mit Voute: Querschnitt an den Enden des Teilelements (cad_rechnen)
    achsversatz = [0.0, 0.0, 0.0, 0.0]       // Rubin-Stab mit Voute: Anfang und Ende der Schwerachse ab dem Knoten [x1, z1, x2, z2] in m, global
    ideell: TIdeellElement | null = null     // Biegestab mit Bewehrung bzw. Spannglied: ideelle Querschnittswerte (ideell.ts)
    nknoten: number = 2
    EModul: number = 0.0
    querdehnzahl: number = 0.3
    schubfaktor: number = 0.833
    gmodul: number = 0.0
    dicke: number = 0.0
    faktor_dehn = 1.0
    k_0 = 0.0                          // Bettungsmodul nach Winkler
    k_1 = 0.0                          // Schubbettung in kN (Zwei-Parameter-Modell)
    teil_anteil = 1.0                  // Länge des Teilelements / Länge des elastischen Eingabestabes (Ausgabeteilung)
    x1: number = 0.0
    x2: number = 0.0
    z1: number = 0.0
    z2: number = 0.0
    sl: number = 0.0                    // Stablänge
    aL = 0.0                             // starres Stabende limks (Stabanfang)
    aR = 0.0                            // starres Stabende rechts
    nod = [0, 0, 0, 0]                  // globale Knotennummer der Stabenden
    lm: number[] = []
    gelenk = [0, 0, 0, 0, 0, 0]
    feder: (string | null)[] = [null, null, null, null, null, null]   // Federkennlinie je Gelenk (Federgelenk)
    nGelenke = 0
    estiff: number[][] = []
    estm: number[][] = []
    ksig: number[][] = []
    trans: number[][] = []
    F: number[] = Array(14)             // Stabendgrößen nach WGV im globalen Koordinatensystem
    FL: number[] = Array(14)            // Stabendgrößen nach KGV im lokalen Koordinatensystem
    F34 = [0.0, 0.0]
    cosinus: number = 0.0
    sinus: number = 0.0
    alpha: number = 0.0
    normalkraft: number = 0.0
    u: number[] = Array(14)
    prop_ptr: any
    npar_ptr: any
    xz_ptr: any
    brAbst_ptr: any
    stress_ptr: any

    mat_koppelfeder: number[] = Array(7)  // Eigenschaften der Koppelfeder
}

export class TLoads {
    node: number = -1
    lf: number = -1
    p = [0.0, 0.0, 0.0]
    Px = 0.0                                 // Last in globale x-Richtung
    Pz = 0.0                                 // Last in globale z-Richtung
    alpha = 0.0
    Px_org = 0.0                             // im gedrehten Koordinatensystem des Eingabedialogs
    Pz_org = 0.0
}

export class TMass {
    node: number = -1
    mass = 0.0
    theta = 0.0
}

// Knotenverformung (8) und Versetzung (11): der Lastvektor k·dispL0 hängt von der Steifigkeit ab und wird in jedem Schritt neu gerechnet
export function ist_weglast(art: number): boolean { return art === 8 || art === 11; }

export class TElLoads {
    element: number = 0
    lf: number = 0
    art: number = 0
    pL: number = 0.0
    pR: number = 0.0
    x: number = 0.0
    P: number = 0.0
    M: number = 0.0
    Tu: number = 0.0
    To: number = 0.0
    kappa_dT: number = 0.0
    eps_Ts: number = 0.0
    sigmaV: number = 0.0
    delta_s: number = 0.0
    spannglied: string = ''             // Vorspannung beim Schichtenstab: Name des Spannglieds, '' = alle im Stab
    ist_zuwachs = false                 // Kraftzuwachs ΔP eines Spannglieds ohne Verbund (vom Programm erzeugt)

    dispx0 = 0.0
    dispz0 = 0.0
    phi0 = 0.0
    node0 = 0
    dispL0: number[] = Array(6)         // Sprung an den elastischen Stabenden: Knotenverformung (art 8), Versetzung (art 11)
    versetzung: number[] | null = null  // Versetzung: Eingabe Δu, Δw [mm], Δφ [mrad]; beim Fachwerkstab als Spannschloss (art 10)
    ieq0 = [-1, -1, -1]                 // Gleichungsnummern für vordefinierte Knotenverformungen

    C1: number = 0.0                    // Integrationskonstante C1 für beidseitig eingespannt
    C2: number = 0.0                    // Integrationskonstante C2 für beidseitig eingespannt
    CwP: number = 0.0                   // Durchbiegung w infolge P beidseitig eingespannter Balken
    CphiP: number = 0.0                 // Verdrehung phi infolge P beidseitig eingespannter Balken
    CwM: number = 0.0                   // Durchbiegung w infolge M beidseitig eingespannter Balken
    CphiM: number = 0.0                 // Verdrehung phi infolge M beidseitig eingespannter Balken

    re: number[] = Array(6)             // Elementlastvektor lokal
    el_r: number[] = Array(10)          // Elementlastvektor im globalen Koordinatensystem, enthält Gelenke

    u0 = 0.0                            // Längsverschiebung aus Vorspannung oder Spannscloss
}

export class TStabvorverformung {
    element: number = -1
    lf: number = -1
    p = [0.0, 0.0, 0.0]
}

export class TStabvorverformung_komb {
    w0a: number = 0
    w0e: number = 0
    w0m: number = 0
    defined = false
}

export class TMaxValues {
    disp = 0.0
    N = 0.0
    Vz = 0.0
    My = 0.0
    eload = 0.0
    press = 0.0

    zero() {
        this.disp = 0.0
        this.N = 0.0
        this.Vz = 0.0
        this.My = 0.0
        this.eload = 0.0
        this.press = 0.0
    }
}

export class TMaxU0 {
    ieq = -1
    u0 = 0.0
}

// Verformungen im Stab je Lastschritt (verformung_im_stab.ts)
export interface TStabVerformung {
    neigung: number          // größte Neigung der Biegelinie [rad]
    neigung_el: number       // FE-Element dazu, -1: keins
    w: number                // größte Durchbiegung quer zur Verbindungslinie der Stabenden [m], Betrag
    w_el: number
    seil_N: number           // Zugkraft aus der Durchbiegung [kN] in einem längs gehaltenen Stab, 0 = ohne Bedeutung
    seil_el: number
}

interface TLastschritt {
    kombi: number                // Nummer der Kombination der Kette, deren Lasten gesteigert werden (1-basiert)
    lambda: number               // Faktor auf deren Lasten
    u: number                    // Kontrollverschiebung in m bzw. rad
    ereignisse: string[]
    t?: number                   // Kriechen und Schwinden: Zeit in Tagen ab Beginn der Kette (nur mit Betonstäben)
    stab?: TStabVerformung       // größte Neigung und Durchbiegung im Stab, Seilwirkung (verformung_im_stab.ts)
}

export interface TLaststeigerung {
    schritte: TLastschritt[]
    lambda_ende: number          // erreichter Faktor der letzten Kombination der Kette
    gesteigert: boolean          // letzte Kombination mit „steigern“
    lambda_max: number
    abbruch: string              // '' = λmax bzw. volle Last erreicht, sonst Grund
    kontroll_knoten: number      // FE-Knotenindex (-1: keiner)
    kontroll_richtung: number
    achse_stab?: boolean         // u = größte Durchbiegung im Stab statt der Verschiebung des Kontrollknotens
    weg: boolean                 // letzte Kombination mit Wegsteuerung (auch zyklisch)
    zyklisch: boolean            // letzte Kombination zyklisch (Stufe 5b)
    u_ziel: number               // Zielverschiebung in m bzw. rad (nur weg; zyklisch: letzte)
    ziel_erreicht: boolean
    lambda_hoechst: number       // größter λ der letzten Kombination
    u_hoechst: number            // Kontrollverschiebung dabei
    linear_aus?: number          // lineare Überlagerung (Stufe 6c): Index der Bauphase des Ausgangszustands, sonst -1
    n_ohne_konvergenz?: number   // übernommene Schritte ohne Konvergenz (Schichtenstäbe nichtlinear)
}

// Bauzustände (Stufe 6a, Schritt 3): System je Kombination für Grafik und PDF (nach der Rechnung sind wieder
// alle Teile aktiv). stab je FE-Stab: 0 = aktiv, 1 = noch nicht eingebaut, 2 = ausgebaut; lager: Knoten mit
// Lager-Bauphase -> gesetzt; gelenk: "ie,i" -> geschlossen; ausgang: 0-basierte Kombination des Ausgangszustands
export interface TBauZustand { stab: number[], lager: Map<number, boolean>, gelenk: Map<string, boolean>, ausgang: number, gestaffelt: boolean }
