// Dialog Schichtenquerschnitt (Entwurf schichtenstab_entwurf.md, Abschnitte „Schichtenquerschnitt“, „Materialwerte“)
// Aufruf: const q = await el.oeffnen(vorhanden | null)  → geänderter Querschnitt oder null (Abbruch)

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { TSchichtQuerschnitt, TPolygonZeile, brutto_werte, polygon_pruefen } from '../pages/schichtquerschnitt';

// E_cm nach EC 2, Tab. 3.1 [MN/m²]
const KLASSEN: [string, number][] = [
   ['C12/15', 27000], ['C16/20', 29000], ['C20/25', 30000], ['C25/30', 31000], ['C30/37', 33000],
   ['C35/45', 34000], ['C40/50', 35000], ['C45/55', 36000], ['C50/60', 37000],
];

export function schichtquerschnitt_standard(name: string): TSchichtQuerschnitt {
   return { name, zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: 33000, wichte: 25, klasse: 'C30/37', offset: null, dz_max: 2 };
}

@localized()
@customElement('dr-dialog-schichtquerschnitt')
export class drDialogSchichtQuerschnitt extends LitElement {
   @state() q: TSchichtQuerschnitt = schichtquerschnitt_standard('S 1');
   private fertig: ((q: TSchichtQuerschnitt | null) => void) | null = null;

   static styles = css`
      dialog[open] { width: 34rem; max-height: 90vh; overflow-y: auto; border: thin solid #e7c157; border-radius: 0.375rem;
         background: light-dark(var(--dialog-open-light, #fffbf0), var(--dialog-open-dark, #222)); }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }
      input { font-size: 0.95rem; width: 5rem; }
      input.name { width: 10rem; }
      td, th { padding: 2px 4px; text-align: center; }
      table { border-spacing: 0; background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
         color: var(--table_fg, black); border-radius: 5px; }
      .zeile { display: flex; gap: 1rem; align-items: flex-start; }
      .fehler { color: #c0392b; }
      button.klein { padding: 0 0.4rem; }
   `;

