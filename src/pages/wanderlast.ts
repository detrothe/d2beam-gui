// Wandernde Last (V4.9.0): Zustandslinien für jede Stellung der Last 1 auf einem Fahrweg.
// Gerechnet wird nur auf Knopfdruck, in einem eigenen Lauf von rechnen(): jede Laststellung ist ein Lastfall, ihre Last ist eine gewöhnliche
// Einzellast. cad_rechnen.ts holt sich die Lasten mit wander_lasten() und wander_knotenlasten(), statik_th1 zerlegt die Matrix dabei nur
// einmal. Danach stellt eine gewöhnliche Rechnung die Einflusslinien wieder her. Hier stehen nur Plan und Ergebnisse, Bild und
// Bedienung in wanderlast_anzeige.ts. Der Wert der gesuchten Größe ist in jeder Stellung gleich der Ordinate η (Tests t117).
import { TCAD_Einzellast } from './CCAD_element'
import { CADNodes } from './cad_node'
import { EINHEITSLAST, einfluss_ergebnisse, einfluss_liste, einfluss_staebe, knotenweg, stab_ist_biegestab, type TEinflusslinie, type TEinflussStabPlan, type TLastrichtung } from './einflusslinien'
import { fahrwege_bilden } from './einfluss_lasten'
import { lagerkraefte } from './rechnen_ergebnisse'
import { el } from './rechnen_system'
import { TLoads } from './rechnen_typen'

const STELLUNGEN = 100           // je Fahrweg, gleichmäßig verteilt; dazu Stabenden und die Stellen x der Einflusslinien
const MIN_JE_STAB = 6

export type TWanderGroesse = 'N' | 'V' | 'M' | 'u' | 'w' | 'phi'

export interface TWanderStellung {
    lf: number                   // Lastfall des Laufs, ab 1
    stab: TEinflussStabPlan
    x: number                    // ab Beginn des elastischen Stabteils
    knoten: number               // 0: Last im Stab, 1 bzw. 2: am Knoten am Anfang bzw. Ende (starres Ende, Fachwerkstab)
    s: number                    // Lauflänge auf dem Fahrweg
    links: boolean               // Last steht genau an der Stelle x einer Einflusslinie, unmittelbar links davon (sonst rechts)
}

export interface TWanderStab {   // Zustandslinien eines Eingabestabes, je Lastfall ein Feld je Größe
    plan: TEinflussStabPlan
    x: number[]
    werte: Record<TWanderGroesse, Float64Array[]>       // N, V, M in kN und m; u, w, phi global in mm/kN bzw. mrad/kN
}

export interface TWanderlast {
    art: TLastrichtung
    weg_nr: number
    wege: string[]               // Stäbe jedes Fahrwegs
    x0: number                   // Anfang des Fahrwegs und seine Richtung
    z0: number
    ex: number
    ez: number
    L: number
    stellungen: TWanderStellung[]
    staebe: TWanderStab[]
    lager: { obj: any, werte: number[][] }[]            // Lager mit einer Einflusslinie, je Lastfall die drei Lagerreaktionen
}

export let wanderlast: TWanderlast | null = null        // fertiges Ergebnis
export let wander_lauf: TWanderlast | null = null       // Plan, solange der eigene Lauf rechnet

export function set_wanderlast(w: TWanderlast | null) { wanderlast = w }
export function set_wander_lauf(w: TWanderlast | null) { wander_lauf = w }

//---------------------------------------------------------------------------------------------------------------
export function wander_richtung(art: TLastrichtung, plan: TEinflussStabPlan): [number, number] {
    //-----------------------------------------------------------------------------------------------------------
    // Richtung der Last 1, global
    if (art === 'vertikal') return [0.0, 1.0]
    if (art === 'horizontal') return [1.0, 0.0]
    return [-plan.si, plan.co]
}

