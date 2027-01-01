// Künstliches Beben aus dem Antwortspektrum: Eingabe im Dialog Zeitverlauf (Anregung „künstliches Beben aus
// Antwortspektrum“). Norm und Standortwerte gelten gemeinsam mit dem Dialog Antwortspektrum, das Beben selbst landet
// im Akzelerogramm des Zeitverlaufs. Rechnung in pages/beben_spektrum.ts und pages/beben_generator.ts.

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { antwortspektrum, antwortspektrum_anzeige_aktualisieren, spektrum_gewaehlt } from '../pages/antwortspektrum';
import {
   beben_befund, beben_befund_text, beben_erzeugen, beben_fehler, beben_kennung, beben_spektren, beben_umgekehrt, werte_ohne_q,
   type TBebenBefund,
} from '../pages/beben_spektrum';
import { BEBEN_ANTEIL, BEBEN_DT, perioden_log, spektralwert } from '../pages/beben_generator';
import { dyn_omega } from '../pages/rechnen_ergebnisse';
import { norm_zu_id, werte_mit_klasse, type TEigeneNorm } from '../pages/spektren/eigene_normen';
import { spektrum_zu } from '../pages/spektren/liste';
import type { TKennwert, TWerte } from '../pages/spektren/spektrum';
import { alertdialog } from '../pages/confirm_dialog';
import { myFormat } from '../pages/utility';
import { TAkzelerogramm, TSpektrumBeben, zahl, type TZeitverlauf } from '../pages/zeitverlauf';
import { global_css } from '../styles/global-css';
import { haken_css } from '../styles/dialog-css';
import { mit_index, parameter_feld, zeilen_css } from './spektrum_eingabe';
import '@shoelace-style/shoelace/dist/components/button/button.js';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

interface TKurve {
   befund: TBebenBefund;
   T: number[];
   ziel: number[];                       // m/s²
   vorhanden: number[];
}

@localized()
@customElement('dr-spektrum-beben')
export class drSpektrumBeben extends LitElement {
   @state() private id_norm = '';
   @state() private norm: TEigeneNorm | null = null;           // Werte, wenn id_norm eine eigene Norm ist
   private norm_projekt: TEigeneNorm | null = null;            // eigene Norm des Projekts beim Öffnen
   @state() private werte: Record<string, TWerte> = {};       // Parameter je Spektrum
   @state() private beben = new TSpektrumBeben();              // Eingaben, erst mit ok im Dialog Zeitverlauf übernommen
   @state() private akz: TAkzelerogramm | null = null;         // erzeugtes Beben ...
   @state() private kennung = '';                              // ... und die Eingaben, zu denen es gehört
   @state() private gemeinsam = true;                          // Standortwerte gemeinsam mit dem Dialog Antwortspektrum
   private kurven: TKurve[] = [];

   static get styles() {
      return [global_css, haken_css, zeilen_css, css`
         input, select { font-size: 1rem; }
         input { padding: 0.35rem; }
         select { border-radius: 4px; border-width: 1px; padding: 0.3rem; }
         .zeile { grid-template-columns: 16rem minmax(0, 1fr); gap: 0.2rem 0.5rem; }
         .zeile > label { padding-left: 0.5rem; }
         .feld { grid-template-columns: minmax(0, 14rem) 2.5rem; }
         .hinweis, .grau { font-size: 0.875rem; }
         .grau { color: #777; }
         .fehler { color: #b00; font-size: 0.875rem; }
         .haken { margin: 0.5rem 0 0.5rem 0.5rem; }
         summary { cursor: pointer; padding-left: 0.5rem; }
         svg { width: 100%; height: auto; display: block; }
         h4 { margin: 0.8rem 0 0.2rem 0; font-size: 1rem; }
         @media (max-width: 600px) {
            .zeile { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
            .zeile > label { padding-left: 0; }
            .feld { grid-template-columns: minmax(0, 1fr) 2.5rem; }
            .feld > select { grid-column: 1 / -1; }
            .feld > select + span { display: none; }
            .haken { margin-left: 0; }
         }
      `];
   }

