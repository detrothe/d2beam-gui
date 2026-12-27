// Massen aus Lasten (Stufe 7, Schritt 2, EN 1998-1, 3.2.4 (2)):
//
//     m = (Σ G_k,j + Σ ψ_E,i · Q_k,i) / g,   ψ_E,i = φ · ψ2,i,   g = 10 m/s²
//
// Es zählen nur Lastfälle mit „liefert Masse“ (Lastfalltabelle), Faktor lastfall_massenfaktor(): 1 für Lastfälle
// ohne ψ-Werte (ständig), φ·ψ2 sonst (Schnee in Deutschland mit ψ2 = 0,5). Massen geben nur die senkrechten Anteile der Lasten (global z, nach unten
// positiv); Lasten in x-Richtung, Momente, Temperatur, Vorspannung usw. geben keine Masse.
//
// - Knotenlasten (auch Einzellasten, die bei der Elementteilung zu Knotenlasten wurden) -> Knotenmasse Pz/g,
//   wirksam in x und z, ohne Drehträgheit.
// - Streckenlasten (art 0: senkrecht auf den Stab, 1: global z, 2: global z auf die Projektion) -> zusätzliche
//   Massenbelegung des Teilelements (mue_last in t/m), über das Element gemittelt (die Resultierende bleibt erhalten;
//   bei Trapezlasten ist die Verteilung innerhalb des Teilelements konstant). Sie geht in die konsistente
//   Massenmatrix ein wie die Masse aus der Wichte.
// - Einzellasten am Rand des elastischen Stabteils (art 6) -> Knotenmassen an den Elementknoten nach dem Hebelgesetz.
//
// Das Eigengewicht aus der Wichte der Querschnitte (die ersten nelem_Balken Einträge von eload) ist schon Masse und
// wird hier übersprungen. Ein negativer Saldo je Knoten oder Element (z. B. Sog) gibt keine Masse.
// Der Bauablauf geht nicht ein: jeder Lastfall zählt einfach (nicht mit den Faktoren der Bauphasen).

import { el } from './rechnen_system';
import { eload, load, nelem_Balken, neloads, nloads, nnodesTotal } from './rechnen_zustand';
import { lastfall_massenfaktor } from './lastfall_kategorien';

const G = 10.0;                       // m/s², wie die Masse aus der Wichte

export let lastmasse_knoten: number[] = [];    // t je FE-Knoten
let lastmasse_element: number[] = [];   // t/m je Teilelement (Balken und Fachwerkstäbe)

/** Massen aus Lasten berechnen und an die Elemente geben (nach initialisiereElementdaten, nur bei Dynamik) */
export function lastmassen_berechnen() {
    lastmasse_knoten = new Array(nnodesTotal).fill(0.0);
    lastmasse_element = new Array(nelem_Balken).fill(0.0);

    for (let i = 0; i < nloads; i++) {
        const f = lastfall_massenfaktor(load[i].lf - 1);
        if (f === 0.0 || load[i].node < 0) continue;
        lastmasse_knoten[load[i].node] += f * load[i].Pz / G;
    }

    for (let i = nelem_Balken; i < neloads; i++) {
        const ld = eload[i];
        const f = lastfall_massenfaktor(ld.lf - 1);
        if (f === 0.0) continue;
        const e = el[ld.element];
        if (!e || ld.element >= nelem_Balken || !(e.sl > 0)) continue;
        const pm = (ld.pL + ld.pR) / 2;                                  // mittlere Last je Meter Stab
        if (ld.art === 0) lastmasse_element[ld.element] += f * pm * e.cosinus / G;
        else if (ld.art === 1) lastmasse_element[ld.element] += f * pm / G;
        else if (ld.art === 2) lastmasse_element[ld.element] += f * pm * Math.abs(e.dx) / (e.sl0 > 0 ? e.sl0 : e.sl) / G;
        else if (ld.art === 6) {                                         // Querlast P im Abstand x vom Elementanfang
            const m = f * ld.P * e.cosinus / G;
            lastmasse_knoten[e.nod1] += m * (1 - ld.x / e.sl);
            lastmasse_knoten[e.nod2] += m * ld.x / e.sl;
        }
    }

    for (let k = 0; k < lastmasse_knoten.length; k++) lastmasse_knoten[k] = Math.max(0.0, lastmasse_knoten[k]);
    for (let ie = 0; ie < nelem_Balken; ie++) {
        lastmasse_element[ie] = Math.max(0.0, lastmasse_element[ie]);
        const e = el[ie];
        if (e?.isActive && typeof e.set_lastmasse === 'function') e.set_lastmasse(lastmasse_element[ie]);
    }
}

/** true, wenn es Massen aus Lasten gibt */
export function hat_lastmassen(): boolean {
    return lastmasse_knoten.some((m) => m > 0.0) || lastmasse_element.some((m) => m > 0.0);
}

/** Summe der Massen aus Lasten in t */
export function summe_lastmassen(): number {
    let s = lastmasse_knoten.reduce((a, b) => a + b, 0.0);
    for (let ie = 0; ie < lastmasse_element.length; ie++) s += lastmasse_element[ie] * (el[ie]?.sl ?? 0.0);
    return s;
}

/** Zeilen für die Ausgabe: Knoten [Nr., m in t], Teilelemente [Name, mue in t/m, m in t] */
export function lastmassen_zeilen(el_name: (ie: number) => string): { knoten: [string, number][], elemente: [string, number, number][] } {
    const knoten: [string, number][] = [];
    for (let k = 0; k < lastmasse_knoten.length; k++) if (lastmasse_knoten[k] > 0.0) knoten.push([String(k + 1), lastmasse_knoten[k]]);
    const elemente: [string, number, number][] = [];
    for (let ie = 0; ie < lastmasse_element.length; ie++) {
        if (lastmasse_element[ie] > 0.0) elemente.push([el_name(ie), lastmasse_element[ie], lastmasse_element[ie] * (el[ie]?.sl ?? 0.0)]);
    }
    return { knoten, elemente };
}
