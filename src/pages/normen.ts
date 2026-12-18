// Länderspezifische Bezeichnungen und Werte für Beton und Betonstahl (Schichtenstab)
//
// Die Norm wird unabhängig von der Sprache gewählt (Tab Querschnitte, gespeichert in der Eingabedatei). Bei einer neuen
// Eingabe ist sie aus der Sprache vorbelegt. Eine gewählte Klasse bzw. Sorte kopiert ihre Werte in den Querschnitt bzw.
// den Bewehrungssatz; die Datei ist damit unabhängig vom Katalog und ein späterer Wechsel der Norm ändert nichts an
// vorhandenen Eingaben.
//
// Werte: Beton nach EN 1992-1-1, Tab. 3.1 (f_cm = f_ck + 8, f_ctm, E_cm = 22000 (f_cm/10)^0,3, ε_c1, ε_cu1),
// ACI 318M-19: E_c = 4700 √f'c. Stahl nach DIN 488, BS 4449, NF A 35-080, NTC 2018, UNE 36068, ASTM A615.
// α_cc, γ_c, γ_s: national festgelegte Parameter, erst für die Bemessung (später).

import { getLocale } from './localization';

export interface TBetonKlasse {
    name: string;
    fck: number; fcm: number; fctm: number;   // [MN/m²]
    Ecm: number;                               // [MN/m²]
    eps_c1: number; eps_cu1: number;           // [‰], Druck positiv
}

export interface TStahlSorte {
    name: string;
    fyk: number;            // [MN/m²]
    k: number;              // (f_t / f_y)_k
    eps_uk: number;         // [‰]
    Es: number;             // [MN/m²]
}

export interface TNorm {
    id: string;
    name: string;           // Anzeige, nicht übersetzt (Normbezeichnung)
    beton: TBetonKlasse[];
    stahl: TStahlSorte[];
    spannstahl: TStahlSorte[];   // fyk = f_p0,1k, k = f_pk / f_p0,1k (EN 1992-1-1, 3.3.6, Bild 3.10)
    beton_default: string;
    stahl_default: string;
    spannstahl_default: string;
    alpha_cc: number; gamma_c: number; gamma_s: number;
}

//------------------------------------------------------------------------------------------------
function ec2_beton(name: string, fck: number, Ecm?: number): TBetonKlasse {
    // EN 1992-1-1, Tab. 3.1; E_cm gerundet wie in der Tabelle, wenn nicht angegeben aus der Formel
    const fcm = fck + 8;
    const fctm = fck <= 50 ? 0.30 * Math.pow(fck, 2 / 3) : 2.12 * Math.log(1 + fcm / 10);
    const E = Ecm ?? Math.round(22000 * Math.pow(fcm / 10, 0.3) / 100) * 100;
    const eps_c1 = Math.min(2.8, 0.7 * Math.pow(fcm, 0.31));
    const eps_cu1 = fck < 50 ? 3.5 : 2.8 + 27 * Math.pow((98 - fcm) / 100, 4);
    const r = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
    return { name, fck, fcm, fctm: r(fctm, 2), Ecm: E, eps_c1: r(eps_c1, 2), eps_cu1: r(eps_cu1, 2) };
}

const EC2_KLASSEN: [number, number, number][] = [   // f_ck, f_ck,cube, E_cm nach Tab. 3.1
    [12, 15, 27000], [16, 20, 29000], [20, 25, 30000], [25, 30, 31000], [30, 37, 33000], [35, 45, 34000],
    [40, 50, 35000], [45, 55, 36000], [50, 60, 37000], [55, 67, 38000], [60, 75, 39000], [70, 85, 41000],
    [80, 95, 42000], [90, 105, 44000],
];
const ec2_klassen = (zusatz: [number, number][] = []) =>
    [...EC2_KLASSEN.map(([fck, cube, E]) => ec2_beton(`C${fck}/${cube}`, fck, E)),
     ...zusatz.map(([fck, cube]) => ec2_beton(`C${fck}/${cube}`, fck))].sort((a, b) => a.fck - b.fck);

const stahl = (name: string, fyk: number, k: number, eps_uk: number): TStahlSorte => ({ name, fyk, k, eps_uk, Es: 200000 });

// Spannstahl: f_p0,1k und f_pk, ε_uk = 35 ‰ (EN 1992-1-1, 3.3.6(7)), E_p Litzen 195 000, Drähte 205 000 MN/m².
// Deutschland: Bezeichnungen und f_p0,1k der allgemeinen bauaufsichtlichen Zulassungen (St 1570/1770: 1500,
// St 1660/1860: 1600); EN 10138 (Y…): f_p0,1k ≈ 0,88 f_pk; ASTM A416 Grade 270: f_py = 0,9 f_pu. Vorläufig, beim
// Einbau der Bemessung gegen die Normen prüfen.
const spann = (name: string, fp01k: number, fpk: number, Ep: number): TStahlSorte => ({ name, fyk: fp01k, k: fpk / fp01k, eps_uk: 35, Es: Ep });
const SPANN_EN = [spann('Y1770S7', 1560, 1770, 195000), spann('Y1860S7', 1640, 1860, 195000), spann('Y1570C', 1380, 1570, 205000), spann('Y1770C', 1560, 1770, 205000)];

