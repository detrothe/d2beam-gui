import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';
import { felder_css, haken_css, schmal_css } from '../styles/dialog-css';
import { ERSTE_VERFORMUNG, GROESSEN_STAB, groesse_text, lager_groesse, vorgabename_lager, vorgabename_stab } from '../pages/einflusslinien';
import { myFormat } from '../pages/utility';

// Dialog „Einflusslinie“ (Tab System, Berechnungsart Einflusslinien): die Einflusslinien eines Stabes (Größe N, V, M, u, w, φ und Stelle x)
// bzw. eines Lagers (Richtungen, die es hält). Oben die vorhandenen, darunter die neuen. Ein leerer Name bleibt leer gespeichert,
// die App bildet dann den Vorgabenamen. Bei der Eingabe über den Knopf (set_neu) kommt der Dialog zuerst, Stab oder Lager werden danach gepickt.

export interface TEinflussEintrag {
   nr: number          // Stab: Index in GROESSEN_STAB; Lager: 0 = x', 1 = z', 2 = φ
   x: number           // nur Stab
   name: string
}

@localized()
@customElement('dr-dialog_einflusslinie')
export class drDialogEinflusslinie extends LitElement {
   @state() private eintraege: { nr: number; x: string; name: string }[] = [];
   @state() private fehlertext = '';
   @state() private neu = false;        // Eingabe über den Knopf, Stab oder Lager stehen noch nicht fest
   @state() private am_lager = false;
   private fachwerk = false;
   private ID = 0;                      // Stab bzw. Knoten
   private phi = 0.0;                   // Drehung des Lagers
   private laenge = 0.0;                // Länge des elastischen Stabteils
   private biegestab = true;
   private moeglich = [true, true, true];

   static get styles() {
      return [
         css`
            p,
            h2,
            td {
               color: inherit;
            }

            input,
            select,
            button {
               font-size: 1rem;
            }

            input[type='number']::-webkit-inner-spin-button,
            input[type='number']::-webkit-outer-spin-button {
               -webkit-appearance: none;
               margin: 0;
            }

            input[type='number'] {
               -moz-appearance: textfield;
            }

            button.weg {
               flex: 0 0 auto;
               padding: 0.3rem 0.6rem;
               border: thin solid #888;
               border-radius: 4px;
            }

            .haken {
               display: flex;
               flex-wrap: wrap;
               gap: 0.4rem 1.5rem;
               margin: 0.6rem 0.5rem;
            }

            .haken b {
               flex: 0 0 8rem;
            }

            .trenner {
               border-top: thin solid rgb(128 128 128 / 0.5);
               padding-top: 0.3rem;
            }

            .fehler {
               color: #d00000;
               font-weight: bold;
            }

            dialog:not([open]) {
               display: none;
            }

            dialog[open] {
               width: 28rem;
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
         `,
         haken_css,
         felder_css,
         css`
            table.felder > tbody > tr {
               grid-template-columns: 10rem minmax(0, 1fr);
            }

            @media (max-width: 600px) {
               table.felder > tbody > tr {
                  grid-template-columns: 7rem minmax(0, 1fr);
               }
            }
         `,
         schmal_css,
      ];
   }

   //----------------------------------------------------------------------------------------------
   private _groesse(nr: number): string {
      if (this.am_lager) return lager_groesse(nr, this.phi);
      return groesse_text(GROESSEN_STAB[nr]);
   }

   //----------------------------------------------------------------------------------------------
   private _vorgabename(nr: number, x: string): string {
      if (this.am_lager) return vorgabename_lager(nr, this.phi, this.ID);
      let wert = this._zahl(x);
      if (!Number.isFinite(wert)) wert = 0.0;
      return vorgabename_stab(GROESSEN_STAB[nr], this.ID, wert, this.biegestab);
   }

   //----------------------------------------------------------------------------------------------
   private _zahl(text: string): number {
      const t = text.replace(/,/g, '.').trim();
      if (t === '') return NaN;
      return Number(t);
   }

   //----------------------------------------------------------------------------------------------
   private _stelle(text: string): number {
      // Stelle x; beim Fachwerkstab genau das Stabende, auch wenn die Länge gerundet eingegeben ist
      const x = this._zahl(text);
      if (!this.biegestab && Math.abs(x - this.laenge) < 0.001) return this.laenge;
      return x;
   }

   //----------------------------------------------------------------------------------------------
   private _moeglich_neu(): boolean[] {
      // Eingabe über den Knopf: was es am Stab bzw. am Lager geben kann, geprüft wird beim Picken
      if (this.am_lager) return [true, true, !this.fachwerk];
      return [true, !this.fachwerk, !this.fachwerk, true, true, !this.fachwerk];
   }

