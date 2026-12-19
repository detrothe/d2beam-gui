// Hilfszeile und Drawer-Knopf der CAD-Eingabe (nur DOM). Aus cad_buttons.ts ausgelagert (V3.8.8),
// importiert nichts aus dem Projekt.

export let backgroundColor_button = 'rgb(64, 64, 64)';
let backgroundColor_button_light = 'rgb(64, 64, 64)';

if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
  backgroundColor_button = backgroundColor_button_light;
}

class CDrawer_1_control {
  drawer_eingabe_aktiv = false;

  reset() {
    this.drawer_eingabe_aktiv = false;
    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
      let el = shadow.getElementById("id_cad_drawer_button") as HTMLButtonElement;
      el.style.backgroundColor = backgroundColor_button;
    }
  }
}
export const drawer_1_control = new CDrawer_1_control();

//--------------------------------------------------------------------------------------------------------
export function set_help_text(txt: string, color = "#ffffff") {
  //------------------------------------------------------------------------------------------------------
  const elHaupt = document.getElementById('id_haupt');
  let shadow = elHaupt?.shadowRoot;
  if (shadow) {

    let el = shadow.getElementById("id_cad_helptext") as HTMLSpanElement
    el.innerHTML = txt;
    el.style.color = color;
  }
}

//--------------------------------------------------------------------------------------------------------
export function delete_help_text() {
  //------------------------------------------------------------------------------------------------------
  const elHaupt = document.getElementById('id_haupt');
  let shadow = elHaupt?.shadowRoot;
  if (shadow) {

    let el = shadow.getElementById("id_cad_helptext") as HTMLSpanElement
    el.innerHTML = ' ';
  }
}
