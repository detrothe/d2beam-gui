// Antwortspektrum (Entwurf doku/entwurf/antwortspektrum_entwurf.md), Schritt 1: Auswahl des Spektrums (Norm),
// Parameter, Kennwerte, Grafik S_d(T) mit den Eigenperioden und Knopf zur Standortabfrage beim GFZ (eigenes Fenster).
// Steht im Tab Dynamik unter dem Zeitverlauf (Daten in pages/antwortspektrum.ts, Spektren in pages/spektren/).

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import { antwortspektrum, spektrum_gewaehlt, spektrum_werte, TAntwortspektrum } from '../pages/antwortspektrum';
import {
   gespeicherte_norm, gespeicherte_normen, gleiche_werte, norm_fuer_projekt, norm_id, norm_zu_id, normen_auswahl, normen_speichern, werte_mit_klasse,
   type TEigeneNorm,
} from '../pages/spektren/eigene_normen';
import { SPEKTREN, spektrum_zu } from '../pages/spektren/liste';
import { gfz_lesen, gfz_quelle } from '../pages/spektren/gfz';
import { mit_vorgaben, type TKennwert, type TRichtung, type TSpektrum, type TWerte } from '../pages/spektren/spektrum';
import { dyn_omega, ersatz_erg, mm_erg } from '../pages/rechnen_ergebnisse';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { lastfall_E_zeile } from '../pages/ersatzkraft_lastfall';
import { myFormat } from '../pages/utility';
import { nu_norm } from '../pages/stockwerk';
import { global_css } from '../styles/global-css';
import { filter_datum, filter_zahlenliste } from './eingabe_filter';
import { haken_css } from '../styles/dialog-css';
import { mit_index, ohne_index, parameter_feld, zeilen_css } from './spektrum_eingabe';
import './dr-eigene-normen';
import type { drEigeneNormen } from './dr-eigene-normen';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

/** ν nach Norm für den Entwurf im Dialog (nu_norm liest das gespeicherte Antwortspektrum) */
function nu_norm_fuer(e: TAntwortspektrum) {
   const alt = { id: antwortspektrum.id, norm: antwortspektrum.norm, werte: antwortspektrum.werte };
   Object.assign(antwortspektrum, { id: e.id, norm: e.norm, werte: e.werte });
   try { return nu_norm(); } finally { Object.assign(antwortspektrum, alt); }
}

@localized()
@customElement('dr-antwortspektrum')
export class drAntwortspektrum extends LitElement {
   @state() private version = 0;
   @state() private entwurf: TAntwortspektrum = new TAntwortspektrum();   // Kopie, erst mit ok übernommen
   private norm_projekt: TEigeneNorm | null = null;                        // eigene Norm des Projekts beim Öffnen
   @state() private grafik_offen = true;

   static get styles() {
      return [global_css, haken_css, zeilen_css, css`
         input, select, textarea { font-size: 1rem; }
         input { padding: 0.35rem; }
         select { border-radius: 4px; border-width: 1px; padding: 0.3rem; max-width: 100%; }
         textarea { width: 100%; box-sizing: border-box; font-family: monospace; }
         .info, .hinweis { font-size: 0.875rem; }
         .grau { color: #777; font-size: 0.875rem; }
         .fehler { color: #b00; font-size: 0.875rem; }
         h3 { margin: 1.2rem 0 0.4rem 0; padding: 0.3rem 0.5rem; font-size: 1rem; border-radius: 4px;
              background: light-dark(rgb(0 0 0 / 0.07), rgb(255 255 255 / 0.1)); }
         h3 .grau { font-weight: normal; }
         .haken { margin: 0.5rem 0; }
         .haken > .grau { display: block; margin-left: 1.7rem; }
         .inhalt { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 0.5rem 1.5rem; }
         a.gfz { display: inline-block; padding: 0.25rem 0.6rem; border: 1px solid #888; border-radius: 4px;
                 text-decoration: none; font-size: 0.875rem; margin: 0.2rem 0; }
         svg { width: 100%; height: auto; display: block; }
         dialog:not([open]) { display: none; }
         dialog[open] {
            width: min(60rem, 95vw);
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }
         @media (max-width: 52rem) {
            .inhalt { grid-template-columns: minmax(0, 1fr); }
         }
         @media (max-width: 40rem) {
            dialog[open] { width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; margin: 0; border-radius: 0; box-sizing: border-box; }
            .zeile { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); }
         }
         dialog::backdrop { background: hsl(201 50% 40% /0.5); }
      `];
   }

