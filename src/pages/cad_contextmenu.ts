import { drDialogStabEigenschaften } from "../components/dr-dialog_stab_eigenschaften";
import { init_cad } from "./cad";
import { selected_element, two } from "./cad_zustand";
import { buttons_control, picked_obj } from "./cad_modus";
import { TCAD_Stab } from "./CCAD_element";
import { berechnungErforderlich } from "./globals";
import { einflusslinien } from "./rechnen_optionen";
import { querschnittset, voutenquerschnitte } from "./querschnitte";


//--------------------------------------------------------------------------------------------------------
export function show_property_dialog() {
    //----------------------------------------------------------------------------------------------------

    console.log("in show_property_dialog", picked_obj)

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {

        const el = shadow.getElementById("id_dialog_stab_eigenschaften") as drDialogStabEigenschaften;


        let names = [] as string[]
        for (let i = 0; i < querschnittset.length; i++) {
            names.push(querschnittset[i].name)
        }

        el.setQuerschnittNames(names);
        el.stabID = (picked_obj as TCAD_Stab).ID;
        el.selectOptionByName((picked_obj as TCAD_Stab).get_name_querschnitt());
        let gelenke: boolean[] = Array(6)
        gelenke = (picked_obj as TCAD_Stab).get_gelenke()
        el.setGelenke(gelenke);
        el.setFedern((picked_obj as TCAD_Stab).get_federn());

        el.setStarrA((picked_obj as TCAD_Stab).get_starrA())
        el.setStarrE((picked_obj as TCAD_Stab).get_starrE())
        el.setBettung((picked_obj as TCAD_Stab).get_bettung())
        el.setSchubbettung((picked_obj as TCAD_Stab).get_schubbettung())
        el.setNTeil((picked_obj as TCAD_Stab).nTeil)

        el.set_stabtyp((picked_obj as TCAD_Stab).get_stabtyp())
        el.set_querschnitt_ende((picked_obj as TCAD_Stab).name_querschnitt_ende, voutenquerschnitte())
        el.set_voute_lage((picked_obj as TCAD_Stab).voute_lage, (picked_obj as TCAD_Stab).versatz_a, (picked_obj as TCAD_Stab).versatz_e)
        el.set_integration((picked_obj as TCAD_Stab).int_art, (picked_obj as TCAD_Stab).n_int)
        el.set_schicht_daten((picked_obj as TCAD_Stab).qs_umgekehrt, (picked_obj as TCAD_Stab).bewehrung, false)

        el.set_lastgurt((picked_obj as TCAD_Stab).lastgurt, einflusslinien)

        console.log("shadow", el?.shadowRoot?.getElementById("dialog_stabeigenschaften")),
            (el?.shadowRoot?.getElementById("dialog_stabeigenschaften") as HTMLDialogElement).addEventListener("close", dialog_stab_eigenschaften_closed);

        (el?.shadowRoot?.getElementById("dialog_stabeigenschaften") as HTMLDialogElement).showModal();
    }
}

//---------------------------------------------------------------------------------------------------------------
function dialog_stab_eigenschaften_closed(this: any, _e: any) {
    //------------------------------------------------------------------------------------------------------------

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (shadow) {
        const el = shadow.getElementById("id_dialog_stab_eigenschaften") as drDialogStabEigenschaften;

        // ts-ignore
        const returnValue = this.returnValue;

        (el?.shadowRoot?.getElementById("dialog_stabeigenschaften") as HTMLDialogElement).removeEventListener("close", dialog_stab_eigenschaften_closed);

        if (returnValue === "ok") {
            console.log("sieht gut aus");

            const el = shadow.getElementById("id_dialog_stab_eigenschaften") as drDialogStabEigenschaften;

            // Daten eintragen in Objekt
            (picked_obj as TCAD_Stab).set_name_querschnitt(el.getSelectedOptionByName())
            let gelenke = Array(6)
            gelenke = el.getGelenke();

            (picked_obj as TCAD_Stab).set_gelenke(gelenke);
            (picked_obj as TCAD_Stab).set_federn(el.getFedern());

            (picked_obj as TCAD_Stab).set_starrA(el.getStarrA());
            (picked_obj as TCAD_Stab).set_starrE(el.getStarrE());
            (picked_obj as TCAD_Stab).set_bettung(el.getBettung());
            (picked_obj as TCAD_Stab).set_schubbettung(el.getSchubbettung());
            (picked_obj as TCAD_Stab).nTeil = el.getNTeil();

            (picked_obj as TCAD_Stab).set_stabtyp(el.get_stabtyp());
            (picked_obj as TCAD_Stab).set_querschnitt_ende(el.get_querschnitt_ende());
            (picked_obj as TCAD_Stab).voute_lage = el.get_voute_lage();
            const [versatz_a, versatz_e] = el.get_versatz();
            (picked_obj as TCAD_Stab).versatz_a = versatz_a;
            (picked_obj as TCAD_Stab).versatz_e = versatz_e;
            const int = el.get_integration();
            (picked_obj as TCAD_Stab).set_integration(int.art, int.n);
            const schicht = el.get_schicht_daten();
            (picked_obj as TCAD_Stab).set_schicht_daten(schicht.umgekehrt, schicht.bewehrung);

            (picked_obj as TCAD_Stab).lastgurt = el.get_lastgurt();

            berechnungErforderlich(true);
            init_cad(2);

        } else {
            // Abbruch

            buttons_control.reset();
        }
        if (selected_element.group) {
            two.remove(selected_element.group);
            selected_element.group = null;
        }


        // stab unselektiert neu zeichnen

    }
}


