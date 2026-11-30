import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { SlRadioGroup } from '@shoelace-style/shoelace';

// Vordialog beim Editieren selektierter Stäbe (Seitenmenü): was soll für alle selektierten Stäbe geändert werden?
//   0 = nur FE-Elementteilung, 1 = nur Querschnitt, 2 = alles (danach Dialog Stab-Eigenschaften)

@localized()
@customElement('dr-dialog_edit_selected_staebe')
export class drDialogEdit_selected_staebe extends LitElement {
   @state() private option = '0';
   @state() private nStaebe = 0;
   @state() private mitTeilung = true;   // Fachwerk: Elementteilung ohne Bedeutung, Option ausblenden

   static get styles() {
      return css`
         input,
         select {
            font-size: 1rem;
         }

         input {
            width: 5rem;
         }

         select {
            border-radius: 4px;
            border-width: 1px;
            padding: 0.3rem;
            max-width: 100%;
         }

         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         input[type='number'] {
            -moz-appearance: textfield;
         }

         sl-radio::part(label),
         sl-radio-group::part(form-control-label) {
            color: inherit;
         }

         .hinweis {
            font-size: 0.875rem;
         }

         dialog:not([open]) {
            display: none;
         }

         dialog[open] {
            width: 19rem;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }
      `;
   }

   render() {
      return html` <dialog id="dialog_edit_selected_staebe">
         <h2>${msg('Selektierte Stäbe editieren')}</h2>
         <p>${msg(str`Anzahl selektierter Stäbe: ${this.nStaebe}`)}</p>

         <sl-radio-group id="id_option" label=${msg('Was soll geändert werden?')} value=${this.option} @sl-change=${this._handleChange}>
            ${this.mitTeilung ? html`<sl-radio value="0">${msg('nur FE-Elementteilung')}</sl-radio>` : ''}
            <sl-radio value="1">${msg('nur Querschnitt')}</sl-radio>
            <sl-radio value="2">${msg('alle Stab-Eigenschaften')}</sl-radio>
         </sl-radio-group>

         <p ?hidden=${this.option !== '0'}>
            ${msg('Anzahl Elemente:')}
            <input type="number" step="1" min="1" id="id_nteil" pattern="[0-9]*" value="1" />
         </p>

         <p ?hidden=${this.option !== '1'}>
            <select id="id_querschnitt"></select>
         </p>

         <p class="hinweis" ?hidden=${this.option !== '2'}>
            ${msg('Im folgenden Dialog werden alle Werte (Querschnitt, Art des Stabes, Gelenke, starre Enden, Bettung, Teilung) für alle selektierten Stäbe übernommen. Vorbelegt ist er mit den Werten des ersten selektierten Stabes.')}
         </p>

         <form method="dialog">
            <sl-button value="ok" @click=${this._dialog_ok}>${msg('ok')}</sl-button>
            <sl-button value="cancel" @click=${this._dialog_abbruch}>${msg('Abbrechen')}</sl-button>
         </form>
      </dialog>`;
   }

   private _dialog(): HTMLDialogElement {
      return this.shadowRoot?.getElementById('dialog_edit_selected_staebe') as HTMLDialogElement;
   }

   _dialog_ok() {
      this._dialog().close('ok');
   }

   _dialog_abbruch() {
      this._dialog().close('cancel');
   }

   _handleChange() {
      this.option = (this.shadowRoot?.getElementById('id_option') as SlRadioGroup).value;
   }

   /** vor showModal aufrufen */
   async init(nStaebe: number, mitTeilung: boolean, nTeil: number, querschnitte: string[], querschnitt: string) {
      this.nStaebe = nStaebe;
      this.mitTeilung = mitTeilung;
      if (!mitTeilung && this.option === '0') this.option = '1';
      await this.updateComplete;

      (this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value = String(nTeil);

      const sel = this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement;
      sel.replaceChildren(...querschnitte.map((name) => new Option(name, name)));
      sel.value = querschnitt;
   }

   get_option(): number {
      return Number(this.option);
   }

   /** Anzahl FE-Elemente, ganze Zahl >= 1; null bei ungültiger Eingabe */
   get_nteil(): number | null {
      const wert = Number((this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value.replace(/,/g, '.'));
      if (!Number.isInteger(wert) || wert < 1) return null;
      return wert;
   }

   get_querschnitt(): string {
      return (this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement).value;
   }

   show() {
      this._dialog().showModal();
   }
}
