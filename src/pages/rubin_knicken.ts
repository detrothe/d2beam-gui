// Knicklasten von Systemen mit Rubin-Stäben (Entwurf doku/entwurf/rubinstab_entwurf.md, Stufe 2, Theorie-Handbuch 12.3)
//
// Beim Rubin-Stab hängt die Steifigkeit nichtlinear vom Lastfaktor α ab, K(α·N)·v = 0 ist kein gewöhnliches Eigenwertproblem.
// Nach Wittrick und Williams liegen unter α genau
//      J(α) = (negative Pivots von K(α·N)) + Σ (Knicklasten der einzelnen Stäbe unter α bei festgehaltenen Enden)
// Knicklasten. Der n-te Eigenwert liegt dort, wo J von n − 1 auf n springt, er wird eingeschachtelt. So geht keiner verloren,
// auch kein doppelter und keiner, bei dem sich nur ein Stab zwischen seinen Knoten bewegt.
// Die anderen Stabtypen gehen mit K − α·K_σ ein.
//
// Genauso findet das Verfahren die Eigenfrequenzen: α ist dann ω², statt K_σ steht die Massenmatrix der anderen Stabtypen, und die
// Rubin-Stäbe liefern ihre dynamische Steifigkeit K(ω²) (dyn_stab in rubinstab.ts).

import { anzahl_eigenwerte_unter } from './eigen_kontrolle';
import { gauss } from './gauss';

// Rubin-Stab, wie ihn dieses Modul braucht
export interface TKnickStab {
    lm: number[];
    neqeG: number;
    innere_fg: number;                                              // Freiheitsgrade je Zwischenpunkt: 2 = w und φ, 3 = u, w und φ
    knick_fest(alpha: number): number;                              // Knicklasten unter α bei festgehaltenen Enden
    knick_schub(alpha: number): boolean;                            // Druckkraft an der Grenze 0,99·GA_s
    knick_teile(alpha: number): number;                             // Teile für die Knickfigur
    knick_matrix(alpha: number, teile: number): number[][];         // Element-FG, danach die Zwischenpunkte
}

export interface TKnickform {
    alpha: number;                  // Infinity = keine Knicklast
    schub: boolean;                 // der Wert ist die Grenze 0,99·GA_s eines Stabes
    u: number[];                    // Knickfigur an den Freiheitsgraden des Systems
    teile: number[];                // je Rubin-Stab
    stab: number[][];               // je Rubin-Stab: Element-FG, danach die Zwischenpunkte
}

const ALPHA_MAX = 1.0e12;           // darüber gilt: keine Knicklast
const ALPHA_MIN = 1.0e-12;
const GENAU = 1.0e-11;              // relative Breite der Einschachtelung
const GLEICH = 1.0e-7;              // Eigenwerte gelten als gleich, die Knickfiguren werden orthogonalisiert

