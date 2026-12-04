// Liste der Federkennlinien im Tab Querschnitte mit Dialog zum Anlegen und Ändern
// (Daten in pages/federkennlinien.ts)

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import {
   FederArt,
   TFederkennlinie,
   einheit_federsteifigkeit,
   federkennlinie_loeschen,
   federkennlinie_setzen,
   federkennlinie_verwendet,
   federkennlinien,
   get_federkennlinie,
} from '../pages/federkennlinien';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { myFormat } from '../pages/utility';
import { global_css } from '../styles/global-css';
import { ICON_LOESCHEN } from '../pages/icon_loeschen';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

@localized()
@customElement('dr-federkennlinien')
export class drFederkennlinien extends LitElement {
   @state() private version = 0;              // zum Neuzeichnen der Liste
   @state() private art: FederArt = 'M';
   @state() private art_gesperrt = false;

   private alter_name: string | null = null;  // null: neue Kennlinie

   static get styles() {
      return [global_css, css`
         input,
         select {
            font-size: 1rem;
         }

         input {
            width: 8rem;
         }

         select {
            border-radius: 4px;
            border-width: 1px;
            padding: 0.3rem;
            max-width: 100%;
         }

         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         input[type='number'] {
            -moz-appearance: textfield;
         }

         .liste {
            margin-left: 3.45rem;
         }

         .zeile {
            display: flex;
            align-items: center;
         }

         .zeile .info {
            margin-left: 0.75rem;
         }

         .zeile sl-button {
            min-width: 8rem;
         }

         .info {
            font-size: 0.875rem;
         }

         .hinweis {
            font-size: 0.875rem;
         }

         td {
            padding: 2px 4px;
         }

         dialog:not([open]) {
            display: none;
         }

         dialog[open] {
            width: 22rem;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }
      `];
   }

   render() {
      void this.version;
      return html`
         <p>
            &nbsp;&nbsp;
            <sl-button @click=${this._neu}>${msg('neue Federkennlinie')}</sl-button>
         </p>
         <div class="liste">
            ${federkennlinien.length === 0
               ? html`<p class="info">${msg('noch keine Kennlinie definiert')}</p>`
               : federkennlinien.map(
                    (k) => html`<div class="zeile">
                       <sl-button title=${msg('ändern')} @click=${() => this._aendern(k.name)}>${k.name}</sl-button>
                       <button class="btn" title=${msg('Federkennlinie löschen')} @click=${() => this._loeschen(k.name)}>${unsafeHTML(ICON_LOESCHEN)}</button>
                       <span class="info">${k.art}, ${msg('linear')}, c = ${myFormat(k.c, 0, 6)} ${einheit_federsteifigkeit(k.art)}</span>
                    </div>`
                 )}
         </div>

         <dialog id="dialog_federkennlinie">
            <h2>${msg('Federkennlinie')}</h2>
            <table>
               <tr>
                  <td>${msg('Name')}</td>
                  <td><input type="text" id="id_name" /></td>
               </tr>
               <tr>
                  <td>${msg('Art')}</td>
                  <td>
                     <select id="id_art" ?disabled=${this.art_gesperrt} @change=${this._art_geaendert}>
                        <option value="N">${msg('Normalkraftfeder (N)')}</option>
                        <option value="V">${msg('Querkraftfeder (V)')}</option>
                        <option value="M">${msg('Drehfeder (M)')}</option>
                     </select>
                  </td>
               </tr>
               <tr>
                  <td>${msg('Kennlinie')}</td>
                  <td>
                     <select id="id_typ">
                        <option value="linear">${msg('linear elastisch')}</option>
                        <option value="elastoplastisch" disabled>${msg('elastisch-plastisch (folgt)')}</option>
                        <option value="polygon" disabled>${msg('Polygon (folgt)')}</option>
                     </select>
                  </td>
               </tr>
               <tr>
                  <td>c</td>
                  <td>
                     <input type="number" step="any" id="id_c" pattern="[0-9.,eE+-]*" />
                     ${einheit_federsteifigkeit(this.art)}
                  </td>
               </tr>
            </table>
            <p class="hinweis" ?hidden=${!this.art_gesperrt}>
               ${msg('Die Art kann nicht geändert werden, solange die Kennlinie an Stäben verwendet wird.')}
            </p>
            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${this._abbruch}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
      `;
   }

   /** nach Laden einer Datei, neuer Eingabe usw. aufrufen */
   aktualisieren() {
      this.version++;
   }

   private _dialog(): HTMLDialogElement {
      return this.shadowRoot?.getElementById('dialog_federkennlinie') as HTMLDialogElement;
   }

   private _feld(id: string): HTMLInputElement {
      return this.shadowRoot?.getElementById(id) as HTMLInputElement;
   }

   private _art_geaendert() {
      this.art = (this.shadowRoot?.getElementById('id_art') as HTMLSelectElement).value as FederArt;
   }

   private async _oeffnen(k: TFederkennlinie, alter_name: string | null) {
      this.alter_name = alter_name;
      this.art = k.art;
      this.art_gesperrt = alter_name !== null && federkennlinie_verwendet(alter_name);
      await this.updateComplete;
      this._feld('id_name').value = k.name;
      (this.shadowRoot?.getElementById('id_art') as HTMLSelectElement).value = k.art;
      (this.shadowRoot?.getElementById('id_typ') as HTMLSelectElement).value = 'linear';
      this._feld('id_c').value = alter_name === null ? '' : String(k.c);
      this._dialog().showModal();
   }

   private _neu() {
      const k = new TFederkennlinie();
      let n = federkennlinien.length + 1;
      while (get_federkennlinie('Feder ' + n)) n++;
      k.name = 'Feder ' + n;
      this._oeffnen(k, null);
   }

   private _aendern(name: string) {
      const k = get_federkennlinie(name);
      if (k) this._oeffnen(k, name);
   }

   private async _loeschen(name: string) {
      if (federkennlinie_verwendet(name)) {
         alertdialog('ok', msg(str`Die Kennlinie ${name} wird an Stäben verwendet und kann nicht gelöscht werden.`));
         return;
      }
      federkennlinie_loeschen(name);
      this.aktualisieren();
   }

   private _ok() {
      const name = this._feld('id_name').value.trim();
      const c = Number(this._feld('id_c').value.replace(/,/g, '.'));
      if (name === '') {
         alertdialog('ok', msg('Bitte einen Namen eingeben.'));
         return;
      }
      if (name !== this.alter_name && get_federkennlinie(name)) {
         alertdialog('ok', msg(str`Eine Kennlinie mit dem Namen ${name} gibt es schon.`));
         return;
      }
      if (!(c > 0) || !Number.isFinite(c)) {
         alertdialog('ok', msg('Die Federsteifigkeit c muss größer als null sein. Für ein Gelenk ohne Feder keine Kennlinie wählen.'));
         return;
      }
      const alt = this.alter_name === null ? null : get_federkennlinie(this.alter_name);
      const k = new TFederkennlinie();
      if (alt) Object.assign(k, alt);        // Felder späterer Stufen erhalten
      k.name = name;
      k.art = this.art_gesperrt && alt ? alt.art : this.art;
      k.typ = 'linear';
      k.c = c;
      federkennlinie_setzen(k, this.alter_name);
      this._dialog().close('ok');
      this.aktualisieren();
      berechnungErforderlich(true);
      window.dispatchEvent(new Event('federkennlinien_geaendert'));
   }

   private _abbruch() {
      this._dialog().close('cancel');
   }
}