   /** nach Einlesen einer Datei oder neuer Rechnung (Eigenperioden) */
   aktualisieren() {
      this.version++;
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   private kurztext(): string {
      const s = spektrum_gewaehlt();
      if (!s) return msg('Spektrum dieser Norm gibt es in dieser Version nicht:') + ' ' + antwortspektrum.id;
      const p = spektrum_werte(s);
      const f = s.pruefen(p);
      let t = s.name();
      if (f.length > 0) return t + ' – ' + f[0];
      const plateau = Math.max(...Array.from({ length: 41 }, (_, i) => s.sd(i * 0.05, p, 'h')));
      t += ', max S_d = ' + myFormat(plateau, 2, 3) + ' m/s²';
      if (antwortspektrum.quelle_text) t += ' (' + antwortspektrum.quelle_text + (antwortspektrum.quelle_datum ? ', ' + antwortspektrum.quelle_datum : '') + ')';
      return t;
   }

   render() {
      void this.version;
      return html`
         <p><b>${msg('Antwortspektrum')}</b></p>
         <p>
            <sl-button @click=${this._oeffnen}>${msg('Antwortspektrum bearbeiten')}</sl-button>
         </p>
         <p class="info">${mit_index(this.kurztext())}</p>
         ${this.ersatz_kurztext()}
         ${this.modal_kurztext()}
         ${this.dialog()}
      `;
   }

   private dialog() {
      const e = this.entwurf;
      const s = spektrum_zu(e.id, e.norm) ?? SPEKTREN[0];
      const p = mit_vorgaben(s, e.werte[s.id]);
      const fehler = s.pruefen(p);
      return html`
         <dialog id="dialog_as">
            <h2>${msg('Antwortspektrum')}</h2>
            <div class="inhalt">
               <div>
                  <div class="zeile">
                     <label for="id_norm">${msg('Norm')}</label>
                     <select id="id_norm" @change=${this._norm_geaendert}>
                        ${SPEKTREN.map((x) => html`<option value=${x.id} .selected=${x.id === s.id}>${x.name()}</option>`)}
                        ${this.eigene_normen().map((n) => html`<option value=${norm_id(n)} .selected=${norm_id(n) === s.id}>${this.norm_text(n)}</option>`)}
                     </select>
                     <div><sl-button size="small" id="id_eigene_normen" @click=${() => this._el<drEigeneNormen>('id_dialog_eigene_normen').oeffnen(e.norm?.name ?? '')}>${msg('Eigene Normen')}</sl-button></div>
                  </div>
                  ${this.norm_abgleich()}
                  ${s.quelle ? html`<div>
                     <a class="gfz" href=${s.quelle.url} target="_blank" rel="noopener">${s.quelle.text()} ↗</a>
                     <span class="grau">${msg('öffnet ein eigenes Fenster; Werte dann hier eintragen')}</span>
                     ${s.quelle.hinweis ? html`<div class="hinweis">${mit_index(s.quelle.hinweis())}</div>` : ''}</div>` : ''}
                  ${s.parameter.map((par) => this.parameter_zeile(s, par.id, p))}
                  ${this.kennwerte_zeile(s, p, 'h')}
                  ${s.richtungen.includes('v') ? this.kennwerte_zeile(s, { ...p, q: e.modal_qv }, 'v') : ''}
                  <div class="zeile">
                     <label for="id_quelle">${msg('Quelle der Standortwerte')}</label>
                     <input type="text" id="id_quelle" maxlength="100" .value=${e.quelle_text}
                        placeholder=${msg('z. B. GFZ-Abfrage, Ort')}
                        @change=${(ev: Event) => { this.entwurf = Object.assign(new TAntwortspektrum(), e, { quelle_text: (ev.target as HTMLInputElement).value.trim() }); }} />
                     <input type="text" id="id_datum" maxlength="10" autocomplete="off" @input=${filter_datum} .value=${e.quelle_datum} placeholder=${msg('Datum')}
                        @change=${(ev: Event) => { this.entwurf = Object.assign(new TAntwortspektrum(), e, { quelle_datum: (ev.target as HTMLInputElement).value.trim() }); }} />
                  </div>
                  ${fehler.map((f) => html`<div class="fehler">${mit_index(f)}</div>`)}
                  ${fehler.length === 0 && s.hinweise ? s.hinweise(p).map((h) => html`<div class="hinweis">${mit_index(h)}</div>`) : ''}
                  ${this.ersatz_eingabe()}
                  ${this.modal_eingabe()}
                  ${this.verschiebung_eingabe()}
               </div>
               <div>
                  <details ?open=${this.grafik_offen} @toggle=${(ev: Event) => { this.grafik_offen = (ev.target as HTMLDetailsElement).open; }}>
                     <summary>${msg('Spektrum zeigen')}</summary>
                     ${fehler.length === 0 ? this.grafik(s, p) : html`<p class="grau">${msg('Keine Grafik, solange Eingaben fehlen.')}</p>`}
                  </details>
               </div>
            </div>
            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${() => this._el<HTMLDialogElement>('dialog_as').close()}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
         <dr-eigene-normen id="id_dialog_eigene_normen" @normen_geaendert=${() => { this.version++; }}></dr-eigene-normen>
      `;
   }

   private parameter_zeile(s: TSpektrum, id: string, p: TWerte) {
      const par = s.parameter.find((x) => x.id === id)!;
      const setzen = (wert: string) => {
         const e = this.entwurf;
         const werte = { ...e.werte, [s.id]: { ...p, [id]: wert } };
         this.entwurf = Object.assign(new TAntwortspektrum(), e, { werte });
      };
      if (par.art === 'tabelle') {
         return html`<div class="zeile" style="display:block">
            <label for=${'id_p_' + id}>${par.text()}</label>
            <textarea id=${'id_p_' + id} rows="5" .value=${p[id]} placeholder="0.0  1.2&#10;0.1  2.5&#10;…"
               @change=${(ev: Event) => this._tabelle_geaendert(s, id, p, (ev.target as HTMLTextAreaElement).value)}></textarea>
            ${this.gfz_zeile(p[id])}
            ${par.hilfe ? html`<div class="grau">${par.hilfe()}</div>` : ''}
         </div>`;
      }
      return parameter_feld(par, p[id], setzen);
   }

   /** eingefügte Tabelle; Daten der GFZ-Seite: Einheit m/s², Quelle und Datum eintragen (Quelle nur, wenn leer oder schon GFZ) */
   private _tabelle_geaendert(s: TSpektrum, id: string, p: TWerte, wert: string) {
      const e = this.entwurf;
      const neu: TWerte = { ...p, [id]: wert };
      const g = gfz_lesen(wert);
      const w: Partial<TAntwortspektrum> = {};
      if (g) {
         if ('einheit' in neu) neu.einheit = 'ms2';
         if (e.quelle_text === '' || e.quelle_text.startsWith('GFZ D-EQHAZ16')) {
            w.quelle_text = gfz_quelle(g);
            const d = new Date();
            w.quelle_datum = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
         }
      }
      this._setze({ ...w, werte: { ...e.werte, [s.id]: neu } });
   }

   private gfz_zeile(text: string) {
      const g = gfz_lesen(text);
      if (!g) return '';
      const fr = Object.keys(g.werte).map((k) => k === 'fractile84' ? '84 %' : k).join(', ');
      return html`<div class="info">${msg('GFZ-Daten erkannt')}: ${g.ort}${g.wiederkehr ? ', ' + g.wiederkehr : ''};
         ${g.T.length} ${msg('Perioden')} ${myFormat(g.T[0], 2, 3)}–${myFormat(g.T[g.T.length - 1], 2, 3)} s (${fr}).
         <span class="grau">${msg('Elastische Spektralwerte für den Referenzuntergrund, kein Bemessungsspektrum: Faktor nach NA (z. B. Baugrund, γ_I/q) setzen.').replace('γ_I', 'γI')}</span></div>`;
   }

   private kennwerte_zeile(s: TSpektrum, p: TWerte, r: TRichtung) {
      if (s.pruefen(p).length > 0) return '';
      const k: TKennwert[] = s.kennwerte(p, r);
      if (k.length === 0) return '';
      return html`<div class="grau">${r === 'v' ? msg('vertikal (Bemessung mit q_v)').replace('q_v', 'qv') : msg('horizontal')}:
         ${k.map((x, i) => html`${i > 0 ? ', ' : ''}${mit_index(x.name)} = ${myFormat(x.wert, 0, 3)}${x.einheit ? ' ' + x.einheit : ''}`)}</div>`;
   }

   /** Grafik S_d(T) horizontal (durchgezogen) und vertikal (gestrichelt), Eigenperioden als senkrechte Striche */
   private grafik(s: TSpektrum, p: TWerte) {
      const B = 400, H = 244, l = 42, r = 10, o = 24, u = 30;
      const perioden = (dyn_omega ?? []).filter((w) => w > 0).map((w) => 2 * Math.PI / w);
      let tmax = 4.0;
      if (s.parameter.some((x) => x.art === 'tabelle')) {
         const zeilen = String(p.tabelle ?? '').trim().split(/\r?\n/);
         const letzte = Number(String(zeilen[zeilen.length - 1] ?? '').trim().split(/[\t; ]+/)[0]?.replace(',', '.'));
         if (letzte > 0) tmax = Math.min(10, Math.max(1, letzte));
      }
      const n = 200;
      // vertikal mit q_v (EN 3.2.2.5(5), (6))
      const pv = { ...p, q: this.entwurf.modal_qv };
      const kurven = s.richtungen.map((rr) => ({ rr, pkt: Array.from({ length: n + 1 }, (_, i) => [i * tmax / n, s.sd(i * tmax / n, rr === 'v' ? pv : p, rr)]) }));
      const ymax0 = Math.max(1e-6, ...kurven.flatMap((k) => k.pkt.map((q) => q[1])));
      const schritt = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20].find((d) => ymax0 / d <= 5) ?? 50;
      const ymax = Math.ceil(ymax0 / schritt) * schritt;
      const X = (t: number) => l + (B - l - r) * t / tmax;
      const Y = (v: number) => o + (H - o - u) * (1 - v / ymax);
      const tschritt = tmax <= 4 ? 0.5 : 1;
      return html`<svg viewBox="0 0 ${B} ${H}" role="img" aria-label=${msg('Bemessungsspektrum')}>
         ${svg`<rect x=${l} y=${o} width=${B - l - r} height=${H - o - u} fill="none" stroke="#999" stroke-width="0.8" />`}
         ${Array.from({ length: Math.round(ymax / schritt) + 1 }, (_, i) => i * schritt).map((v) => svg`
            <line x1=${l} x2=${B - r} y1=${Y(v)} y2=${Y(v)} stroke="#ddd" stroke-width="0.6" />
            <text x=${l - 4} y=${Y(v) + 4} font-size="11" text-anchor="end" fill="currentColor">${myFormat(v, 0, 2)}</text>`)}
         ${Array.from({ length: Math.round(tmax / tschritt) + 1 }, (_, i) => i * tschritt).map((t) => svg`
            <text x=${X(t)} y=${H - u + 14} font-size="11" text-anchor="middle" fill="currentColor">${myFormat(t, 0, 1)}</text>`)}
         ${svg`<text x=${B - r} y=${H - 3} font-size="11" text-anchor="end" fill="currentColor">T [s]</text>`}
         ${svg`<text x=${l - 30} y=${o - 10} font-size="11" fill="currentColor">S<tspan font-size="8" dy="2">d</tspan><tspan dy="-2"> [m/s²]</tspan></text>`}
         ${perioden.filter((t) => t <= tmax).map((t, i) => svg`
            <line x1=${X(t)} x2=${X(t)} y1=${o} y2=${H - u} stroke="#c60" stroke-width="1" />
            <text x=${X(t) + 2} y=${o + 12 + 11 * (i % 4)} font-size="10" fill="#c60">T${i + 1}</text>`)}
         ${kurven.map((k) => svg`<polyline fill="none" stroke=${k.rr === 'h' ? '#06c' : '#090'} stroke-width="1.6"
               stroke-dasharray=${k.rr === 'v' ? '5 3' : 'none'}
               points=${k.pkt.map((q) => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' ')} />`)}
      </svg>
      <div class="grau">${s.richtungen.length > 1 ? html`<span style="color:#06c">━ ${msg('horizontal')}</span> <span style="color:#090">╍ ${msg('vertikal')}</span>` : ''}
         ${perioden.length > 0 ? html` <span style="color:#c60">| ${msg('Eigenperioden der letzten Rechnung')}</span>` : ''}</div>`;
   }

