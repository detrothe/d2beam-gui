// Antwortspektrum Schritt 3: multimodales Antwortspektrumverfahren in x-Richtung, EN 1998-1, 4.3.3.3 bzw.
// DIN 4149, 6.2.3 (Entwurf doku/entwurf/antwortspektrum_entwurf.md).
//
//   Γ_n = φ_nᵀ M r_x / m_n,   m_n = φ_nᵀ M φ_n,   M*_n = (φ_nᵀ M r_x)² / m_n
//   q_n = Γ_n S_d(T_n) / ω_n²                         Koordinate der Eigenform n (größte Antwort)
//   E_n = q_n · (Größe in der Eigenform φ_n)           Verschiebungen, Stabendgrößen, Lagerkräfte
//   SRSS: E = √(Σ E_n²)                               (EN Gl. 4.16)
//   CQC:  E = √(Σ_i Σ_j ρ_ij E_i E_j)                 (EN 4.3.3.3.2(3)), ρ_ij nach Der Kiureghian (1981)
//         ρ_ij = 8 ξ² (1 + r) r^1,5 / ((1 − r²)² + 4 ξ² r (1 + r)²),  r = ω_j / ω_i, gleiche Dämpfung ξ
//
// Ergebnis ist ±E um einen Grundzustand (keiner, Lastfall oder Kombination, Th. I. O.): max = stat + E,
// min = stat − E. Das Vorzeichen geht bei der Überlagerung verloren, zusammengehörige Werte gibt es nicht.
// Hier stehen die Teile ohne Elemente (Eigenformen, ρ, Überlagerung, Bericht); die Elementrechnung je Eigenform
// macht rechnen.ts (as_multimodal).

import { msg, str } from '@lit/localize';
import { antwortspektrum, spektrum_gewaehlt, spektrum_werte } from './antwortspektrum';
import { zahl_aus } from './spektren/spektrum';
import { myFormat } from './utility';
import { verschiebung_bericht, type TVsErgebnis } from './stockwerk';
import type { TZVStatik } from './zeitverlauf';
import type { TZVBlock } from './ausgabe';
import { el } from './rechnen_system';
import { einheit_kraft, faktor_einheit_kraft } from './rechnen_optionen';
import { System } from './globals';
import { el_name } from './elementnamen';

export type TUeberlagerung = 'CQC' | 'SRSS';

export interface TMMForm {
    n: number;                           // Eigenform, 0-basiert
    T: number;                           // Periode [s]
    Sd: number;                          // S_d(T) [m/s²]
    Gamma: number;                       // Beteiligungsfaktor in x
    meff: number;                        // effektive modale Masse in x [t]
    anteil: number;                      // M*/M_ges
    q: number;                           // Koordinate q_n = Γ S_d / ω²
}

export interface TMMHuelle {
    x: number[];                         // Stellen im Stab (wie die Hüllkurve des Zeitverlaufs)
    E: number[][];                       // [Stelle][N, V, M]
    stat: number[][] | null;             // Grundzustand an den Stellen
}

/** Werte einer Richtung (bzw. kombiniert) */
export interface TMMWerte {
    knoten: number[][];
    lager: (number | null)[][];
    stab: number[][];
    huelle: TMMHuelle[];
    Vx: number;
    Vz: number;
}

