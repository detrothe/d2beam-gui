import { CElement } from "./element"


import {
    lagerkraft, kombiTabelle, incr_neq, neq, u_lf, u0_komb, eigenform_container_u, maxValue_komb, maxValue_lf, R_internal
} from "./rechnen_system"
import { nelTeilungen } from "./rechnen_optionen"
import { THIIO_flag, matprop_flag } from "./rechnen_optionen"
import { node, element, eload, neloads, ntotalEloads, nlastfaelle, nkombinationen, nstabvorverfomungen, stabvorverformung } from "./rechnen_zustand"

import { BubbleSort } from "./lib"
import { msg, str } from "@lit/localize"
import { Federgesetz, FederAusfall, FederLinear, erzeuge_federgesetz, get_federkennlinie } from "./federkennlinien"

export class CSpring extends CElement {

    neqe = 3

    ielem = -1
    nknoten = 1
    isActive = true

    nod = -1
    kx = 0.0
    kz = 0.0
    kphi = 0.0
    lm: number[] = [0, 0, 0]
    Fi: number[] = [0.0, 0.0, 0.0]                           // globale interne Stabendkräfte Fx,Fz,M
    edisp: number[] = [0.0, 0.0, 0.0]

    estm: number[][] = []

    // Federgesetze je Richtung (x', z', phi), Stufe 3a. Nichtlinear (Kennlinie, Ausfall) nur bei
    // „Materialeigenschaften nichtlinear“, sonst FederLinear mit k.
    gesetz: Federgesetz[] = []
    s: number[] = [0.0, 0.0, 0.0]                            // Federverformung inkl. vorgegebener Knotenverformungen
    kennlinie: string[] = ['', '', '']
    ausfall: number[] = [0, 0, 0]
    starr: boolean[] = [false, false, false]                // starre Richtung mit Ausfall (sehr steife Feder)
    s_komb: number[][] = [[], [], []]
    zustand_komb: string[][] = [[], [], []]
    aus_komb: boolean[][] = [[], [], []]
    F_komb: number[][] = [[], [], []]
    u_akt: number[] = [0.0, 0.0, 0.0]                       // Bauzustände: Knotenverschiebung beim Setzen des Lagers
    //Fx()
    //Fz()
    //M_phi()

    //---------------------------------------------------------------------------------------------
    constructor(node: number, kx: number, kz: number, kphi: number) {

        super()
        this.nod = node
        this.kx = kx
        this.kz = kz
        this.kphi = kphi
        console.log("CONSTRUCTOR FEDER",node, kx, kz, kphi)

    }

    //---------------------------------------------------------------------------------------------
    ich_bin(ielem: number) {
        console.log("Ich bin ein Federelement , No ", ielem)
    }

    //---------------------------------------------------------------------------------------------
    initialisiereElementdaten(ielem: number) {

        console.log("initialisiere Feder")
        this.ielem = ielem

        // this.isActive = element[ielem].isActive
        // if ( !this.isActive ) return;

        this.estm = Array.from(Array(3), () => new Array(3));

        this.lm[0] = node[this.nod].L[0];
        this.lm[1] = node[this.nod].L[1];
        this.lm[2] = node[this.nod].L[2];

        const k = [this.kx, this.kz, this.kphi]
        const nichtlinear = matprop_flag > 0
        this.gesetz = []
        for (let j = 0; j < 3; j++) {
            this.starr[j] = !!node[this.nod].starr_aus?.[j]
            const kl = get_federkennlinie(node[this.nod].feder?.[j])
            let g: Federgesetz = kl ? erzeuge_federgesetz(kl, nichtlinear) : new FederLinear(k[j])
            const aus = node[this.nod].ausfall?.[j] ?? 0
            if (nichtlinear && aus !== 0) g = new FederAusfall(g, aus)
            this.gesetz.push(g)
            this.kennlinie[j] = kl ? kl.name : ''
            this.ausfall[j] = aus
        }

        this.berechneLokaleElementsteifigkeitmatrix()
    }

    //---------------------------------------------------------------------------------------------
    setze_starr_steifigkeit(c: number) {
        // starre Richtungen mit Ausfall: lineare Feder mit sehr großem c (aus rechnen.ts, relativ zu den
        // Elementsteifigkeiten), umhüllt vom Ausfall
        if (!this.starr.some((b) => b)) return
        for (let j = 0; j < 3; j++) {
            if (!this.starr[j]) continue
            if (j === 0) this.kx = c; else if (j === 1) this.kz = c; else this.kphi = c
            this.gesetz[j] = new FederAusfall(new FederLinear(c), this.ausfall[j])
            this.kennlinie[j] = ''
        }
        this.berechneLokaleElementsteifigkeitmatrix()
    }

