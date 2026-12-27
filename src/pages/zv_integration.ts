// Zeitverlauf: System, Integrationsverfahren, Lösung (Stufe 5c/5d, Entwurf doku/entwurf/federgelenke_entwurf.md,
// Abschnitt „Zeitverlauf nichtlinear FNA“)
//
// Getrennt in
//   - System (TDynSystem): Matrizen, Anregung, Anfangs- und Ausgangszustand, nichtlineare Federn – unabhängig
//     vom Verfahren, aufgebaut in rechnen.ts;
//   - Verfahren (Zeitintegrator): rechnet die Lösung;
//   - Lösung (TDynLoesung): Koordinaten mal Formen, dazu die Pseudokräfte und Zustände der Federn. Daraus macht
//     rechnen.ts Extremwerte, Hüllkurven und den Zustand zu einem Zeitpunkt.
//
// Erstes Verfahren: modal nach Nigam-Jennings. Ohne nichtlineare Federn mit den Eigenformen wie in 5c, mit
// nichtlinearen Federn als Fast Nonlinear Analysis (Wilson): Ansatz aus Eigenformen und je Feder K⁻¹ b
// (Rayleigh-Ritz), Federkräfte als Pseudolasten r = F(s) - c s, Newton je Zeitschritt in den Federverformungen.
//
// Keine Importe aus rechnen oder cad.

import type { Federgesetz } from './federkennlinien';
import type { TStosskoerper, TStossLoesung } from './stoss';
import { nj_koeffizienten, type TEnergie, type TExtrem } from './zeitverlauf';
import { gauss } from './gauss';
import type { TPDeltaStab } from './zv_pdelta';

//------------------------------------------------------------------------------------------------
export interface TNLFeder {
    //--------------------------------------------------------------------------------------------
    name: string;              // Stelle für die Ausgabe (z. B. „1 Ma“, „Knoten 2 φ“)
    art: 'N' | 'V' | 'M';      // Kraft- oder Momentenfeder (Einheiten der Ausgabe)
    ieq: number[];             // Federverformung s = Σ b[k] u[ieq[k]] (Elementsinn)
    b: number[];
    c: number;                 // Steifigkeit der Feder im linearen System K_L
    gesetz: Federgesetz;
    sigma: number;             // Federgelenke: Kennlinie im Sinn der Schnittgröße, F = σ F_K(σ s); Knotenfedern 1
    starr?: number;            // starres Lager mit Ausfall (sehr steife Feder): Richtung wie in FederAusfall
    s0?: number;               // Verformung im statischen Ausgangszustand (Elementsinn); sonst aus u_stat
    // M-N-Interaktion (Stufe 5d): Normalkraft an der Feder N = N0 + a·u + Σ d[k] r[k] (u relativ zum
    // Ausgangszustand, r Pseudokräfte aller Federn); vor kraft()/tangente() mit setze_normalkraft gesetzt.
    // N_f: Anteil der Elementlasten der Kraftanregung bei festgehaltenen Knoten für f = 1
    normalkraft?: { N0: number, a: number[], d: number[], N_f: number };
}

//------------------------------------------------------------------------------------------------
export interface TDynSystem {
    //--------------------------------------------------------------------------------------------
    neq: number;
    M: number[][];
    K: number[][];                                          // K_L, nichtlineare Federn mit c
    eigen: { phi: number[][], omega: number[], m: number[] };   // gewählte Eigenformen (normiert)
    daempfung: (omega: number[]) => number[];               // Dämpfungsgrad je Ansatzvektor (Bruch)
    F: number[] | null;                                     // Kraftanregung F f(t)
    f: Float64Array | null;
    Mrx: number[] | null;                                   // M r_x, Bodenbeschleunigung a_gx(t)
    agx: Float64Array | null;
    Mrz: number[] | null;
    agz: Float64Array | null;
    u0: number[] | null;                                    // Anfangsverformung (Ausschwingen), relativ
    u_stat: number[] | null;                                // statischer Ausgangszustand (Federn starten dort)
    federn: TNLFeder[];                                     // nichtlineare Federn (leer = linear)
    C?: number[][];                                         // Dämpfungsmatrix, nur Zeitintegration am vollen System
    stoss?: TDynStoss;                                      // Stoßkörper, nur Zeitintegration am vollen System
    pdelta?: TPDeltaStab[];                                 // P-Δ mit N(t), nur Zeitintegration am vollen System
}

//------------------------------------------------------------------------------------------------
export interface TDynStoss {
    //--------------------------------------------------------------------------------------------
    eingabe: TStosskoerper;
    ieq: number[];             // Gleichungen des getroffenen Knotens (-1 = gehalten)
    n: number[];               // Stoßrichtung in den Richtungen dieser Gleichungen
    g: number;                 // Erdbeschleunigung in Stoßrichtung in m/s²
}

//------------------------------------------------------------------------------------------------
export interface TFederwerte { s: TExtrem, F: TExtrem, N: TExtrem | null, E_hyst: number }

