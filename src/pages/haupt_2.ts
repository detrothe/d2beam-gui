
console.log("Anfang haupt_2.ts")

import { federkennlinien_anzeige_aktualisieren, federkennlinien_loeschen } from './federkennlinien';
import { bau_modus, kombination_nl_anzeige_aktualisieren, kombination_nl_loeschen, set_bau_modus } from './kombination_nl';
import { zeitverlauf_anzeige_aktualisieren, zeitverlauf_loeschen } from './zeitverlauf';
import { set_dyn_omega } from './rechnen_ergebnisse';
import { antwortspektrum_anzeige_aktualisieren, antwortspektrum_loeschen } from './antwortspektrum';
import SlSelect from '@shoelace-style/shoelace/dist/components/select/select.js';

import './globals';

import { berechnungErforderlich } from './globals';

import { readLocalStorage_cad } from './einstellungen';
import { cad_boxen_default_stabtyp, cad_boxen_umfang } from './cad_boxen';
import { bewehrungssaetze, schichtquerschnitte } from './schichtquerschnitt';
import { spannglieder } from './spannglied';
import { set_norm_id } from './normen';
import { schicht_querschnitte_anzeigen } from './schicht_querschnitt_liste';
import type { drDialogNeueEingabe } from '../components/dr-dialog_neue_eingabe';


import { drButtonPM } from '../components/dr-button-pm';

import { reset_gui, type drControlPanel } from '../components/dr-control-panel';

import { reset_controlpanel_grafik } from './grafik';
// Rückfrage „Änderungen verwerfen?“ aus dateien.ts; dateien meldet sie beim Laden an (V3.8.10, ohne Rückimport)
type TVerwerfenBestaetigt = (neue_eingabe?: boolean, beiJa?: () => void) => Promise<boolean>;
let verwerfen_bestaetigt_hook: TVerwerfenBestaetigt | null = null;

export function set_verwerfen_bestaetigt_hook(fn: TVerwerfenBestaetigt) {
  verwerfen_bestaetigt_hook = fn;
}

function verwerfen_bestaetigt(neue_eingabe?: boolean, beiJa?: () => void): Promise<boolean> {
  if (verwerfen_bestaetigt_hook === null) {
    throw new Error('haupt_2: verwerfen_bestaetigt nicht angemeldet');
  }
  return verwerfen_bestaetigt_hook(neue_eingabe, beiJa);
}
import { getLocale } from './localization';

import { my_jspdf } from './mypdf';

import { rechnen, show_gleichungssystem, setSystem, hideColumnsForFachwerk, alte_ergebnisse_loeschen } from './rechnen';
import { einflusslinien, set_berechnungsart } from './rechnen_optionen';
import { System } from './globals';

import { nQuerschnittSets, del_last_querschnittSet, dialog_querschnitt_closed, removeAll_def_querschnitt, set_querschnitts_zaehler } from './querschnitte';

import { init_cad, two_cad_clear } from './cad';
import {
    set_einheit_bemassung,
    set_raster_dx,
    set_raster_dz,
    set_raster_xmax,
    set_raster_xmin,
    set_raster_zmax,
    set_raster_zmin,
    set_show_bemassung,
    set_lasten_ausgeblendet,
    set_show_elementlasten,
    set_show_knotenlasten,
    set_show_knotenmassen,
    set_show_knotenverformung,
    set_show_lager,
    set_show_stab_qname,
    set_show_bewehrung
} from './cad_zustand';
import { set_max_lastfall, zero_max_lastfall } from './cad_lastfaelle';
import { einfluss_lasten_aus_datei } from './einfluss_lasten';
import { reset_cad_nodes } from './cad_node';
import { set_current_filename } from './haupt';
import { mit_sanduhr } from './sanduhr';
import { lastfall_spalten_zeigen } from './lastfall_kategorien';
import { set_umfang_sichtbarkeit_hook, umfang_pruefen } from './umfang';
import { baustein_sichtbar, stabtyp_waehlbar, stufe_sichtbar, umfang_fehlt } from './umfang_zustand';
import type { drHaupt } from '../components/dr-haupt';
import { spaltenbreiten_setzen } from '../components/dr-tabelle';
import { drDialogEinstellungen } from '../components/dr-dialog_einstellungen';

