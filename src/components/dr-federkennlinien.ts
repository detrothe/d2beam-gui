// Liste der Federkennlinien im Tab Querschnitte mit Dialog zum Anlegen und Ändern
// (Daten in pages/federkennlinien.ts)

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import {
   FederArt,
   FederTyp,
   TFederkennlinie,
   einheit_federkraft,
   einheit_federsteifigkeit,
   fy_minus,
   kennlinie_beschreibung,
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
   @state() private typ: FederTyp = 'linear';
   @state() private symmetrisch = true;
   @state() private interaktion = 'keine';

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
            width: 24rem;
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
                       <span class="info">${k.art}, ${kennlinie_beschreibung(k, (x) => myFormat(x, 0, 6))}</span>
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
                     <select id="id_typ" @change=${this._typ_geaendert}>
                        <option value="linear">${msg('linear elastisch')}</option>
                        <option value="elastoplastisch">${msg('elastisch-plastisch')}</option>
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
               <tr ?hidden=${this.typ !== 'elastoplastisch'}>
                  <td></td>
                  <td>
                     <label><input type="checkbox" id="id_symmetrisch" style="width:auto" .checked=${this.symmetrisch}
                        @change=${this._symmetrisch_geaendert} /> ${msg('symmetrisch')}</label>
                  </td>
               </tr>
               <tr ?hidden=${this.typ !== 'elastoplastisch'}>
                  <td>F<sub>y+</sub></td>
                  <td>
                     <input type="number" step="any" id="id_fy_plus" pattern="[0-9.,eE+-]*" />
                     ${einheit_federkraft(this.art)}
                  </td>
               </tr>
               <tr ?hidden=${this.typ !== 'elastoplastisch' || this.symmetrisch}>
                  <td>F<sub>y-</sub></td>
                  <td>
                     <input type="number" step="any" id="id_fy_minus" pattern="[0-9.,eE+-]*" />
                     ${einheit_federkraft(this.art)}
                  </td>
               </tr>
               <tr ?hidden=${!this._mit_interaktion_feldern()}>
                  <td>${msg('M-N')}</td>
                  <td>
                     <select id="id_interaktion" @change=${this._interaktion_geaendert}>
                        <option value="keine">${msg('keine Interaktion')}</option>
                        <option value="rechteck">${msg('Rechteck: η = 1 − n²')}</option>
                        <option value="i_profil">${msg('I-Profil: η = 1,11 (1 − n)')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${!this._mit_interaktion_feldern() || this.interaktion === 'keine'}>
                  <td>N<sub>pl,${msg('Zug')}</sub></td>
                  <td><input type="number" step="any" id="id_npl_zug" pattern="[0-9.,eE+-]*" /> kN</td>
               </tr>
               <tr ?hidden=${!this._mit_interaktion_feldern() || this.interaktion === 'keine'}>
                  <td>N<sub>pl,${msg('Druck')}</sub></td>
                  <td><input type="number" step="any" id="id_npl_druck" pattern="[0-9.,eE+-]*" /> kN</td>
               </tr>
            </table>
            <p class="hinweis" ?hidden=${this.typ !== 'elastoplastisch'}>
               ${msg('Fließgrenzen mit dem Vorzeichen der Schnittgröße am Gelenk (Konvention I, an beiden Stabenden gleich): F_y+ > 0 für positive, F_y- < 0 für negative Schnittgrößen. Fließen wird nur bei „Materialeigenschaften nichtlinear“ berechnet, sonst linear mit c.')}
            </p>
            <p class="hinweis" ?hidden=${!this._mit_interaktion_feldern() || this.interaktion === 'keine'}>
               ${msg('Beide Fließmomente werden mit η(n) abgemindert, n = N / N_pl,Zug bzw. |N| / N_pl,Druck mit der Normalkraft N am Gelenk aus der Iteration. Ab n ≥ 1 ist η = 0.')}
            </p>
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

   private _typ_geaendert() {
      this.typ = (this.shadowRoot?.getElementById('id_typ') as HTMLSelectElement).value as FederTyp;
   }

   private _mit_interaktion_feldern(): boolean {
      return this.typ === 'elastoplastisch' && this.art === 'M';
   }

   private _interaktion_geaendert() {
      this.interaktion = (this.shadowRoot?.getElementById('id_interaktion') as HTMLSelectElement).value;
   }

   private _symmetrisch_geaendert() {
      this.symmetrisch = (this.shadowRoot?.getElementById('id_symmetrisch') as HTMLInputElement).checked;
   }

   private async _oeffnen(k: TFederkennlinie, alter_name: string | null) {
      this.alter_name = alter_name;
      this.art = k.art;
      this.typ = k.typ === 'polygon' ? 'linear' : k.typ;
      this.symmetrisch = k.symmetrisch;
      this.interaktion = k.interaktion === 'rechteck' || k.interaktion === 'i_profil' ? k.interaktion : 'keine';
      this.art_gesperrt = alter_name !== null && federkennlinie_verwendet(alter_name);
      await this.updateComplete;
      this._feld('id_name').value = k.name;
      (this.shadowRoot?.getElementById('id_art') as HTMLSelectElement).value = k.art;
      (this.shadowRoot?.getElementById('id_typ') as HTMLSelectElement).value = this.typ;
      this._feld('id_c').value = alter_name === null ? '' : String(k.c);
      this._feld('id_fy_plus').value = k.Fy_plus > 0 ? String(k.Fy_plus) : '';
      this._feld('id_fy_minus').value = fy_minus(k) < 0 ? String(fy_minus(k)) : '';
      (this.shadowRoot?.getElementById('id_interaktion') as HTMLSelectElement).value = this.interaktion;
      this._feld('id_npl_zug').value = k.Npl_zug > 0 ? String(k.Npl_zug) : '';
      this._feld('id_npl_druck').value = k.Npl_druck > 0 ? String(k.Npl_druck) : '';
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
      const zahl = (id: string) => Number(this._feld(id).value.replace(/,/g, '.'));
      const fy_plus = zahl('id_fy_plus');
      const fy_minus_wert = this.symmetrisch ? -fy_plus : zahl('id_fy_minus');
      if (this.typ === 'elastoplastisch') {
         if (!(fy_plus > 0) || !Number.isFinite(fy_plus)) {
            alertdialog('ok', msg('Die Fließgrenze F_y+ muss größer als null sein.'));
            return;
         }
         if (!(fy_minus_wert < 0) || !Number.isFinite(fy_minus_wert)) {
            alertdialog('ok', msg('Die Fließgrenze F_y- muss kleiner als null sein (Vorzeichen der Schnittgröße).'));
            return;
         }
      }
      const mit_ia = this._mit_interaktion_feldern() && this.interaktion !== 'keine';
      const npl_zug = zahl('id_npl_zug'), npl_druck = zahl('id_npl_druck');
      if (mit_ia && (!(npl_zug > 0) || !(npl_druck > 0) || !Number.isFinite(npl_zug) || !Number.isFinite(npl_druck))) {
         alertdialog('ok', msg('Für die M-N-Interaktion müssen N_pl,Zug und N_pl,Druck größer als null sein (Beträge).'));
         return;
      }
      const alt = this.alter_name === null ? null : get_federkennlinie(this.alter_name);
      const k = new TFederkennlinie();
      if (alt) Object.assign(k, alt);        // Felder späterer Stufen erhalten
      k.name = name;
      k.art = this.art_gesperrt && alt ? alt.art : this.art;
      k.typ = this.typ;
      k.c = c;
      if (this.typ === 'elastoplastisch') {
         k.symmetrisch = this.symmetrisch;
         k.Fy_plus = fy_plus;
         k.Fy_minus = fy_minus_wert;
         k.interaktion = mit_ia ? this.interaktion : 'keine';
         if (mit_ia) {
            k.Npl_zug = npl_zug;
            k.Npl_druck = npl_druck;
         }
      }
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
