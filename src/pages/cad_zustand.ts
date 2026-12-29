// Gemeinsamer Zustand der CAD-Eingabe: Modi, Zeichenfläche, Objektliste, Raster, Anzeige-Einstellungen.
// Aus cad.ts ausgelagert (V3.8.6), damit die CAD-Werkzeuge cad.ts nicht importieren müssen.
import type { CTrans } from './trans';
import { LinkedList } from '../components/linkedlist';
import { init_cad } from './cad_aufrufe';   // Anzeige-Setter zeichnen neu


// CAD-Modi (aktuelle Eingabeart)
export const CAD_KNOTEN = 1;
export const CAD_STAB = 2;
export const CAD_KNLAST = 3;
export const CAD_LAGER = 4;
export const CAD_ELLAST = 5;
export const CAD_EINSTELLUNGEN = 6;
export const CAD_INFO = 7;
export const CAD_KNMASSE = 8;
export const CAD_DRAWER = 9;
export const CAD_MESSEN = 10;
export const CAD_BEMASSUNG = 11;
export const CAD_KNOTVERFORMUNG = 12;
export const CAD_SELECT_MULTI = 13;
export const CAD_COPY_SELECTED = 14;
export const CAD_UNSELECT_MULTI = 15;

// Zeichenfläche, Transformation, Objektliste, Auswahl, Timer
export let two: any = null;
export function set_two(wert: any) { two = wert; }
export let tr: CTrans;
export function set_tr(wert: CTrans) { tr = wert; }
export let list: LinkedList = new LinkedList(); // Empty list
class Tselected_element {
   group: any = null
};
export const selected_element = new Tselected_element
export const timer = {
   id: -1,
   set: false,
   xc: -1,
   zc: -1,
   element_selected: false,
   index_ellast: -1,
};

export function two_cad_update() { two.update(); }

// Aktive Zeiger (Touch/Stift)
export class CPointer {
   id = -1
   isPrimary = false;
   x = 0;
   y = 0;

   constructor(id: number, primary: boolean, x: number, y: number) {
      this.id = id;
      this.isPrimary = primary;
      this.x = x;
      this.y = y;
   }
}
export const pointer = [] as CPointer[]
export function reset_pointer_length() { pointer.length = 0; }

// Fangweite, Zoom, Stift und Touch
let fangweite_cursor = 20;
export function set_fangweite_cursor(wert: number) { fangweite_cursor = wert; }
export function get_fangweite_cursor() {
   return tr.World0(fangweite_cursor);
}
export function get_fangweite_cursor_org() { return fangweite_cursor; }
export let zoomIsActive = false;
export function set_zoomIsActive(wert: boolean) { zoomIsActive = wert; }
export let penLikeTouch = false;
export function set_penLikeTouch(wert: boolean) { penLikeTouch = wert; }
export let dx_offset_touch = 0;
export function set_dx_offset_touch(wert: number) { dx_offset_touch = wert; }
export let dz_offset_touch = 0;
export function set_dz_offset_touch(wert: number) { dz_offset_touch = wert; }
export let dx_offset_touch_fact = 0;
export let dz_offset_touch_fact = -1;
export function set_dx_offset_touch_factor(dx: number) { dx_offset_touch_fact = dx; }
export function set_dz_offset_touch_factor(dz: number) { dz_offset_touch_fact = dz; }
export let touch_support = true;
export function set_touch_support(wert: boolean) { touch_support = wert; }

// Gummiband und Maßlinien
export let rubberband: any = null;
export function set_rubberband(wert: any) { rubberband = wert; }
export let rubberband_drawn = false;
export function set_rubberband_drawn(wert: boolean) { rubberband_drawn = wert; }
export let masslinien_band: any = null;
export function set_masslinien_band(wert: any) { masslinien_band = wert; }
export let masslinien_drawn = false;
export function set_masslinien_drawn(wert: boolean) { masslinien_drawn = wert; }

// Raster und Maßstab
export let raster_xmin = -1.0;
export let raster_xmax = 15.0;
export let raster_zmin = -10.0;
export let raster_zmax = 10.0;
export let raster_offset_x = 0.0;
export let raster_offset_z = 0.0;
export let slmax_cad = 10.0;
export function set_slmax_cad(wert: number) { slmax_cad = wert; }
export let raster_dx = 1.0;
export let raster_dz = 1.0;
export function set_raster_dx(dx: number) { raster_dx = dx; }
export function set_raster_dz(dz: number) { raster_dz = dz; }
export function set_raster_xmin(xz: number) { raster_xmin = xz; }
export function set_raster_xmax(xz: number) { raster_xmax = xz; }
export function set_raster_zmin(xz: number) { raster_zmin = xz; }
export function set_raster_zmax(xz: number) { raster_zmax = xz; }
export function set_raster_offset_x(x: number) { raster_offset_x = x; }
export function set_raster_offset_z(z: number) { raster_offset_z = z; }

