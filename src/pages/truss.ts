import { msg } from '@lit/localize';
import { CElement } from "./element"
import { e_faktor, kriechzahl, schwindmass } from "./kriechen_ec2"

import {
    lagerkraft, kombiTabelle, incr_neq, neq, u_lf, u0_komb, eigenform_container_u, maxValue_komb, maxValue_lf, eigenform_dyn, stabvorverformung_komb, R_internal, U_total
} from "./rechnen_system"
import { nelTeilungen } from "./rechnen_optionen"
import { THIIO_flag, stadyn, matprop_flag } from "./rechnen_optionen"
import { node, element, eload, neloads, ntotalEloads, nlastfaelle, nkombinationen, nstabvorverfomungen, stabvorverformung } from "./rechnen_zustand"

//import { BubbleSort } from "./lib"

export class CTruss extends CElement {

    neqe = 4

    neqeG = 4

    stabtyp = 1   //  = zug + Druck, 2 = nur Zug, 3 = nur Druck

    ielem = -1
    nknoten = 2
    isActive = true

    e_tang = 0.0
    is_plastic = false

    emodul = 0.0
    gmodul = 0.0
    querdehnzahl = 0.0
    schubfaktor = 0.0
    wichte = 0.0
    stabgewicht = 0.0   // Area * Wichte
    ks = 0.0
    Iy = 0.0
    area = 0.0
    zso = 0.0
    alphaT = 0.0
    h = 0.0
    psi = 0.0
    eta = 0.0
    nod1 = -1
    nod2 = -1
    nod = [0, 0]
    x1 = 0.0
    x2 = 0.0
    z1 = 0.0
    z2 = 0.0
    sl = 0.0
    dx = 0.0
    dz = 0.0
    normalkraft = 0.0
    lm: number[] = Array(4).fill(-2)
    // Bauzustände (Stufe 6a): Verschiebungen beim Einbau, Versatz der Stabenden (Lage beim Einbau)
    u_akt: number[] = [0.0, 0.0, 0.0, 0.0]
    bau_verschoben = false
    bau_akt_komb: (number[] | null)[] = []      // je Kombination: Verschiebung beim Einbau (lokal u1, w1, u2, w2) oder null
    bau_versatz: number[] = [0.0, 0.0, 0.0, 0.0]
    //gelenk: number[] = [0, 0, 0, 0, 0, 0]
    nGelenke = 0
    cosinus = 0.0
    sinus = 0.0
    alpha = 0.0
    //estiff: number[][] = []
    estiff_sig: number[][] = []
    estiff_sig_global: number[][] = []
    estm: number[][] = []
    estmL2: number[][] = []       // lokale Elementsteifigkeitsmatrix incl. TH.II.O., für Lastvektor von Knotenverformungen
    ksig: number[][] = []
    //trans: number[][] = []
    emass: number[][] = []
    mue = 0.0                     // Dichte * Area für Dynamik Massenmatrix
    mass_gesamt = 0.0             // Gesamtmasse des Elementes
    mue_last = 0.0                // Massenbelegung aus Lasten in t/m (Stufe 7, lastmassen.ts), nicht in mass_gesamt

    /** Massenbelegung aus Lasten setzen und die lokale Massenmatrix neu aufstellen (nur bei Dynamik) */
    set_lastmasse(mue_last: number) {
        if (mue_last === this.mue_last || !this.emass.length) return
        this.mue_last = mue_last
        this.berechneLokaleElementmassenmatrix()
    }

    transU: number[][] = []       // Transformation von global nach lokal
    //transF: number[][] = []       // Transformation von lokal nach global = transU ^T

    estiffG: number[][] = []      // globale Elementsteigkeitsmatrix mit Berücksichtigung der Gelenke
    emassG: number[][] = []      // globale Elementmassenmatrix mit Berücksichtigung der Gelenke


    u: number[] = Array(4)        // Verformungen global
    edispL: number[] = Array(4)    // Verformungen lokal
    edisp0: number[] = Array(4).fill(0.0)   // Vorverformungen
    F: number[] = Array(4)        // Stabendgrößen nach WGV im globalen Koordinatensystem
    FL: number[] = Array(4)        // Stabendgrößen nach KGV im lokalen Koordinatensystem
    Fe: number[] = Array(4)       // Vorverformungen aus Schiefstellung 1. Eigenform
    FeVor: number[] = Array(4)    // Vorverformungen aus Stabschiefstellung

    N_ = [] as number[][]          // Schnittgrößen entlang Stab, lokal
    V_ = [] as number[][]
    M_ = [] as number[][]
    u_ = [] as number[][]          // Verformungen entlang Stab, lokale Richtung
    w_ = [] as number[][]
    phi_ = [] as number[][]

    N_komb = [] as number[][]         // Schnittgrößen entlang Stab, lokal, aus Kombinationen
    V_komb = [] as number[][]
    M_komb = [] as number[][]
    u_komb = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    uG_komb = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    w_komb = [] as number[][]
    wG_komb = [] as number[][]
    phi_komb = [] as number[][]

    NL: number = 0.0
    VL: number = 0.0
    ML: number = 0.0
    uL: number = 0.0
    wL: number = 0.0
    phiL: number = 0.0
    NR = 0.0

    nTeilungen = 1;
    x_: number[] = []


    ich_bin(_ielem: number) {
        //console.log("Ich bin ein Truss Element , No ", ielem)
    }


    //---------------------------------------------------------------------------------------------
    wirkt_linear(): boolean {        // „nur Zug“ / „nur Druck“ fällt aus
        return !(matprop_flag > 0 && this.stabtyp > 1)
    }

    reset_element(): void {   // zu Beginn jeder Kombination aufrufen

        this.normalkraft = 0.0

        this.e_tang = this.emodul
        this.is_plastic = false
    }

    //---------------------------------------------------------------------------------------------
    setQuerschnittsdaten(emodul: number, Iy: number, area: number, wichte: number, ks: number, querdehnzahl: number, schubfaktor: number,
        height: number, zso: number, alphaT: number) {

        this.emodul = emodul
        this.e_tang = emodul
        this.Iy = Iy
        this.area = area
        this.wichte = wichte
        this.ks = ks
        this.querdehnzahl = querdehnzahl
        this.schubfaktor = schubfaktor
        this.h = height
        this.zso = zso
        this.alphaT = alphaT
    }

    //---------------------------------------------------------------------------------------------
    initialisiereElementdaten(ielem: number) {

        let x1, x2, z1, z2

        let n: number

        this.ielem = ielem

        if (THIIO_flag === 0) n = nlastfaelle;
        else n = nkombinationen;

        this.isActive = element[ielem].isActive
        if (!this.isActive) return;

        this.nod1 = element[ielem].nod[0];
        this.nod2 = element[ielem].nod[1];
        this.nod[0] = this.nod1
        this.nod[1] = this.nod2

        this.x1 = x1 = node[this.nod1].x;
        this.x2 = x2 = node[this.nod2].x;
        this.z1 = z1 = node[this.nod1].z;
        this.z2 = z2 = node[this.nod2].z;


        this.dx = x2 - x1;
        this.dz = z2 - z1;
        this.sl = Math.sqrt(this.dx * this.dx + this.dz * this.dz);      // elastische Stablänge

        if (this.sl < 1e-12) {
            alert(msg('Länge von Element')+" " + String(ielem + 1) + " "+msg('ist null'))
            return;
        }


        this.cosinus = this.dx / this.sl
        this.sinus = this.dz / this.sl

        this.alpha = Math.atan2(this.dz, this.dx) // *180.0/Math.PI
        console.log("sl = ", ielem, this.sl, this.alpha)

        this.normalkraft = 0.0

        this.lm[0] = node[this.nod1].L[0];
        this.lm[1] = node[this.nod1].L[1];
        this.lm[2] = node[this.nod2].L[0];
        this.lm[3] = node[this.nod2].L[1];

        this.nGelenke = 0


        console.log("neqeG ", this.neqeG)
        console.log("lm() von Element ", ielem, this.lm)

        this.estm = Array.from(Array(4), () => new Array(4));
        this.estmL2 = Array.from(Array(4), () => new Array(4));
        this.ksig = Array.from(Array(4), () => new Array(4));
        this.estiff_sig = Array.from(Array(4), () => new Array(4));

        this.transU = Array.from(Array(4), () => new Array(4).fill(0.0));

        this.estiffG = Array.from(Array(4), () => new Array(4));

        if (stadyn > 0) {
            this.emass = Array.from(Array(4), () => new Array(4));
            this.emassG = Array.from(Array(4), () => new Array(4));
            this.mue = this.wichte * this.area / 10   // in Tonnen/m
            //console.log("wichte", this.wichte)
            this.mass_gesamt = this.mue * this.sl
        }

        this.transformation_aufstellen()
        this.bau_versatz = [0.0, 0.0, 0.0, 0.0]

        this.nTeilungen = nelTeilungen    // übernahme der Voreinstellung

        this.x_ = Array(this.nTeilungen + 1)

        const delta_x = this.sl / this.nTeilungen                    //erstmal normal mit nTeilungen Stab teilen
        let xx = 0.0
        let j = 1
        for (let i = 0; i <= this.nTeilungen; i++) {
            this.x_[i] = xx
            xx = xx + delta_x
        }

        // let sort = 0
        let nelTeilungenNeu = this.nTeilungen + 1
        // for (let ieload = 0; ieload < ntotalEloads; ieload++) {                   //jetzt zusaetzliche Teilungspunkte fuer die jeweilige Einzellast, falls xP in x_ nicht enthalten ist
        //     if (eload[ieload].element === ielem && (eload[ieload].art === 6)) {

        //         if (Math.abs(this.x_[0] - eload[ieload].x) < 0.0000001) continue;  // nichts zu tun wenn Last am Anfang oder Ende des Stabs angreift
        //         if (Math.abs(this.x_[this.nTeilungen] - eload[ieload].x) < 0.0000001) continue;

        //         let nn = 0
        //         for (j = 0; j < nelTeilungenNeu; j++) {     // bei erster und letzter Stelle braucht nichts eingefügt zu werden
        //             if (Math.abs(this.x_[j] - eload[ieload].x) < 0.0000001) { //xP schon in x_ enthalten, also xP nur 1mal hinzufuegen
        //                 nn = 1
        //             }
        //         }

        //         if (nn === 1) {
        //             for (j = this.nTeilungen; j < nelTeilungenNeu; j++) {
        //                 if (Math.abs(this.x_[j] - eload[ieload].x) < 0.0000001) { //xP schon 2mal in x_ enthalten
        //                     nn = 0
        //                 }
        //             }
        //             if (nn === 1) {
        //                 nelTeilungenNeu++;
        //                 this.x_.push(eload[ieload].x)
        //                 sort = 1
        //             }
        //         }
        //         else if (nn === 0) {                   //xP war nicht enthalten,deshalb jetzt xP 2mal zu x_ dazu fuegen
        //             nn = 2
        //             nelTeilungenNeu += 2
        //             this.x_.push(eload[ieload].x)
        //             this.x_.push(eload[ieload].x)
        //             sort = 1
        //         }

        //     }
        // }
        // console.log("vor BUBBLESORT", this.x_)

        // if (sort > 0) BubbleSort(this.x_);

        // console.log("nach BUBBLESORT", this.x_)

        this.nTeilungen = nelTeilungenNeu

        if (THIIO_flag === 0) {
            this.N_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.V_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.M_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.u_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.w_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.phi_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
        }

        if (nkombinationen > 0) {
            this.N_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.V_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.M_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.u_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.uG_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.w_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.wG_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.phi_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
        }

        this.berechneLokaleElementsteifigkeitmatrix()

        // Eigengewicht
        this.stabgewicht = this.area * this.wichte
        eload[ielem].pL = this.stabgewicht
        eload[ielem].pR = this.stabgewicht

        if (stadyn > 0) this.berechneLokaleElementmassenmatrix();
    }




