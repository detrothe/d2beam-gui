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
// Vertikalkomponente (V3.18.0, auf Wunsch): die Norm beschreibt das Verfahren nur für waagerechte Kräfte. Hier bekommen
// alle Massen dieselbe Beschleunigung, F_i = S_dv · m_i (S_dv aus dem vertikalen Spektrum mit q_v, m_i in z). Eine
// Verteilung nach einer Eigenform würde bei mehreren Trägern nur den belasten, der in ihr schwingt.
//
// Die Rechnung kennt nur Zahlen (keine Oberfläche); den Lastfall E legt ersatzkraft_lastfall.ts an.

import { msg, str } from '@lit/localize';
import { antwortspektrum, spektrum_gewaehlt, spektrum_werte } from './antwortspektrum';
import { zahl_aus } from './spektren/spektrum';
import { myFormat } from './utility';
import type { TVsErgebnis } from './stockwerk';

interface TErsatzEingang {
    omega: number[];                     // Kreisfrequenzen der Eigenformen [rad/s]
    phi: number[][];                     // Eigenformen auf den Gleichungen
    Lx: number[];                        // φᵀ M r_x je Eigenform
    m: number[];                         // generalisierte Massen φᵀ M φ
    bx: number[];                        // M r_x auf den Gleichungen
    rx: number[];                        // Einflussvektor x auf den Gleichungen
    u_g?: number[];                      // K⁻¹ · g · M r_x (Gewichtskräfte in x), nur für T_1 = 2 √u
    knoten: { x: number; z: number; L: number[]; gelagert: boolean }[];   // FE-Knoten
}

interface TErsatzZeile {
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
    z?: TErsatzVertikal | null;          // Vertikalkomponente
}

interface TVertikalEingang {
    omega: number[];
    Lz: number[];                        // φᵀ M r_z je Eigenform
    m: number[];                         // generalisierte Massen
    bz: number[];                        // M r_z auf den Gleichungen
    rz: number[];                        // Einflussvektor z auf den Gleichungen
    Mall: number;                        // mit allen Eigenformen erreichbare Masse in z
    knoten: { x: number; z: number; L: number[] }[];
    ungeteilt: string[];                 // eher waagerechte Stäbe mit Masse, aber ohne Zwischenknoten (Nummern)
}

export interface TErsatzVertikal {
    Tv_art: 'eigenform' | 'max' | 'hand';
    Tv: number;                          // NaN bei 'max'
    eigenform: number;                   // 1-basiert, 0 = keine
    qv: number;
    Sd: number;
    m: number;                           // Σ m_i in z [t]
    F: number;                           // Σ F_i
    zeilen: { knoten: number; x: number; z: number; m: number; F: number }[];   // F positiv nach unten
    hinweise: string[];
    fehler: string;
}

/** Vertikalkomponente: gleiche Beschleunigung S_dv für alle Massen; null, wenn sie nicht gewählt ist */
export function ersatzkraft_vertikal_rechnen(e: TVertikalEingang): TErsatzVertikal | null {
    const a = antwortspektrum;
    if (!a.ersatz_aktiv || !a.ersatz_vertikal) return null;
    const erg: TErsatzVertikal = {
        Tv_art: a.ersatz_Tv_art, Tv: NaN, eigenform: 0, qv: zahl_aus(a.modal_qv), Sd: NaN, m: 0, F: 0, zeilen: [], hinweise: [], fehler: '',
    };
    const s = spektrum_gewaehlt();
    if (!s) { erg.fehler = msg('Spektrum dieser Norm gibt es in dieser Version nicht:') + ' ' + a.id; return erg; }
    let p = spektrum_werte(s);
    const f = s.pruefen(p);
    if (f.length > 0) { erg.fehler = f[0]; return erg; }
    if (!s.richtungen.includes('v')) { erg.fehler = msg('Vertikalkomponente: dieses Spektrum hat kein vertikales Spektrum'); return erg; }
    if (!(erg.qv > 0.0)) { erg.fehler = msg('Vertikalkomponente: der Verhaltensbeiwert q_v muss größer als null sein'); return erg; }
    p = { ...p, q: String(erg.qv) };

    // Massen in z je Knoten
    const mi: number[] = [];
    for (const k of e.knoten) {
        let w = 0.0;
        for (let j = 0; j < 2; j++) {
            if (k.L[j] >= 0) w += e.rz[k.L[j]] * e.bz[k.L[j]];
        }
        mi.push(w);
        erg.m += w;
    }
    if (!(erg.m > 0.0)) { erg.fehler = msg('Vertikalkomponente: keine Masse, die sich in z bewegen kann'); return erg; }

    // Spektralwert
    if (erg.Tv_art === 'max') {
        erg.Sd = 0.0;
        for (let i = 0; i <= 800; i++) erg.Sd = Math.max(erg.Sd, s.sd(i * 0.005, p, 'v'));
    } else if (erg.Tv_art === 'hand') {
        erg.Tv = zahl_aus(a.ersatz_Tv);
        if (!(erg.Tv > 0.0)) { erg.fehler = msg('Vertikalkomponente: T_v von Hand muss eine Zahl größer null sein'); return erg; }
        erg.Sd = s.sd(erg.Tv, p, 'v');
    } else {
        let nv = -1;
        let groesste = 1.0e-9 * erg.m;
        for (let n = 0; n < e.omega.length; n++) {
            if (!(Number.isFinite(e.omega[n]) && e.omega[n] > 0.0 && e.m[n] > 0.0)) continue;
            const m_eff = e.Lz[n] * e.Lz[n] / e.m[n];
            if (m_eff > groesste * (1.0 + 1.0e-9)) { groesste = m_eff; nv = n; }
        }
        if (nv < 0) { erg.fehler = msg('Vertikalkomponente: keine Eigenform mit Bewegung in z'); return erg; }
        erg.eigenform = nv + 1;
        erg.Tv = 2.0 * Math.PI / e.omega[nv];
        erg.Sd = s.sd(erg.Tv, p, 'v');
        if (groesste < 0.5 * e.Mall) {
            erg.hinweise.push(msg(str`Hinweis: in Eigenform ${erg.eigenform} schwingen nur ${myFormat(groesste / e.Mall * 100.0, 0, 0)} % der Masse in z. Rechne mit mehr Eigenwerten oder nimm den Größtwert des Spektrums.`));
        }
    }

    for (let i = 0; i < e.knoten.length; i++) {
        if (!(mi[i] > 1.0e-12 * erg.m)) continue;
        const F = erg.Sd * mi[i];
        erg.F += F;
        erg.zeilen.push({ knoten: i, x: e.knoten[i].x, z: e.knoten[i].z, m: mi[i], F: F });
    }

    if (e.ungeteilt.length > 0) {
        erg.hinweise.push(msg(str`Hinweis: Stäbe ohne Zwischenknoten: ${e.ungeteilt.join(', ')}. Ihre Masse sitzt ganz an den Enden, die Biegung im Feld fehlt. Teile sie in mindestens 4 Elemente.`));
    }
    if (erg.qv > 1.5 + 1e-9) erg.hinweise.push(msg('Hinweis: q_v > 1,5 in vertikaler Richtung ist durch geeignete Nachweise zu belegen (EN 1998-1, 3.2.2.5(6), (7)).'));
    return erg;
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