console.log("in haupt2>")


//---------------------------------------------------------------------------------------------------------------




//---------------------------------------------------------------------------------------------------------------
export function calculate() {
  //------------------------------------------------------------------------------------------------------------

  umfang_pruefen(false);
  return mit_sanduhr('id_sanduhr_ort', false, () => rechnen(1), 'fehler_gemeldet');
}


const TABELLEN: [string, string][] = [
  ['id_button_nnodes', 'id_knoten_tabelle'],
  ['id_button_nnodedisps', 'id_nnodedisps_tabelle'],
  ['id_button_nelem', 'id_element_tabelle'],
  ['id_button_nnodalloads', 'id_knotenlasten_tabelle'],
  ['id_button_nstreckenlasten', 'id_streckenlasten_tabelle'],
  ['id_button_neinzellasten', 'id_einzellasten_tabelle'],
  ['id_button_ntemperaturlasten', 'id_temperaturlasten_tabelle'],
  ['id_button_nstabvorverformungen', 'id_stabvorverfomungen_tabelle'],
  ['id_button_nvorspannungen', 'id_vorspannungen_tabelle'],
  ['id_button_nspannschloesser', 'id_spannschloesser_tabelle'],
  ['id_button_nversetzungen', 'id_versetzungen_tabelle'],
  ['id_button_nlastfaelle', 'id_lastfaelle_tabelle'],
  ['id_button_nbauphasen', 'id_bauablauf_tabelle'],
  ['id_button_nkombinationen', 'id_kombinationen_tabelle'],
  ['id_button_numhuellende', 'id_umhuellende_tabelle'],
  ['id_button_nnodalmass', 'id_knotenmassen_tabelle'],
  ['id_button_nkoppelfedern', 'id_koppelfedern_tabelle'],
];

//---------------------------------------------------------------------------------------------------------------
function anzahl(shadow: ShadowRoot, id: string): number {
  //-------------------------------------------------------------------------------------------------------------
  return (shadow.getElementById(id) as drButtonPM | null)?.getValue() ?? 0;
}

//---------------------------------------------------------------------------------------------------------------
export function tabellenAnpassen() {
  //-------------------------------------------------------------------------------------------------------------
  // Button "Tabelle anpassen" (eigene Funktion, sonst käme das Klick-Ereignis als Parameter mitUndo an)
  resizeTables(true);
}