   //----------------------------------------------------------------------------------------------
   private _an_gewaehlt(ev: Event) {
      this.am_lager = (ev.target as HTMLSelectElement).value === 'lager';
      this.moeglich = this._moeglich_neu();
      this.fehlertext = '';
      for (const h of this.shadowRoot?.querySelectorAll('sl-checkbox.neu') as NodeListOf<any>) h.checked = false;
   }

   //----------------------------------------------------------------------------------------------
   private _titel(): string {
      if (this.am_lager) return msg(str`Lager an Knoten ${this.ID}`);
      if (!this.biegestab) return msg(str`Fachwerkstab ${this.ID}`);
      return msg(str`Stab ${this.ID}, elastische Länge ${myFormat(this.laenge, 0, 3)} m`);
   }

   //----------------------------------------------------------------------------------------------
   private _mit_x(nr: number): boolean {
      // Lager und die Normalkraft eines Fachwerkstabs haben keine Stelle x
      if (this.am_lager) return false;
      return this.biegestab || nr >= ERSTE_VERFORMUNG;
   }

   //----------------------------------------------------------------------------------------------
   private _haken(titel: string, richtungen: number[]) {
      if (richtungen.length === 0) return '';
      return html`<div class="haken">
            ${titel !== '' ? html`<b>${titel}</b>` : ''}
            ${richtungen.map((nr) => html`<sl-checkbox class="neu" data-nr=${nr}>${this._groesse(nr)}</sl-checkbox>`)}
         </div>`;
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const richtungen: number[] = [];              // Lager bzw. Schnittgrößen
      const verformungen: number[] = [];
      for (let nr = 0; nr < this.moeglich.length; nr++) {
         if (!this.moeglich[nr]) continue;
         if (nr < ERSTE_VERFORMUNG) richtungen.push(nr);
         else verformungen.push(nr);
      }
      const nur_enden = !this.neu && !this.am_lager && !this.biegestab;
      let platzhalter_x = '';
      if (this.neu) platzhalter_x = msg('leer = Stabmitte');
      let titel_1 = '';
      if (!this.am_lager) titel_1 = msg('Schnittgrößen');

      return html` <dialog id="dialog_einflusslinie">
         <h2>${msg('Einflusslinie')}</h2>
         ${this.neu ? html`
            <table class="felder">
               <tbody>
                  <tr>
                     <td>${msg('Gesucht an einem:')}</td>
                     <td>
                        <select id="id_an" @change=${this._an_gewaehlt}>
                           <option value="stab" ?selected=${!this.am_lager}>${msg('Stab')}</option>
                           <option value="lager" ?selected=${this.am_lager}>${msg('Lager')}</option>
                        </select>
                     </td>
                  </tr>
               </tbody>
            </table>` : html`<p id="id_titel"><b>${this._titel()}</b></p>`}

         ${this.eintraege.length > 0 ? html`<h3>${msg('Vorhandene Einflusslinien')}</h3>` : ''}
         ${this.eintraege.map((e, i) => html`
            <table class="felder ${i > 0 ? 'trenner' : ''}">
               <tbody>
                  <tr>
                     <td><b>${this._groesse(e.nr)}</b>${this._mit_x(e.nr) ? html`, x [m]:` : ''}</td>
                     <td>
                        ${this._mit_x(e.nr) ? html`<input type="number" step="any" min="0" class="alt_x" .value=${e.x}
                              @input=${(ev: Event) => { e.x = (ev.target as HTMLInputElement).value; this.requestUpdate(); }} />` : ''}
                        <button type="button" class="weg" title=${msg('Einflusslinie löschen')} @click=${() => this._loeschen(i)}>✕</button>
                     </td>
                  </tr>
                  <tr>
                     <td>${msg('Name:')}</td>
                     <td><input type="text" maxlength="40" class="alt_name" .value=${e.name} placeholder=${this._vorgabename(e.nr, e.x)}
                           @input=${(ev: Event) => { e.name = (ev.target as HTMLInputElement).value; }} /></td>
                  </tr>
               </tbody>
            </table>`)}

         ${this.neu ? '' : html`<h3>${msg('Neue Einflusslinie')}</h3>`}
         ${richtungen.length === 0 ? html`<p>${msg('Dieses Lager hält in keiner Richtung.')}</p>` : ''}
         ${this._haken(titel_1, richtungen)}
         ${this._haken(msg('Verformungen', { id: 'einfluss_verformungen' }), verformungen)}
         ${verformungen.length > 0 ? html`<p>${msg('Verformungen: u nach rechts, w nach unten, φ gegen den Uhrzeigersinn.')}</p>` : ''}
         ${nur_enden ? html`<p>${msg(str`Beim Fachwerkstab gibt es u und w nur an den Enden: x = 0 oder x = ${myFormat(this.laenge, 0, 3)} m. Für N ist x ohne Bedeutung.`)}</p>` : ''}
         <table class="felder">
            <tbody>
               <tr ?hidden=${this.am_lager} title=${msg('ab dem Beginn des elastischen Stabteils')}>
                  <td>${msg('Stelle')} x [m]:</td>
                  <td><input type="number" step="any" min="0" id="id_neu_x" placeholder=${platzhalter_x} /></td>
               </tr>
               <tr title=${msg('Ohne Eingabe bildet d2beam den Namen selbst, zum Beispiel „M Stab 3, x = 3 m“.')}>
                  <td>${msg('Name:')}</td>
                  <td><input type="text" maxlength="40" id="id_neu_name" placeholder=${msg('automatisch')} /></td>
               </tr>
            </tbody>
         </table>

         ${this.neu ? html`<p>${msg('Nach ok pickst du den Stab bzw. das Lager. Du kannst nacheinander mehrere picken, ein eingegebener Name gilt nur für das erste.')}</p>` : ''}
         <p class="fehler" id="id_fehler">${this.fehlertext}</p>

         <form method="dialog">
            <sl-button id="Anmeldung" value="ok" @click=${this._dialog_ok}>${msg('ok')}</sl-button>
            <sl-button id="Abbruch" value="cancel" @click=${this._dialog_abbruch}>${msg('Abbrechen')}</sl-button>
         </form>
      </dialog>`;
   }

