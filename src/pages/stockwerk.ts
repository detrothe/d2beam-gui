// Antwortspektrum: Verschiebungen d_s = q_d · d_e (EN 1998-1, 4.3.4) und Begrenzung der Stockwerksverschiebung
// (EN 1998-1, 4.4.3.2), für das Ersatzkraftverfahren und das multimodale Verfahren in x.
//
//   d_e   Verschiebung aus der linearen Rechnung mit dem Bemessungsspektrum (Th. I. O., ohne Grundzustand)
//   d_s = q_d · d_e,  q_d = q, wenn nichts anderes angegeben ist (EN 4.3.4(1)P mit Anmerkung)
//   d_r = Unterschied der mittleren Verschiebungen d_s an Ober- und Unterkante des Geschosses (EN 4.4.2.2(2))
//   Nachweis d_r · ν ≤ α · h,  α = 0,005 / 0,0075 / 0,010 (EN 4.4.3.2(1) a, b, c), ν nach EN 4.4.3.2(2)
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
    ds: number;                          // q_d · d_e
}

export interface TVsGeschoss {
    unten: number;                       // Index der Ebene
    oben: number;
    h: number;                           // Geschosshöhe [m]
    dr: number;                          // d_r = q_d · (Unterschied der mittleren d_e) [m]
    wert: number;                        // d_r · ν / h
    ok: boolean;
}

export interface TVsErgebnis {
    qd: number;
    qd_text: string;                     // Herkunft von q_d
    nu: number;
    alpha: number;
    automatisch: boolean;                // Ebenen aus den Knotenhöhen
    fuss_z: number;
    ebenen: TVsEbene[];                  // vom Fußpunkt nach oben
    geschosse: TVsGeschoss[];
    ds_max: number;                      // größtes d_s eines Knotens [m]
    ds_max_knoten: number;
    hinweise: string[];
    fehler: string;
}

/** z-Werte aus einem Text wie „0; -3,5; -7“ (Trennung durch ; oder Leerzeichen, Komma als Dezimalzeichen) */
export function ebenen_aus_text(t: string): number[] {
    return t.split(/[;\s]+/).map((s) => s.trim()).filter((s) => s !== '').map((s) => Number(s.replace(',', '.')));
}

const TOL = 1e-3;                        // Knoten gehören zu einer Ebene, wenn |z − z_E| ≤ 1 mm

/**
 * ux[f][k]: Verschiebung in x des Knotens k im Fall f (Ersatzkraft: ein Fall, multimodal: je Eigenform q_n φ_n),
 * kombi: Überlagerung der Anteile eines Werts über die Fälle (Ersatzkraft |v₀|, multimodal SRSS bzw. CQC).
 */
