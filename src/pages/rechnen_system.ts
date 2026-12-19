// Gleichungssystem und Rechenelemente: el (Elementobjekte CTimoshenko_beam, CTruss, CSpring, CKoppelfeder,
// CSchichtStab), Zahl der Unbekannten neq, Verformungs- und Kraftvektoren, Kombinationstabelle, Eigenformen und
// Extremwerte je Lastfall/Kombination, aus rechnen.ts ausgelagert. rechnen.ts baut sie auf, die Elementklassen
// tragen ein und lesen. Änderungen außerhalb dieser Datei über die set_…-Funktionen. Diese Datei importiert nur Typen.

import type { TFArray2D } from './TFArray'
import type { TStabvorverformung_komb, TMaxValues } from './rechnen_typen'

export let el = [] as any
export function set_el(wert: any[]) { el = wert; }
export let neq: number;
export function set_neq(wert: number) { neq = wert; }
export let kombiTabelle = [] as number[][]
export function set_kombiTabelle(wert: number[][]) { kombiTabelle = wert; }
export let u_lf = [] as number[][]
export function set_u_lf(wert: number[][]) { u_lf = wert; }
export let u0_komb = [] as number[][]   // berechnete Schiefstellung
export function set_u0_komb(wert: number[][]) { u0_komb = wert; }
export let U_total = [] as number[];   // enthält auch Knotenverformungen
export function set_U_total(wert: number[]) { U_total = wert; }
export let R_internal = [] as number[];
export function set_R_internal(wert: number[]) { R_internal = wert; }
export let lagerkraft = [] as number[][];
export function set_lagerkraft(wert: number[][]) { lagerkraft = wert; }
export let stabvorverformung_komb = [] as TStabvorverformung_komb[][]
export function set_stabvorverformung_komb(wert: TStabvorverformung_komb[][]) { stabvorverformung_komb = wert; }
export let eigenform_container_u = [] as TFArray2D[]
export function set_eigenform_container_u(wert: TFArray2D[]) { eigenform_container_u = wert; }
export let eigenform_dyn = [] as number[][]
export function set_eigenform_dyn(wert: number[][]) { eigenform_dyn = wert; }
export let maxValue_lf = [] as TMaxValues[]
export function set_maxValue_lf(wert: TMaxValues[]) { maxValue_lf = wert; }
export let maxValue_komb = [] as TMaxValues[]
export function set_maxValue_komb(wert: TMaxValues[]) { maxValue_komb = wert; }
export function incr_neq() { neq++; }

// Anzahl interner Elemente
export let nelem_Federn = 0;
export function set_nelem_Federn(wert: number) { nelem_Federn = wert; }
export let nelem_koppelfedern = 0;
export function set_nelem_koppelfedern(wert: number) { nelem_koppelfedern = wert; }
