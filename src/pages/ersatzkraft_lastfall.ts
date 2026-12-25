// Antwortspektrum Schritt 2: Lastfall „E“ aus den Ersatzkräften anlegen bzw. überschreiben und Ausgabe der Tabelle
// (Rechnung in ersatzkraft.ts). Kräfte an CAD-Knoten werden Knotenlasten, an Zwischenknoten eines Stabes
// Einzellasten in globaler x-Richtung an derselben Stelle (die Elementteilung bleibt dadurch gleich).
// Der Lastfall gehört dem Programm: bei jeder Rechnung mit Ersatzkraftverfahren werden alle seine Lasten ersetzt.
// Erkannt wird er an der Nummer (antwortspektrum.ersatz_lf), Kategorie AE und einer Bezeichnung, die mit „E“ beginnt.

import { msg, str } from '@lit/localize';
import { antwortspektrum } from './antwortspektrum';
import type { TErsatzErgebnis, TErsatzVertikal } from './ersatzkraft';
import { fe_knoten_ort } from './cad_rechnen';
import { init_cad } from './cad';
import { CAD_KNLAST, CAD_STAB, list } from './cad_zustand';
import { add_element_nodes, remove_element_nodes } from './cad_node';
import { TCAD_Knotenlast, type TCAD_Stab } from './CCAD_element';
import { TLoads } from './rechnen_typen';
import { find_max_Lastfall, find_maxValues_eloads } from './cad_lastfaelle';
import { lastfall_zeile_setzen, SP_BEZ, SP_KAT, SP_MASSE } from './lastfall_kategorien';
import { resizeTables } from './haupt_2';
import { myFormat } from './utility';
import type { drButtonPM } from '../components/dr-button-pm';

/** Bezeichnung des Lastfalls (Anfang „E“ ist das Erkennungszeichen) */
function bezeichnung_E(richtung: 'x' | 'z'): string {
    if (richtung === 'z') return 'E ' + msg('Ersatzkraft z');
    return 'E ' + msg('Ersatzkraft x');
}

// Lasten in globaler x- bzw. z-Richtung (z nach unten)
type TLast = { cad: number, Px: number, Pz: number } | { stab: TCAD_Stab, x: number, Px: number, Pz: number };

function ort_text(k: number): string {
    const o = fe_knoten_ort[k];
    if (!o) return '';
    if ('cad' in o) return msg('Knotenlast');
    return msg('Stab') + ' ' + o.stab.ID + ', x = ' + myFormat(o.x, 2, 3) + ' m';
}

function signatur(lasten: TLast[]): string {
    return lasten.map((l) => ('cad' in l ? 'K' + l.cad : 'S' + l.stab.seq + '@' + l.x.toPrecision(9)) + '=' + l.Px.toPrecision(9) + '/' + l.Pz.toPrecision(9))
        .sort().join(';');
}

/** vorhandene Lasten des Lastfalls lf; null, wenn er etwas enthält, was das Programm nicht anlegt */
function vorhandene_lasten(lf: number): TLast[] | null {
    const l: TLast[] = [];
    let fremd = false;
    for (const obj of list) {
        if (obj.elTyp === CAD_KNLAST) {
            const k = (obj as TCAD_Knotenlast).knlast;
            if (k.lf !== lf) continue;
            if (k.p[2] !== 0 || k.alpha !== 0) fremd = true;
            l.push({ cad: obj.index1, Px: k.Px, Pz: k.Pz });
        } else if (obj.elTyp === CAD_STAB) {
            for (const e of (obj as TCAD_Stab).elast) {
                if (e.lastfall !== lf) continue;
                const ez = e as any;
                if (e.typ !== 1 || ez.stabbezug || ez.M !== 0 || ez.alpha !== 0) { fremd = true; continue; }
                l.push({ stab: obj as TCAD_Stab, x: ez.xe, Px: ez.Px, Pz: ez.Pz });
            }
        }
    }
    return fremd ? null : l;
}

function lasten_entfernen(lf: number) {
    const weg: any[] = [];
    for (const obj of list) {
        if (obj.elTyp === CAD_KNLAST && (obj as TCAD_Knotenlast).knlast.lf === lf) weg.push(obj);
        else if (obj.elTyp === CAD_STAB) {
            const st = obj as TCAD_Stab;
            st.elast = st.elast.filter((e) => e.lastfall !== lf);
        }
    }
    for (const obj of weg) {
        list.remove(obj);
        remove_element_nodes(obj.index1);
    }
}

