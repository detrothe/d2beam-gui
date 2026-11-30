// Bezeichnung der generierten FE-Elemente für Ergebnisse und Ausdruck:
// Stab 3 ungeteilt -> "3", Stab 3 in vier Elemente geteilt -> "3.1" ... "3.4".
// Wird in cad_rechnen() aus der Elementteilung gesetzt.

let namen: string[] = [];
let gruppe: number[] = [];   // Nummer des Eingabestabes (elNo) je FE-Element

export function set_elementnamen(n: string[], g: number[]) {
    namen = n;
    gruppe = g;
}

/** Bezeichnung des FE-Elements ielem (0-basiert) */
export function el_name(ielem: number): string {
    return namen[ielem] ?? String(ielem + 1);
}

/** Nummer des Eingabestabes, aus dem das FE-Element ielem generiert wurde (-1: unbekannt) */
export function el_gruppe(ielem: number): number {
    return gruppe[ielem] ?? -1;
}