   //---------------------------------------------------------------------------------------------
   /** beim Öffnen des Dialogs Zeitverlauf */
   starten(z: TZeitverlauf) {
      const beben: TSpektrumBeben = Object.assign(new TSpektrumBeben(), JSON.parse(JSON.stringify(z.beben)));
      this.werte = JSON.parse(JSON.stringify(antwortspektrum.werte));
      const gewaehlt = spektrum_gewaehlt();
      this.gemeinsam = gewaehlt !== undefined && gewaehlt.se !== undefined;
      if (this.gemeinsam) {
         this.id_norm = gewaehlt!.id;
         this.norm_projekt = antwortspektrum.norm;
      } else {
         // Tabelle im Dialog Antwortspektrum: das Beben hat eigene Werte
         this.norm_projekt = beben.norm ?? null;
         this.id_norm = beben_spektren(null)[0].id;
         if (spektrum_zu(beben.spektrum, beben.norm)) {
            this.id_norm = beben.spektrum;
            this.werte[beben.spektrum] = { ...beben.werte };
         }
      }
      this.norm = norm_zu_id(this.id_norm, this.norm_projekt);
      this.akz = null;
      this.kennung = '';
      this.kurven = [];
      if (beben.erzeugt && z.akzelerogramm.t.length > 0) {
         this.akz = z.akzelerogramm;
         this.kennung = beben_kennung(beben);
         if (z.boden === 'spektrum') this._kurven_rechnen(beben);
      }
      if (!beben.erzeugt && beben.T1 === 0.0 && this._T1_rechnung() > 0.0) beben.T1 = this._T1_rechnung();
      this.beben = beben;
   }

   /** Fehlertext vor dem ok, '' = Beben passt zu den Eingaben */
   fehler(): string {
      const text = beben_fehler(this._eingaben());
      if (text !== '') return text;
      if (!this.akz) return msg('Bitte das künstliche Beben erst erzeugen.');
      if (!this._aktuell()) return msg('Die Eingaben zum künstlichen Beben wurden geändert. Bitte das Beben neu erzeugen.');
      return '';
   }

   /** mit ok: Beben in den Zeitverlauf z, Standortwerte in das Antwortspektrum */
   uebernehmen(z: TZeitverlauf) {
      const b = this._eingaben();
      b.erzeugt = true;
      z.beben = b;
      z.akzelerogramm = this.akz!;
      if (this.gemeinsam) {
         const s = spektrum_zu(b.spektrum, b.norm)!;
         let q = '1.0';
         const bisher = antwortspektrum.werte[s.id];
         if (bisher && bisher.q !== undefined) q = bisher.q;       // q gehört nicht zum Beben, unverändert lassen
         antwortspektrum.id = s.id;
         antwortspektrum.norm = b.norm ?? null;
         antwortspektrum.werte = { ...antwortspektrum.werte, [s.id]: { ...b.werte, q: q } };
         antwortspektrum_anzeige_aktualisieren();
      }
   }

   //---------------------------------------------------------------------------------------------
   private _T1_rechnung(): number {
      // größte Periode der letzten Rechnung in s, 0 = keine
      let T1 = 0.0;
      for (const omega of dyn_omega ?? []) {
         if (omega > 0.0 && Number.isFinite(omega)) T1 = Math.max(T1, 2.0 * Math.PI / omega);
      }
      return Number(T1.toPrecision(4));
   }

   private _eingaben(): TSpektrumBeben {
      const s = spektrum_zu(this.id_norm, this.norm)!;
      return Object.assign(new TSpektrumBeben(), this.beben, { spektrum: s.id, norm: this.norm ?? undefined, werte: werte_ohne_q(s, this.werte[s.id]) });
   }