//------------------------------------------------------------------------------------------------
export interface TDynLoesung {
    //--------------------------------------------------------------------------------------------
    formen: number[][];        // Verschiebungsform je Ansatzvektor (Länge neq)
    q: Float64Array[];         // Koordinate je Ansatzvektor über t
    a?: Float64Array[];        // nur Zeitintegration: Beschleunigung M⁻¹ (F - K u - B r) je Freiheitsgrad, für die Stabendgrößen
    r: Float64Array[];         // Pseudokraft je Feder über t (r - r_0, wirkt mit b als innere Kraft)
    s: Float64Array[];         // Federverformung je Feder über t (Kennliniensinn, ohne Ausgangszustand nicht)
    F: Float64Array[];         // Federkraft je Feder über t (Kennliniensinn)
    N: (Float64Array | null)[];   // Normalkraft je Feder über t (nur mit M-N-Interaktion)
    Fy: ({ plus: Float64Array, minus: Float64Array } | null)[];   // wirksame Fließgrenzen über t (nur mit M-N)
    zustand: { liste: string[], index: Uint16Array[] };            // Zustand je Feder und Zeitschritt (Text = liste[index])
    omega: number[];           // Kreisfrequenz je Ansatzvektor (Infinity = quasistatisch)
    xi: number[];
    n_eigen: number;           // Anzahl der Eigenformen in der Eingabe
    n_statisch: number;        // quasistatische Ansatzvektoren (fast ohne Masse)
    teilschritte: number;      // Anzahl der Zeitschritte, die geteilt werden mussten
    ereignisse: { t: number, feder: number, zustand: string }[];
    hinweise: string[];
    energie?: TEnergie;
    E_hyst?: number[];         // nur modal: dissipierte Arbeit je Feder aus allen Rechenschritten (sonst in federwerte)
    federwerte?: TFederwerte[];   // nur Zeitintegration am vollen System: je Feder aus allen Rechenschritten
    stoss?: TStossLoesung;
    dN?: Float64Array[];       // P-Δ mit N(t): Änderung der Normalkraft (nur Druck) je Stab in sys.pdelta über t
}

//------------------------------------------------------------------------------------------------
export interface Zeitintegrator {
    //--------------------------------------------------------------------------------------------
    readonly name: string;
    rechnen(sys: TDynSystem, t: Float64Array): TDynLoesung | string;     // Text = Fehlermeldung
}

//------------------------------------------------------------------------------------------------
// kleine Hilfen
//------------------------------------------------------------------------------------------------
function matvec(A: number[][], v: number[]): number[] {
    const n = v.length, w = new Array(n).fill(0.0);
    for (let i = 0; i < n; i++) { let s = 0.0; const z = A[i]; for (let j = 0; j < n; j++) s += z[j] * v[j]; w[i] = s; }
    return w;
}
function dot(a: number[], b: number[]): number { let s = 0.0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

//------------------------------------------------------------------------------------------------
function jacobi_eigen(A0: number[][]): { werte: number[], vektoren: number[][] } {
    //--------------------------------------------------------------------------------------------
    // symmetrische Matrix: A = Z diag(werte) Z^T, vektoren[i] = Spalte i von Z (zyklisches Jacobi-Verfahren)
    const n = A0.length;
    const A = A0.map((z) => z.slice());
    const Z: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1.0 : 0.0)));
    let norm = 0.0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) norm += A[i][j] * A[i][j];
    norm = Math.sqrt(norm) || 1.0;
    for (let sweep = 0; sweep < 100; sweep++) {
        let off = 0.0;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
        if (Math.sqrt(off) <= 1e-15 * norm) break;
        for (let p = 0; p < n; p++) {
            for (let q = p + 1; q < n; q++) {
                if (Math.abs(A[p][q]) <= 1e-300) continue;
                const theta = (A[q][q] - A[p][p]) / (2.0 * A[p][q]);
                const t = Math.sign(theta || 1.0) / (Math.abs(theta) + Math.sqrt(theta * theta + 1.0));
                const c = 1.0 / Math.sqrt(t * t + 1.0), s = t * c;
                for (let k = 0; k < n; k++) {
                    const akp = A[k][p], akq = A[k][q];
                    A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
                }
                for (let k = 0; k < n; k++) {
                    const apk = A[p][k], aqk = A[q][k];
                    A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
                }
                for (let k = 0; k < n; k++) {
                    const zkp = Z[k][p], zkq = Z[k][q];
                    Z[k][p] = c * zkp - s * zkq; Z[k][q] = s * zkp + c * zkq;
                }
            }
        }
    }
    return { werte: A.map((z, i) => z[i]), vektoren: Array.from({ length: n }, (_, i) => Z.map((z) => z[i])) };
}

