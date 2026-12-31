// Veränderlicher Querschnitt des Rubin-Stabes (Voute, konisches Rohr; Theorie-Handbuch 11.6). An beiden Enden steht dieselbe
// Querschnittsart: Rechteck, I-Querschnitt, Rohr oder Vollkreis. Alle Maße ändern sich dazwischen linear. Dann sind A(x) und I(x)
// Polynome höchstens vom Grad 2 bzw. 4, sie gehen ohne Näherung in die Reihen des Rubin-Stabes ein.
// Nur Formeln, Längen in m.

import { QS_I, QS_KREIS, QS_ROHR, form_werte, type TQuerschnittsform } from './querschnittsformen';
import { type TVoute } from './rechnen_typen';

export const QS_RECHTECK = 1;

// Lage der Schwerachse beim Rubin-Stab (TCAD_Stab.voute_lage): gerade durch die Knoten, bei einer Voute auch Ober- oder Unterkante
// gerade, dazu eigene Werte e_a und e_e (auch bei konstantem Querschnitt). Unten ist die Seite der gestrichelten Faser
export const VOUTE_MITTE = 0;
export const VOUTE_OBEN_GERADE = 1;
export const VOUTE_UNTEN_GERADE = 2;
export const VERSATZ_EIGEN = 3;

//------------------------------------------------------------------------------------------------
// Versatz der Schwerachse am Anfang und Ende des Stabes quer zur Systemlinie, positiv zur Unterseite. Bei gerader Ober- oder
// Unterkante geht sie am niedrigeren Ende durch den Knoten, dort schließt ein Stab mit konstantem Querschnitt ohne Versatz an.
// eigene = eingegebene Werte e_a und e_e
export function voute_versatz(lage: number, h_a: number, h_e: number, eigene: [number, number]): [number, number] {
    //--------------------------------------------------------------------------------------------
    if (lage === VERSATZ_EIGEN) return [eigene[0], eigene[1]];
    if (lage !== VOUTE_OBEN_GERADE && lage !== VOUTE_UNTEN_GERADE) return [0.0, 0.0];
    const h_min = Math.min(h_a, h_e);
    let richtung = 1.0;
    if (lage === VOUTE_UNTEN_GERADE) richtung = -1.0;
    return [richtung * (h_a - h_min) / 2.0, richtung * (h_e - h_min) / 2.0];
}

//------------------------------------------------------------------------------------------------
// Querschnittsarten, die sich über die Stablänge ändern dürfen
export function ist_voutenart(art: number): boolean {
    //--------------------------------------------------------------------------------------------
    return art === QS_RECHTECK || art === QS_I || art === QS_ROHR || art === QS_KREIS;
}

//------------------------------------------------------------------------------------------------
// Maße an der Stelle xi (0 … 1)
export function voute_form(v: TVoute, xi: number): TQuerschnittsform {
    //--------------------------------------------------------------------------------------------
    const linear = (a: number, e: number) => a + (e - a) * xi;
    return {
        art: v.a.art, h: linear(v.a.h, v.e.h), b: linear(v.a.b, v.e.b), tw: linear(v.a.tw, v.e.tw), tf: linear(v.a.tf, v.e.tf),
        t: linear(v.a.t, v.e.t), r: linear(v.a.r, v.e.r)
    };
}

//------------------------------------------------------------------------------------------------
// A [m²], I [m⁴] und Höhe h [m] an der Stelle xi (0 … 1), der Schwerpunkt liegt immer in halber Höhe
export function voute_werte(v: TVoute, xi: number): { A: number, I: number, h: number } {
    //--------------------------------------------------------------------------------------------
    const f = voute_form(v, xi);
    if (f.art === QS_RECHTECK) return { A: f.b * f.h, I: f.b * f.h * f.h * f.h / 12.0, h: f.h };
    const w = form_werte(f);
    if (w === null) return { A: 0.0, I: 0.0, h: f.h };      // kommt nach der Eingabeprüfung nicht vor
    return { A: w.A, I: w.I, h: f.h };
}

//------------------------------------------------------------------------------------------------
// Maße für die Ausgabe, passend dazu die Formelzeichen
export function voute_masse(f: TQuerschnittsform): number[] {
    //--------------------------------------------------------------------------------------------
    if (f.art === QS_RECHTECK) return [f.b, f.h];
    if (f.art === QS_I) return [f.h, f.b, f.tw, f.tf, f.r];
    if (f.art === QS_ROHR) return [f.h, f.t];
    return [f.h];
}

export function voute_zeichen(v: TVoute): string {
    if (v.a.art === QS_RECHTECK) return 'b/h';
    if (v.a.art === QS_I) return 'h/b/tw/tf/r';
    if (v.a.art === QS_ROHR) return 'D/t';
    return 'D';
}

