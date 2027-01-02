import { msg } from '@lit/localize';
import { CElement, massen_konzentriert, traegheit_abweichung, type TNormalkraftKopplung } from "./element"
import { einspannung_vordehnung, ideell_spannungen, ideell_zeit_vordehnung, spann_anteil_bei, spann_e_bei, spannglied_verlaengerung, vorspann_polynome, waerme_polynome, waerme_schnittgroessen, waerme_spannung_spannglied, type TIdeellSpann, type TIdeellSpannung, type TIdeellTemperatur, type TIdeellWerte, type TIdeellZeit } from "./ideell"
import { relaxation_schritt, T_ENDE } from "./spannstahl_relaxation"

import {
    lagerkraft, kombiTabelle, incr_neq, neq, u_lf, u0_komb, eigenform_container_u, maxValue_komb, maxValue_lf, eigenform_dyn, stabvorverformung_komb, R_internal
} from "./rechnen_system"
import { nelTeilungen, drehmasse, einflusslinien } from "./rechnen_optionen"
import { THIIO_flag, P_delta, stadyn, matprop_flag } from "./rechnen_optionen"
import { node, element, eload, neloads, ntotalEloads, nlastfaelle, nkombinationen, nstabvorverfomungen, stabvorverformung } from "./rechnen_zustand"
import { ist_weglast } from "./rechnen_typen"
import { bau_gelenk_auf, bau_gelenk_zu } from "./kombination_nl"

import { BubbleSort } from "./lib"
import { Federgesetz, erzeuge_federgesetz, get_federkennlinie } from "./federkennlinien"
import { TExtremaElement, TSGPunkt } from "./extremwerte"
import { e_faktor, faktor_nichtlinear, fck_bezug, kriechspannung_pruefen, kriechzahl, schwindmass, type TKriechspannung } from "./kriechen_ec2"

// Daten eines Lastfalls bzw. einer Kombination für die Auswertung der Schnittgrößen entlang des Stabes
interface TSGKontext {
    ielem: number; iLastf: number
    edisp: number[]; edispG: number[]; wL: number; wLG: number; bw: number[]
    NL: number; VL: number; ML: number; normalkraft: number
    kr?: number[][] | null      // Kriechen und Schwinden: Vordehnungen (Verformungsverlauf im Stab)
    // Querschnitt aus Beton und Stahl: Zustand für die Spannungen, an den Stellen wie kr (Abschnitte kr_grenzen)
    kr_i?: { grenzen: number[], eps: number[][], frei: number[][], relax: number[][], cs: number[][] } | null
}

interface TSGWert extends TSGPunkt { disp: number }

export class CTimoshenko_beam extends CElement {

    neqe = 6

    neqeG = 6

    ielem = -1
    nknoten = 2
    isActive = true
    emodul = 0.0
    gmodul = 0.0
    querdehnzahl = 0.0
    schubfaktor = 0.0
    k_0 = 0.0           // Bettungsmodul nach Winkler in kN/m²
    k_1 = 0.0           // Schubbettung (Zwei-Parameter-Modell, Pasternak/Vlasov) in kN, Theorie-Handbuch 10.5–10.9
    wichte = 0.0
    stabgewicht = 0.0   // Area * Wichte
    faktor_dehn = 1.0;
    ks = 0.0
    Iy = 0.0
    area = 0.0
    area_g = 0.0        // Bruttofläche für Eigengewicht und Masse (area ist mit Bewehrung die ideelle Fläche)
    ideell_bs: TIdeellWerte | null = null   // Biegestab mit Bewehrung bzw. Spannglied (ideell.ts)
    spann_ideell: TIdeellSpann[] | null = null   // Spannglieder im Teilelement; null = Vorspannung zentrisch (σ_V A)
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
    sl0 = 0.0   // Stablänge gesamt mit starren Enden
    aL = 0.0   // starres Ende Links
    aR = 0.0   // starres Ende rechts
    achsversatz = [0.0, 0.0, 0.0, 0.0]   // Rubin-Stab mit Schwerachse neben den Knoten: Stabachse ab dem Knoten [x1, z1, x2, z2], global
    dx = 0.0
    dz = 0.0
    normalkraft = 0.0
    lm: number[] = Array(10).fill(-2)
    // Bauzustände (Stufe 6a): Verschiebungen der Freiheitsgrade beim Einbau, Versatz der Stabenden, Zeilen von S·T
    u_akt: number[] = []
    bau_verschoben = false
    bau_versatz: number[] = [0.0, 0.0, 0.0, 0.0]
    bau_lage: number[] = [0.0, 0.0, 0.0, 0.0]
    r_ST: number[][] = []
    gelenk: number[] = [0, 0, 0, 0, 0, 0]
    nGelenke = 0
    // Federgelenke: Feder zwischen Gelenkfreiheitsgrad und Knoten, s = b^T u (u: Freiheitsgrade des Elements)
    // Federgelenke: i = Freigabe 0..5, b = e_G - r_i, s = Federverformung im Elementsinn (b^T u),
    // sigma = +1 am Stabanfang, -1 am Stabende: Kennlinie und Ausgabe beziehen sich auf die Schnittgröße
    // nach Konvention I, F_Kennlinie = sigma·F, s_Kennlinie = sigma·s. cT = beim letzten Aufstellen von estiffG
    // benutzte Tangente, d0 = b^T d0 je vorgegebener Knotenverformung (ieload), s_komb/plast_komb für die Ausgabe
    gelenkfedern: {
        i: number, name: string, b: number[], gesetz: Federgesetz, s: number, sigma: number, c: number, cT: number,
        d0: Map<number, number>, s_komb: number[], plast_komb: boolean[],
        N: number, N_komb: number[], Fy_komb: number[],       // M-N-Interaktion: Normalkraft am Gelenk, wirksame Fließgrenze
        zustand_komb: string[]
    }[] = []
    // Bauzustände (Stufe 6a, Schritt 2): Gelenke, die in einer Bauphase geschlossen (zu) bzw. geöffnet (auf) werden.
    // Geschlossen = sehr steife lineare Feder c zwischen Gelenkfreiheitsgrad und Knoten wie bei den Federgelenken,
    // spannungslos bei s_ref (Federverformung beim Schließen); offen = keine Feder.
    bau_gelenke: { i: number, b: number[], c: number, zu: number, auf: number, zu_ist: boolean, s_ref: number }[] = []
    // Kriechen und Schwinden (Stufe 6b): Abschnitte des Stabes (geteilt an Einzellasten, Bruchteile von sl) mit je
    // drei Stellen (Anfang, Mitte, Ende) für quadratische Verläufe; kr_eps = [ε0, γ0, κ0] je Stelle (Vordehnung, Gleitung,
    // Vorkrümmung), Spannungsgeschichte als Zuwächse der Schnittgrößen [N, V, M] an denselben Stellen mit dem Betonalter
    // tau, Einspannkräfte kr_r (lokal) der Vordehnungen, kr_phih = φ des laufenden Schritts (Zuwachs ab Schrittmitte),
    // kr_S = Stabendkräfte des Betons (lokal), kr_Sn = am Schrittanfang
    kr_T_ein = 0.0
    kr_grenzen: number[] = [0.0, 1.0]
    kr_eps: number[][] = [[], [], []]
    kr_sek: number[][] = [[], [], []]
    kr_hist: { tau: number, s: number[][], last: boolean }[] = []   // last: aus Lasten bzw. Systemänderung
    kr_ueber: TKriechspannung | null = null      // Betondruckspannung über 0,45 f_ck(t0) bei Belastungsbeginn, größte Überschreitung
    kr_r: number[] = new Array(6).fill(0.0)
    kr_ks: number[][] = [[], []]                 // nichtlineares Kriechen: k_σ am oberen und unteren Rand je Stelle, Druck positiv
    kr_g: number[] = []                          // Faktor φ_nl / φ je Stelle (linear: 1)
    kr_g_max = 1.0                               // größter Faktor, mit dem gerechnet wurde, und größtes k_σ dazu (Hinweis)
    kr_ks_max = 0.0
    kr_phih = 0.0
    // Anteil von Bettung und Schubbettung an estm (lokal): der Boden kriecht nicht, er bleibt beim Kriechen ohne 1/(1 + φ_h)
    estmB: number[][] = Array.from(Array(6), () => new Array(6).fill(0.0))
    kr_tau_mitte = 0.0              // Betonalter in der Mitte des laufenden Schritts (geometrisches Mittel)
    kr_S: number[] = new Array(6).fill(0.0)
    kr_Sn: number[] = new Array(6).fill(0.0)
    kr_schwind_vor = false
    kr_et: number[][] = [[], [], []]   // E(t): seit dem letzten Merken angesetzte Vordehnungen (E/E(t) - 1)·Δ/E
    // Querschnitt aus Beton und Stahl (ideell_bs): Der Beton kriecht und schwindet, der Stahl nicht. kr_frei = freie Dehnung
    // des Betons [e0, γ, k0] je Stelle; kr_eps folgt daraus (kr_ideell_vordehnung). Die Spannungsgeschichte steht hier als
    // elastische Dehnung des Betons [ε, V, κ]. Der Zuwachs im laufenden Schritt geht nicht über den effektiven Modul, sondern
    // als freie Dehnung ein (Fixpunkt, kr_ideell_korrektur), weil der Stahl seine Steifigkeit behält.
    kr_frei: number[][] = [[], [], []]
    kr_phi_i: number[] = []         // φ des laufenden Schritts je Stelle (statt kr_phih)
    kr_im: number[][] = [[], [], []]     // im laufenden Schritt angesetztes Kriechen des Zuwachses
    kr_dt = 0.0                     // Dauer des laufenden Schritts [Tage]
    kr_relax: number[][] = []       // je Spannglied und Stelle: Relaxationsverlust [kN/m²], am Schrittanfang kr_relax_n
    kr_relax_n: number[][] = []
    kr_sp_n: number[][] = []        // je Spannglied und Stelle: σ_p ohne Relaxationsverlust am Schrittanfang
    kr_cs: number[][] = []          // je Spannglied und Stelle: Änderung von σ_p aus Kriechen und Schwinden
    bau_akt_komb: (number[] | null)[] = []      // je Kombination: Verschiebung beim Einbau (lokal u1, w1, u2, w2) oder null
    // dazu die starren Enden beim Einbau: Knoten 1 und 2 (Richtungen des Knotens) und Drehung der Stabachse
    bau_akt_starr_komb: ({ u: number[], w: number[], phi: number } | null)[] = []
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
    transF: number[][] = []       // Transformation von lokal nach global = transU ^T
    TfG2L: number[][] = []        // Transformation der Kraefte von global nach lokal

    estiffG: number[][] = []      // globale Elementsteigkeitsmatrix mit Berücksichtigung der Gelenke
    emassG: number[][] = []      // globale Elementmassenmatrix mit Berücksichtigung der Gelenke


    u: number[] = Array(10)        // Verformungen global
    edispL: number[] = Array(6)    // Verformungen lokal
    edisp0: number[] = Array(6).fill(0.0)   // Vorverformungen
    edispv0: number[] = Array(6).fill(0.0)   // Stabvorverformungen

    F: number[] = Array(10)        // Stabendgrößen nach WGV im globalen Koordinatensystem
    FL: number[] = Array(6)        // Stabendgrößen nach KGV im lokalen Koordinatensystem
    FL_lf: number[][] = []         // FL je Lastfall (Th. I. O.), für die Zustandslinien der starren Enden
    FL_komb: number[][] = []       // FL je Kombination (Th. II. O. bzw. nichtlinear)
    // Th. II. O.: Abtriebskraft an den starren Enden, Moment N·a·φ am Knoten (Theorie-Handbuch 11.2)
    k_starr = [0.0, 0.0]           // N·a_L, N·a_R in der zuletzt aufgestellten Steifigkeitsmatrix
    phi0_starr = [0.0, 0.0]        // Drehung der starren Enden aus Schiefstellung und Stabvorverformung
    M_starr = [0.0, 0.0]           // N·a·φ der letzten Rückrechnung
    M_starr_komb: number[][] = []  // je Kombination, für die Zustandslinien der starren Enden
    Fe: number[] = Array(10).fill(0.0)       // Vorverformungen aus Schiefstellung 1. Eigenwert
    FeVor: number[] = Array(10)    // Vorverformungen aus Stabschiefstellung

    N_ = [] as number[][]          // Schnittgrößen entlang Stab, lokal
    V_ = [] as number[][]
    M_ = [] as number[][]
    u_ = [] as number[][]          // Verformungen entlang Stab, lokale Richtung
    w_ = [] as number[][]
    phi_ = [] as number[][]
    bettung_ = [] as number[][]

    u_starr = [] as number[][]          // Verformungen bei starren Enden, Richtungen des Knotens (gedrehtes Lager)
    w_starr = [] as number[][]
    phi_starr = [] as number[][]


    N_komb = [] as number[][]         // Schnittgrößen entlang Stab, lokal, aus Kombinationen
    V_komb = [] as number[][]
    M_komb = [] as number[][]
    u_komb = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    uG_komb = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    w_komb = [] as number[][]
    wG_komb = [] as number[][]
    phi_komb = [] as number[][]
    phiG_komb = [] as number[][]
    bettung_komb = [] as number[][]

    u_komb_starr = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    uG_komb_starr = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    w_komb_starr = [] as number[][]
    wG_komb_starr = [] as number[][]
    phi_komb_starr = [] as number[][]         // Verformungen entlang Stab, lokale Richtung
    phiG_komb_starr = [] as number[][]         // Verformungen entlang Stab, lokale Richtung


    sg_kontext_lf: (TSGKontext | undefined)[] = []      // je Lastfall (Th. I. O.), für sg_punkt()
    sg_kontext_komb: (TSGKontext | undefined)[] = []    // je Kombination (Th. II. O. bzw. nichtlinear)
    extrema: (TExtremaElement | undefined)[] = []      // Extremwerte je lf_index, siehe extremwerte.ts

    Nb_komb = [] as number[][]         // Bemessungs(Nachweis)-Schnittgrößen entlang Stab, lokal, aus Kombinationen
    Vb_komb = [] as number[][]

    NL: number = 0.0
    VL: number = 0.0
    ML: number = 0.0
    uL: number = 0.0
    wL: number = 0.0
    phiL: number = 0.0
    NR = 0.0

    nTeilungen = 10;
    x_: number[] = []


    ich_bin(_ielem: number) {
    }


    //---------------------------------------------------------------------------------------------
    reset_element(): void {   // zu Beginn jeder Kombination aufrufen
        this.normalkraft = 0.0
        this.Fe.fill(0.0)
        this.phi0_starr.fill(0.0)
        for (const f of this.gelenkfedern) {
            f.gesetz.anfangszustand()
            f.s = 0.0
            f.N = 0.0
        }
    }

    //---------------------------------------------------------------------------------------------
    bestaetigen_schritt(): void {
        for (const f of this.gelenkfedern) {
            if (f.gesetz.ist_linear()) continue
            f.gesetz.setze_normalkraft?.(f.N)
            f.gesetz.bestaetigen(f.sigma * f.s)
        }
    }

    //---------------------------------------------------------------------------------------------
    wirkt_linear(): boolean {        // Gelenke mit Bauphase sind lineare steife Federn
        return this.gelenkfedern.every((f) => f.gesetz.ist_linear())
    }

    //---------------------------------------------------------------------------------------------
    feder_zustaende(): { stelle: string, zustand: string }[] {
        // Stelle ohne Elementnamen (setzt der Aufrufer davor): Na, Va, Ma, Ne, Ve, Me
        return this.gelenkfedern.filter((f) => !f.gesetz.ist_linear())
            .map((f) => ({ stelle: ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me'][f.i], zustand: f.gesetz.zustand?.() ?? '' }))
    }

    //---------------------------------------------------------------------------------------------
    // Federgesetz im Elementsinn: F = sigma·F_K(sigma·s), c_T = F_K'(sigma·s)
    // Normalkraft N (Konvention I, Zug positiv) für die M-N-Interaktion vorher setzen
    private feder_kraft(f: { gesetz: Federgesetz, sigma: number, N: number }, s: number): number {
        f.gesetz.setze_normalkraft?.(f.N)
        return f.sigma * f.gesetz.kraft(f.sigma * s)
    }
    protected feder_tangente(f: { gesetz: Federgesetz, sigma: number, N: number }, s: number): number {
        f.gesetz.setze_normalkraft?.(f.N)
        return f.gesetz.tangente(f.sigma * s)
    }

    //---------------------------------------------------------------------------------------------
    setQuerschnittsdaten(emodul: number, Iy: number, area: number, wichte: number, ks: number, querdehnzahl: number, schubfaktor: number,
        height: number, zso: number, alphaT: number) {

        this.emodul = emodul
        this.Iy = Iy
        this.area = area
        this.area_g = area
        this.wichte = wichte
        this.ks = ks
        this.querdehnzahl = querdehnzahl
        this.schubfaktor = schubfaktor
        this.h = height
        this.zso = zso
        this.alphaT = alphaT
    }

    // ideelle Querschnittswerte (nach setQuerschnittsdaten); mit_spannglied: Vorspannung über die Spannglieder
    set_ideell(w: TIdeellWerte, mit_spannglied: boolean) {
        this.ideell_bs = w
        this.area = w.A
        this.Iy = w.I
        this.spann_ideell = mit_spannglied ? w.spann : null
    }

    // Zahl der inneren Freiheitsgrade (Unterklassen, z. B. Schichtenstab); der Timoshenko-Stab hat keine
    anzahl_innere_fg(): number { return 0 }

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

        this.achsversatz = element[ielem].achsversatz.slice()
        this.x1 = x1 = node[this.nod1].x + this.achsversatz[0];
        this.x2 = x2 = node[this.nod2].x + this.achsversatz[2];
        this.z1 = z1 = node[this.nod1].z + this.achsversatz[1];
        this.z2 = z2 = node[this.nod2].z + this.achsversatz[3];

        this.aL = element[ielem].aL
        this.aR = element[ielem].aR
        this.k_0 = element[ielem].k_0
        this.k_1 = element[ielem].k_1 ?? 0.0
        this.bau_versatz = [0.0, 0.0, 0.0, 0.0]
        this.bau_lage = [0.0, 0.0, 0.0, 0.0]

        this.dx = x2 - x1;
        this.dz = z2 - z1;
        this.sl0 = Math.sqrt(this.dx * this.dx + this.dz * this.dz)
        this.sl = Math.sqrt(this.dx * this.dx + this.dz * this.dz) - this.aL - this.aR;      // elastische Stablänge

        if (this.sl < 1e-12) {
            alert(msg('Länge von Element') + " " + String(ielem + 1) + " " + msg('ist null'))
            return;
        }


        this.cosinus = this.dx / this.sl0
        this.sinus = this.dz / this.sl0

        this.alpha = Math.atan2(this.dz, this.dx) // *180.0/Math.PI
        console.log("sl = ", ielem, this.sl, this.alpha)

        this.normalkraft = 0.0

        this.lm[0] = node[this.nod1].L[0];
        this.lm[1] = node[this.nod1].L[1];
        this.lm[2] = node[this.nod1].L[2];
        this.lm[3] = node[this.nod2].L[0];
        this.lm[4] = node[this.nod2].L[1];
        this.lm[5] = node[this.nod2].L[2];

        this.nGelenke = 0
        let ind = 0;
        for (let i = 0; i < 6; i++) {
            this.gelenk[i] = element[ielem].gelenk[i]
            if (this.gelenk[i] > 0) {
                this.nGelenke++;
                ind++;
                this.neqeG++;
                this.lm[ind + 5] = neq;
                incr_neq();
            }
        }

        // innere Freiheitsgrade (Schichtenstab): eigene Gleichungen hinter den Gelenken, ohne Transformation
        for (let i = 0; i < this.anzahl_innere_fg(); i++) {
            this.lm[this.neqeG] = neq
            this.neqeG++
            incr_neq()
        }

        console.log("neqeG ", this.neqeG)
        console.log("lm() von Element ", ielem, this.lm)

        this.estm = Array.from(Array(6), () => new Array(6));
        this.estmL2 = Array.from(Array(6), () => new Array(6));
        this.ksig = Array.from(Array(6), () => new Array(6));
        this.estiff_sig = Array.from(Array(this.neqeG), () => new Array(this.neqeG));

        this.transU = Array.from(Array(6), () => new Array(this.neqeG).fill(0.0));
        this.transF = Array.from(Array(this.neqeG), () => new Array(6).fill(0.0));
        this.TfG2L = Array.from(Array(6), () => new Array(this.neqe).fill(0.0));

        this.estiffG = Array.from(Array(this.neqeG), () => new Array(this.neqeG).fill(0.0));

        if (stadyn > 0) {
            this.emass = Array.from(Array(6), () => new Array(6));
            this.emassG = Array.from(Array(this.neqeG), () => new Array(this.neqeG));
            this.mue = this.wichte * this.area_g / 10   // in Tonnen/m
            this.mass_gesamt = this.mue * this.sl
        }

        this.transformation_aufstellen()

        // Federgelenke: b = e_G - r_i, r_i = ursprüngliche Zeile i von S·T (vor dem Ersetzen durch das Gelenk)
        this.gelenkfedern = []
        {
            const r = this.r_ST
            let indG = 5
            for (let i = 0; i < 6; i++) {
                if (this.gelenk[i] <= 0) continue
                indG++
                const kennlinie = get_federkennlinie(element[ielem].feder[i])
                if (!kennlinie) continue
                const b = new Array(this.neqeG).fill(0.0)
                const off = i < 3 ? 0 : 3
                for (let j = 0; j < 3; j++) b[off + j] = -r[i][j]
                b[indG] = 1.0
                this.gelenkfedern.push({
                    i: i, name: kennlinie.name, b: b, gesetz: erzeuge_federgesetz(kennlinie, matprop_flag > 0), s: 0.0,
                    sigma: i < 3 ? 1.0 : -1.0, c: kennlinie.c, cT: kennlinie.c, d0: new Map(), s_komb: [], plast_komb: [],
                    N: 0.0, N_komb: [], Fy_komb: [], zustand_komb: []
                })
            }
        }
        this.u_akt = new Array(this.neqeG).fill(0.0)
        this.bau_gelenke = []
        if (matprop_flag > 0 && bau_gelenk_zu[ielem]) {
            const r = this.r_ST
            let indG = 5
            for (let i = 0; i < 6; i++) {
                if (this.gelenk[i] <= 0) continue
                indG++
                const zu = bau_gelenk_zu[ielem][i], auf = bau_gelenk_auf[ielem][i]
                if (zu < 0 && auf < 0) continue
                const b = new Array(this.neqeG).fill(0.0)
                const off = i < 3 ? 0 : 3
                for (let j = 0; j < 3; j++) b[off + j] = -r[i][j]
                b[indG] = 1.0
                this.bau_gelenke.push({ i: i, b: b, c: 0.0, zu: zu, auf: auf, zu_ist: false, s_ref: 0.0 })
            }
        }

        {   // auch gebettete Balken mit voller Ausgabeteilung (früher nur Anfang und Ende)
            // Voreinstellung gilt für den ganzen Eingabestab: Teilelemente erhalten anteilig weniger
            // Ausgabestellen (Abstand höchstens dx = L_Stab / nelTeilungen, mindestens ein Intervall)
            this.nTeilungen = Math.max(1, Math.ceil(nelTeilungen * element[ielem].teil_anteil - 1e-6))
            if (einflusslinien) this.nTeilungen = Math.max(4, this.nTeilungen)     // Größtwerte der Ordinaten (einflusslinien.ts)

            this.x_ = Array(this.nTeilungen + 1)

            const delta_x = this.sl / this.nTeilungen                    //erstmal normal mit nTeilungen Stab teilen
            let xx = 0.0
            let j = 1
            for (let i = 0; i <= this.nTeilungen; i++) {
                this.x_[i] = xx
                xx = xx + delta_x
            }

            let sort = 0
            let nelTeilungenNeu = this.nTeilungen + 1
            for (let ieload = 0; ieload < ntotalEloads; ieload++) {                   //jetzt zusaetzliche Teilungspunkte fuer die jeweilige Einzellast, falls xP in x_ nicht enthalten ist
                if (eload[ieload].element === ielem && (eload[ieload].art === 6)) {

                    if (Math.abs(this.x_[0] - eload[ieload].x) < 0.0000001) continue;  // nichts zu tun wenn Last am Anfang oder Ende des Stabs angreift
                    if (Math.abs(this.x_[this.nTeilungen] - eload[ieload].x) < 0.0000001) continue;

                    let nn = 0
                    for (j = 0; j < nelTeilungenNeu; j++) {     // bei erster und letzter Stelle braucht nichts eingefügt zu werden
                        if (Math.abs(this.x_[j] - eload[ieload].x) < 0.0000001) { //xP schon in x_ enthalten, also xP nur 1mal hinzufuegen
                            nn = 1
                        }
                    }

                    if (nn === 1) {
                        for (j = this.nTeilungen; j < nelTeilungenNeu; j++) {
                            if (Math.abs(this.x_[j] - eload[ieload].x) < 0.0000001) { //xP schon 2mal in x_ enthalten
                                nn = 0
                            }
                        }
                        if (nn === 1) {
                            nelTeilungenNeu++;
                            this.x_.push(eload[ieload].x)
                            sort = 1
                        }
                    }
                    else if (nn === 0) {                   //xP war nicht enthalten,deshalb jetzt xP 2mal zu x_ dazu fuegen
                        nn = 2
                        nelTeilungenNeu += 2
                        this.x_.push(eload[ieload].x)
                        this.x_.push(eload[ieload].x)
                        sort = 1
                    }

                }
            }
            console.log("vor BUBBLESORT", this.x_)

            if (sort > 0) BubbleSort(this.x_);

            console.log("nach BUBBLESORT", this.x_)

            this.nTeilungen = nelTeilungenNeu
        }

        if (THIIO_flag === 0) {
            this.N_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.V_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.M_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.u_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.w_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.phi_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));
            this.bettung_ = Array.from(Array(n), () => new Array(this.nTeilungen).fill(0.0));

            this.u_starr = Array.from(Array(n), () => new Array(2).fill(0.0));
            this.w_starr = Array.from(Array(n), () => new Array(2).fill(0.0));
            this.phi_starr = Array.from(Array(n), () => new Array(2).fill(0.0));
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
            this.phiG_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.bettung_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));