    //---------------------------------------------------------------------------------------------
    transformation_aufstellen() {
        let cophi = node[this.nod1].co
        let siphi = node[this.nod1].si

        const t00 = this.cosinus * cophi - this.sinus * siphi
        const t01 = this.sinus * cophi + this.cosinus * siphi

        this.transU[0][0] = t00
        this.transU[0][1] = t01
        this.transU[1][0] = -t01
        this.transU[1][1] = t00

        cophi = node[this.nod2].co
        siphi = node[this.nod2].si

        const t22 = this.cosinus * cophi - this.sinus * siphi
        const t23 = this.sinus * cophi + this.cosinus * siphi

        this.transU[2][2] = t22
        this.transU[2][3] = t23
        this.transU[3][2] = -t23
        this.transU[3][3] = t22
    }

    //---------------------------------------------------------------------------------------------
    // Bauzustände (Stufe 6a): Einbau spannungslos zwischen die Knoten in ihrer Lage beim Einbau
    // (lage = globale Verschiebungen [u1, w1, u2, w2] der Stabenden gegenüber der Sollgeometrie; der Versatz
    // gegenüber den Knoten erzeugt beim gelenkig angeschlossenen Fachwerkstab kein Moment und entfällt)
    einbauen(u: number[], lage: number[], _versatz: number[]) {
        this.geometrie_setzen(lage)
        for (let j = 0; j < this.neqeG; j++) {
            const ieq = this.lm[j]
            this.u_akt[j] = ieq >= 0 ? u[ieq] : 0.0
        }
        this.bau_verschoben = this.u_akt.some((v) => v !== 0.0)
        this.normalkraft = 0.0
        this.e_tang = this.emodul
        this.is_plastic = false
    }

    //---------------------------------------------------------------------------------------------
    // Kriechen und Schwinden (Stufe 6b) im Fachwerkstab (nur Zug und Druck): wie im Biegestab, aber nur die
    // Normalkraft (Mittel aus Anfang und Ende) und eine gleichmäßige Vordehnung kr_eps
    kr_T_ein = 0.0
    kr_eps = 0.0
    kr_sek = 0.0
    kr_et = 0.0
    kr_hist: { tau: number, dN: number, last: boolean }[] = []
    kr_phih = 0.0
    kr_tau_mitte = 0.0
    kr_N = 0.0
    kr_Nn = 0.0
    kr_schwind_vor = false

    kr_aktiv(): boolean {
        return this.stabtyp === 1 && !!this.kr_beton && (this.kr_beton.kriechen || this.kr_beton.schwinden)
    }
    private kr_alter(T: number): number {
        return this.kr_beton!.alter_einbau + T - this.kr_T_ein
    }
    private kr_EA(): number { return this.emodul * this.area }
    private kr_normalkraft(): number { return 0.5 * (this.FL[0] + this.FL[2]) }
    kr_anfang(T_ein: number) {
        this.kr_T_ein = T_ein
        this.kr_eps = 0.0; this.kr_sek = 0.0; this.kr_et = 0.0; this.kr_N = 0.0; this.kr_Nn = 0.0
        this.kr_hist = []
        this.kr_phih = 0.0
        this.kr_schwind_vor = !!this.kr_beton?.schwinden_vor_einbau
    }
    kr_et_korrektur(T: number, _ikomb: number): number {
        if (!this.kr_aktiv() || !this.kr_beton!.e_t) return 0.0
        const f = 1.0 / e_faktor(this.kr_alter(T), this.kr_beton!) - 1.0
        const ziel = f * (this.kr_normalkraft() - this.kr_sek) / this.kr_EA()
        const d = ziel - this.kr_et
        this.kr_eps += d
        this.kr_et = ziel
        return ziel !== 0.0 ? Math.abs(d / ziel) : 0.0
    }
    kr_merken(T: number, _ikomb: number) {
        if (!this.kr_aktiv()) return
        const N = this.kr_normalkraft()
        const dN = N - this.kr_sek
        this.kr_sek = N
        this.kr_et = 0.0
        if (this.kr_beton!.kriechen && dN !== 0.0) this.kr_hist.push({ tau: this.kr_alter(T), dN, last: true })
    }
    kr_dphi(T0: number, T1: number): number {
        if (!this.kr_aktiv()) return 0.0
        const b = this.kr_beton!, a0 = this.kr_alter(T0), a1 = this.kr_alter(T1)
        if (a1 > 1.5 * a0) return Infinity
        if (!b.kriechen) return 0.0
        let d = 0.0
        for (const h of this.kr_hist) if (h.last) d = Math.max(d, kriechzahl(a1, h.tau, b, this.kr_h0) - kriechzahl(a0, h.tau, b, this.kr_h0))
        return d / 1.05
    }
    // Kriechen bis t = ∞: was ab T noch aussteht – größter Zuwachs der Kriechzahl der Spannungen aus Lasten und
    // Systemänderungen bis t = ∞ bzw. relativer Rest des Schwindmaßes
    kr_rest(T: number): number {
        if (!this.kr_aktiv()) return 0.0
        const b = this.kr_beton!, a = this.kr_alter(T)
        let d = 0.0
        if (b.kriechen) for (const h of this.kr_hist) if (h.last) d = Math.max(d, (kriechzahl(Infinity, h.tau, b, this.kr_h0) - kriechzahl(a, h.tau, b, this.kr_h0)) / 1.05)
        if (b.schwinden) {
            const e = schwindmass(Infinity, b, this.kr_h0)
            if (e !== 0.0) d = Math.max(d, Math.abs((e - schwindmass(a, b, this.kr_h0)) / e))
        }
        return d
    }
    kr_schritt(T0: number, T1: number) {
        if (!this.kr_aktiv()) return
        const b = this.kr_beton!, a0 = this.kr_alter(T0), a1 = this.kr_alter(T1)
        this.kr_phih = 0.0
        if (b.kriechen) {
            for (const h of this.kr_hist) {
                this.kr_eps += (kriechzahl(a1, h.tau, b, this.kr_h0) - kriechzahl(a0, h.tau, b, this.kr_h0)) / 1.05 * h.dN / this.kr_EA()
            }
            this.kr_tau_mitte = Math.sqrt(a0 * a1)
            this.kr_phih = kriechzahl(a1, this.kr_tau_mitte, b, this.kr_h0) / 1.05
        }
        if (b.e_t) this.kr_phih += 1.0 / e_faktor(Math.sqrt(a0 * a1), b) - 1.0
        if (b.schwinden) {
            this.kr_eps += schwindmass(a1, b, this.kr_h0) - (this.kr_schwind_vor ? 0.0 : schwindmass(a0, b, this.kr_h0))
            this.kr_schwind_vor = false
        }
        this.kr_Nn = this.kr_N
    }
    kr_bestaetigen() {
        if (!this.kr_aktiv() || this.kr_phih === 0.0) return
        const dN = this.kr_N - this.kr_Nn
        this.kr_eps += this.kr_phih * dN / this.kr_EA()
        if (this.kr_beton!.kriechen) this.kr_hist.push({ tau: this.kr_tau_mitte, dN, last: false })
        this.kr_sek += dN
        this.kr_phih = 0.0
    }

    bau_zuruecksetzen() {
        if (this.bau_versatz.some((v) => v !== 0.0)) this.geometrie_setzen([0.0, 0.0, 0.0, 0.0])
        if (this.bau_verschoben) { this.u_akt.fill(0.0); this.bau_verschoben = false }
    }

