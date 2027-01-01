// Zeitverlauf linear modal (Stufe 5c, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Eingabe (TZeitverlauf), Zeitfunktionen, Einlesen von Akzelerogrammen und die exakte Rekursion nach
// Nigam-Jennings für den gedämpften Einmassenschwinger mit stückweise linearer Anregung. Die Kopplung an das
// FE-Modell (Eigenformen, Einflussvektor, modale Schnittgrößen) steht in rechnen.ts (dyn_zeitverlauf).
//
// Einheiten: t, kN, m, s. Beschleunigungen in m/s², Verschiebungen in m.
//
// Keine Importe aus cad oder rechnen: wird von Dialogen früh geladen.

import { nbau_r } from './kombination_nl';   // importiert selbst nichts aus dem Projekt
import { zeitintegration, matprop_zv } from './rechnen_optionen';   // ebenso
import type { TZVPDelta } from './zv_pdelta';
import { norm_aus_projekt, type TEigeneNorm } from './spektren/eigene_normen';
import { TStosskoerper, stoss_aus_datei, type TStossLoesung } from './stoss';

export type Normierung = 'masse' | 'max';
export type Daempfungsart = 'einheitlich' | 'liste' | 'rayleigh';
export type Form = 'sprung' | 'rechteck' | 'halbsinus' | 'sinus' | 'tabelle';
export type Verfahren = 'newmark' | 'hht' | 'zentral';                       // Zeitintegration am vollen System
export type Rayleighart = 'koeffizienten' | 'frequenzen';
export type Bodenart = 'keine' | 'generator' | 'datei' | 'spektrum';

// Kraft im eigenen Diagramm der Zeitverlaufskurve
export type Kraftanzeige = 'automatisch' | 'summe_x' | 'summe_z' | 'knoten' | 'faktor' | 'stoss' | 'keine';

export const G_ERDE = 9.81;

//------------------------------------------------------------------------------------------------
export class TZeitfunktion {
    //--------------------------------------------------------------------------------------------
    form: Form = 'sprung';
    amplitude = 1.0;
    td = 1.0;                // Dauer (Rechteck, Halbsinus) bzw. Periode (Sinus) in s
    perioden = 1;            // Sinus: Anzahl der Perioden, danach 0
    tabelle = '';            // Tabelle: Zeilen "t; f", linear interpoliert, nach dem letzten Punkt bleibt der Wert
}

//------------------------------------------------------------------------------------------------
export class TAkzelerogramm {
    //--------------------------------------------------------------------------------------------
    // eingelesene Aufzeichnung in m/s² bzw. m (Einheit schon umgerechnet, Skalierungsfaktor noch nicht)
    name = '';
    t: number[] = [];
    ax: number[] = [];       // leer = keine Anregung in x
    az: number[] = [];
    ux: number[] = [];       // Bodenverschiebung, optional (korrigierte Aufzeichnungen)
    uz: number[] = [];
    quelle = '';             // optional: Zuordnung beim Einlesen, z. B. „x ← x · 1; z ← −z · 0,67“ (acc-Format)
}

//------------------------------------------------------------------------------------------------
export class TSpektrumBeben {
    //--------------------------------------------------------------------------------------------
    // Eingaben für das künstliche Beben aus dem Antwortspektrum (beben_spektrum.ts). Das Beben selbst steht in
    // TZeitverlauf.akzelerogramm und wird gespeichert, nicht beim Laden neu erzeugt
    erzeugt = false;                         // akzelerogramm stammt aus diesen Eingaben, nicht aus einer Datei
    spektrum = '';                           // id des Spektrums und Parameter, mit denen das Beben erzeugt wurde
    norm: TEigeneNorm | undefined = undefined;   // Werte der eigenen Norm, fehlt = eingebautes Spektrum
    werte: Record<string, string> = {};
    startzahl = 1;                           // gleiche Startzahl = gleiches Beben
    t_anstieg = 2.0;                         // Hüllkurve in s
    t_stark = 10.0;                          // EN 1998-1, 3.2.3.1.2(3): mindestens 10 s
    dauer = 20.0;
    T_min = 0.03;                            // Periodenbereich in s
    T_max = 4.0;
    richtung: 'x' | 'xz' = 'x';
    T1 = 0.0;                                // Prüfung zwischen 0,2 T1 und 2 T1, 0 = ganzer Periodenbereich
    anheben = true;                          // mit Faktor >= 1 auf die Regeln der Norm anheben
    umkehren = false;                        // ganzes Beben (x und z) mit -1, im Akzelerogramm schon enthalten
    faktor_x = 1.0;                          // Faktoren aus dem Anheben (im Beben schon enthalten)
    faktor_z = 1.0;
}

//------------------------------------------------------------------------------------------------
export type Ausgangsart = 'keiner' | 'lastfall' | 'kombination' | 'bauablauf';

