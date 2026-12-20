import { ICON_LOESCHEN } from "./icon_loeschen";
import { verlauf_querschnitt_umbenannt, set_querschnitt_namen_quelle } from './verlauf';
import { msg } from '@lit/localize';
import { TBeton, beton_aktiv, beton_aus_datei } from "./kriechen_ec2";

import { SlButton } from "@shoelace-style/shoelace"
import type { drRechteckQuerSchnitt } from "../components/dr-dialog-rechteckquerschnitt"
import { two_cad_update, CAD_STAB, list } from "./cad_zustand"
import { redraw_stab } from "./cad_aufrufe"
import { TCAD_Stab } from "./CCAD_element"
import { myFormat, write } from "./utility"
import { AlertDialog, ConfirmDialog } from "./confirm_dialog"
import { berechnungErforderlich } from "./globals"
import type { drHaupt } from "../components/dr-haupt"
import { schichtquerschnitte } from "./schichtquerschnitt"
import { STABTYP_SCHICHT_1, default_stabtyp, ist_schichtenstab } from "./stabtypen"
import { cad_boxen_default_stabtyp } from "./cad_boxen"
import { System } from "./globals"

export let nQuerschnittSets = 0
export let querschnitts_zaehler = -1
export function set_querschnitts_zaehler(wert: number) { querschnitts_zaehler = wert };
export let default_querschnitt = ''
export function set_default_querschnitt(wert: string) { default_querschnitt = wert };

export let querschnittset = [] as TQuerschnittRechteck[]

// Namen aller Querschnitte, für die Prüfung in verlauf.ts nach Undo/Redo
function querschnitt_namen(): string[] {
    const namen: string[] = [];
    for (let i = 0; i < querschnittset.length; i++) {
        namen.push(querschnittset[i].name);
    }
    return namen;
}
set_querschnitt_namen_quelle(querschnitt_namen);

let dialog_querschnitt_new = true;
export function set_dialog_querschnitt_new(wert: boolean) { dialog_querschnitt_new = wert };

let dialog_querschnitt_index = 0;
let dialog_querschnitt_item_id = "";

class TQuerschnitt {
    name: string = ''
    className = ''
    id: string = ''

    emodul: number = 30000.0
    Iy: number = 160000.0
    area: number = 1200.0
    zso: number = 0.2;
    height: number = 0.4
    width: number = 0.3
    wichte: number = 0.0
    alphaT: number = 0.0
    querdehnzahl: number = 0.0
    schubfaktor: number = 0.0
    faktor_dehn = 1.0

    model: number = 1
    definedQuerschnitt: number = 1
    beton: TBeton | null = null          // Kriechen und Schwinden nach EC 2 (Bauzustände Stufe 6b), null = ohne
}

class TQuerschnittRechteck extends TQuerschnitt {

    constructor() {
        super();
        this.className = 'QuerschnittRechteck'
    }

    flanschbreite = 0
    flanschhoehe = 0
    stegbreite_oben = 0
    stegbreite_unten = 0
    steghoehe = 0
}


//---------------------------------------------------------------------------------------------------------------
export function change_def_querschnitt() {
    //-----------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        let el = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
        default_querschnitt = el.value;
        //write("default_querschnitt " + default_querschnitt)
    }
}
//---------------------------------------------------------------------------------------------------------------
export function removeAll_def_querschnitt() {
    //-----------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let select = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
        let length = select.options.length;
        for (let i = length - 1; i >= 0; i--) select.remove(i);
    }
}

//---------------------------------------------------------------------------------------------------------------
export function remove_def_querschnitt(str: string) {
    //-----------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        let select = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
        let length = select.options.length;
        for (let i = length - 1; i >= 0; i--) {
            if (select.options.item(i)?.textContent === str) {
                select.remove(i);
                break;
            }
        }
        // war es die Voreinstellung für neue Stäbe: der nächste Querschnitt der Liste (oder keiner)
        if (default_querschnitt === str) default_querschnitt = select.value;
    }
}


//---------------------------------------------------------------------------------------------------------------
export function incr_querschnitts_zaehler() {
    //-----------------------------------------------------------------------------------------------------------
    querschnitts_zaehler++;
}

//---------------------------------------------------------------------------------------------------------------
export function get_max_querschnittszaehler() {
    //-----------------------------------------------------------------------------------------------------------

    querschnitts_zaehler = -1;

    for (let i = 0; i < nQuerschnittSets; i++) {
        let id = querschnittset[i].id
        let txtArray = id.split("-");
        //console.log("txtArray", txtArray)
        if (Number(txtArray[1]) > querschnitts_zaehler) querschnitts_zaehler = Number(txtArray[1])
    }
    //console.log("querschnitts_zaehler", querschnitts_zaehler)
}

//---------------------------------------------------------------------------------------------------------------
export function check_if_name_exists(name: string) {
    //-----------------------------------------------------------------------------------------------------------
    for (let i = 0; i < nQuerschnittSets; i++) {
        //console.log("check_if_name_exists", i, name, querschnittset[i].name)
        if (name === querschnittset[i].name) return true;
    }
    //console.log("exit check_if_name_exists")
    return false;
}

