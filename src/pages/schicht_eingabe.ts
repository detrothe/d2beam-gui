// Schichtenquerschnitte und Bewehrung: Sichtbarkeit der zugehörigen Eingabe (bernoullistab_entwurf.md, Abschnitt „Eingabe“)
//
// Der Knopf „neuer Schichtenquerschnitt“ und die Bewehrungssätze im Tab Querschnitte sind immer da. Die Liste der
// Schichtenquerschnitte und der Schalter „Bewehrung“ im Drawer erscheinen erst, wenn es Daten dafür gibt
// (Schichtenquerschnitt oder Bewehrungssatz).

// Anzahl vorhandener Schichtenquerschnitte und Bewehrungssätze, wird von deren Listen gesetzt
let n_schicht_daten = 0;
export function set_n_schicht_daten(n: number) { n_schicht_daten = n; schicht_sichtbarkeit(); }

//------------------------------------------------------------------------------------------------
export function schicht_sichtbarkeit() {
    //------------------------------------------------------------------------------------------------
    // alle Elemente mit der Klasse „nur_schicht“ im Tab Querschnitte ein- bzw. ausblenden
    const sh = document.getElementById('id_haupt')?.shadowRoot;
    if (!sh) return;
    const zeigen = n_schicht_daten > 0;
    for (const el of sh.querySelectorAll<HTMLElement>('.nur_schicht')) el.style.display = zeigen ? '' : 'none';
    // Schalter „Bewehrung“ im Drawer des Tabs System
    const drawer = sh.querySelector('.class-my-drawer')?.shadowRoot?.getElementById('id_drawer_1') as (HTMLElement & { schicht: boolean }) | null;
    if (drawer) drawer.schicht = zeigen;
}
