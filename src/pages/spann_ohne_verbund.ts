// Spannglieder ohne Verbund bei nichtlinearem Material (Stufe P3b) und nach Th. II. O. (Stufe P3c), nur Schichtenstäbe
//
// Das Spannglied ist nur an den Enden verankert, seine Spannung ist über die Länge konstant:
//   σ_p = f_p(ε_p0 + (Δ_p − Δ_ref) / L_p),   ε_p0 = σ_p0 / E_p,   f_p = Kennlinie des Spannstahls
// Δ_p = Verlängerung der Spanngliedachse zwischen den Ankern. Sie ist nach Th. I. O. linear in den Freiheitsgraden,
// auch im gerissenen Zustand: Δ_p = hᵀ u (dazu vorgegebene Knotenverformungen, abzüglich der Wärmedehnung).
// Tangente: E_t A_p / L_p · h hᵀ (koppelt alle Stäbe des Spannglieds, daher in der Gesamtmatrix).
//
// Th. II. O.: Das Spannglied liegt im Hüllrohr und folgt der Biegelinie, seine Dehnung ist die des Stabes in Höhe z_p.
//   Art B (nichtlineares Material, von Kármán): Δ_p = hᵀ u + ∫ (w0' w' + ½ w'²) dx, die Ableitung h(u) = h + ∫ (w' + w0') b_w dx
//     hängt vom Zustand ab. Der Anteil P ∫ b_w b_wᵀ dx steckt schon in der Tangente der Stäbe (N des Gesamtquerschnitts).
//   Art A (lineares Material): die Stabdehnung ist u', also bleibt Δ_p = hᵀ u.
//
// Lineares Material (nur Th. II. O.): σ_p = σ_p0 + E_p (Δ_p − Δ_ref) / L_p wie in der linearen Rechnung nach Th. I. O.
// (Stufe P3a): alle Lasten der Kombination außer der Vorspannung geben einen Zuwachs. Δ_ref ist
// die Verlängerung aus der Vorspannung allein nach Th. I. O.; ohne Normalkraft kommt so dasselbe heraus wie nach Th. I. O.
//
// Nichtlineares Material: σ_p0 gilt nach dem Verankern. In der Kette der Kombinationen gibt es deshalb für jedes Spannglied drei Abschnitte:
//   vor dem Spannen:  Kombinationen ohne seine Vorspannung, σ_p = 0
//   Spannkombination: die erste mit seiner Vorspannung, σ_p = f_p(ε_p0), keine Steifigkeit
//   verankert:        alle danach, Δ_ref = Verlängerung am Ende der Spannkombination
// Enthält keine Kombination der Kette die Vorspannung, wirkt das Spannglied von Anfang an als Zugglied ohne
// Vorspannung (Δ_ref = 0), wie in der linearen Rechnung in den übrigen Lastfällen.
//
// Bauphasen, Kriechen und Schwinden (Stufe K4): dieselben Abschnitte, auch bei linearem Material (dann ohne Kennlinie, σ_p = E_p ε_p).
//   - Im Bauablauf und mit Zeitschritten bleibt ein Spannglied ohne Vorspannung in der Kette ungespannt und kraftlos.
//   - Vergeht in der Spannkombination Zeit, wird das Spannglied nach ihren Lasten verankert, bevor der erste Zeitschritt beginnt.
//   - Kriechen und Schwinden ändern Δ_p und damit σ_p von selbst. Die Relaxation Δσ_pr (über die Länge konstant) geht als
//     Δσ_pr / E_p von der Dehnung ab, mit der äquivalenten Zeit wie beim Spannglied im Verbund (spannstahl_relaxation.ts).
//
// Der Zuwachs steht in den Stäben als zusätzliche Vordehnung (vd_zuwachs_komb, schichtenstab.ts); damit rechnen innere
// Kräfte, Spannungen, Tabellen und Laststufen wie mit der Vorspannung selbst.

