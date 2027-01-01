import { stufe_sichtbar } from '../pages/umfang_zustand';
import { LitElement, css, html } from 'lit';
import { property, customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import '@shoelace-style/shoelace/dist/components/radio-button/radio-button.js';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';
import '@shoelace-style/shoelace/dist/components/radio-group/radio-group.js';
import '@shoelace-style/shoelace/dist/components/radio/radio.js';
import SlCheckbox from '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

import { check_if_name_exists } from '../pages/querschnitte';
import { myFormat, myFormat_en } from '../pages/utility';
import { alertdialog, AlertDialog } from '../pages/confirm_dialog';
import { CQuer_polygon } from '../pages/quer1';
import { TBeton, Zementklasse, festigkeitsklassen } from '../pages/kriechen_ec2';
import {
   QS_I, QS_KREIS, QS_ROHR, type TQuerschnittsform, form_ok, form_schubfaktor, form_werte, h0_aller_arten, ist_querschnittsform
} from '../pages/querschnittsformen';
import { bau_modus } from '../pages/kombination_nl';
import { TPolygonZeile, brutto_werte } from '../pages/schichtquerschnitt';
import './dr-dialog-polygon';
import type { drDialogPolygon } from './dr-dialog-polygon';
import { draw_querschnitt, export_svg, grafik_I, grafik_kreis, grafik_rechteck, grafik_TQ } from '../pages/querschnitt_grafik';
import { schmal_css } from '../styles/dialog-css';

// Profilename, E-Modul, A, Iy, Iz, Wichte, h, b, kappa_Vz, kappa_Vy

const PROFIL = Array(
   ['IPE 80', 210000, 7.64, 80.1, 8.5, 78.5, 80, 46, 0.38, 0],
   ['IPE 100', 210000, 10.3, 171, 15.9, 78.5, 100, 55, 0.385, 0],
   ['IPE 120', 210000, 13.2, 318, 27.7, 78.5, 120, 64, 0.386, 0],
   ['IPE 140', 210000, 16.4, 541, 44.9, 78.5, 140, 73, 0.385, 0],
   ['IPE 160', 210000, 20.1, 869, 68.3, 78.5, 160, 82, 0.387, 0],
   ['IPE 180', 210000, 23.9, 1320, 101, 78.5, 180, 91, 0.386, 0],
   ['IPE 200', 210000, 28.5, 1940, 142, 78.5, 200, 100, 0.385, 0],
   ['IPE 220', 210000, 33.4, 2770, 205, 78.5, 220, 110, 0.38, 0],
   ['IPE 240', 210000, 39.1, 3890, 284, 78.5, 240, 120, 0.375, 0],
   ['IPE 270', 210000, 45.9, 5790, 420, 78.5, 270, 135, 0.38, 0],
   ['IPE 300', 210000, 53.8, 8360, 604, 78.5, 300, 150, 0.386, 0.51],
   ['IPE 330', 210000, 62.6, 11770, 788, 78.5, 330, 160, 0.388, 0],
   ['IPE 360', 210000, 72.7, 16270, 1040, 78.5, 360, 170, 0.388, 0],
   ['IPE 400', 210000, 84.5, 23130, 1320, 78.5, 400, 180, 0.4, 0],
   ['IPE 450', 210000, 98.8, 33740, 1680, 78.5, 450, 190, 0.419, 0],
   ['IPE 500', 210000, 116, 48200, 2140, 78.5, 500, 200, 0.431, 0],
   ['IPE 550', 210000, 134, 67120, 2670, 78.5, 550, 210, 0.444, 0],
   ['IPE 600', 210000, 156, 92080, 3390, 78.5, 600, 220, 0.45, 0],
   ['I 80', 210000, 7.57, 77.8, 6.3, 78.5, 80, 42, 0, 0],
   ['I 100', 210000, 10.6, 171, 12.2, 78.5, 100, 50, 0, 0],
   ['I 120', 210000, 14.2, 328, 21.5, 78.5, 120, 58, 0, 0],
   ['I 140', 210000, 18.2, 573, 35.2, 78.5, 140, 66, 0, 0],
   ['I 160', 210000, 22.8, 935, 54.7, 78.5, 160, 74, 0, 0],
   ['I 180', 210000, 27.9, 1450, 81.3, 78.5, 180, 82, 0, 0],
   ['I 200', 210000, 33.4, 2140, 117, 78.5, 200, 90, 0, 0],
   ['I 220', 210000, 39.5, 3060, 162, 78.5, 220, 98, 0, 0],
   ['I 240', 210000, 46.1, 4250, 221, 78.5, 240, 106, 0, 0],
   ['I 260', 210000, 53.3, 5740, 288, 78.5, 260, 113, 0, 0],
   ['I 280', 210000, 61, 7590, 364, 78.5, 280, 119, 0, 0],
   ['I 300', 210000, 69, 9800, 451, 78.5, 300, 125, 0, 0],
   ['I 320', 210000, 77.7, 12510, 555, 78.5, 320, 131, 0, 0],
   ['I 340', 210000, 86.7, 15700, 674, 78.5, 340, 137, 0, 0],
   ['I 360', 210000, 97, 19610, 818, 78.5, 360, 143, 0, 0],
   ['I 380', 210000, 107, 24010, 975, 78.5, 380, 149, 0, 0],
   ['I 400', 210000, 118, 29210, 1160, 78.5, 400, 155, 0, 0],
   ['I 450', 210000, 147, 45850, 1730, 78.5, 450, 170, 0, 0],
   ['I 500', 210000, 179, 68740, 2480, 78.5, 500, 185, 0, 0],
   ['HEA 100', 210000, 21.2, 349, 134, 78.5, 96, 100, 0.225, 0],
   ['HEA 120', 210000, 25.3, 606, 231, 78.5, 114, 120, 0.22, 0],
   ['HEA 140', 210000, 31.4, 1030, 389, 78.5, 133, 140, 0.224, 0],
   ['HEA 160', 210000, 38.8, 1670, 616, 78.5, 152, 160, 0.229, 0],
   ['HEA 180', 210000, 45.3, 2510, 925, 78.5, 171, 180, 0.219, 0],
   ['HEA 200', 210000, 53.8, 3690, 1340, 78.5, 190, 200, 0.224, 0],
   ['HEA 220', 210000, 64.3, 5410, 1950, 78.5, 210, 220, 0.221, 0],
   ['HEA 240', 210000, 76.8, 7760, 2770, 78.5, 230, 240, 0.219, 0],
   ['HEA 260', 210000, 86.8, 10450, 3670, 78.5, 250, 260, 0.214, 0],
   ['HEA 280', 210000, 97.3, 13670, 4760, 78.5, 270, 280, 0.217, 0],
   ['HEA 300', 210000, 113, 18260, 6310, 78.5, 290, 300, 0.216, 0.66],
   ['HEA 320', 210000, 124, 22930, 6990, 78.5, 310, 300, 0.221, 0],
   ['HEA 340', 210000, 133, 27690, 7440, 78.5, 330, 300, 0.231, 0],
   ['HEA 360', 210000, 143, 33090, 7890, 78.5, 350, 300, 0.241, 0],
   ['HEA 400', 210000, 159, 45070, 8560, 78.5, 390, 300, 0.264, 0],
   ['HEA 450', 210000, 178, 63720, 9470, 78.5, 440, 300, 0.278, 0],
   ['HEA 500', 210000, 198, 86970, 10370, 78.5, 490, 300, 0.292, 0],
   ['HEA 550', 210000, 212, 111900, 10820, 78.5, 540, 300, 0.312, 0],
   ['HEA 600', 210000, 226, 141200, 11270, 78.5, 590, 300, 0.331, 0],
   ['HEA 650', 210000, 242, 175200, 11720, 78.5, 640, 300, 0.35, 0],
   ['HEA 700', 210000, 260.5, 248300, 12180, 78.5, 690, 300, 0.375, 0],
   ['HEA 800', 210000, 286, 303400, 12640, 78.5, 790, 300, 0.405, 0],
   ['HEA 900', 210000, 321, 422100, 13550, 78.5, 890, 300, 0.433, 0],
   ['HEA 1000', 210000, 347, 553800, 14000, 78.5, 990, 300, 0.459, 0],
   ['HEB 100', 210000, 26, 450, 167, 78.5, 100, 100, 0.228, 0],
   ['HEB 120', 210000, 34, 864, 318, 78.5, 120, 120, 0.223, 0],
   ['HEB 140', 210000, 43, 1510, 550, 78.5, 140, 140, 0.219, 0],
   ['HEB 160', 210000, 54.3, 2490, 889, 78.5, 160, 160, 0.227, 0],
   ['HEB 180', 210000, 65.3, 3830, 1360, 78.5, 180, 180, 0.224, 0],
   ['HEB 200', 210000, 78.1, 5700, 2000, 78.5, 200, 200, 0.223, 0],
   ['HEB 220', 210000, 91, 8090, 2840, 78.5, 220, 220, 0.22, 0],
   ['HEB 240', 210000, 106, 11260, 3920, 78.5, 240, 240, 0.219, 0],
   ['HEB 260', 210000, 118, 14920, 5130, 78.5, 260, 260, 0.215, 0],
   ['HEB 280', 210000, 131, 19270, 6590, 78.5, 280, 280, 0.217, 0],
   ['HEB 300', 210000, 149, 25170, 8560, 78.5, 300, 300, 0.216, 0],
   ['HEB 320', 210000, 161, 30820, 9240, 78.5, 320, 300, 0.223, 0],
   ['HEB 340', 210000, 171, 36660, 9690, 78.5, 340, 300, 0.233, 0],
   ['HEB 360', 210000, 181, 43190, 10140, 78.5, 360, 300, 0.243, 0],
   ['HEB 400', 210000, 198, 57680, 10820, 78.5, 400, 300, 0.266, 0],
   ['HEB 450', 210000, 218, 79890, 11720, 78.5, 450, 300, 0.282, 0],
   ['HEB 500', 210000, 239, 107200, 12620, 78.5, 500, 300, 0.296, 0],
   ['HEB 550', 210000, 254, 136700, 13080, 78.5, 550, 300, 0.316, 0],
   ['HEB 600', 210000, 270, 171000, 13530, 78.5, 600, 300, 0.335, 0],
   ['HEB 650', 210000, 286, 210600, 13980, 78.5, 650, 300, 0.353, 0],
   ['HEB 700', 210000, 306, 256900, 14440, 78.5, 700, 300, 0.377, 0],
   ['HEB 800', 210000, 334, 359100, 14900, 78.5, 800, 300, 0.408, 0],
   ['HEB 900', 210000, 371, 494100, 15820, 78.5, 900, 300, 0.436, 0],
   ['HEB 1000', 210000, 400, 644700, 16280, 78.5, 1000, 300, 0.461, 0],
   ['HEM 100', 210000, 53.2, 1140, 399, 78.5, 120, 106, 0.26, 0],
   ['HEM 120', 210000, 66.4, 2020, 703, 78.5, 140, 126, 0.249, 0],
   ['HEM 140', 210000, 80.6, 3290, 1140, 78.5, 160, 146, 0.242, 0],
   ['HEM 160', 210000, 97.1, 5100, 1760, 78.5, 180, 166, 0.245, 0],
   ['HEM 180', 210000, 113, 7480, 2580, 78.5, 200, 186, 0.24, 0],
   ['HEM 200', 210000, 131, 10640, 3650, 78.5, 220, 206, 0.237, 0],
   ['HEM 220', 210000, 149, 14600, 5010, 78.5, 240, 226, 0.234, 0],
   ['HEM 240', 210000, 200, 24290, 8150, 78.5, 270, 248, 0.231, 0],
   ['HEM 260', 210000, 220, 31310, 10450, 78.5, 290, 268, 0.227, 0],
   ['HEM 280', 210000, 240, 39550, 13460, 78.5, 310, 288, 0.227, 0],
   ['HEM 300', 210000, 303, 59200, 19400, 78.5, 340, 310, 0.225, 0],
   ['HEM 320', 210000, 312, 68130, 19710, 78.5, 359, 309, 0.231, 0],
   ['HEM 340', 210000, 316, 76370, 19710, 78.5, 377, 309, 0.24, 0],
   ['HEM 360', 210000, 319, 84870, 19520, 78.5, 395, 308, 0.249, 0],
   ['HEM 400', 210000, 326, 104100, 19340, 78.5, 432, 307, 0.267, 0],
   ['HEM 450', 210000, 335, 131500, 19340, 78.5, 478, 307, 0.288, 0],
   ['HEM 500', 210000, 344, 161900, 19150, 78.5, 524, 306, 0.308, 0],
   ['HEM 550', 210000, 354, 198000, 19160, 78.5, 572, 306, 0.327, 0],
   ['HEM 600', 210000, 364, 237400, 18980, 78.5, 620, 305, 0.345, 0],
   ['HEM 650', 210000, 374, 281700, 18980, 78.5, 668, 305, 0.362, 0],
   ['HEM 700', 210000, 383, 329300, 18800, 78.5, 716, 304, 0.379, 0],
   ['HEM 800', 210000, 404, 442600, 18630, 78.5, 814, 313, 0.41, 0],
   ['HEM 900', 210000, 424, 570400, 18450, 78.5, 910, 302, 0.437, 0],
   ['HEM 1000', 210000, 444, 722300, 18460, 78.5, 1008, 302, 0.462, 0],
   ['Rohr 33,7x2,5', 210000, 2.45, 3.00, 3.00, 78.5, 33.7, 33.7, 0, 0],
   ['Rohr 33,7x4,0', 210000, 3.73, 4.19, 4.19, 78.5, 33.7, 33.7, 0, 0],
   ['Rohr 42,4x2,5', 210000, 3.13, 6.26, 6.26, 78.5, 42.4, 42.4, 0, 0],
   ['Rohr 42,4x4,0', 210000, 4.84, 8.99, 8.99, 78.5, 42.4, 42.4, 0, 0],
   ['Rohr 48,3x2,5', 210000, 3.60, 9.46, 9.46, 78.5, 48.3, 48.3, 0, 0],
   ['Rohr 48,3x4', 210000, 5.57, 13.8, 13.8, 78.5, 48.3, 48.3, 0, 0],
   ['Rohr 48,3x5', 210000, 6.80, 16.2, 16.2, 78.5, 48.3, 48.3, 0, 0],
   ['Rohr 60,3x2,5', 210000, 4.54, 19.00, 19.00, 78.5, 60.3, 60.3, 0, 0],
   ['Rohr 60,3x4', 210000, 7.07, 28.2, 28.2, 78.5, 60.3, 60.3, 0, 0],
   ['Rohr 60,3x5', 210000, 8.69, 33.5, 33.5, 78.5, 60.3, 60.3, 0, 0],
   ['Rohr 76,1x2,5', 210000, 5.78, 39.2, 39.2, 78.5, 76.1, 76.1, 0, 0],
   ['Rohr 76,1x4', 210000, 9.06, 59.1, 59.1, 78.5, 76.1, 76.1, 0, 0],
   ['Rohr 76,1x5', 210000, 11.2, 70.9, 70.9, 78.5, 76.1, 76.1, 0, 0],
   ['Rohr 88,9x3', 210000, 8.10, 74.8, 74.8, 78.5, 88.9, 88.9, 0, 0],
   ['Rohr 88,9x5', 210000, 13.2, 116, 116, 78.5, 88.9, 88.9, 0, 0],
   ['Rohr 88,9x6,3', 210000, 16.3, 140, 140, 78.5, 88.9, 88.9, 0, 0],
   ['Rohr 101,6x4', 210000, 12.3, 146, 146, 78.5, 101.6, 101.6, 0, 0],
   ['Rohr 101,6x6,3', 210000, 18.9, 215, 215, 78.5, 101.6, 101.6, 0, 0],
   ['Rohr 101,6x8', 210000, 23.5, 260, 260, 78.5, 101.6, 101.6, 0, 0],
   ['Rohr 101,6x10', 210000, 28.8, 305, 305, 78.5, 101.6, 101.6, 0, 0],
   ['Rohr 114,3x4', 210000, 13.9, 211, 211, 78.5, 114.3, 114.3, 0, 0],
   ['Rohr 114,3x6,3', 210000, 21.4, 313, 313, 78.5, 114.3, 114.3, 0, 0],
   ['Rohr 114,3x8', 210000, 26.7, 379, 379, 78.5, 114.3, 114.3, 0, 0],
   ['Rohr 114,3x10', 210000, 32.8, 450, 450, 78.5, 114.3, 114.3, 0, 0],
   ['Rohr 139,7x4', 210000, 17.1, 393, 393, 78.5, 139.7, 139.7, 0, 0],
   ['Rohr 139,7x6,3', 210000, 26.4, 589, 589, 78.5, 139.7, 139.7, 0, 0],
   ['Rohr 139,7x8', 210000, 33.1, 720, 720, 78.5, 139.7, 139.7, 0, 0],
   ['Rohr 139,7x12,5', 210000, 50, 1020, 1020, 78.5, 139.7, 139.7, 0, 0],
   ['Rohr 168,3x4', 210000, 20.6, 697, 697, 78.5, 168.3, 168.3, 0, 0],
   ['Rohr 168,3x8', 210000, 40.3, 1297, 1297, 78.5, 168.3, 168.3, 0, 0],
   ['Rohr 168,3x10', 210000, 49.7, 1564, 1564, 78.5, 168.3, 168.3, 0, 0],
   ['Rohr 168,3x12,5', 210000, 61.2, 1868, 1868, 78.5, 168.3, 168.3, 0, 0],
   ['Rohr 177,8x5', 210000, 27.1, 1014, 1014, 78.5, 177.8, 177.8, 0, 0],
   ['Rohr 177,8x8', 210000, 42.7, 1541, 1541, 78.5, 177.8, 177.8, 0, 0],
   ['Rohr 177,8x10', 210000, 52.7, 1862, 1862, 78.5, 177.8, 177.8, 0, 0],
   ['Rohr 177,8x12,5', 210000, 64.9, 2230, 2230, 78.5, 177.8, 177.8, 0, 0],
   ['Rohr 193,7x6,3', 210000, 37.1, 1630, 1630, 78.5, 193.7, 193.7, 0, 0],
   ['Rohr 193,7x10', 210000, 57.7, 2442, 2442, 78.5, 193.7, 193.7, 0, 0],
   ['Rohr 193,7x16', 210000, 89.3, 3554, 3554, 78.5, 193.7, 193.7, 0, 0],
   ['Rohr 219,1x6,3', 210000, 42.1, 2386, 2386, 78.5, 219.1, 219.1, 0, 0],
   ['Rohr 219,1x10', 210000, 65.7, 3598, 3598, 78.5, 219.1, 219.1, 0, 0],
   ['Rohr 219,1x12,5', 210000, 81.1, 4345, 4345, 78.5, 219.1, 219.1, 0, 0],
   ['Rohr 219,1x20', 210000, 125, 6261, 6261, 78.5, 219.1, 219.1, 0, 0],
   ['Rohr 244,5x6,3', 210000, 47.1, 3346, 3346, 78.5, 244.5, 244.5, 0, 0],
   ['Rohr 244,5x10', 210000, 73.7, 5073, 5073, 78.5, 244.5, 244.5, 0, 0],
   ['Rohr 244,5x12,5', 210000, 91.1, 6147, 6147, 78.5, 244.5, 244.5, 0, 0],
   ['Rohr 244,5x25', 210000, 172, 10520, 10520, 78.5, 244.5, 244.5, 0, 0],
   ['Rohr 273,0x6,3', 210000, 52.8, 4696, 4696, 78.5, 273, 273, 0, 0],
   ['Rohr 273,0x10', 210000, 82.6, 7154, 7154, 78.5, 273, 273, 0, 0],
   ['Rohr 273,0x12,5', 210000, 102, 8697, 8697, 78.5, 273, 273, 0, 0],
   ['Rohr 273,0x25', 210000, 195, 15130, 15130, 78.5, 273, 273, 0, 0],
   ['Rohr 323,9x6,3', 210000, 62.9, 7929, 7929, 78.5, 323.9, 323.9, 0, 0],
   ['Rohr 323,9x10', 210000, 98.6, 12160, 12160, 78.5, 323.9, 323.9, 0, 0],
   ['Rohr 323,9x12,5', 210000, 122, 14850, 14850, 78.5, 323.9, 323.9, 0, 0],
   ['Rohr 323,9x25', 210000, 235, 26400, 26400, 78.5, 323.9, 323.9, 0, 0],
);

@localized()
@customElement('dr-rechteckquerschnitt')
export class drRechteckQuerSchnitt extends LitElement {
   name_changed = false;
   private _initialName = '';
   private new_cross_section = true;

   @state() private art = 1;                     // gewählte Querschnittsart, für die sichtbaren Zeilen
   @state() private form_kappa = 0.0;            // Schubfaktor aus den Maßen (I-Querschnitt, Rohr, Vollkreis), 0 = Maße fehlen
   private form_kappa_gilt = false;              // Schubfaktor übernommen: bei neuen Maßen mitrechnen
   @state() private grafik_rechteck_an = false;
   @state() private grafik_TQ_an = false;
   @state() private grafik_rechteck_ok = false;   // Grafik konnte gezeichnet werden (für Export)
   @state() private grafik_TQ_ok = false;

   @property({ type: String }) title = 'D2Beam RechteckQuerschnitt';
   @property({ type: String }) EA = 'EA =';
   @state() EI = 'EI =';

   static get styles() {
      return [css`
         :host { color-scheme: light dark; }

         input,
         label {
            font-size: 1rem;
            width: 6rem;
            border-radius: 4px;
         }

         @media (prefers-color-scheme: dark) {
            input:disabled {
            color: var(--table_fg, #000);
            -webkit-text-fill-color: var(--table_fg, #000);
            background-color: var(--table_bg, var(--table-bgcolor-light));
            }
         }

         button,
         select {
            font-size: 1rem;
            border-radius: 4px;
            border-width: 1px;

            padding: 0.4rem;
         }

         button:active {
            background-color: darkorange;
         }
         input[type='number']::-webkit-inner-spin-button,
         input[type='number']::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
         }

         /* Firefox */
         input[type='number'] {
            -moz-appearance: textfield;
         }

         input:invalid {
            outline: 2px solid #dd0000;
         }

         /* Umschalter Rechteck/Querschnittswerte/Profil/TQ: Outline-Buttons ohne eigenen Hintergrund,
            sie liegen auf der Tabellenfarbe -> Tabellen-Textfarbe (Tab ꔷꔷꔷ). Ausgewählt bzw. beim
            Hovern: Akzentfarbe als Hintergrund mit weißer Schrift. */
         @media (prefers-color-scheme: dark) {
            sl-radio-button::part(button) { color: var(--table_fg, white); }
         }

         @media (prefers-color-scheme: light) {
            sl-radio-button::part(button) { color: var(--table_fg, var(--sl-color-neutral-600)); }
         }

         sl-radio-button::part(button--checked),
         sl-radio-button::part(button):hover {
            color: white;
         }

         /* .input_int {
        width: 3.125rem;
        margin: 0;
        padding: 1px;
        border-top: 1px solid #444;
        border-bottom: 1px solid #444;
        border-left: 0;
        border-right: 0;
        border-radius: 0;
        text-align: center;
      } */

         td,
         th {
            padding: 2px;
            margin: 3px;
            /*width: 10em;*/
         }

         table {
            border: none;
            border-spacing: 0px;
            padding: 5px;
            margin: 5px;
            /* Farben wie die Tabellen, einstellbar im Tab ꔷꔷꔷ */
            background-color: var(--table_bg, var(--table-bgcolor-light));
            border-radius: 5px;
            font-size: 1rem;
            color: var(--table_fg, black);
         }

      /* Beschriftungen der Shoelace-Elemente erben die Textfarbe nicht von selbst; im dunklen Design
         wären sie hell auf hellem Grund. So nehmen sie die Textfarbe der Umgebung: in der Tabelle
         die der Tabellen (Tab ꔷꔷꔷ), sonst die des Dialogs. */
      sl-checkbox::part(label),
      sl-radio::part(label),
      sl-radio-group::part(form-control-label) {
        color: inherit;
      }

      /* schmaler Bildschirm: Knöpfe der Querschnittsart in zwei Reihen */
      #id_defquerschnitt::part(button-group__base) {
        flex-wrap: wrap;
      }

         td.selected {
            /*background-color: rgb(206, 196, 46);*/
            color: rgb(13, 13, 13);
         }

         td.highlight {
            background-color: orange;
            color: darkslateblue;
         }

         dialog {
            color: black;
         }

         /*Festlegung im Default-Stylesheet der Browser*/
         dialog:not([open]) {
            display: none;
         }

         /*Styling der geöffneten Popup-Box*/
         dialog[open] {
            max-width: min(33rem, 95vw);
            background: #fffbf0;
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            /*margin: 4rem auto;*/
            max-height: 90vh;
            overflow-y: auto;
         }

         dialog::backdrop {
            background: hsl(201 50% 40% /0.5);
         }

         .btn_small {
            background-color: rgb(64, 64, 64);
            /* background-color:transparent; */
            border: none;
            color: white;
            padding: 0.2rem 0.5rem; /* 0.4375 0.75rem;*/
            font-size: 1rem;
            font-weight: 900;
            cursor: pointer;
            margin-left: 0rem;
            margin-right: 0rem;
            margin-bottom: 0rem;
            margin-top: 0rem;
            border-radius: 3px;
            font-family: 'Times New Roman', Times, serif;
         }
         /* Darker background on mouse-over */
         .btn_small:hover {
            background-color: var(--user_accent, RoyalBlue);   /* Akzentfarbe aus Tab ꔷꔷꔷ */
         }

         .grafik_buttons {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
            margin: 0.5rem 5px;
         }

         .grafik {
            margin: 0 5px 0.5rem 5px;
            padding: 4px;
            background-color: white;
            border: thin solid #e7c157;
            border-radius: 5px;
            color: black;
         }

         .grafik_hinweis {
            padding: 1rem 0.5rem;
            color: #a00000;
            font-size: 0.9rem;
         }

         .grafik_werte {
            font-size: 0.875rem;
            padding: 0 0.25rem 0.25rem 0.25rem;
         }

         /* Smartphone: Platz für Einheit und Info-Knopf */
         @media (max-width: 600px) {
            #querschnittwerte_table td input {
               width: 4rem;
            }
         }
      `, schmal_css];
   }

   constructor() {
      super();
   }

   private filterZahl(e: Event) {
      const input = e.target as HTMLInputElement;
      input.value = input.value.replace(/[^0-9.,eE+-]/g, '');
   }

   async firstUpdated() {
      console.log("firstUpdated")
      const shadow = this.shadowRoot;
      if (shadow) {
         let sel = shadow?.getElementById('id_profil_select') as HTMLSelectElement;
         for (let i = 0; i < PROFIL.length; i++) {
            let option = document.createElement('option') as HTMLOptionElement;

            option.value = option.textContent = String(PROFIL[i][0]);

            sel.appendChild(option);

            this.name_changed = false;
         }

      }
   }

   //----------------------------------------------------------------------------------------------
   // Kriechen und Schwinden (Stufe 6b): Eingabe in den Dialog schreiben bzw. lesen (null = weder Kriechen noch Schwinden)
   set_beton(b: TBeton | null) {
      const r = this.shadowRoot!;
      const w = b ?? new TBeton();
      const el = <T extends HTMLElement>(id: string) => r.getElementById(id) as T;
      el<HTMLInputElement>('id_kr_kriechen').checked = w.kriechen;
      el<HTMLInputElement>('id_kr_schwinden').checked = w.schwinden;
      el<HTMLSelectElement>('id_kr_klasse').value = String(w.fck);
      el<HTMLSelectElement>('id_kr_zement').value = w.zement;
      el<HTMLInputElement>('id_kr_rh').value = String(w.RH);
      el<HTMLInputElement>('id_kr_h0').value = String(w.h0);
      el<HTMLInputElement>('id_kr_alter').value = String(w.alter_einbau);
      el<HTMLInputElement>('id_kr_ts').value = String(w.ts);
      el<HTMLInputElement>('id_kr_vor').checked = w.schwinden_vor_einbau;
      el<HTMLInputElement>('id_kr_et').checked = w.e_t;
      el<HTMLInputElement>('id_kr_nl').checked = w.nichtlinear;
      (el<HTMLDetailsElement>('id_kr_details')).open = !!b && (b.kriechen || b.schwinden);
      (el<HTMLDetailsElement>('id_kr_details')).hidden = bau_modus !== 2;   // nur bei Bauzuständen mit Kriechen und Schwinden (Tab Haupt)
      this._h0_anzeigen(Number(el<HTMLInputElement>('id_defquerschnitt').value));
   }
   // wirksame Dicke, mit der d2beam bei h0 = 0 rechnet, neben das Eingabefeld schreiben; art = Querschnittsart 1 bis 8
   private _h0_anzeigen(art: number) {
      const r = this.shadowRoot;
      const anzeige = r?.getElementById('id_kr_h0_auto');
      if (!r || !anzeige) return;
      const zahl = (id: string) => Number((r.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim());
      let stegbreite_oben = zahl('id_TQ_stegbreite_oben');
      let flanschhoehe = zahl('id_TQ_flanschhoehe');
      if (art === QS_I) {
         stegbreite_oben = zahl('id_form_tw');
         flanschhoehe = zahl('id_form_tf');
      }
      const h0 = h0_aller_arten({
         definedQuerschnitt: art, width: zahl('width'), height: zahl('height'),
         flanschbreite: zahl('id_TQ_flanschbreite'), flanschhoehe,
         stegbreite_oben, stegbreite_unten: zahl('id_TQ_stegbreite_unten'),
         steghoehe: zahl('id_TQ_steghoehe'), polygon: this.polygon, wanddicke: zahl('id_form_t'), ausrundung: zahl('id_form_r')
      });
      if (!(h0 > 0)) {
         anzeige.textContent = '(' + msg('bitte eingeben') + ')';
      } else if (art >= 4) {
         anzeige.textContent = '(' + msg('aus A und Umfang') + ': ' + h0.toFixed(1) + ' mm)';
      } else {
         anzeige.textContent = '(' + msg('aus b, h') + ': ' + h0.toFixed(1) + ' mm)';
      }
   }
   get_beton(): TBeton | null {
      const r = this.shadowRoot!;
      const el = <T extends HTMLElement>(id: string) => r.getElementById(id) as T;
      const zahl = (id: string, std: number) => { const v = Number(el<HTMLInputElement>(id).value.replace(/,/g, '.').trim()); return Number.isFinite(v) ? v : std; };
      const b = new TBeton();
      b.kriechen = el<HTMLInputElement>('id_kr_kriechen').checked;
      b.schwinden = el<HTMLInputElement>('id_kr_schwinden').checked;
      if (!b.kriechen && !b.schwinden) return null;
      b.fck = Number(el<HTMLSelectElement>('id_kr_klasse').value);
      b.zement = el<HTMLSelectElement>('id_kr_zement').value as Zementklasse;
      b.RH = Math.min(100, Math.max(0, zahl('id_kr_rh', 50)));
      b.h0 = Math.max(0, zahl('id_kr_h0', 0));
      b.alter_einbau = Math.max(0.5, zahl('id_kr_alter', 28));
      b.ts = Math.max(0, zahl('id_kr_ts', 3));
      b.schwinden_vor_einbau = el<HTMLInputElement>('id_kr_vor').checked;
      b.e_t = el<HTMLInputElement>('id_kr_et').checked;
      b.nichtlinear = el<HTMLInputElement>('id_kr_nl').checked;
      return b;
   }

   init_name_changed(wert: boolean, name: string) {
      console.log('in init_name_changed');
      this.name_changed = false;
      this._initialName = name;
      this.new_cross_section = wert;

      if (wert === true) (this.shadowRoot?.getElementById('qname') as HTMLInputElement).value = '';  // neuer Queschnitt

      this.update_mode_ui();   // <-- neu
      this._update_EA_EI();
      this.umfang_anwenden();
   }

   //----------------------------------------------------------------------------------------------
   umfang_anwenden() {
      // Faktor Dehnsteifigkeit in der kleinsten Stufe nur zeigen, wenn er nicht 1 ist, dann wirkt er
      const faktor = Number((this.shadowRoot?.getElementById('id_fakt_dehn') as HTMLInputElement).value.replace(/,/g, '.').trim());
      const zeile = this.shadowRoot?.getElementById('id_zeile_fakt_dehn') as HTMLElement;
      zeile.style.display = stufe_sichtbar('B') || faktor !== 1 ? '' : 'none';
   }

   //----------------------------------------------------------------------------------------------
   _valueChanged() {
      console.log('value changed in dr-rechteckquerschnitt');
      this.name_changed = true;
   }

   //----------------------------------------------------------------------------------------------

   render() {
      return html`
         <dialog id="dialog_rechteck">
            <h2>${msg('Eingabe des Querschnitts')}</h2>

            <table id="querschnittwerte_table">
               <tbody>
                  <tr>
                     <td title="der Name des Querschnitts wird bei der Elementeingabe benötigt, für jeden Querschnitt ist ein eigener Name zu vergeben">
                        ${msg('Name (eindeutig):')}
                     </td>
                     <td colspan="2">
                        <input id="qname" type="text" style="width:95%;" value="Rechteck" @change="${this._valueChanged}"  maxlength="50" />
                     </td>
                  </tr>
                  <tr>
                     <td colspan="4">
                        <sl-radio-group label=${msg('Definition des Querschnitts')} name="defquerschnitt" id="id_defquerschnitt" value="1" class="radio-group-querschnitt">
                           <sl-radio-button value="1" id="id_rechteck" @click="${this._rechteck}">${msg('Rechteck')}</sl-radio-button>
                           <sl-radio-button value="2" id="id_werte" @click="${this._werte}">${msg('Querschnittswerte')}</sl-radio-button>
                           <sl-radio-button value="3" id="id_profile" @click="${this._profil}">${msg('Profil')}</sl-radio-button>
                           <sl-radio-button value="4" id="id_TQ" @click="${this._TQ}">${msg('TQ')}</sl-radio-button>
                           <sl-radio-button value="5" id="id_polygon" @click="${this._polygon}">${msg('Polygon')}</sl-radio-button>
                           <sl-radio-button value="6" id="id_form_i" @click="${this._form_i}">${msg('I-Querschnitt')}</sl-radio-button>
                           <sl-radio-button value="7" id="id_form_rohr" @click="${this._form_rohr}">${msg('Rohr')}</sl-radio-button>
                           <sl-radio-button value="8" id="id_form_kreis" @click="${this._form_kreis}">${msg('Vollkreis')}</sl-radio-button>
                        </sl-radio-group>
                     </td>
                  </tr>

                  <tr>
                     <td title="die Querschnittshöhe ist für die Grafik immer einzugeben">
                        ${this._text_hoehe()}
                     </td>
                     <td><input id="height" type="number" step="any" value="40" @change="${this._recalc_Rechteck}" @input="${this._redraw_rechteck}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>
                  <tr style="display: ${this.art === QS_ROHR || this.art === QS_KREIS ? 'none' : ''}">
                     <td><span id="id_row_width">${this.art === QS_I ? msg('Flanschbreite') + ':' : msg('Querschnittbreite:')}</span></td>
                     <td><input id="width" type="number" step="any" value="30" @change="${this._recalc_Rechteck}" @input="${this._redraw_rechteck}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>

                  <tr style="display: ${this.art === QS_I ? '' : 'none'}">
                     <td>${msg('Stegdicke')}:</td>
                     <td><input id="id_form_tw" type="number" step="any" value="" @input="${this._form_rechnen}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>
                  <tr style="display: ${this.art === QS_I ? '' : 'none'}">
                     <td>${msg('Flanschdicke')}:</td>
                     <td><input id="id_form_tf" type="number" step="any" value="" @input="${this._form_rechnen}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>
                  <tr style="display: ${this.art === QS_I ? '' : 'none'}">
                     <td>${msg('Ausrundung r:')}</td>
                     <td><input id="id_form_r" type="number" step="any" min="0" value="" placeholder="0" title="${msg('Radius zwischen Steg und Flansch, leer = ohne Ausrundung')}" @input="${this._form_rechnen}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>
                  <tr style="display: ${this.art === QS_ROHR ? '' : 'none'}">
                     <td>${msg('Wanddicke')}:</td>
                     <td><input id="id_form_t" type="number" step="any" value="" @input="${this._form_rechnen}" /></td>
                     <td>&nbsp;[cm]</td>
                  </tr>

                  <tr>
                     <td>
                        <span id="id_row_traeg_y" style="visibility:visible">I<sub>y</sub>:</span>
                     </td>
                     <td>
                        <input id="traeg_y" type="number" step="any" value="160000" disabled @change="${this._update_EA_EI}" @input="${this._update_EA_EI}" />
                     </td>
                     <td>&nbsp;[cm<sup>4</sup>]</td>
                  </tr>
                  <tr>
                     <td>
                        <span id="id_row_area" disabled style="visibility:visible">A:</span>
                     </td>
                     <td>
                        <input id="area" type="number" step="any" value="1200" disabled  @change="${this._update_EA_EI}" @input="${this._update_EA_EI}"/>
                     </td>
                     <td>&nbsp;[cm²]</td>
                  </tr>
                  <tr>
                     <td title="Abstand Oberkante Querschnitt zum Schwerpunkt (positiver Wert), wird nur für Temperaturberechnung benötigt">
                        <span id="id_row_zso" disabled style="visibility:visible">z<sub>so</sub>:</span>
                     </td>
                     <td>
                        <input id="zso" type="number"  step="any" value="0" disabled />
                     </td>
                     <td>&nbsp;[cm]</td>
                     <td>
                        <button class="btn_small" @click="${this.info_zso}">i</button>
                     </td>
                  </tr>

                  <tr>
                     <td>${msg('E-Modul:')}</td>
                     <td><input id="emodul" type="number" step="any" value="30000" @change="${this._update_EA_EI}" @input="${this._update_EA_EI}"/></td>
                     <td>&nbsp;[MN/m²]</td>
                  </tr>
                  <tr>
                     <td>${msg('Wichte:')}</td>
                     <td><input id="wichte" type="number" step="any" value="0" /></td>
                     <td>
                        &nbsp;[kN/m³]
                     </td>
                     <td>
                        <button class="btn_small" @click="${this.info_wichte}">i</button>
                     </td>
                  </tr>
                  <tr>
                     <td>${msg('Schubfaktor:')}</td>
                     <td>
                        <input id="schubfaktor" type="number" step="any" value="0.0" @input="${this._schubfaktor_von_hand}" />
                     </td>
                     <td>
                        &nbsp;[-]
                     </td>
                     <td>
                        <button class="btn_small" @click="${this.info_schubfaktor}">i</button>
                     </td>
                  </tr>
                  <tr id="id_zeile_form_kappa" style="display: ${ist_querschnittsform(this.art) ? '' : 'none'}">
                     <td>${msg('aus den Maßen:')} ${this.form_kappa > 0 ? myFormat(this.form_kappa, 1, 4) : '–'}</td>
                     <td colspan="2">
                        <sl-button id="id_form_kappa_uebernehmen" ?disabled=${!(this.form_kappa > 0)} @click="${this._form_kappa_uebernehmen}">${msg('übernehmen')}</sl-button>
                     </td>
                  </tr>
                  <tr>
                     <td>${msg('Querdehnzahl:')}</td>
                     <td>
                        <input id="querdehnzahl" type="number" step="any" value="0.3" @input="${this._form_rechnen}" />
                     </td>
                     <td>&nbsp;[-]</td>
                  </tr>
                  <tr>
                     <td>${msg('Temp-Koeffizient')} &alpha;<sub>T</sub>:</td>
                     <td><input id="alpha_t" type="text" value="1.e-5" maxlength="10" @input=${this.filterZahl}
                     pattern="[+\\-]?([0-9]+([.,][0-9]*)?|[.,][0-9]+)([eE][+\\-]?[0-9]+)?" /></td>
                     <td>&nbsp;[1/K]</td>
                  </tr>
                  <tr id="id_zeile_fakt_dehn">
                     <td>${msg('Faktor Dehnsteifigkeit:')}</td>
                     <td><input id="id_fakt_dehn" type="number" step="any" value="1.0" /></td>
                     <td>
                        &nbsp;[-]
                     </td>
                     <td>
                        <button class="btn_small" @click="${this.info_dehnsteifigkeit}">i</button>
                     </td>
                  </tr>
               </tbody>
            </table>

            <details id="id_kr_details">
               <summary>${msg('Kriechen und Schwinden (EC 2, Anhang B)')}</summary>
               <table>
                  <tr>
                     <td><sl-checkbox id="id_kr_kriechen">${msg('Kriechen')}</sl-checkbox></td>
                     <td><sl-checkbox id="id_kr_schwinden">${msg('Schwinden')}</sl-checkbox></td>
                  </tr>
                  <tr>
                     <td>${msg('Festigkeitsklasse')}</td>
                     <td><select id="id_kr_klasse">${festigkeitsklassen.map(([n, f]) => html`<option value="${f}">${n}</option>`)}</select></td>
                  </tr>
                  <tr>
                     <td>${msg('Zementklasse')}</td>
                     <td><select id="id_kr_zement"><option value="S">S</option><option value="N">N</option><option value="R">R</option></select></td>
                  </tr>
                  <tr>
                     <td>${msg('relative Luftfeuchte RH')}</td>
                     <td><input id="id_kr_rh" type="number" step="any" value="50" style="width: 5rem" /> %</td>
                  </tr>
                  <tr>
                     <td>${msg('wirksame Dicke h0 = 2A/u')}</td>
                     <td><input id="id_kr_h0" type="number" step="any" value="0" style="width: 5rem" /> mm
                        <span id="id_kr_h0_auto"></span></td>
                  </tr>
                  <tr>
                     <td>${msg('Betonalter beim Einbau')}</td>
                     <td><input id="id_kr_alter" type="number" step="any" value="28" style="width: 5rem" /> ${msg('Tage')}</td>
                  </tr>
                  <tr>
                     <td>${msg('Ende der Nachbehandlung ts')}</td>
                     <td><input id="id_kr_ts" type="number" step="any" value="3" style="width: 5rem" /> ${msg('Tage')}</td>
                  </tr>
                  <tr>
                     <td colspan="2"><sl-checkbox id="id_kr_vor">${msg('Schwinden vor dem Einbau beim Einbau ansetzen')}</sl-checkbox></td>
                  </tr>
                  <tr>
                     <td colspan="2"><sl-checkbox id="id_kr_et">${msg('E-Modul abhängig vom Betonalter E(t) (EC 2, 3.1.2)')}</sl-checkbox></td>
                  </tr>
                  <tr>
                     <td colspan="2"><sl-checkbox id="id_kr_nl">${msg('Nichtlinear kriechen, wenn σ_c > 0,45 f_ck(t₀) (EC 2, Gl. (3.7))')}</sl-checkbox></td>
                  </tr>
               </table>
               <p style="font-size: 0.8rem; max-width: 36rem;">
                  ${msg('Wirkt nur bei Kombinationen mit einer Dauer (Dialog der nichtlinearen Kombinationen). Der E-Modul oben gilt als E_cm; die Kriechzahl nach EC 2 bezieht sich auf 1,05 E_cm und wird deshalb durch 1,05 geteilt. h0 = 0: d2beam berechnet 2A/u beim Rechteck, TQ, Polygon, I-Querschnitt, Rohr und Vollkreis selbst, der ganze äußere Umfang trocknet dabei aus. Bei Querschnittswerten, beim Hohlkasten und wenn ein Teil der Oberfläche nicht austrocknet, gib h0 selbst ein. Das Betonalter beim Einbau gilt für Stäbe, die von Anfang an da sind, zu Beginn der Kette, sonst ab ihrer Bauphase. Für Fertigteile und Ortbeton getrennte Querschnitte anlegen. E(t): der E-Modul oben gilt mit 28 Tagen, jüngerer Beton verformt sich unter neuen Lasten stärker (E_cm(t) = (f_cm(t)/f_cm)^0,3 E_cm).')}
               </p>
            </details>

            <div id="id_rechteck_grafik_bereich">
               <div class="grafik_buttons">
                  <sl-button @click="${this._toggle_grafik_rechteck}">
                     ${this.grafik_rechteck_an ? msg('Grafik ausblenden') : msg('Querschnitt anzeigen')}
                  </sl-button>
                  ${this.grafik_rechteck_an
            ? html`<sl-button ?disabled=${!this.grafik_rechteck_ok} @click="${this._export_rechteck}">${msg('SVG speichern')}</sl-button>`
            : ''}
               </div>
               <div id="id_rechteck_grafik" class="grafik" ?hidden=${!this.grafik_rechteck_an}></div>
            </div>

            <form method="dialog">
               <sl-button id="Anmeldung" value="ok" @click="${this._dialog_ok}">${msg('ok')}</sl-button>
               <sl-button id="Abbruch" value="cancel" @click="${this._dialog_abbruch}">${msg('Abbrechen')}</sl-button>
               <div style="float: right;font-size:0.875rem;">${this.EA}<br>${this.EI}</div>
            </form>
         </dialog>

         <dialog id="dialog_profil">
            <h2>${msg('Wähle ein Profil')}</h2>

            <select name="profile" id="id_profil_select"></select>
            <br /><br />

            <sl-radio-group label=${msg('Beanspruchung um Querschnittsachse')} name="achse" value="y" id="id_querschnittsachse">
               <sl-radio value="y">y</sl-radio>
               <sl-radio value="z">z</sl-radio>
            </sl-radio-group>
            <br /><br />

            <sl-checkbox id="id_profilname_uebernehmen" checked>${msg('Profilname für Name des Querschnitts übernehmen')}</sl-checkbox>
            <br /><br />

            <form method="dialog">
               <sl-button id="id_btn_profil_ok" value="ok" @click="${this._dialog_profil_ok}">${msg('ok')}</sl-button>
               <sl-button id="id_btn_profil_abbruch" value="cancel" @click="${this._dialog_profil_abbruch}">${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>

         <!--               T - Querschnitt -->

         <dialog id="dialog_TQ">
            <h2>${msg('T-Querschnitt')}</h2>

            <table id="querschnittwerte_table_TQ">
               <tbody>
                  <tr>
                     <td>${msg('Flanschbreite')}</td>
                     <td>
                        <input id="id_TQ_flanschbreite" type="number" step="any" value="" @input="${this._redraw_TQ}" />
                     </td>
                     <td>cm</td>
                  </tr>
                  <tr>
                     <td>${msg('Flanschhöhe')}</td>
                     <td>
                        <input id="id_TQ_flanschhoehe" type="number" step="any" value="" @input="${this._redraw_TQ}" />
                     </td>
                     <td>cm</td>
                  </tr>
                  <tr>
                     <td>${msg('Stegbreite oben')}</td>
                     <td>
                        <input id="id_TQ_stegbreite_oben" type="number" step="any" value="" @input="${this._redraw_TQ}" />
                     </td>
                     <td>cm</td>
                  </tr>
                  <tr>
                     <td>${msg('Stegbreite unten')}</td>
                     <td>
                        <input id="id_TQ_stegbreite_unten" type="number" step="any" value="" @input="${this._redraw_TQ}" />
                     </td>
                     <td>cm</td>
                  </tr>
                  <tr>
                     <td>${msg('Steghöhe')}</td>
                     <td>
                        <input id="id_TQ_steghoehe" type="number" step="any" value="" @input="${this._redraw_TQ}" />
                     </td>
                     <td>cm</td>
                  </tr>
               </tbody>
            </table>

            <div class="grafik_buttons">
               <sl-button @click="${this._toggle_grafik_TQ}">
                  ${this.grafik_TQ_an ? msg('Grafik ausblenden') : msg('Querschnitt anzeigen')}
               </sl-button>
               ${this.grafik_TQ_an
            ? html`<sl-button ?disabled=${!this.grafik_TQ_ok} @click="${this._export_TQ}">${msg('SVG speichern')}</sl-button>`
            : ''}
            </div>
            <div id="id_TQ_grafik" class="grafik" ?hidden=${!this.grafik_TQ_an}></div>
            <br />

            <form method="dialog">
               <sl-button id="id_btn_TQ_ok" value="ok" @click="${this._dialog_TQ_ok}">${msg('ok')}</sl-button>
               <sl-button id="id_btn_TQ_abbruch" value="cancel" @click="${this._dialog_TQ_abbruch}">${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>

         <dr-dialog-polygon id="id_dialog_polygon"></dr-dialog-polygon>
      `;
   }

   async _dialog_ok() {
      console.log('dialog_ok');
      const shadow = this.shadowRoot;
      if (shadow) {
         let defined_querschnitt = Number((shadow?.getElementById('id_defquerschnitt') as HTMLInputElement).value);
         if (defined_querschnitt === 1) {
            // Rechteck
            let h = Number((shadow?.getElementById('height') as HTMLInputElement).value.replace(/,/g, '.').trim());
            let b = Number((shadow?.getElementById('width') as HTMLInputElement).value.replace(/,/g, '.').trim());

            (shadow?.getElementById('area') as HTMLInputElement).value = myFormat_en(b * h, 1, 4);
            let Iy = (b * h * h * h) / 12;
            if (Iy < 1) (shadow?.getElementById('traeg_y') as HTMLInputElement).value = String(Iy);
            else (shadow?.getElementById('traeg_y') as HTMLInputElement).value = myFormat_en(Iy, 1, 2);
            (shadow?.getElementById('zso') as HTMLInputElement).value = myFormat_en(h / 2, 1, 2);
         }

         if (ist_querschnittsform(defined_querschnitt)) {
            this._form_rechnen();
            if (!form_ok(this._form_masse(defined_querschnitt))) {
               let text = msg('Gib einen Durchmesser größer 0 ein.');
               if (defined_querschnitt === QS_I) text = msg('Gib alle Maße des I-Querschnitts mit Werten größer 0 ein. Der Steg darf nicht dicker sein als der Flansch breit, und beide Flansche zusammen müssen dünner sein als der Querschnitt hoch.');
               if (defined_querschnitt === QS_I && form_ok({ ...this._form_masse(defined_querschnitt), r: 0 })) {
                  text = msg('Der Radius der Ausrundung passt nicht: Er darf nicht negativ sein und muss neben den Steg und zwischen die Flansche passen.');
               }
               if (defined_querschnitt === QS_ROHR) text = msg('Gib Außendurchmesser und Wanddicke mit Werten größer 0 ein. Die Wanddicke muss kleiner sein als der halbe Durchmesser.');
               alertdialog('ok', text);
               return;
            }
         }

         if (defined_querschnitt === 5 && this.polygon.length < 2) {
            alertdialog('ok', msg('Das Polygon ist noch nicht eingegeben. Klicke noch einmal auf „Polygon“.'));
            return;
         }

         let qname = (shadow.getElementById('qname') as HTMLInputElement).value.trim();
         if (qname === '') {
            const dialogAlert = new AlertDialog({
               trueButton_Text: 'ok',
               question_Text: 'Wähle einen eindeutigen Namen für den Querschnitt',
            });
            await dialogAlert.confirm();
            return;
         }

         let name_exists = check_if_name_exists(qname);
         if (this.new_cross_section || qname !== this._initialName) {
            if (name_exists) {
               const dialogAlert = new AlertDialog({
                  trueButton_Text: msg('ok'),
                  question_Text: msg('Name für Querschnitt schon vergeben'),
               });
               await dialogAlert.confirm();
               return;
            }
         }

         (shadow.getElementById('dialog_rechteck') as HTMLDialogElement).close('ok');
      }
   }

   _dialog_abbruch() {
      console.log('dialog_abbruch');
      const shadow = this.shadowRoot;
      if (shadow) (shadow.getElementById('dialog_rechteck') as HTMLDialogElement).close('cancel');
   }

   //       //(shadow?.getElementById('dialog_profil') as HTMLDialogElement).hidden=false;

   async _dialog_profil_ok() {
      console.log('_dialog_profil_ok');
      const shadow = this.shadowRoot;
      if (shadow) {
         let wahl = (shadow.getElementById('id_profil_select') as HTMLSelectElement).value;
         console.log('wahl', wahl);
         let uebernehmen = (shadow.getElementById('id_profilname_uebernehmen') as SlCheckbox).checked;
         console.log('uebernehmen', uebernehmen);
         let achse = (shadow.getElementById('id_querschnittsachse') as HTMLSelectElement).value;
         console.log('achse', achse);

         if (uebernehmen) {
            console.log('uebernehmen', check_if_name_exists(wahl));
            if (check_if_name_exists(wahl)) {
               const dialogAlert = new AlertDialog({
                  trueButton_Text: msg('ok'),
                  question_Text: msg('Name für Querschnitt schon vergeben'),
               });
               await dialogAlert.confirm();
               return;
            }

            (shadow?.getElementById('qname') as HTMLInputElement).value = wahl.trim();
         }

         let index: number;
         for (index = 0; index < PROFIL.length; index++) {
            if (PROFIL[index][0] === wahl) {
               console.log('index', index);
               break;
            }
         }

         if (index < PROFIL.length) {
            (shadow?.getElementById('emodul') as HTMLInputElement).value = String(PROFIL[index][1]);
            (shadow?.getElementById('area') as HTMLInputElement).value = String(PROFIL[index][2]);
            (shadow?.getElementById('wichte') as HTMLInputElement).value = String(PROFIL[index][5]);
            (shadow?.getElementById('querdehnzahl') as HTMLInputElement).value = '0.3';
            (shadow?.getElementById('alpha_t') as HTMLInputElement).value = '1.2e-5';
            if (achse === 'y') {
               (shadow?.getElementById('traeg_y') as HTMLInputElement).value = String(PROFIL[index][3]);
               (shadow?.getElementById('height') as HTMLInputElement).value = String(Number(PROFIL[index][6]) / 10); // h
               (shadow?.getElementById('zso') as HTMLInputElement).value = String(Number(PROFIL[index][6]) / 20); // zso
               (shadow?.getElementById('width') as HTMLInputElement).value = String(Number(PROFIL[index][7]) / 10); // b
               (shadow?.getElementById('schubfaktor') as HTMLInputElement).value = String(Number(PROFIL[index][8])); // kappa_Vz
            } else {
               (shadow?.getElementById('traeg_y') as HTMLInputElement).value = String(PROFIL[index][4]);
               (shadow?.getElementById('height') as HTMLInputElement).value = String(Number(PROFIL[index][7]) / 10); // b
               (shadow?.getElementById('zso') as HTMLInputElement).value = String(Number(PROFIL[index][7]) / 20); // zso
               (shadow?.getElementById('width') as HTMLInputElement).value = String(Number(PROFIL[index][6]) / 10); // h
               (shadow?.getElementById('schubfaktor') as HTMLInputElement).value = String(Number(PROFIL[index][9])); // kappa_Vy
            }
         }

         this._update_EA_EI();

         (shadow.getElementById('dialog_profil') as HTMLDialogElement).close('ok');
      }
   }

   _dialog_profil_abbruch() {
      console.log('_dialog_profil_abbruch');
      const shadow = this.shadowRoot;
      if (shadow) (shadow.getElementById('dialog_profil') as HTMLDialogElement).close('cancel');
   }

   //                       T-Querschnitt
   //                       T-Querschnitt
   //                       T-Querschnitt

   //       //(shadow?.getElementById('dialog_TQ') as HTMLDialogElement).hidden=false;

   //----------------------------------------------------------------------------------------------
   /** Eingabewerte des T-Querschnitts, null wenn nicht alle Werte > 0 eingegeben sind */
   private _TQ_eingabe() {
      const shadow = this.shadowRoot;
      if (!shadow) return null;
      const wert = (id: string) => {
         const str = (shadow.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim();
         return str === '' ? NaN : Number(str);
      };
      const bf = wert('id_TQ_flanschbreite');
      const hf = wert('id_TQ_flanschhoehe');
      const bw_o = wert('id_TQ_stegbreite_oben');
      const bw_u = wert('id_TQ_stegbreite_unten');
      const hw = wert('id_TQ_steghoehe');
      if (![bf, hf, bw_o, bw_u, hw].every((v) => Number.isFinite(v) && v > 0)) return null;
      return { bf, hf, bw_o, bw_u, hw };
   }

   //----------------------------------------------------------------------------------------------
   /** Polygon des T-Querschnitts (y nach rechts, z nach unten, Ursprung Oberkante Mitte) */
   private _TQ_polygon(bf: number, hf: number, bw_o: number, bw_u: number, hw: number) {
      const h = hf + hw;
      const y = [-bf / 2, bf / 2, bf / 2, bw_o / 2, bw_u / 2, -bw_u / 2, -bw_o / 2, -bf / 2];
      const z = [0, 0, hf, hf, h, h, hf, hf];
      const quer = new CQuer_polygon(0);
      quer.set_data(8, y, z);
      quer.calc();
      return { y, z, quer };
   }

   async _dialog_TQ_ok() {
      console.log('_dialog_TQ_ok');
      const shadow = this.shadowRoot;
      if (shadow) {
         const e = this._TQ_eingabe();
         if (e === null) {
            alertdialog('ok', msg('Bitte alle Maße des T-Querschnitts mit Werten größer 0 eingeben.'));
            return;
         }

         let hoehe = e.hf + e.hw;
         (shadow?.getElementById('height') as HTMLInputElement).value = myFormat_en(hoehe, 1, 3);

         const { quer } = this._TQ_polygon(e.bf, e.hf, e.bw_o, e.bw_u, e.hw);

         (shadow?.getElementById('area') as HTMLInputElement).value = myFormat_en(quer.area, 1, 4);
         (shadow?.getElementById('traeg_y') as HTMLInputElement).value = myFormat_en(quer.Iy_s, 1, 2);
         (shadow?.getElementById('zso') as HTMLInputElement).value = myFormat_en(quer.zs, 1, 3);
         (shadow?.getElementById('width') as HTMLInputElement).value = '';

         this._update_EA_EI();

         (shadow.getElementById('dialog_TQ') as HTMLDialogElement).close('ok');

      }
   }

   //----------------------------------------------------------------------------------------------
   //                       Grafik
   //----------------------------------------------------------------------------------------------

   private _grafik_hinweis(container: HTMLElement, text: string) {
      const div = document.createElement('div');
      div.className = 'grafik_hinweis';
      div.textContent = text;
      container.replaceChildren(div);
   }

   private _grafik_werte(container: HTMLElement, area: number, Iy: number, zso: number) {
      const div = document.createElement('div');
      div.className = 'grafik_werte';
      div.innerHTML = `A = ${myFormat(area, 0, 2)} cm², I<sub>y</sub> = ${myFormat(Iy, 0, 1)} cm<sup>4</sup>, z<sub>so</sub> = ${myFormat(zso, 0, 2)} cm`;
      container.appendChild(div);
   }

   async _toggle_grafik_TQ() {
      this.grafik_TQ_an = !this.grafik_TQ_an;
      await this.updateComplete;   // Container erst sichtbar machen, dann Breite messen
      this._redraw_TQ();
   }

   _redraw_TQ() {
      if (!this.grafik_TQ_an) return;
      const container = this.shadowRoot?.getElementById('id_TQ_grafik') as HTMLDivElement | null;
      if (!container) return;

      const e = this._TQ_eingabe();
      if (e === null) {
         this.grafik_TQ_ok = false;
         this._grafik_hinweis(container, msg('Die Grafik wird angezeigt, sobald alle Maße mit Werten größer 0 eingegeben sind.'));
         return;
      }
      const { y, z, quer } = this._TQ_polygon(e.bf, e.hf, e.bw_o, e.bw_u, e.hw);
      draw_querschnitt(container, grafik_TQ(e.bf, e.hf, e.bw_o, e.bw_u, e.hw, y, z, quer.zs));
      this._grafik_werte(container, quer.area, quer.Iy_s, quer.zs);
      this.grafik_TQ_ok = true;
   }

   _export_TQ() {
      const svg = this.shadowRoot?.querySelector('#id_TQ_grafik svg') as SVGSVGElement | null;
      if (!svg) return;
      const qname = (this.shadowRoot?.getElementById('qname') as HTMLInputElement).value;
      export_svg(svg, qname || 'T-Querschnitt');
   }

   async _toggle_grafik_rechteck() {
      this.grafik_rechteck_an = !this.grafik_rechteck_an;
      await this.updateComplete;
      this._redraw_rechteck();
   }

   _redraw_rechteck() {
      if (!this.grafik_rechteck_an) return;
      const shadow = this.shadowRoot;
      const container = shadow?.getElementById('id_rechteck_grafik') as HTMLDivElement | null;
      if (!shadow || !container) return;

      if (ist_querschnittsform(this.art)) {
         this._redraw_form(container);
         return;
      }

      const wert = (id: string) => {
         const str = (shadow.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim();
         return str === '' ? NaN : Number(str);
      };
      const h = wert('height');
      const b = wert('width');
      if (!(Number.isFinite(h) && h > 0 && Number.isFinite(b) && b > 0)) {
         this.grafik_rechteck_ok = false;
         this._grafik_hinweis(container, msg('Die Grafik wird angezeigt, sobald Höhe und Breite mit Werten größer 0 eingegeben sind.'));
         return;
      }
      draw_querschnitt(container, grafik_rechteck(b, h));
      this._grafik_werte(container, b * h, (b * h * h * h) / 12, h / 2);
      this.grafik_rechteck_ok = true;
   }

   _export_rechteck() {
      const svg = this.shadowRoot?.querySelector('#id_rechteck_grafik svg') as SVGSVGElement | null;
      if (!svg) return;
      const qname = (this.shadowRoot?.getElementById('qname') as HTMLInputElement).value;
      export_svg(svg, qname || 'Rechteck');
   }

   _dialog_TQ_abbruch() {
      console.log('_dialog_TQ_abbruch');
      const shadow = this.shadowRoot;
      if (shadow) (shadow.getElementById('dialog_TQ') as HTMLDialogElement).close('cancel');
   }

   _recalc_Rechteck() {
      const shadow = this.shadowRoot;
      if (shadow) {
         let defined_querschnitt = Number((shadow?.getElementById('id_defquerschnitt') as HTMLInputElement).value);
         if (defined_querschnitt === 1) {
            // Rechteck
            let h = Number((shadow?.getElementById('height') as HTMLInputElement).value.replace(/,/g, '.').trim());
            let b = Number((shadow?.getElementById('width') as HTMLInputElement).value.replace(/,/g, '.').trim());
            (shadow?.getElementById('area') as HTMLInputElement).value = myFormat_en(b * h, 1, 4);
            let Iy = (b * h * h * h) / 12;
            if (Iy < 1) (shadow?.getElementById('traeg_y') as HTMLInputElement).value = String(Iy);
            else (shadow?.getElementById('traeg_y') as HTMLInputElement).value = myFormat_en(Iy, 1, 2);
            (shadow?.getElementById('zso') as HTMLInputElement).value = myFormat_en(h / 2, 1, 2);

            this._update_EA_EI();
         }
         if (ist_querschnittsform(defined_querschnitt)) this._form_rechnen();
      }
   }

   info_dehnsteifigkeit() {
      const question_Text =
         'Die Dehnsteifigkeit EA wird mit diesem Faktor multipliziert, um z.B. dehnstarre Stäbe zu berücksichtigen.' +
         'Der Faktor sollte nicht zu groß gewählt werden, um numerische Probleme zu vermeiden. Ein Wert von 1000 reicht meist aus.<br>' +
         'Der Faktor wird NICHT bei Fachwerkstäben berücksichtigt.';

      alertdialog('ok', question_Text);
   }

   info_schubfaktor() {
      const question_Text = 'Bei einem Schubfaktor von 0 wird mit schubstarren Stabelementen gerechnet.';

      alertdialog('ok', question_Text);
   }

   info_wichte() {
      const question_Text = 'Wenn der Wert für die Wichte größer 0 ist, dann wird daraus das Gewicht des Stabes ermittelt und dem Lastfall 1 zugeordnet.<br>' + 'Bei Dynamik wird daraus die über die Stablänge verteilte Masse ermittelt.';

      alertdialog('ok', question_Text);
   }

   info_zso() {
      const question_Text = 'Abstand von Oberkante Querschnitt zum Schwerpunkt (positiver Wert). Er wird nur für Temperaturberechnungen benötigt.';

      alertdialog('ok', question_Text);
   }


   _update_EA_EI() {
      const shadow = this.shadowRoot;
      if (shadow) {
         let E = Number((shadow?.getElementById('emodul') as HTMLInputElement).value.replace(/,/g, '.').trim()) * 1000.0;
         let A = Number((shadow?.getElementById('area') as HTMLInputElement).value.replace(/,/g, '.').trim()) / 10000.0;
         let Iy = Number((shadow?.getElementById('traeg_y') as HTMLInputElement).value.replace(/,/g, '.').trim()) / 100000000.0;
         this.EA = 'EA = ' + myFormat(E * A, 0, 1) + ' kN'
         if (E * Iy < 1) this.EI = 'EI = ' + myFormat(E * Iy, 0, 3, 1) + ' kNm²';
         else this.EI = 'EI = ' + myFormat(E * Iy, 0, 1) + ' kNm²';
         this._h0_anzeigen(Number((shadow.getElementById('id_defquerschnitt') as HTMLInputElement).value));
      }
   }

   private _applyMode(mode: number) {

      const root = this.shadowRoot;
      if (!root) return;
      const inp = (id: string) => root.getElementById(id) as HTMLInputElement;

      this.art = mode;
      const form = ist_querschnittsform(mode);
      let rechteck: boolean;

      if (mode === 1) {
         rechteck = true;
      } else {
         rechteck = false;
      }

      inp('width').disabled = !rechteck && mode !== QS_I;
      (root.getElementById('id_row_width') as HTMLSpanElement).style.visibility = rechteck || mode === QS_I ? 'visible' : 'hidden';

      // Polygon: alle Werte kommen aus den Zeilen
      const polygon = mode === 5;
      inp('height').disabled = polygon;
      inp('traeg_y').disabled = rechteck || polygon || form;
      inp('area').disabled = rechteck || polygon || form;
      inp('zso').disabled = rechteck || polygon || form;

      // Grafik im Hauptdialog für Rechteck, I-Querschnitt, Rohr und Vollkreis, die anderen haben eigene Dialoge
      (root.getElementById('id_rechteck_grafik_bereich') as HTMLDivElement).hidden = !rechteck && !form;
      if (form) this._form_rechnen();
      if (rechteck) this._redraw_rechteck();
      this._h0_anzeigen(mode);
   }

   /** Zustand der Eingabefelder passend zur gewählten Radio-Gruppe setzen (öffnet keinen Dialog) */
   public update_mode_ui() {
      const group = this.shadowRoot?.getElementById('id_defquerschnitt') as HTMLInputElement | null;
      this._applyMode(Number(group?.value ?? 1));
   }

   _rechteck() {
      this.form_kappa_vergessen();
      this._applyMode(1);
   }

   _werte() {
      this.form_kappa_vergessen();
      this._applyMode(2);
   }

   _profil() {
      this.form_kappa_vergessen();
      this._applyMode(3);
      (this.shadowRoot?.getElementById('dialog_profil') as HTMLDialogElement).showModal();
   }

   _TQ() {
      this.form_kappa_vergessen();
      this._applyMode(4);
      (this.shadowRoot?.getElementById('dialog_TQ') as HTMLDialogElement).showModal();
      this._redraw_TQ();
   }

   //----------------------------------------------------------------------------------------------
   //                       I-Querschnitt, Rohr, Vollkreis
   //----------------------------------------------------------------------------------------------
   /** Maße aus den Feldern des Dialogs in cm, leere Felder zählen als 0 */
   private _form_masse(art: number): TQuerschnittsform {
      const shadow = this.shadowRoot!;
      const zahl = (id: string) => Number((shadow.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim());
      return { art, h: zahl('height'), b: zahl('width'), tw: zahl('id_form_tw'), tf: zahl('id_form_tf'), t: zahl('id_form_t'), r: zahl('id_form_r') };
   }

   /** Beschriftung des ersten Maßes */
   private _text_hoehe(): string {
      if (this.art === QS_ROHR) return msg('Durchmesser außen:');
      if (this.art === QS_KREIS) return msg('Durchmesser:');
      return msg('Querschnittshöhe:');
   }

   /** ein aus den Maßen übernommener Schubfaktor passt nicht zu einer anderen Querschnittsart: zurück auf 0 (schubstarr) */
   form_kappa_vergessen() {
      if (!this.form_kappa_gilt) return;
      this.form_kappa_gilt = false;
      (this.shadowRoot!.getElementById('schubfaktor') as HTMLInputElement).value = '0.0';
   }

   /** Maße eines vorhandenen Querschnitts in die Felder schreiben, vor init_name_changed aufrufen */
   set_form(form: TQuerschnittsform, schubfaktor: number) {
      const shadow = this.shadowRoot!;
      const setzen = (id: string, wert: number) => {
         let text = '';
         if (wert > 0) text = String(wert);
         (shadow.getElementById(id) as HTMLInputElement).value = text;
      };
      const ist_i = form.art === QS_I;
      setzen('id_form_tw', ist_i ? form.tw : 0);
      setzen('id_form_tf', ist_i ? form.tf : 0);
      setzen('id_form_t', form.t);
      setzen('id_form_r', ist_i ? form.r : 0);
      // ein früher übernommener Schubfaktor rechnet bei neuen Maßen weiter mit
      const nue = Number((shadow.getElementById('querdehnzahl') as HTMLInputElement).value.replace(/,/g, '.').trim());
      const kappa = form_schubfaktor(form, nue);
      this.form_kappa_gilt = kappa > 0 && Math.abs(kappa - schubfaktor) < 1.0e-4;
   }

   /** Querschnittswerte aus den Maßen, nach jeder Eingabe */
   _form_rechnen() {
      const shadow = this.shadowRoot;
      if (!shadow || !ist_querschnittsform(this.art)) return;
      const feld = (id: string) => shadow.getElementById(id) as HTMLInputElement;
      const form = this._form_masse(this.art);
      const werte = form_werte(form);
      if (this.art !== QS_I) feld('width').value = feld('height').value;
      if (werte === null) {
         this.form_kappa = 0.0;
         feld('area').value = '';
         feld('traeg_y').value = '';
         feld('zso').value = '';
      } else {
         this.form_kappa = form_schubfaktor(form, Number(feld('querdehnzahl').value.replace(/,/g, '.').trim()));
         feld('area').value = myFormat_en(werte.A, 1, 4);
         if (werte.I < 1) feld('traeg_y').value = String(werte.I);
         else feld('traeg_y').value = myFormat_en(werte.I, 1, 2);
         feld('zso').value = myFormat_en(werte.zs, 1, 3);
         if (this.form_kappa_gilt) feld('schubfaktor').value = this.form_kappa.toFixed(4);
      }
      this._update_EA_EI();
      this._redraw_rechteck();
   }

   _schubfaktor_von_hand() { this.form_kappa_gilt = false; }

   _form_kappa_uebernehmen() {
      this.form_kappa_gilt = true;
      this._form_rechnen();
   }

   private _redraw_form(container: HTMLDivElement) {
      const form = this._form_masse(this.art);
      const werte = form_werte(form);
      if (werte === null) {
         this.grafik_rechteck_ok = false;
         this._grafik_hinweis(container, msg('Die Grafik wird angezeigt, sobald alle Maße mit Werten größer 0 eingegeben sind.'));
         return;
      }
      if (form.art === QS_I) draw_querschnitt(container, grafik_I(form.h, form.b, form.tw, form.tf, form.r));
      else if (form.art === QS_ROHR) draw_querschnitt(container, grafik_kreis(form.h, form.t));
      else draw_querschnitt(container, grafik_kreis(form.h, 0));
      this._grafik_werte(container, werte.A, werte.I, werte.zs);
      this.grafik_rechteck_ok = true;
   }

   /** neuer Querschnitt mit den Startwerten für Beton: I-Querschnitt und Rohr sind meist aus Stahl, Werte wie bei den Profilen */
   private _stahl_vorbelegen() {
      const shadow = this.shadowRoot;
      if (!shadow || !this.new_cross_section) return;
      const feld = (id: string) => shadow.getElementById(id) as HTMLInputElement;
      if (Number(feld('emodul').value.replace(/,/g, '.').trim()) !== 30000) return;
      feld('emodul').value = '210000';
      feld('wichte').value = '78.5';
      feld('querdehnzahl').value = '0.3';
      feld('alpha_t').value = '1.2e-5';
   }

   _form_i() {
      this._stahl_vorbelegen();
      this._applyMode(QS_I);
   }

   _form_rohr() {
      this._stahl_vorbelegen();
      this._applyMode(QS_ROHR);
   }

   _form_kreis() { this._applyMode(QS_KREIS); }

   //----------------------------------------------------------------------------------------------
   //                       Polygon
   //----------------------------------------------------------------------------------------------
   private polygon: TPolygonZeile[] = [];     // Zeilen des Querschnitts, leer = noch nicht eingegeben

   set_polygon(zeilen: TPolygonZeile[]) {
      this.polygon = zeilen.map((zeile) => ({ ...zeile }));
      this._h0_anzeigen(Number((this.shadowRoot?.getElementById('id_defquerschnitt') as HTMLInputElement | null)?.value ?? 1));
   }
   get_polygon(): TPolygonZeile[] { return this.polygon.map((zeile) => ({ ...zeile })); }

   async _polygon() {
      const shadow = this.shadowRoot;
      if (!shadow) return;
      this.form_kappa_vergessen();
      this._applyMode(5);
      const feld = (id: string) => shadow.getElementById(id) as HTMLInputElement;
      const zahl = (id: string) => Number(feld(id).value.replace(/,/g, '.').trim());

      let zeilen = this.polygon;
      if (zeilen.length < 2) {
         // neues Polygon: mit dem Rechteck aus den Feldern Breite und Höhe beginnen
         let b = zahl('width');
         let h = zahl('height');
         if (!(b > 0)) b = 30;
         if (!(h > 0)) h = 40;
         zeilen = [{ b, z: 0 }, { b, z: h }];
      }
      const dialog = shadow.getElementById('id_dialog_polygon') as drDialogPolygon;
      const ergebnis = await dialog.oeffnen(zeilen, zahl('schubfaktor'));
      if (ergebnis !== null) {
         this.polygon = ergebnis.zeilen;
         if (ergebnis.schubfaktor !== null) feld('schubfaktor').value = String(ergebnis.schubfaktor);
      }
      if (this.polygon.length < 2) return;     // Abbruch ohne Polygon, _dialog_ok weist darauf hin

      const w = brutto_werte(this.polygon);
      feld('height').value = myFormat_en(w.h, 1, 3);
      feld('area').value = myFormat_en(w.A, 1, 4);
      feld('traeg_y').value = myFormat_en(w.I, 1, 2);
      feld('zso').value = myFormat_en(w.zs, 1, 3);
      feld('width').value = '';
      this._update_EA_EI();
   }
}
