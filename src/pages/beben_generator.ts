// Künstliches Beben aus einem elastischen Antwortspektrum, Verfahren nach dem Vorbild von SIMQKE (Entwurf
// doku/entwurf/spektrum_beben_entwurf.md): Sinusschwingungen mit zufälligen Phasen und einer Hüllkurve, die Amplituden
// werden schrittweise an das Zielspektrum angepasst. Nur Rechnung, ohne Oberfläche und ohne globalen Zustand; das
// Zielspektrum kommt als Funktion S_e(T). Einheiten m und s.

import { nj_koeffizienten } from './zeitverlauf';

export const BEBEN_DT = 0.01;            // Zeitschritt des Bebens in s
const BEBEN_XI = 0.05;                   // Dämpfung des Zielspektrums
const N_PERIODEN = 100;                  // Anzahl der Sinusschwingungen
const N_ITERATIONEN = 10;
const N_PRUEFUNG = 200;                  // Perioden für die Prüfung (auch zwischen denen der Sinusschwingungen)
const R_SPITZE = 3.0;                    // Spitzenfaktor für die Startwerte, die Iteration gleicht ihn aus
export const BEBEN_ANTEIL = 0.9;         // EN 1998-1, 3.2.3.1.2(4) c: mindestens 90 % des Zielspektrums

export type TZielspektrum = (T: number) => number;

export interface TBebenVorgabe {
    startzahl: number;
    t_anstieg: number;                   // Anstieg der Hüllkurve in s
    t_stark: number;                     // Starkbebenphase in s
    dauer: number;                       // Gesamtdauer in s
    T_min: number;                       // Periodenbereich der Sinusschwingungen in s
    T_max: number;
    T_von: number;                       // Bereich, in dem die 90 % geprüft werden, in s
    T_bis: number;
    anheben: boolean;                    // mit einem Faktor >= 1 vergrößern, bis die Regeln b und c erfüllt sind
}

export interface TBebenVerlauf {
    t: number[];
    a: number[];                         // Bodenbeschleunigung in m/s²
    u: number[];                         // Bodenverschiebung in m
    faktor: number;                      // Faktor aus dem Anheben (enthalten in a und u)
}

export interface TBebenPruefung {
    a_max: number;                       // größte Bodenbeschleunigung = Spektralwert bei T = 0
    a_soll: number;                      // a_g · S = S_e(0)
    min: number;                         // kleinstes S_vorh/S_e zwischen T_von und T_bis ...
    T_min: number;                       // ... bei dieser Periode
    max: number;                         // größtes S_vorh/S_e
    regel_b: boolean;
    regel_c: boolean;
}

