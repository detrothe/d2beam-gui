import { SlCheckbox, SlSelect } from '@shoelace-style/shoelace';
import { LitElement, css, html } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';
import { art_der_freigabe, federkennlinien_namen } from '../pages/federkennlinien';


@localized()
@customElement('dr-dialog_stab_eigenschaften')
export class drDialogStabEigenschaften extends LitElement {
  @property({ type: String }) title = 'Stab Eigenschaften';

  @property({ type: Number }) xValue = 0;
  @property({ type: Number }) stabID = 0;      // 0 = mehrere Stäbe (selektiert), keine ID anzeigen
  @property({ type: Array }) qname: string[];

  nOptions = 0;
  system = 0;

  static get styles() {
    return css`
         input,
         label {
            font-size: 1rem;
            width: 6rem;
         }

         p,
         h2 {
            color: black;
         }

         button,
         select {
            font-size: 0.875rem;
            border-radius: 4px;
            border-width: 1px;
            padding: 0.4rem;
         }

         @media (prefers-color-scheme: dark) {
            button,
            select {
               border-color: #43434a;
               color: #b6b6be;
               background-color: #1a1a1e;
            }
         }

         @media (prefers-color-scheme: light) {
            button,
            select {
               border-color: #303030;
               color: #444;
            }
         }

         button:active {
            background-color: darkorange;
         }

         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         /* Firefox */
         input[type='number'] {
            -moz-appearance: textfield;
         }

         .input_int {
            width: 3.125rem;
            margin: 0;
            padding: 1px;
            border-top: 1px solid #444;
            border-bottom: 1px solid #444;
            border-left: 0;
            border-right: 0;
            border-radius: 0;
            text-align: center;
         }

         td,
         th {
            padding: 2px;
            margin: 3px;
            /*width: 10em;*/
         }

         table {
            border: none;
            border-spacing: 0px;
            padding: 5px;
            margin: 5px;
            /* Farben wie die Tabellen, einstellbar im Tab ꔷꔷꔷ */
            background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
            color: var(--table_fg, black);
            border-radius: 5px;
         }

      /* Beschriftungen der Shoelace-Elemente erben die Textfarbe nicht von selbst: so nehmen sie
         die der Umgebung (in der Tabelle die Tabellen-Textfarbe aus Tab ꔷꔷꔷ) */
      sl-checkbox::part(label),
      sl-radio::part(label),
      sl-radio-group::part(form-control-label) {
        color: inherit;
      }

         td.selected {
            /*background-color: rgb(206, 196, 46);*/
            color: rgb(13, 13, 13);
         }

         td.highlight {
            background-color: orange;
            color: darkslateblue;
         }

         /* Festlegung im Default-Stylesheet der Browser */
         dialog:not([open]) {
            display: none;
         }

         /* Styling der geöffneten Popup-Box */
         dialog[open] {
            width: 19rem;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            /*margin: 5rem auto;*/
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }
      `;
  }

  constructor() {
    super();
    this.qname = [];
  }

  //----------------------------------------------------------------------------------------------

