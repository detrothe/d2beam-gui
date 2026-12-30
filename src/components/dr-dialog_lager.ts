import { umfang_css } from '../styles/umfang-css';
import { SlCheckbox } from "@shoelace-style/shoelace";
import { LitElement, css, html } from "lit";
import { property, customElement } from "lit/decorators.js";
import { msg, localized } from '@lit/localize';
import { baustein_sichtbar } from '../pages/umfang_zustand';

@localized()
@customElement("dr-dialog_lager")
export class drDialogLager extends LitElement {
  @property({ type: String }) title = "neues Lager";

  static get styles() {
    return [umfang_css, css`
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
        font-size: 1rem;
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

      input[type="number"]::-webkit-inner-spin-button,
      input[type="number"]::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }

      /* Firefox */
      input[type="number"] {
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
        border-radius: 5px;
        color: var(--table_fg, black);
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
        width: 25rem;
        background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
        border: thin solid #e7c157;
        font-size: 1rem;
        max-height: 90vh;
        overflow-y: auto;
      }

      dialog::backdrop {
        background: hsl(201 50% 40% /0.5);
      }

      /* Smartphone: Kennlinie und Ausfallrichtung teilen sich die Breite */
      @media (max-width: 600px) {
        #federn_nichtlinear {
          box-sizing: border-box;
          table-layout: fixed;
          width: calc(100% - 10px);
        }

        #federn_nichtlinear td:first-child {
          width: 1.5rem;
        }

        #federn_nichtlinear select {
          box-sizing: border-box;
          width: 100%;
        }
      }
    `];
  }

  constructor() {
    super();
  }

  //----------------------------------------------------------------------------------------------

  render() {
    return html` <dialog id="dialog_lager">
      <h2>${msg('Knotenlager')}</h2>

      <p>
        ${msg('Drehung des Knotens (Lagers), im Gegenuhrzeigersinn positiv')}
      </p>
      <p><input type="number" step="any" id="id_alpha" name="alpha" pattern="[0-9.,eE+-]*" value="0.0" />°</p>
      <br />
      <p>
        <b>${msg('Lagerbedingungen')}</b>
      </p>

      <table id="lager_table">
        <thead>
          <tr>
            <td style="text-align: center;">${msg('Lager starr')}</td>
            <td style="text-align: center;">&nbsp;&nbsp;${msg('oder')}&nbsp;&nbsp;</td>
            <td colspan="3" style="text-align: center;">${msg('Federkonstante')}</td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="text-align: center;">
              <sl-checkbox id="id_Lx" @click="${this._checkbox_Lx}">L<sub>x'</sub></sl-checkbox>
            </td>
            <td>&nbsp;</td>
            <td>k<sub>x'</sub>:</td>
            <td>
              <input type="number" step="any" id="id_kx" name="kx" pattern="[0-9.,eE+-]*" value="" />
            </td>
            <td>kN/m</td>
          </tr>
          <tr>
            <td style="text-align: center;">
              <sl-checkbox id="id_Lz" @click="${this._checkbox_Lz}">L<sub>z'</sub></sl-checkbox>
            </td>
            <td>&nbsp;</td>
            <td>k<sub>z'</sub>:</td>
            <td>
              <input type="number" step="any" id="id_kz" name="kz" pattern="[0-9.,eE+-]*" value="" />
            </td>
            <td>kN/m</td>
          </tr>

          <tr id="id_phi">
            <td style="text-align: center;">
              <sl-checkbox id="id_Lphi" @click="${this._checkbox_Lphi}">L<sub>&phi;</sub></sl-checkbox>
            </td>
            <td>&nbsp;</td>
            <td>k<sub>&phi;</sub>:</td>
            <td>
              <input type="number" step="any" id="id_kphi" name="kphi" pattern="[0-9.,eE+-]*" value="" />
            </td>
            <td>kNm/rad</td>
          </tr>
        </tbody>
      </table>

      <p class="nur_nichtlinear">
        <b>${msg('Federn nichtlinear')}</b><br />
        <small>${msg('nur bei „Materialeigenschaften nichtlinear“; mit Kennlinie gilt deren Steifigkeit c statt k')}</small>
      </p>
      <table id="federn_nichtlinear" class="nur_nichtlinear">
        <thead>
          <tr>
            <td></td>
            <td>${msg('Kennlinie')}</td>
            <td>${msg('fällt aus bei')}</td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>x'</td>
            <td><select id="id_kenn_0" @change="${this._sperren}"></select></td>
            <td>
              <select id="id_ausfall_0">
                <option value="0">${msg('wirkt immer')}</option>
                <option value="-1">u &lt; 0</option>
                <option value="1">u &gt; 0</option>
              </select>
            </td>
          </tr>
          <tr>
            <td>z'</td>
            <td><select id="id_kenn_1" @change="${this._sperren}"></select></td>
            <td>
              <select id="id_ausfall_1">
                <option value="0">${msg('wirkt immer')}</option>
                <option value="-1">w &lt; 0 (${msg('Abheben nach oben')})</option>
                <option value="1">w &gt; 0</option>
              </select>
            </td>
          </tr>
          <tr id="id_phi_nl">
            <td>&phi;</td>
            <td><select id="id_kenn_2" @change="${this._sperren}"></select></td>
            <td>
              <select id="id_ausfall_2">
                <option value="0">${msg('wirkt immer')}</option>
                <option value="-1">&phi; &lt; 0</option>
                <option value="1">&phi; &gt; 0</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>

      <form method="dialog">
        <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">${msg('ok')}</sl-button>
        <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
      </form>
    </dialog>`;
  }

