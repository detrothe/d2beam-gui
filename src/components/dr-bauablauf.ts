// Bauablauf (Stufe 6c): je Bauphase eine Zeile mit Knopf, der den Dialog für Systemänderung, Schritte und Dauer
// öffnet. Steht im Tab Kombinationen unter der Tabelle „Bauablauf“ (Bezeichnung und Lastfaktoren), Daten in
// pages/kombination_nl.ts (bauablauf).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import {
   TBauphase,
   type EinbauModus,
   bau_modus,
   bau_versatz,
   set_bau_versatz,
   stabliste,
   gelenkliste,
   get_bauphase,
   bauphase_text,
   bauablauf_zeilen_verschieben,
   kombination_nl_anzeige_aktualisieren,
} from '../pages/kombination_nl';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { global_css } from '../styles/global-css';
import { filter_gelenkliste, filter_idliste } from './eingabe_filter';
import { haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

@localized()
@customElement('dr-bauablauf')
export class drBauablauf extends LitElement {
   @state() private version = 0;
   @state() private index = 0;                   // Phase im Dialog (0-basiert)
   @state() private kriechen = false;            // Bauzustände mit Kriechen und Schwinden (Tab Haupt): Dauer zeigen

   private zeilen_alt: string[][] = [];          // Inhalt der Tabelle beim letzten Abgleich

   static get styles() {
      return [global_css, haken_css, css`
         input,
         select {
            font-size: 1rem;
         }

         input {
            width: 12rem;
         }

         select {
            border-radius: 4px;
            border-width: 1px;
            padding: 0.3rem;
         }

         .liste {
            margin-left: 0.5rem;
         }

         .zeile {
            display: flex;
            align-items: center;
            margin: 2px 0;
         }

         .zeile sl-button {
            min-width: 4rem;
         }

         .info {
            margin-left: 0.75rem;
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
      `];
   }

   connectedCallback() {
      super.connectedCallback();
      const root = this.getRootNode() as ShadowRoot;
      setTimeout(() => {
         const tab = root.getElementById?.('id_bauablauf_tabelle');
         tab?.addEventListener('rows-changed', () => this.abgleichen());
         tab?.addEventListener('input', () => { this.zeilen_alt = this.tabellenzeilen(); this.version++; });
         this.zeilen_alt = this.tabellenzeilen();
         this.version++;
      }, 0);
   }

   private tabellenzeilen(): string[][] {
      const root = this.getRootNode() as ShadowRoot;
      const table = root.getElementById?.('id_bauablauf_tabelle')?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
      const zeilen: string[][] = [];
      if (!table) return zeilen;
      for (let i = 1; i < table.rows.length; i++) {
         const z: string[] = [];
         for (let j = 1; j < table.rows[i].cells.length; j++) {
            z.push((table.rows[i].cells[j].firstElementChild as HTMLInputElement | null)?.value ?? '');
         }
         zeilen.push(z);
      }
      return zeilen;
   }

   private abgleichen() {
      const neu = this.tabellenzeilen();
      bauablauf_zeilen_verschieben(this.zeilen_alt, neu);
      this.zeilen_alt = neu;
      this.version++;
      kombination_nl_anzeige_aktualisieren();      // Verweise der Kombinationen auf Bauphasen
   }

   /** nach Einlesen einer Datei, neuer Eingabe, Ändern der Zeilenzahl */
   aktualisieren() {
      setTimeout(() => {
         this.zeilen_alt = this.tabellenzeilen();
         this.version++;
      }, 0);
   }

   render() {
      void this.version;
      const zeilen = this.tabellenzeilen();
      if (zeilen.length === 0) return html``;
      return html`
         <p class="hinweis">
            <sl-checkbox .checked=${bau_versatz} @sl-change=${this._versatz_geaendert}>
               ${msg('Versatz beim Einbau in die verformte Lage ansetzen (Exzentrizität)')}</sl-checkbox>
         </p>
         <div class="liste">
            ${zeilen.map((z, i) => {
               const name = z[0] ? ' (' + z[0] + ')' : '';
               return html`<div class="zeile">
                  <sl-button title=${msg('Systemänderung und Dauer der Bauphase ändern')}
                     @click=${() => this._aendern(i)}>B${i + 1}</sl-button>
                  <span class="info">${name} ${bauphase_text(get_bauphase(i))}</span>
               </div>`;
            })}
         </div>

         <dialog id="dialog_bauphase">
            <h2>${msg('Bauphase')} ${this.index + 1}</h2>
            <table>
               <tr>
                  <td>${msg('Lasten in Schritten')}</td>
                  <td><input type="number" step="1" min="1" id="id_n" style="width: 6rem" /></td>
               </tr>
               <tr>
                  <td>${msg('Stäbe einbauen')}</td>
                  <td><input type="text" id="id_stab_ein" autocapitalize="off" autocomplete="off" @input=${filter_idliste} placeholder="3; 5-7" /></td>
               </tr>
               <tr>
                  <td>${msg('Einbau')}</td>
                  <td>
                     <select id="id_einbau">
                        <option value="lage">${msg('Lage folgt, Höhe Soll')}</option>
                        <option value="soll">${msg('Soll')}</option>
                        <option value="folgt">${msg('folgt (x und z)')}</option>
                     </select>
                  </td>
               </tr>
               <tr>
                  <td>${msg('Stäbe ausbauen')}</td>
                  <td><input type="text" id="id_stab_aus" autocapitalize="off" autocomplete="off" @input=${filter_idliste} placeholder="8" /></td>
               </tr>
               <tr>
                  <td>${msg('Lager setzen')}</td>
                  <td><input type="text" id="id_lager_ein" autocapitalize="off" autocomplete="off" @input=${filter_idliste} placeholder="${msg('Knoten-IDs')}" /></td>
               </tr>
               <tr>
                  <td>${msg('Lager entfernen')}</td>
                  <td><input type="text" id="id_lager_aus" autocapitalize="off" autocomplete="off" @input=${filter_idliste} placeholder="${msg('Knoten-IDs')}" /></td>
               </tr>
               <tr>
                  <td>${msg('Gelenke schließen')}</td>
                  <td><input type="text" id="id_gelenk_zu" autocapitalize="off" autocomplete="off" @input=${filter_gelenkliste} placeholder="3; 4a; 5e" /></td>
               </tr>
               <tr>
                  <td>${msg('Gelenke öffnen')}</td>
                  <td><input type="text" id="id_gelenk_auf" autocapitalize="off" autocomplete="off" @input=${filter_gelenkliste} placeholder="6e" /></td>
               </tr>
               <tr ?hidden=${!this.kriechen}>
                  <td>${msg('Dauer (Kriechen, Schwinden)')}</td>
                  <td><input type="number" step="any" id="id_dauer" style="width: 6rem" /> ${msg('Tage')}</td>
               </tr>
               <tr ?hidden=${!this.kriechen}>
                  <td>${msg('Δφ je Zeitschritt höchstens')}</td>
                  <td><input type="number" step="any" id="id_dphi" style="width: 6rem" /></td>
               </tr>
            </table>
            <p class="hinweis">
               ${msg('Die Systemänderung gilt zu Beginn der Phase, vor ihren Lasten. Stäbe (Stab-IDs, z. B. 3; 5-7) werden spannungslos eingebaut bzw. ausgebaut; die Kräfte ausgebauter Stäbe gehen als Last auf das Restsystem. Stäbe, die in keiner Phase eingebaut werden, sind von Anfang an da. Neue Knoten liegen beim Einbau auf der Sollkoordinate (Soll), folgen dem verschobenen Anschlussknoten am selben Stab nur in x (Lage folgt, Höhe Soll, Ortbeton) oder in x und z (folgt, Fertigteile).')}
            </p>
            <p class="hinweis">
               ${msg('Lager (Knoten-IDs): das im Knotendialog eingegebene Lager hält den Knoten ab dieser Phase dort fest, wo er gerade ist; beim Entfernen wird die Lagerkraft zur Last. Gelenke (Stab-ID, a = Anfang, e = Ende, ohne Buchstabe beide Enden): die in den Stabeigenschaften eingegebenen Gelenke werden geschlossen (ab dann biegesteif, ohne Kraft aus der bisherigen Verdrehung) bzw. geöffnet (das Moment wird zur Last). Ein geschlossenes Gelenk ist bis zur Phase offen, ein geöffnetes bis dahin geschlossen. Die Knoten- und Stab-IDs lassen sich im Tab System unter „Weitere Werkzeuge“, „Einblenden“ anzeigen.')}
            </p>
            <p class="hinweis" ?hidden=${!this.kriechen}>
               ${msg('Dauer: Zeit in Tagen nach dem Aufbringen der Lasten dieser Phase, bevor die nächste beginnt. In dieser Zeit kriechen und schwinden die Stäbe, deren Querschnitt Betonparameter (EC 2, Anhang B) hat. Die Zeitschritte werden so gewählt, dass die Kriechzahl je Schritt höchstens um Δφ wächst und das Betonalter um höchstens 50 %. 0 = keine Zeit.')}
            </p>
            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${this._abbruch}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
      `;
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   private _dialog(): HTMLDialogElement {
      return this._el<HTMLDialogElement>('dialog_bauphase');
   }

   private async _aendern(i: number) {
      this.index = i;
      const p = get_bauphase(i);
      this.kriechen = bau_modus === 2;
      await this.updateComplete;
      this._el<HTMLInputElement>('id_n').value = String(p.n_schritte);
      this._el<HTMLInputElement>('id_stab_ein').value = p.stab_ein;
      this._el<HTMLInputElement>('id_stab_aus').value = p.stab_aus;
      this._el<HTMLSelectElement>('id_einbau').value = p.einbau;
      this._el<HTMLInputElement>('id_lager_ein').value = p.lager_ein;
      this._el<HTMLInputElement>('id_lager_aus').value = p.lager_aus;
      this._el<HTMLInputElement>('id_gelenk_zu').value = p.gelenk_zu;
      this._el<HTMLInputElement>('id_gelenk_auf').value = p.gelenk_auf;
      this._el<HTMLInputElement>('id_dauer').value = String(p.dauer);
      this._el<HTMLInputElement>('id_dphi').value = String(p.dphi);
      this._dialog().showModal();
   }

   private _versatz_geaendert(e: Event) {
      set_bau_versatz((e.target as HTMLInputElement).checked);
      berechnungErforderlich(true);
   }

   private _ok() {
      const text = (id: string) => this._el<HTMLInputElement>(id).value.trim();
      const zahl = (id: string) => Number(text(id).replace(/,/g, '.'));
      const neu = new TBauphase();
      neu.n_schritte = Math.round(zahl('id_n'));
      neu.stab_ein = text('id_stab_ein');
      neu.stab_aus = text('id_stab_aus');
      neu.einbau = this._el<HTMLSelectElement>('id_einbau').value as EinbauModus;
      neu.lager_ein = text('id_lager_ein');
      neu.lager_aus = text('id_lager_aus');
      neu.gelenk_zu = text('id_gelenk_zu');
      neu.gelenk_auf = text('id_gelenk_auf');
      neu.dauer = zahl('id_dauer');
      neu.dphi = zahl('id_dphi');
      if (!(neu.n_schritte >= 1)) { alertdialog('ok', msg('Die Anzahl der Schritte muss mindestens 1 sein.')); return; }
      if ([neu.stab_ein, neu.stab_aus, neu.lager_ein, neu.lager_aus].some((t) => stabliste(t) === null)) {
         alertdialog('ok', msg('Bitte die Stäbe bzw. Knoten als IDs eingeben, durch ; getrennt, Bereiche mit Bindestrich (z. B. 3; 5-7).')); return;
      }
      if (gelenkliste(neu.gelenk_zu) === null || gelenkliste(neu.gelenk_auf) === null) {
         alertdialog('ok', msg('Bitte die Gelenke als Stab-IDs eingeben, mit a für den Anfang bzw. e für das Ende (z. B. 3; 4a; 5e).')); return;
      }
      if (!(neu.dauer >= 0)) { alertdialog('ok', msg('Die Dauer muss eine Zahl größer oder gleich null sein.')); return; }
      if (!(neu.dphi > 0)) { alertdialog('ok', msg('Δφ muss größer als null sein.')); return; }
      Object.assign(get_bauphase(this.index), neu);
      berechnungErforderlich(true);
      this.version++;
      this._dialog().close('ok');
   }

   private _abbruch() {
      this._dialog().close('cancel');
   }
}
