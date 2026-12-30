import { umfang_css } from '../styles/umfang-css';
import { LitElement, css, html } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';
import { STABTYP_BIEGESTAB, stabtyp_optionen } from '../pages/stabtypen';
import { baustein_sichtbar, stabtyp_waehlbar } from '../pages/umfang_zustand';
@localized()
@customElement('dr-dialog_neue_eingabe')
export class drDialogNeueEingabe extends LitElement {
   @property({ type: String }) title = 'neue Eingabe';

   static get styles() {
      return [umfang_css, css`
         input,
         label {
            font-size: 1rem;
            width: 6rem;
         }

         p,
         h2 {
            color: black;
         }

         button,
            select {
               font-size: 1rem;
               border-radius: 4px;
               border-width: 1px;
               padding: 0.4rem;
            }

         @media (prefers-color-scheme: dark) {
            button,
            select {

               border-color: #43434a;
               color: #b6b6be;
               background-color: #1a1a1e;
            }
         }

         @media (prefers-color-scheme: light) {
            button,
            select {
               border-color: #303030;
               color: #444;
            }
         }

         button:active {
            background-color: darkorange;
         }

         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         /* Firefox */
         input[type='number'] {
            -moz-appearance: textfield;
         }

         .input_int {
            width: 3.125rem;
            margin: 0;
            padding: 1px;
            border-top: 1px solid #444;
            border-bottom: 1px solid #444;
            border-left: 0;
            border-right: 0;
            border-radius: 0;
            text-align: center;
         }

         td,
         th {
            padding: 2px;
            margin: 3px;
            /*width: 10em;*/
         }

         table {
            border: none;
            border-spacing: 0px;
            padding: 5px;
            margin: 5px;
            /* Farben wie die Tabellen, einstellbar im Tab ꔷꔷꔷ */
            background-color: var(--table_bg, rgb(207, 217, 21));
            color: var(--table_fg, inherit);
            border-radius: 5px;
         }

         /* Beschriftungen der Shoelace-Elemente erben die Textfarbe nicht von selbst: so nehmen sie
            die der Umgebung (in der Tabelle die Tabellen-Textfarbe aus Tab ꔷꔷꔷ) */
         sl-checkbox::part(label),
         sl-radio::part(label),
         sl-radio-group::part(form-control-label) {
            color: inherit;
         }

         td.selected {
            /*background-color: rgb(206, 196, 46);*/
            color: rgb(13, 13, 13);
         }

         td.highlight {
            background-color: orange;
            color: darkslateblue;
         }

         /* Festlegung im Default-Stylesheet der Browser */
         dialog:not([open]) {
            display: none;
         }

         /* Styling der geöffneten Popup-Box */
         dialog[open] {
            width: 32rem;
            background: #fffbf0;
            border: thin solid #e7c157;
            margin: 5rem auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }
      `];
   }

   constructor() {
      super();
   }

   firstUpdated() {
      const sel = this.shadowRoot?.getElementById('id_stabtyp_default') as HTMLSelectElement;
      stabtyp_optionen(sel, 0, STABTYP_BIEGESTAB);
   }

   //----------------------------------------------------------------------------------------------
   _system_geaendert() {
      // Voreinstellung Stabtyp nur bei Stabwerken und wenn der Funktionsumfang mehrere Stabtypen hat
      const system = Number((this.shadowRoot?.getElementById('id_system') as HTMLSelectElement).value);
      (this.shadowRoot?.getElementById('id_p_stabtyp') as HTMLElement).style.display = system === 0 && stabtyp_waehlbar() ? '' : 'none';
   }

   //----------------------------------------------------------------------------------------------
   umfang_anwenden() {
      const sel = this.shadowRoot?.getElementById('id_stabtyp_default') as HTMLSelectElement;
      stabtyp_optionen(sel, 0, STABTYP_BIEGESTAB);
      if (!baustein_sichtbar('einfluss')) (this.shadowRoot?.getElementById('id_berechnungsart') as HTMLSelectElement).value = '0';
      this._system_geaendert();
   }

   //----------------------------------------------------------------------------------------------
   get_default_stabtyp(): number {
      const system = Number((this.shadowRoot?.getElementById('id_system') as HTMLSelectElement).value);
      if (system === 1) return 1;
      return Number((this.shadowRoot?.getElementById('id_stabtyp_default') as HTMLSelectElement).value);
   }

   //----------------------------------------------------------------------------------------------
   get_berechnungsart(): string {
      // Werte wie in der Auswahl „Berechnungsart“ im Tab Haupt
      return (this.shadowRoot?.getElementById('id_berechnungsart') as HTMLSelectElement).value;
   }

   //----------------------------------------------------------------------------------------------
   sprache_aktualisieren() {
      const sel = this.shadowRoot?.getElementById('id_stabtyp_default') as HTMLSelectElement | null;
      if (sel) stabtyp_optionen(sel, 0);
   }

   //----------------------------------------------------------------------------------------------

   render() {
      return html` <dialog id="dialog_neue_eingabe">
         <h2>${msg('neue Eingabe')}</h2>

         <p>${msg('Hinweis: Alle Eingaben werden gelöscht !')}</p>
         <p>
            ${msg(html`Die Tabellengrößen können später jederzeit mit den Buttons, die sich
            oberhalb der Tabellen befinden, geändert werden.<br />
            Nach den Änderungen ist eine Neuberechnung erforderlich.`)}
         </p>

         <p>
            ${msg('Art des Systems :')}
            <select name="werk" id="id_system" @change=${this._system_geaendert}>
               <option value="0" selected>${msg('Stabwerk')}</option>
               <option value="1">${msg('Fachwerk')}</option>
            </select>
         </p>
         <p>
            ${msg('Die Art des Systems kann nachträglich nicht mehr geändert werden !')}
         </p>

         <p id="id_p_stabtyp" title=${msg('Diesen Stabtyp bekommen alle neu eingegebenen Stäbe. Die Voreinstellung lässt sich im Tab System mit der Box neben dem Querschnitt wechseln, der Typ einzelner Stäbe im Dialog Stab-Eigenschaften.')}>
            ${msg('Stabtyp für neue Stäbe :')}
            <select id="id_stabtyp_default"></select>
         </p>

         <p class="nur_einfluss" title=${msg('Die Berechnungsart lässt sich jederzeit im Tab Haupt ändern, dort gibt es auch die Dynamik.')}>
            ${msg('Berechnungsart:')}
            <select id="id_berechnungsart">
               <option value="0" selected>${msg('statisch')}</option>
               <option value="4">${msg('Einflusslinien')}</option>
            </select>
         </p>

         <form method="dialog">
            <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}"
               >${msg('ok')}</sl-button
            >
            <sl-button
               id="Abbruch"
               value="cancel"
               @click="${this._dialog_abbruch}"
               >${msg('Abbrechen')}</sl-button
            >
         </form>
      </dialog>`;
   }

   _dialog_ok() {
      console.log('dialog_ok');
      const shadow = this.shadowRoot;
      if (shadow) {
         (
            shadow.getElementById('dialog_neue_eingabe') as HTMLDialogElement
         ).close('ok');
      }
   }

   _dialog_abbruch() {
      console.log('dialog_abbruch');
      const shadow = this.shadowRoot;
      if (shadow)
         (
            shadow.getElementById('dialog_neue_eingabe') as HTMLDialogElement
         ).close('cancel');
   }
}

