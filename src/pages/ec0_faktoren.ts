// Faktoren nach EC 0 (Stufe 7, Schritt 3): Lastfaktoren einer Kombination aus den Kategorien und ψ-Werten der
// Lastfälle (lastfall_kategorien.ts) für eine Bemessungssituation nach EN 1990, 6.4.3 und 6.5.3:
//
//   6.10  ständig/vorübergehend   Σ γ_G G + γ_P P + γ_Q Q_1 + Σ γ_Q ψ0,i Q_i
//   6.11  außergewöhnlich         Σ G + P + A_d + ψ1,1 (oder ψ2,1) Q_1 + Σ ψ2,i Q_i
//   6.12  Erdbeben                Σ G + P + A_Ed + Σ ψ2,i Q_i
//   charakteristisch              Σ G + P + Q_1 + Σ ψ0,i Q_i
//   häufig                        Σ G + P + ψ1,1 Q_1 + Σ ψ2,i Q_i
//   quasi-ständig                 Σ G + P + Σ ψ2,i Q_i
//
// Lastfälle ohne Kategorie bleiben unverändert. Nicht gewählte veränderliche Lastfälle (z. B. das andere Mitglied
// einer Gruppe) und nicht gewählte außergewöhnliche/Erdbeben-Lastfälle sind nicht beteiligt (Faktor 0).
// Lastfälle, die schon im Bauablauf bis zum Ausgangszustand stehen, sind in der Kombination nicht noch einmal
// beteiligt; dafür trägt der Faktor auf den Bauablauf γ_G (ständige) bzw. γ_Q (veränderliche) in 6.10, sonst 1.

import { kategorie } from './lastfall_kategorien';

export type TSituation = '6.10' | '6.11' | '6.12' | 'char' | 'haeufig' | 'quasi';
export type TArt = '' | 'G' | 'P' | 'Q' | 'A' | 'AE';

/** Art der Einwirkung aus der Kategorie: ständig, Vorspannung, veränderlich, außergewöhnlich, Erdbeben */
export function kategorie_art(kuerzel: string): TArt {
    const k = kategorie(kuerzel).kuerzel;
    if (k === '' || k === 'G' || k === 'P' || k === 'A' || k === 'AE') return k as TArt;
    return 'Q';
}

export interface TEc0Eingabe {
    situation: TSituation;
    kategorien: string[];                              // je Lastfall
    psi: ([number, number, number] | null)[];          // je Lastfall
    leit: number;                                      // Leiteinwirkung (Lastfall-Index) oder -1
    leit_menge?: boolean[];                            // statt leit: alle Lastfälle der Leiteinwirkung
    beteiligt: boolean[];                              // je Lastfall: veränderliche, A und AE nur wenn true
    gamma_G: number;
    gamma_Q: number;
    gamma_P: number;
    psi_leit_611: 1 | 2;                               // 6.11: ψ1 oder ψ2 für die Leiteinwirkung
    im_bauablauf: boolean[];                           // je Lastfall: steht schon im Bauablauf
}

export interface TEc0Ergebnis {
    faktoren: (number | null)[];                       // null = Lastfall ohne Kategorie, unverändert lassen
    faktor_bau: number;
    faktor_bau_q: number;
    fehlende_psi: number[];                            // veränderliche Lastfälle ohne ψ-Werte (Faktor 0)
}

export function ec0_faktoren(e: TEc0Eingabe): TEc0Ergebnis {
    const s = e.situation;
    const fehlende_psi: number[] = [];
    const faktoren = e.kategorien.map((kat, j): number | null => {
        const art = kategorie_art(kat);
        if (art === '') return null;
        if (e.im_bauablauf[j]) return 0.0;
        if (art === 'G') return s === '6.10' ? e.gamma_G : 1.0;
        if (art === 'P') return s === '6.10' ? e.gamma_P : 1.0;
        if (art === 'A') return s === '6.11' && e.beteiligt[j] ? 1.0 : 0.0;
        if (art === 'AE') return s === '6.12' && e.beteiligt[j] ? 1.0 : 0.0;
        // veränderlich
        if (!e.beteiligt[j]) return 0.0;
        const psi = e.psi[j];
        if (!psi) { fehlende_psi.push(j); return 0.0; }
        const leit = (e.leit_menge ? e.leit_menge[j] : j === e.leit) && s !== '6.12' && s !== 'quasi';
        switch (s) {
            case '6.10': return e.gamma_Q * (leit ? 1.0 : psi[0]);
            case '6.11': return leit ? psi[e.psi_leit_611] : psi[2];
            case '6.12': return psi[2];
            case 'char': return leit ? 1.0 : psi[0];
            case 'haeufig': return leit ? psi[1] : psi[2];
            case 'quasi': return psi[2];
        }
    });
    return {
        faktoren,
        faktor_bau: s === '6.10' ? e.gamma_G : 1.0,
        faktor_bau_q: s === '6.10' ? e.gamma_Q : 1.0,
        fehlende_psi,
    };
}

