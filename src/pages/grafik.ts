
import { QS_I, form_aus_querschnitt, form_ok, form_zeilen, ist_querschnittsform } from './querschnittsformen';
import { QS_RECHTECK, STEILE_VOUTE, rand_neigung, voute_form } from './voute';
import { komb_titel, nbau_r } from './kombination_nl';
import { umhuellende_lesen, huelle_indizes, huelle_lfs, huelle_element, huelle_kurz, huelle_lager, KOMP, qs_oben_unten, spannung_qs, spannungen_el, hat_spannungen, type THuelleEl, type TStarr } from './umhuellende';
import { sg_zeilen, type TZeile } from "./extremwerte";
import { stufen_anzahl, stufen_voll, stufe_gezeigt, stufe_zeigen, stufe_lambda, stufen_endzustand_ausser } from "./nl_stufen";
import { kurve_laststeigerung, kontroll_text, kurve_svg, kurve_zeigen, laststeigerung_ergebnistext, zeitverlauf_diagramme, zeitverlauf_ergebnistext, zeitverlauf_hoehe, zeitverlauf_hysterese, zv_kontroll_text, type TZVDiagramme, type TZVHysterese, type TZVUnten } from "./ausgabe";
import { zv_erg, zv_zeit, type TZVErgebnis } from "./zeitverlauf";
import { pdelta_lager, pdelta_stab } from "./zv_pdelta";
import { laststeigerung, bau_zustand_komb, bau_stab_status, bau_lager_gesetzt, bau_gelenk_status } from "./rechnen_ergebnisse";
import { type TLaststeigerung } from "./rechnen_typen";
import { el_gruppe, el_name } from './elementnamen';
import { spann_tabellen, spann_tabellen_zuwachs } from './ausgabe_schicht';
import { kurve_wert, spannglied_im_stab, spannglied_kurve, spannglied_pruefen, spannglieder } from './spannglied';
import { msg, str } from '@lit/localize';
import Two from 'two.js'

import { CTrans } from './trans';
import { bettung_text, myFormat, body_padding_vertikal, zeilen_mitten } from './utility'
import { maxValue_eload_komb, maxpress_all, max_press_kombi, dyn_omega } from "./rechnen_ergebnisse";
import { xmin, xmax, zmin, zmax, slmax } from "./rechnen_zustand";
import { nelem_koppelfedern } from "./rechnen_system";
import { neigv, nur_eingabe_ueberpruefen } from "./rechnen_optionen";
import { nelTeilungen } from "./rechnen_optionen";
import { stadyn, matprop_flag, faktor_einheit_kraft, einheit_kraft } from "./rechnen_optionen";
import { nlastfaelle, nkombinationen, load, nelem_Balken, maxBettung } from "./rechnen_zustand";
import { el as element } from "./rechnen_system";
import { node, nelem, nnodes, nloads, neloads, eload } from "./rechnen_zustand";
import { element as stab } from "./rechnen_zustand"
import { querschnittset } from "./querschnitte"
import { ist_biegestab } from "./stabtypen"
import { hauptspannungen_zuwachs, spannungen_zuwachs, type THauptspannung, type TSchichtSpannungen } from "./schicht_rechnen"
import { schicht_optionen } from './schichtenstab'
import { maxValue_eigv, maxValue_u0, lagerkraefte, lagerkraefte_kombi, maxValue_w0 } from "./rechnen_ergebnisse";
import { maxValue_lf, maxValue_komb } from "./rechnen_system";
import { THIIO_flag, einflusslinien } from "./rechnen_optionen";
import { einfluss_liste, type TLastrichtung } from "./einflusslinien";
import { einfluss_auswertungen, einfluss_mit_lasten } from "./einfluss_lasten";
import { einfluss_verschiebung_text, einfluss_wert_text } from "./einfluss_ausgabe";
import { einfluss_mechanismus_zeichnen, einflusslinie_zeichnen, symbol_groesse } from "./einfluss_zeichnen";
import { set_wander_grafik_aufrufe, wander_offen, wander_zeichnen } from "./wanderlast_anzeige";
import { maxValue_eload } from "./rechnen_zustand";
import { max_S_kombi, max_disp_kombi, maxM_all, maxV_all, maxN_all, maxdisp_all } from "./rechnen_ergebnisse";
import { kombiTabelle } from "./rechnen_system";
import { nNodeDisps, nodeDisp0 } from "./rechnen_zustand";
import { System, STABWERK, app } from "./globals";
import { maxValue_dyn_eigenform, dyn_el_aus, mm_erg } from "./rechnen_ergebnisse";
import { dyn_neigv } from "./rechnen_optionen";
import { stabvorverformung_komb, eigenform_container_u, eigenform_dyn, u0_komb } from "./rechnen_system";
import { nnodalMass, nodalmass } from "./rechnen_zustand";

import { draw_sg, draw_group, get_scale_factor, reset_panel_dyn_eigenformen, verformungen_einschalten, set_reset_dyn_eigenformen_hook } from '../components/dr-control-panel'
import { saveAs } from 'file-saver';
import { init_cad, init_two_cad } from './cad_aufrufe';
import { dx_offset_touch, dz_offset_touch, faktor_lagersymbol, get_fangweite_cursor_org, unit_force, opacity, style_txt_knotenlast, style_txt_knotenlast_element, style_pfeil, style_pfeil_moment_element } from './cad_zustand';

/** Timoshenko-, Bernoulli- oder Rubin-Stab (Biegelinie mit Hermite-Ansätzen) */
const biegestab = ist_biegestab


let lastFileHandleSVG = 'documents';
let currentFilenameSVG = 'd2beam.svg'

console.log("in grafik")
let xmin0 = 0, xmax0 = 0, zmin0 = 0, zmax0 = 0

let zoomIsActive = false

//let two: Two
let domElement: any = null
let fullscreen = false;
let mouseOffsetX = 0.0
let mouseOffsetY = 0.0
let mouseDx = 0.0
let mouseDz = 0.0
let touchLoop = 0;
let touchDx = 0.0
let touchDy = 0.0
let mouseCounter = 0;
let firstTouch = true
let curDiff = 0.0
let view_diagonale = 0.0
let isPen = false
let grafik_top = 0
let allow_pan_grafik = true;

let deltaXY = 0.0
let deltaXY_alt = 0.0

let centerX = 0.0
let centerY = 0.0
let centerX_last = 0.0
let centerY_last = 0.0

// Global vars to cache touch event state
let prevDiff = -1;

let two: any = null;

// false, solange keine (gültigen) Ergebnisse vorliegen: vor dem ersten Rechnen und nach
// "neue Eingabe" bzw. Datei einlesen. Dann zeichnet drawsystem() im Tab Ergebnisse nichts,
// auch nicht beim Zoomen, Verschieben oder bei Änderungen im Control-Panel.
let grafik_hat_inhalt = false;

let xminw = 0.0, xmaxw = 0.0, zminw = 0.0, zmaxw = 0.0
let xmint = 0.0, xmaxt = 0.0, zmint = 0.0, zmaxt = 0.0

let tr: CTrans

let cursorLineh: any = null;
let cursorLinev: any = null;
let cursorWert: any = null;
let hover_markierung: any = null;   // hervorgehobene Gruppe generierter Elemente eines Stabes
let hover_stab = -1;                // Nummer dieses Stabes (elNo), -1 = keine

let drawPanel = 0
let draw_lastfall = 1
let draw_huelle = -1                 // gewählte Umhüllende (Index in umhuellende), -1 = keine
let huelle_lfs_gew: number[] | null = null   // Lastfall-Indizes der gewählten Umhüllenden
let show_kurve = true                    // Last-Verformungs-Kurve (Bedienfeld)
const kurve_groesse = { b: 0, h: 0 }     // vom Anwender gewählte Breite des Kastens und Höhe der Kurve in px (0 = Standard)
let kurve_minimiert = false               // nur Abspielzeile und Zeile mit der aktuellen Zeit (Knopf oben rechts)
let kurve_lage: { fx: number, fy: number } | null = null   // relative Lage des verschobenen Kastens (null = unten rechts)
let kurve_ls: TLaststeigerung | null = null                 // angezeigte Laststeigerung
let kurve_zv = false                                        // angezeigt: Zeitverlauf (Stufe 5c) statt Laststeigerung
// Laststufen abspielen (nl_stufen.ts): Regler, Abspielknopf und Marke auf der Kurve im Kurvenkasten
let ls_spielt = false
let ls_K = -1                             // abgespielte Kombination
let ls_t0 = 0.0, ls_i0 = 0
let ls_dauer = 10                         // Dauer des ganzen Ablaufs in s
let ls_bild_angefordert = false

// Zeitverlauf (Stufe 5c, Schritt 2): Zustand zum gewählten Zeitpunkt zv_zeit.i, Abspielen, absolute Bewegung
let zv_absolut = false                    // System um die Bodenverschiebung u_g(t) verschoben zeichnen (Bedienfeld)
let zv_spielt = false
let zv_tempo = 1.0                        // 1 = Echtzeit
let zv_unten: TZVUnten = 'u'              // unteres Diagramm im Kurvenkasten
let zv_anim_t0 = 0.0, zv_anim_tstart = 0.0
let zv_spiel_erg: TZVErgebnis | null = null   // abgespieltes Ergebnis (nach neuer Rechnung anhalten)
let zv_nur_bild = false                   // drawsystem() ohne Kurvenkasten und Höhenberechnung (je Bild beim Abspielen)
let zv_diag: TZVDiagramme | null = null   // Geometrie der Diagramme im Kurvenkasten (Zeit-Cursor)
let zv_feder = 0                          // gewählte nichtlineare Feder im Kurvenkasten (Stufe 5d)
let zv_hyst: TZVHysterese | null = null   // Hysteresekurve im Kurvenkasten (statt zv_diag)
let zv_bild_angefordert = false
const zv_cache: { erg: TZVErgebnis | null, edispL: number[][][], statik: ({ x_: number[], u: number[], w: number[] } | undefined)[] } =
    { erg: null, edispL: [], statik: [] }          // edispL [Element][n][6], statik [Element]
let zv_huellkurven = false                // Hüllkurven der Schnittgrößen als max/min-Linien (Bedienfeld)
let bau_zuwachs = false                   // Bauzustände: nur der Zuwachs der Phase gegenüber dem Ausgangszustand (Bedienfeld)
let draw_eigenform = 1
let draw_dyn_eigenform = 1

let flag_eingabe = 1

let devicePixelRatio = window.devicePixelRatio

let scaleFactor_panel = 1.0
let show_labels = false;
let show_systemlinien = true;
let show_verformungen = false;
let show_eigenformen = false;
let show_momentenlinien = false;
let show_querkraftlinien = false;
let show_normalkraftlinien = false;
let show_spannungen = false;
let show_schub = false;                     // Schubspannung τ(z) im Spannungsschnitt (Bedienfeld „Schubspannungen τ“)              // Normalspannungen oben/unten entlang der Stäbe, Schnitt mit Maus/Finger
let cursorSchnitt: any = null;
let spannung_sf = 0.0                        // Maßstab der Spannungslinien [m je N/mm²], auch für den Schnitt
let show_schiefstellung = false;
let show_lasten = true;
let show_lagerkraefte = true;
let show_stabvorverformung = false;
let show_umriss = false;
let show_alle_flaechen = false;     // bei „alle Kombinationen“/Umhüllender die Zustandsflächen aller Kombinationen zeigen
let show_gesamtverformung = false;
let show_bodenpressung = false;

let show_lasten_temp = true;
let show_gleichgewichtSG = true;

let show_dyn_eigenformen = false;
let show_dyn_animate_eigenformen = false;
let show_dyn_huellkurve = false;        // Hüllkurve ±Amplitude zur animierten Eigenform
// Animation auf eigenem Canvas über der Grafik: die Punkte der Eigenform werden einmal je drawsystem() berechnet
// (Pixel der Ruhelage und Pixel-Auslenkung für den Faktor 1), je Bild nur noch mit sin(...) skaliert.
let anim_linien: number[][] = []        // je Stab [x0, z0, dx, dz, x0, z0, dx, dz, ...] in CSS-Pixeln
let anim_canvas: HTMLCanvasElement | null = null
let anim_maske: HTMLCanvasElement | null = null           // Hilfsbild für die überstrichene Fläche
let anim_raf = 0
// Animation der Eigenformen: Auslenkung sin(2π·f_Anzeige·t) nach der Uhr, nicht nach der Zahl der Bilder.
// Kann ein Bild nicht rechtzeitig gezeichnet werden, fallen Bilder aus, die Schwingung bleibt aber zeitrichtig.
// Tempo über einen logarithmischen Regler: links Stillstand, rechts Echtzeit. Gemerkt wird die gewählte
// Anzeigefrequenz, damit sie beim Wechsel der Eigenform bleibt (höchstens die Eigenfrequenz).
let anim_fa_wahl = 1.0                  // gewählte Anzeigefrequenz in Hz, 0 = Stillstand (Voreinstellung 1 Hz)
let anim_echtzeit = false               // Regler ganz rechts
let anim_phase = Math.PI / 2.0          // Phase der Schwingung, wird je Bild weitergezählt; Start in der Extremlage
let anim_t_letzt = 0.0                  // Zeit des letzten Bildes in ms
let anim_dt_mittel = 1000.0 / 60.0      // gleitendes Mittel des Bildabstands in ms
let show_knotenmassen = false;

class TWerte {
    x = 0.0
    z = 0.0
    wert = ''
    unit = 'mm'
}

let werte = [] as TWerte[];
let index_werte = 0

const draw_wert = {
    found: false,
    x: 0.0,
    y: 0.0,
    wert: ''
}


const style_txt = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: 'black',
    //opacity: 0.5,
    //leading: 50
    weight: 'normal'
};

const style_txt_werte = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: '#006666',
    //opacity: 0.5,
    //leading: 50
    weight: 'normal'
};
const style_txt_lager = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: '#006666',
    weight: 'bold'
};

const style_pfeil_pix = {
    b: 15,
    h: 6,
    linewidth: 1,
    color: '#999999'
}

const style_pfeil_lager = {
    radius: 50,
    a: 35,
    b: 25,
    h: 16,
    linewidth: 7,
    color: '#006666'
}

const style_pfeil_knotenlast = {
    /*a: 35,*/
    b: 25,
    h: 16,
    linewidth: 7,
    color: '#ba0000'
}

const style_pfeil_knotenlast_element = {
    a: 35,
    b: 25,
    h: 16,
    linewidth: 7,
    color: '#ba0000'
}

const style_pfeil_moment = {
    radius: 50,
    b: 25,
    h: 16,
    linewidth: 7,
    color: '#ba0000'
}



let unit_force_grafik = 'kN'
let unit_moment_grafik = 'kNm'

//--------------------------------------------------------------------------------------------------------
export function set_unit_grafik(faktor: number) {
    //--------------------------------------------------------------------------------------------------------

    if (unit_force === '') {
        unit_force_grafik = ''
        unit_moment_grafik = ''
    }
    else {
        if (faktor === 1.0) {
            unit_force_grafik = 'kN'
            unit_moment_grafik = 'kNm'
        } else {
            unit_force_grafik = 'N'
            unit_moment_grafik = 'Nm'
        }
    }
}

//--------------------------------------------------------------------------------------------------------
export function reset_controlpanel_grafik() {
    //----------------------------------------------------------------------------------------------------
    console.log("in reset_controlpanel_grafik")

    scaleFactor_panel = 1.0
    show_labels = false;
    show_systemlinien = true;
    show_verformungen = false;
    show_eigenformen = false;
    show_momentenlinien = false;
    show_querkraftlinien = false;
    show_normalkraftlinien = false;
    show_spannungen = false;
    show_schub = false;
    show_schiefstellung = false;
    show_lasten = true;
    show_lagerkraefte = true;
    show_stabvorverformung = false;
    show_umriss = false;
    show_bodenpressung = false;
    show_alle_flaechen = false;
    show_gesamtverformung = false;

    show_lasten_temp = true;
    show_gleichgewichtSG = true;

    show_dyn_eigenformen = false;
    show_dyn_animate_eigenformen = false;
    show_dyn_huellkurve = false;
    anim_stoppen();
    tempo_auswahl_zeigen();
    show_knotenmassen = false;
    show_kurve = true;
    zv_absolut = false;
    zv_huellkurven = false;
    zv_spielt = false;
    bau_zuwachs = false;
}

//--------------------------------------------------------------------------------------------------------
export function select_loadcase_changed() {
    //----------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const el_select_loadcase = shadow.getElementById("id_select_loadcase") as HTMLSelectElement
        const option = el_select_loadcase.selectedOptions[0]
        draw_as = false
        if (option?.dataset.art === 'umhuellende') {
            // Umhüllende: wie „alle Kombinationen“, aber nur die gewählten
            draw_lastfall = Number(option.dataset.alle)
            draw_huelle = Number(option.dataset.nr)
            huelle_lfs_gew = huelle_lfs(draw_huelle)
        } else if (option?.dataset.art === 'antwortspektrum') {
            // multimodales Antwortspektrum: Hüllkurven stat ± E, Verformungen des Grundzustands
            draw_as = true
            draw_lastfall = (mm_erg?.statik?.lf_index ?? 0) + 1
            draw_huelle = -1
            huelle_lfs_gew = null
        } else {
            draw_lastfall = Number(el_select_loadcase.value)
            draw_huelle = -1
            huelle_lfs_gew = null
        }
        drawsystem();
    }
}

//--------------------------------------------------------------------------------------------------------
export function select_lastrichtung_changed() {
    //----------------------------------------------------------------------------------------------------
    // Einflusslinien: Last vertikal, horizontal oder senkrecht zum Stab, ohne neue Rechnung
    const el_select = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_select_lastrichtung') as HTMLSelectElement | null
    if (!el_select) return
    lastrichtung = el_select.value as TLastrichtung
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
export function select_laststellung_changed() {
    //----------------------------------------------------------------------------------------------------
    // Einflusslinien: Last 1 oder Gleichlast und Lastzug in der ungünstigsten Stellung
    const el_select = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_select_laststellung') as HTMLSelectElement | null
    if (!el_select) return
    laststellung = Number(el_select.value)
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function ansicht_merken(): () => void {
    //----------------------------------------------------------------------------------------------------
    // Wandernde Last: sie rechnet zwischendurch neu, danach sollen Auswahl, Zoom und Verschiebung wieder stimmen
    const lastfall = draw_lastfall
    const lage = [centerX, centerY, centerX_last, centerY_last, deltaXY, deltaXY_alt]
    return () => {
        const el_select = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_select_loadcase') as HTMLSelectElement | null
        if (el_select && lastfall <= el_select.options.length) {
            draw_lastfall = lastfall
            el_select.value = String(lastfall)
        }
        centerX = lage[0]
        centerY = lage[1]
        centerX_last = lage[2]
        centerY_last = lage[3]
        deltaXY = lage[4]
        deltaXY_alt = lage[5]
    }
}

set_wander_grafik_aufrufe({ zeichnen: () => drawsystem(), ansicht_merken, lastfall: () => draw_lastfall, lastrichtung: () => lastrichtung })

//--------------------------------------------------------------------------------------------------------
function laststellung_texte() {
    //----------------------------------------------------------------------------------------------------
    // max und min der gewählten Einflusslinie in der Auswahl der Laststellung
    const el_select = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_select_laststellung') as HTMLSelectElement | null
    if (!el_select || !einfluss_mit_lasten() || !einfluss_auswertungen[draw_lastfall - 1]) return
    el_select.options[1].textContent = einfluss_wert_text(draw_lastfall - 1, lastrichtung, 1.0)
    el_select.options[2].textContent = einfluss_wert_text(draw_lastfall - 1, lastrichtung, -1.0)
}

//--------------------------------------------------------------------------------------------------------
export function einfluss_bilder(): { lastrichtung: TLastrichtung, stellung: number, svg: string[] } {
    //----------------------------------------------------------------------------------------------------
    // Bilder aller Einflusslinien für das PDF mit der gewählten Lastrichtung, ohne Zoom und Verschiebung vom Bildschirm.
    // Danach stehen im svg_artboard wieder das System und auf dem Bildschirm die Zeichnung
    const svg: string[] = []
    const elem = document.getElementById('id_haupt')?.shadowRoot?.getElementById('svg_artboard')
    if (!elem) return { lastrichtung, stellung: laststellung, svg }
    const system = elem.innerHTML
    const ansicht = [centerX, centerY, deltaXY]
    centerX = 0.0
    centerY = 0.0
    deltaXY = 0.0
    try {
        for (let nr = 0; nr < einfluss_liste.length; nr++) {
            pdf_einfluss = nr
            init_two('svg_artboard');
            drawsystem('svg_artboard');
            svg.push(elem.innerHTML)
        }
    } finally {
        pdf_einfluss = -1
        centerX = ansicht[0]
        centerY = ansicht[1]
        deltaXY = ansicht[2]
    }
    init_two();
    drawsystem();
    elem.innerHTML = system
    return { lastrichtung, stellung: laststellung, svg }
}

//--------------------------------------------------------------------------------------------------------
export function select_eigenvalue_changed() {
    //----------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const el_select_eigenvalue = shadow.getElementById("id_select_eigenvalue") as HTMLSelectElement
        draw_eigenform = Number(el_select_eigenvalue.value)
        drawsystem();
    }
}

//--------------------------------------------------------------------------------------------------------
export function select_dyn_eigenvalue_changed() {
    //----------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const el_select_dyn_eigenvalue = shadow.getElementById("id_select_dyn_eigenvalue") as HTMLSelectElement
        draw_dyn_eigenform = Number(el_select_dyn_eigenvalue.value)
        regler_setzen()
        drawsystem();
    }
}

//--------------------------------------------------------------------------------------------------------
export function click_zurueck_grafik() {
    //----------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let elb = shadow.getElementById("id_button_zurueck_grafik") as HTMLButtonElement
        let ele = shadow.getElementById("id_grafik") as HTMLDivElement

        if (fullscreen) {
            ele.style.position = 'relative'
            ele.style.zIndex = ''
            ele.style.inset = ''
            ele.style.top = '0'
            fullscreen = false

            elb.innerHTML = "Fullscreen"
        }
        else {
            ele.style.position = 'absolute'
            ele.style.zIndex = '200'   // über der fixierten Tab-Leiste (z-index 100)
            ele.style.inset = '0'      // ganzer Bildschirm, auch vor dem ersten Rechnen (leere Grafik hätte sonst Breite 0)
            fullscreen = true

            elb.innerHTML = msg('zurück');
        }

        elb.style.width = 'fit-content'

        drawsystem();
    }

}

//--------------------------------------------------------------------------------------------------------
export function click_pan_button_grafik() {
    //----------------------------------------------------------------------------------------------------

    allow_pan_grafik = !allow_pan_grafik;
    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const el_pan_button = shadow.getElementById('id_button_pan_grafik') as HTMLButtonElement;

        if (allow_pan_grafik) {
            el_pan_button.innerHTML = `<svg width="1rem" height="1rem" viewBox="0 0 16 16" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
            <path fill="#ffffff" d="M16 8l-3-3v2h-4v-4h2l-3-3-3 3h2v4h-4v-2l-3 3 3 3v-2h4v4h-2l3 3 3-3h-2v-4h4v2z"></path>
            </svg>`;

        } else {
            el_pan_button.innerHTML = `<svg width="1rem" height="1rem" viewBox="0 0 16 16" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:svg="http://www.w3.org/2000/svg">
  <defs id="defs1" />
  <text
     xml:space="preserve"
     style="font-style:normal;font-variant:normal;font-weight:bold;font-stretch:normal;font-size:0.6rem;font-family:sans-serif;-inkscape-font-specification:'sans-serif Bold';text-align:start;writing-mode:lr-tb;direction:ltr;text-anchor:start;fill:#ffffff;fill-opacity:1;stroke-width:0.0"
     x="0.0"
     y="12.0"
     transform="scale(1.0,1.0)"><tspan
       id="tspan6"
       style="stroke-width:0.0"
       x="0.0"
       y="12.0">123</tspan></text>
</svg>`;
        }
    }
}

//--------------------------------------------------------------------------------------------------- i n i t _ t w o

export function init_two(svg_id = 'artboard', setEvents = true) {

    console.log(":::::::::::::::::::::::::::::::::::::::::::::::::::::::")
    console.log("init_two two", svg_id, two)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        if (two !== null) {

            two.unbind('update')
            two.pause()
            two.removeEventListener()
            console.log("two.clear", two.clear());

        }


        if (domElement != null) {
            let parent = domElement.parentElement
            if (parent) parent.removeChild(domElement);

        }

        console.log("__________________________________  G R A F I K  ___________")
        if (svg_id === 'svg_artboard') {
            const elem = shadow.getElementById(svg_id) as any; //HTMLDivElement;

            if (elem.childElementCount > 0) elem.removeChild(elem?.lastChild);   // war > 2
        }

        var params = {
            fullscreen: false,
            type: (svg_id === 'svg_artboard') ? Two.Types.svg : Two.Types.canvas,
        };

        if (two) two.clear();
        two = null;
        const artboard = shadow.getElementById(svg_id) as any;

        two = new Two(params).appendTo(artboard);

        if (svg_id === 'artboard' && setEvents) {
            domElement = two.renderer.domElement;

            domElement.addEventListener('wheel', wheel, { passive: false });
            domElement.addEventListener('mousedown', mousedown, false);
            domElement.addEventListener('mouseup', mouseup, false);
            domElement.addEventListener('pointermove', pointermove, false);

            domElement.addEventListener('touchstart', touchstart, { passive: false });
            domElement.addEventListener('touchmove', touchmove, { passive: false });
            domElement.addEventListener('touchend', touchend, { passive: false });
        }
    }
}

//--------------------------------------------------------------------------------------------------------
export function init_panel() {
    //----------------------------------------------------------------------------------------------------

    console.log("init_panel")

    if (drawPanel === 0) {
        drawPanel = 1;
    }
}

//---------------------------------------------------------------------------------------------------
// Optionen der Auswahllisten (Lastfall, Kombination, Eigenform, Knickfigur) werden per DOM erzeugt
// und nicht von Lit gerendert. Art und Nummer werden deshalb an der Option gespeichert, damit
// update_select_texts() sie nach einem Sprachwechsel neu beschriften kann.

type TOptionArt = 'lastfall' | 'kombination' | 'alle_kombinationen' | 'umhuellende' | 'eigenform' | 'knickfigur' | 'antwortspektrum' | 'einflusslinie';

// Auswahl „Antwortspektrum“ (statisch + Erdbeben): Hüllkurven des multimodalen Verfahrens zeichnen
let draw_as = false

// Einflusslinien: Richtung der wandernden Last; Nummer der Einflusslinie im Bild für das PDF, -1 = kein solches Bild
let lastrichtung: TLastrichtung = 'vertikal'
let pdf_einfluss = -1
let laststellung = 0          // 0 = Last 1, 1 bzw. -1 = Gleichlast und Lastzug in der Stellung für max bzw. min

function option_text(art: string, nr: number) {
    switch (art) {
        case 'lastfall': return msg('Lastfall') + ' ' + nr;
        case 'kombination': return komb_titel(nr - 1);
        case 'alle_kombinationen': return msg('alle Kombinationen');
        case 'umhuellende': return umhuellende_lesen()[nr]?.name ?? '';
        case 'eigenform': return msg('Eigenform') + ' ' + nr;
        case 'knickfigur': return msg('Knickfigur') + ' ' + nr;
        case 'antwortspektrum': return msg('Antwortspektrum (multimodal)');
        case 'einflusslinie': return einfluss_liste[nr - 1]?.name ?? '';
    }
    return '';
}

function create_option(art: TOptionArt, value: number | string, nr: number) {
    const option = document.createElement('option');
    option.value = String(value);
    option.dataset.art = art;
    option.dataset.nr = String(nr);
    option.textContent = option_text(art, nr);
    return option;
}

//---------------------------------------------------------------------------------------------------
export function update_select_texts() {
    //-----------------------------------------------------------------------------------------------
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;
    for (const id of ['id_select_loadcase', 'id_select_eigenvalue', 'id_select_dyn_eigenvalue']) {
        const el_select = shadow.getElementById(id) as HTMLSelectElement | null;
        if (!el_select) continue;
        for (const option of el_select.options) {
            const art = option.dataset.art;
            if (art) option.textContent = option_text(art, Number(option.dataset.nr));
        }
    }
}

//---------------------------------------------------------------------------------------------------
export function ergebnisse_grafik_loeschen() {
    //-----------------------------------------------------------------------------------------------
    // Tab Ergebnisse leeren und Auswahllisten/Export-Button ausblenden (wie beim Programmstart)

    grafik_hat_inhalt = false;
    kurve_grafik_aktualisieren();
    const leg = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_legende_federn') as HTMLDivElement | null
    if (leg) leg.style.display = 'none'

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;

    const el_group = shadow.getElementById('id_grafik_group') as HTMLDivElement | null;
    if (el_group !== null) {
        el_group.style.display = 'none';
    }
    for (const id of ['id_select_loadcase', 'id_select_eigenvalue', 'id_select_dyn_eigenvalue']) {
        const el_select = shadow.getElementById(id) as HTMLSelectElement | null;
        if (el_select !== null) {
            el_select.replaceChildren();
        }
    }
    if (two !== null) {
        two.clear();
        two.update();
    }
}

//--------------------------------------------------------------------------------------------------- i n i t _ g r a f i k

export function init_grafik(flag: number) {

    flag_eingabe = flag;   // 0 = Eingabe überprüfen

    mouseDx = 0.0
    mouseDz = 0.0
    touchLoop = 0
    firstTouch = true

    zoomIsActive = false
    draw_wert.found = false
    isPen = false

    centerX = 0.0
    centerY = 0.0
    centerX_last = 0.0
    centerY_last = 0.0

    init_panel()


    devicePixelRatio = window.devicePixelRatio
    console.log('devicePixelRatio =  ', devicePixelRatio)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        // Auswahllisten und Export-Button sind bis zum ersten Rechnen ausgeblendet (dr-haupt.ts)
        const el_group = shadow.getElementById('id_grafik_group') as HTMLDivElement | null;
        if (el_group !== null) {
            el_group.style.display = '';
        }
        grafik_hat_inhalt = true;

        const el_select = shadow.getElementById('id_select_loadcase') as HTMLSelectElement;

        while (el_select.hasChildNodes()) {  // alte Optionen entfernen
            // @ts-ignore
            el_select.removeChild(el_select?.lastChild);
        }
        draw_lastfall = 1
        draw_huelle = -1
        huelle_lfs_gew = null
        draw_as = false

        const el_select_eigv = shadow.getElementById('id_select_eigenvalue') as HTMLSelectElement;
        const el_select_dyn_eigv = shadow.getElementById('id_select_dyn_eigenvalue') as HTMLSelectElement;

        while (el_select_eigv.hasChildNodes()) {  // alte Optionen entfernen
            // @ts-ignore
            el_select_eigv.removeChild(el_select_eigv?.lastChild);
        }
        draw_eigenform = 1

        while (el_select_dyn_eigv.hasChildNodes()) {  // alte Optionen entfernen
            // @ts-ignore
            el_select_dyn_eigv.removeChild(el_select_dyn_eigv?.lastChild);
        }
        draw_dyn_eigenform = 1

        const el_lastrichtung = shadow.getElementById('id_div_select_lastrichtung') as HTMLDivElement
        if (einflusslinien) {
            el_lastrichtung.style.display = ''
            el_select.style.width = '15rem'         // Namen der Einflusslinien
            const el_stellung = shadow.getElementById('id_select_laststellung') as HTMLSelectElement
            if (flag !== 0 && einfluss_mit_lasten()) {
                el_stellung.style.display = ''
            } else {
                el_stellung.style.display = 'none'
                laststellung = 0
                el_stellung.value = '0'
            }
        } else {
            el_lastrichtung.style.display = 'none'
            el_select.style.width = ''
        }

        if (einflusslinien) {
            for (let i = 0; i < einfluss_liste.length; i++) {
                el_select.appendChild(create_option('einflusslinie', i + 1, i + 1));
            }
            el_select_dyn_eigv.style.display = "none"
            el_select_eigv.style.display = "none"

        } else if (THIIO_flag === 0 && matprop_flag === 0) {

            for (let i = 0; i < nlastfaelle; i++) {
                el_select.appendChild(create_option('lastfall', +i + 1, +i + 1));
            }

            for (let i = 0; i < nkombinationen; i++) {
                el_select.appendChild(create_option('kombination', +i + 1 + nlastfaelle, +i + 1));
            }

            if (nkombinationen > 0) {

                el_select.appendChild(create_option('alle_kombinationen', +nkombinationen + 1 + nlastfaelle, 0));
                huelle_optionen(el_select, +nkombinationen + 1 + nlastfaelle)
            }

            if (stadyn === 2) as_option(el_select)

            if (stadyn === 0) { // Statik, Th. I. Ordnung: keine Knickfiguren
                el_select_dyn_eigv.style.display = "none"
                el_select_eigv.style.display = "none"
            } else {    // Dynamik
                el_select_eigv.style.display = "none"

                el_select_dyn_eigv.style.display = "block"

                for (let i = 0; i < dyn_neigv; i++) {
                    el_select_dyn_eigv.appendChild(create_option('eigenform', +i + 1, +i + 1));
                }
            }

        } else if (THIIO_flag === 1 || matprop_flag > 0) {

            el_select_dyn_eigv.style.display = "none"
            if (stadyn === 2) {   // statisch + Erdbeben: Eigenformen der linearen Eigenwertberechnung
                el_select_dyn_eigv.style.display = "block"
                for (let i = 0; i < dyn_neigv; i++) {
                    el_select_dyn_eigv.appendChild(create_option('eigenform', +i + 1, +i + 1));
                }
            }

            for (let i = 0; i < nkombinationen; i++) {
                el_select.appendChild(create_option('kombination', +i + 1, +i + 1));
            }

            if (nkombinationen > 0) {

                el_select.appendChild(create_option('alle_kombinationen', +nkombinationen + 1, 0));
                huelle_optionen(el_select, +nkombinationen + 1)
            }
            if (stadyn === 2) as_option(el_select)

            // Knickfiguren gibt es nur nach Th. II. O. (nichtlineares Material allein rechnet keine Eigenwerte)
            if (THIIO_flag === 1 && neigv > 0) {
                el_select_eigv.style.display = "block"
                for (let i = 0; i < neigv; i++) {
                    el_select_eigv.appendChild(create_option('knickfigur', +i + 1, +i + 1));
                }
            } else {
                el_select_eigv.style.display = "none"
            }
        }
    }

}

//--------------------------------------------------------------------------------------------------------
function pointermove(ev: PointerEvent) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault();

    switch (ev.pointerType) {
        case "mouse":
            isPen = false
            mousemove(ev);
            break;
        case "pen":
            isPen = true
            break;
        // case "touch":
    }
}

//--------------------------------------------------------------------------------------------------------
function touchmove(ev: TouchEvent) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault();

    if (ev.touches.length === 2) {

        let dx = ev.touches[0].clientX - ev.touches[1].clientX
        let dy = ev.touches[0].clientY - ev.touches[1].clientY
        curDiff = Math.sqrt(dx * dx + dy * dy) //* 0.25;

        let x = (ev.touches[0].clientX + ev.touches[1].clientX) / 2
        let y = (ev.touches[0].clientY + ev.touches[1].clientY) / 2

        mouseDx += x - touchDx
        mouseDz += y - touchDy
        // console.log("finger 1", mouseDx, mouseDz, touchLoop)
        touchDx = x
        touchDy = y

        centerX = centerX_last + tr.World0(mouseDx)
        centerY = centerY_last + tr.World0(mouseDz)

        if (touchLoop === 1) {

            deltaXY = -tr.World0((curDiff - prevDiff)) + deltaXY_alt

            drawsystem()
        } else {
            touchLoop = 1
            if (firstTouch) {
                prevDiff = curDiff;
                firstTouch = false
            } else {
                prevDiff = curDiff;
            }

            touchDx = x
            touchDy = y
            mouseDx = 0.0
            mouseDz = 0.0

        }
    }
    else if (ev.touches.length === 1) {

        let x = (ev.touches[0].clientX)
        let y = (ev.touches[0].clientY)
        if (isPen) {
            let xo = ev.touches[0].clientX
            let yo = ev.touches[0].clientY - grafik_top
            if (cursorLineh) two.remove(cursorLineh);
            if (cursorLinev) two.remove(cursorLinev);
            let len = view_diagonale / 20  //tr.Pix0(view_diagonale / 20);
            cursorLineh = two.makeLine(xo - len, yo, xo + len, yo);
            cursorLinev = two.makeLine(xo, yo - len, xo, yo + len);
            if (show_spannungen || show_schub) draw_spannungsschnitt(xo, yo);
            draw_werte(xo, yo);
        } else {
            if (allow_pan_grafik) {
                if (touchLoop === 1) {
                    mouseDx += x - touchDx
                    mouseDz += y - touchDy
                    // console.log("finger 1", mouseDx, mouseDz, touchLoop)
                    touchDx = x
                    touchDy = y

                    centerX = centerX_last + tr.World0(mouseDx)
                    centerY = centerY_last + tr.World0(mouseDz)
                    drawsystem()
                } else {
                    touchLoop = 1
                    touchDx = x
                    touchDy = y
                    mouseDx = 0.0
                    mouseDz = 0.0
                }
            }
            else {
                x = ev.touches[0].clientX
                y = ev.touches[0].clientY - grafik_top

                let dx_offset = dx_offset_touch / devicePixelRatio;
                let dy_offset = dz_offset_touch / devicePixelRatio;

                let xo = x + dx_offset
                let yo = y + dy_offset

                if (cursorLineh) two.remove(cursorLineh);
                if (cursorLinev) two.remove(cursorLinev);
                let len = view_diagonale / 20  //tr.Pix0(view_diagonale / 20);
                cursorLineh = two.makeLine(xo - len, yo, xo + len, yo);
                cursorLinev = two.makeLine(xo, yo - len, xo, yo + len);

                if (show_spannungen || show_schub) draw_spannungsschnitt(xo, yo);
                draw_werte(xo, yo);
            }
        }

    }
    isPen = false
}

//--------------------------------------------------------------------------------------------------------
function touchstart(ev: TouchEvent) {
    //--------------------------------------------------------------------------------------------------------
    ev.preventDefault();

    mouseOffsetX = ev.touches[0].clientX
    mouseOffsetY = ev.touches[0].clientY
    if (ev.touches.length === 1) {
        touchLoop = 1
        touchDx = mouseOffsetX
        touchDy = mouseOffsetY
        mouseDx = 0.0
        mouseDz = 0.0
    }
    if (ev.touches.length === 2) {
        touchLoop = 0

    }

}

//--------------------------------------------------------------------------------------------------------
function touchend(ev: TouchEvent) {
    //--------------------------------------------------------------------------------------------------------
    ev.preventDefault();
    if (ev.touches.length === 1) {
        touchLoop = 0
    }
    if (ev.touches.length === 0) {

        touchLoop = 0

        centerX_last = centerX
        centerY_last = centerY
    }
    touchLoop = 0

    deltaXY_alt = deltaXY

}



//--------------------------------------------------------------------------------------------------------
function wheel(ev: WheelEvent) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault()

    if (ev.deltaY > 0) {       // Bild wird kleiner
        mouseCounter++;
        deltaXY += tr.World0(30)
    }
    else if (ev.deltaY < 0) {   // zoom in, Detail
        mouseCounter--;
        deltaXY -= tr.World0(30)
    }


    // let startTime: any
    // let endTime: any
    drawsystem()
}

//--------------------------------------------------------------------------------------------------------
function mousedown(ev: any) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault()

    if (allow_pan_grafik) {
        zoomIsActive = true

        mouseOffsetX = ev.offsetX
        mouseOffsetY = ev.offsetY

        mouseDx = 0.0
        mouseDz = 0.0
    }

}

//--------------------------------------------------------------------------------------------------------
function mousemove(ev: MouseEvent) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault()


    if (zoomIsActive) {
        mouseDx += ev.offsetX - mouseOffsetX
        mouseDz += ev.offsetY - mouseOffsetY
        mouseOffsetX = ev.offsetX
        mouseOffsetY = ev.offsetY
        centerX = centerX_last + tr.World0(mouseDx)
        centerY = centerY_last + tr.World0(mouseDz)
        drawsystem()
    }
    else {
        stabgruppe_hervorheben(ev.offsetX, ev.offsetY);
        if (show_spannungen || show_schub) draw_spannungsschnitt(ev.offsetX, ev.offsetY);
        if (werte.length > 0) {
            let x0 = ev.offsetX
            let y0 = ev.offsetY
            draw_werte(x0, y0);

        }
    }
}

//--------------------------------------------------------------------------------------------------------
function mouseup(ev: any) {
    //----------------------------------------------------------------------------------------------------

    ev.preventDefault()

    zoomIsActive = false

    centerX_last = centerX
    centerY_last = centerY

}


//--------------------------------------------------------------------------------------------------------
function ergebnislinien_angezeigt(): boolean {
    //----------------------------------------------------------------------------------------------------
    // Verformungen, Zustandslinien, Eigenformen usw. sichtbar? (dann keine Hervorhebung der Stabgruppe)
    return show_verformungen || show_eigenformen || show_momentenlinien || show_querkraftlinien ||
        show_normalkraftlinien || show_schiefstellung || show_stabvorverformung || show_gesamtverformung ||
        show_bodenpressung || show_dyn_eigenformen || show_dyn_animate_eigenformen || werte.length > 0 || show_spannungen || show_schub
}

//--------------------------------------------------------------------------------------------------------
function stabgruppe_hervorheben(x0: number, z0: number) {
    //----------------------------------------------------------------------------------------------------
    // Liegt ein geteilter Stab innerhalb der Cursorfangweite, werden alle aus ihm generierten
    // Elemente (z. B. 3.1 bis 3.4) farbig hervorgehoben

    let stab_nr = -1
    let min_abstand2 = get_fangweite_cursor_org() ** 2
    if (ergebnislinien_angezeigt() || einflusslinien) min_abstand2 = -1   // nur beim reinen System, sonst zu unruhig
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!element[ielem]?.isActive) continue
        const ax = tr.xPix(element[ielem].x1), az = tr.zPix(element[ielem].z1)
        const bx = tr.xPix(element[ielem].x2), bz = tr.zPix(element[ielem].z2)
        const dx = bx - ax, dz = bz - az
        const l2 = dx * dx + dz * dz
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((x0 - ax) * dx + (z0 - az) * dz) / l2)) : 0
        const ex = ax + t * dx - x0, ez = az + t * dz - z0
        const d2 = ex * ex + ez * ez
        if (d2 < min_abstand2) {
            min_abstand2 = d2
            stab_nr = el_gruppe(ielem)
        }
    }

    // nur geteilte Stäbe, ein einzelnes Element braucht keine Gruppenmarkierung
    if (stab_nr >= 0) {
        let anzahl = 0
        for (let ielem = 0; ielem < nelem; ielem++) if (el_gruppe(ielem) === stab_nr) anzahl++
        if (anzahl < 2) stab_nr = -1
    }

    if (stab_nr === hover_stab) return
    if (hover_markierung) {
        two.remove(hover_markierung)
        hover_markierung = null
    }
    hover_stab = stab_nr
    if (stab_nr >= 0) {
        const group = new Two.Group()
        for (let ielem = 0; ielem < nelem; ielem++) {
            if (el_gruppe(ielem) !== stab_nr || !element[ielem]?.isActive) continue
            const line = new Two.Line(tr.xPix(element[ielem].x1), tr.zPix(element[ielem].z1), tr.xPix(element[ielem].x2), tr.zPix(element[ielem].z2))
            line.stroke = 'rgba(255, 140, 0, 0.55)'
            line.linewidth = 10
            line.cap = 'round'
            group.add(line)
        }
        two.add(group)
        hover_markierung = group
    }
    two.update()
}

//--------------------------------------------------------------------------------------------------------
function draw_werte(x0: number, z0: number) {
    //----------------------------------------------------------------------------------------------------
    if (werte.length > 0) {
        let index = -1
        let mind = 1.e30
        for (let i = 0; i < werte.length; i++) {
            let dx = x0 - werte[i].x
            let dz = z0 - werte[i].z
            let d = dx * dx + dz * dz

            if (d < mind && d < (view_diagonale / 20) ** 2) {
                mind = d
                index = i
            }
        }
        if (index > -1) {
            draw_wert.found = true
            draw_wert.x = werte[index].x
            draw_wert.y = werte[index].z
            draw_wert.wert = werte[index].wert

            {      // Beschriftung Verformungen, Zustandslinien über MouseMove

                if (cursorWert) two.remove(cursorWert);

                let group = new Two.Group();

                let rect = new Two.Rectangle(draw_wert.x + 60 + 4, draw_wert.y - 7, 120, 20)
                rect.fill = 'white'
                rect.stroke = 'white'
                rect.linewidth = 1
                group.add(rect)
                let txt = new Two.Text(draw_wert.wert, draw_wert.x + 5, draw_wert.y - 5, style_txt_werte)
                txt.alignment = 'left'
                txt.baseline = 'middle'
                group.add(txt)
                let box = txt.getBoundingClientRect()
                rect.width = box.width
                rect.position.x = draw_wert.x + 4 + box.width / 2
                let radius = 4 / devicePixelRatio
                let kreis = new Two.Circle(draw_wert.x, draw_wert.y, radius, 12)
                kreis.fill = '#ff0000';
                group.add(kreis)
                draw_wert.found = false
                two.add(group)
                cursorWert = group;
            }

            two.update();
        }
        else {
            draw_wert.found = false
            if (cursorWert) two.remove(cursorWert);
            cursorWert = null;

            two.update();
        }

    }
}
//--------------------------------------------------------------------------------------------------------
// Normalspannungen (Ergebnisse): σ = N/A ± M·z/I an Ober- und Unterseite entlang der Stäbe, oben über dem Stab,
// unten darunter, jeweils der Betrag; blau = Zug, rot = Druck. Mit Maus oder Finger: Spannungsverteilung über die
// Querschnittshöhe an der Stelle des Cursors
//--------------------------------------------------------------------------------------------------------
const FARBE_ZUG = '#0050dc'
const FARBE_DRUCK = '#dc0000'

function draw_spannungen_grafik() {
    show_schub = draw_sg.T
    show_spannungen = draw_sg.S
    if (show_spannungen) { show_momentenlinien = false; show_querkraftlinien = false; show_normalkraftlinien = false }
    if (!draw_group) drawsystem();
}

//--------------------------------------------------------------------------------------------------------
// Umhüllende (Stufe 6d)
//--------------------------------------------------------------------------------------------------------
function in_huelle(lf: number): boolean {
    // bei gewählter Umhüllender nur deren Kombinationen (Verformungen, Spannungen bei „alle“)
    return draw_huelle < 0 || (huelle_lfs_gew?.includes(lf) ?? false)
}
function as_option(el_select: HTMLSelectElement) {
    // statisch + Erdbeben: Hüllkurven des multimodalen Antwortspektrumverfahrens als letzte Auswahl
    if (as_huelle_vorhanden()) el_select.appendChild(create_option('antwortspektrum', 'as', 0))
}

//--------------------------------------------------------------------------------------------------------
function huelle_optionen(el_select: HTMLSelectElement, alle: number) {
    // je gültiger Zeile der Tabelle „Umhüllende“ eine Option hinter „alle Kombinationen“
    const linear = THIIO_flag === 0 && matprop_flag === 0
    umhuellende_lesen().forEach((u, j) => {
        const option = create_option('umhuellende', 'u' + j, j)
        option.dataset.alle = String(alle)
        if (!huelle_indizes(u.text, linear ? 0 : nbau_r, nkombinationen)) {
            option.disabled = true
            option.textContent += ' (' + msg('ungültig') + ': ' + u.text + ')'
        }
        el_select.appendChild(option)
    })
}

//--------------------------------------------------------------------------------------------------------
function draw_huelle_sg(two: Two, lfs: number[], g: 'M' | 'V' | 'N' | 'w', unit: string, nur_massstab = false): number {
    //----------------------------------------------------------------------------------------------------
    // max/min-Linien über die Kombinationen lfs (Lastfall-Indizes) je Stab, mit der maßgebenden Kombination.
    // Die Stellen aller Kombinationen werden vereinigt, dazwischen wird linear interpoliert; an Sprüngen
    // (zwei Zeilen an derselben Stelle) gelten linker und rechter Grenzwert getrennt.
    const th2 = !(THIIO_flag === 0 && matprop_flag === 0)
    // w: Verschiebung senkrecht zum Stab in mm, Maßstab wie bei den Verformungen, ohne starre Enden
    const kurz = huelle_kurz
    const fk = g === 'w' ? 1000.0 : faktor_einheit_kraft
    const c = KOMP.indexOf(g)

    // starre Stabenden wie bei den Zustandslinien (aus den Stabendgrößen des elastischen Teils)
    const starr: TStarr = (ielem, lf) => {
        const M = sg_starre_enden(ielem, lf, 0), V = sg_starre_enden(ielem, lf, 1), N = sg_starre_enden(ielem, lf, 2)
        return M && V && N ? { aL: stab[ielem].aL, aR: stab[ielem].aR, M, V, N } : null
    }
    type THuelle = { ielem: number, xs: number[], max: number[], min: number[], imax: number[], imin: number[] }
    const huellen: THuelle[] = []
    let smax = 0.0
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!stab[ielem].isActive) continue
        const e = huelle_element(ielem, lfs, show_gleichgewichtSG, th2, g === 'w' ? null : starr)
        if (!e) continue
        const h: THuelle = { ielem, xs: e.xs, max: e.max[c], min: e.min[c], imax: e.imax[c], imin: e.imin[c] }
        for (let i = 0; i < h.xs.length; i++) smax = Math.max(smax, Math.abs(h.max[i]), Math.abs(h.min[i]))
        huellen.push(h)
    }
    if (!(smax > 0.0)) return 0.0
    const sf = (g === 'w' ? 0.1 : 0.05) * slmax / smax * scaleFactor_panel
    if (nur_massstab) return sf

    // Farbe nach dem Vorzeichen wie die Zustandsflächen (positiv blau, negativ rot), dunkler
    const farbe_vz = (w: number) => w >= 0.0 ? '#0b3d91' : '#8b0000'
    type TP = { px: number, pz: number, ax: number, az: number, w: number }
    const punkt = (ielem: number, x: number, w: number): TP => {
        const si = stab[ielem].sinus, co = stab[ielem].cosinus
        const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
        return { px: tr.xPix(xs1 + x * co - si * w * sf), pz: tr.zPix(zs1 + x * si + co * w * sf), ax: tr.xPix(xs1 + x * co), az: tr.zPix(zs1 + x * si), w }
    }
    // Linienzug, an Vorzeichenwechseln auf der Stabachse geteilt und je Teil nach dem Vorzeichen gefärbt
    const linie_vz = (ps: TP[], lw: number) => {
        let lauf: [number, number][] = [], vz = 0
        const fertig = () => {
            if (lauf.length > 1) {
                const l = two.makePath(lauf.map(([x, z]) => new Two.Anchor(x, z)))
                l.closed = false; l.noFill(); l.stroke = farbe_vz(vz); l.linewidth = lw
            }
            lauf = []
        }
        for (let k = 0; k < ps.length; k++) {
            const p = ps[k]
            if (k > 0 && ps[k - 1].w * p.w < 0.0) {
                const q = ps[k - 1], t = q.w / (q.w - p.w)
                const c: [number, number] = [q.ax + t * (p.ax - q.ax), q.az + t * (p.az - q.az)]
                lauf.push(c); fertig(); lauf.push(c); vz = 0
            }
            if (vz === 0 && p.w !== 0.0) vz = Math.sign(p.w)
            lauf.push([p.px, p.pz])
        }
        fertig()
    }
    const text = (w: number, lf: number) => myFormat(w * fk, 1, 2) + ' ' + unit + ' (' + kurz(lf) + ')'
    const beschriften = (ielem: number, x: number, w: number, lf: number, oben: boolean, x_stab = -1) => {
        if (Math.abs(w) <= 1e-6 * smax) return
        const p = punkt(ielem, x, w)
        const str = text(w, lf) + (x_stab >= 0 ? ', x = ' + myFormat(x_stab, 2, 2) + ' m' : '')
        const txt = two.makeText(str, p.px, p.pz, { ...style_txt, fill: farbe_vz(w) })
        const dx = p.px - p.ax, dz = p.pz - p.az
        if (Math.abs(dx) >= Math.abs(dz)) {
            txt.alignment = dx < 0.0 ? 'right' : 'left'
            txt.baseline = oben ? 'bottom' : 'top'
        } else {
            txt.alignment = 'left'
            txt.baseline = dz < 0.0 ? 'bottom' : 'top'
        }
    }

    // Eingabestäbe (Stab.Teil): Verbindungen zum Stab und Beschriftung nur an deren Enden, Extremwert je Eingabestab
    const gruppen: THuelle[][] = []
    for (const h of huellen) {
        const letzte = gruppen[gruppen.length - 1]?.at(-1)
        const gr = el_gruppe(h.ielem)
        if (letzte && gr >= 0 && el_gruppe(letzte.ielem) === gr && letzte.ielem === h.ielem - 1) gruppen[gruppen.length - 1].push(h)
        else gruppen.push([h])
    }

    for (const gruppe of gruppen) {
        const erste = gruppe[0], letzte = gruppe[gruppe.length - 1]
        // Stelle x vom Anfang des Eingabestabs: Längen der vorigen Elemente plus starres Ende am Anfang
        const x0 = new Map<number, number>()
        let summe = 0.0
        for (const h of gruppe) {
            x0.set(h.ielem, summe + stab[h.ielem].aL)
            summe += Math.hypot(stab[h.ielem].x2 - stab[h.ielem].x1, stab[h.ielem].z2 - stab[h.ielem].z1)
        }
        const x_stab = (h: THuelle, i: number) => (x0.get(h.ielem) ?? 0.0) + h.xs[i]

        for (const art of ['max', 'min'] as const) {
            // ganzer Linienzug des Eingabestabs (Sprünge an den Elementübergängen eingeschlossen)
            const ps: TP[] = []
            for (const h of gruppe) {
                const ws = art === 'max' ? h.max : h.min
                for (let i = 0; i < h.xs.length; i++) ps.push(punkt(h.ielem, h.xs[i], ws[i]))
            }
            linie_vz(ps, 2 / devicePixelRatio)
            // Enden mit der Stabachse verbinden
            for (const p of [ps[0], ps[ps.length - 1]]) {
                const l = two.makeLine(p.ax, p.az, p.px, p.pz)
                l.stroke = farbe_vz(p.w)
                l.linewidth = 1 / devicePixelRatio
            }
        }
        // Werte unter dem Cursor
        for (const h of gruppe) {
            for (let i = 0; i < h.xs.length; i++) {
                for (const [w, lf, vor] of [[h.max[i], h.imax[i], 'max'], [h.min[i], h.imin[i], 'min']] as [number, number, string][]) {
                    const p = punkt(h.ielem, h.xs[i], w)
                    werte.push(new TWerte())
                    werte[index_werte].x = p.px
                    werte[index_werte].z = p.pz
                    werte[index_werte].wert = vor + ' ' + g + ' = ' + text(w, lf) + ', x = ' + myFormat(x_stab(h, i), 2, 2) + ' m'
                    index_werte++
                }
            }
        }
        if (!show_labels) continue

        // Enden des Eingabestabs
        const ende = (h: THuelle, i: number) => {
            beschriften(h.ielem, h.xs[i], h.max[i], h.imax[i], true)
            if (Math.abs(h.min[i] - h.max[i]) > 1e-6 * smax) beschriften(h.ielem, h.xs[i], h.min[i], h.imin[i], false)
        }
        ende(erste, 0)
        ende(letzte, letzte.xs.length - 1)
        // größter Wert der max-Linie und kleinster der min-Linie im Inneren, wenn über den Endwerten, mit Stelle x
        const innen = (ws: (h: THuelle) => number[], gr: boolean) => {
            let best: { h: THuelle, i: number } | null = null
            for (const h of gruppe) {
                const v = ws(h)
                for (let i = 0; i < v.length; i++) {
                    if ((h === erste && i === 0) || (h === letzte && i === v.length - 1)) continue
                    if (!best || (gr ? v[i] > ws(best.h)[best.i] : v[i] < ws(best.h)[best.i])) best = { h, i }
                }
            }
            if (!best) return null
            const w = ws(best.h)[best.i]
            const e1 = ws(erste)[0], e2 = ws(letzte)[letzte.xs.length - 1]
            return (gr ? w > Math.max(e1, e2) + 1e-6 * smax : w < Math.min(e1, e2) - 1e-6 * smax) ? best : null
        }
        const km = innen((h) => h.max, true), kn = innen((h) => h.min, false)
        if (km) beschriften(km.h.ielem, km.h.xs[km.i], km.h.max[km.i], km.h.imax[km.i], true, x_stab(km.h, km.i))
        if (kn) beschriften(kn.h.ielem, kn.h.xs[kn.i], kn.h.min[kn.i], kn.h.imin[kn.i], false, x_stab(kn.h, kn.i))
    }
    return sf
}

// Gezeichnete Lastfälle/Kombinationen wie bei den Zustandslinien: erster Index und Anzahl (Anzahl > 1: alle)
function sg_auswahl(): { lf_index: number, nLoop: number, th2: boolean } {
    const th2 = !(THIIO_flag === 0 && matprop_flag === 0)
    if (!th2) {
        if (draw_lastfall <= nlastfaelle + nkombinationen) return { lf_index: draw_lastfall - 1, nLoop: 1, th2 }
        return { lf_index: nlastfaelle, nLoop: nkombinationen, th2 }
    }
    if (draw_lastfall <= nkombinationen) return { lf_index: draw_lastfall - 1, nLoop: 1, th2 }
    return { lf_index: 0, nLoop: nkombinationen, th2 }
}

// Spannungen an den Stützstellen eines Elements: Stellen x [m], σ oben, σ unten
function spannungs_zeilen(ielem: number, lf: number, bau_a: number, th2: boolean): { x: number[], so: number[], su: number[] } | null {
    if (!hat_spannungen(ielem)) return null
    const zeilen = bau_sg_zeilen(ielem, lf, bau_a, show_gleichgewichtSG, th2)
    if (zeilen.length < 2) return null
    const x: number[] = [], so: number[] = [], su: number[] = []
    const schicht_zuwachs = bau_a >= 0 && ist_schicht_el(ielem)
    for (const r of zeilen) {
        if (schicht_zuwachs) {
            const sp = schicht_spannungen(ielem, r.x, lf, bau_a)
            x.push(r.x); so.push(sp.so); su.push(sp.su)
            continue
        }
        const [o, u] = spannungen_el(ielem, r.x, r.N, r.M, lf)!
        x.push(r.x); so.push(o); su.push(u)
    }
    return { x, so, su }
}

// Geometrie eines Querschnitts für τ(z) beim Timoshenko-Stab: Lagen von oben (z0..z1 [m], Breite b0..b1 [m] linear),
// Schwerpunkt zs [m von oben] und I [m⁴] aus der Geometrie (damit ∫τ b dz = V genau); null ohne Geometrie
// (Querschnittswerte, Profil)
// umriss: äußere Form, wenn sie nicht aus den Lagen folgt (Rohr, Vollkreis) oder die Lagen nur angenähert sind (Ausrundungen),
// hohlraum: innerer Rand des Rohres, sonst leer
type TQsGeometrie = { lagen: { z0: number, z1: number, b0: number, b1: number }[], zs: number, I: number, umriss?: { z: number, b: number }[], hohlraum: { z: number, b: number }[] }
function qs_geometrie(qname: string): TQsGeometrie | null {
    const q = querschnittset.find((qs) => qs.name === qname)
    if (!q || q.className !== 'QuerschnittRechteck') return null
    let lagen: TQsGeometrie['lagen']
    let umriss: TQsGeometrie['umriss']
    let hohlraum: TQsGeometrie['hohlraum'] = []
    if (q.definedQuerschnitt === 1 && q.height > 0 && q.width > 0) {
        lagen = [{ z0: 0, z1: q.height / 100, b0: q.width / 100, b1: q.width / 100 }]
    } else if (q.definedQuerschnitt === 4 && q.flanschbreite > 0 && q.flanschhoehe > 0 && q.steghoehe > 0) {
        const hf = q.flanschhoehe / 100
        lagen = [{ z0: 0, z1: hf, b0: q.flanschbreite / 100, b1: q.flanschbreite / 100 },
        { z0: hf, z1: hf + q.steghoehe / 100, b0: q.stegbreite_oben / 100, b1: q.stegbreite_unten / 100 }]
    } else if (q.definedQuerschnitt === 5) {
        lagen = []
        for (let i = 1; i < q.polygon.length; i++) {
            const oben = q.polygon[i - 1], unten = q.polygon[i]
            if (unten.z > oben.z) lagen.push({ z0: oben.z / 100, z1: unten.z / 100, b0: oben.b / 100, b1: unten.b / 100 })
        }
        if (lagen.length === 0) return null
    } else if (ist_querschnittsform(q.definedQuerschnitt)) {
        const form = form_aus_querschnitt(q)
        if (!form_ok(form)) return null
        const zeilen = form_zeilen(form)
        lagen = []
        for (let i = 1; i < zeilen.material.length; i++) {
            const oben = zeilen.material[i - 1], unten = zeilen.material[i]
            if (unten.z > oben.z) lagen.push({ z0: oben.z / 100, z1: unten.z / 100, b0: oben.b / 100, b1: unten.b / 100 })
        }
        hohlraum = zeilen.hohlraum.map((zeile) => ({ z: zeile.z / 100, b: zeile.b / 100 }))
        if (form.art !== QS_I || form.r > 0) umriss = zeilen.umriss.map((zeile) => ({ z: zeile.z / 100, b: zeile.b / 100 }))
    } else return null
    // Schwerpunkt und I je Lage (Trapez) numerisch, 200 Streifen je Lage
    let A = 0, Sz = 0, Jz = 0
    for (const l of lagen) {
        const n = 200, dz = (l.z1 - l.z0) / n
        for (let k = 0; k < n; k++) {
            const z = l.z0 + (k + 0.5) * dz, b = l.b0 + (l.b1 - l.b0) * (k + 0.5) / n
            A += b * dz; Sz += b * z * dz; Jz += b * (z * z + dz * dz / 12) * dz
        }
    }
    const zs = Sz / A
    return { lagen, zs, I: Jz - A * zs * zs, umriss, hohlraum }
}

// τ(z) [N/mm²] = −V S(z) / (I b(z)) mit S(z) = ∫ oben bis z von b (t − zs) dt (V in kN); z [m von oben], zbar [cm];
// 60 Teile je Lage (bei vielen Lagen weniger), Lagengrenzen doppelt (Sprung der Breite)
function schub_timoshenko(g: TQsGeometrie, V: number): { z: number, zbar: number, tau: number }[] {
    const erg: { z: number, zbar: number, tau: number }[] = []
    let S = 0
    for (const l of g.lagen) {
        const n = Math.max(4, Math.min(60, Math.round(300 / g.lagen.length))), dz = (l.z1 - l.z0) / n
        const b_bei = (z: number) => l.b0 + (l.b1 - l.b0) * (z - l.z0) / (l.z1 - l.z0)
        const punkt = (z: number) => { const b = b_bei(z); erg.push({ z, zbar: z * 100, tau: b > 0 ? -V * S / (g.I * b) / 1000 : 0 }) }
        punkt(l.z0)
        for (let k = 0; k < n; k++) {
            const za = l.z0 + k * dz, zm = za + dz / 2
            S += b_bei(zm) * (zm - g.zs) * dz                  // Mittelpunktregel (b linear: genau bis auf dz²)
            punkt(za + dz)
        }
    }
    return erg
}

// Spannungen in der Grafik ohne Einheit, die steht einmal unten links (spannung_einheit_zeichnen)
function spannung_text(s: number): string {
    return myFormat(s, 1, 2)
}

function spannung_einheit_zeichnen(two: Two, hoehe: number) {
    const txt = two.makeText(msg('Spannungen in N/mm²'), 60, hoehe - 45, { ...style_txt_werte, size: 14, weight: 'bold', fill: '#000000' })
    txt.alignment = 'left'
    txt.baseline = 'middle'
}

function draw_spannungslinien(two: Two) {
    const { lf_index, nLoop, th2 } = sg_auswahl()
    if (nLoop > 1) {
        draw_spannungen_huelle(two, draw_huelle >= 0 ? (huelle_lfs_gew ?? []) : Array.from({ length: nLoop }, (_, k) => lf_index + k), th2)
        return
    }
    const bau_k = nLoop === 1 ? bau_ikomb() : -1
    const bau_a = nLoop === 1 ? bau_ausgang() : -1
    const im_loop = (ielem: number, loop: number) => nLoop === 1 ? bau_aktiv(ielem, bau_k)
        : bau_aktiv(ielem, bau_zustand_komb[lf_index + loop] ? lf_index + loop : -1) && in_huelle(lf_index + loop)

    const daten: { ielem: number, d: { x: number[], so: number[], su: number[] } }[] = []
    let smax = 0.0
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!stab[ielem].isActive) continue
        for (let loop = 0; loop < nLoop; loop++) {
            if (!im_loop(ielem, loop)) continue
            const d = spannungs_zeilen(ielem, lf_index + loop, bau_a, th2)
            if (!d) continue
            daten.push({ ielem, d })
            for (let i = 0; i < d.x.length; i++) smax = Math.max(smax, Math.abs(d.so[i]), Math.abs(d.su[i]))
        }
    }
    spannung_sf = 0.0
    if (!(smax > 0.0)) return
    const sf = 0.05 * slmax / smax * scaleFactor_panel
    spannung_sf = sf

    let zug = { wert: 0.0, x: 0.0, z: 0.0 }, druck = { wert: 0.0, x: 0.0, z: 0.0 }
    const lw = 2 / devicePixelRatio
    for (const { ielem, d } of daten) {
        const si = element[ielem].sinus, co = element[ielem].cosinus
        const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
        // Punkt im Abstand a (Weltkoordinaten) senkrecht zur Stabachse an der Stelle x, a > 0 auf der Unterseite
        const punkt = (x: number, a: number): [number, number] => [tr.xPix(xs1 + co * x - si * a), tr.zPix(zs1 + si * x + co * a)]
        for (const [werte_s, seite] of [[d.so, -1], [d.su, 1]] as [number[], number][]) {
            for (let i = 1; i < d.x.length; i++) {
                const xL = d.x[i - 1], xR = d.x[i], sL = werte_s[i - 1], sR = werte_s[i]
                const teile: [number, number, number, number][] = []      // xa, sa, xb, sb
                if (sL * sR < 0.0) {
                    const x0 = xL + (xR - xL) * sL / (sL - sR)
                    teile.push([xL, sL, x0, 0.0], [x0, 0.0, xR, sR])
                } else teile.push([xL, sL, xR, sR])
                for (const [xa, sa, xb, sb] of teile) {
                    const [ax, az] = punkt(xa, seite * Math.abs(sa) * sf), [bx, bz] = punkt(xb, seite * Math.abs(sb) * sf)
                    const line = two.makeLine(ax, az, bx, bz)
                    line.stroke = (sa + sb) >= 0.0 ? FARBE_ZUG : FARBE_DRUCK
                    line.linewidth = lw
                }
            }
            // Enden des Eingabestabs mit der Stabachse verbinden (nicht an den Teilungspunkten geteilter Stäbe)
            const gr = el_gruppe(ielem)
            const enden: number[] = []
            if (ielem === 0 || el_gruppe(ielem - 1) !== gr) enden.push(0)
            if (ielem === nelem - 1 || el_gruppe(ielem + 1) !== gr) enden.push(d.x.length - 1)
            for (const i of enden) {
                const [ax, az] = punkt(d.x[i], 0.0), [bx, bz] = punkt(d.x[i], seite * Math.abs(werte_s[i]) * sf)
                const line = two.makeLine(ax, az, bx, bz)
                line.stroke = werte_s[i] >= 0.0 ? FARBE_ZUG : FARBE_DRUCK
                line.linewidth = 1 / devicePixelRatio
            }
            for (let i = 0; i < d.x.length; i++) {
                const s = werte_s[i]
                if (s > zug.wert) { const [px, pz] = punkt(d.x[i], seite * Math.abs(s) * sf); zug = { wert: s, x: px, z: pz } }
                if (s < druck.wert) { const [px, pz] = punkt(d.x[i], seite * Math.abs(s) * sf); druck = { wert: s, x: px, z: pz } }
            }
        }
    }
    // größte Zug- und Druckspannung beschriften
    for (const g of [zug, druck]) {
        if (g.wert === 0.0) continue
        const kreis = two.makeCircle(g.x, g.z, 3 / devicePixelRatio, 10)
        kreis.fill = g.wert > 0.0 ? FARBE_ZUG : FARBE_DRUCK
        kreis.stroke = 'none'
        const txt = two.makeText((g.wert > 0.0 ? 'max σ = ' : 'min σ = ') + spannung_text(g.wert), g.x + 6, g.z, style_txt_werte)
        txt.fill = g.wert > 0.0 ? FARBE_ZUG : FARBE_DRUCK
        txt.alignment = 'left'
        txt.baseline = 'middle'
    }
}

//--------------------------------------------------------------------------------------------------------
// Spannglieder: σ_p entlang der Stäbe als Fläche auf der Unterseite (Zug positiv), je Spannglied eine Farbe, dazu die
// eingeprägte Vorspannung σ_p0 mit Übertragungslänge gestrichelt; der Abstand der Linien ist Δσ_p aus dem Verbund
// (mit Zeitschritten einschließlich der Verluste aus Kriechen, Schwinden und Relaxation).
// Nur für einen Lastfall bzw. eine Kombination (nicht für die Umhüllende). Werte mit der Maus.
// Bauzustände: mit „Zuwachs der Bauphase“ nur die Änderung in dieser Phase.
//--------------------------------------------------------------------------------------------------------
const FARBEN_SPANN = ['#7b1fa2', '#00897b', '#e65100', '#5d4037', '#1565c0']

function draw_spannglieder(two: Two) {
    const { lf_index, nLoop, th2 } = sg_auswahl()
    if (nLoop > 1) return
    const bau_k = bau_ikomb(), bau_a = bau_ausgang()
    let tabellen: ReturnType<typeof spann_tabellen>
    if (bau_a >= 0) tabellen = spann_tabellen_zuwachs(lf_index, bau_a, show_gleichgewichtSG, th2, 11)
    else tabellen = spann_tabellen(lf_index, show_gleichgewichtSG, th2, 11, false)
    let sigma_name = 'σp', P_name = 'P'
    if (bau_a >= 0) { sigma_name = 'Δσp'; P_name = 'ΔP' }
    let smax = 0.0
    for (const t of tabellen) for (const z of t.zeilen) smax = Math.max(smax, Math.abs(z.sp), Math.abs(z.s0))
    if (!(smax > 0.0)) return
    const sf = 0.08 * slmax / smax * scaleFactor_panel
    const lw = 2 / devicePixelRatio
    tabellen.forEach((t, it) => {
        // Farbe nach der Stelle in der Liste der Spannglieder, damit ein Spannglied in jedem Lastfall gleich aussieht
        let ifarbe = spannglieder.findIndex((g) => g.name === t.name)
        if (ifarbe < 0) ifarbe = it
        const farbe = FARBEN_SPANN[ifarbe % FARBEN_SPANN.length]
        let gr = { wert: -Infinity, x: 0.0, z: 0.0, tx: 0.0, tz: 0.0, P: 0.0 }
        const elemente = [...new Set(t.zeilen.map((z) => z.ielem))]
        for (const ielem of elemente) {
            if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k)) continue
            const zl = t.zeilen.filter((z) => z.ielem === ielem).sort((a, b) => a.x - b.x)
            if (zl.length < 2) continue
            const si = element[ielem].sinus, co = element[ielem].cosinus
            const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
            // Punkt im Abstand a (Weltkoordinaten) senkrecht zur Stabachse an der Stelle x, a > 0 auf der Unterseite
            const punkt = (x: number, a: number): [number, number] => [tr.xPix(xs1 + co * x - si * a), tr.zPix(zs1 + si * x + co * a)]
            const ecken: any[] = zl.map((z) => new Two.Anchor(...punkt(z.x, 0.0)))
            for (let i = zl.length - 1; i >= 0; i--) ecken.push(new Two.Anchor(...punkt(zl[i].x, zl[i].sp * sf)))
            const flaeche = two.makePath(ecken)
            flaeche.fill = farbe
            flaeche.opacity = 0.25
            flaeche.noStroke()
            const linie = two.makePath(zl.map((z) => new Two.Anchor(...punkt(z.x, z.sp * sf))))
            linie.closed = false
            linie.noFill()
            linie.stroke = farbe
            linie.linewidth = lw
            const p0 = two.makePath(zl.map((z) => new Two.Anchor(...punkt(z.x, z.s0 * sf))))
            p0.closed = false
            p0.noFill()
            p0.stroke = farbe
            p0.linewidth = 1 / devicePixelRatio
            p0.dashes = [6 / devicePixelRatio, 4 / devicePixelRatio]
            for (const z of zl) {
                const [px, pz] = punkt(z.x, z.sp * sf)
                werte.push(new TWerte())
                werte[index_werte].x = px
                werte[index_werte].z = pz
                werte[index_werte].wert = t.name + ': ' + sigma_name + ' = ' + myFormat(z.sp, 1, 1) + ' N/mm², ' + P_name + ' = ' + myFormat(z.P, 1, 1) + ' kN'
                index_werte++
                // Zuwachs: auch ein Verlust kann die größte Änderung sein
                const groesser = bau_a >= 0 ? gr.wert === -Infinity || Math.abs(z.sp) > Math.abs(gr.wert) : z.sp > gr.wert
                if (groesser) {
                    const [tx, tz] = punkt(z.x, Math.max(z.sp, z.s0) * sf)   // Text unter beiden Linien
                    gr = { wert: z.sp, x: px, z: pz, tx, tz, P: z.P }
                }
            }
        }
        if (gr.wert === -Infinity) return
        const kreis = two.makeCircle(gr.x, gr.z, 3 / devicePixelRatio, 10)
        kreis.fill = farbe
        kreis.stroke = 'none'
        const txt = two.makeText(t.name + ': max ' + sigma_name + ' = ' + myFormat(gr.wert, 1, 1) + ' N/mm² (' + P_name + ' = ' + myFormat(gr.P, 1, 1) + ' kN)',
            gr.tx + 6, gr.tz + 6, style_txt_werte)
        txt.fill = farbe
        txt.alignment = 'left'
        txt.baseline = 'top'
    })
}

//--------------------------------------------------------------------------------------------------------
// „Umriss anzeigen“ ohne Verformungen: Spannglieder maßstäblich in der Querschnittshöhe, z̄(s) ab Ober- bzw.
// Unterkante des Querschnitts an der Stelle (qs_oben_unten, mit Voute), wie im Tab System mit „Querschnittshöhe“
//--------------------------------------------------------------------------------------------------------
function draw_spannglieder_umriss(two: Two) {
    const bau_k = bau_ikomb()
    spannglieder.forEach((g) => {
        if (spannglied_pruefen(g) !== '') return
        const k = spannglied_kurve(g.punkte)
        const pa = g.punkte[0].s, pe = g.punkte[g.punkte.length - 1].s
        let mitte: [number, number] | null = null, mitte_d = Infinity, ex = 1, ez = 0
        for (let ielem = 0; ielem < nelem; ielem++) {
            if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k)) continue
            if (!(element[ielem].h > 0)) continue
            const lage = spannglied_im_stab(g, stab[ielem].x1, stab[ielem].z1, stab[ielem].x2, stab[ielem].z2, stab[ielem].aL, stab[ielem].aR)
            if (!lage || lage.richtung !== 1) continue
            const x0 = Math.max(0, pa - lage.s0), x1 = Math.min(lage.L_el, pe - lage.s0)
            if (!(x1 > x0)) continue
            const si = stab[ielem].sinus, co = stab[ielem].cosinus
            const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
            const n = 12, pts: any[] = []
            for (let i = 0; i <= n; i++) {
                const x = x0 + (x1 - x0) * i / n, s = lage.s0 + x
                const [ho, hu] = qs_oben_unten(ielem, x)
                const z = kurve_wert(k, s) / 100
                const a = g.bezug === 'u' ? hu - z : z - ho          // Abstand von der Systemlinie, unten positiv
                const p: [number, number] = [tr.xPix(xs1 + co * x - si * a), tr.zPix(zs1 + si * x + co * a)]
                pts.push(new Two.Anchor(...p))
                const d = Math.abs(s - (pa + 0.25 * (pe - pa)))     // Name im ersten Viertel, nicht über einer Stütze
                if (d < mitte_d) { mitte_d = d; mitte = p; ex = co; ez = si }
            }
            const linie = two.makePath(pts)
            linie.closed = false
            linie.noFill()
            linie.stroke = '#8e44ad'
            linie.linewidth = 2 / devicePixelRatio
        }
        if (!mitte) return
        const [mx, mz] = mitte as [number, number]
        const ot = 12 / devicePixelRatio
        const txt = two.makeText(g.name, mx - ez * ot, mz + ex * ot, style_txt)
        txt.fill = '#8e44ad'
        txt.alignment = 'center'
        txt.baseline = 'middle'
        txt.rotation = Math.atan2(ez, ex)
    })
}

//--------------------------------------------------------------------------------------------------------
function draw_spannungen_huelle(two: Two, lfs: number[], th2: boolean) {
    //----------------------------------------------------------------------------------------------------
    // Umhüllende der Spannungen: je Faser die größte Zugspannung (blau) und die größte Druckspannung (rot) über
    // die Kombinationen, als Betrag wie die Spannungslinien (Oberseite über, Unterseite unter dem Stab)
    const huellen: THuelleEl[] = []
    let smax = 0.0
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!stab[ielem].isActive) continue
        const h = huelle_element(ielem, lfs, show_gleichgewichtSG, th2)
        if (!h || !Number.isFinite(h.max[3][0])) continue
        huellen.push(h)
        for (const c of [3, 4]) for (let i = 0; i < h.xs.length; i++) smax = Math.max(smax, Math.abs(h.max[c][i]), Math.abs(h.min[c][i]))
    }
    spannung_sf = 0.0
    if (!(smax > 0.0)) return
    const sf = 0.05 * slmax / smax * scaleFactor_panel
    spannung_sf = sf

    let zug = { wert: 0.0, x: 0.0, z: 0.0, lf: -1 }, druck = { wert: 0.0, x: 0.0, z: 0.0, lf: -1 }
    const lw = 2 / devicePixelRatio
    for (const h of huellen) {
        const ielem = h.ielem
        const si = element[ielem].sinus, co = element[ielem].cosinus
        const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
        const punkt = (x: number, a: number): [number, number] => [tr.xPix(xs1 + co * x - si * a), tr.zPix(zs1 + si * x + co * a)]
        const gr = el_gruppe(ielem)
        const n = h.xs.length
        const enden: number[] = []
        if (ielem === 0 || el_gruppe(ielem - 1) !== gr) enden.push(0)
        if (ielem === nelem - 1 || el_gruppe(ielem + 1) !== gr) enden.push(n - 1)
        for (const [c, seite, faser] of [[3, -1, 'σo'], [4, 1, 'σu']] as [number, number, string][]) {
            // Zug: max σ ≥ 0, Druck: min σ ≤ 0; Abschnitte ohne Zug bzw. Druck werden nicht gezeichnet
            for (const [roh, ls, farbe, vor] of [[h.max[c], h.imax[c], FARBE_ZUG, 'max'], [h.min[c], h.imin[c], FARBE_DRUCK, 'min']] as [number[], number[], string, string][]) {
                const zug_seite = vor === 'max'
                const clip = (v: number) => zug_seite ? Math.max(v, 0.0) : Math.min(v, 0.0)
                const ws = roh.map(clip)
                // Linie in Abschnitte mit Zug bzw. Druck zerlegen, Nulldurchgänge einfügen
                let pts: [number, number][] = []
                const linie = () => {
                    if (pts.length > 1) {
                        const l = two.makePath(pts.map(([x, z]) => new Two.Anchor(x, z)))
                        l.closed = false; l.noFill(); l.stroke = farbe; l.linewidth = lw
                    }
                    pts = []
                }
                for (let i = 0; i < n; i++) {
                    if (i > 0 && (roh[i - 1] > 0.0) !== (roh[i] > 0.0) && roh[i - 1] !== roh[i] && h.xs[i] > h.xs[i - 1]) {
                        const x0 = h.xs[i - 1] + (h.xs[i] - h.xs[i - 1]) * roh[i - 1] / (roh[i - 1] - roh[i])
                        pts.push(punkt(x0, 0.0))
                        if (ws[i] === 0.0) linie()
                        else { linie(); pts.push(punkt(x0, 0.0)) }
                    }
                    const p = punkt(h.xs[i], seite * Math.abs(ws[i]) * sf)
                    if (ws[i] === 0.0) { if (pts.length > 0) { pts.push(p); linie() } continue }
                    pts.push(p)
                    werte.push(new TWerte())
                    werte[index_werte].x = p[0]
                    werte[index_werte].z = p[1]
                    werte[index_werte].wert = vor + ' ' + faser + ' = ' + spannung_text(ws[i]) + ' (' + huelle_kurz(ls[i]) + ')'
                    index_werte++
                    if (ws[i] > zug.wert) zug = { wert: ws[i], x: p[0], z: p[1], lf: ls[i] }
                    if (ws[i] < druck.wert) druck = { wert: ws[i], x: p[0], z: p[1], lf: ls[i] }
                }
                linie()
                for (const i of enden) {
                    if (ws[i] === 0.0) continue
                    const [ax, az] = punkt(h.xs[i], 0.0), [bx, bz] = punkt(h.xs[i], seite * Math.abs(ws[i]) * sf)
                    const l = two.makeLine(ax, az, bx, bz)
                    l.stroke = farbe
                    l.linewidth = 1 / devicePixelRatio
                }
            }
        }
    }
    for (const g of [zug, druck]) {
        if (g.wert === 0.0) continue
        const kreis = two.makeCircle(g.x, g.z, 3 / devicePixelRatio, 10)
        kreis.fill = g.wert > 0.0 ? FARBE_ZUG : FARBE_DRUCK
        kreis.stroke = 'none'
        const txt = two.makeText((g.wert > 0.0 ? 'max σ = ' : 'min σ = ') + spannung_text(g.wert) + ' (' + huelle_kurz(g.lf) + ')', g.x + 6, g.z, style_txt_werte)
        txt.fill = g.wert > 0.0 ? FARBE_ZUG : FARBE_DRUCK
        txt.alignment = 'left'
        txt.baseline = 'middle'
    }
}

// Beschriftung einer Stahlspannung im Spannungsschnitt: x = Textanfang (nach_rechts) bzw. Textende, z = Textmitte [Pixel]
type TSchild = { x: number, z: number, breite: number, nach_rechts: boolean, inhalt: string, farbe: string }
const SCHILD_HOEHE = 13                                     // Zeilenabstand bei Schriftgröße 11

// Beschriftungen, die sich überdecken, in der Höhe auseinanderrücken, jede um die Hälfte; die Reihenfolge bleibt
function schilder_verteilen(schilder: TSchild[]) {
    const sortiert = [...schilder].sort((a, b) => a.z - b.z)
    for (let runde = 0; runde < 50; runde++) {
        let verschoben = false
        for (let i = 0; i < sortiert.length; i++) {
            for (let j = i + 1; j < sortiert.length; j++) {
                const a = sortiert[i], b = sortiert[j]
                const a_links = a.nach_rechts ? a.x : a.x - a.breite
                const b_links = b.nach_rechts ? b.x : b.x - b.breite
                if (a_links >= b_links + b.breite || b_links >= a_links + a.breite) continue
                const fehlt = SCHILD_HOEHE - (b.z - a.z)
                if (fehlt <= 0.01) continue
                a.z -= fehlt / 2
                b.z += fehlt / 2
                verschoben = true
            }
        }
        if (!verschoben) break
    }
}

// Spannungsverteilung über die Querschnittshöhe an der Stelle des Cursors (Pixel x0, z0)
function draw_spannungsschnitt(x0: number, z0: number) {
    if (cursorSchnitt) { two.remove(cursorSchnitt); cursorSchnitt = null }
    const { lf_index, nLoop, th2 } = sg_auswahl()
    if (nLoop !== 1) { two.update(); return }
    const bau_k = bau_ikomb(), bau_a = bau_ausgang()

    // nächster Stab (elastischer Teil) im Fangbereich
    let best = -1, best_t = 0.0, best_d2 = Math.max(get_fangweite_cursor_org(), view_diagonale / 40) ** 2
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k) || !hat_spannungen(ielem)) continue
        const si = element[ielem].sinus, co = element[ielem].cosinus
        const ax = tr.xPix(stab[ielem].x1 + co * stab[ielem].aL), az = tr.zPix(stab[ielem].z1 + si * stab[ielem].aL)
        const bx = tr.xPix(stab[ielem].x2 - co * stab[ielem].aR), bz = tr.zPix(stab[ielem].z2 - si * stab[ielem].aR)
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((x0 - ax) * dx + (z0 - az) * dz) / l2)) : 0
        const ex = ax + t * dx - x0, ez = az + t * dz - z0
        if (ex * ex + ez * ez < best_d2) { best_d2 = ex * ex + ez * ez; best = ielem; best_t = t }
    }
    if (best < 0) { two.update(); return }
    const d = spannungs_zeilen(best, lf_index, bau_a, th2)
    if (!d) { two.update(); return }

    // Stelle x im elastischen Teil, Spannungen linear zwischen den Stützstellen
    const x = best_t * (d.x[d.x.length - 1] - d.x[0]) + d.x[0]
    let i = 1
    while (i < d.x.length - 1 && d.x[i] < x) i++
    const t = d.x[i] > d.x[i - 1] ? (x - d.x[i - 1]) / (d.x[i] - d.x[i - 1]) : 0.0
    let so = d.so[i - 1] + t * (d.so[i] - d.so[i - 1]), su = d.su[i - 1] + t * (d.su[i] - d.su[i - 1])
    // Schichtenstab: Querschnitt, Bezugsachse und Spannungen der Bewehrungslagen an der Stelle (N, M interpoliert)
    const schicht = element[best] as any
    let ao: number, au: number
    let stahl: { z: number, s: number, As: number, fliesst?: boolean, riss?: boolean, w?: number, spann?: string }[] = []
    let umriss: { z: number, b: number }[] = []
    let hohlraum: { z: number, b: number }[] = []           // Rohr: innerer Rand
    let schichtgrenzen = true                               // Rohr und Vollkreis: keine waagerechten Linien im Umriss
    let verlauf: { z: number, s: number }[] = []
    let zustand: TSchichtSpannungen['zustand'] = undefined
    let dehnungen: TSchichtSpannungen['dehnungen'] = undefined
    let schub: { z: number, zbar: number, tau: number }[] = []
    let schub_hinweis = ''
    let neigung = 0.0                                       // Voute: steilster Rand gegen die Stabachse [°]
    if (typeof schicht.spannungen_bei === 'function') {
        const zl = bau_sg_zeilen(best, lf_index, bau_a, show_gleichgewichtSG, th2)
        const N = zl[i - 1].N + t * (zl[i].N - zl[i - 1].N), M = zl[i - 1].M + t * (zl[i].M - zl[i - 1].M)
        const sp = schicht_spannungen(best, x, lf_index, bau_a)
        ao = sp.zo; au = sp.zu; so = sp.so; su = sp.su; stahl = sp.stahl; umriss = sp.zeilen
        verlauf = sp.verlauf; zustand = sp.zustand; dehnungen = sp.dehnungen
        const l_stab = element[best].sl
        const [oben_a, unten_a] = schicht.oben_unten_bei(0.0)
        const [oben_e, unten_e] = schicht.oben_unten_bei(l_stab)
        neigung = Math.max(rand_neigung(oben_a, oben_e, l_stab), rand_neigung(unten_a, unten_e, l_stab))
        // Schubspannung τ(z) aus dem Gleichgewicht (τ b = −dF/dx, wie bei den Hauptspannungen): V und dN/dx aus der
        // Zustandslinie; 60 Höhen, an jeder Bewehrungslage knapp darüber und darunter (Sprung der Kraft F)
        if (show_schub && typeof schicht.hauptspannungen_bei === 'function' && au > ao) {
            const dxz = zl[i].x - zl[i - 1].x
            const V = zl[i - 1].V + t * (zl[i].V - zl[i - 1].V)
            const dN = dxz > 0 ? (zl[i].N - zl[i - 1].N) / dxz : 0.0
            const eps = 1e-4 * (au - ao)
            const zs = Array.from({ length: 61 }, (_, k) => ao + k / 60 * (au - ao))
            for (const l of stahl) if (l.z > ao + eps && l.z < au - eps) zs.push(l.z - eps, l.z + eps)
            zs.sort((a, b) => a - b)
            if (bau_a >= 0) schub = schicht_hauptspannungen(best, x, zs, lf_index, bau_a)
            else schub = schicht.hauptspannungen_bei(x, N, M, dN, V, zs, lf_index)
        }
    } else {
        const qs = spannung_qs(best, x)
        if (!qs) { two.update(); return }
        ao = -qs.zo; au = qs.zu
        // Timoshenko-Stab: Umriss und τ(z) = −V S(z)/(I b(z)) aus der Geometrie (alle Arten mit Maßen), sonst Hinweis
        const geo = qs_geometrie(stab[best].qname)
        const voute = stab[best].voute
        if (voute) {                                         // Querschnitt an der Stelle x, für τ gilt −V S/(I b) dort nicht
            const form = voute_form(voute, x / element[best].sl)
            neigung = rand_neigung(voute.a.h / 2.0, voute.e.h / 2.0, element[best].sl)
            if (form.art === QS_RECHTECK) {
                umriss.push({ z: ao, b: form.b }, { z: au, b: form.b })
            } else {
                const zeilen = form_zeilen(form)
                umriss = zeilen.umriss.map((zeile) => ({ z: ao + zeile.z, b: zeile.b }))
                hohlraum = zeilen.hohlraum.map((zeile) => ({ z: ao + zeile.z, b: zeile.b }))
                schichtgrenzen = false
            }
            if (show_schub) schub_hinweis = msg('τ-Verlauf nicht bei veränderlichem Querschnitt')
        } else if (geo) {
            const top = ao                                       // Oberkante in a-Koordinaten (Achse aus dem Element)
            if (geo.umriss) {
                umriss = geo.umriss.map((zeile) => ({ z: top + zeile.z, b: zeile.b }))
                hohlraum = geo.hohlraum.map((zeile) => ({ z: top + zeile.z, b: zeile.b }))
                schichtgrenzen = false
            } else {
                for (const l of geo.lagen) umriss.push({ z: top + l.z0, b: l.b0 }, { z: top + l.z1, b: l.b1 })
            }
            if (show_schub) {
                const zl = bau_sg_zeilen(best, lf_index, bau_a, show_gleichgewichtSG, th2)
                if (zl.length > 1) {
                    const V = zl[i - 1].V + t * (zl[i].V - zl[i - 1].V)
                    schub = schub_timoshenko(geo, V).map((p) => ({ ...p, z: top + p.z }))
                }
            }
        } else if (show_schub) schub_hinweis = msg('τ-Verlauf nicht bei Querschnittswerten und Profilen')
    }

    const mit_sigma = show_spannungen && spannung_sf > 0.0
    if (!mit_sigma && !show_schub) { two.update(); return }
    const group = new Two.Group()
    const dpr = devicePixelRatio
    // Verteilung über die Höhe an der Stelle im Stab, im selben Maßstab wie die Spannungslinien: Querschnittshöhe
    // senkrecht zur Stabachse (wahre Höhe, mindestens 40 Pixel), Spannungen parallel zur Achse, Zug in Richtung der
    // Stabachse, Druck entgegen
    const si = element[best].sinus, co = element[best].cosinus
    const xs = stab[best].x1 + co * (stab[best].aL + x), zs = stab[best].z1 + si * (stab[best].aL + x)
    const h_pix = tr.Pix0(au - ao)
    const hf = h_pix > 0.0 && h_pix < 40 / dpr ? 40 / dpr / h_pix : 1.0
    const sf = mit_sigma ? spannung_sf : 0.0                // ohne σ: alle σ-Punkte auf der Schnittlinie
    // Pixelpunkt im Abstand a [m] von der Achse (a > 0 Unterseite) und s [N/mm²] in Achsrichtung
    const P = (a: number, sg: number): [number, number] => [tr.xPix(xs - si * a * hf + co * sg * sf), tr.zPix(zs + co * a * hf + si * sg * sf)]
    // Schichtenstab: Querschnittsumriss in die Zeichenebene geklappt (Breite in Stabrichtung, wahre Form im Maßstab
    // der Höhe), mit den Schichtgrenzen, hinter dem Spannungsbild
    if (umriss.length > 1) {
        const Q = (a: number, d: number): [number, number] => [tr.xPix(xs - si * a * hf + co * d * hf), tr.zPix(zs + co * a * hf + si * d * hf)]
        const randpunkte = (zeilen: { z: number, b: number }[]) => [...zeilen.map((r) => Q(r.z, r.b / 2)), ...[...zeilen].reverse().map((r) => Q(r.z, -r.b / 2))]
        const rand = randpunkte(umriss)
        const qs_pfad = new Two.Path(rand.map(([a, b]) => new Two.Anchor(a, b)), true)
        qs_pfad.fill = 'rgba(160,160,160,0.25)'; qs_pfad.stroke = '#808080'; qs_pfad.linewidth = 1 / dpr
        group.add(qs_pfad)
        if (hohlraum.length > 1) {
            // Rohr: Fläche nur zwischen den Rändern. Außen herum, dann innen rückwärts, so bleibt der Hohlraum frei
            const innen = randpunkte(hohlraum)
            const ring = [...rand, rand[0], innen[0], ...[...innen].reverse()]
            const ring_pfad = new Two.Path(ring.map(([a, b]) => new Two.Anchor(a, b)), true)
            ring_pfad.fill = 'rgba(160,160,160,0.25)'; ring_pfad.noStroke()
            group.add(ring_pfad)
            const innen_pfad = new Two.Path(innen.map(([a, b]) => new Two.Anchor(a, b)), true)
            innen_pfad.noFill(); innen_pfad.stroke = '#808080'; innen_pfad.linewidth = 1 / dpr
            group.add(innen_pfad)
            qs_pfad.noFill()
        }
        for (let k = 1; schichtgrenzen && k + 1 < umriss.length; k++) {
            const [x1, z1] = Q(umriss[k].z, -umriss[k].b / 2), [x2, z2] = Q(umriss[k].z, umriss[k].b / 2)
            const l = new Two.Line(x1, z1, x2, z2)
            l.stroke = '#b0b0b0'; l.linewidth = 0.75 / dpr
            group.add(l)
        }
    }
    const flaeche = (pts: [number, number][], zug: boolean) => {
        const pfad = new Two.Path(pts.map(([a, b]) => new Two.Anchor(a, b)), true)
        pfad.fill = zug ? 'rgba(0,80,220,0.30)' : 'rgba(220,0,0,0.30)'
        pfad.stroke = zug ? FARBE_ZUG : FARBE_DRUCK
        pfad.linewidth = 1.5 / dpr
        group.add(pfad)
    }
    if (!mit_sigma) {
        // nur τ: keine σ-Flächen
    } else if (verlauf.length > 1) {
        // nichtlinear (Zustand II): Verlauf über die Höhe, je Vorzeichenbereich eine Fläche
        const pkt: { z: number, s: number }[] = []
        for (const p of verlauf) {
            const v = pkt[pkt.length - 1]
            if (v && v.s * p.s < 0) pkt.push({ z: v.z + (p.z - v.z) * v.s / (v.s - p.s), s: 0 })
            pkt.push(p)
        }
        let teil: { z: number, s: number }[] = []
        let vz = 0
        const schliessen = () => {
            if (teil.length > 1 && vz !== 0) flaeche([P(teil[0].z, 0), ...teil.map((p) => P(p.z, p.s)), P(teil[teil.length - 1].z, 0)], vz > 0)
        }
        for (const p of pkt) {
            const v = Math.sign(p.s)
            if (v !== 0 && vz !== 0 && v !== vz) { const l = teil[teil.length - 1]; schliessen(); teil = [l]; vz = 0 }
            if (v !== 0) vz = v
            teil.push(p)
        }
        schliessen()
    } else if (so * su < 0.0) {
        const an = ao + (au - ao) * so / (so - su)          // Nulllinie
        flaeche([P(ao, 0), P(ao, so), P(an, 0)], so > 0.0)
        flaeche([P(an, 0), P(au, su), P(au, 0)], su > 0.0)
    } else {
        flaeche([P(ao, 0), P(ao, so), P(au, su), P(au, 0)], (so + su) >= 0.0)
    }
    // Querschnitt (Schnittlinie) und Pfeile an Ober- und Unterseite
    const [qx1, qz1] = P(ao, 0), [qx2, qz2] = P(au, 0)
    const q = new Two.Line(qx1, qz1, qx2, qz2)
    q.stroke = '#000000'; q.linewidth = 2.5 / dpr
    group.add(q)
    const pfeil = (a: number, sg: number) => {
        const [x1, z1] = P(a, 0), [x2, z2] = P(a, sg)
        const l = Math.hypot(x2 - x1, z2 - z1)
        if (l < 2) return
        const ux = (x2 - x1) / l, uz = (z2 - z1) / l, sp = Math.min(10 / dpr, 0.6 * l), b = sp * 0.45
        const farbe = sg >= 0.0 ? FARBE_ZUG : FARBE_DRUCK
        const linie = new Two.Line(x1, z1, x2 - ux * sp * 0.8, z2 - uz * sp * 0.8)
        linie.stroke = farbe; linie.linewidth = 2 / dpr
        const kopf = new Two.Path([new Two.Anchor(x2, z2), new Two.Anchor(x2 - ux * sp - uz * b, z2 - uz * sp + ux * b),
        new Two.Anchor(x2 - ux * sp + uz * b, z2 - uz * sp - ux * b)], true)
        kopf.fill = farbe; kopf.stroke = farbe; kopf.linewidth = 1 / dpr
        group.add(linie, kopf)
    }
    pfeil(ao, so); pfeil(au, su)
    // Bewehrungslagen (Schichtenstab): Punkt auf dem Querschnitt, Pfeil mit σs im selben Maßstab, Bezugsachse
    if (stahl.length > 0 || typeof schicht.spannungen_bei === 'function') {
        const [ax1, az1] = P(0, 0)
        const achse = new Two.Circle(ax1, az1, 3 / dpr, 12)
        achse.fill = '#ffffff'; achse.stroke = '#000000'; achse.linewidth = 1.5 / dpr
        group.add(achse)
    }
    // Lagen mit gleicher Höhe (mehrere Sätze) zusammenfassen, Spannglieder einzeln
    const lagen: { z: number, s: number, As: number, riss?: boolean, w?: number, spann?: string }[] = []
    for (const l of stahl) {
        const g = lagen.find((m) => Math.abs(m.z - l.z) < 1e-6 && m.spann === l.spann)
        if (g) { g.As += l.As } else lagen.push({ ...l })
    }
    // Stahlspannungen sind oft ein Vielfaches der Betonspannungen: Pfeile höchstens 90 Pixel lang (Wert steht dabei)
    const s_max_pix = 90 / dpr
    const schilder: TSchild[] = []
    for (const l of lagen) {
        const lp = tr.Pix0(Math.abs(l.s) * sf)
        const s_bild = lp > s_max_pix ? l.s * s_max_pix / lp : l.s
        pfeil(l.z, s_bild)
        const [px, pz] = P(l.z, 0)
        const punkt = new Two.Circle(px, pz, 3.5 / dpr, 12)
        punkt.fill = '#000000'; punkt.stroke = 'none'
        group.add(punkt)
        const [tx, tz] = P(l.z, s_bild)
        // Zuggurt (Zustand II, Beton an der Lage gerissen): Spannung im Riss (Rissbreite steht nicht mehr dabei)
        if (!mit_sigma) continue
        let zeichen = 'σs = '
        if (l.spann) zeichen = 'σp = '
        else if (l.riss) zeichen = 'σsr = '
        const inhalt = zeichen + spannung_text(l.s)
        // Text auf der Seite der Pfeilspitze (Stab von rechts nach links: Zug zeigt nach links), beim stehenden Stab Zug rechts
        let nach_rechts = l.s >= 0.0
        if (Math.abs(co) > 0.1 && l.s !== 0.0) nach_rechts = l.s * co > 0.0
        const x_text = tx + (nach_rechts ? 6 : -6) / dpr
        schilder.push({ x: x_text, z: tz, breite: 6.2 * inhalt.length, nach_rechts, inhalt, farbe: l.s >= 0.0 ? FARBE_ZUG : FARBE_DRUCK })
    }
    // Beschriftungen auseinanderrücken: untereinander und von „σ oben“ und „σ unten“ (liegender Stab, mittig am Querschnitt) weg
    schilder_verteilen(schilder)
    let schild_versatz = 0.0                                    // größte Verschiebung zur Seite, für die Lage von τ
    if (Math.abs(si) < 0.5) {
        for (const [a, sg] of [[ao, so], [au, su]]) {
            const [bx, bz] = P(a, 0)
            const text_z = bz + Math.sign(a) * co * 12 / dpr
            const halbe_breite = 0.5 * 6.8 * ((a === ao ? msg('σ oben') : msg('σ unten')) + ' = ' + spannung_text(sg)).length
            for (const schild of schilder) {
                if (Math.abs(schild.z - text_z) >= SCHILD_HOEHE) continue
                const abstand = schild.nach_rechts ? schild.x - bx : bx - schild.x
                const fehlt = halbe_breite + 4 - abstand
                if (fehlt <= 0.0) continue
                schild.x += schild.nach_rechts ? fehlt : -fehlt
                schild_versatz = Math.max(schild_versatz, fehlt)
            }
        }
    }
    for (const schild of schilder) {
        const txt = new Two.Text(schild.inhalt, schild.x, schild.z, { ...style_txt_werte, size: 11, fill: schild.farbe })
        txt.alignment = schild.nach_rechts ? 'left' : 'right'
        txt.baseline = 'middle'
        group.add(txt)
    }
    // Schubspannung τ(z) neben dem σ-Bild (Schichtenstab): eigene Grundlinie in Stabrichtung hinter der Zugseite
    // (σ-Flächen, Stahlpfeile und deren Beschriftung), eigener Maßstab (größtes |τ| = 50 Pixel), grün
    if (schub.length > 1) {
        const ppm = tr.Pix0(1.0)                                    // Pixel je m
        let rechts = 0.0                                            // Ausdehnung der Zugseite in Pixeln
        for (const p of verlauf) if (p.s > 0) rechts = Math.max(rechts, tr.Pix0(p.s * sf))
        rechts = Math.max(rechts, tr.Pix0(Math.max(so, su, 0.0) * sf))
        for (const l of lagen) if (l.s > 0) {
            const lp = Math.min(tr.Pix0(l.s * sf), s_max_pix)
            const n_zeichen = 13
            rechts = Math.max(rechts, lp + 6 / dpr + schild_versatz + 6.2 * n_zeichen)     // Text in Größe 11 nicht skaliert
        }
        const d0 = mit_sigma ? rechts + 30 / dpr : 0.0              // Grundlinie von τ in Pixeln (ohne σ: Schnittlinie)
        const tau_max = Math.max(...schub.map((p) => Math.abs(p.tau)))
        if (tau_max > 0.0) {
            // Pixel je N/mm²; Vorzeichen so, dass das Bild vom σ-Bild weg zeigt (Seite des betragsgrößten Werts)
            const imax = schub.reduce((b, p, k) => Math.abs(p.tau) > Math.abs(schub[b].tau) ? k : b, 0)
            const tf = 50 / dpr / tau_max * Math.sign(schub[imax].tau)
            const PT = (a: number, d_pix: number): [number, number] => {
                const w = d_pix / ppm
                return [tr.xPix(xs - si * a * hf + co * w), tr.zPix(zs + co * a * hf + si * w)]
            }
            const FARBE_TAU = '#008040'
            const pts: [number, number][] = [PT(schub[0].z, d0), ...schub.map((p) => PT(p.z, d0 + p.tau * tf)), PT(schub[schub.length - 1].z, d0)]
            const pfad = new Two.Path(pts.map(([a, b]) => new Two.Anchor(a, b)), true)
            pfad.fill = 'rgba(0,128,64,0.25)'; pfad.stroke = FARBE_TAU; pfad.linewidth = 1.5 / dpr
            group.add(pfad)
            const [gx1, gz1] = PT(ao, d0), [gx2, gz2] = PT(au, d0)
            const g = new Two.Line(gx1, gz1, gx2, gz2)
            g.stroke = '#000000'; g.linewidth = 1.5 / dpr
            group.add(g)
            // größter Wert mit dem Höhenbereich z̄, in dem er (fast) erreicht wird (im Riss ist τ dort konstant),
            // als Text unter der Grundlinie
            let k1 = imax, k2 = imax
            while (k1 > 0 && Math.abs(schub[k1 - 1].tau) > 0.99 * tau_max) k1--
            while (k2 < schub.length - 1 && Math.abs(schub[k2 + 1].tau) > 0.99 * tau_max) k2++
            const pm = schub[imax]
            const [mx, mz] = PT(au, d0)
            const txt = new Two.Text('max |τ| = ' + myFormat(Math.abs(pm.tau), 1, Math.abs(pm.tau) < 1 ? 3 : 2) + (k2 > k1 ? ' (z̄ = ' + myFormat(schub[k1].zbar, 1, 1) + '…' + myFormat(schub[k2].zbar, 1, 1) + ' cm)' : ' (z̄ = ' + myFormat(pm.zbar, 1, 1) + ' cm)'),
                mx - si * 14 / dpr, mz + co * 14 / dpr, { ...style_txt_werte, size: 11, fill: FARBE_TAU })
            txt.alignment = 'left'
            txt.baseline = 'middle'
            group.add(txt)
            const [lx, lz] = PT(ao, d0)
            const kopf = new Two.Text('τ', lx, lz - 10 / dpr, { ...style_txt_werte, size: 12, fill: FARBE_TAU })
            kopf.baseline = 'bottom'
            group.add(kopf)
        }
    }

    // Werte an Ober- und Unterseite außerhalb des Querschnitts, darunter die Stelle
    const nx = -si, nz = co                     // Richtung zur Unterseite in Pixeln
    const text_bei = (a: number, abstand: number, inhalt: string, farbe: string, groesse: number, quer = 0) => {
        const [bx, bz] = P(a, 0)
        const r = Math.sign(a) || 1
        // quer: um eine Zeile versetzt (Bildschirm nach unten), wie die Schriftgröße nicht durch dpr geteilt
        const tx = bx + r * nx * abstand / dpr, tz = bz + r * nz * abstand / dpr + quer
        const txt = new Two.Text(inhalt, tx, tz, { ...style_txt_werte, size: groesse, fill: farbe })
        txt.alignment = Math.abs(nx) < 0.5 ? 'center' : ((r * nx > 0) ? 'left' : 'right')
        txt.baseline = 'middle'
        group.add(txt)
    }
    // zweite Zeile neben „σ oben“ und „σ unten“: beim liegenden Stab vom Querschnitt weg (auch bei Stäben von rechts nach links),
    // beim stehenden oben darüber und unten darunter
    const liegend = Math.abs(nx) < 0.5
    let zeile_oben = -14
    let zeile_unten = 14
    if (liegend && nz < 0.0) {
        zeile_oben = 14
        zeile_unten = -14
    }
    if (mit_sigma) {
        text_bei(ao, 12, msg('σ oben') + ' = ' + spannung_text(so), so >= 0.0 ? FARBE_ZUG : FARBE_DRUCK, 12)
        text_bei(au, 12, msg('σ unten') + ' = ' + spannung_text(su), su >= 0.0 ? FARBE_ZUG : FARBE_DRUCK, 12)
    }
    // steile Voute: an einem unbelasteten Rand ist die Hauptspannung σ/cos²α, also um tan²α größer (Handbuch 11.6)
    let zeile_hinweis = zeile_oben                          // über „σ oben“
    if (mit_sigma && neigung > STEILE_VOUTE) {
        const grad = myFormat(neigung, 0, 0)
        const prozent = myFormat(100.0 * Math.tan(neigung * Math.PI / 180.0) ** 2, 0, 0)
        text_bei(ao, 12, msg(str`Rand ${grad}° geneigt: Hauptspannung dort ${prozent} % größer als σ`), '#c00000', 11, zeile_hinweis)
        zeile_hinweis += zeile_oben
    }
    if (schub_hinweis !== '') {
        if (mit_sigma) text_bei(ao, 12, schub_hinweis, '#c00000', 11, zeile_hinweis)
        else text_bei(ao, 12, schub_hinweis, '#c00000', 11)
    }
    text_bei(au, 12, (liegend ? '' : '  ') + msg('Element') + ' ' + el_name(best) + ', x = ' + myFormat(stab[best].aL + x, 2, 2) + ' m', '#333333', 11, zeile_unten)
    if (dehnungen && mit_sigma) {
        // Kriechen und Schwinden: Anteile der Betondehnung an Ober- und Unterkante
        const oben = dehnungen[0], unten = dehnungen[dehnungen.length - 1]
        const promille = (v: number) => myFormat(Math.abs(v) < 0.5e-6 ? 0.0 : v * 1000.0, 3, 3)
        const einzug = liegend ? '' : '  '
        const text_k = msg('Kriechen') + ': ' + msg('oben') + ' ' + promille(oben.kriechen) + ' ‰, ' + msg('unten') + ' ' + promille(unten.kriechen) + ' ‰'
        const text_s = msg('Schwinden') + ': ' + promille(unten.schwinden) + ' ‰'
        text_bei(au, 12, einzug + text_k, '#333333', 11, 2 * zeile_unten)
        text_bei(au, 12, einzug + text_s, '#333333', 11, 3 * zeile_unten)
        if (schicht_optionen.gerissen && !zustand) text_bei(au, 12, einzug + msg('mit Kriechen und Schwinden nur ungerissen (Zustand I)'), '#c00000', 11, 4 * zeile_unten)
    }
    if (zustand) {
        // Zustand II: Nulllinie (gestrichelt), Rissbereich, Fließen; ohne Gleichgewicht ein Hinweis
        if (zustand.nulllinie !== null) {
            const [x1, z1] = P(zustand.nulllinie, 0)
            const l = new Two.Line(x1 - co * 12 / dpr, z1 - si * 12 / dpr, x1 + co * 12 / dpr, z1 + si * 12 / dpr)
            l.stroke = '#000000'; l.linewidth = 1 / dpr; l.dashes = [4 / dpr, 3 / dpr]
            group.add(l)
        }
        let zeile_info = 2
        if (dehnungen && mit_sigma) zeile_info = 4          // unter Kriechen und Schwinden
        let info = msg('Zustand II')
        if (zustand.riss_von !== null && zustand.riss_bis !== null) {
            // Risskante: Ende des gerissenen Bereichs zur Druckzone hin (Riss unten bzw. oben bei negativem Moment)
            const kante = zustand.riss_von - ao < 1e-6 ? zustand.riss_bis : zustand.riss_von
            info += ', ' + msg('Risskante bei') + ' z̄ = ' + myFormat((kante - ao) * 100, 1, 1) + ' cm'
        }
        else info += ', ' + msg('ungerissen')
        if (stahl.some((l) => l.fliesst)) info += ', ' + msg('Stahl fließt')
        if (zustand.druckversagen) info += ', ' + msg('Beton auf Druck versagt')
        if (zustand.ohne_zuggurt) info += ', ' + msg('ohne Ø der Lage keine Zugversteifung')
        if (!zustand.konvergiert) info = msg('Zustand II: kein Gleichgewicht im Querschnitt (Tragfähigkeit überschritten?)')
        text_bei(au, 12, (liegend ? '' : '  ') + info, zustand.konvergiert ? '#333333' : '#c00000', 11, zeile_info * zeile_unten)
    }
    two.add(group)
    cursorSchnitt = group
    two.update()
}

//--------------------------------------------------------------------------------------------------------
// Hauptspannungen und Risse im Schichtenstab (Nachlauf, schicht_rechnen.ts): in einem Raster über Stab und Höhe je
// ein Kreuz aus σ1 und σ2 (Länge nach √|σ|, damit auch kleine Schubspannungen sichtbar bleiben; blau Zug, rot Druck) und dort, wo σ1 ≥ f_ctm, ein Rissstrich
// senkrecht zu σ1. Die Höhe wird wie im Spannungsschnitt auf mindestens 60 Pixel gestreckt, die Richtungen bleiben wahr.
//--------------------------------------------------------------------------------------------------------
function ist_schicht_el(ielem: number): boolean {
    return typeof (element[ielem] as any)?.hauptspannungen_bei === 'function' && stab[ielem].isActive
}

// Hauptspannungen eines Schichtenstabes an der Stelle x [m] (elastischer Teil) auf nz Höhen (Mitten gleicher
// Streifen) aus der Zustandslinie: N, M, V linear zwischen den Zeilen, dN/dx aus der Steigung von N
export function hs_an_stelle(ielem: number, x: number, lf: number, nz: number, bau_a = -1): { zo: number, zu: number, p: THauptspannung[] } | null {
    if (!ist_schicht_el(ielem)) return null
    const g = schicht_schnitt(ielem, x, lf)
    if (!g) return null
    const e = element[ielem] as any
    const sp = e.spannungen_bei(x, g.N, g.M, lf)
    const zs = Array.from({ length: nz }, (_, k) => sp.zo + (k + 0.5) / nz * (sp.zu - sp.zo))
    return { zo: sp.zo, zu: sp.zu, p: schicht_hauptspannungen(ielem, x, zs, lf, bau_a) }
}

// Schnittgrößen an der Stelle x [m] aus der Zustandslinie, linear zwischen den Zeilen
function schicht_schnitt(ielem: number, x: number, lf: number): { N: number, M: number, V: number, dN: number } | null {
    const { th2 } = sg_auswahl()
    const zl = bau_sg_zeilen(ielem, lf, -1, show_gleichgewichtSG, th2)
    if (zl.length < 2) return null
    let i = 1
    while (i < zl.length - 1 && zl[i].x < x) i++
    const a = zl[i - 1], b = zl[i], dx = b.x - a.x
    const t = dx > 0 ? Math.min(1, Math.max(0, (x - a.x) / dx)) : 0
    const dN = dx > 0 ? (b.N - a.N) / dx : 0
    return { N: a.N + t * (b.N - a.N), M: a.M + t * (b.M - a.M), V: a.V + t * (b.V - a.V), dN }
}

// Spannungen in der Kombination lf, bei bau_a >= 0 als Zuwachs gegenüber der Kombination bau_a (Differenz der Zustände)
function schicht_spannungen(ielem: number, x: number, lf: number, bau_a: number): TSchichtSpannungen {
    const e = element[ielem] as any
    const g = schicht_schnitt(ielem, x, lf)!
    const sp: TSchichtSpannungen = e.spannungen_bei(x, g.N, g.M, lf)
    if (bau_a < 0 || !bau_aktiv(ielem, bau_a)) return sp
    const ga = schicht_schnitt(ielem, x, bau_a)!
    return spannungen_zuwachs(sp, e.spannungen_bei(x, ga.N, ga.M, bau_a))
}

function schicht_hauptspannungen(ielem: number, x: number, zs: number[], lf: number, bau_a: number): THauptspannung[] {
    const e = element[ielem] as any
    const g = schicht_schnitt(ielem, x, lf)!
    const p: THauptspannung[] = e.hauptspannungen_bei(x, g.N, g.M, g.dN, g.V, zs, lf)
    if (bau_a < 0 || !bau_aktiv(ielem, bau_a)) return p
    const ga = schicht_schnitt(ielem, x, bau_a)!
    return hauptspannungen_zuwachs(p, e.hauptspannungen_bei(x, ga.N, ga.M, ga.dN, ga.V, zs, bau_a))
}

// Spannungen eines Schichtenstabes an der Stelle x [m] aus der Zustandslinie (N, M linear zwischen den Zeilen), App-Test
export function sp_an_stelle(ielem: number, x: number, lf: number, bau_a = -1): TSchichtSpannungen | null {
    if (!ist_schicht_el(ielem) || !schicht_schnitt(ielem, x, lf)) return null
    return schicht_spannungen(ielem, x, lf, bau_a)
}

function draw_hauptspannungen(two: Two) {
    const { lf_index, nLoop } = sg_auswahl()
    if (nLoop !== 1) return                         // nur ein Lastfall bzw. eine Kombination
    const bau_k = bau_ikomb(), bau_a = bau_ausgang()
    const dpr = devicePixelRatio

    // Raster je Element: Stellen im Abstand von etwa der halben Höhe, nz Höhen
    type TPunkt = { ielem: number, x: number, h: THauptspannung, fctm: number }
    const punkte: TPunkt[] = []
    const baender: { ielem: number, x: number[], zo: number[], zu: number[], hf: number, nz: number, dxp: number }[] = []
    let smax = 0.0
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht_el(ielem) || !bau_aktiv(ielem, bau_k)) continue
        const e = element[ielem] as any
        const L = e.sl as number
        if (!(L > 0)) continue
        const r0 = hs_an_stelle(ielem, 0, lf_index, 1, bau_a)
        if (!r0) continue
        const h = r0.zu - r0.zo
        const h_pix = tr.Pix0(h)
        const hf = h_pix > 0 && h_pix < 60 / dpr ? 60 / dpr / h_pix : 1.0
        const nz = Math.max(2, Math.min(8, Math.round(tr.Pix0(h * hf) * dpr / 24)))
        const ds = Math.max(0.5 * h, slmax / 120)
        const nx = Math.max(1, Math.round(L / ds))
        const band = { ielem, x: [0] as number[], zo: [r0.zo], zu: [r0.zu], hf, nz, dxp: tr.Pix0(L / nx) }
        for (let j = 0; j < nx; j++) {
            const x = (j + 0.5) * L / nx
            const r = hs_an_stelle(ielem, x, lf_index, nz, bau_a)
            if (!r) continue
            band.x.push(x); band.zo.push(r.zo); band.zu.push(r.zu)
            for (const h of r.p) {
                punkte.push({ ielem, x, h, fctm: e.fctm() })
                smax = Math.max(smax, Math.abs(h.s1), Math.abs(h.s2))
            }
        }
        const r1 = hs_an_stelle(ielem, L, lf_index, 1, bau_a)
        if (r1) { band.x.push(L); band.zo.push(r1.zo); band.zu.push(r1.zu) }
        baender.push(band)
    }
    if (!(smax > 0.0)) return

    // Umriss des (gestreckten) Stabes
    const welt = (ielem: number, x: number, a: number, hf: number): [number, number] => {
        const si = element[ielem].sinus, co = element[ielem].cosinus
        const xs = stab[ielem].x1 + co * (stab[ielem].aL + x), zs = stab[ielem].z1 + si * (stab[ielem].aL + x)
        return [tr.xPix(xs - si * a * hf), tr.zPix(zs + co * a * hf)]
    }
    for (const b of baender) {
        const rand = [...b.x.map((x, k) => welt(b.ielem, x, b.zo[k], b.hf)), ...b.x.map((x, k) => welt(b.ielem, x, b.zu[k], b.hf)).reverse()]
        const pfad = two.makePath(rand.map(([px, pz]) => new Two.Anchor(px, pz)))
        pfad.closed = true; pfad.fill = 'rgba(160,160,160,0.15)'; pfad.stroke = '#a0a0a0'; pfad.linewidth = 1 / dpr
    }

    let s1max: { wert: number, px: number, pz: number, fctm: number, lx: number, lz: number } = { wert: -Infinity, px: 0, pz: 0, fctm: 0, lx: 0, lz: 0 }
    for (const b of baender) {
        const si = element[b.ielem].sinus, co = element[b.ielem].cosinus
        const dzp = tr.Pix0((b.zu[0] - b.zo[0]) * b.hf) / b.nz
        const arm = 0.48 * Math.min(b.dxp, dzp)           // halbe Länge eines Kreuzarms bei |σ| = smax [Pixel]
        for (const q of punkte) {
            if (q.ielem !== b.ielem) continue
            const [px, pz] = welt(q.ielem, q.x, q.h.z, b.hf)
            // Richtung von σ1 in Pixeln: lokal (cos θ, sin θ) mit x längs, z quer (nach unten)
            const c = Math.cos(q.h.theta), s = Math.sin(q.h.theta)
            const gx = c * co - s * si, gz = c * si + s * co
            const linie = (ux: number, uz: number, l: number, farbe: string, breite: number) => {
                if (l < 0.5) return
                const ln = two.makeLine(px - ux * l, pz - uz * l, px + ux * l, pz + uz * l)
                ln.stroke = farbe; ln.linewidth = breite
            }
            // Biegeriss (Zustand II, Beton auf der Höhe gerissen): Strich senkrecht zur Stabachse; sonst Riss senkrecht
            // zu σ1, wo σ1 ≥ f_ctm. Im Biegeriss zeigt das Kreuz die Richtung der Druckstreben.
            if (q.h.biegeriss) linie(-si, co, arm * 1.15, '#000000', 3 / dpr)
            else if (q.fctm > 0 && q.h.s1 >= q.fctm) linie(-gz, gx, arm * 1.15, '#000000', 3 / dpr)
            linie(gx, gz, arm * Math.sqrt(Math.abs(q.h.s1) / smax), q.h.s1 >= 0 ? FARBE_ZUG : FARBE_DRUCK, 1.5 / dpr)
            linie(-gz, gx, arm * Math.sqrt(Math.abs(q.h.s2) / smax), q.h.s2 >= 0 ? FARBE_ZUG : FARBE_DRUCK, 1.5 / dpr)
            werte.push(new TWerte())
            werte[index_werte].x = px
            werte[index_werte].z = pz
            werte[index_werte].wert = 'σ1 = ' + myFormat(q.h.s1, 2, 2) + ', σ2 = ' + myFormat(q.h.s2, 2, 2) + ', τ = ' +
                myFormat(q.h.tau, 2, 2) + ', θ1 = ' + myFormat(q.h.theta * 180 / Math.PI, 1, 1) + '° (z̄ = ' + myFormat(q.h.zbar, 1, 1) + ' cm)' +
                (q.h.biegeriss ? ', ' + msg('Biegeriss') : '')
            index_werte++
            if (q.h.s1 > s1max.wert) {
                const k = b.x.findIndex((x) => Math.abs(x - q.x) < 1e-12)
                const [lx, lz] = welt(q.ielem, q.x, Math.max(b.zu[k], b.zo[k]), b.hf)
                s1max = { wert: q.h.s1, px, pz, fctm: q.fctm, lx, lz }
            }
        }
    }
    // größte Hauptzugspannung beschriften, mit f_ctm bzw. Hinweis ohne Betonklasse
    if (s1max.wert > 0) {
        const kreis = two.makeCircle(s1max.px, s1max.pz, 3 / dpr, 10)
        kreis.fill = FARBE_ZUG; kreis.stroke = 'none'
        const zusatz = s1max.fctm > 0 ? ' (f_ctm = ' + myFormat(s1max.fctm, 1, 2) + ')' : ' (' + msg('ohne Betonklasse keine Risse') + ')'
        // Text unter dem Stab an der Stelle des Größtwerts (Unterseite in Bildschirmrichtung)
        const lz = Math.max(s1max.lz, s1max.pz) + 14 / dpr
        const txt = two.makeText('max σ1 = ' + spannung_text(s1max.wert) + zusatz, s1max.lx, lz, style_txt_werte)
        txt.fill = FARBE_ZUG; txt.alignment = 'center'; txt.baseline = 'middle'
        const l = two.makeLine(s1max.px, s1max.pz, s1max.lx, lz - 7 / dpr)
        l.stroke = FARBE_ZUG; l.linewidth = 0.75 / dpr
    }
}

//---------------------------------------------------------- d r a w s y s t e m  -------------------
//---------------------------------------------------------- d r a w s y s t e m  -------------------
//---------------------------------------------------------- d r a w s y s t e m  -------------------
//---------------------------------------------------------- d r a w s y s t e m  -------------------

//--------------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------------
// Bauzustände (Stufe 6a, Schritt 3): System der gezeichneten Kombination und Zuwachs der Phase
//--------------------------------------------------------------------------------------------------------
function bau_ikomb(): number {
    // gezeichnete Kombination (0-basiert), wenn für sie ein Bauzustand gespeichert ist, sonst -1
    if (!(THIIO_flag === 1 || matprop_flag > 0) || draw_lastfall > nkombinationen) return -1
    return bau_zustand_komb[draw_lastfall - 1] ? draw_lastfall - 1 : -1
}
function bau_aktiv(ie: number, ikomb: number): boolean {
    return ikomb < 0 || bau_stab_status(ie, ikomb) === 0
}
function bau_ausgang(): number {
    // Ausgangszustand, gegen den der Zuwachs gezeichnet wird (-1 = Gesamtzustand)
    const k = bau_ikomb()
    return (bau_zuwachs && k >= 0) ? bau_zustand_komb[k]!.ausgang : -1
}
function bau_sg_zeilen(ie: number, lf: number, a: number, gl: boolean, th2: boolean): TZeile[] {
    // Zustandslinie, bei a >= 0 als Zuwachs gegenüber Kombination a (ohne eingefügte Extremstellen)
    const z = sg_zeilen(element[ie], lf, gl, th2)
    if (a < 0) return z
    const zk = z.filter((r) => !r.neu)
    const b = bau_aktiv(ie, a) ? sg_zeilen(element[ie], a, gl, th2).filter((r) => !r.neu) : null
    if (b && b.length !== zk.length) return zk
    return zk.map((r, i) => {
        const q = b?.[i]
        return {
            ...r, M: r.M - (q?.M ?? 0.0), V: r.V - (q?.V ?? 0.0), N: r.N - (q?.N ?? 0.0), u: r.u - (q?.u ?? 0.0),
            w: r.w - (q?.w ?? 0.0), phi: r.phi - (q?.phi ?? 0.0), press: r.press - (q?.press ?? 0.0), max: new Set<string>(), min: new Set<string>()
        }
    })
}
function bau_sg_starr(ie: number, lf: number, art: number, a: number): number[] | null {
    const w = sg_starre_enden(ie, lf, art)
    if (!w || a < 0 || !bau_aktiv(ie, a)) return w
    const q = sg_starre_enden(ie, a, art)
    return q ? w.map((v, i) => v - q[i]) : w
}
function bau_verformung_abziehen(ie: number, lf: number, a: number, uL: number[], wL: number[], phiL: number[], gesamt: boolean) {
    // Zuwachs der Verformung: Verformung im Ausgangszustand bzw. (neu eingebauter Stab) Lage beim Einbau abziehen
    if (a < 0) return
    const n = uL.length
    if (bau_aktiv(ie, a)) {
        const ua = new Array(n), wa = new Array(n), pa = new Array(n)
        element[ie].get_elementSchnittgroesse_u_w_phi(ua, wa, pa, a, gesamt)
        for (let i = 0; i < n; i++) { uL[i] -= ua[i]; wL[i] -= wa[i]; phiL[i] -= pa[i] }
    } else {
        const akt = (element[ie] as any).bau_akt_komb?.[lf] as number[] | null | undefined
        if (!akt) return
        const sl = element[ie].sl
        for (let i = 0; i < n; i++) {
            const xi = sl > 0.0 ? element[ie].x_[i] / sl : 0.0
            uL[i] -= (1.0 - xi) * akt[0] + xi * akt[2]
            wL[i] -= (1.0 - xi) * akt[1] + xi * akt[3]
        }
    }
}

function bau_starr_abziehen(ie: number, lf: number, a: number, uS: number[], wS: number[], phiS: number[], gesamt: boolean) {
    // wie bau_verformung_abziehen für die starren Enden (Richtungen des Knotens)
    if (a < 0) return
    if (bau_aktiv(ie, a)) {
        const ua = [0.0, 0.0], wa = [0.0, 0.0], pa = [0.0, 0.0]
        element[ie].get_elementSchnittgroesse_u_w_starr(ua, wa, pa, a, gesamt)
        for (let i = 0; i < 2; i++) { uS[i] -= ua[i]; wS[i] -= wa[i]; phiS[i] -= pa[i] }
    } else {
        const akt = (element[ie] as any).bau_akt_starr_komb?.[lf] as { u: number[], w: number[], phi: number } | null | undefined
        if (!akt) return
        for (let i = 0; i < 2; i++) { uS[i] -= akt.u[i]; wS[i] -= akt.w[i]; phiS[i] -= akt.phi }
    }
}

function sg_starre_enden(ielem: number, iLastf: number, art: number): number[] | null {
    //----------------------------------------------------------------------------------------------------
    // Schnittgrößen an den starren Enden aus den Stabendgrößen des elastischen Teils (KGV, lokal):
    // [Knoten links, Anfang elastischer Teil, Ende elastischer Teil, Knoten rechts]
    // art: 0 = Moment, 1 = Querkraft, 2 = Normalkraft
    // null, wenn der Stab keine starren Enden hat oder keine Stabendgrößen vorliegen

    const aL = stab[ielem].aL, aR = stab[ielem].aR
    if (!(aL > 0.0 || aR > 0.0)) return null

    const elem = element[ielem] as any
    let f: number[] | undefined
    let M_starr = [0.0, 0.0]                           // Th. II. O.: Anteil N·a·φ am Knoten
    if (THIIO_flag === 0 && matprop_flag === 0) {
        if (!elem.FL_lf) return null
        if (iLastf < nlastfaelle) {
            f = elem.FL_lf[iLastf]
        } else {                                       // Kombination: Lastfälle überlagern
            const iKomb = iLastf - nlastfaelle
            f = Array(6).fill(0.0)
            for (let lf = 0; lf < nlastfaelle; lf++) {
                const fl = elem.FL_lf[lf]
                if (!fl) return null
                for (let i = 0; i < 6; i++) f[i] += fl[i] * kombiTabelle[iKomb][lf]
            }
        }
    } else {
        if (!elem.FL_komb) return null
        f = elem.FL_komb[iLastf]
        if (elem.M_starr_komb?.[iLastf]) M_starr = elem.M_starr_komb[iLastf]
    }
    if (!f) return null

    if (art === 0) return [f[2] - f[1] * aL - M_starr[0], f[2], f[5], f[5] + f[4] * aR + M_starr[1]]
    if (art === 1) return [f[1], f[1], f[4], f[4]]
    return [f[0], f[0], f[3], f[3]]
}

// Grafikfläche im Tab Ergebnisse von Anfang an (auch vor dem ersten Rechnen) bis zum unteren Rand;
// gleiche Höhe wie die gezeichnete Grafik in drawsystem()
//--------------------------------------------------------------------------------------------------------
type TFederKlasse = '' | 'plastisch' | 'nichtlinear' | 'aus'

const FARBE_PLASTISCH = '#d00000', FARBE_NICHTLINEAR = '#ff8c00'

function feder_klasse(zustand: string, ausgefallen = false): TFederKlasse {
    //----------------------------------------------------------------------------------------------------
    // Zustand einer nichtlinearen Feder (Federgelenk oder Knotenfeder) für die Ergebnisgrafik
    if (ausgefallen || zustand === msg('ausgefallen') || zustand === msg('ohne Ast')) return 'aus'
    if (zustand === msg('plastisch')) return 'plastisch'
    if (zustand === msg('nach letztem Punkt')) return 'nichtlinear'
    const ast = zustand.startsWith(msg('Ast') + ' ') ? Number(zustand.slice(msg('Ast').length + 1)) : NaN
    if (Number.isFinite(ast) && Math.abs(ast) >= 2) return 'nichtlinear'
    return ''
}

//--------------------------------------------------------------------------------------------------------
function draw_federmarke(two: Two, x: number, z: number, radius: number, klasse: TFederKlasse) {
    //----------------------------------------------------------------------------------------------------
    // gefüllter Kreis (rot plastisch, orange nichtlinearer Ast), ausgefallen: weißer Kreis mit rotem Kreuz
    const kreis = two.makeCircle(x, z, radius, 16)
    kreis.fill = klasse === 'plastisch' ? FARBE_PLASTISCH : klasse === 'nichtlinear' ? FARBE_NICHTLINEAR : '#ffffff'
    kreis.stroke = '#000000'
    kreis.linewidth = 2 / devicePixelRatio
    if (klasse === 'aus') {
        const d = radius * 0.75
        for (const [a, b] of [[1, 1], [1, -1]]) {
            const l = two.makeLine(x - a * d, z - b * d, x + a * d, z + b * d)
            l.stroke = FARBE_PLASTISCH
            l.linewidth = 2.5 / devicePixelRatio
        }
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_federzustaende(two: Two) {
    //----------------------------------------------------------------------------------------------------
    // Zustand der nichtlinearen Federgelenke und Knotenfedern in der gewählten Kombination (nur nichtlineare
    // Materialeigenschaften): M-Gelenk als gefärbter Gelenkkreis, N/V-Gelenk und Knotenfeder als Marke daneben.
    // Dazu eine Legende oben rechts (HTML), wenn mindestens eine Marke gezeichnet wurde.
    const legende = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_legende_federn') as HTMLDivElement | null
    const gefunden = new Set<TFederKlasse>()
    const radius = 8 / devicePixelRatio, a = 10 / devicePixelRatio, r_klein = 6 / devicePixelRatio
    const marke_gelenk = (ielem: number, i: number, klasse: TFederKlasse) => {
        const si = stab[ielem].sinus, co = stab[ielem].cosinus
        const aL = stab[ielem].aL, aR = stab[ielem].aR
        const anfang = i < 3
        const xe = anfang ? stab[ielem].x1 + co * aL : stab[ielem].x2 - co * aR
        const ze = anfang ? stab[ielem].z1 + si * aL : stab[ielem].z2 - si * aR
        const dist = ((anfang ? aL : aR) > 0.0 ? radius : a + radius) * (anfang ? 1 : -1)
        const x = tr.xPix(xe) + co * dist, z = tr.zPix(ze) + si * dist
        if (i % 3 === 2) draw_federmarke(two, x, z, radius, klasse)
        else {
            const q = (i % 3 === 1 ? 1 : -1) * 18 / devicePixelRatio     // V auf der einen, N auf der anderen Seite
            draw_federmarke(two, x - si * q, z + co * q, r_klein, klasse)
        }
    }
    const versatz = [[-20, -12], [12, 20], [16, -16]]
    const marke_knoten = (nod: number, richtung: number, klasse: TFederKlasse) => {
        const [dx, dz] = versatz[richtung]
        draw_federmarke(two, tr.xPix(node[nod].x) + dx / devicePixelRatio, tr.zPix(node[nod].z) + dz / devicePixelRatio, r_klein, klasse)
    }
    if (zv_zustand_aktiv() && zv_erg!.federn.length > 0) {
        // Zeitverlauf nichtlinear (Stufe 5d): Zustand zum gewählten Zeitpunkt
        const i = Math.min(zv_zeit.i, zv_erg!.t.length - 1)
        for (const fe of zv_erg!.federn) {
            const klasse = feder_klasse(fe.zustand_liste[fe.zustand[i]] ?? '')
            if (klasse === '') continue
            gefunden.add(klasse)
            if (fe.ort.art === 'gelenk') { if (stab[fe.ort.element]?.isActive) marke_gelenk(fe.ort.element, fe.ort.i, klasse) }
            else marke_knoten(fe.ort.nod, fe.ort.richtung, klasse)
        }
    } else if (flag_eingabe !== 0 && matprop_flag > 0 && draw_lastfall >= 1 && draw_lastfall <= nkombinationen) {
        const index = draw_lastfall - 1
        for (let ielem = 0; ielem < nelem; ielem++) {
            if (!stab[ielem].isActive || typeof element[ielem].get_gelenkfeder_werte !== 'function') continue
            const werte = element[ielem].get_gelenkfeder_werte(index, true)
            for (const w of werte) {
                if (!w.nichtlinear) continue
                const klasse = feder_klasse(w.zustand)
                if (klasse === '') continue
                gefunden.add(klasse)
                marke_gelenk(ielem, w.i, klasse)
            }
        }
        for (let ie = 0; ie < element.length; ie++) {
            if (!element[ie]?.isActive || typeof element[ie].get_knotenfeder_werte !== 'function') continue
            for (const w of element[ie].get_knotenfeder_werte(index)) {
                const klasse = feder_klasse(w.zustand, w.ausgefallen)
                if (klasse === '') continue
                gefunden.add(klasse)
                marke_knoten(w.nod, w.richtung, klasse)
            }
        }
    }
    if (!legende) return
    if (gefunden.size === 0) { legende.style.display = 'none'; legende.replaceChildren(); return }
    const marke = (fill: string, kreuz: boolean) => `<svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.5" fill="${fill}" stroke="black" stroke-width="1.2"/>`
        + (kreuz ? `<path d="M4 4 L10 10 M10 4 L4 10" stroke="${FARBE_PLASTISCH}" stroke-width="1.8"/>` : '') + `</svg>`
    const zeilen: string[] = []
    if (gefunden.has('plastisch')) zeilen.push(marke(FARBE_PLASTISCH, false) + msg('plastisch'))
    if (gefunden.has('nichtlinear')) zeilen.push(marke(FARBE_NICHTLINEAR, false) + msg('Kennlinie nach dem ersten Ast'))
    if (gefunden.has('aus')) zeilen.push(marke('#ffffff', true) + msg('ausgefallen bzw. unwirksam (F = 0)'))
    legende.innerHTML = zeilen.map((t) => `<div>${t}</div>`).join('')
    legende.style.display = 'block'
}

//--------------------------------------------------------------------------------------------------------
function kurve_grafik_aktualisieren() {
    //----------------------------------------------------------------------------------------------------
    // Last-Verformungs-Kurve der gewählten Kombination über der Grafik (nur nichtlinear mit Laststeigerung,
    // abschaltbar im Bedienfeld). Der Kasten lässt sich überall außerhalb der Kurve verschieben (Kopfzeile und
    // Text) und an der Ecke unten rechts in der Größe ändern; Lage und Größe bleiben erhalten. Das SVG wird in
    // Pixelgröße neu erzeugt, damit die Schrift beim Vergrößern gleich groß bleibt.
    const box = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_kurve_grafik') as HTMLDivElement | null
    if (!box) return
    const zv = stadyn === 1 && grafik_hat_inhalt && zv_erg !== null
    const ls = !zv && (THIIO_flag !== 0 || matprop_flag > 0) && grafik_hat_inhalt && draw_lastfall >= 1 ? laststeigerung[draw_lastfall - 1] : null
    // abgespielte Laststufen nur in der gezeigten Kombination, sonst überall wieder der Endzustand
    const K_ls = !zv && show_kurve && kurve_zeigen(ls) ? draw_lastfall - 1 : -1
    stufen_endzustand_ausser(K_ls)
    if (K_ls !== ls_K) ls_spielt = false
    if (!show_kurve || (!zv && !kurve_zeigen(ls))) {
        box.style.display = 'none'
        box.replaceChildren()
        kurve_ls = null
        kurve_zv = false
        zv_diag = null
        zv_hyst = null
        zv_spielt = false
        return
    }
    kurve_ls = zv ? null : ls
    kurve_zv = zv
    const kopf = zv ? `<b>${msg('Zeitverlauf')}</b> ${zv_kontroll_text()}` : `<b>${msg('Last-Verformungs-Kurve')}</b> ${komb_titel(draw_lastfall - 1)}`
    const texte = zv ? zeitverlauf_ergebnistext() : laststeigerung_ergebnistext(ls!)
    const tempo = [[1, msg('Echtzeit')], [0.5, '½'], [0.25, '¼']] as [number, string][]
    // Zeitlupe bis zur Ausbreitung von Wellen im Stab
    for (const n of [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) tempo.push([1 / n, '1/' + n])
    const unten = [['u', zv_kontroll_text()], ['Vx', 'ΣA<sub>x</sub>'], ['Vz', 'ΣA<sub>z</sub>']] as [TZVUnten, string][]
    // nichtlineare Federn (Stufe 5d): Kraft, Verformung, Normalkraft über t und Hysteresekurve der gewählten Feder
    const federn = zv ? zv_erg!.federn : []
    if (zv_feder >= federn.length) zv_feder = 0
    if (federn.length > 0) {
        unten.push(['F', msg('Federkraft F(t)')], ['s', msg('Federverformung s(t)')])
        if (federn.some((fe) => fe.N)) unten.push(['N', msg('Normalkraft N(t) an der Feder')])
        unten.push(['H', msg('Hysterese F(s)')])
    }
    if (zv && zv_erg!.stoss) {
        unten.push(['KF', msg('Kontaktkraft F(t)')], ['Kw', msg('Wege von Stoßkörper und Knoten')],
            ['Kv', msg('Geschwindigkeit des Stoßkörpers')], ['KH', msg('Kontaktkennlinie F(s)')])
    }
    if (!unten.some(([w]) => w === zv_unten) || (zv_unten === 'N' && !federn[zv_feder]?.N)) zv_unten = 'u'
    const feder_wahl = federn.length > 1 ? `<select class="zv_feder" title="${msg('Feder')}">`
        + federn.map((fe, j) => `<option value="${j}"${j === zv_feder ? ' selected' : ''}>${fe.name}</option>`).join('') + `</select>` : ''
    const steuer = !zv ? '' : `<div class="kurve_steuer">`
        + `<button class="zv_spielen" title="${msg('Abspielen bzw. anhalten')}">${zv_spielt ? '⏸' : '▶'}</button>`
        + `<button class="zv_schritt" data-schritt="-1" title="${msg('einen Zeitschritt zurück (gedrückt halten: weiterlaufen)')}">◂</button>`
        + `<button class="zv_schritt" data-schritt="1" title="${msg('einen Zeitschritt weiter (gedrückt halten: weiterlaufen)')}">▸</button>`
        + `<select class="zv_tempo" title="${msg('Geschwindigkeit beim Abspielen')}">`
        + tempo.map(([w, t]) => `<option value="${w}"${w === zv_tempo ? ' selected' : ''}>${t}</option>`).join('') + `</select>`
        + `<select class="zv_unten" title="${msg('unteres Diagramm')}">`
        + unten.map(([w, t]) => `<option value="${w}"${w === zv_unten ? ' selected' : ''}>${t}</option>`).join('') + `</select>`
        + feder_wahl
        + `</div><div class="kurve_text zv_wert"></div>`
    const n_st = K_ls >= 0 ? stufen_anzahl(K_ls) : 0
    const dauer = [5, 10, 20, 40]
    const steuer_ls = n_st >= 2 ? `<div class="kurve_steuer">`
        + `<button class="ls_spielen" title="${msg('Laststufen abspielen bzw. anhalten')}">${ls_spielt ? '⏸' : '▶'}</button>`
        + `<input type="range" class="ls_regler" min="0" max="${n_st - 1}" step="1" value="${stufe_gezeigt(K_ls)}" title="${msg('Laststufe wählen (auch durch Klicken auf die Kurve)')}">`
        + `<select class="ls_dauer" title="${msg('Dauer des Abspielens')}">`
        + dauer.map((d) => `<option value="${d}"${d === ls_dauer ? ' selected' : ''}>${d} s</option>`).join('') + `</select>`
        + `</div><div class="kurve_text ls_wert"></div>`
        : K_ls >= 0 && stufen_voll(K_ls) ? `<div class="kurve_text">${msg('Laststufen zum Abspielen nicht gespeichert (zu viele Daten)')}</div>` : ''
    box.innerHTML = `<div class="kurve_kopf">${kopf}</div>`
        + texte.map((t) => `<div class="kurve_text">${t}</div>`).join('')
        + steuer + steuer_ls
        + `<div class="kurve_bild"></div>`
        + `<div class="kurve_tip" style="display:none"></div>`
        + `<div class="kurve_groesse" title="${msg('Größe ändern')}"></div>`
        + `<button class="kurve_min"></button>`
    // ohne Abspielzeile (Last-Verformungs-Kurve ohne gespeicherte Laststufen) bleibt minimiert die Kopfzeile stehen
    box.classList.toggle('ohne_steuer', !zv && n_st < 2)
    box.querySelector('.kurve_min')?.addEventListener('click', () => {
        kurve_minimiert = !kurve_minimiert
        kurve_minimiert_anzeigen(box)
        if (!kurve_minimiert) kurve_svg_zeichnen(box)      // Breite kann sich inzwischen geändert haben
        kurve_box_platzieren(box)
    })
    kurve_minimiert_anzeigen(box)
    box.style.display = 'block'
    kurve_box_platzieren(box)
    kurve_svg_zeichnen(box)
    kurve_box_einrichten(box)
    if (zv) zv_steuerung_einrichten(box)
    if (n_st >= 2) ls_steuerung_einrichten(box)
    kurve_box_platzieren(box)
}

//--------------------------------------------------------------------------------------------------------
function kurve_minimiert_anzeigen(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Kasten minimieren bzw. wieder vergrößern: das Ausblenden macht das CSS (global-css.ts, .minimiert)
    box.classList.toggle('minimiert', kurve_minimiert)
    const knopf = box.querySelector('.kurve_min') as HTMLButtonElement | null
    if (!knopf) return
    if (kurve_minimiert) {
        knopf.textContent = '□'
        knopf.title = msg('Fenster wieder vergrößern')
    } else {
        knopf.textContent = '–'
        knopf.title = msg('Fenster minimieren')
    }
}

//--------------------------------------------------------------------------------------------------------
function ls_steuerung_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Laststufen: Abspielen/Anhalten, Regler, Dauer
    ls_K = draw_lastfall - 1
    box.querySelector('.ls_spielen')?.addEventListener('click', () => ls_spielen_umschalten())
    const regler = box.querySelector('.ls_regler') as HTMLInputElement | null
    regler?.addEventListener('input', () => {
        ls_spielt = false
        ls_stufe_setzen(Number(regler.value))
    })
    const dauer = box.querySelector('.ls_dauer') as HTMLSelectElement | null
    dauer?.addEventListener('change', () => {
        ls_dauer = Number(dauer.value) || 10
        ls_t0 = performance.now(); ls_i0 = stufe_gezeigt(ls_K)
    })
    ls_anzeige_aktualisieren()
}

//--------------------------------------------------------------------------------------------------------
function ls_box(): HTMLDivElement | null {
    //----------------------------------------------------------------------------------------------------
    const box = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_kurve_grafik') as HTMLDivElement | null
    return box && box.style.display !== 'none' && kurve_ls && !kurve_zv ? box : null
}

//--------------------------------------------------------------------------------------------------------
function ls_stufe_setzen(i: number) {
    //----------------------------------------------------------------------------------------------------
    // Stufe i in den Ergebnisplatz der Kombination, Regler, Text und Marke sofort, Grafik höchstens einmal je Bild
    const K = draw_lastfall - 1
    if (stufen_anzahl(K) < 2) return
    stufe_zeigen(K, i)
    ls_anzeige_aktualisieren()
    if (ls_bild_angefordert) return
    ls_bild_angefordert = true
    requestAnimationFrame(() => {
        ls_bild_angefordert = false
        zv_nur_bild = true
        try { drawsystem() } finally { zv_nur_bild = false }
    })
}

//--------------------------------------------------------------------------------------------------------
function ls_anzeige_aktualisieren() {
    //----------------------------------------------------------------------------------------------------
    const box = ls_box()
    if (!box || !kurve_ls) return
    const K = draw_lastfall - 1, n = stufen_anzahl(K), i = stufe_gezeigt(K)
    if (n < 2) return
    const regler = box.querySelector('.ls_regler') as HTMLInputElement | null
    if (regler && Number(regler.value) !== i) regler.value = String(i)
    const knopf = box.querySelector('.ls_spielen')
    if (knopf) knopf.textContent = ls_spielt ? '⏸' : '▶'
    const kurve = kurve_laststeigerung(kurve_ls)
    const einheit = kurve_ls.kontroll_richtung === 2 ? 'mrad' : 'mm'
    const wert = box.querySelector('.ls_wert')
    if (wert) wert.textContent = msg('Laststufe') + ' ' + i + ' / ' + (n - 1) + ': λ = ' + myFormat(stufe_lambda(K, i), 3, 4)
        + (kurve[i] ? ', ' + kontroll_text(kurve_ls) + ' = ' + myFormat(kurve[i].u, 3, 3) + ' ' + einheit : '')
        + (i === n - 1 ? ' (' + msg('Endzustand') + ')' : '')
    // Marke auf der Kurve
    const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
    const p = svg?.querySelectorAll('.kurvenpunkt')[i] as SVGCircleElement | undefined
    if (!svg || !p) return
    let m = svg.querySelector('.ls_marke') as SVGCircleElement | null
    if (!m) {
        m = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
        m.setAttribute('class', 'ls_marke'); m.setAttribute('r', '6'); m.setAttribute('fill', 'none')
        m.setAttribute('stroke', '#000000'); m.setAttribute('stroke-width', '2'); m.setAttribute('pointer-events', 'none')
        svg.appendChild(m)
    }
    m.setAttribute('cx', p.getAttribute('cx') ?? '0'); m.setAttribute('cy', p.getAttribute('cy') ?? '0')
}

//--------------------------------------------------------------------------------------------------------
function ls_spielen_umschalten() {
    //----------------------------------------------------------------------------------------------------
    if (ls_spielt) { ls_spielt = false; ls_anzeige_aktualisieren(); return }
    const K = draw_lastfall - 1, n = stufen_anzahl(K)
    if (n < 2) return
    if (stufe_gezeigt(K) >= n - 1) ls_stufe_setzen(0)
    ls_spielt = true
    ls_K = K
    ls_t0 = performance.now(); ls_i0 = stufe_gezeigt(K)
    ls_anzeige_aktualisieren()
    requestAnimationFrame(ls_bild)
}

//--------------------------------------------------------------------------------------------------------
function ls_bild(jetzt: number) {
    //----------------------------------------------------------------------------------------------------
    if (!ls_spielt) return
    const K = draw_lastfall - 1, n = stufen_anzahl(K)
    if (K !== ls_K || n < 2 || !ls_box()) { ls_spielt = false; ls_anzeige_aktualisieren(); return }
    let i = ls_i0 + Math.floor(Math.max(0.0, jetzt - ls_t0) / 1000.0 / ls_dauer * (n - 1))
    if (i >= n - 1) { i = n - 1; ls_spielt = false }
    if (i !== stufe_gezeigt(K)) ls_stufe_setzen(i)
    if (ls_spielt) requestAnimationFrame(ls_bild)
    else ls_anzeige_aktualisieren()
}

//--------------------------------------------------------------------------------------------------------
function kurve_box_anpassen() {
    //----------------------------------------------------------------------------------------------------
    // nach einer Größenänderung des Fensters (Drehen des Geräts): Kasten wieder an seine relative Lage setzen,
    // Kurve neu zeichnen, wenn sich die Breite geändert hat
    const box = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_kurve_grafik') as HTMLDivElement | null
    if (!box || box.style.display === 'none' || (!kurve_ls && !kurve_zv)) return
    kurve_box_platzieren(box)
    if (kurve_minimiert) return          // Kurve ist ausgeblendet, wird beim Vergrößern neu gezeichnet
    const bild = box.querySelector('.kurve_bild') as HTMLDivElement | null
    const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
    if (bild && svg && Math.abs(Number(svg.getAttribute('width')) - Math.max(200, Math.round(bild.clientWidth))) > 1) {
        kurve_svg_zeichnen(box)
        kurve_box_platzieren(box)
    }
}

//--------------------------------------------------------------------------------------------------------
function kurve_svg_zeichnen(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // SVG so breit wie der Kasten, Höhe vom Anwender (sonst Seitenverhältnis 420 : 270), Tooltip neu anbinden
    const bild = box.querySelector('.kurve_bild') as HTMLDivElement | null
    if (!bild) return
    const B = Math.max(200, Math.round(bild.clientWidth || 420))
    let H = Math.round(B * 270 / 420)
    if (kurve_zv) H = zeitverlauf_hoehe(B, zv_unten)
    if (kurve_groesse.h > 0) H = kurve_groesse.h
    if (kurve_zv && (zv_unten === 'H' || zv_unten === 'KH')) {
        const Hh = kurve_groesse.h > 0 ? kurve_groesse.h : Math.round(B * 300 / 420)
        zv_diag = null
        zv_hyst = zeitverlauf_hysterese(B, Hh, `width="${B}" height="${Hh}"`, zv_unten === 'KH' ? 'stoss' : zv_feder, false)
        bild.innerHTML = zv_hyst.svg
        zv_hysterese_einrichten(box)
        return
    }
    if (kurve_zv) {
        zv_hyst = null
        zv_diag = zeitverlauf_diagramme(B, H, `width="${B}" height="${H}"`, zv_unten, zv_feder)
        bild.innerHTML = zv_diag.svg
        zv_cursor_einrichten(box)
        return
    }
    else if (kurve_ls) bild.innerHTML = kurve_svg(kurve_ls, B, H, `width="${B}" height="${H}"`, false)
    else return
    kurve_tooltip_einrichten(box)
    ls_anzeige_aktualisieren()
}

//--------------------------------------------------------------------------------------------------------
function zv_steuerung_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Knopf Abspielen/Anhalten, Geschwindigkeit, Auswahl des unteren Diagramms
    const knopf = box.querySelector('.zv_spielen') as HTMLButtonElement | null
    knopf?.addEventListener('click', () => zv_spielen_umschalten())
    box.querySelectorAll('.zv_schritt').forEach((k) => zv_schrittknopf_einrichten(k as HTMLButtonElement))
    const tempo = box.querySelector('.zv_tempo') as HTMLSelectElement | null
    tempo?.addEventListener('change', () => {
        zv_basis_setzen()
        zv_tempo = Number(tempo.value) || 1.0
    })
    const unten = box.querySelector('.zv_unten') as HTMLSelectElement | null
    unten?.addEventListener('change', () => {
        zv_unten = unten.value as TZVUnten
        kurve_svg_zeichnen(box)
    })
    const feder = box.querySelector('.zv_feder') as HTMLSelectElement | null
    feder?.addEventListener('change', () => {
        zv_feder = Number(feder.value) || 0
        if (zv_unten === 'N' && !zv_erg?.federn[zv_feder]?.N) { zv_unten = 'F'; if (unten) unten.value = 'F' }
        kurve_svg_zeichnen(box)
    })
}

//--------------------------------------------------------------------------------------------------------
function zv_schrittknopf_einrichten(knopf: HTMLButtonElement) {
    //----------------------------------------------------------------------------------------------------
    // einen gespeicherten Zeitschritt vor bzw. zurück, das Abspielen hält dabei an; gedrückt halten wiederholt
    const richtung = Number(knopf.dataset.schritt)
    let uhr = 0
    const schritt = () => {
        const z = zv_erg
        if (!z) return
        if (zv_spielt) {
            zv_spielt = false
            zv_knopf_aktualisieren()
        }
        if (!zv_zustand_sichtbar()) verformungen_einschalten()       // sonst bewegt sich in der Grafik nichts
        zv_zeit_setzen(Math.min(Math.max(zv_zeit.i + richtung, 0), z.t.length - 1))
    }
    const wiederholen = () => {
        if (!knopf.isConnected) return           // Kasten inzwischen neu aufgebaut
        schritt()
        uhr = window.setTimeout(wiederholen, 100)
    }
    const loslassen = () => window.clearTimeout(uhr)
    knopf.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return
        knopf.setPointerCapture(ev.pointerId)
        window.clearTimeout(uhr)
        schritt()
        uhr = window.setTimeout(wiederholen, 450)
    })
    knopf.addEventListener('pointerup', loslassen)
    knopf.addEventListener('pointercancel', loslassen)
    knopf.addEventListener('lostpointercapture', loslassen)
    knopf.addEventListener('contextmenu', (ev) => ev.preventDefault())   // langes Drücken auf dem Smartphone
    knopf.addEventListener('click', (ev) => { if (ev.detail === 0) schritt() })   // Tastatur
}

//--------------------------------------------------------------------------------------------------------
function zv_zeit_text(): string {
    //----------------------------------------------------------------------------------------------------
    // aktuelle Zeit mit so vielen Stellen, dass sich benachbarte Zeitschritte unterscheiden (mindestens 3)
    const t = zv_erg!.t
    const dt = t.length > 1 ? t[1] - t[0] : 1.0
    let stellen = 3
    while (stellen < 8 && Math.abs(dt * 10 ** stellen - Math.round(dt * 10 ** stellen)) > 1.0e-3) stellen++
    return 't = ' + myFormat(t[Math.min(zv_zeit.i, t.length - 1)], stellen, stellen) + ' s'
}

//--------------------------------------------------------------------------------------------------------
function zv_hysterese_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Hysteresekurve im Kurvenkasten (Stufe 5d): Marke beim Zeitpunkt, Verlauf bis dahin kräftig. Klicken bzw.
    // Ziehen (auch mit dem Finger) wählt den Zeitpunkt des nächstgelegenen Kurvenpunkts.
    const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
    const h = zv_hyst
    if (!svg || !h || h.px.length === 0) return
    const ns = 'http://www.w3.org/2000/svg'
    const c = document.createElementNS(ns, 'circle')
    c.setAttribute('class', 'zv_marke'); c.setAttribute('r', '4')
    c.setAttribute('fill', 'white'); c.setAttribute('stroke', h.farbe); c.setAttribute('stroke-width', '2')
    svg.appendChild(c)
    zv_cursor_aktualisieren()
    const naechster = (ev: PointerEvent) => {
        const rs = svg.getBoundingClientRect()
        const f = Number(svg.getAttribute('width')) / (rs.width || 1)
        const x = (ev.clientX - rs.left) * f, y = (ev.clientY - rs.top) * f
        let best = 0, d2 = Infinity
        for (let i = 0; i < h.px.length; i++) {
            const d = (h.px[i] - x) ** 2 + (h.py[i] - y) ** 2
            if (d < d2) { d2 = d; best = i }
        }
        return best
    }
    let aktiv = false
    svg.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); ev.stopPropagation()
        svg.setPointerCapture(ev.pointerId)
        aktiv = true
        zv_zeit_setzen(naechster(ev))
    })
    svg.addEventListener('pointermove', (ev) => { if (aktiv) zv_zeit_setzen(naechster(ev)) })
    const ende = (ev: PointerEvent) => {
        if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId)
        aktiv = false
    }
    svg.addEventListener('pointerup', ende)
    svg.addEventListener('pointercancel', ende)
}

//--------------------------------------------------------------------------------------------------------
function zv_feder_text(i: number): string {
    //----------------------------------------------------------------------------------------------------
    // Werte der gewählten nichtlinearen Feder zum Zeitschritt i (Anzeige über der Kurve)
    const fe = zv_erg?.federn[zv_feder]
    if (!fe) return ''
    const m = fe.art === 'M', fk = faktor_einheit_kraft
    let t = fe.name + ': s = ' + myFormat(fe.s[i] * 1000.0, 2, 3) + (m ? ' mrad' : ' mm')
        + ', F = ' + myFormat(fe.F[i] * fk, 2, 3) + ' ' + (m ? einheit_kraft + 'm' : einheit_kraft)
    if (fe.N) t += ', N = ' + myFormat(fe.N[i] * fk, 2, 3) + ' ' + einheit_kraft
    const zst = fe.zustand_liste[fe.zustand[i]]
    if (zst) t += ', ' + zst
    return t
}

//--------------------------------------------------------------------------------------------------------
function zv_stoss_text(i: number): string {
    //----------------------------------------------------------------------------------------------------
    // Eindrückung und Kontaktkraft des Stoßkörpers zum Zeitschritt i (Anzeige über der Kennlinie)
    const st = zv_erg?.stoss
    if (!st) return ''
    return st.eingabe.name + ': s = ' + myFormat(Math.max(0.0, st.werte.s[i]) * 1000.0, 2, 3) + ' mm, F = '
        + myFormat(st.werte.F[i] * faktor_einheit_kraft, 2, 3) + ' ' + einheit_kraft
}

// App-Test: zuletzt gezeichneter Stoßkörper: Berührpunkt des Körpers und getroffener Knoten in Metern
let stoss_bild: { x: number, z: number, kx: number, kz: number } | null = null

//--------------------------------------------------------------------------------------------------------
function zv_stoss_abstand_max(): number {
    //----------------------------------------------------------------------------------------------------
    // größter Abstand des Stoßkörpers vom Knoten bis zum letzten Kontakt. Danach fliegt er unter Umständen beliebig
    // weit weg, das soll den Maßstab nicht bestimmen. Ohne Kontakt zählt die ganze Zeit.
    const z = zv_erg
    const st = z?.stoss
    if (!z || !st) return 0.0
    let t_ende = z.t[z.t.length - 1]
    const kontakte = st.werte.kontakte
    if (kontakte.length > 0) t_ende = kontakte[kontakte.length - 1].t0
    let abstand = 0.0
    for (let i = 0; i < z.t.length; i++) {
        if (i > 0 && z.t[i] > t_ende) break
        abstand = Math.max(abstand, -st.werte.s[i])
    }
    return abstand
}

//--------------------------------------------------------------------------------------------------------
function draw_stosskoerper(two: Two) {
    //----------------------------------------------------------------------------------------------------
    // Stoßkörper als Kreis zum gewählten Zeitpunkt. Er berührt den gezeichneten (verformten) Knoten, solange Kontakt
    // besteht; sonst steht er um den Abstand -s davor, im selben Maßstab wie die Verformungen. Nur so passen die
    // Geschwindigkeiten von Körper und Tragwerk beim Abspielen zusammen (zv_massstab_u hält den Abstand im Bild).
    const z = zv_erg
    const st = z?.stoss
    if (!z || !st) return
    const i = Math.min(zv_zeit.i, z.t.length - 1)
    const massstab = zv_massstab_u()
    let sf = 0.0
    if (show_verformungen) sf = massstab
    const k = node[st.knoten]
    const u = [0.0, 0.0]
    for (let j = 0; j < 2; j++) {
        if (z.statik) u[j] = z.statik.knoten[st.knoten][j]
        if (k.L[j] >= 0) u[j] += z.q[k.L[j]][i]
    }
    const ux = k.co * u[0] + k.si * u[1]
    const uz = -k.si * u[0] + k.co * u[1]
    const abstand = Math.max(0.0, -st.werte.s[i]) * massstab
    stoss_bild = { x: k.x + ux * sf - st.n[0] * abstand, z: k.z + uz * sf - st.n[1] * abstand, kx: k.x + ux * sf, kz: k.z + uz * sf }
    const r = 12
    const x = tr.xPix(k.x + ux * sf - st.n[0] * abstand) - st.n[0] * r
    const y = tr.zPix(k.z + uz * sf - st.n[1] * abstand) - st.n[1] * r
    const kreis = two.makeCircle(x, y, r, 20)
    kreis.fill = st.werte.F[i] > 0.0 ? '#d02020' : '#808080'
    kreis.stroke = '#202020'
    if (show_labels) {
        const txt = two.makeText(st.eingabe.name, x + r + 4, y, style_txt)
        txt.alignment = 'left'
        txt.baseline = 'middle'
    }
}

//--------------------------------------------------------------------------------------------------------
function zv_box(): HTMLDivElement | null {
    //----------------------------------------------------------------------------------------------------
    const box = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_kurve_grafik') as HTMLDivElement | null
    return box && box.style.display !== 'none' && kurve_zv ? box : null
}

//--------------------------------------------------------------------------------------------------------
function zv_cursor_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Zeit-Cursor: senkrechte Linie durch beide Diagramme mit Marken auf den Kurven; die Werte stehen über der
    // Kurve. Maus: Klicken bzw. Ziehen setzt den Zeitpunkt. Finger und Stift: Wischen schiebt den Cursor um den
    // Fingerweg (wie auf einem Touchpad, der Finger verdeckt ihn also nicht), Antippen setzt ihn an die Stelle.
    const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
    const d = zv_diag
    if (!svg || !d || !zv_erg) return
    const ns = 'http://www.w3.org/2000/svg'
    const linie = document.createElementNS(ns, 'line')
    linie.setAttribute('class', 'zv_cursor')
    linie.setAttribute('y1', String(d.y_oben)); linie.setAttribute('y2', String(d.y_unten))
    linie.setAttribute('stroke', '#202020'); linie.setAttribute('stroke-width', '1'); linie.setAttribute('stroke-dasharray', '3 2')
    svg.appendChild(linie)
    for (const r of d.reihen) {
        const c = document.createElementNS(ns, 'circle')
        c.setAttribute('class', 'zv_marke'); c.setAttribute('r', '3.5')
        c.setAttribute('fill', 'white'); c.setAttribute('stroke', r.farbe); c.setAttribute('stroke-width', '1.5')
        svg.appendChild(c)
    }
    zv_cursor_aktualisieren()

    const index_bei = (client_x: number) => {
        const rs = svg.getBoundingClientRect()
        const x = (client_x - rs.left) * Number(svg.getAttribute('width')) / (rs.width || 1)
        return zv_index_zu_zeit(d.T(x))
    }
    let finger = false, maus = false, x_start = 0, i_start = 0, weg = 0
    svg.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); ev.stopPropagation()
        svg.setPointerCapture(ev.pointerId)
        if (ev.pointerType === 'mouse') { maus = true; zv_zeit_setzen(index_bei(ev.clientX)); return }
        finger = true; x_start = ev.clientX; i_start = zv_zeit.i; weg = 0
    })
    svg.addEventListener('pointermove', (ev) => {
        if (maus) { zv_zeit_setzen(index_bei(ev.clientX)); return }
        if (!finger || !zv_erg) return
        weg = Math.max(weg, Math.abs(ev.clientX - x_start))
        const rs = svg.getBoundingClientRect()
        const sek_pro_px = d.sek_pro_px * Number(svg.getAttribute('width')) / (rs.width || 1)
        zv_zeit_setzen(zv_index_zu_zeit(zv_erg.t[i_start] + sek_pro_px * (ev.clientX - x_start)))
    })
    const ende = (ev: PointerEvent) => {
        if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId)
        if (finger && ev.type === 'pointerup' && weg < 6) zv_zeit_setzen(index_bei(ev.clientX))   // angetippt
        finger = false; maus = false
    }
    svg.addEventListener('pointerup', ende)
    svg.addEventListener('pointercancel', ende)
}

//--------------------------------------------------------------------------------------------------------
function zv_index_zu_zeit(t: number): number {
    //----------------------------------------------------------------------------------------------------
    const z = zv_erg
    if (!z || z.t.length < 2) return 0
    const dt = z.t[1] - z.t[0]
    return Math.min(Math.max(Math.round(t / dt), 0), z.t.length - 1)
}

//--------------------------------------------------------------------------------------------------------
function zv_cursor_aktualisieren() {
    //----------------------------------------------------------------------------------------------------
    // Cursorlinie, Marken und Werte zum Zeitschritt zv_zeit.i
    const box = zv_box(), d = zv_diag, z = zv_erg
    if (box && z && zv_hyst && !d) {
        const h = zv_hyst, i = Math.min(zv_zeit.i, h.px.length - 1)
        const c = box.querySelector('.zv_marke')
        c?.setAttribute('cx', h.px[i].toFixed(1)); c?.setAttribute('cy', h.py[i].toFixed(1))
        const linie = box.querySelector('.zv_hyst_akt')
        if (linie) {
            const schritt = Math.max(1, Math.ceil((i + 1) / 6000))
            const pts: string[] = []
            for (let k = 0; k <= i; k += schritt) pts.push(h.px[k].toFixed(1) + ',' + h.py[k].toFixed(1))
            pts.push(h.px[i].toFixed(1) + ',' + h.py[i].toFixed(1))
            linie.setAttribute('points', pts.join(' '))
        }
        const wert = box.querySelector('.zv_wert')
        if (wert) wert.innerHTML = zv_zeit_text() + ': ' + (zv_unten === 'KH' ? zv_stoss_text(i) : zv_feder_text(i))
        return
    }
    if (!box || !d || !z) return
    const i = Math.min(zv_zeit.i, z.t.length - 1)
    const x = d.X(z.t[i]).toFixed(1)
    const linie = box.querySelector('.zv_cursor')
    linie?.setAttribute('x1', x); linie?.setAttribute('x2', x)
    box.querySelectorAll('.zv_marke').forEach((c, k) => {
        const r = d.reihen[k]
        if (!r) return
        c.setAttribute('cx', x); c.setAttribute('cy', r.Y(r.werte[i]).toFixed(1))
    })
    const wert = box.querySelector('.zv_wert')
    if (wert) {
        const name = (r: { name: string }) => r.name.replace(/<tspan[^>]*>/g, '<sub>').replace(/<\/tspan>/g, '</sub>')
        wert.innerHTML = zv_zeit_text() + ': ' + d.reihen.map((r) =>
            `<span style="color:${r.farbe}">${name(r)}</span> = ${myFormat(r.werte[i], 2, 3)} ${r.einheit}`).join(', ')
            + (z.federn.length > 0 && zv_unten !== 'F' && zv_unten !== 's' && zv_unten !== 'N' ? '; ' + zv_feder_text(i)
                : (z.federn.length > 0 ? ' (' + (z.federn[zv_feder].zustand_liste[z.federn[zv_feder].zustand[i]] || '-') + ')' : ''))
    }
}

//--------------------------------------------------------------------------------------------------------
function zv_zeit_setzen(i: number) {
    //----------------------------------------------------------------------------------------------------
    if (i === zv_zeit.i) return
    zv_zeit.i = i
    zv_basis_setzen()
    zv_zeit_anzeigen()
}

//--------------------------------------------------------------------------------------------------------
function zv_basis_setzen() {
    //----------------------------------------------------------------------------------------------------
    // beim Abspielen: ab dem aktuellen Zeitpunkt weiterlaufen (nach Ziehen des Cursors, neuem Tempo)
    if (!zv_erg) return
    zv_anim_t0 = performance.now()
    zv_anim_tstart = zv_erg.t[Math.min(zv_zeit.i, zv_erg.t.length - 1)]
}

//--------------------------------------------------------------------------------------------------------
function zv_zeit_anzeigen() {
    //----------------------------------------------------------------------------------------------------
    // Cursor sofort, Grafik höchstens einmal je Bild neu zeichnen
    zv_cursor_aktualisieren()
    if (zv_bild_angefordert) return
    zv_bild_angefordert = true
    requestAnimationFrame(() => {
        zv_bild_angefordert = false
        if (!zv_zustand_sichtbar() && !(zv_zustand_aktiv() && zv_erg!.federn.length > 0)) return
        zv_nur_bild = true
        try { drawsystem() } finally { zv_nur_bild = false }
    })
}

//--------------------------------------------------------------------------------------------------------
function zv_zustand_aktiv(): boolean {
    //----------------------------------------------------------------------------------------------------
    // Ergebnisse der Dynamik mit Zeitverlauf: Verformungen, Zustandslinien und Lagerkräfte zeigen den Zustand
    // zum gewählten Zeitpunkt
    return stadyn === 1 && zv_erg !== null && flag_eingabe !== 0 && zv_erg.q.length > 0
}

//--------------------------------------------------------------------------------------------------------
function zv_zustand_sichtbar(): boolean {
    //----------------------------------------------------------------------------------------------------
    return zv_zustand_aktiv() && (show_verformungen || show_momentenlinien || show_querkraftlinien || show_normalkraftlinien)
}

//--------------------------------------------------------------------------------------------------------
function zv_spielen_umschalten() {
    //----------------------------------------------------------------------------------------------------
    const z = zv_erg
    if (zv_spielt || !z) { zv_spielt = false; zv_knopf_aktualisieren(); return }
    if (!zv_zustand_sichtbar()) verformungen_einschalten()       // sonst bewegt sich in der Grafik nichts
    if (zv_zeit.i >= z.t.length - 1) zv_zeit.i = 0
    zv_spielt = true
    zv_spiel_erg = z
    zv_basis_setzen()
    zv_knopf_aktualisieren()
    zv_zeit_anzeigen()
    requestAnimationFrame(zv_bild)
}

//--------------------------------------------------------------------------------------------------------
function zv_bild(jetzt: number) {
    //----------------------------------------------------------------------------------------------------
    if (!zv_spielt) return
    const z = zv_erg
    if (!z || z !== zv_spiel_erg || !zv_box()) { zv_spielt = false; zv_knopf_aktualisieren(); return }
    const nt = z.t.length
    let i = zv_index_zu_zeit(zv_anim_tstart + Math.max(0.0, jetzt - zv_anim_t0) / 1000.0 * zv_tempo)
    if (i >= nt - 1) { i = nt - 1; zv_spielt = false }
    if (i !== zv_zeit.i) { zv_zeit.i = i; zv_zeit_anzeigen() }
    if (zv_spielt) requestAnimationFrame(zv_bild)
    else zv_knopf_aktualisieren()
}

//--------------------------------------------------------------------------------------------------------
function zv_knopf_aktualisieren() {
    //----------------------------------------------------------------------------------------------------
    const knopf = zv_box()?.querySelector('.zv_spielen')
    if (knopf) knopf.textContent = zv_spielt ? '⏸' : '▶'
}

//--------------------------------------------------------------------------------------------------------
function kurve_box_platzieren(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Breite (höchstens so breit wie die Grafik) und Lage des Kastens setzen. Die Lage wird relativ zum freien
    // Platz gespeichert (0 = links/oben, 1 = rechts/unten), damit der Kasten nach dem Drehen des Geräts wieder an
    // der entsprechenden Stelle steht und nicht am Rand hängen bleibt, an den ihn eine kurzzeitig kleine Grafik
    // geschoben hat. Ohne Verschieben bleibt er unten rechts (CSS).
    const parent = box.parentElement
    if (!parent) return
    if (kurve_minimiert) box.style.width = ''
    else if (kurve_groesse.b > 0) box.style.width = Math.min(kurve_groesse.b, parent.clientWidth) + 'px'
    if (!kurve_lage) {
        box.style.left = ''; box.style.top = ''; box.style.right = ''; box.style.bottom = ''
        return
    }
    const maxL = Math.max(0, parent.clientWidth - box.offsetWidth)
    const maxT = Math.max(0, parent.clientHeight - box.offsetHeight)
    box.style.left = Math.round(kurve_lage.fx * maxL) + 'px'
    box.style.top = Math.round(kurve_lage.fy * maxT) + 'px'
    box.style.right = 'auto'; box.style.bottom = 'auto'
}

//--------------------------------------------------------------------------------------------------------
function kurve_lage_merken(box: HTMLDivElement, l: number, t: number) {
    //----------------------------------------------------------------------------------------------------
    // Lage left/top in px als relative Lage speichern (begrenzt auf die Grafik) und setzen
    const parent = box.parentElement
    if (!parent) return
    const maxL = Math.max(0, parent.clientWidth - box.offsetWidth)
    const maxT = Math.max(0, parent.clientHeight - box.offsetHeight)
    kurve_lage = {
        fx: maxL > 0 ? Math.min(Math.max(0, l), maxL) / maxL : 0,
        fy: maxT > 0 ? Math.min(Math.max(0, t), maxT) / maxT : 0
    }
    kurve_box_platzieren(box)
}

//--------------------------------------------------------------------------------------------------------
function kurve_box_links_oben(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Lage von bottom/right auf left/top umstellen (vor dem Ziehen oder Vergrößern)
    const parent = box.parentElement!
    const rb = box.getBoundingClientRect(), rp = parent.getBoundingClientRect()
    box.style.left = (rb.left - rp.left) + 'px'; box.style.top = (rb.top - rp.top) + 'px'
    box.style.right = 'auto'; box.style.bottom = 'auto'
}

//--------------------------------------------------------------------------------------------------------
function kurve_box_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Ziehen am ganzen Kasten außer Kurve und Ecke (Kopfzeile und Text), Größe ändern an der Ecke unten rechts
    // (Maus, Stift und Finger). Der Kasten selbst bleibt beim Neuzeichnen erhalten: Ziehen nur einmal anbinden.
    if (!box.dataset.ziehen) {
        box.dataset.ziehen = '1'
        let x0 = 0, y0 = 0, l0 = 0, t0 = 0, ziehen = false
        box.addEventListener('pointerdown', (ev) => {
            const ziel = ev.target as HTMLElement
            if (ziel.closest('.kurve_bild') || ziel.closest('.kurve_groesse') || ziel.closest('.kurve_steuer') || ziel.closest('.kurve_min')) return
            ev.preventDefault(); ev.stopPropagation()
            kurve_box_links_oben(box)
            l0 = parseFloat(box.style.left); t0 = parseFloat(box.style.top)
            x0 = ev.clientX; y0 = ev.clientY; ziehen = true
            box.setPointerCapture(ev.pointerId)
        })
        box.addEventListener('pointermove', (ev) => {
            if (!ziehen) return
            kurve_lage_merken(box, l0 + ev.clientX - x0, t0 + ev.clientY - y0)
        })
        const ende = (ev: PointerEvent) => {
            if (!ziehen) return
            ziehen = false
            if (box.hasPointerCapture(ev.pointerId)) box.releasePointerCapture(ev.pointerId)
        }
        box.addEventListener('pointerup', ende)
        box.addEventListener('pointercancel', ende)
    }

    const ecke = box.querySelector('.kurve_groesse') as HTMLDivElement | null
    if (ecke) {
        let x0 = 0, y0 = 0, b0 = 0, h0 = 0, aendern = false
        ecke.addEventListener('pointerdown', (ev) => {
            ev.preventDefault(); ev.stopPropagation()
            kurve_box_links_oben(box)
            const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
            b0 = box.offsetWidth; h0 = svg ? Number(svg.getAttribute('height')) : 270
            x0 = ev.clientX; y0 = ev.clientY; aendern = true
            ecke.setPointerCapture(ev.pointerId)
        })
        ecke.addEventListener('pointermove', (ev) => {
            if (!aendern) return
            const parent = box.parentElement!
            const l = parseFloat(box.style.left), t = parseFloat(box.style.top)
            const b = Math.min(Math.max(240, b0 + ev.clientX - x0), parent.clientWidth - l)
            box.style.width = b + 'px'
            const rest = box.offsetHeight - (Number((box.querySelector('.kurve_bild svg') as SVGSVGElement | null)?.getAttribute('height')) || 0)
            const h = Math.min(Math.max(140, h0 + ev.clientY - y0), parent.clientHeight - t - rest)
            kurve_groesse.b = b; kurve_groesse.h = Math.round(h)
            kurve_svg_zeichnen(box)
        })
        const ende = (ev: PointerEvent) => {
            if (!aendern) return
            aendern = false
            if (ecke.hasPointerCapture(ev.pointerId)) ecke.releasePointerCapture(ev.pointerId)
            kurve_lage_merken(box, parseFloat(box.style.left), parseFloat(box.style.top))
        }
        ecke.addEventListener('pointerup', ende)
        ecke.addEventListener('pointercancel', ende)
    }
}

//--------------------------------------------------------------------------------------------------------
function kurve_tooltip_einrichten(box: HTMLDivElement) {
    //----------------------------------------------------------------------------------------------------
    // Werte an den Kurvenpunkten.
    // Maus: Tooltip sofort am Punkt unter dem Zeiger (Fangweite 16 px).
    // Finger und Stift: Schiebe-Cursor. Eine senkrechte Linie steht auf einem Kurvenpunkt; Wischen irgendwo über
    // der Kurve schiebt sie um den Fingerweg entlang der Kurve, nach rechts vorwärts in der Schrittfolge (wie auf
    // einem Touchpad, der Finger muss also nicht auf dem Punkt liegen und kann nachgesetzt werden; bei
    // Hystereseschleifen läuft der Cursor die Schleifen ab). Antippen setzt sie auf den nächsten Punkt. Die
    // Werte stehen über der Kurve (auf Kopf- und Textzeilen), also weder unter dem Finger noch auf der Kurve.
    const svg = box.querySelector('.kurve_bild svg') as SVGSVGElement | null
    const tip = box.querySelector('.kurve_tip') as HTMLDivElement | null
    if (!svg || !tip) return
    const punkte = Array.from(svg.querySelectorAll('.kurvenpunkt')) as SVGCircleElement[]
    if (punkte.length === 0) return
    const px = punkte.map((p) => Number(p.getAttribute('cx')))
    const py = punkte.map((p) => Number(p.getAttribute('cy')))
    // Bogenlänge entlang der Kurve bis zu jedem Punkt (SVG-Pixel)
    const bogen = [0.0]
    for (let i = 1; i < px.length; i++) bogen.push(bogen[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]))
    const lges = bogen[bogen.length - 1]
    let aktiv: SVGCircleElement | null = null
    // Laststufen gespeichert: der gewählte Punkt wird auch in der Grafik gezeigt
    const K_ls = draw_lastfall - 1
    const mit_stufen = !!kurve_ls && !kurve_zv && stufen_anzahl(K_ls) === punkte.length
    const waehlen = (i: number) => { if (mit_stufen && i >= 0) { ls_spielt = false; ls_stufe_setzen(i) } }
    let maus_zieht = false

    const markieren = (p: SVGCircleElement | null) => {
        if (aktiv && aktiv !== p) aktiv.setAttribute('stroke', 'none')
        aktiv = p
        if (p) { p.setAttribute('stroke', 'black'); p.setAttribute('stroke-width', '1.5') }
    }
    const verbergen = () => { tip.style.display = 'none'; markieren(null); linie.style.display = 'none' }
    const tip_text = (p: SVGCircleElement) => { tip.textContent = p.dataset.tip ?? ''; tip.style.display = 'block' }

    // Maus: Tooltip am Punkt
    const zeigen_maus = (ev: PointerEvent): number => {
        let best: SVGCircleElement | null = null, dmin = 16.0, ibest = -1
        punkte.forEach((p, i) => {
            const r = p.getBoundingClientRect()
            const d = Math.hypot(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2))
            if (d < dmin) { dmin = d; best = p; ibest = i }
        })
        markieren(best)
        if (!best) { tip.style.display = 'none'; return -1 }
        const bp: SVGCircleElement = best
        tip_text(bp)
        const rb = box.getBoundingClientRect(), rp = bp.getBoundingClientRect()
        let x = rp.left + rp.width / 2 - rb.left + 10, y = rp.top - rb.top - tip.offsetHeight - 6
        if (x + tip.offsetWidth > box.clientWidth) x = Math.max(0, rp.left - rb.left - tip.offsetWidth - 6)
        if (y < 0) y = rp.bottom - rb.top + 6
        tip.style.left = x + 'px'; tip.style.top = y + 'px'
        return ibest
    }

    // Finger/Stift: Schiebe-Cursor
    const H = Number(svg.getAttribute('height'))
    const linie = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    linie.setAttribute('y1', '28'); linie.setAttribute('y2', String(H - 40))      // Kurvenbereich wie in kurve_svg()
    linie.setAttribute('stroke', '#d02020'); linie.setAttribute('stroke-width', '1')
    linie.style.display = 'none'
    svg.insertBefore(linie, svg.firstChild)
    let pc = mit_stufen ? bogen[Math.min(stufe_gezeigt(K_ls), bogen.length - 1)] : lges   // Cursor als Bogenlänge, anfangs an der gezeigten Stufe
    let x_start = 0, pc_start = 0, weg = 0, finger = false

    const cursor_setzen = () => {
        pc = Math.min(Math.max(pc, 0.0), lges)
        let best = 0
        for (let i = 1; i < px.length; i++) if (Math.abs(bogen[i] - pc) < Math.abs(bogen[best] - pc)) best = i
        const p = punkte[best]
        markieren(p)
        waehlen(best)
        linie.setAttribute('x1', String(px[best])); linie.setAttribute('x2', String(px[best]))
        linie.style.display = ''
        tip_text(p)
        const rb = box.getBoundingClientRect(), rs = svg.getBoundingClientRect(), rp = p.getBoundingClientRect()
        let x = rp.left + rp.width / 2 - rb.left - tip.offsetWidth / 2
        x = Math.min(Math.max(0, x), box.clientWidth - tip.offsetWidth)
        // über der Kurve; wenn dort kein Platz mehr im Fenster ist, unter der Kurve
        const y = rs.top - tip.offsetHeight - 2 >= 0 ? rs.top - rb.top - tip.offsetHeight - 2 : rs.bottom - rb.top + 2
        tip.style.left = x + 'px'; tip.style.top = y + 'px'
    }
    const naechster = (client_x: number, client_y: number) => {
        // Bogenlänge des Punkts, der dem Finger am nächsten liegt (Antippen)
        let best = 0, dmin = Infinity
        punkte.forEach((p, i) => {
            const r = p.getBoundingClientRect()
            const d = Math.hypot(client_x - (r.left + r.width / 2), client_y - (r.top + r.height / 2))
            if (d < dmin) { dmin = d; best = i }
        })
        return bogen[best]
    }

    svg.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'mouse') {
            const i = zeigen_maus(ev)
            if (mit_stufen) { ev.preventDefault(); ev.stopPropagation(); maus_zieht = true; waehlen(i) }
            return
        }
        ev.preventDefault(); ev.stopPropagation()
        finger = true; x_start = ev.clientX; pc_start = pc; weg = 0
        svg.setPointerCapture(ev.pointerId)
        cursor_setzen()
    })
    svg.addEventListener('pointermove', (ev) => {
        if (ev.pointerType === 'mouse') {
            const i = zeigen_maus(ev)
            if (maus_zieht && (ev.buttons & 1)) waehlen(i); else maus_zieht = false
            return
        }
        if (!finger) return
        weg = Math.max(weg, Math.abs(ev.clientX - x_start))
        pc = pc_start + (ev.clientX - x_start)
        cursor_setzen()
    })
    const finger_ende = (ev: PointerEvent) => {
        if (!finger) return
        finger = false
        if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId)
        if (ev.type === 'pointerup' && weg < 6) { pc = naechster(ev.clientX, ev.clientY); cursor_setzen() }   // angetippt
    }
    svg.addEventListener('pointerup', finger_ende)
    svg.addEventListener('pointercancel', finger_ende)
    svg.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') verbergen() })
}

//--------------------------------------------------------------------------------------------------------
function draw_kurve_grafik() {
    //----------------------------------------------------------------------------------------------------
    show_kurve = !show_kurve
    kurve_grafik_aktualisieren()
}

export function set_artboard_hoehe() {
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;
    const artboard = shadow.getElementById('artboard') as HTMLDivElement | null;
    const tab = shadow.getElementById('id_panel_grafik');
    if (!artboard || !tab) return;
    const pad = body_padding_vertikal();
    let h: number;
    if (fullscreen) {
        h = document.documentElement.clientHeight - 4 - pad.oben - pad.unten;
    } else {
        h = document.documentElement.clientHeight - tab.getBoundingClientRect().bottom - 8 - pad.unten;
    }
    artboard.style.minHeight = Math.max(h, 100) + 'px';
    kurve_box_anpassen();
}

//--------------------------------------------------------------------------------------------------------
export function drawsystem(svg_id = 'artboard') {

    if (svg_id === 'artboard' && !zv_nur_bild) set_artboard_hoehe();
    if (two === null) return;
    if (svg_id === 'artboard' && !zv_nur_bild) kurve_grafik_aktualisieren();
    if (svg_id === 'artboard' && !grafik_hat_inhalt) return;

    let show_selection = true;
    if (svg_id != 'artboard') show_selection = false;  // nur System für pdf-Ausgabe erzeugen

    let height = 0

    if (two) two.clear();
    hover_markierung = null;   // two.clear() hat sie entfernt
    cursorSchnitt = null;
    hover_stab = -1;

    werte.length = 0
    index_werte = 0
    if (svg_id === 'artboard') anim_linien = []


    //     // let parent = two.renderer.domElement.parentElement
    //     // console.log("Parent ", parent)

    //     //two.bind('update')
    //     //        let parent = two.renderer.domElement.parentelement;
    //     //console.log("Parent ", parent)
    //     //if (parent) parent.removeChild(two.renderer.domElement);

    //     // domElement.removeEventListener('wheel', wheel, { passive: false });
    //     // domElement.removeEventListener('mousedown', mousedown, false);
    //     // domElement.removeEventListener('mouseup', mousemove, false);

    //     //console.log('domElement',domElement)
    //     // domElement.removeEventListener('touchstart', touchstart, { passive: false });
    //     // domElement.removeEventListener('touchmove', touchmove, { passive: false });
    //     // domElement.removeEventListener('touchend', touchend, { passive: false });
    //     //domElement.removeEventListener();

    //     // domElement.removeEventListener('pointerdown', touchdownHandler, false);  // , false
    //     // domElement.removeEventListener('pointerup', touchupHandler, false);
    //     // domElement.removeEventListener('pointermove', touchmoveHandler, false);

    // // const tab_group = document.getElementById('container') as any;
    // // tab_group.hidden=true

    // // for (let i = 0; i < two.scene.children.length; i++) {
    // //     let child = two.scene.children[i];
    // //     two.scene.remove(child);
    // //     Two.Utils.dispose(child);
    // // }

    if (!zv_nur_bild) console.log("__________________________________  G R A F I K  ___________")


    // Einflusslinie: „Beschriftung“ zeigt Ordinaten und Stabnummern, nicht die Element- und Knotennummern
    let onlyLabels = !((einflusslinien && flag_eingabe !== 0) || show_spannungen || show_normalkraftlinien || show_querkraftlinien || show_momentenlinien || show_schiefstellung || show_eigenformen || show_verformungen || show_stabvorverformung || show_dyn_eigenformen || show_bodenpressung);


    //     // let parent = two.renderer.domElement.parentElement
    //     // console.log("Parent ", parent)

    //     //two.bind('update')
    //     //        let parent = two.renderer.domElement.parentelement;
    //     //console.log("Parent ", parent)
    //     //if (parent) parent.removeChild(two.renderer.domElement);


    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        if (!zv_nur_bild) {
            console.log("id_sl_tab_group", shadow.getElementById("id_sl_tab_group")!.getBoundingClientRect().top)
            console.log("id_sl_tab_group", shadow.getElementById("id_sl_tab_group")!.getBoundingClientRect().height)
            console.log("id_panel_grafik", shadow.getElementById("id_panel_grafik")!.getBoundingClientRect().top)
            console.log("id_panel_grafik", shadow.getElementById("id_panel_grafik")!.getBoundingClientRect().height)
            console.log("id_panel_grafik", shadow.getElementById("id_panel_grafik")!.getBoundingClientRect().bottom)
            console.log("id_tab-grafik", shadow.getElementById("id_tab-grafik")!.getBoundingClientRect().top)
            console.log("id_tab-grafik", shadow.getElementById("id_tab-grafik")!.getBoundingClientRect().height)
            console.log("clientheight", document.documentElement.clientHeight)
        }

        let ele = shadow.getElementById("id_grafik") as any
        if (fullscreen) {
            grafik_top = 0
            ele.style.position = 'absolute'
            ele.style.zIndex = '200'   // über der fixierten Tab-Leiste (z-index 100)
            ele.style.inset = '0'      // ganzer Bildschirm, auch vor dem ersten Rechnen (leere Grafik hätte sonst Breite 0)
            height = document.documentElement.clientHeight - 4 - body_padding_vertikal().oben - body_padding_vertikal().unten;
        } else {
            grafik_top = shadow.getElementById("id_panel_grafik")!.getBoundingClientRect().bottom;
            if (!zv_nur_bild) console.log("grafik_top", grafik_top)
            height = document.documentElement.clientHeight - grafik_top - 8 - body_padding_vertikal().unten //- 17 //- el?.getBoundingClientRect()?.height;
            if (!zv_nur_bild) console.log("height", height)
        }
    }

    let breite = 1500
    let hoehe = 1500
    if (two) {
        if (show_selection) {

            two.width = document.documentElement.clientWidth;
            two.height = height
            breite = two.width;
            hoehe = two.height;

        } else {
            two.width = breite = 1500;
            two.height = hoehe = 1500;
        }
    }

    view_diagonale = Math.sqrt(breite * breite + hoehe * hoehe)

    show_lasten_temp = show_lasten;    // Bei Schnittgrößen werden Lasten temporär nicht gezeichnet


    //console.log("MAX", slmax, xmin, xmax, zmin, zmax)


    // xminw = xmin * (1 + wheel_factor) / 2. + xmax * (1. - wheel_factor) / 2.
    // xmaxw = xmin * (1 - wheel_factor) / 2. + xmax * (1. + wheel_factor) / 2.
    // zminw = zmin * (1 + wheel_factor) / 2. + zmax * (1. - wheel_factor) / 2.
    // zmaxw = zmin * (1 - wheel_factor) / 2. + zmax * (1. + wheel_factor) / 2.

    if (tr === undefined) {

        let dx = xmax - xmin;
        let dz = zmax - zmin;

        xmin0 = xmin - 0.2 * dx;
        xmax0 = xmax + 0.2 * dx;
        zmin0 = zmin - 0.2 * dz;
        zmax0 = zmax + 0.2 * dz;

        xminw = xmin0
        xmaxw = xmax0
        zminw = zmin0
        zmaxw = zmax0
    } else {

        // get word koordinate of Center

        //console.log("centerX,centerY", centerX, centerY, mouseDx, mouseDz)

        let dx = xmax - xmin
        let dz = zmax - zmin

        xmin0 = xmin - 0.2 * dx - centerX;
        xmax0 = xmax + 0.2 * dx - centerX;
        zmin0 = zmin - 0.2 * dz - centerY;
        zmax0 = zmax + 0.2 * dz - centerY;

        //console.log("======= dx,dz", mouseDx, mouseDz, dx, dz)


        // xmint = xmin * (1 + wheel_factor) / 2. + xmax * (1. - wheel_factor) / 2.
        // xmaxt = xmin * (1 - wheel_factor) / 2. + xmax * (1. + wheel_factor) / 2.
        // zmint = zmin * (1 + wheel_factor) / 2. + zmax * (1. - wheel_factor) / 2.
        // zmaxt = zmin * (1 - wheel_factor) / 2. + zmax * (1. + wheel_factor) / 2.

        // xmint = xmin0 - dx * wheel_factor / 2.
        // xmaxt = xmax0 + dx * wheel_factor / 2.
        // zmint = zmin0 - dz * wheel_factor / 2.
        // zmaxt = zmax0 + dz * wheel_factor / 2.

        xmint = xmin0 - deltaXY / 2.
        xmaxt = xmax0 + deltaXY / 2.
        zmint = zmin0 - deltaXY / 2.
        zmaxt = zmax0 + deltaXY / 2.

        //console.log("xmint", wheel_factor, xmint, xmaxt, zmint, zmaxt, mouse_DownWX,  mouse_DownWY,ddx,ddz)


        dx = 0; dz = 0
        xminw = xmint - dx
        xmaxw = xmaxt - dx
        zminw = zmint - dz
        zmaxw = zmaxt - dz
        //console.log("xminw", xminw, xmaxw, zminw, zmaxw)

    }


    if (tr === undefined) {
        console.log("in undefined")
        tr = new CTrans(xminw, zminw, xmaxw, zmaxw, breite, hoehe)
    } else {
        tr.init(xminw, zminw, xmaxw, zmaxw, breite, hoehe);

    }

    let x1: number, x2: number, z1: number, z2: number

    // Dynamik mit Zeitverlauf: Verformungen, Zustandslinien und Lagerkräfte zum gewählten Zeitpunkt
    const zv_aktiv = zv_zustand_aktiv() && show_selection
    const zv_sichtbar = zv_aktiv && zv_zustand_sichtbar()
    const zv_versatz = zv_sichtbar && zv_absolut ? zv_bodenversatz() : null
    // multimodales Antwortspektrum (ohne Zeitverlauf): Hüllkurven stat ± E statt der Zustandslinien
    const as_aktiv = draw_as && !zv_aktiv && as_huelle_vorhanden() && show_selection && flag_eingabe !== 0

    //                              B o d e n p r e s s u n g     B o d e n p r e s s u n g     B o d e n p r e s s u n g

    if (show_bodenpressung && show_selection && !einflusslinien && (flag_eingabe != 0)) {
        draw_bodenpressung();
    }


    //                              Verformungen   Verformungen   Verformungen   Verformungen

    if (show_verformungen && show_selection && (flag_eingabe != 0) && !zv_aktiv) {

        let xx1, xx2, zz1, zz2, xp1, xp2, zp1, zp2
        let dx: number, x: number
        let uG: number, wG: number
        let nLoop = 1, lf_index = 0
        let maxU = 0.0, x_max = 0.0, z_max = 0.0, dispG: number
        let xmem = 0.0, zmem = 0.0

        let iLastfall = draw_lastfall
        let scalefactor = 0


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastfall <= nlastfaelle) {
                lf_index = iLastfall - 1
                if (maxValue_lf[iLastfall - 1].disp != 0.0) scalefactor = 0.1 * slmax / maxValue_lf[iLastfall - 1].disp * 1000.
            } else if (iLastfall <= nlastfaelle + nkombinationen) {
                lf_index = iLastfall - 1
                let ikomb = iLastfall - 1 - nlastfaelle
                scalefactor = 0.1 * slmax / max_disp_kombi[ikomb]
            } else {
                nLoop = nkombinationen
                lf_index = nlastfaelle
                scalefactor = 0.1 * slmax / maxdisp_all
            }
        }
        else if (THIIO_flag === 1 || matprop_flag > 0) {
            if (iLastfall <= nkombinationen) {
                lf_index = iLastfall - 1
                if (maxValue_komb[iLastfall - 1].disp != 0.0) scalefactor = 0.1 * slmax / maxValue_komb[iLastfall - 1].disp * 1000.
            } else {
                nLoop = nkombinationen
                lf_index = 0
                scalefactor = 0.05 * slmax / maxdisp_all
            }
        }

        // Bauzustände: nicht eingebaute Stäbe weglassen; Zuwachs der Phase mit eigenem Maßstab
        const bau_k = nLoop === 1 ? bau_ikomb() : -1
        const bau_a = nLoop === 1 ? bau_ausgang() : -1
        if (bau_a >= 0) {
            let umax = 0.0
            for (let ielem = 0; ielem < nelem; ielem++) {
                if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k)) continue
                const n = element[ielem].nTeilungen
                const uu = new Array(n), ww = new Array(n), pp = new Array(n)
                element[ielem].get_elementSchnittgroesse_u_w_phi(uu, ww, pp, lf_index, show_gesamtverformung)
                bau_verformung_abziehen(ielem, lf_index, bau_a, uu, ww, pp, show_gesamtverformung)
                for (let i = 0; i < n; i++) umax = Math.max(umax, Math.hypot(uu[i], ww[i]))
            }
            scalefactor = umax > 0.0 ? 0.1 * slmax / umax : 0.0
        }

        scalefactor *= scaleFactor_panel
        figur_massstab = scalefactor

        // alle Kombinationen bzw. Umhüllende: max/min-Linien der Durchbiegung w (senkrecht zum Stab), die
        // Biegelinien der einzelnen Kombinationen nur mit der Option „Flächen aller Kombinationen“
        const huelle_v = nLoop > 1
        const werte_vorher_v = index_werte

        for (let ielem = 0; ielem < nelem && (!huelle_v || show_alle_flaechen); ielem++) {

            if (!stab[ielem].isActive) continue
            if (!bau_aktiv(ielem, bau_k)) continue

            maxU = 0.0

            const nelTeilungen = element[ielem].nTeilungen
            let uL: number[] = new Array(nelTeilungen)   // L = Verformung lokal
            let wL: number[] = new Array(nelTeilungen)
            let phiL: number[] = new Array(nelTeilungen)

            let umriss_x: number[] = new Array(2 * nelTeilungen)
            let umriss_z: number[] = new Array(2 * nelTeilungen)


            let aL = stab[ielem].aL
            let aR = stab[ielem].aR

            let si = stab[ielem].sinus
            let co = stab[ielem].cosinus


            let xs1 = stab[ielem].x1 + co * aL;
            let zs1 = stab[ielem].z1 + si * aL;
            let xs2 = stab[ielem].x2 - co * aR;
            let zs2 = stab[ielem].z2 - si * aR;

            x1 = Math.round(tr.xPix(xs1));
            z1 = Math.round(tr.zPix(zs1));
            x2 = Math.round(tr.xPix(xs2));
            z2 = Math.round(tr.zPix(zs2));


            dx = element[ielem].sl / nelTeilungen

            for (let loop = 0; loop < nLoop; loop++) {

                if (nLoop > 1 && !bau_aktiv(ielem, bau_zustand_komb[lf_index + loop] ? lf_index + loop : -1)) continue
                if (nLoop > 1 && !in_huelle(lf_index + loop)) continue
                element[ielem].get_elementSchnittgroesse_u_w_phi(uL, wL, phiL, lf_index + loop, show_gesamtverformung);
                bau_verformung_abziehen(ielem, lf_index, bau_a, uL, wL, phiL, show_gesamtverformung)

                const arm_a = starrer_arm(ielem, 0), arm_e = starrer_arm(ielem, 1)
                if (arm_a[0] !== 0.0 || arm_a[1] !== 0.0) {
                    let uS = Array(2), wS = Array(2), phiS = Array(2)
                    element[ielem].get_elementSchnittgroesse_u_w_starr(uS, wS, phiS, lf_index + loop, show_gesamtverformung);
                    bau_starr_abziehen(ielem, lf_index, bau_a, uS, wS, phiS, show_gesamtverformung)
                    starres_ende_global(element[ielem].nod1, 0, uS, wS)

                    let xx1 = xs1 - arm_a[0] + uS[0] * scalefactor
                    let zz1 = zs1 - arm_a[1] + wS[0] * scalefactor
                    xx2 = xs1 + (uS[0] + phiS[0] * arm_a[1]) * scalefactor   // uG
                    zz2 = zs1 + (wS[0] - phiS[0] * arm_a[0]) * scalefactor    // wG
                    let line1 = two.makeLine(tr.xPix(xx1), tr.zPix(zz1), tr.xPix(xx2), tr.zPix(zz2));
                    line1.linewidth = 7;
                    figur_starr?.push([ielem + 1, 1, xx1, zz1, xx2, zz2])
                }

                if (arm_e[0] !== 0.0 || arm_e[1] !== 0.0) {
                    let uS = Array(2), wS = Array(2), phiS = Array(2)
                    element[ielem].get_elementSchnittgroesse_u_w_starr(uS, wS, phiS, lf_index + loop, show_gesamtverformung);
                    bau_starr_abziehen(ielem, lf_index, bau_a, uS, wS, phiS, show_gesamtverformung)
                    starres_ende_global(element[ielem].nod2, 1, uS, wS)
                    let xx1 = xs2 - arm_e[0] + uS[1] * scalefactor
                    let zz1 = zs2 - arm_e[1] + wS[1] * scalefactor

                    xx2 = xs2 + (uS[1] + phiS[1] * arm_e[1]) * scalefactor
                    zz2 = zs2 + (wS[1] - phiS[1] * arm_e[0]) * scalefactor
                    let line1 = two.makeLine(tr.xPix(xx1), tr.zPix(zz1), tr.xPix(xx2), tr.zPix(zz2));
                    line1.linewidth = 7;
                    figur_starr?.push([ielem + 1, 2, xx1, zz1, xx2, zz2])
                }

                versetzung_verbinden(two, ielem, lf_index + loop, uL, wL, scalefactor)

                xx2 = 0.0; zz2 = 0.0
                for (let i = 0; i < nelTeilungen; i++) {

                    // //console.log("wx =", w, element[ielem].w_[iLastfall - 1][i])

                    x = element[ielem].x_[i]

                    uG = element[ielem].cosinus * uL[i] - element[ielem].sinus * wL[i]
                    wG = element[ielem].sinus * uL[i] + element[ielem].cosinus * wL[i]

                    xx1 = xx2; zz1 = zz2;
                    xx2 = xs1 + x * element[ielem].cosinus + uG * scalefactor
                    zz2 = zs1 + x * element[ielem].sinus + wG * scalefactor
                    figur_punkte?.push([ielem + 1, x, xs1 + x * co, zs1 + x * si, xx2, zz2])
                    if (show_umriss) {
                        // Querschnitt um die überhöhte Querschnittsdrehung beta = phiL (im Uhrzeigersinn)
                        // starr drehen. Die linearisierte Form u = ±h·beta·scalefactor, w = ∓h verlängert
                        // den Querschnitt bei großer Überhöhung auf 2h·sqrt(1 + (beta·scalefactor)²), der
                        // Stab wurde dort, wo beta groß ist (zum Auflager hin), scheinbar höher.
                        const phi = phiL[i] * scalefactor
                        const co = element[ielem].cosinus, si = element[ielem].sinus
                        const [ho, hu] = qs_oben_unten(ielem, x)   // Oberseite zso, Unterseite h - zso (Voute: an der Stelle x)
                        const ox = ho * Math.sin(phi)      // lokaler Versatz der Oberkante zur Stabachse
                        const oz = -ho * Math.cos(phi)
                        const ux_ = hu * Math.sin(phi), uz_ = -hu * Math.cos(phi)

                        // Punkt auf der verformten Stabachse (global)
                        const xa = xs1 + x * co + (co * uL[i] - si * wL[i]) * scalefactor
                        const za = zs1 + x * si + (si * uL[i] + co * wL[i]) * scalefactor

                        // oben
                        let xoben2 = xa + co * ox - si * oz
                        let zoben2 = za + si * ox + co * oz

                        umriss_x[i] = xp1 = tr.xPix(xoben2)
                        umriss_z[i] = zp1 = tr.zPix(zoben2)

                        // unten
                        let xunten2 = xa - co * ux_ + si * uz_
                        let zunten2 = za - si * ux_ - co * uz_
                        umriss_x[2 * nelTeilungen - 1 - i] = xp2 = tr.xPix(xunten2)
                        umriss_z[2 * nelTeilungen - 1 - i] = zp2 = tr.zPix(zunten2)

                        // umriss_x[2 * nelTeilungen - 1 - i] = xp2 = tr.xPix(xx2 - phi * h)
                        // umriss_z[2 * nelTeilungen - 1 - i] = zp2 = tr.zPix(zz2 + h)

                        let line1 = two.makeLine(xp1, zp1, xp2, zp2);
                        line1.linewidth = 1;
                    }
                    xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)

                    if (i > 0) {
                        let line = two.makeLine(xx1, zz1, xx2, zz2);
                        line.linewidth = 5;
                    }

                    dispG = Math.sqrt(uG * uG + wG * wG)
                    if (dispG > maxU) {
                        maxU = dispG
                        x_max = xx2
                        z_max = zz2
                        xmem = tr.xPix(xs1 + x * element[ielem].cosinus)
                        zmem = tr.zPix(zs1 + x * element[ielem].sinus)
                    }

                    werte.push(new TWerte())
                    werte[index_werte].x = xx2
                    werte[index_werte].z = zz2
                    werte[index_werte].wert = myFormat(dispG * 1000, 1, 1) + '|' + myFormat(uG * 1000, 1, 1) + '|' + myFormat(wG * 1000, 1, 1) + 'mm'
                    if (einflusslinien) werte[index_werte].wert = 'u = ' + einfluss_verschiebung_text(draw_lastfall - 1, uG) + ', w = ' + einfluss_verschiebung_text(draw_lastfall - 1, wG)
                    index_werte++

                    x = x + dx
                }

                if (show_umriss) {
                    var vertices = [];
                    for (let i = 0; i < 2 * nelTeilungen; i++) {
                        vertices.push(new Two.Anchor(umriss_x[i], umriss_z[i]));
                    }
                    let umriss = two.makePath(vertices);
                    umriss.linewidth = 1;
                    umriss.fill = '#006600'
                    umriss.opacity = opacity
                }

            }

            if (show_labels && maxU > 0.0 && !huelle_v) {

                draw_arrowPix(two, xmem, zmem, x_max, z_max, style_pfeil_pix)

                let str = myFormat(maxU * 1000, 1, 1) + 'mm'
                if (einflusslinien) str = einfluss_verschiebung_text(draw_lastfall - 1, maxU)
                const txt = two.makeText(str, x_max + 5, z_max, style_txt)
                txt.alignment = 'left'
                txt.baseline = 'top'

            }
        }
        if (huelle_v) {
            werte.length = werte_vorher_v
            index_werte = werte_vorher_v
            draw_huelle_sg(two, draw_huelle >= 0 ? (huelle_lfs_gew ?? []) : Array.from({ length: nLoop }, (_, k) => lf_index + k), 'w', 'mm')
        }
    }

    if (flag_eingabe != 0) {

        // Eigenformen

        if (show_eigenformen && show_selection && (maxValue_eigv[draw_lastfall - 1][draw_eigenform - 1] > 0.0)) {

            let xx1, xx2, zz1, zz2
            let dx: number, x: number, eta: number, sl: number, nenner: number
            let Nu: number[] = new Array(2), Nw: number[] = new Array(4)

            let u = 0.0, w = 0.0, uG: number, wG: number
            let edispL: number[] = new Array(6)
            let ikomb = draw_lastfall
            let maxU = 0.0, x_max = 0.0, z_max = 0.0, dispG: number
            let xmem = 0.0, zmem = 0.0


            let scalefactor = 0.1 * slmax / maxValue_eigv[ikomb - 1][draw_eigenform - 1]    //maxValue_komb[iLastfall - 1].disp
            if (maxValue_eigv[ikomb - 1][draw_eigenform - 1] < 0.01) scalefactor = 0.1 * slmax
            scalefactor *= scaleFactor_panel
            figur_massstab = scalefactor

            for (let ielem = 0; ielem < nelem; ielem++) {

                if (!stab[ielem].isActive) continue

                maxU = 0.0

                let si = stab[ielem].sinus
                let co = stab[ielem].cosinus

                const [xs1, zs1] = elastischer_anfang(ielem)

                element[ielem].get_edispL_eigenform(edispL, ikomb, draw_eigenform)
                draw_starre_enden(two, ielem, (ik) => knotenverschiebung(ik, (ieq) => eigenform_container_u[ikomb - 1]._(ieq, draw_eigenform)), scalefactor, 7)

                sl = element[ielem].sl
                dx = sl / nelTeilungen
                eta = element[ielem].eta
                nenner = sl ** 3 + 12 * eta * sl

                x = 0.0; xx2 = 0.0; zz2 = 0.0
                for (let i = 0; i <= nelTeilungen; i++) {
                    if (System === 0) {
                        if (biegestab(stab[ielem].elTyp)) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            Nw[0] = (2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x + sl ** 3 + 12 * eta * sl) / nenner;
                            Nw[1] = -((sl * x ** 3 + (-2 * sl ** 2 - 6 * eta) * x ** 2 + (sl ** 3 + 6 * eta * sl) * x) / nenner);
                            Nw[2] = -((2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x) / nenner);
                            Nw[3] = -((sl * x ** 3 + (6 * eta - sl ** 2) * x ** 2 - 6 * eta * sl * x) / nenner);
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[3]
                            w = Nw[0] * edispL[1] + Nw[1] * edispL[2] + Nw[2] * edispL[4] + Nw[3] * edispL[5];
                            const uw = element[ielem].uw_lokal(edispL, x); if (uw) [u, w] = uw     // Schichtenstab: mit inneren FG
                        } else if (stab[ielem].elTyp > 0 && stab[ielem].elTyp < 4) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                            w = Nu[0] * edispL[1] + Nu[1] * edispL[3]

                        }
                    } else {
                        Nu[0] = (1.0 - x / sl);
                        Nu[1] = x / sl
                        u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                        w = Nu[0] * edispL[1] + Nu[1] * edispL[3]
                    }
                    uG = co * u - si * w
                    wG = si * u + co * w

                    xx1 = xx2; zz1 = zz2;
                    xx2 = xs1 + x * co + uG * scalefactor
                    zz2 = zs1 + x * si + wG * scalefactor
                    figur_punkte?.push([ielem + 1, x, xs1 + x * co, zs1 + x * si, xx2, zz2])
                    xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)

                    if (i > 0) {
                        let line = two.makeLine(xx1, zz1, xx2, zz2);
                        line.linewidth = 5;
                    }

                    dispG = Math.sqrt(uG * uG + wG * wG)

                    if (dispG > maxU) {
                        maxU = dispG
                        x_max = xx2
                        z_max = zz2
                        xmem = tr.xPix(xs1 + x * co)
                        zmem = tr.zPix(zs1 + x * si)
                    }

                    werte.push(new TWerte())     // Wert unter dem Cursor (normierte Knickfigur, ohne Einheit)
                    werte[index_werte].x = xx2
                    werte[index_werte].z = zz2
                    werte[index_werte].wert = myFormat(dispG, 1, 3) + '|' + myFormat(uG, 1, 3) + '|' + myFormat(wG, 1, 3)
                    index_werte++

                    x = x + dx
                }

                if (show_labels && maxU > 0.0) {

                    const pfeil = two.makeArrow(xmem, zmem, x_max, z_max, 10)
                    pfeil.stroke = '#D3D3D3'

                    const str = myFormat(maxU, 1, 2)
                    const txt = two.makeText(str, x_max, z_max, style_txt)
                    txt.alignment = 'left'
                    txt.baseline = 'top'

                }

            }
        }


        // Eigenformen aus Dynamik

        if (show_dyn_eigenformen && show_selection && (maxValue_dyn_eigenform[draw_dyn_eigenform - 1] > 0.0)) {

            let xx1, xx2, zz1, zz2
            let dx: number, x: number, eta: number, sl: number, nenner: number
            let Nu: number[] = new Array(2), Nw: number[] = new Array(4)

            let u = 0.0, w = 0.0, uG: number, wG: number
            let edispL: number[] = new Array(6)
            let maxU = 0.0, x_max = 0.0, z_max = 0.0, dispG: number
            let xmem = 0.0, zmem = 0.0


            let scalefactor = 0.1 * slmax / maxValue_dyn_eigenform[draw_dyn_eigenform - 1]    //maxValue_komb[iLastfall - 1].disp

            scalefactor *= scaleFactor_panel
            figur_massstab = scalefactor

            // animiert: Linien zeichnet anim_bild() auf dem Canvas darüber, hier nur Punkte sammeln (und Hüllkurve)
            const animiert = show_dyn_animate_eigenformen && svg_id === 'artboard'
            let hx1 = 0.0, hz1 = 0.0, hx2 = 0.0, hz2 = 0.0

            for (let ielem = 0; ielem < nelem; ielem++) {

                if (!stab[ielem].isActive || !element[ielem].isActive) continue      // Dynamik: System am Ende der Kette (Stufe 6b)
                if (dyn_el_aus[ielem]) continue      // statisch + Erdbeben: im Bauablauf ausgebaut, fehlt in den Eigenwerten

                maxU = 0.0
                const pkt: number[] = []
                if (animiert) anim_linien.push(pkt)

                x1 = Math.round(tr.xPix(element[ielem].x1));
                z1 = Math.round(tr.zPix(element[ielem].z1));
                x2 = Math.round(tr.xPix(element[ielem].x2));
                z2 = Math.round(tr.zPix(element[ielem].z2));

                const [xs1, zs1] = elastischer_anfang(ielem)

                element[ielem].get_edispL_dyn_eigenform(edispL, draw_dyn_eigenform - 1)
                const nt = element[ielem].teilungen_eigenform?.(draw_dyn_eigenform - 1) ?? nelTeilungen     // Rubin-Stab: mehrere Wellen im Stab
                const verschiebung = (ik: number) => knotenverschiebung(ik, (ieq) => eigenform_dyn[draw_dyn_eigenform - 1][ieq])
                if (animiert) anim_starre_enden(two, ielem, verschiebung, scalefactor)
                else draw_starre_enden(two, ielem, verschiebung, scalefactor, 7)

                dx = element[ielem].sl / nt
                eta = element[ielem].eta
                sl = element[ielem].sl
                nenner = sl ** 3 + 12 * eta * sl

                x = 0.0; xx2 = 0.0; zz2 = 0.0
                for (let i = 0; i <= nt; i++) {
                    if (System === 0) {
                        if (biegestab(stab[ielem].elTyp)) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            Nw[0] = (2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x + sl ** 3 + 12 * eta * sl) / nenner;
                            Nw[1] = -((sl * x ** 3 + (-2 * sl ** 2 - 6 * eta) * x ** 2 + (sl ** 3 + 6 * eta * sl) * x) / nenner);
                            Nw[2] = -((2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x) / nenner);
                            Nw[3] = -((sl * x ** 3 + (6 * eta - sl ** 2) * x ** 2 - 6 * eta * sl * x) / nenner);
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[3]
                            w = Nw[0] * edispL[1] + Nw[1] * edispL[2] + Nw[2] * edispL[4] + Nw[3] * edispL[5];
                            const uw = element[ielem].uw_lokal(edispL, x); if (uw) [u, w] = uw     // Schichtenstab: mit inneren FG
                        } else if (stab[ielem].elTyp > 0 && stab[ielem].elTyp < 4) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                            w = Nu[0] * edispL[1] + Nu[1] * edispL[3]
                        }
                    } else {
                        Nu[0] = (1.0 - x / sl);
                        Nu[1] = x / sl
                        u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                        w = Nu[0] * edispL[1] + Nu[1] * edispL[3]
                    }
                    uG = element[ielem].cosinus * u - element[ielem].sinus * w
                    wG = element[ielem].sinus * u + element[ielem].cosinus * w
                    efg_punkte?.push([ielem + 1, x, u, w])

                    //console.log("x, w", x, uG, wG, tr.xPix(uG * scalefactor), tr.zPix(wG * scalefactor))
                    xx1 = xx2; zz1 = zz2;
                    const xs = xs1 + x * element[ielem].cosinus      // Punkt auf der unverformten Stabachse
                    const zs = zs1 + x * element[ielem].sinus
                    xx2 = xs + uG * scalefactor
                    zz2 = zs + wG * scalefactor
                    figur_punkte?.push([ielem + 1, x, xs, zs, xx2, zz2])
                    xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)
                    const x0 = tr.xPix(xs)
                    const z0 = tr.zPix(zs)
                    if (animiert) {
                        pkt.push(x0, z0, xx2 - x0, zz2 - z0)
                        if (show_dyn_huellkurve) {          // beide Extremlagen dünn gestrichelt
                            const ux = xx2 - x0, uz = zz2 - z0
                            if (i > 0) {
                                for (const [a1, b1, a2, b2] of [[hx1, hz1, x0 + ux, z0 + uz], [hx2, hz2, x0 - ux, z0 - uz]]) {
                                    const l = two.makeLine(a1, b1, a2, b2)
                                    l.stroke = '#888888'; l.linewidth = 1.5; l.dashes = [6, 4]
                                }
                            }
                            hx1 = x0 + ux; hz1 = z0 + uz; hx2 = x0 - ux; hz2 = z0 - uz
                        }
                    } else if (i > 0) {
                        let line = two.makeLine(xx1, zz1, xx2, zz2);
                        line.linewidth = 5;
                    }

                    dispG = Math.sqrt(uG * uG + wG * wG)

                    if (dispG > maxU) {
                        maxU = dispG
                        x_max = xx2
                        z_max = zz2
                        xmem = x0
                        zmem = z0
                    }

                    x = x + dx
                }

                if (show_labels && maxU > 0.0) {

                    const pfeil = two.makeArrow(xmem, zmem, x_max, z_max, 10)
                    pfeil.stroke = '#D3D3D3'

                    const str = myFormat(maxU, 1, 2)
                    const txt = two.makeText(str, x_max, z_max, style_txt)
                    txt.alignment = 'left'
                    txt.baseline = 'top'

                }

            }
        }


        // Schiefstellung

        if (show_schiefstellung && show_selection && (maxValue_u0[draw_lastfall - 1].u0 > 0.0)) {

            let xx1, xx2, zz1, zz2
            let dx: number, x: number, eta: number, sl: number, nenner: number
            let Nu: number[] = new Array(2), Nw: number[] = new Array(4)

            let u = 0.0, w = 0.0, uG: number, wG: number
            let edispL: number[] = new Array(6)
            let ikomb = draw_lastfall
            let maxU = 0.0, x_max = 0.0, z_max = 0.0, dispG: number
            let xmem = 0.0, zmem = 0.0

            let scalefactor = 0.1 * slmax / maxValue_u0[ikomb - 1].u0

            scalefactor *= scaleFactor_panel
            figur_massstab = scalefactor

            for (let ielem = 0; ielem < nelem; ielem++) {

                if (!stab[ielem].isActive) continue

                maxU = 0.0

                let si = stab[ielem].sinus
                let co = stab[ielem].cosinus

                const [xs1, zs1] = elastischer_anfang(ielem)

                element[ielem].get_edispL_schiefstellung(edispL, ikomb - 1)
                draw_starre_enden(two, ielem, (ik) => knotenverschiebung(ik, (ieq) => u0_komb[ieq][ikomb - 1]), scalefactor, 7)

                dx = element[ielem].sl / nelTeilungen
                eta = element[ielem].eta
                sl = element[ielem].sl
                nenner = sl ** 3 + 12 * eta * sl

                x = 0.0; xx2 = 0.0; zz2 = 0.0
                for (let i = 0; i <= nelTeilungen; i++) {
                    if (System === 0) {
                        if (biegestab(stab[ielem].elTyp)) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            Nw[0] = (2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x + sl ** 3 + 12 * eta * sl) / nenner;
                            Nw[1] = -((sl * x ** 3 + (-2 * sl ** 2 - 6 * eta) * x ** 2 + (sl ** 3 + 6 * eta * sl) * x) / nenner);
                            Nw[2] = -((2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x) / nenner);
                            Nw[3] = -((sl * x ** 3 + (6 * eta - sl ** 2) * x ** 2 - 6 * eta * sl * x) / nenner);
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[3]
                            w = Nw[0] * edispL[1] + Nw[1] * edispL[2] + Nw[2] * edispL[4] + Nw[3] * edispL[5];
                            const uw = element[ielem].uw_lokal(edispL, x); if (uw) [u, w] = uw     // Rubin-Stab: Knickfigur
                        } else if (stab[ielem].elTyp > 0 && stab[ielem].elTyp < 4) {
                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                            w = Nu[0] * edispL[1] + Nu[1] * edispL[3]

                        }
                    } else {
                        Nu[0] = (1.0 - x / sl);
                        Nu[1] = x / sl
                        u = Nu[0] * edispL[0] + Nu[1] * edispL[2]
                        w = Nu[0] * edispL[1] + Nu[1] * edispL[3]
                    }
                    uG = element[ielem].cosinus * u - element[ielem].sinus * w
                    wG = element[ielem].sinus * u + element[ielem].cosinus * w


                    //console.log("x, w", x, uG, wG, tr.xPix(uG * scalefactor), tr.zPix(wG * scalefactor))
                    xx1 = xx2; zz1 = zz2;
                    xx2 = xs1 + x * element[ielem].cosinus + uG * scalefactor
                    zz2 = zs1 + x * element[ielem].sinus + wG * scalefactor
                    figur_punkte?.push([ielem + 1, x, xs1 + x * co, zs1 + x * si, xx2, zz2])
                    xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)
                    if (i > 0) {
                        let line = two.makeLine(xx1, zz1, xx2, zz2);
                        line.linewidth = 5;
                    }

                    dispG = Math.sqrt(uG * uG + wG * wG)

                    if (dispG > maxU) {
                        maxU = dispG
                        x_max = xx2
                        z_max = zz2
                        xmem = tr.xPix(xs1 + x * element[ielem].cosinus)
                        zmem = tr.zPix(zs1 + x * element[ielem].sinus)

                    }

                    werte.push(new TWerte())     // Wert unter dem Cursor (Schiefstellung)
                    werte[index_werte].x = xx2
                    werte[index_werte].z = zz2
                    werte[index_werte].wert = myFormat(dispG * 1000, 1, 1) + '|' + myFormat(uG * 1000, 1, 1) + '|' + myFormat(wG * 1000, 1, 1) + 'mm'
                    index_werte++

                    x = x + dx
                }

                if (show_labels && maxU > 0.0) {

                    const pfeil = two.makeArrow(xmem, zmem, x_max, z_max, 10)
                    pfeil.stroke = '#D3D3D3'

                    const str = myFormat(maxU * 1000, 1, 1) + 'mm'
                    const txt = two.makeText(str, x_max, z_max, style_txt)
                    txt.alignment = 'left'
                    txt.baseline = 'top'

                }

            }
        }
    }

    // Stabvorverformung

    if (show_stabvorverformung && show_selection) {

        draw_stabvorverformung(two);

    }

    if (flag_eingabe != 0) {
        // -----------------------------------------------------------------
        // Zustandslinien   Zustandslinien   Zustandslinien   Zustandslinien
        // -----------------------------------------------------------------

        if (show_selection && !zv_aktiv && !as_aktiv && !einflusslinien) {
            if (show_momentenlinien || show_querkraftlinien || show_normalkraftlinien) {

                show_lasten_temp = false

                let xx1: number, zz1: number, xx2: number, zz2: number
                let dx: number, x: number, sgArea = 0.0
                let sgL: number, sgR: number, xL: number, index_sg = 0, max_all = 0.0
                let aL: number, aR: number
                let x3 = 0.0, x4 = 0.0, z3 = 0.0, z4 = 0.0

                let iLastfall = draw_lastfall
                let scalefactor = 0
                let x_max = 0.0, z_max = 0.0, x_min = 0.0, z_min = 0.0
                let x0_min = 0.0, z0_min = 0.0, xn_min = 0.0, zn_min = 0.0, x0_max = 0.0, z0_max = 0.0, xn_max = 0.0, zn_max = 0.0

                let nLoop = 1, lf_index = 0

                let unit: string
                if (unit_force === '') {
                    unit = ''
                } else {
                    if (einheit_kraft === 'kN') {
                        if (show_momentenlinien) unit = 'kNm';
                        else unit = 'kN';
                    } else {
                        if (show_momentenlinien) unit = 'Nm';
                        else unit = 'N';
                    }
                }

                if (show_momentenlinien) { index_sg = 0; max_all = maxM_all; }
                else if (show_querkraftlinien) { index_sg = 1; max_all = maxV_all; }
                else if (show_normalkraftlinien) { index_sg = 2; max_all = maxN_all; }

                if (THIIO_flag === 0 && matprop_flag === 0) {
                    if (iLastfall <= nlastfaelle) {
                        lf_index = iLastfall - 1
                        if (show_momentenlinien) scalefactor = 0.05 * slmax / maxValue_lf[lf_index].My;
                        else if (show_querkraftlinien) scalefactor = 0.05 * slmax / maxValue_lf[lf_index].Vz;
                        else if (show_normalkraftlinien) scalefactor = 0.05 * slmax / maxValue_lf[lf_index].N;
                    } else if (iLastfall <= nlastfaelle + nkombinationen) {
                        lf_index = iLastfall - 1
                        let ikomb = iLastfall - 1 - nlastfaelle
                        scalefactor = 0.05 * slmax / max_S_kombi[index_sg][ikomb]

                    } else {
                        nLoop = nkombinationen
                        lf_index = nlastfaelle
                        scalefactor = 0.05 * slmax / max_all
                    }
                }
                else if (THIIO_flag === 1 || matprop_flag > 0) {
                    if (iLastfall <= nkombinationen) {
                        lf_index = iLastfall - 1
                        if (show_momentenlinien) scalefactor = 0.05 * slmax / maxValue_komb[lf_index].My;
                        else if (show_querkraftlinien) scalefactor = 0.05 * slmax / maxValue_komb[lf_index].Vz;
                        else if (show_normalkraftlinien) scalefactor = 0.05 * slmax / maxValue_komb[lf_index].N;
                    } else {
                        nLoop = nkombinationen
                        lf_index = 0
                        scalefactor = 0.05 * slmax / max_all
                    }
                }

                // alle Kombinationen bzw. Umhüllende: max/min-Linien statt der einzelnen Zustandslinien
                // (wahlweise darunter die Zustandsflächen aller Kombinationen im selben Maßstab, ohne deren Beschriftung)
                const huelle = nLoop > 1
                const huelle_lfs_z = draw_huelle >= 0 ? (huelle_lfs_gew ?? []) : Array.from({ length: nLoop }, (_, k) => lf_index + k)
                const huelle_g = show_momentenlinien ? 'M' : (show_querkraftlinien ? 'V' : 'N')
                const huelle_unit = unit_force === '' ? '' : (show_momentenlinien ? unit_moment_grafik : unit_force_grafik)
                const huelle_sf = huelle ? draw_huelle_sg(two, huelle_lfs_z, huelle_g, huelle_unit, true) : 0.0
                const werte_vorher = index_werte

                // Bauzustände: nicht eingebaute Stäbe weglassen, Zuwachs der Phase mit eigenem Maßstab
                const bau_k = nLoop === 1 ? bau_ikomb() : -1
                const bau_a = nLoop === 1 ? bau_ausgang() : -1
                const bau_im_loop = (ielem: number, loop: number) => nLoop === 1 ? bau_aktiv(ielem, bau_k)
                    : bau_aktiv(ielem, bau_zustand_komb[lf_index + loop] ? lf_index + loop : -1) && in_huelle(lf_index + loop)
                if (bau_a >= 0) {
                    const g = show_momentenlinien ? 'M' : (show_querkraftlinien ? 'V' : 'N')
                    let smax = 0.0
                    for (let ielem = 0; ielem < nelem; ielem++) {
                        if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k)) continue
                        for (const r of bau_sg_zeilen(ielem, lf_index, bau_a, show_gleichgewichtSG, true)) smax = Math.max(smax, Math.abs(r[g]))
                    }
                    scalefactor = smax > 0.0 ? 0.05 * slmax / smax : Infinity
                }

                // Werte an starren Enden gehen nicht in die Maximalwerte der Elemente ein; sind sie größer
                // (z. B. elastischer Teil ohne Schnittgrößen), sonst würde gar nichts gezeichnet
                {
                    const art_sg = show_momentenlinien ? 0 : (show_querkraftlinien ? 1 : 2)
                    let max_starr = 0.0
                    for (let ielem = 0; ielem < nelem; ielem++) {
                        if (!stab[ielem].isActive) continue
                        for (let loop = 0; loop < nLoop; loop++) {
                            if (!bau_im_loop(ielem, loop)) continue
                            const w = bau_sg_starr(ielem, lf_index + loop, art_sg, bau_a)
                            if (w) max_starr = Math.max(max_starr, Math.abs(w[0]), Math.abs(w[1]), Math.abs(w[2]), Math.abs(w[3]))
                        }
                    }
                    const max_elemente = (scalefactor > 0.0 && isFinite(scalefactor)) ? 0.05 * slmax / scalefactor : 0.0
                    if (max_starr > max_elemente) scalefactor = 0.05 * slmax / max_starr
                }

                scalefactor *= scaleFactor_panel
                if (huelle) scalefactor = huelle_sf > 0.0 ? huelle_sf : Infinity

                for (let ielem = 0; ielem < nelem && (!huelle || show_alle_flaechen); ielem++) {

                    if (!stab[ielem].isActive) continue
                    if (nLoop === 1 && !bau_aktiv(ielem, bau_k)) continue

                    if (scalefactor === Infinity || scalefactor > 1.e10) break;

                    const sg_starr = bau_sg_starr(ielem, lf_index, show_momentenlinien ? 0 : (show_querkraftlinien ? 1 : 2), bau_a)
                    let sg: number[] = []
                    let xs: number[] = []                 // Stellen: Stützstellen und eingefügte Extremstellen
                    let nelTeilungen = 0
                    const g_sg = show_momentenlinien ? 'M' : (show_querkraftlinien ? 'V' : 'N')
                    const extremLabels: { x: number, z: number, wert: number }[] = []


                    aL = stab[ielem].aL
                    aR = stab[ielem].aR

                    let si = stab[ielem].sinus
                    let co = stab[ielem].cosinus


                    let xs1 = stab[ielem].x1 + co * aL;
                    let zs1 = stab[ielem].z1 + si * aL;
                    let xs2 = stab[ielem].x2 - co * aR;
                    let zs2 = stab[ielem].z2 - si * aR;

                    x1 = Math.round(tr.xPix(xs1));
                    z1 = Math.round(tr.zPix(zs1));
                    x2 = Math.round(tr.xPix(xs2));
                    z2 = Math.round(tr.zPix(zs2));


                    let maxValuePos = -1e+30
                    let maxValueNeg = 1e+30
                    let valueLeftPos = -1e+30
                    let valueRightPos = -1e+30
                    let valueLeftNeg = 1e+30
                    let valueRightNeg = 1e+30

                    let foundPos = false
                    let foundNeg = false

                    for (let loop = 0; loop < nLoop; loop++) {

                        if (!bau_im_loop(ielem, loop)) continue
                        const zeilen = bau_sg_zeilen(ielem, lf_index + loop, bau_a, show_gleichgewichtSG, !(THIIO_flag === 0 && matprop_flag === 0))
                        nelTeilungen = zeilen.length
                        xs = zeilen.map(z => z.x)
                        sg = zeilen.map(z => z[g_sg])


                        const w_starr = (loop === 0) ? sg_starr : bau_sg_starr(ielem, lf_index + loop, show_momentenlinien ? 0 : (show_querkraftlinien ? 1 : 2), bau_a)

                        if (aL > 0.0 && w_starr) {
                            // Linie vom Knoten über den starren Bereich bis zum Anfang des elastischen Teils
                            const wert = w_starr[0]
                            let xx0 = tr.xPix(stab[ielem].x1)
                            let zz0 = tr.zPix(stab[ielem].z1)
                            xx1 = tr.xPix(stab[ielem].x1 - si * wert * scalefactor)
                            zz1 = tr.zPix(stab[ielem].z1 + co * wert * scalefactor)
                            xx2 = tr.xPix(xs1 - si * w_starr[1] * scalefactor)
                            zz2 = tr.zPix(zs1 + co * w_starr[1] * scalefactor)
                            let line = two.makeLine(xx0, zz0, xx1, zz1);
                            line.linewidth = 1;
                            line = two.makeLine(xx1, zz1, xx2, zz2);
                            line.linewidth = 1;
                            // Sprung am Übergang zum elastischen Teil (Einzellast/-moment am Rand)
                            line = two.makeLine(xx2, zz2, tr.xPix(xs1 - si * sg[0] * scalefactor), tr.zPix(zs1 + co * sg[0] * scalefactor));
                            line.linewidth = 1;

                            werte.push(new TWerte())
                            werte[index_werte].x = xx1
                            werte[index_werte].z = zz1
                            werte[index_werte].wert = myFormat(wert * faktor_einheit_kraft, 1, 2) + ' ' + unit
                            index_werte++
                        }

                        if (aR > 0.0 && w_starr) {
                            const wert = w_starr[3]
                            let xx0 = tr.xPix(stab[ielem].x2)
                            let zz0 = tr.zPix(stab[ielem].z2)
                            xx1 = tr.xPix(stab[ielem].x2 - si * wert * scalefactor)
                            zz1 = tr.zPix(stab[ielem].z2 + co * wert * scalefactor)
                            xx2 = tr.xPix(xs2 - si * w_starr[2] * scalefactor)
                            zz2 = tr.zPix(zs2 + co * w_starr[2] * scalefactor)
                            let line = two.makeLine(xx0, zz0, xx1, zz1);
                            line.linewidth = 1;
                            line = two.makeLine(xx1, zz1, xx2, zz2);
                            line.linewidth = 1;
                            line = two.makeLine(xx2, zz2, tr.xPix(xs2 - si * sg[nelTeilungen - 1] * scalefactor), tr.zPix(zs2 + co * sg[nelTeilungen - 1] * scalefactor));
                            line.linewidth = 1;

                            werte.push(new TWerte())
                            werte[index_werte].x = xx1
                            werte[index_werte].z = zz1
                            werte[index_werte].wert = myFormat(wert * faktor_einheit_kraft, 1, 2) + ' ' + unit
                            index_werte++
                        }

                        let vertices = [];
                        vertices.push(new Two.Anchor(x1, z1));

                        xx2 = 0.0; zz2 = 0.0
                        sgL = sg[0]
                        xx1 = tr.xPix(xs1 - element[ielem].sinus * sg[0] * scalefactor)
                        zz1 = tr.zPix(zs1 + element[ielem].cosinus * sg[0] * scalefactor)
                        x3 = xx1   // nur für Bechriftung
                        z3 = zz1

                        werte.push(new TWerte())
                        werte[index_werte].x = xx1
                        werte[index_werte].z = zz1
                        werte[index_werte].wert = myFormat(sgL * faktor_einheit_kraft, 1, 2) + ' ' + unit
                        index_werte++

                        if (sgL > valueLeftPos) {
                            valueLeftPos = sgL
                            x0_max = xx1
                            z0_max = zz1
                            if (sgL > maxValuePos) {
                                maxValuePos = sgL
                                x0_max = xx1
                                z0_max = zz1
                            }
                        }
                        if (sgL < valueLeftNeg) {
                            valueLeftNeg = sgL
                            x0_min = xx1
                            z0_min = zz1
                            if (sgL < maxValueNeg) {
                                maxValueNeg = sgL
                                x0_min = xx1
                                z0_min = zz1
                            }
                        }

                        sgArea = 0.0

                        for (let i = 1; i < nelTeilungen; i++) {

                            x = xs[i]
                            xL = xs[i - 1]
                            dx = x - xL
                            sgR = sg[i]
                            //console.log("ielem, sigL und R", ielem,i, nelTeilungen, sgL, sgR)

                            if (sgL === 0.0 && sgR === 0.0) {
                            } else if (sgL >= 0.0 && sgR > 0.0) {
                                vertices.push(new Two.Anchor(xx1, zz1));
                                sgArea += (sgL + sgR) * dx / 2.
                            } else if (sgL <= 0.0 && sgR < 0.0) {
                                vertices.push(new Two.Anchor(xx1, zz1));
                                sgArea += (sgL + sgR) * dx / 2.
                            } else {   // Vorzeichenwechsel
                                //console.log("Vorzeichenwechsel, ielem", ielem, sgL, sgR, sgArea)

                                let dx0 = -sgL * dx / (sgR - sgL)
                                let xx0 = tr.xPix(xs1 + (xL + dx0) * element[ielem].cosinus)
                                let zz0 = tr.zPix(zs1 + (xL + dx0) * element[ielem].sinus)
                                vertices.push(new Two.Anchor(xx1, zz1));
                                vertices.push(new Two.Anchor(xx0, zz0));

                                let flaeche = two.makePath(vertices);
                                sgArea += sgL * dx0 / 2.0
                                if (sgArea > 0.0) flaeche.fill = '#00AEFF';
                                else flaeche.fill = '#FF0000';
                                flaeche.opacity = opacity

                                vertices.length = 0
                                let dx1 = dx - dx0
                                sgArea = sgR * dx1 / 2.0
                                sgL = 0.0
                                vertices.push(new Two.Anchor(xx0, zz0));
                            }
                            xx2 = xs1 + x * element[ielem].cosinus - element[ielem].sinus * sg[i] * scalefactor
                            zz2 = zs1 + x * element[ielem].sinus + element[ielem].cosinus * sg[i] * scalefactor
                            xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)

                            //console.log("ielem, i,nelTeilungen", ielem, i, nelTeilungen, sgR, valueRightPos, valueRightNeg, sgArea)

                            if (i === nelTeilungen - 1) {
                                if (sgR > valueRightPos) {
                                    valueRightPos = sgR
                                    xn_max = xx2
                                    zn_max = zz2
                                }
                                if (sgR < valueRightNeg) {
                                    valueRightNeg = sgR
                                    xn_min = xx2
                                    zn_min = zz2
                                }
                            } else {
                                if ((sgR > maxValuePos) && (sgR > valueLeftPos)) {  // (Math.abs(sgR) > Math.abs(valueLeftPos))
                                    foundPos = true
                                    maxValuePos = sgR
                                    x_max = xx2
                                    z_max = zz2
                                }
                                if ((sgR < maxValueNeg) && (sgR < valueLeftNeg)) {   //(Math.abs(sgR) < Math.abs(valueLeftNeg))
                                    //console.log("maxValueNeg", sgR, maxValueNeg, valueLeftNeg)
                                    foundNeg = true
                                    maxValueNeg = sgR
                                    x_min = xx2
                                    z_min = zz2
                                }
                            }

                            werte.push(new TWerte())
                            werte[index_werte].x = xx2
                            werte[index_werte].z = zz2
                            werte[index_werte].wert = myFormat(sgR * faktor_einheit_kraft, 1, 2) + ' ' + unit
                            index_werte++

                            // Extremwert im Inneren des Elements (Enden werden ohnehin beschriftet)
                            if (nLoop === 1 && i < nelTeilungen - 1) {
                                const z = zeilen[i]
                                if (z.max.has(g_sg) || z.min.has(g_sg)) extremLabels.push({ x: xx2, z: zz2, wert: sgR })
                            }

                            xx1 = xx2
                            zz1 = zz2
                            sgL = sgR
                        }
                        vertices.push(new Two.Anchor(xx2, zz2));
                        vertices.push(new Two.Anchor(x2, z2));
                        x4 = xx2
                        z4 = zz2

                        let flaeche = two.makePath(vertices);
                        if (sgArea > 0.0) flaeche.fill = '#00AEFF';
                        else flaeche.fill = '#FF0000';
                        flaeche.opacity = opacity

                    }

                    if (show_labels && !huelle) {

                        //console.log("show_labels", ielem, foundPos, foundNeg, maxValuePos, maxValueNeg, valueLeftPos, valueRightPos, valueLeftNeg, valueRightNeg)
                        let zp = 0.0
                        if (!foundNeg && !foundPos && Math.abs(valueLeftPos - valueRightPos) < 0.0001) {
                            let xpix = (x1 + x2 + x3 + x4) / 4
                            let zpix = (z1 + z2 + z3 + z4) / 4
                            const str = myFormat(Math.abs(valueLeftPos * faktor_einheit_kraft), 1, 2) + unit
                            let txt = two.makeText(str, xpix, zpix, style_txt)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = element[ielem].alpha
                        } else if (nLoop === 1) {
                            // alle Extremwerte im Inneren (siehe extremwerte.ts)
                            for (const lab of extremLabels) {
                                if (Math.abs(lab.wert) <= 0.00001) continue
                                const str = myFormat(Math.abs(lab.wert * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, lab.x, lab.z, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }
                        }
                        if (!(!foundNeg && !foundPos && Math.abs(valueLeftPos - valueRightPos) < 0.0001)) {
                            if (nLoop > 1 && foundPos && (Math.abs(maxValuePos) > 0.00001) && (maxValuePos > valueRightPos)) {
                                const str = myFormat(Math.abs(maxValuePos * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, x_max, z_max + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }
                            if (nLoop > 1 && foundNeg && (Math.abs(maxValueNeg) > 0.00001) && (maxValueNeg < valueRightNeg)) {
                                const str = myFormat(Math.abs(maxValueNeg * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, x_min, z_min + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }

                            if (Math.abs(valueLeftPos) > 0.00001) {
                                const str = myFormat(Math.abs(valueLeftPos * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, x0_max, z0_max + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }
                            if (Math.abs(valueRightPos) > 0.00001) {
                                const str = myFormat(Math.abs(valueRightPos * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, xn_max, zn_max + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }

                            if (Math.abs(valueLeftNeg) > 0.00001) {
                                const str = myFormat(Math.abs(valueLeftNeg * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, x0_min, z0_min + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }
                            if (Math.abs(valueRightNeg) > 0.00001) {
                                const str = myFormat(Math.abs(valueRightNeg * faktor_einheit_kraft), 1, 2) + unit
                                const txt = two.makeText(str, xn_min, zn_min + zp, style_txt)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }
                        }

                    }


                }
                if (huelle) {
                    // Werte der einzelnen Flächen nicht unter dem Cursor, max/min-Linien obenauf
                    werte.length = werte_vorher
                    index_werte = werte_vorher
                    draw_huelle_sg(two, huelle_lfs_z, huelle_g, huelle_unit)
                }
            }
        }

    }


    if (zv_sichtbar) mit_versatz(zv_versatz, () => draw_zv_zustand(two))
    if (as_aktiv && (show_momentenlinien || show_querkraftlinien || show_normalkraftlinien)) draw_as_huelle(two)

    // Einflusslinie; bei „Verformungen“ steht dort stattdessen das verformte System, ohne beides Last und Mechanismus (weiter unten)
    const el_bild = pdf_einfluss >= 0
    if (einflusslinien && !el_bild && show_selection && flag_eingabe !== 0) laststellung_texte()
    if (einflusslinien && (el_bild || (show_selection && flag_eingabe !== 0 && !show_verformungen && draw_sg.EL && !wander_offen()))) {
        let nr = draw_lastfall - 1
        if (el_bild) nr = pdf_einfluss
        const ew = einflusslinie_zeichnen(two, tr, nr, lastrichtung, laststellung, slmax, el_bild ? 1.0 : scaleFactor_panel, show_labels || el_bild)
        for (const w of ew) {
            werte.push(new TWerte())
            werte[index_werte].x = w.x
            werte[index_werte].z = w.z
            werte[index_werte].wert = w.wert
            index_werte++
        }
    }

    // ---------------------------  S Y S T E M L I N I E N  --------------------------
    // ---------------------------  S Y S T E M L I N I E N  --------------------------
    // ---------------------------  S Y S T E M L I N I E N  --------------------------


    if (show_systemlinien || !show_selection) {


        for (let ielem = 0; ielem < nelem; ielem++) {

            if (!stab[ielem].isActive) continue

            if (flag_eingabe === 0) {                        // 0 = Eingabe überprüfen
                x1 = Math.round(tr.xPix(stab[ielem].x1));
                z1 = Math.round(tr.zPix(stab[ielem].z1));
                x2 = Math.round(tr.xPix(stab[ielem].x2));
                z2 = Math.round(tr.zPix(stab[ielem].z2));

                let line = two.makeLine(x1, z1, x2, z2);
                if (onlyLabels) line.linewidth = 8 / devicePixelRatio;
                else line.linewidth = 5 / devicePixelRatio;

                // gestrichelte Faser

                let dx = (stab[ielem].x2 - stab[ielem].x1) / 3
                let dz = (stab[ielem].z2 - stab[ielem].z1) / 3

                let abstand = 10 / devicePixelRatio
                let tmpX1 = tr.xPix(stab[ielem].x1 + dx) - stab[ielem].sinus * abstand
                let tmpZ1 = tr.zPix(stab[ielem].z1 + dz) + stab[ielem].cosinus * abstand
                let tmpX2 = tr.xPix(stab[ielem].x2 - dx) - stab[ielem].sinus * abstand
                let tmpZ2 = tr.zPix(stab[ielem].z2 - dz) + stab[ielem].cosinus * abstand

                let line1 = two.makeLine(tmpX1, tmpZ1, tmpX2, tmpZ2);
                line1.linewidth = 2 / devicePixelRatio;
                line1.dashes = [10, 4]


                if (stab[ielem].k_0 !== 0.0 || stab[ielem].k_1 !== 0.0) draw_bettungsmodul(ielem, onlyLabels, show_selection)  // Bettung darstellen

            } else {

                x1 = Math.round(tr.xPix(element[ielem].x1));
                z1 = Math.round(tr.zPix(element[ielem].z1));
                x2 = Math.round(tr.xPix(element[ielem].x2));
                z2 = Math.round(tr.zPix(element[ielem].z2));

                // Bauzustände: noch nicht eingebaute Stäbe grau gestrichelt, ausgebaute weglassen
                const bau_st = bau_stab_status(ielem, bau_ikomb())
                if (bau_st === 2) continue
                if (bau_st === 1) {
                    const line = two.makeLine(x1, z1, x2, z2)
                    line.linewidth = 2 / devicePixelRatio
                    line.stroke = '#a0a0a0'
                    line.dashes = [8, 5]
                    continue
                }


                if (show_umriss && !show_verformungen) {
                    // Stabachse = Schwerpunkt: Oberseite im Abstand zso, Unterseite h - zso
                    // (Schichtenstab mit Voute: Höhe am Anfang und Ende verschieden)
                    const [ho, hu] = qs_oben_unten(ielem, 0)
                    const [ho2, hu2] = qs_oben_unten(ielem, element[ielem].sl)
                    const si_ = element[ielem].sinus, co_ = element[ielem].cosinus
                    var vertices = [];
                    vertices.push(new Two.Anchor(tr.xPix(element[ielem].x1 + si_ * ho), tr.zPix(element[ielem].z1 - co_ * ho)));
                    vertices.push(new Two.Anchor(tr.xPix(element[ielem].x2 + si_ * ho2), tr.zPix(element[ielem].z2 - co_ * ho2)));
                    vertices.push(new Two.Anchor(tr.xPix(element[ielem].x2 - si_ * hu2), tr.zPix(element[ielem].z2 + co_ * hu2)));
                    vertices.push(new Two.Anchor(tr.xPix(element[ielem].x1 - si_ * hu), tr.zPix(element[ielem].z1 + co_ * hu)));

                    let flaeche = two.makePath(vertices);
                    flaeche.fill = '#dddddd';
                    flaeche.opacity = opacity;
                } else {

                    let line = two.makeLine(x1, z1, x2, z2);
                    if (onlyLabels) line.linewidth = 8 / devicePixelRatio;
                    else if (show_verformungen || show_eigenformen || show_dyn_eigenformen || show_schiefstellung || show_stabvorverformung) line.linewidth = 2 / devicePixelRatio;
                    else line.linewidth = 5 / devicePixelRatio;
                    if (zv_versatz) line.stroke = '#b0b0b0'     // unverschobene Lage blass
                    const dicke = line.linewidth
                    for (const arm of achsarme(ielem)) {        // Rubin-Stab: Schwerachse neben den Knoten
                        const arm_linie = two.makeLine(tr.xPix(arm[0]), tr.zPix(arm[1]), tr.xPix(arm[2]), tr.zPix(arm[3]))
                        arm_linie.linewidth = dicke
                        arm_linie.stroke = line.stroke
                    }

                    // gestrichelte Faser

                    let dx = (element[ielem].x2 - element[ielem].x1) / 3
                    let dz = (element[ielem].z2 - element[ielem].z1) / 3

                    let abstand = 10 / devicePixelRatio
                    let tmpX1 = tr.xPix(element[ielem].x1 + dx) - element[ielem].sinus * abstand
                    let tmpZ1 = tr.zPix(element[ielem].z1 + dz) + element[ielem].cosinus * abstand
                    let tmpX2 = tr.xPix(element[ielem].x2 - dx) - element[ielem].sinus * abstand
                    let tmpZ2 = tr.zPix(element[ielem].z2 - dz) + element[ielem].cosinus * abstand

                    let line1 = two.makeLine(tmpX1, tmpZ1, tmpX2, tmpZ2);
                    line1.linewidth = 1 / devicePixelRatio;
                    line1.dashes = [5, 3]

                    if (stab[ielem].k_0 !== 0.0 || stab[ielem].k_1 !== 0.0) draw_bettungsmodul(ielem, onlyLabels, show_selection)   // Bettung darstellen

                }
            }

            if (((show_labels && onlyLabels) || !show_selection || nur_eingabe_ueberpruefen) && !el_bild) {

                let xm = (x1 + x2) / 2. + stab[ielem].sinus * 7 / devicePixelRatio
                let zm = (z1 + z2) / 2. - stab[ielem].cosinus * 7 / devicePixelRatio

                let circle = two.makeCircle(xm, zm, 14, 20)
                circle.fill = '#ffffff'

                let str = el_name(ielem)
                const txt = two.makeText(str, xm, zm, style_txt)
                txt.fill = '#000000'

                xm = (x1 + x2) / 2. + (stab[ielem].sinus * 11 + stab[ielem].cosinus * 17) // devicePixelRatio
                zm = (z1 + z2) / 2. - (stab[ielem].cosinus * 11 - stab[ielem].sinus * 17) // devicePixelRatio

                str = stab[ielem].qname
                if (stab[ielem].qname_ende !== '') str += ' → ' + stab[ielem].qname_ende
                const txt1 = two.makeText(str, xm, zm, style_txt)
                txt1.fill = '#000000'
                txt1.alignment = 'left'
                txt1.baseline = 'middle'
                txt1.rotation = stab[ielem].alpha
            }

        }

        if (show_umriss && !show_verformungen && flag_eingabe !== 0) draw_spannglieder_umriss(two)

        if (((show_labels && onlyLabels) || !show_selection || nur_eingabe_ueberpruefen) && !el_bild) {

            for (let i = 0; i < nnodes; i++) {
                x1 = Math.round(tr.xPix(node[i].x)) + 10 / devicePixelRatio + 12;
                z1 = Math.round(tr.zPix(node[i].z)) + 10 / devicePixelRatio + 12;

                let rect = two.makeRoundedRectangle(x1, z1, 25, 25, 4)
                rect.fill = '#ffffff'
                rect.stroke = '#0000ff'

                let str = String(+i + 1)
                const txt = two.makeText(str, x1, z1, style_txt)
                txt.fill = '#000000'
            }

            // Koordinatenursprung darstellen

            draw_arrow_alpha(two, tr, 0.0, 0.0, 0.0, -1.0, { a: 55, b: 25, h: 12, linewidth: 4, color: '#ff0000' })
            let txt = two.makeText('x', tr.xPix(0.0) + 80 / devicePixelRatio, tr.zPix(0.0) - 10 / devicePixelRatio, style_txt)
            txt.fill = '#ff0000'
            draw_arrow_alpha(two, tr, 0.0, 0.0, Math.PI / 2.0, -1.0, { a: 55, b: 25, h: 12, linewidth: 4, color: '#0000ff' })
            txt = two.makeText('z', tr.xPix(0.0) + 10 / devicePixelRatio, tr.zPix(0.0) + 80 / devicePixelRatio, style_txt)
            txt.fill = '#0000ff'

        }

        bettung_beschriftungen_zeichnen()      // über den Flächen und den Knotennummern

        if (!el_bild) {
            // -----------------  Masslinien darstellen  -----------------------

            const [x_min, x_max, z_min, z_max] = tr.getMinMax();

            let dx = x_max - x_min
            let dz = z_max - z_min

            // linke Linie
            let rand = tr.World0(20 / devicePixelRatio)
            let xl = x_min + rand //dx * 0.05
            let zl = z_max - rand
            let line1 = two.makeLine(tr.xPix(xl), tr.zPix(z_min + dz * 0.05), tr.xPix(xl), tr.zPix(z_max - dz * 0.05));
            line1.linewidth = 1;

            let line2 = two.makeLine(tr.xPix(x_min), tr.zPix(0.0), tr.xPix(x_min + rand), tr.zPix(0.0));
            line2.linewidth = 1;
            let txt = two.makeText('0', tr.xPix(x_min + rand) + 4 / devicePixelRatio, tr.zPix(0.0), style_txt)
            txt.fill = '#000000'
            txt.baseline = 'middle'
            txt.alignment = 'left'

            if (myFormat(zmin, 1, 2) !== myFormat(0.0, 1, 2)) {
                line2 = two.makeLine(tr.xPix(x_min), tr.zPix(zmin), tr.xPix(x_min + rand), tr.zPix(zmin));
                line2.linewidth = 1;
                txt = two.makeText(myFormat(zmin, 1, 2), tr.xPix(x_min + rand) + 4 / devicePixelRatio, tr.zPix(zmin), style_txt)
                txt.fill = '#000000'
                txt.baseline = 'middle'
                txt.alignment = 'left'
            }

            if (myFormat(zmax, 1, 2) != myFormat(0.0, 1, 2)) {
                line2 = two.makeLine(tr.xPix(x_min), tr.zPix(zmax), tr.xPix(x_min + rand), tr.zPix(zmax));
                line2.linewidth = 1;
                txt = two.makeText(myFormat(zmax, 1, 2), tr.xPix(x_min + rand) + 4 / devicePixelRatio, tr.zPix(zmax), style_txt)
                txt.fill = '#000000'
                txt.baseline = 'middle'
                txt.alignment = 'left'
            }

            //unten

            let line3 = two.makeLine(tr.xPix(x_min + dx * 0.05), tr.zPix(zl), tr.xPix(x_max - dx * 0.05), tr.zPix(zl));
            line3.linewidth = 1;
            let line4 = two.makeLine(tr.xPix(0.0), tr.zPix(z_max), tr.xPix(0.0), tr.zPix(z_max - rand));
            line4.linewidth = 1;
            let txt1 = two.makeText('0', tr.xPix(0.0), tr.zPix(z_max - rand) - 4 / devicePixelRatio, style_txt)
            txt1.fill = '#000000'
            txt1.baseline = 'baseline'
            txt1.alignment = 'center'

            if (myFormat(xmax, 1, 2) != myFormat(0.0, 1, 2)) {
                let line5 = two.makeLine(tr.xPix(xmax), tr.zPix(z_max), tr.xPix(xmax), tr.zPix(z_max - rand));
                line5.linewidth = 1;
                txt1 = two.makeText(myFormat(xmax, 1, 2), tr.xPix(xmax), tr.zPix(z_max - rand) - 4 / devicePixelRatio, style_txt)
                txt1.fill = '#000000'
                txt1.baseline = 'baseline'
                txt1.alignment = 'center'
            }

            if (myFormat(xmin, 1, 2) != myFormat(0.0, 1, 2)) {
                let line5 = two.makeLine(tr.xPix(xmin), tr.zPix(z_max), tr.xPix(xmin), tr.zPix(z_max - rand));
                line5.linewidth = 1;
                txt1 = two.makeText(myFormat(xmin, 1, 2), tr.xPix(xmin), tr.zPix(z_max - rand) - 4 / devicePixelRatio, style_txt)
                txt1.fill = '#000000'
                txt1.baseline = 'baseline'
                txt1.alignment = 'center'
            }

            {
                let xmean = (xminw + xmaxw) / 2
                let line5 = two.makeLine(tr.xPix(xmean), tr.zPix(z_max), tr.xPix(xmean), tr.zPix(z_max - rand));
                line5.linewidth = 1;
                txt1 = two.makeText(myFormat(xmean, 1, 2), tr.xPix(xmean), tr.zPix(z_max - rand) - 4 / devicePixelRatio, style_txt)
                txt1.fill = '#000000'
                txt1.baseline = 'baseline'
                txt1.alignment = 'center'
            }

            {
                let zmean = (zminw + zmaxw) / 2
                let line2 = two.makeLine(tr.xPix(x_min), tr.zPix(zmean), tr.xPix(x_min + rand), tr.zPix(zmean));
                line2.linewidth = 1;
                txt = two.makeText(myFormat(zmean, 1, 2), tr.xPix(x_min + rand) + 4 / devicePixelRatio, tr.zPix(zmean), style_txt)
                txt.fill = '#000000'
                txt.baseline = 'middle'
                txt.alignment = 'left'
            }

        }
    }


    if (show_dyn_eigenformen && (maxValue_dyn_eigenform[draw_dyn_eigenform - 1] > 0.0)) {
        const [x_min, , , z_max] = tr.getMinMax();
        let rand = tr.World0(30)
        let xl = x_min + 2 * rand
        let zl = z_max - rand / devicePixelRatio
        draw_frequenz_text(tr.xPix(xl), tr.zPix(zl))
    }

    if (show_knotenmassen && show_selection) draw_knotenmassen(two);

    mit_versatz(zv_versatz, () => draw_lager(two, onlyLabels));

    if (show_systemlinien || !show_selection) {
        draw_gelenke(two);
        draw_FW_gelenke(two);
    }

    if (einflusslinien && !el_bild && show_selection && flag_eingabe !== 0 && wander_offen()) {
        const linie = einfluss_liste[draw_lastfall - 1]          // die Zustandslinien liegen in einer eigenen Schicht darüber
        if (linie) symbol_groesse(two, tr, linie)
    } else if (einflusslinien && !el_bild && show_selection && flag_eingabe !== 0 && !show_verformungen && !draw_sg.EL) {
        einfluss_mechanismus_zeichnen(two, tr, draw_lastfall - 1, lastrichtung, show_labels)
    }

    if (show_selection) draw_federzustaende(two);

    // Koppelfedern darstellen

    if (show_systemlinien || !show_selection) {

        let ielem = 0
        let radius = 8 / devicePixelRatio

        for (let iel = 0; iel < nelem_koppelfedern; iel++) {

            ielem = iel + nelem_Balken

            if (stab[ielem].isActive) {
                x1 = Math.round(tr.xPix(stab[ielem].x1));
                z1 = Math.round(tr.zPix(stab[ielem].z1));
                x2 = Math.round(tr.xPix(stab[ielem].x2));
                z2 = Math.round(tr.zPix(stab[ielem].z2));

                let kreis = two.makeCircle(x1, z1, radius, 10)
                kreis.fill = '#00aaff';
                kreis.linewidth = 2 / devicePixelRatio;
                kreis = two.makeCircle(x2, z2, radius, 10)
                kreis.fill = '#00aaff';
                kreis.linewidth = 2 / devicePixelRatio;
            }
        }
    }


    if (show_spannungen && show_selection && !zv_aktiv && !einflusslinien && flag_eingabe !== 0) {
        show_lasten_temp = false
        draw_spannungslinien(two)
    }

    if (draw_sg.HS && show_selection && !einflusslinien && !zv_aktiv && !as_aktiv && flag_eingabe !== 0 && stadyn !== 1) {
        show_lasten_temp = false
        draw_hauptspannungen(two)
    }
    if (draw_sg.SP && show_selection && !einflusslinien && !zv_aktiv && !as_aktiv && flag_eingabe !== 0 && stadyn !== 1) {
        show_lasten_temp = false
        draw_spannglieder(two)
    }
    if (!einflusslinien && (((show_spannungen || show_schub) && !zv_aktiv) || (draw_sg.HS && !zv_aktiv && !as_aktiv && stadyn !== 1)) && show_selection && flag_eingabe !== 0) {
        spannung_einheit_zeichnen(two, hoehe)
    }

    if (!einflusslinien && (show_momentenlinien || show_querkraftlinien || show_normalkraftlinien)) {
        if (flag_eingabe !== 0 && matprop_flag > 0) {  // plastifizierte nichtlineare Feder darstellen

            let ielem = nelem_Balken - 1
            let radius = 8 / devicePixelRatio
            for (let i = 0; i < nelem_koppelfedern; i++) {
                ielem++;
                if (!stab[ielem].isActive) continue
                if (element[ielem].kx_is_plastic || element[ielem].kz_is_plastic || element[ielem].kphi_is_plastic) {
                    let x1 = tr.xPix(stab[ielem].x1)
                    let z1 = tr.zPix(stab[ielem].z1)
                    let kreis = two.makeCircle(x1, z1, radius, 10)
                    kreis.fill = '#ff0000';
                    kreis.linewidth = 2 / devicePixelRatio;
                }
            }
        }
    }

    if (zv_sichtbar && show_lagerkraefte && !(show_labels && onlyLabels)) {
        const z = zv_erg!, i = zv_zeit.i
        mit_versatz(zv_versatz, () => draw_lagerkraefte(two, (k, j) => zv_summe(z.lager_modal, k, j, i) + pdelta_lager(z.pdelta, k, j, i) + (z.statik ? z.statik.lager[k][j] : 0.0)))
    }

    if (stadyn !== 1 && !as_aktiv && !einflusslinien) {
        if (show_lasten_temp && show_selection) {
            draw_elementlasten(two);
            draw_knotenkraefte(two);
            if (nNodeDisps > 0) draw_knotenverformungen(two);
        }
        if (show_selection) {
            if (!(show_labels && onlyLabels)) {
                if (show_lagerkraefte && flag_eingabe === 1) draw_lagerkraefte(two);
            }
        }
    }

    // Don’t forget to tell two to draw everything to the screen

    two.update();
    if (svg_id === 'artboard' && flag_eingabe !== 0) wander_zeichnen(tr, slmax, scaleFactor_panel)
    if (svg_id === 'artboard') {
        if (show_dyn_animate_eigenformen && anim_linien.length > 0) { anim_starten(); tempo_box_platzieren() }
        else anim_stoppen()
    }

    // //svgElement = two.render
    // //console.log("domElement", domElement)
    // //domElement.addEventListener('mousedown', mousedown, false);

    // // domElement.addEventListener('pointerdown', touchdownHandler, false);
    // // domElement.addEventListener('pointerup', touchupHandler, false);
    // // domElement.addEventListener('pointercancel', touchupHandler, false);
    // // domElement.addEventListener('pointerout', touchupHandler, false);
    // // domElement.addEventListener('pointerleave', touchupHandler, false);
    // // domElement.addEventListener('pointermove', touchmoveHandler, false);



}

//-----------------------------------------   E  N  D  E   ---------------------------------
//-----------------------------------------   E  N  D  E   ---------------------------------
//-----------------------------------------   E  N  D  E   ---------------------------------
//-----------------------------------------   E  N  D  E   ---------------------------------
//-----------------------------------------   E  N  D  E   ---------------------------------


//--------------------------------------------------------------------------------------------------------
function anzeige_frequenz(): number {
    //----------------------------------------------------------------------------------------------------
    // Frequenz, mit der die Eigenform auf dem Bildschirm schwingt
    const f = dyn_omega[draw_dyn_eigenform - 1] / 2.0 / Math.PI
    if (!(f > 0.0)) return 0.0
    return anim_echtzeit ? f : Math.min(anim_fa_wahl, f)
}

//--------------------------------------------------------------------------------------------------------
function anim_starten() {
    //----------------------------------------------------------------------------------------------------
    if (anim_raf === 0) anim_raf = requestAnimationFrame(anim_bild)
}

//--------------------------------------------------------------------------------------------------------
function anim_stoppen() {
    //----------------------------------------------------------------------------------------------------
    if (anim_raf !== 0) cancelAnimationFrame(anim_raf)
    anim_raf = 0
    anim_t_letzt = 0.0
    if (anim_canvas) anim_canvas.getContext('2d')?.clearRect(0, 0, anim_canvas.width, anim_canvas.height)
}

//--------------------------------------------------------------------------------------------------------
function anim_ueberlagerung(): HTMLCanvasElement | null {
    //----------------------------------------------------------------------------------------------------
    // eigener Canvas genau über dem Canvas von two.js, ohne Mausereignisse
    const basis = two?.renderer?.domElement as HTMLCanvasElement | undefined
    const eltern = basis?.parentElement
    if (!basis || !eltern || basis.tagName !== 'CANVAS') return null
    if (!anim_canvas || anim_canvas.parentElement !== eltern) {
        anim_canvas?.remove()
        anim_canvas = document.createElement('canvas')
        anim_canvas.style.position = 'absolute'
        anim_canvas.style.pointerEvents = 'none'
        eltern.appendChild(anim_canvas)
    }
    if (getComputedStyle(eltern).position === 'static') eltern.style.position = 'relative'
    const c = anim_canvas
    c.style.left = basis.offsetLeft + 'px'
    c.style.top = basis.offsetTop + 'px'
    c.style.width = basis.clientWidth + 'px'
    c.style.height = basis.clientHeight + 'px'
    if (c.width !== basis.width) c.width = basis.width
    if (c.height !== basis.height) c.height = basis.height
    return c
}

//--------------------------------------------------------------------------------------------------------
function sin_bereich(p1: number, p2: number): [number, number] {
    //----------------------------------------------------------------------------------------------------
    // kleinster und größter Wert von sin(p) für p1 <= p <= p2
    if (p2 - p1 >= 2.0 * Math.PI) return [-1.0, 1.0]
    const s1 = Math.sin(p1), s2 = Math.sin(p2)
    let lo = Math.min(s1, s2), hi = Math.max(s1, s2)
    const zpi = 2.0 * Math.PI
    if (Math.PI / 2.0 + zpi * Math.ceil((p1 - Math.PI / 2.0) / zpi) <= p2) hi = 1.0
    if (1.5 * Math.PI + zpi * Math.ceil((p1 - 1.5 * Math.PI) / zpi) <= p2) lo = -1.0
    return [lo, hi]
}

//--------------------------------------------------------------------------------------------------------
function anim_bild(jetzt: number) {
    //----------------------------------------------------------------------------------------------------
    // Ein Bild der schwingenden Eigenform. Alle Punkte bewegen sich mit demselben Faktor sin(2π·f·t), deshalb
    // ist die in der Bildzeit überstrichene Fläche genau der Bereich zwischen den Formen zum kleinsten und
    // größten Faktor in diesem Zeitraum. Diese Fläche wird hellgrau gefüllt (Bewegungsunschärfe ohne
    // Streifen), darüber die aktuelle Lage als Linie. Langsam: nur die Linie, schnell: ein Band zwischen den
    // Extremlagen mit Knoten, die Linie wird dann blasser.
    anim_raf = 0
    if (!show_dyn_animate_eigenformen || anim_linien.length === 0) { anim_stoppen(); return }
    anim_raf = requestAnimationFrame(anim_bild)
    const w = 2.0 * Math.PI * anzeige_frequenz() / 1000.0     // rad/ms
    if (anim_t_letzt > 0.0) {
        const dt = jetzt - anim_t_letzt
        if (dt > 0.0 && dt < 1000.0) anim_dt_mittel = 0.9 * anim_dt_mittel + 0.1 * dt
        // Phase weiterzählen; nach langer Pause (Tab im Hintergrund) nicht springen
        if (dt > 0.0) anim_phase = (anim_phase + w * Math.min(dt, 100.0)) % (2.0 * Math.PI)
    }
    anim_t_letzt = jetzt
    const c = anim_ueberlagerung()
    if (!c || c.clientWidth === 0) return                     // Grafik nicht sichtbar
    const ctx = c.getContext('2d')
    if (!ctx) return
    const r = c.width / c.clientWidth
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.setTransform(r, 0, 0, r, 0, 0)

    const phi = anim_phase
    const [lo, hi] = sin_bereich(phi - w * anim_dt_mittel, phi)
    const f = Math.sin(phi)

    if (hi - lo > 0.02) {                                     // überstrichene Fläche
        // Jeder Stab einzeln deckend in ein Hilfsbild, dann das Ganze einmal halbtransparent darüber. So gibt es
        // weder Löcher (gegenläufige Flächen in einem Pfad heben sich auf) noch dunklere Überlappungen.
        if (!anim_maske) anim_maske = document.createElement('canvas')
        const m = anim_maske
        if (m.width !== c.width) m.width = c.width
        if (m.height !== c.height) m.height = c.height
        const mc = m.getContext('2d')
        if (mc) {
            mc.setTransform(1, 0, 0, 1, 0, 0)
            mc.clearRect(0, 0, m.width, m.height)
            mc.setTransform(r, 0, 0, r, 0, 0)
            mc.fillStyle = '#000000'
            for (const p of anim_linien) {
                mc.beginPath()
                for (let i = 0; i < p.length; i += 4) {
                    const x = p[i] + hi * p[i + 2], z = p[i + 1] + hi * p[i + 3]
                    if (i === 0) mc.moveTo(x, z); else mc.lineTo(x, z)
                }
                for (let i = p.length - 4; i >= 0; i -= 4) mc.lineTo(p[i] + lo * p[i + 2], p[i + 1] + lo * p[i + 3])
                mc.closePath()
                mc.fill()
            }
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.globalAlpha = 0.10
            ctx.drawImage(m, 0, 0)
            ctx.globalAlpha = 1.0
            ctx.setTransform(r, 0, 0, r, 0, 0)
        }
    }

    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    // Überstreicht die Form in einer Bildzeit mehr als etwa eine halbe Schwingung, kann die Linie der Bewegung
    // nicht mehr folgen: sie träfe nur noch wenige Lagen (Stroboskop) und wird deshalb ausgeblendet.
    const deckung = Math.max(0.0, Math.min(1.0, 1.0 - (hi - lo - 0.5)))
    if (deckung < 1.0) {                                      // statt dessen die Extremlagen als feste Umrisse
        ctx.strokeStyle = '#555555'
        ctx.lineWidth = 2
        ctx.lineJoin = 'round'
        ctx.globalAlpha = 1.0 - deckung
        ctx.beginPath()
        for (const g of [1.0, -1.0]) {
            for (const p of anim_linien) {
                for (let i = 0; i < p.length; i += 4) {
                    const x = p[i] + g * p[i + 2], z = p[i + 1] + g * p[i + 3]
                    if (i === 0) ctx.moveTo(x, z); else ctx.lineTo(x, z)
                }
            }
        }
        ctx.stroke()
        ctx.globalAlpha = 1.0
    }
    if (deckung <= 0.0) return
    ctx.globalAlpha = deckung
    ctx.beginPath()
    for (const p of anim_linien) {
        for (let i = 0; i < p.length; i += 4) {
            const x = p[i] + f * p[i + 2], z = p[i + 1] + f * p[i + 3]
            if (i === 0) ctx.moveTo(x, z); else ctx.lineTo(x, z)
        }
    }
    ctx.stroke()
    ctx.globalAlpha = 1.0
}

//--------------------------------------------------------------------------------------------------------
function draw_frequenz_text(x: number, z: number) {
    //----------------------------------------------------------------------------------------------------
    // Frequenz der Eigenform; bei der Animation dazu ein Hinweis, ob sie fürs Auge zu schnell ist
    const f = dyn_omega[draw_dyn_eigenform - 1] / 2.0 / Math.PI
    let text = msg('Frequenz') + ' f = ' + myFormat(f, 2, 2) + ' Hz'
    if (show_dyn_animate_eigenformen) {
        const fa = anzeige_frequenz()
        if (fa > 10.0) text += ' – ' + msg('fürs Auge zu schnell, Tempo verringern')
        else if (fa <= 0.0) text += ' – ' + msg('angehalten')
        else if (fa < 0.999 * f) text += ' – ' + (f > 10.0 ? msg('fürs Auge zu schnell, verlangsamt dargestellt') : msg('verlangsamt dargestellt'))
    }
    const txt = two.makeText(text, x, z, style_txt);
    txt.fill = '#000000'
    txt.baseline = 'bottom'
    txt.alignment = 'left'
}

//--------------------------------------------------------------------------------------------------------
function tempo_regler(): [HTMLInputElement | null, HTMLElement | null, HTMLElement | null] {
    //----------------------------------------------------------------------------------------------------
    const sr = document.getElementById('id_haupt')?.shadowRoot
    return [sr?.getElementById('id_range_eigenform_tempo') as HTMLInputElement | null,
    sr?.getElementById('id_text_eigenform_tempo') ?? null, sr?.getElementById('id_div_eigenform_tempo') ?? null]
}

//--------------------------------------------------------------------------------------------------------
function regler_fmin(f: number): number {
    //----------------------------------------------------------------------------------------------------
    // Anzeigefrequenz knapp rechts vom Stillstand; der Regler überstreicht logarithmisch fmin ... f
    return Math.min(0.1, f / 10.0)
}

//--------------------------------------------------------------------------------------------------------
function regler_text() {
    //----------------------------------------------------------------------------------------------------
    const [, txt] = tempo_regler()
    if (!txt) return
    const f = dyn_omega[draw_dyn_eigenform - 1] / 2.0 / Math.PI
    const fa = anzeige_frequenz()
    if (fa <= 0.0) txt.textContent = msg('steht')
    else if (fa >= 0.999 * f) txt.textContent = msg('Echtzeit')
    else txt.textContent = myFormat(fa, fa < 1.0 ? 2 : 1, fa < 1.0 ? 2 : 1) + ' Hz'
}

//--------------------------------------------------------------------------------------------------------
function regler_setzen() {
    //----------------------------------------------------------------------------------------------------
    // Reglerstellung aus der gewählten Anzeigefrequenz (nach Wechsel der Eigenform oder beim Einblenden)
    const [el] = tempo_regler()
    if (!el) return
    const f = dyn_omega[draw_dyn_eigenform - 1] / 2.0 / Math.PI
    const fa = anzeige_frequenz()
    let v = 0
    if (f > 0.0 && fa > 0.0) {
        const fmin = regler_fmin(f)
        v = fa >= 0.999 * f ? 1000 : Math.round(1000.0 * Math.log(fa / fmin) / Math.log(f / fmin))
        v = Math.max(1, Math.min(1000, v))
    }
    el.value = String(v)
    regler_text()
}

//--------------------------------------------------------------------------------------------------------
function tempo_auswahl_zeigen() {
    //----------------------------------------------------------------------------------------------------
    const [, , div] = tempo_regler()
    if (div) div.style.display = show_dyn_animate_eigenformen ? 'flex' : 'none'
    if (show_dyn_animate_eigenformen) {
        tempo_box_einrichten()
        regler_setzen()
        tempo_box_platzieren()
    }
}

// Die Tempo-Box liegt frei in id_grafik und lässt sich am Griff verschieben (auf schmalen Smartphones reicht der
// Platz neben dem Bedienfeld nicht). Standardstelle: unter der Eigenform-Auswahl, rechts bündig am Fensterrand,
// wenn sie dort nicht ganz hineinpasst. Eine verschobene Lage wird als Anteil der Grafikgröße gemerkt und nach
// Drehen des Bildschirms oder Größenänderung so angepasst, dass die Box ganz sichtbar bleibt.
let tempo_box_pos: { fx: number, fy: number } | null = null     // null = Standardstelle
let tempo_box_bereit = false

//--------------------------------------------------------------------------------------------------------
function tempo_box_einrichten() {
    //----------------------------------------------------------------------------------------------------
    if (tempo_box_bereit) return
    const sr = document.getElementById('id_haupt')?.shadowRoot
    const div = sr?.getElementById('id_div_eigenform_tempo') as HTMLDivElement | null
    const griff = sr?.getElementById('id_griff_eigenform_tempo') as HTMLElement | null
    const grafik = sr?.getElementById('id_grafik') as HTMLDivElement | null
    if (!div || !griff || !grafik) return
    tempo_box_bereit = true
    griff.title = msg('verschieben (Doppelklick: zurück an die Standardstelle)')

    let dx = 0, dy = 0, zieht = false
    griff.addEventListener('pointerdown', (ev: PointerEvent) => {
        ev.preventDefault()
        ev.stopPropagation()
        griff.setPointerCapture(ev.pointerId)
        dx = ev.clientX - div.offsetLeft
        dy = ev.clientY - div.offsetTop
        zieht = true
    })
    griff.addEventListener('pointermove', (ev: PointerEvent) => {
        if (!zieht) return
        ev.preventDefault()
        const x = Math.min(Math.max(ev.clientX - dx, 0), Math.max(0, grafik.clientWidth - div.offsetWidth))
        const y = Math.min(Math.max(ev.clientY - dy, 0), Math.max(0, grafik.clientHeight - div.offsetHeight))
        div.style.left = x + 'px'
        div.style.top = y + 'px'
    })
    const loslassen = (ev: PointerEvent) => {
        if (!zieht) return
        zieht = false
        if (griff.hasPointerCapture(ev.pointerId)) griff.releasePointerCapture(ev.pointerId)
        const w = Math.max(1, grafik.clientWidth - div.offsetWidth), h = Math.max(1, grafik.clientHeight - div.offsetHeight)
        tempo_box_pos = { fx: div.offsetLeft / w, fy: div.offsetTop / h }
    }
    griff.addEventListener('pointerup', loslassen)
    griff.addEventListener('pointercancel', loslassen)
    griff.addEventListener('dblclick', () => { tempo_box_pos = null; tempo_box_platzieren() })
    new ResizeObserver(() => tempo_box_platzieren()).observe(grafik)   // Drehen, Fenstergröße, Fullscreen
}

//--------------------------------------------------------------------------------------------------------
function tempo_box_platzieren() {
    //----------------------------------------------------------------------------------------------------
    const sr = document.getElementById('id_haupt')?.shadowRoot
    const div = sr?.getElementById('id_div_eigenform_tempo') as HTMLDivElement | null
    const grafik = sr?.getElementById('id_grafik') as HTMLDivElement | null
    if (!div || !grafik || div.style.display === 'none' || grafik.clientWidth === 0) return
    const x_max = Math.max(0, grafik.clientWidth - div.offsetWidth - 2)
    const y_max = Math.max(0, grafik.clientHeight - div.offsetHeight - 2)
    let x = 0, y = 0
    if (tempo_box_pos) {
        x = tempo_box_pos.fx * (grafik.clientWidth - div.offsetWidth)
        y = tempo_box_pos.fy * (grafik.clientHeight - div.offsetHeight)
    } else {
        const sel = sr?.getElementById('id_div_select_dyn_eigv') as HTMLElement | null
        const g = grafik.getBoundingClientRect()
        const s = sel?.getBoundingClientRect()
        if (s && s.width > 0) { x = s.left - g.left; y = s.bottom - g.top }
    }
    div.style.left = Math.min(Math.max(x, 0), x_max) + 'px'
    div.style.top = Math.min(Math.max(y, 0), y_max) + 'px'
}

//--------------------------------------------------------------------------------------------------------
export function eigenform_tempo_input(ev: Event) {
    //----------------------------------------------------------------------------------------------------
    // Regler bewegt: Anzeigefrequenz logarithmisch zwischen fmin und der Eigenfrequenz, 0 = Stillstand.
    // Die Phase wird je Bild weitergezählt, die Form springt deshalb beim Verschieben nicht.
    const v = Number((ev.target as HTMLInputElement).value)
    const f = dyn_omega[draw_dyn_eigenform - 1] / 2.0 / Math.PI
    anim_echtzeit = v >= 1000
    if (v <= 0) anim_fa_wahl = 0.0
    else if (!anim_echtzeit && f > 0.0) {
        const fmin = regler_fmin(f)
        anim_fa_wahl = fmin * Math.pow(f / fmin, v / 1000.0)
    }
    regler_text()
}

//--------------------------------------------------------------------------------------------------------
export function eigenform_tempo_change(ev: Event) {
    //----------------------------------------------------------------------------------------------------
    eigenform_tempo_input(ev)
    drawsystem()                                              // Hinweistext unten links erneuern
}

//--------------------------------------------------------------------------------------------------------
function zv_massstab_u(): number {
    //----------------------------------------------------------------------------------------------------
    // fester Maßstab der Verformungen über den ganzen Zeitverlauf (beim Abspielen springt nichts); bei
    // absoluter Bewegung gilt er auch für die Bodenverschiebung, damit beide zusammenpassen; ein Stoßkörper bewegt
    // sich im selben Maßstab, dann begrenzt sein größter Abstand vom Knoten den Maßstab (höchstens 0,3 slmax)
    const z = zv_erg
    if (!z) return 0.0
    let umax = 0.0
    for (const k of z.knoten) for (let j = 0; j < 2; j++) umax = Math.max(umax, Math.abs(k[j].max), Math.abs(k[j].min))
    if (zv_absolut) {
        let ug = 0.0
        for (let i = 0; i < z.t.length; i++) ug = Math.max(ug, Math.hypot(z.ugx ? z.ugx[i] : 0.0, z.ugz ? z.ugz[i] : 0.0))
        umax += ug
    }
    let massstab = 0.0
    if (umax > 0.0) massstab = 0.1 * slmax / umax
    const abstand_max = zv_stoss_abstand_max()
    if (abstand_max > 0.0) {
        const grenze = 0.3 * slmax / abstand_max
        if (umax === 0.0 || massstab > grenze) massstab = grenze
    }
    return massstab * scaleFactor_panel
}

//--------------------------------------------------------------------------------------------------------
function zv_bodenversatz(): [number, number] | null {
    //----------------------------------------------------------------------------------------------------
    // Verschiebung des ganzen Systems um u_g(t) im Maßstab der Verformungen (Welt-Koordinaten)
    const z = zv_erg
    if (!z || (!z.ugx && !z.ugz)) return null
    const i = zv_zeit.i, f = zv_massstab_u()
    return [(z.ugx ? z.ugx[i] : 0.0) * f, (z.ugz ? z.ugz[i] : 0.0) * f]
}

//--------------------------------------------------------------------------------------------------------
function mit_versatz(versatz: [number, number] | null, zeichnen: () => void) {
    //----------------------------------------------------------------------------------------------------
    // zeichnen() mit um versatz verschobener Transformation (absolute Bewegung bei Bodenverschiebung)
    if (!versatz) { zeichnen(); return }
    const [dx, dz] = versatz
    tr.xmin -= dx; tr.xmax -= dx; tr.zmin -= dz; tr.zmax -= dz
    try { zeichnen() } finally { tr.xmin += dx; tr.xmax += dx; tr.zmin += dz; tr.zmax += dz }
}

//--------------------------------------------------------------------------------------------------------
function zv_edispL(ielem: number): number[][] {
    //----------------------------------------------------------------------------------------------------
    // lokale Elementverschiebungen je Form (für q_n = 1), einmal je Rechnung
    const z = zv_erg!
    if (zv_cache.erg !== z) { zv_cache.erg = z; zv_cache.edispL = []; zv_cache.statik = [] }
    let e = zv_cache.edispL[ielem]
    if (!e) {
        e = []
        for (let n = 0; n < z.q.length; n++) {
            const d = new Array(6).fill(0.0)
            element[ielem].get_edispL_dyn_eigenform(d, n, z.formen[n])
            e.push(d)
        }
        zv_cache.edispL[ielem] = e
    }
    return e
}

//--------------------------------------------------------------------------------------------------------
function zv_summe(modal: number[][][], a: number, b: number, i: number): number {
    //----------------------------------------------------------------------------------------------------
    // Summe über die Eigenformen von modal[n][a][b] * q_n(t_i) (Stabendgrößen, Lagerkräfte)
    const z = zv_erg!
    let s = 0.0
    for (let n = 0; n < z.q.length; n++) s += modal[n][a][b] * z.q[n][i]
    return s
}

//--------------------------------------------------------------------------------------------------------
export function zv_zeitpunkt_setzen(t: number) {
    //----------------------------------------------------------------------------------------------------
    // Zeitpunkt von außen setzen (App-Test); wie Klicken in den Kurvenkasten
    zv_zeit_setzen(zv_index_zu_zeit(t))
}

//--------------------------------------------------------------------------------------------------------
export function stoss_bild_werte(t: number): { t: number, massstab: number, x: number, z: number, kx: number, kz: number } | null {
    //----------------------------------------------------------------------------------------------------
    // Stoßkörper zum Zeitpunkt t mit Verformungen zeichnen und die gezeichnete Lage zurückgeben (App-Test)
    const alt = show_verformungen
    show_verformungen = true
    zv_zeit_setzen(zv_index_zu_zeit(t))
    stoss_bild = null
    try {
        drawsystem()
        if (!stoss_bild) return null
        const bild: { x: number, z: number, kx: number, kz: number } = stoss_bild
        return { t: zv_erg!.t[zv_zeit.i], massstab: zv_massstab_u(), ...bild }
    } finally {
        show_verformungen = alt
        drawsystem()
    }
}

// App-Test: gezeichnete Punkte der dynamischen Eigenform [Element, x, u, w] (lokal, unskaliert)
let efg_punkte: [number, number, number, number][] | null = null

//--------------------------------------------------------------------------------------------------------
export function dyn_eigenform_werte(n: number): { max: number, punkte: [number, number, number, number][] } {
    //----------------------------------------------------------------------------------------------------
    // Dynamische Eigenform n (1-basiert) zeichnen und die gezeichneten Punkte sowie den Maßstab
    // (scalefactor = 0,1 slmax / max) zurückgeben (App-Test)
    const alt = [show_dyn_eigenformen, draw_dyn_eigenform, show_dyn_animate_eigenformen] as const
    show_dyn_eigenformen = true; draw_dyn_eigenform = n; show_dyn_animate_eigenformen = false
    efg_punkte = []
    try {
        drawsystem()
        return { max: maxValue_dyn_eigenform[n - 1], punkte: efg_punkte }
    } finally {
        efg_punkte = null;
        [show_dyn_eigenformen, draw_dyn_eigenform, show_dyn_animate_eigenformen] = alt
        drawsystem()
    }
}

//--------------------------------------------------------------------------------------------------------
function starres_ende_global(knoten: number, ende: number, uS: number[], wS: number[]) {
    //----------------------------------------------------------------------------------------------------
    // Die Verschiebungen der starren Enden liegen im Koordinatensystem des Knotens vor (gedrehtes Lager), zum Zeichnen
    // in die globalen Richtungen drehen
    const ur = uS[ende], wr = wS[ende]
    uS[ende] = node[knoten].co * ur + node[knoten].si * wr
    wS[ende] = -node[knoten].si * ur + node[knoten].co * wr
}

//--------------------------------------------------------------------------------------------------------
function elastischer_anfang(ielem: number): [number, number] {
    //----------------------------------------------------------------------------------------------------
    // Anfang des elastischen Teils (x = 0 der Biegelinie): Stabanfang plus starres Ende aL (nur beim Biegestab)
    let aL = 0.0
    if (System === 0 && biegestab(stab[ielem].elTyp)) aL = stab[ielem].aL
    return [stab[ielem].x1 + stab[ielem].cosinus * aL, stab[ielem].z1 + stab[ielem].sinus * aL]
}

// App-Test: gezeichnete Punkte einer Verformungsfigur [Element, x, x0, z0 (unverformt), X, Z (gezeichnet)] in Metern
let figur_punkte: number[][] | null = null
let figur_massstab = 0.0       // Maßstab der zuletzt gezeichneten Figur (ohne Zeitverlauf)
// dazu die starren Enden [Element, Ende 1/2, X, Z am Knoten, X, Z am elastischen Teil]
let figur_starr: number[][] | null = null

//--------------------------------------------------------------------------------------------------------
export function figur_werte(art: string, lastfall = 1): { massstab: number, punkte: number[][], starr: number[][] } {
    //----------------------------------------------------------------------------------------------------
    // Eine Verformungsfigur zeichnen und die gezeichneten Punkte zurückgeben (App-Test), jeweils erste Eigenform;
    // lastfall wie in der Auswahl der Grafik (Lastfälle, dann Kombinationen): 'statisch' (mit Maßstab), 'zeitverlauf'
    // (gewählter Zeitpunkt), 'dyn_eigenform', 'knickfigur', 'schiefstellung', 'vorverformung', 'bodenpressung',
    // 'dyn_animation' = Linien der animierten Eigenform zum größten Ausschlag, in Pixeln, 'zuwachs' = 'statisch' als Zuwachs der Bauphase,
    // 'gesamt' = 'statisch' mit Schiefstellung und Stabvorverformung
    // 'starr_moment': je Stab die Momente der starren Enden [Element, 0, Knoten, elastischer Anfang, Ende, Knoten]
    if (art === 'starr_moment') {
        const momente: number[][] = []
        for (let ielem = 0; ielem < nelem; ielem++) {
            const M = sg_starre_enden(ielem, lastfall - 1, 0)
            if (M) momente.push([ielem + 1, 0, ...M])
        }
        return { massstab: 1.0, punkte: [], starr: momente }
    }
    const alt = [show_verformungen, show_dyn_eigenformen, show_eigenformen, show_schiefstellung, show_stabvorverformung,
        show_bodenpressung, draw_dyn_eigenform, draw_eigenform, draw_lastfall, bau_zuwachs, show_gesamtverformung, show_dyn_animate_eigenformen] as const
    show_verformungen = art === 'zeitverlauf' || art === 'statisch' || art === 'zuwachs' || art === 'gesamt'
    show_gesamtverformung = art === 'gesamt'
    bau_zuwachs = art === 'zuwachs'
    show_dyn_eigenformen = art === 'dyn_eigenform' || art === 'dyn_animation'
    show_dyn_animate_eigenformen = art === 'dyn_animation'
    show_eigenformen = art === 'knickfigur'
    show_schiefstellung = art === 'schiefstellung'
    show_stabvorverformung = art === 'vorverformung'
    show_bodenpressung = art === 'bodenpressung'
    if (art !== 'zeitverlauf') {
        draw_dyn_eigenform = 1; draw_eigenform = 1; draw_lastfall = lastfall
    }
    figur_punkte = []
    figur_starr = []
    try {
        drawsystem()
        let massstab = figur_massstab
        if (art === 'zeitverlauf') massstab = zv_massstab_u()
        if (art === 'dyn_animation') {
            figur_punkte = []
            for (let n = 0; n < anim_linien.length; n++) {
                const p = anim_linien[n]
                for (let i = 0; i < p.length; i += 4) figur_punkte.push([n + 1, 0, p[i], p[i + 1], p[i] + p[i + 2], p[i + 1] + p[i + 3]])
            }
        }
        return { massstab: massstab, punkte: figur_punkte, starr: figur_starr }
    } finally {
        figur_punkte = null
        figur_starr = null;
        [show_verformungen, show_dyn_eigenformen, show_eigenformen, show_schiefstellung, show_stabvorverformung,
            show_bodenpressung, draw_dyn_eigenform, draw_eigenform, draw_lastfall, bau_zuwachs, show_gesamtverformung, show_dyn_animate_eigenformen] = alt
        drawsystem()
    }
}

//--------------------------------------------------------------------------------------------------------
export function bau_grafik_werte(komb: number, zuwachs: boolean): { stab: number[], M: number[][], verf: number[], lager: string[] } {
    //----------------------------------------------------------------------------------------------------
    // Bauzustände (App-Test): Kombination komb (1-basiert) mit Verformungen und Momentenlinie zeichnen (wirft bei
    // Fehlern) und die gezeichneten Werte zurückgeben: Status je Stab, M am Anfang/Ende, größte Verschiebung [mm],
    // Lager „Knoten: gesetzt Ax Az My“
    const alt = [draw_lastfall, bau_zuwachs, show_verformungen, show_momentenlinien] as const
    draw_lastfall = komb; bau_zuwachs = zuwachs; show_verformungen = true; show_momentenlinien = true
    try {
        drawsystem()
        const k = bau_ikomb(), a = bau_ausgang()
        const stab: number[] = [], M: number[][] = [], verf: number[] = []
        for (let ie = 0; ie < nelem; ie++) {
            stab.push(bau_stab_status(ie, k))
            if (!bau_aktiv(ie, k)) { M.push([]); verf.push(NaN); continue }
            const z = bau_sg_zeilen(ie, komb - 1, a, true, true)
            M.push([z[0].M, z[z.length - 1].M])
            const n = element[ie].nTeilungen
            const uu = new Array(n), ww = new Array(n), pp = new Array(n)
            element[ie].get_elementSchnittgroesse_u_w_phi(uu, ww, pp, komb - 1, false)
            bau_verformung_abziehen(ie, komb - 1, a, uu, ww, pp, false)
            let m = 0.0
            for (let i = 0; i < n; i++) m = Math.max(m, Math.hypot(uu[i], ww[i]))
            verf.push(m * 1000.0)
        }
        const lager: string[] = []
        for (let i = 0; i < nnodes; i++) {
            if (!node[i].L_org.some((l: number) => l !== 0)) continue
            const w = [0, 1, 2].map((j) => lagerkraefte._(i, j, komb - 1) - (a >= 0 ? lagerkraefte._(i, j, a) : 0.0))
            lager.push((i + 1) + ': ' + (bau_lager_gesetzt(i, k) ? 'gesetzt' : 'fehlt') + ' ' + w.map((v) => v.toFixed(3)).join(' '))
        }
        return { stab, M, verf, lager }
    } finally {
        [draw_lastfall, bau_zuwachs, show_verformungen, show_momentenlinien] = alt
    }
}

//--------------------------------------------------------------------------------------------------------
function zv_knotenverschiebung(ik: number, i: number): number[] {
    //----------------------------------------------------------------------------------------------------
    // Verschiebungen u, w und Drehung phi des Knotens ik zum Zeitpunkt t_i, im Koordinatensystem des Knotens
    // (gedrehtes Lager), mit statischem Ausgangszustand
    const z = zv_erg!
    const werte_k = [0.0, 0.0, 0.0]
    for (let j = 0; j < 3; j++) {
        const ieq = node[ik].L[j]
        if (z.statik) werte_k[j] = z.statik.knoten[ik][j]
        if (ieq >= 0) {
            for (let n = 0; n < z.q.length; n++) werte_k[j] += z.formen[n][ieq] * z.q[n][i]
        }
    }
    return werte_k
}

//--------------------------------------------------------------------------------------------------------
function achsarme(ielem: number): number[][] {
    //----------------------------------------------------------------------------------------------------
    // Schwerachse neben den Knoten: Linien [x, z, x, z] vom Knoten zur Schwerachse
    const v = stab[ielem].achsversatz
    const arme: number[][] = []
    if (!v) return arme
    if (v[0] !== 0.0 || v[1] !== 0.0) arme.push([stab[ielem].x1 - v[0], stab[ielem].z1 - v[1], stab[ielem].x1, stab[ielem].z1])
    if (v[2] !== 0.0 || v[3] !== 0.0) arme.push([stab[ielem].x2 - v[2], stab[ielem].z2 - v[3], stab[ielem].x2, stab[ielem].z2])
    return arme
}

//--------------------------------------------------------------------------------------------------------
function starrer_arm(ielem: number, ende: number): [number, number] {
    //----------------------------------------------------------------------------------------------------
    // Vom Knoten zum elastischen Stabanfang (ende 0) bzw. Stabende (1), global: starres Ende und Versatz der Schwerachse (Voute)
    const co = stab[ielem].cosinus, si = stab[ielem].sinus
    const versatz = (element[ielem] as any).achsversatz ?? [0.0, 0.0, 0.0, 0.0]
    if (ende === 0) return [versatz[0] + stab[ielem].aL * co, versatz[1] + stab[ielem].aL * si]
    return [versatz[2] - stab[ielem].aR * co, versatz[3] - stab[ielem].aR * si]
}

//--------------------------------------------------------------------------------------------------------
function starre_enden_punkte(ielem: number, verschiebung: (ik: number) => number[], sf: number): number[][] {
    //----------------------------------------------------------------------------------------------------
    // Starre Stabenden in einer Verformungsfigur: gerade Linie vom verschobenen Knoten, um die überhöhte Knotendrehung
    // geneigt (linearisiert wie bei den statischen Verformungen). verschiebung(ik) = u, w, phi des Knotens ik in seinem
    // Koordinatensystem (gedrehtes Lager). Je Ende [Ende 1/2, x, z Knoten, x, z elastischer Teil (unverformt),
    // X, Z Knoten, X, Z elastischer Teil (verformt)]
    const enden: number[][] = []
    if (System !== 0 || !biegestab(stab[ielem].elTyp)) return enden
    for (let ende = 0; ende < 2; ende++) {
        const [ax, az] = starrer_arm(ielem, ende)
        if (ax === 0.0 && az === 0.0) continue
        let ik = element[ielem].nod1
        if (ende === 1) ik = element[ielem].nod2
        const xk = node[ik].x, zk = node[ik].z
        const [ur, wr, phi] = verschiebung(ik)
        const u = node[ik].co * ur + node[ik].si * wr          // global
        const w = -node[ik].si * ur + node[ik].co * wr
        const x0 = xk + ax, z0 = zk + az
        enden.push([ende + 1, xk, zk, x0, z0, xk + u * sf, zk + w * sf, x0 + (u + phi * az) * sf, z0 + (w - phi * ax) * sf])
    }
    return enden
}

//--------------------------------------------------------------------------------------------------------
function versetzung_verbinden(two: Two, ielem: number, lf_index: number, u: number[], w: number[], sf: number) {
    //----------------------------------------------------------------------------------------------------
    // Versetzung: gestrichelte Verbindung der beiden Schnittufer in der Biegelinie (u, w an den Ausgabestellen des Elements).
    // Der Knoten liegt am anderen Ufer, sein Weg ist der des Stabendes ohne den Sprung dispL0
    const sprung = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
    for (let ieload = 0; ieload < neloads; ieload++) {
        const last = eload[ieload]
        if (last.element !== ielem || last.art !== 11) continue
        let faktor: number
        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (lf_index < nlastfaelle) faktor = last.lf - 1 === lf_index ? 1.0 : 0.0
            else faktor = kombiTabelle[lf_index - nlastfaelle][last.lf - 1]
        } else {
            faktor = kombiTabelle[lf_index][last.lf - 1]
        }
        for (let i = 0; i < 6; i++) sprung[i] += faktor * last.dispL0[i]
    }
    const e = element[ielem]
    const co = stab[ielem].cosinus, si = stab[ielem].sinus
    for (let ende = 0; ende < 2; ende++) {
        const du = sprung[3 * ende], dw = sprung[3 * ende + 1]
        if (du === 0.0 && dw === 0.0) continue
        const i = ende === 0 ? 0 : e.nTeilungen - 1
        const s = stab[ielem].aL + e.x_[i]
        const x0 = stab[ielem].x1 + co * s, z0 = stab[ielem].z1 + si * s
        const punkt = (ul: number, wl: number) => [tr.xPix(x0 + (co * ul - si * wl) * sf), tr.zPix(z0 + (si * ul + co * wl) * sf)]
        const [xa, za] = punkt(u[i], w[i])
        const [xb, zb] = punkt(u[i] - du, w[i] - dw)
        const line = two.makeLine(xa, za, xb, zb)
        line.linewidth = 2 / devicePixelRatio
        line.dashes = [6, 4]
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_starre_enden(two: Two, ielem: number, verschiebung: (ik: number) => number[], sf: number, breite: number) {
    //----------------------------------------------------------------------------------------------------
    for (const [ende, , , , , xa, za, xe, ze] of starre_enden_punkte(ielem, verschiebung, sf)) {
        const line = two.makeLine(tr.xPix(xa), tr.zPix(za), tr.xPix(xe), tr.zPix(ze))
        line.linewidth = breite                                // dicker als die Biegelinie
        figur_starr?.push([ielem + 1, ende, xa, za, xe, ze])
    }
}

//--------------------------------------------------------------------------------------------------------
function anim_starre_enden(two: Two, ielem: number, verschiebung: (ik: number) => number[], sf: number) {
    //----------------------------------------------------------------------------------------------------
    // animierte Eigenform: die Linien zeichnet anim_bild(), hier nur die Punkte sammeln, dazu die Hüllkurve
    for (const [, xk, zk, x0, z0, xa, za, xe, ze] of starre_enden_punkte(ielem, verschiebung, sf)) {
        const x1 = tr.xPix(xk), z1 = tr.zPix(zk), x2 = tr.xPix(x0), z2 = tr.zPix(z0)
        const dx1 = tr.xPix(xa) - x1, dz1 = tr.zPix(za) - z1
        const dx2 = tr.xPix(xe) - x2, dz2 = tr.zPix(ze) - z2
        anim_linien.push([x1, z1, dx1, dz1, x2, z2, dx2, dz2])
        if (show_dyn_huellkurve) {
            for (const v of [1.0, -1.0]) {
                const l = two.makeLine(x1 + v * dx1, z1 + v * dz1, x2 + v * dx2, z2 + v * dz2)
                l.stroke = '#888888'; l.linewidth = 1.5; l.dashes = [6, 4]
            }
        }
    }
}

//--------------------------------------------------------------------------------------------------------
function knotenverschiebung(ik: number, wert: (ieq: number) => number): number[] {
    //----------------------------------------------------------------------------------------------------
    // u, w, phi des Knotens ik aus einem Vektor des Gleichungssystems (Eigenform, Schiefstellung), festgehalten = 0
    const werte_k = [0.0, 0.0, 0.0]
    for (let j = 0; j < 3; j++) {
        const ieq = node[ik].L[j]
        if (ieq >= 0) werte_k[j] = wert(ieq)
    }
    return werte_k
}

//--------------------------------------------------------------------------------------------------------
export function zv_zustand_werte(): { t: number, knoten: number[][], stab: number[][], lager: number[][], federn: { name: string, s: number, F: number, zustand: string, klasse: string }[] } | null {
    //----------------------------------------------------------------------------------------------------
    // Zustand zum gewählten Zeitpunkt, wie er gezeichnet wird (App-Test): Knotenverschiebungen u, w, phi,
    // Stabendgrößen Na, Va, Ma, Ne, Ve, Me, Lagerkräfte
    const z = zv_erg
    if (!z) return null
    const i = Math.min(zv_zeit.i, z.t.length - 1)
    const knoten = node.slice(0, nnodes).map((_, ik) => zv_knotenverschiebung(ik, i))
    const stab_w = z.stab.map((_, e) => [0, 1, 2, 3, 4, 5].map((c) => zv_summe(z.stab_modal, e, c, i) + pdelta_stab(z.pdelta, e, c, i) + (z.statik ? z.statik.stab[e][c] : 0.0)))
    const lager = z.lager.map((_, k) => [0, 1, 2].map((j) => zv_summe(z.lager_modal, k, j, i) + pdelta_lager(z.pdelta, k, j, i) + (z.statik ? z.statik.lager[k][j] : 0.0)))
    const federn = z.federn.map((fe) => {
        const zst = fe.zustand_liste[fe.zustand[i]] ?? ''
        return { name: fe.name, s: fe.s[i], F: fe.F[i], zustand: zst, klasse: feder_klasse(zst) as string }
    })
    return { t: z.t[i], knoten: knoten, stab: stab_w, lager: lager, federn: federn }
}

//--------------------------------------------------------------------------------------------------------
function zv_statik_element(ielem: number): { x_: number[], u: number[], w: number[] } | null {
    //----------------------------------------------------------------------------------------------------
    // statischer Ausgangszustand eines Elements (einmal je Rechnung): lokale Verschiebungen an den Teilungspunkten
    const z = zv_erg
    if (!z || !z.statik) return null
    if (zv_cache.erg !== z) { zv_cache.erg = z; zv_cache.edispL = []; zv_cache.statik = [] }
    let st = zv_cache.statik[ielem]
    if (!st) {
        const el = element[ielem]
        const n = el.nTeilungen
        const u = new Array(n), w = new Array(n), phi = new Array(n)
        el.get_elementSchnittgroesse_u_w_phi(u, w, phi, z.statik.lf_index, false)
        st = { x_: el.x_.slice(0, n), u: u, w: w }
        zv_cache.statik[ielem] = st
    }
    return st
}

//--------------------------------------------------------------------------------------------------------
function zv_interpoliert(xs: number[], ws: number[], x: number): number {
    //----------------------------------------------------------------------------------------------------
    const n = Math.min(xs.length, ws.length)
    if (n === 0) return 0.0
    if (x <= xs[0]) return ws[0]
    for (let k = 1; k < n; k++) {
        if (x <= xs[k]) {
            const d = xs[k] - xs[k - 1]
            return d > 0.0 ? ws[k - 1] + (ws[k] - ws[k - 1]) * (x - xs[k - 1]) / d : ws[k]
        }
    }
    return ws[n - 1]
}

//--------------------------------------------------------------------------------------------------------
function zv_flaeche(two: Two, ielem: number, xs: number[], ws: number[], sf: number) {
    //----------------------------------------------------------------------------------------------------
    // Zustandslinie als Fläche über dem Stab (positiv blau, negativ rot, Vorzeichenwechsel aufgeteilt)
    const si = stab[ielem].sinus, co = stab[ielem].cosinus
    const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
    const achse = (x: number) => new Two.Anchor(tr.xPix(xs1 + x * co), tr.zPix(zs1 + x * si))
    const punkt = (x: number, w: number) => new Two.Anchor(tr.xPix(xs1 + x * co - si * w * sf), tr.zPix(zs1 + x * si + co * w * sf))
    let pts = [achse(xs[0])], vz = 0
    const raus = (x_end: number) => {
        pts.push(achse(x_end))
        if (vz !== 0 && pts.length > 2) {
            const f = two.makePath(pts)
            f.fill = vz > 0 ? '#00AEFF' : '#FF0000'
            f.opacity = opacity
        }
    }
    for (let k = 0; k < xs.length; k++) {
        const w = ws[k]
        if (k > 0 && ws[k - 1] * w < 0.0) {             // Vorzeichenwechsel zwischen k-1 und k
            const x0 = xs[k - 1] + (xs[k] - xs[k - 1]) * ws[k - 1] / (ws[k - 1] - w)
            raus(x0)
            pts = [achse(x0)]
            vz = 0
        }
        if (vz === 0 && w !== 0.0) vz = Math.sign(w)
        pts.push(punkt(xs[k], w))
    }
    raus(xs[xs.length - 1])
}

//--------------------------------------------------------------------------------------------------------
function zv_linie(two: Two, ielem: number, xs: number[], ws: number[], sf: number, farbe: string) {
    //----------------------------------------------------------------------------------------------------
    // Hüllkurve als dünne Linie über dem Stab
    const si = stab[ielem].sinus, co = stab[ielem].cosinus
    const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
    const anker = xs.map((x, k) => new Two.Anchor(tr.xPix(xs1 + x * co - si * ws[k] * sf), tr.zPix(zs1 + x * si + co * ws[k] * sf)))
    const l = two.makePath(anker)
    l.closed = false
    l.noFill()
    l.stroke = farbe
    l.linewidth = 2 / devicePixelRatio
}

//--------------------------------------------------------------------------------------------------------
function as_huelle_vorhanden(): boolean {
    //----------------------------------------------------------------------------------------------------
    const e = mm_erg
    return stadyn === 2 && e !== null && !e.fehler && e.huelle.length > 0
}

//--------------------------------------------------------------------------------------------------------
export function as_huelle_werte(c: number): { ielem: number, x: number[], max: number[], min: number[] }[] {
    //----------------------------------------------------------------------------------------------------
    // Hüllkurven des multimodalen Antwortspektrums, wie sie gezeichnet werden (auch App-Test): c = 0 N, 1 V, 2 M
    const e = mm_erg
    if (!e || e.fehler) return []
    const r: { ielem: number, x: number[], max: number[], min: number[] }[] = []
    e.huelle.forEach((h, ielem) => {
        if (h.x.length === 0) return
        const st = (p: number) => h.stat ? h.stat[p][c] : 0.0
        r.push({ ielem, x: h.x, max: h.x.map((_, p) => st(p) + h.E[p][c]), min: h.x.map((_, p) => st(p) - h.E[p][c]) })
    })
    return r
}

//--------------------------------------------------------------------------------------------------------
function draw_as_huelle(two: Two) {
    //----------------------------------------------------------------------------------------------------
    // multimodales Antwortspektrum (Schritt 3): Zustandslinie des Grundzustands als Fläche (falls gewählt),
    // max = stat + E blau und min = stat − E rot als Linien, beschriftet mit dem betragsgrößten Wert je Linie
    const e = mm_erg!
    show_lasten_temp = false
    const c = show_momentenlinien ? 2 : (show_querkraftlinien ? 1 : 0)
    const linien = as_huelle_werte(c)
    let smax = 0.0
    for (const l of linien) for (let p = 0; p < l.x.length; p++) smax = Math.max(smax, Math.abs(l.max[p]), Math.abs(l.min[p]))
    const sf = smax > 0.0 ? 0.05 * slmax / smax * scaleFactor_panel : 0.0
    const fk = faktor_einheit_kraft
    const unit = unit_force === '' ? '' : (show_momentenlinien ? unit_moment_grafik : unit_force_grafik)
    const beschriften = (ielem: number, x: number, w: number, farbe: string, vor: string, oben: boolean) => {
        const si = stab[ielem].sinus, co = stab[ielem].cosinus
        const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
        const px = tr.xPix(xs1 + x * co - si * w * sf), pz = tr.zPix(zs1 + x * si + co * w * sf)
        werte.push(new TWerte())
        werte[index_werte].x = px
        werte[index_werte].z = pz
        werte[index_werte].wert = vor + myFormat(w * fk, 1, 2) + ' ' + unit
        index_werte++
        if (Math.abs(w) > 1e-6 * smax) {
            // vom Stab weg ausgerichtet (wie beim Zeitverlauf), max über, min unter dem Punkt
            const dx = px - tr.xPix(xs1 + x * co), dz = pz - tr.zPix(zs1 + x * si)
            const txt = two.makeText(vor + myFormat(w * fk, 1, 2) + ' ' + unit, px, pz, style_txt)
            if (Math.abs(dx) >= Math.abs(dz)) txt.alignment = dx < 0.0 ? 'right' : 'left'
            else txt.alignment = 'left'
            txt.baseline = oben ? 'bottom' : 'top'
            txt.fill = farbe
        }
    }
    if (sf > 0.0) {
        for (const l of linien) {
            const ielem = l.ielem
            if (ielem >= nelem || !stab[ielem].isActive || !element[ielem].isActive) continue
            const h = e.huelle[ielem]
            if (h.stat) zv_flaeche(two, ielem, h.x, h.stat.map((w) => w[c]), sf)
            zv_linie(two, ielem, l.x, l.max, sf, '#0b3d91')
            zv_linie(two, ielem, l.x, l.min, sf, '#8b0000')
            // beschriftet: betragsgrößter Wert jeder Linie
            let kmax = 0, kmin = 0
            for (let k = 1; k < l.x.length; k++) {
                if (Math.abs(l.max[k]) > Math.abs(l.max[kmax])) kmax = k
                if (Math.abs(l.min[k]) > Math.abs(l.min[kmin])) kmin = k
            }
            beschriften(ielem, l.x[kmax], l.max[kmax], '#0b3d91', 'max ', true)
            beschriften(ielem, l.x[kmin], l.min[kmin], '#8b0000', 'min ', false)
        }
    }
    {
        const [x_min, , , z_max] = tr.getMinMax()
        const rand = tr.World0(30)
        const text = msg('Antwortspektrum') + ' ' + e.ueberlagerung + ': max/min = ' + (e.statik ? e.statik.name + ' ± E' : '± E')
        const txt = two.makeText(text, tr.xPix(x_min + 2 * rand), tr.zPix(z_max - rand / devicePixelRatio), style_txt)
        txt.fill = '#000000'
        txt.baseline = 'bottom'
        txt.alignment = 'left'
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_zv_zustand(two: Two) {
    //----------------------------------------------------------------------------------------------------
    // Stufe 5c: Verformung und Zustandslinien zum gewählten Zeitpunkt t_i: statischer Ausgangszustand (falls
    // gewählt) plus Summe der Eigenformen mal q_n(t_i), dazu Elementlasten der Kraftanregung mal f(t_i) und die
    // Trägheitskräfte der Stabmasse. Der übrige dynamische Anteil der Schnittgrößen verläuft zwischen
    // den Stabenden linear, der statische wie in der Statik. Wahlweise die Hüllkurven
    // (max/min über t) als Linien. Die Maßstäbe gelten für den ganzen Zeitverlauf.
    const z = zv_erg
    if (!z) return
    const i = Math.min(zv_zeit.i, z.t.length - 1)
    const nm = z.q.length
    const qi = z.q.map((q) => q[i])

    if (show_verformungen) {
        const sf = zv_massstab_u()
        const edispL = new Array(6)
        const Nu = new Array(2), Nw = new Array(4)
        for (let ielem = 0; ielem < nelem; ielem++) {
            if (!stab[ielem].isActive || !element[ielem].isActive) continue
            const modal = zv_edispL(ielem)
            edispL.length = 6
            for (let k = 0; k < modal[0].length; k++) {
                let s = 0.0
                for (let n = 0; n < nm; n++) s += modal[n][k] * qi[n]
                edispL[k] = s
            }
            const st = zv_statik_element(ielem)
            const fest = z.fest[ielem]
            const el = element[ielem]
            const sl = el.sl, eta = el.eta, nenner = sl ** 3 + 12 * eta * sl
            const balken = System === 0 && biegestab(stab[ielem].elTyp)
            const nt = Math.max(el.nTeilungen || nelTeilungen, 4)
            const [xs1, zs1] = elastischer_anfang(ielem)
            draw_starre_enden(two, ielem, (ik) => zv_knotenverschiebung(ik, i), sf, 5 / devicePixelRatio)
            let xx1 = 0.0, zz1 = 0.0, xx2 = 0.0, zz2 = 0.0, maxU = 0.0, x_max = 0.0, z_max = 0.0, xmem = 0.0, zmem = 0.0
            for (let k = 0; k <= nt; k++) {
                const x = sl * k / nt
                let u: number, w: number
                if (balken) {
                    Nu[0] = 1.0 - x / sl; Nu[1] = x / sl
                    Nw[0] = (2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x + sl ** 3 + 12 * eta * sl) / nenner;
                    Nw[1] = -((sl * x ** 3 + (-2 * sl ** 2 - 6 * eta) * x ** 2 + (sl ** 3 + 6 * eta * sl) * x) / nenner);
                    Nw[2] = -((2 * x ** 3 - 3 * sl * x ** 2 - 12 * eta * x) / nenner);
                    Nw[3] = -((sl * x ** 3 + (6 * eta - sl ** 2) * x ** 2 - 6 * eta * sl * x) / nenner);
                    u = Nu[0] * edispL[0] + Nu[1] * edispL[3]
                    w = Nw[0] * edispL[1] + Nw[1] * edispL[2] + Nw[2] * edispL[4] + Nw[3] * edispL[5]
                    const uw = el.uw_lokal(edispL, x); if (uw) [u, w] = uw     // Schichtenstab: mit inneren FG
                } else {
                    u = (1.0 - x / sl) * edispL[0] + x / sl * edispL[2]
                    w = (1.0 - x / sl) * edispL[1] + x / sl * edispL[3]
                }
                if (st) { u += zv_interpoliert(st.x_, st.u, x); w += zv_interpoliert(st.x_, st.w, x) }   // statische Biegelinie
                if (fest && z.f) {                                         // Elementlasten der Kraftanregung
                    u += zv_interpoliert(fest.x, fest.u, x) * z.f[i]
                    w += zv_interpoliert(fest.x, fest.w, x) * z.f[i]
                }
                const uG = el.cosinus * u - el.sinus * w
                const wG = el.sinus * u + el.cosinus * w
                xx1 = xx2; zz1 = zz2
                const x0 = xs1 + x * el.cosinus, z0 = zs1 + x * el.sinus     // Punkt auf der unverformten Stabachse
                xx2 = tr.xPix(x0 + uG * sf)
                zz2 = tr.zPix(z0 + wG * sf)
                figur_punkte?.push([ielem + 1, x, x0, z0, x0 + uG * sf, z0 + wG * sf])
                if (k > 0) {
                    const line = two.makeLine(xx1, zz1, xx2, zz2)
                    line.linewidth = 3 / devicePixelRatio
                }
                const d = Math.hypot(uG, wG)
                if (d > maxU) {
                    maxU = d; x_max = xx2; z_max = zz2
                    xmem = tr.xPix(x0); zmem = tr.zPix(z0)
                }
                werte.push(new TWerte())
                werte[index_werte].x = xx2
                werte[index_werte].z = zz2
                werte[index_werte].wert = myFormat(d * 1000.0, 2, 3) + ' mm'
                index_werte++
            }
            if (show_labels && maxU > 0.0) {
                const pfeil = two.makeArrow(xmem, zmem, x_max, z_max, 10)
                pfeil.stroke = '#D3D3D3'
                const txt = two.makeText(myFormat(maxU * 1000.0, 2, 3) + ' mm', x_max, z_max, style_txt)
                txt.alignment = 'left'
                txt.baseline = 'top'
            }
        }
    }

    if (show_momentenlinien || show_querkraftlinien || show_normalkraftlinien) {
        show_lasten_temp = false
        const c = show_momentenlinien ? 2 : (show_querkraftlinien ? 1 : 0)     // N, V, M; am Ende + 3
        // Maßstab aus Hülle und Stabenden über den ganzen Zeitverlauf
        let smax = 0.0
        for (const st of z.stab) for (const e of [st[c], st[c + 3]]) if (Number.isFinite(e.max)) smax = Math.max(smax, Math.abs(e.max), Math.abs(e.min))
        for (const h of z.huelle) for (const w of h.werte) if (Number.isFinite(w[c].max)) smax = Math.max(smax, Math.abs(w[c].max), Math.abs(w[c].min))
        const sf = smax > 0.0 ? 0.05 * slmax / smax * scaleFactor_panel : 0.0
        const fk = faktor_einheit_kraft
        const unit = unit_force === '' ? '' : (show_momentenlinien ? unit_moment_grafik : unit_force_grafik)
        const si_ = (ielem: number) => stab[ielem].sinus, co_ = (ielem: number) => stab[ielem].cosinus
        // Hüllkurvenwerte (farbe gesetzt) in Linienfarbe mit max/min davor; Texte vom Stab weg ausgerichtet, die
        // Hüllkurvenwerte über, die Zustandswerte unter dem Punkt bzw. auf der anderen Seite, damit sie sich nicht decken
        const beschriften = (ielem: number, x: number, w: number, immer: boolean, farbe = '', vor = '') => {
            const xs1 = stab[ielem].x1 + co_(ielem) * stab[ielem].aL, zs1 = stab[ielem].z1 + si_(ielem) * stab[ielem].aL
            const px = tr.xPix(xs1 + x * co_(ielem) - si_(ielem) * w * sf), pz = tr.zPix(zs1 + x * si_(ielem) + co_(ielem) * w * sf)
            const dx = px - tr.xPix(xs1 + x * co_(ielem)), dz = pz - tr.zPix(zs1 + x * si_(ielem))
            werte.push(new TWerte())
            werte[index_werte].x = px
            werte[index_werte].z = pz
            werte[index_werte].wert = myFormat(w * fk, 1, 2) + ' ' + unit
            index_werte++
            if ((show_labels || immer) && Math.abs(w) > 1e-6 * smax) {
                const txt = two.makeText((vor ? vor + myFormat(w * fk, 1, 2) : myFormat(Math.abs(w * fk), 1, 2)) + ' ' + unit, px, pz, style_txt)
                if (Math.abs(dx) >= Math.abs(dz)) {
                    txt.alignment = dx < 0.0 ? 'right' : 'left'
                    txt.baseline = farbe ? 'bottom' : 'top'
                } else {
                    txt.alignment = farbe ? 'right' : 'left'
                    txt.baseline = dz < 0.0 ? 'bottom' : 'top'
                }
                if (farbe) txt.fill = farbe
            }
        }
        for (let ielem = 0; ielem < nelem; ielem++) {
            if (!stab[ielem].isActive || !element[ielem].isActive || ielem >= z.stab.length || sf === 0.0) continue
            const sl = element[ielem].sl
            const a = zv_summe(z.stab_modal, ielem, c, i) + pdelta_stab(z.pdelta, ielem, c, i)           // dynamisch
            const b = zv_summe(z.stab_modal, ielem, c + 3, i) + pdelta_stab(z.pdelta, ielem, c + 3, i)
            const h = z.huelle[ielem]
            const xs = h && h.x.length > 0 ? h.x : [0.0, sl]
            const fest = z.fest[ielem]                                 // gleiche Stellen wie xs
            const traegheit = z.traegheit[ielem]                       // ebenso
            const ws = xs.map((x, k) => {
                const xi_ = sl > 0.0 ? Math.min(Math.max(x / sl, 0.0), 1.0) : 0.0
                const stat = h && h.x.length > 0 ? h.stat[k][c] : 0.0
                let last = 0.0                                             // Elementlasten der Kraftanregung
                if (fest && z.f) last = fest.dSG[k][c] * z.f[i]
                let masse = 0.0                                            // Trägheitskräfte der Stabmasse
                if (traegheit) {
                    for (let j = 0; j < traegheit.nr.length; j++) masse += traegheit.dSG[j][k][c] * qi[traegheit.nr[j]]
                }
                return stat + (1.0 - xi_) * a + xi_ * b + last + masse
            })
            zv_flaeche(two, ielem, xs, ws, sf)
            beschriften(ielem, xs[0], ws[0], false)
            beschriften(ielem, xs[xs.length - 1], ws[ws.length - 1], false)
            // innere Extremwerte des Zustands (gekrümmt nur mit statischem Anteil, Elementlasten oder Stabmasse)
            for (let k = 1; k < xs.length - 1; k++) {
                if ((ws[k] > ws[k - 1] && ws[k] >= ws[k + 1]) || (ws[k] < ws[k - 1] && ws[k] <= ws[k + 1])) beschriften(ielem, xs[k], ws[k], false)
            }
            if (zv_huellkurven && h && h.x.length > 0) {
                const wmax = h.werte.map((w) => w[c].max), wmin = h.werte.map((w) => w[c].min)
                zv_linie(two, ielem, h.x, wmax, sf, '#0b3d91')
                zv_linie(two, ielem, h.x, wmin, sf, '#8b0000')
                // beschriftet: betragsgrößter Wert jeder Linie
                let kmax = 0, kmin = 0
                for (let k = 1; k < h.x.length; k++) { if (wmax[k] > wmax[kmax]) kmax = k; if (wmin[k] < wmin[kmin]) kmin = k }
                beschriften(ielem, h.x[kmax], wmax[kmax], true, '#0b3d91', 'max ')
                beschriften(ielem, h.x[kmin], wmin[kmin], true, '#8b0000', 'min ')
            }
        }
    }

    draw_stosskoerper(two)

    // Zeitpunkt unten links (wie die Frequenz bei den Eigenformen)
    {
        const [x_min, , , z_max] = tr.getMinMax()
        const rand = tr.World0(30)
        let text = zv_zeit_text()
        if (zv_absolut) text += zv_bodenversatz() ? ', ' + msg('absolute Bewegung (System um u_g verschoben)') : ', ' + msg('keine Bodenverschiebung in der Aufzeichnung')
        const txt = two.makeText(text, tr.xPix(x_min + 2 * rand), tr.zPix(z_max - rand / devicePixelRatio), style_txt)
        txt.fill = '#000000'
        txt.baseline = 'bottom'
        txt.alignment = 'left'
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_knotenmassen(two: Two) {
    //----------------------------------------------------------------------------------------------------
    for (let i = 0; i < nnodalMass; i++) {
        let inode = nodalmass[i].node
        let x = Math.round(tr.xPix(node[inode].x));
        let z = Math.round(tr.zPix(node[inode].z));
        let circle = two.makeCircle(x, z, 14, 20)
        circle.fill = '#ff3333'

    }
}

//--------------------------------------------------------------------------------------------------------
function draw_elementlasten(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let x1: number, x2: number, z1: number, z2: number, si: number, co: number
    let dp: number, pMax: number, pMin: number
    let a: number, ax_projektion: number, az_projektion: number
    let aL: number, aR: number
    let a_spalt: number
    let pL: number, pR: number
    let x = Array(4), z = Array(4), xtr = Array(4), ztr = Array(4)

    let xpix: number, zpix: number, scalefactor = 1.0, nLoop = 0   //  lf_index = 0
    let iLastfall = draw_lastfall
    let fact = Array(nlastfaelle)
    let lf_show = Array(nlastfaelle)

    const color_load = '#9ba4d0';

    if (THIIO_flag === 0 && matprop_flag === 0) {     // lineare Rechnung: Lastfälle, dann Kombinationen
        if (iLastfall <= nlastfaelle) {
            nLoop = 1
            fact[0] = 1.0
            lf_show[0] = draw_lastfall - 1
            scalefactor = slmax / 20 / maxValue_eload[draw_lastfall - 1]

        } else if (iLastfall <= nlastfaelle + nkombinationen) {
            let ikomb = iLastfall - 1 - nlastfaelle
            console.log("Kombination THIO, ikomb: ", ikomb, maxValue_eload_komb[ikomb])
            scalefactor = slmax / 20 / maxValue_eload_komb[ikomb]
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    console.log("kombitabelle", i, ikomb, kombiTabelle[ikomb][i])
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }
        } else {
            nLoop = 0
        }
    }
    else if (THIIO_flag === 1 || matprop_flag > 0) {   // Th. II. O. oder nichtlinear: nur Kombinationen

        if (iLastfall <= nkombinationen) {
            let ikomb = iLastfall - 1
            scalefactor = slmax / 20 / maxValue_eload_komb[ikomb]
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }

        } else {
            nLoop = 0
        }
    }




    for (let ielem = 0; ielem < nelem; ielem++) {

        if (!stab[ielem].isActive) continue
        if (flag_eingabe !== 0 && !bau_aktiv(ielem, bau_ikomb())) continue     // Bauzustände

        a = slmax / 100.
        a_spalt = a
        ax_projektion = 0.0
        az_projektion = 0.0

        aL = stab[ielem].aL
        aR = stab[ielem].aR

        si = stab[ielem].sinus
        co = stab[ielem].cosinus

        x1 = stab[ielem].x1 + co * aL;
        z1 = stab[ielem].z1 + si * aL;
        x2 = stab[ielem].x2 - co * aR;
        z2 = stab[ielem].z2 - si * aR;

        for (let iLoop = 0; iLoop < nLoop; iLoop++) {

            for (let ieload = 0; ieload < neloads; ieload++) {

                if ((eload[ieload].element === ielem) && (eload[ieload].lf - 1 === lf_show[iLoop])) {

                    if (eload[ieload].art === 0) {

                        pL = eload[ieload].pL * scalefactor * fact[iLoop]
                        pR = eload[ieload].pR * scalefactor * fact[iLoop]

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        a += Math.abs(pMin)

                        x[0] = x1 + si * a; z[0] = z1 - co * a;
                        x[1] = x2 + si * a; z[1] = z2 - co * a;
                        x[2] = x[1] + si * pR; z[2] = z[1] - co * pR;
                        x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;


                        //console.log("pL...", pL, pR, x, z)

                        var vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = two.makePath(vertices);
                        flaeche.fill = color_load;
                        flaeche.opacity = opacity

                        if (Math.abs(pL) > 0.0) draw_arrow(two, tr, x[3], z[3], x[0], z[0], style_pfeil)
                        if (Math.abs(pR) > 0.0) draw_arrow(two, tr, x[2], z[2], x[1], z[1], style_pfeil)

                        if (eload[ieload].pL === eload[ieload].pR) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = stab[ielem].alpha
                        } else {
                            xpix = xtr[3] + 5
                            zpix = ztr[3] - 5
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'

                            xpix = xtr[2] + 5
                            zpix = ztr[2] - 5
                            str = myFormat(Math.abs(eload[ieload].pR * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                        }

                        dp = pMax // - pMin
                        a = a + dp + a_spalt
                    }

                    else if (eload[ieload].art === 1) {      // Streckenlast z-Richtung

                        pL = eload[ieload].pL * scalefactor * fact[iLoop]
                        pR = eload[ieload].pR * scalefactor * fact[iLoop]

                        if (!(eload[ieload].lf === 1 && eload[ieload].pL === 0.0 && eload[ieload].pR === 0.0)) {

                            pMax = Math.max(0.0, pL, pR)
                            pMin = Math.min(0.0, pL, pR)

                            a += Math.abs(pMin)   //* co

                            x[0] = x1 + si * a; z[0] = z1 - a * co;    // /
                            x[1] = x2 + si * a; z[1] = z2 - a * co;
                            x[2] = x[1]; z[2] = z[1] - pR;
                            x[3] = x[0]; z[3] = z[0] - pL;


                            //console.log("pL...", pL, pR, pMax, pMin, x, z)

                            var vertices = [];
                            for (let i = 0; i < 4; i++) {
                                xtr[i] = tr.xPix(x[i])
                                ztr[i] = tr.zPix(z[i])
                                vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                            }

                            let flaeche = two.makePath(vertices);
                            flaeche.fill = color_load;
                            flaeche.opacity = opacity

                            if (Math.abs(pL) > 0.0) draw_arrow(two, tr, x[3], z[3], x[0], z[0], style_pfeil)
                            if (Math.abs(pR) > 0.0) draw_arrow(two, tr, x[2], z[2], x[1], z[1], style_pfeil)

                            if (eload[ieload].pL === eload[ieload].pR) {
                                xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                                zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                                let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                                let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                                txt.alignment = 'center'
                                txt.baseline = 'middle'
                                txt.rotation = stab[ielem].alpha

                            } else {
                                xpix = xtr[3] + 5
                                zpix = ztr[3] - 5
                                let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                                let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                                txt.alignment = 'left'
                                txt.baseline = 'top'

                                xpix = xtr[2] + 5
                                zpix = ztr[2] - 5
                                str = myFormat(Math.abs(eload[ieload].pR * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                                txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                                txt.alignment = 'left'
                                txt.baseline = 'top'
                            }

                            dp = pMax * co // - pMin
                            a = a + dp + a_spalt
                        }
                    }

                    else if (eload[ieload].art === 2) {      // Streckenlast z-Richtung, Projektion

                        pL = eload[ieload].pL * scalefactor * fact[iLoop]
                        pR = eload[ieload].pR * scalefactor * fact[iLoop]

                        let zm = (z1 + z2) / 2

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        az_projektion += Math.abs(pMin)

                        x[0] = x1; z[0] = zm - az_projektion;
                        x[1] = x2; z[1] = zm - az_projektion;
                        x[2] = x[1]; z[2] = z[1] - pR;
                        x[3] = x[0]; z[3] = z[0] - pL;


                        //console.log("pL...", pL, pR, x, z)

                        var vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = two.makePath(vertices);
                        flaeche.fill = color_load;
                        flaeche.opacity = opacity

                        if (Math.abs(pL) > 0.0) draw_arrow(two, tr, x[3], z[3], x[0], z[0], style_pfeil)
                        if (Math.abs(pR) > 0.0) draw_arrow(two, tr, x[2], z[2], x[1], z[1], style_pfeil)

                        if (eload[ieload].pL === eload[ieload].pR) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                        } else {
                            xpix = xtr[3] + 5
                            zpix = ztr[3] - 5
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'

                            xpix = xtr[2] + 5
                            zpix = ztr[2] - 5
                            str = myFormat(Math.abs(eload[ieload].pR * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                        }

                        dp = pMax
                        az_projektion += dp + a_spalt
                    }

                    else if (eload[ieload].art === 3) {      // Streckenlast x-Richtung

                        pL = eload[ieload].pL * scalefactor * fact[iLoop]
                        pR = eload[ieload].pR * scalefactor * fact[iLoop]

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        console.log("S I N U S ", si)
                        if (si < 0.0) a += Math.abs(pMax * si);
                        else a += Math.abs(pMin * si);   //  * si

                        x[0] = x1 + a * si; z[0] = z1 - co * a;  // / si
                        x[1] = x2 + a * si; z[1] = z2 - co * a;
                        x[2] = x[1] + pR; z[2] = z[1];
                        x[3] = x[0] + pL; z[3] = z[0];


                        //console.log("pL...", pL, pR, x, z)

                        const vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = two.makePath(vertices);
                        flaeche.fill = color_load;
                        flaeche.opacity = opacity

                        let line = two.makeLine(xtr[0], ztr[0], xtr[1], ztr[1]);
                        line.linewidth = 2;

                        if (Math.abs(pL) > 0.0) draw_arrow(two, tr, x[0], z[0], x[3], z[3], style_pfeil)
                        if (Math.abs(pR) > 0.0) draw_arrow(two, tr, x[1], z[1], x[2], z[2], style_pfeil)

                        if (eload[ieload].pL === eload[ieload].pR) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = stab[ielem].alpha
                        } else {
                            xpix = xtr[3] + 5
                            zpix = ztr[3] - 5
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'

                            xpix = xtr[2] + 5
                            zpix = ztr[2] - 5
                            str = myFormat(Math.abs(eload[ieload].pR * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                        }

                        if (si < 0.0) dp = pMin * si;
                        else dp = pMax * si;
                        a = a + dp + a_spalt
                    }

                    else if (eload[ieload].art === 4) {      // Streckenlast x-Richtung, Projektion

                        pL = eload[ieload].pL * scalefactor * fact[iLoop]
                        pR = eload[ieload].pR * scalefactor * fact[iLoop]

                        let xm = (x1 + x2) / 2

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        ax_projektion += Math.abs(pMin)

                        x[0] = xm + ax_projektion; z[0] = z1;
                        x[1] = xm + ax_projektion; z[1] = z2;
                        x[2] = x[1] + pR; z[2] = z[1];
                        x[3] = x[0] + pL; z[3] = z[0];


                        //console.log("pL4...", ieload, pL, pR, scalefactor, x, z)

                        const vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = two.makePath(vertices);
                        flaeche.fill = color_load;
                        flaeche.opacity = opacity

                        if (Math.abs(pL) > 0.0) draw_arrow(two, tr, x[0], z[0], x[3], z[3], style_pfeil)
                        if (Math.abs(pR) > 0.0) draw_arrow(two, tr, x[1], z[1], x[2], z[2], style_pfeil)

                        if (eload[ieload].pL === eload[ieload].pR) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                        } else {
                            xpix = xtr[3] + 5
                            zpix = ztr[3] - 5
                            let str = myFormat(Math.abs(eload[ieload].pL * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'

                            xpix = xtr[2] + 5
                            zpix = ztr[2] - 5
                            str = myFormat(Math.abs(eload[ieload].pR * fact[iLoop] * faktor_einheit_kraft), 1, 2)
                            txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                        }

                        dp = pMax
                        ax_projektion += dp + a_spalt
                    }

                    else if (eload[ieload].ist_zuwachs) {
                        // Kraftzuwachs ΔP eines Spannglieds ohne Verbund: Ergebnis, keine Last des Nutzers
                    }
                    else if (eload[ieload].art === 5 || eload[ieload].art === 9 || eload[ieload].art === 10) {      // Temperatur, Vorspannung, Spannschloss

                        pL = slmax / 20.
                        pR = slmax / 20.

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        a += Math.abs(pMin)

                        x[0] = x1 + si * a; z[0] = z1 - co * a;
                        x[1] = x2 + si * a; z[1] = z2 - co * a;
                        x[2] = x[1] + si * pR; z[2] = z[1] - co * pR;
                        x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;

                        //console.log("pL TEMP ...", pL, pR, x, z)

                        const vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = two.makePath(vertices);
                        flaeche.fill = color_load;
                        flaeche.opacity = opacity;


                        xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4.
                        zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4.
                        let str: string;
                        if (eload[ieload].art === 5) str = "Tu= " + eload[ieload].Tu * fact[iLoop] + "°/To= " + eload[ieload].To * fact[iLoop] + "°";
                        else if (eload[ieload].art === 9) str = "σv= " + eload[ieload].sigmaV * fact[iLoop] / 1000 + " N/mm²";
                        else if (eload[ieload].versetzung) str = "Δu= " + myFormat(eload[ieload].versetzung![0] * fact[iLoop], 0, 3) + " mm";
                        else str = "Δs= " + eload[ieload].delta_s * fact[iLoop] * 1000 + " mm";
                        let txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                        txt.alignment = 'center'
                        txt.baseline = 'middle'
                        txt.rotation = stab[ielem].alpha
                        if (eload[ieload].versetzung) {      // Fachwerkstab: Strich in Stabmitte
                            const marke = tr.World0(20 / devicePixelRatio)
                            const xm = (x1 + x2) / 2., zm = (z1 + z2) / 2.
                            const line = two.makeLine(tr.xPix(xm + si * marke), tr.zPix(zm - co * marke), tr.xPix(xm - si * marke), tr.zPix(zm + co * marke))
                            line.linewidth = 5 / devicePixelRatio
                            line.stroke = '#ba0000'
                        }

                        dp = pMax // - pMin
                        a = a + dp + a_spalt
                    }
                    else if (eload[ieload].art === 11) {      // Versetzung: Strich am Stab und Werte
                        const werte_v = eload[ieload].versetzung!
                        const am_ende = eload[ieload].dispL0[3] !== 0.0 || eload[ieload].dispL0[4] !== 0.0 || eload[ieload].dispL0[5] !== 0.0
                        let xl = x1, zl = z1
                        if (am_ende) { xl = x2; zl = z2 }
                        const marke = tr.World0(20 / devicePixelRatio)
                        const namen = ['Δu= ', 'Δw= ', 'Δφ= '], einheiten = [' mm', ' mm', ' mrad']
                        const texte: string[] = []
                        for (let i = 0; i < 3; i++) {
                            if (werte_v[i] === 0.0) continue
                            texte.push(namen[i] + myFormat(werte_v[i] * fact[iLoop], 0, 3) + einheiten[i])
                        }
                        const line = two.makeLine(tr.xPix(xl + si * marke), tr.zPix(zl - co * marke), tr.xPix(xl - si * marke), tr.zPix(zl + co * marke))
                        line.linewidth = 5 / devicePixelRatio
                        line.stroke = '#ba0000'
                        const txt = two.makeText(texte.join('; '), tr.xPix(xl - si * marke) + 5, tr.zPix(zl + co * marke) + 4, style_txt_knotenlast_element)
                        txt.alignment = 'left'
                        txt.baseline = 'top'
                    }
                    else if (eload[ieload].art === 6) {      // Einzellast oder/und Moment

                        let plength = 35, delta = 12

                        plength = tr.World0(2 * plength / devicePixelRatio)
                        delta = tr.World0(delta / devicePixelRatio)

                        if (eload[ieload].P != 0.0) {
                            let dpx = si * plength, dpz = co * plength
                            let ddx = si * delta, ddz = co * delta
                            let wert = eload[ieload].P * fact[iLoop]
                            let xl = x1 + co * eload[ieload].x, zl = z1 + si * eload[ieload].x
                            console.log("GRAFIK Einzellast", xl, zl, wert)
                            if (wert < 0.0) {
                                draw_arrow(two, tr, xl + ddx, zl - ddz, xl + ddx + dpx, zl - ddz - dpz, style_pfeil_knotenlast_element)
                            } else {
                                draw_arrow(two, tr, xl + ddx + dpx, zl - ddz - dpz, xl + ddx, zl - ddz, style_pfeil_knotenlast_element)
                            }
                            xpix = tr.xPix(xl + ddx + dpx) + 4
                            zpix = tr.zPix(zl - ddz - dpz) - 4
                            const str = myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_force_grafik
                            const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast_element)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                        }
                        if (eload[ieload].M != 0.0) {
                            let wert = eload[ieload].M * fact[iLoop]
                            let vorzeichen = Math.sign(wert)
                            let xl = x1 + co * eload[ieload].x, zl = z1 + si * eload[ieload].x
                            let radius = style_pfeil_moment_element.radius;
                            console.log("GRAFIK, Moment, radius ", wert, tr.World0(radius))
                            if (wert > 0.0) {
                                draw_moment_arrow(two, xl, zl, 1.0, radius, style_pfeil_moment_element)
                            } else {
                                draw_moment_arrow(two, xl, zl, -1.0, radius, style_pfeil_moment_element)
                            }

                            xpix = tr.xPix(xl) - 10 / devicePixelRatio
                            zpix = tr.zPix(zl) + vorzeichen * (radius + 12) / devicePixelRatio
                            const str = myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_moment_grafik
                            const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast_element)
                            txt.alignment = 'right'
                        }
                    }
                }
            }
        }
    }


}

//--------------------------------------------------------------------------------------------------------
function draw_knotenkraefte(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let plength = 35 /*slmax / 20.*/, delta = 12 //slmax / 200.0
    let xpix: number, zpix: number
    let wert: number
    let nLoop = 0
    let x0, z0, x1, z1
    let txt_abstand = 9 / devicePixelRatio


    let fact = Array(nlastfaelle)
    let lf_show = Array(nlastfaelle)

    plength = tr.World0(2 * plength / devicePixelRatio)
    delta = tr.World0(delta / devicePixelRatio)

    let iLastfall = draw_lastfall

    if (THIIO_flag === 0 && matprop_flag === 0) {
        if (iLastfall <= nlastfaelle) {
            nLoop = 1
            fact[0] = 1.0
            lf_show[0] = draw_lastfall - 1

        } else if (iLastfall <= nlastfaelle + nkombinationen) {
            let ikomb = iLastfall - 1 - nlastfaelle
            console.log("Kombination THIO, ikomb: ", ikomb, maxValue_eload_komb[ikomb])
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }
        } else {
            nLoop = 0
        }
    }
    else if (THIIO_flag === 1 || matprop_flag > 0) {

        if (iLastfall <= nkombinationen) {
            let ikomb = iLastfall - 1
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }

        } else {
            nLoop = 0
        }
    }

    for (let iLoop = 0; iLoop < nLoop; iLoop++) {

        for (let i = 0; i < nloads; i++) {
            let inode = load[i].node
            let x = node[inode].x;
            let z = node[inode].z;

            let phi = load[i].alpha * Math.PI / 180

            let si = Math.sin(phi)
            let co = Math.cos(phi)

            if (load[i].Px_org != 0.0 && load[i].lf - 1 === lf_show[iLoop]) {

                x0 = x + co * delta
                z0 = z - si * delta
                x1 = x + co * (delta + plength)
                z1 = z - si * (delta + plength)

                wert = load[i].Px_org * fact[iLoop]
                console.log("wert", x0, z0, x1, z1)
                if (wert > 0.0) {
                    //draw_arrow(two, tr, x + delta, z, x + delta + plength, z, style_pfeil_knotenlast)
                    draw_arrow(two, tr, x0, z0, x1, z1, style_pfeil_knotenlast)
                } else {
                    //draw_arrow(two, tr, x + delta + plength, z, x + delta, z, style_pfeil_knotenlast)
                    draw_arrow(two, tr, x1, z1, x0, z0, style_pfeil_knotenlast)
                }
                xpix = tr.xPix(x + delta + plength) + 5
                zpix = tr.zPix(z) - 5
                xpix = tr.xPix((x0 + x1) / 2) + txt_abstand * si
                zpix = tr.zPix((z0 + z1) / 2) + txt_abstand * co
                const str = myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_force_grafik
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'center'
                txt.baseline = 'top'
                txt.rotation = -phi

            }
            if (load[i].Pz_org != 0.0 && load[i].lf - 1 === lf_show[iLoop]) {

                x0 = x - si * (delta + plength)
                z0 = z - co * (delta + plength)
                x1 = x - si * delta
                z1 = z - co * delta

                wert = load[i].Pz_org * fact[iLoop]
                if (wert > 0.0) {
                    //draw_arrow(two, tr, x, z - delta - plength, x, z - delta, style_pfeil_knotenlast)
                    draw_arrow(two, tr, x0, z0, x1, z1, style_pfeil_knotenlast)
                } else {
                    draw_arrow(two, tr, x1, z1, x0, z0, style_pfeil_knotenlast)
                    //draw_arrow(two, tr, x, z - delta, x, z - delta - plength, style_pfeil_knotenlast)
                }

                xpix = tr.xPix((x0 + x1) / 2) - txt_abstand * co
                zpix = tr.zPix((z0 + z1) / 2) + txt_abstand * si

                const str = myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_force_grafik
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'center'
                txt.baseline = 'top'
                txt.rotation = Math.PI / 2 - phi
            }
            if (load[i].p[2] != 0.0 && load[i].lf - 1 === lf_show[iLoop]) {

                wert = load[i].p[2] * fact[iLoop]
                let vorzeichen = Math.sign(wert)
                let radius = style_pfeil_moment.radius;
                if (wert > 0.0) {
                    draw_moment_arrow(two, x, z, 1.0, slmax / 50, style_pfeil_moment)
                } else {
                    draw_moment_arrow(two, x, z, -1.0, slmax / 50, style_pfeil_moment)
                }

                xpix = tr.xPix(x) - 10 / devicePixelRatio
                zpix = tr.zPix(z) + vorzeichen * (radius + 15) / devicePixelRatio
                const str = myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_moment_grafik
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'right'
            }

        }
    }
}


//--------------------------------------------------------------------------------------------------------
function draw_knotenverformungen(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let plength = 35 /*slmax / 20.*/, delta = 12 //slmax / 200.0
    let xpix: number, zpix: number
    let wert: number
    let nLoop = 0

    let fact = Array(nlastfaelle)
    let lf_show = Array(nlastfaelle)


    plength = tr.World0(2 * plength / devicePixelRatio)
    delta = tr.World0(delta / devicePixelRatio)

    let iLastfall = draw_lastfall

    if (THIIO_flag === 0 && matprop_flag === 0) {     // lineare Rechnung: Lastfälle, dann Kombinationen
        if (iLastfall <= nlastfaelle) {
            nLoop = 1
            fact[0] = 1.0
            lf_show[0] = draw_lastfall - 1

        } else if (iLastfall <= nlastfaelle + nkombinationen) {
            let ikomb = iLastfall - 1 - nlastfaelle
            console.log("Kombination THIO, ikomb: ", ikomb, maxValue_eload_komb[ikomb])
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }
        } else {
            nLoop = 0
        }
    }
    else if (THIIO_flag === 1 || matprop_flag > 0) {   // Th. II. O. oder nichtlinear: nur Kombinationen

        if (iLastfall <= nkombinationen) {
            let ikomb = iLastfall - 1
            nLoop = 0

            for (let i = 0; i < nlastfaelle; i++) {
                if (kombiTabelle[ikomb][i] !== 0.0) {
                    fact[nLoop] = kombiTabelle[ikomb][i];
                    lf_show[nLoop] = i
                    nLoop++;
                }
            }

        } else {
            nLoop = 0
        }
    }

    for (let iLoop = 0; iLoop < nLoop; iLoop++) {

        for (let i = 0; i < nNodeDisps; i++) {
            let inode = nodeDisp0[i].node
            let x = node[inode].x;
            let z = node[inode].z;
            if (nodeDisp0[i].dispL[0] && nodeDisp0[i].lf - 1 === lf_show[iLoop]) {

                wert = nodeDisp0[i].dispx0 * fact[iLoop]
                if (wert > 0.0) {
                    draw_arrow(two, tr, x + delta, z, x + delta + plength, z, style_pfeil_knotenlast)
                } else {
                    draw_arrow(two, tr, x + delta + plength, z, x + delta, z, style_pfeil_knotenlast)
                }
                xpix = tr.xPix(x + delta + plength) + 5
                zpix = tr.zPix(z) - 5
                const str = myFormat(Math.abs(wert), 1, 2) + 'mm'
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'left'
                txt.baseline = 'top'
            }
            if (nodeDisp0[i].dispL[1] && nodeDisp0[i].lf - 1 === lf_show[iLoop]) {

                wert = nodeDisp0[i].dispz0 * fact[iLoop]
                if (wert > 0.0) {
                    draw_arrow(two, tr, x, z - delta - plength, x, z - delta, style_pfeil_knotenlast)
                } else {
                    draw_arrow(two, tr, x, z - delta, x, z - delta - plength, style_pfeil_knotenlast)
                }

                xpix = tr.xPix(x) + 5
                zpix = tr.zPix(z - delta - plength) + 5
                const str = myFormat(Math.abs(wert), 1, 2) + 'mm'
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'left'
                txt.baseline = 'top'
            }
            if (nodeDisp0[i].dispL[2] && nodeDisp0[i].lf - 1 === lf_show[iLoop]) {

                wert = nodeDisp0[i].phi0 * fact[iLoop]
                let vorzeichen = Math.sign(wert)
                if (wert > 0.0) {
                    draw_moment_arrow(two, x, z, 1.0, slmax / 50, style_pfeil_moment)
                } else {
                    draw_moment_arrow(two, x, z, -1.0, slmax / 50, style_pfeil_moment)
                }

                xpix = tr.xPix(x) - 10 / devicePixelRatio
                zpix = tr.zPix(z + vorzeichen * slmax / 50) + 15 * vorzeichen / devicePixelRatio
                const str = myFormat(Math.abs(wert), 1, 2) + 'mrad'
                const txt = two.makeText(str, xpix, zpix, style_txt_knotenlast)
                txt.alignment = 'right'
            }

        }
    }
}
//--------------------------------------------------------------------------------------------------------
function draw_lagerkraefte(two: Two, wert_zv: ((k: number, j: number) => number) | null = null) {
    //----------------------------------------------------------------------------------------------------
    // wert_zv: Lagerkraft zum gewählten Zeitpunkt des Zeitverlaufs (Dynamik) statt Lastfall/Kombination

    // alle Kombinationen bzw. Umhüllende: Pfeil in positiver Richtung, Text „max = … (K1) / min = … (K2)“
    let text_huelle: ((i: number, j: number) => string) | null = null
    if (!wert_zv) {
        const { lf_index, nLoop } = sg_auswahl()
        if (nLoop > 1) {
            const lfs = draw_huelle >= 0 ? (huelle_lfs_gew ?? []) : Array.from({ length: nLoop }, (_, k) => lf_index + k)
            const h = new Map(huelle_lager(lfs).map((e) => [e.inode * 3 + e.j, e]))
            wert_zv = () => 1.0
            text_huelle = (i, j) => {
                const e = h.get(i * 3 + j)
                if (!e) return ''
                const f = faktor_einheit_kraft, unit = j === 2 ? unit_moment_grafik : unit_force_grafik
                const w = (v: number) => myFormat(Math.abs(v * f) < 0.005 ? 0.0 : v * f, 1, 2)
                if (Math.abs(e.max - e.min) * f < 0.005) return w(e.max) + ' ' + unit
                return 'max = ' + w(e.max) + ' (' + huelle_kurz(e.imax) + ') / min = ' + w(e.min) + ' (' + huelle_kurz(e.imin) + ') ' + unit
            }
        } else {
            if (THIIO_flag === 0 && matprop_flag === 0) if (draw_lastfall > nlastfaelle + nkombinationen) return;
            if (THIIO_flag === 1 || matprop_flag > 0) if (draw_lastfall > nkombinationen) return;
        }
    }

    let plength = 35, delta = 30
    let xpix: number, zpix: number

    plength = tr.World0((style_pfeil_lager.a + style_pfeil_lager.b) / devicePixelRatio)
    delta = tr.World0(delta / devicePixelRatio)

    // Bauzustände: Lager, die in dieser Phase nicht da sind, ohne Kraft; Zuwachs gegenüber dem Ausgangszustand
    const bau_k = wert_zv ? -1 : bau_ikomb()
    const bau_a = wert_zv ? -1 : bau_ausgang()
    if (bau_k >= 0) {
        const wert_bau = (k: number, j: number) => lagerkraefte._(k, j, bau_k) - (bau_a >= 0 ? lagerkraefte._(k, j, bau_a) : 0.0)
        wert_zv = wert_bau
    }

    for (let i = 0; i < nnodes; i++) {
        if (bau_k >= 0 && !bau_lager_gesetzt(i, bau_k)) continue
        let x = node[i].x;
        let z = node[i].z;
        let alpha = node[i].phi * Math.PI / 180.0

        let wert = 0.0
        if ((node[i].L_org[0] === 1 || node[i].kx > 0.0) && (!text_huelle || text_huelle(i, 0) !== '')) {      // horizontales Lager

            if (wert_zv) {
                wert = wert_zv(i, 0)
            } else if (THIIO_flag === 0 && matprop_flag === 0) {
                if (draw_lastfall <= nlastfaelle) {
                    wert = lagerkraefte._(i, 0, draw_lastfall - 1)
                } else if (draw_lastfall <= nlastfaelle + nkombinationen) {
                    wert = lagerkraefte_kombi._(i, 0, draw_lastfall - 1 - nlastfaelle)
                } else return;  // keine Lagerkraefte bei überlagerung

            } else {
                wert = lagerkraefte._(i, 0, draw_lastfall - 1)
            }

            if (wert >= 0.0) {
                //                draw_arrow(two, x + delta + plength, z, x + delta, z, style_pfeil_lager)
                draw_arrow_alpha(two, tr, x + delta * Math.cos(-alpha), z + delta * Math.sin(-alpha), -alpha, 1.0, style_pfeil_lager)
            } else {
                //                draw_arrow(two, x + delta, z, x + delta + plength, z, style_pfeil_lager)
                draw_arrow_alpha(two, tr, x + delta * Math.cos(-alpha), z + delta * Math.sin(-alpha), -alpha, -1.0, style_pfeil_lager)
            }

            xpix = tr.xPix(x + (delta + plength) * Math.cos(-alpha)) + 5
            zpix = tr.zPix(z + (delta + plength) * Math.sin(-alpha)) + 8      // unter der Stablinie eines horizontalen Stabes
            const str = text_huelle ? text_huelle(i, 0) : myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_force_grafik
            const txt = two.makeText(str, xpix, zpix, style_txt_lager)
            txt.alignment = 'left'
            txt.baseline = 'top'
        }

        if ((node[i].L_org[1] === 1 || node[i].kz > 0.0) && (!text_huelle || text_huelle(i, 1) !== '')) {      // vertikales Lager
            if (wert_zv) {
                wert = wert_zv(i, 1)
            } else if (THIIO_flag === 0 && matprop_flag === 0) {
                if (draw_lastfall <= nlastfaelle) {
                    wert = lagerkraefte._(i, 1, draw_lastfall - 1)
                } else if (draw_lastfall <= nlastfaelle + nkombinationen) {
                    wert = lagerkraefte_kombi._(i, 1, draw_lastfall - 1 - nlastfaelle)
                }
            } else {
                wert = lagerkraefte._(i, 1, draw_lastfall - 1)
            }

            if (wert >= 0.0) {
                //                draw_arrow(two, x, z + delta + plength, x, z + delta, style_pfeil_lager)
                draw_arrow_alpha(two, tr, x + delta * Math.cos(-alpha + 1.5707963), z + delta * Math.sin(-alpha + 1.5707963), -alpha + 1.5707963, 1.0, style_pfeil_lager)

            } else {
                //                draw_arrow(two, x, z + delta, x, z + delta + plength, style_pfeil_lager)
                draw_arrow_alpha(two, tr, x + delta * Math.cos(-alpha + 1.5707963), z + delta * Math.sin(-alpha + 1.5707963), -alpha + 1.5707963, -1.0, style_pfeil_lager)
            }

            xpix = tr.xPix(x + (delta + plength) * Math.cos(-alpha + 1.5707963)) + 5
            zpix = tr.zPix(z + (delta + plength) * Math.sin(-alpha + 1.5707963)) + 5
            const str = text_huelle ? text_huelle(i, 1) : myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_force_grafik
            const txt = two.makeText(str, xpix, zpix, style_txt_lager)
            txt.alignment = 'left'
            txt.baseline = 'top'
        }

        if (System === STABWERK) {
            if ((node[i].L_org[2] === 1 || node[i].kphi > 0.0) && (!text_huelle || text_huelle(i, 2) !== '')) {      // Einspannung

                if (wert_zv) {
                    wert = wert_zv(i, 2)
                } else if (THIIO_flag === 0 && matprop_flag === 0) {
                    if (draw_lastfall <= nlastfaelle) {
                        wert = lagerkraefte._(i, 2, draw_lastfall - 1)
                    } else if (draw_lastfall <= nlastfaelle + nkombinationen) {
                        wert = lagerkraefte_kombi._(i, 2, draw_lastfall - 1 - nlastfaelle)
                    }
                } else {
                    wert = lagerkraefte._(i, 2, draw_lastfall - 1)
                }

                let vorzeichen = Math.sign(wert)
                let radius = style_pfeil_lager.radius;

                if (wert >= 0.0) {
                    draw_moment_arrow(two, x, z, -1.0, radius, style_pfeil_lager)
                } else {
                    draw_moment_arrow(two, x, z, 1.0, radius, style_pfeil_lager)
                }

                xpix = tr.xPix(x) - 10 / devicePixelRatio
                zpix = tr.zPix(z) + vorzeichen * (radius + 15) / devicePixelRatio
                const str = text_huelle ? text_huelle(i, 2) : myFormat(Math.abs(wert * faktor_einheit_kraft), 1, 2) + unit_moment_grafik
                const txt = two.makeText(str, xpix, zpix, style_txt_lager)
                txt.alignment = 'right'
            }
        }
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_lager(two: Two, onlyLabels: boolean) {
    //----------------------------------------------------------------------------------------------------

    let faktor = faktor_lagersymbol / Math.min(devicePixelRatio, 1.5)

    // Bauzustände: Knoten ohne eingebauten Stab grau
    const bau_k = flag_eingabe !== 0 ? bau_ikomb() : -1
    const bau_knoten = new Set<number>()
    if (bau_k >= 0) for (let ie = 0; ie < nelem; ie++) if (bau_aktiv(ie, bau_k)) for (const n of element[ie].nod ?? []) bau_knoten.add(n)

    for (let i = 0; i < nnodes; i++) {

        let x1 = Math.round(tr.xPix(node[i].x));
        let z1 = Math.round(tr.zPix(node[i].z));
        let phi = -node[i].phi * Math.PI / 180

        if (System === STABWERK) {

            // Knoten zeichnen

            let knSize = 7 / devicePixelRatio;
            if (onlyLabels) knSize = 9 / devicePixelRatio;
            let kn1 = two.makeRectangle(x1, z1, knSize, knSize)
            kn1.fill = 'black'
            if (bau_k >= 0 && !bau_knoten.has(i)) { kn1.fill = '#a0a0a0'; kn1.noStroke() }
            if (bau_k >= 0 && !bau_lager_gesetzt(i, bau_k)) continue     // Lager in dieser Phase nicht da


            if (((node[i].L_org[0] === 1) && (node[i].L_org[1] === 1) && (node[i].L_org[2] === 1)) ||
                ((node[i].kx > 0.0) && (node[i].kz > 0.0) && (node[i].L_org[2] === 1))) {  // Volleinspannung oder mit zwei Translkationsfedern
                let rechteck = two.makeRectangle(x1, z1, 20, 20)
                rechteck.fill = '#dddddd';
                rechteck.scale = 1.0 / devicePixelRatio
                rechteck.rotation = phi
            }
            else if ((node[i].L[0] >= 0 || node[i].L_org[0] === -1) && (node[i].L_org[1] === 1) && (node[i].L_org[2] === 1)) {  // Einspannung, verschieblich in x-Richtung

                let group = two.makeGroup();
                let rechteck = two.makeRectangle(0, 0, 20, 20)
                rechteck.fill = '#dddddd';
                group.add(rechteck)

                let line = two.makeLine(-16, 15, 16, 15);
                line.linewidth = 2;

                group.add(line)
                group.scale = 1.0 / devicePixelRatio

                group.rotation = phi

                group.translation.set(x1, z1)

            }
            else if ((node[i].L_org[0] === 1) && (node[i].L[1] >= 0 || node[i].L_org[1] === -1) && (node[i].L_org[2] === 1)) {  // Einspannung, verschieblich in z-Richtung

                let group = two.makeGroup();
                let rechteck = two.makeRectangle(0, 0, 20, 20)
                rechteck.fill = '#dddddd';
                group.add(rechteck)

                let line = two.makeLine(-16, 15, 16, 15);
                line.linewidth = 2;

                group.add(line)
                group.scale = 1.0 / devicePixelRatio
                group.rotation = 1.5708 + phi
                group.translation.set(x1, z1)

            }
            else if ((node[i].L[0] >= 0 || node[i].L_org[0] === -1) && (node[i].L[1] >= 0 || node[i].L_org[1] === -1) && (node[i].L_org[2] === 1)) {  // Einspannung, verschieblich in x-, z-Richtung

                let group = two.makeGroup();
                let rechteck = two.makeRectangle(0, 0, 20, 20)
                rechteck.fill = '#dddddd';
                group.add(rechteck)

                let line = two.makeLine(-16, 15, 12, 15);
                line.linewidth = 2;
                group.add(line)

                let line2 = two.makeLine(15, -16, 15, 12);
                line2.linewidth = 2;
                group.add(line2)

                group.scale = 1.0 / devicePixelRatio

                group.rotation = phi

                group.translation.set(x1, z1)

            }
            else if ((node[i].L_org[0] === 1) && (node[i].L_org[1] === 1) && (node[i].L_org[2] === -1 || node[i].L_org[2] !== 1)) { // zweiwertiges Lager
                let group = two.makeGroup();
                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(-12, 20));
                vertices.push(new Two.Anchor(12, 20));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(-18, 20, 18, 20);
                line.linewidth = 2;

                group.add(line)
                group.scale = 1.0 / devicePixelRatio

                group.rotation = phi

                group.translation.set(x1, z1)

            }
            else if ((node[i].L[0] >= 0 || node[i].L_org[0] === -1) && (node[i].L_org[1] === 1) && (node[i].L_org[2] !== 1 || node[i].L_org[2] === -1)) { // einwertiges horizontal verschieblisches Lager
                let group = two.makeGroup();
                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(-12, 20));
                vertices.push(new Two.Anchor(12, 20));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(-18, 25, 18, 25);
                line.linewidth = 2;

                group.add(line)
                group.scale = 1.0 / devicePixelRatio

                group.rotation = phi

                group.translation.set(x1, z1)

            }
            else if ((node[i].L_org[0] === 1) && (node[i].L[1] >= 0 || node[i].L_org[1] === -1) && (node[i].L_org[2] !== 1 || node[i].L_org[2] === -1)) { // einwertiges vertikal verschieblisches Lager
                let group = two.makeGroup();
                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(-12, 20));
                vertices.push(new Two.Anchor(12, 20));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(-18, 25, 18, 25);
                line.linewidth = 2;

                group.add(line)
                group.scale = 1.0 / devicePixelRatio


                group.rotation = -1.5708 + phi
                group.translation.set(x1, z1)

            }
        } else {                     // Fachwerk

            if (bau_k >= 0 && !bau_lager_gesetzt(i, bau_k)) continue     // Lager in dieser Phase nicht da
            let group = two.makeGroup();

            if ((node[i].L[0] === -1) && (node[i].L[1] === -1)) { // zweiwertiges Lager
                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(-12, 20));
                vertices.push(new Two.Anchor(12, 20));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(-18, 20, 18, 20);
                line.linewidth = 2;

                group.add(line)

            }
            else if ((node[i].L[0] >= 0) && (node[i].L[1] === -1)) { // einwertiges horizontal verschieblisches Lager

                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(-12, 20));
                vertices.push(new Two.Anchor(12, 20));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(-18, 25, 18, 25);
                line.linewidth = 2;

                group.add(line)

            }
            else if ((node[i].L[0] === -1) && (node[i].L[1] >= 0)) { // einwertiges vertikal verschieblisches Lager
                var vertices = [];
                vertices.push(new Two.Anchor(0, 0));
                vertices.push(new Two.Anchor(20, -12));
                vertices.push(new Two.Anchor(20, 12));

                let flaeche = two.makePath(vertices);
                flaeche.fill = '#dddddd';
                group.add(flaeche)

                let line = two.makeLine(25, -18, 25, 18);
                line.linewidth = 2;

                group.add(line)

            }

            let knSize = 6 // devicePixelRatio;
            let circle = two.makeCircle(0, 0, knSize, 8)
            circle.fill = '#ffffff'
            group.add(circle);

            group.scale = faktor // 1.0 / devicePixelRatio
            group.rotation = phi
            group.translation.set(x1, z1)


        }

        if (node[i].kx > 0.0) {
            draw_feder(two, node[i].x, node[i].z, -1.5707963 + phi)
        }

        if (node[i].kz > 0.0) {
            draw_feder(two, node[i].x, node[i].z, phi)
        }

        if (System === STABWERK) {
            if (node[i].kphi > 0.0) {
                draw_drehfeder(two, node[i].x, node[i].z)
            }
        }

    }
}


//--------------------------------------------------------------------------------------------------------
function draw_gelenke(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let x1: number, x2: number, z1: number, z2: number, dx: number, dz: number, si: number, co: number
    let xp1: number, zp1: number, xp2: number, zp2: number, dist: number, aa: number, distL: number, distR: number
    let radius = 8 / devicePixelRatio, a = 10 / devicePixelRatio, l_n = 20 / devicePixelRatio

    const bau_k = flag_eingabe !== 0 ? bau_ikomb() : -1
    for (let ielem = 0; ielem < nelem; ielem++) {

        if (!stab[ielem].isActive) continue
        if (!bau_aktiv(ielem, bau_k)) continue
        // Bauzustände: geschlossene Gelenke nicht zeichnen
        const g_bau = (stab[ielem].gelenk as number[]).map((v, i) => (v > 0 && bau_gelenk_status(ielem, i, bau_k) === true) ? 0 : v)

        if (stab[ielem].nGelenke > 0) {

            let aL = stab[ielem].aL
            let aR = stab[ielem].aR

            if (aL > 0.0) distL = radius;
            else distL = a + radius;
            if (aR > 0.0) distR = radius;
            else distR = a + radius;


            si = stab[ielem].sinus
            co = stab[ielem].cosinus

            x1 = Math.round(tr.xPix(stab[ielem].x1 + co * aL));
            z1 = Math.round(tr.zPix(stab[ielem].z1 + si * aL));
            x2 = Math.round(tr.xPix(stab[ielem].x2 - co * aR));
            z2 = Math.round(tr.zPix(stab[ielem].z2 - si * aR));

            if (g_bau[2] > 0) {                         // Momentengelenk links
                dx = co * distL; //(a + radius)
                dz = si * distL; //(a + radius)
                let kreis = two.makeCircle(x1 + dx, z1 + dz, radius, 10)
                kreis.fill = '#ffffff';
                kreis.linewidth = 2 / devicePixelRatio;
                distL += radius

            }
            if (g_bau[5] > 0) {                         // Momentengelenk rechts
                dx = stab[ielem].cosinus * distR; //(a + radius)
                dz = stab[ielem].sinus * distR; //(a + radius)
                let kreis = two.makeCircle(x2 - dx, z2 - dz, radius, 10)
                kreis.fill = '#ffffff';
                kreis.linewidth = 2 / devicePixelRatio;
                distR += radius

            }
            if (g_bau[1] > 0) {                  // Querkraftgelenk links
                dist = distL + 3 / devicePixelRatio
                dx = co * dist
                dz = si * dist

                aa = 16 / devicePixelRatio
                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 - aa * si + dx
                zp2 = z1 + aa * co + dz
                let line = two.makeLine(xp1, zp1, xp2, zp2);
                line.linewidth = 4 / devicePixelRatio;
                line.stroke = '#ffffff';               // weißer Strich Mitte

                dist = distL
                dx = co * dist
                dz = si * dist

                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 - aa * si + dx
                zp2 = z1 + aa * co + dz
                let line2 = two.makeLine(xp1, zp1, xp2, zp2);
                line2.linewidth = 2 / devicePixelRatio;
                line2.stroke = '#000000';         // schwarzer Strich links


                dist = distL + 4 / devicePixelRatio
                dx = co * dist
                dz = si * dist

                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 - aa * si + dx
                zp2 = z1 + aa * co + dz
                let line3 = two.makeLine(xp1, zp1, xp2, zp2);
                line3.linewidth = 2 / devicePixelRatio;
                line3.stroke = '#000000';        // schwarzer Strich rechts

                distL += 6 / devicePixelRatio
            }
            if (g_bau[4] > 0) {                  // Querkraftgelenk rechts
                dist = distR + 3 / devicePixelRatio
                dx = co * dist
                dz = si * dist

                aa = 16 / devicePixelRatio
                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 - aa * si - dx
                zp2 = z2 + aa * co - dz
                let line = two.makeLine(xp1, zp1, xp2, zp2);
                line.linewidth = 4 / devicePixelRatio;
                line.stroke = '#ffffff';

                dist = distR
                dx = co * dist
                dz = si * dist

                aa = 16 / devicePixelRatio
                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 - aa * si - dx
                zp2 = z2 + aa * co - dz
                let line2 = two.makeLine(xp1, zp1, xp2, zp2);
                line2.linewidth = 2 / devicePixelRatio;
                line2.stroke = '#000000';


                dist = distR + 4 / devicePixelRatio
                dx = co * dist
                dz = si * dist

                aa = 16 / devicePixelRatio
                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 - aa * si - dx
                zp2 = z2 + aa * co - dz
                let line3 = two.makeLine(xp1, zp1, xp2, zp2);
                line3.linewidth = 2 / devicePixelRatio;
                line3.stroke = '#000000';

                distR += 6 / devicePixelRatio

            }
            if (g_bau[0] > 0) {                  // Normalkraftgelenk links

                dist = distL
                dx = co * dist
                dz = si * dist

                aa = 0
                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 + aa * si + dx + l_n * co
                zp2 = z1 - aa * co + dz + l_n * si
                let line0 = two.makeLine(xp1, zp1, xp2, zp2);
                line0.linewidth = 10 / devicePixelRatio;
                line0.stroke = '#000000';    //schwarz

                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 + aa * si + dx + 0.8 * l_n * co
                zp2 = z1 - aa * co + dz + 0.8 * l_n * si
                let line = two.makeLine(xp1, zp1, xp2, zp2);
                line.linewidth = 10 / devicePixelRatio;
                line.stroke = '#ffffff';    //weiss

                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 + aa * si + dx + 0.5 * l_n * co
                zp2 = z1 - aa * co + dz + 0.5 * l_n * si
                let line4 = two.makeLine(xp1, zp1, xp2, zp2);
                line4.linewidth = 5 / devicePixelRatio;
                line4.stroke = '#000000';    //schwarz


                aa = 8 / devicePixelRatio
                xp1 = x1 + aa * si + dx
                zp1 = z1 - aa * co + dz
                xp2 = x1 + aa * si + dx + l_n * co
                zp2 = z1 - aa * co + dz + l_n * si
                let line2 = two.makeLine(xp1, zp1, xp2, zp2);
                line2.linewidth = 6 / devicePixelRatio;
                line2.stroke = '#000000';


                xp1 = x1 - aa * si + dx
                zp1 = z1 + aa * co + dz
                xp2 = x1 - aa * si + dx + l_n * co
                zp2 = z1 + aa * co + dz + l_n * si
                let line3 = two.makeLine(xp1, zp1, xp2, zp2);
                line3.linewidth = 6 / devicePixelRatio;
                line3.stroke = '#000000';
            }
            if (g_bau[3] > 0) {                  // Normalkraftgelenk rechts

                dist = distR
                dx = co * dist
                dz = si * dist

                aa = 0
                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 + aa * si - dx - l_n * co
                zp2 = z2 - aa * co - dz - l_n * si
                let line0 = two.makeLine(xp1, zp1, xp2, zp2);
                line0.linewidth = 10 / devicePixelRatio;
                line0.stroke = '#000000';    //schwarz

                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 + aa * si - dx - 0.8 * l_n * co
                zp2 = z2 - aa * co - dz - 0.8 * l_n * si
                let line = two.makeLine(xp1, zp1, xp2, zp2);
                line.linewidth = 10 / devicePixelRatio;
                line.stroke = '#ffffff';    //weiss

                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 + aa * si - dx - 0.5 * l_n * co
                zp2 = z2 - aa * co - dz - 0.5 * l_n * si
                let line4 = two.makeLine(xp1, zp1, xp2, zp2);
                line4.linewidth = 5 / devicePixelRatio;
                line4.stroke = '#000000';    //schwarz


                aa = 8 / devicePixelRatio
                xp1 = x2 + aa * si - dx
                zp1 = z2 - aa * co - dz
                xp2 = x2 + aa * si - dx - l_n * co
                zp2 = z2 - aa * co - dz - l_n * si
                let line2 = two.makeLine(xp1, zp1, xp2, zp2);
                line2.linewidth = 6 / devicePixelRatio;
                line2.stroke = '#000000';


                xp1 = x2 - aa * si - dx
                zp1 = z2 + aa * co - dz
                xp2 = x2 - aa * si - dx - l_n * co
                zp2 = z2 + aa * co - dz - l_n * si
                let line3 = two.makeLine(xp1, zp1, xp2, zp2);
                line3.linewidth = 6 / devicePixelRatio;
                line3.stroke = '#000000';
            }
        }
    }
}


//--------------------------------------------------------------------------------------------------------
function draw_FW_gelenke(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let x1: number, x2: number, z1: number, z2: number, dx: number, dz: number, si: number, co: number
    let distL: number, distR: number
    let radius = 8 / devicePixelRatio, a = 10 / devicePixelRatio
    if (System === 1) return;

    for (let ielem = 0; ielem < nelem; ielem++) {

        if (!stab[ielem].isActive) continue
        if (flag_eingabe !== 0 && !bau_aktiv(ielem, bau_ikomb())) continue     // Bauzustände

        if (stab[ielem].elTyp > 0 && stab[ielem].elTyp < 4) {

            let aL = 0.0
            let aR = 0.0

            distL = a + radius;
            distR = a + radius;


            si = stab[ielem].sinus
            co = stab[ielem].cosinus

            x1 = Math.round(tr.xPix(stab[ielem].x1 + co * aL));
            z1 = Math.round(tr.zPix(stab[ielem].z1 + si * aL));
            x2 = Math.round(tr.xPix(stab[ielem].x2 - co * aR));
            z2 = Math.round(tr.zPix(stab[ielem].z2 - si * aR));

            // Momentengelenk links
            dx = co * distL; //(a + radius)
            dz = si * distL; //(a + radius)
            let kreis = two.makeCircle(x1 + dx, z1 + dz, radius, 10)
            kreis.fill = '#ffffff';
            kreis.linewidth = 2 / devicePixelRatio;
            distL += radius


            // Momentengelenk rechts
            dx = stab[ielem].cosinus * distR; //(a + radius)
            dz = stab[ielem].sinus * distR; //(a + radius)
            kreis = two.makeCircle(x2 - dx, z2 - dz, radius, 10)
            kreis.fill = '#ffffff';
            kreis.linewidth = 2 / devicePixelRatio;
            distR += radius


        }
    }
}


//--------------------------------------------------------------------------------------------------------
function draw_arrow(two: Two, tr: CTrans, x1: number, z1: number, x2: number, z2: number, styles?: any) {
    //----------------------------------------------------------------------------------------------------

    let b = 20, h = 10, linewidth = 2, color = '#000000'
    let a = 0.0, calc_a = true

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.a) {
            a = styles.a / devicePixelRatio;
            calc_a = false
        }
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }

    b = b / devicePixelRatio
    h = h / devicePixelRatio
    //b = slmax / 50.
    //h = slmax / 100.
    //linewidth = slmax / 400.

    linewidth = linewidth / devicePixelRatio

    let dx = x2 - x1, dz = z2 - z1
    let alpha = Math.atan2(dz, dx)

    let sl = Math.sqrt(dx * dx + dz * dz)

    if (calc_a) a = Math.round(tr.xPix(sl)) - Math.round(tr.xPix(0.0)) - b;

    let x0 = Math.round(tr.xPix(x1));
    let z0 = Math.round(tr.zPix(z1));

    //console.log("sl,a", sl, a, b, x0, z0, x1, z1)

    let group = two.makeGroup();
    let line = two.makeLine(0, 0, a, 0);
    line.linewidth = linewidth;
    line.stroke = color;

    group.add(line)

    var vertices = [];
    vertices.push(new Two.Vector(a, -h / 2));
    vertices.push(new Two.Vector(a + b, 0));
    vertices.push(new Two.Vector(a, h / 2));
    // @ts-ignore
    let dreieck = two.makePath(vertices);
    dreieck.fill = color;
    dreieck.stroke = color;
    dreieck.linewidth = 1;

    group.add(dreieck)
    group.rotation = alpha
    group.translation.set(x0, z0)

}

//--------------------------------------------------------------------------------------------------------
export function draw_arrow_alpha(two: Two, tr: CTrans, x1: number, z1: number, alpha: number, vorzeichen: number, styles?: any) {
    //----------------------------------------------------------------------------------------------------

    let b = 25, h = 16, linewidth = 2, color = '#000000'
    let a = 35.0

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.a) a = styles.a
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }

    b = b / devicePixelRatio
    h = h / devicePixelRatio
    a = a / devicePixelRatio;

    linewidth = linewidth / devicePixelRatio

    let x0 = Math.round(tr.xPix(x1));
    let z0 = Math.round(tr.zPix(z1));

    let group = two.makeGroup();
    var vertices = [];
    let line: any
    if (vorzeichen === -1.0) {
        line = two.makeLine(0, 0, a, 0);
    } else {
        line = two.makeLine(b, 0, a + b, 0);
    }
    line.linewidth = linewidth;
    line.stroke = color;

    group.add(line)

    if (vorzeichen === -1.0) {
        vertices.push(new Two.Vector(a, -h / 2));
        vertices.push(new Two.Vector(a + b, 0));
        vertices.push(new Two.Vector(a, h / 2));
    } else {
        vertices.push(new Two.Vector(b, -h / 2));
        vertices.push(new Two.Vector(0, 0));
        vertices.push(new Two.Vector(b, h / 2));
    }
    // @ts-ignore
    let dreieck = two.makePath(vertices);
    dreieck.fill = color;
    dreieck.stroke = color;
    dreieck.linewidth = 1;

    group.add(dreieck)
    group.rotation = alpha
    group.translation.set(x0, z0)

}



//--------------------------------------------------------------------------------------------------------
function draw_moment_arrow(two: Two, x0: number, z0: number, vorzeichen: number, radius: number, styles?: any) {
    //----------------------------------------------------------------------------------------------------
    let b = 20, h = 10
    let x = 0.0, z = 0.0, linewidth = 2, color = '#000000'
    let alpha: number, dalpha: number, teilung = 12

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.radius) radius = styles.radius
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }
    b /= devicePixelRatio
    h /= devicePixelRatio
    linewidth /= devicePixelRatio
    radius /= devicePixelRatio

    radius = tr.World0(radius)

    let group = two.makeGroup();

    var vertices = [];

    if (vorzeichen > 0) {

        dalpha = Math.PI / (teilung + 1)
        alpha = 0.0
        for (let i = 0; i < teilung - 2; i++) {
            x = tr.Pix0(-radius * Math.sin(alpha))
            z = tr.Pix0(radius * Math.cos(alpha))
            vertices.push(new Two.Anchor(x, z));
            alpha += dalpha
        }


        let curve = new Two.Path(vertices, false, true)
        curve.linewidth = linewidth;
        curve.stroke = color;
        curve.fill = "none"


        group.add(curve)

        vertices.length = 0;
        vertices.push(new Two.Vector(0, -h / 2 + tr.Pix0(radius)));
        vertices.push(new Two.Vector(0 + b, tr.Pix0(radius)));
        vertices.push(new Two.Vector(0, h / 2 + tr.Pix0(radius)));
        // @ts-ignore
        let dreieck = two.makePath(vertices);
        dreieck.fill = color;
        dreieck.stroke = color;
        dreieck.linewidth = 1;

        group.add(dreieck)
        group.rotation = Math.PI / 5
        group.translation.set(tr.xPix(x0), tr.zPix(z0))

    } else {

        dalpha = Math.PI / (teilung + 1)
        alpha = 0.0
        for (let i = 0; i < teilung - 2; i++) {
            x = tr.Pix0(-radius * Math.sin(alpha))
            z = tr.Pix0(-radius * Math.cos(alpha))
            vertices.push(new Two.Anchor(x, z));
            alpha += dalpha
        }


        let curve = new Two.Path(vertices, false, true)
        curve.linewidth = linewidth;
        curve.stroke = color;
        curve.noFill()

        group.add(curve)

        vertices.length = 0;
        vertices.push(new Two.Vector(0, -h / 2 - tr.Pix0(radius)));
        vertices.push(new Two.Vector(0 + b, -tr.Pix0(radius)));
        vertices.push(new Two.Vector(0, h / 2 - tr.Pix0(radius)));
        // @ts-ignore
        let dreieck = two.makePath(vertices);
        dreieck.fill = color;
        dreieck.stroke = color;
        dreieck.linewidth = 1;

        group.add(dreieck)
        group.rotation = -Math.PI / 5
        group.translation.set(tr.xPix(x0), tr.zPix(z0))
    }
}


//--------------------------------------------------------------------------------------------------------
function draw_arrowPix(two: Two, x1: number, z1: number, x2: number, z2: number, styles?: any) {
    //----------------------------------------------------------------------------------------------------

    let b = 20, h = 10, linewidth = 1, color = '#000000'
    let a = 0.0, calc_a = true

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.a) {
            a = styles.a / devicePixelRatio;
            calc_a = false
        }
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }

    b = b / devicePixelRatio
    h = h / devicePixelRatio

    linewidth = linewidth / devicePixelRatio

    let dx = x2 - x1, dz = z2 - z1
    let alpha = Math.atan2(dz, dx)

    let sl = Math.sqrt(dx * dx + dz * dz)

    if (calc_a) a = sl - b;

    let x0 = x1;
    let z0 = z1;

    //console.log("sl,a", sl, a, b, x0, z0)

    let group = two.makeGroup();
    let line = two.makeLine(0, 0, a, 0);
    line.linewidth = linewidth;
    line.stroke = color;

    group.add(line)

    var vertices = [];
    vertices.push(new Two.Vector(a, -h / 2));
    vertices.push(new Two.Vector(a + b, 0));
    vertices.push(new Two.Vector(a, h / 2));
    // @ts-ignore
    let dreieck = two.makePath(vertices);
    dreieck.fill = color;
    dreieck.stroke = color;
    dreieck.linewidth = 1;

    group.add(dreieck)
    group.rotation = alpha
    group.translation.set(x0, z0)

}

//--------------------------------------------------------------------------------------------------------
function draw_feder(two: Two, x0: number, z0: number, alpha: number) {
    //----------------------------------------------------------------------------------------------------
    let x = Array(7)
    let z = Array(7)

    let a = 6
    let b = 4
    let c = 6
    let d = 10


    x[0] = 0.0
    z[0] = 0.0
    x[1] = x[0]
    z[1] = z[0] + d
    x[2] = x[1] + c
    z[2] = z[1] + b
    x[3] = x[2] + -2 * c
    z[3] = z[2] + b
    x[4] = x[3] + 2 * c
    z[4] = z[3] + b
    x[5] = x[4] - c
    z[5] = z[4] + b
    x[6] = x[5]
    z[6] = z[5] + a
    let x8 = x[6] + 2 * c
    let z8 = z[6]
    let x9 = x[6] - 2 * c
    let z9 = z[6]

    let group = two.makeGroup();

    var vertices = [];
    for (let i = 0; i < 7; i++) {
        vertices.push(new Two.Vector(x[i], z[i]));
    }
    // @ts-ignore
    let spring = two.makePath(vertices);
    spring.closed = false
    spring.linewidth = 2;

    group.add(spring)

    let line = two.makeLine(x8, z8, x9, z9);
    line.linewidth = 2;

    group.add(line)
    group.scale = 1.0 / devicePixelRatio
    group.rotation = alpha
    group.translation.set(tr.xPix(x0), tr.zPix(z0))

}

//--------------------------------------------------------------------------------------------------------
function draw_vorverformung_starre_enden(two: Two, ielem: number, ikomb: number, sf: number) {
    //----------------------------------------------------------------------------------------------------
    // Stabvorverformung an den starren Enden: gerade vom Knoten (verlängerte Parabel) zum elastischen Teil
    if (System !== 0 || !biegestab(stab[ielem].elTyp)) return
    const v = stabvorverformung_komb[ielem][ikomb]
    const w_knoten = (element[ielem] as any).stabvorverformung_starr(ikomb).w as number[]
    const w_stab = [v.w0a, v.w0e]
    const laenge = [stab[ielem].aL, stab[ielem].aR]
    const co = stab[ielem].cosinus, si = stab[ielem].sinus
    for (let ende = 0; ende < 2; ende++) {
        if (!(laenge[ende] > 0.0)) continue
        let xk = stab[ielem].x1, zk = stab[ielem].z1, a = laenge[ende]
        if (ende === 1) {
            xk = stab[ielem].x2
            zk = stab[ielem].z2
            a = -laenge[ende]
        }
        const xx1 = xk - si * w_knoten[ende] * sf
        const zz1 = zk + co * w_knoten[ende] * sf
        const xx2 = xk + a * co - si * w_stab[ende] * sf
        const zz2 = zk + a * si + co * w_stab[ende] * sf
        const line = two.makeLine(tr.xPix(xx1), tr.zPix(zz1), tr.xPix(xx2), tr.zPix(zz2))
        line.linewidth = 7
        figur_starr?.push([ielem + 1, ende + 1, xx1, zz1, xx2, zz2])
    }
}

//--------------------------------------------------------------------------------------------------------
function draw_stabvorverformung(two: Two) {
    //----------------------------------------------------------------------------------------------------

    let xx1, xx2, zz1, zz2
    let dx: number, x: number, sl: number

    let uG: number, wG: number
    let ikomb = draw_lastfall - 1
    let maxU = 0.0, x_max = 0.0, z_max = 0.0, dispG: number
    let xmem = 0.0, zmem = 0.0

    if (maxValue_w0[ikomb] === 0.0) return;

    let scalefactor = 0.05 * slmax / maxValue_w0[ikomb]

    scalefactor *= scaleFactor_panel
    figur_massstab = scalefactor

    maxU = 0.0

    for (let ielem = 0; ielem < nelem; ielem++) {

        if (!stab[ielem].isActive) continue

        if (stabvorverformung_komb[ielem][ikomb].defined) {

            sl = element[ielem].sl
            const [xs1, zs1] = elastischer_anfang(ielem)
            draw_vorverformung_starre_enden(two, ielem, ikomb, scalefactor)

            let w0a = stabvorverformung_komb[ielem][ikomb].w0a
            let w0e = stabvorverformung_komb[ielem][ikomb].w0e
            let v0m = stabvorverformung_komb[ielem][ikomb].w0m

            dx = sl / nelTeilungen
            x = 0.0; xx2 = 0.0; zz2 = 0.0
            for (let iteil = 0; iteil <= nelTeilungen; iteil++) {


                let w0x = w0a + (w0e - w0a) * x / sl + 4.0 * v0m * x / sl * (1.0 - x / sl)

                uG = -element[ielem].sinus * w0x
                wG = element[ielem].cosinus * w0x

                xx1 = xx2; zz1 = zz2;
                xx2 = xs1 + x * element[ielem].cosinus + uG * scalefactor
                zz2 = zs1 + x * element[ielem].sinus + wG * scalefactor
                figur_punkte?.push([ielem + 1, x, xs1 + x * element[ielem].cosinus, zs1 + x * element[ielem].sinus, xx2, zz2])
                xx2 = tr.xPix(xx2); zz2 = tr.zPix(zz2)
                if (iteil > 0) {
                    let line = two.makeLine(xx1, zz1, xx2, zz2);
                    line.linewidth = 5;
                }

                dispG = Math.sqrt(uG * uG + wG * wG)

                if (dispG > maxU) {
                    maxU = dispG
                    x_max = xx2
                    z_max = zz2
                    xmem = tr.xPix(xs1 + x * element[ielem].cosinus)
                    zmem = tr.zPix(zs1 + x * element[ielem].sinus)

                }
                werte.push(new TWerte())     // Wert unter dem Cursor (Stabvorverformung w0 senkrecht zum Stab)
                werte[index_werte].x = xx2
                werte[index_werte].z = zz2
                werte[index_werte].wert = 'w0 = ' + myFormat(w0x * 1000, 1, 1) + 'mm'
                index_werte++
                x = x + dx
            }



            if (show_labels && maxU > 0.0) {

                const pfeil = two.makeArrow(xmem, zmem, x_max, z_max, 10)
                pfeil.stroke = '#D3D3D3'

                const str = myFormat(maxU * 1000, 1, 1) + 'mm'
                const txt = two.makeText(str, x_max, z_max, style_txt)
                txt.alignment = 'left'
                txt.baseline = 'top'

            }

        }
    }

}


//--------------------------------------------------------------------------------------------------------
function draw_drehfeder(two: Two, x0: number, z0: number) {
    //----------------------------------------------------------------------------------------------------

    let alpha: number, dalpha: number, teilung = 12
    let linewidth = 2
    let radius = 25 // devicePixelRatio
    let x: number, z: number

    let radiusW = tr.World0(radius)

    let group = two.makeGroup();

    var vertices = [];

    dalpha = Math.PI / (teilung)
    alpha = 0.0
    for (let i = 0; i <= teilung; i++) {
        x = tr.Pix0(-radiusW * Math.sin(alpha))
        z = tr.Pix0(radiusW * Math.cos(alpha))
        vertices.push(new Two.Anchor(x, z));
        alpha += dalpha
    }


    let curve = new Two.Path(vertices, false, true)
    curve.linewidth = linewidth;
    curve.noFill()

    group.add(curve)

    let z1 = (25 - 8) // devicePixelRatio
    let z2 = (25 + 8) // devicePixelRatio
    let line = two.makeLine(0, z1, 0, z2);
    line.linewidth = linewidth;

    group.add(line)

    group.scale = 1.0 / devicePixelRatio
    group.translation.set(tr.xPix(x0), tr.zPix(z0 + radiusW / devicePixelRatio))
}



//--------------------------------------------------------------------------------------------------------
function draw_label_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_labels = !show_labels;

    drawsystem();
}
//--------------------------------------------------------------------------------------------------------
function draw_systemlinien_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_systemlinien = !show_systemlinien;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_verformungen_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_verformungen = !show_verformungen;
    console.log("in draw_verformungen_grafik", show_verformungen);

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_momentenlinien_grafik() {
    //----------------------------------------------------------------------------------------------------
    show_spannungen = false;

    show_momentenlinien = draw_sg.My  //!show_momentenlinien;

    show_normalkraftlinien = false;
    show_querkraftlinien = false;

    if (!draw_group) drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_querkraftlinien_grafik() {
    //----------------------------------------------------------------------------------------------------
    show_spannungen = false;

    show_querkraftlinien = draw_sg.Vz //!show_querkraftlinien;

    show_normalkraftlinien = false;
    show_momentenlinien = false;

    if (!draw_group) drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_normalkraftlinien_grafik() {
    //----------------------------------------------------------------------------------------------------
    show_spannungen = false;

    show_normalkraftlinien = draw_sg.N   //!show_normalkraftlinien;

    show_querkraftlinien = false;
    show_momentenlinien = false;

    if (!draw_group) drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_eigenformen_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_eigenformen = !show_eigenformen;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_schiefstellung_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_schiefstellung = !show_schiefstellung;

    drawsystem();
}
//--------------------------------------------------------------------------------------------------------
function draw_stabvorverformung_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_stabvorverformung = !show_stabvorverformung;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_lasten_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_lasten = !show_lasten;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_lagerkraefte_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_lagerkraefte = !show_lagerkraefte;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_alle_flaechen_grafik() {
    show_alle_flaechen = !show_alle_flaechen;
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_umriss_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_umriss = !show_umriss;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_gesamtverformung_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_gesamtverformung = !show_gesamtverformung;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_gleichgewicht_SG_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_gleichgewichtSG = !show_gleichgewichtSG;

    drawsystem();
}


//--------------------------------------------------------------------------------------------------------
const bettung_beschriftungen: (() => void)[] = []
function bettung_beschriftungen_zeichnen() {
    for (const f of bettung_beschriftungen) f()
    bettung_beschriftungen.length = 0
}

function draw_bettungsmodul(ielem: number, onlyLabels: boolean, show_selection: boolean) {
    //----------------------------------------------------------------------------------------------------

    if (onlyLabels) {

        let x = Array(4), z = Array(4), xtr = Array(4), ztr = Array(4)
        let si = stab[ielem].sinus
        let co = stab[ielem].cosinus
        let a = -slmax / 150.
        // nur Schubbettung: feste Höhe
        let p = (stab[ielem].k_0 !== 0.0 && maxBettung > 0.0) ? stab[ielem].k_0 * slmax / 40 / maxBettung : slmax / 80
        const color_load = '#ffc680';

        let x1 = stab[ielem].x1;
        let z1 = stab[ielem].z1;
        let x2 = stab[ielem].x2;
        let z2 = stab[ielem].z2;
        x[0] = x1 + si * a; z[0] = z1 - co * a;
        x[1] = x2 + si * a; z[1] = z2 - co * a;
        x[2] = x[1] - si * p; z[2] = z[1] + co * p;
        x[3] = x[0] - si * p; z[3] = z[0] + co * p;

        var vertices = [];
        for (let i = 0; i < 4; i++) {
            xtr[i] = tr.xPix(x[i])
            ztr[i] = tr.zPix(z[i])
            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
        }

        let flaeche = two.makePath(vertices);
        flaeche.fill = color_load;
        flaeche.opacity = opacity

        // Beschriftung einmal je Eingabestab (Elementteilung): am mittleren Teilelement, in der Mitte des ganzen Stabes
        const gr = el_gruppe(ielem)
        let ia = ielem, ie = ielem
        while (ia > 0 && el_gruppe(ia - 1) === gr && gr >= 0) ia--
        while (ie < nelem - 1 && el_gruppe(ie + 1) === gr && gr >= 0) ie++
        if (((show_labels && onlyLabels) || !show_selection || nur_eingabe_ueberpruefen) && ielem === Math.floor((ia + ie) / 2)) {

            const xm = (stab[ia].x1 + stab[ie].x2) / 2, zm = (stab[ia].z1 + stab[ie].z2) / 2
            let xpix = tr.xPix(xm + si * (a - p / 2))
            let zpix = tr.zPix(zm - co * (a - p / 2))
            const zeilen = bettung_text(stab[ielem].k_0, stab[ielem].k_1)
            const alpha = stab[ielem].alpha
            // erst nach allen Flächen zeichnen, sonst verdecken die Flächen der folgenden Teilelemente den Text
            bettung_beschriftungen.push(() => zeilen_mitten(zeilen.length, xpix, zpix, alpha, style_txt.size * 1.2).forEach(([xt, zt], i) => {
                const txt = two.makeText(zeilen[i], xt, zt, style_txt)
                txt.alignment = 'center'
                txt.baseline = 'middle'
                txt.rotation = alpha
            }))
        }
    }
}


//--------------------------------------------------------------------------------------------------------
function draw_bodenpressung() {
    //----------------------------------------------------------------------------------------------------


    //                              B o d e n p r e s s u n g     B o d e n p r e s s u n g


    let nLoop = 1, lf_index = 0

    let iLastfall = draw_lastfall
    let scalefactor = 0

    if (THIIO_flag === 0 && matprop_flag === 0) {
        if (iLastfall <= nlastfaelle) {
            lf_index = iLastfall - 1
            if (maxValue_lf[iLastfall - 1].press != 0.0) scalefactor = 0.1 * slmax / maxValue_lf[iLastfall - 1].press
        } else if (iLastfall <= nlastfaelle + nkombinationen) {
            lf_index = iLastfall - 1
            let ikomb = iLastfall - 1 - nlastfaelle
            if (max_press_kombi[ikomb] != 0.0) scalefactor = 0.1 * slmax / max_press_kombi[ikomb]
        } else {
            nLoop = nkombinationen
            lf_index = nlastfaelle
            if (maxpress_all != 0.0) scalefactor = 0.1 * slmax / maxpress_all
        }
    }
    else if (THIIO_flag === 1 || matprop_flag > 0) {
        if (iLastfall <= nkombinationen) {
            lf_index = iLastfall - 1
            if (maxValue_komb[iLastfall - 1].press != 0.0) scalefactor = 0.1 * slmax / maxValue_komb[iLastfall - 1].press
        } else {
            nLoop = nkombinationen
            lf_index = 0
            // maxpress_all wird nur bei Th. I. O. (Überlagerung) berechnet
            let max_press = 0.0
            for (let i = 0; i < nkombinationen; i++) max_press = Math.max(max_press, maxValue_komb[i].press)
            if (max_press > 0.0) scalefactor = 0.05 * slmax / max_press
        }
    }

    scalefactor *= scaleFactor_panel
    figur_massstab = scalefactor

    // Fläche zwischen Stabachse und Pressungslinie über alle Teilungspunkte; Druck (press < 0, Ausgabe −p) auf der
    // Unterseite. Beschriftung einmal je Eingabestab am größten Betrag, nur bei einem Lastfall bzw. einer Kombination.
    const groesste = new Map<number, { wert: number, x: number, z: number, xa: number, za: number }>()
    const bau_k = bau_ikomb()
    for (let ielem = 0; ielem < nelem; ielem++) {

        if (!stab[ielem].isActive || !bau_aktiv(ielem, bau_k)) continue
        if (stab[ielem].k_0 === 0.0 && (stab[ielem].k_1 ?? 0.0) === 0.0) continue

        const nelTeilungen = element[ielem].nTeilungen
        const press: number[] = new Array(nelTeilungen)
        const si = stab[ielem].sinus, co = stab[ielem].cosinus
        const xs1 = stab[ielem].x1 + co * stab[ielem].aL, zs1 = stab[ielem].z1 + si * stab[ielem].aL
        const gr = el_gruppe(ielem) >= 0 ? el_gruppe(ielem) : -1 - ielem

        for (let loop = 0; loop < nLoop; loop++) {
            if (nLoop > 1 && !in_huelle(lf_index + loop)) continue
            element[ielem].get_elementSchnittgroesse_bettung(press, lf_index + loop);
            const achse: any[] = [], linie: any[] = []
            for (let i = 0; i < nelTeilungen; i++) {
                const x = element[ielem].x_[i]
                const xa = xs1 + x * co, za = zs1 + x * si
                const a = -press[i] * scalefactor                       // Abstand nach unten (Seite der gestrichelten Faser)
                const xp = tr.xPix(xa - si * a), zp = tr.zPix(za + co * a)
                achse.push(new Two.Anchor(tr.xPix(xa), tr.zPix(za)))
                linie.push(new Two.Anchor(xp, zp))
                figur_punkte?.push([ielem + 1, x, xa, za, xa - si * a, za + co * a])
                werte.push(new TWerte())
                werte[index_werte].x = xp
                werte[index_werte].z = zp
                werte[index_werte].wert = myFormat(press[i] * faktor_einheit_kraft, 1, 2) + ' ' + einheit_kraft + '/m'
                index_werte++
                const g = groesste.get(gr)
                if (nLoop === 1 && (!g || Math.abs(press[i]) > Math.abs(g.wert)))
                    groesste.set(gr, { wert: press[i], x: xp, z: zp, xa: tr.xPix(xa), za: tr.zPix(za) })
            }
            const flaeche = two.makePath([...achse, ...linie.reverse()])
            flaeche.fill = '#006600'
            flaeche.opacity = 0.2
            flaeche.stroke = '#006600'
            flaeche.linewidth = 1 / devicePixelRatio
        }
    }

    if (!show_labels) return
    for (const g of groesste.values()) {
        if (g.wert === 0.0) continue
        draw_arrowPix(two, g.x, g.z, g.xa, g.za, style_pfeil_pix)
        const txt = two.makeText(myFormat(g.wert * faktor_einheit_kraft, 1, 1) + ' ' + einheit_kraft + '/m', g.x + 5, g.z, style_txt)
        txt.alignment = 'left'
        txt.baseline = g.z >= g.za ? 'top' : 'bottom'
    }
}

//--------------------------------------------------------------------------------------------------------
function scale_factor() {
    //--------------------------------------------------------------------------------------------------------

    scaleFactor_panel = get_scale_factor();
    drawsystem();
}
//--------------------------------------------------------------------------------------------------------
function reset_grafik() {
    //--------------------------------------------------------------------------------------------------------

    mouseDx = 0.0
    mouseDz = 0.0
    touchLoop = 0
    mouseCounter = 0;
    show_dyn_eigenformen = false;

    deltaXY = 0.0
    deltaXY_alt = 0.0

    centerX = 0.0
    centerY = 0.0
    centerX_last = 0.0
    centerY_last = 0.0

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_dyn_eigenformen_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_dyn_eigenformen = !show_dyn_eigenformen;

    if (two) two.unbind('update')
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_dyn_animate_eigenformen_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_dyn_animate_eigenformen = !show_dyn_animate_eigenformen;
    anim_phase = Math.PI / 2.0; anim_t_letzt = 0.0; anim_dt_mittel = 1000.0 / 60.0
    tempo_auswahl_zeigen()

    if (two) two.unbind('update')
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_dyn_huellkurve_grafik() {
    //----------------------------------------------------------------------------------------------------
    show_dyn_huellkurve = !show_dyn_huellkurve
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_zv_huellkurven_grafik() {
    //----------------------------------------------------------------------------------------------------
    zv_huellkurven = !zv_huellkurven
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_bau_zuwachs_grafik() {
    //----------------------------------------------------------------------------------------------------
    bau_zuwachs = !bau_zuwachs
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_zv_absolut_grafik() {
    //----------------------------------------------------------------------------------------------------
    zv_absolut = !zv_absolut
    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_knotenmassen_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_knotenmassen = !show_knotenmassen;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
function draw_bodenpressung_grafik() {
    //----------------------------------------------------------------------------------------------------

    show_bodenpressung = !show_bodenpressung;

    drawsystem();
}

//--------------------------------------------------------------------------------------------------------
export function reset_dyn_eigenformen() {

    show_dyn_eigenformen = false;
    show_dyn_animate_eigenformen = false;
    show_dyn_huellkurve = false;
    reset_panel_dyn_eigenformen();
    anim_stoppen();
    tempo_auswahl_zeigen();

}
set_reset_dyn_eigenformen_hook(reset_dyn_eigenformen);
//---------------------------------------------------------------------------------- a d d E v e n t L i s t e n e r

window.addEventListener('draw_label_grafik', draw_label_grafik);
window.addEventListener('draw_dyn_huellkurve_grafik', draw_dyn_huellkurve_grafik);
window.addEventListener('draw_systemlinien_grafik', draw_systemlinien_grafik);
window.addEventListener('draw_verformungen_grafik', draw_verformungen_grafik);
window.addEventListener('draw_einflusslinie_grafik', () => drawsystem());
window.addEventListener('draw_eigenformen_grafik', draw_eigenformen_grafik);
window.addEventListener('draw_momentenlinien_grafik', draw_momentenlinien_grafik);
window.addEventListener('draw_querkraftlinien_grafik', draw_querkraftlinien_grafik);
window.addEventListener('draw_normalkraftlinien_grafik', draw_normalkraftlinien_grafik);
window.addEventListener('draw_spannungen_grafik', draw_spannungen_grafik);
window.addEventListener('draw_hauptspannungen_grafik', () => { if (!show_dyn_animate_eigenformen) drawsystem() });
window.addEventListener('draw_schiefstellung_grafik', draw_schiefstellung_grafik);
window.addEventListener('draw_stabvorverformung_grafik', draw_stabvorverformung_grafik);
window.addEventListener('draw_lasten_grafik', draw_lasten_grafik);
window.addEventListener('draw_lagerkraefte_grafik', draw_lagerkraefte_grafik);
window.addEventListener('draw_umriss_grafik', draw_umriss_grafik);
window.addEventListener('draw_alle_flaechen_grafik', draw_alle_flaechen_grafik);
window.addEventListener('draw_gesamtverformung_grafik', draw_gesamtverformung_grafik);
window.addEventListener('draw_gleichgewicht_SG_grafik', draw_gleichgewicht_SG_grafik);
window.addEventListener('draw_bodenpressung_grafik', draw_bodenpressung_grafik);

window.addEventListener('draw_dyn_eigenformen_grafik', draw_dyn_eigenformen_grafik);
window.addEventListener('draw_dyn_animate_eigenformen_grafik', draw_dyn_animate_eigenformen_grafik);
window.addEventListener('draw_knotenmassen_grafik', draw_knotenmassen_grafik);
window.addEventListener('draw_kurve_grafik', draw_kurve_grafik);
window.addEventListener('draw_zv_absolut_grafik', draw_zv_absolut_grafik);
window.addEventListener('draw_zv_huellkurven_grafik', draw_zv_huellkurven_grafik);
window.addEventListener('draw_bau_zuwachs_grafik', draw_bau_zuwachs_grafik);

window.addEventListener('scale_factor', scale_factor);
window.addEventListener('reset_webgl', reset_grafik);


//---------------------------------------------------------------------------------------------------
export async function copy_svg() {
    //-----------------------------------------------------------------------------------------------

    console.log("svg")

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const elem1 = shadow.getElementById('artboard') as any;

        if (elem1) {


            init_two('svg_artboard');
            drawsystem()
            const elem = shadow.getElementById('svg_artboard') as any;


            const svgBlob = new Blob([elem.innerHTML], { type: "image/svg+xml;charset=utf-8" });  //

            console.log("svgBlob.type", svgBlob.type)

            navigator.clipboard.writeText(elem.innerHTML)   // für inkscape

            let filename: any = 'd2beam.svg'

            if (app.hasSaveFS_Access && app.isMac) {

                filename = window.prompt(
                    "Name der Datei mit Extension, z.B. d2beam.svg\nDie Datei wird im Default Download Ordner gespeichert", 'd2beam.svg'
                );
            }
            else if (app.hasSaveFS_Access) {

                try {
                    // @ts-ignore
                    const fileHandle = await window.showSaveFilePicker({
                        suggestedName: currentFilenameSVG,
                        startIn: lastFileHandleSVG,
                        types: [{
                            description: "svg file",
                            accept: { "text/plain": [".svg"] }   //   image/svg+xml (.svg)
                        }]
                    });
                    console.log("fileHandle SVG", fileHandle)
                    lastFileHandleSVG = fileHandle
                    currentFilenameSVG = fileHandle.name

                    const fileStream = await fileHandle.createWritable();

                    // (C) WRITE FILE
                    await fileStream.write(svgBlob);
                    await fileStream.close();

                } catch (error: any) {
                    // Abbrechen im Speichern-Dialog ist kein Fehler
                    if (error?.name !== 'AbortError') alert(error.message);
                }

                // Zeichnung auf Bildschirm wieder herstellen

                init_two('artboard');
                drawsystem();

                return
            }

            // für den Rest des Feldes

            try {
                saveAs(svgBlob, filename);
            } catch (error: any) {
                alert(error.message);
            }

            // Zeichnung auf Bildschirm wieder herstellen

            init_two('artboard');
            drawsystem();
        }
    }
}



//---------------------------------------------------------------------------------------------------
export async function copy_svg_cad() {
    //-----------------------------------------------------------------------------------------------

    console.log("copy_svg_cad")
    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const elem1 = shadow.getElementById('artboard_cad') as any;

        if (elem1) {


            init_two_cad('svg_artboard_cad');
            init_cad(3);
            const elem = shadow.getElementById('svg_artboard_cad') as any;


            const svgBlob = new Blob([elem.innerHTML], { type: "image/svg+xml;charset=utf-8" });  //

            console.log("svgBlob.type", svgBlob.type)

            navigator.clipboard.writeText(elem.innerHTML)   // für inkscape

            let filename: any = 'd2beam_cad.svg'

            if (app.hasSaveFS_Access && app.isMac) {

                filename = window.prompt(
                    "Name der Datei mit Extension, z.B. d2beam_cad.svg\nDie Datei wird im Default Download Ordner gespeichert", 'd2beam_cad.svg'
                );
            }
            else if (app.hasSaveFS_Access) {

                try {
                    // @ts-ignore
                    const fileHandle = await window.showSaveFilePicker({
                        suggestedName: currentFilenameSVG,
                        startIn: lastFileHandleSVG,
                        types: [{
                            description: "svg file",
                            accept: { "text/plain": [".svg"] }   //   image/svg+xml (.svg)
                        }]
                    });
                    console.log("fileHandle SVG", fileHandle)
                    lastFileHandleSVG = fileHandle
                    currentFilenameSVG = fileHandle.name

                    const fileStream = await fileHandle.createWritable();

                    // (C) WRITE FILE
                    await fileStream.write(svgBlob);
                    await fileStream.close();

                } catch (error: any) {
                    // Abbrechen im Speichern-Dialog ist kein Fehler
                    if (error?.name !== 'AbortError') alert(error.message);
                }

                // Zeichnung auf Bildschirm wieder herstellen

                init_two_cad('artboard_cad');
                init_cad(2);

                return
            }

            // für den Rest des Feldes

            try {
                saveAs(svgBlob, filename);
            } catch (error: any) {
                alert(error.message);
            }

            // Zeichnung auf Bildschirm wieder herstellen

            init_two_cad('artboard_cad');
            init_cad(2);
        }
    }
}