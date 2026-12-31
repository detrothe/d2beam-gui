import { msg, str } from '@lit/localize';
import { STABTYP_BIEGESTAB, STABTYP_SCHICHT_1, ist_bernoullistab } from "./stabtypen";
import { hat_schichtquerschnitt } from "./schicht_rechnen";
import { drDialogEdit_selected_elementlasten } from "../components/dr-dialog_edit_selected_elementlasten"
import { drDialogEdit_selected_staebe } from "../components/dr-dialog_edit_selected_staebe"
import { drDialogElementlasten } from "../components/dr-dialog_elementlasten"
import { drDialogKnotenlast } from "../components/dr-dialog_knotenlast"
import { drDialogKnotenmasse } from "../components/dr-dialog_knotenmasse"
import { drDialogKnotenverformung } from "../components/dr-dialog_knotenverformung"
import { drDialogKopieren } from "../components/dr-dialog_kopieren"
import { drDialogSelektTyp } from "../components/dr-dialog_selekt_typ"
import { drDialogStabEigenschaften } from "../components/dr-dialog_stab_eigenschaften"
import { einflusslinien } from "./rechnen_optionen"
import {
    check_doppelte_Masse,
    check_doppeltes_Lager,
    check_doppelter_Stab,
    CAD_COPY_SELECTED,
    CAD_KNLAST,
    CAD_KNMASSE,
    CAD_KNOTVERFORMUNG,
    CAD_LAGER,
    CAD_SELECT_MULTI,
    CAD_STAB,
    CAD_UNSELECT_MULTI,
    list,
    tr,
    two
} from "./cad_zustand"
import { init_cad } from "./cad_aufrufe"
import { showDialog_elementlast, showDialog_knotenlast, showDialog_knotenmasse, showDialog_lager, read_lager_dialog, uebernimm_lagerwerte, write_elementlast_dialog, write_knotenlast_dialog, write_knotenmasse_dialog, write_lager_dialog } from "./cad_buttons"
import { buttons_control, set_multi_select_aufrufe, type TMultiArt } from "./cad_modus"
import { drawer_1_control, set_help_text } from "./cad_hilfe"
import { draw_knotenlast, draw_knotenmasse, draw_lager, drawStab } from "./cad_draw_elemente"
import { find_max_Lastfall, find_maxValues_eloads, set_max_lastfall } from "./cad_lastfaelle";
import { CNodeDisp, draw_knotenverformung, showDialog_knotenverformung, write_knotenverformung_dialog } from "./cad_knotenverformung"
import { add_cad_node, add_element_nodes, find_nearest_stab_node, get_cad_node_X, get_cad_node_Z } from "./cad_node"
import { TCAD_Element, TCAD_ElLast, TCAD_Stab, TCAD_Streckenlast, TCAD_Einzellast, TCAD_Temperaturlast, TCAD_Vorspannung, TCAD_Spannschloss, TCAD_Stabvorverformung, TCAD_Versetzung, TCAD_Knotenlast, TCAD_Knotenmasse, TCAD_Lager, TCAD_Knotenverformung } from "./CCAD_element"
import { berechnungErforderlich, System } from "./globals"
import { querschnittset, voutenquerschnitte } from "./querschnitte"
import { federkennlinie_in_staeben_ersetzen, federkennlinien, get_federkennlinie } from "./federkennlinien"
import { TLoads, TMass, TNode } from "./rechnen_typen"
import { alertdialog } from "./confirm_dialog"
import { strang_bilden, strang_vorverformung, type TStrangStab } from "./strang"
import { spannglied_anlegen } from "./schicht_querschnitt_liste"



let ncopies = 1;
let dx_copy = 0;
let dz_copy = 0;
let copy_option = 1;
let copy_eload = false;

let mode_multi_selected_elementlast_aendern = false;
let mode_multi_selected_knotenlast_aendern = false;
let mode_multi_selected_knotenmasse_aendern = false;
let mode_multi_selected_knotenverformung_aendern = false;
let mode_multi_selected_lager_aendern = false;
let mode_strang_vorverformung = false;     // Dialog Elementlast für eine Stabvorverformung über den Strang

// cad_buttons.ts fragt nach „ok“ in den Dialogen über cad_modus.ts, ob ein Änderungsmodus der Mehrfachauswahl
// aktiv ist, und lässt die Werte übernehmen (ohne cad_select.ts zu importieren)
function multi_select_aktiv(art: TMultiArt): boolean {
    if (art === 'lager') {
        return mode_multi_selected_lager_aendern;
    } else if (art === 'knotenmasse') {
        return mode_multi_selected_knotenmasse_aendern;
    } else if (art === 'knotenlast') {
        return mode_multi_selected_knotenlast_aendern;
    } else if (art === 'elementlast') {
        return mode_multi_selected_elementlast_aendern;
    } else if (art === 'knotenverformung') {
        return mode_multi_selected_knotenverformung_aendern;
    } else {
        return mode_strang_vorverformung;
    }
}

function multi_select_uebernehmen(art: TMultiArt) {
    if (art === 'lager') {
        update_multi_selected_lager();
    } else if (art === 'knotenmasse') {
        update_multi_selected_knotenmasse();
    } else if (art === 'knotenlast') {
        update_multi_selected_knotenlast();
    } else if (art === 'elementlast') {
        update_multi_selected_elementlast();
    } else if (art === 'knotenverformung') {
        update_multi_selected_knotenverformung();
    } else {
        update_strang_vorverformung();
    }
}

set_multi_select_aufrufe({
    aktiv: multi_select_aktiv,
    uebernehmen: multi_select_uebernehmen,
    reset: reset_multi_selected_modes,
});

//------------------------------------------------------------------------------------------------------
export function select_multi_button(art: number) {
    //----------------------------------------------------------------------------------------------------

    if (buttons_control.select_multi_aktiv) {
        buttons_control.reset(0)
    } else {
        buttons_control.reset(0)
        buttons_control.select_multi_aktiv = true
        buttons_control.art = art
        buttons_control.cad_eingabe_aktiv = true
        buttons_control.typ_cad_element = CAD_SELECT_MULTI
        set_help_text('CAD Element picken');
        buttons_control.n_input_points = 1
        buttons_control.button_pressed = true;

    }
}


//------------------------------------------------------------------------------------------------------
export function unselect_multi_button(art: number) {
    //----------------------------------------------------------------------------------------------------

    if (buttons_control.unselect_multi_aktiv) {
        buttons_control.reset(0)
    } else {
        buttons_control.reset(0)
        buttons_control.unselect_multi_aktiv = true
        buttons_control.art = art
        buttons_control.cad_eingabe_aktiv = true
        buttons_control.typ_cad_element = CAD_UNSELECT_MULTI
        set_help_text('CAD Element picken');
        buttons_control.n_input_points = 1
        buttons_control.button_pressed = true;

    }
}

//------------------------------------------------------------------------------------------------------
export function unselect_all_button() {
    //----------------------------------------------------------------------------------------------------

    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as TCAD_Element;
        obj.multiSelected = false;
        if (obj.elTyp === CAD_STAB) {
            for (let j = 0; j < (obj as TCAD_Stab).elast.length; j++) {
                (obj as TCAD_Stab).elast[j].multiSelected = false;
            }
        }
    }

    buttons_control.reset();
    drawer_1_control.reset();


}


//------------------------------------------------------------------------------------------------------
function kopierbares_selektiert(): boolean {
    //----------------------------------------------------------------------------------------------------
    for (const o of list) {
        if (o.multiSelected && [CAD_STAB, CAD_LAGER, CAD_KNLAST, CAD_KNMASSE, CAD_KNOTVERFORMUNG].includes(o.elTyp)) return true;
    }
    return false;
}

