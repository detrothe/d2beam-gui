import { komb_name, komb_titel } from './kombination_nl';
import { ersatzkraft_tabelle, vertikal_tabelle, vertikal_texte, ersatzkraft_texte, mit_sub } from './ersatzkraft_lastfall';
import { multimodal_bericht } from './multimodal';
import { verschiebung_bericht } from './stockwerk';
import { huelle_bericht, type THuelleTabelle, type THuelleZelle } from './umhuellende';
import { achs_marken, bau_zustand_text, dyn_N_text, keine_masse_text, knotenfeder_zeilen, kontroll_text, kurve_laststeigerung, kurve_neigung_zu_gross, kurve_zeit, zeit_achse, zeit_kurve_zeigen, laststeigerung_ergebnistext, modal_bericht, zeitverlauf_bericht, zeitverlauf_diagramme, zeitverlauf_hoehe, zeitverlauf_hysterese, zeitverlauf_eingabe_text, zeitverlauf_lasten_noetig } from "./ausgabe";
import { ausfall_text, knotenfeder_eingabe_zeilen } from "./prot_eingabe";
import { zv_erg } from "./zeitverlauf";
import { hat_schichtstaebe, hat_ideell_staebe, schicht_tabellen, SCHICHT_TITEL, DEHNUNG_TITEL, haupt_tabellen, haupt_werte, haupt_text, HAUPT_TITEL, HAUPT_HINWEIS,
  spann_tabellen, SPANN_TITEL, SPANN_HINWEIS, SPANN_HINWEIS_OHNE, SPANN_HINWEIS_ZEIT, SPANN_KOPF, spann_spalte_sp, spann_untertitel, spann_zeile_text,
  spann_grenz_tabelle, GRENZ_TITEL, GRENZ_KOPF, grenz_zeile_text } from "./ausgabe_schicht";
import { sg_zeilen, marken_text, TZeile } from "./extremwerte";
import { el_name } from './elementnamen';
import { msg } from '@lit/localize';
import { hat_lastmassen, lastmassen_zeilen, massen_bauablauf_hinweis, summe_lastmassen } from './lastmassen';
import { hat_lastfall_kategorien, kategorie, lastfall_kategorie, lastfall_masse, lastfall_phi, lastfall_psi, schneeregel_hinweis } from './lastfall_kategorien';
import { jsPDF } from "jspdf";
import { Canvg } from "canvg";


// @ts-ignore
import { font } from "../fonts/FreeSans-normal.js";
// @ts-ignore
import { fontBold } from "../fonts/FreeSans-bold.js";

import htmlToPdfmake from "html-to-pdfmake";
//import { tabQWerte, schnittgroesse, bezugswerte } from "./duennQ"

import { dyn_omega, dyn_N_name, dyn_keine_masse, eigenform_print, ersatz_erg, mm_erg } from "./rechnen_ergebnisse";
import { nelem_koppelfedern } from "./rechnen_system";
import { dyn_neigv } from "./rechnen_optionen";
import { stadyn, matprop_flag, zeitintegration, einflusslinien } from "./rechnen_optionen";
import { einfluss_auswertungstabelle, einfluss_erlaeuterung, einfluss_extremtabelle, einfluss_lasten_erlaeuterung, einfluss_lasten_text, einfluss_stellungen, einfluss_tabelle, einfluss_wert_text, lastrichtung_text } from "./einfluss_ausgabe";
import { einfluss_liste } from "./einflusslinien";
import { einfluss_bilder } from "./grafik";
import { nnodes, nelem, nnodalMass, nodalmass, nelem_Balken, nelem_Balken_Bettung } from "./rechnen_zustand";
import { System, app } from "./globals";
import {
  lastfall_bezeichnung,
  kombiTabelle_txt,
  kombiTabelle_eingabe,
} from "./rechnen";
import { disp_print, disp_print_kombi, lagerkraefte, lagerkraefte_kombi, alpha_cr, laststeigerung, bau_stab_status } from "./rechnen_ergebnisse";
import { neigv, ausgabe_gleichgewichtSG } from "./rechnen_optionen";
import { el, kombiTabelle } from "./rechnen_system";
import { THIIO_flag } from "./rechnen_optionen";
import {
    element as stab, node, nlastfaelle, nkombinationen, nloads, load, nstreckenlasten, ntemperaturlasten, neinzellasten, nvorspannungen, nspannschloesser, nversetzungen, neloads, eload
} from "./rechnen_zustand";

import { nQuerschnittSets, querschnittset } from "./querschnitte.js"
import { schicht_qs_mit_ideell, schicht_qs_zeilen, SCHICHT_QS_HINWEIS } from "./schicht_qs_werte"

import { myFormat } from "./utility";
import { federkennlinien, einheit_federsteifigkeit, einheit_federkraft, fy_minus, kennlinie_typ_text, hat_interaktion, interaktion_text, polygon_text } from "./federkennlinien";
import { unit_length_factor, current_unit_length } from "./einstellungen";

let lastFileHandlePDF = "documents";
let currentFilenamePDF = "d2beam.pdf";

const zeilenAbstand = 1.15;
let Seite = "Seite";

let doc: jsPDF;

let Seite_No: number;

class pdf_table {
  doc: jsPDF;
  spaltenbreite: number[];
  spalteRandLinks: number[];

  //----------------------------------------------------------------------------------------------
  constructor(doc: jsPDF, left: number, spaltenbreite: number[]) {
    //--------------------------------------------------------------------------------------------

    this.spalteRandLinks = Array(spaltenbreite.length);
    this.spaltenbreite = Array(spaltenbreite.length);
    this.doc = doc;

    this.spalteRandLinks[0] = left;
    this.spaltenbreite[0] = spaltenbreite[0];
    for (let i = 1; i < spaltenbreite.length; i++) {
      this.spalteRandLinks[i] = this.spalteRandLinks[i - 1] + spaltenbreite[i - 1];
      this.spaltenbreite[i] = spaltenbreite[i];
    }
  }

  //----------------------------------------------------------------------------------------------
  leftStart(ispalte: number, str: string, pos: String, padding = 0) {
    //--------------------------------------------------------------------------------------------

    let x = 0;
    let texWid = this.getHtmlWidth(str);
    if (pos === "left") {
      x = this.spalteRandLinks[ispalte] + padding;
    } else if (pos === "right") {
      x = this.spalteRandLinks[ispalte] + this.spaltenbreite[ispalte] - texWid - padding;
    } else {
      x = this.spalteRandLinks[ispalte] + this.spaltenbreite[ispalte] / 2 - texWid / 2;
    }
    return x;
  }

  //----------------------------------------------------------------------------------------------
  getHtmlWidth(text: string) {
    //--------------------------------------------------------------------------------------------

    let texWid = 0;

    const html = htmlToPdfmake(text) as any;

    const fs = this.doc.getFontSize();

    if (typeof html.length === "undefined") {
      texWid = this.doc.getTextWidth(text);
    } else {
      for (let i = 0; i < html.length; i++) {
        if (typeof html[i].nodeName === "undefined") {
          // einfacher Text
          texWid += this.doc.getTextWidth(html[i].text);
        } else if (html[i].nodeName === "SUB") {
          this.doc.setFontSize(fs - 3);
          texWid += this.doc.getTextWidth(html[i].text);
          this.doc.setFontSize(fs);
        } else if (html[i].nodeName === "SUP") {
          this.doc.setFontSize(fs - 3);
          texWid += this.doc.getTextWidth(html[i].text);
          this.doc.setFontSize(fs);
        }
      }
    }
    return texWid;
  }

  //----------------------------------------------------------------------------------------------
  htmlText(str: string, ispalte: number, pos: String, y: number, padding = 0) {
    //--------------------------------------------------------------------------------------------

    let x = this.leftStart(ispalte, str, pos, padding);

    htmlText(str, x, y);
  }
}

//----------------------------------------------------------------------------------------------
function htmlText(text: string, x: number, y: number) {
  //--------------------------------------------------------------------------------------------

  const html = htmlToPdfmake(text) as any;

  const fs = doc.getFontSize();

  let xx = x;
  let yy = y;

  if (typeof html.length === "undefined") {
    doc.text(html.text, xx, yy);
    return;
  }

  for (let i = 0; i < html.length; i++) {
    if (typeof html[i].nodeName === "undefined") {
      // einfacher Text
      doc.text(html[i].text, xx, yy);
      xx += doc.getTextWidth(html[i].text);
    } else if (html[i].nodeName === "SUB") {
      doc.setFontSize(fs - 3);
      doc.text(html[i].text, xx, yy + 1);
      xx += doc.getTextWidth(html[i].text);
      doc.setFontSize(fs);
    } else if (html[i].nodeName === "SUP") {
      doc.setFontSize(fs - 3);
      doc.text(html[i].text, xx, yy - 1);
      xx += doc.getTextWidth(html[i].text);
      doc.setFontSize(fs);
    }
  }
}

//----------------------------------------------------------------------------------------------
function neueZeile(yy: number, fs: number, anzahl = 1): number {
  //--------------------------------------------------------------------------------------------
  let y = yy + anzahl * zeilenAbstand * (fs * 0.352778);
  if (y > 270) {
    Seite_No++;
    doc.text(Seite + Seite_No, 100, 290);

    doc.addPage();
    y = 20;
  }
  return y;
}

//----------------------------------------------------------------------------------------------
function testSeite(yy: number, fs: number, anzahl: number, nzeilen: number): number {
  //--------------------------------------------------------------------------------------------
  const laenge = nzeilen * zeilenAbstand * (fs * 0.352778);
  if (laenge > 270) {
    // ganze Tabelle passt nicht auf eine Seite

    if (yy + (anzahl + 3) * zeilenAbstand * (fs * 0.352778) > 270) {
      // 3 Zeilen sollten mindestens unter Überschrift passen
      Seite_No++;
      doc.text(Seite + Seite_No, 100, 290);

      doc.addPage();
      return 20;
    } else {
      return yy + anzahl * zeilenAbstand * (fs * 0.352778);
    }
  }

  let y = yy + Math.min(laenge, 50); // wenn 5cm Platz auf Seite, sonst neue Seite anfangen
  console.log("y", y, nzeilen, laenge);
  if (y > 270) {
    Seite_No++;
    doc.text(Seite + Seite_No, 100, 290);

    doc.addPage();
    return 20;
  } else {
    return yy + anzahl * zeilenAbstand * (fs * 0.352778);
  }
}
//----------------------------------------------------------------------------------------------
function neueSeite(): number {
  //--------------------------------------------------------------------------------------------
  Seite_No++;
  doc.text(Seite + Seite_No, 100, 290);

  doc.addPage();
  return 20;
}

//----------------------------------------------------------------------------------------------
function letzteSeite() {
  //--------------------------------------------------------------------------------------------
  Seite_No++;
  doc.text(Seite + Seite_No, 100, 290);
}