   private _setze(w: Partial<TAntwortspektrum>) {
      this.entwurf = Object.assign(new TAntwortspektrum(), this.entwurf, w);
   }

   private ersatz_kurztext() {
      const a = antwortspektrum;
      if (!a.ersatz_aktiv) return html`<p class="hinweis">${msg('Ersatzkraftverfahren aus.')}</p>`;
      const e = ersatz_erg;
      return html`<p class="info">${msg('Ersatzkraftverfahren in x an: die Rechnung (Dynamik) legt den Lastfall E an.')}${a.ersatz_verfahren !== 'en' ? ' (' + (a.ersatz_verfahren === 'na_d1' ? 'Gl. NA.D.1' : 'Gl. NA.D.3') + (a.ersatz_torsion ? ', +15 %' : '') + ')' : ''}
         ${e && !e.fehler ? html`<br />${msg('Letzte Rechnung')}: T<sub>1</sub> = ${myFormat(e.T1, 3, 3)} s, S<sub>d</sub> = ${myFormat(e.Sd, 3, 4)} m/s²,
            F<sub>b</sub> = ${myFormat(e.Fb, 2, 3)} kN${a.ersatz_lf > 0 ? html`, ${msg('Lastfall')} ${a.ersatz_lf}` : ''}` : ''}
         ${e?.fehler ? html`<br /><span class="fehler">${e.fehler}</span>` : ''}
         ${this.vertikal_kurztext()}</p>`;
   }