export interface TMMErgebnis {
    richtung: 'x' | 'z';                 // Richtung der Bodenbewegung dieses Ergebnisses
    spektrum: string;
    ueberlagerung: TUeberlagerung;
    xi: number;
    formen: TMMForm[];                   // alle Eigenformen mit ω > 0
    q: number[];                         // [n] Koordinate je Eigenform der Rechnung (0 = nicht beteiligt)
    rho: number[][] | null;              // [n][n] bei CQC
    Mtot: number;                        // Gesamtmasse in x
    Mall: number;                        // mit allen Eigenformen erreichbar
    summe: number;                       // Σ M*
    knoten: number[][];                  // E je Knoten [u, w, φ]
    lager: (number | null)[][];          // E je Knoten [Ax', Az', My], null = nicht gelagert
    stab: number[][];                    // E je Stab [Na, Va, Ma, Ne, Ve, Me]
    huelle: TMMHuelle[];                 // je Stab (Balken)
    Vx: number;                          // E der Summe der Lagerkräfte in x (Fußschub)
    Vz: number;
    statik: TZVStatik | null;            // Grundzustand
    verschiebung?: TVsErgebnis | null;   // d_s und Stockwerksverschiebung (stockwerk.ts)
    qv?: number;                         // nur z: Verhaltensbeiwert vertikal
    z?: TMMErgebnis | null;              // nur x: Vertikalkomponente (eigene Eigenform-Tabelle und Werte)
    ex?: TMMWerte | null;                // nur x mit z: Werte aus x allein (knoten … huelle sind dann kombiniert)
    kombination?: '30' | 'SRSS';         // nur x mit z: Kombination der Richtungen
    hinweise: string[];
    fehler: string;                      // '' = in Ordnung
}

export interface TMMEingang {
    omega: number[];
    Lx: number[];
    m: number[];
    Mtot: number;
    Mall: number;
}

/** Korrelationsbeiwert der CQC nach Der Kiureghian bei gleicher Dämpfung ξ */
export function rho_cqc(wi: number, wj: number, xi: number): number {
    if (!(wi > 0 && wj > 0)) return 0.0;
    const r = wj / wi;
    const z = 8.0 * xi * xi * (1.0 + r) * r ** 1.5;
    const n = (1.0 - r * r) ** 2 + 4.0 * xi * xi * r * (1.0 + r) ** 2;
    return n > 0.0 ? z / n : 1.0;
}

/** Überlagerung der Anteile v_n: SRSS (rho = null) oder CQC */
export function ueberlagern(v: number[], rho: number[][] | null): number {
    let s = 0.0;
    if (!rho) {
        for (const w of v) s += w * w;
    } else {
        for (let i = 0; i < v.length; i++) {
            if (v[i] === 0.0) continue;
            const ri = rho[i];
            for (let j = 0; j < v.length; j++) if (v[j] !== 0.0) s += ri[j] * v[i] * v[j];
        }
    }
    return Math.sqrt(Math.max(s, 0.0));
}

/** Kombination der Richtungen je Größe (alle E ≥ 0, Vorzeichen jeweils ungünstig, EN 4.3.3.5.1(5)P):
 *  '30': max(E_x + 0,3 E_z; 0,3 E_x + E_z) (EN Gl. 4.20 bis 4.22 in der Ebene), 'SRSS': √(E_x² + E_z²) (4.3.3.5.1(2)) */
export function richtungen_kombinieren(ex: number, ez: number, art: '30' | 'SRSS'): number {
    return art === 'SRSS' ? Math.sqrt(ex * ex + ez * ez) : Math.max(ex + 0.3 * ez, 0.3 * ex + ez);
}

/** Eigenformen, Koordinaten q_n und ρ; null, wenn das Verfahren nicht gewählt ist. Die Elementwerte (knoten, stab,
 *  lager, huelle) füllt rechnen.ts. richtung 'z': Vertikalkomponente mit S_d nach EN 3.2.2.5(5) und q_v. */
