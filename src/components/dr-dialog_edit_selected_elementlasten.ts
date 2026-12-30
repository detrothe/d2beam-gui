import { umfang_css } from '../styles/umfang-css';
import { stufe_sichtbar } from '../pages/umfang_zustand';
import { LitElement, css, html } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';

import { SlRadio, SlRadioGroup } from '@shoelace-style/shoelace';

@localized()
@customElement('dr-dialog_edit_selected_elementlasten')
export class drDialogEdit_selected_elementlasten extends LitElement {
   @property({ type: String }) title = 'Kopieren';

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
            color: black;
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
            width: 18rem;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }
      `];
   }

   constructor() {
      super();
   }

   //----------------------------------------------------------------------------------------------

   render() {
      return html` <dialog id="dialog_edit_selected_elementloads">
         <h2>${msg('Selektierte Elementlasten editieren')}</h2>

         <sl-radio-group id="id_option" label=${msg('Was soll geändert werden?')} name="a" value="0" @sl-change="${this._handleChange}">
            <sl-radio id="id_option_lastfall" class="nur_kombi" value="0">${msg('nur Lastfall')}</sl-radio>
            <sl-radio value="1">${msg('nur Werte der Streckenlasten')}</sl-radio>
            <sl-radio value="2">${msg('alles')}</sl-radio>
         </sl-radio-group>

         <div id="id_div">
            <p>
               ${msg('neuer Lastfall:')}
               <input type="number" id="id_lf" name="lf" pattern="[0-9]*" value="1" /> &nbsp;
            </p>
         </div>

         <div id="id_div_p" style="display: none;">
            <p>${msg('Leeres Feld: Wert bleibt unverändert.')}</p>
            <p>
               p<sub>a</sub>
               <input type="number" step="any" id="id_pa" name="pa" pattern="[0-9.,eE+-]*" value="" />
               [kN/m]<br />
               p<sub>e</sub>
               <input type="number" step="any" id="id_pe" name="pa" pattern="[0-9.,eE+-]*" value="" />
               [kN/m]
            </p>
         </div>

         <p id="id_div_alles" style="display: none;">
            ${msg('Im folgenden Dialog Elementlast wird der Lasttyp gewählt. Geändert werden nur die selektierten Lasten dieses Typs, alle Werte werden übernommen.')}
         </p>
         <br />

         <form method="dialog">
            <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">${msg('ok')}</sl-button>
            <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
         </form>
      </dialog>`;
   }

   _dialog_ok() {
      console.log('dialog_ok');
      const shadow = this.shadowRoot;
      if (shadow) {
         (shadow.getElementById('dialog_edit_selected_elementloads') as HTMLDialogElement).close('ok');
      }
   }

   _dialog_abbruch() {
      console.log('dialog_abbruch');
      const shadow = this.shadowRoot;
      if (shadow) (shadow.getElementById('dialog_edit_selected_elementloads') as HTMLDialogElement).close('cancel');
   }

   umfang_anwenden() {
      // ohne Kombinationen gibt es nur den Lastfall 1, die Auswahl „nur Lastfall“ entfällt
      const gruppe = this.shadowRoot?.getElementById('id_option') as SlRadioGroup;
      const radio = this.shadowRoot?.getElementById('id_option_lastfall') as SlRadio;
      radio.disabled = !stufe_sichtbar('B');
      if (radio.disabled && gruppe.value === '0') {
         gruppe.value = '1';
         this._handleChange();
      }
   }

   get_lastfall(): number {
      let el = this.shadowRoot?.getElementById('id_lf') as HTMLInputElement;
      return Number(el.value.replace(/,/g, '.').trim());
   }

   set_lastfall(wert: number) {
      let el = this.shadowRoot?.getElementById('id_lf') as HTMLInputElement;
      el.value = String(wert);
   }

   get_option() {
      let el = this.shadowRoot?.getElementById('id_option') as SlRadioGroup;
      return Number(el.value);
   }


   // null: Feld leer (oder ungültig), Wert soll unverändert bleiben
   private _wert_oder_null(id: string): number | null {
      const text = (this.shadowRoot?.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim();
      if (text === '') return null;
      const wert = Number(text);
      return isFinite(wert) ? wert : null;
   }

   get_pa(): number | null {
      return this._wert_oder_null('id_pa');
   }
   get_pe(): number | null {
      return this._wert_oder_null('id_pe');
   }

   /** p-Felder leeren: leer heißt beim Übernehmen „unverändert“ */
   leere_p_felder() {
      (this.shadowRoot?.getElementById('id_pa') as HTMLInputElement).value = '';
      (this.shadowRoot?.getElementById('id_pe') as HTMLInputElement).value = '';
   }


   _handleChange() {

      let wert = (this.shadowRoot?.getElementById('id_option') as SlRadioGroup).value;

      let el = this.shadowRoot?.getElementById('id_div') as HTMLDivElement;
      el.style.display = 'none';
      el = this.shadowRoot?.getElementById('id_div_p') as HTMLDivElement;
      el.style.display = 'none';
      el = this.shadowRoot?.getElementById('id_div_alles') as HTMLDivElement;
      el.style.display = 'none';

      if (wert === '0') {
         let el = this.shadowRoot?.getElementById('id_div') as HTMLDivElement;
         el.style.display = 'block';
      } else if (wert === '1') {
         let el = this.shadowRoot?.getElementById('id_div_p') as HTMLDivElement;
         el.style.display = 'block';
      } else if (wert === '2') {
         let el = this.shadowRoot?.getElementById('id_div_alles') as HTMLElement;
         el.style.display = 'block';
      }
   }
}
