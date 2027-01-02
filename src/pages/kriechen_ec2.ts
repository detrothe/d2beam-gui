// Kriechen und Schwinden nach EN 1992-1-1, Anhang B (Bauzustände Stufe 6b, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Zeiten in Tagen als Betonalter, h0 in mm, fck in N/mm². Kriechzahl auf den Tangentenmodul E_c = 1,05 E_cm bezogen
// (EC 2, 3.1.4); im Programm wird mit dem eingegebenen E-Modul (= E_cm) gerechnet, deshalb φ/1,05.
// Temperatureinfluss (B.10) nicht berücksichtigt (T = 20 °C).
//
// Keine Importe aus cad: wird auch vom Querschnittsdialog verwendet.

export type Zementklasse = 'S' | 'N' | 'R';

//------------------------------------------------------------------------------------------------
export class TBeton {
    //--------------------------------------------------------------------------------------------
    kriechen = false;
    schwinden = false;
    fck = 30.0;                    // N/mm²
    zement: Zementklasse = 'N';
    RH = 50.0;                     // relative Luftfeuchte in %
    h0 = 0.0;                      // wirksame Dicke 2 A / u in mm, 0 = aus dem Querschnitt (h0_querschnitt)
    alter_einbau = 28.0;           // Betonalter beim Einbau (Belastungsbeginn) in Tagen
    ts = 3.0;                      // Betonalter am Ende der Nachbehandlung (Beginn des Trocknungsschwindens)
    schwinden_vor_einbau = false;  // Schwinden, das vor dem Einbau aufgetreten ist, beim Einbau ansetzen
    e_t = false;                   // E-Modul abhängig vom Betonalter (EC 2, 3.1.2 und (3.5))
    nichtlinear = false;           // nichtlineares Kriechen über 0,45 f_ck(t0), EC 2, 3.1.4 (4), Gl. (3.7)
}

export const festigkeitsklassen: [string, number][] = [
    ['C12/15', 12], ['C16/20', 16], ['C20/25', 20], ['C25/30', 25], ['C30/37', 30], ['C35/45', 35], ['C40/50', 40],
    ['C45/55', 45], ['C50/60', 50], ['C55/67', 55], ['C60/75', 60], ['C70/85', 70], ['C80/95', 80], ['C90/105', 90],
    ['C100/115', 100]
];

//------------------------------------------------------------------------------------------------
export function beton_aktiv(b: TBeton | null | undefined): boolean {
    //--------------------------------------------------------------------------------------------
    return !!b && (b.kriechen || b.schwinden);
}

//------------------------------------------------------------------------------------------------
export function beton_aus_datei(d: any): TBeton | null {
    //--------------------------------------------------------------------------------------------
    if (!d || typeof d !== 'object') return null;
    const b = new TBeton();
    Object.assign(b, d);
    b.kriechen = b.kriechen === true;
    b.schwinden = b.schwinden === true;
    b.schwinden_vor_einbau = b.schwinden_vor_einbau === true;
    b.e_t = b.e_t === true;
    b.nichtlinear = b.nichtlinear === true;
    if (b.zement !== 'S' && b.zement !== 'R') b.zement = 'N';
    for (const k of ['fck', 'RH', 'h0', 'alter_einbau', 'ts'] as const) {
        const v = Number(b[k]);
        b[k] = Number.isFinite(v) ? v : (new TBeton())[k];
    }
    return b;
}

//------------------------------------------------------------------------------------------------
function h0_rechteck(b_cm: number, h_cm: number): number {
    //--------------------------------------------------------------------------------------------
    // wirksame Dicke 2 A / u in mm für den Rechteckquerschnitt (allseits trocknend)
    if (b_cm <= 0.0 || h_cm <= 0.0) return 0.0;
    return 2.0 * b_cm * h_cm / (2.0 * (b_cm + h_cm)) * 10.0;
}

//------------------------------------------------------------------------------------------------
export function h0_zeilen(zeilen: { b: number; z: number }[]): number {
    //--------------------------------------------------------------------------------------------
    // wirksame Dicke 2 A / u in mm für einen symmetrischen Querschnitt aus Zeilen (Breite b, Höhe z ab Oberkante, in cm),
    // dazwischen Breite linear. Der ganze äußere Umfang trocknet aus: Ober- und Unterkante, je Abschnitt zwei
    // Seitenflächen; bei einem Sprung der Breite (gleiches z) ist die Seitenfläche die halbe Differenz der Breiten.
    if (zeilen.length < 2) return 0.0;
    let A = 0.0;
    let u = zeilen[0].b + zeilen[zeilen.length - 1].b;
    for (let i = 1; i < zeilen.length; i++) {
        const dz = zeilen[i].z - zeilen[i - 1].z;
        const db_halb = (zeilen[i].b - zeilen[i - 1].b) / 2.0;
        A += dz * (zeilen[i].b + zeilen[i - 1].b) / 2.0;
        u += 2.0 * Math.hypot(dz, db_halb);
    }
    if (!(A > 0.0) || !(u > 0.0)) return 0.0;
    return 2.0 * A / u * 10.0;
}