            this.u_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));
            this.uG_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));
            this.w_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));
            this.wG_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));
            this.phi_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));
            this.phiG_komb_starr = Array.from(Array(nkombinationen), () => new Array(2).fill(0.0));

            this.Nb_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
            this.Vb_komb = Array.from(Array(nkombinationen), () => new Array(this.nTeilungen).fill(0.0));
        }

        this.berechneLokaleElementsteifigkeitmatrix()
        // Gelenke mit Bauphase: Zustand im Endsystem, c aus der eben berechneten estm (vorher fehlte sie, c war dann
        // 10^6 statt 10^6 · 4EI/L, zu weich für die Eigenwerte bei „statisch + Erdbeben“)
        if (this.bau_gelenke.length > 0) this.bau_gelenk_anfang(false)

        // Eigengewicht
        this.stabgewicht = this.area_g * this.wichte
        if (einflusslinien) this.stabgewicht = 0.0
        eload[ielem].pL = this.stabgewicht
        eload[ielem].pR = this.stabgewicht

        if (stadyn > 0) this.berechneLokaleElementmassenmatrix();
    }




    //---------------------------------------------------------------------------------------------
    // Transformation Knoten -> elastische Stabenden (transU, transF = transU^T, TfG2L) aus Richtung,
    // starren Enden und dem Versatz der Stabenden gegenüber den Knoten (Bauzustände, bau_versatz).
    // Stabende = Knoten + e (global), Verschiebung des Stabendes u_e = u + φ·e_z, w_e = w - φ·e_x,
    // lokal: u' = c u_e + s w_e -> Beiwert von φ: α = c e_z - s e_x, w' -> β = -s e_z - c e_x
    // (Masterarbeit Bauzustände Gl. 4.16). Ohne Versatz e = a_L·(c, s) bzw. -a_R·(c, s): α = 0, β = -a_L bzw. a_R.
    transformation_aufstellen() {

        for (const zeile of this.transU) zeile.fill(0.0)
        for (const zeile of this.transF) zeile.fill(0.0)
        for (const zeile of this.TfG2L) zeile.fill(0.0)

        const c = this.cosinus, s = this.sinus
        const e1x = this.bau_versatz[0] + this.achsversatz[0] + this.aL * c, e1z = this.bau_versatz[1] + this.achsversatz[1] + this.aL * s
        const e2x = this.bau_versatz[2] + this.achsversatz[2] - this.aR * c, e2z = this.bau_versatz[3] + this.achsversatz[3] - this.aR * s
        const a1 = c * e1z - s * e1x, b1 = -s * e1z - c * e1x
        const a2 = c * e2z - s * e2x, b2 = -s * e2z - c * e2x

        let cophi = node[this.nod1].co
        let siphi = node[this.nod1].si

        const t00 = this.cosinus * cophi - this.sinus * siphi
        const t01 = this.sinus * cophi + this.cosinus * siphi
        const t10 = -t01
        const t11 = t00

        cophi = node[this.nod2].co
        siphi = node[this.nod2].si

        const t33 = this.cosinus * cophi - this.sinus * siphi
        const t34 = this.sinus * cophi + this.cosinus * siphi
        const t43 = -t34
        const t44 = t33

        // ursprüngliche Zeilen von S·T (für die Federgelenke)
        this.r_ST = [
            [t00, t01, a1], [t10, t11, b1], [0.0, 0.0, 1.0],
            [t33, t34, a2], [t43, t44, b2], [0.0, 0.0, 1.0]]

        let ind = 5
        for (let i = 0; i < 6; i++) {
            const off = i < 3 ? 0 : 3
            if (this.gelenk[i] > 0) {
                ind++
                this.transU[i][ind] = 1.0
                this.transF[ind][i] = 1.0
            } else {
                for (let j = 0; j < 3; j++) {
                    this.transU[i][off + j] = this.r_ST[i][j]
                    this.transF[off + j][i] = this.r_ST[i][j]
                }
            }
        }

        // Kraefte global am Knoten -> lokal am elastischen Stabende: TfG2L = S^-T * T (S = starres Ende bzw. Versatz).
        // Unabhaengig von den Gelenken immer voll besetzt, da Fx, Fz auch bei N- oder V-Gelenk
        // Anteile der jeweils anderen lokalen Kraft enthalten (schräger Stab, gedrehtes Lager).
        this.TfG2L[0][0] = t00
        this.TfG2L[0][1] = t01
        this.TfG2L[1][0] = t10
        this.TfG2L[1][1] = t11
        this.TfG2L[2][0] = -(a1 * t00 + b1 * t10)
        this.TfG2L[2][1] = -(a1 * t01 + b1 * t11)
        this.TfG2L[2][2] = 1.0

        this.TfG2L[3][3] = t33
        this.TfG2L[3][4] = t34
        this.TfG2L[4][3] = t43
        this.TfG2L[4][4] = t44
        this.TfG2L[5][3] = -(a2 * t33 + b2 * t43)
        this.TfG2L[5][4] = -(a2 * t34 + b2 * t44)
        this.TfG2L[5][5] = 1.0
    }

    //---------------------------------------------------------------------------------------------
    // Bauzustände (Stufe 6a): Einbau in die Lage zum Zeitpunkt des Einbaus. u = globaler Verschiebungsvektor,
    // lage = [x1, z1, x2, z2]-Verschiebungen der Stabenden gegenüber der Sollgeometrie (global),
    // versatz = Versatz der Stabenden gegenüber den Knoten (lage minus Bezugslage des Knotens).
    // Der Stab ist beim Einbau spannungslos: die Stabkräfte entstehen nur aus u - u_akt.
    einbauen(u: number[], lage: number[], versatz: number[]) {
        this.geometrie_setzen(lage, versatz)
        for (let j = 0; j < this.neqeG; j++) {
            const ieq = this.lm[j]
            this.u_akt[j] = ieq >= 0 ? u[ieq] : 0.0
        }
        this.bau_verschoben = this.u_akt.some((v) => v !== 0.0)
        for (const f of this.gelenkfedern) { f.gesetz.anfangszustand(); f.s = 0.0; f.N = 0.0 }
        this.normalkraft = 0.0
        this.Fe.fill(0.0)
        this.phi0_starr.fill(0.0)
    }

    // zurück auf die Sollgeometrie ohne Vorverschiebung (zu Beginn jeder Kombination)
    bau_zuruecksetzen() {
        const null4 = [0.0, 0.0, 0.0, 0.0]
        if (this.bau_versatz.some((v) => v !== 0.0) || this.bau_lage.some((v) => v !== 0.0)) this.geometrie_setzen(null4, null4)
        if (this.bau_verschoben) { this.u_akt.fill(0.0); this.bau_verschoben = false }
    }

    // Gelenke mit Bauphase: Zustand zu Beginn (gestaffelt: vor der ersten Phase) bzw. im Endsystem
    bau_gelenk_anfang(gestaffelt: boolean) {
        for (const g of this.bau_gelenke) {
            // c = 10^6 · Steifigkeit des Stabendes in dieser Richtung (z. B. 4EI/L beim Momentengelenk)
            const k = Math.abs(this.estm[g.i]?.[g.i] ?? 0.0)
            g.c = 1.0e6 * (Number.isFinite(k) && k > 0.0 ? k : 1.0)
            g.zu_ist = gestaffelt ? (g.auf >= 0 && (g.zu < 0 || g.auf < g.zu)) : (g.zu >= 0 && (g.auf < 0 || g.zu > g.auf))
            g.s_ref = 0.0
        }
    }

    // Systemänderung der Bauphase k: Gelenke schließen (spannungslos in der aktuellen Lage) bzw. öffnen.
    // u = null: nur schalten (Endsystem der Kette). Rückgabe true, wenn sich etwas geändert hat.
    // faktoren: Faktoren der Lastfälle bis zum Ende der vorigen Bauphase; vorgegebene Knotenverformungen an einem
    // gehaltenen Freiheitsgrad stehen nicht in u, sondern als Elementlast (art 8) d0, die Feder sieht b^T (u + d0)
    bau_gelenk_anwenden(k: number, u: number[] | null, faktoren: number[] | null): boolean {
        let geaendert = false
        for (const g of this.bau_gelenke) {
            if (g.zu === k && !g.zu_ist) {
                g.zu_ist = true
                g.s_ref = 0.0
                if (u) for (let j = 0; j < this.neqeG; j++) {
                    const ieq = this.lm[j]
                    if (ieq >= 0) g.s_ref += g.b[j] * (u[ieq] - (this.bau_verschoben ? this.u_akt[j] : 0.0))
                }
                if (u && faktoren) {
                    for (let ieload = 0; ieload < neloads; ieload++) {
                        if (eload[ieload].element !== this.ielem || eload[ieload].art !== 8) continue
                        const f = faktoren[eload[ieload].lf - 1] ?? 0.0
                        if (f === 0.0) continue
                        const off = (eload[ieload].node0 === this.nod1) ? 0 : 3
                        const d0 = [eload[ieload].dispx0, eload[ieload].dispz0, eload[ieload].phi0]
                        for (let j = 0; j < 3; j++) g.s_ref += g.b[off + j] * d0[j] * f
                    }
                }
                geaendert = true
            }
            if (g.auf === k && g.zu_ist) { g.zu_ist = false; geaendert = true }
        }
        return geaendert
    }

    //---------------------------------------------------------------------------------------------
    // Kriechen und Schwinden nach EC 2 (Stufe 6b), Verfahren der Anfangsdehnungen: je Zeitschritt
    // Δε_cc = Σ ΔN_i/EA·[φ(t1,τ_i) - φ(t0,τ_i)]/1,05 (ebenso γ mit V/GA_s, κ mit M/EI) aus der Spannungsgeschichte,
    // dazu der Zuwachs des laufenden Schritts mit φ(t1, Schrittmitte) implizit (effektiver Modul K/(1 + φ_h)).
    kr_aktiv(): boolean {
        return !!this.kr_beton && (this.kr_beton.kriechen || this.kr_beton.schwinden || this.hat_relaxation())
    }
    // Spannglied im Verbund mit Relaxation: braucht auch ohne Kriechen und Schwinden Zeitschritte
    hat_relaxation(): boolean {
        if (!this.ideell_bs || !this.spann_ideell) return false
        for (const sp of this.spann_ideell) {
            if (!sp.ohne_verbund && sp.relaxation && sp.fpk > 0.0) return true
        }
        return false
    }
    kr_ideell(): boolean { return !!this.ideell_bs && this.kr_aktiv() }
    // Feld, in dem die freien Dehnungen des Betons gesammelt werden
    private kr_freie_dehnung(): number[][] {
        if (this.ideell_bs) return this.kr_frei
        return this.kr_eps
    }
    protected kr_alter(T: number): number {
        return this.kr_beton!.alter_einbau + T - this.kr_T_ein
    }
    // Stellen x (3 je Abschnitt), am Abschnittsende links der Einzellast
    private kr_stellen(): number[] {
        const x: number[] = [], L = this.sl
        for (let j = 0; j + 1 < this.kr_grenzen.length; j++) {
            const a = this.kr_grenzen[j] * L, e = this.kr_grenzen[j + 1] * L
            x.push(a, 0.5 * (a + e), j + 2 < this.kr_grenzen.length ? e - 1e-9 * L : e)
        }
        return x
    }
    kr_anfang(T_ein: number) {
        this.kr_T_ein = T_ein
        const g = new Set<number>([0.0, 1.0])
        for (let ie = 0; ie < neloads; ie++) {
            if (eload[ie].element !== this.ielem || eload[ie].art !== 6 || this.sl <= 0.0) continue
            const xi = eload[ie].x / this.sl
            if (xi > 1e-6 && xi < 1.0 - 1e-6) g.add(Math.round(xi * 1e9) / 1e9)
        }
        this.kr_grenzen = [...g].sort((a, b) => a - b)
        const n = 3 * (this.kr_grenzen.length - 1)
        this.kr_eps = [0, 1, 2].map(() => new Array(n).fill(0.0))
        this.kr_sek = [0, 1, 2].map(() => new Array(n).fill(0.0))
        this.kr_et = [0, 1, 2].map(() => new Array(n).fill(0.0))
        this.kr_r.fill(0.0); this.kr_S.fill(0.0); this.kr_Sn.fill(0.0)
        this.kr_frei = [0, 1, 2].map(() => new Array(n).fill(0.0))
        this.kr_im = [0, 1, 2].map(() => new Array(n).fill(0.0))
        this.kr_phi_i = new Array(n).fill(0.0)
        const n_spann = this.ideell_bs ? this.ideell_bs.spann.length : 0
        const leer = () => Array.from({ length: n_spann }, () => new Array(n).fill(0.0))
        this.kr_relax = leer(); this.kr_relax_n = leer(); this.kr_sp_n = leer(); this.kr_cs = leer()
        this.kr_hist = []
        this.kr_ueber = null
        this.kr_ks = [new Array(n).fill(0.0), new Array(n).fill(0.0)]
        this.kr_g = new Array(n).fill(1.0)
        this.kr_g_max = 1.0; this.kr_ks_max = 0.0
        this.kr_phih = 0.0
        this.kr_schwind_vor = !!this.kr_beton?.schwinden_vor_einbau
    }
    private kr_schnittgroessen(ikomb: number): number[][] {
        const ctx = this.sg_kontext(this.ielem, ikomb)
        const xs = this.kr_stellen()
        const s = [0, 1, 2].map(() => new Array(xs.length).fill(0.0))
        for (let i = 0; i < xs.length; i++) {
            const p = this.sg_wert(ctx, xs[i], 0, NaN)
            s[0][i] = p.N; s[1][i] = p.V; s[2][i] = p.M
        }
        if (this.ideell_bs) this.kr_betondehnungen(s, xs, ikomb)
        return s
    }
    // Querschnitt aus Beton und Stahl: statt N und M die elastische Dehnung und Krümmung des Betons (ersetzt s[0] und s[2])
    private kr_betondehnungen(s: number[][], xs: number[], ikomb: number) {
        const EA = this.emodul * this.area * this.faktor_dehn, EI = this.emodul * this.Iy
        for (let i = 0; i < xs.length; i++) {
            const { NV, MV } = this.vorspann_schnittgroessen(ikomb, xs[i])
            s[0][i] = (s[0][i] - NV) / EA + this.kr_eps[0][i] - this.kr_frei[0][i]
            s[2][i] = (s[2][i] - MV) / EI + this.kr_eps[2][i] - this.kr_frei[2][i]
        }
    }
    // Schnittgrößen aus der Vordehnung der Spannglieder und der größeren Wärmedehnung des Stahls in der Kombination ikomb (Index ab 0) an der Stelle x
    private vorspann_schnittgroessen(ikomb: number, x: number): { NV: number, MV: number } {
        let NV = 0.0, MV = 0.0
        const sigma = this.vorspannungen(ikomb)
        for (let j = 0; j < sigma.length; j++) {
            const sp = this.ideell_bs!.spann[j]
            const N = sigma[j] * sp.Ap * spann_anteil_bei(this.ideell_bs!, j, x, this.sl)
            NV += N
            MV += N * spann_e_bei(this.ideell_bs!, j, x, this.sl)
        }
        const temp = this.temperatur_kombination(ikomb)
        if (temp) {
            const w = waerme_schnittgroessen(this.ideell_bs!, temp, x, this.sl)
            NV += w.NV
            MV += w.MV
        }
        return { NV, MV }
    }
    // σ_p0 je Spannglied [kN/m²] mit den Faktoren der Kombination ikomb
    private vorspannungen(ikomb: number): number[] {
        const summe: number[] = this.ideell_bs!.spann.map(() => 0.0)
        if (!this.spann_ideell) return summe
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.art !== 9) continue
            const f = kombiTabelle[ikomb]?.[l.lf - 1] ?? 0.0
            for (let j = 0; j < summe.length; j++) {
                if (l.spannglied === '' || l.spannglied === this.ideell_bs!.spann[j].name) summe[j] += f * l.sigmaV
            }
        }
        return summe
    }
    // σ_p je Spannglied und Stelle ohne den Relaxationsverlust; s = elastische Dehnungen des Betons an den Stellen xs
    private kr_spannung_spannglied(s: number[][], xs: number[], ikomb: number): number[][] {
        const w = this.ideell_bs!
        const sigma0 = this.vorspannungen(ikomb)
        const temp = this.temperatur_kombination(ikomb)
        const erg: number[][] = []
        for (let j = 0; j < w.spann.length; j++) {
            const Ep = w.Es_p[j] * 1000.0
            const zeile: number[] = []
            for (let i = 0; i < xs.length; i++) {
                const e = spann_e_bei(w, j, xs[i], this.sl)
                const dehnung = s[0][i] + this.kr_frei[0][i] + (s[2][i] + this.kr_frei[2][i]) * e
                let sigma = sigma0[j] * spann_anteil_bei(w, j, xs[i], this.sl) + Ep * dehnung
                if (temp) sigma += waerme_spannung_spannglied(w, temp, j, xs[i], this.sl)
                zeile.push(sigma)
            }
            erg.push(zeile)
        }
        return erg
    }
    // kr_eps = Vordehnung und Vorkrümmung des ganzen Querschnitts aus der freien Dehnung des Betons und der Relaxation
    private kr_ideell_vordehnung() {
        const xs = this.kr_stellen()
        for (let i = 0; i < xs.length; i++) {
            const relax = this.kr_relax.map((r) => r[i])
            const v = ideell_zeit_vordehnung(this.ideell_bs!, xs[i], this.sl, this.kr_frei[0][i], this.kr_frei[2][i], relax)
            this.kr_eps[0][i] = v.eps
            this.kr_eps[1][i] = this.kr_frei[1][i]
            this.kr_eps[2][i] = v.kap
        }
    }
    // Querschnitt aus Beton und Stahl, nach jeder Gleichgewichtsrechnung im laufenden Schritt: Kriechen des Zuwachses ab der
    // Schrittmitte und Relaxation mit den neuen Spannungen ansetzen (Fixpunkt); Rückgabe = größte relative Änderung
    kr_ideell_korrektur(ikomb: number): number {
        if (!this.kr_ideell()) return 0.0
        const xs = this.kr_stellen()
        const s = this.kr_schnittgroessen(ikomb)
        const sp = this.kr_spannung_spannglied(s, xs, ikomb)
        const c = this.kr_nachgiebigkeit()
        const h = [1.0, 1.0, Math.max(this.h, 0.01)]       // Krümmung mal Höhe: vergleichbar mit einer Dehnung
        let dmax = 0.0, gmax = 1.0e-9
        for (let k = 0; k < 3; k++) for (let i = 0; i < xs.length; i++) {
            const ziel = this.kr_phi_i[i] * (s[k][i] - this.kr_sek[k][i]) * c[k]
            const d = ziel - this.kr_im[k][i]
            this.kr_frei[k][i] += d
            this.kr_im[k][i] = ziel
            dmax = Math.max(dmax, Math.abs(d) * h[k])
            gmax = Math.max(gmax, Math.abs(this.kr_frei[k][i]) * h[k])
        }
        const w = this.ideell_bs!
        for (let j = 0; j < w.spann.length; j++) {
            const spann = w.spann[j]
            if (spann.ohne_verbund || !spann.relaxation) continue
            const sigma0 = this.vorspannungen(ikomb)[j]
            const Ep = w.Es_p[j] * 1000.0
            for (let i = 0; i < xs.length; i++) {
                if (!(sigma0 * spann_anteil_bei(w, j, xs[i], this.sl) > 0.0)) continue      // noch nicht gespannt
                const mittel = (this.kr_sp_n[j][i] + sp[j][i]) / 2.0
                const neu = relaxation_schritt(spann.relaxation, spann.fpk, mittel, this.kr_relax_n[j][i], this.kr_dt)
                dmax = Math.max(dmax, Math.abs(neu - this.kr_relax[j][i]) / Ep)
                gmax = Math.max(gmax, neu / Ep)
                this.kr_relax[j][i] = neu
            }
        }
        this.kr_einspannkraefte()
        return dmax / gmax
    }
    // E(t): der Zuwachs seit dem letzten Merken dehnt sich mit 1/E(t) statt 1/E: Vordehnung (E/E(t) - 1)·Δ/E.
    // Fixpunkt (nach jeder Gleichgewichtsiteration erneut), Rückgabe = größte relative Änderung
    kr_et_korrektur(T: number, ikomb: number): number {
        if (!this.kr_aktiv() || !this.kr_beton!.e_t) return 0.0
        const f = 1.0 / e_faktor(this.kr_alter(T), this.kr_beton!) - 1.0
        const s = this.kr_schnittgroessen(ikomb)
        const c = this.kr_nachgiebigkeit()
        const frei = this.kr_freie_dehnung()
        let dmax = 0.0, gmax = 0.0
        for (let k = 0; k < 3; k++) for (let i = 0; i < s[k].length; i++) {
            const ziel = f * (s[k][i] - this.kr_sek[k][i]) * c[k]
            const d = ziel - this.kr_et[k][i]
            frei[k][i] += d
            this.kr_et[k][i] = ziel
            dmax = Math.max(dmax, Math.abs(d)); gmax = Math.max(gmax, Math.abs(ziel))
        }
        this.kr_einspannkraefte()
        return gmax > 0.0 ? dmax / gmax : 0.0
    }
    // Zuwachs der Schnittgrößen seit dem letzten Merken (Lasten, Systemänderung) mit dem Alter zur Zeit T
    kr_merken(T: number, ikomb: number) {
        if (!this.kr_aktiv()) return
        const s = this.kr_schnittgroessen(ikomb)
        for (const r of this.kr_et) r.fill(0.0)
        const ds = s.map((r, k) => r.map((v, i) => v - this.kr_sek[k][i]))
        this.kr_sek = s
        if (this.kr_beton!.kriechen && ds.some((r) => r.some((v) => v !== 0.0))) this.kr_geschichte(this.kr_alter(T), ds, true)
    }
    // Spannungen [N/mm²] am oberen und unteren Rand des Betonquerschnitts an den Stellen aus den Schnittgrößen s (wie kr_sek)
    private kr_randspannungen(s: number[][]): number[][] {
        let z_achse = this.zso
        if (!(z_achse > 0.0 && z_achse < this.h)) z_achse = this.h / 2.0       // Querschnittswerte ohne z_so
        if (this.ideell_bs) z_achse = this.ideell_bs.zi
        const raender = [-z_achse, this.h - z_achse]                           // ab der Systemlinie, nach unten positiv
        const erg: number[][] = []
        for (const z of raender) {
            const sigma: number[] = []
            for (let i = 0; i < s[0].length; i++) {
                if (this.ideell_bs) sigma.push(this.emodul * (s[0][i] + s[2][i] * z) / 1000.0)     // dort Dehnungen des Betons
                else sigma.push((s[0][i] / this.area + s[2][i] / this.Iy * z) / 1000.0)
            }
            erg.push(sigma)
        }
        return erg
    }
    // Zuwachs s der Schnittgrößen im Alter tau in die Spannungsgeschichte. Nichtlineares Kriechen: k_σ = Σ Δσ_c / f_ck(τ) je Rand
    // und Stelle, jeder Zuwachs mit der Festigkeit in seinem Alter; der stärker gedrückte Rand gibt den Faktor der Stelle
    private kr_geschichte(tau: number, s: number[][], last: boolean) {
        this.kr_hist.push({ tau, s, last })
        if (!this.kr_beton!.nichtlinear) return
        const fck = fck_bezug(tau, this.kr_beton!)
        const sigma = this.kr_randspannungen(s)
        for (let i = 0; i < this.kr_g.length; i++) {
            for (let r = 0; r < 2; r++) this.kr_ks[r][i] -= sigma[r][i] / fck
            this.kr_g[i] = faktor_nichtlinear(Math.max(this.kr_ks[0][i], this.kr_ks[1][i]))
        }
    }
    // Mittel der Faktoren über die Stablänge (Simpson je Abschnitt), für den effektiven Modul des laufenden Schritts
    private kr_g_mittel(): number {
        if (!this.kr_beton!.nichtlinear) return 1.0
        let summe = 0.0
        for (let j = 0; j + 1 < this.kr_grenzen.length; j++) {
            const anteil = this.kr_grenzen[j + 1] - this.kr_grenzen[j]
            summe += anteil * (this.kr_g[3 * j] + 4.0 * this.kr_g[3 * j + 1] + this.kr_g[3 * j + 2]) / 6.0
        }
        return summe
    }
    // nach kr_merken, wenn danach Zeit vergeht: größte Betondruckspannung mit der Grenze des linearen Kriechens vergleichen
    kr_druckspannung_pruefen(T: number) {
        if (!this.kr_aktiv() || !this.kr_beton!.kriechen) return
        let sigma_min = 0.0          // N/mm², Druck negativ
        for (const sigma of this.kr_randspannungen(this.kr_sek)) {
            // je Abschnitt drei Werte: Parabel, der kleinste Wert kann zwischen den Stellen liegen
            for (let i = 0; i + 2 < sigma.length; i += 3) {
                const a = sigma[i], m = sigma[i + 1], e = sigma[i + 2]
                sigma_min = Math.min(sigma_min, a, m, e)
                const c1 = -3.0 * a + 4.0 * m - e
                const c2 = 2.0 * a - 4.0 * m + 2.0 * e
                if (c2 > 0.0) {
                    const xi = -c1 / (2.0 * c2)
                    if (xi > 0.0 && xi < 1.0) sigma_min = Math.min(sigma_min, a + c1 * xi + c2 * xi * xi)
                }
            }
        }
        this.kr_ueber = kriechspannung_pruefen(-sigma_min, this.kr_alter(T), this.kr_beton!, this.kr_ueber)
    }
    // Dehnung je Schnittgröße: N/EA, V/(G A_s) = V·η/EI, M/EI (Beton und Stahl: N und M sind dort schon Dehnungen)
    private kr_nachgiebigkeit(): number[] {
        const EI = this.emodul * this.Iy, EA = this.emodul * this.area * this.faktor_dehn
        if (this.ideell_bs) return [1.0, this.eta / EI, 1.0]
        return [1.0 / EA, this.eta / EI, 1.0 / EI]
    }
    // Schrittweitensteuerung: größter Zuwachs der Kriechzahl im Schritt T0 -> T1 für die Spannungen aus Lasten und
    // Systemänderungen; außerdem höchstens 50 % Zuwachs des Betonalters je Schritt (sonst unendlich)
    kr_dphi(T0: number, T1: number): number {
        if (!this.kr_aktiv()) return 0.0
        const b = this.kr_beton!, a0 = this.kr_alter(T0), a1 = this.kr_alter(T1)
        if (a1 > 1.5 * a0) return Infinity
        if (!b.kriechen) return 0.0
        let d = 0.0
        for (const h of this.kr_hist) if (h.last) d = Math.max(d, kriechzahl(a1, h.tau, b, this.kr_h0) - kriechzahl(a0, h.tau, b, this.kr_h0))
        return d / 1.05 * Math.max(...this.kr_g)
    }
    // Kriechen bis t = ∞: was ab T noch aussteht – größter Zuwachs der Kriechzahl der Spannungen aus Lasten und
    // Systemänderungen bis t = ∞ bzw. relativer Rest des Schwindmaßes
    kr_rest(T: number): number {
        if (!this.kr_aktiv()) return 0.0
        const b = this.kr_beton!, a = this.kr_alter(T)
        let d = 0.0
        if (b.kriechen) for (const h of this.kr_hist) if (h.last) d = Math.max(d, (kriechzahl(Infinity, h.tau, b, this.kr_h0) - kriechzahl(a, h.tau, b, this.kr_h0)) / 1.05)
        d *= Math.max(...this.kr_g)
        if (b.schwinden) {
            const e = schwindmass(Infinity, b, this.kr_h0)
            if (e !== 0.0) d = Math.max(d, Math.abs((e - schwindmass(a, b, this.kr_h0)) / e))
        }
        if (this.hat_relaxation() && 24.0 * T < T_ENDE) d = Math.max(d, 1.0)       // Relaxation noch nicht am Endwert
        return d
    }
    kr_schritt(T0: number, T1: number, ikomb = 0) {
        if (!this.kr_aktiv()) return
        const frei = this.kr_freie_dehnung()
        if (this.ideell_bs) {
            this.kr_dt = T1 - T0
            this.kr_relax_n = this.kr_relax.map((r) => r.slice())
            this.kr_sp_n = this.kr_spannung_spannglied(this.kr_sek, this.kr_stellen(), ikomb)
            for (const r of this.kr_im) r.fill(0.0)
        }
        const b = this.kr_beton!, a0 = this.kr_alter(T0), a1 = this.kr_alter(T1)
        const c = this.kr_nachgiebigkeit()
        if (b.kriechen) {
            for (const h of this.kr_hist) {
                const f = (kriechzahl(a1, h.tau, b, this.kr_h0) - kriechzahl(a0, h.tau, b, this.kr_h0)) / 1.05
                if (f !== 0.0) for (let k = 0; k < 3; k++) for (let i = 0; i < h.s[k].length; i++) frei[k][i] += f * this.kr_g[i] * h.s[k][i] * c[k]
            }
            this.kr_tau_mitte = Math.sqrt(a0 * a1)
            this.kr_phih = kriechzahl(a1, this.kr_tau_mitte, b, this.kr_h0) / 1.05
            if (this.ideell_bs) this.kr_phi_i = this.kr_g.map((g) => g * this.kr_phih)
            else this.kr_phih *= this.kr_g_mittel()
            this.kr_g_max = Math.max(this.kr_g_max, ...this.kr_g)
            this.kr_ks_max = Math.max(this.kr_ks_max, ...this.kr_ks[0], ...this.kr_ks[1])
        } else {
            this.kr_phih = 0.0
            this.kr_phi_i.fill(0.0)
        }
        // E(t): Zuwachs im Schritt mit 1/E(Schrittmitte) statt 1/E
        if (b.e_t) {
            const zusatz = 1.0 / e_faktor(Math.sqrt(a0 * a1), b) - 1.0
            this.kr_phih += zusatz
            for (let i = 0; i < this.kr_phi_i.length; i++) this.kr_phi_i[i] += zusatz
        }
        if (b.schwinden) {
            const de = schwindmass(a1, b, this.kr_h0) - (this.kr_schwind_vor ? 0.0 : schwindmass(a0, b, this.kr_h0))
            for (let i = 0; i < frei[0].length; i++) frei[0][i] += de
            this.kr_schwind_vor = false
        }
        if (this.ideell_bs) {
            this.kr_phih = 0.0                   // volle Steifigkeit, siehe kr_ideell_korrektur
        }
        this.kr_einspannkraefte()
        this.kr_Sn = this.kr_S.slice()
    }
    // Ende des Zeitschritts: Zuwachs des Schritts mit φ_h zu den Vordehnungen, in die Spannungsgeschichte
    kr_bestaetigen(ikomb = 0) {
        if (this.kr_ideell()) {
            this.kr_ideell_bestaetigen(ikomb)
            return
        }
        if (!this.kr_aktiv() || this.kr_phih === 0.0) return
        const dS = this.kr_S.map((v, i) => v - this.kr_Sn[i])
        const kriechen = this.kr_beton!.kriechen
        const N = -dS[0], V = -dS[1], Ma = -dS[2]
        const xs = this.kr_stellen()
        const s = [xs.map(() => N), xs.map(() => V), xs.map((x) => Ma + V * x)]
        const c = this.kr_nachgiebigkeit()
        for (let k = 0; k < 3; k++) for (let i = 0; i < xs.length; i++) {
            this.kr_eps[k][i] += this.kr_phih * s[k][i] * c[k]
            this.kr_sek[k][i] += s[k][i]
        }
        if (kriechen) this.kr_geschichte(this.kr_tau_mitte, s, false)
        this.kr_phih = 0.0
        this.kr_einspannkraefte()
    }
    // dasselbe für den Querschnitt aus Beton und Stahl: das Kriechen des Zuwachses steckt schon in kr_frei
    private kr_ideell_bestaetigen(ikomb: number) {
        const xs = this.kr_stellen()
        const s = this.kr_schnittgroessen(ikomb)
        const sp = this.kr_spannung_spannglied(s, xs, ikomb)
        for (let j = 0; j < sp.length; j++) {
            for (let i = 0; i < xs.length; i++) this.kr_cs[j][i] += sp[j][i] - this.kr_sp_n[j][i]
        }
        if (this.kr_beton!.kriechen) {
            const ds = s.map((r, k) => r.map((v, i) => v - this.kr_sek[k][i]))
            this.kr_geschichte(this.kr_tau_mitte, ds, false)
        }
        this.kr_sek = s
        this.kr_phi_i.fill(0.0)
        for (const r of this.kr_im) r.fill(0.0)
    }
    // Einspannkräfte (lokal, wie re der Elementlasten) der Vordehnungen: Kragarm links eingespannt, Endverformung
    // d0 = (u, w, φ) am rechten Ende, dann r = -K[:, 3..5]·d0
    private kr_einspannkraefte() {
        if (this.ideell_bs) this.kr_ideell_vordehnung()
        const f = this.kr_feld_kragarm(this.kr_eps, this.sl)
        // Vordehnungen stecken im Beton: Einspannkräfte mit der Stabsteifigkeit ohne Bettung
        const K = (i: number, j: number) => this.estm[i][j] - this.estmB[i][j]
        for (let i = 0; i < 6; i++) this.kr_r[i] = -(K(i, 3) * f.u + K(i, 4) * f.w + K(i, 5) * f.phi)
    }
    // Verschiebungen des links eingespannten Kragarms aus den Vordehnungen an der Stelle x: u = ∫ε, φ = ∫κ,
    // w = -∫φ + ∫γ, abschnittsweise mit quadratischen Verläufen (exakt integriert)
    private kr_feld_kragarm(eps: number[][], x: number): { u: number, w: number, phi: number } {
        const L = this.sl
        let u = 0.0, w = 0.0, phi = 0.0
        const I1 = (c: number[], t: number) => c[0] * t + c[1] * t * t / 2.0 + c[2] * t ** 3 / 3.0
        const I2 = (c: number[], t: number) => c[0] * t * t / 2.0 + c[1] * t ** 3 / 6.0 + c[2] * t ** 4 / 12.0
        for (let j = 0; j + 1 < this.kr_grenzen.length; j++) {
            const xa = this.kr_grenzen[j] * L, h = (this.kr_grenzen[j + 1] - this.kr_grenzen[j]) * L
            if (x <= xa || h <= 0.0) break
            const t = Math.min(x - xa, h)
            const koeff = (k: number) => {
                const a = eps[k][3 * j], m = eps[k][3 * j + 1], e = eps[k][3 * j + 2]
                return [a, (-3.0 * a + 4.0 * m - e) / h, (2.0 * a - 4.0 * m + 2.0 * e) / (h * h)]
            }
            const ep = koeff(0), g = koeff(1), k = koeff(2)
            w += -phi * t - I2(k, t) + I1(g, t)
            phi += I1(k, t)
            u += I1(ep, t)
        }
        return { u, w, phi }
    }
    // Verschiebungen im Stab aus den Vordehnungen bei festgehaltenen Enden (zu den Formfunktionen addieren)
    private kr_feld(eps: number[][], x: number): { u: number, w: number, phi: number } {
        const L = this.sl
        if (L <= 0.0) return { u: 0.0, w: 0.0, phi: 0.0 }
        const c = this.kr_feld_kragarm(eps, x), e = this.kr_feld_kragarm(eps, L)
        // Rückstellung des rechten Endes mit den Formfunktionen (Kräfte am Ende, exakt für den Timoshenko-Balken)
        const eta = this.eta, sl = L, sl2 = L * L, sl3 = sl2 * L, x2 = x * x, x3 = x2 * x
        const nenner = sl3 + 12.0 * eta * sl
        const Nw2 = -((2. * x3 - 3. * sl * x2 - 12. * eta * x) / nenner)
        const Nw3 = -((sl * x3 + (6. * eta - sl2) * x2 - 6. * eta * sl * x) / nenner)
        const Np2 = -6.0 * (sl * x - x2) / nenner
        const Np3 = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
        return { u: c.u - x / L * e.u, w: c.w - (Nw2 * e.w + Nw3 * e.phi), phi: c.phi - (Np2 * e.w + Np3 * e.phi) }
    }

    private geometrie_setzen(lage: number[], versatz: number[]) {
        if (versatz.every((v, i) => v === this.bau_versatz[i]) && lage.every((v, i) => v === this.bau_lage[i])) return
        this.bau_versatz = versatz.slice()
        this.bau_lage = lage.slice()
        const x1 = node[this.nod1].x + lage[0], z1 = node[this.nod1].z + lage[1]
        const x2 = node[this.nod2].x + lage[2], z2 = node[this.nod2].z + lage[3]
        this.x1 = x1; this.z1 = z1; this.x2 = x2; this.z2 = z2
        this.dx = x2 - x1
        this.dz = z2 - z1
        const sl_alt = this.sl
        this.sl0 = Math.sqrt(this.dx * this.dx + this.dz * this.dz)
        this.sl = this.sl0 - this.aL - this.aR
        this.cosinus = this.dx / this.sl0
        this.sinus = this.dz / this.sl0
        this.alpha = Math.atan2(this.dz, this.dx)
        this.transformation_aufstellen()
        // Federgelenke: b = e_G - r_i neu
        for (const f of [...this.gelenkfedern, ...this.bau_gelenke]) {
            const off = f.i < 3 ? 0 : 3
            for (let j = 0; j < 3; j++) f.b[off + j] = -this.r_ST[f.i][j]
        }
        // Ausgabestellen mitstrecken (Lastpunkte verschieben sich um den Bruchteil der Längenänderung)
        if (sl_alt > 0.0) for (let i = 0; i < this.x_.length; i++) this.x_[i] *= this.sl / sl_alt
        this.berechneLokaleElementsteifigkeitmatrix()
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element === this.ielem && !ist_weglast(eload[ieload].art)) this.berechneElementlasten(ieload)
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneLokaleElementsteifigkeitmatrix() {

        const sl = this.sl
        const L2 = sl * sl
        const L3 = L2 * sl

        let area_s: number
        let EAL = this.emodul * this.area / sl * this.faktor_dehn
        const EI = this.emodul * this.Iy
        this.gmodul = this.emodul / 2.0 / (1.0 + this.querdehnzahl)

        if (this.schubfaktor === 0.0) {  // schubstarr
            area_s = this.area
            this.psi = 1.0
            this.eta = 0.0
        } else {
            area_s = this.schubfaktor * this.area
            this.psi = 1.0 / (1.0 + 12.0 * EI / this.gmodul / area_s / L2)
            this.eta = EI / this.gmodul / area_s
        }
        const psi = this.psi

        console.log("psi", this.psi)

        this.estm[0][0] = EAL
        this.estm[0][1] = 0.0
        this.estm[0][2] = 0.0
        this.estm[0][3] = -EAL
        this.estm[0][4] = 0.0
        this.estm[0][5] = 0.0
        this.estm[1][0] = 0.0
        this.estm[1][1] = 12 * EI * psi / L3
        this.estm[1][2] = -6 * EI * psi / L2
        this.estm[1][3] = 0.0
        this.estm[1][4] = -12 * EI * psi / L3
        this.estm[1][5] = -6 * EI * psi / L2
        this.estm[2][0] = 0.0
        this.estm[2][1] = -6 * EI * psi / L2
        this.estm[2][2] = (1.0 + 3.0 * psi) * EI / sl
        this.estm[2][3] = 0.0
        this.estm[2][4] = 6 * EI * psi / L2
        this.estm[2][5] = (3.0 * psi - 1.0) * EI / sl
        this.estm[3][0] = -EAL
        this.estm[3][1] = 0.0
        this.estm[3][2] = 0.0
        this.estm[3][3] = EAL
        this.estm[3][4] = 0.0
        this.estm[3][5] = 0.0
        this.estm[4][0] = 0.0
        this.estm[4][1] = -12 * EI * psi / L3
        this.estm[4][2] = 6 * EI * psi / L2
        this.estm[4][3] = 0.0
        this.estm[4][4] = 12 * EI * psi / L3
        this.estm[4][5] = 6 * EI * psi / L2
        this.estm[5][0] = 0.0
        this.estm[5][1] = -6 * EI * psi / L2
        this.estm[5][2] = (3.0 * psi - 1.0) * EI / sl
        this.estm[5][3] = 0.0
        this.estm[5][4] = 6 * EI * psi / L2
        this.estm[5][5] = (1.0 + 3.0 * psi) * EI / sl

        const estm_ohne_boden = this.estm.map((r) => r.slice())
        if (this.k_0 > 0.0) {

            const L4 = L3 * sl
            const nenner2 = (1.0 + 12. * this.eta / L2) ** 2
            const eta = this.eta
            const eta2 = eta * eta

            console.log("ielem, k_0", this.ielem, this.k_0, nenner2)

            this.estm[1][1] += this.k_0 * (13. * L4 + 294. * eta * L2 + 1680. * eta2) / (35. * nenner2 * L3)
            this.estm[1][2] += -this.k_0 * (11. * L4 + 231. * eta * L2 + 1260. * eta2) / (210. * nenner2 * L2)
            this.estm[1][4] += this.k_0 * (9. * L4 + 252. * eta * L2 + 1680. * eta2) / (70. * nenner2 * L3)
            this.estm[1][5] += this.k_0 * (13. * L4 + 378. * eta * L2 + 2520. * eta2) / (420. * nenner2 * L2)
            this.estm[2][2] += this.k_0 * (L4 + 21. * eta * L2 + 126 * eta2) / (105. * nenner2 * sl)
            this.estm[2][4] += -this.k_0 * (13. * L4 + 378. * eta * L2 + 2520. * eta2) / (420. * nenner2 * L2)
            this.estm[2][5] += -this.k_0 * (L4 + 28. * eta * L2 + 168. * eta2) / (140. * nenner2 * sl)
            this.estm[4][4] += this.k_0 * (13. * L4 + 294. * eta * L2 + 1680. * eta2) / (35. * nenner2 * L3)
            this.estm[4][5] += this.k_0 * (11. * L4 + 231. * eta * L2 + 1260. * eta2) / (210. * nenner2 * L2)
            this.estm[5][5] += this.k_0 * (L4 + 21. * eta * L2 + 126. * eta2) / (105. * nenner2 * sl)

            this.estm[2][1] = this.estm[1][2]
            this.estm[4][1] = this.estm[1][4]
            this.estm[5][1] = this.estm[1][5]
            this.estm[4][2] = this.estm[2][4]
            this.estm[5][2] = this.estm[2][5]
            this.estm[5][4] = this.estm[4][5]
        }

        if (this.k_1 !== 0.0) {
            // Schubbettung: k_T = k_1 ∫ N_w'^T N_w' dx = k_1 · k_sigma (vollständige Matrix, auch bei der Option P-Δ);
            // gehört zur elastischen Steifigkeit, wirkt wie eine Zugkraft k_1 (Theorie-Handbuch 10.7)
            const psi2 = psi * psi
            const f = this.k_1 / 60.0 / sl
            const a = (60.0 + 12.0 * psi2) * f, b = -6.0 * psi2 * f * sl
            const c = (5.0 + 3.0 * psi2) * f * L2, d = (3.0 * psi2 - 5.0) * f * L2
            const kT = [[a, b, -a, b], [b, c, -b, d], [-a, -b, a, -b], [b, d, -b, c]]
            const idx = [1, 2, 4, 5]
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 4; j++) this.estm[idx[i]][idx[j]] += kT[i][j]
        }
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) this.estmB[i][j] = this.estm[i][j] - estm_ohne_boden[i][j]

        if (P_delta) {
            for (let i = 0; i < 6; i++) this.ksig[i].fill(0.0);
            EAL = 1.0 / sl

            this.ksig[1][1] = EAL
            this.ksig[1][4] = -EAL
            this.ksig[4][1] = -EAL
            this.ksig[4][4] = EAL

        } else {
            EAL = 0.0
            const fact = 1.0 / 60.0 / sl
            const psi2 = psi * psi

            this.ksig[0][0] = EAL
            this.ksig[0][1] = 0.0
            this.ksig[0][2] = 0.0
            this.ksig[0][3] = -EAL
            this.ksig[0][4] = 0.0
            this.ksig[0][5] = 0.0
            this.ksig[1][0] = 0.0
            this.ksig[1][1] = (60.0 + 12.0 * psi2) * fact
            this.ksig[1][2] = -6. * psi2 * fact * sl
            this.ksig[1][3] = 0.0
            this.ksig[1][4] = -(60. + 12. * psi2) * fact
            this.ksig[1][5] = -6. * psi2 * fact * sl
            this.ksig[2][0] = 0.0
            this.ksig[2][1] = -6. * psi2 * fact * sl
            this.ksig[2][2] = (5. + 3. * psi2) * fact * L2
            this.ksig[2][3] = 0.0
            this.ksig[2][4] = 6. * psi2 * fact * sl
            this.ksig[2][5] = (3. * psi2 - 5.) * fact * L2
            this.ksig[3][0] = -EAL
            this.ksig[3][1] = 0.0
            this.ksig[3][2] = 0.0
            this.ksig[3][3] = EAL
            this.ksig[3][4] = 0.0
            this.ksig[3][5] = 0.0
            this.ksig[4][0] = 0.0
            this.ksig[4][1] = -(60.0 + 12.0 * psi2) * fact
            this.ksig[4][2] = 6. * psi2 * fact * sl
            this.ksig[4][3] = 0.0
            this.ksig[4][4] = (60.0 + 12.0 * psi2) * fact
            this.ksig[4][5] = 6. * psi2 * fact * sl
            this.ksig[5][0] = 0.0
            this.ksig[5][1] = -6. * psi2 * fact * sl
            this.ksig[5][2] = (3. * psi2 - 5.) * fact * L2
            this.ksig[5][3] = 0.0
            this.ksig[5][4] = 6. * psi2 * fact * sl
            this.ksig[5][5] = (5. + 3. * psi2) * fact * L2
        }

    }



    //---------------------------------------------------------------------------------------------
    berechneLokaleElementmassenmatrix() {


        const sl = this.sl
        const L2 = sl * sl

        const mue = this.mue + this.mue_last          // Masse aus Wichte und aus Lasten (Stufe 7)
        let fac = mue * sl / 840
        let EAL = mue * sl / 6

        const psi = this.psi
        const psi2 = psi * psi

        this.emass[0][0] = 2 * EAL
        this.emass[0][1] = 0.0
        this.emass[0][2] = 0.0
        this.emass[0][3] = EAL
        this.emass[0][4] = 0.0
        this.emass[0][5] = 0.0
        this.emass[1][0] = 0.0
        this.emass[1][1] = fac * (280 + 28 * psi + 4 * psi2)
        this.emass[1][2] = -fac * sl * (35 + 7 * psi + 2 * psi2)
        this.emass[1][3] = 0.0
        this.emass[1][4] = fac * (140 - 28 * psi - 4 * psi2)
        this.emass[1][5] = fac * sl * (35 - 7 * psi - 2 * psi2)
        this.emass[2][0] = 0.0
        this.emass[2][1] = this.emass[1][2]
        this.emass[2][2] = fac * L2 * (7 + psi2)
        this.emass[2][3] = 0.0
        this.emass[2][4] = -fac * sl * (35 - 7 * psi - 2 * psi2)
        this.emass[2][5] = -fac * L2 * (7 - psi2)
        this.emass[3][0] = EAL
        this.emass[3][1] = 0.0
        this.emass[3][2] = 0.0
        this.emass[3][3] = 2 * EAL
        this.emass[3][4] = 0.0
        this.emass[3][5] = 0.0
        this.emass[4][0] = 0.0
        this.emass[4][1] = this.emass[1][4]
        this.emass[4][2] = this.emass[2][4]
        this.emass[4][3] = 0.0
        this.emass[4][4] = this.emass[1][1]
        this.emass[4][5] = fac * sl * (35 + 7 * psi + 2 * psi2)
        this.emass[5][0] = 0.0
        this.emass[5][1] = this.emass[1][5]
        this.emass[5][2] = this.emass[2][5]
        this.emass[5][3] = 0.0
        this.emass[5][4] = this.emass[4][5]
        this.emass[5][5] = this.emass[2][2]

        if (drehmasse) {
            // Drehträgheit rho·I · ∫ Nphi^T·Nphi dx mit den Timoshenko-Ansatzfunktionen (Theorie-Handbuch 13.2)
            const J = this.wichte * this.Iy / 10                         // rho·I in t·m (g = 10 m/s²)
            const f = J / (30 * sl)
            const a = 36 * psi2                                          // w-w
            const b = sl * (15 * psi - 18 * psi2)                        // w_a-phi_a, w_a-phi_e
            const c = L2 * (10 - 15 * psi + 9 * psi2)                    // phi-phi gleiches Ende
            const d = L2 * (5 - 15 * psi + 9 * psi2)                     // phi_a-phi_e
            const r = [[a, b, -a, b], [b, c, -b, d], [-a, -b, a, -b], [b, d, -b, c]]
            const idx = [1, 2, 4, 5]
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 4; j++) this.emass[idx[i]][idx[j]] += f * r[i][j]
        }


    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix(theorie: number) {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(6), () => new Array(this.neqeG));
        const km = 1.0 / (1.0 + this.kr_phih)      // Kriechen im laufenden Zeitschritt: effektiver Modul
        // Stab mit km, Bettung und Schubbettung ohne (der Boden kriecht nicht)
        const ek = km === 1.0 ? this.estm : this.estm.map((r, a) => r.map((v, b) => (v - this.estmB[a][b]) * km + this.estmB[a][b]))

        if (theorie === 0) {

            for (j = 0; j < 6; j++) {
                for (k = 0; k < this.neqeG; k++) {
                    sum = 0.0
                    for (let l = 0; l < 6; l++) {
                        sum = sum + ek[j][l] * this.transU[l][k]

                    }
                    help[j][k] = sum
                }
            }


            for (j = 0; j < 6; j++) {
                for (k = 0; k < 6; k++) {
                    this.estmL2[j][k] = this.estm[j][k]
                }
            }

        } else {

            for (j = 0; j < 6; j++) {
                for (k = 0; k < 6; k++) {
                    this.estmL2[j][k] = ek[j][k] + this.normalkraft * this.ksig[j][k]
                }
            }

            for (j = 0; j < 6; j++) {
                for (k = 0; k < this.neqeG; k++) {
                    sum = 0.0
                    for (let l = 0; l < 6; l++) {
                        sum = sum + this.estmL2[j][l] * this.transU[l][k]
                    }
                    help[j][k] = sum
                }
            }

        }

        for (j = 0; j < this.neqeG; j++) {
            for (k = 0; k < this.neqeG; k++) {
                sum = 0.0
                for (let l = 0; l < 6; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]   // 31.12.
                }
                this.estiffG[j][k] = sum
            }
        }

        // Federgelenke: c_T · b · b^T
        for (const f of this.gelenkfedern) {
            const cT = this.feder_tangente(f, f.s)
            f.cT = cT
            for (j = 0; j < this.neqeG; j++) {
                if (f.b[j] === 0.0) continue
                for (k = 0; k < this.neqeG; k++) this.estiffG[j][k] += cT * f.b[j] * f.b[k]
            }
        }

        this.starre_enden_steifigkeit(theorie !== 0)
    }

    // Normalkraft im starren Ende (0 = Anfang, 1 = Ende) für Th. II. O.: gemittelt wie im Stab, beim Rubin-Stab der genaue Wert
    protected normalkraft_ende(_ende: number): number { return this.normalkraft }

    //---------------------------------------------------------------------------------------------
    // Abtriebskraft an den starren Enden (Th. II. O.): dreht sich ein starres Ende der Länge a um φ, wandert der
    // elastische Stabanfang quer um a·φ, die Normalkraft N (Zug positiv) dreht am Knoten mit N·a·φ zurück.
    // Das ist ein Diagonalglied an der Knotendrehung (Spalten 2 und 5, auch mit Gelenk am elastischen Stabende).
    protected starre_enden_steifigkeit(th2: boolean) {
        this.k_starr[0] = 0.0
        this.k_starr[1] = 0.0
        if (th2) {
            this.k_starr[0] = this.starr_moment(0)
            this.k_starr[1] = this.starr_moment(1)
        }
        this.estiffG[2][2] += this.k_starr[0]
        this.estiffG[5][5] += this.k_starr[1]
    }

    // Moment am Knoten je Drehung φ des starren Endes, N·a
    protected starr_moment(ende: number): number {
        if (ende === 0) return this.normalkraft_ende(0) * this.aL
        return this.normalkraft_ende(1) * this.aR
    }

    // starrer Arm am Stabanfang (0) bzw. Stabende (1): starres Ende oder Versatz der Schwerachse
    hat_starren_arm(ende: number): boolean {
        if (ende === 0) return this.aL > 0.0 || this.achsversatz[0] !== 0.0 || this.achsversatz[1] !== 0.0
        return this.aR > 0.0 || this.achsversatz[2] !== 0.0 || this.achsversatz[3] !== 0.0
    }

    // dasselbe für K_σ (Knickeigenwerte)
    protected starre_enden_ksig() {
        this.estiff_sig[2][2] -= this.normalkraft * this.aL
        this.estiff_sig[5][5] -= this.normalkraft * this.aR
    }

    // Stabvorverformung an den starren Enden, Kombination ikomb ab 0: die Parabel des elastischen Teils läuft bis zu den
    // Knoten weiter (Strang: genau die Ordinate des Knotens), das starre Ende verbindet beide Punkte gerade.
    // w = Ordinaten der Knoten (lokales z), phi = Drehung der starren Enden
    stabvorverformung_starr(ikomb: number): { w: [number, number], phi: [number, number] } {
        const erg: { w: [number, number], phi: [number, number] } = { w: [0.0, 0.0], phi: [0.0, 0.0] }
        const v = stabvorverformung_komb[this.ielem]?.[ikomb]
        if (!v) return erg
        const parabel = (x: number) => {
            const xi = x / this.sl
            return v.w0a + (v.w0e - v.w0a) * xi + 4.0 * v.w0m * xi * (1.0 - xi)
        }
        erg.w[0] = parabel(-this.aL)
        erg.w[1] = parabel(this.sl + this.aR)
        if (this.aL > 0.0) erg.phi[0] = -(v.w0a - erg.w[0]) / this.aL
        if (this.aR > 0.0) erg.phi[1] = -(erg.w[1] - v.w0e) / this.aR
        return erg
    }

    // dazu die Lasten aus der Schiefstellung u0 (Systemverschiebungen) und der Stabvorverformung; Anteile an Fe[2] und Fe[5]
    protected starre_enden_vorverformung(u0: number[], ikomb: number): [number, number] {
        const v = this.stabvorverformung_starr(ikomb)
        this.phi0_starr[0] = v.phi[0]
        this.phi0_starr[1] = v.phi[1]
        if (this.lm[2] >= 0) this.phi0_starr[0] += u0[this.lm[2]]
        if (this.lm[5] >= 0) this.phi0_starr[1] += u0[this.lm[5]]
        return [this.starr_moment(0) * this.phi0_starr[0], this.starr_moment(1) * this.phi0_starr[1]]
    }

    // Moment N·a·φ in den Knotenkräften F: gehört nicht zum Moment am elastischen Stabende
    private starre_enden_moment(ielem: number, ikomb: number, mit_schiefstellung: boolean, mit_lasten: boolean) {
        const phi = [this.u[2], this.u[5]]
        if (mit_schiefstellung) {
            phi[0] += this.phi0_starr[0]
            phi[1] += this.phi0_starr[1]
        }
        if (mit_lasten) {
            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element !== ielem || eload[ieload].art !== 8) continue
                const faktor = kombiTabelle[ikomb][eload[ieload].lf - 1]
                if (eload[ieload].node0 === this.nod1) phi[0] += eload[ieload].phi0 * faktor
                else phi[1] += eload[ieload].phi0 * faktor
            }
        }
        this.M_starr[0] = this.k_starr[0] * phi[0]
        this.M_starr[1] = this.k_starr[1] * phi[1]
    }

    //---------------------------------------------------------------------------------------------
    addiereElementsteifigkeitmatrix(stiff: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < this.neqeG; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < this.neqeG; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        stiff[lmi][lmj] = stiff[lmi][lmj] + this.estiffG[i][j];
                    }
                }
            }
        }
        // geschlossene Gelenke mit Bauphase: c·b·b^T
        for (const g of this.bau_gelenke) {
            if (!g.zu_ist) continue
            for (i = 0; i < this.neqeG; i++) {
                lmi = this.lm[i]
                if (lmi < 0 || g.b[i] === 0.0) continue
                for (j = 0; j < this.neqeG; j++) {
                    lmj = this.lm[j]
                    if (lmj >= 0 && g.b[j] !== 0.0) stiff[lmi][lmj] += g.c * g.b[i] * g.b[j]
                }
            }
        }

    }


    //---------------------------------------------------------------------------------------------
    berechneElementmassenmatrix(konzentriert = false) {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(6), () => new Array(this.neqeG));
        let em = this.emass
        if (konzentriert) em = massen_konzentriert(this.emass, [0, 1, 1, 0, 1, 1], [[0, 3], [1, 4]])

        console.log("berechneElementmassenmatrix")


        for (j = 0; j < 6; j++) {
            for (k = 0; k < this.neqeG; k++) {
                sum = 0.0
                for (let l = 0; l < 6; l++) {
                    sum = sum + em[j][l] * this.transU[l][k]

                }
                help[j][k] = sum
            }
        }




        for (j = 0; j < this.neqeG; j++) {
            for (k = 0; k < this.neqeG; k++) {
                sum = 0.0
                for (let l = 0; l < 6; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]   // 31.12.
                }
                this.emassG[j][k] = sum
            }
        }

    }


    //---------------------------------------------------------------------------------------------
    addiereElementmassmatrix(mass: number[][]) {

        let i: number, j: number
        let lmi: number, lmj: number


        for (i = 0; i < this.neqeG; i++) {
            lmi = this.lm[i];
            if (lmi >= 0) {
                for (j = 0; j < this.neqeG; j++) {
                    lmj = this.lm[j];
                    if (lmj >= 0) {
                        mass[lmi][lmj] = mass[lmi][lmj] + this.emassG[i][j];
                    }
                }
            }
        }

    }

    //---------------------------------------------------------------------------------------------
    // Starrkörperverschiebung (ux, uz) global als Elementvektor r_e: Knoten in ihren (gedrehten) Richtungen,
    // Verdrehungen 0, Gelenk-Freiheitsgrade mit der lokalen Verschiebung des Stabendes, innere Freiheitsgrade
    // (Schichtenstab) 0
    starrkoerper_vektor(ux: number, uz: number): number[] {
        const r = new Array(this.neqeG).fill(0.0)
        const kn = [node[this.nod1], node[this.nod2]]
        for (let k = 0; k < 2; k++) {
            r[3 * k] = kn[k].co * ux - kn[k].si * uz
            r[3 * k + 1] = kn[k].si * ux + kn[k].co * uz
        }
        // Gelenk-Freiheitsgrade = lokale Verschiebung des Stabendes (Zeile von S·T wie ohne Gelenk)
        let ind = 5
        for (let i = 0; i < 6; i++) {
            if (this.gelenk[i] <= 0) continue
            ind++
            const off = i < 3 ? 0 : 3
            r[ind] = this.r_ST[i][0] * r[off] + this.r_ST[i][1] * r[off + 1]
        }
        return r
    }

    //---------------------------------------------------------------------------------------------
    // Bodenbewegung: M_e r_e auf die freien Gleichungen addieren (r_e siehe starrkoerper_vektor).
    // Die Zeilen der gehaltenen Freiheitsgrade fallen weg, ihre Spalten wirken mit (Kopplung M_fs 1).
    // Rückgabe r_e^T M_e r_e = Masse des Elements in dieser Richtung.
    addiere_masse_starrkoerper(ux: number, uz: number, b: number[]): number {
        if (!this.emassG.length) return 0.0
        const r = this.starrkoerper_vektor(ux, uz)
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
    // Zeitverlauf: Trägheitskräfte M_e a_e als Stabendgrößen, siehe element.ts
    traegheit_stabendgroessen(a: number[]): number[] {
        for (let j = 0; j < this.neqeG; j++) {
            let s = 0.0
            for (let k = 0; k < this.neqeG; k++) s += this.emassG[j][k] * a[k]
            this.F[j] = s
        }
        const erg: number[] = []
        for (let i = 0; i < 6; i++) {
            let s = 0.0
            for (let j = 0; j < this.neqe; j++) s += this.TfG2L[i][j] * this.F[j]
            if (i < 3) s = -s                          // linke Seite Vorzeichen nach KGV
            erg.push(s)
        }
        return erg
    }

    //---------------------------------------------------------------------------------------------
    // Zeitintegration mit N(t), siehe element.ts. Das Moment N·a·φ der starren Enden gehört nicht zum elastischen Stabende
    pdelta_matrizen(): { G: number[][], S: number[][] } | null {
        const N_alt = this.normalkraft
        this.normalkraft = -1.0
        this.berechneElementsteifigkeitsmatrix_Ksig()
        this.normalkraft = N_alt
        const G = this.estiff_sig.map((zeile) => zeile.slice())
        const S: number[][] = []
        for (let i = 0; i < 6; i++) {
            const zeile: number[] = []
            for (let k = 0; k < this.neqeG; k++) {
                let s = 0.0
                for (let j = 0; j < this.neqe; j++) s += this.TfG2L[i][j] * G[j][k]
                if (i === 2 && k === 2) s -= this.aL
                if (i === 5 && k === 5) s -= this.aR
                if (i < 3) s = -s                          // linke Seite Vorzeichen nach KGV
                zeile.push(s)
            }
            S.push(zeile)
        }
        return { G: G, S: S }
    }

    // Th. II. O.: zählt auch eine Zugkraft (Zugversteifung)? Nur beim Rubin-Stab
    protected zug_zaehlt(): boolean { return false }

    //---------------------------------------------------------------------------------------------
    // Wegsteuerung nach Th. II. O., siehe element.ts. N ist das Mittel der Normalkräfte an den Stabenden, nur Druck
    normalkraft_kopplung(u0: number[], ikomb: number, faktoren: number[]): TNormalkraftKopplung | null {
        let summe = 0.0
        for (let j = 0; j < this.neqeG; j++) summe += Math.abs(this.F[j])
        const N_frei = (this.FL[0] + this.FL[3]) / 2.0
        if (N_frei > 1.0e-9 * summe && !this.zug_zaehlt()) return null           // Zug; N = 0 (noch keine Längskraft) zählt zum Druck
        const c: number[] = []
        for (let j = 0; j < this.neqe; j++) c.push((this.TfG2L[3][j] - this.TfG2L[0][j]) / 2.0)
        return this.normalkraft_kopplung_rechnen(c, u0, ikomb, faktoren)
    }

    //---------------------------------------------------------------------------------------------
    traegheit_verlauf(a: number[]): (xs: number[]) => number[][] {
        const sl = this.sl
        const dichte = this.traegheit_dichte(a)
        return (xs: number[]) => traegheit_abweichung(xs, sl, dichte)
    }

    //---------------------------------------------------------------------------------------------
    // Masse mal Beschleunigung je Länge [längs, quer, Verdrehung] an der Stelle x, mit denselben Ansatzfunktionen wie die
    // Massenmatrix
    protected traegheit_dichte(a: number[]): (x: number) => number[] {
        const d: number[] = []                         // Beschleunigungen der Stabenden, lokal
        for (let i = 0; i < 6; i++) {
            let s = 0.0
            for (let j = 0; j < this.neqeG; j++) s += this.transU[i][j] * a[j]
            d.push(s)
        }
        const sl = this.sl
        const eta = this.eta
        const nenner = sl ** 3 + 12.0 * eta * sl
        const mue = this.mue + this.mue_last
        let J = 0.0
        if (drehmasse) J = this.wichte * this.Iy / 10
        // w = c0 + c1 x + c2 x² + c3 x³,   phi = -w' - 6 eta c3
        const c0 = d[1]
        const c1 = (-12.0 * eta * (d[1] - d[4]) - (sl ** 3 + 6.0 * eta * sl) * d[2] + 6.0 * eta * sl * d[5]) / nenner
        const c2 = (-3.0 * sl * (d[1] - d[4]) + (2.0 * sl ** 2 + 6.0 * eta) * d[2] + (sl ** 2 - 6.0 * eta) * d[5]) / nenner
        const c3 = (2.0 * (d[1] - d[4]) - sl * d[2] - sl * d[5]) / nenner
        return (x: number) => {
            const u = d[0] + (d[3] - d[0]) * x / sl
            const w = c0 + x * (c1 + x * (c2 + x * c3))
            const phi = -(c1 + x * (2.0 * c2 + x * 3.0 * c3)) - 6.0 * eta * c3
            return [mue * u, mue * w, J * phi]
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneElementsteifigkeitsmatrix_Ksig() {

        let sum: number
        let j: number, k: number
        const help = Array.from(Array(6), () => new Array(this.neqeG));

        for (j = 0; j < 6; j++) {
            for (k = 0; k < this.neqeG; k++) {
                sum = 0.0
                for (let l = 0; l < 6; l++) {
                    sum = sum + this.ksig[j][l] * this.transU[l][k]
                }
                help[j][k] = sum
            }
        }


        for (j = 0; j < this.neqeG; j++) {
            for (k = 0; k < this.neqeG; k++) {
                sum = 0.0
                for (let l = 0; l < 6; l++) {
                    sum = sum + this.transU[l][j] * help[l][k]
                }
                this.estiff_sig[j][k] = -sum * this.normalkraft
            }
        }
        this.starre_enden_ksig()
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
    // Elementkräfte aus den Verformungen this.u (ohne Elementlasten): hier linear F = estiffG u; der Schichtenstab
    // rechnet bei nichtlinearem Material über die Querschnitte
    protected kraft_aus_verformung(_iLastf: number, _nur_steifigkeit: boolean) {
        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < this.neqeG; k++) sum += this.estiffG[j][k] * this.u[k]
            this.F[j] = sum
        }
    }

    //---------------------------------------------------------------------------------------------
    berechneInterneKraefte(ielem: number, iLastf: number, iter: number, u: number[], nur_steifigkeit = false) {

        let ieq: number, i: number, j: number
        let sum: number

        for (j = 0; j < this.neqeG; j++) {                           // Stabverformungen
            ieq = this.lm[j]
            if (ieq === -1) {
                this.u[j] = 0
            } else {
                this.u[j] = this.bau_verschoben ? u[ieq] - this.u_akt[j] : u[ieq]     // Bauzustände: ab Einbau
            }
        }

        this.kraft_aus_verformung(iLastf, nur_steifigkeit)
        // Kriechen und Schwinden: Betonkräfte S = (K e + r + φ_h S_n)/(1 + φ_h), K e/(1 + φ_h) steckt schon in estiffG;
        // S ist nur der Anteil des Stabes: Bettung und Schubbettung K_B e stehen ohne 1/(1 + φ_h) in estiffG (der Boden
        // kriecht nicht) und gehören weder in S noch in die Spannungsgeschichte
        if (this.kr_aktiv() && !nur_steifigkeit && !(THIIO_flag === 0 && matprop_flag === 0)) {
            const e = new Array(6).fill(0.0)
            for (i = 0; i < 6; i++) for (j = 0; j < this.neqeG; j++) e[i] += this.transU[i][j] * this.u[j]
            const km = 1.0 / (1.0 + this.kr_phih)
            const zus = new Array(6).fill(0.0)
            for (i = 0; i < 6; i++) {
                let Ke = 0.0
                for (j = 0; j < 6; j++) Ke += (this.estm[i][j] - this.estmB[i][j]) * e[j]
                zus[i] = (this.kr_r[i] + this.kr_phih * this.kr_Sn[i]) * km
                this.kr_S[i] = Ke * km + zus[i]
            }
            for (j = 0; j < this.neqeG; j++) {
                sum = 0.0
                for (i = 0; i < 6; i++) sum += this.transU[i][j] * zus[i]
                this.F[j] += sum
            }
        }

        // geschlossene Gelenke mit Bauphase: c·(b^T u - s_ref)·b
        this.penalty_skala = 0.0
        for (const g of this.bau_gelenke) {
            if (!g.zu_ist) continue
            let s = -g.s_ref, s_betrag = Math.abs(g.s_ref)
            for (j = 0; j < this.neqeG; j++) { s += g.b[j] * this.u[j]; s_betrag += Math.abs(g.b[j] * this.u[j]) }
            for (j = 0; j < this.neqeG; j++) this.F[j] += g.c * s * g.b[j]
            this.penalty_skala += g.c * s_betrag
        }


        // internen Kraftvektor berechnen für Iterationen

        for (j = 0; j < this.neqeG; j++) {
            ieq = this.lm[j]
            if (ieq >= 0) {
                R_internal[ieq] += this.F[j]
            }
        }

        // normale Elementlasten hinzufügen

        if (nur_steifigkeit) {
            // nur K·u (Formen im Zeitverlauf)
        } else if (THIIO_flag === 0 && matprop_flag === 0) {

            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf === iLastf)) {
                    for (i = 0; i < this.neqeG; i++) {
                        this.F[i] = this.F[i] + eload[ieload].el_r[i]
                    }
                }
            }
        }
        else if (THIIO_flag === 1 || matprop_flag > 0) { // ikomb=iLastf

            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element === ielem) {
                    const index = eload[ieload].lf - 1
                    if (kombiTabelle[iLastf - 1][index] !== 0.0) {

                        for (i = 0; i < this.neqeG; i++) {
                            this.F[i] = this.F[i] + eload[ieload].el_r[i] * kombiTabelle[iLastf - 1][index]
                        }
                    }
                }
            }

            if (iter > 0) {
                for (i = 0; i < this.neqeG; i++) {                            // Schiefstellung
                    this.F[i] = this.F[i] + this.Fe[i]// + this.FeVor[i]        // FeVor enthält kombiTabelle
                }
            }

        }

        //console.log("element F global ", this.F)


        // Federgelenke: estiffG enthält c_T·b·b^T; bei nichtlinearen Federn durch die Federkraft F(s)·b ersetzen,
        // s = b^T u + Anteil der vorgegebenen Knotenverformungen der Kombination. Erst hier (nach den
        // Elementlasten), damit die Normalkraft für die M-N-Interaktion aus demselben Schritt stammt; die
        // Korrektur dF·b ändert bei Momenten- und Querkraftfedern die Normalkraft nicht.
        if (this.gelenkfedern.length > 0 && !nur_steifigkeit) {
            let Na = 0.0, Ne = 0.0
            for (j = 0; j < this.neqe; j++) {
                Na -= this.TfG2L[0][j] * this.F[j]
                Ne += this.TfG2L[3][j] * this.F[j]
            }
            for (const f of this.gelenkfedern) {
                let s_u = 0.0
                for (j = 0; j < this.neqeG; j++) s_u += f.b[j] * this.u[j]
                if (f.gesetz.ist_linear()) {
                    f.s = s_u
                    continue
                }
                f.N = f.i < 3 ? Na : Ne
                let s = s_u
                for (const [ieload, sb] of f.d0) {
                    const faktor = kombiTabelle[iLastf - 1]?.[eload[ieload].lf - 1] ?? 0.0
                    s += faktor * sb
                }
                const F_feder = this.feder_kraft(f, s)
                const dF = F_feder - f.cT * s_u
                for (j = 0; j < this.neqeG; j++) {
                    this.F[j] += dF * f.b[j]
                    ieq = this.lm[j]
                    if (ieq >= 0) R_internal[ieq] += dF * f.b[j]
                }
                f.s = s
                f.s_komb[iLastf - 1] = f.sigma * s
                f.plast_komb[iLastf - 1] = f.gesetz.ist_plastisch()
                f.N_komb[iLastf - 1] = f.N
                f.Fy_komb[iLastf - 1] = f.gesetz.fliessgrenze ? f.gesetz.fliessgrenze(f.sigma * F_feder) : NaN
                f.zustand_komb[iLastf - 1] = f.gesetz.zustand?.() ?? ''
            }
        }

        // TODO ?? Bei gedrehten Lagern erst ins x,z Koordinatensystem zurückdrehen, siehe Excel ab Zeile 434

        for (i = 0; i < 6; i++) {
            sum = 0.0
            for (j = 0; j < this.neqe; j++) {
                sum += this.TfG2L[i][j] * this.F[j]
            }
            this.FL[i] = sum
        }
        const th2_lasten = THIIO_flag === 1 && !nur_steifigkeit
        this.starre_enden_moment(ielem, iLastf - 1, th2_lasten && iter > 0, th2_lasten)
        this.FL[2] -= this.M_starr[0]
        this.FL[5] -= this.M_starr[1]


        for (i = 0; i < 3; i++) this.FL[i] = -this.FL[i];  // Linke Seite Vorzeichen nach KGV

        if (THIIO_flag === 0) {
            this.normalkraft = 0.0
        } else {
            this.normalkraft = (this.FL[0] + this.FL[3]) / 2.0
            if (this.normalkraft > 0.0 && !this.zug_zaehlt()) this.normalkraft = 0.0           // keine Zugversteifung
        }

        for (i = 0; i < 6; i++) { // Verformungen lokal
            sum = 0.0
            for (j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * this.u[j]
            }
            this.edispL[i] = sum
        }

        this.NL = this.FL[0]                               // Verformungen, Schnittgrößen am Stabanfang für Zustandslinien
        this.VL = this.FL[1]
        this.ML = this.FL[2]
        this.uL = this.edispL[0]
        this.wL = this.edispL[1]
        this.phiL = this.edispL[2]
        this.NR = this.FL[3]

        return this.FL;
    }

    //---------------------------------------------------------------------------------------------
    berechneLagerkraefte() {

        let nodi: number

        for (let i = 0; i < 2; i++) {
            nodi = this.nod[i]
            lagerkraft[nodi][0] = lagerkraft[nodi][0] - this.F[3 * i]
            lagerkraft[nodi][1] = lagerkraft[nodi][1] - this.F[3 * i + 1]
            lagerkraft[nodi][2] = lagerkraft[nodi][2] - this.F[3 * i + 2]
        }

    }

    //---------------------------------------------------------------------------------------------
    // lokale Streckenlast (px längs, pz quer) am Anfang und Ende des Teilelements
    protected streckenlast_lokal(ieload: number): [number, number, number, number] | null {
        const l = eload[ieload]
        const c = this.cosinus, s = this.sinus
        switch (l.art) {
            case 0: return [0, 0, l.pL, l.pR]
            case 1: return [s * l.pL, s * l.pR, c * l.pL, c * l.pR]
            case 2: { const f = this.dx / this.sl0; return [s * l.pL * f, s * l.pR * f, c * l.pL * f, c * l.pR * f] }
            case 3: return [c * l.pL, c * l.pR, -s * l.pL, -s * l.pR]
            case 4: { const f = this.dz / this.sl0; return [c * l.pL * f, c * l.pR * f, -s * l.pL * f, -s * l.pR * f] }
        }
        return null
    }

    berechneElementlasten(ieload: number) {

        const sl = this.sl
        const sl2 = sl * sl
        const sl3 = sl2 * sl

        if (eload[ieload].art === 0) {                          // Trapezstreckenlast senkrecht auf Stab

            const p1 = -sl * (eload[ieload].pR + eload[ieload].pL) / 2.0 / 60.0
            const p2 = -sl * (eload[ieload].pR - eload[ieload].pL) / 2.0 / 60.0
            eload[ieload].re[0] = 0
            eload[ieload].re[3] = 0

            eload[ieload].re[1] = 30.0 * p1 - (10.0 + 2.0 * this.psi) * p2 // VL
            eload[ieload].re[4] = 30.0 * p1 + (10.0 + 2.0 * this.psi) * p2 // VR

            eload[ieload].re[2] = -5.0 * sl * p1 + sl * this.psi * p2
            eload[ieload].re[5] = 5.0 * sl * p1 + sl * this.psi * p2

            let qL = eload[ieload].pL
            let mq = (eload[ieload].pR - eload[ieload].pL) / sl;
            let psi = this.eta
            eload[ieload].C1 = ((120 * sl * psi + 10 * sl ** 3) * qL + 40 * sl ** 2 * mq * psi + 3 * sl ** 4 * mq) / (240 * psi + 20 * sl ** 2);
            eload[ieload].C2 = -((60 * sl ** 2 * psi + 5 * sl ** 4) * qL + 30 * sl ** 3 * mq * psi + 2 * sl ** 5 * mq) / (720 * psi + 60 * sl ** 2);

        }
        else if (eload[ieload].art === 1) {                     // Trapezstreckenlast z-Richtung

            let pL = eload[ieload].pL
            let pR = eload[ieload].pR

            let pzL = this.cosinus * pL                         // Lastanteil senkrecht auf Stab
            let pzR = this.cosinus * pR
            let pxL = this.sinus * pL                           // Lastanteil parallel zum Stab
            let pxR = this.sinus * pR

            const p1 = -sl * (pzR + pzL) / 2.0 / 60.0
            const p2 = -sl * (pzR - pzL) / 2.0 / 60.0

            eload[ieload].re[0] = -sl * (2 * pxL + pxR) / 6
            eload[ieload].re[3] = -sl * (pxL + 2 * pxR) / 6

            eload[ieload].re[1] = 30.0 * p1 - (10.0 + 2.0 * this.psi) * p2 // VL
            eload[ieload].re[4] = 30.0 * p1 + (10.0 + 2.0 * this.psi) * p2 // VR

            eload[ieload].re[2] = -5.0 * sl * p1 + sl * this.psi * p2
            eload[ieload].re[5] = 5.0 * sl * p1 + sl * this.psi * p2

            let qL = pzL
            let mq = (pzR - pzL) / sl;
            let psi = this.eta
            eload[ieload].C1 = ((120 * sl * psi + 10 * sl ** 3) * qL + 40 * sl ** 2 * mq * psi + 3 * sl ** 4 * mq) / (240 * psi + 20 * sl ** 2);
            eload[ieload].C2 = -((60 * sl ** 2 * psi + 5 * sl ** 4) * qL + 30 * sl ** 3 * mq * psi + 2 * sl ** 5 * mq) / (720 * psi + 60 * sl ** 2);

        }
        else if (eload[ieload].art === 2) {                     // Trapezstreckenlast z-Richtung, Projektion

            let pL = eload[ieload].pL * this.dx / this.sl0
            let pR = eload[ieload].pR * this.dx / this.sl0

            let pzL = this.cosinus * pL                         // Lastanteil senkrecht auf Stab
            let pzR = this.cosinus * pR
            let pxL = this.sinus * pL                           // Lastanteil parallel zum Stab
            let pxR = this.sinus * pR

            const p1 = -sl * (pzR + pzL) / 2.0 / 60.0
            const p2 = -sl * (pzR - pzL) / 2.0 / 60.0

            eload[ieload].re[0] = -sl * (2 * pxL + pxR) / 6
            eload[ieload].re[3] = -sl * (pxL + 2 * pxR) / 6

            eload[ieload].re[1] = 30.0 * p1 - (10.0 + 2.0 * this.psi) * p2 // VL
            eload[ieload].re[4] = 30.0 * p1 + (10.0 + 2.0 * this.psi) * p2 // VR

            eload[ieload].re[2] = -5.0 * sl * p1 + sl * this.psi * p2
            eload[ieload].re[5] = 5.0 * sl * p1 + sl * this.psi * p2

            let qL = pzL
            let mq = (pzR - pzL) / sl;
            let psi = this.eta
            eload[ieload].C1 = ((120 * sl * psi + 10 * sl ** 3) * qL + 40 * sl ** 2 * mq * psi + 3 * sl ** 4 * mq) / (240 * psi + 20 * sl ** 2);
            eload[ieload].C2 = -((60 * sl ** 2 * psi + 5 * sl ** 4) * qL + 30 * sl ** 3 * mq * psi + 2 * sl ** 5 * mq) / (720 * psi + 60 * sl ** 2);

        }
        else if (eload[ieload].art === 3) {                     // Trapezstreckenlast x-Richtung

            let pL = eload[ieload].pL
            let pR = eload[ieload].pR

            let pzL = -this.sinus * pL                          // Lastanteil senkrecht auf Stab
            let pzR = -this.sinus * pR
            let pxL = this.cosinus * pL                         // Lastanteil parallel zum Stab
            let pxR = this.cosinus * pR

            const p1 = -sl * (pzR + pzL) / 2.0 / 60.0
            const p2 = -sl * (pzR - pzL) / 2.0 / 60.0

            eload[ieload].re[0] = -sl * (2 * pxL + pxR) / 6
            eload[ieload].re[3] = -sl * (pxL + 2 * pxR) / 6

            eload[ieload].re[1] = 30.0 * p1 - (10.0 + 2.0 * this.psi) * p2 // VL
            eload[ieload].re[4] = 30.0 * p1 + (10.0 + 2.0 * this.psi) * p2 // VR

            eload[ieload].re[2] = -5.0 * sl * p1 + sl * this.psi * p2
            eload[ieload].re[5] = 5.0 * sl * p1 + sl * this.psi * p2

            let qL = pzL
            let mq = (pzR - pzL) / sl;
            let psi = this.eta
            eload[ieload].C1 = ((120 * sl * psi + 10 * sl ** 3) * qL + 40 * sl ** 2 * mq * psi + 3 * sl ** 4 * mq) / (240 * psi + 20 * sl ** 2);
            eload[ieload].C2 = -((60 * sl ** 2 * psi + 5 * sl ** 4) * qL + 30 * sl ** 3 * mq * psi + 2 * sl ** 5 * mq) / (720 * psi + 60 * sl ** 2);

        }
        else if (eload[ieload].art === 4) {                     // Trapezstreckenlast x-Richtung, Projektion

            let pL = eload[ieload].pL * this.dz / this.sl0
            let pR = eload[ieload].pR * this.dz / this.sl0

            let pzL = -this.sinus * pL                          // Lastanteil senkrecht auf Stab
            let pzR = -this.sinus * pR
            let pxL = this.cosinus * pL                         // Lastanteil parallel zum Stab
            let pxR = this.cosinus * pR

            const p1 = -sl * (pzR + pzL) / 2.0 / 60.0
            const p2 = -sl * (pzR - pzL) / 2.0 / 60.0

            eload[ieload].re[0] = -sl * (2 * pxL + pxR) / 6
            eload[ieload].re[3] = -sl * (pxL + 2 * pxR) / 6

            eload[ieload].re[1] = 30.0 * p1 - (10.0 + 2.0 * this.psi) * p2 // VL
            eload[ieload].re[4] = 30.0 * p1 + (10.0 + 2.0 * this.psi) * p2 // VR

            eload[ieload].re[2] = -5.0 * sl * p1 + sl * this.psi * p2
            eload[ieload].re[5] = 5.0 * sl * p1 + sl * this.psi * p2

            let qL = pzL
            let mq = (pzR - pzL) / sl;
            let psi = this.eta
            eload[ieload].C1 = ((120 * sl * psi + 10 * sl ** 3) * qL + 40 * sl ** 2 * mq * psi + 3 * sl ** 4 * mq) / (240 * psi + 20 * sl ** 2);
            eload[ieload].C2 = -((60 * sl ** 2 * psi + 5 * sl ** 4) * qL + 30 * sl ** 3 * mq * psi + 2 * sl ** 5 * mq) / (720 * psi + 60 * sl ** 2);

        }
        else if (eload[ieload].art === 5) {              // Temperatur

            eload[ieload].kappa_dT = this.alphaT * (eload[ieload].Tu - eload[ieload].To) / this.h
            eload[ieload].eps_Ts = this.alphaT * ((eload[ieload].Tu - eload[ieload].To) * this.z_schwerachse() / this.h + eload[ieload].To)

            eload[ieload].re[0] = this.emodul * this.area * eload[ieload].eps_Ts * this.faktor_dehn
            eload[ieload].re[3] = -this.emodul * this.area * eload[ieload].eps_Ts * this.faktor_dehn

            eload[ieload].re[1] = 0.0
            eload[ieload].re[4] = 0.0

            eload[ieload].re[2] = this.emodul * this.Iy * eload[ieload].kappa_dT
            eload[ieload].re[5] = -this.emodul * this.Iy * eload[ieload].kappa_dT

            if (this.ideell_bs) {                        // α_T des Stahls größer als beim Beton (ideell.ts)
                const ez = this.vorspann_einspannung(ieload)
                const re = eload[ieload].re
                re[0] -= ez.N; re[1] -= ez.V; re[2] -= ez.M0
                re[3] += ez.N; re[4] += ez.V; re[5] += ez.ML
            }
        }
        else if (eload[ieload].art === 6) {              // Einzellast ooder Moment

            const x = eload[ieload].x
            const P = eload[ieload].P
            const M = eload[ieload].M
            const eta = this.eta
            const EI = this.emodul * this.Iy
            const alf = 12 * sl * eta + sl3
            //console.log("Einzellast", x, P, M)

            eload[ieload].CwP = -((36 * x ** 2 - 36 * sl * x) * P * eta ** 2 + (-3 * x ** 4 + 6 * sl * x ** 3 - 3 * sl3 * x) * P * eta + (x ** 6 - 3 * sl * x ** 5 + 3 * sl2 * x ** 4 - sl3 * x ** 3) * P) / 3 / alf / EI;
            eload[ieload].CphiP = ((2 * x ** 5 - 5 * sl * x ** 4 + 4 * sl2 * x ** 3 - sl3 * x ** 2) * P) / 2 / alf / EI;
            eload[ieload].CwM = ((2 * x ** 5 - 5 * sl * x ** 4 + 4 * sl2 * x ** 3 - sl3 * x ** 2) * M) / 2 / alf / EI
            eload[ieload].CphiM = -((12 * x ** 2 - 12 * sl * x) * M * eta + (3 * x ** 4 - 6 * sl * x ** 3 + 4 * sl2 * x ** 2 - sl3 * x) * M) / alf / EI

            eload[ieload].re[0] = 0.0
            eload[ieload].re[3] = 0.0


            const VL_P = (12 * (x - sl) * P * eta + (-2 * x ** 3 + 3 * sl * x ** 2 - sl3) * P) / alf
            const VR_P = -VL_P - P

            const ML_P = -(6 * (x - sl) * x * P * eta + (-sl * x ** 3 + 2 * sl2 * x ** 2 - sl3 * x) * P) / alf
            const MR_P = VR_P * sl + P * x - ML_P

            const VL_M = (6 * (x ** 2 - sl * x) * M) / alf
            const VR_M = -VL_M

            const ML_M = (12 * (x - sl) * M * eta + (-3 * sl * x ** 2 + 4 * sl2 * x - sl3) * M) / alf
            const MR_M = -ML_M - M - VL_M * sl

            eload[ieload].re[1] = VL_P + VL_M
            eload[ieload].re[4] = VR_P + VR_M

            eload[ieload].re[2] = ML_P + ML_M
            eload[ieload].re[5] = MR_P + MR_M

        }

        else if (eload[ieload].art === 8) {              // Knotenverformungen

            // vorgegebene Knotenverformung (Knotensystem) mit den Zeilen von transU auf die elastischen
            // Stabenden übertragen: berücksichtigt starre Enden (-aL·phi0 bzw. +aR·phi0) und Gelenke
            // (Zeilen gelenkiger Freiheitsgrade haben in den Knotenspalten keine Einträge)
            const d0 = Array(6).fill(0.0)
            const off = (eload[ieload].node0 === this.nod1) ? 0 : 3
            d0[off] = eload[ieload].dispx0
            d0[off + 1] = eload[ieload].dispz0
            d0[off + 2] = eload[ieload].phi0
            for (let i = 0; i < 6; i++) {
                let sum = 0.0
                for (let j = 0; j < 6; j++) sum += this.transU[i][j] * d0[j]
                eload[ieload].dispL0[i] = sum
            }
            for (let j = 0; j < 6; j++) {
                let sum = 0.0
                for (let k = 0; k < 6; k++) {
                    sum += this.estmL2[j][k] * eload[ieload].dispL0[k]
                }
                eload[ieload].re[j] = sum
            }
        }

        else if (eload[ieload].art === 11) {             // Versetzung: Sprung dispL0 zwischen Knoten und elastischem Stabende

            for (let j = 0; j < 6; j++) {
                let sum = 0.0
                for (let k = 0; k < 6; k++) sum += this.estmL2[j][k] * eload[ieload].dispL0[k]
                eload[ieload].re[j] = sum
            }
        }

        else if (eload[ieload].art === 9 && this.spann_ideell) {   // Vorspannung über Spannglieder (ideell.ts)

            const ez = this.vorspann_einspannung(ieload)
            const re = eload[ieload].re
            re[0] = -ez.N; re[1] = -ez.V; re[2] = -ez.M0
            re[3] = ez.N; re[4] = ez.V; re[5] = ez.ML
        }
        else if (eload[ieload].art === 9) {              // zentrische Vorspannung

            eload[ieload].re[0] = -this.area * eload[ieload].sigmaV * this.faktor_dehn
            eload[ieload].re[3] = this.area * eload[ieload].sigmaV * this.faktor_dehn

            eload[ieload].re[1] = 0.0
            eload[ieload].re[4] = 0.0
            eload[ieload].re[2] = 0.0
            eload[ieload].re[5] = 0.0
        }
        else if (eload[ieload].art === 10) {              // Spannschloss

            eload[ieload].re[0] = -this.emodul * this.area * eload[ieload].delta_s / sl * this.faktor_dehn
            eload[ieload].re[3] = this.emodul * this.area * eload[ieload].delta_s / sl * this.faktor_dehn

            eload[ieload].re[1] = 0.0
            eload[ieload].re[4] = 0.0
            eload[ieload].re[2] = 0.0
            eload[ieload].re[5] = 0.0
        }


        for (let j = 0; j < this.neqeG; j++) {
            let sum = 0.0
            for (let k = 0; k < 6; k++) {
                sum += this.transU[k][j] * eload[ieload].re[k]
            }
            eload[ieload].el_r[j] = sum
        }

        // vorgegebene Knotenverformung spannt die Federgelenke: Anteil c·b·(b^T d0), d0 nur in den Knotenspalten
        if (eload[ieload].art === 8 && this.gelenkfedern.length > 0) {
            const d0 = new Array(this.neqeG).fill(0.0)
            const off = (eload[ieload].node0 === this.nod1) ? 0 : 3
            d0[off] = eload[ieload].dispx0
            d0[off + 1] = eload[ieload].dispz0
            d0[off + 2] = eload[ieload].phi0
            for (const f of this.gelenkfedern) {
                let sb = 0.0
                for (let j = 0; j < this.neqeG; j++) sb += f.b[j] * d0[j]
                f.d0.set(ieload, sb)
                if (!f.gesetz.ist_linear()) continue     // nichtlinear: b^T d0 geht in s ein (berechneInterneKraefte)
                const c = this.feder_tangente(f, f.s)
                for (let j = 0; j < this.neqeG; j++) eload[ieload].el_r[j] += c * f.b[j] * sb
            }
        }

        // Th. II. O.: Abtriebskraft am starren Ende aus der vorgegebenen Drehung
        if (eload[ieload].art === 8) {
            if (eload[ieload].node0 === this.nod1) eload[ieload].el_r[2] += this.k_starr[0] * eload[ieload].phi0
            else eload[ieload].el_r[5] += this.k_starr[1] * eload[ieload].phi0
        }

        // ebenso die geschlossenen Gelenke mit Bauphase
        if (eload[ieload].art === 8 && this.bau_gelenke.some((g) => g.zu_ist)) {
            const d0 = new Array(this.neqeG).fill(0.0)
            const off = (eload[ieload].node0 === this.nod1) ? 0 : 3
            d0[off] = eload[ieload].dispx0
            d0[off + 1] = eload[ieload].dispz0
            d0[off + 2] = eload[ieload].phi0
            for (const g of this.bau_gelenke) {
                if (!g.zu_ist) continue
                let sb = 0.0
                for (let j = 0; j < this.neqeG; j++) sb += g.b[j] * d0[j]
                for (let j = 0; j < this.neqeG; j++) eload[ieload].el_r[j] += g.c * g.b[j] * sb
            }
        }

        //console.log("elementload global ", eload[ieload].el_r)

    }

    //---------------------------------------------------------------------------------------------
    // Biegestab mit ideellen Querschnittswerten: Spannungen an der Stelle x aus N, M im Lastfall bzw. in der Kombination
    // lf (Th. I. O.: Lastfälle, dann Kombinationen; sonst nur Kombinationen)
    ideell_spannungen_bei(x: number, N: number, M: number, lf: number): TIdeellSpannung[] {
        if (!this.ideell_bs) return []
        const sigma: { name: string; s: number; zuwachs: boolean }[] = []
        const faktor = (lastfall: number): number => {
            if (!(THIIO_flag === 0 && matprop_flag === 0)) return kombiTabelle[lf]?.[lastfall - 1] ?? 0
            if (lf >= nlastfaelle) return kombiTabelle[lf - nlastfaelle]?.[lastfall - 1] ?? 0
            if (lastfall - 1 === lf) return 1
            return 0
        }
        if (this.spann_ideell && lf >= 0) for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.art !== 9) continue
            const f = faktor(l.lf)
            if (f !== 0) sigma.push({ name: l.spannglied, s: f * l.sigmaV, zuwachs: l.ist_zuwachs })
        }
        const x_stab = Math.min(Math.max(x, 0), this.sl)
        let temp: TIdeellTemperatur | null = null
        if (lf >= 0) temp = this.temperatur_summe(faktor)
        return ideell_spannungen(this.ideell_bs, x_stab, this.sl, N, M, sigma, this.ideell_zeit_bei(x_stab, lf), temp)
    }

    //---------------------------------------------------------------------------------------------
    // Abstand der Systemlinie von der Oberkante [m]: Schwerachse, mit Bewehrung bzw. Spannglied die ideelle
    z_schwerachse(): number {
        if (this.ideell_bs) return this.ideell_bs.zi
        return this.zso
    }

    // Temperatur mit T_o oben und T_u unten, auf die Systemlinie bezogen
    private temperatur_achse(To: number, Tu: number): TIdeellTemperatur {
        const dT = (Tu - To) / this.h
        return { Ts: To + dT * this.z_schwerachse(), dT, alphaT: this.alphaT }
    }

    // Temperatur aller Lastfälle mit ihren Faktoren, null = keine
    private temperatur_summe(faktor: (lastfall: number) => number): TIdeellTemperatur | null {
        let To = 0.0, Tu = 0.0, vorhanden = false
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.art !== 5) continue
            const f = faktor(l.lf)
            if (f === 0.0) continue
            To += f * l.To
            Tu += f * l.Tu
            vorhanden = true
        }
        if (!vorhanden) return null
        return this.temperatur_achse(To, Tu)
    }
    private temperatur_kombination(ikomb: number): TIdeellTemperatur | null {
        return this.temperatur_summe((lastfall) => kombiTabelle[ikomb]?.[lastfall - 1] ?? 0.0)
    }

    // Krümmung des Stabes aus einer Temperaturlast, mit Bewehrung einschließlich der größeren Wärmedehnung des Betonstahls
    temperatur_kruemmung(To: number, Tu: number): number {
        let kappa = this.alphaT * (Tu - To) / this.h
        if (this.ideell_bs) {
            const { MV } = waerme_polynome(this.ideell_bs, this.temperatur_achse(To, Tu), this.sl)
            kappa -= MV[0] / (this.emodul * this.Iy)
        }
        return kappa
    }

    // Verformt die Last den beidseitig eingespannten Stab zwischen den Knoten (vorspann_einspannung)? Vorspannung über
    // Spannglieder, Temperatur nur mit Spannglied im Verbund (Betonstahl: über die Länge konstant, also keine Verformung)
    private hat_spannglied_feld(ieload: number): boolean {
        if (!this.spann_ideell) return false
        if (eload[ieload].art === 9) return true
        if (eload[ieload].art !== 5) return false
        return this.spann_ideell.some((sp) => !sp.ohne_verbund)
    }

    // Zustand aus Kriechen, Schwinden und Relaxation für die Spannungen, null = keine Zeitschritte gerechnet
    private kr_zustand_spannungen() {
        if (!this.kr_ideell() || (THIIO_flag === 0 && matprop_flag === 0)) return null
        const gerechnet = this.kr_eps.some((r) => r.some((v) => v !== 0.0))
        if (!gerechnet) return null
        const kopie = (feld: number[][]) => feld.map((r) => r.slice())
        return { grenzen: this.kr_grenzen.slice(), eps: kopie(this.kr_eps), frei: kopie(this.kr_frei), relax: kopie(this.kr_relax), cs: kopie(this.kr_cs) }
    }

    // derselbe Zustand in der Kombination lf an der Stelle x, zwischen den Stellen quadratisch wie die Vordehnungen
    private ideell_zeit_bei(x: number, lf: number): TIdeellZeit | null {
        if (THIIO_flag === 0 && matprop_flag === 0) return null
        const z = this.sg_kontext_komb[lf]?.kr_i
        if (!z) return null
        let j = 0
        while (j + 2 < z.grenzen.length && x > z.grenzen[j + 1] * this.sl) j++
        const xa = z.grenzen[j] * this.sl, h = (z.grenzen[j + 1] - z.grenzen[j]) * this.sl
        const t = h > 0.0 ? (x - xa) / h : 0.0
        const wert = (r: number[]) => {
            const a = r[3 * j], m = r[3 * j + 1], e = r[3 * j + 2]
            return a + (-3.0 * a + 4.0 * m - e) * t + (2.0 * a - 4.0 * m + 2.0 * e) * t * t
        }
        return { e0: wert(z.frei[0]), k0: wert(z.frei[2]), eps: wert(z.eps[0]), kap: wert(z.eps[2]), relax: z.relax.map(wert), verlust_cs: z.cs.map(wert) }
    }

    //---------------------------------------------------------------------------------------------
    // Verlängerung der Achse des Spannglieds im Element ohne seine Wärmedehnung [m] im Lastfall lf_index (Th. I. O., nach berechneInterneKraefte)
    verlaengerung_spannglied(name: string, lf_index: number): number {
        if (!this.isActive || !this.spann_ideell) return 0.0
        const sp = this.spann_ideell.find((s) => s.name === name)
        if (!sp) return 0.0
        const knicke: number[] = []
        let waerme = 0.0                    // Wärmedehnung des Spannglieds selbst mal Länge
        for (let ie = 0; ie < neloads; ie++) {
            const l = eload[ie]
            if (l.element !== this.ielem || l.lf - 1 !== lf_index) continue
            if (l.art === 6) knicke.push(l.x)
            else if (l.art === 5 && this.h > 0.0) {
                const zp = this.z_schwerachse() + (sp.e[0] + 4.0 * sp.e[1] + sp.e[2]) / 6.0      // Mittel über das Element
                waerme += sp.alphaT * (l.To + (l.Tu - l.To) * zp / this.h) * this.sl
            }
        }
        const ctx = this.sg_kontext(this.ielem, lf_index)
        return spannglied_verlaengerung(sp.e, this.sl, knicke, (x) => this.sg_wert(ctx, x, 1, NaN)) - waerme
    }

    //---------------------------------------------------------------------------------------------
    // Vorspannung über die Spannglieder des Teilelements bzw. bei Temperatur die größere Wärmedehnung des Stahls: eingespannter Stab
    // mit den Schnittgrößen aus der Vordehnung
    vorspann_einspannung(ieload: number) {
        const l = eload[ieload]
        let p: { NV: number[], MV: number[] }
        if (l.art === 5) p = waerme_polynome(this.ideell_bs!, this.temperatur_achse(l.To, l.Tu), this.sl)
        else p = vorspann_polynome(this.spann_ideell ?? [], l.sigmaV, l.spannglied, this.sl)
        return einspannung_vordehnung(p.NV, p.MV, this.sl, this.emodul * this.area * this.faktor_dehn, this.emodul * this.Iy, this.eta)
    }

    //---------------------------------------------------------------------------------------------
    berechneElementlasten_Vorverformung(Fe: number[], u: number[], ikomb: number) {

        let ieq: number, i: number, j: number, k: number
        let sum: number

        let dispG = Array(10), FeL = Array(6)
        let v0 = Array(6).fill(0.0)

        for (j = 0; j < this.neqeG; j++) {                           // Stabverformungen
            ieq = this.lm[j]
            if (ieq === -1) {
                dispG[j] = 0
            } else {
                dispG[j] = u[ieq]
            }
        }

        for (i = 0; i < 6; i++) {
            sum = 0.0
            for (j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * dispG[j]
            }
            this.edisp0[i] = sum
        }

        for (j = 0; j < 6; j++) {
            sum = 0.0
            for (k = 0; k < 6; k++) {
                sum += this.normalkraft * this.ksig[j][k] * this.edisp0[k]    // this.normalkraft *
            }
            FeL[j] = sum     // lokal
        }


        // jetzt noch die Anteile aus Stabvorverformungen

        //         // wird nicht benutzt

        v0[1] = stabvorverformung_komb[this.ielem][ikomb].w0a
        v0[4] = stabvorverformung_komb[this.ielem][ikomb].w0e

        v0[2] = -(v0[4] - v0[1]) / this.sl
        v0[5] = v0[2]

        let v0m = stabvorverformung_komb[this.ielem][ikomb].w0m
        v0[2] = v0[2] - 4.0 * v0m / this.sl
        v0[5] = v0[5] + 4.0 * v0m / this.sl

        for (j = 0; j < 6; j++) {
            sum = 0.0
            for (k = 0; k < 6; k++) {
                sum += this.normalkraft * this.ksig[j][k] * v0[k]
            }
            FeL[j] += sum     // lokal
        }

        for (i = 0; i < this.neqeG; i++) {
            sum = 0.0
            for (j = 0; j < 6; j++) {
                sum += this.transU[j][i] * FeL[j]
            }
            this.Fe[i] = Fe[i] = sum          // global
        }

        const M0 = this.starre_enden_vorverformung(u, ikomb)
        this.Fe[2] += M0[0]
        this.Fe[5] += M0[1]
        Fe[2] = this.Fe[2]
        Fe[5] = this.Fe[5]
    }


    //---------------------------------------------------------------------------------------------
    get_edispL(edispL: number[], iLastfall: number) {

        let edisp: number[] = new Array(10)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = u_lf[ieq][iLastfall]              // in m, rad
            } else {
                edisp[j] = 0.0
            }
        }
        console.log("disp", edisp)

        for (let i = 0; i < 6; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        console.log("dispL", edispL)
    }


    //---------------------------------------------------------------------------------------------
    get_edispL_schiefstellung(edispL: number[], iKomb: number) {

        let edisp: number[] = new Array(10)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = u0_komb[ieq][iKomb]
            } else {
                edisp[j] = 0.0
            }
        }
        console.log("disp", edisp)

        for (let i = 0; i < 6; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        console.log("dispL", edispL)
    }

    //---------------------------------------------------------------------------------------------
    get_edispL_eigenform(edispL: number[], iKomb: number, ieigv: number) {

        let edisp: number[] = new Array(10)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = eigenform_container_u[iKomb - 1]._(ieq, ieigv)
            } else {
                edisp[j] = 0.0
            }
        }

        for (let i = 0; i < 6; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        this.innere_anhaengen(edispL, edisp)
    }


    //---------------------------------------------------------------------------------------------
    get_edispL_dyn_eigenform(edispL: number[], ieigv: number, form?: number[]) {   // form: statt der Eigenform (Zeitverlauf)

        let edisp: number[] = new Array(10)


        for (let j = 0; j < this.neqeG; j++) {
            let ieq = this.lm[j]
            if (ieq >= 0) {
                edisp[j] = (form ?? eigenform_dyn[ieigv])[ieq]
            } else {
                edisp[j] = 0.0
            }
        }

        for (let i = 0; i < 6; i++) {
            let sum = 0.0
            for (let j = 0; j < this.neqeG; j++) {
                sum += this.transU[i][j] * edisp[j]
            }
            edispL[i] = sum
        }
        this.innere_anhaengen(edispL, edisp)
    }

    // innere Freiheitsgrade (Schichtenstab) hinter die 6 lokalen Endwerte hängen, für uw_lokal
    private innere_anhaengen(edispL: number[], edisp: number[]) {
        const ni = this.anzahl_innere_fg()
        edispL.length = 6
        for (let i = 0; i < ni; i++) edispL.push(edisp[this.neqeG - ni + i])
    }

    // lokale Verschiebungen u, w an der Stelle x aus den Endwerten d[0..5] und den inneren Freiheitsgraden d[6..];
    // null = Biegelinie mit den Hermite-Ansätzen des Timoshenko-Stabes (Grafik)
    uw_lokal(_d: number[], _x: number): [number, number] | null { return null }

    // größte Verschiebung im Element aus d wie bei uw_lokal (Maßstab der Eigenformen), 0 ohne innere Freiheitsgrade
    max_uw_innen(d: number[], n = 20): number {
        if (this.anzahl_innere_fg() === 0) return 0.0
        let m = 0.0
        for (let i = 0; i <= n; i++) {
            const uw = this.uw_lokal(d, i * this.sl / n)
            if (uw) m = Math.max(m, Math.hypot(uw[0], uw[1]))
        }
        return m
    }

    //---------------------------------------------------------------------------------------------

    berechneElementSchnittgroessen(ielem: number, iLastf: number) {
        //-----------------------------------------------------------------------------------------

        // Stabendgrößen dieses Lastfalls bzw. dieser Kombination merken: an den starren Enden
        // gelten V und N vor einer Einzellast am Rand des elastischen Bereichs, nicht dahinter
        if (THIIO_flag === 0 && matprop_flag === 0) this.FL_lf[iLastf] = this.FL.slice()
        else {
            this.FL_komb[iLastf] = this.FL.slice()
            this.M_starr_komb[iLastf] = this.M_starr.slice()
        }


        const ctx = this.sg_kontext(ielem, iLastf)
        const theorie1 = THIIO_flag === 0 && matprop_flag === 0
        if (theorie1) this.sg_kontext_lf[iLastf] = ctx
        else this.sg_kontext_komb[iLastf] = ctx

        this.starre_enden_verformungen(ielem, iLastf)

        // Bauzustände: Verschiebung beim Einbau (der Stab wurde gerade zwischen die verschobenen Knoten gesetzt)
        // linear zu den Verformungen ab Einbau addieren, lokal an den elastischen Stabenden
        let akt: number[] | null = null
        if (!theorie1) {
            akt = this.bau_lage_einbau(iLastf)
            this.bau_akt_komb[iLastf] = akt
        }

        for (let iteil = 0; iteil < this.nTeilungen; iteil++) {

            const x = this.x_[iteil]
            const p = this.sg_wert(ctx, x, iteil, iteil > 0 ? this.x_[iteil - 1] : NaN)
            this.bau_lage_addieren(p, akt, x)

            if (theorie1) {

                if (this.k_0 > 0.0 || this.k_1 !== 0.0) {
                    if (Math.abs(p.press) > maxValue_lf[iLastf].press) maxValue_lf[iLastf].press = Math.abs(p.press)
                }
                if (Math.abs(p.N) > maxValue_lf[iLastf].N) maxValue_lf[iLastf].N = Math.abs(p.N)
                if (Math.abs(p.V) > maxValue_lf[iLastf].Vz) maxValue_lf[iLastf].Vz = Math.abs(p.V)
                if (Math.abs(p.M) > maxValue_lf[iLastf].My) maxValue_lf[iLastf].My = Math.abs(p.M)
                if (p.disp > maxValue_lf[iLastf].disp) maxValue_lf[iLastf].disp = p.disp

                this.M_[iLastf][iteil] = p.M
                this.V_[iLastf][iteil] = p.V
                this.N_[iLastf][iteil] = p.N
                this.u_[iLastf][iteil] = p.u
                this.w_[iLastf][iteil] = p.w
                this.phi_[iLastf][iteil] = p.phi
                this.bettung_[iLastf][iteil] = p.press

            } else {

                if (this.k_0 > 0.0 || this.k_1 !== 0.0) {
                    if (Math.abs(p.press) > maxValue_komb[iLastf].press) maxValue_komb[iLastf].press = Math.abs(p.press)
                }
                if (Math.abs(p.N) > maxValue_komb[iLastf].N) maxValue_komb[iLastf].N = Math.abs(p.N)
                if (Math.abs(p.V) > maxValue_komb[iLastf].Vz) maxValue_komb[iLastf].Vz = Math.abs(p.V)
                if (Math.abs(p.M) > maxValue_komb[iLastf].My) maxValue_komb[iLastf].My = Math.abs(p.M)
                if (p.disp > maxValue_komb[iLastf].disp) maxValue_komb[iLastf].disp = p.disp

                this.M_komb[iLastf][iteil] = p.M
                this.V_komb[iLastf][iteil] = p.V
                this.N_komb[iLastf][iteil] = p.N
                this.u_komb[iLastf][iteil] = p.u
                this.uG_komb[iLastf][iteil] = p.uG
                this.w_komb[iLastf][iteil] = p.w
                this.wG_komb[iLastf][iteil] = p.wG
                this.phi_komb[iLastf][iteil] = p.phi
                this.phiG_komb[iLastf][iteil] = p.phiG
                this.bettung_komb[iLastf][iteil] = p.press

                this.Vb_komb[iLastf][iteil] = p.Vb
                this.Nb_komb[iLastf][iteil] = p.Nb
                if (ctx.normalkraft < 0.0) {
                    if (Math.abs(p.Vb) > maxValue_komb[iLastf].Vz) maxValue_komb[iLastf].Vz = Math.abs(p.Vb)
                    if (Math.abs(p.Nb) > maxValue_komb[iLastf].N) maxValue_komb[iLastf].N = Math.abs(p.Nb)
                }
            }
        }
    }

    //---------------------------------------------------------------------------------------------
    // Bauzustände: Lage des Stabes beim Einbau, lokal an den elastischen Stabenden [u1, w1, u2, w2], null ohne Verschiebung.
    // Der Stab wird mit seinen starren Enden gerade zwischen die verschobenen Knoten gesetzt: die Drehung der Knoten zu
    // diesem Zeitpunkt zählt nicht, die starren Enden behalten ihre Länge und drehen sich mit der Stabachse.
    // Die Lage kommt auch zu den Verformungen der starren Enden (vorher starre_enden_verformungen aufrufen).
    private bau_lage_einbau(iLastf: number): number[] | null {

        if (!this.bau_verschoben) {
            this.bau_akt_starr_komb[iLastf] = null
            return null
        }

        // Verschiebung der Knoten in den Richtungen des Stabes
        const T = this.r_ST
        const u1 = T[0][0] * this.u_akt[0] + T[0][1] * this.u_akt[1]
        const w1 = T[1][0] * this.u_akt[0] + T[1][1] * this.u_akt[1]
        const u2 = T[3][0] * this.u_akt[3] + T[3][1] * this.u_akt[4]
        const w2 = T[4][0] * this.u_akt[3] + T[4][1] * this.u_akt[4]
        const phi = -(w2 - w1) / this.sl0

        const starr = { u: [this.u_akt[0], this.u_akt[3]], w: [this.u_akt[1], this.u_akt[4]], phi: phi }
        this.bau_akt_starr_komb[iLastf] = starr
        for (let ende = 0; ende < 2; ende++) {
            this.u_komb_starr[iLastf][ende] += starr.u[ende]
            this.w_komb_starr[iLastf][ende] += starr.w[ende]
            this.phi_komb_starr[iLastf][ende] += phi
            this.uG_komb_starr[iLastf][ende] += starr.u[ende]
            this.wG_komb_starr[iLastf][ende] += starr.w[ende]
            this.phiG_komb_starr[iLastf][ende] += phi
        }

        return [u1, w1 - this.aL * phi, u2, w2 + this.aR * phi]
    }

    // Lage beim Einbau (linear zwischen den elastischen Stabenden) zu den Verformungen an der Stelle x
    private bau_lage_addieren(p: TSGPunkt, akt: number[] | null | undefined, x: number) {
        if (!akt) return
        const xi = this.sl > 0.0 ? x / this.sl : 0.0
        const du = (1.0 - xi) * akt[0] + xi * akt[2]
        const dw = (1.0 - xi) * akt[1] + xi * akt[3]
        p.u += du
        p.uG += du
        p.w += dw
        p.wG += dw
    }

    //---------------------------------------------------------------------------------------------
    // Daten, die die Schnittgrößen entlang des Stabes in einem Lastfall bzw. einer Kombination festlegen
    // (Stabendgrößen, Endverformungen); gespeichert, damit sg_wert() auch später an beliebiger Stelle
    // ausgewertet werden kann (Extremwerte)
    sg_kontext(ielem: number, iLastf: number): TSGKontext {

        let wL: number = 0.0, wLG = 0.0
        let edisp: number[] = Array(6)
        let edispG: number[] = Array(6).fill(0.0)

        const eta = this.eta
        const sl = this.sl
        const sl2 = sl * sl
        const sl3 = sl2 * sl
        const nenner = sl3 + 12. * eta * sl


        if (THIIO_flag === 0 && matprop_flag === 0) {      // Theorie I. Ordnung
            for (let i = 0; i < 6; i++) edisp[i] = this.edispL[i]
        }
        else {      // Theorie II. Ordnung

            for (let i = 0; i < 6; i++) edisp[i] = this.edispL[i] // Verformung
            for (let i = 0; i < 6; i++) edispG[i] = this.edispL[i] + this.edisp0[i]  // Verformung + Schiefstellung

            wL = this.wL
            wLG = this.wL + this.edisp0[1]
            for (let ieload = 0; ieload < neloads; ieload++) {

                if (eload[ieload].element === ielem) {
                    const index = eload[ieload].lf - 1
                    if (kombiTabelle[iLastf][index] !== 0.0) {

                        if (ist_weglast(eload[ieload].art)) {         // Knotenverformung, Versetzung
                            wL += eload[ieload].dispL0[1] * kombiTabelle[iLastf][index];
                            for (let i = 0; i < 6; i++)  edisp[i] += eload[ieload].dispL0[i] * kombiTabelle[iLastf][index];
                            wLG += eload[ieload].dispL0[1] * kombiTabelle[iLastf][index];
                            for (let i = 0; i < 6; i++)  edispG[i] += eload[ieload].dispL0[i] * kombiTabelle[iLastf][index];
                        }
                    }
                }
            }

        }

        const bw = [0.0, 0.0, 0.0, 0.0]
        if (this.k_0 > 0.0 || this.k_1 !== 0.0) {
            const ed = edisp.slice()
            if (THIIO_flag === 0 && matprop_flag === 0) {    // Th. II enthält die Knotenverformungen schon
                for (let ieload = 0; ieload < neloads; ieload++) {
                    if (eload[ieload].element === ielem && eload[ieload].lf - 1 === iLastf && ist_weglast(eload[ieload].art)) {
                        for (let i = 0; i < 6; i++) ed[i] += eload[ieload].dispL0[i]
                    }
                }
            }
            const cN = [   // Koeffizienten von Nw[0..3] (Potenzen x^0..x^3), siehe Nw unten
                [(sl3 + 12. * eta * sl) / nenner, -12. * eta / nenner, -3. * sl / nenner, 2. / nenner],
                [0.0, -(sl3 + 6. * eta * sl) / nenner, (2. * sl2 + 6. * eta) / nenner, -sl / nenner],
                [0.0, 12. * eta / nenner, 3. * sl / nenner, -2. / nenner],
                [0.0, 6. * eta * sl / nenner, (sl2 - 6. * eta) / nenner, -sl / nenner]
            ]
            const d = [ed[1], ed[2], ed[4], ed[5]]
            for (let k = 0; k < 4; k++) bw[k] = cN[0][k] * d[0] + cN[1][k] * d[1] + cN[2][k] * d[2] + cN[3][k] * d[3]
        }

        return {
            ielem, iLastf, edisp, edispG, wL, wLG, bw,
            NL: this.NL, VL: this.VL, ML: this.ML, normalkraft: this.normalkraft,
            kr: !(THIIO_flag === 0 && matprop_flag === 0) && this.kr_aktiv() && this.kr_eps.some((r) => r.some((v) => v !== 0.0)) ? this.kr_eps.map((r) => r.slice()) : null,
            kr_i: this.kr_zustand_spannungen()
        }
    }

    //---------------------------------------------------------------------------------------------
    // Verformungen der starren Enden (Knotenverformung direkt, wie this.u im Knotensystem)
    starre_enden_verformungen(ielem: number, iLastf: number) {

        if (THIIO_flag === 0 && matprop_flag === 0) {

            if (this.hat_starren_arm(0)) {
                this.u_starr[iLastf][0] = this.u[0]
                this.w_starr[iLastf][0] = this.u[1]
                this.phi_starr[iLastf][0] = this.u[2]
            }
            if (this.hat_starren_arm(1)) {
                this.u_starr[iLastf][1] = this.u[3]
                this.w_starr[iLastf][1] = this.u[4]
                this.phi_starr[iLastf][1] = this.u[5]
            }
            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf - 1 === iLastf) && eload[ieload].art === 8) {
                    const iEnde = (eload[ieload].node0 === this.nod1) ? 0 : 1
                    if (this.hat_starren_arm(iEnde)) {
                        this.u_starr[iLastf][iEnde] += eload[ieload].dispx0
                        this.w_starr[iLastf][iEnde] += eload[ieload].dispz0
                        this.phi_starr[iLastf][iEnde] += eload[ieload].phi0
                    }
                }
            }

        } else {

            if (this.hat_starren_arm(0)) {
                this.u_komb_starr[iLastf][0] = this.uG_komb_starr[iLastf][0] = this.u[0]
                this.w_komb_starr[iLastf][0] = this.wG_komb_starr[iLastf][0] = this.u[1]
                this.phi_komb_starr[iLastf][0] = this.phiG_komb_starr[iLastf][0] = this.u[2]
            }
            if (this.hat_starren_arm(1)) {
                this.u_komb_starr[iLastf][1] = this.uG_komb_starr[iLastf][1] = this.u[3]
                this.w_komb_starr[iLastf][1] = this.wG_komb_starr[iLastf][1] = this.u[4]
                this.phi_komb_starr[iLastf][1] = this.phiG_komb_starr[iLastf][1] = this.u[5]
            }
            for (let ieload = 0; ieload < neloads; ieload++) {
                if (eload[ieload].element === ielem && eload[ieload].art === 8) {
                    const index = eload[ieload].lf - 1
                    const fact = kombiTabelle[iLastf][index]
                    if (fact === 0.0) continue
                    const iEnde = (eload[ieload].node0 === this.nod1) ? 0 : 1
                    if (this.hat_starren_arm(iEnde)) {
                        const ux0 = eload[ieload].dispx0 * fact, wz0 = eload[ieload].dispz0 * fact
                        const p0 = eload[ieload].phi0 * fact
                        this.u_komb_starr[iLastf][iEnde] += ux0
                        this.w_komb_starr[iLastf][iEnde] += wz0
                        this.phi_komb_starr[iLastf][iEnde] += p0
                        this.uG_komb_starr[iLastf][iEnde] += ux0
                        this.wG_komb_starr[iLastf][iEnde] += wz0
                        this.phiG_komb_starr[iLastf][iEnde] += p0
                    }
                }
            }
            if (THIIO_flag === 1) this.starre_enden_gesamtverformung(iLastf)
        }
    }

    // Gesamtverformung der starren Enden: Schiefstellung und Stabvorverformung dazu (Richtungen des Knotens)
    private starre_enden_gesamtverformung(iLastf: number) {
        const v = this.stabvorverformung_starr(iLastf)
        for (let ende = 0; ende < 2; ende++) {
            if (!this.hat_starren_arm(ende)) continue
            const schief = [0.0, 0.0, 0.0]
            for (let j = 0; j < 3; j++) {
                const ieq = this.lm[3 * ende + j]
                if (ieq >= 0) schief[j] = u0_komb[ieq][iLastf]
            }
            const kn = node[this.nod[ende]]
            const ug = -this.sinus * v.w[ende], wg = this.cosinus * v.w[ende]       // global
            this.uG_komb_starr[iLastf][ende] += schief[0] + kn.co * ug - kn.si * wg
            this.wG_komb_starr[iLastf][ende] += schief[1] + kn.si * ug + kn.co * wg
            this.phiG_komb_starr[iLastf][ende] += schief[2] + v.phi[ende]
        }
    }

    //---------------------------------------------------------------------------------------------
    // Schnittgrößen und Verformungen an der Stelle x (0 <= x <= sl) für den Kontext eines Lastfalls bzw.
    // einer Kombination. iteil/xPrev: nur für Einzellasten (art 6) an einer Stützstelle (linker/rechter Wert);
    // für Stellen zwischen den Stützstellen iteil = 1, xPrev = NaN.
    sg_wert(ctx: TSGKontext, x: number, iteil: number, xPrev: number): TSGWert {

        let Mx: number, Vx: number, Nx: number, ux: number, wx: number, phix: number, phixG: number
        let Nu: number[] = new Array(2), Nw: number[] = new Array(4), Nphi: number[] = new Array(4)
        let dwx = 0.0, wxG = 0.0, uxG = 0.0, dwxG = 0.0
        let disp = 0.0, press = 0.0

        const ielem = ctx.ielem, iLastf = ctx.iLastf
        const edisp = ctx.edisp, edispG = ctx.edispG, wLG = ctx.wLG, bw = ctx.bw
        const NL = ctx.NL, VL = ctx.VL, ML = ctx.ML
        // Anteil −N·w der Elementlasten nur nach Th. II. O.; nichtlinear nach Th. I. O. (auch Bauphasen, Kriechen)
        // geht der Kombinationspfad sonst mit N·w (bis V3.7.7: Feldmoment um N·w_Last zu groß)
        const NL2 = THIIO_flag === 1 ? NL : 0.0

        let EI = this.emodul * this.Iy
        let EA = this.emodul * this.area * this.faktor_dehn

        const eta = this.eta
        const sl = this.sl
        const sl2 = sl * sl
        const sl3 = sl2 * sl
        const nenner = sl3 + 12. * eta * sl

        const k0 = this.k_0
        // ∫0^x k·w ds  und  ∫0^x k·w(s)·(x - s) ds
        const bett_V = (x: number) => k0 * (bw[0] * x + bw[1] * x ** 2 / 2. + bw[2] * x ** 3 / 3. + bw[3] * x ** 4 / 4.)
        const bett_M = (x: number) => k0 * (bw[0] * x ** 2 / 2. + bw[1] * x ** 3 / 6. + bw[2] * x ** 4 / 12. + bw[3] * x ** 5 / 20.)


        const x2 = x * x
        const x3 = x2 * x
        Vx = VL
        Mx = ML + Vx * x
        Nx = NL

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
        ux = Nu[0] * edisp[0] + Nu[1] * edisp[3]
        wx = Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
        uxG = Nu[0] * edispG[0] + Nu[1] * edispG[3]
        wxG = Nw[0] * edispG[1] + Nw[1] * edispG[2] + Nw[2] * edispG[4] + Nw[3] * edispG[5];
        phix = -(Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5]);  // im Uhrzeigersinn
        phixG = -(Nphi[0] * edispG[1] + Nphi[1] * edispG[2] + Nphi[2] * edispG[4] + Nphi[3] * edispG[5]);  // im Uhrzeigersinn


        if (THIIO_flag === 1) {

            dwx = wxG - wLG
            dwxG = wxG - wLG
            if (NL < 0.0) Mx = Mx - NL * (wxG - wLG)  //?

            for (let i = 0; i < nstabvorverfomungen; i++) {
                if (stabvorverformung[i].element === this.ielem) {
                    const index = stabvorverformung[i].lf - 1
                    const fact = kombiTabelle[iLastf][index]
                    let w0a = stabvorverformung[i].p[0] * fact
                    let w0e = stabvorverformung[i].p[1] * fact
                    let v0m = stabvorverformung[i].p[2] * fact
                    let w0x = (w0e - w0a) * x / sl + 4.0 * v0m * x / sl * (1.0 - x / sl)
                    let phi0x = (w0e - w0a) / sl + 4.0 * v0m / sl * (1.0 - 2 * x / sl)
                    if (NL < 0.0) Mx = Mx - NL * w0x
                    wxG += w0x + w0a;
                    phixG += phi0x;
                }

            }

        }

        if (THIIO_flag === 0 && matprop_flag === 0) {

            for (let ieload = 0; ieload < neloads; ieload++) {
                if ((eload[ieload].element === ielem) && (eload[ieload].lf - 1 === iLastf)) {

                    if (eload[ieload].art === 0) {                            // Trapezstreckenlast senkrecht auf Stab

                        const pL = eload[ieload].pL
                        const pR = eload[ieload].pR
                        const dp = pR - pL

                        Vx = Vx - pL * x - dp * x * x / sl / 2.
                        Mx = Mx - pL * x * x / 2. - dp * x * x * x / sl / 6.

                        let temp = pL / 24.0 * x ** 4 + dp / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                        temp += this.eta * (-pL / 2 * x * x - dp / sl / 6 * x ** 3 + eload[ieload].C1 * x)
                        wx = wx + temp / EI
                        temp = pL / 6.0 * x ** 3 + dp / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x ** 2 - eload[ieload].C2 * x
                        phix = phix + temp / EI
                    }
                    else if (eload[ieload].art === 1) {                       // Trapezstreckenlast z-Richtung

                        const pL = eload[ieload].pL
                        const pR = eload[ieload].pR

                        let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                        let pzR = this.cosinus * pR
                        let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                        let pxR = this.sinus * pR

                        const dpx = pxR - pxL
                        const dpz = pzR - pzL

                        Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                        Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                        Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                        ux += x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)

                        let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                        wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI

                        wx += wl
                        phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                    }
                    else if (eload[ieload].art === 2) {                       // Trapezstreckenlast z-Richtung, Projektion

                        const pL = eload[ieload].pL * this.dx / this.sl0
                        const pR = eload[ieload].pR * this.dx / this.sl0

                        let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                        let pzR = this.cosinus * pR
                        let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                        let pxR = this.sinus * pR

                        const dpx = pxR - pxL
                        const dpz = pzR - pzL

                        Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                        Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                        Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                        ux += x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)

                        let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                        wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                        wx += wl
                        phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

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
                        Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                        Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                        ux += x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)

                        let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                        wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI

                        wx += wl
                        phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                    }
                    else if (eload[ieload].art === 4) {                         // Trapezstreckenlast x-Richtung, Projektion

                        const pL = eload[ieload].pL * this.dz / this.sl0
                        const pR = eload[ieload].pR * this.dz / this.sl0

                        let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                        let pzR = -this.sinus * pR
                        let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                        let pxR = this.cosinus * pR

                        const dpx = pxR - pxL
                        const dpz = pzR - pzL

                        Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                        Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                        Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                        ux += x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)

                        let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 / 6 * x ** 3 - eload[ieload].C2 / 2 * x * x
                        wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * x)) / EI
                        wx += wl
                        phix += (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 / 2 * x2 - eload[ieload].C2 * x) / EI

                    }

                    else if (eload[ieload].art === 6) {         // Einzellast oder Moment

                        const xP = eload[ieload].x
                        const P = eload[ieload].P
                        const M = eload[ieload].M
                        let edisp = Array(6).fill(0.0);

                        if (iteil > 0) {
                            let xxx = Math.abs(x - xPrev)
                            let xxxx = Math.abs(x - eload[ieload].x)
                            //If (x > eload(ieload).xP) Or (x = x_(j - 1) And x = eload(ieload).xP) Then
                            if ((x > xP) || (xxx < 0.000000000001 && xxxx < 0.000000000001)) {

                                Vx = Vx - P
                                Mx = Mx - M - P * (x - xP)
                                edisp[1] = eload[ieload].CwP + eload[ieload].CwM; edisp[2] = eload[ieload].CphiP + eload[ieload].CphiM;

                                const xx = x - xP;
                                const xx2 = xx * xx
                                const sl = this.sl - xP
                                const nenner = sl ** 3 + 12. * eta * sl
                                Nw[0] = (2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx + sl ** 3 + 12. * eta * sl) / nenner;
                                Nw[1] = -((sl * xx ** 3 + (-2. * sl ** 2 - 6. * eta) * xx ** 2 + (sl ** 3 + 6. * eta * sl) * xx) / nenner);
                                Nw[2] = -((2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx) / nenner);
                                Nw[3] = -((sl * xx ** 3 + (6. * eta - sl ** 2) * xx ** 2 - 6. * eta * sl * xx) / nenner);
                                wx += Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                                Nphi[0] = 6.0 * (sl * xx - xx2) / nenner
                                Nphi[1] = (3 * sl * xx2 + (-12 * eta - 4 * sl ** 2) * xx + 12 * sl * eta + sl ** 3) / nenner
                                Nphi[2] = -6.0 * (sl * xx - xx2) / nenner
                                Nphi[3] = (3 * sl * xx2 + (12 * eta - 2 * sl ** 2) * xx) / nenner
                                phix -= Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5];  // im Uhrzeigersinn

                                //console.log("Nw,edisp", wx, edisp, Nw)
                            } else {
                                edisp[4] = eload[ieload].CwP + eload[ieload].CwM; edisp[5] = eload[ieload].CphiP + eload[ieload].CphiM;
                                const sl = xP
                                const sl2 = sl * sl
                                const nenner = sl ** 3 + 12. * eta * sl
                                Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                                Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                                Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                                Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                                wx += Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                                //console.log("Nw,edisp", wx, edisp, Nw)
                                Nphi[0] = 6.0 * (sl * x - x2) / nenner
                                Nphi[1] = (3 * sl * x2 + (-12 * eta - 4 * sl2) * x + 12 * sl * eta + sl2 * sl) / nenner
                                Nphi[2] = -6.0 * (sl * x - x2) / nenner
                                Nphi[3] = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
                                phix -= Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5];  // im Uhrzeigersinn

                            }

                        }
                        else {
                            if (Math.abs(x - xP) < 0.000000000001) {
                                Vx = Vx - P
                                Mx = Mx - M
                            }
                        }
                    }
                    else if (this.hat_spannglied_feld(ieload)) {   // Vorspannung über Spannglieder, Temperatur mit Spannglied
                        const f = this.vorspann_einspannung(ieload).feld(x)
                        ux += f.u; wx += f.w; phix += f.phi
                    }
                    else if (ist_weglast(eload[ieload].art)) {         // Knotenverformung, Versetzung

                        let edisp0 = Array(6)
                        for (let i = 0; i < 6; i++) edisp0[i] = eload[ieload].dispL0[i];

                        Nu[0] = (1.0 - x / sl);
                        Nu[1] = x / sl
                        Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                        Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                        Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                        Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                        ux += Nu[0] * edisp0[0] + Nu[1] * edisp0[3]
                        wx += Nw[0] * edisp0[1] + Nw[1] * edisp0[2] + Nw[2] * edisp0[4] + Nw[3] * edisp0[5];

                        Nphi[0] = 6.0 * (sl * x - x2) / nenner
                        Nphi[1] = (3 * sl * x2 + (-12 * eta - 4 * sl2) * x + 12 * sl * eta + sl3) / nenner
                        Nphi[2] = -6.0 * (sl * x - x2) / nenner
                        Nphi[3] = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
                        phix -= Nphi[0] * edisp0[1] + Nphi[1] * edisp0[2] + Nphi[2] * edisp0[4] + Nphi[3] * edisp0[5];  // im Uhrzeigersinn

                    }
                }
            }

            disp = Math.sqrt(ux * ux + wx * wx) * 1000.0      // in mm

        }
        else {      // Th. II. O. bzw. nichtlinear, iLastf = Kombination

            for (let ieload = 0; ieload < neloads; ieload++) {

                if (eload[ieload].element === ielem) {
                    const index = eload[ieload].lf - 1
                    if (kombiTabelle[iLastf][index] !== 0.0) {

                        let fact = kombiTabelle[iLastf][index]

                        if (eload[ieload].art === 0) {              // Trapezstreckenlast senkrecht auf Stab

                            const pL = eload[ieload].pL * kombiTabelle[iLastf][index]
                            const pR = eload[ieload].pR * kombiTabelle[iLastf][index]
                            const dp = pR - pL

                            Vx = Vx - pL * x - dp * x * x / sl / 2.
                            Mx = Mx - pL * x * x / 2 - dp * x * x * x / sl / 6.

                            let wl = pL / 24.0 * x ** 4 + dp / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                            wl = (wl + this.eta * (-pL / 2 * x * x - dp / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                            //console.log("wl0", THIIO_flag, ielem, ieload, wl, - NL * wl, Mx, Mx - NL * wl)
                            if (NL2 < 0.0) Mx = Mx - NL2 * wl

                            wx += wl
                            wxG += wl

                            const dphi = (pL / 6.0 * x ** 3 + dp / 24 / sl * x ** 4 - eload[ieload].C1 * fact / 2 * x ** 2 - eload[ieload].C2 * fact * x) / EI
                            phix += dphi
                            phixG += dphi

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
                            Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.


                            let ul = x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)
                            ux += ul
                            uxG += ul

                            let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                            wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                            if (NL2 < 0.0) Mx = Mx - NL2 * wl + (pxL + pxR) * x / 4 * dwx
                            //console.log("wl1", ielem, x, ieload, wl, - NL * wl, Mx)

                            wx += wl
                            wxG += wl

                            const dphi = (pzL / 6.0 * x ** 3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 * fact / 2 * x ** 2 - eload[ieload].C2 * fact * x) / EI
                            phix += dphi
                            phixG += dphi

                        }
                        else if (eload[ieload].art === 2) {         // Trapezstreckenlast z-Richtung, Projektion

                            const pL = eload[ieload].pL * this.dx / this.sl0 * kombiTabelle[iLastf][index]
                            const pR = eload[ieload].pR * this.dx / this.sl0 * kombiTabelle[iLastf][index]

                            let pzL = this.cosinus * pL                           // Lastanteil senkrecht auf Stab
                            let pzR = this.cosinus * pR
                            let pxL = this.sinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.sinus * pR

                            const dpx = pxR - pxL
                            const dpz = pzR - pzL

                            //console.log("2 p---", pxL, pxR, pzL, pzR, dpx, dpz)
                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            Mx = Mx - pzL * x * x / 2. - dpz * x * x * x / sl / 6.

                            let ul = x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)
                            ux += ul
                            uxG += ul

                            let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                            wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                            //console.log("wl2", THIIO_flag, ielem, ieload, wl, - NL * wl, Mx, Mx - Nx * wl)
                            if (NL2 < 0.0) Mx = Mx - NL2 * wl + (pxL + pxR) * x / 4 * dwx

                            wx += wl
                            wxG += wl

                            const dphi = (pzL / 6.0 * x ** 3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 * fact / 2 * x ** 2 - eload[ieload].C2 * fact * x) / EI
                            phix += dphi
                            phixG += dphi

                        }
                        else if (eload[ieload].art === 3) {                         // Trapezstreckenlast x-Richtung

                            const pL = eload[ieload].pL * kombiTabelle[iLastf][index]
                            const pR = eload[ieload].pR * kombiTabelle[iLastf][index]

                            let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                            let pzR = -this.sinus * pR
                            let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.cosinus * pR

                            const dpx = pxR - pxL
                            const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            let ul = x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)
                            ux += ul
                            uxG += ul

                            let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                            wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                            if (NL2 < 0.0) Mx = Mx - NL2 * wl + (pxL + pxR) * x / 4 * dwxG
                            //console.log("Mx3", ielem, x, Mx)

                            wx += wl
                            wxG += wl

                            const dphi = (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 * fact / 2 * x2 - eload[ieload].C2 * fact * x) / EI
                            phix += dphi
                            phixG += dphi

                        }
                        else if (eload[ieload].art === 4) {                         // Trapezstreckenlast x-Richtung, Projektion

                            const pL = eload[ieload].pL * this.dz / this.sl0 * kombiTabelle[iLastf][index]
                            const pR = eload[ieload].pR * this.dz / this.sl0 * kombiTabelle[iLastf][index]

                            let pzL = -this.sinus * pL                              // Lastanteil senkrecht auf Stab
                            let pzR = -this.sinus * pR
                            let pxL = this.cosinus * pL                             // Lastanteil parallel zum Stab
                            let pxR = this.cosinus * pR

                            const dpx = pxR - pxL
                            const dpz = pzR - pzL

                            Nx = Nx - pxL * x - dpx * x * x / sl / 2.
                            Vx = Vx - pzL * x - dpz * x * x / sl / 2.
                            Mx = Mx - pzL * x * x / 2 - dpz * x * x * x / sl / 6.

                            let ul = x * (sl - x) * ((2.0 * sl - x) * pxL + (sl + x) * pxR) / (6.0 * sl * EA)
                            ux += ul
                            uxG += ul

                            let wl = pzL / 24.0 * x ** 4 + dpz / 120 / sl * x ** 5 - eload[ieload].C1 * fact / 6 * x ** 3 - eload[ieload].C2 * fact / 2 * x * x
                            wl = (wl + this.eta * (-pzL / 2 * x * x - dpz / sl / 6 * x ** 3 + eload[ieload].C1 * fact * x)) / EI
                            wx += wl
                            wxG += wl

                            const dphi = (pzL / 6.0 * x3 + dpz / 24 / sl * x ** 4 - eload[ieload].C1 * fact / 2 * x2 - eload[ieload].C2 * fact * x) / EI
                            phix += dphi
                            phixG += dphi

                            if (NL2 < 0.0) Mx = Mx - NL2 * wl + (pxL + pxR) * x / 4 * dwx
                        }
                        else if (eload[ieload].art === 6) {         // Einzellast oder Moment

                            const xP = eload[ieload].x
                            const P = eload[ieload].P * fact
                            const M = eload[ieload].M * fact
                            let edisp = Array(6).fill(0.0);
                            let wl = 0.0

                            if (iteil > 0) {
                                let xxx = Math.abs(x - xPrev)
                                let xxxx = Math.abs(x - eload[ieload].x)
                                //If (x > eload(ieload).xP) Or (x = x_(j - 1) And x = eload(ieload).xP) Then
                                if ((x > xP) || (xxx < 0.000000000001 && xxxx < 0.000000000001)) {

                                    Vx = Vx - P
                                    Mx = Mx - M - P * (x - xP)
                                    edisp[1] = fact * (eload[ieload].CwP + eload[ieload].CwM); edisp[2] = fact * (eload[ieload].CphiP + eload[ieload].CphiM);

                                    const xx = x - xP;
                                    const xx2 = xx * xx
                                    const sl = this.sl - xP
                                    const nenner = sl ** 3 + 12. * eta * sl
                                    Nw[0] = (2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx + sl ** 3 + 12. * eta * sl) / nenner;
                                    Nw[1] = -((sl * xx ** 3 + (-2. * sl ** 2 - 6. * eta) * xx ** 2 + (sl ** 3 + 6. * eta * sl) * xx) / nenner);
                                    Nw[2] = -((2. * xx ** 3 - 3. * sl * xx ** 2 - 12. * eta * xx) / nenner);
                                    Nw[3] = -((sl * xx ** 3 + (6. * eta - sl ** 2) * xx ** 2 - 6. * eta * sl * xx) / nenner);
                                    wx += wl = Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                                    Nphi[0] = 6.0 * (sl * xx - xx2) / nenner
                                    Nphi[1] = (3 * sl * xx2 + (-12 * eta - 4 * sl ** 2) * xx + 12 * sl * eta + sl ** 3) / nenner
                                    Nphi[2] = -6.0 * (sl * xx - xx2) / nenner
                                    Nphi[3] = (3 * sl * xx2 + (12 * eta - 2 * sl ** 2) * xx) / nenner
                                    const dphi = Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5]
                                    phix -= dphi  // im Uhrzeigersinn
                                    phixG -= dphi

                                    //console.log("Nw,edisp", wx, edisp, Nw)
                                } else {
                                    edisp[4] = fact * (eload[ieload].CwP + eload[ieload].CwM); edisp[5] = fact * (eload[ieload].CphiP + eload[ieload].CphiM);
                                    const sl = xP
                                    const sl2 = sl * sl
                                    const nenner = sl ** 3 + 12. * eta * sl
                                    Nw[0] = (2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x + sl ** 3 + 12. * eta * sl) / nenner;
                                    Nw[1] = -((sl * x ** 3 + (-2. * sl ** 2 - 6. * eta) * x ** 2 + (sl ** 3 + 6. * eta * sl) * x) / nenner);
                                    Nw[2] = -((2. * x ** 3 - 3. * sl * x ** 2 - 12. * eta * x) / nenner);
                                    Nw[3] = -((sl * x ** 3 + (6. * eta - sl ** 2) * x ** 2 - 6. * eta * sl * x) / nenner);
                                    wx += wl = Nw[0] * edisp[1] + Nw[1] * edisp[2] + Nw[2] * edisp[4] + Nw[3] * edisp[5];
                                    //console.log("Nw,edisp", wx, edisp, Nw)
                                    Nphi[0] = 6.0 * (sl * x - x2) / nenner
                                    Nphi[1] = (3 * sl * x2 + (-12 * eta - 4 * sl2) * x + 12 * sl * eta + sl2 * sl) / nenner
                                    Nphi[2] = -6.0 * (sl * x - x2) / nenner
                                    Nphi[3] = (3 * sl * x2 + (12 * eta - 2 * sl2) * x) / nenner
                                    const dphi = Nphi[0] * edisp[1] + Nphi[1] * edisp[2] + Nphi[2] * edisp[4] + Nphi[3] * edisp[5]
                                    phix -= dphi  // im Uhrzeigersinn
                                    phixG -= dphi

                                }
                                if (NL2 < 0.0) Mx = Mx - NL2 * wl
                                wxG += wl

                            }
                            else {
                                if (Math.abs(x - xP) < 0.000000000001) {
                                    Vx = Vx - P
                                    Mx = Mx - M
                                }
                            }
                        }
                        else if (this.hat_spannglied_feld(ieload)) {   // Vorspannung über Spannglieder, Temperatur mit Spannglied
                            const f = this.vorspann_einspannung(ieload).feld(x)
                            ux += f.u * fact; uxG += f.u * fact
                            wx += f.w * fact; wxG += f.w * fact
                            phix += f.phi * fact; phixG += f.phi * fact
                            if (NL2 < 0.0) Mx = Mx - NL2 * f.w * fact
                        }
                        else if (ist_weglast(eload[ieload].art)) {         // Knotenverformung, Versetzung

                            //     //console.log("ART=8,edisp0", edisp0)

                        }
                    }
                }
            }

            // Kriechen und Schwinden: Verformung aus den Vordehnungen bei festgehaltenen Stabenden
            if (ctx.kr) {
                const f = this.kr_feld(ctx.kr, x)
                ux += f.u; uxG += f.u; wx += f.w; wxG += f.w; phix -= f.phi; phixG -= f.phi
                if (NL2 < 0.0) Mx = Mx - NL2 * f.w
            }

            disp = Math.sqrt(ux * ux + wx * wx) * 1000.0
        }


        // Bettung berücksichtigen
        if (this.k_0 > 0.0) {
            Vx += bett_V(x)
            Mx += bett_M(x)
            press = -wx * this.k_0
        } else press = 0.0
        if (this.k_1 !== 0.0) {
            // Schubbettung: Stabendkräfte sind verallgemeinerte Querkräfte V_G = V + k_1 w' (Theorie-Handbuch 10.8),
            // w_h mit denselben Ansätzen wie in der Steifigkeitsmatrix; Bodenpressung p = k_0 w - k_1 w'' (Ausgabe -p)
            const k1 = this.k_1
            Vx -= k1 * (bw[1] + 2.0 * bw[2] * x + 3.0 * bw[3] * x2)
            Mx -= k1 * (bw[1] * x + bw[2] * x2 + bw[3] * x3)
            press += k1 * (2.0 * bw[2] + 6.0 * bw[3] * x)
        }

        let Vb = Vx, Nb = Nx
        if (!(THIIO_flag === 0 && matprop_flag === 0) && ctx.normalkraft < 0.0) {
            Nb = Nx + Vx * phixG
            Vb = Vx - Nx * phixG
        }

        return { M: Mx, V: Vx, N: Nx, Vb, Nb, u: ux, w: wx, phi: phix, uG: uxG, wG: wxG, phiG: phixG, press, disp }
    }

    //---------------------------------------------------------------------------------------------
    // Extremwerte: Auswertung an beliebiger Stelle (lf_index wie get_elementSchnittgroesse_*)
    hat_sg_punkt(lf_index: number): boolean {
        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (lf_index < nlastfaelle) return this.sg_kontext_lf[lf_index] !== undefined
            for (let i = 0; i < nlastfaelle; i++) if (this.sg_kontext_lf[i] === undefined) return false
            return true
        }
        return this.sg_kontext_komb[lf_index] !== undefined
    }

    sg_punkt(lf_index: number, x: number): TSGPunkt {
        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (lf_index < nlastfaelle) return this.sg_wert(this.sg_kontext_lf[lf_index]!, x, 1, NaN)
            // Kombination Th. I. O.: Überlagerung der Lastfälle wie in berechne_kombinationen()
            const ikomb = lf_index - nlastfaelle
            const s: TSGPunkt = { N: 0, V: 0, M: 0, Nb: 0, Vb: 0, u: 0, w: 0, phi: 0, uG: 0, wG: 0, phiG: 0, press: 0 }
            for (let ilf = 0; ilf < nlastfaelle; ilf++) {
                const f = kombiTabelle[ikomb][ilf]
                if (f === 0.0) continue
                const p = this.sg_wert(this.sg_kontext_lf[ilf]!, x, 1, NaN)
                s.N += f * p.N; s.V += f * p.V; s.M += f * p.M
                s.u += f * p.u; s.w += f * p.w; s.phi += f * p.phi; s.press += f * p.press
            }
            s.Nb = s.N; s.Vb = s.V; s.uG = s.u; s.wG = s.w; s.phiG = s.phi
            return s
        }
        const p = this.sg_wert(this.sg_kontext_komb[lf_index]!, x, 1, NaN)
        this.bau_lage_addieren(p, this.bau_akt_komb[lf_index], x)
        return p
    }

    sg_stuetzstelle(lf_index: number, i: number): TSGPunkt {
        if (THIIO_flag === 0 && matprop_flag === 0) {
            const lf = lf_index < nlastfaelle
            const k = lf ? lf_index : lf_index - nlastfaelle
            const N = lf ? this.N_[k][i] : this.N_komb[k][i]
            const V = lf ? this.V_[k][i] : this.V_komb[k][i]
            const M = lf ? this.M_[k][i] : this.M_komb[k][i]
            const u = lf ? this.u_[k][i] : this.u_komb[k][i]
            const w = lf ? this.w_[k][i] : this.w_komb[k][i]
            const phi = lf ? this.phi_[k][i] : this.phi_komb[k][i]
            const press = lf ? this.bettung_[k][i] : this.bettung_komb[k][i]
            return { N, V, M, Nb: N, Vb: V, u, w, phi, uG: u, wG: w, phiG: phi, press }
        }
        const k = lf_index
        return {
            N: this.N_komb[k][i], V: this.V_komb[k][i], M: this.M_komb[k][i], Nb: this.Nb_komb[k][i], Vb: this.Vb_komb[k][i],
            u: this.u_komb[k][i], w: this.w_komb[k][i], phi: this.phi_komb[k][i],
            uG: this.uG_komb[k][i], wG: this.wG_komb[k][i], phiG: this.phiG_komb[k][i], press: this.bettung_komb[k][i]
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
                for (let i = 0; i < this.nTeilungen; i++) Vx[i] = this.Vb_komb[iLastf][i]
            }
        }
    }

    //---------------------------------------------------------------------------------------------
    get_gelenkfeder_werte(index: number, kombi: boolean) {
        // Federkraft F und Federverformung s je Federgelenk, beide nach Konvention I wie die Schnittgröße am
        // Gelenk (an Stabanfang und Stabende gleich): F = Schnittgröße(0) bzw. Schnittgröße(L).
        // Linear s = F / c, nichtlinear s aus der Iteration, s_pl = s - F / c.
        const werte: { i: number, name: string, c: number, F: number, s: number, s_pl: number, nichtlinear: boolean, plastisch: boolean,
            Fy: number, N: number, interaktion: boolean, zustand: string }[] = []
        if (this.gelenkfedern.length === 0) return werte
        const linear = THIIO_flag === 0 && matprop_flag === 0
        const N = linear && !kombi ? this.N_[index] : this.N_komb[index]
        const V = linear && !kombi ? this.V_[index] : this.V_komb[index]
        const M = linear && !kombi ? this.M_[index] : this.M_komb[index]
        if (!N || !V || !M) return werte
        const last = this.nTeilungen - 1
        for (const f of this.gelenkfedern) {
            const sg = [N, V, M][f.i % 3]
            const F = f.i < 3 ? sg[0] : sg[last]
            const nichtlinear = !f.gesetz.ist_linear()
            const s = nichtlinear && f.s_komb[index] !== undefined ? f.s_komb[index] : (f.c !== 0.0 ? F / f.c : 0.0)
            const s_pl = nichtlinear && f.gesetz.fliessgrenze ? s - F / f.c : NaN      // nur elastisch-plastisch
            werte.push({
                i: f.i, name: f.name, c: f.c, F: F, s: s, s_pl: s_pl, nichtlinear: nichtlinear, plastisch: nichtlinear && !!f.plast_komb[index],
                Fy: f.Fy_komb[index] ?? NaN, N: f.N_komb[index] ?? 0.0, interaktion: !!f.gesetz.setze_normalkraft,
                zustand: f.zustand_komb[index] ?? ''
            })
        }
        return werte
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
                for (let i = 0; i < this.nTeilungen; i++) Nx[i] = this.Nb_komb[iLastf][i]
            }
        }
    }


    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_bettung(bettung: number[], iLastf: number) {


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < this.nTeilungen; i++)  bettung[i] = this.bettung_[iLastf][i]

            } else {
                for (let i = 0; i < this.nTeilungen; i++)  bettung[i] = this.bettung_komb[iLastf - nlastfaelle][i]
            }
        } else {
            for (let i = 0; i < this.nTeilungen; i++) bettung[i] = this.bettung_komb[iLastf][i]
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
                    phix[i] = this.phiG_komb[iLastf][i]
                } else {
                    ux[i] = this.u_komb[iLastf][i]
                    wx[i] = this.w_komb[iLastf][i];
                    phix[i] = this.phi_komb[iLastf][i]
                }
            }
        }
    }


    //---------------------------------------------------------------------------------------------
    get_elementSchnittgroesse_u_w_starr(ux: number[], wx: number[], phix: number[], iLastf: number, gesamt: boolean) {


        if (THIIO_flag === 0 && matprop_flag === 0) {
            if (iLastf < nlastfaelle) {
                for (let i = 0; i < 2; i++) {
                    ux[i] = this.u_starr[iLastf][i]
                    wx[i] = this.w_starr[iLastf][i]
                    phix[i] = this.phi_starr[iLastf][i]
                }
            } else {
                for (let i = 0; i < 2; i++) {
                    ux[i] = this.u_komb_starr[iLastf - nlastfaelle][i]
                    wx[i] = this.w_komb_starr[iLastf - nlastfaelle][i]
                    phix[i] = this.phi_komb_starr[iLastf - nlastfaelle][i]
                }
            }
        } else {
            for (let i = 0; i < 2; i++) {
                if (gesamt) {
                    ux[i] = this.uG_komb_starr[iLastf][i]
                    wx[i] = this.wG_komb_starr[iLastf][i];
                    phix[i] = this.phiG_komb_starr[iLastf][i];
                } else {
                    ux[i] = this.u_komb_starr[iLastf][i]
                    wx[i] = this.w_komb_starr[iLastf][i];
                    phix[i] = this.phi_komb_starr[iLastf][i];
                }
            }
        }
    }

}