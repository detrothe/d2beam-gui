import { umfang_css } from '../styles/umfang-css';
import { SlCheckbox } from '@shoelace-style/shoelace';
import { LitElement, css, html } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import {msg, localized, str} from '@lit/localize';
import { art_der_freigabe, federkennlinien_namen } from '../pages/federkennlinien';
import {
  N_INT_MAX, default_integration, ist_bernoullistab, ist_fachwerkstab, ist_ideell_bewehrbar, ist_rubinstab, min_int_moeglich, min_int_punkte, stabtyp_optionen,
} from '../pages/stabtypen';
import { baustein_sichtbar, stabtyp_waehlbar, teilung_waehlbar } from '../pages/umfang_zustand';
import { hat_schichtquerschnitt } from '../pages/schicht_rechnen';
import { VERSATZ_EIGEN, VOUTE_MITTE, VOUTE_OBEN_GERADE, VOUTE_UNTEN_GERADE } from '../pages/voute';
import { querschnitt_auswahl_fuellen } from '../pages/querschnitt_auswahl';
import { TBewehrungZuordnung, bewehrungssaetze, schichtquerschnitte, zuordnung_pruefen } from '../pages/schichtquerschnitt';


@localized()
@customElement('dr-dialog_stab_eigenschaften')
export class drDialogStabEigenschaften extends LitElement {
  @property({ type: String }) title = 'Stab Eigenschaften';

  @property({ type: Number }) xValue = 0;
  @property({ type: Number }) stabID = 0;      // 0 = mehrere Stäbe (selektiert), keine ID anzeigen
  @property({ type: Array }) qname: string[];

  nOptions = 0;
  private voutenquerschnitte: { name: string, art: number }[] = [];      // Auswahl für das Stabende
  q_gewuenscht = '';     // zuletzt gewählter Querschnitt (bleibt beim Umschalten des Stabtyps erhalten)
  system = 0;
  bw_geaendert = false;  // Tabelle der Bewehrungszuordnungen geändert (bei mehreren Stäben nur dann übernehmen)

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

         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         /* Firefox */
         input[type='number'] {
            -moz-appearance: textfield;
         }