//---------------------------------------------------------------------------------------------------------------
export function tabs_sichtbarkeit() {
  //-------------------------------------------------------------------------------------------------------------
  // Übersicht bei vielen Optionen: nur zeigen, was zur gewählten Berechnung gehört
  // - Tab Vorverformungen nur bei Theorie II. Ordnung (wie Tab Dynamik nur bei dynamisch bzw. statisch + Erdbeben)
  // - nur, was zum gewählten Funktionsumfang gehört oder was das System enthält (umfang.ts)
  // - Bauablauf im Tab Kombinationen und „Zuwachs der Bauphase“ nur, wenn Bauzustände berücksichtigt werden
  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (!shadow) return;
  const thiio = (shadow.getElementById('id_THIIO') as HTMLSelectElement | null)?.value ?? '0';
  const tab_vv = shadow.getElementById('id_tab_vorverformung') as SlSelect | null;
  if (tab_vv) tab_vv.disabled = thiio === '0' || einflusslinien;
  // Einflusslinien: immer linear nach Th. I. Ordnung am Endsystem, die Auswahl dieser Zeilen bleibt gespeichert
  const zeilen_statik: [string, boolean][] = [
    ['id_zeile_THIIO', stufe_sichtbar('C')],
    ['id_zeile_matprop', baustein_sichtbar('nichtlinear')],
    ['id_zeile_bauzustaende', baustein_sichtbar('bau')],
  ];
  for (const [id, im_umfang] of zeilen_statik) {
    const zeile = shadow.getElementById(id);
    if (zeile) zeile.hidden = einflusslinien || !im_umfang;
  }
  umfang_sichtbarkeit(shadow);
  for (const id of ['id_zeile_einfluss_q', 'id_zeile_einfluss_bezug', 'id_zeile_einfluss_F', 'id_zeile_einfluss_abstand', 'id_zeile_einfluss_umkehren']) {
    const zeile = shadow.getElementById(id);
    if (zeile) zeile.hidden = !einflusslinien;
  }
  // die Lasten der Statik bleiben gespeichert, man sieht sie bei Einflusslinien aber nicht und kann keine eingeben
  for (const id of ['id_cad_knotenlast_button', 'id_cad_elementlast_button', 'id_cad_knotenverformung_button']) {
    const knopf = shadow.getElementById(id) as HTMLButtonElement | null;
    if (knopf) knopf.disabled = einflusslinien;
  }
  const tab_kombi = shadow.getElementById('id_tab_kombi') as SlSelect | null;
  if (tab_kombi) tab_kombi.disabled = einflusslinien || !stufe_sichtbar('B');
  set_lasten_ausgeblendet(einflusslinien);
  const btn_einfluss = shadow.getElementById('id_cad_einflusslinie_button') as HTMLButtonElement | null;
  if (btn_einfluss) {
    if (einflusslinien) btn_einfluss.style.display = 'inline-block';
    else btn_einfluss.style.display = 'none';
  }
  const sel = shadow.getElementById('id_bauzustaende') as HTMLSelectElement | null;
  if (sel) sel.value = String(bau_modus);
  const block = shadow.getElementById('id_block_bauablauf');
  if (block) block.hidden = bau_modus === 0;
  shadow.getElementById('id_control_panel')?.toggleAttribute('ohne_bau', bau_modus === 0);

  // Berechnungsart: Tab Dynamik bei dynamisch und statisch + Erdbeben,
  // Zeitverlauf nur bei dynamisch, Antwortspektrum nur bei statisch + Erdbeben; N(t) für K − K_G nur bei
  // der Zeitintegration ('3')
  const art = (shadow.getElementById('id_stadyn') as HTMLSelectElement | null)?.value ?? '0';
  const tab_mass = shadow.getElementById('id_tab_mass') as SlSelect | null;
  if (tab_mass) tab_mass.disabled = art === '0' || art === '4';
  const btn_mass = shadow.getElementById('id_cad_knotenmasse_button') as HTMLButtonElement | null;
  if (btn_mass) btn_mass.style.display = art === '0' || art === '4' ? 'none' : 'inline-block';
  const b_zv = shadow.getElementById('id_block_zeitverlauf');
  if (b_zv) b_zv.hidden = art !== '1' && art !== '3';
  const b_stoss = shadow.getElementById('id_block_stoss');
  if (b_stoss) b_stoss.hidden = art !== '3';
  const b_N = shadow.getElementById('id_block_dyn_N_verlauf');
  if (b_N) b_N.hidden = art !== '3';
  // Normalkraft in der Dynamik (K − K_G) nur bei Th. II. Ordnung, beim Antwortspektrum wirkt sie nicht
  const b_dyn_N = shadow.getElementById('id_block_dyn_N');
  if (b_dyn_N) b_dyn_N.hidden = thiio === '0' || art === '2' || art === '4';
  // Nummer des Zustands für K − K_G: nur mit Zustand, Beschriftung je nach Auswahl
  const N_art = (shadow.getElementById('id_dyn_N_art') as HTMLSelectElement | null)?.value ?? 'keiner';
  const b_N_nr = shadow.getElementById('id_block_dyn_N_nr');
  if (b_N_nr) b_N_nr.hidden = N_art === 'keiner';
  for (const zustand of ['lastfall', 'kombination', 'bauablauf']) {
    const text = shadow.getElementById('id_dyn_N_text_' + zustand);
    if (text) text.hidden = N_art !== zustand;
  }
  zeitverlauf_anzeige_aktualisieren();
  const b_as = shadow.getElementById('id_block_antwortspektrum');
  if (b_as) b_as.hidden = art !== '2';
}

set_umfang_sichtbarkeit_hook(tabs_sichtbarkeit);

