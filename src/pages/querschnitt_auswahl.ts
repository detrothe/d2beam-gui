// Auswahl des Querschnitts passend zum Stabtyp (doku/entwurf/bernoullistab_entwurf.md, Abschnitt „Eingabe“):
//   Timoshenko-Stab und Fachwerkstäbe: nur die normalen Querschnitte
//   Bernoulli-Stäbe: normale Querschnitte und Schichtenquerschnitte in zwei Gruppen

import { msg } from '@lit/localize';
import { ist_bernoullistab } from './stabtypen';
import { schichtquerschnitte } from './schichtquerschnitt';

//------------------------------------------------------------------------------------------------
export function querschnitt_auswahl_fuellen(select: HTMLSelectElement, stabtyp: number, normale: string[], gewuenscht: string): boolean {
    //------------------------------------------------------------------------------------------------
    // Optionen neu aufbauen und den gewünschten Querschnitt wählen, sonst den ersten; true = der gewünschte ist dabei
    const namen: string[] = [];
    if (!ist_bernoullistab(stabtyp)) {
        select.replaceChildren(...normale.map((n) => new Option(n, n)));
        namen.push(...normale);
    } else {
        // steht ein Name in beiden Listen (alte Dateien), gilt beim Bernoulli-Stab der Schichtenquerschnitt
        const schicht = schichtquerschnitte.map((q) => q.name);
        const rest = normale.filter((n) => !schicht.includes(n));
        select.replaceChildren();
        gruppe_anfuegen(select, msg('Querschnitte'), rest);
        gruppe_anfuegen(select, msg('Schichtenquerschnitte'), schicht);
        namen.push(...rest, ...schicht);
    }
    const gefunden = namen.includes(gewuenscht);
    if (gefunden) select.value = gewuenscht;
    else if (namen.length > 0) select.value = namen[0];
    else select.selectedIndex = -1;
    return gefunden;
}

//------------------------------------------------------------------------------------------------
function gruppe_anfuegen(select: HTMLSelectElement, titel: string, namen: string[]) {
    if (namen.length === 0) return;
    const gruppe = document.createElement('optgroup');
    gruppe.label = titel;
    gruppe.append(...namen.map((n) => new Option(n, n)));
    select.append(gruppe);
}
