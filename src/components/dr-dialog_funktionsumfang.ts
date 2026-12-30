import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { haken_css, schmal_css } from '../styles/dialog-css';
import { alertdialog } from '../pages/confirm_dialog';
import { baustein_text, stufe_text, umfang_meldung, umfang_waehlen } from '../pages/umfang';
import { BAUSTEINE, STUFEN, alle_funktionen, auswahl_ergaenzen, baustein_entfernen, braucht_kombinationen, umfang_gewaehlt, type TBaustein, type TStufe } from '../pages/umfang_zustand';

// Dialog „Funktionsumfang“: eine Stufe und beliebig viele Bausteine. Bestimmt nur, was die Oberfläche zeigt.
// Aufruf aus dem Willkommensdialog, dem Tab Haupt und dem Tab ꔷꔷꔷ.

@localized()
@customElement('dr-dialog_funktionsumfang')
export class drDialogFunktionsumfang extends LitElement {
   @state() private stufe: TStufe = 'C';
   @state() private bausteine: TBaustein[] = [];

   static get styles() {
      return [
         css`
            p,
            h2 {
               color: inherit;
            }

            h2 {
               margin-top: 0;
            }

            fieldset {
               margin: 1rem 0;
               padding: 0.3rem 0.8rem 0.8rem 0.8rem;
               border: thin solid rgb(128 128 128 / 0.5);
               border-radius: 4px;
            }

            legend {
               padding: 0 0.4rem;
               font-weight: bold;
            }

            label.stufe {
               display: flex;
               align-items: center;
               gap: 0.6rem;
               margin-top: 0.6rem;
               cursor: pointer;
            }

            label.stufe input {
               flex: 0 0 auto;
               width: 1.2rem;
               height: 1.2rem;
               margin: 0;
            }

            sl-checkbox {
               display: block;
               margin-top: 0.6rem;
            }

            .hinweis {
               font-size: 0.875rem;
            }

            .knoepfe {
               display: flex;
               flex-wrap: wrap;
               gap: 0.5rem;
            }

            dialog:not([open]) {
               display: none;
            }

            dialog[open] {
               box-sizing: border-box;
               width: 34rem;
               max-width: 95vw;
               max-height: 90vh;
               overflow-y: auto;
               background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
               border: thin solid #e7c157;
               border-radius: 0.375rem;
               font-size: 1rem;
            }

            dialog::backdrop {
               background: hsl(201 50% 40% /0.5);
            }
         `,
         haken_css,
         schmal_css,
      ];
   }

   //----------------------------------------------------------------------------------------------
   private _dialog(): HTMLDialogElement {
      return this.shadowRoot!.getElementById('dialog_funktionsumfang') as HTMLDialogElement;
   }

   //----------------------------------------------------------------------------------------------
   oeffnen() {
      this.stufe = umfang_gewaehlt.stufe;
      this.bausteine = [...umfang_gewaehlt.bausteine];
      this._dialog().showModal();
   }

   //----------------------------------------------------------------------------------------------
   private _stufe_gewaehlt(stufe: TStufe) {
      this.stufe = stufe;
      // Stufe A hat keine Kombinationen: Bausteine, die sie brauchen, entfallen
      if (stufe === 'A') {
         for (const baustein of BAUSTEINE) {
            if (braucht_kombinationen(baustein)) this.bausteine = baustein_entfernen(this.bausteine, baustein);
         }
      }
   }

   //----------------------------------------------------------------------------------------------
   private _baustein_gewaehlt(baustein: TBaustein, ev: Event) {
      const an = (ev.target as HTMLInputElement).checked;
      if (an) {
         const umfang = auswahl_ergaenzen({ stufe: this.stufe, bausteine: [...this.bausteine, baustein] });
         this.stufe = umfang.stufe;
         this.bausteine = umfang.bausteine;
      } else {
         this.bausteine = baustein_entfernen(this.bausteine, baustein);
      }
   }

   //----------------------------------------------------------------------------------------------
   private _alles() {
      const alles = alle_funktionen();
      this.stufe = alles.stufe;
      this.bausteine = alles.bausteine;
   }

   //----------------------------------------------------------------------------------------------
   private _ok() {
      this._dialog().close('ok');
      const zeilen = umfang_waehlen({ stufe: this.stufe, bausteine: this.bausteine });
      if (zeilen.length > 0) alertdialog('ok', umfang_meldung(zeilen));
   }

   //----------------------------------------------------------------------------------------------
   private _abbruch() {
      this._dialog().close('cancel');
   }

   //----------------------------------------------------------------------------------------------
   private _render_baustein(baustein: TBaustein) {
      let text = baustein_text(baustein);
      if (braucht_kombinationen(baustein)) text += ' *';
      if (baustein === 'schicht') text += ' **';
      return html`<sl-checkbox id=${'id_baustein_' + baustein} .checked=${this.bausteine.includes(baustein)}
         @sl-change=${(ev: Event) => this._baustein_gewaehlt(baustein, ev)}>${text}</sl-checkbox>`;
   }

   render() {
      return html`<dialog id="dialog_funktionsumfang">
         <h2>${msg('Funktionsumfang')}</h2>
         <p>${msg('Wähle, was du brauchst. Alles andere wird ausgeblendet. Die Auswahl ändert nur die Anzeige, nicht die Berechnung, und du kannst sie jederzeit ändern.')}</p>

         <fieldset>
            <legend>${msg('Berechnung')}</legend>
            ${STUFEN.map((stufe) => html`<label class="stufe">
               <input type="radio" name="stufe" id=${'id_stufe_' + stufe} .checked=${this.stufe === stufe} @change=${() => this._stufe_gewaehlt(stufe)} />
               ${stufe_text(stufe)}</label>`)}
         </fieldset>

         <fieldset>
            <legend>${msg('zusätzlich')}</legend>
            ${BAUSTEINE.map((baustein) => this._render_baustein(baustein))}
            <p class="hinweis">* ${msg('schaltet die Kombinationen mit ein')}<br />
               ** ${msg('schaltet Bewehrung und Material nichtlinear mit ein')}</p>
         </fieldset>

         <p class="hinweis">${msg('Federn am Lager, Temperatur, Spannschloss und Stützensenkung sind immer dabei.')}</p>

         <div class="knoepfe">
            <sl-button id="id_umfang_ok" variant="primary" @click=${this._ok}>${msg('ok')}</sl-button>
            <sl-button id="id_umfang_abbruch" @click=${this._abbruch}>${msg('Abbrechen')}</sl-button>
            <sl-button id="id_umfang_alles" @click=${this._alles}>${msg('alle Funktionen wählen')}</sl-button>
         </div>
      </dialog>`;
   }
}

//------------------------------------------------------------------------------------------------
export function funktionsumfang_waehlen() {
   //---------------------------------------------------------------------------------------------
   const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_dialog_funktionsumfang') as drDialogFunktionsumfang | null;
   el?.oeffnen();
}
