import { LitElement, css, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import { msg, localized, updateWhenLocaleChanges } from '@lit/localize';

import { SlCheckbox, SlRange } from '@shoelace-style/shoelace';
import { stadyn, THIIO_flag, matprop_flag, einflusslinien } from '../pages/rechnen_optionen';
import { nelem_Balken_Bettung } from '../pages/rechnen_zustand';
import { System } from '../pages/globals';
import { hat_schichtstaebe, hat_spannglieder, zustand2_wirkt } from '../pages/ausgabe_schicht';
import { schicht_optionen } from '../pages/schichtenstab';


let scale_factor = 1.0;

export const draw_sg = {
    My: true,
    Vz: true,
    N: true,
    S: false,
    T: false,       // Schubspannung τ(z) im Spannungsschnitt
    HS: false,      // Hauptspannungen und Risse im Schichtenstab
    SP: false,      // Spannglieder: σ_p über die Lauflänge
    EL: true,       // Einflusslinien: Schnittgröße (sonst Verformungen oder das Bild mit Last und Mechanismus)
}

export let draw_group = false;

// Zurücksetzen der Eigenform-Animation in grafik.ts; grafik meldet die Funktion beim Laden an (V3.8.10, ohne Rückimport)
let reset_dyn_eigenformen_hook: (() => void) | null = null;

export function set_reset_dyn_eigenformen_hook(fn: () => void) {
    reset_dyn_eigenformen_hook = fn;
}

function reset_dyn_eigenformen() {
    if (reset_dyn_eigenformen_hook === null) {
        throw new Error('dr-control-panel: reset_dyn_eigenformen nicht angemeldet');
    }
    reset_dyn_eigenformen_hook();
}

// let controller_N: any
// let controller_V: any
// let controller_M: any
@localized()
@customElement('dr-control-panel')
export class drControlPanel extends LitElement {
    show_main = true;
    show_dynamik = false;
    show_optionen = false;

    static get styles() {
        return css`
           #control_panel {
              margin: 1;
              padding: 1;
              font-size: 1rem;
              background-color: #fbd603;
              border: 2px;
              color: red;
              z-index: 90;
              /* border-radius: 3px; */
           }

           .container {
              /* height:100vh; */

              display: grid;
              grid-template-columns: auto auto 5rem;
              /* border-radius: 3px; */
           }
           header {
              /* Farben wie die Tabellen, einstellbar im Tab ꔷꔷꔷ */
              background: var(--table_bg, #b3ae00);
              grid-column-start: 1;
              grid-column-end: 4;
              padding: 5px;
              text-align: left;
           }
           .basis {
              display: block;
           }

           .container > div {
              background: black;
              color: white;
              padding: 5px;
           }

           /* Ausgeblendete Zeilen und Header werden nicht aus dem Layout genommen, sondern auf
              Höhe 0 zusammengeklappt und unsichtbar gemacht. Sie bestimmen so weiterhin die
              Spaltenbreite mit, und das Panel ist offen wie geschlossen immer gleich breit
              (so breit wie im voll aufgeklappten Zustand der jeweiligen Sprache).
              Das Ein-/Ausblenden im Code per style.display bleibt unverändert. */
           .container > div:not([style*='display: block']),
           .container > header.dynamik:not([style*='display: block']),
           .container > header.optionen:not([style*='display: block']) {
              display: block !important;
              visibility: hidden;
              height: 0;
              padding-top: 0;
              padding-bottom: 0;
              overflow: hidden;
           }
           .item1 {
              grid-column-start: 1;
              grid-column-end: 3;
           }

           .zeile {
              margin: 0px;
           }

           .zeile_optionen {
              margin: 0px;
           }

           .zeile_dynamik {
              margin: 0px;
           }

           .zeile_thiio {
              margin: 0px;
           }

           .zeile_pruefen {
              margin: 0px;
           }

           .zeile_N {
              margin: 0px;
           }

           .zeile_V {
              margin: 0px;
           }
           .zeile_M {
              margin: 0px;
           }
           .zeile_S {
              margin: 0px;
           }
           .zeile_disp {
              margin: 0px;
           }

           .zeile_bettung {
              margin: 0px;
           }

           .zeile_basics {
              margin: 0px;
           }

           /* Bauzustände „nein“ (Tab Haupt): Zeile „Zuwachs der Bauphase“ ausblenden; !important, weil
              showBasics() usw. display direkt am Element setzen */
           :host([ohne_bau]) .zeile_bau {
              display: none !important;
           }

           /* kleinster Funktionsumfang (umfang.ts): ohne Spannungen und Optionen */
           :host([grundumfang]) .container > .zeile_S,
           :host([grundumfang]) .container > header.optionen,
           :host([grundumfang]) .container > .zeile_optionen {
              display: none !important;
           }

           button {
              width: 100%;
              color: var(--table_fg, black);
              background-color: transparent;
              border: 0px;
              font-size: 1rem;
              text-align: left;
           }

           button:hover {
              color: yellow;
           }

           header button {
              display: flex;
              align-items: center;
              gap: 0.4em;
           }

           .chevron {
              flex-shrink: 0;
              transition: transform 0.15s ease-in-out;
           }

           button[aria-expanded='true'] .chevron {
              transform: rotate(90deg);
           }
        `;
    }

    constructor() {
        super();
        updateWhenLocaleChanges(this);
    }

    private _observer: MutationObserver | null = null;

    firstUpdated() {
        // Die Zeilen werden an vielen Stellen direkt über style.display ein-/ausgeblendet.
        // Die Pfeile im Header folgen daher der tatsächlichen Sichtbarkeit.
        const container = this.shadowRoot?.querySelector('.container');
        if (container) {
            this._observer = new MutationObserver(() => this._updateArrows());
            this._observer.observe(container, { attributes: true, attributeFilter: ['style'], subtree: true });
        }
        this._updateArrows();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._observer?.disconnect();
        this._observer = null;
    }

    _updateArrows() {
        const isOpen = (selector: string) => {
            const elall = this.shadowRoot?.querySelectorAll(selector);
            if (!elall) return false;
            for (let el of elall) {
                if ((el as HTMLElement).style.display === 'block') return true;
            }
            return false;
        };
        const setExpanded = (id: string, open: boolean) => {
            const button = this.shadowRoot?.getElementById(id);
            if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        setExpanded('id_header_button', isOpen('.zeile'));
        setExpanded('id_dynamik_button', isOpen('.zeile_dynamik'));
        setExpanded('id_optionen_button', isOpen('.zeile_optionen'));
    }

    //----------------------------------------------------------------------------------------------

    render() {
        return html`
         <div class="container">
            <header class='basis'>
               <button @click="${this._click_header}" id="id_header_button" aria-expanded="false">
                <svg class="chevron" xmlns="http://www.w3.org/2000/svg" width="0.9rem" height="0.9rem" viewBox="0 0 100 100" aria-hidden="true">
                <path d="M35 15 70 50 35 85" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                  ${msg('Bedienfeld')}
               </button>
            </header>

            <div class="item1 zeile zeile_basics zeile_pruefen">${msg('Beschriftung')}</div>
            <div class="zeile zeile_basics zeile_pruefen">
               <sl-checkbox
                  id="id_beschriftung"
                  @sl-change="${this._checkbox_beschriftung}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_basics zeile_pruefen">${msg('Systemlinien')}</div>
            <div class="zeile zeile_basics zeile_pruefen">
               <sl-checkbox
                  checked
                  id="id_systemlinien"
                  @sl-change="${this._checkbox_systemlinien}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_EL" title="${msg('Ohne Häkchen bei Schnittgrößen und Verformungen siehst du die wandernde Last und den Mechanismus.')}">${msg('Schnittgrößen')}</div>
            <div class="zeile zeile_EL">
               <sl-checkbox
                  checked
                  id="id_einflusslinie"
                  @sl-change="${this._checkbox_einflusslinie}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_disp">${msg('Verformungen')}</div>
            <div class="zeile zeile_disp">
               <sl-checkbox
                  id="id_verformungen"
                  @sl-change="${this._checkbox_verformungen}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_N">${msg('Normalkraft')}</div>
            <div class="zeile zeile_N">
               <sl-checkbox
                  id="id_normalkraft"
                  @sl-change="${this._checkbox_normalkraft}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_V">${msg('Querkraft')}</div>
            <div class="zeile zeile_V">
               <sl-checkbox
                  id="id_querkraft"
                  @sl-change="${this._checkbox_querkraft}"
               ></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_M">${msg('Moment')}</div>
            <div class="zeile zeile_M">
               <sl-checkbox id="id_moment" @sl-change="${this._checkbox_moment}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_S" title="${msg('Mit der Maus: Verlauf der Normalspannung σ über die Querschnittshöhe an der Stelle des Cursors (Zug blau, Druck rot), beim Schichtenstab mit den Spannungen von Betonstahl σs und Spannglied σp. Wähle dafür einen einzelnen Lastfall, eine Kombination oder eine Bauphase.')}">${msg('Spannungen σ')}</div>
            <div class="zeile zeile_S">
               <sl-checkbox id="id_spannungen" @sl-change="${this._checkbox_spannungen}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_S" title="${msg('Mit der Maus: Verlauf der Schubspannung τ über die Querschnittshöhe an der Stelle des Cursors (grün, eigener Maßstab). Rechteck, TQ, Polygon, I-Querschnitt, Rohr und Vollkreis: τ = V S/(I b); Schichtenstab: τ b = −dF/dx aus dem Gleichgewicht am Stabstück, im gerissenen Bereich konstant.')}">${msg('Schubspannungen τ')}</div>
            <div class="zeile zeile_S">
               <sl-checkbox id="id_schubspannungen" @sl-change="${this._checkbox_schub}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_bettung" title="${msg('Bodenpressung p = k₀ w − k₁ w″ an den gebetteten Stäben (Druck auf der Unterseite, Seite der gestrichelten Faser), Ausgabe mit dem Vorzeichen −p wie in der Tabelle. Mit der Maus Werte anzeigen.')}">${msg('Bodenpressung')}</div>
            <div class="zeile zeile_bettung">
               <sl-checkbox id="id_bodenpressung" @sl-change="${this._checkbox_bodenpressung}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_HS" title="${msg('Schichtenstab: Hauptspannungen im Beton (Zug blau, Druck rot) und Risse (schwarz) senkrecht zu σ1, wo σ1 ≥ f_ctm. Ohne „Zustand II“ linear, also ungerissen; mit „Zustand II“ Biegerisse senkrecht zur Stabachse, wo der Beton gerissen ist. τ aus dem Gleichgewicht am Stabstück. Nichtlinear gerechnet sind die Risse immer dabei. Mit der Maus Werte anzeigen.')}">${msg('Hauptspannungen, Risse')}</div>
            <div class="zeile zeile_HS">
               <sl-checkbox id="id_hauptspannungen" @sl-change="${this._checkbox_hauptspannungen}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_Z2" title="${msg('Schichtenstab: Spannungen, Spannungsschnitt und Hauptspannungen im gerissenen Zustand (Nachlauf): Beton mit Riss bei f_ctm und Parabel nach EC 2 auf Druck, Betonstahl bilinear, je Querschnitt iteriert. Die Schnittgrößen kommen noch aus der linearen Rechnung. Ohne Betonklasse: Beton ohne Zugfestigkeit, auf Druck linear.')}">${msg('Zustand II (gerissen)')}</div>
            <div class="zeile zeile_Z2">
               <sl-checkbox id="id_zustand2" @sl-change="${this._checkbox_zustand2}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_SP" title="${msg('Spannglieder: σ_p entlang der Stäbe (Fläche, je Spannglied eine Farbe) und die eingeprägte Vorspannung σ_p0 mit Übertragungslänge (gestrichelt); der Abstand ist Δσ_p aus dem Verbund. Mit der Maus Werte anzeigen.')}">${msg('Spannglieder')} σ<sub>p</sub></div>
            <div class="zeile zeile_SP">
               <sl-checkbox id="id_spannglieder" @sl-change="${this._checkbox_spannglieder}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_thiio">${msg('Knickfigur')}</div>
            <div class="zeile  zeile_thiio">
               <sl-checkbox id="id_knickfigur" @sl-change="${this._checkbox_knickfigur}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_thiio">${msg('Schiefstellung')}</div>
            <div class="zeile zeile_thiio">
               <sl-checkbox id="id_schiefstellung" @sl-change="${this._checkbox_schiefstellung}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_thiio">${msg('Stabvorverformung')}</div>
            <div class="zeile zeile_thiio">
               <sl-checkbox id="id_stabvorverformung" @sl-change="${this._checkbox_stabvorverformung}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_kurve" id="id_kurve_label">${msg('Last-Verformungs-Kurve')}</div>
            <div class="zeile zeile_kurve">
               <sl-checkbox id="id_kurve" checked @sl-change="${this._checkbox_kurve}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_basics">${msg('Skalierung')}</div>
            <div class="zeile zeile_basics">
               <sl-range min="0.1" max="2.5" step="0.1" value="1.0" id="id_skalierung" @sl-change="${this._range_skalierung}"></sl-range>
            </div>

            <div class="item1 zeile zeile_basics zeile_pruefen">${msg('Lasten anzeigen')}</div>
            <div class="zeile zeile_basics zeile_pruefen">
               <sl-checkbox id="id_lasten" checked @sl-change="${this._checkbox_lasten}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_basics">${msg('Lagerkräfte anzeigen')}</div>
            <div class="zeile zeile_basics">
               <sl-checkbox id="id_lager" checked @sl-change="${this._checkbox_lager}"></sl-checkbox>
            </div>

            <div class="item1 zeile zeile_basics zeile_bau" title="${msg('Bauphasen: Verformungen, Zustandslinien und Lagerkräfte nur aus dieser Phase (Differenz zum Ausgangszustand der Kombination)')}">${msg('Zuwachs der Bauphase')}</div>
            <div class="zeile zeile_basics zeile_bau">
               <sl-checkbox id="id_bau_zuwachs" @sl-change="${this._checkbox_bau_zuwachs}"></sl-checkbox>
            </div>


            <header class='dynamik'>
             <button @click="${this._click_dynamik}" id="id_dynamik_button" aria-expanded="false">
                <svg class="chevron" xmlns="http://www.w3.org/2000/svg" width="0.9rem" height="0.9rem" viewBox="0 0 100 100" aria-hidden="true">
                <path d="M35 15 70 50 35 85" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                  ${msg('Dynamik')}
               </button>
            </header>


            <div class="item1 zeile_dynamik">${msg('Eigenformen')}</div>
            <div class="zeile_dynamik">
               <sl-checkbox id="id_eigenformen" @sl-change="${this._checkbox_eigenformen}"></sl-checkbox>
            </div>

            <div class="item1 zeile_dynamik">${msg('animate Eigenformen')}</div>
            <div class="zeile_dynamik">
               <sl-checkbox id="id_animate_eigenformen" @sl-change="${this._checkbox_animate_eigenformen}"></sl-checkbox>
            </div>

            <div class="item1 zeile_dynamik" title="${msg('animierte Eigenform: beide Extremlagen (±Amplitude) als gestrichelte Linien')}">${msg('Hüllkurve')}</div>
            <div class="zeile_dynamik">
               <sl-checkbox id="id_huellkurve_eigenform" @sl-change="${this._checkbox_huellkurve_eigenform}"></sl-checkbox>
            </div>

            <div class="item1 zeile_dynamik nur_zv" title="${msg('Zeitverlauf mit Bodenverschiebung aus der Aufzeichnung: System um u_g(t) verschoben zeichnen')}">${msg('Bewegung absolut')}</div>
            <div class="zeile_dynamik nur_zv">
               <sl-checkbox id="id_zv_absolut" @sl-change="${this._checkbox_zv_absolut}"></sl-checkbox>
            </div>

            <div class="item1 zeile_dynamik nur_zv" title="${msg('Zeitverlauf: größte und kleinste Schnittgröße über die ganze Zeit (Hüllkurven) als Linien zur Zustandslinie')}">${msg('max/min-Linien')}</div>
            <div class="zeile_dynamik nur_zv">
               <sl-checkbox id="id_zv_huellkurven" @sl-change="${this._checkbox_zv_huellkurven}"></sl-checkbox>
            </div>

            <div class="item1 zeile_dynamik">${msg('Massen anzeigen')}</div>
            <div class="zeile_dynamik">
               <sl-checkbox id="id_knotenmassen" @sl-change="${this._checkbox_knotenmassen}"></sl-checkbox>
            </div>

            <header class='optionen'>
             <button @click="${this._click_optionen}" id="id_optionen_button" aria-expanded="false">
                <svg class="chevron" xmlns="http://www.w3.org/2000/svg" width="0.9rem" height="0.9rem" viewBox="0 0 100 100" aria-hidden="true">
                <path d="M35 15 70 50 35 85" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                  ${msg('Optionen')}
               </button>
            </header>


            <div class="item1 zeile_optionen">${msg('Umriss anzeigen')}</div>
            <div class="zeile_optionen">
               <sl-checkbox id="id_umriss" @sl-change="${this._checkbox_umriss}"></sl-checkbox>
            </div>


            <div class="item1 zeile_optionen" title="${msg('bei „alle Kombinationen“ und Umhüllenden unter den max/min-Linien die Zustandsflächen bzw. Biegelinien der einzelnen Kombinationen')}">${msg('Flächen aller Kombinationen')}</div>
            <div class="zeile_optionen">
               <sl-checkbox id="id_alle_flaechen" @sl-change="${this._checkbox_alle_flaechen}"></sl-checkbox>
            </div>

            <div class="item1 zeile_optionen">${msg('Gesamtverformung')}</div>
            <div class="zeile_optionen">
                <sl-checkbox id="id_gesamtverformung" @sl-change="${this._checkbox_gesamtverformung}"></sl-checkbox>
            </div>

            <div class="item1 zeile_optionen">${msg('Gleichgewicht SG')}</div>
            <div class="zeile_optionen">
                <sl-checkbox id="id_gleichgewicht_SG" checked @sl-change="${this._checkbox_gleichgewicht_SG}"></sl-checkbox>
            </div>
        </div>
      `;
    }

    _click_header() {
        console.log('_click_header()');
        let elall = this.shadowRoot?.querySelectorAll('.zeile');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        elall = this.shadowRoot?.querySelectorAll('.zeile');
        if (elall) {
            for (let el of elall) {
                if (this.show_main) {
                    (el as HTMLElement).style.display = 'none';
                } else {
                    (el as HTMLElement).style.display = 'block';
                }
            }
            if (this.show_main) {
                this.show_optionen = true;
                if (stadyn > 0) {
                    this.show_dynamik = true;
                    this._click_dynamik();
                }
                this._click_optionen();
                this._showHeaders(false);
            } else {
                this._showHeaders(true);
            }

            this.showController_thiio(false);
            if (THIIO_flag !== 0 && !this.show_main) {
                this.showController_thiio(true);
            }
            this.showController(!this.show_main && (THIIO_flag !== 0 || matprop_flag > 0 || stadyn === 1), 'kurve');
            this.showController(!this.show_main && stadyn !== 1 && hat_schichtstaebe(), 'HS');
            this.showController(!this.show_main && stadyn !== 1 && zustand2_wirkt(), 'Z2');
            this.showController(!this.show_main && stadyn !== 1 && hat_spannglieder(), 'SP');
            this.showController(!this.show_main && stadyn !== 1 && hat_bettung(), 'bettung');
            this.kurve_label();

            if (System !== 0) {   // Fachwerk: keine Querkraft und kein Moment
                this.showController(false, 'V');
                this.showController(false, 'M');
            }

            this.showController(false, 'EL');
            if (einflusslinien && !this.show_main) this.nur_einflusslinien();
            this.show_main = !this.show_main;
        }
    }

    // Funktionsumfang verkleinert: Spannungen und Optionen auf die Voreinstellung, sonst wirkten sie unsichtbar weiter
    optionen_zuruecksetzen() {
        const haken: [string, boolean, () => void][] = [
            ['id_spannungen', false, () => this._checkbox_spannungen()],
            ['id_schubspannungen', false, () => this._checkbox_schub()],
            ['id_umriss', false, () => this._checkbox_umriss()],
            ['id_alle_flaechen', false, () => this._checkbox_alle_flaechen()],
            ['id_gesamtverformung', false, () => this._checkbox_gesamtverformung()],
            ['id_gleichgewicht_SG', true, () => this._checkbox_gleichgewicht_SG()],
        ];
        for (const [id, voreinstellung, umschalten] of haken) {
            const el = this.shadowRoot?.getElementById(id) as SlCheckbox | null;
            if (!el || el.checked === voreinstellung) continue;
            el.checked = voreinstellung;
            umschalten();
        }
    }

    // Einflusslinien: keine Schnittgrößen, Lasten und Lagerkräfte des Hilfszustands
    nur_einflusslinien() {
        for (const name of ['N', 'V', 'M', 'S', 'kurve', 'HS', 'Z2', 'SP', 'bettung']) this.showController(false, name);
        for (const id of ['id_lasten', 'id_lager', 'id_bau_zuwachs']) {
            const zeile = this.shadowRoot?.getElementById(id)?.parentElement as HTMLElement | null;
            if (!zeile) continue;
            zeile.style.display = 'none';
            (zeile.previousElementSibling as HTMLElement).style.display = 'none';
        }
        this.showHeader_optionen(false);
        this.showHeader_dynamik(false);
        this.showController(true, 'EL');
        const el = this.shadowRoot?.getElementById('id_verformungen') as SlCheckbox;
        if (el.checked) this._setController_EL(false);
    }


    _click_optionen() {
        console.log('_click_header()');
        let elall = this.shadowRoot?.querySelectorAll('.zeile_optionen');
        if (elall) {
            for (let el of elall) {
                if (this.show_optionen) {
                    (el as HTMLElement).style.display = 'none';
                } else {
                    (el as HTMLElement).style.display = 'block';
                }
            }
            this.show_optionen = !this.show_optionen;
        }
    }


    _click_dynamik() {
        console.log('_click_header()');
        let elall = this.shadowRoot?.querySelectorAll('.zeile_dynamik');
        if (elall) {
            for (let el of elall) {
                // Zeilen nur für den Zeitverlauf (Klasse nur_zv) bei Eigenwerten und „statisch + Erdbeben“ nicht zeigen
                const zeigen = !this.show_dynamik && (stadyn === 1 || !el.classList.contains('nur_zv'));
                (el as HTMLElement).style.display = zeigen ? 'block' : 'none';
            }
            this.show_dynamik = !this.show_dynamik;
        }
    }

    _checkbox_beschriftung() {
        let el = this.shadowRoot?.getElementById('id_beschriftung') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event('draw_label_grafik'));
        }
    }

    _checkbox_systemlinien() {
        let el = this.shadowRoot?.getElementById('id_systemlinien') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event('draw_systemlinien_grafik'));
        }
    }

    _checkbox_verformungen() {
        let el = this.shadowRoot?.getElementById('id_verformungen') as SlCheckbox;
        if (el) {
            if (einflusslinien && el.checked) this._setController_EL(false);
            window.dispatchEvent(new Event('draw_verformungen_grafik'));
        }
    }

    _checkbox_einflusslinie() {
        // Einflusslinien: Schnittgrößen und Verformungen schließen sich aus
        const el = this.shadowRoot?.getElementById('id_einflusslinie') as SlCheckbox;
        draw_sg.EL = el.checked;
        const el_verformungen = this.shadowRoot?.getElementById('id_verformungen') as SlCheckbox;
        if (el.checked && el_verformungen.checked) {
            el_verformungen.checked = false;
            window.dispatchEvent(new Event('draw_verformungen_grafik'));      // schaltet um und zeichnet
        } else {
            window.dispatchEvent(new Event('draw_einflusslinie_grafik'));
        }
    }

    _checkbox_normalkraft() {
        let el = this.shadowRoot?.getElementById('id_normalkraft') as SlCheckbox;
        console.log("Normalkraft el.checked", el.checked)
        if (draw_group) {
            draw_sg.N = false;
            window.dispatchEvent(new Event("draw_normalkraftlinien_grafik"));
        } else {
            draw_group = true;
            this._setController_V(false);
            this._setController_M(false);
            this._setController_S(false);
            draw_group = false;
            draw_sg.N = el.checked;
            window.dispatchEvent(new Event("draw_normalkraftlinien_grafik"));
        }
    }

    _checkbox_querkraft() {
        let el = this.shadowRoot?.getElementById('id_querkraft') as SlCheckbox;
        if (draw_group) {
            draw_sg.Vz = false;
            window.dispatchEvent(new Event("draw_querkraftlinien_grafik"));
        } else {
            draw_group = true;
            this._setController_N(false);
            this._setController_M(false);
            this._setController_S(false);
            draw_group = false;
            draw_sg.Vz = el.checked;
            window.dispatchEvent(new Event("draw_querkraftlinien_grafik"));
        }
    }

    _checkbox_moment() {
        let el = this.shadowRoot?.getElementById('id_moment') as SlCheckbox;
        if (draw_group) {
            draw_sg.My = false;
            window.dispatchEvent(new Event("draw_momentenlinien_grafik"));
        } else {
            draw_group = true;
            this._setController_N(false);
            this._setController_V(false);
            this._setController_S(false);
            draw_group = false;
            draw_sg.My = el.checked;
            window.dispatchEvent(new Event("draw_momentenlinien_grafik"));
        }

    }

    _checkbox_spannungen() {
        let el = this.shadowRoot?.getElementById('id_spannungen') as SlCheckbox;
        if (draw_group) {
            draw_sg.S = false;
            window.dispatchEvent(new Event("draw_spannungen_grafik"));
        } else {
            draw_group = true;
            this._setController_N(false);
            this._setController_V(false);
            this._setController_M(false);
            draw_group = false;
            draw_sg.S = el.checked;
            window.dispatchEvent(new Event("draw_spannungen_grafik"));
        }
    }

    _checkbox_zustand2() {
        const el = this.shadowRoot?.getElementById('id_zustand2') as SlCheckbox;
        schicht_optionen.gerissen = el.checked;
        window.dispatchEvent(new Event("draw_hauptspannungen_grafik"));
    }

    // nach der Rechnung: „Zustand II (gerissen)“ ausblenden und abwählen, wenn das Häkchen nichts bewirkt
    zustand2_pruefen() {
        if (zustand2_wirkt()) return;
        this.showController(false, 'Z2');
        const el = this.shadowRoot?.getElementById('id_zustand2') as SlCheckbox | null;
        if (el && el.checked) {
            el.checked = false;
            this._checkbox_zustand2();
        }
    }

    _checkbox_schub() {
        const el = this.shadowRoot?.getElementById('id_schubspannungen') as SlCheckbox;
        draw_sg.T = el.checked;
        window.dispatchEvent(new Event("draw_spannungen_grafik"));
    }

    _checkbox_bodenpressung() {
        window.dispatchEvent(new Event("draw_bodenpressung_grafik"));
    }

    _checkbox_spannglieder() {
        const el = this.shadowRoot?.getElementById('id_spannglieder') as SlCheckbox;
        draw_sg.SP = el.checked;
        window.dispatchEvent(new Event("draw_hauptspannungen_grafik"));
    }

    _checkbox_hauptspannungen() {
        const el = this.shadowRoot?.getElementById('id_hauptspannungen') as SlCheckbox;
        draw_sg.HS = el.checked;
        window.dispatchEvent(new Event("draw_hauptspannungen_grafik"));
    }

    /** Dynamik: die Kurve ist der Zeitverlauf (Stufe 5c) */
    kurve_label() {
        const el = this.shadowRoot?.getElementById('id_kurve_label');
        if (el) el.textContent = stadyn === 1 ? msg('Zeitverlaufskurve') : msg('Last-Verformungs-Kurve');
    }

    _checkbox_zv_absolut() {
        window.dispatchEvent(new Event("draw_zv_absolut_grafik"));
    }

    _checkbox_bau_zuwachs() {
        window.dispatchEvent(new Event("draw_bau_zuwachs_grafik"));
    }

    _checkbox_zv_huellkurven() {
        window.dispatchEvent(new Event("draw_zv_huellkurven_grafik"));
    }

    /** Zeitverlauf abspielen: Verformungen einschalten, falls nichts vom Zustand gezeigt wird */
    verformungen_einschalten() {
        const el = this.shadowRoot?.getElementById('id_verformungen') as SlCheckbox;
        if (el && !el.checked) {
            el.checked = true;
            window.dispatchEvent(new Event('draw_verformungen_grafik'));
        }
    }

    _checkbox_kurve() {
        window.dispatchEvent(new Event("draw_kurve_grafik"));
    }
    _checkbox_lasten() {
        let el = this.shadowRoot?.getElementById('id_lasten') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_lasten_grafik"));
        }
    }

    _checkbox_lager() {
        let el = this.shadowRoot?.getElementById('id_lager') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_lagerkraefte_grafik"));
        }
    }

    _checkbox_umriss() {
        let el = this.shadowRoot?.getElementById('id_umriss') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_umriss_grafik"));
        }
    }

    _checkbox_alle_flaechen() {
        window.dispatchEvent(new Event("draw_alle_flaechen_grafik"));
    }

    _checkbox_gesamtverformung() {
        let el = this.shadowRoot?.getElementById('id_gesamtverformung') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_gesamtverformung_grafik"));
        }
    }

    _checkbox_gleichgewicht_SG() {
        let el = this.shadowRoot?.getElementById('id_gleichgewicht_SG') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_gleichgewicht_SG_grafik"));
        }
    }

    _checkbox_knickfigur() {
        let el = this.shadowRoot?.getElementById('id_knickfigur') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_eigenformen_grafik"));
        }
    }

    _checkbox_schiefstellung() {
        let el = this.shadowRoot?.getElementById('id_schiefstellung') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_schiefstellung_grafik"));
        }
    }

    _checkbox_stabvorverformung() {
        let el = this.shadowRoot?.getElementById('id_stabvorverformung') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_stabvorverformung_grafik"));
        }
    }

    _checkbox_eigenformen() {
        let el = this.shadowRoot?.getElementById('id_eigenformen') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_dyn_eigenformen_grafik"));
        }
    }

    _checkbox_animate_eigenformen() {
        let el = this.shadowRoot?.getElementById('id_animate_eigenformen') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_dyn_animate_eigenformen_grafik"));
        }
    }

    _checkbox_huellkurve_eigenform() {
        window.dispatchEvent(new Event("draw_dyn_huellkurve_grafik"));
    }

    _checkbox_knotenmassen() {
        let el = this.shadowRoot?.getElementById('id_knotenmassen') as SlCheckbox;
        if (el) {
            window.dispatchEvent(new Event("draw_knotenmassen_grafik"));
        }
    }

    _range_skalierung() {
        let el = this.shadowRoot?.getElementById('id_skalierung') as SlRange;
        console.log("skalierung", el.value)
        scale_factor = el.value;
        window.dispatchEvent(new Event("scale_factor"));
    }

    _setController_N(_wert: Boolean) {
        let el = this.shadowRoot?.getElementById('id_normalkraft') as SlCheckbox;
        el.removeAttribute('checked')
        draw_sg.N = false;
    }

    _setController_V(_wert: Boolean) {
        let el = this.shadowRoot?.getElementById('id_querkraft') as SlCheckbox;
        el.removeAttribute('checked')
        draw_sg.Vz = false;
    }
    _setController_M(_wert: Boolean) {
        let el = this.shadowRoot?.getElementById('id_moment') as SlCheckbox;
        el.removeAttribute('checked')
        draw_sg.My = false;
    }
    _setController_S(_wert: Boolean) {
        let el = this.shadowRoot?.getElementById('id_spannungen') as SlCheckbox;
        el.removeAttribute('checked')
        el.checked = false;
        draw_sg.S = false;
    }

    _setController_EL(wert: boolean) {
        const el = this.shadowRoot?.getElementById('id_einflusslinie') as SlCheckbox;
        el.checked = wert;
        draw_sg.EL = wert;
    }

    showController_thiio(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.zeile_thiio');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }

    showController(wert: Boolean, art: string) {
        let elall = this.shadowRoot?.querySelectorAll('.zeile_' + art);
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }

    showBasics(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.zeile');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        elall = this.shadowRoot?.querySelectorAll('.zeile_dynamik');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        elall = this.shadowRoot?.querySelectorAll('.zeile_basics');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }

    onlyHeader() {
        let elall = this.shadowRoot?.querySelectorAll('.zeile');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        elall = this.shadowRoot?.querySelectorAll('.zeile_dynamik');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }

        elall = this.shadowRoot?.querySelectorAll('.zeile_optionen');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        this.show_optionen = false;
    }

    showPruefen(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.zeile');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        elall = this.shadowRoot?.querySelectorAll('.zeile_dynamik');
        if (elall) {
            for (let el of elall) {
                (el as HTMLElement).style.display = 'none';
            }
        }
        this.showHeader_dynamik(false);
        reset_dyn_eigenformen();

        elall = this.shadowRoot?.querySelectorAll('.zeile_pruefen');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }

    _showHeaders(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.optionen');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
        if (stadyn === 0) wert = false;
        elall = this.shadowRoot?.querySelectorAll('.dynamik');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }
    showHeader_optionen(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.optionen');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }
    showHeader_dynamik(wert: Boolean) {
        let elall = this.shadowRoot?.querySelectorAll('.dynamik');
        if (elall) {
            for (let el of elall) {
                if (wert) {
                    (el as HTMLElement).style.display = 'block';
                } else {
                    (el as HTMLElement).style.display = 'none';
                }
            }
        }
    }
    resetController_dyn_eigenform() {
        let el = this.shadowRoot?.getElementById('id_eigenformen') as SlCheckbox;
        el.removeAttribute('checked')
        el = this.shadowRoot?.getElementById('id_animate_eigenformen') as SlCheckbox;
        el.removeAttribute('checked')
        el = this.shadowRoot?.getElementById('id_huellkurve_eigenform') as SlCheckbox;
        el.removeAttribute('checked')
    }

    resetControllers() {
        this._setController_N(false);
        this._setController_V(false);
        this._setController_M(false);
        this._setController_S(false);
        this._setController_EL(true);
        const el_t = this.shadowRoot?.getElementById('id_schubspannungen') as SlCheckbox;
        if (el_t) el_t.checked = false;
        draw_sg.T = false;
        let el = this.shadowRoot?.getElementById('id_verformungen') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_knickfigur') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_schiefstellung') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_stabvorverformung') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_eigenformen') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_animate_eigenformen') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_huellkurve_eigenform') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_knotenmassen') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_zv_absolut') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_zv_huellkurven') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_bau_zuwachs') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_gesamtverformung') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_umriss') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_bodenpressung') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_alle_flaechen') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_gleichgewicht_SG') as SlCheckbox;
        el.checked = true;
        el = this.shadowRoot?.getElementById('id_lager') as SlCheckbox;
        el.checked = true;
        el = this.shadowRoot?.getElementById('id_lasten') as SlCheckbox;
        el.checked = true;
        el = this.shadowRoot?.getElementById('id_beschriftung') as SlCheckbox;
        el.checked = false;
        el = this.shadowRoot?.getElementById('id_systemlinien') as SlCheckbox;
        el.checked = true;
        el = this.shadowRoot?.getElementById('id_kurve') as SlCheckbox;
        el.checked = true;

        this.onlyHeader();
        this.showHeader_optionen(false);
        this.showHeader_dynamik(false);
    }
}