//---------------------------------------------------------------------------------------------------------------
export function incr_querschnittSets() {
    //-----------------------------------------------------------------------------------------------------------
    nQuerschnittSets++;
    querschnittset.push(new TQuerschnittRechteck())
}

//---------------------------------------------------------------------------------------------------------------
export function del_last_querschnittSet() {
    //-----------------------------------------------------------------------------------------------------------
    nQuerschnittSets--;
    querschnittset.pop();
}

//---------------------------------------------------------------------------------------------------------------
export function del_querschnittSet(qname: string) {
    //-----------------------------------------------------------------------------------------------------------

    for (let i = 0; i < nQuerschnittSets; i++) {
        if (qname === querschnittset[i].name) {
            //console.log("lösche jetzt", i, qname)
            querschnittset.splice(i, 1);
            nQuerschnittSets--;
            break;
        }
    }

    let ele = document.getElementById("id_element_tabelle");
    ele?.setAttribute("option_deleted", qname);
}


//---------------------------------------------------------------------------------------------------------------
function find_querschnittSet_in_CAD_STAB(qname: string): boolean {
    //-----------------------------------------------------------------------------------------------------------

    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB) {
            if (obj.name_querschnitt === qname) return true;
        }
    }
    return false;

    // const el = document.getElementById('id_element_tabelle');
    // const table = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

    // let nRowTab = table.rows.length;

    // for (let izeile = 1; izeile < nRowTab; izeile++) {
    //     let qsname = (table.rows[izeile].cells[1].firstElementChild as HTMLSelectElement).value;

    //     if (qname === qsname) {
    //         console.log("find_querschnittSet, gefunden", izeile, qname)
    //         anzahl++;
    //         break;
    //     }
    // }
    // return anzahl;
}



//---------------------------------------------------------------------------------------------------------------
export function get_querschnittRechteck_name(index: number) {
    //-----------------------------------------------------------------------------------------------------------

    let name: string = 'error'

    if (index >= 0) name = querschnittset[index].name;

    return name;
}

//---------------------------------------------------------------------------------------------------------------
export function get_querschnitt_classname(index: number) {
    //-----------------------------------------------------------------------------------------------------------

    let name: string = 'error'

    if (index >= 0) name = querschnittset[index].className;

    return name;
}

//---------------------------------------------------------------------------------------------------------------
export function get_querschnitt_length(index: number) {
    //-----------------------------------------------------------------------------------------------------------

    let len = 0

    if (index >= 0) len = Object.keys(querschnittset[index]).length;
    console.log("get_querschnitt_length", querschnittset[index])

    return len;
}

//---------------------------------------------------------------------------------------------------------------
export function get_querschnitt_index(qname: string) {
    //-----------------------------------------------------------------------------------------------------------

    for (let index = 0; index < querschnittset.length; index++) {
        if (qname === querschnittset[index].name) {
            return index;
        }
    }
    return -1;
}

//---------------------------------------------------------------------------------------------------------------

export function click_neuer_querschnitt_rechteck() {
    //---------------------------------------------------------------------------------------------------------------
    console.log('click_neuer_querschnitt_rechteck()');

    const elHaupt = document.getElementById('id_haupt') as drHaupt;
    const shadow = elHaupt.shadowRoot;
    if (!shadow) return;

    const el = shadow.getElementById('id_dialog_rechteck') as drRechteckQuerSchnitt;

    el.init_name_changed(true, '');

    const dlg = el.shadowRoot?.getElementById('dialog_rechteck') as HTMLDialogElement;
    dlg.addEventListener('close', dialog_querschnitt_closed, { once: true });

    // (el?.shadowRoot?.getElementById('dialog_rechteck') as HTMLDialogElement).addEventListener('close', dialog_querschnitt_closed);

    set_dialog_querschnitt_new(true);
    el.set_beton(null);
    dlg.showModal();

    // (el?.shadowRoot?.getElementById('dialog_rechteck') as HTMLDialogElement).showModal();

}

// aufgerufen von: dialog_querschnitt_closed, add_rechteck_querschnitt, init_tabellen in rechnen.ts
//---------------------------------------------------------------------------------------------------------------
export function add_new_cross_section(qName: string, id: string) {
    //-------------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt') as drHaupt;
    let shadow = elHaupt.shadowRoot;
    if (shadow) {
        const tag = document.createElement("sl-tree-item");
        // tag.textContent = qName
        //const text = document.createTextNode(qName);
        //tag.appendChild(text);

        const quer_button = document.createElement("sl-button");
        quer_button.textContent = qName;
        quer_button.style.minWidth = "8rem";
        quer_button.addEventListener("click", show_cross_section_dialog);
        quer_button.title = "click to modify";
        quer_button.id = id;
        //quer_button.style.margin='0';
        //quer_button.style.padding='0';

        const delete_button = document.createElement("button");
        //delete_button.textContent = "delete";
        delete_button.value = id;
        delete_button.className = "btn";
        delete_button.innerHTML = ICON_LOESCHEN;
        //        delete_button.innerHTML = '<i class = "fa fa-trash"></i>';
        delete_button.addEventListener("click", button_delete_querschnitt);
        delete_button.title = "delete Querschnitt";
        //delete_button.style.margin='0';
        //delete_button.style.padding='auto'

        //  var br = document.createElement("br");
        //  tag.appendChild(br);
        var div = document.createElement("div");
        //div.id='div_add_cross_section'
        div.style.display = "flex";
        div.style.alignItems = "center";
        //div.style.backgroundColor = "#f50000";
        div.style.border = "0px";

        div.appendChild(quer_button);
        div.appendChild(delete_button);

        tag.appendChild(div);

        const element = shadow.getElementById("id_tree_LQ");
        element?.appendChild(tag);
        //console.log("child appendchild", element);

        const ele = shadow.getElementById("id_element_tabelle");
        //console.log("ELE: >>", ele);
        ele?.setAttribute("add_new_option", "4");

        let select = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
        const opt1 = document.createElement("option");
        opt1.text = qName;
        select.add(opt1);

        if (select.options.length === 1) default_querschnitt = qName
    }
}

