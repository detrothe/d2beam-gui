# d2beam-gui: Regeln für Claude

Programmname immer klein: „d2beam“, nie „D2Beam“.

## Prüfen vor jedem Commit
- `npx tsc --noEmit -p .` muss fehlerfrei sein (tsconfig: `strict`, `noImplicitReturns`, `noUnusedParameters`,
  `noUnusedLocals`, letzteres seit V3.9.16: ungenutzte Importe und Variablen gleich mit entfernen).
- `npm run build` muss durchlaufen.
- Bei Änderungen am Rechenkern oder beim Verschieben von Code: volle Regression mit
  `scripts/apptest/lauf.sh <name>` (4 Instanzen, höchstens 15 Minuten) und `python3 scripts/apptest/pruefen.py <name>`.
  Erwartet: 5102 Zeilen ` ok`, 1051 Ergebnisdateien, keine FEHLER. t12c schwankt in der letzten Stelle, das ist
  kein Fehler. `pruefen.py` zählt fehlende Ergebnisdateien als bestanden, darum die ` ok`-Zeilen zählen.
- Bedienwege, die die Regression nicht abdeckt (Undo/Redo, Dialoge, Mehrfachauswahl), zusätzlich headless in
  Chrome prüfen.
- Version im Footer hochzählen (`theFooter` in `src/components/dr-haupt.ts`).

## Stil
- Kommentare und neue Namen auf Deutsch, im Stil der Umgebung: klein mit Unterstrich (`verlauf_querschnitt_umbenannt`,
  `set_…`), Klassen mit `T…` bzw. `C…`.
- Einrückung, Strichlinien-Kommentare über Funktionen und Semikolons so wie in der jeweiligen Datei.
- Minimal eingreifen: beim Verschieben oder Beheben nichts nebenbei umformatieren, umbenennen oder „aufräumen“.
- Texte in der App und in Dokumentationen auf Deutsch und mit „du“ an die Studierenden.
- Schriftgrößen nur in rem; Knöpfe und `select` einheitlich 1rem; `--fsize` nur an der Wurzel setzen.

## Eingabefelder und Häkchen
- Eine einzelne Zahl: `<input type="number" step="any">`, ganze Zahlen (Nummern, Anzahlen, IDs) mit `step="1"` und
  passendem `min`. Dann erscheint auf iPad und Smartphone die Tastatur mit Ziffern.
- Beim Lesen jedes Zahlenfelds Komma gegen Punkt tauschen und Leerzeichen entfernen, auch bei `type="number"`:
  `Number((shadow.getElementById(id) as HTMLInputElement).value.replace(/,/g, '.').trim())`. Gleichwertig ist `zahl(text)`
  aus `zeitverlauf.ts` (leer = NaN). Ein leeres Feld ergibt mit `Number` die Null, darum leere Felder vorher prüfen, wo
  null nicht gemeint ist.
- `type="text"` nur für Namen, Listen („3; 5-7“), Tabellenzeilen und Datum. Dann die Zeichen mit einem Filter aus
  `components/eingabe_filter.ts` auf das Nötige begrenzen (`@input=${filter_zahlenliste}`), Namen mit `maxlength`.
- Häkchen immer als `<sl-checkbox>` mit `@sl-change` und `haken_css` aus `styles/dialog-css.ts`, nie als
  `<input type="checkbox">` (zu klein). Den Zustand über `.checked` lesen und setzen.
- Dialoge: Beschriftung links, Felder untereinander und gleich breit (`felder_css`, Tabelle mit `class="felder"`, zwei
  Felder je Zeile `class="paar"`). Bei 390 px Breite darf nichts seitlich rollen.

## Nicht ändern
- Den exakten Pivot-Vergleich (Singularitätsprüfung) in `gauss.ts` und `cholesky.ts`.
- Der Löschen-Knopf leert den localStorage komplett, das ist gewollt.

## Modulaufbau (aus der Refaktorierung V3.8.x)
- Zustand liegt in Zustandsmodulen (`cad_zustand.ts`, `rechnen_zustand.ts`, `rechnen_optionen.ts`,
  `rechnen_system.ts`, `rechnen_ergebnisse.ts`, `globals.ts` …) als `export let`. Von außen nur über `set_…`-Setter
  schreiben, nie direkt.
- Kein Re-Export: beim Verschieben alle Importeure direkt auf das neue Modul umhängen. Auch
  `scripts/apptest/runner.mjs` und `doku/tutorial_*/screenshots.mjs` nach `import(` mit Modul-URL durchsuchen.
- Rückrufe gegen die Abhängigkeitsrichtung per Hook: das untere Modul bietet `set_…_hook(fn)` bzw.
  `set_…_aufrufe({...})` an, das obere meldet sich beim Laden an. Ohne Anmeldung wirft der Hook einen Fehler, statt
  still nichts zu tun. Beispiele: `cad_aufrufe.ts` (cad.ts meldet an), `set_multi_select_aufrufe` in `cad_modus.ts`
  (cad_select meldet an).
- Module, die cad.ts nur über `cad_aufrufe.ts` erreichen, laden cad.ts nicht. index, haupt*, dateien usw. müssen
  cad.ts weiter direkt importieren, damit es sich anmeldet.
- Kein `import type` aus `CCAD_element.ts` oder aus Komponenten in Basismodulen (Zustand, Aufrufe, Hilfsmodule):
  lieber `object`/`any` oder einen strukturellen Cast, sonst wächst das Zyklen-Knäuel.
- Keine neuen Wechselimporte. Stand V3.8.11: 0 direkte Wechselimporte, Laufzeit-Knäuel nur noch der 24er-Kern der
  Oberfläche.

## Git
- Commits nur auf dem Branch `federgelenke`, pushen mit `git push d2beam-gui federgelenke`. main nur auf Wunsch per
  Fast-Forward.
- `vorlagen/` ist ein lokaler Austauschordner: nie committen, Dateien darin nicht überschreiben, ohne vorher
  Lock-Datei und Änderungszeit zu prüfen.
- Dateien einzeln beim Namen stagen, kein `git add -A`.
- Im Branch dürfen sich ids und Dateiformate frei ändern; nur Stände aus main müssen lesbar bleiben.
