// Antwortspektrum Schritt 2: vereinfachtes Antwortspektrumverfahren (Ersatzkraftverfahren) in x-Richtung,
// EN 1998-1, 4.3.3.2 bzw. DIN 4149, 6.2.2, oder DIN EN 1998-1/NA:2023-11, Anhang NA.D
// (Entwurf doku/entwurf/antwortspektrum_entwurf.md).
//
//   T_1   Periode der Eigenform mit der größten effektiven Masse in x, T_1 = 2 √u (EN Gl. 4.9, NA.D.2) oder von Hand;
//         u = x-Verschiebung der Oberkante (kleinstes z der Massen) unter den Gewichtskräften g·m in x
//   F_b = S_d(T_1) · m · λ                 (EN Gl. 4.5, DIN Gl. 14, NA.D.1)
//   F_b = S_dmax · m, S_dmax = S_aP,R S γ_I / 1,5   (NA.D.3, NA.D.4)
//   F_i = F_b · s_i m_i / Σ s_j m_j        (EN Gl. 4.10/4.11, DIN Gl. 15/16, NA.D.5)
//   NA.D.4(1): auf Wunsch F_i · 1,15 für die Torsion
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
import type { TVsErgebnis } from './stockwerk';

export interface TErsatzEingang {
    omega: number[];                     // Kreisfrequenzen der Eigenformen [rad/s]
    phi: number[][];                     // Eigenformen auf den Gleichungen
    Lx: number[];                        // φᵀ M r_x je Eigenform
    m: number[];                         // generalisierte Massen φᵀ M φ
    bx: number[];                        // M r_x auf den Gleichungen
    rx: number[];                        // Einflussvektor x auf den Gleichungen
    u_g?: number[];                      // K⁻¹ · g · M r_x (Gewichtskräfte in x), nur für T_1 = 2 √u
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
    T1_art: 'eigenform' | 'u' | 'hand';
    u: number;                           // T_1 = 2 √u: Verschiebung der Oberkante [m]
    u_knoten: number;                    // FE-Knoten von u, 0-basiert
    verfahren: 'en' | 'na_d1' | 'na_d3';
    torsion: number;                     // Faktor auf F_i (1,15 nach NA.D.4(1), sonst 1)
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
    verschiebung?: TVsErgebnis | null;   // d_s und Stockwerksverschiebung (stockwerk.ts, rechnen.ts)
}