   //----------------------------------------------------------------------------------------------
   oeffnen(vorhanden: TSchichtQuerschnitt | null, name_neu = 'S 1'): Promise<TSchichtQuerschnitt | null> {
      this.q = vorhanden ? structuredClone(vorhanden) : schichtquerschnitt_standard(name_neu);
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok && polygon_pruefen(this.q.zeilen) !== '') return;
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      this.fertig?.(ok ? structuredClone(this.q) : null);
      this.fertig = null;
   }

   private setze(feld: Partial<TSchichtQuerschnitt>) { this.q = { ...this.q, ...feld }; }

   private zahl(ev: Event): number { return Number((ev.target as HTMLInputElement).value.replace(/,/g, '.')); }

   private zeile_setzen(i: number, feld: keyof TPolygonZeile, wert: number) {
      const zeilen = this.q.zeilen.map((z, k) => (k === i ? { ...z, [feld]: wert } : z));
      this.setze({ zeilen });
   }

   private zeile_einfuegen(i: number) {
      const zeilen = [...this.q.zeilen];
      zeilen.splice(i + 1, 0, { ...zeilen[i] });
      this.setze({ zeilen });
   }

   private zeile_loeschen(i: number) {
      if (this.q.zeilen.length <= 2) return;
      this.setze({ zeilen: this.q.zeilen.filter((_, k) => k !== i) });
   }

   //----------------------------------------------------------------------------------------------
   private skizze() {
      // symmetrisches Polygon, Schwerachse gestrichelt, Bezugsachse (offset) rot
      const Z = this.q.zeilen, B = 140, H = 180;
      const bmax = Math.max(1, ...Z.map((z) => z.b)), h = Math.max(1e-9, Z[Z.length - 1].z - Z[0].z);
      const f = Math.min((B - 10) / bmax, (H - 10) / h);
      const x = (b: number) => B / 2 + (b / 2) * f, y = (z: number) => 5 + (z - Z[0].z) * f;
      const pkt = [...Z.map((z) => `${x(z.b)},${y(z.z)}`), ...[...Z].reverse().map((z) => `${x(-z.b)},${y(z.z)}`)].join(' ');
      const w = brutto_werte(Z);
      const achse = this.q.offset === null ? w.zs : this.q.offset;
      return html`<svg width=${B} height=${H}>
         ${svg`<polygon points=${pkt} fill="#ccc" stroke="#333" />
         <line x1="0" x2=${B} y1=${y(w.zs)} y2=${y(w.zs)} stroke="#333" stroke-dasharray="4 3" />
         <line x1="0" x2=${B} y1=${y(achse)} y2=${y(achse)} stroke="#c0392b" />`}
      </svg>`;
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const fehler = polygon_pruefen(this.q.zeilen);
      const w = fehler === '' ? brutto_werte(this.q.zeilen) : null;
      const r = (v: number, n = 1) => v.toFixed(n);
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h3>${msg('Schichtenquerschnitt')}</h3>
         <p>${msg('Name')}: <input class="name" .value=${this.q.name} @input=${(e: Event) => this.setze({ name: (e.target as HTMLInputElement).value })} /></p>

         <div class="zeile">
            <table>
               <thead><tr><th></th><th>b [cm]</th><th title=${msg('Abstand von der Oberkante')}>z̄ [cm]</th><th></th></tr></thead>
               <tbody>
                  ${this.q.zeilen.map((z, i) => html`<tr>
                     <td>${i + 1}</td>
                     <td><input type="number" step="any" .value=${String(z.b)} @change=${(e: Event) => this.zeile_setzen(i, 'b', this.zahl(e))} /></td>
                     <td><input type="number" step="any" .value=${String(z.z)} @change=${(e: Event) => this.zeile_setzen(i, 'z', this.zahl(e))} /></td>
                     <td><button class="klein" title=${msg('Zeile darunter einfügen')} @click=${() => this.zeile_einfuegen(i)}>+</button>
                         <button class="klein" title=${msg('Zeile löschen')} @click=${() => this.zeile_loeschen(i)}>−</button></td>
                  </tr>`)}
               </tbody>
            </table>
            ${fehler === '' ? this.skizze() : ''}
         </div>
         <p class="fehler">${fehler}</p>
         <p style="font-size:0.85rem">${msg('Zeilen von oben nach unten. Zwischen zwei Zeilen ändert sich die Breite linear, ein Sprung sind zwei Zeilen mit gleichem z̄.')}</p>

         <p>${msg('Festigkeitsklasse')}:
            <select @change=${(e: Event) => { const k = KLASSEN.find((k) => k[0] === (e.target as HTMLSelectElement).value); this.setze(k ? { klasse: k[0], Ecm: k[1] } : { klasse: '' }); }}>
               <option value="" ?selected=${this.q.klasse === ''}>${msg('frei')}</option>
               ${KLASSEN.map((k) => html`<option value=${k[0]} ?selected=${this.q.klasse === k[0]}>${k[0]}</option>`)}
            </select>
            E<sub>cm</sub>: <input type="number" step="any" .value=${String(this.q.Ecm)} @change=${(e: Event) => this.setze({ Ecm: this.zahl(e), klasse: '' })} /> MN/m²
         </p>
         <p>${msg('Wichte')}: <input type="number" step="any" .value=${String(this.q.wichte)} @change=${(e: Event) => this.setze({ wichte: this.zahl(e) })} /> kN/m³</p>
         <p title=${msg('Abstand der Bezugsachse (Systemlinie) von der Oberkante. Leer: ideelle Schwerachse, aus Beton und durchgehender Bewehrung berechnet.')}>
            offset: <input type="number" step="any" placeholder=${msg('leer')} .value=${this.q.offset === null ? '' : String(this.q.offset)}
               @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); this.setze({ offset: v === '' ? null : this.zahl(e) }); }} /> cm
         </p>
         <p title=${msg('Für die Integration über die Höhe wird der Querschnitt in Schichten höchstens dieser Dicke geteilt. Bei linearem Material ohne Einfluss.')}>
            ${msg('größte Schichtdicke')}: <input type="number" step="any" min="0.1" .value=${String(this.q.dz_max)} @change=${(e: Event) => this.setze({ dz_max: Math.max(0.1, this.zahl(e)) })} /> cm
         </p>
         ${w ? html`<p>${msg('Brutto')}: h = ${r(w.h)} cm, A = ${r(w.A)} cm², z<sub>s</sub> = ${r(w.zs, 2)} cm, I = ${r(w.I, 0)} cm⁴</p>` : ''}

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
