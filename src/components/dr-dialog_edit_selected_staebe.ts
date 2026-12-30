import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { SlCheckbox, SlRadioGroup } from '@shoelace-style/shoelace';
import { querschnitt_auswahl_fuellen } from '../pages/querschnitt_auswahl';
import { baustein_sichtbar, stufe_sichtbar, teilung_waehlbar } from '../pages/umfang_zustand';

// Vordialog beim Editieren selektierter Stäbe (Seitenmenü): was soll für alle selektierten Stäbe geändert werden?
//   0 = nur FE-Elementteilung, 1 = nur Querschnitt, 2 = alles (danach Dialog Stab-Eigenschaften),
//   3 = nur Gelenke und Federn (danach Dialog Stab-Eigenschaften), 4 = Federkennlinie A durch B ersetzen,
//   5 = Stabvorverformung über alle Stäbe als Strang (danach Dialog Elementlast, Stabvorverformung),
//   6 = Spannglied über alle Stäbe (Timoshenko-Stab oder Schichtenquerschnitt, danach Dialog Spannglied), 7 = nur Bettung k_0 und Schubbettung k_1,
//   8 = Last fährt über die Stäbe (nur bei Einflusslinien)

@localized()
@customElement('dr-dialog_edit_selected_staebe')
export class drDialogEdit_selected_staebe extends LitElement {
   @state() private option = '0';
   @state() private nStaebe = 0;
   @state() private mitTeilung = true;   // Fachwerk: Elementteilung ohne Bedeutung, Option ausblenden
   @state() private nKennlinien = 0;
   @state() private mitEinfluss = false;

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

         sl-checkbox::part(label),
         sl-radio::part(label),
         sl-radio-group::part(form-control-label) {
            color: inherit;
         }

         .hinweis {
            font-size: 0.875rem;
         }

         /* Eingaben nebeneinander, Überschrift darüber (wie im Dialog Stab-Eigenschaften) */
         table.zeile { border-spacing: 0; margin: 1rem 0 0 0; }
         table.zeile th { font-weight: normal; text-align: left; padding: 0 0.5rem 0.15rem 0; }
         table.zeile td { padding: 0 0.5rem 0 0; }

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
            ${this.mitTeilung && teilung_waehlbar() ? html`<sl-radio value="0">${msg('nur FE-Elementteilung')}</sl-radio>` : ''}
            <sl-radio value="1">${msg('nur Querschnitt')}</sl-radio>
            <sl-radio value="2">${msg('alle Stab-Eigenschaften')}</sl-radio>
            ${this.mitTeilung ? html`<sl-radio value="3">${baustein_sichtbar('bettung') ? msg('nur Gelenke und Federn') : msg('nur Gelenke')}</sl-radio>` : ''}
            ${this.mitTeilung && this.nKennlinien > 0 ? html`<sl-radio value="4">${msg('Federkennlinie austauschen')}</sl-radio>` : ''}
            ${this.mitTeilung && baustein_sichtbar('bettung') ? html`<sl-radio value="7">${msg('nur Bettung (k₀, k₁)')}</sl-radio>` : ''}
            ${this.mitTeilung && !this.mitEinfluss && stufe_sichtbar('C') ? html`<sl-radio value="5">${msg('Stabvorverformung über alle (Strang)')}</sl-radio>` : ''}
            ${this.mitTeilung && baustein_sichtbar('bau') ? html`<sl-radio value="6">${msg('Spannglied anlegen (Strang)')}</sl-radio>` : ''}
            ${this.mitEinfluss ? html`<sl-radio value="8">${msg('Weg der Last (Einflusslinien)')}</sl-radio>` : ''}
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

         <div ?hidden=${this.option !== '7'}>
            <table class="zeile">
               <tr>
                  <th title=${msg('Bettung nach Winkler je m Stablänge: Bettungsmodul k_s mal Breite b')}>k<sub>0</sub> [kN/m²]</th>
                  <th title=${msg('Schubbettung (Zwei-Parameter-Modell nach Pasternak/Vlasov), Schubparameter des Bodens mal Breite b. Bodenpressung p = k_0 w − k_1 w″. Boden über die Stabenden hinaus: Knotenfeder √(k_0 k_1) oder Bodenstäbe mit Momentengelenk am Übergang (Theorie-Handbuch 10.9).')}>k<sub>1</sub> [kN]</th>
               </tr>
               <tr>
                  <td title=${msg('Bettung nach Winkler je m Stablänge: Bettungsmodul k_s mal Breite b')}><input type="number" step="any" id="id_k0" pattern="[0-9.,eE+-]*" value="0" /></td>
                  <td title=${msg('Schubbettung (Zwei-Parameter-Modell nach Pasternak/Vlasov), Schubparameter des Bodens mal Breite b. Bodenpressung p = k_0 w − k_1 w″. Boden über die Stabenden hinaus: Knotenfeder √(k_0 k_1) oder Bodenstäbe mit Momentengelenk am Übergang (Theorie-Handbuch 10.9).')}><input type="number" step="any" id="id_k1" pattern="[0-9.,eE+-]*" value="0" /></td>
               </tr>
            </table>
            <p class="hinweis">${msg('Beide Werte werden für alle selektierten Stäbe übernommen, 0 = ohne. Vorbelegt mit den Werten des ersten selektierten Stabes.')}</p>
         </div>