  _dialog_ok() {
    // überprüfe, ob was sinnvolles eingegeben wurde
    let Lx = false, Lz = false, Lphi = false;
    let kx = 0, kz = 0, kphi = 0;

    let el = this.shadowRoot?.getElementById("id_Lx") as SlCheckbox;
    if (el.checked) Lx = true;
    el = this.shadowRoot?.getElementById("id_Lz") as SlCheckbox;
    if (el.checked) Lz = true;
    el = this.shadowRoot?.getElementById("id_Lphi") as SlCheckbox;
    if (el.checked) Lphi = true;

    let eli = this.shadowRoot?.getElementById("id_kx") as HTMLInputElement;
    if (eli.value !== '') kx = +eli.value.replace(/,/g, '.').trim();
    eli = this.shadowRoot?.getElementById("id_kz") as HTMLInputElement;
    if (eli.value !== '') kz = +eli.value.replace(/,/g, '.').trim();
    eli = this.shadowRoot?.getElementById("id_kphi") as HTMLInputElement;
    if (eli.value !== '') kphi = +eli.value.replace(/,/g, '.').trim();

    const kennlinie = [0, 1, 2].some((j) => (this.shadowRoot?.getElementById("id_kenn_" + j) as HTMLSelectElement).value !== '');

    if (Lx || Lz || Lphi || kx !== 0 || kz !== 0 || kphi !== 0 || kennlinie) {

      const shadow = this.shadowRoot;
      if (shadow) {
        (shadow.getElementById("dialog_lager") as HTMLDialogElement).close("ok");
      }
    }
  }

  umfang_anwenden() {
    // ohne Material nichtlinear: keine Kennlinie, kein Ausfall
    if (baustein_sichtbar('nichtlinear')) return;
    for (let j = 0; j < 3; j++) {
      (this.shadowRoot?.getElementById("id_kenn_" + j) as HTMLSelectElement).value = '';
      (this.shadowRoot?.getElementById("id_ausfall_" + j) as HTMLSelectElement).value = '0';
    }
    this._sperren();
  }

  _dialog_abbruch() {
    console.log("dialog_abbruch");
    const shadow = this.shadowRoot;
    if (shadow) (shadow.getElementById("dialog_lager") as HTMLDialogElement).close("cancel");
  }

  set_system(system: number) {
    const shadow = this.shadowRoot;
    let el = shadow?.getElementById("id_phi") as HTMLTableRowElement;
    let el_nl = shadow?.getElementById("id_phi_nl") as HTMLTableRowElement;

    if (system === 0) {
      el.style.display = "table-row";
      el_nl.style.display = "table-row";
    } else {
      el.style.display = "none";
      el_nl.style.display = "none";
    }
  }

  //----------------------------------------------------------------------------------------------
  // Knotenfedern nichtlinear (Stufe 3a): Kennlinie und Ausfallrichtung je Richtung x', z', phi
  set_federn(feder: (string | null)[], ausfall: number[], namen_kraft: string[], namen_moment: string[]) {
    for (let j = 0; j < 3; j++) {
      const sel = this.shadowRoot?.getElementById("id_kenn_" + j) as HTMLSelectElement;
      const namen = [...(j < 2 ? namen_kraft : namen_moment)];
      const name = feder?.[j] ?? '';
      if (name && !namen.includes(name)) namen.push(name);
      sel.replaceChildren();
      const leer = document.createElement('option');
      leer.value = '';
      leer.textContent = msg('– (linear mit k)');
      sel.append(leer);
      for (const n of namen) {
        const o = document.createElement('option');
        o.value = n;
        o.textContent = n;
        sel.append(o);
      }
      sel.value = name;
      (this.shadowRoot?.getElementById("id_ausfall_" + j) as HTMLSelectElement).value = String(ausfall?.[j] ?? 0);
    }
    this._sperren();
  }

  get_federn(): { feder: (string | null)[], ausfall: number[] } {
    const feder: (string | null)[] = [], ausfall: number[] = [];
    const starr = ["id_Lx", "id_Lz", "id_Lphi"];
    for (let j = 0; j < 3; j++) {
      const fest = (this.shadowRoot?.getElementById(starr[j]) as SlCheckbox).checked;
      const name = (this.shadowRoot?.getElementById("id_kenn_" + j) as HTMLSelectElement).value;
      const aus = +(this.shadowRoot?.getElementById("id_ausfall_" + j) as HTMLSelectElement).value;
      feder.push(fest || name === '' ? null : name);
      ausfall.push(aus);                     // auch starr: nichtlinear als sehr steife Feder mit Ausfall
    }
    return { feder, ausfall };
  }

  _sperren() {
    // starres Lager: weder k noch Kennlinie, aber Ausfall möglich (nichtlinear eine sehr steife Feder mit Ausfall);
    // mit Kennlinie gilt deren c statt k
    const starr = ["id_Lx", "id_Lz", "id_Lphi"], k = ["id_kx", "id_kz", "id_kphi"];
    for (let j = 0; j < 3; j++) {
      const fest = (this.shadowRoot?.getElementById(starr[j]) as SlCheckbox).checked;
      const sel = this.shadowRoot?.getElementById("id_kenn_" + j) as HTMLSelectElement;
      (this.shadowRoot?.getElementById(k[j]) as HTMLInputElement).disabled = fest || sel.value !== '';
      sel.disabled = fest;
    }
  }

  _checkbox_Lx() {
    this._sperren();
  }

  _checkbox_Lz() {
    this._sperren();
  }

  _checkbox_Lphi() {
    this._sperren();
  }
}
