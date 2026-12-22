// Grenzen der Spannstahlspannung nach EN 1992-1-1 mit den empfohlenen Werten (Nationale Anhänge weichen zum Teil ab):
//   beim Spannen       5.10.2.1(1)  σ_p0 ≤ min(0,80 f_pk; 0,90 f_p0,1k)
//   nach dem Spannen   5.10.3(2)    σ_p  ≤ min(0,75 f_pk; 0,85 f_p0,1k)
//   Gebrauch           7.2(5)       σ_p  ≤ 0,75 f_pk, charakteristische (seltene) Kombination
//
// Verglichen wird: beim Spannen das eingegebene σ_p0 bei sofortigem Verbund (Spannbett); ohne Verbund gilt σ_p0 erst
// nach dem Verankern, die Spannung an der Presse kennt d2beam nicht. Welche Kombination die charakteristische ist, weiß
// d2beam nicht, darum steht der Vergleich unter jeder Kombination (Entscheidung des Nutzers 22.12.2026).
// Reine Rechnung ohne DOM.

import { aktive_norm, type TStahlSorte } from './normen';
import { EIGENE_WERTE, type TBewehrungssatz } from './schichtquerschnitt';

// Beiwerte der EN 1992-1-1; wenn sich die Norm ändert, nur hier anpassen
const K_SPANNEN_FPK = 0.80, K_SPANNEN_FP01K = 0.90;
const K_NACH_FPK = 0.75, K_NACH_FP01K = 0.85;
const K_GEBRAUCH_FPK = 0.75;

export interface TSpannGrenzen { spannen: number; nach_spannen: number; gebrauch: number }   // [N/mm²]

export type TSpannZustand = 'spannen' | 'nach_spannen' | 'gebrauch';
export interface TSpannNachweis {
    zustand: TSpannZustand;
    sigma: number;          // größte Spannung [N/mm²]
    s: number;              // Stelle (Lauflänge) [m]
    grenze: number;         // [N/mm²]
    ausnutzung: number;
    eingehalten: boolean;
}

export function spann_grenzen(stahl: TStahlSorte): TSpannGrenzen {
    const fp01k = stahl.fyk;
    const fpk = stahl.fyk * stahl.k;
    return {
        spannen: Math.min(K_SPANNEN_FPK * fpk, K_SPANNEN_FP01K * fp01k),
        nach_spannen: Math.min(K_NACH_FPK * fpk, K_NACH_FP01K * fp01k),
        gebrauch: K_GEBRAUCH_FPK * fpk,
    };
}

// Grenzen eines Spannstahlsatzes; null, wenn die Festigkeiten fehlen (Sorte „frei“) oder der Stahl nicht nach EN ist
export function spann_grenzen_satz(satz: TBewehrungssatz | undefined): TSpannGrenzen | null {
    if (!satz || !satz.stahl_nl) return null;
    let norm = satz.norm;
    if (satz.sorte === EIGENE_WERTE) norm = aktive_norm().id;
    if (norm === 'US') return null;
    return spann_grenzen(satz.stahl_nl);
}

// Toleranz wie die Rundung der Ausgabe auf zwei Stellen: genau die Grenze ist eingehalten
export function spann_grenze_eingehalten(sigma: number, grenze: number): boolean {
    return sigma <= grenze + 0.005;
}

function nachweis(zustand: TSpannZustand, stelle: { sigma: number; s: number }, grenze: number): TSpannNachweis {
    return {
        zustand, sigma: stelle.sigma, s: stelle.s, grenze, ausnutzung: stelle.sigma / grenze,
        eingehalten: spann_grenze_eingehalten(stelle.sigma, grenze),
    };
}

// Nachweise für ein Spannglied aus dem Verlauf von σ_p0 (s0) und σ_p (sp) über die Lauflänge s.
// ergebnis: 'lastfall' (linear, Th. I. O.), 'kombination' (überlagert aus Lastfällen) oder 'kombination_direkt'
// (Th. II. O. und nichtlinear: es gibt keine Lastfälle, die Kombination kann auch der Zustand nach dem Spannen sein)
export function spann_nachweise(zeilen: { s: number; s0: number; sp: number }[], ohne_verbund: boolean, grenzen: TSpannGrenzen,
    ergebnis: 'lastfall' | 'kombination' | 'kombination_direkt'): TSpannNachweis[] {
    const max_s0 = { sigma: 0, s: 0 };
    const max_sp = { sigma: 0, s: 0 };
    for (const z of zeilen) {
        if (z.s0 > max_s0.sigma + 0.005) {
            max_s0.sigma = z.s0;
            max_s0.s = z.s;
        }
        if (z.sp > max_sp.sigma + 0.005) {
            max_sp.sigma = z.sp;
            max_sp.s = z.s;
        }
    }
    const erg: TSpannNachweis[] = [];
    if (max_s0.sigma === 0) return erg;            // hier nicht vorgespannt (nur Δσ_p aus Lasten)
    if (ergebnis === 'lastfall' && !ohne_verbund) erg.push(nachweis('spannen', max_s0, grenzen.spannen));
    if (ergebnis !== 'kombination') erg.push(nachweis('nach_spannen', max_sp, grenzen.nach_spannen));
    if (ergebnis !== 'lastfall') erg.push(nachweis('gebrauch', max_sp, grenzen.gebrauch));
    return erg;
}