         <p class="hinweis" ?hidden=${this.option !== '5'}>
            ${msg('Die Stäbe müssen lückenlos auf einer Geraden liegen. Im folgenden Dialog gibst du die Vorverformung für den ganzen Strang ein (Anfang, Stich bzw. Mitte, Ende). Jeder Stab bekommt sein Stück der Parabel als Stabvorverformung mit drei Ordinaten. Anfang und Richtung des Strangs folgen der Richtung der meisten Stäbe. Vorhandene Stabvorverformungen der Stäbe im gewählten Lastfall werden ersetzt.')}
         </p>

         <p class="hinweis" ?hidden=${this.option !== '6'}>
            ${msg('Die Stäbe (Timoshenko-Stäbe oder Bernoulli-Stäbe mit Schichtenquerschnitt) müssen lückenlos auf einer Geraden liegen und in dieselbe Richtung laufen. Im folgenden Dialog gibst du den Verlauf des Spannglieds über die ganze Länge ein; beim Rechnen bekommt jeder Stab sein Stück. Die Vorspannung selbst ist danach eine Elementlast (Vorspannung) auf den Stäben. Beim Timoshenko-Stab rechnet d2beam mit ideellen Querschnittswerten.')}
         </p>

         <p ?hidden=${this.option !== '8'}>
            <sl-checkbox id="id_lastgurt">${msg('Last fährt über diese Stäbe')}</sl-checkbox>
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

   umfang_anwenden() {
      // eine ausgeblendete Auswahl nicht gewählt lassen
      if (this.option === '0' && !teilung_waehlbar()) this.option = '1';
      if (this.option === '7' && !baustein_sichtbar('bettung')) this.option = '1';
      if (this.option === '5' && !stufe_sichtbar('C')) this.option = '1';
      if (this.option === '6' && !baustein_sichtbar('bau')) this.option = '1';
      this.requestUpdate();
   }

   _handleChange() {
      this.option = (this.shadowRoot?.getElementById('id_option') as SlRadioGroup).value;
   }

   /** vor showModal aufrufen */
   async init(nStaebe: number, mitTeilung: boolean, nTeil: number, stabtyp: number, querschnitte: string[], querschnitt: string, kennlinien: string[] = [],
      k0 = 0.0, k1 = 0.0, mitEinfluss = false, lastgurt = true) {
      this.mitEinfluss = mitEinfluss;
      if (this.option === '8' && !mitEinfluss) this.option = '1';
      if (this.option === '5' && mitEinfluss) this.option = '1';
      this.nStaebe = nStaebe;
      this.mitTeilung = mitTeilung;
      this.nKennlinien = kennlinien.length;
      if (!mitTeilung && ['0', '3', '5', '6', '7'].includes(this.option)) this.option = '1';
      if (this.option === '4' && (kennlinien.length === 0 || !mitTeilung)) this.option = '1';
      await this.updateComplete;

      const alt = this.shadowRoot?.getElementById('id_feder_alt') as HTMLSelectElement;
      alt.replaceChildren(...kennlinien.map((name) => new Option(name, name)));
      const neu = this.shadowRoot?.getElementById('id_feder_neu') as HTMLSelectElement;
      neu.replaceChildren(...kennlinien.map((name) => new Option(name, name)));

      (this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value = String(nTeil);
      (this.shadowRoot?.getElementById('id_k0') as HTMLInputElement).value = String(k0 ?? 0.0);
      (this.shadowRoot?.getElementById('id_k1') as HTMLInputElement).value = String(k1 ?? 0.0);

      (this.shadowRoot?.getElementById('id_lastgurt') as SlCheckbox).checked = lastgurt;

      const sel = this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement;
      querschnitt_auswahl_fuellen(sel, stabtyp, querschnitte, querschnitt);
   }

   get_option(): number {
      return Number(this.option);
   }

   /** Anzahl FE-Elemente, ganze Zahl >= 1; null bei ungültiger Eingabe */
   get_nteil(): number | null {
      const wert = Number((this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value.replace(/,/g, '.').trim());
      if (!Number.isInteger(wert) || wert < 1) return null;
      return wert;
   }

   /** Bettung k_0 [kN/m²] und Schubbettung k_1 [kN], leer = 0; null bei ungültiger Eingabe */
   get_bettung(): { k0: number; k1: number } | null {
      const wert = (id: string) => {
         const t = (this.shadowRoot?.getElementById(id) as HTMLInputElement).value.trim().replace(/,/g, '.');
         return t === '' ? 0.0 : Number(t);
      };
      const k0 = wert('id_k0'), k1 = wert('id_k1');
      if (!Number.isFinite(k0) || !Number.isFinite(k1)) return null;
      return { k0, k1 };
   }

   /** Einflusslinien: Last fährt über die Stäbe */
   get_lastgurt(): boolean {
      return (this.shadowRoot?.getElementById('id_lastgurt') as SlCheckbox).checked;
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
