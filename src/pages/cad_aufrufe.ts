// Weiterleitungen zu Funktionen aus cad.ts. cad.ts meldet sie beim Laden mit set_cad_funktionen an;
// CAD-Werkzeuge (cad_buttons, cad_select, cad_knotenverformung, querschnitte, verlauf, grafik) und die
// Anzeige-Setter in cad_zustand.ts rufen sie hier auf und brauchen cad.ts nicht zu importieren.
// Importiert nichts aus dem Projekt, auch keine Typen (sonst läge es über CCAD_element wieder im Zyklenknäuel);
// die CAD-Objekte sind deshalb nur als object typisiert, cad.ts meldet die genau typisierten Funktionen an.

interface TCadFunktionen {
   init_cad(flag: number): void;
   init_two_cad(svg_id?: string): void;
   redraw_stab(obj: object): void;
   redraw_knotenlast(obj: object): void;
   redraw_knotenmasse(obj: object): void;
   redraw_lager(obj: object): void;
   redraw_bemassung(obj: object): void;
   Stab_button(ev: Event): void;
   lager_eingabe_beenden(): void;
   click_zurueck_cad(): void;
   keydown(ev: any): void;
   cad_aktion_beenden(): void;
   reset_cad(): void;
}

let f: TCadFunktionen | null = null;
export function set_cad_funktionen(funktionen: TCadFunktionen) { f = funktionen; }

function cad(): TCadFunktionen {
   if (f === null) {
      throw new Error('cad.ts noch nicht geladen (set_cad_funktionen fehlt)');
   }
   return f;
}

export function init_cad(flag: number) { cad().init_cad(flag); }
export function init_two_cad(svg_id = 'artboard_cad') { cad().init_two_cad(svg_id); }
export function redraw_stab(obj: object) { cad().redraw_stab(obj); }
export function redraw_knotenlast(obj: object) { cad().redraw_knotenlast(obj); }
export function redraw_knotenmasse(obj: object) { cad().redraw_knotenmasse(obj); }
export function redraw_lager(obj: object) { cad().redraw_lager(obj); }
export function redraw_bemassung(obj: object) { cad().redraw_bemassung(obj); }
export function Stab_button(ev: Event) { cad().Stab_button(ev); }
export function lager_eingabe_beenden() { cad().lager_eingabe_beenden(); }
export function click_zurueck_cad() { cad().click_zurueck_cad(); }
export function keydown(ev: any) { cad().keydown(ev); }
export function cad_aktion_beenden() { cad().cad_aktion_beenden(); }
export function reset_cad() { cad().reset_cad(); }
