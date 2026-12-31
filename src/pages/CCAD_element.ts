import type { CNodeDisp } from "./cad_knotenverformung";
import { testArea4 } from "./lib";
import { System } from "./globals";
import { TLoads, TMass, TNode } from "./rechnen_typen";
import { berechnungErforderlich } from "./globals";
import { default_integration, default_stabtyp, ist_rubinstab } from "./stabtypen";
import { VERSATZ_EIGEN } from "./voute";
import type { TBewehrungZuordnung } from "./schichtquerschnitt";

//―――――――――――――――――――――――――――――――――――――――――――――
// fortlaufende Nummer für Elemente und Elementlasten, legt die Reihenfolge für Undo fest
let cad_seq_counter = 0;
function next_cad_seq(): number { return ++cad_seq_counter; }

// gespeicherte Nummer beim Einlesen übernehmen, Zähler bleibt über allen vergebenen Nummern
export function take_cad_seq(ziel: { seq: number }, gespeichert: any): void {
    if (typeof gespeichert !== 'number' || !Number.isFinite(gespeichert)) return;   // ältere Datei ohne seq
    ziel.seq = gespeichert;
    if (gespeichert > cad_seq_counter) cad_seq_counter = gespeichert;
}

// feste Nummer (ID) der Stäbe, bleibt beim Löschen anderer Stäbe erhalten (Bauphasen beziehen sich darauf)
let stab_ID_counter = 0;
export function stab_ID_counter_setzen(max_id: number): void { stab_ID_counter = max_id; }

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――

    seq = next_cad_seq();       // Zeitpunkt der Eingabe (bzw. des letzten Redo)
    two_obj: any;
    qname: string = '';
    className = 'TCAD_Element';
    isActive = true;
    isSelected = false;
    multiSelected = false;

    elTyp: number = 0; // 0 = 2 Knoten, 1 = Fachwerkstab, 3 = 3 Knoten, 3 = 4 Knoten

    index1 = -1;

    constructor(obj: any, index1: number, elTyp: number) {
        this.two_obj = obj;
        this.elTyp = elTyp;
        this.index1 = index1;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    getTwoObj() {
        return this.two_obj;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    setTwoObj(obj: any) {
        this.two_obj = obj;
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Knotenmasse extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――

    masse: TMass;

    constructor(obj: any, index1: number, masse: TMass, elTyp: number) {
        super(obj, index1, elTyp);

        this.masse = masse
        this.className = 'TCAD_Knotenmasse'
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
// Einflusslinie einer Schnittgröße an der Stelle x (ab Beginn des elastischen Stabteils) bzw. einer Auflagergröße
export interface TEinflussStab {
    name: string;                        // '' = Vorgabename aus Größe, Stab und Stelle (einflusslinien.ts)
    groesse: 'N' | 'V' | 'M' | 'u' | 'w' | 'phi';    // u, w, phi ab Dateiversion 20
    x: number;
}
export interface TEinflussLager {
    name: string;
    richtung: number;                    // 0 = Ax', 1 = Az', 2 = My, positiv wie in der Tabelle „Lagerreaktionen“
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Stab extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――
    elNo = -1                            // laufende Nummer, wird in cad_rechnen vergeben (Ergebnisse)
    ID = ++stab_ID_counter;              // feste Nummer der Eingabe (Bauphasen, Anzeige im Tab System)
    stabTyp = 0;                         // siehe stabtypen.ts: 0 Timoshenko-Stab, 1–3 Fachwerkstab, 4–7 Bernoulli-Stab, 8 Rubin-Stab
    int_art = 1;                         // Schichtenstab: Integration entlang des Stabes, 0 = Gauss, 1 = Lobatto
    n_int = 3;                           // Schichtenstab: Anzahl Stützstellen
    qs_umgekehrt = false;                // Schichtenstab mit veränderlichem Querschnitt: Ende des Querschnitts am Stabanfang
    bewehrung: TBewehrungZuordnung[] = [];   // Schichtenstab: zugeordnete Bewehrungssätze

    index2 = -1;
    name_querschnitt = ''
    name_querschnitt_ende = ''           // Rubin-Stab mit Voute: Rechteckquerschnitt am Stabende, '' = konstant (ab Dateiversion 16)
    voute_lage = 0                       // Voute: 0 Schwerachse gerade, 1 Oberkante gerade, 2 Unterkante gerade (ab Dateiversion 22, voute.ts), 3 eigene Werte
    versatz_a = 0.0                      // Rubin-Stab, eigene Werte: Schwerachse neben dem Knoten am Stabanfang in cm, positiv zur gestrichelten Linie
    versatz_e = 0.0                      // dasselbe am Stabende (ab Dateiversion 23)
    nGelenke = 0
    gelenk = [0, 0, 0, 0, 0, 0]
    feder: (string | null)[] = [null, null, null, null, null, null]   // Name der Federkennlinie je Gelenk (nur mit gelenk[i] = 1)
    sinus = 0.0
    cosinus = 1.0
    alpha = 0.0

    aL = 0.0                             // starres Stabende limks (Stabanfang)
    aR = 0.0                             // starres Stabende rechts
    k_0 = 0.0                            // Bettungsmodul nach Winkler
    k_1 = 0.0                            // Schubbettung in kN (Zwei-Parameter-Modell, ab Dateiversion 10)
    nTeil = 1                            // Anzahl FE-Elemente, in die der Stab für die Berechnung geteilt wird (Zielteilung)

    elast = [] as TCAD_ElLast[];
    lastgurt = true                      // Einflusslinien: die Last fährt über diesen Stab (ab Dateiversion 18)
    einfluss: TEinflussStab[] = []       // Einflusslinien der Schnittgrößen dieses Stabes (ab Dateiversion 18)

    constructor(obj: any, index1: number, index2: number, qname: string, elTyp: number) {
        super(obj, index1, elTyp);

        this.index2 = index2;
        this.name_querschnitt = qname
        this.className = 'TCAD_Stab'
        this.stabTyp = (System === 1) ? 1 : default_stabtyp;   // Voreinstellung (Tab System, Dialog neue Eingabe)
        const int = default_integration(this.stabTyp);
        this.int_art = int.art;
        this.n_int = int.n;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_name_querschnitt(name: string) {
        this.name_querschnitt = name
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_name_querschnitt() {
        return this.name_querschnitt
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_querschnitt_ende(name: string) {
        this.name_querschnitt_ende = name
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    // Lage der Schwerachse: Ober- oder Unterkante gerade nur mit einem anderen Querschnitt am Stabende wirksam, eigene Werte bei
    // jedem Rubin-Stab
    get_voute_lage(): number {
        if (this.voute_lage === VERSATZ_EIGEN) {
            if (System === 1 || !ist_rubinstab(this.stabTyp)) return 0
            if (this.versatz_a === 0.0 && this.versatz_e === 0.0) return 0
            return VERSATZ_EIGEN
        }
        if (this.get_querschnitt_ende() === '') return 0
        return this.voute_lage
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    // eigene Werte e_a und e_e in m
    get_versatz_eigen(): [number, number] {
        return [this.versatz_a / 100.0, this.versatz_e / 100.0]
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    // Querschnitt am Stabende, '' = konstant. Nur beim Rubin-Stab wirksam
    get_querschnitt_ende(): string {
        if (!ist_rubinstab(this.stabTyp)) return ''
        if (this.name_querschnitt_ende === this.name_querschnitt) return ''
        return this.name_querschnitt_ende
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_gelenke(gelenk: boolean[]) {

        this.nGelenke = 0
        for (let i = 0; i < 6; i++) {
            if (gelenk[i]) {
                this.gelenk[i] = 1;
                this.nGelenke++;
            }
            else {
                this.gelenk[i] = 0;
                this.feder[i] = null;           // Feder nur an Gelenken
            }
        }

    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_federn(feder: (string | null)[]) {
        // feder[i] = Name der Kennlinie oder null; nur wirksam, wenn gelenk[i] = 1
        for (let i = 0; i < 6; i++) this.feder[i] = this.gelenk[i] === 1 ? (feder[i] || null) : null;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_federn(): (string | null)[] {
        return [...this.feder];
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_gelenke() {

        let gelenk: boolean[] = Array(6)

        for (let i = 0; i < 6; i++) {
            if (this.gelenk[i] === 1) gelenk[i] = true;
            else gelenk[i] = false;
        }

        return gelenk;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_starrA(wert: number) {
        this.aL = wert;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_starrA() {
        return this.aL;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_starrE(wert: number) {
        this.aR = wert;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_starrE() {
        return this.aR;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_bettung(wert: number) {
        this.k_0 = wert;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_bettung() {
        return this.k_0;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_schubbettung(wert: number) {
        this.k_1 = wert;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_schubbettung() {
        return this.k_1;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_stabtyp(wert: number) {
        this.stabTyp = wert;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    get_stabtyp() {
        return this.stabTyp;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_integration(art: number, n: number) {
        this.int_art = art;
        this.n_int = n;
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    set_schicht_daten(umgekehrt: boolean, bewehrung: TBewehrungZuordnung[] | null) {
        // bewehrung null: Zuordnungen nicht ändern
        this.qs_umgekehrt = umgekehrt;
        if (bewehrung) this.bewehrung = bewehrung.map((z) => ({ ...z }));
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    add_streckenlast(lf: number, art: number, pa: number, pe: number, xa = 0.0, xb = -1.0): void {
        this.elast.push(new TCAD_Streckenlast(lf, art, pa, pe, xa, xb))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_streckenlast, lf,art= ", lf, art, pa, pe)
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    add_einzellast(lf: number, x: number, P: number, M: number, Px = 0.0, alpha = 0.0, stabbezug = true): void {
        this.elast.push(new TCAD_Einzellast(lf, x, P, M, Px, alpha, stabbezug))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_einzellast, lf,art= ", lf, x, P, M)
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    add_temperaturlast(lf: number, To: number, Tu: number): void {
        this.elast.push(new TCAD_Temperaturlast(lf, To, Tu))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_streckenlast, lf,art= ", lf, To, Tu)
    }

    //―――――――――――――――――――――――――――――――――――――――――――――
    add_vorspannung(lf: number, sigmaV: number, spannglied = ''): void {
        this.elast.push(new TCAD_Vorspannung(lf, sigmaV, spannglied))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_vorspannung, lf,art= ", lf, sigmaV)
    }
    //―――――――――――――――――――――――――――――――――――――――――――――
    add_spannschloss(lf: number, ds: number): void {
        this.elast.push(new TCAD_Spannschloss(lf, ds))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_spannschloss, lf,art= ", lf, ds)
    }
    //―――――――――――――――――――――――――――――――――――――――――――――
    add_versetzung(lf: number, x: number, du: number, dw: number, dphi: number): void {
        this.elast.push(new TCAD_Versetzung(lf, x, du, dw, dphi))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_versetzung, lf= ", lf, x, du, dw, dphi)
    }
    //―――――――――――――――――――――――――――――――――――――――――――――
    add_stabvorverformung(lf: number, w0a: number, w0m: number, w0e: number, eingabeart = 0): void {
        this.elast.push(new TCAD_Stabvorverformung(lf, w0a, w0m, w0e, eingabeart))
        berechnungErforderlich(true);   // Elementlasten gehen nicht über LinkedList.append
        console.log("add_stabvorverformung, lf,art= ", lf, w0a, w0m, w0e)
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Lager extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――

    nel: number = 0
    node: TNode                          // Anzahl der Elemente, die an dem Knoten hängen
    einfluss: TEinflussLager[] = []      // Einflusslinien der Auflagergrößen (ab Dateiversion 18)

    constructor(obj: any, index1: number, node: TNode, elTyp: number) {
        super(obj, index1, elTyp);

        this.node = node;
        // ältere Dateien ohne Knotenfeder-Kennlinien und Ausfall (Stufe 3a)
        if (!Array.isArray(node.feder)) node.feder = [null, null, null];
        if (!Array.isArray(node.ausfall)) node.ausfall = [0, 0, 0];
        this.className = 'TCAD_Lager'
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Knotenlast extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――

    knlast: TLoads;

    xPx: number[] = Array(4).fill(0.0)   // Weltkoordinaten der gezeichneten Px Last
    zPx: number[] = Array(4).fill(0.0)
    xPz: number[] = Array(4).fill(0.0)   // Weltkoordinaten der gezeichneten Pz Last
    zPz: number[] = Array(4).fill(0.0)
    xMy: number[] = Array(4).fill(0.0)   // Weltkoordinaten des gezeichneten Momentenpfeils
    zMy: number[] = Array(4).fill(0.0)

    posX_Px = 0
    posZ_Px = 0
    posX_Pz = 0
    posZ_Pz = 0
    posX_Mx = 0
    posZ_Mx = 0

    constructor(obj: any, index1: number, knlast: TLoads, elTyp: number) {
        super(obj, index1, elTyp);

        this.knlast = knlast
        this.className = 'TCAD_Knotenlast'
    }


    set_drawLast_Px(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xPx[i] = x[i]
            this.zPx[i] = z[i]
        }
    }

    get_drawLast_Px(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xPx[i]
            z[i] = this.zPx[i]
        }
    }

    set_drawLast_Pz(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xPz[i] = x[i]
            this.zPz[i] = z[i]
        }
    }

    get_drawLast_Pz(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xPz[i]
            z[i] = this.zPz[i]
        }
    }

    set_drawLast_My(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xMy[i] = x[i]
            this.zMy[i] = z[i]
        }
    }

    get_drawLast_My(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xMy[i]
            z[i] = this.zMy[i]
        }
    }

    zero_drawLasten() {
        this.xPx.fill(0.0)
        this.zPx.fill(0.0)
        this.xPz.fill(0.0)
        this.zPz.fill(0.0)
        this.xMy.fill(0.0)
        this.zMy.fill(0.0)
    }
}



//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Knoten extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――


    constructor(obj: any, index1: number, elTyp: number) {
        super(obj, index1, elTyp);
        this.className = 'TCAD_Knoten'
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    seq = next_cad_seq();       // Zeitpunkt der Eingabe (bzw. des letzten Redo)
    className = 'TCAD_ElLast'
    lastfall = 1
    isActive = true;
    isSelected = false;
    multiSelected = false;
    typ = 0               // 0=Streckenlast, 1=Einzelllast, 2=Temperatur

    x: number[] = Array(4).fill(0.0)   // Weltkoordinaten der gezeichneten Streckenbelastung
    z: number[] = Array(4).fill(0.0)

    constructor(lf: number, typ: number) {
        this.lastfall = lf
        this.typ = typ
    }

    set_drawLast_xz(x: number[], z: number[]) {
        let area = testArea4(x, z);
        if (area > 0) {
            this.x[0] = x[1]; this.z[0] = z[1];
            this.x[1] = x[0]; this.z[1] = z[0];
            this.x[2] = x[3]; this.z[2] = z[3];
            this.x[3] = x[2]; this.z[3] = z[2];
        } else {
            for (let i = 0; i < 4; i++) {
                this.x[i] = x[i]
                this.z[i] = z[i]
            }
        }
    }

    get_drawLast_xz(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.x[i]
            z[i] = this.z[i]
        }
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Streckenlast extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    art = 0  // 0=senkrecht auf Stab, 1=
    pL = 0.0    // Ordinate am Lastanfang xa
    pR = 0.0    // Ordinate am Lastende xb
    xa = 0.0    // Lastanfang in m ab Stabanfang, entlang der Stabachse
    xb = -1.0   // Lastende in m ab Stabanfang, -1 = bis Stabende

    constructor(lf: number, art: number, pa: number, pe: number, xa = 0.0, xb = -1.0) {
        super(lf, 0)
        this.art = art
        this.pL = pa
        this.pR = pe
        this.xa = xa
        this.xb = xb
        this.className = 'TCAD_Streckenlast'
    }

}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Einzellast extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――


    xe = 0.0
    // Kraft mit Komponenten Px, Pz in einem um alpha gedrehten Koordinatensystem (alpha in Grad,
    // im Gegenuhrzeigersinn positiv, wie bei der Knotenlast). stabbezug = true: alpha wird von der
    // Stabachse aus gemessen, mit alpha = 0 ist Px längs und Pz senkrecht zum Stab (bisherige Einzellast P).
    // stabbezug = false: alpha wird von der globalen x-Achse aus gemessen.
    Px = 0.0
    Pz = 0.0
    alpha = 0.0
    stabbezug = true
    M = 0.0

    xM: number[] = Array(4).fill(0.0)   // Weltkoordinaten des gezeichneten Momentenpfeils
    zM: number[] = Array(4).fill(0.0)

    constructor(lf: number, x: number, P: number, M: number, Px = 0.0, alpha = 0.0, stabbezug = true) {
        super(lf, 1)
        this.xe = x
        this.Pz = P
        this.Px = Px
        this.alpha = alpha
        this.stabbezug = stabbezug
        this.M = M
        this.className = 'TCAD_Einzellast'
    }
    // true, wenn eine Kraft (nicht nur ein Moment) angreift
    hat_kraft() {
        return this.Px !== 0.0 || this.Pz !== 0.0
    }

    // Einheitsvektoren (global x, z) der Richtungen von Px und Pz;
    // coStab/siStab: Richtung der Stabachse (TCAD_Stab.cosinus/sinus), z zeigt nach unten
    richtungen(coStab: number, siStab: number) {
        let bx = 1.0, bz = 0.0, nx = 0.0, nz = 1.0          // Bezugssystem global
        if (this.stabbezug) {
            bx = coStab; bz = siStab; nx = -siStab; nz = coStab  // Stabachse, lokales z
        }
        const phi = this.alpha * Math.PI / 180.0             // im Gegenuhrzeigersinn positiv
        const ca = Math.cos(phi), sa = Math.sin(phi)
        return {
            ex: [ca * bx - sa * nx, ca * bz - sa * nz],
            ez: [sa * bx + ca * nx, sa * bz + ca * nz]
        }
    }

    // Kraftkomponenten im globalen x-z-System
    get_global(coStab: number, siStab: number) {
        const r = this.richtungen(coStab, siStab)
        return [this.Px * r.ex[0] + this.Pz * r.ez[0], this.Px * r.ex[1] + this.Pz * r.ez[1]]
    }

    set_drawLast_M_xz(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xM[i] = x[i]
            this.zM[i] = z[i]
        }
    }

    get_drawLast_M_xz(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xM[i]
            z[i] = this.zM[i]
        }
    }
}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Temperaturlast extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――


    To = 0.0
    Tu = 0.0

    constructor(lf: number, To: number, Tu: number) {
        super(lf, 2)
        this.To = To
        this.Tu = Tu
        this.className = 'TCAD_Temperaturlast'
    }

}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Vorspannung extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    sigmaV = 0.0
    spannglied = ''        // Schichtenstab: Name des Spannglieds, '' = alle Spannglieder im Stab

    constructor(lf: number, sigmaV: number, spannglied = '') {
        super(lf, 3)
        this.sigmaV = sigmaV
        this.spannglied = spannglied
        this.className = 'TCAD_Vorspannung'
    }

}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Spannschloss extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    ds = 0.0

    constructor(lf: number, ds: number) {
        super(lf, 4)
        this.ds = ds
        this.className = 'TCAD_Spannschloss'
    }

}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Versetzung extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    // Sprung zwischen den Schnittufern an der Stelle xv (ab Beginn des elastischen Stabteils): rechts minus links,
    // positiv in den lokalen Richtungen des Stabes
    xv = 0.0
    du = 0.0      // [mm] längs
    dw = 0.0      // [mm] quer
    dphi = 0.0    // [mrad] Knick

    constructor(lf: number, x: number, du: number, dw: number, dphi: number) {
        super(lf, 6)
        this.xv = x
        this.du = du
        this.dw = dw
        this.dphi = dphi
        this.className = 'TCAD_Versetzung'
    }

}

//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Stabvorverformung extends TCAD_ElLast {
    //―――――――――――――――――――――――――――――――――――――――――

    // eingabeart = 0: w0a, w0m = Stich gegenüber der Sehne, w0e (bisherige Eingabe)
    // eingabeart = 1: w0a, w0m = Ordinate in Stabmitte, w0e (drei Ordinaten)
    eingabeart = 0
    w0a = 0.0
    w0m = 0.0
    w0e = 0.0

    constructor(lf: number, w0a: number, w0m: number, w0e: number, eingabeart = 0) {
        super(lf, 5)
        this.w0a = w0a
        this.w0m = w0m
        this.w0e = w0e
        this.eingabeart = eingabeart
        this.className = 'TCAD_Stabvorverformung'
    }

    // Stich gegenüber der Sehne, unabhängig von der Eingabeart (so rechnet der Kern)
    get_stich() {
        if (this.eingabeart === 1) return this.w0m - (this.w0a + this.w0e) / 2.0
        return this.w0m
    }

}


//―――――――――――――――――――――――――――――――――――――――――――――
export class TCAD_Knotenverformung extends TCAD_Element {
    //―――――――――――――――――――――――――――――――――――――――――

    nodeDisp: CNodeDisp;

    xux: number[] = Array(4).fill(0.0)   // Weltkoordinaten der gezeichneten ux Last
    zux: number[] = Array(4).fill(0.0)
    xuz: number[] = Array(4).fill(0.0)   // Weltkoordinaten der gezeichneten uz Last
    zuz: number[] = Array(4).fill(0.0)
    xphi: number[] = Array(4).fill(0.0)   // Weltkoordinaten des gezeichneten phi Pfeils
    zphi: number[] = Array(4).fill(0.0)

    posX_dispx0 = 0
    posZ_dispx0 = 0
    posX_dispz0 = 0
    posZ_dispz0 = 0
    posX_phi0 = 0
    posZ_phi0 = 0

    constructor(obj: any, index1: number, nodeDisp: CNodeDisp, elTyp: number) {
        super(obj, index1, elTyp);

        this.nodeDisp = nodeDisp
        this.className = 'TCAD_Knotenverformung'
    }


    set_drawLast_ux0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xux[i] = x[i]
            this.zux[i] = z[i]
        }
    }

    get_drawLast_ux0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xux[i]
            z[i] = this.zux[i]
        }
    }

    set_drawLast_uz0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xuz[i] = x[i]
            this.zuz[i] = z[i]
        }
    }

    get_drawLast_uz0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xuz[i]
            z[i] = this.zuz[i]
        }
    }

    set_drawLast_phi0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            this.xphi[i] = x[i]
            this.zphi[i] = z[i]
        }
    }

    get_drawLast_phi0(x: number[], z: number[]) {
        for (let i = 0; i < 4; i++) {
            x[i] = this.xphi[i]
            z[i] = this.zphi[i]
        }
    }

    zero_drawLasten() {
        this.xux.fill(0.0)
        this.zux.fill(0.0)
        this.xuz.fill(0.0)
        this.zuz.fill(0.0)
        this.xphi.fill(0.0)
        this.zphi.fill(0.0)
    }
}


// //―――――――――――――――――――――――――――――――――――――――――――――
//     //―――――――――――――――――――――――――――――――――――――――――
