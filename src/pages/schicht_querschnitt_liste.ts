// Tab Querschnitte: Schichtenquerschnitte und Bewehrungssätze (anlegen, ändern per Klick, löschen),
// Querschnitts-Voreinstellung für neue Bernoulli-Stäbe (zweite Auswahl in der Querschnitts-Box im Tab System, cad_boxen.ts)

import { msg, str } from '@lit/localize';
import type { drDialogSchichtQuerschnitt } from '../components/dr-dialog-schichtquerschnitt';
import type { drDialogBewehrungssatz } from '../components/dr-dialog-bewehrungssatz';
import '../components/dr-dialog-schichtquerschnitt';
import '../components/dr-dialog-bewehrungssatz';
import '../components/dr-dialog-spannglied';
import type { drDialogSpannglied } from '../components/dr-dialog-spannglied';
import { spannglieder, stab_auf_gerade, type TSpannglied } from './spannglied';
import { CADNodes } from './cad_node';
import type { TCAD_Vorspannung } from './CCAD_element';
import { ist_bernoullistab } from './stabtypen';
import { cad_boxen_querschnitte } from './cad_boxen';
import { verlauf_querschnitt_umbenannt } from './verlauf';
import { bewehrungssaetze, default_schichtquerschnitt, schicht_name_frei, schichtquerschnitte, set_default_schichtquerschnitt } from './schichtquerschnitt';
export { default_schichtquerschnitt, set_default_schichtquerschnitt };
import { set_n_schicht_daten } from './schicht_eingabe';
import { berechnungErforderlich } from './globals';
import { get_norm_id } from './normen';
import { ICON_LOESCHEN } from './icon_loeschen';
import { alertdialog } from './confirm_dialog';
import { querschnittset } from './querschnitte';
import { init_cad } from './cad';
import { list, CAD_STAB } from './cad_zustand';
import type { TCAD_Stab } from './CCAD_element';

function sh() { return document.getElementById('id_haupt')?.shadowRoot ?? null; }


//------------------------------------------------------------------------------------------------
function eintrag(name: string, bearbeiten: () => void, loeschen: () => void): HTMLElement {
    //------------------------------------------------------------------------------------------------
    // wie die Rechteckquerschnitte: Button mit Namen, daneben Papierkorb
    const item = document.createElement('sl-tree-item');
    item.className = 'schicht_item';
    const div = document.createElement('div');
    div.style.display = 'flex';
    div.style.alignItems = 'center';
    const b = document.createElement('sl-button');
    b.textContent = name;
    b.style.minWidth = '8rem';
    b.title = msg('ändern');
    b.addEventListener('click', bearbeiten);
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerHTML = ICON_LOESCHEN;
    del.title = msg('löschen');
    del.addEventListener('click', loeschen);
    div.append(b, del);
    item.appendChild(div);
    return item;
}

//------------------------------------------------------------------------------------------------
export function schicht_querschnitte_anzeigen() {
    //------------------------------------------------------------------------------------------------
    const s = sh();
    const zweig = s?.getElementById('id_tree_SQ');
    if (zweig) {
        for (const alt of zweig.querySelectorAll(':scope > .schicht_item')) alt.remove();   // Beschriftung (Lit) bleibt
        for (const q of schichtquerschnitte) zweig.appendChild(eintrag(q.name, () => schicht_querschnitt_bearbeiten(q.name), () => schicht_querschnitt_loeschen(q.name)));
    }
    const liste = s?.getElementById('id_liste_bewehrung');
    if (liste) {
        liste.replaceChildren(...bewehrungssaetze.map((b) => eintrag(b.name, () => bewehrungssatz_bearbeiten(b.name), () => bewehrungssatz_loeschen(b.name))));
    }
    const liste_sg = s?.getElementById('id_liste_spannglied');
    if (liste_sg) {
        liste_sg.replaceChildren(...spannglieder.map((g) => eintrag(g.name, () => spannglied_bearbeiten(g.name), () => spannglied_loeschen(g.name))));
    }

    cad_boxen_querschnitte();       // Voreinstellung für neue Bernoulli-Stäbe
    const norm = s?.getElementById('id_norm_schicht') as HTMLSelectElement | null;
    if (norm) norm.value = get_norm_id();
    set_n_schicht_daten(schichtquerschnitte.length + bewehrungssaetze.length);
}


//------------------------------------------------------------------------------------------------
function staebe_mit_querschnitt(name: string): TCAD_Stab[] {
    //------------------------------------------------------------------------------------------------
    // nur Bernoulli-Stäbe können einen Schichtenquerschnitt haben (in alten Dateien kann ein normaler Querschnitt genauso heißen)
    const staebe: TCAD_Stab[] = [];
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB && ist_bernoullistab(obj.get_stabtyp()) && obj.name_querschnitt === name) staebe.push(obj);
    }
    return staebe;
}