//------------------------------------------------------------------------------------------------------
export function copy_selected_button() {
    //----------------------------------------------------------------------------------------------------

    if (buttons_control.copy_selected_aktiv) {
        buttons_control.reset(0)
    } else if (!kopierbares_selektiert()) {
        buttons_control.reset()
        alertdialog('ok', msg('Es sind keine Elemente zum Kopieren selektiert (Stäbe, Lager, Knotenlasten, Knotenmassen, Knotenverformungen).'));
    } else {
        buttons_control.reset(0)
        buttons_control.copy_selected_aktiv = true
        buttons_control.cad_eingabe_aktiv = true
        buttons_control.typ_cad_element = CAD_COPY_SELECTED
        set_help_text('Pfeilende von Kopiervektor picken');
        buttons_control.n_input_points = 2
        buttons_control.button_pressed = true;

        showDialog_kopieren();
    }

}


//------------------------------------------------------------------------------------------------------
export function select_typ_button() {
    //----------------------------------------------------------------------------------------------------

    buttons_control.reset()

    showDialog_selekt_typ();
}

//------------------------------------------------------------------------------------------------------
export function copy_selected(dx0: number, dz0: number) {
    //----------------------------------------------------------------------------------------------------

    let fehler_stab = false;

    if (ncopies < 1) return;
    if (dx0 * dx0 + dz0 * dz0 < 0.01 * 0.01) {
        alertdialog('ok', msg('Der Kopiervektor ist null, es wurde nichts kopiert.'));
        return;
    }

    let lsize = list.size
    const lsize_vorher = lsize;

    for (let i = 0; i < lsize; i++) {
        let obj = list.getNext(i) as TCAD_Element;
        if (obj.multiSelected) {
            if (obj.elTyp === CAD_STAB) {

                let x1 = get_cad_node_X((obj as TCAD_Stab).index1)
                let z1 = get_cad_node_Z((obj as TCAD_Stab).index1)
                let x2 = get_cad_node_X((obj as TCAD_Stab).index2)
                let z2 = get_cad_node_Z((obj as TCAD_Stab).index2)

                let dx = dx0, dz = dz0;
                for (let k = 0; k < ncopies; k++) {
                    let index1 = add_cad_node(x1 + dx, z1 + dz, 1);
                    let index2 = add_cad_node(x2 + dx, z2 + dz, 1);
                    if (check_doppelter_Stab(index1, index2)) {
                        fehler_stab = true;     // an dieser Stelle gibt es schon einen Stab
                    } else {
                        add_element_nodes(index1);
                        add_element_nodes(index2);

                        let qname = (obj as TCAD_Stab).get_name_querschnitt();
                        let group = null;
                        const stab_obj = new TCAD_Stab(group, index1, index2, qname, CAD_STAB);
                        list.append(stab_obj);

                        group = drawStab(stab_obj, tr);
                        two.add(group);

                        stab_obj.setTwoObj(group)

                        stab_obj.k_0 = (obj as TCAD_Stab).k_0;
                        stab_obj.k_1 = (obj as TCAD_Stab).k_1;
                        stab_obj.aL = (obj as TCAD_Stab).aL;
                        stab_obj.aR = (obj as TCAD_Stab).aR;
                        stab_obj.nGelenke = (obj as TCAD_Stab).nGelenke;
                        for (let j = 0; j < 6; j++)  stab_obj.gelenk[j] = (obj as TCAD_Stab).gelenk[j];
                        for (let j = 0; j < 6; j++)  stab_obj.feder[j] = (obj as TCAD_Stab).feder[j];
                        stab_obj.sinus = (obj as TCAD_Stab).sinus;
                        stab_obj.cosinus = (obj as TCAD_Stab).cosinus;
                        stab_obj.alpha = (obj as TCAD_Stab).alpha;
                        stab_obj.stabTyp = (obj as TCAD_Stab).stabTyp;
                        stab_obj.name_querschnitt_ende = (obj as TCAD_Stab).name_querschnitt_ende;
                        stab_obj.voute_lage = (obj as TCAD_Stab).voute_lage;
                        stab_obj.versatz_a = (obj as TCAD_Stab).versatz_a;
                        stab_obj.versatz_e = (obj as TCAD_Stab).versatz_e;
                        stab_obj.int_art = (obj as TCAD_Stab).int_art;
                        stab_obj.n_int = (obj as TCAD_Stab).n_int;
                        stab_obj.set_schicht_daten((obj as TCAD_Stab).qs_umgekehrt, (obj as TCAD_Stab).bewehrung);
                        stab_obj.nTeil = (obj as TCAD_Stab).nTeil;
                        stab_obj.lastgurt = (obj as TCAD_Stab).lastgurt;
                        for (const linie of (obj as TCAD_Stab).einfluss) stab_obj.einfluss.push({ ...linie });

                        if (copy_eload) {

                            let neloads = (obj as TCAD_Stab).elast.length;
                            for (let j = 0; j < neloads; j++) {
                                if ((obj as TCAD_Stab).elast[j].className === "TCAD_Streckenlast") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Streckenlast
                                    stab_obj.add_streckenlast(ob.lastfall, ob.art, ob.pL, ob.pR, ob.xa, ob.xb);
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Einzellast") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Einzellast
                                    stab_obj.add_einzellast(ob.lastfall, ob.xe, ob.Pz, ob.M, ob.Px, ob.alpha, ob.stabbezug);
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Temperaturlast") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Temperaturlast
                                    stab_obj.add_temperaturlast(ob.lastfall, ob.To, ob.Tu);
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Vorspannung") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Vorspannung
                                    stab_obj.add_vorspannung(ob.lastfall, ob.sigmaV, ob.spannglied ?? '');
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Spannschloss") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Spannschloss
                                    stab_obj.add_spannschloss(ob.lastfall, ob.ds);
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Stabvorverformung") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Stabvorverformung
                                    stab_obj.add_stabvorverformung(ob.lastfall, ob.w0a, ob.w0m, ob.w0e, ob.eingabeart);
                                } else if ((obj as TCAD_Stab).elast[j].className === "TCAD_Versetzung") {
                                    let ob = (obj as TCAD_Stab).elast[j] as TCAD_Versetzung
                                    stab_obj.add_versetzung(ob.lastfall, ob.xv, ob.du, ob.dw, ob.dphi);
                                }
                            }
                        }
                    }

                    dx += dx0;
                    dz += dz0;
                }
            }
        }
    }

    // Knotenelemente: jede Kopie bekommt eigene Datenobjekte (sonst ändert Editieren einer Kopie alle)
    let fehler_masse = false;
    let fehler_lager = false;
    let fehler_doppelt = false;      // gleiche Knotenlast/-verformung lag dort schon
    let fehler_kein_knoten = false;  // am Zielort kein Knoten mit Stab
    lsize = list.size
    for (let i = 0; i < lsize; i++) {
        let obj = list.getAt(i) as TCAD_Element;  // wegen innerer Schleife kein getNext möglich
        if (!obj.multiSelected) continue;
        if (obj.elTyp !== CAD_KNMASSE && obj.elTyp !== CAD_LAGER && obj.elTyp !== CAD_KNLAST && obj.elTyp !== CAD_KNOTVERFORMUNG) continue;

        const x1 = get_cad_node_X(obj.index1)
        const z1 = get_cad_node_Z(obj.index1)

        let dx = dx0, dz = dz0;
        for (let k = 0; k < ncopies; k++) {
            const index = stabknoten_an(x1 + dx, z1 + dz);
            dx += dx0;
            dz += dz0;
            if (index < 0) { fehler_kein_knoten = true; continue; }

            let el: TCAD_Element | null = null;
            let group: any = null;

            if (obj.elTyp === CAD_KNMASSE) {
                if (check_doppelte_Masse(index)) { fehler_masse = true; continue; }
                const masse = new TMass();
                masse.mass = (obj as TCAD_Knotenmasse).masse.mass;
                masse.theta = (obj as TCAD_Knotenmasse).masse.theta;
                el = new TCAD_Knotenmasse(null, index, masse, CAD_KNMASSE);
                group = draw_knotenmasse(tr, el as TCAD_Knotenmasse, get_cad_node_X(index), get_cad_node_Z(index));
            }
            else if (obj.elTyp === CAD_LAGER) {
                if (check_doppeltes_Lager(index)) { fehler_lager = true; continue; }
                const node = new TNode();
                uebernimm_lagerwerte((obj as TCAD_Lager).node, node);
                el = new TCAD_Lager(null, index, node, CAD_LAGER);
                for (const linie of (obj as TCAD_Lager).einfluss) (el as TCAD_Lager).einfluss.push({ ...linie });
                group = draw_lager(tr, el as TCAD_Lager);
            }
            else if (obj.elTyp === CAD_KNLAST) {
                const org = (obj as TCAD_Knotenlast).knlast;
                if (gleiche_knotenlast_vorhanden(index, org)) { fehler_doppelt = true; continue; }
                const knlast = new TLoads();
                for (let j = 0; j < 3; j++) knlast.p[j] = org.p[j];
                knlast.lf = org.lf;
                knlast.Px_org = org.Px_org;
                knlast.Pz_org = org.Pz_org;
                knlast.alpha = org.alpha;
                knlast.Px = org.Px;
                knlast.Pz = org.Pz;
                el = new TCAD_Knotenlast(null, index, knlast, CAD_KNLAST);
                group = draw_knotenlast(tr, el as TCAD_Knotenlast, index, 1, 0, true);
            }
            else {   // CAD_KNOTVERFORMUNG
                const org = (obj as TCAD_Knotenverformung).nodeDisp;
                if (gleiche_knotenverformung_vorhanden(index, org)) { fehler_doppelt = true; continue; }
                const nodeDisp = new CNodeDisp();
                nodeDisp.lf = org.lf;
                nodeDisp.dispx0 = org.dispx0;
                nodeDisp.dispz0 = org.dispz0;
                nodeDisp.phi0 = org.phi0;
                el = new TCAD_Knotenverformung(null, index, nodeDisp, CAD_KNOTVERFORMUNG);
                group = draw_knotenverformung(tr, el as TCAD_Knotenverformung, 1, 0, true);
            }

            list.append(el);
            add_element_nodes(index);
            two.add(group);
            el.setTwoObj(group);
        }
    }

    // alle Hinweise in einer Meldung, nicht mehrere Dialoge übereinander
    const hinweise: string[] = [];
    if (fehler_stab) hinweise.push(msg('Mindestens ein Stab wurde nicht kopiert, weil zwischen den Zielknoten bereits ein Stab vorhanden ist.'));
    if (fehler_masse) hinweise.push(msg('einer oder mehrere Knoten hat(haben) schon eine Knotenmasse, nur eine Masse pro Knoten ist zulässig, es erfolgte keine Änderung bei den betroffenen Knoten.'));
    if (fehler_lager) hinweise.push(msg('einer oder mehrere Knoten hat(haben) schon eine Lagerung, nur ein Lager pro Knoten ist zulässig, es erfolgte keine Änderung bei den betroffenen Knoten.'));
    if (fehler_doppelt) hinweise.push(msg('Mindestens eine Knotenlast oder Knotenverformung wurde nicht kopiert, weil am Zielknoten bereits eine gleiche vorhanden ist.'));
    if (fehler_kein_knoten) hinweise.push(msg('Mindestens ein Lager, eine Knotenlast, Knotenmasse oder Knotenverformung wurde nicht kopiert, weil am Zielort kein Knoten mit Stab liegt.'));
    if (hinweise.length > 0) alertdialog('ok', hinweise.join('<br><br>'));

    if (list.size > lsize_vorher) {
        find_max_Lastfall();
        find_maxValues_eloads();
        berechnungErforderlich(true);
    }
    two.update();

}

