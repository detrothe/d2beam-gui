// Antwortspektrum (Entwurf doku/entwurf/antwortspektrum_entwurf.md), Schritt 1: gewähltes Spektrum mit seinen
// Parametern, Quelle der Standortwerte, Datei. Eingabe im Tab Dynamik (components/dr-antwortspektrum.ts).
// Schritt 2: Einstellungen des Ersatzkraftverfahrens (Rechnung in ersatzkraft.ts).
// Schritt 3: Einstellungen des multimodalen Verfahrens (Rechnung in multimodal.ts und rechnen.ts).

import { SPEKTREN, spektrum_zu } from './spektren/liste';
import { mit_vorgaben, type TRichtung, type TSpektrum, type TWerte } from './spektren/spektrum';

export class TAntwortspektrum {
    id = SPEKTREN[0].id;                  // gewähltes Spektrum
    werte: Record<string, TWerte> = {};   // Parameter je Spektrum (beim Umschalten bleibt die Eingabe erhalten)
    quelle_text = '';                     // z. B. „GFZ Erdbebenzonenabfrage, Darmstadt“
    quelle_datum = '';                    // Datum der Abfrage
    // Ersatzkraftverfahren (vereinfachtes Antwortspektrumverfahren), Richtung x
    ersatz_aktiv = false;                 // bei der Rechnung (Dynamik) Kräfte ermitteln und Lastfall E anlegen
    ersatz_verteilung: 'eigenform' | 'linear' = 'eigenform';   // s_i aus der Grundeigenform oder Höhe über dem Fußpunkt
    ersatz_lambda = '1.0';                // Korrekturbeiwert λ: '1.0' oder '0.85'
    ersatz_T1 = '';                       // T_1 von Hand in s, '' = aus der Eigenwertberechnung
    ersatz_lf = 0;                        // Nummer des angelegten Lastfalls E, 0 = noch keiner
    // multimodales Antwortspektrumverfahren, Richtung x
    modal_aktiv = false;
    modal_ueberlagerung: 'CQC' | 'SRSS' = 'CQC';
    modal_xi = '5';                       // Dämpfungsgrad in % für die CQC
    modal_grund_art: 'keiner' | 'lastfall' | 'kombination' = 'keiner';   // Grundzustand, um den ±E gilt
    modal_grund_nr = 1;
}

export let antwortspektrum = new TAntwortspektrum();

/** gewähltes Spektrum; unbekannte id (neuere Datei): undefined */
export function spektrum_gewaehlt(): TSpektrum | undefined {
    return spektrum_zu(antwortspektrum.id);
}

/** Parameterwerte des Spektrums s (mit Vorgaben ergänzt) */
export function spektrum_werte(s: TSpektrum): TWerte {
    return mit_vorgaben(s, antwortspektrum.werte[s.id]);
}

/** S_d(T) des gewählten Spektrums in m/s², NaN ohne gültiges Spektrum */
export function sd_gewaehlt(T: number, richtung: TRichtung = 'h'): number {
    const s = spektrum_gewaehlt();
    if (!s || !s.richtungen.includes(richtung)) return NaN;
    const p = spektrum_werte(s);
    if (s.pruefen(p).length > 0) return NaN;
    return s.sd(T, p, richtung);
}

//------------------------------------------------------------------------------------------------
export function antwortspektrum_fuer_datei(): any | undefined {
    //--------------------------------------------------------------------------------------------
    // nur wenn etwas eingegeben wurde (alte Dateien bleiben gleich); gespeichert wird nur das gewählte Spektrum
    const a = antwortspektrum;
    const s = spektrum_gewaehlt();
    const p = a.werte[a.id];
    if (!p && a.quelle_text === '' && a.quelle_datum === '' && !a.ersatz_aktiv && a.ersatz_lf === 0 && !a.modal_aktiv) return undefined;
    return {
        id: a.id, p: s ? spektrum_werte(s) : { ...(p ?? {}) }, quelle_text: a.quelle_text, quelle_datum: a.quelle_datum,
        ersatzkraft: { aktiv: a.ersatz_aktiv, verteilung: a.ersatz_verteilung, lambda: a.ersatz_lambda, T1: a.ersatz_T1, lf: a.ersatz_lf },
        multimodal: { aktiv: a.modal_aktiv, ueberlagerung: a.modal_ueberlagerung, xi: a.modal_xi, grund_art: a.modal_grund_art, grund_nr: a.modal_grund_nr },
    };
}

//------------------------------------------------------------------------------------------------
export function antwortspektrum_aus_datei(d: any) {
    //--------------------------------------------------------------------------------------------
    // ab Dateiversion 12, fehlt = Standard
    const a = new TAntwortspektrum();
    if (d && typeof d === 'object') {
        if (typeof d.id === 'string' && d.id !== '') a.id = d.id;
        if (d.p && typeof d.p === 'object') {
            const p: TWerte = {};
            for (const [k, v] of Object.entries(d.p)) p[k] = String(v);
            a.werte[a.id] = p;
        }
        a.quelle_text = String(d.quelle_text ?? '');
        a.quelle_datum = String(d.quelle_datum ?? '');
        const e = d.ersatzkraft;
        if (e && typeof e === 'object') {
            a.ersatz_aktiv = e.aktiv === true;
            a.ersatz_verteilung = e.verteilung === 'linear' ? 'linear' : 'eigenform';
            a.ersatz_lambda = e.lambda === '0.85' ? '0.85' : '1.0';
            a.ersatz_T1 = String(e.T1 ?? '');
            a.ersatz_lf = Number.isInteger(e.lf) && e.lf > 0 ? e.lf : 0;
        }
        const m = d.multimodal;
        if (m && typeof m === 'object') {
            a.modal_aktiv = m.aktiv === true;
            a.modal_ueberlagerung = m.ueberlagerung === 'SRSS' ? 'SRSS' : 'CQC';
            a.modal_xi = String(m.xi ?? '5');
            a.modal_grund_art = m.grund_art === 'lastfall' || m.grund_art === 'kombination' ? m.grund_art : 'keiner';
            a.modal_grund_nr = Number.isInteger(m.grund_nr) && m.grund_nr > 0 ? m.grund_nr : 1;
        }
    }
    antwortspektrum = a;
}

//------------------------------------------------------------------------------------------------
export function antwortspektrum_loeschen() {
    //--------------------------------------------------------------------------------------------
    antwortspektrum = new TAntwortspektrum();
}

//------------------------------------------------------------------------------------------------
export function antwortspektrum_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_antwortspektrum') as any;
    el?.aktualisieren?.();
}
