console.log("in dr-haupt");

import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized, updateWhenLocaleChanges } from '@lit/localize';

//import '../styles/global-css'
// import '../styles/global.css'
//import styles from '../styles/lil-gui.css?raw'

import '@shoelace-style/shoelace/dist/components/card/card.js';
import '@shoelace-style/shoelace/dist/components/button/button.js';
import '@shoelace-style/shoelace/dist/components/tab/tab.js';
import '@shoelace-style/shoelace/dist/components/tab-group/tab-group.js';
import '@shoelace-style/shoelace/dist/components/tab-panel/tab-panel.js';
import '@shoelace-style/shoelace/dist/components/tree/tree.js';
import '@shoelace-style/shoelace/dist/components/tree-item/tree-item.js';
import '@shoelace-style/shoelace/dist/components/icon/icon.js';
import '@shoelace-style/shoelace/dist/components/radio-group/radio-group.js';
import '@shoelace-style/shoelace/dist/components/radio-button/radio-button.js';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';
import '@shoelace-style/shoelace/dist/components/select/select.js';
import '@shoelace-style/shoelace/dist/components/option/option.js';
import '@shoelace-style/shoelace/dist/components/menu/menu.js';
import '@shoelace-style/shoelace/dist/components/menu-item/menu-item.js';
import '@shoelace-style/shoelace/dist/components/divider/divider.js';
import '@shoelace-style/shoelace/dist/components/drawer/drawer.js';
import '@shoelace-style/shoelace/dist/components/range/range.js';
import '@shoelace-style/shoelace/dist/components/color-picker/color-picker.js';

import {
  bauzustaende_changed,
  berechnungsart_changed,
  button_eingabe_ueberpruefen,
  button_neue_eingabe,
  calculate,
  create_pdf,
  tabellenAnpassen,
  show_video,
  tabelleZeilenGeaendert,
  tabs_sichtbarkeit,
} from '../pages/haupt_2';

import {
  info_Eigenwertberechnung,
  info_Materialeigenschaften,
  info_Normalkraft_dynamik,
} from '../pages/infos';

import { berechnungErforderlich } from '../pages/globals';

import { click_neuer_querschnitt_rechteck } from '../pages/querschnitte'
import { click_neuer_bewehrungssatz, click_neuer_schichtquerschnitt } from '../pages/schicht_querschnitt_liste'
import { NORMEN, set_norm_id } from '../pages/normen'
import '../pages/locale-picker'
import { init_haupt3 } from '../pages/haupt3';
import { enableTouchHints } from '../pages/touch_hint';
import { verbinde_doku_iframe } from '../pages/dokument_overlay';
import { alertdialog } from '../pages/confirm_dialog';
import { output_taste } from '../pages/utility';
import { global_css } from '../styles/global-css';
import { funktionsumfang_waehlen } from './dr-dialog_funktionsumfang';
import { UMFANG_EREIGNIS, umfang_text, umfang_zusatz_texte } from '../pages/umfang';
import { willkommen_ist_ausgeblendet, willkommen_ausblenden, drDialogWillkommen } from './dr-dialog_willkommen';
import { filter_zahlenliste } from './eingabe_filter';
import { lastfall_columns, lastfall_zelle_geaendert, set_psi_norm } from '../pages/lastfall_kategorien';

function psi_norm_geaendert(ev: Event) {
  const sh = document.getElementById('id_haupt')?.shadowRoot;
  if (sh) set_psi_norm(sh, (ev.target as HTMLSelectElement).value, true);
}

document.adoptedStyleSheets = [
  ...document.adoptedStyleSheets,
  global_css.styleSheet!,
];


console.log('in dr-haupt');

const nnodes_init = '0';
const nelem_init = '0';
const nnodalloads_init = '0';
const nstreckenlasten_init = '0';
const neinzellasten_init = '0';
const ntemperaturlasten_init = '0';
const nlastfaelle_init = '1';
const nkombinationen_init = '0';
const nstabvorverfomungen_init = '0';
const nvorspannungen_init = '0';
const nspannschloesser_init = '0';
const nversetzungen_init = '0';
const nnodalmass_init = '0';
let column_string_kombitabelle: string;
let typs_string_kombitabelle: string;
let coltext_lf = 'Lf';

const nkombiSpalten_init = '2'; // immer 1 mehr als nlastfaelle_init
const nnodedisps_init = '0';
const dyn_neigv_init = '1';
const nkoppelfedern_init = '0';

let width_lager = 175; // /window.devicePixelRatio;
let width_def_d2beam = 400;

column_string_kombitabelle = '["' + msg('Kombi') + '", "' + msg('Kommentar') + '"';
for (let i = 1; i <= Number(nlastfaelle_init); i++) {
  column_string_kombitabelle = column_string_kombitabelle + ', "Lf ' + i + '"';
}
column_string_kombitabelle = column_string_kombitabelle + ']';

let column_string_bautabelle = '["' + msg('Phase') + '", "' + msg('Bezeichnung') + '"';
for (let i = 1; i <= Number(nlastfaelle_init); i++) {
  column_string_bautabelle = column_string_bautabelle + ', "Lf ' + i + '"';
}
column_string_bautabelle = column_string_bautabelle + ']';

typs_string_kombitabelle = '["-", "text"';
for (let i = 1; i <= Number(nlastfaelle_init); i++) {
  typs_string_kombitabelle = typs_string_kombitabelle + ', "number"';
}
typs_string_kombitabelle = typs_string_kombitabelle + ']';


//########################################################################################################################
let theFooter = '2D structural analysis of frames and trusses, v4.19.12, 31-Dec-2026, ';
//########################################################################################################################

let hostname = window.location.hostname;

// Einführungsvideos: Button im Tab Haupt ausblendbar (Einstellung im Tab ꔷꔷꔷ)
const INTRO_VIDEO_HIDDEN_KEY = 'd2beam_intro_video_hidden';
const INTRO_VIDEO_HINT_KEY = 'd2beam_intro_video_hint_shown';