//--------------------------------------------------------------------------------------------------------
export function get_scale_factor() {
    //----------------------------------------------------------------------------------------------------
    return scale_factor;

}


//--------------------------------------------------------------------------------------------------------
export function show_controller_results(wert: boolean) {
    //----------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).showBasics(wert);
            (shad).showController(wert, 'N');
            (shad).showController(wert, 'S');
            if (System === 0) {
                (shad).showController(wert, 'V');
                (shad).showController(wert, 'M');
            }
            (shad).showController(wert, 'disp');
            (shad).showHeader_optionen(wert);
            if (stadyn > 0) (shad).showHeader_dynamik(true);
            else (shad).showHeader_dynamik(false);

            if (THIIO_flag === 0) (shad).showController_thiio(false);
            else (shad).showController_thiio(true);
            (shad).showController(wert && (THIIO_flag !== 0 || matprop_flag > 0 || stadyn === 1), 'kurve');
            (shad).showController(wert && stadyn !== 1 && hat_schichtstaebe(), 'HS');
            (shad).showController(wert && stadyn !== 1 && zustand2_wirkt(), 'Z2');
            (shad).showController(wert && stadyn !== 1 && hat_spannglieder(), 'SP');
            (shad).kurve_label();
            if (einflusslinien && wert) (shad).nur_einflusslinien();

        }
    }

}