//---------------------------------------------------------------------------------------------------------------
function show_cross_section_dialog(ev: Event) {
    //---------------------------------------------------------------------------------------------------------------

    ev.preventDefault();

    const shadow = (document.getElementById('id_haupt') as drHaupt).shadowRoot;
    if (!shadow) return;

    const ele = ev.currentTarget as HTMLElement;
    const id = ele.id;
    const qname = (ele.textContent ?? '').trim();
    const index = get_querschnitt_index(qname);

    if (index < 0) {
        alert("BIG Problem in show_cross_section_dialog, contact developer");
        return;
    }

    const el = shadow.getElementById("id_dialog_rechteck") as drRechteckQuerSchnitt;
    const root = el.shadowRoot!;
    const q = querschnittset[index];

    const setVal = (elemId: string, v: string | number) => {
        (root.getElementById(elemId) as HTMLInputElement).value = String(v);
    };

    setVal("emodul", q.emodul);
    setVal("traeg_y", q.Iy);
    setVal("area", q.area);
    setVal("qname", q.name.trim());
    setVal("height", q.height);
    setVal("width", q.width);
    setVal("id_defquerschnitt", q.definedQuerschnitt);
    setVal("wichte", q.wichte);
    setVal("schubfaktor", q.schubfaktor);
    setVal("querdehnzahl", q.querdehnzahl);
    setVal("zso", q.zso);
    setVal("alpha_t", String(myFormat(Number(q.alphaT), 1, 6, 1)).replace(/,/g, "."));
    setVal("id_fakt_dehn", q.faktor_dehn);
    setVal("id_TQ_flanschbreite", q.flanschbreite);
    setVal("id_TQ_flanschhoehe", q.flanschhoehe);
    setVal("id_TQ_stegbreite_oben", q.stegbreite_oben);
    setVal("id_TQ_stegbreite_unten", q.stegbreite_unten);
    setVal("id_TQ_steghoehe", q.steghoehe);

    el.init_name_changed(false, qname);
    el.set_beton(q.beton);

    const dlg = root.getElementById("dialog_rechteck") as HTMLDialogElement;
    dlg.addEventListener("close", dialog_querschnitt_closed, { once: true });

    dialog_querschnitt_new = false;
    dialog_querschnitt_index = index;
    dialog_querschnitt_item_id = id;
    console.log("show_cross_section_dialog, id", id)


    dlg.showModal();
}


// //---------------------------------------------------------------------------------------------------------------
// function show_new_cross_section_dialog(ev: any) {
//     //-------------------------------------------------------------------------------------------------------------

//     // @ts-ignore
//     console.log("show_new_cross_section_dialog geht", this);
//     ev.preventDefault();

//     const elHaupt = document.getElementById('id_haupt') as drHaupt;
//     let shadow = elHaupt.shadowRoot;
//     if (shadow) {

//         // console.log("id", document.getElementById(id));

//         // const myArray = id.split("-");
//         // console.log("Array", myArray.length, myArray[0], myArray[1]);

//         // const index = Number(myArray[1]);

//         // @ts-ignore
//         //const ele = this;
//         const ele = ev.currentTarget as HTMLElement;
//         const id = ele.id;
//         const qname = (ele.textContent ?? '').trim();
//         console.log("show_new_cross_section_dialog, qname", JSON.stringify(ele.innerText), "|", JSON.stringify(ele.textContent), ele.id);
//         const index = get_querschnitt_index(qname);

//         if (index < 0) {
//             alert("BIG Problem in show_new_cross_section_dialog, contact developer");
//             return;
//         }

//         {
//             //let qname: string = '', id0: string = ''
//             //let emodul: number = 0, Iy: number = 0, area: number = 0, height: number = 0, bettung: number = 0, wichte: number = 0;

//             const [qname, id0, emodul, Iy, area, height, width, definedQuerschnitt, wichte, schubfaktor, querdehnzahl, zso, alphaT,
//                 flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe, faktor_dehn] = get_querschnittRechteck(index);

//             //if (id0 !== id) console.log("BIG Problem in add_new_cross_section_dialog");

//             const el = shadow.getElementById("id_dialog_rechteck") as HTMLDialogElement;