//---------------------------------------------------------------------------------------------------------------
function umfang_sichtbarkeit(shadow: ShadowRoot) {
  //-------------------------------------------------------------------------------------------------------------
  // Elemente, die nur vom Funktionsumfang abhängen. Hängt etwas auch von der Berechnungsart ab, steht beides
  // zusammen in einer Bedingung in tabs_sichtbarkeit()
  const mit_dynamik = baustein_sichtbar('dynamik');
  const mit_einfluss = baustein_sichtbar('einfluss');
  const zeile_art = shadow.getElementById('id_zeile_stadyn');
  if (zeile_art) zeile_art.hidden = !mit_dynamik && !mit_einfluss;
  const sel_art = shadow.getElementById('id_stadyn') as HTMLSelectElement | null;
  if (sel_art) {
    for (const option of sel_art.options) {
      let zeigen = true;
      if (option.value === '4') zeigen = mit_einfluss;
      else if (option.value !== '0') zeigen = mit_dynamik;
      option.hidden = !zeigen;
      option.disabled = !zeigen;        // Safari blendet Optionen nicht aus
    }
  }

  const grundumfang = !stufe_sichtbar('B');
  for (const id of ['id_tab_pro', 'id_tab_tabellen']) {
    const tab = shadow.getElementById(id) as SlSelect | null;
    if (tab) tab.disabled = grundumfang;
  }
  for (const id of ['id_cad_einstellungen_button', 'id_cad_drawer_button']) {
    const knopf = shadow.getElementById(id);
    if (knopf) knopf.style.display = grundumfang ? 'none' : '';
  }
  cad_boxen_umfang(stabtyp_waehlbar());

  const mit_nichtlinear = baustein_sichtbar('nichtlinear');
  const mit_schicht = baustein_sichtbar('schicht');
  const mit_bau = baustein_sichtbar('bau');
  const mit_bewehrung = baustein_sichtbar('bewehrung') || mit_schicht || mit_bau;    // Spannstahl ist ein Bewehrungssatz
  const mit_ec0 = baustein_sichtbar('ec0') || mit_dynamik;                           // Erdbeben: Massen aus ψ und Kategorie, Gl. 6.12
  const bloecke: [string, boolean][] = [
    // Tab Querschnitte
    ['id_block_norm_schicht', mit_bewehrung],
    ['open-dialog_schicht', mit_schicht],
    ['id_hinweis_schicht', mit_schicht],
    ['id_block_bewehrung', mit_bewehrung],
    ['id_block_spannglieder', mit_bau],
    ['id_block_federn', mit_nichtlinear || baustein_sichtbar('bettung')],
    // Tab Kombinationen
    ['id_block_psi_norm', mit_ec0],
    ['id_block_psi_hinweis', mit_ec0],
    ['id_dialog_ec0', mit_ec0],
    ['id_kombination_nl', mit_nichtlinear || mit_bau],
    ['id_block_umhuellende', baustein_sichtbar('ec0')],
  ];
  for (const [id, zeigen] of bloecke) {
    const block = shadow.getElementById(id);
    if (block) block.style.display = zeigen ? '' : 'none';
  }
  lastfall_spalten_zeigen(shadow, mit_ec0);

  // Eingabedialoge: ausblenden per css (styles/umfang-css.ts), dann ausgeblendete Felder auf die Voreinstellung setzen. Die Dialoge
  // behalten ihre letzten Werte, ein früher gewählter Lastfall 3 wirkte sonst unsichtbar auf neue Lasten
  const fehlt = umfang_fehlt();
  for (const id of ['id_dialog_stab_eigenschaften', 'id_dialog_lager', 'id_dialog_knotenlast', 'id_dialog_knotenverformung',
    'id_dialog_elementlast', 'id_dialog_neue_eingabe', 'id_dialog_edit_selected_staebe', 'id_dialog_edit_selected_elementlasten_typ',
    'id_dialog_rechteck']) {
    const dialog = shadow.getElementById(id) as (HTMLElement & { umfang_anwenden(): void }) | null;
    if (!dialog || !dialog.shadowRoot?.querySelector('dialog')) continue;      // noch nicht aufgebaut
    dialog.setAttribute('ohne', fehlt);
    dialog.umfang_anwenden();
  }

  const panel = shadow.getElementById('id_control_panel') as drControlPanel | null;
  if (panel && panel.hasAttribute('grundumfang') !== grundumfang) {
    panel.toggleAttribute('grundumfang', grundumfang);
    if (grundumfang) panel.optionen_zuruecksetzen();
  }
}