//------------------------------------------------------------------------------------------------------
function stabknoten_an(x: number, z: number): number {
    //----------------------------------------------------------------------------------------------------
    // Knoten mit Stab genau an (x, z), gleiche Toleranz wie add_cad_node (1 cm);
    // nicht die Fangweite des Cursors, sonst würde je nach Zoom ein Nachbarknoten getroffen
    const index = find_nearest_stab_node(x, z);
    if (index < 0) return -1;
    const ddx = get_cad_node_X(index) - x, ddz = get_cad_node_Z(index) - z;
    return ddx * ddx + ddz * ddz < 0.01 * 0.01 ? index : -1;
}

//------------------------------------------------------------------------------------------------------
function gleiche_knotenlast_vorhanden(index: number, last: TLoads): boolean {
    //----------------------------------------------------------------------------------------------------
    for (const o of list) {
        if (o.elTyp !== CAD_KNLAST || o.index1 !== index) continue;
        const k = (o as TCAD_Knotenlast).knlast;
        if (k.lf === last.lf && k.Px_org === last.Px_org && k.Pz_org === last.Pz_org && k.p[2] === last.p[2] && k.alpha === last.alpha) return true;
    }
    return false;
}

//------------------------------------------------------------------------------------------------------
function gleiche_knotenverformung_vorhanden(index: number, v: CNodeDisp): boolean {
    //----------------------------------------------------------------------------------------------------
    for (const o of list) {
        if (o.elTyp !== CAD_KNOTVERFORMUNG || o.index1 !== index) continue;
        const d = (o as TCAD_Knotenverformung).nodeDisp;
        if (d.lf === v.lf && d.dispx0 === v.dispx0 && d.dispz0 === v.dispz0 && d.phi0 === v.phi0) return true;
    }
    return false;
}


//---------------------------------------------------------------------------------------------------------------

function showDialog_kopieren() {
    //------------------------------------------------------------------------------------------------------------

    console.log("showDialog_kopieren()");

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_kopieren");
        console.log("id_dialog_kopieren", el);

        console.log("shadow", el?.shadowRoot?.getElementById("dialog_kopieren")),
            (el?.shadowRoot?.getElementById("dialog_kopieren") as HTMLDialogElement).addEventListener("close", dialog_kopieren_closed);

        (el?.shadowRoot?.getElementById("dialog_kopieren") as HTMLDialogElement).showModal();
    }
}

//---------------------------------------------------------------------------------------------------------------
function dialog_kopieren_closed(this: any, e: any) {
    //------------------------------------------------------------------------------------------------------------
    console.log("Event dialog_kopieren_closed", e);
    console.log("this", this);
    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const ele = shadow.getElementById("id_dialog_kopieren") as HTMLDialogElement;

        // ts-ignore
        const returnValue = this.returnValue;

        (ele?.shadowRoot?.getElementById("dialog_kopieren") as HTMLDialogElement).removeEventListener("close", dialog_kopieren_closed);

        if (returnValue === "ok") {
            console.log("sieht gut aus");

            const el = shadow.getElementById("id_dialog_kopieren") as drDialogKopieren;

            ncopies = el.get_ncopies();
            copy_eload = el.get_copy_eload();

            copy_option = el.get_option();

            if (ncopies < 1) {
                alertdialog('ok', msg('Anzahl der Kopien muss eine ganze Zahl größer 0 sein'));
                buttons_control.reset();
                drawer_1_control.reset();
            }
            else if (copy_option === 0) {
                dx_copy = el.get_dx();
                dz_copy = el.get_dz();
                copy_selected(dx_copy, dz_copy);
                buttons_control.reset();
                drawer_1_control.reset();
            }
        }
        else {
            buttons_control.reset();
            drawer_1_control.reset();
        }
    }

}



