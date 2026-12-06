import { el_name } from './elementnamen';
import { msg, str } from '@lit/localize';
//import { app } from "./haupt"
import { myFormat } from './utility'

import {
    el,
    neigv,
    nodeDisp0Force,
    nelem,
    nnodes, node, laststeigerung, type TLaststeigerung,
    THIIO_flag,
    disp_print,
    lagerkraft,
    stabendkraefte,
    nodeDisp0,
    nelem_Balken,
    nelem_Federn,
    nNodeDisps,
    System,
    alpha_cr,
    ausgabe_gleichgewichtSG,
    dyn_neigv,
    dyn_omega,
    eigenform_print,
    nelem_koppelfedern,
    nkombinationen,
    nlastfaelle,
    disp_print_kombi,
    lagerkraefte_kombi,
    nelem_Balken_Bettung,
    matprop_flag,
    einheit_kraft,
    faktor_einheit_kraft,
} from "./rechnen";

import { prot_eingabe } from "./prot_eingabe"
import { sg_zeilen, marken_text, TZeile } from "./extremwerte"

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
    else tag.innerHTML = "<b>" + msg('Kombination') + " " + iLastfall + '</b>';

    newDiv?.appendChild(tag);

    if (!(THIIO_flag === 0 && matprop_flag === 0)) ausgabe_laststeigerung(newDiv, iLastfall - 1)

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

    //console.log("BBBBBBBBBBBBBBBBBBBB  nNodeDisps",nNodeDisps)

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

                // if (THIIO_flag === 1) {
                //     // @ts-ignore
                //     const th7 = table.tHead.appendChild(document.createElement("th"));
                //     th7.innerHTML = "&epsilon;";
                //     th7.title = "Stabkennzahl epsilon"
                //     th7.setAttribute("class", "table_cell_center");
                //     row.appendChild(th7);
                // }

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
    if (ls.kontroll_knoten < 0) return '-'
    return ['u', 'w', 'φ'][ls.kontroll_richtung] + ' ' + msg(str`Knoten ${ls.kontroll_knoten + 1}`)
}

//-----------------------------------------------------------------------------------------------------------
export function kurve_zeigen(ls: TLaststeigerung | null | undefined): ls is TLaststeigerung {
    //-------------------------------------------------------------------------------------------------------
    // Kurve nur, wenn die letzte Kombination der Kette mehr als einen Schritt hat
    return !!ls && kurve_laststeigerung(ls).length > 2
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
    // Schritte der letzten Kombination (der erste Kurvenpunkt ist der Ausgangszustand mit λ = 0)
    const letzte = ls.schritte.length > 0 ? ls.schritte[ls.schritte.length - 1].kombi : 0
    const nr0 = ls.schritte.findIndex((s) => s.kombi === letzte)
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const tooltip = (i: number) => {
        if (i === 0) return msg('Ausgangszustand') + ', λ = 0'
        const sch = ls.schritte[nr0 + i - 1]
        let t = msg('Schritt') + ' ' + (nr0 + i) + ': λ = ' + myFormat(sch.lambda, 3, 4) + ', ' + kontroll_text(ls) + ' = '
            + myFormat(sch.u * 1000.0, 3, 3) + ' ' + einheit
        if (sch.ereignisse.length > 0) t += '\n' + sch.ereignisse.join('\n')
        return esc(t)
    }
    const ende = kurve[kurve.length - 1]
    const ihoechst = kurve.reduce((im, k, i) => k.lambda > kurve[im].lambda + 1e-9 * Math.abs(k.lambda) ? i : im, 0)
    const hoechst = kurve[ihoechst]
    return `<svg ${svg_attribute} viewBox="0 0 ${B} ${H}" xmlns="http://www.w3.org/2000/svg">
        <line x1="${rl}" y1="${Y(0)}" x2="${B - rr}" y2="${Y(0)}" stroke="#888"/>
        <line x1="${X(0)}" y1="${ro}" x2="${X(0)}" y2="${H - ru}" stroke="#888"/>
        <polyline points="${pts}" fill="none" stroke="#1f5fbf" stroke-width="2"/>
        ${kurve.map((k, i) => `<circle class="kurvenpunkt" data-tip="${tooltip(i)}" cx="${X(k.u).toFixed(1)}" cy="${Y(k.lambda).toFixed(1)}" r="${i === kurve.length - 1 ? 4 : 2.5}"
            fill="${i === kurve.length - 1 ? '#d02020' : '#1f5fbf'}">${mit_title ? `<title>${tooltip(i)}</title>` : ''}</circle>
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
        <text x="${X(umax)}" y="${H - ru + 16}" text-anchor="middle" font-size="12">${myFormat(umax, 2, 2)}</text>
        <text x="${(B + rl) / 2}" y="${H - 6}" text-anchor="middle" font-size="13">${kontroll_text(ls)} [${einheit}]</text>
    </svg>`
}

//-----------------------------------------------------------------------------------------------------------
export function laststeigerung_ergebnistext(ls: TLaststeigerung): string[] {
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
        zelle('K' + sch.kombi, "table_cell_center")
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
export function ausfall_text(richtung: number, ausfall: number): string {
    //-------------------------------------------------------------------------------------------------------
    if (ausfall === 0) return '-'
    return ['u', 'w', 'φ'][richtung] + (ausfall < 0 ? ' < 0' : ' > 0')
}

//-----------------------------------------------------------------------------------------------------------
export function knotenfeder_eingabe_zeilen(): string[] {
    //-------------------------------------------------------------------------------------------------------
    // für die Eingabeprotokolle: Lagerfedern mit Kennlinie oder Ausfall, je Knoten eine Zeile
    const zeilen: string[] = []
    for (let i = 0; i < nnodes; i++) {
        const teile: string[] = []
        for (let j = 0; j < 3; j++) {
            const name = node[i].feder?.[j], aus = node[i].ausfall?.[j] ?? 0
            if (!name && aus === 0) continue
            let t = ["x'", "z'", 'φ'][j] + ': '
            if (name) t += msg('Kennlinie') + ' ' + name
            else if (node[i].L_org[j] === 1) t += msg('starr') + ', '
            if (name && aus !== 0) t += ', '
            if (aus !== 0) t += msg('fällt aus bei') + ' ' + ausfall_text(j, aus)
            teile.push(t)
        }
        if (teile.length > 0) zeilen.push(msg(str`Knoten ${i + 1}`) + ': ' + teile.join('; '))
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
        tag.innerHTML = "<b>" + msg('Kombination') + " " + iKomb + '</b>';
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
                tag.innerHTML = "<b>" + msg('Element') + " " + el_name(ielem) + "</b>" + " ,  " + msg('Kombination') + " " + iKomb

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

                // if (THIIO_flag === 1) {
                //     // @ts-ignore
                //     const th7 = table.tHead.appendChild(document.createElement("th"));
                //     th7.innerHTML = "&epsilon;";
                //     th7.title = "Stabkennzahl epsilon"
                //     th7.setAttribute("class", "table_cell_center_kombi");
                //     row.appendChild(th7);
                // }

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
export function dyn_ausgabe(newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------

    let i: number, j: number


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
    th1.innerHTML = msg('Periode') + " [sec]";
    th1.title = msg("Periode T in Sekunden")
    th1.setAttribute("class", "table_cell_center");
    row.appendChild(th1);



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

}