//---------------------------------------------------------------------------------------------------------------
export function bauzustaende_changed(ev: Event) {
  //-------------------------------------------------------------------------------------------------------------
  set_bau_modus(Number((ev.target as HTMLSelectElement).value));
  tabs_sichtbarkeit();
  kombination_nl_anzeige_aktualisieren();
  berechnungErforderlich();
}

//---------------------------------------------------------------------------------------------------------------
export function tabelleZeilenGeaendert(ev: Event) {
  //-------------------------------------------------------------------------------------------------------------
  // dr-tabelle hat selbst Zeilen gelöscht/wiederhergestellt -> zugehörigen Zähler nachziehen
  const tabelle = ev.target as HTMLElement;
  const paar = TABELLEN.find(([, idTabelle]) => idTabelle === tabelle.id);
  if (!paar) return;
  const root = tabelle.getRootNode() as ShadowRoot;
  (root.getElementById(paar[0]) as drButtonPM | null)?.setValue((ev as CustomEvent).detail.value);
}

//---------------------------------------------------------------------------------------------------------------
export function resizeTables(mitUndo = false) {
  //-------------------------------------------------------------------------------------------------------------
  // mitUndo: Tabellen mit Löschen/Einfügen (allow_delete_row/allow_insert_row) ändern ihre Zeilenzahl mit
  // Rückgängig – beim Verkleinern landen die entfernten Zeilen im Rückgängig-Speicher wie beim Papierkorb.
  // Nur für den Button "Tabelle anpassen"; beim Einlesen, neuer Eingabe usw. ohne Undo.

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (!shadow) return;

  for (const [button, tabelle] of TABELLEN) {
    const el = shadow.getElementById(tabelle) as (HTMLElement & { set_nzeilen_undo?: (n: number) => void }) | null;
    const n = anzahl(shadow, button);
    if (mitUndo && el?.set_nzeilen_undo && (el.hasAttribute('allow_delete_row') || el.hasAttribute('allow_insert_row'))) {
      el.set_nzeilen_undo(n);
    } else {
      el?.setAttribute('nzeilen', String(n));
    }
  }
  // Kombinationen: eine Spalte je Lastfall plus Kommentarspalte
  for (const id of ['id_kombinationen_tabelle', 'id_bauablauf_tabelle']) {
    shadow.getElementById(id)?.setAttribute('nspalten', String(anzahl(shadow, 'id_button_nlastfaelle') + 1));
  }

  if (System === 1) hideColumnsForFachwerk();

  kombination_nl_anzeige_aktualisieren();
}

//---------------------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------------------

//   {

//   {

//   {

//   {

//   {

//   {

//   {

//   {

//   {

//   {

//   {

//---------------------------------------------------------------------------------------------------------------
export function clearTables() {
  //------------------------------------------------------------------------------------------------------------
  const elHaupt = document.getElementById('id_haupt') as drHaupt;
  let shadow = elHaupt.shadowRoot;
  if (shadow) {

    let el = shadow.getElementById('id_knoten_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_element_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_knotenlasten_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_streckenlasten_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_einzellasten_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_temperaturlasten_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_stabvorverfomungen_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_vorspannungen_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_spannschloesser_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_versetzungen_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_lastfaelle_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_kombinationen_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_bauablauf_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_umhuellende_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_knotenmassen_tabelle');
    el?.setAttribute('clear', '0');

    el = shadow.getElementById('id_koppelfedern_tabelle');
    el?.setAttribute('clear', '0');

    spaltenbreiten_setzen(shadow, undefined);   // gezogene Spaltenbreiten gehören zum alten Projekt

    while (nQuerschnittSets > 0) {
      del_last_querschnittSet();
      let element = shadow.getElementById('id_tree_LQ') as any;
      element?.removeChild(element?.lastChild);
    }

    removeAll_def_querschnitt(); // lösche Querschnitte in Button in Tab System
    set_querschnitts_zaehler(0);

    federkennlinien_loeschen();
    federkennlinien_anzeige_aktualisieren();
    kombination_nl_loeschen();
    kombination_nl_anzeige_aktualisieren();
    set_dyn_omega([]);                 // Eigenwerte der letzten Rechnung gehören zum alten System
    zeitverlauf_loeschen();
    zeitverlauf_anzeige_aktualisieren();
    antwortspektrum_loeschen();
    antwortspektrum_anzeige_aktualisieren();

    two_cad_clear();
  }
}

