// Spannglied beim Schichtenstab (Entwurf doku/entwurf/vorspannung_entwurf.md, Stufe P1: sofortiger Verbund)
//
// Ein Spannglied ist ein gespeicherter Strang: eine Gerade (Anfang, Ende global), auf der Schichtenstäbe lückenlos
// liegen, dazu der Verlauf der Spanngliedachse z̄(s) über die Lauflänge s ab dem Anfang der Geraden und ein
// Spannstahlsatz (Sorte, E_p, A_p = Summe der Lagen). Beim Rechnen bekommt jeder Stab auf der Geraden sein Stück als
// Spannstahllage mit in x veränderlicher Höhe. Die Vorspannung selbst ist eine Elementlast (Vorspannung σ_p0 im
// Lastfall) an den Stäben; sie wirkt als Vordehnung ε_p0 = σ_p0 / E_p der Lage.
//
// Verlauf: Punkte (s, z̄) mit „waagerecht“ (Hoch- oder Tiefpunkt, Tangente parallel zur Stabachse) oder frei (Anker,
// Knick). Zwischen zwei Punkten:
//   beide waagerecht: zwei Parabeln mit gemeinsamer Tangente im Wendepunkt bei s_i + w (s_i+1 − s_i), w = Anteil
//                     (0 < w < 1) am Punkt i; der Wendepunkt liegt auf der Sehne
//   einer waagerecht: eine Parabel mit dem Scheitel dort
//   keiner:           Gerade
// Reine Rechnung ohne DOM, Probe scripts/apptest/nachrechnung/spannglied.ts.

import type { TSchichtLage } from './schicht_rechnen';
import { relaxation_aus_datei } from './spannstahl_relaxation';
import { ALPHA_T_STAHL, type TBewehrungsLage, type TBewehrungssatz, type TPolygonZeile } from './schichtquerschnitt';

export interface TSpanngliedPunkt {
    s: number;              // Lauflänge ab Anfang der Geraden [m]
    z: number;              // Höhe z̄ [cm] ab Oberkante (bezug 'o') bzw. ab Unterkante (bezug 'u')
    waagerecht: boolean;    // Hoch- oder Tiefpunkt (Tangente waagerecht), sonst frei
    w: number;              // Lage des Wendepunkts zum nächsten Punkt als Anteil (nur wenn beide waagerecht)
}

export interface TSpannglied {
    name: string;
    satz: string;                           // Spannstahlsatz (Bewehrungssatz mit art 'spann')
    xa: number; za: number; xe: number; ze: number;   // Gerade des Strangs [m], global
    bezug: 'o' | 'u';
    punkte: TSpanngliedPunkt[];
    lpt_a: number; lpt_e: number;           // Übertragungslänge [m] am ersten bzw. letzten Punkt, 0 = sofort voll
    verbund?: 'sofort' | 'ohne';            // fehlt = sofortiger Verbund; 'ohne' = nur an den Enden verankert (Stufe P3)
}

export function spannglied_ohne_verbund(g: TSpannglied): boolean {
    return g.verbund === 'ohne';
}

// Länge zwischen den Ankern [m], in der Projektion auf die Gerade (kleine Neigungen wie im ganzen Rechenmodell)
export function spannglied_laenge(g: TSpannglied): number {
    return g.punkte[g.punkte.length - 1].s - g.punkte[0].s;
}

export const spannglieder: TSpannglied[] = [];

export function spannglieder_aus_datei(daten: any) {
    spannglieder.length = 0;
    if (Array.isArray(daten)) for (const g of daten) if (g && Array.isArray(g.punkte)) spannglieder.push(g);
}

//------------------------------------------------------------------------------------------------
// Kurvenstück: z̄(s) = c0 + c1 (s − s0) + c2 (s − s0)² für s0 ≤ s ≤ s1
interface TKurvenstueck { s0: number; s1: number; c0: number; c1: number; c2: number }

