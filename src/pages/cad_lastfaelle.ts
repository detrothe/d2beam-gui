// Größte Lastfallnummer und größte Streckenlast je Lastfall in der CAD-Eingabe
// (aus cad_draw_elementlasten.ts, V3.8.11; ohne Typimport aus CCAD_element, damit das Modul nicht ins Knäuel gerät)

import { CAD_KNLAST, CAD_KNOTVERFORMUNG, CAD_STAB, list } from './cad_zustand';

export class CMAXVALUESLOAD {
    eload = 0.0
    constructor() {
        this.eload = 0.0
    }

}

export let max_value_lasten = [] as CMAXVALUESLOAD[];

export let max_Lastfall = 0

export function zero_max_lastfall() {
    max_Lastfall = 0;
    max_value_lasten.length = 0;
}

export function set_max_lastfall(lf: number) {
    if (lf > max_Lastfall) {
        for (let i = max_Lastfall; i < lf; i++) {
            max_value_lasten.push(new CMAXVALUESLOAD);
        }
        max_Lastfall = lf;
    }
}

export function new_max_lastfall(lf: number) {
    let div = max_Lastfall - lf
    for (let i = 0; i < div; i++) {
        max_value_lasten.pop();
    }
    max_Lastfall = lf;
}

//---------------------------------------------------------------------------------------------------------------
export function find_max_Lastfall(): boolean {
    //-----------------------------------------------------------------------------------------------------------

    let max_Lastfall_old = max_Lastfall;
    max_Lastfall = 0


    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as any;
        if (obj.elTyp === CAD_STAB) {
            let neloads = obj.elast.length
            if (neloads > 0) {
                for (let j = 0; j < neloads; j++) {
                    let lf = obj.elast[j].lastfall
                    if (lf > max_Lastfall) max_Lastfall = lf
                }
            }
        }
        else if (obj.elTyp === CAD_KNLAST) {
            let lf = obj.knlast.lf
            if (lf > max_Lastfall) max_Lastfall = lf
        }
        else if (obj.elTyp === CAD_KNOTVERFORMUNG) {
            let lf = obj.nodeDisp.lf
            if (lf > max_Lastfall) max_Lastfall = lf
        }
    }
    console.log("MAX LASTFALL", max_Lastfall)

    if (max_Lastfall !== max_Lastfall_old) return true;    // Änderung der größten Lastfall nummer
    else return false;
}

//---------------------------------------------------------------------------------------------------------------
export function find_maxValues_eloads() {
    //-----------------------------------------------------------------------------------------------------------

    max_value_lasten.length = 0

    console.log("in find_maxValues_eloads, max_Lastfall", max_Lastfall)

    for (let i = 0; i < max_Lastfall; i++) {
        max_value_lasten.push(new CMAXVALUESLOAD);
    }

    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as any;
        if (obj.elTyp === CAD_STAB) {
            let neloads = obj.elast.length
            if (neloads > 0) {
                for (let j = 0; j < neloads; j++) {
                    let typ = obj.elast[j].typ
                    let lf = obj.elast[j].lastfall
                    if (typ === 0) { // Streckenlast
                        if (Math.abs(obj.elast[j].pL) > max_value_lasten[lf - 1].eload) max_value_lasten[lf - 1].eload = Math.abs(obj.elast[j].pL);
                        if (Math.abs(obj.elast[j].pR) > max_value_lasten[lf - 1].eload) max_value_lasten[lf - 1].eload = Math.abs(obj.elast[j].pR);
                    }
                }
            }
        }
    }

    for (let i = 0; i < max_Lastfall; i++) {
        console.log("max_value_lasten", max_value_lasten[i].eload)
    }
}
