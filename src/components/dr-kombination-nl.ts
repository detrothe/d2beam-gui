// Kombinationen mit Ausgangszustand und Laststeigerung (Stufe 4): je Kombination eine Zeile mit Knopf, der den
// Dialog öffnet. Steht im Tab Kombinationen unter der Tabelle (Daten in pages/kombination_nl.ts).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import {
   TKombinationNL,
   type Aufbringen,
   type EinbauModus,
   bau_versatz,
   set_bau_versatz,
   stabliste,
   gelenkliste,
   get_kombination_nl,
   ist_standard,
   kombination_nl_text,
   kombination_nl_zeilen_verschieben,
   zyklus_ziele,
} from '../pages/kombination_nl';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { global_css } from '../styles/global-css';

@localized()
@customElement('dr-kombination-nl')
export class drKombinationNL extends LitElement {
   @state() private version = 0;
   @state() private aufbringen: Aufbringen = 'voll';
   @state() private index = 0;                   // Kombination im Dialog (0-basiert)
   @state() private bauphase = false;

   private zeilen_alt: string[][] = [];          // Inhalt der Kombinationstabelle beim letzten Abgleich

   static get styles() {
      return [global_css, css`
         input,
         select {
            font-size: 1rem;
         }

         input {
            width: 7rem;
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
            width: 26rem;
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
      // Zeilen der Kombinationstabelle gelöscht/eingefügt oder Texte geändert: Liste nachziehen
      const root = this.getRootNode() as ShadowRoot;
      setTimeout(() => {
         const tab = root.getElementById?.('id_kombinationen_tabelle');
         tab?.addEventListener('rows-changed', () => this.abgleichen());
         tab?.addEventListener('input', () => { this.zeilen_alt = this.tabellenzeilen(); this.version++; });
         this.zeilen_alt = this.tabellenzeilen();
         this.version++;
      }, 0);
   }

   private tabellenzeilen(): string[][] {
      const root = this.getRootNode() as ShadowRoot;
      const table = root.getElementById?.('id_kombinationen_tabelle')?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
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
      kombination_nl_zeilen_verschieben(this.zeilen_alt, neu);
      this.zeilen_alt = neu;
      this.version++;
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
      return html`
         <p><b>${msg('Ausgangszustand und Laststeigerung')}</b></p>
         <p class="hinweis">
            ${msg('Nur bei Theorie II. Ordnung oder nichtlinearen Materialeigenschaften. Eine Kombination kann vom Ende einer vorherigen Kombination ausgehen (deren Lasten bleiben stehen) und ihre eigenen Lasten voll aufbringen oder schrittweise steigern, bis λmax oder bis zum Versagen (Traglastfaktor). Mit Wegsteuerung lässt sich die Last-Verformungs-Kurve auch über den Höchstwert hinaus verfolgen.')}
         </p>
         <p class="hinweis" ?hidden=${!zeilen.some((_, i) => get_kombination_nl(i).bauphase)}>
            <label><input type="checkbox" style="width: auto" .checked=${bau_versatz} @change=${this._versatz_geaendert} />
               ${msg('Bauphasen: Versatz beim Einbau in die verformte Lage ansetzen (Exzentrizität)')}</label>
         </p>
         <div class="liste">
            ${zeilen.map((z, i) => {
               const k = get_kombination_nl(i);
               const name = z[0] ? ' (' + z[0] + ')' : '';
               return html`<div class="zeile">
                  <sl-button size="small" title=${msg('Ausgangszustand und Laststeigerung ändern')}
                     @click=${() => this._aendern(i)}>K${i + 1}</sl-button>
                  <span class="info">${name} ${ist_standard(k) && k.kontrollknoten === '' ? msg('unbelastet, voll') : kombination_nl_text(k)}</span>
               </div>`;
            })}
         </div>

         <dialog id="dialog_kombination_nl">
            <h2>${msg('Kombination')} ${this.index + 1}</h2>
            <table>
               <tr>
                  <td>${msg('Ausgangszustand')}</td>
                  <td>
                     <select id="id_ausgang">
                        <option value="0">${msg('unbelastet')}</option>
                        ${Array.from({ length: this.index }, (_, j) => html`<option value=${j + 1}>${msg('Ende von')} K${j + 1}</option>`)}
                     </select>
                  </td>
               </tr>
               <tr>
                  <td>${msg('Lasten aufbringen')}</td>
                  <td>
                     <select id="id_aufbringen" @change=${this._aufbringen_geaendert}>
                        <option value="voll">${msg('voll')}</option>
                        <option value="steigern">${msg('steigern (Traglast)')}</option>
                        <option value="weg">${msg('Wegsteuerung')}</option>
                        <option value="zyklisch">${msg('zyklisch (Wegsteuerung)')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${this.aufbringen === 'steigern'}>
                  <td>${this.aufbringen === 'zyklisch' ? msg('Schritte je Abschnitt') : msg('Anzahl Schritte')}</td>
                  <td><input type="number" step="1" min="1" id="id_n" /></td>
               </tr>
               <tr ?hidden=${this.aufbringen !== 'steigern'}>
                  <td>Δλ</td>
                  <td><input type="number" step="any" id="id_dlambda" /></td>
               </tr>
               <tr ?hidden=${this.aufbringen !== 'steigern'}>
                  <td>λ<sub>max</sub></td>
                  <td><input type="number" step="any" id="id_lambda_max" /></td>
               </tr>
               <tr ?hidden=${this.aufbringen !== 'weg'}>
                  <td>${msg('Zielverschiebung [mm bzw. mrad]')}</td>
                  <td><input type="number" step="any" id="id_u_ziel" /></td>
               </tr>
               <tr ?hidden=${this.aufbringen !== 'zyklisch'}>
                  <td>${msg('Zielverschiebungen [mm bzw. mrad]')}</td>
                  <td><input type="text" id="id_zyklus" style="width: 12rem" placeholder="10; -10; 20; -20" /></td>
               </tr>
               <tr>
                  <td>${msg('Kontrollknoten (ID)')}</td>
                  <td><input type="text" id="id_kontrollknoten" /></td>
               </tr>
               <tr>
                  <td>${msg('Richtung')}</td>
                  <td>
                     <select id="id_richtung">
                        <option value="0">u (x)</option>
                        <option value="1">w (z)</option>
                        <option value="2">φ</option>
                     </select>
                  </td>
               </tr>
               <tr>
                  <td>${msg('Bauphase')}</td>
                  <td><input type="checkbox" id="id_bauphase" style="width: auto" @change=${this._bauphase_geaendert} />
                     ${msg('System ändert sich')}</td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Stäbe einbauen')}</td>
                  <td><input type="text" id="id_stab_ein" style="width: 12rem" placeholder="3; 5-7" /></td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Einbau')}</td>
                  <td>
                     <select id="id_einbau">
                        <option value="lage">${msg('Lage folgt, Höhe Soll')}</option>
                        <option value="soll">${msg('Soll')}</option>
                        <option value="folgt">${msg('folgt (x und z)')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Stäbe ausbauen')}</td>
                  <td><input type="text" id="id_stab_aus" style="width: 12rem" placeholder="8" /></td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Lager setzen')}</td>
                  <td><input type="text" id="id_lager_ein" style="width: 12rem" placeholder="${msg('Knoten-IDs')}" /></td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Lager entfernen')}</td>
                  <td><input type="text" id="id_lager_aus" style="width: 12rem" placeholder="${msg('Knoten-IDs')}" /></td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Gelenke schließen')}</td>
                  <td><input type="text" id="id_gelenk_zu" style="width: 12rem" placeholder="3; 4a; 5e" /></td>
               </tr>
               <tr ?hidden=${!this.bauphase}>
                  <td>${msg('Gelenke öffnen')}</td>
                  <td><input type="text" id="id_gelenk_auf" style="width: 12rem" placeholder="6e" /></td>
               </tr>
               <tr>
                  <td>${msg('Dauer (Kriechen, Schwinden)')}</td>
                  <td><input type="text" id="id_dauer" style="width: 6rem" /> ${msg('Tage')}</td>
               </tr>
               <tr>
                  <td>${msg('Δφ je Zeitschritt höchstens')}</td>
                  <td><input type="text" id="id_dphi" style="width: 6rem" /></td>
               </tr>
            </table>
            <p class="hinweis">
               ${msg('Dauer: Zeit in Tagen, die nach dem Aufbringen der Lasten dieser Kombination vergeht, bevor die nächste Kombination der Kette beginnt. In dieser Zeit kriechen und schwinden die Stäbe, deren Querschnitt Betonparameter (EC 2, Anhang B) hat. Die Zeitschritte werden so gewählt, dass die Kriechzahl der Lastspannungen je Schritt höchstens um Δφ wächst und das Betonalter um höchstens 50 %. 0 = keine Zeit.')}
            </p>
            <p class="hinweis" ?hidden=${!this.bauphase}>
               ${msg('Bauphase: Stäbe (Nummern der Eingabestäbe, z. B. 3; 5-7) werden zu Beginn dieser Kombination spannungslos eingebaut bzw. ausgebaut; ihre Kräfte gehen dann als Last auf das Restsystem. Stäbe, die in keiner Bauphase eingebaut werden, sind von Anfang an da. Neue Knoten liegen beim Einbau auf der Sollkoordinate (Soll), folgen dem verschobenen Anschlussknoten am selben Stab nur in x (Lage folgt, Höhe Soll, Ortbeton) oder in x und z (folgt, Fertigteile). Kombinationen, deren Kette keine Bauphase enthält, rechnen am Endsystem (ohne ausgebaute Stäbe).')}
               ${msg('Lager (Knoten-IDs): das im Knotendialog eingegebene Lager des Knotens (starre Richtungen und Federn) hält den Knoten ab dieser Phase dort fest, wo er gerade ist; beim Entfernen wird die Lagerkraft zur Last. Gelenke (Stabnummer, a = Anfang, e = Ende, ohne Buchstabe beide Enden): die in den Stabeigenschaften eingegebenen Gelenke werden geschlossen (ab dann biegesteif, ohne Kraft aus der bisherigen Verdrehung) bzw. geöffnet (das Moment wird zur Last). Ein geschlossenes Gelenk ist bis zur Phase offen, ein geöffnetes bis dahin geschlossen.')}
            </p>
            <p class="hinweis" ?hidden=${this.aufbringen === 'weg' || this.aufbringen === 'zyklisch'}>
               ${msg('Beim Steigern werden die Lasten dieser Kombination mit λ = Δλ, 2Δλ, … multipliziert, die Lasten des Ausgangszustands bleiben fest. Konvergiert ein Schritt nicht, wird Δλ halbiert. Kontrollknoten: Verschiebung für die Last-Verformungs-Kurve (Knoten-ID aus dem Knotendialog); leer = größte Verschiebung.')}
            </p>
            <p class="hinweis" ?hidden=${this.aufbringen !== 'weg'}>
               ${msg('Wegsteuerung: die Verschiebung des Kontrollknotens in der gewählten Richtung wird in gleichen Schritten auf die Zielverschiebung (Gesamtwert) gebracht, der Lastfaktor λ ergibt sich dabei. So lässt sich die Kurve auch über den Höchstwert hinaus auf fallenden Ästen verfolgen. Der Kontrollknoten muss angegeben werden.')}
            </p>
            <p class="hinweis" ?hidden=${this.aufbringen !== 'zyklisch'}>
               ${msg('Zyklisch: die Verschiebung des Kontrollknotens fährt nacheinander die Zielverschiebungen an (Gesamtwerte, durch ; getrennt, z. B. 10; -10; 20; -20), jeden Abschnitt in n gleichen Schritten. λ ergibt sich und darf negativ werden. Die Last-Verformungs-Kurve zeigt dann die Hystereseschleifen. Der Kontrollknoten muss angegeben werden.')}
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
      return this._el<HTMLDialogElement>('dialog_kombination_nl');
   }

   private async _aendern(i: number) {
      this.index = i;
      const k = get_kombination_nl(i);
      this.aufbringen = k.aufbringen;
      await this.updateComplete;
      this._el<HTMLSelectElement>('id_ausgang').value = String(k.ausgangszustand < i + 1 ? k.ausgangszustand : 0);
      this._el<HTMLSelectElement>('id_aufbringen').value = k.aufbringen;
      this._el<HTMLInputElement>('id_n').value = String(k.n_schritte);
      this._el<HTMLInputElement>('id_dlambda').value = String(k.dlambda);
      this._el<HTMLInputElement>('id_lambda_max').value = String(k.lambda_max);
      this._el<HTMLInputElement>('id_u_ziel').value = String(k.u_ziel);
      this._el<HTMLInputElement>('id_zyklus').value = k.zyklus;
      this._el<HTMLInputElement>('id_kontrollknoten').value = k.kontrollknoten;
      this._el<HTMLSelectElement>('id_richtung').value = String(k.richtung);
      this.bauphase = k.bauphase;
      this._el<HTMLInputElement>('id_bauphase').checked = k.bauphase;
      this._el<HTMLInputElement>('id_stab_ein').value = k.stab_ein;
      this._el<HTMLInputElement>('id_stab_aus').value = k.stab_aus;
      this._el<HTMLInputElement>('id_lager_ein').value = k.lager_ein;
      this._el<HTMLInputElement>('id_lager_aus').value = k.lager_aus;
      this._el<HTMLInputElement>('id_gelenk_zu').value = k.gelenk_zu;
      this._el<HTMLInputElement>('id_gelenk_auf').value = k.gelenk_auf;
      this._el<HTMLSelectElement>('id_einbau').value = k.einbau;
      this._el<HTMLInputElement>('id_dauer').value = String(k.dauer);
      this._el<HTMLInputElement>('id_dphi').value = String(k.dphi);
      this._dialog().showModal();
   }

   private _bauphase_geaendert() {
      this.bauphase = this._el<HTMLInputElement>('id_bauphase').checked;
   }

   private _versatz_geaendert(e: Event) {
      set_bau_versatz((e.target as HTMLInputElement).checked);
      berechnungErforderlich(true);
   }

   private _aufbringen_geaendert() {
      this.aufbringen = this._el<HTMLSelectElement>('id_aufbringen').value as Aufbringen;
   }

   private _ok() {
      const zahl = (id: string) => Number(this._el<HTMLInputElement>(id).value.replace(/,/g, '.'));
      const neu = new TKombinationNL();
      neu.ausgangszustand = Number(this._el<HTMLSelectElement>('id_ausgang').value);
      neu.aufbringen = this._el<HTMLSelectElement>('id_aufbringen').value as Aufbringen;
      neu.n_schritte = Math.round(zahl('id_n'));
      neu.dlambda = zahl('id_dlambda');
      neu.lambda_max = zahl('id_lambda_max');
      neu.u_ziel = zahl('id_u_ziel');
      neu.zyklus = this._el<HTMLInputElement>('id_zyklus').value.trim();
      neu.kontrollknoten = this._el<HTMLInputElement>('id_kontrollknoten').value.trim();
      neu.richtung = Number(this._el<HTMLSelectElement>('id_richtung').value);
      neu.bauphase = this._el<HTMLInputElement>('id_bauphase').checked;
      neu.stab_ein = this._el<HTMLInputElement>('id_stab_ein').value.trim();
      neu.stab_aus = this._el<HTMLInputElement>('id_stab_aus').value.trim();
      neu.einbau = this._el<HTMLSelectElement>('id_einbau').value as EinbauModus;
      neu.lager_ein = this._el<HTMLInputElement>('id_lager_ein').value.trim();
      neu.lager_aus = this._el<HTMLInputElement>('id_lager_aus').value.trim();
      neu.gelenk_zu = this._el<HTMLInputElement>('id_gelenk_zu').value.trim();
      neu.gelenk_auf = this._el<HTMLInputElement>('id_gelenk_auf').value.trim();
      if (neu.bauphase && [neu.stab_ein, neu.stab_aus, neu.lager_ein, neu.lager_aus].some((t) => stabliste(t) === null)) {
         alertdialog('ok', msg('Bitte die Stäbe bzw. Knoten als Nummern eingeben, durch ; getrennt, Bereiche mit Bindestrich (z. B. 3; 5-7).')); return;
      }
      if (neu.bauphase && (gelenkliste(neu.gelenk_zu) === null || gelenkliste(neu.gelenk_auf) === null)) {
         alertdialog('ok', msg('Bitte die Gelenke als Stabnummern eingeben, mit a für den Anfang bzw. e für das Ende (z. B. 3; 4a; 5e).')); return;
      }
      if (!neu.bauphase) { neu.stab_ein = ''; neu.stab_aus = ''; neu.lager_ein = ''; neu.lager_aus = ''; neu.gelenk_zu = ''; neu.gelenk_auf = ''; }

      neu.dauer = zahl('id_dauer');
      neu.dphi = zahl('id_dphi');
      if (!(neu.dauer >= 0)) { alertdialog('ok', msg('Die Dauer muss eine Zahl größer oder gleich null sein.')); return; }
      if (!(neu.dphi > 0)) { alertdialog('ok', msg('Δφ muss größer als null sein.')); return; }

      if (!(neu.n_schritte >= 1)) { alertdialog('ok', msg('Die Anzahl der Schritte muss mindestens 1 sein.')); return; }
      if (neu.aufbringen === 'steigern') {
         if (!(neu.dlambda > 0)) { alertdialog('ok', msg('Δλ muss größer als null sein.')); return; }
         if (!(neu.lambda_max >= neu.dlambda)) { alertdialog('ok', msg('λmax muss mindestens Δλ sein.')); return; }
      }
      if (neu.aufbringen === 'weg') {
         if (!Number.isFinite(neu.u_ziel) || neu.u_ziel === 0) { alertdialog('ok', msg('Die Zielverschiebung muss eine Zahl ungleich null sein.')); return; }
         if (neu.kontrollknoten === '') { alertdialog('ok', msg('Bei Wegsteuerung muss der Kontrollknoten angegeben werden.')); return; }
      }
      if (neu.aufbringen === 'zyklisch') {
         const ziele = zyklus_ziele(neu.zyklus);
         if (ziele.length === 0 || ziele.some((z) => !Number.isFinite(z))) {
            alertdialog('ok', msg('Bitte die Zielverschiebungen als Zahlen eingeben, durch ; getrennt (z. B. 10; -10; 20; -20).')); return;
         }
         if (ziele.some((z, j) => z === (j > 0 ? ziele[j - 1] : 0))) {
            alertdialog('ok', msg('Zwei aufeinanderfolgende Zielverschiebungen sind gleich (die erste darf nicht null sein).')); return;
         }
         if (neu.kontrollknoten === '') { alertdialog('ok', msg('Bei Wegsteuerung muss der Kontrollknoten angegeben werden.')); return; }
      }
      if (neu.kontrollknoten !== '' && !(Number(neu.kontrollknoten) > 0)) {
         alertdialog('ok', msg('Der Kontrollknoten ist die Knoten-ID (Zahl größer null) oder bleibt leer.')); return;
      }
      Object.assign(get_kombination_nl(this.index), neu);
      berechnungErforderlich(true);
      this.version++;
      this._dialog().close('ok');
   }

   private _abbruch() {
      this._dialog().close('cancel');
   }
}
