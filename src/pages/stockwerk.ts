// Antwortspektrum: Verschiebungen d_s = q_d · d_e (EN 1998-1, 4.3.4) und Begrenzung der Stockwerksverschiebung
// (EN 1998-1, 4.4.3.2), für das Ersatzkraftverfahren und das multimodale Verfahren in x.
//
//   d_e   Verschiebung aus der linearen Rechnung mit dem Bemessungsspektrum (Th. I. O., ohne Grundzustand)
//   d_s = q_d · d_e,  q_d = q, wenn nichts anderes angegeben ist (EN 4.3.4(1)P mit Anmerkung); auf Wunsch bei
//   T_1 < T_C q_d = 1 + (q − 1) T_C/T_1 (Anhang B, Gl. B.10 mit q_u = q). d_s braucht nicht größer zu sein als der
//   Wert aus dem elastischen Spektrum (EN 4.3.4): d_s,el = Überlagerung der Anteile · S_e(T)/S_d(T) je Fall; mit
//   Anhang B ist die Grenze 3 · d_s,el (Gl. B.11).
//   d_r = Unterschied der mittleren Verschiebungen d_s an Ober- und Unterkante des Geschosses (EN 4.4.2.2(2))
//   Nachweis d_r · ν ≤ α · h,  α = 0,005 / 0,0075 / 0,010 (EN 4.4.3.2(1) a, b, c), ν nach EN 4.4.3.2(2)
//   θ = P_tot · d_r / (V_tot · h) (EN 4.4.2.2(2), DIN 4149 Gl. 39): ≤ 0,1 Th. II. O. entbehrlich, bis 0,2 Faktor
//   1/(1 − θ), bis 0,3 Th. II. O. rechnen, darüber unzulässig. P_tot = Gewicht (g = 10 m/s², wie die Massen aus
//   Lasten) aller Knoten oberhalb der Unterkante des Geschosses, V_tot = Summe der Erdbebenkräfte in x dieser Knoten
//   (Ersatzkraft: F_i; multimodal: K φ_n q_n je Eigenform, dann überlagert).
//
// Ebenen: z-Werte der Geschossdecken, aus der Eingabe oder automatisch alle Höhen der Knoten des Systems
// (ohne die Zwischenknoten, die nur die Rechnung anlegt) oberhalb des Fußpunkts. Mittel über alle Knoten
// der Ebene. Je „Fall“ (Ersatzkraft: einer, multimodal: je Eigenform) werden die Mittelwerte gebildet; d_e und d_r
// entstehen aus diesen Anteilen mit derselben Überlagerung wie alle anderen Größen (multimodal: SRSS bzw. CQC
// je Größe, also auch für die Differenz, nicht aus den überlagerten Verschiebungen).

import { msg, str } from '@lit/localize';
import { antwortspektrum, spektrum_gewaehlt, spektrum_werte } from './antwortspektrum';
import { zahl_aus } from './spektren/spektrum';
import { myFormat } from './utility';
import type { TZVBlock } from './ausgabe';

export type TGrenze = '0.005' | '0.0075' | '0.010';

export interface TVsKnoten {
    x: number;
    z: number;
    gelagert: boolean;
    system: boolean;                     // Knoten des Systems (nicht nur in der Rechnung angelegt)
}

export interface TVsEbene {
    z: number;
    knoten: number[];                    // 0-basiert
    de: number;                          // mittlere Verschiebung d_e in x [m] (überlagert, ≥ 0)
    ds: number;                          // q_d · d_e, ggf. begrenzt
    ds_el: number;                       // Grenze el_faktor · d_s,el [m], NaN = keine
    begrenzt: boolean;                   // ds = ds_el
}

export interface TVsGeschoss {
    unten: number;                       // Index der Ebene
    oben: number;
    h: number;                           // Geschosshöhe [m]
    dr: number;                          // d_r = q_d · (Unterschied der mittleren d_e) [m], ggf. begrenzt
    dr_el: number;                       // Grenze aus dem elastischen Spektrum [m], NaN = keine
    begrenzt: boolean;
    wert: number;                        // d_r · ν / h
    ok: boolean;
    P: number;                           // P_tot [kN]
    V: number;                           // V_tot [kN]
    theta: number;                       // P_tot d_r / (V_tot h)
}