export function multimodal_vorbereiten(e: TMMEingang, richtung: 'x' | 'z' = 'x'): TMMErgebnis | null {
    const a = antwortspektrum;
    if (!a.modal_aktiv) return null;
    const s = spektrum_gewaehlt();
    const rt = richtung;
    const erg: TMMErgebnis = {
        richtung,
        spektrum: s ? s.name() : a.id, ueberlagerung: a.modal_ueberlagerung, xi: zahl_aus(a.modal_xi) / 100.0,
        formen: [], q: new Array(e.omega.length).fill(0.0), rho: null, Mtot: e.Mtot, Mall: e.Mall, summe: 0.0,
        knoten: [], lager: [], stab: [], huelle: [], Vx: 0.0, Vz: 0.0, statik: null, hinweise: [], fehler: '',
    };
    if (!s) { erg.fehler = msg('Spektrum dieser Norm gibt es in dieser Version nicht:') + ' ' + a.id; return erg; }
    let p = spektrum_werte(s);
    const f = s.pruefen(p);
    if (f.length > 0) { erg.fehler = f[0]; return erg; }
    if (rt === 'z') {
        if (!s.richtungen.includes('v')) { erg.fehler = msg('Vertikalkomponente: dieses Spektrum hat kein vertikales Spektrum'); return erg; }
        erg.qv = zahl_aus(a.modal_qv);
        if (!(erg.qv! > 0.0)) { erg.fehler = msg('Vertikalkomponente: der Verhaltensbeiwert q_v muss größer als null sein'); return erg; }
        p = { ...p, q: String(erg.qv) };
        if (erg.qv! > 1.5 + 1e-9) erg.hinweise.push(msg('Hinweis: q_v > 1,5 in vertikaler Richtung ist durch geeignete Nachweise zu belegen (EN 1998-1, 3.2.2.5(6), (7)).'));
    }
    if (erg.ueberlagerung === 'CQC' && !(erg.xi > 0.0 && erg.xi < 1.0)) {
        erg.fehler = msg('Multimodales Verfahren: der Dämpfungsgrad ξ für die CQC muss zwischen 0 und 100 % liegen'); return erg;
    }
    if (!(e.Mtot > 0.0)) { erg.fehler = rt === 'z' ? msg('Vertikalkomponente: keine Masse, die sich in z bewegen kann') : msg('Multimodales Verfahren: keine Masse, die sich in x bewegen kann'); return erg; }

    for (let n = 0; n < e.omega.length; n++) {
        const w = e.omega[n];
        if (!(Number.isFinite(w) && w > 0.0 && e.m[n] > 0.0)) continue;
        const T = 2.0 * Math.PI / w;
        const Sd = s.sd(T, p, rt === 'z' ? 'v' : 'h');
        const G = e.Lx[n] / e.m[n];
        const q = G * Sd / (w * w);
        erg.q[n] = q;
        const meff = e.Lx[n] * e.Lx[n] / e.m[n];
        erg.summe += meff;
        erg.formen.push({ n, T, Sd, Gamma: G, meff, anteil: meff / e.Mtot, q });
    }
    if (erg.formen.length === 0) { erg.fehler = msg('Multimodales Verfahren: keine Eigenform mit ω > 0'); return erg; }
    if (!(erg.summe > 1e-9 * e.Mtot)) { erg.fehler = rt === 'z' ? msg('Vertikalkomponente: keine Eigenform mit Bewegung in z') : msg('Multimodales Verfahren: keine Eigenform mit Bewegung in x'); return erg; }

    if (erg.ueberlagerung === 'CQC') {
        const nm = e.omega.length;
        erg.rho = Array.from({ length: nm }, () => new Array(nm).fill(0.0));
        for (const fi of erg.formen) for (const fj of erg.formen) erg.rho[fi.n][fj.n] = rho_cqc(e.omega[fi.n], e.omega[fj.n], erg.xi);
    }

    // Kontrollen (Hinweise, die Rechnung läuft trotzdem)
    const anteil = erg.summe / e.Mtot;
    if (anteil < 0.9 - 1e-9) {
        if (e.Mall < 0.9 * e.Mtot) erg.hinweise.push(msg(str`Hinweis: die effektiven Massen erreichen ${myFormat(anteil * 100.0, 1, 1)} % der Gesamtmasse; ein Teil der Masse geht an den Lagern unmittelbar mit dem Boden (erreichbar ${myFormat(e.Mall / e.Mtot * 100.0, 1, 1)} %). Dann gilt EN 1998-1, 4.3.3.3.1(5).`));
        else erg.hinweise.push(msg(str`Hinweis: die effektiven Massen erreichen nur ${myFormat(anteil * 100.0, 1, 1)} % der Gesamtmasse, gefordert sind 90 % (EN 1998-1, 4.3.3.3.1(3)). Mehr Eigenformen rechnen.`));
    }
    // alle Eigenformen über 5 % (4.3.3.3.1(3)): eine nicht gerechnete kann nur dann so viel haben, wenn von der
    // erreichbaren Masse noch mehr als 5 % fehlen und die letzte gerechnete selbst noch über 5 % liegt
    const letzte = erg.formen[erg.formen.length - 1];
    const rest = (Math.max(e.Mall, erg.summe) - erg.summe) / e.Mtot;
    if (anteil >= 0.9 - 1e-9 && letzte.anteil > 0.05 && rest > 0.05) erg.hinweise.push(msg(str`Hinweis: die letzte gerechnete Eigenform ${letzte.n + 1} hat noch ${myFormat(letzte.anteil * 100.0, 1, 1)} % effektive Masse und es fehlen noch ${myFormat(rest * 100.0, 1, 1)} %; alle Eigenformen über 5 % müssen dabei sein. Mehr Eigenformen rechnen.`));
    if (erg.ueberlagerung === 'SRSS') {
        // maßgebende Eigenformen (M* ≥ 1 %) nach EN 4.3.3.3.2(2) unabhängig, wenn T_j ≤ 0,9 T_i
        const mass = erg.formen.filter((x) => x.anteil >= 0.01).sort((x, y) => y.T - x.T);
        const paare: string[] = [];
        for (let i = 0; i + 1 < mass.length; i++) {
            if (mass[i + 1].T > 0.9 * mass[i].T) paare.push((mass[i].n + 1) + '/' + (mass[i + 1].n + 1));
        }
        if (paare.length > 0) erg.hinweise.push(msg(str`Hinweis: die Perioden der Eigenformen ${paare.join(', ')} liegen dichter als T_j ≤ 0,9 T_i; SRSS ist dann nicht zulässig, CQC verwenden (EN 1998-1, 4.3.3.3.2).`));
    }
    return erg;
}

