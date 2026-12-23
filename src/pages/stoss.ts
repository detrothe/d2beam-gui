// Stoßkörper der Zeitintegration (Stufe 3, Entwurf doku/entwurf/zeitintegration_entwurf.md)
//
// Eine Punktmasse mit eigenem Freiheitsgrad y trifft in fester Richtung n auf einen Knoten. Die Kontaktfeder zwischen
// Körper und Knoten überträgt nur Druck:
//   s = y - nᵀ u_k - g_0,   m_s y'' = m_s g sin ϑ - F(s),   am Knoten + n F(s)
// Hier stehen Eingabe, Kontaktkennlinie (FederStoss), Prüfung, Handformeln und die Ergebnisse. Gerechnet wird in zv_direkt.ts.
//
// Einheiten: t, kN, m, s.
//
// Keine Importe aus cad, rechnen oder zeitverlauf.

import { msg } from '@lit/localize';
import type { Federgesetz } from './federkennlinien';

export type Stossvorlage = 'kugel' | 'pkw' | 'lkw' | 'eigen';
type Stosskennlinie = 'linear' | 'polygon';
type Entlastung = 'elastisch' | 'plastisch';

//------------------------------------------------------------------------------------------------
export class TStosskoerper {
    //--------------------------------------------------------------------------------------------
    aktiv = false;
    name = 'Kugel';
    vorlage: Stossvorlage = 'kugel';
    masse = 0.1;                             // in t
    knoten = '';                             // ID des getroffenen Knotens
    richtung = 90.0;                         // in Grad, 0 = in x, 90 = in z nach unten
    abstand = 0.5;                           // g_0 in m, vom Knoten im Ausgangszustand gemessen
    v0 = 0.0;                                // Anfangsgeschwindigkeit in Richtung n in m/s
    gravitation = true;
    kennlinie: Stosskennlinie = 'linear';
    k = 20000.0;                             // linear: Steifigkeit in kN/m
    punkte: number[][] = [];                 // Polygon: [Eindrückung in m, Kraft in kN], ohne den Punkt (0; 0)
    entlastung: Entlastung = 'elastisch';
    ke = 20000.0;                            // plastisch: Steigung der Entlastung in kN/m
}

//------------------------------------------------------------------------------------------------
export function stoss_aus_datei(d: any): TStosskoerper {
    //--------------------------------------------------------------------------------------------
    const st = new TStosskoerper();
    if (d && typeof d === 'object') {
        Object.assign(st, d);
        st.knoten = String(st.knoten ?? '');
        if (!Array.isArray(st.punkte)) st.punkte = [];
    }
    return st;
}

//------------------------------------------------------------------------------------------------
export function stoss_vorlage(vorlage: Stossvorlage): TStosskoerper {
    //--------------------------------------------------------------------------------------------
    // Lehrbeispiele. Pkw und Lkw: Knautschzone weich, Fahrgastzelle bzw. Rahmen steif
    const st = new TStosskoerper();
    st.vorlage = vorlage;
    if (vorlage === 'pkw' || vorlage === 'lkw') {
        st.richtung = 0.0;
        st.abstand = 0.0;
        st.gravitation = false;
        st.kennlinie = 'polygon';
        st.entlastung = 'plastisch';
    }
    if (vorlage === 'pkw') {
        st.name = 'Pkw';
        st.masse = 1.5;
        st.v0 = 13.89;
        st.k = 300.0;
        st.punkte = [[0.1, 150.0], [0.6, 250.0], [0.9, 900.0]];
        st.ke = 5000.0;
    } else if (vorlage === 'lkw') {
        st.name = 'Lkw';
        st.masse = 12.0;
        st.v0 = 13.89;
        st.k = 300.0;
        st.punkte = [[0.2, 400.0], [1.0, 800.0], [1.4, 3000.0]];
        st.ke = 20000.0;
    }
    return st;
}

//------------------------------------------------------------------------------------------------
export function stoss_kurve(st: TStosskoerper): number[][] {
    //--------------------------------------------------------------------------------------------
    // Erstbelastung als Punkte ab (0; 0), nach dem letzten Punkt weiter mit der letzten Steigung
    const kurve = [[0.0, 0.0]];
    if (st.kennlinie === 'linear') {
        kurve.push([1.0, st.k]);
    } else {
        for (const p of st.punkte) kurve.push([p[0], p[1]]);
    }
    return kurve;
}

//------------------------------------------------------------------------------------------------
export function stoss_steilste(st: TStosskoerper): number {
    //--------------------------------------------------------------------------------------------
    // größte Steigung der Erstbelastung in kN/m
    const kurve = stoss_kurve(st);
    let k = 0.0;
    for (let i = 1; i < kurve.length; i++) {
        k = Math.max(k, (kurve[i][1] - kurve[i - 1][1]) / (kurve[i][0] - kurve[i - 1][0]));
    }
    return k;
}

