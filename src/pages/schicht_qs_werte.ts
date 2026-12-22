// Querschnittswerte der Schichtenquerschnitte für die Tabelle „Querschnitte“ in Ausgabe (prot_eingabe.ts) und PDF
// (mypdf.ts). Werte im Ursprung, also ungerissen und linear: A und I des Betonquerschnitts um seinen Schwerpunkt;
// für jede Kombination aus Querschnitt und Bewehrung, die ein Schichtenstab hat, eine Zeile mit A, I des Betons und
// den ideellen Werten A_i, I_i bezogen auf E_cm (Nettoquerschnitt, je Lage (E_s − E_cm) A_s, ideelle_werte in
// schichtquerschnitt.ts). Ein Spannglied zählt mit, wenn seine Höhe im Teilelement konstant ist (z. B. Spannbett),
// sonst nicht. Bei einer Voute gelten die Werte am Polygon des Stabanfangs.

import { msg } from '@lit/localize';
import { el } from './rechnen_system';
import { nelem } from './rechnen_zustand';
import { ALPHA_T_BETON, brutto_werte, ideelle_werte, lage_z, schichtquerschnitte, type TLage, type TPolygonZeile, type TSchichtQuerschnitt } from './schichtquerschnitt';

interface TSchichtQsZeile {
    name: string;
    A: number;          // [cm²]
    I: number;          // [cm⁴]
    E: number;          // E_cm [N/mm²]
    alphaT: number;     // [1/K]
    wichte: number;     // [kN/m³]
    Ai?: number;        // ideell [cm²], fehlt = ohne Bewehrung
    Ii?: number;        // ideell [cm⁴]
}

export const SCHICHT_QS_HINWEIS = () => msg('Schichtenquerschnitte: Werte im Ursprung (ungerissen, linear), E = E_cm des Betons, A und I des Betonquerschnitts. Mit Bewehrung (Name + Bewehrungssätze und Spannglieder) zusätzlich die ideellen Werte A_i, I_i mit n = E_s/E_cm; ein Spannglied zählt nur mit, wenn seine Höhe im Teilelement konstant ist (z. B. Spannbett). Voute: Werte am Stabanfang.')

// Toleranz für „Höhe des Spannglieds konstant“ [cm]
const Z_TOLERANZ = 1e-6

//------------------------------------------------------------------------------------------------
function zeile(q: TSchichtQuerschnitt, name: string, A: number, I: number, Ai?: number, Ii?: number): TSchichtQsZeile {
    //------------------------------------------------------------------------------------------------
    let alphaT = ALPHA_T_BETON
    if (q.alpha_T !== undefined) alphaT = q.alpha_T
    let text = name
    if (q.veraenderlich) text = name + ' (' + msg('Anfang') + ')'
    return { name: text, A, I, E: q.Ecm, alphaT, wichte: q.wichte, Ai, Ii }
}

//------------------------------------------------------------------------------------------------
function spannglied_z_konstant(l: any, xa: number, xe: number, Z: TPolygonZeile[]): number | null {
    //------------------------------------------------------------------------------------------------
    // Höhe z̄ [cm] des Spannglieds, wenn sie im Teilelement xa … xe konstant ist, sonst null
    if (typeof l.z_bei !== 'function') return null
    const z0 = l.z_bei(xa, Z)
    for (let k = 1; k <= 4; k++) {
        const x = xa + (xe - xa) * k / 4
        const z = l.z_bei(x, Z)
        if (Math.abs(z - z0) > Z_TOLERANZ) return null
    }
    return z0
}

//------------------------------------------------------------------------------------------------
export function schicht_qs_mit_ideell(zeilen: TSchichtQsZeile[]): boolean {
    //------------------------------------------------------------------------------------------------
    // gibt es eine Zeile mit ideellen Werten (dann zwei Spalten A_i, I_i mehr)?
    for (const z of zeilen) {
        if (z.Ai !== undefined) return true
    }
    return false
}

//------------------------------------------------------------------------------------------------
export function schicht_qs_zeilen(): TSchichtQsZeile[] {
    //------------------------------------------------------------------------------------------------
    const erg: TSchichtQsZeile[] = []

    // Betonquerschnitte, alle definierten
    for (const q of schichtquerschnitte) {
        const br = brutto_werte(q.zeilen)
        erg.push(zeile(q, q.name, br.A, br.I))
    }

    // ideelle Werte je Querschnitt und Bewehrung der Schichtenstäbe, gleiche Kombinationen nur einmal
    const schluessel_liste: string[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        const e = el[ielem] as any
        if (!e || !e.isActive || !e.sd || typeof e.spannungen_bei !== 'function') continue
        const q = e.sd.q as TSchichtQuerschnitt
        const lagen: TLage[] = []
        const saetze: string[] = []
        const spannglied_namen: string[] = []
        let schluessel = q.name
        for (const l of e.sd.lagen) {
            if (l.ohne_verbund) continue            // Spannglied ohne Verbund: kein Anteil am Querschnitt
            if (l.spann) {
                const zp = spannglied_z_konstant(l, e.sd.xa, e.sd.xe, q.zeilen)
                if (zp === null) continue           // Höhe veränderlich: nicht in der Tabelle
                lagen.push({ As: l.As, z: zp, Es: l.Es })
                schluessel += '|' + l.spann + '@' + l.As + '@' + zp + '@' + l.Es
                if (!spannglied_namen.includes(l.spann)) spannglied_namen.push(l.spann)
                continue
            }
            const z = lage_z(l.lage, q.zeilen)
            lagen.push({ As: l.As, z, Es: l.Es })
            schluessel += '|' + l.As + '@' + z + '@' + l.Es
            const satz = l.satz ?? ''
            if (satz !== '' && !saetze.includes(satz)) saetze.push(satz)
        }
        if (lagen.length === 0) continue
        if (schluessel_liste.includes(schluessel)) continue
        schluessel_liste.push(schluessel)

        const w = ideelle_werte(q.zeilen, q.Ecm, lagen)
        const Ai = w.EA / q.Ecm * 1e4       // EA [MN] → A_i [cm²]
        const Ii = w.EI / q.Ecm * 1e4       // EI [MN·cm²] → I_i [cm⁴]
        const br = brutto_werte(q.zeilen)
        const teile: string[] = []
        for (const t of saetze) teile.push(t)
        for (const t of spannglied_namen) teile.push(t)
        let name = q.name + ' + ' + teile.join(', ')
        // gleicher Name bei anderer Bewehrung (z. B. Lage nur in einem Teil des Stabs): durchzählen
        let nr = 1
        let name_neu = name
        for (; ;) {
            let gibt_es = false
            for (const z of erg) {
                if (z.name === name_neu || z.name === name_neu + ' (' + msg('Anfang') + ')') gibt_es = true
            }
            if (!gibt_es) break
            nr++
            name_neu = name + ' (' + nr + ')'
        }
        erg.push(zeile(q, name_neu, br.A, br.I, Ai, Ii))
    }
    return erg
}
