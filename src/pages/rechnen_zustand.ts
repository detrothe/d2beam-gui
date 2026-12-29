// Eingabemodell der Berechnung: Knoten, Elemente, Lasten, Massen und ihre Anzahlen, aus rechnen.ts ausgelagert.
// cad_rechnen.ts baut das Modell hier auf, rechnen.ts, die Elementklassen und die Ausgabe lesen es.
// Importierte let-Variablen sind außerhalb dieser Datei nur lesbar: Änderungen über die set_…-Funktionen.
// Diese Datei darf nur Typen importieren.

import type { TNode, TNodeDisp, TElement, TLoads, TMass, TElLoads, TStabvorverformung } from './rechnen_typen'

// Knoten und Elemente
export let nnodes: number;
export function set_nnodes(wert: number) { nnodes = wert; }
export function inc_nnodes() { nnodes++; }
export let nelem: number;
export function set_nelem(wert: number) { nelem = wert; }
export function inc_nelem() { nelem++; }
export let nelem_Balken = 0;
export function set_nelem_Balken(wert: number) { nelem_Balken = wert; }
export let nelem_Balken_Bettung = 0;      // Anzahl Balken mit Bettung
export function set_nelem_Balken_Bettung(wert: number) { nelem_Balken_Bettung = wert; }
export let nnodesTotal: number = 0;
export function set_nnodesTotal(wert: number): void { nnodesTotal = wert; }
export let nelemTotal: number = 0;
export function set_nelemTotal(wert: number) { nelemTotal = wert; }

// Lasten, Lastfälle und Kombinationen
export let nloads: number = 0;
export function set_nloads(wert: number) { nloads = wert; }
export let neloads: number = 0;
export function set_neloads(wert: number) { neloads = wert; }
export let ntotalEloads: number = 0;
export function set_ntotalEloads(wert: number) { ntotalEloads = wert; }
export let nstabvorverfomungen = 0;
export function set_nstabvorverfomungen(wert: number) { nstabvorverfomungen = wert; }
export let nNodeDisps = 0;
export function set_nNodeDisps(wert: number) { nNodeDisps = wert; }
export let nnodalMass: number = 0;
export function set_nnodalMass(wert: number) { nnodalMass = wert; }
export let nlastfaelle: number = 0;
export function set_nlastfaelle(wert: number) { nlastfaelle = wert; }
export let nkombinationen: number = 0;
export function set_nkombinationen(wert: number) { nkombinationen = wert; }
export let nstreckenlasten = 0;
export function set_nstreckenlasten(wert: number) { nstreckenlasten = wert; }
export let neinzellasten = 0;
export function set_neinzellasten(wert: number) { neinzellasten = wert; }
export let ntemperaturlasten = 0;
export function set_ntemperaturlasten(wert: number) { ntemperaturlasten = wert; }
export let nvorspannungen = 0;
export function set_nvorspannungen(wert: number) { nvorspannungen = wert; }
export let nspannschloesser = 0;
export function set_nspannschloesser(wert: number) { nspannschloesser = wert; }
export let nversetzungen = 0;
export function set_nversetzungen(wert: number) { nversetzungen = wert; }

// Felder des Eingabemodells
export let node = [] as TNode[]
export let element = [] as TElement[]
export let nodeDisp0 = [] as TNodeDisp[]
export let load = [] as TLoads[]
export let eload = [] as TElLoads[]
export let stabvorverformung = [] as TStabvorverformung[]
export let nodalmass = [] as TMass[]

// Einstellungen aus der Eingabe
export let maxU_node = -1
export function set_maxU_node(wert: number) { maxU_node = wert; }
export let maxBettung = 0.0
export function set_maxBettung(wert: number) { maxBettung = wert; }
export let maxValue_eload = [] as number[]                // größte Streckenlast je Lastfall (Maßstab der Grafik)
export function set_maxValue_eload(wert: number[]) { maxValue_eload = wert; }

// Abmessungen des Systems
export let xmin = -50.0;
export function set_xmin(wert: number) { xmin = wert; }
export let zmin = -50.0;
export function set_zmin(wert: number) { zmin = wert; }
export let xmax = 50.0;
export function set_xmax(wert: number) { xmax = wert; }
export let zmax = 50.0;
export function set_zmax(wert: number) { zmax = wert; }
export let slmax = 0.0;
export function set_slmax(wert: number) { slmax = wert; }
