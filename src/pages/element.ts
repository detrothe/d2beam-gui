import { TBeton } from "./kriechen_ec2"

//------------------------------------------------------------------------------------------------
export function massen_konzentriert(M: number[][], gruppe: number[], enden: number[][]): number[][] {
    //--------------------------------------------------------------------------------------------
    // Konzentrierte Massen nach Hinton, Rock und Zienkiewicz: Diagonale der konsistenten Elementmassenmatrix, je Richtung auf die
    // Gesamtmasse skaliert. gruppe je Freiheitsgrad: 0 = längs, 1 = quer mit den Verdrehungen; enden[g] = Verschiebungen der
    // beiden Stabenden in dieser Richtung. Verschieben sich beide Enden um 1, bewegt sich der Stab starr (Gesamtmasse).
    const n = M.length;
    const D: number[][] = [];
    for (let i = 0; i < n; i++) D.push(new Array(n).fill(0.0));
    for (let g = 0; g < enden.length; g++) {
        const a = enden[g][0];
        const b = enden[g][1];
        const diagonale = M[a][a] + M[b][b];
        if (!(diagonale > 0.0)) continue;
        const faktor = (diagonale + M[a][b] + M[b][a]) / diagonale;
        for (let i = 0; i < n; i++) {
            if (gruppe[i] === g) D[i][i] = faktor * M[i][i];
        }
    }
    return D;
}

export class CElement {


    ich_bin(ielem: number) { console.log("Ich bin ein unbekanntes Element , No ", ielem) }

    // @ts-ignore
    initialisiereElementdaten(ielem: number) {

    }

    berechneElementsteifigkeitsmatrix(theorie: number) {
        console.log("class element: berechneElementsteifigkeitsmatrix", theorie)
    }

    berechneLokaleElementsteifigkeitmatrix() { }

    addiereElementsteifigkeitmatrix(stiff: number[][]) {
        console.log("class element: addiereElementsteifigkeitmatrix", stiff[0][0])
    }

    // @ts-ignore
    addiereElementsteifigkeitmatrix_ksig(stiff: number[][]) {
    }

    berechneElementsteifigkeitsmatrix_Ksig() { }

    // konzentriert: Massen in den Freiheitsgraden zusammengefasst (zentrale Differenzen), sonst konsistent
    // @ts-ignore
    berechneElementmassenmatrix(konzentriert = false) { }

    addiereElementmassmatrix(mass_matrix: number[][]) {
        console.log("class element: addiereElementmassmatrix not defined", mass_matrix[0][0])
    }

    // Starrkörperverschiebung (ux, uz) global in allen Element-Freiheitsgraden
    // @ts-ignore
    starrkoerper_vektor(ux: number, uz: number): number[] { return [] }

    // Bodenbewegung: M_e r_e auf die freien Gleichungen addieren, r_e = Starrkörperverschiebung (ux, uz) global in
    // allen Element-Freiheitsgraden, auch den gehaltenen (Kopplung M_fs 1). Rückgabe r_e^T M_e r_e (Masse des Elements
    // in dieser Richtung). Ohne Masse 0.
    // @ts-ignore
    addiere_masse_starrkoerper(ux: number, uz: number, b: number[]): number { return 0.0 }

    // nur_steifigkeit: nur K·u ohne Elementlasten und ohne nichtlineare Federkräfte (Formen im Zeitverlauf)
    berechneInterneKraefte(ielem: number, iLastf: number, iter: number, u: number[], _nur_steifigkeit = false) {
        console.log("class element: berechneInterneKraefte", ielem, iLastf, iter, u[0])
    }

    berechneLagerkraefte() { }

    reset_element() { }

    // Laststeigerung: Zustand der Federgesetze nach einem konvergierten Schritt übernehmen
    bestaetigen_schritt() { }

    // Bauzustände (Stufe 6a): Einbau in die Lage beim Einbau (lage, versatz je [u1, w1, u2, w2] global), zurück auf Soll
    // @ts-ignore
    einbauen(u: number[], lage: number[], versatz: number[]) { }

    bau_zuruecksetzen() { }

    // Bauzustände, Schritt 2: Gelenke mit Bauphase (nur Biegestäbe)
    // @ts-ignore
    bau_gelenk_anfang(gestaffelt: boolean) { }
    // @ts-ignore
    bau_gelenk_anwenden(k: number, u: number[] | null, faktoren: number[] | null): boolean { return false }

    // Kriechen und Schwinden (Stufe 6b, nur Biegestäbe aus Beton): Zeit T in Tagen ab Beginn der Kette
    kr_beton: TBeton | null = null
    kr_h0 = 0.0
    kr_aktiv(): boolean { return false }
    // @ts-ignore
    kr_anfang(T_ein: number) { }
    // @ts-ignore
    kr_merken(T: number, ikomb: number) { }
    // @ts-ignore
    kr_dphi(T0: number, T1: number): number { return 0.0 }
    // @ts-ignore
    kr_schritt(T0: number, T1: number) { }
    // @ts-ignore
    kr_rest(T: number): number { return 0.0 }
    kr_bestaetigen() { }
    // @ts-ignore
    kr_et_korrektur(T: number, ikomb: number): number { return 0.0 }

    // Größe c·|s| der intern sehr steifen Federn (aus berechneInterneKraefte), für die Konvergenzgrenze
    penalty_skala = 0.0

    // Lineare Überlagerung (Stufe 6c): Element verhält sich unabhängig vom Zustand linear (keine Kennlinie, kein
    // Ausfall, kein „nur Zug/Druck“)
    wirkt_linear(): boolean { return true }

    // Laststeigerung: aktueller Zustand der nichtlinearen Federn für die Ereignisliste
    feder_zustaende(): { stelle: string, zustand: string }[] { return [] }

    // Laststeigerung: nicht konvergierter Schritt wird verworfen (Gedächtnis auf den letzten bestätigten Stand)
    schritt_verwerfen(): void { }

    berechneElementlasten(ieload: number) {
        console.log("class element: berechneElementlasten von ", ieload)
    }

    berechneElementSchnittgroessen(ielem: number, iLastf: number) {
        console.log("class element: berechneElementSchnittgroessen von ", ielem, iLastf)
    }

    get_edispL(edispL: number[], iLastfall: number) {
        console.log("class element: get_edispL", iLastfall, edispL[0])
    }

    get_edispL_schiefstellung(edispL: number[], iKomb: number) {
        console.log("class element: get_edispL_schiefstellung", iKomb, edispL[0])
    }

    get_edispL_eigenform(edispL: number[], iLastfall: number, ieigv: number) {
        console.log("class element: get_edispL", iLastfall, ieigv, edispL[0])
    }

    get_elementSchnittgroesse_Moment(Mx: number[], iLastf: number) {
        console.log("class element: get_elementSchnittgroesse_Moment", iLastf, Mx[0])
    }

    get_elementSchnittgroesse_Querkraft(Vx: number[], iLastf: number, use_gleichgewichtSG: boolean) {
        console.log("class element: get_elementSchnittgroesse_Querkraft", iLastf, Vx[0], use_gleichgewichtSG)
    }

    get_elementSchnittgroesse_Normalkraft(Nx: number[], iLastf: number, use_gleichgewichtSG: boolean) {
        console.log("class element: get_elementSchnittgroesse_Normalkraft", iLastf, Nx[0], use_gleichgewichtSG)
    }

    get_elementSchnittgroesse_bettung(_press:number[], _lf_index:number){}
}