    private geometrie_setzen(versatz: number[]) {
        if (versatz.every((v, i) => v === this.bau_versatz[i])) return
        this.bau_versatz = versatz.slice()
        this.x1 = node[this.nod1].x + versatz[0]; this.z1 = node[this.nod1].z + versatz[1]
        this.x2 = node[this.nod2].x + versatz[2]; this.z2 = node[this.nod2].z + versatz[3]
        this.dx = this.x2 - this.x1
        this.dz = this.z2 - this.z1
        const sl_alt = this.sl
        this.sl = Math.sqrt(this.dx * this.dx + this.dz * this.dz)
        this.cosinus = this.dx / this.sl
        this.sinus = this.dz / this.sl
        this.alpha = Math.atan2(this.dz, this.dx)
        this.transformation_aufstellen()
        if (sl_alt > 0.0) for (let i = 0; i < this.x_.length; i++) this.x_[i] *= this.sl / sl_alt
        this.berechneLokaleElementsteifigkeitmatrix()
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element === this.ielem && eload[ieload].art !== 8) this.berechneElementlasten(ieload)
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {

        const sl = this.sl

        let EAL = this.e_tang * this.area / sl / (1.0 + this.kr_phih)     // Kriechen im Zeitschritt: effektiver Modul

        this.estm[0][0] = EAL
        this.estm[0][1] = 0.0
        this.estm[0][2] = -EAL
        this.estm[0][3] = 0.0

        this.estm[1][0] = 0.0
        this.estm[1][1] = 0.0
        this.estm[1][2] = 0.0
        this.estm[1][3] = 0.0

        this.estm[2][0] = -EAL
        this.estm[2][1] = 0.0
        this.estm[2][2] = EAL
        this.estm[2][3] = 0.0

        this.estm[3][0] = 0.0
        this.estm[3][1] = 0.0
        this.estm[3][2] = 0.0
        this.estm[3][3] = 0.0


        EAL = 1.0 / sl

        this.ksig[0][0] = 0.0
        this.ksig[0][1] = 0.0
        this.ksig[0][2] = 0.0
        this.ksig[0][3] = 0.0

        this.ksig[1][0] = 0.0
        this.ksig[1][1] = EAL
        this.ksig[1][2] = 0.0
        this.ksig[1][3] = -EAL

        this.ksig[2][0] = 0.0
        this.ksig[2][1] = 0.0
        this.ksig[2][2] = 0.0
        this.ksig[2][3] = 0.0

        this.ksig[3][0] = 0.0
        this.ksig[3][1] = -EAL
        this.ksig[3][2] = 0.0
        this.ksig[3][3] = EAL

    }


    //---------------------------------------------------------------------------------------------
    berechneLokaleElementmassenmatrix() {

        let EAL = (this.mue + this.mue_last) * this.sl / 6
        //console.log("EAL", EAL, this.mue)

        this.emass[0][0] = 2 * EAL
        this.emass[0][1] = 0.0
        this.emass[0][2] = EAL
        this.emass[0][3] = 0.0

        this.emass[1][0] = 0.0
        this.emass[1][1] = 2 * EAL
        this.emass[1][2] = 0.0
        this.emass[1][3] = EAL

        this.emass[2][0] = EAL
        this.emass[2][1] = 0.0
        this.emass[2][2] = 2 * EAL
        this.emass[2][3] = 0.0

        this.emass[3][0] = 0.0
        this.emass[3][1] = EAL
        this.emass[3][2] = 0.0
        this.emass[3][3] = 2 * EAL


        for (let j = 0; j < 4; j++) {
            console.log("this.emass", this.emass[j])
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix(theorie: number) {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(4), () => new Array(this.neqeG));

        //console.log("berechneElementsteifigkeitsmatrix", theorie, this.normalkraft)

        this.berechneLokaleElementsteifigkeitmatrix()

        if (theorie === 0) {

            for (j = 0; j < 4; j++) {
                for (k = 0; k < this.neqeG; k++) {
                    sum = 0.0
                    for (let l = 0; l < 4; l++) {
                        sum = sum + this.estm[j][l] * this.transU[l][k]

                    }
                    help[j][k] = sum
                }
            }

            // let EAL = this.emodul * this.area / this.sl
            // const sico = EAL * this.sinus * this.cosinus
            // const co2 = EAL * this.cosinus * this.cosinus
            // const si2 = EAL * this.sinus * this.sinus

            // this.estiffG[0][0] = co2
            // this.estiffG[0][1] = sico
            // this.estiffG[0][2] = -co2
            // this.estiffG[0][3] = -sico
            // this.estiffG[1][0] = sico
            // this.estiffG[1][1] = si2
            // this.estiffG[1][2] = -sico
            // this.estiffG[1][3] = -si2
            // this.estiffG[2][0] = -co2
            // this.estiffG[2][1] = -sico
            // this.estiffG[2][2] = co2
            // this.estiffG[2][3] = sico
            // this.estiffG[3][0] = -sico
            // this.estiffG[3][1] = -si2
            // this.estiffG[3][2] = sico
            // this.estiffG[3][3] = si2

            for (j = 0; j < 4; j++) {
                for (k = 0; k < 4; k++) {
                    this.estmL2[j][k] = this.estm[j][k]
                }
            }

        } else {

            for (j = 0; j < 4; j++) {
                for (k = 0; k < 4; k++) {
                    this.estmL2[j][k] = this.estm[j][k] + this.normalkraft * this.ksig[j][k]
                }
            }

            for (j = 0; j < 4; j++) {
                for (k = 0; k < 4; k++) {
                    sum = 0.0
                    for (let l = 0; l < 4; l++) {
                        // sum = sum + this.estmL2[j][l] * this.trans[l][k]
                        sum = sum + this.estmL2[j][l] * this.transU[l][k]
                    }
                    help[j][k] = sum
                }
            }

        }

        for (j = 0; j < 4; j++) {
            for (k = 0; k < 4; k++) {
                sum = 0.0
                for (let l = 0; l < 4; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]
                }
                this.estiffG[j][k] = sum
            }
        }

        // for (j = 0; j < 4; j++) {
        //     console.log("this.estiffG", this.estiffG[j])
        // }
    }