   //----------------------------------------------------------------------------------------------
   private _dialog(): HTMLDialogElement {
      return this.shadowRoot?.getElementById('dialog_einflusslinie') as HTMLDialogElement;
   }

   //----------------------------------------------------------------------------------------------
   private _loeschen(i: number) {
      this.eintraege = this.eintraege.filter((_e, k) => k !== i);
      this.fehlertext = '';
   }

   //----------------------------------------------------------------------------------------------
   private _feld(id: string): HTMLInputElement {
      return this.shadowRoot?.getElementById(id) as HTMLInputElement;
   }

   //----------------------------------------------------------------------------------------------
   private _vorbelegen(eintraege: TEinflussEintrag[]) {
      this.eintraege = eintraege.map((e) => ({ nr: e.nr, x: String(e.x), name: e.name }));
      this.fehlertext = '';
      this.requestUpdate();
      this.updateComplete.then(() => {
         let x = this.laenge / 2.0;
         if (!this.biegestab) x = 0.0;
         this._feld('id_neu_x').value = String(Number(x.toFixed(3)));
         this._feld('id_neu_name').value = '';
         const haken = this.shadowRoot?.querySelectorAll('sl-checkbox.neu') as NodeListOf<any>;
         for (const h of haken) {
            h.checked = false;
            if (eintraege.length > 0) continue;
            if (haken.length === 1) h.checked = true;                                                   // nur eine Größe möglich
            if (!this.am_lager && !this.biegestab && Number(h.dataset.nr) === 0) h.checked = true;      // Fachwerkstab: N
         }
      });
   }

   //----------------------------------------------------------------------------------------------
   set_neu(fachwerk: boolean) {
      // Eingabe über den Knopf: die Werte vom letzten Mal bleiben stehen, der Name nicht
      this.neu = true;
      this.fachwerk = fachwerk;
      this.biegestab = true;
      this.phi = 0.0;
      this.eintraege = [];
      this.fehlertext = '';
      this.am_lager = this.letzte.am_lager;
      this.moeglich = this._moeglich_neu();
      this.updateComplete.then(() => {
         const wahl = this.shadowRoot?.getElementById('id_an') as HTMLSelectElement;
         if (this.am_lager) wahl.value = 'lager';
         else wahl.value = 'stab';
         this._feld('id_neu_x').value = this.letzte.x;
         this._feld('id_neu_name').value = '';
         for (const h of this.shadowRoot?.querySelectorAll('sl-checkbox.neu') as NodeListOf<any>) {
            h.checked = this.letzte.nrs.includes(Number(h.dataset.nr));
         }
      });
   }
   private letzte = { am_lager: false, nrs: [] as number[], x: '' };

   //----------------------------------------------------------------------------------------------
   get_neu(): { am_lager: boolean; nrs: number[]; x: number; name: string } {
      // x = NaN: Stabmitte
      return { am_lager: this.letzte.am_lager, nrs: this.letzte.nrs, x: this._zahl(this.letzte.x), name: this._feld('id_neu_name').value.trim() };
   }

   //----------------------------------------------------------------------------------------------
   private _neu_pruefen(): string {
      // Eingabe über den Knopf übernehmen, zurück kommt der Fehlertext
      const nrs: number[] = [];
      for (const h of this.shadowRoot?.querySelectorAll('sl-checkbox.neu') as NodeListOf<any>) if (h.checked) nrs.push(Number(h.dataset.nr));
      if (nrs.length === 0) return msg('Kreuze mindestens eine Größe an.');
      const x = this._feld('id_neu_x').value;
      if (!this.am_lager && this._zahl(x) < 0.0) return msg('Die Stelle x darf nicht negativ sein.');
      this.letzte = { am_lager: this.am_lager, nrs, x };
      return '';
   }

