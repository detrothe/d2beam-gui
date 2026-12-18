import { lastmassen_berechnen, lastmasse_knoten } from './lastmassen';
import { antwortspektrum, antwortspektrum_anzeige_aktualisieren } from './antwortspektrum';
import { multimodal_vorbereiten, richtungen_kombinieren, ueberlagern, type TMMErgebnis, type TMMHuelle } from './multimodal';
import { ausgabe_multimodal, ausgabe_verschiebung } from './ausgabe';
import { ersatzkraft_rechnen, type TErsatzErgebnis } from './ersatzkraft';
import { verschiebung_rechnen, type TVsKnoten } from './stockwerk';
import { ausgabe_ersatzkraft, lastfall_E_anlegen } from './ersatzkraft_lastfall';
import { kategorie_art, lastfall_daten_lesen, lastfall_kategorie } from './lastfall_kategorien';
declare let Module: any;
import { berechne_extremwerte, sg_zeilen } from "./extremwerte";
import { zustand_kopie, zustand_laden } from "./zustand";
import { bau_aus_el, bau_ein_el, bau_eingabestaebe, bau_lager_aus, bau_lager_ein, bau_modus, bau_versatz, get_komb_r, hat_bauphasen, hat_zeiteffekte, ist_standard, ist_wegsteuerung, kette, komb_titel, kontrollknoten_index, nbau_r, rechenliste_aufbauen, zyklus_ziele } from "./kombination_nl";
import { set_wegsteuerung, erzeuge_federgesetz, get_federkennlinie, FederAusfall, FederLinear, type Federgesetz } from "./federkennlinien";
import { el_name } from "./elementnamen";
import {
    zeitverlauf, zv_index, daempfung_werte, zeitfunktion_werte, interpolieren, nj_antwort, extrem_neu, extrem_dazu,
    set_zv_erg, set_dyn_modal, dyn_modal, ausschwingen_aktiv, type TExtrem, type TZVStatik, type TZVHuelle, type TZVFeder, type Ausgangsart
} from "./zeitverlauf";
import { cad_boxen_system } from "./cad_boxen";
import { ModalNJ, type TDynSystem, type TNLFeder, type Zeitintegrator } from "./zv_integration";
import { msg, str } from '@lit/localize';

//import { app, nlastfaelle_init} from "./haupt"
import { TFVector, TFArray2D, TFArray3D, TFArray3D_0 } from "./TFArray"

import { berechnungErfolgreich, berechnungErforderlich, berechnung_erfolgreich } from './globals'

import { testNumber, myFormat, write } from './utility'
//import {Module} from '../../d2beam_wasm.js'
// @ts-ignore
import { drButtonPM } from "../components/dr-button-pm";

import { gauss } from "./gauss"
import { cholesky, det_cholesky } from "./cholesky"
import { CTimoshenko_beam } from "./timoshenko_beam"
import { CSchichtStab } from "./schichtenstab"
import type { TSchichtElement } from "./schicht_rechnen"
import { ideelle_werte, type TIdeellElement } from "./ideell"
import { set_wahre_tangente } from "./schicht_rechnen"
import { beton_aktiv, h0_rechteck } from "./kriechen_ec2"
import { CTruss } from "./truss"
import { CSpring } from "./feder"
import { CKoppelfeder } from "./koppelfeder"
import { init_grafik, drawsystem, init_two, init_panel, set_unit_grafik, reset_dyn_eigenformen, ergebnisse_grafik_loeschen } from "./grafik";
import { show_controller_THIIO, show_controller_bettung, show_controller_pruefen, show_controller_results, show_controller_truss } from "../components/dr-control-panel"
import { ausgabe, ausgabe_kombinationen_Th_I_O, dyn_ausgabe, kontroll_text, kurve_laststeigerung } from "./ausgabe"
import { verlauf, verlauf_start, verlauf_kombination, verlauf_schritt, verlauf_iteration, verlauf_punkt, verlauf_pause, verlauf_ende, abbruch_grund } from "./nl_verlauf"
import { stufen_loeschen, stufe_merken, stufen_ende } from "./nl_stufen"
import { ausgabe_umhuellende } from "./umhuellende"
import { alertdialog, AlertDialog } from "../pages/confirm_dialog";
import { SlCheckbox } from "@shoelace-style/shoelace";
import { cad_rechnen, get_anzahl_fehler_cad, fe_knoten_ort } from "./cad_rechnen";
import {
    default_querschnitt, incr_querschnittSets, nQuerschnittSets, querschnitts_zaehler, querschnittset,
    set_default_querschnitt, set_querschnitts_zaehler, add_new_cross_section,
    set_querschnittRechteck
} from "./querschnitte";
import { drDialogLager } from "../components/dr-dialog_lager";
import { drDialogKnotenlast } from "../components/dr-dialog_knotenlast";
import { drDialogKnotenmasse } from "../components/dr-dialog_knotenmasse";
import { drDialogStabEigenschaften } from "../components/dr-dialog_stab_eigenschaften";
import { drDialogElementlasten } from "../components/dr-dialog_elementlasten";

// import { read_daten } from "./dateien"

let fatal_error = false;

export let nnodes: number;
export function set_nnodes(wert: number) { nnodes = wert; }
export function inc_nnodes() { nnodes++; }

export let nelem: number;
export function set_nelem(wert: number) { nelem = wert; }
export function inc_nelem() { nelem++; }

export let nelem_Balken = 0;
export function set_nelem_Balken(wert: number) { nelem_Balken = wert; }

export let nelem_Balken_Bettung = 0;      // Anzahl Balken mit Bettung
export function set_nelem_Balken_Bettung(wert: number) { nelem_Balken_Bettung = wert; }

export let nelem_Federn = 0;
export let nelem_koppelfedern = 0;
export let nloads: number = 0;
export function set_nloads(wert: number) { nloads = wert; }

export let neloads: number = 0;
export function set_neloads(wert: number) { neloads = wert; }

export let ntotalEloads: number = 0;
export function set_ntotalEloads(wert: number) { ntotalEloads = wert; }
export let nstabvorverfomungen = 0;
export function set_nstabvorverfomungen(wert: number) { nstabvorverfomungen = wert; }

export let neq: number;
export let nnodesTotal: number = 0;
export function set_nnodesTotal(wert: number): void { nnodesTotal = wert; }

export let nelemTotal: number = 0;
export function set_nelemTotal(wert: number) { nelemTotal = wert; }

export let nlastfaelle: number = 0;
export function set_nlastfaelle(wert: number) { nlastfaelle = wert; }

export let nkombinationen: number = 0;
export function set_nkombinationen(wert: number) { nkombinationen = wert; }

export let nelTeilungen = 10;
export let n_iterationen = 5;
export let ausgabe_gleichgewichtSG = true      // Ausgabe der Gleichgewichtsschnittgrößen
export let P_delta = false;
export let epsDisp_tol = 1.e-5
export let epsForce_tol = 1.e-8
export let nnodalMass: number = 0;
export function set_nnodalMass(wert: number) { nnodalMass = wert; }

export let eigenform_dyn = [] as number[][]
export let maxValue_dyn_eigenform = [] as number[]
export let dyn_el_aus = [] as boolean[]   // „statisch + Erdbeben“ mit Bauablauf: Element fehlt im System der Eigenwerte (Grafik)
export let dyn_neigv = 1;
export let min_mass = 0.0;
export let drehmasse = false;      // Drehträgheit der Querschnitte in der Massenmatrix

export let neigv: number = 2;
export let nNodeDisps = 0;
export function set_nNodeDisps(wert: number) { nNodeDisps = wert; }
export let keineKonvergenzErreicht = false;
export let keineKonvergenzErreicht_eigv = false;
export let alpha_cr_2_low = false;
let alpha_cr_erreicht_unter_1 = false     // Art B, Schichtenstab nichtlinear: α_cr < 1 im erreichten Zustand (fallender Ast)

export let lagerkraft = [] as number[][];
export let disp_lf: TFArray3D;
export let disp_print: TFArray3D;
export let disp_print_kombi: TFArray3D;
export let eigenform_print: TFArray3D_0;
export let stabendkraefte: TFArray3D
export let lagerkraefte: TFArray3D
export let nodeDisp0Force: TFArray3D_0
export let lagerkraefte_kombi: TFArray3D
export let u_lf = [] as number[][]
export let u0_komb = [] as number[][]   // berechnete Schiefstellung
export let eigenform_container_node = [] as TFArray3D[]
export let eigenform_container_u = [] as TFArray2D[]
export let node = [] as TNode[]
export let element = [] as TElement[]
export let feder = [] as TSpring[]
export let nodeDisp0 = [] as TNodeDisp[]
export let load = [] as TLoads[]
export let eload = [] as TElLoads[]
export let stabvorverformung = [] as TStabvorverformung[]
export let kombiTabelle = [] as number[][]
export let kombiTabelle_txt = [] as string[]
export let lastfall_bezeichnung = [] as string[]
export let alpha_cr = [] as number[][]
export let nodalmass = [] as TMass[]
export let dyn_omega = [] as number[]
export let ersatz_erg: TErsatzErgebnis | null = null      // Ersatzkraftverfahren der letzten Rechnung (Antwortspektrum)
export let mm_erg: TMMErgebnis | null = null              // multimodales Antwortspektrumverfahren der letzten Rechnung
export let maxU_schief = 0.03
export let maxU_node = -1
export function set_maxU_node(wert: number) { maxU_node = wert; }
export let maxU_dir = 1

export let nur_eingabe_ueberpruefen = false;

export let ndivsl = 3;
export let art = 1;
export let intArt = 2;
export let THIIO_flag = 0;
export let stadyn = 0;   // Berechnungsart: 0 statisch, 1 dynamisch, 2 statisch + Erdbeben
export function set_stadyn(wert: number) { stadyn = wert; };
// statisch + Erdbeben: zweiter Durchlauf, nachdem der erste die Lasten des Lastfalls E geändert hat
let erdbeben_wiederholung = false
let erdbeben_meldung_vorlauf = ''
let erdbeben_endsystem_text = ''        // Hinweis: Eigenwerte am Endsystem des Bauablaufs
export let System = 0;             // Stabwerk = 0, Fachwerk = 1
export let matprop_flag = 0;       // Materialeigenschaften 0=linear, 1=nichtlinear
export let matprop_zv = 0;
let bauphasen_erzwungen = false     // Bauzustände ohne „Materialeigenschaften nichtlinear“: nichtlinear gerechnet
// Zeitverlauf aus einer Kombination in einem Modell mit Bauphasen (Stufe 6b): Lager mit Bauphase wie in nonlinear()
// als steife Federn; System am Ende der Kette des Ausgangszustands; im Endsystem fehlende Lager (Knoten · 3 + Richtung)
let zv_bau_lager_frei = false
let zv_kette_nl = false              // Ausgangszustand aus nonlinear() (Kette „Ende von …“, Bauphasen, Kriechen)
export let zv_bau_zustand: TBauZustand | null = null
let zv_lager_weg = new Set<number>()
let nl_ausgang_text = ''           // Ergebnis von nonlinear(…, nur_komb): '' = in Ordnung, sonst Grund         // Dynamik: „nichtlinear“ gilt nur für den Zeitverlauf (FNA), System sonst linear

export let el = [] as any

export let maxValue_lf = [] as TMaxValues[]
export let maxValue_komb = [] as TMaxValues[]
export let maxValue_eigv = [] as number[][]
export let maxValue_u0 = [] as TMaxU0[]
export let maxValue_eload = [] as number[]
export let maxValue_eload_komb = [] as number[]
export let maxValue_w0 = [] as number[]                // Stabvorverformung

export let max_S_kombi = [] as number[][] //  (3, nKombi)
export let max_disp_kombi = [] as number[]  //(nKombi)
export let max_press_kombi = [] as number[]  //(nKombi)

export let maxM_all = 0.0
export let maxV_all = 0.0
export let maxN_all = 0.0
export let maxdisp_all = 0.0
export let maxpress_all = 0.0

export let maxBettung = 0.0
export function set_maxBettung(wert: number) { maxBettung = wert; }

export let xmin = -50.0, zmin = -50.0, xmax = 50.0, zmax = 50.0, slmax = 0.0;

export let nstreckenlasten = 0;
export function set_nstreckenlasten(wert: number) { nstreckenlasten = wert; }
export let neinzellasten = 0;
export function set_neinzellasten(wert: number) { neinzellasten = wert; }
export let ntemperaturlasten = 0;
export function set_ntemperaturlasten(wert: number) { ntemperaturlasten = wert; }
export let nvorspannungen = 0;
export function set_nvorspannungen(wert: number) { nvorspannungen = wert; }
export let nspannschloesser = 0;
export function set_nspannschloesser(wert: number) { nspannschloesser = wert; }

export let stm = [] as number[][];
export let U_ = [] as number[];
export let R_ = [] as number[];

export let R_internal = [] as number[];

export let U_total = [] as number[];   // enthält auch Knotenverformungen

export let print_mass = [] as number[][];

export let stabvorverformung_komb = [] as TStabvorverformung_komb[][]

export let eig_solver = 1;
export let equation_solver = 3;  // 0 = cholesky Fortran, 1 = gauss, 3 = cholesky javascript
export let niter_neigv = 500;

export let einheit_kraft = 'kN';
export let faktor_einheit_kraft = 1.0;
export function set_faktor_einheit_kraft(wert: number) { faktor_einheit_kraft = wert; };

// @ts-ignore
//var cmult = Module.cwrap("cmult", null, null);
//console.log("CMULT-------------", cmult)
//let c_d2beam1 = Module.cwrap("c_d2beam1", null, ["number", "number", "number", "number", "number", "number", "number", "number", "number"]);
//let c_d2beam2 = Module.cwrap("c_d2beam2", null, ["number", "number", "number", "number", "number", "number", "number", "number", "number", "number"]);

let c_simvektoriteration: any
let c_gsl_eigenwert: any
let c_cholesky_decomp: any
let c_cholesky_2: any
let c_speed: any
let arpack_iteration: any




//let result = Module.onRuntimeInitialized = () => {
c_simvektoriteration = Module.cwrap("c_simvektoriteration", "number", ["number", "number", "number", "number", "number", "number", "number"]);
c_gsl_eigenwert = Module.cwrap("gsl_eigenwert", "number", ["number", "number", "number"]);
c_cholesky_decomp = Module.cwrap("c_cholesky_decomp", "number", ["number", "number", "number"]);
c_cholesky_2 = Module.cwrap("c_cholesky_2", "number", ["number", "number", "number"]);

arpack_iteration = Module.cwrap("c_arpack_iteration", "number", ["number", "number", "number", "number", "number", "number", "number"]);
//}
//write("c_cholesky_decomp= " + c_cholesky_decomp)

c_speed = Module.cwrap("c_speed");

const bytes_8 = 8;
const bytes_4 = 4;

export const STABWERK = 0;
export const FACHWERK = 1;

//__________________________________________________________________________________________________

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
    //dispzL = false
    //phiL = false
}


export class TElement {
    qname: string = ''
    isActive = true;
    elTyp: number = 0           // Stabtyp (stabtypen.ts): 0 Biegestab, 1–3 Fachwerkstab, 4–7 Schichtenstab
    schicht: TSchichtElement | null = null   // Schichtenstab: Querschnitt und Bewehrung des Teilelements (cad_rechnen)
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

class TSpring {
    nod = -1
    kx = 0.0
    kz = 0.0
    kphi = 0.0

    constructor(node: number, kx: number, kz: number, kphi: number) {

        this.nod = node
        this.kx = kx
        this.kz = kz
        this.kphi = kphi
    }
    getNode() { return this.nod }
    getKx() { return this.kx }
    getKz() { return this.kz }
    getKphi() { return this.kphi }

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

    dispx0 = 0.0
    dispz0 = 0.0
    phi0 = 0.0
    node0 = 0
    dispL0: number[] = Array(6)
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

class TStabvorverformung_komb {
    w0a: number = 0
    w0e: number = 0
    w0m: number = 0
    defined = false
}

class TMaxValues {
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

class TMaxU0 {
    ieq = -1
    u0 = 0.0
}

//---------------------------------------------------------------------------------------------------------------
export function setSystem(system: number) {
    //-----------------------------------------------------------------------------------------------------------

    System = system;

    init_panel()
    cad_boxen_system(system);   // Box Voreinstellung Stabtyp nur bei Stabwerken

    if (system === 0) {
        show_controller_truss(true);
        showColumnsForStabwerk();
    } else {
        show_controller_truss(false);
        hideColumnsForFachwerk();
    }

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let ele = shadow.getElementById('id_dialog_lager') as drDialogLager;
        ele.set_system(system);

        let ele1 = shadow.getElementById('id_dialog_knotenlast') as drDialogKnotenlast;
        ele1.set_system(system);

        let elm = shadow.getElementById('id_dialog_knotenmasse') as drDialogKnotenmasse;
        elm.set_system(system);

        let els = shadow.getElementById('id_dialog_stab_eigenschaften') as drDialogStabEigenschaften;
        els.set_system(system);

        let ele2 = shadow.getElementById('id_dialog_elementlast') as drDialogElementlasten;
        //console.log("drDialogElementlasten", ele2)
        ele2.set_system(system);
    }
}

//---------------------------------------------------------------------------------------------------------------
export function hideColumnsForFachwerk() {
    //---------------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        let el = shadow.getElementById("id_knoten_tabelle");
        el?.setAttribute("hide_column", String(5));
        el = shadow.getElementById("id_element_tabelle");
        for (let i = 5; i <= 13; i++)el?.setAttribute("hide_column", String(i));
        el?.setAttribute("hide_column", String(2));
        el = shadow.getElementById("id_knotenlasten_tabelle");
        el?.setAttribute("hide_column", String(5));

        el = shadow.getElementById("id_stabvorverfomungen_tabelle");
        el?.setAttribute("hide_column", String(4));
        el = shadow.getElementById("id_nnodedisps_tabelle");
        el?.setAttribute("hide_column", String(5));
        el = shadow.getElementById("id_nnodedisps_tabelle_gui");
        el?.setAttribute("hide_column", String(5));

        const checkbox_gelenk = shadow.getElementById("id_gelenke_anzeigen") as SlCheckbox;
        checkbox_gelenk.disabled = true;
        const checkbox_bettung = shadow.getElementById("id_bettung_anzeigen") as SlCheckbox;
        checkbox_bettung.disabled = true;
        const checkbox_starr = shadow.getElementById("id_starre_enden_anzeigen") as SlCheckbox;
        checkbox_starr.disabled = true;
    }
}
//---------------------------------------------------------------------------------------------------------------
export function showColumnsForStabwerk() {
    //---------------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        let el = shadow.getElementById("id_knoten_tabelle");
        el?.setAttribute("show_column", String(5));
        el = shadow.getElementById("id_element_tabelle");
        for (let i = 13; i >= 5; i--)el?.setAttribute("show_column", String(i));
        el?.setAttribute("show_column", String(2));
        el = shadow.getElementById("id_knotenlasten_tabelle");
        el?.setAttribute("show_column", String(5));

        el = shadow.getElementById("id_stabvorverfomungen_tabelle");
        el?.setAttribute("show_column", String(4));
        el = shadow.getElementById("id_nnodedisps_tabelle");
        el?.setAttribute("show_column", String(5));
        el = shadow.getElementById("id_nnodedisps_tabelle_gui");
        el?.setAttribute("show_column", String(5));

        const checkbox_gelenk = shadow.getElementById("id_gelenke_anzeigen") as SlCheckbox;
        checkbox_gelenk.disabled = false;
        const checkbox_bettung = shadow.getElementById("id_bettung_anzeigen") as SlCheckbox;
        checkbox_bettung.disabled = false;
        const checkbox_starr = shadow.getElementById("id_starre_enden_anzeigen") as SlCheckbox;
        checkbox_starr.disabled = false;
    }
}


//---------------------------------------------------------------------------------------------------------------
export function incr_neq() {
    //-----------------------------------------------------------------------------------------------------------
    neq++;
}

//---------------------------------------------------------------------------------------------------------------
// Ergebnis von rechnen(1):
//   'ok'              Berechnung erfolgreich
//   'fehler'          Eingabefehler (bzw. Abbruch), Meldungen stehen nur im Ausgabefenster des Tab Haupt
//   'fehler_gemeldet' Berechnung fehlgeschlagen, der Fehler wurde bereits per Dialog gemeldet
export type RechenStatus = 'ok' | 'fehler' | 'fehler_gemeldet';

//---------------------------------------------------------------------------------------------------------------
export function alte_ergebnisse_loeschen() {
    //-----------------------------------------------------------------------------------------------------------
    // nach "neue Eingabe" und Datei einlesen: Ergebnisse der vorigen Berechnung in allen Tabs entfernen

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;

    const el_output = shadow.getElementById('output') as HTMLTextAreaElement | null;   // Tab Haupt
    if (el_output !== null) {
        el_output.value = '';
    }

    const el_ausdruck = shadow.getElementById('id_newDiv');   // Tab Ausdruck
    if (el_ausdruck !== null) {
        el_ausdruck.remove();
    }

    ergebnisse_grafik_loeschen();   // Tab Ergebnisse
}

//---------------------------------------------------------------------------------------------------------------
export function rechnen(flag = 1): Promise<RechenStatus> {
    //-----------------------------------------------------------------------------------------------------------

    // flag = 0 : Eingabe überprüfen
    console.log("in rechnen");

    let status: Promise<RechenStatus> = Promise.resolve('fehler');
    if (verlauf.laeuft) return status            // nichtlineare Rechnung läuft noch (Verlaufsdialog)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        (shadow.getElementById('output') as HTMLTextAreaElement).value = ''; // Textarea output löschewn

        fatal_error = false;
        dyn_el_aus = [];

        // let el = shadow.getElementById('id_button_nnodes') as any;
        // nnodes = Number(el.nel);

        // el = shadow.getElementById('id_button_nelem') as any;
        // nelem = Number(el.nel);
        // nelem_Balken = nelem;

        // el = shadow.getElementById('id_button_nkoppelfedern') as any;
        // nelem_koppelfedern = Number(el.nel);

        // el = shadow.getElementById('id_button_nnodalloads') as any;
        // nloads = Number(el.nel);

        // el = shadow.getElementById('id_button_nstabvorverformungen') as any;
        // nstabvorverfomungen = Number(el.nel);

        // el = shadow.getElementById('id_button_nnodedisps') as any;
        // nNodeDisps = Number(el.nel);

        // let el = shadow.getElementById('id_button_nlastfaelle') as any;
        // nlastfaelle = Number(el.nel);


        let el = shadow.getElementById('id_button_nkombinationen') as any;
        // Bauablauf (Stufe 6c): Phasen B1 … Bn stehen in der Rechnung vor den Kombinationen (Rechenliste)
        const nkomb_tabelle = Number(el.nel);
        const nbau = bau_modus === 0 ? 0 : Number((shadow.getElementById('id_button_nbauphasen') as any)?.nel ?? 0) || 0;   // Bauzustände „nein“: Bauablauf nicht rechnen
        rechenliste_aufbauen(nbau, nkomb_tabelle);
        nkombinationen = nbau + nkomb_tabelle;
        /*
            el = shadow.getElementById('id_ndivsl') as HTMLInputElement;
            ndivsl = Number(el.value);

            el = shadow.getElementById('id_intart') as HTMLSelectElement;
            intArt = Number(el.value);

            el = shadow.getElementById('id_art') as HTMLSelectElement;
            art = Number(el.value);
        */

        el = shadow.getElementById('id_THIIO') as HTMLSelectElement;
        THIIO_flag = Number(el.value);

        el = shadow.getElementById('id_matprop') as HTMLSelectElement;
        matprop_flag = Number(el.value);

        // el = shadow.getElementById('id_maxu_node_ID') as HTMLInputElement;
        //console.log("id_maxu_node_ID|",el.value,'|')
        // maxU_node = Number(el.value);

        el = shadow.getElementById('id_maxu_dir') as HTMLSelectElement;
        maxU_dir = Number(el.value);

        el = shadow.getElementById('id_maxu_schief') as HTMLInputElement;
        maxU_schief = Number(el.value) / 1000.0;  // in m bzw. rad

        el = shadow.getElementById('id_neigv') as drButtonPM;
        neigv = Number(el.nel);

        el = shadow.getElementById('id_button_nteilungen') as any;
        nelTeilungen = Number(el.nel);

        el = shadow.getElementById('id_einheit_kraft_option') as HTMLOptionElement;
        einheit_kraft = el.value;
        if (einheit_kraft === 'kN') faktor_einheit_kraft = 1.0;
        else faktor_einheit_kraft = 1000.0;
        set_unit_grafik(faktor_einheit_kraft);

        el = shadow.getElementById('id_button_niter') as any;
        n_iterationen = Number(el.nel);

        el = shadow.getElementById('id_eps_disp_tol') as HTMLInputElement;
        epsDisp_tol = Number(el.value)

        el = shadow.getElementById('id_eps_force_tol') as HTMLInputElement;
        epsForce_tol = Number(el.value)

        el = shadow.getElementById('id_eig_solver_option') as any;
        eig_solver = Number(el.value);
        console.log("== id_eig_solver_option =", eig_solver)

        el = shadow.getElementById('id_ausgabe_SG_option') as any;
        // Optionswerte 'true' (Gleichgewichtsschnittgrößen) / 'false' (Nachweisschnittgrößen)
        ausgabe_gleichgewichtSG = el.value !== 'false';

        el = shadow.getElementById('id_P_delta_option') as any;
        if (el.value === 'true') P_delta = true;
        else P_delta = false;
        console.log("== P_delta =", P_delta)

        const sel = shadow.getElementById("id_stadyn") as HTMLSelectElement;
        if (sel.value === '0') stadyn = 0;
        else if (sel.value === '2') stadyn = 2;   // statisch + Erdbeben: Statik wie eingestellt
        else {
            stadyn = 1;
            THIIO_flag = 0;   // Dynamik ist immer Th.I. Ordnung
            matprop_zv = zeitverlauf.aktiv ? matprop_flag : 0   // nichtlineare Federn nur im Zeitverlauf (FNA)
            matprop_flag = 0; // und linear (Federgelenke und Knotenfedern mit der Anfangssteifigkeit)
        }
        if (stadyn !== 1) matprop_zv = 0
        {
            const zk = zeitverlauf
            const ki = zv_ausgang_intern()
            zv_kette_nl = stadyn === 1 && zk.aktiv && (zk.ausgang_art === 'kombination' || zk.ausgang_art === 'bauablauf') && ki >= 1 && ki <= nkombinationen
                && (hat_bauphasen(nkombinationen) || kette(ki - 1, nkombinationen).length > 1
                    || kette(ki - 1, nkombinationen).some((k) => get_komb_r(k).dauer > 0 || get_komb_r(k).bis_unendlich))
            zv_bau_lager_frei = zv_kette_nl && hat_bauphasen(nkombinationen)
        }
        // Bauzustände (Stufe 6a) gehen über die Kette der Kombinationen in nonlinear(): auch bei Th. I. O. und
        // linearen Materialeigenschaften nichtlinear rechnen (lineare Federn bleiben linear)
        bauphasen_erzwungen = false
        if (stadyn !== 1 && matprop_flag === 0 && (hat_bauphasen(nkombinationen) || hat_zeiteffekte(nkombinationen))) { matprop_flag = 1; bauphasen_erzwungen = true }
        console.log("== stadyn =", stadyn)


        el = shadow.getElementById('id_button_nnodalmass') as any;
        nnodalMass = Number(el.nel);

        el = shadow.getElementById('id_button_dyn_neigv') as any;
        dyn_neigv = Number(el.nel);

        el = shadow.getElementById('id_iter_neigv') as any;
        niter_neigv = Number(el.value);


        el = shadow.getElementById('id_minMass') as HTMLInputElement;
        min_mass = Number(el.value) / 1000.;  // von kg zu Tonnen

        el = shadow.getElementById('id_drehmasse_option') as HTMLSelectElement;
        drehmasse = (el?.value === 'true');

        console.log("niter_neigv = ", niter_neigv)

        console.log("== THIIO_flag", THIIO_flag, nelTeilungen, n_iterationen)

        console.log("== intAt, art", intArt, art, ndivsl)
        console.log("== maxU", maxU_node, maxU_dir, maxU_schief, neigv)

        fatal_error = cad_rechnen();

        console.log("n Lastfaelle", nlastfaelle)

        // return;

        // read_nodes();
        // read_elements();
        read_kombinationen();

        init_maxValues_eload();

        // read_nodal_loads();

        // TO DO

        // let status = 0;
        // if ((status = read_element_loads()) < 0) {
        //     if (status === -1) write('\nEingabefehler , ein Element hat keinen Querschnitt')
        // }
        // read_stabvorverformungen();
        // if (stadyn === 1) read_nodal_mass();

        if (flag === 1) {

            nur_eingabe_ueberpruefen = false
            if (!erdbeben_wiederholung) erdbeben_meldung_vorlauf = ''

            let fehler = check_input();
            if (fatal_error || fehler > 0) {
                write('\n' + msg('Eingabefehler bitte erst beheben'))
            } else {
                init_panel();
                status = calculate().then(
                    async (ret): Promise<RechenStatus> => {
                        // statisch + Erdbeben: Lastfall E geändert, die Eingabe neu lesen und noch einmal rechnen
                        if (ret === 2 && !erdbeben_wiederholung) {
                            erdbeben_wiederholung = true
                            try { return await rechnen(1) } finally { erdbeben_wiederholung = false }
                        }
                        return (ret === 0 && berechnung_erfolgreich) ? 'ok' : 'fehler_gemeldet'
                    },
                    (e): RechenStatus => { console.error('Fehler in calculate', e); return 'fehler'; });
                // App-Test und Screenshots: Rechnung läuft (nichtlinear asynchron, siehe nl_verlauf.ts)
                ;(globalThis as any).__d2beam_rechnet = true
                status = status.finally(() => { (globalThis as any).__d2beam_rechnet = false })
                if (stadyn === 0) reset_dyn_eigenformen();
                show_controller_results(true);
                // if (THIIO_flag === 0) show_controller_THIIO(false);
                // else show_controller_THIIO(true);
                if (nelem_Balken_Bettung > 0) show_controller_bettung(true); else show_controller_bettung(false);
            }
        } else { // Eingabe überprüfen

            nur_eingabe_ueberpruefen = true

            calc_neq_and_springs();

            let fehler = check_input();

            if (fatal_error || fehler > 0) return status;

            // für die Grafik

            xmin = 1.e30
            zmin = 1.e30
            xmax = -1.e30
            zmax = -1.e30

            for (let i = 0; i < nnodes; i++) {
                if (node[i].x < xmin) xmin = node[i].x;
                if (node[i].z < zmin) zmin = node[i].z;
                if (node[i].x > xmax) xmax = node[i].x;
                if (node[i].z > zmax) zmax = node[i].z;
            }

            slmax = Math.sqrt((xmax - xmin) ** 2 + (zmax - zmin) ** 2)

            init_grafik(0);
            init_two();

            show_controller_pruefen(true);
            // show_controller_THIIO(false);
            // show_controller_results(false);
            show_controller_bettung(false);

            drawsystem();

            write(msg('Im Tab Ergebnisse wurde das System soweit möglich gezeichnet'));
        }
    }

    return status;
}



//---------------------------------------------------------------------------------------------------------------
function check_input() {
    //---------------------------------------------------------------------------------------------------------------


    let fehler = get_anzahl_fehler_cad();   // bereits von cad_rechnen gemeldete Fehler mitzählen

    // Schichtenstäbe haben ihren Querschnitt in der Liste der Schichtenquerschnitte
    let nur_schicht = nelem_Balken > 0
    for (let ielem = 0; ielem < nelem_Balken; ielem++) if (!element[ielem].schicht) nur_schicht = false
    if (nQuerschnittSets === 0 && !nur_schicht) { write(msg('Es muss mindestens 1 Querschnitt definiert sein') + '\n'); fehler++; }
    if (nelem < 1) { write(msg('Es muss mindestens 1 Element definiert sein')); fehler++; }
    if (nnodes < 2) { write(msg('Es müssen mindestens 2 Knoten definiert sein')); fehler++; }

    if (THIIO_flag === 1) {
        if (nkombinationen < 1) { write(msg('Es muss mindestens 1 Kombination definiert sein')); fehler++; }
    }

    if (fehler > 0) write(' ')
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        if (element[ielem].qname === "") { write(msg('Dem Element') + " " + (+ielem + 1) + ' ' + msg('ist kein Querschnitt zugeordnet')); fehler++; }
        // if (element[ielem].nod[0] < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss größer 0 sein'); fehler++; }
        // if (element[ielem].nod[1] < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss größer 0 sein'); fehler++; }
        // if (element[ielem].nod[0] > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss <= Anzahl Knoten sein'); fehler++; }
        // if (element[ielem].nod[1] > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss <= Anzahl Knoten sein'); fehler++; }
        // if (element[ielem].nod[0] === element[ielem].nod[1]) { write('Element ' + (+ielem + 1) + ': Knoteninzidenzen für (nod a) und (nod e) muessen unterschiedlich sein'); fehler++; }

        for (let i = 0; i < 6; i++) {
            if (!(element[ielem].gelenk[i] === 0 || element[ielem].gelenk[i] === 1)) {
                write(msg(str`Element ${+ielem + 1}: für Gelenke nur 1 zulässig, kein Gelenk: 0 oder leere Zelle`)); fehler++;
            }
        }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < nloads; i++) {
        if (load[i].node < 0) { write(msg(str`Knotenlast ${+i + 1}: Knotennummer muss größer 0 sein`)); fehler++; }
        if (load[i].node > (nnodes - 1)) { write(msg(str`Knotenlast ${+i + 1}: Knotennummer muss <= Anzahl Knoten sein`)); fehler++; }
        if (load[i].lf < 1) { write(msg(str`Knotenlast ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (load[i].lf > nlastfaelle) { write(msg(str`Knotenlast ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < nstreckenlasten; i++) {
        if (eload[i].art < 0 || eload[i].art > 4) { write(msg(str`Streckenlast ${+i + 1}: Lastart muss zwischen 0 und 4 sein`)); fehler++; }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < neloads; i++) {
        if (eload[i].element < 0) { write(msg(str`Elementlast ${+i + 1}: Elementnummer muss größer 0 sein`)); fehler++; }
        if (eload[i].element > (nelem - 1)) { write(msg(str`Elementlast ${+i + 1}: Elementnummer muss <= Anzahl Elemente sein`)); fehler++; }
        if (eload[i].lf < 1) { write(msg(str`Elementlast ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (eload[i].lf > nlastfaelle) { write(msg(str`Elementlast ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }

    if (fehler > 0) write(' ')

    for (let i = 0; i < nkombinationen; i++) {
        let anzahl = 0
        for (let j = 0; j < nlastfaelle; j++) {
            if (kombiTabelle[i][j] != 0.0) anzahl++;
        }
        // Bauphase ohne Lasten (nur Systemänderung, z. B. Sprieße ausbauen) ist erlaubt, ebenso eine Kombination mit
        // Ausgangszustand (z. B. Bauablauf mit Faktor, Kriechen nach dem Bauablauf)
        if (anzahl === 0 && !get_komb_r(i).bauphase && !(get_komb_r(i).ausgangszustand > 0)) { write(msg(str`An ${komb_titel(i)} ist kein Lastfall beteiligt`)); fehler++; }
    }

    if (maxU_node < 0) { write(msg('Tab Vorverformungen, Schiefstellung: Knotennummer muss >= 0 sein')) }
    if (maxU_node > nnodes) { write(msg('Tab Vorverformungen, Schiefstellung: Knotennummer muss <= Anzahl Knoten sein')) }

    for (let i = 0; i < nstabvorverfomungen; i++) {
        if (stabvorverformung[i].lf < 1) { write(msg(str`Stabvorverformung ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (stabvorverformung[i].lf > nlastfaelle) { write(msg(str`Stabvorverformung ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }

        if (stabvorverformung[i].element < 0) { write(msg(str`Stabvorverformung ${+i + 1}: Elementnummer muss größer 0 sein`)); fehler++; }
        if (stabvorverformung[i].element > (nelem - 1)) { write(msg(str`Stabvorverformung ${+i + 1}: Elementnummer muss <= Anzahl Elemente sein`)); fehler++; }
    }

    for (let i = 0; i < nNodeDisps; i++) {
        if (nodeDisp0[i].node < 0) { write(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Knotennummer muss größer 0 sein`)); fehler++; }
        if (nodeDisp0[i].node > (nnodes - 1)) { write(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Knotennummer muss <= Anzahl Knoten sein`)); fehler++; }
        if (nodeDisp0[i].lf < 1) { write(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (nodeDisp0[i].lf > nlastfaelle) { write(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }

    write('_________________________________________________________')
    write(msg('Anzahl Fehler in Eingabe:') + ' ' + fehler);

    return fehler;

}

// //---------------------------------------------------------------------------------------------------------------
// function read_nodes() {
//     //-----------------------------------------------------------------------------------------------------------

//     let i: number;

//     let el = document.getElementById('id_knoten_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
//     //console.log('nZeilen', table.rows.length);
//     //console.log('nSpalten', table.rows[0].cells.length);

//     node.length = 0
//     for (i = 0; i < nnodes; i++) {
//         node.push(new TNode())
//     }

//     let nRowTab = table.rows.length;
//     let nColTab = table.rows[0].cells.length;
//     let wert: any;
//     let shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         let iz = izeile - 1
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) node[iz].x = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 2) node[iz].z = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) node[iz].L[0] = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 4) node[iz].L[1] = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 5) node[iz].L[2] = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 6) node[iz].phi = Number(testNumber(wert, izeile, ispalte, shad));

//             if (System === FACHWERK) node[iz].L[2] = 1;   // Drehfreiheitsgrad festhalten

//             node[iz].L_org[0] = node[iz].L[0]
//             node[iz].L_org[1] = node[iz].L[1]
//             node[iz].L_org[2] = node[iz].L[2]
//         }
//     }



//     nnodesTotal = nnodes;

//     // definierte Knotenverformungen

//     for (i = 0; i < nNodeDisps; i++) {
//         nodeDisp0.push(new TNodeDisp)
//     }

//     el = document.getElementById('id_nnodedisps_tabelle_gui');
//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;

//     shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         let iz = izeile - 1
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             console.log('NODE Knotenverformungen i:1', nnodes, izeile, ispalte, wert, wert.length);
//             if (ispalte === 1) nodeDisp0[iz].node = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) nodeDisp0[iz].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) {
//                 if (wert.length === 0) nodeDisp0[iz].dispL[0] = false; else nodeDisp0[iz].dispL[0] = true;     // true=definierte Knotenverformung
//                 nodeDisp0[iz].dispx0 = Number(testNumber(wert, izeile, ispalte, shad));
//             }
//             else if (ispalte === 4) {
//                 if (wert.length === 0) nodeDisp0[iz].dispL[1] = false; else nodeDisp0[iz].dispL[1] = true;
//                 nodeDisp0[iz].dispz0 = Number(testNumber(wert, izeile, ispalte, shad));
//             }
//             else if (ispalte === 5) {
//                 if (wert.length === 0) nodeDisp0[iz].dispL[2] = false; else nodeDisp0[iz].dispL[2] = true;
//                 nodeDisp0[iz].phi0 = Number(testNumber(wert, izeile, ispalte, shad));
//             }

//         }
//     }

// }


// //---------------------------------------------------------------------------------------------------------------
// function read_nodal_loads() {
//     //-----------------------------------------------------------------------------------------------------------

//     let i: number;

//     const el = document.getElementById('id_knotenlasten_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     const table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
//     //console.log('nZeilen', table.rows.length);
//     //console.log('nSpalten', table.rows[0].cells.length);

//     load.length = 0
//     for (i = 0; i < nloads; i++) {
//         load.push(new TLoads())
//     }

//     let nRowTab = table.rows.length;
//     let nColTab = table.rows[0].cells.length;
//     let wert: any;
//     const shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) load[izeile - 1].node = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) load[izeile - 1].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) load[izeile - 1].Px = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 4) load[izeile - 1].Pz = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 5) load[izeile - 1].p[2] = Number(testNumber(wert, izeile, ispalte, shad));
//         }
//         if (load[izeile - 1].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Knotenlast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//             //nlastfaelle = load[izeile - 1].lf
//         }

//         console.log("R", izeile, load[izeile - 1])
//     }
// }


// //---------------------------------------------------------------------------------------------------------------
// function read_nodal_mass() {
//     //-----------------------------------------------------------------------------------------------------------

//     let i: number;

//     const el = document.getElementById('id_knotenmassen_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     const table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
//     //console.log('nZeilen', table.rows.length);
//     //console.log('nSpalten', table.rows[0].cells.length);

//     nodalmass.length = 0
//     for (i = 0; i < nnodalMass; i++) {
//         nodalmass.push(new TMass())
//     }

//     let nRowTab = table.rows.length;
//     let nColTab = table.rows[0].cells.length;
//     let wert: any;
//     const shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) nodalmass[izeile - 1].node = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) nodalmass[izeile - 1].mass = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) nodalmass[izeile - 1].theta = Number(testNumber(wert, izeile, ispalte, shad));
//         }

//         //console.log("nodalmass", izeile, nodalmass[izeile - 1])
//     }
// }

//---------------------------------------------------------------------------------------------------------------
function find_maxValues_eloads(ieload: number) {
    //-----------------------------------------------------------------------------------------------------------

    maxValue_eload.fill(0.0)

    for (let i = 0; i < ieload; i++) {
        let lf = eload[i].lf - 1
        let art = eload[i].art
        //console.log("art=", art, lf)
        if (art >= 0 && art <= 4) {
            if (Math.abs(eload[i].pL) > maxValue_eload[lf]) maxValue_eload[lf] = Math.abs(eload[i].pL)
            if (Math.abs(eload[i].pR) > maxValue_eload[lf]) maxValue_eload[lf] = Math.abs(eload[i].pR)
        }
    }


    // jetzt die max. Streckenlasten bei Kombinationen bestimmen

    if (nkombinationen > 0) maxValue_eload_komb = new Array(nkombinationen).fill(0.0)

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {
        for (let ilastf = 0; ilastf < nlastfaelle; ilastf++) {
            if (kombiTabelle[iKomb][ilastf] !== 0.0) {
                let fact = kombiTabelle[iKomb][ilastf];
                for (let i = 0; i < neloads; i++) {
                    let lf = eload[i].lf - 1
                    if (lf === ilastf) {

                        let art = eload[i].art
                        //console.log("art=", art, lf)
                        if (art >= 0 && art <= 4) {
                            if (Math.abs(eload[i].pL * fact) > maxValue_eload_komb[iKomb]) maxValue_eload_komb[iKomb] = Math.abs(eload[i].pL * fact)
                            if (Math.abs(eload[i].pR * fact) > maxValue_eload_komb[iKomb]) maxValue_eload_komb[iKomb] = Math.abs(eload[i].pR * fact)
                        }
                    }
                }
            }
        }
        console.log("@@@@   @@@ maxValue_eload_komb: ", iKomb, maxValue_eload_komb[iKomb])
    }
}

//---------------------------------------------------------------------------------------------------------------
export function init_maxValues_eload() {
    //-----------------------------------------------------------------------------------------------------------

    maxValue_eload = new Array(nlastfaelle).fill(0.0)

    // jetzt die max. Streckenlasten bei Kombinationen bestimmen

    if (nkombinationen > 0) maxValue_eload_komb = new Array(nkombinationen).fill(0.0)

    find_maxValues_eloads(neloads);
}

// //---------------------------------------------------------------------------------------------------------------
// function read_element_loads() {
//     //-----------------------------------------------------------------------------------------------------------

//     let i: number;


//     let el = document.getElementById('id_button_nstreckenlasten') as any;
//     nstreckenlasten = Number(el.nel);

//     el = document.getElementById('id_button_neinzellasten') as any;
//     neinzellasten = Number(el.nel);

//     el = document.getElementById('id_button_ntemperaturlasten') as any;
//     ntemperaturlasten = Number(el.nel);

//     el = document.getElementById('id_button_nvorspannungen') as any;
//     nvorspannungen = Number(el.nel);

//     el = document.getElementById('id_button_nspannschloesser') as any;
//     nspannschloesser = Number(el.nel);

//     ntotalEloads = neloads = nstreckenlasten + neinzellasten + ntemperaturlasten + nvorspannungen + nspannschloesser + nelem_Balken

//     console.log("NELOADS", neloads, nstreckenlasten, neinzellasten, ntemperaturlasten, nvorspannungen, nspannschloesser)

//     eload.length = 0
//     for (i = 0; i < neloads; i++) {
//         eload.push(new TElLoads())
//     }
//     let ieload = 0

//     // Eigengewicht

//     let wichte = 0.0, area = 0.0
//     for (let ielem = 0; ielem < nelem_Balken; ielem++) {
//         let index = getMaterialIndex(ielem);
//         if (index === -1) return index;
//         if (querschnittset[index].className === 'QuerschnittRechteck') {   //  linear elastisch
//             wichte = querschnittset[index].wichte
//             area = querschnittset[index].area
//         }
//         eload[ieload].element = ielem
//         eload[ieload].lf = 1
//         eload[ieload].art = 1
//         eload[ieload].pL = wichte * area / 10000.0   // richtige Werte werden in initialisiereElementdaten() gesetzt
//         eload[ieload].pR = wichte * area / 10000.0
//         ieload++;
//     }

//     // Streckenlasten

//     el = document.getElementById('id_streckenlasten_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
//     //console.log('nZeilen', table.rows.length);
//     //console.log('nSpalten', table.rows[0].cells.length);

//     let nRowTab = table.rows.length;
//     let nColTab = table.rows[0].cells.length;
//     let wert: any;
//     let shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) eload[ieload].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) eload[ieload].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) eload[ieload].art = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 4) eload[ieload].pL = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 5) eload[ieload].pR = Number(testNumber(wert, izeile, ispalte, shad));
//         }
//         if (eload[ieload].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Elementstreckenlast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//         }

//         console.log("eload", izeile, eload[ieload])
//         ieload++;
//     }

//     maxValue_eload = new Array(nlastfaelle).fill(0.0)

//     // jetzt die max. Streckenlasten bei Kombinationen bestimmen

//     if (nkombinationen > 0) maxValue_eload_komb = new Array(nkombinationen).fill(0.0)

//     find_maxValues_eloads(ieload);

//     // Einzellasten

//     el = document.getElementById('id_einzellasten_tabelle');

//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;
//     shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) {
//                 eload[ieload].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//                 let ele = eload[ieload].element
//                 if (ele < 0 || ele >= nelem_Balken) {
//                     fatal_error = true;
//                     write('Elementeinzellast in Zeile ' + izeile + ': unzulässsige Elementnummer');
//                 }
//             }
//             else if (ispalte === 2) eload[ieload].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) {
//                 eload[ieload].x = Number(testNumber(wert, izeile, ispalte, shad));
//                 if (!fatal_error) {
//                     let ele = eload[ieload].element
//                     if (eload[ieload].x - 0.0001 > element[ele].sl) {
//                         fatal_error = true;
//                         write('Elementeinzellast in Zeile ' + izeile + ': Lastangriff x größer Stablänge');
//                     } else {
//                         if (eload[ieload].x > element[ele].sl) eload[ieload].x = element[ele].sl  // Rundungsärger eliminieren
//                     }
//                 }
//             }
//             else if (ispalte === 4) eload[ieload].P = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 5) eload[ieload].M = Number(testNumber(wert, izeile, ispalte, shad));
//             eload[ieload].art = 6;
//         }
//         // if (eload[ieload].lf > nlastfaelle) nlastfaelle = eload[ieload].lf
//         if (eload[ieload].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Elementeinzellast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//         }

//         console.log("eload", izeile, eload[ieload])
//         ieload++;

//     }

//     // Temperatur

//     el = document.getElementById('id_temperaturlasten_tabelle');

//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;
//     shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) eload[ieload].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) eload[ieload].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) eload[ieload].Tu = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 4) eload[ieload].To = Number(testNumber(wert, izeile, ispalte, shad));
//             eload[ieload].art = 5;
//         }
//         // if (eload[ieload].lf > nlastfaelle) nlastfaelle = eload[ieload].lf
//         if (eload[ieload].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Elementtemperaturlast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//         }

//         console.log("eload", izeile, eload[ieload])
//         ieload++;

//     }

//     // Vorspannung

//     el = document.getElementById('id_vorspannungen_tabelle');

//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;
//     shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) eload[ieload].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) eload[ieload].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) eload[ieload].sigmaV = Number(testNumber(wert, izeile, ispalte, shad)) * 1000.0; //von MN/m² in kN/m²
//             eload[ieload].art = 9;
//         }
//         // if (eload[ieload].lf > nlastfaelle) nlastfaelle = eload[ieload].lf
//         if (eload[ieload].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Elementtemperaturlast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//         }

//         console.log("eload", izeile, eload[ieload])
//         ieload++;

//     }

//     // Spannschloss

//     el = document.getElementById('id_spannschloesser_tabelle');

//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;
//     shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
//             if (ispalte === 1) eload[ieload].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) eload[ieload].lf = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) eload[ieload].delta_s = Number(testNumber(wert, izeile, ispalte, shad)) / 1000.;  // von mm in m
//             eload[ieload].art = 10;
//         }
//         // if (eload[ieload].lf > nlastfaelle) nlastfaelle = eload[ieload].lf
//         if (eload[ieload].lf > nlastfaelle) {
//             fatal_error = true;
//             write('Elementspannschlosslast in Zeile ' + izeile + ': Nummer des Lastfalls muss <= Anzahl Lastfälle sein');
//         }

//         console.log("eload", izeile, eload[ieload])
//         ieload++;

//     }

//     //for (i = 0; i < nlastfaelle; i++) console.log('maxValue_eload', i, maxValue_eload[i])
//     console.log('maxValue_eload', maxValue_eload)

//     return 0;

// }


//---------------------------------------------------------------------------------------------------------------
function read_stabvorverformungen() {
    //-----------------------------------------------------------------------------------------------------------

    let i: number;

    const el = document.getElementById('id_stabvorverfomungen_tabelle');
    //console.log('EL: >>', el);
    //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

    const table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
    //console.log('nZeilen', table.rows.length);
    //console.log('nSpalten', table.rows[0].cells.length);

    stabvorverformung.length = 0
    for (i = 0; i < nstabvorverfomungen; i++) {
        stabvorverformung.push(new TStabvorverformung())
    }

    let nRowTab = table.rows.length;
    let nColTab = table.rows[0].cells.length;
    let wert: any;
    const shad = el?.shadowRoot?.getElementById('mytable')

    //maxValue_w0 = 0.0

    for (let izeile = 1; izeile < nRowTab; izeile++) {
        for (let ispalte = 1; ispalte < nColTab; ispalte++) {
            let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
            wert = child.value;
            //console.log('NODE i:1', nnodes, izeile, ispalte, wert);
            if (ispalte === 1) stabvorverformung[izeile - 1].element = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
            else if (ispalte === 2) stabvorverformung[izeile - 1].lf = Number(testNumber(wert, izeile, ispalte, shad));
            else if (ispalte === 3) stabvorverformung[izeile - 1].p[0] = Number(testNumber(wert, izeile, ispalte, shad)) / 1000.0;   // von mm in m
            else if (ispalte === 4) stabvorverformung[izeile - 1].p[1] = Number(testNumber(wert, izeile, ispalte, shad)) / 1000.0;
            else if (ispalte === 5) stabvorverformung[izeile - 1].p[2] = Number(testNumber(wert, izeile, ispalte, shad)) / 1000.0;
        }

        //maxValue_w0 = Math.max(maxValue_w0, Math.abs(stabvorverformung[izeile - 1].p[0]), Math.abs(stabvorverformung[izeile - 1].p[1]), Math.abs(stabvorverformung[izeile - 1].p[2]))
        console.log("stabvorverfomung", izeile, stabvorverformung[izeile - 1])
    }

    //console.log('nstabvorverfomungen, maxValue_w0', nstabvorverfomungen, maxValue_w0)
}

// //---------------------------------------------------------------------------------------------------------------
// function read_elements() {
//     //-----------------------------------------------------------------------------------------------------------

//     let i: number, ielem: number, nod1: number, nod2: number, dx: number, dz: number;

//     let el = document.getElementById('id_element_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
//     //console.log('nZeilen', table.rows.length);
//     //console.log('nSpalten', table.rows[0].cells.length);

//     nelem_Balken_Bettung = 0

//     element.length = 0
//     for (i = 0; i < nelem; i++) {
//         element.push(new TElement())
//     }
//     nelemTotal = nelem

//     let nRowTab = table.rows.length;
//     let nColTab = table.rows[0].cells.length;
//     let wert: any;
//     let shad = el?.shadowRoot?.getElementById('mytable')

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         element[izeile - 1].nGelenke = 0
//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {
//             if (ispalte === 1) {
//                 //console.log('iSpalte === 1',izeile, ispalte, table.rows[izeile].cells[ispalte].firstElementChild.value);
//                 wert = (table.rows[izeile].cells[ispalte].firstElementChild as HTMLSelectElement).value;
//             } else {
//                 let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//                 wert = child.value;
//                 //console.log('NODE i:1', nnodes, izeile, ispalte, wert, table.rows[izeile].cells[ispalte].textContent);
//             }
//             if (ispalte === 1) element[izeile - 1].qname = wert;
//             else if (ispalte === 2) element[izeile - 1].elTyp = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 3) element[izeile - 1].nod[0] = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 4) element[izeile - 1].nod[1] = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte > 4 && ispalte <= 10) {
//                 element[izeile - 1].gelenk[ispalte - 5] = Number(testNumber(wert, izeile, ispalte, shad));
//                 if (element[izeile - 1].gelenk[ispalte - 5] > 0) element[izeile - 1].nGelenke++;
//             }
//             else if (ispalte === 11) element[izeile - 1].aL = Number(testNumber(wert, izeile, ispalte, shad));
//             else if (ispalte === 12) element[izeile - 1].aR = Number(testNumber(wert, izeile, ispalte, shad));

//             else if (ispalte === 13) {
//                 element[izeile - 1].k_0 = Number(testNumber(wert, izeile, ispalte, shad));   // in kN/m²
//                 if (element[izeile - 1].k_0 !== 0.0) {
//                     nelem_Balken_Bettung++;
//                     if (Math.abs(element[izeile - 1].k_0) > maxBettung) maxBettung = Math.abs(element[izeile - 1].k_0)
//                 }
//             }
//         }
//         console.log("element", izeile, element[izeile - 1].qname, element[izeile - 1].nod[0], element[izeile - 1].nod[1])

//         ielem = izeile - 1

//         nod1 = element[ielem].nod[0];
//         nod2 = element[ielem].nod[1];

//         if (nod1 === -2 && nod2 === -2) element[ielem].isActive = false;
//         if (element[ielem].elTyp === -1) element[ielem].isActive = false;

//         console.log("isActive", (+ielem + 1), element[ielem].isActive, nod1, nod2)

//         if (element[ielem].isActive) {

//             let fehler = 0;
//             if (nod1 < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss größer 0 sein'); fehler++; }
//             if (nod2 < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss größer 0 sein'); fehler++; }
//             if (nod1 > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss <= Anzahl Knoten sein'); fehler++; }
//             if (nod2 > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss <= Anzahl Knoten sein'); fehler++; }
//             if (nod1 === nod2) { write('Element ' + (+ielem + 1) + ': Knoteninzidenzen für (nod a) und (nod e) muessen unterschiedlich sein'); fehler++; }

//             if (fehler > 0) {
//                 fatal_error = true;
//                 write('Fataler Eingabefehler für Element ' + (+ielem + 1) + ', bitte als Erstes beheben\n')
//                 continue;
//             }


//             node[nod1].is_used = true
//             node[nod2].is_used = true

//             element[ielem].x1 = node[nod1].x;
//             element[ielem].x2 = node[nod2].x;
//             element[ielem].z1 = node[nod1].z;
//             element[ielem].z2 = node[nod2].z;


//             const dx = element[ielem].x2 - element[ielem].x1;
//             const dz = element[ielem].z2 - element[ielem].z1;
//             element[ielem].sl = Math.sqrt(dx * dx + dz * dz);      // Stablänge

//             if (element[ielem].sl < 1e-12) {
//                 write(msg('Länge von Element') + " " + String(ielem + 1) + " " + msg('ist null'))
//                 element[ielem].cosinus = 1.0
//                 element[ielem].sinus = 0.0
//                 element[ielem].alpha = 0.0
//             } else {
//                 element[ielem].cosinus = dx / element[ielem].sl
//                 element[ielem].sinus = dz / element[ielem].sl
//                 element[ielem].alpha = Math.atan2(dz, dx)
//             }

//             if (element[ielem].elTyp === 3) {

//                 let x = (element[ielem].x2 + element[ielem].x1) / 2.0
//                 let z = (element[ielem].z2 + element[ielem].z1) / 2.0
//                 node.push(new TNode())
//                 node[nnodesTotal].x = x
//                 node[nnodesTotal].z = z
//                 element[ielem].nod[2] = nnodesTotal
//                 nnodesTotal++;
//             }
//             else if (element[ielem].elTyp === 4) {

//                 let dx = (element[ielem].x2 - element[ielem].x1) / 3.0
//                 let dz = (element[ielem].z2 - element[ielem].z1) / 3.0
//                 let x = element[ielem].x1 + dx
//                 let z = element[ielem].z1 + dz
//                 node.push(new TNode())
//                 node[nnodesTotal].x = x
//                 node[nnodesTotal].z = z
//                 element[ielem].nod[2] = nnodesTotal
//                 nnodesTotal++;

//                 x = x + dx
//                 z = z + dz
//                 node.push(new TNode())
//                 node[nnodesTotal].x = x
//                 node[nnodesTotal].z = z
//                 element[ielem].nod[3] = nnodesTotal
//                 nnodesTotal++;
//             }
//         }
//     }

//     // **********************************
//     // Koppelfedern
//     // **********************************

//     el = document.getElementById('id_koppelfedern_tabelle');
//     //console.log('EL: >>', el);
//     //console.log('QUERY', el?.shadowRoot?.getElementById('mytable'));

//     table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

//     for (i = 0; i < nelem_koppelfedern; i++) {
//         element.push(new TElement())
//     }
//     nelemTotal += nelem_koppelfedern

//     nRowTab = table.rows.length;
//     nColTab = table.rows[0].cells.length;
//     shad = el?.shadowRoot?.getElementById('mytable')

//     ielem = nelem_Balken

//     for (let izeile = 1; izeile < nRowTab; izeile++) {
//         element[ielem].qname = element[ielem].qname = 'koppelfeder';

//         for (let ispalte = 1; ispalte < nColTab; ispalte++) {

//             let child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
//             wert = child.value;
//             //console.log('NODE i:1', nnodes, izeile, ispalte, wert, table.rows[izeile].cells[ispalte].textContent);

//             if (ispalte === 1) element[ielem].nod[0] = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte === 2) element[ielem].nod[1] = Number(testNumber(wert, izeile, ispalte, shad)) - 1;
//             else if (ispalte > 2) {
//                 element[ielem].mat_koppelfeder[ispalte - 3] = Number(testNumber(wert, izeile, ispalte, shad));
//                 console.log("MAT KOPPELFEDER", wert, element[ielem].mat_koppelfeder[ispalte - 3])
//             }
//         }
//         console.log("element", izeile, element[ielem].qname, element[ielem].nod[0], element[ielem].nod[1])


//         nod1 = element[ielem].nod[0];
//         nod2 = element[ielem].nod[1];

//         if (nod1 === -2 && nod2 === -2) element[ielem].isActive = false;

//         console.log("isActive", (+ielem + 1), element[ielem].isActive, nod1, nod2)

//         if (element[ielem].isActive) {

//             let fehler = 0;
//             if (nod1 < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss größer 0 sein'); fehler++; }
//             if (nod2 < 0) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss größer 0 sein'); fehler++; }
//             if (nod1 > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod a) muss <= Anzahl Knoten sein'); fehler++; }
//             if (nod2 > (nnodes - 1)) { write('Element ' + (+ielem + 1) + ': Knoteninzidenz (nod e) muss <= Anzahl Knoten sein'); fehler++; }
//             if (nod1 === nod2) { write('Element ' + (+ielem + 1) + ': Knoteninzidenzen für (nod a) und (nod e) muessen unterschiedlich sein'); fehler++; }

//             if (fehler > 0) {
//                 fatal_error = true;
//                 write('Fataler Eingabefehler für Element ' + (+ielem + 1) + ', bitte als Erstes beheben\n')
//                 continue;
//             }

//             node[nod1].is_used = true
//             node[nod2].is_used = true

//             element[ielem].x1 = node[nod1].x;
//             element[ielem].x2 = node[nod2].x;
//             element[ielem].z1 = node[nod1].z;
//             element[ielem].z2 = node[nod2].z;

//             element[ielem].sl = 1.0   // Stablänge

//             element[ielem].cosinus = 1.0
//             element[ielem].sinus = 0.0
//             element[ielem].alpha = 0.0

//         }

//         ielem++;
//     }


// }


//---------------------------------------------------------------------------------------------------------------
function read_kombinationen() {
    //-----------------------------------------------------------------------------------------------------------

    let i: number;

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        kombiTabelle = Array.from(Array(nkombinationen), () => new Array(nlastfaelle).fill(0.0));
        kombiTabelle_txt = Array(nkombinationen).fill('');

        // Bauablauf (Stufe 6c) in die Zeilen 0 … nbau_r - 1, die Kombinationen dahinter
        for (const [id, versatz, anzahl] of [['id_bauablauf_tabelle', 0, nbau_r], ['id_kombinationen_tabelle', nbau_r, nkombinationen - nbau_r]] as [string, number, number][]) {
            const el = shadow.getElementById(id);
            const table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
            if (!table || anzahl <= 0) continue;
            const nRowTab = Math.min(table.rows.length, anzahl + 1);
            const nColTab = Math.min(table.rows[0].cells.length, nlastfaelle + 2);
            const shad = el?.shadowRoot?.getElementById('mytable')
            for (let izeile = 1; izeile < nRowTab; izeile++) {
                for (let ispalte = 1; ispalte < nColTab; ispalte++) {
                    const child = table.rows[izeile].cells[ispalte].firstElementChild as HTMLInputElement;
                    const wert = child.value;
                    if (ispalte === 1) kombiTabelle_txt[versatz + izeile - 1] = wert;
                    else kombiTabelle[versatz + izeile - 1][ispalte - 2] = Number(testNumber(wert, izeile, ispalte, shad));
                }
            }
        }
        kombiTabelle_eingabe = kombiTabelle.map((z) => [...z])

        lastfall_bezeichnung = new Array(nlastfaelle);

        {
            const el = shadow.getElementById('id_lastfaelle_tabelle') as any;
            for (let i = 0; i < nlastfaelle; i++) lastfall_bezeichnung[i] = el?.get_wert(i + 1, 1) ?? '';
            lastfall_daten_lesen(shadow, nlastfaelle);   // Kategorie, ψ, Masse, φ (Stufe 7)
        }
    }
}


//---------------------------------------------------------------------------------------------------------------
export function init_tabellen() {
    //-----------------------------------------------------------------------------------------------------------



    // Querschnitt hinzufügen
    {

        incr_querschnittSets();
        set_querschnitts_zaehler(0);

        const qname = 'R 40x30'
        const id = 'mat-' + querschnitts_zaehler;
        const emodul = 30000.
        const Iy = 160000.
        const area = 1200.
        const height = 40.
        const width = 30.
        const defquerschnitt = 1
        const wichte = 0.0
        const schubfaktor = 0.0
        const querdehnzahl = 0.2
        const zso = 20.0;
        const alphaT = 1.e-5

        set_querschnittRechteck(
            qname,
            id,
            emodul,
            Iy,
            area,
            height,
            width,
            defquerschnitt,
            wichte,
            schubfaktor,
            querdehnzahl,
            zso,
            alphaT,
            0, 0, 0, 0, 0,
            1.0
        );

        add_new_cross_section(qname, id);

    }

    // let el = shadow.getElementById('id_element_tabelle');

    // let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // (table.rows[1].cells[2].firstElementChild as HTMLInputElement).value = '0';
    // (table.rows[1].cells[3].firstElementChild as HTMLInputElement).value = '1';
    // (table.rows[1].cells[4].firstElementChild as HTMLInputElement).value = '2';

    // (table.rows[2].cells[2].firstElementChild as HTMLInputElement).value = '0';
    // (table.rows[2].cells[3].firstElementChild as HTMLInputElement).value = '2';
    // (table.rows[2].cells[4].firstElementChild as HTMLInputElement).value = '3';


    // let el = shadow.getElementById('id_knoten_tabelle');

    // let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // (table.rows[1].cells[3].firstElementChild as HTMLInputElement).value = '1';
    // (table.rows[1].cells[4].firstElementChild as HTMLInputElement).value = '1';
    // //(table.rows[1].cells[5].firstElementChild as HTMLInputElement).value = '1';

    // (table.rows[2].cells[2].firstElementChild as HTMLInputElement).value = '-5';

    // (table.rows[3].cells[1].firstElementChild as HTMLInputElement).value = '5';
    // (table.rows[3].cells[2].firstElementChild as HTMLInputElement).value = '-5';
    // (table.rows[3].cells[4].firstElementChild as HTMLInputElement).value = '1';


    // el = shadow.getElementById('id_knotenlasten_tabelle');

    // table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // (table.rows[1].cells[1].firstElementChild as HTMLInputElement).value = '2';
    // (table.rows[1].cells[2].firstElementChild as HTMLInputElement).value = '1';
    // (table.rows[1].cells[3].firstElementChild as HTMLInputElement).value = '50';
    // (table.rows[1].cells[4].firstElementChild as HTMLInputElement).value = '600';


    // el = shadow.getElementById('id_streckenlasten_tabelle');

    // table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // (table.rows[1].cells[1].firstElementChild as HTMLInputElement).value = '2';
    // (table.rows[1].cells[2].firstElementChild as HTMLInputElement).value = '2';
    // (table.rows[1].cells[4].firstElementChild as HTMLInputElement).value = '5';
    // (table.rows[1].cells[5].firstElementChild as HTMLInputElement).value = '5';

    // el = shadow.getElementById('id_kombinationen_tabelle');

    // let table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // for (let i = 1; i <= Number(nlastfaelle_init); i++) {
    //     (table.rows[i].cells[i + 1].firstElementChild as HTMLInputElement).value = '1';

    // }

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let elh = shadow.getElementById("id_koppelfedern_tabelle");   // Drehwinkel bei Koppelfedern nicht anzeigen
        elh?.setAttribute("hide_column", String(9));
    }
    set_default_querschnitt('R 40x30')

    // el = shadow.getElementById('id_querschnitt_default');
    // const opt1 = shadow.createElement("option");
    // opt1.text = default_querschnitt;
    // el.add(opt1);

}

//---------------------------------------------------------------------------------------------------------------

function calc_neq_and_springs() {

    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number

    el.length = 0
    feder.length = 0

    // Berechnung der Gleichungsnummern bestimmen der Federn

    nelem_Federn = 0

    // Knoten, an denen nur Fachwerkstäbe hängen (Stabwerk): die Verdrehung hat keine Steifigkeit und wird
    // festgehalten, auch wenn das Lager dort drehbar ist (sonst ist das Gleichungssystem singulär)
    const nur_fw = new Array(nnodesTotal).fill(false)
    if (System === STABWERK) {
        const biege = new Array(nnodesTotal).fill(false)
        for (let ie = 0; ie < nelem; ie++) {
            if (!element[ie].isActive) continue
            const fw = element[ie].elTyp > 0 && element[ie].elTyp < 4
            for (let k = 0; k < 2; k++) {
                const n = element[ie].nod[k]
                if (n >= 0 && n < nnodesTotal) { if (fw) nur_fw[n] = true; else biege[n] = true }
            }
        }
        for (i = 0; i < nnodesTotal; i++) if (biege[i]) nur_fw[i] = false
    }

    for (i = 0; i < nnodesTotal; i++) {
        if (nur_fw[i]) node[i].L[2] = 1

        // let kx = 0.0, kz = 0.0, kphi = 0.0
        // if (node[i].L[0] > 1.0) kx = node[i].L[0];
        // if (node[i].L[1] > 1.0) kz = node[i].L[1];
        // if (node[i].L[2] > 1.0) kphi = node[i].L[2];

        // node[i].kx = kx
        // node[i].kz = kz
        // node[i].kphi = kphi

        // for (j = 0; j < 3; j++) {
        //     if (Math.abs(node[i].L[j]) === 1) {
        //         node[i].L[j] = -1;
        //     } else {
        //         node[i].L[j] = neq;
        //         neq = neq + 1;
        //     }
        // }

        let kx = node[i].kx
        let kz = node[i].kz
        let kphi = node[i].kphi

        let phi = node[i].phi * Math.PI / 180.0
        node[i].co = Math.cos(phi)
        node[i].si = Math.sin(phi)

        // starre Richtung mit Ausfall (Abheben): bei „Materialeigenschaften nichtlinear“ wird sie frei und bekommt
        // eine sehr steife Feder mit Ausfall (Steifigkeit in CSpring.setze_starr_steifigkeit). Eine vorgegebene
        // Knotenverformung in dieser Richtung verschiebt dann den Fußpunkt der Feder, nicht den Knoten.
        node[i].starr_aus = [false, false, false]
        if (matprop_flag > 0 || zv_bau_lager_frei) {
            for (j = 0; j < 3; j++) {
                // ebenso ein Lager, das in einer Bauphase gesetzt oder entfernt wird (Stufe 6a), dann ohne Ausfall;
                // auch in der Dynamik, wenn der Zeitverlauf am Ende einer Kette mit Bauphasen beginnt (Stufe 6b)
                const bau_lager = (bau_lager_ein[i] ?? -1) >= 0 || (bau_lager_aus[i] ?? -1) >= 0
                if (j === 2 && nur_fw[i]) continue
                if (node[i].L[j] === 1 && ((matprop_flag > 0 && (node[i].ausfall?.[j] ?? 0) !== 0) || bau_lager)) {
                    node[i].starr_aus[j] = true
                    node[i].L[j] = 0
                }
            }
        }

        if (kx > 1.0 || kz > 1.0 || kphi > 1.0 || node[i].starr_aus.some((b) => b)) {
            // neue feder einführen
            console.log("neue Feder gefunden", i, node[i].L, kx, kz, kphi)

            feder.push(new TSpring(i, kx, kz, kphi))
            node[i].spring_index = nelem + nelem_Federn;                  // index in el[]
            node[i].is_used = true
            nelemTotal++;
            nelem_Federn++;

        }
    }

    neq = 0;
    for (i = 0; i < nnodesTotal; i++) {

        if (node[i].is_used) {   // nur Knoten berücksichtigen, an denen Stäbe oder Federn hängen

            for (j = 0; j < 3; j++) {
                if (Math.abs(node[i].L[j]) === 1) {
                    node[i].L[j] = -1;
                } else {
                    node[i].L[j] = neq;
                    neq = neq + 1;
                }
            }
        } else {
            for (j = 0; j < 3; j++) node[i].L[j] = -1;
            write('\n' + msg(str`Warnung: An Knoten ${+i + 1} hängt kein Element`))
        }
    }

    // Knotenlasten wirken in globalen Richtungen, auch bei gedrehten Lagern

    for (i = 0; i < nloads; i++) {
        let kn = load[i].node
        if (kn < nnodes) {
            load[i].p[0] = node[kn].co * load[i].Px - node[kn].si * load[i].Pz
            load[i].p[1] = node[kn].si * load[i].Px + node[kn].co * load[i].Pz
        }
    }

}

//---------------------------------------------------------------------------------------------------------------
function getMaterialIndex(ielem: number) {
    //---------------------------------------------------------------------------------------------------------------
    let j: number

    const qname = element[ielem].qname
    console.log("qname", qname, nQuerschnittSets)
    let index = -1;
    for (j = 0; j < nQuerschnittSets; j++) {
        console.log("qname", j, querschnittset[j].name)
        if (querschnittset[j].name === qname) {
            index = j;
            break;
        }
    }

    if (index === -1) {
        alertdialog('ok', msg('Dem Element') + ' ' + (+ielem + 1) + ' ' + msg('ist kein Querschnitt zugeordnet'));
        return -1;
    }
    console.log("typeOf ", index, querschnittset[index].className)

    return index;
}

//---------------------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------------------

async function calculate() {

    stufen_loeschen()                   // Laststufen der letzten nichtlinearen Rechnung (nl_stufen.ts)


    //-----------------------------------------------------------------------------------------------------------
    //-----------------------------------------------------------------------------------------------------------

    // console.log("vor speed")
    // c_speed();
    // console.log("nach speed")

    let i: number, j: number

    let ielem: number

    //(document.getElementById('output') as HTMLTextAreaElement).value = ''; // Textarea output löschewn

    keineKonvergenzErreicht = false;
    keineKonvergenzErreicht_eigv = false;
    alpha_cr_2_low = false;
    alpha_cr_erreicht_unter_1 = false;

    let startTime: any
    let endTime: any
    //write('start read_daten')
    startTime = performance.now();

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        const elem_darstellen = shadow.getElementById('id_element_darstellen') as HTMLSelectElement;

        while (elem_darstellen.hasChildNodes()) {  // alte Optionen entfernen
            // @ts-ignore
            elem_darstellen.removeChild(elem_darstellen?.lastChild);
        }

        let option: any
        for (let i = 0; i < nelem; i++) {
            option = document.createElement('option');
            option.value = String(i)
            option.textContent = msg('Element') + ' ' + (+i + 1);
            elem_darstellen.appendChild(option);
        }

        calc_neq_and_springs();



        // vorgegebene Knotenverformungen den Elementlasten zuordnen

        let nElNodeDisps = 0
        for (i = 0; i < nNodeDisps; i++) {
            for (j = 0; j < nelem_Balken + nelem_koppelfedern; j++) {
                if (nodeDisp0[i].node === element[j].nod[0] || nodeDisp0[i].node === element[j].nod[1]) {
                    // starre Richtung mit Ausfall (steife Feder): die Verformung verschiebt den Federfußpunkt, der
                    // Knoten ist frei, also nicht an den Stab
                    const sa = node[nodeDisp0[i].node].starr_aus
                    nElNodeDisps = nElNodeDisps + 1
                    eload.push(new TElLoads())
                    eload[ntotalEloads].art = 8
                    eload[ntotalEloads].element = j
                    eload[ntotalEloads].dispx0 = sa[0] ? 0.0 : nodeDisp0[i].dispx0 / 1000.0   // von mm in m
                    eload[ntotalEloads].dispz0 = sa[1] ? 0.0 : nodeDisp0[i].dispz0 / 1000.0
                    eload[ntotalEloads].phi0 = sa[2] ? 0.0 : nodeDisp0[i].phi0 / 1000.0       // von mrad in rad
                    eload[ntotalEloads].node0 = nodeDisp0[i].node
                    eload[ntotalEloads].lf = nodeDisp0[i].lf

                    if (eload[ntotalEloads].dispx0 !== 0) eload[ntotalEloads].ieq0[0] = node[nodeDisp0[i].node].L[0];
                    if (eload[ntotalEloads].dispz0 !== 0) eload[ntotalEloads].ieq0[1] = node[nodeDisp0[i].node].L[1];
                    if (eload[ntotalEloads].phi0 !== 0) eload[ntotalEloads].ieq0[2] = node[nodeDisp0[i].node].L[2];

                    ntotalEloads++;
                }
            }
        }
        for (i = 0; i < nNodeDisps; i++) {
            for (j = 0; j < nelem_Federn; j++) {
                if (nodeDisp0[i].node === feder[j].nod) {
                    nElNodeDisps = nElNodeDisps + 1
                    eload.push(new TElLoads())
                    eload[ntotalEloads].art = 8
                    eload[ntotalEloads].element = j + nelem
                    eload[ntotalEloads].dispx0 = nodeDisp0[i].dispx0 / 1000.0   // von mm in m
                    eload[ntotalEloads].dispz0 = nodeDisp0[i].dispz0 / 1000.0
                    eload[ntotalEloads].phi0 = nodeDisp0[i].phi0 / 1000.0       // von mrad in rad
                    eload[ntotalEloads].node0 = nodeDisp0[i].node
                    eload[ntotalEloads].lf = nodeDisp0[i].lf

                    // starre Richtung mit Ausfall: Fußpunktverschiebung der Feder, Knoten nicht festhalten
                    const sa = node[nodeDisp0[i].node].starr_aus
                    if (nodeDisp0[i].dispx0 !== 0 && !sa[0]) eload[ntotalEloads].ieq0[0] = node[nodeDisp0[i].node].L[0];
                    if (nodeDisp0[i].dispz0 !== 0 && !sa[1]) eload[ntotalEloads].ieq0[1] = node[nodeDisp0[i].node].L[1];
                    if (nodeDisp0[i].phi0 !== 0 && !sa[2]) eload[ntotalEloads].ieq0[2] = node[nodeDisp0[i].node].L[2];

                    ntotalEloads++;
                }
            }
        }

        neloads = ntotalEloads;

        if (THIIO_flag === 1 || matprop_flag === 1 || matprop_zv > 0 || zv_kette_nl) {     // matprop_zv, zv_kette_nl: Ausgangszustand des Zeitverlaufs

            stabvorverformung_komb.length = 0
            stabvorverformung_komb = Array(nelem);
            for (i = 0; i < nelem; i++) {
                stabvorverformung_komb[i] = Array(nkombinationen);
                for (j = 0; j < nkombinationen; j++) {
                    stabvorverformung_komb[i][j] = new TStabvorverformung_komb;
                }
            }
            maxValue_w0.length = 0
            maxValue_w0 = Array(nkombinationen).fill(0.0)

            //console.log("nstabvorverfomungen THIIO", nstabvorverfomungen)
            for (ielem = 0; ielem < nelem; ielem++) {
                for (let ikomb = 0; ikomb < nkombinationen; ikomb++) {
                    stabvorverformung_komb[ielem][ikomb].w0a = 0.0
                    stabvorverformung_komb[ielem][ikomb].w0e = 0.0
                    stabvorverformung_komb[ielem][ikomb].w0m = 0.0
                    for (i = 0; i < nstabvorverfomungen; i++) {
                        //console.log("stabvorverformung[i].element", stabvorverformung[i].element, ielem)
                        if (stabvorverformung[i].element === ielem) {
                            const index = stabvorverformung[i].lf - 1
                            //console.log("kombiTabelle", ielem, ikomb, i, index, kombiTabelle[ikomb][index])
                            stabvorverformung_komb[ielem][ikomb].w0a += stabvorverformung[i].p[0] * kombiTabelle[ikomb][index]
                            stabvorverformung_komb[ielem][ikomb].w0e += stabvorverformung[i].p[1] * kombiTabelle[ikomb][index]
                            stabvorverformung_komb[ielem][ikomb].w0m += stabvorverformung[i].p[2] * kombiTabelle[ikomb][index]
                        }
                    }
                }
            }

            for (ielem = 0; ielem < nelem; ielem++) {
                for (let ikomb = 0; ikomb < nkombinationen; ikomb++) {
                    if (stabvorverformung_komb[ielem][ikomb].w0a != 0.0 || stabvorverformung_komb[ielem][ikomb].w0e != 0.0 || stabvorverformung_komb[ielem][ikomb].w0m != 0.0) {
                        stabvorverformung_komb[ielem][ikomb].defined = true;
                    } else {
                        stabvorverformung_komb[ielem][ikomb].defined = false;
                    }
                    let wm = (stabvorverformung_komb[ielem][ikomb].w0a + stabvorverformung_komb[ielem][ikomb].w0e) / 2.0 + stabvorverformung_komb[ielem][ikomb].w0m;
                    maxValue_w0[ikomb] = Math.max(maxValue_w0[ikomb], Math.abs(stabvorverformung_komb[ielem][ikomb].w0a), Math.abs(stabvorverformung_komb[ielem][ikomb].w0e), Math.abs(wm))
                }
            }

            // for (i = 0; i < nelem; i++) {
            //     for (j = 0; j < nkombinationen; j++) console.log('stabvorverformung_komb, ielem, ikomb', i, j, stabvorverformung_komb[i][j]);
            // }
            //console.log("stabvorverformung_komb[i][j]", stabvorverformung_komb)
        }


        // für die Grafik

        xmin = 1.e30
        zmin = 1.e30
        xmax = -1.e30
        zmax = -1.e30

        for (i = 0; i < nnodes; i++) {
            if (node[i].x < xmin) xmin = node[i].x;
            if (node[i].z < zmin) zmin = node[i].z;
            if (node[i].x > xmax) xmax = node[i].x;
            if (node[i].z > zmax) zmax = node[i].z;
        }

        slmax = Math.sqrt((xmax - xmin) ** 2 + (zmax - zmin) ** 2)

        for (i = 0; i < nlastfaelle; i++) {
            maxValue_lf.push(new TMaxValues());
            maxValue_lf[i].zero();
        }

        for (i = 0; i < nkombinationen; i++) {
            maxValue_komb.push(new TMaxValues());
            maxValue_komb[i].zero();
            maxValue_u0.push(new TMaxU0);
        }

        console.log("N E I G V", neigv)
        if (nkombinationen > 0) maxValue_eigv = Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0));

        console.log("Anzahl Gleichungen: ", neq)

        let emodul: number = 0.0, ks: number = 0.0, wichte: number = 0.0, definedQuerschnitt = 1
        let querdehnzahl: number = 0.3, schubfaktor: number = 0.833, zso: number = 0.0, alphaT = 0.0, faktor_dehn = 1.0
        let nfiber: number = 2, maxfiber: number = 5, offset_abstand: number = 0.0, height: number = 0.0, width = 0.0
        let Iy: number = 0.0, area: number = 0.0, b: number;
        let lmj: number = 0, nod1: number, nodi: number

        let breite: number[] = Array(2)
        let abstand: number[] = Array(2)

        console.log("NELEM=", nelem)
        for (ielem = 0; ielem < nelem; ielem++) {

            // get material data

            // const qname = element[ielem].qname
            // console.log("qname", qname, nQuerschnittSets)
            // let index = -1;
            // for (j = 0; j < nQuerschnittSets; j++) {
            //     console.log("qname", querschnittset[j].name)
            //     if (querschnittset[j].name === qname) {
            //         index = j;
            //         break;
            //     }
            // }

            // if (index === -1) {
            //     alertdialog('ok', msg('Dem Element') + ' ' + (+ielem + 1) + ' ' + msg('ist kein Querschnitt zugeordnet'));
            //     return -1;
            // }
            // console.log("typeOf ", index, querschnittset[index].className)

            if (System === STABWERK && element[ielem].schicht) {      // Schichtenstab: Querschnitt aus Schichten
                const st = new CSchichtStab()
                el.push(st)
                st.setSchichtDaten(element[ielem].schicht!)
                st.initialisiereElementdaten(ielem)
                continue
            }

            let index = getMaterialIndex(ielem);
            if (index === -1) return index;

            if (querschnittset[index].className === 'QuerschnittRechteck') {   //  linear elastisch
                console.log('es ist ein Rechteck')
                emodul = querschnittset[index].emodul * 1000.0   // in kN/m²
                wichte = querschnittset[index].wichte
                definedQuerschnitt = querschnittset[index].definedQuerschnitt
                querdehnzahl = querschnittset[index].querdehnzahl
                schubfaktor = querschnittset[index].schubfaktor
                zso = querschnittset[index].zso / 100.0   // von cm in m
                alphaT = querschnittset[index].alphaT
                faktor_dehn = querschnittset[index].faktor_dehn;

                nfiber = 2
                maxfiber = 3 * (nfiber - 1)
                height = querschnittset[index].height / 100.0     // in m
                width = querschnittset[index].width / 100.0     // in m
                if (definedQuerschnitt === 1) {
                    b = width
                    area = width * height
                    Iy = area * height * height / 12.0
                    console.log("A, Iy", area, Iy)
                } else {
                    Iy = querschnittset[index].Iy / 100000000.0
                    area = querschnittset[index].area / 10000.0
                    b = Math.sqrt(area * area * area / Iy / 12.0)      // in m
                    console.log("BREITE=", b, Iy)
                }
                breite[0] = b
                breite[1] = b
                abstand[0] = 0.0
                abstand[1] = height
                offset_abstand = height / 2.0       // in m

            }

            //console.log("el", el)
            if (System === STABWERK) {
                if (element[ielem].elTyp > 0 && element[ielem].elTyp < 4) {
                    el.push(new CTruss());
                    el[ielem].stabtyp = element[ielem].elTyp;
                }
                else {
                    el.push(new CTimoshenko_beam());
                    el[ielem].faktor_dehn = faktor_dehn;
                }
            } else {
                el.push(new CTruss());
                el[ielem].stabtyp = element[ielem].elTyp;
            }

            el[ielem].setQuerschnittsdaten(emodul, Iy, area, wichte, ks, querdehnzahl, schubfaktor, height, zso, alphaT)
            const idl = element[ielem].ideell
            if (idl && el[ielem] instanceof CTimoshenko_beam) {
                // Biegestab mit Bewehrung bzw. Spannglied: ideelle Querschnittswerte, Systemlinie in der ideellen Schwerachse
                const w = ideelle_werte(area, Iy, zso, height, emodul / 1000.0, idl)
                ;(el[ielem] as CTimoshenko_beam).set_ideell(w, idl.mit_spannglied)
            }
            if ((el[ielem] instanceof CTimoshenko_beam || el[ielem] instanceof CTruss) && bau_modus === 2 && beton_aktiv(querschnittset[index].beton)) {
                // Kriechen und Schwinden (Stufe 6b); h0 = 0: 2 A / u aus Breite und Höhe
                const b = querschnittset[index].beton!
                el[ielem].kr_beton = b
                el[ielem].kr_h0 = b.h0 > 0.0 ? b.h0 : h0_rechteck(querschnittset[index].width, querschnittset[index].height)
            }
            el[ielem].initialisiereElementdaten(ielem)
        }


        // Koppelfedern addieren

        for (let ifeder = 0; ifeder < nelem_koppelfedern; ifeder++) {
            el.push(new CKoppelfeder(element[ifeder + nelem_Balken].mat_koppelfeder));
            el[ifeder + nelem_Balken].initialisiereElementdaten(ifeder + nelem_Balken)
        }
        find_maxValues_eloads(neloads);  // Skalierung für grafiache Darstellung der Streckenlasten, jetzt mit Eigengewicht

        if (stadyn > 0) lastmassen_berechnen();   // Massen aus Lasten (Stufe 7, EN 1998-1, 3.2.4)

        // Federn addieren

        for (let ifeder = 0; ifeder < nelem_Federn; ifeder++) {
            el.push(new CSpring(feder[ifeder].getNode(), feder[ifeder].getKx(), feder[ifeder].getKz(), feder[ifeder].getKphi()))
            el[ifeder + nelem_Balken + nelem_koppelfedern].initialisiereElementdaten(ielem)
        }

        // starre Lager mit Ausfall (nichtlinear): Federsteifigkeit 10^6-mal die größte Diagonale der Elementsteifigkeiten
        if (nelem_Federn > 0 && (matprop_flag > 0 || zv_bau_lager_frei)) {
            let kmax = 0.0
            for (let ie = 0; ie < nelem_Balken + nelem_koppelfedern; ie++) {
                const estm = el[ie].estm
                if (!estm) continue
                for (let k = 0; k < estm.length; k++) if (Number.isFinite(estm[k]?.[k])) kmax = Math.max(kmax, Math.abs(estm[k][k]))
            }
            const c_starr = 1.0e6 * (kmax > 0.0 ? kmax : 1.0)
            for (let ifeder = 0; ifeder < nelem_Federn; ifeder++) el[ifeder + nelem_Balken + nelem_koppelfedern].setze_starr_steifigkeit(c_starr)
        }

        console.log("TOTALS,nelemTotal,nnodesTotal ", nelemTotal, nnodesTotal)
        for (ielem = 0; ielem < el.length; ielem++) {
            el[ielem].ich_bin(ielem);
        }

        const stiff = Array.from(Array(neq), () => new Array(neq).fill(0.0));
        stm = Array.from(Array(neq), () => new Array(neq));    // Gleichungssystem für Ausdruck
        R_ = Array(neq);
        U_ = Array(neq);

        R_internal = Array(neq);

        const R = Array(neq);
        const u = Array(neq);

        lagerkraft = Array.from(Array(nnodesTotal), () => new Array(3).fill(0.0));

        if (stadyn > 0) {
            print_mass = Array.from(Array(neq), () => new Array(neq));    // Gesamtmassenmatrix für Ausdruck
        }

        if (nkombinationen > 0) {
            max_S_kombi = Array.from(Array(3), () => new Array(nkombinationen).fill(0.0));
            max_disp_kombi = Array(nkombinationen).fill(0.0)
            max_press_kombi = Array(nkombinationen).fill(0.0)
        }

        //------------------------------------------------------------------------   alte Ausgabe löschen
        let elem = shadow.getElementById('id_newDiv');
        if (elem !== null) elem.parentNode?.removeChild(elem);

        const myResultDiv = shadow.getElementById("id_results");  //in div
        const newDiv = document.createElement("div");
        newDiv.setAttribute("id", "id_newDiv");
        myResultDiv?.appendChild(newDiv);
        //------------------------------------------------------------------------

        set_zv_erg(null);
        set_dyn_modal(null);
        ersatz_erg = null
        mm_erg = null

        mm_anteile = null

        // statisch + Erdbeben (Stufe 7): erst Eigenwerte und Antwortspektrum (linear, Th. I. O.), dann die Statik
        // aller Lastfälle und Kombinationen wie eingestellt, mit dem Lastfall E aus dem Ersatzkraftverfahren
        let erdbeben_meldung = ''
        if (stadyn === 2) {
            const m = await erdbeben_vorab(stiff)
            if (m === null) return 2
            erdbeben_meldung = m
        }

        if (stadyn !== 1) {


            if (matprop_flag === 1) {   // nichtlineare Berechnung
                await nonlinear(stiff, R, u, newDiv)
            }

            else if (THIIO_flag === 0) { // Theorie I.Ordnung

                if (await statik_th1(stiff, R, u, newDiv, true) !== 0) return 1;
            }


            // -------------------------------------------------------------------------------------------------------  T H  II.  O R D N U N G

            else if (THIIO_flag === 1) {

                let eps_disp = 1.0, eps_force = 0.0, iter = 0

                if (nkombinationen < 1) {
                    const question_Text = msg("Es muss mindestens eine Kombination definiert sein")
                    alertdialog('ok', question_Text);

                    // let element = document.getElementById("id_tab_kombi"); // id_eingabe
                    // element?.click();

                    return 1;
                }

                const stiff_sig = Array.from(Array(neq), () => new Array(neq).fill(0.0));

                disp_lf = new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen);
                disp_print = new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen);
                u_lf = Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0));
                u0_komb = Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0));

                const u_last = Array(neq);

                //console.log("nkombinationen", nkombinationen)
                stabendkraefte = new TFArray3D(1, 6, 1, nelemTotal, 1, nkombinationen);
                lagerkraefte = new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1);
                if (nNodeDisps > 0) { nodeDisp0Force = new TFArray3D_0(nNodeDisps, 3, nkombinationen); nodeDisp0Force.zero(); }
                eigenform_container_node.length = 0
                eigenform_container_u.length = 0
                for (let i = 0; i < nkombinationen; i++) {
                    let a = new TFArray3D(1, nnodesTotal, 1, 3, 1, neigv)
                    a.zero();
                    eigenform_container_node.push(a)

                    let b = new TFArray2D(0, neq - 1, 1, neigv)
                    b.zero();
                    eigenform_container_u.push(b)
                }
                alpha_cr = Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0));

                for (ielem = 0; ielem < nelem; ielem++) {
                    if (el[ielem].isActive) {
                        for (let ieload = 0; ieload < neloads; ieload++) {
                            if ((eload[ieload].element === ielem) && (eload[ieload].art !== 8)) el[ielem].berechneElementlasten(ieload)
                        }
                    }
                }


                let pg = new Array(neq)

                for (let iKomb = 1; iKomb <= nkombinationen; iKomb++) {

                    pg.fill(0.0)
                    u_last.fill(0.0);

                    for (ielem = 0; ielem < nelemTotal; ielem++) {
                        if (el[ielem].isActive) {
                            el[ielem].reset_element();
                        }
                    }

                    console.log("\n***************  K O M B I N A T I O N ", iKomb, "\n\n")
                    write("\n***************  " + komb_titel(iKomb - 1).toUpperCase().split("").join(" ") + "\n")

                    for (iter = 0; iter < n_iterationen; iter++) {

                        console.log("_________________  I T E R  = ", iter, " ___________________")

                        //console.log("^^^^^^^^^^^^ P G ", pg)

                        for (i = 0; i < neq; i++) stiff[i].fill(0.0);
                        for (i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

                        R.fill(0.0);
                        u.fill(0.0);
                        R_internal.fill(0.0)

                        for (ielem = 0; ielem < nelemTotal; ielem++) {

                            if (el[ielem].isActive) {

                                el[ielem].berechneElementsteifigkeitsmatrix(iter);
                                el[ielem].addiereElementsteifigkeitmatrix(stiff)
                                /*
                                                    for (let ieload = 0; ieload < neloads; ieload++) {
                                                        if ((eload[ieload].element === ielem) && (eload[ieload].lf === iKomb)) {
                                                            el[ielem].berechneElementlasten(ieload)
                                                        }
                                                    }
                                */
                            }
                        }

                        // for (j = 0; j < neq; j++) {
                        //     console.log('stiff[]', stiff[j])
                        // }

                        // Aufstellen der rechte Seite, Einzellasten


                        for (i = 0; i < nloads; i++) {
                            const index = load[i].lf - 1
                            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                                nod1 = load[i].node
                                for (j = 0; j < 3; j++) {
                                    lmj = node[nod1].L[j]
                                    if (lmj >= 0) {
                                        R[lmj] = R[lmj] + load[i].p[j] * kombiTabelle[iKomb - 1][index]
                                    }
                                }
                            }
                        }
                        // console.log("R Einzellasten", R)

                        //  und jetzt noch die normalen Elementlasten

                        for (ielem = 0; ielem < nelemTotal; ielem++) {

                            if (el[ielem].isActive) {

                                //console.log("ELEMENTLASTEN,ielem", ielem)
                                for (let ieload = 0; ieload < neloads; ieload++) {
                                    if (eload[ieload].element === ielem) {
                                        const index = eload[ieload].lf - 1
                                        //console.log("elem kombi index,art", index, kombiTabelle[iKomb - 1][index], eload[ieload].art)
                                        if (kombiTabelle[iKomb - 1][index] !== 0.0) {

                                            if (eload[ieload].art === 8) el[ielem].berechneElementlasten(ieload)

                                            for (j = 0; j < el[ielem].neqeG; j++) {
                                                lmj = el[ielem].lm[j]
                                                if (lmj >= 0) {
                                                    R[lmj] = R[lmj] - eload[ieload].el_r[j] * kombiTabelle[iKomb - 1][index]
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        // console.log("R mit Elementlasten", R)

                        //for (i = 0; i < neq; i++) R[i] -= pg[i]   // Schiefstellung

                        if (iter > 0) {

                            let pel = new Array(10).fill(0.0)
                            //let FeStabvor = new Array(10).fill(0.0)   // Stabvorverformungen

                            for (ielem = 0; ielem < nelem; ielem++) {
                                if (el[ielem].isActive) {
                                    el[ielem].berechneElementlasten_Vorverformung(pel, pg, iKomb - 1)
                                    //console.log("P E L", ielem, pel)

                                    for (j = 0; j < el[ielem].neqeG; j++) {
                                        lmj = el[ielem].lm[j]
                                        if (lmj >= 0) {
                                            R[lmj] = R[lmj] - pel[j]
                                        }
                                    }
                                }
                            }
                        }


                        // wenn mindestens eine vorgegebenen Knotenverschiebung im der Kombination vorhanden ist,
                        // dann für diese Freiheitsgrade Zeilen und Spalten bearbeiten

                        for (let ieload = 0; ieload < neloads; ieload++) {
                            const index = eload[ieload].lf - 1
                            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                                if ((eload[ieload].art === 8)) {         // && (eload[ieload].lf === iLastfall)
                                    //console.log("VORDEFINIERTE VERFORMUNGEN", eload[ieload].ieq0)

                                    for (let k = 0; k < 3; k++) {

                                        if (eload[ieload].ieq0[k] >= 0) {
                                            let ieq = eload[ieload].ieq0[k]
                                            //console.log("I E Q ", ieq)
                                            for (i = 0; i < neq; i++) {
                                                stiff[i][ieq] = 0.0   // Spalte streichen
                                                stiff[ieq][i] = 0.0   // Zeile streichen
                                            }
                                            stiff[ieq][ieq] = 1000.0
                                            R[ieq] = 0.0
                                        }
                                    }
                                }
                            }
                        }



                        for (i = 0; i < neq; i++) {
                            //console.log("R", i, R[i])
                            R_[i] = R[i];
                        }

                        for (i = 0; i < neq; i++) {
                            for (j = 0; j < neq; j++) {
                                stm[i][j] = stiff[i][j]
                            }
                        }

                        // Gleichungssystem lösen

                        let error = -1
                        if (equation_solver === 1) {
                            error = gauss(neq, stiff, R);
                        } else {
                            error = cholesky_solve_equation(stiff, R);
                        }
                        if (error != 0) {
                            //window.alert("Gleichungssystem singulär");

                            const dialogAlert = new AlertDialog({
                                trueButton_Text: "ok",
                                question_Text: msg('Steifigkeitsmatrix nicht positiv definit in Kombination') + " " + iKomb + ". " +
                                    "<br>" + msg('Mögliche Ursachen: Lasten zu hoch in dieser Kombination. Tritt die Meldung auch bei einer Berechnung nach Th. I. Ordnung auf, dann ist das System kinematisch.'),
                            });
                            await dialogAlert.confirm();

                            return 1;
                        }
                        // let error = gauss(neq, stiff, R);
                        // if (error != 0) {
                        //     window.alert("Gleichungssystem singulär");
                        //     return 1;
                        // }

                        for (i = 0; i < neq; i++) u[i] = R[i];
                        for (i = 0; i < neq; i++) U_[i] = R[i];

                        for (i = 0; i < neq; i++) {
                            //console.log("U", i, u[i] * 1000.0)    // in mm, mrad
                            u_lf[i][iKomb - 1] = u[i]
                        }

                        // Rückrechnung

                        let force: number[] = Array(6)

                        for (ielem = 0; ielem < nelemTotal; ielem++) {
                            if (el[ielem].isActive) {
                                force = el[ielem].berechneInterneKraefte(ielem, iKomb, iter, u);
                                //console.log("force", force)
                                for (i = 0; i < 6; i++) stabendkraefte.set(i + 1, ielem + 1, iKomb, force[i]);

                                el[ielem].berechneLagerkraefte();
                            }
                        }

                        for (let ieload = 0; ieload < neloads; ieload++) {
                            const index = eload[ieload].lf - 1
                            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                                if ((eload[ieload].art === 8)) {

                                    for (let k = 0; k < 3; k++) {

                                        if (eload[ieload].ieq0[k] >= 0) {
                                            let ieq = eload[ieload].ieq0[k]
                                            //console.log("I E Q ", ieq)
                                            R_internal[ieq] = 0.0
                                        }
                                    }
                                }
                            }
                        }

                        // Überprüfe Konvergenz der Verformungen und Kräfte

                        {
                            let zaehler = 0.0, nenner = 0.0
                            for (let i = 0; i < neq; i++) {
                                zaehler += (u[i] - u_last[i]) ** 2
                                nenner += u[i] * u[i]
                            }
                            zaehler = Math.sqrt(zaehler)
                            nenner = Math.sqrt(nenner)
                            if (nenner === 0.0) eps_disp = 0.0;
                            else eps_disp = zaehler / nenner;
                            //write('Toleranz eps in Iterationsschritt ' + iter + ' = ' + eps_disp)

                            for (let i = 0; i < neq; i++) u_last[i] = u[i];

                            zaehler = 0.0; nenner = 0.0
                            for (let i = 0; i < neq; i++) {
                                zaehler += (R_[i] - R_internal[i]) ** 2
                                nenner += R_[i] * R_[i]
                            }
                            zaehler = Math.sqrt(zaehler)
                            nenner = Math.sqrt(nenner)
                            eps_force = 0.0
                            if (nenner !== 0.0) eps_force = zaehler / nenner;
                            //write('Toleranz eps_force in Iterationsschritt ' + iter + ' = ' + eps_force)
                            write(msg('Toleranz in Iterationsschritt') + ' ' + iter + ', eps_disp = ' + myFormat(eps_disp, 5, 5, 1) + ', eps_force = ' + myFormat(eps_force, 5, 5, 51))


                        }

                        if ((iter === n_iterationen - 1) || (eps_disp < epsDisp_tol)) {
                            let disp = [3]
                            for (i = 0; i < nnodes; i++) {                      // Ausgabe der Verschiebungen der einzelnen Knoten im gedrehten Koordinatensystem
                                for (j = 0; j < 3; j++) {
                                    let ieq = node[i].L[j]
                                    if (ieq === -1) {
                                        disp[j] = 0
                                    } else {
                                        disp[j] = u[ieq] * 1000     // Umrechnung in mm und mrad
                                    }
                                }

                                for (j = 0; j < 3; j++) {
                                    disp_lf.set(i + 1, j + 1, iKomb, disp[j])
                                    if (Math.abs(disp[j]) > maxValue_komb[iKomb - 1].disp) maxValue_komb[iKomb - 1].disp = Math.abs(disp[j])
                                }

                                // Knotenverformungen wieder einarbeiten: nur die Vorgaben aus Lastfällen dieser
                                // Kombination, mit deren Faktor (mehrere Vorgaben am selben Freiheitsgrad addieren sich)

                                {
                                    const vorgabe = [0.0, 0.0, 0.0]
                                    const vorhanden = [false, false, false]
                                    for (j = 0; j < nNodeDisps; j++) {
                                        if (nodeDisp0[j].node !== i) continue
                                        const faktor = kombiTabelle[iKomb - 1][nodeDisp0[j].lf - 1]
                                        if (faktor === 0.0) continue
                                        const werte = [nodeDisp0[j].dispx0, nodeDisp0[j].dispz0, nodeDisp0[j].phi0]
                                        for (let k = 0; k < 3; k++) {
                                            if (werte[k] !== 0) {
                                                vorgabe[k] += werte[k] * faktor
                                                vorhanden[k] = true
                                            }
                                        }
                                    }
                                    for (let k = 0; k < 3; k++) if (vorhanden[k]) disp[k] = vorgabe[k]
                                }
                                for (j = 0; j < 3; j++) disp_print.set(i + 1, j + 1, iKomb, disp[j])

                            }
                        }
                        if (iter === 0) {     // Schiefstellung

                            if (neigv > 0) {

                                eigenwertberechnung(iKomb, stiff, stiff_sig, u, 0);

                                let umax = 0.0, ieq = -1
                                if (maxU_node === 0 || maxU_node > nnodes) {

                                    for (i = 0; i < neq; i++) {
                                        if (Math.abs(u[i]) > umax) {
                                            umax = Math.abs(u[i]);
                                            ieq = i;
                                        }
                                    }
                                    //console.log("UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU umax=", umax)

                                } else {
                                    ieq = node[maxU_node - 1].L[maxU_dir]
                                    //console.log("schief", ieq, u[ieq])
                                    umax = Math.abs(u[ieq])
                                }

                                let pg_max = 0.0
                                if (umax > 0.0) {
                                    let vorzeichen_U = Math.sign(u_lf[ieq][iKomb - 1])
                                    if (vorzeichen_U === 0.0) vorzeichen_U = 1.0
                                    let vorzeichen_umax = Math.sign(u[ieq])
                                    let faktor = vorzeichen_U * vorzeichen_umax * maxU_schief / umax
                                    //console.log("vorzeichen", vorzeichen_U, vorzeichen_umax, faktor)
                                    for (i = 0; i < neq; i++) {
                                        pg[i] = u[i] * faktor
                                        if (Math.abs(pg[i]) > pg_max) pg_max = Math.abs(pg[i])
                                    }
                                } else {
                                    pg.fill(0.0)
                                }

                                for (i = 0; i < neq; i++) {
                                    u0_komb[i][iKomb - 1] = pg[i]
                                }
                                maxValue_u0[iKomb - 1].ieq = ieq
                                maxValue_u0[iKomb - 1].u0 = pg_max

                                //console.log("pg", pg)
                            } else {
                                u.fill(0.0);
                                for (i = 0; i < neq; i++) {
                                    u0_komb[i][iKomb - 1] = pg[i]
                                }
                                maxValue_u0[iKomb - 1].ieq = 0
                                maxValue_u0[iKomb - 1].u0 = 0.0
                            }

                        }

                        if (eps_disp < epsDisp_tol && eps_force < epsForce_tol) break;

                    }  // ende iter

                    // if (maxValue_u0[iKomb - 1].ieq >= 0) {
                    //     console.log("==== pg_max", maxValue_u0[iKomb - 1].ieq, maxValue_u0[iKomb - 1].u0, u0_komb[maxValue_u0[iKomb - 1].ieq][iKomb - 1])
                    // }

                    for (ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
                        if (el[ielem].isActive) el[ielem].berechneElementSchnittgroessen(ielem, iKomb - 1);
                    }
                    berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, iKomb - 1, true)


                    for (i = 0; i < nloads; i++) {                          // Knotenlasten am Knoten abziehen

                        const index = load[i].lf - 1
                        if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                            nodi = load[i].node
                            lagerkraft[nodi][0] = lagerkraft[nodi][0] + load[i].p[0] * kombiTabelle[iKomb - 1][index]
                            lagerkraft[nodi][1] = lagerkraft[nodi][1] + load[i].p[1] * kombiTabelle[iKomb - 1][index]
                            lagerkraft[nodi][2] = lagerkraft[nodi][2] + load[i].p[2] * kombiTabelle[iKomb - 1][index]
                        }
                    }

                    if (nNodeDisps > 0) {
                        for (let k = 0; k < nNodeDisps; k++) {
                            let index = nodeDisp0[k].lf - 1
                            //console.log("nodeDisp0 index", k, index, iKomb, kombiTabelle[iKomb - 1][index])
                            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                                for (let j = 0; j < 3; j++) {
                                    if (nodeDisp0[k].dispL[j]) {
                                        nodi = nodeDisp0[k].node
                                        //console.log("nodeDisp0Force", k, j, iKomb, lagerkraft[nodi][j])
                                        nodeDisp0Force.set(k, j, iKomb - 1, -lagerkraft[nodi][j]);
                                        if (node[nodi].L_org[j] !== 1) lagerkraft[nodi][j] = 0.0   // kein starres Lager
                                    }
                                }
                            }
                        }
                    }

                    if (nelem_Federn > 0) {                        // Federkraefte in lagerkraft[] Tabelle eintragen
                        for (i = 0; i < nelem_Federn; i++) {

                            let iFeder = i + nelem_Balken
                            //console.log("FEDER hängt an Knoten", el[iFeder].nod)
                            nodi = el[iFeder].nod
                            for (let j = 0; j < 3; j++) {
                                // if (nNodeDisps > 0) {
                                //     for (let k = 0; k < nNodeDisps; k++) {
                                //         if (nodeDisp0[k].node === nodi && nodeDisp0[k].lf === iKomb) {
                                //             console.log("nodeDisp0Force", k, j, iKomb, lagerkraft[nodi][j])
                                //             nodeDisp0Force.set(k, j, iKomb - 1, -lagerkraft[nodi][j]);
                                //         }
                                //     }
                                // }
                                if (node[nodi].L_org[j] > 1) lagerkraft[nodi][j] = stabendkraefte._(j + 1, iFeder + 1, iKomb);
                            }
                        }
                    }


                    for (let inode = 0; inode < nnodes; inode++) {
                        lagerkraefte.set(inode, 0, iKomb - 1, lagerkraft[inode][0]);
                        lagerkraefte.set(inode, 1, iKomb - 1, lagerkraft[inode][1]);
                        lagerkraefte.set(inode, 2, iKomb - 1, lagerkraft[inode][2]);
                    }
                    //for (i = 0; i < nnodesTotal; i++) {
                    //    console.log("Lager", i + 1, lagerkraft[i][0], lagerkraft[i][1], lagerkraft[i][2])
                    //}

                    // Berechnung alpha_cr, Knickformen

                    if (neigv > 0) eigenwertberechnung(iKomb, stiff, stiff_sig, u, 1);

                    ausgabe(iKomb, newDiv)

                    if (eps_disp < epsDisp_tol) {
                        write(msg('Konvergenz bei den Verformungen erreicht') + ', iter = ' + iter)
                    } else {
                        write(msg('++++ keine Konvergenz bei den Verformungen erreicht, Anzahl der Iterationen erhöhen ++++'))
                        keineKonvergenzErreicht = true
                    }

                    if (eps_force < epsForce_tol) {
                        write(msg('Konvergenz bei den Kräften erreicht') + ', iter = ' + iter)
                    } else {
                        write(msg('++++ keine Konvergenz bei den Kräften erreicht, Anzahl der Iterationen erhöhen ++++'))
                        keineKonvergenzErreicht = true
                    }


                }   //ende iKomb

            }

            ausgabe_umhuellende(newDiv)   // Umhüllende über Kombinationen (Stufe 6d)
        }
        if (stadyn === 1) {
            // statischer Ausgangszustand des Zeitverlaufs (Th. I. O., eigene Matrix, ohne Ausgabe der Statik)
            let statik: TZVStatik | null = null
            let statik_ok = true
            // nichtlineare Federn des Zeitverlaufs (FNA, Stufe 5d), eigene Federgesetze mit Zustand
            const nl: TZVNL = zeitverlauf.aktiv ? zv_nl_federn() : { federn: [], herkunft: [] }
            // Ende einer Kette mit Bauphasen bzw. Kriechen (Stufe 6b): Ausgangszustand aus nonlinear(), Dynamik mit dem
            // System am Ende der Kette
            zv_bau_zustand = null
            zv_lager_weg = new Set<number>()
            if (zeitverlauf.aktiv && zeitverlauf.ausgang_art !== 'keiner' && (nl.federn.length > 0 || zv_kette_nl)) {
                statik = await zv_ausgangszustand_nl(nl, R, u, newDiv)
                statik_ok = statik !== null
            } else if (zeitverlauf.aktiv && zeitverlauf.ausgang_art !== 'keiner') {
                const z = zeitverlauf
                const anzahl = z.ausgang_art === 'lastfall' ? nlastfaelle : z.ausgang_art === 'bauablauf' ? nbau_r : nkombinationen - nbau_r
                if (!(z.ausgang_nr >= 1 && z.ausgang_nr <= anzahl)) {
                    write(msg(str`Zeitverlauf: den Ausgangszustand ${zv_ausgang_name()} gibt es nicht`))
                    statik_ok = false
                } else {
                    const st = Array.from(Array(neq), () => new Array(neq).fill(0.0))
                    if (await statik_th1(st, R, u, newDiv, false) !== 0) return 1;
                    statik = zv_ausgangszustand()
                }
            }
            if (statik && zv_bau_zustand) zv_endsystem(zv_bau_zustand)
            const mass_matrix = Array.from(Array(neq), () => new Array(neq).fill(0.0));
            dyn_eigenwert(stiff, mass_matrix);
            const Mphi = dyn_modal_rechnen(mass_matrix);
            if (zeitverlauf.aktiv && statik_ok) {
                if (keineKonvergenzErreicht_eigv) write(msg('Zeitverlauf: wegen der nicht konvergierten Eigenwertberechnung nicht gerechnet'))
                else dyn_zeitverlauf(stiff, mass_matrix, Mphi, statik, nl);
            }
            dyn_ausgabe(newDiv)
        }
        if (stadyn === 2) await erdbeben_nachlauf(newDiv, erdbeben_meldung)


        endTime = performance.now();
        write('\nElapsed calculation time: ' + myFormat(endTime - startTime, 2, 2) + ' msec')
        startTime = performance.now();

        init_grafik(0);
        init_two('svg_artboard');
        drawsystem('svg_artboard');

        init_grafik(1);
        init_two();
        drawsystem();

        endTime = performance.now();
        write('Elapsed drawing time: ' + myFormat(endTime - startTime, 2, 2) + ' msec')

        const checkbox = shadow.getElementById("id_glsystem_darstellen") as HTMLInputElement;
        if (checkbox.checked) show_gleichungssystem(true);

        write('______________________________')
        if (keineKonvergenzErreicht && (THIIO_flag === 0) && (matprop_flag === 0)) {    // TH I. Ordnung linear
            write(msg('Ꚛ FEHLER - In mindestens einem Lastfall wurde die Krafttoleranz nicht eingehalten'))

            const dialogAlert = new AlertDialog({
                trueButton_Text: "ok",
                question_Text: msg('In mindestens einem Lastfall wurde die Krafttoleranz nicht eingehalten.') +
                    "<br>" + msg('Mögliche Ursache: Das System ist kinematisch.') +
                    "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
            });
            await dialogAlert.confirm();
        }
        else if (keineKonvergenzErreicht || alpha_cr_2_low || keineKonvergenzErreicht_eigv) {
            if (keineKonvergenzErreicht) {
                write('Ꚛ ' + msg('FEHLER - Es gab in mindestens einer Kombination keine Konvergenz der Verformungen/Kräfte'))

                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: msg('In mindestens einer Kombination keine Konvergenz der Verformungen/Kräfte erreicht.') +
                        "<br>" + msg('Mögliche Lösungen: Iterationen erhöhen oder Lasten reduzieren oder Querschnitte vergrößern. Kinematiken überprüfen.') +
                        "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
                });
                await dialogAlert.confirm();
            }
            // if (keineKonvergenzErreicht_eigv) {
            //     write('Ꚛ FEHLER - Es gab keine Konvergenz der Eigenwerte')

            //     const question_Text = "Keine Konvergenz der Eigenwerte erreicht. " +
            //         "<br>Mögliche Lösungen: Anderen Eigenwertlöser probieren, und/oder Anzahl der Eigenwerte reduzieren, siehe Tab Pro. " +
            //         "<br>Die Ergebnisse sind wahrscheinlich nicht brauchbar!"

            //     alertdialog('ok', question_Text);
            // }
            if (keineKonvergenzErreicht_eigv) {
                write(msg('Ꚛ FEHLER - Es gab in mindestens einer Kombination keine Konvergenz der Eigenwerte'))

                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: msg('In mindestens einer Kombination keine Konvergenz der Eigenwerte erreicht.') +
                        "<br>" + msg('Mögliche Lösungen: Anderen Eigenwertlöser probieren, und/oder Anzahl der Eigenwerte reduzieren, siehe Tab Pro.') +
                        "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
                });
                await dialogAlert.confirm();
            }
            if (alpha_cr_2_low) {
                write(msg('Ꚛ FEHLER - In mindestens einer Kombination war alpha_cr') + ' < 1')

                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: msg('In mindestens einer Kombination war alpha_cr') + " < 1. " +
                        "<br>" + msg('Mögliche Lösungen: Lasten reduzieren oder Querschnitte vergrößern.') +
                        "<br>" + msg('Die Ergebnisse sind nicht brauchbar!'),
                });
                await dialogAlert.confirm();
            }
            berechnungErfolgreich(false);
            berechnungErforderlich(true);

        } else {
            if (alpha_cr_erreicht_unter_1) write(msg('Hinweis: α_cr < 1 im erreichten Zustand (Schichtenstäbe nichtlinear, Th. II. O.): der Zustand liegt hinter dem Höchstwert der Last-Verformungs-Kurve, unter Laststeuerung wäre er nicht stabil'))
            write(msg('Berechnung erfolgreich beendet') + ' ✔')
            berechnungErfolgreich(true);
        }
    }
    return 0;
}

/**
 *
 * @param stiff
 * @param mass_matrix
 */
//---------------------------------------------------------------------------------------------------------------
function dyn_eigenwert(stiff: number[][], mass_matrix: number[][]) {
    //---------------------------------------------------------------------------------------------------------------

    let i: number, j: number, ielem: number

    dyn_omega = new Array(dyn_neigv);
    eigenform_print = new TFArray3D_0(nnodesTotal, 3, dyn_neigv);

    for (i = 0; i < neq; i++) stiff[i].fill(0.0);


    for (ielem = 0; ielem < nelemTotal; ielem++) {
        if (el[ielem].isActive) {
            el[ielem].berechneElementsteifigkeitsmatrix(0);
            el[ielem].addiereElementsteifigkeitmatrix(stiff)

            el[ielem].berechneElementmassenmatrix();
            el[ielem].addiereElementmassmatrix(mass_matrix)
        }
    }


    // Knotenmassen addieren

    let lmj: number
    for (i = 0; i < nnodalMass; i++) {
        let nod1 = nodalmass[i].node
        lmj = node[nod1].L[0]
        if (lmj >= 0) mass_matrix[lmj][lmj] += nodalmass[i].mass;
        lmj = node[nod1].L[1]
        if (lmj >= 0) mass_matrix[lmj][lmj] += nodalmass[i].mass;
        lmj = node[nod1].L[2]
        if (lmj >= 0) mass_matrix[lmj][lmj] += nodalmass[i].theta;
    }

    // Knotenmassen aus Lasten (Stufe 7), translatorisch in x und z
    for (let k = 0; k < lastmasse_knoten.length; k++) {
        if (!(lastmasse_knoten[k] > 0.0)) continue
        for (let j = 0; j < 2; j++) {
            lmj = node[k].L[j]
            if (lmj >= 0) mass_matrix[lmj][lmj] += lastmasse_knoten[k];
        }
    }

    if (min_mass > 0.0) {
        for (i = 0; i < neq; i++) {  // Diagonalelemente ohne Masse mit min_mass belegen
            if (mass_matrix[i][i] === 0.0) mass_matrix[i][i] = min_mass;
        }
    }

    for (i = 0; i < neq; i++) {  // merken für Ausdruck in Tab Pro
        for (j = 0; j < neq; j++) {
            stm[i][j] = stiff[i][j]
            print_mass[i][j] = mass_matrix[i][j]
        }
    }

    let kstiff_array = new Float64Array(neq * neq);
    let k = 0
    for (let ispalte = 0; ispalte < neq; ispalte++) {
        for (let izeile = 0; izeile < neq; izeile++) {
            kstiff_array[k] = stiff[izeile][ispalte];
            k++;
        }
    }
    let kstiff_ptr = Module._malloc(kstiff_array.length * bytes_8);
    Module.HEAPF64.set(kstiff_array, kstiff_ptr / bytes_8);

    let mass_array = new Float64Array(neq * neq);
    k = 0
    for (let ispalte = 0; ispalte < neq; ispalte++) {
        for (let izeile = 0; izeile < neq; izeile++) {
            mass_array[k] = mass_matrix[izeile][ispalte];
            k++;
        }
    }
    let mass_ptr = Module._malloc(mass_array.length * bytes_8);
    Module.HEAPF64.set(mass_array, mass_ptr / bytes_8);

    let eigenform_ptr = Module._malloc(neq * dyn_neigv * bytes_8);
    let omega_ptr = Module._malloc(dyn_neigv * bytes_8);

    let status = 0
    if (eig_solver === 0) {
        status = c_gsl_eigenwert(mass_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv)
    } else if (eig_solver === 1) {
        status = c_simvektoriteration(kstiff_ptr, mass_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv, niter_neigv);
    } else if (eig_solver === 2) {
        status = arpack_iteration(kstiff_ptr, mass_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv, niter_neigv);
    }

    write(msg("Status der Eigenwertberechnung =") + " " + status)
    if (status !== 0) keineKonvergenzErreicht_eigv = true
    //c_simvektoriteration(kstiff_ptr, mass_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv);

    let omega_array = new Float64Array(Module.HEAPF64.buffer, omega_ptr, dyn_neigv);
    // console.log("omega_array", omega_array);

    for (i = 0; i < dyn_neigv; i++) dyn_omega[i] = omega_array[i]

    // for (i = 0; i < dyn_neigv; i++) {
    //     console.log("omega", +i + 1, dyn_omega[i], dyn_omega[i] / 2 / Math.PI)
    // }

    let eigenform_array = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * dyn_neigv);

    eigenform_dyn.length = 0;
    eigenform_dyn = Array.from(Array(dyn_neigv), () => new Array(neq).fill(0.0));
    maxValue_dyn_eigenform.length = 0
    maxValue_dyn_eigenform = new Array(dyn_neigv).fill(0.0)

    let offset = 0
    for (let ieigv = 0; ieigv < dyn_neigv; ieigv++) {

        for (i = 0; i < neq; i++) {
            eigenform_dyn[ieigv][i] = eigenform_array[i + offset]
        }
        maxValue_dyn_eigenform[ieigv] = max_eigenform(eigenform_dyn[ieigv], ieigv)
        offset = offset + neq
        // console.log(" maxValue_dyn_eigenform[ieigv+1] = ", +ieigv + 1, maxValue_dyn_eigenform[ieigv])


        let disp = Array(3)
        for (i = 0; i < nnodes; i++) {                      // Ausgabe der Verschiebungen der einzelnen Knoten im gedrehten Koordinatensystem
            for (j = 0; j < 3; j++) {
                let ieq = node[i].L[j]
                if (ieq === -1) {
                    disp[j] = 0
                } else {
                    disp[j] = eigenform_dyn[ieigv][ieq]
                }
            }

            for (j = 0; j < 3; j++) eigenform_print.set(i, j, ieigv, disp[j]);

        }

    }

    // WASM-Speicher freigeben (omega_array/eigenform_array sind danach ungültig)
    Module._free(kstiff_ptr);
    Module._free(mass_ptr);
    Module._free(eigenform_ptr);
    Module._free(omega_ptr);

}

//---------------------------------------------------------------------------------------------------------------
async function statik_th1(stiff: number[][], R: number[], u: number[], newDiv: HTMLDivElement, mit_ausgabe: boolean): Promise<number> {
    //-----------------------------------------------------------------------------------------------------------
    // Statik Theorie I. Ordnung: alle Lastfälle und Kombinationen (aus calculate() herausgezogen, damit die
    // Dynamik den Ausgangszustand des Zeitverlaufs genauso rechnen kann). mit_ausgabe = false: keine Tabellen.
    // Rückgabe 0 = in Ordnung, 1 = Gleichungssystem singulär
    let i: number, j: number, ielem: number
    let lmj: number = 0, nod1: number, nodi: number

    disp_lf = new TFArray3D(1, nnodesTotal, 1, 3, 1, nlastfaelle);   // nlastfaelle
    disp_print = new TFArray3D(1, nnodesTotal, 1, 3, 1, nlastfaelle);   // nlastfaelle
    console.log("nlastfaelle", nlastfaelle)
    stabendkraefte = new TFArray3D(1, 6, 1, nelemTotal, 1, nlastfaelle);   // nlastfaelle
    lagerkraefte = new TFArray3D(0, nnodes - 1, 0, 2, 0, nlastfaelle - 1);
    if (nNodeDisps > 0) { nodeDisp0Force = new TFArray3D_0(nNodeDisps, 3, nlastfaelle); nodeDisp0Force.zero(); }
    u_lf = Array.from(Array(neq), () => new Array(nlastfaelle).fill(0.0));

    for (let iLastfall = 1; iLastfall <= nlastfaelle; iLastfall++) {

        for (i = 0; i < neq; i++) stiff[i].fill(0.0);

        R.fill(0.0);
        u.fill(0.0);
        R_internal.fill(0.0)

        for (i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

        for (ielem = 0; ielem < nelemTotal; ielem++) {

            if (el[ielem].isActive) {

                el[ielem].berechneElementsteifigkeitsmatrix(0);
                el[ielem].addiereElementsteifigkeitmatrix(stiff)

                for (let ieload = 0; ieload < neloads; ieload++) {
                    //console.log("********************************", ielem, ieload, eload[ieload].element)
                    if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastfall)) {
                        el[ielem].berechneElementlasten(ieload)
                    }
                }
            }
        }

        // for (j = 0; j < neq; j++) {
        //     console.log('stiff[]', stiff[j])
        // }

        // Aufstellen der rechte Seite, Einzellasten


        for (i = 0; i < nloads; i++) {
            if (load[i].lf === iLastfall) {
                nod1 = load[i].node
                for (j = 0; j < 3; j++) {
                    lmj = node[nod1].L[j]
                    if (lmj >= 0) {
                        R[lmj] = R[lmj] + load[i].p[j]
                    }
                }
            }
        }

        //  und jetzt noch die normalen Elementlasten

        for (ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {

            if (el[ielem].isActive) {

                for (let ieload = 0; ieload < neloads; ieload++) {
                    if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastfall)) {
                        for (j = 0; j < el[ielem].neqeG; j++) {
                            lmj = el[ielem].lm[j]
                            if (lmj >= 0) {
                                R[lmj] = R[lmj] - eload[ieload].el_r[j]
                            }
                        }
                    }
                }
            }
        }

        // wenn mindestens eine vorgegebene Knotenverschiebung im Lastfall vorhanden ist,
        // dann für diese Freiheitsgrade Zeilen und Spalten bearbeiten

        for (let ieload = 0; ieload < neloads; ieload++) {

            if ((eload[ieload].art === 8) && (eload[ieload].lf === iLastfall)) {
                // console.log("VORDEFINIERTE VERFORMUNGEN", eload[ieload].ieq0)

                for (let k = 0; k < 3; k++) {

                    if (eload[ieload].ieq0[k] >= 0) {
                        let ieq = eload[ieload].ieq0[k]
                        // console.log("I E Q ", ieq)
                        for (i = 0; i < neq; i++) {
                            stiff[i][ieq] = 0.0   // Spalte streichen
                            stiff[ieq][i] = 0.0   // Zeile streichen
                        }
                        stiff[ieq][ieq] = 1000.0
                        R[ieq] = 0.0
                    }
                }
            }
        }

        // for (j = 0; j < neq; j++) {
        //     console.log('stiff[]', stiff[j])
        // }
        for (i = 0; i < neq; i++) {  // merken für Ausdruck in Tab Pro
            for (j = 0; j < neq; j++) {
                stm[i][j] = stiff[i][j]
            }
        }


        for (i = 0; i < neq; i++) {
            //console.log("R", i, R[i])
            R_[i] = R[i];
        }

        // Gleichungssystem lösen

        let error = -1
        if (equation_solver === 1) {
            error = gauss(neq, stiff, R);
        } else {
            error = cholesky_solve_equation(stiff, R);
        }
        if (error != 0) {
            //window.alert("Gleichungssystem singulär");

            const dialogAlert = new AlertDialog({
                trueButton_Text: "ok",
                question_Text: msg('Steifigkeitsmatrix nicht positiv definit.') + " " +
                    msg('Mögliche Ursache: das System ist vermutlich kinematisch.'),
            });
            await dialogAlert.confirm();

            return 1;
        }

        for (i = 0; i < neq; i++) u[i] = R[i];
        for (i = 0; i < neq; i++) U_[i] = R[i];

        for (i = 0; i < neq; i++) {
            console.log("U", i, u[i] * 1000.0)    // in mm, mrad
            u_lf[i][iLastfall - 1] = u[i]
        }

        // ----------- R ü c k r e c h n u n g -----------


        let force: number[] = Array(6)
        //console.log("LAGERKRAFT 0 rechnen", lagerkraft)

        for (ielem = 0; ielem < nelemTotal; ielem++) {

            if (el[ielem].isActive) {

                force = el[ielem].berechneInterneKraefte(ielem, iLastfall, 0, u);
                //console.log("force", el[ielem].neqe, force)
                for (i = 0; i < el[ielem].neqe; i++) stabendkraefte.set(i + 1, ielem + 1, iLastfall, force[i]);

                el[ielem].berechneLagerkraefte();
                //console.log("LAGERKRAFT rechnen", lagerkraft)
                //for (i = 0; i < nnodes; i++) console.log("LAger", lagerkraft[i][0], lagerkraft[i][1], lagerkraft[i][2])
            }
        }

        {

            for (let ieload = 0; ieload < neloads; ieload++) {

                if ((eload[ieload].art === 8) && (eload[ieload].lf === iLastfall)) {
                    //console.log("VORDEFINIERTE VERFORMUNGEN", eload[ieload].ieq0)

                    for (let k = 0; k < 3; k++) {

                        if (eload[ieload].ieq0[k] >= 0) {
                            let ieq = eload[ieload].ieq0[k]
                            //console.log("I E Q ", ieq)
                            R_internal[ieq] = 0.0
                        }
                    }
                }
            }

            let zaehler = 0.0, nenner = 0.0
            for (let i = 0; i < neq; i++) {
                zaehler += (R_[i] - R_internal[i]) ** 2
                nenner += R_[i] * R_[i]
                //console.log("R_internal -- ", iLastfall, i, R_[i], R_internal[i], R_[i] - R_internal[i])
            }
            zaehler = Math.sqrt(zaehler)
            nenner = Math.sqrt(nenner)
            let eps_force = 0.0
            if (nenner !== 0.0) eps_force = zaehler / nenner;
            write(msg('Toleranz eps_force in Lastfall') + ' ' + iLastfall + ' = ' + myFormat(eps_force, 5, 5, 1))

            if (eps_force < Math.max(1.0e-5, epsForce_tol)) {
                write(msg('Toleranz bei den Kräften eingehalten'))
            } else {
                write(msg('++++ geforderte Genauigkeit bei den Kräften nicht erreicht, das System auf mögliche Kinematiken überprüfen'))
                keineKonvergenzErreicht = true
            }
        }

        let disp = Array(3)
        for (i = 0; i < nnodes; i++) {                      // Ausgabe der Verschiebungen der einzelnen Knoten im gedrehten Koordinatensystem
            for (j = 0; j < 3; j++) {
                let ieq = node[i].L[j]
                if (ieq === -1) {
                    disp[j] = 0
                } else {
                    disp[j] = u[ieq] * 1000     // Umrechnung in mm und mrad
                }
            }

            for (j = 0; j < 3; j++) {
                disp_lf.set(i + 1, j + 1, iLastfall, disp[j])
                if (Math.abs(disp[j]) > maxValue_lf[iLastfall - 1].disp) maxValue_lf[iLastfall - 1].disp = Math.abs(disp[j])
            }

            // Knotenverformungen wieder einarbeiten

            for (j = 0; j < nNodeDisps; j++) {
                if (nodeDisp0[j].node === i && nodeDisp0[j].lf === iLastfall) {
                    console.log("<<<<<<<<<<<<<<< nNodeDisps >>>>>>>>>>>>>", i, nodeDisp0[j].lf, iLastfall)
                    if (nodeDisp0[j].dispx0 !== 0) {
                        disp[0] = nodeDisp0[j].dispx0 // 1000.0
                    }
                    if (nodeDisp0[j].dispz0 !== 0) {
                        disp[1] = nodeDisp0[j].dispz0 // 1000.0
                    }
                    if (nodeDisp0[j].phi0 !== 0) {
                        disp[2] = nodeDisp0[j].phi0   // 1000.
                    }

                }
            }
            for (j = 0; j < 3; j++) disp_print.set(i + 1, j + 1, iLastfall, disp[j])

        }

        // for (i = 0; i < nnodes; i++) {
        //     console.log("lagerkraft", lagerkraft[i][0], lagerkraft[i][1], lagerkraft[i][2])
        // }

        for (i = 0; i < nloads; i++) {                          // Knotenlasten am Knoten abziehen
            if (load[i].lf === iLastfall) {
                nodi = load[i].node
                lagerkraft[nodi][0] = lagerkraft[nodi][0] + load[i].p[0]
                lagerkraft[nodi][1] = lagerkraft[nodi][1] + load[i].p[1]
                lagerkraft[nodi][2] = lagerkraft[nodi][2] + load[i].p[2]
            }
        }

        if (nNodeDisps > 0) {
            for (let k = 0; k < nNodeDisps; k++) {
                for (let j = 0; j < 3; j++) {
                    if (nodeDisp0[k].dispL[j] && nodeDisp0[k].lf === iLastfall) {
                        nodi = nodeDisp0[k].node
                        //console.log("~~~~~ nodeDisp0Force", k, j, iLastfall, nodi, lagerkraft[nodi][j])
                        nodeDisp0Force.set(k, j, iLastfall - 1, -lagerkraft[nodi][j]);
                        if (node[nodi].L_org[j] !== 1) lagerkraft[nodi][j] = 0.0   // kein starres Lager
                    }
                }
            }

        }


        if (nelem_Federn > 0) {                        // Federkraefte in lagerkraft[] Tabelle eintragen
            for (i = 0; i < nelem_Federn; i++) {

                let iFeder = i + nelem_Balken + nelem_koppelfedern
                //console.log("FEDER hängt an Knoten", el[iFeder].nod)
                nodi = el[iFeder].nod
                for (let j = 0; j < 3; j++) {
                    // Federkräfte in Lagerkraft[] eintragen
                    if (node[nodi].L_org[j] > 1) {
                        lagerkraft[nodi][j] = stabendkraefte._(j + 1, iFeder + 1, iLastfall)
                    }
                }
            }
        }

        for (let inode = 0; inode < nnodes; inode++) {
            lagerkraefte.set(inode, 0, iLastfall - 1, lagerkraft[inode][0]);
            lagerkraefte.set(inode, 1, iLastfall - 1, lagerkraft[inode][1]);
            lagerkraefte.set(inode, 2, iLastfall - 1, lagerkraft[inode][2]);
        }

        //for (i = 0; i < nnodesTotal; i++) {
        //    console.log("Lager", i + 1, lagerkraft[i][0], lagerkraft[i][1], lagerkraft[i][2])
        //}

        for (ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
            if (el[ielem].isActive) el[ielem].berechneElementSchnittgroessen(ielem, iLastfall - 1);
        }
        berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, iLastfall - 1, false)


        if (mit_ausgabe) ausgabe(iLastfall, newDiv)

    }   //ende iLastfall

    if (nkombinationen > 0) {
        lagerkraefte_kombi = new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1);
        disp_print_kombi = new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen);
        berechne_kombinationen();
        for (let k = 0; k < nkombinationen; k++) berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, nlastfaelle + k, false)
        if (mit_ausgabe) ausgabe_kombinationen_Th_I_O(newDiv);
    }

    return 0;
}

//---------------------------------------------------------------------------------------------------------------
export function zv_ausgang_intern(): number {
    //-----------------------------------------------------------------------------------------------------------
    // Ausgangszustand des Zeitverlaufs als Nummer (1-basiert) in der Rechenliste: Bauphase k = k, Kombination j = nbau + j
    const z = zeitverlauf
    if (z.ausgang_art === 'bauablauf') return z.ausgang_nr
    if (z.ausgang_art === 'kombination') return nbau_r + z.ausgang_nr
    return 0
}

//---------------------------------------------------------------------------------------------------------------
function zv_ausgang_name(art: Ausgangsart = zeitverlauf.ausgang_art, nr = zeitverlauf.ausgang_nr): string {
    //-----------------------------------------------------------------------------------------------------------
    if (art === 'lastfall') return msg('Lastfall') + ' ' + nr
    if (art === 'bauablauf') return msg('Bauphase') + ' ' + nr
    return msg('Kombination') + ' ' + nr
}

//---------------------------------------------------------------------------------------------------------------
function zv_ausgangszustand(nichtlinear = false, art: Ausgangsart = zeitverlauf.ausgang_art, nr = zeitverlauf.ausgang_nr): TZVStatik {
    //-----------------------------------------------------------------------------------------------------------
    // Ergebnisse des Lastfalls bzw. der Kombination aus statik_th1() als Ausgangszustand des Zeitverlaufs:
    // Knotenverschiebungen (mit vorgegebenen Knotenverformungen), Stabendgrößen und Lagerkräfte; bei
    // Kombinationen die Summe der Lastfälle mal Faktor (Th. I. O.).
    // nichtlinear (Stufe 5d): Ergebnisse der Kombination aus nonlinear(…, nur_komb) direkt; die Elemente haben
    // sie unter dem Index der Kombination abgelegt, das ist bei „linear“ gelesen nlastfaelle + k (siehe
    // get_elementSchnittgroesse_*), dorthin auch die Extremstellen.
    // art, nr: anderer Zustand als der des Zeitverlaufs (Grundzustand des Antwortspektrums, nur linear)
    if (nichtlinear) {
        const k = zv_ausgang_intern()
        const knoten = Array.from({ length: nnodes }, (_, n) => [0, 1, 2].map((j) => disp_print._(n + 1, j + 1, k) / 1000.0))
        const stab = Array.from({ length: nelem_Balken }, (_, e) => {
            const F = [0, 1, 2, 3, 4, 5].map((c) => stabendkraefte._(c + 1, e + 1, k) || 0.0)
            return el[e].neqe === 4 ? [F[0], F[1], 0.0, F[2], F[3], 0.0] : F
        })
        const lager = Array.from({ length: nnodes }, (_, n) => [0, 1, 2].map((j) => node[n].L_org[j] !== 0 ? lagerkraefte._(n, j, k - 1) : 0.0))
        for (let e = 0; e < nelem_Balken + nelem_koppelfedern; e++) {
            const ex = (el[e] as any).extrema
            if (Array.isArray(ex)) { ex[nlastfaelle + k - 1] = ex[k - 1]; if (nlastfaelle > 0) ex[k - 1] = undefined }
        }
        return { name: komb_titel(k - 1), lf_index: nlastfaelle + k - 1, knoten: knoten, stab: stab, lager: lager, nichtlinear: true }
    }
    const intern = art === 'bauablauf' ? nr : art === 'kombination' ? nbau_r + nr : 0
    const faktoren = new Array(nlastfaelle).fill(0.0)
    if (art === 'lastfall') faktoren[nr - 1] = 1.0
    else for (let lf = 0; lf < nlastfaelle; lf++) faktoren[lf] = kombiTabelle[intern - 1][lf]
    const summe = (f: (lf: number) => number) => {
        let s = 0.0
        for (let lf = 0; lf < nlastfaelle; lf++) if (faktoren[lf] !== 0.0) s += faktoren[lf] * f(lf)
        return s
    }
    const knoten = Array.from({ length: nnodes }, (_, k) => [0, 1, 2].map((j) => summe((lf) => disp_print._(k + 1, j + 1, lf + 1)) / 1000.0))
    const stab = Array.from({ length: nelem_Balken }, (_, e) => {
        const F = [0, 1, 2, 3, 4, 5].map((c) => summe((lf) => stabendkraefte._(c + 1, e + 1, lf + 1) || 0.0))
        return el[e].neqe === 4 ? [F[0], F[1], 0.0, F[2], F[3], 0.0] : F
    })
    const lager = Array.from({ length: nnodes }, (_, k) => [0, 1, 2].map((j) => node[k].L_org[j] !== 0 ? summe((lf) => lagerkraefte._(k, j, lf)) : 0.0))
    return {
        name: zv_ausgang_name(art, nr),
        lf_index: art === 'lastfall' ? nr - 1 : nlastfaelle + intern - 1,
        knoten: knoten, stab: stab, lager: lager, nichtlinear: false
    }
}

//---------------------------------------------------------------------------------------------------------------
function grundzustand_kette(k: number, name: string): TZVStatik {
    //-----------------------------------------------------------------------------------------------------------
    // Grundzustand des multimodalen Antwortspektrums aus dem Ergebnis der Rechenliste (Bauphase bzw. Kombination,
    // 1-basiert k) bei Rechnung über die Kette (Bauablauf, Kriechen). Die Elemente haben die Schnittgrößen unter
    // dem Index k − 1 (nichtlinearer Pfad), dorthin zeigt lf_index; die Grafik zeichnet Kombination k.
    const knoten = Array.from({ length: nnodes }, (_, n) => [0, 1, 2].map((j) => disp_print._(n + 1, j + 1, k) / 1000.0))
    const stab = Array.from({ length: nelem_Balken }, (_, e) => {
        const F = [0, 1, 2, 3, 4, 5].map((c) => stabendkraefte._(c + 1, e + 1, k) || 0.0)
        return el[e].neqe === 4 ? [F[0], F[1], 0.0, F[2], F[3], 0.0] : F
    })
    const lager = Array.from({ length: nnodes }, (_, n) => [0, 1, 2].map((j) => node[n].L_org[j] !== 0 ? lagerkraefte._(n, j, k - 1) : 0.0))
    return { name, lf_index: k - 1, knoten, stab, lager, nichtlinear: true }
}

//---------------------------------------------------------------------------------------------------------------
async function zv_ausgangszustand_nl(nl: TZVNL, R: number[], u: number[], newDiv: HTMLDivElement): Promise<TZVStatik | null> {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5d: nichtlinearer statischer Ausgangszustand mit derselben Newton-Iteration wie die Kombinationen
    // (nonlinear(), auch Ketten „Ende von Kombination k“). Dafür bekommen die Elemente vorübergehend die
    // nichtlinearen Federgesetze des Zeitverlaufs; danach wieder die linearen (K_L und Eigenformen mit c). Die
    // Gesetze behalten den bestätigten Zustand, der Zeitverlauf rechnet von dort weiter (Pseudokraft r_0).
    // Starre Lager mit Ausfall bleiben starr (calc_neq_and_springs mit matprop_flag = 0).
    const z = zeitverlauf
    if (z.ausgang_art !== 'kombination' && z.ausgang_art !== 'bauablauf') {
        write(msg('Zeitverlauf nichtlinear: der Ausgangszustand muss eine Kombination sein (ein Lastfall geht nur linear)'))
        return null
    }
    const alt: (() => void)[] = []
    nl.federn.forEach((fe, j) => {
        const h = nl.herkunft[j]
        if (h.art === 'gelenk') {
            const f = (el[h.element] as CTimoshenko_beam).gelenkfedern[h.index]
            const g = f.gesetz
            f.gesetz = fe.gesetz
            alt.push(() => { f.gesetz = g; f.cT = f.c })
        } else {
            const e = el[h.element] as CSpring
            const g = e.gesetz[h.index]
            e.gesetz[h.index] = fe.gesetz
            alt.push(() => { e.gesetz[h.index] = g })
        }
    })
    const st = Array.from(Array(neq), () => new Array(neq).fill(0.0))
    matprop_flag = 1
    let statik: TZVStatik | null = null
    try {
        await nonlinear(st, R, u, newDiv, zv_ausgang_intern())
        if (nl_ausgang_text !== '') {
            write(msg(str`Zeitverlauf: der nichtlineare Ausgangszustand ${zv_ausgang_name()} wurde nicht erreicht (${nl_ausgang_text}), nicht gerechnet`))
            keineKonvergenzErreicht = true
        } else {
            nl.federn.forEach((fe, j) => {
                const h = nl.herkunft[j]
                if (h.art === 'gelenk') {
                    const f = (el[h.element] as CTimoshenko_beam).gelenkfedern[h.index]
                    fe.s0 = f.s
                    fe.normalkraft = { N0: f.N, a: [], d: [] }      // a, d in dyn_zeitverlauf
                } else fe.s0 = (el[h.element] as CSpring).s[h.index]
            })
            statik = zv_ausgangszustand(true)
        }
    } finally {
        matprop_flag = 0
        for (const f of alt) f()
        for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive) el[ie].reset_element()
    }
    return statik
}

//---------------------------------------------------------------------------------------------------------------
function zv_endsystem(zst: TBauZustand): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 6b: Eigenformen und Zeitverlauf mit dem System am Ende der Kette des Ausgangszustands. Stäbe nach ihrem
    // Status, Lager mit Bauphase gesetzt (starr) bzw. nicht da, Gelenke mit Bauphase geschlossen (steife Feder wie in
    // der Statik) bzw. offen. Gleichungen ohne aktives Element und die starren Richtungen gesetzter Lager fallen heraus,
    // die übrigen werden neu durchnummeriert (Knoten und Elemente). Der Zustand bleibt nach der Rechnung (Grafik).
    const nst = Math.min(nelem_Balken, zst.stab.length)
    for (let ie = 0; ie < nst; ie++) if (zst.stab[ie] !== 0) el[ie].isActive = false
    for (let ie = 0; ie < nst; ie++) {
        for (const g of (el[ie] as any).bau_gelenke ?? []) {
            const zu = zst.gelenk.get(ie + ',' + g.i)
            if (zu !== undefined) { g.zu_ist = zu; g.s_ref = 0.0 }
        }
    }
    const weg = new Array(neq).fill(true)
    for (const [n, gesetzt] of zst.lager) {
        const ief = node[n].spring_index
        if (ief >= 0 && el[ief]) el[ief].isActive = gesetzt
        for (let j = 0; j < 3; j++) if (node[n].starr_aus[j] && !gesetzt) zv_lager_weg.add(3 * n + j)
    }
    for (let ie = 0; ie < nelemTotal; ie++) {
        if (!el[ie].isActive) continue
        for (let j = 0; j < el[ie].neqeG; j++) { const l = el[ie].lm[j]; if (l >= 0) weg[l] = false }
    }
    for (const [n, gesetzt] of zst.lager) {
        if (gesetzt) for (let j = 0; j < 3; j++) if (node[n].starr_aus[j] && node[n].L[j] >= 0) weg[node[n].L[j]] = true
    }
    const neu = new Array(neq).fill(-1)
    let n_neu = 0
    for (let i = 0; i < neq; i++) if (!weg[i]) neu[i] = n_neu++
    for (let n = 0; n < nnodesTotal; n++) for (let j = 0; j < 3; j++) if (node[n].L[j] >= 0) node[n].L[j] = neu[node[n].L[j]]
    for (let ie = 0; ie < nelemTotal; ie++) {
        const lm = el[ie].lm
        for (let j = 0; j < lm.length; j++) if (lm[j] >= 0) lm[j] = neu[lm[j]]
    }
    neq = n_neu
    return neu          // alte Gleichung -> neue (-1 = weggefallen)
}

//---------------------------------------------------------------------------------------------------------------
type TErdbebenSicherung = { neu: number[], neq: number, L: number[][], lm: number[][], aktiv: boolean[] }

//---------------------------------------------------------------------------------------------------------------
function erdbeben_endsystem_setzen(): TErdbebenSicherung | null {
    //-----------------------------------------------------------------------------------------------------------
    // „statisch + Erdbeben“ mit Bauablauf: Eigenwerte, Ersatzkräfte und multimodales Verfahren mit dem System am Ende
    // des Bauablaufs (nach allen Bauphasen B1 … Bn). Stäbe, die ausgebaut werden, fehlen; Lager mit Bauphase sind
    // gesetzt (starr) oder fehlen; Gelenke mit Bauphase haben schon den Endzustand (bau_gelenk_anfang(false)).
    // Wie zv_endsystem beim Zeitverlauf, aber vor der Statik: die Nummerierung wird gesichert und danach wieder
    // hergestellt (erdbeben_endsystem_zurueck). null = kein Bauablauf, nichts zu ändern.
    if (!hat_bauphasen(nkombinationen)) return null
    const nst = Math.min(nelem_Balken, bau_ein_el.length)
    const imEnde = (ein: number, aus: number) => {
        let aktiv = ein < 0
        for (let k = 0; k < nbau_r; k++) {
            if (ein === k) aktiv = true
            if (aus === k) aktiv = false
        }
        return aktiv
    }
    const stab: number[] = []
    for (let ie = 0; ie < nst; ie++) stab.push(el[ie].isActive && !imEnde(bau_ein_el[ie], bau_aus_el[ie]) ? 2 : 0)
    const lager = new Map<number, boolean>()
    for (let n = 0; n < nnodesTotal; n++) {
        const ein = bau_lager_ein[n] ?? -1, aus = bau_lager_aus[n] ?? -1
        if ((ein >= 0 || aus >= 0) && node[n].spring_index >= 0) lager.set(n, imEnde(ein, aus))
    }
    if (!stab.some((s) => s !== 0) && lager.size === 0) return null
    const sich: TErdbebenSicherung = {
        neu: [], neq: neq,
        L: node.slice(0, nnodesTotal).map((k) => k.L.slice()),
        lm: el.map((e: any) => (e.lm as number[]).slice()),
        aktiv: el.map((e: any) => e.isActive as boolean),
    }
    zv_lager_weg = new Set<number>()
    sich.neu = zv_endsystem({ stab, lager, gelenk: new Map(), ausgang: -1, gestaffelt: false })
    return sich
}

//---------------------------------------------------------------------------------------------------------------
function erdbeben_endsystem_zurueck(sich: TErdbebenSicherung) {
    //-----------------------------------------------------------------------------------------------------------
    // Nummerierung und Elementzustand für die Statik wiederherstellen; Eigenformen, Massenmatrix für den Ausdruck und
    // Einflussvektoren auf die volle Nummerierung erweitern (weggefallene Gleichungen = 0)
    const { neu } = sich
    const voll = (v: number[]) => Array.from({ length: sich.neq }, (_, i) => neu[i] >= 0 ? v[neu[i]] ?? 0.0 : 0.0)
    eigenform_dyn = eigenform_dyn.map(voll)
    dyn_Mr = { ...dyn_Mr, x: voll(dyn_Mr.x), z: voll(dyn_Mr.z), rx: voll(dyn_Mr.rx), rz: voll(dyn_Mr.rz) }
    if (print_mass.length > 0) {
        const pm = print_mass
        print_mass = Array.from({ length: sich.neq }, (_, i) =>
            Array.from({ length: sich.neq }, (_, j) => neu[i] >= 0 && neu[j] >= 0 ? pm[neu[i]][neu[j]] ?? 0.0 : 0.0))
    }
    for (let n = 0; n < sich.L.length; n++) sich.L[n].forEach((v, j) => { node[n].L[j] = v })     // an Ort und Stelle
    el.forEach((e: any, ie: number) => { sich.lm[ie].forEach((v, j) => { e.lm[j] = v }); e.isActive = sich.aktiv[ie] })
    neq = sich.neq
}

//---------------------------------------------------------------------------------------------------------------
let dyn_Mr: { x: number[], z: number[], rx: number[], rz: number[], mx: number, mz: number } = { x: [], z: [], rx: [], rz: [], mx: 0, mz: 0 }

//---------------------------------------------------------------------------------------------------------------
function einfluss_Mr() {
    //-----------------------------------------------------------------------------------------------------------
    // Lastvektoren der Bodenbewegung in x bzw. z: das ganze System verschiebt sich starr um 1 (Lager eingeschlossen),
    // b = M_ff r_f + M_fs 1 auf den freien Gleichungen. r = Einheitsverschiebung der Knoten in globaler Richtung, bei
    // gedrehten Lagern auf die Knotenrichtungen projiziert, Verdrehungen 0, Gelenk-Freiheitsgrade mit der lokalen
    // Verschiebung des Stabendes, innere Freiheitsgrade 0. Die Elemente bringen M_e r_e mit, auch für ihre gehaltenen
    // Freiheitsgrade; ohne diesen Anteil würde z. B. ein Stab, der ein ganzes Feld überspannt, nicht angeregt.
    // Knotenmassen sind diagonal und brauchen nur die freien Freiheitsgrade (Massen auf gehaltenen Freiheitsgraden
    // gehen mit dem Boden). mx, mz = Gesamtmasse in x bzw. z, rx, rz = Einflussvektoren der freien Freiheitsgrade.
    const bx = new Array(neq).fill(0.0), bz = new Array(neq).fill(0.0)
    const rx = new Array(neq).fill(0.0), rz = new Array(neq).fill(0.0)
    let mx = 0.0, mz = 0.0
    for (let i = 0; i < nnodesTotal; i++) {
        const L0 = node[i].L[0], L1 = node[i].L[1]
        if (L0 >= 0) { rx[L0] = node[i].co; rz[L0] = -node[i].si }
        if (L1 >= 0) { rx[L1] = node[i].si; rz[L1] = node[i].co }
    }
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        if (!el[ielem].isActive) continue
        mx += el[ielem].addiere_masse_starrkoerper(1.0, 0.0, bx)
        mz += el[ielem].addiere_masse_starrkoerper(0.0, 1.0, bz)
    }
    for (let i = 0; i < nnodalMass; i++) {
        const k = nodalmass[i].node
        for (let j = 0; j < 2; j++) {
            const ieq = node[k].L[j]
            if (ieq < 0) continue
            bx[ieq] += nodalmass[i].mass * rx[ieq]
            bz[ieq] += nodalmass[i].mass * rz[ieq]
            mx += nodalmass[i].mass * rx[ieq] ** 2
            mz += nodalmass[i].mass * rz[ieq] ** 2
        }
    }
    for (let k = 0; k < lastmasse_knoten.length; k++) {     // Knotenmassen aus Lasten (Stufe 7)
        const m = lastmasse_knoten[k]
        if (!(m > 0.0)) continue
        for (let j = 0; j < 2; j++) {
            const ieq = node[k].L[j]
            if (ieq < 0) continue
            bx[ieq] += m * rx[ieq]
            bz[ieq] += m * rz[ieq]
            mx += m * rx[ieq] ** 2
            mz += m * rz[ieq] ** 2
        }
    }
    return { x: bx, z: bz, rx: rx, rz: rz, mx: mx, mz: mz }
}

//---------------------------------------------------------------------------------------------------------------
function max_eigenform(phi: number[], n: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Maßstab einer Eigenform für die Grafik: größte Knotenverschiebung (ohne Verdrehungen und ohne die inneren
    // Freiheitsgrade des Schichtenstabes, das sind Beiwerte der Blasenfunktionen), dazu die größte Verschiebung im
    // Schichtenstab. Bewegen sich nur Verdrehungen (z. B. ein Element zwischen zwei Lagern), alle Freiheitsgrade.
    let m = 0.0
    for (let i = 0; i < nnodesTotal; i++) {
        for (let j = 0; j < 2; j++) {
            const ieq = node[i].L[j]
            if (ieq >= 0) m = Math.max(m, Math.abs(phi[ieq]))
        }
    }
    const d: number[] = []
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        const e = el[ielem]
        if (!e.isActive || !(e.anzahl_innere_fg?.() > 0)) continue
        e.get_edispL_dyn_eigenform(d, n, phi)
        m = Math.max(m, e.max_uw_innen(d))
    }
    if (m === 0.0) for (let i = 0; i < neq; i++) m = Math.max(m, Math.abs(phi[i]))
    return m
}

//---------------------------------------------------------------------------------------------------------------
function dyn_modal_rechnen(mass: number[][]): number[][] {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5c: Eigenformen normieren (m_n = 1 oder größte Verschiebung = +1), generalisierte Massen,
    // Lastvektoren der Bodenbewegung b_x, b_z = M_ff r_f + M_fs 1 (einfluss_Mr), L_n = phi^T b,
    // Gesamtmasse (Bezug der Prozente) und erreichbare Masse b^T M_ff^-1 b (= Summe über alle Eigenformen).
    // Rückgabe: M phi_n je Eigenform (für die Anfangswerte des Zeitverlaufs)
    const nm = dyn_neigv
    const matvec = (v: number[]) => {
        const w = new Array(neq).fill(0.0)
        for (let i = 0; i < neq; i++) {
            let s = 0.0
            const zeile = mass[i]
            for (let j = 0; j < neq; j++) s += zeile[j] * v[j]
            w[i] = s
        }
        return w
    }
    const dot = (a: number[], b: number[]) => { let s = 0.0; for (let i = 0; i < neq; i++) s += a[i] * b[i]; return s }

    dyn_Mr = einfluss_Mr()
    const bx = dyn_Mr.x, bz = dyn_Mr.z

    const Mphi: number[][] = []
    const m: number[] = [], Lx: number[] = [], Lz: number[] = []
    for (let n = 0; n < nm; n++) {
        const phi = eigenform_dyn[n]
        let Mp = matvec(phi)
        let mn = dot(phi, Mp)
        let s = 1.0
        if (zeitverlauf.normierung === 'max') {
            let ieq_max = -1
            for (let i = 0; i < nnodesTotal; i++) {
                for (let j = 0; j < 2; j++) {
                    const ieq = node[i].L[j]
                    if (ieq >= 0 && (ieq_max < 0 || Math.abs(phi[ieq]) > Math.abs(phi[ieq_max]) * (1.0 + 1e-9))) ieq_max = ieq
                }
            }
            if (ieq_max >= 0 && phi[ieq_max] !== 0.0) s = 1.0 / phi[ieq_max]
        } else if (mn > 0.0) {
            s = 1.0 / Math.sqrt(mn)
            // Vorzeichen: größte Verschiebung positiv (unabhängig vom Eigenlöser)
            let ieq_max = -1
            for (let i = 0; i < nnodesTotal; i++) {
                for (let j = 0; j < 2; j++) {
                    const ieq = node[i].L[j]
                    if (ieq >= 0 && (ieq_max < 0 || Math.abs(phi[ieq]) > Math.abs(phi[ieq_max]) * (1.0 + 1e-9))) ieq_max = ieq
                }
            }
            if (ieq_max >= 0 && phi[ieq_max] < 0.0) s = -s
        }
        for (let i = 0; i < neq; i++) { phi[i] *= s; Mp[i] *= s }
        mn *= s * s
        Mphi.push(Mp)
        m.push(mn)
        Lx.push(dot(phi, bx))
        Lz.push(dot(phi, bz))

        maxValue_dyn_eigenform[n] = max_eigenform(phi, n)
        for (let i = 0; i < nnodes; i++) {
            for (let j = 0; j < 3; j++) {
                const ieq = node[i].L[j]
                const w = ieq === -1 ? 0.0 : phi[ieq]
                eigenform_print.set(i, j, n, Math.abs(w) <= 1e-9 * maxValue_dyn_eigenform[n] ? 0.0 : w)   // ohne Rundungsreste
            }
        }
    }
    // mit allen Eigenformen erreichbare Masse b^T M^-1 b (bei singulärer Masse ersatzweise r^T b); kleiner als die
    // Gesamtmasse, weil ein Teil der Stabmasse an den Lagern unmittelbar mit dem Boden geht
    const erreichbar = (b: number[], r: number[]) => {
        const a = mass.map((zeile) => zeile.slice()), x = b.slice()
        return gauss(neq, a, x) === 0 ? dot(b, x) : dot(b, r)
    }
    set_dyn_modal({
        m: m, Lx: Lx, Lz: Lz, Mtot_x: dyn_Mr.mx, Mtot_z: dyn_Mr.mz,
        Mall_x: erreichbar(bx, dyn_Mr.rx), Mall_z: erreichbar(bz, dyn_Mr.rz)
    })
    return Mphi
}

//---------------------------------------------------------------------------------------------------------------
function lastvektor_lastfall(iLastfall: number): { R: number[], mit_verformung: boolean } {
    //-----------------------------------------------------------------------------------------------------------
    // rechte Seite eines Lastfalls wie in der statischen Rechnung Th. I. O. (Knoten- und Elementlasten);
    // vorgegebene Knotenverformungen (Art 8) werden nicht berücksichtigt
    const R = new Array(neq).fill(0.0)
    let mit_verformung = false
    for (let ieload = 0; ieload < neloads; ieload++) {
        if (eload[ieload].lf !== iLastfall) continue
        if (eload[ieload].art === 8) { mit_verformung = true; continue }
        const ielem = eload[ieload].element
        if (ielem >= nelem_Balken + nelem_koppelfedern || !el[ielem].isActive) continue
        el[ielem].berechneElementlasten(ieload)
        for (let j = 0; j < el[ielem].neqeG; j++) {
            const lmj = el[ielem].lm[j]
            if (lmj >= 0) R[lmj] -= eload[ieload].el_r[j]
        }
    }
    for (let i = 0; i < nloads; i++) {
        if (load[i].lf !== iLastfall) continue
        for (let j = 0; j < 3; j++) {
            const lmj = node[load[i].node].L[j]
            if (lmj >= 0) R[lmj] += load[i].p[j]
        }
    }
    return { R: R, mit_verformung: mit_verformung }
}

//---------------------------------------------------------------------------------------------------------------
type TZVNL = { federn: TNLFeder[], herkunft: { art: 'gelenk' | 'knoten', element: number, index: number, kennlinie: string }[] }
function zv_nl_federn(): TZVNL {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5d: nichtlineare Federn für den Zeitverlauf (nur bei „Materialeigenschaften nichtlinear“):
    // Federgelenke der Stäbe und Knotenfedern. Das System (K, Eigenformen) ist in der Dynamik linear mit der
    // Anfangssteigung c aufgestellt, die Elemente haben deshalb lineare Federgesetze. Für den Zeitverlauf
    // bekommt jede Feder hier ein eigenes nichtlineares Gesetz aus ihrer Kennlinie (mit Ausfall bei Knotenfedern).
    // Starre Lager mit Ausfall bleiben starr (Hinweis in cad_rechnen).
    const federn: TNLFeder[] = []
    const herkunft: { art: 'gelenk' | 'knoten', element: number, index: number, kennlinie: string }[] = []
    if (matprop_zv === 0) return { federn, herkunft }
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        if (!el[ielem].isActive) continue
        if (el[ielem] instanceof CTimoshenko_beam) {
            const e = el[ielem] as CTimoshenko_beam
            e.gelenkfedern.forEach((f, index) => {
                const kl = get_federkennlinie(f.name)
                if (!kl) return
                const gesetz = erzeuge_federgesetz(kl, true)
                if (gesetz.ist_linear()) return
                federn.push({
                    name: el_name(ielem) + ' ' + ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me'][f.i], art: (['N', 'V', 'M'] as const)[f.i % 3],
                    ieq: e.lm.slice(0, e.neqeG), b: f.b.slice(), c: f.c, gesetz: gesetz, sigma: f.sigma
                })
                herkunft.push({ art: 'gelenk', element: ielem, index: index, kennlinie: f.name })
            })
        } else if (el[ielem] instanceof CSpring) {
            const e = el[ielem] as CSpring
            const k = [e.kx, e.kz, e.kphi]
            for (let j = 0; j < 3; j++) {
                if (e.lm[j] < 0 || !(k[j] > 0.0)) continue
                const kl = e.kennlinie[j] ? get_federkennlinie(e.kennlinie[j]) : null
                let gesetz: Federgesetz = kl ? erzeuge_federgesetz(kl, true) : new FederLinear(k[j])
                if (e.ausfall[j] !== 0) gesetz = new FederAusfall(gesetz, e.ausfall[j])
                if (gesetz.ist_linear()) continue
                federn.push({
                    name: msg(str`Knoten ${e.nod + 1}`) + ' ' + ["x'", "z'", 'φ'][j], art: j === 2 ? 'M' : 'N',
                    ieq: [e.lm[j]], b: [1.0], c: k[j], gesetz: gesetz, sigma: 1.0
                })
                herkunft.push({ art: 'knoten', element: ielem, index: j, kennlinie: e.kennlinie[j] })
            }
        }
    }
    return { federn, herkunft }
}

//---------------------------------------------------------------------------------------------------------------
function zv_normalkraft_kopplung(nl: TZVNL) {
    //-----------------------------------------------------------------------------------------------------------
    // M-N-Interaktion im Zeitverlauf (Stufe 5d): Normalkraft am Federgelenk als lineare Funktion der
    // Verschiebungen (relativ zum Ausgangszustand) und der Pseudokräfte der Federn im selben Stab:
    // N = N0 + a·u + Σ d_k r_k. a aus Einheitsverschiebungen der Freiheitsgrade des Stabs (K·u ohne Elementlasten),
    // d wie die Stabendkräfte der Pseudokraft-Koordinaten in dyn_zeitverlauf. N0 aus dem Ausgangszustand.
    if (!R_internal || R_internal.length !== neq) R_internal = new Array(neq).fill(0.0)
    const pseudo_fl = (e: CTimoshenko_beam, b: number[]) =>
        [0, 1, 2, 3, 4, 5].map((i) => { let w = 0.0; for (let j = 0; j < e.neqe; j++) w += e.TfG2L[i][j] * b[j]; return i < 3 ? -w : w })
    nl.federn.forEach((fe, j) => {
        const h = nl.herkunft[j]
        if (h.art !== 'gelenk' || !fe.gesetz.setze_normalkraft) { fe.normalkraft = undefined; return }
        const e = el[h.element] as CTimoshenko_beam
        const f = e.gelenkfedern[h.index]
        const c = f.i < 3 ? 0 : 3                                   // Na bzw. Ne
        const a = new Array(neq).fill(0.0)
        const einheit = new Array(neq).fill(0.0)
        for (let k = 0; k < e.neqeG; k++) {
            const ieq = e.lm[k]
            if (ieq < 0 || a[ieq] !== 0.0) continue
            einheit[ieq] = 1.0
            const F = e.berechneInterneKraefte(h.element, 0, 0, einheit, true) as number[]
            a[ieq] = F[c]
            einheit[ieq] = 0.0
        }
        const d = nl.federn.map((_, kk) => {
            const hk = nl.herkunft[kk]
            return hk.art === 'gelenk' && hk.element === h.element ? pseudo_fl(e, e.gelenkfedern[hk.index].b)[c] : 0.0
        })
        fe.normalkraft = { N0: fe.normalkraft?.N0 ?? 0.0, a: a, d: d }
    })
}

//---------------------------------------------------------------------------------------------------------------
function zv_gelagert(k: number, j: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    return node[k].L_org[j] !== 0 && !zv_lager_weg.has(3 * k + j)
}

//---------------------------------------------------------------------------------------------------------------
function form_stabendgroessen(phi: number[]): number[][] {
    //-----------------------------------------------------------------------------------------------------------
    // Stabendgrößen [Element][Na, Va, Ma, Ne, Ve, Me] für die Verschiebungsform phi (ohne Elementlasten, Federn
    // linear mit c); die Lagerkräfte stehen danach in lagerkraft (lager_aus_lagerkraft)
    const nst = nelem_Balken
    for (let i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)
    const FL: number[][] = Array.from({ length: nst }, () => [0, 0, 0, 0, 0, 0])
    const federkraft = new Map<number, number[]>()
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        if (!el[ielem].isActive) continue
        const F = el[ielem].berechneInterneKraefte(ielem, 0, 0, phi, true) as number[]
        if (ielem < nst) {
            if (el[ielem].neqe === 4) FL[ielem] = [F[0], F[1], 0.0, F[2], F[3], 0.0]
            else FL[ielem] = [F[0], F[1], F[2], F[3], F[4], F[5]]
        }
        if (ielem >= nelem_Balken + nelem_koppelfedern) federkraft.set(ielem, [F[0], F[1], F[2]])
        el[ielem].berechneLagerkraefte()
    }
    for (const [iFeder, F] of federkraft) {
        const nodi = el[iFeder].nod
        for (let j = 0; j < 3; j++) if (node[nodi].L_org[j] > 1) lagerkraft[nodi][j] = F[j]
    }
    return FL
}

//---------------------------------------------------------------------------------------------------------------
function lager_aus_lagerkraft(): { RL: number[][], vx: number, vz: number } {
    //-----------------------------------------------------------------------------------------------------------
    // Lagerkräfte [Knoten][Ax', Az', My] der gelagerten Richtungen und ihre Summen in globaler x- und z-Richtung
    const RL: number[][] = []
    let vx = 0.0, vz = 0.0
    for (let k = 0; k < nnodes; k++) {
        const r = [0, 1, 2].map((j) => zv_gelagert(k, j) ? lagerkraft[k][j] : 0.0)
        RL.push(r)
        vx += node[k].co * r[0] + node[k].si * r[1]
        vz += -node[k].si * r[0] + node[k].co * r[1]
    }
    return { RL, vx, vz }
}

// Anteile je Eigenform des multimodalen Verfahrens (as_multimodal_formen), für die Hüllkurven nach der Statik;
// z nur mit Vertikalkomponente
type TMMAnteile = { FLm: number[][][], nf: number, rho: number[][] | null }
let mm_anteile: { x: TMMAnteile, z: TMMAnteile | null } | null = null

//---------------------------------------------------------------------------------------------------------------
function as_multimodal_formen() {
    //-----------------------------------------------------------------------------------------------------------
    // Antwortspektrum Schritt 3: multimodales Verfahren in x (multimodal.ts), auf Wunsch dazu die Vertikal-
    // komponente z. Je beteiligter Eigenform die Größen für q_n (Verschiebungen, Stabendgrößen, Lagerkräfte), dann
    // je Größe SRSS bzw. CQC, mit z dann die Richtungen kombiniert (EN 4.3.3.5).
    // Läuft vor der Statik: die Elemente haben dann noch die lineare Steifigkeit aus dyn_eigenwert (Th. I. O.),
    // auch wenn die Statik nach Th. II. O. bzw. nichtlinear rechnet.
    mm_anteile = null
    const dm = dyn_modal
    mm_erg = keineKonvergenzErreicht_eigv || !dm ? null : multimodal_vorbereiten({
        omega: dyn_omega, Lx: dm.Lx, m: dm.m, Mtot: dm.Mtot_x, Mall: dm.Mall_x
    }, 'x')
    const e = mm_erg
    if (!e || e.fehler || !dm) return
    const formen = e.formen.filter((f) => f.q !== 0.0)
    const rho = e.rho ? formen.map((fi) => formen.map((fj) => e.rho![fi.n][fj.n])) : null
    // Verschiebungen, Stockwerke und θ aus den Eigenformen selbst (nur x); bei 0,1 < θ_max ≤ 0,2 alle Größen
    // E aus x × 1/(1 − θ_max). Kräfte je Eigenform K φ_n q_n (= ω² M φ_n q_n, Trägheitskräfte) für V_tot
    const Kphi = (phi: number[]) => Array.from({ length: neq }, (_, i) => { let s = 0.0; const z = stm[i]; for (let j = 0; j < neq; j++) s += z[j] * phi[j]; return s })
    e.verschiebung = verschiebung_rechnen(vs_knoten(), formen.map((f) => vs_ux(eigenform_dyn[f.n], f.q)), (w) => ueberlagern(w, rho),
        formen.map((f) => vs_ux(Kphi(eigenform_dyn[f.n]), f.q)), vs_gewicht(),
        { T: formen.map((f) => f.T), Sd: formen.map((f) => f.Sd), T1: e.formen.reduce((b, f) => f.meff > b.meff ? f : b, e.formen[0]).T })
    const ax = mm_komponente(e, e.verschiebung.faktor)
    let az: TMMAnteile | null = null
    if (antwortspektrum.modal_vertikal) {
        const ez = multimodal_vorbereiten({ omega: dyn_omega, Lx: dm.Lz, m: dm.m, Mtot: dm.Mtot_z, Mall: dm.Mall_z }, 'z')
        e.z = ez
        if (ez && !ez.fehler) {
            az = mm_komponente(ez, 1.0)
            // e enthält danach die kombinierten Werte, e.ex die aus x allein
            const art = antwortspektrum.modal_kombination
            e.kombination = art
            e.ex = { knoten: e.knoten, lager: e.lager, stab: e.stab, huelle: [], Vx: e.Vx, Vz: e.Vz }
            const K = (x: number, z: number) => richtungen_kombinieren(x, z, art)
            e.knoten = e.knoten.map((k, i) => k.map((x, j) => K(x, ez.knoten[i][j])))
            e.lager = e.lager.map((l, i) => l.map((x, j) => x === null ? null : K(x, ez.lager[i][j] ?? 0.0)))
            e.stab = e.stab.map((st, i) => st.map((x, j) => K(x, ez.stab[i][j])))
            e.Vx = K(e.Vx, ez.Vx); e.Vz = K(e.Vz, ez.Vz)
        }
    }
    mm_anteile = { x: ax, z: az }
}

//---------------------------------------------------------------------------------------------------------------
function mm_komponente(e: TMMErgebnis, fak: number): TMMAnteile {
    //-----------------------------------------------------------------------------------------------------------
    // Werte einer Richtung (x oder z): Anteile je Eigenform q_n · fak, dann SRSS bzw. CQC je Größe
    const nst = nelem_Balken
    const formen = e.formen.filter((f) => f.q !== 0.0)
    const nf = formen.length
    const rho = e.rho ? formen.map((fi) => formen.map((fj) => e.rho![fi.n][fj.n])) : null
    R_internal = new Array(neq).fill(0.0)
    const FLm: number[][][] = [], RLm: number[][][] = [], Vxm: number[] = [], Vzm: number[] = []
    for (const f of formen) {
        const FL = form_stabendgroessen(eigenform_dyn[f.n])
        const { RL, vx, vz } = lager_aus_lagerkraft()
        FLm.push(FL.map((r) => r.map((w) => w * f.q * fak))); RLm.push(RL.map((r) => r.map((w) => w * f.q * fak)))
        Vxm.push(vx * f.q * fak); Vzm.push(vz * f.q * fak)
    }
    const v = new Array(nf).fill(0.0)
    const E = (wert: (k: number) => number) => { for (let k = 0; k < nf; k++) v[k] = wert(k); return ueberlagern(v, rho) }
    e.knoten = Array.from({ length: nnodes }, (_, i) => [0, 1, 2].map((j) => {
        const ieq = node[i].L[j]
        return ieq < 0 ? 0.0 : E((k) => eigenform_dyn[formen[k].n][ieq] * formen[k].q * fak)
    }))
    e.lager = Array.from({ length: nnodes }, (_, i) => [0, 1, 2].map((j) => zv_gelagert(i, j) ? E((k) => RLm[k][i][j]) : null))
    e.stab = Array.from({ length: nst }, (_, ie) => [0, 1, 2, 3, 4, 5].map((c) => el[ie].isActive ? E((k) => FLm[k][ie][c]) : 0.0))
    e.Vx = E((k) => Vxm[k]); e.Vz = E((k) => Vzm[k])
    return { FLm, nf, rho }
}

//---------------------------------------------------------------------------------------------------------------
function vs_knoten(): TVsKnoten[] {
    //-----------------------------------------------------------------------------------------------------------
    // Knoten für Verschiebungen und Stockwerke (stockwerk.ts); gelagert wie beim Ersatzkraftverfahren
    return node.slice(0, nnodesTotal).map((k, i) => ({
        x: k.x, z: k.z, system: !!fe_knoten_ort[i] && 'cad' in fe_knoten_ort[i],
        gelagert: k.L_org[0] === 1 || k.L_org[1] === 1 || k.L_org[2] === 1 || k.kx > 0 || k.kz > 0 || k.kphi > 0
    }))
}

//---------------------------------------------------------------------------------------------------------------
function vs_gewicht(): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Gewichtskraft je Knoten [kN] für P_tot: Masse in z wie m_i beim Ersatzkraftverfahren (r_zᵀ (M r_z) auf den
    // Freiheitsgraden des Knotens) mal g = 10 m/s² (wie die Massen aus Lasten, lastmassen.ts)
    const bz = dyn_Mr.z, rz = dyn_Mr.rz
    return node.slice(0, nnodesTotal).map((k) => {
        let m = 0.0
        for (let j = 0; j < 2; j++) { const L = k.L[j]; if (L >= 0) m += rz[L] * bz[L] }
        return 10.0 * m
    })
}

//---------------------------------------------------------------------------------------------------------------
function vs_ux(d: number[], faktor: number): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Verschiebung in globaler x-Richtung je Knoten aus dem Vektor d auf den Gleichungen (gedrehte Lager: Projektion)
    return node.slice(0, nnodesTotal).map((k) => {
        const L0 = k.L[0], L1 = k.L[1]
        return faktor * ((L0 >= 0 ? d[L0] * k.co : 0.0) + (L1 >= 0 ? d[L1] * k.si : 0.0))
    })
}

//---------------------------------------------------------------------------------------------------------------
function as_multimodal_huelle(statik: TZVStatik | null) {
    //-----------------------------------------------------------------------------------------------------------
    // Antwortspektrum Schritt 3, nach der Statik: Schnittgrößen entlang der Stäbe an den Stellen der Hüllkurve.
    // Anteil je Eigenform linear zwischen den Stabenden (wie beim Zeitverlauf); mit Vertikalkomponente je Stelle
    // die Richtungen kombiniert. Der Grundzustand wird nur mitgegeben (max/min = stat ± E).
    const e = mm_erg
    const a = mm_anteile
    if (!e || e.fehler || !a) return
    e.statik = statik
    const E_an = (an: TMMAnteile) => {
        const v = new Array(an.nf).fill(0.0)
        return (ie: number, xi_: number, c: number) => {
            for (let k = 0; k < an.nf; k++) v[k] = (1.0 - xi_) * an.FLm[k][ie][c] + xi_ * an.FLm[k][ie][c + 3]
            return ueberlagern(v, an.rho)
        }
    }
    const Ex = E_an(a.x), Ez = a.z ? E_an(a.z) : null
    const art = antwortspektrum.modal_kombination
    e.huelle = []
    const hx: TMMHuelle[] = [], hz: TMMHuelle[] = []
    for (let ie = 0; ie < nelem_Balken; ie++) {
        if (!el[ie].isActive) { e.huelle.push({ x: [], E: [], stat: null }); hx.push({ x: [], E: [], stat: null }); hz.push({ x: [], E: [], stat: null }); continue }
        const sl = el[ie].sl
        let xs: number[], stat: number[][] | null = null
        if (statik) {
            const zeilen = sg_zeilen(el[ie], statik.lf_index, true, false)
            xs = zeilen.map((zl) => zl.x)
            stat = zeilen.map((zl) => [zl.N, zl.V, zl.M])
        } else {
            const n = Math.max(1, el[ie].nTeilungen - 1)
            xs = Array.from({ length: n + 1 }, (_, k) => sl * k / n)
        }
        const xi = xs.map((x) => sl > 0.0 ? Math.min(Math.max(x / sl, 0.0), 1.0) : 0.0)
        const wx = xi.map((t) => [0, 1, 2].map((c) => Ex(ie, t, c)))
        if (Ez) {
            const wz = xi.map((t) => [0, 1, 2].map((c) => Ez(ie, t, c)))
            hx.push({ x: xs, E: wx, stat }); hz.push({ x: xs, E: wz, stat })
            e.huelle.push({ x: xs, E: wx.map((w, p) => w.map((x, c) => richtungen_kombinieren(x, wz[p][c], art))), stat })
        } else e.huelle.push({ x: xs, E: wx, stat })
    }
    if (Ez && e.ex && e.z) { e.ex.huelle = hx; e.z.huelle = hz }
}

//---------------------------------------------------------------------------------------------------------------
async function erdbeben_vorab(stiff: number[][]): Promise<string | null> {
    //-----------------------------------------------------------------------------------------------------------
    // Berechnungsart „statisch + Erdbeben“, vor der Statik: Eigenwerte (linear, Th. I. O.), Ersatzkraftverfahren
    // mit Lastfall E und die Anteile je Eigenform des multimodalen Verfahrens.
    // Rückgabe: Meldung zum Lastfall E; null = die Lasten des Lastfalls E haben sich geändert, rechnen() rechnet
    // noch einmal (die Eingabe ist schon gelesen).
    erdbeben_endsystem_text = ''
    const sich = erdbeben_endsystem_setzen()
    dyn_el_aus = sich ? sich.aktiv.map((a, ie) => a && !el[ie].isActive) : []
    try {
        if (sich) erdbeben_endsystem_text = msg('Eigenwerte und Antwortspektrum mit dem System am Ende des Bauablaufs: ausgebaute Stäbe und entfernte Lager fehlen, Lager mit Bauphase sind sonst starr')
        return await erdbeben_vorab_rechnen(stiff)
    } finally {
        if (sich) erdbeben_endsystem_zurueck(sich)
    }
}

//---------------------------------------------------------------------------------------------------------------
async function erdbeben_vorab_rechnen(stiff: number[][]): Promise<string | null> {
    //-----------------------------------------------------------------------------------------------------------
    const mass_matrix = Array.from(Array(neq), () => new Array(neq).fill(0.0));
    dyn_eigenwert(stiff, mass_matrix);
    dyn_modal_rechnen(mass_matrix);

    // Ersatzkraftverfahren: T_1 = 2 √u (EN Gl. 4.9, NA.D.2): Verschiebungen unter den Gewichtskräften g · M r_x in
    // x, g = 10 m/s² wie bei den Massen aus Wichte und Lasten (lastmassen.ts), damit die Kräfte die eingegebenen
    // Gewichte sind. stm ist die lineare Steifigkeitsmatrix aus dyn_eigenwert.
    let meldung = ''
    if (antwortspektrum.ersatz_aktiv) {
        let u_g: number[] | undefined = undefined
        if (antwortspektrum.ersatz_T1_art === 'u') {
            const K = stm.map((zeile) => zeile.slice(0, neq)), f = dyn_Mr.x.map((b) => 10.0 * b)
            if (gauss(neq, K, f) === 0) u_g = f
        }
        ersatz_erg = keineKonvergenzErreicht_eigv ? null : ersatzkraft_rechnen({
            omega: dyn_omega, phi: eigenform_dyn, Lx: dyn_modal!.Lx, m: dyn_modal!.m, bx: dyn_Mr.x, rx: dyn_Mr.rx, u_g,
            knoten: node.slice(0, nnodesTotal).map((k) => ({
                x: k.x, z: k.z, L: k.L,
                gelagert: k.L_org[0] === 1 || k.L_org[1] === 1 || k.L_org[2] === 1 || k.kx > 0 || k.kz > 0 || k.kphi > 0
            })),
        })
        if (ersatz_erg && !ersatz_erg.fehler) {
            // d_e aus den Ersatzkräften: K⁻¹ F (lineare Steifigkeit, System der Eigenwerte), dann d_s und Stockwerke
            const K = stm.map((zeile) => zeile.slice(0, neq)), f = new Array(neq).fill(0.0)
            for (const z of ersatz_erg.zeilen) {
                const k = node[z.knoten], L0 = k.L[0], L1 = k.L[1]
                if (L0 >= 0) f[L0] += z.F * k.co
                if (L1 >= 0) f[L1] += z.F * k.si
            }
            // θ aus den Ersatzkräften selbst; Lastfall E bekommt dann F · 1/(1 − θ_max) (lastfall_E_anlegen)
            const Fx = vs_ux(f, 1.0)          // vor gauss: f ist hier noch die Kraft, danach d_e
            ersatz_erg.verschiebung = gauss(neq, K, f) === 0
                ? verschiebung_rechnen(vs_knoten(), [vs_ux(f, 1.0)], (v) => Math.abs(v[0]), [Fx], vs_gewicht(),
                    { T: [ersatz_erg.T1], Sd: [ersatz_erg.Sd], T1: ersatz_erg.T1 })
                : null
            const r = await lastfall_E_anlegen(ersatz_erg)
            if (r.geaendert && !erdbeben_wiederholung) {
                erdbeben_meldung_vorlauf = r.meldung
                return null
            }
            meldung = erdbeben_meldung_vorlauf || r.meldung
        }
    }
    erdbeben_meldung_vorlauf = ''

    as_multimodal_formen()
    return meldung
}

//---------------------------------------------------------------------------------------------------------------
async function erdbeben_nachlauf(newDiv: HTMLDivElement, meldung: string) {
    //-----------------------------------------------------------------------------------------------------------
    // Berechnungsart „statisch + Erdbeben“, nach der Statik: Ausgabe der Eigenwerte, des Ersatzkraftverfahrens
    // und des multimodalen Verfahrens mit dem Grundzustand (bei Th. II. O. bzw. nichtlinear aus der Kette)
    if (erdbeben_endsystem_text) write(erdbeben_endsystem_text)
    dyn_ausgabe(newDiv)

    if (ersatz_erg) {
        ausgabe_ersatzkraft(newDiv, ersatz_erg, meldung)
        if (!ersatz_erg.fehler) ausgabe_verschiebung(newDiv, ersatz_erg.verschiebung, msg('Ersatzkraftverfahren: Verschiebungen und Stockwerksverschiebung'))
        write(msg('Ersatzkraftverfahren') + ': ' + (ersatz_erg.fehler || 'F_b = ' + myFormat(ersatz_erg.Fb, 2, 3) + ' kN. ' + meldung))
    }

    let as_statik: TZVStatik | null = null
    const am = antwortspektrum
    if (mm_erg && !mm_erg.fehler && am.modal_grund_art !== 'keiner') {
        const art = am.modal_grund_art
        const anzahl = art === 'lastfall' ? nlastfaelle : art === 'bauablauf' ? nbau_r : nkombinationen - nbau_r
        const name = zv_ausgang_name(art, am.modal_grund_nr)
        // Th. II. O., nichtlinear sowie Bauablauf bzw. Kriechen (bauphasen_erzwungen setzt matprop_flag): die
        // Kombinationen laufen über die Kette, es gibt nur Ergebnisse je Kombination bzw. Bauphase; der Grundzustand
        // ist dann das Ergebnis der Kombination bzw. Bauphase selbst. E bleibt linear nach Th. I. O.
        const kette = THIIO_flag !== 0 || matprop_flag !== 0
        if (!(am.modal_grund_nr >= 1 && am.modal_grund_nr <= anzahl)) {
            write(msg(str`Antwortspektrum: den Grundzustand ${name} gibt es nicht, gerechnet ohne Grundzustand`))
        } else if (kette && art === 'lastfall') {
            write(msg('Antwortspektrum: bei Theorie II. Ordnung, nichtlinearen Materialeigenschaften oder Bauablauf ist der Grundzustand eine Kombination oder das Ende einer Bauphase, kein Lastfall; gerechnet ohne Grundzustand'))
        } else if (kette) {
            as_statik = grundzustand_kette(art === 'bauablauf' ? am.modal_grund_nr : nbau_r + am.modal_grund_nr, name)
            if (THIIO_flag !== 0 || !bauphasen_erzwungen)
                write(msg('Antwortspektrum: Grundzustand nach Theorie II. Ordnung bzw. nichtlinear, E linear nach Theorie I. Ordnung; max/min = Grundzustand ± E ist eine Näherung (P-Δ für E über den Beiwert θ, EN 1998-1, 4.4.2.2)'))
        } else {
            as_statik = zv_ausgangszustand(false, art, am.modal_grund_nr)
        }
    }
    as_multimodal_huelle(as_statik)
    const mm = mm_erg as TMMErgebnis | null
    if (mm) {
        ausgabe_multimodal(newDiv)
        write(msg('Multimodales Antwortspektrumverfahren') + ': ' + (mm.fehler || 'E(ΣA_x) = ' + myFormat(mm.Vx, 2, 3) + ' kN'))
    }
    antwortspektrum_anzeige_aktualisieren()
}

//---------------------------------------------------------------------------------------------------------------
function dyn_zeitverlauf(stiff: number[][], mass: number[][], Mphi: number[][], statik: TZVStatik | null, nl: TZVNL) {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5c: linearer Zeitverlauf durch modale Superposition. Je Eigenform
    //   q'' + 2 xi omega q' + omega² q = (phi^T P f(t) - L_x a_gx(t) - L_z a_gz(t)) / m_n
    // exakt nach Nigam-Jennings (Anregung linear zwischen den Zeitschritten), Anfangswerte aus der statischen
    // Anfangsverformung u0: q_n(0) = phi_n^T M u0 / m_n. Schnittgrößen und Lagerkräfte als Summe der modalen
    // Werte (aus K phi_n) mal q_n(t).
    const z = zeitverlauf
    const modal = dyn_modal!
    const nm = dyn_neigv
    const omega = dyn_omega.slice(0, nm)
    const phi = eigenform_dyn

    const dt = z.dt
    const nt = Math.round(z.dauer / dt) + 1
    if (!(dt > 0) || !(nt >= 2) || nt > 1000001) {
        write(msg('Zeitverlauf: Zeitschritt bzw. Dauer ungültig (höchstens 1 000 000 Zeitschritte)'))
        return
    }
    const t = new Float64Array(nt)
    for (let i = 0; i < nt; i++) t[i] = i * dt

    const xi = daempfung_werte(z, omega)
    for (let n = 0; n < nm; n++) {
        if (!(omega[n] > 0.0)) { write(msg(str`Zeitverlauf: Eigenform ${n + 1} hat keine positive Eigenkreisfrequenz`)); return }
        if (!(xi[n] >= 0.0 && xi[n] < 1.0)) {
            write(msg(str`Zeitverlauf: der Dämpfungsgrad der Eigenform ${n + 1} muss zwischen 0 und 100 % liegen (ist ${myFormat(xi[n] * 100.0, 1, 2)} %)`))
            return
        }
    }

    // Bodenbewegung
    let agx: Float64Array | null = null, agz: Float64Array | null = null
    let ugx: Float64Array | null = null, ugz: Float64Array | null = null
    if (z.boden === 'generator') {
        const w = zeitfunktion_werte(z.boden_f, t)
        if (z.boden_richtung === 0) agx = w; else agz = w
    } else if (z.boden === 'datei') {
        const a = z.akzelerogramm
        if (a.ax.length > 0) agx = interpolieren(a.t, a.ax, t, z.faktor)
        if (a.az.length > 0) agz = interpolieren(a.t, a.az, t, z.faktor)
        if (a.ux.length > 0) ugx = interpolieren(a.t, a.ux, t, z.faktor, true)
        if (a.uz.length > 0) ugz = interpolieren(a.t, a.uz, t, z.faktor, true)
        if (a.t.length >= 2) {
            let dt_min = Infinity
            for (let i = 1; i < a.t.length; i++) dt_min = Math.min(dt_min, a.t[i] - a.t[i - 1])
            if (dt > dt_min * (1.0 + 1e-6)) write(msg(str`Hinweis Zeitverlauf: der Zeitschritt ${dt} s ist größer als der Abtastschritt der Aufzeichnung (${myFormat(dt_min, 3, 5)} s), Spitzen der Bodenbeschleunigung gehen verloren`))
        }
        if (agx === null && agz === null) write(msg('Hinweis Zeitverlauf: in der Aufzeichnung ist keine Bodenbeschleunigung zugeordnet'))
    }

    // Kraftanregung
    let P: number[] | null = null, f: Float64Array | null = null
    if (z.kraft_lf > 0) {
        const lv = lastvektor_lastfall(z.kraft_lf)
        if (lv.mit_verformung) write(msg(str`Hinweis Zeitverlauf: vorgegebene Knotenverformungen in Lastfall ${z.kraft_lf} werden nicht berücksichtigt`))
        P = lv.R
        f = zeitfunktion_werte(z.kraft_f, t)
    }

    // Anfangsverformung (Ausschwingen)
    let u0_vek: number[] | null = null
    const q0 = new Array(nm).fill(0.0)
    let anfang: { stat: number, modal: number, knoten: number, richtung: number } | null = null
    if (ausschwingen_aktiv(z)) {
        let u0: number[]
        if (z.anfang_lf > 0) {
            const lv = lastvektor_lastfall(z.anfang_lf)
            if (lv.mit_verformung) write(msg(str`Hinweis Zeitverlauf: vorgegebene Knotenverformungen in Lastfall ${z.anfang_lf} werden nicht berücksichtigt`))
            u0 = lv.R
        } else {
            // ohne Lastfall: Einheitskraft (bzw. -moment) am Knoten in der gewählten Richtung, unten skaliert
            const ieq = zv_index.anfang >= 0 ? node[zv_index.anfang].L[z.anfang_richtung] : -1
            if (ieq < 0) {
                write(msg('Zeitverlauf: am gewählten Knoten ist die Anfangsverformung in dieser Richtung gehalten'))
                return
            }
            u0 = new Array(neq).fill(0.0)
            u0[ieq] = 1.0
        }
        const K = stiff.map((zeile) => zeile.slice())
        if (gauss(neq, K, u0) !== 0) {
            write(msg('Zeitverlauf: die Anfangsverformung lässt sich nicht berechnen (Steifigkeitsmatrix singulär)'))
            return
        }
        let k_ref = -1, j_ref = 0
        if (zv_index.anfang >= 0) {
            k_ref = zv_index.anfang; j_ref = z.anfang_richtung
            const ieq = node[k_ref].L[j_ref]
            if (z.anfang_wert !== 0.0) {
                if (ieq < 0 || u0[ieq] === 0.0) {
                    write(msg('Zeitverlauf: am gewählten Knoten ist die Anfangsverformung in dieser Richtung null bzw. gehalten, sie lässt sich nicht skalieren'))
                    return
                }
                const s = z.anfang_wert / 1000.0 / u0[ieq]
                for (let i = 0; i < neq; i++) u0[i] *= s
            }
        } else if (zv_index.kontroll >= 0) {
            k_ref = zv_index.kontroll; j_ref = z.kontroll_richtung
        } else {
            let best = 0.0
            for (let k = 0; k < nnodes; k++) for (let j = 0; j < 2; j++) {
                const ieq = node[k].L[j]
                if (ieq >= 0 && Math.abs(u0[ieq]) > best) { best = Math.abs(u0[ieq]); k_ref = k; j_ref = j }
            }
        }
        for (let n = 0; n < nm; n++) {
            let s = 0.0
            for (let i = 0; i < neq; i++) s += Mphi[n][i] * u0[i]
            q0[n] = s / modal.m[n]
        }
        if (k_ref >= 0) {
            const ieq = node[k_ref].L[j_ref]
            let um = 0.0
            if (ieq >= 0) for (let n = 0; n < nm; n++) um += phi[n][ieq] * q0[n]
            anfang = { stat: ieq >= 0 ? u0[ieq] : 0.0, modal: um, knoten: k_ref, richtung: j_ref }
        }
        u0_vek = u0
    }

    // System und Verfahren (Entwurf: System / Verfahren / Lösung getrennt, weitere Verfahren später)
    // Lastvektoren der Bodenbewegung b = M_ff r_f + M_fs 1 aus dyn_modal_rechnen (einfluss_Mr)
    const sys: TDynSystem = {
        neq: neq, M: mass, K: stiff, eigen: { phi: phi.slice(0, nm), omega: omega, m: modal.m.slice(0, nm) },
        daempfung: (om: number[]) => daempfung_werte(z, om),
        F: P, f: f, Mrx: agx ? dyn_Mr.x : null, agx: agx, Mrz: agz ? dyn_Mr.z : null, agz: agz,
        u0: u0_vek, u_stat: null, federn: nl.federn      // Ausgangszustand nichtlinear: s0 je Feder
    }
    zv_normalkraft_kopplung(nl)
    const zustand_anfang = nl.federn.map((fe) => statik?.nichtlinear ? (fe.gesetz.zustand?.() ?? '') : '')
    const stat_feder = nl.federn.map((fe) => statik?.nichtlinear && fe.s0 !== undefined
        ? { s: fe.sigma * fe.s0, F: fe.gesetz.kraft(fe.sigma * fe.s0) } : null)
    const verfahren: Zeitintegrator = new ModalNJ()
    const loes = verfahren.rechnen(sys, t)
    if (typeof loes === 'string') {
        write(msg('Zeitverlauf: nicht gerechnet') + ' (' + loes + ')')
        return
    }

    // Koordinaten: Ansatzvektoren, dann je Feder die Pseudokraft (Form ohne Verschiebung, wirkt als b in der Feder)
    const nb = loes.formen.length
    const q: Float64Array[] = [...loes.q, ...loes.r]
    const formen: number[][] = [...loes.formen, ...nl.federn.map(() => new Array(neq).fill(0.0))]
    const nk = q.length
    if (anfang) {
        const ieq = node[anfang.knoten].L[anfang.richtung]
        let um = 0.0
        if (ieq >= 0) for (let n = 0; n < nk; n++) um += formen[n][ieq] * q[n][0]
        anfang.modal = um
    }

    // Stabendgrößen und Lagerkräfte je Koordinate für den Wert 1 (ohne Elementlasten, Federn linear mit c)
    R_internal = new Array(neq).fill(0.0)
    const nst = nelem_Balken
    const FLm: number[][][] = []                  // [n][Element][6]
    const RLm: number[][][] = []                  // [n][Knoten][3]
    const Vxm: number[] = [], Vzm: number[] = []
    const gelagert = zv_gelagert
    for (let n = 0; n < nk; n++) {
        let FL: number[][]
        if (n < nb) {
            FL = form_stabendgroessen(formen[n])
        } else {
            for (let i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)
            FL = Array.from({ length: nst }, () => [0, 0, 0, 0, 0, 0])
            // Pseudokraft 1 in der Feder: innere Kraft b im Element bzw. Federkraft 1 am Knoten
            const h = nl.herkunft[n - nb]
            if (h.art === 'gelenk') {
                const e = el[h.element] as CTimoshenko_beam
                const b = e.gelenkfedern[h.index].b
                const fl = [0, 1, 2, 3, 4, 5].map((i) => { let w = 0.0; for (let j = 0; j < e.neqe; j++) w += e.TfG2L[i][j] * b[j]; return i < 3 ? -w : w })
                FL[h.element] = fl
                for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) lagerkraft[e.nod[i]][j] -= b[3 * i + j]
            } else {
                const nodi = (el[h.element] as CSpring).nod
                if (node[nodi].L_org[h.index] > 1) lagerkraft[nodi][h.index] = 1.0
            }
        }
        const { RL, vx, vz } = lager_aus_lagerkraft()
        FLm.push(FL); RLm.push(RL); Vxm.push(vx); Vzm.push(vz)
    }

    // statischer Ausgangszustand: wird zu allen Werten addiert (linear, exakt)
    const st_k = (k: number, j: number) => statik ? statik.knoten[k][j] : 0.0
    const st_s = (e: number, c: number) => statik ? statik.stab[e][c] : 0.0
    const st_l = (k: number, j: number) => statik ? statik.lager[k][j] : 0.0
    let vx_stat = 0.0, vz_stat = 0.0
    if (statik) {
        for (let k = 0; k < nnodes; k++) {
            const r = [0, 1, 2].map((j) => gelagert(k, j) ? statik.lager[k][j] : 0.0)
            vx_stat += node[k].co * r[0] + node[k].si * r[1]
            vz_stat += -node[k].si * r[0] + node[k].co * r[1]
        }
    }

    // Überlagerung und Extremwerte
    const knoten: TExtrem[][] = Array.from({ length: nnodes }, () => [extrem_neu(), extrem_neu(), extrem_neu()])
    const lager: (TExtrem | null)[][] = Array.from({ length: nnodes }, (_, k) => [0, 1, 2].map((j) => gelagert(k, j) ? extrem_neu() : null))
    const stab: TExtrem[][] = Array.from({ length: nst }, () => [0, 1, 2, 3, 4, 5].map(() => extrem_neu()))
    const Vx = new Float64Array(nt), Vz = new Float64Array(nt)
    const u = new Float64Array(neq)
    const qi = new Float64Array(nk)
    for (let i = 0; i < nt; i++) {
        const ti = t[i]
        for (let n = 0; n < nk; n++) qi[n] = q[n][i]
        u.fill(0.0)
        for (let n = 0; n < nk; n++) {
            const qn = qi[n], ph = formen[n]
            if (qn !== 0.0) for (let e = 0; e < neq; e++) u[e] += ph[e] * qn
        }
        for (let k = 0; k < nnodes; k++) {
            for (let j = 0; j < 3; j++) {
                const ieq = node[k].L[j]
                extrem_dazu(knoten[k][j], (ieq >= 0 ? u[ieq] : 0.0) + st_k(k, j), ti)
                const lg = lager[k][j]
                if (lg) {
                    let s = st_l(k, j)
                    for (let n = 0; n < nk; n++) s += RLm[n][k][j] * qi[n]
                    extrem_dazu(lg, s, ti)
                }
            }
        }
        for (let e = 0; e < nst; e++) {
            if (!el[e].isActive) continue
            for (let c = 0; c < 6; c++) {
                let s = st_s(e, c)
                for (let n = 0; n < nk; n++) s += FLm[n][e][c] * qi[n]
                extrem_dazu(stab[e][c], s, ti)
            }
        }
        let vx = vx_stat, vz = vz_stat
        for (let n = 0; n < nk; n++) { vx += Vxm[n] * qi[n]; vz += Vzm[n] * qi[n] }
        Vx[i] = vx; Vz[i] = vz
    }

    // Kontrollknoten: angegeben oder die größte Verschiebung
    let kk = zv_index.kontroll, kr = z.kontroll_richtung
    if (kk < 0) {
        let best = -1.0
        for (let k = 0; k < nnodes; k++) for (let j = 0; j < 2; j++) {
            const w = Math.max(Math.abs(knoten[k][j].max), Math.abs(knoten[k][j].min))
            if (w > best * (1.0 + 1e-9)) { best = w; kk = k; kr = j }
        }
    }
    const u_k = new Float64Array(nt)
    if (kk >= 0) u_k.fill(st_k(kk, kr))
    const ieq_k = kk >= 0 ? node[kk].L[kr] : -1
    if (ieq_k >= 0) {
        for (let n = 0; n < nk; n++) {
            const ph = formen[n][ieq_k], qn = q[n]
            for (let i = 0; i < nt; i++) u_k[i] += ph * qn[i]
        }
    }

    // Hüllkurven der Schnittgrößen entlang der Balken: an den Stellen der statischen Zustandslinie (mit
    // Ausgangszustand inkl. der Extremstellen aus Elementlasten) max/min über t von statisch + dynamisch; der
    // dynamische Anteil verläuft zwischen den Stabenden linear (Massen in den Knoten), die Hülle aber nicht, weil
    // die Endwerte nicht gleichzeitig extrem sind
    const huelle: TZVHuelle[] = []
    {
        const fa = [new Float64Array(nt), new Float64Array(nt), new Float64Array(nt)]       // N, V, M am Anfang
        const fe = [new Float64Array(nt), new Float64Array(nt), new Float64Array(nt)]       // am Ende
        for (let e = 0; e < nst; e++) {
            if (!el[e].isActive) { huelle.push({ x: [], werte: [] }); continue }
            const sl = el[e].sl
            let xs: number[], stat: number[][]
            if (statik) {
                const zeilen = sg_zeilen(el[e], statik.lf_index, true, false)
                xs = zeilen.map((zl) => zl.x)
                stat = zeilen.map((zl) => [zl.N, zl.V, zl.M])
            } else {
                const n = Math.max(1, el[e].nTeilungen - 1)
                xs = Array.from({ length: n + 1 }, (_, k) => sl * k / n)
                stat = xs.map(() => [0.0, 0.0, 0.0])
            }
            for (let c = 0; c < 3; c++) {
                fa[c].fill(0.0); fe[c].fill(0.0)
                for (let n = 0; n < nk; n++) {
                    const a = FLm[n][e][c], b = FLm[n][e][c + 3], qn = q[n]
                    if (a !== 0.0) for (let i = 0; i < nt; i++) fa[c][i] += a * qn[i]
                    if (b !== 0.0) for (let i = 0; i < nt; i++) fe[c][i] += b * qn[i]
                }
            }
            const werte: TExtrem[][] = []
            for (let p = 0; p < xs.length; p++) {
                const xi_ = sl > 0.0 ? Math.min(Math.max(xs[p] / sl, 0.0), 1.0) : 0.0
                const w: TExtrem[] = []
                for (let c = 0; c < 3; c++) {
                    const ex = extrem_neu(), s0 = stat[p][c], A = fa[c], E = fe[c]
                    for (let i = 0; i < nt; i++) extrem_dazu(ex, s0 + (1.0 - xi_) * A[i] + xi_ * E[i], t[i])
                    w.push(ex)
                }
                werte.push(w)
            }
            huelle.push({ x: xs, werte: werte })
        }
    }

    // Bodenverschiebung in Richtung des Kontrollfreiheitsgrads (wie die Einflussvektoren r_x, r_z)
    let ug_k: Float64Array | null = null
    if (kk >= 0 && kr < 2 && (ugx || ugz)) {
        const co = node[kk].co, si = node[kk].si
        const cx = kr === 0 ? co : si, cz = kr === 0 ? -si : co
        ug_k = new Float64Array(nt)
        for (let i = 0; i < nt; i++) ug_k[i] = cx * (ugx ? ugx[i] : 0.0) + cz * (ugz ? ugz[i] : 0.0)
    }

    set_zv_erg({
        t: t, agx: agx, agz: agz, ugx: ugx, ugz: ugz, f: f, u_k: u_k, ug_k: ug_k, Vx: Vx, Vz: Vz,
        kontroll_knoten: kk, kontroll_richtung: kr,
        xi: nl.federn.length > 0 ? loes.xi.filter((_, n) => Number.isFinite(loes.omega[n])) : xi,
        knoten: knoten, lager: lager, stab: stab,
        anfang: anfang, tabelle_k: Math.max(1, Math.round(z.tabelle_k)),
        q: q, formen: formen, stab_modal: FLm, lager_modal: RLm, statik: statik, huelle: huelle,
        federn: nl.federn.map((fe, j) => {
            const s_ext = extrem_neu(), F_ext = extrem_neu()
            for (let i = 0; i < nt; i++) { extrem_dazu(s_ext, loes.s[j][i], t[i]); extrem_dazu(F_ext, loes.F[j][i], t[i]) }
            const Nj = loes.N[j]
            let N_ext: TExtrem | null = null
            if (Nj) { N_ext = extrem_neu(); for (let i = 0; i < nt; i++) extrem_dazu(N_ext, Nj[i], t[i]) }
            // dissipierte Arbeit: ∫F ds (Trapez über die Zeitschritte) minus die elastisch gespeicherte Energie
            // F²/(2c) am Ende gegenüber dem Anfang (Entlastung mit der Anfangssteigung c)
            const sj = loes.s[j], Fj = loes.F[j]
            let W = 0.0
            for (let i = 1; i < nt; i++) W += 0.5 * (Fj[i] + Fj[i - 1]) * (sj[i] - sj[i - 1])
            const E_hyst = W - (Fj[nt - 1] ** 2 - Fj[0] ** 2) / (2.0 * fe.c)
            const h = nl.herkunft[j]
            const ort: TZVFeder['ort'] = h.art === 'gelenk' ? { art: 'gelenk', element: h.element, i: (el[h.element] as CTimoshenko_beam).gelenkfedern[h.index].i }
                : { art: 'knoten', nod: (el[h.element] as CSpring).nod, richtung: h.index }
            return { name: fe.name, art: fe.art, kennlinie: nl.herkunft[j].kennlinie, s: loes.s[j], F: loes.F[j], s_ext: s_ext, F_ext: F_ext, N: Nj, N_ext: N_ext,
                Fy: loes.Fy[j], zustand: loes.zustand.index[j], zustand_liste: loes.zustand.liste, E_hyst: E_hyst, ort: ort, stat: stat_feder[j], zustand_anfang: zustand_anfang[j], zustand_ende: loes.zustand.liste[loes.zustand.index[j][nt - 1]] ?? '' }
        }),
        fna: nl.federn.length > 0 ? {
            verfahren: verfahren.name, n_eigen: loes.n_eigen, n_ansatz: nb, n_statisch: loes.n_statisch, teilschritte: loes.teilschritte,
            ereignisse: loes.ereignisse.map((e) => ({ t: e.t, stelle: nl.federn[e.feder].name, zustand: e.zustand })),
            xi_gekappt: loes.hinweise.includes('xi_gekappt')
        } : null
    })
}

//---------------------------------------------------------------------------------------------------------------
function eigenwertberechnung(iKomb: number, stiff: number[][], stiff_sig: number[][], u: number[], flag: number) {
    //---------------------------------------------------------------------------------------------------------------
    {

        let i: number, j: number, ielem: number

        for (i = 0; i < neq; i++) stiff[i].fill(0.0);
        for (i = 0; i < neq; i++) stiff_sig[i].fill(0.0);

        //R.fill(0.0);
        //u.fill(0.0);
        //const help = Array.from(Array(6), () => new Array(6));

        for (ielem = 0; ielem < nelemTotal; ielem++) {
            if (el[ielem].isActive) {
                // Schichtenstab nichtlinear, Art B: Tangente im erreichten Zustand ohne die Spannungssteifigkeit, die
                // steht in K_σ (α = 1 gibt die Tangente der Rechnung; α_cr = 1 am Höchstwert der Last-Weg-Kurve)
                const e = el[ielem]
                if (e instanceof CSchichtStab) e.berechneElementsteifigkeitsmatrix(0, true)
                else e.berechneElementsteifigkeitsmatrix(0);
                el[ielem].addiereElementsteifigkeitmatrix(stiff)

                el[ielem].berechneElementsteifigkeitsmatrix_Ksig();
                el[ielem].addiereElementsteifigkeitmatrix_ksig(stiff_sig)
            }
        }

        // Freiheitsgrade mit vorgegebener Knotenverformung (aus Lastfällen dieser Kombination) sind in der
        // statischen Rechnung festgehalten, also auch hier: sonst wären Knickfigur, alpha_cr und die daraus
        // bestimmte Schiefstellung die eines anderen Systems
        {
            const fest = new Set<number>()
            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].art !== 8) continue
                if (kombiTabelle[iKomb - 1][eload[ieload].lf - 1] === 0.0) continue
                for (let k = 0; k < 3; k++) if (eload[ieload].ieq0[k] >= 0) fest.add(eload[ieload].ieq0[k])
            }
            if (fest.size > 0) {
                let diag = 0.0
                for (i = 0; i < neq; i++) diag += Math.abs(stiff[i][i])
                diag = diag / neq || 1.0          // Größenordnung der Steifigkeiten, gut konditioniert
                for (const ieq of fest) {
                    for (i = 0; i < neq; i++) {
                        stiff[i][ieq] = stiff[ieq][i] = 0.0
                        stiff_sig[i][ieq] = stiff_sig[ieq][i] = 0.0
                    }
                    stiff[ieq][ieq] = diag
                }
            }
        }

        let kstiff_array = new Float64Array(neq * neq);
        let k = 0
        for (let ispalte = 0; ispalte < neq; ispalte++) {
            for (let izeile = 0; izeile < neq; izeile++) {
                kstiff_array[k] = stiff[izeile][ispalte];
                k++;
            }
        }
        //console.log("kstiff_array",kstiff_array)

        let kstiff_ptr = Module._malloc(kstiff_array.length * bytes_8);
        Module.HEAPF64.set(kstiff_array, kstiff_ptr / bytes_8);

        let kstiff_sig_array = new Float64Array(neq * neq);
        k = 0
        for (let ispalte = 0; ispalte < neq; ispalte++) {
            for (let izeile = 0; izeile < neq; izeile++) {
                kstiff_sig_array[k] = stiff_sig[izeile][ispalte];
                k++;
            }
        }
        let kstiff_sig_ptr = Module._malloc(kstiff_sig_array.length * bytes_8);
        Module.HEAPF64.set(kstiff_sig_array, kstiff_sig_ptr / bytes_8);

        let eigenform_ptr = Module._malloc(neq * neigv * bytes_8);
        let omega_ptr = Module._malloc(neigv * bytes_8);

        let status = 0;
        //console.log("eig_solver",eig_solver)
        if (eig_solver === 0) {
            console.log("c_gsl_eigenwert")
            status = c_gsl_eigenwert(kstiff_sig_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, neigv)
        } else if (eig_solver === 1) {
            console.log("c_simvektoriteration", neq, neigv, niter_neigv)
            status = c_simvektoriteration(kstiff_ptr, kstiff_sig_ptr, omega_ptr, eigenform_ptr, neq, neigv, niter_neigv);
        } else if (eig_solver === 2) {
            console.log("c_arpack_iteration", neq, neigv, niter_neigv)
            status = arpack_iteration(kstiff_ptr, kstiff_sig_ptr, omega_ptr, eigenform_ptr, neq, neigv, niter_neigv);
        }

        write(msg("Status der Eigenwertberechnung =") + " " + status)
        if (status !== 0) keineKonvergenzErreicht_eigv = true

        //c_simvektoriteration(kstiff_ptr, kstiff_sig_ptr, omega_ptr, eigenform_ptr, neq, neigv);

        let omega_array = new Float64Array(Module.HEAPF64.buffer, omega_ptr, neigv);
        //console.log("omega", omega_array[0], omega_array[1]);

        // Art B mit Schichtenstäben nichtlinear (nach der Rechnung): α_cr bezieht sich auf den erreichten Zustand,
        // α_cr < 1 heißt dann „hinter dem Höchstwert“ (unter Wegsteuerung zulässig), kein Fehler
        const art_b = flag === 1 && el.some((e: any, ie: number) => ie < nelemTotal && e.isActive && e instanceof CSchichtStab && e.karman())
        if (art_b) write(msg('α_cr im erreichten Zustand: Tangente ohne Spannungssteifigkeit, dazu α-fach K_σ aus den Normalkräften dieses Zustands'))
        for (i = 0; i < neigv; i++) {
            let alphaCr = omega_array[i] ** 2
            if ((alphaCr > 0.01) && (alphaCr < 1.0)) { if (art_b) alpha_cr_erreicht_unter_1 = true; else alpha_cr_2_low = true; }
            alpha_cr[iKomb - 1][i] = alphaCr
        }

        let eigenform_array = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * neigv);
        //console.log("eigenform_array", eigenform_array);

        if (flag === 0) {

            for (i = 0; i < neq; i++) u[i] = eigenform_array[i]

        } else {

            let disp = [3]
            let offset = 0
            for (let ieigv = 1; ieigv <= neigv; ieigv++) {

                for (i = 0; i < nnodes; i++) {                      // Ausgabe der Verschiebungen der einzelnen Knoten im gedrehten Koordinatensystem
                    for (j = 0; j < 3; j++) {
                        let ieq = node[i].L[j]
                        if (ieq === -1) {
                            disp[j] = 0
                        } else {
                            disp[j] = eigenform_array[ieq + offset]
                        }
                    }

                    for (j = 0; j < 3; j++) {
                        // console.log("eigenform_container_node[iKomb]", eigenform_container_node[iKomb-1])
                        eigenform_container_node[iKomb - 1].set(i + 1, j + 1, ieigv, disp[j])
                        if (Math.abs(disp[j]) > maxValue_eigv[iKomb - 1][ieigv - 1]) maxValue_eigv[iKomb - 1][ieigv - 1] = Math.abs(disp[j])
                    }
                }

                for (i = 0; i < neq; i++) {
                    eigenform_container_u[iKomb - 1].set(i, ieigv, eigenform_array[i + offset])
                }
                // Schichtenstab: größte Verschiebung im Element mit den inneren Freiheitsgraden (Maßstab der Grafik)
                for (let ielem = 0; ielem < nelemTotal; ielem++) {
                    const e = el[ielem]
                    if (!e.isActive || !(e.anzahl_innere_fg?.() > 0)) continue
                    const d: number[] = []
                    e.get_edispL_eigenform(d, iKomb, ieigv)
                    maxValue_eigv[iKomb - 1][ieigv - 1] = Math.max(maxValue_eigv[iKomb - 1][ieigv - 1], e.max_uw_innen(d))
                }
                offset = offset + neq
                console.log(" maxValue_eigv[iKomb - 1][ieigv-1] = ", maxValue_eigv[iKomb - 1][ieigv - 1])
            }
        }

        Module._free(kstiff_ptr);
        Module._free(kstiff_sig_ptr);
        Module._free(eigenform_ptr);
        Module._free(omega_ptr);
    }

}


//---------------------------------------------------------------------------------------------------------------
function cholesky_solve_equation(stiff: number[][], R: number[]) {
    //---------------------------------------------------------------------------------------------------------------
    {
        let error = 0

        if (equation_solver === 0) {

            //write('in cholesky')
            //write("c_cholesky_decomp= " + c_cholesky_decomp)
            // Module.onRuntimeInitialized = () => {
            //     write("Module.onRuntimeInitialized = " + Module.onRuntimeInitialized)
            // }
            //write("Module.onRuntimeInitialized = " + Module.onRuntimeInitialized)


            let kstiff_array = new Float64Array(neq * neq);
            let k = 0
            for (let ispalte = 0; ispalte < neq; ispalte++) {
                for (let izeile = 0; izeile < neq; izeile++) {
                    kstiff_array[k] = stiff[izeile][ispalte];
                    k++;
                }
            }
            let R_array = new Float64Array(neq);

            for (let i = 0; i < neq; i++) {
                R_array[i] = R[i];
            }

            let kstiff_ptr = Module._malloc(kstiff_array.length * bytes_8);
            Module.HEAPF64.set(kstiff_array, kstiff_ptr / bytes_8);

            let R_vector_ptr = Module._malloc(neq * bytes_8);
            Module.HEAPF64.set(R_array, R_vector_ptr / bytes_8);

            let L_matrix_ptr = Module._malloc(neq * neq * bytes_8);

            error = c_cholesky_decomp(kstiff_ptr, L_matrix_ptr, neq);

            if (error === 0) {
                c_cholesky_2(L_matrix_ptr, R_vector_ptr, neq);

                let U_array = new Float64Array(Module.HEAPF64.buffer, R_vector_ptr, neq);
                for (let i = 0; i < neq; i++) R[i] = U_array[i];
            }

            Module._free(kstiff_ptr);
            Module._free(L_matrix_ptr);
            Module._free(R_vector_ptr);
        }
        else {
            error = cholesky(stiff, R, neq, 1);
            if (error === 0) {
                let det = det_cholesky(stiff, neq)
                if (det_melden) write(msg('Determinante =') + ' ' + det)
                error = cholesky(stiff, R, neq, 2);
            }
        }
        return error;
    }
}

//--------------------------------------------------------------------------------------------
//------------------------------- K O M B I N A T I O N E N ---------------------------------
//--------------------------------------------------------------------------------------------

//---------------------------------------------------------------------------------------------------------------
function berechne_kombinationen() {
    //-----------------------------------------------------------------------------------------------------------

    console.log("++++   in berechne_kombinationen   ++++")

    let mom = 0.0
    let quer = 0.0
    let norm = 0.0
    let ug = 0.0
    let wg = 0.0
    let phi = 0.0
    let press = 0.0

    let delta = 0.0

    maxM_all = 0.0; maxV_all = 0.0; maxN_all = 0.0; maxdisp_all = 0.0; maxpress_all = 0.0

    //console.log("...", nkombinationen, nelem_Balken, nlastfaelle)

    for (let i = 0; i < 3; i++) max_S_kombi[i].fill(0.0);
    max_disp_kombi.fill(0.0)
    max_press_kombi.fill(0.0)

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {

        for (let ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
            if (el[ielem].isActive) {
                //console.log("nTeilungen", el[ielem].nTeilungen)
                for (let iteil = 0; iteil < el[ielem].nTeilungen; iteil++) {

                    mom = 0.0
                    quer = 0.0
                    norm = 0.0
                    ug = 0.0
                    wg = 0.0
                    phi = 0.0
                    press = 0.0

                    for (let iLastfall = 0; iLastfall < nlastfaelle; iLastfall++) {

                        mom += el[ielem].M_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        quer += el[ielem].V_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        norm += el[ielem].N_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        ug += el[ielem].u_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        wg += el[ielem].w_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        phi += el[ielem].phi_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        if (System === 0 && el[ielem].elTyp === 0) {
                            if (ielem < nelem_Balken) press += el[ielem].bettung_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall];
                        }
                        //console.log("mom...", iteil, iLastfall, mom, quer, norm)
                    }

                    maxM_all = Math.max(Math.abs(mom), maxM_all)
                    maxV_all = Math.max(Math.abs(quer), maxV_all)
                    maxN_all = Math.max(Math.abs(norm), maxN_all)
                    delta = Math.sqrt(ug * ug + wg * wg)
                    maxdisp_all = Math.max(Math.abs(delta), maxdisp_all)
                    maxpress_all = Math.max(Math.abs(press), maxpress_all)

                    el[ielem].M_komb[iKomb][iteil] = mom
                    el[ielem].V_komb[iKomb][iteil] = quer
                    el[ielem].N_komb[iKomb][iteil] = norm
                    el[ielem].u_komb[iKomb][iteil] = ug
                    el[ielem].w_komb[iKomb][iteil] = wg
                    el[ielem].phi_komb[iKomb][iteil] = phi
                    if (System === 0 && el[ielem].elTyp === 0) {
                        if (ielem < nelem_Balken) el[ielem].bettung_komb[iKomb][iteil] = press
                    }

                    max_S_kombi[0][iKomb] = Math.max(Math.abs(mom), max_S_kombi[0][iKomb])
                    max_S_kombi[1][iKomb] = Math.max(Math.abs(quer), max_S_kombi[1][iKomb])
                    max_S_kombi[2][iKomb] = Math.max(Math.abs(norm), max_S_kombi[2][iKomb])
                    max_disp_kombi[iKomb] = Math.max(Math.abs(delta), max_disp_kombi[iKomb])
                    max_press_kombi[iKomb] = Math.max(Math.abs(press), max_press_kombi[iKomb])
                }
            }
        }

        //console.log("max_S_kombi, iKomb=", iKomb, max_S_kombi[0][iKomb], max_S_kombi[1][iKomb], max_S_kombi[2][iKomb], max_disp_kombi[iKomb])
    }

    // starre Stabenden

    if (System === STABWERK) {

        for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {

            for (let ielem = 0; ielem < nelem_Balken; ielem++) {
                if (el[ielem].isActive && el[ielem].elTyp === 0) {
                    for (let iteil = 0; iteil < 2; iteil++) {
                        ug = 0.0
                        wg = 0.0
                        phi = 0.0
                        for (let iLastfall = 0; iLastfall < nlastfaelle; iLastfall++) {

                            ug += el[ielem].u_starr[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                            wg += el[ielem].w_starr[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                            phi += el[ielem].phi_starr[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall]
                        }
                        el[ielem].u_komb_starr[iKomb][iteil] = ug
                        el[ielem].w_komb_starr[iKomb][iteil] = wg
                        el[ielem].phi_komb_starr[iKomb][iteil] = phi
                    }
                }
            }
        }
    }

    //console.log("MAX_ALL", maxM_all, maxV_all, maxN_all, maxdisp_all, maxpress_all)


    // jetzt die Auflagerkombinationen

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {
        for (let inode = 0; inode < nnodes; inode++) {
            let Ax = 0.0
            let Az = 0.0
            let My = 0.0
            for (let iLastfall = 0; iLastfall < nlastfaelle; iLastfall++) {
                Ax += lagerkraefte._(inode, 0, iLastfall) * kombiTabelle[iKomb][iLastfall]
                Az += lagerkraefte._(inode, 1, iLastfall) * kombiTabelle[iKomb][iLastfall]
                My += lagerkraefte._(inode, 2, iLastfall) * kombiTabelle[iKomb][iLastfall]
            }
            lagerkraefte_kombi.set(inode, 0, iKomb, Ax);
            lagerkraefte_kombi.set(inode, 1, iKomb, Az);
            lagerkraefte_kombi.set(inode, 2, iKomb, My);

        }
    }


    // jetzt die Knotenverformungen

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {
        for (let inode = 1; inode <= nnodes; inode++) {
            let ux = 0.0
            let wz = 0.0
            let phi = 0.0
            for (let iLastfall = 0; iLastfall < nlastfaelle; iLastfall++) {
                ux += disp_print._(inode, 1, iLastfall + 1) * kombiTabelle[iKomb][iLastfall]
                wz += disp_print._(inode, 2, iLastfall + 1) * kombiTabelle[iKomb][iLastfall]
                phi += disp_print._(inode, 3, iLastfall + 1) * kombiTabelle[iKomb][iLastfall]
            }
            disp_print_kombi.set(inode, 1, iKomb + 1, ux);
            disp_print_kombi.set(inode, 2, iKomb + 1, wz);
            disp_print_kombi.set(inode, 3, iKomb + 1, phi);

        }
    }


}

//---------------------------------------------------------------------------------------------------------------
export function show_gleichungssystem(checked: boolean) {
    //-----------------------------------------------------------------------------------------------------------

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const elem_darstellen = shadow.getElementById('id_element_darstellen') as HTMLSelectElement;
        let draw_element = Number(elem_darstellen.value)
        // console.log("§§§§§§§§§§§§§§§ draw_element", draw_element)

        const eq_div = shadow.getElementById('id_gleichungssystem') as HTMLDivElement

        while (eq_div.hasChildNodes()) {  // alte Tabellen entfernen
            // @ts-ignore
            eq_div.removeChild(eq_div?.lastChild);
        }

        const elem_stiff_darstellen = shadow.getElementById('id_elementsteifigkeit') as HTMLSelectElement;

        while (elem_stiff_darstellen.hasChildNodes()) {  // alte Optionen entfernen
            // @ts-ignore
            elem_stiff_darstellen.removeChild(elem_stiff_darstellen?.lastChild);
        }

        if (checked) {
            console.log("show_gleichungssystem")

            let tag = document.createElement("p");
            let text = document.createTextNode("Elementsteifigkeitsmatrix");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg(str`Elementsteifigkeitsmatrix [k] im lokalen Koordinatensystem, nur Anteil Th. I. Ordnung, Einheit: kN und kNm, für Element ${+draw_element + 1}`) + "</b>"
            eq_div?.appendChild(tag);

            {
                const table = document.createElement('table');
                eq_div.appendChild(table);
                table.id = 'element_table';

                let thead = table.createTHead();
                //console.log('thead', thead);
                let row = thead.insertRow();
                for (let i = 0; i <= el[draw_element].neqe; i++) {
                    if (System === 0) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '';
                            else if (i === 1) th0.innerHTML = 'u<sub>a</sub>';
                            else if (i === 2) th0.innerHTML = 'w<sub>a</sub>';
                            else if (i === 3) th0.innerHTML = 'φ<sub>a</sub>';
                            else if (i === 4) th0.innerHTML = 'u<sub>e</sub>';
                            else if (i === 5) th0.innerHTML = 'w<sub>e</sub>';
                            else if (i === 6) th0.innerHTML = 'φ<sub>e</sub>';
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
                            //th0.setAttribute('title', 'Hilfe')
                            row.appendChild(th0);
                        }
                    } else {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '';
                            else if (i === 1) th0.innerHTML = 'u<sub>a</sub>';
                            else if (i === 2) th0.innerHTML = 'w<sub>a</sub>';
                            else if (i === 3) th0.innerHTML = 'u<sub>e</sub>';
                            else if (i === 4) th0.innerHTML = 'w<sub>e</sub>';
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
                            //th0.setAttribute('title', 'Hilfe')
                            row.appendChild(th0);
                        }
                    }
                }

                let tbody = table.createTBody();

                for (let iZeile = 1; iZeile <= el[draw_element].neqe; iZeile++) {
                    let newRow = tbody.insertRow(-1);

                    for (let iSpalte = 0; iSpalte <= el[draw_element].neqe; iSpalte++) {
                        let newCell, newText;

                        newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                        if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                        else newText = document.createTextNode(myFormat(el[draw_element].estm[iZeile - 1][iSpalte - 1], 0, 2));
                        newCell.style.textAlign = 'center';
                        //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                        newCell.style.padding = '5px';
                        newCell.style.margin = '0px';
                        if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                        newCell.appendChild(newText);
                    }
                }
            }

            if (stadyn > 0) {

                let tag = document.createElement("p");
                let text = document.createTextNode("Elementmassenmatrix");
                tag.appendChild(text);
                tag.innerHTML = "<b>" + msg(str`Elementmassenmatrix [m] im lokalen Koordinatensystem, Einheit: t und tm², für Element ${+draw_element + 1}`) + "</b>"
                eq_div?.appendChild(tag);

                {
                    const table = document.createElement('table');
                    eq_div.appendChild(table);
                    table.id = 'element_mass_table';

                    let thead = table.createTHead();
                    //console.log('thead', thead);
                    let row = thead.insertRow();
                    for (let i = 0; i <= el[draw_element].neqe; i++) {
                        if (System === 0) {
                            if (table.tHead) {
                                const th0 = table.tHead.appendChild(document.createElement('th'));
                                if (i === 0) th0.innerHTML = '';
                                else if (i === 1) th0.innerHTML = 'ü<sub>a</sub>';
                                else if (i === 2) th0.innerHTML = 'ẅ<sub>a</sub>';
                                else if (i === 3) th0.innerHTML = 'φ<sub>a</sub>';
                                else if (i === 4) th0.innerHTML = 'ü<sub>e</sub>';
                                else if (i === 5) th0.innerHTML = 'ẅ<sub>e</sub>';
                                else if (i === 6) th0.innerHTML = 'φ<sub>e</sub>';
                                th0.style.padding = '5px';
                                th0.style.margin = '0px';
                                th0.style.textAlign = 'center';
                                //th0.setAttribute('title', 'Hilfe')
                                row.appendChild(th0);
                            }
                        } else {
                            if (table.tHead) {
                                const th0 = table.tHead.appendChild(document.createElement('th'));
                                if (i === 0) th0.innerHTML = '';
                                else if (i === 1) th0.innerHTML = 'ü<sub>a</sub>';
                                else if (i === 2) th0.innerHTML = 'ẅ<sub>a</sub>';
                                else if (i === 3) th0.innerHTML = 'ü<sub>e</sub>';
                                else if (i === 4) th0.innerHTML = 'ẅ<sub>e</sub>';
                                th0.style.padding = '5px';
                                th0.style.margin = '0px';
                                th0.style.textAlign = 'center';
                                //th0.setAttribute('title', 'Hilfe')
                                row.appendChild(th0);
                            }
                        }
                    }

                    let tbody = table.createTBody();

                    for (let iZeile = 1; iZeile <= el[draw_element].neqe; iZeile++) {
                        let newRow = tbody.insertRow(-1);

                        for (let iSpalte = 0; iSpalte <= el[draw_element].neqe; iSpalte++) {
                            let newCell, newText;

                            newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                            if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                            else newText = document.createTextNode(myFormat(el[draw_element].emass[iZeile - 1][iSpalte - 1], 0, 4));
                            newCell.style.textAlign = 'center';
                            //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                            newCell.style.padding = '5px';
                            newCell.style.margin = '0px';
                            if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                            newCell.appendChild(newText);
                        }
                    }
                }
            }


            tag = document.createElement("p");
            text = document.createTextNode("Transformationsmatrix");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg(str`Transformationsmatrix T, von global nach lokal ( {u}=[T]∙{U} ) für Element ${+draw_element + 1}`) + "</b>"
            eq_div?.appendChild(tag);


            {
                const table = document.createElement('table');
                eq_div.appendChild(table);
                table.id = 'element_table';

                let thead = table.createTHead();
                //console.log('thead', thead);
                let row = thead.insertRow();
                for (let i = 0; i <= el[draw_element].neqeG; i++) {
                    if (table.tHead) {
                        const th0 = table.tHead.appendChild(document.createElement('th'));
                        if (i === 0) th0.innerHTML = 'lm';
                        else th0.innerHTML = String(+el[draw_element].lm[i - 1] + 1);
                        //th0.title = "Elementnummer"
                        th0.style.padding = '5px';
                        th0.style.margin = '0px';
                        th0.style.textAlign = 'center';
                        //th0.setAttribute('title', 'Hilfe')
                        row.appendChild(th0);
                    }
                }

                let tbody = table.createTBody();

                for (let iZeile = 1; iZeile <= el[draw_element].neqe; iZeile++) {
                    let newRow = tbody.insertRow(-1);

                    for (let iSpalte = 0; iSpalte <= el[draw_element].neqeG; iSpalte++) {
                        let newCell, newText;

                        newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                        if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                        else newText = document.createTextNode(myFormat(el[draw_element].transU[iZeile - 1][iSpalte - 1], 0, 2));
                        newCell.style.textAlign = 'center';
                        //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                        newCell.style.padding = '5px';
                        newCell.style.margin = '0px';
                        if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                        newCell.appendChild(newText);
                    }
                }

            }




            tag = document.createElement("p");
            text = document.createTextNode("Elementsteifigkeitsmatrix");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg("Elementsteifigkeitsmatrix") + " [k]<sub>G</sub>=[T]<sup>T</sup>∙[k]∙[T] " + msg(str`im globalen Koordinatensystem für Element ${+draw_element + 1}`) + "</b>"
            eq_div?.appendChild(tag);

            {
                const table = document.createElement('table');
                eq_div.appendChild(table);
                table.id = 'element_table';

                let thead = table.createTHead();
                //console.log('thead', thead);
                let row = thead.insertRow();
                for (let i = 0; i <= el[draw_element].neqeG; i++) {
                    if (table.tHead) {
                        const th0 = table.tHead.appendChild(document.createElement('th'));
                        if (i === 0) th0.innerHTML = 'lm';
                        else th0.innerHTML = String(+el[draw_element].lm[i - 1] + 1);
                        //th0.title = "Elementnummer"
                        th0.style.padding = '5px';
                        th0.style.margin = '0px';
                        th0.style.textAlign = 'center';
                        //th0.setAttribute('title', 'Hilfe')
                        row.appendChild(th0);
                    }
                }

                let tbody = table.createTBody();
                //      tbody.addEventListener('mousemove', this.POINTER_MOVE);

                for (let iZeile = 1; iZeile <= el[draw_element].neqeG; iZeile++) {
                    let newRow = tbody.insertRow(-1);

                    for (let iSpalte = 0; iSpalte <= el[draw_element].neqeG; iSpalte++) {
                        let newCell, newText;

                        newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                        if (iSpalte === 0) newText = document.createTextNode(String(+el[draw_element].lm[iZeile - 1] + 1));
                        else newText = document.createTextNode(myFormat(el[draw_element].estiffG[iZeile - 1][iSpalte - 1], 0, 2));
                        newCell.style.textAlign = 'center';
                        //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                        newCell.style.padding = '5px';
                        newCell.style.margin = '0px';
                        if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                        newCell.appendChild(newText);
                    }
                }

                for (let iZeile = 0; iZeile < el[draw_element].neqeG; iZeile++) {

                    let lmi = el[draw_element].lm[iZeile]
                    if (lmi >= 0) {
                        for (let iSpalte = 0; iSpalte < el[draw_element].neqeG; iSpalte++) {
                            let lmj = el[draw_element].lm[iSpalte]
                            if (lmj >= 0) {
                                let cell = table.rows[+iZeile + 1].cells[+iSpalte + 1]
                                //console.log("child", cell.innerText)
                                //cell.style.fontWeight = 'bold'
                                cell.style.color = 'blue'
                            }
                        }
                    }
                }

            }

            //                                                              Gesamtsteifigkeit

            //console.log("U_",U_)
            //console.log("R_",R_)

            if (stadyn !== 1) {

                tag = document.createElement("p");
                text = document.createTextNode("Gesamtsteifigkeitsmatrix");
                tag.appendChild(text);
                tag.innerHTML = "<b>" + msg("Gesamtsteifigkeitsbeziehung") + " [K]*{U}={R}</b>"
                eq_div?.appendChild(tag);

                {
                    const table = document.createElement('table');
                    eq_div.appendChild(table);
                    table.id = 'equation_table';

                    let thead = table.createTHead();
                    //console.log('thead', thead);
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq + 2; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[K]';
                            else if (i <= neq) th0.innerHTML = String(i);
                            else if (i === neq + 1) th0.innerHTML = '{U}';
                            else th0.innerHTML = '{R}';
                            //th0.title = "Elementnummer"
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
                            //th0.setAttribute('title', 'Hilfe')
                            row.appendChild(th0);
                        }
                    }

                    let tbody = table.createTBody();

                    for (let iZeile = 1; iZeile <= neq; iZeile++) {
                        let newRow = tbody.insertRow(-1);

                        for (let iSpalte = 0; iSpalte <= +neq + 2; iSpalte++) {
                            let newCell, newText;

                            newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                            if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                            else if (iSpalte <= neq) newText = document.createTextNode(myFormat(stm[iZeile - 1][iSpalte - 1], 0, 2));
                            else if (iSpalte === +neq + 1) newText = document.createTextNode(myFormat(U_[iZeile - 1], 0, 5));
                            else newText = document.createTextNode(myFormat(R_[iZeile - 1], 0, 3));
                            newCell.style.textAlign = 'center';
                            //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                            newCell.style.padding = '5px';
                            newCell.style.margin = '0px';
                            if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                            newCell.appendChild(newText);
                        }
                    }

                    for (let iZeile = 0; iZeile < el[draw_element].neqeG; iZeile++) {

                        let lmi = el[draw_element].lm[iZeile]
                        if (lmi >= 0) {
                            for (let iSpalte = 0; iSpalte < el[draw_element].neqeG; iSpalte++) {
                                let lmj = el[draw_element].lm[iSpalte]
                                if (lmj >= 0) {
                                    let cell = table.rows[+lmi + 1].cells[+lmj + 1]
                                    //console.log("child", cell.innerText)
                                    //cell.style.fontWeight = 'bold'
                                    cell.style.color = 'blue'
                                }
                            }
                        }
                    }
                }
            }
            else if (stadyn === 1) {   // Dynamik


                tag = document.createElement("p");
                text = document.createTextNode("Gesamtsteifigkeitsmatrix");
                tag.appendChild(text);
                tag.innerHTML = "<b>" + msg("Gesamtsteifigkeitsmatrix") + " [K]</b>"
                eq_div?.appendChild(tag);

                {
                    const table = document.createElement('table');
                    eq_div.appendChild(table);
                    table.id = 'equation_table';

                    let thead = table.createTHead();
                    //console.log('thead', thead);
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[K]';
                            else /*if (i <= neq)*/ th0.innerHTML = String(i);
                            // else if (i === neq + 1) th0.innerHTML = '{U}';
                            // else th0.innerHTML = '{R}';
                            //th0.title = "Elementnummer"
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
                            //th0.setAttribute('title', 'Hilfe')
                            row.appendChild(th0);
                        }
                    }

                    let tbody = table.createTBody();

                    for (let iZeile = 1; iZeile <= neq; iZeile++) {
                        let newRow = tbody.insertRow(-1);

                        for (let iSpalte = 0; iSpalte <= neq; iSpalte++) {
                            let newCell, newText;

                            newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                            if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                            else /*if (iSpalte <= neq)*/ newText = document.createTextNode(myFormat(stm[iZeile - 1][iSpalte - 1], 0, 2));
                            // else if (iSpalte === +neq + 1) newText = document.createTextNode(myFormat(U_[iZeile - 1], 0, 5));
                            // else newText = document.createTextNode(myFormat(R_[iZeile - 1], 0, 3));
                            newCell.style.textAlign = 'center';
                            //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                            newCell.style.padding = '5px';
                            newCell.style.margin = '0px';
                            if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                            newCell.appendChild(newText);
                        }
                    }

                    for (let iZeile = 0; iZeile < el[draw_element].neqeG; iZeile++) {

                        let lmi = el[draw_element].lm[iZeile]
                        if (lmi >= 0) {
                            for (let iSpalte = 0; iSpalte < el[draw_element].neqeG; iSpalte++) {
                                let lmj = el[draw_element].lm[iSpalte]
                                if (lmj >= 0) {
                                    let cell = table.rows[+lmi + 1].cells[+lmj + 1]
                                    //console.log("child", cell.innerText)
                                    //cell.style.fontWeight = 'bold'
                                    cell.style.color = 'blue'
                                }
                            }
                        }
                    }
                }


                tag = document.createElement("p");
                text = document.createTextNode("Gesamtmassenmatrix");
                tag.appendChild(text);
                tag.innerHTML = "<b>" + msg("Gesamtmassenmatrix") + " [M]</b>"
                eq_div?.appendChild(tag);

                {
                    const table = document.createElement('table');
                    eq_div.appendChild(table);
                    table.id = 'mass_equation_table';

                    let thead = table.createTHead();
                    //console.log('thead', thead);
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[M]';
                            else /*if (i <= neq)*/ th0.innerHTML = String(i);
                            // else if (i === neq + 1) th0.innerHTML = '{U}';
                            // else th0.innerHTML = '{R}';
                            //th0.title = "Elementnummer"
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
                            //th0.setAttribute('title', 'Hilfe')
                            row.appendChild(th0);
                        }
                    }

                    let tbody = table.createTBody();

                    for (let iZeile = 1; iZeile <= neq; iZeile++) {
                        let newRow = tbody.insertRow(-1);

                        for (let iSpalte = 0; iSpalte <= neq; iSpalte++) {
                            let newCell, newText;

                            newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                            if (iSpalte === 0) newText = document.createTextNode(String(iZeile));
                            else /*if (iSpalte <= neq)*/ newText = document.createTextNode(myFormat(print_mass[iZeile - 1][iSpalte - 1], 0, 4));
                            // else if (iSpalte === +neq + 1) newText = document.createTextNode(myFormat(U_[iZeile - 1], 0, 5));
                            // else newText = document.createTextNode(myFormat(R_[iZeile - 1], 0, 3));
                            newCell.style.textAlign = 'center';
                            //   >>> newCell.style.backgroundColor = color_table_in   //'#b3ae00'   //'rgb(150,180, 180)';
                            newCell.style.padding = '5px';
                            newCell.style.margin = '0px';
                            if (iZeile === iSpalte) newCell.style.fontWeight = 'bold'
                            newCell.appendChild(newText);
                        }
                    }

                    for (let iZeile = 0; iZeile < el[draw_element].neqeG; iZeile++) {

                        let lmi = el[draw_element].lm[iZeile]
                        if (lmi >= 0) {
                            for (let iSpalte = 0; iSpalte < el[draw_element].neqeG; iSpalte++) {
                                let lmj = el[draw_element].lm[iSpalte]
                                if (lmj >= 0) {
                                    let cell = table.rows[+lmi + 1].cells[+lmj + 1]
                                    //console.log("child", cell.innerText)
                                    //cell.style.fontWeight = 'bold'
                                    cell.style.color = 'blue'
                                }
                            }
                        }
                    }
                }

            }
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------------------
//-------------------- N  O  N  L  I  N  E  A  R  ---------------------------------------------------------------
//---------------------------------------------------------------------------------------------------------------
// Laststeigerung (Stufe 4): Kombinationen mit Ausgangszustand, Schritte mit Laststeuerung
//---------------------------------------------------------------------------------------------------------------

export interface TLastschritt {
    kombi: number                // Nummer der Kombination der Kette, deren Lasten gesteigert werden (1-basiert)
    lambda: number               // Faktor auf deren Lasten
    u: number                    // Kontrollverschiebung in m bzw. rad
    ereignisse: string[]
    t?: number                   // Kriechen und Schwinden: Zeit in Tagen ab Beginn der Kette (nur mit Betonstäben)
}

export interface TLaststeigerung {
    schritte: TLastschritt[]
    lambda_ende: number          // erreichter Faktor der letzten Kombination der Kette
    gesteigert: boolean          // letzte Kombination mit „steigern“
    lambda_max: number
    abbruch: string              // '' = λmax bzw. volle Last erreicht, sonst Grund
    kontroll_knoten: number      // FE-Knotenindex (-1: keiner)
    kontroll_richtung: number
    weg: boolean                 // letzte Kombination mit Wegsteuerung (auch zyklisch)
    zyklisch: boolean            // letzte Kombination zyklisch (Stufe 5b)
    u_ziel: number               // Zielverschiebung in m bzw. rad (nur weg; zyklisch: letzte)
    ziel_erreicht: boolean
    lambda_hoechst: number       // größter λ der letzten Kombination
    u_hoechst: number            // Kontrollverschiebung dabei
    linear_aus?: number          // lineare Überlagerung (Stufe 6c): Index der Bauphase des Ausgangszustands, sonst -1
    n_ohne_konvergenz?: number   // übernommene Schritte ohne Konvergenz (Schichtenstäbe nichtlinear)
}

// Wegsteuerung (Stufe 4a): Freiheitsgrad ieq soll den Wert ziel annehmen, λ wird mitbestimmt
export interface TWegsteuerung {
    ieq: number
    ziel: number
    f_fest: number[]
    f_eigen: number[]
    lam: number
}

export let laststeigerung: (TLaststeigerung | null)[] = []

// Bauzustände (Stufe 6a, Schritt 3): System je Kombination für Grafik und PDF (nach der Rechnung sind wieder
// alle Teile aktiv). stab je FE-Stab: 0 = aktiv, 1 = noch nicht eingebaut, 2 = ausgebaut; lager: Knoten mit
// Lager-Bauphase -> gesetzt; gelenk: "ie,i" -> geschlossen; ausgang: 0-basierte Kombination des Ausgangszustands
export interface TBauZustand { stab: number[], lager: Map<number, boolean>, gelenk: Map<string, boolean>, ausgang: number, gestaffelt: boolean }
export let bau_zustand_komb: (TBauZustand | undefined)[] = []
export function bau_stab_status(ie: number, ikomb: number): number {
    return bau_zustand_komb[ikomb]?.stab[ie] ?? 0
}
export function bau_lager_gesetzt(n: number, ikomb: number): boolean {
    return bau_zustand_komb[ikomb]?.lager.get(n) ?? true
}
export function bau_gelenk_status(ie: number, i: number, ikomb: number): boolean | undefined {
    return bau_zustand_komb[ikomb]?.gelenk.get(ie + ',' + i)
}
let det_melden = true                                   // Determinante ins Protokoll (nicht bei Laststeigerung)
export let kombiTabelle_eingabe: number[][] = []        // Faktoren wie eingegeben (kombiTabelle enthält nach der
                                                        // nichtlinearen Rechnung die wirksamen Faktoren)

// Zustände, die keine Meldung wert sind
function neutraler_zustand(z: string): boolean {
    return z === '' || z === msg('elastisch') || z === msg('wirksam') || z === msg('Ast') + ' 1' || z === msg('Ast') + ' -1'
}

//---------------------------------------------------------------------------------------------------------------
function feder_zustaende_alle(): Map<string, string> {
    //-----------------------------------------------------------------------------------------------------------
    const m = new Map<string, string>()
    for (let ie = 0; ie < nelemTotal; ie++) {
        if (!el[ie].isActive) continue
        const prefix = ie < nelem_Balken ? msg('Stab') + ' ' + el_name(ie) + ' ' : ''
        for (const z of el[ie].feder_zustaende()) m.set(prefix + z.stelle, z.zustand)
    }
    return m
}

//---------------------------------------------------------------------------------------------------------------
function betonstauchung_text(): string {
    //-----------------------------------------------------------------------------------------------------------
    // Abbruch der Laststeigerung mit Schichtenstäben nichtlinear: größte Betonstauchung im letzten konvergierten
    // Zustand und wo, zum Vergleich mit ε_cu1 (darüber trägt der Beton nichts mehr, der Querschnitt versagt)
    let best: { eps: number, ecu: number } | null = null, wo = -1
    for (let ie = 0; ie < nelem_Balken; ie++) {
        const e = el[ie]
        if (!e.isActive || !(e instanceof CSchichtStab)) continue
        const s = e.betonstauchung()
        if (s && (!best || s.eps < best.eps)) { best = s; wo = ie }
    }
    if (!best || best.eps >= 0.0) return ''
    const ec = myFormat(best.eps * 1000, 2, 2).replace('-', '−')
    return msg(str`Größte Betonstauchung im letzten Zustand: ε_c = ${ec} ‰ in Stab ${el_name(wo)} (ε_cu1 = −${myFormat(best.ecu, 1, 2)} ‰)`)
}

//---------------------------------------------------------------------------------------------------------------
function stabvorverformung_komb_berechnen(ikomb: number, faktoren: number[]) {
    //-----------------------------------------------------------------------------------------------------------
    // Stabvorverformungen einer Kombination mit den Faktoren der Gesamtlast der Kette
    if (!stabvorverformung_komb[0]?.[ikomb]) return
    for (let ielem = 0; ielem < nelem; ielem++) {
        const v = stabvorverformung_komb[ielem][ikomb]
        v.w0a = 0.0; v.w0e = 0.0; v.w0m = 0.0
        for (let i = 0; i < nstabvorverfomungen; i++) {
            if (stabvorverformung[i].element !== ielem) continue
            const f = faktoren[stabvorverformung[i].lf - 1] ?? 0.0
            v.w0a += stabvorverformung[i].p[0] * f
            v.w0e += stabvorverformung[i].p[1] * f
            v.w0m += stabvorverformung[i].p[2] * f
        }
        v.defined = v.w0a !== 0.0 || v.w0e !== 0.0 || v.w0m !== 0.0
    }
    maxValue_w0[ikomb] = 0.0
    for (let ielem = 0; ielem < nelem; ielem++) {
        const v = stabvorverformung_komb[ielem][ikomb]
        const wm = (v.w0a + v.w0e) / 2.0 + v.w0m
        maxValue_w0[ikomb] = Math.max(maxValue_w0[ikomb], Math.abs(v.w0a), Math.abs(v.w0e), Math.abs(wm))
    }
}

//---------------------------------------------------------------------------------------------------------------
// Kriechen und Schwinden (Stufe 6b): Zeit in Tagen ab Beginn der Kette, Stäbe mit Beton, Zeitpunkt und Anzahl der
// Zeitschritte am Ende jeder Kombination (für die Ausgabe)
let kr_zeit = 0.0
let kr_el: number[] = []
export let kr_zeit_komb: { t: number, schritte: number }[] = []

//---------------------------------------------------------------------------------------------------------------
function kr_naechster_zeitpunkt(T0: number, T_ende: number, dphi_max: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // größtes T1 <= T_ende mit Δφ <= dphi_max in allen Stäben (Halbierung im logarithmischen Maßstab von T1 - T0)
    const dphi = (T1: number) => { let d = 0.0; for (const ie of kr_el) if (el[ie].isActive) d = Math.max(d, el[ie].kr_dphi(T0, T1)); return d }
    if (dphi(T_ende) <= dphi_max) return T_ende
    let lo = Math.log(Math.min(1.0e-3, (T_ende - T0) / 2.0)), hi = Math.log(T_ende - T0)
    if (dphi(T0 + Math.exp(lo)) > dphi_max) return T0 + Math.exp(lo)
    for (let it = 0; it < 40; it++) {
        const mi = 0.5 * (lo + hi)
        if (dphi(T0 + Math.exp(mi)) <= dphi_max) lo = mi; else hi = mi
    }
    return T0 + Math.exp(lo)
}

//---------------------------------------------------------------------------------------------------------------
// Zustand am Ende einer Bauphase (Stufe 6c, Schritt 2): sichern(k) nach der Rechnung der Phase k selbst,
// laden(glieder) stellt den Zustand am Ende des letzten gesicherten Glieds vor dem letzten her (gi = dessen Index)
interface TBauSicherungLs { f_fest: number[], schritte: TLaststeigerung['schritte'], kn: number, kr: number, ieq_k: number }
interface TBauSicherung {
    sichern: (k: number, ls: TBauSicherungLs) => void
    laden: (glieder: number[]) => (TBauSicherungLs & { gi: number }) | null
    linear: (k: number) => boolean      // Kombination k verhält sich vom geladenen Zustand aus linear
}

// Ergebnis einer Gleichgewichtsiteration; aussichtslos: kein brauchbarer Stand (NaN, kein ε0 zu N), eps_force: Residuum
// am Ende eines nicht konvergierten Versuchs
type TIterErgebnis = { konvergiert: boolean, singulaer: boolean, aussichtslos?: boolean, eps_force?: number, abgebrochen?: boolean }

async function laststeigerung_rechnen(iKomb: number, glieder: number[], kombi_eingabe: number[][], setze: (f: number[]) => void,
    iteriere: (iKomb: number, nur_schiefstellung: boolean, melden: boolean, weg?: TWegsteuerung) => Promise<TIterErgebnis>,
    innere_kraefte: (iKomb: number) => void, u: number[], u_gesamt: number[],
    bauphase_anwenden?: (k: number) => boolean, sicherung?: TBauSicherung, stufen_auto = false,
    weiter_ohne_konvergenz = false, merken?: (lam: number, neu: boolean) => void): Promise<{ ergebnis: TLaststeigerung, abbruch_text: string }> {
    //-----------------------------------------------------------------------------------------------------------
    // Rechnet die Kette glieder (0-basierte Kombinationen) nacheinander: Lasten der vorherigen Glieder fest, die des
    // aktuellen Glieds mit λ (voll: λ = 1/n, 2/n, …, 1; steigern: Δλ, 2Δλ, … bis λmax). Nach jedem konvergierten
    // Schritt bestaetigen_schritt() für alle Elemente. Konvergiert ein Schritt nicht, Δλ halbieren (bis Δλ/64),
    // nach zwei konvergierten Schritten wieder verdoppeln (höchstens bis Δλ).
    // Wegsteuerung (Stufe 4a): die Kontrollverschiebung geht in n Schritten auf den Zielwert, λ ergibt sich aus dem
    // erweiterten Gleichungssystem (auch fallende Äste nach dem Höchstwert und Plateaus); Halbieren wie oben.
    // Am Ende steht der letzte konvergierte Stand in u, R_internal, Stabend- und Lagerkräften und kombiTabelle.
    // stufen_auto: „voll, 1 Schritt“ ging in einem Schritt nicht (Schichtenstäbe nichtlinear) -> mit Δλ = 1/8 beginnen,
    // Verdoppeln bis Δλ = 1, Halbieren bis Δλ = 1/512.
    // weiter_ohne_konvergenz (Schichtenstäbe nichtlinear, nicht bei Wegsteuerung): ein Schritt, der die Toleranz nicht
    // erreicht, wird wie in s3d trotzdem übernommen (Ereignis „nicht konvergiert“), der Rest des Ungleichgewichts geht
    // in den nächsten Schritt ein. Halbiert und abgebrochen wird nur, wenn der Versuch keinen brauchbaren Stand liefert
    // (singulär, NaN, kein ε0 zu N) oder die Verformungen aus dem Ruder laufen: Zuwachs je Δλ über das 1000-Fache des
    // ersten Schritts.
    // merken (Laststufen zum Abspielen, nl_stufen.ts): in der letzten Kombination der Kette zu Beginn (λ = 0, neu) und
    // nach jedem übernommenen Schritt.

    const f_fest = new Array(nlastfaelle).fill(0.0)
    const faktoren = (k: number, lam: number) => f_fest.map((f, j) => f + lam * kombi_eingabe[k][j])
    U_total.fill(0.0)
    const u_konv = [...u], ug_konv = [...u_gesamt], ut_konv = [...U_total]

    const p_letzt = get_komb_r(iKomb - 1)
    let kn = kontrollknoten_index[iKomb - 1] ?? -1
    let kr = p_letzt.richtung
    let ieq_k = kn >= 0 ? node[kn].L[kr] : -1
    if (kn >= 0 && ieq_k < 0) { kn = -1 }       // Richtung gehalten: wie ohne Kontrollknoten

    const erg: TLaststeigerung = {
        schritte: [], lambda_ende: 0.0, gesteigert: p_letzt.aufbringen === 'steigern', lambda_max: p_letzt.lambda_max,
        abbruch: '', kontroll_knoten: kn, kontroll_richtung: kr,
        weg: ist_wegsteuerung(p_letzt), zyklisch: p_letzt.aufbringen === 'zyklisch',
        u_ziel: (p_letzt.aufbringen === 'zyklisch' ? (zyklus_ziele(p_letzt.zyklus).at(-1) ?? 0.0) : p_letzt.u_ziel) / 1000.0, ziel_erreicht: false,
        lambda_hoechst: 0.0, u_hoechst: 0.0
    }
    let abbruch_text = ''

    // Stufe 6c, Schritt 2: am Ende der letzten gesicherten Bauphase der Kette weiterrechnen
    let gi0 = 0
    const geladen = sicherung?.laden(glieder)
    if (geladen) {
        gi0 = geladen.gi + 1
        for (let j = 0; j < nlastfaelle; j++) f_fest[j] = geladen.f_fest[j]
        erg.schritte = structuredClone(geladen.schritte)
        if (kn < 0) {           // ohne eigenen Kontrollknoten: wie in der Kette bestimmt
            kn = geladen.kn; kr = geladen.kr; ieq_k = geladen.ieq_k
            erg.kontroll_knoten = kn; erg.kontroll_richtung = kr
        }
        for (let i = 0; i < neq; i++) { u_konv[i] = u[i]; ug_konv[i] = u_gesamt[i]; ut_konv[i] = U_total[i] }
    }
    // lineare Überlagerung: nur noch die eigene Kombination, und die verhält sich linear -> eine Laststufe
    const linear = !!geladen && gi0 === glieder.length - 1 && !!sicherung?.linear(glieder[gi0])
    erg.linear_aus = linear ? glieder[gi0 - 1] : -1
    let zustaende = feder_zustaende_alle()

    for (let gi = gi0; gi < glieder.length; gi++) {
        const k = glieder[gi]
        const p = get_komb_r(k)
        // Bauzustände (Stufe 6a): Systemänderung zu Beginn des Glieds, vor seinen Lasten
        if (bauphase_anwenden?.(k)) {
            innere_kraefte(iKomb)
            for (let i = 0; i < neq; i++) { u_konv[i] = u[i]; ug_konv[i] = u_gesamt[i]; ut_konv[i] = U_total[i] }
        }
        const letztes = gi === glieder.length - 1
        const steigern = p.aufbringen === 'steigern'
        const ist_weg = ist_wegsteuerung(p)
        // Zielverschiebungen in m bzw. rad: Wegsteuerung ein Ziel, zyklisch (Stufe 5b) mehrere nacheinander
        const ziele = p.aufbringen === 'zyklisch' ? zyklus_ziele(p.zyklus).map((z) => z / 1000.0) : [p.u_ziel / 1000.0]
        let dlam = steigern ? p.dlambda : linear ? 1.0 : 1.0 / Math.max(1, p.n_schritte)     // bei weg: Schrittweite in t
        const lam_max = steigern ? p.lambda_max : 1.0
        const dlam0 = dlam, dlam_min = stufen_auto && !steigern && !ist_weg ? dlam / 512.0 : dlam / 64.0
        if (stufen_auto && !steigern && !ist_weg) dlam = dlam0 / 8.0
        let lam = 0.0
        let grund = ''
        let in_folge = 0                                        // konvergierte Schritte seit dem letzten Halbieren
        const vergroessern = () => {
            // nach zwei konvergierten Schritten die Schrittweite wieder verdoppeln (höchstens bis zum Eingabewert)
            in_folge++
            if (in_folge >= 2 && dlam < dlam0 * (1.0 - 1e-12)) { dlam = Math.min(2.0 * dlam, dlam0); in_folge = 0 }
        }

        // Wegsteuerung: Freiheitsgrad des Kontrollknotens dieser Kombination
        let weg: TWegsteuerung | undefined
        let u0 = 0.0
        if (ist_weg) {
            const knw = kontrollknoten_index[k] ?? -1
            const ieq_w = knw >= 0 ? node[knw].L[p.richtung] : -1
            if (ieq_w < 0) {
                grund = msg('Wegsteuerung: Kontrollknoten fehlt oder ist in dieser Richtung gehalten')
            } else {
                u0 = u[ieq_w]
                weg = { ieq: ieq_w, ziel: u0, f_fest: [...f_fest], f_eigen: kombi_eingabe[k], lam: 0.0 }
            }
        }
        let t = 0.0                                             // Fortschritt der Wegsteuerung 0 … 1
        let hoechst_gesetzt = false
        let du_ref = 0.0                                        // größter Verschiebungszuwachs je Δλ im ersten Schritt
        const du_je_dlam = (dl: number) => {
            let m = 0.0
            for (let i = 0; i < neq; i++) m = Math.max(m, Math.abs(U_total[i] - ut_konv[i]))
            return dl > 0.0 ? m / dl : 0.0
        }

        const schritt_bestaetigen = (konvergiert = true) => {
            for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive) el[ie].bestaetigen_schritt()
            for (let i = 0; i < neq; i++) { u_konv[i] = u[i]; ug_konv[i] = u_gesamt[i]; ut_konv[i] = U_total[i] }
            if (ieq_k < 0) {
                // ohne Kontrollknoten: Freiheitsgrad mit der größten Verschiebung im ersten Schritt
                let umax = -1.0
                for (let i = 0; i < neq; i++) if (Math.abs(U_total[i]) > umax) { umax = Math.abs(U_total[i]); ieq_k = i }
                for (let n = 0; n < nnodes && kn < 0; n++) for (let j = 0; j < 3; j++) if (node[n].L[j] === ieq_k) { kn = n; kr = j }
                erg.kontroll_knoten = kn; erg.kontroll_richtung = kr
            }
            const neu = feder_zustaende_alle()
            const ereignisse: string[] = []
            for (const [stelle, z] of neu) {
                const alt = zustaende.get(stelle) ?? ''
                if (z !== alt && !(neutraler_zustand(z) && neutraler_zustand(alt))) ereignisse.push(stelle + ': ' + z)
            }
            zustaende = neu
            const uk = ieq_k >= 0 ? U_total[ieq_k] : 0.0
            erg.schritte.push({ kombi: k + 1, lambda: lam, u: uk, ereignisse: ereignisse, t: kr_el.length > 0 ? kr_zeit : undefined })
            if (letztes) { verlauf_punkt(uk * 1000.0, lam, konvergiert, kontroll_text(erg)); merken?.(lam, false) }
            if (letztes && (!hoechst_gesetzt || lam > erg.lambda_hoechst + 1e-6 * Math.abs(lam))) { erg.lambda_hoechst = lam; erg.u_hoechst = uk; hoechst_gesetzt = true }
        }

        const zurueck = () => {
            // zurück zum letzten konvergierten Stand
            for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive) el[ie].schritt_verwerfen()
            for (let i = 0; i < neq; i++) { u[i] = u_konv[i]; u_gesamt[i] = ug_konv[i]; U_total[i] = ut_konv[i] }
            setze(faktoren(k, lam))
            innere_kraefte(iKomb)
        }

        if (letztes && merken) { setze(faktoren(k, 0.0)); merken(0.0, true) }

        if (weg) {
            set_wegsteuerung(true); set_wahre_tangente(true)
            for (let iz = 0; iz < ziele.length && grund === ''; iz++) {
                // Abschnitt: vom erreichten Wert u0 in n Schritten auf das Ziel
                if (iz > 0) { u0 = u[weg.ieq]; t = 0.0; dlam = dlam0; in_folge = 0 }
                while (t < 1.0 - 1e-12) {
                    if (verlauf.abbrechen) { grund = abbruch_grund(); break }
                    const t_neu = Math.min(t + dlam, 1.0)
                    weg.ziel = u0 + t_neu * (ziele[iz] - u0)
                    weg.lam = lam
                    setze(faktoren(k, lam))
                    verlauf_schritt(lam, dlam)
                    const r = await iteriere(iKomb, false, false, weg)
                    if (r.abgebrochen) { zurueck(); grund = abbruch_grund(); break }
                    if (r.konvergiert) {
                        t = t_neu
                        lam = weg.lam
                        schritt_bestaetigen()
                        vergroessern()
                    } else {
                        zurueck()
                        in_folge = 0
                        if (dlam / 2.0 >= dlam_min * (1.0 - 1e-12)) { dlam /= 2.0; continue }
                        grund = r.singulaer ? msg('Gleichungssystem singulär') : msg('keine Konvergenz')
                        break
                    }
                }
            }
            set_wegsteuerung(false); set_wahre_tangente(false)
            if (letztes) erg.ziel_erreicht = grund === ''
        } else if (!ist_weg) {
            while (lam < lam_max - 1e-12 * lam_max) {
                if (verlauf.abbrechen) { grund = abbruch_grund(); break }
                const lam_neu = Math.min(lam + dlam, lam_max)
                setze(faktoren(k, lam_neu))
                verlauf_schritt(lam_neu, dlam)
                const r = await iteriere(iKomb, false, false)
                if (r.abgebrochen) { zurueck(); grund = abbruch_grund(); break }
                const dl = lam_neu - lam
                const zuwachs = weiter_ohne_konvergenz ? du_je_dlam(dl) : 0.0
                const ruder = weiter_ohne_konvergenz && du_ref > 0.0 && (!Number.isFinite(zuwachs) || zuwachs > 1000.0 * du_ref)
                const uebernehmen = !ruder && (r.konvergiert || (weiter_ohne_konvergenz && !r.singulaer && !r.aussichtslos))
                if (uebernehmen) {
                    if (du_ref === 0.0) du_ref = zuwachs
                    lam = lam_neu
                    schritt_bestaetigen(r.konvergiert)
                    if (r.konvergiert) vergroessern()
                    else {
                        in_folge = 0
                        erg.n_ohne_konvergenz = (erg.n_ohne_konvergenz ?? 0) + 1
                        erg.schritte[erg.schritte.length - 1].ereignisse.unshift(msg('nicht konvergiert') +
                            (r.eps_force !== undefined ? ' (eps_force = ' + myFormat(r.eps_force, 2, 2, 1) + ')' : ''))
                    }
                } else {
                    zurueck()
                    in_folge = 0
                    if (dlam / 2.0 >= dlam_min * (1.0 - 1e-12)) { dlam /= 2.0; continue }
                    grund = ruder ? msg('Verformungen laufen aus dem Ruder') : r.singulaer ? msg('Steifigkeitsmatrix nicht positiv definit') : msg('keine Konvergenz')
                    break
                }
            }
        }

        // Kriechen und Schwinden (Stufe 6b): Zuwachs der Schnittgrößen merken, dann Zeitschritte über die Dauer
        if (kr_el.length > 0 && grund === '') {
            // E(t): Zuwachs aus den Lasten mit dem E-Modul zum Zeitpunkt der Belastung (Fixpunkt)
            for (let it = 0; it < 50 && grund === ''; it++) {
                let d = 0.0
                for (const ie of kr_el) if (el[ie].isActive) d = Math.max(d, el[ie].kr_et_korrektur(kr_zeit, iKomb - 1))
                if (d < 1e-8) break
                setze(faktoren(k, lam))
                const r = await iteriere(iKomb, false, false)
                if (r.abgebrochen) grund = abbruch_grund()
                else if (!r.konvergiert) grund = r.singulaer ? msg('Gleichungssystem singulär') : msg('keine Konvergenz')
            }
            for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_merken(kr_zeit, iKomb - 1)
            // bis t = ∞ (Stufe 6c): Zeitschritte wie sonst (Δφ, Betonalter höchstens × 1,5), bis in allen Stäben
            // höchstens noch Δφ = 0,001 bzw. 0,1 % des Endschwindmaßes ausstehen, dann ein letzter Schritt auf t = ∞
            const T_ende = p.bis_unendlich ? Infinity : kr_zeit + Math.max(0.0, p.dauer)
            let n_schritte = 0
            while (kr_zeit < T_ende * (1.0 - 1e-12) && grund === '') {
                if (++n_schritte > 2000) { grund = msg('zu viele Zeitschritte'); break }
                let T1: number
                if (p.bis_unendlich) {
                    let rest = 0.0
                    for (const ie of kr_el) if (el[ie].isActive) rest = Math.max(rest, el[ie].kr_rest(kr_zeit))
                    T1 = rest <= 1.0e-3 ? Infinity : kr_naechster_zeitpunkt(kr_zeit, kr_zeit + 1.0e7, p.dphi)
                } else T1 = kr_naechster_zeitpunkt(kr_zeit, T_ende, p.dphi)
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_schritt(kr_zeit, T1)
                setze(faktoren(k, lam))
                verlauf_schritt(lam, 0.0)
                const r = await iteriere(iKomb, false, false)
                if (r.abgebrochen) { grund = abbruch_grund(); break }
                if (!r.konvergiert) { grund = r.singulaer ? msg('Gleichungssystem singulär') : msg('keine Konvergenz'); break }
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_bestaetigen()
                kr_zeit = T1
                schritt_bestaetigen()
                erg.schritte[erg.schritte.length - 1].ereignisse.unshift(Number.isFinite(kr_zeit) ? 't = ' + myFormat(kr_zeit, 0, 2) + ' ' + msg('Tage') : 't = ∞')
            }
            kr_zeit_komb[iKomb - 1] = { t: kr_zeit, schritte: (kr_zeit_komb[iKomb - 1]?.schritte ?? 0) + n_schritte }
        }

        for (let j = 0; j < nlastfaelle; j++) f_fest[j] += lam * kombi_eingabe[k][j]
        if (grund === '') sicherung?.sichern(k, { f_fest: [...f_fest], schritte: structuredClone(erg.schritte), kn, kr, ieq_k })
        if (letztes) {
            erg.lambda_ende = lam
            erg.abbruch = grund
            if (grund === abbruch_grund()) {
                abbruch_text = '++++ ' + msg(str`${komb_titel(k)}: vom Benutzer abgebrochen, letzter Zustand bei λ = ${myFormat(lam, 3, 4)}`) + ' ++++'
            } else if (ist_weg) {
                if (grund !== '') {
                    const uk = ieq_k >= 0 ? U_total[ieq_k] * 1000.0 : 0.0
                    abbruch_text = '++++ ' + msg(str`${komb_titel(k)}: Zielverschiebung nicht erreicht, u = ${myFormat(uk, 2, 3)} mm bzw. mrad, λ = ${myFormat(lam, 3, 4)} (${grund})`) + ' ++++'
                }
            } else if (grund !== '' && !steigern) {
                abbruch_text = '++++ ' + msg(str`${komb_titel(k)}: die Last konnte nicht voll aufgebracht werden, erreicht λ = ${myFormat(lam, 3, 4)} (${grund})`) + ' ++++'
                keineKonvergenzErreicht = true
            } else if (grund !== '') {
                abbruch_text = msg(str`Traglastfaktor λu = ${myFormat(lam, 3, 4)} (${grund} beim nächsten Schritt)`)
            }
            if (grund !== '') { const t = betonstauchung_text(); if (t !== '') abbruch_text += '\n' + t }
        } else if (grund !== '') {
            abbruch_text = '++++ ' + msg(str`Ausgangszustand ${komb_titel(k)} nicht erreicht (λ = ${myFormat(lam, 3, 4)}, ${grund}), ${komb_titel(iKomb - 1)} nicht gerechnet`) + ' ++++'
            erg.abbruch = grund
            keineKonvergenzErreicht = true
            break
        }
    }
    setze(f_fest)
    return { ergebnis: erg, abbruch_text: abbruch_text }
}

//---------------------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------------------

async function nonlinear(stiff: number[][], R: number[], u: number[], newDiv: HTMLDivElement, nur_komb = 0): Promise<number> {
    // Verlaufsdialog (nl_verlauf.ts): Rechnung gibt regelmäßig an den Browser ab, Dialog ab 0,5 s Rechenzeit
    verlauf_start(epsDisp_tol, epsForce_tol, n_iterationen)
    try {
        return await nonlinear_intern(stiff, R, u, newDiv, nur_komb)
    } finally {
        verlauf_ende(verlauf.abbrechen ? msg('Abgebrochen. Ausgegeben wird der letzte Zustand.') : msg('Rechnung beendet.'))
    }
}

async function nonlinear_intern(stiff: number[][], R: number[], u: number[], newDiv: HTMLDivElement, nur_komb = 0): Promise<number> {

    //---------------------------------------------------------------------------------------------------------------
    // nur_komb > 0 (Stufe 5d): nur diese Kombination rechnen, ohne Ausgabe (Ausgangszustand des nichtlinearen
    // Zeitverlaufs); Ergebnis in nl_ausgang_text ('' = in Ordnung), die Federzustände werden bestätigt.

    let ielem: number, i: number, j: number
    let nod1: number, nodi: number, lmj: number

    const dR = Array(neq);
    const du = Array(neq);

    let eps_disp = 1.0, iter = 0
    let eps_force = 0.0

    if (nkombinationen < 1) {
        const question_Text = msg('Es muss mindestens eine Kombination definiert sein')
        alertdialog('ok', question_Text);

        // window.alert("Es muss mindestens eine Kombination definiert sein");

        // let element = document.getElementById("id_tab_kombi"); // id_eingabe
        // element?.click();

        return 1;
    }

    const stiff_sig = Array.from(Array(neq), () => new Array(neq).fill(0.0));

    disp_lf = new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen);
    disp_print = new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen);
    u_lf = Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0));
    u0_komb = Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0));

    const u_last = Array(neq);

    //console.log("nkombinationen", nkombinationen)
    stabendkraefte = new TFArray3D(1, 6, 1, nelemTotal, 1, nkombinationen);
    lagerkraefte = new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1);
    if (nNodeDisps > 0) { nodeDisp0Force = new TFArray3D_0(nNodeDisps, 3, nkombinationen); nodeDisp0Force.zero(); }
    eigenform_container_node.length = 0
    eigenform_container_u.length = 0
    for (let i = 0; i < nkombinationen; i++) {
        let a = new TFArray3D(1, nnodesTotal, 1, 3, 1, neigv)
        eigenform_container_node.push(a)

        let b = new TFArray2D(0, neq - 1, 1, neigv)
        eigenform_container_u.push(b)
    }
    alpha_cr = Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0));

    for (ielem = 0; ielem < nelem; ielem++) {
        if (el[ielem].isActive) {
            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].art !== 8)) el[ielem].berechneElementlasten(ieload)
            }
        }
    }


    let pg = new Array(neq)
    let u_gesamt = new Array(neq)
    let R_last = new Array(neq)

    U_total = new Array(neq).fill(0.0)


    const kombi_eingabe = kombiTabelle.map((z) => [...z])       // Faktoren aus der Eingabe (Zeilen werden überschrieben)
    kombiTabelle_eingabe = kombi_eingabe
    laststeigerung = Array(nkombinationen).fill(null)
    if (nur_komb === 0) { bau_zustand_komb = []; stufen_loeschen() }
    const R_ref = new Array(neq).fill(0.0)   // Referenzlastvektor der Wegsteuerung
    let it_global = 0                   // Iterationen seit Beginn der Kombination (0: lineare Steifigkeit, Schiefstellung)
    let ausgabe_iterationen = true

    // interne Kräfte, Stabendkräfte und Lagerkräfte zum Stand u
    const innere_kraefte = (iKomb: number) => {
        R_internal.fill(0.0)
        for (let inode = 0; inode < nnodesTotal; inode++) lagerkraft[inode].fill(0.0)
        for (let ie = 0; ie < nelemTotal; ie++) {
            if (el[ie].isActive) {
                const force = el[ie].berechneInterneKraefte(ie, iKomb, it_global, u);
                for (let k = 0; k < 6; k++) stabendkraefte.set(k + 1, ie + 1, iKomb, force[k]);
                el[ie].berechneLagerkraefte();
            }
        }
    }

    //--------------------------------------------------------------------------------------------------------------
    // Bauzustände (Stufe 6a, Entwurf Abschnitt „Bauzustände“). Ohne Bauphasen im Modell bleibt alles wie bisher.
    const bau = hat_bauphasen(nkombinationen)
    const nst = Math.min(nelem_Balken, bau_ein_el.length)
    const bau_orig = el.map((e: any) => e.isActive as boolean)                  // Stäbe, die es überhaupt gibt
    let bau_eq: boolean[] | null = null                         // aktive Gleichungen (null = alle)
    // Lager mit Bauphase (Schritt 2): Federelement des Knotens (starre Richtungen als intern steife Feder)
    const bau_federn: { ie: number, ein: number, aus: number }[] = []
    if (bau) for (let ie = nst; ie < nelemTotal; ie++) {
        if (!(el[ie] instanceof CSpring)) continue
        const n = (el[ie] as CSpring).nod
        const ein = bau_lager_ein[n] ?? -1, aus = bau_lager_aus[n] ?? -1
        if (ein >= 0 || aus >= 0) bau_federn.push({ ie, ein, aus })
    }
    const bau_feder_von_knoten = new Map(bau_federn.map((f) => [(el[f.ie] as CSpring).nod, f.ie]))

    const bau_gleichungen = () => {
        // Gleichungen, die zu keinem aktiven Element gehören, werden festgehalten (K_ii = 1, R_i = 0)
        bau_eq = new Array(neq).fill(false)
        for (let ie = 0; ie < nelemTotal; ie++) {
            if (!el[ie].isActive) continue
            for (let j = 0; j < el[ie].neqeG; j++) { const l = el[ie].lm[j]; if (l >= 0) bau_eq[l] = true }
        }
    }
    const bau_ist_gestaffelt = (glieder: number[]) => glieder.some((k) => get_komb_r(k).bauphase)
    // System zu Beginn einer Kombination: gestaffelt = ohne die Stäbe, die irgendwo eingebaut werden;
    // sonst Endsystem = ohne die Stäbe, die irgendwo ausgebaut werden (Sprießen)
    const bau_anfangssystem = (gestaffelt: boolean) => {
        for (let ie = 0; ie < nst; ie++) {
            el[ie].bau_zuruecksetzen()
            el[ie].isActive = bau_orig[ie] && (gestaffelt ? bau_ein_el[ie] < 0 : bau_aus_el[ie] < 0)
            if (el[ie].isActive) el[ie].reset_element()
            el[ie].bau_gelenk_anfang(gestaffelt)
        }
        for (const f of bau_federn) {
            el[f.ie].bau_zuruecksetzen()
            el[f.ie].isActive = gestaffelt ? f.ein < 0 : f.aus < 0
            el[f.ie].reset_element()
        }
        bau_bezug.clear()
        bau_gleichungen()
    }
    const bau_endsystem_der_kette = (glieder: number[]) => {
        // nur die Schalter (für die Schiefstellung aus der Eigenform bei der Gesamtlast der Kette)
        for (let ie = 0; ie < nst; ie++) {
            let aktiv = bau_ein_el[ie] < 0
            for (const k of glieder) {
                if (bau_ein_el[ie] === k) aktiv = true
                if (bau_aus_el[ie] === k) aktiv = false
            }
            el[ie].isActive = bau_orig[ie] && aktiv
            el[ie].bau_gelenk_anfang(true)
            for (const k of glieder) el[ie].bau_gelenk_anwenden(k, null)
        }
        for (const f of bau_federn) {
            let aktiv = f.ein < 0
            for (const k of glieder) {
                if (f.ein === k) aktiv = true
                if (f.aus === k) aktiv = false
            }
            el[f.ie].isActive = aktiv
        }
        bau_gleichungen()
    }
    // globale Verschiebung (x, z) eines Knotens aus dem Vektor u (Knoten-Koordinatensystem gedreht um co/si)
    const knoten_global = (n: number): [number, number] => {
        const L = node[n].L
        const ur = L[0] >= 0 ? u[L[0]] : 0.0, wr = L[1] >= 0 ? u[L[1]] : 0.0
        return [node[n].co * ur + node[n].si * wr, -node[n].si * ur + node[n].co * wr]
    }
    const knoten_setzen = (n: number, ug: number, wg: number) => {
        const L = node[n].L
        const ur = node[n].co * ug - node[n].si * wg, wr = node[n].si * ug + node[n].co * wg
        const setze = (l: number, v: number) => { if (l >= 0) { u[l] = v; u_gesamt[l] = v; U_total[l] = v } }
        setze(L[0], ur); setze(L[1], wr); setze(L[2], 0.0)
    }
    // Bezugslage der Knoten (globale Verschiebung, mit der ein neuer Knoten eingebaut wurde): Lasten am Knoten und
    // die Enden der dort eingebauten Stäbe sitzen an dieser Lage, der Versatz der Stabenden zählt ab hier
    const bau_bezug = new Map<number, [number, number]>()
    // Systemänderung der Bauphase k (Index 0-basiert): ausbauen, einbauen mit Lage der neuen Knoten nach dem
    // Einbau-Modus, Versatz der Stabenden. Rückgabe true, wenn sich etwas geändert hat.
    const bau_anwenden = (k: number): boolean => {
        const p = get_komb_r(k)
        if (!p.bauphase) return false
        // Knoten, deren Lage schon feststeht: an einem aktiven Stab oder mit Lager/Feder
        const bekannt = new Array(nnodes).fill(false)
        for (let ie = 0; ie < nst; ie++) if (el[ie].isActive) for (const n of el[ie].nod) bekannt[n] = true
        for (let n = 0; n < nnodes; n++) {
            const ief = bau_feder_von_knoten.get(n)
            if (ief !== undefined ? el[ief].isActive : node[n].L_org.some((l: number) => l !== 0)) bekannt[n] = true
        }
        const neu_el: number[] = []
        let geaendert = false
        for (let ie = 0; ie < nst; ie++) {
            if (!bau_orig[ie]) continue
            if (bau_aus_el[ie] === k && el[ie].isActive) { el[ie].isActive = false; geaendert = true }
            if (bau_ein_el[ie] === k && !el[ie].isActive) { el[ie].isActive = true; neu_el.push(ie); geaendert = true }
        }
        if (neu_el.length > 0) {
            // Lage der neuen Knoten: Verschiebung (global) vom Bezugsknoten am selben Eingabestab
            const versch = new Map<number, [number, number]>()
            for (let n = 0; n < nnodes; n++) if (bekannt[n]) versch.set(n, knoten_global(n))
            if (p.einbau !== 'soll') {
                const neu_set = new Set(neu_el)
                const staebe = bau_eingabestaebe.filter((st) => st.elemente.some((ie) => neu_set.has(ie)))
                const neue_lage = (n: number, v: [number, number]) => versch.set(n, [v[0], p.einbau === 'lage' ? 0.0 : v[1]])
                // Ketten aus Eingabestäben über neue Knoten (Knoten an genau zwei der neuen Eingabestäbe) zwischen zwei
                // bekannten Knoten, z. B. ein Riegel aus zwei Stäben mit neuem Mittelknoten: entlang der ganzen Kette
                // interpolieren, sonst folgte der Mittelknoten nur dem zuerst gefundenen Ende
                const an_knoten = new Map<number, typeof staebe>()
                for (const st of staebe) for (const n of [st.knoten[0], st.knoten[st.knoten.length - 1]]) {
                    if (!an_knoten.has(n)) an_knoten.set(n, [])
                    an_knoten.get(n)!.push(st)
                }
                const ab = (st: (typeof staebe)[number], n: number) => st.knoten[0] === n ? [...st.knoten] : [...st.knoten].reverse()
                for (const st0 of staebe) {
                    for (const anfang of [st0.knoten[0], st0.knoten[st0.knoten.length - 1]]) {
                        if (!versch.has(anfang)) continue
                        const kette = ab(st0, anfang)
                        let cur = kette[kette.length - 1], prev = st0, laenge = 1
                        while (!versch.has(cur) && laenge < staebe.length) {
                            const an = an_knoten.get(cur) ?? []
                            if (an.length !== 2) break
                            const st = an[0] === prev ? an[1] : an[0]
                            kette.push(...ab(st, cur).slice(1))
                            cur = kette[kette.length - 1]; prev = st; laenge++
                        }
                        if (laenge < 2 || !versch.has(cur)) continue
                        const va = versch.get(anfang)!, vb = versch.get(cur)!
                        const s: number[] = [0.0]
                        for (let i = 1; i < kette.length; i++) s.push(s[i - 1] + Math.hypot(node[kette[i]].x - node[kette[i - 1]].x, node[kette[i]].z - node[kette[i - 1]].z))
                        const ges = s[kette.length - 1]
                        for (let i = 1; i < kette.length - 1; i++) {
                            if (versch.has(kette[i])) continue
                            const t = ges > 0.0 ? s[i] / ges : 0.0
                            neue_lage(kette[i], [(1 - t) * va[0] + t * vb[0], (1 - t) * va[1] + t * vb[1]])
                        }
                    }
                }
                for (let runde = 0, weiter = true; weiter && runde <= staebe.length; runde++) {
                    weiter = false
                    for (const st of staebe) {
                        const kn = st.knoten, a = kn[0], b = kn[kn.length - 1]
                        const va = versch.get(a), vb = versch.get(b)
                        if (!va && !vb) continue
                        // Bogenlänge entlang der Knotenfolge für die Interpolation
                        const s: number[] = [0.0]
                        for (let i = 1; i < kn.length; i++) s.push(s[i - 1] + Math.hypot(node[kn[i]].x - node[kn[i - 1]].x, node[kn[i]].z - node[kn[i - 1]].z))
                        for (let i = 0; i < kn.length; i++) {
                            if (versch.has(kn[i])) continue
                            let v: [number, number]
                            if (va && vb) {
                                const t = s[kn.length - 1] > 0.0 ? s[i] / s[kn.length - 1] : 0.0
                                v = [(1 - t) * va[0] + t * vb[0], (1 - t) * va[1] + t * vb[1]]
                            } else v = (va ?? vb)!
                            neue_lage(kn[i], v)
                            weiter = true
                        }
                    }
                }
            }
            for (const ie of neu_el) {
                for (const n of el[ie].nod) {
                    if (bekannt[n]) continue
                    const v = versch.get(n) ?? [0.0, 0.0]
                    knoten_setzen(n, v[0], v[1])
                    if (v[0] !== 0.0 || v[1] !== 0.0) bau_bezug.set(n, [v[0], v[1]]); else bau_bezug.delete(n)
                    bekannt[n] = true
                }
            }
            for (const ie of neu_el) {
                el[ie].kr_anfang(kr_zeit)               // Kriechen: Betonalter ab dem Einbau
                const [n1, n2] = el[ie].nod
                const b1 = bau_bezug.get(n1) ?? [0.0, 0.0], b2 = bau_bezug.get(n2) ?? [0.0, 0.0]
                if (bau_versatz) {
                    // Stab zwischen den Knoten in ihrer Lage beim Einbau, Versatz gegenüber der Bezugslage
                    const g1 = knoten_global(n1), g2 = knoten_global(n2)
                    el[ie].einbauen(u, [g1[0], g1[1], g2[0], g2[1]], [g1[0] - b1[0], g1[1] - b1[1], g2[0] - b2[0], g2[1] - b2[1]])
                } else {
                    el[ie].einbauen(u, [b1[0], b1[1], b2[0], b2[1]], [0.0, 0.0, 0.0, 0.0])
                }
            }
        }
        // Lager setzen (hält den Knoten in der aktuellen Lage) bzw. entfernen (die Lagerkraft wird zur Last)
        for (const f of bau_federn) {
            if (f.aus === k && el[f.ie].isActive) { el[f.ie].isActive = false; geaendert = true }
            if (f.ein === k && !el[f.ie].isActive) { el[f.ie].isActive = true; el[f.ie].einbauen(u, [], []); geaendert = true }
        }
        // Gelenke schließen (spannungslos in der aktuellen Lage) bzw. öffnen (das Gelenkmoment wird zur Last)
        for (let ie = 0; ie < nst; ie++) {
            if (el[ie].bau_gelenk_anwenden(k, el[ie].isActive ? u : null)) geaendert = true
        }
        bau_gleichungen()
        return geaendert
    }
    // Zustand des Systems am Ende der Kombination ik (für Grafik und PDF)
    const bau_zustand_merken = (ik: number, glieder: number[], gestaffelt: boolean, still: boolean) => {
        const stab: number[] = []
        for (let ie = 0; ie < nst; ie++) {
            if (!bau_orig[ie] || el[ie].isActive) stab.push(0)
            else stab.push(gestaffelt && !glieder.includes(bau_aus_el[ie]) ? 1 : 2)
        }
        const lager = new Map<number, boolean>()
        for (const f of bau_federn) lager.set((el[f.ie] as CSpring).nod, el[f.ie].isActive)
        const gelenk = new Map<string, boolean>()
        for (let ie = 0; ie < nst; ie++) for (const g of (el[ie] as any).bau_gelenke ?? []) gelenk.set(ie + ',' + g.i, g.zu_ist)
        const a = get_komb_r(ik).ausgangszustand
        const zst = { stab, lager, gelenk, ausgang: glieder.length > 1 && a > 0 ? a - 1 : -1, gestaffelt }
        if (still) zv_bau_zustand = zst      // Ausgangszustand des Zeitverlaufs
        else bau_zustand_komb[ik] = zst
    }
    // Stufe 6c, Schritt 2: Zustand am Ende jeder Bauphase sichern; Kombinationen und spätere Phasen laden ihn,
    // statt den Bauablauf neu zu rechnen (nur bei der Rechnung aller Kombinationen, nicht nur_komb)
    const bau_gesichert = new Map<string, {
        el: any[], u: number[], u_gesamt: number[], U_total: number[], R_internal: number[], u_last: number[],
        bezug: Map<number, [number, number]>, kr_zeit: number, kr_schritte: number, it_global: number, ls: TBauSicherungLs
    }>()
    // Schlüssel: Phase und Faktor auf den Bauablauf. Gesichert wird am Ende jeder Phase der Kette, auch in der Kette
    // einer Kombination (Faktor ≠ 1), außer die Kombination hat einen eigenen Kontrollknoten (dann wäre der
    // Kontrollknoten der Schritttabelle ein anderer als in der Rechnung der Phase selbst)
    const bau_schluessel = (k: number, faktor: number | string) => k + '|' + faktor
    const bau_sicherung = (iKomb: number, faktor: number | string): TBauSicherung | undefined => {
        if (!bau || nur_komb > 0) return undefined
        return {
            sichern: (k, ls) => {
                if (k >= nbau_r || bau_gesichert.has(bau_schluessel(k, faktor))) return
                if (k !== iKomb - 1 && (kontrollknoten_index[iKomb - 1] ?? -1) >= 0) return
                const memo = new Map<any, any>()
                bau_gesichert.set(bau_schluessel(k, faktor), {
                    el: el.map((e: any) => zustand_kopie(e, memo)), u: [...u], u_gesamt: [...u_gesamt], U_total: [...U_total],
                    R_internal: [...R_internal], u_last: [...u_last], bezug: zustand_kopie(bau_bezug), kr_zeit,
                    kr_schritte: kr_zeit_komb[iKomb - 1]?.schritte ?? 0, it_global, ls
                })
            },
            laden: (glieder) => {
                for (let gi = glieder.length - 2; gi >= 0; gi--) {
                    const z = bau_gesichert.get(bau_schluessel(glieder[gi], faktor))
                    if (!z) continue
                    const memo = new Map<any, any>()
                    for (let ie = 0; ie < el.length; ie++) {
                        // Ausgabestellen x_ gehören nicht zum Zustand, sie werden aber mit der Stablänge gestreckt
                        // (geometrie_setzen): auf die geladene Länge umrechnen, sonst passen sie nach dem
                        // Zurücksetzen auf die Sollgeometrie nicht mehr zum Stab.
                        // Ebenso hängen die Elementlasten (eload) von der Lage des Stabes ab: neu berechnen
                        const e = el[ie] as any
                        const sl_vor = e.sl, geo_vor = [e.x1, e.z1, e.x2, e.z2]
                        zustand_laden(e, z.el[ie], memo)
                        const sl_neu = e.sl, x_ = e.x_
                        if (Array.isArray(x_) && sl_vor > 0.0 && sl_neu > 0.0 && sl_neu !== sl_vor) for (let i = 0; i < x_.length; i++) x_[i] *= sl_neu / sl_vor
                        if (sl_neu !== sl_vor || [e.x1, e.z1, e.x2, e.z2].some((v, i) => v !== geo_vor[i])) {
                            for (let ieload = 0; ieload < neloads; ieload++) {
                                if (eload[ieload].element === ie && eload[ieload].art !== 8) e.berechneElementlasten(ieload)
                            }
                        }
                    }
                    for (let i = 0; i < neq; i++) {
                        u[i] = z.u[i]; u_gesamt[i] = z.u_gesamt[i]; U_total[i] = z.U_total[i]
                        R_internal[i] = z.R_internal[i]; u_last[i] = z.u_last[i]
                    }
                    bau_bezug.clear(); for (const [n, v] of z.bezug) bau_bezug.set(n, [v[0], v[1]])
                    kr_zeit = z.kr_zeit
                    kr_zeit_komb[iKomb - 1] = { t: z.kr_zeit, schritte: z.kr_schritte }
                    if (it_global === 0 && THIIO_flag === 0) schiefstellung_null(iKomb)   // sonst im ersten Iterationsschritt
                    it_global = z.it_global
                    bau_gleichungen()
                    return { ...z.ls, gi }
                }
                return null
            },
            linear: (k) => {
                if (k < nbau_r) return false        // nur Kombinationen, Bauphasen behalten ihre Lastschritte
                const p = get_komb_r(k)
                if (THIIO_flag !== 0 || p.aufbringen !== 'voll' || p.dauer > 0 || p.bis_unendlich) return false
                if (kr_el.some((ie) => el[ie].isActive && el[ie].kr_beton?.e_t)) return false
                for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive && !el[ie].wirkt_linear()) return false
                return true
            }
        }
    }
    const schiefstellung_null = (iKomb: number) => {
        pg.fill(0.0)
        for (let i = 0; i < neq; i++) u0_komb[i][iKomb - 1] = 0.0
        maxValue_u0[iKomb - 1].ieq = 0
        maxValue_u0[iKomb - 1].u0 = 0.0
    }
    // nach der Rechnung: alle Stäbe wieder aktiv und auf der Sollgeometrie (Grafik, Dialoge)
    const bau_ende = () => {
        for (const ie of kr_el) el[ie].kr_anfang(0.0)      // Kriechen: Zustand nicht in andere Rechnungen mitnehmen
        kr_el = []
        if (!bau) return
        for (let ie = 0; ie < nst; ie++) { el[ie].bau_zuruecksetzen(); el[ie].isActive = bau_orig[ie]; el[ie].bau_gelenk_anfang(false) }
        for (const f of bau_federn) { el[f.ie].bau_zuruecksetzen(); el[f.ie].isActive = f.aus < 0 }
        bau_eq = null
    }

    // Newton-Iteration für den Lastvektor mit den Faktoren in kombiTabelle[iKomb - 1] (Stufe 4: diese Zeile enthält
    // die wirksamen Faktoren des Schritts). Ausgangspunkt ist der aktuelle Stand u, u_gesamt, R_internal.
    // nur_schiefstellung: nur der erste Iterationsschritt (Schiefstellung aus der Eigenform bei der Gesamtlast).
    // Einzellasten und Elementlasten mit den Faktoren in kombiTabelle[iKomb - 1] auf Rv addieren
    const lasten_addieren = (iKomb: number, Rv: number[]) => {
        for (i = 0; i < nloads; i++) {
            const index = load[i].lf - 1
            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                nod1 = load[i].node
                for (j = 0; j < 3; j++) {
                    lmj = node[nod1].L[j]
                    if (lmj >= 0) {
                        Rv[lmj] = Rv[lmj] + load[i].p[j] * kombiTabelle[iKomb - 1][index]
                    }
                }
            }
        }
        // console.log("R Einzellasten", R)

        //  und jetzt noch die normalen Elementlasten

        for (ielem = 0; ielem < nelemTotal; ielem++) {

            if (el[ielem].isActive && el[ielem].is_plastic) {
                // ausgefallener FW-Stab „nur Zug“/„nur Druck“: Streckenlasten als Ersatzlasten an die Knoten
                const r = el[ielem].lasten_ausgefallen(kombiTabelle[iKomb - 1])
                for (j = 0; j < el[ielem].neqeG; j++) {
                    lmj = el[ielem].lm[j]
                    if (lmj >= 0) Rv[lmj] = Rv[lmj] - r[j]
                }
                continue
            }

            if (el[ielem].isActive && !el[ielem].is_plastic) {

                //console.log("ELEMENTLASTEN,ielem", ielem)
                for (let ieload = 0; ieload < neloads; ieload++) {
                    if (eload[ieload].element === ielem) {
                        const index = eload[ieload].lf - 1
                        //console.log("elem kombi index,art", index, kombiTabelle[iKomb - 1][index], eload[ieload].art)
                        if (kombiTabelle[iKomb - 1][index] !== 0.0) {

                            if (eload[ieload].art === 8) el[ielem].berechneElementlasten(ieload)

                            for (j = 0; j < el[ielem].neqeG; j++) {
                                lmj = el[ielem].lm[j]
                                if (lmj >= 0) {
                                    Rv[lmj] = Rv[lmj] - eload[ieload].el_r[j] * kombiTabelle[iKomb - 1][index]
                                }
                            }
                        }
                    }
                }
            }
        }
        // console.log("R mit Elementlasten", R)

        //for (i = 0; i < neq; i++) R[i] -= pg[i]   // Schiefstellung
    }

    // Schichtenstäbe mit nichtlinearem Material: beim Reißen springt die M-κ-Linie, der Newton braucht dort mehr
    // Schritte (die Tangente kennt den Sprung nicht) -> mindestens 50 Iterationen
    const schicht_nl = el.some((e: any, ie: number) => ie < nelemTotal && e.isActive && e instanceof CSchichtStab && e.nl)
    const n_iter_max = schicht_nl ? Math.max(n_iterationen, 50) : n_iterationen
    verlauf.n_iter_max = n_iter_max
    if (schicht_nl && n_iterationen < 50 && nur_komb === 0) write(msg('Hinweis: Schichtenstäbe mit nichtlinearem Material rechnen mit mindestens 50 Iterationen je Schritt'))

    const iteriere = async (iKomb: number, nur_schiefstellung: boolean, melden: boolean, weg?: TWegsteuerung): Promise<TIterErgebnis> => {

        let rest_alt = Infinity
        let eps_f_alt = Infinity, eps_f_min = Infinity, n_wachsend = 0
        const g_verlauf: number[] = []                          // Konvergenzmaß je Iteration (< 1: konvergiert)
        for (iter = 0; iter < n_iter_max; iter++) {

            // Verlaufsdialog: an den Browser abgeben, „Abbrechen“ beendet den Versuch ohne Ergebnis
            await verlauf_pause()
            if (verlauf.abbrechen) return { konvergiert: false, singulaer: false, aussichtslos: true, abgebrochen: true }

            console.log("_________________  I T E R  = ", iter, " ___________________")
            console.log("nodedosp0", nodeDisp0.length)

            for (i = 0; i < neq; i++) stiff[i].fill(0.0);
            for (i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

            R.fill(0.0);
            //R_internal.fill(0.0)

            for (ielem = 0; ielem < nelemTotal; ielem++) {

                if (el[ielem].isActive) {

                    el[ielem].berechneElementsteifigkeitsmatrix(it_global);
                    el[ielem].addiereElementsteifigkeitmatrix(stiff)
                    /*
                                        for (let ieload = 0; ieload < neloads; ieload++) {
                                            if ((eload[ieload].element === ielem) && (eload[ieload].lf === iKomb)) {
                                                el[ielem].berechneElementlasten(ieload)
                                            }
                                        }
                    */
                }
            }

            // for (j = 0; j < neq; j++) {
            //     console.log('stiff[]', stiff[j])
            // }

            // Aufstellen der rechte Seite, Einzellasten


            lasten_addieren(iKomb, R)

            // Wegsteuerung: Referenzlastvektor der gesteigerten Lasten (Faktoren f_eigen, ohne Vorverformung)
            if (weg) {
                const zeile_k = kombiTabelle[iKomb - 1], gesichert = [...zeile_k]
                for (let jj = 0; jj < nlastfaelle; jj++) zeile_k[jj] = weg.f_eigen[jj]
                R_ref.fill(0.0)
                lasten_addieren(iKomb, R_ref)
                for (let jj = 0; jj < nlastfaelle; jj++) zeile_k[jj] = gesichert[jj]
            }

            if (it_global > 0) {

                let pel = new Array(10).fill(0.0)
                //let FeStabvor = new Array(10).fill(0.0)   // Stabvorverformungen

                for (ielem = 0; ielem < nelem; ielem++) {
                    if (el[ielem].isActive) {
                        el[ielem].berechneElementlasten_Vorverformung(pel, pg, iKomb - 1)
                        //console.log("P E L", ielem, pel)

                        for (j = 0; j < el[ielem].neqeG; j++) {
                            lmj = el[ielem].lm[j]
                            if (lmj >= 0) {
                                R[lmj] = R[lmj] - pel[j]
                            }
                        }
                    }
                }
            }


            // wenn mindestens eine vorgegebenen Knotenverschiebung in der Kombination vorhanden ist,
            // dann für diese Freiheitsgrade Zeilen und Spalten bearbeiten

            for (let ieload = 0; ieload < neloads; ieload++) {
                const index = eload[ieload].lf - 1
                if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                    if ((eload[ieload].art === 8)) {         // && (eload[ieload].lf === iLastfall)
                        console.log("VORDEFINIERTE VERFORMUNGEN", eload[ieload].ieq0)

                        for (let k = 0; k < 3; k++) {

                            if (eload[ieload].ieq0[k] >= 0) {
                                let ieq = eload[ieload].ieq0[k]
                                console.log("I E Q ", ieq)
                                for (i = 0; i < neq; i++) {
                                    stiff[i][ieq] = 0.0   // Spalte streichen
                                    stiff[ieq][i] = 0.0   // Zeile streichen
                                }
                                stiff[ieq][ieq] = 1000.0
                                R[ieq] = 0.0
                                R_ref[ieq] = 0.0
                            }
                        }
                    }
                }
            }



            if (bau_eq) {      // Bauzustände: Freiheitsgrade ohne aktives Element festhalten
                for (i = 0; i < neq; i++) {
                    if (bau_eq[i]) continue
                    stiff[i][i] = 1.0; R[i] = 0.0; R_ref[i] = 0.0; R_internal[i] = 0.0
                }
            }

            for (i = 0; i < neq; i++) {
                dR[i] = R[i] - R_internal[i]
                R_[i] = R[i];
                //console.log("R,Ri,dR", i, R[i], R_internal[i], dR[i], u[i])
            }
            // console.log("dR[]", dR)
            // console.log("R[]", R)
            // console.log("R_internal[]", R_internal)

            for (i = 0; i < neq; i++) {
                for (j = 0; j < neq; j++) {
                    stm[i][j] = stiff[i][j]
                }
            }

            // Gleichungssystem lösen

            let error = -1
            if (weg) {
                // Wegsteuerung: erweitertes System [K  -R_ref; e_k^T  0] [du; dλ] = [R - R_innen; u_ziel - u_k]
                const A = Array.from(Array(neq + 1), (_, ii) => ii < neq ? [...stiff[ii], -R_ref[ii]] : new Array(neq + 1).fill(0.0))
                A[neq][weg.ieq] = 1.0
                const b = [...dR, weg.ziel - u[weg.ieq]]
                error = gauss(neq + 1, A, b)
                if (error === 0) {
                    for (i = 0; i < neq; i++) dR[i] = b[i]
                    const dlam = b[neq]
                    weg.lam += dlam
                    const zeile_k = kombiTabelle[iKomb - 1]
                    for (let jj = 0; jj < nlastfaelle; jj++) zeile_k[jj] = weg.f_fest[jj] + weg.lam * weg.f_eigen[jj]
                    for (i = 0; i < neq; i++) R_[i] += dlam * R_ref[i]
                }
            } else if (equation_solver === 1) {
                error = gauss(neq, stiff, dR);
            } else {
                error = cholesky_solve_equation(stiff, dR);
            }
            if (error != 0) {
                //window.alert("Gleichungssystem singulär");

                const question_Text = msg('Steifigkeitsmatrix nicht positiv definit in Kombination') + " " + iKomb + ". " +
                    "<br>" + msg('Mögliche Ursachen: Lasten zu hoch in dieser Kombination.') +
                    "<br>" + msg('Tritt die Meldung auch bei einer Berechnung nach Th. I. Ordnung auf, dann ist das System kinematisch.')

                if (melden) alertdialog('ok', question_Text);

                return { konvergiert: false, singulaer: true };
            }


            for (i = 0; i < neq; i++) {
                du[i] = dR[i];
                u[i] = u_gesamt[i] = u_gesamt[i] + du[i];
                U_[i] = du[i];
                U_total[i] = u_gesamt[i];
            }

            for (i = 0; i < neq; i++) {
                //console.log("U", i, u[i] * 1000.0)    // in mm, mrad
                u_lf[i][iKomb - 1] = u[i]
            }
            // console.log("U[]", u)
            // console.log("dU[]", U_)
            // Rückrechnung

            R_internal.fill(0.0)

            // Addiere Knotenverformungen, sofern vorhanden

            // for (let ieload = 0; ieload < neloads; ieload++) {
            //     const index = eload[ieload].lf - 1
            //     if (kombiTabelle[iKomb - 1][index] !== 0.0) {
            //         if ((eload[ieload].art === 8)) {
            //             console.log("VORDEFINIERTE VERFORMUNGEN", ieload, eload[ieload].ieq0, eload[ieload].dispx0,kombiTabelle[iKomb - 1][index],index )

            //             if (eload[ieload].ieq0[0] >= 0) {
            //                 let ieq = eload[ieload].ieq0[0]
            //                 console.log("I E Q 0", ieq)
            //                 U_total[ieq] += eload[ieload].dispx0 * kombiTabelle[iKomb - 1][index]
            //             }
            //             if (eload[ieload].ieq0[1] >= 0) {
            //                 let ieq = eload[ieload].ieq0[1]
            //                 console.log("I E Q 1", ieq)
            //                 U_total[ieq] += eload[ieload].dispz0 * kombiTabelle[iKomb - 1][index]
            //             }
            //             if (eload[ieload].ieq0[2] >= 0) {
            //                 let ieq = eload[ieload].ieq0[2]
            //                 console.log("I E Q 2", ieq)
            //                 U_total[ieq] += eload[ieload].phi0 * kombiTabelle[iKomb - 1][index]
            //             }
            //         }
            //     }
            // }


            for (j = 0; j < nNodeDisps; j++) {

                let index = nodeDisp0[j].lf - 1
                if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                    //console.log("<<<<<<<<<<<<<<< nNodeDisps >>>>>>>>>>>>>", i, nodeDisp0[j].lf, iKomb)
                    if (nodeDisp0[j].dispL[0] && !node[nodeDisp0[j].node].starr_aus[0]) {   // starr mit Ausfall: Fußpunkt
                        let ieq = node[nodeDisp0[j].node].L[0]
                        U_total[ieq] += nodeDisp0[j].dispx0 * kombiTabelle[iKomb - 1][index] / 1000
                    }
                    if (nodeDisp0[j].dispL[1] && !node[nodeDisp0[j].node].starr_aus[1]) {   // starr mit Ausfall: Fußpunkt
                        let ieq = node[nodeDisp0[j].node].L[1]
                        U_total[ieq] += nodeDisp0[j].dispz0 * kombiTabelle[iKomb - 1][index] / 1000
                    }
                    if (nodeDisp0[j].dispL[2] && !node[nodeDisp0[j].node].starr_aus[2]) {   // starr mit Ausfall: Fußpunkt
                        let ieq = node[nodeDisp0[j].node].L[2]
                        U_total[ieq] += nodeDisp0[j].phi0 * kombiTabelle[iKomb - 1][index] / 1000
                    }
                }
            }



            //console.log("U_TOTAL", u, U_total)

            innere_kraefte(iKomb);

            // Schichtenstäbe mit nichtlinearem Material: wird das Residuum größer, den Schritt halbieren (bis 1/8);
            // bricht das Hin und Her ab, wenn ein Integrationspunkt an einem Knick oder Sprung der Kennlinie liegt
            if (schicht_nl && !weg && iter > 0) {
                const gesperrt = new Set<number>()
                for (let ieload = 0; ieload < neloads; ieload++) {
                    if (eload[ieload].art === 8 && kombiTabelle[iKomb - 1][eload[ieload].lf - 1] !== 0.0)
                        for (let k = 0; k < 3; k++) if (eload[ieload].ieq0[k] >= 0) gesperrt.add(eload[ieload].ieq0[k])
                }
                const rest = () => { let z = 0.0; for (let i = 0; i < neq; i++) if (!gesperrt.has(i)) z += (R_[i] - R_internal[i]) ** 2; return z }
                let r = rest(), t = 1.0
                while (r > rest_alt && t > 0.13) {
                    t /= 2
                    for (i = 0; i < neq; i++) {
                        u[i] -= t * du[i]; u_gesamt[i] = u[i]; U_total[i] -= t * du[i]
                        u_lf[i][iKomb - 1] = u[i]
                    }
                    innere_kraefte(iKomb)
                    r = rest()
                }
                rest_alt = r
            }


            // Überprüfe Konvergenz der Verformungen und Kräfte

            {
                let zaehler = 0.0, nenner = 0.0
                for (let i = 0; i < neq; i++) {
                    zaehler += (u[i] - u_last[i]) ** 2
                    nenner += u[i] * u[i]
                }
                zaehler = Math.sqrt(zaehler)
                nenner = Math.sqrt(nenner)
                if (nenner === 0.0) eps_disp = 0.0;
                else eps_disp = zaehler / nenner;
                //write('Toleranz eps in Iterationsschritt ' + iter + ' = ' + eps_disp)

                for (let i = 0; i < neq; i++) u_last[i] = u[i];


                for (let ieload = 0; ieload < neloads; ieload++) {
                    const index = eload[ieload].lf - 1
                    if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                        if ((eload[ieload].art === 8)) {
                            for (let k = 0; k < 3; k++) {
                                if (eload[ieload].ieq0[k] >= 0) {
                                    let ieq = eload[ieload].ieq0[k]
                                    R_internal[ieq] = 0.0
                                }
                            }
                        }
                    }
                }

                zaehler = 0.0; nenner = 0.0
                for (let i = 0; i < neq; i++) {
                    zaehler += (R_[i] - R_internal[i]) ** 2
                    nenner += R_[i] * R_[i]
                }
                zaehler = Math.sqrt(zaehler)
                nenner = Math.sqrt(nenner)
                eps_force = 0.0
                if (nenner !== 0.0) eps_force = zaehler / nenner;
                // intern sehr steife Federn (starre Lager mit Ausfall oder Bauphase, geschlossene Gelenke): die
                // Federkraft c·s entsteht aus großen Termen, ihr Rundungsfehler (etwa 1e-16·c·|s|) begrenzt die
                // erreichbare Genauigkeit des Residuums – unterhalb davon gilt die Kraft als konvergiert
                let penalty = 0.0
                for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive) penalty += el[ie].penalty_skala
                if (penalty > 0.0 && zaehler <= 1.0e-14 * penalty) eps_force = 0.0

                if (ausgabe_iterationen) write(msg(str`Toleranz in Iterationsschritt ${iter}`) + ', eps_disp = ' + myFormat(eps_disp, 5, 5, 1) + ', eps_force = ' + myFormat(eps_force, 5, 5, 1))

                //for (let i = 0; i < neq; i++) R_internal[i] = R_[i];

            }

            if (it_global === 0) {     // Schiefstellung

                if (THIIO_flag === 0) {
                    schiefstellung_null(iKomb)
                } else {

                    eigenwertberechnung(iKomb, stiff, stiff_sig, u, 0)

                    let umax = 0.0, ieq = -1
                    if (maxU_node === 0 || maxU_node > nnodes) {

                        for (i = 0; i < neq; i++) {
                            if (Math.abs(u[i]) > umax) {
                                umax = Math.abs(u[i]);
                                ieq = i;
                            }
                        }
                        //console.log("UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU umax=", umax)

                    } else {
                        ieq = node[maxU_node - 1].L[maxU_dir]
                        //console.log("schief", ieq, u[ieq])
                        umax = Math.abs(u[ieq])
                    }

                    let pg_max = 0.0
                    if (umax > 0.0) {
                        let vorzeichen_U = Math.sign(u_lf[ieq][iKomb - 1])
                        if (vorzeichen_U === 0.0) vorzeichen_U = 1.0
                        let vorzeichen_umax = Math.sign(u[ieq])
                        let faktor = vorzeichen_U * vorzeichen_umax * maxU_schief / umax
                        //console.log("vorzeichen", vorzeichen_U, vorzeichen_umax, faktor)
                        for (i = 0; i < neq; i++) {
                            pg[i] = u[i] * faktor
                            if (Math.abs(pg[i]) > pg_max) pg_max = Math.abs(pg[i])
                        }
                    } else {
                        pg.fill(0.0)
                    }

                    for (i = 0; i < neq; i++) {
                        u0_komb[i][iKomb - 1] = pg[i]
                    }
                    maxValue_u0[iKomb - 1].ieq = ieq
                    maxValue_u0[iKomb - 1].u0 = pg_max

                    //console.log("pg", pg)

                }
            }

            it_global++
            if (!nur_schiefstellung) verlauf_iteration(iter, eps_disp, eps_force)

            if (nur_schiefstellung) return { konvergiert: true, singulaer: false };
            if (eps_disp < epsDisp_tol && eps_force < epsForce_tol) return { konvergiert: true, singulaer: false };

            // Schichtenstäbe mit nichtlinearem Material: aussichtslosen Versuch früh beenden (die Laststeigerung halbiert
            // dann den Schritt), wenn ein Element zu N kein ε0 findet oder das Residuum fünfmal hintereinander wächst
            // und dabei über das Zehnfache seines kleinsten Werts steigt
            if (schicht_nl && iter > 0) {
                if (!Number.isFinite(eps_force) || !Number.isFinite(eps_disp)) return { konvergiert: false, singulaer: false, aussichtslos: true }
                for (let ie = 0; ie < nelem_Balken; ie++) {
                    const e = el[ie]
                    if (e.isActive && e instanceof CSchichtStab && e.ohne_loesung) return { konvergiert: false, singulaer: false, aussichtslos: true }
                }
                n_wachsend = eps_force > eps_f_alt ? n_wachsend + 1 : 0
                eps_f_alt = eps_force
                eps_f_min = Math.min(eps_f_min, eps_force)
                if (n_wachsend >= 5 && eps_force > 10.0 * eps_f_min) return { konvergiert: false, singulaer: false, eps_force: eps_force }

                // Residuum sinkt nicht mehr bzw. zu langsam (Kraftsteuerung): g = größtes Verhältnis Fehler/Toleranz.
                // Kleinster Wert der letzten 5 Iterationen gegen den kleinsten davor; ohne Abnahme oder wenn die
                // gemessene Abnahme bis g < 1 mehr Iterationen bräuchte als übrig sind, endet der Versuch jetzt
                // (die Laststeigerung übernimmt den Schritt dann als „nicht konvergiert“, wie nach allen Iterationen)
                if (!weg) {
                    const g = Math.max(eps_force / epsForce_tol, eps_disp / epsDisp_tol)
                    g_verlauf.push(g)
                    const w = 5
                    if (g_verlauf.length >= 2 * w) {
                        const g_alt = Math.min(...g_verlauf.slice(0, g_verlauf.length - w))
                        const g_neu = Math.min(...g_verlauf.slice(g_verlauf.length - w))
                        const noetig = g_neu < g_alt ? w * Math.log(g_neu) / Math.log(g_alt / g_neu) : Infinity
                        if (iter + noetig > n_iter_max - 1) return { konvergiert: false, singulaer: false, eps_force: eps_force }
                    }
                }
            }

        }  // ende iter
        return { konvergiert: false, singulaer: false, eps_force: eps_force };
    }

    const knotenverformungen_speichern = (iKomb: number) => {
            let disp = [3]
            for (i = 0; i < nnodes; i++) {                      // Ausgabe der Verschiebungen der einzelnen Knoten im gedrehten Koordinatensystem
                for (j = 0; j < 3; j++) {
                    let ieq = node[i].L[j]
                    if (ieq === -1) {
                        disp[j] = 0
                    } else {
                        // ?? disp[j] = u[ieq] * 1000     // Umrechnung in mm und mrad
                        disp[j] = U_total[ieq] * 1000     // Umrechnung in mm und mrad
                    }
                }

                for (j = 0; j < 3; j++) {
                    disp_lf.set(i + 1, j + 1, iKomb, disp[j])
                    if (Math.abs(disp[j]) > maxValue_komb[iKomb - 1].disp) maxValue_komb[iKomb - 1].disp = Math.abs(disp[j])
                }

                // Knotenverformungen wieder einarbeiten

                // for (j = 0; j < nNodeDisps; j++) {
                //     for (let ieload = 0; ieload < neloads; ieload++) {
                //         const index = eload[ieload].lf - 1
                //         if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                //             if (nodeDisp0[j].node === i) {
                //                 //console.log("<<<<<<<<<<<<<<< nNodeDisps >>>>>>>>>>>>>", i, nodeDisp0[j].lf, iKomb)
                //                 if (nodeDisp0[j].dispx0 !== 0) {
                //                     disp[0] = nodeDisp0[j].dispx0 * kombiTabelle[iKomb - 1][index]
                //                 }
                //                 if (nodeDisp0[j].dispz0 !== 0) {
                //                     disp[1] = nodeDisp0[j].dispz0 * kombiTabelle[iKomb - 1][index]
                //                 }
                //                 if (nodeDisp0[j].phi0 !== 0) {
                //                     disp[2] = nodeDisp0[j].phi0 * kombiTabelle[iKomb - 1][index]
                //                 }
                //             }
                //         }
                //     }
                // }
                for (j = 0; j < 3; j++) disp_print.set(i + 1, j + 1, iKomb, disp[j])

            }
        }

    // Ergebnisse der Kombination iKomb in ihren Ergebnisplatz: Knotenverformungen, Schnittgrößen, Extremwerte,
    // Lagerkräfte (am Ende der Kombination und für jede Laststufe zum Abspielen, nl_stufen.ts)
    const komb_nachlauf = (iKomb: number) => {
        knotenverformungen_speichern(iKomb)
        for (ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
            if (el[ielem].isActive) el[ielem].berechneElementSchnittgroessen(ielem, iKomb - 1);
        }
        berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, iKomb - 1, true)

        for (i = 0; i < nloads; i++) {                          // Knotenlasten am Knoten abziehen

            const index = load[i].lf - 1
            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                nodi = load[i].node
                lagerkraft[nodi][0] = lagerkraft[nodi][0] + load[i].p[0] * kombiTabelle[iKomb - 1][index]
                lagerkraft[nodi][1] = lagerkraft[nodi][1] + load[i].p[1] * kombiTabelle[iKomb - 1][index]
                lagerkraft[nodi][2] = lagerkraft[nodi][2] + load[i].p[2] * kombiTabelle[iKomb - 1][index]
            }
        }

        if (nNodeDisps > 0) {
            for (let k = 0; k < nNodeDisps; k++) {
                let index = nodeDisp0[k].lf - 1
                //console.log("nodeDisp0 index", k, index, iKomb, kombiTabelle[iKomb - 1][index])
                if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                    for (let j = 0; j < 3; j++) {
                        if (nodeDisp0[k].dispL[j]) {
                            nodi = nodeDisp0[k].node
                            //console.log("nodeDisp0Force", k, j, iKomb, lagerkraft[nodi][j])
                            nodeDisp0Force.set(k, j, iKomb - 1, -lagerkraft[nodi][j]);
                            if (node[nodi].L_org[j] !== 1) lagerkraft[nodi][j] = 0.0   // kein starres Lager
                        }
                    }
                }
            }
        }

        if (nelem_Federn > 0) {                        // Federkraefte in lagerkraft[] Tabelle eintragen
            for (i = 0; i < nelem_Federn; i++) {

                let iFeder = i + nelem_Balken + nelem_koppelfedern
                //console.log("FEDER hängt an Knoten", el[iFeder].nod)
                nodi = el[iFeder].nod
                for (let j = 0; j < 3; j++) {
                    if (node[nodi].L_org[j] > 1) lagerkraft[nodi][j] = stabendkraefte._(j + 1, iFeder + 1, iKomb);
                }
            }
        }


        for (let inode = 0; inode < nnodes; inode++) {
            lagerkraefte.set(inode, 0, iKomb - 1, lagerkraft[inode][0]);
            lagerkraefte.set(inode, 1, iKomb - 1, lagerkraft[inode][1]);
            lagerkraefte.set(inode, 2, iKomb - 1, lagerkraft[inode][2]);
        }
        //for (i = 0; i < nnodesTotal; i++) {
        //    console.log("Lager", i + 1, lagerkraft[i][0], lagerkraft[i][1], lagerkraft[i][2])
        //}
    }
    // Laststufe merken: Nachlauf in den Ergebnisplatz, dort speichern; Größtwerte und lagerkraft bleiben wie vorher
    const stufe_merken_nl = (iKomb: number) => (lam: number, neu: boolean) => {
        const K = iKomb - 1
        const mv = { ...maxValue_komb[K] }
        const lk = lagerkraft.map((r) => [...r])
        komb_nachlauf(iKomb)
        stufe_merken(K, lam, neu)
        Object.assign(maxValue_komb[K], mv)
        for (let n = 0; n < lk.length; n++) for (let j = 0; j < lk[n].length; j++) lagerkraft[n][j] = lk[n][j]
    }

    nl_ausgang_text = ''
    if (bauphasen_erzwungen && nur_komb === 0) {
        write(msg('Hinweis: Bauphasen werden immer über die nichtlineare Rechnung der Kombinationen gerechnet (wie „Materialeigenschaften nichtlinear“), nichtlineare Federkennlinien wirken dabei nichtlinear.'))
    }
    for (let iKomb = 1; iKomb <= nkombinationen; iKomb++) {

        if (nur_komb > 0 && iKomb !== nur_komb) continue
        const still = nur_komb > 0

        pg.fill(0.0)
        u_last.fill(0.0);
        R_internal.fill(0.0)
        u.fill(0.0);
        R_last.fill(0.0)
        u_gesamt.fill(0.0)

        for (ielem = 0; ielem < nelemTotal; ielem++) {
            if (el[ielem].isActive) {
                el[ielem].reset_element();
            }
        }

        console.log("\n***************  K O M B I N A T I O N ", iKomb, "\n\n")
        if (!still) write("\n***************  " + komb_titel(iKomb - 1).toUpperCase().split("").join(" ") + "\n")
        verlauf_kombination(komb_titel(iKomb - 1))

        // Kette der Kombinationen (Ausgangszustände) bis iKomb, Faktoren der Gesamtlast (alle λ = 1)
        const glieder = kette(iKomb - 1, nkombinationen)
        const gestaffelt = bau && bau_ist_gestaffelt(glieder)
        if (bau) bau_anfangssystem(gestaffelt)
        // Kriechen und Schwinden: Stäbe mit Beton, Zeit 0 zu Beginn der Kette
        kr_el = []
        for (let ie = 0; ie < nelem_Balken; ie++) if (el[ie].kr_aktiv()) { kr_el.push(ie); el[ie].kr_anfang(0.0) }
        kr_zeit = 0.0
        kr_zeit_komb[iKomb - 1] = { t: 0.0, schritte: 0 }
        let trivial = glieder.length === 1 && ist_standard(get_komb_r(iKomb - 1)) && !gestaffelt && kr_el.length === 0
        const zeile = kombiTabelle[iKomb - 1]
        const setze = (f: number[]) => { for (let j = 0; j < nlastfaelle; j++) zeile[j] = f[j] }
        // Faktor auf den Bauablauf (Stufe 6c): trägt die erste Kombination der Kette nach den Bauphasen
        const k_nach_bau = glieder.find((k) => k >= nbau_r)
        // Stufe 7: mit faktor_bau_q getrennt für veränderliche Lastfälle (Kategorie) und alle übrigen
        const k_bau = glieder[0] < nbau_r && k_nach_bau !== undefined ? get_komb_r(k_nach_bau) : undefined
        const faktor_bau = k_bau ? k_bau.faktor_bau : 1.0
        const faktor_bau_q = k_bau && k_bau.faktor_bau_q !== null ? k_bau.faktor_bau_q : faktor_bau
        const fb = Array.from({ length: nlastfaelle }, (_, j) => kategorie_art(lastfall_kategorie[j] ?? '') === 'Q' ? faktor_bau_q : faktor_bau)
        const faktor_bau_schluessel = faktor_bau_q === faktor_bau ? faktor_bau : faktor_bau + '/' + faktor_bau_q
        const ke = fb.every((f) => f === 1.0) ? kombi_eingabe : kombi_eingabe.map((z, k) => k < nbau_r ? z.map((v, j) => v * fb[j]) : z)
        const f_ges = new Array(nlastfaelle).fill(0.0)
        for (const k of glieder) for (let j = 0; j < nlastfaelle; j++) f_ges[j] += ke[k][j]
        stabvorverformung_komb_berechnen(iKomb - 1, f_ges)

        it_global = 0
        ausgabe_iterationen = trivial && !still
        det_melden = trivial && !still
        let abbruch_text = ''

        if (trivial) {

            setze(f_ges)
            const r = await iteriere(iKomb, false, !still && !schicht_nl)
            if (schicht_nl && !r.konvergiert && !r.abgebrochen) {
                // Schichtenstäbe mit nichtlinearem Material: die volle Last in einem Schritt reißt so viel auf einmal,
                // dass der Newton nicht konvergiert oder die Tangente nicht positiv definit wird -> vom unbelasteten
                // Zustand aus in Laststufen (Start Δλ = 1/8, Halbieren und Verdoppeln wie bei der Laststeigerung)
                if (!still) write(msg('Volle Last in einem Schritt nicht erreicht (Schichtenstäbe nichtlinear), Rechnung in Laststufen'))
                u.fill(0.0); u_gesamt.fill(0.0); u_last.fill(0.0); U_total.fill(0.0)
                for (ielem = 0; ielem < nelemTotal; ielem++) if (el[ielem].isActive) el[ielem].reset_element()
                setze(new Array(nlastfaelle).fill(0.0))
                innere_kraefte(iKomb)
                trivial = false
                ausgabe_iterationen = false
                det_melden = false
                it_global = 0
            } else {
                if (r.abgebrochen) {
                    if (still) nl_ausgang_text = abbruch_grund()
                    else write('++++ ' + msg(str`${komb_titel(iKomb - 1)}: vom Benutzer abgebrochen`) + ' ++++')
                }
                if (r.singulaer) { det_melden = true; if (still) nl_ausgang_text = msg('Gleichungssystem singulär'); bau_ende(); return 1; }
                if (still && !(eps_disp < epsDisp_tol && eps_force < epsForce_tol)) nl_ausgang_text = msg('keine Konvergenz')
            }

        }
        if (!trivial) {

            if (THIIO_flag === 1) {
                // Schiefstellung aus der Eigenform bei der Gesamtlast der Kette (Bauzustände: am Endsystem der
                // Kette), danach wieder unbelastet
                if (gestaffelt) bau_endsystem_der_kette(glieder)
                setze(f_ges)
                const r = await iteriere(iKomb, true, true)
                if (r.singulaer) { det_melden = true; bau_ende(); return 1; }
                u.fill(0.0); u_gesamt.fill(0.0); u_last.fill(0.0)
                if (gestaffelt) bau_anfangssystem(true)
                for (ielem = 0; ielem < nelemTotal; ielem++) if (el[ielem].isActive) el[ielem].reset_element();
                innere_kraefte(iKomb)
            }
            if (gestaffelt) innere_kraefte(iKomb)

            const erg = await laststeigerung_rechnen(iKomb, glieder, ke, setze, iteriere, innere_kraefte, u, u_gesamt,
                gestaffelt ? bau_anwenden : undefined, gestaffelt ? bau_sicherung(iKomb, faktor_bau_schluessel) : undefined,
                ist_standard(get_komb_r(iKomb - 1)), schicht_nl, still ? undefined : stufe_merken_nl(iKomb))
            abbruch_text = erg.abbruch_text
            laststeigerung[iKomb - 1] = erg.ergebnis
            eps_disp = 0.0; eps_force = 0.0     // Meldungen stehen in der Schritttabelle
        }

        komb_nachlauf(iKomb)
        if (bau) bau_zustand_merken(iKomb - 1, glieder, gestaffelt, still)
        if (!still && !trivial) stufen_ende(iKomb - 1, kurve_laststeigerung(laststeigerung[iKomb - 1]!).length)

        // Berechnung alpha_cr, Knickformen

        if (still) {
            // Ausgangszustand des Zeitverlaufs: Zustände festhalten, keine Ausgabe
            const ls = laststeigerung[iKomb - 1]
            if (!trivial && ls && ls.abbruch !== '' && !(ls.gesteigert && !ls.weg)) nl_ausgang_text = ls.abbruch
            if (trivial && nl_ausgang_text === '') for (ielem = 0; ielem < nelemTotal; ielem++) if (el[ielem].isActive) el[ielem].bestaetigen_schritt()
            continue
        }

        if (THIIO_flag > 0 && neigv > 0 && abbruch_text === '') eigenwertberechnung(iKomb, stiff, stiff_sig, u, 1)

        ausgabe(iKomb, newDiv)

        if (!trivial) {
            const ls = laststeigerung[iKomb - 1]
            if (ls) write(msg('Laststeigerung') + ': ' + ls.schritte.length + ' ' + msg('Schritte') + ', λ = ' + myFormat(ls.lambda_ende, 3, 4))
            if (ls?.n_ohne_konvergenz) write(msg(str`davon ${ls.n_ohne_konvergenz} Schritte ohne Konvergenz übernommen (siehe Ereignisse)`))
            if (faktor_bau_q !== faktor_bau) write(msg('Lasten des Bauablaufs mit Faktor') + ' ' + myFormat(faktor_bau, 2, 3) + ', ' + msg('veränderliche Lastfälle mit Faktor') + ' ' + myFormat(faktor_bau_q, 2, 3))
            else if (faktor_bau !== 1.0) write(msg('Lasten des Bauablaufs mit Faktor') + ' ' + myFormat(faktor_bau, 2, 3))
            if (ls && (ls.linear_aus ?? -1) >= 0) write(msg(str`Linear überlagert: Zustand am Ende von ${komb_titel(ls.linear_aus!)} und lineare Rechnung der eigenen Lasten am System dieser Bauphase (eine Laststufe)`))
            if (abbruch_text !== '') write(abbruch_text)
        } else if (eps_disp < epsDisp_tol) {
            write(msg('Konvergenz bei den Verformungen erreicht, iter =') + ' ' + iter)
        } else {
            write('++++ ' + msg('keine Konvergenz bei den Verformungen erreicht, Anzahl der Iterationen erhöhen') + ' ++++')
            keineKonvergenzErreicht = true
        }

        if (!trivial) {
            // Meldung steht oben
        } else if (eps_force < epsForce_tol) {
            write(msg('Konvergenz bei den Kräften erreicht, iter =') + ' ' + iter)
        } else {
            write('++++ ' + msg('keine Konvergenz bei den Kräften erreicht, Anzahl der Iterationen erhöhen') + ' ++++')
            keineKonvergenzErreicht = true
        }



    }   //ende iKomb

    bau_ende()
    det_melden = true
    return 0;
}

// //---------------------------------------------------------------------------------------------------------------
// export async function alertdialog(trueButton_text: string, question_text: string) {
//     //-----------------------------------------------------------------------------------------------------------

//     const dialogAlert = new AlertDialog({
//         trueButton_Text: trueButton_text,
//         question_Text: question_text,
//     });
//     return await dialogAlert.confirm();

//     // return 1;

// }