/**
 * Lastfall E anlegen oder aktualisieren; Rückgabe: Meldung für die Ausgabe.
 * Ändert die Eingabe nur, wenn sich die Lasten geändert haben (sonst bliebe „Neue Berechnung erforderlich“ stehen).
 */
/**
 * Zeile des Lastfalls E suchen bzw. anlegen (ohne Lasten); Rückgabe: Nummer, 0 = Tabelle nicht da.
 * Gleich nach „ok“ im Dialog Antwortspektrum aufgerufen, damit der Lastfall für Kombinationen schon da ist.
 */
export async function lastfall_E_zeile(richtung: 'x' | 'z' = 'x'): Promise<{ lf: number; neu: boolean }> {
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return { lf: 0, neu: false };
    const tab = shadow.getElementById('id_lastfaelle_tabelle') as any;
    const btn = shadow.getElementById('id_button_nlastfaelle') as drButtonPM | null;
    if (!tab || !btn) return { lf: 0, neu: false };
    const n = btn.getValue();
    // der Lastfall der anderen Richtung zählt nicht (nach dem Löschen von Lastfällen verschieben sich die Nummern)
    const andere = bezeichnung_E(richtung === 'x' ? 'z' : 'x');
    const ist_E = (i: number) => i >= 1 && i <= n && tab.get_wert(i, SP_KAT) === 'AE' && String(tab.get_wert(i, SP_BEZ)).trim().startsWith('E')
        && String(tab.get_wert(i, SP_BEZ)).trim() !== andere;
    let lf = richtung === 'x' ? antwortspektrum.ersatz_lf : antwortspektrum.ersatz_lf_z;
    if (!ist_E(lf)) {
        lf = 0;
        for (let i = 1; i <= n; i++) if (ist_E(i) && String(tab.get_wert(i, SP_BEZ)).trim() === bezeichnung_E(richtung)) { lf = i; break; }
    }
    let neu = false;
    if (lf === 0) {
        lf = n + 1;
        btn.setValue(lf);
        resizeTables();
        await tab.updateComplete;
        lastfall_zeile_setzen(shadow, lf, [bezeichnung_E(richtung), 'AE', '', '', '', '', 'false', '']);
        neu = true;
    }
    // Erdbeben liefert keine Masse (auch wenn das Häkchen von Hand gesetzt wurde)
    if (tab.get_wert(lf, SP_MASSE) === 'true') tab.set_wert(lf, SP_MASSE, 'false');
    if (richtung === 'x') antwortspektrum.ersatz_lf = lf;
    else antwortspektrum.ersatz_lf_z = lf;
    return { lf, neu };
}

/**
 * Lastfall E anlegen oder aktualisieren; Rückgabe: Meldung für die Ausgabe und ob sich die Lasten geändert
 * haben (dann rechnet rechnen.ts noch einmal, damit die Statik die neuen Ersatzkräfte enthält).
 * Ändert die Eingabe nur, wenn sich die Lasten geändert haben (sonst bliebe „Neue Berechnung erforderlich“ stehen).
 */
export async function lastfall_E_anlegen(erg: TErsatzErgebnis): Promise<{ meldung: string; geaendert: boolean }> {
    const fak = erg.verschiebung?.faktor ?? 1.0;       // 1/(1 − θ_max) nach EN 4.4.2.2(3), sonst 1 (stockwerk.ts)
    return lastfall_E_fuellen('x', erg.zeilen.map((z) => ({ knoten: z.knoten, Px: z.F * fak, Pz: 0.0 })));
}

/** Lastfall E der Vertikalkomponente anlegen oder aktualisieren, wie lastfall_E_anlegen */
export async function lastfall_Ez_anlegen(erg: TErsatzVertikal): Promise<{ meldung: string; geaendert: boolean }> {
    return lastfall_E_fuellen('z', erg.zeilen.map((z) => ({ knoten: z.knoten, Px: 0.0, Pz: z.F })));
}