//----------------------------------------------------------------------------------------------
export async function my_jspdf() {
  //--------------------------------------------------------------------------------------------


  console.log(" PDF eload", eload)

  let str: string, texWid: number;

  let fs1 = 15,
    fs = 11;
  const links = 20;

  const newLine = "\n";
  Seite_No = 0;
  Seite = msg('Seite');

  // Default export is a4 paper, portrait, using millimeters for units
  doc = new jsPDF();

  doc.addFileToVFS("freesans.ttf", font);
  doc.addFont("freesans.ttf", "freesans_normal", "normal");

  doc.addFileToVFS("freesansbold.ttf", fontBold);
  doc.addFont("freesansbold.ttf", "freesans_bold", "normal");

  doc.setFont("freesans_normal");
  doc.setFontSize(fs);
  let yy = 20;

  const elHaupt = document.getElementById('id_haupt');
  let shadow = elHaupt?.shadowRoot;
  if (shadow) {
    const txtarea = shadow.getElementById("freetext") as HTMLTextAreaElement

    console.log("textarea", txtarea.value);

    const txt = txtarea.value;
    if (txt.length > 0) {
      let bold = false;
      const myArray = txt.split(newLine);
      for (let i = 0; i < myArray.length; i++) {
        console.log("txt", i, myArray[i]);

        let indexA = myArray[i].indexOf("<b>");
        let indexE = myArray[i].indexOf("</b>");
        let txtL = "",
          txtM = "",
          txtR = "";

        if (indexA > 0) txtL = myArray[i].slice(0, indexA);
        if (indexA >= 0 && indexE > 0) txtM = myArray[i].slice(indexA + 3, indexE);

        if (indexA >= 0 && indexE === -1) {
          // Fett nur zeilenweise
          txtM = myArray[i].slice(indexA + 3, myArray[i].length);
          bold = true;
        } else if (indexA === -1 && indexE > 0) {
          txtM = myArray[i].slice(0, indexE);
          bold = false;
        }
        if (indexE >= 0) {
          txtR = myArray[i].slice(indexE + 4, myArray[i].length);
        }
        console.log("txtLMR", txtL + "|" + txtM + "|" + txtR + "|");
        console.log("IndexAE", indexA, indexE);
        let col = links;
        if (txtL.length > 0) {
          doc.setFont("freesans_normal");
          doc.text(txtL, col, yy);
          texWid = doc.getTextWidth(txtL);
          col += texWid;
        }
        if (txtM.length > 0) {
          doc.setFont("freesans_bold");
          doc.text(txtM, col, yy);
          texWid = doc.getTextWidth(txtM);
          col += texWid;
        }
        if (txtR.length > 0) {
          doc.setFont("freesans_normal");
          doc.text(txtR, col, yy);
        }
        if (indexA === -1 && indexE === -1) {
          if (bold) doc.setFont("freesans_bold");
          else doc.setFont("freesans_normal");
          doc.text(myArray[i], links, yy);
        }

        yy = neueZeile(yy, fs, 1);
      }
    }
    yy = neueZeile(yy, fs, 1);

    doc.setFont("freesans_bold");
    doc.setFontSize(fs1);

    doc.text(msg('Ebenes Stabwerk d2beam'), links, yy);

    doc.setFontSize(fs); // in points
    doc.setFont("freesans_bold");

    yy = neueZeile(yy, fs, 2);
    doc.text(msg('Eingabeprotokoll'), links, yy);

    yy = neueZeile(yy, fs1, 1);
    doc.setFont("freesans_normal");

    {
      const nzeilen = nnodes; // Knoten

      yy = testSeite(yy, fs1, 1, 4 + nzeilen);
      doc.text(msg('Knotenkoordinaten und Lager'), links, yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs, 2);

      let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 23, 23, 23, 25]);

      el_table_nodes.htmlText("No", 0, "left", yy);
      el_table_nodes.htmlText("x [" + current_unit_length + "]", 1, "center", yy);
      el_table_nodes.htmlText("z [" + current_unit_length + "]", 2, "center", yy);
      el_table_nodes.htmlText("L<sub>x</sub> [kN/m]", 3, "center", yy);
      el_table_nodes.htmlText("L<sub>z</sub> [kN/m]", 4, "center", yy);
      if (System === 0) {
        el_table_nodes.htmlText("L<sub>φ</sub> (kNm/m)", 5, "center", yy);
        el_table_nodes.htmlText(msg('Winkel') + " [°]", 6, "center", yy);
      } else {
        el_table_nodes.htmlText(msg('Winkel') + " [°]", 5, "center", yy);
      }

      doc.setFontSize(fs);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs1, 1);

      for (let i = 0; i < nzeilen; i++) {
        el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);

        str = myFormat(node[i].x * unit_length_factor, 2, 2);
        el_table_nodes.htmlText(str, 1, "right", yy, 5);

        str = myFormat(node[i].z * unit_length_factor, 2, 2);
        el_table_nodes.htmlText(str, 2, "right", yy, 5);

        if (System === 0) {
          for (let j = 0; j < 3; j++) {
            if (node[i].L_org[j] === 1) str = msg('starr');
            else if (node[i].L_org[j] === 0) str = "-";
            else str = myFormat(node[i].L_org[j], 0, 1);

            el_table_nodes.htmlText(str, 3 + j, "center", yy);
          }

          str = myFormat(node[i].phi, 1, 2);
          el_table_nodes.htmlText(str, 6, "center", yy);
        } else {
          for (let j = 0; j < 2; j++) {
            if (node[i].L_org[j] === 1) str = msg('starr');
            else if (node[i].L_org[j] === 0) str = "-";
            else str = myFormat(node[i].L_org[j], 0, 1);

            el_table_nodes.htmlText(str, 3 + j, "center", yy);
          }

          str = myFormat(node[i].phi, 1, 2);
          el_table_nodes.htmlText(str, 5, "center", yy);

        }
        yy = neueZeile(yy, fs1, 1);
      }

      const federn = knotenfeder_eingabe_zeilen();
      if (federn.length > 0) {
        yy = testSeite(yy, fs1, 1, 2 + federn.length);
        doc.setFont("freesans_bold");
        doc.text(msg('Lagerfedern nichtlinear') + ' (' + msg('nur bei „Materialeigenschaften nichtlinear“') + ')', links, yy);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);
        for (const z of federn) {
          doc.text(z, links, yy);
          yy = neueZeile(yy, fs1, 1);
        }
      }
    }

    {
      const nzeilen = nQuerschnittSets; // Querschnitte
      const schicht_zeilen = schicht_qs_zeilen(); // Schichtenquerschnitte, Werte im Ursprung
      const mit_ideell = schicht_qs_mit_ideell(schicht_zeilen); // dann zwei Spalten A_i, I_yi vor dem E-Modul
      // Spaltennummern ab dem E-Modul
      let sp = 4;
      if (mit_ideell) sp = 6;

      yy = testSeite(yy, fs1, 1, 4 + nzeilen + schicht_zeilen.length);
      doc.text(msg('Querschnitte'), links, yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs, 2);

      let breiten = [5, 30, 20, 25, 20, 15, 15, 20, 20];
      if (mit_ideell) breiten = [5, 30, 17, 20, 17, 20, 17, 10, 10, 13, 13];
      let el_table_nodes = new pdf_table(doc, links, breiten);

      el_table_nodes.htmlText("", 0, "left", yy);
      el_table_nodes.htmlText("", 1, "center", yy);
      el_table_nodes.htmlText("A", 2, "center", yy);
      el_table_nodes.htmlText("I<sub>y</sub>", 3, "center", yy);
      if (mit_ideell) {
        el_table_nodes.htmlText("A<sub>i</sub>", 4, "center", yy);
        el_table_nodes.htmlText("I<sub>yi</sub>", 5, "center", yy);
      }
      el_table_nodes.htmlText(msg('E-Modul'), sp, "center", yy);
      el_table_nodes.htmlText("ν", sp + 1, "center", yy);
      el_table_nodes.htmlText("κ<sub>τ</sub>", sp + 2, "center", yy);
      el_table_nodes.htmlText("α<sub>T</sub>", sp + 3, "center", yy);
      el_table_nodes.htmlText(msg('Wichte'), sp + 4, "center", yy);
      yy = neueZeile(yy, fs, 1);

      el_table_nodes.htmlText("No", 0, "left", yy);
      el_table_nodes.htmlText("Name", 1, "center", yy);
      el_table_nodes.htmlText("[cm<sup>2</sup>]", 2, "center", yy);
      el_table_nodes.htmlText("[cm<sup>4</sup>]", 3, "center", yy);
      if (mit_ideell) {
        el_table_nodes.htmlText("[cm<sup>2</sup>]", 4, "center", yy);
        el_table_nodes.htmlText("[cm<sup>4</sup>]", 5, "center", yy);
      }
      el_table_nodes.htmlText("[N/mm<sup>2</sup>]", sp, "center", yy);
      el_table_nodes.htmlText("-", sp + 1, "center", yy);
      el_table_nodes.htmlText("-", sp + 2, "center", yy);
      el_table_nodes.htmlText("[1/K]", sp + 3, "center", yy);
      el_table_nodes.htmlText("[kN/m<sup>3</sup>]", sp + 4, "center", yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs1, 1);

      for (let i = 0; i < nzeilen; i++) {
        el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
        el_table_nodes.htmlText(querschnittset[i].name, 1, "center", yy);

        str = myFormat(querschnittset[i].area, 1, 2);
        el_table_nodes.htmlText(str, 2, "right", yy, 5);

        str = myFormat(querschnittset[i].Iy, 1, 1);
        el_table_nodes.htmlText(str, 3, "right", yy, 5);

        if (mit_ideell) {
          el_table_nodes.htmlText("-", 4, "right", yy, 5);
          el_table_nodes.htmlText("-", 5, "right", yy, 5);
        }

        str = myFormat(querschnittset[i].emodul, 1, 1);
        el_table_nodes.htmlText(str, sp, "right", yy, 2);

        str = myFormat(querschnittset[i].querdehnzahl, 1, 2);
        el_table_nodes.htmlText(str, sp + 1, "right", yy, 5);

        str = myFormat(querschnittset[i].schubfaktor, 0, 3);
        el_table_nodes.htmlText(str, sp + 2, "right", yy, 5);

        str = myFormat(querschnittset[i].alphaT, 1, 6, 1);
        el_table_nodes.htmlText(str, sp + 3, "right", yy, 5);

        str = myFormat(querschnittset[i].wichte, 1, 2);
        el_table_nodes.htmlText(str, sp + 4, "right", yy, 5);

        yy = neueZeile(yy, fs1, 1);
      }

      for (let j = 0; j < schicht_zeilen.length; j++) {
        const z = schicht_zeilen[j];
        el_table_nodes.htmlText(String(nzeilen + j + 1), 0, "center", yy);
        el_table_nodes.htmlText(z.name, 1, "center", yy);
        el_table_nodes.htmlText(myFormat(z.A, 1, 2), 2, "right", yy, 5);
        el_table_nodes.htmlText(myFormat(z.I, 1, 1), 3, "right", yy, 5);
        if (mit_ideell) {
          if (z.Ai !== undefined && z.Ii !== undefined) {
            el_table_nodes.htmlText(myFormat(z.Ai, 1, 2), 4, "right", yy, 5);
            el_table_nodes.htmlText(myFormat(z.Ii, 1, 1), 5, "right", yy, 5);
          } else {
            el_table_nodes.htmlText("-", 4, "right", yy, 5);
            el_table_nodes.htmlText("-", 5, "right", yy, 5);
          }
        }
        el_table_nodes.htmlText(myFormat(z.E, 1, 1), sp, "right", yy, 2);
        el_table_nodes.htmlText("-", sp + 1, "right", yy, 5);
        el_table_nodes.htmlText("-", sp + 2, "right", yy, 5);
        el_table_nodes.htmlText(myFormat(z.alphaT, 1, 6, 1), sp + 3, "right", yy, 5);
        el_table_nodes.htmlText(myFormat(z.wichte, 1, 2), sp + 4, "right", yy, 5);
        yy = neueZeile(yy, fs1, 1);
      }
      if (schicht_zeilen.length > 0) {
        doc.setFontSize(fs - 1);
        for (const zeile of doc.splitTextToSize(SCHICHT_QS_HINWEIS(), 180) as string[]) {
          yy = testSeite(yy, fs, 1, 1);
          doc.text(zeile, links, yy);
          yy = neueZeile(yy, fs, 1);
        }
        doc.setFontSize(fs);
      }
    }

    // Federkennlinien

    if (System === 0 && federkennlinien.length > 0) {
      yy = testSeite(yy, fs1, 1, 4 + federkennlinien.length);
      doc.text(msg('Federkennlinien'), links, yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs, 2);
      const tab = new pdf_table(doc, links, [26, 10, 40, 42, 28, 28]);
      tab.htmlText("Name", 0, "center", yy);
      tab.htmlText(msg('Art'), 1, "center", yy);
      tab.htmlText(msg('Kennlinie'), 2, "center", yy);
      tab.htmlText("c", 3, "center", yy);
      tab.htmlText("F<sub>y+</sub>", 4, "center", yy);
      tab.htmlText("F<sub>y-</sub>", 5, "center", yy);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs1, 1);
      for (const k of federkennlinien) {
        tab.htmlText(k.name, 0, "center", yy);
        tab.htmlText(k.art, 1, "center", yy);
        tab.htmlText(kennlinie_typ_text(k), 2, "center", yy);
        tab.htmlText(myFormat(k.c, 0, 2) + " " + einheit_federsteifigkeit(k.art), 3, "right", yy, 5);
        if (k.typ === 'elastoplastisch') {
          tab.htmlText(myFormat(k.Fy_plus, 0, 3) + " " + einheit_federkraft(k.art), 4, "right", yy, 5);
          tab.htmlText(myFormat(fy_minus(k), 0, 3) + " " + einheit_federkraft(k.art), 5, "right", yy, 5);
        }
        yy = neueZeile(yy, fs1, 1);
      }
      // M-N-Interaktion je Kennlinie als Zeile unter der Tabelle
      for (const k of federkennlinien) {
        const t = k.typ === 'polygon' ? polygon_text(k, (x) => myFormat(x, 0, 4))
          : hat_interaktion(k) ? interaktion_text(k).replace("M-N: ", msg("M-N-Interaktion") + " ") : '';
        if (!t) continue;
        for (const z of doc.splitTextToSize(k.name + ": " + t, 175) as string[]) {
          doc.text(z, links, yy);
          yy = neueZeile(yy, fs, 1);
        }
      }
    }

    // Elemente

    {
      const nzeilen = nelem;

      yy = testSeite(yy, fs1, 1, 4 + nzeilen);
      doc.text(msg('Elementdaten'), links, yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs, 2);

      if (System === 0) {
        let el_table = new pdf_table(doc, links, [75, 60, 18, 18]);
        el_table.htmlText("", 0, "center", yy);
        el_table.htmlText(msg('Gelenke'), 1, "center", yy);
        el_table.htmlText("k<sub>0</sub>", 2, "center", yy);
        el_table.htmlText("k<sub>1</sub>", 3, "center", yy);
        yy = neueZeile(yy, fs, 1);
      }

      let el_table = new pdf_table(doc, links, [10, 35, 15, 15, 10, 10, 10, 10, 10, 10, 18, 18]);

      el_table.htmlText("No", 0, "left", yy);
      el_table.htmlText(msg('Querschnitt'), 1, "center", yy);
      el_table.htmlText("nod a", 2, "center", yy);
      el_table.htmlText("nod e", 3, "center", yy);
      if (System === 0) {
        el_table.htmlText("Na", 4, "center", yy);
        el_table.htmlText("Va", 5, "center", yy);
        el_table.htmlText("Ma", 6, "center", yy);
        el_table.htmlText("Ne", 7, "center", yy);
        el_table.htmlText("Ve", 8, "center", yy);
        el_table.htmlText("Me", 9, "center", yy);
        el_table.htmlText("[kN/m²]", 10, "center", yy);
        el_table.htmlText("[kN]", 11, "center", yy);
      }
      doc.setFontSize(fs);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs, 1);

      for (let i = 0; i < nzeilen; i++) {
        el_table.htmlText(el_name(i), 0, "center", yy);
        let qname = String(stab[i].qname);
        if (stab[i].qname_ende !== '') qname += ' – ' + stab[i].qname_ende;          // Voute
        el_table.htmlText(qname, 1, "center", yy);
        el_table.htmlText(String(+stab[i].nod[0] + 1), 2, "center", yy);
        el_table.htmlText(String(+stab[i].nod[1] + 1), 3, "center", yy);

        if (System === 0) {
          for (let j = 0; j < 6; j++) {
            if (stab[i].gelenk[j] === 0) {
              el_table.htmlText("-", j + 4, "center", yy);
            } else if (stab[i].feder?.[j]) {
              el_table.htmlText("ʘF", j + 4, "center", yy);      // Federgelenk, Kennlinie in der Liste darunter
            } else {
              el_table.htmlText("ʘ", j + 4, "center", yy);
            }
          }
          if (stab[i].k_0 > 0.0) {
            el_table.htmlText(myFormat(stab[i].k_0, 1, 2, 1), 10, "center", yy);
          }
          if (stab[i].k_1 !== 0.0) {
            el_table.htmlText(myFormat(stab[i].k_1, 1, 2, 1), 11, "center", yy);
          }
        }

        yy = neueZeile(yy, fs1, 1);
      }

      // Federgelenke: Kennlinie je Gelenk (passt nicht in die schmalen Gelenkspalten)
      if (System === 0) {
        const liste: string[] = [];
        for (let i = 0; i < nzeilen; i++) {
          for (let j = 0; j < 6; j++) {
            const name = stab[i].feder?.[j];
            if (stab[i].gelenk[j] !== 0 && name) liste.push(el_name(i) + " " + ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me'][j] + ": " + name);
          }
        }
        if (liste.length > 0) {
          doc.setFont("freesans_normal");
          doc.setFontSize(fs);
          const zeilen = doc.splitTextToSize(msg('ʘF = Federgelenk') + ";  " + liste.join(",  "), 180) as string[];
          for (const z of zeilen) {
            doc.text(z, links, yy);
            yy = neueZeile(yy, fs, 1);
          }
        }
      }

    }

    // Koppelfedern

    if (System === 0 && nelem_koppelfedern > 0) {

      const nzeilen = nelem_koppelfedern;

      yy = testSeite(yy, fs1, 1, 4 + nzeilen);
      if (app.browserLanguage == "de") {
        doc.text("Koppelfedern", links, yy);
      } else {
        doc.text("Spring data", links, yy);
      }
      let str: string;

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs, 2);

      let el_table = new pdf_table(doc, links, [10, 15, 15, 23, 23, 23, 23, 23, 23]);
      console.log("el_table", el_table);

      el_table.htmlText("", 0, "left", yy);
      el_table.htmlText("", 1, "center", yy);
      el_table.htmlText("", 2, "center", yy);

      el_table.htmlText("k<sub>x</sub>", 3, "center", yy);
      el_table.htmlText("f<sub>x.plast</sub>", 4, "center", yy);
      el_table.htmlText("k<sub>z</sub>", 5, "center", yy);
      el_table.htmlText("f<sub>z.plast</sub>", 6, "center", yy);
      el_table.htmlText("k<sub>φ</sub>", 7, "center", yy);
      el_table.htmlText("m<sub>φ.plast</sub>", 8, "center", yy);

      yy = neueZeile(yy, fs, 1);

      el_table.htmlText("No", 0, "left", yy);
      el_table.htmlText("nod a", 1, "center", yy);
      el_table.htmlText("nod e", 2, "center", yy);

      el_table.htmlText("[kN/m]", 3, "center", yy);
      el_table.htmlText("[kN]", 4, "center", yy);
      el_table.htmlText("[kN/m]", 5, "center", yy);
      el_table.htmlText("[kN]", 6, "center", yy);
      el_table.htmlText("[kNm/rad]", 7, "center", yy);
      el_table.htmlText("[kNm]", 8, "center", yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs, 1);

      let ielem = nelem_Balken

      for (let i = 0; i < nzeilen; i++) {
        el_table.htmlText(String(+i + 1), 0, "center", yy);
        el_table.htmlText(String(+stab[ielem].nod[0] + 1), 1, "center", yy);
        el_table.htmlText(String(+stab[ielem].nod[1] + 1), 2, "center", yy);

        for (let j = 0; j < 6; j++) {
          str = myFormat(stab[ielem].mat_koppelfeder[j], 1, 5, 1);
          el_table.htmlText(str, j + 3, "center", yy);
        }

        ielem++;
        yy = neueZeile(yy, fs1, 1);
      }

    }


    //   Knotenmassen

    let sum_mass = 0.0
    let sum_theta = 0.0

    if ((stadyn > 0) && (nnodalMass > 0)) {

      yy = testSeite(yy, fs, 1, 5);
      doc.setFont("freesans_bold");
      doc.text(msg('Knotenmassen'), links, yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_bold");
      yy = neueZeile(yy, fs1, 1);
      let el_table = new pdf_table(doc, links, [20, 20, 30]);
      el_table.htmlText("Node No", 0, "left", yy);
      el_table.htmlText(msg('Masse') + " [t]", 1, "center", yy);
      if (System === 0) el_table.htmlText("Theta [tm²]", 2, "center", yy);

      doc.setFontSize(fs);
      doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs, 1);

      for (let i = 0; i < nnodalMass; i++) {
        sum_mass += nodalmass[i].mass
        sum_theta += nodalmass[i].theta

        el_table.htmlText(String(+nodalmass[i].node + 1), 0, "center", yy);
        el_table.htmlText(myFormat(nodalmass[i].mass, 1, 2), 1, "right", yy, 5);
        if (System === 0) el_table.htmlText(myFormat(nodalmass[i].theta, 1, 2), 2, "right", yy, 10);
        yy = neueZeile(yy, fs, 1);
      }

    }

    if (stadyn > 0) {

      yy = testSeite(yy, fs, 1, 4);
      doc.setFont("freesans_normal");
      doc.text(msg('Summe der Knotenmassen') + " = " + myFormat(sum_mass, 1, 1) + ' [t]', links, yy);
      yy = neueZeile(yy, fs, 1);
      doc.text(msg('Summe der Massenträgheitsmomente') + " = " + myFormat(sum_theta, 1, 1) + ' [tm²]', links, yy);

      sum_mass = 0.0
      for (let i = 0; i < nelem; i++) {
        sum_mass += el[i].mass_gesamt
      }

      yy = neueZeile(yy, fs, 1);
      doc.text(msg('Summe der Elementmassen') + " = " + myFormat(sum_mass, 1, 2) + ' [t]', links, yy);
      yy = neueZeile(yy, fs, 1);

      // Massen aus Lasten (Stufe 7)
      if (hat_lastmassen()) {
        const z = lastmassen_zeilen(el_name);
        yy = neueZeile(yy, fs, 1);
        yy = testSeite(yy, fs1, 1, 6 + z.knoten.length + z.elemente.length);
        yy = pdf_absatz('<b>' + msg('Massen aus Lasten') + '</b> (' + msg('Lastfälle mit „liefert Masse“, veränderliche mit ψ_E = φ·ψ2') + ')', yy, links, fs);
        if (z.knoten.length > 0) {
          doc.setFont("freesans_bold");
          let tab = new pdf_table(doc, links, [20, 25]);
          tab.htmlText(msg('Knoten'), 0, "center", yy);
          tab.htmlText(msg('Masse') + " [t]", 1, "center", yy);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);
          for (const [k, m] of z.knoten) {
            tab.htmlText(k, 0, "center", yy);
            tab.htmlText(myFormat(m, 2, 3), 1, "right", yy, 5);
            yy = neueZeile(yy, fs, 1);
          }
        }
        if (z.elemente.length > 0) {
          yy = testSeite(yy, fs, 1, 2 + z.elemente.length);
          doc.setFont("freesans_bold");
          let tab = new pdf_table(doc, links, [20, 35, 25]);
          tab.htmlText(msg('Element'), 0, "center", yy);
          tab.htmlText(msg('Massenbelegung') + " [t/m]", 1, "center", yy);
          tab.htmlText(msg('Masse') + " [t]", 2, "center", yy);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);
          for (const [n, mu, m] of z.elemente) {
            tab.htmlText(n, 0, "center", yy);
            tab.htmlText(myFormat(mu, 2, 3), 1, "right", yy, 5);
            tab.htmlText(myFormat(m, 2, 3), 2, "right", yy, 5);
            yy = neueZeile(yy, fs, 1);
          }
        }
        doc.text(msg('Summe der Massen aus Lasten') + " = " + myFormat(summe_lastmassen(), 1, 2) + ' [t]', links, yy);
        yy = neueZeile(yy, fs, 1);
        const bau_text = massen_bauablauf_hinweis();
        if (bau_text !== '') {
          yy = testSeite(yy, fs, 1, 2);
          yy = pdf_absatz(bau_text, yy, links, fs);
        }
        const schnee_text = schneeregel_hinweis();
        if (schnee_text !== '') {
          yy = testSeite(yy, fs, 1, 2);
          yy = pdf_absatz(schnee_text, yy, links, fs);
        }
      }

      // Stufe 5c: Eingabe des Zeitverlaufs
      const zv_text = stadyn === 1 ? zeitverlauf_eingabe_text() : [];
      if (zv_text.length > 0) {
        yy = neueZeile(yy, fs, 1);
        yy = testSeite(yy, fs, 1, 2 + zv_text.length);
        let zv_titel = msg('Zeitverlauf (linear, modale Superposition)');
        if (zeitintegration) zv_titel = msg('Zeitverlauf (Zeitintegration am vollen System)');
        yy = pdf_absatz('<b>' + zv_titel + '</b>', yy, links, fs);
        for (const t of zv_text) yy = pdf_absatz(t, yy, links, fs);
      }
    }



    if (!einflusslinien && (stadyn !== 1 || zeitverlauf_lasten_noetig())) {

      if (nloads > 0) {   // Knotenlasten

        yy = testSeite(yy, fs1, 1, 5);
        doc.text(msg('Knotenlasten'), links, yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_bold");
        yy = neueZeile(yy, fs, 2);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Knoten'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("P<sub>x</sub> [kN]", 3, "center", yy);
        el_table_nodes.htmlText("P<sub>z</sub> [kN]", 4, "center", yy);
        if (System === 0) el_table_nodes.htmlText("M<sub>y</sub> [kNm]", 5, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let i = 0; i < nloads; i++) {
          el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
          el_table_nodes.htmlText(String(load[i].node), 1, "center", yy);
          el_table_nodes.htmlText(String(load[i].lf), 2, "center", yy);

          str = myFormat(load[i].Px, 1, 3);
          el_table_nodes.htmlText(str, 3, "right", yy, 5);

          str = myFormat(load[i].Pz, 1, 3);
          el_table_nodes.htmlText(str, 4, "right", yy, 5);

          if (System === 0) {
            str = myFormat(load[i].p[2], 1, 3);
            el_table_nodes.htmlText(str, 5, "right", yy, 5);
          }
          yy = neueZeile(yy, fs, 1);
        }
      }

      if (nstreckenlasten > 0) {     // Trapezstreckenlasten

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Arten der Trapezstreckenlasten'), links, yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs, 2);

        doc.text(msg('0 = Trapezstreckenlast senkrecht auf Stab'), links, yy); yy = neueZeile(yy, fs, 1);
        doc.text(msg('1 = Trapezstreckenlast in globaler z-Richtung'), links, yy); yy = neueZeile(yy, fs, 1);
        doc.text(msg('2 = Trapezstreckenlast in globaler z-Richtung, Projektion'), links, yy); yy = neueZeile(yy, fs, 1);
        doc.text(msg('3 = Trapezstreckenlast in globaler x-Richtung'), links, yy); yy = neueZeile(yy, fs, 1);
        doc.text(msg('4 = Trapezstreckenlast in globaler x-Richtung, Projektion'), links, yy); yy = neueZeile(yy, fs, 2);

        doc.setFont("freesans_bold");

        let el_table_nodes = new pdf_table(doc, links, [5, 25, 25, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText(msg('Art'), 3, "center", yy);
        el_table_nodes.htmlText("p<sub>a</sub> [kN/m]", 4, "center", yy);
        el_table_nodes.htmlText("p<sub>e</sub> [kN/m]", 5, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let j = 0; j < nstreckenlasten; j++) {
          let i = j + nelem_Balken     // Eigengewicht nicht ausgeben
          el_table_nodes.htmlText(String(+j + 1), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[i].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[i].lf), 2, "center", yy);
          el_table_nodes.htmlText(String(eload[i].art), 3, "center", yy);

          str = myFormat(eload[i].pL, 1, 3);
          el_table_nodes.htmlText(str, 4, "right", yy, 5);

          str = myFormat(eload[i].pR, 1, 3);
          el_table_nodes.htmlText(str, 5, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }


      if (neinzellasten > 0) {    // Einzellasten auf Element

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Einzellasten'), links, yy);
        yy = neueZeile(yy, fs, 2);
        doc.setFont("freesans_bold");
        doc.setFontSize(fs);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("x [m]", 3, "center", yy);
        el_table_nodes.htmlText("P [kN]", 4, "center", yy);
        el_table_nodes.htmlText("M [kNm]", 5, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let i = 0; i < neinzellasten; i++) {
          let index = i + nstreckenlasten + nelem_Balken

          el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[index].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[index].lf), 2, "center", yy);

          str = myFormat(eload[index].x, 1, 3);
          el_table_nodes.htmlText(str, 3, "right", yy, 5);

          str = myFormat(eload[index].P, 1, 3);
          el_table_nodes.htmlText(str, 4, "right", yy, 5);

          str = myFormat(eload[index].M, 1, 3);
          el_table_nodes.htmlText(str, 5, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }


      if (ntemperaturlasten > 0) {    // Temperaturlasten

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Temperaturlasten'), links, yy);
        yy = neueZeile(yy, fs, 2);
        doc.setFont("freesans_bold");
        doc.setFontSize(fs);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("T<sub>u</sub> [°]", 3, "center", yy);
        el_table_nodes.htmlText("T<sub>o</sub> [°]", 4, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let i = 0; i < ntemperaturlasten; i++) {
          let index = i + nstreckenlasten + neinzellasten + nelem_Balken

          el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[index].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[index].lf), 2, "center", yy);

          str = myFormat(eload[index].Tu, 1, 3);
          el_table_nodes.htmlText(str, 3, "right", yy, 5);

          str = myFormat(eload[index].To, 1, 3);
          el_table_nodes.htmlText(str, 4, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }

      if (nvorspannungen > 0) {    // Vorspannung

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Vorspannung'), links, yy);
        yy = neueZeile(yy, fs, 2);
        doc.setFont("freesans_bold");
        doc.setFontSize(fs);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("σ<sub>v</sub> [N/mm²]", 3, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let i = 0; i < nvorspannungen; i++) {
          let index = i + nstreckenlasten + neinzellasten + ntemperaturlasten + nelem_Balken

          el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[index].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[index].lf), 2, "center", yy);

          str = myFormat(eload[index].sigmaV / 1000., 1, 3);
          el_table_nodes.htmlText(str, 3, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }


      if (nspannschloesser > 0) {    // Spannschloss

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Spannschloss'), links, yy);
        yy = neueZeile(yy, fs, 2);
        doc.setFont("freesans_bold");
        doc.setFontSize(fs);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("Δs [mm]", 3, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        for (let i = 0; i < nspannschloesser; i++) {
          let index = i + nstreckenlasten + neinzellasten + ntemperaturlasten + nvorspannungen + nelem_Balken

          el_table_nodes.htmlText(String(+i + 1), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[index].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[index].lf), 2, "center", yy);

          str = myFormat(eload[index].delta_s * 1000., 1, 3);
          el_table_nodes.htmlText(str, 3, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }

      if (nversetzungen > 0) {    // Versetzung

        yy = testSeite(yy, fs1, 1, 10);
        doc.text(msg('Unstetigkeit'), links, yy);
        yy = neueZeile(yy, fs, 2);
        doc.setFont("freesans_bold");
        doc.setFontSize(fs);

        let el_table_nodes = new pdf_table(doc, links, [5, 20, 20, 20, 20, 20, 20]);

        el_table_nodes.htmlText("No", 0, "left", yy);
        el_table_nodes.htmlText(msg('Element'), 1, "center", yy);
        el_table_nodes.htmlText(msg('Lastfall'), 2, "center", yy);
        el_table_nodes.htmlText("x [m]", 3, "center", yy);
        el_table_nodes.htmlText("Δu [mm]", 4, "center", yy);
        el_table_nodes.htmlText("Δw [mm]", 5, "center", yy);
        el_table_nodes.htmlText("Δφ [mrad]", 6, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs1, 1);

        let nr = 0;
        for (let i = nelem_Balken; i < neloads; i++) {
          const werte = eload[i].versetzung;
          if (!werte) continue;
          nr++;

          el_table_nodes.htmlText(String(nr), 0, "center", yy);
          el_table_nodes.htmlText(el_name(eload[i].element), 1, "center", yy);
          el_table_nodes.htmlText(String(eload[i].lf), 2, "center", yy);
          el_table_nodes.htmlText(myFormat(eload[i].x, 1, 3), 3, "right", yy, 5);
          for (let j = 0; j < 3; j++) el_table_nodes.htmlText(myFormat(werte[j], 1, 3), 4 + j, "right", yy, 5);

          yy = neueZeile(yy, fs, 1);
        }
      }

      // Bezeichnungen der Lastfälle ausdrucken

      {
        let nBezeichnungen = 0;
        for (let i = 0; i < nlastfaelle; i++) {
          if (lastfall_bezeichnung[i].length > 0) nBezeichnungen++;
        }

        if (hat_lastfall_kategorien()) {
          // mit Kategorie, ψ, Masse und φ (Stufe 7)
          yy = testSeite(yy, fs1, 1, 4 + nlastfaelle);
          doc.text(msg('Lastfälle'), links, yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs, 2);

          let el_table = new pdf_table(doc, links, [10, 50, 56, 10, 10, 10, 14, 10]);
          el_table.htmlText(msg('Lf'), 0, "center", yy);
          el_table.htmlText(msg('Bezeichnung'), 1, "left", yy);
          el_table.htmlText(msg('Kategorie (EC 0)'), 2, "left", yy);
          el_table.htmlText('ψ<sub>0</sub>', 3, "center", yy);
          el_table.htmlText('ψ<sub>1</sub>', 4, "center", yy);
          el_table.htmlText('ψ<sub>2</sub>', 5, "center", yy);
          el_table.htmlText(msg('Masse'), 6, "center", yy);
          el_table.htmlText('φ', 7, "center", yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);

          for (let i = 0; i < nlastfaelle; i++) {
            const psi = lastfall_psi[i];
            el_table.htmlText(String(+i + 1), 0, "center", yy);
            el_table.htmlText(lastfall_bezeichnung[i], 1, "left", yy);
            el_table.htmlText(lastfall_kategorie[i] ? kategorie(lastfall_kategorie[i]).text() : '–', 2, "left", yy);
            for (let j = 0; j < 3; j++) el_table.htmlText(psi ? myFormat(psi[j], 0, 3) : '–', 3 + j, "center", yy);
            el_table.htmlText(lastfall_masse[i] ? msg('ja') : msg('nein'), 6, "center", yy);
            const phi = lastfall_phi[i];
            el_table.htmlText(phi === null ? '–' : myFormat(phi, 0, 3), 7, "center", yy);
            yy = neueZeile(yy, fs, 1);
          }
          // Kombination 6.12: nur mit Erdbeben-Lastfall und wenn der Hinweis nicht schon bei den Massen steht
          const schnee_text = schneeregel_hinweis();
          const bei_massen = stadyn > 0 && hat_lastmassen();
          if (schnee_text !== '' && lastfall_kategorie.includes('AE') && !bei_massen) {
            yy = testSeite(yy, fs, 1, 2);
            yy = pdf_absatz(schnee_text, yy, links, fs);
          }
        } else if (nBezeichnungen > 0) {
          yy = testSeite(yy, fs1, 1, 4 + nBezeichnungen);
          doc.text(msg('Lastfälle'), links, yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs, 2);

          let el_table = new pdf_table(doc, links, [10, 150]);

          el_table.htmlText(msg('Lf'), 0, "center", yy);
          el_table.htmlText(msg('Bezeichnung'), 1, "left", yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);

          for (let i = 0; i < nlastfaelle; i++) {
            el_table.htmlText(String(+i + 1), 0, "center", yy);
            el_table.htmlText(lastfall_bezeichnung[i], 1, "left", yy);
            yy = neueZeile(yy, fs, 1);
          }
        }
      }

      // Kombinationen ausdrucken (bei Dynamik nur, wenn es welche gibt)

      if (stadyn !== 1 || nkombinationen > 0) {
        yy = testSeite(yy, fs1, 1, 4 + nkombinationen);
        doc.text(msg('Kombinationen und Last-Multiplikatoren') + '    , ' + msg('Lf') + ' = ' + msg('Lastfall'), links, yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_bold");
        yy = neueZeile(yy, fs, 2);

        let spaltenArray = Array(nlastfaelle + 2);
        spaltenArray[0] = 10;
        spaltenArray[1] = 30;
        for (let i = 0; i < nlastfaelle; i++) spaltenArray[i + 2] = 10;
        console.log("spaltenArray", spaltenArray);

        let el_table = new pdf_table(doc, links, spaltenArray);

        el_table.htmlText("No", 0, "center", yy);
        el_table.htmlText(msg('Erläuterung'), 1, "left", yy);
        for (let i = 0; i < nlastfaelle; i++) el_table.htmlText(msg('Lf') + " " + (+i + 1), 2 + i, "center", yy);

        doc.setFontSize(fs);
        doc.setFont("freesans_normal");
        yy = neueZeile(yy, fs, 1);

        for (let i = 0; i < nkombinationen; i++) {
          el_table.htmlText(komb_name(i), 0, "center", yy);
          el_table.htmlText(kombiTabelle_txt[i], 1, "left", yy);
          for (let j = 0; j < nlastfaelle; j++) {
            el_table.htmlText(myFormat((kombiTabelle_eingabe[i] ?? kombiTabelle[i])[j], 1, 2), j + 2, "center", yy);
          }
          yy = neueZeile(yy, fs, 1);
        }
      }

    }  // Ende Lasten Statik

    //    --------------------------------------  E R G E B N I S S E  --------------------------------

    doc.line(links, yy, 200, yy, "S");
    yy = testSeite(yy, fs1, 2, 13);

    doc.setFontSize(fs1);
    doc.setFont("freesans_bold");

    doc.text(msg('Ergebnisse'), links, yy);

    doc.setFontSize(fs);
    doc.setFont("freesans_normal");

    yy = neueZeile(yy, fs1, 1);

    if (einflusslinien) {

      yy = pdf_einflusslinien(yy, links, fs);

    } else if (stadyn !== 1) {

      // Schnittgrößen ausdrucken

      let text: string;
      let nLoop = 0;
      if (THIIO_flag === 0) {      // Theorie I.Ordnung
        doc.text(msg('Berechnung nach Theorie I. Ordnung'), links, yy);
      } else {
        doc.text(msg('Berechnung nach Theorie II. Ordnung'), links, yy);
      }
      yy = neueZeile(yy, fs, 1);

      if (THIIO_flag === 0 && matprop_flag === 0) {      // Theorie I.Ordnung
        nLoop = nlastfaelle;
      } else {
        nLoop = nkombinationen;
      }

      //console.log("Ausgabe pdf", nLoop, nlastfaelle, nkombinationen);

      for (let iLastfall = 1; iLastfall <= nLoop; iLastfall++) {
        if (THIIO_flag === 0 && matprop_flag === 0) text = msg('Lastfall') + " " + iLastfall;
        else text = komb_titel(iLastfall - 1);
        console.log("text", links, yy, text);
        doc.setFont("freesans_bold");
        yy = neueZeile(yy, fs, 1);

        doc.line(links, yy, 200, yy, "S");

        yy = testSeite(yy, fs, 1, 8);
        doc.text(text, links, yy);
        yy = neueZeile(yy, fs, 1);

        if (!(THIIO_flag === 0 && matprop_flag === 0)) {
          // Bauzustände: System der Kombination (fehlende Stäbe/Lager, geschaltete Gelenke)
          const bt = bau_zustand_text(iLastfall - 1);
          if (bt) {
            doc.setFont("freesans_normal");
            for (const z of doc.splitTextToSize(bt, 175) as string[]) {
              yy = testSeite(yy, fs, 1, 2);
              doc.text(z, links, yy);
              yy = neueZeile(yy, fs, 1);
            }
          }
          yy = pdf_laststeigerung(iLastfall - 1, yy, links, fs);
        }

        //   Verformungen
        {
          yy = testSeite(yy, fs, 1, 5);
          doc.setFont("freesans_bold");
          doc.text(msg('Knotenverformungen'), links, yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs1, 1);
          let el_table = new pdf_table(doc, links, [20, 20, 20, 20]);
          el_table.htmlText("Node No", 0, "left", yy);
          el_table.htmlText("u' [mm]", 1, "center", yy);
          el_table.htmlText("w' [mm]", 2, "center", yy);
          if (System === 0) el_table.htmlText("φ [mrad]", 3, "center", yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);

          for (let i = 0; i < nnodes; i++) {
            el_table.htmlText(String(+i + 1), 0, "center", yy);
            el_table.htmlText(myFormat(disp_print._(i + 1, 1, iLastfall), 2, 2), 1, "right", yy, 5);
            el_table.htmlText(myFormat(disp_print._(i + 1, 2, iLastfall), 2, 2), 2, "right", yy, 5);
            if (System === 0) el_table.htmlText(myFormat(disp_print._(i + 1, 3, iLastfall), 2, 2), 3, "right", yy, 5);
            yy = neueZeile(yy, fs, 1);
          }
        }

        //   Lagerkräfte
        {
          yy = testSeite(yy, fs, 1, 5);
          doc.setFont("freesans_bold");
          doc.text(msg('Lagerreaktionen'), links, yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs1, 1);
          let el_table = new pdf_table(doc, links, [20, 20, 20, 20]);
          el_table.htmlText("Node No", 0, "left", yy);
          el_table.htmlText("A<sub>x'</sub> [kN]", 1, "center", yy);
          el_table.htmlText("A<sub>z'</sub> [kN]", 2, "center", yy);
          if (System === 0) el_table.htmlText("M<sub>y</sub> [kNm]", 3, "center", yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);

          for (let i = 0; i < nnodes; i++) {
            el_table.htmlText(String(+i + 1), 0, "center", yy);
            el_table.htmlText(myFormat(lagerkraefte._(i, 0, iLastfall - 1), 2, 2), 1, "right", yy, 5);
            el_table.htmlText(myFormat(lagerkraefte._(i, 1, iLastfall - 1), 2, 2), 2, "right", yy, 5);
            if (System === 0) el_table.htmlText(myFormat(lagerkraefte._(i, 2, iLastfall - 1), 2, 2), 3, "right", yy, 5);
            yy = neueZeile(yy, fs, 1);
          }
        }

        {
          if (THIIO_flag === 1) {
            yy = neueZeile(yy, fs, 1);
            for (let i = 0; i < neigv; i++) {
              htmlText("α<sub>cr</sub>[" + msg('Eigenwert') + " " + (+i + 1) + "] = " + myFormat(alpha_cr[iLastfall - 1][i], 2, 2), links, yy);
              yy = neueZeile(yy, fs, 1);
            }
          }
        }

        //   Federgelenke
        yy = neueZeile(yy, fs, 1);
        yy = pdf_gelenkfedern(iLastfall - 1, !(THIIO_flag === 0 && matprop_flag === 0), yy, links, fs);
        if (matprop_flag > 0) yy = pdf_knotenfedern(iLastfall - 1, yy, links, fs);

        //   Schnittgrößen Stäbe
        {
          let str_Vz = "V<sub>z</sub>"

          yy = testSeite(yy, fs, 1, 5);
          doc.setFont("freesans_bold");
          if (THIIO_flag === 0) {
            doc.text(msg('Stabschnittgrößen und lokale Verformungen'), links, yy);
          } else {
            if (ausgabe_gleichgewichtSG) {
              doc.text(msg('Stabschnittgrößen und lokale Verformungen'), links, yy);
              str_Vz = "T<sub>z</sub>"
            } else {
              doc.text(msg('Nachweisschnittgrößen und lokale Verformungen'), links, yy);
            }
          }
          yy = neueZeile(yy, fs, 1);

          for (let ielem = 0; ielem < nelem; ielem++) {

            if (!el[ielem].isActive) continue
            if (!(THIIO_flag === 0 && matprop_flag === 0) && bau_stab_status(ielem, iLastfall - 1) !== 0) continue   // Bauzustände

            yy = neueZeile(yy, fs, 1);
            doc.setFont("freesans_bold");
            doc.text("Element " + el_name(ielem), links, yy);
            yy = neueZeile(yy, fs, 1);

            yy = pdf_sg_tabelle(ielem, iLastfall - 1, str_Vz, !(THIIO_flag === 0 && matprop_flag === 0), yy, links, fs);
          }
        }

        //   Schichtenstab: Spannungen je Schicht und Lage
        yy = pdf_schichtspannungen(iLastfall - 1, !(THIIO_flag === 0 && matprop_flag === 0), yy, links, fs);

        //   Schnittgrößen Koppelfedern

        if (nelem_koppelfedern > 0) {

          let str_Vz = "V<sub>z</sub>"

          yy = testSeite(yy, fs, 1, 5);
          doc.setFont("freesans_bold");
          if (THIIO_flag === 0) {
            doc.text("Koppelfedern-Schnittgrößen und lokale Verformungen", links, yy);
          } else {
            if (ausgabe_gleichgewichtSG) {
              doc.text("Koppelfedern-Schnittgrößen und lokale Verformungen", links, yy);
              str_Vz = "T<sub>z</sub>"
            } else {
              doc.text("Nachweisschnittgrößen und lokale Verformungen", links, yy);
            }
          }
          yy = neueZeile(yy, fs, 1);

          let ielem = 0

          for (let iel = 0; iel < nelem_koppelfedern; iel++) {

            ielem = iel + nelem_Balken

            if (!el[ielem].isActive) continue

            yy = neueZeile(yy, fs, 1);
            doc.setFont("freesans_bold");
            doc.text("Koppelfeder " + (+iel + 1), links, yy);
            yy = neueZeile(yy, fs, 1);

            let el_table = new pdf_table(doc, links, [20, 20, 20, 20, 25, 25, 25]);

            el_table.htmlText("x [m]", 0, "center", yy);
            el_table.htmlText("N [kN]", 1, "center", yy);
            el_table.htmlText(str_Vz + " [kN]", 2, "center", yy);
            el_table.htmlText("M<sub>y</sub> [kNm]", 3, "center", yy);
            el_table.htmlText("Δu<sub>xL</sub> [mm]", 4, "center", yy);
            el_table.htmlText("Δw<sub>zL</sub> [mm]", 5, "center", yy);
            el_table.htmlText("Δφ [mrad]", 6, "center", yy);

            doc.setFontSize(fs);
            doc.setFont("freesans_normal");
            yy = neueZeile(yy, fs, 1);

            const nelTeilungen = el[ielem].nTeilungen;
            let sg_M: number[] = new Array(nelTeilungen);
            let sg_V: number[] = new Array(nelTeilungen);
            let sg_N: number[] = new Array(nelTeilungen);

            let uL: number[] = new Array(nelTeilungen); // L = Verformung lokal
            let wL: number[] = new Array(nelTeilungen);
            let phiL: number[] = new Array(nelTeilungen);

            const lf_index = iLastfall - 1;
            el[ielem].get_elementSchnittgroesse_Moment(sg_M, lf_index);
            el[ielem].get_elementSchnittgroesse_Querkraft(sg_V, lf_index, ausgabe_gleichgewichtSG);
            el[ielem].get_elementSchnittgroesse_Normalkraft(sg_N, lf_index, ausgabe_gleichgewichtSG);
            el[ielem].get_elementSchnittgroesse_u_w_phi(uL, wL, phiL, lf_index, false);

            for (let i = 0; i < 1; i++) {

              el_table.htmlText(myFormat(el[ielem].x_[i], 2, 2), 0, "center", yy);
              el_table.htmlText(myFormat(sg_N[i], 2, 2), 1, "right", yy, 5);
              el_table.htmlText(myFormat(sg_V[i], 2, 2), 2, "right", yy, 5);
              el_table.htmlText(myFormat(sg_M[i], 2, 2), 3, "right", yy, 5);
              el_table.htmlText(myFormat((uL[i + 1] - uL[i]) * 1000, 3, 3), 4, "right", yy, 5);
              el_table.htmlText(myFormat((wL[i + 1] - wL[i]) * 1000, 3, 3), 5, "right", yy, 5);
              el_table.htmlText(myFormat((phiL[i + 1] - phiL[i]) * 1000, 3, 3), 6, "right", yy, 5);

              yy = neueZeile(yy, fs, 1);
            }
          }
        }



      }

      //******************************************
      // Kombinationen bei Theorie I. Ordnung    *
      //******************************************

      if (THIIO_flag === 0 && matprop_flag === 0 && nkombinationen > 0) {

        for (let iKomb = 1; iKomb <= nkombinationen; iKomb++) {
          text = komb_titel(iKomb - 1);
          //console.log("text", links, yy, text);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs, 1);

          doc.line(links, yy, 200, yy, "S");

          yy = testSeite(yy, fs, 1, 8);
          doc.text(text, links, yy);
          yy = neueZeile(yy, fs, 1);

          //   Verformungen
          {
            yy = testSeite(yy, fs, 1, 5);
            doc.setFont("freesans_bold");
            doc.text(msg('Knotenverformungen'), links, yy);

            doc.setFontSize(fs);
            doc.setFont("freesans_bold");
            yy = neueZeile(yy, fs1, 1);
            let el_table = new pdf_table(doc, links, [20, 20, 20, 20]);
            el_table.htmlText("Node No", 0, "left", yy);
            el_table.htmlText("u' [mm]", 1, "center", yy);
            el_table.htmlText("w' [mm]", 2, "center", yy);
            if (System === 0) el_table.htmlText("φ [mrad]", 3, "center", yy);

            doc.setFontSize(fs);
            doc.setFont("freesans_normal");
            yy = neueZeile(yy, fs, 1);

            for (let i = 0; i < nnodes; i++) {
              el_table.htmlText(String(+i + 1), 0, "center", yy);
              el_table.htmlText(myFormat(disp_print_kombi._(i + 1, 1, iKomb), 2, 2), 1, "right", yy, 5);
              el_table.htmlText(myFormat(disp_print_kombi._(i + 1, 2, iKomb), 2, 2), 2, "right", yy, 5);
              if (System === 0) el_table.htmlText(myFormat(disp_print_kombi._(i + 1, 3, iKomb), 2, 2), 3, "right", yy, 5);
              yy = neueZeile(yy, fs, 1);
            }
          }

          //   Lagerkräfte
          {
            yy = testSeite(yy, fs, 1, 5);
            doc.setFont("freesans_bold");
            doc.text(msg('Lagerreaktionen'), links, yy);

            doc.setFontSize(fs);
            doc.setFont("freesans_bold");
            yy = neueZeile(yy, fs1, 1);
            let el_table = new pdf_table(doc, links, [20, 20, 20, 20]);
            el_table.htmlText("Node No", 0, "left", yy);
            el_table.htmlText("A<sub>x'</sub> [kN]", 1, "center", yy);
            el_table.htmlText("A<sub>z'</sub> [kN]", 2, "center", yy);
            if (System === 0) el_table.htmlText("M<sub>y</sub> [kNm]", 3, "center", yy);

            doc.setFontSize(fs);
            doc.setFont("freesans_normal");
            yy = neueZeile(yy, fs, 1);

            for (let i = 0; i < nnodes; i++) {
              el_table.htmlText(String(+i + 1), 0, "center", yy);
              el_table.htmlText(myFormat(lagerkraefte_kombi._(i, 0, iKomb - 1), 2, 2), 1, "right", yy, 5);
              el_table.htmlText(myFormat(lagerkraefte_kombi._(i, 1, iKomb - 1), 2, 2), 2, "right", yy, 5);
              if (System === 0) el_table.htmlText(myFormat(lagerkraefte_kombi._(i, 2, iKomb - 1), 2, 2), 3, "right", yy, 5);
              yy = neueZeile(yy, fs, 1);
            }
          }


          //   Federgelenke
          yy = neueZeile(yy, fs, 1);
          yy = pdf_gelenkfedern(iKomb - 1, true, yy, links, fs);

          //   Schnittgrößen Stäbe
          {
            let str_Vz = "V<sub>z</sub>"

            yy = testSeite(yy, fs, 1, 5);
            doc.setFont("freesans_bold");
            if (THIIO_flag === 0) {
              doc.text(msg('Stabschnittgrößen und lokale Verformungen'), links, yy);
            } else {
              if (ausgabe_gleichgewichtSG) {
                doc.text(msg('Stabschnittgrößen und lokale Verformungen'), links, yy);
                str_Vz = "T<sub>z</sub>"
              } else {
                doc.text(msg('Nachweisschnittgrößen und lokale Verformungen'), links, yy);
              }
            }
            yy = neueZeile(yy, fs, 1);

            for (let ielem = 0; ielem < nelem; ielem++) {

              if (!el[ielem].isActive) continue

              yy = neueZeile(yy, fs, 1);
              doc.setFont("freesans_bold");
              doc.text("Element " + el_name(ielem), links, yy);
              yy = neueZeile(yy, fs, 1);

              yy = pdf_sg_tabelle(ielem, iKomb - 1 + nlastfaelle, str_Vz, false, yy, links, fs);
            }
          }

          //   Schichtenstab: Spannungen je Schicht und Lage
          yy = pdf_schichtspannungen(iKomb - 1 + nlastfaelle, false, yy, links, fs);


          //   Schnittgrößen Koppelfedern
          if (nelem_koppelfedern > 0) {

            let str_Vz = "V<sub>z</sub>"

            yy = testSeite(yy, fs, 1, 5);
            doc.setFont("freesans_bold");
            if (THIIO_flag === 0) {
              doc.text("Koppelfedern-Schnittgrößen und lokale Verformungen", links, yy);
            } else {
              if (ausgabe_gleichgewichtSG) {
                doc.text("Koppelfedern-Schnittgrößen und lokale Verformungen", links, yy);
                str_Vz = "T<sub>z</sub>"
              } else {
                doc.text("Nachweisschnittgrößen und lokale Verformungen", links, yy);
              }
            }
            yy = neueZeile(yy, fs, 1);

            let ielem = 0

            for (let iel = 0; iel < nelem_koppelfedern; iel++) {

              ielem = iel + nelem_Balken

              if (!el[ielem].isActive) continue

              yy = neueZeile(yy, fs, 1);
              doc.setFont("freesans_bold");
              doc.text("Element " + (+iel + 1), links, yy);
              yy = neueZeile(yy, fs, 1);

              let el_table = new pdf_table(doc, links, [20, 20, 20, 20, 25, 25, 25]);

              el_table.htmlText("x [m]", 0, "center", yy);
              el_table.htmlText("N [kN]", 1, "center", yy);
              el_table.htmlText(str_Vz + " [kN]", 2, "center", yy);
              el_table.htmlText("M<sub>y</sub> [kNm]", 3, "center", yy);
              el_table.htmlText("Δu<sub>xL</sub> [mm]", 4, "center", yy);
              el_table.htmlText("Δw<sub>zL</sub> [mm]", 5, "center", yy);
              el_table.htmlText("Δφ [mrad]", 6, "center", yy);

              doc.setFontSize(fs);
              doc.setFont("freesans_normal");
              yy = neueZeile(yy, fs, 1);

              const nelTeilungen = el[ielem].nTeilungen;
              let sg_M: number[] = new Array(nelTeilungen);
              let sg_V: number[] = new Array(nelTeilungen);
              let sg_N: number[] = new Array(nelTeilungen);

              let uL: number[] = new Array(nelTeilungen); // L = Verformung lokal
              let wL: number[] = new Array(nelTeilungen);
              let phiL: number[] = new Array(nelTeilungen);

              const lf_index = iKomb - 1 + nlastfaelle;
              el[ielem].get_elementSchnittgroesse_Moment(sg_M, lf_index);
              el[ielem].get_elementSchnittgroesse_Querkraft(sg_V, lf_index, ausgabe_gleichgewichtSG);
              el[ielem].get_elementSchnittgroesse_Normalkraft(sg_N, lf_index, ausgabe_gleichgewichtSG);
              el[ielem].get_elementSchnittgroesse_u_w_phi(uL, wL, phiL, lf_index, false);

              for (let i = 0; i < 1; i++) {

                el_table.htmlText(myFormat(el[ielem].x_[i], 2, 2), 0, "center", yy);
                el_table.htmlText(myFormat(sg_N[i], 2, 2), 1, "right", yy, 5);
                el_table.htmlText(myFormat(sg_V[i], 2, 2), 2, "right", yy, 5);
                el_table.htmlText(myFormat(sg_M[i], 2, 2), 3, "right", yy, 5);
                el_table.htmlText(myFormat((uL[i + 1] - uL[i]) * 1000, 3, 3), 4, "right", yy, 5);
                el_table.htmlText(myFormat((wL[i + 1] - wL[i]) * 1000, 3, 3), 5, "right", yy, 5);
                el_table.htmlText(myFormat((phiL[i + 1] - phiL[i]) * 1000, 3, 3), 6, "right", yy, 5);

                yy = neueZeile(yy, fs, 1);
              }
            }
          }

        }

      }

      // Umhüllende über Kombinationen (Stufe 6d)
      yy = pdf_umhuellende(yy, links, fs);
    }  // Ende stadyn !== 1   STATIK

    //   Eigenwerte

    if ((stadyn > 0) && (dyn_neigv > 0)) {

      yy = testSeite(yy, fs, 1, 5);
      if (dyn_keine_masse) {
        yy = pdf_absatz('<b>' + msg('Eigenwerte') + '</b>', yy, links, fs);
        yy = pdf_absatz(keine_masse_text(), yy, links, fs);
        yy = neueZeile(yy, fs, 1);
      } else {
        const mb = modal_bericht();
        const kopf: [string, string][] = [["Eig No", ""], [msg('Frequenz') + " [Hz]", ""], [msg('Periode') + " [s]", ""], ...(mb ? mb.kopf : [])];
        const zeilen: string[][] = [];
        for (let i = 0; i < dyn_neigv; i++) {
          zeilen.push([String(+i + 1), myFormat(dyn_omega[i] / 2 / Math.PI, 2, 2), myFormat(2 * Math.PI / dyn_omega[i], 2, 2), ...(mb ? mb.zeilen[i] : [])]);
        }
        yy = pdf_tabelle('<b>' + msg('Eigenwerte') + '</b>', kopf, zeilen, yy, links, fs);
        if (dyn_N_name !== '') yy = pdf_absatz(dyn_N_text(), yy, links, fs);
        if (mb) for (const t of mb.texte) yy = pdf_absatz(t, yy, links, fs);
        yy = neueZeile(yy, fs, 1);
      }

      // Antwortspektrum, Ersatzkraftverfahren (Schritt 2)
      if (ersatz_erg) {
        yy = testSeite(yy, fs, 1, 6);
        yy = pdf_absatz('<b>' + msg('Antwortspektrum: Ersatzkraftverfahren in x') + '</b>', yy, links, fs);
        for (const t of ersatzkraft_texte(ersatz_erg)) yy = pdf_absatz(t, yy, links, fs);
        if (!ersatz_erg.fehler) {
          const tb = ersatzkraft_tabelle(ersatz_erg);
          yy = pdf_tabelle('', tb.kopf, tb.zeilen, yy, links, fs);
          for (const h of ersatz_erg.hinweise) yy = pdf_absatz(mit_sub(h), yy, links, fs);
          if (ersatz_erg.verschiebung) {
            for (const b of verschiebung_bericht(ersatz_erg.verschiebung, msg('Ersatzkraftverfahren: Verschiebungen und Stockwerksverschiebung'))) {
              if (b.art === 'absatz') yy = pdf_absatz(b.html, yy, links, fs);
              else if (b.art === 'tabelle') { yy = neueZeile(yy, fs, 0.5); yy = pdf_tabelle(b.titel, b.kopf, b.zeilen, yy, links, fs); }
            }
          }
        }
        if (ersatz_erg.z) {
          yy = neueZeile(yy, fs, 1);
          yy = testSeite(yy, fs, 1, 6);
          yy = pdf_absatz('<b>' + msg('Antwortspektrum: Ersatzkräfte in z (Vertikalkomponente)') + '</b>', yy, links, fs);
          for (const t of vertikal_texte(ersatz_erg.z)) yy = pdf_absatz(t, yy, links, fs);
          if (!ersatz_erg.z.fehler) {
            const tz = vertikal_tabelle(ersatz_erg.z);
            yy = pdf_tabelle('', tz.kopf, tz.zeilen, yy, links, fs);
            for (const h of ersatz_erg.z.hinweise) yy = pdf_absatz(mit_sub(h), yy, links, fs);
          }
        }
        yy = neueZeile(yy, fs, 1);
      }

      // Antwortspektrum, multimodales Verfahren (Schritt 3)
      if (mm_erg) {
        yy = testSeite(yy, fs, 1, 6);
        for (const b of multimodal_bericht(mm_erg)) {
          if (b.art === 'absatz') yy = pdf_absatz(b.html, yy, links, fs);
          else if (b.art === 'tabelle') {
            yy = neueZeile(yy, fs, 0.5);
            yy = pdf_tabelle(b.titel, b.kopf, b.zeilen, yy, links, fs);
          }
        }
        yy = neueZeile(yy, fs, 1);
      }

      for (let ieigv = 0; ieigv < dyn_neigv && !dyn_keine_masse; ieigv++) {
        //   Eigenformen
        {
          yy = testSeite(yy, fs, 1, 5);
          doc.setFont("freesans_bold");
          doc.text(msg('Eigenform') + " " + (+ieigv + 1), links, yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_bold");
          yy = neueZeile(yy, fs1, 1);
          let el_table = new pdf_table(doc, links, [20, 20, 20, 20]);
          el_table.htmlText("Node No", 0, "left", yy);
          el_table.htmlText("ψ<sub>u</sub>", 1, "center", yy);
          el_table.htmlText("ψ<sub>w</sub>", 2, "center", yy);
          if (System === 0) el_table.htmlText("ψ<sub>φ</sub>", 3, "center", yy);

          doc.setFontSize(fs);
          doc.setFont("freesans_normal");
          yy = neueZeile(yy, fs, 1);

          for (let i = 0; i < nnodes; i++) {
            el_table.htmlText(String(+i + 1), 0, "center", yy);
            el_table.htmlText(myFormat(eigenform_print._(i, 0, ieigv), 3, 3), 1, "right", yy, 5);
            el_table.htmlText(myFormat(eigenform_print._(i, 1, ieigv), 3, 3), 2, "right", yy, 5);
            if (System === 0) el_table.htmlText(myFormat(eigenform_print._(i, 2, ieigv), 3, 3), 3, "right", yy, 5);
            yy = neueZeile(yy, fs, 1);
          }
        }


      }
    }

    // Stufe 5c: Ergebnisse des Zeitverlaufs
    if (stadyn === 1 && zv_erg) yy = await pdf_zeitverlauf(yy, links, fs);

    // -------------------------------------  S  V  G  --------------------------------------

    //Get svg markup as string
    let svg = shadow.getElementById("svg_artboard")!.innerHTML;

    if (svg) {
      svg = svg.replace(/\r?\n|\r/g, "").trim();
      svg = svg.substring(0, svg.indexOf("</svg>")) + "</svg>";
      // @ts-ignore
      svg = svg.replaceAll("  ", "");

      var canvas = document.createElement("canvas");
      var context = canvas.getContext("2d");

      if (context != null) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        const v = Canvg.fromString(context, svg);

        v.render();

        var imgData = canvas.toDataURL("image/png", 1);

        if ((yy + 200) > 275) {
          yy = neueSeite();
        } else {
          yy = neueZeile(yy, fs)
        }
        doc.text(msg('System'), links, yy)

        doc.addImage(imgData, "PNG", 5, yy, 200, 200, undefined, "FAST");   // FAST = komprimiert (sonst einige MB)

        letzteSeite();
      }

    }

    // ---

    let filename: any = "d2beam.pdf";

    if (app.hasSaveFS_Access && app.isMac) {
      filename = window.prompt(
        "Name der Datei mit Extension, z.B. d2beam.pdf\nDie Datei wird im Default Download Ordner gespeichert",
        "d2beam.pdf"
      );
    } else if (app.hasSaveFS_Access) {
      // filename = window.prompt(
      //   "Name der Datei mit Extension, z.B. d2beam.pdf\nDie Datei wird im Default Download Ordner gespeichert",
      //   "d2beam.pdf"

      try {
        // @ts-ignore
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: currentFilenamePDF,
          startIn: lastFileHandlePDF,
          types: [{
            description: "pdf file",
            accept: { "application/pdf": [".pdf"] }
          }]
        });
        lastFileHandlePDF = fileHandle
        currentFilenamePDF = fileHandle.name

        const fileStream = await fileHandle.createWritable();

        let blobPDF = new Blob([doc.output('blob')], { type: 'application/pdf' });

        //  WRITE FILE
        await fileStream.write(blobPDF);
        await fileStream.close();

      } catch (error: any) {
        // Abbrechen im Speichern-Dialog ist kein Fehler
        if (error?.name !== 'AbortError') alert(error.message);
      }

      return
    }

    try {
      doc.save(filename);
    } catch (error: any) {
      alert(error.message);
    }

  }
}


//----------------------------------------------------------------------------------------------
function pdf_einflusslinien(yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  // je Einflusslinie Bild, Größtwerte und Ordinaten
  for (const text of einfluss_erlaeuterung()) yy = pdf_absatz(text, yy, links, fs);
  const lasten_text = einfluss_lasten_text();
  if (lasten_text !== '') {
    yy = pdf_absatz(lasten_text, yy, links, fs);
    yy = pdf_absatz(einfluss_lasten_erlaeuterung(), yy, links, fs);
  }

  const bilder = einfluss_bilder();
  for (let nr = 0; nr < einfluss_liste.length; nr++) {
    const bild = bild_aus_svg(bilder.svg[nr]);
    yy = neueZeile(yy, fs, 1);
    if (yy + bild.hoehe + 20 > 270) yy = neueSeite();
    yy = pdf_absatz('<b>' + msg('Einflusslinie') + ' ' + einfluss_liste[nr].name + '</b>', yy, links, fs);
    let bildtext = msg('Bild: Last') + ' ' + lastrichtung_text(bilder.lastrichtung);
    if (bilder.stellung !== 0) bildtext += ', ' + einfluss_wert_text(nr, bilder.lastrichtung, bilder.stellung);
    yy = pdf_absatz(bildtext, yy, links, fs);
    if (bild.url !== '') {
      doc.addImage(bild.url, "PNG", links, yy - 2, bild.breite, bild.hoehe, undefined, "FAST");
      yy += bild.hoehe + 5;
    }
    const tabellen = [{ titel: '', tabelle: einfluss_extremtabelle(nr) }, { titel: '', tabelle: einfluss_auswertungstabelle(nr) }];
    tabellen.push(...einfluss_stellungen(nr), { titel: '', tabelle: einfluss_tabelle(nr) });
    for (const t of tabellen) {
      const kopf = t.tabelle.kopf.map((text): [string, string] => [text, '']);
      if (t.titel !== '') yy = pdf_absatz(t.titel, yy, links, fs);
      yy = pdf_tabelle('', kopf, t.tabelle.zeilen, yy, links, fs);
    }
  }
  return yy;
}

//----------------------------------------------------------------------------------------------
function bild_aus_svg(svg: string): { url: string, breite: number, hoehe: number } {
  //--------------------------------------------------------------------------------------------
  // Bild ohne den leeren Rand, Abmessungen in mm
  const leer = { url: '', breite: 0, hoehe: 0 };
  svg = svg.replace(/\r?\n|\r/g, "").trim();
  svg = svg.substring(0, svg.indexOf("</svg>")) + "</svg>";
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) return leer;
  Canvg.fromString(context, svg).render();

  const daten = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let x1 = canvas.width, x2 = -1, z1 = canvas.height, z2 = -1;
  for (let z = 0; z < canvas.height; z++) {
    for (let x = 0; x < canvas.width; x++) {
      if (daten[4 * (z * canvas.width + x) + 3] === 0) continue;
      x1 = Math.min(x1, x); x2 = Math.max(x2, x);
      z1 = Math.min(z1, z); z2 = Math.max(z2, z);
    }
  }
  if (x2 < 0) return leer;

  const breite_pix = x2 - x1 + 1;
  const hoehe_pix = z2 - z1 + 1;
  const ausschnitt = document.createElement("canvas");
  ausschnitt.width = breite_pix;
  ausschnitt.height = hoehe_pix;
  ausschnitt.getContext("2d")?.drawImage(canvas, x1, z1, breite_pix, hoehe_pix, 0, 0, breite_pix, hoehe_pix);
  const mm = Math.min(0.2, 170 / breite_pix, 180 / hoehe_pix);      // Schrift gut lesbar, höchstens Seitenbreite
  return { url: ausschnitt.toDataURL("image/png", 1), breite: breite_pix * mm, hoehe: hoehe_pix * mm };
}

//----------------------------------------------------------------------------------------------
// Tabelle der Federgelenke (Federkraft F, Federverformung s), wie ausgabe_gelenkfedern in ausgabe.ts
function pdf_gelenkfedern(index: number, kombi: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const zeilen: { ielem: number, i: number, name: string, c: number, F: number, s: number, s_pl: number, nichtlinear: boolean, plastisch: boolean, Fy: number, N: number, interaktion: boolean, zustand: string }[] = [];
  for (let ielem = 0; ielem < nelem; ielem++) {
    if (!el[ielem].isActive || typeof el[ielem].get_gelenkfeder_werte !== 'function') continue;
    for (const w of el[ielem].get_gelenkfeder_werte(index, kombi)) zeilen.push({ ielem: ielem, ...w });
  }
  if (zeilen.length === 0) return yy;
  const mit_plastisch = zeilen.some((z) => z.nichtlinear);
  const mit_interaktion = zeilen.some((z) => z.interaktion);

  yy = testSeite(yy, fs, 1, 3 + zeilen.length);
  doc.setFontSize(fs);
  doc.setFont("freesans_bold");
  doc.text(msg('Federgelenke'), links, yy);
  yy = neueZeile(yy, fs, 1);

  const breiten = !mit_plastisch ? [15, 15, 35, 25, 30, 25]
    : mit_interaktion ? [12, 14, 17, 19, 18, 17, 17, 18, 17, 19] : [13, 15, 20, 22, 21, 20, 20, 20, 19];
  const el_table = new pdf_table(doc, links, breiten);
  const kurz = "";                                  // Einheiten in der Zeile unter der Tabelle
  el_table.htmlText("El No", 0, "center", yy);
  el_table.htmlText(msg('Gelenk'), 1, "center", yy);
  el_table.htmlText(msg('Kennlinie'), 2, "center", yy);
  el_table.htmlText("c", 3, "center", yy);
  el_table.htmlText(mit_plastisch ? "F<sub>F</sub>" : "F<sub>F</sub> [kN, kNm]", 4, "center", yy);
  el_table.htmlText(mit_plastisch ? "s" + kurz : "s [mm, mrad]", 5, "center", yy);
  if (mit_plastisch) {
    el_table.htmlText("s<sub>pl</sub>" + kurz, 6, "center", yy);
    el_table.htmlText(msg('Zustand'), 7, "center", yy);
    el_table.htmlText("F<sub>y</sub>", 8, "center", yy);
    if (mit_interaktion) el_table.htmlText("N [kN]", 9, "center", yy);
  }
  doc.setFont("freesans_normal");
  yy = neueZeile(yy, fs, 1);

  for (const z of zeilen) {
    el_table.htmlText(el_name(z.ielem), 0, "center", yy);
    el_table.htmlText(['N', 'V', 'M'][z.i % 3] + (z.i < 3 ? 'a' : 'e'), 1, "center", yy);
    el_table.htmlText(z.name, 2, "center", yy);
    el_table.htmlText(myFormat(z.c, 0, 2), 3, "right", yy, 5);
    el_table.htmlText(myFormat(z.F, 2, 2), 4, "right", yy, 5);
    el_table.htmlText(myFormat(z.s * 1000.0, 2, 3), 5, "right", yy, 5);
    if (mit_plastisch) {
      el_table.htmlText(Number.isFinite(z.s_pl) ? myFormat(z.s_pl * 1000.0, 2, 3) : '-', 6, "right", yy, 5);
      el_table.htmlText(z.nichtlinear ? z.zustand : '-', 7, "center", yy);
      el_table.htmlText(Number.isFinite(z.Fy) ? myFormat(z.Fy, 2, 2) : '-', 8, "right", yy, 3);
      if (mit_interaktion) el_table.htmlText(z.interaktion ? myFormat(z.N, 2, 2) : '-', 9, "right", yy, 3);
    }
    yy = neueZeile(yy, fs, 1);
  }
  if (mit_plastisch) {
    doc.text(msg('F_F, F_y in kN bzw. kNm, s, s_pl in mm bzw. mrad'), links, yy);
    yy = neueZeile(yy, fs, 1);
  }
  return yy;
}

//----------------------------------------------------------------------------------------------
// Laststeigerung (Stufe 4): Schritte, Traglastfaktor, Last-Verformungs-Kurve, wie ausgabe_laststeigerung
function pdf_laststeigerung(index: number, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const ls = laststeigerung[index];
  if (!ls) return yy;
  const einheit = ls.kontroll_richtung === 2 ? 'mrad' : 'mm';

  yy = neueZeile(yy, fs, 1);
  yy = testSeite(yy, fs, 1, 4 + Math.min(ls.schritte.length, 10));
  doc.setFontSize(fs);
  doc.setFont("freesans_bold");
  doc.text(msg('Laststeigerung'), links, yy);
  yy = neueZeile(yy, fs, 1);

  const el_table = new pdf_table(doc, links, [18, 26, 20, 35, 85]);
  el_table.htmlText(msg('Schritt'), 0, "center", yy);
  el_table.htmlText(msg('Kombination'), 1, "center", yy);
  el_table.htmlText("λ", 2, "center", yy);
  el_table.htmlText(kontroll_text(ls) + " [" + einheit + "]", 3, "center", yy);
  el_table.htmlText(msg('Ereignisse'), 4, "left", yy);
  doc.setFont("freesans_normal");
  yy = neueZeile(yy, fs, 1);

  ls.schritte.forEach((sch, i) => {
    el_table.htmlText(String(i + 1), 0, "center", yy);
    el_table.htmlText(komb_name(sch.kombi - 1), 1, "center", yy);
    el_table.htmlText(myFormat(sch.lambda, 3, 4), 2, "right", yy, 5);
    el_table.htmlText(myFormat(sch.u * 1000.0, 3, 3), 3, "right", yy, 5);
    el_table.htmlText(sch.ereignisse.join('; '), 4, "left", yy);
    yy = neueZeile(yy, fs, 1);
  });

  for (const text of laststeigerung_ergebnistext(ls)) {
    for (const zeile of doc.splitTextToSize(text, 175)) {
      yy = testSeite(yy, fs, 1, 1);
      doc.text(zeile, links, yy);
      yy = neueZeile(yy, fs, 1);
    }
  }

  // Last-Verformungs-Kurve
  const kurve = kurve_laststeigerung(ls);
  if (kurve.length > 2) {
    const B = 100, H = 55;                      // mm
    yy = testSeite(yy, fs, 1, 18);
    const x0 = links + 15, y0 = yy + H + 4;
    const umin = Math.min(...kurve.map((k) => k.u), 0), umax = Math.max(...kurve.map((k) => k.u), 0);
    const lmax = Math.max(...kurve.map((k) => k.lambda)) || 1.0;
    const du = (umax - umin) || 1.0;
    const X = (u: number) => x0 + (u - umin) / du * B;
    const Y = (l: number) => y0 - l / lmax * H;
    doc.setDrawColor(140);
    doc.line(x0, Y(0), x0 + B, Y(0), "S");
    doc.line(X(0), y0, X(0), y0 - H, "S");
    for (const m of achs_marken(umin, umax, 5, [X(umin), X(umax)], 16, X)) {
      doc.line(m.pos, y0, m.pos, y0 + 1.5, "S");
      if (m.text !== '') doc.text(m.text, m.pos, y0 + 5, { align: 'center' });
    }
    for (const m of achs_marken(0, lmax, 5, [Y(lmax)], 5, Y)) {
      doc.line(x0 - 1.5, m.pos, x0, m.pos, "S");
      if (m.text !== '') doc.text(m.text, x0 - 2, m.pos + 1, { align: 'right' });
    }
    doc.setDrawColor(31, 95, 191);
    const zu_gross = kurve_neigung_zu_gross(ls);        // gestrichelt, wo die Verformungen nicht mehr klein sind
    for (let i = 1; i < kurve.length; i++) {
      if (zu_gross[i - 1] || zu_gross[i]) {
        doc.setLineDashPattern([1.5, 1], 0);
        doc.setDrawColor(128);
      } else {
        doc.setLineDashPattern([], 0);
        doc.setDrawColor(31, 95, 191);
      }
      doc.line(X(kurve[i - 1].u), Y(kurve[i - 1].lambda), X(kurve[i].u), Y(kurve[i].lambda), "S");
    }
    doc.setLineDashPattern([], 0);
    doc.setDrawColor(0);
    doc.text(myFormat(lmax, 2, 3), x0 - 2, Y(lmax) + 1, { align: 'right' });
    doc.text('λ', X(0), y0 - H - 2, { align: 'center' });
    doc.text(myFormat(umin, 2, 2), X(umin), y0 + 5, { align: 'center' });
    doc.text(myFormat(umax, 2, 2), X(umax), y0 + 5, { align: 'center' });
    doc.text(kontroll_text(ls) + ' [' + einheit + ']', x0 + B / 2, y0 + 10, { align: 'center' });
    yy = y0 + 12;
    yy = neueZeile(yy, fs, 1);
  }

  // Kriechen und Schwinden: Verschiebung über der Zeit (logarithmisch)
  if (zeit_kurve_zeigen(ls)) {
    const zk = kurve_zeit(ls);
    const B = 100, H = 55;
    yy = testSeite(yy, fs, 1, 18);
    const x0 = links + 15, y0 = yy + H + 4;
    const umin = Math.min(...zk.map((k) => k.u), 0), umax = Math.max(...zk.map((k) => k.u), 0);
    const du = (umax - umin) || 1.0;
    const ax = zeit_achse(zk.map((k) => k.t));
    const X = (t: number) => x0 + ax.X(t) * B;
    const Y = (u: number) => y0 - (u - umin) / du * H;
    doc.setDrawColor(140);
    doc.line(x0, Y(0), x0 + B, Y(0), "S");
    doc.line(x0, y0, x0, y0 - H, "S");
    for (const m of ax.marken) {
      doc.line(X(m.t), y0, X(m.t), y0 + 1.5, "S");
      doc.text(m.text, X(m.t), y0 + 5, { align: 'center' });
    }
    for (const m of achs_marken(umin, umax, 5, [Y(umin), Y(umax)], 5, Y)) {
      doc.line(x0 - 1.5, m.pos, x0, m.pos, "S");
      if (m.text !== '') doc.text(m.text, x0 - 2, m.pos + 1, { align: 'right' });
    }
    doc.setDrawColor(31, 95, 191);
    for (let i = 1; i < zk.length; i++) doc.line(X(zk[i - 1].t), Y(zk[i - 1].u), X(zk[i].t), Y(zk[i].u), "S");
    doc.setDrawColor(0);
    doc.text(myFormat(umax, 2, 2), x0 - 2, Y(umax) + 1, { align: 'right' });
    if (umin < 0) doc.text(myFormat(umin, 2, 2), x0 - 2, Y(umin) + 1, { align: 'right' });
    doc.text(kontroll_text(ls) + ' [' + einheit + ']', x0, y0 - H - 2, { align: 'left' });
    doc.text('t [' + msg('Tage') + '] (' + msg('logarithmisch') + ')', x0 + B / 2, y0 + 10, { align: 'center' });
    yy = y0 + 12;
    yy = neueZeile(yy, fs, 1);
  }
  return yy;
}

//----------------------------------------------------------------------------------------------
// Tabelle der nichtlinearen Knotenfedern, wie ausgabe_knotenfedern in ausgabe.ts
function pdf_knotenfedern(index: number, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const zeilen = knotenfeder_zeilen(index);
  if (zeilen.length === 0) return yy;

  yy = neueZeile(yy, fs, 1);
  yy = testSeite(yy, fs, 1, 4 + zeilen.length);
  doc.setFontSize(fs);
  doc.setFont("freesans_bold");
  doc.text(msg('Knotenfedern nichtlinear'), links, yy);
  yy = neueZeile(yy, fs, 1);

  const el_table = new pdf_table(doc, links, [15, 17, 22, 22, 22, 22, 20, 30]);
  el_table.htmlText(msg('Knoten'), 0, "center", yy);
  el_table.htmlText(msg('Richtung'), 1, "center", yy);
  el_table.htmlText(msg('Kennlinie'), 2, "center", yy);
  el_table.htmlText(msg('Ausfall bei'), 3, "center", yy);
  el_table.htmlText("c", 4, "center", yy);
  el_table.htmlText("F<sub>F</sub>", 5, "center", yy);
  el_table.htmlText("s", 6, "center", yy);
  el_table.htmlText(msg('Zustand'), 7, "center", yy);
  doc.setFont("freesans_normal");
  yy = neueZeile(yy, fs, 1);

  for (const z of zeilen) {
    el_table.htmlText(String(z.nod + 1), 0, "center", yy);
    el_table.htmlText(["x'", "z'", 'φ'][z.richtung], 1, "center", yy);
    el_table.htmlText(z.kennlinie || '-', 2, "center", yy);
    el_table.htmlText(ausfall_text(z.richtung, z.ausfall), 3, "center", yy);
    if (z.starr) el_table.htmlText(msg('starr'), 4, "center", yy);
    else el_table.htmlText(myFormat(z.c, 0, 2), 4, "right", yy, 5);
    el_table.htmlText(myFormat(z.F, 2, 2), 5, "right", yy, 5);
    el_table.htmlText(myFormat(z.s * 1000.0, 2, 3), 6, "right", yy, 5);
    el_table.htmlText(z.zustand, 7, "center", yy);
    yy = neueZeile(yy, fs, 1);
  }
  doc.text(msg('F_F in kN bzw. kNm, s in mm bzw. mrad'), links, yy);
  yy = neueZeile(yy, fs, 1);
  return yy;
}

//----------------------------------------------------------------------------------------------
// Tabelle der Schnittgrößen und lokalen Verformungen eines Elements mit eingefügten Extremstellen
function pdf_schichtspannungen(lf_index: number, theorie2: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  // Tabellen wie in der Ausgabe (ausgabe_schicht.ts): Beton an den Schichtgrenzen, Stahl je Lage, σ in N/mm²
  if (!hat_schichtstaebe() && !hat_ideell_staebe()) return yy
  const tabellen = schicht_tabellen(lf_index, ausgabe_gleichgewichtSG, theorie2)
  if (tabellen.length === 0) return yy
  yy = neueZeile(yy, fs, 1);
  yy = testSeite(yy, fs, 1, 6);
  doc.setFont("freesans_bold");
  doc.text(SCHICHT_TITEL(), links, yy);
  yy = neueZeile(yy, fs, 1);
  for (const [it, t] of tabellen.entries()) {
    yy = testSeite(yy, fs, 1, Math.min(t.zeilen.length + 3, 12));
    if (it > 0) yy = neueZeile(yy, fs, 1);
    doc.setFont("freesans_bold");
    doc.text(t.titel, links, yy);
    yy = neueZeile(yy, fs, 1);
    // Textspalte so breit wie der längste Text (Spannglied mit Bewehrungssatz), bei mehr als 180 mm kleinere Schrift
    let fst = fs;
    let breite_text = 46;
    let breite_wert = 24;
    doc.setFont("freesans_normal");
    for (; ; fst--) {
      doc.setFontSize(fst);
      breite_text = 46;
      for (const z of t.zeilen) breite_text = Math.max(breite_text, htmlBreite(z.text) + 3);
      breite_wert = 24 * fst / fs;
      if (16 + breite_text + t.xs.length * breite_wert <= 180 || fst <= 7) break;
    }
    doc.setFont("freesans_bold");
    const tab = new pdf_table(doc, links, [16, breite_text, ...t.xs.map(() => breite_wert)]);
    tab.htmlText("z̄ [cm]", 0, "center", yy);
    t.xs.forEach((x, k) => tab.htmlText("x = " + myFormat(x, 2, 2) + " m" + (x === t.x_max_M ? " *" : ""), k + 2, "center", yy));
    doc.setFont("freesans_normal");
    yy = neueZeile(yy, fs, 1);
    for (const z of t.zeilen) {
      tab.htmlText(myFormat(z.zbar, 1, 1), 0, "right", yy, 5);
      tab.htmlText(z.text, 1, "left", yy, 2);
      if (z.stahl) doc.setFont("freesans_bold");
      z.werte.forEach((v, k) => tab.htmlText(myFormat(v, 2, 2), k + 2, "right", yy, 5));
      if (z.stahl) doc.setFont("freesans_normal");
      yy = neueZeile(yy, fs, 1);
    }
    doc.setFontSize(fs);
    if (t.x_max_M !== null) {
      doc.setFontSize(fs - 1);
      doc.text("* " + msg('Stelle des betragsgrößten Moments'), links, yy);
      doc.setFontSize(fs);
      yy = neueZeile(yy, fs, 1);
    }
    if (t.dehnungen.length > 0) {
      // Dehnungen des Betons aus Spannung, Kriechen und Schwinden, Spalten wie oben
      yy = testSeite(yy, fs, 1, 6);
      doc.text(DEHNUNG_TITEL(), links, yy);
      yy = neueZeile(yy, fs, 1);
      for (const z of t.dehnungen) {
        if (z.erste) tab.htmlText(myFormat(z.zbar, 1, 1), 0, "right", yy, 5);
        tab.htmlText(z.text, 1, "left", yy, 2);
        z.werte.forEach((v, k) => tab.htmlText(myFormat(v, 4, 4), k + 2, "right", yy, 5));
        yy = neueZeile(yy, fs, 1);
      }
    }
  }
  yy = pdf_spannglieder(lf_index, theorie2, yy, links, fs)
  return pdf_hauptspannungen(lf_index, theorie2, yy, links, fs)
}

//----------------------------------------------------------------------------------------------
// Spannglieder: σ_p und P = σ_p · A_p entlang der Lauflänge, Tabellen wie in der Ausgabe (ausgabe_schicht.ts)
function pdf_spannglieder(lf_index: number, theorie2: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const tabellen = spann_tabellen(lf_index, ausgabe_gleichgewichtSG, theorie2)
  if (tabellen.length === 0) return yy
  yy = neueZeile(yy, fs, 1);
  yy = testSeite(yy, fs, 1, 6);
  doc.setFont("freesans_bold");
  doc.text(SPANN_TITEL(), links, yy);
  doc.setFont("freesans_normal");
  yy = neueZeile(yy, fs, 1);
  for (const t of tabellen) {
    yy = pdf_tabelle('<b>' + spann_untertitel(t) + '</b>', SPANN_KOPF(t.zeit), t.zeilen.map((z) => spann_zeile_text(z, t.zeit)), yy, links, fs,
      t.zeilen.map(() => SPANN_KOPF(t.zeit).map((_, k) => k === spann_spalte_sp(t))));
  }
  doc.setFontSize(fs - 1);
  let hinweis = SPANN_HINWEIS()
  if (tabellen.some((t) => t.ohne_verbund)) hinweis += '. ' + SPANN_HINWEIS_OHNE()
  if (tabellen.some((t) => t.zeit)) hinweis += '. ' + SPANN_HINWEIS_ZEIT()
  for (const zeile of doc.splitTextToSize(hinweis, 180)) {
    yy = testSeite(yy, fs, 1, 1);
    doc.text(zeile, links, yy);
    yy = neueZeile(yy, fs, 1);
  }
  doc.setFontSize(fs);
  return pdf_spann_grenzen(lf_index, theorie2, yy, links, fs)
}

//----------------------------------------------------------------------------------------------
// Vergleich von σ_p mit den Grenzen nach EN 1992-1-1, Tabelle wie in der Ausgabe (ausgabe_schicht.ts)
function pdf_spann_grenzen(lf_index: number, theorie2: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const g = spann_grenz_tabelle(lf_index, ausgabe_gleichgewichtSG, theorie2)
  if (g.zeilen.length > 0) {
    yy = neueZeile(yy, fs, 1);
    yy = pdf_tabelle('<b>' + GRENZ_TITEL() + '</b>', GRENZ_KOPF(), g.zeilen.map(grenz_zeile_text), yy, links, fs,
      g.zeilen.map((z) => [false, false, false, false, false, false, !z.n.eingehalten]));
  }
  if (g.hinweise.length === 0) return yy
  doc.setFontSize(fs - 1);
  for (const zeile of doc.splitTextToSize(g.hinweise.join(' '), 180)) {
    yy = testSeite(yy, fs, 1, 1);
    doc.text(zeile, links, yy);
    yy = neueZeile(yy, fs, 1);
  }
  doc.setFontSize(fs);
  return yy
}

//----------------------------------------------------------------------------------------------
// Hauptspannungen im Beton (Schichtenstab), Tabellen wie in der Ausgabe (ausgabe_schicht.ts)
function pdf_hauptspannungen(lf_index: number, theorie2: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  const tabellen = haupt_tabellen(lf_index, ausgabe_gleichgewichtSG, theorie2)
  if (tabellen.length === 0) return yy
  yy = neueZeile(yy, fs, 1);
  yy = testSeite(yy, fs, 1, 6);
  doc.setFont("freesans_bold");
  doc.text(HAUPT_TITEL(), links, yy);
  yy = neueZeile(yy, fs, 1);
  for (const [it, t] of tabellen.entries()) {
    yy = testSeite(yy, fs, 1, Math.min(t.zeilen.length + 3, 12));
    if (it > 0) yy = neueZeile(yy, fs, 1);
    doc.setFont("freesans_bold");
    doc.text(t.titel + (t.fctm > 0 ? ",  f_ctm = " + myFormat(t.fctm, 1, 2) + " N/mm²" : ""), links, yy);
    yy = neueZeile(yy, fs, 1);
    const tab = new pdf_table(doc, links, t.fctm > 0 ? [16, 16, 20, 20, 20, 20, 18, 12] : [16, 16, 20, 20, 20, 20, 18]);
    tab.htmlText("x [m]", 0, "center", yy);
    tab.htmlText("z̄ [cm]", 1, "center", yy);
    tab.htmlText("σ<sub>x</sub>", 2, "center", yy);
    tab.htmlText("τ<sub>xz</sub>", 3, "center", yy);
    tab.htmlText("σ<sub>1</sub>", 4, "center", yy);
    tab.htmlText("σ<sub>2</sub>", 5, "center", yy);
    tab.htmlText("θ<sub>1</sub> [°]", 6, "center", yy);
    if (t.fctm > 0) tab.htmlText(msg('Riss'), 7, "center", yy);
    doc.setFontSize(fs);
    doc.setFont("freesans_normal");
    yy = neueZeile(yy, fs, 1);
    for (const z of t.zeilen) {
      yy = testSeite(yy, fs, 1, 1);
      if (z.erste) tab.htmlText(myFormat(z.x, 2, 2) + (z.x === t.x_max_M ? " *" : ""), 0, "right", yy, 5);
      tab.htmlText(myFormat(z.zbar, 1, 1), 1, "right", yy, 5);
      haupt_werte(z).forEach((v, k) => {
        if (k === 2 && z.riss) doc.setFont("freesans_bold");
        tab.htmlText(haupt_text(v, k), k + 2, "right", yy, 5);
        if (k === 2 && z.riss) doc.setFont("freesans_normal");
      });
      if (t.fctm > 0 && z.riss) tab.htmlText(msg('ja'), 7, "center", yy);
      yy = neueZeile(yy, fs, 1);
    }
    if (t.x_max_M !== null) {
      doc.setFontSize(fs - 1);
      doc.text("* " + msg('Stelle des betragsgrößten Moments'), links, yy);
      doc.setFontSize(fs);
      yy = neueZeile(yy, fs, 1);
    }
  }
  doc.setFontSize(fs - 1);
  for (const zeile of doc.splitTextToSize(HAUPT_HINWEIS(), 180)) {
    yy = testSeite(yy, fs, 1, 1);
    doc.text(zeile, links, yy);
    yy = neueZeile(yy, fs, 1);
  }
  doc.setFontSize(fs);
  return yy
}

function pdf_sg_tabelle(ielem: number, lf_index: number, str_Vz: string, theorie2: boolean, yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------

  // Spalte „Extremwert“ am Ende; dafür etwas schmalere Spalten als früher
  const mitPress = nelem_Balken_Bettung > 0
  const iExtrem = mitPress ? 8 : 7
  let el_table = System === 0
    ? new pdf_table(doc, links, mitPress ? [18, 19, 19, 19, 19, 19, 19, 22, 24] : [18, 19, 19, 19, 19, 19, 19, 24])
    : new pdf_table(doc, links, [20, 20, 20, 20, 20, 20, 20, 25]);
  if (System === 0) {
    el_table.htmlText("x [m]", 0, "center", yy);
    el_table.htmlText("N [kN]", 1, "center", yy);
    el_table.htmlText(str_Vz + " [kN]", 2, "center", yy);
    el_table.htmlText("M<sub>y</sub> [kNm]", 3, "center", yy);
    el_table.htmlText("u<sub>xL</sub> [mm]", 4, "center", yy);
    el_table.htmlText("w<sub>zL</sub> [mm]", 5, "center", yy);
    el_table.htmlText("ß [mrad]", 6, "center", yy);
    if (mitPress) {
      el_table.htmlText("press [kN/m]", 7, "center", yy);
    }
  } else {
    el_table.htmlText("x [m]", 0, "center", yy);
    el_table.htmlText("N [kN]", 1, "center", yy);
    el_table.htmlText("u<sub>xL</sub> [mm]", 2, "center", yy);
    el_table.htmlText("w<sub>zL</sub> [mm]", 3, "center", yy);

  }
  doc.setFontSize(fs);
  doc.setFont("freesans_normal");
  yy = neueZeile(yy, fs, 1);

    const zeilen = sg_zeilen(el[ielem], lf_index, ausgabe_gleichgewichtSG, theorie2)
  const symbolV = (THIIO_flag === 1 && ausgabe_gleichgewichtSG) ? 'T' : 'V'

  // Wert fett, wenn an dieser Stelle ein Extremwert der Schnittgröße g liegt
  const wert = (z: TZeile, g: string, text: string, spalte: number) => {
    const fett = z.max.has(g) || z.min.has(g)
    if (fett) doc.setFont("freesans_bold");
    el_table.htmlText(text, spalte, "right", yy, 5);
    if (fett) doc.setFont("freesans_normal");
  }

  for (const z of zeilen) {
    const xtext = z.neu ? myFormat(z.x, 3, 3) : myFormat(z.x, 2, 2)
    if (System === 0) {
      el_table.htmlText(xtext, 0, "center", yy);
      wert(z, 'N', myFormat(z.N, 2, 2), 1);
      wert(z, 'V', myFormat(z.V, 2, 2), 2);
      wert(z, 'M', myFormat(z.M, 2, 2), 3);
      el_table.htmlText(myFormat(z.u * 1000, 3, 3), 4, "right", yy, 5);
      el_table.htmlText(myFormat(z.w * 1000, 3, 3), 5, "right", yy, 5);
      el_table.htmlText(myFormat(z.phi * 1000, 3, 3), 6, "right", yy, 5);
      if (mitPress) {
        el_table.htmlText(myFormat(z.press, 3, 3), 7, "right", yy, 5);
      }
      const mt = marken_text(z, symbolV)
      if (mt !== '') el_table.htmlText(mt, iExtrem, "left", yy, 2);
    } else {
      el_table.htmlText(xtext, 0, "center", yy);
      el_table.htmlText(myFormat(z.N, 2, 2), 1, "right", yy, 5);
      el_table.htmlText(myFormat(z.u * 1000, 3, 3), 2, "right", yy, 5);
      el_table.htmlText(myFormat(z.w * 1000, 3, 3), 3, "right", yy, 5);
    }
    yy = neueZeile(yy, fs, 1);
  }

  return yy;
}


//----------------------------------------------------------------------------------------------
function pdf_umhuellende(yy: number, links: number, fs: number): number {
  //--------------------------------------------------------------------------------------------
  // Tabellen der Umhüllenden wie im Ausdruck; je Element Schnittgrößen und Spannungen getrennt (Seitenbreite)
  const text = (w: string | THuelleZelle) => typeof w === 'string' ? w : w.text + (w.kombi ? ' (' + w.kombi + ')' : '')
  const fett = (t: THuelleTabelle) => t.zeilen.map((z) => z.map((w) => typeof w !== 'string' && w.fett))
  for (const b of huelle_bericht()) {
    if (yy > 240) yy = neueSeite();
    doc.line(links, yy, 200, yy, "S");
    yy = neueZeile(yy, fs, 1);
    yy = pdf_absatz('<b>' + msg('Umhüllende') + ': ' + b.titel + '</b> (' + b.kombis + ')', yy, links, fs);
    if (b.lager) {
      yy = pdf_tabelle('<b>' + msg('Lagerreaktionen') + '</b> ' + msg('im Knoten-Koordinatensystem'),
        b.lager.kopf, b.lager.zeilen.map((z) => z.map(text)), yy, links, fs, fett(b.lager));
    }
    for (const e of b.elemente) {
      yy = pdf_tabelle('<b>Element ' + e.name + '</b>', e.sg.kopf, e.sg.zeilen.map((z) => z.map(text)), yy, links, fs, fett(e.sg));
      if (e.sigma) yy = pdf_tabelle('', e.sigma.kopf, e.sigma.zeilen.map((z) => z.map(text)), yy, links, fs, fett(e.sigma));
    }
  }
  return yy;
}

//----------------------------------------------------------------------------------------------
function htmlBreite(text: string): number {
  //--------------------------------------------------------------------------------------------
  // Breite eines kurzen HTML-Texts (<sub>, <sup>) in der aktuellen Schrift
  return new pdf_table(doc, 0, [0]).getHtmlWidth(text);
}

//----------------------------------------------------------------------------------------------
function pdf_absatz(html: string, yy: number, links: number, fs: number, breite = 170): number {
  //--------------------------------------------------------------------------------------------
  // Absatz mit <b>…</b> (fett), <sub>, <sup>; Umbruch an Leerzeichen, danach eine neue Zeile
  doc.setFontSize(fs);
  html = html.replaceAll('&nbsp;', '\u00a0');
  const woerter: { text: string, fett: boolean }[] = [];
  let fett = false;
  for (const teil of html.split(/(<\/?b>)/)) {
    if (teil === '<b>') { fett = true; continue; }
    if (teil === '</b>') { fett = false; continue; }
    for (const w of teil.split(' ')) if (w !== '') woerter.push({ text: w, fett });
  }
  let x = links;
  for (const w of woerter) {
    doc.setFont(w.fett ? "freesans_bold" : "freesans_normal");
    const b = htmlBreite(w.text);
    if (x > links && x + b > links + breite) { yy = neueZeile(yy, fs, 1); x = links; }
    htmlText(w.text, x, yy);
    x += b + doc.getTextWidth(' ');
  }
  doc.setFont("freesans_normal");
  return neueZeile(yy, fs, 1);
}

//----------------------------------------------------------------------------------------------
function pdf_tabelle(titel: string, kopf: [string, string][], zeilen: string[][], yy: number, links: number, fs: number, fett: boolean[][] | null = null): number {
  //--------------------------------------------------------------------------------------------
  // Tabelle mit Überschrift; Spaltenbreiten aus dem breitesten Eintrag, bei mehr als 175 mm kleinere Schrift.
  // Erste Spalte zentriert, die anderen rechtsbündig und als Block unter dem Kopf zentriert; der Kopf wird auf
  // jeder neuen Seite wiederholt. &nbsp; misst htmlToPdfmake bei Text ohne Tags als sechs Zeichen, daher ersetzt.
  kopf = kopf.map(([k, t]) => [k.replaceAll('&nbsp;', ' ').replaceAll('<br>', ' '), t]);   // Zeilenumbruch nur am Bildschirm
  let fst = fs;
  let breiten: number[] = [], zelle: number[] = [];
  for (; ; fst--) {
    doc.setFontSize(fst);
    doc.setFont("freesans_bold");
    breiten = kopf.map(([k]) => htmlBreite(k) + 4);
    doc.setFont("freesans_normal");
    zelle = kopf.map(() => 0);
    for (const z of zeilen) z.forEach((w, j) => { zelle[j] = Math.max(zelle[j], doc.getTextWidth(w)); });
    breiten = breiten.map((b, j) => Math.max(b, zelle[j] + 4));
    if (breiten.reduce((a, b) => a + b, 0) <= 175 || fst <= 7) break;
  }
  const rand = breiten.map((b, j) => Math.max(2, (b - zelle[j]) / 2));
  const lz = zeilenAbstand * (fst * 0.352778);
  // Überschrift mit Kopf und mindestens drei Zeilen zusammenhalten
  if (yy + 5 * lz > 270) yy = neueSeite();
  if (titel) yy = pdf_absatz(titel, yy, links, fs);
  const tab = new pdf_table(doc, links, breiten);
  const kopfzeile = () => {
    doc.setFontSize(fst);
    doc.setFont("freesans_bold");
    kopf.forEach(([k], j) => tab.htmlText(k, j, "center", yy));
    doc.setFont("freesans_normal");
    yy += lz;
  };
  kopfzeile();
  zeilen.forEach((z, i) => {
    if (yy > 270) { doc.setFontSize(fs); yy = neueSeite(); kopfzeile(); }
    z.forEach((w, j) => {
      if (fett?.[i]?.[j]) doc.setFont("freesans_bold");
      tab.htmlText(w, j, j === 0 ? "center" : "right", yy, rand[j]);
      if (fett?.[i]?.[j]) doc.setFont("freesans_normal");
    });
    yy += lz;
  });
  doc.setFontSize(fs);
  return yy + 0.5 * lz;
}

//----------------------------------------------------------------------------------------------
async function pdf_diagramm(svg: string, B: number, H: number, yy: number, links: number, fs: number): Promise<number> {
  //--------------------------------------------------------------------------------------------
  // SVG (Pixel B × H) über Canvg als Bild in 170 mm Breite, 2,5-fache Auflösung
  const breite = 170, hoehe = breite * H / B;
  if (yy + hoehe > 275) yy = neueSeite();
  const canvas = document.createElement("canvas");
  canvas.width = 2.5 * B;
  canvas.height = 2.5 * H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return yy;
  const v = Canvg.fromString(ctx, svg);
  v.resize(2.5 * B, 2.5 * H, 'xMidYMid meet');
  await v.render();
  doc.addImage(canvas.toDataURL("image/png", 1), "PNG", links, yy, breite, hoehe, undefined, "FAST");   // FAST = komprimiert
  doc.setFontSize(fs);
  return yy + hoehe + 2;
}

//----------------------------------------------------------------------------------------------
async function pdf_zeitverlauf(yy: number, links: number, fs: number): Promise<number> {
  //--------------------------------------------------------------------------------------------
  // Stufe 5c: dieselben Absätze und Tabellen wie im Ergebnis-Tab, dazu die Diagramme aus dem Kurvenkasten
  yy = neueZeile(yy, fs, 1);
  for (const b of zeitverlauf_bericht()) {
    if (b.art === 'absatz') {
      yy = pdf_absatz(b.html, yy, links, fs);
    } else if (b.art === 'tabelle') {
      yy = neueZeile(yy, fs, 0.5);
      yy = pdf_tabelle(b.titel, b.kopf, b.zeilen, yy, links, fs);
    } else if (b.art === 'diagramm' && !b.nur_tab) {
      const B = 720;
      let H = 330;
      if (zeitverlauf_hoehe(420, b.unten) > 330) H = 420;       // drei Diagramme übereinander
      const svg = b.unten === 'H' || b.unten === 'KH' ? zeitverlauf_hysterese(B, H, `width="${B}" height="${H}"`, b.unten === 'KH' ? 'stoss' : b.feder ?? 0, true).svg
        : zeitverlauf_diagramme(B, H, `width="${B}" height="${H}"`, b.unten, b.feder ?? 0).svg;
      if (svg) yy = await pdf_diagramm(svg, B, H, yy, links, fs);
    }
  }
  return yy;
}
