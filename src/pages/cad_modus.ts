// Eingabemodus der CAD-Buttons (buttons_control) und Bearbeitungszustand (picked_obj, index_stab, Knotenverformung).
// Aus cad_buttons.ts ausgelagert (V3.8.8), damit Zeichen- und Werkzeugmodule cad_buttons.ts nicht importieren.
// cad_buttons.ts meldet init_obj_mode, cad_select.ts die Mehrfachauswahl beim Laden an.
import {
    rubberband_drawn, rubberband, set_rubberband_drawn, masslinien_drawn, masslinien_band, set_masslinien_drawn, timer,
} from './cad_zustand';
import { two_zeiger, zeiger_zeichnen } from './cad_zeiger';
import { init_cad } from './cad_aufrufe';
import { backgroundColor_button, set_help_text } from './cad_hilfe';

// Bearbeitungsmodi in cad_buttons.ts zurücksetzen
let init_obj_mode_aufruf: (() => void) | null = null;

export function set_init_obj_mode_hook(f: () => void) {
    init_obj_mode_aufruf = f;
}

function init_obj_mode_hook() {
    if (init_obj_mode_aufruf === null) {
        throw new Error('cad_buttons.ts noch nicht geladen (set_init_obj_mode_hook fehlt)');
    }
    init_obj_mode_aufruf();
}

// Mehrfachauswahl in cad_select.ts: ist ein Änderungsmodus aktiv, Werte aus dem Dialog übernehmen, Modi zurücksetzen
export type TMultiArt = 'lager' | 'knotenmasse' | 'knotenlast' | 'elementlast' | 'knotenverformung' | 'strang';
interface TMultiSelectAufrufe {
    aktiv(art: TMultiArt): boolean;
    uebernehmen(art: TMultiArt): void;
    reset(): void;
}
let multi_select_aufrufe: TMultiSelectAufrufe | null = null;

export function set_multi_select_aufrufe(f: TMultiSelectAufrufe) {
    multi_select_aufrufe = f;
}

function multi_select(): TMultiSelectAufrufe {
    if (multi_select_aufrufe === null) {
        throw new Error('cad_select.ts noch nicht geladen (set_multi_select_aufrufe fehlt)');
    }
    return multi_select_aufrufe;
}

export function multi_selected_aktiv(art: TMultiArt): boolean {
    return multi_select().aktiv(art);
}

export function multi_selected_uebernehmen(art: TMultiArt) {
    multi_select().uebernehmen(art);
}

// Bearbeitungszustand (ausgewähltes Objekt)
export let picked_obj: any;   // TCAD_Element (ohne import type, sonst läge das Modul über CCAD_element im Knäuel)
export function set_picked_obj(wert: any) { picked_obj = wert; }
export let index_stab = -1
export function set_index_stab(wert: number) { index_stab = wert; }
export let mode_knotenverformung_aendern = false;
export function set_mode_knotenverformung_aendern(wert: boolean) { mode_knotenverformung_aendern = wert; }
export let obj_knotverform: any
export function set_obj_knotverform(wert: any) { obj_knotverform = wert; }

class Cbuttons_control {
  delete_element = false;
  select_element = false;
  select_node = false;
  cad_eingabe_aktiv = false;
  knoten_eingabe_aktiv = false;
  stab_eingabe_aktiv = false;
  lager_eingabe_aktiv = false;
  knotenlast_eingabe_aktiv = false;
  elementlast_eingabe_aktiv = false;
  knotenmasse_eingabe_aktiv = false;
  einstellungen_eingabe_aktiv = false;
  knotenverformung_eingabe_aktiv = false;
  einflusslinie_eingabe_aktiv = false;
  messen_aktiv = false;
  bemassung_aktiv = false;
  bemassung_parallel_aktiv = false;
  bemassung_horizontal_aktiv = false;
  bemassung_vertikal_aktiv = false;
  info_eingabe_aktiv = false;
  typ_cad_element = 0;
  n_input_points = 0;
  button_pressed = false;
  input_started = 0;
  art = -1;
  show_boundingRect = false;

  select_multi_aktiv = false;
  unselect_multi_aktiv = false;
  unselect_all_aktiv = false;
  copy_selected_aktiv = false;
  edit_selected_aktiv = false;

  reset(flag = 1) {
    this.delete_element = false;
    this.select_element = false;
    this.select_node = false;
    this.cad_eingabe_aktiv = false;
    this.knoten_eingabe_aktiv = false;
    this.stab_eingabe_aktiv = false;
    this.lager_eingabe_aktiv = false;
    this.knotenlast_eingabe_aktiv = false;
    this.elementlast_eingabe_aktiv = false;
    this.knotenmasse_eingabe_aktiv = false;
    this.einstellungen_eingabe_aktiv = false;
    this.knotenverformung_eingabe_aktiv = false;
    this.einflusslinie_eingabe_aktiv = false;
    this.typ_cad_element = 0;
    this.n_input_points = 0;
    this.button_pressed = false;
    this.input_started = 0;
    this.info_eingabe_aktiv = false;

    this.messen_aktiv = false;
    this.bemassung_aktiv = false;
    this.bemassung_parallel_aktiv = false;
    this.bemassung_horizontal_aktiv = false;
    this.bemassung_vertikal_aktiv = false;

    this.art = -1;
    this.show_boundingRect = false;

    this.select_multi_aktiv = false;
    this.unselect_multi_aktiv = false;
    this.unselect_all_aktiv = false;
    this.copy_selected_aktiv = false;
    this.edit_selected_aktiv = false;

    multi_select().reset();   // Änderungsmodi der Mehrfachauswahl (cad_select.ts)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

      if (flag === 1) {
        const myDrawer = shadow.querySelector('.class-my-drawer') as HTMLElement;
        let elm = (myDrawer?.shadowRoot?.getElementById("id_drawer_1") as unknown as { reset_buttons(): void });
        elm.reset_buttons();
      }

      let backgroundColor = backgroundColor_button
      let el = shadow.getElementById("id_cad_stab_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_lager_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_delete_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_select_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_knoten_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_knotenlast_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_knotenmasse_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_elementlast_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_knotenverformung_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_einflusslinie_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_einstellungen_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_info_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;
      el = shadow.getElementById("id_cad_edit_knoten_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor;

      if (rubberband_drawn) {
        two_zeiger.remove(rubberband);
        set_rubberband_drawn(false);
        zeiger_zeichnen();
      }
      if (masslinien_drawn) {
        two_zeiger.remove(masslinien_band);
        set_masslinien_drawn(false);
        zeiger_zeichnen();
      }

      timer.element_selected = false;
      timer.index_ellast = -1;

      set_help_text('    ');

      init_obj_mode_hook();   // Bearbeitungsmodi in cad_buttons.ts

      init_cad(2);
    }
  }
}

export const buttons_control = new Cbuttons_control();
