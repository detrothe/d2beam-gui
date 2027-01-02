// Kombinationen mit Ausgangszustand und Laststeigerung (Stufe 4): je Kombination eine Zeile mit Knopf, der den
// Dialog öffnet. Ausgangszustand auch „Bauablauf, Ende von Bk“ (Stufe 6c). Steht im Tab Kombinationen unter der Tabelle (Daten in pages/kombination_nl.ts).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import {
   TKombinationNL,
   type Aufbringen,
   bau_modus,
   get_kombination_nl,
   ist_standard,
   kombination_nl_text,
   kombination_nl_zeilen_verschieben,
   zyklus_ziele,
} from '../pages/kombination_nl';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { global_css } from '../styles/global-css';
import { filter_zahlenliste } from './eingabe_filter';
import { haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

@localized()
@customElement('dr-kombination-nl')
export class drKombinationNL extends LitElement {
   @state() private version = 0;
   @state() private aufbringen: Aufbringen = 'voll';
   @state() private achse: 'knoten' | 'stab' = 'knoten';
   @state() private index = 0;                   // Kombination im Dialog (0-basiert)
   @state() private nbau = 0;                    // Anzahl Bauphasen (Zeilen der Tabelle „Bauablauf“) beim Öffnen
   @state() private ausgang_bau = false;
   @state() private bis_unendlich = false;       // Kriechen bis t = ∞ (Dauer gesperrt)
   @state() private kriechen = false;            // Bauzustände mit Kriechen und Schwinden (Tab Haupt): Dauer zeigen

   private zeilen_alt: string[][] = [];          // Inhalt der Kombinationstabelle beim letzten Abgleich
   private doppelt: number[][] = [];             // je Kombination: Lastfälle mit Faktor, die schon im Bauablauf stehen
   private mit_bau = false;                      // mindestens eine Kombination geht vom Bauablauf aus

   static get styles() {
      return [global_css, haken_css, css`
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

         .warnung {
            color: rgb(200, 0, 0);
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

         /* Smartphone: Beschriftung und Feld je zur Hälfte */
         @media (max-width: 600px) {
            #dialog_kombination_nl table {
               box-sizing: border-box;
               table-layout: fixed;
               width: 100%;
               margin-left: 0;
               margin-right: 0;
            }

            #dialog_kombination_nl td select,
            #dialog_kombination_nl td input {
               max-width: 100%;
            }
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
         tab?.addEventListener('zelle-geaendert', () => { this.zeilen_alt = this.tabellenzeilen(); this.version++; });
         // Lastfaktoren des Bauablaufs bestimmen, welche Zellen der Kombinationen gesperrt sind
         const bau = root.getElementById?.('id_bauablauf_tabelle');
         for (const ev of ['input', 'zelle-geaendert', 'rows-changed']) bau?.addEventListener(ev, () => this.version++);
         this.zeilen_alt = this.tabellenzeilen();
         this.version++;
      }, 0);
   }

   // vor dem Zeichnen: Zellen sperren und die Warnungen der Liste bestimmen (ohne zweites Update)
   willUpdate() {
      this.sperren();
   }

   /**
    * Bauphase je Lastfall, in der er im Bauablauf bis Bk zuletzt einen Faktor ≠ 0 hat (0 = kommt nicht vor).
    * Spalte 1 der Tabellen ist der Kommentar, Spalte j+2 der Lastfall j+1.
    */
   private bauphase_je_lf(k: number, nlf: number): number[] {
      const root = this.getRootNode() as ShadowRoot;
      const tab = root.getElementById?.('id_bauablauf_tabelle') as any;
      const b = new Array(nlf).fill(0);
      for (let p = 1; p <= Math.min(k, this.bauzeilen()); p++) {
         for (let j = 0; j < nlf; j++) {
            const t = String(tab?.get_wert?.(p, j + 2) ?? '').trim().replace(/,/g, '.');
            if (t !== '' && Number(t) !== 0) b[j] = p;
         }
      }
      return b;
   }

   /**
    * Geht eine Kombination vom Bauablauf (Ende von Bk) aus, stecken die Lastfälle der Bauphasen B1 … Bk schon im
    * Ausgangszustand. Ihre Zellen werden gesperrt und zeigen die Bauphase. Steht dort aus älteren Dateien noch ein
    * Faktor ≠ 0, bleibt die Zelle offen und wird rot markiert (der Lastfall käme doppelt), siehe doppelte_lf().
    */
   private sperren() {
      const root = this.getRootNode() as ShadowRoot;
      const tab = root.getElementById?.('id_kombinationen_tabelle') as any;
      const table = tab?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
      if (!table || typeof tab.set_sperre !== 'function') return;
      const nzeilen = table.rows.length - 1;
      const nlf = (table.rows[0]?.cells.length ?? 2) - 2;
      const nbau = bau_modus === 0 ? 0 : this.bauzeilen();
      this.doppelt = [];
      for (let i = 1; i <= nzeilen; i++) {
         const k = get_kombination_nl(i - 1).ausgang_bau;
         const phase = k > 0 && k <= nbau ? this.bauphase_je_lf(k, nlf) : new Array(nlf).fill(0);
         const doppelt: number[] = [];
         for (let j = 0; j < nlf; j++) {
            const p = phase[j];
            const t = String(tab.get_wert(i, j + 2) ?? '').trim().replace(/,/g, '.');
            const wert = !tab.ist_gesperrt(i, j + 2) && t !== '' && Number(t) !== 0;
            if (p > 0 && !wert) {
               tab.set_warnung(i, j + 2, null);
               tab.set_sperre(i, j + 2, {
                  anzeige: 'B' + p,
                  hinweis: msg('Lastfall steht schon im Bauablauf') + ' (B' + p + '), ' + msg('Ausgangszustand Ende von') + ' B' + k,
               });
            } else if (p > 0) {
               tab.set_sperre(i, j + 2, null);
               tab.set_warnung(i, j + 2, msg('Lastfall steht schon im Bauablauf und käme doppelt dazu'));
               doppelt.push(j + 1);
            } else {
               tab.set_sperre(i, j + 2, null);
               tab.set_warnung(i, j + 2, null);
            }
         }
         this.doppelt.push(doppelt);
      }
      this.mit_bau = Array.from({ length: nzeilen }, (_, i) => get_kombination_nl(i).ausgang_bau).some((k) => k > 0 && k <= nbau);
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
         <div class="liste">
            ${zeilen.map((z, i) => {
               const k = get_kombination_nl(i);
               const name = z[0] ? ' (' + z[0] + ')' : '';
               return html`<div class="zeile">
                  <sl-button title=${msg('Ausgangszustand und Laststeigerung ändern')}
                     @click=${() => this._aendern(i)}>K${i + 1}</sl-button>
                  <span class="info">${name} ${ist_standard(k) && k.kontrollknoten === '' && k.achse === 'knoten' ? msg('unbelastet, voll') : kombination_nl_text(k)}</span>
                  ${(this.doppelt[i]?.length ?? 0) > 0 ? html`<span class="info warnung">${msg('Lf')} ${this.doppelt[i].join(', ')}: ${msg('steht schon im Bauablauf und kommt hier ein zweites Mal dazu')}</span>` : ''}
               </div>`;
            })}
         </div>
         <p class="hinweis" ?hidden=${!this.mit_bau}>
            ${msg('B1, B2, … in der Tabelle: dieser Lastfall steht schon im Bauablauf (in dieser Bauphase) und steckt damit im Ausgangszustand der Kombination. Er wird nicht noch einmal aufgebracht, die Zelle ist gesperrt. Einen Teilsicherheitsbeiwert darauf gibst du als Faktor auf den Bauablauf im Dialog der Kombination an.')}
         </p>

         <dialog id="dialog_kombination_nl">
            <h2>${msg('Kombination')} ${this.index + 1}</h2>
            <table>
               <tr>
                  <td>${msg('Ausgangszustand')}</td>
                  <td>
                     <select id="id_ausgang" @change=${this._ausgang_geaendert}>
                        <option value="0">${msg('unbelastet')}</option>
                        ${Array.from({ length: this.nbau }, (_, j) => html`<option value=${'b' + (j + 1)}>${msg('Bauablauf, Ende von')} B${j + 1}</option>`)}
                        ${Array.from({ length: this.index }, (_, j) => html`<option value=${j + 1}>${msg('Ende von')} K${j + 1}</option>`)}
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${!this.ausgang_bau}>
                  <td title="${msg('Lastfälle der Kategorie P (Vorspannung) behalten den Faktor 1')}">${msg('Faktor auf die Lasten des Bauablaufs')}</td>
                  <td><input type="number" step="any" id="id_faktor_bau" style="width: 6rem" /></td>
               </tr>
               <tr ?hidden=${!this.ausgang_bau}>
                  <td>${msg('davon veränderliche Lastfälle (Kategorie)')}</td>
                  <td><input type="number" step="any" id="id_faktor_bau_q" style="width: 6rem" placeholder=${msg('wie oben')} /></td>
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
                  <td><input type="text" id="id_zyklus" autocapitalize="off" autocomplete="off" @input=${filter_zahlenliste} style="width: 12rem" placeholder="10; -10; 20; -20" /></td>
               </tr>
               <tr ?hidden=${this.aufbringen === 'weg' || this.aufbringen === 'zyklisch'}>
                  <td>${msg('Achse der Last-Verformungs-Kurve')}</td>
                  <td>
                     <select id="id_achse" @change=${this._achse_geaendert}>
                        <option value="knoten">${msg('Verschiebung eines Knotens')}</option>
                        <option value="stab">${msg('größte Durchbiegung im Stab')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${this.achse_stab()}>
                  <td>${msg('Kontrollknoten (ID)')}</td>
                  <td><input type="number" step="1" min="1" id="id_kontrollknoten" /></td>
               </tr>
               <tr ?hidden=${this.achse_stab()}>
                  <td>${msg('Richtung')}</td>
                  <td>
                     <select id="id_richtung">
                        <option value="0">u (x)</option>
                        <option value="1">w (z)</option>
                        <option value="2">φ</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${!this.kriechen}>
                  <td>${msg('Dauer (Kriechen, Schwinden)')}</td>
                  <td><input type="number" step="any" id="id_dauer" style="width: 6rem" ?disabled=${this.bis_unendlich} /> ${msg('Tage')}
                     <sl-checkbox id="id_bis_unendlich" style="display: block; margin-top: 0.3rem"
                        .checked=${this.bis_unendlich} @sl-change=${this._unendlich_geaendert}>${msg('bis t = ∞')}</sl-checkbox></td>
               </tr>
               <tr ?hidden=${!this.kriechen}>
                  <td>${msg('Δφ je Zeitschritt höchstens')}</td>
                  <td><input type="number" step="any" id="id_dphi" style="width: 6rem" /></td>
               </tr>
            </table>
            <p class="hinweis" ?hidden=${this.nbau === 0}>
               ${msg('Ausgangszustand „Bauablauf, Ende von Bk“: die Kombination setzt den Bauablauf am Ende der Bauphase Bk fort, mit dem System dieser Phase. Ohne Ausgangszustand im Bauablauf rechnet sie am Endsystem (ohne ausgebaute Stäbe).')}
               ${msg('Faktor: alle Lastfaktoren der Bauphasen B1 … Bk werden damit multipliziert (z. B. 1,35 für die Tragfähigkeit). Der Bauablauf wird dafür einmal mit diesem Faktor gerechnet, Kombinationen mit demselben Faktor setzen ihn fort.')}
               ${msg('Mit einem Faktor für veränderliche Lastfälle (z. B. 1,5 für Montagelasten) gilt der erste nur noch für die übrigen Lastfälle. Veränderlich ist ein Lastfall, dessen Kategorie in der Lastfalltabelle eine veränderliche Einwirkung ist.')}
            </p>
            <p class="hinweis" ?hidden=${!this.kriechen}>
               ${msg('Dauer: Zeit in Tagen, die nach dem Aufbringen der Lasten dieser Kombination vergeht, bevor die nächste Kombination der Kette beginnt. In dieser Zeit kriechen und schwinden die Stäbe, deren Querschnitt Betonparameter (EC 2, Anhang B) hat. Die Zeitschritte werden so gewählt, dass die Kriechzahl der Lastspannungen je Schritt höchstens um Δφ wächst und das Betonalter um höchstens 50 %. 0 = keine Zeit.')}
               ${msg('Bis t = ∞: Kriechen und Schwinden bis zum Endwert (Endkriechzahl, Endschwindmaß), z. B. als Kombination ohne eigene Last mit Ausgangszustand „Bauablauf, Ende von Bn“. Zeitschritte wie oben, bis höchstens noch Δφ = 0,001 aussteht, dann ein letzter Schritt auf t = ∞.')}
            </p>
            <p class="hinweis" ?hidden=${this.aufbringen === 'weg' || this.aufbringen === 'zyklisch'}>
               ${msg('Beim Steigern werden die Lasten dieser Kombination mit λ = Δλ, 2Δλ, … multipliziert, die Lasten des Ausgangszustands bleiben fest. Konvergiert ein Schritt nicht, wird Δλ halbiert. Kontrollknoten: Verschiebung für die Last-Verformungs-Kurve (Knoten-ID aus dem Knotendialog); leer = größte Verschiebung.')}
               ${msg('Größte Durchbiegung im Stab: gemessen quer zur Verbindungslinie der Stabenden, auch zwischen den Knoten. Nimm sie z. B. für einen beidseitig eingespannten Stab mit einem Element.')}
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
      this.achse = k.achse;
      this.nbau = bau_modus === 0 ? 0 : this.bauzeilen();     // Bauzustände „nein“: kein Ausgang im Bauablauf
      this.kriechen = bau_modus === 2;
      await this.updateComplete;
      this._el<HTMLSelectElement>('id_ausgang').value = k.ausgang_bau > 0 && k.ausgang_bau <= this.nbau ? 'b' + k.ausgang_bau
         : String(k.ausgangszustand < i + 1 ? k.ausgangszustand : 0);
      this.ausgang_bau = this._el<HTMLSelectElement>('id_ausgang').value.startsWith('b');
      this._el<HTMLInputElement>('id_faktor_bau').value = String(k.faktor_bau);
      this._el<HTMLInputElement>('id_faktor_bau_q').value = k.faktor_bau_q === null ? '' : String(k.faktor_bau_q);
      this._el<HTMLSelectElement>('id_aufbringen').value = k.aufbringen;
      this._el<HTMLInputElement>('id_n').value = String(k.n_schritte);
      this._el<HTMLInputElement>('id_dlambda').value = String(k.dlambda);
      this._el<HTMLInputElement>('id_lambda_max').value = String(k.lambda_max);
      this._el<HTMLInputElement>('id_u_ziel').value = String(k.u_ziel);
      this._el<HTMLInputElement>('id_zyklus').value = k.zyklus;
      this._el<HTMLSelectElement>('id_achse').value = k.achse;
      this._el<HTMLInputElement>('id_kontrollknoten').value = k.kontrollknoten;
      this._el<HTMLSelectElement>('id_richtung').value = String(k.richtung);
      this._el<HTMLInputElement>('id_dauer').value = String(k.dauer);
      this.bis_unendlich = k.bis_unendlich;
      this._el<HTMLInputElement>('id_dphi').value = String(k.dphi);
      this._dialog().showModal();
   }

   /** Anzahl Zeilen der Tabelle „Bauablauf“ */
   private bauzeilen(): number {
      const root = this.getRootNode() as ShadowRoot;
      const table = root.getElementById?.('id_bauablauf_tabelle')?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
      return table ? table.rows.length - 1 : 0;
   }

   private _unendlich_geaendert() {
      this.bis_unendlich = this._el<HTMLInputElement>('id_bis_unendlich').checked;
   }

   private _ausgang_geaendert() {
      this.ausgang_bau = this._el<HTMLSelectElement>('id_ausgang').value.startsWith('b');
   }

   private _aufbringen_geaendert() {
      this.aufbringen = this._el<HTMLSelectElement>('id_aufbringen').value as Aufbringen;
   }

   private _achse_geaendert() {
      this.achse = this._el<HTMLSelectElement>('id_achse').value as 'knoten' | 'stab';
   }

   /** Kurve über der Durchbiegung im Stab: Kontrollknoten und Richtung ausblenden (Wegsteuerung braucht sie immer) */
   private achse_stab(): boolean {
      return this.achse === 'stab' && this.aufbringen !== 'weg' && this.aufbringen !== 'zyklisch';
   }

   private _ok() {
      const zahl = (id: string) => Number(this._el<HTMLInputElement>(id).value.replace(/,/g, '.').trim());
      const neu = new TKombinationNL();
      const ausgang = this._el<HTMLSelectElement>('id_ausgang').value;
      neu.ausgang_bau = ausgang.startsWith('b') ? Number(ausgang.slice(1)) : 0;
      neu.ausgangszustand = ausgang.startsWith('b') ? 0 : Number(ausgang);
      neu.faktor_bau = neu.ausgang_bau > 0 ? zahl('id_faktor_bau') : 1.0;
      const q_text = this._el<HTMLInputElement>('id_faktor_bau_q').value.trim();
      neu.faktor_bau_q = neu.ausgang_bau > 0 && q_text !== '' ? zahl('id_faktor_bau_q') : null;
      const alt = get_kombination_nl(this.index);
      if (this.nbau === 0 && ausgang === '0' && alt.ausgang_bau > 0) {
         // Bauzustände „nein“: der Ausgang im (ausgeblendeten) Bauablauf bleibt für später erhalten
         neu.ausgang_bau = alt.ausgang_bau; neu.faktor_bau = alt.faktor_bau; neu.faktor_bau_q = alt.faktor_bau_q;
      }
      if (!(neu.faktor_bau > 0) || (neu.faktor_bau_q !== null && !(neu.faktor_bau_q > 0))) {
         alertdialog('ok', msg('Der Faktor auf den Bauablauf muss größer als null sein.')); return;
      }
      neu.aufbringen = this._el<HTMLSelectElement>('id_aufbringen').value as Aufbringen;
      neu.n_schritte = Math.round(zahl('id_n'));
      neu.dlambda = zahl('id_dlambda');
      neu.lambda_max = zahl('id_lambda_max');
      neu.u_ziel = zahl('id_u_ziel');
      neu.zyklus = this._el<HTMLInputElement>('id_zyklus').value.trim();
      neu.achse = this._el<HTMLSelectElement>('id_achse').value as 'knoten' | 'stab';
      neu.kontrollknoten = this._el<HTMLInputElement>('id_kontrollknoten').value.trim();
      neu.richtung = Number(this._el<HTMLSelectElement>('id_richtung').value);
      neu.bis_unendlich = this._el<HTMLInputElement>('id_bis_unendlich').checked;
      neu.dauer = neu.bis_unendlich ? 0.0 : zahl('id_dauer');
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