export interface TVsErgebnis {
    qd: number;
    qd_text: string;                     // Herkunft von q_d
    T1: number;                          // Grundperiode [s] (Ersatzkraft: T_1, multimodal: größte effektive Masse in x)
    TC: number;                          // Kontrollperiode T_C des Spektrums [s], NaN = nicht bekannt
    el_faktor: number;                   // Grenze d_s ≤ el_faktor · d_s,el: 1 (EN 4.3.4), 3 (Anhang B, B.11), 0 = keine
    nu: number;
    nu_text: string;                     // Herkunft von ν
    alpha: number;
    automatisch: boolean;                // Ebenen aus den Knotenhöhen
    fuss_z: number;
    ebenen: TVsEbene[];                  // vom Fußpunkt nach oben
    geschosse: TVsGeschoss[];
    ds_max: number;                      // größtes d_s eines Knotens [m]
    ds_max_knoten: number;
    theta_max: number;                   // größtes θ der Geschosse (NaN: keins)
    faktor: number;                      // auf die Erdbebengrößen angewandter Faktor 1/(1 − θ_max), sonst 1
    hinweise: string[];
    fehler: string;
}

/** z-Werte aus einem Text wie „0; -3,5; -7“ (Trennung durch ; oder Leerzeichen, Komma als Dezimalzeichen) */
export function ebenen_aus_text(t: string): number[] {
    return t.split(/[;\s]+/).map((s) => s.trim()).filter((s) => s !== '').map((s) => Number(s.replace(',', '.')));
}

/**
 * ν nach der Norm des gewählten Spektrums (Eingabe leer) und Hinweise zur Schadensbegrenzung (Normtexte in vorlagen/):
 * - EN 1998-1, 4.4.3.2(2), Anmerkung: empfohlen 0,5 für Bedeutungskategorie I, II und 0,4 für III, IV (γ_I ≥ 1,2).
 * - DIN EN 1998-1/NA:2023-11, NDP zu 4.4.3.2(2): ν = 0,4 für Kategorie IV; für I bis III entfällt der Nachweis der
 *   Schadensbegrenzung (NDP zu 2.1(1)P).
 * - DIN EN 1998-1/NA:2011-01, NDP zu 4.4.3.2(2): kein Wert, nur „nichttragende Bauteile müssen standhalten“.
 * - DIN 4149:2005: keine Begrenzung der Stockwerksverschiebung, nur d_s = q · d_e (6.3, Gl. 33) und 6.4(2).
 */
export function nu_norm(): { nu: number; text: string; hinweis: string } {
    const s = spektrum_gewaehlt();
    const p = s ? spektrum_werte(s) : {};
    const gI = zahl_aus(p.gamma_I);
    const kat = !Number.isFinite(gI) ? '' : gI >= 1.4 - 1e-9 ? 'IV' : gI >= 1.2 - 1e-9 ? 'III' : gI >= 1.0 - 1e-9 ? 'II' : 'I';
    const empfohlen = Number.isFinite(gI) && gI >= 1.2 - 1e-9 ? 0.4 : 0.5;
    const en_text = msg('Empfehlung EN 1998-1, 4.4.3.2(2)') + (kat ? ', ' + msg('Kategorie') + ' ' + kat : '');
    switch (s?.id) {
        case 'NA2023':
            return {
                nu: 0.4, text: 'NA:2023-11, NDP 4.4.3.2(2)',
                hinweis: kat === 'IV' ? '' : msg('Hinweis: nach DIN EN 1998-1/NA:2023-11 (NDP zu 2.1(1)P) entfällt der Nachweis der Schadensbegrenzung für die Bedeutungskategorien I bis III; ν = 0,4 gilt für Kategorie IV. Die Stockwerksverschiebung ist hier nur zur Information.'),
            };
        case 'NA2011':
            return { nu: empfohlen, text: en_text, hinweis: msg('Hinweis: DIN EN 1998-1/NA:2011-01 legt ν nicht fest (NDP zu 4.4.3.2(2): nichttragende Bauteile müssen den Verformungen standhalten); ν nach der Empfehlung der EN.') };
        case 'DIN4149':
            return { nu: empfohlen, text: en_text, hinweis: msg('Hinweis: DIN 4149:2005 begrenzt die Stockwerksverschiebung nicht (6.3: d_s = q · d_e, Gl. 33; 6.4(2): nichttragende Bauteile müssen standhalten). Die Tabelle ist nur zur Information, ν nach der Empfehlung der EN 1998-1.') };
        default:
            return { nu: empfohlen, text: en_text, hinweis: '' };
    }
}