// Anzeige-Einstellungen (Setter zeichnen über init_cad neu)
export let unit_force = 'kN';
export let unit_moment = 'kNm';
export function set_show_units(wert: boolean) {
   if (wert) {
      unit_force = 'kN';
      unit_moment = 'kNm';
   } else {
      unit_force = '';
      unit_moment = '';
   }
}
export let einheit_bemassung = 'm'
export function set_einheit_bemassung(wert: string) { einheit_bemassung = wert; }
export let faktor_lagersymbol = 1.0
export function set_faktor_lagersymbol(wert: number) { faktor_lagersymbol = wert; }
export let show_raster = true;
export function set_show_raster(wert: boolean) {
   show_raster = wert;
   init_cad(2);
}
export let show_stab_qname = true;
export function set_show_stab_qname(wert: boolean) {
   show_stab_qname = wert;
   init_cad(2);
}
export let show_bewehrung = true;        // Schichtenstab: zugeordnete Bewehrung zeichnen
export function set_show_bewehrung(wert: boolean) {
   show_bewehrung = wert;
   init_cad(2);
}
export let show_qs_hoehe = false;        // Biegestab, Schichtenstab: Querschnittshöhe maßstäblich, Spannglieder darin
export function set_show_qs_hoehe(wert: boolean) {
   show_qs_hoehe = wert;
   init_cad(2);
}
export let show_knoten_id = false;
export function set_show_knoten_id(wert: boolean) {
   show_knoten_id = wert;
   init_cad(2);
}
export let show_stab_id = false;
export function set_show_stab_id(wert: boolean) {
   show_stab_id = wert;
   init_cad(2);
}
// Einflusslinien: Die Lasten der Statik sind unsichtbar und nicht pickbar, die Häkchen der Einblendungen bleiben gemerkt
let lasten_ausgeblendet = false;
let gewaehlt_knotenlasten = true;
let gewaehlt_elementlasten = true;
let gewaehlt_knotenverformung = true;
export function set_lasten_ausgeblendet(wert: boolean) {
   if (wert === lasten_ausgeblendet) return;
   lasten_ausgeblendet = wert;
   show_knotenlasten = gewaehlt_knotenlasten && !wert;
   show_elementlasten = gewaehlt_elementlasten && !wert;
   show_knotenverformung = gewaehlt_knotenverformung && !wert;
   if (wert) {                                  // sonst könnte man unsichtbare Lasten mit der Mehrfachauswahl löschen
      for (let i = 0; i < list.size; i++) {
         const obj = list.getNext(i) as any;
         if (obj.elTyp === CAD_KNLAST || obj.elTyp === CAD_KNOTVERFORMUNG) obj.multiSelected = false;
         if (obj.elTyp === CAD_STAB) {
            for (const last of obj.elast) last.multiSelected = false;
         }
      }
   }
   init_cad(2);
}
export let show_knotenlasten = true;
export function set_show_knotenlasten(wert: boolean) {
   gewaehlt_knotenlasten = wert;
   show_knotenlasten = wert && !lasten_ausgeblendet;
   init_cad(2);
}
export let show_elementlasten = true;
export function set_show_elementlasten(wert: boolean) {
   gewaehlt_elementlasten = wert;
   show_elementlasten = wert && !lasten_ausgeblendet;
   init_cad(2);
}
export let show_knotenmassen = true;
export function set_show_knotenmassen(wert: boolean) {
   show_knotenmassen = wert;
   init_cad(2);
}
export let show_bemassung = true;
export function set_show_bemassung(wert: boolean) {
   show_bemassung = wert;
   init_cad(2);
}
export let show_lager = true;
export function set_show_lager(wert: boolean) {
   show_lager = wert;
   init_cad(2);
}
export let show_knotenverformung = true;
export function set_show_knotenverformung(wert: boolean) {
   gewaehlt_knotenverformung = wert;
   show_knotenverformung = wert && !lasten_ausgeblendet;
   init_cad(2);
}
export let show_lastfall = 0;
export function set_show_lastfall(wert: number) {
   show_lastfall = wert;
   init_cad(2);
}
export const style_txt = {
   family: "'d2beam-phi', system-ui, sans-serif",
   size: 14,
   fill: 'black',
   //opacity: 0.5,
   //leading: 50
   weight: 'normal',
};
export const select_color = '#ff7f50'  //'#ffa000'
export const multiselect_color = '#84b56e'

// Prüfungen auf doppelte Eingabe
export function check_doppeltes_Lager(index1: number): boolean {
   //-----------------------------------------------------------------------------------------------------
   // eigener Iterator statt getNext, damit die Prüfung auch innerhalb einer getNext-Schleife sicher ist
   for (const obj of list) {
      if (obj.elTyp === CAD_LAGER && obj.index1 === index1) return true;
   }
   return false;
}

//--------------------------------------------------------------------------------------------------------
export function check_doppelte_Masse(index1: number): boolean {
   //-----------------------------------------------------------------------------------------------------
   for (const obj of list) {
      if (obj.elTyp === CAD_KNMASSE && obj.index1 === index1) return true;
   }
   return false;
}

//--------------------------------------------------------------------------------------------------------
export function check_doppelter_Stab(index1: number, index2: number): boolean {
   //-----------------------------------------------------------------------------------------------------
   // zwei Stäbe zwischen denselben Knoten ergäben doppelte Steifigkeit
   for (const obj of list) {
      if (obj.elTyp === CAD_STAB) {
         const i1 = obj.index1, i2 = (obj as unknown as { index2: number }).index2;
         if ((i1 === index1 && i2 === index2) || (i1 === index2 && i2 === index1)) return true;
      }
   }
   return false;
}

// Deckkraft der Füllflächen in CAD und Grafik (aus grafik.ts, V3.8.10)
export const opacity = 0.5

// Pfeil- und Textstile für Lasten, gemeinsam von grafik.ts und cad_draw_elementlasten.ts genutzt (aus grafik.ts, V3.8.11)
export const style_txt_knotenlast = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: '#ba0000',
    weight: 'bold'
};

export const style_txt_knotenlast_element = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: '#ba0000',
    weight: 'bold'
};

export const style_pfeil = {
    b: 20,
    h: 10,
    linewidth: 2,
    color: '#000000'
}

export const style_pfeil_moment_element = {
    radius: 40,
    b: 22,
    h: 14,
    linewidth: 7,
    color: '#ba0000'
}