function storage_get(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function storage_set(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch { /* Speicher gesperrt: Einstellung gilt nur bis zum Neuladen */ }
}

@localized()
@customElement('dr-haupt')
export class drHaupt extends LitElement {

  @state() private introVideoHidden = storage_get(INTRO_VIDEO_HIDDEN_KEY) === '1';
  @state() private willkommenHidden = willkommen_ist_ausgeblendet();

  // Checkbox im Tab ꔷꔷꔷ: Willkommensdialog beim Start anzeigen
  private _change_willkommen_visible(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    this.willkommenHidden = !checked;
    willkommen_ausblenden(!checked);
  }

  // über "Zu den Einstellungen" aus dem Willkommensdialog in den Tab ꔷꔷꔷ gekommen
  @state() private vonWillkommen = false;

  private _willkommen_zu_einstellungen() {
    this.vonWillkommen = true;
  }

  private _zurueck_zum_willkommen() {
    this.vonWillkommen = false;
    const shadow = this.shadowRoot;
    if (shadow === null) {
      return;
    }
    const tab_haupt = shadow.getElementById('id_tab_group');
    if (tab_haupt !== null) {
      tab_haupt.click();
    }
    const dlg = shadow.getElementById('id_dialog_willkommen') as drDialogWillkommen | null;
    if (dlg !== null) {
      dlg.wieder_oeffnen();
    }
  }

  // anderer Tab gewählt: Zurück-Button im Tab ꔷꔷꔷ nicht mehr zeigen
  private _tab_gewechselt(e: CustomEvent) {
    if (e.target !== e.currentTarget) {
      return;   // sl-tab-show einer inneren Tab-Gruppe
    }
    if (e.detail.name !== 'tab-einstellungen') {
      this.vonWillkommen = false;
    }
  }

  private _render_zurueck_zum_willkommen() {
    if (!this.vonWillkommen) {
      return '';
    }
    return html`<p><sl-button variant="primary" @click="${this._zurueck_zum_willkommen}">← ${msg('Zurück zum Willkommensdialog')}</sl-button></p>`;
  }

  // im Willkommensdialog "nicht mehr anzeigen" angehakt
  private _willkommen_ausgeblendet() {
    this.willkommenHidden = true;
  }

  // Klick auf den Button im Tab Haupt: beim ersten Mal Hinweis auf die Einstellung im Tab ꔷꔷꔷ
  private async _click_intro_video() {
    if (storage_get(INTRO_VIDEO_HINT_KEY) !== '1') {
      await alertdialog('ok', msg('Die Einführungsvideos sind auch im letzten Tab ꔷꔷꔷ (ganz rechts) zu finden. Dort kann dieser Button im Tab Haupt ausgeblendet werden, wenn er nicht mehr benötigt wird.'));
      storage_set(INTRO_VIDEO_HINT_KEY, '1');
    }
    show_video();
  }

  // Tab ꔷꔷꔷ: Einstellung geändert, aber noch nicht im Browser gespeichert -> Speichern-Button markieren
  @state() private einstellungenGeaendert = false;

  private _einstellung_geaendert(e: Event) {
    const ziel = e.target as HTMLElement | null;
    if (ziel === null) {
      return;
    }
    // diese beiden Checkboxen werden sofort gespeichert
    if (ziel.id === 'id_intro_video_visible' || ziel.id === 'id_willkommen_visible') {
      return;
    }
    this.einstellungenGeaendert = true;
  }

  private _einstellungen_klick(e: Event) {
    const ziel = e.target as HTMLElement | null;
    if (ziel === null) {
      return;
    }
    const button = ziel.closest('button');
    if (button === null) {
      return;
    }
    if (button.id === 'id_cb_saveLocalStorage') {
      this.einstellungenGeaendert = false;
    } else if (button.id === 'id_accent_color_reset') {
      this.einstellungenGeaendert = true;
    }
  }

  private _klasse_speichern(): string {
    if (this.einstellungenGeaendert) {
      return 'speichern_hinweis';
    }
    return '';
  }

  private _render_speichern_hinweis() {
    if (!this.einstellungenGeaendert) {
      return '';
    }
    return html`<br /><span class="speichern_hinweis_text">${msg('Es gibt Änderungen, die noch nicht gespeichert sind.')}</span>`;
  }

  private _change_intro_video_visible(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    this.introVideoHidden = !checked;
    storage_set(INTRO_VIDEO_HIDDEN_KEY, checked ? null : '1');
  }


  static styles = [global_css, css`
  .hinweis_schicht {
    font-size: 0.9rem;
    margin: 0.3rem 0 1rem 0.6rem;
  }

  h3.abschnitt {
    margin: 1.5rem 0 0.5rem 0.75rem;
    font-size: 1.15rem;
  }
  :host {
    display: block;
    height: 100dvh;
  }
  #freetext {
    font-size: 1rem;
    max-width: 100%;
    box-sizing: border-box;
  }
  /* schmale Handys: Tabelle mit Buttons/Auswahlfeldern und Info-Button passt sonst nicht in die Breite */
  @media (max-width: 440px) {
    #querschnittwerte_table { border-spacing: 2px; }
    #querschnittwerte_table td:first-child { font-size: 0.9rem; }
  }
  /* Scroll-Pfeil der Tab-Leiste ragt sonst bei schmalen Fenstern 2px über den Rand
     -> horizontaler und damit auch vertikaler Scrollbalken der ganzen Seite */
  sl-tab-group::part(nav) { overflow: hidden; }

  /* Tab Dynamik nur bei Berechnungsart dynamisch zeigen; das disabled-Attribut setzt der Code
     (berechnungsart_changed, read_daten), Shoelace spiegelt es als Attribut */
  #id_tab_mass[disabled] { display: none; }
  /* Tab Vorverformungen nur bei Theorie II. Ordnung (tabs_sichtbarkeit in haupt_2.ts) */
  #id_tab_vorverformung[disabled] { display: none; }

  /* Tab Kombinationen (Lastfälle, Kombinationen, Bauablauf) nicht bei Einflusslinien */
  #id_tab_kombi[disabled] { display: none; }

  /* Tabs Pro und Tabellen nicht beim kleinsten Funktionsumfang (umfang_sichtbarkeit in haupt_2.ts) */
  #id_tab_pro[disabled],
  #id_tab_tabellen[disabled] { display: none; }

  /* Funktionsumfang: Zeile im Tab Haupt und im Tab ꔷꔷꔷ */
  .umfang_zeile { margin: 0.5rem 0.5rem 0.8rem 0.5rem; max-width: 45rem; }
  .umfang_zusatz { font-size: 0.875rem; }
  button.umfang_aendern {
    padding: 0.2rem 0.4rem;
    border: 0;
    background: transparent;
    font: inherit;
    font-weight: 600;
    color: var(--sl-color-primary-600);
    text-decoration: underline;
    cursor: pointer;
  }

  /* Tab ꔷꔷꔷ: ungespeicherte Änderungen, Rahmen in der Akzentfarbe (Text bleibt bei jeder Farbe lesbar) */
  #id_cb_saveLocalStorage.speichern_hinweis {
    outline: 3px solid var(--sl-color-primary-600);
    outline-offset: 2px;
    font-weight: 700;
  }
  .speichern_hinweis_text {
    display: inline-block;
    margin-top: 0.4rem;
    font-size: 0.875rem;
    color: var(--sl-color-primary-600);
    font-weight: 600;
  }

  @media (prefers-color-scheme: dark) {
      sl-tab::part(base) { color: yellow; font-size: 1rem;}
      sl-tab[active]::part(base) { color: var(--user_accent, #4da3ff); }   /* Akzentfarbe aus Tab ꔷꔷꔷ */
  }

  @media (prefers-color-scheme: light) {
      sl-tab::part(base) { color: var(--sl-color-neutral-600); font-size: 1rem; font-weight: 600;}
      sl-tab[active]::part(base) { color: var(--sl-color-primary-600); }
  }

`];

  constructor() {
    super();
    updateWhenLocaleChanges(this);
    window.addEventListener(UMFANG_EREIGNIS, () => this.requestUpdate());
  }

  // gewählter Funktionsumfang mit Knopf zum Ändern, darunter, was das aktuelle System zusätzlich einblendet
  private _render_umfang() {
    const zusatz = umfang_zusatz_texte();
    return html`<div class="umfang_zeile">
      ${umfang_text()} <button type="button" class="umfang_aendern" @click="${funktionsumfang_waehlen}">${msg('ändern')}</button>
      ${zusatz.length === 0 ? '' : html`<div class="umfang_zusatz">${msg('Für dieses System zusätzlich eingeblendet:')}
        ${zusatz.map((zeile) => html`<br />${zeile}`)}</div>`}
    </div>`;
  }

  async firstUpdated() {
    console.log("fertig drHaupt")
    init_haupt3();
    this._tab_leiste_fixieren();
    // Hilfetexte (Hover/langes Drücken) für Neu/Einlesen/Speichern
    const el_toolbar = this.shadowRoot?.getElementById('id_file_toolbar');
    if (el_toolbar) enableTouchHints(el_toolbar);
    // Ausgabe: Erläuterung der Spaltenüberschriften (title) bei langem Drücken bzw. Überfahren
    const el_results = this.shadowRoot?.getElementById('id_results');
    if (el_results) enableTouchHints(el_results, 'th[title],th[data-hint],th[data-hint-title]', false);
  }

  // Tab-Leiste der Haupt-Tab-Gruppe bleibt beim Scrollen des Tab-Inhalts oben sichtbar.
  // Der Nav-Container hat in Shoelace kein eigenes ::part, deshalb Style direkt in den Shadow Root.
  private _tab_leiste_fixieren() {
    const gruppe = this.shadowRoot?.getElementById('id_sl_tab_group');
    const root = gruppe?.shadowRoot;
    if (!root) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      .tab-group--top .tab-group__nav-container {
        position: sticky;
        top: 0;
        z-index: 100;
        background-color: #f5f5f5;
      }
      @media (prefers-color-scheme: dark) {
        .tab-group--top .tab-group__nav-container { background-color: rgb(64, 64, 64); }
      }
    `);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }

  render() {
    return html`

      <sl-tab-group id="id_sl_tab_group" @sl-tab-show="${this._tab_gewechselt}">
      <sl-tab id="id_tab_group" slot="nav" panel="tab-haupt">${msg('Haupt')}</sl-tab>
      <sl-tab id="id_panel_CAD" slot="nav" panel="tab-cad">${msg('System')}</sl-tab>
      <sl-tab id="id_panel_grafik" slot="nav" panel="tab-grafik">${msg('Ergebnisse')}</sl-tab>
      <sl-tab id="id_tab_quer" slot="nav" panel="tab-querschnitte">${msg('Querschnitte')}</sl-tab>
      <sl-tab id="id_tab_vorverformung" slot="nav" panel="tab-schiefstellung" disabled>${msg('Vorverformungen')}</sl-tab>
      <sl-tab id="id_tab_kombi" slot="nav" panel="tab-kombinationen">${msg('Kombinationen')}</sl-tab>
      <sl-tab slot="nav" panel="tab-ergebnisse">${msg('Ausdruck')}</sl-tab>
      <sl-tab id="id_tab_mass" slot="nav" panel="tab-mass" disabled>${msg('Dynamik')}</sl-tab>
      <sl-tab id="id_tab_pro" slot="nav" panel="tab-pro">Pro</sl-tab>
      <sl-tab slot="nav" panel="tab-info">Info</sl-tab>
      <sl-tab id="id_tab_tabellen" slot="nav" panel="tab-tabellen">${msg('Tabellen')}</sl-tab>
      <sl-tab slot="nav" panel="tab-einstellungen">ꔷꔷꔷ</sl-tab>

      <!--------------------------------------------------------------------------------------->

      <sl-tab-panel name="tab-haupt">

        <tastatur-hinweis></tastatur-hinweis>

        ${this.introVideoHidden ? '' : html`
        <p>
         <sl-button id="intro_video" value="video" variant="primary"  outline @click="${this._click_intro_video}" style='width:20rem;color:"DodgerBlue";'><b>${msg('zeige Einführungsvideos')}</b></sl-button>
        </p>`}

        <p>&nbsp;&nbsp;${msg('aktueller Dateiname:')}&nbsp;<span id="id_current_filename"> </span><br />
        </p>
        <div id="id_file_toolbar" class="file_toolbar">
          <button type="button" id="clear" class="btn_file" @click="${button_neue_eingabe}"
            title="${msg('neue Eingabe beginnen')}" aria-label="${msg('neue Eingabe beginnen')}">
            <svg width="1.4rem" height="1.4rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>
              <path d="M14 3v5h5"/>
              <path d="M12 11v6M9 14h6"/>
            </svg>
          </button>
          <button type="button" id="readFile" class="btn_file"
            title="${msg('Objektdaten einlesen')}" aria-label="${msg('Objektdaten einlesen')}">
            <svg width="1.4rem" height="1.4rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 14l1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
          <button type="button" id="saveFile" class="btn_file"
            title="${msg('Objektdaten speichern')}" aria-label="${msg('Objektdaten speichern')}">
            <svg width="1.4rem" height="1.4rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>
              <path d="M7 3v5h8V3"/>
              <rect x="7" y="13" width="10" height="8" rx="1"/>
            </svg>
          </button>
        </div>

        <hr />

        <p><span id="lab_freier_text" title="${msg('Der eingegebene Text wird auch für die pdf-Ergebnisdatei verwendet')}">${msg('Projekt (freier Text mit HTML Formatierung für fett):')}</span><br>
          <textarea id="freetext" name="freetext" rows="3" cols="50" placeholder="${msg('<b>Hausübung A1, SS 2025</b>\nBearbeitet von: Melis Muster')}" title="${msg('Buchstaben in Fett durch <b> und </b> einrahmen, Zeilenumbruch mit Return-Taste')}"></textarea>
        </p>

        <br />

        <div id="id_umfang_haupt"><b>&nbsp;&nbsp;${msg('Aktuell gewählter Funktionsumfang der App:')}</b>${this._render_umfang()}</div>

        <table id="querschnittwerte_table">
          <tbody>
          <tr id="id_zeile_stadyn">
              <td>&nbsp;&nbsp; ${msg('Berechnungsart:')}</td>
              <td>
                <select @change="${berechnungsart_changed}" name="stadyn" id="id_stadyn" style="min-width:100%;">
                  <option value="0" selected>${msg('statisch')}</option>
                  <option value="1">${msg('dynamisch (modal)')}</option>
                  <option value="2">${msg('statisch + Erdbeben')}</option>
                  <option value="3">${msg('dynamisch (Zeitintegration)')}</option>
                  <option value="4">${msg('Einflusslinien')}</option>
                </select>
              </td>
              <td></td>
            </tr>
            <tr id="id_zeile_THIIO">
              <td>&nbsp;&nbsp; ${msg('Berechnung nach:')}</td>
              <td>
                <select name="THIIO" id="id_THIIO" style="min-width:100%;" @change=${() => { tabs_sichtbarkeit(); berechnungErforderlich() }}>
                  <option value="0" selected>${msg('Th. I. Ordnung')}</option>
                  <option value="1">${msg('Th. II. Ordnung')}</option>
                </select>
              </td>
              <td></td>
            </tr>


            <tr id="id_zeile_matprop">
              <td title="${msg("Option 'nichtlinear' für Fachwerkstäbe nur Zug bzw. nur Druck, nichtlineare Federkennlinien und Federn oder Lager, die ausfallen; gerechnet werden dann nur Kombinationen")}">&nbsp;&nbsp; ${msg('Materialeigenschaften:')}</td>
              <td>
                <select name="matprop" id="id_matprop" style="min-width:100%;" @change=${() => berechnungErforderlich()}>
                  <option value="0" selected>${msg('linear')}</option>
                  <option value="1">${msg('nichtlinear')}</option>
                </select>
              </td>
              <td>
                  <button class="btn_small" @click="${info_Materialeigenschaften}">
                  <svg fill="#000000" width="1rem" height="1rem" viewBox="0 0 1920 1920" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M1229.93 594.767c36.644 37.975 50.015 91.328 43.72 142.909-9.128 74.877-30.737 144.983-56.093 215.657-27.129 75.623-54.66 151.09-82.332 226.512-44.263 120.685-88.874 241.237-132.65 362.1-10.877 30.018-18.635 62.072-21.732 93.784-3.376 34.532 21.462 51.526 52.648 36.203 24.977-12.278 49.288-28.992 68.845-48.768 31.952-32.31 63.766-64.776 94.805-97.98 15.515-16.605 30.86-33.397 45.912-50.438 11.993-13.583 24.318-34.02 40.779-42.28 31.17-15.642 55.226 22.846 49.582 49.794-5.39 25.773-23.135 48.383-39.462 68.957l-1.123 1.416a1559.53 1559.53 0 0 0-4.43 5.6c-54.87 69.795-115.043 137.088-183.307 193.977-67.103 55.77-141.607 103.216-223.428 133.98-26.65 10.016-53.957 18.253-81.713 24.563-53.585 12.192-112.798 11.283-167.56 3.333-40.151-5.828-76.246-31.44-93.264-68.707-29.544-64.698-8.98-144.595 6.295-210.45 18.712-80.625 46.8-157.388 75.493-234.619l2.18-5.867 1.092-2.934 2.182-5.87 2.182-5.873c33.254-89.517 67.436-178.676 101.727-267.797 31.294-81.296 62.72-162.537 93.69-243.95 2.364-6.216 5.004-12.389 7.669-18.558l1-2.313c6.835-15.806 13.631-31.617 16.176-48.092 6.109-39.537-22.406-74.738-61.985-51.947-68.42 39.4-119.656 97.992-170.437 156.944l-6.175 7.17c-15.78 18.323-31.582 36.607-47.908 54.286-16.089 17.43-35.243 39.04-62.907 19.07-29.521-21.308-20.765-48.637-3.987-71.785 93.18-128.58 205.056-248.86 350.86-316.783 60.932-28.386 146.113-57.285 225.882-58.233 59.802-.707 116.561 14.29 157.774 56.99Zm92.038-579.94c76.703 29.846 118.04 96.533 118.032 190.417-.008 169.189-182.758 284.908-335.53 212.455-78.956-37.446-117.358-126.202-98.219-227.002 26.494-139.598 183.78-227.203 315.717-175.87Z"
        fill-rule="evenodd" />
    </svg>
                  </button>
              </td>
            </tr>
            <tr id="id_zeile_bauzustaende">
              <td title="${msg('Bauphasen nacheinander rechnen (Stäbe, Lager und Gelenke ein- und ausbauen), wahlweise mit Kriechen und Schwinden nach EC 2. Bei „nein“ ist der Bauablauf im Tab Kombinationen ausgeblendet.')}">&nbsp;&nbsp; ${msg('Bauzustände berücksichtigen:')}</td>
              <td>
                <select name="bauzustaende" id="id_bauzustaende" style="min-width:100%;" @change=${bauzustaende_changed}>
                  <option value="0" selected>${msg('nein')}</option>
                  <option value="1">${msg('ja, ohne Kriechen und Schwinden')}</option>
                  <option value="2">${msg('ja, mit Kriechen und Schwinden')}</option>
                </select>
              </td>
              <td></td>
            </tr>

            <tr>
              <td>
               &nbsp;
              </td>
            </tr>

            <!-- nur bei Einflusslinien (tabs_sichtbarkeit): Lasten für die Auswertung, einfluss_lasten.ts -->
            <tr id="id_zeile_einfluss_q" hidden>
              <td title="${msg('steht für max nur auf den positiven, für min nur auf den negativen Bereichen der Einflusslinie, leer = keine')}">&nbsp;&nbsp; ${msg('Gleichlast q [kN/m]:')}</td>
              <td><input type="number" step="any" min="0" id="id_einfluss_q" class="feld_einfluss" @change=${() => berechnungErforderlich()} /></td>
              <td></td>
            </tr>
            <tr id="id_zeile_einfluss_bezug" hidden>
              <td title="${msg('nur bei schrägen und lotrechten Stäben ein Unterschied; bei Last senkrecht zum Stab gilt immer die Stablänge')}">&nbsp;&nbsp; ${msg('Gleichlast bezogen auf:')}</td>
              <td>
                <select id="id_einfluss_bezug" style="min-width:100%;" @change=${() => berechnungErforderlich()}>
                  <option value="projektion" selected>${msg('Grundriss bzw. Höhe')}</option>
                  <option value="stab">${msg('Stablänge')}</option>
                </select>
              </td>
              <td></td>
            </tr>
            <tr id="id_zeile_einfluss_F" hidden>
              <td title="${msg('Lasten von links nach rechts, getrennt durch Semikolon, leer = kein Lastzug')}">&nbsp;&nbsp; ${msg('Lastzug, Lasten F [kN]:')}</td>
              <td><input type="text" id="id_einfluss_F" class="feld_einfluss" placeholder="100; 100; 50" @input=${filter_zahlenliste} @change=${() => berechnungErforderlich()} /></td>
              <td></td>
            </tr>
            <tr id="id_zeile_einfluss_abstand" hidden>
              <td title="${msg('Abstände zwischen den Lasten, einer weniger als Lasten, getrennt durch Semikolon')}">&nbsp;&nbsp; ${msg('Lastzug, Abstände [m]:')}</td>
              <td><input type="text" id="id_einfluss_abstand" class="feld_einfluss" placeholder="1,2; 3" @input=${filter_zahlenliste} @change=${() => berechnungErforderlich()} /></td>
              <td></td>
            </tr>
            <tr id="id_zeile_einfluss_umkehren" hidden>
              <td></td>
              <td><sl-checkbox checked id="id_einfluss_umkehren" @sl-change=${() => berechnungErforderlich()}>${msg('auch umgekehrte Reihenfolge')}</sl-checkbox></td>
              <td></td>
            </tr>

            <tr>
              <td></td>
              <td>
                <sl-button id="id_check" value="check" @click="${button_eingabe_ueberpruefen}" style="min-width:100%;">${msg('Eingabe prüfen')}</sl-button>
              </td>
            </tr>
            <tr>
              <td id="id_sanduhr_ort"></td>
              <td>
                <sl-button id="rechnen" value="Rechnen" @click="${calculate}" style="min-width:100%;">${msg('Rechnen')}</sl-button>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="output_container">
          <div id="output" tabindex="0" @keydown=${output_taste}></div>
        </div>

        <dr-dialog_neue_eingabe id="id_dialog_neue_eingabe"></dr-dialog_neue_eingabe>

        <div id="id_container" class="footer" >${theFooter}
          <a href="https://statikverstehen.de">&#169; statikverstehen.de</a>
          , ${hostname}
        </div>

      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-cad" id="id_tab-cad">
        <div id="id_cad" style=" background-color:#ffffff;margin:0;padding:0;position:relative;top:0;cursor:none;overflow:hidden;">
          <div id="id_cad_group" style="cursor: pointer"></div>
          <button id="id_button_pan_cad">Pan</button>

          <dr-my_drawer class="class-my-drawer" >
          </dr-my_drawer>

          <div id="artboard_cad" style="margin:0;padding:0;z-index:100"></div>
          <div id="svg_artboard_cad" style="margin:0;padding:0;display:none"></div>

        </div>

        <dr-dialog_lager id="id_dialog_lager"></dr-dialog_lager>
        <dr-dialog_knoten id="id_dialog_knoten"></dr-dialog_knoten>
        <dr-dialog_knotenlast id="id_dialog_knotenlast"></dr-dialog_knotenlast>
        <dr-dialog_elementlasten id="id_dialog_elementlast"></dr-dialog_elementlasten>
        <dr-dialog_knotenmasse id="id_dialog_knotenmasse"></dr-dialog_knotenmasse>
        <dr-dialog_stab_eigenschaften id="id_dialog_stab_eigenschaften"></dr-dialog_stab_eigenschaften>
        <dr-dialog_einstellungen id="id_dialog_einstellungen"></dr-dialog_einstellungen>
        <dr-dialog_einflusslinie id="id_dialog_einflusslinie"></dr-dialog_einflusslinie>
        <dr-dialog_messen id="id_dialog_messen"></dr-dialog_messen>
        <dr-dialog_bemassung id="id_dialog_bemassung"></dr-dialog_bemassung>
        <dr-dialog_knotenverformung id="id_dialog_knotenverformung"></dr-dialog_knotenverformung>
        <dr-dialog_kopieren id="id_dialog_kopieren"></dr-dialog_kopieren>
        <dr-dialog_selekt_typ id="id_dialog_selekt_typ"></dr-dialog_selekt_typ>
        <dr-dialog_edit_selected_elementlasten id="id_dialog_edit_selected_elementlasten_typ"></dr-dialog_edit_selected_elementlasten>
        <dr-dialog_edit_selected_staebe id="id_dialog_edit_selected_staebe"></dr-dialog_edit_selected_staebe>

      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-grafik"  id="id_tab-grafik">
        <div id="id_grafik" style=" background-color:#ffffff;margin:0;padding:0;position:relative;top:0;overflow:hidden;">
          <div id="id_grafik_oben">
          <dr-control-panel id="id_control_panel" ohne_bau></dr-control-panel>
          <!-- bis zum ersten Rechnen ohne Inhalt: ausgeblendet, init_grafik() blendet ein -->
          <div id="id_grafik_group" style="display:none">
            <div id="id_div_select_lc">
              <select id="id_select_loadcase" on></select>
              <button id="id_button_copy_svg">Export</button>
            </div>
            <!-- nur bei Einflusslinien: Richtung der wandernden Last, grafik.ts -->
            <div id="id_div_select_lastrichtung" style="display:none" title="${msg('Richtung der wandernden Last 1, für die die Einflusslinie gezeichnet wird')}">
              <select id="id_select_lastrichtung">
                <option value="vertikal" selected>${msg('Last vertikal')}</option>
                <option value="horizontal">${msg('Last horizontal')}</option>
                <option value="senkrecht">${msg('Last senkrecht zum Stab')}</option>
              </select>
              <!-- Laststellung, nur mit Gleichlast oder Lastzug; die Texte für max und min setzt grafik.ts -->
              <select id="id_select_laststellung" style="display:none" title="${msg('Laststellung im Bild: wandernde Last 1 oder die ungünstigste Stellung von Gleichlast und Lastzug')}">
                <option value="0" selected>${msg('Last 1')}</option>
                <option value="1"></option>
                <option value="-1"></option>
              </select>
              <button id="id_button_wanderlast" title="${msg('Die Last 1 fährt über das System. Du siehst dabei die Zustandslinie, und die Einflusslinie wächst Punkt für Punkt.')}">${msg('Wandernde Last')}</button>
            </div>
            <div id="id_div_select_eigv">
              <select id="id_select_eigenvalue" on></select>
            </div>
            <div id="id_div_select_dyn_eigv">
              <select id="id_select_dyn_eigenvalue" on></select>
            </div>
          </div>
          </div>
          <!-- Tempo der animierten Eigenform, verschiebbar am Griff, grafik.ts tempo_box_platzieren() -->
          <div id="id_div_eigenform_tempo" style="display:none" title="${msg('Geschwindigkeit der animierten Eigenform: ganz links steht sie, ganz rechts schwingt sie in Echtzeit mit der Eigenfrequenz')}">
            <span class="cad_box_griff" id="id_griff_eigenform_tempo">⠿</span>
            <input type="range" id="id_range_eigenform_tempo" min="0" max="1000" step="1" value="500">
            <span id="id_text_eigenform_tempo"></span>
          </div>
          <button id="id_button_zurueck_grafik">Fullscreen</button>
          <button id="id_button_pan_grafik">Pan</button>
          <!-- Last-Verformungs-Kurve der gewählten Kombination (Laststeigerung), grafik.ts kurve_grafik_aktualisieren() -->
          <div id="id_kurve_grafik" style="display:none"></div>
          <!-- Legende der Federzustände (plastisch, nichtlinearer Ast, ausgefallen), grafik.ts draw_federzustaende() -->
          <div id="id_legende_federn" style="display:none"></div>

          <div id="artboard" style="margin:0;padding:0;background-color:#ffffff;min-height:80vh;overflow:hidden;"></div>
          <div id="svg_artboard" style="margin:0;padding:0;display:none"></div>
        </div>
      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->

      <sl-tab-panel id="id_tab_querschnitt" name="tab-querschnitte">


        <p id="id_block_norm_schicht" title=${msg('Bezeichnungen und Werte für Beton und Betonstahl (Schichtenstab). Unabhängig von der Sprache wählbar, wird in der Datei gespeichert. Vorhandene Querschnitte und Bewehrungssätze behalten ihre Werte.')}>
          &nbsp;&nbsp;${msg('Norm für Beton und Betonstahl')}:
          <select id="id_norm_schicht" @change=${(e: Event) => set_norm_id((e.target as HTMLSelectElement).value)}>
            ${NORMEN.map((n) => html`<option value=${n.id}>${n.name}</option>`)}
          </select>
        </p>

        <h3 class="abschnitt">${msg('Querschnitte')}</h3>
        <p>
          &nbsp;&nbsp;
          <sl-button id="open-dialog_rechteck" @click="${click_neuer_querschnitt_rechteck}">${msg('neuer Querschnitt')}</sl-button>
          <sl-button id="open-dialog_schicht" @click="${click_neuer_schichtquerschnitt}">${msg('neuer Schichtenquerschnitt')}</sl-button>
        </p>
        <p id="id_hinweis_schicht" class="hinweis_schicht">${msg('Schichtenquerschnitte funktionieren nur mit Bernoulli-Stäben. Du brauchst sie für gerissenen Beton, nichtlineares Material und Vouten.')}</p>
        <sl-tree class="custom-icons">

          <sl-tree-item id="id_tree_LQ" expanded>
            ${msg('Linear elastisch Querschnittswerte')}
          </sl-tree-item>

          <sl-tree-item id="id_tree_SQ" class="nur_schicht" style="display:none" expanded>
            ${msg('Schichtenquerschnitte')}
          </sl-tree-item>

        </sl-tree>

        <div id="id_block_bewehrung">
          <h3 class="abschnitt">${msg('Bewehrungssätze')}</h3>
          <p>
            &nbsp;&nbsp;
            <sl-button @click="${click_neuer_bewehrungssatz}" title=${msg('Bewehrungslagen für Bernoulli-Stäbe mit Schichtenquerschnitt und für Timoshenko- und Rubin-Stäbe (dort ideelle Querschnittswerte), werden später wie Streckenlasten auf Stäbe gelegt')}>${msg('neuer Bewehrungssatz')}</sl-button>
          </p>
          <sl-tree id="id_liste_bewehrung"></sl-tree>
        </div>
        <div id="id_block_spannglieder">
          <h3 class="abschnitt">${msg('Spannglieder')}</h3>
          <p class="hinweis_sg">&nbsp;&nbsp;${msg('Neues Spannglied: Timoshenko-Stäbe oder Bernoulli-Stäbe mit Schichtenquerschnitt auf einer Geraden selektieren, „Selektierte Stäbe editieren“, „Spannglied anlegen“.')}</p>
          <sl-tree id="id_liste_spannglied"></sl-tree>
        </div>

        <div id="id_block_federn">
          <h3 class="abschnitt">${msg('Federn')}</h3>
          <dr-federkennlinien id="id_federkennlinien"></dr-federkennlinien>
        </div>

        <dr-rechteckquerschnitt id="id_dialog_rechteck"></dr-rechteckquerschnitt>
        <dr-dialog-schichtquerschnitt id="id_dialog_schichtquerschnitt"></dr-dialog-schichtquerschnitt>
        <dr-dialog-bewehrungssatz id="id_dialog_bewehrungssatz"></dr-dialog-bewehrungssatz>
      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->


      <!--------------------------------------------------------------------------------------->

      <sl-tab-panel name="tab-tabellen">

      <h2>&nbsp;&nbsp;&nbsp;${msg('Hier nichts eintragen, Änderungen werden nicht berücksichtigt, nur zur Info')}</h2>

        <table>
          <tbody>
            <tr>
              <td>
                <p>
                  <b>Knotenkoordinaten und Lager</b><br /><br />
                  1 = starre Lagerung<br />
                  0 oder leere Zelle = frei beweglich<br />
                  > 1 = Federsteifigkeit in kN/m bzw. kNm/rad<br />
                  <br />
                  Drehung des Knotens (Lagers) im Gegenuhrzeigersinn positiv<br /><br />
                </p>
                <p>
                  Anzahl Knoten:
                  <dr-button-pm disabled id="id_button_nnodes" nel="${nnodes_init}" inputid="nnodes"></dr-button-pm>
                </p>
              </td>
              <td>
                <img
                  src="/assets/gedrehtes_lager.png"
                  name="gedrehtes_lager"
                  title="gedrehtes Lager"
                  style="max-width:80%; width:${width_lager}px; height:auto; border:0px; margin: auto; display: block;"
                />
              </td>
            </tr>
            <tr>
              <td colspan="2">
                <dr-tabelle
                  id="id_knoten_tabelle"
                  nzeilen="${nnodes_init}"
                  nspalten="6"
                  columns='["No", "x [m]", "z [m]", "L<sub>x</sub><br>(kN/m)", "L<sub>z</sub><br>(kN/m)", "L<sub>φ</sub><br>(kNm/rad)", "Winkel [°]"]'
                  colwidth='["4","5","5","5","5","5","5"]'
                ></dr-tabelle>
              </td>
            </tr>
          </tbody>
        </table>

        <p><br /><b>Knotenverformungen</b><br /></p>
        <p>zum Beispiel für Stützensenkungen</p>
        <p>
          Die Richtungen stimmen mit den Richtungen des zugehörigen gedrehten Lagerknotens überein.
          <br />
          Es sind nur in den Tabellenzellen Werte einzugeben, für die definierte Verformungen gewünscht werden.<br />
          Die Zahl 0 entspricht einer starren Lagerung!
        </p>
        <p>
          Anzahl Knoten mit<br />vorgebenenen Verformungen:
          <dr-button-pm disabled id="id_button_nnodedisps" nel="${nnodedisps_init}" inputid="nnodedisps"></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_nnodedisps_tabelle"
          nzeilen="${nnodedisps_init}"
          nspalten="5"
          columns='["No", "Knoten", "Lastfall", "u<sub>x&prime;0</sub> [mm]", "u<sub>z&prime;0</sub> [mm]", "φ<sub>0</sub> [mrad]"]'
        ></dr-tabelle>

        <!--                                                   E l e m e n t e -->
        <p><b>Elemente</b> <br /></p>
        <p>
        <img  src="/assets/def_d2beam.png"
                  name="Definition_d2beam"
                  title="Definition Stabelement d2beam"
                  style="max-width:80%; width:${width_def_d2beam}px; height:auto; border:0px; margin: left; display: block;"
                />
                Timoshenko Stabelement d2beam, Typ 0
        </p>
        <p>
          a = Element<b>a</b>nfang <br />
          e = Element<b>e</b>nde<br />
        </p>
        <p>
          Typ = Elementtyp<br />
          0 = Timoshenko Element mit konstantem Querschnitt, nichts oder 0 eingeben<br />
          1 = Fachwerkstab Zug + Druck, 2 = nur Zug, 3 = nur Druck<br />
          4–7 = Bernoulli-Stab 1–4, w kubisch, Grad 4, 5 und 6
        </p>
        <p>
          N = Normalkraftgelenk, V = Querkraftgelenk, M = Momentengelenk,<br />
          für ein Gelenk ist jeweils eine 1 einzugeben
        </p>
        <p>
          nod a = globale Knotennummer am Elementanfang <br />
          nod e = globale Knotennummer am Elementende
        </p>
        <p>
          starr a = starres Stabende am Elementanfang in Meter<br />
          starr e = starres Stabende am Elementende in Meter
        </p>
        <p>
          k<sub>0</sub> = Bettung nach Winkler in kN/m²<br />
          k<sub>1</sub> = Schubbettung (Zwei-Parameter-Modell) in kN
        </p>
        <p>
          <sl-checkbox checked id="id_gelenke_anzeigen">Spalten für Gelenke anzeigen</sl-checkbox>
          <br /><br />
          <sl-checkbox checked id="id_starre_enden_anzeigen">Spalten für starre Enden anzeigen</sl-checkbox>
          <br /><br />
          <sl-checkbox checked id="id_bettung_anzeigen">Spalten für Bettung anzeigen</sl-checkbox>
          <br />
        </p>
        <p>
          Anzahl Elemente:

          <dr-button-pm disabled id="id_button_nelem" nel="${nelem_init}" inputid="nelem"></dr-button-pm>
        </p>

        <table>
          <tbody>
            <tr>
              <td style="background-color:lightgray;">&nbsp;</td>
              <td>
              <dr-tabelle
                id="id_element_tabelle"
                nzeilen="${nelem_init}"
                nspalten="14"
                columns='["No", "Querschnitt", "Typ", "nod a", "nod e", "N<sub>a</sub>", "V<sub>a</sub>", "M<sub>a</sub>", "N<sub>e</sub>", "V<sub>e</sub>", "M<sub>e</sub>", "starr a<br>[m]", "starr e<br>[m]","k<sub>0</sub><br>[kN/m²]","k<sub>1</sub><br>[kN]"]'
                typs='["-", "select", "number", "number", "number", "number", "number", "number", "number", "number", "number", "number", "number", "number", "number"]'
                colwidth='["4","8","2","3","3","2","2","2","2","2","2","3","3","4","4"]'
              ></dr-tabelle>
              </td>
              <td style="background-color:lightgray;">&nbsp;</td>
              </tr>
          </tbody>
        </table>


        <p><br /><b>Koppelfedern</b><br /></p>

        <p>
          Anzahl Koppelfedern:

          <dr-button-pm disabled id="id_button_nkoppelfedern" nel="${nkoppelfedern_init}" inputid="nkoppelfedern"></dr-button-pm>
        </p>

        <dr-tabelle
                  id="id_koppelfedern_tabelle"
                  nzeilen="${nkoppelfedern_init}"
                  nspalten="9"
                  columns='["No", "nod a", "nod e", "k<sub>x</sub><br>[kN/m]", "f<sub>x.plast</sub><br>[kN]", "k<sub>z</sub><br>[kN/m]", "f<sub>z.plast</sub><br>[kN]", "k<sub>φ</sub><br>[kNm/rad]", "m<sub>φ.plast</sub><br>[kNm]", "Winkel<br>[°]"  ]'
                  colwidth='["4","3","3","5","5","5","5","5","5","5"]'
                  typs='["-", "number", "number", "text", "text", "text", "text", "text", "text"]'
        ></dr-tabelle>

        <!--                                                   K n o t e n l a s t e n -->

        <p><b>Knotenlasten</b><br /><br /></p>
        <p>
          Anzahl Knotenlasten:

          <dr-button-pm disabled id="id_button_nnodalloads" nel="${nnodalloads_init}" inputid="nnodalloads"></dr-button-pm>
          <br /><br />
        </p>
        <dr-tabelle
          id="id_knotenlasten_tabelle"
          nzeilen="${nnodalloads_init}"
          nspalten="5"
          columns='["No", "Knoten", "Lastfall", "P<sub>x</sub> [kN]", "P<sub>z</sub> [kN]", "M<sub>y</sub> [kNm]"]'
        ></dr-tabelle>

         <!--                                                   E l e m e n t l a s t e n -->

        <p>
          <b>Eingabe der Streckenlasten</b><br /><br />
          Lastarten<br /><br />
          0 = Trapezstreckenlast senkrecht auf Stab<br />
          1 = Trapezstreckenlast in globaler z-Richtung<br />
          2 = Trapezstreckenlast in globaler z-Richtung, Projektion<br />
          3 = Trapezstreckenlast in globaler x-Richtung<br />
          4 = Trapezstreckenlast in globaler x-Richtung, Projektion<br />
        </p>
        <p>
          p<sub>a</sub> = Streckenlast am Stabanfang<br />
          p<sub>e</sub> = Streckenlast am Stabende
        </p>
        <p>
          Anzahl Streckenlasten:
          <dr-button-pm disabled
            id="id_button_nstreckenlasten"
            nel="${nstreckenlasten_init}"
            inputid="nelemloads"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>
        <dr-tabelle
          id="id_streckenlasten_tabelle"
          nzeilen="${nstreckenlasten_init}"
          nspalten="5"
          columns='["No", "Element", "Lastfall", "Art", "p<sub>a</sub><br> [kN/m]", "p<sub>e</sub><br> [kN/m]"]'
        ></dr-tabelle>

        <p>
          <br />
          <b>Eingabe der Einzellasten</b><br /><br />
          Einzellast P wirkt senkrecht auf Stab!<br />
        </p>
        <p>
          <br />
          Anzahl Einzellasten:
          <dr-button-pm disabled
            id="id_button_neinzellasten"
            nel="${neinzellasten_init}"
            inputid="nelemloads"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_einzellasten_tabelle"
          nzeilen="${neinzellasten_init}"
          nspalten="5"
          columns='["No", "Element", "Lastfall", "x [m]", "P [kN]", "M [kNm]"]'
        ></dr-tabelle>

        <p>
          <br />
          <b>Eingabe der Temperaturlasten</b><br /><br />
          T<sub>u</sub> Temperatur Unterseite (gestrichelte Faser)<br />
          T<sub>o</sub> Temperatur Oberseite<br />
        </p>
        <p>
          Anzahl Temperaturlasten:
          <dr-button-pm disabled
            id="id_button_ntemperaturlasten"
            nel="${ntemperaturlasten_init}"
            inputid="nelemloads"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_temperaturlasten_tabelle"
          nzeilen="${ntemperaturlasten_init}"
          nspalten="4"
          columns='["No", "Element", "Lastfall", "T<sub>u</sub> [°]", "T<sub>o</sub> [°]"]'
        ></dr-tabelle>
        <!-- neu -->

        <p>
          <br />
          <b>Eingabe der zentrischen Vorspannung</b><br /><br />
        </p>
        <p>
          Anzahl der Vorspannungen:
          <dr-button-pm disabled
            id="id_button_nvorspannungen"
            nel="${nvorspannungen_init}"
            inputid="nvorspannungen"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_vorspannungen_tabelle"
          nzeilen="${nvorspannungen_init}"
          nspalten="3"
          columns='["No", "Element", "Lastfall", "&sigma;<sub>v</sub> [N/mm²]"]'
        ></dr-tabelle>
        <!-- neu -->

        <p>
          <br />
          <b>Eingabe der Spannschlösser</b><br /><br />
        </p>
        <p>
          Anzahl Spannschlösser:
          <dr-button-pm disabled
            id="id_button_nspannschloesser"
            nel="${nspannschloesser_init}"
            inputid="nspannschloesser"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_spannschloesser_tabelle"
          nzeilen="${nspannschloesser_init}"
          nspalten="3"
          columns='["No", "Element", "Lastfall", "&Delta;s [mm]"]'
        ></dr-tabelle>

        <p>
          <br />
          <b>Eingabe der Unstetigkeiten</b><br /><br />
        </p>
        <p>
          Anzahl Unstetigkeiten:
          <dr-button-pm disabled
            id="id_button_nversetzungen"
            nel="${nversetzungen_init}"
            inputid="nversetzungen"
            @change=${() => berechnungErforderlich()}
          ></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_versetzungen_tabelle"
          nzeilen="${nversetzungen_init}"
          nspalten="6"
          columns='["No", "Element", "Lastfall", "x [m]", "&Delta;u [mm]", "&Delta;w [mm]", "&Delta;&phi; [mrad]"]'
        ></dr-tabelle>


        <p>
          <br />
          <b>Stabvorverfomungen</b>
        </p>
        <p>
          w<sub>0a</sub> = Vorverformung am Stabanfang, senkrecht zur Stabachse<br />
          w<sub>0e</sub> = Vorverformung am Stabende, senkrecht zur Stabachse<br />
          w<sub>0m</sub> = Stich in Stabmitte, w<sub>0m,gesamt</sub> =w<sub>0m</sub>
          +(w<sub>0a</sub>+w<sub>0e</sub>)/2  &nbsp;(nicht bei Fachwerk)
        </p>

        <p>
          Anzahl Stabvorverformungen:
          <dr-button-pm disabled id="id_button_nstabvorverformungen" nel="${nstabvorverfomungen_init}" inputid="nstabvorverformungen"></dr-button-pm>
        </p>
        <dr-tabelle
          id="id_stabvorverfomungen_tabelle"
          nzeilen="${nstabvorverfomungen_init}"
          nspalten="5"
          columns='["No", "Element", "Lastfall", "w<sub>0a</sub> [mm]", "w<sub>0e</sub> [mm]", "w<sub>0m</sub> [mm]"]'
        ></dr-tabelle>



      <p><b>Knotenmassen</b><br /><br /></p>

      <p> M = Masse<br>
        Θ<sub>y</sub> = Massenträgheitsmoment um y-Achse<br>
      </p>

      <p>
          Anzahl Knotenmassen:

          <dr-button-pm disabled id="id_button_nnodalmass" nel="${nnodalmass_init}" inputid="nnodalmass"></dr-button-pm>
        </p>
        <dr-tabelle
          id="id_knotenmassen_tabelle"
          nzeilen="${nnodalmass_init}"
          nspalten="3"
          columns='["No", "Knoten", "M [t]", "Θ<sub>y</sub> [tm²]"]'
        ></dr-tabelle>


      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->



      <!--------------------------------------------------------------------------------------->


      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-kombinationen">

        <p>
          <b>${msg('Eingabe der Lastfälle')}</b>
        </p>
        <p>
          ${msg('Anzahl Lastfälle :')}
          <dr-button-pm id="id_button_nlastfaelle" @change=${tabellenAnpassen} nel="${nlastfaelle_init}" inputid="nlastfaelle"></dr-button-pm>
        </p>
        <p id="id_block_psi_norm">
          ${msg('ψ-Beiwerte vorbelegen nach')}
          <select id="id_psi_norm" @change=${psi_norm_geaendert}>
            <option value="DE">${msg('DIN EN 1990/NA (nur Deutschland)')}</option>
            <option value="EN">${msg('EN 1990, empfohlene Werte (Tabelle A1.1)')}</option>
          </select>
          <br>${msg('Für andere Länder die Werte des Nationalen Anhangs prüfen und in der Tabelle ändern.')}
        </p>
        <dr-tabelle
          id="id_lastfaelle_tabelle"
          nzeilen="${nlastfaelle_init}"
          nspalten="7"
          columns=${lastfall_columns()}
          colwidth='["2","8","8","2.8","2.8","2.8","3.5","2.8"]'
          typs='["-", "text", "auswahl", "number", "number", "number", "checkbox", "number"]'
          @zelle-geaendert=${lastfall_zelle_geaendert}
        ></dr-tabelle>
        <p id="id_block_psi_hinweis">
          ${msg('Kategorie nach EC 0, ψ-Beiwerte (aus der Kategorie vorbelegt, änderbar), Masse und φ sind optional. Kategorie und ψ nutzt der Knopf „Faktoren nach EC 0“ unter der Kombinationstabelle. Bei Dynamik werden die senkrechten, nach unten gerichteten Lasten der Lastfälle mit Haken bei Masse zu Massen: ständige Lasten voll, veränderliche mit ψ_E = φ·ψ2 (EN 1998-1, 3.2.4; φ leer = 1).')}
          ${msg('Schnee zählt bei Erdbeben (Massen und Kombination 6.12) mit der Vorbelegung DIN EN 1990/NA mit ψ2 = 0,5 nach DIN EN 1998-1/NA, 4.2.4(2)P, auch wenn in der Tabelle 0 bzw. 0,2 steht. Hast du ψ2 von Hand geändert, gilt dein Wert.')}
        </p>

        <br>

        <div id="id_block_bauablauf" hidden>
        <p>
          <b>${msg('Bauablauf')}</b>
        </p>
        <p>
          ${msg('Bauphasen B1, B2, … werden nacheinander gerechnet, jede setzt die vorige fort (B1 beginnt unbelastet). Je Phase die Lastfaktoren der Lastfälle, die in dieser Phase dazukommen (−1 nimmt einen Lastfall wieder weg, z. B. beim Ausschalen), und unten die Systemänderung (Stäbe ein- und ausbauen, Lager, Gelenke) sowie die Dauer für Kriechen und Schwinden. Kombinationen können vom Ende einer Bauphase ausgehen. Ohne Bauphasen bleibt alles wie bisher.')}
        </p>
        <p>
          ${msg('Anzahl Bauphasen:')}
          <dr-button-pm id="id_button_nbauphasen" @change=${tabellenAnpassen} nel="0" inputid="nbauphasen"></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_bauablauf_tabelle"
          nzeilen="0"
          nspalten="${nkombiSpalten_init}"
          columns="${column_string_bautabelle}"
          typs="${typs_string_kombitabelle}"
          coltext=${coltext_lf}
          colwidth='["4","8","3"]'
          lf_languagechanged='Lf'
          allow_delete_row
          allow_insert_row
          @rows-changed=${tabelleZeilenGeaendert}
        ></dr-tabelle>

        <dr-bauablauf id="id_bauablauf"></dr-bauablauf>
        </div>

        <br>

        <p>
          <b>${msg('Eingabe der Kombinationen')}</b>
        </p>
        <p>
          <b>${msg('und der Multiplikatoren (Lastfaktoren), mit denen die einzelnen Lastfälle multipliziert werden sollen.')}</b>
        </p>
        <p>
          ${msg('Eine leere Zelle oder null bedeutet, dass der Lastfall nicht an der Kombination beteiligt ist.')}<br>
          ${msg('Ein Kommentar ist optional.')}
        </p>
        <p>
          ${msg('Bei Theorie I.Ordnung und linearen Materialeigenschaften sind Kombinationen optional. Bei Theorie II. Ordnung und/oder nichtlinearen Materialeigenschaften muss mindestens eine Kombination definiert sein.')}
        </p>
        <p>${msg('Lf = Lastfall')}</p>
        <p>
          ${msg('Anzahl Kombinationen:')}
          <dr-button-pm id="id_button_nkombinationen" @change=${tabellenAnpassen} nel="${nkombinationen_init}" inputid="nkombinationen"></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_kombinationen_tabelle"
          nzeilen="${nkombinationen_init}"
          nspalten="${nkombiSpalten_init}"
          columns="${column_string_kombitabelle}"
          typs="${typs_string_kombitabelle}"
          coltext=${coltext_lf}
          colwidth='["4","8","3"]'
          lf_languagechanged='Lf'
          allow_delete_row
          allow_insert_row
          @rows-changed=${tabelleZeilenGeaendert}
        ></dr-tabelle>

        <dr-dialog-ec0 id="id_dialog_ec0"></dr-dialog-ec0>

        <dr-kombination-nl id="id_kombination_nl"></dr-kombination-nl>

        <div id="id_block_umhuellende">
        <br>
        <p>
          <b>${msg('Umhüllende')}</b>
        </p>
        <p>
          ${msg('Eine Umhüllende zeigt im Tab Ergebnisse für N, V und M je Stelle den größten und den kleinsten Wert aus mehreren Kombinationen, mit der maßgebenden Kombination. Gib je Zeile eine Bezeichnung und die Kombinationen an, z. B. „1-4; 7“ für die Kombinationen K1 bis K4 und K7 oder „B1-B6“ für Bauphasen. Unabhängig davon gibt es im Tab Ergebnisse immer die Umhüllende über alle Kombinationen.')}
        </p>
        <p>
          ${msg('Anzahl Umhüllende:')}
          <dr-button-pm id="id_button_numhuellende" @change=${tabellenAnpassen} nel="0" inputid="numhuellende"></dr-button-pm>
        </p>

        <dr-tabelle
          id="id_umhuellende_tabelle"
          nzeilen="0"
          nspalten="2"
          columns='["Nr", "Bezeichnung", "Kombinationen"]'
          colwidth='["4","16","16"]'
          typs='["-", "text", "text"]'
          allow_delete_row
          allow_insert_row
          @rows-changed=${tabelleZeilenGeaendert}
        ></dr-tabelle>
        </div>
      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-schiefstellung">
        <p>
          <b>${msg('Die Schiefstellung des Systems wird nur bei Berechnungen nach Theorie II. Ordnung berücksichtigt')}</b>
        </p>

        <p> <b>${msg('Hinweise:')}</b>${msg('Die Knoten-ID wird im Knotendialog im Tab System angezeigt, wenn du den Button <Knoten bearbeiten> wählst und danach einen Knoten anklickst.')}
            <img src="/assets/gui-icons/edit_knoten.png" name="edit_knoten" title=${msg('edit-knoten button')}
            style="max-width:100%; width:auto; height:25px; border:0px; margin: auto;" >
          </p>
          <p>
            ${msg('Wenn das Eingabefeld für Δ leer ist, wird keine Schiefstellung berücksichtigt.')}
          </p>
          <p>
            ${msg('Wenn das Eingabefeld für Knoten-ID leer ist, wird der Freiheitsgrad mit dem größten Wert aus der Knickfigur-Berechnung mit dem Wert von Δ skaliert.')}
          </p>
          <br />
          <p>
          <b>${msg('Schiefstellung des gesamten Systems mithilfe der ersten Eigenform')}</b>
        </p>

        <table id="schiefstellung_table">
          <tbody>
            <tr>
              <td title=${msg('0 oder leer = automatische Skalierung auf den Größtwert aus der Eigenwertberechnung')}>
                ${msg('Knoten-ID:')}
              </td>
              <td>
                <input
                  type="number"
                  step="1"
                  id="id_maxu_node_ID"
                  name="maxu_node_ID"
                  class="input_tab"
                  value=""
                  @change=${() => berechnungErforderlich()}
                />
              </td>
            </tr>
            <tr>
              <td>${msg('Richtung :')}</td>
              <td>
                <select name="maxu_dir" id="id_maxu_dir" style="min-width: 100%;" @change=${() => berechnungErforderlich()}>
                  <option value="0">x (u)</option>
                  <option value="1" selected>z (w)</option>
                  <option value="2">φ</option>
                </select>
              </td>
            </tr>
            <tr>
              <td title=${msg('Vorverformung am Knoten in gewählter Richtung')}>
                Δ [mm, mrad] :
              </td>
              <td>
                <input
                  type="number"
                  step="any"
                  id="id_maxu_schief"
                  name="maxu_schief"
                  class="input_tab"
                  value=""
                  @change=${() => berechnungErforderlich()}
                />
              </td>
            </tr>

          </tbody>
        </table>

      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-ergebnisse"
        ><p><sl-button id="id_create_pdf" @click="${create_pdf}">${msg('erstelle pdf-Datei')}</sl-button></p>
        <p><b>${msg('Eingabeprotokoll')}</b></p>
        <div id="id_results"></div>
      </sl-tab-panel>

      <!--------------------------------------------  P R O  ------------------------------------------->
      <!--------------------------------------------  P R O  ------------------------------------------->
      <!--------------------------------------------  P R O  ------------------------------------------->

      <sl-tab-panel name="tab-pro">
        <p><b>${msg('Einstellungen')}</b><br /><br /></p>

        <table>
          <tbody>
            <tr>
              <td id="id_nteilungen" title=${msg('Stabteilungen für Ausgabe der Schnittgrößen')}>&nbsp;${msg('Stabteilungen Ausgabe:')}</td>
              <td>
                <dr-button-pm id="id_button_nteilungen" nel="10" inputid="nteilungen"  @change=${() => berechnungErforderlich()}></dr-button-pm>
              </td>
            </tr>


            <tr>
              <td id="id_einheit_kraft" title=${msg('Einheit für Kraft in Ausgabe')}>&nbsp;${msg('Einheit für Kraft in Ausgabe:')}</td>
              <td>
              <select  value="kN" id="id_einheit_kraft_option" @change=${() => berechnungErforderlich()} style="width:6rem;">
                 <option value='kN' >kN</option>
                 <option value='N'  >N</option>
              </select>
              </td>
            </tr>

            <tr>
              <td title=${msg('Einheit für Bemaßung')}>&nbsp;${msg('Einheit für Bemaßung:')}</td>
              <td>
              <select  value="m" id="id_einheit_bemassung" style="width:6rem;" @change=${() => berechnungErforderlich()}>
                 <option value='m'  >m</option>
                 <option value='cm' >cm</option>
                 <option value='mm' >mm</option>
              </select>
              </td>
            </tr>

            <tr>
              <td>&nbsp; </td>
            </tr>
            <tr><td>&nbsp;<b>${msg('Allgemein:')}</b></td></tr>

            <tr>
              <td id="id_eps_disp" title=${msg('max. Euklidische Fehlertoleranz eps für Verformungen')}>&nbsp;${msg('eps tol Verformung:')}</td>
              <td>
              <input
                  type="number"
                  step="any"
                  id="id_eps_disp_tol"
                  name="eps_disp_tol"
                  class="input_tab"
                  value="1e-5"
                  @change=${() => berechnungErforderlich()}
                />
              </td>
            </tr>

            <tr>
              <td id="id_eps_force" title=${msg('max. Euklidische Fehlertoleranz eps für Kräfte')}>&nbsp;${msg('eps tol Kraft:')}</td>
              <td>
              <input
                  type="number"
                  step="any"
                  id="id_eps_force_tol"
                  name="eps_force_tol"
                  class="input_tab"
                  value="1e-8"
                  @change=${() => berechnungErforderlich()}
                />
              </td>
            </tr>

            <tr>
              <td>&nbsp; </td>
            </tr>

            <tr><td>&nbsp;<b>${msg('für Theorie II. Ordnung:')}</b></td></tr>
            <tr>
              <td id="id_niter" title=${msg('max. Anzahl Iterationen bei Th. II. Ordnung')}>&nbsp;${msg('max. Anzahl Gleichgewichts-Iterationen:')}</td>
              <td>
                <dr-button-pm id="id_button_niter" nel="10" inputid="niter"  @change=${() => berechnungErforderlich()}></dr-button-pm>
              </td>
            </tr>


            <tr>
              <td title=${msg('Anzahl der zu berechnenden Eigenwerte, für die Schiefstellung wird immer die erste Eigenform verwendet')}>
              &nbsp;${msg('Anzahl Knickfiguren :')}
              </td>
              <td>
              <dr-button-pm id="id_neigv" nel="1" minValue="0" inputid="neigv"  @change=${() => berechnungErforderlich()}></dr-button-pm>
              </td>
            </tr>

            <tr>
              <td id="id_P_delta" title=${msg('Art der geometrischen Steifigkeitsmatrix')}>&nbsp;${msg('Geom. Steifigkeitsmatrix:')}</td>
              <td>
              <select  id="id_P_delta_option" style="min-width:100%;" @change=${() => berechnungErforderlich()}>
                 <option value='false' selected >${msg('vollständiger Ansatz')}</option>
                 <option value='true' >${msg('nur P-Δ Effekt')}</option>
              </select>
              </td>
            </tr>
            <tr>
              <td id="id_ausgabe_SG" title=${msg('Ausgabe Schnittgrößen in Tab Ergebnisse und pdf-Datei, Neuberechnung erforderlich')}>&nbsp;${msg('Ausgabe Schnittgrößen:')}</td>
              <td>
              <select  id="id_ausgabe_SG_option" style="min-width:100%;" @change=${() => berechnungErforderlich()}>
                 <option value='true' selected >${msg('Gleichgewichtsschnittgrößen')}</option>
                 <option value='false' >${msg('Nachweisschnittgrößen')}</option>
              </select>
              </td>
            </tr>

            <tr>
              <td>&nbsp; </td>
            </tr>

            <tr><td>&nbsp;<b>${msg('für Theorie II. Ordnung und Dynamik:')}</b></td></tr>
            <tr>
              <td id="id_eig_solver" title=${msg('Auswahl des Eigenwert solvers, Neuberechnung erforderlich')}>&nbsp;${msg('Eigenwertberechnung:')}</td>
              <td>
              <select  id="id_eig_solver_option" style="min-width:100%;" @change=${() => berechnungErforderlich()}>
                 <option value='0' >${msg('GNU GSL QR Methode')}</option>
                 <option value='1' >${msg('simultane Vektoriteration')}</option>
                 <option value='2' selected >${msg('ARPACK Lanczos Iteration')}</option>
              </select>
              </td>
              <td>
                <button class="btn_small" @click="${info_Eigenwertberechnung}">
                    <svg fill="#000000" width="1rem" height="1rem" viewBox="0 0 1920 1920"
                        xmlns="http://www.w3.org/2000/svg">
                        <path
                        d="M1229.93 594.767c36.644 37.975 50.015 91.328 43.72 142.909-9.128 74.877-30.737 144.983-56.093 215.657-27.129 75.623-54.66 151.09-82.332 226.512-44.263 120.685-88.874 241.237-132.65 362.1-10.877 30.018-18.635 62.072-21.732 93.784-3.376 34.532 21.462 51.526 52.648 36.203 24.977-12.278 49.288-28.992 68.845-48.768 31.952-32.31 63.766-64.776 94.805-97.98 15.515-16.605 30.86-33.397 45.912-50.438 11.993-13.583 24.318-34.02 40.779-42.28 31.17-15.642 55.226 22.846 49.582 49.794-5.39 25.773-23.135 48.383-39.462 68.957l-1.123 1.416a1559.53 1559.53 0 0 0-4.43 5.6c-54.87 69.795-115.043 137.088-183.307 193.977-67.103 55.77-141.607 103.216-223.428 133.98-26.65 10.016-53.957 18.253-81.713 24.563-53.585 12.192-112.798 11.283-167.56 3.333-40.151-5.828-76.246-31.44-93.264-68.707-29.544-64.698-8.98-144.595 6.295-210.45 18.712-80.625 46.8-157.388 75.493-234.619l2.18-5.867 1.092-2.934 2.182-5.87 2.182-5.873c33.254-89.517 67.436-178.676 101.727-267.797 31.294-81.296 62.72-162.537 93.69-243.95 2.364-6.216 5.004-12.389 7.669-18.558l1-2.313c6.835-15.806 13.631-31.617 16.176-48.092 6.109-39.537-22.406-74.738-61.985-51.947-68.42 39.4-119.656 97.992-170.437 156.944l-6.175 7.17c-15.78 18.323-31.582 36.607-47.908 54.286-16.089 17.43-35.243 39.04-62.907 19.07-29.521-21.308-20.765-48.637-3.987-71.785 93.18-128.58 205.056-248.86 350.86-316.783 60.932-28.386 146.113-57.285 225.882-58.233 59.802-.707 116.561 14.29 157.774 56.99Zm92.038-579.94c76.703 29.846 118.04 96.533 118.032 190.417-.008 169.189-182.758 284.908-335.53 212.455-78.956-37.446-117.358-126.202-98.219-227.002 26.494-139.598 183.78-227.203 315.717-175.87Z"
                        fill-rule="evenodd" />
                    </svg>
                </button>
              </td>
            </tr>


            <tr>
              <td title=${msg('max. Anzahl der Iterationen für die Vektoriterationen')}>
              &nbsp;${msg('max. Anzahl Iterationen für Vektoriteration :')}
              </td>
              <td>
                <input
                  type="number"
                  step="1"
                  min="1"
                  id="id_iter_neigv"
                  name="iter_neigv"
                  class="input_tab"
                  value="500"
                  @change=${() => berechnungErforderlich()}
                />
              </td>
            </tr>

          </tbody>
        </table>

        <hr />
        <p>

          <sl-checkbox id="id_glsystem_darstellen"><b>${msg('Gleichungssystem darstellen')}</b></sl-checkbox>
          <br /><br />
          &nbsp;&nbsp;${msg('Zeige :')}
          <select id="id_element_darstellen" on></select>
        </p>

        <div id="id_elementsteifigkeit"></div>
        <div id="id_gleichungssystem"></div>


      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-mass">


        <p>
          ${msg('Anzahl Eigenwerte:')}

          <dr-button-pm id="id_button_dyn_neigv" nel="${dyn_neigv_init}" inputid="dyn_neigv" @change=${() => berechnungErforderlich()}></dr-button-pm>
        </p>
        <p id="id_block_dyn_N" title=${msg('Eigenwerte und Zeitverlauf mit K − K_G: Druckkräfte machen das System weicher (Zug zählt nur bei Rubin-Stäben). Bei einem Zeitverlauf mit Ausgangszustand gilt dessen Normalkraft.')}>
           ${msg('Normalkraft (K − K_G):')}
           <select id="id_dyn_N_art" @change=${() => { tabs_sichtbarkeit(); berechnungErforderlich(); }}>
              <option value='keiner' selected >${msg('keine (Th. I. O.)')}</option>
              <option value='lastfall' >${msg('aus Lastfall')}</option>
              <option value='kombination' >${msg('aus Kombination')}</option>
              <option value='bauablauf' >${msg('am Ende der Bauphase')}</option>
           </select>
           <span id="id_block_dyn_N_nr" hidden>
              <label for="id_dyn_N_nr"><span id="id_dyn_N_text_lastfall">${msg('Lastfall')}</span><span
                 id="id_dyn_N_text_kombination">${msg('Kombination')}</span><span id="id_dyn_N_text_bauablauf">${msg('Bauphase')}</span> ${msg('Nr.')}</label>
              <input type="number" id="id_dyn_N_nr" min="1" step="1" value="1" class="input_tab" @change=${() => berechnungErforderlich()} />
           </span>
           <button class="btn_small" id="id_info_dyn_N" @click="${info_Normalkraft_dynamik}">
                  <svg fill="#000000" width="1rem" height="1rem" viewBox="0 0 1920 1920" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M1229.93 594.767c36.644 37.975 50.015 91.328 43.72 142.909-9.128 74.877-30.737 144.983-56.093 215.657-27.129 75.623-54.66 151.09-82.332 226.512-44.263 120.685-88.874 241.237-132.65 362.1-10.877 30.018-18.635 62.072-21.732 93.784-3.376 34.532 21.462 51.526 52.648 36.203 24.977-12.278 49.288-28.992 68.845-48.768 31.952-32.31 63.766-64.776 94.805-97.98 15.515-16.605 30.86-33.397 45.912-50.438 11.993-13.583 24.318-34.02 40.779-42.28 31.17-15.642 55.226 22.846 49.582 49.794-5.39 25.773-23.135 48.383-39.462 68.957l-1.123 1.416a1559.53 1559.53 0 0 0-4.43 5.6c-54.87 69.795-115.043 137.088-183.307 193.977-67.103 55.77-141.607 103.216-223.428 133.98-26.65 10.016-53.957 18.253-81.713 24.563-53.585 12.192-112.798 11.283-167.56 3.333-40.151-5.828-76.246-31.44-93.264-68.707-29.544-64.698-8.98-144.595 6.295-210.45 18.712-80.625 46.8-157.388 75.493-234.619l2.18-5.867 1.092-2.934 2.182-5.87 2.182-5.873c33.254-89.517 67.436-178.676 101.727-267.797 31.294-81.296 62.72-162.537 93.69-243.95 2.364-6.216 5.004-12.389 7.669-18.558l1-2.313c6.835-15.806 13.631-31.617 16.176-48.092 6.109-39.537-22.406-74.738-61.985-51.947-68.42 39.4-119.656 97.992-170.437 156.944l-6.175 7.17c-15.78 18.323-31.582 36.607-47.908 54.286-16.089 17.43-35.243 39.04-62.907 19.07-29.521-21.308-20.765-48.637-3.987-71.785 93.18-128.58 205.056-248.86 350.86-316.783 60.932-28.386 146.113-57.285 225.882-58.233 59.802-.707 116.561 14.29 157.774 56.99Zm92.038-579.94c76.703 29.846 118.04 96.533 118.032 190.417-.008 169.189-182.758 284.908-335.53 212.455-78.956-37.446-117.358-126.202-98.219-227.002 26.494-139.598 183.78-227.203 315.717-175.87Z"
        fill-rule="evenodd" />
    </svg>
                  </button>
           <span id="id_block_dyn_N_verlauf" hidden title=${msg('Mitgeführt: Kippen, senkrechte Beschleunigung und Lasten ändern die Normalkraft, die geometrische Steifigkeit folgt in jedem Zeitschritt. Konstant: Es bleibt bei der Normalkraft des gewählten Zustands wie beim modalen Verfahren.')}>
              <br />${msg('Normalkraft während der Schwingung:')}
              <select id="id_dyn_N_verlauf" style="margin-top: 0.5rem" @change=${() => berechnungErforderlich()}>
                 <option value='veraenderlich' selected >${msg('mitgeführt, N(t)')}</option>
                 <option value='konstant' >${msg('konstant')}</option>
              </select>
           </span>
        </p>
        <p>${msg('Zur Verbesserung der Konvergenz bei der Iteration der Eigenwerte:')}<br>
           ${msg('Mindestwert auf der Diagonalen der Massenmatrix :')}
           <input type="number" step="any" id="id_minMass" name="minmass" class="input_tab" pattern="[0-9.,eE+-]*" value="0.0" @change=${() => berechnungErforderlich()} /> kg
        </p>
        <p title=${msg('Massenträgheit der Querschnitte bei Drehung (rho·I), wichtig bei gedrungenen Stäben und höheren Eigenformen, Neuberechnung erforderlich')}>
           ${msg('Drehträgheit der Querschnitte:')}
           <select id="id_drehmasse_option" @change=${() => berechnungErforderlich()}>
              <option value='false' selected >${msg('nicht berücksichtigen')}</option>
              <option value='true' >${msg('berücksichtigen')}</option>
           </select>
        </p>
        <div id="id_block_zeitverlauf">
          <hr />
          <dr-zeitverlauf id="id_zeitverlauf"></dr-zeitverlauf>
        </div>
        <div id="id_block_stoss" hidden>
          <hr />
          <dr-stosskoerper id="id_stosskoerper"></dr-stosskoerper>
        </div>
        <div id="id_block_antwortspektrum" hidden>
          <hr />
          <dr-antwortspektrum id="id_antwortspektrum"></dr-antwortspektrum>
        </div>




    </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-info">
        <div id="id_hilfe" class="c_hilfe">
          <div id="id_doc_frame" style="width: min(760px, 100%); margin: 0 auto;">   <!-- zentriert per CSS, auch beim Drehen -->
            <iframe
              id="id_doc_de"
              @load=${verbinde_doku_iframe}
              src="Kurzdokumentation_deutsch.html"
              width="100%"
              height="1500px"
              style="border: none; overflow: scroll; background-color: white;"
            >
            </iframe>
            <iframe
              id="id_doc_en"
              @load=${verbinde_doku_iframe}
              src="Kurzdokumentation_english.html"
              width="100%"
              height="1500px"
              style="border: none; overflow: scroll; background-color: white; display: none;"
            >
            </iframe>
            <iframe
              id="id_doc_es"
              @load=${verbinde_doku_iframe}
              src="Kurzdokumentation_spanish.html"
              width="100%"
              height="1500px"
              style="border: none; overflow: scroll; background-color: white; display: none;"
            >
            </iframe>
            <iframe
              id="id_doc_fr"
              @load=${verbinde_doku_iframe}
              src="Kurzdokumentation_french.html"
              width="100%"
              height="1500px"
              style="border: none; overflow: scroll; background-color: white; display: none;"
            >
            </iframe>
            <iframe
              id="id_doc_it"
              @load=${verbinde_doku_iframe}
              src="Kurzdokumentation_italian.html"
              width="100%"
              height="1500px"
              style="border: none; overflow: scroll; background-color: white; display: none;"
            >
            </iframe>
          </div>
        </div>
      </sl-tab-panel>

      <!--------------------------------------------------------------------------------------->
      <sl-tab-panel name="tab-einstellungen"
        ><p><b>${msg('Einstellungen')}</b><br /><br /></p>

        <div id="id_einstellungen" @change="${this._einstellung_geaendert}" @sl-change="${this._einstellung_geaendert}"
          @sl-input="${this._einstellung_geaendert}" @einstellung-geaendert="${this._einstellung_geaendert}"
          @click="${this._einstellungen_klick}">
          ${this._render_zurueck_zum_willkommen()}
          <br />
          <table>
            <tbody>
              <tr>
                <td>Language:</td>
                <td><locale-picker id="id_locale-picker"></locale-picker></td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td>${msg('Einführungsvideos:')}</td>
                <td>
                  <sl-button variant="primary" outline @click="${show_video}">${msg('zeige Einführungsvideos')}</sl-button>
                </td>
              </tr>
              <tr>
                <td></td>
                <td>
                  <sl-checkbox id="id_intro_video_visible" ?checked=${!this.introVideoHidden}
                    @sl-change="${this._change_intro_video_visible}">${msg('Button im Tab Haupt anzeigen')}</sl-checkbox>
                </td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td>${msg('Willkommensdialog:')}</td>
                <td>
                  <sl-checkbox id="id_willkommen_visible" ?checked=${!this.willkommenHidden}
                    @sl-change="${this._change_willkommen_visible}">${msg('beim Start anzeigen')}</sl-checkbox>
                </td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td>${msg('Funktionsumfang:')}</td>
                <td>${this._render_umfang()}</td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td>${msg('Größe der Buttons im Tab System:')}</td>
                <td>
                  <select name="cadButtonSize" id="id_cad_button_size">
                    <option value="24px">24 px</option>
                    <option value="26px">26 px</option>
                    <option value="28px">28 px</option>
                    <option value="30px">30 px</option>
                    <option value="32px" selected>32 px (${msg('normal')})</option>
                    <option value="34px">34 px</option>
                    <option value="36px">36 px</option>
                    <option value="40px">40 px</option>
                    <option value="44px">44 px</option>
                    <option value="48px">48 px</option>
                    <option value="52px">52 px</option>
                    <option value="56px">56 px</option>
                    <option value="64px">64 px</option>
                  </select>
                </td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td id="lab_font_size">${msg('Schriftgröße:')}</td>
                <td>
                  <select name="fontSize" id="id_fontsize">
                    <option value="0.5em">8</option>
                    <option value="0.5625em">9</option>
                    <option value="0.625em">10</option>
                    <option value="0.7em">11</option>
                    <option value="0.75em">12</option>
                    <option value="0.8em">13</option>
                    <option value="0.875em">14</option>
                    <option value="0.95em">15</option>
                    <option value="1em" selected>16</option>
                    <option value="1.125em">18</option>
                    <option value="1.25em">20</option>
                    <option value="1.375em">22</option>
                    <option value="1.5em">24</option>
                  </select>
                </td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td title='Selektion von Zellen mit Finger'>${msg('nur für Touchscreens:')}</td>
                <td><sl-checkbox id="id_touch_support_tables">${msg('Selektion von Zellen mit Finger erlauben')}</sl-checkbox></td>
              </tr>
              <tr>
                <td>&nbsp;</td>
              </tr>
              <tr>
                <td style="white-space:nowrap">
                  ${msg('Hintergrundfarbe Tabellen:')} &nbsp;
                </td>
                <td>
                  <sl-color-picker id="id_color_table_out" value="#cfd915" format="hex" hoist
                    swatches="#cfd915;#b3ae00;#ffffff;#f5f5f5;#d8d8d8;#828282;#404040;#000000;#0284c7;#2e7d32;#c62828;#ef6c00" label="${msg('Hintergrundfarbe Tabellen:')}"></sl-color-picker>
                </td>
              </tr>
              <tr>
                <td style="white-space:nowrap">
                  ${msg('Textfarbe Tabellen:')} &nbsp;
                </td>
                <td>
                  <sl-color-picker id="id_color_table_text" value="#000000" format="hex" hoist
                    swatches="#cfd915;#b3ae00;#ffffff;#f5f5f5;#d8d8d8;#828282;#404040;#000000;#0284c7;#2e7d32;#c62828;#ef6c00" label="${msg('Textfarbe Tabellen:')}"
                    title="${msg('Wird beim Ändern der Hintergrundfarbe automatisch hell oder dunkel gesetzt')}"></sl-color-picker>
                </td>
              </tr>
              <tr>
                <td style="white-space:nowrap">
                  ${msg('Akzentfarbe:')} &nbsp;
                </td>
                <td>
                  <div class="accent_row">
                    <sl-color-picker id="id_accent_color" value="#0284c7" format="hex" hoist
                      swatches="#cfd915;#b3ae00;#ffffff;#f5f5f5;#d8d8d8;#828282;#404040;#000000;#0284c7;#2e7d32;#c62828;#ef6c00" label="${msg('Akzentfarbe:')}"
                      title="${msg('Farbe für Kästchen, Regler, hervorgehobene Buttons und den aktiven Tab')}"></sl-color-picker>
                    <button type="button" id="id_accent_color_reset">${msg('Standard')}</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <br /><br />
          <p>
            <button type="button" id="id_cb_saveLocalStorage" class="${this._klasse_speichern()}">
              ${msg('Auswahl als Standardwerte im Browser speichern')}
            </button>
            ${this._render_speichern_hinweis()}
          </p>
          <p>
            <button type="button" id="id_cb_deleteLocalStorage">
              ${msg('Standardwerte im Speicher des Browsers löschen')}
            </button>
          </p>
        </div>
      </sl-tab-panel>
    </sl-tab-group>

    <!-- Dialoge außerhalb der Tab-Panels: werden auch geöffnet, während ein anderer Tab aktiv ist;
         in einem ausgeblendeten Panel wären sie modal, aber unsichtbar -->
    <dr-dialog_info id="id_dialog_info"></dr-dialog_info>
    <dr-dialog_funktionsumfang id="id_dialog_funktionsumfang"></dr-dialog_funktionsumfang>
    <dr-dialog-spannglied id="id_dialog_spannglied"></dr-dialog-spannglied>
    <dr-dialog_willkommen id="id_dialog_willkommen" @willkommen-ausgeblendet="${this._willkommen_ausgeblendet}"
      @willkommen-zu-einstellungen="${this._willkommen_zu_einstellungen}"></dr-dialog_willkommen>

  `;

  }

  test() {
    console.log('in test von drHaupt');
    const shadow = this.shadowRoot;
    if (shadow) {
      console.log("readFile", shadow);
    }
  }
}