//------------------------------------------------------------------------------------------------
// größte Änderung eines Maßes, bezogen auf seinen kleineren Wert
export function voute_steigung(v: TVoute): number {
    //--------------------------------------------------------------------------------------------
    let groesste = 0.0;
    const masse_a = voute_masse(v.a);                   // nur die Maße, die zur Querschnittsart gehören
    const masse_e = voute_masse(v.e);
    for (let i = 0; i < masse_a.length; i++) {
        const kleiner = Math.min(masse_a[i], masse_e[i]);
        if (kleiner > 0.0) groesste = Math.max(groesste, Math.abs(masse_e[i] - masse_a[i]) / kleiner);
    }
    return groesste;
}

//------------------------------------------------------------------------------------------------
// Ab dieser Neigung eines Randes gegen die Stabachse [°] weist das Spannungsbild auf die größere Hauptspannung am Rand hin
export const STEILE_VOUTE = 10.0;

//------------------------------------------------------------------------------------------------
// Neigung eines Randes gegen die Stabachse [°], a und e = Abstand des Randes von der Achse am Anfang und Ende, l = Länge
export function rand_neigung(a: number, e: number, l: number): number {
    //--------------------------------------------------------------------------------------------
    if (l <= 0.0) return 0.0;
    return Math.atan(Math.abs(e - a) / l) * 180.0 / Math.PI;
}

//------------------------------------------------------------------------------------------------
// Rechnen mit Polynomen: Beiwerte der x^k
function mal(p: number[], q: number[]): number[] {
    //--------------------------------------------------------------------------------------------
    const erg: number[] = new Array(p.length + q.length - 1).fill(0.0);
    for (let i = 0; i < p.length; i++) {
        for (let k = 0; k < q.length; k++) erg[i + k] += p[i] * q[k];
    }
    return erg;
}

// p + faktor · q
function plus(p: number[], q: number[], faktor: number): number[] {
    const erg: number[] = new Array(Math.max(p.length, q.length)).fill(0.0);
    for (let i = 0; i < p.length; i++) erg[i] += p[i];
    for (let i = 0; i < q.length; i++) erg[i] += faktor * q[i];
    return erg;
}

//------------------------------------------------------------------------------------------------
// Beiwerte der x^k von A(x) und I(x), L = Stablänge
export function voute_polynome(v: TVoute, L: number): { A: number[], I: number[] } {
    //--------------------------------------------------------------------------------------------
    const linear = (a: number, e: number) => [a, (e - a) / L];
    const h = linear(v.a.h, v.e.h);

    if (v.a.art === QS_RECHTECK) {
        const b = linear(v.a.b, v.e.b);
        const A = mal(b, h);
        return { A: A, I: mal(mal(A, h), h).map((wert) => wert / 12.0) };
    }

    if (v.a.art === QS_I) {
        // zwei Flansche und Steg, dazu die vier Ausrundungen (A_r ∼ r², I_r ∼ r⁴, siehe form_werte)
        const b = linear(v.a.b, v.e.b);
        const tw = linear(v.a.tw, v.e.tw);
        const tf = linear(v.a.tf, v.e.tf);
        const r = linear(v.a.r, v.e.r);
        const h_steg = plus(h, tf, -2.0);
        const flansche = mal(b, tf).map((wert) => 2.0 * wert);
        const abstand = plus(h, tf, -1.0).map((wert) => wert / 2.0);            // Flanschmitte bis Schwerachse
        const steg = mal(tw, h_steg);
        let A = plus(flansche, steg, 1.0);
        let I = plus(mal(flansche, mal(tf, tf)), mal(steg, mal(h_steg, h_steg)), 1.0).map((wert) => wert / 12.0);
        I = plus(I, mal(flansche, mal(abstand, abstand)), 1.0);

        const e = (10.0 - 3.0 * Math.PI) / (12.0 - 3.0 * Math.PI);
        const r2 = mal(r, r);
        const A_r = r2.map((wert) => (1.0 - Math.PI / 4.0) * wert);
        const I_r = mal(r2, r2).map((wert) => (1.0 / 3.0 - Math.PI / 16.0 - 1.0 / (9.0 * (4.0 - Math.PI))) * wert);
        const abstand_r = plus(h_steg.map((wert) => wert / 2.0), r, -e);
        A = plus(A, A_r, 4.0);
        I = plus(I, plus(I_r, mal(A_r, mal(abstand_r, abstand_r)), 1.0), 4.0);
        return { A: A, I: I };
    }

    if (v.a.art === QS_ROHR) {
        // D² − d² = 2t·(D + d), damit sich beim dünnen Rohr keine großen Zahlen aufheben
        const t = linear(v.a.t, v.e.t);
        const d = plus(h, t, -2.0);
        const A = mal(t, plus(h, d, 1.0)).map((wert) => Math.PI / 2.0 * wert);
        return { A: A, I: mal(A, plus(mal(h, h), mal(d, d), 1.0)).map((wert) => wert / 16.0) };
    }

    const A = mal(h, h).map((wert) => Math.PI / 4.0 * wert);                    // Vollkreis
    return { A: A, I: mal(A, mal(h, h)).map((wert) => wert / 16.0) };
}