async function lastfall_E_fuellen(richtung: 'x' | 'z', kraefte: { knoten: number, Px: number, Pz: number }[]): Promise<{ meldung: string; geaendert: boolean }> {
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return { meldung: '', geaendert: false };
    const tab = shadow.getElementById('id_lastfaelle_tabelle') as any;
    const z = await lastfall_E_zeile(richtung);
    if (z.lf === 0) return { meldung: '', geaendert: false };
    const lf = z.lf;

    const soll: TLast[] = [];
    for (const k of kraefte) {
        const o = fe_knoten_ort[k.knoten];
        if (!o || (k.Px === 0 && k.Pz === 0)) continue;
        if ('cad' in o) soll.push({ cad: o.cad, Px: k.Px, Pz: k.Pz });
        else soll.push({ stab: o.stab, x: o.x, Px: k.Px, Pz: k.Pz });
    }

    if (!z.neu) {
        const ist = vorhandene_lasten(lf);
        if (ist && signatur(ist) === signatur(soll)) {
            return { meldung: msg(str`Lastfall ${lf} „${tab.get_wert(lf, SP_BEZ)}“ enthält schon diese Ersatzkräfte.`), geaendert: false };
        }
        lasten_entfernen(lf);
    }

    for (const l of soll) {
        if ('cad' in l) {
            const k = new TLoads();
            k.lf = lf; k.Px = k.Px_org = l.Px; k.Pz = k.Pz_org = l.Pz; k.alpha = 0.0;
            list.append(new TCAD_Knotenlast(null, l.cad, k, CAD_KNLAST));
            add_element_nodes(l.cad);
        } else {
            l.stab.add_einzellast(lf, l.x, l.Pz, 0.0, l.Px, 0.0, false);
        }
    }
    find_max_Lastfall();
    find_maxValues_eloads();
    init_cad(2);
    return { meldung: msg(str`Lastfall ${lf} „${tab.get_wert(lf, SP_BEZ)}“ mit den Ersatzkräften angelegt bzw. ersetzt (Lasten: ${soll.length}).`), geaendert: true };
}

/** Indizes in Hinweisen: „T_1“ → T<sub>1</sub> */
export function mit_sub(t: string): string {
    return t.replace(/\b([A-Za-z])_([A-Za-z0-9]+)\b/g, '$1<sub>$2</sub>');
}

/** Text der Kopfzeilen (für Ergebnis-Tab und PDF) */
export function ersatzkraft_texte(erg: TErsatzErgebnis): string[] {
    const t: string[] = [];
    t.push(msg('Spektrum') + ': ' + erg.spektrum + (antwortspektrum.quelle_text ? ' (' + antwortspektrum.quelle_text
        + (antwortspektrum.quelle_datum ? ', ' + antwortspektrum.quelle_datum : '') + ')' : ''));
    if (erg.fehler) { t.push(erg.fehler); return t; }
    if (erg.verfahren !== 'en') t.push(msg('DIN EN 1998-1/NA, Anhang NA.D (vereinfachte Auslegungsregeln)'));
    const t1_text = erg.T1_art === 'hand' ? msg('(von Hand)')
        : erg.T1_art === 'u' ? '= 2 √u, u = ' + myFormat(erg.u * 1000, 2, 3) + ' mm ' + msg(str`(Knoten ${erg.u_knoten + 1}, Gewichtskräfte g·m in x; EN Gl. 4.9, NA.D.2)`)
        : msg(str`(Eigenform ${erg.eigenform}, größte effektive Masse in x)`);
    if (erg.verfahren === 'na_d3') {
        if (erg.T1_art !== 'eigenform' || erg.verteilung === 'eigenform') t.push('T<sub>1</sub> = ' + myFormat(erg.T1, 3, 3) + ' s ' + t1_text);
        t.push('S<sub>dmax</sub> = S<sub>aP,R</sub> · S · γ<sub>I</sub> / 1,5 = ' + myFormat(erg.Sd, 3, 4) + ' m/s² (Gl. NA.D.4)');
        t.push('F<sub>b</sub> = S<sub>dmax</sub> · M = ' + myFormat(erg.Sd, 3, 4) + ' · ' + myFormat(erg.m, 3, 3) + ' = ' + myFormat(erg.Fb, 2, 3) + ' kN (Gl. NA.D.3)');
    } else {
        t.push('T<sub>1</sub> = ' + myFormat(erg.T1, 3, 3) + ' s ' + t1_text + ', S<sub>d</sub>(T<sub>1</sub>) = ' + myFormat(erg.Sd, 3, 4) + ' m/s²');
        t.push('F<sub>b</sub> = S<sub>d</sub>(T<sub>1</sub>) · m · λ = ' + myFormat(erg.Sd, 3, 4) + ' · ' + myFormat(erg.m, 3, 3) + ' · '
            + myFormat(erg.lambda, 2, 2) + ' = ' + myFormat(erg.Fb, 2, 3) + ' kN' + (erg.verfahren === 'na_d1' ? ' (Gl. NA.D.1)' : ''));
    }
    t.push(erg.verteilung === 'linear'
        ? msg('Verteilung') + ': F<sub>i</sub> = F<sub>b</sub> · z<sub>i</sub> m<sub>i</sub> / Σ z<sub>j</sub> m<sub>j</sub>, z<sub>i</sub> = ' + msg('Höhe über dem Fußpunkt') + ' (z = ' + myFormat(erg.fuss_z, 2, 3) + ' m' + (erg.verfahren !== 'en' ? '; Gl. NA.D.5' : '') + ')'
        : msg('Verteilung') + ': F<sub>i</sub> = F<sub>b</sub> · s<sub>i</sub> m<sub>i</sub> / Σ s<sub>j</sub> m<sub>j</sub>, s<sub>i</sub> = ' + msg(str`x-Verschiebung in Eigenform ${erg.eigenform} (größte = 1)`));
    if (erg.torsion !== 1.0) t.push(msg('Torsion nach NA.D.4(1): F_i um 15 % erhöht, Σ F_i = 1,15 F_b').replace(/F_([ib])/g, 'F<sub>$1</sub>'));
    if (erg.verschiebung && erg.verschiebung.faktor !== 1.0) {
        t.push('<b>' + msg('Lastfall E: F_i × 1/(1 − θ_max) =').replace('F_i', 'F<sub>i</sub>').replace('θ_max', 'θ<sub>max</sub>') + ' ' + myFormat(erg.verschiebung.faktor, 4, 4)
            + ' (θ<sub>max</sub> = ' + myFormat(erg.verschiebung.theta_max, 4, 4) + ', EN 1998-1, 4.4.2.2(3); ' + msg('die Tabelle zeigt F_i ohne Faktor').replace('F_i', 'F<sub>i</sub>') + ')</b>');
    }
    t.push(msg('m = Σ m_i: Massen der freien Knoten in x (Zeilensummen der Massenmatrix); Masse, die an den Lagern unmittelbar mit dem Boden geht, zählt nicht.').replace('m_i', 'm<sub>i</sub>'));
    return t;
}