export function spannglied_pruefen(g: { punkte: TSpanngliedPunkt[]; lpt_a: number; lpt_e: number; verbund?: string }): string {
    // '' = in Ordnung, sonst Fehlertext (deutsch, Übersetzung beim Anzeigen)
    const p = g.punkte;
    if (p.length < 2) return 'mindestens 2 Punkte';
    for (let i = 0; i < p.length; i++) {
        if (![p[i].s, p[i].z].every(Number.isFinite)) return `Punkt ${i + 1}: Zahl fehlt`;
        if (i > 0 && !(p[i].s > p[i - 1].s)) return `Punkt ${i + 1}: s muss größer sein als beim Punkt davor`;
        if (i + 1 < p.length && p[i].waagerecht && p[i + 1].waagerecht && !(p[i].w > 0 && p[i].w < 1))
            return `Punkt ${i + 1}: Wendepunkt als Anteil zwischen 0 und 1`;
    }
    const L = p[p.length - 1].s - p[0].s;
    if (g.verbund === 'ohne') return '';         // Anker an den Enden, keine Übertragungslänge
    if (!(g.lpt_a >= 0) || !(g.lpt_e >= 0) || g.lpt_a + g.lpt_e > L) return 'Übertragungslängen ≥ 0 und zusammen höchstens so lang wie das Spannglied';
    return '';
}

export function spannglied_kurve(punkte: TSpanngliedPunkt[]): TKurvenstueck[] {
    const erg: TKurvenstueck[] = [];
    for (let i = 0; i + 1 < punkte.length; i++) {
        const a = punkte[i], e = punkte[i + 1], d = e.s - a.s;
        if (a.waagerecht && e.waagerecht) {
            const d1 = a.w * d, d2 = d - d1;
            const a2 = (a.z - e.z) / (d2 * d), a1 = -a2 * d2 / d1;
            const sw = a.s + d1;
            erg.push({ s0: a.s, s1: sw, c0: a.z, c1: 0, c2: a1 });
            // z = e.z + a2 (s − e.s)² um s0 = sw entwickelt
            const t = sw - e.s;
            erg.push({ s0: sw, s1: e.s, c0: e.z + a2 * t * t, c1: 2 * a2 * t, c2: a2 });
        } else if (a.waagerecht) {
            erg.push({ s0: a.s, s1: e.s, c0: a.z, c1: 0, c2: (e.z - a.z) / (d * d) });
        } else if (e.waagerecht) {
            const c2 = (a.z - e.z) / (d * d);        // z = e.z + c2 (s − e.s)², bei s = a.s: Steigung −2 c2 d
            erg.push({ s0: a.s, s1: e.s, c0: a.z, c1: -2 * c2 * d, c2 });
        } else {
            erg.push({ s0: a.s, s1: e.s, c0: a.z, c1: (e.z - a.z) / d, c2: 0 });
        }
    }
    return erg;
}

export function kurve_wert(k: TKurvenstueck[], s: number): number {
    if (k.length === 0) return NaN;
    let st = k[0];
    for (const t of k) if (s >= t.s0) st = t;
    const u = s - st.s0;
    return st.c0 + st.c1 * u + st.c2 * u * u;
}

export function kurve_steigung(k: TKurvenstueck[], s: number): number {
    if (k.length === 0) return NaN;
    let st = k[0];
    for (const t of k) if (s >= t.s0) st = t;
    return st.c1 + 2 * st.c2 * (s - st.s0);
}

// Anteil der Vorspannung an der Stelle s (Übertragungslänge, linear ansteigend)
export function vorspann_anteil(g: TSpannglied, s: number): number {
    if (spannglied_ohne_verbund(g)) return 1;
    const p = g.punkte, sa = p[0].s, se = p[p.length - 1].s;
    let f = 1;
    if (g.lpt_a > 0) f = Math.min(f, (s - sa) / g.lpt_a);
    if (g.lpt_e > 0) f = Math.min(f, (se - s) / g.lpt_e);
    return Math.max(0, Math.min(1, f));
}

// Stellen s, an denen sich der Verlauf ändert (Punkte, Wendepunkte, Ende der Übertragungslängen): dort wird geteilt,
// damit z̄(x) und der Anteil je Teilelement ein Polynom sind
export function spannglied_grenzen(g: TSpannglied): number[] {
    const p = g.punkte, s: number[] = [];
    for (const t of spannglied_kurve(p)) s.push(t.s0, t.s1);
    if (!spannglied_ohne_verbund(g)) {
        if (g.lpt_a > 0) s.push(p[0].s + g.lpt_a);
        if (g.lpt_e > 0) s.push(p[p.length - 1].s - g.lpt_e);
    }
    return [...new Set(s)].sort((a, b) => a - b);
}

