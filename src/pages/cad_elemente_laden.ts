// Aufbau der CAD-Elemente aus gespeicherten Daten (Projektdatei oder Zwischenstand für Undo/Redo)
import {
    TCAD_Element,
    TCAD_Knotenlast,
    TCAD_Knotenmasse,
    TCAD_Knotenverformung,
    TCAD_Lager,
    TCAD_Stab,
    take_cad_seq,
    stab_ID_counter_setzen,
} from './CCAD_element';
import { TCAD_Bemassung } from './cad_bemassung';
import { list } from './cad_zustand';
import { System } from './globals';
import { TLoads } from './rechnen_typen';
import { default_integration } from './stabtypen';

//------------------------------------------------------------------------------------------------
export function elemente_aufbauen(elements: any[], mit_seq: boolean) {
    //--------------------------------------------------------------------------------------------
    // hängt die Elemente an list an; die Knoten (CADNodes) müssen schon eingetragen sein
    for (let i = 0; i < elements.length; i++) {
        let element = elements[i] as TCAD_Element;
        const anzahl_vorher = list.size;
        if (element.className === 'TCAD_Stab') {
            const obj = new TCAD_Stab(
                null,
                elements[i].index1,
                elements[i].index2,
                elements[i].name_querschnitt,
                elements[i].elTyp
            );
            obj.ID = elements[i].ID;             // ab Version 8, sonst unten nachgetragen
            obj.name_querschnitt_ende = elements[i].name_querschnitt_ende ?? '';   // ab Version 16
            obj.voute_lage = elements[i].voute_lage ?? 0;    // ab Version 22
            obj.versatz_a = elements[i].versatz_a ?? 0.0;    // ab Version 23
            obj.versatz_e = elements[i].versatz_e ?? 0.0;
            obj.k_0 = elements[i].k_0;
            obj.k_1 = elements[i].k_1 ?? 0.0;        // ab Version 10
            obj.nTeil = elements[i].nTeil ?? 1;      // ab Version 6
            obj.aL = elements[i].aL;
            obj.aR = elements[i].aR;
            obj.nGelenke = elements[i].nGelenke;
            obj.gelenk = elements[i].gelenk;
            obj.feder = Array.isArray(elements[i].feder) ? [...elements[i].feder] : [null, null, null, null, null, null];   // ab Version 7
            obj.sinus = elements[i].sinus;
            obj.cosinus = elements[i].cosinus;
            obj.alpha = elements[i].alpha;
            if (elements[i].stabTyp === undefined) {
                if (System === 0) obj.stabTyp = 0;
                else obj.stabTyp = 1;
            } else obj.stabTyp = elements[i].stabTyp;
            {   // Schichtenstab: Integration entlang des Stabes (ab Version 9), fehlt = Voreinstellung des Stabtyps
                const int = default_integration(obj.stabTyp);
                obj.int_art = elements[i].int_art ?? int.art;
                obj.n_int = elements[i].n_int ?? int.n;
                obj.qs_umgekehrt = elements[i].qs_umgekehrt ?? false;
                obj.bewehrung = (elements[i].bewehrung ?? []).map((z: any) => ({ ...z }));
            }

            obj.lastgurt = elements[i].lastgurt ?? true;     // ab Version 18
            obj.einfluss = (elements[i].einfluss ?? []).map((e: any) => ({ ...e }));

            list.append(obj);
            let neloads = elements[i].elast.length;
            for (let j = 0; j < neloads; j++) {
                const nlasten_vorher = obj.elast.length;
                if (elements[i].elast[j].className === 'TCAD_Streckenlast') {
                    obj.add_streckenlast(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].art,
                        elements[i].elast[j].pL,
                        elements[i].elast[j].pR,
                        elements[i].elast[j].xa ?? 0.0,     // ab Version 6, vorher immer ganze Stablänge
                        elements[i].elast[j].xb ?? -1.0
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Einzellast'
                ) {
                    obj.add_einzellast(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].xe,
                        elements[i].elast[j].Pz ?? elements[i].elast[j].P,   // bis Version 5 nur P senkrecht zum Stab
                        elements[i].elast[j].M,
                        elements[i].elast[j].Px ?? 0.0,
                        elements[i].elast[j].alpha ?? 0.0,
                        elements[i].elast[j].stabbezug ?? true
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Temperaturlast'
                ) {
                    obj.add_temperaturlast(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].To,
                        elements[i].elast[j].Tu
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Vorspannung'
                ) {
                    obj.add_vorspannung(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].sigmaV,
                        elements[i].elast[j].spannglied ?? ''
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Spannschloss'
                ) {
                    obj.add_spannschloss(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].ds
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Versetzung'         // ab Version 17
                ) {
                    obj.add_versetzung(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].xv,
                        elements[i].elast[j].du,
                        elements[i].elast[j].dw,
                        elements[i].elast[j].dphi
                    );
                } else if (
                    elements[i].elast[j].className === 'TCAD_Stabvorverformung'
                ) {
                    obj.add_stabvorverformung(
                        elements[i].elast[j].lastfall,
                        elements[i].elast[j].w0a,
                        elements[i].elast[j].w0m,
                        elements[i].elast[j].w0e,
                        elements[i].elast[j].eingabeart ?? 0     // ab Version 6
                    );
                }
                // Eingabereihenfolge (für Undo) aus der Datei übernehmen, falls gespeichert
                if (mit_seq && obj.elast.length > nlasten_vorher) take_cad_seq(obj.elast[obj.elast.length - 1], elements[i].elast[j].seq);
            }
        } else if (element.className === 'TCAD_Lager') {
            const obj = new TCAD_Lager(
                null,
                elements[i].index1,
                elements[i].node,
                elements[i].elTyp
            );
            obj.einfluss = (elements[i].einfluss ?? []).map((e: any) => ({ ...e }));   // ab Version 18
            list.append(obj);
        } else if (element.className === 'TCAD_Knotenlast') {
            if (elements[i].knlast.alpha === undefined) {
                let knlast = new TLoads();
                knlast.Px_org = knlast.Px = elements[i].knlast.Px;
                knlast.Pz_org = knlast.Pz = elements[i].knlast.Pz;
                knlast.node = elements[i].knlast.node;
                knlast.lf = elements[i].knlast.lf;
                knlast.p[2] = elements[i].knlast.p[2];
                knlast.alpha = 0.0;

                const obj = new TCAD_Knotenlast(
                    null,
                    elements[i].index1,
                    knlast,
                    elements[i].elTyp
                );
                list.append(obj);
            } else {
                const obj = new TCAD_Knotenlast(
                    null,
                    elements[i].index1,
                    elements[i].knlast,
                    elements[i].elTyp
                );
                list.append(obj);
            }
        } else if (element.className === 'TCAD_Knotenmasse') {
            const obj = new TCAD_Knotenmasse(
                null,
                elements[i].index1,
                elements[i].masse,
                elements[i].elTyp
            );
            list.append(obj);
        } else if (element.className === 'TCAD_Bemassung') {
            console.log('elements[i].b', elements[i].b);
            const obj = new TCAD_Bemassung(
                null,
                elements[i].index1,
                elements[i].index2,
                elements[i].b,
                elements[i].elTyp
            );
            obj.set_art(elements[i].art);
            obj.set_index3(elements[i].index3);
            obj.set_index4(elements[i].index4);
            if (elements[i].hilfslinie === undefined) obj.set_hilfsline(1);
            else obj.set_hilfsline(elements[i].hilfslinie);
            list.append(obj);
        } else if (element.className === 'TCAD_Knotenverformung') {
            const obj = new TCAD_Knotenverformung(
                null,
                elements[i].index1,
                elements[i].nodeDisp,
                elements[i].elTyp
            );
            list.append(obj);
        }
        // Eingabereihenfolge (für Undo) aus der Datei übernehmen, falls gespeichert
        if (mit_seq && list.size > anzahl_vorher) take_cad_seq(list.getTail(), elements[i].seq);
    }
    stab_IDs_pruefen();
}

//------------------------------------------------------------------------------------------------
function stab_IDs_pruefen() {
    //--------------------------------------------------------------------------------------------
    // Stäbe ohne gültige ID (Dateien vor Version 8) bekommen ihre laufende Nummer in der Liste, das
    // ist die bisherige Stabnummer, auf die sich die Bauphasen beziehen. Doppelte IDs werden neu vergeben.
    const staebe: TCAD_Stab[] = [];
    for (const obj of list) if (obj instanceof TCAD_Stab) staebe.push(obj);
    const gueltig = (id: any) => typeof id === 'number' && Number.isInteger(id) && id > 0;
    if (!staebe.some((st) => gueltig(st.ID))) staebe.forEach((st, i) => (st.ID = i + 1));
    let max_id = 0;
    for (const st of staebe) if (gueltig(st.ID) && st.ID > max_id) max_id = st.ID;
    const vergeben = new Set<number>();
    for (const st of staebe) {
        if (!gueltig(st.ID) || vergeben.has(st.ID)) st.ID = ++max_id;
        vergeben.add(st.ID);
    }
    stab_ID_counter_setzen(max_id);
}