   private _norm_geaendert(id: string) {
      this.id_norm = id;
      this.norm = norm_zu_id(id, this.norm_projekt);
      if (this.norm) {
         const angepasst = werte_mit_klasse(this.norm, this.werte[id]);
         if (angepasst) this.werte = { ...this.werte, [id]: angepasst };
      }
   }

   private _aktuell(): boolean {
      return this.akz !== null && this.kennung === beben_kennung(this._eingaben());
   }

   private _setze(w: Partial<TSpektrumBeben>) {
      this.beben = Object.assign(new TSpektrumBeben(), this.beben, w);
   }

   private _kurven_rechnen(b: TSpektrumBeben) {
      this.kurven = [];
      const T = perioden_log(Math.max(0.03, b.T_min), b.T_max, 150);
      for (const befund of beben_befund(b, this.akz!)) {
         const ziel = T.map((t) => befund.ziel(t));
         const vorhanden = T.map((t) => spektralwert(befund.a, BEBEN_DT, t));
         this.kurven.push({ befund: befund, T: T, ziel: ziel, vorhanden: vorhanden });
      }
   }

   private _erzeugen() {
      const b = this._eingaben();
      const text = beben_fehler(b);
      if (text !== '') {
         alertdialog('ok', text);
         return;
      }
      this.akz = beben_erzeugen(b);
      this.beben = b;
      this.kennung = beben_kennung(b);
      this._kurven_rechnen(b);
      this.dispatchEvent(new CustomEvent('beben_erzeugt', { detail: { dauer: b.dauer, dt: BEBEN_DT } }));
   }

   private _umkehren(umkehren: boolean) {
      // ein passendes Beben gleich umdrehen, ohne es neu zu erzeugen (Dauer und Δt der Rechnung bleiben so unverändert)
      const war_aktuell = this._aktuell();
      const wechsel = umkehren !== this.beben.umkehren;
      this._setze({ umkehren: umkehren });
      if (war_aktuell && wechsel) {
         const b = this._eingaben();
         this.akz = beben_umgekehrt(this.akz!);
         this.kennung = beben_kennung(b);
         this._kurven_rechnen(b);
      }
   }

   private _andere_startzahl() {
      let startzahl = this.beben.startzahl + 1;
      if (!(startzahl <= 999999)) startzahl = 1;
      this._setze({ startzahl: startzahl });
      this._erzeugen();
   }

