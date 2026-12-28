// Undo/Redo-Verlauf für das System (Tab System)
//
// Nach jeder abgeschlossenen Änderung wird der Zustand des Systems (Knoten und Elemente) gemerkt.
// Undo stellt den vorherigen Stand wieder her, Redo den nächsten. Ein Schritt ist alles, was in einer
// Aktion passiert (z. B. ein ganzer Kopiervorgang oder eine gemeinsame Änderung selektierter Elemente).
//
// Auslöser: berechnungErforderlich(true), das praktisch jede Änderung aufruft (auch LinkedList.append/remove).
// Der Stand wird erst nach Ende der laufenden Aktion (setTimeout 0) verglichen und ggf. gemerkt.
// Querschnitte, Lastfälle, Kombinationen und Einstellungen gehören nicht zum Verlauf.

import { msg, str } from '@lit/localize';
import { init_cad } from './cad_aufrufe';
import { list, selected_element, two, CAD_LAGER, CAD_STAB } from './cad_zustand';
import { CADNodes, reset_ID_counter } from './cad_node';
import { elemente_aufbauen } from './cad_elemente_laden';
import { find_max_Lastfall, find_maxValues_eloads } from './cad_lastfaelle';
import { berechnungErforderlich, set_aenderungs_hook } from './globals';
import { alertdialog } from './confirm_dialog';
import { set_federkennlinien_hooks } from './federkennlinien';
import type { TCAD_Lager, TCAD_Stab } from './CCAD_element';

const MAX_SCHRITTE = 200;

let staende: string[] = [];      // vollständiger Zustand, zum Wiederherstellen
let schluessel: string[] = [];   // Zustand ohne Auswahl und Zeichenhilfswerte, zum Vergleichen
let pos = -1;                    // aktueller Stand in staende
let geplant = false;
let laedt = false;

// Namen der vorhandenen Querschnitte, meldet querschnitte.ts beim Laden an (V3.8.9, ohne Rückimport)
let querschnitt_namen_quelle: (() => string[]) | null = null;

export function set_querschnitt_namen_quelle(fn: () => string[]) {
    querschnitt_namen_quelle = fn;
}

function querschnitt_namen(): string[] {
    if (querschnitt_namen_quelle === null) {
        throw new Error('verlauf: querschnitt_namen nicht angemeldet');
    }
    return querschnitt_namen_quelle();
}

let buttons_aktualisieren: (undo_moeglich: boolean, redo_moeglich: boolean) => void = () => { };

// Werte, die sich beim Zeichnen, Zoomen, Rechnen oder Selektieren ändern, aber keine Eingabe sind
const FLUECHTIG = new Set([
    'two_obj', 'isSelected', 'multiSelected',
    'index_FE', 'offset_Px', 'offset_Pz', 'offset_My', 'nel', 'elNo', 'sinus', 'cosinus',
    'L', 'co', 'si', 'is_used', 'spring_index',
    'xPx', 'zPx', 'xPz', 'zPz', 'xMy', 'zMy', 'xM', 'zM', 'xux', 'zux', 'xuz', 'zuz', 'xphi', 'zphi',
    'posX_Px', 'posZ_Px', 'posX_Pz', 'posZ_Pz', 'posX_Mx', 'posZ_Mx',
    'posX_dispx0', 'posZ_dispx0', 'posX_dispz0', 'posZ_dispz0', 'posX_phi0', 'posZ_phi0',
]);

function ersetzer_schluessel(this: any, key: string, wert: any) {
    if (FLUECHTIG.has(key)) return undefined;
    if (key === 'alpha' && this?.className === 'TCAD_Stab') return undefined;   // Stabwinkel, wird beim Zeichnen berechnet
    if ((key === 'x' || key === 'z') && Array.isArray(wert)) return undefined;   // Textposition (Bemaßung, Elementlast)
    return wert;
}

function ersetzer_daten(key: string, wert: any) {
    return key === 'two_obj' ? undefined : wert;
}

