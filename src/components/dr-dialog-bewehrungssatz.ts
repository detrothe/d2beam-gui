// Dialog Bewehrungssatz (Entwurf schichtenstab_entwurf.md, Abschnitt „Bewehrungssätze“)
// Aufruf: const b = await el.oeffnen(vorhanden | null, name_neu)  → geänderter Satz oder null (Abbruch)
//
// Lagen in einer dr-tabelle: n, Ø [mm], A_s [cm²], z̄ [cm]. Sind n und Ø eingetragen, wird A_s daraus berechnet.

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { ALPHA_T_STAHL, EIGENE_WERTE, TBewehrungssatz, TBewehrungsLage, as_aus_n_d, bewehrungssatz_pruefen } from '../pages/schichtquerschnitt';
import { aktive_norm, type TStahlSorte } from '../pages/normen';
import { RHO_1000, type TRelaxKlasse } from '../pages/spannstahl_relaxation';
import { spann_grenzen_satz } from '../pages/spann_grenzen';
import { myFormat } from '../pages/utility';
import { schmal_css } from '../styles/dialog-css';


function bewehrungssatz_standard(name: string, art?: 'spann'): TBewehrungssatz {
   const n = aktive_norm(), s = sorten_von(art).find((s) => s.name === (art === 'spann' ? n.spannstahl_default : n.stahl_default))!;
   if (art === 'spann') return { name, art, sorte: s.name, norm: n.id, Es: s.Es, stahl_nl: { ...s }, relaxation: { klasse: 2, rho1000: RHO_1000[2] }, lagen: [{ n: null, d: null, As: 10, z: 0 }] };
   return { name, sorte: s.name, norm: n.id, Es: s.Es, stahl_nl: { ...s }, lagen: [{ n: 4, d: 20, As: as_aus_n_d(4, 20), z: 55 }] };
}

// Sorten der aktiven Norm: Betonstahl oder Spannstahl
function sorten_von(art?: 'spann'): TStahlSorte[] {
   const n = aktive_norm();
   return art === 'spann' ? n.spannstahl : n.stahl;
}

@localized()
@customElement('dr-dialog-bewehrungssatz')
export class drDialogBewehrungssatz extends LitElement {
   @state() b: TBewehrungssatz = bewehrungssatz_standard('B 1');
   @state() name_fehler = '';
   private fertig: ((b: TBewehrungssatz | null) => void) | null = null;
   private name_pruefen: (name: string) => boolean = () => true;

   // wie die anderen Dialoge: Größen in rem, gerundete Ecken, Farben aus den Variablen
   static styles = [css`
      h2, p { color: inherit; }
      input, label { font-size: 1rem; }
      input { width: 6rem; padding: 0.2rem; border-radius: 4px; border: 1px solid #888; }
      input.name { width: 12rem; }
      input[type='number']::-webkit-inner-spin-button,
      input[type='number']::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      input[type='number'] { -moz-appearance: textfield; }
      button, select { font-size: 1rem; border-radius: 4px; border-width: 1px; padding: 0.4rem; }
      @media (prefers-color-scheme: dark) {
         button, select, input { border-color: #43434a; color: #b6b6be; background-color: #1a1a1e; }
      }
      @media (prefers-color-scheme: light) {
         button, select { border-color: #303030; color: #444; }
      }
      dialog:not([open]) { display: none; }
      dialog[open] {
         width: 34rem; max-width: 95vw; max-height: 90vh; overflow-y: auto;
         background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
         border: thin solid #e7c157; border-radius: 0.375rem; font-size: 1rem;
      }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; font-weight: normal; }
      .kasten {
         background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
         color: var(--table_fg, black);
         border-radius: 0.375rem; padding: 0.5rem 0.75rem; margin: 0.5rem 0;
      }
      .titel { font-weight: bold; margin: 0 0 0.5rem 0; }
   `, schmal_css];

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_bw_tabelle'); }

   firstUpdated() {
      // Bezug der Lage: z̄ von der Oberkante oder von der Unterkante (bei Voute bleibt die Lage unten am Rand)
      this.tabelle?.set_auswahl(5, [{ wert: 'o', text: msg('von oben') }, { wert: 'u', text: msg('von unten') }]);
   }

