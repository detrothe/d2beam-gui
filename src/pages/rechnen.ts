import { form_aus_querschnitt, form_werte, h0_aller_arten } from './querschnittsformen'
import { lastmassen_berechnen, lastmasse_knoten } from './lastmassen';
import { antwortspektrum, antwortspektrum_anzeige_aktualisieren } from './antwortspektrum';
import { beben_passt_zum_antwortspektrum } from './beben_spektrum';
import { multimodal_vorbereiten, richtungen_kombinieren, ueberlagern, type TMMErgebnis, type TMMHuelle } from './multimodal';
import { ausgabe_multimodal, ausgabe_verschiebung } from './ausgabe';
import { ersatzkraft_rechnen, ersatzkraft_vertikal_rechnen } from './ersatzkraft';
import { verschiebung_rechnen, type TVsKnoten } from './stockwerk';
import { ausgabe_ersatzkraft, lastfall_E_anlegen, lastfall_Ez_anlegen } from './ersatzkraft_lastfall';
import { kategorie_art, lastfall_daten_lesen, lastfall_kategorie } from './lastfall_kategorien';
declare let Module: any;
import { berechne_extremwerte, sg_zeilen } from "./extremwerte";
import { zustand_kopie, zustand_laden } from "./zustand";
import { bau_aus_el, bau_ein_el, bau_eingabestaebe, bau_lager_aus, bau_lager_ein, bau_modus, bau_versatz, get_komb_r, hat_bauphasen, hat_zeiteffekte, ist_standard, ist_wegsteuerung, kette, komb_titel, kontrollknoten_index, nbau_r, rechenliste_aufbauen, zyklus_ziele } from "./kombination_nl";
import { set_wegsteuerung, erzeuge_federgesetz, get_federkennlinie, FederAusfall, FederLinear, type Federgesetz } from "./federkennlinien";
import { el_gruppe, el_name } from "./elementnamen";
import {
    zeitverlauf,
    zeitverlauf_rechnen,
    rayleigh_koeffizienten,
    zv_index,
    daempfung_werte,
    zeitfunktion_werte,
    interpolieren,
    extrem_neu,
    extrem_dazu,
    zv_erg,
    set_zv_erg,
    set_dyn_modal,
    dyn_modal,
    ausschwingen_aktiv,
    zv_ausgang_intern,
    zv_zwischenstellen,
    starre_lager_mit_ausfall,
    type TExtrem,
    type TZVStelle,
    type TZVStatik,
    type TZVHuelle,
    type TZVFeder,
    type TZVKraft,
    type TZVFest,
    type TZVTraegheit,
    type TZVDirekt,
    type TEnergie,
    type TZeitverlauf,
    type Ausgangsart,
    G_ERDE
} from "./zeitverlauf";
import { stoss_aus_datei, type TStossLoesung, type TStosskoerper } from "./stoss";
import { cad_boxen_system } from "./cad_boxen";
import { pdelta_lager, pdelta_stab, type TPDeltaStab, type TZVPDelta } from "./zv_pdelta";
import { ModalNJ, type TDynLoesung, type TDynStoss, type TDynSystem, type TNLFeder, type Zeitintegrator } from "./zv_integration";
import { DirekteIntegration, kritischer_zeitschritt, daempfungsgrade, daempfungsmatrix_modal, daempfungsmatrix_rayleigh, steifigkeit_ohne_federn, massen_loeser, type TDirektParameter } from "./zv_direkt";
import { msg, str } from '@lit/localize';

import { TFArray2D, TFArray3D, TFArray3D_0 } from "./TFArray"

import { berechnungErfolgreich, berechnungErforderlich, berechnung_erfolgreich, System, set_System, STABWERK } from './globals'
import { TElLoads, TStabvorverformung_komb, TMaxValues, TMaxU0, TLaststeigerung, TBauZustand, ist_weglast, type TStabVerformung } from './rechnen_typen'
import { verformung_im_stab } from './verformung_im_stab'
import {
    nnodes,
    nelem,
    nelem_Balken,
    nelem_Balken_Bettung,
    nnodesTotal,
    nelemTotal,
    nloads,
    neloads,
    ntotalEloads,
    nstabvorverfomungen,
    nNodeDisps,
    nnodalMass,
    nlastfaelle,
    nkombinationen,
    nstreckenlasten,
    node,
    element,
    nodeDisp0,
    load,
    eload,
    stabvorverformung,
    nodalmass,
    maxU_node,
    set_nelemTotal,
    set_neloads,
    set_ntotalEloads,
    set_nnodalMass,
    set_nkombinationen,
    maxValue_eload,
    set_maxValue_eload,
    xmin,
    set_xmin,
    zmin,
    set_zmin,
    xmax,
    set_xmax,
    zmax,
    set_zmax,
    slmax,
    set_slmax
} from './rechnen_zustand'
import {
    stadyn,
    THIIO_flag,
    matprop_flag,
    bauphasen_erzwungen,
    matprop_zv,
    P_delta,
    dyn_N_art,
    dyn_N_nr,
    set_dyn_N_art,
    set_dyn_N_nr,
    dyn_N_veraenderlich,
    set_dyn_N_veraenderlich,
    einheit_kraft,
    faktor_einheit_kraft,
    set_berechnungsart,
    zeitintegration,
    einflusslinien,
    set_THIIO_flag,
    set_matprop_flag,
    set_bauphasen_erzwungen,
    set_matprop_zv,
    set_P_delta,
    set_einheit_kraft,
    set_faktor_einheit_kraft,
    nelTeilungen,
    set_nelTeilungen,
    set_drehmasse,
    neigv,
    set_neigv,
    dyn_neigv,
    set_dyn_neigv,
    set_ausgabe_gleichgewichtSG,
    set_nur_eingabe_ueberpruefen
} from './rechnen_optionen'
import {
    disp_lf,
    set_disp_lf,
    disp_print,
    set_disp_print,
    disp_print_kombi,
    set_disp_print_kombi,
    stabendkraefte,
    set_stabendkraefte,
    lagerkraefte,
    set_lagerkraefte,
    lagerkraefte_kombi,
    set_lagerkraefte_kombi,
    nodeDisp0Force,
    set_nodeDisp0Force,
    alpha_cr,
    set_alpha_cr,
    eigenform_print,
    set_eigenform_print,
    dyn_omega,
    set_dyn_omega,
    set_dyn_N_name,
    set_dyn_N_rubin,
    dyn_keine_masse,
    set_dyn_keine_masse,
    dyn_neigv_verlangt,
    set_dyn_neigv_verlangt,
    maxValue_dyn_eigenform,
    set_maxValue_dyn_eigenform,
    set_dyn_el_aus,
    ersatz_erg,
    set_ersatz_erg,
    mm_erg,
    set_mm_erg,
    maxValue_eigv,
    set_maxValue_eigv,
    maxValue_u0,
    maxValue_w0,
    set_maxValue_w0,
    maxValue_eload_komb,
    set_maxValue_eload_komb,
    max_S_kombi,
    set_max_S_kombi,
    max_disp_kombi,
    set_max_disp_kombi,
    max_press_kombi,
    set_max_press_kombi,
    maxM_all,
    set_maxM_all,
    maxV_all,
    set_maxV_all,
    maxN_all,
    set_maxN_all,
    maxdisp_all,
    set_maxdisp_all,
    maxpress_all,
    set_maxpress_all,
    laststeigerung,
    set_laststeigerung,
    bau_zustand_komb,
    set_bau_zustand_komb,
    zv_bau_zustand,
    set_zv_bau_zustand,
    kr_zeit_komb
} from './rechnen_ergebnisse'
import {
    nelem_Federn,
    set_nelem_Federn,
    nelem_koppelfedern
} from './rechnen_system'
import {
    el,
    neq,
    set_neq,
    kombiTabelle,
    set_kombiTabelle,
    u_lf,
    set_u_lf,
    u0_komb,
    set_u0_komb,
    U_total,
    set_U_total,
    R_internal,
    set_R_internal,
    lagerkraft,
    set_lagerkraft,
    stabvorverformung_komb,
    set_stabvorverformung_komb,
    eigenform_container_u,
    eigenform_dyn,
    set_eigenform_dyn,
    maxValue_lf,
    maxValue_komb
} from './rechnen_system'

import { testNumber, myFormat, write, write_fehler, write_hinweis, write_erfolg, output_loeschen } from './utility'
// @ts-ignore
import { drButtonPM } from "../components/dr-button-pm";

import { gauss } from "./gauss"
import { cholesky, det_cholesky } from "./cholesky"
import { eigenwerte_richtig, matrix_ist_null } from "./eigen_kontrolle";
import { starrkoerperbewegungen } from "./kinematik";
import { kinematik_dialog, type TKinematik, type TKinFigur, type TKinLager, type TKinStab } from "./kinematik_dialog";
import { CTimoshenko_beam } from "./timoshenko_beam"
import { CSchichtStab } from "./schichtenstab"
import { CBernoulliStab } from "./bernoullistab"
import { CRubinStab } from "./rubinstab"
import { rubin_knicklasten } from "./rubin_knicken"
import { ist_bernoullistab, ist_rubinstab, schicht_grad } from "./stabtypen"
import { ideelle_werte } from "./ideell"
import { bewehrungssaetze, schicht_beton } from "./schichtquerschnitt"
import {
    ohne_verbund_glied, ohne_verbund_kette, ohne_verbund_lastvektor, ohne_verbund_linear_beginn, ohne_verbund_protokoll, ohne_verbund_spannungen, ohne_verbund_tangente,
    ohne_verbund_laden, ohne_verbund_relaxieren, ohne_verbund_sichern, ohne_verbund_vorbereiten, ohne_verbund_vorhanden, ohne_verbund_zeit_beginn,
    ohne_verbund_zeitschritt_ende, ohne_verbund_zeitschritt_zurueck, ohne_verbund_zustaende
} from "./spann_ohne_verbund"
import { spannglied_laenge, spannglied_lage, spannglied_ohne_verbund, spannglieder } from "./spannglied"
import { set_wahre_tangente, zeilen_bei } from "./schicht_rechnen"
import { beton_aktiv, h0_zeilen, K_SIGMA_MAX, TBeton } from "./kriechen_ec2"
import { CTruss } from "./truss"
import { CSpring } from "./feder"
import { CKoppelfeder } from "./koppelfeder"
import { init_grafik, drawsystem, init_two, init_panel, set_unit_grafik, reset_dyn_eigenformen, ergebnisse_grafik_loeschen } from "./grafik";
import { show_controller_bettung, show_controller_pruefen, show_controller_results, show_controller_truss, zustand2_zeile_pruefen } from "../components/dr-control-panel"
import { ausgabe, ausgabe_kombinationen_Th_I_O, dyn_ausgabe, dyn_N_text, keine_masse_text, zu_viele_eigenformen_text, kontroll_text, kurve_laststeigerung } from "./ausgabe"
import { verlauf, verlauf_start, verlauf_kombination, verlauf_schritt, verlauf_iteration, verlauf_punkt, verlauf_pause, verlauf_ende, abbruch_grund } from "./nl_verlauf"
import { stufen_loeschen, stufe_merken, stufen_ende } from "./nl_stufen"
import { ausgabe_umhuellende } from "./umhuellende"
import { ausgabe_einflusslinien } from "./einfluss_ausgabe"
import { einfluss_auswerten } from "./einflusslinien"
import { einfluss_lasten_auswerten } from "./einfluss_lasten"
import { wander_auslesen, wander_lauf } from "./wanderlast"
import { set_wander_rechnen, wander_schliessen } from "./wanderlast_anzeige"
import { alertdialog, AlertDialog } from "../pages/confirm_dialog";
import { SlCheckbox } from "@shoelace-style/shoelace";
import { cad_rechnen, get_anzahl_fehler_cad, fe_knoten_ort, lagerung_zu_wenig } from "./cad_rechnen";
import {
    incr_querschnittSets,
    nQuerschnittSets,
    querschnitts_zaehler,
    querschnittset,
    set_default_querschnitt,
    set_querschnitts_zaehler,
    add_new_cross_section,
    set_querschnittRechteck
} from "./querschnitte";
import { drDialogLager } from "../components/dr-dialog_lager";
import { drDialogKnotenlast } from "../components/dr-dialog_knotenlast";
import { drDialogKnotenmasse } from "../components/dr-dialog_knotenmasse";
import { drDialogStabEigenschaften } from "../components/dr-dialog_stab_eigenschaften";
import { drDialogElementlasten } from "../components/dr-dialog_elementlasten";
import { tabellen_koepfe_formatieren } from "./tabellen_kopf";

let fatal_error = false;

let n_iterationen = 5;
let epsDisp_tol = 1.e-5
let epsForce_tol = 1.e-8

let min_mass = 0.0;

let keineKonvergenzErreicht = false;
let keineKonvergenzErreicht_eigv = false;
let alpha_cr_2_low = false;
let alpha_cr_erreicht_unter_1 = false     // Art B, Schichtenstab nichtlinear: α_cr < 1 im erreichten Zustand (fallender Ast)

let feder = [] as TSpring[]
export let kombiTabelle_txt = [] as string[]
export let lastfall_bezeichnung = [] as string[]
let maxU_schief = 0.03
let maxU_dir = 1

let ndivsl = 3;
export let art = 1;
let intArt = 2;
// statisch + Erdbeben: zweiter Durchlauf, nachdem der erste die Lasten des Lastfalls E geändert hat
let erdbeben_wiederholung = false
let erdbeben_meldung_vorlauf = ''
let erdbeben_endsystem_text = ''        // Hinweis: Eigenwerte am Endsystem des Bauablaufs
let kette_th2_linear = false        // Th. II. O. mit linearem Material, aber Ausgangszustand bzw. Laststeigerung: Rechnung über nonlinear()
// Zeitverlauf aus einer Kombination in einem Modell mit Bauphasen (Stufe 6b): Lager mit Bauphase wie in nonlinear()
// als steife Federn; System am Ende der Kette des Ausgangszustands; im Endsystem fehlende Lager (Knoten · 3 + Richtung)
let zv_bau_lager_frei = false
let zv_kette_nl = false              // Ausgangszustand aus nonlinear() (Kette „Ende von …“, Bauphasen, Kriechen)
let zv_lager_weg = new Set<number>()
let zv_verschiebung_gemeldet = false  // große Verschiebungen stehen schon bei den Hinweisen zur Zeitintegration
const VERSCHIEBUNG_GRENZE = 0.1        // größte Knotenverschiebung / Systemgröße, darüber Hinweis „fast kinematisch“
let kinematik_gezeigt = false         // Dialog mit den Starrkörperbewegungen in dieser Rechnung schon geöffnet
let nl_ausgang_text = ''           // Ergebnis von nonlinear(…, nur_komb): '' = in Ordnung, sonst Grund         // Dynamik: „nichtlinear“ gilt nur für den Zeitverlauf (FNA), System sonst linear

let stm = [] as number[][];
let U_ = [] as number[];
let R_ = [] as number[];

let print_mass = [] as number[][];

let eig_solver = 1;
let equation_solver = 3;  // 0 = cholesky Fortran, 1 = gauss, 3 = cholesky javascript
let niter_neigv = 500;

// @ts-ignore

let c_simvektoriteration: any
let c_gsl_eigenwert: any
let c_cholesky_decomp: any
let c_cholesky_2: any
let arpack_iteration: any

c_simvektoriteration = Module.cwrap("c_simvektoriteration", "number", ["number", "number", "number", "number", "number", "number", "number"]);
c_gsl_eigenwert = Module.cwrap("gsl_eigenwert", "number", ["number", "number", "number"]);
c_cholesky_decomp = Module.cwrap("c_cholesky_decomp", "number", ["number", "number", "number"]);
c_cholesky_2 = Module.cwrap("c_cholesky_2", "number", ["number", "number", "number"]);

arpack_iteration = Module.cwrap("c_arpack_iteration", "number", ["number", "number", "number", "number", "number", "number", "number"]);


const bytes_8 = 8;

//__________________________________________________________________________________________________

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