//------------------------------------------------------------------------------------------------
export class TFederSatz {
    //--------------------------------------------------------------------------------------------
    // Nichtlineare Federn eines Zeitverlaufs: Newton in den Federverformungen, aktueller Stand und Verlauf. Gemeinsam für
    // das modale Verfahren und die Zeitintegration am vollen System. Das Verfahren liefert je Zeitschritt
    //   s = sh - H r(s),   N = Nh + E r   (sh: Verformung ohne Pseudokräfte, H: Nachgiebigkeit des Schritts)
    readonly ns: number;
    readonly s0: number[];                 // Verformung im Ausgangszustand
    readonly mitN: boolean[];              // Feder mit M-N-Interaktion
    s: number[];                           // Stand am Ende des letzten Schritts (Elementsinn)
    r: number[];                           // Pseudokräfte r = F(s) - c s - r_0
    readonly N: number[];
    readonly ereignisse: { t: number, feder: number, zustand: string }[] = [];
    private readonly federn: TNLFeder[];
    private readonly r0: number[];
    private readonly F0: number[];         // Federkräfte im Ausgangszustand (Kennliniensinn)
    private readonly nN: number;
    readonly N_f: number[];                // Normalkraft direkt aus der Kraftanregung für f = 1
    private lastfaktor = 0.0;              // f(t) zum gesuchten Zeitpunkt
    private readonly zustand: string[];
    private Rr: Float64Array[] = [];
    private Ss: Float64Array[] = [];
    private Ff: Float64Array[] = [];
    private Nn: (Float64Array | null)[] = [];
    private Fyn: ({ plus: Float64Array, minus: Float64Array } | null)[] = [];
    private Zi: Uint16Array[] = [];
    private readonly z_liste: string[] = [];
    private readonly z_nr = new Map<string, number>();

    constructor(sys: TDynSystem) {
        this.federn = sys.federn;
        this.ns = this.federn.length;
        // M-N-Interaktion: im Newton mit dem jeweils letzten r (ohne Ableitung nach N in der Tangente, wie in der Statik)
        this.mitN = this.federn.map((fe) => !!fe.normalkraft && !!fe.gesetz.setze_normalkraft);
        this.N = this.federn.map((fe, j) => (this.mitN[j] ? fe.normalkraft!.N0 : 0.0));
        this.federn.forEach((fe, j) => { if (this.mitN[j]) fe.gesetz.setze_normalkraft!(this.N[j]); });
        this.nN = this.mitN.filter((x) => x).length;
        this.N_f = this.federn.map((fe, j) => (this.mitN[j] ? fe.normalkraft!.N_f : 0.0));

        this.s0 = this.federn.map((fe) => {
            if (fe.s0 !== undefined) return fe.s0;
            let s = 0.0;
            if (sys.u_stat) fe.ieq.forEach((ieq, i) => { if (ieq >= 0) s += fe.b[i] * sys.u_stat![ieq]; });
            return s;
        });
        this.r0 = this.federn.map((fe, j) => this.kraft(j, this.s0[j]) - fe.c * this.s0[j]);
        this.F0 = this.federn.map((fe, j) => fe.sigma * this.kraft(j, this.s0[j]));
        this.s = this.s0.slice();
        this.r = new Array(this.ns).fill(0.0);
        this.zustand = this.federn.map((fe) => fe.gesetz.zustand?.() ?? '');
    }

    // Federkraft im Elementsinn zum Stand s (vom bestätigten Zustand aus)
    kraft(j: number, s: number): number {
        const fe = this.federn[j];
        return fe.sigma * fe.gesetz.kraft(fe.sigma * s);
    }
    kraefte_anfang(): number[] { return this.F0; }
    set_lastfaktor(f: number) { this.lastfaktor = f; }       // vor loesen()
    private pseudo(j: number, s: number): number { return this.kraft(j, s) - this.federn[j].c * s - this.r0[j]; }
    private tangente(j: number, s: number): number { const fe = this.federn[j]; return fe.gesetz.tangente(fe.sigma * s) - fe.c; }

