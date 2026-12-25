// Aufklappbare Hilfe zur Rayleigh-Dämpfung im Dialog Zeitverlauf: Dämpfungsgrade bei zwei Frequenzen eingeben, im Diagramm
// ablesen, wie stark die Eigenfrequenzen gedämpft werden, und α, β in den Dialog übernehmen (Ereignis rayleigh_uebernehmen).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { msg, localized } from '@lit/localize';

import { zahl } from '../pages/zeitverlauf';
import { dyn_omega } from '../pages/rechnen_ergebnisse';
import { rayleigh_aus_frequenzen, rayleigh_diagramm, rayleigh_xi } from '../pages/rayleigh_diagramm';
import { myFormat } from '../pages/utility';
import { global_css } from '../styles/global-css';

export interface TRayleighWerte {
   alpha: number;
   beta: number;
   f: number[];                          // Hz
   xi: number[];                         // %
}

const MAX_EIGEN = 10;                    // so viele Eigenfrequenzen in der Tabelle

@localized()
@customElement('dr-rayleigh')
export class drRayleigh extends LitElement {
   @state() private f1 = '1';
   @state() private f2 = '10';
   @state() private xi1 = '5';
   @state() private xi2 = '5';
   @state() private alpha = '';          // maßgebend für Diagramm und Übernahme
   @state() private beta = '';
   @state() private gleich = true;       // gleiche Dämpfung bei f1 und f2
   @state() private fmin = '0';
   @state() private fmax = '20';

   static get styles() {
      return [global_css, css`
         details {
            margin: 0.4rem 0;
            padding: 0.3rem 0.5rem;
            border: 1px solid #999;
            border-radius: 4px;
         }

         summary {
            cursor: pointer;
         }

         input,
         button {
            font-size: 1rem;
         }

         input[type='text'] {
            width: 6.5rem;
         }

         input[type='checkbox'] {
            width: auto;
            margin: 0;
         }

         button {
            border: 1px solid #888;
            border-radius: 4px;
         }

         p {
            margin: 0.5rem 0;
         }

         @media (max-width: 600px) {
            input[type='text'] {
               width: 5rem;
            }
         }

         td {
            padding: 2px 4px;
         }

         .hinweis {
            font-size: 0.875rem;
         }

         .eigen td,
         .eigen th {
            padding: 1px 0.8rem 1px 0;
            text-align: right;
            font-weight: normal;
         }
      `];
   }

   /** Startwerte aus dem Dialog Zeitverlauf: bei α und β die Dämpfungsgrade, die daraus bei f1 und f2 folgen */
   starten(w: TRayleighWerte, aus_koeffizienten: boolean) {
      const eigen = this._eigenfrequenzen();
      let f1 = w.f[0];
      let f2 = w.f[1];
      let xi1 = w.xi[0];
      let xi2 = w.xi[1];
      const mit_beiwerten = aus_koeffizienten && (w.alpha > 0 || w.beta > 0);
      if (aus_koeffizienten) {
         if (eigen.length > 1 && eigen[eigen.length - 1] > eigen[0]) {
            f1 = eigen[0];
            f2 = eigen[eigen.length - 1];
         }
         if (mit_beiwerten) {
            xi1 = rayleigh_xi(w.alpha, w.beta, f1);
            xi2 = rayleigh_xi(w.alpha, w.beta, f2);
         }
      }
      this.f1 = this._text(f1);
      this.f2 = this._text(f2);
      this.xi1 = this._text(xi1);
      this.xi2 = this._text(xi2);
      this.gleich = this.xi1 === this.xi2;
      if (mit_beiwerten) {
         this.alpha = String(w.alpha);
         this.beta = String(w.beta);
      } else {
         this._beiwerte_neu();
      }
      this._bereich_anpassen();
      (this.shadowRoot?.querySelector('details') as HTMLDetailsElement).open = false;
   }

   private _text(x: number): string {
      if (!Number.isFinite(x)) return '';
      return String(Number(x.toPrecision(6)));
   }