//---------------------------------------------------------------------------------------------------------------

// Rückgabe: true = Dialog Neue Eingabe wurde geöffnet, false = wegen ungespeicherter Änderungen abgebrochen
export async function button_neue_eingabe(): Promise<boolean> {
  //------------------------------------------------------------------------------------------------------------
  console.log('button_neue_eingabe()');

  if (!(await verwerfen_bestaetigt(true))) return false;

  const elHaupt = document.getElementById('id_haupt') as drHaupt;
  let shadow = elHaupt.shadowRoot;
  if (shadow) {

    const el = shadow.getElementById('id_dialog_neue_eingabe');

    (el?.shadowRoot?.getElementById('dialog_neue_eingabe') as HTMLDialogElement).addEventListener('close', dialog_neue_eingabe_closed);

    (el?.shadowRoot?.getElementById('dialog_neue_eingabe') as HTMLDialogElement).showModal();
  }
  return true;
}

//---------------------------------------------------------------------------------------------------------------
function dialog_neue_eingabe_closed(this: any, e: any) {
  //------------------------------------------------------------------------------------------------------------
  console.log('Event dialog closed', e);
  console.log('this', this);

  const elHaupt = document.getElementById('id_haupt') as drHaupt;
  let shadow = elHaupt.shadowRoot;
  if (shadow) {

    const ele = shadow.getElementById('id_dialog_neue_eingabe') as HTMLDialogElement;

    // ts-ignore
    const returnValue = this.returnValue;

    (ele?.shadowRoot?.getElementById('dialog_neue_eingabe') as HTMLDialogElement).removeEventListener('close', dialog_querschnitt_closed);

    if (returnValue === 'ok') {
      let system = Number((ele.shadowRoot?.getElementById('id_system') as HTMLSelectElement).value);

      setSystem(system);
      schichtquerschnitte.length = 0;
      bewehrungssaetze.length = 0;
      spannglieder.length = 0;
      set_norm_id('');   // Norm wieder aus der Sprache
      schicht_querschnitte_anzeigen();
      cad_boxen_default_stabtyp((ele as unknown as drDialogNeueEingabe).get_default_stabtyp());   // Stabtyp für neue Stäbe

      console.log('Dialog neue Eingabe mit ok geschlossen', system);

      alte_ergebnisse_loeschen();   // Ergebnisse des bisherigen Systems in allen Tabs entfernen

      let el = shadow.getElementById('id_button_nnodes') as drButtonPM;
      console.log('el id_button_nnodes', el);
      el.setValue(0);
      el = shadow.getElementById('id_button_nelem') as drButtonPM;
      el.setValue(0);
      el = shadow.getElementById('id_button_nnodalloads') as drButtonPM;
      el.setValue(0);
      el = shadow.getElementById('id_button_nstreckenlasten') as drButtonPM;
      el.setValue(0);

      el = shadow.getElementById('id_button_neinzellasten') as drButtonPM;
      el.setValue(0);

      el = shadow.getElementById('id_button_ntemperaturlasten') as drButtonPM;
      el.setValue(0);

      el = shadow.getElementById('id_button_nlastfaelle') as drButtonPM;
      el.setValue(1);
      zero_max_lastfall();
      set_max_lastfall(1);
      el = shadow.getElementById('id_button_nkombinationen') as drButtonPM;
      el.setValue(0);
      el = shadow.getElementById('id_button_nbauphasen') as drButtonPM;
      el.setValue(0);
      el = shadow.getElementById('id_button_numhuellende') as drButtonPM;
      el.setValue(0);
      el = shadow.getElementById('id_button_nstabvorverformungen') as drButtonPM;
      el.setValue(0);

      el = shadow.getElementById('id_button_niter') as drButtonPM;
      el.setValue(10);

      el = shadow.getElementById('id_button_nnodalmass') as drButtonPM;
      el.setValue(0);

      el = shadow.getElementById('id_button_dyn_neigv') as drButtonPM;
      el.setValue(1);

      let eli = shadow.getElementById('id_eps_disp_tol') as HTMLInputElement;
      eli.value = '1e-5';

      let els = shadow.getElementById('id_P_delta_option') as HTMLSelectElement;
      els.value = 'false';

      els = shadow.getElementById('id_drehmasse_option') as HTMLSelectElement;
      els.value = 'false';

      els = shadow.getElementById('id_dyn_N_art') as HTMLSelectElement;
      els.value = 'keiner';
      els = shadow.getElementById('id_dyn_N_verlauf') as HTMLSelectElement;
      els.value = 'veraenderlich';
      eli = shadow.getElementById('id_dyn_N_nr') as HTMLInputElement;
      eli.value = '1';

      einfluss_lasten_aus_datei(shadow, undefined);       // keine Gleichlast, kein Lastzug

      els = shadow.getElementById('id_ausgabe_SG_option') as HTMLSelectElement;
      els.value = 'true';

      els = shadow.getElementById('id_eig_solver_option') as HTMLSelectElement;
      els.value = '2';

      eli = shadow.getElementById('id_maxu_node_ID') as HTMLInputElement;
      eli.value = '';

      let elSel = shadow.getElementById('id_maxu_dir') as HTMLSelectElement;
      elSel.options[1].selected = true;

      eli = shadow.getElementById('id_maxu_schief') as HTMLInputElement;
      eli.value = '';

      el = shadow.getElementById('id_neigv') as drButtonPM;
      el.setValue(1);

      el = shadow.getElementById('id_button_nkoppelfedern') as drButtonPM;
      el.setValue(0);

      elSel = shadow.getElementById('id_stadyn') as HTMLSelectElement;
      elSel.value = (ele as unknown as drDialogNeueEingabe).get_berechnungsart();
      set_berechnungsart(elSel.value);
      (shadow.getElementById('id_cad_knotenmasse_button') as HTMLButtonElement).style.display = 'none';

      const id_mass = shadow.getElementById('id_tab_mass') as SlSelect;
      id_mass.disabled = true;

      elSel = shadow.getElementById('id_THIIO') as HTMLSelectElement;
      elSel.options[0].selected = true;

      elSel = shadow.getElementById('id_matprop') as HTMLSelectElement;
      elSel.options[0].selected = true;

      set_bau_modus(0);
      tabs_sichtbarkeit();

      elSel = shadow.getElementById('id_einheit_kraft_option') as HTMLSelectElement;
      elSel.options[0].selected = true;

      // Projekt-Freitext (wird auch in der pdf-Ergebnisdatei verwendet) gehört zur alten Eingabe
      const el_freetext = shadow.getElementById('freetext') as HTMLTextAreaElement | null;
      if (el_freetext) el_freetext.value = '';

      readLocalStorage_cad();

      {
        let ele = shadow?.getElementById('id_dialog_einstellungen') as drDialogEinstellungen;
        ele.set_raster_dx(1.0);
        ele.set_raster_dz(1.0);

        ele.set_rasterOffset_x(0.0);
        ele.set_rasterOffset_z(0.0);

        ele.set_raster_xmin(-1.0);
        ele.set_raster_xmax(15.0);
        ele.set_raster_zmin(-10.0);
        ele.set_raster_zmax(10.0);
      }
      set_raster_dx(1.0);
      set_raster_dz(1.0);
      set_raster_xmin(-1.0);
      set_raster_xmax(15.0);
      set_raster_zmin(-10.0);
      set_raster_zmax(10.0);

      resizeTables();
      clearTables();
      reset_gui();
      reset_controlpanel_grafik();

      reset_cad_nodes();

      if (system === 1) {
        el = shadow.getElementById('id_button_nteilungen') as drButtonPM;
        el.setValue(1);
      } else {
        el = shadow.getElementById('id_button_nteilungen') as drButtonPM;
        el.setValue(10);
      }

      set_show_stab_qname(true);
      set_show_bewehrung(true);
      set_show_knotenlasten(true);
      set_show_elementlasten(true);
      set_show_bemassung(true);
      set_show_lager(true);
      set_show_knotenverformung(true);
      set_show_knotenmassen(true);

      berechnungErforderlich(true);
      set_current_filename('empty');

      umfang_pruefen(true);

      let element = shadow.getElementById('id_tab_quer'); // id_eingabe
      element?.click();
    }
  }
}