/** Faktor als Text für die Tabelle (Zahlenfeld mit Dezimalpunkt), 0 = leer (nicht beteiligt) */
export function faktor_text(f: number): string {
    if (f === 0) return '';
    return String(Math.round(f * 1e6) / 1e6);
}

/**
 * Schlüssel der Einwirkung je Lastfall: Lastfälle mit gleichem Namen in der Spalte Einwirkung sind eine Einwirkung,
 * ohne Namen bildet eine Gruppe eine Einwirkung (Wind von links / von rechts), sonst jeder Lastfall für sich.
 */
export function einwirkung_schluessel(j: number, gruppen: string[], einwirkungen: string[]): string {
    if (einwirkungen[j]) return 'E:' + einwirkungen[j];
    if (gruppen[j]) return 'G:' + gruppen[j];
    return 'L:' + j;
}

/** Leitmenge zum Lastfall leit: alle Lastfälle derselben Einwirkung (für eine einzelne Kombination) */
export function leit_menge(leit: number, gruppen: string[], einwirkungen: string[]): boolean[] {
    const n = gruppen.length;
    if (leit < 0) return new Array(n).fill(false);
    const k = einwirkung_schluessel(leit, gruppen, einwirkungen);
    return Array.from({ length: n }, (_, j) => einwirkung_schluessel(j, gruppen, einwirkungen) === k);
}

//---------------------------------------------------------------------------------------------------------------
// Schritt 4: automatische Kombinatorik. Alle Kombinationen einer Bemessungssituation aus den gewählten Lastfällen:
//
// - Einheiten der Aufzählung: jeder veränderliche Lastfall ohne Gruppe mit „aus“ und „an“, jede Gruppe mit „aus“
//   oder genau einem ihrer Lastfälle (Lastfälle einer Gruppe schließen sich aus).
// - Einwirkungen (Spalte Einwirkung, sonst Gruppe, sonst der Lastfall): Die Lastfälle einer benannten Einwirkung
//   werden immer einzeln an und aus geschaltet (feldweise Anordnung). Mit ein_aus = false muss jede Einwirkung
//   mit mindestens einem Lastfall beteiligt sein, Einheiten ohne benannte Einwirkung sind dann immer an.
// - Für jede Auswahl ist jede aktive Einwirkung einmal Leiteinwirkung, mit allen ihren aktiven Lastfällen
//   (6.10, 6.11, charakteristisch, häufig); in 6.12 und quasi-ständig gibt es keine Leiteinwirkung.
// - 6.11: je gewähltem außergewöhnlichem Lastfall eigene Kombinationen (nicht zwei gleichzeitig), 6.12 ebenso je
//   Erdbebenlastfall.
// - 6.10 mit guenstig_auch: jede Kombination zusätzlich mit γ_G = 1,0 (ständige Lasten günstig).
// Gleiche Faktorvektoren werden nur einmal erzeugt.

export interface TEc0Variante {
    faktoren: (number | null)[];
    leit: number;                  // ein Lastfall der Leiteinwirkung oder -1
    leit_text: string;             // Leiteinwirkung für die Bezeichnung: Name der Einwirkung bzw. „Lf j“, '' = keine
    a: number;                     // außergewöhnlicher bzw. Erdbebenlastfall oder -1
    guenstig: boolean;
}

export interface TEc0Kombinatorik {
    situation: TSituation;
    kategorien: string[];
    psi: ([number, number, number] | null)[];
    gruppen: string[];
    einwirkungen: string[];
    auswahl: boolean[];            // je Lastfall: veränderliche bzw. A/AE berücksichtigen
    ein_aus: boolean;
    guenstig_auch: boolean;
    gamma_G: number;
    gamma_Q: number;
    gamma_P: number;
    psi_leit_611: 1 | 2;
    im_bauablauf: boolean[];
}

export const EC0_MAX_KOMBINATIONEN = 500;