    //--------------------------------------------------------------------------------------------
    loesen(sh: number[], H: number[][], Nh: number[], E: number[][]): { s: number[], r: number[] } | null {
        //----------------------------------------------------------------------------------------
        // Newton vom letzten Stand aus; null = keine Konvergenz (der bestätigte Zustand bleibt unverändert)
        const ns = this.ns, nN = this.nN;
        const N = this.N.slice();
        const setzeN = (r: number[]): number => {
            let dN = 0.0;
            for (let j = 0; j < ns; j++) {
                if (!this.mitN[j]) continue;
                let w = Nh[j] + this.N_f[j] * this.lastfaktor; for (let kk = 0; kk < ns; kk++) w += E[j][kk] * r[kk];
                dN = Math.max(dN, Math.abs(w - N[j]) / (1.0 + Math.abs(w)));
                N[j] = w; this.federn[j].gesetz.setze_normalkraft!(w);
            }
            return dN;
        };
        this.federn.forEach((fe, j) => { if (this.mitN[j]) fe.gesetz.setze_normalkraft!(N[j]); });
        let s = this.s.slice();
        let r = s.map((x, j) => this.pseudo(j, x));
        for (let it = 0; it < 20 && nN > 0; it++) { const d = setzeN(r); r = s.map((x, j) => this.pseudo(j, x)); if (d <= 1e-10) break; }
        const resid = (s: number[], r: number[]) => s.map((x, i) => { let w = x - sh[i]; for (let j = 0; j < ns; j++) w += H[i][j] * r[j]; return w; });
        let R = resid(s, r);
        const norm = (v: number[]) => Math.max(0.0, ...v.map(Math.abs));
        const skala = () => 1e-30 + Math.max(norm(s), norm(sh), norm(this.s0));
        let dN = 0.0;
        let ok = ns === 0 || norm(R) <= 1e-12 * skala();
        for (let it = 0; it < 50 && !ok; it++) {
            const J = Array.from({ length: ns }, (_, i) => Array.from({ length: ns }, (_, j) => (i === j ? 1.0 : 0.0) + H[i][j] * this.tangente(j, s[j])));
            const d = R.map((x) => -x);
            if (gauss(ns, J, d) !== 0) return null;
            // Rückschritt, falls das Residuum wächst (Knicke der Kennlinien)
            let lam = 1.0, s_neu = s, r_neu = r, R_neu = R;
            for (let ls = 0; ls < 8; ls++) {
                s_neu = s.map((x, j) => x + lam * d[j]);
                r_neu = s_neu.map((x, j) => this.pseudo(j, x));
                R_neu = resid(s_neu, r_neu);
                if (norm(R_neu) < norm(R) || ls === 7) break;
                lam *= 0.5;
            }
            const ds = lam * norm(d);
            s = s_neu; r = r_neu; R = R_neu;
            if (nN > 0) { dN = setzeN(r); r = s.map((x, j) => this.pseudo(j, x)); R = resid(s, r); }
            if ((norm(R) <= 1e-12 * skala() || ds <= 1e-14 * skala()) && dN <= 1e-10) ok = norm(R) <= 1e-8 * skala();
        }
        if (!ok) return null;
        for (let j = 0; j < ns; j++) this.N[j] = N[j];
        return { s, r };
    }

    //--------------------------------------------------------------------------------------------
    uebernehmen(s: number[], r: number[], t: number) {
        //----------------------------------------------------------------------------------------
        // Schritt angenommen: Zustand der Federgesetze bestätigen, Zustandswechsel als Ereignis merken
        this.s = s; this.r = r;
        this.federn.forEach((fe, j) => {
            // Zustand aus der letzten Auswertung im Newton (vom bisher bestätigten Stand aus, wie in der Statik);
            // nach dem Bestätigen läge z. B. die Kraft genau auf der Fließgrenze und hieße „elastisch“
            const z = fe.gesetz.zustand?.() ?? '';
            fe.gesetz.bestaetigen(fe.sigma * s[j]);
            fe.gesetz.kraft(fe.sigma * s[j]);                  // Iterationsstand = bestätigter Stand (Ausfall)
            if (z !== this.zustand[j]) { this.zustand[j] = z; if (this.ereignisse.length < 500) this.ereignisse.push({ t: t, feder: j, zustand: z }); }
        });
    }

    //--------------------------------------------------------------------------------------------
    feder_setzen(j: number, s: number, t: number) {
        //----------------------------------------------------------------------------------------
        // Verformung einer einzelnen Feder nachträglich ändern (Aufsetzen eines Lagers), die übrigen bleiben
        const fe = this.federn[j];
        this.s = this.s.slice();
        this.r = this.r.slice();
        this.s[j] = s;
        this.r[j] = this.pseudo(j, s);
        fe.gesetz.bestaetigen(fe.sigma * s);
        const z = fe.gesetz.zustand?.() ?? '';
        if (z !== this.zustand[j]) {
            this.zustand[j] = z;
            if (this.ereignisse.length < 500) this.ereignisse.push({ t: t, feder: j, zustand: z });
        }
    }

    //--------------------------------------------------------------------------------------------
    speicher_anlegen(nt: number) {
        //----------------------------------------------------------------------------------------
        this.Rr = this.federn.map(() => new Float64Array(nt));
        this.Ss = this.federn.map(() => new Float64Array(nt));
        this.Ff = this.federn.map(() => new Float64Array(nt));
        this.Nn = this.federn.map((_, j) => (this.mitN[j] ? new Float64Array(nt) : null));
        this.Fyn = this.federn.map((fe, j) => (this.mitN[j] && fe.gesetz.fliessgrenze ? { plus: new Float64Array(nt), minus: new Float64Array(nt) } : null));
        this.Zi = this.federn.map(() => new Uint16Array(nt));
    }

    private z_index(z: string): number {
        let k = this.z_nr.get(z);
        if (k === undefined) { k = this.z_liste.length; this.z_liste.push(z); this.z_nr.set(z, k); }
        return k;
    }

    speichern(i: number) {
        this.federn.forEach((fe, j) => {
            this.Rr[j][i] = this.r[j];
            this.Ss[j][i] = fe.sigma * this.s[j];
            this.Ff[j][i] = fe.gesetz.kraft(fe.sigma * this.s[j]);
            const nj = this.Nn[j]; if (nj) nj[i] = this.N[j];
            const fy = this.Fyn[j]; if (fy) { fy.plus[i] = fe.gesetz.fliessgrenze!(1.0); fy.minus[i] = fe.gesetz.fliessgrenze!(-1.0); }
            this.Zi[j][i] = this.z_index(this.zustand[j]);
        });
    }

