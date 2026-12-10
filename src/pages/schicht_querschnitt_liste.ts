// Tab Querschnitte: Zweig „Schichtenquerschnitte“ (anlegen, ändern per Klick)
import type { drDialogSchichtQuerschnitt } from '../components/dr-dialog-schichtquerschnitt';
import '../components/dr-dialog-schichtquerschnitt';
import { schichtquerschnitte } from './schichtquerschnitt';
import { set_n_schicht_daten } from './schicht_eingabe';
import { berechnungErforderlich } from './globals';

function sh() { return document.getElementById('id_haupt')?.shadowRoot ?? null; }
function dialog() { return sh()?.getElementById('id_dialog_schichtquerschnitt') as drDialogSchichtQuerschnitt | null; }

//------------------------------------------------------------------------------------------------
export function schicht_querschnitte_anzeigen() {
    //------------------------------------------------------------------------------------------------
    const zweig = sh()?.getElementById('id_tree_SQ');
    if (!zweig) return;
    for (const alt of zweig.querySelectorAll(':scope > .sq_item')) alt.remove();   // Beschriftung (Lit) bleibt
    for (const q of schichtquerschnitte) {
        const item = document.createElement('sl-tree-item');
        item.className = 'sq_item';
        item.textContent = q.name;
        item.addEventListener('click', () => schicht_querschnitt_bearbeiten(q.name));
        zweig.appendChild(item);
    }
    set_n_schicht_daten(schichtquerschnitte.length);
}

//------------------------------------------------------------------------------------------------
export async function click_neuer_schichtquerschnitt() {
    //------------------------------------------------------------------------------------------------
    let n = schichtquerschnitte.length + 1;
    while (schichtquerschnitte.some((q) => q.name === 'S ' + n)) n++;
    const q = await dialog()?.oeffnen(null, 'S ' + n);
    if (!q) return;
    if (schichtquerschnitte.some((s) => s.name === q.name)) q.name += ' (2)';
    schichtquerschnitte.push(q);
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}

//------------------------------------------------------------------------------------------------
async function schicht_querschnitt_bearbeiten(name: string) {
    //------------------------------------------------------------------------------------------------
    const i = schichtquerschnitte.findIndex((q) => q.name === name);
    if (i < 0) return;
    const q = await dialog()?.oeffnen(schichtquerschnitte[i]);
    if (!q) return;
    if (q.name !== name && schichtquerschnitte.some((s) => s.name === q.name)) q.name = name;   // Name schon vergeben
    schichtquerschnitte[i] = q;
    berechnungErforderlich(true);
    schicht_querschnitte_anzeigen();
}