const TOL = 1e-3;                        // Knoten gehören zu einer Ebene, wenn |z − z_E| ≤ 1 mm

/**
 * ux[f][k]: Verschiebung in x des Knotens k im Fall f (Ersatzkraft: ein Fall, multimodal: je Eigenform q_n φ_n),
 * kombi: Überlagerung der Anteile eines Werts über die Fälle (Ersatzkraft |v₀|, multimodal SRSS bzw. CQC).
 */
export function verschiebung_rechnen(knoten: TVsKnoten[], ux: number[][], kombi: (v: number[]) => number,
    fx: number[][], gewicht: number[], spek: { T: number[]; Sd: number[]; T1: number }): TVsErgebnis {
    const a = antwortspektrum;
    const erg: TVsErgebnis = {
        qd: NaN, qd_text: '', T1: spek.T1, TC: NaN, el_faktor: 0, nu: NaN, nu_text: '', alpha: Number(a.vs_grenze), automatisch: a.vs_ebenen.trim() === '',
        fuss_z: NaN, ebenen: [], geschosse: [], ds_max: 0.0, ds_max_knoten: -1, theta_max: NaN, faktor: 1.0, hinweise: [], fehler: '',
    };

    // q_d: Eingabe, sonst q des Spektrums (Wertetabelle ohne q: 1)
    const s = spektrum_gewaehlt();
    const pw = s ? spektrum_werte(s) : {};
    const q_spektrum = s && s.parameter.some((p) => p.id === 'q') ? zahl_aus(pw.q) : NaN;
    const tc = s?.tc?.(pw);
    erg.TC = tc !== undefined && tc > 0 ? tc : NaN;
    let anhang_b = false;
    if (a.vs_qd.trim() !== '') {
        erg.qd = zahl_aus(a.vs_qd); erg.qd_text = msg('Eingabe');
    } else if (Number.isFinite(q_spektrum)) {
        erg.qd = q_spektrum; erg.qd_text = '= q';
        if (a.vs_qd_b) {
            const tt = ', T_1 = ' + myFormat(erg.T1, 3, 3) + ' s, T_C = ' + myFormat(erg.TC, 2, 3) + ' s';
            if (!Number.isFinite(erg.TC) || !(erg.T1 > 0)) {
                erg.hinweise.push(msg('Hinweis: q_d nach Anhang B geht nur mit bekannter Kontrollperiode T_C und Grundperiode T_1; gerechnet mit q_d = q.'));
            } else if (erg.T1 < erg.TC && q_spektrum > 1.0) {
                anhang_b = true;
                erg.qd = 1.0 + (q_spektrum - 1.0) * erg.TC / erg.T1;
                erg.qd_text = '= 1 + (q − 1) · T_C/T_1, ' + msg('Anhang B, B.10 mit q_u = q') + tt;
            } else {
                erg.qd_text = '= q, ' + (q_spektrum > 1.0 ? 'T_1 ≥ T_C' : 'q = 1') + tt;
            }
        }
    } else {
        erg.qd = 1.0; erg.qd_text = msg('Spektrum ohne q, angenommen');
        erg.hinweise.push(msg('Hinweis: das Spektrum hat keinen Verhaltensbeiwert q; q_d = 1 angenommen. Bei einem Bemessungsspektrum mit q > 1 gib q_d im Dialog an.'));
    }
    const norm = nu_norm();
    if (a.vs_nu.trim() !== '') { erg.nu = zahl_aus(a.vs_nu); erg.nu_text = msg('Eingabe'); }
    else { erg.nu = norm.nu; erg.nu_text = norm.text; }
    // NA:2011 nur ohne Eingabe (der Hinweis begründet den Wert), die anderen sagen, ob der Nachweis gefordert ist
    if (norm.hinweis && !(spektrum_gewaehlt()?.id === 'NA2011' && a.vs_nu.trim() !== '')) erg.hinweise.push(norm.hinweis);
    if (!(erg.qd > 0.0)) { erg.fehler = msg('Verschiebungen: q_d muss größer als null sein'); return erg; }
    if (!(erg.nu > 0.0 && erg.nu <= 1.0)) { erg.fehler = msg('Stockwerksverschiebung: ν muss zwischen 0 und 1 liegen'); return erg; }
    if (!(erg.alpha > 0.0)) erg.alpha = 0.005;

    const nf = ux.length;
    const v = new Array(nf).fill(0.0);
    const E = (wert: (f: number) => number) => { for (let f = 0; f < nf; f++) v[f] = wert(f); return kombi(v); };

    // Grenze aus dem elastischen Spektrum: je Fall S_e(T)/S_d(T), mit Anhang B das Dreifache (B.11)
    const r_el = spek.T.map((T, f) => s?.se && spek.Sd[f] > 0.0 && T > 0.0 ? s.se(T, pw, 'h') / spek.Sd[f] : NaN);
    if (a.vs_elastisch) {
        if (r_el.length > 0 && r_el.every((r) => Number.isFinite(r) && r > 0.0)) erg.el_faktor = anhang_b ? 3.0 : 1.0;
        else erg.hinweise.push(msg('Hinweis: d_s wird nicht auf den Wert aus dem elastischen Spektrum begrenzt, weil das elastische Spektrum (z. B. bei einer Wertetabelle) oder die Periode nicht bekannt ist.'));
    }
    const ds_von = (w: (f: number) => number) => {
        const d = erg.qd * E(w);
        if (erg.el_faktor === 0) return { d, el: NaN, b: false };
        const el = erg.el_faktor * E((f) => r_el[f] * w(f));
        return el < d * (1.0 - 1e-12) ? { d: el, el, b: true } : { d, el, b: false };
    };

    // größtes d_s eines Knotens (z. B. für Fugen, EN 4.4.2.7)
    knoten.forEach((_, k) => {
        const d = ds_von((f) => ux[f][k]).d;
        if (d > erg.ds_max) { erg.ds_max = d; erg.ds_max_knoten = k; }
    });

    // Fußpunkt: tiefster gelagerter Knoten (z zeigt nach unten)
    const gelagert = knoten.filter((k) => k.gelagert);
    if (gelagert.length === 0) { erg.fehler = msg('Stockwerksverschiebung: kein gelagerter Knoten'); return erg; }
    erg.fuss_z = Math.max(...gelagert.map((k) => k.z));

    let zs: number[];
    if (erg.automatisch) {
        zs = knoten.filter((k) => k.system).map((k) => k.z);
    } else {
        zs = ebenen_aus_text(a.vs_ebenen);
        if (zs.some((z) => !Number.isFinite(z))) { erg.fehler = msg('Stockwerksverschiebung: die Geschossebenen sind keine Zahlen'); return erg; }
        zs.push(erg.fuss_z);
    }
    // eindeutig, vom Fußpunkt nach oben (absteigendes z), nur bis zum Fußpunkt
    zs = zs.filter((z) => z <= erg.fuss_z + TOL).sort((p, q) => q - p);
    const eindeutig: number[] = [];
    for (const z of zs) if (eindeutig.length === 0 || Math.abs(eindeutig[eindeutig.length - 1] - z) > TOL) eindeutig.push(z);

    for (const z of eindeutig) {
        let im = knoten.map((k, i) => ({ k, i })).filter(({ k }) => k.system && Math.abs(k.z - z) <= TOL).map(({ i }) => i);
        if (im.length === 0) im = knoten.map((k, i) => ({ k, i })).filter(({ k }) => Math.abs(k.z - z) <= TOL).map(({ i }) => i);
        if (im.length === 0) {
            erg.hinweise.push(msg(str`Hinweis: auf der Ebene z = ${myFormat(z, 2, 3)} m liegt kein Knoten, sie wird übergangen`));
            continue;
        }
        erg.ebenen.push({ z, knoten: im, de: 0.0, ds: 0.0, ds_el: NaN, begrenzt: false });
    }
    if (erg.ebenen.length < 2) { erg.fehler = msg('Stockwerksverschiebung: es gibt keine Geschossebene oberhalb des Fußpunkts'); return erg; }

    const mittel = (e: TVsEbene, f: number) => e.knoten.reduce((sum, k) => sum + ux[f][k], 0.0) / e.knoten.length;
    for (const e of erg.ebenen) {
        e.de = E((f) => mittel(e, f));
        const w = ds_von((f) => mittel(e, f));
        e.ds = w.d; e.ds_el = w.el; e.begrenzt = w.b;
    }
    for (let i = 1; i < erg.ebenen.length; i++) {
        const u = erg.ebenen[i - 1], o = erg.ebenen[i];
        const h = u.z - o.z;
        const wr = ds_von((f) => mittel(o, f) - mittel(u, f));
        const dr = wr.d;
        const wert = dr * erg.nu / h;
        // Knoten oberhalb der Unterkante des Geschosses (die Knoten der Unterkante trägt das Geschoss darunter)
        const ueber = knoten.map((k, j) => ({ k, j })).filter(({ k }) => k.z < u.z - TOL).map(({ j }) => j);
        const P = ueber.reduce((sum, j) => sum + gewicht[j], 0.0);
        const V = E((f) => ueber.reduce((sum, j) => sum + fx[f][j], 0.0));
        const theta = V > 0.0 && h > 0.0 ? P * dr / (V * h) : NaN;
        erg.geschosse.push({ unten: i - 1, oben: i, h, dr, dr_el: wr.el, begrenzt: wr.b, wert, ok: wert <= erg.alpha * (1 + 1e-9), P, V, theta });
    }
    // EN 4.4.2.2(3): bei 0,1 < θ ≤ 0,2 Erdbebengrößen × 1/(1 − θ); maßgebend das größte θ über alle Geschosse
    const thetas = erg.geschosse.map((g) => g.theta).filter((t) => Number.isFinite(t));
    if (thetas.length > 0) erg.theta_max = Math.max(...thetas);
    if (a.vs_theta_faktor && erg.theta_max > 0.1 + 1e-12 && erg.theta_max <= 0.2 + 1e-12) erg.faktor = 1.0 / (1.0 - erg.theta_max);
    if (erg.automatisch && erg.ebenen.length > 2) {
        erg.hinweise.push(msg('Hinweis: Geschossebenen automatisch aus allen Knotenhöhen. Liegen Knoten zwischen den Decken (z. B. in Stützen), gib die Ebenen im Dialog Antwortspektrum an.'));
    }
    return erg;
}