//---------------------------------------------------------------------------------------------------------------

function showDialog_selekt_typ() {
    //------------------------------------------------------------------------------------------------------------

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_selekt_typ");

        (el?.shadowRoot?.getElementById("dialog_selekt_typ") as HTMLDialogElement).addEventListener("close", dialog_selekt_typ_closed);

        // Einflusslinien: Lasten sind ausgeblendet und nicht wählbar
        const gruppe = el?.shadowRoot?.getElementById('id_typ') as any;
        for (const wert of ['1', '2', '5']) {
            const knopf = gruppe?.querySelector('sl-radio[value="' + wert + '"]') as any;
            if (knopf) knopf.disabled = einflusslinien;
            if (einflusslinien && gruppe?.value === wert) gruppe.value = '0';
        }

        (el?.shadowRoot?.getElementById("dialog_selekt_typ") as HTMLDialogElement).showModal();
    }
}

//---------------------------------------------------------------------------------------------------------------
function dialog_selekt_typ_closed(this: any, e: any) {
    //------------------------------------------------------------------------------------------------------------
    console.log("Event dialog_selekt_typ_closed", e);
    console.log("this", this);
    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const ele = shadow.getElementById("id_dialog_selekt_typ") as HTMLDialogElement;

        // ts-ignore
        const returnValue = this.returnValue;

        (ele?.shadowRoot?.getElementById("dialog_selekt_typ") as HTMLDialogElement).removeEventListener("close", dialog_selekt_typ_closed);

        if (returnValue === "ok") {
            console.log("sieht gut aus");

            const el = shadow.getElementById("id_dialog_selekt_typ") as drDialogSelektTyp;

            let eltyp = el.get_option();

            for (let i = 0; i < list.size; i++) {
                let obj = list.getNext(i) as TCAD_Element;
                if (obj.elTyp === CAD_STAB && eltyp == 0) obj.multiSelected = true;
                else if (obj.elTyp === CAD_KNLAST && eltyp === 2) obj.multiSelected = true;
                else if (obj.elTyp === CAD_LAGER && eltyp === 3) obj.multiSelected = true;
                else if (obj.elTyp === CAD_KNMASSE && eltyp === 4) obj.multiSelected = true;
                else if (obj.elTyp === CAD_KNOTVERFORMUNG && eltyp === 5) obj.multiSelected = true;

                else if (obj.elTyp === CAD_STAB && eltyp === 1) {
                    for (let j = 0; j < (obj as TCAD_Stab).elast.length; j++) {
                        (obj as TCAD_Stab).elast[j].multiSelected = true;
                    }
                }
            }
        }

        buttons_control.reset();
        drawer_1_control.reset();
    }
}


//------------------------------------------------------------------------------------------------------
function reset_multi_selected_modes() {
    //----------------------------------------------------------------------------------------------------
    // wird von buttons_control.reset() aufgerufen: nach Abbruch eines Dialogs darf kein Änderungsmodus
    // stehen bleiben, sonst würde die nächste normale Eingabe die selektierten Elemente überschreiben
    mode_multi_selected_elementlast_aendern = false;
    mode_multi_selected_knotenlast_aendern = false;
    mode_multi_selected_knotenmasse_aendern = false;
    mode_multi_selected_knotenverformung_aendern = false;
    mode_multi_selected_lager_aendern = false;
    if (mode_strang_vorverformung) {   // Abbruch: Auswahl des Lasttyps wieder zeigen
        (document.getElementById('id_haupt')?.shadowRoot?.getElementById("id_dialog_elementlast") as drDialogElementlasten | null)?.set_display_group_typ(true);
    }
    mode_strang_vorverformung = false;
}

// Dialoge beim Editieren selektierter Elemente werden nacheinander gezeigt, nicht übereinander
let edit_schritte: (() => HTMLDialogElement | null)[] = [];

//------------------------------------------------------------------------------------------------------
function naechster_edit_schritt() {
    //----------------------------------------------------------------------------------------------------
    const schritt = edit_schritte.shift();
    if (!schritt) return;
    const dlg = schritt();
    if (dlg) warte_auf_dialogende(dlg);
    else naechster_edit_schritt();
}

//------------------------------------------------------------------------------------------------------
function warte_auf_dialogende(dlg: HTMLDialogElement) {
    //----------------------------------------------------------------------------------------------------
    dlg.addEventListener('close', () => {
        // erst nach den eigentlichen close-Handlern weitermachen; hat der Vordialog einen
        // Folgedialog geöffnet (Option „alles ändern“), dann auf dessen Ende warten
        setTimeout(() => {
            const folge = folge_dialog_offen();
            if (folge) warte_auf_dialogende(folge);
            else naechster_edit_schritt();
        }, 0);
    }, { once: true });
}

//------------------------------------------------------------------------------------------------------
function folge_dialog_offen(): HTMLDialogElement | null {
    //----------------------------------------------------------------------------------------------------
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    for (const [id, dlg_id] of [['id_dialog_stab_eigenschaften', 'dialog_stabeigenschaften'], ['id_dialog_elementlast', 'dialog_elementlast']]) {
        const dlg = shadow?.getElementById(id)?.shadowRoot?.getElementById(dlg_id) as HTMLDialogElement | null;
        if (dlg?.open) return dlg;
    }
    return null;
}

//------------------------------------------------------------------------------------------------------
function dialog_von(id: string, dlg_id: string): HTMLDialogElement | null {
    //----------------------------------------------------------------------------------------------------
    return document.getElementById('id_haupt')?.shadowRoot?.getElementById(id)?.shadowRoot?.getElementById(dlg_id) as HTMLDialogElement | null;
}

//------------------------------------------------------------------------------------------------------
function erstes_selektiertes(elTyp: number): TCAD_Element | null {
    //----------------------------------------------------------------------------------------------------
    // Dialoge beim gemeinsamen Ändern werden mit den Werten des ersten selektierten Elements vorbelegt
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Element;
        if (obj.elTyp === elTyp && obj.multiSelected) return obj;
    }
    return null;
}

//------------------------------------------------------------------------------------------------------
function erste_selektierte_stablast(): TCAD_ElLast | null {
    //----------------------------------------------------------------------------------------------------
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Element;
        if (obj.elTyp !== CAD_STAB) continue;
        for (const elast of (obj as TCAD_Stab).elast) if (elast.multiSelected) return elast;
    }
    return null;
}