//             let elem = el?.shadowRoot?.getElementById("emodul") as HTMLInputElement;
//             console.log("set emodul=", elem.value, emodul);
//             elem.value = String(emodul);
//             elem = el?.shadowRoot?.getElementById("traeg_y") as HTMLInputElement;
//             elem.value = String(Iy);
//             elem = el?.shadowRoot?.getElementById("area") as HTMLInputElement;
//             elem.value = String(area);
//             elem = el?.shadowRoot?.getElementById("qname") as HTMLInputElement;
//             elem.value = String(qname).trim();
//             elem = el?.shadowRoot?.getElementById("height") as HTMLInputElement;
//             elem.value = String(height);
//             elem = el?.shadowRoot?.getElementById("width") as HTMLInputElement;
//             elem.value = String(width);
//             elem = el?.shadowRoot?.getElementById("id_defquerschnitt") as HTMLInputElement;
//             elem.value = String(definedQuerschnitt);
//             elem = el?.shadowRoot?.getElementById("wichte") as HTMLInputElement;
//             elem.value = String(wichte);
//             elem = el?.shadowRoot?.getElementById("schubfaktor") as HTMLInputElement;
//             elem.value = String(schubfaktor);
//             elem = el?.shadowRoot?.getElementById("querdehnzahl") as HTMLInputElement;
//             elem.value = String(querdehnzahl);
//             elem = el?.shadowRoot?.getElementById("zso") as HTMLInputElement;
//             elem.value = String(zso);
//             let wert = String(myFormat(Number(alphaT), 1, 6, 1)).replace(/,/g, ".");
//             elem = el?.shadowRoot?.getElementById("alpha_t") as HTMLInputElement;
//             // elem.setAttribute('value', String(myFormat(Number(alphaT), 1, 6, 1)));
//             console.log("myformat", alphaT, "|", myFormat(Number(alphaT), 1, 6, 1), "|", String(myFormat(Number(alphaT), 1, 6, 1)));
//             //    elem.value = String(alphaT);
//             elem.value = wert;

//             elem = el?.shadowRoot?.getElementById("id_fakt_dehn") as HTMLInputElement;
//             elem.value = String(faktor_dehn);

//             elem = (el?.shadowRoot?.getElementById("id_TQ_flanschbreite") as HTMLInputElement);
//             elem.value = String(flanschbreite);
//             elem = (el?.shadowRoot?.getElementById("id_TQ_flanschhoehe") as HTMLInputElement);
//             elem.value = String(flanschhoehe);
//             elem = (el?.shadowRoot?.getElementById("id_TQ_stegbreite_oben") as HTMLInputElement);
//             elem.value = String(stegbreite_oben);
//             elem = (el?.shadowRoot?.getElementById("id_TQ_stegbreite_unten") as HTMLInputElement);
//             elem.value = String(stegbreite_unten);
//             elem = (el?.shadowRoot?.getElementById("id_TQ_steghoehe") as HTMLInputElement);
//             elem.value = String(steghoehe);
//         }

//         //const el=shadow.getElementById(id);
//         const el = shadow.getElementById("id_dialog_rechteck") as drRechteckQuerSchnitt;

//         el.init_name_changed(false, String(qname).trim());

//         (el?.shadowRoot?.getElementById("dialog_rechteck") as HTMLDialogElement).addEventListener("close", dialog_querschnitt_closed);

//         dialog_querschnitt_new = false;
//         dialog_querschnitt_index = index;
//         dialog_querschnitt_item_id = id;

//         (el?.shadowRoot?.getElementById("dialog_rechteck") as HTMLDialogElement).showModal();
//     }
// }


//---------------------------------------------------------------------------------------------------------------
function schichtenstab_voreinstellen() {
    //-----------------------------------------------------------------------------------------------------------
    // Letzter normaler Querschnitt gelöscht, es gibt aber Schichtenquerschnitte: neue Stäbe als Schichtenstab
    // (Typ eines vorhandenen Schichtenstabes, sonst Schichtenstab 3), damit die Voreinstellung nicht leer ist
    if (nQuerschnittSets > 0 || schichtquerschnitte.length === 0 || System !== 0 || ist_schichtenstab(default_stabtyp)) return;
    let typ = STABTYP_SCHICHT_1 + 2;
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB && ist_schichtenstab(obj.stabTyp)) { typ = obj.stabTyp; break; }
    }
    cad_boxen_default_stabtyp(typ);
}

//---------------------------------------------------------------------------------------------------------------
export async function button_delete_querschnitt(ev: any) {
    //-------------------------------------------------------------------------------------------------------------

    let qname = "";

    ev.preventDefault();

    // // @ts-ignore
    // const el = this;
    // //console.log("el,this",ev.offsetParent)
    // const id_button = el.value; // button


    const btn = ev.currentTarget as HTMLButtonElement;
    const id_button = btn.value;

    const shadow = (document.getElementById('id_haupt') as drHaupt).shadowRoot;
    if (!shadow) return;

    const ele = shadow.getElementById(id_button) as SlButton;
    if (ele != null) qname = ele.textContent!;

    const dialog = new ConfirmDialog({
        trueButton_Text: "ja",
        falseButton_Text: "nein",
        question_Text: msg('Lösche Querschnitt') + ": " + qname,
    });
    const loesche = await dialog.confirm();
    //console.log("loesche", loesche);

    if (loesche) {
        const gefunden = find_querschnittSet_in_CAD_STAB(qname);
        if (gefunden) {
            const dialogAlert = new AlertDialog({
                trueButton_Text: "ok",
                question_Text: msg('Es gibt mindestens ein Element, das den Querschnitt verwendet'),
            });
            await dialogAlert.confirm();

        } else {
            del_querschnittSet(qname);
            btn.closest('sl-tree-item')?.remove();   // statt parentElement.parentElement

            // let element = shadow.getElementById("id_tree_LQ") as any;
            // element?.removeChild(el.parentElement.parentElement);

            remove_def_querschnitt(qname);
            schichtenstab_voreinstellen();
        }
    }

}