//------------------------------------------------------------------------------------------------
export interface TH0Querschnitt {
    //--------------------------------------------------------------------------------------------
    definedQuerschnitt: number;         // 1 Rechteck, 2 Querschnittswerte, 3 Profil, 4 TQ, 5 Polygon; 6 bis 8 siehe querschnittsformen.ts
    width: number; height: number;      // alle Maße in cm
    flanschbreite: number; flanschhoehe: number; stegbreite_oben: number; stegbreite_unten: number; steghoehe: number;
    polygon: { b: number; z: number }[];
}

//------------------------------------------------------------------------------------------------
export function h0_querschnitt(q: TH0Querschnitt): number {
    //--------------------------------------------------------------------------------------------
    // wirksame Dicke 2 A / u in mm aus der Geometrie des Querschnitts, 0 = nicht bekannt
    if (q.definedQuerschnitt === 4) {
        const masse = [q.flanschbreite, q.flanschhoehe, q.stegbreite_oben, q.stegbreite_unten, q.steghoehe];
        for (const mass of masse) {
            if (!(mass > 0.0)) return 0.0;
        }
        const h = q.flanschhoehe + q.steghoehe;
        return h0_zeilen([{ b: q.flanschbreite, z: 0.0 }, { b: q.flanschbreite, z: q.flanschhoehe },
        { b: q.stegbreite_oben, z: q.flanschhoehe }, { b: q.stegbreite_unten, z: h }]);
    }
    if (q.definedQuerschnitt === 5) return h0_zeilen(q.polygon);
    return h0_rechteck(q.width, q.height);
}

//------------------------------------------------------------------------------------------------
export function kriechzahl(t: number, t0: number, b: TBeton, h0: number): number {
    //--------------------------------------------------------------------------------------------
    // φ(t, t0) nach (B.1) bis (B.9), t und t0 als Betonalter in Tagen
    if (t <= t0) return 0.0;
    const fcm = b.fck + 8.0;
    const a1 = (35.0 / fcm) ** 0.7, a2 = (35.0 / fcm) ** 0.2, a3 = (35.0 / fcm) ** 0.5;
    const h3 = Math.cbrt(h0);
    const phiRH = fcm <= 35.0 ? 1.0 + (1.0 - b.RH / 100.0) / (0.1 * h3)
        : (1.0 + (1.0 - b.RH / 100.0) / (0.1 * h3) * a1) * a2;
    const bf = 16.8 / Math.sqrt(fcm);
    const al = b.zement === 'S' ? -1 : b.zement === 'R' ? 1 : 0;
    const t0a = Math.max(0.5, t0 * (9.0 / (2.0 + t0 ** 1.2) + 1.0) ** al);
    const bt0 = 1.0 / (0.1 + t0a ** 0.2);
    const bH = fcm <= 35.0 ? Math.min(1.5 * (1.0 + (0.012 * b.RH) ** 18) * h0 + 250.0, 1500.0)
        : Math.min(1.5 * (1.0 + (0.012 * b.RH) ** 18) * h0 + 250.0 * a3, 1500.0 * a3);
    const bc = Number.isFinite(t) ? ((t - t0) / (bH + t - t0)) ** 0.3 : 1.0;     // t = ∞: β_c = 1
    return phiRH * bf * bt0 * bc;
}

//------------------------------------------------------------------------------------------------
function kh(h0: number): number {
    //--------------------------------------------------------------------------------------------
    const p: [number, number][] = [[100, 1.0], [200, 0.85], [300, 0.75], [500, 0.70]];
    if (h0 <= 100) return 1.0;
    if (h0 >= 500) return 0.70;
    for (let i = 0; i < 3; i++) {
        if (h0 <= p[i + 1][0]) return p[i][1] + (p[i + 1][1] - p[i][1]) * (h0 - p[i][0]) / (p[i + 1][0] - p[i][0]);
    }
    return 0.70;
}

//------------------------------------------------------------------------------------------------
export function schwindmass(t: number, b: TBeton, h0: number): number {
    //--------------------------------------------------------------------------------------------
    // ε_cs(t) = ε_cd(t) + ε_ca(t) nach 3.1.4 und (B.11), (B.12); negativ (Verkürzung); t = Betonalter in Tagen
    if (t <= 0.0) return 0.0;
    const fcm = b.fck + 8.0;
    const ads1 = b.zement === 'S' ? 3 : b.zement === 'R' ? 6 : 4;
    const ads2 = b.zement === 'S' ? 0.13 : b.zement === 'R' ? 0.11 : 0.12;
    const bRH = 1.55 * (1.0 - (b.RH / 100.0) ** 3);
    const ecd0 = 0.85 * ((220.0 + 110.0 * ads1) * Math.exp(-ads2 * fcm / 10.0)) * 1e-6 * bRH;
    const dt = t - b.ts;
    const bds = !Number.isFinite(dt) ? 1.0 : dt > 0.0 ? dt / (dt + 0.04 * Math.sqrt(h0 ** 3)) : 0.0;     // t = ∞: β_ds = 1
    const ecd = bds * kh(h0) * ecd0;
    const eca = (1.0 - Math.exp(-0.2 * Math.sqrt(t))) * 2.5 * (b.fck - 10.0) * 1e-6;
    return -(ecd + Math.max(eca, 0.0));
}

