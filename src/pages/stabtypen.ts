// Stabtypen (TCAD_Stab.stabTyp, in der Elementtabelle Spalte „Typ“) und Voreinstellung für neue Stäbe
//
//   0     Biegestab d2beam (Timoshenko)
//   1–3   Fachwerkstab: Zug + Druck, nur Zug, nur Druck
//   4–7   Schichtenstab (Entwurf doku/entwurf/schichtenstab_entwurf.md), Elementansätze
//         4 = „2“ (u linear, w kubisch), 5 = „3“ (u x³, w x⁴), 6 = „4“ art 0 (u x⁴, w x⁶), 7 = „4“ art 1 (u x³, w x⁷)
//         Integration entlang des Stabes je Stab: Gauss oder Lobatto mit n Stützstellen

import { msg } from '@lit/localize';

export const STABTYP_BIEGESTAB = 0;
export const STABTYP_SCHICHT_2 = 4;
export const STABTYP_SCHICHT_3 = 5;
export const STABTYP_SCHICHT_4 = 6;
export const STABTYP_SCHICHT_4B = 7;

export const INT_GAUSS = 0;
export const INT_LOBATTO = 1;

export const N_INT_MAX = 10;

export function ist_fachwerkstab(typ: number) { return typ >= 1 && typ <= 3; }
export function ist_schichtenstab(typ: number) { return typ >= STABTYP_SCHICHT_2 && typ <= STABTYP_SCHICHT_4B; }

//------------------------------------------------------------------------------------------------
export function stabtyp_liste(system: number): { wert: number; text: string }[] {
    // Auswahl in den Comboboxen; Fachwerk (system = 1) nur Fachwerkstäbe
    const fw = [
        { wert: 1, text: msg('FW-Stab Zug + Druck') },
        { wert: 2, text: msg('FW-Stab nur Zug') },
        { wert: 3, text: msg('FW-Stab nur Druck') },
    ];
    if (system === 1) return fw;
    return [
        { wert: STABTYP_BIEGESTAB, text: msg('Biegestab d2beam') },
        ...fw,
        { wert: STABTYP_SCHICHT_2, text: msg('Schichtenstab „2“ (u linear, w kubisch)') },
        { wert: STABTYP_SCHICHT_3, text: msg('Schichtenstab „3“ (u x³, w x⁴)') },
        { wert: STABTYP_SCHICHT_4, text: msg('Schichtenstab „4“ (u x⁴, w x⁶)') },
        { wert: STABTYP_SCHICHT_4B, text: msg('Schichtenstab „4b“ (u x³, w x⁷)') },
    ];
}

//------------------------------------------------------------------------------------------------
export function stabtyp_optionen(select: HTMLSelectElement, system: number, wert?: number) {
    // Optionen einer Combobox neu aufbauen, wert auswählen (fehlt = Auswahl behalten)
    const alt = wert ?? Number(select.value);
    select.replaceChildren(...stabtyp_liste(system).map((t) => new Option(t.text, String(t.wert))));
    select.value = String(alt);
    if (select.selectedIndex < 0) select.selectedIndex = 0;
}

//------------------------------------------------------------------------------------------------
export function min_int_punkte(typ: number, art: number): number {
    // Mindestzahl der Stützstellen, damit K bei linearem Material exakt integriert wird
    // (Grad von κ² im Integranden: 2, 4, 8, 10; Gauss exakt bis 2n−1, Lobatto bis 2n−3)
    const grad = typ === STABTYP_SCHICHT_2 ? 2 : typ === STABTYP_SCHICHT_3 ? 4 : typ === STABTYP_SCHICHT_4 ? 8 : 10;
    return art === INT_GAUSS ? Math.ceil((grad + 1) / 2) : Math.ceil((grad + 3) / 2);
}

//------------------------------------------------------------------------------------------------
export function min_int_moeglich(art: number) { return art === INT_GAUSS ? 1 : 2; }

//------------------------------------------------------------------------------------------------
export function default_integration(typ: number): { art: number; n: number } {
    // Voreinstellung wie in s3d: Lobatto (Punkte an den Stabenden) mit der Mindestzahl
    if (!ist_schichtenstab(typ)) return { art: INT_LOBATTO, n: 6 };
    return { art: INT_LOBATTO, n: min_int_punkte(typ, INT_LOBATTO) };
}

//------------------------------------------------------------------------------------------------
// Voreinstellung für neu eingegebene Stäbe (Stabwerk); gespeichert in der Eingabedatei
export let default_stabtyp = STABTYP_BIEGESTAB;

export function set_default_stabtyp(typ: number) {
    default_stabtyp = (typ === STABTYP_BIEGESTAB || ist_fachwerkstab(typ) || ist_schichtenstab(typ)) ? typ : STABTYP_BIEGESTAB;
}