//---------------------------------------------------------------------------------------------------------------
export function dialog_querschnitt_closed(e: any) {
    //------------------------------------------------------------------------------------------------------------
    //console.log("Event dialog closed", e);
    //console.log("dialog_querschnitt_closed")

    const dlg = e.currentTarget as HTMLDialogElement;
    if (dlg.returnValue !== "ok") return;

    const shadow = (document.getElementById('id_haupt') as drHaupt).shadowRoot;
    if (!shadow) return;


    const root = (shadow.getElementById("id_dialog_rechteck") as drRechteckQuerSchnitt).shadowRoot!;
    const num = (elemId: string) =>
        Number((root.getElementById(elemId) as HTMLInputElement).value.replace(/,/g, "."));
    const txt = (elemId: string) =>
        (root.getElementById(elemId) as HTMLInputElement).value.trim();


    let id: string;
    if (dialog_querschnitt_new) {
        incr_querschnitts_zaehler();
        id = "mat-" + querschnitts_zaehler;
    } else {
        // id = "mat-" + dialog_querschnitt_index;
        id = dialog_querschnitt_item_id;
    }

    console.log("dialog_querschnitt_closed, id", id)

    const qname = txt("qname");
    const emodul = num("emodul");
    const Iy = num("traeg_y");
    const area = num("area");
    const height = num("height");
    const width = num("width");
    const defquerschnitt = num("id_defquerschnitt");
    const schubfaktor = num("schubfaktor");
    const querdehnzahl = num("querdehnzahl");
    const wichte = num("wichte");
    const zso = num("zso");
    const alphaT = num("alpha_t");
    const faktor_dehn = num("id_fakt_dehn");
    const flanschbreite = num("id_TQ_flanschbreite");
    const flanschhoehe = num("id_TQ_flanschhoehe");
    const stegbreite_oben = num("id_TQ_stegbreite_oben");
    const stegbreite_unten = num("id_TQ_stegbreite_unten");
    const steghoehe = num("id_TQ_steghoehe");
    const beton = (shadow.getElementById("id_dialog_rechteck") as drRechteckQuerSchnitt).get_beton();

    // {
    //     let elem = el?.shadowRoot?.getElementById("emodul") as HTMLInputElement;
    //     //console.log("emodul=", elem.value);
    //     const emodul = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("traeg_y") as HTMLInputElement;
    //     const Iy = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("area") as HTMLInputElement;
    //     const area = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("qname") as HTMLInputElement;
    //     const qname = elem.value.trim();
    //     elem = el?.shadowRoot?.getElementById("height") as HTMLInputElement;
    //     const height = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("width") as HTMLInputElement;
    //     const width = +elem.value.replace(/,/g, ".");
    //     //         elem = el?.shadowRoot?.querySelector('.radio-group-querschnitt') as any;
    //     elem = el?.shadowRoot?.getElementById("id_defquerschnitt") as any;
    //     //console.log("defquerschnitt", elem)
    //     const defquerschnitt = +elem.value.replace(/,/g, ".");
    //     //console.log("defquerschnitt", defquerschnitt)
    //     elem = el?.shadowRoot?.getElementById("schubfaktor") as HTMLInputElement;
    //     const schubfaktor = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("querdehnzahl") as HTMLInputElement;
    //     const querdehnzahl = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("wichte") as HTMLInputElement;
    //     const wichte = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("zso") as HTMLInputElement;
    //     const zso = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("alpha_t") as HTMLInputElement;
    //     const alphaT = +elem.value.replace(/,/g, ".");
    //     elem = el?.shadowRoot?.getElementById("id_fakt_dehn") as HTMLInputElement;
    //     const faktor_dehn = +elem.value.replace(/,/g, ".");
    //     //console.log("dialog_querschnitt_closed",elem.value,alphaT)

    //     let flanschbreite = Number((el?.shadowRoot?.getElementById('id_TQ_flanschbreite') as HTMLInputElement).value.replace(/,/g, "."));
    //     let flanschhoehe = Number((el?.shadowRoot?.getElementById('id_TQ_flanschhoehe') as HTMLInputElement).value.replace(/,/g, "."));
    //     let stegbreite_oben = Number((el?.shadowRoot?.getElementById('id_TQ_stegbreite_oben') as HTMLInputElement).value.replace(/,/g, "."));
    //     let stegbreite_unten = Number((el?.shadowRoot?.getElementById('id_TQ_stegbreite_unten') as HTMLInputElement).value.replace(/,/g, "."));
    //     let steghoehe = Number((el?.shadowRoot?.getElementById('id_TQ_steghoehe') as HTMLInputElement).value.replace(/,/g, "."));

    if (dialog_querschnitt_new) {
        incr_querschnittSets();

        set_querschnittRechteck(qname, id, emodul, Iy, area, height, width, defquerschnitt, wichte, schubfaktor, querdehnzahl, zso, alphaT,
            flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe, faktor_dehn);
        querschnittset[nQuerschnittSets - 1].beton = beton
        add_new_cross_section(qname, id);
    } else {
        querschnittset[dialog_querschnitt_index].beton = beton
        update_querschnittRechteck(dialog_querschnitt_index, qname, id, emodul, Iy, area, height, width, defquerschnitt, wichte, schubfaktor, querdehnzahl, zso, alphaT,
            flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe, faktor_dehn);

        const btn = shadow.getElementById(dialog_querschnitt_item_id) as HTMLElement;
        const old_name = (btn.textContent ?? '').trim();

        console.log("old_name, qname", old_name, qname)
        if (old_name !== qname) {
            btn.textContent = qname;
            shadow.getElementById("id_element_tabelle")?.setAttribute("namechanged", String(dialog_querschnitt_index));

            const select = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
            for (const option of select.options) {
                if (option.textContent === old_name) option.textContent = qname;
            }
            if (default_querschnitt === old_name) default_querschnitt = qname;

            for (let i = 0; i < list.size; i++) {
                const obj = list.getNext(i) as TCAD_Stab;
                if (obj.elTyp === CAD_STAB) {
                    if (obj.name_querschnitt.trim() === old_name) {
                        obj.name_querschnitt = qname;
                        redraw_stab(obj);
                    }
                }
            }
            two_cad_update();
            verlauf_querschnitt_umbenannt(old_name, qname);   // auch in den gemerkten Ständen für Undo/Redo
        }

        // const el = shadow.getElementById(dialog_querschnitt_item_id) as HTMLElement;

        // if (el.textContent !== qname) {
        //     let old_name = el.textContent
        //     // innerHTML

        //     el.textContent = qname;
        //     const ele = shadow.getElementById("id_element_tabelle");
        //     //console.log('ELE: >>', ele);
        //     ele?.setAttribute("namechanged", String(dialog_querschnitt_index));

        //     // update in Tab cad

        //     let eld = shadow.getElementById('id_querschnitt_default') as HTMLSelectElement;
        //     for (const option of eld.options) {
        //         //console.log("OPTIONS", option.value, option.textContent, option.text)
        //         if (option.textContent === old_name) {
        //             option.textContent = qname
        //             if (default_querschnitt === old_name) default_querschnitt = qname;
        //         }
        //     }

        //     // jetzt alle Stäbe korrigieren

        //     for (let i = 0; i < list.size; i++) {
        //         let obj = list.getNext(i) as TCAD_Stab;
        //         if (obj.elTyp === CAD_STAB) {
        //             if (obj.name_querschnitt === old_name) obj.name_querschnitt = qname;
        //             redraw_stab(obj);
        //         }
        //     }
        //     two_cad_update();
        // }
        // }
    }

    // if (dialog_querschnitt_new) {
    //     const qName = (el?.shadowRoot?.getElementById("qname") as HTMLInputElement).value;
    //     console.log("NAME", qName);

    //     add_new_cross_section(qName, id);
    // }

    berechnungErforderlich(true);
}