//------------------------------------------------------------------------------------------------
function zufallszahlen(startzahl: number): () => number {
    //--------------------------------------------------------------------------------------------
    // Gleichverteilte Zahlen in [0, 1) (Verfahren mulberry32). Math.random hat keine Startzahl, das Beben ließe sich
    // damit nicht wiederholen
    let zustand = startzahl | 0;
    return () => {
        zustand = (zustand + 0x6D2B79F5) | 0;
        let x = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
}

//------------------------------------------------------------------------------------------------
export function perioden_log(von: number, bis: number, n: number): number[] {
    //--------------------------------------------------------------------------------------------
    // n Perioden, gleichmäßig auf der logarithmischen Achse
    const T: number[] = [];
    for (let i = 0; i < n; i++) T.push(von * Math.pow(bis / von, i / (n - 1)));
    return T;
}

//------------------------------------------------------------------------------------------------
function huellkurve(t: number, v: TBebenVorgabe): number {
    //--------------------------------------------------------------------------------------------
    // Anstieg (t/t1)², dann 1, danach Abklingen auf exp(-3) = 5 % am Ende
    const t2 = v.t_anstieg + v.t_stark;
    if (t < v.t_anstieg) return (t / v.t_anstieg) * (t / v.t_anstieg);
    if (t <= t2) return 1.0;
    return Math.exp(-3.0 * (t - t2) / (v.dauer - t2));
}

//------------------------------------------------------------------------------------------------
function verschiebung(a: number[], dt: number): { v: number, u: number[] } {
    //--------------------------------------------------------------------------------------------
    // Bodenverschiebung und Geschwindigkeit am Ende, exakt für linear veränderliche Beschleunigung im Zeitschritt
    const u = [0.0];
    let v = 0.0;
    for (let i = 1; i < a.length; i++) {
        u.push(u[i - 1] + v * dt + (2.0 * a[i - 1] + a[i]) * dt * dt / 6.0);
        v += (a[i - 1] + a[i]) * dt / 2.0;
    }
    return { v: v, u: u };
}

//------------------------------------------------------------------------------------------------
function grundlinie_korrigieren(a: number[], form0: number[], form1: number[], dt: number) {
    //--------------------------------------------------------------------------------------------
    // zieht c0·form0 + c1·form1 ab, sodass Geschwindigkeit und Verschiebung am Ende null sind
    const n = a.length - 1;
    const ende = verschiebung(a, dt);
    const ende0 = verschiebung(form0, dt);
    const ende1 = verschiebung(form1, dt);
    const det = ende0.v * ende1.u[n] - ende1.v * ende0.u[n];
    const c0 = (ende.v * ende1.u[n] - ende1.v * ende.u[n]) / det;
    const c1 = (ende0.v * ende.u[n] - ende.v * ende0.u[n]) / det;
    for (let i = 0; i <= n; i++) a[i] -= c0 * form0[i] + c1 * form1[i];
}

//------------------------------------------------------------------------------------------------
export function spektralwert(a: number[], dt: number, T: number): number {
    //--------------------------------------------------------------------------------------------
    // Pseudo-Spektralbeschleunigung ω²·max|q| des Schwingers mit 5 % Dämpfung (Nigam-Jennings). Kurze Perioden brauchen
    // Zwischenschritte (mindestens 20 je Periode), sonst fehlt die Spitze der Antwort
    const omega = 2.0 * Math.PI / T;
    const teile = Math.max(1, Math.ceil(20.0 * dt / T));
    const [A, B, C, D, Ap, Bp, Cp, Dp] = nj_koeffizienten(omega, BEBEN_XI, dt / teile);
    let q = 0.0, qp = 0.0, q_max = 0.0;
    for (let i = 1; i < a.length; i++) {
        const delta = (a[i] - a[i - 1]) / teile;
        for (let k = 0; k < teile; k++) {
            const p0 = -(a[i - 1] + k * delta);
            const p1 = p0 - delta;
            const q_neu = A * q + B * qp + C * p0 + D * p1;
            qp = Ap * q + Bp * qp + Cp * p0 + Dp * p1;
            q = q_neu;
            if (Math.abs(q) > q_max) q_max = Math.abs(q);
        }
    }
    return omega * omega * q_max;
}

//------------------------------------------------------------------------------------------------
function betrag_max(a: number[]): number {
    //--------------------------------------------------------------------------------------------
    let max = 0.0;
    for (const x of a) max = Math.max(max, Math.abs(x));
    return max;
}

//------------------------------------------------------------------------------------------------
export function beben_verlauf_pruefen(a: number[], dt: number, ziel: TZielspektrum, T_von: number, T_bis: number): TBebenPruefung {
    //--------------------------------------------------------------------------------------------
    // Regeln b und c aus EN 1998-1, 3.2.3.1.2(4), hier für einen einzelnen Verlauf
    const e: TBebenPruefung = { a_max: betrag_max(a), a_soll: ziel(0.0), min: Infinity, T_min: 0.0, max: 0.0, regel_b: false, regel_c: false };
    for (const T of perioden_log(T_von, T_bis, N_PRUEFUNG)) {
        const verhaeltnis = spektralwert(a, dt, T) / ziel(T);
        if (verhaeltnis < e.min) {
            e.min = verhaeltnis;
            e.T_min = T;
        }
        e.max = Math.max(e.max, verhaeltnis);
    }
    e.regel_b = e.a_max >= e.a_soll;
    e.regel_c = e.min >= BEBEN_ANTEIL;
    return e;
}

//------------------------------------------------------------------------------------------------
export function beben_verlauf_erzeugen(v: TBebenVorgabe, ziel: TZielspektrum): TBebenVerlauf {
    //--------------------------------------------------------------------------------------------
    const dt = BEBEN_DT;
    const nt = Math.round(v.dauer / dt) + 1;
    const t: number[] = [], form0: number[] = [], form1: number[] = [];
    for (let i = 0; i < nt; i++) {
        t.push(Number((i * dt).toFixed(4)));
        form0.push(huellkurve(t[i], v));
        form1.push(form0[i] * t[i] / v.dauer);
    }

    // Sinusschwingungen mal Hüllkurve; Startwerte der Amplituden aus der spektralen Leistungsdichte
    const T = perioden_log(v.T_min, v.T_max, N_PERIODEN);
    const zufall = zufallszahlen(v.startzahl);
    const schwingung: Float64Array[] = [];
    const amplitude: number[] = [];
    const soll: number[] = [];
    for (let k = 0; k < N_PERIODEN; k++) {
        const omega = 2.0 * Math.PI / T[k];
        const phase = 2.0 * Math.PI * zufall();
        const s = new Float64Array(nt);
        for (let i = 0; i < nt; i++) s[i] = form0[i] * Math.sin(omega * t[i] + phase);
        schwingung.push(s);
        soll.push(ziel(T[k]));
        const G = 2.0 * BEBEN_XI / (Math.PI * omega) * (soll[k] / R_SPITZE) ** 2;
        const d_omega = omega * Math.log(v.T_max / v.T_min) / (N_PERIODEN - 1);
        amplitude.push(Math.sqrt(2.0 * G * d_omega));
    }

    // Iteration. Sie konvergiert nicht streng, deshalb zählt der beste Durchlauf: der mit der kleinsten mittleren
    // Abweichung, nachdem er (rechnerisch) auf die Regeln b und c angehoben wurde
    let bestes: number[] = [];
    let beste_abweichung = Infinity;
    for (let iter = 0; iter <= N_ITERATIONEN; iter++) {
        const a: number[] = new Array(nt).fill(0.0);
        for (let k = 0; k < N_PERIODEN; k++) {
            const s = schwingung[k];
            for (let i = 0; i < nt; i++) a[i] += amplitude[k] * s[i];
        }
        grundlinie_korrigieren(a, form0, form1, dt);

        const verhaeltnis: number[] = [];
        let min = Infinity;
        for (let k = 0; k < N_PERIODEN; k++) {
            verhaeltnis.push(spektralwert(a, dt, T[k]) / soll[k]);
            if (T[k] >= v.T_von && T[k] <= v.T_bis) min = Math.min(min, verhaeltnis[k]);
        }
        const faktor = Math.max(1.0, BEBEN_ANTEIL / min, ziel(0.0) / betrag_max(a));
        let summe = 0.0;
        for (let k = 0; k < N_PERIODEN; k++) summe += (faktor * verhaeltnis[k] - 1.0) ** 2;
        const abweichung = Math.sqrt(summe / N_PERIODEN);
        if (abweichung < beste_abweichung) {
            beste_abweichung = abweichung;
            bestes = a;
        }
        for (let k = 0; k < N_PERIODEN; k++) amplitude[k] /= verhaeltnis[k];
    }

    // auf die Regeln b und c anheben; 0,05 % mehr, damit sie auch nach dem Runden auf 5 Stellen eingehalten sind
    let faktor = 1.0;
    if (v.anheben) {
        const p = beben_verlauf_pruefen(bestes, dt, ziel, v.T_von, v.T_bis);
        const noetig = Math.max(BEBEN_ANTEIL / p.min, p.a_soll / p.a_max);
        if (noetig > 1.0) faktor = noetig * 1.0005;
    }
    const a = bestes.map((x) => Number((faktor * x).toPrecision(5)));
    const u = verschiebung(bestes, dt).u.map((x) => Number((faktor * x).toPrecision(5)));
    u[nt - 1] = 0.0;                     // bis auf Rundungsfehler schon null
    return { t: t, a: a, u: u, faktor: faktor };
}