   private vertikal_kurztext() {
      const a = antwortspektrum;
      if (!a.ersatz_vertikal) return '';
      const z = ersatz_erg?.z;
      if (!z) return html`<br />${msg('mit Vertikalkomponente')}`;
      if (z.fehler) return html`<br /><span class="fehler">${mit_index(z.fehler)}</span>`;
      return html`<br />${msg('mit Vertikalkomponente')}: S<sub>dv</sub> = ${myFormat(z.Sd, 3, 4)} m/s², ΣF<sub>z</sub> = ${myFormat(z.F, 2, 3)} kN, ${msg('Lastfall')} ${a.ersatz_lf_z}`;
   }

   private ersatz_eingabe() {
      const e = this.entwurf;
      return html`
         <h3>${msg('Ersatzkraftverfahren in x')} <span class="grau">EN 1998-1, 4.3.3.2 / DIN 4149, 6.2.2 / NA, Anhang NA.D</span></h3>
         <div class="haken">
            <sl-checkbox id="id_ersatz_aktiv" .checked=${e.ersatz_aktiv}
               @sl-change=${(ev: Event) => this._setze({ ersatz_aktiv: (ev.target as HTMLInputElement).checked })}>
               ${msg('bei der Rechnung (Dynamik) Ersatzkräfte ermitteln und als Lastfall E anlegen')}</sl-checkbox>
         </div>
         ${e.ersatz_aktiv ? html`
         <div class="zeile">
            <label for="id_ersatz_verfahren">${msg('Verfahren')}</label>
            <select id="id_ersatz_verfahren" @change=${(ev: Event) => this._setze({ ersatz_verfahren: (ev.target as HTMLSelectElement).value as 'en' | 'na_d1' | 'na_d3' })}>
               <option value="en" ?selected=${e.ersatz_verfahren === 'en'}>${ohne_index(msg('EN 1998-1, 4.3.3.2: F_b = S_d(T_1) · m · λ'))}</option>
               <option value="na_d1" ?selected=${e.ersatz_verfahren === 'na_d1'}>${ohne_index(msg('NA, Anhang NA.D, Gl. NA.D.1: F_b = S_d(T_1) · M · λ'))}</option>
               <option value="na_d3" ?selected=${e.ersatz_verfahren === 'na_d3'}>${ohne_index(msg('NA, Anhang NA.D, Gl. NA.D.3: F_b = S_dmax · M'))}</option>
            </select>
            ${e.ersatz_verfahren !== 'en' ? html`<span class="grau">${mit_index(msg('vereinfachte Auslegungsregeln für Hochbauten der Kategorien I–III bis sechs Geschosse und 20 m; q ≤ 1,5'))}</span>` : ''}
            ${e.ersatz_verfahren === 'na_d3' ? html`<span class="grau">${mit_index(msg('S_dmax = S_aP,R · S · γ_I / 1,5 (Gl. NA.D.4), nur mit DIN EN 1998-1/NA:2023-11'))}</span>` : ''}
         </div>
         <div class="zeile">
            <label for="id_ersatz_verteilung">${msg('Verteilung')}</label>
            <select id="id_ersatz_verteilung" @change=${(ev: Event) => this._setze({ ersatz_verteilung: (ev.target as HTMLSelectElement).value as 'eigenform' | 'linear' })}>
               <option value="eigenform" ?selected=${e.ersatz_verteilung === 'eigenform'}>${msg('Grundeigenform s_i (Gl. 4.10)').replace('_', '')}</option>
               <option value="linear" ?selected=${e.ersatz_verteilung === 'linear'}>${e.ersatz_verfahren === 'en' ? msg('linear mit der Höhe z_i (Gl. 4.11)').replace('_', '') : msg('linear mit der Höhe z_i (Gl. NA.D.5)').replace('_', '')}</option>
            </select>
         </div>
         ${e.ersatz_verfahren !== 'na_d3' ? html`
         <div class="zeile">
            <label for="id_ersatz_lambda">${msg('Korrekturbeiwert λ')}</label>
            <select id="id_ersatz_lambda" @change=${(ev: Event) => this._setze({ ersatz_lambda: (ev.target as HTMLSelectElement).value })}>
               <option value="1.0" ?selected=${e.ersatz_lambda !== '0.85'}>1,0</option>
               <option value="0.85" ?selected=${e.ersatz_lambda === '0.85'}>0,85</option>
            </select>
            <span class="grau">${mit_index(msg('0,85 nur bei T_1 ≤ 2 T_C und mehr als zwei Geschossen'))}</span>
         </div>` : ''}
         <div class="zeile">
            <label for="id_ersatz_T1_art">${mit_index(msg('Periode T_1'))}</label>
            <select id="id_ersatz_T1_art" @change=${(ev: Event) => this._setze({ ersatz_T1_art: (ev.target as HTMLSelectElement).value as 'eigenform' | 'u' | 'hand' })}>
               <option value="eigenform" ?selected=${e.ersatz_T1_art === 'eigenform'}>${msg('Eigenform mit der größten effektiven Masse in x')}</option>
               <option value="u" ?selected=${e.ersatz_T1_art === 'u'}>${msg('2 √u, Gewichtslasten in x (EN Gl. 4.9, NA.D.2)')}</option>
               <option value="hand" ?selected=${e.ersatz_T1_art === 'hand'}>${msg('von Hand')}</option>
            </select>
            ${e.ersatz_T1_art === 'hand' ? html`<div class="feld"><input type="number" step="any" id="id_ersatz_T1" .value=${e.ersatz_T1}
               @change=${(ev: Event) => this._setze({ ersatz_T1: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() })} /><span>s</span></div>` : ''}
            ${e.ersatz_verfahren === 'na_d3' ? html`<span class="grau">${msg('bei Gl. NA.D.3 nur für die Verteilung nach der Eigenform')}</span>` : ''}
         </div>
         ${e.ersatz_verfahren !== 'en' ? html`
         <div class="haken">
            <sl-checkbox id="id_ersatz_torsion" .checked=${e.ersatz_torsion}
               @sl-change=${(ev: Event) => this._setze({ ersatz_torsion: (ev.target as HTMLInputElement).checked })}>
               ${msg('Torsion: Ersatzkräfte um 15 % erhöhen (NA.D.4(1), nahezu symmetrischer Grundriss)')}</sl-checkbox>
         </div>` : ''}
         <div class="haken">
            <sl-checkbox id="id_ersatz_vertikal" .checked=${e.ersatz_vertikal}
               @sl-change=${(ev: Event) => this._setze({ ersatz_vertikal: (ev.target as HTMLInputElement).checked })}>
               ${msg('Vertikalkomponente (z) dazu, als eigener Lastfall E')}</sl-checkbox>
         </div>
         ${e.ersatz_vertikal ? html`
         <div class="zeile">
            <label for="id_ersatz_Tv_art">S<sub>dv</sub></label>
            <select id="id_ersatz_Tv_art" @change=${(ev: Event) => this._setze({ ersatz_Tv_art: (ev.target as HTMLSelectElement).value as 'eigenform' | 'max' | 'hand' })}>
               <option value="eigenform" ?selected=${e.ersatz_Tv_art === 'eigenform'}>${msg('Eigenform mit der größten effektiven Masse in z')}</option>
               <option value="max" ?selected=${e.ersatz_Tv_art === 'max'}>${msg('Größtwert des vertikalen Spektrums')}</option>
               <option value="hand" ?selected=${e.ersatz_Tv_art === 'hand'}>${ohne_index(msg('T_v von Hand'))}</option>
            </select>
            ${e.ersatz_Tv_art === 'hand' ? html`<div class="feld"><input type="number" step="any" id="id_ersatz_Tv" .value=${e.ersatz_Tv}
               @change=${(ev: Event) => this._setze({ ersatz_Tv: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() })} /><span>s</span></div>` : ''}
         </div>
         <div class="zeile">
            <label for="id_ersatz_qv">q<sub>v</sub></label>
            <input type="number" step="any" id="id_ersatz_qv" .value=${e.modal_qv}
               @change=${(ev: Event) => this._setze({ modal_qv: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() || '1.0' })} />
            <span class="grau">${msg('Verhaltensbeiwert vertikal, im Normalfall höchstens 1,5 (EN 1998-1, 3.2.2.5(6))')}</span>
         </div>
         <div class="grau">${mit_index(msg('F_i = S_dv · m_i: alle Massen mit derselben Beschleunigung. Teile die Träger in mindestens 4 Elemente, sonst fehlt die Biegung im Feld. Haben mehrere Träger verschiedene Perioden, liegt der Größtwert auf der sicheren Seite. Kombiniere selbst: E_x mit 1,0 und E_z mit 0,3 sowie E_x mit 0,3 und E_z mit 1,0, jeweils mit allen Vorzeichen.'))}</div>
         ` : ''}
         <div class="grau">${msg('Den Lastfall E legt das Programm beim Schließen mit „ok“ an (Kategorie AE, ohne Masse); seine Lasten werden bei jeder Rechnung ersetzt und in derselben Rechnung statisch mitgerechnet. Die Kombination für die Erdbebensituation (EC 0, 6.12) legst du selbst an.')}</div>
         ` : ''}
      `;
   }