   //---------------------------------------------------------------------------------------------
   render() {
      if (this.id_norm === '') return html``;
      const s = spektrum_zu(this.id_norm, this.norm)!;
      const p = werte_ohne_q(s, this.werte[s.id]);
      const b = this.beben;
      const setzen = (id: string, wert: string) => { this.werte = { ...this.werte, [s.id]: { ...p, ...this.werte[s.id], [id]: wert } }; };
      let kennwerte: TKennwert[] = [];
      let fehler = '';
      if (s.pruefen(p).length > 0) fehler = s.pruefen(p)[0];
      else kennwerte = s.kennwerte(p, 'h').filter((k) => !k.name.includes('q'));
      const T1 = this._T1_rechnung();
      return html`
         <p class="hinweis">${msg('d2beam überlagert Sinusschwingungen mit zufälligen Phasen und passt ihre Amplituden an das elastische Antwortspektrum der Norm mit 5 % Dämpfung an. Der Verhaltensbeiwert q geht nicht ein: Bei einer linearen Rechnung sind die Schnittgrößen elastisch (q = 1), bei einer nichtlinearen verzehren die Federn die Energie selbst.')}</p>
         <div class="zeile">
            <label for="id_b_norm">${msg('Norm')}</label>
            <div class="feld"><select id="id_b_norm" @change=${(ev: Event) => this._norm_geaendert((ev.target as HTMLSelectElement).value)}>
               ${beben_spektren(this.norm_projekt).map((x) => html`<option value=${x.id} .selected=${x.id === s.id}>${x.name()}</option>`)}
            </select><span></span></div>
         </div>
         ${s.parameter.filter((par) => par.id !== 'q').map((par) => parameter_feld(par, p[par.id], (wert) => setzen(par.id, wert)))}
         ${kennwerte.length > 0 ? html`<p class="grau">${kennwerte.map((k, i) => html`${i > 0 ? ', ' : ''}${mit_index(k.name)} = ${myFormat(k.wert, 0, 3)}${k.einheit ? ' ' + k.einheit : ''}`)}</p>` : ''}
         ${fehler !== '' ? html`<p class="fehler">${mit_index(fehler)}</p>` : ''}
         <p class="hinweis">${this.gemeinsam ? msg('Diese Werte gelten gemeinsam mit dem Dialog Antwortspektrum.')
            : msg('Im Dialog Antwortspektrum ist eine Tabelle gewählt. Sie bleibt dort unverändert, die Werte hier gelten nur für das Beben.')}</p>

         ${this._zahlenfeld('id_b_startzahl', msg('Startzahl'), '', b.startzahl, '1', (x) => this._setze({ startzahl: x }))}
         ${this._zahlenfeld('id_b_t_stark', msg('Starkbebenphase'), 's', b.t_stark, 'any', (x) => this._setze({ t_stark: x }))}
         ${this._zahlenfeld('id_b_dauer', msg('Dauer des Bebens'), 's', b.dauer, 'any', (x) => this._setze({ dauer: x }))}
         <div class="zeile">
            <label for="id_b_richtung">${msg('Richtung')}</label>
            <div class="feld"><select id="id_b_richtung" @change=${(ev: Event) => this._setze({ richtung: (ev.target as HTMLSelectElement).value as 'x' | 'xz' })}>
               <option value="x" ?selected=${b.richtung === 'x'}>x</option>
               <option value="xz" ?selected=${b.richtung === 'xz'}>${msg('x und z')}</option>
            </select><span></span></div>
         </div>
         ${this._zahlenfeld('id_b_T1', html`T<sub>1</sub> (${msg('leer = unbekannt')})`, 's', b.T1 > 0.0 ? b.T1 : NaN, 'any', (x) => this._setze({ T1: Number.isNaN(x) ? 0.0 : x }))}
         ${T1 > 0.0 && T1 !== b.T1 ? html`<div class="zeile"><sl-button size="small" id="id_b_T1_rechnung" style="justify-self: start"
            @click=${() => this._setze({ T1: T1 })}>${msg(str`T₁ = ${myFormat(T1, 0, 4)} s aus der letzten Rechnung`)}</sl-button></div>` : ''}
         <div class="haken">
            <sl-checkbox id="id_b_anheben" .checked=${b.anheben} @sl-change=${(ev: Event) => this._setze({ anheben: (ev.target as HTMLInputElement).checked })}>
               ${msg('auf die Regeln der Norm anheben')}</sl-checkbox>
         </div>
         <div class="haken">
            <sl-checkbox id="id_b_umkehren" .checked=${b.umkehren} @sl-change=${(ev: Event) => this._umkehren((ev.target as HTMLInputElement).checked)}>
               ${msg('Richtung umkehren')}</sl-checkbox>
         </div>
         <p class="hinweis">${msg('Richtung umkehren wechselt das Vorzeichen des ganzen Bebens, bei x und z in beiden Richtungen. Das Antwortspektrum bleibt gleich. Ist dein Tragwerk unsymmetrisch oder einseitig belastet, rechne mit und ohne Häkchen und nimm das ungünstigere Ergebnis.')}</p>
         <details>
            <summary>${msg('weitere Einstellungen')}</summary>
            ${this._zahlenfeld('id_b_t_anstieg', msg('Anstieg bis zur Starkbebenphase'), 's', b.t_anstieg, 'any', (x) => this._setze({ t_anstieg: x }))}
            ${this._zahlenfeld('id_b_T_min', msg('kleinste Periode'), 's', b.T_min, 'any', (x) => this._setze({ T_min: x }))}
            ${this._zahlenfeld('id_b_T_max', msg('größte Periode'), 's', b.T_max, 'any', (x) => this._setze({ T_max: x }))}
         </details>
         <p class="hinweis">${mit_index(msg('Gleiche Startzahl ergibt das gleiche Beben. EN 1998-1, 3.2.3.1.2 verlangt eine Starkbebenphase von mindestens 10 s, wenn keine genaueren Angaben vorliegen, eine größte Beschleunigung von mindestens a_g·S und zwischen 0,2 T₁ und 2 T₁ mindestens 90 % des Zielspektrums. Ohne T₁ prüft d2beam den ganzen Periodenbereich, in z immer.'))}</p>
         <p>
            <sl-button id="id_b_erzeugen" @click=${this._erzeugen}>${msg('Beben erzeugen')}</sl-button>
            <sl-button id="id_b_andere" @click=${this._andere_startzahl}>${msg('nächste Startzahl')}</sl-button>
         </p>
         ${this._ergebnis()}
         <p class="hinweis">${msg('Für einen Nachweis brauchst du mindestens 3 Beben mit verschiedenen Startzahlen; maßgebend ist dann das ungünstigste Ergebnis, ab 7 nichtlinearen Berechnungen der Mittelwert (EN 1998-1, 4.3.3.4.3(3)). Künstliche Beben enthalten mehr starke Schwingungen als echte, bei nichtlinearen Federn kann das Ergebnis deshalb zu ungünstig sein.')}</p>
      `;
   }