//------------------------------------------------------------------------------------------------------
export function edit_selected_button() {
    //----------------------------------------------------------------------------------------------------

    buttons_control.reset()

    let nStaebe_edit_selected = 0;
    let nStablasten_edit_selected = 0;
    let nKnLast_edit_selected = 0;
    let nLager_edit_selected = 0;
    let nMassen_edit_selected = 0;
    let nKnVerformung_edit_selected = 0;

    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as TCAD_Element;
        if (obj.multiSelected) {
            if (obj.elTyp === CAD_STAB) nStaebe_edit_selected++;
            else if (obj.elTyp === CAD_KNLAST) nKnLast_edit_selected++;
            else if (obj.elTyp === CAD_LAGER) nLager_edit_selected++;
            else if (obj.elTyp === CAD_KNMASSE) nMassen_edit_selected++;
            else if (obj.elTyp === CAD_KNOTVERFORMUNG) nKnVerformung_edit_selected++;
        }
        // Stablasten unabhängig davon, ob der Stab selbst selektiert ist
        if (obj.elTyp === CAD_STAB) {
            for (let j = 0; j < (obj as TCAD_Stab).elast.length; j++) {
                if ((obj as TCAD_Stab).elast[j].multiSelected) nStablasten_edit_selected++;
            }
        }
    }

    edit_schritte = [];

    if (nStaebe_edit_selected > 0) edit_schritte.push(() => showDialog_edit_selected_staebe(nStaebe_edit_selected));

    if (nStablasten_edit_selected > 0) edit_schritte.push(() => showDialog_edit_selected_stablasten());

    if (nLager_edit_selected > 0) edit_schritte.push(() => {
        const erstes = erstes_selektiertes(CAD_LAGER) as TCAD_Lager | null;
        if (erstes) write_lager_dialog(erstes.node);
        mode_multi_selected_lager_aendern = true;
        showDialog_lager();
        return dialog_von('id_dialog_lager', 'dialog_lager');
    });
    if (nKnLast_edit_selected > 0) edit_schritte.push(() => {
        const erstes = erstes_selektiertes(CAD_KNLAST) as TCAD_Knotenlast | null;
        if (erstes) write_knotenlast_dialog(erstes.knlast);
        mode_multi_selected_knotenlast_aendern = true;
        showDialog_knotenlast(true);
        return dialog_von('id_dialog_knotenlast', 'dialog_knotenlast');
    });
    if (nMassen_edit_selected > 0) edit_schritte.push(() => {
        const erstes = erstes_selektiertes(CAD_KNMASSE) as TCAD_Knotenmasse | null;
        if (erstes) write_knotenmasse_dialog(erstes.masse);
        mode_multi_selected_knotenmasse_aendern = true;
        showDialog_knotenmasse();
        return dialog_von('id_dialog_knotenmasse', 'dialog_knotenmasse');
    });
    if (nKnVerformung_edit_selected > 0) edit_schritte.push(() => {
        const erstes = erstes_selektiertes(CAD_KNOTVERFORMUNG) as TCAD_Knotenverformung | null;
        if (erstes) write_knotenverformung_dialog(erstes.nodeDisp);
        mode_multi_selected_knotenverformung_aendern = true;
        showDialog_knotenverformung();
        return dialog_von('id_dialog_knotenverformung', 'dialog_knotenverformung');
    });

    if (edit_schritte.length === 0) {
        alertdialog('ok', msg('Es sind keine Elemente selektiert.'));
        return;
    }

    naechster_edit_schritt();
}



//---------------------------------------------------------------------------------------------------------------
function showDialog_edit_selected_stablasten(): HTMLDialogElement | null {
    //------------------------------------------------------------------------------------------------------------

    const dlg = dialog_von("id_dialog_edit_selected_elementlasten_typ", "dialog_edit_selected_elementloads");
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById("id_dialog_edit_selected_elementlasten_typ") as drDialogEdit_selected_elementlasten | null;
    const erste = erste_selektierte_stablast();
    if (el && erste) el.set_lastfall(erste.lastfall);
    el?.leere_p_felder();
    if (dlg) {
        dlg.addEventListener("close", dialog_edit_selected_stablasten_closed);
        dlg.showModal();
    }
    return dlg;
}


//---------------------------------------------------------------------------------------------------------------
function dialog_edit_selected_stablasten_closed(this: any, _e: any) {
    //------------------------------------------------------------------------------------------------------------
    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_edit_selected_elementlasten_typ") as drDialogEdit_selected_elementlasten;

        const returnValue = this.returnValue;

        (el?.shadowRoot?.getElementById("dialog_edit_selected_elementloads") as HTMLDialogElement).removeEventListener("close", dialog_edit_selected_stablasten_closed);

        // vor einem evtl. Folgedialog, reset() setzt auch die Änderungsmodi zurück
        buttons_control.reset();
        drawer_1_control.reset();

        if (returnValue === "ok") {

            let option = el.get_option();

            if (option === 0) {
                let lastfall = el.get_lastfall();
                if (lastfall > 0 && Number.isInteger(lastfall)) {
                    for (let i = 0; i < list.size; i++) {
                        let obj = list.getNext(i) as TCAD_Element;

                        if (obj.elTyp === CAD_STAB) {
                            for (let j = 0; j < (obj as TCAD_Stab).elast.length; j++) {
                                if ((obj as TCAD_Stab).elast[j].multiSelected) {
                                    (obj as TCAD_Stab).elast[j].lastfall = lastfall;
                                };
                            }
                        }
                    }
                    find_max_Lastfall();
                    find_maxValues_eloads();
                    berechnungErforderlich(true);
                    init_cad(2);
                } else {
                    alertdialog('ok', msg('Lastfall muss eine ganze Zahl größer 0 sein'));
                }
            }
            else if (option === 1) {
                // leeres Feld: Wert bleibt unverändert
                let pa = el.get_pa();
                let pe = el.get_pe();

                for (let i = 0; i < list.size; i++) {
                    let obj = list.getNext(i) as TCAD_Element;

                    if (obj.elTyp === CAD_STAB) {
                        for (let j = 0; j < (obj as TCAD_Stab).elast.length; j++) {
                            if ((obj as TCAD_Stab).elast[j].multiSelected) {
                                if ((obj as TCAD_Stab).elast[j].typ === 0) {
                                    if (pa !== null) ((obj as TCAD_Stab).elast[j] as TCAD_Streckenlast).pL = pa;
                                    if (pe !== null) ((obj as TCAD_Stab).elast[j] as TCAD_Streckenlast).pR = pe;
                                }
                            }
                        }
                    }
                }
                find_max_Lastfall();
                find_maxValues_eloads();
                berechnungErforderlich(true);
                init_cad(2);
            }
            else if (option === 2) {
                const erste = erste_selektierte_stablast();
                if (erste) write_elementlast_dialog(erste);
                // Lasttyp wählbar (nach Abbruch einer Einzeländerung könnte die Auswahl noch ausgeblendet sein)
                (shadow.getElementById("id_dialog_elementlast") as drDialogElementlasten).set_display_group_typ(true);
                mode_multi_selected_elementlast_aendern = true;
                showDialog_elementlast();
            }
        }
    }
}


