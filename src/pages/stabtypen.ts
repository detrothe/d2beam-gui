// Stabtypen (TCAD_Stab.stabTyp, in der Elementtabelle Spalte „Typ“) und Voreinstellung für neue Stäbe
//
//   0     Timoshenko-Stab, 2 Knoten (schubweich, Voreinstellung)
//   1–3   Fachwerkstab: Zug + Druck, nur Zug, nur Druck
//   4–7   Bernoulli-Stab 1–4: Dehnung ε0 = u' und Krümmung κ = −w'' haben denselben Polynomgrad p = 1, 2, 3, 4
//         (u vom Grad p+1, w vom Grad p+2), stabTyp = 3 + p. Der Querschnitt entscheidet (bernoullistab_entwurf.md):
//         - Schichtquerschnitt: Schichtenstab (schichtenstab_entwurf.md), Integration entlang des Stabes je Stab: Gauss
//           oder Lobatto mit n Stützstellen
//         - normaler Querschnitt: linear elastisch mit EA und EI
//   8     Rubin-Stab: exakte Lösung nach Th. II. O. ohne Elementteilung (rubinstab_entwurf.md), nur normaler Querschnitt

import { msg } from '@lit/localize';
import { baustein_sichtbar, stufe_sichtbar } from './umfang_zustand';

export const STABTYP_BIEGESTAB = 0;
export const STABTYP_SCHICHT_1 = 4;
const STABTYP_SCHICHT_4 = 7;
const STABTYP_RUBIN = 8;

const INT_GAUSS = 0;
const INT_LOBATTO = 1;

export const N_INT_MAX = 10;

export function ist_fachwerkstab(typ: number) { return typ >= 1 && typ <= 3; }
// Ansatz: Bernoulli-Stab, unabhängig vom Querschnitt; ob er einen Schichtquerschnitt hat: hat_schichtquerschnitt
export function ist_bernoullistab(typ: number) { return typ >= STABTYP_SCHICHT_1 && typ <= STABTYP_SCHICHT_4; }

export function ist_rubinstab(typ: number) { return typ === STABTYP_RUBIN; }
// alle Stäbe mit Biegung: Timoshenko, Bernoulli, Rubin
export function ist_biegestab(typ: number) { return typ === STABTYP_BIEGESTAB || ist_bernoullistab(typ) || ist_rubinstab(typ); }

// Bewehrung mit ideellen Querschnittswerten (ideell.ts), der Rubin-Stab nur ohne Voute und ohne Spannglied
export function ist_ideell_bewehrbar(typ: number) { return typ === STABTYP_BIEGESTAB || ist_rubinstab(typ); }

// Grad p der Dehnungs- und Krümmungsverläufe eines Bernoulli-Stabes (1 linear … 4 x⁴)
export function schicht_grad(typ: number) { return typ - STABTYP_SCHICHT_1 + 1; }

//------------------------------------------------------------------------------------------------
function stabtyp_liste(system: number): { wert: number; text: string }[] {
    // Auswahl in den Comboboxen; Fachwerk (system = 1) nur Fachwerkstäbe
    const fw = [
        { wert: 1, text: msg('FW-Stab Zug + Druck') },
        { wert: 2, text: msg('FW-Stab nur Zug') },
        { wert: 3, text: msg('FW-Stab nur Druck') },
    ];
    if (system === 1) return fw;
    return [
        { wert: STABTYP_BIEGESTAB, text: msg('Timoshenko, 2 Knoten') },
        { wert: STABTYP_RUBIN, text: msg('Rubin (exakt)') },
        ...fw,
        { wert: 4, text: msg('Bernoulli 1 (w kubisch)') },
        { wert: 5, text: msg('Bernoulli 2 (w Grad 4)') },
        { wert: 6, text: msg('Bernoulli 3 (w Grad 5)') },
        { wert: 7, text: msg('Bernoulli 4 (w Grad 6)') },
    ];
}

//------------------------------------------------------------------------------------------------
function im_umfang(typ: number): boolean {
    // gehört der Stabtyp zum Funktionsumfang?
    if (typ === 2 || typ === 3) return baustein_sichtbar('nichtlinear');
    if (ist_rubinstab(typ)) return stufe_sichtbar('C') || baustein_sichtbar('voute');
    if (ist_bernoullistab(typ)) return baustein_sichtbar('schicht');
    return true;
}

//------------------------------------------------------------------------------------------------
export function stabtyp_optionen(select: HTMLSelectElement, system: number, wert?: number) {
    // Optionen einer Combobox neu aufbauen, wert auswählen (fehlt = Auswahl behalten)
    // Nur Typen aus dem Funktionsumfang, der ausgewählte ist immer dabei
    const alt = wert ?? Number(select.value);
    const typen = stabtyp_liste(system).filter((t) => im_umfang(t.wert) || t.wert === alt);
    select.replaceChildren(...typen.map((t) => new Option(t.text, String(t.wert))));
    select.value = String(alt);
    if (select.selectedIndex < 0) select.selectedIndex = 0;
}

//------------------------------------------------------------------------------------------------
export function min_int_punkte(typ: number, art: number, veraenderlich = false): number {
    // Mindestzahl der Stützstellen, damit K bei linearem Material und konstantem Querschnitt exakt integriert wird:
    // Integrand B^T E B vom Grad 2p; Gauss exakt bis 2n−1 → n = p+1, Lobatto bis 2n−3 → n = p+2
    // veränderlicher Querschnitt (Voute): Integrand bis zu 4 Grad höher (I ∼ b h³, b und h linear) → 2 Punkte mehr
    const p = schicht_grad(typ) + (veraenderlich ? 2 : 0);
    return art === INT_GAUSS ? p + 1 : p + 2;
}

//------------------------------------------------------------------------------------------------
export function min_int_moeglich(art: number) { return art === INT_GAUSS ? 1 : 2; }

//------------------------------------------------------------------------------------------------
export function default_integration(typ: number): { art: number; n: number } {
    // Voreinstellung wie in s3d: Lobatto (Punkte an den Stabenden) mit der Mindestzahl
    if (!ist_bernoullistab(typ)) return { art: INT_LOBATTO, n: 6 };
    return { art: INT_LOBATTO, n: min_int_punkte(typ, INT_LOBATTO) };
}

//------------------------------------------------------------------------------------------------
// Voreinstellung für neu eingegebene Stäbe (Stabwerk); gespeichert in der Eingabedatei
export let default_stabtyp = STABTYP_BIEGESTAB;

export function set_default_stabtyp(typ: number) {
    default_stabtyp = (ist_biegestab(typ) || ist_fachwerkstab(typ)) ? typ : STABTYP_BIEGESTAB;
}