//---------------------------------------------------------------------------------------------------------------
function stellen_im_stab(plan: TEinflussStabPlan, anzahl: number): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Laststellungen im elastischen Stabteil: Enden, Stellen x der Einflusslinien und dazwischen ein gleichmäßiges Raster
    const abstand = plan.L_el / anzahl
    const fest: number[] = [0.0, plan.L_el]
    for (const linie of einfluss_liste) {
        if (linie.am_lager || linie.obj !== plan.obj) continue
        if (fest.every((x) => Math.abs(x - linie.x) > 1.0e-6)) fest.push(linie.x)
    }
    const stellen = [...fest]
    for (let i = 1; i < anzahl; i++) {
        const x = i * abstand
        if (fest.every((f) => Math.abs(f - x) > 0.3 * abstand)) stellen.push(x)
    }
    stellen.sort((a, b) => a - b)
    return stellen
}

//---------------------------------------------------------------------------------------------------------------
export function wander_planen(art: TLastrichtung, weg_nr: number): TWanderlast | null {
    //-----------------------------------------------------------------------------------------------------------
    // Laststellungen auf dem Fahrweg weg_nr; null: in dieser Richtung fährt die Last über keinen Stab
    if (einfluss_ergebnisse.length === 0) return null
    const wege = fahrwege_bilden(einfluss_ergebnisse[0], art)
    if (wege.length === 0) return null
    if (weg_nr >= wege.length) weg_nr = 0
    const weg = wege[weg_nr]

    // Stäbe des Fahrwegs in Fahrtrichtung
    const staebe: { plan: TEinflussStabPlan, gegen: boolean }[] = []
    for (const a of weg.abschnitte) {
        if (!staebe.some((s) => s.plan === a.stab)) staebe.push({ plan: a.stab, gegen: a.gegen })
    }

    const stellungen: TWanderStellung[] = []
    let lf = 0
    let s_stab = 0.0
    for (const { plan, gegen } of staebe) {
        const L = plan.aL + plan.L_el + plan.aR
        const lauflaenge = (x: number) => {
            if (gegen) return s_stab + L - plan.aL - x
            return s_stab + plan.aL + x
        }
        const neu: TWanderStellung[] = []
        const dazu = (x: number, knoten: number) => {
            lf++
            const stellung: TWanderStellung = { lf, stab: plan, x, knoten, s: lauflaenge(x), links: false }
            const an_schnitt = knoten === 0 && x > 1.0e-6 && x < plan.L_el - 1.0e-6
                && einfluss_liste.some((l) => !l.am_lager && l.obj === plan.obj && Math.abs(l.x - x) < 1.0e-6)
            if (an_schnitt) neu.push({ ...stellung, links: true })       // Sprung: beide Seiten
            neu.push(stellung)
        }
        if (!plan.biegestab) {
            dazu(0.0, 1)
            dazu(plan.L_el, 2)
        } else {
            const [px, pz] = wander_richtung(art, plan)
            const laengs = Math.abs(px * plan.co + pz * plan.si) > 1.0e-9
            if (plan.aL > 0.0) dazu(-plan.aL, 1)
            const anzahl = Math.max(MIN_JE_STAB, Math.round(STELLUNGEN * plan.L_el / weg.L))
            for (const x of stellen_im_stab(plan, anzahl)) {
                // Normalkraftgelenk am Stabende: dort kann im Stab keine Last mit Längsanteil stehen, die Stellung daneben genügt
                if (laengs && x === 0.0 && plan.obj.gelenk[0] === 1) continue
                if (laengs && x === plan.L_el && plan.obj.gelenk[3] === 1) continue
                dazu(x, 0)
            }
            if (plan.aR > 0.0) dazu(plan.L_el + plan.aR, 2)
        }
        if (gegen) neu.reverse()
        stellungen.push(...neu)
        s_stab += L
    }

    const erster = staebe[0]
    const L1 = erster.plan.aL + erster.plan.L_el + erster.plan.aR
    let x0 = erster.plan.x1
    let z0 = erster.plan.z1
    let ex = erster.plan.co
    let ez = erster.plan.si
    if (erster.gegen) {
        x0 += L1 * ex
        z0 += L1 * ez
        ex = -ex
        ez = -ez
    }
    return { art, weg_nr, wege: wege.map((w) => w.text), x0, z0, ex, ez, L: weg.L, stellungen, staebe: [], lager: [] }
}