   private _eigenfrequenzen(): number[] {
      const eigen: number[] = [];
      for (const w of dyn_omega) {
         if (Number.isFinite(w) && w > 0) eigen.push(w / (2.0 * Math.PI));
      }
      return eigen;
   }

   private _bereich_anpassen() {
      let groesste = zahl(this.f2);
      for (const f of this._eigenfrequenzen()) groesste = Math.max(groesste, f);
      this.fmin = '0';
      if (groesste > 0) this.fmax = this._text(Number((1.2 * groesste).toPrecision(2)));
   }

   private _erste_und_letzte() {
      const eigen = this._eigenfrequenzen();
      this.f1 = this._text(eigen[0]);
      this.f2 = this._text(eigen[eigen.length - 1]);
      this._beiwerte_neu();
      this._bereich_anpassen();
   }

   /** nach Änderung von f oder ξ: α und β neu bestimmen */
   private _beiwerte_neu() {
      if (this.gleich) this.xi2 = this.xi1;
      const r = rayleigh_aus_frequenzen(zahl(this.f1), zahl(this.f2), zahl(this.xi1), zahl(this.xi2));
      this.alpha = '';
      this.beta = '';
      if (Number.isFinite(r.alpha) && Number.isFinite(r.beta)) {
         this.alpha = String(Number(r.alpha.toPrecision(8)));
         this.beta = String(Number(r.beta.toPrecision(8)));
      }
   }

   /** nach Änderung von α oder β: Dämpfungsgrade, die daraus bei f1 und f2 folgen */
   private _daempfungsgrade_neu() {
      const alpha = zahl(this.alpha);
      const beta = zahl(this.beta);
      this.xi1 = this._text(rayleigh_xi(alpha, beta, zahl(this.f1)));
      this.xi2 = this._text(rayleigh_xi(alpha, beta, zahl(this.f2)));
      this.gleich = this.xi1 === this.xi2;
   }

   private _werte(): TRayleighWerte {
      return { alpha: zahl(this.alpha), beta: zahl(this.beta), f: [zahl(this.f1), zahl(this.f2)], xi: [zahl(this.xi1), zahl(this.xi2)] };
   }

   private _fehler(w: TRayleighWerte): string {
      if (!(w.f[0] > 0 && w.f[1] > w.f[0])) return msg('Bitte zwei Frequenzen größer als null eingeben, f₂ größer als f₁.');
      for (const xi of w.xi) {
         if (!(xi >= 0 && xi < 100)) return msg('ξ muss zwischen 0 und 100 % liegen.');
      }
      if (!(w.alpha >= 0 && w.beta >= 0)) return msg('Aus diesen Dämpfungsgraden folgt ein negatives α oder β. Bitte die Werte ξ₁ und ξ₂ näher zusammen wählen.');
      return '';
   }

   private _uebernehmen() {
      const w = this._werte();
      if (this._fehler(w) !== '') return;
      this.dispatchEvent(new CustomEvent<TRayleighWerte>('rayleigh_uebernehmen', { detail: w }));
      // zuklappen, damit die geänderten Felder α und β darüber zu sehen sind
      (this.shadowRoot?.querySelector('details') as HTMLDetailsElement).open = false;
      this.scrollIntoView({ block: 'center' });
   }

   private _eingabe(id: string, wert: string, neu: (text: string) => void) {
      return html`<input type="text" id=${id} .value=${wert} @input=${(e: Event) => { neu((e.target as HTMLInputElement).value); }} />`;
   }