//---------------------------------------------------------------------------------------------------------------
export function button_eingabe_ueberpruefen() {
  //-------------------------------------------------------------------------------------------------------------
  console.log('button_eingabe_ueberpruefen()');

  resizeTables();
  rechnen(0);
}

//---------------------------------------------------------------------------------------------------------------
export function create_pdf() {
  //-------------------------------------------------------------------------------------------------------------
  my_jspdf();
}

//---------------------------------------------------------------------------------------------------------------
export function gleichungssystem_darstellen(check: boolean) {
  //-------------------------------------------------------------------------------------------------------------
  console.log('in gleichungssystem_darstellen', check);
  show_gleichungssystem(check);
}

//---------------------------------------------------------------------------------------------------------------
export function elem_select_changed() {
  //-------------------------------------------------------------------------------------------------------------
  console.log('elem_select_changed');

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    const checkbox = shadow.getElementById('id_glsystem_darstellen') as HTMLInputElement;
    console.log('checkbox', checkbox.checked);
    if (checkbox.checked) show_gleichungssystem(true);
  }
}

//---------------------------------------------------------------------------------------------------------------
export function berechnungsart_changed() {
  //---------------------------------------------------------------------------------------------------------------
  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    const sel = shadow.getElementById('id_stadyn') as HTMLSelectElement;

    set_berechnungsart(sel.value);
    tabs_sichtbarkeit();
    init_cad(2);
    berechnungErforderlich();
  }
}