//--------------------------------------------------------------------------------------------------------
export function zustand2_zeile_pruefen() {
    //----------------------------------------------------------------------------------------------------

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    const panel = shadow?.getElementById('id_control_panel') as drControlPanel | null | undefined;
    if (panel) panel.zustand2_pruefen();
}


//--------------------------------------------------------------------------------------------------------
export function show_controller_truss(wert: boolean) {
    //----------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).showController(wert, 'V');
            (shad).showController(wert, 'M');
        }
    }

}


//--------------------------------------------------------------------------------------------------------
export function show_controller_bettung(wert: boolean) {
    //----------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).showController(wert, 'bettung');
        }
    }

}

//--------------------------------------------------------------------------------------------------------
export function show_controller_pruefen(wert: boolean) {
    //----------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).showPruefen(wert);
        }
    }

}

//--------------------------------------------------------------------------------------------------------
export function reset_gui() {
    //----------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).resetControllers();
        }
    }
}


//--------------------------------------------------------------------------------------------------------
export function reset_panel_dyn_eigenformen() {
    //----------------------------------------------------------------------------------------------------
    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        let shad = shadow.getElementById('id_control_panel') as drControlPanel;
        if (shad) {
            (shad).resetController_dyn_eigenform();
        }
    }
}

//--------------------------------------------------------------------------------------------------------
export function verformungen_einschalten() {
    //----------------------------------------------------------------------------------------------------
    const shad = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_control_panel') as drControlPanel | null;
    shad?.verformungen_einschalten();
}

// gebettete Stäbe (k_0 oder Schubbettung k_1) im gerechneten System: Zeile „Bodenpressung“ im Bedienfeld
function hat_bettung(): boolean {
    return nelem_Balken_Bettung > 0
}
