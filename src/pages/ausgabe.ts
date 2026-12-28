import { komb_name, komb_titel } from './kombination_nl';
import { el_name, el_gruppe } from './elementnamen';
import { msg, str } from '@lit/localize';
import { myFormat } from './utility'

import { zv_ausgang_intern } from "./zeitverlauf";
import {
    nodeDisp0Force, laststeigerung, bau_zustand_komb, kr_zeit_komb, zv_bau_zustand, disp_print, stabendkraefte, alpha_cr, dyn_omega, dyn_N_name, dyn_N_rubin, dyn_keine_masse, dyn_neigv_verlangt, eigenform_print, disp_print_kombi, lagerkraefte_kombi, mm_erg
} from "./rechnen_ergebnisse";
import { nelem_Federn, nelem_koppelfedern } from "./rechnen_system";
import { neigv, ausgabe_gleichgewichtSG, dyn_neigv } from "./rechnen_optionen";
import { type TLaststeigerung, type TBauZustand } from "./rechnen_typen";
import { el, lagerkraft } from "./rechnen_system";
import { NEIGUNG_GRENZE } from "./verformung_im_stab";
import { THIIO_flag, matprop_flag, einheit_kraft, faktor_einheit_kraft, zeitintegration } from "./rechnen_optionen";
import { node, nelem, nnodes, nodeDisp0, nelem_Balken, nNodeDisps, nkombinationen, nlastfaelle, nelem_Balken_Bettung } from "./rechnen_zustand";
import { System } from "./globals";

import { prot_eingabe, ausfall_text } from "./prot_eingabe"
import { sg_zeilen, marken_text, TZeile } from "./extremwerte"
import { ausgabe_schichtspannungen } from "./ausgabe_schicht"
import { auftreffgeschwindigkeit, harter_stoss, stosszahl, type TStosskoerper } from "./stoss"
import { dyn_modal, G_ERDE, zv_erg, zeitverlauf, zeitverlauf_rechnen, dt_automatisch, rayleigh_koeffizienten, type TExtrem, type TZeitfunktion, type TZVErgebnis, type TZVKraft } from "./zeitverlauf"
import { beben_befund, beben_befund_text, beben_spektrum_text } from "./beben_spektrum"
import { multimodal_bericht } from "./multimodal"
import { verschiebung_bericht, type TVsErgebnis } from "./stockwerk"
import { achsteilung, diagramm_karte, type TAchsteilung } from "./zv_karte"
import { csv_text, export_zahl, groesste_extrema, json_text, lokale_extrema, text_speichern, EXTREMA_SCHWELLE, type TExportReihe } from "./zv_export"

//---------------------------------------------------------------------------------------------------------------
// Spalte „Extremwert“ im Tabellenkopf der Schnittgrößen: ohne Überschrift und ohne eigene Hintergrundfarbe
// (passt so auch zum Dark Mode), feste Breite, damit alle Tabellen gleich aussehen
function spalte_extremwert(table: HTMLTableElement, row: HTMLTableRowElement, _klasse: string) {
    const th = table.tHead!.appendChild(document.createElement("th"));
    th.innerHTML = '';
    th.title = msg('lokales Maximum bzw. Minimum der Schnittgröße entlang des Stabes (Wert fett)')
    th.style.width = '7.5rem'
    th.style.backgroundColor = 'transparent'
    row.appendChild(th);
}

// Zelle mit dem Text der Spalte „Extremwert“ (max M, min V, ...)
function zelle_extremwert(newRow: HTMLTableRowElement, index: number, text: string) {
    const cell = newRow.insertCell(index);
    cell.appendChild(document.createTextNode(text));
    cell.style.width = '7.5rem'
    cell.style.textAlign = 'left'
    cell.style.whiteSpace = 'nowrap'
    cell.style.paddingLeft = '0.5rem'
    cell.style.backgroundColor = 'transparent'
}

// Spalte j (1 = N, 2 = V, 3 = M) ist an dieser Stelle ein Extremwert
function ist_extrem(z: TZeile, j: number): boolean {
    const g = j === 1 ? 'N' : (j === 2 ? 'V' : (j === 3 ? 'M' : ''))
    return g !== '' && (z.max.has(g) || z.min.has(g))
}


//--------------------------------------------------------------------------------------------
//------------------------------- A U S G A B E ----------------------------------------------
//--------------------------------------------------------------------------------------------

