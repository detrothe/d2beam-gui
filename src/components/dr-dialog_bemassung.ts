import { LitElement, css, html } from "lit";
import { property, customElement } from "lit/decorators.js";
import { localized, msg } from '@lit/localize';

import { SlSelect } from "@shoelace-style/shoelace";

@localized()
@customElement("dr-dialog_bemassung")
export class drDialogBemassung extends LitElement {
  @property({ type: String }) title = "neue Knotenlast";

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
        color: black;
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
        width: 16rem;
        background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
        border: thin solid #e7c157;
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
  }

  //----------------------------------------------------------------------------------------------
  // sl-select merkt sich den Text der gewählten Zeile, nach einem Sprachwechsel stünde dort noch der alte

  updated() {
    const auswahl = this.shadowRoot?.getElementById("id_art") as SlSelect | null;
    const zeile = auswahl?.querySelector(`sl-option[value="${auswahl.value}"]`);
    if (auswahl && zeile) auswahl.displayLabel = (zeile.textContent ?? "").trim();
  }

  //----------------------------------------------------------------------------------------------

  render() {
    return html` <dialog id="dialog_bemassung">
      <h2>${msg('Maßlinie')}</h2>

      <sl-select id="id_art" label=${msg('Maßhilfslinie')} value="1">
        <sl-option value="0">${msg('lang')}</sl-option>
        <sl-option value="1">${msg('kurz')}</sl-option>
      </sl-select>

      <br>

      <form method="dialog">
        <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">ok</sl-button>
        <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
      </form>
    </dialog>`;
  }

  _dialog_ok() {
    console.log("dialog_ok");
    const shadow = this.shadowRoot;
    if (shadow) {
      (shadow.getElementById("dialog_bemassung") as HTMLDialogElement).close("ok");
    }
  }

  _dialog_abbruch() {
    console.log("dialog_abbruch");
    const shadow = this.shadowRoot;
    if (shadow) (shadow.getElementById("dialog_bemassung") as HTMLDialogElement).close("cancel");
  }

  get_art_hilfslinie() {
    let el = this.shadowRoot?.getElementById("id_art") as SlSelect;
    return Number(el.value);
  }

  set_art_hilfslinie(wert: number) {
    let el = this.shadowRoot?.getElementById("id_art") as HTMLInputElement;
    el.value = String(wert);
  }

}
