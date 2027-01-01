// Eingabezeilen für die Parameter eines Antwortspektrums, gemeinsam für die Dialoge Antwortspektrum und Zeitverlauf
// (künstliches Beben).

import { css, html } from 'lit';

import type { TParameter } from '../pages/spektren/spektrum';

/** „a_g“ → a<sub>g</sub>, „γ_I“ → γ<sub>I</sub> (nur für Text aus dem Programm) */
export function mit_index(t: string) {
   const teile = t.split(/(_[A-Za-z0-9]+(?:,[A-Za-z0-9]+)?)/);
   return html`${teile.map((x) => x.startsWith('_') ? html`<sub>${x.slice(1)}</sub>` : x)}`;
}

/** für <option>, dort gehen keine Tiefstellungen: „a_g“ → „ag“ */
export function ohne_index(t: string) {
   return t.replace(/_/g, '');
}

/** Beschriftung links, Felder und Hinweise rechts untereinander; .feld: Eingabefeld und Platz für die Einheit */
export const zeilen_css = css`
   .zeile { display: grid; grid-template-columns: 11rem minmax(0, 1fr); align-items: center; gap: 0.2rem 0.6rem; margin: 0.4rem 0; }
   .zeile > * { grid-column: 2; }
   .zeile > label { grid-column: 1; overflow-wrap: anywhere; }
   .feld { display: grid; grid-template-columns: minmax(0, 1fr) 2.5rem; align-items: center; gap: 0.4rem; }
   .feld > input, .feld > select { width: 100%; min-width: 0; box-sizing: border-box; }
   .zeile > input, .zeile > select { width: calc(100% - 2.9rem); min-width: 0; box-sizing: border-box; }   /* so breit wie in .feld */
`;

/** Zeile für einen Parameter der Art 'zahl' oder 'auswahl' */
export function parameter_feld(par: TParameter, wert: string, setzen: (wert: string) => void) {
   const id = 'id_p_' + par.id;
   return html`<div class="zeile">
      <label for=${id}>${mit_index(par.text())}</label>
      <div class="feld">${par.art === 'auswahl'
         ? html`<select id=${id} @change=${(ev: Event) => setzen((ev.target as HTMLSelectElement).value)}>
               ${par.auswahl!.map((a) => html`<option value=${a.wert} .selected=${a.wert === wert}>${ohne_index(a.text())}</option>`)}
            </select>`
         : html`<input type="number" step="any" id=${id} .value=${String(wert)}
               @change=${(ev: Event) => setzen((ev.target as HTMLInputElement).value.replace(/,/g, '.').trim())} />`}
      <span>${par.einheit ?? ''}</span></div>
      ${par.hilfe ? html`<span class="grau">${mit_index(par.hilfe())}</span>` : ''}
   </div>`;
}
