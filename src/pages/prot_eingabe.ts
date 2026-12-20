import { hat_lastmassen, lastmassen_zeilen, summe_lastmassen } from './lastmassen';
import { el_name } from './elementnamen';
import { msg, str } from '@lit/localize';
import { el } from "./rechnen_system";
import { stadyn } from "./rechnen_optionen";
import { element as stab, node, nelem, nnodes, nelem_Balken, nnodalMass, nodalmass } from "./rechnen_zustand";
import { System } from "./globals";

import { nQuerschnittSets, querschnittset } from "./querschnitte"
import { schicht_qs_mit_ideell, schicht_qs_zeilen, SCHICHT_QS_HINWEIS } from "./schicht_qs_werte"
import { federkennlinien, einheit_federsteifigkeit, einheit_federkraft, fy_minus, kennlinie_typ_text, hat_interaktion, interaktion_text, polygon_text, TFederkennlinie } from "./federkennlinien";

import { testNumber, myFormat, write } from "./utility";

//---------------------------------------------------------------------------------------------------------------
export function prot_eingabe(iLastfall: number, newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------

    console.log("----------------- in prot_eingabe --------------------");

    if (iLastfall > 1) return newDiv;

    {
        const kopf = [
            "No",
            "x [m]",
            "z [m]",
            "L<sub>x</sub> <br> (kN/m)",
            "L<sub>z</sub> <br> (kN/m)",
            "L<sub>φ</sub> <br> (kNm/rad)",
            msg('Winkel')+" <br> [°]",
            "n<sub>x</sub>",
            "n<sub>z</sub>",
            "n<sub>φ</sub>",
        ];
        //const kopf2 = ['', '', '[cm²]', '[cm<sup>4</sup>]', '[N/mm²]', '-', '-', '[1/K]', '[kN/m³]'];
        const kopf_text = [
            msg("Nummer"),
            msg("Koordinate x"),
            msg("Koordinate z"),
            msg("Lagerung in x-Richtung"),
            msg("Lagerung in z-Richtung"),
            msg("Lagerung gegen Verdrehung"),
            msg("Lagerdrehung"),
            msg("Gleichungsnummer in x-Richtung"),
            msg("Gleichungsnummer in z-Richtung"),
            msg("Gleichungsnummer in phi-Richtung"),
        ];

        let tag = document.createElement("p"); // <p></p>
        let text = document.createTextNode("Knoten");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Knoten') + "</b>";
        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement; //TABLE??
        table.setAttribute("id", "id_table_ein_Knoten");
        table.setAttribute("class", "output_table_ein");

        table.style.border = "none";
        newDiv?.appendChild(table); //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();

        const row0 = thead.insertRow();

        // @ts-ignore
        let th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "";
        th0.colSpan = 7;
        row0.appendChild(th0);

        // @ts-ignore
        th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = msg('Freihheitsgrade');
        th0.title = msg("Nummern der Gleichungen");
        th0.setAttribute("class", "table_ein_cell_center");
        th0.colSpan = 3;
        row0.appendChild(th0);

        const row = thead.insertRow();

        for (let i = 0; i < 10; i++) {
            // @ts-ignore
            let th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = kopf[i];
            th0.title = kopf_text[i];
            th0.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th0);
        }

        for (let i = 0; i < nnodes; i++) {
            let newRow = table.insertRow(-1);
            let newCell, newText;
            newCell = newRow.insertCell(0); // Insert a cell in the row at index 0

            newText = document.createTextNode(String(i + 1)); // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_ein_cell_center");

            for (let ispalte = 1; ispalte < 10; ispalte++) {
                newCell = newRow.insertCell(ispalte);
                if (ispalte === 1) {
                    newText = document.createTextNode(myFormat(node[i].x, 3, 3));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 2) {
                    newText = document.createTextNode(myFormat(node[i].z, 3, 3));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 3) {
                    newText = document.createTextNode(myFormat(node[i].L_org[0], 0, 1));
                    newCell.style.minWidth = "5rem";
                } else if (ispalte === 4) {
                    newText = document.createTextNode(myFormat(node[i].L_org[1], 0, 1));
                    newCell.style.minWidth = "5rem";
                } else if (ispalte === 5) {
                    newText = document.createTextNode(myFormat(node[i].L_org[2], 0, 1));
                    newCell.style.minWidth = "5rem";
                } else if (ispalte === 6) newText = document.createTextNode(myFormat(node[i].phi, 0, 3));
                else {
                    let lager = 0;
                    if (ispalte === 7) lager = node[i].L[0] + 1;
                    else if (ispalte === 8) lager = node[i].L[1] + 1;
                    else if (ispalte === 9) lager = node[i].L[2] + 1;
                    else {
                    }
                    if (lager === 0) newText = document.createTextNode("-");
                    else newText = document.createTextNode(String(lager));
                    // else if (ispalte === 7) newText = document.createTextNode(myFormat(node[i].L[0], 0, 2));
                    // else if (ispalte === 8) newText = document.createTextNode(myFormat(node[i].L[1], 0, 2));
                    // else if (ispalte === 9) newText = document.createTextNode(myFormat(node[i].L[2], 0, 2));
                }

                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }

        const federn = knotenfeder_eingabe_zeilen();
        if (federn.length > 0) {
            const p = document.createElement("p");
            p.innerHTML = '<b>' + msg('Lagerfedern nichtlinear') + '</b> (' + msg('nur bei „Materialeigenschaften nichtlinear“') + ')<br>' + federn.join('<br>');
            newDiv?.appendChild(p);
        }
    }

    {
        const kopf = [
            "No",
            "Name",
            "A <br> [cm<sup>2</sup>]",
            "I<sub>y</sub> <br> [cm<sup>4</sup>]",
            msg('E-Modul') + " <br> [N/mm<sup>2</sup>]",
            "&nu; <br> -",
            "&kappa;<sub>&tau;</sub> <br> -",
            "&alpha;<sub>T</sub> <br> [1/K]",
            msg('Wichte')+" <br> [kN/m<sup>3</sup>]",
        ];
        //const kopf2 = ['', '', '[cm²]', '[cm<sup>4</sup>]', '[N/mm²]', '-', '-', '[1/K]', '[kN/m³]'];
        const kopf_text = [
            msg("Nummer"),
            msg("Querschnittsname"),
            msg("Querschnittsfläche"),
            msg("Trägheitsmoment"),
            msg("Elastizitätsmodul"),
            msg("Querdehnzahl"),
            msg("Schubkorrekturfaktor"),
            msg("Wärmeausdehnungskoeffizient"),
            msg("Wichte"),
        ];

        let tag = document.createElement("p"); // <p></p>
        let text = document.createTextNode("Querschnitte");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Querschnitte') + "</b>";
        newDiv?.appendChild(tag);

        // Schichtenquerschnitte: Werte im Ursprung, mit Bewehrung ideell (schicht_qs_werte.ts)
        const schicht_zeilen = schicht_qs_zeilen();
        const mit_ideell = schicht_qs_mit_ideell(schicht_zeilen);
        if (mit_ideell) {
            // zwei Spalten A_i, I_yi vor dem E-Modul
            kopf.splice(4, 0, "A<sub>i</sub> <br> [cm<sup>2</sup>]", "I<sub>yi</sub> <br> [cm<sup>4</sup>]");
            kopf_text.splice(4, 0, msg("ideelle Querschnittsfläche"), msg("ideelles Trägheitsmoment"));
        }

        const table = document.createElement("TABLE") as HTMLTableElement; //TABLE??
        table.setAttribute("id", "id_table_ein_querschnitte");
        table.setAttribute("class", "output_table_ein");

        table.style.border = "none";
        newDiv?.appendChild(table); //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row = thead.insertRow();

        for (let i = 0; i < kopf.length; i++) {
            // @ts-ignore
            let th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = kopf[i];
            th0.title = kopf_text[i];
            th0.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th0);
        }

        // const row2 = thead.insertRow();

        // for (let i = 0; i < 9; i++) {
        //     // @ts-ignore
        //     let th0 = table.tHead.appendChild(document.createElement("th"));
        //     th0.innerHTML = kopf2[i];
        //     th0.setAttribute("class", "table_ein_cell_center");
        //     row2.appendChild(th0);
        // }

        for (let i = 0; i < nQuerschnittSets; i++) {
            let newRow = table.insertRow(-1);
            let newCell, newText;
            newCell = newRow.insertCell(0); // Insert a cell in the row at index 0

            newText = document.createTextNode(String(i + 1)); // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_ein_cell_center");

            for (let ispalte = 1; ispalte <= 8; ispalte++) {
                newCell = newRow.insertCell(ispalte);
                if (ispalte === 1) newText = document.createTextNode(querschnittset[i].name);
                else if (ispalte === 2) {
                    newText = document.createTextNode(myFormat(querschnittset[i].area, 1, 2));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 3) {
                    if (querschnittset[i].Iy < 1) newText = document.createTextNode(myFormat(querschnittset[i].Iy, 1, 4, 1));
                    else newText = document.createTextNode(myFormat(querschnittset[i].Iy, 1, 1));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 4) {
                    newText = document.createTextNode(myFormat(querschnittset[i].emodul, 1, 1));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 5) {
                    newText = document.createTextNode(myFormat(querschnittset[i].querdehnzahl, 1, 2));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 6) {
                    newText = document.createTextNode(myFormat(querschnittset[i].schubfaktor, 0, 3));
                    newCell.style.minWidth = "4rem";
                } else if (ispalte === 7) {
                    newText = document.createTextNode(myFormat(querschnittset[i].alphaT, 1, 2, 1));
                    newCell.style.minWidth = "4rem";
                }
                //else if (ispalte === 7) { newText = document.createTextNode(String(Number.parseFloat(el[i].alphaT).toExponential())); newCell.style.minWidth = '4rem'; }
                else if (ispalte === 8) {
                    newText = document.createTextNode(myFormat(querschnittset[i].wichte, 1, 2));
                    newCell.style.minWidth = "4rem";
                } else {
                }
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
            if (mit_ideell) {
                // keine ideellen Werte
                for (let ispalte = 4; ispalte <= 5; ispalte++) {
                    newCell = newRow.insertCell(ispalte);
                    newCell.appendChild(document.createTextNode("-"));
                    newCell.setAttribute("class", "table_cell_right");
                }
            }
        }

        for (let j = 0; j < schicht_zeilen.length; j++) {
            const z = schicht_zeilen[j];
            const werte = [
                String(nQuerschnittSets + j + 1),
                z.name,
                myFormat(z.A, 1, 2),
                myFormat(z.I, 1, 1),
            ];
            if (mit_ideell) {
                if (z.Ai !== undefined && z.Ii !== undefined) {
                    werte.push(myFormat(z.Ai, 1, 2));
                    werte.push(myFormat(z.Ii, 1, 1));
                } else {
                    werte.push("-");
                    werte.push("-");
                }
            }
            werte.push(myFormat(z.E, 1, 1));
            werte.push("-");
            werte.push("-");
            werte.push(myFormat(z.alphaT, 1, 2, 1));
            werte.push(myFormat(z.wichte, 1, 2));
            const newRow = table.insertRow(-1);
            for (let ispalte = 0; ispalte < werte.length; ispalte++) {
                const newCell = newRow.insertCell(ispalte);
                newCell.appendChild(document.createTextNode(werte[ispalte]));
                if (ispalte === 0) {
                    newCell.setAttribute("class", "table_ein_cell_center");
                } else {
                    newCell.setAttribute("class", "table_cell_right");
                    newCell.style.minWidth = "4rem";
                }
            }
        }
        if (schicht_zeilen.length > 0) {
            const hinweis = document.createElement("p");
            hinweis.textContent = SCHICHT_QS_HINWEIS();
            newDiv?.appendChild(hinweis);
        }
    }

    if (System === 0 && federkennlinien.length > 0) {
        // Federkennlinien der Federgelenke
        let tag = document.createElement("p");
        tag.innerHTML = "<b>" + msg('Federkennlinien') + "</b>";
        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement;
        table.setAttribute("id", "id_table_ein_federkennlinien");
        table.setAttribute("class", "output_table_ein");
        table.style.border = "none";
        newDiv?.appendChild(table);

        const kopf = ["Name", msg('Art'), msg('Kennlinie'), "c", "F<sub>y+</sub>", "F<sub>y-</sub>"];
        const details = (k: TFederkennlinie) => k.typ === 'polygon' ? polygon_text(k, (x) => myFormat(x, 0, 4))
            : hat_interaktion(k) ? interaktion_text(k) : '';
        if (federkennlinien.some((k) => details(k) !== '')) kopf.push(msg('Polygon, M-N-Interaktion'));
        const row = table.createTHead().insertRow();
        for (const k of kopf) {
            const th = document.createElement("th");
            th.innerHTML = k;
            th.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th);
        }
        for (const k of federkennlinien) {
            const newRow = table.insertRow(-1);
            const ep = k.typ === 'elastoplastisch'
            const zellen = [k.name, k.art, kennlinie_typ_text(k), myFormat(k.c, 0, 2) + " " + einheit_federsteifigkeit(k.art),
                ep ? myFormat(k.Fy_plus, 0, 3) + " " + einheit_federkraft(k.art) : "-",
                ep ? myFormat(fy_minus(k), 0, 3) + " " + einheit_federkraft(k.art) : "-"];
            if (kopf.length > 6) zellen.push(details(k) || "-");
            zellen.forEach((z, i) => {
                const cell = newRow.insertCell(i);
                cell.appendChild(document.createTextNode(z));
                cell.setAttribute("class", i >= 3 && i <= 5 ? "table_cell_right" : "table_ein_cell_center");
            });
        }
    }

    let ne = 6
    if (System === 0) {
        for (let i = 0; i < nelem_Balken; i++) {
            if (el[i].neqeG > ne) ne = el[i].neqeG
        }
    } else if (System === 1) ne = 4;

    {
        let tag = document.createElement("p"); // <p></p>
        let text = document.createTextNode("xxx");
        tag.appendChild(text);
        tag.innerHTML = "<b>" + msg('Stabelemente') + "</b>";
        newDiv?.appendChild(tag);

        const table = document.createElement("TABLE") as HTMLTableElement; //TABLE??
        table.setAttribute("id", "id_table_ein_elemente");
        table.setAttribute("class", "output_table_ein");

        table.style.border = "none";
        newDiv?.appendChild(table); //appendChild() insert it in the document (table --> myTableDiv)

        const thead = table.createTHead();
        const row0 = thead.insertRow();

        // @ts-ignore
        let th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "";
        th0.title = msg("Stabnummer");
        //th0.setAttribute("class", "table_ein_cell_center");
        th0.colSpan = 4;
        row0.appendChild(th0);

        if (System === 0) {
            // @ts-ignore
            th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = msg('Gelenke');
            th0.title = msg('Gelenke');
            th0.setAttribute("class", "table_ein_cell_center");
            th0.colSpan = 6;
            row0.appendChild(th0);
        }
        // @ts-ignore
        th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "";
        row0.appendChild(th0);


        // @ts-ignore
        th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = msg('Inzidenzvektor');
        th0.title = msg("zeigt an, an welchen globalen Freiheitsgraden die 6 Elementfreiheitsgrade liegen, 0=starre Lagerung");
        th0.setAttribute("class", "table_ein_cell_center");
        th0.colSpan = ne;
        row0.appendChild(th0);

        const row = thead.insertRow();

        // @ts-ignore
        th0 = table.tHead.appendChild(document.createElement("th"));
        th0.innerHTML = "El No";
        th0.title = msg("Stabnummer");
        th0.setAttribute("class", "table_ein_cell_center");
        row.appendChild(th0);
        // @ts-ignore
        const th1 = table.tHead.appendChild(document.createElement("th"));
        th1.innerHTML = msg('Querschnitt');
        th1.title = msg("Querschnittsname");
        th1.setAttribute("class", "table_ein_cell_center");
        row.appendChild(th1);
        // @ts-ignore
        const th2 = table.tHead.appendChild(document.createElement("th"));
        th2.innerHTML = "nod a";
        th2.title = msg("globale Knotennummer am Elementanfang");
        th2.setAttribute("class", "table_ein_cell_center");
        row.appendChild(th2);
        // @ts-ignore
        const th3 = table.tHead.appendChild(document.createElement("th"));
        th3.innerHTML = "nod e";
        th3.title = msg("globale Knotennummer am Elementende");
        th3.setAttribute("class", "table_ein_cell_center");
        row.appendChild(th3);

        if (System === 0) {
            // @ts-ignore
            let th4 = table.tHead.appendChild(document.createElement("th"));
            th4.innerHTML = "N<sub>a</sub>";
            th4.title = msg("Normalkraftgelenk am Stabanfang");
            th4.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th4);
            // @ts-ignore
            let th5 = table.tHead.appendChild(document.createElement("th"));
            th5.innerHTML = "V<sub>a</sub>";
            th5.title = msg("Querkraftgelenk am Stabanfang");
            th5.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th5);
            // @ts-ignore
            let th6 = table.tHead.appendChild(document.createElement("th"));
            th6.innerHTML = "M<sub>a</sub>";
            th6.title = msg("Biegemomentgelenk am Stabanfang");
            th6.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th6);

            // @ts-ignore
            th4 = table.tHead.appendChild(document.createElement("th"));
            th4.innerHTML = "N<sub>e</sub>";
            th4.title = msg("Normalkraftgelenk am Stabende");
            th4.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th4);
            // @ts-ignore
            th5 = table.tHead.appendChild(document.createElement("th"));
            th5.innerHTML = "V<sub>e</sub>";
            th5.title = msg("Querkraftgelenk am Stabende");
            th5.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th5);
            // @ts-ignore
            th6 = table.tHead.appendChild(document.createElement("th"));
            th6.innerHTML = "M<sub>e</sub>";
            th6.title = msg("Biegemomentgelenk am Stabende");
            th6.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th6);
        }

        // @ts-ignore
        let th6 = table.tHead.appendChild(document.createElement("th"));
        th6.innerHTML = msg('Länge') + " [m]";
        th6.title = msg("Stablänge");
        th6.setAttribute("class", "table_ein_cell_center");
        row.appendChild(th6);



        for (let i = 1; i <= ne; i++) {
            // @ts-ignore
            th6 = table.tHead.appendChild(document.createElement("th"));
            th6.innerHTML = "lm(" + i + ")";
            th6.title = msg("Gleichungsnummer");
            th6.setAttribute("class", "table_ein_cell_center");
            row.appendChild(th6);
        }

        for (let i = 0; i < nelem_Balken; i++) {
            let newRow = table.insertRow(-1);
            let newCell, newText;
            newCell = newRow.insertCell(0); // Insert a cell in the row at index 0

            newText = document.createTextNode(el_name(i)); // Append a text node to the cell
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_ein_cell_center");

            let ispalte = 1;
            newCell = newRow.insertCell(ispalte);
            newText = document.createTextNode(String(stab[i].qname));
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            for (let j = 0; j < 2; j++) {
                ispalte++;
                newCell = newRow.insertCell(ispalte);
                newText = document.createTextNode(String(+stab[i].nod[j] + 1));
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }

            if (System === 0) {
                for (let j = 1; j <= 6; j++) {
                    newCell = newRow.insertCell(j + 3); // Insert a cell in the row at index 1
                    if (stab[i].gelenk[j - 1] === 0) {
                        newText = document.createTextNode("-");
                    } else if (stab[i].feder?.[j - 1]) {
                        newText = document.createTextNode(String(stab[i].feder[j - 1]));   // Federgelenk: Kennlinie
                    } else {
                        newText = document.createTextNode("ʘ");
                    }
                    newCell.appendChild(newText);
                    newCell.setAttribute("class", "table_cell_mitte");
                }
                ispalte = 10;
            } else {
                ispalte = 4
            }

            newCell = newRow.insertCell(ispalte);
            newText = document.createTextNode(myFormat(stab[i].sl, 3, 3));
            newCell.appendChild(newText);
            newCell.setAttribute("class", "table_cell_right");

            for (let j = 0; j < ne; j++) {
                ispalte++;
                newCell = newRow.insertCell(ispalte);
                if (j >= el[i].neqeG) newText = document.createTextNode("");
                else newText = document.createTextNode(String(+el[i].lm[j] + 1));
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }
    }

    if (stadyn > 0) {

        let sum_mass = 0.0
        let sum_theta = 0.0

        if (nnodalMass > 0) {

            let tag = document.createElement("p"); // <p></p>
            let text = document.createTextNode("xxx");
            tag.appendChild(text);
            tag.innerHTML = "<b>" + msg('Knotenmassen') + "</b>";
            newDiv?.appendChild(tag);

            const table = document.createElement("TABLE") as HTMLTableElement;
            table.setAttribute("id", "id_table_ein_knotenmassen");
            table.setAttribute("class", "output_table_ein");

            table.style.border = "none";
            newDiv?.appendChild(table);

            const thead = table.createTHead();
            const row0 = thead.insertRow();

            // @ts-ignore
            let th0 = table.tHead.appendChild(document.createElement("th"));
            th0.innerHTML = msg('Knoten');
            th0.title = msg("Knotennummer");
            th0.setAttribute("class", "table_ein_cell_center");
            row0.appendChild(th0);

            // @ts-ignore
            let th1 = table.tHead.appendChild(document.createElement("th"));
            th1.innerHTML = msg('Masse') + " [t]";
            th1.title = msg("Translationsmasse in Tonnen");
            th1.setAttribute("class", "table_ein_cell_center");
            row0.appendChild(th1);

            // @ts-ignore
            th1 = table.tHead.appendChild(document.createElement("th"));
            th1.innerHTML = "Theta [tm²]";
            th1.title = msg("Massenträgheitsmoment um y-Achse in t*m²");
            th1.setAttribute("class", "table_ein_cell_center");
            row0.appendChild(th1);

            for (let i = 0; i < nnodalMass; i++) {
                sum_mass += nodalmass[i].mass
                sum_theta += nodalmass[i].theta

                let newRow = table.insertRow(-1);
                let newCell, newText;
                newCell = newRow.insertCell(0); // Insert a cell in the row at index 0

                newText = document.createTextNode(String(+nodalmass[i].node + 1)); // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_ein_cell_center");

                newCell = newRow.insertCell(1); // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(nodalmass[i].mass, 0, 2)); // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");

                newCell = newRow.insertCell(2); // Insert a cell in the row at index 1
                newText = document.createTextNode(myFormat(nodalmass[i].theta, 0, 2)); // Append a text node to the cell
                newCell.appendChild(newText);
                newCell.setAttribute("class", "table_cell_right");
            }
        }

        let tag = document.createElement("p"); // <p></p>
        let text = document.createTextNode(" ");
        tag.appendChild(text);
        tag.innerHTML = "&nbsp;&nbsp;  " + msg('Summe der Knotenmassen') + " = " + myFormat(sum_mass, 1, 1) + ' [t]';
        newDiv?.appendChild(tag);

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode(" ");
        tag.appendChild(text);
        tag.innerHTML = "&nbsp;&nbsp;  " + msg('Summe der Massenträgheitsmomente') + " = " + myFormat(sum_theta, 1, 1) + ' [tm²]';
        newDiv?.appendChild(tag);

        sum_mass = 0.0
        for (let i = 0; i < nelem; i++) {
            sum_mass += el[i].mass_gesamt
        }

        tag = document.createElement("p"); // <p></p>
        text = document.createTextNode(" ");
        tag.appendChild(text);
        tag.innerHTML = "&nbsp;&nbsp;  " + msg('Summe der Elementmassen') + " = " + myFormat(sum_mass, 1, 2) + ' [t]';
        newDiv?.appendChild(tag);

        // Massen aus Lasten (Stufe 7)
        if (hat_lastmassen()) {
            const z = lastmassen_zeilen(el_name);
            const p = document.createElement("p");
            p.innerHTML = "<b>" + msg('Massen aus Lasten') + "</b> (" + msg('Lastfälle mit „liefert Masse“, veränderliche mit ψ_E = φ·ψ2') + ")";
            newDiv?.appendChild(p);
            const tabelle = (kopf: string[], zeilen: string[][]) => {
                const table = document.createElement("TABLE") as HTMLTableElement;
                table.setAttribute("class", "output_table_ein");
                table.style.border = "none";
                const row0 = table.createTHead().insertRow();
                for (const k of kopf) {
                    const th = document.createElement("th"); th.innerHTML = k; th.setAttribute("class", "table_ein_cell_center"); row0.appendChild(th);
                }
                for (const zeile of zeilen) {
                    const row = table.insertRow(-1);
                    zeile.forEach((t, j) => { const c = row.insertCell(j); c.textContent = t; c.setAttribute("class", j === 0 ? "table_ein_cell_center" : "table_cell_right"); });
                }
                newDiv?.appendChild(table);
            };
            if (z.knoten.length > 0) tabelle([msg('Knoten'), msg('Masse') + ' [t]'], z.knoten.map(([k, m]) => [k, myFormat(m, 2, 3)]));
            if (z.elemente.length > 0) tabelle([msg('Element'), msg('Massenbelegung') + ' [t/m]', msg('Masse') + ' [t]'],
                z.elemente.map(([n, mu, m]) => [n, myFormat(mu, 2, 3), myFormat(m, 2, 3)]));
            const q = document.createElement("p");
            q.innerHTML = "&nbsp;&nbsp;  " + msg('Summe der Massen aus Lasten') + " = " + myFormat(summe_lastmassen(), 1, 2) + ' [t]';
            newDiv?.appendChild(q);
        }

    }

    return newDiv;
}

// Lagerfedern für die Eingabeprotokolle, aus ausgabe.ts (V3.8.9)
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