/** alle Varianten; null, wenn es mehr als EC0_MAX_KOMBINATIONEN würden */
export function ec0_varianten(e: TEc0Kombinatorik): TEc0Variante[] | null {
    const n = e.kategorien.length;
    const art = e.kategorien.map(kategorie_art);
    const s = e.situation;
    const ew = (j: number) => einwirkung_schluessel(j, e.gruppen, e.einwirkungen);

    // Einheiten der veränderlichen Lastfälle (Lastfälle aus dem Bauablauf kommen nicht noch einmal dazu)
    const einheiten: number[][] = [];          // je Einheit die Möglichkeiten: -1 = aus, sonst Lastfall
    const gruppe_einheit = new Map<string, number>();
    const einwirkungen = new Set<string>();    // alle beteiligten Einwirkungen
    for (let j = 0; j < n; j++) {
        if (art[j] !== 'Q' || !e.auswahl[j] || e.im_bauablauf[j]) continue;
        einwirkungen.add(ew(j));
        const g = e.gruppen[j];
        if (g && gruppe_einheit.has(g)) { einheiten[gruppe_einheit.get(g)!].push(j); continue; }
        if (g) gruppe_einheit.set(g, einheiten.length);
        einheiten.push([-1, j]);
    }
    // ohne „einzeln an und aus“: Einheiten ohne benannte Einwirkung immer an
    if (!e.ein_aus) for (const m of einheiten) if (!m.slice(1).some((j) => e.einwirkungen[j])) m.shift();
    const a_liste: number[] = [];
    if (s === '6.11' || s === '6.12') {
        for (let j = 0; j < n; j++) if (art[j] === (s === '6.11' ? 'A' : 'AE') && e.auswahl[j] && !e.im_bauablauf[j]) a_liste.push(j);
    }
    if (a_liste.length === 0) a_liste.push(-1);
    const mit_leit = s !== '6.12' && s !== 'quasi';
    const guenstig_liste = s === '6.10' && e.guenstig_auch ? [false, true] : [false];

    // Anzahl vorab abschätzen (ohne Duplikate), damit nichts Riesiges aufgezählt wird
    let anzahl = a_liste.length * guenstig_liste.length;
    for (const m of einheiten) anzahl *= m.length;
    if (mit_leit) anzahl *= Math.max(1, einwirkungen.size);
    if (anzahl > 50 * EC0_MAX_KOMBINATIONEN) return null;

    const ergebnis: TEc0Variante[] = [];
    const gesehen = new Set<string>();
    const wahl = new Array(einheiten.length).fill(0);
    for (; ;) {
        const aktiv = einheiten.map((m, i) => m[wahl[i]]).filter((j) => j >= 0);
        const aktive_ew = [...new Set(aktiv.map(ew))];
        if (e.ein_aus || aktive_ew.length === einwirkungen.size) {
            const leits: (string | null)[] = mit_leit && aktive_ew.length > 0 ? aktive_ew : [null];
            for (const a of a_liste) for (const leit of leits) for (const guenstig of guenstig_liste) {
                const beteiligt = new Array(n).fill(false);
                for (const j of aktiv) beteiligt[j] = true;
                if (a >= 0) beteiligt[a] = true;
                const menge = Array.from({ length: n }, (_, j) => leit !== null && beteiligt[j] && art[j] === 'Q' && ew(j) === leit);
                const erg = ec0_faktoren({
                    situation: s, kategorien: e.kategorien, psi: e.psi, leit: -1, leit_menge: menge, beteiligt,
                    gamma_G: guenstig ? 1.0 : e.gamma_G, gamma_Q: e.gamma_Q, gamma_P: e.gamma_P,
                    psi_leit_611: e.psi_leit_611, im_bauablauf: e.im_bauablauf,
                });
                const schluessel = erg.faktoren.map((f) => f === null ? 'x' : faktor_text(f)).join('|');
                if (gesehen.has(schluessel)) continue;
                gesehen.add(schluessel);
                const l = menge.indexOf(true);
                const leit_text = l < 0 ? '' : e.einwirkungen[l] ? e.einwirkungen[l] : 'Lf ' + (l + 1);
                ergebnis.push({ faktoren: erg.faktoren, leit: l, leit_text, a, guenstig });
                if (ergebnis.length > EC0_MAX_KOMBINATIONEN) return null;
            }
        }
        // nächste Auswahl (Zähler über die Einheiten)
        let i = 0;
        while (i < einheiten.length && ++wahl[i] >= einheiten[i].length) { wahl[i] = 0; i++; }
        if (i >= einheiten.length) break;
    }
    return ergebnis;
}
