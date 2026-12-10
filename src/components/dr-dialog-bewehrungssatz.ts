// Dialog Bewehrungssatz (Entwurf schichtenstab_entwurf.md, Abschnitt „Bewehrungssätze“)
// Aufruf: const b = await el.oeffnen(vorhanden | null, name_neu)  → geänderter Satz oder null (Abbruch)
//
// Lagen in einer dr-tabelle: n, Ø [mm], A_s [cm²], z̄ [cm]. Sind n und Ø eingetragen, wird A_s daraus berechnet.

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { TBewehrungssatz, TBewehrungsLage, as_aus_n_d, bewehrungssatz_pruefen } from '../pages/schichtquerschnitt';

const SORTEN: [string, number][] = [['B500A', 200000], ['B500B', 200000]];

export function bewehrungssatz_standard(name: string): TBewehrungssatz {
   return { name, sorte: 'B500B', Es: 200000, lagen: [{ n: 4, d: 20, As: as_aus_n_d(4, 20), z: 55 }] };
}

@localized()
@customElement('dr-dialog-bewehrungssatz')
export class drDialogBewehrungssatz extends LitElement {
   @state() b: TBewehrungssatz = bewehrungssatz_standard('B 1');
   @state() name_fehler = '';
   private fertig: ((b: TBewehrungssatz | null) => void) | null = null;
   private name_pruefen: (name: string) => boolean = () => true;

   // wie die anderen Dialoge: Größen in rem, gerundete Ecken, Farben aus den Variablen
   static styles = css`
      h2, p { color: inherit; }
      input, label { font-size: 1rem; }
      input { width: 6rem; padding: 0.2rem; border-radius: 4px; border: 1px solid #888; }
      input.name { width: 12rem; }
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
         width: 34rem; max-width: 95vw; max-height: 90vh; overflow-y: auto;
         background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
         border: thin solid #e7c157; border-radius: 0.375rem; font-size: 1rem;
      }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; }
   `;

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_bw_tabelle'); }

   //----------------------------------------------------------------------------------------------
   oeffnen(vorhanden: TBewehrungssatz | null, name_neu: string, name_pruefen: (name: string) => boolean): Promise<TBewehrungssatz | null> {
      this.b = vorhanden ? structuredClone(vorhanden) : bewehrungssatz_standard(name_neu);
      this.name_pruefen = name_pruefen;
      this.name_fehler = '';
      const t = this.tabelle;
      t.setAttribute('nzeilen', String(this.b.lagen.length));
      const s = (v: number | null) => (v === null ? '' : String(Math.round(v * 1e4) / 1e4));
      this.b.lagen.forEach((l, i) => { t.set_wert(i + 1, 1, s(l.n)); t.set_wert(i + 1, 2, s(l.d)); t.set_wert(i + 1, 3, s(l.As)); t.set_wert(i + 1, 4, s(l.z)); });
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
         lagen.push({ n, d, As, z: zahl(t.get_wert(i, 4)) ?? NaN });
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
   render() {
      const fehler = bewehrungssatz_pruefen(this.b);
      const summe = this.b.lagen.reduce((s, l) => s + (l.As > 0 ? l.As : 0), 0);
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Bewehrungssatz')}</h2>
         <p>${msg('Name')}: <input class="name" .value=${this.b.name}
            @input=${(e: Event) => { this.b = { ...this.b, name: (e.target as HTMLInputElement).value }; this.name_fehler = ''; }} />
            <span class="fehler">${this.name_fehler}</span></p>

         <p>${msg('Stahlsorte')}:
            <select @change=${(e: Event) => { const s = SORTEN.find((s) => s[0] === (e.target as HTMLSelectElement).value); this.b = { ...this.b, ...(s ? { sorte: s[0], Es: s[1] } : { sorte: '' }) }; }}>
               <option value="" ?selected=${this.b.sorte === ''}>${msg('frei')}</option>
               ${SORTEN.map((s) => html`<option value=${s[0]} ?selected=${this.b.sorte === s[0]}>${s[0]}</option>`)}
            </select>
            E<sub>s</sub>: <input type="number" step="any" .value=${String(this.b.Es)}
               @change=${(e: Event) => (this.b = { ...this.b, Es: Number((e.target as HTMLInputElement).value.replace(/,/g, '.')), sorte: '' })} /> MN/m²
         </p>

         <dr-tabelle id="id_bw_tabelle" nzeilen="1" nspalten="4"
            columns='["No", "n", "Ø [mm]", "A<sub>s</sub> [cm²]", "z̄ [cm]"]' typs='["-", "number", "number", "number", "number"]'
            colwidth='["3","4","5","6","6"]' allow_delete_row allow_insert_row
            @rows-changed=${() => this.tabelle_lesen()} @input=${this.input_geaendert}
            @zelle-geaendert=${this.zelle_geaendert}></dr-tabelle>

         <p>${msg('Summe')} A<sub>s</sub> = ${summe.toFixed(2)} cm²</p>
         <p class="fehler">${fehler}</p>
         <p class="hinweis">${msg('Je Zeile eine Lage. Mit n und Ø wird A_s berechnet, sonst A_s direkt eingeben. z̄ ist der Abstand der Lage von der Oberkante des Querschnitts. Der Bewehrungssatz kennt den Querschnitt nicht und kann an verschiedenen Stäben liegen.')}</p>

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