/** kurzer Text der Einstellungen (Ergebnis-Tab, PDF, Tab Dynamik) */
export function multimodal_einstellung_text(e: TMMErgebnis): string {
    return msg('Spektrum') + ': ' + e.spektrum + '; ' + msg('Überlagerung') + ' ' + e.ueberlagerung
        + (e.ueberlagerung === 'CQC' ? ' (ξ = ' + myFormat(e.xi * 100.0, 0, 2) + ' %)' : '')
        + (e.z ? '; ' + msg('mit Vertikalkomponente') + (e.z.qv ? ', q<sub>v</sub> = ' + myFormat(e.z.qv, 2, 2) : '')
            + ', ' + kombination_text(antwortspektrum.modal_kombination) : '');
}

/** Text der Kombination der Richtungen */
export function kombination_text(art: '30' | 'SRSS'): string {
    return art === 'SRSS' ? msg('Richtungen mit SRSS: √(E_x² + E_z²) (EN 1998-1, 4.3.3.5.1(2), 4.3.3.5.2(4))').replace(/E_([xz])/g, 'E<sub>$1</sub>')
        : msg('Richtungen: max(E_x + 0,3 E_z; 0,3 E_x + E_z) (EN 1998-1, Gl. 4.20 bis 4.22)').replace(/E_([xz])/g, 'E<sub>$1</sub>');
}

