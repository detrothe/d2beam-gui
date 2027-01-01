// Antwortspektrum (Entwurf doku/entwurf/antwortspektrum_entwurf.md), Schritt 1: gewähltes Spektrum mit seinen
// Parametern, Quelle der Standortwerte, Datei. Eingabe im Tab Dynamik (components/dr-antwortspektrum.ts).
// Schritt 2: Einstellungen des Ersatzkraftverfahrens (Rechnung in ersatzkraft.ts).
// Schritt 3: Einstellungen des multimodalen Verfahrens (Rechnung in multimodal.ts und rechnen.ts).

import { norm_aus_projekt, norm_fuer_projekt, type TEigeneNorm } from './spektren/eigene_normen';
import { SPEKTREN, spektrum_zu } from './spektren/liste';
import { mit_vorgaben, type TRichtung, type TSpektrum, type TWerte } from './spektren/spektrum';

export class TAntwortspektrum {
    id = SPEKTREN[0].id;                  // gewähltes Spektrum
    werte: Record<string, TWerte> = {};   // Parameter je Spektrum (beim Umschalten bleibt die Eingabe erhalten)
    norm: TEigeneNorm | null = null;      // Werte der gewählten eigenen Norm, null = eingebautes Spektrum
    quelle_text = '';                     // z. B. „GFZ Erdbebenzonenabfrage, Darmstadt“
    quelle_datum = '';                    // Datum der Abfrage
    // Ersatzkraftverfahren (vereinfachtes Antwortspektrumverfahren), Richtung x
    ersatz_aktiv = false;                 // bei der Rechnung (Dynamik) Kräfte ermitteln und Lastfall E anlegen
    ersatz_verteilung: 'eigenform' | 'linear' = 'eigenform';   // s_i aus der Grundeigenform oder Höhe über dem Fußpunkt
    ersatz_lambda = '1.0';                // Korrekturbeiwert λ: '1.0' oder '0.85'
    ersatz_T1_art: 'eigenform' | 'u' | 'hand' = 'eigenform';   // T_1 aus der Eigenform, 2√u (EN Gl. 4.9, NA.D.2) oder von Hand
    ersatz_T1 = '';                       // T_1 von Hand in s (nur bei ersatz_T1_art = 'hand')
    ersatz_verfahren: 'en' | 'na_d1' | 'na_d3' = 'en';   // EN 4.3.3.2 oder DIN EN 1998-1/NA Anhang NA.D, Gl. NA.D.1 bzw. NA.D.3
    ersatz_torsion = false;               // NA.D.4(1): Ersatzkräfte um 15 % erhöhen (nur bei NA.D)
    ersatz_lf = 0;                        // Nummer des angelegten Lastfalls E, 0 = noch keiner
    // Vertikalkomponente beim Ersatzkraftverfahren (V3.18.0): F_i = S_dv · m_i, eigener Lastfall; q_v = modal_qv
    ersatz_vertikal = false;
    ersatz_Tv_art: 'eigenform' | 'max' | 'hand' = 'eigenform';   // S_dv bei T_v der Eigenform, Größtwert des Spektrums oder T_v von Hand
    ersatz_Tv = '';                       // T_v von Hand in s
    ersatz_lf_z = 0;                      // Nummer des angelegten Lastfalls E in z, 0 = noch keiner
    // multimodales Antwortspektrumverfahren, Richtung x
    modal_aktiv = false;
    modal_ueberlagerung: 'CQC' | 'SRSS' = 'CQC';
    modal_xi = '5';                       // Dämpfungsgrad in % für die CQC
    modal_grund_art: 'keiner' | 'lastfall' | 'kombination' | 'bauablauf' = 'keiner';   // Grundzustand, um den ±E gilt
    modal_grund_nr = 1;
    modal_vertikal = false;               // Vertikalkomponente (z) dazu (EN 3.2.2.3, 3.2.2.5(5), 4.3.3.5.2)
    modal_qv = '1.0';                     // Verhaltensbeiwert vertikal, beide Verfahren (EN 3.2.2.5(6): im Normalfall ≤ 1,5)
    modal_kombination: '30' | 'SRSS' = '30';   // Richtungen: E_x ⊕ 0,3 E_z bzw. 0,3 E_x ⊕ E_z (4.20/4.22) oder SRSS (4.3.3.5.1(2))
    // Verschiebungen d_s = q_d · d_e (EN 4.3.4) und Stockwerksverschiebung (EN 4.4.3.2), beide Verfahren (stockwerk.ts)
    vs_qd = '';                           // q_d, leer = q des Spektrums
    vs_nu = '';                           // Abminderungsbeiwert ν, leer = nach Norm (stockwerk.ts, nu_norm)
    vs_grenze: '0.005' | '0.0075' | '0.010' = '0.005';   // α nach EN 4.4.3.2(1) a, b, c
    vs_ebenen = '';                       // z der Geschossebenen, leer = alle Knotenhöhen
    vs_qd_b = false;                      // q_d ohne Eingabe: bei T_1 < T_C q_d = 1 + (q − 1) T_C/T_1 (Anhang B, Anmerkung zu 4.3.4)
    vs_elastisch = true;                  // d_s höchstens der Wert aus dem elastischen Spektrum (EN 4.3.4; mit Anhang B: 3-fach, B.11)
    vs_theta_faktor = true;               // bei 0,1 < θ_max ≤ 0,2 Lastfall E bzw. E des multimodalen Verfahrens × 1/(1 − θ_max) (EN 4.4.2.2(3))
}