//------------------------------------------------------------------------------------------------
function aktueller_zustand(): { daten: string, schluessel: string } {
    //--------------------------------------------------------------------------------------------
    const elements: any[] = [];
    for (const obj of list) elements.push(obj);
    const z = { cadNodes: CADNodes, elements: elements };
    return { daten: JSON.stringify(z, ersetzer_daten), schluessel: JSON.stringify(z, ersetzer_schluessel) };
}

//------------------------------------------------------------------------------------------------
function anzeigen() {
    //--------------------------------------------------------------------------------------------
    buttons_aktualisieren(pos > 0, pos < staende.length - 1);
}

//------------------------------------------------------------------------------------------------
function verlauf_pruefen() {
    //--------------------------------------------------------------------------------------------
    // aktuellen Stand merken, wenn er sich vom gemerkten unterscheidet
    geplant = false;
    if (laedt) return;
    const z = aktueller_zustand();
    if (pos >= 0 && schluessel[pos] === z.schluessel) return;
    // neuer Schritt: Redo-Schritte verfallen
    staende.length = pos + 1;
    schluessel.length = pos + 1;
    staende.push(z.daten);
    schluessel.push(z.schluessel);
    if (staende.length > MAX_SCHRITTE) {
        staende.shift();
        schluessel.shift();
    }
    pos = staende.length - 1;
    anzeigen();
}

//------------------------------------------------------------------------------------------------
function aenderung_gemeldet() {
    //--------------------------------------------------------------------------------------------
    if (laedt || geplant) return;
    geplant = true;
    setTimeout(verlauf_pruefen, 0);   // erst nach Ende der laufenden Aktion vergleichen
}

set_aenderungs_hook(aenderung_gemeldet);

// für Änderungen ohne Einfluss auf die Berechnung (z. B. Hilfslinien einer Bemaßung)
export const verlauf_aenderung = aenderung_gemeldet;

//------------------------------------------------------------------------------------------------
export function verlauf_zuruecksetzen() {
    //--------------------------------------------------------------------------------------------
    // nach Öffnen einer Datei, neuer Eingabe usw.: aktueller Stand ist der Anfang des Verlaufs
    const z = aktueller_zustand();
    staende = [z.daten];
    schluessel = [z.schluessel];
    pos = 0;
    geplant = false;
    anzeigen();
}

//------------------------------------------------------------------------------------------------
export function set_verlauf_buttons(f: (undo_moeglich: boolean, redo_moeglich: boolean) => void) {
    //--------------------------------------------------------------------------------------------
    buttons_aktualisieren = f;
    anzeigen();
}

//------------------------------------------------------------------------------------------------
export function verlauf_undo(): boolean {
    //--------------------------------------------------------------------------------------------
    verlauf_pruefen();               // eine noch nicht gemerkte Änderung zuerst als Schritt aufnehmen
    if (pos <= 0) return false;
    pos--;
    stand_laden(staende[pos]);
    anzeigen();
    return true;
}

//------------------------------------------------------------------------------------------------
export function verlauf_redo(): boolean {
    //--------------------------------------------------------------------------------------------
    verlauf_pruefen();
    if (pos >= staende.length - 1) return false;
    pos++;
    stand_laden(staende[pos]);
    anzeigen();
    return true;
}

