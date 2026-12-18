import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { SlRadioGroup } from '@shoelace-style/shoelace';
import { schichtquerschnitte } from '../pages/schichtquerschnitt';

// Vordialog beim Editieren selektierter Stäbe (Seitenmenü): was soll für alle selektierten Stäbe geändert werden?
//   0 = nur FE-Elementteilung, 1 = nur Querschnitt, 2 = alles (danach Dialog Stab-Eigenschaften),
//   3 = nur Gelenke und Federn (danach Dialog Stab-Eigenschaften), 4 = Federkennlinie A durch B ersetzen,
//   5 = Stabvorverformung über alle Stäbe als Strang (danach Dialog Elementlast, Stabvorverformung),
//   6 = Spannglied über alle Stäbe (Schichtenstab, danach Dialog Spannglied)

@localized()
@customElement('dr-dialog_edit_selected_staebe')
export class drDialogEdit_selected_staebe extends LitElement {
   @state() private option = '0';
   @state() private nStaebe = 0;
   @state() private mitTeilung = true;   // Fachwerk: Elementteilung ohne Bedeutung, Option ausblenden
   @state() private nKennlinien = 0;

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
            ${this.mitTeilung ? html`<sl-radio value="3">${msg('nur Gelenke und Federn')}</sl-radio>` : ''}
            ${this.mitTeilung && this.nKennlinien > 0 ? html`<sl-radio value="4">${msg('Federkennlinie austauschen')}</sl-radio>` : ''}
            ${this.mitTeilung ? html`<sl-radio value="5">${msg('Stabvorverformung über alle (Strang)')}</sl-radio>` : ''}
            ${this.mitTeilung && schichtquerschnitte.length > 0 ? html`<sl-radio value="6">${msg('Spannglied anlegen (Strang, Schichtenstab)')}</sl-radio>` : ''}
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

         <p class="hinweis" ?hidden=${this.option !== '3'}>
            ${msg('Im folgenden Dialog werden nur die Gelenke und Federn für alle selektierten Stäbe übernommen. Vorbelegt ist er mit den Werten des ersten selektierten Stabes.')}
         </p>

         <p class="hinweis" ?hidden=${this.option !== '5'}>
            ${msg('Die Stäbe müssen lückenlos auf einer Geraden liegen. Im folgenden Dialog gibst du die Vorverformung für den ganzen Strang ein (Anfang, Stich bzw. Mitte, Ende). Jeder Stab bekommt sein Stück der Parabel als Stabvorverformung mit drei Ordinaten. Anfang und Richtung des Strangs folgen der Richtung der meisten Stäbe. Vorhandene Stabvorverformungen der Stäbe im gewählten Lastfall werden ersetzt.')}
         </p>

         <p class="hinweis" ?hidden=${this.option !== '6'}>
            ${msg('Die Schichtenstäbe müssen lückenlos auf einer Geraden liegen und in dieselbe Richtung laufen. Im folgenden Dialog gibst du den Verlauf des Spannglieds über die ganze Länge ein; beim Rechnen bekommt jeder Stab sein Stück. Die Vorspannung selbst ist danach eine Elementlast (Vorspannung) auf den Stäben.')}
         </p>

         <div ?hidden=${this.option !== '4'}>
            <p class="hinweis">${msg('An allen selektierten Stäben wird jede Verwendung der ersten Kennlinie durch die zweite ersetzt.')}</p>
            <p>${msg('ersetze')} <select id="id_feder_alt"></select></p>
            <p>${msg('durch')} <select id="id_feder_neu"></select></p>
         </div>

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
   async init(nStaebe: number, mitTeilung: boolean, nTeil: number, querschnitte: string[], querschnitt: string, kennlinien: string[] = []) {
      this.nStaebe = nStaebe;
      this.mitTeilung = mitTeilung;
      this.nKennlinien = kennlinien.length;
      if (!mitTeilung && (this.option === '0' || this.option === '3' || this.option === '5' || this.option === '6')) this.option = '1';
      if (this.option === '6' && schichtquerschnitte.length === 0) this.option = '1';
      if (this.option === '4' && (kennlinien.length === 0 || !mitTeilung)) this.option = '1';
      await this.updateComplete;

      const alt = this.shadowRoot?.getElementById('id_feder_alt') as HTMLSelectElement;
      alt.replaceChildren(...kennlinien.map((name) => new Option(name, name)));
      const neu = this.shadowRoot?.getElementById('id_feder_neu') as HTMLSelectElement;
      neu.replaceChildren(...kennlinien.map((name) => new Option(name, name)));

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

   get_federtausch(): { alt: string; neu: string } {
      return {
         alt: (this.shadowRoot?.getElementById('id_feder_alt') as HTMLSelectElement).value,
         neu: (this.shadowRoot?.getElementById('id_feder_neu') as HTMLSelectElement).value,
      };
   }

   get_querschnitt(): string {
      return (this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement).value;
   }

   show() {
      this._dialog().showModal();
   }
}
