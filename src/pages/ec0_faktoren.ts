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
        const leit = j === e.leit && s !== '6.12' && s !== 'quasi';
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
