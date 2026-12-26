// Liste der Federkennlinien im Tab Querschnitte mit Dialog zum Anlegen und Ändern
// (Daten in pages/federkennlinien.ts)

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import {
   FederArt,
   FederTyp,
   NachLetztemPunkt,
   type Hysterese,
   TFederkennlinie,
   steigung_erster_ast,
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
import { haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';
import { ICON_LOESCHEN } from '../pages/icon_loeschen';
import { live } from 'lit/directives/live.js';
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
   // Polygon: Eingabe als Text, s in mm bzw. mrad; M-N-Polygon: N in kN, eta
   @state() private punkte: { a: string, b: string }[] = [];
   @state() private spiegeln = true;
   @state() private nach_plus: NachLetztemPunkt = 'konstant';
   @state() private nach_minus: NachLetztemPunkt = 'konstant';
   @state() private hysterese: Hysterese = 'elastisch';
   private takeda_alpha = 0.4;
   @state() private eta_punkte: { a: string, b: string }[] = [];

   private alter_name: string | null = null;  // null: neue Kennlinie

   static get styles() {
      return [global_css, haken_css, css`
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

         table.punkte input {
            width: 6rem;
         }

         svg.vorschau {
            border: 1px solid #ccc;
            background: white;
            margin-top: 0.5rem;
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
                  <td><input type="text" id="id_name" maxlength="50" /></td>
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
                        <option value="polygon">${msg('Polygon')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${this.typ === 'polygon'}>
                  <td>c</td>
                  <td>
                     <input type="number" step="any" id="id_c" pattern="[0-9.,eE+-]*" />
                     ${einheit_federsteifigkeit(this.art)}
                  </td>
               </tr>
               <tr ?hidden=${this.typ !== 'elastoplastisch'}>
                  <td></td>
                  <td>
                     <sl-checkbox id="id_symmetrisch" .checked=${this.symmetrisch}
                        @sl-change=${this._symmetrisch_geaendert}>${msg('symmetrisch')}</sl-checkbox>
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
                        <option value="polygon">${msg('Polygon η(N)')}</option>
                     </select>
                  </td>
               </tr>
               <tr ?hidden=${!this._mit_interaktion_feldern() || this.interaktion === 'keine' || this.interaktion === 'polygon'}>
                  <td>N<sub>pl,${msg('Zug')}</sub></td>
                  <td><input type="number" step="any" id="id_npl_zug" pattern="[0-9.,eE+-]*" /> kN</td>
               </tr>
               <tr ?hidden=${!this._mit_interaktion_feldern() || this.interaktion === 'keine' || this.interaktion === 'polygon'}>
                  <td>N<sub>pl,${msg('Druck')}</sub></td>
                  <td><input type="number" step="any" id="id_npl_druck" pattern="[0-9.,eE+-]*" /> kN</td>
               </tr>
            </table>
            ${this._mit_interaktion_feldern() && this.interaktion === 'polygon' ? html`
               <p class="hinweis">${msg('Punkte (N; η), N in kN mit Zug positiv, nach N sortiert; außerhalb des ersten und letzten Punktes ist η = 0.')}</p>
               ${this._punkte_editor(this.eta_punkte, (l) => (this.eta_punkte = l), 'N [kN]', 'η [-]')}` : ''}
            ${this.typ === 'polygon' ? this._polygon_eingabe() : ''}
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

   // Tabelle mit Punkten (zwei Spalten), Zeilen löschen und anfügen
   private _punkte_editor(liste: { a: string, b: string }[], setzen: (l: { a: string, b: string }[]) => void, kopf_a: string, kopf_b: string) {
      const aendern = (i: number, feld: 'a' | 'b', wert: string) => {
         const l = liste.map((p) => ({ ...p }));
         l[i][feld] = wert;
         setzen(l);
      };
      return html`
         <table class="punkte">
            <tr><th>${kopf_a}</th><th>${kopf_b}</th><th></th></tr>
            ${liste.map((p, i) => html`<tr>
               <td><input type="number" step="any" .value=${live(p.a)} @input=${(e: Event) => aendern(i, 'a', (e.target as HTMLInputElement).value.replace(/,/g, '.').trim())} /></td>
               <td><input type="number" step="any" .value=${live(p.b)} @input=${(e: Event) => aendern(i, 'b', (e.target as HTMLInputElement).value.replace(/,/g, '.').trim())} /></td>
               <td><sl-button variant="text" title=${msg('Punkt löschen')} @click=${() => setzen(liste.filter((_q, j) => j !== i))}>✕</sl-button></td>
            </tr>`)}
         </table>
         <sl-button @click=${() => setzen([...liste, { a: '', b: '' }])}>+ ${msg('Punkt')}</sl-button>`;
   }

   private _polygon_eingabe() {
      const es = this.art === 'M' ? 'mrad' : 'mm';
      const hat_negativ = this.punkte.some((p) => Number(p.a.replace(/,/g, '.')) < 0);
      const auswahl = (wert: NachLetztemPunkt, setzen: (w: NachLetztemPunkt) => void) => html`
         <select @change=${(e: Event) => setzen((e.target as HTMLSelectElement).value as NachLetztemPunkt)}>
            <option value="konstant" ?selected=${wert === 'konstant'}>${msg('konstant')}</option>
            <option value="verlaengern" ?selected=${wert === 'verlaengern'}>${msg('letzte Steigung weiter')}</option>
            <option value="versagen" ?selected=${wert === 'versagen'}>${msg('Versagen (F = 0)')}</option>
         </select>`;
      return html`
         <p class="hinweis">${msg('Punkte (s; F) ohne den Ursprung, der immer dazugehört. Vorzeichen wie die Schnittgröße am Gelenk (Konvention I). Ein waagerechter Anfangsast (Spiel) ist möglich, z. B. (1; 0).')}</p>
         ${this._punkte_editor(this.punkte, (l) => (this.punkte = l), 's [' + es + ']', 'F [' + einheit_federkraft(this.art) + ']')}
         <p>
            <sl-checkbox .checked=${this.spiegeln}
               @sl-change=${(e: Event) => (this.spiegeln = (e.target as HTMLInputElement).checked)}>${msg('negativen Ast spiegeln')}</sl-checkbox>
         </p>
         <table>
            <tr><td>${msg('nach dem letzten Punkt')}${this.spiegeln ? '' : ' (+)'}</td><td>${auswahl(this.nach_plus, (w) => (this.nach_plus = w))}</td></tr>
            ${!this.spiegeln && hat_negativ ? html`<tr><td>${msg('nach dem letzten Punkt')} (−)</td><td>${auswahl(this.nach_minus, (w) => (this.nach_minus = w))}</td></tr>` : ''}
         </table>
         ${!this.spiegeln && !hat_negativ ? html`<p class="hinweis">${msg('Ohne Punkte mit s < 0 und ohne Spiegeln ist F = 0 für s < 0 (Feder nur in einer Richtung wirksam).')}</p>` : ''}
         <table>
            <tr><td>${msg('Entlastung (Hysterese)')}</td><td>
               <select id="id_hysterese" @change=${(e: Event) => (this.hysterese = (e.target as HTMLSelectElement).value as Hysterese)}>
                  <option value="elastisch" ?selected=${this.hysterese === 'elastisch'}>${msg('elastisch (auf der Kurve zurück)')}</option>
                  <option value="masing" ?selected=${this.hysterese === 'masing'}>${msg('Masing (kinematisch)')}</option>
                  <option value="takeda" ?selected=${this.hysterese === 'takeda'}>${msg('Takeda (Steifigkeitsabbau)')}</option>
               </select></td></tr>
            <tr ?hidden=${this.hysterese !== 'takeda'}><td>${msg('Exponent α der Entlastungssteifigkeit')}</td>
               <td><input type="number" step="any" id="id_takeda_alpha" .value=${String(this.takeda_alpha)} /></td></tr>
         </table>
         <p class="hinweis" ?hidden=${this.hysterese === 'elastisch'}>${this.hysterese === 'masing'
            ? msg('Masing: Nach einer Umkehr folgt die Feder der doppelt gestreckten Erstbelastungskurve ab dem Umkehrpunkt (kinematische Verfestigung, z. B. Stahl). Braucht einen negativen Ast.')
            : msg('Takeda: Entlastung mit k0·(s_y/s_max)^α, danach Wiederbelastung zum größten bisher erreichten Punkt der Gegenseite (Steifigkeitsabbau, z. B. Stahlbeton). k0 und s_y gehören zum ersten Punkt mit F ≠ 0.')}</p>
         ${this._vorschau()}
         <p class="hinweis">${msg('Für die lineare Rechnung gilt c = Sekante zum ersten Punkt mit F ≠ 0. Das Polygon wird nur bei „Materialeigenschaften nichtlinear“ berechnet.')}</p>`;
   }

   // Punkte [s, F] aus der Eingabe (s in mm bzw. mrad), ungültige Zeilen werden übergangen
   private _polygon_zahlen(): number[][] {
      return this.punkte
         .map((p) => [Number(p.a.replace(/,/g, '.')), Number(p.b.replace(/,/g, '.'))])
         .filter((p) => p[0] !== 0 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && `${p[0]}` !== '')
         .sort((x, y) => x[0] - y[0]);
   }

   private _vorschau() {
      let pos = this._polygon_zahlen().filter((p) => p[0] > 0);
      let neg = this._polygon_zahlen().filter((p) => p[0] < 0);
      if (this.spiegeln) neg = pos.map((p) => [-p[0], -p[1]]).reverse();
      if (pos.length === 0) return '';
      const kurve = [...neg, [0, 0], ...pos];
      const smax = Math.max(...kurve.map((p) => Math.abs(p[0]))) * 1.25;
      const fmax = Math.max(1e-12, ...kurve.map((p) => Math.abs(p[1]))) * 1.15;
      const B = 300, H = 160;
      const x = (s: number) => B / 2 + (s / smax) * (B / 2 - 6);
      const y = (F: number) => H / 2 - (F / fmax) * (H / 2 - 6);
      const ende = (a: number[], b: number[], art: NachLetztemPunkt, r: number): number[][] => {
         const sE = r * smax;
         if (art === 'versagen') return [[a[0], 0], [sE, 0]];
         if (art === 'konstant') return [[sE, a[1]]];
         const m = (a[1] - b[1]) / (a[0] - b[0]);
         return [[sE, a[1] + m * (sE - a[0])]];
      };
      const vorP = pos.length > 1 ? pos[pos.length - 2] : [0, 0];
      const rechts = ende(pos[pos.length - 1], vorP, this.nach_plus, 1);
      let links: number[][] = [[-smax, 0]];
      if (neg.length > 0) {
         const vorN = neg.length > 1 ? neg[1] : [0, 0];
         links = ende(neg[0], vorN, this.spiegeln ? this.nach_plus : this.nach_minus, -1).reverse();
      }
      const zug = [...links, ...kurve, ...rechts].map((p) => `${x(p[0]).toFixed(1)},${y(Math.max(-fmax, Math.min(fmax, p[1]))).toFixed(1)}`).join(' ');
      return html`<svg width=${B} height=${H} class="vorschau">
         <line x1="0" y1=${H / 2} x2=${B} y2=${H / 2} stroke="#999" />
         <line x1=${B / 2} y1="0" x2=${B / 2} y2=${H} stroke="#999" />
         <text x=${B - 4} y=${H / 2 - 4} text-anchor="end" font-size="11">s</text>
         <text x=${B / 2 + 4} y="12" font-size="11">F</text>
         <polyline points=${zug} fill="none" stroke="#d35400" stroke-width="2" />
         ${kurve.map((p) => html`<circle cx=${x(p[0])} cy=${y(p[1])} r="2.5" fill="#d35400" />`)}
      </svg>`;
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
      this.typ = k.typ;
      this.symmetrisch = k.symmetrisch;
      this.interaktion = ['rechteck', 'i_profil', 'polygon'].includes(k.interaktion) ? k.interaktion : 'keine';
      this.punkte = k.punkte.map((p) => ({ a: String(+(p[0] * 1000).toPrecision(12)), b: String(p[1]) }));
      if (this.punkte.length === 0) this.punkte = [{ a: '', b: '' }, { a: '', b: '' }];
      this.spiegeln = k.spiegeln;
      this.nach_plus = k.nach_letztem_punkt_plus;
      this.nach_minus = k.nach_letztem_punkt_minus;
      this.hysterese = k.hysterese ?? 'elastisch';
      this.takeda_alpha = k.takeda_alpha ?? 0.4;
      this.eta_punkte = k.interaktion_punkte.map((p) => ({ a: String(p[0]), b: String(p[1]) }));
      if (this.eta_punkte.length === 0) this.eta_punkte = [{ a: '', b: '' }, { a: '', b: '' }];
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
      const c = Number(this._feld('id_c').value.replace(/,/g, '.').trim());
      if (name === '') {
         alertdialog('ok', msg('Bitte einen Namen eingeben.'));
         return;
      }
      if (name !== this.alter_name && get_federkennlinie(name)) {
         alertdialog('ok', msg(str`Eine Kennlinie mit dem Namen ${name} gibt es schon.`));
         return;
      }
      if (this.typ !== 'polygon' && (!(c > 0) || !Number.isFinite(c))) {
         alertdialog('ok', msg('Die Federsteifigkeit c muss größer als null sein. Für ein Gelenk ohne Feder keine Kennlinie wählen.'));
         return;
      }
      // Polygon prüfen: Zahlen, kein Punkt bei s = 0, s verschieden, F mit dem Vorzeichen von s, mindestens ein F ≠ 0 bei s > 0
      let punkte_si: number[][] = [];
      if (this.typ === 'polygon') {
         const roh = this.punkte.filter((p) => p.a.trim() !== '' || p.b.trim() !== '')
            .map((p) => [Number(p.a.replace(/,/g, '.')), Number(p.b.replace(/,/g, '.'))]);
         if (roh.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) {
            alertdialog('ok', msg('Bitte alle Punkte des Polygons mit Zahlen ausfüllen oder leere Zeilen löschen.'));
            return;
         }
         if (roh.some((p) => p[0] === 0)) {
            alertdialog('ok', msg('Der Ursprung (0; 0) gehört immer dazu und wird nicht eingegeben; kein weiterer Punkt bei s = 0.'));
            return;
         }
         if (this.spiegeln && roh.some((p) => p[0] < 0)) {
            alertdialog('ok', msg('Beim Spiegeln nur Punkte mit s > 0 eingeben.'));
            return;
         }
         const sortiert = [...roh].sort((x, y) => x[0] - y[0]);
         if (sortiert.some((p, i) => i > 0 && p[0] === sortiert[i - 1][0])) {
            alertdialog('ok', msg('Zwei Punkte haben dasselbe s.'));
            return;
         }
         if (roh.some((p) => p[0] * p[1] < 0)) {
            alertdialog('ok', msg('F muss dasselbe Vorzeichen wie s haben (oder null sein).'));
            return;
         }
         punkte_si = sortiert.map((p) => [p[0] / 1000.0, p[1]]);
         if (this.hysterese === 'masing' && !this.spiegeln && !roh.some((p) => p[0] < 0)) {
            alertdialog('ok', msg('Masing braucht einen negativen Ast: Spiegeln wählen oder Punkte mit s < 0 eingeben.'));
            return;
         }
         if (this.hysterese === 'takeda') {
            this.takeda_alpha = Number((this.shadowRoot?.getElementById('id_takeda_alpha') as HTMLInputElement).value.replace(/,/g, '.').trim());
            if (!(this.takeda_alpha >= 0) || !Number.isFinite(this.takeda_alpha)) {
               alertdialog('ok', msg('Der Exponent α muss eine Zahl ≥ 0 sein.'));
               return;
            }
         }
         if (!(steigung_erster_ast(punkte_si) > 0)) {
            alertdialog('ok', msg('Das Polygon braucht mindestens einen Punkt mit s > 0 und F > 0.'));
            return;
         }
      }
      let eta_si: number[][] = [];
      if (this._mit_interaktion_feldern() && this.interaktion === 'polygon') {
         eta_si = this.eta_punkte.filter((p) => p.a.trim() !== '' || p.b.trim() !== '')
            .map((p) => [Number(p.a.replace(/,/g, '.')), Number(p.b.replace(/,/g, '.'))])
            .sort((x, y) => x[0] - y[0]);
         if (eta_si.length < 2 || eta_si.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[1] < 0)
            || eta_si.some((p, i) => i > 0 && p[0] === eta_si[i - 1][0])) {
            alertdialog('ok', msg('Das Polygon η(N) braucht mindestens zwei Punkte mit verschiedenem N und η ≥ 0.'));
            return;
         }
      }
      const zahl = (id: string) => Number(this._feld(id).value.replace(/,/g, '.').trim());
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
      if (mit_ia && this.interaktion !== 'polygon' && (!(npl_zug > 0) || !(npl_druck > 0) || !Number.isFinite(npl_zug) || !Number.isFinite(npl_druck))) {
         alertdialog('ok', msg('Für die M-N-Interaktion müssen N_pl,Zug und N_pl,Druck größer als null sein (Beträge).'));
         return;
      }
      const alt = this.alter_name === null ? null : get_federkennlinie(this.alter_name);
      const k = new TFederkennlinie();
      if (alt) Object.assign(k, alt);        // Felder späterer Stufen erhalten
      k.name = name;
      k.art = this.art_gesperrt && alt ? alt.art : this.art;
      k.typ = this.typ;
      k.c = this.typ === 'polygon' ? steigung_erster_ast(punkte_si) : c;
      if (this.typ === 'polygon') {
         k.punkte = punkte_si;
         k.spiegeln = this.spiegeln;
         k.nach_letztem_punkt_plus = this.nach_plus;
         k.nach_letztem_punkt_minus = this.spiegeln ? this.nach_plus : this.nach_minus;
         k.hysterese = this.hysterese;
         k.takeda_alpha = this.takeda_alpha;
      }
      if (this.typ === 'elastoplastisch') {
         k.symmetrisch = this.symmetrisch;
         k.Fy_plus = fy_plus;
         k.Fy_minus = fy_minus_wert;
         k.interaktion = mit_ia ? this.interaktion : 'keine';
         if (mit_ia && this.interaktion === 'polygon') k.interaktion_punkte = eta_si;
         else if (mit_ia) {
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