export let antwortspektrum = new TAntwortspektrum();

/** gewähltes Spektrum; unbekannte id (neuere Datei): undefined */
export function spektrum_gewaehlt(): TSpektrum | undefined {
    return spektrum_zu(antwortspektrum.id, antwortspektrum.norm);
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
    let norm: TEigeneNorm | undefined = undefined;
    if (a.norm) norm = norm_fuer_projekt(a.norm);
    return {
        id: a.id, norm: norm, p: s ? spektrum_werte(s) : { ...(p ?? {}) }, quelle_text: a.quelle_text, quelle_datum: a.quelle_datum,
        ersatzkraft: { aktiv: a.ersatz_aktiv, verteilung: a.ersatz_verteilung, lambda: a.ersatz_lambda, T1_art: a.ersatz_T1_art, T1: a.ersatz_T1,
            verfahren: a.ersatz_verfahren, torsion: a.ersatz_torsion, lf: a.ersatz_lf,
            vertikal: a.ersatz_vertikal, Tv_art: a.ersatz_Tv_art, Tv: a.ersatz_Tv, lf_z: a.ersatz_lf_z },
        multimodal: { aktiv: a.modal_aktiv, ueberlagerung: a.modal_ueberlagerung, xi: a.modal_xi, grund_art: a.modal_grund_art, grund_nr: a.modal_grund_nr,
            vertikal: a.modal_vertikal, qv: a.modal_qv, kombination: a.modal_kombination },
        verschiebung: { qd: a.vs_qd, nu: a.vs_nu, grenze: a.vs_grenze, ebenen: a.vs_ebenen, theta_faktor: a.vs_theta_faktor, qd_b: a.vs_qd_b, elastisch: a.vs_elastisch },
    };
}

//------------------------------------------------------------------------------------------------
export function antwortspektrum_aus_datei(d: any) {
    //--------------------------------------------------------------------------------------------
    // ab Dateiversion 12, fehlt = Standard
    const a = new TAntwortspektrum();
    if (d && typeof d === 'object') {
        if (typeof d.id === 'string' && d.id !== '') a.id = d.id;
        a.norm = norm_aus_projekt(d.norm, a.id);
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
            a.ersatz_T1_art = e.T1_art === 'u' || e.T1_art === 'hand' ? e.T1_art : 'eigenform';
            a.ersatz_verfahren = e.verfahren === 'na_d1' || e.verfahren === 'na_d3' ? e.verfahren : 'en';
            a.ersatz_torsion = e.torsion === true;
            a.ersatz_lf = Number.isInteger(e.lf) && e.lf > 0 ? e.lf : 0;
            a.ersatz_vertikal = e.vertikal === true;
            a.ersatz_Tv_art = e.Tv_art === 'max' || e.Tv_art === 'hand' ? e.Tv_art : 'eigenform';
            a.ersatz_Tv = String(e.Tv ?? '');
            a.ersatz_lf_z = Number.isInteger(e.lf_z) && e.lf_z > 0 ? e.lf_z : 0;
        }
        const m = d.multimodal;
        if (m && typeof m === 'object') {
            a.modal_aktiv = m.aktiv === true;
            a.modal_ueberlagerung = m.ueberlagerung === 'SRSS' ? 'SRSS' : 'CQC';
            a.modal_xi = String(m.xi ?? '5');
            a.modal_grund_art = m.grund_art === 'lastfall' || m.grund_art === 'kombination' || m.grund_art === 'bauablauf' ? m.grund_art : 'keiner';
            a.modal_grund_nr = Number.isInteger(m.grund_nr) && m.grund_nr > 0 ? m.grund_nr : 1;
            a.modal_vertikal = m.vertikal === true;
            a.modal_qv = String(m.qv ?? '1.0');
            a.modal_kombination = m.kombination === 'SRSS' ? 'SRSS' : '30';
        }
        const v = d.verschiebung;
        if (v && typeof v === 'object') {
            a.vs_qd = String(v.qd ?? '');
            a.vs_nu = String(v.nu ?? '');
            a.vs_grenze = v.grenze === '0.0075' || v.grenze === '0.010' ? v.grenze : '0.005';
            a.vs_ebenen = String(v.ebenen ?? '');
            a.vs_theta_faktor = v.theta_faktor !== false;
            a.vs_qd_b = v.qd_b === true;
            a.vs_elastisch = v.elastisch !== false;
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