//------------------------------------------------------------------------------------------------
function stand_laden(daten: string) {
    //--------------------------------------------------------------------------------------------
    const z = JSON.parse(daten);

    const auswahl = new Set<number>();
    for (const obj of list) {
        if (obj.multiSelected) auswahl.add(obj.seq);
        const elast = (obj as any).elast;
        if (elast) for (const e of elast) if (e.multiSelected) auswahl.add(e.seq);
    }

    laedt = true;
    try {
        if (selected_element.group) {
            two.remove(selected_element.group);
            selected_element.group = null;
        }

        list.clear();
        CADNodes.length = 0;
        for (const node of z.cadNodes) CADNodes.push(node);
        reset_ID_counter();

        elemente_aufbauen(z.elements, true);

        // Auswahl ist Bedienzustand, kein Teil des Verlaufs: die aktuell selektierten Elemente
        // (über ihre feste Eingabenummer seq erkannt) bleiben selektiert
        for (const obj of list) {
            obj.multiSelected = auswahl.has(obj.seq);
            const elast = (obj as any).elast;
            if (elast) for (const e of elast) e.multiSelected = auswahl.has(e.seq);
        }

        find_max_Lastfall();
        find_maxValues_eloads();
    } finally {
        laedt = false;
        geplant = false;
    }

    berechnungErforderlich(true);    // Prüfung danach findet den gleichen Stand, kein neuer Schritt
    init_cad(2);

    // Querschnitt eines früheren Standes inzwischen gelöscht?
    const namen = new Set(querschnitt_namen());
    const fehlend = new Set<string>();
    for (const obj of list) {
        if (obj.elTyp !== CAD_STAB) continue;
        if (!namen.has((obj as any).name_querschnitt)) fehlend.add((obj as any).name_querschnitt);
        const ende = (obj as any).get_querschnitt_ende();
        if (ende !== '' && !namen.has(ende)) fehlend.add(ende);
    }
    if (fehlend.size > 0) {
        const liste = [...fehlend].join(', ');
        alertdialog('ok', msg(str`Folgende Querschnitte gibt es nicht mehr: ${liste}. Bitte den betroffenen Stäben einen vorhandenen Querschnitt zuweisen.`));
    }
}

//------------------------------------------------------------------------------------------------
export function verlauf_querschnitt_umbenannt(alt: string, neu: string, betrifft: (stabtyp: number) => boolean) {
    //--------------------------------------------------------------------------------------------
    // Umbenennen eines Querschnitts gilt für alle gemerkten Stände, sonst brächte Undo den alten Namen zurück.
    // betrifft: nur Stäbe dieses Typs (in alten Dateien können normaler und Schichtenquerschnitt gleich heißen)
    for (let i = 0; i < staende.length; i++) {
        const z = JSON.parse(staende[i]);
        let geaendert = false;
        for (const e of z.elements) {
            if (e.className === 'TCAD_Stab' && String(e.name_querschnitt).trim() === alt && betrifft(e.stabTyp ?? 0)) {
                e.name_querschnitt = neu;
                geaendert = true;
            }
            if (e.className === 'TCAD_Stab' && e.name_querschnitt_ende === alt && betrifft(e.stabTyp ?? 0)) {
                e.name_querschnitt_ende = neu;
                geaendert = true;
            }
        }
        if (geaendert) {
            staende[i] = JSON.stringify(z);
            schluessel[i] = JSON.stringify(z, ersetzer_schluessel);
        }
    }
}

//------------------------------------------------------------------------------------------------
function verlauf_federkennlinie_umbenannt(alt: string, neu: string) {
    //--------------------------------------------------------------------------------------------
    // wie beim Querschnitt: Umbenennen gilt für alle gemerkten Stände
    for (let i = 0; i < staende.length; i++) {
        const z = JSON.parse(staende[i]);
        let geaendert = false;
        for (const e of z.elements) {
            const feder = e.className === 'TCAD_Stab' ? e.feder : e.className === 'TCAD_Lager' ? e.node?.feder : null;
            if (Array.isArray(feder)) {
                for (let j = 0; j < feder.length; j++) {
                    if (feder[j] === alt) { feder[j] = neu; geaendert = true; }
                }
            }
        }
        if (geaendert) {
            staende[i] = JSON.stringify(z);
            schluessel[i] = JSON.stringify(z, ersetzer_schluessel);
        }
    }
}

// Zugriff der Federkennlinien auf die Stäbe und den Verlauf (federkennlinien.ts importiert nichts aus cad)
set_federkennlinien_hooks(
    () => {
        // Stäbe (Federgelenke) und Lager (Knotenfedern, feder[0..2] in node)
        const s: { feder: (string | null)[], multiSelected: boolean }[] = [];
        for (const obj of list) {
            if (obj.elTyp === CAD_STAB) s.push(obj as TCAD_Stab);
            else if (obj.elTyp === CAD_LAGER) s.push({ feder: (obj as TCAD_Lager).node.feder, multiSelected: obj.multiSelected });
        }
        return s;
    },
    verlauf_federkennlinie_umbenannt);