         .input_n_int {
            width: 3rem;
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
            min-width: 19rem;
            width: max-content;
            max-width: 95vw;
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
         .hinweis { font-size: 0.8rem; color: #666; max-width: 24rem; }
         /* so breit wie der Dialog (also wie die Tabelle darüber), aber ohne ihn selbst breiter zu machen */
         .hinweis.breit { max-width: none; contain: inline-size; }
         /* Gelenke: Abstand zwischen den Spalten Stabanfang und Stabende */
         #stab_table td.ende { padding-left: 1.25rem; }
         /* Eingaben nebeneinander, Überschrift darüber: ohne Tabellenkasten */
         table.zeile { background: none; color: black; padding: 0; margin: 0 0 0.5rem 0; border-radius: 0; }
         table.zeile th { font-weight: normal; text-align: left; padding: 0 0.5rem 0.15rem 0; }
         table.zeile td { padding: 0 0.5rem 0 0; }
         details { margin: 0.3rem 0 0.6rem 0; max-width: 28rem; }
         summary { cursor: pointer; color: black; }
         /* Kasten wie die Tabellen, Farben einstellbar im Tab ꔷꔷꔷ */
         .boden {
            background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
            color: var(--table_fg, black);
            border-radius: 0.375rem; padding: 0.5rem 0.75rem; margin-top: 0.3rem;
         }
         .boden table { border-collapse: collapse; background: none; padding: 0; margin: 0; border-radius: 0; }
         .boden td { padding: 0.15rem 0.3rem; vertical-align: middle; }
         .boden td.r { text-align: right; white-space: nowrap; }
         .boden td:last-child { white-space: nowrap; }
         .boden td.umbruch { white-space: normal; }
         .boden input { width: 5rem; }
         .boden p { margin: 0.4rem 0 0 0; }
         /* Smartphone: der Dialog bleibt samt Rand im Fenster. Gelenke: Stabanfang und Stabende je zur Hälfte, die Feder unter
            dem Häkchen. Die Bewehrung hat zu viele Spalten, sie rollt für sich */
         @media (max-width: 600px) {
            dialog[open] { box-sizing: border-box; }
            .bw_rollen { overflow-x: auto; }
            #id_querschnitt,
            #id_querschnitt_ende, #id_voute_lage { max-width: 100%; }
            .boden td.r { white-space: normal; }
            .boden select { width: 8.5rem; }
            #stab_table,
            #stab_table thead,
            #stab_table tbody {
               display: block;
            }
            #stab_table tr {
               display: grid;
               grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
               column-gap: 1rem;
            }
            #stab_table tbody tr {
               grid-template-rows: auto auto;
               grid-auto-flow: column;
               margin-top: 0.4rem;
            }
            #stab_table td.ende { padding-left: 2px; }
            #stab_table select {
               box-sizing: border-box;
               width: 100%;
            }
         }
      `];
  }

  constructor() {
    super();
    this.qname = [];
  }

  firstUpdated() {
    this.set_system(this.system);   // Stabtypen eintragen, falls setSystem() vor dem ersten Rendern kam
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
            <select name="querschnitt" id="id_querschnitt"
               @change=${(e: Event) => { this.q_gewuenscht = (e.target as HTMLSelectElement).value; this._qs_hinweis(true); this._qs_geaendert(); this._int_art_geaendert(); }}></select>
         </p>
         <div id="id_div_qs_ende" style="display:none">
            <p>${msg('Querschnitt am Stabende')}</p>
            <p><select id="id_querschnitt_ende" @change=${this.show_div}></select></p>
            <p class="hinweis breit">${msg('Rechteck, I-Querschnitt, Rohr oder Vollkreis, an beiden Enden dieselbe Art. Alle Maße ändern sich linear, A und EI folgen daraus ohne Näherung. Der Stab ist schubstarr.')}</p>
         </div>
         <div id="id_div_voute_lage" style="display:none">
            <p>${msg('Lage der Schwerachse')}</p>
            <p><select id="id_voute_lage" @change=${this.show_div}>
               <option value="0">${msg('gerade durch die Knoten')}</option>
               <option value="1">${msg('Oberkante gerade')}</option>
               <option value="2">${msg('Unterkante gerade')}</option>
               <option value="3">${msg('eigene Werte e_a und e_e')}</option>
            </select></p>
            <p id="id_kante_hinweis" class="hinweis breit" style="display:none">${msg('Ober- oder Unterkante gerade: Am niedrigeren Stabende geht die Schwerachse durch den Knoten, am höheren liegt sie um den halben Höhenunterschied daneben. Unten ist die Seite der gestrichelten Linie. Geht nicht mit starren Stabenden und bei Einflusslinien.')}</p>
            <div id="id_div_versatz" style="display:none">
               <table class="zeile">
                  <tr>
                     <td>${msg('am Stabanfang')} e<sub>a</sub></td>
                     <td><input type="number" step="any" id="id_versatz_a" value="" /> cm</td>
                  </tr>
                  <tr>
                     <td>${msg('am Stabende')} e<sub>e</sub></td>
                     <td><input type="number" step="any" id="id_versatz_e" value="" /> cm</td>
                  </tr>
               </table>
               <p class="hinweis breit">${msg('Abstand der Schwerachse vom Knoten, quer zur Stabachse, positiv zur Seite der gestrichelten Linie. Beispiel: Liegen die Knoten an der Oberkante eines Rechtecks, ist e = h/2. Die Lasten am Stab wirken in der Schwerachse, Gelenke sitzen an ihren Enden und nicht im Knoten. Geht nicht mit starren Stabenden und bei Einflusslinien.')}</p>
            </div>
         </div>
         <p id="id_qs_hinweis" class="hinweis breit" style="display:none"></p>

         <div id="id_div_stabtyp">
          <p>
            <b>${msg('Art des Stabes')}</b>
         </p>
         <p>
            <select id="id_stabtyp" @change=${this._stabtyp_geaendert}></select>
         </p>
         </div>
         <p id="id_bernoulli_hinweis" class="hinweis breit" style="display:none">${msg('Schubstarr, der Schubfaktor des Querschnitts wirkt nicht. Auch dieser Stab hat zwei Knoten, die zusätzlichen Freiheitsgrade liegen im Inneren.')}</p>
         <p id="id_rubin_hinweis" class="hinweis breit" style="display:none">${msg('Exakte Lösung nach Theorie II. Ordnung, eine Elementteilung ist nicht nötig, auch wenn sich die Normalkraft durch Längslasten (z. B. Eigengewicht) im Stab ändert. Auch Zugkräfte werden berücksichtigt. Der Schubfaktor des Querschnitts wirkt: Stelle ihn für einen Vergleich mit anderen Programmen gleich ein (0 = schubstarr).')}</p>
         <p id="id_bw_entfaellt" class="hinweis breit" style="display:none">${msg('Mit diesem Stabtyp und Querschnitt ist keine Bewehrung möglich. Die vorhandene Bewehrung wird mit ok entfernt.')}</p>

         <div id="id_div_int" style="display:none">
            <p title=${msg('Numerische Integration der Steifigkeit entlang des Stabes. Lobatto hat Stützstellen an den Stabenden, Gauss nicht. Die Voreinstellung ist die kleinste Anzahl, mit der bei linearem Material exakt integriert wird.')}>
               <b>${msg('Integration entlang des Stabes')}</b>
            </p>
            <p>
               <select id="id_int_art" @change=${this._int_art_geaendert}>
                  <option value="1">${msg('Lobatto')}</option>
                  <option value="0">${msg('Gauss')}</option>
               </select>
               ${msg('Stützstellen:')}
               <input type="number" step="1" min="1" max=${N_INT_MAX} id="id_n_int" class="input_n_int" @input=${this._int_hinweis} />
            </p>
            <p id="id_int_hinweis" style="color:#c0392b"></p>

            <p id="id_p_umgekehrt" style="display:none">
               <sl-checkbox id="id_qs_umgekehrt"
                  title=${msg('Der veränderliche Querschnitt beginnt am Stabende: sein Anfangspolygon liegt am Stabende, sein Endpolygon am Stabanfang. Für Stäbe, die andersherum gezeichnet sind.')}
                  >${msg('Querschnitt umgekehrt (Ende ↔ Anfang)')}</sl-checkbox>
            </p>
         </div>

         <div id="id_div_bw" style="display:none">
            <p title=${msg('Bewehrungssätze auf diesen Stab legen, wie eine Teilstreckenlast. Mehrere Zeilen überlagern sich, z. B. Grundbewehrung über die ganze Länge und eine Zulage an der Stütze.')}>
               <b>${msg('Bewehrung')}</b>
            </p>
            <div class="bw_rollen"><dr-tabelle id="id_bw_zuordnung" nzeilen="1" nspalten="6"
               columns=${JSON.stringify(['No', msg('Satz'), 'x<sub>a</sub> [m]', 'x<sub>e</sub> [m]', msg('ab'), msg('verankert a'), msg('verankert e')])}
               typs='["-", "auswahl", "number", "number", "auswahl", "checkbox", "checkbox"]'
               colwidth='["2","7","4","4","8","3","3"]' allow_delete_row allow_insert_row
               @input=${this._bw_geaendert} @zelle-geaendert=${this._bw_geaendert} @rows-changed=${this._bw_geaendert}></dr-tabelle></div>
            <p id="id_bw_fehler" style="color:#c0392b"></p>
            <p class="hinweis breit">${msg('x in m ab Beginn des elastischen Stabteils, gemessen ab Stabanfang oder Stabende; x_e leer = bis zum anderen Ende. Satz „—“ = Zeile ohne Bewehrung. verankert: Ende mit Haken oder Ankerkörper, wirkt erst bei nichtlinearem Material. Beim Timoshenko- und beim Rubin-Stab gehen die Lagen mit n = E_s / E in die ideellen Querschnittswerte ein, der Beton gilt dort immer als ungerissen.')}</p>
         </div>

         <div id="id_div">
            <p>
               <b>${msg('Gelenke')}</b> <span class="nur_bettung" title=${msg('Wird eine Federkennlinie gewählt, ist das Gelenk elastisch: eine Feder verbindet das Stabende mit dem Knoten. Kennlinien werden im Tab Querschnitte definiert.')}>(${msg('Feder (Kennlinie)')})</span>
            </p>
            <table id="stab_table">
               <thead>
                  <tr>
                     <td colspan="2">${msg('Stabanfang')} a</td>
                     <td colspan="2" class="ende">${msg('Stabende')} e</td>
                  </tr>
               </thead>
               <tbody>
                  ${[0, 1, 2].map(
                     (i) => html`<tr>
                        ${[i, i + 3].map(
                           (k) => html`<td class=${k < 3 ? '' : 'ende'}>
                              <sl-checkbox id=${['id_Na', 'id_Va', 'id_Ma', 'id_Ne', 'id_Ve', 'id_Me'][k]} @sl-change=${this._gelenk_geaendert}
                                 >${['N', 'V', 'M'][k % 3]}<sub>${k < 3 ? 'a' : 'e'}</sub></sl-checkbox
                              >
                           </td>
                           <td>
                              <select class="nur_bettung" id=${'id_feder_' + k} title=${msg('Feder (Kennlinie)')} disabled></select>
                           </td>`
                        )}
                     </tr>`
                  )}
               </tbody>
            </table>

            <div class="nur_bettung">
            <p><b>${msg('Starre Stabenden')}</b></p>
            <table class="zeile">
               <tr>
                  <th>${msg('starr a')} [m]</th>
                  <th>${msg('starr e')} [m]</th>
               </tr>
               <tr>
                  <td><input type="number" step="any" id="id_a" name="a" pattern="[0-9.,eE+-]*" value="" /></td>
                  <td><input type="number" step="any" id="id_e" name="e" pattern="[0-9.,eE+-]*" value="" /></td>
               </tr>
            </table>

            <p><b>${msg('Stabbettung')}</b></p>
            <table class="zeile">
               <tr>
                  <th title=${msg('Bettung nach Winkler je m Stablänge: Bettungsmodul k_s mal Breite b')}>k<sub>0</sub> [kN/m²]</th>
                  <th title=${msg('Schubbettung (Zwei-Parameter-Modell nach Pasternak/Vlasov), Schubparameter des Bodens mal Breite b. Bodenpressung p = k_0 w − k_1 w″. Boden über die Stabenden hinaus: Knotenfeder √(k_0 k_1) oder Bodenstäbe mit Momentengelenk am Übergang (Theorie-Handbuch 10.9).')}>k<sub>1</sub> [kN]</th>
               </tr>
               <tr>
                  <td title=${msg('Bettung nach Winkler je m Stablänge: Bettungsmodul k_s mal Breite b')}><input type="number" step="any" id="id_kb" name="kb" pattern="[0-9.,eE+-]*" value="" /></td>
                  <td title=${msg('Schubbettung (Zwei-Parameter-Modell nach Pasternak/Vlasov), Schubparameter des Bodens mal Breite b. Bodenpressung p = k_0 w − k_1 w″. Boden über die Stabenden hinaus: Knotenfeder √(k_0 k_1) oder Bodenstäbe mit Momentengelenk am Übergang (Theorie-Handbuch 10.9).')}><input type="number" step="any" id="id_k1" name="k1" pattern="[0-9.,eE+-]*" value="" /></td>
               </tr>
            </table>

            <details id="id_boden_details" @toggle=${this._boden_rechnen}>
               <summary title=${msg('k₀ und k₁ aus einer Bodenschicht der Dicke H auf starrem Grund (Vlasov, Theorie-Handbuch 10.6)')}>
                  ${msg('k₀, k₁ aus Bodenkennwerten')}
               </summary>
               <div class="boden" @input=${this._boden_rechnen}>
                  <table>
                     <tr>
                        <td class="r">
                           <select id="id_boden_art" @change=${this._boden_rechnen}>
                              <option value="E">${msg('E-Modul E')}</option>
                              <option value="Es">${msg('Steifemodul Eₛ')}</option>
                           </select>
                        </td>
                        <td><input type="number" step="any" id="id_boden_modul" value="20" /></td>
                        <td>[MN/m²]</td>
                     </tr>
                     <tr>
                        <td class="r">${msg('Querdehnzahl')} ν:</td>
                        <td><input type="number" step="any" id="id_boden_nu" value="0.3" /></td>
                        <td></td>
                     </tr>
                     <tr title=${msg('Abklingparameter des Tiefenverlaufs: 0 = linear (Pasternak), sonst Φ = sinh(γ (1 − z/H)) / sinh γ nach Vlasov; mit wachsendem γ wird k₀ größer und k₁ kleiner')}>
                        <td class="r">γ:</td>
                        <td><input type="number" step="any" min="0" id="id_boden_gamma" value="0" /></td>
                        <td class="umbruch">${msg('(0 = linear)')}</td>
                     </tr>
                     <tr>
                        <td class="r">${msg('Breite')} b:</td>
                        <td><input type="number" step="any" id="id_boden_b" value="1" /></td>
                        <td>[m]</td>
                     </tr>
                     <tr>
                        <td class="r">${msg('Dicke der Bodenschicht')} H:</td>
                        <td><input type="number" step="any" id="id_boden_H" value="5" /></td>
                        <td>[m]</td>
                     </tr>
                  </table>
                  <p id="id_boden_erg"></p>
                  <p><button type="button" id="id_boden_ok" @click=${this._boden_uebernehmen}>${msg('Werte übernehmen')}</button></p>
               </div>
            </details>
            </div>

            <div id="id_div_teilung">
            <p><b>${msg('FE-Elementteilung')}</b></p>
            <p title=${msg('Der elastische Teil des Stabes wird für die Berechnung in so viele finite Elemente geteilt. Bei Theorie II. Ordnung und Bettung werden die Ergebnisse mit mehr Elementen genauer.')}>
               ${msg('Anzahl Elemente:')}
               <input type="number" step="1" min="1" id="id_nteil" name="nteil" pattern="[0-9]*" value="1" />
            </p>
            </div>
         </div>

         <p id="id_p_lastgurt" hidden title=${msg('Nur für Einflusslinien: über diese Stäbe wandert die Last 1. In den übrigen Stäben werden keine Ordinaten berechnet und gezeichnet.')}>
            <sl-checkbox id="id_lastgurt" checked>${msg('Last fährt über diesen Stab')}</sl-checkbox>
         </p>

         <form method="dialog">
            <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">${msg('ok')}</sl-button>
            <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
         </form>
      </dialog>`;
  }


  _dialog_ok() {
    console.log('dialog_ok');
    const shadow = this.shadowRoot;
    if (this._mit_bewehrung() && this._bw_fehler() !== '') return;
    if (shadow) {
      (shadow.getElementById('dialog_stabeigenschaften') as HTMLDialogElement).close('ok');
    }
  }

  //---------------------------------------------------------------------------------------------------------------
  set_lastgurt(wert: boolean, sichtbar: boolean) {
    //-------------------------------------------------------------------------------------------------------------
    // Einflusslinien: sichtbar nur bei dieser Berechnungsart, der Wert bleibt sonst unverändert
    (this.shadowRoot?.getElementById('id_lastgurt') as SlCheckbox).checked = wert;
    (this.shadowRoot?.getElementById('id_p_lastgurt') as HTMLElement).hidden = !sichtbar;
  }

  //---------------------------------------------------------------------------------------------------------------
  get_lastgurt(): boolean {
    //-------------------------------------------------------------------------------------------------------------
    return (this.shadowRoot?.getElementById('id_lastgurt') as SlCheckbox).checked;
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
    let wert = Number((shadow?.getElementById('id_a') as HTMLInputElement).value.replace(/,/g, '.').trim());
    return wert;
  }

  getStarrE() {
    const shadow = this.shadowRoot;
    console.log('id_e', (shadow?.getElementById('id_e') as HTMLInputElement).value);
    let wert = Number((shadow?.getElementById('id_e') as HTMLInputElement).value.replace(/,/g, '.').trim());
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
    const wert = Number((this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value.replace(/,/g, '.').trim());
    if (!isFinite(wert) || wert < 1) return 1;
    return Math.round(wert);
  }

  setNTeil(wert: number) {
    (this.shadowRoot?.getElementById('id_nteil') as HTMLInputElement).value = String(wert);
  }

  getBettung() {
    //-------------------------------------------------------------------------------------------------------------

    const shadow = this.shadowRoot;
    let wert = Number((shadow?.getElementById('id_kb') as HTMLInputElement).value.replace(/,/g, '.').trim());
    return wert;
  }

  //---------------------------------------------------------------------------------------------------------------
  setBettung(wert: number) {
    //-------------------------------------------------------------------------------------------------------------
    (this.shadowRoot?.getElementById('id_kb') as HTMLInputElement).value = String(wert);
  }

  //---------------------------------------------------------------------------------------------------------------
  // k_0 [kN/m²] und k_1 [kN] aus den Bodenkennwerten (Theorie-Handbuch 10.6), null bei unzulässigen Werten
  private _boden_werte(): { k0: number; k1: number } | null {
    const zahl = (id: string) => Number((this.shadowRoot?.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim());
    const art = (this.shadowRoot?.getElementById('id_boden_art') as HTMLSelectElement).value;
    const modul = zahl('id_boden_modul'), nu = zahl('id_boden_nu'), gamma = zahl('id_boden_gamma'), b = zahl('id_boden_b'), H = zahl('id_boden_H');
    if (![modul, nu, gamma, b, H].every(Number.isFinite) || !(modul > 0) || !(nu >= 0 && nu < 0.5) || !(gamma >= 0) || !(b > 0) || !(H > 0)) return null;
    const f = (1 + nu) * (1 - 2 * nu) / (1 - nu);
    const E = art === 'Es' ? modul * f : modul, Es = art === 'Es' ? modul : modul / f;   // MN/m²
    const G = E / (2 * (1 + nu));
    let k0: number, k1: number;
    if (gamma < 1e-6) {                              // linearer Verlauf Φ = 1 − z/H (Pasternak)
      k0 = b * Es / H;
      k1 = b * G * H / 3;
    } else {                                         // Vlasov Φ = sinh(γ (1 − z/H)) / sinh γ
      const sh = Math.sinh(gamma), ch = Math.cosh(gamma);
      k0 = b * Es * gamma / (2 * H) * (sh * ch + gamma) / (sh * sh);
      k1 = b * G * H / (2 * gamma) * (sh * ch - gamma) / (sh * sh);
    }
    return { k0: k0 * 1000, k1: k1 * 1000 };       // MN → kN
  }

  private _boden_rechnen() {
    const erg = this.shadowRoot?.getElementById('id_boden_erg') as HTMLElement;
    const ok = this.shadowRoot?.getElementById('id_boden_ok') as HTMLButtonElement;
    if (!erg || !ok) return;
    const w = this._boden_werte();
    ok.disabled = w === null;
    const f = (x: number) => new Intl.NumberFormat(navigator.language, { maximumFractionDigits: 1 }).format(x);
    erg.textContent = w ? `k₀ = ${f(w.k0)} kN/m², k₁ = ${f(w.k1)} kN` : msg('Werte prüfen: Modul > 0, 0 ≤ ν < 0,5, γ ≥ 0, b > 0, H > 0');
  }

  private _boden_uebernehmen() {
    const w = this._boden_werte();
    if (!w) return;
    this.setBettung(Math.round(w.k0 * 10) / 10);
    this.setSchubbettung(Math.round(w.k1 * 10) / 10);
    (this.shadowRoot?.getElementById('id_boden_details') as HTMLDetailsElement).open = false;
  }

  //---------------------------------------------------------------------------------------------------------------
  getSchubbettung() {
    // Schubbettung k_1 in kN, leer = 0
    const wert = Number((this.shadowRoot?.getElementById('id_k1') as HTMLInputElement).value.replace(/,/g, '.').trim());
    return isFinite(wert) ? wert : 0.0;
  }

  setSchubbettung(wert: number) {
    (this.shadowRoot?.getElementById('id_k1') as HTMLInputElement).value = String(wert ?? 0.0);
  }


  //---------------------------------------------------------------------------------------------------------------
  setQuerschnittNames(name: string[]) {
    //-------------------------------------------------------------------------------------------------------------
    // Namen der übrigen Querschnitte; Schichtenquerschnitte kommen aus ihrer Liste (nur beim Bernoulli-Stab angeboten)
    this.qname = [...name];
    this.nOptions = name.length;
    this._querschnitte_fuer_typ();
  }

  //---------------------------------------------------------------------------------------------------------------
  _querschnitte_fuer_typ() {
    //-------------------------------------------------------------------------------------------------------------
    // Bernoulli-Stab: normale und Schichtenquerschnitte, sonst nur die normalen; gewünschten Namen wählen, wenn vorhanden
    const el = this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement | null;
    if (!el) return;
    const gefunden = querschnitt_auswahl_fuellen(el, this.get_stabtyp(), this.qname, this.q_gewuenscht);
    this._qs_hinweis(gefunden);
    this._qs_geaendert();
  }

  //---------------------------------------------------------------------------------------------------------------
  private _qs_hinweis(gefunden: boolean) {
    //-------------------------------------------------------------------------------------------------------------
    // Hinweis, wenn der bisherige Querschnitt nicht zur Art des Stabes passt und ein anderer gewählt wurde
    const p = this.shadowRoot?.getElementById('id_qs_hinweis') as HTMLElement | null;
    if (!p) return;
    const name = this.getSelectedOptionByName();
    let text = '';
    if (name === '') text = msg('Für diese Art des Stabes gibt es noch keinen Querschnitt.');
    else if (!gefunden && this.q_gewuenscht !== '') text = msg(str`Der Querschnitt ${this.q_gewuenscht} passt nicht zu dieser Art des Stabes, gewählt ist jetzt ${name}.`);
    p.textContent = text;
    p.style.display = text === '' ? 'none' : 'block';
  }


  //---------------------------------------------------------------------------------------------------------------
  selectOptionByName(name: string) {
    //-------------------------------------------------------------------------------------------------------------
    this.q_gewuenscht = name;
    this._querschnitte_fuer_typ();
  }

  //---------------------------------------------------------------------------------------------------------------
  getSelectedOptionByName(): string {
    //-------------------------------------------------------------------------------------------------------------
    // über value, nicht über den Index der Kinder: beim Bernoulli-Stab stehen die Optionen in Gruppen
    const el = this.shadowRoot?.getElementById('id_querschnitt') as HTMLSelectElement | null;
    return el?.value ?? '';
  }

  //---------------------------------------------------------------------------------------------------------------
  set_querschnitt_ende(name: string, querschnitte: { name: string, art: number }[]) {
    //-------------------------------------------------------------------------------------------------------------
    // Rubin-Stab: Querschnitt am Stabende, '' = wie am Stabanfang
    const el = this.shadowRoot?.getElementById('id_querschnitt_ende') as HTMLSelectElement | null;
    if (!el) return;
    this.voutenquerschnitte = querschnitte;
    // nur Querschnitte derselben Art wie am Stabanfang
    const anfang = querschnitte.find((q) => q.name === this.getSelectedOptionByName());
    const namen: string[] = [];
    for (const q of querschnitte) {
      if (anfang && q.art === anfang.art) namen.push(q.name);
    }
    if (name !== '' && !namen.includes(name)) namen.push(name);   // unpassenden Querschnitt sichtbar lassen
    el.replaceChildren(new Option(msg('wie am Stabanfang (konstant)'), ''), ...namen.map((n) => new Option(n, n)));
    el.value = name;
  }

  //---------------------------------------------------------------------------------------------------------------
  get_querschnitt_ende(): string {
    //-------------------------------------------------------------------------------------------------------------
    if (this.system !== 0 || !ist_rubinstab(this.get_stabtyp())) return '';
    const el = this.shadowRoot?.getElementById('id_querschnitt_ende') as HTMLSelectElement | null;
    return el?.value ?? '';
  }

  //---------------------------------------------------------------------------------------------------------------
  // Rubin-Stab: Lage der Schwerachse, siehe voute.ts. Eigene Werte e_a und e_e in cm
  set_voute_lage(lage: number, versatz_a: number, versatz_e: number) {
    //-------------------------------------------------------------------------------------------------------------
    const el = this.shadowRoot?.getElementById('id_voute_lage') as HTMLSelectElement | null;
    if (el) el.value = String(lage);
    const el_a = this.shadowRoot?.getElementById('id_versatz_a') as HTMLInputElement | null;
    const el_e = this.shadowRoot?.getElementById('id_versatz_e') as HTMLInputElement | null;
    if (el_a) el_a.value = String(versatz_a);
    if (el_e) el_e.value = String(versatz_e);
    this.show_div();
  }

  //---------------------------------------------------------------------------------------------------------------
  get_voute_lage(): number {
    //-------------------------------------------------------------------------------------------------------------
    if (this.system !== 0 || !ist_rubinstab(this.get_stabtyp())) return VOUTE_MITTE;
    const el = this.shadowRoot?.getElementById('id_voute_lage') as HTMLSelectElement | null;
    const lage = Number(el?.value ?? 0);
    if (lage !== VERSATZ_EIGEN && !this._mit_voute()) return VOUTE_MITTE;      // Ober- und Unterkante gerade nur mit Voute
    return lage;
  }

  //---------------------------------------------------------------------------------------------------------------
  get_versatz(): [number, number] {
    //-------------------------------------------------------------------------------------------------------------
    // e_a und e_e in cm, ein leeres Feld bedeutet null (Schwerachse durch den Knoten)
    if (this.get_voute_lage() !== VERSATZ_EIGEN) return [0.0, 0.0];
    const el_a = this.shadowRoot?.getElementById('id_versatz_a') as HTMLInputElement;
    const el_e = this.shadowRoot?.getElementById('id_versatz_e') as HTMLInputElement;
    const versatz_a = Number(el_a.value.replace(/,/g, '.').trim());
    const versatz_e = Number(el_e.value.replace(/,/g, '.').trim());
    return [versatz_a, versatz_e];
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
    // Stabwerk: alle Stabtypen, Fachwerk: nur Fachwerkstäbe

    this.system = system;
    const sel = this.shadowRoot?.getElementById('id_stabtyp') as HTMLSelectElement | null;
    if (sel) stabtyp_optionen(sel, system, system === 1 ? 1 : 0);
    this.show_div();
  }

  //---------------------------------------------------------------------------------------------------------------
  umfang_anwenden() {
    //-------------------------------------------------------------------------------------------------------------
    this.sprache_aktualisieren();          // Auswahl der Stabtypen
    this.show_div();
  }

  //---------------------------------------------------------------------------------------------------------------
  // Funktionsumfang: ausgeblendet wird nur, was bei diesem Stab auf der Voreinstellung steht. Bei mehreren Stäben wird alles gezeigt,
  // weil die Werte des ersten Stabes für alle übernommen werden
  private _stabtyp_zeigen(): boolean {
    let ueblich = 0;
    if (this.system === 1) ueblich = 1;
    return stabtyp_waehlbar() || this.mehrere || this.get_stabtyp() !== ueblich;
  }

  private _teilung_zeigen(): boolean {
    return teilung_waehlbar() || this.mehrere || this.getNTeil() !== 1;
  }

  //---------------------------------------------------------------------------------------------------------------
  sprache_aktualisieren() {
    const sel = this.shadowRoot?.getElementById('id_stabtyp') as HTMLSelectElement | null;
    if (sel) stabtyp_optionen(sel, this.system);
  }

  //---------------------------------------------------------------------------------------------------------------
  show_div() {
    //-------------------------------------------------------------------------------------------------------------
    // Gelenke, starre Enden usw. für alle außer Fachwerkstäben, Integration nur mit Schichtenquerschnitt

    const shadow = this.shadowRoot;
    const el = shadow?.getElementById('id_div') as HTMLDivElement | null;
    const el_int = shadow?.getElementById('id_div_int') as HTMLDivElement | null;
    if (!el || !el_int) return;
    const typ = this.get_stabtyp();
    const el_typ = shadow?.getElementById('id_div_stabtyp') as HTMLElement | null;
    if (el_typ) el_typ.style.display = this._stabtyp_zeigen() ? 'block' : 'none';
    const el_teilung = shadow?.getElementById('id_div_teilung') as HTMLElement | null;
    if (el_teilung) el_teilung.style.display = this._teilung_zeigen() ? 'block' : 'none';
    el.style.display = (this.system === 0 && !ist_fachwerkstab(typ)) ? 'block' : 'none';
    const bernoulli = this.system === 0 && ist_bernoullistab(typ);
    el_int.style.display = this._mit_schichtquerschnitt() ? 'block' : 'none';
    const el_bernoulli = shadow?.getElementById('id_bernoulli_hinweis') as HTMLElement | null;
    if (el_bernoulli) el_bernoulli.style.display = bernoulli ? 'block' : 'none';
    const el_rubin = shadow?.getElementById('id_rubin_hinweis') as HTMLElement | null;
    if (el_rubin) el_rubin.style.display = this.system === 0 && ist_rubinstab(typ) ? 'block' : 'none';
    const el_ende = shadow?.getElementById('id_div_qs_ende') as HTMLElement | null;
    const voute_zeigen = baustein_sichtbar('voute') || this.get_querschnitt_ende() !== '';
    if (el_ende) el_ende.style.display = this.system === 0 && ist_rubinstab(typ) && voute_zeigen ? 'block' : 'none';
    const el_lage = shadow?.getElementById('id_div_voute_lage') as HTMLElement | null;
    const lage = this.get_voute_lage();
    const lage_zeigen = this.system === 0 && ist_rubinstab(typ) && (voute_zeigen || lage !== VOUTE_MITTE);
    if (el_lage) el_lage.style.display = lage_zeigen ? 'block' : 'none';
    const el_auswahl = shadow?.getElementById('id_voute_lage') as HTMLSelectElement | null;
    if (el_auswahl) {
      for (const option of el_auswahl.options) {                  // Ober- und Unterkante gerade nur mit Voute
        const nur_voute = option.value === String(VOUTE_OBEN_GERADE) || option.value === String(VOUTE_UNTEN_GERADE);
        option.hidden = nur_voute && !this._mit_voute();
        option.disabled = option.hidden;
      }
      el_auswahl.value = String(lage);
    }
    const el_kante = shadow?.getElementById('id_kante_hinweis') as HTMLElement | null;
    if (el_kante) el_kante.style.display = this._mit_voute() && lage !== VERSATZ_EIGEN ? 'block' : 'none';
    const el_versatz = shadow?.getElementById('id_div_versatz') as HTMLElement | null;
    if (el_versatz) el_versatz.style.display = lage === VERSATZ_EIGEN ? 'block' : 'none';
    // Rubin-Stab mit Voute und Bernoulli-Stab mit normalem Querschnitt: vorhandene Bewehrung entfällt (bei mehreren Stäben vielleicht an einem anderen)
    const bw_da = this.bw_vorhanden || (this.mehrere && bewehrungssaetze.length > 0);
    const el_entfaellt = shadow?.getElementById('id_bw_entfaellt') as HTMLElement | null;
    if (el_entfaellt) el_entfaellt.style.display = this._bewehrung_entfaellt() && bw_da ? 'block' : 'none';
    // Bewehrung: Schichtenquerschnitt, Timoshenko-Stab und Rubin-Stab ohne Voute (dort ideelle Querschnittswerte)
    const el_bw = shadow?.getElementById('id_div_bw') as HTMLDivElement | null;
    const bw_zeigen = baustein_sichtbar('bewehrung') || baustein_sichtbar('schicht') || bw_da;
    if (el_bw) el_bw.style.display = this._mit_bewehrung() && bw_zeigen ? 'block' : 'none';
    this._int_hinweis();
  }

  //---------------------------------------------------------------------------------------------------------------
  _stabtyp_geaendert() {
    //-------------------------------------------------------------------------------------------------------------
    // anderer Ansatz: Integration auf die Voreinstellung des neuen Stabtyps setzen
    const int = default_integration(this.get_stabtyp());
    this.set_integration(int.art, int.n);
    this._querschnitte_fuer_typ();
    this.show_div();
  }

  //---------------------------------------------------------------------------------------------------------------
  _int_art_geaendert() {
    //-------------------------------------------------------------------------------------------------------------
    // andere Integrationsart: Anzahl auf die Mindestzahl anheben
    const { art, n } = this.get_integration();
    const n_min = min_int_punkte(this.get_stabtyp(), art, this._veraenderlich());
    if (n < n_min) this.set_integration(art, n_min);
    else this._int_hinweis();
  }

  //---------------------------------------------------------------------------------------------------------------
  _int_hinweis() {
    //-------------------------------------------------------------------------------------------------------------
    const p = this.shadowRoot?.getElementById('id_int_hinweis') as HTMLElement | null;
    if (!p) return;
    const typ = this.get_stabtyp();
    if (!this._mit_schichtquerschnitt()) { p.textContent = ''; return; }
    const { art, n } = this.get_integration();
    const n_min = min_int_punkte(typ, art, this._veraenderlich());
    p.textContent = n < n_min
      ? msg(str`Hinweis: Mit weniger als ${n_min} Stützstellen wird die Steifigkeit auch bei linearem Material nicht exakt integriert.`)
      : '';
  }

  //---------------------------------------------------------------------------------------------------------------
  set_stabtyp(typ: number) {
    //-------------------------------------------------------------------------------------------------------------
    const sel = this.shadowRoot?.getElementById('id_stabtyp') as HTMLSelectElement;
    stabtyp_optionen(sel, this.system, typ);
    this._querschnitte_fuer_typ();
    this.show_div();
  }

  //---------------------------------------------------------------------------------------------------------------
  get_stabtyp() {
    //-------------------------------------------------------------------------------------------------------------
    const sel = this.shadowRoot?.getElementById('id_stabtyp') as HTMLSelectElement | null;
    return Number(sel?.value ?? 0);
  }

  //---------------------------------------------------------------------------------------------------------------
  // Bernoulli-Stab, gewählt ist ein Schichtenquerschnitt
  private _mit_schichtquerschnitt(): boolean {
    return this.system === 0 && hat_schichtquerschnitt(this.get_stabtyp(), this.getSelectedOptionByName());
  }

  private _mit_bewehrung(): boolean {
    if (this.system !== 0) return false;
    if (this._mit_schichtquerschnitt()) return true;
    return ist_ideell_bewehrbar(this.get_stabtyp()) && !this._mit_voute();
  }

  // Rubin-Stab mit einem anderen Querschnitt am Stabende
  private _mit_voute(): boolean {
    const ende = this.get_querschnitt_ende();
    return ende !== '' && ende !== this.getSelectedOptionByName();
  }

  private _bewehrung_entfaellt(): boolean {
    if (this.system !== 0) return false;
    if (ist_rubinstab(this.get_stabtyp())) return this._mit_voute();
    return ist_bernoullistab(this.get_stabtyp()) && !this._mit_schichtquerschnitt();
  }

  private get bw_tabelle(): any { return this.shadowRoot?.getElementById('id_bw_zuordnung'); }

  private _veraenderlich(): boolean {
    // gewählter Querschnitt ist ein über die Stablänge veränderlicher Schichtenquerschnitt
    if (!this._mit_schichtquerschnitt()) return false;
    const name = this.getSelectedOptionByName();
    return !!schichtquerschnitte.find((q) => q.name === name)?.veraenderlich;
  }

  _qs_geaendert() {
    const p = this.shadowRoot?.getElementById('id_p_umgekehrt') as HTMLElement | null;
    if (p) p.style.display = this._veraenderlich() ? 'block' : 'none';
    const ende = this.shadowRoot?.getElementById('id_querschnitt_ende') as HTMLSelectElement | null;
    if (ende) this.set_querschnitt_ende(ende.value, this.voutenquerschnitte);      // Auswahl passend zur Art am Stabanfang
    this.show_div();                       // Integration und Bewehrung hängen auch vom Querschnitt ab
  }

  _bw_geaendert() {
    this.bw_geaendert = true;
    this._bw_fehler();
  }

  //---------------------------------------------------------------------------------------------------------------
  set_schicht_daten(umgekehrt: boolean, bewehrung: TBewehrungZuordnung[], mehrere: boolean) {
    //-------------------------------------------------------------------------------------------------------------
    // nach set_stabtyp und selectOptionByName aufrufen. mehrere: Zuordnungen des ersten Stabes werden gezeigt und nur
    // bei einer Änderung der Tabelle auf alle selektierten Stäbe übertragen
    (this.shadowRoot?.getElementById('id_qs_umgekehrt') as SlCheckbox).checked = umgekehrt;
    const t = this.bw_tabelle;
    t.set_auswahl(1, [{ wert: '', text: '—' }, ...bewehrungssaetze.filter((b) => b.art !== 'spann').map((b) => b.name),
      ...bewehrung.map((z) => z.satz).filter((n) => !bewehrungssaetze.some((b) => b.name === n))]);
    t.set_auswahl(4, [{ wert: 'a', text: msg('Stabanfang') }, { wert: 'e', text: msg('Stabende') }]);
    t.setAttribute('nzeilen', String(Math.max(1, bewehrung.length)));
    if (bewehrung.length === 0) { t.set_wert(1, 1, ''); t.set_wert(1, 2, '0'); t.set_wert(1, 3, ''); t.set_wert(1, 4, 'a'); t.set_wert(1, 5, false); t.set_wert(1, 6, false); }
    bewehrung.forEach((z, i) => {
      t.set_wert(i + 1, 1, z.satz); t.set_wert(i + 1, 2, z.xa); t.set_wert(i + 1, 3, z.xe < 0 ? '' : z.xe);
      t.set_wert(i + 1, 4, z.vom_ende ? 'e' : 'a'); t.set_wert(i + 1, 5, z.verankert_a); t.set_wert(i + 1, 6, z.verankert_e);
    });
    t.clear_undo?.();
    this.bw_geaendert = false;
    this.bw_vorhanden = bewehrung.length > 0;
    this.mehrere = mehrere;
    this._qs_geaendert();
    this._bw_fehler();
  }
  mehrere = false;
  bw_vorhanden = false;  // der Stab (bei mehreren: der erste) hatte beim Öffnen Bewehrung

  private _bw_lesen(): TBewehrungZuordnung[] {
    const t = this.bw_tabelle, liste: TBewehrungZuordnung[] = [];
    const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '.')));
    for (let i = 1; i <= Number(t.nZeilen); i++) {
      const satz = t.get_wert(i, 1);
      if (satz === '') continue;
      const xe = zahl(t.get_wert(i, 3));
      liste.push({ satz, xa: zahl(t.get_wert(i, 2)) || 0, xe: isNaN(xe) ? -1 : xe, vom_ende: t.get_wert(i, 4) === 'e',
        verankert_a: t.get_wert(i, 5) === 'true', verankert_e: t.get_wert(i, 6) === 'true' });
    }
    return liste;
  }

  private _bw_fehler(): string {
    const liste = this._bw_lesen();
    let f = '';
    for (let i = 0; i < liste.length && f === ''; i++) { const e = zuordnung_pruefen(liste[i]); if (e) f = liste[i].satz + ': ' + e; }
    const p = this.shadowRoot?.getElementById('id_bw_fehler');
    if (p) p.textContent = f;
    return f;
  }

  //---------------------------------------------------------------------------------------------------------------
  get_schicht_daten(): { umgekehrt: boolean; bewehrung: TBewehrungZuordnung[] | null } {
    //-------------------------------------------------------------------------------------------------------------
    // bewehrung null: nicht ändern (mehrere Stäbe, Tabelle unverändert) oder Fachwerkstab; Rubin-Stab mit Voute und Bernoulli-Stab
    // mit normalem Querschnitt: ohne Bewehrung, sie wäre hier nicht mehr zu sehen und würde beim Rechnen abgewiesen
    const umgekehrt = this._veraenderlich() && (this.shadowRoot?.getElementById('id_qs_umgekehrt') as SlCheckbox).checked;
    if (this._bewehrung_entfaellt()) return { umgekehrt: false, bewehrung: [] };
    if (!this._mit_bewehrung()) return { umgekehrt: false, bewehrung: null };
    return { umgekehrt, bewehrung: this.mehrere && !this.bw_geaendert ? null : this._bw_lesen() };
  }

  //---------------------------------------------------------------------------------------------------------------
  set_integration(art: number, n: number) {
    //-------------------------------------------------------------------------------------------------------------
    (this.shadowRoot?.getElementById('id_int_art') as HTMLSelectElement).value = String(art);
    (this.shadowRoot?.getElementById('id_n_int') as HTMLInputElement).value = String(n);
    this._int_hinweis();
  }

  //---------------------------------------------------------------------------------------------------------------
  get_integration(): { art: number; n: number } {
    //-------------------------------------------------------------------------------------------------------------
    // Anzahl ganzzahlig zwischen dem Möglichen (Gauss 1, Lobatto 2) und N_INT_MAX
    const art = Number((this.shadowRoot?.getElementById('id_int_art') as HTMLSelectElement)?.value ?? 1);
    let n = Math.round(Number((this.shadowRoot?.getElementById('id_n_int') as HTMLInputElement)?.value.replace(/,/g, '.').trim()));
    if (!isFinite(n)) n = min_int_punkte(this.get_stabtyp(), art);
    n = Math.min(N_INT_MAX, Math.max(min_int_moeglich(art), n));
    return { art, n };
  }
}
