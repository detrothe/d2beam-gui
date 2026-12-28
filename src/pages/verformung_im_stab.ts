// Verformungen im Stab für die Last-Verformungs-Kurve (V4.2.0): größte Neigung der Biegelinie als Kriterium für kleine Verformungen,
// größte Durchbiegung als waagerechte Achse der Kurve und Abschätzung der Seilwirkung.
//
// Ausgewertet werden die Ausgabestellen der Elemente (w und φ der Kombination), also auch zwischen den Knoten. Das ist nötig, wenn an
// den Knoten nichts zu sehen ist, z. B. beim beidseitig eingespannten Stab mit einem Element.

import { bau_eingabestaebe } from './kombination_nl'
import { el } from './rechnen_system'
import { node } from './rechnen_zustand'
import type { TStabVerformung } from './rechnen_typen'

// Grenze für kleine Verformungen: sin φ ≈ φ und cos φ ≈ 1 sind bei 0,1 rad auf 0,2 % bzw. 0,5 % genau
export const NEIGUNG_GRENZE = 0.1
// Seilwirkung melden, wenn die Zugkraft mehr als 5 % von π² EI/L² erreicht (um etwa diesen Anteil wäre der Stab steifer)
const SEIL_GRENZE = 0.05

//------------------------------------------------------------------------------------------------------------
function scheitel(x: number[], y: number[], i: number): number {
    //--------------------------------------------------------------------------------------------------------
    // Betrag von y an der Stelle i; liegt dort ein Größtwert, der Scheitel der Parabel durch die drei Punkte i-1, i, i+1
    const betrag = Math.abs(y[i])
    if (i < 1 || i > y.length - 2) return betrag
    const h1 = x[i] - x[i - 1], h2 = x[i + 1] - x[i]
    if (!(h1 > 1.0e-9) || !(h2 > 1.0e-9)) return betrag
    if (betrag < Math.abs(y[i - 1]) || betrag < Math.abs(y[i + 1])) return betrag
    const s1 = (y[i] - y[i - 1]) / h1, s2 = (y[i + 1] - y[i]) / h2
    const a = (s2 - s1) / (h1 + h2)              // y = y_i + b·t + a·t²
    if (Math.abs(a) < 1.0e-30) return betrag
    const b = s1 + a * h1
    return Math.max(betrag, Math.abs(y[i] - b * b / (4.0 * a)))
}

//------------------------------------------------------------------------------------------------------------
function ende_gehalten(nod: number, co: number, si: number): boolean {
    //--------------------------------------------------------------------------------------------------------
    // Knoten in Richtung der Stabachse starr gelagert (L = -1: keine Gleichung)
    const kn = node[nod]
    const x_fest = kn.L[0] < 0
    const z_fest = kn.L[1] < 0
    if (kn.phi !== 0.0) return x_fest && z_fest
    if (Math.abs(co) > 1.0e-6 && !x_fest) return false
    if (Math.abs(si) > 1.0e-6 && !z_fest) return false
    return true
}

//------------------------------------------------------------------------------------------------------------
export function verformung_im_stab(ikomb: number): TStabVerformung {
    //--------------------------------------------------------------------------------------------------------
    // Werte der Kombination ikomb (0-basiert) nach berechneElementSchnittgroessen
    const erg: TStabVerformung = { neigung: 0.0, neigung_el: -1, w: 0.0, w_el: -1, seil_N: 0.0, seil_el: -1 }

    for (const stab of bau_eingabestaebe) {
        const s: number[] = []           // Stelle ab dem Anfang des elastischen Stabes
        const w: number[] = []           // Verschiebung quer zur Stabachse
        const zu: number[] = []          // Element dazu
        let s0 = 0.0
        for (const ie of stab.elemente) {
            const e = el[ie]
            if (!e || !e.isActive) continue
            const we: number[] = e.w_komb[ikomb]
            const phi: number[] = e.phi_komb[ikomb]
            const phi_starr: number[] = e.phi_komb_starr?.[ikomb] ?? []
            for (let i = 0; i < e.nTeilungen; i++) {
                let neigung = scheitel(e.x_, phi, i)
                if (i > 0) {
                    const dx = e.x_[i] - e.x_[i - 1]
                    if (dx > 0.0) neigung = Math.max(neigung, Math.abs(we[i] - we[i - 1]) / dx)      // auch der Anteil aus Schub, Fachwerkstäbe
                }
                if (neigung > erg.neigung) {
                    erg.neigung = neigung
                    erg.neigung_el = ie
                }
                s.push(s0 + e.x_[i])
                w.push(we[i])
                zu.push(ie)
            }
            for (const p of phi_starr) {                 // starre Enden drehen sich mit dem Knoten
                if (Math.abs(p) > erg.neigung) {
                    erg.neigung = Math.abs(p)
                    erg.neigung_el = ie
                }
            }
            s0 += e.sl
        }
        const n = s.length
        if (n < 2) continue
        const L = s[n - 1] - s[0]
        if (!(L > 0.0)) continue

        // Durchbiegung gegenüber der Verbindungslinie der Stabenden
        const d: number[] = []
        for (let i = 0; i < n; i++) {
            const gerade = w[0] + (w[n - 1] - w[0]) * (s[i] - s[0]) / L
            d.push(w[i] - gerade)
        }
        for (let i = 0; i < n; i++) {
            const groesste = scheitel(s, d, i)
            if (groesste > erg.w) {
                erg.w = groesste
                erg.w_el = zu[i]
            }
        }

        // Seilwirkung: beide Enden längs gehalten, N = EA/(2 L) ∫ w'² dx fehlt in Th. I. und II. O.
        const e1 = el[stab.elemente[0]]
        const e2 = el[stab.elemente[stab.elemente.length - 1]]
        if (!e1.gelenk || !e2.gelenk || !(e1.Iy > 0.0)) continue             // Fachwerkstab
        if (typeof e1.karman === 'function' && e1.karman()) continue         // Schichtenstab Art B rechnet sie mit
        let n_gelenk = false
        for (const ie of stab.elemente) if (el[ie].gelenk[0] > 0 || el[ie].gelenk[3] > 0) n_gelenk = true
        if (n_gelenk) continue
        if (!ende_gehalten(e1.nod1, e1.cosinus, e1.sinus) || !ende_gehalten(e2.nod2, e2.cosinus, e2.sinus)) continue
        let summe = 0.0
        for (let i = 1; i < n; i++) if (s[i] - s[i - 1] > 1.0e-9) summe += (d[i] - d[i - 1]) ** 2 / (s[i] - s[i - 1])
        const N = e1.emodul * e1.area / (2.0 * L) * summe
        const N_ki = Math.PI ** 2 * e1.emodul * e1.Iy / L ** 2
        if (N > SEIL_GRENZE * N_ki && N > erg.seil_N) {
            erg.seil_N = N
            erg.seil_el = stab.elemente[0]
        }
    }
    return erg
}