export class TZeitverlauf {
    //--------------------------------------------------------------------------------------------
    normierung: Normierung = 'masse';        // Eigenformen: m_n = 1 oder größte Verschiebung = 1 (gilt immer)
    aktiv = false;                           // Zeitverlauf rechnen
    dt = 0.01;                               // Zeitschritt in s
    dauer = 10.0;                            // Berechnungsdauer in s
    daempfung: Daempfungsart = 'einheitlich';
    xi = 5.0;                                // in %
    xi_liste = '';                           // je Eigenform in %, durch ; getrennt, fehlende = letzter Wert
    rayleigh_alpha = 0.0;                    // C = alpha M + beta K
    rayleigh_beta = 0.0;
    boden: Bodenart = 'keine';
    boden_richtung = 0;                      // Generator: 0 = x, 1 = z
    boden_f = (() => { const f = new TZeitfunktion(); f.form = 'sinus'; return f; })();   // Amplitude in m/s²
    akzelerogramm = new TAkzelerogramm();    // aus Datei oder Antwortspektrum
    beben = new TSpektrumBeben();
    faktor = 1.0;                            // Skalierung der Aufzeichnung (Beschleunigung und Verschiebung)
    kraft_lf = 0;                            // Kraftanregung: Lastfall (0 = keine) mal f(t)
    kraft_f = new TZeitfunktion();
    anfang_lf = 0;                           // Ausschwingen: Lastfall für die statische Anfangsverformung (0 = keine)
    anfang_knoten = '';                      // optional: Knoten-ID, an dem die Anfangsverformung vorgegeben wird
    anfang_richtung = 0;                     // 0 = u, 1 = w, 2 = phi
    anfang_wert = 0.0;                       // in mm bzw. mrad
    kontrollknoten = '';                     // Knoten-ID für Zeitverlaufskurve und -tabelle, leer = größte Verschiebung
    kontroll_richtung = 0;
    kraft_anzeige: Kraftanzeige = 'automatisch';   // Kraft im eigenen Diagramm der Zeitverlaufskurve
    kraft_knoten = '';                       // nur bei 'knoten': Knoten-ID und 0 = Px, 1 = Pz, 2 = M
    kraft_richtung = 1;
    tabelle_k = 10;                          // Tabelle: jeder k-te Zeitschritt (nur mit tabellen_voll)
    tabellen_voll = false;                   // Ausdruck: alle Tabellen statt nur Extremwerte
    ausgang_art: Ausgangsart = 'keiner';     // statischer Ausgangszustand (Th. I. O.), überlagert
    ausgang_nr = 1;                          // Nummer des Lastfalls bzw. der Kombination
    rayleigh_art: Rayleighart = 'koeffizienten';   // alpha, beta direkt oder aus zwei Frequenzen
    rayleigh_f = [1.0, 10.0];                // Frequenzen in Hz und Dämpfungsgrade dort in %
    rayleigh_xi = [5.0, 5.0];
    // nur Berechnungsart „dynamisch (Zeitintegration)“
    verfahren: Verfahren = 'hht';
    hht_alpha = -0.05;                       // -1/3 <= alpha <= 0
    newmark_beta = 0.25;
    newmark_gamma = 0.5;
    dt_auto = false;                         // Δt aus dem kritischen Zeitschritt, nur bei zentralen Differenzen
    dt_ausgabe = 0.0;                        // Ausgabeschritt in s, 0 = jeder Zeitschritt (höchstens 20 000 Punkte)
    stoss = new TStosskoerper();             // Punktmasse, die auf einen Knoten trifft
}

export let zeitverlauf = new TZeitverlauf();

// FE-Knotenindizes, gesetzt in cad_rechnen (-1 = keiner)
export const zv_index = { kontroll: -1, anfang: -1, stoss: -1, kraft: -1 };

//------------------------------------------------------------------------------------------------
export function zeitverlauf_fuer_datei(): any | undefined {
    //--------------------------------------------------------------------------------------------
    const std = new TZeitverlauf();
    const z = zeitverlauf;
    const text = JSON.stringify(z);
    if (text === JSON.stringify(std)) return undefined;
    return JSON.parse(text);
}

//------------------------------------------------------------------------------------------------
export function zeitverlauf_aus_datei(d: any) {
    //--------------------------------------------------------------------------------------------
    const z = new TZeitverlauf();
    if (d && typeof d === 'object') {
        Object.assign(z, d);
        z.boden_f = Object.assign(new TZeitfunktion(), z.boden_f ?? {});
        if (!d.boden_f) z.boden_f.form = 'sinus';
        z.kraft_f = Object.assign(new TZeitfunktion(), z.kraft_f ?? {});
        z.akzelerogramm = Object.assign(new TAkzelerogramm(), z.akzelerogramm ?? {});
        z.beben = Object.assign(new TSpektrumBeben(), z.beben ?? {});
        z.beben.norm = norm_aus_projekt(z.beben.norm, z.beben.spektrum) ?? undefined;
        if (!Array.isArray(z.rayleigh_f)) z.rayleigh_f = [1.0, 10.0];
        if (!Array.isArray(z.rayleigh_xi)) z.rayleigh_xi = [5.0, 5.0];
        z.stoss = stoss_aus_datei(d.stoss);
        z.kontrollknoten = String(z.kontrollknoten ?? '');
        z.anfang_knoten = String(z.anfang_knoten ?? '');
        z.kraft_knoten = String(z.kraft_knoten ?? '');
    }
    zeitverlauf = z;
}