/** Ausgabe als Absätze und Tabelle (Ergebnis-Tab und PDF) */
export function verschiebung_bericht(e: TVsErgebnis, titel: string): TZVBlock[] {
    const bl: TZVBlock[] = [];
    const absatz = (html: string) => { bl.push({ art: 'absatz', html }); };
    const sub = (t: string) => t.replace(/\b([dqhT])_([a-zC1]|s,el)(?![\w,])/g, '$1<sub>$2</sub>');
    absatz('<b>' + titel + '</b>');
    if (e.fehler) { absatz('<span style="color:#b00">' + e.fehler + '</span>'); return bl; }
    absatz(sub('d_s = q_d · d_e (EN 1998-1, 4.3.4), q_d = ') + myFormat(e.qd, 3, 4) + ' (' + sub(e.qd_text) + '); '
        + sub(msg('Nachweis d_r · ν ≤ α · h (EN 1998-1, 4.4.3.2), ν = ')) + myFormat(e.nu, 2, 3) + ' (' + e.nu_text + '), α = ' + myFormat(e.alpha, 3, 4)
        + ' (' + grenze_text(e.alpha) + ')');
    absatz(sub(msg('d_e: mittlere Verschiebung in x aller Knoten der Ebene, d_r: Unterschied der mittleren d_s an Ober- und Unterkante des Geschosses')));
    const el = e.el_faktor > 0;
    if (el) absatz(sub(e.el_faktor === 1
        ? msg('d_s braucht nicht größer zu sein als der Wert aus dem elastischen Spektrum (EN 1998-1, 4.3.4): d_s,el = Überlagerung der Anteile d_e · S_e(T)/S_d(T) je Eigenform bzw. bei T_1 (Ersatzkraft)')
        : msg('mit Anhang B: d_s höchstens 3 · d_s,el (EN 1998-1, Gl. B.11), d_s,el = Überlagerung der Anteile d_e · S_e(T)/S_d(T) je Eigenform bzw. bei T_1 (Ersatzkraft)')).replace(/S_([ed])\b/g, 'S<sub>$1</sub>'));
    const mm = (x: number) => myFormat(x * 1000.0, 2, 3);
    const kopf: [string, string][] = [
        ['z&nbsp;[m]', msg('Höhe der Ebene (z nach unten)')], [msg('Knoten'), msg('Knoten der Ebene')],
        ['d<sub>e</sub>&nbsp;[mm]', msg('mittlere elastische Verschiebung in x')], ['d<sub>s</sub>&nbsp;[mm]', 'q_d · d_e'.replace(/_([a-z])/g, '$1')],
        ...(el ? [['d<sub>s,el</sub>&nbsp;[mm]', msg('Grenze aus dem elastischen Spektrum')] as [string, string]] : []),
        ['h&nbsp;[m]', msg('Geschosshöhe bis zur Ebene darunter')], ['d<sub>r</sub>&nbsp;[mm]', msg('Stockwerksverschiebung')],
        ['d<sub>r</sub>·ν/h', msg('bezogene Stockwerksverschiebung')], ['α', msg('Grenzwert')], [msg('Nachweis'), ''],
    ];
    const zeilen: string[][] = [];
    for (let i = e.ebenen.length - 1; i >= 0; i--) {
        const eb = e.ebenen[i];
        const g = e.geschosse.find((x) => x.oben === i);
        const kn = eb.knoten.length <= 6 ? eb.knoten.map((k) => String(k + 1)).join(', ') : eb.knoten.length + ' ' + msg('Knoten');
        const stern = (b: boolean) => b ? '&nbsp;*' : '';
        zeilen.push([myFormat(eb.z, 2, 3), kn, mm(eb.de), mm(eb.ds) + stern(eb.begrenzt), ...(el ? [mm(eb.ds_el)] : []),
            g ? myFormat(g.h, 2, 3) : '', g ? mm(g.dr) + stern(g.begrenzt) : '', g ? myFormat(g.wert, 4, 5) : '', g ? myFormat(e.alpha, 3, 4) : '',
            g ? (g.ok ? msg('erfüllt') : msg('nicht erfüllt')) : msg('Fußpunkt')]);
    }
    bl.push({ art: 'tabelle', titel: '<b>' + msg('Geschosse') + '</b>', kopf, zeilen });
    if (e.ebenen.some((x) => x.begrenzt) || e.geschosse.some((x) => x.begrenzt)) {
        absatz(sub('* ' + (e.el_faktor === 1 ? msg('auf den Wert aus dem elastischen Spektrum begrenzt (EN 1998-1, 4.3.4)')
            : msg('auf 3 · d_s,el begrenzt (EN 1998-1, Gl. B.11)'))));
    }
    if (e.ds_max_knoten >= 0) absatz(sub(msg('größte Verschiebung d_s eines Knotens')) + ': ' + mm(e.ds_max) + ' mm (' + msg('Knoten') + ' ' + (e.ds_max_knoten + 1) + ')');
    for (const h of e.hinweise) absatz(sub(h));

    // Theorie II. Ordnung: θ je Geschoss
    absatz(msg('Theorie II. Ordnung (P-Δ): θ = P_tot · d_r / (V_tot · h) (EN 1998-1, 4.4.2.2(2); DIN 4149, Gl. 39)').replace(/_(tot|r)\b/g, '<sub>$1</sub>'));
    const kopf2: [string, string][] = [
        [msg('Geschoss'), msg('z der Unter- und Oberkante [m]')], ['h&nbsp;[m]', msg('Geschosshöhe')],
        ['P<sub>tot</sub>&nbsp;[kN]', msg('Gewicht aller Knoten oberhalb der Unterkante (g = 10 m/s² mal Masse)')],
        ['V<sub>tot</sub>&nbsp;[kN]', msg('Geschossquerkraft aus Erdbeben: Erdbebenkräfte in x der Knoten oberhalb der Unterkante')],
        ['d<sub>r</sub>&nbsp;[mm]', msg('Stockwerksverschiebung')], ['θ', ''], [msg('Folgerung'), ''],
    ];
    const zeilen2: string[][] = [];
    for (let i = e.geschosse.length - 1; i >= 0; i--) {
        const g = e.geschosse[i];
        zeilen2.push([myFormat(e.ebenen[g.unten].z, 2, 3) + ' … ' + myFormat(e.ebenen[g.oben].z, 2, 3), myFormat(g.h, 2, 3),
            myFormat(g.P, 2, 3), myFormat(g.V, 2, 3), mm(g.dr), Number.isFinite(g.theta) ? myFormat(g.theta, 4, 4) : '–', theta_text(g.theta)]);
    }
    bl.push({ art: 'tabelle', titel: '<b>' + msg('Empfindlichkeitsbeiwert θ je Geschoss') + '</b>', kopf: kopf2, zeilen: zeilen2 });
    const tf = theta_faktor_text(e);
    if (tf) absatz(tf);
    for (const h of theta_hinweise()) absatz(h);
    return bl;
}