import { msg, str } from '@lit/localize'
import { gauss } from './gauss'
import { bauphasen_erzwungen, matprop_flag } from './rechnen_optionen'
import { el, kombiTabelle, neq } from './rechnen_system'
import { eload, nelem_Balken, neloads, nlastfaelle } from './rechnen_zustand'
import { spannglied_laenge, spannglied_ohne_verbund, spannglieder } from './spannglied'
import { stahl_bilinear } from './schicht_material'
import { relaxation_schritt } from './spannstahl_relaxation'
import type { TSchichtLage } from './schicht_rechnen'
import { myFormat } from './utility'

type TAbschnitt = 'ungespannt' | 'spannen' | 'verankert'

interface TOhneVerbund {
    name: string
    lage: TSchichtLage              // Fläche, E-Modul und Kennlinie des Spannstahls
    Lp: number                      // Abstand der Anker [m]
    elemente: number[]
    h: number[]                     // Δ_p = hᵀ u [m] (Art B: dazu der geometrische Anteil)
    hT: number[]                    // Ableitung von Δ_p nach u im zuletzt berechneten Zustand (ohne Art B: h)
    sigma0_lf: number[]             // σ_p0 je Lastfall [N/mm²]
    gi_spannen: number              // Glied der Kette, in dem gespannt wird (−1: keine Vorspannung in der Kette)
    k_spannen: number               // dessen Kombination (Index ab 0)
    abschnitt: TAbschnitt
    delta_ref: number               // [m]
    sigma0: number                  // σ_p0 und σ_p im zuletzt berechneten Zustand [N/mm²]
    sigma: number
    Et: number                      // Tangente der Kennlinie [N/mm²]
    fliesst: boolean
    bruch: boolean
    ohne_spannen: TAbschnitt        // Abschnitt, wenn die Kette keine Vorspannung enthält
    relax: number                   // Relaxationsverlust [N/mm²], relax_n am Anfang des laufenden Zeitschritts
    relax_n: number
    sigma_n: number                 // σ_p ohne Relaxationsverlust am Anfang des laufenden Zeitschritts [N/mm²]
    verlust_cs: number              // Änderung von σ_p in den Zeitschritten aus Kriechen und Schwinden [N/mm²]
}

// Stand eines Spannglieds am Ende einer Bauphase
type TOhneVerbundStand = Pick<TOhneVerbund, 'abschnitt' | 'delta_ref' | 'relax' | 'verlust_cs'>

let liste: TOhneVerbund[] = []
let linear = false                  // lineares Material (Th. II. O., Art A), jede Kombination für sich
let elastisch = false               // Spannstahl ohne Kennlinie (lineares Material)
let fest = new Set<number>()        // lineares Material: Gleichungen mit vorgegebener Knotenverformung

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_vorbereiten(nkomb: number, in_schritten: boolean) {
    //--------------------------------------------------------------------------------------------------------
    // zu Beginn der Rechnung, nichtlinear oder Th. II. O. (Elemente und Elementlasten stehen schon)
    // in_schritten: Rechnung über nonlinear() mit den Abschnitten der Kette, sonst jede Kombination für sich (linear, Th. II. O.)
    liste = []
    linear = !in_schritten
    elastisch = matprop_flag === 0 || bauphasen_erzwungen
    for (const g of spannglieder) {
        if (!spannglied_ohne_verbund(g)) continue
        const elemente: number[] = []
        let lage: TSchichtLage | undefined
        for (let ie = 0; ie < nelem_Balken; ie++) {
            const e = el[ie] as any
            if (!e.isActive || !e.sd) continue
            const la = (e.sd.lagen as TSchichtLage[]).find((l) => l.spann === g.name)
            if (!la) continue
            lage = la
            elemente.push(ie)
            if (e.vd_zuwachs_komb.length !== nkomb) {
                e.vd_zuwachs_komb = Array.from(Array(nkomb), () => new Array(e.sd.lagen.length).fill(0.0))
            }
        }
        if (!lage) continue
        const h = verlaengerungsvektor(g.name, elemente)

        // σ_p0 je Lastfall: auf allen Stäben gleich (geprüft in cad_rechnen), also genügt das erste Element
        const sigma0_lf = new Array(nlastfaelle).fill(0.0)
        for (let i = 0; i < neloads; i++) {
            const l = eload[i]
            if (l.element !== elemente[0] || l.art !== 9) continue
            if (l.spannglied === '' || l.spannglied === g.name) sigma0_lf[l.lf - 1] += l.sigmaV / 1000.0
        }
        liste.push({
            name: g.name, lage, Lp: spannglied_laenge(g), elemente, h, hT: h, sigma0_lf, gi_spannen: -1, k_spannen: -1,
            abschnitt: 'verankert', delta_ref: 0.0, sigma0: 0.0, sigma: 0.0, Et: 0.0, fliesst: false, bruch: false,
            ohne_spannen: 'verankert', relax: 0.0, relax_n: 0.0, sigma_n: 0.0, verlust_cs: 0.0
        })
    }
}

