export let berechnung_erfolgreich = false;
export let berechnung_erforderlich = true;
export let touch_support_table = false;

let txt_berechnung = "Neue Berechnung erforderlich"

export function berechnungErfolgreich(wert: boolean) {
    berechnung_erfolgreich = wert;
    //document.getElementById("resize")?.setAttribute('disabled', 'true')
    //    document.getElementById("rechnen")!.style.color = "#000000"
    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        shadow.getElementById("rechnen")!.setAttribute("variant", "default")
        shadow.getElementById("id_cad_rechnen_button")?.classList.remove("btn_cad_rechnen_aktiv")
    }
}
// wird bei jeder Änderung aufgerufen (Undo/Redo-Verlauf, siehe verlauf.ts)
let aenderungs_hook: (() => void) | null = null;
export function set_aenderungs_hook(f: () => void) { aenderungs_hook = f; }

export function berechnungErforderlich(ev: boolean = true) { // ev:any
    berechnung_erforderlich = ev;
    if (ev) aenderungs_hook?.();
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        shadow.getElementById("rechnen")?.setAttribute("variant", "primary")   //style.color = "#dd0000"
        shadow.getElementById("id_cad_rechnen_button")?.classList.add("btn_cad_rechnen_aktiv")   // Akzentfarbe im Tab System
    }
}

export function set_text_berechnung_erforderlich(txt: string) {
    txt_berechnung = txt
    //document.getElementById("info_berechnung").innerText = txt_berechnung
}

export function set_touch_support_table(wert: boolean) {
    touch_support_table = wert
}

// @ts-ignore
window.berechnungErforderlich = berechnungErforderlich;   // jetzt auch in html sichtbar

// Systemart (aus rechnen.ts hierher verschoben, damit Module sie ohne Importzyklus über rechnen.ts lesen können)
export const STABWERK = 0;
export const FACHWERK = 1;
export let System = STABWERK;      // Stabwerk = 0, Fachwerk = 1
export function set_System(wert: number) { System = wert; }

// Knotenlast (aus rechnen.ts hierher verschoben)
export class TLoads {
    node: number = -1
    lf: number = -1
    p = [0.0, 0.0, 0.0]
    Px = 0.0                                 // Last in globale x-Richtung
    Pz = 0.0                                 // Last in globale z-Richtung
    alpha = 0.0
    Px_org = 0.0                             // im gedrehten Koordinatensystem des Eingabedialogs
    Pz_org = 0.0
}