/** Folgerung aus θ nach EN 1998-1, 4.4.2.2(2) bis (4) bzw. DIN 4149, 7.2.2(2) bis (4) */
export function theta_text(theta: number): string {
    if (!Number.isFinite(theta)) return msg('keine Querkraft');
    if (theta <= 0.1 + 1e-12) return msg('≤ 0,1: Th. II. O. entbehrlich');
    if (theta <= 0.2 + 1e-12) return msg('Erdbebenschnittgrößen × 1/(1 − θ) =') + ' ' + myFormat(1.0 / (1.0 - theta), 3, 3);
    if (theta <= 0.3 + 1e-12) return msg('0,2 < θ ≤ 0,3: Th. II. O. rechnen');
    return msg('θ > 0,3: unzulässig');
}

/** Satz zum Faktor 1/(1 − θ_max) (Ausgabe unter der θ-Tabelle, Ersatzkraftverfahren) */
export function theta_faktor_text(e: TVsErgebnis): string {
    if (!Number.isFinite(e.theta_max)) return '';
    const t = 'θ<sub>max</sub> = ' + myFormat(e.theta_max, 4, 4) + ': ';
    if (e.faktor !== 1.0) return '<b>' + t + msg('Erdbebengrößen dieses Verfahrens (Ersatzkraft: Lastfall E, multimodal: E) × 1/(1 − θ_max) =').replace('θ_max', 'θ<sub>max</sub>') + ' ' + myFormat(e.faktor, 4, 4) + ' (EN 1998-1, 4.4.2.2(3)); ' + msg('die Verschiebungen dieser Tabellen sind ohne Faktor') + '</b>';
    if (e.theta_max <= 0.1 + 1e-12) return t + msg('kein Faktor nötig');
    if (e.theta_max <= 0.2 + 1e-12) return t + msg('Faktor 1/(1 − θ) im Dialog Antwortspektrum abgeschaltet, nicht angewandt');
    return '<span style="color:#b00">' + t + msg('der Faktor 1/(1 − θ) reicht nicht, Theorie II. Ordnung rechnen bzw. Tragwerk steifer machen') + '</span>';
}

