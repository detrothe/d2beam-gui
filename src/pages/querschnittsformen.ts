// Querschnittsarten mit wenigen Maßen: I-Querschnitt aus Blechen (doppeltsymmetrisch), Rohr und Vollkreis.
// Daraus A, I_y, Schwerpunkt, Schubfaktor, wirksame Dicke und die Zeilen (b, z̄) für τ und Zeichnung. Alle Maße in cm.
// Ausrundungen gibt es nicht, bei Walzprofilen sind A und I darum etwas kleiner als in der Profiltabelle.

import { h0_querschnitt, h0_zeilen, type TH0Querschnitt } from './kriechen_ec2';
import { schubfaktor_polygon } from './schichtquerschnitt';

export const QS_I = 6;
export const QS_ROHR = 7;
export const QS_KREIS = 8;

export interface TQuerschnittsform {
    art: number;                // QS_I, QS_ROHR oder QS_KREIS
    h: number;                  // Höhe bzw. Außendurchmesser
    b: number;                  // Flanschbreite (nur I)
    tw: number;                 // Stegdicke (nur I)
    tf: number;                 // Flanschdicke (nur I)
    t: number;                  // Wanddicke (nur Rohr)
}

export interface TFormZeile { b: number; z: number }

//------------------------------------------------------------------------------------------------
export function ist_querschnittsform(art: number): boolean {
    //--------------------------------------------------------------------------------------------
    return art === QS_I || art === QS_ROHR || art === QS_KREIS;
}

//------------------------------------------------------------------------------------------------
// Maße aus einem Querschnitt der Querschnittsliste. Beim I-Querschnitt stehen die Dicken in den Feldern des TQ
export function form_aus_querschnitt(q: { definedQuerschnitt: number, height: number, width: number, stegbreite_oben: number, flanschhoehe: number, wanddicke: number }): TQuerschnittsform {
    //--------------------------------------------------------------------------------------------
    return { art: q.definedQuerschnitt, h: q.height, b: q.width, tw: q.stegbreite_oben, tf: q.flanschhoehe, t: q.wanddicke };
}

//------------------------------------------------------------------------------------------------
// true, wenn alle Maße da sind und zusammenpassen
export function form_ok(f: TQuerschnittsform): boolean {
    //--------------------------------------------------------------------------------------------
    if (!(f.h > 0.0)) return false;
    if (f.art === QS_I) return f.b > 0.0 && f.tw > 0.0 && f.tf > 0.0 && f.tw <= f.b && 2.0 * f.tf < f.h;
    if (f.art === QS_ROHR) return f.t > 0.0 && 2.0 * f.t < f.h;
    return f.art === QS_KREIS;
}

//------------------------------------------------------------------------------------------------
// A [cm²] und I [cm⁴], Schwerpunkt immer in halber Höhe; null, wenn die Maße nicht passen
export function form_werte(f: TQuerschnittsform): { A: number, I: number, zs: number } | null {
    //--------------------------------------------------------------------------------------------
    if (!form_ok(f)) return null;
    const zs = f.h / 2.0;
    if (f.art === QS_I) {
        // äußeres Rechteck minus die beiden Kammern neben dem Steg
        const b_i = f.b - f.tw;
        const h_i = f.h - 2.0 * f.tf;
        return { A: f.b * f.h - b_i * h_i, I: (f.b * f.h ** 3 - b_i * h_i ** 3) / 12.0, zs };
    }
    let d = 0.0;                                        // Innendurchmesser
    if (f.art === QS_ROHR) d = f.h - 2.0 * f.t;
    return { A: Math.PI / 4.0 * (f.h ** 2 - d ** 2), I: Math.PI / 64.0 * (f.h ** 4 - d ** 4), zs };
}