//---------------------------------------------------------------------------------------------------------------
// K, S: Steifigkeit und K_σ aller anderen Elemente (mit den festgehaltenen Freiheitsgraden fest), druck: gibt es Druckkräfte?
export function rubin_knicklasten(staebe: TKnickStab[], K: number[][], S: number[][], fest: Set<number>, neq: number, anzahl: number,
    druck: boolean, alpha_max = ALPHA_MAX): TKnickform[] {
    //-----------------------------------------------------------------------------------------------------------

    const unten: number[] = new Array(anzahl).fill(0.0);
    const oben: number[] = new Array(anzahl).fill(Infinity);
    const null_matrix: number[][] = Array.from(Array(neq), () => new Array(neq).fill(0.0));

    // J(α), sobald feststeht, dass es mindestens anzahl ist, wird nicht weiter gezählt
    const zaehlen = (alpha: number): number => {
        let J = 0;
        for (const st of staebe) {
            J += st.knick_fest(alpha);
            if (J >= anzahl) return J;
        }
        const A = system_matrix(staebe, K, S, fest, neq, alpha, new Array(staebe.length).fill(1));
        return J + anzahl_eigenwerte_unter(A, null_matrix, 0.0, neq);
    };
    const pruefen = (alpha: number): number => {
        const J = zaehlen(alpha);
        for (let n = 0; n < anzahl; n++) {
            if (J > n) oben[n] = Math.min(oben[n], alpha);
            else unten[n] = Math.max(unten[n], alpha);
        }
        return J;
    };

    if (druck) {
        let alpha = 1.0;
        while (alpha < alpha_max && pruefen(alpha) < anzahl) alpha *= 4.0;
        for (let n = 0; n < anzahl; n++) {
            while (oben[n] < Infinity && oben[n] > ALPHA_MIN && oben[n] - unten[n] > GENAU * oben[n]) {
                let mitte = 0.5 * (unten[n] + oben[n]);
                if (unten[n] === 0.0) mitte = 0.1 * oben[n];
                pruefen(mitte);
            }
        }
    }

    const formen: TKnickform[] = [];
    const gruppe: { alpha: number, skal: number[], y: number[] }[] = [];     // frühere Figuren mit (fast) gleichem Eigenwert
    for (let n = 0; n < anzahl; n++) {
        if (oben[n] === Infinity) {
            formen.push({ alpha: Infinity, schub: false, u: new Array(neq).fill(0.0), teile: [], stab: [] });
            continue;
        }
        const alpha = 0.5 * (unten[n] + oben[n]);
        if (gruppe.length > 0 && alpha > gruppe[0].alpha * (1.0 + GLEICH)) gruppe.length = 0;
        if (gruppe.length > 0) {
            // dieselbe Teilung und Matrix wie bei der ersten Figur der Gruppe
            formen.push(knickform(staebe, K, S, fest, neq, gruppe[0].alpha, gruppe));
        } else {
            formen.push(knickform(staebe, K, S, fest, neq, alpha, gruppe));
        }
        formen[n].alpha = alpha;
    }
    return formen;
}

//---------------------------------------------------------------------------------------------------------------
// K(α) des Systems, hinter den neq Freiheitsgraden die Zwischenpunkte der geteilten Rubin-Stäbe.
// groesse: je Zeile der größte Betrag der einzelnen Beiträge
function system_matrix(staebe: TKnickStab[], K: number[][], S: number[][], fest: Set<number>, neq: number, alpha: number, teile: number[],
    groesse: number[] = []): number[][] {
    let gesamt = neq;
    for (let s = 0; s < staebe.length; s++) gesamt += staebe[s].innere_fg * (teile[s] - 1);
    const A: number[][] = Array.from(Array(gesamt), () => new Array(gesamt).fill(0.0));
    for (let i = 0; i < gesamt; i++) groesse.push(0.0);
    for (let i = 0; i < neq; i++) {
        for (let j = 0; j < neq; j++) {
            A[i][j] = K[i][j] - alpha * S[i][j];
            groesse[i] = Math.max(groesse[i], Math.abs(K[i][j]), Math.abs(alpha * S[i][j]));
        }
    }
    let innen = neq;
    for (let s = 0; s < staebe.length; s++) {
        const Ke = staebe[s].knick_matrix(alpha, teile[s]);
        const platz = plaetze(staebe[s], fest, innen, teile[s]);
        for (let i = 0; i < platz.length; i++) {
            if (platz[i] < 0) continue;
            for (let j = 0; j < platz.length; j++) {
                groesse[platz[i]] = Math.max(groesse[platz[i]], Math.abs(Ke[i][j]));     // auch die festgehaltenen Spalten
                if (platz[j] >= 0) A[platz[i]][platz[j]] += Ke[i][j];
            }
        }
        innen += staebe[s].innere_fg * (teile[s] - 1);
    }
    return A;
}

