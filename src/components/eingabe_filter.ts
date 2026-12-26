// Textfelder, die mehr als eine Zahl aufnehmen (Listen wie „3; 5-7“ oder „10; -10“), können nicht type="number" sein.
// Die Funktionen hier nehmen beim Tippen und Einfügen alle Zeichen heraus, die in dem Feld keinen Sinn haben.
// Verwendung: <input type="text" @input=${filter_zahlenliste} />

//------------------------------------------------------------------------------------------------
function filtern(ev: Event, verboten: RegExp, klein = false) {
   //--------------------------------------------------------------------------------------------
   const feld = ev.target as HTMLInputElement | HTMLTextAreaElement;
   const saeubern = (text: string) => {
      if (klein) text = text.toLowerCase();
      return text.replace(verboten, '');
   };
   const neu = saeubern(feld.value);
   if (neu === feld.value) return;
   // Schreibmarke an derselben Stelle lassen, sie springt sonst ans Ende
   const marke = saeubern(feld.value.slice(0, feld.selectionStart ?? feld.value.length)).length;
   feld.value = neu;
   feld.setSelectionRange(marke, marke);
}

/** mehrere Zahlen, durch ; getrennt: „5; 5; 3“, „10; -10“, „-3,5; -7“ */
export function filter_zahlenliste(ev: Event) {
   filtern(ev, /[^0-9.,;eE+\- ]/g);
}

/** mehrzeilige Eingabe von Zahlenpaaren: „0,1; 150“ */
export function filter_zahlenzeilen(ev: Event) {
   filtern(ev, /[^0-9.,;eE+\- \t\r\n]/g);
}

/** Stab-IDs bzw. Knoten-IDs: „3; 5-7“ */
export function filter_idliste(ev: Event) {
   filtern(ev, /[^0-9;,\- ]/g);
}

/** Gelenke, Stab-ID mit a (Anfang) oder e (Ende): „3; 4a; 5e-7e“; Großbuchstaben werden klein */
export function filter_gelenkliste(ev: Event) {
   filtern(ev, /[^0-9ae;,\- ]/g, true);
}

/** Datum: „27.12.2026“ oder „2026-12-27“ */
export function filter_datum(ev: Event) {
   filtern(ev, /[^0-9.\-]/g);
}
