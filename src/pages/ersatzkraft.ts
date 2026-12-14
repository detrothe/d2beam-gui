// Antwortspektrum Schritt 2: vereinfachtes Antwortspektrumverfahren (Ersatzkraftverfahren) in x-Richtung,
// EN 1998-1, 4.3.3.2 bzw. DIN 4149, 6.2.2 (Entwurf doku/entwurf/antwortspektrum_entwurf.md).
//
//   T_1   Periode der Eigenform mit der größten effektiven Masse in x (oder von Hand)
//   F_b = S_d(T_1) · m · λ                 (EN Gl. 4.5, DIN Gl. 14)
//   F_i = F_b · s_i m_i / Σ s_j m_j        (EN Gl. 4.10/4.11, DIN Gl. 15/16)
//
// Die Massen m_i sind die Massen der freien Knoten in x: m_i = r_iᵀ (M r)_i mit dem Einflussvektor r der
// Bodenbewegung in x (einfluss_Mr in rechnen.ts), also bei Stäben die Zeilensummen der Elementmassenmatrizen.
// Der Anteil, der an den Lagern unmittelbar mit dem Boden geht, zählt nicht mit; m = Σ m_i.
// s_i ist die x-Verschiebung des Knotens in der Eigenform von T_1 oder die Höhe über dem Fußpunkt (größtes z
// der gelagerten Knoten, z zeigt nach unten).
//
// Die Rechnung kennt nur Zahlen (keine Oberfläche); den Lastfall E legt ersatzkraft_lastfall.ts an.

import { msg, str } from '@lit/localize';
import { antwortspektrum, spektrum_gewaehlt, spektrum_werte } from './antwortspektrum';
import { zahl_aus } from './spektren/spektrum';
import { myFormat } from './utility';

export interface TErsatzEingang {
    omega: number[];                     // Kreisfrequenzen der Eigenformen [rad/s]
    phi: number[][];                     // Eigenformen auf den Gleichungen
    Lx: number[];                        // φᵀ M r_x je Eigenform
    m: number[];                         // generalisierte Massen φᵀ M φ
    bx: number[];                        // M r_x auf den Gleichungen
    rx: number[];                        // Einflussvektor x auf den Gleichungen
    knoten: { x: number; z: number; L: number[]; gelagert: boolean }[];   // FE-Knoten
}

export interface TErsatzZeile {
    knoten: number;                      // FE-Knoten, 0-basiert
    x: number;
    z: number;
    m: number;                           // Masse in x [t]
    s: number;                           // Verschiebung in der Eigenform (größte = 1) bzw. Höhe [m]
    F: number;                           // Ersatzkraft [kN]
}

export interface TErsatzErgebnis {
    spektrum: string;                    // Name des Spektrums
    T1: number;
    T1_hand: boolean;
    eigenform: number;                   // Nummer der Eigenform (1-basiert), 0 = keine (T_1 von Hand, linear)
    Sd: number;
    m: number;                           // Σ m_i [t]
    lambda: number;
    Fb: number;
    verteilung: 'eigenform' | 'linear';
    fuss_z: number;                      // Bezug der Höhe bei linearer Verteilung
    zeilen: TErsatzZeile[];
    hinweise: string[];
    fehler: string;                      // '' = in Ordnung, sonst nicht gerechnet
}