  render() {
    return html` <dialog id="dialog_stabeigenschaften">
         <h2>${msg('Stab-Eigenschaften')}</h2>
         ${this.stabID > 0 ? html`<p title=${msg('Auf die Stab-ID beziehen sich die Bauphasen. Sie bleibt erhalten, wenn andere Stäbe gelöscht werden.')}>${msg('Stab-ID')} : ${this.stabID}</p>` : ''}

         <p>
            <b>${msg('Querschnitt')}</b>
         </p>

         <p>
            <select name="querschnitt" id="id_querschnitt"></select>
         </p>

          <p>
            <b>${msg('Art des Stabes')}</b>
         </p>
         <p>
            <select value="0" id="id_stabtyp">
               <option value="0" selected @click=${this.show_div}> ${msg('Biegestab d2beam')} </option>
               <option value="1" @click=${this.show_div}>${msg('FW-Stab Zug + Druck')}</option>
               <option value="2" @click=${this.show_div}>${msg('FW-Stab nur Zug')}</option>
               <option value="3" @click=${this.show_div}>${msg('FW-Stab nur Druck')}</option>
            </select>

            <select value="1" id="id_stabtyp_FW">
               <option value="1" selected @click=${this.show_div}>${msg('FW-Stab Zug + Druck')}</option>
               <option value="2" @click=${this.show_div}>${msg('FW-Stab nur Zug')}</option>
               <option value="3" @click=${this.show_div}>${msg('FW-Stab nur Druck')}</option>
            </select>
         </p>

         <div id="id_div">
            <table id="stab_table">
               <thead>
                  <tr>
                     <td>${msg('Gelenke')}</td>
                     <td title=${msg('Wird eine Federkennlinie gewählt, ist das Gelenk elastisch: eine Feder verbindet das Stabende mit dem Knoten. Kennlinien werden im Tab Querschnitte definiert.')}>
                        ${msg('Feder (Kennlinie)')}
                     </td>
                  </tr>
               </thead>
               <tbody>
                  ${[0, 1, 2, 3, 4, 5].map(
                     (i) => html`<tr>
                        <td>
                           <sl-checkbox id=${['id_Na', 'id_Va', 'id_Ma', 'id_Ne', 'id_Ve', 'id_Me'][i]} @sl-change=${this._gelenk_geaendert}
                              >${['N', 'V', 'M'][i % 3]}<sub>${i < 3 ? 'a' : 'e'}</sub></sl-checkbox
                           >
                        </td>
                        <td>
                           <select id=${'id_feder_' + i} disabled></select>
                        </td>
                     </tr>`
                  )}
               </tbody>
            </table>

            <p><b>${msg('Starre Stabenden')}</b></p>
            <p>
               ${msg('starr a:')}
               <input type="number" step="any" id="id_a" name="a" pattern="[0-9.,eE+-]*" value="" />
               [m]
            </p>
            <p>
               ${msg('starr e:')}
               <input type="number" step="any" id="id_e" name="e" pattern="[0-9.,eE+-]*" value="" />
               [m]
            </p>

            <p><b>${msg('Stabbettung')}</b></p>
            <p>
               k<sub>b</sub>:
               <input type="number" step="any" id="id_kb" name="kb" pattern="[0-9.,eE+-]*" value="" />
               [kN/m²]
            </p>

            <p><b>${msg('FE-Elementteilung')}</b></p>
            <p title=${msg('Der elastische Teil des Stabes wird für die Berechnung in so viele finite Elemente geteilt. Bei Theorie II. Ordnung und Bettung werden die Ergebnisse mit mehr Elementen genauer.')}>
               ${msg('Anzahl Elemente:')}
               <input type="number" step="1" min="1" id="id_nteil" name="nteil" pattern="[0-9]*" value="1" />
            </p>
         </div>

         <form method="dialog">
            <!-- <sl-button id="Anwenden" value="anwenden" @click="${this._dialog_anwenden}">Anwenden</sl-button> -->
            <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">${msg('ok')}</sl-button>
            <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
         </form>
      </dialog>`;
  }

  _dialog_anwenden() {
    console.log('dialog_anwenden');
    const shadow = this.shadowRoot;
    if (shadow) {
      window.dispatchEvent(new Event('draw_cad_knoten'));
    }
  }

  _dialog_ok() {
    console.log('dialog_ok');
    const shadow = this.shadowRoot;
    if (shadow) {
      (shadow.getElementById('dialog_stabeigenschaften') as HTMLDialogElement).close('ok');
    }
  }

  _dialog_abbruch() {
    console.log('dialog_abbruch');
    const shadow = this.shadowRoot;
    if (shadow) (shadow.getElementById('dialog_stabeigenschaften') as HTMLDialogElement).close('cancel');
  }


  //---------------------------------------------------------------------------------------------------------------
  getStarrA() {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    console.log('id_a', (shadow?.getElementById('id_a') as HTMLInputElement).value);
    let wert = Number((shadow?.getElementById('id_a') as HTMLInputElement).value.replace(/,/g, '.'));
    return wert;
  }

  getStarrE() {
    const shadow = this.shadowRoot;
    console.log('id_e', (shadow?.getElementById('id_e') as HTMLInputElement).value);
    let wert = Number((shadow?.getElementById('id_e') as HTMLInputElement).value.replace(/,/g, '.'));
    return wert;
  }

  //---------------------------------------------------------------------------------------------------------------
  setStarrA(wert: number) {
    //-------------------------------------------------------------------------------------------------------------
    (this.shadowRoot?.getElementById('id_a') as HTMLInputElement).value = String(wert);
  }

