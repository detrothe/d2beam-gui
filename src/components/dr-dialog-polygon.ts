// Dialog Polygon: Querschnittsart „Polygon“ des normalen Querschnitts (dr-dialog-rechteckquerschnitt)
// Aufruf: const erg = await el.oeffnen(zeilen, schubfaktor)  → Zeilen und Schubfaktor oder null (Abbruch)
//
// Eingabe wie beim Schichtenquerschnitt: Zeilen (b, z̄) von oben nach unten. d2beam bestimmt daraus nur A, I, z_so, h und auf
// Wunsch den Schubfaktor, gerechnet wird danach wie mit jedem anderen linear-elastischen Querschnitt.

import { LitElement, PropertyValues, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { TPolygonZeile, brutto_werte, polygon_pruefen, schichtquerschnitte, schubfaktor_polygon } from '../pages/schichtquerschnitt';
import { draw_querschnitt, grafik_zeilen } from '../pages/querschnitt_grafik';
import { myFormat } from '../pages/utility';

export interface TPolygonErgebnis {
   zeilen: TPolygonZeile[];
   schubfaktor: number | null;      // null = Schubfaktor des Querschnitts nicht ändern
}

@localized()
@customElement('dr-dialog-polygon')
export class drDialogPolygon extends LitElement {
   @state() private zeilen: TPolygonZeile[] = [];
   @state() private schubfaktor_neu: number | null = null;
   private schubfaktor_alt = 0.0;
   private fertig: ((e: TPolygonErgebnis | null) => void) | null = null;

   static styles = css`
      h2, p { color: inherit; }
      button, select { font-size: 1rem; border-radius: 4px; border-width: 1px; padding: 0.4rem; }
      @media (prefers-color-scheme: dark) {
         button, select { border-color: #43434a; color: #b6b6be; background-color: #1a1a1e; }
      }
      @media (prefers-color-scheme: light) {
         button, select { border-color: #303030; color: #444; }
      }

      dialog:not([open]) { display: none; }
      dialog[open] {
         width: 40rem; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-sizing: border-box;
         background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
         border: thin solid #e7c157; border-radius: 0.375rem; font-size: 1rem;
      }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }

      .grafik { width: 20rem; max-width: 100%; box-sizing: border-box; border-radius: 0.375rem; background: #fff; padding: 4px; color: black; }
      .zeile { display: flex; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
      .mitte { align-items: center; gap: 0.5rem; }
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; font-weight: normal; }
   `;

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_polygon_tabelle'); }

   //----------------------------------------------------------------------------------------------
   oeffnen(zeilen: TPolygonZeile[], schubfaktor: number): Promise<TPolygonErgebnis | null> {
      this.schubfaktor_alt = schubfaktor;
      this.schubfaktor_neu = null;
      this.tabelle_schreiben(zeilen, false);
      this.tabelle?.clear_undo?.();
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok) {
         this.tabelle_lesen();
         if (polygon_pruefen(this.zeilen) !== '') return;
      }
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      let ergebnis: TPolygonErgebnis | null = null;
      if (ok) {
         // z̄ zählt ab Oberkante: beginnt die Eingabe nicht bei 0, wird sie verschoben
         const z0 = this.zeilen[0].z;
         const zeilen: TPolygonZeile[] = [];
         for (const zeile of this.zeilen) zeilen.push({ b: zeile.b, z: zeile.z - z0 });
         ergebnis = { zeilen, schubfaktor: this.schubfaktor_neu };
      }
      this.fertig?.(ergebnis);
      this.fertig = null;
   }

   //----------------------------------------------------------------------------------------------
   private tabelle_schreiben(zeilen: TPolygonZeile[], mit_undo: boolean) {
      // mit_undo: bisherigen Inhalt in den Rückgängig-Speicher der Tabelle
      const t = this.tabelle;
      if (!t) return;
      const alt: string[][] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) alt.push([t.get_wert(i, 1), t.get_wert(i, 2)]);
      t.setAttribute('nzeilen', String(zeilen.length));   // andere Zeilenzahl löscht den Rückgängig-Speicher
      for (let i = 0; i < zeilen.length; i++) {
         t.set_wert(i + 1, 1, zeilen[i].b);
         t.set_wert(i + 1, 2, zeilen[i].z);
      }
      if (mit_undo) {
         t.undoStack.push(alt);
         t.redoStack = [];
      }
      t.update_undo_bar?.();
      this.zeilen = zeilen.map((z) => ({ ...z }));
   }

   private tabelle_lesen() {
      // leere Zellen werden NaN und von polygon_pruefen gemeldet
      const t = this.tabelle;
      if (!t) return;
      const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '.')));
      const zeilen: TPolygonZeile[] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) zeilen.push({ b: zahl(t.get_wert(i, 1)), z: zahl(t.get_wert(i, 2)) });
      this.zeilen = zeilen;
      // ein übernommener Schubfaktor gehört zum alten Polygon: neu berechnen
      if (this.schubfaktor_neu !== null) this.schubfaktor_uebernehmen();
   }

   //----------------------------------------------------------------------------------------------
   private schichtquerschnitt_uebernehmen() {
      // einmalige Kopie der Zeilen (bei einer Voute vom Stabanfang), keine Verknüpfung
      const name = (this.shadowRoot?.getElementById('id_vorhandene') as HTMLSelectElement).value;
      const q = schichtquerschnitte.find((s) => s.name === name);
      if (!q) return;
      this.tabelle_schreiben(q.zeilen, true);
      if (this.schubfaktor_neu !== null) this.schubfaktor_uebernehmen();
   }

   private schubfaktor_uebernehmen() {
      if (polygon_pruefen(this.zeilen) !== '') {
         this.schubfaktor_neu = null;
         return;
      }
      const wert = schubfaktor_polygon(this.zeilen);
      if (wert > 0) this.schubfaktor_neu = Number(wert.toFixed(4));
      else this.schubfaktor_neu = null;
   }

   //----------------------------------------------------------------------------------------------
   updated(_p: PropertyValues) {
      // Grafik nach jedem Rendern neu zeichnen (two.js, nicht von Lit verwaltet)
      const div = this.shadowRoot?.getElementById('id_polygon_grafik');
      if (div && polygon_pruefen(this.zeilen) === '') draw_querschnitt(div, grafik_zeilen(this.zeilen, undefined, null));
   }

   //----------------------------------------------------------------------------------------------
   private uebernahme() {
      if (schichtquerschnitte.length === 0) return '';
      return html`<p class="zeile mitte">${msg('Zeilen übernehmen aus:')}
         <select id="id_vorhandene">${schichtquerschnitte.map((q) => html`<option value=${q.name}>${q.name}</option>`)}</select>
         <sl-button id="id_zeilen_uebernehmen" @click=${this.schichtquerschnitt_uebernehmen}>${msg('übernehmen')}</sl-button></p>`;
   }

   private werte() {
      const w = brutto_werte(this.zeilen);
      const kappa = schubfaktor_polygon(this.zeilen);
      let text = msg('nicht berechenbar, weil die Breite im Inneren null ist');
      if (kappa > 0) text = myFormat(kappa, 1, 4);
      let gilt = this.schubfaktor_alt;
      if (this.schubfaktor_neu !== null) gilt = this.schubfaktor_neu;
      return html`<p>h = ${myFormat(w.h, 0, 2)} cm, A = ${myFormat(w.A, 0, 2)} cm², I<sub>y</sub> = ${myFormat(w.I, 0, 1)} cm⁴,
            z<sub>so</sub> = ${myFormat(w.zs - this.zeilen[0].z, 0, 2)} cm</p>
         <p class="zeile mitte">${msg('Schubfaktor aus dem Polygon:')} ${text}
            <sl-button id="id_schubfaktor_uebernehmen" ?disabled=${!(kappa > 0)} @click=${this.schubfaktor_uebernehmen}>${msg('übernehmen')}</sl-button></p>
         <p class="hinweis">${msg('Im Querschnitt gilt mit ok der Schubfaktor')} <b id="id_schubfaktor_gilt">${myFormat(gilt, 1, 4)}</b>.
            ${msg('0 heißt schubstarr.')}</p>`;
   }

   render() {
      const fehler = polygon_pruefen(this.zeilen);
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Polygon')}</h2>
         ${this.uebernahme()}
         <div class="zeile">
            <dr-tabelle id="id_polygon_tabelle" nzeilen="2" nspalten="2"
               columns='["No", "b [cm]", "z̄ [cm]"]' typs='["-", "number", "number"]' colwidth='["3","5","5"]'
               allow_delete_row allow_insert_row
               @rows-changed=${() => this.tabelle_lesen()} @input=${() => this.tabelle_lesen()}
               @zelle-geaendert=${() => this.tabelle_lesen()}></dr-tabelle>
            ${fehler === '' ? html`<div id="id_polygon_grafik" class="grafik"></div>` : ''}
         </div>
         <p class="fehler">${fehler}</p>
         <p class="hinweis">${msg('Symmetrischer Querschnitt, Zeilen von oben nach unten, z̄ ab Oberkante. Zwischen zwei Zeilen ändert sich die Breite linear, ein Sprung sind zwei Zeilen mit gleichem z̄. d2beam bestimmt daraus nur die Querschnittswerte, das Material bleibt linear-elastisch.')}</p>
         ${fehler === '' ? this.werte() : ''}
         <sl-button id="id_polygon_ok" @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button id="id_polygon_abbruch" @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