    //---------------------------------------------------------------------------------------------
    addiereElementsteifigkeitmatrix(stiff: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < 4; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < 4; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        // stiff[lmi][lmj] = stiff[lmi][lmj] + this.estiff[i][j];
                        stiff[lmi][lmj] = stiff[lmi][lmj] + this.estiffG[i][j];
                    }
                }
            }
        }

    }


    //---------------------------------------------------------------------------------------------
    berechneElementmassenmatrix() {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(4), () => new Array(4));

        //console.log("berechneElementmassenmatrix")


        for (j = 0; j < 4; j++) {
            for (k = 0; k < 4; k++) {
                sum = 0.0
                for (let l = 0; l < 4; l++) {
                    sum = sum + this.emass[j][l] * this.transU[l][k]

                }
                help[j][k] = sum
            }
        }


        for (j = 0; j < 4; j++) {
            for (k = 0; k < 4; k++) {
                sum = 0.0
                for (let l = 0; l < 4; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]
                }
                this.emassG[j][k] = sum
            }
        }

        // for (j = 0; j < 4; j++) {
        //     console.log("this.emassG", this.emassG[j])
        // }
    }


    //---------------------------------------------------------------------------------------------
    addiereElementmassmatrix(mass: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < 4; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < 4; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        mass[lmi][lmj] = mass[lmi][lmj] + this.emassG[i][j];
                    }
                }
            }
        }

    }

    //---------------------------------------------------------------------------------------------
    // Bodenbewegung: M_e r_e auf die freien Gleichungen addieren. r_e = Starrkörperverschiebung (ux, uz) global:
    // Knoten in ihren (gedrehten) Richtungen, keine Verdrehungen.
    // Die Zeilen der gehaltenen Freiheitsgrade fallen weg, ihre Spalten wirken mit (Kopplung M_fs 1).
    // Rückgabe r_e^T M_e r_e = Masse des Elements in dieser Richtung.
    addiere_masse_starrkoerper(ux: number, uz: number, b: number[]): number {
        if (!this.emassG.length) return 0.0
        const r = new Array(this.neqeG).fill(0.0)
        const kn = [node[this.nod1], node[this.nod2]]
        for (let k = 0; k < 2; k++) {
            r[2 * k] = kn[k].co * ux - kn[k].si * uz
            r[2 * k + 1] = kn[k].si * ux + kn[k].co * uz
        }
        let masse = 0.0
        for (let j = 0; j < this.neqeG; j++) {
            let s = 0.0
            for (let k = 0; k < this.neqeG; k++) s += this.emassG[j][k] * r[k]
            masse += r[j] * s
            const ieq = this.lm[j]
            if (ieq >= 0) b[ieq] += s
        }
        return masse
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix_Ksig() {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(4), () => new Array(4));

        for (j = 0; j < 4; j++) {
            for (k = 0; k < 4; k++) {
                sum = 0.0
                for (let l = 0; l < 4; l++) {
                    sum = sum + this.ksig[j][l] * this.transU[l][k]
                }
                help[j][k] = sum
            }
        }


        for (j = 0; j < 4; j++) {
            for (k = 0; k < 4; k++) {
                sum = 0.0
                for (let l = 0; l < 4; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]
                    // sum = sum + this.transF[j][l] * help[l][k]
                }
                this.estiff_sig[j][k] = -sum * this.normalkraft
            }
        }
        //console.log("NORMALKRAFT", this.normalkraft)
    }

    //---------------------------------------------------------------------------------------------
    addiereElementsteifigkeitmatrix_ksig(stiff: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < this.neqeG; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < this.neqeG; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        stiff[lmi][lmj] = stiff[lmi][lmj] + this.estiff_sig[i][j];
                    }
                }
            }
        }

    }

    //---------------------------------------------------------------------------------------------
    berechneInterneKraefte(ielem: number, iLastf: number, iter: number, u: number[], nur_steifigkeit = false) {

        //console.log("Berechne Interne Kräfte    T R U S S ")

        let ieq: number, i: number, j: number, k: number
        let sum: number
        let Fi = Array(4).fill(0)
        let U0 = Array(4).fill(0.0)

        for (j = 0; j < this.neqeG; j++) {                           // Stabverformungen
            ieq = this.lm[j]
            if (ieq === -1) {
                this.u[j] = 0
            } else {
                const akt = this.bau_verschoben ? this.u_akt[j] : 0.0      // Bauzustände: ab Einbau
                this.u[j] = u[ieq] - akt
                if (matprop_flag > 0) U0[j] = U_total[ieq] - akt
            }
        }

        //console.log("this.u[]", ielem, iter, this.neqeG, this.u, U0)

        for (j = 0; j < this.neqeG; j++) {
            sum = 0.0
            for (k = 0; k < this.neqeG; k++) {
                sum += this.estiffG[j][k] * this.u[k]
            }
            this.F[j] = Fi[j] = sum
        }

        // Kriechen und Schwinden: N = (EA (ε - ε0) + φ_h N_n)/(1 + φ_h), EA ε/(1 + φ_h) steckt schon in estiffG
        if (this.kr_aktiv() && !nur_steifigkeit && !(THIIO_flag === 0 && matprop_flag === 0)) {
            const km = 1.0 / (1.0 + this.kr_phih)
            const zus = (-this.kr_EA() * this.kr_eps + this.kr_phih * this.kr_Nn) * km
            const rL = [-zus, 0.0, zus, 0.0]
            for (j = 0; j < this.neqeG; j++) {
                sum = 0.0
                for (i = 0; i < 4; i++) sum += this.transU[i][j] * rL[i]
                this.F[j] += sum; Fi[j] += sum
            }
        }

        //console.log("this.F[]", this.F)

        // internen Kraftvektor berechnen für Iterationen

        if (this.stabtyp === 1) {
            for (j = 0; j < this.neqeG; j++) {
                ieq = this.lm[j]
                if (ieq >= 0) {
                    R_internal[ieq] += this.F[j]
                }
            }
        }

        // normale Elementlasten hinzufügen

        let u_0 = 0.0  // Vorspannung oder Spannschloss

        if (nur_steifigkeit) {
            // nur K·u (Formen im Zeitverlauf)
        } else if (THIIO_flag === 0 && matprop_flag === 0) {

            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastf)) {
                    //if (eload[ieload].art !== 8) {
                    for (i = 0; i < this.neqeG; i++) {
                        this.F[i] = this.F[i] + eload[ieload].el_r[i]
                    }
                    //}
                }
            }
        }
        else if (THIIO_flag === 1 || matprop_flag > 0) { // ikomb=iLastf

            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element === ielem) {
                    if (!this.is_plastic) {
                        const index = eload[ieload].lf - 1

                        if (kombiTabelle[iLastf - 1][index] !== 0.0) {

                            u_0 += eload[ieload].u0 * kombiTabelle[iLastf - 1][index]

                            for (i = 0; i < this.neqeG; i++) {
                                this.F[i] = this.F[i] + eload[ieload].el_r[i] * kombiTabelle[iLastf - 1][index]
                            }
                        }
                    }
                }
            }

            if (iter > 0) {
                for (i = 0; i < this.neqeG; i++) {                            // Schiefstellung
                    this.F[i] = this.F[i] + this.Fe[i]
                }
            }

        }


        //console.log("element F global ", this.F)

        // TODO ?? Bei gedrehten Lagern erst ins x,z Koordinatensystem zurückdrehen, siehe Excel ab Zeile 434

        for (i = 0; i < 4; i++) {
            sum = 0.0
            for (j = 0; j < this.neqe; j++) {
                sum += this.transU[i][j] * this.F[j]
            }
            this.FL[i] = sum
        }


        for (i = 0; i < 2; i++) this.FL[i] = -this.FL[i];  // Linke Seite Vorzeichen nach KGV
        if (this.kr_aktiv() && !nur_steifigkeit) this.kr_N = this.kr_normalkraft()


        //console.log('lokale Schnittgrößen, Element', (ielem + 1), this.FL)

        if (THIIO_flag === 0) {
            this.normalkraft = 0.0
        } else {
            this.normalkraft = this.FL[0]
            if (this.normalkraft > 0.0) this.normalkraft = 0.0           // keine Zugversteifung
        }


        //console.log("N O R M A L K R A F T von Element ", ielem, " = ", this.normalkraft)

        for (i = 0; i < 4; i++) { // Verformungen lokal
            sum = 0.0
            for (j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * this.u[j]
            }
            this.edispL[i] = sum
        }

        //console.log("TRUSS", matprop_flag, this.stabtyp, this.FL)
        if (matprop_flag > 0 && this.stabtyp > 1) {    // nichtlinear

            let u0 = Array(4);
            for (i = 0; i < 4; i++) { // Verformungen lokal
                sum = 0.0
                for (j = 0; j < 4; j++) {
                    sum += this.transU[i][j] * U0[j]
                }
                u0[i] = sum
            }

            let du = u0[2] - u0[0] + u_0;
            console.log("in nur", ielem, iter, ' du= ', (u0[2] - u0[0]) * 1000, -u_0 * 1000)

            if (this.stabtyp === 2) {   // nur Zug
                //console.log("in nur Zugstab", ielem, iter, du*1000, this.FL[0], this.FL[2], this.edispL)
                if (du < 0.0) {
                    this.stabendkraefte_ausgefallen(kombiTabelle[iLastf - 1])
                    this.e_tang = 0.0
                    this.is_plastic = true
                    this.normalkraft = 0.0
                } else {
                    this.is_plastic = false
                    this.e_tang = this.emodul

                    for (j = 0; j < 4; j++) {
                        ieq = this.lm[j]
                        if (ieq >= 0) {
                            R_internal[ieq] += Fi[j]
                        }
                    }
                }
            }

            if (this.stabtyp === 3) {   // nur Druck
                //console.log("in nur Druckstab", ielem, iter, du*1000, this.FL[0], this.FL[2], this.edispL)
                if (du > 0.0) {
                    this.stabendkraefte_ausgefallen(kombiTabelle[iLastf - 1])
                    this.e_tang = 0.0
                    this.is_plastic = true
                    this.normalkraft = 0.0
                } else {
                    this.is_plastic = false
                    this.e_tang = this.emodul

                    for (j = 0; j < 4; j++) {
                        ieq = this.lm[j]
                        if (ieq >= 0) {
                            R_internal[ieq] += Fi[j]
                        }
                    }
                }
            }
        }

        this.NL = this.FL[0]                               // Verformungen, Schnittgrößen am Stabanfang für Zustandslinien
        this.VL = this.FL[1]
        this.ML = 0.0
        this.uL = this.edispL[0]
        this.wL = this.edispL[1]
        this.phiL = (this.edispL[3] - this.edispL[1]) / this.sl   // Stabdrehung
        this.NR = this.FL[0]

        //this.FL[1] = this.FL[1] - this.normalkraft * this.phiL

        //console.log("--- Bemessungsquerkraft",(ielem+1),this.VL,this.FL[0] * this.phiL, this.phiL)
        return this.FL;
    }

    //---------------------------------------------------------------------------------------------
    lasten_ausgefallen(faktoren: number[]): number[] {
        //-----------------------------------------------------------------------------------------
        // Ersatzlasten eines ausgefallenen FW-Stabes „nur Zug“ bzw. „nur Druck“ (global, wie el_r mit den Faktoren
        // der Kombination). Streckenlasten (art 0 bis 4) bleiben im System: der Queranteil geht wie beim
        // Einfeldträger an beide Knoten, der Längsanteil ganz an den Knoten, an dem der Stab hängt (nur Zug, N >= 0)
        // bzw. steht (nur Druck, N <= 0). Temperatur, Vorspannung, Spannschloss und vorgegebene Knotenverformungen
        // erzeugen nur Normalkraft und entfallen.
        const re = [0.0, 0.0, 0.0, 0.0]
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== this.ielem || eload[ieload].art > 4) continue
            const f = faktoren[eload[ieload].lf - 1] ?? 0.0
            if (f === 0.0) continue
            for (let i = 0; i < 4; i++) re[i] += eload[ieload].re[i] * f
        }
        const S = re[0] + re[2]            // = - Summe der Längslast (re sind Festeinspannkräfte)
        const an_a = (this.stabtyp === 2) === (S < 0.0)      // nur Zug, Last Richtung e: am Anfang aufgehängt
        re[0] = an_a ? S : 0.0
        re[2] = an_a ? 0.0 : S
        const r = [0.0, 0.0, 0.0, 0.0]
        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 4; k++) sum += this.transU[k][j] * re[k]
            r[j] = sum
        }
        return r
    }

    //---------------------------------------------------------------------------------------------
    stabendkraefte_ausgefallen(faktoren: number[]) {
        //-----------------------------------------------------------------------------------------
        // Stabendkräfte eines ausgefallenen FW-Stabes: nur aus den Ersatzlasten, keine Steifigkeit
        const r = this.lasten_ausgefallen(faktoren)
        for (let i = 0; i < 4; i++) this.F[i] = r[i]
        for (let i = 0; i < 4; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqe; j++) sum += this.transU[i][j] * this.F[j]
            this.FL[i] = sum
        }
        for (let i = 0; i < 2; i++) this.FL[i] = -this.FL[i];     // Linke Seite Vorzeichen nach KGV
    }

    //---------------------------------------------------------------------------------------------
    berechneLagerkraefte() {

        let nodi: number

        //console.log("Lagerkräfte d2beam",this.F)

        for (let i = 0; i < 2; i++) {
            nodi = this.nod[i]
            //console.log("nodi", i, nodi)
            lagerkraft[nodi][0] = lagerkraft[nodi][0] - this.F[2 * i]
            lagerkraft[nodi][1] = lagerkraft[nodi][1] - this.F[2 * i + 1]
        }

    }

    //---------------------------------------------------------------------------------------------
    berechneElementlasten(ieload: number) {

        const sl = this.sl
        // const sl2 = sl * sl
        // const sl3 = sl2 * sl

        if (eload[ieload].art === 0) {                          // Trapezstreckenlast senkrecht auf Stab

            console.log("STRECKENLAST SENKRECHT")
            const p1 = -sl * (2.0 * eload[ieload].pL + eload[ieload].pR) / 6.0
            const p2 = -sl * (eload[ieload].pL + 2.0 * eload[ieload].pR) / 6.0

            eload[ieload].re[0] = 0
            eload[ieload].re[2] = 0

            eload[ieload].re[1] = p1 // VL
            eload[ieload].re[3] = p2 // VR

            eload[ieload].re[2] = 0.0
            eload[ieload].re[5] = 0.0

            eload[ieload].C1 = 0.0
            eload[ieload].C2 = 0.0

        }
        else if (eload[ieload].art === 1) {                     // Trapezstreckenlast z-Richtung

            let pL = eload[ieload].pL
            let pR = eload[ieload].pR

            let pzL = this.cosinus * pL                         // Lastanteil senkrecht auf Stab
            let pzR = this.cosinus * pR
            let pxL = this.sinus * pL                           // Lastanteil parallel zum Stab
            let pxR = this.sinus * pR

            eload[ieload].re[0] = -sl * (2.0 * pxL + pxR) / 6
            eload[ieload].re[2] = -sl * (pxL + 2.0 * pxR) / 6

            eload[ieload].re[1] = -sl * (2.0 * pzL + pzR) / 6
            eload[ieload].re[3] = -sl * (pzL + 2.0 * pzR) / 6

            eload[ieload].re[4] = 0.0
            eload[ieload].re[5] = 0.0

            eload[ieload].C1 = 0.0
            eload[ieload].C2 = 0.0

        }
        else if (eload[ieload].art === 2) {                     // Trapezstreckenlast z-Richtung, Projektion

            let pL = eload[ieload].pL * this.dx / this.sl
            let pR = eload[ieload].pR * this.dx / this.sl

            let pzL = this.cosinus * pL                         // Lastanteil senkrecht auf Stab
            let pzR = this.cosinus * pR
            let pxL = this.sinus * pL                           // Lastanteil parallel zum Stab
            let pxR = this.sinus * pR

            eload[ieload].re[0] = -sl * (2.0 * pxL + pxR) / 6
            eload[ieload].re[2] = -sl * (pxL + 2.0 * pxR) / 6

            eload[ieload].re[1] = -sl * (2.0 * pzL + pzR) / 6
            eload[ieload].re[3] = -sl * (pzL + 2.0 * pzR) / 6

            eload[ieload].re[4] = 0.0
            eload[ieload].re[5] = 0.0

            eload[ieload].C1 = 0.0
            eload[ieload].C2 = 0.0

        }
        else if (eload[ieload].art === 3) {                     // Trapezstreckenlast x-Richtung

            let pL = eload[ieload].pL
            let pR = eload[ieload].pR

            let pzL = -this.sinus * pL                          // Lastanteil senkrecht auf Stab
            let pzR = -this.sinus * pR
            let pxL = this.cosinus * pL                         // Lastanteil parallel zum Stab
            let pxR = this.cosinus * pR

            eload[ieload].re[0] = -sl * (2.0 * pxL + pxR) / 6
            eload[ieload].re[2] = -sl * (pxL + 2.0 * pxR) / 6

            eload[ieload].re[1] = -sl * (2.0 * pzL + pzR) / 6
            eload[ieload].re[3] = -sl * (pzL + 2.0 * pzR) / 6

            eload[ieload].re[4] = 0.0
            eload[ieload].re[5] = 0.0

            eload[ieload].C1 = 0.0
            eload[ieload].C2 = 0.0

        }
        else if (eload[ieload].art === 4) {                     // Trapezstreckenlast x-Richtung, Projektion

            let pL = eload[ieload].pL * this.dz / sl
            let pR = eload[ieload].pR * this.dz / sl

            let pzL = -this.sinus * pL                          // Lastanteil senkrecht auf Stab
            let pzR = -this.sinus * pR
            let pxL = this.cosinus * pL                         // Lastanteil parallel zum Stab
            let pxR = this.cosinus * pR

            eload[ieload].re[0] = -sl * (2.0 * pxL + pxR) / 6
            eload[ieload].re[2] = -sl * (pxL + 2.0 * pxR) / 6

            eload[ieload].re[1] = -sl * (2.0 * pzL + pzR) / 6
            eload[ieload].re[3] = -sl * (pzL + 2.0 * pzR) / 6

            eload[ieload].re[4] = 0.0
            eload[ieload].re[5] = 0.0

            eload[ieload].C1 = 0.0
            eload[ieload].C2 = 0.0

        }
        else if (eload[ieload].art === 5) {              // Temperatur

            eload[ieload].kappa_dT = this.alphaT * (eload[ieload].Tu - eload[ieload].To) / this.h
            eload[ieload].eps_Ts = this.alphaT * ((eload[ieload].Tu - eload[ieload].To) * this.zso / this.h + eload[ieload].To)
            console.log("Temperatur", this.alphaT, eload[ieload].Tu, eload[ieload].To, this.h, this.emodul * this.area)

            eload[ieload].re[0] = this.emodul * this.area * eload[ieload].eps_Ts
            eload[ieload].re[2] = -this.emodul * this.area * eload[ieload].eps_Ts

            eload[ieload].re[1] = 0.0
            eload[ieload].re[3] = 0.0

        }

        else if (eload[ieload].art === 8) {              // Knotenverformungen

            if (eload[ieload].node0 === this.nod1) {
                eload[ieload].dispL0[0] = this.transU[0][0] * eload[ieload].dispx0 + this.transU[0][1] * eload[ieload].dispz0
                eload[ieload].dispL0[1] = this.transU[1][0] * eload[ieload].dispx0 + this.transU[1][1] * eload[ieload].dispz0
                eload[ieload].dispL0[2] = 0.0
                eload[ieload].dispL0[3] = 0.0
            } else {
                eload[ieload].dispL0[0] = 0.0
                eload[ieload].dispL0[1] = 0.0
                eload[ieload].dispL0[2] = this.transU[2][2] * eload[ieload].dispx0 + this.transU[2][3] * eload[ieload].dispz0
                eload[ieload].dispL0[3] = this.transU[3][2] * eload[ieload].dispx0 + this.transU[3][3] * eload[ieload].dispz0

            }
            for (let j = 0; j < 4; j++) {
                let sum = 0.0
                for (let k = 0; k < 4; k++) {
                    sum += this.estmL2[j][k] * eload[ieload].dispL0[k]
                }
                eload[ieload].re[j] = sum
            }
            console.log("TRUSS LASTVEKTOR 8 ", ieload, eload[ieload].re)
            console.log("dispL0", eload[ieload].dispL0)
        }

        else if (eload[ieload].art === 9) {              // zentrische Vorspannung

            eload[ieload].re[0] = -this.area * eload[ieload].sigmaV
            eload[ieload].re[2] = this.area * eload[ieload].sigmaV

            eload[ieload].re[1] = 0.0
            eload[ieload].re[3] = 0.0
            eload[ieload].u0 = eload[ieload].sigmaV / this.emodul * sl
        }
        else if (eload[ieload].art === 10) {              // Spannschloss

            eload[ieload].re[0] = -this.emodul * this.area * eload[ieload].delta_s / sl
            eload[ieload].re[2] = this.emodul * this.area * eload[ieload].delta_s / sl

            eload[ieload].re[1] = 0.0
            eload[ieload].re[3] = 0.0
            eload[ieload].u0 = eload[ieload].delta_s
        }


        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 4; k++) {
                // sum += this.transF[j][k] * eload[ieload].re[k]
                sum += this.transU[k][j] * eload[ieload].re[k]
            }
            eload[ieload].el_r[j] = sum
        }

        //console.log("elementload global ", eload[ieload].el_r)

    }

    //---------------------------------------------------------------------------------------------
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {

        let ieq: number, i: number, j: number, k: number
        let sum: number

        let dispG = Array(4), FeL = Array(4)
        let v0 = Array(6).fill(0.0)

        for (j = 0; j < this.neqeG; j++) {                           // Stabverformungen
            ieq = this.lm[j]
            if (ieq === -1) {
                dispG[j] = 0
            } else {
                dispG[j] = u[ieq]
            }
        }

        //console.log("dispG", dispG)

        for (i = 0; i < 4; i++) {
            sum = 0.0
            for (j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * dispG[j]
            }
            this.edisp0[i] = sum
        }

        for (j = 0; j < 4; j++) {
            sum = 0.0
            for (k = 0; k < 4; k++) {
                sum += this.normalkraft * this.ksig[j][k] * this.edisp0[k]    // this.normalkraft *
            }
            FeL[j] = sum     // lokal
        }

        // jetzt noch die Anteile aus Stabvorverformungen

        // console.log("ßßßßßßßßßßßßßßßßßßßßßßßßßßßßßß   nstabvorverfomungen", nstabvorverfomungen)
        // for (i = 0; i < nstabvorverfomungen; i++) {
        //     if (stabvorverformung[i].element === this.ielem) {
        //         console.log("Element ", +i + 1, ' hat Stabvorverformungen')
        //         v0[1] = stabvorverformung[i].p[0]
        //         v0[3] = stabvorverformung[i].p[1]

        //         // v0[2] = -(v0[4] - v0[1] / this.sl)
        //         // v0[5] = v0[2]

        //         // let v0m = stabvorverformung[i].p[2]
        //         // v0[2] = v0[2] - 4.0 * v0m / this.sl
        //         // v0[5] = v0[5] + 4.0 * v0m / this.sl
        //     }

        // }

        v0[1] = stabvorverformung_komb[this.ielem][ikomb].w0a
        v0[3] = stabvorverformung_komb[this.ielem][ikomb].w0e


        for (j = 0; j < 4; j++) {
            sum = 0.0
            for (k = 0; k < 4; k++) {
                sum += this.normalkraft * this.ksig[j][k] * v0[k]
            }
            FeL[j] += sum     // lokal
        }



        for (i = 0; i < this.neqeG; i++) {
            sum = 0.0
            for (j = 0; j < 4; j++) {
                sum += this.transU[j][i] * FeL[j]
                //sum += this.transF[i][j] * FeL[j]
            }
            this.Fe[i] = Fe[i] = sum          // global
        }

    }


    //---------------------------------------------------------------------------------------------
    get_edispL(edispL: number[], iLastfall: number) {

        let edisp: number[] = new Array(4)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = u_lf[ieq][iLastfall]              // in m, rad
            } else {
                edisp[j] = 0.0
            }
        }
        //console.log("disp", edisp)

        for (let i = 0; i < 4; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        //console.log("dispL", edispL)
    }


    //---------------------------------------------------------------------------------------------
    get_edispL_schiefstellung(edispL: number[], iKomb: number) {

        let edisp: number[] = new Array(4)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = u0_komb[ieq][iKomb]
            } else {
                edisp[j] = 0.0
            }
        }
        //console.log("disp", edisp)

        for (let i = 0; i < 4; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        //console.log("dispL", edispL)
    }

    //---------------------------------------------------------------------------------------------
    get_edispL_eigenform(edispL: number[], iKomb: number, ieigv: number) {

        let edisp: number[] = new Array(4)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = eigenform_container_u[iKomb - 1]._(ieq, ieigv)
            } else {
                edisp[j] = 0.0
            }
        }
        //console.log("eigen, disp", edisp)

        for (let i = 0; i < 4; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        //console.log("eigen, dispL", edispL)
    }


    //---------------------------------------------------------------------------------------------
    get_edispL_dyn_eigenform(edispL: number[], ieigv: number, form?: number[]) {   // form: statt der Eigenform (Zeitverlauf)

        let edisp: number[] = new Array(4)


        for (let j = 0; j < 4; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = (form ?? eigenform_dyn[ieigv])[ieq]
            } else {
                edisp[j] = 0.0
            }
        }
        //console.log("eigen, disp", edisp)

        for (let i = 0; i < 4; i++) {
            let sum = 0.0
            for (let j = 0; j < 4; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        // console.log("eigen, dispL", edispL)
    }

    //---------------------------------------------------------------------------------------------

    berechneElementSchnittgroessen(ielem: number, iLastf: number) {
        //-----------------------------------------------------------------------------------------

        let Mx: number, Vx: number, Nx: number, ux: number, wx: number, phix: number, phixG: number
        let Nu: number[] = new Array(2), Nw: number[] = new Array(4), Nphi: number[] = new Array(4)
        let u: number, wL: number = 0.0, wLG = 0.0, disp = 0.0, dwx = 0.0, wxG = 0.0, uxG = 0.0, dwxG = 0.0
        let Nm = 0.0
        let edisp: number[] = Array(4)
        let edispG: number[] = Array(4).fill(0.0)

        if (!(THIIO_flag === 0 && matprop_flag === 0)) {
            let akt: number[] | null = null
            if (this.bau_verschoben) {
                akt = [0.0, 0.0, 0.0, 0.0]
                for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) akt[k] += this.transU[k][j] * this.u_akt[j]
            }
            this.bau_akt_komb[iLastf] = akt
        }

        let EI = this.emodul * this.Iy
        let EA = this.emodul * this.area

        //console.log("________________________________________________________________")
        //console.log("class element: berechneElementSchnittgroessen von ", ielem, iLastf)

        const eta = this.eta
        const sl = this.sl
        const sl2 = sl * sl
        const sl3 = sl2 * sl
        const nenner = sl3 + 12. * eta * sl

        //console.log("ETA", eta)

        if (THIIO_flag === 0 && matprop_flag === 0) {      // Theorie I. Ordnung und Nichtlinear
            for (let i = 0; i < 4; i++) edisp[i] = this.edispL[i]
        }
        else {      // Theorie II. Ordnung

            for (let i = 0; i < 4; i++) edisp[i] = this.edispL[i] // Verformung
            for (let i = 0; i < 4; i++) edispG[i] = this.edispL[i] + this.edisp0[i]  // Verformung + Schiefstellung
            //console.log(" 1 edisp", edisp)

            wL = this.wL
            wLG = this.wL + this.edisp0[1]
            Nm = (this.NL + this.NR) / 2

            for (let ieload = 0; ieload < neloads; ieload++) {

                if (eload[ieload].element === ielem) {
                    const index = eload[ieload].lf - 1
                    if (kombiTabelle[iLastf][index] !== 0.0) {

                        if (eload[ieload].art === 8) {         // Knotenverformung
                            wL += eload[ieload].dispL0[1] * kombiTabelle[iLastf][index];
                            for (let i = 0; i < 4; i++)  edisp[i] += eload[ieload].dispL0[i] * kombiTabelle[iLastf][index];
                            wLG += eload[ieload].dispL0[1] * kombiTabelle[iLastf][index];
                            for (let i = 0; i < 4; i++)  edispG[i] += eload[ieload].dispL0[i] * kombiTabelle[iLastf][index];
                        }
                    }
                }
            }

            // console.log("wL = ", wL)
            // console.log("edisp", edisp)
            // console.log("edispL", this.edispL)
            // console.log("edisp0", this.edisp0)
        }

        //let d_x = this.sl / (nelTeilungen)
        let x = 0.0

        for (let iteil = 0; iteil < this.nTeilungen; iteil++) {
            x = this.x_[iteil]
            const x2 = x * x
            const x3 = x2 * x
            Vx = 0.0
            Mx = 0.0
            Nx = this.NL
            //ux = 0.0
            //wx = 0.0

            Nu[0] = (1.0 - x / sl);
            Nu[1] = x / sl
            Nw[0] = (2. * x3 - 3. * sl * x2 - 12. * eta * x + sl3 + 12. * eta * sl) / nenner;
            Nw[1] = -((sl * x3 + (-2. * sl2 - 6. * eta) * x2 + (sl3 + 6. * eta * sl) * x) / nenner);
            Nw[2] = -((2. * x3 - 3. * sl * x2 - 12. * eta * x) / nenner);
            Nw[3] = -((sl * x3 + (6. * eta - sl2) * x2 - 6. * eta * sl * x) / nenner);
            Nphi[0] = 6.0 * (sl * x - x2) / nenner
            Nphi[1] = (3 * sl * x2 + (-12 * eta - 4 * sl2) * x + 12 * sl * eta + sl3) / nenner
            Nphi[2] = -6.0 * (sl * x - x2) / nenner
            Nphi[3] = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
            ux = Nu[0] * edisp[0] + Nu[1] * edisp[2]
            wx = Nu[0] * edisp[1] + Nu[1] * edisp[3];
            uxG = Nu[0] * edispG[0] + Nu[1] * edispG[2]
            wxG = Nu[0] * edispG[1] + Nu[1] * edispG[3];
            phix = 0.0
            //phixG = -(Nphi[0] * edispG[1] + Nphi[1] * edispG[2] + Nphi[2] * edispG[4] + Nphi[3] * edispG[5]);  // im Uhrzeigersinn
            //console.log("phix", x, phix)

            if (THIIO_flag === 1) {

                dwx = wxG - wLG
                dwxG = wxG - wLG
                //if (this.NL < 0.0) Mx = Mx - this.NL * (wxG - wLG)  //?

                for (let i = 0; i < nstabvorverfomungen; i++) {
                    if (stabvorverformung[i].element === this.ielem) {
                        //console.log("Element ", +i + 1, ' hat Stabvorverformungen')
                        let w0a = stabvorverformung[i].p[0]
                        let w0e = stabvorverformung[i].p[1]
                        //let v0m = stabvorverformung[i].p[2]
                        let w0x = (w0e - w0a) * x / sl // + 4.0 * v0m * x / sl * (1.0 - x / sl)
                        // if (this.NL < 0.0) Mx = Mx - this.NL * w0x
                        wxG += w0x + w0a;
                    }

                }

            }

            // normale Elementlasten hinzufügen

            if (THIIO_flag === 0 && matprop_flag === 0) {

                for (let ieload = 0; ieload < neloads; ieload++) {
                    if ((eload[ieload].element === ielem) && (eload[ieload].lf - 1 === iLastf)) {

                        if (eload[ieload].art === 0) {                            // Trapezstreckenlast senkrecht auf Stab

                            // const pL = eload[ieload].pL
                            // const pR = eload[ieload].pR
                            // const dp = pR - pL

                            // Vx = Vx - pL * x - dp * x * x / sl / 2.
                            // Mx = Mx - pL * x * x / 2. - dp * x * x * x / sl / 6.

                            //wx += pL / 24.0 * (x ** 4 - 2 * sl * x ** 3 + sl * sl * x * x) / EI
                            // let temp = pL / 24.0 * x ** 4 + dp / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                            // temp += this.eta * (-pL / 2 * x * x - dp / sl / 6 * x ** 3 + eload[ieload].C1 * x)
                            // wx = wx + temp / EI
                            // temp = pL / 6.0 * x ** 3 + dp / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x ** 2 - eload[ieload].C2 * x
                            // phix = phix + temp / EI
                        }
                        else if (eload[ieload].art === 1) {                       // Trapezstreckenlast z-Richtung

                            const pL = eload[ieload].pL
                            const pR = eload[ieload].pR

                            //let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                            //let pzR = this.cosinus * pR
                            let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.sinus * pR

                            const dpx = pxR - pxL
                            //const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            //     ux += (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA

                            // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                            // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                            //console.log("wl",THIIO_flag,ielem,ieload,wl,- this.NL * wl)
                            // if (THIIO_flag === 1) Mx = Mx - this.NL * wl

                            // wx += wl
                            // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                        }
                        else if (eload[ieload].art === 2) {                       // Trapezstreckenlast z-Richtung, Projektion

                            //console.log("Projektion",this.dx, sl)
                            const pL = eload[ieload].pL * this.dx / this.sl
                            const pR = eload[ieload].pR * this.dx / this.sl

                            //let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                            //let pzR = this.cosinus * pR
                            let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.sinus * pR

                            const dpx = pxR - pxL
                            //const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            // ux += (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA

                            // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                            // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                            // wx += wl
                            // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                        }
                        else if (eload[ieload].art === 3) {                         // Trapezstreckenlast x-Richtung

                            const pL = eload[ieload].pL
                            const pR = eload[ieload].pR

                            //let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                            //let pzR = -this.sinus * pR
                            let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.cosinus * pR

                            const dpx = pxR - pxL
                            //const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            // ux += (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA

                            // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                            // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                            // //console.log("wl",THIIO_flag,ielem,ieload,wl,- this.NL * wl)
                            // // if (THIIO_flag === 1) Mx = Mx - this.NL * wl

                            // wx += wl
                            // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                        }
                        else if (eload[ieload].art === 4) {                         // Trapezstreckenlast x-Richtung, Projektion

                            //console.log("Projektion",this.dx, sl)
                            const pL = eload[ieload].pL * this.dz / sl
                            const pR = eload[ieload].pR * this.dz / sl

                            //let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                            //let pzR = -this.sinus * pR
                            let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.cosinus * pR

                            const dpx = pxR - pxL
                            //const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            // ux += (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA

                            // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                            // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                            // wx += wl
                            // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                        }

                        else if (eload[ieload].art === 8) {         // Knotenverformung

                            let edisp0 = Array(4)
                            for (let i = 0; i < 4; i++) edisp0[i] = eload[ieload].dispL0[i];

                            Nu[0] = (1.0 - x / sl);
                            Nu[1] = x / sl
                            Nw[0] = (1.0 - x / sl);
                            Nw[1] = x / sl
                            // Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                            // Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                            // Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                            // Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                            ux += Nu[0] * edisp0[0] + Nu[1] * edisp0[2]
                            wx += Nw[0] * edisp0[1] + Nw[1] * edisp0[3];
                        }
                    }
                }

                disp = Math.sqrt(ux * ux + wx * wx) * 1000.0      // in mm

                if (Math.abs(Nx) > maxValue_lf[iLastf].N) maxValue_lf[iLastf].N = Math.abs(Nx)
                // if (Math.abs(Vx) > maxValue_lf[iLastf].Vz) maxValue_lf[iLastf].Vz = Math.abs(Vx)
                // if (Math.abs(Mx) > maxValue_lf[iLastf].My) maxValue_lf[iLastf].My = Math.abs(Mx)
                if (disp > maxValue_lf[iLastf].disp) maxValue_lf[iLastf].disp = disp

                this.M_[iLastf][iteil] = 0.0  //Mx
                this.V_[iLastf][iteil] = 0.0  //Vx
                this.N_[iLastf][iteil] = Nx
                this.u_[iLastf][iteil] = ux
                this.w_[iLastf][iteil] = wx
                this.phi_[iLastf][iteil] = 0.0  //phix

            }
            else if (THIIO_flag === 1 || matprop_flag > 0) { // ikomb=iLastf

                for (let ieload = 0; ieload < neloads; ieload++) {

                    if (eload[ieload].element === ielem) {
                        const index = eload[ieload].lf - 1
                        //console.log("elem kombi index", index, kombiTabelle[iLastf][index])
                        if (kombiTabelle[iLastf][index] !== 0.0) {

                            let fact = kombiTabelle[iLastf][index]

                            if (eload[ieload].art === 0) {              // Trapezstreckenlast senkrecht auf Stab

                                // const pL = eload[ieload].pL * kombiTabelle[iLastf][index]
                                // const pR = eload[ieload].pR * kombiTabelle[iLastf][index]
                                // const dp = pR - pL

                                // Vx = Vx - pL * x - dp * x * x / sl / 2.
                                // Mx = Mx - pL * x * x / 2 - dp * x * x * x / sl / 6.

                                // let wl = pL / 24.0 * x ** 4 + dp / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                                // wl = (wl + this.eta * (-pL / 2 * x * x - dp / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                                // //console.log("wl0", THIIO_flag, ielem, ieload, wl, - this.NL * wl, Mx, Mx - this.NL * wl)
                                // if (this.NL < 0.0) Mx = Mx - this.NL * wl

                                // wx += wl
                                // wxG += wl

                            }
                            else if (eload[ieload].art === 1) {         // Trapezstreckenlast z-Richtung

                                const pL = eload[ieload].pL * kombiTabelle[iLastf][index]
                                const pR = eload[ieload].pR * kombiTabelle[iLastf][index]

                                let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                                let pzR = this.cosinus * pR
                                let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                                let pxR = this.sinus * pR

                                const dpx = pxR - pxL
                                const dpz = pzR - pzL

                                Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                                // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                                // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.


                                // let ul = (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA
                                // ux += ul
                                // uxG += ul

                                // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                                // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                                // if (this.NL < 0.0) Mx = Mx - this.NL * wl + (pxL + pxR) * x / 4 * dwx
                                // //console.log("wl1", ielem, x, ieload, wl, - this.NL * wl, Mx)

                                // wx += wl
                                // wxG += wl

                                // phix += (pzL / 6.0 * x ** 3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x ** 2 - eload[ieload].C2 * x) / EI

                            }
                            else if (eload[ieload].art === 2) {         // Trapezstreckenlast z-Richtung, Projektion

                                const pL = eload[ieload].pL * this.dx / this.sl * kombiTabelle[iLastf][index]
                                const pR = eload[ieload].pR * this.dx / this.sl * kombiTabelle[iLastf][index]

                                let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                                let pzR = this.cosinus * pR
                                let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                                let pxR = this.sinus * pR

                                const dpx = pxR - pxL
                                const dpz = pzR - pzL

                                //console.log("2 p---", pxL, pxR, pzL, pzR, dpx, dpz)
                                Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                                // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                                // Mx = Mx - pzL * x * x / 2. - dpz * x * x * x / sl / 6.

                                // let ul = (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA
                                // ux += ul
                                // uxG += ul

                                // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                                // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                                // //console.log("wl2", THIIO_flag, ielem, ieload, wl, - this.NL * wl, Mx, Mx - Nx * wl)
                                // if (this.NL < 0.0) Mx = Mx - this.NL * wl + (pxL + pxR) * x / 4 * dwx
                                // //if (Nm < 0.0) Mx = Mx - Nm * wl + (pxL + pxR) * x / 4 * dwx

                                // wx += wl
                                // wxG += wl

                                // phix += (pzL / 6.0 * x ** 3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x ** 2 - eload[ieload].C2 * x) / EI

                            }
                            else if (eload[ieload].art === 3) {                         // Trapezstreckenlast x-Richtung

                                const pL = eload[ieload].pL
                                const pR = eload[ieload].pR

                                let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                                let pzR = -this.sinus * pR
                                let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                                let pxR = this.cosinus * pR

                                const dpx = pxR - pxL
                                const dpz = pzR - pzL

                                Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                                // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                                // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                                // let ul = (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA
                                // ux += ul
                                // uxG += ul

                                // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                                // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                                // //console.log("wl",THIIO_flag,ielem,ieload,wl,- this.NL * wl)
                                // if (this.NL < 0.0) Mx = Mx - this.NL * wl + (pxL + pxR) * x / 4 * dwxG
                                // //console.log("Mx3", ielem, x, Mx)

                                // wx += wl
                                // wxG += wl

                                // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                            }
                            else if (eload[ieload].art === 4) {                         // Trapezstreckenlast x-Richtung, Projektion

                                //console.log("Projektion",this.dx, sl)
                                const pL = eload[ieload].pL * this.dz / sl
                                const pR = eload[ieload].pR * this.dz / sl

                                let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                                let pzR = -this.sinus * pR
                                let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                                let pxR = this.cosinus * pR

                                const dpx = pxR - pxL
                                const dpz = pzR - pzL

                                Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                                // Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                                // Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                                // let ul = (pxL + dpx * x / 3.0) * x * (sl - x) / 2.0 / EA
                                // ux += ul
                                // uxG += ul

                                // let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                                // wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                                // wx += wl
                                // wxG += wl

                                // phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                                // if (this.NL < 0.0) Mx = Mx - this.NL * wl + (pxL + pxR) * x / 4 * dwx
                            }


                            // else if (eload[ieload].art === 6) {         // Einzellast oder Moment

                            //     const xP = eload[ieload].x
                            //     const P = eload[ieload].P * fact
                            //     const M = eload[ieload].M * fact
                            //     let edisp = Array(6).fill(0.0);
                            //     let wl = 0.0

                            //     if (iteil > 0) {
                            //         let xxx = Math.abs(x - this.x_[iteil - 1])
                            //         let xxxx = Math.abs(x - eload[ieload].x)
                            //         //If (x > eload(ieload).xP) Or (x = x_(j - 1) And x = eload(ieload).xP) Then
                            //         if ((x > xP) || (xxx < 0.000000000001 && xxxx < 0.000000000001)) {

                            //             Vx = Vx - P
                            //             Mx = Mx - M - P * (x - xP)
                            //             edisp[1] = fact * (eload[ieload].CwP + eload[ieload].CwM); edisp[2] = fact * (eload[ieload].CphiP + eload[ieload].CphiM);

                            //             const xx = x - xP;
                            //             const xx2 = xx * xx
                            //             const sl = this.sl - xP
                            //             const nenner = sl ** 3 + 12. * eta * sl
                            //             Nw[0] = (2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx + sl ** 3 + 12. * eta * sl) / nenner;
                            //             Nw[1] = -((sl * xx ** 3 + (-2. * sl ** 2 - 6. * eta) * xx ** 2 + (sl ** 3 + 6. * eta * sl) * xx) / nenner);
                            //             Nw[2] = -((2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx) / nenner);
                            //             Nw[3] = -((sl * xx ** 3 + (6. * eta - sl ** 2) * xx ** 2 - 6. * eta * sl * xx) / nenner);
                            //             wx += wl = Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                            //             Nphi[0] = 6.0 * (sl * xx - xx2) / nenner
                            //             Nphi[1] = (3 * sl * xx2 + (-12 * eta - 4 * sl ** 2) * xx + 12 * sl * eta + sl ** 3) / nenner
                            //             Nphi[2] = -6.0 * (sl * xx - xx2) / nenner
                            //             Nphi[3] = (3 * sl * xx2 + (12 * eta - 2 * sl ** 2) * xx) / nenner
                            //             phix -= Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5];  // im Uhrzeigersinn

                            //             //console.log("Nw,edisp", wx, edisp, Nw)
                            //         } else {
                            //             edisp[4] = fact * (eload[ieload].CwP + eload[ieload].CwM); edisp[5] = fact * (eload[ieload].CphiP + eload[ieload].CphiM);
                            //             const sl = xP
                            //             const sl2 = sl * sl
                            //             const nenner = sl ** 3 + 12. * eta * sl
                            //             Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                            //             Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                            //             Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                            //             Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                            //             wx += wl = Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                            //             //console.log("Nw,edisp", wx, edisp, Nw)
                            //             Nphi[0] = 6.0 * (sl * x - x2) / nenner
                            //             Nphi[1] = (3 * sl * x2 + (-12 * eta - 4 * sl2) * x + 12 * sl * eta + sl2 * sl) / nenner
                            //             Nphi[2] = -6.0 * (sl * x - x2) / nenner
                            //             Nphi[3] = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
                            //             phix -= Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5];  // im Uhrzeigersinn

                            //         }
                            //         if (this.NL < 0.0) Mx = Mx - this.NL * wl
                            //         wxG += wl

                            //     }
                            //     else {
                            //         if (Math.abs(x - xP) < 0.000000000001) {
                            //             Vx = Vx - P
                            //             Mx = Mx - M
                            //         }
                            //     }
                            // }

                            // else if (eload[ieload].art === 8) {         // Knotenverformung
                            //     let edisp0 = Array(6)
                            //     for (let i = 0; i < 6; i++) edisp0[i] = eload[ieload].dispL0[i] * kombiTabelle[iLastf][index];
                            //     //console.log("ART=8,edisp0", edisp0)

                            //     Nu[0] = (1.0 - x / sl);
                            //     Nu[1] = x / sl
                            //     Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                            //     Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                            //     Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                            //     Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                            //     ux += Nu[0] * edisp0[0] + Nu[1] * edisp0[3]
                            //     let wx0 = Nw[0] * edisp0[1] + Nw[1] * edisp0[2] + Nw[2] * edisp0[4] + Nw[3] * edisp0[5];
                            //     //Mx = Mx - this.NL * (wx0 - wL)
                            //     wx += wx0
                            // }
                        }
                    }
                }

                disp = Math.sqrt(ux * ux + wx * wx) * 1000.0

                if (Math.abs(Nx) > maxValue_komb[iLastf].N) maxValue_komb[iLastf].N = Math.abs(Nx)
                //if (Math.abs(Vx) > maxValue_komb[iLastf].Vz) maxValue_komb[iLastf].Vz = Math.abs(Vx)
                //if (Math.abs(Mx) > maxValue_komb[iLastf].My) maxValue_komb[iLastf].My = Math.abs(Mx)
                if (disp > maxValue_komb[iLastf].disp) maxValue_komb[iLastf].disp = disp

                this.M_komb[iLastf][iteil] = 0.0  // Mx
                this.V_komb[iLastf][iteil] = 0.0  //Vx
                this.N_komb[iLastf][iteil] = Nx
                if (this.bau_verschoben) {      // Bauzustände: Verschiebung beim Einbau linear dazu
                    const xi = this.sl > 0.0 ? this.x_[iteil] / this.sl : 0.0
                    let a0 = 0.0, a1 = 0.0, a2 = 0.0, a3 = 0.0
                    for (let j = 0; j < 4; j++) {
                        a0 += this.transU[0][j] * this.u_akt[j]; a1 += this.transU[1][j] * this.u_akt[j]
                        a2 += this.transU[2][j] * this.u_akt[j]; a3 += this.transU[3][j] * this.u_akt[j]
                    }
                    const du = (1.0 - xi) * a0 + xi * a2, dw = (1.0 - xi) * a1 + xi * a3
                    ux += du; uxG += du; wx += dw; wxG += dw
                }
                this.u_komb[iLastf][iteil] = ux
                this.uG_komb[iLastf][iteil] = uxG
                this.w_komb[iLastf][iteil] = wx
                this.wG_komb[iLastf][iteil] = wxG
                this.phi_komb[iLastf][iteil] = 0.0  // phix

            }  // ende TH II Ordnung

            // console.log("x, Vx, Mx", x, Vx, Mx, wx, phix)
            //x += d_x
        }

    }

    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_Moment(Mx: number[], iLastf: number) {

        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < this.nTeilungen; i++)  Mx[i] = this.M_[iLastf][i]

            } else {
                for (let i = 0; i < this.nTeilungen; i++)  Mx[i] = this.M_komb[iLastf - nlastfaelle][i]
            }
        } else {
            for (let i = 0; i < this.nTeilungen; i++) Mx[i] = this.M_komb[iLastf][i]
        }
    }

    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_Querkraft(Vx: number[], iLastf: number, use_gleichgewichtSG: boolean) {


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < this.nTeilungen; i++)  Vx[i] = this.V_[iLastf][i]

            } else {
                for (let i = 0; i < this.nTeilungen; i++)  Vx[i] = this.V_komb[iLastf - nlastfaelle][i]
            }
        } else {
            if (use_gleichgewichtSG) {
                for (let i = 0; i < this.nTeilungen; i++) Vx[i] = this.V_komb[iLastf][i]
            } else {
                for (let i = 0; i < this.nTeilungen; i++) Vx[i] = this.V_komb[iLastf][i]
            }
        }
    }

    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_Normalkraft(Nx: number[], iLastf: number, use_gleichgewichtSG: boolean) {


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < this.nTeilungen; i++)  Nx[i] = this.N_[iLastf][i]

            } else {
                for (let i = 0; i < this.nTeilungen; i++)  Nx[i] = this.N_komb[iLastf - nlastfaelle][i]
            }
        } else {
            if (use_gleichgewichtSG) {
                for (let i = 0; i < this.nTeilungen; i++) Nx[i] = this.N_komb[iLastf][i]
            } else {
                for (let i = 0; i < this.nTeilungen; i++) Nx[i] = this.N_komb[iLastf][i]
            }
        }
    }

    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_u_w_phi(ux: number[], wx: number[], phix: number[], iLastf: number, gesamt: boolean) {


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < this.nTeilungen; i++) {
                    ux[i] = this.u_[iLastf][i]
                    wx[i] = this.w_[iLastf][i]
                    phix[i] = this.phi_[iLastf][i]
                }
            } else {
                for (let i = 0; i < this.nTeilungen; i++) {
                    ux[i] = this.u_komb[iLastf - nlastfaelle][i]
                    wx[i] = this.w_komb[iLastf - nlastfaelle][i]
                    phix[i] = this.phi_komb[iLastf - nlastfaelle][i]
                }
            }
        } else {
            for (let i = 0; i < this.nTeilungen; i++) {
                if (gesamt) {
                    ux[i] = this.uG_komb[iLastf][i]
                    wx[i] = this.wG_komb[iLastf][i];
                } else {
                    ux[i] = this.u_komb[iLastf][i]
                    wx[i] = this.w_komb[iLastf][i];
                }
                phix[i] = this.phi_komb[iLastf][i]
            }
        }
    }


}