  //---------------------------------------------------------------------------------------------------------------
  setStarrE(wert: number) {
    //-------------------------------------------------------------------------------------------------------------
    (this.shadowRoot?.getElementById('id_e') as HTMLInputElement).value = String(wert);
  }

  //---------------------------------------------------------------------------------------------------------------
  getNTeil() {
    // Anzahl FE-Elemente je Stab, ganze Zahl >= 1
    const wert = Number((this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value.replace(/,/g, '.'));
    if (!isFinite(wert) || wert < 1) return 1;
    return Math.round(wert);
  }

  setNTeil(wert: number) {
    (this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value = String(wert);
  }

  getBettung() {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let wert = Number((shadow?.getElementById('id_kb') as HTMLInputElement).value.replace(/,/g, '.'));
    return wert;
  }

  //---------------------------------------------------------------------------------------------------------------
  setBettung(wert: number) {
    //-------------------------------------------------------------------------------------------------------------
    (this.shadowRoot?.getElementById('id_kb') as HTMLInputElement).value = String(wert);
  }

  //---------------------------------------------------------------------------------------------------------------
  addQuerschnittName(name: string) {
    //-------------------------------------------------------------------------------------------------------------
    this.qname[this.nOptions] = name;

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_querschnitt') as HTMLSelectElement;
    let option = document.createElement('option');

    option.value = option.textContent = this.qname[this.nOptions];
    el.appendChild(option);

    this.nOptions++;
  }

  //---------------------------------------------------------------------------------------------------------------
  setQuerschnittNames(name: string[]) {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_querschnitt') as HTMLSelectElement;
    //    for (let i = 0; i < this.nOptions; i++) el.removeChild(el.lastChild);
    for (let i = el.children.length - 1; i >= 0; i--) el.remove(i);

    for (let i = 0; i < name.length; i++) {
      this.qname[i] = name[i];

      let option = document.createElement('option');

      option.value = option.textContent = this.qname[i];

      el.appendChild(option);
    }

    this.nOptions = name.length;
  }

  //---------------------------------------------------------------------------------------------------------------
  selectOption(index: number) {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_querschnitt') as HTMLSelectElement;

    el.selectedIndex = index;
  }

  //---------------------------------------------------------------------------------------------------------------
  selectOptionByName(name: string) {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_querschnitt') as HTMLSelectElement;

    for (let i = 0; i < el.children.length; i++) {
      if (el.children.item(i)?.textContent === name) {
        el.selectedIndex = i;
        return;
      }
    }
  }

  //---------------------------------------------------------------------------------------------------------------
  getSelectedOptionByName(): string {
    //-------------------------------------------------------------------------------------------------------------
    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_querschnitt') as HTMLSelectElement;

    let index = el.selectedIndex;
    let name = el.children.item(index)?.textContent;
    //console.log("in getSelectedOptionByName",index,name)

    if (typeof name === 'string') return name;
    else return '';
  }

  //---------------------------------------------------------------------------------------------------------------
  getGelenke() {
    //-------------------------------------------------------------------------------------------------------------

    let gelenke: boolean[] = Array(6);

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_Na') as SlCheckbox;
    gelenke[0] = el.checked;
    el = shadow?.getElementById('id_Va') as SlCheckbox;
    gelenke[1] = el.checked;
    el = shadow?.getElementById('id_Ma') as SlCheckbox;
    gelenke[2] = el.checked;
    el = shadow?.getElementById('id_Ne') as SlCheckbox;
    gelenke[3] = el.checked;
    el = shadow?.getElementById('id_Ve') as SlCheckbox;
    gelenke[4] = el.checked;
    el = shadow?.getElementById('id_Me') as SlCheckbox;
    gelenke[5] = el.checked;

    //console.log("id_na", el.checked)
    return gelenke;
  }

  //---------------------------------------------------------------------------------------------------------------
  setGelenke(gelenke: boolean[]) {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_Na') as SlCheckbox;
    el.checked = gelenke[0];
    el = shadow?.getElementById('id_Va') as SlCheckbox;
    el.checked = gelenke[1];
    el = shadow?.getElementById('id_Ma') as SlCheckbox;
    el.checked = gelenke[2];
    el = shadow?.getElementById('id_Ne') as SlCheckbox;
    el.checked = gelenke[3];
    el = shadow?.getElementById('id_Ve') as SlCheckbox;
    el.checked = gelenke[4];
    el = shadow?.getElementById('id_Me') as SlCheckbox;
    el.checked = gelenke[5];
  }

  //---------------------------------------------------------------------------------------------------------------
  _gelenk_geaendert() {
    //-------------------------------------------------------------------------------------------------------------
    // Federauswahl nur an Gelenken
    for (let i = 0; i < 6; i++) {
      const cb = this.shadowRoot?.getElementById(['id_Na', 'id_Va', 'id_Ma', 'id_Ne', 'id_Ve', 'id_Me'][i]) as SlCheckbox;
      const sel = this.shadowRoot?.getElementById('id_feder_' + i) as HTMLSelectElement;
      if (cb && sel) sel.disabled = !cb.checked;
    }
  }

  //---------------------------------------------------------------------------------------------------------------
  setFedern(feder: (string | null)[]) {
    //-------------------------------------------------------------------------------------------------------------
    // nach setGelenke aufrufen; Auswahl je Gelenk: keine Feder oder eine Kennlinie passender Art (N, V, M)
    for (let i = 0; i < 6; i++) {
      const sel = this.shadowRoot?.getElementById('id_feder_' + i) as HTMLSelectElement;
      if (!sel) continue;
      const namen = federkennlinien_namen(art_der_freigabe(i));
      const wert = feder[i] ?? '';
      if (wert !== '' && !namen.includes(wert)) namen.push(wert);   // Verweis auf fehlende Kennlinie sichtbar lassen
      sel.replaceChildren(new Option(msg('keine Feder'), ''), ...namen.map((n) => new Option(n, n)));
      sel.value = wert;
    }
    this._gelenk_geaendert();
  }

  //---------------------------------------------------------------------------------------------------------------
  getFedern(): (string | null)[] {
    //-------------------------------------------------------------------------------------------------------------
    const gelenke = this.getGelenke();
    const feder: (string | null)[] = Array(6).fill(null);
    for (let i = 0; i < 6; i++) {
      const sel = this.shadowRoot?.getElementById('id_feder_' + i) as HTMLSelectElement;
      if (gelenke[i] && sel && sel.value !== '') feder[i] = sel.value;
    }
    return feder;
  }

  //---------------------------------------------------------------------------------------------------------------
  set_system(system: number) {
    //-------------------------------------------------------------------------------------------------------------

    this.system = system;
    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_div') as HTMLDivElement;
    let el_typ = shadow?.getElementById('id_stabtyp') as SlSelect;
    let el_typ_FW = shadow?.getElementById('id_stabtyp_FW') as SlSelect;

    console.log('set_system stab eigenschaften', system, el);
    if (system === 0) {
      el.style.display = 'block';
      el_typ.style.display = 'block';
      el_typ_FW.style.display = 'none';
    } else {
      el.style.display = 'none';
      el_typ.style.display = 'none';
      el_typ_FW.style.display = 'block';
    }
  }


  //---------------------------------------------------------------------------------------------------------------
  show_div() {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let el = shadow?.getElementById('id_div') as HTMLDivElement;

    if (this.system === 0) {   // Stabwerk
      let el_typ = shadow?.getElementById('id_stabtyp') as HTMLSelectElement;
      if (el_typ.value === '0') el.style.display = 'block';
      else el.style.display = 'none';
    } else {  // Fachwerk
    }
  }

  //---------------------------------------------------------------------------------------------------------------
  set_stabtyp(typ: number) {
    //---------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    if (this.system === 0) {   // Stabwerk
      let el_typ = shadow?.getElementById('id_stabtyp') as HTMLSelectElement;
      el_typ.value = String(typ);
      this.show_div();
    } else {
      let el_typ_FW = shadow?.getElementById('id_stabtyp_FW') as HTMLSelectElement;
      el_typ_FW.value = String(typ);
    }
  }

  //---------------------------------------------------------------------------------------------------------------
  get_stabtyp() {
    //---------------------------------------------------------------------------------------------------------------
    let value = '';

    const shadow = this.shadowRoot;
    if (this.system === 0) {   // Stabwerk
      let el_typ = shadow?.getElementById('id_stabtyp') as HTMLSelectElement;
      value = el_typ.value;
      console.log('get_stabtyp', value, el_typ.value)
    } else {
      let el_typ_FW = shadow?.getElementById('id_stabtyp_FW') as HTMLSelectElement;
      value = el_typ_FW.value;
    }
    return Number(value)
  }
}