    //---------------------------------------------------------------------------------------------
    // Bauzustände (Stufe 6a, Schritt 2): Lager in dieser Phase gesetzt, hält den Knoten in der aktuellen Lage
    einbauen(u: number[], _lage: number[], _versatz: number[]) {
        for (let j = 0; j < 3; j++) this.u_akt[j] = this.lm[j] >= 0 ? u[this.lm[j]] : 0.0
        for (const g of this.gesetz) g.anfangszustand()
        this.s.fill(0.0)
    }

    bau_zuruecksetzen() { this.u_akt.fill(0.0) }

    // nur intern steife Feder (starres Lager mit Bauphase, ohne Ausfall): nicht als nichtlineare Feder ausgeben
    private nur_intern(j: number) { return this.starr[j] && this.ausfall[j] === 0 }

    //---------------------------------------------------------------------------------------------
    wirkt_linear(): boolean {        // intern steife Feder eines starren Lagers ohne Ausfall ist linear
        return this.gesetz.every((g, j) => g.ist_linear() || this.nur_intern(j))
    }

    //---------------------------------------------------------------------------------------------
    ist_nichtlinear(): boolean {
        return this.gesetz.some((g) => !g.ist_linear())
    }

    //---------------------------------------------------------------------------------------------
    reset_element(): void {   // zu Beginn jeder Kombination
        for (const g of this.gesetz) g.anfangszustand()
        this.s.fill(0.0)
    }

    //---------------------------------------------------------------------------------------------
    bestaetigen_schritt() {
        for (let j = 0; j < 3; j++) if (!this.gesetz[j].ist_linear()) this.gesetz[j].bestaetigen(this.s[j])
    }