   //----------------------------------------------------------------------------------------------
   set_stab(ID: number, laenge: number, biegestab: boolean, eintraege: TEinflussEintrag[]) {
      this.neu = false;
      this.am_lager = false;
      this.ID = ID;
      this.laenge = laenge;
      this.biegestab = biegestab;
      this.moeglich = [true, biegestab, biegestab, true, true, biegestab];
      this._vorbelegen(eintraege);
   }

   //----------------------------------------------------------------------------------------------
   set_lager(knoten_ID: number, phi: number, moeglich: boolean[], eintraege: TEinflussEintrag[]) {
      this.neu = false;
      this.am_lager = true;
      this.ID = knoten_ID;
      this.phi = phi;
      this.laenge = 0.0;
      this.moeglich = moeglich;
      this._vorbelegen(eintraege);
   }

   //----------------------------------------------------------------------------------------------
   private _lesen(): { eintraege: TEinflussEintrag[]; fehler: string } {
      // vorhandene (geänderte) und neue Einträge; fehler leer = alles in Ordnung
      const eintraege: TEinflussEintrag[] = [];
      for (const e of this.eintraege) {
         let x = 0.0;
         if (this._mit_x(e.nr)) x = this._stelle(e.x);
         eintraege.push({ nr: e.nr, x, name: e.name.trim() });
      }
      const haken = this.shadowRoot?.querySelectorAll('sl-checkbox.neu') as NodeListOf<any>;
      const neue: number[] = [];
      for (const h of haken) if (h.checked) neue.push(Number(h.dataset.nr));
      const name = this._feld('id_neu_name').value.trim();
      for (const nr of neue) {
         let x = 0.0;
         if (this._mit_x(nr)) x = this._stelle(this._feld('id_neu_x').value);
         let name_neu = name;
         if (name !== '' && neue.length > 1) name_neu = name + ' ' + this._groesse(nr);    // ein Name für mehrere Größen
         eintraege.push({ nr, x, name: name_neu });
      }

      for (let i = 0; i < eintraege.length; i++) {
         const x = eintraege[i].x;
         if (!Number.isFinite(x) || x < 0.0 || x > this.laenge + 1.0e-9) {
            return { eintraege, fehler: msg(str`Die Stelle x muss zwischen 0 und ${myFormat(this.laenge, 0, 3)} m liegen.`) };
         }
         if (!this.am_lager && !this.biegestab && x !== 0.0 && x !== this.laenge) {
            return { eintraege, fehler: msg(str`Beim Fachwerkstab muss die Stelle x = 0 oder x = ${myFormat(this.laenge, 0, 3)} m sein.`) };
         }
         for (let j = 0; j < i; j++) {
            if (eintraege[j].nr === eintraege[i].nr && Math.abs(eintraege[j].x - x) < 1.0e-6) {
               return { eintraege, fehler: msg('Diese Einflusslinie gibt es an dieser Stelle schon.') };
            }
         }
      }
      if (this.eintraege.length === 0 && neue.length === 0 && this._anzahl_vorher === 0) {
         return { eintraege, fehler: msg('Kreuze mindestens eine Größe an.') };
      }
      return { eintraege, fehler: '' };
   }
   private _anzahl_vorher = 0;

   //----------------------------------------------------------------------------------------------
   get_eintraege(): TEinflussEintrag[] {
      return this._lesen().eintraege;
   }

   //----------------------------------------------------------------------------------------------
   show() {
      this._anzahl_vorher = this.eintraege.length;
      this._dialog().returnValue = '';         // sonst gälte nach Esc noch das letzte „ok“
      this._dialog().showModal();
   }

   //----------------------------------------------------------------------------------------------
   set_fokus(nr: number) {
      // angepickte Einflusslinie: Cursor in ihr erstes Feld, die Zahl ist markiert
      this.updateComplete.then(() => {
         let feld = this.shadowRoot?.querySelectorAll('input.alt_x')[nr] as HTMLInputElement | undefined;
         if (!feld) feld = this.shadowRoot?.querySelectorAll('input.alt_name')[nr] as HTMLInputElement | undefined;
         feld?.focus();
         feld?.select();
      });
   }

   //----------------------------------------------------------------------------------------------
   _dialog_ok() {
      if (this.neu) this.fehlertext = this._neu_pruefen();
      else this.fehlertext = this._lesen().fehler;
      if (this.fehlertext === '') this._dialog().close('ok');
   }

   //----------------------------------------------------------------------------------------------
   _dialog_abbruch() {
      this._dialog().close('cancel');
   }
}