   private modal_kurztext() {
      const a = antwortspektrum;
      if (!a.modal_aktiv) return html`<p class="hinweis">${msg('Multimodales Verfahren aus.')}</p>`;
      const e = mm_erg;
      return html`<p class="info">${a.modal_vertikal ? msg('Multimodales Verfahren in x und z an') : msg('Multimodales Verfahren in x an')} (${a.modal_ueberlagerung}).
         ${e && !e.fehler ? html`<br />${msg('Letzte Rechnung')}: ${e.formen.length} ${msg('Eigenformen')}, ΣM*<sub>x</sub> = ${myFormat(e.summe / e.Mtot * 100, 1, 1)} %,
            E(ΣA<sub>x</sub>) = ${myFormat(e.Vx, 2, 3)} kN` : ''}
         ${e?.fehler ? html`<br /><span class="fehler">${e.fehler}</span>` : ''}</p>`;
   }

   private modal_eingabe() {
      const e = this.entwurf;
      return html`
         <h3>${msg('Multimodales Verfahren')} <span class="grau">EN 1998-1, 4.3.3.3 / DIN 4149, 6.2.3</span></h3>
         <div class="haken">
            <sl-checkbox id="id_modal_aktiv" .checked=${e.modal_aktiv}
               @sl-change=${(ev: Event) => this._setze({ modal_aktiv: (ev.target as HTMLInputElement).checked })}>
               ${msg('bei der Rechnung (Dynamik) alle Eigenformen mit dem Spektrum überlagern')}</sl-checkbox>
         </div>
         ${e.modal_aktiv ? html`
         <div class="zeile">
            <label for="id_modal_ueberlagerung">${msg('Überlagerung')}</label>
            <select id="id_modal_ueberlagerung" @change=${(ev: Event) => this._setze({ modal_ueberlagerung: (ev.target as HTMLSelectElement).value as 'CQC' | 'SRSS' })}>
               <option value="CQC" ?selected=${e.modal_ueberlagerung === 'CQC'}>CQC</option>
               <option value="SRSS" ?selected=${e.modal_ueberlagerung === 'SRSS'}>SRSS</option>
            </select>
         </div>
         ${e.modal_ueberlagerung === 'CQC' ? html`
         <div class="zeile">
            <label for="id_modal_xi">ξ</label>
            <div class="feld"><input type="number" step="any" id="id_modal_xi" .value=${e.modal_xi}
               @change=${(ev: Event) => this._setze({ modal_xi: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() })} /><span>%</span></div>
         </div>` : ''}
         <div class="zeile">
            <label for="id_modal_grund_art">${msg('Grundzustand')}</label>
            <select id="id_modal_grund_art" @change=${(ev: Event) => this._setze({ modal_grund_art: (ev.target as HTMLSelectElement).value as 'keiner' | 'lastfall' | 'kombination' | 'bauablauf' })}>
               <option value="keiner" ?selected=${e.modal_grund_art === 'keiner'}>${msg('keiner')}</option>
               <option value="lastfall" ?selected=${e.modal_grund_art === 'lastfall'}>${msg('Lastfall')}</option>
               <option value="kombination" ?selected=${e.modal_grund_art === 'kombination'}>${msg('Kombination')}</option>
               <option value="bauablauf" ?selected=${e.modal_grund_art === 'bauablauf'}>${msg('Bauablauf, Ende der Bauphase')}</option>
            </select>
         </div>
         ${e.modal_grund_art !== 'keiner' ? html`
         <div class="zeile">
            <label for="id_modal_grund_nr">${msg('Nummer')}</label>
            <input type="number" min="1" step="1" id="id_modal_grund_nr" .value=${String(e.modal_grund_nr)}
               @change=${(ev: Event) => this._setze({ modal_grund_nr: Math.max(1, Math.round(Number((ev.target as HTMLInputElement).value.replace(/,/g, '.').trim()) || 1)) })} />
         </div>` : ''}
         <div class="haken">
            <sl-checkbox id="id_modal_vertikal" .checked=${e.modal_vertikal}
               @sl-change=${(ev: Event) => this._setze({ modal_vertikal: (ev.target as HTMLInputElement).checked })}>
               ${msg('Vertikalkomponente (z) dazu und die Richtungen kombinieren (EN 1998-1, 3.2.2.3, 4.3.3.5)')}</sl-checkbox>
         </div>
         ${e.modal_vertikal ? html`
         <div class="zeile">
            <label for="id_modal_qv">q<sub>v</sub></label>
            <input type="number" step="any" id="id_modal_qv" .value=${e.modal_qv}
               @change=${(ev: Event) => this._setze({ modal_qv: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() || '1.0' })} />
            <span class="grau">${msg('Verhaltensbeiwert vertikal, im Normalfall höchstens 1,5 (EN 1998-1, 3.2.2.5(6))')}</span>
         </div>
         <div class="zeile">
            <label for="id_modal_kombination">${msg('Richtungen')}</label>
            <select id="id_modal_kombination" @change=${(ev: Event) => this._setze({ modal_kombination: (ev.target as HTMLSelectElement).value as '30' | 'SRSS' })}>
               <option value="30" ?selected=${e.modal_kombination === '30'}>${msg('E_x ⊕ 0,3 E_z bzw. 0,3 E_x ⊕ E_z (Gl. 4.20–4.22)').replace(/_([xz])/g, '$1')}</option>
               <option value="SRSS" ?selected=${e.modal_kombination === 'SRSS'}>${msg('SRSS √(E_x² + E_z²) (4.3.3.5.1(2))').replace(/_([xz])/g, '$1')}</option>
            </select>
         </div>
         <div class="grau">${msg('Nötig nach EN 1998-1, 4.3.3.5.2(1) bei a_vg > 2,5 m/s² für weit gespannte (≥ 20 m) oder lange auskragende (> 5 m) Bauteile, vorgespannte Bauteile, Balken, die Stützen tragen, und schwingungsisolierte Bauwerke; nach NA.D.5(2) und DIN 4149, 6.2.4.2 bei Balken und Decken, die Stützen oder Wände tragen. Die Verschiebungen und Stockwerke bleiben aus x allein.').replace('a_vg', 'avg')}</div>
         ` : ''}
         <div class="grau">${msg('Ergebnis: E je Größe (SRSS bzw. CQC, immer positiv) und max/min = Grundzustand ± E im Tab Ergebnisse, im PDF und als Hüllkurven in der Grafik. Die Eigenformen werden mit allen gerechneten Eigenformen überlagert; ihre Anzahl stellst du im Tab Dynamik ein.')}</div>
         ` : ''}
      `;
   }

