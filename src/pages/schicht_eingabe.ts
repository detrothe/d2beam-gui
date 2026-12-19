// Schichtenstab: Sichtbarkeit der zugehörigen Eingabe (Entwurf, Abschnitt „Sichtbarkeit“)
//
// Wer nur Biegestäbe d2beam und Fachwerkstäbe benutzt, sieht nichts vom Schichtenstab. Schichtenquerschnitte und
// Bewehrungssätze im Tab Querschnitte erscheinen erst, wenn der Schichtenstab „im Spiel“ ist:
//   - Voreinstellung für neue Stäbe ist ein Schichtenstab, oder
//   - mindestens ein Stab ist ein Schichtenstab, oder
//   - es gibt schon Daten (Schichtenquerschnitt, Bewehrungssatz), damit nichts Eingegebenes unsichtbar wird.

import { default_stabtyp, ist_schichtenstab } from './stabtypen';
import { list, CAD_STAB } from './cad_zustand';
import type { TCAD_Stab } from './CCAD_element';

// Anzahl vorhandener Schichtenquerschnitte und Bewehrungssätze, wird von deren Listen gesetzt (Stufe 1, folgt)
let n_schicht_daten = 0;
export function set_n_schicht_daten(n: number) { n_schicht_daten = n; schicht_sichtbarkeit(); }

//------------------------------------------------------------------------------------------------
export function schichtenstab_im_spiel(): boolean {
    //------------------------------------------------------------------------------------------------
    if (ist_schichtenstab(default_stabtyp) || n_schicht_daten > 0) return true;
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB && ist_schichtenstab(obj.stabTyp)) return true;
    }
    return false;
}

//------------------------------------------------------------------------------------------------
export function schicht_sichtbarkeit() {
    //------------------------------------------------------------------------------------------------
    // alle Elemente mit der Klasse „nur_schicht“ im Tab Querschnitte ein- bzw. ausblenden
    const sh = document.getElementById('id_haupt')?.shadowRoot;
    if (!sh) return;
    const zeigen = schichtenstab_im_spiel();
    for (const el of sh.querySelectorAll<HTMLElement>('.nur_schicht')) el.style.display = zeigen ? '' : 'none';
    // Schalter „Bewehrung“ im Drawer des Tabs System
    const drawer = sh.querySelector('.class-my-drawer')?.shadowRoot?.getElementById('id_drawer_1') as (HTMLElement & { schicht: boolean }) | null;
    if (drawer) drawer.schicht = zeigen;
}