/** Spalten (Überschrift, title) und Zeilen der Tabelle */
export function ersatzkraft_tabelle(erg: TErsatzErgebnis): { kopf: [string, string][], zeilen: string[][] } {
    const kopf: [string, string][] = [
        [msg('Knoten'), msg('Knotennummer der Berechnung')],
        ['x [m]', ''], ['z [m]', ''],
        ['m<sub>i</sub> [t]', msg('Masse des Knotens in x')],
        [erg.verteilung === 'linear' ? 'z<sub>i</sub> [m]' : 's<sub>i</sub>', erg.verteilung === 'linear' ? msg('Höhe über dem Fußpunkt') : msg('x-Verschiebung in der Eigenform')],
        ['F<sub>i</sub> [kN]', msg('Ersatzkraft in x')],
        [msg('im Lastfall E als'), ''],
    ];
    const zeilen = erg.zeilen.map((z) => [String(z.knoten + 1), myFormat(z.x, 2, 3), myFormat(z.z, 2, 3), myFormat(z.m, 3, 4),
        myFormat(z.s, 3, 4), myFormat(z.F, 3, 3), ort_text(z.knoten)]);
    const summe = erg.zeilen.reduce((s, z) => s + z.F, 0.0);
    zeilen.push(['Σ', '', '', myFormat(erg.zeilen.reduce((s, z) => s + z.m, 0.0), 3, 4), '', myFormat(summe, 3, 3), '']);
    return { kopf, zeilen };
}