//------------------------------------------------------------------------------------------------------------
function verlaengerungsvektor(name: string, elemente: number[]): number[] {
    //--------------------------------------------------------------------------------------------------------
    // h zur aktuellen Lage der Stäbe (Bauphasen: ein Stab kann an verschobenen Knoten eingebaut sein)
    const h = new Array(neq).fill(0.0)
    for (const ie of elemente) {
        const e = el[ie] as any
        const he: number[] = e.verlaengerungsvektor(name)
        for (let j = 0; j < e.neqeG; j++) {
            const ieq = e.lm[j]
            if (ieq >= 0) h[ieq] += he[j]
        }
    }
    return h
}

export function ohne_verbund_vorhanden(): boolean { return liste.length > 0 }

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_kette(glieder: number[], kombi_eingabe: number[][], bauablauf_oder_zeit: boolean) {
    //--------------------------------------------------------------------------------------------------------
    // Beginn einer Kombination: in welchem Glied der Kette wird jedes Spannglied gespannt?
    // bauablauf_oder_zeit: Die Kette gehört zum Bauablauf oder hat eine Dauer. Ein Spannglied, das sie nicht spannt, wirkt dann nicht
    // mit: In einer späteren Phase gespannt gilt es ja auch hier als ungespannt
    for (const s of liste) {
        s.ohne_spannen = bauablauf_oder_zeit ? 'ungespannt' : 'verankert'
        s.relax = 0.0
        s.relax_n = 0.0
        s.sigma_n = 0.0
        s.verlust_cs = 0.0
        for (const ie of s.elemente) (el[ie] as any).spann_verluste_setzen(s.name, null)
        s.gi_spannen = -1
        s.k_spannen = -1
        s.abschnitt = 'ungespannt'
        s.delta_ref = 0.0
        for (let gi = 0; gi < glieder.length && s.gi_spannen < 0; gi++) {
            for (let j = 0; j < nlastfaelle; j++) {
                if (s.sigma0_lf[j] !== 0.0 && kombi_eingabe[glieder[gi]][j] !== 0.0) {
                    s.gi_spannen = gi
                    s.k_spannen = glieder[gi]
                    break
                }
            }
        }
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_linear_beginn(iKomb: number) {
    //--------------------------------------------------------------------------------------------------------
    // lineares Material, Th. II. O.: Beginn der Kombination iKomb. Δ_ref aus der Vorspannung aller Spannglieder nach
    // Th. I. O., die Spannglieder dabei ohne Steifigkeit (σ_p0 gilt nach dem Verankern aller Spannglieder)
    if (liste.length === 0) return
    const faktoren = kombiTabelle[iKomb - 1]

    // Freiheitsgrade mit vorgegebener Knotenverformung sind in der Kombination festgehalten
    fest = new Set<number>()
    for (let i = 0; i < neloads; i++) {
        const l = eload[i]
        if (l.art !== 8 || faktoren[l.lf - 1] === 0.0) continue
        for (let k = 0; k < 3; k++) {
            if (l.ieq0[k] >= 0) fest.add(l.ieq0[k])
        }
    }

    const u = new Array(neq).fill(0.0)
    let vorspannung = false
    for (let i = 0; i < neloads; i++) {
        const l = eload[i]
        if (l.art !== 9 || faktoren[l.lf - 1] === 0.0) continue
        const e = el[l.element] as any
        if (!e.isActive || !e.sd) continue
        if (!(e.sd.lagen as TSchichtLage[]).some((la) => la.spann)) continue
        vorspannung = true
        for (let j = 0; j < e.neqeG; j++) {
            const ieq = e.lm[j]
            if (ieq >= 0 && !fest.has(ieq)) u[ieq] -= l.el_r[j] * faktoren[l.lf - 1]
        }
    }
    if (vorspannung) {
        const K = Array.from(Array(neq), () => new Array(neq).fill(0.0))
        for (const e of el) {
            if (!e.isActive) continue
            e.berechneElementsteifigkeitsmatrix(0)
            e.addiereElementsteifigkeitmatrix(K)
        }
        for (const ieq of fest) {
            for (let i = 0; i < neq; i++) {
                K[i][ieq] = 0.0
                K[ieq][i] = 0.0
            }
            K[ieq][ieq] = 1000.0
        }
        if (gauss(neq, K, u) !== 0) u.fill(0.0)             // kinematisch: meldet die Iteration
    }

    for (const s of liste) {
        s.delta_ref = 0.0
        for (let i = 0; i < neq; i++) s.delta_ref += s.h[i] * u[i]
        s.Et = s.lage.Es
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_lastvektor(iKomb: number, R: number[]) {
    //--------------------------------------------------------------------------------------------------------
    // lineares Material, Th. II. O.: ΔP = c (hᵀ u + Δ_0 − Δ_ref) mit c = E_p A_p / L_p. Der Anteil mit u steht in der Matrix
    // (ohne_verbund_tangente), der feste Anteil kommt auf die rechte Seite; Δ_0 = Verlängerung bei u = 0
    // (vorgegebene Knotenverformungen, Wärmedehnung des Spannglieds)
    const null_u = new Array(neq).fill(0.0)
    for (const s of liste) {
        const c = s.lage.Es * 1000.0 * s.lage.As / 1.0e4 / s.Lp            // [kN/m]
        const P = c * (verlaengerung(s, iKomb, null_u) - s.delta_ref)
        for (let i = 0; i < neq; i++) {
            if (!fest.has(i)) R[i] -= P * s.h[i]
        }
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_glied(gi: number, iKomb: number, u: number[]) {
    //--------------------------------------------------------------------------------------------------------
    // Beginn des Glieds gi der Kette; u und kombiTabelle[iKomb − 1] stehen am Ende des vorigen Glieds
    for (const s of liste) {
        s.h = verlaengerungsvektor(s.name, s.elemente)
        s.hT = s.h
        if (s.gi_spannen < 0) {
            s.abschnitt = s.ohne_spannen
            s.delta_ref = 0.0
        } else if (gi < s.gi_spannen) {
            s.abschnitt = 'ungespannt'
        } else if (gi === s.gi_spannen) {
            s.abschnitt = 'spannen'
        } else {
            if (s.abschnitt !== 'verankert') s.delta_ref = verlaengerung(s, iKomb, u)
            s.abschnitt = 'verankert'
        }
    }
    ohne_verbund_spannungen(iKomb, u)
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_zeit_beginn(iKomb: number, u: number[]) {
    //--------------------------------------------------------------------------------------------------------
    // vor den Zeitschritten eines Glieds, seine Lasten wirken schon: gespannte Spannglieder jetzt verankern
    for (const s of liste) {
        if (s.abschnitt !== 'spannen') continue
        s.delta_ref = verlaengerung(s, iKomb, u)
        s.abschnitt = 'verankert'
    }
    ohne_verbund_spannungen(iKomb, u)
    for (const s of liste) s.sigma_n = s.sigma + s.relax
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_relaxieren(dt_tage: number): number {
    //--------------------------------------------------------------------------------------------------------
    // nach jeder Gleichgewichtsrechnung im laufenden Zeitschritt: Relaxation mit dem Mittel der Spannungen am Anfang und am
    // Ende des Schritts neu ansetzen (Fixpunkt), Rückgabe = größte relative Änderung
    let d_max = 0.0
    for (const s of liste) {
        const fpk = s.lage.fpk ?? 0.0
        if (s.abschnitt !== 'verankert' || !s.lage.relaxation || !(s.sigma0 > 0.0)) continue
        const mittel = (s.sigma_n + s.sigma + s.relax) / 2.0
        const neu = relaxation_schritt(s.lage.relaxation, fpk, mittel, s.relax_n, dt_tage)
        d_max = Math.max(d_max, Math.abs(neu - s.relax) / Math.max(neu, 1.0e-9))
        s.relax = neu
    }
    return d_max
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_zeitschritt_ende() {
    //--------------------------------------------------------------------------------------------------------
    // Zeitschritt im Gleichgewicht: Verluste merken, auch in den Stäben für die Ausgabe
    for (const s of liste) {
        const sigma_ohne = s.sigma + s.relax
        s.verlust_cs += sigma_ohne - s.sigma_n
        s.sigma_n = sigma_ohne
        s.relax_n = s.relax
        if (s.abschnitt !== 'verankert') continue
        for (const ie of s.elemente) (el[ie] as any).spann_verluste_setzen(s.name, { cs: s.verlust_cs, pr: -s.relax })
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_zeitschritt_zurueck() {
    //--------------------------------------------------------------------------------------------------------
    for (const s of liste) s.relax = s.relax_n
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_sichern(): TOhneVerbundStand[] {
    //--------------------------------------------------------------------------------------------------------
    // Stand am Ende einer Bauphase, in der Reihenfolge von liste
    const stand: TOhneVerbundStand[] = []
    for (const s of liste) stand.push({ abschnitt: s.abschnitt, delta_ref: s.delta_ref, relax: s.relax, verlust_cs: s.verlust_cs })
    return stand
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_laden(stand: TOhneVerbundStand[]) {
    //--------------------------------------------------------------------------------------------------------
    // nach dem Laden der Stäbe
    for (let i = 0; i < liste.length; i++) {
        const s = liste[i]
        s.abschnitt = stand[i].abschnitt
        s.delta_ref = stand[i].delta_ref
        s.relax = stand[i].relax
        s.relax_n = stand[i].relax
        s.verlust_cs = stand[i].verlust_cs
        s.h = verlaengerungsvektor(s.name, s.elemente)
        s.hT = s.h
    }
}

//------------------------------------------------------------------------------------------------------------
function verlaengerung(s: TOhneVerbund, iKomb: number, u: number[]): number {
    //--------------------------------------------------------------------------------------------------------
    // Δ_p zum Stand u, dazu die Ableitung s.hT
    let delta = 0.0
    for (let i = 0; i < neq; i++) delta += s.h[i] * u[i]
    s.hT = s.h
    for (const ie of s.elemente) {
        const e = el[ie] as any
        delta += e.verlaengerung_ohne_u(s.name, iKomb - 1)
        const geo = e.verlaengerung_geometrisch(u)      // nur Art B
        if (!geo) continue
        delta += geo.delta
        if (s.hT === s.h) s.hT = s.h.slice()
        for (let j = 0; j < e.neqeG; j++) {
            const ieq = e.lm[j]
            if (ieq >= 0) s.hT[ieq] += geo.h[j]
        }
    }
    return delta
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_spannungen(iKomb: number, u: number[]) {
    //--------------------------------------------------------------------------------------------------------
    // σ_p zum Stand u und zu den Lastfaktoren in kombiTabelle[iKomb − 1]; Zuwachs als Vordehnung in die Stäbe
    // (vor berechneInterneKraefte)
    for (const s of liste) {
        s.sigma0 = 0.0
        for (let j = 0; j < nlastfaelle; j++) s.sigma0 += s.sigma0_lf[j] * kombiTabelle[iKomb - 1][j]
        const Es = s.lage.Es
        const eps0 = s.sigma0 / Es
        if (linear) {
            const deps = (verlaengerung(s, iKomb, u) - s.delta_ref) / s.Lp
            s.sigma = s.sigma0 + Es * deps
            for (const ie of s.elemente) (el[ie] as any).spann_zuwachs_setzen(s.name, iKomb - 1, deps)
            continue
        }
        let eps = eps0
        if (s.abschnitt === 'verankert') eps += (verlaengerung(s, iKomb, u) - s.delta_ref) / s.Lp - s.relax / Es
        if (elastisch) {
            s.sigma = Es * eps
            s.Et = s.abschnitt === 'verankert' ? Es : 0.0
        } else {
            const r = stahl_bilinear(eps, Es, s.lage.stahl)
            s.sigma = r.s
            s.Et = s.abschnitt === 'verankert' ? r.Et : 0.0
            s.fliesst = r.fliesst === true
            s.bruch = r.bruch === true
        }
        for (const ie of s.elemente) (el[ie] as any).spann_zuwachs_setzen(s.name, iKomb - 1, s.sigma / Es - eps0)
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_tangente(stiff: number[][]) {
    //--------------------------------------------------------------------------------------------------------
    for (const s of liste) {
        const c = s.Et * 1000.0 * s.lage.As / 1.0e4 / s.Lp            // [kN/m]
        if (c === 0.0) continue
        for (let i = 0; i < neq; i++) {
            if (s.hT[i] === 0.0) continue
            for (let j = 0; j < neq; j++) stiff[i][j] += c * s.hT[i] * s.hT[j]
        }
    }
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_zustaende(): { stelle: string, zustand: string }[] {
    //--------------------------------------------------------------------------------------------------------
    // für die Ereignisse der Laststeigerung
    const erg: { stelle: string, zustand: string }[] = []
    for (const s of liste) {
        let zustand = ''
        if (s.bruch) zustand = msg('Spannstahl über ε_uk')
        else if (s.fliesst) zustand = msg('Spannstahl fließt')
        erg.push({ stelle: msg('Spannglied') + ' ' + s.name, zustand })
    }
    return erg
}

//------------------------------------------------------------------------------------------------------------
export function ohne_verbund_protokoll(kombi_eingabe: number[][], titel: (k: number) => string, ist_ausgang: (k: number) => boolean,
    k: number): string[] {
    //--------------------------------------------------------------------------------------------------------
    // Zeilen für das Protokoll am Ende der Kombination k (Index ab 0)
    const zeilen: string[] = []
    let hinweis = false
    for (const s of liste) {
        if (s.abschnitt === 'ungespannt') {
            zeilen.push(msg(str`Spannglied ${s.name} ohne Verbund: nicht gespannt, es wirkt hier nicht mit`))
            continue
        }
        // Verluste aus den Zeitschritten wie in der Tabelle „Spannglieder“ getrennt vom Zuwachs aus den Lasten
        const verlust = s.verlust_cs - s.relax
        const dsigma = s.sigma - s.sigma0 - verlust
        const P = s.sigma * s.lage.As / 10.0
        let text = msg(str`Spannglied ${s.name} ohne Verbund: σ_p = ${myFormat(s.sigma, 2, 2)} N/mm², Δσ_p = ${myFormat(dsigma, 2, 2)} N/mm², P = ${myFormat(P, 2, 2)} kN`)
        if (verlust !== 0.0) text += ', ' + msg(str`aus Kriechen, Schwinden und Relaxation Δσ_p,c+s+r = ${myFormat(verlust, 2, 2)} N/mm²`)
        if (s.k_spannen >= 0) text += ', ' + msg(str`gespannt in ${titel(s.k_spannen)}`)
        zeilen.push(text)
        if (s.k_spannen === k && !ist_ausgang(k) && andere_lasten(s, kombi_eingabe[k])) hinweis = true
    }
    if (hinweis) {
        zeilen.push('++++ ' + msg('Hinweis: Alle Lasten dieser Kombination wirken schon beim Spannen und geben im Spannglied ohne Verbund keinen Zuwachs Δσ_p. Lasten, die erst nach dem Verankern dazukommen, gehören in eine eigene Kombination mit dieser als Ausgangszustand.') + ' ++++')
    }
    return zeilen
}

// enthält die Kombination außer der Vorspannung des Spannglieds noch andere Lastfälle mit Lasten?
function andere_lasten(s: TOhneVerbund, faktoren: number[]): boolean {
    for (let j = 0; j < nlastfaelle; j++) {
        if (s.sigma0_lf[j] === 0.0 && faktoren[j] !== 0.0) return true
    }
    return false
}