//---------------------------------------------------------------------------------------------------------------
export function ausgabe(iLastfall: number, newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number


    newDiv = prot_eingabe(iLastfall, newDiv)!;

    let tag = document.createElement("p");
    let text = document.createTextNode(msg('Ergebnisse'));
    tag.appendChild(text);
    tag.innerHTML = "<b>"+msg('Ergebnisse')+"</b>"
    newDiv?.appendChild(tag);

    tag = document.createElement("p");
    tag.setAttribute("id", "id_ergebnisse");
    text = document.createTextNode("xxx");
    tag.appendChild(text);
    if (THIIO_flag === 0 && matprop_flag === 0) tag.innerHTML = "<b>" + msg('Lastfall') + " " + iLastfall + '</b>';
    else tag.innerHTML = "<b>" + komb_titel(iLastfall - 1) + '</b>';

    newDiv?.appendChild(tag);

    if (!(THIIO_flag === 0 && matprop_flag === 0)) {
        const t = bau_zustand_text(iLastfall - 1)
        if (t) {
            const p = document.createElement("p")
            p.textContent = t
            newDiv?.appendChild(p)
        }
        ausgabe_laststeigerung(newDiv, iLastfall - 1)
    }

    tag = document.createElement("p"); // <p></p>
    text = document.createTextNode("xxx");
    tag.appendChild(text);
    tag.innerHTML = "<b>" + msg('Knotenverformungen') + "</b> " + msg('im Knoten-Koordinatensystem')

    newDiv?.appendChild(tag);

    //   Verformungen
    {
        const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
        table.setAttribute("id", "id_table_verformungen");
        table.setAttribute("class", "output_table");
        table.style.border = 'none';
        newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        // @ts-ignore
        const th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "Node No";
        th0.title = msg("Knotennummer")
        th0.setAttribute("class", "table_cell_center");
        row.appendChild(th0);
        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = "u' &nbsp; [mm]";
        th1.title = msg("Verschiebung u, positiv in positiver x-Richtung")
        th1.setAttribute("class", "table_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = "w' &nbsp; [mm]";
        th2.title = msg("Verschiebung w, positiv in positiver z-Richtung")
        th2.setAttribute("class", "table_cell_center");
        row.appendChild(th2);
        if (System === 0) {
            // @ts-ignore
            const th3 = table.tHead.appendChild(document.createElement("th"));
            th3.innerHTML = "φ &nbsp;[mrad]";
            th3.title = msg("Verdrehung φ, positiv im Gegenuhrzeigersinn")
            th3.setAttribute("class", "table_cell_center");
            row.appendChild(th3);
        }

        for (i = 0; i < nnodes; i++) {

            let newRow = table.insertRow(-1);
            let newCell, newText
            newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

            newText = document.createTextNode(String(i + 1));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_center");

            newCell = newRow.insertCell(1);  // Insert a cell in the row at index 1
            newText = document.createTextNode(myFormat(disp_print._(i + 1, 1, iLastfall), 2, 2));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            newCell = newRow.insertCell(2);  // Insert a cell in the row at index 1
            newText = document.createTextNode(myFormat(disp_print._(i + 1, 2, iLastfall), 2, 2));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            if (System === 0) {
                newCell = newRow.insertCell(3);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(disp_print._(i + 1, 3, iLastfall), 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }
    }

    // Lagerkräfte
    {
        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Lagerreaktionen') + "</b> " + msg('im Knoten-Koordinatensystem')

        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
        table.setAttribute("id", "id_table_lagerkraefte");
        table.setAttribute("class", "output_table");

        table.style.border = 'none';
        newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        // @ts-ignore
        const th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "Node No";
        th0.title = msg("Knotennummer")
        th0.setAttribute("class", "table_cell_center");
        row.appendChild(th0);
        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = "A<sub>x'</sub>&nbsp;[" + einheit_kraft + "]";
        th1.title = msg("Auflagerkraft Ax, positiv in negativer x-Richtung")
        th1.setAttribute("class", "table_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = "A<sub>z'</sub>&nbsp;[" + einheit_kraft + "]";
        th2.title = msg("Auflagerkraft Az, positiv in negativer z-Richtung")
        th2.setAttribute("class", "table_cell_center");
        row.appendChild(th2);
        if (System === 0) {
            // @ts-ignore
            const th3 = table.tHead.appendChild(document.createElement("th"));
            th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
            th3.title = msg("Einspannmoment, positiv im Uhrzeigersinn")
            th3.setAttribute("class", "table_cell_center");
            row.appendChild(th3);
        }

        for (i = 0; i < nnodes; i++) {

            let newRow = table.insertRow(-1);
            let newCell, newText
            newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

            newText = document.createTextNode(String(i + 1));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_center");

            newCell = newRow.insertCell(1);  // Insert a cell in the row at index 1
            newText = document.createTextNode(myFormat(lagerkraft[i][0] * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            newCell = newRow.insertCell(2);  // Insert a cell in the row at index 1
            newText = document.createTextNode(myFormat(lagerkraft[i][1] * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            if (System === 0) {
                newCell = newRow.insertCell(3);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(lagerkraft[i][2] * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }
    }

    // Stabendkräfte/-momente
    {
        let str_Vz_a = "V<sub>az</sub>&nbsp;[" + einheit_kraft + "]"
        let str_Vz_e = "V<sub>ez</sub>&nbsp;[" + einheit_kraft + "]"
        let str_Vz_title_a = msg("Querkraft am Stabanfang, positiv in negativer z-Richtung am negativen Schnittufer")
        let str_Vz_title_e = msg("Querkraft am Stabende, positiv in z-Richtung am positiven Schnittufer")
        if (THIIO_flag === 1) {
            str_Vz_a = "T<sub>az</sub>&nbsp;[" + einheit_kraft + "]"
            str_Vz_e = "T<sub>ez</sub>&nbsp;[" + einheit_kraft + "]"
            str_Vz_title_a = msg("Transversalkraft am Stabanfang, positiv in negativer z-Richtung am negativen Schnittufer")
            str_Vz_title_e = msg("Transversalkraft am Stabende, positiv in z-Richtung am positiven Schnittufer")
        }

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Stabendkräfte/-momente') + "</b> " + msg('(Gleichgewichtsschnittgrößen)')

        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
        table.setAttribute("id", "id_table_stabendkraefte");
        table.setAttribute("class", "output_table");

        table.style.border = 'none';
        newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        // @ts-ignore
        const th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "El No";
        th0.title = msg("Stabnummer")
        th0.setAttribute("class", "table_cell_center");
        row.appendChild(th0);
        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = "N<sub>a</sub> &nbsp;[" + einheit_kraft + "]";
        th1.title = msg("Normalkraft N am Stabanfang, positiv als Zugkraft")
        th1.setAttribute("class", "table_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = str_Vz_a;
        th2.title = str_Vz_title_a
        th2.setAttribute("class", "table_cell_center");
        row.appendChild(th2);
        if (System === 0) {
            // @ts-ignore
            const th3 = table.tHead.appendChild(document.createElement("th"));
            th3.innerHTML = "M<sub>ay</sub>&nbsp;[" + einheit_kraft + "m]";
            th3.title = msg("Biegemoment am Stabanfang, positiv im Uhrzeigersinn am negativen Schnittufer")
            th3.setAttribute("class", "table_cell_center");
            row.appendChild(th3);
        }
        // @ts-ignore
        const th4 = table.tHead.appendChild(document.createElement("th"));
        th4.innerHTML = "N<sub>e</sub> &nbsp;[" + einheit_kraft + "]";
        th4.title = msg("Normalkraft N am Stabende, positiv als Zugkraft")
        th4.setAttribute("class", "table_cell_center");
        row.appendChild(th4);
        // @ts-ignore
        const th5 = table.tHead.appendChild(document.createElement("th"));
        th5.innerHTML = str_Vz_e;
        th5.title = str_Vz_title_e
        th5.setAttribute("class", "table_cell_center");
        row.appendChild(th5);
        if (System === 0) {
            // @ts-ignore
            const th6 = table.tHead.appendChild(document.createElement("th"));
            th6.innerHTML = "M<sub>ey</sub>&nbsp;[" + einheit_kraft + "m]";
            th6.title = msg("Biegemoment am Stabende, positiv im Gegenuhrzeigersinn am positiven Schnittufer")
            th6.setAttribute("class", "table_cell_center");
            row.appendChild(th6);
        }

        for (i = 0; i < nelem; i++) {

            if (el[i].isActive) {

                let newRow = table.insertRow(-1);
                let newCell, newText
                newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                newText = document.createTextNode(el_name(i));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_center");

                for (j = 1; j <= el[i].neqe; j++) {
                    newCell = newRow.insertCell(j);  // Insert a cell in the row at index 1
                    newText = document.createTextNode(myFormat(stabendkraefte._(j, i + 1, iLastfall) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_right");
                }
            }
        }

    }

    // Federgelenke

    ausgabe_gelenkfedern(newDiv, iLastfall - 1, !(THIIO_flag === 0 && matprop_flag === 0))
    if (matprop_flag > 0) ausgabe_knotenfedern(newDiv, iLastfall - 1)

    // Federkräfte

    // starre Lager mit Ausfall sind intern Federn, ihre Kraft steht aber bei den Lagerreaktionen: nur echte Federn
    const federn_echt = Array.from({ length: nelem_Federn }, (_, i) => i + nelem_Balken + nelem_koppelfedern)
        .filter((ie) => [el[ie].kx, el[ie].kz, el[ie].kphi].some((k: number, j: number) => k > 0.0 && !el[ie].starr?.[j]))
    if (federn_echt.length > 0) {

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Federkräfte/-momente') + "</b>"

        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
        table.setAttribute("id", "id_table_federkraefte");
        table.setAttribute("class", "output_table");

        table.style.border = 'none';
        newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        // @ts-ignore
        const th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "Node";
        th0.title = msg("Knoten, an dem die Feder befestigt ist")
        th0.setAttribute("class", "table_cell_center");
        row.appendChild(th0);
        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = "F<sub>x</sub> &nbsp;[" + einheit_kraft + "]";
        th1.title = msg("Federkraft Fx, positiv als Zugkraft")
        th1.setAttribute("class", "table_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = "F<sub>z</sub>&nbsp;[" + einheit_kraft + "]";
        th2.title = msg("Federkraft Fz, positiv als Zugkraft")
        th2.setAttribute("class", "table_cell_center");
        row.appendChild(th2);
        // @ts-ignore
        const th3 = table.tHead.appendChild(document.createElement("th"));
        th3.innerHTML = "M<sub>φ</sub>&nbsp;[" + einheit_kraft + "m]";
        th3.title = msg("Federmoment, positiv im Uhrzeigersinn")
        th3.setAttribute("class", "table_cell_center");
        row.appendChild(th3);


        for (const iFeder of federn_echt) {

            let newRow = table.insertRow(-1);
            let newCell, newText
            newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

            newText = document.createTextNode(String(el[iFeder].nod + 1));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_center");

            for (j = 1; j <= el[iFeder].neqe; j++) {
                newCell = newRow.insertCell(j);  // Insert a cell in the row at index 1
                newText = document.createTextNode(el[iFeder].starr?.[j - 1] ? '-'
                    : myFormat(stabendkraefte._(j, iFeder + 1, iLastfall) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }

    }


    // Knotenvorverformung

    if (nNodeDisps > 0) {

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('erforderliche Knotenkräfte/-momente für vorgegebene Knotenverformungen') + "</b>"

        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
        table.setAttribute("id", "id_table_knotenvorverformung");
        table.setAttribute("class", "output_table");

        table.style.border = 'none';
        newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        // @ts-ignore
        const th = table.tHead.appendChild(document.createElement("th"));
        th.innerHTML = "No";
        th.title = msg("Nummer der definierten Verformung")
        th.setAttribute("class", "table_cell_center");
        row.appendChild(th);

        // @ts-ignore
        const th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "Node";
        th0.title = msg("Knoten, für den die Verformungen definiert sind")
        th0.setAttribute("class", "table_cell_center");
        row.appendChild(th0);

        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = "F<sub>x</sub> &nbsp;[" + einheit_kraft + "]";
        th1.title = msg("erforderliche Kraft, positiv in positiver x-Richtung")
        th1.setAttribute("class", "table_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = "F<sub>z</sub>&nbsp;[" + einheit_kraft + "]";
        th2.title = msg("erforderliche Kraft, positiv in positiver z-Richtung")
        th2.setAttribute("class", "table_cell_center");
        row.appendChild(th2);
        // @ts-ignore
        const th3 = table.tHead.appendChild(document.createElement("th"));
        th3.innerHTML = "M<sub>φ</sub>&nbsp;[" + einheit_kraft + "m]";
        th3.title = msg("erforderliches Moment, positiv im Gegenuhrzeigersinn")
        th3.setAttribute("class", "table_cell_center");
        row.appendChild(th3);


        for (i = 0; i < nNodeDisps; i++) {

            let inode = nodeDisp0[i].node
            let newRow = table.insertRow(-1);
            let newCell, newText
            newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

            newText = document.createTextNode(String(+i + 1));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_center");

            newCell = newRow.insertCell(1);
            newText = document.createTextNode(String(+inode + 1));  // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_mitte");

            for (j = 0; j < 3; j++) {
                newCell = newRow.insertCell(j + 2);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(nodeDisp0Force._(i, j, iLastfall - 1) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }

    }

    if (THIIO_flag === 1) {

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = ''
        for (i = 0; i < neigv; i++) {
            tag.innerHTML += "<b>&alpha;<sub>cr</sub></b>[" + msg('Eigenwert') + " " + (+i + 1) + "] =&nbsp;" + myFormat(alpha_cr[iLastfall - 1][i], 2, 2) + "<br>"
        }
        newDiv?.appendChild(tag);

    }

    // Schnittgrößen und Verformungen entlang Stabachse
    {
        let str_Vz = "V<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
        let str_Vz_title = msg("Querkraft Vz, positiv in positiver z-Richtung am positiven Schnittufer")

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        if (THIIO_flag === 0) {
            tag.innerHTML = "<b>" + msg('Stabschnittgrößen und lokale Verformungen') + "</b>"
        } else {
            if (ausgabe_gleichgewichtSG) {
                tag.innerHTML = "<b>" + msg('Stabschnittgrößen und lokale Verformungen') + "</b>"
                str_Vz = "T<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
                str_Vz_title = msg("Transversalkraft Tz, positiv in positiver z-Richtung am positiven Schnittufer")
            } else {
                tag.innerHTML = "<b>" + msg('Nachweisschnittgrößen und lokale Verformungen') + "</b>"
                tag.title = msg("Nachweisschnittgrößen berücksichtigen die Rotation des Querschnitts und sind für die Bemessung zu verwenden")
                str_Vz_title = msg("Querkraft Vz, positiv in positiver z(φ)-Richtung am positiven Schnittufer")
            }
        }
        newDiv?.appendChild(tag);


        for (let ielem = 0; ielem < nelem; ielem++) {

            if (el[ielem].isActive) {

                tag = document.createElement("p"); // <p></p>
                text = document.createTextNode("xxx");
                tag.appendChild(text);
                tag.innerHTML = "<b>Element " + el_name(ielem) + "</b>"

                newDiv?.appendChild(tag);

                const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
                table.setAttribute("id", "id_table_schnittgroessen");
                table.setAttribute("class", "output_table");

                table.style.border = 'none';
                newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

                const thead = table.createTHead();
                const row = thead.insertRow();


                const th0 = table!.tHead!.appendChild(document.createElement("th"));
                th0.innerHTML = "x &nbsp;[m]";
                th0.title = msg("Stelle x")
                th0.setAttribute("class", "table_cell_center");
                row.appendChild(th0);

                // @ts-ignore
                const th1 = table.tHead.appendChild(document.createElement("th"));
                th1.innerHTML = "N &nbsp;[" + einheit_kraft + "]";
                th1.title = msg("Normalkraft N, positiv als Zugkraft")
                th1.setAttribute("class", "table_cell_center");
                row.appendChild(th1);

                if (System === 0) {
                    // @ts-ignore
                    const th2 = table.tHead.appendChild(document.createElement("th"));
                    th2.innerHTML = str_Vz;
                    th2.title = str_Vz_title
                    th2.setAttribute("class", "table_cell_center");
                    row.appendChild(th2);
                    // @ts-ignore
                    const th3 = table.tHead.appendChild(document.createElement("th"));
                    th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
                    th3.title = msg("Biegemoment, positiv im Uhrzeigersinn am negativen Schnittufer")
                    th3.setAttribute("class", "table_cell_center");
                    row.appendChild(th3);
                }

                // @ts-ignore
                const th4 = table.tHead.appendChild(document.createElement("th"));
                th4.innerHTML = "u<sub>xL</sub> &nbsp;[mm]";
                th4.title = msg("lokale Verschiebung in Stabrichtung, positiv in lokaler x-Richtung")
                th4.setAttribute("class", "table_cell_center");
                row.appendChild(th4);
                // @ts-ignore
                const th5 = table.tHead.appendChild(document.createElement("th"));
                th5.innerHTML = "w<sub>zL</sub>&nbsp;[mm]";
                th5.title = msg("lokale Verschiebung senkrecht zur Stabrichtung, positiv in lokaler z-Richtung")
                th5.setAttribute("class", "table_cell_center");
                row.appendChild(th5);
                if (System === 0) {
                    // @ts-ignore
                    const th6 = table.tHead.appendChild(document.createElement("th"));
                    th6.innerHTML = "&beta; &nbsp;[mrad]";
                    th6.title = msg("Rotation der Querschnittsebene, positiv im Uhrzeigersinn, bei schubstarr: ß = w'")
                    th6.setAttribute("class", "table_cell_center");
                    row.appendChild(th6);

                    if (nelem_Balken_Bettung > 0) {
                        // @ts-ignore
                        const th7 = table.tHead.appendChild(document.createElement("th"));
                        th7.innerHTML = "press [" + einheit_kraft + "/m]";
                        th7.title = msg("Bodenpressung")
                        th7.setAttribute("class", "table_cell_center");
                        row.appendChild(th7);
                    }
                }

                if (THIIO_flag === 1) {
                    // @ts-ignore
                    const th7 = table.tHead.appendChild(document.createElement("th"));
                    th7.innerHTML = "&epsilon;";
                    th7.title = msg("Stabkennzahl epsilon")
                    th7.setAttribute("class", "table_cell_center");
                    row.appendChild(th7);
                }

                if (System === 0) spalte_extremwert(table, row, "table_cell_center")

                const theorie2 = !(THIIO_flag === 0 && matprop_flag === 0)
                const zeilen = sg_zeilen(el[ielem], iLastfall - 1, ausgabe_gleichgewichtSG, theorie2)
                const symbolV = (THIIO_flag === 1 && ausgabe_gleichgewichtSG) ? 'T' : 'V'

                for (const z of zeilen) {

                    let newRow = table.insertRow(-1);
                    let newCell, newText
                    newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                    newText = document.createTextNode(z.neu ? myFormat(z.x, 3, 3) : myFormat(z.x, 2, 2));  // eingefügte Extremstelle genauer
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_center");

                    if (System === 0) {
                        let n = 6; if (THIIO_flag === 1) n = 7;
                        if (nelem_Balken_Bettung > 0) n++;

                        for (j = 1; j <= n; j++) {
                            newCell = newRow.insertCell(j);
                            if (j === 1) newText = document.createTextNode(myFormat(z.N * faktor_einheit_kraft, 2, 2));
                            else if (j === 2) newText = document.createTextNode(myFormat(z.V * faktor_einheit_kraft, 2, 2));
                            else if (j === 3) newText = document.createTextNode(myFormat(z.M * faktor_einheit_kraft, 2, 2));
                            else if (j === 4) newText = document.createTextNode(myFormat(z.u * 1000., 3, 3));
                            else if (j === 5) newText = document.createTextNode(myFormat(z.w * 1000., 3, 3));
                            else if (j === 6) newText = document.createTextNode(myFormat(z.phi * 1000., 3, 3));
                            else if (j === 7) {
                                if (nelem_Balken_Bettung > 0) {
                                    newText = document.createTextNode(myFormat(z.press * faktor_einheit_kraft, 3, 3));
                                } else if ((THIIO_flag === 1)) {
                                    if (z.N < 0.0) {
                                        const eps = el[ielem].sl * Math.sqrt(Math.abs(z.N) / el[ielem].emodul / el[ielem].Iy)
                                        newText = document.createTextNode(myFormat(eps, 3, 3));
                                    } else {
                                        newText = document.createTextNode("");
                                    }
                                }
                            }
                            else if (j === 8) {
                                if ((THIIO_flag === 1)) {
                                    if (z.N < 0.0) {
                                        const eps = el[ielem].sl * Math.sqrt(Math.abs(z.N) / el[ielem].emodul / el[ielem].Iy)
                                        newText = document.createTextNode(myFormat(eps, 3, 3));
                                    } else {
                                        newText = document.createTextNode("");
                                    }
                                }
                            }

                            newCell.appendChild(newText);
                            newCell.setAttribute("class", "table_cell_right");
                            if (ist_extrem(z, j)) newCell.style.fontWeight = 'bold'
                        }

                        zelle_extremwert(newRow, n + 1, marken_text(z, symbolV))
                    }
                    else {
                        newCell = newRow.insertCell(1);
                        newText = document.createTextNode(myFormat(z.N * faktor_einheit_kraft, 2, 2));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");

                        newCell = newRow.insertCell(2);
                        newText = document.createTextNode(myFormat(z.u * 1000., 3, 3));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");

                        newCell = newRow.insertCell(3);
                        newText = document.createTextNode(myFormat(z.w * 1000., 3, 3));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");

                        if ((THIIO_flag === 1) && (z.N < 0.0)) {
                            newCell = newRow.insertCell(4);
                            const eps = el[ielem].sl * Math.sqrt(Math.abs(z.N) / el[ielem].emodul / el[ielem].Iy)
                            newText = document.createTextNode(myFormat(eps, 3, 3));
                            newCell.appendChild(newText);
                            newCell.setAttribute("class", "table_cell_right");
                        }
                    }
                }
            }
        }
    }

    // Schichtenstab: Spannungen je Schicht und Lage
    ausgabe_schichtspannungen(newDiv, iLastfall - 1, ausgabe_gleichgewichtSG, !(THIIO_flag === 0 && matprop_flag === 0))

    // Koppelfedern

    if (nelem_koppelfedern > 0) {
        let str_Vz = "F<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
        let str_Vz_title = msg("Kraft Fz, Zug positiv")

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        if (THIIO_flag === 0) {
            tag.innerHTML = "<b>" + msg("Koppelfedern-Schnittgrößen und lokale Verformungen") + "</b>"
        } else {
            if (ausgabe_gleichgewichtSG) {
                tag.innerHTML = "<b>" + msg("Stabschnittgrößen und lokale Verformungen") + "</b>"
                str_Vz = "T<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
                str_Vz_title = msg("Transversalkraft Tz, positiv in positiver z-Richtung am positiven Schnittufer")
            } else {
                tag.innerHTML = "<b>" + msg("Nachweisschnittgrößen und lokale Verformungen") + "</b>"
                tag.title = msg("Nachweisschnittgrößen berücksichtigen die Rotation des Querschnitts und sind für die Bemessung zu verwenden")
                str_Vz_title = msg("Querkraft Vz, positiv in positiver z(φ)-Richtung am positiven Schnittufer")
            }
        }
        newDiv?.appendChild(tag);

        let ielem = 0

        for (let iel = 0; iel < nelem_koppelfedern; iel++) {

            ielem = iel + nelem_Balken

            if (el[ielem].isActive) {

                tag = document.createElement("p"); // <p></p>
                text = document.createTextNode("xxx");
                tag.appendChild(text);
                tag.innerHTML = "<b>Koppelfeder " + (+iel + 1) + "</b>"

                newDiv?.appendChild(tag);

                const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
                table.setAttribute("id", "id_table_schnittgroessen");
                table.setAttribute("class", "output_table");

                table.style.border = 'none';
                newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

                const thead = table.createTHead();
                const row = thead.insertRow();


                const th0 = table!.tHead!.appendChild(document.createElement("th"));
                th0.innerHTML = "x &nbsp;[m]";
                th0.title = msg("Stelle x")
                th0.setAttribute("class", "table_cell_center");
                row.appendChild(th0);

                // @ts-ignore
                const th1 = table.tHead.appendChild(document.createElement("th"));
                th1.innerHTML = "F<sub>x</sub>&nbsp;[" + einheit_kraft + "]";
                th1.title = msg("Kraft Fx, Zug positiv")
                th1.setAttribute("class", "table_cell_center");
                row.appendChild(th1);

                if (System === 0) {
                    // @ts-ignore
                    const th2 = table.tHead.appendChild(document.createElement("th"));
                    th2.innerHTML = str_Vz;
                    th2.title = str_Vz_title
                    th2.setAttribute("class", "table_cell_center");
                    row.appendChild(th2);
                    // @ts-ignore
                    const th3 = table.tHead.appendChild(document.createElement("th"));
                    th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
                    th3.title = msg("Biegemoment, positiv im Uhrzeigersinn am negativen Schnittufer")
                    th3.setAttribute("class", "table_cell_center");
                    row.appendChild(th3);
                }

                // @ts-ignore
                const th4 = table.tHead.appendChild(document.createElement("th"));
                th4.innerHTML = "&Delta;u<sub>xL</sub> &nbsp;[mm]";
                th4.title = msg("lokale Verschiebung in Stabrichtung, positiv in lokaler x-Richtung")
                th4.setAttribute("class", "table_cell_center");
                row.appendChild(th4);
                // @ts-ignore
                const th5 = table.tHead.appendChild(document.createElement("th"));
                th5.innerHTML = "&Delta;w<sub>zL</sub>&nbsp;[mm]";
                th5.title = msg("lokale Verschiebung senkrecht zur Stabrichtung, positiv in lokaler z-Richtung")
                th5.setAttribute("class", "table_cell_center");
                row.appendChild(th5);
                if (System === 0) {
                    // @ts-ignore
                    const th6 = table.tHead.appendChild(document.createElement("th"));
                    th6.innerHTML = "&Delta;&phi; &nbsp;[mrad]";
                    th6.title = msg("Rotation der Querschnittsebene, positiv im Uhrzeigersinn, bei schubstarr: ß = w'")
                    th6.setAttribute("class", "table_cell_center");
                    row.appendChild(th6);
                }

                const nelTeilungen = el[ielem].nTeilungen
                let sg_M: number[] = new Array(nelTeilungen)
                let sg_V: number[] = new Array(nelTeilungen)
                let sg_N: number[] = new Array(nelTeilungen)

                let uL: number[] = new Array(nelTeilungen)   // L = Verformung lokal
                let wL: number[] = new Array(nelTeilungen)
                let phiL: number[] = new Array(nelTeilungen)

                const lf_index = iLastfall - 1
                el[ielem].get_elementSchnittgroesse_Moment(sg_M, lf_index);
                el[ielem].get_elementSchnittgroesse_Querkraft(sg_V, lf_index, ausgabe_gleichgewichtSG);
                el[ielem].get_elementSchnittgroesse_Normalkraft(sg_N, lf_index, ausgabe_gleichgewichtSG);
                el[ielem].get_elementSchnittgroesse_u_w_phi(uL, wL, phiL, lf_index);

                for (i = 0; i < 1; i++) {

                    let newRow = table.insertRow(-1);
                    let newCell, newText
                    newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                    newText = document.createTextNode(myFormat(el[ielem].x_[i], 2, 2));  // Append a text node to the cell
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_center");


                    let n = 6;
                    for (j = 1; j <= n; j++) {
                        newCell = newRow.insertCell(j);
                        if (j === 1) newText = document.createTextNode(myFormat(sg_N[i] * faktor_einheit_kraft, 2, 2));
                        else if (j === 2) newText = document.createTextNode(myFormat(sg_V[i] * faktor_einheit_kraft, 2, 2));
                        else if (j === 3) newText = document.createTextNode(myFormat(sg_M[i] * faktor_einheit_kraft, 2, 2));
                        else if (j === 4) newText = document.createTextNode(myFormat((uL[i + 1] - uL[i]) * 1000., 3, 3));
                        else if (j === 5) newText = document.createTextNode(myFormat((wL[i + 1] - wL[i]) * 1000., 3, 3));
                        else if (j === 6) newText = document.createTextNode(myFormat((phiL[i + 1] - phiL[i]) * 1000., 3, 3));

                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");
                    }

                }
            }
        }
    }

}



//---------------------------------------------------------------------------------------------------------------
//-------------------------------  A U S G A B E   K O M B I N A T I O N E N   Theorie I. Ordnung  --------------
//---------------------------------------------------------------------------------------------------------------

//-----------------------------------------------------------------------------------------------------------
function ausgabe_gelenkfedern(newDiv: HTMLDivElement, index: number, kombi: boolean) {
    //-------------------------------------------------------------------------------------------------------
    // Tabelle der Federgelenke: Kennlinie, Federkraft bzw. -moment, Federverformung s, bei nichtlinearen
    // Kennlinien zusätzlich plastischer Anteil s_pl und Zustand

    const zeilen: { ielem: number, i: number, name: string, c: number, F: number, s: number, s_pl: number, nichtlinear: boolean, plastisch: boolean, Fy: number, N: number, interaktion: boolean, zustand: string }[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!el[ielem].isActive || typeof el[ielem].get_gelenkfeder_werte !== 'function') continue
        for (const w of el[ielem].get_gelenkfeder_werte(index, kombi)) zeilen.push({ ielem: ielem, ...w })
    }
    if (zeilen.length === 0) return
    const mit_plastisch = zeilen.some((z) => z.nichtlinear)
    const mit_interaktion = zeilen.some((z) => z.interaktion)

    const tag = document.createElement("p");
    tag.innerHTML = "<b>" + msg('Federgelenke') + "</b>"
    newDiv?.appendChild(tag);

    const table = document.createElement("TABLE") as HTMLTableElement;
    table.setAttribute("class", "output_table");
    table.style.border = 'none';
    newDiv?.appendChild(table);

    const row = table.createTHead().insertRow();
    const kopf = (text: string, title: string) => {
        const th = document.createElement("th");
        th.innerHTML = text;
        th.title = title;
        th.setAttribute("class", "table_cell_center");
        row.appendChild(th);
    }
    kopf("El No", msg("Elementnummer"))
    kopf(msg("Gelenk"), msg("Freigabe am Stabanfang (a) oder Stabende (e)"))
    kopf(msg("Kennlinie"), msg("Name der Federkennlinie"))
    kopf("c", msg("Federsteifigkeit in kN/m bzw. kNm/rad"))
    kopf("F<sub>F</sub>&nbsp;[" + einheit_kraft + ", " + einheit_kraft + "m]",
        msg("Federkraft bzw. Federmoment = Schnittgröße am Gelenk (Konvention I)"))
    kopf("s&nbsp;[mm, mrad]",
        msg("Federverformung s mit dem Vorzeichen der Schnittgröße: Verlängerung, Verschiebung bzw. Verdrehung des Stabendes gegenüber dem Knoten"))
    if (mit_plastisch) {
        kopf("s<sub>pl</sub>&nbsp;[mm, mrad]", msg("plastischer Anteil der Federverformung, s_pl = s - F / c"))
        kopf(msg("Zustand"), msg("elastisch oder plastisch (Fließgrenze erreicht); Polygon: Ast der Kennlinie, nach letztem Punkt oder ausgefallen"))
        kopf("F<sub>y</sub>&nbsp;[" + einheit_kraft + ", " + einheit_kraft + "m]", msg("wirksame Fließgrenze in Richtung von F, bei M-N-Interaktion abgemindert"))
        if (mit_interaktion) kopf("N&nbsp;[" + einheit_kraft + "]", msg("Normalkraft am Gelenk für die M-N-Interaktion"))
    }

    for (const z of zeilen) {
        const newRow = table.insertRow(-1);
        const zelle = (text: string, klasse: string) => {
            const cell = newRow.insertCell(-1);
            cell.appendChild(document.createTextNode(text));
            cell.setAttribute("class", klasse);
        }
        zelle(el_name(z.ielem), "table_cell_center")
        zelle(['N', 'V', 'M'][z.i % 3] + (z.i < 3 ? 'a' : 'e'), "table_cell_center")
        zelle(z.name, "table_cell_center")
        zelle(myFormat(z.c, 0, 2), "table_cell_right")
        zelle(myFormat(z.F * faktor_einheit_kraft, 2, 2), "table_cell_right")
        zelle(myFormat(z.s * 1000.0, 2, 3), "table_cell_right")
        if (mit_plastisch) {
            zelle(Number.isFinite(z.s_pl) ? myFormat(z.s_pl * 1000.0, 2, 3) : '-', "table_cell_right")
            zelle(z.nichtlinear ? z.zustand : '-', "table_cell_center")
            zelle(Number.isFinite(z.Fy) ? myFormat(z.Fy * faktor_einheit_kraft, 2, 2) : '-', "table_cell_right")
            if (mit_interaktion) zelle(z.interaktion ? myFormat(z.N * faktor_einheit_kraft, 2, 2) : '-', "table_cell_right")
        }
    }
}

//-----------------------------------------------------------------------------------------------------------
export function kurve_laststeigerung(ls: TLaststeigerung): { u: number, lambda: number }[] {
    //-------------------------------------------------------------------------------------------------------
    // Last-Verformungs-Kurve der letzten Kombination der Kette: Start bei λ = 0 mit der Verschiebung am Ende des
    // Ausgangszustands, u in mm bzw. mrad
    const letzte = ls.schritte.length > 0 ? ls.schritte[ls.schritte.length - 1].kombi : 0
    const eigene = ls.schritte.filter((s) => s.kombi === letzte)
    const vorher = ls.schritte.filter((s) => s.kombi !== letzte)
    const u0 = vorher.length > 0 ? vorher[vorher.length - 1].u : 0.0
    return [{ u: u0 * 1000.0, lambda: 0.0 }, ...eigene.map((s) => ({ u: s.u * 1000.0, lambda: s.lambda }))]
}

//-----------------------------------------------------------------------------------------------------------
export function kontroll_text(ls: TLaststeigerung): string {
    //-------------------------------------------------------------------------------------------------------
    if (ls.achse_stab) return msg('Durchbiegung im Stab')
    if (ls.kontroll_knoten < 0) return '-'
    return ['u', 'w', 'φ'][ls.kontroll_richtung] + ' ' + msg(str`Knoten ${ls.kontroll_knoten + 1}`)
}

//-----------------------------------------------------------------------------------------------------------
// Kriterium für kleine Verformungen: Punkte der Kurve, an denen die Biegelinie irgendwo steiler als 0,1 rad ist
export function kurve_neigung_zu_gross(ls: TLaststeigerung): boolean[] {
    //-------------------------------------------------------------------------------------------------------
    const punkte = [false]                  // Ausgangszustand
    const letzte = ls.schritte.length > 0 ? ls.schritte[ls.schritte.length - 1].kombi : 0
    let vorher = false
    for (const s of ls.schritte) {
        const zu_gross = s.stab !== undefined && s.stab.neigung > NEIGUNG_GRENZE
        if (s.kombi === letzte) punkte.push(zu_gross)
        else vorher = zu_gross
    }
    punkte[0] = vorher
    return punkte
}

//-----------------------------------------------------------------------------------------------------------
function neigung_text(ls: TLaststeigerung): string[] {
    //-------------------------------------------------------------------------------------------------------
    // Ergebniszeilen zum Kriterium für kleine Verformungen und zur Seilwirkung
    if (ls.schritte.length === 0) return []
    const letzte = ls.schritte[ls.schritte.length - 1].kombi
    let groesste = 0.0, stab = -1
    let seil_N = 0.0, seil_stab = -1
    let lambda_ab: number | null = null
    for (const s of ls.schritte) {
        if (s.kombi !== letzte || !s.stab) continue
        if (s.stab.neigung > groesste) { groesste = s.stab.neigung; stab = s.stab.neigung_el }
        if (s.stab.seil_N > seil_N) { seil_N = s.stab.seil_N; seil_stab = s.stab.seil_el }
        if (lambda_ab === null && s.stab.neigung > NEIGUNG_GRENZE) lambda_ab = s.lambda
    }
    if (stab < 0) return []
    const texte: string[] = []
    const wert = myFormat(groesste, 3, 4)
    const grenze = myFormat(NEIGUNG_GRENZE, 1, 2)
    if (lambda_ab === null) {
        texte.push(msg(str`Größte Neigung der Biegelinie: ${wert} rad in Stab ${el_name(stab)}, kleine Verformungen bis ${grenze} rad`))
    } else {
        texte.push(msg(str`Ab λ = ${myFormat(lambda_ab, 3, 4)} ist die Biegelinie steiler als ${grenze} rad (größter Wert ${wert} rad in Stab ${el_name(stab)}). Die Annahme kleiner Verformungen gilt dort nicht mehr, die Kurve ist gestrichelt.`))
    }
    if (seil_stab >= 0) {
        texte.push(msg(str`Stab ${el_name(seil_stab)} ist an beiden Enden längs gehalten. Durch die Durchbiegung entstünde eine Zugkraft von etwa ${myFormat(seil_N * faktor_einheit_kraft, 0, 0)} ${einheit_kraft} (Seilwirkung). d2beam rechnet sie hier nicht mit, der Stab ist in Wirklichkeit steifer.`))
    }
    return texte
}

//-----------------------------------------------------------------------------------------------------------
export function kurve_zeigen(ls: TLaststeigerung | null | undefined): ls is TLaststeigerung {
    //-------------------------------------------------------------------------------------------------------
    // Kurve nur, wenn die letzte Kombination der Kette mehr als einen Schritt hat
    return !!ls && kurve_laststeigerung(ls).length > 2
}

//-----------------------------------------------------------------------------------------------------------
export function achs_marken(lo: number, hi: number, abstand_max: number, frei: number[], platz: number, POS: (w: number) => number): { pos: number, text: string }[] {
    //-------------------------------------------------------------------------------------------------------
    // Teilstriche mit runden Zahlen für eine Achse. abstand_max: höchste Anzahl der Teilstriche. Der Text bleibt leer, wo er
    // näher als platz an einer schon beschrifteten Stelle (frei: Anfang, Ende, Höchstwert) stünde.
    const teilung = achsteilung(lo, hi, abstand_max, false)
    const marken: { pos: number, text: string }[] = []
    for (const w of teilung.werte) {
        const pos = POS(w)
        let text = teilung.text(w)
        if (w === 0.0) text = '0'
        for (const f of frei) if (Math.abs(f - pos) < platz) text = ''
        marken.push({ pos, text })
    }
    return marken
}

//-----------------------------------------------------------------------------------------------------------
function marken_waagerecht(marken: { pos: number, text: string }[], y: number, y_text: number): string {
    //-------------------------------------------------------------------------------------------------------
    // Teilstriche einer waagerechten Achse in der Höhe y, Zahlen in der Höhe y_text (y_text < 0: ohne Zahlen)
    let s = ''
    for (const m of marken) {
        const x = m.pos.toFixed(1)
        s += `<line class="achsmarke" x1="${x}" y1="${(y - 2).toFixed(1)}" x2="${x}" y2="${(y + 4).toFixed(1)}" stroke="#666"/>`
        if (m.text !== '' && y_text >= 0) s += `<text x="${x}" y="${y_text}" text-anchor="middle" font-size="12">${m.text}</text>`
    }
    return s
}

//-----------------------------------------------------------------------------------------------------------
function marken_senkrecht(marken: { pos: number, text: string }[], x: number, x_text: number): string {
    //-------------------------------------------------------------------------------------------------------
    // Teilstriche einer senkrechten Achse an der Stelle x, Zahlen rechtsbündig an der Stelle x_text
    let s = ''
    for (const m of marken) {
        const y = m.pos.toFixed(1)
        s += `<line class="achsmarke" x1="${(x - 4).toFixed(1)}" y1="${y}" x2="${(x + 2).toFixed(1)}" y2="${y}" stroke="#666"/>`
        if (m.text !== '') s += `<text x="${x_text}" y="${(m.pos + 4).toFixed(1)}" text-anchor="end" font-size="12">${m.text}</text>`
    }
    return s
}

//-----------------------------------------------------------------------------------------------------------
export function kurve_svg(ls: TLaststeigerung, B: number, H: number, svg_attribute: string, mit_title = true): string {
    //-------------------------------------------------------------------------------------------------------
    // Last-Verformungs-Kurve als SVG-Text (Ausdruck und Tab Ergebnisse): Schritte als Punkte mit Tooltip
    // (λ, Kontrollverschiebung, Ereignisse), Endzustand rot, Höchstwert an beiden Achsen markiert.
    // mit_title = false: kein <title> (Tab Ergebnisse, eigener Tooltip über data-tip der Punkte)
    const kurve = kurve_laststeigerung(ls)
    const einheit = ls.kontroll_richtung === 2 ? 'mrad' : 'mm'
    const rl = 50, rr = 15, ro = 28, ru = 40
    const umin = Math.min(...kurve.map((k) => k.u), 0), umax = Math.max(...kurve.map((k) => k.u), 0)
    const lmax = Math.max(...kurve.map((k) => k.lambda)) || 1.0
    const lmin = Math.min(...kurve.map((k) => k.lambda), 0)
    const du = (umax - umin) || 1.0, dl = (lmax - lmin) || 1.0
    const X = (u: number) => rl + (u - umin) / du * (B - rl - rr)
    const Y = (l: number) => H - ru - (l - lmin) / dl * (H - ro - ru)
    const pts = kurve.map((k) => X(k.u).toFixed(1) + ',' + Y(k.lambda).toFixed(1)).join(' ')
    // gestrichelt, wo die Annahme kleiner Verformungen nicht mehr gilt
    const zu_gross = kurve_neigung_zu_gross(ls)
    let linie = `<polyline points="${pts}" fill="none" stroke="#1f5fbf" stroke-width="2"/>`
    if (zu_gross.includes(true)) {
        let voll = '', gestrichelt = ''
        for (let i = 1; i < kurve.length; i++) {
            const stueck = `M${X(kurve[i - 1].u).toFixed(1)},${Y(kurve[i - 1].lambda).toFixed(1)}L${X(kurve[i].u).toFixed(1)},${Y(kurve[i].lambda).toFixed(1)}`
            // zusammenhängende Stücke fortsetzen, damit die Striche gleichmäßig bleiben
            const weiter = `L${X(kurve[i].u).toFixed(1)},${Y(kurve[i].lambda).toFixed(1)}`
            const jetzt = zu_gross[i - 1] || zu_gross[i]
            const davor = i > 1 && (zu_gross[i - 2] || zu_gross[i - 1])
            if (jetzt) gestrichelt += i > 1 && davor ? weiter : stueck
            else voll += i > 1 && !davor ? weiter : stueck
        }
        linie = `<path class="kurve_voll" d="${voll}" fill="none" stroke="#1f5fbf" stroke-width="2"/>`
            + `<path class="kurve_gestrichelt" d="${gestrichelt}" fill="none" stroke="#808080" stroke-width="2" stroke-dasharray="6 4"/>`
    }
    // Schritte der letzten Kombination (der erste Kurvenpunkt ist der Ausgangszustand mit λ = 0)
    const letzte = ls.schritte.length > 0 ? ls.schritte[ls.schritte.length - 1].kombi : 0
    const nr0 = ls.schritte.findIndex((s) => s.kombi === letzte)
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const tooltip = (i: number) => {
        if (i === 0) return msg('Ausgangszustand') + ', λ = 0'
        const sch = ls.schritte[nr0 + i - 1]
        let t = msg('Schritt') + ' ' + (nr0 + i) + ': λ = ' + myFormat(sch.lambda, 3, 4) + ', ' + kontroll_text(ls) + ' = '
            + myFormat(sch.u * 1000.0, 3, 3) + ' ' + einheit
        if (sch.stab && sch.stab.neigung_el >= 0) t += '\n' + msg('größte Neigung') + ' ' + myFormat(sch.stab.neigung, 3, 4) + ' rad (' + msg('Stab') + ' ' + el_name(sch.stab.neigung_el) + ')'
        if (sch.ereignisse.length > 0) t += '\n' + sch.ereignisse.join('\n')
        return esc(t)
    }
    const ende = kurve[kurve.length - 1]
    const ihoechst = kurve.reduce((im, k, i) => k.lambda > kurve[im].lambda + 1e-9 * Math.abs(k.lambda) ? i : im, 0)
    const hoechst = kurve[ihoechst]
    const text_umax = myFormat(umax, 2, 2)
    const x_umax = Math.min(X(umax), B - 1 - 3.5 * text_umax.length)      // lange Zahlen nach links rücken, sonst abgeschnitten
    // Teilstriche an beiden Achsen
    const frei_u = [X(umin), x_umax]
    if (ihoechst > 0) frei_u.push(X(hoechst.u))
    const frei_l = [Y(0), Y(lmax), Y(ende.lambda)]
    let marken = ''
    marken += marken_waagerecht(achs_marken(umin, umax, Math.max(2, Math.floor((B - rl - rr) / 65)), frei_u, 48, X), Y(0), H - ru + 16)
    marken += marken_senkrecht(achs_marken(lmin, lmax, Math.max(2, Math.floor((H - ro - ru) / 32)), frei_l, 14, Y), X(0), rl - 6)
    // Punkte dunkelgrau. Liegen sie dicht, wird nur ein Teil gezeichnet, damit die Linie sichtbar bleibt; die übrigen sind
    // unsichtbar, zeigen ihre Werte aber weiter mit Maus und Finger. Schritte mit Ereignissen sind immer zu sehen.
    const sichtbar: boolean[] = []
    let x_alt = -1.0e9, y_alt = -1.0e9
    for (let i = 0; i < kurve.length; i++) {
        const x = X(kurve[i].u), y = Y(kurve[i].lambda)
        let zeigen = Math.hypot(x - x_alt, y - y_alt) >= 9.0
        if (i === kurve.length - 1 || i === ihoechst) zeigen = true
        if (i > 0 && (ls.schritte[nr0 + i - 1]?.ereignisse.length ?? 0) > 0) zeigen = true
        if (zeigen) { x_alt = x; y_alt = y }
        sichtbar.push(zeigen)
    }
    return `<svg ${svg_attribute} viewBox="0 0 ${B} ${H}" xmlns="http://www.w3.org/2000/svg">
        <line x1="${rl}" y1="${Y(0)}" x2="${B - rr}" y2="${Y(0)}" stroke="#888"/>
        <line x1="${X(0)}" y1="${ro}" x2="${X(0)}" y2="${H - ru}" stroke="#888"/>
        ${marken}
        ${linie}
        ${kurve.map((k, i) => `<circle class="kurvenpunkt" data-tip="${tooltip(i)}" cx="${X(k.u).toFixed(1)}" cy="${Y(k.lambda).toFixed(1)}" r="${i === kurve.length - 1 ? 4 : 2.5}"
            fill="${i === kurve.length - 1 ? '#d02020' : '#404040'}"${sichtbar[i] ? '' : ' fill-opacity="0"'}>${mit_title ? `<title>${tooltip(i)}</title>` : ''}</circle>
            ${mit_title ? `<circle cx="${X(k.u).toFixed(1)}" cy="${Y(k.lambda).toFixed(1)}" r="8" fill="transparent"><title>${tooltip(i)}</title></circle>` : ''}`).join('')}
        ${ihoechst !== kurve.length - 1 && ihoechst > 0 ? `<line x1="${rl}" y1="${Y(hoechst.lambda)}" x2="${X(hoechst.u)}" y2="${Y(hoechst.lambda)}" stroke="#888" stroke-dasharray="4 3"/>` : ''}
        ${ihoechst > 0 ? `<line x1="${X(hoechst.u)}" y1="${Y(hoechst.lambda)}" x2="${X(hoechst.u)}" y2="${Y(0) + 4}" stroke="#888" stroke-dasharray="4 3"/>` : ''}
        ${ihoechst > 0 && Math.abs(X(hoechst.u) - X(umin)) > 34 && Math.abs(X(hoechst.u) - X(umax)) > 34 && Math.abs(X(hoechst.u) - X(0)) > 34
            ? `<text x="${X(hoechst.u)}" y="${H - ru + 16}" text-anchor="middle" font-size="12">${myFormat(hoechst.u, 2, 3)}</text>` : ''}
        <text x="${rl - 6}" y="${Y(lmax) + 4}" text-anchor="end" font-size="12">${myFormat(lmax, 2, 3)}</text>
        ${Math.abs(Y(ende.lambda) - Y(lmax)) > 14 && Math.abs(Y(ende.lambda) - Y(0)) > 14 ? `<text x="${rl - 6}" y="${Y(ende.lambda) + 4}" text-anchor="end" font-size="12" fill="#d02020">${myFormat(ende.lambda, 2, 3)}</text>` : ''}
        <text x="${rl - 6}" y="${Y(0) + 4}" text-anchor="end" font-size="12">0</text>
        <text x="${rl}" y="16" text-anchor="middle" font-size="13">λ</text>
        <text x="${X(umin)}" y="${H - ru + 16}" text-anchor="middle" font-size="12">${myFormat(umin, 2, 2)}</text>
        <text x="${x_umax}" y="${H - ru + 16}" text-anchor="middle" font-size="12">${text_umax}</text>
        <text x="${(B + rl) / 2}" y="${H - 6}" text-anchor="middle" font-size="13">${kontroll_text(ls)} [${einheit}]</text>
    </svg>`
}

//-----------------------------------------------------------------------------------------------------------
export function kurve_zeit(ls: TLaststeigerung): { t: number, u: number }[] {
    //-------------------------------------------------------------------------------------------------------
    // Kriechen und Schwinden: Kontrollverschiebung über der Zeit (Tage ab Beginn der Kette) für alle Schritte der Kette,
    // Start unbelastet bei t = 0; Lastschritte liegen beim Zeitpunkt ihrer Phase (senkrechte Äste)
    const pkt = ls.schritte.filter((s) => s.t !== undefined).map((s) => ({ t: s.t!, u: s.u * 1000.0 }))
    return pkt.length > 0 ? [{ t: 0.0, u: 0.0 }, ...pkt] : []
}

//-----------------------------------------------------------------------------------------------------------
export function zeit_kurve_zeigen(ls: TLaststeigerung | null | undefined): ls is TLaststeigerung {
    //-------------------------------------------------------------------------------------------------------
    return !!ls && ls.schritte.some((s) => (s.t ?? 0) > 0)
}

//-----------------------------------------------------------------------------------------------------------
export function zeit_achse(zeiten: number[]): { X: (t: number) => number, marken: { t: number, text: string }[] } {
    //-------------------------------------------------------------------------------------------------------
    // logarithmische Zeitachse log10(1 + t) von 0 bis zum größten endlichen t, Werte 0 … 1; Marken bei 1, 10, 100, …
    // Tagen. Kommt t = ∞ vor (Kriechen bis t = ∞), endet die Achse etwas weiter rechts bei „∞“.
    const tmax = Math.max(...zeiten.filter((t) => Number.isFinite(t)), 1.0)
    const unendlich = zeiten.some((t) => t === Infinity)
    const hi = Math.log10(1.0 + tmax) * (unendlich ? 1.12 : 1.0)
    const marken: { t: number, text: string }[] = [{ t: 0, text: '0' }]
    for (let m = 1; m <= tmax * 1.0001; m *= 10) marken.push({ t: m, text: m >= 1.0e5 ? '1e' + Math.round(Math.log10(m)) : String(m) })
    if (unendlich) marken.push({ t: Infinity, text: '∞' })
    return { X: (t: number) => Number.isFinite(t) ? Math.log10(1.0 + Math.max(t, 0.0)) / hi : 1.0, marken }
}

// Zeitpunkt in Tagen für Texte, t = ∞ als „∞“
function zeit_text(t: number, stellen = 1): string {
    return Number.isFinite(t) ? myFormat(t, 0, stellen) : '∞'
}

//-----------------------------------------------------------------------------------------------------------
function zeit_kurve_svg(ls: TLaststeigerung, B: number, H: number, svg_attribute: string): string {
    //-------------------------------------------------------------------------------------------------------
    // Verschiebung des Kontrollknotens über der Zeit (logarithmisch), Phasenwechsel als Punkte mit Tooltip
    const kurve = kurve_zeit(ls)
    const einheit = ls.kontroll_richtung === 2 ? 'mrad' : 'mm'
    const rl = 50, rr = 15, ro = 28, ru = 40
    const umin = Math.min(...kurve.map((k) => k.u), 0), umax = Math.max(...kurve.map((k) => k.u), 0)
    const du = (umax - umin) || 1.0
    const ax = zeit_achse(kurve.map((k) => k.t))
    const X = (t: number) => rl + ax.X(t) * (B - rl - rr)
    const Y = (u: number) => H - ru - (u - umin) / du * (H - ro - ru)
    const pts = kurve.map((k) => X(k.t).toFixed(1) + ',' + Y(k.u).toFixed(1)).join(' ')
    const ende = kurve[kurve.length - 1]
    let marken = ''
    for (const m of ax.marken) {
        marken += `<line x1="${X(m.t).toFixed(1)}" y1="${H - ru}" x2="${X(m.t).toFixed(1)}" y2="${H - ru + 4}" stroke="#888"/>`
            + `<text x="${X(m.t).toFixed(1)}" y="${H - ru + 16}" text-anchor="middle" font-size="11">${m.text}</text>`
    }
    marken += marken_senkrecht(achs_marken(umin, umax, Math.max(2, Math.floor((H - ro - ru) / 32)), [Y(umin), Y(umax), Y(0)], 14, Y), rl, rl - 6)
    return `<svg ${svg_attribute} viewBox="0 0 ${B} ${H}" xmlns="http://www.w3.org/2000/svg">
        <line x1="${rl}" y1="${Y(0)}" x2="${B - rr}" y2="${Y(0)}" stroke="#888"/>
        <line x1="${rl}" y1="${ro}" x2="${rl}" y2="${H - ru}" stroke="#888"/>
        ${marken}
        <polyline points="${pts}" fill="none" stroke="#1f5fbf" stroke-width="2"/>
        <circle cx="${X(ende.t).toFixed(1)}" cy="${Y(ende.u).toFixed(1)}" r="4" fill="#d02020"><title>t = ${zeit_text(ende.t)} ${Number.isFinite(ende.t) ? msg('Tage') : ''}, ${myFormat(ende.u, 3, 3)} ${einheit}</title></circle>
        <text x="${rl - 6}" y="${Y(umax) + 4}" text-anchor="end" font-size="12">${myFormat(umax, 2, 2)}</text>
        ${umin < 0 ? `<text x="${rl - 6}" y="${Y(umin) + 4}" text-anchor="end" font-size="12">${myFormat(umin, 2, 2)}</text>` : ''}
        <text x="${rl - 6}" y="${Y(0) + 4}" text-anchor="end" font-size="12">0</text>
        <text x="${rl}" y="16" text-anchor="middle" font-size="13">${kontroll_text(ls)} [${einheit}]</text>
        <text x="${(B + rl) / 2}" y="${H - 6}" text-anchor="middle" font-size="13">t [${msg('Tage')}] (${msg('logarithmisch')})</text>
    </svg>`
}

//-----------------------------------------------------------------------------------------------------------
export function laststeigerung_ergebnistext(ls: TLaststeigerung): string[] {
    //-------------------------------------------------------------------------------------------------------
    return [...laststeigerung_ende_text(ls), ...neigung_text(ls)]
}

//-----------------------------------------------------------------------------------------------------------
function laststeigerung_ende_text(ls: TLaststeigerung): string[] {
    //-------------------------------------------------------------------------------------------------------
    // Ergebniszeilen unter der Schritttabelle (Ausgabe und PDF)
    const f = (x: number) => myFormat(x, 3, 4)
    const einheit = ls.kontroll_richtung === 2 ? ' mrad' : ' mm'
    if (ls.weg) {
        const t = [ls.ziel_erreicht
            ? (ls.zyklisch ? msg('alle Zielverschiebungen erreicht') : msg('Zielverschiebung erreicht')) + ': u = ' + myFormat(ls.u_ziel * 1000.0, 2, 3) + einheit + ', λ = ' + f(ls.lambda_ende)
            : msg('Zielverschiebung nicht erreicht') + ' (' + ls.abbruch + '): λ = ' + f(ls.lambda_ende)]
        t.push(msg('Höchstwert') + ' λ = ' + f(ls.lambda_hoechst) + ' ' + msg('bei') + ' u = ' + myFormat(ls.u_hoechst * 1000.0, 2, 3) + einheit)
        if (ls.zyklisch && ls.schritte.length > 0) {
            // zyklisch: auch der kleinste Lastfaktor (Gegenrichtung)
            const letzte = ls.schritte[ls.schritte.length - 1].kombi
            const min = ls.schritte.filter((s) => s.kombi === letzte).reduce((a, b) => (b.lambda < a.lambda ? b : a))
            t.push(msg('Kleinstwert') + ' λ = ' + f(min.lambda) + ' ' + msg('bei') + ' u = ' + myFormat(min.u * 1000.0, 2, 3) + einheit)
        }
        return t
    }
    if (ls.gesteigert) {
        return [ls.abbruch !== '' ? msg('Traglastfaktor') + ' λu = ' + f(ls.lambda_ende) + ' (' + ls.abbruch + ' ' + msg('beim nächsten Schritt') + ')'
            : msg('λmax erreicht') + ': λ = ' + f(ls.lambda_ende)]
    }
    return [ls.abbruch !== '' ? msg('Last nicht voll aufgebracht') + ': λ = ' + f(ls.lambda_ende) + ' (' + ls.abbruch + ')' : msg('Last voll aufgebracht')]
}

//-----------------------------------------------------------------------------------------------------------
export function bau_zustand_text(index: number): string {
    //-------------------------------------------------------------------------------------------------------
    // Bauzustände (Stufe 6a): was im System dieser Kombination fehlt bzw. geschaltet ist; leer = alles da
    const kr = kr_zeit_komb[index]
    const zeit = kr && kr.t > 0.0 ? msg('Kriechen und Schwinden') + ': ' + msg('Zeitpunkt') + ' t = ' + zeit_text(kr.t)
        + (Number.isFinite(kr.t) ? ' ' + msg('Tage nach Beginn der Kette') : '') + ', ' + kr.schritte + ' ' + msg('Zeitschritte') : ''
    const sys = bau_system_text(index)
    return sys && zeit ? sys + '. ' + zeit : sys || zeit
}

//-----------------------------------------------------------------------------------------------------------
function zv_kette_text(): string {
    //-------------------------------------------------------------------------------------------------------
    // Stufe 6b: Zeitverlauf am Ende einer Kette mit Bauphasen bzw. Kriechen: Zeitpunkt und System der Dynamik
    const k = zv_ausgang_intern() - 1
    const kr = kr_zeit_komb[k]
    const teile: string[] = []
    if (kr && kr.t > 0.0) teile.push(msg('Kriechen und Schwinden bis') + ' t = ' + zeit_text(kr.t) + (Number.isFinite(kr.t) ? ' ' + msg('Tage nach Beginn der Kette') : ''))
    if (zv_bau_zustand) {
        const sys = bau_system_text(-1, zv_bau_zustand)
        teile.push(msg('Eigenformen und Zeitverlauf mit dem System am Ende der Kette') + (sys ? ' (' + sys + ')' : ''))
    }
    return teile.join('; ')
}

function bau_system_text(index: number, zst: TBauZustand | null = null): string {
    const z = zst ?? bau_zustand_komb[index]
    if (!z) return ''
    const teile: string[] = []
    const liste = (st: number) => z.stab.map((s, ie) => s === st ? el_name(ie) : '').filter((t) => t !== '')
    const noch = liste(1), aus = liste(2)
    if (noch.length > 0) teile.push(msg('noch nicht eingebaut') + ': ' + msg('Stäbe') + ' ' + noch.join(', '))
    if (aus.length > 0) teile.push(msg('ausgebaut') + ': ' + msg('Stäbe') + ' ' + aus.join(', '))
    const lager = [...z.lager].filter(([, g]) => !g).map(([n]) => String(n + 1))
    if (lager.length > 0) teile.push(msg('ohne Lager') + ': ' + msg('Knoten') + ' ' + lager.join(', '))
    const name = ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me']
    const gelenke = (zu: boolean) => [...z.gelenk].filter(([, g]) => g === zu).map(([k]) => {
        const [ie, i] = k.split(',').map(Number)
        return el_name(ie) + ' ' + name[i]
    })
    const zu = gelenke(true), offen = gelenke(false)
    if (zu.length > 0) teile.push(msg('Gelenke geschlossen') + ': ' + zu.join(', '))
    if (offen.length > 0) teile.push(msg('Gelenke offen') + ': ' + offen.join(', '))
    if (teile.length === 0) return ''
    return (z.gestaffelt ? msg('System der Bauphase') : msg('Endsystem')) + ': ' + teile.join('; ')
}

function ausgabe_laststeigerung(newDiv: HTMLDivElement, index: number) {
    //-------------------------------------------------------------------------------------------------------
    // Schritte der Laststeigerung (Stufe 4), Traglastfaktor und Last-Verformungs-Kurve
    const ls = laststeigerung[index]
    if (!ls) return

    const tag = document.createElement("p");
    tag.innerHTML = "<b>" + msg('Laststeigerung') + "</b>"
    newDiv?.appendChild(tag);

    const table = document.createElement("TABLE") as HTMLTableElement;
    table.setAttribute("class", "output_table");
    table.style.border = 'none';
    newDiv?.appendChild(table);
    const row = table.createTHead().insertRow();
    const kopf = (text: string, title: string) => {
        const th = document.createElement("th");
        th.innerHTML = text;
        th.title = title;
        th.setAttribute("class", "table_cell_center");
        row.appendChild(th);
    }
    const einheit = ls.kontroll_richtung === 2 ? 'mrad' : 'mm'
    kopf(msg("Schritt"), msg("Nummer des Lastschritts"))
    kopf(msg("Kombination"), msg("Kombination der Kette, deren Lasten in diesem Schritt aufgebracht werden"))
    kopf("λ", msg("Faktor auf die Lasten dieser Kombination; die Lasten der Ausgangszustände bleiben fest"))
    kopf(kontroll_text(ls) + "&nbsp;[" + einheit + "]", msg("Verschiebung bzw. Verdrehung am Kontrollknoten"))
    kopf(msg("Ereignisse"), msg("Federn, deren Zustand sich in diesem Schritt geändert hat"))

    ls.schritte.forEach((sch, i) => {
        const newRow = table.insertRow(-1);
        const zelle = (text: string, klasse: string) => {
            const cell = newRow.insertCell(-1);
            cell.appendChild(document.createTextNode(text));
            cell.setAttribute("class", klasse);
        }
        zelle(String(i + 1), "table_cell_center")
        zelle(komb_name(sch.kombi - 1), "table_cell_center")
        zelle(myFormat(sch.lambda, 3, 4), "table_cell_right")
        zelle(myFormat(sch.u * 1000.0, 3, 3), "table_cell_right")
        zelle(sch.ereignisse.join('; '), "table_cell_center")
        newRow.cells[4].style.whiteSpace = 'nowrap'
    })

    for (const t of laststeigerung_ergebnistext(ls)) {
        const p = document.createElement("p");
        p.textContent = t
        newDiv?.appendChild(p);
    }

    // Last-Verformungs-Kurve als SVG
    if (kurve_zeigen(ls)) {
        const div = document.createElement("div");
        div.innerHTML = kurve_svg(ls, 420, 270, `width="420" height="270" style="background:white;border:1px solid #ccc"`)
        newDiv?.appendChild(div);
    }
    // Kriechen und Schwinden: Verschiebung über der Zeit
    if (zeit_kurve_zeigen(ls)) {
        const div = document.createElement("div");
        div.innerHTML = zeit_kurve_svg(ls, 420, 270, `width="420" height="270" style="background:white;border:1px solid #ccc"`)
        newDiv?.appendChild(div)
    }
}

//-----------------------------------------------------------------------------------------------------------
export function knotenfeder_zeilen(index: number) {
    //-------------------------------------------------------------------------------------------------------
    const zeilen: { nod: number, richtung: number, kennlinie: string, ausfall: number, c: number, starr: boolean, F: number, s: number, zustand: string, ausgefallen: boolean }[] = []
    for (const e of el) {
        if (e.isActive && typeof e.get_knotenfeder_werte === 'function') zeilen.push(...e.get_knotenfeder_werte(index))
    }
    return zeilen
}

//-----------------------------------------------------------------------------------------------------------
function ausgabe_knotenfedern(newDiv: HTMLDivElement, index: number) {
    //-------------------------------------------------------------------------------------------------------
    // nichtlineare Knotenfedern (Kennlinie oder Ausfall, Stufe 3a): Federkraft, Federweg, Zustand

    const zeilen = knotenfeder_zeilen(index)
    if (zeilen.length === 0) return

    const tag = document.createElement("p");
    tag.innerHTML = "<b>" + msg('Knotenfedern nichtlinear') + "</b>"
    newDiv?.appendChild(tag);

    const table = document.createElement("TABLE") as HTMLTableElement;
    table.setAttribute("class", "output_table");
    table.style.border = 'none';
    newDiv?.appendChild(table);

    const row = table.createTHead().insertRow();
    const kopf = (text: string, title: string) => {
        const th = document.createElement("th");
        th.innerHTML = text;
        th.title = title;
        th.setAttribute("class", "table_cell_center");
        row.appendChild(th);
    }
    kopf(msg("Knoten"), msg("Knotennummer"))
    kopf(msg("Richtung"), msg("Richtung im (gedrehten) Lagerkoordinatensystem"))
    kopf(msg("Kennlinie"), msg("Name der Federkennlinie, sonst linear mit k"))
    kopf(msg("fällt aus bei"), msg("Richtung der Verschiebung, in der die Feder ausfällt"))
    kopf("c", msg("Federsteifigkeit in kN/m bzw. kNm/rad; starr: starres Lager mit Ausfall (intern sehr steife Feder)"))
    kopf("F<sub>F</sub>&nbsp;[" + einheit_kraft + ", " + einheit_kraft + "m]",
        msg("Federkraft bzw. Federmoment, positiv bei positiver Verschiebung bzw. Verdrehung des Knotens"))
    kopf("s&nbsp;[mm, mrad]", msg("Federweg = Verschiebung bzw. Verdrehung des Knotens"))
    kopf(msg("Zustand"), msg("wirksam oder ausgefallen; Kennlinie: elastisch, plastisch bzw. Ast des Polygons"))

    for (const z of zeilen) {
        const newRow = table.insertRow(-1);
        const zelle = (text: string, klasse: string) => {
            const cell = newRow.insertCell(-1);
            cell.appendChild(document.createTextNode(text));
            cell.setAttribute("class", klasse);
        }
        zelle(String(z.nod + 1), "table_cell_center")
        zelle(["x'", "z'", 'φ'][z.richtung], "table_cell_center")
        zelle(z.kennlinie || '-', "table_cell_center")
        zelle(ausfall_text(z.richtung, z.ausfall), "table_cell_center")
        zelle(z.starr ? msg('starr') : myFormat(z.c, 0, 2), z.starr ? "table_cell_center" : "table_cell_right")
        zelle(myFormat(z.F * faktor_einheit_kraft, 2, 2), "table_cell_right")
        zelle(myFormat(z.s * 1000.0, 2, 3), "table_cell_right")
        zelle(z.zustand, "table_cell_center")
    }
}

//---------------------------------------------------------------------------------------------------------------
export function ausgabe_kombinationen_Th_I_O(newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number

    for (let iKomb = 1; iKomb <= nkombinationen; iKomb++) {

        let tag = document.createElement("p");
        tag.setAttribute("id", "id_ergebnisse_komb");
        let text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + komb_titel(iKomb - 1) + '</b>';
        newDiv?.appendChild(tag);


        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Knotenverformungen') + "</b> " + msg('im Knoten-Koordinatensystem')

        newDiv?.appendChild(tag);

        //   Verformungen
        {
            const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
            table.setAttribute("id", "id_table_verformungen_kombi");
            table.setAttribute("class", "output_table");
            table.style.border = 'none';
            newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

            const thead = table.createTHead();
            const row = thead.insertRow();

            // @ts-ignore
            const th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = "Node No";
            th0.title = msg("Knotennummer")
            th0.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th0);
            // @ts-ignore
            const th1 = table.tHead.appendChild(document.createElement("th"));
            th1.innerHTML = "u' &nbsp; [mm]";
            th1.title = msg("Verschiebung u, positiv in positiver x-Richtung")
            th1.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th1);
            // @ts-ignore
            const th2 = table.tHead.appendChild(document.createElement("th"));
            th2.innerHTML = "w' &nbsp; [mm]";
            th2.title = msg("Verschiebung w, positiv in positiver z-Richtung")
            th2.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th2);
            if (System === 0) {
                // @ts-ignore
                const th3 = table.tHead.appendChild(document.createElement("th"));
                th3.innerHTML = "φ &nbsp;[mrad]";
                th3.title = msg("Verdrehung φ, positiv im Gegenuhrzeigersinn")
                th3.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th3);
            }

            for (i = 0; i < nnodes; i++) {

                let newRow = table.insertRow(-1);
                let newCell, newText
                newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                newText = document.createTextNode(String(i + 1));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_center_kombi");

                newCell = newRow.insertCell(1);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(disp_print_kombi._(i + 1, 1, iKomb), 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                newCell = newRow.insertCell(2);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(disp_print_kombi._(i + 1, 2, iKomb), 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                if (System === 0) {
                    newCell = newRow.insertCell(3);  // Insert a cell in the row at index 1
                    newText = document.createTextNode(myFormat(disp_print_kombi._(i + 1, 3, iKomb), 2, 2));  // Append a text node to the cell
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_right");
                }
            }
        }



        // Lagerkräfte
        {
            tag = document.createElement("p"); // <p></p>
            text = document.createTextNode("xxx");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg('Lagerreaktionen') + "</b> " + msg('im Knoten-Koordinatensystem')

            newDiv?.appendChild(tag);

            const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
            table.setAttribute("id", "id_table_lagerkraefte_kombi");
            table.setAttribute("class", "output_table");

            table.style.border = 'none';
            newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

            const thead = table.createTHead();
            const row = thead.insertRow();

            // @ts-ignore
            const th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = "Node No";
            th0.title = msg("Knotennummer")
            th0.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th0);
            // @ts-ignore
            const th1 = table.tHead.appendChild(document.createElement("th"));
            th1.innerHTML = "A<sub>x'</sub>&nbsp;[" + einheit_kraft + "]";
            th1.title = msg("Auflagerkraft Ax, positiv in negativer x-Richtung")
            th1.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th1);
            // @ts-ignore
            const th2 = table.tHead.appendChild(document.createElement("th"));
            th2.innerHTML = "A<sub>z'</sub>&nbsp;[" + einheit_kraft + "]";
            th2.title = msg("Auflagerkraft Az, positiv in negativer z-Richtung")
            th2.setAttribute("class", "table_cell_center_kombi");
            row.appendChild(th2);
            if (System === 0) {
                // @ts-ignore
                const th3 = table.tHead.appendChild(document.createElement("th"));
                th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
                th3.title = msg("Einspannmoment, positiv im Uhrzeigersinn")
                th3.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th3);
            }

            for (i = 0; i < nnodes; i++) {

                let newRow = table.insertRow(-1);
                let newCell, newText
                newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                newText = document.createTextNode(String(i + 1));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_center_kombi");

                newCell = newRow.insertCell(1);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(lagerkraefte_kombi._(i, 0, iKomb - 1) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                newCell = newRow.insertCell(2);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(lagerkraefte_kombi._(i, 1, iKomb - 1) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                if (System === 0) {
                    newCell = newRow.insertCell(3);  // Insert a cell in the row at index 1
                    newText = document.createTextNode(myFormat(lagerkraefte_kombi._(i, 2, iKomb - 1) * faktor_einheit_kraft, 2, 2));  // Append a text node to the cell
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_right");
                }
            }
        }



        ausgabe_gelenkfedern(newDiv, iKomb - 1, true)

        let str_Vz = "V<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
        let str_Vz_title = msg("Querkraft Vz, positiv in positiver z-Richtung am positiven Schnittufer")

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Stabschnittgrößen und lokale Verformungen') + "</b>"

        newDiv?.appendChild(tag);


        for (let ielem = 0; ielem < nelem_Balken; ielem++) {

            if (el[ielem].isActive) {

                tag = document.createElement("p"); // <p></p>
                text = document.createTextNode("xxx");
                tag.appendChild(text);
                tag.innerHTML = "<b>" + msg('Element') + " " + el_name(ielem) + "</b>" + " ,  " + komb_titel(iKomb - 1)

                newDiv?.appendChild(tag);

                const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
                table.setAttribute("id", "id_table_schnittgroessen_kombi");
                table.setAttribute("class", "output_table");

                table.style.border = 'none';
                newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

                const thead = table.createTHead();
                const row = thead.insertRow();


                const th0 = table!.tHead!.appendChild(document.createElement("th"));
                th0.innerHTML = "x &nbsp;[m]";
                th0.title = msg("Stelle x")
                th0.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th0);

                // @ts-ignore
                const th1 = table.tHead.appendChild(document.createElement("th"));
                th1.innerHTML = "N &nbsp;[" + einheit_kraft + "]";
                th1.title = msg("Normalkraft N, positiv als Zugkraft")
                th1.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th1);

                if (System === 0) {
                    // @ts-ignore
                    const th2 = table.tHead.appendChild(document.createElement("th"));
                    th2.innerHTML = str_Vz;
                    th2.title = str_Vz_title
                    th2.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th2);
                    // @ts-ignore
                    const th3 = table.tHead.appendChild(document.createElement("th"));
                    th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
                    th3.title = msg("Biegemoment, positiv im Uhrzeigersinn am negativen Schnittufer")
                    th3.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th3);
                }

                // @ts-ignore
                const th4 = table.tHead.appendChild(document.createElement("th"));
                th4.innerHTML = "u<sub>xL</sub> &nbsp;[mm]";
                th4.title = msg("lokale Verschiebung in Stabrichtung, positiv in lokaler x-Richtung")
                th4.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th4);
                // @ts-ignore
                const th5 = table.tHead.appendChild(document.createElement("th"));
                th5.innerHTML = "w<sub>zL</sub>&nbsp;[mm]";
                th5.title = msg("lokale Verschiebung senkrecht zur Stabrichtung, positiv in lokaler z-Richtung")
                th5.setAttribute("class", "table_cell_center_kombi");
                row.appendChild(th5);
                if (System === 0) {
                    // @ts-ignore
                    const th6 = table.tHead.appendChild(document.createElement("th"));
                    th6.innerHTML = "&beta; &nbsp;[mrad]";
                    th6.title = msg("Rotation der Querschnittsebene, positiv im Uhrzeigersinn, bei schubstarr: ß = w'")
                    th6.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th6);

                    if (nelem_Balken_Bettung > 0) {
                        // @ts-ignore
                        const th7 = table.tHead.appendChild(document.createElement("th"));
                        th7.innerHTML = "press [" + einheit_kraft + "/m]";
                        th7.title = msg("Bodenpressung")
                        th7.setAttribute("class", "table_cell_center_kombi");
                        row.appendChild(th7);
                    }
                }

                spalte_extremwert(table, row, "table_cell_center_kombi")

                const zeilen = sg_zeilen(el[ielem], iKomb - 1 + nlastfaelle, ausgabe_gleichgewichtSG, false)

                for (const z of zeilen) {

                    let newRow = table.insertRow(-1);
                    let newCell, newText
                    newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                    newText = document.createTextNode(z.neu ? myFormat(z.x, 3, 3) : myFormat(z.x, 2, 2));  // eingefügte Extremstelle genauer
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_center_kombi");

                    if (System === 0) {
                        let n = 6;
                        if (nelem_Balken_Bettung > 0) n++;

                        for (j = 1; j <= n; j++) {
                            newCell = newRow.insertCell(j);
                            if (j === 1) newText = document.createTextNode(myFormat(z.N * faktor_einheit_kraft, 2, 2));
                            else if (j === 2) newText = document.createTextNode(myFormat(z.V * faktor_einheit_kraft, 2, 2));
                            else if (j === 3) newText = document.createTextNode(myFormat(z.M * faktor_einheit_kraft, 2, 2));
                            else if (j === 4) newText = document.createTextNode(myFormat(z.u * 1000., 3, 3));
                            else if (j === 5) newText = document.createTextNode(myFormat(z.w * 1000., 3, 3));
                            else if (j === 6) newText = document.createTextNode(myFormat(z.phi * 1000., 3, 3));
                            else if (j === 7) newText = document.createTextNode(myFormat(z.press * faktor_einheit_kraft, 3, 3));

                            newCell.appendChild(newText);
                            newCell.setAttribute("class", "table_cell_right");
                            if (ist_extrem(z, j)) newCell.style.fontWeight = 'bold'
                        }

                        zelle_extremwert(newRow, n + 1, marken_text(z))
                    }
                    else {
                        newCell = newRow.insertCell(1);
                        newText = document.createTextNode(myFormat(z.N * faktor_einheit_kraft, 2, 2));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");

                        newCell = newRow.insertCell(2);
                        newText = document.createTextNode(myFormat(z.u * 1000., 3, 3));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");

                        newCell = newRow.insertCell(3);
                        newText = document.createTextNode(myFormat(z.w * 1000., 3, 3));
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_right");
                    }
                }
            }
        }

        // Schichtenstab: Spannungen je Schicht und Lage
        ausgabe_schichtspannungen(newDiv, iKomb - 1 + nlastfaelle, ausgabe_gleichgewichtSG, false)

        // Koppelfedern

        if (nelem_koppelfedern > 0) {
            let str_Vz = "F<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
            let str_Vz_title = msg("Kraft Fz, Zug positiv")

            tag = document.createElement("p"); // <p></p>
            text = document.createTextNode("xxx");
            tag.appendChild(text);
            if (THIIO_flag === 0) {
                tag.innerHTML = "<b>" + msg("Koppelfedern-Schnittgrößen und lokale Verformungen") + "</b>"
            } else {
                if (ausgabe_gleichgewichtSG) {
                    tag.innerHTML = "<b>" + msg("Stabschnittgrößen und lokale Verformungen") + "</b>"
                    str_Vz = "T<sub>z</sub>&nbsp;[" + einheit_kraft + "]"
                    str_Vz_title = msg("Transversalkraft Tz, positiv in positiver z-Richtung am positiven Schnittufer")
                } else {
                    tag.innerHTML = "<b>" + msg("Nachweisschnittgrößen und lokale Verformungen") + "</b>"
                    tag.title = msg("Nachweisschnittgrößen berücksichtigen die Rotation des Querschnitts und sind für die Bemessung zu verwenden")
                    str_Vz_title = msg("Querkraft Vz, positiv in positiver z(φ)-Richtung am positiven Schnittufer")
                }
            }
            newDiv?.appendChild(tag);

            let ielem = 0

            for (let iel = 0; iel < nelem_koppelfedern; iel++) {

                ielem = iel + nelem_Balken

                if (el[ielem].isActive) {

                    tag = document.createElement("p"); // <p></p>
                    text = document.createTextNode("xxx");
                    tag.appendChild(text);
                    tag.innerHTML = "<b>Koppelfeder " + (+iel + 1) + "</b>"

                    newDiv?.appendChild(tag);

                    const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
                    table.setAttribute("id", "id_table_schnittgroessen_kombi");
                    table.setAttribute("class", "output_table");

                    table.style.border = 'none';
                    newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

                    const thead = table.createTHead();
                    const row = thead.insertRow();


                    const th0 = table!.tHead!.appendChild(document.createElement("th"));
                    th0.innerHTML = "x &nbsp;[m]";
                    th0.title = msg("Stelle x")
                    th0.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th0);

                    // @ts-ignore
                    const th1 = table.tHead.appendChild(document.createElement("th"));
                    th1.innerHTML = "F<sub>x</sub>&nbsp;[" + einheit_kraft + "]";
                    th1.title = msg("Kraft Fx, Zug positiv")
                    th1.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th1);

                    if (System === 0) {
                        // @ts-ignore
                        const th2 = table.tHead.appendChild(document.createElement("th"));
                        th2.innerHTML = str_Vz;
                        th2.title = str_Vz_title
                        th2.setAttribute("class", "table_cell_center_kombi");
                        row.appendChild(th2);
                        // @ts-ignore
                        const th3 = table.tHead.appendChild(document.createElement("th"));
                        th3.innerHTML = "M<sub>y</sub>&nbsp;[" + einheit_kraft + "m]";
                        th3.title = msg("Biegemoment, positiv im Uhrzeigersinn am negativen Schnittufer")
                        th3.setAttribute("class", "table_cell_center_kombi");
                        row.appendChild(th3);
                    }

                    // @ts-ignore
                    const th4 = table.tHead.appendChild(document.createElement("th"));
                    th4.innerHTML = "&Delta;u<sub>xL</sub> &nbsp;[mm]";
                    th4.title = msg("lokale Verschiebung in Stabrichtung, positiv in lokaler x-Richtung")
                    th4.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th4);
                    // @ts-ignore
                    const th5 = table.tHead.appendChild(document.createElement("th"));
                    th5.innerHTML = "&Delta;w<sub>zL</sub>&nbsp;[mm]";
                    th5.title = msg("lokale Verschiebung senkrecht zur Stabrichtung, positiv in lokaler z-Richtung")
                    th5.setAttribute("class", "table_cell_center_kombi");
                    row.appendChild(th5);
                    if (System === 0) {
                        // @ts-ignore
                        const th6 = table.tHead.appendChild(document.createElement("th"));
                        th6.innerHTML = "&Delta;&phi; &nbsp;[mrad]";
                        th6.title = msg("Rotation der Querschnittsebene, positiv im Uhrzeigersinn, bei schubstarr: ß = w'")
                        th6.setAttribute("class", "table_cell_center_kombi");
                        row.appendChild(th6);
                    }

                    const nelTeilungen = el[ielem].nTeilungen
                    let sg_M: number[] = new Array(nelTeilungen)
                    let sg_V: number[] = new Array(nelTeilungen)
                    let sg_N: number[] = new Array(nelTeilungen)

                    let uL: number[] = new Array(nelTeilungen)   // L = Verformung lokal
                    let wL: number[] = new Array(nelTeilungen)
                    let phiL: number[] = new Array(nelTeilungen)

                    const lf_index = iKomb - 1 + nlastfaelle;
                    el[ielem].get_elementSchnittgroesse_Moment(sg_M, lf_index);
                    el[ielem].get_elementSchnittgroesse_Querkraft(sg_V, lf_index, ausgabe_gleichgewichtSG);
                    el[ielem].get_elementSchnittgroesse_Normalkraft(sg_N, lf_index, ausgabe_gleichgewichtSG);
                    el[ielem].get_elementSchnittgroesse_u_w_phi(uL, wL, phiL, lf_index);

                    for (i = 0; i < 1; i++) {

                        let newRow = table.insertRow(-1);
                        let newCell, newText
                        newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                        newText = document.createTextNode(myFormat(el[ielem].x_[i], 2, 2));  // Append a text node to the cell
                        newCell.appendChild(newText);
                        newCell.setAttribute("class", "table_cell_center_kombi");


                        let n = 6;
                        for (j = 1; j <= n; j++) {
                            newCell = newRow.insertCell(j);
                            if (j === 1) newText = document.createTextNode(myFormat(sg_N[i] * faktor_einheit_kraft, 2, 2));
                            else if (j === 2) newText = document.createTextNode(myFormat(sg_V[i] * faktor_einheit_kraft, 2, 2));
                            else if (j === 3) newText = document.createTextNode(myFormat(sg_M[i] * faktor_einheit_kraft, 2, 2));
                            else if (j === 4) newText = document.createTextNode(myFormat((uL[i + 1] - uL[i]) * 1000., 3, 3));
                            else if (j === 5) newText = document.createTextNode(myFormat((wL[i + 1] - wL[i]) * 1000., 3, 3));
                            else if (j === 6) newText = document.createTextNode(myFormat((phiL[i + 1] - phiL[i]) * 1000., 3, 3));

                            newCell.appendChild(newText);
                            newCell.setAttribute("class", "table_cell_right");
                        }

                    }
                }
            }
        }



    }
}

//--------------------------------------------------------------------------------------------
//------------------------------- D Y N  A U S G A B E ---------------------------------------
//--------------------------------------------------------------------------------------------

//---------------------------------------------------------------------------------------------------------------
export function keine_masse_text(): string {
    //-----------------------------------------------------------------------------------------------------------
    // Meldung für Protokoll, Dialog, Ergebnis-Tab und PDF
    return msg('Das System hat an den freien Knoten keine Masse, deshalb gibt es keine Eigenwerte und Eigenformen. Masse entsteht aus der Wichte der Querschnitte, aus Knotenmassen und aus Lastfällen mit Eintrag in der Spalte „Masse“.')
}

//---------------------------------------------------------------------------------------------------------------
export function zu_viele_eigenformen_text(): string {
    //-----------------------------------------------------------------------------------------------------------
    return msg(str`Hinweis: ${dyn_neigv_verlangt} Eigenwerte verlangt, das System hat aber nur ${dyn_neigv} Freiheitsgrade mit Masse. Gerechnet und ausgegeben: ${dyn_neigv}. Mehr Eigenwerte gibt es erst, wenn du die Stäbe feiner teilst oder weitere Massen eingibst.`)
}

//---------------------------------------------------------------------------------------------------------------
export function dyn_ausgabe(newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------

    let i: number

    newDiv = prot_eingabe(1, newDiv)!;

    let tag = document.createElement("p");
    let text = document.createTextNode("Ergebnisse");
    tag.appendChild(text);
    tag.innerHTML = "<b>" + msg('Ergebnisse') + "</b>"
    newDiv?.appendChild(tag);


    tag = document.createElement("p");
    text = document.createTextNode("Eigenwerte");
    tag.appendChild(text);
    tag.innerHTML = "<b>" + msg('Eigenwerte') + "</b>"
    newDiv?.appendChild(tag);

    if (dyn_keine_masse) {
        tag = document.createElement("p");
        tag.textContent = keine_masse_text()
        newDiv?.appendChild(tag);
        ausgabe_zeitverlauf(newDiv)
        return
    }


    const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
    table.setAttribute("id", "id_table_eigenwerte");
    table.setAttribute("class", "output_table");

    table.style.border = 'none';
    newDiv?.appendChild(table);  //appendChild() insert it in the document (table --> myTableDiv)

    const thead = table.createTHead();
    const row = thead.insertRow();

    // @ts-ignore
    const th = table.tHead.appendChild(document.createElement("th"));
    th.innerHTML = "No";
    th.title = msg("Nummer des Eigenwertes")
    th.setAttribute("class", "table_cell_center");
    row.appendChild(th);

    // @ts-ignore
    const th0 = table.tHead.appendChild(document.createElement("th"));
    th0.innerHTML = msg('Frequenz') + " [Hz]";
    th0.title = msg("Frequenz in Schwingungen pro Sekunde")
    th0.setAttribute("class", "table_cell_center");
    row.appendChild(th0);

    // @ts-ignore
    const th1 = table.tHead.appendChild(document.createElement("th"));
    th1.innerHTML = msg('Periode') + " [s]";
    th1.title = msg("Periode T in Sekunden")
    th1.setAttribute("class", "table_cell_center");
    row.appendChild(th1);



    // Stufe 5c: generalisierte Masse, Beteiligungsfaktoren und effektive modale Massen in x und z
    const mb = modal_bericht()
    if (mb) {
        for (const [text, title] of mb.kopf) {
            // @ts-ignore
            const th = table.tHead.appendChild(document.createElement("th"));
            th.innerHTML = text;
            th.title = title
            th.setAttribute("class", "table_cell_center");
            row.appendChild(th);
        }
    }

    for (i = 0; i < dyn_neigv; i++) {

        let newRow = table.insertRow(-1);
        let newCell, newText
        newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

        newText = document.createTextNode(String(+i + 1));  // Append a text node to the cell
        newCell.appendChild(newText);
        newCell.setAttribute("class", "table_cell_center");

        newCell = newRow.insertCell(1);
        newText = document.createTextNode(myFormat(dyn_omega[i] / 2 / Math.PI, 2, 2));
        newCell.appendChild(newText);
        newCell.setAttribute("class", "table_cell_mitte");

        newCell = newRow.insertCell(2);
        newText = document.createTextNode(myFormat(2 * Math.PI / dyn_omega[i], 2, 2));
        newCell.appendChild(newText);
        newCell.setAttribute("class", "table_cell_mitte");

        if (mb) {
            for (const w of mb.zeilen[i]) {
                newCell = newRow.insertCell(-1);
                newCell.appendChild(document.createTextNode(w));
                newCell.setAttribute("class", "table_cell_right");
            }
        }
    }

    if (dyn_N_name !== '') {
        tag = document.createElement("p");
        tag.innerHTML = dyn_N_text()
        newDiv?.appendChild(tag);
    }

    if (mb) {
        for (const t of mb.texte) {
            const p = document.createElement("p");
            p.innerHTML = t
            newDiv?.appendChild(p);
        }
    }


    //   Eigenformen
    {
        for (let ieigv = 0; ieigv < dyn_neigv; ieigv++) {


            tag = document.createElement("p"); // <p></p>
            text = document.createTextNode("xxx");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg('Eigenform') + " " + (+ieigv + 1) + "</b>"

            newDiv?.appendChild(tag);

            const table = document.createElement("TABLE") as HTMLTableElement;   //TABLE??
            table.setAttribute("id", "id_table_eigenformen");
            table.setAttribute("class", "output_table");
            table.style.border = 'none';
            newDiv?.appendChild(table);

            const thead = table.createTHead();
            const row = thead.insertRow();

            // @ts-ignore
            const th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = "Node No";
            th0.title = msg("Knotennummer")
            th0.setAttribute("class", "table_cell_center");
            row.appendChild(th0);
            // @ts-ignore
            const th1 = table.tHead.appendChild(document.createElement("th"));
            th1.innerHTML = "ψ<sub>u</sub>";
            th1.title = msg("Verschiebung ψu, positiv in positiver x-Richtung")
            th1.setAttribute("class", "table_cell_center");
            row.appendChild(th1);
            // @ts-ignore
            const th2 = table.tHead.appendChild(document.createElement("th"));
            th2.innerHTML = "ψ<sub>w</sub>";
            th2.title = msg("Verschiebung ψw, positiv in positiver z-Richtung")
            th2.setAttribute("class", "table_cell_center");
            row.appendChild(th2);
            if (System === 0) {
                // @ts-ignore
                const th3 = table.tHead.appendChild(document.createElement("th"));
                th3.innerHTML = "ψ<sub>φ</sub>";
                th3.title = msg("Verdrehung φ, positiv im Gegenuhrzeigersinn")
                th3.setAttribute("class", "table_cell_center");
                row.appendChild(th3);
            }

            for (i = 0; i < nnodes; i++) {

                let newRow = table.insertRow(-1);
                let newCell, newText
                newCell = newRow.insertCell(0);  // Insert a cell in the row at index 0

                newText = document.createTextNode(String(i + 1));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_center");

                newCell = newRow.insertCell(1);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(eigenform_print._(i, 0, ieigv), 3, 3));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                newCell = newRow.insertCell(2);  // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(eigenform_print._(i, 1, ieigv), 3, 3));  // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                if (System === 0) {
                    newCell = newRow.insertCell(3);  // Insert a cell in the row at index 1
                    newText = document.createTextNode(myFormat(eigenform_print._(i, 2, ieigv), 3, 3));  // Append a text node to the cell
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_right");
                }
            }
        }
    }


    ausgabe_zeitverlauf(newDiv)
}

//-----------------------------------------------------------------------------------------------------------
export function dyn_N_text(): string {
    //-------------------------------------------------------------------------------------------------------
    // Eigenwerte mit K − K_G: Zustand, aus dem die Normalkraft stammt
    let zusatz = msg('nur Druck')
    if (dyn_N_rubin) zusatz += ', ' + msg('beim Rubin-Stab auch Zug')
    return msg('Eigenwerte mit K − K_G, Normalkraft aus') + ' ' + dyn_N_name + ' (' + zusatz + ')'
}

//-----------------------------------------------------------------------------------------------------------
export function modal_bericht(): { kopf: [string, string][], zeilen: string[][], texte: string[] } | null {
    //-------------------------------------------------------------------------------------------------------
    // Stufe 5c: Spalten zur Eigenwerttabelle (generalisierte Masse, Beteiligungsfaktoren, effektive modale Massen)
    // und Text darunter, für Ergebnis-Tab und PDF
    const md = dyn_modal
    if (!md) return null
    const kopf: [string, string][] = [
        ["m<sub>n</sub>", msg("generalisierte Masse m = φᵀ M φ (hängt von der Normierung der Eigenform ab)")],
        ["Γ<sub>x</sub>", msg("Beteiligungsfaktor Γ = φᵀ M r / m für Bodenbewegung in x")],
        ["Γ<sub>z</sub>", msg("Beteiligungsfaktor Γ = φᵀ M r / m für Bodenbewegung in z")],
        ["M*<sub>x</sub><br>[%]", msg("effektive modale Masse (φᵀ M r)² / m in x, in % der Gesamtmasse")],
        ["M*<sub>z</sub><br>[%]", msg("effektive modale Masse (φᵀ M r)² / m in z, in % der Gesamtmasse")],
        ["ΣM*<sub>x</sub><br>[%]", msg("Summe der effektiven modalen Massen in x bis zu dieser Eigenform")],
        ["ΣM*<sub>z</sub><br>[%]", msg("Summe der effektiven modalen Massen in z bis zu dieser Eigenform")]]
    const zeilen: string[][] = []
    let sum_x = 0.0, sum_z = 0.0
    const Lmax = Math.max(...md.Lx.map(Math.abs), ...md.Lz.map(Math.abs))
    for (let i = 0; i < dyn_neigv; i++) {
        const proz = (L: number, M: number) => (M > 0 ? L * L / md.m[i] / M * 100.0 : 0.0)
        sum_x += proz(md.Lx[i], md.Mtot_x)
        sum_z += proz(md.Lz[i], md.Mtot_z)
        const G = (L: number) => myFormat(Math.abs(L) <= 1e-9 * Lmax ? 0.0 : L / md.m[i], 3, 4)
        zeilen.push([myFormat(md.m[i], 3, 4, 0), G(md.Lx[i]), G(md.Lz[i]),
            myFormat(proz(md.Lx[i], md.Mtot_x), 2, 2), myFormat(proz(md.Lz[i], md.Mtot_z), 2, 2), myFormat(sum_x, 2, 2), myFormat(sum_z, 2, 2)])
    }
    const texte = [msg('Gesamtmasse') + ' M<sub>x</sub> = ' + myFormat(md.Mtot_x, 3, 3) + ' t, M<sub>z</sub> = ' + myFormat(md.Mtot_z, 3, 3) + ' t ('
        + msg('mit allen Eigenformen erreichbar') + ' ' + myFormat(md.Mall_x, 3, 3) + ' t / ' + myFormat(md.Mall_z, 3, 3) + ' t); '
        + msg('Normierung') + ': ' + (zeitverlauf.normierung === 'max' ? msg('größte Verschiebung = 1') : msg('generalisierte Masse m = 1'))]
    if (dyn_neigv < dyn_neigv_verlangt) texte.push(zu_viele_eigenformen_text())
    // erreichbar < 90 %: ein Teil der Stabmasse geht an den Lagern unmittelbar mit dem Boden, mehr Eigenformen helfen nicht
    const zu_grob = (Mall: number, Mtot: number) => Mtot > 0 && Mall < 0.9 * Mtot
    if (zv_erg && ((zu_grob(md.Mall_x, md.Mtot_x) && zv_erg.agx) || (zu_grob(md.Mall_z, md.Mtot_z) && zv_erg.agz))) {
        texte.push(msg('Hinweis: auch mit allen Eigenformen sind in Bebenrichtung weniger als 90 % der Gesamtmasse erreichbar, ein Teil der Stabmasse geht an den Lagern unmittelbar mit dem Boden; Stäbe feiner teilen.'))
    } else if (zv_erg && ((md.Mtot_x > 0 && sum_x < 90.0 && zv_erg.agx) || (md.Mtot_z > 0 && sum_z < 90.0 && zv_erg.agz))) {
        texte.push(msg('Hinweis: die Summe der effektiven modalen Massen in Bebenrichtung ist kleiner als 90 %, eventuell mehr Eigenformen berücksichtigen.'))
    }
    return { kopf, zeilen, texte }
}

//-----------------------------------------------------------------------------------------------------------
function zeitfunktion_text(f: TZeitfunktion, einheit: string): string {
    //-------------------------------------------------------------------------------------------------------
    const a = myFormat(f.amplitude, 0, 4) + (einheit ? ' ' + einheit : '')
    switch (f.form) {
        case 'sprung': return msg('Sprung') + ', ' + msg('Amplitude') + ' ' + a
        case 'rechteck': return msg('Rechteckimpuls') + ', ' + msg('Amplitude') + ' ' + a + ', t<sub>d</sub> = ' + myFormat(f.td, 0, 4) + ' s'
        case 'halbsinus': return msg('Halbsinusimpuls') + ', ' + msg('Amplitude') + ' ' + a + ', t<sub>d</sub> = ' + myFormat(f.td, 0, 4) + ' s'
        case 'sinus': return msg('Sinus') + ', ' + msg('Amplitude') + ' ' + a + ', T = ' + myFormat(f.td, 0, 4) + ' s, ' + msg(str`${f.perioden} Perioden`)
        case 'tabelle': {
            const n = f.tabelle.split('\n').filter((z) => z.trim() !== '').length
            return msg('Tabelle') + ' ' + msg(str`mit ${n} Punkten`) + (einheit ? ' [' + einheit + ']' : '')
        }
    }
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_lasten_noetig(): boolean {
    //-------------------------------------------------------------------------------------------------------
    // braucht der Zeitverlauf Lastfälle (Kraftanregung, Ausschwingen aus Lastfall, Ausgangszustand)?
    const z = zeitverlauf
    return zeitverlauf_rechnen() && (z.kraft_lf > 0 || z.anfang_lf > 0 || z.ausgang_art !== 'keiner')
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_eingabe_text(): string[] {
    //-------------------------------------------------------------------------------------------------------
    // Eingabe des Zeitverlaufs als Zeilen (HTML mit <sub>) für das PDF
    const z = zeitverlauf
    if (!zeitverlauf_rechnen()) return []
    const zeilen: string[] = []
    if (zeitintegration) {
        if (z.verfahren === 'newmark') zeilen.push(msg('Verfahren') + ': Newmark, β = ' + myFormat(z.newmark_beta, 0, 4) + ', γ = ' + myFormat(z.newmark_gamma, 0, 4))
        else if (z.verfahren === 'zentral') zeilen.push(msg('Verfahren') + ': ' + msg('zentrale Differenzen (explizit), konzentrierte Massen'))
        else zeilen.push(msg('Verfahren') + ': HHT-α, α = ' + myFormat(z.hht_alpha, 0, 4))
        if (z.dt_ausgabe > 0.0) zeilen.push(msg('Ausgabeschritt') + ' ' + myFormat(z.dt_ausgabe, 0, 6) + ' s')
    }
    let text_dt = 'Δt = ' + myFormat(z.dt, 0, 6) + ' s'
    if (dt_automatisch(z)) text_dt = msg('Δt automatisch')
    let text_tabelle = ''
    if (z.tabellen_voll) text_tabelle = '; ' + msg(str`Tabelle: jeder ${z.tabelle_k}. Zeitschritt`)
    zeilen.push(text_dt + ', ' + msg('Dauer') + ' ' + myFormat(z.dauer, 0, 4) + ' s' + text_tabelle)
    if (z.daempfung === 'einheitlich') zeilen.push(msg('Dämpfung') + ': ξ = ' + myFormat(z.xi, 0, 3) + ' % ' + msg('in allen Eigenformen'))
    else if (z.daempfung === 'liste') zeilen.push(msg('Dämpfung') + ' ' + msg('je Eigenform') + ': ξ = ' + z.xi_liste + ' %')
    else {
        const r = rayleigh_koeffizienten(z)
        let text = msg('Dämpfung') + ' Rayleigh C = αM + βK: α = ' + myFormat(r.alpha, 0, 6) + ' 1/s, β = ' + myFormat(r.beta, 0, 6) + ' s'
        if (z.rayleigh_art === 'frequenzen') {
            text += ' (' + msg('aus') + ' ξ = ' + myFormat(z.rayleigh_xi[0], 0, 3) + ' % ' + msg('bei') + ' ' + myFormat(z.rayleigh_f[0], 0, 4) + ' Hz, ξ = '
                + myFormat(z.rayleigh_xi[1], 0, 3) + ' % ' + msg('bei') + ' ' + myFormat(z.rayleigh_f[1], 0, 4) + ' Hz)'
        }
        zeilen.push(text)
    }
    if (z.boden === 'generator') {
        zeilen.push(msg('Bodenbeschleunigung') + ' a<sub>g' + (z.boden_richtung === 0 ? 'x' : 'z') + '</sub>: ' + zeitfunktion_text(z.boden_f, 'm/s²'))
    } else if (z.boden === 'datei') {
        const a = z.akzelerogramm
        const teile: string[] = []
        const spitze = (w: number[]) => myFormat(w.reduce((m, x) => Math.max(m, Math.abs(x)), 0.0) * z.faktor, 0, 4)
        if (a.ax.length > 0) teile.push('max |a<sub>gx</sub>| = ' + spitze(a.ax) + ' m/s²')
        if (a.az.length > 0) teile.push('max |a<sub>gz</sub>| = ' + spitze(a.az) + ' m/s²')
        if (a.ux.length > 0) teile.push(msg('mit') + ' u<sub>gx</sub>')
        if (a.uz.length > 0) teile.push(msg('mit') + ' u<sub>gz</sub>')
        const dt = a.t.length > 1 ? ', Δt = ' + myFormat(a.t[1] - a.t[0], 0, 6) + ' s' : ''
        zeilen.push(msg('Bodenbeschleunigung') + ': ' + msg('Aufzeichnung') + ' „' + (a.name || msg('Datei')) + '“' + (a.quelle ? ' (' + a.quelle + ')' : '') + ', ' + msg(str`${a.t.length} Werte`) + dt
            + ', ' + msg('Faktor') + ' ' + myFormat(z.faktor, 0, 4) + (teile.length > 0 ? '; ' + teile.join(', ') + ' (' + msg('mit Faktor') + ')' : ''))
    } else if (z.boden === 'spektrum') {
        for (const text of beben_eingabe_text()) zeilen.push(text)
    }
    if (z.kraft_lf > 0) zeilen.push(msg('Kraftanregung') + ': ' + msg('Lastfall') + ' ' + z.kraft_lf + ' × f(t), f: ' + zeitfunktion_text(z.kraft_f, ''))
    if (z.anfang_lf > 0) zeilen.push(msg('Ausschwingen aus der statischen Verformung von Lastfall') + ' ' + z.anfang_lf
        + (z.anfang_knoten !== '' && z.anfang_wert !== 0 ? ', ' + msg('skaliert auf') + ' ' + ['u', 'w', 'φ'][z.anfang_richtung] + ' ' + msg(str`Knoten ${z.anfang_knoten}`)
            + ' = ' + myFormat(z.anfang_wert, 0, 4) + (z.anfang_richtung === 2 ? ' mrad' : ' mm') : ''))
    else if (z.anfang_knoten !== '' && z.anfang_wert !== 0) zeilen.push(msg('Ausschwingen aus') + ' ' + ['u', 'w', 'φ'][z.anfang_richtung] + ' '
        + msg(str`Knoten ${z.anfang_knoten}`) + ' = ' + myFormat(z.anfang_wert, 0, 4) + (z.anfang_richtung === 2 ? ' mrad' : ' mm') + ' (' + msg('Einheitskraft am Knoten') + ')')
    const mit_stoss = zeitintegration && z.stoss.aktiv
    if (mit_stoss) for (const text of stoss_eingabe_text(z.stoss)) zeilen.push(text)
    if (!mit_stoss && z.boden === 'keine' && z.kraft_lf === 0 && z.anfang_lf === 0 && !(z.anfang_knoten !== '' && z.anfang_wert !== 0)) zeilen.push(msg('keine Anregung'))
    if (z.ausgang_art !== 'keiner') zeilen.push(msg('Ausgangszustand') + ': ' + (z.ausgang_art === 'lastfall' ? msg('Lastfall') : z.ausgang_art === 'bauablauf' ? msg('Bauablauf, Ende der Bauphase') : msg('Kombination')) + ' ' + z.ausgang_nr
        + ' ' + (zv_erg?.statik?.nichtlinear ? msg('(statisch, nichtlinear), überlagert') : msg('(statisch, Th. I. O.), überlagert'))
        + (zv_erg?.statik?.nichtlinear && zv_kette_text() ? '; ' + zv_kette_text() : ''))
    zeilen.push(msg('Kontrollknoten') + ': ' + (z.kontrollknoten !== '' ? msg(str`Knoten ${z.kontrollknoten}`) + ', ' + ['u', 'w', 'φ'][z.kontroll_richtung]
        : msg('Knoten mit der größten Verschiebung')))
    return zeilen
}

//-----------------------------------------------------------------------------------------------------------
function beben_eingabe_text(): string[] {
    //-------------------------------------------------------------------------------------------------------
    // künstliches Beben aus dem Antwortspektrum als Zeilen (HTML)
    const b = zeitverlauf.beben
    const mit_sub = (text: string) => text.replace(/_([A-Za-z0-9]+(?:,[A-Za-z0-9]+)?)/g, '<sub>$1</sub>')
    const zeilen: string[] = []
    zeilen.push(msg('Bodenbeschleunigung') + ': ' + msg('künstliches Beben aus dem elastischen Antwortspektrum (5 % Dämpfung)'))
    zeilen.push(mit_sub(beben_spektrum_text(b)))
    zeilen.push(msg('Startzahl') + ' ' + b.startzahl + ', ' + msg('Anstieg') + ' ' + myFormat(b.t_anstieg, 0, 2) + ' s, ' + msg('Starkbebenphase') + ' '
        + myFormat(b.t_stark, 0, 2) + ' s, ' + msg('Dauer') + ' ' + myFormat(b.dauer, 0, 2) + ' s, ' + msg('Perioden') + ' ' + myFormat(b.T_min, 0, 3) + '–' + myFormat(b.T_max, 0, 3) + ' s')
    if (b.umkehren) zeilen.push(msg('Richtung umgekehrt: Vorzeichen des ganzen Bebens gewechselt'))
    for (const e of beben_befund(b, zeitverlauf.akzelerogramm)) zeilen.push(mit_sub(beben_befund_text(e)))
    zeilen.push(msg('Ein einzelnes Beben reicht für einen Nachweis nicht: mindestens 3 Zeitverläufe (EN 1998-1, 3.2.3.1.2(4)). Das Beben enthält keinen Verhaltensbeiwert q.'))
    return zeilen
}

//-----------------------------------------------------------------------------------------------------------
function stoss_eingabe_text(st: TStosskoerper): string[] {
    //-------------------------------------------------------------------------------------------------------
    // Stoßkörper als Zeilen (HTML) für Ausdruck und Ergebnis
    const zeilen: string[] = []
    zeilen.push(msg('Stoßkörper') + ' „' + st.name + '“: ' + msg('Masse') + ' ' + myFormat(st.masse, 0, 4) + ' t, ' + msg(str`Knoten ${st.knoten}`) + ', '
        + msg('Richtung') + ' ' + myFormat(st.richtung, 0, 2) + '°, ' + msg('Abstand') + ' ' + myFormat(st.abstand, 0, 4) + ' m, v<sub>0</sub> = '
        + myFormat(st.v0, 0, 3) + ' m/s (' + myFormat(st.v0 * 3.6, 0, 1) + ' km/h), ' + (st.gravitation ? msg('mit Gravitation') : msg('ohne Gravitation')))
    const fk = faktor_einheit_kraft
    let text = msg('Kontakt') + ': '
    if (st.kennlinie === 'linear') text += 'k = ' + myFormat(st.k * fk, 0, 2) + ' ' + einheit_kraft + '/m'
    else text += msg('Polygon s [m]; F') + ' [' + einheit_kraft + ']: ' + st.punkte.map((p) => '(' + myFormat(p[0], 0, 4) + '; ' + myFormat(p[1] * fk, 0, 3) + ')').join(' ')
    if (st.entlastung === 'elastisch') text += ', ' + msg('Entlastung elastisch')
    else text += ', ' + msg('Entlastung plastisch mit') + ' k<sub>e</sub> = ' + myFormat(st.ke * fk, 0, 2) + ' ' + einheit_kraft + '/m'
    zeilen.push(text)
    return zeilen
}

//-----------------------------------------------------------------------------------------------------------
function stoss_handrechnung(st: TStosskoerper): string {
    //-------------------------------------------------------------------------------------------------------
    // Kontrolle von Hand: starres Hindernis, Energieerhaltung
    const v = auftreffgeschwindigkeit(st, G_ERDE)
    if (v <= 0.0) return ''
    const w = harter_stoss(st, G_ERDE)
    if (!Number.isFinite(w.s)) return ''
    let text = msg('Zum Vergleich, starres Hindernis') + ': ' + msg('Auftreffgeschwindigkeit') + ' ' + myFormat(v, 3, 3) + ' m/s, F<sub>max</sub> = '
        + myFormat(w.F * faktor_einheit_kraft, 2, 3) + ' ' + einheit_kraft + ', s<sub>max</sub> = ' + myFormat(w.s * 1000.0, 2, 3) + ' mm'
    const e = stosszahl(st)
    if (e !== null) text += ', ' + msg('Stoßzahl') + ' e = ' + myFormat(e, 3, 3)
    if (st.kennlinie === 'linear' && !st.gravitation) text += ' (F<sub>max</sub> = v·√(k·m), DIN EN 1991-1-7, Gl. C.1)'
    return text
}

//-----------------------------------------------------------------------------------------------------------
export function zv_kontroll_text(): string {
    //-------------------------------------------------------------------------------------------------------
    const z = zv_erg
    if (!z || z.kontroll_knoten < 0) return '-'
    return ['u', 'w', 'φ'][z.kontroll_richtung] + ' ' + msg(str`Knoten ${z.kontroll_knoten + 1}`)
}

//-----------------------------------------------------------------------------------------------------------
// F, s, N, H (Hysterese): einer Feder (Stufe 5d); KF, Kw, Kv, KH: Kontaktkraft, Wege, Geschwindigkeit und Kennlinie beim Stoß
export type TZVUnten = 'u' | 'Vx' | 'Vz' | 'F' | 's' | 'N' | 'H' | 'KF' | 'Kw' | 'Kv' | 'KH' | 'E';

interface TZVReihe {
    werte: Float64Array;                 // in Anzeigeeinheit (mm, mrad, kN, m/s²)
    Y: (w: number) => number;
    farbe: string;
    name: string;
    einheit: string;
}

export interface TZVDiagramme {
    svg: string;
    X: (t: number) => number;
    T: (x: number) => number;            // Umkehrung von X (Zeit zu einer SVG-x-Koordinate)
    y_oben: number;                      // senkrechter Bereich des Zeit-Cursors
    y_unten: number;
    sek_pro_px: number;                  // Zeit je SVG-Pixel
    reihen: TZVReihe[];
}

//-----------------------------------------------------------------------------------------------------------
function zv_kraft_name(k: TZVKraft): string {
    //-------------------------------------------------------------------------------------------------------
    // Formelzeichen der dargestellten Kraft für das SVG (tspan = tiefgestellt)
    if (k.art === 'summe_x') return 'ΣP<tspan font-size="9" dy="3">x</tspan>'
    if (k.art === 'summe_z') return 'ΣP<tspan font-size="9" dy="3">z</tspan>'
    if (k.art === 'faktor') return 'f(t)'
    if (k.art === 'stoss') return msg('Kontaktkraft') + ' F'
    const knoten = msg(str`Knoten ${k.knoten + 1}`)
    if (k.richtung === 0) return knoten + ': P<tspan font-size="9" dy="3">x</tspan>'
    if (k.richtung === 1) return knoten + ': P<tspan font-size="9" dy="3">z</tspan>'
    return knoten + ': M'
}

//-----------------------------------------------------------------------------------------------------------
function zv_kraft_einheit(k: TZVKraft): string {
    //-------------------------------------------------------------------------------------------------------
    if (k.art === 'faktor') return '-'
    if (k.art === 'knoten' && k.richtung === 2) return einheit_kraft + 'm'
    return einheit_kraft
}

//-----------------------------------------------------------------------------------------------------------
function achs_pfeil(x: number, y: number, richtung: 'oben' | 'unten' | 'rechts'): string {
    //-------------------------------------------------------------------------------------------------------
    // Pfeilspitze am Ende einer Diagrammachse in positiver Richtung, x, y = Ende der Achse, die Spitze liegt 9 px weiter
    let punkte = ''
    if (richtung === 'oben') punkte = `${x - 3.5},${y} ${x + 3.5},${y} ${x},${y - 9}`
    else if (richtung === 'unten') punkte = `${x - 3.5},${y} ${x + 3.5},${y} ${x},${y + 9}`
    else punkte = `${x},${y - 3.5} ${x},${y + 3.5} ${x + 9},${y}`
    return `<polygon class="achs_pfeil" data-richtung="${richtung}" points="${punkte}" fill="#666"/>`
}

//-----------------------------------------------------------------------------------------------------------
// Bausteine für Diagramme mit Gitter (Tab Ausdruck)
function gitter_rahmen(x0: number, y0: number, x1: number, y1: number): string {
    //-------------------------------------------------------------------------------------------------------
    return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#fbfbfd" stroke="#9a9a9a"/>`
}

//-----------------------------------------------------------------------------------------------------------
function gitter_waagerecht(x0: number, x1: number, y: number, text: string, null_linie: boolean): string {
    //-------------------------------------------------------------------------------------------------------
    return `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" stroke="${null_linie ? '#707070' : '#dedee4'}"/>`
        + `<text x="${x0 - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#444">${text}</text>`
}

//-----------------------------------------------------------------------------------------------------------
function gitter_senkrecht(x: number, y0: number, y1: number, text: string, null_linie: boolean): string {
    //-------------------------------------------------------------------------------------------------------
    let s = `<line x1="${x.toFixed(1)}" y1="${y0}" x2="${x.toFixed(1)}" y2="${y1}" stroke="${null_linie ? '#707070' : '#dedee4'}"/>`
    if (text !== '') s += `<text x="${x.toFixed(1)}" y="${y1 + 16}" text-anchor="middle" font-size="12" fill="#444">${text}</text>`
    return s
}

//-----------------------------------------------------------------------------------------------------------
function achstitel_links(text: string, y: number): string {
    //-------------------------------------------------------------------------------------------------------
    return `<text transform="translate(14 ${y.toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="13" fill="#222">${text}</text>`
}

//-----------------------------------------------------------------------------------------------------------
interface TZVLinie {
    werte: Float64Array;                 // in Anzeigeeinheit
    farbe: string;
    name: string;
    einheit: string;
    spitze?: { t: number, w: number };   // Größtwert aus allen Rechenschritten, liegt meist zwischen zwei gespeicherten
}

//-----------------------------------------------------------------------------------------------------------
function kontaktkraft_spitze(): { t: number, w: number } | undefined {
    //-------------------------------------------------------------------------------------------------------
    const st = zv_erg?.stoss
    if (!st || !(st.werte.F_max > 0.0)) return undefined
    return { t: st.werte.t_F_max, w: st.werte.F_max * faktor_einheit_kraft }
}

//-----------------------------------------------------------------------------------------------------------
function zv_obere_tafeln(unten: TZVUnten): TZVLinie[][] {
    //-------------------------------------------------------------------------------------------------------
    // Diagramme über dem gewählten: aufgebrachte Last (Auswahl im Dialog Zeitverlauf) und Bodenbeschleunigung.
    // Die Kontaktkraft steht nicht doppelt da, wenn sie schon unten gewählt ist.
    const tafeln: TZVLinie[][] = []
    const z = zv_erg
    if (!z || unten === 'E') return tafeln
    if (z.kraft && !(z.kraft.art === 'stoss' && unten === 'KF')) {
        let faktor = faktor_einheit_kraft
        if (z.kraft.art === 'faktor') faktor = 1.0
        const werte = new Float64Array(z.kraft.werte.length)
        for (let i = 0; i < werte.length; i++) werte[i] = z.kraft.werte[i] * faktor
        tafeln.push([{ werte: werte, farbe: '#00808a', name: zv_kraft_name(z.kraft), einheit: zv_kraft_einheit(z.kraft), spitze: z.kraft.art === 'stoss' ? kontaktkraft_spitze() : undefined }])
    }
    const boden: TZVLinie[] = []
    if (z.agx) boden.push({ werte: z.agx, farbe: '#7a4fb0', name: 'a<tspan font-size="9" dy="3">gx</tspan>', einheit: 'm/s²' })
    if (z.agz) boden.push({ werte: z.agz, farbe: z.agx ? '#c07a00' : '#7a4fb0', name: 'a<tspan font-size="9" dy="3">gz</tspan>', einheit: 'm/s²' })
    if (boden.length > 0) tafeln.push(boden)
    return tafeln
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_hoehe(B: number, unten: TZVUnten): number {
    //-------------------------------------------------------------------------------------------------------
    // Höhe des Bildes zur Breite B, je nach Anzahl der Diagramme übereinander
    const n = zv_obere_tafeln(unten).length
    let h = 270
    if (n === 1) h = 330
    else if (n >= 2) h = 410
    return Math.round(B * h / 420)
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_diagramme(B: number, H: number, svg_attribute: string, unten: TZVUnten = 'u', feder = 0, gitter = false): TZVDiagramme {
    //-------------------------------------------------------------------------------------------------------
    // Zeitverlauf (Stufe 5c) über gemeinsamer Zeitachse: oben schmal die aufgebrachte Last und die Bodenbeschleunigung
    // (jeweils falls vorhanden, zv_obere_tafeln),
    // unten die Verschiebung des Kontrollknotens relativ zum Boden (blau), mit Bodenverschiebung aus der
    // Aufzeichnung auch u_g (grau) und absolut u + u_g (rot); wahlweise unten die Summe der Lagerkräfte.
    // Pfeile an den Achsen zeigen die positive Richtung; Wege nach unten (w) sind wie im System nach unten positiv.
    // Die Linien haben je Pixelspalte höchstens Minimum und Maximum (Spitzen bleiben erhalten).
    // gitter = true (Tab Ausdruck): Rahmen, Gitter mit runden Zahlen, Achsentitel, Legende mit Linienmustern
    const z = zv_erg
    const leer: TZVDiagramme = { svg: '', X: (t) => t, T: (x) => x, y_oben: 0, y_unten: 0, sek_pro_px: 0, reihen: [] }
    if (!z) return leer
    const nt = z.t.length
    const tend = z.t[nt - 1] || 1.0
    const fk = faktor_einheit_kraft

    // Reihen der beiden Diagramme
    const skaliert = (w: Float64Array, f: number) => { const r = new Float64Array(w.length); for (let i = 0; i < w.length; i++) r[i] = w[i] * f; return r }
    const tafeln = zv_obere_tafeln(unten)
    const untere: TZVLinie[] = []
    let nach_unten = false                // positive Werte des unteren Diagramms nach unten
    if (unten === 'u') {
        nach_unten = z.kontroll_richtung === 1
        const e = z.kontroll_richtung === 2 ? 'mrad' : 'mm'
        const r = ['u', 'w', 'φ'][z.kontroll_richtung]
        untere.push({ werte: skaliert(z.u_k, 1000.0), farbe: '#1f5fbf', name: r, einheit: e })
        if (z.ug_k) {
            const ug = skaliert(z.ug_k, 1000.0)
            const abs = new Float64Array(nt)
            for (let i = 0; i < nt; i++) abs[i] = untere[0].werte[i] + ug[i]
            untere.push({ werte: ug, farbe: '#909090', name: r + '<tspan font-size="9" dy="3">g</tspan>', einheit: e })
            untere.push({ werte: abs, farbe: '#d02020', name: r + ' + ' + r + '<tspan font-size="9" dy="3">g</tspan>', einheit: e })
        }
    } else if (unten === 'Vx' || unten === 'Vz') {
        untere.push({ werte: skaliert(unten === 'Vx' ? z.Vx : z.Vz, fk), farbe: '#1f5fbf', name: unten === 'Vx' ? 'ΣA<tspan font-size="9" dy="3">x</tspan>' : 'ΣA<tspan font-size="9" dy="3">z</tspan>', einheit: einheit_kraft })
    } else if (unten === 'KF' || unten === 'Kw' || unten === 'Kv') {
        const st = z.stoss
        if (!st) return leer
        if (unten === 'KF') untere.push({ werte: skaliert(st.werte.F, fk), farbe: '#1f5fbf', name: msg('Kontaktkraft') + ' F', einheit: einheit_kraft, spitze: kontaktkraft_spitze() })
        else if (unten === 'Kv') untere.push({ werte: st.werte.v, farbe: '#1f5fbf', name: 'v ' + st.eingabe.name, einheit: 'm/s' })
        else {
            // Weg des Körpers ab der Stelle, an der er den Knoten in seiner Ausgangslage berührt
            nach_unten = st.n[1] > 0.7
            const y = new Float64Array(nt)
            for (let i = 0; i < nt; i++) y[i] = (st.werte.y[i] - st.eingabe.abstand) * 1000.0
            untere.push({ werte: y, farbe: '#1f5fbf', name: st.eingabe.name, einheit: 'mm' })
            untere.push({ werte: skaliert(st.u_n, 1000.0), farbe: '#d02020', name: msg(str`Knoten ${st.knoten + 1}`), einheit: 'mm' })
        }
    } else if (unten === 'E') {
        // Größen wie in der Tabelle Energiebilanz
        const en = z.energie
        if (!en) return leer
        const tief = (t: string) => `<tspan font-size="9" dy="3">${t}</tspan>`
        const e = einheit_kraft + 'm'
        const zufuhr = new Float64Array(nt)
        for (let i = 0; i < nt; i++) zufuhr[i] = (en.E0 + en.W[i]) * fk
        untere.push({ werte: zufuhr, farbe: '#404040', name: 'E' + tief('0') + '<tspan dy="-3"> + W</tspan>', einheit: e })
        untere.push({ werte: skaliert(en.kin, fk), farbe: '#1f5fbf', name: 'E' + tief('kin'), einheit: e })
        untere.push({ werte: skaliert(en.el, fk), farbe: '#2e8b57', name: 'E' + tief('el'), einheit: e })
        untere.push({ werte: skaliert(en.daempfung, fk), farbe: '#c07a00', name: 'E' + tief('D'), einheit: e })
        if (en.federn) untere.push({ werte: skaliert(en.federn, fk), farbe: '#d02020', name: 'E' + tief('hyst'), einheit: e })
    } else {
        // Federgröße über t (Kennliniensinn); bei M-N-Interaktion zur Kraft die wirksamen Fließgrenzen
        const fe = z.federn[Math.min(feder, z.federn.length - 1)]
        if (!fe) return leer
        const m = fe.art === 'M'
        if (unten === 's') untere.push({ werte: skaliert(fe.s, 1000.0), farbe: '#1f5fbf', name: 's ' + fe.name, einheit: m ? 'mrad' : 'mm' })
        else if (unten === 'N' && fe.N) untere.push({ werte: skaliert(fe.N, fk), farbe: '#1f5fbf', name: 'N ' + fe.name, einheit: einheit_kraft })
        else {
            untere.push({ werte: skaliert(fe.F, fk), farbe: '#1f5fbf', name: 'F ' + fe.name, einheit: m ? einheit_kraft + 'm' : einheit_kraft })
            if (fe.Fy) {
                untere.push({ werte: skaliert(fe.Fy.plus, fk), farbe: '#909090', name: 'F<tspan font-size="9" dy="3">y+</tspan>', einheit: untere[0].einheit })
                untere.push({ werte: skaliert(fe.Fy.minus, fk), farbe: '#909090', name: 'F<tspan font-size="9" dy="3">y-</tspan>', einheit: untere[0].einheit })
            }
        }
    }

    const bereich = (reihen: TZVLinie[]) => {
        let lo = 0.0, hi = 0.0
        for (const r of reihen) if (r.spitze) hi = Math.max(hi, r.spitze.w)
        for (const r of reihen) for (let i = 0; i < r.werte.length; i++) { if (r.werte[i] < lo) lo = r.werte[i]; if (r.werte[i] > hi) hi = r.werte[i] }
        return [lo, hi]
    }
    // statischer Anteil des Ausgangszustands am Kontrollknoten als gestrichelte Waagerechte
    const u_stat = (unten === 'u' && z.statik) ? z.statik.knoten[z.kontroll_knoten][z.kontroll_richtung] * 1000.0 : null
    let [lo_u, hi_u] = bereich(untere)
    if (u_stat !== null) { lo_u = Math.min(lo_u, u_stat); hi_u = Math.max(hi_u, u_stat) }
    const bereiche = tafeln.map((tafel) => bereich(tafel))
    let kopf = 20                         // Platz für die Beschriftung über einem Diagramm
    let ru = 36
    if (gitter) {
        kopf = 30
        ru = 42
    }
    const netto = H - ru - kopf * (1 + tafeln.length)
    let anteil = 0.3                      // Höhe eines oberen Diagramms
    if (tafeln.length > 1) anteil = 0.25
    const h_a = Math.max(40, Math.round(anteil * netto))
    const y0_u = kopf + tafeln.length * (h_a + kopf), y1_u = H - ru
    // Achsteilung mit runden Zahlen, dabei die Bereiche auf ganze Teilstriche erweitern
    const teilungen: TAchsteilung[] = []
    let teilung_u: TAchsteilung | null = null
    if (gitter) {
        for (const b of bereiche) {
            const teilung = achsteilung(b[0], b[1], Math.max(2, Math.floor(h_a / 28)))
            b[0] = teilung.lo
            b[1] = teilung.hi
            teilungen.push(teilung)
        }
        teilung_u = achsteilung(lo_u, hi_u, Math.max(2, Math.floor((y1_u - y0_u) / 32)))
        lo_u = teilung_u.lo
        hi_u = teilung_u.hi
    }
    // linker Rand so breit wie die längste Achsbeschriftung (Schrift 12 px, etwa 7 px je Zeichen)
    const laenge = Math.max(...[lo_u, hi_u, ...bereiche.flat()].map((w) => myFormat(w, 2, 3).length))
    let rl = Math.max(50, 12 + 7 * laenge)
    const rr = 15
    if (gitter) {
        let zeichen = 1
        for (const teilung of [...teilungen, teilung_u!]) {
            for (const w of teilung.werte) zeichen = Math.max(zeichen, teilung.text(w).length)
        }
        rl = 34 + 7 * zeichen
    }
    const breite = B - rl - rr
    const X = (t: number) => rl + t / tend * breite
    const T = (x: number) => Math.min(Math.max((x - rl) / breite, 0.0), 1.0) * tend
    const Yf = (lo: number, hi: number, y0: number, y1: number) => {
        const d = (hi - lo) || 1.0
        return (w: number) => y1 - (w - lo) / d * (y1 - y0)
    }
    let Y_u = Yf(lo_u, hi_u, y0_u, y1_u)
    if (nach_unten) Y_u = Yf(lo_u, hi_u, y1_u, y0_u)

    const linie = (reihe: TZVLinie, Y: (w: number) => number) => {
        const pts: string[] = []
        let w: ArrayLike<number> = reihe.werte
        let t: ArrayLike<number> = z.t
        if (reihe.spitze) {
            // Größtwert zwischen den gespeicherten Zeitpunkten als zusätzlichen Punkt einfügen
            const t_neu = Array.from(z.t), w_neu = Array.from(reihe.werte)
            let k = 0
            while (k < nt && t_neu[k] <= reihe.spitze.t) k++
            t_neu.splice(k, 0, reihe.spitze.t)
            w_neu.splice(k, 0, reihe.spitze.w)
            t = t_neu
            w = w_neu
        }
        const n = w.length
        if (n <= 4 * breite) {
            for (let i = 0; i < n; i++) pts.push(X(t[i]).toFixed(1) + ',' + Y(w[i]).toFixed(1))
        } else {
            let spalte = -1, lo = 0, hi = 0, ilo = 0, ihi = 0
            const raus = () => {
                if (spalte < 0) return
                const [a, b] = ilo < ihi ? [lo, hi] : [hi, lo]
                pts.push((rl + spalte + 0.5).toFixed(1) + ',' + Y(a).toFixed(1), (rl + spalte + 0.5).toFixed(1) + ',' + Y(b).toFixed(1))
            }
            for (let i = 0; i < n; i++) {
                const s = Math.min(breite - 1, Math.floor(t[i] / tend * breite))
                if (s !== spalte) { raus(); spalte = s; lo = hi = w[i]; ilo = ihi = i }
                else { if (w[i] < lo) { lo = w[i]; ilo = i } if (w[i] > hi) { hi = w[i]; ihi = i } }
            }
            raus()
        }
        return pts.join(' ')
    }
    const achse = (lo: number, hi: number, y0: number, y1: number, Y: (w: number) => number, abwaerts = false) => {
        let s = `<line x1="${rl}" y1="${Y(0)}" x2="${B - rr}" y2="${Y(0)}" stroke="#888"/>
        <line x1="${rl}" y1="${y0}" x2="${rl}" y2="${y1}" stroke="#888"/>
        <text x="${rl - 6}" y="${Y(hi) + 4}" text-anchor="end" font-size="12">${myFormat(hi, 2, 3)}</text>`
        if (Math.abs(Y(lo) - Y(0)) > 14) s += `<text x="${rl - 6}" y="${Y(lo) + 4}" text-anchor="end" font-size="12">${myFormat(lo, 2, 3)}</text>`
        if (Math.abs(Y(hi) - Y(0)) > 14 && Math.abs(Y(lo) - Y(0)) > 14) s += `<text x="${rl - 6}" y="${Y(0) + 4}" text-anchor="end" font-size="12">0</text>`
        // Teilstriche mit runden Zahlen, Zeitachse hier ohne Zahlen (die stehen unter dem untersten Diagramm)
        const frei = [Y(hi)]
        if (Math.abs(Y(lo) - Y(0)) > 14) frei.push(Y(lo))
        if (Math.abs(Y(hi) - Y(0)) > 14 && Math.abs(Y(lo) - Y(0)) > 14) frei.push(Y(0))
        s += marken_senkrecht(achs_marken(lo, hi, Math.max(2, Math.floor((y1 - y0) / 32)), frei, 14, Y), rl, rl - 6)
        s += marken_waagerecht(achs_marken(0.0, tend, Math.max(2, Math.floor(breite / 65)), [], 0, X), Y(0), -1)
        s += achs_pfeil(B - rr, Y(0), 'rechts')
        if (abwaerts) s += achs_pfeil(rl, y1, 'unten')
        else s += achs_pfeil(rl, y0, 'oben')
        return s
    }
    const legende = (reihen: { farbe: string, name: string, einheit: string }[], y: number) => {
        let x = rl + 10
        let s = ''
        for (const r of reihen) {
            s += `<text x="${x}" y="${y}" text-anchor="start" font-size="13" fill="${r.farbe}">${r.name}</text>`
            x += 16 + 7.5 * r.name.replace(/<[^>]*>/g, '').length
        }
        return s + `<text x="${x}" y="${y}" text-anchor="start" font-size="13">[${reihen[0].einheit}]</text>`
    }

    const teilung_t = achsteilung(0.0, tend, Math.max(2, Math.floor(breite / 65)), false)
    // Rahmen, Gitter und Achsentitel eines Diagramms, Zahlen der Zeitachse nur am untersten
    const gitter_svg = (teilung: TAchsteilung, y0: number, y1: number, Y: (w: number) => number, titel: string, mit_zeit: boolean) => {
        let s = gitter_rahmen(rl, y0, B - rr, y1)
        for (const w of teilung.werte) s += gitter_waagerecht(rl, B - rr, Y(w), teilung.text(w), w === 0.0)
        for (const t of teilung_t.werte) {
            s += gitter_senkrecht(X(t), y0, y1, mit_zeit ? teilung_t.text(t) : '', false)
        }
        return s + achstitel_links(titel, (y0 + y1) / 2)
    }
    const legende_muster = (reihen: { farbe: string, name: string, muster?: string }[], y: number) => {
        let x = rl
        let s = ''
        for (const r of reihen) {
            const muster = r.muster ? ` stroke-dasharray="${r.muster}"` : ''
            s += `<line x1="${x}" y1="${y - 4}" x2="${x + 18}" y2="${y - 4}" stroke="${r.farbe}" stroke-width="2.5"${muster}/>`
            s += `<text x="${x + 23}" y="${y}" text-anchor="start" font-size="13" fill="#222">${r.name}</text>`
            x += 36 + 6 * r.name.replace(/<[^>]*>/g, '').length
        }
        return s
    }
    // Formelzeichen und Einheit an der senkrechten Achse
    const titel_unten = () => {
        const e = ' [' + untere[0].einheit + ']'
        if (unten === 'KF' || unten === 'F') return 'F' + e
        if (unten === 'Kw') return msg('Weg') + e
        if (unten === 'Kv') return 'v' + e
        if (unten === 's' || unten === 'N' || unten === 'E') return unten + e
        return untere[0].name + (untere[0].name.includes('dy="3"') ? '<tspan dy="-3">' + e + '</tspan>' : e)
    }
    const titel_oben = (tafel: TZVLinie[]) => {
        const e = ' [' + tafel[0].einheit + ']'
        if (tafel[0].einheit === 'm/s²') return 'a' + e
        if (z.kraft?.art === 'faktor') return 'f'
        if (tafel[0].einheit === einheit_kraft + 'm') return 'M' + e
        return (z.kraft?.art === 'stoss' ? 'F' : 'P') + e
    }

    let svg = `<svg ${svg_attribute} viewBox="0 0 ${B} ${H}" xmlns="http://www.w3.org/2000/svg">`
    const reihen: TZVReihe[] = []
    for (let k = 0; k < tafeln.length; k++) {
        const [lo_a, hi_a] = bereiche[k]
        const y0_a = kopf + k * (h_a + kopf)
        const y1_a = y0_a + h_a
        const Y_a = Yf(lo_a, hi_a, y0_a, y1_a)
        if (gitter) svg += gitter_svg(teilungen[k], y0_a, y1_a, Y_a, titel_oben(tafeln[k]), false) + legende_muster(tafeln[k], y0_a - 9)
        else svg += achse(lo_a, hi_a, y0_a, y1_a, Y_a) + legende(tafeln[k], y0_a - 6)
        for (const r of tafeln[k]) {
            svg += `<polyline points="${linie(r, Y_a)}" fill="none" stroke="${r.farbe}" stroke-width="1.2"/>`
            reihen.push({ ...r, Y: Y_a })
        }
    }
    if (gitter) svg += gitter_svg(teilung_u!, y0_u, y1_u, Y_u, titel_unten(), true)
    else svg += achse(lo_u, hi_u, y0_u, y1_u, Y_u, nach_unten)
    if (u_stat !== null) {
        const r0 = untere[0]
        const name = r0.name + '<tspan font-size="9" dy="3">stat</tspan>'
        if (gitter) svg += legende_muster([...untere, { farbe: '#2e8b57', name: name, muster: '6 4' }], y0_u - 9)
        else svg += legende([...untere, { farbe: '#2e8b57', name: name, einheit: r0.einheit }], y0_u - 6)
        svg += `<line x1="${rl}" y1="${Y_u(u_stat).toFixed(1)}" x2="${B - rr}" y2="${Y_u(u_stat).toFixed(1)}" stroke="#2e8b57" stroke-width="1.2" stroke-dasharray="6 4"/>`
    } else if (gitter) svg += legende_muster(untere, y0_u - 9)
    else svg += legende(untere, y0_u - 6)
    for (const r of untere.slice().reverse()) {        // relative Verschiebung zuletzt, also obenauf
        svg += `<polyline points="${linie(r, Y_u)}" fill="none" stroke="${r.farbe}" stroke-width="${r === untere[0] ? 1.5 : 1.2}"/>`
    }
    for (const r of untere) reihen.push({ ...r, Y: Y_u })
    // Größt- und Kleinstwert der ersten unteren Reihe
    if (unten !== 'E') {
        const w = untere[0].werte
        let imax = 0, imin = 0
        for (let i = 1; i < nt; i++) { if (w[i] > w[imax]) imax = i; if (w[i] < w[imin]) imin = i }
        const marken = [{ t: z.t[imax], w: w[imax] }, { t: z.t[imin], w: w[imin] }]
        const spitze = untere[0].spitze
        if (spitze && spitze.w > w[imax]) marken[0] = spitze
        for (const m of marken) svg += `<circle cx="${X(m.t).toFixed(1)}" cy="${Y_u(m.w).toFixed(1)}" r="3" fill="#d02020"/>`
        if (gitter) {
            // Zahlenwerte an den Marken, nicht am Rand abgeschnitten
            for (const m of marken) {
                if (m.w === 0.0) continue
                const x = X(m.t)
                const y = Math.min(Math.max(Y_u(m.w) - 6, y0_u + 13), y1_u - 5)
                let lage = 'x="' + (x + 6).toFixed(1) + '" text-anchor="start"'
                if (x > B - rr - 75) lage = 'x="' + (x - 6).toFixed(1) + '" text-anchor="end"'
                svg += `<text ${lage} y="${y.toFixed(1)}" font-size="12" font-weight="bold" fill="#d02020" stroke="white" stroke-width="3" paint-order="stroke">${myFormat(m.w, 2, 3)}</text>`
            }
        }
    }
    // Ereignisse der nichtlinearen Federn (bei einer Federgröße nur die dieser Feder) als Striche an der Zeitachse
    if (z.fna && z.fna.ereignisse.length > 0) {
        const nur = (unten === 'F' || unten === 's' || unten === 'N') ? z.federn[Math.min(feder, z.federn.length - 1)]?.name : null
        for (const e of z.fna.ereignisse) {
            if (nur && e.stelle !== nur) continue
            const x = X(e.t).toFixed(1)
            svg += `<line x1="${x}" y1="${y1_u}" x2="${x}" y2="${y1_u + 6}" stroke="#d02020" stroke-width="1.5"><title>t = ${myFormat(e.t, 3, 4)} s ${e.stelle} ${e.zustand}</title></line>`
        }
    }
    if (gitter) {
        svg += `<text x="${(B - rr + rl) / 2}" y="${H - 7}" text-anchor="middle" font-size="13" fill="#222">t [s]</text></svg>`
        return { svg: svg, X: X, T: T, y_oben: kopf, y_unten: y1_u, sek_pro_px: tend / breite, reihen: reihen }
    }
    let x_null = X(0)
    if (nach_unten) x_null += 10          // neben der Pfeilspitze der Achse
    svg += `<text x="${x_null}" y="${H - ru + 15}" text-anchor="middle" font-size="12">0</text>
        <text x="${X(tend)}" y="${H - ru + 15}" text-anchor="middle" font-size="12">${myFormat(tend, 0, 3)}</text>
        <text x="${(B + rl) / 2}" y="${H - 5}" text-anchor="middle" font-size="13">t [s]</text>`
    for (const m of achs_marken(0.0, tend, Math.max(2, Math.floor(breite / 65)), [x_null, X(tend)], 34, X)) {
        if (m.text !== '') svg += `<text x="${m.pos.toFixed(1)}" y="${H - ru + 15}" text-anchor="middle" font-size="12">${m.text}</text>`
    }
    svg += `</svg>`
    return { svg: svg, X: X, T: T, y_oben: kopf, y_unten: y1_u, sek_pro_px: tend / breite, reihen: reihen }
}

export interface TZVHysterese {
    svg: string;
    px: Float32Array;                    // SVG-Koordinaten des Punkts je Zeitschritt
    py: Float32Array;
    farbe: string;
}

//-----------------------------------------------------------------------------------------------------------
function stoss_als_feder(z: TZVErgebnis | null): { s: Float64Array, F: Float64Array, art: 'N', name: string, kennlinie: string } | undefined {
    //-------------------------------------------------------------------------------------------------------
    // Kontaktkennlinie des Stoßkörpers zum Zeichnen; ohne Kontakt (s < 0) bleibt der Punkt im Ursprung
    const st = z?.stoss
    if (!st) return undefined
    const s = new Float64Array(st.werte.s.length)
    for (let i = 0; i < s.length; i++) s[i] = Math.max(0.0, st.werte.s[i])
    return { s: s, F: st.werte.F, art: 'N', name: st.eingabe.name, kennlinie: '' }
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_hysterese(B: number, H: number, svg_attribute: string, feder: number | 'stoss', voll = true, gitter = false): TZVHysterese {
    //-------------------------------------------------------------------------------------------------------
    // Hysteresekurve F(s) einer nichtlinearen Feder (Kennliniensinn, Stufe 5d). voll = false (Kurvenkasten): die
    // ganze Kurve blass, darüber eine leere Linie .zv_hyst_akt für den Verlauf bis zum Zeitpunkt (grafik.ts).
    // Bei sehr vielen Zeitschritten wird die blasse Linie ausgedünnt (höchstens etwa 6000 Punkte).
    const z = zv_erg
    const farbe = '#1f5fbf'
    const leer: TZVHysterese = { svg: '', px: new Float32Array(0), py: new Float32Array(0), farbe }
    const fe = feder === 'stoss' ? stoss_als_feder(z) : z?.federn[feder]
    if (!z || !fe) return leer
    const nt = fe.s.length
    const fk = faktor_einheit_kraft
    const m = fe.art === 'M'
    const es = m ? 'mrad' : 'mm', eF = m ? einheit_kraft + 'm' : einheit_kraft
    let slo = 0.0, shi = 0.0, Flo = 0.0, Fhi = 0.0
    for (let i = 0; i < nt; i++) {
        const sv = fe.s[i] * 1000.0, Fv = fe.F[i] * fk
        if (sv < slo) slo = sv; if (sv > shi) shi = sv; if (Fv < Flo) Flo = Fv; if (Fv > Fhi) Fhi = Fv
    }
    // Stoßkörper: Größtwert aus allen Rechenschritten, wenn größte Kraft und größte Eindrückung zusammenfallen
    let spitze: { t: number, s: number, F: number } | null = null
    const st_werte = z.stoss?.werte
    if (feder === 'stoss' && st_werte && st_werte.F_max > 0.0 && Math.abs(st_werte.t_F_max - st_werte.t_s_max) < 1.0e-9) {
        spitze = { t: st_werte.t_F_max, s: st_werte.s_max * 1000.0, F: st_werte.F_max * fk }
        shi = Math.max(shi, spitze.s)
        Fhi = Math.max(Fhi, spitze.F)
    }
    const laenge = Math.max(...[Flo, Fhi].map((w) => myFormat(w, 2, 3).length))
    let rl = Math.max(50, 12 + 7 * laenge)
    const rr = 15
    let ro = 24, ru = 36
    const teilung_F = achsteilung(Flo, Fhi, Math.max(2, Math.floor((H - 72) / 32)))
    const teilung_s = achsteilung(slo, shi, Math.max(2, Math.floor((B - 80) / 65)))
    if (gitter) {
        // Tab Ausdruck: Bereiche auf ganze Teilstriche erweitern
        Flo = teilung_F.lo; Fhi = teilung_F.hi
        slo = teilung_s.lo; shi = teilung_s.hi
        ro = 30
        ru = 42
        rl = 34 + 7 * Math.max(...teilung_F.werte.map((w) => teilung_F.text(w).length))
    }
    const ds = (shi - slo) || 1.0, dF = (Fhi - Flo) || 1.0
    const X = (sv: number) => rl + (sv - slo) / ds * (B - rl - rr)
    const Y = (Fv: number) => H - ru - (Fv - Flo) / dF * (H - ru - ro)
    const px = new Float32Array(nt), py = new Float32Array(nt)
    for (let i = 0; i < nt; i++) { px[i] = X(fe.s[i] * 1000.0); py[i] = Y(fe.F[i] * fk) }
    const schritt = Math.max(1, Math.ceil(nt / 6000))
    const pts: string[] = []
    for (let i = 0; i < nt; i += schritt) {
        if (spitze && z.t[i] > spitze.t) {
            pts.push(X(spitze.s).toFixed(1) + ',' + Y(spitze.F).toFixed(1))
            spitze = null
        }
        pts.push(px[i].toFixed(1) + ',' + py[i].toFixed(1))
    }
    if ((nt - 1) % schritt !== 0) pts.push(px[nt - 1].toFixed(1) + ',' + py[nt - 1].toFixed(1))
    let svg = `<svg ${svg_attribute} viewBox="0 0 ${B} ${H}" xmlns="http://www.w3.org/2000/svg">`
    if (gitter) {
        svg += gitter_rahmen(rl, ro, B - rr, H - ru)
        for (const w of teilung_F.werte) svg += gitter_waagerecht(rl, B - rr, Y(w), teilung_F.text(w), w === 0.0)
        for (const w of teilung_s.werte) svg += gitter_senkrecht(X(w), ro, H - ru, teilung_s.text(w), w === 0.0)
        svg += achstitel_links(`F [${eF}]`, (ro + H - ru) / 2)
        svg += `<text x="${(B - rr + rl) / 2}" y="${H - 7}" text-anchor="middle" font-size="13" fill="#222">s [${es}]</text>`
        // Legende: Linie, Anfang und Ende
        svg += `<line x1="${rl}" y1="${ro - 13}" x2="${rl + 18}" y2="${ro - 13}" stroke="${farbe}" stroke-width="2.5"/>`
            + `<text x="${rl + 23}" y="${ro - 9}" font-size="13" fill="#222">F(s)</text>`
            + `<circle cx="${rl + 68}" cy="${ro - 13}" r="4" fill="#2e8b57"/><text x="${rl + 76}" y="${ro - 9}" font-size="13" fill="#222">${msg('Anfang')}</text>`
        const x_ende = rl + 96 + 7 * msg('Anfang').length
        svg += `<circle cx="${x_ende}" cy="${ro - 13}" r="4" fill="#d02020"/><text x="${x_ende + 8}" y="${ro - 9}" font-size="13" fill="#222">${msg('Ende')}</text>`
        svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${farbe}" stroke-width="1.5"/>`
            + `<circle cx="${px[0].toFixed(1)}" cy="${py[0].toFixed(1)}" r="4" fill="#2e8b57"/>`
            + `<circle cx="${px[nt - 1].toFixed(1)}" cy="${py[nt - 1].toFixed(1)}" r="4" fill="#d02020"/></svg>`
        return { svg, px, py, farbe }
    }
    svg += `<line x1="${rl}" y1="${Y(0)}" x2="${B - rr}" y2="${Y(0)}" stroke="#888"/>`
    svg += `<line x1="${X(0)}" y1="${ro}" x2="${X(0)}" y2="${H - ru}" stroke="#888"/>`
    svg += achs_pfeil(B - rr, Y(0), 'rechts') + achs_pfeil(X(0), ro, 'oben')
    const frei_F = [Y(Fhi)]
    if (Math.abs(Y(Flo) - Y(0)) > 14) frei_F.push(Y(Flo))
    svg += marken_senkrecht(achs_marken(Flo, Fhi, Math.max(2, Math.floor((H - ro - ru) / 32)), frei_F, 14, Y), X(0), rl - 6)
    svg += marken_waagerecht(achs_marken(slo, shi, Math.max(2, Math.floor((B - rl - rr) / 65)), [X(slo) + 20, X(shi) - 20], 48, X), Y(0), H - ru + 15)
    svg += `<text x="${rl - 6}" y="${Y(Fhi) + 4}" text-anchor="end" font-size="12">${myFormat(Fhi, 2, 3)}</text>`
    if (Math.abs(Y(Flo) - Y(0)) > 14) svg += `<text x="${rl - 6}" y="${Y(Flo) + 4}" text-anchor="end" font-size="12">${myFormat(Flo, 2, 3)}</text>`
    svg += `<text x="${X(slo)}" y="${H - ru + 15}" text-anchor="start" font-size="12">${myFormat(slo, 2, 3)}</text>`
    svg += `<text x="${X(shi)}" y="${H - ru + 15}" text-anchor="end" font-size="12">${myFormat(shi, 2, 3)}</text>`
    svg += `<text x="${(B + rl) / 2}" y="${H - 5}" text-anchor="middle" font-size="13">s [${es}]</text>`
    svg += `<text x="${rl + 4}" y="${ro - 8}" text-anchor="start" font-size="13" fill="${farbe}">F ${fe.name}</text>`
        + `<text x="${rl + 24 + 7.5 * fe.name.length}" y="${ro - 8}" text-anchor="start" font-size="13">[${eF}], ${feder === 'stoss' ? msg('Kennlinie') : msg('Hysterese') + ' (' + fe.kennlinie + ')'}</text>`
    svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${voll ? farbe : '#b8c8e8'}" stroke-width="${voll ? 1.3 : 1.0}"/>`
    if (!voll) svg += `<polyline class="zv_hyst_akt" points="" fill="none" stroke="${farbe}" stroke-width="1.5"/>`
    svg += `<circle cx="${px[0].toFixed(1)}" cy="${py[0].toFixed(1)}" r="3" fill="#2e8b57"><title>${msg('Anfang')}</title></circle>`
    if (voll) svg += `<circle cx="${px[nt - 1].toFixed(1)}" cy="${py[nt - 1].toFixed(1)}" r="3" fill="#d02020"><title>${msg('Ende')}</title></circle>`
    svg += `</svg>`
    return { svg, px, py, farbe }
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_ergebnistext(): string[] {
    //-------------------------------------------------------------------------------------------------------
    const z = zv_erg
    if (!z) return []
    const einheit = z.kontroll_richtung === 2 ? ' mrad' : ' mm'
    let imax = 0, imin = 0
    for (let i = 1; i < z.t.length; i++) { if (z.u_k[i] > z.u_k[imax]) imax = i; if (z.u_k[i] < z.u_k[imin]) imin = i }
    return [
        'max ' + zv_kontroll_text() + ' = ' + myFormat(z.u_k[imax] * 1000.0, 3, 3) + einheit + ' ' + msg('bei') + ' t = ' + myFormat(z.t[imax], 3, 4) + ' s',
        'min ' + zv_kontroll_text() + ' = ' + myFormat(z.u_k[imin] * 1000.0, 3, 3) + einheit + ' ' + msg('bei') + ' t = ' + myFormat(z.t[imin], 3, 4) + ' s'
    ]
}

//-----------------------------------------------------------------------------------------------------------
// Bausteine der Zeitverlaufsausgabe, gemeinsam für Ergebnis-Tab (HTML) und PDF: Absatz (HTML mit <b>, <sub>),
// Tabelle mit Überschrift (Spaltenkopf [Text, Tooltip]) und Diagramm (nur PDF, wie im Kurvenkasten)
export type TZVBlock =
    | { art: 'absatz', html: string }
    | { art: 'tabelle', titel: string, kopf: [string, string][], zeilen: string[][] }
    | { art: 'diagramm', unten: TZVUnten, feder?: number, nur_tab?: boolean }
    | { art: 'export' }                  // Knöpfe für CSV und JSON, nur im Tab

//-----------------------------------------------------------------------------------------------------------
function ausgabe_zeitverlauf(newDiv: HTMLDivElement) {
    //-------------------------------------------------------------------------------------------------------
    bloecke_ausgeben(newDiv, zeitverlauf_bericht())
}

//-----------------------------------------------------------------------------------------------------------
export function ausgabe_multimodal(newDiv: HTMLDivElement) {
    //-------------------------------------------------------------------------------------------------------
    // Antwortspektrum Schritt 3 (multimodal.ts), Tabellen mit id für den App-Test
    if (!mm_erg) return
    const div = document.createElement('div')
    div.id = 'id_multimodal'
    newDiv?.appendChild(div)
    bloecke_ausgeben(div, multimodal_bericht(mm_erg))
}

//-----------------------------------------------------------------------------------------------------------
export function ausgabe_verschiebung(newDiv: HTMLDivElement, v: TVsErgebnis | null | undefined, titel: string) {
    //-------------------------------------------------------------------------------------------------------
    // Antwortspektrum: d_s und Stockwerksverschiebung (stockwerk.ts)
    if (!v) return
    bloecke_ausgeben(newDiv, verschiebung_bericht(v, titel))
}

//-----------------------------------------------------------------------------------------------------------
function diagramm_titel(unten: TZVUnten, feder: number): string {
    //-------------------------------------------------------------------------------------------------------
    // Titelzeile der Diagramme im Tab Ausdruck
    const fe = zv_erg?.federn[feder]
    let stelle = ''
    if (fe) stelle = ' – ' + fe.name + ' (' + fe.kennlinie + ')'
    if (unten === 'KF') return msg('Kontaktkraft F(t)')
    if (unten === 'Kw') return msg('Wege von Stoßkörper und Knoten')
    if (unten === 'KH') return msg('Kontaktkennlinie F(s)')
    if (unten === 'E') return msg('Energien im Zeitverlauf')
    if (unten === 'H') return msg('Hysterese F(s)') + stelle
    if (unten === 'F') return msg('Federkraft F(t)') + stelle
    return msg('Zeitverlauf')
}

//-----------------------------------------------------------------------------------------------------------
function bloecke_ausgeben(newDiv: HTMLDivElement, bl: TZVBlock[]) {
    //-------------------------------------------------------------------------------------------------------
    const absatz = (html: string) => { const p = document.createElement("p"); p.innerHTML = html; newDiv?.appendChild(p); }
    for (const b of bl) {
        if (b.art === 'export') {
            newDiv?.appendChild(export_knoepfe())
            continue
        }
        if (b.art === 'diagramm') {
            // im Tab nur die Diagramme der Federn (die übrigen zeigt der Kurvenkasten), als SVG
            if (b.feder === undefined) continue
            const unten = b.unten, feder = b.feder
            const ist_kennlinie = unten === 'H' || unten === 'KH'
            const zeichnen = (B: number, H: number, attr: string) => {
                if (ist_kennlinie) return zeitverlauf_hysterese(B, H, attr, unten === 'KH' ? 'stoss' : feder, true, true).svg
                return zeitverlauf_diagramme(B, H, attr, unten, feder, true).svg
            }
            const hoehe = (B: number) => {
                const tafeln = ist_kennlinie ? 0 : zv_obere_tafeln(unten).length
                return Math.round(Math.max(250, 0.52 * B)) + 90 * tafeln
            }
            newDiv?.appendChild(diagramm_karte(diagramm_titel(unten, feder), hoehe, zeichnen))
            continue
        }
        if (b.art === 'absatz') absatz(b.html)
        else if (b.art === 'tabelle') {
            absatz(b.titel)
            const table = document.createElement("TABLE") as HTMLTableElement;
            table.setAttribute("class", "output_table");
            table.style.border = 'none';
            newDiv?.appendChild(table);
            const row = table.createTHead().insertRow();
            for (const [text, title] of b.kopf) {
                const th = document.createElement("th");
                th.innerHTML = text;
                th.title = title;
                th.setAttribute("class", "table_cell_center");
                row.appendChild(th);
            }
            for (const zeile of b.zeilen) {
                const r = table.insertRow(-1);
                zeile.forEach((w, j) => {
                    const c = r.insertCell(-1);
                    c.appendChild(document.createTextNode(w));
                    c.setAttribute("class", j === 0 ? "table_cell_center" : "table_cell_right");
                });
            }
        }
    }
}

//-----------------------------------------------------------------------------------------------------------
// Kurze Ausgabe und Export (V3.17.0)

const LOKALE_EXTREMA = 10                // so viele lokale Extrema je Größe

interface TZVExtremReihe {
    name: string;                        // HTML
    einheit: string;
    werte: Float64Array;                 // m, rad, kN, m/s²
    art: 'weg' | 'kraft' | 'wert';
    stat: number | null;                 // Anteil des Ausgangszustands
    lokal: boolean;                      // auch lokale Extrema ausgeben
    skala: number;                       // Größtwert der Art, Rundungsreste darunter werden null
}

interface TZVStabExtrem extends TExtrem { x_max: number, x_min: number }

function html_als_text(html: string): string {
    // „ΣA<sub>x</sub>“ -> „ΣA_x“
    return html.replace(/<sub>/g, '_').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')
}

function zv_kraft_html(k: TZVKraft): string {
    return zv_kraft_name(k).replace(/<tspan[^>]*>/g, '<sub>').replace(/<\/tspan>/g, '</sub>')
}

//-----------------------------------------------------------------------------------------------------------
function zv_extrem_reihen(z: TZVErgebnis): TZVExtremReihe[] {
    //-------------------------------------------------------------------------------------------------------
    // Zeitreihen am Kontrollknoten, Summen der Lagerkräfte und Anregung mit dem Anteil des Ausgangszustands
    let stat_u: number | null = null
    let stat_x: number | null = null
    let stat_z: number | null = null
    if (z.statik) {
        if (z.kontroll_knoten >= 0) stat_u = z.statik.knoten[z.kontroll_knoten][z.kontroll_richtung]
        stat_x = 0.0
        stat_z = 0.0
        z.lager.forEach((l, k) => {
            const kraft = z.statik!.lager[k]
            const co = node[k].co
            const si = node[k].si
            if (l[0]) {
                stat_x! += co * kraft[0]
                stat_z! -= si * kraft[0]
            }
            if (l[1]) {
                stat_x! += si * kraft[1]
                stat_z! += co * kraft[1]
            }
        })
    }
    const reihen: TZVExtremReihe[] = []
    const dazu = (name: string, einheit: string, werte: Float64Array | null, art: TZVExtremReihe['art'], stat: number | null, lokal: boolean) => {
        if (werte) reihen.push({ name: name, einheit: einheit, werte: werte, art: art, stat: stat, lokal: lokal, skala: 0.0 })
    }
    dazu(zv_kontroll_text(), z.kontroll_richtung === 2 ? 'mrad' : 'mm', z.u_k, 'weg', stat_u, true)
    dazu('ΣA<sub>x</sub>', einheit_kraft, z.Vx, 'kraft', stat_x, true)
    dazu('ΣA<sub>z</sub>', einheit_kraft, z.Vz, 'kraft', stat_z, true)
    dazu('a<sub>gx</sub>', 'm/s²', z.agx, 'wert', null, false)
    dazu('a<sub>gz</sub>', 'm/s²', z.agz, 'wert', null, false)
    dazu('u<sub>gx</sub>', 'mm', z.ugx, 'weg', null, false)
    dazu('u<sub>gz</sub>', 'mm', z.ugz, 'weg', null, false)
    dazu('f(t)', '', z.f, 'wert', null, false)
    // die Kontaktkraft steht schon beim Stoßkörper, der Faktor ist f(t)
    if (z.kraft && z.kraft.art !== 'faktor' && z.kraft.art !== 'stoss') {
        dazu(zv_kraft_html(z.kraft), zv_kraft_einheit(z.kraft), z.kraft.werte, 'kraft', null, false)
    }
    return reihen
}

//-----------------------------------------------------------------------------------------------------------
function zv_stab_extrema(z: TZVErgebnis): { name: string, werte: (TZVStabExtrem | null)[] }[] {
    //-------------------------------------------------------------------------------------------------------
    // größter und kleinster Wert von N, V und M je Eingabestab, x vom Stabanfang über alle Elemente des Stabes
    const staebe: { nr: number, name: string, laenge: number, werte: (TZVStabExtrem | null)[] }[] = []
    z.huelle.forEach((h, ie) => {
        const nr = el_gruppe(ie)
        let stab = staebe[staebe.length - 1]
        if (!stab || nr < 0 || stab.nr !== nr) {
            stab = { nr: nr, name: nr < 0 ? el_name(ie) : String(nr), laenge: 0.0, werte: [null, null, null] }
            staebe.push(stab)
        }
        const x0 = stab.laenge
        stab.laenge += el[ie]?.sl ?? 0.0
        if (!el[ie]?.isActive) return
        for (let p = 0; p < h.x.length; p++) {
            for (let c = 0; c < 3; c++) {
                if (c > 0 && el[ie].neqe === 4) continue        // Fachwerkstab: nur N
                const w = h.werte[p][c]
                const x = x0 + h.x[p]
                const e = stab.werte[c]
                if (!e) {
                    stab.werte[c] = { ...w, x_max: x, x_min: x }
                    continue
                }
                if (w.max > e.max) {
                    e.max = w.max
                    e.tmax = w.tmax
                    e.x_max = x
                }
                if (w.min < e.min) {
                    e.min = w.min
                    e.tmin = w.tmin
                    e.x_min = x
                }
            }
        }
    })
    return staebe.filter((s) => s.werte.some((e) => e !== null))
}

//-----------------------------------------------------------------------------------------------------------
export function zv_export_reihen(): TExportReihe[] {
    //-------------------------------------------------------------------------------------------------------
    // alle gespeicherten Zeitpunkte in Anzeigeeinheiten
    const z = zv_erg
    if (!z) return []
    const fk = faktor_einheit_kraft
    const reihen: TExportReihe[] = [{ name: 't', einheit: 's', werte: z.t, faktor: 1.0 }]
    for (const r of zv_extrem_reihen(z)) {
        let faktor = 1.0
        if (r.art === 'weg') faktor = 1000.0
        else if (r.art === 'kraft') faktor = fk
        reihen.push({ name: html_als_text(r.name), einheit: r.einheit, werte: r.werte, faktor: faktor })
    }
    if (z.energie) {
        const en = z.energie
        const e = einheit_kraft + 'm'
        reihen.push({ name: 'E_kin', einheit: e, werte: en.kin, faktor: fk })
        reihen.push({ name: 'E_el', einheit: e, werte: en.el, faktor: fk })
        reihen.push({ name: 'E_D', einheit: e, werte: en.daempfung, faktor: fk })
        if (en.federn) reihen.push({ name: 'E_hyst', einheit: e, werte: en.federn, faktor: fk })
        reihen.push({ name: 'E_0 + W', einheit: e, werte: en.W.map((w) => w + en.E0), faktor: fk })
    }
    for (const fe of z.federn) {
        const moment = fe.art === 'M'
        reihen.push({ name: 's ' + fe.name, einheit: moment ? 'mrad' : 'mm', werte: fe.s, faktor: 1000.0 })
        reihen.push({ name: 'F ' + fe.name, einheit: moment ? einheit_kraft + 'm' : einheit_kraft, werte: fe.F, faktor: fk })
        if (fe.N) reihen.push({ name: 'N ' + fe.name, einheit: einheit_kraft, werte: fe.N, faktor: fk })
    }
    if (z.stoss) {
        const w = z.stoss.werte
        reihen.push({ name: msg('Kontaktkraft') + ' F', einheit: einheit_kraft, werte: w.F, faktor: fk })
        reihen.push({ name: msg('Eindrückung') + ' s', einheit: 'mm', werte: w.s, faktor: 1000.0 })
        reihen.push({ name: msg('Stoßkörper') + ' y', einheit: 'mm', werte: w.y, faktor: 1000.0 })
        reihen.push({ name: msg('Stoßkörper') + ' v', einheit: 'm/s', werte: w.v, faktor: 1.0 })
    }
    return reihen
}

//-----------------------------------------------------------------------------------------------------------
export function zv_export_json(): string {
    //-------------------------------------------------------------------------------------------------------
    // Zeitreihen, Angaben zur Rechnung und Extremwerte, alles in Anzeigeeinheiten
    const z = zv_erg
    if (!z) return ''
    const fk = faktor_einheit_kraft
    const extrem = (e: TExtrem, faktor: number) => {
        return { max: export_zahl(e.max * faktor), t_max: export_zahl(e.tmax), min: export_zahl(e.min * faktor), t_min: export_zahl(e.tmin) }
    }

    const knoten: object[] = []
    z.knoten.forEach((k, i) => {
        const zeile: any = { knoten: i + 1, u: extrem(k[0], 1000.0), w: extrem(k[1], 1000.0) }
        if (System === 0) zeile.phi = extrem(k[2], 1000.0)
        knoten.push(zeile)
    })
    const lager: object[] = []
    z.lager.forEach((l, i) => {
        const zeile: any = { knoten: i + 1 }
        const namen = ['Ax', 'Az', 'My']
        for (let j = 0; j < 3; j++) {
            const e = l[j]
            if (e && (j < 2 || System === 0)) zeile[namen[j]] = extrem(e, fk)
        }
        if (Object.keys(zeile).length > 1) lager.push(zeile)
    })
    const stabenden: object[] = []
    z.stab.forEach((s, ie) => {
        if (!el[ie]?.isActive) return
        const zeile: any = { element: el_name(ie) }
        const namen = ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me']
        for (let c = 0; c < 6; c++) {
            if ((el[ie].neqe === 4 || System !== 0) && (c === 2 || c === 5)) continue
            zeile[namen[c]] = extrem(s[c], fk)
        }
        stabenden.push(zeile)
    })
    const schnittgroessen: object[] = []
    for (const s of zv_stab_extrema(z)) {
        const zeile: any = { stab: s.name }
        const namen = ['N', 'V', 'M']
        for (let c = 0; c < 3; c++) {
            const e = s.werte[c]
            if (e && (c === 0 || System === 0)) zeile[namen[c]] = { ...extrem(e, fk), x_max: export_zahl(e.x_max), x_min: export_zahl(e.x_min) }
        }
        schnittgroessen.push(zeile)
    }

    let verfahren = 'modal'
    let dt = z.t[1] - z.t[0]
    if (z.direkt) {
        verfahren = z.direkt.verfahren
        dt = z.direkt.dt
    } else if (z.fna) verfahren = 'FNA, ' + z.fna.verfahren
    const angaben: any = {
        programm: 'd2beam', verfahren: verfahren, dt: export_zahl(dt), dauer: export_zahl(z.t[z.t.length - 1]), xi_prozent: z.xi.map((x) => export_zahl(x * 100.0)),
        ausgangszustand: z.statik ? z.statik.name : null,
        einheiten: { t: 's', x: 'm', verschiebung: 'mm', verdrehung: 'mrad', kraft: einheit_kraft, moment: einheit_kraft + 'm' }
    }
    if (z.energie && z.energie.rest !== null) angaben.energie_differenz_prozent = export_zahl(z.energie.rest * 100.0)
    return json_text(angaben, zv_export_reihen(), { knoten: knoten, lager: lager, stabenden: stabenden, schnittgroessen: schnittgroessen })
}

//-----------------------------------------------------------------------------------------------------------
function export_knoepfe(): HTMLElement {
    //-------------------------------------------------------------------------------------------------------
    // Zeitverlauf als Datei speichern, nur im Tab Ausdruck
    const p = document.createElement('p')
    p.className = 'zv_export'
    p.appendChild(document.createTextNode(msg('Zeitverlauf als Datei speichern:') + ' '))
    const knopf = (text: string, tooltip: string, aktion: () => void) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = text
        b.title = tooltip
        b.style.fontSize = '1rem'
        b.style.marginRight = '0.5rem'
        b.addEventListener('click', aktion)
        p.appendChild(b)
    }
    knopf('CSV', msg('Tabelle für Excel, LibreOffice Calc usw.'), () => { text_speichern(csv_text(zv_export_reihen(), navigator.language), 'zeitverlauf.csv', 'csv') })
    knopf('JSON', msg('Zeitreihen und Extremwerte, z. B. für Python'), () => { text_speichern(zv_export_json(), 'zeitverlauf.json', 'json') })
    return p
}

//-----------------------------------------------------------------------------------------------------------
export function zeitverlauf_bericht(): TZVBlock[] {
    //-------------------------------------------------------------------------------------------------------
    // Stufe 5c: Zeitverlauf am Kontrollknoten, Extremwerte der Knotenverschiebungen, Lagerreaktionen und
    // Stabendgrößen mit Zeitpunkt, Hüllkurven
    const z = zv_erg
    if (!z) return []
    const fk = faktor_einheit_kraft
    const bl: TZVBlock[] = []
    const absatz = (html: string) => { bl.push({ art: 'absatz', html }) }
    let titel = ''
    const tabelle = (kopf: [string, string][], zeilen: string[][]) => { bl.push({ art: 'tabelle', titel, kopf, zeilen }) }
    const mit_phi = System === 0
    const st = z.statik
    // Rundungsreste (z. B. -0,000 bei Größen, die nicht angeregt werden) relativ zum Größtwert der Art unterdrücken
    const groesst = (werte: number[]) => werte.reduce((m, x) => (Number.isFinite(x) ? Math.max(m, Math.abs(x)) : m), 0.0)
    const ext_werte = (e: TExtrem | null) => (e ? [e.max, e.min] : [])
    const s_u = groesst(z.knoten.flatMap((k) => [...ext_werte(k[0]), ...ext_werte(k[1])]).concat(Array.from(z.u_k)))
    const s_phi = groesst(z.knoten.flatMap((k) => ext_werte(k[2])))
    const s_F = groesst(z.stab.flatMap((st) => st.flatMap(ext_werte)).concat(z.lager.flatMap((l) => l.flatMap(ext_werte))).concat(Array.from(z.Vx), Array.from(z.Vz)))
    const rein = (x: number, s: number) => (Math.abs(x) <= 1e-7 * s ? 0.0 : x)
    const fmt_t = (t: number) => myFormat(t, 3, 4)
    const fmt_u = (u: number, s = s_u) => myFormat(rein(u, s) * 1000.0, 3, 3)
    const fmt_F = (F: number) => myFormat(rein(F, s_F) * fk, 2, 3)
    const fmt_w = (w: number, s: number) => myFormat(rein(w, s), 3, 4)
    // Extremwert und Zeitpunkt; ist die Größe überall null, steht beim Zeitpunkt ein Strich
    const ext = (e: TExtrem, f: (x: number) => string, s: number): string[] => [
        f(e.max), rein(e.max, s) === 0.0 ? '-' : fmt_t(e.tmax), f(e.min), rein(e.min, s) === 0.0 ? '-' : fmt_t(e.tmin)]

    absatz("<b>" + msg('Zeitverlauf') + "</b>")
    const dt = z.direkt ? z.direkt.dt : z.t[1] - z.t[0]
    const n_schritte = z.direkt ? (z.t.length - 1) * z.direkt.ausgabe_k : z.t.length - 1
    absatz('Δt = ' + myFormat(dt, 0, dt < 1.0e-4 ? 9 : 6) + ' s, ' + msg('Dauer') + ' ' + myFormat(z.t[z.t.length - 1], 0, 4) + ' s, '
        + n_schritte + ' ' + msg('Zeitschritte') + '; ξ = ' + z.xi.map((x) => myFormat(x * 100.0, 1, 2)).join('; ') + ' %')
    if (z.direkt) {
        const d = z.direkt
        absatz(msg('Zeitintegration am vollen System') + ', ' + msg('Verfahren') + ' ' + d.verfahren
            + (d.ausgabe_k > 1 ? '; ' + msg(str`Ausgabe und Extremwerte aus jedem ${d.ausgabe_k}. Zeitschritt`) : ''))
        for (const text of d.hinweise) absatz(text)
    }
    if (z.anfang) {
        const a = z.anfang
        const e = a.richtung === 2 ? ' mrad' : ' mm'
        absatz(msg('Anfangsverformung') + ' ' + ['u', 'w', 'φ'][a.richtung] + ' ' + msg(str`Knoten ${a.knoten + 1}`) + ': ' + msg('statisch') + ' '
            + myFormat(a.stat * 1000.0, 3, 3) + e
            + (z.direkt ? '' : ', ' + msg('mit den Eigenformen') + ' ' + myFormat(a.modal * 1000.0, 3, 3) + e
                + (a.stat !== 0 ? ' (' + myFormat(a.modal / a.stat * 100.0, 1, 2) + ' %)' : '')))
    }
    if (z.statik) {
        if (z.statik.nichtlinear) {
            absatz(msg('Ausgangszustand') + ': ' + z.statik.name + ' ' + msg('(statisch, nichtlinear), in allen Werten enthalten; die Spalte „stat.“ ist sein Anteil')
                + (z.fna ? ', ' + msg('die Federn rechnen aus diesem Zustand weiter') : ''))
            const kette = zv_kette_text()
            if (kette) absatz(kette)
        }
        else absatz(msg('Ausgangszustand') + ': ' + z.statik.name + ' ' + msg('(statisch, Th. I. O.), in allen Werten enthalten; die Spalte „stat.“ ist sein Anteil'))
    }
    if (z.fna) {
        const f = z.fna
        const geteilt = f.teilschritte > 0 ? '; ' + msg(str`${f.teilschritte} Zeitschritte geteilt`) : ''
        if (z.direkt) {
            absatz(msg(str`Nichtlineare Federn: ${z.federn.length}, Gleichgewicht in jedem Zeitschritt iteriert (Newton)`) + geteilt)
            if (z.direkt.ausgabe_k > 1) absatz(msg('Extremwerte, dissipierte Arbeit und Ereignisse der Federn stammen aus allen Zeitschritten'))
        } else {
            absatz(msg('Nichtlinear (FNA, Federkräfte als Pseudolasten)') + ', ' + msg('Verfahren') + ' ' + f.verfahren + ': '
                + msg(str`${f.n_ansatz} Ansatzvektoren aus ${f.n_eigen} Eigenformen und den Federn`)
                + (f.n_statisch > 0 ? ', ' + msg(str`davon ${f.n_statisch} quasistatisch`) : '') + geteilt)
        }
        if (!z.direkt && z.energie && z.energie.rest !== null) {
            if (z.energie.rest > 0.05) absatz(msg('Warnung: in der Energiebilanz fehlen mehr als 5 %. Zeitschritt verkleinern.'))
            else if (z.energie.rest > 0.01) absatz(msg('Hinweis: in der Energiebilanz fehlt mehr als 1 %. Prüfe das Ergebnis mit einem kleineren Zeitschritt.'))
        }
        if (f.xi_gekappt) absatz(msg('Hinweis: bei steifen Ansatzvektoren wurde der Dämpfungsgrad auf 99 % begrenzt'))
    }
    bl.push({ art: 'export' })
    if (z.tabellen_voll) {
        for (const t of zeitverlauf_ergebnistext()) absatz(t)
        const summe = (w: Float64Array) => {
            let imax = 0, imin = 0
            for (let i = 1; i < w.length; i++) { if (w[i] > w[imax]) imax = i; if (w[i] < w[imin]) imin = i }
            if (rein(w[imax], s_F) === 0.0 && rein(w[imin], s_F) === 0.0) return '0'
            return msg('max') + ' ' + fmt_F(w[imax]) + ' ' + einheit_kraft + ' (t = ' + fmt_t(z.t[imax]) + ' s), ' + msg('min') + ' ' + fmt_F(w[imin]) + ' ' + einheit_kraft + ' (t = ' + fmt_t(z.t[imin]) + ' s)'
        }
        absatz(msg('Summe der Lagerkräfte') + ' ΣA<sub>x</sub>: ' + summe(z.Vx))
        absatz(msg('Summe der Lagerkräfte') + ' ΣA<sub>z</sub>: ' + summe(z.Vz))
    }

    // größte und kleinste Werte der dargestellten Last (die Kontaktkraft steht schon beim Stoßkörper)
    if (z.tabellen_voll && z.kraft && z.kraft.art !== 'faktor' && z.kraft.art !== 'stoss') {
        const w = z.kraft.werte
        let imax = 0, imin = 0
        for (let i = 1; i < w.length; i++) { if (w[i] > w[imax]) imax = i; if (w[i] < w[imin]) imin = i }
        const s_P = Math.max(Math.abs(w[imax]), Math.abs(w[imin]))
        const einheit = zv_kraft_einheit(z.kraft)
        const wert = (i: number) => myFormat(rein(w[i], s_P) * fk, 2, 3) + ' ' + einheit + ' (t = ' + fmt_t(z.t[i]) + ' s)'
        const name = zv_kraft_name(z.kraft).replace(/<tspan[^>]*>/g, '<sub>').replace(/<\/tspan>/g, '</sub>')
        absatz(msg('Aufgebrachte Last') + ' ' + name + ': ' + msg('max') + ' ' + wert(imax) + ', ' + msg('min') + ' ' + wert(imin))
    }

    // Diagramme wie im Kurvenkasten (nur PDF): u, dazu die Lagerkraftsummen, wenn sie sich mit der Zeit ändern
    bl.push({ art: 'diagramm', unten: 'u' })
    for (const [w, u] of [[z.Vx, 'Vx'], [z.Vz, 'Vz']] as [Float64Array, TZVUnten][]) {
        let lo = Infinity, hi = -Infinity
        for (const x of w) { if (x < lo) lo = x; if (x > hi) hi = x }
        if (hi - lo > 1e-6 * Math.max(s_F, 1e-12)) bl.push({ art: 'diagramm', unten: u })
    }

    // Extremwerte am Kontrollknoten, der Summen der Lagerkräfte und der Anregung, dazu die größten lokalen Extrema
    if (!z.tabellen_voll) {
        const reihen = zv_extrem_reihen(z)
        const extrem_von = (w: Float64Array): TExtrem => {
            const e: TExtrem = { max: w[0], tmax: z.t[0], min: w[0], tmin: z.t[0] }
            for (let i = 1; i < w.length; i++) {
                if (w[i] > e.max) { e.max = w[i]; e.tmax = z.t[i] }
                if (w[i] < e.min) { e.min = w[i]; e.tmin = z.t[i] }
            }
            return e
        }
        const format = (r: TZVExtremReihe) => {
            if (r.art === 'kraft') return fmt_F
            if (r.art === 'weg') return (x: number) => fmt_u(x, r.skala)
            return (x: number) => fmt_w(x, r.skala)
        }
        for (const r of reihen) {
            // Rundungsreste wie in den übrigen Tabellen
            if (r.name === 'ΣA<sub>x</sub>' || r.name === 'ΣA<sub>z</sub>') r.skala = s_F
            else if (r.lokal) r.skala = z.kontroll_richtung === 2 ? s_phi : s_u
            else r.skala = groesst(Array.from(r.werte))
        }

        titel = "<b>" + msg('Extremwerte im Zeitverlauf') + "</b>"
        const kopf: [string, string][] = [[msg('Größe'), msg('Verschiebung des Kontrollknotens, Summen der Lagerkräfte und Anregung')]]
        if (st) kopf.push(['stat.', msg('Anteil des statischen Ausgangszustands')])
        kopf.push(['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], ['min', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')])
        const zeilen: string[][] = []
        for (const r of reihen) {
            const f = format(r)
            const zeile = [html_als_text(r.name) + (r.einheit !== '' ? ' [' + r.einheit + ']' : '')]
            if (st) zeile.push(r.stat === null ? '-' : f(r.stat))
            zeile.push(...ext(extrem_von(r.werte), f, r.skala))
            zeilen.push(zeile)
        }
        tabelle(kopf, zeilen)

        // lokale Extrema: je Größe zwei Spalten, die Zeitpunkte sind verschieden
        const kopf_lokal: [string, string][] = []
        const spalten: string[][] = []
        const anzahl_text: string[] = []
        for (const r of reihen) {
            if (!r.lokal) continue
            const e = extrem_von(r.werte)
            if (e.max - e.min <= 1e-6 * r.skala) continue
            const alle = lokale_extrema(r.werte)
            if (alle.length === 0) continue
            const f = format(r)
            const auswahl = groesste_extrema(r.werte, alle, r.stat ?? 0.0, LOKALE_EXTREMA)
            kopf_lokal.push(['t&nbsp;[s]', msg('Zeitpunkt')], [r.name + '&nbsp;[' + r.einheit + ']', msg('lokales Maximum bzw. Minimum')])
            spalten.push(auswahl.map((i) => fmt_t(z.t[i])), auswahl.map((i) => f(r.werte[i])))
            anzahl_text.push(r.name + ': ' + alle.length)
        }
        if (spalten.length > 0) {
            titel = "<b>" + msg('Lokale Extrema') + "</b> (" + msg(str`je Größe die ${LOKALE_EXTREMA} größten, nach der Zeit geordnet`) + ")"
            const zeilen_lokal: string[][] = []
            for (let i = 0; i < LOKALE_EXTREMA; i++) {
                if (spalten.every((s) => i >= s.length)) break
                zeilen_lokal.push(spalten.map((s) => s[i] ?? ''))
            }
            tabelle(kopf_lokal, zeilen_lokal)
            let text = msg('Gefundene lokale Extrema') + ': ' + anzahl_text.join(', ') + '. '
                + msg(str`Schwankungen unter ${myFormat(EXTREMA_SCHWELLE * 100.0, 0, 1)} % des Bereichs zählen nicht.`)
            if (st) text += ' ' + msg('Die größten sind die mit dem größten Abstand zum Ausgangszustand.')
            absatz(text)
        }
    }

    // Zeitverlauf am Kontrollknoten
    if (z.tabellen_voll) {
        titel = "<b>" + msg('Zeitverlauf am Kontrollknoten') + "</b> (" + msg(str`jeder ${z.tabelle_k}. Zeitschritt`) + ")"
        const e = z.kontroll_richtung === 2 ? 'mrad' : 'mm'
        const kopf: [string, string][] = [['t&nbsp;[s]', msg('Zeit')]]
        if (z.agx) kopf.push(['a<sub>gx</sub>&nbsp;[m/s²]', msg('Bodenbeschleunigung in x')])
        if (z.agz) kopf.push(['a<sub>gz</sub>&nbsp;[m/s²]', msg('Bodenbeschleunigung in z')])
        if (z.ugx) kopf.push(['u<sub>gx</sub>&nbsp;[mm]', msg('Bodenverschiebung in x (Aufzeichnung)')])
        if (z.ugz) kopf.push(['u<sub>gz</sub>&nbsp;[mm]', msg('Bodenverschiebung in z (Aufzeichnung)')])
        if (z.f) kopf.push(['f', msg('Zeitfunktion der Kraftanregung')])
        kopf.push([zv_kontroll_text() + '&nbsp;[' + e + ']', msg('Verschiebung des Kontrollknotens relativ zum Boden')])
        kopf.push(['ΣA<sub>x</sub>&nbsp;[' + einheit_kraft + ']', msg('Summe der Lagerkräfte in globaler x-Richtung (positiv in negativer x-Richtung)')])
        kopf.push(['ΣA<sub>z</sub>&nbsp;[' + einheit_kraft + ']', msg('Summe der Lagerkräfte in globaler z-Richtung (positiv in negativer z-Richtung)')])
        const zeilen: string[][] = []
        const s_agx = groesst(Array.from(z.agx ?? [])), s_agz = groesst(Array.from(z.agz ?? []))
        const s_ugx = groesst(Array.from(z.ugx ?? [])), s_ugz = groesst(Array.from(z.ugz ?? [])), s_f = groesst(Array.from(z.f ?? []))
        for (let i = 0; i < z.t.length; i += z.tabelle_k) {
            const r = [fmt_t(z.t[i])]
            if (z.agx) r.push(fmt_w(z.agx[i], s_agx))
            if (z.agz) r.push(fmt_w(z.agz[i], s_agz))
            if (z.ugx) r.push(fmt_u(z.ugx[i], s_ugx))
            if (z.ugz) r.push(fmt_u(z.ugz[i], s_ugz))
            if (z.f) r.push(fmt_w(z.f[i], s_f))
            r.push(fmt_u(z.u_k[i], z.kontroll_richtung === 2 ? s_phi : s_u), fmt_F(z.Vx[i]), fmt_F(z.Vz[i]))
            zeilen.push(r)
        }
        tabelle(kopf, zeilen)
    }

    // Energiebilanz; linear modal ohne Differenz, sie wäre immer null
    if (z.energie) {
        const en = z.energie
        const mit_differenz = en.rest !== null
        const s_E = Math.max(en.E0, groesst(Array.from(en.kin)), groesst(Array.from(en.el)), groesst(Array.from(en.W)), groesst(Array.from(en.daempfung)), groesst(Array.from(en.federn ?? [])))
        const fmt_E = (E: number) => myFormat(rein(E, s_E) * fk, 3, 4)
        titel = "<b>" + msg('Energiebilanz') + "</b> ("
        if (en.rest !== null) titel += msg(str`größte Differenz ${myFormat(en.rest * 100.0, 2, 2)} % der größten Energie`) + ")"
        else titel += msg('Summe über die gerechneten Eigenformen, geht von selbst auf') + ")"
        const e = '&nbsp;[' + einheit_kraft + 'm]'
        const kopf: [string, string][] = [['t&nbsp;[s]', msg('Zeit')],
            ['E<sub>kin</sub>' + e, msg('kinetische Energie')],
            ['E<sub>el</sub>' + e, z.stoss ? msg('elastische Energie von Tragwerk, Federn und Kontakt') : msg('elastische Energie des Tragwerks und der Federn')],
            ['E<sub>D</sub>' + e, msg('von der Dämpfung bis zu diesem Zeitpunkt aufgenommene Energie')]]
        if (en.federn) kopf.push(['E<sub>hyst</sub>' + e, z.stoss ? msg('von nichtlinearen Federn und Stoßkörper bis zu diesem Zeitpunkt dissipierte Energie') : msg('von den nichtlinearen Federn bis zu diesem Zeitpunkt dissipierte Energie')])
        kopf.push(['E<sub>0</sub> + W' + e, z.stoss ? msg('Energie am Anfang (Bewegung des Stoßkörpers, Anfangsverformung) und Arbeit der Lasten und der Gravitation') : msg('Energie der Anfangsverformung und Arbeit der Lasten bzw. der Bodenbeschleunigung')])
        if (!z.direkt) {
            if (mit_differenz) kopf.push([msg('Differenz') + e, msg('E₀ + W − E_kin − E_el − E_D − E_hyst, Fehler durch den Zeitschritt bei den Federkräften')])
        }
        else if (en.federn) kopf.push([msg('Differenz') + e, msg('E₀ + W − E_kin − E_el − E_D − E_hyst, bei HHT-α die numerische Dämpfung')])
        else kopf.push([msg('Differenz') + e, msg('E₀ + W − E_kin − E_el − E_D, bei HHT-α die numerische Dämpfung')])
        const zeilen: string[][] = []
        // kurz: Größtwert und Stand am Ende
        if (!z.tabellen_voll) {
            kopf.length = 0
            kopf.push([msg('Energie') + e, msg('Energiebilanz')], ['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], [msg('Ende'), msg('Wert am Ende der Rechnung')])
            const anteile: [string, Float64Array, number][] = [['E_kin', en.kin, 0.0], ['E_el', en.el, 0.0], ['E_D', en.daempfung, 0.0]]
            if (en.federn) anteile.push(['E_hyst', en.federn, 0.0])
            anteile.push(['E_0 + W', en.W, en.E0])
            for (const [name, w, dazu] of anteile) {
                let imax = 0
                for (let i = 1; i < w.length; i++) if (w[i] > w[imax]) imax = i
                zeilen.push([name, fmt_E(w[imax] + dazu), fmt_t(z.t[imax]), fmt_E(w[w.length - 1] + dazu)])
            }
        }
        for (let i = 0; z.tabellen_voll && i < z.t.length; i += z.tabelle_k) {
            const zufuhr = en.E0 + en.W[i]
            const zeile = [fmt_t(z.t[i]), fmt_E(en.kin[i]), fmt_E(en.el[i]), fmt_E(en.daempfung[i])]
            let differenz = zufuhr - en.kin[i] - en.el[i] - en.daempfung[i]
            if (en.federn) {
                zeile.push(fmt_E(en.federn[i]))
                differenz -= en.federn[i]
            }
            zeile.push(fmt_E(zufuhr))
            if (mit_differenz) zeile.push(fmt_E(differenz))
            zeilen.push(zeile)
        }
        tabelle(kopf, zeilen)
        if (s_E > 0.0) bl.push({ art: 'diagramm', unten: 'E', feder: 0, nur_tab: true })
    }

    // Stoßkörper: Größtwerte, Kontakte und Diagramme
    if (z.stoss) {
        const w = z.stoss.werte
        absatz('<b>' + msg('Stoßkörper') + '</b>')
        for (const text of stoss_eingabe_text(z.stoss.eingabe)) absatz(text)
        absatz(msg('größte Kontaktkraft') + ' F<sub>max</sub> = ' + myFormat(w.F_max * fk, 2, 3) + ' ' + einheit_kraft + ' (t = ' + fmt_t(w.t_F_max) + ' s), '
            + msg('größte Eindrückung') + ' s<sub>max</sub> = ' + myFormat(w.s_max * 1000.0, 3, 3) + ' mm (t = ' + fmt_t(w.t_s_max) + ' s), '
            + msg('bleibende Eindrückung') + ' ' + myFormat(w.bleibend * 1000.0, 3, 3) + ' mm, ' + msg('dissipierte Energie') + ' ' + myFormat(w.E_diss * fk, 3, 4) + ' ' + einheit_kraft + 'm')
        const vergleich = stoss_handrechnung(z.stoss.eingabe)
        if (vergleich !== '') absatz(vergleich)
        absatz(msg('Zeitschritt bei Kontakt') + ': ' + myFormat(w.h, 0, 7) + ' s')
        titel = '<b>' + msg('Kontakte') + '</b> ' + msg('(Geschwindigkeit des Körpers in Stoßrichtung, aus allen Rechenschritten)')
        const kopf: [string, string][] = [['Nr', msg('Nummer des Kontakts')], ['t&nbsp;[s]', msg('Beginn')], [msg('Dauer') + '&nbsp;[ms]', msg('Dauer des Kontakts')],
            ['F<sub>max</sub>&nbsp;[' + einheit_kraft + ']', msg('größte Kontaktkraft')], ['s<sub>max</sub>&nbsp;[mm]', msg('größte Eindrückung')],
            [msg('Impuls') + '&nbsp;[' + einheit_kraft + 's]', msg('Kontaktkraft über die Zeit integriert')],
            [msg('v davor') + '&nbsp;[m/s]', msg('Geschwindigkeit am Beginn')], [msg('v danach') + '&nbsp;[m/s]', msg('Geschwindigkeit am Ende')]]
        const zeilen: string[][] = []
        const n = Math.min(w.kontakte.length, 40)
        for (let i = 0; i < n; i++) {
            const k = w.kontakte[i]
            zeilen.push([String(i + 1), myFormat(k.t0, 4, 5), myFormat(k.dauer * 1000.0, 2, 3) + (k.offen ? ' *' : ''), myFormat(k.F_max * fk, 2, 3),
                myFormat(k.s_max * 1000.0, 3, 3), myFormat(k.impuls * fk, 4, 4), myFormat(k.v_vor, 3, 4), myFormat(k.v_nach, 3, 4)])
        }
        if (zeilen.length > 0) tabelle(kopf, zeilen)
        if (w.kontakte.some((k) => k.offen)) absatz(msg('* am Ende der Rechnung noch in Kontakt'))
        if (w.n_kontakte > n) absatz(msg(str`${w.n_kontakte - n} weitere Kontakte nicht gezeigt`))
        if (zeilen.length > 0) {
            for (const u of ['KF', 'Kw', 'KH'] as TZVUnten[]) bl.push({ art: 'diagramm', unten: u, feder: 0 })
        }
    }

    // nichtlineare Federn (FNA): Verformung und Kraft im Sinn der Kennlinie, Zustand am Ende, Ereignisse
    if (z.federn.length > 0) {
        titel = "<b>" + msg('Nichtlineare Federn im Zeitverlauf') + "</b> " + msg('(Verformung und Kraft im Sinn der Kennlinie)')
        const nl_stat = !!z.statik?.nichtlinear
        const kopf: [string, string][] = [[msg('Stelle'), msg('Federgelenk (Stab, Schnittgröße) bzw. Knotenfeder')], [msg('Kennlinie'), msg('Name der Kennlinie')],
            [msg('Größe'), msg('Federverformung s, Federkraft F, bei M-N-Interaktion Normalkraft N')]]
        if (nl_stat) kopf.push(['stat.', msg('Wert im statischen Ausgangszustand')])
        kopf.push(['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')],
            ['min', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], [msg('Ende'), msg('Wert am Ende der Rechnung (bleibende Verformung)')],
            ['E<sub>hyst</sub>&nbsp;[' + einheit_kraft + 'm]', msg('dissipierte Arbeit der Feder: ∫F ds abzüglich der am Ende elastisch gespeicherten Energie')])
        const zeilen: string[][] = []
        for (const fe of z.federn) {
            const m = fe.art === 'M'
            const fs = (x: number) => myFormat(x * 1000.0, 3, 3)
            const ff = (x: number) => myFormat(x * fk, 2, 3)
            const ende = fe.s.length - 1
            const zs = [fe.name, fe.kennlinie, 's [' + (m ? 'mrad' : 'mm') + ']']
            const zf = [fe.name, fe.kennlinie, 'F [' + (m ? einheit_kraft + 'm' : einheit_kraft) + ']']
            if (nl_stat) { zs.push(fe.stat ? fs(fe.stat.s) : '-'); zf.push(fe.stat ? ff(fe.stat.F) : '-') }
            zs.push(fs(fe.s_ext.max), fmt_t(fe.s_ext.tmax), fs(fe.s_ext.min), fmt_t(fe.s_ext.tmin), fs(fe.s[ende]))
            zf.push(ff(fe.F_ext.max), fmt_t(fe.F_ext.tmax), ff(fe.F_ext.min), fmt_t(fe.F_ext.tmin), ff(fe.F[ende]))
            const fe_h = (x: number) => myFormat(Math.abs(x * fk) < 1e-9 ? 0.0 : x * fk, 3, 4)
            zs.push(fe_h(fe.E_hyst)); zf.push('')
            zeilen.push(zs, zf)
            if (fe.N && fe.N_ext) {
                const zn = [fe.name, fe.kennlinie, 'N [' + einheit_kraft + ']']
                if (nl_stat) zn.push(ff(fe.N[0]))
                zn.push(ff(fe.N_ext.max), fmt_t(fe.N_ext.tmax), ff(fe.N_ext.min), fmt_t(fe.N_ext.tmin), ff(fe.N[ende]), '')
                zeilen.push(zn)
            }
        }
        tabelle(kopf, zeilen)
        if (nl_stat) absatz(msg('Zustand im Ausgangszustand') + ': ' + z.federn.map((fe) => fe.name + ' ' + (fe.zustand_anfang || '-')).join('; '))
        absatz(msg('Zustand am Ende') + ': ' + z.federn.map((fe) => fe.name + ' ' + (fe.zustand_ende || '-')).join('; '))
        if (z.fna && z.fna.ereignisse.length > 0) {
            const ev = z.fna.ereignisse
            const n = Math.min(ev.length, 40)
            absatz(msg('Ereignisse') + ': ' + ev.slice(0, n).map((e) => 't = ' + fmt_t(e.t) + ' s ' + e.stelle + ' ' + e.zustand).join('; ')
                + (ev.length > n ? ' … ' + msg(str`(${ev.length - n} weitere)`) : ''))
        }
        // Diagramme je Feder (Hysterese F(s) und F(t)), höchstens 6, die mit der größten dissipierten Arbeit zuerst
        const folge = z.federn.map((fe, j) => ({ j, E: Math.abs(fe.E_hyst) })).sort((a, b) => b.E - a.E).slice(0, 6)
        if (z.federn.length > folge.length) absatz(msg(str`Diagramme der ${folge.length} Federn mit der größten dissipierten Arbeit (von ${z.federn.length})`))
        for (const { j } of folge) { bl.push({ art: 'diagramm', unten: 'H', feder: j }); bl.push({ art: 'diagramm', unten: 'F', feder: j }) }
    }

    // Extremwerte der Knotenverschiebungen, eine Zeile je Knoten und Größe
    {
        titel = "<b>" + msg('Extremwerte der Knotenverschiebungen') + "</b> " + msg('(relativ zum Boden, im Knoten-Koordinatensystem)')
        const namen = mit_phi ? [['u', 'mm'], ['w', 'mm'], ['φ', 'mrad']] : [['u', 'mm'], ['w', 'mm']]
        const kopf: [string, string][] = [['Node No', msg('Knotennummer')], [msg('Größe'), msg('Verschiebung bzw. Verdrehung')]]
        if (st) kopf.push(['stat.', msg('Anteil des statischen Ausgangszustands')])
        kopf.push(['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], ['min', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')])
        const zeilen: string[][] = []
        z.knoten.forEach((k, i) => {
            namen.forEach(([g, e], j) => {
                const sk = j === 2 ? s_phi : s_u
                zeilen.push([String(i + 1), g + ' [' + e + ']', ...(st ? [fmt_u(st.knoten[i][j], sk)] : []), ...ext(k[j], (x) => fmt_u(x, sk), sk)])
            })
        })
        tabelle(kopf, zeilen)
    }

    // Extremwerte der Lagerreaktionen, eine Zeile je Lager und Richtung
    {
        const namen = mit_phi ? [["Ax'", einheit_kraft], ["Az'", einheit_kraft], ['My', einheit_kraft + 'm']]
            : [["Ax'", einheit_kraft], ["Az'", einheit_kraft]]
        const zeilen: string[][] = []
        z.lager.forEach((l, i) => {
            namen.forEach(([g, e], j) => {
                const ex = l[j] as TExtrem | null
                if (!ex) return
                zeilen.push([String(i + 1), g + ' [' + e + ']', ...(st ? [fmt_F(st.lager[i][j])] : []), ...ext(ex, fmt_F, s_F)])
            })
        })
        if (zeilen.length > 0) {
            titel = "<b>" + msg('Extremwerte der Lagerreaktionen') + "</b> " + msg('im Knoten-Koordinatensystem')
            const kopf: [string, string][] = [['Node No', msg('Knotennummer')], [msg('Größe'), msg('Lagerreaktion')]]
            if (st) kopf.push(['stat.', msg('Anteil des statischen Ausgangszustands')])
            kopf.push(['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], ['min', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')])
            tabelle(kopf, zeilen)
        }
    }

    // Extremwerte der Stabendgrößen
    {
        titel = "<b>" + msg('Extremwerte der Stabendgrößen') + "</b>"
        const kopf: [string, string][] = [['El No', msg('Stabnummer')], [msg('Größe'), msg('Stabendgröße (Gleichgewichtsschnittgrößen, Konvention wie bei den Stabendkräften)')]]
        if (st) kopf.push(['stat.', msg('Anteil des statischen Ausgangszustands')])
        kopf.push(['max', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')], ['min', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')])
        const groessen = ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me']
        const zeilen: string[][] = []
        z.stab.forEach((s, ie) => {
            if (!el[ie]?.isActive) return
            const fachwerk = el[ie].neqe === 4
            for (let c = 0; c < 6; c++) {
                if ((fachwerk || !mit_phi) && (c === 2 || c === 5)) continue
                const e = c === 2 || c === 5 ? ' [' + einheit_kraft + 'm]' : ' [' + einheit_kraft + ']'
                zeilen.push([el_name(ie), groessen[c] + e, ...(st ? [fmt_F(st.stab[ie][c])] : []), ...ext(s[c], fmt_F, s_F)])
            }
        })
        tabelle(kopf, zeilen)
    }

    // Extremwerte der Schnittgrößen je Stab (größte und kleinste Werte der Hüllkurven, wie in der Grafik mit Zwischenstellen)
    if (!z.tabellen_voll) {
        titel = "<b>" + msg('Extremwerte der Schnittgrößen') + "</b> " + msg('(je Stab, größter und kleinster Wert der Hüllkurven)')
        const kopf: [string, string][] = [['El No', msg('Stabnummer')], [msg('Größe'), msg('Schnittgröße')],
            ['max', msg('Größtwert')], ['x&nbsp;[m]', msg('Stelle im Stab')], ['t&nbsp;[s]', msg('Zeitpunkt')],
            ['min', msg('Kleinstwert')], ['x&nbsp;[m]', msg('Stelle im Stab')], ['t&nbsp;[s]', msg('Zeitpunkt')]]
        const zeilen: string[][] = []
        for (const s of zv_stab_extrema(z)) {
            const namen: [number, string][] = [[2, 'M [' + einheit_kraft + 'm]'], [1, 'V [' + einheit_kraft + ']'], [0, 'N [' + einheit_kraft + ']']]
            for (const [c, name] of namen) {
                const e = s.werte[c]
                if (!e || (c > 0 && !mit_phi)) continue
                const w = ext(e, fmt_F, s_F)
                const x_max = w[1] === '-' ? '-' : myFormat(e.x_max, 2, 3)
                const x_min = w[3] === '-' ? '-' : myFormat(e.x_min, 2, 3)
                zeilen.push([s.name, name, w[0], x_max, w[1], w[2], x_min, w[3]])
            }
        }
        if (zeilen.length > 0) tabelle(kopf, zeilen)
    }

    // Hüllkurven der Schnittgrößen entlang der Stäbe (M, V, N), Zustandslinien nach Konvention I
    if (z.tabellen_voll) {
        const arten: [number, string, string][] = [[2, 'M', einheit_kraft + 'm'], [1, 'V', einheit_kraft], [0, 'N', einheit_kraft]]
        for (const [c, g, e] of arten) {
            if (c > 0 && !mit_phi) continue
            const zeilen: string[][] = []
            z.huelle.forEach((h, ie) => {
                if (!el[ie]?.isActive || h.x.length === 0) return
                if (c > 0 && el[ie].neqe === 4) return
                h.x.forEach((x, p) => {
                    if (h.zusatz[p]) return                  // Zwischenstellen nur für Grafik und Größtwerte
                    const r = [el_name(ie), myFormat(x, 2, 3)]
                    if (st) r.push(fmt_F(h.stat[p][c]))
                    r.push(...ext(h.werte[p][c], fmt_F, s_F))
                    zeilen.push(r)
                })
            })
            if (zeilen.length === 0) continue
            titel = "<b>" + msg(str`Hüllkurve ${g}`) + "</b> " + msg('(max/min über t an den Stellen der Zustandslinie)')
            const kopf: [string, string][] = [['El No', msg('Stabnummer')], ['x&nbsp;[m]', msg('Stelle im Stab')]]
            if (st) kopf.push(['stat.&nbsp;[' + e + ']', msg('Anteil des statischen Ausgangszustands')])
            kopf.push(['max ' + g + '&nbsp;[' + e + ']', msg('Größtwert')], ['t&nbsp;[s]', msg('Zeitpunkt')],
                ['min ' + g + '&nbsp;[' + e + ']', msg('Kleinstwert')], ['t&nbsp;[s]', msg('Zeitpunkt')])
            tabelle(kopf, zeilen)
        }
    }
    return bl
}