/** Ersatzkräfte; null, wenn das Verfahren nicht gewählt ist */
export function ersatzkraft_rechnen(e: TErsatzEingang): TErsatzErgebnis | null {
    const a = antwortspektrum;
    if (!a.ersatz_aktiv) return null;
    const s = spektrum_gewaehlt();
    const erg: TErsatzErgebnis = {
        spektrum: s ? s.name() : a.id, T1: NaN, T1_art: a.ersatz_T1_art, u: NaN, u_knoten: -1,
        verfahren: a.ersatz_verfahren, torsion: a.ersatz_verfahren !== 'en' && a.ersatz_torsion ? 1.15 : 1.0, eigenform: 0, Sd: NaN, m: 0, lambda: a.ersatz_lambda === '0.85' && a.ersatz_verfahren !== 'na_d3' ? 0.85 : 1.0,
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
    if (a.ersatz_T1_art === 'hand') {
        const T_hand = zahl_aus(a.ersatz_T1);
        if (!(T_hand > 0)) { erg.fehler = msg('Ersatzkraftverfahren: T_1 von Hand muss eine Zahl größer null sein'); return erg; }
        erg.T1 = T_hand;
    } else if (a.ersatz_T1_art === 'u') {
        if (!e.u_g) { erg.fehler = msg('Ersatzkraftverfahren: die Verschiebung u unter den Gewichtskräften lässt sich nicht berechnen (Steifigkeitsmatrix singulär)'); return erg; }
        // Oberkante: kleinstes z der Knoten mit Masse (z zeigt nach unten), dort die größte x-Verschiebung
        let z_oben = Infinity;
        e.knoten.forEach((k, i) => { if (mi[i] > 1e-12 * m_ges && k.z < z_oben) z_oben = k.z; });
        const tol_z = 1e-6 * Math.max(1.0, Math.abs(z_oben));
        e.knoten.forEach((k, i) => {
            if (!(mi[i] > 1e-12 * m_ges) || Math.abs(k.z - z_oben) > tol_z) return;
            let w = 0.0;
            for (let j = 0; j < 2; j++) if (k.L[j] >= 0) w += e.rx[k.L[j]] * e.u_g![k.L[j]];
            if (erg.u_knoten < 0 || Math.abs(w) > Math.abs(erg.u)) { erg.u = w; erg.u_knoten = i; }
        });
        if (!(Math.abs(erg.u) > 0)) { erg.fehler = msg('Ersatzkraftverfahren: die Oberkante verschiebt sich unter den Gewichtskräften nicht in x'); return erg; }
        erg.u = Math.abs(erg.u);
        erg.T1 = 2.0 * Math.sqrt(erg.u);
    } else if (n1 >= 0 && e.omega[n1] > 0) erg.T1 = 2 * Math.PI / e.omega[n1];
    else { erg.fehler = msg('Ersatzkraftverfahren: keine Eigenform mit Bewegung in x'); return erg; }
    if (a.ersatz_verteilung === 'eigenform') {
        if (n1 < 0) { erg.fehler = msg('Ersatzkraftverfahren: keine Eigenform mit Bewegung in x'); return erg; }
        erg.eigenform = n1 + 1;
    } else if (erg.T1_art === 'eigenform') erg.eigenform = n1 + 1;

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

    if (a.ersatz_verfahren === 'na_d3') {
        if (!s.sd_max_na_d) { erg.fehler = msg('Ersatzkraftverfahren: Gl. NA.D.3 braucht das Spektrum DIN EN 1998-1/NA:2023-11 (S_aP,R)'); return erg; }
        erg.Sd = s.sd_max_na_d(p);
    } else erg.Sd = s.sd(erg.T1, p, 'h');
    erg.Fb = erg.Sd * m_ges * erg.lambda;
    const tol = 1e-12 * m_ges;
    for (let i = 0; i < e.knoten.length; i++) {
        if (!(Math.abs(mi[i]) > tol) || si[i] === 0.0) continue;
        erg.zeilen.push({ knoten: i, x: e.knoten[i].x, z: e.knoten[i].z, m: mi[i], s: si[i], F: erg.torsion * erg.Fb * si[i] * mi[i] / summe });
    }

    // Anwendungsgrenzen (Hinweise, die Rechnung läuft trotzdem)
    const g = s.t1_grenze?.(p);
    const na_d = a.ersatz_verfahren !== 'en';
    if (na_d) {
        const q = zahl_aus(p.q), gI = zahl_aus(p.gamma_I);
        const hoehe = erg.fuss_z - Math.min(...erg.zeilen.map((z) => z.z));
        if (a.ersatz_verfahren === 'na_d1' && q > 1.5 * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: nach NA.D.2(4) ist q höchstens 1,5 (im Spektrum q = ${myFormat(q, 1, 2)}).`));
        if (gI > 1.2 * (1 + 1e-9)) erg.hinweise.push(msg('Hinweis: Anhang NA.D gilt nur für die Bedeutungskategorien I bis III (NA.D.1(2)).'));
        if (hoehe > 20.0 * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: Anhang NA.D gilt nur bis 20 m Gebäudehöhe (Massen bis ${myFormat(hoehe, 1, 2)} m über dem Fußpunkt) und höchstens sechs Geschosse (NA.D.1(2)).`));
        erg.hinweise.push(msg('Hinweis: die Voraussetzungen von NA.D.1 (Baugrund, Regelmäßigkeit, höchstens sechs Geschosse) und die Massen nach NA.D.2(2) (30 % bzw. 80 % der Nutzlasten, 50 % Schnee) selbst prüfen; Verformungen d_s = q · d_e (NA.D.6).'));
    }
    if (a.ersatz_verfahren === 'en' && g && erg.T1 > g.T * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: T_1 = ${myFormat(erg.T1, 2, 3)} s ist größer als ${myFormat(g.T, 2, 3)} s, Bedingung ${g.text} nicht erfüllt; das multimodale Verfahren verwenden.`));
    const tc = s.tc?.(p);
    if (erg.lambda < 1.0 && tc !== undefined && erg.T1 > 2 * tc * (1 + 1e-9)) erg.hinweise.push(msg(str`Hinweis: λ = 0,85 gilt nur für T_1 ≤ 2 T_C = ${myFormat(2 * tc, 2, 3)} s und mehr als zwei Geschosse, sonst λ = 1,0.`));
    if (!g && a.ersatz_verfahren === 'en') erg.hinweise.push(msg('Hinweis: bei einer Wertetabelle kennt das Programm T_C nicht; die Anwendungsgrenze T_1 ≤ 4 T_C selbst prüfen.'));
    if (erg.T1_art !== 'eigenform' && a.ersatz_verteilung === 'eigenform') erg.hinweise.push(msg(str`Hinweis: T_1 nicht aus der Eigenform, die Verteilung folgt der Eigenform ${n1 + 1} der Rechnung.`));
    return erg;
}