   private _zahlenfeld(id: string, text: unknown, einheit: string, wert: number, step: string, setzen: (x: number) => void) {
      let anzeige = '';
      if (Number.isFinite(wert)) anzeige = String(wert);
      return html`<div class="zeile">
         <label for=${id}>${text}</label>
         <div class="feld"><input type="number" step=${step} min="0" id=${id} .value=${anzeige}
            @change=${(ev: Event) => setzen(zahl((ev.target as HTMLInputElement).value))} /><span>${einheit}</span></div>
      </div>`;
   }

   private _ergebnis() {
      if (!this.akz) return html`<p class="hinweis" id="id_b_stand">${msg('Es ist noch kein Beben erzeugt.')}</p>`;
      if (!this._aktuell()) return html`<p class="fehler" id="id_b_stand">${msg('Die Eingaben zum künstlichen Beben wurden geändert. Bitte das Beben neu erzeugen.')}</p>`;
      if (this.kurven.length === 0) this._kurven_rechnen(this._eingaben());
      return html`${this.kurven.map((k) => html`
         <h4>${msg('Bodenbeschleunigung')} ${mit_index('a_g' + k.befund.richtung)}</h4>
         ${this._bild_verlauf(k)}
         <h4>${msg('elastisches Antwortspektrum')} ${k.befund.richtung}</h4>
         ${this._bild_spektrum(k)}
         <p class="hinweis" id=${'id_b_befund_' + k.befund.richtung}>${mit_index(beben_befund_text(k.befund))}</p>`)}`;
   }

   //---------------------------------------------------------------------------------------------
   private _achse(max: number): { max: number, schritt: number } {
      const schritt = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((d) => max / d <= 5) ?? 100;
      return { max: Math.ceil(max / schritt - 1e-9) * schritt, schritt: schritt };
   }