   private verschiebung_eingabe() {
      const e = this.entwurf;
      if (!e.ersatz_aktiv && !e.modal_aktiv) return '';
      const s = spektrum_zu(e.id, e.norm);
      const q = s && s.parameter.some((p) => p.id === 'q') ? mit_vorgaben(s, e.werte[s.id]).q : '';
      const nu = nu_norm_fuer(e);
      return html`
         <h3>${msg('Verschiebungen und Stockwerksverschiebung')} <span class="grau">EN 1998-1, 4.3.4 / 4.4.3.2</span></h3>
         <div class="zeile">
            <label for="id_vs_qd">q<sub>d</sub></label>
            <input type="number" step="any" id="id_vs_qd" .value=${e.vs_qd}
               placeholder=${q ? '= q = ' + String(q).replace('.', ',') : '1'}
               @change=${(ev: Event) => this._setze({ vs_qd: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() })} />
            <span class="grau">${mit_index(msg('d_s = q_d · d_e; leer = Verhaltensbeiwert q des Spektrums'))}</span>
         </div>
         <div class="haken">
            <sl-checkbox id="id_vs_qd_b" .checked=${e.vs_qd_b} ?disabled=${e.vs_qd.trim() !== ''}
               @sl-change=${(ev: Event) => this._setze({ vs_qd_b: (ev.target as HTMLInputElement).checked })}>
               ${mit_index(msg('q_d leer: bei T_1 < T_C nach Anhang B, q_d = 1 + (q − 1) · T_C/T_1'))}</sl-checkbox>
            <span class="grau">${mit_index(msg('Anmerkung zu EN 1998-1, 4.3.4; B.10 mit q_u = q'))}</span>
         </div>
         <div class="haken">
            <sl-checkbox id="id_vs_elastisch" .checked=${e.vs_elastisch}
               @sl-change=${(ev: Event) => this._setze({ vs_elastisch: (ev.target as HTMLInputElement).checked })}>
               ${mit_index(msg('d_s höchstens wie aus dem elastischen Spektrum'))}</sl-checkbox>
            <span class="grau">${mit_index(msg('EN 1998-1, 4.3.4; mit Anhang B höchstens 3-fach (B.11)'))}</span>
         </div>
         <div class="zeile">
            <label for="id_vs_nu">ν</label>
            <input type="number" step="any" id="id_vs_nu" .value=${e.vs_nu}
               placeholder=${String(nu.nu).replace('.', ',')}
               @change=${(ev: Event) => this._setze({ vs_nu: (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim() })} />
            <span class="grau">${msg('Abminderung für die Schadensbegrenzung; leer = nach Norm')} (${nu.text})</span>
         </div>
         ${nu.hinweis ? html`<div class="hinweis">${mit_index(nu.hinweis)}</div>` : ''}
         <div class="zeile">
            <label for="id_vs_grenze">${mit_index(msg('Grenze d_r · ν / h'))}</label>
            <select id="id_vs_grenze" @change=${(ev: Event) => this._setze({ vs_grenze: (ev.target as HTMLSelectElement).value as '0.005' | '0.0075' | '0.010' })}>
               <option value="0.005" ?selected=${e.vs_grenze === '0.005'}>0,005 – ${msg('spröde nichttragende Bauteile am Tragwerk')}</option>
               <option value="0.0075" ?selected=${e.vs_grenze === '0.0075'}>0,0075 – ${msg('duktile nichttragende Bauteile')}</option>
               <option value="0.010" ?selected=${e.vs_grenze === '0.010'}>0,010 – ${msg('nichttragende Bauteile ohne Einfluss auf die Verformung')}</option>
            </select>
         </div>
         <div class="zeile">
            <label for="id_vs_ebenen">${msg('Geschossebenen z [m]')}</label>
            <input type="text" id="id_vs_ebenen" autocapitalize="off" autocomplete="off" @input=${filter_zahlenliste} .value=${e.vs_ebenen} placeholder=${msg('leer = alle Knotenhöhen')}
               @change=${(ev: Event) => this._setze({ vs_ebenen: (ev.target as HTMLInputElement).value.trim() })} />
            <span class="grau">${msg('z. B. -3,5; -7 (z nach unten), der Fußpunkt kommt dazu')}</span>
         </div>
         <div class="haken">
            <sl-checkbox id="id_vs_theta_faktor" .checked=${e.vs_theta_faktor}
               @sl-change=${(ev: Event) => this._setze({ vs_theta_faktor: (ev.target as HTMLInputElement).checked })}>
               ${msg('bei 0,1 < θ ≤ 0,2 Erdbebengrößen mit 1/(1 − θ) vergrößern')}</sl-checkbox>
            <span class="grau">${mit_index(msg('EN 1998-1, 4.4.2.2(3); θ = P_tot · d_r / (V_tot · h), größtes θ der Geschosse; Lastfall E bzw. E des multimodalen Verfahrens'))}</span>
         </div>
         <div class="grau">${mit_index(msg('d_e aus der linearen Rechnung mit dem Bemessungsspektrum (ohne Grundzustand), beim Ersatzkraftverfahren aus den Ersatzkräften. d_r ist der Unterschied der mittleren Verschiebungen d_s der Knoten an Ober- und Unterkante eines Geschosses; beim multimodalen Verfahren wird er je Eigenform gebildet und dann überlagert.'))}</div>
      `;
   }

