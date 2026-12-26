// Stoßkörper der Zeitintegration: Schalter, Kurztext und Dialog (Vorlage, Masse, Knoten, Richtung, Abstand, Kennlinie).
// Steht im Tab Dynamik unter dem Zeitverlauf (Daten in pages/stoss.ts, gespeichert in zeitverlauf.stoss).

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { G_ERDE, zahl, zeitverlauf } from '../pages/zeitverlauf';
import {
   TStosskoerper,
   auftreffgeschwindigkeit,
   harter_stoss,
   stoss_fehler,
   stoss_kurve,
   stoss_vorlage,
   stosszahl,
   type Stossvorlage,
} from '../pages/stoss';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { myFormat } from '../pages/utility';
import { global_css } from '../styles/global-css';
import { filter_zahlenzeilen } from './eingabe_filter';
import { felder_css, haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

@localized()
@customElement('dr-stosskoerper')
export class drStosskoerper extends LitElement {
   @state() private version = 0;
   @state() private entwurf = new TStosskoerper();          // Stand des Dialogs, für Bild und Vergleichswerte

   static get styles() {
      return [global_css, haken_css, felder_css, css`
         input,
         select,
         textarea {
            font-size: 1rem;
         }

         input {
            width: 6rem;
         }

         select {
            border-radius: 4px;
            border-width: 1px;
            padding: 0.3rem;
         }

         .info,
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
            width: min(39rem, 95vw);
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

   /** nach Einlesen einer Datei oder neuer Eingabe */
   aktualisieren() {
      this.version++;
   }

   private _kurztext(st: TStosskoerper): string {
      if (st.knoten === '') return msg('noch kein Knoten gewählt');
      let text = st.name + ', ' + myFormat(st.masse, 0, 4) + ' t, ' + msg(str`Knoten ${st.knoten}`) + ', ' + myFormat(st.richtung, 0, 2) + '°, '
         + msg('Abstand') + ' ' + myFormat(st.abstand, 0, 4) + ' m, v₀ = ' + myFormat(st.v0, 0, 3) + ' m/s';
      if (st.gravitation) text += ', ' + msg('mit Gravitation');
      return text;
   }

   render() {
      void this.version;
      const st = zeitverlauf.stoss;
      const e = this.entwurf;
      const fahrzeug = e.vorlage === 'pkw' || e.vorlage === 'lkw';
      return html`
         <p><b>${msg('Stoßkörper')}</b></p>
         <p>
            <sl-checkbox id="id_stoss_aktiv" .checked=${st.aktiv} @sl-change=${this._aktiv_geaendert}>
               ${msg('Stoßkörper rechnen')}</sl-checkbox>
            <sl-button style="margin-left:1rem" @click=${this._oeffnen}>${msg('Stoßkörper bearbeiten')}</sl-button>
         </p>
         <p class="info" ?hidden=${!st.aktiv}>${this._kurztext(st)}</p>

         <dialog id="dialog_stoss" @input=${this._geaendert} @sl-change=${this._geaendert}>
            <h2>${msg('Stoßkörper')}</h2>
            <p class="hinweis">${msg('Eine Punktmasse trifft in fester Richtung auf einen Knoten, zum Beispiel eine fallende Kugel oder ein Fahrzeug. Körper und Knoten sind nur auf Druck verbunden, der Körper kann also zurückspringen und wieder auftreffen.')}</p>
            <table class="felder">
               <tr><td>${msg('Vorlage')}</td><td>
                  <select id="id_stoss_vorlage" @change=${this._vorlage_gewaehlt}>
                     <option value="kugel">${msg('Kugel')}</option>
                     <option value="pkw">${msg('Pkw')}</option>
                     <option value="lkw">${msg('Lkw')}</option>
                     <option value="eigen">${msg('eigene Werte')}</option>
                  </select></td></tr>
               <tr><td>${msg('Name')}</td><td><input type="text" id="id_stoss_name" maxlength="50" /></td></tr>
               <tr><td>${msg('Masse [t]')}</td><td><input type="number" step="any" id="id_stoss_masse" /></td></tr>
               <tr><td>${msg('getroffener Knoten (ID)')}</td><td><input type="number" step="1" min="1" id="id_stoss_knoten" /></td></tr>
               <tr><td>${msg('Richtung [Grad]')}</td><td><input type="number" step="any" id="id_stoss_richtung" /></td></tr>
               <tr><td>${e.vorlage === 'kugel' ? msg('Fallhöhe bzw. Abstand [m]') : msg('Abstand [m]')}</td><td><input type="number" step="any" id="id_stoss_abstand" /></td></tr>
               <tr><td>${msg('Anfangsgeschwindigkeit [m/s]')}</td><td><input type="number" step="any" id="id_stoss_v0" />
                  <span style="white-space: nowrap">${Number.isFinite(e.v0) ? '= ' + myFormat(e.v0 * 3.6, 0, 1) + ' km/h' : ''}</span></td></tr>
               <tr><td colspan="2"><sl-checkbox id="id_stoss_gravitation">${msg('mit Gravitation')}</sl-checkbox></td></tr>
            </table>
            <p class="hinweis">${msg('Richtung: 0° = in x, 90° = in z nach unten, 180° = gegen x. Der Abstand gilt am Anfang, vom Knoten im Ausgangszustand gemessen.')}</p>
            <p class="hinweis" ?hidden=${!fahrzeug}>${msg('Die Werte der Vorlagen Pkw und Lkw sind Lehrbeispiele. Anpralllasten nach DIN EN 1991-1-7 ersetzen sie nicht: Der Anhang C zur Stoßdynamik ist in Deutschland nicht verbindlich und in der Regel nur für eine Vorbemessung geeignet.')}</p>

            <h3>${msg('Kontakt')}</h3>
            <table class="felder">
               <tr><td>${msg('Kennlinie')}</td><td>
                  <select id="id_stoss_kennlinie">
                     <option value="linear">${msg('linear')}</option>
                     <option value="polygon">${msg('Polygon')}</option>
                  </select></td></tr>
               <tr ?hidden=${e.kennlinie !== 'linear'}><td>k [kN/m]</td><td><input type="number" step="any" id="id_stoss_k" /></td></tr>
               <tr ?hidden=${e.kennlinie !== 'polygon'}><td>${msg('Zeilen s [m]; F [kN]')}</td><td>
                  <textarea id="id_stoss_punkte" autocapitalize="off" autocomplete="off" @input=${filter_zahlenzeilen} rows="4" cols="16" placeholder="0,1; 150"></textarea></td></tr>
               <tr><td>${msg('Entlastung')}</td><td>
                  <select id="id_stoss_entlastung">
                     <option value="elastisch">${msg('elastisch')}</option>
                     <option value="plastisch">${msg('plastisch')}</option>
                  </select></td></tr>
               <tr ?hidden=${e.entlastung !== 'plastisch'}><td>k<sub>e</sub> [kN/m]</td><td><input type="number" step="any" id="id_stoss_ke" /></td></tr>
            </table>
            <p class="hinweis" ?hidden=${e.kennlinie !== 'polygon'}>${msg('Das Polygon beginnt bei (0; 0), nach dem letzten Punkt geht es mit der letzten Steigung weiter.')}</p>
            <p class="hinweis" ?hidden=${e.entlastung !== 'plastisch'}>${msg('Plastisch: Nach der größten Eindrückung fällt die Kraft mit der Steigung k_e, es bleibt eine Verformung.')}</p>
            ${this._bild(e)}
            <p class="info" id="id_stoss_vergleich">${this._vergleich(e)}</p>

            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${this._abbruch}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
      `;
   }

   /** Vergleichswerte gegen ein starres Hindernis */
   private _vergleich(st: TStosskoerper): string {
      if (!this._zeichenbar(st)) return '';
      const v = auftreffgeschwindigkeit(st, G_ERDE);
      if (v <= 0.0) return msg('Der Körper bewegt sich nicht auf den Knoten zu.');
      const w = harter_stoss(st, G_ERDE);
      let text = msg('Gegen ein starres Hindernis') + ': v = ' + myFormat(v, 2, 3) + ' m/s';
      if (Number.isFinite(w.s)) text += ', F max = ' + myFormat(w.F, 1, 2) + ' kN, s max = ' + myFormat(w.s * 1000.0, 1, 2) + ' mm';
      const e = stosszahl(st);
      if (e !== null) text += ', ' + msg('Stoßzahl') + ' e = ' + myFormat(e, 2, 3);
      return text;
   }

   /** Eingaben so weit vollständig, dass Bild und Vergleichswerte möglich sind (der Knoten darf noch fehlen) */
   private _zeichenbar(st: TStosskoerper): boolean {
      const probe = Object.assign(new TStosskoerper(), st);
      probe.knoten = '1';
      return stoss_fehler(probe) === '';
   }

   /** Kennlinie mit Entlastung ab der größten Eindrückung gegen ein starres Hindernis */
   private _bild(st: TStosskoerper) {
      if (!this._zeichenbar(st)) return '';
      const w = harter_stoss(st, G_ERDE);
      const kurve = stoss_kurve(st);
      let s_ende = w.s;
      if (!(s_ende > 0.0) || !Number.isFinite(s_ende)) s_ende = kurve[kurve.length - 1][0];
      const punkte: number[][] = [];
      for (let i = 0; i < kurve.length; i++) {
         const letzter = i === kurve.length - 1;
         if (kurve[i][0] < s_ende && !letzter) {
            punkte.push(kurve[i]);
            continue;
         }
         const [s_a, F_a] = kurve[i - 1];
         const steigung = (kurve[i][1] - F_a) / (kurve[i][0] - s_a);
         if (letzter && s_ende > kurve[i][0]) punkte.push(kurve[i]);
         punkte.push([s_ende, F_a + steigung * (s_ende - s_a)]);
         break;
      }
      const F_ende = punkte[punkte.length - 1][1];
      const B = 300, H = 150, links = 12, unten = 20, oben = 12, rechts = 12;
      const X = (s: number) => links + s / s_ende * (B - links - rechts);
      const Y = (F: number) => H - unten - F / F_ende * (H - unten - oben);
      const linie = punkte.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
      let entlastung = '';
      if (st.entlastung === 'plastisch') {
         const s_bl = s_ende - F_ende / st.ke;
         entlastung = X(s_ende).toFixed(1) + ',' + Y(F_ende).toFixed(1) + ' ' + X(s_bl).toFixed(1) + ',' + Y(0).toFixed(1);
      }
      return html`<svg id="id_stoss_bild" width="${B}" height="${H}" viewBox="0 0 ${B} ${H}" style="max-width:100%;background:white">
         ${svg`<line x1="${links}" y1="${Y(0)}" x2="${B - rechts}" y2="${Y(0)}" stroke="#888" />
            <line x1="${links}" y1="${oben}" x2="${links}" y2="${Y(0)}" stroke="#888" />
            <polyline points="${linie}" fill="none" stroke="#1f5fbf" stroke-width="2" />
            <polyline points="${entlastung}" fill="none" stroke="#d02020" stroke-width="1.5" stroke-dasharray="5 3" />
            <text x="${links + 5}" y="${oben + 6}" font-size="12" fill="#000">F</text>
            <text x="${B - rechts}" y="${H - 5}" font-size="12" text-anchor="end" fill="#000">s</text>`}
      </svg>`;
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   private _setzen(id: string, wert: string | number) {
      this._el<HTMLInputElement>(id).value = String(wert);
   }

   private _aktiv_geaendert(ev: Event) {
      zeitverlauf.stoss.aktiv = (ev.target as HTMLInputElement).checked;
      berechnungErforderlich(true);
      this.version++;
      if (zeitverlauf.stoss.aktiv && zeitverlauf.stoss.knoten === '') this._oeffnen();
   }

   private _anzeigen(st: TStosskoerper) {
      this._setzen('id_stoss_vorlage', st.vorlage);
      this._setzen('id_stoss_name', st.name);
      this._setzen('id_stoss_masse', st.masse);
      this._setzen('id_stoss_knoten', st.knoten);
      this._setzen('id_stoss_richtung', st.richtung);
      this._setzen('id_stoss_abstand', st.abstand);
      this._setzen('id_stoss_v0', st.v0);
      this._el<HTMLInputElement>('id_stoss_gravitation').checked = st.gravitation;
      this._setzen('id_stoss_kennlinie', st.kennlinie);
      this._setzen('id_stoss_k', st.k);
      this._setzen('id_stoss_punkte', st.punkte.map((p) => p[0] + '; ' + p[1]).join('\n'));
      this._setzen('id_stoss_entlastung', st.entlastung);
      this._setzen('id_stoss_ke', st.ke);
      this.entwurf = this._lesen();
   }

   private _lesen(): TStosskoerper {
      const wert = (id: string) => zahl(this._el<HTMLInputElement>(id).value);
      const text = (id: string) => this._el<HTMLInputElement>(id).value.trim();
      const st = new TStosskoerper();
      st.aktiv = zeitverlauf.stoss.aktiv;
      st.vorlage = text('id_stoss_vorlage') as Stossvorlage;
      st.name = text('id_stoss_name') || msg('Körper');
      st.masse = wert('id_stoss_masse');
      st.knoten = text('id_stoss_knoten');
      st.richtung = wert('id_stoss_richtung');
      st.abstand = wert('id_stoss_abstand');
      st.v0 = wert('id_stoss_v0');
      st.gravitation = this._el<HTMLInputElement>('id_stoss_gravitation').checked;
      st.kennlinie = text('id_stoss_kennlinie') as TStosskoerper['kennlinie'];
      st.k = wert('id_stoss_k');
      st.punkte = [];
      for (const zeile of text('id_stoss_punkte').split(/\r?\n/)) {
         if (zeile.trim() === '') continue;
         const teile = zeile.trim().split(/[;\t ]+/);
         st.punkte.push([zahl(teile[0] ?? ''), zahl(teile[1] ?? '')]);
      }
      st.entlastung = text('id_stoss_entlastung') as TStosskoerper['entlastung'];
      st.ke = wert('id_stoss_ke');
      return st;
   }

   private _geaendert() {
      this.entwurf = this._lesen();
   }

   private _vorlage_gewaehlt() {
      const vorlage = this._el<HTMLSelectElement>('id_stoss_vorlage').value as Stossvorlage;
      if (vorlage === 'eigen') {
         this._geaendert();                                  // die Werte bleiben stehen
         return;
      }
      const st = stoss_vorlage(vorlage);
      st.knoten = this._el<HTMLInputElement>('id_stoss_knoten').value.trim();
      this._anzeigen(st);
   }

   private async _oeffnen() {
      await this.updateComplete;
      this._anzeigen(zeitverlauf.stoss);
      this._el<HTMLDialogElement>('dialog_stoss').showModal();
   }

   private _ok() {
      const st = this._lesen();
      const fehler = stoss_fehler(st);
      if (fehler === '' && st.kennlinie === 'linear') {
         // ausgeblendetes Polygon: unvollständige Zeilen nicht speichern
         st.punkte = st.punkte.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
      }
      if (fehler === '' && st.kennlinie === 'polygon' && !Number.isFinite(st.k)) st.k = 300.0;
      if (fehler === '' && st.entlastung === 'elastisch' && !Number.isFinite(st.ke)) st.ke = 20000.0;
      if (fehler !== '') {
         alertdialog('ok', fehler);
         return;
      }
      zeitverlauf.stoss = st;
      berechnungErforderlich(true);
      this.version++;
      this._el<HTMLDialogElement>('dialog_stoss').close('ok');
   }

   private _abbruch() {
      this._el<HTMLDialogElement>('dialog_stoss').close('cancel');
   }
}