//------------------------------------------------------------------------------------------------
function staebe_mit_bewehrung(name: string): TCAD_Stab[] {
    //------------------------------------------------------------------------------------------------
    const staebe: TCAD_Stab[] = [];
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB && (obj.bewehrung ?? []).some((z) => z.satz === name)) staebe.push(obj);
    }
    return staebe;
}

function name_frei(ausser: string | null) {
    return (name: string) => schicht_name_frei(name, ausser, querschnittset.map((q) => q.name));
}

function neuer_name(praefix: string, vorhanden: string[]) {
    let n = vorhanden.length + 1;
    while (vorhanden.includes(praefix + n) || querschnittset.some((q) => q.name === praefix + n)) n++;
    return praefix + n;
}

//------------------------------------------------------------------------------------------------
export async function click_neuer_schichtquerschnitt() {
    //------------------------------------------------------------------------------------------------
    const dlg = sh()?.getElementById('id_dialog_schichtquerschnitt') as drDialogSchichtQuerschnitt | null;
    const q = await dlg?.oeffnen(null, neuer_name('S ', schichtquerschnitte.map((q) => q.name)), name_frei(null));
    if (!q) return;
    schichtquerschnitte.push(q);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}

//------------------------------------------------------------------------------------------------
async function schicht_querschnitt_bearbeiten(name: string) {
    //------------------------------------------------------------------------------------------------
    // Umbenennen: Stäbe mit dem alten Namen bekommen den neuen
    const i = schichtquerschnitte.findIndex((q) => q.name === name);
    const dlg = sh()?.getElementById('id_dialog_schichtquerschnitt') as drDialogSchichtQuerschnitt | null;
    if (i < 0 || !dlg) return;
    const q = await dlg.oeffnen(schichtquerschnitte[i], name, name_frei(name));
    if (!q) return;
    if (q.name !== name) {
        for (const st of staebe_mit_querschnitt(name)) st.name_querschnitt = q.name;
        verlauf_querschnitt_umbenannt(name, q.name, ist_bernoullistab);   // auch in den gemerkten Ständen für Undo/Redo
        if (default_schichtquerschnitt === name) set_default_schichtquerschnitt(q.name);
    }
    schichtquerschnitte[i] = q;
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
    init_cad(2);   // Querschnittsnamen im System neu zeichnen
}

//------------------------------------------------------------------------------------------------
async function schicht_querschnitt_loeschen(name: string) {
    //------------------------------------------------------------------------------------------------
    const staebe = staebe_mit_querschnitt(name);
    if (staebe.length > 0) {
        const ids = staebe.map((s) => s.ID).join(', ');
        alertdialog('ok', msg(str`Der Querschnitt ${name} wird noch von Stab ${ids} benutzt und kann nicht gelöscht werden.`));
        return;
    }
    const i = schichtquerschnitte.findIndex((q) => q.name === name);
    if (i >= 0) schichtquerschnitte.splice(i, 1);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}

//------------------------------------------------------------------------------------------------
export async function click_neuer_bewehrungssatz() {
    //------------------------------------------------------------------------------------------------
    const dlg = sh()?.getElementById('id_dialog_bewehrungssatz') as drDialogBewehrungssatz | null;
    const namen = () => bewehrungssaetze.map((b) => b.name);
    const b = await dlg?.oeffnen(null, neuer_name('B ', namen()), (n) => n.trim() !== '' && !namen().includes(n));
    if (!b) return;
    bewehrungssaetze.push(b);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}

//------------------------------------------------------------------------------------------------
async function bewehrungssatz_bearbeiten(name: string) {
    //------------------------------------------------------------------------------------------------
    // Umbenennen: die Zuordnungen auf Stäbe (folgen) bekommen den neuen Namen
    const i = bewehrungssaetze.findIndex((b) => b.name === name);
    const dlg = sh()?.getElementById('id_dialog_bewehrungssatz') as drDialogBewehrungssatz | null;
    if (i < 0 || !dlg) return;
    const b = await dlg.oeffnen(bewehrungssaetze[i], name,
        (n) => n.trim() !== '' && !bewehrungssaetze.some((x) => x.name === n && x.name !== name));
    if (!b) return;
    if (b.name !== name) {
        for (const st of staebe_mit_bewehrung(name)) for (const z of st.bewehrung) if (z.satz === name) z.satz = b.name;
        for (const g of spannglieder) if (g.satz === name) g.satz = b.name;
    }
    bewehrungssaetze[i] = b;
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
    init_cad(2);   // Namen der Bewehrung im System neu zeichnen
}

//------------------------------------------------------------------------------------------------
async function bewehrungssatz_loeschen(name: string) {
    //------------------------------------------------------------------------------------------------
    const staebe = staebe_mit_bewehrung(name);
    if (staebe.length > 0) {
        const ids = staebe.map((s) => s.ID).join(', ');
        alertdialog('ok', msg(str`Der Bewehrungssatz ${name} liegt noch auf Stab ${ids} und kann nicht gelöscht werden.`));
        return;
    }
    const sg = spannglieder.filter((g) => g.satz === name);
    if (sg.length > 0) {
        const namen = sg.map((g) => g.name).join(', ');
        alertdialog('ok', msg(str`Der Spannstahlsatz ${name} wird noch vom Spannglied ${namen} benutzt und kann nicht gelöscht werden.`));
        return;
    }
    const i = bewehrungssaetze.findIndex((b) => b.name === name);
    if (i >= 0) bewehrungssaetze.splice(i, 1);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}