//------------------------------------------------------------------------------------------------
export function zeitverlauf_rechnen(): boolean {
    //--------------------------------------------------------------------------------------------
    // Wird bei dynamischer Berechnung ein Zeitverlauf gerechnet? Bei der Zeitintegration immer, modal nur mit dem
    // Schalter „Zeitverlauf berechnen“
    return zeitintegration || zeitverlauf.aktiv;
}

//------------------------------------------------------------------------------------------------
export function starre_lager_mit_ausfall(): boolean {
    //--------------------------------------------------------------------------------------------
    // Können starre Lager mit Ausfall im Zeitverlauf abheben? Sie werden dafür sehr steife Federn mit Ausfall, das geht nur
    // implizit: für zentrale Differenzen wäre der kritische Zeitschritt viel zu klein
    return zeitintegration && matprop_zv > 0 && zeitverlauf.verfahren !== 'zentral';
}

//------------------------------------------------------------------------------------------------
export function dt_automatisch(z: TZeitverlauf): boolean {
    //--------------------------------------------------------------------------------------------
    // Δt aus dem kritischen Zeitschritt; gilt nur bei zentralen Differenzen
    return zeitintegration && z.verfahren === 'zentral' && z.dt_auto;
}

//------------------------------------------------------------------------------------------------
export function zeitverlauf_loeschen() {
    //--------------------------------------------------------------------------------------------
    zeitverlauf = new TZeitverlauf();
}

//------------------------------------------------------------------------------------------------
export function zeitverlauf_anzeige_aktualisieren() {
    //--------------------------------------------------------------------------------------------
    const el = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_zeitverlauf') as any;
    el?.aktualisieren?.();
    const el_stoss = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_stosskoerper') as any;
    el_stoss?.aktualisieren?.();
}

//------------------------------------------------------------------------------------------------
export function zahl(text: string): number {
    //--------------------------------------------------------------------------------------------
    // Dezimalkomma erlaubt, leer = NaN
    const t = String(text ?? '').trim().replace(/,/g, '.');
    return t === '' ? NaN : Number(t);
}

//------------------------------------------------------------------------------------------------
export function zahlenliste(text: string): number[] {
    //--------------------------------------------------------------------------------------------
    // "5; 5; 3" -> [5, 5, 3], ungültige Einträge ergeben NaN
    return String(text ?? '').split(';').map((t) => t.trim()).filter((t) => t !== '').map(zahl);
}

