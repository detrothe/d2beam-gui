// Antwortspektrum (Entwurf doku/entwurf/antwortspektrum_entwurf.md), Schritt 1: gewähltes Spektrum mit seinen
// Parametern, Quelle der Standortwerte, Datei. Eingabe im Tab Dynamik (components/dr-antwortspektrum.ts).
// Die Rechnung (Ersatzkraftverfahren, multimodal) folgt in den Schritten 2 und 3.

import { SPEKTREN, spektrum_zu } from './spektren/liste';
import { mit_vorgaben, type TRichtung, type TSpektrum, type TWerte } from './spektren/spektrum';

export class TAntwortspektrum {
    id = SPEKTREN[0].id;                  // gewähltes Spektrum
    werte: Record<string, TWerte> = {};   // Parameter je Spektrum (beim Umschalten bleibt die Eingabe erhalten)
    quelle_text = '';                     // z. B. „GFZ Erdbebenzonenabfrage, Darmstadt“
    quelle_datum = '';                    // Datum der Abfrage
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
    if (!p && a.quelle_text === '' && a.quelle_datum === '') return undefined;
    return { id: a.id, p: s ? spektrum_werte(s) : { ...(p ?? {}) }, quelle_text: a.quelle_text, quelle_datum: a.quelle_datum };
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