    //---------------------------------------------------------------------------------------------
    feder_zustaende() {
        const erg: { stelle: string, zustand: string }[] = []
        for (let j = 0; j < 3; j++) {
            if (this.gesetz[j].ist_linear() || this.nur_intern(j)) continue
            erg.push({ stelle: msg(str`Knoten ${this.nod + 1}`) + ' ' + ["x'", "z'", 'φ'][j], zustand: this.gesetz[j].zustand?.() ?? '' })
        }
        return erg
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix(_iter: number) {
        // Tangente der nichtlinearen Federgesetze am Stand der letzten Iteration
        this.berechneLokaleElementsteifigkeitmatrix()
        for (let j = 0; j < 3; j++) {
            if (!this.gesetz[j].ist_linear()) this.estm[j][j] = this.gesetz[j].tangente(this.s[j])
        }
    }


    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {

        this.estm[0][0] = this.kx
        this.estm[0][1] = 0.0
        this.estm[0][2] = 0.0
        this.estm[1][0] = 0.0
        this.estm[1][1] = this.kz
        this.estm[1][2] = 0.0
        this.estm[2][0] = 0.0
        this.estm[2][1] = 0.0
        this.estm[2][2] = this.kphi

    }
    //---------------------------------------------------------------------------------------------
    addiereElementsteifigkeitmatrix(stiff: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < 3; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < 3; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        stiff[lmi][lmj] = stiff[lmi][lmj] + this.estm[i][j];
                    }
                }
            }
        }

    }

    //---------------------------------------------------------------------------------------------
    berechneInterneKraefte(ielem: number, iLastf: number, _iter: number, u: number[], nur_steifigkeit = false) {

        let ieq: number, i: number, j: number, k: number
        let sum: number

        this.Fi.fill(0.0)

        for (j = 0; j < 3; j++) {                           // Stabverformungen
            ieq = this.lm[j]
            if (ieq === -1) {
                this.edisp[j] = 0
            } else {
                this.edisp[j] = u[ieq] - this.u_akt[j]
            }
        }


        for (j = 0; j < 3; j++) {
            sum = 0.0
            for (k = 0; k < 3; k++) {
                sum += this.estm[j][k] * this.edisp[k]
            }
            this.Fi[j] = sum
        }
        // intern sehr steife Federn (starr): Größe c·|u| für die Konvergenzgrenze in rechnen.ts
        this.penalty_skala = 0.0
        for (j = 0; j < 3; j++) {
            if (this.starr[j] && this.lm[j] >= 0) this.penalty_skala += this.estm[j][j] * (Math.abs(u[this.lm[j]]) + Math.abs(this.u_akt[j]))
        }

        // nichtlineare Federgesetze: Federkraft F(s), s mit den vorgegebenen Knotenverformungen der Kombination
        // (deren Anteil steckt dann nicht in el_r, siehe unten). Starre Richtung mit Ausfall: der Knoten ist frei,
        // die Verformung verschiebt den Fußpunkt der Feder, s = u - u0.
        const nl = this.gesetz.map((g) => !g.ist_linear())
        for (j = 0; j < 3; j++) {
            if (!nl[j] || nur_steifigkeit) continue
            let s = this.edisp[j]
            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element === ielem && eload[ieload].art === 8) {
                    const faktor = kombiTabelle[iLastf - 1]?.[eload[ieload].lf - 1] ?? 0.0
                    if (faktor === 0.0) continue        // dispL0 erst gesetzt, wenn der Lastfall einmal vorkam
                    s += (this.starr[j] ? -faktor : faktor) * eload[ieload].dispL0[j]
                }
            }
            this.s[j] = s
            this.Fi[j] = this.gesetz[j].kraft(s)
            this.s_komb[j][iLastf - 1] = s
            this.F_komb[j][iLastf - 1] = this.Fi[j]
            this.zustand_komb[j][iLastf - 1] = this.gesetz[j].zustand?.() ?? ''
            this.aus_komb[j][iLastf - 1] = this.gesetz[j].ist_ausgefallen()
        }

        // internen Kraftvektor berechnen für Iterationen

        for (j = 0; j < 3; j++) {
            ieq = this.lm[j]
            if (ieq >= 0) {
                R_internal[ieq] += this.Fi[j]
            }
        }

        // normale Elementlasten hinzufügen

        if (nur_steifigkeit) {
            // nur K·u (Formen im Zeitverlauf)
        } else if (THIIO_flag === 0 && matprop_flag === 0) {

            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastf)) {
                    for (i = 0; i < 3; i++) {
                        this.Fi[i] = this.Fi[i] + eload[ieload].el_r[i]
                    }
                }
            }
        }
        else if (THIIO_flag === 1 || matprop_flag > 0) { // ikomb=iLastf

            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element === ielem) {
                    const index = eload[ieload].lf - 1
                    console.log("elem kombi index", index, kombiTabelle[iLastf - 1][index], eload[ieload].el_r)
                    if (kombiTabelle[iLastf - 1][index] !== 0.0) {

                        for (i = 0; i < 3; i++) {
                            if (nl[i]) continue
                            this.Fi[i] = this.Fi[i] + eload[ieload].el_r[i] * kombiTabelle[iLastf - 1][index]
                        }
                    }
                }
            }

            // if (iter > 0) {
            //     for (i = 0; i < 3; i++) {                            // Schiefstellung
            //         this.Fi[i] = this.Fi[i] + this.Fe[i]
            //     }
            // }

        }

        return this.Fi;

    }


    //---------------------------------------------------------------------------------------------
    get_knotenfeder_werte(index: number) {
        // je nichtlinearer Richtung: Kennlinie, Ausfall, s und Zustand der Kombination index
        const werte: { nod: number, richtung: number, kennlinie: string, ausfall: number, c: number, starr: boolean, F: number, s: number, zustand: string, ausgefallen: boolean }[] = []
        for (let j = 0; j < 3; j++) {
            if ((this.gesetz[j]?.ist_linear() ?? true) || this.nur_intern(j)) continue
            werte.push({
                nod: this.nod, richtung: j, kennlinie: this.kennlinie[j], ausfall: this.ausfall[j], c: [this.kx, this.kz, this.kphi][j], starr: this.starr[j],
                F: this.F_komb[j][index] ?? 0.0, s: this.s_komb[j][index] ?? 0.0,
                zustand: this.zustand_komb[j][index] ?? '', ausgefallen: !!this.aus_komb[j][index]
            })
        }
        return werte
    }

    //---------------------------------------------------------------------------------------------
    berechneLagerkraefte() {

        let nodi: number

        nodi = this.nod
        // starre Richtung mit Ausfall: die Federkraft ist die Lagerkraft (Summe der Stabendkräfte am Knoten)
        for (let j = 0; j < 3; j++) if (!this.starr[j]) lagerkraft[nodi][j] = lagerkraft[nodi][j] - this.Fi[j]

    }


    //---------------------------------------------------------------------------------------------
    berechneElementlasten(ieload: number) {

        console.log("in FEDER berechneElementlasten")

        if (eload[ieload].art === 8) {              // Knotenverformungen

            if (eload[ieload].node0 === this.nod) {
                eload[ieload].dispL0[0] = eload[ieload].dispx0
                eload[ieload].dispL0[1] = eload[ieload].dispz0
                eload[ieload].dispL0[2] = eload[ieload].phi0
            }

            for (let j = 0; j < 3; j++) {
                let sum = 0.0
                for (let k = 0; k < 3; k++) {
                    sum += this.estm[j][k] * eload[ieload].dispL0[k]
                }
                eload[ieload].el_r[j] = this.starr[j] ? 0.0 : sum     // starr mit Ausfall: steckt in s = u - u0
            }
            console.log("FEDER LASTVEKTOR 8 ", eload[ieload].el_r)
        }
    }
}