//---------------------------------------------------------------------------------------------------------------
export function setSystem(system: number) {
    //-----------------------------------------------------------------------------------------------------------

    set_System(system);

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
function showColumnsForStabwerk() {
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
// Ergebnis von rechnen(1):
//   'ok'              Berechnung erfolgreich
//   'fehler'          Eingabefehler (bzw. Abbruch), Meldungen stehen nur im Ausgabefenster des Tab Haupt
//   'fehler_gemeldet' Berechnung fehlgeschlagen, der Fehler wurde bereits per Dialog gemeldet
type RechenStatus = 'ok' | 'fehler' | 'fehler_gemeldet';

//---------------------------------------------------------------------------------------------------------------
export function alte_ergebnisse_loeschen() {
    //-----------------------------------------------------------------------------------------------------------
    // nach "neue Eingabe" und Datei einlesen: Ergebnisse der vorigen Berechnung in allen Tabs entfernen

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;

    wander_schliessen();
    output_loeschen();   // Tab Haupt

    const el_ausdruck = shadow.getElementById('id_newDiv');   // Tab Ausdruck
    if (el_ausdruck !== null) {
        el_ausdruck.remove();
    }

    ergebnisse_grafik_loeschen();   // Tab Ergebnisse
}

set_wander_rechnen(() => rechnen(1))

//---------------------------------------------------------------------------------------------------------------
export function rechnen(flag = 1): Promise<RechenStatus> {
    //-----------------------------------------------------------------------------------------------------------

    // flag = 0 : Eingabe überprüfen
    console.log("in rechnen");

    let status: Promise<RechenStatus> = Promise.resolve('fehler');
    wander_schliessen()                          // altes Ergebnis der wandernden Last, außer in ihrem eigenen Lauf
    if (verlauf.laeuft) return status            // nichtlineare Rechnung läuft noch (Verlaufsdialog)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        output_loeschen();

        fatal_error = false;
        set_dyn_el_aus([]);

        let el = shadow.getElementById('id_button_nkombinationen') as any;
        const mit_einflusslinien = (shadow.getElementById('id_stadyn') as HTMLSelectElement).value === '4'
        // Bauablauf (Stufe 6c): Phasen B1 … Bn stehen in der Rechnung vor den Kombinationen (Rechenliste)
        let nkomb_tabelle = Number(el.nel);
        let nbau = bau_modus === 0 ? 0 : Number((shadow.getElementById('id_button_nbauphasen') as any)?.nel ?? 0) || 0;   // Bauzustände „nein“: Bauablauf nicht rechnen
        if (mit_einflusslinien) {        // ohne Lastfälle und Kombinationen, sie bleiben eingegeben
            if (nbau > 0) write_hinweis(msg('Hinweis: Die Einflusslinien gelten für das Endsystem, der Bauablauf wird nicht berücksichtigt.'))
            nkomb_tabelle = 0
            nbau = 0
        }
        rechenliste_aufbauen(nbau, nkomb_tabelle);
        set_nkombinationen(nbau + nkomb_tabelle);

        el = shadow.getElementById('id_THIIO') as HTMLSelectElement;
        set_THIIO_flag(Number(el.value));

        el = shadow.getElementById('id_matprop') as HTMLSelectElement;
        set_matprop_flag(Number(el.value));

        el = shadow.getElementById('id_maxu_dir') as HTMLSelectElement;
        maxU_dir = Number(el.value);

        el = shadow.getElementById('id_maxu_schief') as HTMLInputElement;
        maxU_schief = Number(el.value.replace(/,/g, '.').trim()) / 1000.0;  // in m bzw. rad

        el = shadow.getElementById('id_neigv') as drButtonPM;
        set_neigv(Number(el.nel));

        el = shadow.getElementById('id_button_nteilungen') as any;
        set_nelTeilungen(Number(el.nel));

        el = shadow.getElementById('id_einheit_kraft_option') as HTMLOptionElement;
        set_einheit_kraft(el.value);
        if (einheit_kraft === 'kN') set_faktor_einheit_kraft(1.0);
        else set_faktor_einheit_kraft(1000.0);
        set_unit_grafik(faktor_einheit_kraft);

        el = shadow.getElementById('id_button_niter') as any;
        n_iterationen = Number(el.nel);

        el = shadow.getElementById('id_eps_disp_tol') as HTMLInputElement;
        epsDisp_tol = Number(el.value.replace(/,/g, '.').trim())

        el = shadow.getElementById('id_eps_force_tol') as HTMLInputElement;
        epsForce_tol = Number(el.value.replace(/,/g, '.').trim())

        el = shadow.getElementById('id_eig_solver_option') as any;
        eig_solver = Number(el.value);
        console.log("== id_eig_solver_option =", eig_solver)

        el = shadow.getElementById('id_ausgabe_SG_option') as any;
        // Optionswerte 'true' (Gleichgewichtsschnittgrößen) / 'false' (Nachweisschnittgrößen)
        set_ausgabe_gleichgewichtSG(el.value !== 'false');

        el = shadow.getElementById('id_P_delta_option') as any;
        if (el.value === 'true') set_P_delta(true);
        else set_P_delta(false);
        console.log("== P_delta =", P_delta)

        // Normalkraft für K − K_G in der Dynamik (vor zv_kette_nl, das davon abhängt)
        el = shadow.getElementById('id_dyn_N_art') as HTMLSelectElement;
        if (THIIO_flag === 0) set_dyn_N_art('keiner');   // Auswahl ist nur bei Th. II. Ordnung sichtbar
        else set_dyn_N_art((el?.value ?? 'keiner') as Ausgangsart);
        el = shadow.getElementById('id_dyn_N_nr') as HTMLInputElement;
        set_dyn_N_nr(Math.round(Number((el?.value ?? '1').replace(/,/g, '.').trim())));
        el = shadow.getElementById('id_dyn_N_verlauf') as HTMLSelectElement;
        set_dyn_N_veraenderlich(el?.value !== 'konstant');

        const sel = shadow.getElementById("id_stadyn") as HTMLSelectElement;
        set_berechnungsart(sel.value);   // statisch + Erdbeben: Statik wie eingestellt
        if (stadyn === 1) {
            set_THIIO_flag(0);   // Dynamik ist immer Th.I. Ordnung
            // nichtlineare Federn nur im Zeitverlauf (FNA bzw. Zeitintegration am vollen System)
            if (zeitverlauf_rechnen()) set_matprop_zv(matprop_flag)
            else set_matprop_zv(0)
            set_matprop_flag(0); // und linear (Federgelenke und Knotenfedern mit der Anfangssteifigkeit)
        }
        if (stadyn !== 1) set_matprop_zv(0)
        if (einflusslinien) {
            set_THIIO_flag(0);
            set_matprop_flag(0);
        }
        {
            // Ausgangszustand des Zeitverlaufs bzw. Zustand für die Normalkraft (K − K_G)
            const q = dyn_statik_quelle()
            const ki = zv_ausgang_intern(q.art, q.nr)
            zv_kette_nl = stadyn === 1 && (q.art === 'kombination' || q.art === 'bauablauf') && ki >= 1 && ki <= nkombinationen
                && (hat_bauphasen(nkombinationen) || kette(ki - 1, nkombinationen).length > 1
                    || kette(ki - 1, nkombinationen).some((k) => get_komb_r(k).dauer > 0 || get_komb_r(k).bis_unendlich))
            zv_bau_lager_frei = zv_kette_nl && hat_bauphasen(nkombinationen)
        }
        // Bauzustände (Stufe 6a) gehen über die Kette der Kombinationen in nonlinear(): auch bei Th. I. O. und
        // linearen Materialeigenschaften nichtlinear rechnen (lineare Federn bleiben linear)
        set_bauphasen_erzwungen(false)
        if (stadyn !== 1 && matprop_flag === 0 && (hat_bauphasen(nkombinationen) || hat_zeiteffekte(nkombinationen))) { set_matprop_flag(1); set_bauphasen_erzwungen(true) }
        // Ausgangszustand und Laststeigerung nach Th. II. O. auch mit linearem Material: gleiche Rechnung in Schritten, aber matprop_flag
        // bleibt 0 (Federkennlinien, Ausfall und Schichtenstäbe wirken linear)
        kette_th2_linear = false
        if (stadyn !== 1 && matprop_flag === 0 && THIIO_flag === 1) {
            for (let k = 0; k < nkombinationen; k++) if (!ist_standard(get_komb_r(k))) kette_th2_linear = true
        }
        console.log("== stadyn =", stadyn)

        el = shadow.getElementById('id_button_nnodalmass') as any;
        set_nnodalMass(Number(el.nel));

        el = shadow.getElementById('id_button_dyn_neigv') as any;
        set_dyn_neigv(Number(el.nel));
        set_dyn_neigv_verlangt(Number(el.nel));

        el = shadow.getElementById('id_iter_neigv') as any;
        niter_neigv = Number(el.value.replace(/,/g, '.').trim());

        el = shadow.getElementById('id_minMass') as HTMLInputElement;
        min_mass = Number(el.value.replace(/,/g, '.').trim()) / 1000.;  // von kg zu Tonnen

        el = shadow.getElementById('id_drehmasse_option') as HTMLSelectElement;
        set_drehmasse((el?.value === 'true'));

        console.log("niter_neigv = ", niter_neigv)

        console.log("== THIIO_flag", THIIO_flag, nelTeilungen, n_iterationen)

        console.log("== intAt, art", intArt, art, ndivsl)
        console.log("== maxU", maxU_node, maxU_dir, maxU_schief, neigv)

        fatal_error = cad_rechnen(flag !== 1);

        console.log("n Lastfaelle", nlastfaelle)

        if (einflusslinien) set_kombiTabelle([])
        else read_kombinationen();

        init_maxValues_eload();

        if (flag === 1) {

            set_nur_eingabe_ueberpruefen(false)
            if (!erdbeben_wiederholung) erdbeben_meldung_vorlauf = ''

            let fehler = check_input();
            if (fatal_error || fehler > 0) {
                write_fehler('\n' + msg('Eingabefehler bitte erst beheben'))
            } else {
                init_panel();
                kinematik_gezeigt = false
                zv_verschiebung_gemeldet = false
                status = calculate().then(
                    async (ret): Promise<RechenStatus> => {
                        // statisch + Erdbeben: Lastfall E geändert, die Eingabe neu lesen und noch einmal rechnen
                        if (ret === 2 && !erdbeben_wiederholung) {
                            erdbeben_wiederholung = true
                            try { return await rechnen(1) } finally { erdbeben_wiederholung = false }
                        }
                        if (ret === 0) await kinematik_nachpruefen()
                        if (ret === 0 && !einflusslinien) await verschiebungen_pruefen()     // gerechnet wird mit 1 m bzw. 1 rad
                        return (ret === 0 && berechnung_erfolgreich) ? 'ok' : 'fehler_gemeldet'
                    },
                    (e): RechenStatus => { console.error('Fehler in calculate', e); return 'fehler'; });
                // App-Test und Screenshots: Rechnung läuft (nichtlinear asynchron, siehe nl_verlauf.ts)
                ;(globalThis as any).__d2beam_rechnet = true
                status = status.finally(() => {
                    const el_ausdruck = shadow!.getElementById('id_newDiv');   // Tab Ausdruck
                    if (el_ausdruck !== null) tabellen_koepfe_formatieren(el_ausdruck);
                    zustand2_zeile_pruefen();                                   // Kriechen ist erst jetzt bekannt
                    (globalThis as any).__d2beam_rechnet = false
                })
                if (stadyn === 0) reset_dyn_eigenformen();
                show_controller_results(true);
                if (nelem_Balken_Bettung > 0 && !einflusslinien) show_controller_bettung(true); else show_controller_bettung(false);
            }
        } else { // Eingabe überprüfen

            set_nur_eingabe_ueberpruefen(true)

            calc_neq_and_springs();

            let fehler = check_input();

            if (fatal_error || fehler > 0) return status;

            // für die Grafik

            set_xmin(1.e30)
            set_zmin(1.e30)
            set_xmax(-1.e30)
            set_zmax(-1.e30)

            for (let i = 0; i < nnodes; i++) {
                if (node[i].x < xmin) set_xmin(node[i].x);
                if (node[i].z < zmin) set_zmin(node[i].z);
                if (node[i].x > xmax) set_xmax(node[i].x);
                if (node[i].z > zmax) set_zmax(node[i].z);
            }

            set_slmax(Math.sqrt((xmax - xmin) ** 2 + (zmax - zmin) ** 2))

            init_grafik(0);
            init_two();

            show_controller_pruefen(true);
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
    fehler += ohne_verbund_bauphasen_pruefen();

    // Schichtenstäbe haben ihren Querschnitt in der Liste der Schichtenquerschnitte
    let nur_schicht = nelem_Balken > 0
    for (let ielem = 0; ielem < nelem_Balken; ielem++) if (!element[ielem].schicht) nur_schicht = false
    if (nQuerschnittSets === 0 && !nur_schicht) { write_fehler(msg('Es muss mindestens 1 Querschnitt definiert sein') + '\n'); fehler++; }
    if (nelem < 1) { write_fehler(msg('Es muss mindestens 1 Element definiert sein')); fehler++; }
    if (nnodes < 2) { write_fehler(msg('Es müssen mindestens 2 Knoten definiert sein')); fehler++; }

    if (THIIO_flag === 1) {
        if (nkombinationen < 1) { write_fehler(msg('Es muss mindestens 1 Kombination definiert sein')); fehler++; }
    }

    if (fehler > 0) write(' ')
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        if (element[ielem].qname === "") { write_fehler(msg('Dem Element') + " " + (+ielem + 1) + ' ' + msg('ist kein Querschnitt zugeordnet')); fehler++; }

        for (let i = 0; i < 6; i++) {
            if (!(element[ielem].gelenk[i] === 0 || element[ielem].gelenk[i] === 1)) {
                write_fehler(msg(str`Element ${+ielem + 1}: für Gelenke nur 1 zulässig, kein Gelenk: 0 oder leere Zelle`)); fehler++;
            }
        }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < nloads; i++) {
        if (load[i].node < 0) { write_fehler(msg(str`Knotenlast ${+i + 1}: Knotennummer muss größer 0 sein`)); fehler++; }
        if (load[i].node > (nnodes - 1)) { write_fehler(msg(str`Knotenlast ${+i + 1}: Knotennummer muss <= Anzahl Knoten sein`)); fehler++; }
        if (load[i].lf < 1) { write_fehler(msg(str`Knotenlast ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (load[i].lf > nlastfaelle) { write_fehler(msg(str`Knotenlast ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < nstreckenlasten; i++) {
        if (eload[i].art < 0 || eload[i].art > 4) { write_fehler(msg(str`Streckenlast ${+i + 1}: Lastart muss zwischen 0 und 4 sein`)); fehler++; }
    }
    if (fehler > 0) write(' ')

    for (let i = 0; i < neloads; i++) {
        if (eload[i].element < 0) { write_fehler(msg(str`Elementlast ${+i + 1}: Elementnummer muss größer 0 sein`)); fehler++; }
        if (eload[i].element > (nelem - 1)) { write_fehler(msg(str`Elementlast ${+i + 1}: Elementnummer muss <= Anzahl Elemente sein`)); fehler++; }
        if (eload[i].lf < 1) { write_fehler(msg(str`Elementlast ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (eload[i].lf > nlastfaelle) { write_fehler(msg(str`Elementlast ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }

    if (fehler > 0) write(' ')

    for (let i = 0; i < nkombinationen; i++) {
        let anzahl = 0
        for (let j = 0; j < nlastfaelle; j++) {
            if (kombiTabelle[i][j] != 0.0) anzahl++;
        }
        // Bauphase ohne Lasten (nur Systemänderung, z. B. Sprieße ausbauen) ist erlaubt, ebenso eine Kombination mit
        // Ausgangszustand (z. B. Bauablauf mit Faktor, Kriechen nach dem Bauablauf)
        if (anzahl === 0 && !get_komb_r(i).bauphase && !(get_komb_r(i).ausgangszustand > 0)) { write_fehler(msg(str`An ${komb_titel(i)} ist kein Lastfall beteiligt`)); fehler++; }
    }

    if (maxU_node < 0) { write_fehler(msg('Tab Vorverformungen, Schiefstellung: Knotennummer muss >= 0 sein')) }
    if (maxU_node > nnodes) { write_fehler(msg('Tab Vorverformungen, Schiefstellung: Knotennummer muss <= Anzahl Knoten sein')) }

    for (let i = 0; i < nstabvorverfomungen; i++) {
        if (stabvorverformung[i].lf < 1) { write_fehler(msg(str`Stabvorverformung ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (stabvorverformung[i].lf > nlastfaelle) { write_fehler(msg(str`Stabvorverformung ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }

        if (stabvorverformung[i].element < 0) { write_fehler(msg(str`Stabvorverformung ${+i + 1}: Elementnummer muss größer 0 sein`)); fehler++; }
        if (stabvorverformung[i].element > (nelem - 1)) { write_fehler(msg(str`Stabvorverformung ${+i + 1}: Elementnummer muss <= Anzahl Elemente sein`)); fehler++; }
    }

    for (let i = 0; i < nNodeDisps; i++) {
        if (nodeDisp0[i].node < 0) { write_fehler(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Knotennummer muss größer 0 sein`)); fehler++; }
        if (nodeDisp0[i].node > (nnodes - 1)) { write_fehler(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Knotennummer muss <= Anzahl Knoten sein`)); fehler++; }
        if (nodeDisp0[i].lf < 1) { write_fehler(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Nummer des Lastfalls muss größer 0 sein`)); fehler++; }
        if (nodeDisp0[i].lf > nlastfaelle) { write_fehler(msg(str`(Tab Knoten) Knotenverformung ${+i + 1}: Nummer des Lastfalls muss <= Anzahl Lastfälle sein`)); fehler++; }
    }

    write('_________________________________________________________')
    const text_anzahl = msg('Anzahl Fehler in Eingabe:') + ' ' + fehler
    if (fehler > 0) {
        write_fehler(text_anzahl)
    } else {
        write(text_anzahl)
    }

    return fehler;

}

//---------------------------------------------------------------------------------------------------------------
function find_maxValues_eloads(ieload: number) {
    //-----------------------------------------------------------------------------------------------------------

    maxValue_eload.fill(0.0)

    for (let i = 0; i < ieload; i++) {
        let lf = eload[i].lf - 1
        let art = eload[i].art
        if (art >= 0 && art <= 4) {
            if (Math.abs(eload[i].pL) > maxValue_eload[lf]) maxValue_eload[lf] = Math.abs(eload[i].pL)
            if (Math.abs(eload[i].pR) > maxValue_eload[lf]) maxValue_eload[lf] = Math.abs(eload[i].pR)
        }
    }

    // jetzt die max. Streckenlasten bei Kombinationen bestimmen

    if (nkombinationen > 0) set_maxValue_eload_komb(new Array(nkombinationen).fill(0.0))

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {
        for (let ilastf = 0; ilastf < nlastfaelle; ilastf++) {
            if (kombiTabelle[iKomb][ilastf] !== 0.0) {
                let fact = kombiTabelle[iKomb][ilastf];
                for (let i = 0; i < neloads; i++) {
                    let lf = eload[i].lf - 1
                    if (lf === ilastf) {

                        let art = eload[i].art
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
function init_maxValues_eload() {
    //-----------------------------------------------------------------------------------------------------------

    set_maxValue_eload(new Array(nlastfaelle).fill(0.0))

    // jetzt die max. Streckenlasten bei Kombinationen bestimmen

    if (nkombinationen > 0) set_maxValue_eload_komb(new Array(nkombinationen).fill(0.0))

    find_maxValues_eloads(neloads);
}


//---------------------------------------------------------------------------------------------------------------
function read_kombinationen() {
    //-----------------------------------------------------------------------------------------------------------


    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        set_kombiTabelle(Array.from(Array(nkombinationen), () => new Array(nlastfaelle).fill(0.0)));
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

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let elh = shadow.getElementById("id_koppelfedern_tabelle");   // Drehwinkel bei Koppelfedern nicht anzeigen
        elh?.setAttribute("hide_column", String(9));
    }
    set_default_querschnitt('R 40x30')

}

//---------------------------------------------------------------------------------------------------------------

function calc_neq_and_springs() {

    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number

    el.length = 0
    feder.length = 0

    // Berechnung der Gleichungsnummern bestimmen der Federn

    set_nelem_Federn(0)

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
        const ausfall_moeglich = matprop_flag > 0 || starre_lager_mit_ausfall()     // auch bei der Zeitintegration
        if (ausfall_moeglich || zv_bau_lager_frei) {
            for (j = 0; j < 3; j++) {
                // ebenso ein Lager, das in einer Bauphase gesetzt oder entfernt wird (Stufe 6a), dann ohne Ausfall;
                // auch in der Dynamik, wenn der Zeitverlauf am Ende einer Kette mit Bauphasen beginnt (Stufe 6b)
                const bau_lager = (bau_lager_ein[i] ?? -1) >= 0 || (bau_lager_aus[i] ?? -1) >= 0
                if (j === 2 && nur_fw[i]) continue
                if (node[i].L[j] === 1 && ((ausfall_moeglich && (node[i].ausfall?.[j] ?? 0) !== 0) || bau_lager)) {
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
            set_nelemTotal(nelemTotal + 1);
            set_nelem_Federn(nelem_Federn + 1);

        }
    }

    set_neq(0);
    for (i = 0; i < nnodesTotal; i++) {

        if (node[i].is_used) {   // nur Knoten berücksichtigen, an denen Stäbe oder Federn hängen

            for (j = 0; j < 3; j++) {
                if (Math.abs(node[i].L[j]) === 1) {
                    node[i].L[j] = -1;
                } else {
                    node[i].L[j] = neq;
                    set_neq(neq + 1);
                }
            }
        } else {
            for (j = 0; j < 3; j++) node[i].L[j] = -1;
            write_hinweis('\n' + msg(str`Warnung: An Knoten ${+i + 1} hängt kein Element`))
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

    set_laststeigerung([])              // keine alte Last-Verformungs-Kurve zeigen
    stufen_loeschen()                   // Laststufen der letzten nichtlinearen Rechnung (nl_stufen.ts)

    //-----------------------------------------------------------------------------------------------------------
    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number

    let ielem: number

    keineKonvergenzErreicht = false;
    keineKonvergenzErreicht_eigv = false;
    set_dyn_keine_masse(false)
    alpha_cr_2_low = false;
    alpha_cr_erreicht_unter_1 = false;

    let startTime: any
    let endTime: any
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

                    set_ntotalEloads(ntotalEloads + 1);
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

                    set_ntotalEloads(ntotalEloads + 1);
                }
            }
        }

        set_neloads(ntotalEloads);

        if (THIIO_flag === 1 || matprop_flag === 1 || matprop_zv > 0 || zv_kette_nl) {     // matprop_zv, zv_kette_nl: Ausgangszustand des Zeitverlaufs

            stabvorverformung_komb.length = 0
            set_stabvorverformung_komb(Array(nelem));
            for (i = 0; i < nelem; i++) {
                stabvorverformung_komb[i] = Array(nkombinationen);
                for (j = 0; j < nkombinationen; j++) {
                    stabvorverformung_komb[i][j] = new TStabvorverformung_komb;
                }
            }
            maxValue_w0.length = 0
            set_maxValue_w0(Array(nkombinationen).fill(0.0))

            for (ielem = 0; ielem < nelem; ielem++) {
                for (let ikomb = 0; ikomb < nkombinationen; ikomb++) {
                    stabvorverformung_komb[ielem][ikomb].w0a = 0.0
                    stabvorverformung_komb[ielem][ikomb].w0e = 0.0
                    stabvorverformung_komb[ielem][ikomb].w0m = 0.0
                    for (i = 0; i < nstabvorverfomungen; i++) {
                        if (stabvorverformung[i].element === ielem) {
                            const index = stabvorverformung[i].lf - 1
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

        }

        // für die Grafik

        set_xmin(1.e30)
        set_zmin(1.e30)
        set_xmax(-1.e30)
        set_zmax(-1.e30)

        for (i = 0; i < nnodes; i++) {
            if (node[i].x < xmin) set_xmin(node[i].x);
            if (node[i].z < zmin) set_zmin(node[i].z);
            if (node[i].x > xmax) set_xmax(node[i].x);
            if (node[i].z > zmax) set_zmax(node[i].z);
        }

        set_slmax(Math.sqrt((xmax - xmin) ** 2 + (zmax - zmin) ** 2))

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
        if (nkombinationen > 0) set_maxValue_eigv(Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0)));

        console.log("Anzahl Gleichungen: ", neq)

        let emodul: number = 0.0, ks: number = 0.0, wichte: number = 0.0, definedQuerschnitt = 1
        let querdehnzahl: number = 0.3, schubfaktor: number = 0.833, zso: number = 0.0, alphaT = 0.0, faktor_dehn = 1.0
        let height: number = 0.0, width = 0.0
        let Iy: number = 0.0, area: number = 0.0, b: number;
        let lmj: number = 0, nod1: number, nodi: number

        let breite: number[] = Array(2)
        let abstand: number[] = Array(2)

        console.log("NELEM=", nelem)
        for (ielem = 0; ielem < nelem; ielem++) {

            // get material data

            if (System === STABWERK && element[ielem].schicht) {      // Schichtenstab: Querschnitt aus Schichten
                const st = new CSchichtStab()
                el.push(st)
                const sd = element[ielem].schicht!
                st.setSchichtDaten(sd)
                if (bau_modus === 2) {                                   // Kriechen und Schwinden; h0 = 0: 2 A / u in der Elementmitte
                    st.kr_beton = schicht_beton(sd.q)
                    st.kr_h0 = sd.q.beton && sd.q.beton.h0 > 0.0 ? sd.q.beton.h0 : h0_zeilen(zeilen_bei(sd, (sd.xa + sd.xe) / 2.0))
                    if (!beton_aktiv(st.kr_beton) && st.hat_relaxation()) st.kr_beton = new TBeton()   // nur Relaxation des Spannstahls
                }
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

                height = querschnittset[index].height / 100.0     // in m
                width = querschnittset[index].width / 100.0     // in m
                // Rechteck: Schwerpunkt immer in halber Höhe. Der automatisch angelegte Querschnitt und ältere Dateien haben hier zso = 0
                if (definedQuerschnitt === 1) zso = height / 2.0
                if (definedQuerschnitt === 1) {
                    b = width
                    area = width * height
                    Iy = area * height * height / 12.0
                    console.log("A, Iy", area, Iy)
                } else {
                    Iy = querschnittset[index].Iy / 100000000.0
                    area = querschnittset[index].area / 10000.0
                    // I-Querschnitt, Rohr, Vollkreis: aus den Maßen statt der gerundeten Werte des Dialogs
                    const form = form_werte(form_aus_querschnitt(querschnittset[index]))
                    if (form !== null) {
                        Iy = form.I / 100000000.0
                        area = form.A / 10000.0
                    }
                    b = Math.sqrt(area * area * area / Iy / 12.0)      // in m
                    console.log("BREITE=", b, Iy)
                }
                breite[0] = b
                breite[1] = b
                abstand[0] = 0.0
                abstand[1] = height

            }

            if (System === STABWERK) {
                if (element[ielem].elTyp > 0 && element[ielem].elTyp < 4) {
                    el.push(new CTruss());
                    el[ielem].stabtyp = element[ielem].elTyp;
                }
                else if (ist_bernoullistab(element[ielem].elTyp)) {     // Bernoulli-Stab mit normalem Querschnitt
                    const st = new CBernoulliStab()
                    st.grad = schicht_grad(element[ielem].elTyp)
                    st.faktor_dehn = faktor_dehn
                    el.push(st)
                }
                else if (ist_rubinstab(element[ielem].elTyp)) {         // exakte Lösung nach Th. II. O.
                    const st = new CRubinStab()
                    st.faktor_dehn = faktor_dehn
                    el.push(st)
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
            const voute = element[ielem].voute
            if (voute && el[ielem] instanceof CRubinStab) (el[ielem] as CRubinStab).set_voute(voute)
            const idl = element[ielem].ideell
            if (idl && el[ielem] instanceof CTimoshenko_beam) {
                // Biegestab mit Bewehrung bzw. Spannglied: ideelle Querschnittswerte, Systemlinie in der ideellen Schwerachse
                const w = ideelle_werte(area, Iy, zso, height, emodul / 1000.0, idl)
                ;(el[ielem] as CTimoshenko_beam).set_ideell(w, idl.mit_spannglied)
            }
            if ((el[ielem] instanceof CTimoshenko_beam || el[ielem] instanceof CTruss) && bau_modus === 2 && beton_aktiv(querschnittset[index].beton)) {
                // Kriechen und Schwinden (Stufe 6b); h0 = 0: 2 A / u aus dem Querschnitt
                const b = querschnittset[index].beton!
                el[ielem].kr_beton = b
                el[ielem].kr_h0 = b.h0 > 0.0 ? b.h0 : h0_aller_arten(querschnittset[index])
            } else if (bau_modus === 2 && el[ielem] instanceof CTimoshenko_beam && (el[ielem] as CTimoshenko_beam).hat_relaxation()) {
                // nur Relaxation des Spannstahls: der Beton bekommt weder Kriechen noch Schwinden
                el[ielem].kr_beton = new TBeton()
                el[ielem].kr_h0 = 100.0
            }
            el[ielem].initialisiereElementdaten(ielem)
        }

        // Koppelfedern addieren

        for (let ifeder = 0; ifeder < nelem_koppelfedern; ifeder++) {
            el.push(new CKoppelfeder(element[ifeder + nelem_Balken].mat_koppelfeder));
            el[ifeder + nelem_Balken].initialisiereElementdaten(ifeder + nelem_Balken)
        }
        find_maxValues_eloads(neloads);  // Skalierung für grafiache Darstellung der Streckenlasten, jetzt mit Eigengewicht

        if (stadyn > 0) lastmassen_berechnen(lastfaktoren_bauablauf());   // Massen aus Lasten (Stufe 7, EN 1998-1, 3.2.4)

        // Federn addieren

        for (let ifeder = 0; ifeder < nelem_Federn; ifeder++) {
            el.push(new CSpring(feder[ifeder].getNode(), feder[ifeder].getKx(), feder[ifeder].getKz(), feder[ifeder].getKphi()))
            el[ifeder + nelem_Balken + nelem_koppelfedern].initialisiereElementdaten(ielem)
        }

        // starre Lager mit Ausfall (nichtlinear): Federsteifigkeit 10^6-mal die größte Diagonale der Elementsteifigkeiten
        if (nelem_Federn > 0 && (matprop_flag > 0 || starre_lager_mit_ausfall() || zv_bau_lager_frei)) {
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

        set_R_internal(Array(neq));

        const R = Array(neq);
        const u = Array(neq);

        set_lagerkraft(Array.from(Array(nnodesTotal), () => new Array(3).fill(0.0)));

        if (stadyn > 0) {
            print_mass = Array.from(Array(neq), () => new Array(neq));    // Gesamtmassenmatrix für Ausdruck
        }

        if (nkombinationen > 0) {
            set_max_S_kombi(Array.from(Array(3), () => new Array(nkombinationen).fill(0.0)));
            set_max_disp_kombi(Array(nkombinationen).fill(0.0))
            set_max_press_kombi(Array(nkombinationen).fill(0.0))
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
        set_ersatz_erg(null)
        set_mm_erg(null)

        mm_anteile = null

        // zu wenige Lager: nicht rechnen, nur zeigen, wie sich das System bewegen kann
        if (lagerung_zu_wenig) {
            const text = msg('Es gibt keine ausreichende Lagerung')
            write_fehler('\nꚚ ' + text)
            if (!(await kinematik_zeigen(text))) alertdialog('ok', text)
            return 1
        }

        // statisch + Erdbeben (Stufe 7): erst Eigenwerte und Antwortspektrum (linear, Th. I. O.), dann die Statik
        // aller Lastfälle und Kombinationen wie eingestellt, mit dem Lastfall E aus dem Ersatzkraftverfahren
        let erdbeben_meldung = ''
        if (stadyn === 2) {
            const m = await erdbeben_vorab(stiff)
            if (m === null) return 2
            erdbeben_meldung = m
        }

        if (stadyn !== 1) {

            if (matprop_flag === 1 || kette_th2_linear) {   // nichtlineare Berechnung
                await nonlinear(stiff, R, u, newDiv)
            }

            else if (THIIO_flag === 0) { // Theorie I.Ordnung

                if (await statik_th1(stiff, R, u, newDiv, !einflusslinien) !== 0) return 1;
                if (wander_lauf) {                               // eigener Lauf der wandernden Last: ohne Ausgabe und Grafik
                    wander_auslesen()
                    return 3
                }
                if (einflusslinien) {
                    einfluss_auswerten()
                    einfluss_lasten_auswerten()
                    ausgabe_einflusslinien(newDiv)
                }
            }

            // -------------------------------------------------------------------------------------------------------  T H  II.  O R D N U N G

            else if (THIIO_flag === 1) {

                let eps_disp = 1.0, eps_force = 0.0, iter = 0

                if (nkombinationen < 1) {
                    const question_Text = msg("Es muss mindestens eine Kombination definiert sein")
                    alertdialog('ok', question_Text);

                    return 1;
                }

                const stiff_sig = Array.from(Array(neq), () => new Array(neq).fill(0.0));

                set_disp_lf(new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen));
                set_disp_print(new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen));
                set_u_lf(Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0)));
                set_u0_komb(Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0)));

                const u_last = Array(neq);

                set_stabendkraefte(new TFArray3D(1, 6, 1, nelemTotal, 1, nkombinationen));
                set_lagerkraefte(new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1));
                if (nNodeDisps > 0) { set_nodeDisp0Force(new TFArray3D_0(nNodeDisps, 3, nkombinationen)); nodeDisp0Force.zero(); }
                eigenform_container_u.length = 0
                for (let i = 0; i < nkombinationen; i++) {
                    let b = new TFArray2D(0, neq - 1, 1, neigv)
                    b.zero();
                    eigenform_container_u.push(b)
                }
                set_alpha_cr(Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0)));

                for (ielem = 0; ielem < nelem; ielem++) {
                    if (el[ielem].isActive) {
                        for (let ieload = 0; ieload < neloads; ieload++) {
                            if ((eload[ieload].element === ielem) && !ist_weglast(eload[ieload].art)) el[ielem].berechneElementlasten(ieload)
                        }
                    }
                }

                ohne_verbund_vorbereiten(nkombinationen, false)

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

                    ohne_verbund_linear_beginn(iKomb)

                    for (iter = 0; iter < n_iterationen; iter++) {

                        console.log("_________________  I T E R  = ", iter, " ___________________")

                        for (i = 0; i < neq; i++) stiff[i].fill(0.0);
                        for (i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

                        R.fill(0.0);
                        u.fill(0.0);
                        R_internal.fill(0.0)

                        for (ielem = 0; ielem < nelemTotal; ielem++) {

                            if (el[ielem].isActive) {

                                el[ielem].berechneElementsteifigkeitsmatrix(iter);
                                el[ielem].addiereElementsteifigkeitmatrix(stiff)
                            }
                        }
                        ohne_verbund_tangente(stiff)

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

                        //  und jetzt noch die normalen Elementlasten

                        for (ielem = 0; ielem < nelemTotal; ielem++) {

                            if (el[ielem].isActive) {

                                for (let ieload = 0; ieload < neloads; ieload++) {
                                    if (eload[ieload].element === ielem) {
                                        const index = eload[ieload].lf - 1
                                        if (kombiTabelle[iKomb - 1][index] !== 0.0) {

                                            if (ist_weglast(eload[ieload].art) || el[ielem].lasten_haengen_von_N()) el[ielem].berechneElementlasten(ieload)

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

                        if (iter > 0) {

                            let pel = new Array(10).fill(0.0)

                            for (ielem = 0; ielem < nelem; ielem++) {
                                if (el[ielem].isActive) {
                                    el[ielem].berechneElementlasten_Vorverformung(pel, pg, iKomb - 1)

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

                                    for (let k = 0; k < 3; k++) {

                                        if (eload[ieload].ieq0[k] >= 0) {
                                            let ieq = eload[ieload].ieq0[k]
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
                            R_[i] = R[i];
                        }
                        ohne_verbund_lastvektor(iKomb, R)       // nach R_: der Anteil steckt in den Stabkräften (R_internal)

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

                            if (await kinematik_zeigen(msg('Steifigkeitsmatrix nicht positiv definit in Kombination') + ' ' + iKomb + '.')) return 1;

                            const dialogAlert = new AlertDialog({
                                trueButton_Text: "ok",
                                question_Text: msg('Steifigkeitsmatrix nicht positiv definit in Kombination') + " " + iKomb + ". " +
                                    "<br>" + msg('Mögliche Ursachen: Lasten zu hoch in dieser Kombination. Tritt die Meldung auch bei einer Berechnung nach Th. I. Ordnung auf, dann ist das System kinematisch.'),
                            });
                            await dialogAlert.confirm();

                            return 1;
                        }

                        for (i = 0; i < neq; i++) u[i] = R[i];
                        for (i = 0; i < neq; i++) U_[i] = R[i];

                        for (i = 0; i < neq; i++) {
                            u_lf[i][iKomb - 1] = u[i]
                        }

                        // Rückrechnung

                        let force: number[] = Array(6)

                        ohne_verbund_spannungen(iKomb, u)
                        for (ielem = 0; ielem < nelemTotal; ielem++) {
                            if (el[ielem].isActive) {
                                force = el[ielem].berechneInterneKraefte(ielem, iKomb, iter, u);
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

                                } else {
                                    ieq = node[maxU_node - 1].L[maxU_dir]
                                    umax = Math.abs(u[ieq])
                                }

                                // Rubin-Stab: ohne Vorgabe eines Knotens zählt auch die größte Auslenkung zwischen den Knoten
                                let innen: { umax: number, vorzeichen: number } | null = null
                                if (maxU_node === 0 || maxU_node > nnodes) innen = rubin_groesste_auslenkung(iKomb, umax)
                                if (innen) umax = innen.umax

                                let pg_max = 0.0
                                rubin_schiefstellung(iKomb, 0.0)
                                if (umax > 0.0) {
                                    let vorzeichen_U = 1.0, vorzeichen_umax = 1.0
                                    if (innen) {
                                        vorzeichen_U = innen.vorzeichen
                                        pg_max = Math.abs(maxU_schief)
                                    } else {
                                        vorzeichen_U = Math.sign(u_lf[ieq][iKomb - 1])
                                        if (vorzeichen_U === 0.0) vorzeichen_U = 1.0
                                        vorzeichen_umax = Math.sign(u[ieq])
                                    }
                                    let faktor = vorzeichen_U * vorzeichen_umax * maxU_schief / umax
                                    rubin_schiefstellung(iKomb, faktor)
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

                            } else {
                                u.fill(0.0);
                                rubin_schiefstellung(iKomb, 0.0)
                                for (i = 0; i < neq; i++) {
                                    u0_komb[i][iKomb - 1] = pg[i]
                                }
                                maxValue_u0[iKomb - 1].ieq = 0
                                maxValue_u0[iKomb - 1].u0 = 0.0
                            }

                        }

                        if (eps_disp < epsDisp_tol && eps_force < epsForce_tol) break;

                    }  // ende iter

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
                            if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                                for (let j = 0; j < 3; j++) {
                                    if (nodeDisp0[k].dispL[j]) {
                                        nodi = nodeDisp0[k].node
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

                    // Berechnung alpha_cr, Knickformen

                    if (neigv > 0) eigenwertberechnung(iKomb, stiff, stiff_sig, u, 1);

                    ausgabe(iKomb, newDiv)
                    rubin_meldungen()

                    for (const zeile_p of ohne_verbund_protokoll(kombiTabelle, komb_titel, () => false, iKomb - 1)) write(zeile_p)

                    if (eps_disp < epsDisp_tol) {
                        write(msg('Konvergenz bei den Verformungen erreicht') + ', iter = ' + iter)
                    } else {
                        write_fehler(msg('++++ keine Konvergenz bei den Verformungen erreicht, Anzahl der Iterationen erhöhen ++++'))
                        keineKonvergenzErreicht = true
                    }

                    if (eps_force < epsForce_tol) {
                        write(msg('Konvergenz bei den Kräften erreicht') + ', iter = ' + iter)
                    } else {
                        write_fehler(msg('++++ keine Konvergenz bei den Kräften erreicht, Anzahl der Iterationen erhöhen ++++'))
                        keineKonvergenzErreicht = true
                    }

                }   //ende iKomb

            }

            if (!einflusslinien) ausgabe_umhuellende(newDiv)   // Umhüllende über Kombinationen (Stufe 6d)
        }
        if (stadyn === 1) {
            // statischer Ausgangszustand des Zeitverlaufs (Th. I. O., eigene Matrix, ohne Ausgabe der Statik)
            let statik: TZVStatik | null = null
            let statik_ok = true
            // nichtlineare Federn des Zeitverlaufs (FNA, Stufe 5d), eigene Federgesetze mit Zustand
            const nl: TZVNL = zeitverlauf_rechnen() ? zv_nl_federn() : { federn: [], herkunft: [] }
            // Ende einer Kette mit Bauphasen bzw. Kriechen (Stufe 6b): Ausgangszustand aus nonlinear(), Dynamik mit dem
            // System am Ende der Kette
            set_zv_bau_zustand(null)
            zv_lager_weg = new Set<number>()
            if (zeitverlauf_rechnen() && zeitverlauf.ausgang_art !== 'keiner' && (nl.federn.length > 0 || zv_kette_nl)) {
                statik = await zv_ausgangszustand_nl(nl, R, u, newDiv)
                statik_ok = statik !== null
            } else if (zeitverlauf_rechnen() && zeitverlauf.ausgang_art !== 'keiner') {
                const z = zeitverlauf
                const anzahl = z.ausgang_art === 'lastfall' ? nlastfaelle : z.ausgang_art === 'bauablauf' ? nbau_r : nkombinationen - nbau_r
                if (!(z.ausgang_nr >= 1 && z.ausgang_nr <= anzahl)) {
                    write_fehler(msg(str`Zeitverlauf: den Ausgangszustand ${zv_ausgang_name()} gibt es nicht`))
                    statik_ok = false
                } else {
                    const st = Array.from(Array(neq), () => new Array(neq).fill(0.0))
                    if (await statik_th1(st, R, u, newDiv, false) !== 0) return 1;
                    statik = zv_ausgangszustand()
                }
            }
            // Normalkraft für K − K_G (nur Druck): Ausgangszustand des Zeitverlaufs, sonst eigener Zustand ohne
            // Überlagerung im Zeitverlauf
            let statik_N: TZVStatik | null = null
            set_dyn_N_name('')
            set_dyn_N_rubin(el.some((e: any) => e.isActive && e instanceof CRubinStab))
            if (dyn_N_art !== 'keiner') {
                if (zeitverlauf_rechnen() && zeitverlauf.ausgang_art !== 'keiner') {
                    statik_N = statik
                } else {
                    statik_N = await dyn_N_zustand(R, u, newDiv)
                    if (statik_N === null) {
                        write_fehler(msg('Ꚛ FEHLER - Eigenwerte ohne K − K_G gerechnet'))
                        keineKonvergenzErreicht = true
                        statik_ok = false
                    }
                }
            }
            if ((statik || statik_N) && zv_bau_zustand) {
                const neu = zv_endsystem(zv_bau_zustand)
                for (const fe of nl.federn) fe.ieq = fe.ieq.map((ieq) => ieq >= 0 ? neu[ieq] : -1)
            }
            const N_el = statik_N ? dyn_normalkraefte(statik_N) : null
            if (statik_N) {
                set_dyn_N_name(statik_N.name)
                write(dyn_N_text())
            }
            const mass_matrix = Array.from(Array(neq), () => new Array(neq).fill(0.0));
            dyn_eigenwert(stiff, mass_matrix, N_el, statik_N);
            const Mphi = dyn_modal_rechnen(mass_matrix);
            if (zeitverlauf_rechnen() && statik_ok) {
                const ohne_eigenformen = zeitintegration && zeitverlauf.daempfung === 'rayleigh'
                // ohne Masse geht nur die Zeitintegration ohne modale Dämpfung (z. B. Stoß auf einen masselosen Träger)
                const ohne_masse_moeglich = zeitintegration && !daempfung_werte(zeitverlauf, dyn_omega).some((xi) => xi !== 0.0)
                if (dyn_keine_masse && !ohne_eigenformen && !ohne_masse_moeglich) write_fehler(msg('Zeitverlauf: nicht gerechnet, das System hat keine Masse'))
                else if (keineKonvergenzErreicht_eigv && !ohne_eigenformen) write_fehler(msg('Zeitverlauf: wegen der nicht konvergierten Eigenwertberechnung nicht gerechnet'))
                else dyn_zeitverlauf(stiff, mass_matrix, Mphi, statik, statik_N, nl);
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
            write_fehler(msg('Ꚛ FEHLER - In mindestens einem Lastfall wurde die Krafttoleranz nicht eingehalten'))

            const dialogAlert = new AlertDialog({
                trueButton_Text: "ok",
                question_Text: msg('In mindestens einem Lastfall wurde die Krafttoleranz nicht eingehalten.') +
                    "<br>" + msg('Mögliche Ursache: Das System ist kinematisch.') +
                    "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
            });
            await dialogAlert.confirm();
        }
        else if (keineKonvergenzErreicht || alpha_cr_2_low || keineKonvergenzErreicht_eigv || (dyn_keine_masse && zv_erg === null)) {
            if (dyn_keine_masse && zv_erg === null) {
                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: keine_masse_text(),
                });
                await dialogAlert.confirm();
            }

            if (keineKonvergenzErreicht) {
                write_fehler('Ꚛ ' + msg('FEHLER - Es gab in mindestens einer Kombination keine Konvergenz der Verformungen/Kräfte'))

                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: msg('In mindestens einer Kombination keine Konvergenz der Verformungen/Kräfte erreicht.') +
                        "<br>" + msg('Mögliche Lösungen: Iterationen erhöhen oder Lasten reduzieren oder Querschnitte vergrößern. Kinematiken überprüfen.') +
                        "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
                });
                await dialogAlert.confirm();
            }

            if (keineKonvergenzErreicht_eigv) {
                write_fehler(msg('Ꚛ FEHLER - Es gab in mindestens einer Kombination keine Konvergenz der Eigenwerte'))

                const dialogAlert = new AlertDialog({
                    trueButton_Text: "ok",
                    question_Text: msg('In mindestens einer Kombination keine Konvergenz der Eigenwerte erreicht.') +
                        "<br>" + msg('Mögliche Lösungen: Anderen Eigenwertlöser probieren, und/oder Anzahl der Eigenwerte reduzieren, siehe Tab Pro.') +
                        "<br>" + msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'),
                });
                await dialogAlert.confirm();
            }
            if (alpha_cr_2_low) {
                write_fehler(msg('Ꚛ FEHLER - In mindestens einer Kombination war alpha_cr') + ' < 1')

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
            if (alpha_cr_erreicht_unter_1) write_hinweis(msg('Hinweis: α_cr < 1 im erreichten Zustand (Schichtenstäbe nichtlinear, Th. II. O.): der Zustand liegt hinter dem Höchstwert der Last-Verformungs-Kurve, unter Laststeuerung wäre er nicht stabil'))
            write_erfolg(msg('Berechnung erfolgreich beendet') + ' ✔')
            berechnungErfolgreich(true);
        }
    }
    return 0;
}

//---------------------------------------------------------------------------------------------------------------
function knotenmassen_addieren(mass_matrix: number[][], mit_mindestmasse = true) {
    //-----------------------------------------------------------------------------------------------------------
    // Knotenmassen, Knotenmassen aus Lasten und Mindestmasse
    let lmj: number
    for (let i = 0; i < nnodalMass; i++) {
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

    if (mit_mindestmasse && min_mass > 0.0) {
        for (let i = 0; i < neq; i++) {  // Diagonalelemente ohne Masse mit min_mass belegen
            if (mass_matrix[i][i] === 0.0) mass_matrix[i][i] = min_mass;
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
function eigen_hinweis_text(loeser: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Löser 1 = simultane Vektoriteration, 2 = ARPACK
    if (loeser === 1) return msg('Hinweis: die Vektoriteration hat nicht die richtigen Eigenwerte gefunden (Sturm-Kontrolle); gerechnet mit dem Löser GSL')
    return msg('Hinweis: ARPACK hat nicht die richtigen Eigenwerte gefunden (Sturm-Kontrolle); gerechnet mit dem Löser GSL')
}

//---------------------------------------------------------------------------------------------------------------
function loeser_zeit_ausgeben(loeser: number, zeit: number) {
    //-----------------------------------------------------------------------------------------------------------
    // reine Rechenzeit des Eigenwertlösers in ms, ohne Aufbau der Matrizen und Sturm-Kontrolle
    let name = 'GSL'
    if (loeser === 1) {
        name = msg('simultane Vektoriteration')
    } else if (loeser === 2) {
        name = 'ARPACK'
    } else if (loeser === 3) {
        name = msg('Einschachteln, Rubin-Stäbe')
    }
    write(msg('Rechenzeit des Eigenwertlösers') + ' (' + name + '): ' + myFormat(zeit, 1, 1) + ' msec')
}

//---------------------------------------------------------------------------------------------------------------
function masse_rang(mass_matrix: number[][], n_max: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Rang der Massenmatrix = Zahl der Eigenwerte mit endlicher Frequenz, gezählt nur bis n_max. Cholesky-Zerlegung mit
    // Pivotsuche, auf die Diagonale 1 bezogen (Verschiebungen in t und Verdrehungen in tm² vergleichbar)
    const skal = new Array(neq).fill(0.0)
    const rest = new Array(neq).fill(0.0)           // Diagonale nach Abzug der schon gefundenen Spalten
    for (let i = 0; i < neq; i++) {
        if (mass_matrix[i][i] > 0.0) {
            skal[i] = 1.0 / Math.sqrt(mass_matrix[i][i])
            rest[i] = 1.0
        }
    }
    const spalten: number[][] = []
    while (spalten.length < n_max) {
        let p = -1
        for (let i = 0; i < neq; i++) {
            if (rest[i] > 1e-12 && (p < 0 || rest[i] > rest[p])) p = i
        }
        if (p < 0) break
        const spalte = new Array(neq).fill(0.0)
        const wurzel = Math.sqrt(rest[p])
        for (let i = 0; i < neq; i++) {
            let s = skal[i] * mass_matrix[i][p] * skal[p]
            for (let k = 0; k < spalten.length; k++) s -= spalten[k][i] * spalten[k][p]
            spalte[i] = s / wurzel
        }
        for (let i = 0; i < neq; i++) rest[i] -= spalte[i] ** 2
        rest[p] = 0.0
        spalten.push(spalte)
    }
    return spalten.length
}

// Eigenwerte mit Rubin-Stäben: die Stäbe und die Massenmatrix aller anderen Elemente mit den Knotenmassen, sonst null
let dyn_rubin: { staebe: CRubinStab[], M_rest: number[][] } | null = null

//---------------------------------------------------------------------------------------------------------------
function dyn_lastfaktoren(): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Lastfaktoren des Zustands für die Normalkraft (K − K_G), Rubin-Stäbe brauchen daraus den Verlauf N(x) im Stab
    const quelle = dyn_statik_quelle()
    const faktoren: number[] = new Array(nlastfaelle).fill(0.0)
    if (quelle.art === 'lastfall') {
        faktoren[quelle.nr - 1] = 1.0
        return faktoren
    }
    const k = zv_ausgang_intern(quelle.art, quelle.nr)
    for (let lf = 0; lf < nlastfaelle; lf++) faktoren[lf] = kombiTabelle[k - 1][lf]
    return faktoren
}

//---------------------------------------------------------------------------------------------------------------
function rubin_dyn_eigenformen(rubin_nr: number[], K_rest: number[][], M_rest: number[][], omega_ptr: number, eigenform_ptr: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Eigenfrequenzen und Eigenformen von Systemen mit Rubin-Stäben (rubin_knicken.ts mit α = ω²), Ergebnis wie bei den
    // Eigenwertlösern im Speicher. K_rest, M_rest ohne die Rubin-Stäbe
    const staebe = rubin_nr.map((ie) => el[ie] as CRubinStab)
    dyn_rubin = { staebe: staebe, M_rest: M_rest }
    const formen = rubin_knicklasten(staebe.map((st) => st.dyn_stab()), K_rest, M_rest, new Set<number>(), neq, dyn_neigv, true, 1.0e20)

    const omega = new Float64Array(Module.HEAPF64.buffer, omega_ptr, dyn_neigv)
    const figuren = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * dyn_neigv)
    const masse: number[] = []
    for (let n = 0; n < dyn_neigv; n++) {
        const form = formen[n]
        const staebe_n: number[][] = form.stab

        // mehrfache Eigenwerte: Eigenformen bezüglich der Masse orthogonal machen, sonst stimmen die modalen Massen nicht
        const stabformen = (): void => {
            for (let s = 0; s < staebe.length; s++) staebe[s].eigenformen[n] = staebe[s].dyn_eigenform(form.alpha, form.teile[s], staebe_n[s])
        }
        if (staebe_n.length > 0) stabformen()
        for (let m = 0; m < n; m++) {
            if (staebe_n.length === 0 || !(masse[m] > 0.0)) continue
            if (Math.abs(form.alpha - formen[m].alpha) > 2.0e-7 * form.alpha) continue
            const f = rubin_dyn_produkt(formen[m].u, form.u, m, n) / masse[m]
            for (let i = 0; i < neq; i++) form.u[i] -= f * formen[m].u[i]
            for (let s = 0; s < staebe.length; s++) {
                for (let i = 0; i < staebe_n[s].length; i++) staebe_n[s][i] -= f * formen[m].stab[s][i]
            }
            stabformen()
        }
        let m_n = 0.0
        if (staebe_n.length > 0) m_n = rubin_dyn_produkt(form.u, form.u, n, n)
        masse.push(m_n)

        omega[n] = Math.sqrt(form.alpha)
        for (let i = 0; i < neq; i++) figuren[n * neq + i] = form.u[i]
    }
}

//---------------------------------------------------------------------------------------------------------------
function rubin_dyn_produkt(phi_m: number[], phi_n: number[], m: number, n: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // φ_mᵀ·M·φ_n mit Rubin-Stäben: ihre Masse exakt über die Eigenform integriert, die übrige aus der Massenmatrix
    let summe = 0.0
    if (!dyn_rubin) return summe
    for (let i = 0; i < neq; i++) {
        for (let j = 0; j < neq; j++) summe += phi_m[i] * dyn_rubin.M_rest[i][j] * phi_n[j]
    }
    for (const st of dyn_rubin.staebe) summe += st.dyn_masse(st.eigenformen[m], st.eigenformen[n])
    return summe
}

/**
 *
 * @param stiff
 * @param mass_matrix
 */
//---------------------------------------------------------------------------------------------------------------
function dyn_eigenwert(stiff: number[][], mass_matrix: number[][], N_el: number[] | null = null, statik_N: TZVStatik | null = null) {
    //---------------------------------------------------------------------------------------------------------------
    // N_el: Normalkraft je Stab (nur Druck) für K − K_G, sonst K nach Th. I. O.; K bleibt in stiff für den Zeitverlauf
    // (P-Δ mit der Normalkraft des Ausgangszustands)
    // Rubin-Stäbe: K hängt von der Frequenz ab, die Eigenwerte kommen aus rubin_dyn_eigenformen. Ihre Anteile in stiff und
    // mass_matrix (statische Steifigkeit, konsistente Massen) dienen nur der Ausgabe und der Prüfung auf Massen.

    let i: number, j: number, ielem: number
    const rubin_nr: number[] = []
    const K_rest: number[][] = []               // Steifigkeit und Masse ohne die Rubin-Stäbe
    const M_rest: number[][] = []
    dyn_rubin = null
    for (ielem = 0; ielem < nelemTotal; ielem++) {
        if (el[ielem].isActive && el[ielem] instanceof CRubinStab) rubin_nr.push(ielem)
    }
    if (rubin_nr.length > 0) {
        for (i = 0; i < neq; i++) {
            K_rest.push(new Array(neq).fill(0.0))
            M_rest.push(new Array(neq).fill(0.0))
        }
    }

    set_dyn_omega(new Array(dyn_neigv));
    set_eigenform_print(new TFArray3D_0(nnodesTotal, 3, dyn_neigv));

    for (i = 0; i < neq; i++) stiff[i].fill(0.0);

    for (ielem = 0; ielem < nelemTotal; ielem++) {
        if (el[ielem].isActive) {
            const e = el[ielem]
            if (e instanceof CRubinStab) {
                let T_ende = [0.0, 0.0]
                if (statik_N && statik_N.stab[ielem]) T_ende = [statik_N.stab[ielem][1], statik_N.stab[ielem][4]]
                if (N_el) e.dyn_vorbereiten(N_el[ielem], dyn_lastfaktoren(), T_ende)
                else e.dyn_vorbereiten(0.0, null, [0.0, 0.0])
            }
            if (N_el && ielem < nelem_Balken) {
                el[ielem].normalkraft = N_el[ielem]
                el[ielem].berechneElementsteifigkeitsmatrix(1);
            } else {
                el[ielem].berechneElementsteifigkeitsmatrix(0);
            }
            el[ielem].addiereElementsteifigkeitmatrix(stiff)

            el[ielem].berechneElementmassenmatrix();
            el[ielem].addiereElementmassmatrix(mass_matrix)

            if (rubin_nr.length > 0 && !(e instanceof CRubinStab)) {
                e.addiereElementsteifigkeitmatrix(K_rest)
                e.addiereElementmassmatrix(M_rest)
            }
        }
    }

    knotenmassen_addieren(mass_matrix)
    if (rubin_nr.length > 0) {
        knotenmassen_addieren(M_rest, false)
        for (i = 0; i < neq; i++) {             // Mindestmasse nur, wo auch die Rubin-Stäbe keine Masse haben
            if (min_mass > 0.0 && M_rest[i][i] === 0.0 && mass_matrix[i][i] === min_mass) M_rest[i][i] = min_mass
        }
    }

    for (i = 0; i < neq; i++) {  // merken für Ausdruck in Tab Pro
        for (j = 0; j < neq; j++) {
            stm[i][j] = stiff[i][j]
            print_mass[i][j] = mass_matrix[i][j]
        }
    }

    // K − K_G muss positiv definit sein, sonst ist das System mit dieser Normalkraft instabil (über der Knicklast);
    // die Eigenwertlöser setzen das voraus
    if (N_el) {
        const kopie = stiff.map((zeile) => zeile.slice())
        let instabil = cholesky(kopie, [], neq, 1) !== 0
        for (const ie of rubin_nr) {            // ein Rubin-Stab kann auch zwischen seinen Knoten ausknicken
            if ((el[ie] as CRubinStab).dyn_fest(0.0) > 0) instabil = true
        }
        if (instabil) {
            write_fehler(msg('Ꚛ FEHLER - Mit dieser Normalkraft ist das System instabil (K − K_G nicht positiv definit, über der Knicklast)'))
            keineKonvergenzErreicht_eigv = true
            for (i = 0; i < dyn_neigv; i++) dyn_omega[i] = NaN
            set_eigenform_dyn(Array.from(Array(dyn_neigv), () => new Array(neq).fill(0.0)));
            set_maxValue_dyn_eigenform(new Array(dyn_neigv).fill(0.0))
            return
        }
    }

    // ohne Masse gibt es keine Eigenwerte (alle Frequenzen unendlich), die Löser liefern dann beliebige Eigenformen
    let masse_vorhanden = false
    for (i = 0; i < neq; i++) {
        if (mass_matrix[i][i] !== 0.0) masse_vorhanden = true
    }
    if (!masse_vorhanden) {
        write_fehler('Ꚛ ' + keine_masse_text())
        set_dyn_keine_masse(true)
        for (i = 0; i < dyn_neigv; i++) dyn_omega[i] = Infinity
        set_eigenform_dyn(Array.from(Array(dyn_neigv), () => new Array(neq).fill(0.0)));
        set_maxValue_dyn_eigenform(new Array(dyn_neigv).fill(0.0))
        return
    }

    // nur so viele Eigenformen wie Freiheitsgrade mit Masse, die übrigen hätten unendliche Frequenz und keine Masse
    let n_masse = masse_rang(mass_matrix, dyn_neigv_verlangt + 1)        // + 1: gibt es noch weitere?
    for (const ie of rubin_nr) {                // ein Rubin-Stab mit Masse hat beliebig viele Eigenformen
        if ((el[ie] as CRubinStab).hat_masse()) n_masse = dyn_neigv_verlangt + 1
    }
    if (n_masse < dyn_neigv_verlangt) {
        set_dyn_neigv(n_masse)
        set_dyn_omega(new Array(dyn_neigv));
        set_eigenform_print(new TFArray3D_0(nnodesTotal, 3, dyn_neigv));
        write_hinweis(zu_viele_eigenformen_text())
    }
    // ARPACK findet höchstens einen Eigenwert weniger, als es Freiheitsgrade mit Masse gibt (sonst alle Werte 0)
    let loeser = eig_solver
    if (rubin_nr.length > 0) {
        loeser = 3
    } else if (eig_solver === 2 && dyn_neigv >= n_masse) {
        loeser = 0
        write_hinweis(msg('Hinweis: alle Eigenwerte des Systems verlangt, das kann ARPACK nicht; gerechnet mit dem Löser GSL'))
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
    let zeit_beginn = performance.now()
    if (loeser === 0) {
        status = c_gsl_eigenwert(mass_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv)
    } else if (loeser === 1) {
        status = c_simvektoriteration(kstiff_ptr, mass_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv, niter_neigv);
    } else if (loeser === 2) {
        status = arpack_iteration(kstiff_ptr, mass_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv, niter_neigv);
    } else {
        rubin_dyn_eigenformen(rubin_nr, K_rest, M_rest, omega_ptr, eigenform_ptr)
    }
    loeser_zeit_ausgeben(loeser, performance.now() - zeit_beginn)
    if (loeser === 1 || loeser === 2) {
        const omega_iter = new Float64Array(Module.HEAPF64.buffer, omega_ptr, dyn_neigv)
        const formen_iter = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * dyn_neigv)
        if (status !== 0 || !eigenwerte_richtig(stiff, mass_matrix, omega_iter, formen_iter, dyn_neigv, neq)) {
            write_hinweis(eigen_hinweis_text(loeser))
            Module.HEAPF64.set(kstiff_array, kstiff_ptr / bytes_8);          // der Löser hat die Matrizen überschrieben
            Module.HEAPF64.set(mass_array, mass_ptr / bytes_8);
            zeit_beginn = performance.now()
            status = c_gsl_eigenwert(mass_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, dyn_neigv)
            loeser_zeit_ausgeben(0, performance.now() - zeit_beginn)
        }
    }

    write(msg("Status der Eigenwertberechnung =") + " " + status)
    if (status !== 0) keineKonvergenzErreicht_eigv = true

    let omega_array = new Float64Array(Module.HEAPF64.buffer, omega_ptr, dyn_neigv);

    for (i = 0; i < dyn_neigv; i++) dyn_omega[i] = omega_array[i]

    let eigenform_array = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * dyn_neigv);

    eigenform_dyn.length = 0;
    set_eigenform_dyn(Array.from(Array(dyn_neigv), () => new Array(neq).fill(0.0)));
    maxValue_dyn_eigenform.length = 0
    set_maxValue_dyn_eigenform(new Array(dyn_neigv).fill(0.0))

    let offset = 0
    for (let ieigv = 0; ieigv < dyn_neigv; ieigv++) {

        for (i = 0; i < neq; i++) {
            eigenform_dyn[ieigv][i] = eigenform_array[i + offset]
        }
        maxValue_dyn_eigenform[ieigv] = max_eigenform(eigenform_dyn[ieigv], ieigv)
        offset = offset + neq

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
function gleichungssystem_lastfall(iLastfall: number, stiff: number[][], R: number[], mit_matrix = true) {
    //-----------------------------------------------------------------------------------------------------------
    // Steifigkeitsmatrix und rechte Seite eines Lastfalls nach Th. I. O. aufstellen (aus statik_th1 herausgezogen).
    // mit_matrix = false: nur die rechte Seite, stiff enthält schon die zerlegte Matrix (wandernde Last)
    let i: number, j: number, ielem: number
    let lmj: number = 0, nod1: number

    if (mit_matrix) for (i = 0; i < neq; i++) stiff[i].fill(0.0);
    R.fill(0.0);

    for (ielem = 0; ielem < nelemTotal; ielem++) {

        if (el[ielem].isActive) {

            if (mit_matrix) {
                el[ielem].berechneElementsteifigkeitsmatrix(0);
                el[ielem].addiereElementsteifigkeitmatrix(stiff)
            }

            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastfall)) {
                    el[ielem].berechneElementlasten(ieload)
                }
            }
        }
    }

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

            for (let k = 0; k < 3; k++) {

                if (eload[ieload].ieq0[k] >= 0) {
                    let ieq = eload[ieload].ieq0[k]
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

//---------------------------------------------------------------------------------------------------------------
async function kinematik_zeigen(einleitung: string): Promise<boolean> {
    //-----------------------------------------------------------------------------------------------------------
    // Kinematisches System: Starrkörperbewegungen ins Protokoll schreiben und animiert zeigen (kinematik_dialog.ts).
    // Steifigkeit nach Th. I. O. ohne Lasten und ohne vorgegebene Knotenverformungen. Rückgabe false = nicht kinematisch
    const K = Array.from(Array(neq), () => new Array(neq).fill(0.0));
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        if (!el[ielem].isActive) continue
        el[ielem].berechneElementsteifigkeitsmatrix(0);
        el[ielem].addiereElementsteifigkeitmatrix(K)
    }
    const formen = starrkoerperbewegungen(K, neq)
    if (formen.length === 0) return false

    kinematik_gezeigt = true
    const kin: TKinematik = { lager: kinematik_lager(), knoten: [], figuren: [] }
    for (let i = 0; i < nnodes; i++) kin.knoten.push({ x: node[i].x, z: node[i].z })

    write_fehler('\nꚚ ' + msg(str`Das System ist kinematisch: ${formen.length}-fach verschieblich`))
    for (let n = 0; n < formen.length; n++) {
        const form = formen[n]
        const figur = kinematik_figur(form)
        kin.figuren.push(figur)
        write(msg('Bewegungsfigur') + ' ' + (n + 1) + ': ' + msg('Verschiebungen u, w der Knoten in x und z (größte Verschiebung im System = 1) und Verdrehung φ'))
        for (let i = 0; i < nnodes; i++) {
            const [u, w, phi] = kinematik_knoten(form, i)
            if (u === 0.0 && w === 0.0 && phi === 0.0) continue
            write('  ' + msg(str`Knoten ${i + 1}`) + ': u = ' + myFormat(u, 4, 4) + ', w = ' + myFormat(w, 4, 4) + ', φ = ' + myFormat(phi, 4, 4))
        }
    }
    await kinematik_dialog(kin, einleitung)
    return true
}

//---------------------------------------------------------------------------------------------------------------
async function kinematik_nachpruefen() {
    //-----------------------------------------------------------------------------------------------------------
    // Nach der Rechnung: Rundungsfehler können verhindern, dass der Gleichungslöser ein kinematisches System bemerkt. Die
    // Ergebnisse bleiben stehen, der Dialog erklärt nur. Nicht bei nichtlinearer Rechnung (Bauzustände, Federn mit
    // Ausfall, Fließgelenke) und nicht, wenn Zugkräfte das System nach Th. II. O. stabilisieren.
    if (kinematik_gezeigt || neq > 1000) return
    if (matprop_flag > 0 || kette_th2_linear || zv_kette_nl || zv_bau_lager_frei) return
    if (stadyn !== 1 && THIIO_flag === 1 && berechnung_erfolgreich) return
    await kinematik_zeigen(msg('Die Ergebnisse sind wahrscheinlich nicht brauchbar!'))
}

//---------------------------------------------------------------------------------------------------------------
async function verschiebungen_pruefen() {
    //-----------------------------------------------------------------------------------------------------------
    // Hinweis bei unsinnig großen Verschiebungen, z. B. bei einem fast kinematischen System: Der Gleichungslöser findet dort
    // eine eindeutige, aber unbrauchbare Lösung. Die Ergebnisse bleiben stehen. Nicht bei Laststeigerung und
    // Wegsteuerung, dort sind große Wege gewollt. Eigenwerte hängen nicht von Lasten ab, siehe eigenfrequenz_pruefen.
    if (kinematik_gezeigt || !berechnung_erfolgreich || slmax <= 0.0) return
    if (stadyn === 1) {
        if (!await verschiebungen_pruefen_zeitverlauf()) await eigenfrequenz_pruefen()
        return
    }
    const nichtlinear = matprop_flag > 0 || kette_th2_linear        // auch Bauzustände: nur Einträge der Rechenliste, keine Lastfälle

    let groesste = 0.0          // in mm
    let knoten = 0
    let ort = ''
    let anzahl = nlastfaelle
    let name = msg('Lastfall')
    if (THIIO_flag === 1 || nichtlinear) {
        anzahl = nkombinationen
        name = msg('Kombination')
    }
    for (let k = 1; k <= anzahl; k++) {
        if (nichtlinear) {
            const glieder = kette(k - 1, nkombinationen)
            if (glieder.some((g) => get_komb_r(g).aufbringen !== 'voll')) continue
        }
        for (let i = 1; i <= nnodes; i++) {
            const weg = Math.hypot(disp_lf._(i, 1, k), disp_lf._(i, 2, k))
            if (weg > groesste * (1.0 + 1.0e-9)) {       // bei gleichem Weg die erste Stelle nennen
                groesste = weg
                knoten = i
                ort = name + ' ' + k
                if (nichtlinear) ort = komb_titel(k - 1)
            }
        }
    }
    if (THIIO_flag === 0 && !nichtlinear) {
        for (let k = 1; k <= nkombinationen; k++) {
            for (let i = 1; i <= nnodes; i++) {
                const weg = Math.hypot(disp_print_kombi._(i, 1, k), disp_print_kombi._(i, 2, k))
                if (weg > groesste) {
                    groesste = weg
                    knoten = i
                    ort = msg('Kombination') + ' ' + k
                }
            }
        }
    }

    const weg_m = groesste / 1000.0
    if (weg_m > VERSCHIEBUNG_GRENZE * slmax) await verschiebungen_hinweis(knoten, weg_m, ort)
    else if (stadyn === 2) await eigenfrequenz_pruefen()
}

//---------------------------------------------------------------------------------------------------------------
async function verschiebungen_pruefen_zeitverlauf(): Promise<boolean> {
    //-----------------------------------------------------------------------------------------------------------
    // Größte Verschiebung eines Knotens im Zeitverlauf, relativ zum Boden und mit dem Ausgangszustand. Rückgabe true = Hinweis gegeben.
    // Mit P-Δ oder abhebenden Lagern steht die Warnung schon bei den Hinweisen zur Zeitintegration (pdelta_hinweise).
    if (zv_verschiebung_gemeldet) return true
    if (zv_erg === null) return false
    let groesste = 0.0
    let knoten = 0
    for (let k = 0; k < zv_erg.knoten.length; k++) {
        for (let j = 0; j < 2; j++) {
            const weg = Math.max(Math.abs(zv_erg.knoten[k][j].max), Math.abs(zv_erg.knoten[k][j].min))
            if (weg > groesste) {
                groesste = weg
                knoten = k + 1
            }
        }
    }
    if (groesste <= VERSCHIEBUNG_GRENZE * slmax) return false
    await verschiebungen_hinweis(knoten, groesste, msg('Zeitverlauf'))
    return true
}

//---------------------------------------------------------------------------------------------------------------
async function eigenfrequenz_pruefen() {
    //-----------------------------------------------------------------------------------------------------------
    // Fast kinematisches System bei Eigenwerten: Ohne Lasten bleibt als Maß die kleinste Eigenfrequenz. Wirkt das eigene Gewicht
    // in Richtung der Eigenform, verschiebt sich ein Einmassenschwinger um g/ω². Ist das mehr als die Systemgröße, Hinweis.
    if (dyn_keine_masse || keineKonvergenzErreicht_eigv || dyn_omega.length === 0) return
    const omega = dyn_omega[0]
    if (!(omega > 0.0) || !Number.isFinite(omega)) return
    const weg = 10.0 / (omega * omega)
    if (weg <= slmax) return

    const text = msg(str`Sehr kleine Eigenfrequenz: f1 = ${myFormat(omega / (2.0 * Math.PI), 2, 4)} Hz. Unter dem eigenen Gewicht in Richtung dieser Eigenform würde sich das System um rund ${myFormat(weg, 1, 1)} m verschieben, es ist nur ${myFormat(slmax, 2, 2)} m groß.`)
    let ursache = msg('Mögliche Ursachen: Das System ist fast kinematisch, die Massen sind viel zu groß oder die Querschnitte viel zu weich. Prüf Lager, Gelenke und Einheiten.')
    if (dyn_N_art !== 'keiner') ursache += ' ' + msg('Mit K − K_G kann auch die Normalkraft nahe an der Knicklast liegen.')
    await hinweis_zeigen([text, ursache])
}

//---------------------------------------------------------------------------------------------------------------
async function verschiebungen_hinweis(knoten: number, weg_m: number, ort: string) {
    //-----------------------------------------------------------------------------------------------------------
    const text_weg = msg(str`Sehr große Verschiebungen: Knoten ${knoten} verschiebt sich um ${myFormat(weg_m, 2, 2)} m (${ort}), das ganze System ist nur ${myFormat(slmax, 2, 2)} m groß.`)
    const text_folge = msg('Die Rechnung gilt nur für kleine Verformungen, die Ergebnisse sind nicht brauchbar!')
    const text_ursache = msg('Mögliche Ursachen: Das System ist fast kinematisch, die Lasten sind viel zu groß oder die Querschnitte viel zu weich. Prüf Lager, Gelenke und Einheiten.')
    await hinweis_zeigen([text_weg, text_folge, text_ursache])
}

//---------------------------------------------------------------------------------------------------------------
async function hinweis_zeigen(texte: string[]) {
    //-----------------------------------------------------------------------------------------------------------
    // Hinweis ins Protokoll und als Dialog
    write_fehler('\nꚚ ' + texte[0])
    for (let i = 1; i < texte.length; i++) write_fehler(texte[i])

    const dialogAlert = new AlertDialog({
        trueButton_Text: "ok",
        question_Text: texte.join("<br>"),
    });
    await dialogAlert.confirm();
}

//---------------------------------------------------------------------------------------------------------------
function kinematik_knoten(form: number[], i: number): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // u, w des Knotens i in globalen Richtungen und Verdrehung φ
    const d = [0.0, 0.0, 0.0]
    for (let j = 0; j < 3; j++) {
        const ieq = node[i].L[j]
        if (ieq >= 0) d[j] = form[ieq]
    }
    let u = node[i].co * d[0] + node[i].si * d[1]
    let w = -node[i].si * d[0] + node[i].co * d[1]
    const null_grenze = 1.0e-12 * (Math.abs(d[0]) + Math.abs(d[1]))        // Rundungsfehler beim gedrehten Lager
    if (Math.abs(u) < null_grenze) u = 0.0
    if (Math.abs(w) < null_grenze) w = 0.0
    return [u, w, d[2]]
}

//---------------------------------------------------------------------------------------------------------------
function kinematik_figur(form: number[]): TKinFigur {
    //-----------------------------------------------------------------------------------------------------------
    // Zeichendaten einer Bewegungsfigur. Die Stäbe bleiben gerade, es genügen die Verschiebungen der Enden (hinter den
    // Gelenken). form wird so normiert, dass die größte Verschiebung 1 ist.
    const staebe: TKinStab[] = []
    for (let ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
        if (!el[ielem].isActive) continue
        const n1 = element[ielem].nod[0], n2 = element[ielem].nod[1]
        const [u1, w1] = kinematik_knoten(form, n1)
        const [u2, w2] = kinematik_knoten(form, n2)
        const x1 = node[n1].x, z1 = node[n1].z, x2 = node[n2].x, z2 = node[n2].z

        if (ielem >= nelem_Balken) {
            staebe.push({ x1: x1, z1: z1, x2: x2, z2: z2, dx1: u1, dz1: w1, dx2: u2, dz2: w2, art: 'feder', gelenk: [0, 0, 0, 0, 0, 0] })
            continue
        }

        const co = el[ielem].cosinus, si = el[ielem].sinus
        const d: number[] = []                               // lokale Verschiebungen des elastischen Stabes
        el[ielem].get_edispL_dyn_eigenform(d, 0, form)
        let aL = 0.0, aR = 0.0
        let ende = 2                                         // Stelle von u, w am Stabende in d
        let gelenk = [0, 0, 1, 0, 0, 1]                      // Fachwerkstab
        if (el[ielem] instanceof CTimoshenko_beam) {
            aL = element[ielem].aL
            aR = element[ielem].aR
            ende = 3
            gelenk = [...element[ielem].gelenk]
        }
        const versatz = element[ielem].achsversatz           // Rubin-Stab: Schwerachse neben den Knoten
        const xa = x1 + versatz[0] + aL * co, za = z1 + versatz[1] + aL * si
        const xe = x2 + versatz[2] - aR * co, ze = z2 + versatz[3] - aR * si
        const ua = co * d[0] - si * d[1], wa = si * d[0] + co * d[1]
        const ue = co * d[ende] - si * d[ende + 1], we = si * d[ende] + co * d[ende + 1]
        staebe.push({ x1: xa, z1: za, x2: xe, z2: ze, dx1: ua, dz1: wa, dx2: ue, dz2: we, art: 'stab', gelenk: gelenk })

        // starre Stabenden: vom Knoten bis zum Gelenk, drehen sich mit dem Knoten
        if (xa !== x1 || za !== z1) {
            const phi = kinematik_knoten(form, n1)[2]
            staebe.push({ x1: x1, z1: z1, x2: xa, z2: za, dx1: u1, dz1: w1, dx2: u1 + phi * (za - z1), dz2: w1 - phi * (xa - x1), art: 'starr', gelenk: [0, 0, 0, 0, 0, 0] })
        }
        if (xe !== x2 || ze !== z2) {
            const phi = kinematik_knoten(form, n2)[2]
            staebe.push({ x1: xe, z1: ze, x2: x2, z2: z2, dx1: u2 + phi * (ze - z2), dz1: w2 - phi * (xe - x2), dx2: u2, dz2: w2, art: 'starr', gelenk: [0, 0, 0, 0, 0, 0] })
        }
    }

    let groesste = 0.0
    for (const s of staebe) groesste = Math.max(groesste, Math.hypot(s.dx1, s.dz1), Math.hypot(s.dx2, s.dz2))
    let phi_max = 0.0
    for (let i = 0; i < nnodes; i++) phi_max = Math.max(phi_max, Math.abs(kinematik_knoten(form, i)[2]))

    // kein Stab bewegt sich: nur Knoten drehen sich (alle Stäbe dort gelenkig angeschlossen)
    const drehknoten: number[] = []
    if (groesste <= 1.0e-7 * phi_max) {
        for (let i = 0; i < nnodes; i++) {
            if (Math.abs(kinematik_knoten(form, i)[2]) > 1.0e-7 * phi_max) drehknoten.push(i + 1)
        }
        groesste = phi_max
    }
    if (groesste === 0.0) groesste = 1.0

    for (let i = 0; i < form.length; i++) form[i] /= groesste
    for (const s of staebe) {
        s.dx1 /= groesste
        s.dz1 /= groesste
        s.dx2 /= groesste
        s.dz2 /= groesste
    }
    return { staebe: staebe, drehknoten: drehknoten }
}

//---------------------------------------------------------------------------------------------------------------
function kinematik_lager(): TKinLager[] {
    //-----------------------------------------------------------------------------------------------------------
    const liste: TKinLager[] = []
    for (let i = 0; i < nnodes; i++) {
        const fest = [node[i].L_org[0] === 1, node[i].L_org[1] === 1, node[i].L_org[2] === 1]
        if (System !== STABWERK) fest[2] = false             // Fachwerk: Verdrehung überall festgehalten, kein Lager
        const feder = [node[i].kx > 1.0, node[i].kz > 1.0, node[i].kphi > 1.0]
        if (!fest.includes(true) && !feder.includes(true)) continue
        liste.push({ x: node[i].x, z: node[i].z, phi: node[i].phi * Math.PI / 180.0, fest: fest, feder: feder })
    }
    return liste
}

//---------------------------------------------------------------------------------------------------------------
function spannglieder_ohne_verbund_rechnen(stiff: number[][]) {
    //-----------------------------------------------------------------------------------------------------------
    // Spannglieder ohne Verbund (Stufe P3a, Th. I. O., linear): Kraftzuwachs ΔP je Lastfall nach dem
    // Kraftgrößenverfahren. Das Spannglied ist nur an den Enden verankert, seine Kraft ist über die Länge L_p konstant:
    //   ΔP_g = c_g (δ_g0 + Σ_h δ_gh ΔP_h),   c_g = E_p A_p / L_p
    // δ_g0 = Verlängerung der Spanngliedachse g aus den Lasten, δ_gh aus ΔP_h = 1. Die Vorspannung über Spannglieder
    // selbst gibt kein ΔP (σ_p0 gilt nach dem Verankern). ΔP kommt als Elementlast Art 9 (ist_zuwachs) dazu, damit
    // rechnen Schnittgrößen, Verformungen, Kombinationen und Spannungen wie bei jeder anderen Last.
    const liste = spannglieder.filter((g) => spannglied_ohne_verbund(g))
    if (liste.length === 0) return

    const n = liste.length
    const c: number[] = [], Ap: number[] = []             // [kN/m], [m²]
    const zuwachs: TElLoads[][][] = []                    // [Spannglied][Lastfall] → Elementlasten
    for (let g = 0; g < n; g++) {
        const satz = bewehrungssaetze.find((b) => b.name === liste[g].satz)
        if (!satz) return                                 // schon in cad_rechnen gemeldet
        const lage = spannglied_lage(liste[g], satz, 0)
        Ap.push(lage.As / 1e4)
        c.push(lage.Es * 1000.0 * Ap[g] / spannglied_laenge(liste[g]))
        zuwachs.push(Array.from(Array(nlastfaelle), () => []))
        for (let ielem = 0; ielem < nelem_Balken; ielem++) {
            if (!el[ielem].isActive || !element_hat_spannglied(ielem, liste[g].name)) continue
            for (let lf = 1; lf <= nlastfaelle; lf++) {
                const last = new TElLoads()
                last.element = ielem
                last.lf = lf
                last.art = 9
                last.spannglied = liste[g].name
                last.ist_zuwachs = true
                eload.push(last)
                zuwachs[g][lf - 1].push(last)
            }
        }
    }
    set_ntotalEloads(eload.length)
    set_neloads(eload.length)

    const R = new Array(neq).fill(0.0)
    const verlaengerungen = (lf: number): number[] | null => {
        gleichungssystem_lastfall(lf, stiff, R)
        if (gauss(neq, stiff, R) !== 0) return null
        const delta = new Array(n).fill(0.0)
        for (let ielem = 0; ielem < nelem_Balken; ielem++) {
            if (!el[ielem].isActive) continue
            el[ielem].berechneInterneKraefte(ielem, lf, 0, R)
            for (let g = 0; g < n; g++) {
                if (element_hat_spannglied(ielem, liste[g].name)) delta[g] += el[ielem].verlaengerung_spannglied(liste[g].name, lf - 1)
            }
        }
        return delta
    }
    const setze_dP = (g: number, lf: number, dP: number) => {
        for (const last of zuwachs[g][lf - 1]) last.sigmaV = dP / Ap[g]
    }

    write('')
    for (let lf = 1; lf <= nlastfaelle; lf++) {
        // Vorspannung über Spannglieder für die Verlängerungen ausschalten
        const vorspannung: { last: TElLoads, sigmaV: number }[] = []
        for (const last of eload) {
            if (last.art !== 9 || last.lf !== lf || last.ist_zuwachs || !element_hat_spannglied(last.element, '')) continue
            vorspannung.push({ last: last, sigmaV: last.sigmaV })
            last.sigmaV = 0.0
        }

        const d0 = verlaengerungen(lf)
        const A = Array.from(Array(n), () => new Array(n).fill(0.0))
        const dP = new Array(n).fill(0.0)
        let singulaer = d0 === null
        for (let h = 0; h < n && !singulaer; h++) {
            const einheit = Ap[h] * 1000.0                // Kraft [kN] zu Δσ_p = 1 N/mm²
            setze_dP(h, lf, einheit)
            const d1 = verlaengerungen(lf)
            setze_dP(h, lf, 0.0)
            if (d1 === null) { singulaer = true; break }
            for (let g = 0; g < n; g++) {
                A[g][h] = -c[g] * (d1[g] - d0![g]) / einheit
                if (g === h) A[g][h] += 1.0
            }
        }
        for (const v of vorspannung) v.last.sigmaV = v.sigmaV
        if (singulaer) return                             // kinematisch: meldet statik_th1

        for (let g = 0; g < n; g++) dP[g] = c[g] * d0![g]
        if (gauss(n, A, dP) !== 0) return
        for (let g = 0; g < n; g++) {
            setze_dP(g, lf, dP[g])
            write(msg(str`Spannglied ${liste[g].name} ohne Verbund, Lastfall ${lf}: ΔP = ${myFormat(dP[g], 3, 3)} kN, Δσ_p = ${myFormat(dP[g] / Ap[g] / 1000.0, 3, 3)} N/mm²`))
        }
    }
    write_hinweis(msg('Hinweis: Beim Spannglied ohne Verbund gibt auch das Eigengewicht ein ΔP, obwohl es beim Spannen meist schon wirkt (kleine Näherung der linearen Rechnung). Die Reibung ist vernachlässigt.'))
}

// läuft das Spannglied durch das Element (name '' = irgendeines)?
function element_hat_spannglied(ielem: number, name: string): boolean {
    const e = el[ielem] as any
    const namen: string[] = []
    if (e?.sd) {
        for (const l of e.sd.lagen) if (l.spann) namen.push(l.spann)
    } else if (e?.spann_ideell) {
        for (const s of e.spann_ideell) namen.push(s.name)
    }
    if (name === '') return namen.length > 0
    return namen.includes(name)
}

//---------------------------------------------------------------------------------------------------------------
async function statik_th1(stiff: number[][], R: number[], u: number[], newDiv: HTMLDivElement, mit_ausgabe: boolean): Promise<number> {
    //-----------------------------------------------------------------------------------------------------------
    // Statik Theorie I. Ordnung: alle Lastfälle und Kombinationen (aus calculate() herausgezogen, damit die
    // Dynamik den Ausgangszustand des Zeitverlaufs genauso rechnen kann). mit_ausgabe = false: keine Tabellen.
    // Rückgabe 0 = in Ordnung, 1 = Gleichungssystem singulär
    let i: number, j: number, ielem: number
    let nodi: number

    set_disp_lf(new TFArray3D(1, nnodesTotal, 1, 3, 1, nlastfaelle));   // nlastfaelle
    set_disp_print(new TFArray3D(1, nnodesTotal, 1, 3, 1, nlastfaelle));   // nlastfaelle
    console.log("nlastfaelle", nlastfaelle)
    set_stabendkraefte(new TFArray3D(1, 6, 1, nelemTotal, 1, nlastfaelle));   // nlastfaelle
    set_lagerkraefte(new TFArray3D(0, nnodes - 1, 0, 2, 0, nlastfaelle - 1));
    if (nNodeDisps > 0) { set_nodeDisp0Force(new TFArray3D_0(nNodeDisps, 3, nlastfaelle)); nodeDisp0Force.zero(); }
    set_u_lf(Array.from(Array(neq), () => new Array(nlastfaelle).fill(0.0)));

    spannglieder_ohne_verbund_rechnen(stiff)

    for (let iLastfall = 1; iLastfall <= nlastfaelle; iLastfall++) {

        u.fill(0.0);
        R_internal.fill(0.0)

        for (i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

        // Wandernde Last: alle Lastfälle haben dieselbe Matrix, sie wird nur beim ersten aufgestellt und zerlegt
        const neue_matrix = !wander_lauf || iLastfall === 1
        gleichungssystem_lastfall(iLastfall, stiff, R, neue_matrix)

        if (neue_matrix) {
            for (i = 0; i < neq; i++) {  // merken für Ausdruck in Tab Pro
                for (j = 0; j < neq; j++) {
                    stm[i][j] = stiff[i][j]
                }
            }
        }

        for (i = 0; i < neq; i++) {
            R_[i] = R[i];
        }

        // Gleichungssystem lösen

        let error = -1
        if (wander_lauf) {
            error = 0
            if (neue_matrix) error = cholesky(stiff, R, neq, 1)
            if (error === 0) error = cholesky(stiff, R, neq, 2)
        } else if (equation_solver === 1) {
            error = gauss(neq, stiff, R);
        } else {
            error = cholesky_solve_equation(stiff, R);
        }
        if (error != 0) {

            if (await kinematik_zeigen(msg('Steifigkeitsmatrix nicht positiv definit.'))) return 1;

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
            if (!wander_lauf) console.log("U", i, u[i] * 1000.0)    // in mm, mrad
            u_lf[i][iLastfall - 1] = u[i]
        }

        // ----------- R ü c k r e c h n u n g -----------

        let force: number[] = Array(6)

        for (ielem = 0; ielem < nelemTotal; ielem++) {

            if (el[ielem].isActive) {

                force = el[ielem].berechneInterneKraefte(ielem, iLastfall, 0, u);
                for (i = 0; i < el[ielem].neqe; i++) stabendkraefte.set(i + 1, ielem + 1, iLastfall, force[i]);

                el[ielem].berechneLagerkraefte();
            }
        }

        {

            for (let ieload = 0; ieload < neloads; ieload++) {

                if ((eload[ieload].art === 8) && (eload[ieload].lf === iLastfall)) {

                    for (let k = 0; k < 3; k++) {

                        if (eload[ieload].ieq0[k] >= 0) {
                            let ieq = eload[ieload].ieq0[k]
                            R_internal[ieq] = 0.0
                        }
                    }
                }
            }

            let zaehler = 0.0, nenner = 0.0
            for (let i = 0; i < neq; i++) {
                zaehler += (R_[i] - R_internal[i]) ** 2
                nenner += R_[i] * R_[i]
            }
            zaehler = Math.sqrt(zaehler)
            nenner = Math.sqrt(nenner)
            let eps_force = 0.0
            if (nenner !== 0.0) eps_force = zaehler / nenner;
            // Einflusslinie an einem Gelenk: der Sprung erzeugt keine Kräfte, es bleiben nur Rundungsreste
            if (einflusslinien && nenner < 1.0e-6) eps_force = 0.0
            if (!einflusslinien) write(msg('Toleranz eps_force in Lastfall') + ' ' + iLastfall + ' = ' + myFormat(eps_force, 5, 5, 1))

            if (eps_force < Math.max(1.0e-5, epsForce_tol)) {
                if (!einflusslinien) write(msg('Toleranz bei den Kräften eingehalten'))
            } else {
                write_fehler(msg('++++ geforderte Genauigkeit bei den Kräften nicht erreicht, das System auf mögliche Kinematiken überprüfen'))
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
                        nodeDisp0Force.set(k, j, iLastfall - 1, -lagerkraft[nodi][j]);
                        if (node[nodi].L_org[j] !== 1) lagerkraft[nodi][j] = 0.0   // kein starres Lager
                    }
                }
            }

        }

        if (nelem_Federn > 0) {                        // Federkraefte in lagerkraft[] Tabelle eintragen
            for (i = 0; i < nelem_Federn; i++) {

                let iFeder = i + nelem_Balken + nelem_koppelfedern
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

        for (ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
            if (el[ielem].isActive) el[ielem].berechneElementSchnittgroessen(ielem, iLastfall - 1);
        }
        berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, iLastfall - 1, false)

        if (mit_ausgabe) ausgabe(iLastfall, newDiv)

    }   //ende iLastfall

    if (nkombinationen > 0) {
        set_lagerkraefte_kombi(new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1));
        set_disp_print_kombi(new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen));
        berechne_kombinationen();
        for (let k = 0; k < nkombinationen; k++) berechne_extremwerte(el, nelem_Balken + nelem_koppelfedern, nlastfaelle + k, false)
        if (mit_ausgabe) ausgabe_kombinationen_Th_I_O(newDiv);
    }

    return 0;
}

//---------------------------------------------------------------------------------------------------------------
function dyn_statik_quelle(): { art: Ausgangsart, nr: number } {
    //-----------------------------------------------------------------------------------------------------------
    // statischer Zustand, den die Dynamik vorab rechnet: der Ausgangszustand des Zeitverlaufs, sonst der Zustand für
    // die Normalkraft (K − K_G); art 'keiner' = keiner
    const z = zeitverlauf
    if (zeitverlauf_rechnen() && z.ausgang_art !== 'keiner') return { art: z.ausgang_art, nr: z.ausgang_nr }
    return { art: dyn_N_art, nr: dyn_N_nr }
}

//---------------------------------------------------------------------------------------------------------------
function lastfaktoren_bauablauf(): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Massen aus Lasten: Faktor je Lastfall aus dem Bauablauf, 1 für Lastfälle, die dort nicht vorkommen. Sonst die Summe der
    // Faktoren aller Bauphasen bis zum maßgebenden Zustand: bei „statisch + Erdbeben“ das Ende des Bauablaufs (wie
    // erdbeben_endsystem_setzen), bei Eigenwerten und Zeitverlauf der gewählte Ausgangszustand. Ohne ihn gilt der
    // Bauablauf dort nicht. γ-Faktoren auf den Bauablauf zählen nicht mit, Massen sind charakteristisch.
    const faktoren: number[] = new Array(nlastfaelle).fill(1.0)
    if (nbau_r === 0) return faktoren

    let glieder: number[] = []
    if (stadyn === 2) {
        for (let k = 0; k < nbau_r; k++) glieder.push(k)
    } else {
        const quelle = dyn_statik_quelle()
        const k = zv_ausgang_intern(quelle.art, quelle.nr)
        if (k >= 1 && k <= nkombinationen) glieder = kette(k - 1, nkombinationen)
        if (glieder.length === 0 || glieder[0] >= nbau_r) return faktoren
    }

    for (let lf = 0; lf < nlastfaelle; lf++) {
        let im_bauablauf = false
        for (let k = 0; k < nbau_r; k++) {
            if (kombiTabelle_eingabe[k][lf] !== 0.0) im_bauablauf = true
        }
        if (!im_bauablauf) continue
        let summe = 0.0
        let bis_hier = false                // in einer Bauphase der Kette
        let in_kombination = false          // erst in einer Kombination danach
        for (const k of glieder) {
            if (kombiTabelle_eingabe[k][lf] === 0.0) continue
            if (k < nbau_r) {
                summe += kombiTabelle_eingabe[k][lf]
                bis_hier = true
            } else {
                in_kombination = true
            }
        }
        if (!bis_hier && in_kombination) summe = 1.0
        if (Math.abs(summe) < 1.0e-9) summe = 0.0
        faktoren[lf] = summe
    }
    return faktoren
}

//---------------------------------------------------------------------------------------------------------------
async function dyn_N_zustand(R: number[], u: number[], newDiv: HTMLDivElement): Promise<TZVStatik | null> {
    //-----------------------------------------------------------------------------------------------------------
    // statischer Zustand für die Normalkraft in K − K_G (dyn_N_art, dyn_N_nr), wenn kein Zeitverlauf mit
    // Ausgangszustand gerechnet wird: Lastfall bzw. Kombination nach Th. I. O., Ketten (Bauphasen, „Ende von …“,
    // Kriechen) über nonlinear() wie beim Ausgangszustand des Zeitverlaufs
    const art = dyn_N_art, nr = dyn_N_nr
    let anzahl = nkombinationen - nbau_r
    if (art === 'lastfall') anzahl = nlastfaelle
    else if (art === 'bauablauf') anzahl = nbau_r
    if (!(nr >= 1 && nr <= anzahl)) {
        write_fehler(msg(str`Normalkraft für K − K_G: den Zustand ${zv_ausgang_name(art, nr)} gibt es nicht`))
        return null
    }
    if (!zv_kette_nl) {
        for (let k = 0; k < nNodeDisps; k++) {
            const sa = node[nodeDisp0[k].node].starr_aus
            if (sa.some((starr: boolean, j: number) => starr && nodeDisp0[k].dispL[j])) {
                write_fehler(msg('Normalkraft für K − K_G: eine vorgegebene Knotenverformung an einem starren Lager mit Ausfall geht nur mit einer Kombination als Ausgangszustand des Zeitverlaufs'))
                return null
            }
        }
    }
    if (zv_kette_nl) return await zv_ausgangszustand_nl({ federn: [], herkunft: [] }, R, u, newDiv, art, nr)
    const st = Array.from(Array(neq), () => new Array(neq).fill(0.0))
    if (await statik_th1(st, R, u, newDiv, false) !== 0) return null
    return zv_ausgangszustand(false, art, nr)
}

//---------------------------------------------------------------------------------------------------------------
function dyn_normalkraefte(statik: TZVStatik): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Normalkraft je Stab aus den Stabendgrößen des Zustands, Mittel aus Anfang und Ende wie bei Th. II. O.;
    // Zug zählt nicht (keine Zugversteifung), nur beim Rubin-Stab
    const N: number[] = []
    for (let e = 0; e < nelem_Balken; e++) {
        const F = statik.stab[e]
        let n = 0.0
        if (F) n = (F[0] + F[3]) / 2.0
        if (!(n < 0.0) && !(el[e] instanceof CRubinStab)) n = 0.0
        N.push(n)
    }
    return N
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
        const k = zv_ausgang_intern(art, nr)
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
        const u_el = el.slice(0, nelem_Balken).map((e: any) => Array.from({ length: e.neqeG }, (_, j) => {
            if (e.lm[j] >= 0) return e.u[j]
            return knoten_verformung(e, j, knoten)
        }))
        return { name: komb_titel(k - 1), lf_index: nlastfaelle + k - 1, knoten: knoten, stab: stab, lager: lager, nichtlinear: true, u_el: u_el }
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
        knoten: knoten, stab: stab, lager: lager, nichtlinear: false,
        u_el: el.slice(0, nelem_Balken).map((e: any) => Array.from({ length: e.neqeG }, (_, j) => {
            if (e.lm[j] >= 0 && j >= e.neqe) return summe((lf) => u_lf[e.lm[j]][lf])        // Gelenk, innerer Freiheitsgrad
            return knoten_verformung(e, j, knoten)
        }))
    }
}

//---------------------------------------------------------------------------------------------------------------
function knoten_verformung(e: any, j: number, knoten: number[][]): number {
    //-----------------------------------------------------------------------------------------------------------
    // Knotenverschiebung am Freiheitsgrad j eines Stabes (Fachwerkstab: je Knoten nur u und w)
    if (j >= e.neqe) return 0.0
    const je_knoten = e.neqe / 2
    if (j < je_knoten) return knoten[e.nod[0]][j]
    return knoten[e.nod[1]][j - je_knoten]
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
async function zv_ausgangszustand_nl(nl: TZVNL, R: number[], u: number[], newDiv: HTMLDivElement,
    art: Ausgangsart = zeitverlauf.ausgang_art, nr = zeitverlauf.ausgang_nr): Promise<TZVStatik | null> {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5d: nichtlinearer statischer Ausgangszustand mit derselben Newton-Iteration wie die Kombinationen
    // (nonlinear(), auch Ketten „Ende von Kombination k“). Dafür bekommen die Elemente vorübergehend die
    // nichtlinearen Federgesetze des Zeitverlaufs; danach wieder die linearen (K_L und Eigenformen mit c). Die
    // Gesetze behalten den bestätigten Zustand, der Zeitverlauf rechnet von dort weiter (Pseudokraft r_0).
    // Starre Lager mit Ausfall können nur bei der Zeitintegration abheben, modal bleiben sie starr (calc_neq_and_springs).
    // art, nr: anderer Zustand als der des Zeitverlaufs (Normalkraft für K − K_G, dann ohne Federn in nl)
    if (art !== 'kombination' && art !== 'bauablauf') {
        write_fehler(msg('Zeitverlauf nichtlinear: der Ausgangszustand muss eine Kombination sein (ein Lastfall geht nur linear)'))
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
    set_matprop_flag(1)
    let statik: TZVStatik | null = null
    try {
        await nonlinear(st, R, u, newDiv, zv_ausgang_intern(art, nr))
        if (nl_ausgang_text !== '') {
            write_fehler(msg(str`Zeitverlauf: der nichtlineare Ausgangszustand ${zv_ausgang_name(art, nr)} wurde nicht erreicht (${nl_ausgang_text}), nicht gerechnet`))
            keineKonvergenzErreicht = true
        } else {
            nl.federn.forEach((fe, j) => {
                const h = nl.herkunft[j]
                if (h.art === 'gelenk') {
                    const f = (el[h.element] as CTimoshenko_beam).gelenkfedern[h.index]
                    fe.s0 = f.s
                    fe.normalkraft = { N0: f.N, a: [], d: [], N_f: 0.0 }      // a, d, N_f in dyn_zeitverlauf
                } else fe.s0 = (el[h.element] as CSpring).s[h.index]
            })
            statik = zv_ausgangszustand(true, art, nr)
        }
    } finally {
        set_matprop_flag(0)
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
        if (!gesetzt) continue
        for (let j = 0; j < 3; j++) {
            if (!node[n].starr_aus[j] || node[n].L[j] < 0) continue
            if (node[n].ausfall[j] !== 0 && starre_lager_mit_ausfall()) continue        // bleibt eine Feder, kann abheben
            weg[node[n].L[j]] = true
        }
    }
    const neu = new Array(neq).fill(-1)
    let n_neu = 0
    for (let i = 0; i < neq; i++) if (!weg[i]) neu[i] = n_neu++
    for (let n = 0; n < nnodesTotal; n++) for (let j = 0; j < 3; j++) if (node[n].L[j] >= 0) node[n].L[j] = neu[node[n].L[j]]
    for (let ie = 0; ie < nelemTotal; ie++) {
        const lm = el[ie].lm
        for (let j = 0; j < lm.length; j++) if (lm[j] >= 0) lm[j] = neu[lm[j]]
    }
    set_neq(n_neu)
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
    set_eigenform_dyn(eigenform_dyn.map(voll))
    dyn_Mr = { ...dyn_Mr, x: voll(dyn_Mr.x), z: voll(dyn_Mr.z), rx: voll(dyn_Mr.rx), rz: voll(dyn_Mr.rz) }
    if (print_mass.length > 0) {
        const pm = print_mass
        print_mass = Array.from({ length: sich.neq }, (_, i) =>
            Array.from({ length: sich.neq }, (_, j) => neu[i] >= 0 && neu[j] >= 0 ? pm[neu[i]][neu[j]] ?? 0.0 : 0.0))
    }
    for (let n = 0; n < sich.L.length; n++) sich.L[n].forEach((v, j) => { node[n].L[j] = v })     // an Ort und Stelle
    el.forEach((e: any, ie: number) => { sich.lm[ie].forEach((v, j) => { e.lm[j] = v }); e.isActive = sich.aktiv[ie] })
    set_neq(sich.neq)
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
        if (dyn_rubin && el[ielem] instanceof CRubinStab) {      // nur die Masse, der Lastvektor kommt aus der Eigenform
            mx += el[ielem].addiere_masse_starrkoerper(1.0, 0.0, new Array(neq).fill(0.0))
            mz += el[ielem].addiere_masse_starrkoerper(0.0, 1.0, new Array(neq).fill(0.0))
            continue
        }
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
    // Schichtenstab und im Rubin-Stab. Bewegen sich nur Verdrehungen (z. B. ein Element zwischen zwei Lagern), alle Freiheitsgrade.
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
        if (!e.isActive || !(e.anzahl_innere_fg?.() > 0 || (dyn_rubin && e instanceof CRubinStab))) continue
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
        if (dyn_rubin) mn = rubin_dyn_produkt(phi, phi, n, n)
        let s = 1.0
        if (zeitverlauf.normierung === 'max') {
            let ieq_max = -1
            for (let i = 0; i < nnodesTotal; i++) {
                for (let j = 0; j < 2; j++) {
                    const ieq = node[i].L[j]
                    if (ieq >= 0 && (ieq_max < 0 || Math.abs(phi[ieq]) > Math.abs(phi[ieq_max]) * (1.0 + 1e-9))) ieq_max = ieq
                }
            }
            let groesste = 0.0
            if (ieq_max >= 0) groesste = phi[ieq_max]
            groesste = rubin_dyn_groesste(n, groesste)
            if (groesste !== 0.0) s = 1.0 / groesste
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
            let groesste = 0.0
            if (ieq_max >= 0) groesste = phi[ieq_max]
            groesste = rubin_dyn_groesste(n, groesste)
            if (groesste < 0.0) s = -s
        }
        for (let i = 0; i < neq; i++) { phi[i] *= s; Mp[i] *= s }
        if (dyn_rubin) {
            for (const st of dyn_rubin.staebe) st.dyn_skalieren(n, s)
        }
        mn *= s * s
        Mphi.push(Mp)
        m.push(mn)
        let L_x = dot(phi, bx), L_z = dot(phi, bz)
        if (dyn_rubin) {                        // in bx und bz fehlen die Rubin-Stäbe
            for (const st of dyn_rubin.staebe) {
                L_x += st.dyn_anteil(st.eigenformen[n], 1.0, 0.0)
                L_z += st.dyn_anteil(st.eigenformen[n], 0.0, 1.0)
            }
        }
        Lx.push(L_x)
        Lz.push(L_z)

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
    let Mall_x = 0.0, Mall_z = 0.0
    if (dyn_rubin) {
        // Rubin-Stab: unendlich viele Eigenformen erreichen seine ganze Masse, die übrige wie sonst aus der Massenmatrix
        const M = dyn_rubin.M_rest.map((zeile) => zeile.slice())
        for (let i = 0; i < neq; i++) {
            if (M[i][i] === 0.0) M[i][i] = 1.0
        }
        const uebrige = (b: number[], r: number[]) => {
            const a = M.map((zeile) => zeile.slice()), x = b.slice()
            return gauss(neq, a, x) === 0 ? dot(b, x) : dot(b, r)
        }
        Mall_x = uebrige(bx, dyn_Mr.rx)
        Mall_z = uebrige(bz, dyn_Mr.rz)
        for (const st of dyn_rubin.staebe) {
            const masse = (st.mue + st.mue_last) * st.sl
            Mall_x += masse
            Mall_z += masse
        }
    } else {
        Mall_x = erreichbar(bx, dyn_Mr.rx)
        Mall_z = erreichbar(bz, dyn_Mr.rz)
    }
    set_dyn_modal({
        m: m, Lx: Lx, Lz: Lz, Mtot_x: dyn_Mr.mx, Mtot_z: dyn_Mr.mz,
        Mall_x: Mall_x, Mall_z: Mall_z
    })
    return Mphi
}

//---------------------------------------------------------------------------------------------------------------
function rubin_dyn_groesste(n: number, groesste: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Eigenform n: betragsgrößte Verschiebung mit Vorzeichen. groesste = die der Knoten, im Rubin-Stab kann sie größer sein
    if (!dyn_rubin) return groesste
    for (const st of dyn_rubin.staebe) {
        if (!st.eigenformen[n]) continue
        const wert = st.dyn_groesste(st.eigenformen[n])
        if (Math.abs(wert) > Math.abs(groesste) * (1.0 + 1.0e-9)) groesste = wert
    }
    return groesste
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
function lastfall_hat_versetzung(iLastfall: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // Versetzungen gibt es nur in der Statik, nicht als zeitabhängige Last und nicht als Anfangsverformung: Meldung
    for (let ieload = 0; ieload < neloads; ieload++) {
        if (eload[ieload].lf === iLastfall && eload[ieload].versetzung) {
            write_fehler(msg(str`Zeitverlauf: Lastfall ${iLastfall} enthält eine Unstetigkeit, sie geht nur in der Statik`))
            return true
        }
    }
    return false
}

//---------------------------------------------------------------------------------------------------------------
function lastsumme_lastfall(iLastfall: number): { x: number, z: number } {
    //-----------------------------------------------------------------------------------------------------------
    // Summe der Knoten- und Elementlasten eines Lastfalls in globaler x- und z-Richtung, auch der Lasten an
    // gehaltenen Freiheitsgraden. Die Elementlastvektoren el_r müssen schon berechnet sein (lastvektor_lastfall).
    let x = 0.0
    let z = 0.0
    let betrag = 0.0                     // Summe der Beträge, für die Rundungsschranke
    for (let i = 0; i < nloads; i++) {
        if (load[i].lf !== iLastfall) continue
        x += load[i].Px
        z += load[i].Pz
        betrag += Math.abs(load[i].Px) + Math.abs(load[i].Pz)
    }
    for (let ieload = 0; ieload < neloads; ieload++) {
        if (eload[ieload].lf !== iLastfall || eload[ieload].art === 8) continue
        const ielem = eload[ieload].element
        if (ielem >= nelem_Balken + nelem_koppelfedern || !el[ielem].isActive) continue
        const rx = el[ielem].starrkoerper_vektor(1.0, 0.0)
        const rz = el[ielem].starrkoerper_vektor(0.0, 1.0)
        for (let j = 0; j < rx.length; j++) {
            const kraft = -eload[ieload].el_r[j]
            x += kraft * rx[j]
            z += kraft * rz[j]
            betrag += Math.abs(kraft * rx[j]) + Math.abs(kraft * rz[j])
        }
    }
    // Lasten mit Gleichgewicht in sich (Temperatur, Vorspannung) lassen nur Rundungsreste übrig
    if (Math.abs(x) < 1.0e-9 * betrag) x = 0.0
    if (Math.abs(z) < 1.0e-9 * betrag) z = 0.0
    return { x: x, z: z }
}

//---------------------------------------------------------------------------------------------------------------
type TFesthaltung = { FL: number[][], RL: number[][], vx: number, vz: number, fest: (TZVFest | null)[] }
function zv_festhaltung(iLastfall: number, statik: TZVStatik | null): TFesthaltung | null {
    //-----------------------------------------------------------------------------------------------------------
    // Kraftanregung: Anteil der Lasten, der nicht in K·u steckt (Wert für f = 1). Bei festgehaltenen Knoten (u = 0)
    // bleiben im Stab die Volleinspanngrößen der Elementlasten und der Verlauf dazwischen; Lasten in Richtung eines
    // gehaltenen Freiheitsgrads gehen direkt ins Lager. Die Elementlastvektoren el_r müssen schon berechnet sein
    // (lastvektor_lastfall). null = kein solcher Anteil (nur Knotenlasten an freien Knoten).
    const nst = nelem_Balken
    const FL: number[][] = Array.from({ length: nst }, () => [0, 0, 0, 0, 0, 0])
    const fest: (TZVFest | null)[] = new Array(nst).fill(null)
    const u_null = new Array(neq).fill(0.0)
    let vorhanden = false
    for (let i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)

    // vorgegebene Knotenverformungen (Art 8) wirken im Zeitverlauf nicht: solange aus dem Lastfall nehmen
    const verformungen = eload.filter((l) => l.art === 8 && l.lf === iLastfall)
    for (const l of verformungen) l.lf = -1

    for (let ielem = 0; ielem < nst; ielem++) {
        if (!el[ielem].isActive) continue
        if (!eload.some((l) => l.element === ielem && l.lf === iLastfall)) continue
        vorhanden = true
        const F = el[ielem].berechneInterneKraefte(ielem, iLastfall, 0, u_null) as number[]
        if (el[ielem].neqe === 4) FL[ielem] = [F[0], F[1], 0.0, F[2], F[3], 0.0]
        else FL[ielem] = F.slice(0, 6)
        el[ielem].berechneLagerkraefte()
        fest[ielem] = zv_festhaltung_verlauf(ielem, iLastfall, FL[ielem], statik)
    }
    for (const l of verformungen) l.lf = iLastfall

    // Knotenlasten wie in der Statik; gebraucht werden nur die gehaltenen Freiheitsgrade, an den freien Freiheitsgraden
    // (auch mit Knotenfeder) steht die Last in der Bewegungsgleichung
    for (let i = 0; i < nloads; i++) {
        if (load[i].lf !== iLastfall) continue
        for (let j = 0; j < 3; j++) {
            if (node[load[i].node].L[j] >= 0 || load[i].p[j] === 0.0) continue
            lagerkraft[load[i].node][j] += load[i].p[j]
            vorhanden = true
        }
    }
    for (let k = 0; k < nnodes; k++) {
        for (let j = 0; j < 3; j++) {
            if (node[k].L[j] >= 0) lagerkraft[k][j] = 0.0
        }
    }
    if (!vorhanden) return null
    const { RL, vx, vz } = lager_aus_lagerkraft()
    return { FL: FL, RL: RL, vx: vx, vz: vz, fest: fest }
}

//---------------------------------------------------------------------------------------------------------------
function zv_statik_stelle(e: any, lf_index: number, zeilen: { N: number, V: number, M: number }[], s: TZVStelle): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // N, V, M des statischen Ausgangszustands an einer Stelle der Hüllkurve; Zwischenstellen beim Biegestab genau, sonst
    // (Fachwerkstab) linear zwischen den Nachbarn
    const a = zeilen[s.index]
    if (s.anteil === 0.0) return [a.N, a.V, a.M]
    if (typeof e.sg_punkt === 'function' && e.hat_sg_punkt(lf_index)) {
        const p = e.sg_punkt(lf_index, s.x)
        return [p.N, p.V, p.M]
    }
    const b = zeilen[s.index + 1]
    return [a.N + s.anteil * (b.N - a.N), a.V + s.anteil * (b.V - a.V), a.M + s.anteil * (b.M - a.M)]
}

//---------------------------------------------------------------------------------------------------------------
function zv_festhaltung_verlauf(ielem: number, iLastfall: number, FL: number[], statik: TZVStatik | null): TZVFest {
    //-----------------------------------------------------------------------------------------------------------
    // Verlauf im Element aus den Elementlasten bei festgehaltenen Knoten (direkt nach berechneInterneKraefte mit u = 0),
    // an den Stellen der Hüllkurve: Zustandslinie des Ausgangszustands, sonst die Teilungspunkte
    const e = el[ielem]
    const sl = e.sl
    const stellen: { x: number, iteil: number, x_vor: number }[] = []     // iteil, x_vor: links/rechts einer Einzellast
    let zeilen: { x: number, neu: boolean }[] = []                        // neu: zwischen den Teilungspunkten
    if (statik) zeilen = sg_zeilen(e, statik.lf_index, true, false)
    else zeilen = e.x_.slice(0, e.nTeilungen).map((x: number) => ({ x: x, neu: false }))
    const alle = zv_zwischenstellen(zeilen.map((zl) => zl.x))
    let iteil = 0
    for (const stelle of alle) {
        const zeile = stelle.anteil > 0.0 ? { x: stelle.x, neu: true } : zeilen[stelle.index]
        if (zeile.neu) {
            stellen.push({ x: zeile.x, iteil: 1, x_vor: NaN })
        } else {
            let x_vor = NaN
            if (iteil > 0) x_vor = e.x_[iteil - 1]
            stellen.push({ x: zeile.x, iteil: iteil, x_vor: x_vor })
            iteil++
        }
    }

    const erg: TZVFest = { x: [], zusatz: alle.map((s) => s.anteil > 0.0), dSG: [], u: [], w: [] }
    let ende = FL.slice(3, 6)                     // N, V, M am Stabende
    if (e instanceof CTimoshenko_beam) {
        const ctx = e.sg_kontext(ielem, iLastfall - 1)
        for (const s of stellen) {
            const p = e.sg_wert(ctx, s.x, s.iteil, s.x_vor)
            erg.x.push(s.x)
            erg.dSG.push([p.N, p.V, p.M])
            erg.u.push(p.u)
            erg.w.push(p.w)
        }
        // An einem Gelenk fehlt in FL die Volleinspanngröße, sie steht am Freiheitsgrad des Gelenks. Darum das Ende aus
        // dem Gleichgewicht im Stab, hinter einer Einzellast am Stabende (x_vor = x)
        const p = e.sg_wert(ctx, sl, 1, sl)
        ende = [p.N, p.V, p.M]
    } else {
        const N = (e as CTruss).normalkraft_verlauf(ielem, iLastfall - 1)
        alle.forEach((s) => {
            let N_x = N[s.index]
            if (s.anteil > 0.0) N_x += s.anteil * (N[s.index + 1] - N[s.index])
            erg.x.push(s.x)
            erg.dSG.push([N_x, FL[1], 0.0])
            erg.u.push(0.0)
            erg.w.push(0.0)
        })
    }
    // Gerade zwischen den Stabenden abziehen, sie steckt schon in den Stabendgrößen
    for (let k = 0; k < erg.x.length; k++) {
        const xi = sl > 0.0 ? Math.min(Math.max(erg.x[k] / sl, 0.0), 1.0) : 0.0
        for (let c = 0; c < 3; c++) erg.dSG[k][c] -= (1.0 - xi) * FL[c] + xi * ende[c]
    }
    return erg
}

//---------------------------------------------------------------------------------------------------------------
function zv_statischer_rest(K: number[][], P: number[], formen: number[][]): number[] | null {
    //-----------------------------------------------------------------------------------------------------------
    // Statische Korrektur der modalen Lösung: statische Verschiebung unter P (Wert für f = 1) ohne den Anteil, den die
    // K-orthogonalen Ansatzvektoren schon enthalten: K⁻¹ P - Σ φ (φᵀP)/(φᵀKφ). Der Rest folgt der Last ohne Trägheit. Für
    // masselose Freiheitsgrade ist das exakt, ohne ihn blieben ihre Volleinspannmomente als Fehler an den Knoten stehen.
    // null = kein nennenswerter Rest oder K singulär
    const rest = P.slice()
    const K_kopie = K.map((zeile) => zeile.slice())
    if (gauss(neq, K_kopie, rest) !== 0) return null
    let gesamt = 0.0
    for (let i = 0; i < neq; i++) gesamt = Math.max(gesamt, Math.abs(rest[i]))

    for (const form of formen) {
        let steifigkeit = 0.0            // φᵀ K φ
        let last = 0.0                   // φᵀ P
        for (let i = 0; i < neq; i++) {
            let Kphi_i = 0.0
            for (let j = 0; j < neq; j++) Kphi_i += K[i][j] * form[j]
            steifigkeit += form[i] * Kphi_i
            last += form[i] * P[i]
        }
        if (!(steifigkeit > 0.0) || !Number.isFinite(steifigkeit)) continue
        for (let i = 0; i < neq; i++) rest[i] -= form[i] * last / steifigkeit
    }

    let groesst = 0.0
    for (let i = 0; i < neq; i++) groesst = Math.max(groesst, Math.abs(rest[i]))
    if (!(groesst > 1.0e-9 * gesamt)) return null
    return rest
}

//---------------------------------------------------------------------------------------------------------------
function zv_energie_statischer_rest(energie: TEnergie, f: Float64Array, P: number[], rest: number[]) {
    //-----------------------------------------------------------------------------------------------------------
    // Energie des statischen Rests u_R f(t): Er folgt der Last ohne Trägheit und ist K-orthogonal zu den Ansatzvektoren, seine
    // elastische Energie ½ f² Pᵀu_R kommt also dazu, ebenso groß ist die Arbeit der Last
    let c = 0.0
    for (let i = 0; i < neq; i++) c += P[i] * rest[i]
    const E_anfang = 0.5 * c * f[0] * f[0]
    energie.E0 += E_anfang
    for (let i = 0; i < f.length; i++) {
        const E = 0.5 * c * f[i] * f[i]
        energie.el[i] += E
        energie.W[i] += E - E_anfang
    }
}

//---------------------------------------------------------------------------------------------------------------
function zv_dargestellte_kraft(z: TZeitverlauf, f: Float64Array | null, F_stoss: Float64Array | null): TZVKraft | null {
    //-----------------------------------------------------------------------------------------------------------
    // Kraft für das eigene Diagramm der Zeitverlaufskurve. Gibt es die gewählte Kraft nicht (z. B. Kontaktkraft ohne
    // Stoßkörper), gilt „automatisch“: beim Stoß die Kontaktkraft, sonst die größere der beiden Lastsummen und ohne
    // Lastsumme (nur Momente, Temperatur) der Faktor f(t)
    let art = z.kraft_anzeige
    if (art === 'keine') return null
    if (art === 'stoss' && F_stoss === null) art = 'automatisch'
    if (art !== 'stoss' && f === null) art = 'automatisch'
    let summe = { x: 0.0, z: 0.0 }
    if (f !== null) summe = lastsumme_lastfall(z.kraft_lf)
    if (art === 'automatisch') {
        if (F_stoss !== null) art = 'stoss'
        else if (f === null) return null
        else if (summe.x === 0.0 && summe.z === 0.0) art = 'faktor'
        else if (Math.abs(summe.x) > Math.abs(summe.z)) art = 'summe_x'
        else art = 'summe_z'
    }
    if (art === 'stoss' && F_stoss !== null) return { art: 'stoss', knoten: -1, richtung: 0, werte: F_stoss }
    if (f === null) return null

    let groesse = 1.0
    if (art === 'summe_x') groesse = summe.x
    else if (art === 'summe_z') groesse = summe.z
    else if (art === 'knoten') {
        groesse = 0.0
        for (let i = 0; i < nloads; i++) {
            if (load[i].lf !== z.kraft_lf || load[i].node !== zv_index.kraft) continue
            if (z.kraft_richtung === 0) groesse += load[i].Px
            else if (z.kraft_richtung === 1) groesse += load[i].Pz
            else groesse += load[i].p[2]
        }
        if (groesse === 0.0) write_hinweis(msg(str`Hinweis Zeitverlauf: im Lastfall ${z.kraft_lf} gibt es am Knoten ${z.kraft_knoten} keine Last in der Richtung, die dargestellt werden soll`))
    }
    const werte = new Float64Array(f.length)
    for (let i = 0; i < f.length; i++) werte[i] = groesse * f[i]
    return { art: art as TZVKraft['art'], knoten: zv_index.kraft, richtung: z.kraft_richtung, werte: werte }
}

//---------------------------------------------------------------------------------------------------------------
type TZVNL = { federn: TNLFeder[], herkunft: { art: 'gelenk' | 'knoten', element: number, index: number, kennlinie: string }[] }
function zv_nl_federn(): TZVNL {
    //-----------------------------------------------------------------------------------------------------------
    // Stufe 5d: nichtlineare Federn für den Zeitverlauf (nur bei „Materialeigenschaften nichtlinear“):
    // Federgelenke der Stäbe und Knotenfedern. Das System (K, Eigenformen) ist in der Dynamik linear mit der
    // Anfangssteigung c aufgestellt, die Elemente haben deshalb lineare Federgesetze. Für den Zeitverlauf
    // bekommt jede Feder hier ein eigenes nichtlineares Gesetz aus ihrer Kennlinie (mit Ausfall bei Knotenfedern).
    // Starre Lager mit Ausfall sind bei der Zeitintegration sehr steife Federn mit Ausfall (calc_neq_and_springs), modal bleiben
    // sie starr (Hinweis in cad_rechnen).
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
                if (e.starr[j] && !starre_lager_mit_ausfall()) continue        // starres Lager mit Bauphase
                const kl = e.kennlinie[j] ? get_federkennlinie(e.kennlinie[j]) : null
                let gesetz: Federgesetz = kl ? erzeuge_federgesetz(kl, true) : new FederLinear(k[j])
                if (e.ausfall[j] !== 0) gesetz = new FederAusfall(gesetz, e.ausfall[j])
                if (gesetz.ist_linear()) continue
                federn.push({
                    name: msg(str`Knoten ${e.nod + 1}`) + ' ' + ["x'", "z'", 'φ'][j], art: j === 2 ? 'M' : 'N',
                    ieq: [e.lm[j]], b: [1.0], c: k[j], gesetz: gesetz, sigma: 1.0, starr: e.starr[j] ? e.ausfall[j] : undefined
                })
                herkunft.push({ art: 'knoten', element: ielem, index: j, kennlinie: e.kennlinie[j] })
            }
        }
    }
    return { federn, herkunft }
}

//---------------------------------------------------------------------------------------------------------------
function pseudokraft_stabendgroessen(e: CTimoshenko_beam, b: number[]): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Stabendgrößen zur Pseudokraft 1 eines Federgelenks (innere Kraft b im Element)
    const FL: number[] = []
    for (let i = 0; i < 6; i++) {
        let w = 0.0
        for (let j = 0; j < e.neqe; j++) w += e.TfG2L[i][j] * b[j]
        if (i < 3) w = -w
        FL.push(w)
    }
    return FL
}

//---------------------------------------------------------------------------------------------------------------
function zv_pdelta_staebe(statik: TZVStatik | null, statik_N: TZVStatik, nl: TZVNL): TPDeltaStab[] {
    //-----------------------------------------------------------------------------------------------------------
    // Zeitintegration mit N(t) (Stufe 5): je Stab die geometrische Steifigkeit und die Normalkraft als lineare Funktion der
    // Verschiebungen, der Last der Kraftanregung und der Pseudokräfte. Normalkraft wie in K − K_G: Mittel aus Anfang und Ende
    // (die Trägheitskräfte der Stabmasse heben sich darin bis auf einen kleinen Rest auf).
    // statik: überlagerter Ausgangszustand, statik_N: Zustand für die Normalkraft (ohne Ausgangszustand nur sie)
    const staebe: TPDeltaStab[] = []
    const N_ref = dyn_normalkraefte(statik_N)
    let festhaltung: TFesthaltung | null = null
    set_R_internal(new Array(neq).fill(0.0))
    if (zeitverlauf.kraft_lf > 0) {
        lastvektor_lastfall(zeitverlauf.kraft_lf)                   // berechnet die Elementlastvektoren
        festhaltung = zv_festhaltung(zeitverlauf.kraft_lf, statik)
    }
    const einheit = new Array(neq).fill(0.0)
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        const e = el[ielem]
        if (!e.isActive) continue
        const m = e.pdelta_matrizen()
        if (m === null) continue
        const ende = e.neqe / 2                                     // Stelle von Ne in den Stabendgrößen des Elements
        const n: number[] = new Array(e.neqeG).fill(0.0)
        for (let k = 0; k < e.neqeG; k++) {
            const ieq = e.lm[k]
            if (ieq < 0) continue
            einheit[ieq] = 1.0
            const F = e.berechneInterneKraefte(ielem, 0, 0, einheit, true) as number[]
            n[k] = (F[0] + F[ende]) / 2.0
            einheit[ieq] = 0.0
        }
        const d = nl.herkunft.map((h) => {
            if (h.art !== 'gelenk' || h.element !== ielem) return 0.0
            const FL = pseudokraft_stabendgroessen(e as CTimoshenko_beam, (e as CTimoshenko_beam).gelenkfedern[h.index].b)
            return (FL[0] + FL[3]) / 2.0
        })
        const F0 = statik_N.stab[ielem]
        let N_f = 0.0
        if (festhaltung) N_f = (festhaltung.FL[ielem][0] + festhaltung.FL[ielem][3]) / 2.0
        let u_s: number[] = new Array(e.neqeG).fill(0.0)
        if (statik?.u_el) u_s = statik.u_el[ielem]
        staebe.push({
            element: ielem, ieq: e.lm.slice(0, e.neqeG), G: m.G, S: m.S, n: n, d: d,
            N0: (F0[0] + F0[3]) / 2.0, N_ref: N_ref[ielem], N_f: N_f, u_s: u_s
        })
    }
    return staebe
}

//---------------------------------------------------------------------------------------------------------------
function zv_pdelta_auswertung(staebe: TPDeltaStab[], loes: TDynLoesung): TZVPDelta {
    //-----------------------------------------------------------------------------------------------------------
    // Zuordnung zu Elementen und Lagern. Bei Knotenfedern und abhebenden Lagern ist die Lagerkraft die Federkraft
    const nr: number[] = new Array(nelem_Balken).fill(-1)
    const lager: [number, number][][][] = Array.from({ length: nnodes }, () => [[], [], []])
    staebe.forEach((st, i) => {
        nr[st.element] = i
        const e = el[st.element]
        const je_knoten = e.neqe / 2
        for (let k = 0; k < e.neqe; k++) {
            const knoten = e.nod[Math.floor(k / je_knoten)]
            const richtung = k % je_knoten
            if (!zv_gelagert(knoten, richtung) || lager_aus_feder(knoten, richtung)) continue
            lager[knoten][richtung].push([i, k])
        }
    })
    return { staebe: staebe, dN: loes.dN!, u: loes.q, nr: nr, lager: lager }
}

//---------------------------------------------------------------------------------------------------------------
function lager_aus_feder(knoten: number, richtung: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // Lagerkraft = Federkraft: Knotenfeder oder starres Lager, das bei der Zeitintegration abheben kann
    return node[knoten].L_org[richtung] > 1 || lager_hebt_ab(knoten, richtung)
}

//---------------------------------------------------------------------------------------------------------------
function lager_hebt_ab(knoten: number, richtung: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // starres Lager mit Ausfall, bei der Zeitintegration eine sehr steife Feder
    return starre_lager_mit_ausfall() && node[knoten].starr_aus[richtung] && (node[knoten].ausfall?.[richtung] ?? 0) !== 0
}

//---------------------------------------------------------------------------------------------------------------
function zv_normalkraft_kopplung(nl: TZVNL, festhaltung: TFesthaltung | null) {
    //-----------------------------------------------------------------------------------------------------------
    // M-N-Interaktion im Zeitverlauf (Stufe 5d): Normalkraft am Federgelenk als lineare Funktion der
    // Verschiebungen (relativ zum Ausgangszustand) und der Pseudokräfte der Federn im selben Stab:
    // N = N0 + a·u + Σ d_k r_k. a aus Einheitsverschiebungen der Freiheitsgrade des Stabs (K·u ohne Elementlasten),
    // d wie die Stabendkräfte der Pseudokraft-Koordinaten in dyn_zeitverlauf. N0 aus dem Ausgangszustand. Dazu N_f · f(t) aus
    // den Elementlasten der Kraftanregung (festhaltung). Die Trägheitskräfte der Stabmasse fehlen in N.
    if (!R_internal || R_internal.length !== neq) set_R_internal(new Array(neq).fill(0.0))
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
            return hk.art === 'gelenk' && hk.element === h.element ? pseudokraft_stabendgroessen(e, e.gelenkfedern[hk.index].b)[c] : 0.0
        })
        let N_f = 0.0
        if (festhaltung) N_f = festhaltung.FL[h.element][c]
        fe.normalkraft = { N0: fe.normalkraft?.N0 ?? 0.0, a: a, d: d, N_f: N_f }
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
        for (let j = 0; j < 3; j++) {
            if (node[nodi].L_org[j] > 1) lagerkraft[nodi][j] = F[j]
            if (lager_hebt_ab(nodi, j)) lagerkraft[nodi][j] = 0.0        // eigene Koordinate in dyn_zeitverlauf
        }
    }
    return FL
}

// Beschleunigung je Koordinate des Zeitverlaufs: a der freien Freiheitsgrade, dazu die Bodenbewegung (bx, bz) des ganzen Systems
type TZVBeschleunigung = { a: number[] | null, bx: number, bz: number }

//---------------------------------------------------------------------------------------------------------------
function stab_beschleunigung(ielem: number, b: TZVBeschleunigung): number[] | null {
    //-----------------------------------------------------------------------------------------------------------
    // Beschleunigungen der Element-Freiheitsgrade, null = der Stab bewegt sich nicht mit
    const e = el[ielem]
    let a_e: number[] = new Array(e.neqeG).fill(0.0)
    if (b.bx !== 0.0 || b.bz !== 0.0) a_e = e.starrkoerper_vektor(b.bx, b.bz)
    if (b.a !== null) {
        for (let j = 0; j < e.neqeG; j++) {
            const ieq = e.lm[j]
            if (ieq >= 0) a_e[j] += b.a[ieq]
        }
    }
    if (a_e.every((x) => x === 0.0)) return null
    return a_e
}

//---------------------------------------------------------------------------------------------------------------
function traegheit_addieren(FL: number[][], b: TZVBeschleunigung) {
    //-----------------------------------------------------------------------------------------------------------
    // Trägheitskräfte M_e a_e der Stäbe zu den Stabendgrößen FL und zu lagerkraft addieren. K_e u_e allein ist an den Knoten
    // nicht im Gleichgewicht: bei verteilter Masse bliebe am gelenkigen Lager ein Moment stehen
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        if (!el[ielem].isActive) continue
        const a_e = stab_beschleunigung(ielem, b)
        if (a_e === null) continue
        const F = el[ielem].traegheit_stabendgroessen(a_e)
        FL[ielem] = FL[ielem].map((x, c) => x + F[c])
        el[ielem].berechneLagerkraefte()
    }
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
// verlauf[k][Element]: Verlauf im Stab aus der Beschleunigung -ω² φ_n q_n der Stabmasse, null = keine Beschleunigung. Er wird gleich
// hier festgelegt, weil die Elemente nach der Statik wieder zum Anfangssystem des Bauablaufs gehören
type TMMAnteile = { FLm: number[][][], nf: number, rho: number[][] | null, verlauf: (((xs: number[]) => number[][]) | null)[][] }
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
    set_mm_erg(keineKonvergenzErreicht_eigv || !dm ? null : multimodal_vorbereiten({
        omega: dyn_omega, Lx: dm.Lx, m: dm.m, Mtot: dm.Mtot_x, Mall: dm.Mall_x
    }, 'x'))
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
    set_R_internal(new Array(neq).fill(0.0))
    const FLm: number[][][] = [], RLm: number[][][] = [], Vxm: number[] = [], Vzm: number[] = []
    const verlauf: TMMAnteile['verlauf'] = []
    for (const f of formen) {
        const FL = form_stabendgroessen(eigenform_dyn[f.n])
        // Trägheitskräfte der Stabmasse wie im Zeitverlauf: -ω² M_e φ_n
        const omega2 = dyn_omega[f.n] * dyn_omega[f.n]
        traegheit_addieren(FL, { a: eigenform_dyn[f.n].map((x) => -omega2 * x), bx: 0.0, bz: 0.0 })
        const beschl: TZVBeschleunigung = { a: eigenform_dyn[f.n].map((x) => -omega2 * x * f.q * fak), bx: 0.0, bz: 0.0 }
        const verlauf_n: TMMAnteile['verlauf'][0] = []
        for (let ie = 0; ie < nst; ie++) {
            let a_e: number[] | null = null
            if (el[ie].isActive) a_e = stab_beschleunigung(ie, beschl)
            if (a_e === null) verlauf_n.push(null)
            else verlauf_n.push(el[ie].traegheit_verlauf(a_e))
        }
        verlauf.push(verlauf_n)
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
    return { FLm, nf, rho, verlauf }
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
            for (let k = 0; k < an.nf; k++) {
                v[k] = (1.0 - xi_) * an.FLm[k][ie][c] + xi_ * an.FLm[k][ie][c + 3]
                const verlauf = an.verlauf[k][ie]
                if (verlauf !== null) v[k] += verlauf([xi_ * el[ie].sl])[0][c]
            }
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
    set_dyn_el_aus(sich ? sich.aktiv.map((a, ie) => a && !el[ie].isActive) : [])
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
        set_ersatz_erg(keineKonvergenzErreicht_eigv ? null : ersatzkraft_rechnen({
            omega: dyn_omega, phi: eigenform_dyn, Lx: dyn_modal!.Lx, m: dyn_modal!.m, bx: dyn_Mr.x, rx: dyn_Mr.rx, u_g,
            knoten: node.slice(0, nnodesTotal).map((k) => ({
                x: k.x, z: k.z, L: k.L,
                gelagert: k.L_org[0] === 1 || k.L_org[1] === 1 || k.L_org[2] === 1 || k.kx > 0 || k.kz > 0 || k.kphi > 0
            })),
        }))
        const meldungen: string[] = []
        let geaendert = false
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
            meldungen.push(r.meldung)
            if (r.geaendert) geaendert = true
        }
        if (ersatz_erg) {
            ersatz_erg.z = ersatzkraft_vertikal_rechnen({
                omega: dyn_omega, Lz: dyn_modal!.Lz, m: dyn_modal!.m, bz: dyn_Mr.z, rz: dyn_Mr.rz, Mall: dyn_modal!.Mall_z,
                knoten: node.slice(0, nnodesTotal).map((k) => ({ x: k.x, z: k.z, L: k.L })), ungeteilt: riegel_ungeteilt(),
            })
            if (ersatz_erg.z && !ersatz_erg.z.fehler) {
                const r = await lastfall_Ez_anlegen(ersatz_erg.z)
                meldungen.push(r.meldung)
                if (r.geaendert) geaendert = true
            }
        }
        if (geaendert && !erdbeben_wiederholung) {
            erdbeben_meldung_vorlauf = meldungen.join(' ')
            return null
        }
        meldung = erdbeben_meldung_vorlauf || meldungen.join(' ')
    }
    erdbeben_meldung_vorlauf = ''

    as_multimodal_formen()
    return meldung
}

//---------------------------------------------------------------------------------------------------------------
function riegel_ungeteilt(): string[] {
    //-----------------------------------------------------------------------------------------------------------
    // Nummern der eher waagerechten Stäbe mit Masse, die nur aus einem Element bestehen (Vertikalkomponente beim
    // Ersatzkraftverfahren: ihre Masse sitzt dann ganz an den Enden)
    const anzahl = new Map<number, number>()
    for (let ie = 0; ie < nelem_Balken; ie++) anzahl.set(el_gruppe(ie), (anzahl.get(el_gruppe(ie)) ?? 0) + 1)
    const nummern: string[] = []
    for (let ie = 0; ie < nelem_Balken; ie++) {
        if (!el[ie].isActive || anzahl.get(el_gruppe(ie)) !== 1) continue
        const n1 = node[element[ie].nod[0]], n2 = node[element[ie].nod[1]]
        if (Math.abs(n2.z - n1.z) >= Math.abs(n2.x - n1.x)) continue
        const masse = el[ie].addiere_masse_starrkoerper(0.0, 1.0, new Array(neq).fill(0.0))
        if (masse > 0.0) nummern.push(el_name(ie))
    }
    return nummern
}

//---------------------------------------------------------------------------------------------------------------
async function erdbeben_nachlauf(newDiv: HTMLDivElement, meldung: string) {
    //-----------------------------------------------------------------------------------------------------------
    // Berechnungsart „statisch + Erdbeben“, nach der Statik: Ausgabe der Eigenwerte, des Ersatzkraftverfahrens
    // und des multimodalen Verfahrens mit dem Grundzustand (bei Th. II. O. bzw. nichtlinear aus der Kette)
    if (erdbeben_endsystem_text) write_hinweis(erdbeben_endsystem_text)
    dyn_ausgabe(newDiv)

    if (ersatz_erg) {
        ausgabe_ersatzkraft(newDiv, ersatz_erg, meldung)
        if (!ersatz_erg.fehler) ausgabe_verschiebung(newDiv, ersatz_erg.verschiebung, msg('Ersatzkraftverfahren: Verschiebungen und Stockwerksverschiebung'))
        if (ersatz_erg.fehler) {
            write_fehler(msg('Ersatzkraftverfahren') + ': ' + ersatz_erg.fehler)
        } else {
            write(msg('Ersatzkraftverfahren') + ': F_b = ' + myFormat(ersatz_erg.Fb, 2, 3) + ' kN. ' + meldung)
        }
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
            write_fehler(msg(str`Antwortspektrum: den Grundzustand ${name} gibt es nicht, gerechnet ohne Grundzustand`))
        } else if (kette && art === 'lastfall') {
            write_fehler(msg('Antwortspektrum: bei Theorie II. Ordnung, nichtlinearen Materialeigenschaften oder Bauablauf ist der Grundzustand eine Kombination oder das Ende einer Bauphase, kein Lastfall; gerechnet ohne Grundzustand'))
        } else if (kette) {
            as_statik = grundzustand_kette(art === 'bauablauf' ? am.modal_grund_nr : nbau_r + am.modal_grund_nr, name)
            if (THIIO_flag !== 0 || !bauphasen_erzwungen)
                write_hinweis(msg('Antwortspektrum: Grundzustand nach Theorie II. Ordnung bzw. nichtlinear, E linear nach Theorie I. Ordnung; max/min = Grundzustand ± E ist eine Näherung (P-Δ für E über den Beiwert θ, EN 1998-1, 4.4.2.2)'))
        } else {
            as_statik = zv_ausgangszustand(false, art, am.modal_grund_nr)
        }
    }
    as_multimodal_huelle(as_statik)
    const mm = mm_erg as TMMErgebnis | null
    if (mm) {
        ausgabe_multimodal(newDiv)
        if (mm.fehler) {
            write_fehler(msg('Multimodales Antwortspektrumverfahren') + ': ' + mm.fehler)
        } else {
            write(msg('Multimodales Antwortspektrumverfahren') + ': E(ΣA_x) = ' + myFormat(mm.Vx, 2, 3) + ' kN')
        }
    }
    antwortspektrum_anzeige_aktualisieren()
}

//---------------------------------------------------------------------------------------------------------------
function dyn_zeitverlauf(stiff: number[][], mass: number[][], Mphi: number[][], statik: TZVStatik | null,
    statik_N: TZVStatik | null, nl: TZVNL) {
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

    const xi = daempfung_werte(z, omega)
    for (let n = 0; n < nm; n++) {
        const xi_frei = zeitintegration && z.daempfung === 'rayleigh'      // C geht direkt ein, auch überkritisch
        if (xi_frei) continue
        if (!(omega[n] > 0.0)) { write_fehler(msg(str`Zeitverlauf: Eigenform ${n + 1} hat keine positive Eigenkreisfrequenz`)); return }
        if (!(xi[n] >= 0.0 && xi[n] < 1.0)) {
            write_fehler(msg(str`Zeitverlauf: der Dämpfungsgrad der Eigenform ${n + 1} muss zwischen 0 und 100 % liegen (ist ${myFormat(xi[n] * 100.0, 1, 2)} %)`))
            return
        }
    }

    let pdelta_staebe: TPDeltaStab[] | undefined = undefined
    if (zeitintegration && dyn_N_veraenderlich && statik_N) pdelta_staebe = zv_pdelta_staebe(statik, statik_N, nl)

    // Zentrale Differenzen: konzentrierte Massen und kritischer Zeitschritt, daraus auf Wunsch Δt
    let explizit: TZVExplizit | null = null
    if (zeitintegration && z.verfahren === 'zentral') {
        explizit = zv_explizit(z, stiff, Mphi, phi.slice(0, nm), omega, xi, nl, pdelta_staebe)
        if (explizit === null) return
    }

    let dt = z.dt
    if (explizit) dt = explizit.dt
    let nt = Math.round(z.dauer / dt) + 1
    if (!(dt > 0) || !(nt >= 2) || nt > 1000001) {
        write_fehler(msg('Zeitverlauf: Zeitschritt bzw. Dauer ungültig (höchstens 1 000 000 Zeitschritte)'))
        return
    }
    let t: Float64Array = new Float64Array(nt)
    for (let i = 0; i < nt; i++) t[i] = i * dt

    // Bodenbewegung
    let agx: Float64Array | null = null, agz: Float64Array | null = null
    let ugx: Float64Array | null = null, ugz: Float64Array | null = null
    if (z.boden === 'generator') {
        const w = zeitfunktion_werte(z.boden_f, t)
        if (z.boden_richtung === 0) agx = w; else agz = w
    } else if (z.boden === 'datei' || z.boden === 'spektrum') {
        const a = z.akzelerogramm
        if (z.boden === 'spektrum' && !beben_passt_zum_antwortspektrum(z.beben)) {
            write_hinweis(msg('Hinweis Zeitverlauf: die Standortwerte im Dialog Antwortspektrum wurden geändert, das künstliche Beben gehört noch zu den alten Werten. Erzeuge es im Dialog Zeitverlauf neu'))
        }
        if (a.ax.length > 0) agx = interpolieren(a.t, a.ax, t, z.faktor)
        if (a.az.length > 0) agz = interpolieren(a.t, a.az, t, z.faktor)
        if (a.ux.length > 0) ugx = interpolieren(a.t, a.ux, t, z.faktor, true)
        if (a.uz.length > 0) ugz = interpolieren(a.t, a.uz, t, z.faktor, true)
        if (a.t.length >= 2) {
            let dt_min = Infinity
            for (let i = 1; i < a.t.length; i++) dt_min = Math.min(dt_min, a.t[i] - a.t[i - 1])
            if (dt > dt_min * (1.0 + 1e-6)) write_hinweis(msg(str`Hinweis Zeitverlauf: der Zeitschritt ${dt} s ist größer als der Abtastschritt der Aufzeichnung (${myFormat(dt_min, 3, 5)} s), Spitzen der Bodenbeschleunigung gehen verloren`))
        }
        if (agx === null && agz === null) write_hinweis(msg('Hinweis Zeitverlauf: in der Aufzeichnung ist keine Bodenbeschleunigung zugeordnet'))
    }

    // Kraftanregung
    let P: number[] | null = null, f: Float64Array | null = null
    if (z.kraft_lf > 0) {
        if (lastfall_hat_versetzung(z.kraft_lf)) return
        const lv = lastvektor_lastfall(z.kraft_lf)
        if (lv.mit_verformung) write_hinweis(msg(str`Hinweis Zeitverlauf: vorgegebene Knotenverformungen in Lastfall ${z.kraft_lf} werden nicht berücksichtigt`))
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
            if (lastfall_hat_versetzung(z.anfang_lf)) return
            const lv = lastvektor_lastfall(z.anfang_lf)
            if (lv.mit_verformung) write_hinweis(msg(str`Hinweis Zeitverlauf: vorgegebene Knotenverformungen in Lastfall ${z.anfang_lf} werden nicht berücksichtigt`))
            u0 = lv.R
        } else {
            // ohne Lastfall: Einheitskraft (bzw. -moment) am Knoten in der gewählten Richtung, unten skaliert
            const ieq = zv_index.anfang >= 0 ? node[zv_index.anfang].L[z.anfang_richtung] : -1
            if (ieq < 0) {
                write_fehler(msg('Zeitverlauf: am gewählten Knoten ist die Anfangsverformung in dieser Richtung gehalten'))
                return
            }
            u0 = new Array(neq).fill(0.0)
            u0[ieq] = 1.0
        }
        const K = stiff.map((zeile) => zeile.slice())
        if (gauss(neq, K, u0) !== 0) {
            write_fehler(msg('Zeitverlauf: die Anfangsverformung lässt sich nicht berechnen (Steifigkeitsmatrix singulär)'))
            return
        }
        let k_ref = -1, j_ref = 0
        if (zv_index.anfang >= 0) {
            k_ref = zv_index.anfang; j_ref = z.anfang_richtung
            const ieq = node[k_ref].L[j_ref]
            if (z.anfang_wert !== 0.0) {
                if (ieq < 0 || u0[ieq] === 0.0) {
                    write_fehler(msg('Zeitverlauf: am gewählten Knoten ist die Anfangsverformung in dieser Richtung null bzw. gehalten, sie lässt sich nicht skalieren'))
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
        pdelta: pdelta_staebe,
        u0: u0_vek, u_stat: null, federn: nl.federn      // Ausgangszustand nichtlinear: s0 je Feder
    }
    let festhaltung_N: TFesthaltung | null = null
    if (P && nl.federn.some((fe) => fe.gesetz.setze_normalkraft)) {
        set_R_internal(new Array(neq).fill(0.0))
        festhaltung_N = zv_festhaltung(z.kraft_lf, statik)
    }
    zv_normalkraft_kopplung(nl, festhaltung_N)
    const zustand_anfang = nl.federn.map((fe) => statik?.nichtlinear ? (fe.gesetz.zustand?.() ?? '') : '')
    const stat_feder = nl.federn.map((fe) => statik?.nichtlinear && fe.s0 !== undefined
        ? { s: fe.sigma * fe.s0, F: fe.gesetz.kraft(fe.sigma * fe.s0) } : null)
    let verfahren: Zeitintegrator = new ModalNJ()
    let ausgabe_k = 1
    let xi_ausgabe = xi
    if (zeitintegration) {
        const p = zv_direkt_parameter(z, nt, dt)
        ausgabe_k = p.ausgabe_k
        verfahren = new DirekteIntegration(p)
        if (explizit) {
            sys.M = explizit.M
            if (agx) sys.Mrx = explizit.Mrx
            if (agz) sys.Mrz = explizit.Mrz
            sys.C = explizit.C
        } else {
            sys.C = zv_daempfungsmatrix(z, mass, stiff, Mphi, omega, xi, nl)
        }
        if (sys.C && z.daempfung === 'rayleigh' && nl.federn.length > 0) {
            xi_ausgabe = daempfungsgrade(sys.C, phi.slice(0, nm), modal.m.slice(0, nm), omega)
        }
    }
    let stoss_starr = false
    if (zeitintegration && z.stoss.aktiv) {
        sys.stoss = zv_stoss_system(z.stoss)
        stoss_starr = !sys.stoss.ieq.some((ieq, j) => ieq >= 0 && Math.abs(sys.stoss!.n[j]) > 1.0e-9)
    }
    const loes = verfahren.rechnen(sys, t)
    if (typeof loes === 'string') {
        if (loes === 'instabil' && explizit) write_fehler(msg('Zeitverlauf: nicht gerechnet, die Lösung wächst über alle Grenzen (instabil). Zeitschritt verkleinern.'))
        else if (loes === 'instabil') write_fehler(msg('Zeitverlauf: nicht gerechnet, die Lösung wächst über alle Grenzen (instabil). Zeitschritt verkleinern oder β ≥ γ/2 wählen.'))
        else write_fehler(msg('Zeitverlauf: nicht gerechnet') + ' (' + loes + ')')
        return
    }
    if (explizit) loes.hinweise.push(...explizit.hinweise)
    const direkt = zv_direkt_angaben(verfahren.name, loes, dt, ausgabe_k, omega[0], sys.C !== undefined && z.daempfung !== 'rayleigh' && nm < neq)
    if (direkt && loes.stoss) stoss_hinweise(z.stoss, loes.stoss, stoss_starr, dt * ausgabe_k, direkt)
    if (ausgabe_k > 1) {
        // ab hier nur noch die gespeicherten Zeitpunkte
        t = jeder_kte(t, ausgabe_k)
        nt = t.length
        if (agx) agx = jeder_kte(agx, ausgabe_k)
        if (agz) agz = jeder_kte(agz, ausgabe_k)
        if (ugx) ugx = jeder_kte(ugx, ausgabe_k)
        if (ugz) ugz = jeder_kte(ugz, ausgabe_k)
        if (f) f = jeder_kte(f, ausgabe_k)
    }

    // Freiheitsgrade, an denen Stabmasse hängt
    const mit_stabmasse: boolean[] = new Array(neq).fill(false)
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        const e = el[ielem]
        if (!e.isActive) continue
        for (let j = 0; j < e.neqeG; j++) {
            if (e.lm[j] >= 0 && e.emassG[j][j] !== 0.0) mit_stabmasse[e.lm[j]] = true
        }
    }
    const stabmasse = mit_stabmasse.includes(true)

    // Koordinaten: Ansatzvektoren, dann je Feder die Pseudokraft (Form ohne Verschiebung, wirkt als b in der Feder)
    const nb = loes.formen.length
    const q: Float64Array[] = [...loes.q, ...loes.r]
    const formen: number[][] = [...loes.formen, ...nl.federn.map(() => new Array(neq).fill(0.0))]
    // Stoß auf ein Lager: in den gehaltenen Richtungen geht die Kontaktkraft direkt in die Lagerkraft (eigene Koordinate)
    if (loes.stoss) {
        q.push(loes.stoss.F)
        formen.push(new Array(neq).fill(0.0))
    }
    // Lager, die abheben können: Lagerkraft = Änderung der Federkraft gegenüber dem Ausgangszustand (eigene Koordinate)
    const n_abheben = q.length
    const abheben: [number, number][] = []        // [Knoten, Richtung]
    nl.herkunft.forEach((h, j) => {
        if (h.art !== 'knoten') return
        const nodi = (el[h.element] as CSpring).nod
        if (!lager_hebt_ab(nodi, h.index)) return
        let F_0 = 0.0
        if (stat_feder[j]) F_0 = stat_feder[j]!.F
        abheben.push([nodi, h.index])
        q.push(loes.F[j].map((F) => F - F_0))
        formen.push(new Array(neq).fill(0.0))
    })
    // Kraftanregung: Volleinspanngrößen der Elementlasten und Lasten direkt in den Lagern mal f(t), modal dazu der
    // statische Rest der Last, den die gerechneten Eigenformen nicht enthalten
    let festhaltung: TFesthaltung | null = null
    let rest: number[] | null = null
    let n_fest = -1                               // Nummer dieser Koordinate
    set_R_internal(new Array(neq).fill(0.0))
    if (f && P) {
        festhaltung = zv_festhaltung(z.kraft_lf, statik)
        if (!zeitintegration) rest = zv_statischer_rest(stiff, P, loes.formen)
        if (rest && loes.energie) zv_energie_statischer_rest(loes.energie, f, P, rest)
        if (festhaltung || rest || (stabmasse && !zeitintegration)) {
            n_fest = q.length
            q.push(f)
            formen.push(rest ?? new Array(neq).fill(0.0))
        }
    }
    // Trägheitskräfte der Stäbe: Beschleunigung aus dem Gleichgewicht, M a = P f - K u - B r - M r a_g. Bei der Zeitintegration
    // je Freiheitsgrad eine eigene Koordinate, modal hängt a an den vorhandenen Koordinaten; dazu die Bodenbeschleunigung
    const beschleunigung: (TZVBeschleunigung | null)[] = new Array(q.length).fill(null)
    const n_traegheit = q.length                  // ab hier Koordinaten ohne Verschiebung
    if (stabmasse) {
        const boden: [Float64Array | null, number[], number, number][] = [[agx, dyn_Mr.x, 1.0, 0.0], [agz, dyn_Mr.z, 0.0, 1.0]]
        const null_form: number[] = new Array(neq).fill(0.0)
        if (loes.a) {
            for (let j = 0; j < neq; j++) {
                if (!mit_stabmasse[j]) continue
                const einheit = new Array(neq).fill(0.0)
                einheit[j] = 1.0
                q.push(loes.a[j])
                formen.push(null_form)
                beschleunigung.push({ a: einheit, bx: 0.0, bz: 0.0 })
            }
            for (const [ag, , bx, bz] of boden) {
                if (ag === null) continue
                q.push(ag)
                formen.push(null_form)
                beschleunigung.push({ a: null, bx: bx, bz: bz })
            }
        } else {
            const loesen = massen_loeser(mass)
            for (let n = 0; n < n_traegheit; n++) {
                const kraft: number[] = new Array(neq).fill(0.0)
                if (n >= nb && n < nb + nl.federn.length) {
                    const fe = nl.federn[n - nb]
                    for (let j = 0; j < fe.ieq.length; j++) {
                        if (fe.ieq[j] >= 0) kraft[fe.ieq[j]] -= fe.b[j]
                    }
                } else {
                    for (let i = 0; i < neq; i++) {
                        for (let j = 0; j < neq; j++) kraft[i] -= stiff[i][j] * formen[n][j]
                        if (n === n_fest) kraft[i] += P![i]
                    }
                }
                beschleunigung[n] = { a: loesen(kraft), bx: 0.0, bz: 0.0 }
            }
            for (const [ag, Mr, bx, bz] of boden) {
                if (ag === null) continue
                q.push(ag)
                formen.push(null_form)
                beschleunigung.push({ a: loesen(Mr).map((x) => -x), bx: bx, bz: bz })
            }
        }
    }
    const nk = q.length
    if (anfang) {
        const ieq = node[anfang.knoten].L[anfang.richtung]
        let um = 0.0
        if (ieq >= 0) for (let n = 0; n < nk; n++) um += formen[n][ieq] * q[n][0]
        anfang.modal = um
    }

    // Stabendgrößen und Lagerkräfte je Koordinate für den Wert 1 (Elementlasten nur in der Koordinate n_fest, Federn linear mit c)
    if (explizit) {                               // konzentrierte Massen wie in der Rechnung
        for (let ielem = 0; ielem < nelem_Balken; ielem++) if (el[ielem].isActive) el[ielem].berechneElementmassenmatrix(true)
    }
    set_R_internal(new Array(neq).fill(0.0))
    const nst = nelem_Balken
    const FLm: number[][][] = []                  // [n][Element][6]
    const RLm: number[][][] = []                  // [n][Knoten][3]
    const Vxm: number[] = [], Vzm: number[] = []
    const gelagert = zv_gelagert
    const FL_null = [0, 0, 0, 0, 0, 0]            // gemeinsame Zeile für Stäbe ohne Anteil, wird nicht verändert
    for (let n = 0; n < nk; n++) {
        let FL: number[][]
        if (n < nb || n === n_fest) {
            FL = form_stabendgroessen(formen[n])
        } else {
            for (let i = 0; i < nnodesTotal; i++) lagerkraft[i].fill(0.0)
            FL = new Array(nst).fill(FL_null)
            // Pseudokraft 1 in der Feder: innere Kraft b im Element bzw. Federkraft 1 am Knoten
            const h = n - nb < nl.herkunft.length ? nl.herkunft[n - nb] : null
            if (n >= n_traegheit) {
                // nur Trägheitskräfte, siehe unten
            } else if (n >= n_abheben && n < n_abheben + abheben.length) {
                const [nodi, richtung] = abheben[n - n_abheben]
                lagerkraft[nodi][richtung] = 1.0
            } else if (h === null) {
                const nod = zv_index.stoss
                for (let j = 0; j < 2; j++) {
                    if (sys.stoss!.ieq[j] < 0) lagerkraft[nod][j] = sys.stoss!.n[j]
                }
            } else if (h.art === 'gelenk') {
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
        const b_n = beschleunigung[n]
        if (b_n !== null) traegheit_addieren(FL, b_n)
        if (n < n_abheben || n >= n_abheben + abheben.length) {
            for (const [nodi, richtung] of abheben) lagerkraft[nodi][richtung] = 0.0
        }
        const { RL, vx, vz } = lager_aus_lagerkraft()
        FLm.push(FL); RLm.push(RL); Vxm.push(vx); Vzm.push(vz)
        if (n === n_fest && festhaltung) {
            for (let e = 0; e < nst; e++) for (let c = 0; c < 6; c++) FL[e][c] += festhaltung.FL[e][c]
            for (let k = 0; k < nnodes; k++) for (let j = 0; j < 3; j++) RL[k][j] += festhaltung.RL[k][j]
            Vxm[n] += festhaltung.vx
            Vzm[n] += festhaltung.vz
        }
    }
    if (explizit) {                               // die Elemente behalten ihre konsistente Massenmatrix
        for (let ielem = 0; ielem < nelem_Balken; ielem++) if (el[ielem].isActive) el[ielem].berechneElementmassenmatrix()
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

    let pdelta: TZVPDelta | null = null           // P-Δ mit N(t): nicht linear in den Koordinaten, wird dazu addiert
    if (sys.pdelta) pdelta = zv_pdelta_auswertung(sys.pdelta, loes)

    // Je Größe nur die Koordinaten mit Beitrag: am vollen System hängt ein Stab nur an seinen eigenen Freiheitsgraden
    const beitrag = (werte: (n: number) => number): number[] => {
        const liste: number[] = []
        for (let n = 0; n < nk; n++) {
            if (werte(n) !== 0.0) liste.push(n)
        }
        return liste
    }
    const nz_u: number[][] = []                   // [Gleichung]
    for (let e = 0; e < neq; e++) nz_u.push(beitrag((n) => formen[n][e]))
    const nz_stab: number[][][] = []              // [Element][Größe]
    for (let e = 0; e < nst; e++) nz_stab.push([0, 1, 2, 3, 4, 5].map((c) => beitrag((n) => FLm[n][e][c])))
    const nz_lager: number[][][] = []             // [Knoten][Richtung]
    for (let k = 0; k < nnodes; k++) nz_lager.push([0, 1, 2].map((j) => beitrag((n) => RLm[n][k][j])))

    // Überlagerung und Extremwerte
    const knoten: TExtrem[][] = Array.from({ length: nnodes }, () => [extrem_neu(), extrem_neu(), extrem_neu()])
    const lager: (TExtrem | null)[][] = Array.from({ length: nnodes }, (_, k) => [0, 1, 2].map((j) => gelagert(k, j) ? extrem_neu() : null))
    const stab: TExtrem[][] = Array.from({ length: nst }, () => [0, 1, 2, 3, 4, 5].map(() => extrem_neu()))
    const Vx = new Float64Array(nt), Vz = new Float64Array(nt)
    const u = new Float64Array(neq)
    const qi = new Float64Array(nk)
    for (let i = 0; i < nt; i++) {
        const ti = t[i]
        let vx = vx_stat, vz = vz_stat
        for (let n = 0; n < nk; n++) qi[n] = q[n][i]
        u.fill(0.0)
        for (let e = 0; e < neq; e++) {
            for (const n of nz_u[e]) u[e] += formen[n][e] * qi[n]
        }
        for (let k = 0; k < nnodes; k++) {
            for (let j = 0; j < 3; j++) {
                const ieq = node[k].L[j]
                extrem_dazu(knoten[k][j], (ieq >= 0 ? u[ieq] : 0.0) + st_k(k, j), ti)
                const lg = lager[k][j]
                if (lg) {
                    let s = st_l(k, j)
                    for (const n of nz_lager[k][j]) s += RLm[n][k][j] * qi[n]
                    const s_pdelta = pdelta_lager(pdelta, k, j, i)
                    s += s_pdelta
                    if (j === 0) {
                        vx += node[k].co * s_pdelta
                        vz -= node[k].si * s_pdelta
                    } else if (j === 1) {
                        vx += node[k].si * s_pdelta
                        vz += node[k].co * s_pdelta
                    }
                    extrem_dazu(lg, s, ti)
                }
            }
        }
        for (let e = 0; e < nst; e++) {
            if (!el[e].isActive) continue
            for (let c = 0; c < 6; c++) {
                let s = st_s(e, c) + pdelta_stab(pdelta, e, c, i)
                for (const n of nz_stab[e][c]) s += FLm[n][e][c] * qi[n]
                extrem_dazu(stab[e][c], s, ti)
            }
        }
        for (let n = 0; n < nk; n++) { vx += Vxm[n] * qi[n]; vz += Vzm[n] * qi[n] }
        Vx[i] = vx; Vz[i] = vz
    }

    if (direkt && (statik_N || abheben.length > 0)) pdelta_hinweise(direkt, knoten, statik !== null, abheben.length > 0)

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

    // Hüllkurven der Schnittgrößen entlang der Balken: an den Stellen der statischen Zustandslinie, bei weniger als vier
    // Intervallen dazu Zwischenstellen (zv_zwischenstellen, nicht in den Tabellen) (mit
    // Ausgangszustand inkl. der Extremstellen aus Elementlasten) max/min über t von statisch + dynamisch, bei
    // Elementlasten der Kraftanregung dazu ihr Verlauf im Element mal f(t) (festhaltung); der übrige
    // dynamische Anteil verläuft ohne die Trägheitskräfte der Stabmasse (traegheit) zwischen den Stabenden linear, die Hülle nicht, weil
    // die Endwerte nicht gleichzeitig extrem sind
    const huelle: TZVHuelle[] = []
    const traegheit: (TZVTraegheit | null)[] = new Array(nst).fill(null)
    {
        const masse = new Float64Array(nt)        // Anteil der Trägheitskräfte an einer Stelle
        const fa = [new Float64Array(nt), new Float64Array(nt), new Float64Array(nt)]       // N, V, M am Anfang
        const fe = [new Float64Array(nt), new Float64Array(nt), new Float64Array(nt)]       // am Ende
        for (let e = 0; e < nst; e++) {
            if (!el[e].isActive) { huelle.push({ x: [], zusatz: [], stat: [], werte: [] }); continue }
            const sl = el[e].sl
            let xs: number[], stat: number[][], zusatz: boolean[]
            const fest_e = festhaltung ? festhaltung.fest[e] : null
            if (statik) {
                const zeilen = sg_zeilen(el[e], statik.lf_index, true, false)
                const stellen = zv_zwischenstellen(zeilen.map((zl) => zl.x))
                xs = stellen.map((s) => s.x)
                zusatz = stellen.map((s) => s.anteil > 0.0)
                stat = stellen.map((s) => zv_statik_stelle(el[e], statik.lf_index, zeilen, s))
            } else if (fest_e) {
                xs = fest_e.x
                zusatz = fest_e.zusatz
                stat = xs.map(() => [0.0, 0.0, 0.0])
            } else {
                const n = Math.max(1, el[e].nTeilungen - 1)
                const stellen = zv_zwischenstellen(Array.from({ length: n + 1 }, (_, k) => sl * k / n))
                xs = stellen.map((s) => s.x)
                zusatz = stellen.map((s) => s.anteil > 0.0)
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
            if (pdelta) {
                for (let c = 0; c < 3; c++) {
                    for (let i = 0; i < nt; i++) {
                        fa[c][i] += pdelta_stab(pdelta, e, c, i)
                        fe[c][i] += pdelta_stab(pdelta, e, c + 3, i)
                    }
                }
            }
            const tr_e: TZVTraegheit = { nr: [], dSG: [] }
            for (let n = 0; n < nk; n++) {
                const b_n = beschleunigung[n]
                if (b_n === null) continue
                const a_e = stab_beschleunigung(e, b_n)
                if (a_e === null) continue
                const dSG = el[e].traegheit_verlauf(a_e)(xs)
                if (dSG.every((zeile: number[]) => zeile.every((x) => x === 0.0))) continue
                tr_e.nr.push(n)
                tr_e.dSG.push(dSG)
            }
            if (tr_e.nr.length > 0) traegheit[e] = tr_e
            const werte: TExtrem[][] = []
            for (let p = 0; p < xs.length; p++) {
                const xi_ = sl > 0.0 ? Math.min(Math.max(xs[p] / sl, 0.0), 1.0) : 0.0
                const w: TExtrem[] = []
                for (let c = 0; c < 3; c++) {
                    const ex = extrem_neu(), s0 = stat[p][c], A = fa[c], E = fe[c]
                    masse.fill(0.0)
                    for (let j = 0; j < tr_e.nr.length; j++) {
                        const d = tr_e.dSG[j][p][c]
                        const qn = q[tr_e.nr[j]]
                        if (d !== 0.0) for (let i = 0; i < nt; i++) masse[i] += d * qn[i]
                    }
                    if (fest_e && f) {
                        const d = fest_e.dSG[p][c]
                        for (let i = 0; i < nt; i++) extrem_dazu(ex, s0 + (1.0 - xi_) * A[i] + xi_ * E[i] + d * f[i] + masse[i], t[i])
                    } else {
                        for (let i = 0; i < nt; i++) extrem_dazu(ex, s0 + (1.0 - xi_) * A[i] + xi_ * E[i] + masse[i], t[i])
                    }
                    w.push(ex)
                }
                werte.push(w)
            }
            huelle.push({ x: xs, zusatz: zusatz, stat: stat, werte: werte })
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
        t: t, agx: agx, agz: agz, ugx: ugx, ugz: ugz, f: f, kraft: zv_dargestellte_kraft(z, f, loes.stoss ? loes.stoss.F : null), u_k: u_k, ug_k: ug_k, Vx: Vx, Vz: Vz,
        kontroll_knoten: kk, kontroll_richtung: kr,
        xi: zeitintegration ? xi_ausgabe : nl.federn.length > 0 ? loes.xi.filter((_, n) => Number.isFinite(loes.omega[n])) : xi,
        knoten: knoten, lager: lager, stab: stab,
        anfang: anfang, tabelle_k: Math.max(1, Math.round(z.tabelle_k)), tabellen_voll: z.tabellen_voll === true,
        q: q, formen: formen, stab_modal: FLm, lager_modal: RLm, statik: statik, huelle: huelle,
        fest: festhaltung ? festhaltung.fest : new Array(nst).fill(null),
        traegheit: traegheit,
        federn: nl.federn.map((fe, j) => {
            let s_ext = extrem_neu(), F_ext = extrem_neu()
            for (let i = 0; i < nt; i++) { extrem_dazu(s_ext, loes.s[j][i], t[i]); extrem_dazu(F_ext, loes.F[j][i], t[i]) }
            const Nj = loes.N[j]
            let N_ext: TExtrem | null = null
            if (Nj) { N_ext = extrem_neu(); for (let i = 0; i < nt; i++) extrem_dazu(N_ext, Nj[i], t[i]) }
            // dissipierte Arbeit: ∫F ds (Trapez über alle Rechenschritte) minus die elastisch gespeicherte Energie
            // F²/(2c) am Ende gegenüber dem Anfang (Entlastung mit der Anfangssteigung c)
            let E_hyst = 0.0
            if (loes.E_hyst) E_hyst = loes.E_hyst[j]
            if (loes.federwerte) {              // Zeitintegration: aus allen Rechenschritten, nicht nur den gespeicherten
                const w = loes.federwerte[j]
                s_ext = w.s
                F_ext = w.F
                N_ext = w.N
                E_hyst = w.E_hyst
            }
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
        } : null,
        energie: loes.energie ?? null,
        direkt: direkt,
        pdelta: pdelta,
        stoss: loes.stoss ? {
            u_n: stoss_knotenweg(sys.stoss!, loes),
            eingabe: stoss_aus_datei(JSON.parse(JSON.stringify(z.stoss))), knoten: zv_index.stoss, n: stoss_richtung(z.stoss),
            starr: stoss_starr, werte: loes.stoss
        } : null
    })
}

//---------------------------------------------------------------------------------------------------------------
function stoss_richtung(st: TStosskoerper): [number, number] {
    //-----------------------------------------------------------------------------------------------------------
    // Einheitsvektor der Stoßrichtung in globalen Koordinaten; Rundungsreste (cos 90°) auf null
    const w = st.richtung * Math.PI / 180.0
    let nx = Math.cos(w)
    let nz = Math.sin(w)
    if (Math.abs(nx) < 1.0e-12) nx = 0.0
    if (Math.abs(nz) < 1.0e-12) nz = 0.0
    return [nx, nz]
}

//---------------------------------------------------------------------------------------------------------------
function zv_stoss_system(st: TStosskoerper): TDynStoss {
    //-----------------------------------------------------------------------------------------------------------
    // Stoßkörper für die Zeitintegration: Richtung in den Knotenrichtungen (gedrehte Lager)
    const k = node[zv_index.stoss]
    const [nx, nz] = stoss_richtung(st)
    const n = [k.co * nx - k.si * nz, k.si * nx + k.co * nz]
    let g = 0.0
    if (st.gravitation) g = G_ERDE * nz
    return { eingabe: st, ieq: [k.L[0], k.L[1]], n: n, g: g }
}

//---------------------------------------------------------------------------------------------------------------
function stoss_knotenweg(stoss: TDynStoss, loes: TDynLoesung): Float64Array {
    //-----------------------------------------------------------------------------------------------------------
    // Verschiebung des getroffenen Knotens in Stoßrichtung; am vollen System sind die Koordinaten die Verschiebungen
    const u_n = new Float64Array(loes.q[0].length)
    for (let j = 0; j < 2; j++) {
        const ieq = stoss.ieq[j]
        if (ieq < 0) continue
        for (let i = 0; i < u_n.length; i++) u_n[i] += stoss.n[j] * loes.q[ieq][i]
    }
    return u_n
}

//---------------------------------------------------------------------------------------------------------------
function stoss_hinweise(st: TStosskoerper, w: TStossLoesung, starr: boolean, dt_aus: number, direkt: TZVDirekt) {
    //-----------------------------------------------------------------------------------------------------------
    const hinweise: string[] = []
    if (w.kontakte.length === 0) {
        hinweise.push(msg('Hinweis: der Stoßkörper hat das Tragwerk in der Rechendauer nicht berührt.'))
    } else if (!starr) {
        // maßgebend ist der Kontakt mit der größten Kraft; bei leichten Knoten gibt es dazu viele sehr kurze
        let staerkster = w.kontakte[0]
        for (const k of w.kontakte) {
            if (k.F_max > staerkster.F_max) staerkster = k
        }
        if (dt_aus > staerkster.dauer / 10.0) {
            hinweise.push(msg(str`Hinweis: der stärkste Kontakt dauert ${myFormat(staerkster.dauer * 1000.0, 2, 3)} ms. Schnittgrößen und Lagerkräfte kommen nur aus den gespeicherten Zeitpunkten, für ihre Größtwerte Δt höchstens ${myFormat(staerkster.dauer / 10.0, 3, 6)} s wählen.`))
        }
    }
    if (st.vorlage === 'pkw' || st.vorlage === 'lkw') {
        hinweise.push(msg('Die Werte der Vorlagen Pkw und Lkw sind Lehrbeispiele, keine Bemessungswerte nach DIN EN 1991-1-7.'))
    }
    for (const text of hinweise) {
        write_hinweis(msg('Zeitverlauf') + ': ' + text)
        direkt.hinweise.push(text)
    }
}

//---------------------------------------------------------------------------------------------------------------
function pdelta_hinweise(direkt: TZVDirekt, knoten: TExtrem[][], mit_ausgangszustand: boolean, mit_abheben: boolean) {
    //-----------------------------------------------------------------------------------------------------------
    // Zeitintegration mit P-Δ bzw. mit Lagern, die abheben können: Hinweise für Ausdruck und Protokoll
    const hinweise: string[] = []
    let text_warnung = ''                       // zu große Verschiebungen, steht rot im Protokoll
    if (dyn_N_art !== 'keiner') {
        if (dyn_N_veraenderlich) hinweise.push(msg('P-Δ mit veränderlicher Normalkraft N(t) (nur Druck), in jedem Zeitschritt iteriert.'))
        else hinweise.push(msg('P-Δ mit konstanter Normalkraft des gewählten Zustands (nur Druck).'))
    }
    if (mit_abheben && !mit_ausgangszustand) {
        hinweise.push(msg('Hinweis: ohne Ausgangszustand trägt ein Lager mit Ausfall keine ständige Last und hebt schon beim kleinsten Zug ab. Wähle dafür eine Kombination mit den ständigen Lasten als Ausgangszustand.'))
    }
    if (mit_abheben) {
        hinweise.push(msg('Setzt ein Lager wieder auf, dessen Knoten Masse hat, rechnet d2beam einen plastischen Stoß ohne Rückprall. Die verlorene Energie zählt zu Ehyst, die sehr kurze Kraftspitze des Stoßes ist in den Lagerkräften nicht enthalten.'))
    }
    let groesste = 0.0
    let nr = 0
    for (let k = 0; k < knoten.length; k++) {
        for (let j = 0; j < 2; j++) {
            const weg = Math.max(Math.abs(knoten[k][j].max), Math.abs(knoten[k][j].min))
            if (weg > groesste) {
                groesste = weg
                nr = k + 1
            }
        }
    }
    if (groesste > VERSCHIEBUNG_GRENZE * slmax && slmax > 0.0) {
        zv_verschiebung_gemeldet = true
        text_warnung = msg(str`Warnung: Knoten ${nr} verschiebt sich um ${myFormat(groesste, 2, 2)} m, das ganze System ist nur ${myFormat(slmax, 2, 2)} m groß. Die Rechnung gilt nur für kleine Verformungen, vermutlich kippt das Tragwerk um.`)
        hinweise.push(text_warnung)
    }
    for (const text of hinweise) {
        if (text === text_warnung) {
            write_fehler(msg('Zeitverlauf') + ': ' + text)
        } else {
            write_hinweis(msg('Zeitverlauf') + ': ' + text)
        }
        direkt.hinweise.push(text)
    }
}

//---------------------------------------------------------------------------------------------------------------
function jeder_kte(w: Float64Array, k: number): Float64Array {
    //-----------------------------------------------------------------------------------------------------------
    const n = Math.floor((w.length - 1) / k) + 1
    const erg = new Float64Array(n)
    for (let i = 0; i < n; i++) erg[i] = w[i * k]
    return erg
}

//---------------------------------------------------------------------------------------------------------------
function zv_daempfungsmatrix(z: TZeitverlauf, mass: number[][], stiff: number[][], Mphi: number[][], omega: number[],
    xi: number[], nl: TZVNL): number[][] | undefined {
    //-----------------------------------------------------------------------------------------------------------
    // Dämpfungsmatrix der Zeitintegration, undefined ohne Dämpfung
    if (z.daempfung === 'rayleigh') {
        const r = rayleigh_koeffizienten(z)
        if (r.alpha === 0.0 && r.beta === 0.0) return undefined
        return daempfungsmatrix_rayleigh(mass, steifigkeit_ohne_federn(stiff, nl.federn), r.alpha, r.beta)
    }
    if (!xi.some((x) => x > 0.0)) return undefined
    return daempfungsmatrix_modal(Mphi, dyn_modal!.m.slice(0, omega.length), omega, xi)
}

// Zentrale Differenzen: System mit konzentrierten Massen und Zeitschritt
interface TZVExplizit { M: number[][], Mrx: number[], Mrz: number[], C: number[][] | undefined, dt: number, hinweise: string[] }

//---------------------------------------------------------------------------------------------------------------
function massenmatrix_konzentriert(): { M: number[][], Mrx: number[], Mrz: number[] } {
    //-----------------------------------------------------------------------------------------------------------
    // Massenmatrix aus konzentrierten Elementmassen und den Knotenmassen, dazu die Lastvektoren der Bodenbewegung
    const M: number[][] = []
    for (let i = 0; i < neq; i++) M.push(new Array(neq).fill(0.0))
    for (let ielem = 0; ielem < nelemTotal; ielem++) {
        if (!el[ielem].isActive) continue
        el[ielem].berechneElementmassenmatrix(true)
        el[ielem].addiereElementmassmatrix(M)
    }
    knotenmassen_addieren(M)
    const Mr = einfluss_Mr()
    for (let ielem = 0; ielem < nelemTotal; ielem++) {      // die Elemente behalten ihre konsistente Massenmatrix
        if (el[ielem].isActive) el[ielem].berechneElementmassenmatrix()
    }
    return { M: M, Mrx: Mr.x, Mrz: Mr.z }
}

//---------------------------------------------------------------------------------------------------------------
function gleichung_text(ieq: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Stelle eines Freiheitsgrads für Meldungen, z. B. „Knoten 2 φ“, sonst zusätzlicher Freiheitsgrad eines Stabes
    if (ieq === neq) return msg('Stoßkörper')
    for (let k = 0; k < nnodes; k++) {
        for (let j = 0; j < 3; j++) {
            if (node[k].L[j] === ieq) return msg(str`Knoten ${k + 1}`) + ' ' + ["x'", "z'", 'φ'][j]
        }
    }
    for (let ielem = 0; ielem < nelem_Balken; ielem++) {
        const lm = el[ielem].lm as number[]
        if (!lm.includes(ieq)) continue
        let art = msg('innerer Freiheitsgrad')
        if (el[ielem] instanceof CTimoshenko_beam && !(el[ielem] instanceof CBernoulliStab)) art = msg('Gelenk')
        return msg('Stab') + ' ' + el_name(ielem) + ' ' + art
    }
    return msg('Gleichung') + ' ' + (ieq + 1)
}

//---------------------------------------------------------------------------------------------------------------
function zeit_abgerundet(zeit: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Zeit in s mit vier geltenden Ziffern, abgerundet: der angezeigte kritische Zeitschritt ist noch zulässig
    if (!Number.isFinite(zeit) || !(zeit > 0.0)) return '∞'
    const stellen = Math.max(0, 3 - Math.floor(Math.log10(zeit)))
    const faktor = Math.pow(10, stellen)
    return myFormat(Math.floor(zeit * faktor) / faktor, 0, stellen) + ' s'
}

//---------------------------------------------------------------------------------------------------------------
function zv_explizit(z: TZeitverlauf, stiff: number[][], Mphi: number[][], phi: number[][], omega: number[], xi: number[],
    nl: TZVNL, pdelta: TPDeltaStab[] = []): TZVExplizit | null {
    //-----------------------------------------------------------------------------------------------------------
    // Vorbereitung der zentralen Differenzen: konzentrierte Massen, kritischer Zeitschritt und Wahl von Δt. null = Meldung
    // geschrieben, nicht rechnen
    const max_schritte = 1000000
    const { M, Mrx, Mrz } = massenmatrix_konzentriert()
    const C = zv_daempfungsmatrix(z, M, stiff, Mphi, omega, xi, nl)
    const sys: TDynSystem = {
        neq: neq, M: M, K: stiff, eigen: { phi: phi, omega: omega, m: dyn_modal!.m.slice(0, omega.length) },
        daempfung: (om: number[]) => daempfung_werte(z, om),
        F: null, f: null, Mrx: null, agx: null, Mrz: null, agz: null, u0: null, u_stat: null, federn: nl.federn, C: C, pdelta: pdelta
    }
    if (z.stoss.aktiv) sys.stoss = zv_stoss_system(z.stoss)
    const kritisch = kritischer_zeitschritt(sys)

    if (kritisch.ohne_masse.length > 0) {
        const max_stellen = 6
        const stellen = kritisch.ohne_masse.slice(0, max_stellen).map(gleichung_text)
        let liste = stellen.join(', ')
        if (kritisch.ohne_masse.length > max_stellen) liste += ', …'
        write_fehler(msg(str`Zeitverlauf: nicht gerechnet, zentrale Differenzen brauchen an jedem Freiheitsgrad eine Masse. Ohne Masse: ${liste}. Gib dort eine Masse ein oder im Tab Dynamik einen Mindestwert auf der Diagonalen der Massenmatrix.`))
        return null
    }

    const dt_cr = kritisch.dt_cr
    const stelle = gleichung_text(kritisch.gleichung)
    const dt_cr_text = zeit_abgerundet(dt_cr)
    let dt = z.dt
    if (z.dt_auto) {
        // 0,9 Δt_cr, für die Genauigkeit höchstens T₁/20; der Ausgabeschritt bzw. die Dauer wird in gleiche Teile geteilt
        let dt_max = 0.9 * dt_cr
        if (omega[0] > 0.0) dt_max = Math.min(dt_max, 2.0 * Math.PI / omega[0] / 20.0)
        let ganzes = z.dauer
        if (z.dt_ausgabe > 0.0 && z.dt_ausgabe < z.dauer) ganzes = z.dt_ausgabe
        let teile = Math.max(1, Math.ceil(ganzes / dt_max - 1.0e-9))
        // gespeichert wird höchstens jeder k-te Schritt: Vielfaches von k, damit das Ende der Dauer dabei ist
        const k = Math.ceil(teile / max_punkte)
        teile = Math.ceil(teile / k) * k
        dt = ganzes / teile
    } else if (dt > dt_cr) {
        write_fehler(msg(str`Zeitverlauf: nicht gerechnet, der Zeitschritt ${myFormat(dt, 0, 9)} s ist größer als der kritische Zeitschritt Δt_cr = ${dt_cr_text} (maßgebend: ${stelle}). Wähle Δt kleiner oder „Δt automatisch“.`))
        return null
    }
    const schritte = Math.round(z.dauer / dt)
    if (schritte > max_schritte) {
        write_fehler(msg(str`Zeitverlauf: nicht gerechnet, der kritische Zeitschritt Δt_cr = ${dt_cr_text} (maßgebend: ${stelle}) ist zu klein für die Dauer: ${schritte} Zeitschritte, möglich sind 1 000 000. Ursache sind sehr steife oder sehr leichte Teile, z. B. kurze Elemente, steife Federn oder kleine Drehmassen. Newmark und HHT-α haben diese Grenze nicht.`))
        return null
    }

    const hinweise = ['text=' + msg(str`Kritischer Zeitschritt Δt_cr = ${dt_cr_text} (maßgebend: ${stelle}), gerechnet mit ${myFormat(dt / dt_cr, 2, 2)} Δt_cr.`)]
    if (z.daempfung === 'rayleigh' && dt_cr < 0.5 * kritisch.dt_cr_ungedaempft) {
        hinweise.push('text=' + msg(str`Hinweis: der Anteil βK der Rayleigh-Dämpfung verkleinert den kritischen Zeitschritt, ohne Dämpfung wären es ${zeit_abgerundet(kritisch.dt_cr_ungedaempft)}. Nimm bei zentralen Differenzen möglichst nur αM.`))
    }
    return { M: M, Mrx: Mrx, Mrz: Mrz, C: C, dt: dt, hinweise: hinweise }
}

const max_punkte = 20000                 // gespeicherte Zeitpunkte der Zeitintegration

//---------------------------------------------------------------------------------------------------------------
function zv_direkt_parameter(z: TZeitverlauf, nt: number, dt: number): TDirektParameter {
    //-----------------------------------------------------------------------------------------------------------
    // Parameter der Zeitintegration aus der Eingabe; HHT-α legt β und γ fest
    let ausgabe_k = 1
    if (z.dt_ausgabe > 0.0) ausgabe_k = Math.max(1, Math.round(z.dt_ausgabe / dt))
    if ((nt - 1) / ausgabe_k > max_punkte) ausgabe_k = Math.ceil((nt - 1) / max_punkte)
    if (ausgabe_k > nt - 1) ausgabe_k = nt - 1

    if (z.verfahren === 'newmark') {
        const text = 'Newmark, β = ' + myFormat(z.newmark_beta, 0, 4) + ', γ = ' + myFormat(z.newmark_gamma, 0, 4)
        return { name: text, alpha: 0.0, beta: z.newmark_beta, gamma: z.newmark_gamma, explizit: false, ausgabe_k: ausgabe_k }
    }
    if (z.verfahren === 'zentral') {
        return { name: msg('zentrale Differenzen (explizit), konzentrierte Massen'), alpha: 0.0, beta: 0.0, gamma: 0.5, explizit: true, ausgabe_k: ausgabe_k }
    }
    const alpha = z.hht_alpha
    const beta = (1.0 - alpha) * (1.0 - alpha) / 4.0
    const gamma = (1.0 - 2.0 * alpha) / 2.0
    return { name: 'HHT-α, α = ' + myFormat(alpha, 0, 4), alpha: alpha, beta: beta, gamma: gamma, explizit: false, ausgabe_k: ausgabe_k }
}

//---------------------------------------------------------------------------------------------------------------
function zv_direkt_angaben(name: string, loes: TDynLoesung, dt: number, ausgabe_k: number, omega_1: number,
    hoehere_ungedaempft: boolean): TZVDirekt | null {
    //-----------------------------------------------------------------------------------------------------------
    // Angaben zur Zeitintegration für die Ausgabe: Verfahren, Energiebilanz und Hinweise
    if (!zeitintegration || !loes.energie) return null
    const hinweise: string[] = []
    const T1 = 2.0 * Math.PI / omega_1
    if (T1 > 0.0 && dt > T1 / 20.0 * (1.0 + 1e-6)) {      // T1 = 0: System ohne Masse
        hinweise.push(msg(str`Hinweis: der Zeitschritt ist größer als T₁/20 = ${myFormat(T1 / 20.0, 3, 5)} s, die Periode wird ungenau.`))
    }
    for (const text of loes.hinweise) {
        if (text.startsWith('text=')) hinweise.push(text.substring(5))
        if (!text.startsWith('dt_cr=')) continue
        const dt_cr = Number(text.substring(6))
        if (dt > dt_cr) hinweise.push(msg(str`Hinweis: mit β < γ/2 ist Newmark nur bis Δt = ${myFormat(dt_cr, 3, 6)} s stabil, der Zeitschritt ist größer. Die Lösung kann anwachsen.`))
        else hinweise.push(msg(str`Mit β < γ/2 ist Newmark nur bis Δt = ${myFormat(dt_cr, 3, 6)} s stabil, der Zeitschritt hält das ein.`))
    }
    if (hoehere_ungedaempft) hinweise.push(msg('Die Dämpfung wirkt nur in den gerechneten Eigenformen, höhere Eigenformen sind ungedämpft.'))
    const rest = (loes.energie.rest ?? 0.0) * 100.0
    if (rest > 5.0) hinweise.push(msg('Warnung: in der Energiebilanz fehlen mehr als 5 %. Zeitschritt verkleinern.'))
    else if (rest > 1.0) hinweise.push(msg('Hinweis: in der Energiebilanz fehlt mehr als 1 %. Bei HHT-α ist darin die numerische Dämpfung enthalten, ein kleinerer Zeitschritt verringert sie.'))
    for (const text of hinweise) write_hinweis(msg('Zeitverlauf') + ': ' + text)
    return { verfahren: name, dt: dt, ausgabe_k: ausgabe_k, hinweise: hinweise }
}

//---------------------------------------------------------------------------------------------------------------
function eigenwertberechnung(iKomb: number, stiff: number[][], stiff_sig: number[][], u: number[], flag: number) {
    //---------------------------------------------------------------------------------------------------------------
    {

        let i: number, j: number, ielem: number

        for (i = 0; i < neq; i++) stiff[i].fill(0.0);
        for (i = 0; i < neq; i++) stiff_sig[i].fill(0.0);

        // Rubin-Stäbe: K hängt von α ab, ihr Anteil kommt in rubin_knicken.ts dazu
        const rubin_nr: number[] = []
        for (ielem = 0; ielem < nelemTotal; ielem++) {
            if (el[ielem].isActive && el[ielem] instanceof CRubinStab) rubin_nr.push(ielem)
        }

        for (ielem = 0; ielem < nelemTotal; ielem++) {
            if (el[ielem].isActive && !(el[ielem] instanceof CRubinStab)) {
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
        ohne_verbund_tangente(stiff)        // Spannglieder ohne Verbund (nur ihre Steifigkeit, die Kraft P steckt in N)

        // Freiheitsgrade mit vorgegebener Knotenverformung (aus Lastfällen dieser Kombination) sind in der
        // statischen Rechnung festgehalten, also auch hier: sonst wären Knickfigur, alpha_cr und die daraus
        // bestimmte Schiefstellung die eines anderen Systems.
        // Ebenso Freiheitsgrade ohne aktives Element (Bauzustände: noch nicht eingebaute Knoten), sonst ist K singulär
        const fest = new Set<number>()
        {
            const belegt: boolean[] = new Array(neq).fill(false)
            for (ielem = 0; ielem < nelemTotal; ielem++) {
                if (!el[ielem].isActive) continue
                for (j = 0; j < el[ielem].neqeG; j++) {
                    const ieq = el[ielem].lm[j]
                    if (ieq >= 0) belegt[ieq] = true
                }
            }
            for (i = 0; i < neq; i++) if (!belegt[i]) fest.add(i)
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
        let zeit_beginn = performance.now()
        if (rubin_nr.length > 0) {
            rubin_eigenformen(rubin_nr, stiff, stiff_sig, fest, iKomb, flag, omega_ptr, eigenform_ptr)
        } else if (eig_solver === 0) {
            console.log("c_gsl_eigenwert")
            status = c_gsl_eigenwert(kstiff_sig_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, neigv)
        } else if (eig_solver === 1) {
            console.log("c_simvektoriteration", neq, neigv, niter_neigv)
            status = c_simvektoriteration(kstiff_ptr, kstiff_sig_ptr, omega_ptr, eigenform_ptr, neq, neigv, niter_neigv);
        } else if (eig_solver === 2) {
            console.log("c_arpack_iteration", neq, neigv, niter_neigv)
            status = arpack_iteration(kstiff_ptr, kstiff_sig_ptr, omega_ptr, eigenform_ptr, neq, neigv, niter_neigv);
        }
        loeser_zeit_ausgeben(rubin_nr.length > 0 ? 3 : eig_solver, performance.now() - zeit_beginn)
        if (rubin_nr.length === 0 && (eig_solver === 1 || eig_solver === 2)) {
            const omega_iter = new Float64Array(Module.HEAPF64.buffer, omega_ptr, neigv)
            const formen_iter = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * neigv)
            if (matrix_ist_null(stiff, stiff_sig, neq)) {
                omega_iter.fill(Infinity)                // keine Druckkraft, kein Knicken (die Iterationen liefern 0)
                formen_iter.fill(0.0)
                status = 0
            } else if (status !== 0 || !eigenwerte_richtig(stiff, stiff_sig, omega_iter, formen_iter, neigv, neq)) {
                write_hinweis(msg('Kombination') + ' ' + iKomb + ': ' + eigen_hinweis_text(eig_solver))
                Module.HEAPF64.set(kstiff_array, kstiff_ptr / bytes_8);      // der Löser hat die Matrizen überschrieben
                Module.HEAPF64.set(kstiff_sig_array, kstiff_sig_ptr / bytes_8);
                zeit_beginn = performance.now()
                status = c_gsl_eigenwert(kstiff_sig_ptr, kstiff_ptr, omega_ptr, eigenform_ptr, neq, neigv)
                loeser_zeit_ausgeben(0, performance.now() - zeit_beginn)
            }
        }

        write(msg("Status der Eigenwertberechnung =") + " " + status)
        if (status !== 0) keineKonvergenzErreicht_eigv = true

        let omega_array = new Float64Array(Module.HEAPF64.buffer, omega_ptr, neigv);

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
                        if (Math.abs(disp[j]) > maxValue_eigv[iKomb - 1][ieigv - 1]) maxValue_eigv[iKomb - 1][ieigv - 1] = Math.abs(disp[j])
                    }
                }

                for (i = 0; i < neq; i++) {
                    eigenform_container_u[iKomb - 1].set(i, ieigv, eigenform_array[i + offset])
                }
                // Schichtenstab: größte Verschiebung im Element mit den inneren Freiheitsgraden (Maßstab der Grafik)
                for (let ielem = 0; ielem < nelemTotal; ielem++) {
                    const e = el[ielem]
                    if (!e.isActive || !(e.anzahl_innere_fg?.() > 0 || e instanceof CRubinStab)) continue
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
function rubin_eigenformen(rubin_nr: number[], K: number[][], S: number[][], fest: Set<number>, iKomb: number, flag: number, omega_ptr: number, eigenform_ptr: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Knicklasten von Systemen mit Rubin-Stäben, Ergebnis wie bei den Eigenwertlösern: Wurzel aus α und Knickfiguren im Speicher.
    // K, S ohne die Rubin-Stäbe. flag 0: erster Iterationsschritt (Schiefstellung), 1: Ausgabe
    const staebe = rubin_nr.map((ie) => el[ie] as CRubinStab)
    let N_max = 0.0
    let N_druck = 0.0
    for (const st of staebe) {
        N_max = Math.max(N_max, Math.abs(st.normalkraft), st.groesste_druckkraft())
        N_druck = Math.max(N_druck, st.groesste_druckkraft())
    }
    const druck = N_druck > 1.0e-9 * N_max || !matrix_ist_null(K, S, neq)
    const formen = rubin_knicklasten(staebe, K, S, fest, neq, neigv, druck)

    const omega = new Float64Array(Module.HEAPF64.buffer, omega_ptr, neigv)
    const figuren = new Float64Array(Module.HEAPF64.buffer, eigenform_ptr, neq * neigv)
    for (const st of staebe) {
        st.form0 = null
        if (flag === 1) st.knickfiguren[iKomb - 1] = []
    }
    for (let m = 0; m < neigv; m++) {
        const form = formen[m]
        omega[m] = Math.sqrt(form.alpha)
        for (let i = 0; i < neq; i++) figuren[m * neq + i] = form.u[i]
        if (form.stab.length === 0) continue
        for (let s = 0; s < staebe.length; s++) {
            const figur = staebe[s].knick_figur(form.alpha, form.teile[s], form.stab[s])
            if (flag === 1) staebe[s].knickfiguren[iKomb - 1][m] = figur
            else if (m === 0) staebe[s].form0 = figur
        }
        if (flag === 1 && form.schub) {
            write_hinweis(msg(str`Hinweis: α_cr[${m + 1}] ist die Grenze, an der die Druckkraft in einem Rubin-Stab 99 % der Schubsteifigkeit GA_s erreicht (Schubknicken). Die Knickfigur dazu ist nicht brauchbar.`))
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
// Schiefstellung der Rubin-Stäbe in der Kombination iKomb: faktor · erste Knickfigur
function rubin_schiefstellung(iKomb: number, faktor: number) {
    for (let ie = 0; ie < nelem_Balken; ie++) {
        const e = el[ie]
        if (e instanceof CRubinStab) e.schiefstellung_setzen(iKomb - 1, faktor)
    }
}

//---------------------------------------------------------------------------------------------------------------
// erste Knickfigur: größte Auslenkung innerhalb eines Rubin-Stabes, wenn sie größer als umax (Knoten) ist, sonst null.
// Das Vorzeichen richtet sich wie bei den Knoten nach der Verformung nach Theorie I. Ordnung an dieser Stelle
function rubin_groesste_auslenkung(iKomb: number, umax: number): { umax: number, vorzeichen: number } | null {
    let groesste = { w: 0.0, x: 0.0 }
    let nr = -1
    for (let ie = 0; ie < nelem_Balken; ie++) {
        const e = el[ie]
        if (!e.isActive || !(e instanceof CRubinStab)) continue
        const stelle = e.form0_groesstes_w()
        if (Math.abs(stelle.w) > Math.abs(groesste.w)) {
            groesste = stelle
            nr = ie
        }
    }
    if (nr < 0 || Math.abs(groesste.w) <= umax * (1.0 + 1.0e-9)) return null
    const ctx = el[nr].sg_kontext(nr, iKomb - 1)
    let vorzeichen = Math.sign(el[nr].sg_wert(ctx, groesste.x, 1, 0.0).w)
    if (vorzeichen === 0.0) vorzeichen = 1.0
    return { umax: Math.abs(groesste.w), vorzeichen: vorzeichen * Math.sign(groesste.w) }
}

//---------------------------------------------------------------------------------------------------------------
function rubin_meldungen() {
    //-----------------------------------------------------------------------------------------------------------
    // Rubin-Stäbe nach Th. II. O. am Ende einer Kombination: Druckkraft zu nahe an GA_s oder über der Knicklast des
    // an den Enden festgehaltenen Stabes (merkt der Gleichungslöser nicht)
    if (THIIO_flag !== 1) return
    const versagt: string[] = [], knickt: string[] = []
    for (let ie = 0; ie < nelem_Balken; ie++) {
        const e = el[ie]
        if (!e.isActive || !(e instanceof CRubinStab)) continue
        if (e.schub_versagt()) versagt.push(el_name(ie))
        else if (e.knickt_im_stab()) knickt.push(el_name(ie))
    }
    if (versagt.length > 0) {
        write_fehler('++++ ' + msg(str`Rubin-Stab ${versagt.join(', ')}: Die Druckkraft erreicht fast die Schubsteifigkeit GA_s, der Stab versagt durch Schubknicken. Die Ergebnisse sind nicht brauchbar.`) + ' ++++')
        keineKonvergenzErreicht = true
    }
    if (knickt.length > 0) {
        write_fehler('++++ ' + msg(str`Rubin-Stab ${knickt.join(', ')}: Die Druckkraft ist größer als die Knicklast des Stabes, selbst wenn beide Enden eingespannt wären. Die Ergebnisse sind nicht brauchbar.`) + ' ++++')
        keineKonvergenzErreicht = true
    }
}

//---------------------------------------------------------------------------------------------------------------
function kriechspannung_hinweis() {
    //-----------------------------------------------------------------------------------------------------------
    // Kriechen: Betondruckspannung zu Beginn eines Zeitabschnitts der Kette über 0,45 f_ck(t0), EN 1992-1-1, 3.1.4 (4).
    // Je Kombination der ungünstigste Stab, getrennt für lineares und nichtlineares Kriechen
    for (const nichtlinear of [false, true]) {
        const staebe = new Set<number>()
        let ie_max = -1, faktor = 1.0, k_sigma = 0.0
        for (const ie of kr_el) {
            if (!el[ie].isActive || el[ie].kr_beton.nichtlinear !== nichtlinear) continue
            faktor = Math.max(faktor, el[ie].kr_g_max)
            k_sigma = Math.max(k_sigma, el[ie].kr_ks_max)
            if (!el[ie].kr_ueber) continue
            staebe.add(el_gruppe(ie))
            if (ie_max < 0) ie_max = ie
            else if (el[ie].kr_ueber.sigma * el[ie_max].kr_ueber.grenze > el[ie_max].kr_ueber.sigma * el[ie].kr_ueber.grenze) ie_max = ie
        }
        if (ie_max >= 0) {
            const u = el[ie_max].kr_ueber
            const sigma = myFormat(u.sigma, 2, 2)
            const grenze = myFormat(u.grenze, 2, 2)
            const alter = myFormat(u.alter, 0, 1)
            if (nichtlinear) {
                write_hinweis(msg(str`Hinweis: Stab ${el_name(ie_max)}: Die Betondruckspannung ist im Alter von ${alter} Tagen mit ${sigma} N/mm² größer als 0,45 f_ck(t₀) = ${grenze} N/mm². Das Kriechen ist nichtlinear gerechnet (EN 1992-1-1, Gl. (3.7)).`))
            } else {
                write_hinweis(msg(str`Hinweis: Stab ${el_name(ie_max)}: Die Betondruckspannung ist im Alter von ${alter} Tagen mit ${sigma} N/mm² größer als 0,45 f_ck(t₀) = ${grenze} N/mm² (EN 1992-1-1, 3.1.4 (4)). Der Beton kriecht dann stärker als gerechnet, d2beam rechnet das Kriechen linear.`))
            }
            if (staebe.size > 1) write_hinweis(msg(str`Die Grenze 0,45 f_ck(t₀) ist in ${staebe.size} Stäben überschritten, genannt ist der ungünstigste.`))
        }
        if (nichtlinear && faktor > 1.0) write(msg(str`Nichtlineares Kriechen: größter Faktor φ_nl/φ = ${myFormat(faktor, 3, 3)}`))
        if (nichtlinear && k_sigma > K_SIGMA_MAX) {
            write_hinweis(msg('Hinweis: Die Betondruckspannung ist größer als f_ck(t₀). Der Faktor φ_nl/φ ist auf den Wert für σ_c = f_ck(t₀) begrenzt, das Ergebnis ist nicht brauchbar.'))
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
function entlastung_hinweis() {
    //-----------------------------------------------------------------------------------------------------------
    // Schichtenstäbe nichtlinear: Die Kennlinien kennen nur die Risse als Gedächtnis. Nach dem Fließen des Stahls oder dem
    // Versagen des Betons auf Druck ist eine Entlastung falsch gerechnet (zurück auf derselben Kennlinie)
    const stahl = new Set<string>()
    const beton = new Set<string>()
    for (let ie = 0; ie < nelem_Balken; ie++) {
        const e = el[ie]
        if (!e.isActive || !(e instanceof CSchichtStab) || !e.nl) continue
        if (e.entlastung.stahl) stahl.add(el_name(ie))
        if (e.entlastung.beton) beton.add(el_name(ie))
    }
    if (stahl.size > 0) {
        const namen = [...stahl].join(', ')
        write_hinweis(msg(str`Hinweis: Stab ${namen}: Hier wird Betonstahl entlastet, der vorher geflossen ist. d2beam rechnet die Entlastung auf derselben Kennlinie, die bleibende Dehnung fehlt. Das Ergebnis ist dort nicht brauchbar.`))
    }
    if (beton.size > 0) {
        const namen = [...beton].join(', ')
        write_hinweis(msg(str`Hinweis: Stab ${namen}: Hier wird Beton entlastet, der vorher auf Druck versagt hat. d2beam rechnet danach wieder mit dem unbeschädigten Beton. Das Ergebnis ist dort nicht brauchbar.`))
    }
}

//---------------------------------------------------------------------------------------------------------------
function spaet_gespannt_hinweise(kombi: number[][], nbau: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Bauzustände: Ein Spannglied im Verbund gehört zum Querschnitt, sobald der Stab eingebaut ist. Wird es erst in einer späteren
    // Phase gespannt, liegt es bis dahin als nicht gespannter Stahl im Verbund (nachträglicher Verbund fehlt noch)
    for (const g of spannglieder) {
        if (spannglied_ohne_verbund(g)) continue
        // je Element die erste Phase, in der es eine Vorspannung bekommt
        const gespannt = new Map<number, number>()
        for (const last of eload) {
            if (last.art !== 9 || (last.spannglied !== '' && last.spannglied !== g.name)) continue
            if (!element_hat_spannglied(last.element, g.name)) continue
            for (let k = 0; k < nbau; k++) {
                if ((kombi[k]?.[last.lf - 1] ?? 0.0) === 0.0) continue
                const bisher = gespannt.get(last.element)
                if (bisher === undefined || k < bisher) gespannt.set(last.element, k)
                break
            }
        }
        let spaet = -1, seit = -1                       // Phase des Spannens, erste Phase des Stabes davor
        for (const [ielem, phase] of gespannt) {
            const eingebaut = Math.max(bau_ein_el[ielem] ?? -1, 0)
            if (phase > eingebaut && spaet < 0) {
                spaet = phase
                seit = eingebaut
            }
        }
        if (spaet < 0) continue
        write_hinweis(msg(str`Hinweis: Das Spannglied ${g.name} wird erst in ${komb_titel(spaet)} gespannt, der Stab trägt schon ab ${komb_titel(seit)}. d2beam rechnet es bis dahin als nicht gespannten Stahl im Verbund. Ein Verbund, der erst nach dem Spannen entsteht, ist noch nicht möglich.`))
    }
}

//---------------------------------------------------------------------------------------------------------------
function ohne_verbund_bauphasen_pruefen(): number {
    //-----------------------------------------------------------------------------------------------------------
    // Bauzustände: Die Kraft eines Spannglieds ohne Verbund hängt an der Verlängerung zwischen den Ankern. Beim Spannen müssen alle Stäbe
    // da sein, durch die es läuft, und keiner davon darf ausgebaut werden. Rückgabe = Anzahl der Fehler
    let anzahl = 0
    if (einflusslinien || !hat_bauphasen(nkombinationen)) return anzahl
    for (const g of spannglieder) {
        if (!spannglied_ohne_verbund(g)) continue
        const elemente: number[] = []
        for (let ielem = 0; ielem < nelem; ielem++) {
            const lagen = element[ielem]?.schicht?.lagen ?? []
            if (lagen.some((l) => l.spann === g.name)) elemente.push(ielem)
        }
        if (elemente.length === 0) continue
        let text = ''
        for (const ielem of elemente) {
            const phase = bau_aus_el[ielem] ?? -1
            if (phase >= 0 && text === '') text = msg(str`Spannglied ${g.name} ohne Verbund: Element ${el_name(ielem)} wird in ${komb_titel(phase)} ausgebaut. Die Stäbe, durch die das Spannglied läuft, müssen stehen bleiben.`)
        }
        for (let k = 0; k < nkombinationen && text === ''; k++) {
            const glieder = kette(k, nkombinationen)
            if (!glieder.some((i) => get_komb_r(i).bauphase)) continue
            // erstes Glied der Kette mit einer Vorspannung des Spannglieds
            let gi_spannen = -1
            for (let gi = 0; gi < glieder.length && gi_spannen < 0; gi++) {
                for (const last of eload) {
                    if (last.element !== elemente[0] || last.art !== 9) continue
                    if (last.spannglied !== '' && last.spannglied !== g.name) continue
                    if (last.sigmaV !== 0.0 && kombiTabelle[glieder[gi]][last.lf - 1] !== 0.0) gi_spannen = gi
                }
            }
            if (gi_spannen < 0) continue
            for (const ielem of elemente) {
                const phase = bau_ein_el[ielem] ?? -1
                if (phase < 0 || text !== '') continue
                const gi_einbau = glieder.indexOf(phase)
                if (gi_einbau >= 0 && gi_einbau <= gi_spannen) continue
                text = msg(str`Spannglied ${g.name} ohne Verbund: In ${komb_titel(glieder[gi_spannen])} wird es gespannt, aber Element ${el_name(ielem)} ist dann noch nicht eingebaut. Spanne erst, wenn alle Stäbe stehen, durch die das Spannglied läuft.`)
            }
        }
        if (text !== '') {
            write_fehler(text)
            anzahl++
        }
    }
    return anzahl
}

//---------------------------------------------------------------------------------------------------------------
function bau_vorspannung_faktor_hinweise(fb: number[], glieder: number[], kombi: number[][]) {
    //-----------------------------------------------------------------------------------------------------------
    // Der Faktor auf den Bauablauf (γ_G) vergrößert auch eine Vorspannung, deren Lastfall nicht die Kategorie P hat
    for (let j = 0; j < nlastfaelle; j++) {
        if (fb[j] === 1.0) continue
        let im_bauablauf = false
        for (const k of glieder) {
            if (k < nbau_r && kombi[k][j] !== 0.0) im_bauablauf = true
        }
        if (!im_bauablauf) continue
        const mit_spannglied = eload.some((l) => l.art === 9 && l.lf === j + 1 && element_hat_spannglied(l.element, ''))
        if (!mit_spannglied) continue
        write_hinweis(msg(str`Hinweis: Lastfall ${j + 1} enthält die Vorspannung eines Spannglieds und wird mit dem Faktor ${myFormat(fb[j], 2, 3)} auf den Bauablauf vergrößert. Nimm für die Vorspannung einen eigenen Lastfall mit der Kategorie P, dann bleibt der Faktor 1.`))
    }
}

//---------------------------------------------------------------------------------------------------------------
function cholesky_solve_equation(stiff: number[][], R: number[]) {
    //---------------------------------------------------------------------------------------------------------------
    {
        let error = 0

        if (equation_solver === 0) {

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

    set_maxM_all(0.0); set_maxV_all(0.0); set_maxN_all(0.0); set_maxdisp_all(0.0); set_maxpress_all(0.0)

    for (let i = 0; i < 3; i++) max_S_kombi[i].fill(0.0);
    max_disp_kombi.fill(0.0)
    max_press_kombi.fill(0.0)

    for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {

        for (let ielem = 0; ielem < nelem_Balken + nelem_koppelfedern; ielem++) {
            if (el[ielem].isActive) {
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
                        if (el[ielem] instanceof CTimoshenko_beam) {
                            if (ielem < nelem_Balken) press += el[ielem].bettung_[iLastfall][iteil] * kombiTabelle[iKomb][iLastfall];
                        }
                    }

                    set_maxM_all(Math.max(Math.abs(mom), maxM_all))
                    set_maxV_all(Math.max(Math.abs(quer), maxV_all))
                    set_maxN_all(Math.max(Math.abs(norm), maxN_all))
                    delta = Math.sqrt(ug * ug + wg * wg)
                    set_maxdisp_all(Math.max(Math.abs(delta), maxdisp_all))
                    set_maxpress_all(Math.max(Math.abs(press), maxpress_all))

                    el[ielem].M_komb[iKomb][iteil] = mom
                    el[ielem].V_komb[iKomb][iteil] = quer
                    el[ielem].N_komb[iKomb][iteil] = norm
                    el[ielem].u_komb[iKomb][iteil] = ug
                    el[ielem].w_komb[iKomb][iteil] = wg
                    el[ielem].phi_komb[iKomb][iteil] = phi
                    if (el[ielem] instanceof CTimoshenko_beam) {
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

    }

    // starre Stabenden

    if (System === STABWERK) {

        for (let iKomb = 0; iKomb < nkombinationen; iKomb++) {

            for (let ielem = 0; ielem < nelem_Balken; ielem++) {
                if (el[ielem].isActive && el[ielem] instanceof CTimoshenko_beam) {      // Biegestab, auch Schichtenstab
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
                let row = thead.insertRow();
                for (let i = 0; i <= el[draw_element].neqeG; i++) {
                    if (table.tHead) {
                        const th0 = table.tHead.appendChild(document.createElement('th'));
                        if (i === 0) th0.innerHTML = 'lm';
                        else th0.innerHTML = String(+el[draw_element].lm[i - 1] + 1);
                        th0.style.padding = '5px';
                        th0.style.margin = '0px';
                        th0.style.textAlign = 'center';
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
                let row = thead.insertRow();
                for (let i = 0; i <= el[draw_element].neqeG; i++) {
                    if (table.tHead) {
                        const th0 = table.tHead.appendChild(document.createElement('th'));
                        if (i === 0) th0.innerHTML = 'lm';
                        else th0.innerHTML = String(+el[draw_element].lm[i - 1] + 1);
                        th0.style.padding = '5px';
                        th0.style.margin = '0px';
                        th0.style.textAlign = 'center';
                        row.appendChild(th0);
                    }
                }

                let tbody = table.createTBody();

                for (let iZeile = 1; iZeile <= el[draw_element].neqeG; iZeile++) {
                    let newRow = tbody.insertRow(-1);

                    for (let iSpalte = 0; iSpalte <= el[draw_element].neqeG; iSpalte++) {
                        let newCell, newText;

                        newCell = newRow.insertCell(iSpalte); // Insert a cell in the row at index 0
                        if (iSpalte === 0) newText = document.createTextNode(String(+el[draw_element].lm[iZeile - 1] + 1));
                        else newText = document.createTextNode(myFormat(el[draw_element].estiffG[iZeile - 1][iSpalte - 1], 0, 2));
                        newCell.style.textAlign = 'center';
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
                                cell.style.color = 'blue'
                            }
                        }
                    }
                }

            }

            //                                                              Gesamtsteifigkeit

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
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq + 2; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[K]';
                            else if (i <= neq) th0.innerHTML = String(i);
                            else if (i === neq + 1) th0.innerHTML = '{U}';
                            else th0.innerHTML = '{R}';
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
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
                if (dyn_rubin) {
                    tag = document.createElement("p");
                    tag.innerHTML = msg('Mit Rubin-Stäben rechnet d2beam nicht mit diesen beiden Matrizen: Ihre dynamische Steifigkeit hängt von der Frequenz ab. Zum Vergleich stehen hier die statische Steifigkeit und die konsistenten Massen.')
                    eq_div?.appendChild(tag);
                }

                {
                    const table = document.createElement('table');
                    eq_div.appendChild(table);
                    table.id = 'equation_table';

                    let thead = table.createTHead();
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[K]';
                            else th0.innerHTML = String(i);
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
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
                            else newText = document.createTextNode(myFormat(stm[iZeile - 1][iSpalte - 1], 0, 2));
                            newCell.style.textAlign = 'center';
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
                    let row = thead.insertRow();
                    for (let i = 0; i <= neq; i++) {
                        if (table.tHead) {
                            const th0 = table.tHead.appendChild(document.createElement('th'));
                            if (i === 0) th0.innerHTML = '[M]';
                            else th0.innerHTML = String(i);
                            th0.style.padding = '5px';
                            th0.style.margin = '0px';
                            th0.style.textAlign = 'center';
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
                            else newText = document.createTextNode(myFormat(print_mass[iZeile - 1][iSpalte - 1], 0, 4));
                            newCell.style.textAlign = 'center';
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

// Wegsteuerung (Stufe 4a): Freiheitsgrad ieq soll den Wert ziel annehmen, λ wird mitbestimmt
interface TWegsteuerung {
    ieq: number
    ziel: number
    f_fest: number[]
    f_eigen: number[]
    lam: number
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
    for (const z of ohne_verbund_zustaende()) m.set(z.stelle, z.zustand)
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

// Schichtenstäbe mit nichtlinearem Material: die Kräfte, die bei einer Systemänderung frei werden (ausgebaute Stäbe,
// entfernte Lager, geöffnete Gelenke), gehen mit den Laststufen der Bauphase auf das übrige System. bestimmen: Kräfte nach der
// Systemänderung merken, faktor: noch nicht umgelagerter Anteil (1 - λ), loeschen: am Ende der Phase
interface TBauUmlagerung {
    bestimmen: (iKomb: number) => void
    faktor: (f: number) => void
    loeschen: () => void
}

// Ergebnis einer Gleichgewichtsiteration; aussichtslos: kein brauchbarer Stand (NaN, kein ε0 zu N), eps_force: Residuum
// am Ende eines nicht konvergierten Versuchs
type TIterErgebnis = { konvergiert: boolean, singulaer: boolean, aussichtslos?: boolean, eps_force?: number, abgebrochen?: boolean }

async function laststeigerung_rechnen(iKomb: number, glieder: number[], kombi_eingabe: number[][], setze: (f: number[]) => void,
    iteriere: (iKomb: number, nur_schiefstellung: boolean, melden: boolean, weg?: TWegsteuerung) => Promise<TIterErgebnis>,
    innere_kraefte: (iKomb: number) => void, u: number[], u_gesamt: number[],
    bauphase_anwenden?: (k: number, faktoren: number[]) => boolean, sicherung?: TBauSicherung, stufen_auto = false,
    weiter_ohne_konvergenz = false, merken?: (lam: number, neu: boolean, speichern: boolean) => TStabVerformung,
    umlagerung?: TBauUmlagerung): Promise<{ ergebnis: TLaststeigerung, abbruch_text: string }> {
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
    // umlagerung: nur Bauphasen mit Schichtenstäben nichtlinear, siehe TBauUmlagerung. Eine Phase mit einem Schritt beginnt dann
    // wie bei stufen_auto mit Δλ = 1/8.
    // merken (Laststufen zum Abspielen, nl_stufen.ts): in der letzten Kombination der Kette zu Beginn (λ = 0, neu) und
    // nach jedem übernommenen Schritt. Gibt die Verformungen im Stab zurück; bei den Kombinationen davor nur dafür (speichern = false).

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
    // waagerechte Achse: größte Durchbiegung im Stab (nicht bei Wegsteuerung, dort bestimmt der Kontrollknoten λ)
    if (p_letzt.achse === 'stab' && !erg.weg && merken) erg.achse_stab = true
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

    // Schichtenstäbe mit Rissen und Kriechen: Die Spannungen nach dem Belasten kriechen weiter, sie müssen im Gleichgewicht sein. Darum
    // wie bei stufen_auto mit Δλ = 1/8 beginnen und einen Schritt ohne Konvergenz erst übernehmen, wenn er nicht mehr halbiert werden kann
    const riss_kriechen = kr_el.some((ie) => el[ie] instanceof CSchichtStab && el[ie].nl) && glieder.some((k) => {
        const p = get_komb_r(k)
        return p.bis_unendlich || p.dauer > 0
    })

    for (let gi = gi0; gi < glieder.length; gi++) {
        const k = glieder[gi]
        const p = get_komb_r(k)
        // Bauzustände (Stufe 6a): Systemänderung zu Beginn des Glieds, vor seinen Lasten
        if (bauphase_anwenden?.(k, f_fest)) {
            innere_kraefte(iKomb)
            for (let i = 0; i < neq; i++) { u_konv[i] = u[i]; ug_konv[i] = u_gesamt[i]; ut_konv[i] = U_total[i] }
            if (umlagerung && !ist_wegsteuerung(p)) {
                setze(f_fest)
                umlagerung.bestimmen(iKomb)
            }
        }
        if (ohne_verbund_vorhanden()) {             // Spannglieder ohne Verbund: spannen bzw. verankern
            setze(f_fest)
            ohne_verbund_glied(gi, iKomb, u)
        }
        for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_belastung(kr_zeit)
        const letztes = gi === glieder.length - 1
        const steigern = p.aufbringen === 'steigern'
        const ist_weg = ist_wegsteuerung(p)
        // Zielverschiebungen in m bzw. rad: Wegsteuerung ein Ziel, zyklisch (Stufe 5b) mehrere nacheinander
        const ziele = p.aufbringen === 'zyklisch' ? zyklus_ziele(p.zyklus).map((z) => z / 1000.0) : [p.u_ziel / 1000.0]
        let dlam = steigern ? p.dlambda : linear ? 1.0 : 1.0 / Math.max(1, p.n_schritte)     // bei weg: Schrittweite in t
        const lam_max = steigern ? p.lambda_max : 1.0
        const auto = !steigern && !ist_weg && (stufen_auto || ((riss_kriechen || (umlagerung !== undefined && p.bauphase)) && p.n_schritte <= 1))
        const dlam0 = dlam, dlam_min = auto ? dlam / 512.0 : dlam / 64.0
        if (auto) dlam = dlam0 / 8.0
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
                // ohne Kontrollknoten: Freiheitsgrad eines Knotens mit der größten Verschiebung im ersten Schritt
                // (Gleichungen ohne Knoten, z. B. an Gelenken, zählen nicht)
                let umax = -1.0
                for (let n = 0; n < nnodes; n++) {
                    for (let j = 0; j < 3; j++) {
                        const ieq = node[n].L[j]
                        if (ieq < 0) continue
                        const betrag = Math.abs(U_total[ieq])
                        if (betrag > umax || (betrag === umax && ieq < ieq_k)) { umax = betrag; ieq_k = ieq; kn = n; kr = j }
                    }
                }
                erg.kontroll_knoten = kn; erg.kontroll_richtung = kr
            }
            const neu = feder_zustaende_alle()
            const ereignisse: string[] = []
            for (const [stelle, z] of neu) {
                const alt = zustaende.get(stelle) ?? ''
                if (z !== alt && !(neutraler_zustand(z) && neutraler_zustand(alt))) ereignisse.push(stelle + ': ' + z)
            }
            zustaende = neu
            const im_stab = merken?.(lam, false, letztes)
            let uk = ieq_k >= 0 ? U_total[ieq_k] : 0.0
            if (erg.achse_stab && im_stab) uk = im_stab.w
            erg.schritte.push({ kombi: k + 1, lambda: lam, u: uk, ereignisse: ereignisse, t: kr_el.length > 0 ? kr_zeit : undefined, stab: im_stab })
            if (letztes) verlauf_punkt(uk * 1000.0, lam, konvergiert, kontroll_text(erg))
            if (letztes && (!hoechst_gesetzt || lam > erg.lambda_hoechst + 1e-6 * Math.abs(lam))) { erg.lambda_hoechst = lam; erg.u_hoechst = uk; hoechst_gesetzt = true }
        }

        const zurueck = () => {
            // zurück zum letzten konvergierten Stand
            for (let ie = 0; ie < nelemTotal; ie++) if (el[ie].isActive) el[ie].schritt_verwerfen()
            for (let i = 0; i < neq; i++) { u[i] = u_konv[i]; u_gesamt[i] = ug_konv[i]; U_total[i] = ut_konv[i] }
            setze(faktoren(k, lam))
            innere_kraefte(iKomb)
        }

        // Kriechen mit Rissen: Nahe am Rissmoment gibt es zwei Gleichgewichte, ungerissen und gerissen, und beim Reißen springt die
        // Spannung. Darum mit festgehaltenen Rissen rechnen, den Beton dort reißen lassen, wo die Spannung danach über f_ctm liegt, und
        // wiederholen, bis nur noch weniger als 0,1 % der Höhe dazukommen
        const iteriere_mit_rissen = async (): Promise<TIterErgebnis> => {
            const sperren = (an: boolean, auch_ast: boolean) => {
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_ohne_neue_risse(an, auch_ast)
                innere_kraefte(iKomb)
            }
            const ende = (r: TIterErgebnis) => {
                for (const ie of kr_el) el[ie].kr_ohne_neue_risse(false)
                return r
            }
            sperren(true, true)
            let r = await iteriere(iKomb, false, false)
            if (r.abgebrochen) return ende(r)
            if (kr_el.some((ie) => el[ie].isActive && el[ie].kr_hat_ast())) {     // abfallender Ast ohne Sprung: gewöhnlicher Newton
                sperren(true, false)
                r = await iteriere(iKomb, false, false)
            }
            for (let it = 0; it < 200 && r.konvergiert; it++) {
                let neu = 0.0
                for (const ie of kr_el) if (el[ie].isActive) neu = Math.max(neu, el[ie].kr_neuer_riss())
                if (neu <= 1.0e-3) break
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_risse_merken()
                innere_kraefte(iKomb)
                r = await iteriere(iKomb, false, false)
            }
            return ende(r)
        }

        if (letztes && merken) { setze(faktoren(k, 0.0)); merken(0.0, true, true) }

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
                umlagerung?.faktor(Math.max(0.0, 1.0 - lam_neu))
                verlauf_schritt(lam_neu, dlam)
                const r = riss_kriechen ? await iteriere_mit_rissen() : await iteriere(iKomb, false, false)
                if (r.abgebrochen) { zurueck(); grund = abbruch_grund(); break }
                const dl = lam_neu - lam
                const zuwachs = weiter_ohne_konvergenz ? du_je_dlam(dl) : 0.0
                let ruder = weiter_ohne_konvergenz && du_ref > 0.0 && (!Number.isFinite(zuwachs) || zuwachs > 1000.0 * du_ref)
                // erster Schritt eines weiteren Glieds der Kette ohne Konvergenz: mit der schon vorhandenen Verschiebung vergleichen
                if (weiter_ohne_konvergenz && !r.konvergiert && du_ref === 0.0) {
                    let u_vorhanden = 0.0
                    for (let i = 0; i < neq; i++) u_vorhanden = Math.max(u_vorhanden, Math.abs(ut_konv[i]))
                    if (u_vorhanden > 0.0) ruder = !Number.isFinite(zuwachs) || zuwachs * dl > 100.0 * u_vorhanden
                }
                const halbieren_moeglich = riss_kriechen && dlam / 2.0 >= dlam_min * (1.0 - 1e-12)
                const uebernehmen = !ruder && (r.konvergiert || (weiter_ohne_konvergenz && !halbieren_moeglich && !r.singulaer && !r.aussichtslos))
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

        umlagerung?.loeschen()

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
            if (grund === '' && Number.isFinite(kr_zeit) && (p.bis_unendlich || p.dauer > 0)) {
                if (ohne_verbund_vorhanden()) ohne_verbund_zeit_beginn(iKomb, u)
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_druckspannung_pruefen(kr_zeit)
            }
            // bis t = ∞ (Stufe 6c): Zeitschritte wie sonst (Δφ, Betonalter höchstens × 1,5), bis in allen Stäben
            // höchstens noch Δφ = 0,001 bzw. 0,1 % des Endschwindmaßes ausstehen, dann ein letzter Schritt auf t = ∞
            const T_ende = p.bis_unendlich ? Infinity : kr_zeit + Math.max(0.0, p.dauer)
            const hat_ideell = kr_el.some((ie) => el[ie].kr_ideell())
            // Schichtenstäbe mit Rissen: einen nicht konvergierten Zeitschritt halbieren (Anteil teil der möglichen Schrittweite, bis
            // 1/256), nach zwei konvergierten Schritten wieder verdoppeln
            const ie_riss = kr_el.find((ie) => el[ie].isActive && el[ie] instanceof CSchichtStab && el[ie].nl)
            let teil = 1.0
            let schritte_in_folge = 0
            let n_schritte = 0
            while (kr_zeit < T_ende * (1.0 - 1e-12) && grund === '') {
                if (++n_schritte > 2000) { grund = msg('zu viele Zeitschritte'); break }
                let T1: number
                if (p.bis_unendlich) {
                    let rest = 0.0
                    for (const ie of kr_el) if (el[ie].isActive) rest = Math.max(rest, el[ie].kr_rest(kr_zeit))
                    T1 = rest <= 1.0e-3 ? Infinity : kr_naechster_zeitpunkt(kr_zeit, kr_zeit + 1.0e7, p.dphi)
                } else T1 = kr_naechster_zeitpunkt(kr_zeit, T_ende, p.dphi)
                if (teil < 1.0 && Number.isFinite(T1)) T1 = kr_zeit + teil * (T1 - kr_zeit)
                const sicherung_kr: [number, any][] = []
                if (ie_riss !== undefined) {
                    for (const ie of kr_el) if (el[ie].isActive) sicherung_kr.push([ie, el[ie].kr_sichern()])
                }
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_schritt(kr_zeit, T1, iKomb - 1)
                setze(faktoren(k, lam))
                verlauf_schritt(lam, 0.0)
                let r = ie_riss !== undefined ? await iteriere_mit_rissen() : await iteriere(iKomb, false, false)
                // mit Rissen: Relaxation und Kriechen der Querschnitte aus Beton und Stahl vor der Entscheidung über den Schritt (Fixpunkt)
                if (ie_riss !== undefined && hat_ideell) {
                    let d = 1.0
                    for (let it = 0; it < 50 && r.konvergiert && d >= 1e-6; it++) {
                        d = 0.0
                        for (const ie of kr_el) if (el[ie].isActive) d = Math.max(d, el[ie].kr_ideell_korrektur(iKomb - 1))
                        d = Math.max(d, ohne_verbund_relaxieren(T1 - kr_zeit))
                        setze(faktoren(k, lam))
                        r = await iteriere_mit_rissen()
                    }
                    if (d >= 1e-6) r.konvergiert = false
                }
                if (r.abgebrochen) { grund = abbruch_grund(); break }
                if (!r.konvergiert && ie_riss !== undefined) {
                    for (const [ie, s] of sicherung_kr) el[ie].kr_zurueck(s)
                    ohne_verbund_zeitschritt_zurueck()
                    zurueck()
                    schritte_in_folge = 0
                    if (teil > 1.0 / 256.0 && Number.isFinite(T1)) { teil /= 2.0; n_schritte--; continue }
                    const alter = myFormat(el[ie_riss].kr_betonalter(kr_zeit), 0, 2)
                    grund = msg(str`kein Gleichgewicht mehr nach dem Betonalter von ${alter} Tagen`)
                    break
                }
                schritte_in_folge++
                if (schritte_in_folge >= 2 && teil < 1.0) { teil *= 2.0; schritte_in_folge = 0 }
                if (!r.konvergiert) { grund = r.singulaer ? msg('Gleichungssystem singulär') : msg('keine Konvergenz'); break }
                // Querschnitte aus Beton und Stahl: Kriechen des Zuwachses und Relaxation (Fixpunkt)
                if (hat_ideell && ie_riss === undefined) {
                    let d = 1.0
                    for (let it = 0; it < 50 && grund === ''; it++) {
                        d = 0.0
                        for (const ie of kr_el) if (el[ie].isActive) d = Math.max(d, el[ie].kr_ideell_korrektur(iKomb - 1))
                        d = Math.max(d, ohne_verbund_relaxieren(T1 - kr_zeit))
                        setze(faktoren(k, lam))
                        const r2 = await iteriere(iKomb, false, false)
                        if (r2.abgebrochen) grund = abbruch_grund()
                        else if (!r2.konvergiert) grund = r2.singulaer ? msg('Gleichungssystem singulär') : msg('keine Konvergenz')
                        if (d < 1e-7) break
                    }
                    if (grund === '' && d >= 1e-7) grund = msg('keine Konvergenz')
                    if (grund !== '') break
                }
                for (const ie of kr_el) if (el[ie].isActive) el[ie].kr_bestaetigen(iKomb - 1)
                ohne_verbund_zeitschritt_ende()
                kr_zeit = T1
                schritt_bestaetigen()
                const ereignisse = erg.schritte[erg.schritte.length - 1].ereignisse
                if (ie_riss !== undefined && ereignisse.length > 0 && Number.isFinite(kr_zeit)) {
                    const alter = myFormat(el[ie_riss].kr_betonalter(kr_zeit), 0, 2)
                    ereignisse.unshift(msg(str`Betonalter ${alter} Tage`))
                }
                ereignisse.unshift(Number.isFinite(kr_zeit) ? 't = ' + myFormat(kr_zeit, 0, 2) + ' ' + msg('Tage') : 't = ∞')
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
            } else if (grund !== '' && lam >= lam_max - 1e-12 * lam_max && kr_el.length > 0) {
                // Die Last ist aufgebracht, danach hat ein Zeitschritt kein Gleichgewicht gefunden (z. B. Kriechknicken)
                const t_ende = myFormat(kr_zeit, 0, 2)
                abbruch_text = '++++ ' + msg(str`${komb_titel(k)}: Abbruch beim Kriechen nach t = ${t_ende} Tagen (${grund})`) + ' ++++'
                keineKonvergenzErreicht = true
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
    // kein Knoten kann sich verschieben (z. B. ein beidseitig eingespannter Stab): Durchbiegung im Stab zeigen
    if (!erg.weg && erg.kontroll_knoten < 0 && merken) erg.achse_stab = true
    if (erg.achse_stab) {
        // auch Schritte aus einer gesicherten Bauphase, die ihren eigenen Kontrollknoten hatte
        let hoechst_gesetzt = false
        for (const sch of erg.schritte) {
            sch.u = sch.stab ? sch.stab.w : 0.0
            if (sch.kombi !== glieder[glieder.length - 1] + 1) continue
            if (!hoechst_gesetzt || sch.lambda > erg.lambda_hoechst + 1e-6 * Math.abs(sch.lambda)) { erg.lambda_hoechst = sch.lambda; erg.u_hoechst = sch.u; hoechst_gesetzt = true }
        }
        erg.kontroll_richtung = 1           // Einheit mm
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

        return 1;
    }

    const stiff_sig = Array.from(Array(neq), () => new Array(neq).fill(0.0));

    set_disp_lf(new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen));
    set_disp_print(new TFArray3D(1, nnodesTotal, 1, 3, 1, nkombinationen));
    set_u_lf(Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0)));
    set_u0_komb(Array.from(Array(neq), () => new Array(nkombinationen).fill(0.0)));

    const u_last = Array(neq);

    set_stabendkraefte(new TFArray3D(1, 6, 1, nelemTotal, 1, nkombinationen));
    set_lagerkraefte(new TFArray3D(0, nnodes - 1, 0, 2, 0, nkombinationen - 1));
    if (nNodeDisps > 0) { set_nodeDisp0Force(new TFArray3D_0(nNodeDisps, 3, nkombinationen)); nodeDisp0Force.zero(); }
    eigenform_container_u.length = 0
    for (let i = 0; i < nkombinationen; i++) {
        let b = new TFArray2D(0, neq - 1, 1, neigv)
        eigenform_container_u.push(b)
    }
    set_alpha_cr(Array.from(Array(nkombinationen), () => new Array(neigv).fill(0.0)));

    for (ielem = 0; ielem < nelem; ielem++) {
        if (el[ielem].isActive) {
            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && !ist_weglast(eload[ieload].art)) el[ielem].berechneElementlasten(ieload)
            }
        }
    }

    ohne_verbund_vorbereiten(nkombinationen, true)

    let pg = new Array(neq)
    let u_gesamt = new Array(neq)
    let R_last = new Array(neq)

    set_U_total(new Array(neq).fill(0.0))

    const kombi_eingabe = kombiTabelle.map((z) => [...z])       // Faktoren aus der Eingabe (Zeilen werden überschrieben)
    kombiTabelle_eingabe = kombi_eingabe
    set_laststeigerung(Array(nkombinationen).fill(null))
    if (nur_komb === 0) { set_bau_zustand_komb([]); stufen_loeschen() }
    const R_ref = new Array(neq).fill(0.0)   // Referenzlastvektor der Wegsteuerung
    let it_global = 0                   // Iterationen seit Beginn der Kombination (0: lineare Steifigkeit, Schiefstellung)
    let ausgabe_iterationen = true

    // interne Kräfte, Stabendkräfte und Lagerkräfte zum Stand u
    const innere_kraefte = (iKomb: number) => {
        R_internal.fill(0.0)
        for (let inode = 0; inode < nnodesTotal; inode++) lagerkraft[inode].fill(0.0)
        ohne_verbund_spannungen(iKomb, u)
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
            for (const k of glieder) el[ie].bau_gelenk_anwenden(k, null, null)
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
    // Einbau-Modus, Versatz der Stabenden. Rückgabe true, wenn sich etwas geändert hat. faktoren: Lastfaktoren bis
    // zum Ende der vorigen Bauphase (vorgegebene Knotenverformungen beim Schließen von Gelenken)
    const bau_anwenden = (k: number, faktoren: number[]): boolean => {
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
                    let versatz = [g1[0] - b1[0], g1[1] - b1[1], g2[0] - b2[0], g2[1] - b2[1]]
                    // Th. II. O.: das Gleichgewicht steht schon am verschobenen Knoten (N·Δw der vorhandenen Stäbe mit der
                    // Gesamtverschiebung), dort beginnt auch der neue Stab. Ein Versatz zählte ΔN·u_akt doppelt.
                    if (THIIO_flag === 1) versatz = [0.0, 0.0, 0.0, 0.0]
                    el[ie].einbauen(u, [g1[0], g1[1], g2[0], g2[1]], versatz)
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
            if (el[ie].bau_gelenk_anwenden(k, el[ie].isActive ? u : null, faktoren)) geaendert = true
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
        if (still) set_zv_bau_zustand(zst)      // Ausgangszustand des Zeitverlaufs
        else bau_zustand_komb[ik] = zst
    }
    // Stufe 6c, Schritt 2: Zustand am Ende jeder Bauphase sichern; Kombinationen und spätere Phasen laden ihn,
    // statt den Bauablauf neu zu rechnen (nur bei der Rechnung aller Kombinationen, nicht nur_komb)
    const bau_gesichert = new Map<string, {
        el: any[], u: number[], u_gesamt: number[], U_total: number[], R_internal: number[], u_last: number[],
        bezug: Map<number, [number, number]>, kr_zeit: number, kr_schritte: number, it_global: number, ls: TBauSicherungLs,
        ohne_verbund: ReturnType<typeof ohne_verbund_sichern>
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
                    kr_schritte: kr_zeit_komb[iKomb - 1]?.schritte ?? 0, it_global, ls, ohne_verbund: ohne_verbund_sichern()
                })
            },
            laden: (glieder) => {
                for (let gi = glieder.length - 2; gi >= 0; gi--) {
                    const z = bau_gesichert.get(bau_schluessel(glieder[gi], faktor))
                    if (!z) continue
                    const memo = new Map<any, any>(), belegt = new Set<any>()
                    for (let ie = 0; ie < el.length; ie++) {
                        // Ausgabestellen x_ gehören nicht zum Zustand, sie werden aber mit der Stablänge gestreckt
                        // (geometrie_setzen): auf die geladene Länge umrechnen, sonst passen sie nach dem
                        // Zurücksetzen auf die Sollgeometrie nicht mehr zum Stab.
                        // Ebenso hängen die Elementlasten (eload) von der Lage des Stabes ab: neu berechnen
                        const e = el[ie] as any
                        const sl_vor = e.sl, geo_vor = [e.x1, e.z1, e.x2, e.z2]
                        zustand_laden(e, z.el[ie], memo, belegt)
                        const sl_neu = e.sl, x_ = e.x_
                        if (Array.isArray(x_) && sl_vor > 0.0 && sl_neu > 0.0 && sl_neu !== sl_vor) for (let i = 0; i < x_.length; i++) x_[i] *= sl_neu / sl_vor
                        if (sl_neu !== sl_vor || [e.x1, e.z1, e.x2, e.z2].some((v, i) => v !== geo_vor[i])) {
                            for (let ieload = 0; ieload < neloads; ieload++) {
                                if (eload[ieload].element === ie && !ist_weglast(eload[ieload].art)) e.berechneElementlasten(ieload)
                            }
                        }
                    }
                    for (let i = 0; i < neq; i++) {
                        u[i] = z.u[i]; u_gesamt[i] = z.u_gesamt[i]; U_total[i] = z.U_total[i]
                        R_internal[i] = z.R_internal[i]; u_last[i] = z.u_last[i]
                    }
                    ohne_verbund_laden(z.ohne_verbund)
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
        rubin_schiefstellung(iKomb, 0.0)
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

                for (let ieload = 0; ieload < neloads; ieload++) {
                    if (eload[ieload].element === ielem) {
                        const index = eload[ieload].lf - 1
                        if (kombiTabelle[iKomb - 1][index] !== 0.0) {

                            if (ist_weglast(eload[ieload].art) || el[ielem].lasten_haengen_von_N()) el[ielem].berechneElementlasten(ieload)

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

    }

    // Schichtenstäbe mit nichtlinearem Material: beim Reißen springt die M-κ-Linie, der Newton braucht dort mehr
    // Schritte (die Tangente kennt den Sprung nicht) -> mindestens 50 Iterationen
    const schicht_nl = el.some((e: any, ie: number) => ie < nelemTotal && e.isActive && e instanceof CSchichtStab && e.nl)
    const n_iter_max = schicht_nl ? Math.max(n_iterationen, 50) : n_iterationen
    verlauf.n_iter_max = n_iter_max
    if (schicht_nl && n_iterationen < 50 && nur_komb === 0) write_hinweis(msg('Hinweis: Schichtenstäbe mit nichtlinearem Material rechnen mit mindestens 50 Iterationen je Schritt'))

    // Wegsteuerung nach Th. II. O.: gibt es Stäbe, bei denen der Einfluss der Normalkraft in der Tangente fehlt?
    const normalkraft_koppelt = el.some((e: any, ie: number) => ie < nelem && e.isActive && !(e instanceof CSchichtStab && e.nl))

    // Wegsteuerung nach Th. II. O.: Ändert sich λ, ändert sich die Normalkraft und mit ihr die Steifigkeit K + N·G. Der
    // Anteil G·(u + u0)·dN mit dN = dN_du·du + dN_dλ·dλ kommt in die Tangente und in den Referenzlastvektor. Ohne ihn
    // gibt es z. B. bei einer Stütze, deren Vertikallast gesteigert wird, kein dλ zur waagerechten Kontrollverschiebung.
    const normalkraft_koppeln = (iKomb: number, weg: TWegsteuerung) => {
        for (let ie = 0; ie < nelem; ie++) {
            if (!el[ie].isActive) continue
            const kopplung = el[ie].normalkraft_kopplung(pg, iKomb - 1, weg.f_eigen)
            if (!kopplung) continue
            const lm = el[ie].lm
            for (let ii = 0; ii < el[ie].neqeG; ii++) {
                if (lm[ii] < 0) continue
                for (let jj = 0; jj < el[ie].neqeG; jj++) {
                    if (lm[jj] >= 0) stiff[lm[ii]][lm[jj]] += kopplung.g[ii] * kopplung.dN_du[jj]
                }
                R_ref[lm[ii]] -= kopplung.g[ii] * kopplung.dN_dlam
                if (kopplung.dF_dlam) R_ref[lm[ii]] -= kopplung.dF_dlam[ii]
            }
        }
    }

    // Lasten aus Schiefstellung und Stabvorverformung der Kombination auf Rv addieren
    const vorverformung_addieren = (iKomb: number, Rv: number[]) => {
        const pel = new Array(10).fill(0.0)
        for (ielem = 0; ielem < nelem; ielem++) {
            if (el[ielem].isActive) {
                el[ielem].berechneElementlasten_Vorverformung(pel, pg, iKomb - 1)

                for (j = 0; j < el[ielem].neqeG; j++) {
                    lmj = el[ielem].lm[j]
                    if (lmj >= 0) {
                        Rv[lmj] = Rv[lmj] - pel[j]
                    }
                }
            }
        }
    }

    // Bauphasen mit Schichtenstäben nichtlinear: nach der Systemänderung fehlende Kräfte R - R_innen und der Anteil davon,
    // der im laufenden Schritt noch als Ersatzlast wirkt
    let umlagerung_R: number[] | null = null
    let umlagerung_faktor = 0.0
    const bau_umlagerung: TBauUmlagerung = {
        bestimmen: (iKomb) => {
            const Rv = new Array(neq).fill(0.0)
            lasten_addieren(iKomb, Rv)
            if (it_global > 0) vorverformung_addieren(iKomb, Rv)
            for (let i = 0; i < neq; i++) Rv[i] -= R_internal[i]
            umlagerung_R = Rv
            umlagerung_faktor = 1.0
        },
        faktor: (f) => { umlagerung_faktor = f },
        loeschen: () => { umlagerung_R = null }
    }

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

            for (ielem = 0; ielem < nelemTotal; ielem++) {

                if (el[ielem].isActive) {

                    el[ielem].berechneElementsteifigkeitsmatrix(it_global);
                    el[ielem].addiereElementsteifigkeitmatrix(stiff)
                }
            }
            ohne_verbund_tangente(stiff)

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

            // Wegsteuerung nach Th. II. O.: die inneren Kräfte stammen noch von der Normalkraft der vorigen Iteration,
            // darum mit der Steifigkeit dieser Iteration neu
            const mit_kopplung = weg !== undefined && THIIO_flag === 1 && it_global > 0 && normalkraft_koppelt
            if (mit_kopplung) innere_kraefte(iKomb)

            if (it_global > 0) vorverformung_addieren(iKomb, R)

            if (umlagerung_R) {
                for (i = 0; i < neq; i++) R[i] -= umlagerung_faktor * umlagerung_R[i]
            }

            if (weg && mit_kopplung) normalkraft_koppeln(iKomb, weg)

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
                                if (mit_kopplung) R_internal[ieq] = 0.0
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
            }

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
                u_lf[i][iKomb - 1] = u[i]
            }
            // Rückrechnung

            R_internal.fill(0.0)

            // Addiere Knotenverformungen, sofern vorhanden

            for (j = 0; j < nNodeDisps; j++) {

                let index = nodeDisp0[j].lf - 1
                if (kombiTabelle[iKomb - 1][index] !== 0.0) {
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

                    } else {
                        ieq = node[maxU_node - 1].L[maxU_dir]
                        umax = Math.abs(u[ieq])
                    }

                    // Rubin-Stab: ohne Vorgabe eines Knotens zählt auch die größte Auslenkung zwischen den Knoten
                    let innen: { umax: number, vorzeichen: number } | null = null
                    if (maxU_node === 0 || maxU_node > nnodes) innen = rubin_groesste_auslenkung(iKomb, umax)
                    if (innen) umax = innen.umax

                    let pg_max = 0.0
                    rubin_schiefstellung(iKomb, 0.0)
                    if (umax > 0.0) {
                        let vorzeichen_U = 1.0, vorzeichen_umax = 1.0
                        if (innen) {
                            vorzeichen_U = innen.vorzeichen
                            pg_max = Math.abs(maxU_schief)
                        } else {
                            vorzeichen_U = Math.sign(u_lf[ieq][iKomb - 1])
                            if (vorzeichen_U === 0.0) vorzeichen_U = 1.0
                            vorzeichen_umax = Math.sign(u[ieq])
                        }
                        let faktor = vorzeichen_U * vorzeichen_umax * maxU_schief / umax
                        rubin_schiefstellung(iKomb, faktor)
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
                        disp[j] = U_total[ieq] * 1000     // Umrechnung in mm und mrad
                    }
                }

                for (j = 0; j < 3; j++) {
                    disp_lf.set(i + 1, j + 1, iKomb, disp[j])
                    if (Math.abs(disp[j]) > maxValue_komb[iKomb - 1].disp) maxValue_komb[iKomb - 1].disp = Math.abs(disp[j])
                }

                // Knotenverformungen wieder einarbeiten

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
                if (kombiTabelle[iKomb - 1][index] !== 0.0) {
                    for (let j = 0; j < 3; j++) {
                        if (nodeDisp0[k].dispL[j]) {
                            nodi = nodeDisp0[k].node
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
    }
    // Laststufe merken: Nachlauf in den Ergebnisplatz, dort speichern; Größtwerte und lagerkraft bleiben wie vorher
    const stufe_merken_nl = (iKomb: number) => (lam: number, neu: boolean, speichern: boolean): TStabVerformung => {
        const K = iKomb - 1
        const mv = { ...maxValue_komb[K] }
        const lk = lagerkraft.map((r) => [...r])
        komb_nachlauf(iKomb)
        if (speichern) stufe_merken(K, lam, neu)
        const im_stab = verformung_im_stab(K)
        Object.assign(maxValue_komb[K], mv)
        for (let n = 0; n < lk.length; n++) for (let j = 0; j < lk[n].length; j++) lagerkraft[n][j] = lk[n][j]
        return im_stab
    }

    nl_ausgang_text = ''
    if (bau && nur_komb === 0) spaet_gespannt_hinweise(kombi_eingabe, nbau_r)
    if (bauphasen_erzwungen && nur_komb === 0) {
        write_hinweis(msg('Hinweis: Bauphasen werden immer über die nichtlineare Rechnung der Kombinationen gerechnet (wie „Materialeigenschaften nichtlinear“), nichtlineare Federkennlinien wirken dabei nichtlinear.'))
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
        // Stufe 7: mit faktor_bau_q getrennt für veränderliche Lastfälle (Kategorie) und alle übrigen, Vorspannung (Kategorie P) mit γ_P = 1
        const k_bau = glieder[0] < nbau_r && k_nach_bau !== undefined ? get_komb_r(k_nach_bau) : undefined
        const faktor_bau = k_bau ? k_bau.faktor_bau : 1.0
        const faktor_bau_q = k_bau && k_bau.faktor_bau_q !== null ? k_bau.faktor_bau_q : faktor_bau
        const fb: number[] = []
        for (let j = 0; j < nlastfaelle; j++) {
            const art = kategorie_art(lastfall_kategorie[j] ?? '')
            if (art === 'Q') fb.push(faktor_bau_q)
            else if (art === 'P') fb.push(1.0)
            else fb.push(faktor_bau)
        }
        const faktor_bau_schluessel = faktor_bau_q === faktor_bau ? faktor_bau : faktor_bau + '/' + faktor_bau_q
        const ke = fb.every((f) => f === 1.0) ? kombi_eingabe : kombi_eingabe.map((z, k) => k < nbau_r ? z.map((v, j) => v * fb[j]) : z)
        const f_ges = new Array(nlastfaelle).fill(0.0)
        for (const k of glieder) for (let j = 0; j < nlastfaelle; j++) f_ges[j] += ke[k][j]
        stabvorverformung_komb_berechnen(iKomb - 1, f_ges)

        const mit_dauer = glieder.some((k) => get_komb_r(k).dauer > 0 || get_komb_r(k).bis_unendlich)
        ohne_verbund_kette(glieder, ke, gestaffelt || mit_dauer)

        it_global = 0
        ausgabe_iterationen = trivial && !still
        det_melden = trivial && !still
        let abbruch_text = ''

        if (trivial) {

            setze(f_ges)
            ohne_verbund_glied(0, iKomb, u)
            const r = await iteriere(iKomb, false, !still && !schicht_nl)
            if (schicht_nl && !r.konvergiert && !r.abgebrochen) {
                // Schichtenstäbe mit nichtlinearem Material: die volle Last in einem Schritt reißt so viel auf einmal,
                // dass der Newton nicht konvergiert oder die Tangente nicht positiv definit wird -> vom unbelasteten
                // Zustand aus in Laststufen (Start Δλ = 1/8, Halbieren und Verdoppeln wie bei der Laststeigerung)
                if (!still) write_hinweis(msg('Volle Last in einem Schritt nicht erreicht (Schichtenstäbe nichtlinear), Rechnung in Laststufen'))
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
                    else write_fehler('++++ ' + msg(str`${komb_titel(iKomb - 1)}: vom Benutzer abgebrochen`) + ' ++++')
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
                if (ohne_verbund_vorhanden()) ohne_verbund_glied(glieder.length - 1, iKomb, u)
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
                ist_standard(get_komb_r(iKomb - 1)), schicht_nl, still ? undefined : stufe_merken_nl(iKomb),
                gestaffelt && schicht_nl ? bau_umlagerung : undefined)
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
        rubin_meldungen()
        kriechspannung_hinweis()
        entlastung_hinweis()

        if (ohne_verbund_vorhanden()) {
            const ist_ausgang = (k: number) => {
                for (let i2 = k + 1; i2 < nkombinationen; i2++) if (get_komb_r(i2).ausgangszustand === k + 1) return true
                return false
            }
            for (const zeile_p of ohne_verbund_protokoll(ke, komb_titel, ist_ausgang, iKomb - 1)) write(zeile_p)
        }

        if (!trivial) {
            const ls = laststeigerung[iKomb - 1]
            if (ls) write(msg('Laststeigerung') + ': ' + ls.schritte.length + ' ' + msg('Schritte') + ', λ = ' + myFormat(ls.lambda_ende, 3, 4))
            if (ls?.n_ohne_konvergenz) write_hinweis(msg(str`davon ${ls.n_ohne_konvergenz} Schritte ohne Konvergenz übernommen (siehe Ereignisse)`))
            if (faktor_bau_q !== faktor_bau) write(msg('Lasten des Bauablaufs mit Faktor') + ' ' + myFormat(faktor_bau, 2, 3) + ', ' + msg('veränderliche Lastfälle mit Faktor') + ' ' + myFormat(faktor_bau_q, 2, 3))
            else if (faktor_bau !== 1.0) write(msg('Lasten des Bauablaufs mit Faktor') + ' ' + myFormat(faktor_bau, 2, 3))
            if (glieder[0] < nbau_r && !still) bau_vorspannung_faktor_hinweise(fb, glieder, ke)
            if (ls && (ls.linear_aus ?? -1) >= 0) write(msg(str`Linear überlagert: Zustand am Ende von ${komb_titel(ls.linear_aus!)} und lineare Rechnung der eigenen Lasten am System dieser Bauphase (eine Laststufe)`))
            if (abbruch_text.startsWith('++++')) {
                write_fehler(abbruch_text)
            } else if (abbruch_text !== '') {
                write(abbruch_text)               // Traglastfaktor
            }
        } else if (eps_disp < epsDisp_tol) {
            write(msg('Konvergenz bei den Verformungen erreicht, iter =') + ' ' + iter)
        } else {
            write_fehler('++++ ' + msg('keine Konvergenz bei den Verformungen erreicht, Anzahl der Iterationen erhöhen') + ' ++++')
            keineKonvergenzErreicht = true
        }

        if (!trivial) {
            // Meldung steht oben
        } else if (eps_force < epsForce_tol) {
            write(msg('Konvergenz bei den Kräften erreicht, iter =') + ' ' + iter)
        } else {
            write_fehler('++++ ' + msg('keine Konvergenz bei den Kräften erreicht, Anzahl der Iterationen erhöhen') + ' ++++')
            keineKonvergenzErreicht = true
        }

    }   //ende iKomb

    bau_ende()
    det_melden = true
    return 0;
}