function theta_hinweise(): string[] {
    const h: string[] = [];
    if (antwortspektrum.ersatz_aktiv && antwortspektrum.ersatz_verfahren !== 'en') {
        h.push(msg('Hinweis: mit den vereinfachten Regeln nach Anhang NA.D brauchen Effekte nach Theorie II. Ordnung bei der Ermittlung der Erdbebeneinwirkung nicht berücksichtigt zu werden (NA.D.8(1)); θ ist dann nur zur Information.'));
    }
    h.push(msg('Hinweis: P_tot aus den Massen (G + ψ_E · Q), EN 1998-1 meint die Gewichtskraft in der Erdbeben-Bemessungssituation (G + ψ_2 · Q); mit φ < 1 liegt P_tot etwas zu niedrig. Bei 0,2 < θ ≤ 0,3 die Kombination mit Lastfall E nach Theorie II. Ordnung rechnen.').replace(/_(tot|E|2)\b/g, '<sub>$1</sub>'));
    return h;
}

export function grenze_text(alpha: number): string {
    return alpha < 0.006 ? msg('spröde nichttragende Bauteile am Tragwerk')
        : alpha < 0.009 ? msg('duktile nichttragende Bauteile')
            : msg('nichttragende Bauteile ohne Einfluss auf die Verformung');
}
