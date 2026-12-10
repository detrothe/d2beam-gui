// Dialog Schichtenquerschnitt (Entwurf schichtenstab_entwurf.md, Abschnitte „Schichtenquerschnitt“, „Materialwerte“)
// Aufruf: const q = await el.oeffnen(vorhanden | null)  → geänderter Querschnitt oder null (Abbruch)
//
// Polygon in einer dr-tabelle (Zeilen einfügen/löschen mit Undo/Redo), Generator für Rechteck und Plattenbalken.

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import {
   TSchichtQuerschnitt, TPolygonZeile, TVorlage, VORLAGE_STANDARD, brutto_werte, polygon_pruefen, vorlage_pruefen, vorlage_zeilen,
} from '../pages/schichtquerschnitt';
import { aktive_norm } from '../pages/normen';

export function schichtquerschnitt_standard(name: string): TSchichtQuerschnitt {
   const n = aktive_norm(), k = n.beton.find((k) => k.name === n.beton_default)!;
   return { name, zeilen: vorlage_zeilen(VORLAGE_STANDARD), Ecm: k.Ecm, wichte: 25, klasse: k.name, norm: n.id, beton_nl: { ...k }, offset: null, dz_max: 2 };
}

//------------------------------------------------------------------------------------------------
// Skizze eines symmetrischen Polygons: Schichtgrenzen dünn, Schwerachse gestrichelt, Bezugsachse rot,
// mit Maßen (Liste aus Text und Lage) für den Generator
type TMass = { text: string; x: number; z: number; anker?: 'start' | 'middle' | 'end' };   // x in Breiten-Einheiten (b, nicht b/2)

function querschnitt_svg(Z: TPolygonZeile[], B: number, H: number, achse: number | null, masse: TMass[] = []) {
   if (Z.length < 2) return html``;
   const rand = masse.length ? 62 : 6;
   const bmax = Math.max(1, ...Z.map((z) => z.b)), h = Math.max(1e-9, Z[Z.length - 1].z - Z[0].z);
   const f = Math.min((B - 2 * rand) / bmax, (H - 2 * rand) / h);
   const x = (b: number) => B / 2 + (b / 2) * f, y = (z: number) => rand + (z - Z[0].z) * f;
   const pkt = [...Z.map((z) => `${x(z.b)},${y(z.z)}`), ...[...Z].reverse().map((z) => `${x(-z.b)},${y(z.z)}`)].join(' ');
   const zs = brutto_werte(Z).zs;
   return html`<svg class="skizze" width=${B} height=${H}>
      ${svg`<polygon points=${pkt} fill="#ddd" stroke="#333" />
      ${Z.map((z) => svg`<line x1=${x(-z.b)} x2=${x(z.b)} y1=${y(z.z)} y2=${y(z.z)} stroke="#888" stroke-width="0.6" />`)}
      <line x1="0" x2=${B} y1=${y(zs)} y2=${y(zs)} stroke="#333" stroke-dasharray="4 3" />
      ${achse !== null ? svg`<line x1="0" x2=${B} y1=${y(achse)} y2=${y(achse)} stroke="#c0392b" />` : ''}
      ${masse.map((m) => svg`<text x=${x(m.x)} y=${y(m.z)} font-size="0.75rem" text-anchor=${m.anker ?? 'middle'} dominant-baseline="middle" fill="#1a5276">${m.text}</text>`)}`}
   </svg>`;
}

@localized()
@customElement('dr-dialog-schichtquerschnitt')
export class drDialogSchichtQuerschnitt extends LitElement {
   @state() q: TSchichtQuerschnitt = schichtquerschnitt_standard('S 1');
   @state() vorlage: TVorlage = { ...VORLAGE_STANDARD };
   @state() generator_offen = false;
   private fertig: ((q: TSchichtQuerschnitt | null) => void) | null = null;