   private _bild_verlauf(k: TKurve) {
      const B = 560, H = 180, l = 46, r = 10, o = 18, u = 36;
      const t = this.akz!.t;
      const t_ende = t[t.length - 1];
      const y = this._achse(k.befund.a_max);
      const x = this._achse(t_ende);
      const X = (v: number) => l + (B - l - r) * v / t_ende;
      const Y = (v: number) => o + (H - o - u) * (0.5 - 0.5 * v / y.max);
      const punkte: string[] = [];
      for (let i = 0; i < t.length; i++) punkte.push(X(t[i]).toFixed(1) + ',' + Y(k.befund.a[i]).toFixed(1));
      const t_marken: number[] = [];
      for (let v = 0; v <= t_ende + 1e-9; v += x.schritt) t_marken.push(v);
      return html`<svg class="verlauf" viewBox="0 0 ${B} ${H}" role="img" aria-label=${msg('Bodenbeschleunigung')}>
         ${[-y.max, 0, y.max].map((v) => svg`<line x1=${l} x2=${B - r} y1=${Y(v)} y2=${Y(v)} stroke="#999" stroke-width="0.6" />
            <text x=${l - 4} y=${Y(v) + 4} font-size="12" text-anchor="end" fill="currentColor">${myFormat(v, 0, 2)}</text>`)}
         ${t_marken.map((v) => svg`<text x=${X(v)} y=${H - 20} font-size="12" text-anchor="middle" fill="currentColor">${myFormat(v, 0, 1)}</text>`)}
         ${svg`<text x=${B - r} y=${H - 3} font-size="12" text-anchor="end" fill="currentColor">t [s]</text>
            <text x="2" y="11" font-size="12" fill="currentColor">a [m/s²]</text>
            <polyline fill="none" stroke="#06c" stroke-width="0.9" points=${punkte.join(' ')} />`}
      </svg>`;
   }

   private _bild_spektrum(k: TKurve) {
      const B = 560, H = 270, l = 46, r = 10, o = 18, u = 38;
      const T_ende = k.T[k.T.length - 1];
      const y = this._achse(Math.max(...k.ziel, ...k.vorhanden));
      const x = this._achse(T_ende);
      const X = (v: number) => l + (B - l - r) * v / T_ende;
      const Y = (v: number) => o + (H - o - u) * (1 - v / y.max);
      const linie = (werte: number[], faktor: number) => k.T.map((T, i) => X(T).toFixed(1) + ',' + Y(faktor * werte[i]).toFixed(1)).join(' ');
      const y_marken: number[] = [], T_marken: number[] = [];
      for (let v = 0; v <= y.max + 1e-9; v += y.schritt) y_marken.push(v);
      for (let v = 0; v <= T_ende + 1e-9; v += x.schritt) T_marken.push(v);
      return html`<svg class="spektrum" viewBox="0 0 ${B} ${H}" role="img" aria-label=${msg('elastisches Antwortspektrum')}>
         ${svg`<rect x=${X(k.befund.T_von)} y=${o} width=${X(k.befund.T_bis) - X(k.befund.T_von)} height=${H - o - u} fill="#888" opacity="0.12" />`}
         ${y_marken.map((v) => svg`<line x1=${l} x2=${B - r} y1=${Y(v)} y2=${Y(v)} stroke="#999" stroke-width="0.4" />
            <text x=${l - 4} y=${Y(v) + 4} font-size="12" text-anchor="end" fill="currentColor">${myFormat(v, 0, 2)}</text>`)}
         ${T_marken.map((v) => svg`<text x=${X(v)} y=${H - 22} font-size="12" text-anchor="middle" fill="currentColor">${myFormat(v, 0, 1)}</text>`)}
         ${svg`<text x=${B - r} y=${H - 3} font-size="12" text-anchor="end" fill="currentColor">T [s]</text>
            <text x="2" y="11" font-size="12" fill="currentColor">S<tspan font-size="9" dy="2">e</tspan><tspan dy="-2"> [m/s²]</tspan></text>
            <polyline fill="none" stroke="#c60" stroke-width="1.4" points=${linie(k.vorhanden, 1.0)} />
            <polyline fill="none" stroke="#06c" stroke-width="1.8" points=${linie(k.ziel, 1.0)} />
            <polyline fill="none" stroke="#06c" stroke-width="1.2" stroke-dasharray="5 4" points=${linie(k.ziel, BEBEN_ANTEIL)} />`}
      </svg>
      <div class="grau"><span style="color:#06c">━ ${msg('Zielspektrum')}</span> <span style="color:#06c">╍ 90 %</span>
         <span style="color:#c60">━ ${msg('Spektrum des Bebens')}</span>, ${msg('grau: geprüfter Bereich')}</div>`;
   }
}