//------------------------------------------------------------------------------------------------------
function update_multi_selected_elementlast() {
    //--------------------------------------------------------------------------------------------------

    let ok = true

    mode_multi_selected_elementlast_aendern = false;

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_elementlast") as drDialogElementlasten;
        el.set_display_group_typ(true);

        let typ = el.get_typ();
        let lf = el.get_lastfall()

        if (lf <= 0) {
            ok = false;
            alertdialog('ok', 'Lastfall muss größer 0 sein');
        }
        else {

            if (typ === 0) {
                let pa = el.get_pa()
                let pe = el.get_pe()

                if (pa === 0 && pe === 0) {
                    ok = false;
                    alertdialog('ok', 'mind. eine Last muss ungleich null sein');
                }
            }
            else if (typ === 1) {
                let x = el.get_x();
                let P = el.get_P();
                let M = el.get_M();
                let Px = el.get_Px();

                if (x < 0) {
                    ok = false;
                    alertdialog('ok', msg('Angriffspunkt x muss größer gleich null sein'));

                } else if (Px === 0 && P === 0 && M === 0) {
                    ok = false;
                    alertdialog('ok', 'mind. eine Last muss ungleich null sein');
                }
            }
            else if (typ === 2) {
                let To = el.get_To();
                let Tu = el.get_Tu();

                if (To === 0 && Tu === 0) {
                    ok = false;
                    alertdialog('ok', 'mind. eine Temperatur muss ungleich null sein');
                }
            }
            else if (typ === 3) {
                let sigmaV = el.get_sigmaV();

                if (sigmaV === 0) {
                    ok = false;
                    alertdialog('ok', 'Vorspannung muss ungleich null sein');
                }
            }
            else if (typ === 4) {
                let ds = el.get_ds();

                if (ds === 0) {
                    ok = false;
                    alertdialog('ok', 'Spannweg ds muss ungleich null sein');
                }
            }
            else if (typ === 5) {
                let w0a = el.get_w0a();
                let w0m = el.get_w0m();
                let w0e = el.get_w0e();

                if (w0a === 0 && w0m === 0 && w0e === 0) {
                    ok = false;
                    alertdialog('ok', 'mind. eine Stabverformung muss ungleich null sein');
                }
            }
            else if (typ === 6) {
                const text = el.versetzung_pruefen();

                if (text !== '') {
                    ok = false;
                    alertdialog('ok', text);
                }
            }

        }

        if (ok) {
            //console.log("update_multi_selected_elementlast", typ, art, lf, x, P, M)

            for (let i = 0; i < list.size; i++) {
                let obj = list.getNext(i) as TCAD_Stab;

                if (obj.elTyp === CAD_STAB) {
                    for (let j = 0; j < obj.elast.length; j++) {

                        if (obj.elast[j].multiSelected) {

                            if (typ === 0 && obj.elast[j].typ === typ) {       // Streckenlast
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Streckenlast).art = el.get_art();
                                (obj.elast[j] as TCAD_Streckenlast).pL = el.get_pa();
                                (obj.elast[j] as TCAD_Streckenlast).pR = el.get_pe();
                                (obj.elast[j] as TCAD_Streckenlast).xa = el.get_xa();
                                (obj.elast[j] as TCAD_Streckenlast).xb = el.get_xb();
                            }
                            else if (typ === 1 && obj.elast[j].typ === typ) {  // Einzelllast
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Einzellast).xe = el.get_x();
                                (obj.elast[j] as TCAD_Einzellast).Pz = el.get_P();
                                (obj.elast[j] as TCAD_Einzellast).M = el.get_M();
                                (obj.elast[j] as TCAD_Einzellast).Px = el.get_Px();
                                (obj.elast[j] as TCAD_Einzellast).alpha = el.get_alpha();
                                (obj.elast[j] as TCAD_Einzellast).stabbezug = el.get_stabbezug();
                            }
                            else if (typ === 2 && obj.elast[j].typ === typ) {  // Temperatur
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Temperaturlast).To = el.get_To();
                                (obj.elast[j] as TCAD_Temperaturlast).Tu = el.get_Tu();
                            }
                            else if (typ === 3 && obj.elast[j].typ === typ) {  // Vorspannung
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Vorspannung).sigmaV = el.get_sigmaV();
                                (obj.elast[j] as TCAD_Vorspannung).spannglied = el.get_spannglied();
                            }
                            else if (typ === 4 && obj.elast[j].typ === typ) {  // Spannschloss
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Spannschloss).ds = el.get_ds();
                            }
                            else if (typ === 5 && obj.elast[j].typ === typ) {  // Stabvorverformung
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Stabvorverformung).w0a = el.get_w0a();
                                (obj.elast[j] as TCAD_Stabvorverformung).w0m = el.get_w0m();
                                (obj.elast[j] as TCAD_Stabvorverformung).w0e = el.get_w0e();
                                (obj.elast[j] as TCAD_Stabvorverformung).eingabeart = el.get_w0_eingabeart();
                            }
                            else if (typ === 6 && obj.elast[j].typ === typ) {  // Versetzung
                                obj.elast[j].lastfall = lf;
                                set_max_lastfall(lf);
                                (obj.elast[j] as TCAD_Versetzung).xv = el.get_vx();
                                (obj.elast[j] as TCAD_Versetzung).du = el.get_du();
                                (obj.elast[j] as TCAD_Versetzung).dw = el.get_dw();
                                (obj.elast[j] as TCAD_Versetzung).dphi = el.get_dphi();
                            }
                        }

                    }
                }
            }

            find_maxValues_eloads();

            berechnungErforderlich(true);
            init_cad(2);
        }
    }
}


//------------------------------------------------------------------------------------------------------
function update_multi_selected_knotenlast() {
    //--------------------------------------------------------------------------------------------------

    mode_multi_selected_knotenlast_aendern = false;

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_knotenlast") as drDialogKnotenlast;



        let nur_lastfall = el.get_nur_lastfall();

        for (let i = 0; i < list.size; i++) {
            let obj = list.getNext(i) as TCAD_Knotenlast;

            if (obj.multiSelected && obj.className === 'TCAD_Knotenlast') {

                obj.knlast.lf = el.get_lastfall();
                set_max_lastfall(obj.knlast.lf);
                if (!nur_lastfall) {
                    obj.knlast.Px_org = el.get_Px();
                    obj.knlast.Pz_org = el.get_Pz();
                    obj.knlast.p[2] = el.get_My();
                    obj.knlast.alpha = el.get_alpha();

                    // Transformation in x-z Koordinatensystem

                    let phi = obj.knlast.alpha * Math.PI / 180

                    let si = Math.sin(phi)
                    let co = Math.cos(phi)

                    obj.knlast.Px = co * obj.knlast.Px_org + si * obj.knlast.Pz_org
                    obj.knlast.Pz = -si * obj.knlast.Px_org + co * obj.knlast.Pz_org
                }
            }
        }

        berechnungErforderlich(true);
        init_cad(2);
    }
}

//------------------------------------------------------------------------------------------------------
function erster_selektierter_stab(): TCAD_Stab | null {
    //----------------------------------------------------------------------------------------------------
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Element;
        if (obj.elTyp === CAD_STAB && obj.multiSelected) return obj as TCAD_Stab;
    }
    return null;
}

//------------------------------------------------------------------------------------------------------
function fuer_selektierte_staebe(aktion: (stab: TCAD_Stab) => void) {
    //----------------------------------------------------------------------------------------------------
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Element;
        if (obj.elTyp === CAD_STAB && obj.multiSelected) aktion(obj as TCAD_Stab);
    }
}

//------------------------------------------------------------------------------------------------------
function showDialog_edit_selected_staebe(nStaebe: number): HTMLDialogElement | null {
    //----------------------------------------------------------------------------------------------------
    // Vordialog: nur Teilung, nur Querschnitt oder alles ändern

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    const el = shadow?.getElementById("id_dialog_edit_selected_staebe") as drDialogEdit_selected_staebe | null;
    const dlg = dialog_von("id_dialog_edit_selected_staebe", "dialog_edit_selected_staebe");
    const stab = erster_selektierter_stab();
    if (!el || !dlg || !stab) return null;

    // Schichtenquerschnitte nur anbieten, wenn alle selektierten Stäbe Bernoulli-Stäbe sind
    let nur_bernoulli = true;
    fuer_selektierte_staebe((s) => { if (!ist_bernoullistab(s.get_stabtyp())) nur_bernoulli = false; });
    let typ = STABTYP_BIEGESTAB;
    if (nur_bernoulli) typ = STABTYP_SCHICHT_1;

    const names = querschnittset.map((q) => q.name);
    el.init(nStaebe, System === 0, stab.nTeil, typ, names, stab.get_name_querschnitt(), federkennlinien.map((k) => k.name),
        stab.get_bettung(), stab.get_schubbettung() ?? 0.0, einflusslinien, stab.lastgurt).then(() => {
        dlg.addEventListener("close", dialog_edit_selected_staebe_closed, { once: true });
        el.show();
    });
    return dlg;
}