//------------------------------------------------------------------------------------------------
// Spannglieder (vorspannung_entwurf.md, P1): anlegen über „Selektierte Stäbe editieren“, ändern und löschen in der Liste
//------------------------------------------------------------------------------------------------

// Grenzen der Stäbe auf der Geraden (Lauflänge) und Höhe des ersten Schichtenquerschnitts dort, für die Skizze
function spannglied_info(g: TSpannglied): { grenzen: number[]; h: number } {
    const grenzen: number[] = [];
    let h = 0;
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp !== CAD_STAB) continue
        const a = CADNodes[obj.index1], e = CADNodes[obj.index2];
        const st = stab_auf_gerade(g, a.x, a.z, e.x, e.z);
        if (!st) continue;
        grenzen.push(st.sa, st.se);
        const q = ist_bernoullistab(obj.get_stabtyp()) ? schichtquerschnitte.find((q) => q.name === obj.name_querschnitt) : undefined;
        if (q && h === 0 && q.zeilen.length > 1) h = q.zeilen[q.zeilen.length - 1].z - q.zeilen[0].z;
        // normaler Querschnitt: Höhe des linear-elastischen Querschnitts [cm]
        const ql = obj.get_stabtyp() === 0 || ist_bernoullistab(obj.get_stabtyp()) ? querschnittset.find((q) => q.name === obj.name_querschnitt) : undefined;
        if (ql && h === 0 && ql.height > 0) h = ql.height;
    }
    return { grenzen: [...new Set(grenzen.map((s) => Math.round(s * 1e6) / 1e6))], h };
}

function vorspannungen_mit(name: string): TCAD_Vorspannung[] {
    const erg: TCAD_Vorspannung[] = [];
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp !== CAD_STAB) continue
        for (const l of obj.elast) if (l.typ === 3 && (l as TCAD_Vorspannung).spannglied === name) erg.push(l as TCAD_Vorspannung);
    }
    return erg;
}

function spannglied_name_frei(ausser: string | null) {
    return (n: string) => n.trim() !== '' && !spannglieder.some((g) => g.name === n && g.name !== ausser);
}

// neues Spannglied auf einer Geraden (aus dem Strang der selektierten Stäbe): Vorbelegung Parabel mit Tiefpunkt in
// der Mitte, Enden auf halber Höhe
export async function spannglied_anlegen(xa: number, za: number, xe: number, ze: number): Promise<boolean> {
    const dlg = sh()?.getElementById('id_dialog_spannglied') as drDialogSpannglied | null;
    if (!dlg) return false;
    let n = spannglieder.length + 1;
    while (spannglieder.some((g) => g.name === 'SG ' + n)) n++;
    const L = Math.hypot(xe - xa, ze - za);
    const satz = bewehrungssaetze.find((b) => b.art === 'spann')?.name ?? '';
    const g0: TSpannglied = { name: 'SG ' + n, satz, xa, za, xe, ze, bezug: 'o', punkte: [], lpt_a: 0, lpt_e: 0 };
    const info = spannglied_info(g0);
    const h = info.h > 0 ? info.h : 60;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    g0.punkte = [{ s: 0, z: r(h / 2), waagerecht: false, w: 0.5 }, { s: r(L / 2), z: r(Math.max(h - 10, h * 0.8)), waagerecht: true, w: 0.5 },
    { s: r(L), z: r(h / 2), waagerecht: false, w: 0.5 }];
    const g = await dlg.oeffnen(g0, info, spannglied_name_frei(null));
    if (!g) return false;
    spannglieder.push(g);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
    init_cad(2);
    return true;
}

async function spannglied_bearbeiten(name: string) {
    const i = spannglieder.findIndex((g) => g.name === name);
    const dlg = sh()?.getElementById('id_dialog_spannglied') as drDialogSpannglied | null;
    if (i < 0 || !dlg) return;
    const g = await dlg.oeffnen(spannglieder[i], spannglied_info(spannglieder[i]), spannglied_name_frei(name));
    if (!g) return;
    if (g.name !== name) for (const l of vorspannungen_mit(name)) l.spannglied = g.name;
    spannglieder[i] = g;
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
    init_cad(2);
}

async function spannglied_loeschen(name: string) {
    if (vorspannungen_mit(name).length > 0) {
        alertdialog('ok', msg(str`Eine Vorspannung nennt das Spannglied ${name}; es kann nicht gelöscht werden.`));
        return;
    }
    const i = spannglieder.findIndex((g) => g.name === name);
    if (i >= 0) spannglieder.splice(i, 1);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
    init_cad(2);
}
