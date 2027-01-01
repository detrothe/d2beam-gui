// Rechenoptionen aus dem Tab Haupt (Berechnungsart, Theorie, Materialeigenschaften, Einheit der Kraft), aus
// rechnen.ts ausgelagert. rechnen() liest sie zu Beginn jeder Berechnung aus der Oberfläche und kann sie für einzelne
// Rechenschritte umschalten (z. B. Dynamik immer Th. I. O. und linear). Änderungen außerhalb dieser Datei über die
// set_…-Funktionen. Diese Datei importiert nichts.
export let stadyn = 0;   // Berechnungsart: 0 statisch, 1 dynamisch, 2 statisch + Erdbeben
export let zeitintegration = false;   // „dynamisch (Zeitintegration)“: stadyn = 1, Zeitverlauf am vollen System
// Wert der Auswahl „Berechnungsart“ im Tab Haupt: '0' statisch, '1' dynamisch (modal), '2' statisch + Erdbeben,
// '3' dynamisch (Zeitintegration), '4' Einflusslinien
export let einflusslinien = false;    // „Einflusslinien“: stadyn = 0, Th. I. O. und linear, je Einflusslinie ein Lastfall
export function set_berechnungsart(wert: string) {
    zeitintegration = wert === '3';
    einflusslinien = wert === '4';
    if (zeitintegration) stadyn = 1;
    else if (einflusslinien) stadyn = 0;
    else stadyn = Number(wert);
}
export let THIIO_flag = 0;
export function set_THIIO_flag(wert: number) { THIIO_flag = wert; }
export let matprop_flag = 0;       // Materialeigenschaften 0=linear, 1=nichtlinear
export function set_matprop_flag(wert: number) { matprop_flag = wert; }
// Bauphasen und Zeitabschnitte rechnen auch mit der Wahl „linear“ über die nichtlineare Rechnung (matprop_flag = 1);
// Schichtenstäbe bleiben dann ungerissen
export let bauphasen_erzwungen = false;
export function set_bauphasen_erzwungen(wert: boolean) { bauphasen_erzwungen = wert; }
export let matprop_zv = 0;
export function set_matprop_zv(wert: number) { matprop_zv = wert; }
export let P_delta = false;
export function set_P_delta(wert: boolean) { P_delta = wert; }
export let einheit_kraft = 'kN';
export function set_einheit_kraft(wert: string) { einheit_kraft = wert; }
export let faktor_einheit_kraft = 1.0;
export function set_faktor_einheit_kraft(wert: number) { faktor_einheit_kraft = wert; }

// Ausgabeteilung und Massenmatrix
export let nelTeilungen = 10;
export function set_nelTeilungen(wert: number) { nelTeilungen = wert; }
export let drehmasse = false;      // Drehträgheit der Querschnitte in der Massenmatrix
export function set_drehmasse(wert: boolean) { drehmasse = wert; }

// Eigenwerte und Ausgabe
export let neigv: number = 2;
export function set_neigv(wert: number) { neigv = wert; }
export let dyn_neigv = 1;
export function set_dyn_neigv(wert: number) { dyn_neigv = wert; }
// Normalkraft für K − K_G in der Dynamik (Eigenwerte und Zeitverlauf): aus Lastfall, Kombination bzw. Ende einer
// Bauphase (dyn_N_nr, 1-basiert); 'keiner' = Th. I. O. Ein Zeitverlauf mit Ausgangszustand nimmt dessen Zustand.
export let dyn_N_art: 'keiner' | 'lastfall' | 'kombination' | 'bauablauf' = 'keiner';
export function set_dyn_N_art(wert: 'keiner' | 'lastfall' | 'kombination' | 'bauablauf') { dyn_N_art = wert; }
export let dyn_N_nr = 1;
export function set_dyn_N_nr(wert: number) { dyn_N_nr = wert; }
// Zeitintegration: Normalkraft für K_G mit der Schwingung mitführen, N(t); sonst bleibt die des gewählten Zustands
export let dyn_N_veraenderlich = true;
export function set_dyn_N_veraenderlich(wert: boolean) { dyn_N_veraenderlich = wert; }
export let ausgabe_gleichgewichtSG = true      // Ausgabe der Gleichgewichtsschnittgrößen
export function set_ausgabe_gleichgewichtSG(wert: boolean) { ausgabe_gleichgewichtSG = wert; }
export let nur_eingabe_ueberpruefen = false;
export function set_nur_eingabe_ueberpruefen(wert: boolean) { nur_eingabe_ueberpruefen = wert; }