//---------------------------------------------------------------------------------------------------------------
export function standard_querschnitt_anlegen(qname: string) {
    //------------------------------------------------------------------------------------------------------------
    // Legt einen Querschnitt mit den Startwerten des Rechteck-Dialogs an, ohne den Dialog zu zeigen.
    // Aufgerufen vom Willkommensdialog nach "Neues System".

    if (check_if_name_exists(qname)) {
        return;
    }

    const shadow = (document.getElementById('id_haupt') as drHaupt).shadowRoot;
    if (!shadow) return;

    const root = (shadow.getElementById("id_dialog_rechteck") as drRechteckQuerSchnitt).shadowRoot!;
    const num = (elemId: string) =>
        Number((root.getElementById(elemId) as HTMLInputElement).value.replace(/,/g, "."));

    incr_querschnitts_zaehler();
    const id = "mat-" + querschnitts_zaehler;

    incr_querschnittSets();
    set_querschnittRechteck(qname, id, num("emodul"), num("traeg_y"), num("area"), num("height"), num("width"),
        num("id_defquerschnitt"), num("wichte"), num("schubfaktor"), num("querdehnzahl"), num("zso"), num("alpha_t"),
        num("id_TQ_flanschbreite"), num("id_TQ_flanschhoehe"), num("id_TQ_stegbreite_oben"), num("id_TQ_stegbreite_unten"),
        num("id_TQ_steghoehe"), num("id_fakt_dehn"));
    add_new_cross_section(qname, id);

    berechnungErforderlich(true);
}