//---------------------------------------------------------------------------------------------------------------
function dialog_edit_selected_staebe_closed(this: HTMLDialogElement) {
    //------------------------------------------------------------------------------------------------------------

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    const el = shadow?.getElementById("id_dialog_edit_selected_staebe") as drDialogEdit_selected_staebe | null;

    buttons_control.reset();
    drawer_1_control.reset();

    if (!el || this.returnValue !== "ok") return;

    const option = el.get_option();

    if (option === 0) {
        const nTeil = el.get_nteil();
        if (nTeil === null) {
            alertdialog('ok', msg('Anzahl Elemente muss eine ganze Zahl größer 0 sein'));
            return;
        }
        fuer_selektierte_staebe((stab) => { stab.nTeil = nTeil; });
        berechnungErforderlich(true);
        init_cad(2);
    }
    else if (option === 1) {
        const name = el.get_querschnitt();
        if (name === '') return;
        fuer_selektierte_staebe((stab) => {
            stab.set_name_querschnitt(name);
            stab.set_querschnitt_ende('');           // zugewiesen ist ein konstanter Querschnitt
            // Bernoulli-Stab mit normalem Querschnitt: ohne Bewehrung, sie wäre im Dialog nicht mehr zu sehen
            const typ = stab.get_stabtyp();
            if (ist_bernoullistab(typ) && !hat_schichtquerschnitt(typ, name)) stab.set_schicht_daten(false, []);
        });
        berechnungErforderlich(true);
        init_cad(2);
    }
    else if (option === 2) {
        showDialog_stab_eigenschaften_selektiert();
    }
    else if (option === 3) {
        showDialog_stab_eigenschaften_selektiert(true);
    }
    else if (option === 7) {
        const b = el.get_bettung();
        if (b === null) {
            alertdialog('ok', msg('Bettung: bitte Zahlen eingeben'));
            return;
        }
        fuer_selektierte_staebe((stab) => { stab.set_bettung(b.k0); stab.set_schubbettung(b.k1); });
        berechnungErforderlich(true);
        init_cad(2);
    }
    else if (option === 8) {
        const lastgurt = el.get_lastgurt();
        fuer_selektierte_staebe((stab) => { stab.lastgurt = lastgurt; });
        berechnungErforderlich(true);
        init_cad(2);
    }
    else if (option === 5) {
        showDialog_strang_vorverformung();
    }
    else if (option === 6) {
        spannglied_aus_selektion();
    }
    else if (option === 4) {
        const { alt, neu } = el.get_federtausch();
        if (alt === '' || alt === neu) return;
        if (get_federkennlinie(alt)?.art !== get_federkennlinie(neu)?.art) {
            alertdialog('ok', msg('Die beiden Kennlinien gehören zu verschiedenen Arten (N, V, M) und können nicht ausgetauscht werden.'));
            return;
        }
        const anzahl = federkennlinie_in_staeben_ersetzen(alt, neu, true);
        if (anzahl === 0) {
            alertdialog('ok', msg(str`Die Kennlinie ${alt} wird an den selektierten Stäben nicht verwendet.`));
            return;
        }
        berechnungErforderlich(true);
        init_cad(2);
    }
}

//---------------------------------------------------------------------------------------------------------------
let nur_gelenke_aendern = false;   // Dialog Stab-Eigenschaften: nur Gelenke und Federn übernehmen

function showDialog_stab_eigenschaften_selektiert(nur_gelenke = false) {
    //------------------------------------------------------------------------------------------------------------
    // Dialog Stab-Eigenschaften, vorbelegt mit den Werten des ersten selektierten Stabes
    nur_gelenke_aendern = nur_gelenke;

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    const el = shadow?.getElementById("id_dialog_stab_eigenschaften") as drDialogStabEigenschaften | null;
    const stab = erster_selektierter_stab();
    if (!el || !stab) return;

    el.setQuerschnittNames(querschnittset.map((q) => q.name));
    el.stabID = 0;                                   // mehrere Stäbe
    el.selectOptionByName(stab.get_name_querschnitt());
    el.setGelenke(stab.get_gelenke());
    el.setFedern(stab.get_federn());
    el.setStarrA(stab.get_starrA());
    el.setStarrE(stab.get_starrE());
    el.setBettung(stab.get_bettung());
    el.setSchubbettung(stab.get_schubbettung());
    el.setNTeil(stab.nTeil);
    el.set_stabtyp(stab.get_stabtyp());
    el.set_querschnitt_ende(stab.name_querschnitt_ende, voutenquerschnitte());
    el.set_voute_lage(stab.voute_lage, stab.versatz_a, stab.versatz_e);
    el.set_integration(stab.int_art, stab.n_int);
    el.set_schicht_daten(stab.qs_umgekehrt, stab.bewehrung, true);
    el.set_lastgurt(stab.lastgurt, false);           // eigene Option im Vordialog

    const dlg = el.shadowRoot?.getElementById("dialog_stabeigenschaften") as HTMLDialogElement;
    dlg.addEventListener("close", dialog_stab_eigenschaften_closed, { once: true });
    dlg.showModal();
}

//---------------------------------------------------------------------------------------------------------------
function dialog_stab_eigenschaften_closed(this: HTMLDialogElement) {
    //------------------------------------------------------------------------------------------------------------

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    const el = shadow?.getElementById("id_dialog_stab_eigenschaften") as drDialogStabEigenschaften | null;

    if (el && this.returnValue === "ok") {

        const name_querschnitt = el.getSelectedOptionByName();
        const gelenke = el.getGelenke();
        const federn = el.getFedern();
        const starr_a = el.getStarrA();
        const starr_e = el.getStarrE();
        const bettung = el.getBettung();
        const schubbettung = el.getSchubbettung();
        const nTeil = el.getNTeil();
        const stab_typ = el.get_stabtyp();
        const querschnitt_ende = el.get_querschnitt_ende();
        const voute_lage = el.get_voute_lage();
        const [versatz_a, versatz_e] = el.get_versatz();
        const int = el.get_integration();
        const schicht = el.get_schicht_daten();

        if (nur_gelenke_aendern) {
            fuer_selektierte_staebe((stab) => {
                stab.set_gelenke([...gelenke]);
                stab.set_federn([...federn]);
            });
            berechnungErforderlich(true);
            init_cad(2);
            return;
        }

        fuer_selektierte_staebe((stab) => {
            stab.set_bettung(bettung);
            stab.set_schubbettung(schubbettung);
            stab.nTeil = nTeil;
            stab.set_name_querschnitt(name_querschnitt);
            stab.set_querschnitt_ende(querschnitt_ende);
            stab.voute_lage = voute_lage;
            stab.versatz_a = versatz_a;
            stab.versatz_e = versatz_e;
            stab.set_starrA(starr_a);
            stab.set_starrE(starr_e);
            stab.set_stabtyp(stab_typ);
            stab.set_integration(int.art, int.n);
            stab.set_schicht_daten(schicht.umgekehrt, schicht.bewehrung);   // Bewehrung nur, wenn in der Tabelle geändert
            stab.set_gelenke([...gelenke]);
            stab.set_federn([...federn]);
        });

        berechnungErforderlich(true);
        init_cad(2);

    } else {
        buttons_control.reset();
    }
}