   render() {
      const w = this._werte();
      const fehler = this._fehler(w);
      const eigen = this._eigenfrequenzen();
      const fmin = zahl(this.fmin);
      const fmax = zahl(this.fmax);
      const bereich_ok = fmin >= 0 && fmax > fmin;

      let bild = '';
      if (fehler === '' && bereich_ok) {
         const breite = Math.max(280, Math.min(480, window.innerWidth - 70));
         bild = rayleigh_diagramm({ alpha: w.alpha, beta: w.beta, f1: w.f[0], f2: w.f[1], fmin: fmin, fmax: fmax, eigen: eigen }, breite, 280);
      }

      return html`
         <details>
            <summary>${msg('α und β aus dem Diagramm bestimmen')}</summary>
            <p><label><input type="checkbox" id="id_r_gleich" .checked=${this.gleich}
               @change=${(e: Event) => { this.gleich = (e.target as HTMLInputElement).checked; this._beiwerte_neu(); }} />
               ${msg('gleiche Dämpfung bei beiden Frequenzen')}</label></p>
            <table>
               <tr><td>f<sub>1</sub> [Hz]</td><td>${this._eingabe('id_r_f1', this.f1, (t) => { this.f1 = t; this._beiwerte_neu(); })}</td>
                  <td>${this.gleich ? html`ξ [%]` : html`ξ<sub>1</sub> [%]`}</td><td>${this._eingabe('id_r_xi1', this.xi1, (t) => { this.xi1 = t; this._beiwerte_neu(); })}</td></tr>
               <tr><td>f<sub>2</sub> [Hz]</td><td>${this._eingabe('id_r_f2', this.f2, (t) => { this.f2 = t; this._beiwerte_neu(); })}</td>
                  <td ?hidden=${this.gleich}>ξ<sub>2</sub> [%]</td><td ?hidden=${this.gleich}>${this._eingabe('id_r_xi2', this.xi2, (t) => { this.xi2 = t; this._beiwerte_neu(); })}</td></tr>
               <tr><td>α [1/s]</td><td>${this._eingabe('id_r_alpha', this.alpha, (t) => { this.alpha = t; this._daempfungsgrade_neu(); })}</td>
                  <td>β [s]</td><td>${this._eingabe('id_r_beta', this.beta, (t) => { this.beta = t; this._daempfungsgrade_neu(); })}</td></tr>
            </table>
            <p class="hinweis">${msg('Aus f und ξ folgen α und β. Du kannst auch α und β ändern, dann folgt ξ.')}</p>
            <p ?hidden=${eigen.length < 2}><button type="button" id="id_r_eigen" @click=${this._erste_und_letzte}>${msg('erste und letzte Eigenfrequenz einsetzen')}</button></p>
            <p class="hinweis" ?hidden=${eigen.length > 0}>${msg('Nach dem ersten Rechnen stehen hier auch die Eigenfrequenzen des Systems.')}</p>

            <p class="hinweis" id="id_r_fehler" ?hidden=${fehler === ''}><b>${fehler}</b></p>
            <div ?hidden=${fehler !== ''}>
               <div id="id_r_bild">${unsafeHTML(bild)}</div>
               <p>${msg('Diagramm von')} ${this._eingabe('id_r_fmin', this.fmin, (t) => { this.fmin = t; })} ${msg('bis')}
                  ${this._eingabe('id_r_fmax', this.fmax, (t) => { this.fmax = t; })} Hz</p>
               <table class="eigen" ?hidden=${eigen.length === 0}>
                  <tr><th>${msg('Eigenform')}</th><th>f [Hz]</th><th>ξ [%]</th></tr>
                  ${eigen.slice(0, MAX_EIGEN).map((f, i) => html`<tr><td>${i + 1}</td><td>${myFormat(f, 2, 3)}</td><td>${myFormat(rayleigh_xi(w.alpha, w.beta, f), 2, 2)}</td></tr>`)}
               </table>
               <p class="hinweis" ?hidden=${eigen.length === 0}>${msg('Rote Punkte: Eigenfrequenzen der letzten Rechnung. Rote Zahlen: Nummer der Eigenform. Quadrate: f₁ und f₂.')}</p>
               <p><button type="button" id="id_r_uebernehmen" @click=${this._uebernehmen}>${msg('α und β übernehmen')}</button></p>
            </div>
         </details>
      `;
   }
}