    ergebnis(): Pick<TDynLoesung, 'r' | 's' | 'F' | 'N' | 'Fy' | 'zustand' | 'ereignisse'> {
        return {
            r: this.Rr, s: this.Ss, F: this.Ff, N: this.Nn, Fy: this.Fyn,
            zustand: { liste: this.z_liste, index: this.Zi }, ereignisse: this.ereignisse
        };
    }
}

//------------------------------------------------------------------------------------------------
class TFederArbeit {
    //--------------------------------------------------------------------------------------------
    // Arbeit der nichtlinearen Federn beim modalen Verfahren, dieselben Anteile wie bei der Zeitintegration (zv_direkt.ts):
    //   E_hyst = ∫F ds - (F² - F_a²)/(2c)      ab t = 0 dissipiert
    //   E_el:    (F - F_0)²/(2c) statt c (s - s_0)²/2, das schon in der Energie der Ansatzvektoren steckt
    //   W:       F_0 Δs_pl, Arbeit der stehenden Lasten des Ausgangszustands an der bleibenden Verformung
    readonly E_hyst: number[];
    private readonly federn: TNLFeder[];
    private readonly satz: TFederSatz;
    private readonly F_0: number[];              // Federkraft im Ausgangszustand (Kennliniensinn)
    private readonly F_a: number[] = [];         // bei t = 0
    private readonly F: number[] = [];           // aktuell
    private readonly s: number[] = [];
    private readonly arbeit: number[] = [];      // ∫F ds
    private readonly s_pl_a: number[] = [];      // bleibende Verformung bei t = 0

    constructor(federn: TNLFeder[], satz: TFederSatz) {
        this.federn = federn;
        this.satz = satz;
        this.F_0 = satz.kraefte_anfang();
        this.E_hyst = new Array(federn.length).fill(0.0);
        for (let j = 0; j < federn.length; j++) {
            const s = federn[j].sigma * satz.s[j];
            const F = federn[j].gesetz.kraft(s);
            this.s.push(s);
            this.F.push(F);
            this.F_a.push(F);
            this.arbeit.push(0.0);
            this.s_pl_a.push(this.bleibend(j));
        }
    }

    private bleibend(j: number): number {
        const fe = this.federn[j];
        return this.s[j] - fe.sigma * this.satz.s0[j] - (this.F[j] - this.F_0[j]) / fe.c;
    }

    // nach jedem angenommenen Rechenschritt, Trapezregel
    schritt() {
        for (let j = 0; j < this.federn.length; j++) {
            const fe = this.federn[j];
            const s_neu = fe.sigma * this.satz.s[j];
            const F_neu = fe.gesetz.kraft(s_neu);
            this.arbeit[j] += 0.5 * (F_neu + this.F[j]) * (s_neu - this.s[j]);
            this.s[j] = s_neu;
            this.F[j] = F_neu;
            this.E_hyst[j] = this.arbeit[j] - (F_neu * F_neu - this.F_a[j] * this.F_a[j]) / (2.0 * fe.c);
        }
    }

    summe(): { el: number, hyst: number, W: number } {
        const summe = { el: 0.0, hyst: 0.0, W: 0.0 };
        for (let j = 0; j < this.federn.length; j++) {
            const c = this.federn[j].c;
            const ds = this.satz.s[j] - this.satz.s0[j];
            const dF = this.F[j] - this.F_0[j];
            summe.el += 0.5 * dF * dF / c - 0.5 * c * ds * ds;
            summe.hyst += this.E_hyst[j];
            summe.W += this.F_0[j] * (this.bleibend(j) - this.s_pl_a[j]);
        }
        return summe;
    }
}

//------------------------------------------------------------------------------------------------
export class ModalNJ implements Zeitintegrator {
    //--------------------------------------------------------------------------------------------
    readonly name = 'modal (Nigam-Jennings)';