//------------------------------------------------------------------------------------------------
export function stoss_fehler(st: TStosskoerper): string {
    //--------------------------------------------------------------------------------------------
    // Eingabe prüfen (Dialog und Rechnung), '' = in Ordnung
    if (!(st.masse > 0.0)) return msg('Die Masse muss größer als null sein.');
    if (!(Number(st.knoten) > 0)) return msg('Bitte die ID des getroffenen Knotens angeben.');
    if (!Number.isFinite(st.richtung)) return msg('Bitte die Richtung in Grad als Zahl eingeben.');
    if (!(st.abstand >= 0.0)) return msg('Der Abstand darf nicht negativ sein.');
    if (!Number.isFinite(st.v0)) return msg('Bitte die Anfangsgeschwindigkeit als Zahl eingeben.');
    if (st.kennlinie === 'linear') {
        if (!(st.k > 0.0)) return msg('Die Steifigkeit k muss größer als null sein.');
    } else {
        if (st.punkte.length === 0) return msg('Bitte die Kennlinie als Zeilen „s; F“ eingeben.');
        let s = 0.0;
        let F = 0.0;
        for (const p of st.punkte) {
            const steigt = p[0] > s && p[1] >= F && p[1] > 0.0;
            if (!steigt || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
                return msg('In der Kennlinie müssen s und F größer als null sein, s muss zunehmen und F darf nicht abnehmen.');
            }
            s = p[0];
            F = p[1];
        }
    }
    if (st.entlastung === 'plastisch' && !(st.ke >= stoss_steilste(st) * (1.0 - 1.0e-9))) {
        return msg('Die Steigung der Entlastung k_e muss mindestens so groß sein wie die steilste Steigung der Kennlinie.');
    }
    return '';
}

//------------------------------------------------------------------------------------------------
export class FederStoss implements Federgesetz {
    //--------------------------------------------------------------------------------------------
    // Kontaktkraft F(s) >= 0. Erstbelastung nach der Kennlinie; Entlastung elastisch auf derselben Kurve oder plastisch
    // mit der Steigung k_e: F = max(0, F_max - k_e (s_max - s))
    private readonly kurve: number[][];
    private readonly plastisch: boolean;
    private readonly ke: number;
    private s_max = 0.0;                     // größte bestätigte Eindrückung

    constructor(st: TStosskoerper) {
        this.kurve = stoss_kurve(st);
        this.plastisch = st.entlastung === 'plastisch';
        this.ke = st.ke;
    }

    // Ast der Kennlinie, auf dem s liegt
    private ast(s: number): number {
        let i = 1;
        while (i < this.kurve.length - 1 && s > this.kurve[i][0]) i++;
        return i;
    }

    private steigung(i: number): number {
        const a = this.kurve[i - 1];
        const b = this.kurve[i];
        return (b[1] - a[1]) / (b[0] - a[0]);
    }

    steilste(): number {
        let k = 0.0;
        for (let i = 1; i < this.kurve.length; i++) k = Math.max(k, this.steigung(i));
        if (this.plastisch) k = Math.max(k, this.ke);
        return k;
    }

    private erstbelastung(s: number): number {
        if (s <= 0.0) return 0.0;
        const i = this.ast(s);
        return this.kurve[i - 1][1] + this.steigung(i) * (s - this.kurve[i - 1][0]);
    }

    // Fläche unter der Erstbelastung bis s
    private arbeit(s: number): number {
        if (s <= 0.0) return 0.0;
        const i = this.ast(s);
        let W = 0.0;
        for (let k = 1; k < i; k++) {
            const a = this.kurve[k - 1];
            const b = this.kurve[k];
            W += 0.5 * (a[1] + b[1]) * (b[0] - a[0]);
        }
        const F_a = this.kurve[i - 1][1];
        return W + 0.5 * (F_a + this.erstbelastung(s)) * (s - this.kurve[i - 1][0]);
    }

    kraft(s: number): number {
        if (!this.plastisch || s >= this.s_max) return this.erstbelastung(s);
        return Math.max(0.0, this.erstbelastung(this.s_max) - this.ke * (this.s_max - s));
    }

    tangente(s: number): number {
        if (!this.plastisch || s >= this.s_max) {
            if (s <= 0.0) return 0.0;
            return this.steigung(this.ast(s));
        }
        if (this.kraft(s) > 0.0) return this.ke;
        return 0.0;
    }

    bestaetigen(s: number): void {
        if (s > this.s_max) this.s_max = s;
    }

    // bleibende Eindrückung: erst darüber gibt es wieder Kontakt
    bleibend(): number {
        if (!this.plastisch) return 0.0;
        return this.s_max - this.erstbelastung(this.s_max) / this.ke;
    }