// Nummern der Freiheitsgrade eines Rubin-Stabes im System, -1 = festgehalten
function plaetze(st: TKnickStab, fest: Set<number>, innen: number, teile: number): number[] {
    const platz: number[] = [];
    for (let i = 0; i < st.neqeG; i++) {
        const ieq = st.lm[i];
        if (ieq < 0 || fest.has(ieq)) platz.push(-1);
        else platz.push(ieq);
    }
    for (let i = 0; i < st.innere_fg * (teile - 1); i++) platz.push(innen + i);
    return platz;
}

//---------------------------------------------------------------------------------------------------------------
// Knickfigur mit inverser Iteration. Jeder Rubin-Stab wird so geteilt, dass kein Teil allein knicken kann, dann erscheint jede
// Figur an den Freiheitsgraden
function knickform(staebe: TKnickStab[], K: number[][], S: number[][], fest: Set<number>, neq: number, alpha: number,
    gruppe: { alpha: number, skal: number[], y: number[] }[]): TKnickform {
    //-----------------------------------------------------------------------------------------------------------

    const teile = staebe.map((st) => st.knick_teile(alpha));
    const groesse: number[] = [];
    const A = system_matrix(staebe, K, S, fest, neq, alpha, teile, groesse);
    const n = A.length;

    // Verschiebungen und Verdrehungen vergleichbar machen. Maßstab ist der größte Betrag der einzelnen Beiträge zu einer Zeile, nicht
    // die Diagonale von A: sie kann beim Eigenwert gerade null sein (z. B. Mitte eines beidseitig eingespannten Stabes)
    const skal: number[] = [];
    for (let i = 0; i < n; i++) {
        if (gruppe.length > 0) skal.push(gruppe[0].skal[i]);
        else if (groesse[i] > 0.0) skal.push(1.0 / Math.sqrt(groesse[i]));
        else skal.push(1.0);
    }
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] *= skal[i] * skal[j];
    }

    let y: number[] = [];
    for (let i = 0; i < n; i++) y.push(1.0 + 0.5 * Math.sin(12.9898 * (i + 1) + gruppe.length));     // enthält jede Figur
    for (let iter = 0; iter < 6; iter++) {
        orthogonal(y, gruppe);
        const B = A.map((zeile) => zeile.slice());
        const x = y.slice();
        if (gauss(n, B, x) !== 0) {                     // genau getroffen: ein wenig daneben rechnen
            for (let i = 0; i < n; i++) A[i][i] += 1.0e-13;
            continue;
        }
        y = x;
        orthogonal(y, gruppe);
        let norm = 0.0;
        for (const wert of y) norm += wert * wert;
        norm = Math.sqrt(norm);
        for (let i = 0; i < n; i++) y[i] /= norm;
    }
    gruppe.push({ alpha, skal, y });

    const v: number[] = [];
    let groesster = 0.0;
    for (let i = 0; i < n; i++) {
        v.push(y[i] * skal[i]);
        groesster = Math.max(groesster, Math.abs(v[i]));
    }
    for (let i = 0; i < n; i++) {
        v[i] /= groesster;
        if (Math.abs(v[i]) < 1.0e-9) v[i] = 0.0;        // Rundung: der Knoten bewegt sich nicht
    }

    const stab: number[][] = [];
    let innen = neq;
    let schub = false;
    for (let s = 0; s < staebe.length; s++) {
        const platz = plaetze(staebe[s], fest, innen, teile[s]);
        const werte: number[] = [];
        for (const p of platz) {
            if (p < 0) werte.push(0.0);
            else werte.push(v[p]);
        }
        stab.push(werte);
        innen += staebe[s].innere_fg * (teile[s] - 1);
        if (staebe[s].knick_schub(alpha * (1.0 + 1.0e-6))) schub = true;
    }
    return { alpha, schub, u: v.slice(0, neq), teile, stab };
}

// Anteile der früheren Figuren mit gleichem Eigenwert abziehen
function orthogonal(y: number[], gruppe: { y: number[] }[]) {
    for (const g of gruppe) {
        let summe = 0.0;
        for (let i = 0; i < y.length; i++) summe += y[i] * g.y[i];
        for (let i = 0; i < y.length; i++) y[i] -= summe * g.y[i];
    }
}