   //----------------------------------------------------------------------------------------------
   oeffnen(vorhanden: TBewehrungssatz | null, name_neu: string, name_pruefen: (name: string) => boolean): Promise<TBewehrungssatz | null> {
      this.b = vorhanden ? structuredClone(vorhanden) : bewehrungssatz_standard(name_neu);
      this.name_pruefen = name_pruefen;
      this.name_fehler = '';
      const t = this.tabelle;
      t.setAttribute('nzeilen', String(this.b.lagen.length));
      const s = (v: number | null) => (v === null ? '' : String(Math.round(v * 1e4) / 1e4));
      this.b.lagen.forEach((l, i) => { t.set_wert(i + 1, 1, s(l.n)); t.set_wert(i + 1, 2, s(l.d)); t.set_wert(i + 1, 3, s(l.As)); t.set_wert(i + 1, 4, s(l.z)); t.set_wert(i + 1, 5, l.bezug ?? 'o'); });
      t.clear_undo?.();
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok) {
         this.tabelle_lesen();
         if (bewehrungssatz_pruefen(this.b) !== '') return;
         if (!this.name_pruefen(this.b.name)) { this.name_fehler = msg('Name leer oder schon vergeben'); return; }
      }
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      this.fertig?.(ok ? structuredClone(this.b) : null);
      this.fertig = null;
   }

   //----------------------------------------------------------------------------------------------
   private tabelle_lesen() {
      const t = this.tabelle;
      if (!t) return;
      const zahl = (s: string) => (s.trim() === '' ? null : Number(s.replace(/,/g, '.')));
      const lagen: TBewehrungsLage[] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) {
         const n = zahl(t.get_wert(i, 1)), d = zahl(t.get_wert(i, 2));
         let As = zahl(t.get_wert(i, 3)) ?? NaN;
         if (n !== null && d !== null && n > 0 && d > 0) As = as_aus_n_d(n, d);
         lagen.push({ n, d, As, z: zahl(t.get_wert(i, 4)) ?? NaN, bezug: t.get_wert(i, 5) === 'u' ? 'u' : 'o' });
      }
      this.b = { ...this.b, lagen };
   }

   private zelle_geaendert(ev: CustomEvent) {
      // n oder Ø geändert: A_s nachziehen
      const { zeile, spalte } = ev.detail ?? {};
      this.tabelle_lesen();
      if (zeile && (spalte === 1 || spalte === 2)) {
         const l = this.b.lagen[zeile - 1];
         if (l && l.n && l.d) this.tabelle.set_wert(zeile, 3, String(Math.round(l.As * 1e4) / 1e4));
      }
   }

   private input_geaendert(ev: Event) {
      // Eingabe in einer Zelle: Ereignis kommt aus dem Shadow-DOM der Tabelle, Zelle aus der id idtable-Zeile-Spalte
      const id = (ev.composedPath()[0] as HTMLElement)?.id ?? '';
      const m = /^idtable-(\d+)-(\d+)$/.exec(id);
      this.zelle_geaendert(new CustomEvent('x', { detail: m ? { zeile: Number(m[1]), spalte: Number(m[2]) } : {} }));
   }

   //----------------------------------------------------------------------------------------------
   private stahl_auswahl() {
      // Sorten der gewählten Norm; eine gespeicherte Sorte aus einer anderen Norm bleibt als eigener Eintrag sichtbar
      const norm = aktive_norm();
      const spann = this.b.art === 'spann';
      const sorten = sorten_von(this.b.art);
      const eigen = this.b.sorte === EIGENE_WERTE;
      const fremd = this.b.sorte !== '' && !eigen && !sorten.some((s) => s.name === this.b.sorte);
      const nl = this.b.stahl_nl;
      const zahl = (e: Event) => Number((e.target as HTMLInputElement).value.replace(/,/g, '.').trim());
      // eigene Werte (Versuche nachrechnen): ein geänderter Wert macht aus der Sorte „eigene Werte“
      const eigen_setzen = (feld: Partial<TStahlSorte>, Es = this.b.Es) => {
         const basis = this.b.stahl_nl ?? sorten.find((s) => s.name === (spann ? norm.spannstahl_default : norm.stahl_default))!;
         this.b = { ...this.b, sorte: EIGENE_WERTE, norm: undefined, Es, stahl_nl: { ...basis, Es, ...feld, name: EIGENE_WERTE } };
      };
      const wert = (key: 'fyk' | 'k' | 'eps_uk', min = 0) => html`<input type="number" step="any" style="width:5em"
         .value=${String(+nl![key].toPrecision(6))}
         @change=${(e: Event) => { const v = zahl(e); if (v > min) eigen_setzen({ [key]: v }); else this.requestUpdate(); }} />`;
      return html`<div class="kasten">
         <p class="titel">${spann ? msg('Spannstahl') : msg('Betonstahl')} <span class="hinweis">(${norm.name})</span></p>
         <p>${msg('Stahlsorte')}:
            <select @change=${(e: Event) => {
               const s = sorten.find((s) => s.name === (e.target as HTMLSelectElement).value);
               const v = (e.target as HTMLSelectElement).value;
               if (s) this.b = { ...this.b, sorte: s.name, norm: norm.id, Es: s.Es, stahl_nl: { ...s } };
               else if (v === EIGENE_WERTE) eigen_setzen({});
               else if (v === '') this.b = { ...this.b, sorte: '', stahl_nl: null };
            }}>
               <option value="" ?selected=${this.b.sorte === ''}>${msg('frei (linear)')}</option>
               <option value=${EIGENE_WERTE} ?selected=${eigen}>${msg('eigene Werte')}</option>
               ${fremd ? html`<option value=${this.b.sorte} selected>${this.b.sorte} (${this.b.norm ?? ''})</option>` : ''}
               ${sorten.map((s) => html`<option value=${s.name} ?selected=${this.b.sorte === s.name}>${s.name}</option>`)}
            </select>
            E<sub>s</sub>: <input type="number" step="any" .value=${String(this.b.Es)}
               @change=${(e: Event) => { const v = zahl(e); if (!(v > 0)) { this.requestUpdate(); return; } if (nl) eigen_setzen({}, v); else this.b = { ...this.b, Es: v }; }} /> MN/m²
            &nbsp; α<sub>T</sub>: <input type="number" step="any" .value=${String(+((this.b.alpha_T ?? ALPHA_T_STAHL) * 1e6).toPrecision(6))}
               @change=${(e: Event) => (this.b = { ...this.b, alpha_T: Number((e.target as HTMLInputElement).value.replace(/,/g, '.').trim()) * 1e-6 })} /> 10⁻⁶/K
         </p>
         ${this.b.sorte === '' ? html`<p class="hinweis">${msg('frei: Stahl bleibt linear elastisch. Für Versuche „eigene Werte“ wählen.')}</p>` : ''}
         ${nl ? html`<details ?open=${eigen}><summary class="hinweis">${msg('Werte für die nichtlineare Rechnung')}</summary>
            <p class="hinweis">${spann ? html`f<sub>p0,1</sub>` : html`f<sub>y</sub>`} ${wert('fyk')} MN/m², ${spann ? html`f<sub>p</sub>/f<sub>p0,1</sub>` : html`f<sub>t</sub>/f<sub>y</sub>`} ${wert('k', 0.999999)},
               ε<sub>u</sub> ${wert('eps_uk')} ‰</p>
            <p class="hinweis">${eigen ? msg('Eigene Werte, zum Beispiel gemessene Werte aus dem Zugversuch. E_s oben gehört dazu.')
               : msg('Werte der Sorte (charakteristisch); wenn du einen Wert änderst, wird daraus „eigene Werte“.')}
               ${msg('Bilinear: E_s bis f_y, dann linear bis f_t = k f_y bei ε_u.')}</p></details>` : ''}
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   private relaxation_auswahl() {
      // Relaxation nach EN 1992-1-1, 3.3.2: Klasse und Verlust ρ_1000
      if (this.b.art !== 'spann') return '';
      const r = this.b.relaxation;
      let klasse = '';
      if (r) klasse = String(r.klasse);
      const klasse_gewaehlt = (e: Event) => {
         const k = Number((e.target as HTMLSelectElement).value);
         if (k === 1 || k === 2 || k === 3) this.b = { ...this.b, relaxation: { klasse: k as TRelaxKlasse, rho1000: RHO_1000[k as TRelaxKlasse] } };
         else this.b = { ...this.b, relaxation: undefined };
      };
      const rho_geaendert = (e: Event) => {
         const text = (e.target as HTMLInputElement).value.replace(/,/g, '.').trim();
         const v = Number(text);
         if (!r) return;
         if (text !== '' && v >= 0) this.b = { ...this.b, relaxation: { klasse: r.klasse, rho1000: v } };
         else (e.target as HTMLInputElement).value = String(r.rho1000);      // ungültig: alten Wert wieder zeigen
      };
      return html`<div class="kasten">
         <p class="titel">${msg('Relaxation')} <span class="hinweis">(EN 1992-1-1, 3.3.2)</span></p>
         <p>${msg('Klasse')}: <select id="id_bw_relaxation" @change=${klasse_gewaehlt}>
            <option value="" ?selected=${klasse === ''}>${msg('keine')}</option>
            <option value="1" ?selected=${klasse === '1'}>${msg('1: Draht, Litze, normal')}</option>
            <option value="2" ?selected=${klasse === '2'}>${msg('2: Draht, Litze, niedrig')}</option>
            <option value="3" ?selected=${klasse === '3'}>${msg('3: Stäbe')}</option>
         </select>
         ${r ? html`&nbsp; ρ<sub>1000</sub>: <input id="id_bw_rho1000" type="number" step="any" min="0" .value=${String(r.rho1000)} @change=${rho_geaendert} /> %` : ''}</p>
         <p class="hinweis">${msg('Wirkt nur beim Spannglied im Verbund (Timoshenko-Stab und Schichtenstab), wenn die Kombination eine Dauer hat.')}
            ${r && !this.b.stahl_nl ? msg('Dafür braucht der Stahl Festigkeiten: Wähle eine Sorte oder „eigene Werte“.') : ''}</p>
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   private spann_grenzen_text() {
      // Grenzen der Spannstahlspannung nach EN 1992-1-1 zur gewählten Sorte
      if (this.b.art !== 'spann') return '';
      const g = spann_grenzen_satz(this.b);
      if (!g) return '';
      return html`<p class="hinweis">${msg('Grenzen für σ_p nach EN 1992-1-1 (empfohlene Werte)')}:
         ${msg('beim Spannen')} ${myFormat(g.spannen, 0, 1)}, ${msg('nach dem Spannen')} ${myFormat(g.nach_spannen, 0, 1)},
         ${msg('im Gebrauch (charakteristische Kombination)')} ${myFormat(g.gebrauch, 0, 1)} N/mm²</p>`;
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const fehler = bewehrungssatz_pruefen(this.b);
      const summe = this.b.lagen.reduce((s, l) => s + (l.As > 0 ? l.As : 0), 0);
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Bewehrungssatz')}</h2>
         <p>${msg('Name')}: <input class="name" maxlength="50" .value=${this.b.name}
            @input=${(e: Event) => { this.b = { ...this.b, name: (e.target as HTMLInputElement).value }; this.name_fehler = ''; }} />
            <span class="fehler">${this.name_fehler}</span></p>
         <p>${msg('Art')}: <select @change=${(e: Event) => {
               const art = (e.target as HTMLSelectElement).value === 'spann' ? 'spann' as const : undefined;
               const std = bewehrungssatz_standard(this.b.name, art);
               this.b = { ...this.b, art, sorte: std.sorte, norm: std.norm, Es: std.Es, stahl_nl: std.stahl_nl, relaxation: std.relaxation };
            }}>
            <option value="" ?selected=${this.b.art !== 'spann'}>${msg('Betonstahl')}</option>
            <option value="spann" ?selected=${this.b.art === 'spann'}>${msg('Spannstahl (für ein Spannglied)')}</option>
         </select></p>

         ${this.stahl_auswahl()}
         ${this.relaxation_auswahl()}
         ${this.spann_grenzen_text()}

         <div class="tabelle_rollt"><dr-tabelle id="id_bw_tabelle" nzeilen="1" nspalten="5"
            columns=${JSON.stringify(['No', 'n', 'Ø [mm]', 'A<sub>s</sub> [cm²]', 'z̄ [cm]', msg('Bezug')])} typs='["-", "number", "number", "number", "number", "auswahl"]'
            colwidth='["3","4","5","6","6","8"]' allow_delete_row allow_insert_row
            @rows-changed=${() => this.tabelle_lesen()} @input=${this.input_geaendert}
            @zelle-geaendert=${this.zelle_geaendert}></dr-tabelle></div>

         <p>${msg('Summe')} ${this.b.art === 'spann' ? html`A<sub>p</sub>` : html`A<sub>s</sub>`} = ${summe.toFixed(2)} cm²</p>
         <p class="fehler">${fehler}</p>
         ${this.b.art === 'spann' ? html`<p class="hinweis">${msg('Spannstahl: die Summe A_p aller Zeilen ist die Fläche des Spannglieds. z̄ und Bezug zählen hier nicht, die Höhe kommt aus dem Verlauf des Spannglieds. Der Satz wird nicht als Bewehrung zugeordnet, sondern im Spannglied gewählt (Stäbe selektieren, „Selektierte Stäbe editieren“, „Spannglied anlegen“).')}</p>` : html`
         <p class="hinweis">${msg('Je Zeile eine Lage. Mit n und Ø wird A_s berechnet, sonst A_s direkt eingeben. Ø braucht auch die Zugversteifung im Zustand II (Zuggurtmodell); ohne Ø rechnet die Lage dort mit blankem Stahl. z̄ ist der Abstand der Lage von der Oberkante (Bezug von oben) oder von der Unterkante (Bezug von unten) des Querschnitts; bei veränderlichem Querschnitt folgt eine Lage mit Bezug von unten dem unteren Rand. Der Bewehrungssatz kennt den Querschnitt nicht und kann an verschiedenen Stäben liegen.')}</p>`}

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