export const NORMEN: TNorm[] = [
    {
        id: 'DE', name: 'EN 1992-1-1 + NA Deutschland, DIN 488',
        beton: ec2_klassen(), stahl: [stahl('B500A', 500, 1.05, 25), stahl('B500B', 500, 1.08, 50)],
        spannstahl: [spann('St 1570/1770 Litze', 1500, 1770, 195000), spann('St 1660/1860 Litze', 1600, 1860, 195000),
            spann('St 1470/1670 Draht', 1420, 1670, 205000), spann('St 1570/1770 Draht', 1500, 1770, 205000)],
        beton_default: 'C30/37', stahl_default: 'B500B', spannstahl_default: 'St 1660/1860 Litze', alpha_cc: 0.85, gamma_c: 1.5, gamma_s: 1.15,
    },
    {
        id: 'UK', name: 'EN 1992-1-1 + UK NA, BS 4449',
        beton: ec2_klassen([[28, 35], [32, 40]]),
        stahl: [stahl('B500A', 500, 1.05, 25), stahl('B500B', 500, 1.08, 50), stahl('B500C', 500, 1.15, 75)],
        spannstahl: SPANN_EN, spannstahl_default: 'Y1860S7',
        beton_default: 'C30/37', stahl_default: 'B500B', alpha_cc: 0.85, gamma_c: 1.5, gamma_s: 1.15,
    },
    {
        id: 'FR', name: 'EN 1992-1-1 + AN France, NF A 35-080',
        beton: ec2_klassen(),
        stahl: [stahl('B500A', 500, 1.05, 25), stahl('B500B', 500, 1.08, 50), stahl('B500C', 500, 1.15, 75)],
        spannstahl: SPANN_EN, spannstahl_default: 'Y1860S7',
        beton_default: 'C30/37', stahl_default: 'B500B', alpha_cc: 1.0, gamma_c: 1.5, gamma_s: 1.15,
    },
    {
        id: 'IT', name: 'NTC 2018 / EN 1992-1-1 + NA Italia',
        beton: ec2_klassen([[28, 35], [32, 40]]), stahl: [stahl('B450A', 450, 1.05, 25), stahl('B450C', 450, 1.15, 75)],
        spannstahl: SPANN_EN, spannstahl_default: 'Y1860S7',
        beton_default: 'C28/35', stahl_default: 'B450C', alpha_cc: 0.85, gamma_c: 1.5, gamma_s: 1.15,
    },
    {
        id: 'ES', name: 'Código Estructural 2021 (EN 1992-1-1), UNE 36068',
        beton: [20, 25, 30, 35, 40, 45, 50].map((fck) => ec2_beton(`HA-${fck}`, fck, EC2_KLASSEN.find((k) => k[0] === fck)?.[2])),
        stahl: [stahl('B 400 S', 400, 1.05, 50), stahl('B 400 SD', 400, 1.20, 90), stahl('B 500 S', 500, 1.05, 50), stahl('B 500 SD', 500, 1.15, 80)],
        spannstahl: SPANN_EN, spannstahl_default: 'Y1860S7',
        beton_default: 'HA-30', stahl_default: 'B 500 SD', alpha_cc: 1.0, gamma_c: 1.5, gamma_s: 1.15,
    },
    {
        id: 'US', name: 'ACI 318M-19, ASTM A615',
        beton: [3000, 4000, 5000, 6000].map((psi) => {
            const fck = Math.round(psi * 0.00689476 * 10) / 10;      // f'c in MPa
            const k = ec2_beton(`f'c = ${psi} psi`, fck);
            return { ...k, Ecm: Math.round(4700 * Math.sqrt(fck) / 100) * 100 };
        }),
        stahl: [stahl('Grade 60', 420, 1.48, 90), stahl('Grade 80', 550, 1.25, 70)],
        spannstahl: [spann('Grade 250 strand', 1550, 1725, 197000), spann('Grade 270 strand', 1675, 1860, 197000)],
        spannstahl_default: 'Grade 270 strand',
        beton_default: "f'c = 4000 psi", stahl_default: 'Grade 60', alpha_cc: 0.85, gamma_c: 1.0, gamma_s: 1.0,
    },
];

//------------------------------------------------------------------------------------------------
// gewählte Norm, gespeichert in der Eingabedatei (norm)
let norm_id = '';

export function norm_aus_sprache(): string {
    const l = getLocale();
    if (l.startsWith('de')) return 'DE';
    if (l.startsWith('fr')) return 'FR';
    if (l.startsWith('it')) return 'IT';
    if (l.startsWith('es')) return 'ES';
    return 'UK';
}

export function aktive_norm(): TNorm {
    return NORMEN.find((n) => n.id === (norm_id || norm_aus_sprache())) ?? NORMEN[0];
}

export function get_norm_id() { return aktive_norm().id; }
export function set_norm_id(id: string | undefined | null) { norm_id = NORMEN.some((n) => n.id === id) ? id! : ''; }

export function beton_klasse(name: string) { return aktive_norm().beton.find((k) => k.name === name); }
export function stahl_sorte(name: string) { return aktive_norm().stahl.find((s) => s.name === name); }