//------------------------------------------------------------------------------------------------
// Zeilen des I-Querschnitts von oben nach unten
function i_zeilen(f: TQuerschnittsform): TFormZeile[] {
    //--------------------------------------------------------------------------------------------
    return [{ b: f.b, z: 0.0 }, { b: f.b, z: f.tf }, { b: f.tw, z: f.tf }, { b: f.tw, z: f.h - f.tf }, { b: f.b, z: f.h - f.tf }, { b: f.b, z: f.h }];
}

//------------------------------------------------------------------------------------------------
// Schubfaktor κ_s = A_s/A. I: Formänderungsarbeit wie beim Polygon. Rohr und Vollkreis: Cowper (1966) mit der Querdehnzahl ν,
// weil die Schubspannung dort dem Rand folgt und nicht gleichmäßig über die Breite verteilt ist
export function form_schubfaktor(f: TQuerschnittsform, nue: number): number {
    //--------------------------------------------------------------------------------------------
    if (!form_ok(f)) return 0.0;
    if (f.art === QS_I) return schubfaktor_polygon(i_zeilen(f));
    let m = 0.0;                                        // Innen- durch Außendurchmesser
    if (f.art === QS_ROHR) m = (f.h - 2.0 * f.t) / f.h;
    const p = (1.0 + m * m) ** 2;
    return 6.0 * (1.0 + nue) * p / ((7.0 + 6.0 * nue) * p + (20.0 + 12.0 * nue) * m * m);
}

//------------------------------------------------------------------------------------------------
// wirksame Dicke 2 A / u in mm, der ganze äußere Umfang trocknet aus; 0 = Maße fehlen
export function form_h0(f: TQuerschnittsform): number {
    //--------------------------------------------------------------------------------------------
    const w = form_werte(f);
    if (w === null) return 0.0;
    if (f.art === QS_I) return h0_zeilen(i_zeilen(f));
    return 2.0 * w.A / (Math.PI * f.h) * 10.0;
}

//------------------------------------------------------------------------------------------------
// wirksame Dicke in mm für alle Querschnittsarten, 0 = nicht bekannt
export function h0_aller_arten(q: TH0Querschnitt & { wanddicke: number }): number {
    //--------------------------------------------------------------------------------------------
    if (ist_querschnittsform(q.definedQuerschnitt)) return form_h0(form_aus_querschnitt(q));
    return h0_querschnitt(q);
}

//------------------------------------------------------------------------------------------------
// Breite des Materials in Zeilen von oben nach unten (beim Rohr beide Wände zusammen) und äußerer Umriss.
// Kreise werden durch Trapeze angenähert, Unterteilung gleichmäßig im Winkel, beim Rohr auch an den Rändern des Hohlraums
export function form_zeilen(f: TQuerschnittsform): { material: TFormZeile[], umriss: TFormZeile[] } {
    //--------------------------------------------------------------------------------------------
    if (f.art === QS_I) {
        const zeilen = i_zeilen(f);
        return { material: zeilen, umriss: zeilen };
    }
    const n = 48;
    const R = f.h / 2.0;
    let r = 0.0;
    if (f.art === QS_ROHR) r = R - f.t;
    const sehne = (radius: number, abstand: number) => 2.0 * Math.sqrt(Math.max(0.0, radius * radius - abstand * abstand));
    const hoehen: number[] = [];                        // Abstand vom Mittelpunkt, nach unten positiv
    for (let i = 0; i <= n; i++) {
        hoehen.push(-R * Math.cos(Math.PI * i / n));
        if (r > 0.0) hoehen.push(-r * Math.cos(Math.PI * i / n));
    }
    hoehen.sort((a, b) => a - b);
    const material: TFormZeile[] = [];
    const umriss: TFormZeile[] = [];
    for (let i = 0; i < hoehen.length; i++) {
        if (i > 0 && hoehen[i] - hoehen[i - 1] < 1.0e-9 * R) continue;
        const aussen = sehne(R, hoehen[i]);
        umriss.push({ b: aussen, z: R + hoehen[i] });
        material.push({ b: aussen - sehne(r, hoehen[i]), z: R + hoehen[i] });
    }
    return { material, umriss };
}