//------------------------------------------------------------------------------------------------
export function multimodal_bericht(e: TMMErgebnis): TZVBlock[] {
    //--------------------------------------------------------------------------------------------
    // Absätze und Tabellen für Ergebnis-Tab und PDF (wie beim Zeitverlauf)
    const bl: TZVBlock[] = [];
    const absatz = (html: string) => { bl.push({ art: 'absatz', html }); };
    const tabelle = (titel: string, kopf: [string, string][], zeilen: string[][]) => { bl.push({ art: 'tabelle', titel, kopf, zeilen }); };
    const fk = faktor_einheit_kraft;
    const mit_phi = System === 0;
    const st = e.statik;

    absatz('<b>' + (e.z ? msg('Antwortspektrum: multimodales Verfahren in x und z') : msg('Antwortspektrum: multimodales Verfahren in x')) + '</b>');
    absatz(multimodal_einstellung_text(e));
    if (e.fehler) { absatz('<span style="color:#b00">' + e.fehler + '</span>'); return bl; }
    absatz(msg('Grundzustand') + ': ' + (st ? st.name + ' ' + (st.nichtlinear ? msg('(statisch, über den Bauablauf)') : msg('(statisch, Th. I. O.)')) : msg('keiner'))
        + '; max = ' + (st ? 'stat + E' : '+E') + ', min = ' + (st ? 'stat − E' : '−E'));

    // Eigenformen je Richtung
    const formen_tabelle = (r: TMMErgebnis) => {
        const d = r.richtung;
        const kopf: [string, string][] = [['n', msg('Eigenform')], ['T&nbsp;[s]', msg('Periode')],
            ['S<sub>d</sub>&nbsp;[m/s²]', d === 'z' ? msg('vertikales Bemessungsspektrum bei T (EN 1998-1, 3.2.2.5(5))') : msg('Bemessungsspektrum bei T')],
            ['Γ<sub>' + d + '</sub>', d === 'z' ? msg('Beteiligungsfaktor Γ = φᵀ M r / m für Bodenbewegung in z') : msg('Beteiligungsfaktor Γ = φᵀ M r / m für Bodenbewegung in x')],
            ['M*<sub>' + d + '</sub>&nbsp;[t]', d === 'z' ? msg('effektive modale Masse (φᵀ M r)² / m in z') : msg('effektive modale Masse (φᵀ M r)² / m in x')],
            ['M*<sub>' + d + '</sub>&nbsp;[%]', d === 'z' ? msg('in % der Gesamtmasse in z') : msg('in % der Gesamtmasse in x')],
            ['q<sub>n</sub>', msg('Koordinate der Eigenform q = Γ S_d / ω² (hängt wie Γ von der Normierung ab)')]];
        let summe = 0.0;
        const zeilen = r.formen.map((f) => {
            summe += f.anteil;
            return [String(f.n + 1), myFormat(f.T, 3, 4), myFormat(f.Sd, 3, 4), myFormat(f.Gamma, 3, 4), myFormat(f.meff, 3, 4),
                myFormat(f.anteil * 100.0, 1, 2), myFormat(f.q, 3, 4)];
        });
        zeilen.push(['Σ', '', '', '', myFormat(r.summe, 3, 4), myFormat(summe * 100.0, 1, 2), '']);
        tabelle('<b>' + (d === 'z' ? msg('Vertikalkomponente: Eigenformen und Spektralwerte') : msg('Eigenformen und Spektralwerte')) + '</b> ('
            + (d === 'z' ? msg('Gesamtmasse in z') : msg('Gesamtmasse in x')) + ' ' + myFormat(r.Mtot, 3, 4) + ' t)', kopf, zeilen);
        for (const h of r.hinweise) absatz((d === 'z' ? msg('Vertikalkomponente') + ': ' : '') + h.replace(/T_j/g, 'T<sub>j</sub>').replace(/T_i/g, 'T<sub>i</sub>').replace(/q_v/g, 'q<sub>v</sub>'));
    };
    formen_tabelle(e);
    if (e.z) {
        if (e.z.fehler) absatz('<span style="color:#b00">' + e.z.fehler.replace(/q_v/g, 'q<sub>v</sub>') + '; ' + msg('gerechnet nur mit x') + '</span>');
        else {
            absatz(msg('Vertikalkomponente: S_d nach EN 1998-1, 3.2.2.5(5) mit a_vg und den Parametern des vertikalen Spektrums, q_v =').replace(/([Sa])_([a-z]+)/g, '$1<sub>$2</sub>').replace('q_v', 'q<sub>v</sub>')
                + ' ' + myFormat(e.z.qv ?? NaN, 2, 2));
            formen_tabelle(e.z);
        }
    }
    if (e.ex && e.z && !e.z.fehler) {
        absatz('<b>' + kombination_text(e.kombination ?? '30') + '</b>; ' + msg('alle Tabellen unten und die Hüllkurven zeigen die kombinierten Werte')
            + '. ' + msg('Fußschub') + ' ' + msg('aus x allein') + ': E(ΣA<sub>x</sub>) = ' + myFormat(e.ex.Vx * fk, 2, 3) + ' ' + einheit_kraft
            + ', ' + msg('aus z allein') + ': E(ΣA<sub>z</sub>) = ' + myFormat(e.z.Vz * fk, 2, 3) + ' ' + einheit_kraft + '.');
    }
    absatz(msg('Fußschub') + ' E(ΣA<sub>x</sub>) = ' + myFormat(e.Vx * fk, 2, 3) + ' ' + einheit_kraft
        + ', E(ΣA<sub>z</sub>) = ' + myFormat(e.Vz * fk, 2, 3) + ' ' + einheit_kraft);
    absatz(msg('Die Verschiebungen d_e sind elastisch aus dem Bemessungsspektrum; d_s = q_d · d_e (EN 1998-1, 4.3.4), siehe Verschiebungen und Stockwerksverschiebung am Ende.').replace(/\b([dq])_([a-z])\b/g, '$1<sub>$2</sub>'));

    const groesst = (w: number[]) => w.reduce((m, x) => (Number.isFinite(x) ? Math.max(m, Math.abs(x)) : m), 0.0);
    const rein = (x: number, s: number) => (Math.abs(x) <= 1e-7 * s ? 0.0 : x);
    const s_u = groesst(e.knoten.flatMap((k) => [k[0], k[1]]).concat(st ? st.knoten.flatMap((k) => [k[0], k[1]]) : []));
    const s_phi = groesst(e.knoten.map((k) => k[2]).concat(st ? st.knoten.map((k) => k[2]) : []));
    const s_F = groesst(e.stab.flat().concat(e.lager.flat().filter((x): x is number => x !== null)).concat(st ? st.stab.flat().concat(st.lager.flat()) : []));
    const fmt_u = (u: number, s: number) => myFormat(rein(u, s) * 1000.0, 3, 3);
    const fmt_F = (F: number) => myFormat(rein(F, s_F) * fk, 2, 3);
    // Spalten: [stat], E, [max, min]
    const spalten = (stat: number, E: number, f: (x: number) => string) => st ? [f(stat), f(E), f(stat + E), f(stat - E)] : [f(E)];
    const kopf_werte = (g: string): [string, string][] => st
        ? [['stat.' + g, msg('Grundzustand')], ['E' + g, msg('überlagerte Antwort aus dem Spektrum (immer positiv)')], ['max' + g, 'stat + E'], ['min' + g, 'stat − E']]
        : [['E' + g, msg('überlagerte Antwort aus dem Spektrum (immer positiv)')]];

    // Knotenverschiebungen
    {
        const namen = mit_phi ? [['u', 'mm'], ['w', 'mm'], ['φ', 'mrad']] : [['u', 'mm'], ['w', 'mm']];
        const zeilen: string[][] = [];
        e.knoten.forEach((k, i) => {
            namen.forEach(([g, ein], j) => {
                const sk = j === 2 ? s_phi : s_u;
                zeilen.push([String(i + 1), g + ' [' + ein + ']', ...spalten(st ? st.knoten[i][j] : 0.0, k[j], (x) => fmt_u(x, sk))]);
            });
        });
        tabelle('<b>' + msg('Knotenverschiebungen') + '</b> ' + msg('(relativ zum Boden, im Knoten-Koordinatensystem)'),
            [['Node No', msg('Knotennummer')], [msg('Größe'), msg('Verschiebung bzw. Verdrehung')], ...kopf_werte('')], zeilen);
    }

    // Lagerreaktionen
    {
        const namen = mit_phi ? [["Ax'", einheit_kraft], ["Az'", einheit_kraft], ['My', einheit_kraft + 'm']] : [["Ax'", einheit_kraft], ["Az'", einheit_kraft]];
        const zeilen: string[][] = [];
        e.lager.forEach((l, i) => {
            namen.forEach(([g, ein], j) => {
                const E = l[j];
                if (E === null || E === undefined) return;
                zeilen.push([String(i + 1), g + ' [' + ein + ']', ...spalten(st ? st.lager[i][j] : 0.0, E, fmt_F)]);
            });
        });
        if (zeilen.length > 0) tabelle('<b>' + msg('Lagerreaktionen') + '</b> ' + msg('im Knoten-Koordinatensystem'),
            [['Node No', msg('Knotennummer')], [msg('Größe'), msg('Lagerreaktion')], ...kopf_werte('')], zeilen);
    }

    // Stabendgrößen
    {
        const groessen = ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me'];
        const zeilen: string[][] = [];
        e.stab.forEach((s, ie) => {
            if (!el[ie]?.isActive) return;
            const fachwerk = el[ie].neqe === 4;
            for (let c = 0; c < 6; c++) {
                if ((fachwerk || !mit_phi) && (c === 2 || c === 5)) continue;
                const ein = c === 2 || c === 5 ? ' [' + einheit_kraft + 'm]' : ' [' + einheit_kraft + ']';
                zeilen.push([el_name(ie), groessen[c] + ein, ...spalten(st ? st.stab[ie][c] : 0.0, s[c], fmt_F)]);
            }
        });
        tabelle('<b>' + msg('Stabendgrößen') + '</b>', [['El No', msg('Stabnummer')],
            [msg('Größe'), msg('Stabendgröße (Gleichgewichtsschnittgrößen, Konvention wie bei den Stabendkräften)')], ...kopf_werte('')], zeilen);
    }

    // Schnittgrößen entlang der Stäbe
    {
        const arten: [number, string, string][] = [[2, 'M', einheit_kraft + 'm'], [1, 'V', einheit_kraft], [0, 'N', einheit_kraft]];
        for (const [c, g, ein] of arten) {
            if (c > 0 && !mit_phi) continue;
            const zeilen: string[][] = [];
            e.huelle.forEach((h, ie) => {
                if (!el[ie]?.isActive || h.x.length === 0) return;
                if (c > 0 && el[ie].neqe === 4) return;
                h.x.forEach((x, p) => zeilen.push([el_name(ie), myFormat(x, 2, 3), ...spalten(h.stat ? h.stat[p][c] : 0.0, h.E[p][c], fmt_F)]));
            });
            if (zeilen.length === 0) continue;
            tabelle('<b>' + msg(str`Schnittgröße ${g}`) + '</b> ' + msg('an den Stellen der Zustandslinie'),
                [['El No', msg('Stabnummer')], ['x&nbsp;[m]', msg('Stelle im Stab')], ...kopf_werte('&nbsp;' + g + '&nbsp;[' + ein + ']')], zeilen);
        }
    }
    if (e.verschiebung) bl.push(...verschiebung_bericht(e.verschiebung, msg('Multimodales Verfahren: Verschiebungen und Stockwerksverschiebung')));
    return bl;
}