export function verschiebung_rechnen(knoten: TVsKnoten[], ux: number[][], kombi: (v: number[]) => number): TVsErgebnis {
    const a = antwortspektrum;
    const erg: TVsErgebnis = {
        qd: NaN, qd_text: '', nu: zahl_aus(a.vs_nu), alpha: Number(a.vs_grenze), automatisch: a.vs_ebenen.trim() === '',
        fuss_z: NaN, ebenen: [], geschosse: [], ds_max: 0.0, ds_max_knoten: -1, hinweise: [], fehler: '',
    };

    // q_d: Eingabe, sonst q des Spektrums (Wertetabelle ohne q: 1)
    const s = spektrum_gewaehlt();
    const q_spektrum = s && s.parameter.some((p) => p.id === 'q') ? zahl_aus(spektrum_werte(s).q) : NaN;
    if (a.vs_qd.trim() !== '') {
        erg.qd = zahl_aus(a.vs_qd); erg.qd_text = msg('Eingabe');
    } else if (Number.isFinite(q_spektrum)) {
        erg.qd = q_spektrum; erg.qd_text = '= q';
    } else {
        erg.qd = 1.0; erg.qd_text = msg('Spektrum ohne q, angenommen');
        erg.hinweise.push(msg('Hinweis: das Spektrum hat keinen Verhaltensbeiwert q; q_d = 1 angenommen. Bei einem Bemessungsspektrum mit q > 1 gib q_d im Dialog an.'));
    }
    if (!(erg.qd > 0.0)) { erg.fehler = msg('Verschiebungen: q_d muss größer als null sein'); return erg; }
    if (!(erg.nu > 0.0 && erg.nu <= 1.0)) { erg.fehler = msg('Stockwerksverschiebung: ν muss zwischen 0 und 1 liegen'); return erg; }
    if (!(erg.alpha > 0.0)) erg.alpha = 0.005;

    const nf = ux.length;
    const v = new Array(nf).fill(0.0);
    const E = (wert: (f: number) => number) => { for (let f = 0; f < nf; f++) v[f] = wert(f); return kombi(v); };

    // größtes d_s eines Knotens (z. B. für Fugen, EN 4.4.2.7)
    knoten.forEach((_, k) => {
        const d = erg.qd * E((f) => ux[f][k]);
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
        erg.ebenen.push({ z, knoten: im, de: 0.0, ds: 0.0 });
    }
    if (erg.ebenen.length < 2) { erg.fehler = msg('Stockwerksverschiebung: es gibt keine Geschossebene oberhalb des Fußpunkts'); return erg; }

    const mittel = (e: TVsEbene, f: number) => e.knoten.reduce((sum, k) => sum + ux[f][k], 0.0) / e.knoten.length;
    for (const e of erg.ebenen) {
        e.de = E((f) => mittel(e, f));
        e.ds = erg.qd * e.de;
    }
    for (let i = 1; i < erg.ebenen.length; i++) {
        const u = erg.ebenen[i - 1], o = erg.ebenen[i];
        const h = u.z - o.z;
        const dr = erg.qd * E((f) => mittel(o, f) - mittel(u, f));
        const wert = dr * erg.nu / h;
        erg.geschosse.push({ unten: i - 1, oben: i, h, dr, wert, ok: wert <= erg.alpha * (1 + 1e-9) });
    }
    if (erg.automatisch && erg.ebenen.length > 2) {
        erg.hinweise.push(msg('Hinweis: Geschossebenen automatisch aus allen Knotenhöhen. Liegen Knoten zwischen den Decken (z. B. in Stützen), gib die Ebenen im Dialog Antwortspektrum an.'));
    }
    return erg;
}

/** Ausgabe als Absätze und Tabelle (Ergebnis-Tab und PDF) */
export function verschiebung_bericht(e: TVsErgebnis, titel: string): TZVBlock[] {
    const bl: TZVBlock[] = [];
    const absatz = (html: string) => { bl.push({ art: 'absatz', html }); };
    const sub = (t: string) => t.replace(/\b([dqh])_([a-z])\b/g, '$1<sub>$2</sub>');
    absatz('<b>' + titel + '</b>');
    if (e.fehler) { absatz('<span style="color:#b00">' + e.fehler + '</span>'); return bl; }
    absatz(sub('d_s = q_d · d_e (EN 1998-1, 4.3.4), q_d = ') + myFormat(e.qd, 2, 3) + ' (' + e.qd_text + '); '
        + sub(msg('Nachweis d_r · ν ≤ α · h (EN 1998-1, 4.4.3.2), ν = ')) + myFormat(e.nu, 2, 3) + ', α = ' + myFormat(e.alpha, 3, 4)
        + ' (' + grenze_text(e.alpha) + ')');
    absatz(sub(msg('d_e: mittlere Verschiebung in x aller Knoten der Ebene, d_r: Unterschied der mittleren d_s an Ober- und Unterkante des Geschosses')));
    const mm = (x: number) => myFormat(x * 1000.0, 2, 3);
    const kopf: [string, string][] = [
        ['z&nbsp;[m]', msg('Höhe der Ebene (z nach unten)')], [msg('Knoten'), msg('Knoten der Ebene')],
        ['d<sub>e</sub>&nbsp;[mm]', msg('mittlere elastische Verschiebung in x')], ['d<sub>s</sub>&nbsp;[mm]', 'q_d · d_e'.replace(/_([a-z])/g, '$1')],
        ['h&nbsp;[m]', msg('Geschosshöhe bis zur Ebene darunter')], ['d<sub>r</sub>&nbsp;[mm]', msg('Stockwerksverschiebung')],
        ['d<sub>r</sub>·ν/h', msg('bezogene Stockwerksverschiebung')], ['α', msg('Grenzwert')], [msg('Nachweis'), ''],
    ];
    const zeilen: string[][] = [];
    for (let i = e.ebenen.length - 1; i >= 0; i--) {
        const eb = e.ebenen[i];
        const g = e.geschosse.find((x) => x.oben === i);
        const kn = eb.knoten.length <= 6 ? eb.knoten.map((k) => String(k + 1)).join(', ') : eb.knoten.length + ' ' + msg('Knoten');
        zeilen.push([myFormat(eb.z, 2, 3), kn, mm(eb.de), mm(eb.ds),
            g ? myFormat(g.h, 2, 3) : '', g ? mm(g.dr) : '', g ? myFormat(g.wert, 4, 5) : '', g ? myFormat(e.alpha, 3, 4) : '',
            g ? (g.ok ? msg('erfüllt') : msg('nicht erfüllt')) : msg('Fußpunkt')]);
    }
    bl.push({ art: 'tabelle', titel: '<b>' + msg('Geschosse') + '</b>', kopf, zeilen });
    if (e.ds_max_knoten >= 0) absatz(sub(msg('größte Verschiebung d_s eines Knotens')) + ': ' + mm(e.ds_max) + ' mm (' + msg('Knoten') + ' ' + (e.ds_max_knoten + 1) + ')');
    for (const h of e.hinweise) absatz(sub(h));
    return bl;
}

export function grenze_text(alpha: number): string {
    return alpha < 0.006 ? msg('spröde nichttragende Bauteile am Tragwerk')
        : alpha < 0.009 ? msg('duktile nichttragende Bauteile')
            : msg('nichttragende Bauteile ohne Einfluss auf die Verformung');
}