   // wie die anderen Dialoge (z. B. Stab-Eigenschaften): Größen in rem, gerundete Ecken, Farben aus den Variablen
   static styles = css`
      h2, p { color: inherit; }
      input, label { font-size: 1rem; }
      input { width: 5rem; padding: 0.2rem; border-radius: 4px; border: 1px solid #888; }
      input.name { width: 10rem; }
      input.klein { width: 3.5rem; }
      input[type='number']::-webkit-inner-spin-button,
      input[type='number']::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      input[type='number'] { -moz-appearance: textfield; }

      button, select { font-size: 0.875rem; border-radius: 4px; border-width: 1px; padding: 0.4rem; }
      @media (prefers-color-scheme: dark) {
         button, select, input { border-color: #43434a; color: #b6b6be; background-color: #1a1a1e; }
      }
      @media (prefers-color-scheme: light) {
         button, select { border-color: #303030; color: #444; }
      }

      dialog:not([open]) { display: none; }
      dialog[open] {
         width: 40rem; max-width: 95vw; max-height: 90vh; overflow-y: auto;
         background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
         border: thin solid #e7c157; border-radius: 0.375rem; font-size: 1rem;
      }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }

      /* Kästen wie die Tabellen, Farben einstellbar im Tab ꔷꔷꔷ */
      .kasten {
         background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
         color: var(--table_fg, black);
         border-radius: 0.375rem; padding: 0.5rem 0.75rem; margin: 0.5rem 0;
      }
      .kasten td { padding: 0.125rem 0.25rem; }
      .skizze { border-radius: 0.375rem; background: #fff; }
      .zeile { display: flex; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; font-weight: normal; }
      .titel { font-weight: bold; margin: 0 0 0.5rem 0; }
   `;

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_sq_tabelle'); }

   //----------------------------------------------------------------------------------------------
   @state() name_fehler = '';
   private name_pruefen: (name: string) => boolean = () => true;