//------------------------------------------------------------------------------------------------
function tabelle_punkte(text: string): { t: number, f: number }[] {
    //--------------------------------------------------------------------------------------------
    // Zeilen "t; f" (auch Tabulator oder Leerzeichen als Trenner), Dezimalkomma erlaubt; ungültige Zeilen -> NaN
    const erg: { t: number, f: number }[] = [];
    for (const zeile of String(text ?? '').split(/\r?\n/)) {
        const z = zeile.trim();
        if (z === '') continue;
        const teile = z.split(/[;\t ]+/).filter((s) => s !== '');
        erg.push({ t: zahl(teile[0] ?? ''), f: teile.length >= 2 ? zahl(teile[1]) : NaN });
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function tabelle_fehler(text: string): boolean {
    //--------------------------------------------------------------------------------------------
    const p = tabelle_punkte(text);
    if (p.length === 0) return true;
    for (let i = 0; i < p.length; i++) {
        if (!Number.isFinite(p[i].t) || !Number.isFinite(p[i].f)) return true;
        if (i > 0 && !(p[i].t > p[i - 1].t)) return true;
    }
    return false;
}

//------------------------------------------------------------------------------------------------
export function zeitfunktion_werte(f: TZeitfunktion, t: Float64Array): Float64Array {
    //--------------------------------------------------------------------------------------------
    // Werte an den Zeitpunkten t (Stützstellen der Rechnung; dazwischen wird linear interpoliert)
    const erg = new Float64Array(t.length);
    const A = f.amplitude;
    if (f.form === 'tabelle') {
        const p = tabelle_punkte(f.tabelle);
        if (p.length === 0) return erg;
        let j = 0;
        for (let i = 0; i < t.length; i++) {
            const ti = t[i];
            if (ti < p[0].t) { erg[i] = 0.0; continue; }
            while (j < p.length - 2 && ti > p[j + 1].t) j++;
            if (p.length === 1 || ti >= p[p.length - 1].t) { erg[i] = p[p.length - 1].f; continue; }
            const a = p[j], b = p[j + 1];
            erg[i] = a.f + (b.f - a.f) * (ti - a.t) / (b.t - a.t);
        }
        return erg;
    }
    for (let i = 0; i < t.length; i++) {
        const ti = t[i];
        let w = 0.0;
        if (f.form === 'sprung') w = ti >= 0.0 ? A : 0.0;
        else if (f.form === 'rechteck') w = ti >= 0.0 && ti < f.td ? A : 0.0;
        else if (f.form === 'halbsinus') w = ti >= 0.0 && ti <= f.td ? A * Math.sin(Math.PI * ti / f.td) : 0.0;
        else if (f.form === 'sinus') w = ti >= 0.0 && ti <= f.perioden * f.td ? A * Math.sin(2.0 * Math.PI * ti / f.td) : 0.0;
        erg[i] = w;
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export function interpolieren(tw: number[], w: number[], t: Float64Array, faktor: number, halten = false): Float64Array {
    //--------------------------------------------------------------------------------------------
    // Aufzeichnung (tw, w) linear an den Zeitpunkten t, außerhalb der Aufzeichnung 0; halten: nach dem Ende
    // bleibt der letzte Wert stehen (Bodenverschiebung)
    const erg = new Float64Array(t.length);
    if (tw.length === 0 || w.length === 0) return erg;
    const n = Math.min(tw.length, w.length);
    let j = 0;
    for (let i = 0; i < t.length; i++) {
        const ti = t[i];
        if (halten && ti > tw[n - 1]) { erg[i] = faktor * w[n - 1]; continue; }
        if (ti < tw[0] || ti > tw[n - 1]) continue;
        while (j < n - 2 && ti > tw[j + 1]) j++;
        if (n === 1) { erg[i] = faktor * w[0]; continue; }
        const dt = tw[j + 1] - tw[j];
        erg[i] = faktor * (dt > 0 ? w[j] + (w[j + 1] - w[j]) * (ti - tw[j]) / dt : w[j]);
    }
    return erg;
}

//------------------------------------------------------------------------------------------------
export interface TAccDatei {
    dt: number;
    a: number[][];                                    // Beschleunigungen je Richtung der Datei (x, y, z), m/s²
    u: number[][];                                    // Bodenverschiebungen je Richtung (x, y, z), m, ggf. leer
    n_kopf: number;                                   // Anzahl der Messpunkte laut Kopf
}

export interface TDateiInhalt {
    at2: { dt: number, werte: number[] } | null;      // PEER-Format: Beschleunigung in g, konstanter Zeitschritt
    acc?: TAccDatei | null;                           // acc-Format (Kopf: Δt; Anzahl Spalten a und u; Anzahl Messpunkte)
    spalten: number[][];                              // sonst: Zahlenspalten (Zeilen mit Text werden übersprungen)
    zeilen: number;
}

//------------------------------------------------------------------------------------------------
export function datei_lesen(text: string): TDateiInhalt {
    //--------------------------------------------------------------------------------------------
    const zeilen = text.split(/\r?\n/);
    // PEER NGA (AT2): Kopf mit "NPTS= 4000, DT= .0050 SEC", danach die Werte in g, mehrere je Zeile
    for (let i = 0; i < Math.min(zeilen.length, 10); i++) {
        const npts = /NPTS\s*=\s*(\d+)/i.exec(zeilen[i]);
        const dt = /DT\s*=\s*([0-9.eE+-]+)/i.exec(zeilen[i]);
        if (npts && dt) {
            const werte: number[] = [];
            for (let k = i + 1; k < zeilen.length; k++) {
                for (const s of zeilen[k].trim().split(/\s+/)) if (s !== '' && Number.isFinite(Number(s))) werte.push(Number(s));
            }
            const n = Math.min(Number(npts[1]), werte.length);
            return { at2: { dt: Number(dt[1]), werte: werte.slice(0, n) }, spalten: [], zeilen: n };
        }
    }
    const acc = acc_lesen(zeilen);
    if (acc) return { at2: null, acc: acc, spalten: [], zeilen: acc.a[0].length };
    // Spalten: Trenner ; Tabulator oder Leerzeichen (dann ist das Komma ein Dezimalkomma), sonst Komma (CSV)
    const spalten: number[][] = [];
    let n = 0;
    for (const zeile of zeilen) {
        const z = zeile.trim();
        if (z === '') continue;
        let teile: string[];
        if (/[;\t]/.test(z)) teile = z.split(/[;\t]+/).map((s) => s.trim().replace(/,/g, '.'));
        else if (/,\s/.test(z) || (!/\s/.test(z) && z.includes(','))) teile = z.split(',').map((s) => s.trim());
        else teile = z.split(/\s+/).map((s) => s.replace(/,/g, '.'));
        teile = teile.filter((s) => s !== '');
        const werte = teile.map((s) => Number(s));
        if (werte.length === 0 || werte.some((w) => !Number.isFinite(w))) continue;     // Kopfzeilen
        for (let j = 0; j < werte.length; j++) {
            while (spalten.length <= j) spalten.push(new Array(n).fill(NaN));
            spalten[j].push(werte[j]);
        }
        for (let j = werte.length; j < spalten.length; j++) spalten[j].push(NaN);
        n++;
    }
    return { at2: null, spalten: spalten, zeilen: n };
}

//------------------------------------------------------------------------------------------------
function acc_lesen(zeilen: string[]): TAccDatei | null {
    //--------------------------------------------------------------------------------------------
    // acc-Format: 1. Zeile Δt [s], 2. Zeile Anzahl der Spalten mit Bodenbeschleunigungen [m/s²] und mit
    // Bodenverschiebungen [m] (je bis zu 3: x, y, z), 3. Zeile Anzahl der Messpunkte, danach je Zeile erst die
    // Beschleunigungen, dann die Verschiebungen. Gibt null zurück, wenn der Kopf nicht passt.
    const teile = (z: string) => z.trim().split(/[\s;]+/).filter((s) => s !== '').map((s) => Number(s.replace(/,/g, '.')));
    const z = zeilen.filter((l) => l.trim() !== '');
    if (z.length < 4) return null;
    const k1 = teile(z[0]), k2 = teile(z[1]), k3 = teile(z[2]);
    if (k1.length !== 1 || k2.length !== 2 || k3.length !== 1) return null;
    const dt = k1[0], na = k2[0], nu = k2[1], n = k3[0];
    if (!(dt > 0) || !Number.isInteger(na) || !Number.isInteger(nu) || !Number.isInteger(n)) return null;
    if (na < 1 || na > 3 || nu < 0 || nu > 3 || n < 1) return null;
    const a: number[][] = Array.from({ length: na }, () => []);
    const u: number[][] = Array.from({ length: nu }, () => []);
    for (let i = 3; i < z.length && a[0].length < n; i++) {
        const w = teile(z[i]);
        if (w.length < na + nu || w.slice(0, na + nu).some((x) => !Number.isFinite(x))) {
            if (i === 3) return null;                  // erste Datenzeile passt nicht: kein acc-Format
            break;
        }
        for (let j = 0; j < na; j++) a[j].push(w[j]);
        for (let j = 0; j < nu; j++) u[j].push(w[na + j]);
    }
    return { dt: dt, a: a, u: u, n_kopf: n };
}

//------------------------------------------------------------------------------------------------
export function nj_koeffizienten(omega: number, xi: number, dt: number): number[] {
    //--------------------------------------------------------------------------------------------
    // Nigam-Jennings (Chopra, Dynamics of Structures, Tab. 5.2.1) für q'' + 2 xi omega q' + omega² q = p(t),
    // p linear im Zeitschritt, 0 <= xi < 1:
    //   q'(i+1) = A' q(i) + B' q'(i) + C' p(i) + D' p(i+1)
    const k = omega * omega;
    const wq = Math.sqrt(1.0 - xi * xi);
    const wd = omega * wq;
    const e = Math.exp(-xi * omega * dt);
    const s = Math.sin(wd * dt);
    const c = Math.cos(wd * dt);
    const A = e * (xi / wq * s + c);
    const B = e * s / wd;
    const C = (2.0 * xi / (omega * dt) + e * (((1.0 - 2.0 * xi * xi) / (wd * dt) - xi / wq) * s - (1.0 + 2.0 * xi / (omega * dt)) * c)) / k;
    const D = (1.0 - 2.0 * xi / (omega * dt) + e * ((2.0 * xi * xi - 1.0) / (wd * dt) * s + 2.0 * xi / (omega * dt) * c)) / k;
    const Ap = -e * omega / wq * s;
    const Bp = e * (c - xi / wq * s);
    const Cp = (-1.0 / dt + e * ((omega / wq + xi / (dt * wq)) * s + c / dt)) / k;
    const Dp = (1.0 - e * (xi / wq * s + c)) / (k * dt);
    return [A, B, C, D, Ap, Bp, Cp, Dp];
}


//------------------------------------------------------------------------------------------------
export function rayleigh_koeffizienten(z: TZeitverlauf): { alpha: number, beta: number } {
    //--------------------------------------------------------------------------------------------
    // C = alpha M + beta K: direkt eingegeben oder so, dass bei zwei Frequenzen die Dämpfungsgrade stimmen
    if (z.rayleigh_art === 'koeffizienten') return { alpha: z.rayleigh_alpha, beta: z.rayleigh_beta };
    const w1 = 2.0 * Math.PI * z.rayleigh_f[0];
    const w2 = 2.0 * Math.PI * z.rayleigh_f[1];
    const xi1 = z.rayleigh_xi[0] / 100.0;
    const xi2 = z.rayleigh_xi[1] / 100.0;
    const beta = 2.0 * (xi2 * w2 - xi1 * w1) / (w2 * w2 - w1 * w1);
    const alpha = 2.0 * xi1 * w1 - beta * w1 * w1;
    return { alpha: alpha, beta: beta };
}

//------------------------------------------------------------------------------------------------
export function daempfung_werte(z: TZeitverlauf, omega: number[]): number[] {
    //--------------------------------------------------------------------------------------------
    // Dämpfungsgrad xi je Eigenform (als Bruch, nicht in %)
    if (z.daempfung === 'rayleigh') {
        const r = rayleigh_koeffizienten(z);
        return omega.map((w) => r.alpha / (2.0 * w) + r.beta * w / 2.0);
    }
    if (z.daempfung === 'liste') {
        const l = zahlenliste(z.xi_liste);
        return omega.map((_, i) => (l.length === 0 ? z.xi : l[Math.min(i, l.length - 1)]) / 100.0);
    }
    return omega.map(() => z.xi / 100.0);
}

//------------------------------------------------------------------------------------------------
// Ergebnisse
//------------------------------------------------------------------------------------------------

interface TModal {
    m: number[];            // generalisierte Massen
    Lx: number[];           // phi^T M r_x
    Lz: number[];
    Mtot_x: number;         // Gesamtmasse in x bzw. z (r^T M r über alle Freiheitsgrade inkl. Lagern)
    Mtot_z: number;
    Mall_x: number;         // mit allen Eigenformen erreichbar: b^T M^-1 b, b = M r inkl. Lagern
    Mall_z: number;
}

export interface TExtrem { max: number; tmax: number; min: number; tmin: number }

export interface TZVStatik {
    name: string;                        // z. B. „Kombination 1“
    lf_index: number;                    // Index der statischen Ergebnisse der Elemente (Lastfall bzw. Kombination)
    knoten: number[][];                  // [Knoten][u, w, phi] in m bzw. rad
    stab: number[][];                    // [Element][Na, Va, Ma, Ne, Ve, Me]
    lager: number[][];                   // [Knoten][Ax', Az', My]
    nichtlinear: boolean;                // Stufe 5d: nichtlinear gerechnet (Federn starten aus diesem Zustand)
    u_el?: number[][];                   // [Element][Freiheitsgrad] Verschiebungen, auch Gelenke und innere (P-Δ mit N(t))
}

export interface TZVHuelle {
    x: number[];                         // Stellen im Element (wie die statische Zustandslinie, dazu Zwischenstellen)
    zusatz: boolean[];                   // [Stelle] true = Zwischenstelle, nur für Grafik und Größtwerte, nicht in den Tabellen
    stat: number[][];                    // [Stelle][N, V, M] des statischen Ausgangszustands
    werte: TExtrem[][];                  // [Stelle][N, V, M]
}

export interface TZVFest {
    // Kraftanregung mit Elementlasten, Werte für f = 1: Abweichung der Schnittgrößen von der Geraden zwischen den
    // Stabenden und Verformungen (lokal, m) im Element bei festgehaltenen Knoten
    x: number[];                         // Stellen wie in der Hüllkurve (TZVHuelle)
    zusatz: boolean[];                   // ebenso
    dSG: number[][];                     // [Stelle][N, V, M]
    u: number[];
    w: number[];
}

export interface TZVTraegheit {
    // Trägheitskräfte der Stabmasse: Abweichung der Schnittgrößen von der Geraden zwischen den Stabenden je Koordinate q_n = 1
    nr: number[];                        // Nummern der Koordinaten mit Beitrag
    dSG: number[][][];                   // [Index in nr][Stelle wie in der Hüllkurve][N, V, M]
}

export interface TZVKraft {
    // aufgebrachte Last über der Zeit (kN bzw. kNm, beim Faktor ohne Einheit), wie im Dialog gewählt
    art: 'summe_x' | 'summe_z' | 'knoten' | 'faktor' | 'stoss';
    knoten: number;                      // FE-Knotenindex, nur bei 'knoten'
    richtung: number;                    // 0 = Px, 1 = Pz, 2 = M
    werte: Float64Array;
}

export interface TZVErgebnis {
    t: Float64Array;
    agx: Float64Array | null;            // Bodenbeschleunigung in m/s² (mit Faktor)
    agz: Float64Array | null;
    ugx: Float64Array | null;            // Bodenverschiebung in m (nur aus Datei)
    ugz: Float64Array | null;
    f: Float64Array | null;              // Zeitfunktion der Kraftanregung
    kraft: TZVKraft | null;              // Kraft im eigenen Diagramm, null = keine
    u_k: Float64Array;                   // Verschiebung des Kontrollknotens (m bzw. rad)
    ug_k: Float64Array | null;           // Bodenverschiebung in Richtung des Kontrollfreiheitsgrads (m)
    Vx: Float64Array;                    // Summe der Lagerkräfte in globaler x- bzw. z-Richtung
    Vz: Float64Array;
    kontroll_knoten: number;             // FE-Knotenindex
    kontroll_richtung: number;
    xi: number[];
    knoten: TExtrem[][];                 // [Knoten][u, w, phi]
    lager: (TExtrem | null)[][];         // [Knoten][Ax', Az', My], null = keine Lagerung in dieser Richtung
    stab: TExtrem[][];                   // [Element][Na, Va, Ma, Ne, Ve, Me]
    anfang: { stat: number, modal: number, knoten: number, richtung: number } | null;   // Anfangsverformung
    tabelle_k: number;
    tabellen_voll: boolean;              // Ausdruck mit allen Tabellen statt nur Extremwerten
    statik: TZVStatik | null;            // statischer Ausgangszustand (in allen Werten oben schon enthalten)
    huelle: TZVHuelle[];                 // je Element (Balken): max/min über t an den Teilungspunkten und Zwischenstellen
    // Darstellung „Koordinaten mal Formen“: Zustand(t_i) = statik + Σ_n q_n(t_i) · Form n. Formen: Ansatzvektoren
    // (Eigenformen bzw. Ritz-Vektoren), bei FNA dazu je nichtlinearer Feder die Pseudokraft (ohne Verschiebung), bei Kraftanregung f(t) mit den Volleinspanngrößen
    q: Float64Array[];                   // Koordinaten q_n(t)
    formen: number[][];                  // [n][Gleichung] Verschiebungsform
    stab_modal: number[][][];            // [n][Element][6] Stabendgrößen für q_n = 1
    lager_modal: number[][][];           // [n][Knoten][3] Lagerkräfte für q_n = 1
    fest: (TZVFest | null)[];            // je Element, null = ohne Elementlasten der Kraftanregung
    traegheit: (TZVTraegheit | null)[];  // je Element, null = ohne Masse
    federn: TZVFeder[];                  // nichtlineare Federn (FNA), sonst leer
    fna: TZVFNA | null;                  // Angaben zum nichtlinearen Verfahren
    energie: TEnergie | null;            // Energien, modal nur die der gerechneten Eigenformen bzw. Ansatzvektoren
    direkt: TZVDirekt | null;            // Angaben zur Zeitintegration am vollen System
    stoss: TZVStoss | null;              // Stoßkörper (nur Zeitintegration)
    pdelta: TZVPDelta | null;            // P-Δ mit N(t) (nur Zeitintegration): Anteil an Stabendgrößen und Lagerkräften
}

//------------------------------------------------------------------------------------------------
export interface TEnergie {
    //--------------------------------------------------------------------------------------------
    // Energiebilanz zu den gespeicherten Zeitpunkten in kNm: kinetisch + elastisch + Dämpfung + Rest = W + E_0
    kin: Float64Array;
    el: Float64Array;
    daempfung: Float64Array;   // von der Dämpfung aufgenommen
    federn: Float64Array | null;   // von nichtlinearen Federn und Stoßkörper dissipiert (null ohne beide)
    W: Float64Array;           // Arbeit der äußeren Kräfte (bei Bodenbeschleunigung der Kräfte -M r a_g)
    E0: number;                // Energie der Anfangsverformung, beim Stoß dazu die Bewegungsenergie des Körpers
    rest: number | null;       // größte Restdifferenz über alle Rechenschritte, Anteil an der größten Energie
                               // (null = modal linear, die Bilanz geht dort von selbst auf und ist keine Kontrolle)
}

export interface TZVDirekt {
    verfahren: string;                   // mit Parametern
    dt: number;                          // Rechenschritt in s
    ausgabe_k: number;                   // gespeichert ist jeder k-te Rechenschritt
    hinweise: string[];
}

//------------------------------------------------------------------------------------------------
export interface TZVStoss {
    //--------------------------------------------------------------------------------------------
    eingabe: TStosskoerper;              // Stand der Rechnung
    knoten: number;                      // FE-Knotenindex
    n: [number, number];                 // Richtung global
    starr: boolean;                      // Knoten in Stoßrichtung unverschieblich
    u_n: Float64Array;                   // Verschiebung des Knotens in Stoßrichtung gegenüber dem Ausgangszustand in m
    werte: TStossLoesung;
}

export interface TZVFeder {
    name: string;                        // Stelle, z. B. „1 Ma“, „Knoten 2 φ“
    art: 'N' | 'V' | 'M';
    kennlinie: string;
    s: Float64Array;                     // Federverformung (Kennliniensinn) in m bzw. rad
    F: Float64Array;                     // Federkraft (Kennliniensinn)
    s_ext: TExtrem;
    F_ext: TExtrem;
    N: Float64Array | null;              // Normalkraft an der Feder (nur mit M-N-Interaktion)
    N_ext: TExtrem | null;
    Fy: { plus: Float64Array, minus: Float64Array } | null;   // wirksame Fließgrenzen (nur mit M-N-Interaktion)
    zustand: Uint16Array;                // Zustand je Zeitschritt als Index in zustand_liste
    zustand_liste: string[];
    E_hyst: number;                      // umgesetzte (dissipierte) Arbeit ∫F ds - elastischer Anteil am Ende
    ort: { art: 'gelenk', element: number, i: number } | { art: 'knoten', nod: number, richtung: number };
    stat: { s: number, F: number } | null;   // im nichtlinearen statischen Ausgangszustand (Kennliniensinn)
    zustand_anfang: string;              // nach dem statischen Ausgangszustand bzw. '' ohne
    zustand_ende: string;
}

interface TZVFNA {
    verfahren: string;
    n_eigen: number;                     // Eigenformen
    n_ansatz: number;                    // Ansatzvektoren insgesamt (Eigenformen + Federvektoren, ohne abhängige)
    n_statisch: number;                  // davon quasistatisch
    teilschritte: number;                // Zeitschritte, die geteilt werden mussten
    ereignisse: { t: number, stelle: string, zustand: string }[];
    xi_gekappt: boolean;
}

export let zv_erg: TZVErgebnis | null = null;
export let dyn_modal: TModal | null = null;

//------------------------------------------------------------------------------------------------
export function ausschwingen_aktiv(z: TZeitverlauf): boolean {
    //--------------------------------------------------------------------------------------------
    // Ausschwingen aus einem Lastfall oder, ohne Lastfall, aus der Verformung durch eine Einheitskraft am
    // angegebenen Knoten (skaliert auf den angegebenen Wert)
    return z.anfang_lf > 0 || (z.anfang_knoten !== '' && z.anfang_wert !== 0.0)
}

// in der Grafik gewählter Zeitschritt (Kurvenkasten, Abspielen); nach jeder Rechnung der Zeitpunkt des
// betragsgrößten Werts am Kontrollknoten
export const zv_zeit = { i: 0 };

export function set_zv_erg(e: TZVErgebnis | null) {
    zv_erg = e;
    zv_zeit.i = 0;
    if (e) {
        let best = 0.0
        for (let i = 0; i < e.u_k.length; i++) if (Math.abs(e.u_k[i]) > best) { best = Math.abs(e.u_k[i]); zv_zeit.i = i }
    }
}
export function set_dyn_modal(m: TModal | null) { dyn_modal = m; }

//------------------------------------------------------------------------------------------------
export function extrem_neu(): TExtrem {
    //--------------------------------------------------------------------------------------------
    return { max: -Infinity, tmax: 0, min: Infinity, tmin: 0 };
}

//------------------------------------------------------------------------------------------------
export function extrem_dazu(e: TExtrem, w: number, t: number) {
    //--------------------------------------------------------------------------------------------
    if (w > e.max) { e.max = w; e.tmax = t; }
    if (w < e.min) { e.min = w; e.tmin = t; }
}

//---------------------------------------------------------------------------------------------------------------
//------------------------------------------------------------------------------------------------
const MIN_INTERVALLE = 4                 // je Element, die Trägheitskräfte krümmen die Zustandslinien

export interface TZVStelle {
    x: number;
    index: number;                       // Nummer der Stelle in der Eingabe; Zwischenstelle: Stelle davor
    anteil: number;                      // 0 = vorhandene Stelle, sonst Lage zwischen index und index + 1
}

export function zv_zwischenstellen(xs: number[]): TZVStelle[] {
    // Stellen eines Elements so ergänzen, dass es mindestens MIN_INTERVALLE Intervalle hat. Die vorhandenen Stellen
    // bleiben (doppelte an Einzellasten zählen nicht als Intervall), jedes Intervall wird gleich oft geteilt
    let intervalle = 0
    for (let k = 1; k < xs.length; k++) {
        if (xs[k] - xs[k - 1] > 1e-9) intervalle++
    }
    let teile = 1
    if (intervalle > 0) teile = Math.max(1, Math.ceil(MIN_INTERVALLE / intervalle))
    const stellen: TZVStelle[] = []
    for (let k = 0; k < xs.length; k++) {
        stellen.push({ x: xs[k], index: k, anteil: 0.0 })
        if (k === xs.length - 1) break
        const dx = xs[k + 1] - xs[k]
        if (dx <= 1e-9) continue
        for (let j = 1; j < teile; j++) stellen.push({ x: xs[k] + dx * j / teile, index: k, anteil: j / teile })
    }
    return stellen
}

//------------------------------------------------------------------------------------------------
export function zv_ausgang_intern(art: Ausgangsart = zeitverlauf.ausgang_art, nr = zeitverlauf.ausgang_nr): number {
    //-----------------------------------------------------------------------------------------------------------
    // Ausgangszustand des Zeitverlaufs als Nummer (1-basiert) in der Rechenliste: Bauphase k = k, Kombination j = nbau + j
    // art, nr: anderer Zustand, z. B. die Normalkraft für K − K_G (dyn_N_art, dyn_N_nr)
    if (art === 'bauablauf') return nr
    if (art === 'kombination') return nbau_r + nr
    return 0
}