//---------------------------------------------------------------------------------------------------------------
export function wander_lastfaelle(): number {
    //-----------------------------------------------------------------------------------------------------------
    let n = 0
    for (const s of wander_lauf!.stellungen) n = Math.max(n, s.lf)
    return n
}

//---------------------------------------------------------------------------------------------------------------
export function wander_lasten(obj: any): TCAD_Einzellast[] {
    //-----------------------------------------------------------------------------------------------------------
    // Einzellasten im Stab für den eigenen Lauf. An den Stellen x der Einflusslinien steht in jedem Stab eine Last null, damit dort ein Knoten liegt
    const lasten: TCAD_Einzellast[] = []
    if (!stab_ist_biegestab(obj)) return lasten
    for (const linie of einfluss_liste) {
        if (!linie.am_lager && linie.obj === obj) lasten.push(new TCAD_Einzellast(1, linie.x, 0.0, 0.0, 0.0, 0.0, false))
    }
    for (const s of wander_lauf!.stellungen) {
        if (s.stab.obj !== obj || s.knoten !== 0 || s.links) continue        // links: derselbe Lastfall wie rechts
        const [px, pz] = wander_richtung(wander_lauf!.art, s.stab)
        lasten.push(new TCAD_Einzellast(s.lf, s.x, pz * EINHEITSLAST, 0.0, px * EINHEITSLAST, 0.0, false))
    }
    return lasten
}

//---------------------------------------------------------------------------------------------------------------
export function wander_knotenlasten(obj: any): TLoads[] {
    //-----------------------------------------------------------------------------------------------------------
    // Last am Knoten: Fachwerkstab und äußeres Ende eines starren Stabendes
    const lasten: TLoads[] = []
    for (const s of wander_lauf!.stellungen) {
        if (s.stab.obj !== obj || s.knoten === 0) continue
        const [px, pz] = wander_richtung(wander_lauf!.art, s.stab)
        const kl = new TLoads()
        kl.lf = s.lf
        kl.node = CADNodes[obj.index1].index_FE
        if (s.knoten === 2) kl.node = CADNodes[obj.index2].index_FE
        kl.Px = kl.Px_org = px * EINHEITSLAST
        kl.Pz = kl.Pz_org = pz * EINHEITSLAST
        lasten.push(kl)
    }
    return lasten
}

//---------------------------------------------------------------------------------------------------------------
function last_bei(plan: TEinflussStabPlan, lf: number, x: number): [number, number] {
    //-----------------------------------------------------------------------------------------------------------
    // Anteile der Last 1 längs und quer zum Stab, wenn sie in diesem Lastfall im Stab an der Stelle x steht, sonst null
    for (const s of wander_lauf!.stellungen) {
        if (s.lf !== lf || s.stab.obj !== plan.obj || s.knoten !== 0 || Math.abs(s.x - x) > 1.0e-6) continue
        const [px, pz] = wander_richtung(wander_lauf!.art, plan)
        return [px * plan.co + pz * plan.si, -px * plan.si + pz * plan.co]
    }
    return [0.0, 0.0]
}

