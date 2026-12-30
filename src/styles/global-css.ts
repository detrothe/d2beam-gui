// Styles im Shadow-DOM von dr-haupt (und damit für alles, was dort gerendert wird).
// Regeln für das normale Dokument (html, body, :root-Variablen, Hinweisfenster) stehen in global.css,
// denn Selektoren wie :root, html, body greifen im Shadow-DOM nicht.

import { css } from 'lit';

export const global_css = css`

   sl-tree {
      width: fit-content;
      min-width: 1rem;
      max-width: 100%;
   }

   sl-tree-item::part(item--selected) {
      background-color: transparent;
      border-inline-start-color: var(--sl-color-primary-600);
   }

   sl-tree-item::part(item):hover {
      background-color: transparent;
   }

   sl-tree-item:focus-visible::part(item) {
      background-color: transparent;
      outline: 2px solid var(--sl-color-primary-600);
      outline-offset: -2px;
   }

   @media (prefers-color-scheme: dark) {
      button {
         font-size: 1rem;
         border-radius: 4px;
         border-width: 1px;
         border-color: #43434a;
         color: #b6b6be;
         background-color: #1a1a1e;
         padding: 0.4rem;
      }

      select {
         font-size: 1rem;
         border-radius: 4px;
         border-width: 1px;
         padding: 0.4rem;
         border-color: #43434a;
         color: #b6b6be;
         background-color: #1a1a1e;
      }

      button:active {
         background-color: hsl(198.4 93.2% 59.6%);
      }

      #id_fontsize,
      .input_tab {
         border-color: #43434a;
         color: #b6b6be;
         background-color: #1a1a1e;
      }
   }

   @media (prefers-color-scheme: light) {
      button,
      select {
         font-size: 1rem;
         border-radius: 4px;
         border-width: 1px;
         background-color: #ffffff;
         border-color: #d4d4d8;
         color: #444444;
         padding: 0.4rem;
      }

      button:active {
         background-color: hsl(198.4 93.2% 59.6%);
      }

      #id_fontsize,
      .input_tab {
         border-color: #d4d4d8;
         color: #444444;
         background-color: #ffffff;
      }
   }

   p {
      padding-left: 5px;
      font-size: 1rem;
   }

   div {
      font-size: 1rem;
   }

   #id_fontsize {
      font-size: 1rem;
      border-radius: 4px;
      border-width: 1px;
      padding: 0.4rem;
      min-width: 100%;
   }

   /* Farbauswahl (sl-color-picker) im Tab ꔷꔷꔷ: Quadrat mit abgerundeten Ecken statt Kreis,
      im Stil der übrigen Eingabefelder (Höhe wie die Auswahllisten) */
   sl-color-picker::part(trigger) {
      width: 2rem;
      height: 2rem;
      /* größer als die 4px der Buttons: Shoelace zeichnet innen einen Rahmen und einen hellen
         Ring, die die sichtbare Rundung der Farbfläche verkleinern */
      border-radius: 0.5rem;
   }

   /* Akzentfarbe mit Button "Standard" daneben */
   .accent_row {
      display: flex;
      gap: 0.5rem;
      align-items: center;
   }

   table {
      border: none;
      border-spacing: 1px;
      padding: 0.3125rem;
      margin: 0.3125rem;
      font-size: 1rem;
   }

   .footer {
      color: #181818;
      background-color: #f1f1f1;
      margin: 0;
      padding: 0;
      text-align: center;
      font-size: 0.7rem;
   }

   input {
      font-size: 1rem;
      width: 3.125rem;
      margin: 0;
      padding: 1px;
   }

   .input_tab {
      width: 5rem;
      font-size: 0.875rem;
      border-radius: 4px;
      border-width: 1px;
      padding: 0.4rem;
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

   .output_container {
      width: 96%;
      border: 0px solid #ffffff;
      margin: 0px;
      padding: 0px;
      margin-left: 2%;
   }

   /* Sanduhr „Rechnet …“ (sanduhr.ts): nur transform und opacity animieren, nur das läuft auch während der Rechnung weiter */
   #id_sanduhr_ort {
      position: relative;
   }
   .sanduhr {
      position: absolute;
      right: 0.5rem;
      top: 50%;
      margin-top: -0.9rem;
      line-height: 1.8rem;
      white-space: nowrap;
      font-size: 1rem;
      pointer-events: none;
      opacity: 0;
      will-change: opacity;
      animation: sanduhr_sichtbar 0.15s linear 0.5s forwards;
   }
   .sanduhr_mitte {
      right: auto;
      left: 50%;
      width: 10rem;
      margin-left: -5rem;
      padding: 0.6rem 0;
      text-align: center;
      z-index: 150;
      background-color: #ffffff;
      color: #000000;
      border: 1px solid #888;
      border-radius: 6px;
   }
   .sanduhr_bild {
      display: inline-block;
      font-size: 1.4rem;
      margin-right: 0.4rem;
      will-change: transform;
      animation: sanduhr_drehen 2s linear infinite;
   }
   @keyframes sanduhr_sichtbar {
      from { opacity: 0; }
      to { opacity: 1; }
   }
   @keyframes sanduhr_drehen {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
   }

   #output {
      width: 100%;
      height: 47.5rem;               /* 40 Zeilen */
      background-color: Field;       /* wie ein Textfeld, auch im dunklen Design */
      color: FieldText;
      box-sizing: border-box;
      overflow: auto;
      resize: vertical;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      font-size: 0.875rem;
      font-family:
         'd2beam-phi',
         system-ui,
         -apple-system,
         BlinkMacSystemFont,
         'Segoe UI',
         Roboto,
         Oxygen,
         Ubuntu,
         'Open Sans',
         'Helvetica Neue',
         sans-serif,
         Verdana,
         Arial,
         Helvetica,
         sans-serif;
      margin: 0px;
      padding: 0px;
      border-width: 0;
   }

   /* Spaltenüberschriften der Ausgabe: langes Drücken zeigt die Erläuterung (touch_hint), ohne Textauswahl */
   #id_results th {
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
   }

   /* breite Tabellen (Smartphone): seitlich scrollen statt abschneiden */
   #id_results {
      overflow-x: auto;
   }

   .output_table td,
   .output_table th {
      padding: 0px;
      padding-top: 3px;
      padding-bottom: 3px;
      padding-left: 0.25rem;      /* Zahlen benachbarter Spalten stoßen sonst aneinander */
      padding-right: 0.25rem;
      margin: 0px;
      width: 6rem;
   }

   .table_cell_center {
      text-align: center;
      background-color: #ff7f50;
   }
   .table_cell_center_kombi {
      text-align: center;
      background-color: #ffa000;
   }

   .table_cell_right {
      text-align: right;
      padding-right: 1rem;
      background-color: #cbcbcf80;
   }

   .table_cell_mitte {
      text-align: center;
      padding-right: 1rem;
      background-color: #cbcbcf80;
   }

   /* Tab Ausdruck: Bezeichnung in der ersten, Einheit in der zweiten Zeile (tabellen_kopf.ts) */
   #id_results th {
      vertical-align: top;
      line-height: 1.3;
   }

   /* hoch- und tiefgestellte Zeichen verschieben die zweite Zeile nicht */
   #id_results th sup,
   #id_results th sub {
      line-height: 0;
   }

   #id_results .kopf_einheit {
      white-space: nowrap;
   }

   /* Eigenwerte: bis zu 10 Spalten mit kurzen Zahlen, nur so breit wie nötig */
   #id_results #id_table_eigenwerte td,
   #id_results #id_table_eigenwerte th {
      width: auto;
      padding-left: 0.5rem;
      padding-right: 0.5rem;
   }

   /* Tab Ausdruck: Diagramme als abgegrenzte Karten mit Titelzeile (zv_karte.ts), immer hell */
   .zv_karte {
      box-sizing: border-box;
      width: fit-content;
      max-width: 100%;
      margin: 1.25rem 0;
      background: white;
      color: #222;
      border: 1px solid #b8b8c0;
      border-radius: 6px;
      box-shadow: 0 1px 4px rgb(0 0 0 / 0.15);
      overflow: hidden;
   }
   .zv_karte figcaption,
   .zv_karte_kopf {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.3rem 0.4rem 0.3rem 0.75rem;
      background: #e9edf5;
      border-bottom: 1px solid #c9cfdb;
      font-weight: bold;
   }
   /* lange Titel umbrechen, statt die Karte breiter als das Diagramm zu machen */
   .zv_karte figcaption {
      box-sizing: border-box;
      width: 0;
      min-width: 100%;
   }
   .zv_karte figcaption button,
   .zv_karte_kopf button {
      flex: none;
      width: 2.2rem;
      height: 1.9rem;
      padding: 0;
      font-size: 1rem;
      line-height: 1;
      color: #222;
      background: white;
      border: 1px solid #999;
      border-radius: 4px;
      cursor: pointer;
   }
   .zv_karte_bild {
      padding: 0.4rem 0.3rem 0.2rem;
   }
   .zv_karte_bild svg {
      display: block;
   }
   .zv_karte_gross {
      box-sizing: border-box;
      width: 96vw;
      height: 94vh;
      height: 94dvh;
      max-width: none;
      max-height: none;
      margin: auto;
      padding: 0;
      background: white;
      color: #222;
      border: 1px solid #888;
      border-radius: 6px;
      overflow: hidden;
   }
   .zv_karte_gross[open] {
      display: flex;
      flex-direction: column;
   }
   .zv_karte_gross::backdrop {
      background: rgb(0 0 0 / 0.5);
   }
   .zv_karte_gross .zv_karte_bild {
      flex: 1;
      min-height: 0;
      padding: 0;
      margin: 0.5rem;
      overflow: hidden;
   }

   /* Tab Ausdruck auf dem Smartphone im Hochformat: Spalten nur so breit wie ihr Inhalt, kleinere Schrift.
      !important gegen die am Element gesetzten Mindestbreiten */
   @media (max-width: 600px) {
      #id_results table {
         font-size: 0.8rem;
         border-spacing: 1px;
      }

      #id_results table.viele_spalten {
         font-size: 0.7rem;
      }

      #id_results table.sehr_viele_spalten {
         font-size: 0.65rem;
      }

      /* doppelte Einheiten wie [kN, kNm] dürfen am Komma umbrechen */
      #id_results .einheit {
         white-space: normal;
      }

      #id_results td,
      #id_results th {
         width: auto !important;
         min-width: 0 !important;
         padding-left: 0.15rem !important;
         padding-right: 0.15rem !important;
      }

      #id_results .viele_spalten td,
      #id_results .viele_spalten th {
         padding-left: 0.12rem !important;
         padding-right: 0.12rem !important;
      }

      #id_results .sehr_viele_spalten td,
      #id_results .sehr_viele_spalten th {
         padding-left: 0.1rem !important;
         padding-right: 0.1rem !important;
      }

      #id_results td {
         white-space: normal !important;
      }

      #id_results td.zahl_exponent {
         white-space: nowrap !important;
      }
   }

   /* Bedienfeld und Lastfall-Auswahl nebeneinander: die Auswahl rückt mit, wenn das Bedienfeld
      in einer Sprache mit längeren Texten breiter wird (vorher feste Position, Überlappung in fr/it) */
   #id_grafik_oben {
      position: absolute;
      top: 0.125rem;
      left: 0.125rem;
      right: 0.125rem;
      z-index: 90;
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      pointer-events: none;      /* freie Fläche gibt Maus/Touch an die Grafik weiter */
   }
   #id_grafik_oben > * {
      pointer-events: auto;
   }

   #id_grafik_group {
      position: relative;
      flex: 0 1 auto;
      min-width: 0;
      margin: 0;
      padding: 0;
      font-size: 1rem;
   }

   #id_cad_group {
      position: absolute;
      top: 0px;
      left: 0px;
      margin: 0;
      padding: 0 0.25rem 0.25rem 0;
      font-size: 1rem;
      background-color: var(--group_cad);
      border-radius: 4px;
   }

   /* verschiebbare Boxen im Tab System (cad_boxen.ts): Voreinstellung Querschnitt und Stabtyp */
   .cad_box {
      position: absolute;
      top: 0px;
      left: 0px;
      z-index: 90;
      display: flex;
      align-items: center;
      margin: 0;
      padding: 0 0.25rem 0 0;
      font-size: 1rem;
      background-color: var(--group_cad);
      border-radius: 4px;
      cursor: pointer;
   }

   .cad_box_griff {
      color: #f1f1f1;
      padding: 0 0.3rem;
      font-size: 1.1rem;
      line-height: 1;
      cursor: move;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
   }

   #id_div_select_lc {
      z-index: 90;
      margin: 0;
      padding: 0;
      font-size: 1rem;
   }

   #id_select_loadcase {
      font-size: 1rem;
      width: 9.375rem;
      max-width: 100%;
      background-color: #181818;
      color: #f1f1f1;
      margin: 0;
      padding: 4px;
      height: 2rem;
   }

   #id_div_select_lastrichtung {
      z-index: 90;
      margin: 0;
      padding: 0;
      font-size: 1rem;
   }

   .feld_einfluss {
      width: 100%;
      box-sizing: border-box;
      font-size: 1rem;
   }

   #id_select_lastrichtung,
   #id_select_laststellung {
      font-size: 1rem;
      width: 15rem;
      max-width: 100%;
      background-color: #181818;
      color: #f1f1f1;
      margin: 0;
      padding: 4px;
      height: 2rem;
   }

   #id_button_wanderlast {
      font-size: 1rem;
      min-height: 2rem;
      padding: 0 0.3rem;
      background-color: #181818;
      color: #f1f1f1;
      cursor: pointer;
   }

   /* Wandernde Last (wanderlast_anzeige.ts): Kasten und die bewegte Schicht über der Zeichenfläche */
   #id_wander_box {
      position: absolute;
      bottom: 1rem;
      right: 0.5rem;
      z-index: 95;
      box-sizing: border-box;
      width: min(25rem, 96%);
      padding: 0.25rem;
      font-size: 1rem;
      background: white;
      color: black;
      border: 1px solid #aaa;
      border-radius: 4px;
      box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
   }
   #id_wander_box .wander_kopf {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.4rem;
      padding: 0.1rem 0.1rem 0.1rem 0.4rem;
      font-weight: bold;
      background: #eee;
      border-radius: 3px;
      cursor: move;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
   }
   #id_wander_box .wander_zeile {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-top: 0.3rem;
   }
   #id_wander_box button,
   #id_wander_box select {
      min-width: 2.2rem;
      height: 2rem;
      padding: 0 0.3rem;
      font-size: 1rem;
      line-height: 1.5;
   }
   #id_wander_regler {
      flex: 1 1 6rem;
      min-width: 4rem;
   }
   #id_wander_linie,
   #id_wander_weg {
      flex: 1 1 0;
      width: 50%;
   }
   #id_wander_text {
      min-height: 2.5em;
      padding: 0.2rem 0.25rem 0;
      font-variant-numeric: tabular-nums;
   }
   #id_wander_kurve svg {
      display: block;
   }
   #id_wander_bild {
      position: absolute;
      z-index: 1;
      overflow: hidden;
      pointer-events: none;
   }
   #id_wander_bild .wander_griff {
      pointer-events: all;
      cursor: grab;
      touch-action: none;
   }

   #id_div_select_eigv {
      z-index: 90;
      margin: 0;
      padding: 0;
      font-size: 1rem;
   }

   #id_div_select_dyn_eigv {
      z-index: 90;
      margin: 0;
      padding: 0;
      font-size: 1rem;
   }

   #id_button_copy_svg {
      z-index: 90;
      margin: 0;
      padding: 4px;
      font-size: 1rem;
      width: 5rem;
      background-color: #181818;
      color: #f1f1f1;
      height: 2rem;
   }

   #id_select_eigenvalue,
   #id_select_dyn_eigenvalue {
      font-size: 1rem;
      width: 9.375rem;
      max-width: 100%;
      background-color: #181818;
      color: #f1f1f1;
      margin: 0;
      padding: 4px;
      height: 2rem;
   }
   #id_div_eigenform_tempo {
      position: absolute;
      left: 0;
      top: 0;
      z-index: 91;
      align-items: center;
      gap: 0.4rem;
      width: 17rem;
      max-width: calc(100% - 4px);
      height: 2rem;
      padding: 0 6px 0 0;
      box-sizing: border-box;
      background-color: #181818;
      color: #f1f1f1;
      font-size: 0.9rem;
   }
   #id_range_eigenform_tempo {
      flex: 1;
      min-width: 0;
      margin: 0;
      height: 1.8rem;
      accent-color: #f1f1f1;
      touch-action: none;
      cursor: pointer;
   }
   #id_text_eigenform_tempo {
      width: 4.6rem;
      text-align: right;
      white-space: nowrap;
   }
   #id_einstellungen {
      padding: 0;
      margin: 0;
      padding-left: 5px;
      background-color: light-dark(#d8d8d8, rgb(55, 55, 55));
   }

   #id_button_zurueck_grafik {
      position: absolute;
      top: 3.125rem;
      left: 0.25rem;
      z-index: 5;
      margin: 0;
      padding: 0.3125rem;
      font-size: 1rem;
      width: 5.3rem;
      background-color: #181818;
      color: #f1f1f1;
   }

   /* Kurvenkasten über Bedienfeld und Knöpfen (z-index 90), damit er beim Verschieben erreichbar bleibt;
      verschiebbar überall außer auf der Kurve (grafik.ts kurve_box_einrichten) */
   #id_kurve_grafik {
      position: absolute;
      bottom: 1rem;
      right: 0.5rem;
      z-index: 95;
      cursor: move;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      width: min(26rem, max(55%, 18rem));
      background: white;
      color: black;
      border: 1px solid #aaa;
      border-radius: 4px;
      padding: 0.25rem;
      font-size: 0.875rem;
      box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
   }
   #id_kurve_grafik svg {
      display: block;
      cursor: default;
      touch-action: none;
   }
   #id_kurve_grafik .kurve_groesse {
      position: absolute;
      right: 0;
      bottom: 0;
      width: 16px;
      height: 16px;
      cursor: nwse-resize;
      touch-action: none;
      background: linear-gradient(135deg, transparent 0 50%, #999 50% 58%, transparent 58% 70%, #999 70% 78%, transparent 78%);
   }
   #id_kurve_grafik .kurve_kopf {
      padding: 0.125rem 0.25rem;
      cursor: move;
      touch-action: none;
      user-select: none;
      background: #eee;
      border-radius: 3px;
   }
   #id_kurve_grafik .kurve_text {
      padding: 0 0.25rem;
   }
   /* Knopf oben rechts: minimiert bleiben nur die Abspielzeile und die Zeile mit der aktuellen Zeit */
   #id_kurve_grafik .kurve_min {
      position: absolute;
      top: 0.25rem;
      right: 0.25rem;
      width: 2.2rem;
      height: 1.8rem;
      padding: 0;
      font-size: 1rem;
      line-height: 1;
      color: black;
      background: #ddd;
      border: 1px solid #999;
      border-radius: 3px;
      cursor: pointer;
   }
   #id_kurve_grafik .kurve_kopf {
      min-height: 1.55rem;
      padding-right: 2.6rem;
   }
   #id_kurve_grafik.minimiert .kurve_bild,
   #id_kurve_grafik.minimiert .kurve_groesse,
   #id_kurve_grafik.minimiert .zv_unten,
   #id_kurve_grafik.minimiert .zv_feder,
   #id_kurve_grafik.minimiert .kurve_text:not(.zv_wert, .ls_wert),
   #id_kurve_grafik.minimiert:not(.ohne_steuer) .kurve_kopf {
      display: none;
   }
   #id_kurve_grafik.minimiert .kurve_steuer {
      padding-right: 2.6rem;
   }
   /* Zeitverlauf: Abspielen, Tempo, Auswahl des unteren Diagramms (grafik.ts zv_steuerung_einrichten) */
   #id_kurve_grafik .kurve_steuer {
      display: flex;
      flex-wrap: wrap;
      gap: 0.3rem;
      align-items: center;
      padding: 0.2rem 0.25rem 0.1rem;
      cursor: default;
   }
   #id_kurve_grafik .kurve_steuer button {
      min-width: 2.2rem;
      font-size: 1rem;
      line-height: 1.2;
      padding: 0.1rem 0.4rem;
      cursor: pointer;
   }
   #id_kurve_grafik .kurve_steuer select {
      font-size: 0.8125rem;
      padding: 0.1rem;
   }
   #id_kurve_grafik .zv_wert {
      min-height: 1.2em;
      font-variant-numeric: tabular-nums;
   }
   /* Laststufen abspielen (grafik.ts ls_steuerung_einrichten) */
   #id_kurve_grafik .kurve_steuer .ls_regler {
      flex: 1 1 8rem;
      min-width: 6rem;
   }
   #id_kurve_grafik .ls_wert {
      min-height: 1.2em;
      font-variant-numeric: tabular-nums;
   }
   #id_kurve_grafik .kurve_tip {
      position: absolute;
      z-index: 96;
      max-width: 18rem;
      padding: 0.25rem 0.4rem;
      background: #333;
      color: #fff;
      border-radius: 3px;
      font-size: 0.8125rem;
      white-space: pre-line;
      pointer-events: none;
   }

   #id_legende_federn {
      position: absolute;
      top: 3.2rem;
      right: 0.5rem;
      z-index: 5;
      background: rgb(255 255 255 / 0.85);
      color: black;
      border: 1px solid #ccc;
      border-radius: 4px;
      padding: 0.2rem 0.4rem;
      font-size: 0.8125rem;
      line-height: 1.5;
      pointer-events: none;
   }
   #id_legende_federn svg {
      vertical-align: middle;
      margin-right: 0.3rem;
   }

   #id_button_pan_grafik {
      position: absolute;
      bottom: 1rem;
      left: 0.5rem;
      z-index: 5;
      margin: 0;
      padding: 0.4375rem 0.75rem;
      border: none;
      font-size: 1rem;
      background-color: #181818;
      color: #f1f1f1;
   }

   #id_button_pan_cad {
      position: absolute;
      bottom: 1rem;
      left: 0.5rem;
      z-index: 5;
      margin: 0;
      padding: 0.4375rem 0.75rem;
      font-size: 1rem;
      border: none;
      background-color: light-dark(var(--button_cad), rgb(64, 64, 64));
      color: #f1f1f1;
   }
   .btn {
      height: 2rem;
      background-color: light-dark(var(--button_cad), rgb(64, 64, 64));
      border: none;
      color: white;
      padding: 0.4375rem 0.75rem;
      font-size: 1rem;
      cursor: pointer;
      margin-left: 0.25rem;
      margin-bottom: 0.1875rem;
      margin-top: 0.1875rem;
      border-radius: 3px;
      -webkit-user-select: none;
      user-select: none;
   }

   .btn_small {
      background-color: light-dark(#f8f8f8, rgb(64, 64, 64));
      border: none;
      color: light-dark(rgb(64, 64, 64), white);
      padding: 0.3rem 0.6rem;
      font-size: 1rem;
      cursor: pointer;
      margin-left: 0.25rem;
      margin-right: 0rem;
      margin-bottom: 0rem;
      margin-top: 0rem;
      border-radius: 3px;
   }

   .btn_small:hover {
      background-color: var(--user_accent, RoyalBlue);   /* Akzentfarbe aus Tab ꔷꔷꔷ */
      color: white;
   }

   .file_toolbar {
      display: flex;
      gap: 0.5rem;
      margin: 0.5rem 0 1rem 0.5rem;
   }

   .btn_file {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.75rem;
      height: 2.5rem;
      padding: 0;
      cursor: pointer;
   }

   .btn_file:hover {
      background-color: var(--user_accent, RoyalBlue);   /* Akzentfarbe aus Tab ꔷꔷꔷ */
      color: white;
   }

   /* Werkzeug-Buttons im Tab System (undo … A): alle gleich groß, Inhalt zentriert.
      Größe über --cad_btn_size, einstellbar im Tab ꔷꔷꔷ, in px: unabhängig von der Schriftgröße */
   .btn_cad {
      --cad_btn_size_eff: var(--cad_btn_size, 32px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      box-sizing: border-box;
      width: var(--cad_btn_size_eff);
      height: var(--cad_btn_size_eff);
      padding: 0;
      margin: 3px 0 3px 4px;
      background-color: light-dark(var(--button_cad), rgb(64, 64, 64));
      border: 1px solid #5a5a62;
      border-radius: 4px;
      color: white;
      font-size: calc(var(--cad_btn_size_eff) * 0.5);
      line-height: 1;
      cursor: pointer;
      -webkit-user-select: none;
      user-select: none;
   }

   /* Rechnen-Button im Tab System: Akzentfarbe, sobald eine neue Berechnung erforderlich ist */
   .btn_cad.btn_cad_rechnen_aktiv {
      background-color: var(--user_accent, RoyalBlue);
   }

   .btn_cad:disabled {
      opacity: 0.35;
      cursor: default;
   }

   .btn_cad svg {
      width: calc(var(--cad_btn_size_eff) * 0.55);
      height: calc(var(--cad_btn_size_eff) * 0.55);
      flex-shrink: 0;
   }

   .helptext {
      background-color: var(--group_cad);
      border: none;
      color: white;
      font-size: 0.875rem;
      cursor: pointer;
      margin-left: 1rem;
      margin-bottom: 0.1875rem;
      margin-top: 0.1875rem;
   }

   .output_table_ein td,
   .output_table_ein th {
      padding-left: 5px;
      padding-right: 5px;
      padding-top: 3px;
      padding-bottom: 3px;
      margin: 0px;
      min-width: 2rem;
      line-height: 1.3;
      vertical-align: middle;
   }

   .table_ein_cell_center {
      text-align: center;
      background-color: #ffc966;
   }

   .class-my-drawer {
      display: none;
      margin: 0px;
      position: absolute;
      top: 0px;
      right: 0px;
      width: 16rem;
      height: 100%;
      z-index: 200;
      color: white;
      background-color: rgb(90, 90, 90);
      pointer-events: all;
      cursor: pointer;
      overflow-y: auto;
   }

   #id_control_panel {
      position: relative;
      flex: none;
      z-index: 90;
      font-size: 1rem;
      border-radius: 5px;
      overflow: hidden;
   }

   sl-tab-panel#id_tab-cad::part(base) {
      padding: 0;
   }

   sl-tab-panel#id_tab-grafik::part(base) {
      padding: 0;
   }

`;