/** Ersatzkräfte; null, wenn das Verfahren nicht gewählt ist */
export function ersatzkraft_rechnen(e: TErsatzEingang): TErsatzErgebnis | null {
    const a = antwortspektrum;
    if (!a.ersatz_aktiv) return null;
    const s = spektrum_gewaehlt();
    const erg: TErsatzErgebnis = {
        spektrum: s ? s.name() : a.id, T1: NaN, T1_hand: false, eigenform: 0, Sd: NaN, m: 0, lambda: a.ersatz_lambda === '0.85' ? 0.85 : 1.0,
        Fb: NaN, verteilung: a.ersatz_verteilung, fuss_z: 0, zeilen: [], hinweise: [], fehler: '',
    };
    if (!s) { erg.fehler = msg('Spektrum dieser Norm gibt es in dieser Version nicht:') + ' ' + a.id; return erg; }
    const p = spektrum_werte(s);
    const f = s.pruefen(p);
    if (f.length > 0) { erg.fehler = f[0]; return erg; }

    // Massen in x je Knoten
    let m_ges = 0.0;
    const mi = e.knoten.map((k) => {
        let w = 0.0;
        for (let j = 0; j < 2; j++) if (k.L[j] >= 0) w += e.rx[k.L[j]] * e.bx[k.L[j]];
        m_ges += w;
        return w;
    });
    erg.m = m_ges;
    if (!(m_ges > 0)) { erg.fehler = msg('Ersatzkraftverfahren: keine Masse, die sich in x bewegen kann'); return erg; }

    // Grundeigenform in x: größte effektive Masse L²/m
    let n1 = -1, best = 0.0;
    for (let n = 0; n < e.omega.length; n++) {
        const w = e.m[n] > 0 ? e.Lx[n] * e.Lx[n] / e.m[n] : 0.0;
        if (w > best * (1 + 1e-9)) { best = w; n1 = n; }
    }
    const T_hand = zahl_aus(a.ersatz_T1);
    if (a.ersatz_T1.trim() !== '' && !(T_hand > 0)) { erg.fehler = msg('Ersatzkraftverfahren: T_1 von Hand muss eine Zahl größer null sein'); return erg; }
    if (T_hand > 0) { erg.T1 = T_hand; erg.T1_hand = true; }
    else if (n1 >= 0 && e.omega[n1] > 0) erg.T1 = 2 * Math.PI / e.omega[n1];
    else { erg.fehler = msg('Ersatzkraftverfahren: keine Eigenform mit Bewegung in x'); return erg; }
    if (a.ersatz_verteilung === 'eigenform') {
        if (n1 < 0) { erg.fehler = msg('Ersatzkraftverfahren: keine Eigenform mit Bewegung in x'); return erg; }
        erg.eigenform = n1 + 1;
    } else if (!erg.T1_hand) erg.eigenform = n1 + 1;

    // Verteilung s_i
    const fuss = e.knoten.filter((k) => k.gelagert);
    erg.fuss_z = Math.max(...(fuss.length > 0 ? fuss : e.knoten).map((k) => k.z));
    const si = e.knoten.map((k) => {
        if (a.ersatz_verteilung === 'linear') return Math.max(erg.fuss_z - k.z, 0.0);
        let w = 0.0;
        for (let j = 0; j < 2; j++) if (k.L[j] >= 0) w += e.rx[k.L[j]] * e.phi[n1][k.L[j]];
        return w;
    });
    if (a.ersatz_verteilung === 'eigenform') {
        let smax = 0.0;
        for (let i = 0; i < si.length; i++) if (mi[i] > 0 && Math.abs(si[i]) > Math.abs(smax)) smax = si[i];
        if (smax === 0.0) { erg.fehler = msg('Ersatzkraftverfahren: keine Eigenform mit Bewegung in x'); return erg; }
        for (let i = 0; i < si.length; i++) si[i] /= smax;   // größte Verschiebung einer Masse = +1
    }
    let summe = 0.0;
    for (let i = 0; i < si.length; i++) summe += si[i] * mi[i];
    if (!(Math.abs(summe) > 0)) { erg.fehler = msg('Ersatzkraftverfahren: Σ s_i m_i ist null (Massen nur am Fußpunkt?)'); return erg; }

    erg.Sd = s.sd(erg.T1, p, 'h');
    erg.Fb = erg.Sd * m_ges * erg.lambda;
    const tol = 1e-12 * m_ges;
    for (let i = 0; i < e.knoten.length; i++) {
        if (!(Math.abs(mi[i]) > tol) || si[i] === 0.0) continue;
        erg.zeilen.push({ knoten: i, x: e.knoten[i].x, z: e.knoten[i].z, m: mi[i], s: si[i], F: erg.Fb * si[i] * mi[i] / summe });
    }

    // Anwendungsgrenzen (Hinweise, die Rechnung läuft trotzdem)
    const g = s.t1_grenze?.(p);
    if (g && erg.T1 > g.T * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: T_1 = ${myFormat(erg.T1, 2, 3)} s ist größer als ${myFormat(g.T, 2, 3)} s, Bedingung ${g.text} nicht erfüllt; das multimodale Verfahren verwenden.`));
    const tc = s.tc?.(p);
    if (erg.lambda < 1.0 && tc !== undefined && erg.T1 > 2 * tc * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: λ = 0,85 gilt nur für T_1 ≤ 2 T_C = ${myFormat(2 * tc, 2, 3)} s und mehr als zwei Geschosse, sonst λ = 1,0.`));
    if (!g) erg.hinweise.push(msg('Hinweis: bei einer Wertetabelle kennt das Programm T_C nicht; die Anwendungsgrenze T_1 ≤ 4 T_C selbst prüfen.'));
    if (erg.T1_hand && a.ersatz_verteilung === 'eigenform') erg.hinweise.push(msg(str`Hinweis: T_1 von Hand, die Verteilung folgt der Eigenform ${n1 + 1} der Rechnung.`));
    return erg;
}