//------------------------------------------------------------------------------------------------------
function update_multi_selected_lager() {
    //--------------------------------------------------------------------------------------------------

    mode_multi_selected_lager_aendern = false;

    const neu = new TNode();
    if (read_lager_dialog(neu) === 1) {
        alertdialog(msg('ok'), msg('keine Lagerbedingungen eingegeben'));
        return;
    }

    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Element;
        if (obj.multiSelected && obj.elTyp === CAD_LAGER) uebernimm_lagerwerte(neu, (obj as TCAD_Lager).node);
    }

    berechnungErforderlich(true);
    init_cad(2);
}


//------------------------------------------------------------------------------------------------------
function update_multi_selected_knotenmasse() {
    //--------------------------------------------------------------------------------------------------

    mode_multi_selected_knotenmasse_aendern = false;

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_knotenmasse") as drDialogKnotenmasse;



        for (let i = 0; i < list.size; i++) {
            let obj = list.getNext(i) as TCAD_Knotenmasse;

            if (obj.multiSelected && obj.elTyp === CAD_KNMASSE) {

                obj.masse.mass = el.get_mass()
                obj.masse.theta = el.get_theta_y();

            }
        }

        berechnungErforderlich(true);
        init_cad(2);
    }
}


//------------------------------------------------------------------------------------------------------
function update_multi_selected_knotenverformung() {
    //--------------------------------------------------------------------------------------------------

    mode_multi_selected_knotenverformung_aendern = false;

    let shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_knotenverformung") as drDialogKnotenverformung;

        let lf = el.get_lastfall()
        console.log("LAstfall", lf)

        for (let i = 0; i < list.size; i++) {
            let obj = list.getNext(i) as TCAD_Knotenverformung;

            if (obj.multiSelected && obj.className === 'TCAD_Knotenverformung') {

                obj.nodeDisp.lf = el.get_lastfall();
                set_max_lastfall(obj.nodeDisp.lf);
                obj.nodeDisp.dispx0 = el.get_ux0();
                obj.nodeDisp.dispz0 = el.get_uz0();
                obj.nodeDisp.phi0 = el.get_phi0();
            }
        }

        berechnungErforderlich(true);
        init_cad(2);
    }
}


//---------------------------------------------------------------------------------------------------------------
// Stabvorverformung über einen Strang (doku/entwurf/vorspannung_entwurf.md, Abschnitt „Strang“): die selektierten
// Stäbe liegen lückenlos auf einer Geraden; die Parabel wird einmal für den ganzen Strang eingegeben und als
// Stabvorverformung mit drei Ordinaten (eingabeart 1) auf jeden Stab gelegt.
//---------------------------------------------------------------------------------------------------------------

function strang_staebe(): { staebe: TCAD_Stab[]; geo: TStrangStab[] } {
    const staebe: TCAD_Stab[] = [];
    fuer_selektierte_staebe((stab) => staebe.push(stab));
    const geo = staebe.map((st) => ({
        xa: get_cad_node_X(st.index1), za: get_cad_node_Z(st.index1),
        xe: get_cad_node_X(st.index2), ze: get_cad_node_Z(st.index2),
        aL: st.get_starrA(), aR: st.get_starrE(),
    }));
    return { staebe, geo };
}

function strang_fehlertext(fehler: string): string {
    if (fehler === 'nicht_gerade') return msg('Die selektierten Stäbe liegen nicht auf einer Geraden.');
    if (fehler === 'luecke') return msg('Die selektierten Stäbe hängen nicht lückenlos zusammen (Lücke oder Überlappung).');
    if (fehler === 'null_laenge') return msg('Ein selektierter Stab hat die Länge null.');
    return msg('Es sind keine Stäbe selektiert.');
}

// Spannglied über die selektierten Schichtenstäbe (Strang); alle Stäbe müssen in Strangrichtung laufen
function spannglied_aus_selektion() {
    const { staebe, geo } = strang_staebe();
    const st = strang_bilden(geo);
    if (!st.ok) {
        alertdialog('ok', strang_fehlertext(st.fehler));
        return;
    }
    if (staebe.some((s) => s.get_stabtyp() !== STABTYP_BIEGESTAB && !hat_schichtquerschnitt(s.get_stabtyp(), s.name_querschnitt))) {
        alertdialog('ok', msg('Ein Spannglied ist nur in Timoshenko-Stäben und in Bernoulli-Stäben mit Schichtenquerschnitt möglich.'));
        return;
    }
    const gegen = st.glieder.filter((g) => g.richtung === -1).map((g) => staebe[g.index].ID);
    if (gegen.length > 0) {
        alertdialog('ok', msg(str`Stab ${gegen.join(', ')} läuft gegen die Richtung der übrigen Stäbe. Für ein Spannglied müssen alle Stäbe in dieselbe Richtung laufen (Stab umdrehen).`));
        return;
    }
    spannglied_anlegen(st.x0, st.z0, st.x0 + st.L * st.ex, st.z0 + st.L * st.ez);
}

function showDialog_strang_vorverformung() {
    const { geo } = strang_staebe();
    const st = strang_bilden(geo);
    if (!st.ok) {
        alertdialog('ok', strang_fehlertext(st.fehler));
        return;
    }
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById("id_dialog_elementlast") as drDialogElementlasten | null;
    if (!el) return;
    el.set_typ('5');
    el.set_display_group_typ(false);
    mode_strang_vorverformung = true;
    showDialog_elementlast();
}

function update_strang_vorverformung() {
    mode_strang_vorverformung = false;
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById("id_dialog_elementlast") as drDialogElementlasten | null;
    if (!el) return;
    el.set_display_group_typ(true);

    const lf = el.get_lastfall();
    const w0a = el.get_w0a(), w0m = el.get_w0m(), w0e = el.get_w0e();
    if (lf <= 0) { alertdialog('ok', msg('Lastfall muss größer 0 sein')); return; }
    if (![w0a, w0m, w0e].every(isFinite)) { alertdialog('ok', msg('Ungültige Eingabe')); return; }
    if (w0a === 0 && w0m === 0 && w0e === 0) { alertdialog('ok', msg('mind. eine Stabverformung muss ungleich null sein')); return; }
    const stich = el.get_w0_eingabeart() === 1 ? w0m - (w0a + w0e) / 2 : w0m;

    const { staebe, geo } = strang_staebe();
    const r = strang_vorverformung(geo, w0a, stich, w0e);
    if (!r.ok) { alertdialog('ok', strang_fehlertext(r.fehler)); return; }

    const rund = (v: number) => Math.round(v * 1e6) / 1e6;   // mm, Rundungsreste der Geometrie weg
    for (const s of r.stuecke) {
        const stab = staebe[s.index];
        stab.elast = stab.elast.filter((l) => !(l.typ === 5 && l.lastfall === lf));
        if (s.w0a !== 0 || s.w0m !== 0 || s.w0e !== 0) stab.add_stabvorverformung(lf, rund(s.w0a), rund(s.w0m), rund(s.w0e), 1);
    }
    set_max_lastfall(lf);
    find_maxValues_eloads();
    berechnungErforderlich(true);
    init_cad(2);
}
