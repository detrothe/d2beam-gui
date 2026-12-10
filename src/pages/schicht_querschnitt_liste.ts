// Tab Querschnitte: Schichtenquerschnitte und Bewehrungssätze (anlegen, ändern per Klick, löschen),
// Querschnitts-Voreinstellung für neue Schichtenstäbe (zweite Auswahl in der Querschnitts-Box im Tab System)

import { msg, str } from '@lit/localize';
import type { drDialogSchichtQuerschnitt } from '../components/dr-dialog-schichtquerschnitt';
import type { drDialogBewehrungssatz } from '../components/dr-dialog-bewehrungssatz';
import '../components/dr-dialog-schichtquerschnitt';
import '../components/dr-dialog-bewehrungssatz';
import { bewehrungssaetze, default_schichtquerschnitt, schicht_name_frei, schichtquerschnitte, set_default_schichtquerschnitt } from './schichtquerschnitt';
export { default_schichtquerschnitt, set_default_schichtquerschnitt };
import { set_n_schicht_daten } from './schicht_eingabe';
import { berechnungErforderlich } from './globals';
import { get_norm_id } from './normen';
import { ICON_LOESCHEN } from './icon_loeschen';
import { alertdialog } from './confirm_dialog';
import { querschnittset } from './querschnitte';
import { list, CAD_STAB, init_cad } from './cad';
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

    // Voreinstellung für neue Schichtenstäbe
    if (!schichtquerschnitte.some((q) => q.name === default_schichtquerschnitt)) set_default_schichtquerschnitt(schichtquerschnitte[0]?.name ?? '');
    const sel = s?.getElementById('id_schichtquerschnitt_default') as HTMLSelectElement | null;
    if (sel) {
        sel.replaceChildren(...schichtquerschnitte.map((q) => new Option(q.name, q.name)));
        sel.value = default_schichtquerschnitt;
    }
    const norm = s?.getElementById('id_norm_schicht') as HTMLSelectElement | null;
    if (norm) norm.value = get_norm_id();
    set_n_schicht_daten(schichtquerschnitte.length + bewehrungssaetze.length);
}


//------------------------------------------------------------------------------------------------
function staebe_mit_querschnitt(name: string): TCAD_Stab[] {
    //------------------------------------------------------------------------------------------------
    const staebe: TCAD_Stab[] = [];
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_STAB && obj.name_querschnitt === name) staebe.push(obj);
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
    const i = bewehrungssaetze.findIndex((b) => b.name === name);
    if (i >= 0) bewehrungssaetze.splice(i, 1);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}