//---------------------------------------------------------------------------------------------------------------
export function elementTabelle_gelenke_anzeigen(check: boolean) {
  //-------------------------------------------------------------------------------------------------------------

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    if (check) {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 10; i > 4; i--) el?.setAttribute('show_column', String(i));
    } else {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 10; i > 4; i--) el?.setAttribute('hide_column', String(i));
    }
  }
}

//---------------------------------------------------------------------------------------------------------------
export function elementTabelle_starre_enden_anzeigen(check: boolean) {
  //-------------------------------------------------------------------------------------------------------------

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    if (check) {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 12; i > 10; i--) el?.setAttribute('show_column', String(i));
    } else {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 12; i > 10; i--) el?.setAttribute('hide_column', String(i));
    }
  }
}

//---------------------------------------------------------------------------------------------------------------
export function elementTabelle_bettung_anzeigen(check: boolean) {
  //-------------------------------------------------------------------------------------------------------------

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    if (check) {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 14; i > 12; i--) el?.setAttribute('show_column', String(i));
    } else {
      let el = shadow.getElementById('id_element_tabelle');
      for (let i = 14; i > 12; i--) el?.setAttribute('hide_column', String(i));
    }
  }
}

//---------------------------------------------------------------------------------------------------------------
export function show_video() {
  //-------------------------------------------------------------------------------------------------------------
  // Die Videos sind je nach Sprache verschieden: deutsch auf statikverstehen.de, alle anderen auf fea-apps.de.
  // Maßgebend ist die in der App eingestellte Sprache, nicht die Browsersprache.
  if (getLocale() === 'de') {
    window.open('https://statikverstehen.de/videos/videos.html', '_blank', 'noopener');
  } else {
    window.open('https://fea-apps.de/videos/videos.html', '_blank', 'noopener');
  }
}

//---------------------------------------------------------------------------------------------------------------
function einheit_bemassung_changed() {
  //-------------------------------------------------------------------------------------------------------------

  const shadow = document.getElementById('id_haupt')?.shadowRoot;
  if (shadow) {
    let el = shadow.getElementById('id_einheit_bemassung') as HTMLSelectElement;
    set_einheit_bemassung(el.value);
    init_cad(2);
  }
}
// @ts-ignore
window.einheit_bemassung_changed = einheit_bemassung_changed;