//---------------------------------------------------------------------------------------------------------------
function stab_auslesen(plan: TEinflussStabPlan, n_lf: number): TWanderStab {
    //-----------------------------------------------------------------------------------------------------------
    // Zustandslinien aller Lastfälle. N, V und M aus der Last 1000 kN werden auf 1 kN umgerechnet, die Wege in m sind schon mm/kN
    const stab: TWanderStab = { plan, x: [], werte: { N: [], V: [], M: [], u: [], w: [], phi: [] } }
    const mit_aL = plan.aL > 0.0
    const mit_aR = plan.aR > 0.0
    if (mit_aL) stab.x.push(-plan.aL)
    for (let k = 0; k < plan.elemente.length; k++) {
        const e = el[plan.elemente[k]]
        for (let i = 0; i < e.nTeilungen; i++) stab.x.push(plan.xs[k] + e.x_[i])
    }
    if (mit_aR) stab.x.push(plan.L_el + plan.aR)
    const n = stab.x.length

    for (let lf = 1; lf <= n_lf; lf++) {
        const N = new Float64Array(n)
        const V = new Float64Array(n)
        const M = new Float64Array(n)
        const u = new Float64Array(n)
        const w = new Float64Array(n)
        const phi = new Float64Array(n)
        let p = 0
        if (mit_aL) p = 1
        const anfang = p
        for (const nr of plan.elemente) {
            const e = el[nr]
            const teile = e.nTeilungen
            const Ne: number[] = new Array(teile).fill(0.0)
            const Ve: number[] = new Array(teile).fill(0.0)
            const Me: number[] = new Array(teile).fill(0.0)
            const ue: number[] = new Array(teile).fill(0.0)
            const we: number[] = new Array(teile).fill(0.0)
            const pe: number[] = new Array(teile).fill(0.0)
            e.get_elementSchnittgroesse_Normalkraft(Ne, lf - 1, true)
            if (plan.biegestab) {
                e.get_elementSchnittgroesse_Querkraft(Ve, lf - 1, true)
                e.get_elementSchnittgroesse_Moment(Me, lf - 1)
                e.get_elementSchnittgroesse_u_w_phi(ue, we, pe, lf - 1, false)
            }
            for (let i = 0; i < teile; i++) {
                N[p] = Ne[i] / EINHEITSLAST
                V[p] = Ve[i] / EINHEITSLAST
                M[p] = Me[i] / EINHEITSLAST
                u[p] = plan.co * ue[i] - plan.si * we[i]
                w[p] = plan.si * ue[i] + plan.co * we[i]
                phi[p] = -pe[i]                                  // im Element steht β = −φ
                p++
            }
        }
        const ende = p - 1
        const [laengs_E, quer_E] = last_bei(plan, lf, plan.L_el)
        // Last am Ende des elastischen Teils: Je nach Stabtyp enthält V am letzten Punkt sie schon. Hier gilt überall der Wert davor
        if (Math.abs(V[ende] - V[ende - 1]) > 0.5 * Math.abs(quer_E)) V[ende] += quer_E
        const A = knotenweg(plan.knoten[0], lf)
        const E = knotenweg(plan.knoten[plan.knoten.length - 1], lf)
        if (!plan.biegestab) {                                   // gerade zwischen den Knoten
            for (let i = 0; i < n; i++) {
                const t = stab.x[i] / plan.L_el
                u[i] = A.u + t * (E.u - A.u)
                w[i] = A.w + t * (E.w - A.w)
            }
        }
        if (mit_aL) {                                            // starres Ende: V bleibt, M verläuft gerade
            const [laengs, quer] = last_bei(plan, lf, 0.0)       // Last am Beginn des elastischen Teils: V und N springen dort
            N[0] = N[anfang] + laengs
            V[0] = V[anfang] + quer
            M[0] = M[anfang] - V[0] * plan.aL
            u[0] = A.u
            w[0] = A.w
            phi[0] = A.phi
        }
        if (mit_aR) {
            N[n - 1] = N[ende] - laengs_E
            V[n - 1] = V[ende] - quer_E
            M[n - 1] = M[ende] + V[n - 1] * plan.aR
            u[n - 1] = E.u
            w[n - 1] = E.w
            phi[n - 1] = E.phi
        }
        stab.werte.N.push(N)
        stab.werte.V.push(V)
        stab.werte.M.push(M)
        stab.werte.u.push(u)
        stab.werte.w.push(w)
        stab.werte.phi.push(phi)
    }
    return stab
}