//------------------------------------------------------------------------------------------------
// Lage eines Stabes zur Geraden des Spannglieds: null = nicht auf der Geraden; sonst Lauflänge der Knoten und Richtung
export function stab_auf_gerade(g: TSpannglied, xa: number, za: number, xe: number, ze: number):
    { sa: number; se: number; richtung: 1 | -1 } | null {
    const L = Math.hypot(g.xe - g.xa, g.ze - g.za);
    if (!(L > 0)) return null;
    const ex = (g.xe - g.xa) / L, ez = (g.ze - g.za) / L;
    const tol = 1e-6 * Math.max(1, L);
    const pr = (x: number, z: number) => ({ s: (x - g.xa) * ex + (z - g.za) * ez, d: -(x - g.xa) * ez + (z - g.za) * ex });
    const a = pr(xa, za), e = pr(xe, ze);
    if (Math.abs(a.d) > tol || Math.abs(e.d) > tol || Math.abs(e.s - a.s) <= tol) return null;
    return { sa: a.s, se: e.s, richtung: e.s > a.s ? 1 : -1 };
}

//------------------------------------------------------------------------------------------------
// Spannglied in einem Stab (Knoten global, starre Enden aL, aR): Lauflänge s0 am Anfang des elastischen Teils
// (x = 0) und dessen Länge; null = das Spannglied liegt nicht im elastischen Teil dieses Stabes.
// richtung −1: der Stab läuft gegen die Richtung des Spannglieds (wird abgewiesen, lokales z wäre umgekehrt)
export function spannglied_im_stab(g: TSpannglied, xa: number, za: number, xe: number, ze: number, aL: number, aR: number):
    { s0: number; L_el: number; richtung: 1 | -1 } | null {
    const st = stab_auf_gerade(g, xa, za, xe, ze)
    if (!st || g.punkte.length < 2) return null
    const L_el = Math.abs(st.se - st.sa) - aL - aR
    const s0 = st.richtung === 1 ? st.sa + aL : st.sa - aL
    const lo = st.richtung === 1 ? s0 : s0 - L_el, hi = st.richtung === 1 ? s0 + L_el : s0
    const pa = g.punkte[0].s, pe = g.punkte[g.punkte.length - 1].s
    const tol = 1e-9 * Math.max(1, Math.abs(pe - pa))
    if (Math.min(hi, pe) - Math.max(lo, pa) <= tol) return null
    return { s0, L_el, richtung: st.richtung }
}

// Teilungspunkte x im elastischen Teil des Stabes (Lauflänge s = s0 + x)
export function spannglied_teilung(g: TSpannglied, s0: number, L_el: number): number[] {
    return spannglied_grenzen(g).map((s) => s - s0).filter((x) => x > 0 && x < L_el)
}

// liegt das Teilelement x0 … x1 im Spannglied (Teilung an den Enden des Spannglieds vorausgesetzt)?
export function spannglied_im_teil(g: TSpannglied, s0: number, x0: number, x1: number): boolean {
    const s = s0 + (x0 + x1) / 2
    return s > g.punkte[0].s && s < g.punkte[g.punkte.length - 1].s
}

// Spannstahllage des Spannglieds für den Schichtenstab: A_p = Summe der Lagen des Satzes, Höhe aus dem Verlauf
export function spannglied_lage(g: TSpannglied, satz: TBewehrungssatz, s0: number): TSchichtLage {
    const k = spannglied_kurve(g.punkte)
    const Ap = satz.lagen.reduce((t, l) => t + (l.As > 0 ? l.As : 0), 0)
    const z_bei = (x: number, Z: TPolygonZeile[]) => {
        const z = kurve_wert(k, s0 + x)
        return g.bezug === 'u' && Z.length > 0 ? Z[Z.length - 1].z - z : z
    }
    return {
        lage: { n: null, d: null, As: Ap, z: 0, bezug: 'o' } as TBewehrungsLage, As: Ap, Es: satz.Es > 0 ? satz.Es : 195000,
        alphaT: satz.alpha_T ?? ALPHA_T_STAHL, satz: satz.name, stahl: satz.stahl_nl ?? null, spann: g.name,
        ohne_verbund: spannglied_ohne_verbund(g),
        fpk: satz.stahl_nl ? satz.stahl_nl.fyk * satz.stahl_nl.k : 0, relaxation: relaxation_aus_datei(satz.relaxation),
        z_bei, vd_anteil: (x: number) => vorspann_anteil(g, s0 + x),
    }
}