//------------------------------------------------------------------------------------------------
export function e_faktor(t: number, b: TBeton): number {
    //--------------------------------------------------------------------------------------------
    // E_cm(t) / E_cm = (f_cm(t) / f_cm)^0,3 mit f_cm(t) = β_cc(t) f_cm, β_cc = exp(s (1 - √(28/t))) (EC 2, 3.1.2)
    if (!b.e_t) return 1.0;
    return beta_cc(t, b) ** 0.3;
}

//------------------------------------------------------------------------------------------------
// β_cc(t) nach (3.2): Entwicklung der Betonfestigkeit mit dem Alter t [Tage]
function beta_cc(t: number, b: TBeton): number {
    const s = b.zement === 'S' ? 0.38 : b.zement === 'R' ? 0.20 : 0.25;
    return Math.exp(s * (1.0 - Math.sqrt(28.0 / Math.max(t, 0.5))));
}

//------------------------------------------------------------------------------------------------
// f_cm(t) / f_cm = β_cc(t) und f_ctm(t) / f_ctm = β_cc(t)^α mit α = 1 bis 28 Tage, danach 2/3 (EC 2, (3.1) und (3.4)); ohne das
// Häkchen „vom Alter abhängig“ 1. Nur für den Schichtenstab mit Rissen
export function festigkeit_faktoren(t: number, b: TBeton): { f_druck: number; f_zug: number } {
    if (!b.e_t) return { f_druck: 1.0, f_zug: 1.0 };
    const beta = beta_cc(t, b);
    if (t < 28.0) return { f_druck: beta, f_zug: beta };
    return { f_druck: beta, f_zug: beta ** (2.0 / 3.0) };
}

//------------------------------------------------------------------------------------------------
// f_ck(t) [N/mm²] nach 3.1.2 (5): f_cm(t) - 8 bis zum Alter von 28 Tagen, danach f_ck
export function fck_alter(t: number, b: TBeton): number {
    if (t >= 28.0) return b.fck;
    return Math.max(0.0, beta_cc(t, b) * (b.fck + 8.0) - 8.0);
}

//------------------------------------------------------------------------------------------------
// Grenze des linearen Kriechens nach 3.1.4 (4): Betondruckspannung im Alter t0 höchstens 0,45 f_ck(t0)
const K_SIGMA_LINEAR = 0.45;

// Spannungs-Festigkeitsverhältnis k_σ höchstens 1: darüber wäre die Druckfestigkeit überschritten
export const K_SIGMA_MAX = 1.0;

//------------------------------------------------------------------------------------------------
// φ_nl / φ nach Gl. (3.7) für das Spannungs-Festigkeitsverhältnis k_σ = σ_c / f_ck(t0)
export function faktor_nichtlinear(k_sigma: number): number {
    if (k_sigma <= K_SIGMA_LINEAR) return 1.0;
    return Math.exp(1.5 * (Math.min(k_sigma, K_SIGMA_MAX) - K_SIGMA_LINEAR));
}

//------------------------------------------------------------------------------------------------
// Festigkeit [N/mm²], auf die ein Spannungszuwachs im Alter tau bezogen wird; mindestens 1 N/mm², denn bei sehr jungem Beton
// ergibt 3.1.2 (5) null
export function fck_bezug(tau: number, b: TBeton): number {
    return Math.max(1.0, fck_alter(tau, b));
}

export interface TKriechspannung {
    sigma: number;                  // größte Betondruckspannung [N/mm²], positiv
    grenze: number;                 // 0,45 f_ck(t0) [N/mm²]
    alter: number;                  // Betonalter t0 [Tage]
}

// sigma = Betondruckspannung [N/mm²], positiv; liefert bisher, wenn die Grenze eingehalten ist oder dort weiter überschritten war
export function kriechspannung_pruefen(sigma: number, alter: number, b: TBeton, bisher: TKriechspannung | null): TKriechspannung | null {
    const grenze = K_SIGMA_LINEAR * fck_alter(alter, b);
    if (sigma <= grenze * (1.0 + 1.0e-6) + 1.0e-9) return bisher;
    if (bisher && sigma * bisher.grenze <= bisher.sigma * grenze) return bisher;
    return { sigma: sigma, grenze: grenze, alter: alter };
}