   private _norm_geaendert() {
      const id = this._el<HTMLSelectElement>('id_norm').value;
      let norm = norm_zu_id(id, this.norm_projekt);
      if (!norm && this.entwurf.norm && norm_id(this.entwurf.norm) === id) norm = this.entwurf.norm;
      this._norm_setzen(id, norm);
   }

   private _norm_setzen(id: string, norm: TEigeneNorm | null) {
      const werte = { ...this.entwurf.werte };
      if (norm) {
         const angepasst = werte_mit_klasse(norm, werte[id]);
         if (angepasst) werte[id] = angepasst;
      }
      this._setze({ id: id, norm: norm, werte: werte });
   }

   /** eigene Normen für die Auswahlliste, auch wenn sie nur im Projekt oder (nach dem Löschen aus der Liste) nur im Entwurf stehen */
   private eigene_normen(): TEigeneNorm[] {
      const liste = normen_auswahl(this.norm_projekt);
      const gewaehlt = this.entwurf.norm;
      if (gewaehlt && !liste.some((n) => n.name === gewaehlt.name)) liste.push(gewaehlt);
      return liste;
   }

   private norm_text(norm: TEigeneNorm): string {
      if (gespeicherte_norm(norm.name)) return norm.name;
      return norm.name + ' (' + msg('nur in diesem Projekt') + ')';
   }