   oeffnen(vorhanden: TSchichtQuerschnitt | null, name_neu = 'S 1', name_pruefen: (name: string) => boolean = () => true): Promise<TSchichtQuerschnitt | null> {
      this.name_pruefen = name_pruefen;
      this.name_fehler = '';
      this.q = vorhanden ? structuredClone(vorhanden) : schichtquerschnitt_standard(name_neu);
      this.generator_offen = !vorhanden;     // neuer Querschnitt: gleich mit dem Generator beginnen
      this.tabelle_schreiben(this.q.zeilen, false);
      this.tabelle?.clear_undo?.();
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok) this.tabelle_lesen();
      if (ok && polygon_pruefen(this.q.zeilen) !== '') return;
      if (ok && !this.name_pruefen(this.q.name)) { this.name_fehler = msg('Name leer oder schon vergeben'); return; }
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      this.fertig?.(ok ? structuredClone(this.q) : null);
      this.fertig = null;
   }

   //----------------------------------------------------------------------------------------------
   private tabelle_schreiben(zeilen: TPolygonZeile[], mit_undo: boolean) {
      // mit_undo: bisherigen Inhalt in den Rückgängig-Speicher der Tabelle (Generator übernehmen)
      const t = this.tabelle;
      if (!t) return;
      const alt: string[][] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) alt.push([t.get_wert(i, 1), t.get_wert(i, 2)]);
      t.setAttribute('nzeilen', String(zeilen.length));   // andere Zeilenzahl löscht den Rückgängig-Speicher
      zeilen.forEach((z, i) => { t.set_wert(i + 1, 1, z.b); t.set_wert(i + 1, 2, z.z); });
      if (mit_undo) {   // erst danach eintragen
         t.undoStack.push(alt);
         t.redoStack = [];
      }
      t.update_undo_bar?.();
      this.q = { ...this.q, zeilen: zeilen.map((z) => ({ ...z })) };
   }

   private tabelle_lesen() {
      // leere Zellen werden NaN und von polygon_pruefen gemeldet
      const t = this.tabelle;
      if (!t) return;
      const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '.')));
      const zeilen: TPolygonZeile[] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) zeilen.push({ b: zahl(t.get_wert(i, 1)), z: zahl(t.get_wert(i, 2)) });
      this.q = { ...this.q, zeilen };
   }

   private setze(feld: Partial<TSchichtQuerschnitt>) { this.q = { ...this.q, ...feld }; }
   private zahl(ev: Event): number { return Number((ev.target as HTMLInputElement).value.replace(/,/g, '.')); }
   private setze_vorlage(feld: Partial<TVorlage>) { this.vorlage = { ...this.vorlage, ...feld }; }

   //----------------------------------------------------------------------------------------------
   private generator() {
      const v = this.vorlage, t = v.art === 't';
      const fehler = vorlage_pruefen(v);
      const feld = (name: string, key: keyof TVorlage, einheit: string, klein = false) => html`<tr>
         <td>${name}</td>
         <td><input class=${klein ? 'klein' : ''} type="number" step="any" .value=${String(v[key])}
            @input=${(e: Event) => this.setze_vorlage({ [key]: this.zahl(e) } as Partial<TVorlage>)} /> ${einheit}</td></tr>`;
      const Z = fehler === '' ? vorlage_zeilen(v) : [];
      const masse: TMass[] = fehler === '' ? [
         t ? { text: 'b_w,o = ' + v.b_o, x: v.b_o + 0.06 * v.bf, z: v.hf + 0.08 * (v.h - v.hf), anker: 'start' }
           : { text: 'b_o = ' + v.b_o, x: 0, z: -0.04 * v.h - 4 },
         { text: (t ? 'b_w,u' : 'b_u') + ' = ' + v.b_u, x: 0, z: v.h * 1.04 + 4 },
         { text: 'h = ' + v.h, x: Math.max(v.b_o, v.b_u, t ? v.bf : 0) * 1.08, z: v.h / 2, anker: 'start' },
         ...(t ? [{ text: 'b_f = ' + v.bf, x: 0, z: -0.04 * v.h - 4 },
            { text: 'h_f = ' + v.hf, x: -v.bf * 1.06, z: v.hf / 2, anker: 'end' as const }] : []),
      ] : [];
      return html`<div class="kasten">
         <p class="titel">${msg('Querschnitt erzeugen')}</p>
         <p>
            <select @change=${(e: Event) => this.setze_vorlage({ art: (e.target as HTMLSelectElement).value as 'rechteck' | 't' })}>
               <option value="rechteck" ?selected=${!t}>${msg('Rechteck / Trapez')}</option>
               <option value="t" ?selected=${t}>${msg('Plattenbalken (T)')}</option>
            </select>
         </p>
         <div class="zeile">
            <table>
               ${t ? html`
                  ${feld('b_f', 'bf', 'cm')}
                  ${feld('h_f', 'hf', 'cm')}
                  ${feld(msg('Teilungen Platte'), 'nf', '', true)}` : ''}
               ${feld(t ? msg('b_w oben') : msg('b oben'), 'b_o', 'cm')}
               ${feld(t ? msg('b_w unten') : msg('b unten'), 'b_u', 'cm')}
               ${feld(msg('h gesamt'), 'h', 'cm')}
               ${feld(t ? msg('Teilungen Steg') : msg('Teilungen'), 'n', '', true)}
            </table>
            ${fehler === '' ? querschnitt_svg(Z, 320, 220, null, masse) : html`<p class="fehler">${fehler}</p>`}
         </div>
         <sl-button size="small" ?disabled=${fehler !== ''} @click=${() => this.tabelle_schreiben(vorlage_zeilen(this.vorlage), true)}>
            ${msg('in die Tabelle übernehmen')}</sl-button>
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   private beton_auswahl() {
      // Klassen der gewählten Norm; eine gespeicherte Klasse aus einer anderen Norm bleibt als eigener Eintrag sichtbar
      const norm = aktive_norm();
      const fremd = this.q.klasse !== '' && !norm.beton.some((k) => k.name === this.q.klasse);
      const nl = this.q.beton_nl;
      const f = (x: number, n = 1) => x.toFixed(n);
      return html`<div class="kasten">
         <p class="titel">${msg('Beton')} <span class="hinweis">(${norm.name})</span></p>
         <p>${msg('Festigkeitsklasse')}:
            <select @change=${(e: Event) => {
               const k = norm.beton.find((k) => k.name === (e.target as HTMLSelectElement).value);
               if (k) this.setze({ klasse: k.name, norm: norm.id, Ecm: k.Ecm, beton_nl: { ...k } });
               else if ((e.target as HTMLSelectElement).value === '') this.setze({ klasse: '', beton_nl: null });
            }}>
               <option value="" ?selected=${this.q.klasse === ''}>${msg('frei')}</option>
               ${fremd ? html`<option value=${this.q.klasse} selected>${this.q.klasse} (${this.q.norm ?? ''})</option>` : ''}
               ${norm.beton.map((k) => html`<option value=${k.name} ?selected=${this.q.klasse === k.name}>${k.name}</option>`)}
            </select>
            E<sub>cm</sub>: <input type="number" step="any" .value=${String(this.q.Ecm)} @change=${(e: Event) => this.setze({ Ecm: this.zahl(e), klasse: '', beton_nl: null })} /> MN/m²
         </p>
         ${nl ? html`<details><summary class="hinweis">${msg('Werte für die nichtlineare Rechnung (später)')}</summary>
            <p class="hinweis">f<sub>ck</sub> = ${f(nl.fck)}, f<sub>cm</sub> = ${f(nl.fcm)}, f<sub>ctm</sub> = ${f(nl.fctm, 2)} MN/m²,
               ε<sub>c1</sub> = ${f(nl.eps_c1, 2)} ‰, ε<sub>cu1</sub> = ${f(nl.eps_cu1, 2)} ‰</p></details>` : ''}
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const fehler = polygon_pruefen(this.q.zeilen);
      const w = fehler === '' ? brutto_werte(this.q.zeilen) : null;
      const r = (v: number, n = 1) => v.toFixed(n);
      const achse = w ? (this.q.offset === null ? w.zs : this.q.offset) : null;
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Schichtenquerschnitt')}</h2>
         <p>${msg('Name')}: <input class="name" .value=${this.q.name} @input=${(e: Event) => { this.setze({ name: (e.target as HTMLInputElement).value }); this.name_fehler = ''; }} />
            <span class="fehler">${this.name_fehler}</span></p>

         <p><sl-button size="small" @click=${() => (this.generator_offen = !this.generator_offen)}>
            ${this.generator_offen ? '▾' : '▸'} ${msg('Querschnitt erzeugen')}</sl-button></p>
         ${this.generator_offen ? this.generator() : ''}

         <div class="zeile">
            <dr-tabelle id="id_sq_tabelle" nzeilen="2" nspalten="2"
               columns='["No", "b [cm]", "z̄ [cm]"]' typs='["-", "number", "number"]' colwidth='["3","6","6"]'
               allow_delete_row allow_insert_row
               @rows-changed=${() => this.tabelle_lesen()} @input=${() => this.tabelle_lesen()}
               @zelle-geaendert=${() => this.tabelle_lesen()}></dr-tabelle>
            ${w ? querschnitt_svg(this.q.zeilen, 160, 200, achse) : ''}
         </div>
         <p class="fehler">${fehler}</p>
         <p class="hinweis">${msg('Zeilen von oben nach unten, z̄ ab Oberkante. Zwischen zwei Zeilen ändert sich die Breite linear, ein Sprung sind zwei Zeilen mit gleichem z̄. Die Zeilen sind zugleich die Schichtgrenzen.')}</p>

         ${this.beton_auswahl()}
         <p>${msg('Wichte')}: <input type="number" step="any" .value=${String(this.q.wichte)} @change=${(e: Event) => this.setze({ wichte: this.zahl(e) })} /> kN/m³</p>
         <p title=${msg('Abstand der Bezugsachse (Systemlinie) von der Oberkante. Leer: ideelle Schwerachse, aus Beton und durchgehender Bewehrung berechnet.')}>
            offset: <input type="number" step="any" placeholder=${msg('leer')} .value=${this.q.offset === null ? '' : String(this.q.offset)}
               @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); this.setze({ offset: v === '' ? null : this.zahl(e) }); }} /> cm
         </p>
         ${w ? html`<p>${msg('Brutto')}: h = ${r(w.h)} cm, A = ${r(w.A)} cm², z<sub>s</sub> = ${r(w.zs, 2)} cm, I = ${r(w.I, 0)} cm⁴,
            ${this.q.zeilen.length - 1} ${msg('Schichten')}</p>` : ''}

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