    rechnen(sys: TDynSystem, t: Float64Array): TDynLoesung | string {
        const neq = sys.neq;
        const ns = sys.federn.length;
        const nt = t.length;
        const dt = nt > 1 ? t[1] - t[0] : 0.0;
        const hinweise: string[] = [];

        // ---- Ansatzvektoren -------------------------------------------------------------------
        let Y: number[][], m: number[], k: number[], omega: number[];
        if (ns === 0) {
            Y = sys.eigen.phi.map((p) => p.slice());
            m = sys.eigen.m.slice();
            omega = sys.eigen.omega.slice();
            k = omega.map((w, n) => w * w * m[n]);
        } else {
            // Eigenformen und K⁻¹ b je Feder, K-orthonormal (Gram-Schmidt), dann M̃ = Yᵀ M Y diagonalisieren:
            // Yᵀ K Y = I, Yᵀ M Y = diag(μ), ω² = 1/μ
            const X: number[][] = sys.eigen.phi.map((p) => p.slice());
            for (const fe of sys.federn) {
                const K = sys.K.map((z) => z.slice());
                const v = new Array(neq).fill(0.0);
                fe.ieq.forEach((ieq, i) => { if (ieq >= 0) v[ieq] += fe.b[i]; });
                if (gauss(neq, K, v) !== 0) return 'Steifigkeitsmatrix singulär';
                X.push(v);
            }
            const B: number[][] = [], KB: number[][] = [];
            for (const x0 of X) {
                const x = x0.slice();
                const n0 = Math.sqrt(Math.max(dot(x, matvec(sys.K, x)), 0.0));
                for (let r = 0; r < 2; r++) {           // zweimal für die Genauigkeit
                    for (let i = 0; i < B.length; i++) {
                        const a = dot(KB[i], x);
                        for (let e = 0; e < neq; e++) x[e] -= a * B[i][e];
                    }
                }
                const Kx = matvec(sys.K, x);
                const nn = Math.sqrt(Math.max(dot(x, Kx), 0.0));
                if (!(nn > 1e-7 * n0) || !(nn > 0.0)) continue;        // linear abhängig
                for (let e = 0; e < neq; e++) { x[e] /= nn; Kx[e] /= nn; }
                B.push(x); KB.push(Kx);
            }
            const nb = B.length;
            const MB = B.map((y) => matvec(sys.M, y));
            const Mt = Array.from({ length: nb }, (_, i) => Array.from({ length: nb }, (_, j) => dot(B[i], MB[j])));
            for (let i = 0; i < nb; i++) for (let j = 0; j < i; j++) { const a = 0.5 * (Mt[i][j] + Mt[j][i]); Mt[i][j] = a; Mt[j][i] = a; }
            const eig = jacobi_eigen(Mt);
            const mu_max = Math.max(...eig.werte, 0.0);
            const liste = eig.werte.map((mu, i) => ({ mu: mu > 1e-12 * mu_max ? mu : 0.0, z: eig.vektoren[i] }))
                .sort((a, b) => b.mu - a.mu);                       // größtes μ = kleinstes ω zuerst
            Y = []; m = []; k = []; omega = [];
            for (const { mu, z } of liste) {
                const y = new Array(neq).fill(0.0);
                for (let i = 0; i < nb; i++) { const zi = z[i]; if (zi !== 0.0) for (let e = 0; e < neq; e++) y[e] += zi * B[i][e]; }
                Y.push(y); m.push(mu); k.push(1.0); omega.push(mu > 0.0 ? 1.0 / Math.sqrt(mu) : Infinity);
            }
        }
        const nb = Y.length;
        const statisch = omega.map((w) => !Number.isFinite(w));
        const xi = sys.daempfung(omega.map((w) => (Number.isFinite(w) ? w : 0.0)));
        let gekappt = false;
        for (let n = 0; n < nb; n++) {
            if (statisch[n]) { xi[n] = 0.0; continue; }
            if (!(omega[n] > 0.0)) return 'Ansatzvektor ohne positive Eigenkreisfrequenz';
            if (xi[n] >= 1.0) { xi[n] = 0.99; gekappt = true; }
            if (!(xi[n] >= 0.0)) return 'Dämpfungsgrad negativ';
        }
        if (gekappt) hinweise.push('xi_gekappt');

        // ---- Projektionen ---------------------------------------------------------------------
        const gF = Y.map((y) => (sys.F ? dot(y, sys.F) : 0.0));
        const gx = Y.map((y) => (sys.Mrx ? dot(y, sys.Mrx) : 0.0));
        const gz = Y.map((y) => (sys.Mrz ? dot(y, sys.Mrz) : 0.0));
        const G = Y.map((y) => sys.federn.map((fe) => { let s = 0.0; fe.ieq.forEach((ieq, i) => { if (ieq >= 0) s += fe.b[i] * y[ieq]; }); return s; }));
        const g_an = (i: number, n: number) =>
            gF[n] * (sys.f ? sys.f[i] : 0.0) - gx[n] * (sys.agx ? sys.agx[i] : 0.0) - gz[n] * (sys.agz ? sys.agz[i] : 0.0);

        // ---- nichtlineare Federn ---------------------------------------------------------------
        const satz = new TFederSatz(sys);
        const s0 = satz.s0;
        const aY = sys.federn.map((fe, j) => (satz.mitN[j] ? Y.map((y) => dot(fe.normalkraft!.a, y)) : []));

        // Statischer Rest der Last außerhalb der Ansatzvektoren, u_R f(t) (zv_statischer_rest in rechnen.ts): Er verformt die
        // Federn nicht, gehört aber zur Normalkraft, z. B. wenn keine Längsschwingung unter den Eigenformen ist
        if (sys.F && satz.mitN.includes(true)) {
            const u_st = sys.F.slice();
            const K = sys.K.map((zeile) => zeile.slice());
            if (gauss(neq, K, u_st) !== 0) return 'Steifigkeitsmatrix singulär';
            for (let j = 0; j < ns; j++) {
                if (!satz.mitN[j]) continue;
                let N_rest = dot(sys.federn[j].normalkraft!.a, u_st);
                for (let n = 0; n < nb; n++) N_rest -= aY[j][n] * gF[n] / k[n];
                satz.N_f[j] += N_rest;
            }
        }
        const lastfaktor = (tz: number): number => {
            if (!sys.f) return 0.0;
            const i = Math.min(Math.max(Math.floor((tz - t[0]) / dt + 1.0e-9), 0), nt - 2);
            return sys.f[i] + (sys.f[i + 1] - sys.f[i]) * (tz - t[i]) / dt;
        };

        // ---- Lösung im Ansatzraum: q = â - c ∘ (G r(s)), s = s0 + Gᵀ q; Newton in s ----------------------
        const loese = (a: number[], cf: number[]): { q: number[], s: number[], r: number[] } | null => {
            const sh = s0.slice();
            for (let j = 0; j < ns; j++) for (let n = 0; n < nb; n++) sh[j] += G[n][j] * a[n];
            const H = Array.from({ length: ns }, (_, i) => Array.from({ length: ns }, (_, j) => {
                let h = 0.0; for (let n = 0; n < nb; n++) h += G[n][i] * cf[n] * G[n][j]; return h;
            }));
            // Normalkraft: N = Nh + E r mit Nh = N0 + Σ aY a, E_jk = d_jk - Σ_n aY_jn cf_n G_nk
            const Nh = sys.federn.map((fe, j) => { if (!satz.mitN[j]) return 0.0; let w = fe.normalkraft!.N0; for (let n = 0; n < nb; n++) w += aY[j][n] * a[n]; return w; });
            const E = sys.federn.map((fe, j) => (satz.mitN[j] ? sys.federn.map((_, kk) => {
                let w = fe.normalkraft!.d[kk] ?? 0.0; for (let n = 0; n < nb; n++) w -= aY[j][n] * cf[n] * G[n][kk]; return w;
            }) : []));
            const l = satz.loesen(sh, H, Nh, E);
            if (!l) return null;
            const q = a.map((x, n) => { let w = 0.0; for (let j = 0; j < ns; j++) w += G[n][j] * l.r[j]; return x - cf[n] * w; });
            return { q, s: l.s, r: l.r };
        };

        // ---- Anfangswerte ----------------------------------------------------------------------
        const q = new Array(nb).fill(0.0), v = new Array(nb).fill(0.0);
        if (sys.u0) {
            if (ns === 0) {
                const Mu0 = matvec(sys.M, sys.u0);
                for (let n = 0; n < nb; n++) q[n] = dot(Y[n], Mu0) / m[n];
            } else {
                const Ku0 = matvec(sys.K, sys.u0);
                for (let n = 0; n < nb; n++) q[n] = dot(Y[n], Ku0);       // Yᵀ K Y = I
            }
        }
        {
            // t = 0: dynamische Koordinaten fest, quasistatische aus dem Gleichgewicht
            const a = q.map((x, n) => (statisch[n] ? g_an(0, n) / k[n] : x));
            const cf = statisch.map((st, n) => (st ? 1.0 / k[n] : 0.0));
            satz.set_lastfaktor(lastfaktor(t[0]));
            const l = loese(a, cf);
            if (!l) return 'keine Konvergenz bei t = 0';
            for (let n = 0; n < nb; n++) q[n] = l.q[n];
            satz.uebernehmen(l.s, l.r, t[0]);
        }
        const p = q.map((_, n) => {
            if (statisch[n]) return 0.0;
            let w = g_an(0, n); for (let j = 0; j < ns; j++) w -= G[n][j] * satz.r[j];
            return w / m[n];
        });

        // ---- Ergebnisfelder ---------------------------------------------------------------------
        const Q = Y.map(() => new Float64Array(nt));
        satz.speicher_anlegen(nt);

        // ---- Energien je Ansatzvektor: ½ m q'², ½ k q², ∫2 ξ ω m q'² dt und ∫g q' dt ----------------
        // Die Anregung ist im Schritt linear, q(t) dazu exakt. Damit sind auch die Integrale exakt:
        //   ∫p q' dt = [p q] - Δp/h ∫q dt,   ω² ∫q dt = ∫p dt - Δq' - 2 ξ ω Δq
        // Die Dämpfungsarbeit folgt aus der Bilanz des einzelnen Ansatzvektors.
        const energie: TEnergie = {
            kin: new Float64Array(nt), el: new Float64Array(nt), daempfung: new Float64Array(nt),
            federn: ns > 0 ? new Float64Array(nt) : null, W: new Float64Array(nt), E0: 0.0, rest: null
        };
        const federarbeit = new TFederArbeit(sys.federn, satz);
        let W = 0.0;
        let E_d = 0.0;
        let E_max = 0.0;
        let rest_max = 0.0;
        const arbeit_dazu = (n: number, gA: number, gB: number, h: number, qA: number, vA: number, pA: number) => {
            const dq = q[n] - qA;
            if (statisch[n]) {
                W += 0.5 * (gA + gB) * dq;
                return;
            }
            const pB = p[n];
            const w = omega[n];
            const int_q = (0.5 * h * (pA + pB) - (v[n] - vA) - 2.0 * xi[n] * w * dq) / (w * w);
            W += gB * q[n] - gA * qA - (gB - gA) / h * int_q;
            if (xi[n] > 0.0) {
                const W_p = m[n] * (pB * q[n] - pA * qA - (pB - pA) / h * int_q);
                const dE_kin = 0.5 * m[n] * (v[n] * v[n] - vA * vA);
                const dE_el = 0.5 * k[n] * (q[n] * q[n] - qA * qA);
                E_d += W_p - dE_kin - dE_el;
            }
        };
        const bilanz = (i: number) => {
            let E_kin = 0.0;
            let E_el = 0.0;
            for (let n = 0; n < nb; n++) {
                if (!statisch[n]) E_kin += 0.5 * m[n] * v[n] * v[n];
                E_el += 0.5 * k[n] * q[n] * q[n];
            }
            const feder = federarbeit.summe();
            E_el += feder.el;
            const W_ges = W + feder.W;
            if (i === 0) energie.E0 = E_kin + E_el;
            energie.kin[i] = E_kin;
            energie.el[i] = E_el;
            energie.daempfung[i] = E_d;
            if (energie.federn) energie.federn[i] = feder.hyst;
            energie.W[i] = W_ges;
            E_max = Math.max(E_max, E_kin + E_el, Math.abs(W_ges), E_d, feder.hyst);
            rest_max = Math.max(rest_max, Math.abs(energie.E0 + W_ges - E_kin - E_el - E_d - feder.hyst));
        };
        const speichern = (i: number) => {
            for (let n = 0; n < nb; n++) Q[n][i] = q[n];
            satz.speichern(i);
            bilanz(i);
        };
        speichern(0);

        // ---- Zeitschritte (bei Nichtkonvergenz halbiert, bis Δt/64) -----------------------------
        const koeff = new Map<number, number[][]>();
        const nj = (h: number) => {
            let c = koeff.get(h);
            if (!c) { c = omega.map((w, n) => (statisch[n] ? [] : nj_koeffizienten(w, xi[n], h))); koeff.set(h, c); }
            return c;
        };
        let geteilt = 0;
        const schritt = (gA: number[], gB: number[], tA: number, h: number, stufe: number): boolean => {
            const c = nj(h);
            const a = new Array(nb), cf = new Array(nb);
            for (let n = 0; n < nb; n++) {
                if (statisch[n]) { a[n] = gB[n] / k[n]; cf[n] = 1.0 / k[n]; continue; }
                const [A, B, C, D] = c[n];
                a[n] = A * q[n] + B * v[n] + C * p[n] + D * gB[n] / m[n];
                cf[n] = D / m[n];
            }
            satz.set_lastfaktor(lastfaktor(tA + h));
            const l = loese(a, cf);
            if (!l) {
                if (stufe >= 6) return false;
                if (stufe === 0) geteilt++;
                const gM = gA.map((x, n) => 0.5 * (x + gB[n]));
                return schritt(gA, gM, tA, 0.5 * h, stufe + 1) && schritt(gM, gB, tA + 0.5 * h, 0.5 * h, stufe + 1);
            }
            for (let n = 0; n < nb; n++) {
                const q_alt = q[n], v_alt = v[n], p_alt = p[n];
                let pn = 0.0;
                if (!statisch[n]) {
                    pn = gB[n]; for (let j = 0; j < ns; j++) pn -= G[n][j] * l.r[j]; pn /= m[n];
                    const [, , , , Ap, Bp, Cp, Dp] = c[n];
                    v[n] = Ap * q[n] + Bp * v[n] + Cp * p[n] + Dp * pn;
                }
                q[n] = l.q[n]; p[n] = pn;
                arbeit_dazu(n, gA[n], gB[n], h, q_alt, v_alt, p_alt);
            }
            satz.uebernehmen(l.s, l.r, tA + h);
            federarbeit.schritt();
            return true;
        };
        let gA = Y.map((_, n) => g_an(0, n));
        for (let i = 0; i < nt - 1; i++) {
            const gB = Y.map((_, n) => g_an(i + 1, n));
            if (!schritt(gA, gB, t[i], dt, 0)) return 'keine Konvergenz bei t = ' + t[i + 1].toFixed(4) + ' s';
            speichern(i + 1);
            gA = gB;
        }
        // Mit Federn zeigt die Differenz den Fehler der im Schritt linear angesetzten Pseudokräfte
        if (ns > 0) {
            energie.rest = 0.0;
            if (E_max > 0.0) energie.rest = rest_max / E_max;
        }

        return {
            energie: energie, E_hyst: federarbeit.E_hyst, formen: Y, q: Q, ...satz.ergebnis(), omega: omega, xi: xi, n_eigen: sys.eigen.phi.length,
            n_statisch: statisch.filter((x) => x).length, teilschritte: geteilt, hinweise: hinweise
        };
    }
}