//---------------------------------------------------------------------------------------------------------------
export function set_querschnittRechteck(name: string, id: string, emodul: number, Iy: number, area: number, height: number, width: number,
    definedQuerschnitt: number, wichte: number, schubfaktor: number, querdehnzahl: number, zso: number, alphaT: number,
    flanschbreite: number, flanschhoehe: number, stegbreite_oben: number, stegbreite_unten: number, steghoehe: number, faktor_dehn: number) {
    //---------------------------------------------------------------------------------------------------------------

    update_querschnittRechteck(nQuerschnittSets - 1, name, id, emodul, Iy, area, height, width, definedQuerschnitt, wichte,
        schubfaktor, querdehnzahl, zso, alphaT, flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe, faktor_dehn);
}


// //---------------------------------------------------------------------------------------------------------------
// export function set_querschnittRechteck(name: string, id: string, emodul: number, Iy: number, area: number, height: number, width: number,
//     definedQuerschnitt: number, wichte: number, schubfaktor: number, querdehnzahl: number, zso: number, alphaT: number,
//     flanschbreite: number, flanschhoehe: number, stegbreite_oben: number, stegbreite_unten: number, steghoehe: number, faktor_dehn: number) {
//     //-----------------------------------------------------------------------------------------------------------

//     const index = nQuerschnittSets - 1;

//     querschnittset[index].name = name;
//     querschnittset[index].id = id;
//     (querschnittset[index] as TQuerschnittRechteck).emodul = emodul;
//     (querschnittset[index] as TQuerschnittRechteck).Iy = Iy;
//     (querschnittset[index] as TQuerschnittRechteck).area = area;
//     (querschnittset[index] as TQuerschnittRechteck).height = height;
//     (querschnittset[index] as TQuerschnittRechteck).width = width;
//     (querschnittset[index] as TQuerschnittRechteck).definedQuerschnitt = definedQuerschnitt;
//     (querschnittset[index] as TQuerschnittRechteck).wichte = wichte;
//     (querschnittset[index] as TQuerschnittRechteck).schubfaktor = schubfaktor;
//     (querschnittset[index] as TQuerschnittRechteck).querdehnzahl = querdehnzahl;
//     (querschnittset[index] as TQuerschnittRechteck).zso = zso;
//     (querschnittset[index] as TQuerschnittRechteck).alphaT = alphaT;

//     (querschnittset[index] as TQuerschnittRechteck).flanschbreite = flanschbreite;
//     (querschnittset[index] as TQuerschnittRechteck).flanschhoehe = flanschhoehe;
//     (querschnittset[index] as TQuerschnittRechteck).stegbreite_oben = stegbreite_oben;
//     (querschnittset[index] as TQuerschnittRechteck).stegbreite_unten = stegbreite_unten;
//     (querschnittset[index] as TQuerschnittRechteck).steghoehe = steghoehe;

//     (querschnittset[index] as TQuerschnittRechteck).faktor_dehn = faktor_dehn;

//     console.log("set_querschnittRechteck", index, emodul)
// }


//---------------------------------------------------------------------------------------------------------------
// export function update_querschnittRechteck(index: number, name: string, id: string, emodul: number, Iy: number, area: number,
//     height: number, width: number, definedQuerschnitt: number, wichte: number, schubfaktor: number, querdehnzahl: number, zso: number, alphaT: number,
//     flanschbreite: number, flanschhoehe: number, stegbreite_oben: number, stegbreite_unten: number, steghoehe: number, faktor_dehn: number) {
//     //-----------------------------------------------------------------------------------------------------------

//     querschnittset[index].name = name;
//     querschnittset[index].id = id;
//     (querschnittset[index] as TQuerschnittRechteck).emodul = emodul;
//     (querschnittset[index] as TQuerschnittRechteck).Iy = Iy;
//     (querschnittset[index] as TQuerschnittRechteck).area = area;
//     (querschnittset[index] as TQuerschnittRechteck).height = height;
//     (querschnittset[index] as TQuerschnittRechteck).width = width;
//     (querschnittset[index] as TQuerschnittRechteck).definedQuerschnitt = definedQuerschnitt;
//     (querschnittset[index] as TQuerschnittRechteck).wichte = wichte;
//     (querschnittset[index] as TQuerschnittRechteck).schubfaktor = schubfaktor;
//     (querschnittset[index] as TQuerschnittRechteck).querdehnzahl = querdehnzahl;
//     (querschnittset[index] as TQuerschnittRechteck).zso = zso;
//     (querschnittset[index] as TQuerschnittRechteck).alphaT = alphaT;
//     (querschnittset[index] as TQuerschnittRechteck).faktor_dehn = faktor_dehn;

//     (querschnittset[index] as TQuerschnittRechteck).flanschbreite = flanschbreite;
//     (querschnittset[index] as TQuerschnittRechteck).flanschhoehe = flanschhoehe;
//     (querschnittset[index] as TQuerschnittRechteck).stegbreite_oben = stegbreite_oben;
//     (querschnittset[index] as TQuerschnittRechteck).stegbreite_unten = stegbreite_unten;
//     (querschnittset[index] as TQuerschnittRechteck).steghoehe = steghoehe;

//     console.log("update_querschnittRechteck", index, emodul)
// }