/** Texte zur Vertikalkomponente (für Ergebnis-Tab und PDF) */
export function vertikal_texte(erg: TErsatzVertikal): string[] {
    const t: string[] = [];
    if (erg.fehler) { t.push(mit_sub(erg.fehler)); return t; }
    const qv = 'q<sub>v</sub> = ' + myFormat(erg.qv, 1, 2);
    const sd = myFormat(erg.Sd, 3, 4);
    if (erg.Tv_art === 'max') {
        t.push('S<sub>dv</sub> = ' + sd + ' m/s² (' + msg('Größtwert des vertikalen Bemessungsspektrums') + ', ' + qv + ')');
    } else {
        let herkunft = msg('(von Hand)');
        if (erg.Tv_art === 'eigenform') herkunft = msg(str`(Eigenform ${erg.eigenform}, größte effektive Masse in z)`);
        t.push('T<sub>v</sub> = ' + myFormat(erg.Tv, 3, 3) + ' s ' + herkunft + ', S<sub>dv</sub>(T<sub>v</sub>) = ' + sd + ' m/s² (' + qv + ')');
    }
    t.push('F<sub>i</sub> = S<sub>dv</sub> · m<sub>i</sub>, Σ F<sub>i</sub> = ' + sd + ' · ' + myFormat(erg.m, 3, 3) + ' = ' + myFormat(erg.F, 2, 3) + ' kN; '
        + msg('alle Massen mit derselben Beschleunigung, Kräfte positiv nach unten. Die Norm beschreibt das Ersatzkraftverfahren nur für waagerechte Kräfte.'));
    t.push(msg('Kombinationen nach EN 1998-1, Gl. 4.20 und 4.22: E_x mit 1,0 und E_z mit 0,3 sowie E_x mit 0,3 und E_z mit 1,0, jeweils mit allen Vorzeichen.').replace(/E_([xz])/g, 'E<sub>$1</sub>'));
    return t;
}

/** Tabelle der Vertikalkomponente */
export function vertikal_tabelle(erg: TErsatzVertikal): { kopf: [string, string][], zeilen: string[][] } {
    const kopf: [string, string][] = [
        [msg('Knoten'), msg('Knotennummer der Berechnung')],
        ['x [m]', ''], ['z [m]', ''],
        ['m<sub>i</sub> [t]', msg('Masse des Knotens in z')],
        ['F<sub>i</sub> [kN]', msg('Ersatzkraft in z')],
        [msg('im Lastfall E als'), ''],
    ];
    const zeilen: string[][] = [];
    for (const z of erg.zeilen) {
        zeilen.push([String(z.knoten + 1), myFormat(z.x, 2, 3), myFormat(z.z, 2, 3), myFormat(z.m, 3, 4), myFormat(z.F, 3, 3), ort_text(z.knoten)]);
    }
    zeilen.push(['Σ', '', '', myFormat(erg.m, 3, 4), myFormat(erg.F, 3, 3), '']);
    return { kopf, zeilen };
}

/** Abschnitt im Tab Ergebnisse */
export function ausgabe_ersatzkraft(newDiv: HTMLDivElement, erg: TErsatzErgebnis, meldung: string) {
    const p = (html: string) => { const t = document.createElement('p'); t.innerHTML = html; newDiv.appendChild(t); };
    p('<b>' + msg('Antwortspektrum: Ersatzkraftverfahren in x') + '</b>');
    for (const t of ersatzkraft_texte(erg)) p(t);
    if (!erg.fehler) {
        tabelle_ausgeben(newDiv, ersatzkraft_tabelle(erg), 'id_table_ersatzkraft');
        for (const h of erg.hinweise) p(mit_sub(h));
    }
    if (erg.z) {
        p('<b>' + msg('Antwortspektrum: Ersatzkräfte in z (Vertikalkomponente)') + '</b>');
        for (const t of vertikal_texte(erg.z)) p(t);
        if (!erg.z.fehler) {
            tabelle_ausgeben(newDiv, vertikal_tabelle(erg.z), 'id_table_ersatzkraft_z');
            for (const h of erg.z.hinweise) p(mit_sub(h));
        }
    }
    if (meldung) p(meldung);
}

function tabelle_ausgeben(newDiv: HTMLDivElement, tb: { kopf: [string, string][], zeilen: string[][] }, id: string) {
    const table = document.createElement('table');
    table.setAttribute('id', id);
    table.setAttribute('class', 'output_table');
    table.style.border = 'none';
    const row = table.createTHead().insertRow();
    for (const [text, title] of tb.kopf) {
        const th = document.createElement('th');
        th.innerHTML = text; th.title = title; th.setAttribute('class', 'table_cell_center');
        row.appendChild(th);
    }
    for (const z of tb.zeilen) {
        const r = table.insertRow(-1);
        z.forEach((w, i) => {
            const c = r.insertCell(-1);
            c.appendChild(document.createTextNode(w));
            c.setAttribute('class', i === 0 ? 'table_cell_center' : i === z.length - 1 ? 'table_cell_left' : 'table_cell_right');
        });
    }
    newDiv.appendChild(table);
}