//---------------------------------------------------------------------------------------------------------------
export function wander_auslesen() {
    //-----------------------------------------------------------------------------------------------------------
    // nach statik_th1 im eigenen Lauf: alles übernehmen, was Bild und Zahlen brauchen, die FE-Ergebnisse werden danach überschrieben
    const lauf = wander_lauf!
    const n_lf = wander_lastfaelle()
    lauf.staebe = einfluss_staebe.map((plan) => stab_auslesen(plan, n_lf))
    lauf.lager = []
    for (const linie of einfluss_liste) {
        if (!linie.am_lager || lauf.lager.some((l) => l.obj === linie.obj)) continue
        const knoten = CADNodes[linie.obj.index1].index_FE
        const werte: number[][] = []
        for (let lf = 0; lf < n_lf; lf++) {
            const R: number[] = []
            for (let j = 0; j < 3; j++) R.push(lagerkraefte._(knoten, j, lf) / EINHEITSLAST)
            werte.push(R)
        }
        lauf.lager.push({ obj: linie.obj, werte })
    }
    wanderlast = lauf
}

//---------------------------------------------------------------------------------------------------------------
export function wander_wert(w: TWanderlast, linie: TEinflusslinie, stellung: TWanderStellung): number {
    //-----------------------------------------------------------------------------------------------------------
    // Wert der gesuchten Größe in dieser Laststellung, muss gleich der Ordinate η an der Stelle der Last sein
    const lf = stellung.lf - 1
    if (linie.am_lager) {
        const lager = w.lager.find((l) => l.obj === linie.obj)
        if (!lager) return NaN
        return lager.werte[lf][linie.richtung]
    }
    const stab = w.staebe.find((s) => s.plan.obj === linie.obj)
    if (!stab) return NaN
    const groesse = (['N', 'V', 'M', 'u', 'w', 'phi'] as TWanderGroesse[])[linie.richtung]
    const feld = stab.werte[groesse][lf]
    const L = stab.plan.L_el

    // Punkte an der Stelle x: am inneren Knoten zwei, der letzte des linken und der erste des rechten Elements
    let erster = -1
    let letzter = -1
    let naechster = 0
    for (let i = 0; i < stab.x.length; i++) {
        const abstand = Math.abs(stab.x[i] - linie.x)
        if (abstand < Math.abs(stab.x[naechster] - linie.x)) naechster = i
        if (abstand < 1.0e-6) {
            if (erster < 0) erster = i
            letzter = i
        }
    }
    if (erster < 0) return feld[naechster]

    const last_hier = stellung.stab.obj === linie.obj && stellung.knoten === 0 && Math.abs(stellung.x - linie.x) < 1.0e-6
    if (!last_hier || (groesse !== 'N' && groesse !== 'V')) return feld[letzter]

    // Die Last steht genau am Schnitt. Links davon liegt sie auf dem linken Teil, es gilt der Wert am rechten Ufer
    const [px, pz] = wander_richtung(w.art, stellung.stab)
    const laengs = px * stab.plan.co + pz * stab.plan.si
    const quer = -px * stab.plan.si + pz * stab.plan.co
    if (linie.x < 1.0e-6) {                       // Stabanfang: die Last steht im Stab, also rechts vom Schnitt
        if (groesse === 'N') return feld[letzter] + laengs        // die Schnittgrößen im Stab enthalten sie schon
        return feld[letzter] + quer
    }
    if (linie.x > L - 1.0e-6) {                   // Stabende: die Last steht links vom Schnitt
        if (groesse === 'N') return feld[erster] - laengs
        return feld[erster] - quer
    }
    if (stellung.links) return feld[letzter]
    return feld[erster]
}