    // elastisch gespeicherte Energie beim bestätigten Stand s
    gespeichert(s: number): number {
        if (!this.plastisch) return this.arbeit(s);
        const F = this.kraft(s);
        return 0.5 * F * F / this.ke;
    }

    // bis jetzt dissipierte Energie, hängt nur von der größten Eindrückung ab
    dissipiert(): number {
        if (!this.plastisch) return 0.0;
        const F = this.erstbelastung(this.s_max);
        return this.arbeit(this.s_max) - 0.5 * F * F / this.ke;
    }

    zuruecksetzen(): void { }
    anfangszustand(): void { this.s_max = 0.0; }
    ist_plastisch(): boolean { return this.plastisch && this.s_max > 0.0; }
    ist_ausgefallen(): boolean { return false; }
    ist_linear(): boolean { return false; }
}

//------------------------------------------------------------------------------------------------
export interface TKontakt {
    //--------------------------------------------------------------------------------------------
    t0: number;                              // Beginn
    dauer: number;
    F_max: number;
    s_max: number;
    impuls: number;                          // ∫F dt in kNs
    v_vor: number;                           // Geschwindigkeit des Körpers in Richtung n in m/s
    v_nach: number;
    offen: boolean;                          // am Ende der Rechnung noch in Kontakt
}

//------------------------------------------------------------------------------------------------
export interface TStossLoesung {
    //--------------------------------------------------------------------------------------------
    // zu den gespeicherten Zeitpunkten
    y: Float64Array;                         // Weg des Körpers in Richtung n, 0 am Anfang
    v: Float64Array;
    s: Float64Array;                         // Eindrückung, negativ = Abstand
    F: Float64Array;
    // aus allen Rechenschritten
    F_max: number;
    t_F_max: number;
    s_max: number;
    t_s_max: number;
    bleibend: number;                        // bleibende Eindrückung am Ende
    E_diss: number;
    h: number;                               // Zeitschritt bei Kontakt
    kontakte: TKontakt[];
    n_kontakte: number;                      // gespeichert werden höchstens 200
}

//------------------------------------------------------------------------------------------------
export function stosszahl(st: TStosskoerper): number | null {
    //--------------------------------------------------------------------------------------------
    // Stoßzahl gegen ein starres Hindernis ohne Gravitation; beim Polygon mit plastischer Entlastung hängt sie von der
    // Geschwindigkeit ab (null)
    if (st.entlastung === 'elastisch') return 1.0;
    if (st.kennlinie === 'linear') return Math.sqrt(st.k / st.ke);
    return null;
}

//------------------------------------------------------------------------------------------------
export function auftreffgeschwindigkeit(st: TStosskoerper, g: number): number {
    //--------------------------------------------------------------------------------------------
    // beim ersten Kontakt mit dem ruhenden Knoten, 0 = trifft nicht auf
    let a = 0.0;
    if (st.gravitation) a = g * Math.sin(st.richtung * Math.PI / 180.0);
    const v2 = st.v0 * st.v0 + 2.0 * a * st.abstand;
    if (v2 <= 0.0) return 0.0;
    if (st.v0 <= 0.0 && a <= 0.0) return 0.0;
    return Math.sqrt(v2);
}

//------------------------------------------------------------------------------------------------
export function harter_stoss(st: TStosskoerper, g: number): { F: number, s: number } {
    //--------------------------------------------------------------------------------------------
    // größte Kraft und Eindrückung gegen ein starres Hindernis aus ½ m v² + m a s = ∫F ds. Linear ohne Gravitation ist das
    // F = v √(k m), Gl. (C.1) in DIN EN 1991-1-7
    const v = auftreffgeschwindigkeit(st, g);
    let a = 0.0;
    if (st.gravitation) a = g * Math.sin(st.richtung * Math.PI / 180.0);
    const E = 0.5 * st.masse * v * v;
    if (E <= 0.0) return { F: 0.0, s: 0.0 };
    const kurve = stoss_kurve(st);
    let W = 0.0;
    for (let i = 1; i < kurve.length; i++) {
        const [s_a, F_a] = kurve[i - 1];
        const [s_b, F_b] = kurve[i];
        const k = (F_b - F_a) / (s_b - s_a);
        const W_b = W + 0.5 * (F_a + F_b) * (s_b - s_a);
        const letzter = i === kurve.length - 1;
        if (letzter || W_b - st.masse * a * s_b >= E) {
            // W + F_a x + ½ k x² = E + m a (s_a + x)
            const B = F_a - st.masse * a;
            const C = E + st.masse * a * s_a - W;
            let x = 0.0;
            if (k > 0.0) x = (-B + Math.sqrt(B * B + 2.0 * k * C)) / k;
            else if (B > 0.0) x = C / B;
            else x = Infinity;
            return { F: F_a + k * x, s: s_a + x };
        }
        W = W_b;
    }
    return { F: 0.0, s: 0.0 };
}
