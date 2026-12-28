// Gemeinsames Aussehen der größeren Eingabedialoge (Zeitverlauf, Stoßkörper, Antwortspektrum, Rayleigh-Dämpfung) und
// der Häkchen in Dialogen. Nach global_css einbinden.

import { css } from 'lit';

/** Häkchen (sl-checkbox) wie im Tab ꔷꔷꔷ, Beschriftung in der Textfarbe des Dialogs */
export const haken_css = css`

   sl-checkbox::part(label) {
      color: inherit;
   }

   sl-checkbox[hidden] {
      display: none;
   }

   /* Smartphone: Felder in Tabellen dürfen den Dialog nicht breiter machen als das Fenster */
   @media (max-width: 600px) {
      td select,
      td input {
         box-sizing: border-box;
         max-width: 44vw;
      }
   }
`;

/** Smartphone: der Dialog bleibt samt Rand im Fenster, breite Eingabetabellen (dr-tabelle) rollen in class="tabelle_rollt" für sich.
    Nach dem css des Dialogs einbinden */
export const schmal_css = css`

   @media (max-width: 600px) {
      dialog[open] {
         box-sizing: border-box;
         min-width: 0;
         max-width: 95vw;
      }

      .tabelle_rollt {
         max-width: 100%;
         overflow-x: auto;
      }
   }
`;

/** Tabellen mit class="felder": Beschriftung links, alle Eingabefelder untereinander und gleich breit */
export const felder_css = css`

   h3 {
      margin: 1.2rem 0 0.4rem 0;
      padding: 0.3rem 0.5rem;
      font-size: 1rem;
      background: light-dark(rgb(0 0 0 / 0.07), rgb(255 255 255 / 0.1));
      border-radius: 4px;
   }

   table.felder,
   table.felder > tbody {
      display: block;
   }

   table.felder > tbody > tr {
      display: grid;
      grid-template-columns: 16rem minmax(0, 1fr);
      column-gap: 0.5rem;
      align-items: center;
      margin: 0.3rem 0;
   }

   table.felder > tbody > tr[hidden] {
      display: none;
   }

   table.felder > tbody > tr > td {
      padding: 0 0 0 0.5rem;
   }

   table.felder > tbody > tr > td[colspan] {
      grid-column: 1 / -1;
   }

   table.felder > tbody > tr > td + td {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0;
   }

   /* ein Feld je Zeile; bei zwei Feldern (class="paar") teilen sie sich dieselbe Breite */
   table.felder td + td > input,
   table.felder td + td > select,
   table.felder td + td > textarea {
      box-sizing: border-box;
      flex: 0 1 14rem;
      width: 14rem;
      min-width: 0;
      max-width: 14rem;
      padding: 0.35rem;
   }

   table.felder td + td.paar {
      max-width: 14rem;
   }

   table.felder td + td.paar > input {
      flex: 1 1 0;
      width: 0;
   }

   /* Smartphone: Beschriftung und Feld je zur Hälfte */
   @media (max-width: 600px) {
      table.felder > tbody > tr {
         grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      }

      table.felder > tbody > tr > td {
         padding-left: 0;
      }
   }
`;
