// Schichtenstab, Stufe 4 (Modell 3): nichtlineare Kennlinien der Schichten für die Materialschnittstelle
// TSchichtMaterial (schicht_rechnen.ts). Vorzeichen: Zug positiv, ε mechanisch (ohne Wärmedehnung), σ und E in N/mm².
//
// Beton (EN 1992-1-1, 3.1.5, Rechenwerte mit Mittelwerten f_cm, f_ctm, E_cm):
//   Druck   σ = −f_cm (k η − η²) / (1 + (k − 2) η),  η = |ε| / ε_c1,  k = 1,05 E_cm ε_c1 / f_cm,  bis ε_cu1,
//           darüber σ = 0 (Druckversagen)
//   Zug     σ = E_cm ε bis zur Rissdehnung ε_cr = f_ctm / E_cm, danach σ = 0 (gerissen, noch ohne Zugversteifung)
// Ohne Betonklasse (freie Werte): Druck linear mit E_cm, keine Zugfestigkeit.
//
// Betonstahl bilinear mit Verfestigung (wie DIN_Stahl_7_01 in s3d, charakteristische Werte der Sorte):
//   σ = E_s ε bis f_yk, dann linear bis f_t = k f_yk bei ε_uk, darüber σ = f_t (Bruch, gemeldet)
// Ohne Stahlsorte (freie Werte): linear.
//
// Noch ohne Gedächtnis (Entlastung) und ohne Zugversteifung; beides folgt mit der nichtlinearen Systemrechnung
// (Entwurf, „Im Hinterkopf: nichtlineare Rechnung“ und „Ausblick: Verbund“).

import type { TSchichtElement, TSchichtLage, TSchichtMaterial, TMaterialPunkt } from './schicht_rechnen';
import type { TBetonKlasse, TStahlSorte } from './normen';

export function beton_ec2(eps: number, Ec: number, k: TBetonKlasse | null | undefined): TMaterialPunkt {
    if (eps >= 0) {
        const fct = k ? k.fctm : 0
        if (Ec * eps <= fct) return { s: Ec * eps, Et: Ec }
        return { s: 0, Et: 0, riss: true }
    }
    if (!k) return { s: Ec * eps, Et: Ec }
    const ec1 = k.eps_c1 / 1000, ecu = k.eps_cu1 / 1000, fc = k.fcm
    const eta = -eps / ec1
    if (-eps > ecu) return { s: 0, Et: 0, versagt: true }
    const kk = 1.05 * Ec * ec1 / fc
    const n = 1 + (kk - 2) * eta
    const f = (kk * eta - eta * eta) / n
    const df = ((kk - 2 * eta) * n - (kk * eta - eta * eta) * (kk - 2)) / (n * n)
    return { s: -fc * f, Et: fc * df / ec1 }
}

export function stahl_bilinear(eps: number, Es: number, st: TStahlSorte | null | undefined): TMaterialPunkt {
    if (!st) return { s: Es * eps, Et: Es }
    const e = Math.abs(eps), sg = Math.sign(eps)
    const fy = st.fyk, ey = fy / Es, ft = st.k * fy, eu = st.eps_uk / 1000
    if (e <= ey) return { s: Es * eps, Et: Es }
    if (e <= eu && eu > ey) {
        const Eh = (ft - fy) / (eu - ey)
        return { s: sg * (fy + Eh * (e - ey)), Et: Eh, fliesst: true }
    }
    return { s: sg * ft, Et: 0, fliesst: true, bruch: true }
}

// Materialschnittstelle mit den Kennlinien oben für ein Teilelement
export function material_nichtlinear(sd: TSchichtElement): TSchichtMaterial {
    const Ec = sd.q.Ecm, k = sd.q.beton_nl ?? null
    const knicke = [0]                                        // Knicke und Sprünge der Betonkennlinie (mechanische Dehnung)
    if (k && k.fctm > 0) knicke.push(k.fctm / Ec)
    if (k) knicke.push(-k.eps_cu1 / 1000)
    return {
        beton: (eps) => beton_ec2(eps, Ec, k),
        stahl: (eps, l: TSchichtLage) => stahl_bilinear(eps, l.Es, l.stahl),
        knicke,
        nichtlinear: true,
    }
}
