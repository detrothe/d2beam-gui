// Zeitverlauf linear modal (Stufe 5c): Normierung der Eigenformen, Schalter und Dialog für Zeitschritt, Dämpfung,
// Bodenbeschleunigung (Generator, Datei oder künstliches Beben), Kraftanregung, Anfangsverformung und Kontrollknoten.
// Steht im Tab Massen (Daten in pages/zeitverlauf.ts).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import {
   TAkzelerogramm,
   TSpektrumBeben,
   TZeitfunktion,
   TZeitverlauf,
   type Ausgangsart,
   type Bodenart,
   type Daempfungsart,
   type Form,
   type Kraftanzeige,
   type Normierung,
   type Rayleighart,
   type Verfahren,
   type TAccDatei,
   type TDateiInhalt,
   G_ERDE,
   datei_lesen,
   dt_automatisch,
   rayleigh_koeffizienten,
   tabelle_fehler,
   zahl,
   zahlenliste,
   zeitverlauf,
   zeitverlauf_aus_datei,
} from '../pages/zeitverlauf';
import { bau_modus } from '../pages/kombination_nl';
import { zeitintegration } from '../pages/rechnen_optionen';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog, ConfirmDialog } from '../pages/confirm_dialog';
import { spektrum_zu } from '../pages/spektren/liste';
import { myFormat } from '../pages/utility';
import { global_css } from '../styles/global-css';
import { filter_zahlenliste, filter_zahlenzeilen } from './eingabe_filter';
import { felder_css, haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';
import './dr-rayleigh';
import type { drRayleigh, TRayleighWerte } from './dr-rayleigh';
import './dr-spektrum-beben';
import type { drSpektrumBeben } from './dr-spektrum-beben';

@localized()
@customElement('dr-zeitverlauf')
export class drZeitverlauf extends LitElement {
   @state() private version = 0;
   @state() private boden: Bodenart = 'keine';
   @state() private daempfung: Daempfungsart = 'einheitlich';
   @state() private rayleigh_art: Rayleighart = 'koeffizienten';
   @state() private verfahren: Verfahren = 'hht';
   @state() private dt_auto = false;
   @state() private tabellen_voll = false;
   @state() private boden_form: Form = 'sinus';
   @state() private kraft_form: Form = 'sprung';
   @state() private kraft_anzeige: Kraftanzeige = 'automatisch';
   @state() private datei: TDateiInhalt | null = null;      // neu eingelesene Datei, Zuordnung beim ok
   @state() private datei_name = '';
   @state() private spalte_t = 1;                            // 0 = konstanter Zeitschritt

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

         @media (max-width: 600px) {
            input[type='file'] {
               box-sizing: border-box;
               max-width: 100%;
            }
         }
      `];
   }

   /** nach Einlesen einer Datei oder neuer Eingabe */
   aktualisieren() {
      this.version++;
   }

   private _anregung_text(z: TZeitverlauf): string {
      const teile: string[] = [];
      if (z.boden === 'generator') teile.push(msg('Bodenbeschleunigung') + ' ' + this._form_name(z.boden_f.form) + ' ' + (z.boden_richtung === 0 ? 'x' : 'z'));
      else if (z.boden === 'datei') teile.push(msg('Bodenbeschleunigung') + ' ' + (z.akzelerogramm.name || msg('Datei')));
      else if (z.boden === 'spektrum') teile.push(msg('Bodenbeschleunigung') + ' ' + this._beben_text(z));
      if (z.kraft_lf > 0) teile.push(msg('Kraft') + ' Lf ' + z.kraft_lf + ' × ' + this._form_name(z.kraft_f.form));
      if (z.anfang_lf > 0) teile.push(msg('Ausschwingen aus Lf') + ' ' + z.anfang_lf);
      else if (z.anfang_knoten !== '' && z.anfang_wert !== 0) teile.push(msg('Ausschwingen aus') + ' ' + ['u', 'w', 'φ'][z.anfang_richtung] + ' '
         + msg(str`Knoten ${z.anfang_knoten}`) + ' = ' + String(z.anfang_wert).replace('.', ',') + (z.anfang_richtung === 2 ? ' mrad' : ' mm'));
      let text = teile.join(', ');
      if (teile.length === 0) text = msg('keine Anregung');
      if (teile.length === 0 && zeitintegration && z.stoss.aktiv) text = msg('Stoßkörper');
      if (z.ausgang_art !== 'keiner') text += '; ' + msg('Ausgangszustand') + ' ' + (z.ausgang_art === 'lastfall' ? 'Lf ' : z.ausgang_art === 'bauablauf' ? 'B' : 'Ko ') + z.ausgang_nr;
      return text;
   }

   private _beben_text(z: TZeitverlauf): string {
      let norm = z.beben.spektrum;
      const s = spektrum_zu(norm, z.beben.norm);
      if (s) norm = s.name();
      let text = msg('künstliches Beben') + ' (' + norm + ', ' + msg('Startzahl') + ' ' + z.beben.startzahl;
      if (z.beben.umkehren) text += ', ' + msg('Richtung umgekehrt');
      return text + ')';
   }

   private _form_name(f: Form): string {
      return { sprung: msg('Sprung'), rechteck: msg('Rechteckimpuls'), halbsinus: msg('Halbsinusimpuls'), sinus: msg('Sinus'), tabelle: msg('Tabelle') }[f];
   }

   render() {
      void this.version;
      const z = zeitverlauf;
      return html`
         <p ?hidden=${zeitintegration}>
            ${msg('Normierung der Eigenformen:')}
            <select id="id_normierung" @change=${this._normierung_geaendert}>
               <option value="masse" ?selected=${z.normierung === 'masse'}>${msg('generalisierte Masse m = 1')}</option>
               <option value="max" ?selected=${z.normierung === 'max'}>${msg('größte Verschiebung = 1')}</option>
            </select>
         </p>
         <p><b>${zeitintegration ? msg('Zeitverlauf (Zeitintegration am vollen System)') : msg('Zeitverlauf (linear, modale Superposition)')}</b></p>
         <p>
            <sl-checkbox ?hidden=${zeitintegration} .checked=${z.aktiv} @sl-change=${this._aktiv_geaendert}>
               ${msg('Zeitverlauf berechnen')}</sl-checkbox>
            <sl-button style=${zeitintegration ? '' : 'margin-left:1rem'} @click=${this._oeffnen}>${msg('Zeitverlauf bearbeiten')}</sl-button>
         </p>
         <p class="info">
            ${zeitintegration ? this._verfahren_text(z) + ', ' : ''}${dt_automatisch(z) ? msg('Δt automatisch') : 'Δt = ' + z.dt + ' s'}, ${msg('Dauer')} ${z.dauer} s, ${this._daempfung_text(z)}; ${this._anregung_text(z)}
         </p>

         <dialog id="dialog_zeitverlauf">
            <h2>${msg('Zeitverlauf')}</h2>
            <p class="hinweis" ?hidden=${!zeitintegration}>${msg('Die Bewegungsgleichung wird am vollen System Schritt für Schritt integriert, ohne Eigenformen. Mit „Materialeigenschaften nichtlinear“ wirken Federgelenke und Knotenfedern mit ihrer Kennlinie, mit Hysterese und Ausfall. Mehrere Anregungen wirken gleichzeitig. Mit der Berechnungsart „dynamisch (modal)“ kannst du dieselbe Eingabe zum Vergleich rechnen.')}</p>
            <p class="hinweis" ?hidden=${zeitintegration}>${msg('Die Bewegungsgleichung wird mit den Eigenformen entkoppelt, jede Eigenform wird als Einmassenschwinger exakt gelöst (Nigam-Jennings, Anregung zwischen den Zeitschritten linear) und die Antworten werden überlagert. Gerechnet wird linear: Federgelenke und Knotenfedern mit ihrer Anfangssteifigkeit. Mehrere Anregungen wirken gleichzeitig.')}</p>

            <div ?hidden=${!zeitintegration}>
               <h3>${msg('Verfahren')}</h3>
               <table class="felder">
                  <tr><td>${msg('Verfahren')}</td><td>
                     <select id="id_verfahren" @change=${() => { this.verfahren = this._sel('id_verfahren') as Verfahren; }}>
                        <option value="hht">HHT-α</option>
                        <option value="newmark">Newmark</option>
                        <option value="zentral">${msg('zentrale Differenzen (explizit)')}</option>
                     </select></td></tr>
                  <tr ?hidden=${this.verfahren !== 'hht'}><td>α (−1/3 … 0)</td><td><input type="number" step="any" id="id_hht_alpha" /></td></tr>
                  <tr ?hidden=${this.verfahren !== 'newmark'}><td>β</td><td><input type="number" step="any" id="id_newmark_beta" /></td></tr>
                  <tr ?hidden=${this.verfahren !== 'newmark'}><td>γ</td><td><input type="number" step="any" id="id_newmark_gamma" /></td></tr>
               </table>
               <p class="hinweis" ?hidden=${this.verfahren !== 'hht'}>${msg('Hilber, Hughes und Taylor: wie Newmark, dämpft aber hohe Frequenzen, die der Zeitschritt nicht mehr auflöst. Je kleiner α, desto stärker; α = 0 ist Newmark mit β = 1/4 und γ = 1/2.')}</p>
               <p class="hinweis" ?hidden=${this.verfahren !== 'newmark'}>${msg('β = 1/4 und γ = 1/2 (konstante mittlere Beschleunigung) ist für jeden Zeitschritt stabil und dämpft nicht. β = 1/6 (lineare Beschleunigung) ist etwas genauer, aber nur bei kleinem Zeitschritt stabil.')}</p>
               <p class="hinweis" ?hidden=${this.verfahren !== 'zentral'}>${msg('Explizit, ohne Gleichungssystem und ohne Iteration, mit konzentrierten Massen. Stabil nur bis zum kritischen Zeitschritt Δt_cr, der bei kurzen Elementen sehr klein wird; d2beam bestimmt ihn und zeigt ihn an. Jeder Freiheitsgrad braucht eine Masse. Zur Dämpfung passt Rayleigh mit β = 0.')}</p>
            </div>

            <h3>${msg('Zeit')}</h3>
            <table class="felder">
               <tr ?hidden=${!zeitintegration || this.verfahren !== 'zentral'}><td colspan="2"><sl-checkbox id="id_dt_auto"
                  @sl-change=${() => { this.dt_auto = this._el<HTMLInputElement>('id_dt_auto').checked; }}>
                  ${msg('Δt automatisch (0,9 Δt_cr, höchstens T₁/20)')}</sl-checkbox></td></tr>
               <tr ?hidden=${zeitintegration && this.verfahren === 'zentral' && this.dt_auto}><td>${msg('Zeitschritt Δt [s]')}</td><td><input type="number" step="any" id="id_dt" /></td></tr>
               <tr><td>${msg('Dauer [s]')}</td><td><input type="number" step="any" id="id_dauer" /></td></tr>
               <tr ?hidden=${!zeitintegration}><td>${msg('Ausgabeschritt [s] (0 = jeder Zeitschritt)')}</td><td><input type="number" step="any" id="id_dt_ausgabe" /></td></tr>
               <tr><td colspan="2"><sl-checkbox id="id_tabellen_voll"
                  @sl-change=${() => { this.tabellen_voll = this._el<HTMLInputElement>('id_tabellen_voll').checked; }}>
                  ${msg('ausführliche Tabellen in Ausdruck und PDF (sonst nur Extremwerte)')}</sl-checkbox></td></tr>
               <tr ?hidden=${!this.tabellen_voll}><td>${msg('Tabelle: jeder k-te Zeitschritt')}</td><td><input type="number" step="1" min="1" id="id_tabelle_k" /></td></tr>
            </table>
            <p class="hinweis" ?hidden=${!zeitintegration}>${msg('Anhaltswert: Δt höchstens 1/20 der Periode, auf die es ankommt. Gespeichert werden höchstens 20 000 Zeitpunkte, daraus kommen auch die Extremwerte.')}</p>

            <h3>${msg('Dämpfung')}</h3>
            <table class="felder">
               <tr><td>${msg('Art')}</td><td>
                  <select id="id_daempfung" @change=${() => { this.daempfung = this._sel('id_daempfung') as Daempfungsart; }}>
                     <option value="einheitlich">${msg('einheitlich')}</option>
                     <option value="liste">${msg('je Eigenform')}</option>
                     <option value="rayleigh">Rayleigh αM + βK</option>
                  </select></td></tr>
               <tr ?hidden=${this.daempfung !== 'einheitlich'}><td>ξ [%]</td><td><input type="number" step="any" id="id_xi" /></td></tr>
               <tr ?hidden=${this.daempfung !== 'liste'}><td>ξ<sub>1</sub>; ξ<sub>2</sub>; … [%]</td><td><input type="text" id="id_xi_liste" autocapitalize="off" autocomplete="off" @input=${filter_zahlenliste} placeholder="5; 5; 3" /></td></tr>
               <tr ?hidden=${this.daempfung !== 'rayleigh'}><td>${msg('Eingabe')}</td><td>
                  <select id="id_rayleigh_art" @change=${() => { this.rayleigh_art = this._sel('id_rayleigh_art') as Rayleighart; }}>
                     <option value="koeffizienten">${msg('α und β')}</option>
                     <option value="frequenzen">${msg('ξ bei zwei Frequenzen')}</option>
                  </select></td></tr>
               <tr ?hidden=${this.daempfung !== 'rayleigh' || this.rayleigh_art !== 'koeffizienten'}><td>α [1/s]</td><td><input type="number" step="any" id="id_alpha" /></td></tr>
               <tr ?hidden=${this.daempfung !== 'rayleigh' || this.rayleigh_art !== 'koeffizienten'}><td>β [s]</td><td><input type="number" step="any" id="id_beta" /></td></tr>
               <tr ?hidden=${this.daempfung !== 'rayleigh' || this.rayleigh_art !== 'frequenzen'}><td>f<sub>1</sub> [Hz], ξ<sub>1</sub> [%]</td><td class="paar">
                  <input type="number" step="any" id="id_ray_f1" /> <input type="number" step="any" id="id_ray_xi1" /></td></tr>
               <tr ?hidden=${this.daempfung !== 'rayleigh' || this.rayleigh_art !== 'frequenzen'}><td>f<sub>2</sub> [Hz], ξ<sub>2</sub> [%]</td><td class="paar">
                  <input type="number" step="any" id="id_ray_f2" /> <input type="number" step="any" id="id_ray_xi2" /></td></tr>
            </table>
            <dr-rayleigh id="id_rayleigh_hilfe" ?hidden=${this.daempfung !== 'rayleigh'} @rayleigh_uebernehmen=${this._rayleigh_uebernehmen}></dr-rayleigh>
            <p class="hinweis" ?hidden=${this.daempfung !== 'liste'}>${msg('Fehlende Werte: der letzte Wert gilt für alle weiteren Eigenformen.')}</p>
            <p class="hinweis" ?hidden=${this.daempfung !== 'rayleigh'}>${msg('Je Eigenform ξ = α/(2ω) + βω/2.')}</p>
            <p class="hinweis" ?hidden=${!zeitintegration || this.daempfung !== 'rayleigh'}>${msg('Nichtlineare Federn zählen bei βK nicht mit, sonst träte im fließenden Gelenk ein Dämpfungsmoment über der Fließgrenze auf.')}</p>
            <p class="hinweis" ?hidden=${!zeitintegration || this.daempfung === 'rayleigh'}>${msg('Bei der Zeitintegration wirkt diese Dämpfung in den Eigenformen, die im Tab Dynamik gerechnet werden (Anzahl Eigenwerte). Höhere Eigenformen sind ungedämpft.')}</p>

            <h3>${msg('Bodenbeschleunigung')}</h3>
            <table class="felder">
               <tr><td>${msg('Anregung')}</td><td>
                  <select id="id_boden" @change=${() => { this.boden = this._sel('id_boden') as Bodenart; }}>
                     <option value="keine">${msg('keine')}</option>
                     <option value="generator">${msg('Generator')}</option>
                     <option value="datei">${msg('Aufzeichnung (Datei)')}</option>
                     <option value="spektrum">${msg('künstliches Beben aus Antwortspektrum')}</option>
                  </select></td></tr>
               <tr ?hidden=${this.boden !== 'generator'}><td>${msg('Richtung')}</td><td>
                  <select id="id_boden_richtung"><option value="0">x</option><option value="1">z</option></select></td></tr>
            </table>
            <div ?hidden=${this.boden !== 'generator'}>
               ${this._zeitfunktion('boden', this.boden_form, msg('Amplitude [m/s²]'))}
            </div>
            <div ?hidden=${this.boden !== 'datei'}>
               <p class="info">${this._akz_text()}</p>
               <p><input type="file" id="id_datei" style="width:auto" accept=".txt,.csv,.dat,.at2,.AT2,.acc" @change=${this._datei_gewaehlt} /></p>
               ${this._zuordnung()}
               <table class="felder">
                  <tr><td>${msg('Skalierungsfaktor')}</td><td><input type="number" step="any" id="id_faktor" /></td></tr>
               </table>
               <p class="hinweis">${msg('Textdatei mit Zahlenspalten (Trenner Leerzeichen, Tabulator, Semikolon oder Komma; Zeilen mit Text werden übersprungen) oder PEER-Format (AT2, Beschleunigung in g) oder acc-Format (Kopf: Δt; Anzahl der Spalten Beschleunigung und Verschiebung; Anzahl der Messpunkte, Werte in m und s). Zu den Beschleunigungen in x und z kann die Bodenverschiebung gehören (korrigierte Aufzeichnungen), sie wird zum Vergleich mit ausgegeben. Der Skalierungsfaktor gilt für Beschleunigung und Verschiebung. Den Zeitschritt Δt am besten gleich dem Abtastschritt wählen.')}</p>
            </div>

            <dr-spektrum-beben id="id_beben" ?hidden=${this.boden !== 'spektrum'} @beben_erzeugt=${this._beben_erzeugt}></dr-spektrum-beben>

            <h3>${msg('Kraftanregung')}</h3>
            <table class="felder">
               <tr><td>${msg('Lastfall (0 = keine)')}</td><td><input type="number" step="1" min="0" id="id_kraft_lf" /></td></tr>
            </table>
            ${this._zeitfunktion('kraft', this.kraft_form, msg('Faktor f'))}
            <p class="hinweis">${msg('Die Lasten des Lastfalls werden mit f(t) multipliziert.')}</p>

            <h3>${msg('Ausschwingen aus einer Anfangsverformung')}</h3>
            <table class="felder">
               <tr><td>${msg('Lastfall (0 = Einheitskraft am Knoten)')}</td><td><input type="number" step="1" min="0" id="id_anfang_lf" /></td></tr>
               <tr><td>${msg('Knoten (ID)')}</td><td><input type="number" step="1" min="1" id="id_anfang_knoten" /></td></tr>
               <tr><td>${msg('Richtung')}</td><td>
                  <select id="id_anfang_richtung"><option value="0">u (x')</option><option value="1">w (z')</option><option value="2">φ</option></select></td></tr>
               <tr><td>${msg('Verformung dort [mm bzw. mrad]')}</td><td><input type="number" step="any" id="id_anfang_wert" /></td></tr>
            </table>
            <p class="hinweis">${msg('Ausschwingversuch: der Lastfall wird statisch gerechnet, die Verformung aller Knoten ist der Anfangszustand, bei t = 0 wird die Last weggenommen. Mit Knoten und Verformung (ungleich 0) wird die Anfangsverformung so skaliert, dass der Knoten diese Verformung hat. Die Ausgabe zeigt, wie gut die gewählten Eigenformen die Anfangsverformung wiedergeben.')}</p>
            <p class="hinweis">${msg('Ohne Lastfall (0) braucht es Knoten und Verformung: dann wird eine Einheitskraft (bei φ ein Einheitsmoment) am Knoten in dieser Richtung statisch gerechnet und so skaliert, dass der Knoten die angegebene Verformung hat. Ohne Knoten und Verformung gibt es kein Ausschwingen.')}</p>

            <h3>${msg('Ausgangszustand')}</h3>
            <table class="felder">
               <tr><td>${msg('statisch, Th. I. O.')}</td><td>
                  <select id="id_ausgang_art">
                     <option value="keiner">${msg('keiner')}</option>
                     <option value="lastfall">${msg('Lastfall')}</option>
                     <option value="kombination">${msg('Kombination')}</option>
                     <option value="bauablauf">${msg('Bauablauf, Ende der Bauphase')}</option>
                  </select></td></tr>
               <tr><td>${msg('Nummer')}</td><td><input type="number" step="1" min="1" id="id_ausgang_nr" /></td></tr>
            </table>
            <p class="hinweis">${msg('Der Lastfall bzw. die Kombination wird statisch nach Theorie I. Ordnung gerechnet und zu allen Ergebnissen des Zeitverlaufs addiert (z. B. Eigengewicht plus Erdbeben). Das ist exakt, weil beides linear ist; die Massen bleiben die eigene Eingabe (Knotenmassen, Wichte). Eine senkrechte Last ändert die waagerechte Schwingung nicht, außer bei Theorie II. Ordnung (Tab Haupt) mit „Normalkraft (K − K_G)“ weiter oben im Tab Dynamik (P-Δ).')}</p>

            <h3>${msg('Ausgabe')}</h3>
            <table class="felder">
               <tr><td>${msg('Kontrollknoten (ID)')}</td><td><input type="number" step="1" min="1" id="id_kontrollknoten" /></td></tr>
               <tr><td>${msg('Richtung')}</td><td>
                  <select id="id_kontroll_richtung"><option value="0">u (x')</option><option value="1">w (z')</option><option value="2">φ</option></select></td></tr>
            </table>
            <p class="hinweis">${msg('Kontrollknoten: Verschiebung für die Zeitverlaufskurve und die Tabelle; leer = Knoten mit der größten Verschiebung. Verschiebungen relativ zum Boden.')}</p>
            <table class="felder">
               <tr><td>${msg('dargestellte Kraft')}</td><td>
                  <select id="id_kraft_anzeige" @change=${() => { this.kraft_anzeige = this._sel('id_kraft_anzeige') as Kraftanzeige; }}>
                     <option value="automatisch">${msg('automatisch')}</option>
                     <option value="summe_x">${msg('Summe der Lasten in x')}</option>
                     <option value="summe_z">${msg('Summe der Lasten in z')}</option>
                     <option value="knoten">${msg('Last an einem Knoten')}</option>
                     <option value="faktor">${msg('Faktor f(t)')}</option>
                     <option value="stoss">${msg('Kontaktkraft des Stoßkörpers')}</option>
                     <option value="keine">${msg('keine')}</option>
                  </select></td></tr>
               <tr ?hidden=${this.kraft_anzeige !== 'knoten'}><td>${msg('Knoten (ID)')}</td><td><input type="number" step="1" min="1" id="id_kraft_knoten" /></td></tr>
               <tr ?hidden=${this.kraft_anzeige !== 'knoten'}><td>${msg('Richtung')}</td><td>
                  <select id="id_kraft_richtung"><option value="0">P_x</option><option value="1">P_z</option><option value="2">M</option></select></td></tr>
            </table>
            <p class="hinweis">${msg('Die Zeitverlaufskurve im Tab Ergebnisse zeigt diese Kraft in einem eigenen Diagramm über der Verschiebung. Automatisch: beim Stoß die Kontaktkraft, sonst die größere der beiden Lastsummen des Lastfalls mal f(t), bei reinen Momenten f(t).')}</p>

            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${this._abbruch}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
      `;
   }

   private _zeitfunktion(p: string, form: Form, amplitude_text: string) {
      return html`
         <table class="felder">
            <tr><td>${msg('Zeitfunktion')}</td><td>
               <select id="id_${p}_form" @change=${() => this._form_geaendert(p)}>
                  ${p === 'kraft' ? html`<option value="sprung">${msg('Sprung')}</option>` : ''}
                  <option value="rechteck">${msg('Rechteckimpuls')}</option>
                  <option value="halbsinus">${msg('Halbsinusimpuls')}</option>
                  <option value="sinus">${msg('Sinus')}</option>
                  <option value="tabelle">${msg('Tabelle')}</option>
               </select></td></tr>
            <tr ?hidden=${form === 'tabelle'}><td>${amplitude_text}</td><td><input type="number" step="any" id="id_${p}_amplitude" /></td></tr>
            <tr ?hidden=${form === 'tabelle' || form === 'sprung'}><td>${form === 'sinus' ? msg('Periode T [s]') : msg('Dauer t_d [s]')}</td><td><input type="number" step="any" id="id_${p}_td" /></td></tr>
            <tr ?hidden=${form !== 'sinus'}><td>${msg('Anzahl Perioden')}</td><td><input type="number" step="any" id="id_${p}_perioden" /></td></tr>
            <tr ?hidden=${form !== 'tabelle'}><td>${msg('Zeilen t; f')}</td><td><textarea id="id_${p}_tabelle" autocapitalize="off" autocomplete="off" @input=${filter_zahlenzeilen} rows="4" cols="18" placeholder="0; 0\n0,1; 1\n0,2; 0"></textarea></td></tr>
         </table>
         <p class="hinweis" ?hidden=${form !== 'tabelle'}>${msg('Zwischen den Punkten linear, nach dem letzten Punkt bleibt der letzte Wert.')}</p>`;
   }

   private _akz_text(): string {
      const a = zeitverlauf.akzelerogramm;
      if (this.datei) return msg('neu eingelesen') + ': ' + this.datei_name + ', ' + this.datei.zeilen + ' ' + msg('Werte');
      if (a.t.length === 0 || zeitverlauf.beben.erzeugt) return msg('keine Aufzeichnung eingelesen');
      const max = (w: number[]) => w.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      const teile = [a.name + (a.quelle ? ' (' + a.quelle + ')' : ''), a.t.length + ' ' + msg('Werte'), 't = ' + myFormat(a.t[0], 0, 4) + ' … ' + myFormat(a.t[a.t.length - 1], 0, 4) + ' s'];
      if (a.ax.length > 0) teile.push('max |a_x| = ' + myFormat(max(a.ax), 2, 3) + ' m/s²');
      if (a.az.length > 0) teile.push('max |a_z| = ' + myFormat(max(a.az), 2, 3) + ' m/s²');
      if (a.ux.length > 0) teile.push('max |u_x| = ' + myFormat(max(a.ux) * 1000.0, 1, 2) + ' mm');
      if (a.uz.length > 0) teile.push('max |u_z| = ' + myFormat(max(a.uz) * 1000.0, 1, 2) + ' mm');
      return teile.join(', ');
   }

   private _zuordnung() {
      const d = this.datei;
      if (!d) return '';
      if (d.acc) return this._zuordnung_acc(d.acc);
      if (d.at2) {
         return html`
            <p class="info">${msg('PEER-Format')}: Δt = ${d.at2.dt} s, ${msg('Beschleunigung in g')}</p>
            <table class="felder"><tr><td>${msg('Richtung')}</td><td>
               <select id="id_at2_richtung"><option value="0">x</option><option value="1">z</option></select></td></tr></table>`;
      }
      const ns = d.spalten.length;
      const auswahl = (id: string, wert: number, leer: string) => html`
         <select id=${id}>
            <option value="0" ?selected=${wert === 0}>${leer}</option>
            ${d.spalten.map((_, j) => html`<option value=${j + 1} ?selected=${wert === j + 1}>${msg('Spalte')} ${j + 1}</option>`)}
         </select>`;
      return html`
         <p class="info">${ns} ${msg('Spalten')}, ${msg('erste Zeile')}: ${d.spalten.map((s) => s[0]).join('  ')}</p>
         <table class="felder">
            <tr><td>t [s]</td><td>
               <select id="id_spalte_t" @change=${() => { this.spalte_t = Number(this._sel('id_spalte_t')); }}>
                  <option value="0" ?selected=${this.spalte_t === 0}>${msg('konstanter Zeitschritt')}</option>
                  ${d.spalten.map((_, j) => html`<option value=${j + 1} ?selected=${this.spalte_t === j + 1}>${msg('Spalte')} ${j + 1}</option>`)}
               </select></td></tr>
            <tr ?hidden=${this.spalte_t !== 0}><td>${msg('Abtastschritt [s]')}</td><td><input type="number" step="any" id="id_datei_dt" value="0.01" /></td></tr>
            <tr><td>a<sub>x</sub></td><td>${auswahl('id_spalte_ax', ns >= 2 ? 2 : 0, '–')}</td></tr>
            <tr><td>a<sub>z</sub></td><td>${auswahl('id_spalte_az', 0, '–')}</td></tr>
            <tr><td>u<sub>x</sub> (${msg('optional')})</td><td>${auswahl('id_spalte_ux', 0, '–')}</td></tr>
            <tr><td>u<sub>z</sub> (${msg('optional')})</td><td>${auswahl('id_spalte_uz', 0, '–')}</td></tr>
            <tr><td>${msg('Einheit der Beschleunigung')}</td><td>
               <select id="id_einheit_a"><option value="1">m/s²</option><option value="${G_ERDE}">g</option><option value="0.01">cm/s²</option></select></td></tr>
            <tr><td>${msg('Einheit der Verschiebung')}</td><td>
               <select id="id_einheit_u"><option value="1">m</option><option value="0.01">cm</option><option value="0.001">mm</option></select></td></tr>
         </table>`;
   }

   private _zuordnung_acc(acc: TAccDatei) {
      const na = acc.a.length, nu = acc.u.length, n = acc.a[0].length;
      const r = ['x', 'y', 'z'];
      const max = (w: number[]) => w.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      const quelle = (id: string, wert: number) => html`
         <select id=${id}>
            <option value="-1" ?selected=${wert < 0}>–</option>
            ${acc.a.map((_, j) => html`<option value=${j} ?selected=${wert === j}>${r[j]} ${msg('der Datei')}</option>`)}
         </select>`;
      return html`
         <p class="info">${msg('acc-Format')}: Δt = ${acc.dt} s, ${n} ${msg('Messpunkte')}${n < acc.n_kopf ? html` (<b>${msg(str`laut Kopf ${acc.n_kopf}`)}</b>)` : ''},
            ${na} ${msg('Spalten Beschleunigung')}, ${nu} ${msg('Spalten Verschiebung')}; max |a| = ${acc.a.map((w, j) => r[j] + ' ' + myFormat(max(w), 2, 3)).join(', ')} m/s²</p>
         <table class="felder">
            <tr><td>${msg('Faktoren der Spalten')} ${r.slice(0, na).join(', ')}</td><td class="paar">
               ${acc.a.map((_, j) => html`<input type="number" step="any" id="id_acc_f${j}" value="1" />`)}</td></tr>
            <tr><td>${msg('Anregung in x des Modells')}</td><td>${quelle('id_acc_x', 0)}</td></tr>
            <tr><td>${msg('Anregung in z des Modells')}</td><td>${quelle('id_acc_z', -1)}</td></tr>
            <tr><td colspan="2"><sl-checkbox id="id_acc_oben" checked>
               ${msg('z der Datei zeigt nach oben (Vorzeichen für z des Modells umdrehen, dort zeigt z nach unten)')}</sl-checkbox></td></tr>
         </table>
         <p class="hinweis">${msg('Die Faktoren gelten je Spalte der Datei für Beschleunigung und Verschiebung, der Skalierungsfaktor darunter zusätzlich für alles. Sind die Spalten der Datei gleich (nur eine Komponente gespeichert), nur eine Richtung zuordnen. Δt und Dauer wurden aus der Datei übernommen.')}</p>`;
   }

   private _verfahren_text(z: TZeitverlauf): string {
      if (z.verfahren === 'zentral') return msg('zentrale Differenzen (explizit)');
      if (z.verfahren === 'newmark') return 'Newmark β = ' + myFormat(z.newmark_beta, 0, 4) + ', γ = ' + myFormat(z.newmark_gamma, 0, 4);
      return 'HHT-α, α = ' + myFormat(z.hht_alpha, 0, 4);
   }

   private _daempfung_text(z: TZeitverlauf): string {
      if (z.daempfung === 'rayleigh') {
         if (z.rayleigh_art === 'koeffizienten') return 'Rayleigh α = ' + z.rayleigh_alpha + ', β = ' + z.rayleigh_beta;
         return 'Rayleigh ξ = ' + myFormat(z.rayleigh_xi[0], 0, 3) + ' % (' + myFormat(z.rayleigh_f[0], 0, 4) + ' Hz), '
            + myFormat(z.rayleigh_xi[1], 0, 3) + ' % (' + myFormat(z.rayleigh_f[1], 0, 4) + ' Hz)';
      }
      if (z.daempfung === 'liste') return 'ξ = ' + zahlenliste(z.xi_liste).join('; ') + ' %';
      return 'ξ = ' + z.xi + ' %';
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   private _sel(id: string): string {
      return this._el<HTMLSelectElement>(id)?.value ?? '';
   }

   private _setzen(id: string, wert: string | number) {
      const e = this._el<HTMLInputElement>(id);
      if (e) e.value = String(wert);
   }

   private _normierung_geaendert() {
      zeitverlauf.normierung = this._sel('id_normierung') as Normierung;
      berechnungErforderlich(true);
   }

   private _aktiv_geaendert(ev: Event) {
      zeitverlauf.aktiv = (ev.target as HTMLInputElement).checked;
      berechnungErforderlich(true);
      this.version++;
   }

   private _form_geaendert(p: string) {
      const f = this._sel('id_' + p + '_form') as Form;
      if (p === 'boden') this.boden_form = f; else this.kraft_form = f;
   }

   /** α und β aus dem Diagramm in die Eingabefelder, die beiden Frequenzen bleiben für die andere Eingabeart erhalten */
   private _rayleigh_uebernehmen(e: CustomEvent<TRayleighWerte>) {
      const w = e.detail;
      this._setzen('id_alpha', Number(w.alpha.toPrecision(8)));
      this._setzen('id_beta', Number(w.beta.toPrecision(8)));
      this._setzen('id_ray_f1', w.f[0]);
      this._setzen('id_ray_f2', w.f[1]);
      this._setzen('id_ray_xi1', w.xi[0]);
      this._setzen('id_ray_xi2', w.xi[1]);
      this.rayleigh_art = 'koeffizienten';
      this._setzen('id_rayleigh_art', 'koeffizienten');
   }

   /** Dauer und Zeitschritt an das erzeugte Beben anpassen (lässt sich vor dem ok noch ändern) */
   private _beben_erzeugt(e: CustomEvent<{ dauer: number, dt: number }>) {
      if (!(zahl(this._el<HTMLInputElement>('id_dauer').value) >= e.detail.dauer)) this._setzen('id_dauer', e.detail.dauer);
      if (!(zahl(this._el<HTMLInputElement>('id_dt').value) <= e.detail.dt)) this._setzen('id_dt', e.detail.dt);
   }

   private _funktion_setzen(p: string, f: TZeitfunktion) {
      this._setzen('id_' + p + '_form', f.form);
      this._setzen('id_' + p + '_amplitude', f.amplitude);
      this._setzen('id_' + p + '_td', f.td);
      this._setzen('id_' + p + '_perioden', f.perioden);
      this._setzen('id_' + p + '_tabelle', f.tabelle);
   }

   private _funktion_lesen(p: string): TZeitfunktion {
      const f = new TZeitfunktion();
      f.form = this._sel('id_' + p + '_form') as Form;
      f.amplitude = zahl(this._el<HTMLInputElement>('id_' + p + '_amplitude').value);
      f.td = zahl(this._el<HTMLInputElement>('id_' + p + '_td').value);
      f.perioden = zahl(this._el<HTMLInputElement>('id_' + p + '_perioden').value);
      f.tabelle = this._el<HTMLTextAreaElement>('id_' + p + '_tabelle').value.trim();
      return f;
   }

   private _funktion_fehler(f: TZeitfunktion): string {
      if (f.form === 'tabelle') return tabelle_fehler(f.tabelle) ? msg('Bitte die Tabelle der Zeitfunktion als Zeilen „t; f“ mit steigenden Zeiten eingeben.') : '';
      if (!Number.isFinite(f.amplitude)) return msg('Bitte die Amplitude der Zeitfunktion als Zahl eingeben.');
      if (f.form !== 'sprung' && !(f.td > 0)) return msg('Dauer bzw. Periode der Zeitfunktion müssen größer als null sein.');
      if (f.form === 'sinus' && !(f.perioden > 0)) return msg('Die Anzahl der Perioden muss größer als null sein.');
      return '';
   }

   private async _oeffnen() {
      const z = zeitverlauf;
      this.boden = z.boden;
      this.daempfung = z.daempfung;
      this.rayleigh_art = z.rayleigh_art;
      this.verfahren = z.verfahren;
      this.dt_auto = z.dt_auto;
      this.tabellen_voll = z.tabellen_voll;
      this.boden_form = z.boden_f.form;
      this.kraft_form = z.kraft_f.form;
      this.kraft_anzeige = z.kraft_anzeige;
      this.datei = null;
      this.datei_name = '';
      await this.updateComplete;
      this._setzen('id_dt', z.dt);
      this._el<HTMLInputElement>('id_dt_auto').checked = z.dt_auto;
      this._setzen('id_dauer', z.dauer);
      this._setzen('id_tabelle_k', z.tabelle_k);
      this._el<HTMLInputElement>('id_tabellen_voll').checked = z.tabellen_voll;
      this._setzen('id_daempfung', z.daempfung);
      this._setzen('id_xi', z.xi);
      this._setzen('id_xi_liste', z.xi_liste);
      this._setzen('id_alpha', z.rayleigh_alpha);
      this._setzen('id_beta', z.rayleigh_beta);
      this._setzen('id_rayleigh_art', z.rayleigh_art);
      this._setzen('id_ray_f1', z.rayleigh_f[0]);
      this._setzen('id_ray_f2', z.rayleigh_f[1]);
      this._setzen('id_ray_xi1', z.rayleigh_xi[0]);
      this._setzen('id_ray_xi2', z.rayleigh_xi[1]);
      this._el<drRayleigh>('id_rayleigh_hilfe').starten({ alpha: z.rayleigh_alpha, beta: z.rayleigh_beta, f: z.rayleigh_f, xi: z.rayleigh_xi }, z.rayleigh_art === 'koeffizienten');
      this._setzen('id_verfahren', z.verfahren);
      this._setzen('id_hht_alpha', z.hht_alpha);
      this._setzen('id_newmark_beta', z.newmark_beta);
      this._setzen('id_newmark_gamma', z.newmark_gamma);
      this._setzen('id_dt_ausgabe', z.dt_ausgabe);
      this._setzen('id_boden', z.boden);
      this._setzen('id_boden_richtung', z.boden_richtung);
      this._funktion_setzen('boden', z.boden_f);
      this._setzen('id_faktor', z.faktor);
      this._el<drSpektrumBeben>('id_beben').starten(z);
      this._setzen('id_kraft_lf', z.kraft_lf);
      this._funktion_setzen('kraft', z.kraft_f);
      this._setzen('id_anfang_lf', z.anfang_lf);
      this._setzen('id_anfang_knoten', z.anfang_knoten);
      this._setzen('id_anfang_richtung', z.anfang_richtung);
      this._setzen('id_anfang_wert', z.anfang_wert);
      this._setzen('id_ausgang_art', z.ausgang_art);
      // Bauzustände „nein“ (Tab Haupt): Ausgang im Bauablauf nur zeigen, wenn er schon gewählt ist
      const opt_bau = this.shadowRoot?.querySelector('#id_ausgang_art option[value="bauablauf"]') as HTMLOptionElement | null;
      if (opt_bau) opt_bau.hidden = bau_modus === 0 && z.ausgang_art !== 'bauablauf';
      this._setzen('id_ausgang_nr', z.ausgang_nr);
      this._setzen('id_kontrollknoten', z.kontrollknoten);
      this._setzen('id_kontroll_richtung', z.kontroll_richtung);
      this._setzen('id_kraft_anzeige', z.kraft_anzeige);
      this._setzen('id_kraft_knoten', z.kraft_knoten);
      this._setzen('id_kraft_richtung', z.kraft_richtung);
      // Stoßkörper gibt es nur bei der Zeitintegration
      const opt_stoss = this.shadowRoot?.querySelector('#id_kraft_anzeige option[value="stoss"]') as HTMLOptionElement | null;
      if (opt_stoss) opt_stoss.hidden = !zeitintegration && z.kraft_anzeige !== 'stoss';
      this._setzen('id_datei', '');
      this._el<HTMLDialogElement>('dialog_zeitverlauf').showModal();
   }

   private _datei_gewaehlt(ev: Event) {
      const file = (ev.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
         const d = datei_lesen(String(reader.result ?? ''));
         if (d.zeilen < 2) {
            alertdialog('ok', msg('In der Datei wurden keine Zahlenwerte gefunden.'));
            this.datei = null;
            return;
         }
         this.datei = d;
         this.datei_name = file.name;
         this.spalte_t = d.spalten.length >= 2 ? 1 : 0;
         if (d.acc) {
            // Zeitschritt und Dauer der Aufzeichnung übernehmen (lässt sich vor dem ok noch ändern)
            this._setzen('id_dt', d.acc.dt);
            this._setzen('id_dauer', Number(((d.zeilen - 1) * d.acc.dt).toPrecision(10)));
         }
      };
      reader.readAsText(file);
   }

   private _akzelerogramm_aus_datei(): TAkzelerogramm | string {
      // Zuordnung der neu eingelesenen Datei anwenden; Fehlertext oder Aufzeichnung
      const d = this.datei!;
      const a = new TAkzelerogramm();
      a.name = this.datei_name;
      if (d.acc) return this._akzelerogramm_acc(d.acc, a);
      if (d.at2) {
         a.t = d.at2.werte.map((_, i) => i * d.at2!.dt);
         const w = d.at2.werte.map((x) => x * G_ERDE);
         if (this._sel('id_at2_richtung') === '1') a.az = w; else a.ax = w;
         return a;
      }
      const st = Number(this._sel('id_spalte_t'));
      const s = (id: string) => Number(this._sel(id));
      const fa = Number(this._sel('id_einheit_a')), fu = Number(this._sel('id_einheit_u'));
      const n = d.zeilen;
      if (st === 0) {
         const dt = zahl(this._el<HTMLInputElement>('id_datei_dt').value);
         if (!(dt > 0)) return msg('Der Abtastschritt muss größer als null sein.');
         a.t = Array.from({ length: n }, (_, i) => i * dt);
      } else {
         a.t = d.spalten[st - 1].slice();
         for (let i = 0; i < n; i++) {
            if (!Number.isFinite(a.t[i]) || (i > 0 && !(a.t[i] > a.t[i - 1]))) return msg('Die Zeiten in der Datei müssen ansteigen.');
         }
      }
      const spalte = (j: number, f: number) => (j > 0 ? d.spalten[j - 1].map((x) => (Number.isFinite(x) ? x * f : 0.0)) : []);
      a.ax = spalte(s('id_spalte_ax'), fa);
      a.az = spalte(s('id_spalte_az'), fa);
      a.ux = spalte(s('id_spalte_ux'), fu);
      a.uz = spalte(s('id_spalte_uz'), fu);
      if (a.ax.length === 0 && a.az.length === 0) return msg('Bitte mindestens eine Spalte für die Bodenbeschleunigung (a_x oder a_z) wählen.');
      return a;
   }

   private _akzelerogramm_acc(acc: TAccDatei, a: TAkzelerogramm): TAkzelerogramm | string {
      const n = acc.a[0].length;
      const r = ['x', 'y', 'z'];
      const f: number[] = [];
      for (let j = 0; j < acc.a.length; j++) {
         f.push(zahl(this._el<HTMLInputElement>('id_acc_f' + j).value));
         if (!Number.isFinite(f[j])) return msg('Bitte die Faktoren der Spalten als Zahlen eingeben.');
      }
      const jx = Number(this._sel('id_acc_x')), jz = Number(this._sel('id_acc_z'));
      if (jx < 0 && jz < 0) return msg('Bitte mindestens eine Richtung der Datei der Anregung in x oder z zuordnen.');
      const oben = this._el<HTMLInputElement>('id_acc_oben').checked;
      a.t = Array.from({ length: n }, (_, i) => i * acc.dt);
      const teile: string[] = [];
      const zuordnen = (j: number, modell: string, vz: number): { a: number[], u: number[] } => {
         if (j < 0) return { a: [], u: [] };
         const g = vz * f[j];
         teile.push(modell + ' ← ' + (vz < 0 ? '−' : '') + r[j] + ' · ' + myFormat(f[j], 0, 4));
         return { a: acc.a[j].map((x) => x * g), u: j < acc.u.length ? acc.u[j].map((x) => x * g) : [] };
      };
      const x = zuordnen(jx, 'x', 1);
      const z = zuordnen(jz, 'z', jz === 2 && oben ? -1 : 1);
      a.ax = x.a; a.ux = x.u;
      a.az = z.a; a.uz = z.u;
      a.quelle = teile.join('; ');
      return a;
   }

   private async _ok() {
      const wert = (id: string) => zahl(this._el<HTMLInputElement>(id).value);
      const z = new TZeitverlauf();
      z.normierung = zeitverlauf.normierung;
      z.aktiv = zeitverlauf.aktiv;
      z.dt = wert('id_dt');
      z.dt_auto = this._el<HTMLInputElement>('id_dt_auto').checked;
      z.dauer = wert('id_dauer');
      z.tabelle_k = Math.round(wert('id_tabelle_k'));
      z.tabellen_voll = this._el<HTMLInputElement>('id_tabellen_voll').checked;
      z.daempfung = this._sel('id_daempfung') as Daempfungsart;
      z.xi = wert('id_xi');
      z.xi_liste = this._el<HTMLInputElement>('id_xi_liste').value.trim();
      z.rayleigh_alpha = wert('id_alpha');
      z.rayleigh_beta = wert('id_beta');
      z.rayleigh_art = this._sel('id_rayleigh_art') as Rayleighart;
      z.rayleigh_f = [wert('id_ray_f1'), wert('id_ray_f2')];
      z.rayleigh_xi = [wert('id_ray_xi1'), wert('id_ray_xi2')];
      z.verfahren = this._sel('id_verfahren') as Verfahren;
      z.hht_alpha = wert('id_hht_alpha');
      z.newmark_beta = wert('id_newmark_beta');
      z.newmark_gamma = wert('id_newmark_gamma');
      z.dt_ausgabe = wert('id_dt_ausgabe') || 0.0;
      z.boden = this._sel('id_boden') as Bodenart;
      z.boden_richtung = Number(this._sel('id_boden_richtung'));
      z.boden_f = this._funktion_lesen('boden');
      z.faktor = wert('id_faktor');
      z.kraft_lf = Math.round(wert('id_kraft_lf') || 0);
      z.kraft_f = this._funktion_lesen('kraft');
      z.anfang_lf = Math.round(wert('id_anfang_lf') || 0);
      z.anfang_knoten = this._el<HTMLInputElement>('id_anfang_knoten').value.trim();
      z.anfang_richtung = Number(this._sel('id_anfang_richtung'));
      z.ausgang_art = this._sel('id_ausgang_art') as Ausgangsart;
      z.ausgang_nr = Math.round(wert('id_ausgang_nr') || 1);
      z.anfang_wert = wert('id_anfang_wert') || 0.0;
      z.kontrollknoten = this._el<HTMLInputElement>('id_kontrollknoten').value.trim();
      z.kontroll_richtung = Number(this._sel('id_kontroll_richtung'));
      z.kraft_anzeige = this._sel('id_kraft_anzeige') as Kraftanzeige;
      z.kraft_knoten = this._el<HTMLInputElement>('id_kraft_knoten').value.trim();
      z.kraft_richtung = Number(this._sel('id_kraft_richtung'));
      z.akzelerogramm = zeitverlauf.akzelerogramm;
      z.beben = zeitverlauf.beben;
      z.stoss = zeitverlauf.stoss;

      const fehler = (t: string) => { alertdialog('ok', t); };
      if (dt_automatisch(z) && !(z.dt > 0)) z.dt = zeitverlauf.dt;      // das Feld ist dann ausgeblendet
      if (!(z.dt > 0)) return fehler(msg('Der Zeitschritt muss größer als null sein.'));
      if (!(z.dauer > 0) || (!dt_automatisch(z) && !(z.dauer >= z.dt))) return fehler(msg('Die Dauer muss mindestens einen Zeitschritt lang sein.'));
      if (!dt_automatisch(z) && z.dauer / z.dt > 1000000) return fehler(msg('Höchstens 1 000 000 Zeitschritte.'));
      if (!z.tabellen_voll && !(z.tabelle_k >= 1)) z.tabelle_k = zeitverlauf.tabelle_k;      // das Feld ist dann ausgeblendet
      if (!(z.tabelle_k >= 1)) return fehler(msg('k muss mindestens 1 sein.'));
      if (z.daempfung === 'einheitlich' && !(z.xi >= 0 && z.xi < 100)) return fehler(msg('ξ muss zwischen 0 und 100 % liegen.'));
      if (z.daempfung === 'liste') {
         const l = zahlenliste(z.xi_liste);
         if (l.length === 0 || l.some((x) => !(x >= 0 && x < 100))) return fehler(msg('Bitte die Dämpfungsgrade als Zahlen zwischen 0 und 100 eingeben, durch ; getrennt.'));
      }
      if (z.daempfung === 'rayleigh') {
         if (z.rayleigh_art === 'frequenzen') {
            const [f1, f2] = z.rayleigh_f, [xi1, xi2] = z.rayleigh_xi;
            if (!(f1 > 0 && f2 > f1)) return fehler(msg('Bitte zwei Frequenzen größer als null eingeben, f₂ größer als f₁.'));
            if (!(xi1 >= 0 && xi1 < 100 && xi2 >= 0 && xi2 < 100)) return fehler(msg('ξ muss zwischen 0 und 100 % liegen.'));
         }
         const r = rayleigh_koeffizienten(z);
         if (!(r.alpha >= 0 && r.beta >= 0)) {
            if (z.rayleigh_art === 'frequenzen') return fehler(msg('Aus diesen Dämpfungsgraden folgt ein negatives α oder β. Bitte die Werte ξ₁ und ξ₂ näher zusammen wählen.'));
            return fehler(msg('α und β dürfen nicht negativ sein.'));
         }
      }
      if (z.verfahren === 'hht' && !(z.hht_alpha >= -1 / 3 && z.hht_alpha <= 0)) return fehler(msg('α des Verfahrens HHT-α muss zwischen −1/3 und 0 liegen.'));
      if (z.verfahren === 'newmark' && !(z.newmark_beta > 0 && z.newmark_gamma >= 0.5)) return fehler(msg('Bei Newmark muss β größer als null und γ mindestens 0,5 sein.'));
      if (!(z.dt_ausgabe >= 0)) return fehler(msg('Der Ausgabeschritt darf nicht negativ sein.'));
      if (z.boden === 'generator') {
         const t = this._funktion_fehler(z.boden_f);
         if (t) return fehler(t);
      }
      if (z.boden === 'datei') {
         if (this.datei) {
            const a = this._akzelerogramm_aus_datei();
            if (typeof a === 'string') return fehler(a);
            z.akzelerogramm = a;
            z.beben = Object.assign(new TSpektrumBeben(), z.beben, { erzeugt: false });
         }
         if (z.akzelerogramm.t.length === 0 || z.beben.erzeugt) return fehler(msg('Bitte eine Datei mit der Aufzeichnung wählen.'));
         if (!Number.isFinite(z.faktor)) return fehler(msg('Bitte den Skalierungsfaktor als Zahl eingeben.'));
      }
      if (z.boden === 'spektrum') {
         const t = this._el<drSpektrumBeben>('id_beben').fehler();
         if (t) return fehler(t);
         z.faktor = 1.0;
      }
      if (!(z.kraft_lf >= 0) || !(z.anfang_lf >= 0)) return fehler(msg('Der Lastfall ist eine Zahl ab 0.'));
      if (z.kraft_lf > 0) {
         const t = this._funktion_fehler(z.kraft_f);
         if (t) return fehler(t);
      }
      if (z.anfang_lf === 0 && (z.anfang_knoten !== '') !== (z.anfang_wert !== 0)) {
         return fehler(msg('Für das Ausschwingen ohne Lastfall bitte Knoten und Verformung (ungleich 0) angeben, sonst beides leer bzw. 0 lassen.'));
      }
      if (z.ausgang_art !== 'keiner' && !(z.ausgang_nr >= 1)) return fehler(msg('Die Nummer des Ausgangszustands ist eine Zahl ab 1.'));
      if (z.kraft_anzeige === 'knoten' && z.kraft_knoten === '') return fehler(msg('Bitte den Knoten angeben, dessen Last dargestellt werden soll.'));
      for (const id of [z.anfang_knoten, z.kontrollknoten, z.kraft_knoten]) {
         if (id !== '' && !(Number(id) > 0)) return fehler(msg('Die Knoten-ID ist eine Zahl größer null oder bleibt leer.'));
      }
      if (z.boden === 'spektrum') {
         // das Beben ersetzt eine eingelesene Aufzeichnung: vorher fragen
         if (zeitverlauf.akzelerogramm.t.length > 0 && !zeitverlauf.beben.erzeugt) {
            const dialog = new ConfirmDialog({
               question_Text: msg(str`Das künstliche Beben ersetzt die eingelesene Aufzeichnung „${zeitverlauf.akzelerogramm.name}“. Fortfahren?`),
               trueButton_Text: msg('ja'),
               falseButton_Text: msg('nein'),
            });
            const weiter = await dialog.confirm();
            if (!weiter) return;
         }
         this._el<drSpektrumBeben>('id_beben').uebernehmen(z);
      }
      zeitverlauf_aus_datei(JSON.parse(JSON.stringify(z)));
      berechnungErforderlich(true);
      this.datei = null;
      this.version++;
      this._el<HTMLDialogElement>('dialog_zeitverlauf').close('ok');
   }

   private _abbruch() {
      this.datei = null;
      this._el<HTMLDialogElement>('dialog_zeitverlauf').close('cancel');
   }
}