//---------------------------------------------------------------------------------------------------------------
function update_querschnittRechteck(index: number, name: string, id: string, emodul: number, Iy: number, area: number,
    height: number, width: number, definedQuerschnitt: number, wichte: number, schubfaktor: number, querdehnzahl: number, zso: number, alphaT: number,
    flanschbreite: number, flanschhoehe: number, stegbreite_oben: number, stegbreite_unten: number, steghoehe: number, faktor_dehn: number) {
    //---------------------------------------------------------------------------------------------------------------

    const querschnitt = querschnittset[index];

    if (querschnitt === undefined) {
        console.log("update_querschnittRechteck: ungültiger Index", index);
        return;
    }

    querschnitt.name = name;
    querschnitt.id = id;
    querschnitt.emodul = emodul;
    querschnitt.Iy = Iy;
    querschnitt.area = area;
    querschnitt.height = height;
    querschnitt.width = width;
    querschnitt.definedQuerschnitt = definedQuerschnitt;
    querschnitt.wichte = wichte;
    querschnitt.schubfaktor = schubfaktor;
    querschnitt.querdehnzahl = querdehnzahl;
    querschnitt.zso = zso;
    querschnitt.alphaT = alphaT;
    querschnitt.faktor_dehn = faktor_dehn;

    querschnitt.flanschbreite = flanschbreite;
    querschnitt.flanschhoehe = flanschhoehe;
    querschnitt.stegbreite_oben = stegbreite_oben;
    querschnitt.stegbreite_unten = stegbreite_unten;
    querschnitt.steghoehe = steghoehe;
}

//---------------------------------------------------------------------------------------------------------------
export function get_querschnittRechteck(index: number) {
    //-----------------------------------------------------------------------------------------------------------

    let name: string, id: string, emodul: number, Iy: number, area: number, height: number, width: number, definedQuerschnitt: number, wichte: number
    let schubfaktor: number, querdehnzahl: number, zso: number, alphaT: number
    let flanschbreite: number, flanschhoehe: number, stegbreite_oben: number, stegbreite_unten: number, steghoehe: number, faktor_dehn: number

    console.log("index", index)
    name = querschnittset[index].name.trim();
    emodul = querschnittset[index].emodul;
    Iy = querschnittset[index].Iy;
    area = querschnittset[index].area;
    height = querschnittset[index].height;
    width = querschnittset[index].width;
    id = querschnittset[index].id;
    definedQuerschnitt = querschnittset[index].definedQuerschnitt;
    wichte = querschnittset[index].wichte;
    schubfaktor = querschnittset[index].schubfaktor;
    querdehnzahl = querschnittset[index].querdehnzahl;
    zso = querschnittset[index].zso;
    alphaT = querschnittset[index].alphaT;
    faktor_dehn = querschnittset[index].faktor_dehn;
    flanschbreite = (querschnittset[index] as TQuerschnittRechteck).flanschbreite
    flanschhoehe = (querschnittset[index] as TQuerschnittRechteck).flanschhoehe
    stegbreite_oben = (querschnittset[index] as TQuerschnittRechteck).stegbreite_oben
    stegbreite_unten = (querschnittset[index] as TQuerschnittRechteck).stegbreite_unten
    steghoehe = (querschnittset[index] as TQuerschnittRechteck).steghoehe;

    console.log("get_querschnittRechteck", index, emodul)

    return [name, id, emodul, Iy, area, height, width, definedQuerschnitt, wichte, schubfaktor, querdehnzahl, zso, alphaT,
        flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe, faktor_dehn,
        beton_aktiv(querschnittset[index].beton) ? { ...querschnittset[index].beton } : null]
}

//---------------------------------------------------------------------------------------------------------------
export function add_rechteck_querschnitt(werte: any[]) {

    // aufgerufen von : read_daten in dateien.ts
    //-----------------------------------------------------------------------------------------------------------
    // Diese Methode darf nur von dateien.ts beim Einlesen aus Datei verwendet werden

    //console.log('add_rechteck_querschnitt wert', werte)

    let flanschbreite = 0, flanschhoehe = 0, stegbreite_oben = 0, stegbreite_unten = 0, steghoehe = 0, faktor_dehn = 1.0;

    incr_querschnittSets();

    const qname = werte[0].trim()
    const id = werte[1]
    const emodul = werte[2]
    const Iy = werte[3]
    const area = werte[4]
    const height = werte[5]
    const width = werte[6]
    const defquerschnitt = werte[7]
    const wichte = werte[8]
    const schubfaktor = werte[9]
    const querdehnzahl = werte[10]
    const zso = werte[11]
    const alphaT = werte[12]

    if (werte.length >= 18) {
        flanschbreite = werte[13]
        flanschhoehe = werte[14]
        stegbreite_oben = werte[15]
        stegbreite_unten = werte[16]
        steghoehe = werte[17]
    }
    if (werte.length >= 19) {
        faktor_dehn = werte[18]
    }

    set_querschnittRechteck(
        qname,
        id,
        emodul,
        Iy,
        area,
        height,
        width,
        defquerschnitt,
        wichte,
        schubfaktor,
        querdehnzahl,
        zso,
        alphaT,
        flanschbreite, flanschhoehe, stegbreite_oben, stegbreite_unten, steghoehe,
        faktor_dehn
    );
    querschnittset[nQuerschnittSets - 1].beton = werte.length >= 20 ? beton_aus_datei(werte[19]) : null

    add_new_cross_section(qname, id);

}
