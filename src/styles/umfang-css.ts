// Funktionsumfang in den Eingabedialogen (umfang_zustand.ts): umfang_sichtbarkeit() in haupt_2.ts setzt an jedem Dialog das Attribut
// „ohne“ mit allem, was nicht zum Umfang gehört, z. B. ohne="kombi th2 bettung". Elemente mit der passenden Klasse
// verschwinden, ihre Werte bleiben erhalten.

import { css } from 'lit';

export const umfang_css = css`
   :host([ohne~='kombi']) .nur_kombi,
   :host([ohne~='th2']) .nur_th2,
   :host([ohne~='bettung']) .nur_bettung,
   :host([ohne~='einfluss']) .nur_einfluss,
   :host([ohne~='nichtlinear']) .nur_nichtlinear,
   :host([ohne~='bau']) .nur_bau {
      display: none !important;
   }
`;
