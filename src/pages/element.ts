import { TBeton } from "./kriechen_ec2"
import { eload, neloads } from "./rechnen_zustand"
import { zustand_kopie, zustand_laden } from "./zustand"

// Wegsteuerung nach Th. II. O.: Änderung der Knotenkräfte g · dN (g = G · (u + u0), G = geometrische Steifigkeit für N = 1)
// mit dN = dN_du · du + dN_dlam · dλ, alles an den Element-Freiheitsgraden
export interface TNormalkraftKopplung {
    g: number[],
    dN_du: number[],
    dN_dlam: number,
    dF_dlam?: number[]          // Rubin-Stab mit Längslasten: Ableitung der Knotenkräfte nach λ über den Verlauf ΔN(x)
}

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

// Gauss-Punkte und Gewichte auf [0, 1], 6 Punkte (Polynome bis Grad 11 exakt)
const GAUSS_T = [0.238619186083197, 0.661209386466265, 0.932469514203152]
const GAUSS_G = [0.467913934572691, 0.360761573048139, 0.171324492379170]

//------------------------------------------------------------------------------------------------
export function traegheit_abweichung(xs: number[], sl: number, dichte: (x: number) => number[]): number[][] {
    //--------------------------------------------------------------------------------------------
    // Schnittgrößen N, V, M aus der verteilten Trägheit eines Stabes: Abweichung von der Geraden zwischen den Stabenden an den
    // Stellen xs. dichte(x) = Masse mal Beschleunigung je Länge [längs n, quer p, Verdrehung m]. Gleichgewicht am Stabelement:
    //   N' = n,   V' = p,   M' = V + m,   also   M(x) = Ma + Va x + ∫ ((x - s) p + m) ds
    const integral = (x: number): number[] => {
        const summe = [0.0, 0.0, 0.0]
        for (let g = 0; g < 6; g++) {
            let t = GAUSS_T[g % 3]
            if (g >= 3) t = -t
            const s = 0.5 * x * (1.0 + t)
            const gewicht = 0.5 * x * GAUSS_G[g % 3]
            const [n, p, m] = dichte(s)
            summe[0] += gewicht * n
            summe[1] += gewicht * p
            summe[2] += gewicht * ((x - s) * p + m)
        }
        return summe
    }
    const gesamt = integral(sl)
    const erg: number[][] = []
    for (const x of xs) {
        const xi = sl > 0.0 ? Math.min(Math.max(x / sl, 0.0), 1.0) : 0.0
        const teil = integral(xi * sl)
        erg.push([teil[0] - xi * gesamt[0], teil[1] - xi * gesamt[1], teil[2] - xi * gesamt[2]])
    }
    return erg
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

    // Zeitverlauf: Trägheitskräfte M_e a_e zu den Beschleunigungen a_e der Element-Freiheitsgrade (auch der gehaltenen).
    // Rückgabe Stabendgrößen [Na, Va, Ma, Ne, Ve, Me], danach gilt berechneLagerkraefte() für diese Kräfte
    // @ts-ignore
    traegheit_stabendgroessen(a: number[]): number[] { return [0.0, 0.0, 0.0, 0.0, 0.0, 0.0] }

    // Zeitintegration mit N(t): geometrische Steifigkeit G für N = 1 an den Element-Freiheitsgraden und die Stabendgrößen
    // [Na, Va, Ma, Ne, Ve, Me] daraus (S); null = Element ohne P-Δ
    pdelta_matrizen(): { G: number[][], S: number[][] } | null { return null }

    // Wegsteuerung nach Th. II. O.: Einfluss der Normalkraft auf die Knotenkräfte im Zustand this.u (Tangentenanteil
    // dN · G · (u + u0)); u0 = Schiefstellung, ikomb ab 0, faktoren = Lastfaktoren der gesteigerten Lasten.
    // null = Element ohne diesen Anteil (z. B. Zugstab)
    // @ts-ignore
    normalkraft_kopplung(u0: number[], ikomb: number, faktoren: number[]): TNormalkraftKopplung | null { return null }

    // dasselbe, wenn N = Summe c[j] · F[j] aus den Knotenkräften F folgt
    protected normalkraft_kopplung_rechnen(c: number[], u0: number[], ikomb: number, faktoren: number[]): TNormalkraftKopplung {
        const e = this as any
        const n = e.neqeG as number
        const N = e.normalkraft as number

        // G · u0 aus den Ersatzlasten der Vorverformung für N = 1, danach wieder mit der vorhandenen Normalkraft
        const g: number[] = new Array(n).fill(0.0)
        const ersatzlast: number[] = new Array(n).fill(0.0)
        e.normalkraft = 1.0
        e.berechneElementlasten_Vorverformung(g, u0, ikomb)
        e.normalkraft = N
        e.berechneElementlasten_Vorverformung(ersatzlast, u0, ikomb)

        // dazu G · u (K_σ enthält −N · G)
        e.normalkraft = -1.0
        e.berechneElementsteifigkeitsmatrix_Ksig()
        e.normalkraft = N
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) g[i] += e.estiff_sig[i][j] * e.u[j]
        }

        // dN/du aus der Steifigkeit, dN/dλ aus den Elementlasten
        const dN_du: number[] = new Array(n).fill(0.0)
        for (let j = 0; j < n; j++) {
            for (let i = 0; i < c.length; i++) dN_du[j] += c[i] * e.estiffG[i][j]
        }
        let dN_dlam = 0.0
        for (let ieload = 0; ieload < neloads; ieload++) {
            if (eload[ieload].element !== e.ielem) continue
            const faktor = faktoren[eload[ieload].lf - 1]
            if (faktor === 0.0) continue
            for (let i = 0; i < c.length; i++) dN_dlam += faktor * c[i] * eload[ieload].el_r[i]
        }
        return { g: g, dN_du: dN_du, dN_dlam: dN_dlam }
    }

    // dazu N, V, M an den Stellen xs als Abweichung von der Geraden zwischen den Stabenden
    // @ts-ignore
    // Rückgabe: Funktion der Stellen xs; sie gilt auch noch, wenn das Element danach auf ein anderes System umgestellt wird (Bauablauf)
    traegheit_verlauf(a: number[]): (xs: number[]) => number[][] { return (xs: number[]) => xs.map(() => [0.0, 0.0, 0.0]) }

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
    kr_schritt(T0: number, T1: number, ikomb = 0) { }
    // @ts-ignore
    kr_rest(T: number): number { return 0.0 }
    // @ts-ignore
    kr_bestaetigen(ikomb = 0) { }
    // @ts-ignore
    kr_et_korrektur(T: number, ikomb: number): number { return 0.0 }
    // vor den Lasten eines Glieds der Kette zur Zeit T: Festigkeit und E-Modul im Alter der Belastung (Schichtenstab mit Rissen)
    // @ts-ignore
    kr_belastung(T: number) { }
    // Kriechen mit Rissen (Schichtenstab): an = ohne neue Risse rechnen, auch_ast = auch mit abfallendem Ast des Betons. kr_neuer_riss =
    // größte Höhe (Anteil an h), die danach über f_ctm liegt, kr_risse_merken = diese Risse bis zum Schrittende merken
    // @ts-ignore
    kr_ohne_neue_risse(an: boolean, auch_ast = false) { }
    kr_hat_ast(): boolean { return false }
    kr_neuer_riss(): number { return 0.0 }
    kr_risse_merken() { }
    // Betonalter [Tage] zur Zeit T (Meldungen)
    kr_betonalter(T: number): number { return T }
    // Zustand vor einem Zeitschritt sichern bzw. nach einem nicht gelungenen wiederherstellen
    kr_sichern(): any { return zustand_kopie(this) }
    kr_zurueck(sicherung: any) { zustand_laden(this, sicherung) }
    // Querschnitt aus Beton und Stahl (Timoshenko-Stab mit Bewehrung bzw. Spannglied): Eigenspannungen im laufenden Schritt
    kr_ideell(): boolean { return false }
    // @ts-ignore
    kr_ideell_korrektur(ikomb: number): number { return 0.0 }

    // Größe c·|s| der intern sehr steifen Federn (aus berechneInterneKraefte), für die Konvergenzgrenze
    penalty_skala = 0.0

    // Lineare Überlagerung (Stufe 6c): Element verhält sich unabhängig vom Zustand linear (keine Kennlinie, kein
    // Ausfall, kein „nur Zug/Druck“)
    wirkt_linear(): boolean { return true }

    // Laststeigerung: aktueller Zustand der nichtlinearen Federn für die Ereignisliste
    feder_zustaende(): { stelle: string, zustand: string }[] { return [] }

    // Laststeigerung: nicht konvergierter Schritt wird verworfen (Gedächtnis auf den letzten bestätigten Stand)
    schritt_verwerfen(): void { }

    // Th. II. O.: Elementlastvektoren hängen von der Normalkraft ab und sind in jeder Iteration neu zu rechnen (Rubin-Stab)
    lasten_haengen_von_N(): boolean { return false }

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