   /** die eigene Norm des Projekts fehlt in der Liste des Browsers oder hat dort andere Werte */
   private norm_abgleich() {
      const norm = this.entwurf.norm;
      if (!norm) return '';
      const gespeichert = gespeicherte_norm(norm.name);
      if (!gespeichert) {
         return html`<div class="hinweis" id="id_norm_abgleich">${msg('Diese Norm steht im Projekt, aber nicht in deiner Liste eigener Normen.')}
            <p><sl-button size="small" id="id_norm_in_liste" @click=${() => this._norm_in_liste(norm)}>${msg('In meine Liste übernehmen')}</sl-button></p></div>`;
      }
      if (gleiche_werte(gespeichert, norm)) return '';
      return html`<div class="hinweis" id="id_norm_abgleich">${msg('In deiner Liste hat diese Norm andere Werte. Das Projekt rechnet mit den Werten, die es selbst gespeichert hat.')}
         <p><sl-button size="small" id="id_norm_aus_liste" @click=${() => this._norm_aus_liste(gespeichert)}>${msg('Werte aus meiner Liste übernehmen')}</sl-button></p></div>`;
   }

   private _norm_in_liste(norm: TEigeneNorm) {
      if (!normen_speichern([...gespeicherte_normen(), norm])) alertdialog('ok', msg('Der Browser konnte die Liste nicht speichern.'));
      this.version++;
   }

   private _norm_aus_liste(gespeichert: TEigeneNorm) {
      const norm = norm_fuer_projekt(gespeichert);
      if (this.norm_projekt && this.norm_projekt.name === norm.name) this.norm_projekt = norm;
      this._norm_setzen(norm_id(norm), norm);
   }

   private async _oeffnen() {
      this.entwurf = JSON.parse(JSON.stringify(antwortspektrum));
      this.entwurf = Object.assign(new TAntwortspektrum(), this.entwurf);
      this.norm_projekt = this.entwurf.norm;
      this.grafik_offen = window.matchMedia('(min-width: 40rem)').matches;
      await this.updateComplete;
      this._el<HTMLDialogElement>('dialog_as').showModal();
   }

   private async _ok() {
      const e = this.entwurf;
      Object.assign(antwortspektrum, JSON.parse(JSON.stringify(e)));
      berechnungErforderlich(true);
      this._el<HTMLDialogElement>('dialog_as').close('ok');
      // Lastfall E gleich anlegen (ohne Lasten), damit er in Kombinationen eingetragen werden kann
      if (antwortspektrum.ersatz_aktiv) await lastfall_E_zeile();
      if (antwortspektrum.ersatz_aktiv && antwortspektrum.ersatz_vertikal) await lastfall_E_zeile('z');
      this.version++;
   }
}
