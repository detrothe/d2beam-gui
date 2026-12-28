// Ergebnisse der letzten Berechnung: Verformungen, Schnitt- und Lagerkräfte je Lastfall und Kombination,
// Knickeigenwerte, Eigenformen und Antwortspektrum, Extremwerte für die Maßstäbe der Grafik, Laststeigerung und
// Bauzustände, aus rechnen.ts ausgelagert. rechnen.ts schreibt sie, Ausgabe, Grafik, PDF und Umhüllende lesen.
// Änderungen außerhalb dieser Datei über die set_…-Funktionen. Diese Datei importiert nur Typen.

import type { TFArray3D, TFArray3D_0 } from './TFArray'
import type { TMaxU0, TLaststeigerung, TBauZustand } from './rechnen_typen'
import type { TErsatzErgebnis } from './ersatzkraft'
import type { TMMErgebnis } from './multimodal'


// Verformungen und Kräfte je Lastfall/Kombination
export let disp_lf: TFArray3D;
export function set_disp_lf(wert: TFArray3D) { disp_lf = wert; }
export let disp_print: TFArray3D;
export function set_disp_print(wert: TFArray3D) { disp_print = wert; }
export let disp_print_kombi: TFArray3D;
export function set_disp_print_kombi(wert: TFArray3D) { disp_print_kombi = wert; }
export let stabendkraefte: TFArray3D
export function set_stabendkraefte(wert: TFArray3D) { stabendkraefte = wert; }
export let lagerkraefte: TFArray3D
export function set_lagerkraefte(wert: TFArray3D) { lagerkraefte = wert; }
export let lagerkraefte_kombi: TFArray3D
export function set_lagerkraefte_kombi(wert: TFArray3D) { lagerkraefte_kombi = wert; }
export let nodeDisp0Force: TFArray3D_0
export function set_nodeDisp0Force(wert: TFArray3D_0) { nodeDisp0Force = wert; }

// Knicken und Dynamik
export let alpha_cr = [] as number[][]
export function set_alpha_cr(wert: number[][]) { alpha_cr = wert; }
export let eigenform_print: TFArray3D_0;
export function set_eigenform_print(wert: TFArray3D_0) { eigenform_print = wert; }
export let dyn_omega = [] as number[]
export function set_dyn_omega(wert: number[]) { dyn_omega = wert; }
// Eigenwerte mit K − K_G: Name des Zustands, aus dem die Normalkraft stammt ('' = Th. I. O.)
export let dyn_N_name = ''
export function set_dyn_N_name(wert: string) { dyn_N_name = wert; }
export let dyn_N_rubin = false          // Eigenwerte mit Rubin-Stäben, bei ihnen zählt auch der Zug
export function set_dyn_N_rubin(wert: boolean) { dyn_N_rubin = wert; }
export let dyn_keine_masse = false      // Dynamik: an keinem freien Freiheitsgrad eine Masse, keine Eigenwerte
export function set_dyn_keine_masse(wert: boolean) { dyn_keine_masse = wert; }
export let dyn_neigv_verlangt = 0       // eingegebene Anzahl der Eigenwerte, gerechnet werden dyn_neigv
export function set_dyn_neigv_verlangt(wert: number) { dyn_neigv_verlangt = wert; }
export let maxValue_dyn_eigenform = [] as number[]
export function set_maxValue_dyn_eigenform(wert: number[]) { maxValue_dyn_eigenform = wert; }
export let dyn_el_aus = [] as boolean[]   // „statisch + Erdbeben“ mit Bauablauf: Element fehlt im System der Eigenwerte (Grafik)
export function set_dyn_el_aus(wert: boolean[]) { dyn_el_aus = wert; }
export let ersatz_erg: TErsatzErgebnis | null = null      // Ersatzkraftverfahren der letzten Rechnung (Antwortspektrum)
export function set_ersatz_erg(wert: TErsatzErgebnis | null) { ersatz_erg = wert; }
export let mm_erg: TMMErgebnis | null = null              // multimodales Antwortspektrumverfahren der letzten Rechnung
export function set_mm_erg(wert: TMMErgebnis | null) { mm_erg = wert; }

// Extremwerte (Maßstäbe der Grafik)
export let maxValue_eigv = [] as number[][]
export function set_maxValue_eigv(wert: number[][]) { maxValue_eigv = wert; }
export let maxValue_u0 = [] as TMaxU0[]
export let maxValue_w0 = [] as number[]                // Stabvorverformung
export function set_maxValue_w0(wert: number[]) { maxValue_w0 = wert; }
export let maxValue_eload_komb = [] as number[]
export function set_maxValue_eload_komb(wert: number[]) { maxValue_eload_komb = wert; }
export let max_S_kombi = [] as number[][] //  (3, nKombi)
export function set_max_S_kombi(wert: number[][]) { max_S_kombi = wert; }
export let max_disp_kombi = [] as number[]  //(nKombi)
export function set_max_disp_kombi(wert: number[]) { max_disp_kombi = wert; }
export let max_press_kombi = [] as number[]  //(nKombi)
export function set_max_press_kombi(wert: number[]) { max_press_kombi = wert; }
export let maxM_all = 0.0
export function set_maxM_all(wert: number) { maxM_all = wert; }
export let maxV_all = 0.0
export function set_maxV_all(wert: number) { maxV_all = wert; }
export let maxN_all = 0.0
export function set_maxN_all(wert: number) { maxN_all = wert; }
export let maxdisp_all = 0.0
export function set_maxdisp_all(wert: number) { maxdisp_all = wert; }
export let maxpress_all = 0.0
export function set_maxpress_all(wert: number) { maxpress_all = wert; }

// Laststeigerung, Bauzustände, Kriechen
export let laststeigerung: (TLaststeigerung | null)[] = []
export function set_laststeigerung(wert: (TLaststeigerung | null)[]) { laststeigerung = wert; }
// Bauzustand je Kombination (TBauZustand in rechnen_typen.ts)
export let bau_zustand_komb: (TBauZustand | undefined)[] = []
export function set_bau_zustand_komb(wert: (TBauZustand | undefined)[]) { bau_zustand_komb = wert; }
export let zv_bau_zustand: TBauZustand | null = null
export function set_zv_bau_zustand(wert: TBauZustand | null) { zv_bau_zustand = wert; }
export let kr_zeit_komb: { t: number, schritte: number }[] = []
export function bau_stab_status(ie: number, ikomb: number): number {
    return bau_zustand_komb[ikomb]?.stab[ie] ?? 0
}
export function bau_lager_gesetzt(n: number, ikomb: number): boolean {
    return bau_zustand_komb[ikomb]?.lager.get(n) ?? true
}
export function bau_gelenk_status(ie: number, i: number, ikomb: number): boolean | undefined {
    return bau_zustand_komb[ikomb]?.gelenk.get(ie + ',' + i)
}
