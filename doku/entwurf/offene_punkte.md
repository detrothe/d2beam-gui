# d2beam-gui: offene und geplante Punkte

Stand 2. Januar 2027, V4.30.0 (Branch `federgelenke`; main steht auf V4.24.1). Zusammengestellt aus den Entwürfen
`federgelenke_entwurf.md`, `schichtenstab_entwurf.md`, `antwortspektrum_entwurf.md`, `vorspannung_entwurf.md` und
`zeitintegration_entwurf.md`, `spektrum_beben_entwurf.md`, `energie_zeitverlauf_entwurf.md` sowie den Arbeitsnotizen.
Vor dem Beginn eines Punkts mit `git log` prüfen, ob er inzwischen erledigt ist. Zusammenfassung des letzten Chats:
`doku/theorie/ausgabe/Chat_Stufe7_Antwortspektrum_2026-12-14.pdf` (nur lokal, nicht im Repo).

## Zum Weitermachen in einem neuen Chat

- **Stand beim Sichern (2.1.2027):** V4.30.0: Stufe K4, dritter Teil: Spannglied ohne Verbund mit Bauphasen, Kriechen, Schwinden und Relaxation
  (nur Schichtenstäbe, linear und gerissen, Th. I. und II. O.), siehe `schicht_kriechen_entwurf.md`, Handbuch Kap. 20 „Spannglied ohne Verbund mit
  Bauphasen und Kriechen“, Tests t134. Volle Regression: 5474 Zeilen und 1204 Dateien. Stufe K4 ist damit fertig.
- **Davor (2.1.2027):** V4.29.1, nur Oberfläche: „Zustand II (gerissen)“ erscheint im Bedienfeld nur, wenn es etwas bewirkt
  (`zustand2_wirkt`), Hinweis bei „Spannungen σ“ auf den Verlauf über die Höhe, im Spannungsschnitt σp für Spannglieder und
  Beschriftungen ohne Überdeckung.
- **Davor (2.1.2027):** V4.29.0: Stufe K4, zweiter Teil: Spannglied im Verbund mit Bauphasen beim Timoshenko- und Schichtenstab, Faktor auf den
  Bauablauf ohne Lastfälle der Kategorie P, siehe `schicht_kriechen_entwurf.md`, Handbuch Kap. 17 „Spannglieder in Bauphasen“, Tests t133.
  Volle Regression: 5421 Zeilen und 1184 Dateien.
- **Davor (2.1.2027):** V4.28.0: Stufe K4, erster Teil: Spannglied im Verbund beim Schichtenstab mit Kriechen, Schwinden und Relaxation,
  linear und gerissen, siehe `schicht_kriechen_entwurf.md`, Handbuch Kap. 20 „Spannglied im Verbund mit Kriechen, Schwinden und Relaxation“,
  Tests t132 mit erweiterter Nachrechnung `schicht_kriechen_riss.py`. Volle Regression: 5348 Zeilen und 1160 Dateien.
- **Davor (2.1.2027):** V4.27.0: Stufe K3, Kriechen und Schwinden beim Schichtenstab mit Rissen, Gl. (3.7) je Faser, Festigkeit
  vom Betonalter, Kriechknicken (`iteriere_mit_rissen` in `rechnen.ts`), siehe `schicht_kriechen_entwurf.md`, Handbuch 20.15, Tests t131 mit
  Nachrechnung `schicht_kriechen_riss.py`. Volle Regression: 5284 Zeilen und 1140 Dateien.
- **Davor (2.1.2027):** V4.26.1: Temperatur beim Timoshenko- und Rubin-Stab mit Bewehrung bzw. Spannglied: T_s in der ideellen
  statt in der geometrischen Schwerachse, Stahl mit dem α_T seines Satzes (`waerme_polynome` in `ideell.ts`). Beispiel 30/60, 10 cm² unten, 0/20 K,
  eingespannt: N = 632,0 statt 610,7 kN. Tests t130, t62a (ΔP aus Temperatur jetzt −5,52 kN statt 0). Volle Regression: 5241 Zeilen und 1118 Dateien.
- **Davor (2.1.2027):** V4.26.0: Stufe K2, Kriechen und Schwinden beim Schichtenstab mit linearem Material, ohne Spannglied
  (`schicht_kriechen.ts`, Dateiversion 27), siehe `schicht_kriechen_entwurf.md`, Handbuch Kap. 20 „Kriechen und Schwinden beim Schichtenstab“,
  Tests t129. Volle Regression: 5210 Zeilen und 1107 Dateien.
- **Davor (2.1.2027):** V4.25.1: Bauzustände nach Th. II. O.: Stäbe, die an einen verschobenen Knoten eingebaut werden, bekommen
  keinen Versatz mehr (ΔN·u beim Einbau zählte doppelt, t30a nach Th. II. O.: 722,06 statt 724,44 kNm). Th. I. O. unverändert. Tests t128,
  Nachrechnung `t128_nachrechnung.py`. Volle Regression: 5170 Zeilen und 1067 Dateien.
- **Davor (2.1.2027):** V4.25.0: Stufe K1, Bauphasen für Schichtenstab (linear und gerissen) und Bernoulli-Stäbe, Th. I. und II. O.,
  ohne Spannglied, siehe `schicht_kriechen_entwurf.md`, Handbuch Kap. 17 „Bauphasen beim Schichtenstab“, Tests t127. Volle Regression: 5102 Zeilen und 1051 Dateien,
  Ergebnisse sonst wie V4.24.2. Bei t63 stehen jetzt auch Risse des ersten Schritts in den Ereignissen (fehlten bisher).
- **Davor (1.1.2027):** V4.24.2: Schichtenstab, Stufe K0 (Rissgedächtnis als Zustandsobjekt, Risszonen als Liste, freie Dehnung
  an festen Höhen vorbereitet), siehe `schicht_kriechen_entwurf.md`. In der App nichts Neues. Volle Regression: 5039 Zeilen und 993 Dateien,
  Ergebnisse wie V4.24.0.
- **Davor (1.1.2027):** V4.24.1: Lager-Dialog mit viertem Bild „vertikal verschieblich“, Bilder flacher und zwei je Zeile,
  „verschiebliches Lager“ heißt jetzt „horizontal verschieblich“. Nur Oberfläche, headless geprüft (Stabwerk und Fachwerk, 1280 und 390 px).
- **Davor (1.1.2027):** V4.24.0: nichtlineares Kriechen nach EN 1992-1-1, Gl. (3.7) auf Wunsch (Häkchen am Querschnitt, Dateiversion 26),
  Tests t126a–i, Handbuch Kap. 18. Volle Regression: 5039 Zeilen und 993 Dateien.
- **Davor (1.1.2027):** V4.23.0: Hinweis im Protokoll, wenn die Betondruckspannung bei Belastungsbeginn über
  0,45 f_ck(t_0) liegt (`kr_druckspannung_pruefen`, `kriechspannung_hinweis`), Tests t125a–g. Beim Rechteck
  rechnet d2beam jetzt immer mit z_so = h/2: Der mit „Neues System“ angelegte Querschnitt hatte z_so = 0, ungleichmäßige Temperatur dehnte die
  Stabachse dann um α_T·T_o statt um α_T·(T_o + T_u)/2. Volle Regression: 5024 Zeilen und 984 Dateien.
  Dialoge Antwortspektrum und Eigene Normen: Knöpfe und Tabellenkopf 1rem statt kleiner.
- **Davor (1.1.2027):** V4.22.1: Feldmoment nach Th. II. O. mit Kriechen beim Timoshenko-Stab ohne Stahl berichtigt (Anteil
  −N·w aus den Vordehnungen, `sg_wert`), Tests t124n, t124o. Volle Regression: 4992 Zeilen und 976 Dateien.
- **Davor (1.1.2027):** V4.22.0: **Timoshenko-Stab mit Spannglied im Verbund nach Th. II. O.** und mit **Kriechen, Schwinden und
  Relaxation** (auch Umlagerung auf Betonstahl), Relaxationsklasse am Spannstahlsatz, Tabelle Spannglieder mit den Verlusten,
  Dateiversion 25, Tests t124a–m, Handbuch Kap. 20, Kurzdokus. Siehe `vorspannung_entwurf.md`, „Umsetzung P4“.
  Volle Regression: 4988 Zeilen und 974 Dateien.
- **Davor (1.1.2027):** V4.21.1 (nur Doku): Tutorial Antwortspektrum mit Beispiel 5 (erfundene „Übungsnorm“: anlegen, als
  JSON sichern, ergänzen, auswählen, rechnen; `screenshots.sh 5` prüft die Schritte in der App). Rechenkern unverändert.
- **Davor (1.1.2027):** V4.21.0: Dialog **„Eigene Normen“** im Antwortspektrum (`spektren/eigene_normen.ts`,
  `dr-eigene-normen.ts`, Dateiversion 24, Test t123b, Handbuch 21.3, alle Sprachen), siehe Abschnitt 3a. Rechenkern unverändert. Volle
  Regression: 4945 Zeilen und 961 Dateien.
- **Davor (1.1.2027):** V4.20.6: Hinweis zu S₁ und S₂ bei der Baugrundklasse (EN 1998-1, alle Sprachen). Rechenkern unverändert.
- **Davor (1.1.2027):** V4.20.5 (nur Doku): Handbuch 21.3 zu Österreich berichtigt: γ_I und β wie in der EN.
- **Davor (1.1.2027):** V4.20.4 (nur Doku): Handbuch 21.3 mit Absatz zu Österreich (EN 1998-1, Typ 1), siehe Abschnitt 3a.
- **Davor (1.1.2027):** V4.20.3: γ_I bei „EN 1998-1 (empfohlene Werte)“ als Zahlenfeld (vorher Auswahl 0,8 bis 1,4), Anlass
  Österreich mit γ_I = 1,1, siehe Abschnitt 3a. Die volle Regression hat jetzt 4935 Zeilen (ausgezählt).
- **Davor (1.1.2027):** V4.20.2 (nur Doku): Tutorials mit demselben Filter `tabelle.lua`, zwei lange Formeln im Tutorial
  Vorspannung umbrechbar. Rechenkern unverändert.
- **Davor (1.1.2027):** V4.20.1 (nur Doku): Theorie-Handbuch (HTML): breite Tabellen rollen am Smartphone einzeln
  (`tabelle.lua`, `.tabelle` in `theorie.css`), sechs lange Formeln im Text umbrechbar. Rechenkern unverändert.
- **Davor (1.1.2027):** V4.20.0: Antwortspektrum mit freiem Spektrum **„Vier Äste, eigene Werte“** (`spektren/vier_aeste.ts`, nur
  waagerecht, Tests t54a und t123a, Handbuch 21.3, alle Sprachen), siehe Abschnitt 3a. Rechenkern unverändert, nur die Modelle
  t54–t57, t93, t94, t96, t97, t123 gerechnet; die volle Regression hat jetzt 4934 Zeilen und 960 Dateien (ausgezählt).
- **Davor (31.12.2026):** V4.19.12 (nur Doku): Handbuch 21.3 mit Seitenzahlen aus dem NA:2023-11 und dem 0,1°-Raster.
- **Davor (31.12.2026):** V4.19.11: GFZ-Hinweis im Dialog Antwortspektrum: mit der genauen Lage des Bauwerks abfragen (alle Sprachen).
- **Davor (31.12.2026):** V4.19.10 (nur Doku): Beispiel Darmstadt: S_aP,R gilt nur für die abgefragte Stelle. **Offen:** wenn das
  GFZ wieder läuft, S_aP,R an mehreren Stellen in Darmstadt abfragen (West und Ost), der Nutzer sieht es sich selbst an.
- **Davor (31.12.2026):** V4.19.9 (nur Doku): Tutorial Antwortspektrum mit **Beispiel 4 Darmstadt** (Schule, Westen C-S und
  Osten A-R, DIN 4149 gegen NA:2023-11; `screenshots.sh 4`, `bilder/gen_spektren.py`). Handbuch 21.3: Mittelwert statt Median, Tabelle
  der alten und neuen S und T_C. Rechenkern unverändert.
- **Davor (31.12.2026):** V4.19.8: Dialog Antwortspektrum mit Hinweis, was beim GFZ zu wählen ist (475 Jahre, Mittelwert; nach
  NA:2023-11, NDP zu 2.1(1)P und Anhang NA.I). Der Wert über dem GFZ-Diagramm ist dieser Mittelwert, nachgerechnet für Darmstadt
  (0,9096 m/s², Bild in den Folien „DIN EN 1998-1-NA 2020.pptx“). Dialog „Maßlinie“ in allen Sprachen.
- **Davor (31.12.2026):** V4.19.6: Tutorial „Erste Schritte“ auf **Englisch** (`first_steps_english.md`, `screenshots.sh en`, `build.sh` baut
  beide Fassungen). Willkommensdialog und Kurzdokus öffnen es in allen Sprachen außer Deutsch. Noch nicht von Muttersprachlern gelesen.
  Lastdialog: Lastrichtung im Auswahlfeld jetzt in der gewählten Sprache. Rechenkern unverändert.
- **Davor (31.12.2026):** V4.19.5: Spannungsbild mit Hinweis auf die größere Hauptspannung, wenn ein Rand über 10° geneigt ist
  (Rubin-Stab mit Voute und Schichtenstab, `rand_neigung` in `voute.ts`). Rechenkern unverändert.
  Volle Regression v4195: 4924 von 4924, 959 Dateien.
- **Davor (31.12.2026):** V4.19.4 (nur Handbuch und Tests): Versatz e_a/e_e nach Th. II. O. unabhängig nachgerechnet (Tests t122,
  `nachrechnung/t122_versatz_th2.py`, auch gegen den Schichtenstab mit Offset), Handbuch 11.6 mit Hinweis zu σ bei steilen Vouten.
- **Davor (31.12.2026):** V4.19.3: Zeigerebene als SVG statt Canvas, im Vollbild bei 4K etwa dreimal so schnell (V4.19.2 war
  am Intel-Mac nur bei halber Fenstergröße flüssig). Rechenkern unverändert.
- **Davor (31.12.2026):** V4.19.2: Tab System: Fadenkreuz, Gummiband, Maßlinien und Fangpunkte auf einer eigenen
  **Zeigerebene** (`cad_zeiger.ts`), eine Mausbewegung zeichnet das System nicht mehr neu. Anlass: ruckelnde Maus am Intel-Mac mit zwei
  4K-Bildschirmen, dort erprobt, Chrome flüssiger als Safari, wird nicht weiter optimiert. Verschieben und Zoomen zeichnen weiter alles neu. Rechenkern unverändert.
- **Davor (31.12.2026):** V4.19.1: Spannungsbild: Hinweis zu τ steht über „σ oben“, Rohr als Ring gezeichnet. Rechenkern unverändert.
- **Davor (31.12.2026):** V4.19.0: Rubin-Stab mit **eigenem Versatz e_a und e_e** der Schwerachse, auch ohne Voute (`voute_lage` 3, `versatz_a`,
  `versatz_e`, Dateiversion 23, Handbuch 11.6, Tests t121). Gelenke sitzen am Ende der Schwerachse, auch in der Zeichnung im Tab System.
- **Davor (31.12.2026):** V4.18.1: Kurzdokumentationen (Tab Info) in fünf Sprachen durchgesehen, Einleitung neu geschrieben. Rechenkern unverändert.
- **Davor (31.12.2026):** V4.18.0: Rubin-Stab, Voute mit **gerader Ober- oder Unterkante** (Versatz der Schwerachse, Feld `voute_lage`,
  Dateiversion 22, Handbuch 11.6, Tests t120), Schritt 4 von Stufe 3d in `rubinstab_entwurf.md`, damit ist die Stufe fertig.
- **Davor (31.12.2026):** V4.17.0: Rubin-Stab mit **veränderlichem I-Querschnitt, Rohr und Vollkreis** (Voute, konisches Rohr; `voute.ts`,
  Handbuch 11.6, Tests t119), Schritte 2 und 3 von Stufe 3d in `rubinstab_entwurf.md`.
- **Davor (31.12.2026):** V4.16.0: I-Querschnitt wahlweise mit **Ausrundungen** (Feld `ausrundung`, Handbuch 3.3.1).
- **Davor (31.12.2026):** V4.15.0: Querschnittsarten **I-Querschnitt, Rohr und Vollkreis** (`querschnittsformen.ts`, Dateiversion 21, Tests t118),
  Schritt 1 von Stufe 3d in `rubinstab_entwurf.md`.
- **Davor (31.12.2026):** V4.14.0: Tutorial „Erste Schritte“ als **Kachel im Willkommensdialog** (`dr-dialog_willkommen.ts`), in der installierten App
  auf dem iPad im Overlay (`oeffne_doku_aus_dialog()` in `dokument_overlay.ts`), dort noch nicht angesehen.
- **Davor (31.12.2026):** V4.13.1: Funktionsumfang, Stufe 4: **Tutorial „Erste Schritte“** (`doku/tutorial_erste_schritte/`, Einfeldträger mit Gleichlast
  und Einzellast, geschrieben für Stufe A), verlinkt in allen Kurzdokus. Rechenkern und Bedienung unverändert.
- **Davor (30.12.2026):** V4.13.0: Funktionsumfang, Stufe 3: **Lagerbilder** zum Antippen im Lager-Dialog (`LAGERBILDER` in `dr-dialog_lager.ts`), **Link `?umfang=A`**
  (`umfang_aus_link()` in `umfang_zustand.ts`), Spannschloss immer sichtbar (gehört zur Aussteifung, Nutzer 30.12.2026).
- **Davor (30.12.2026):** V4.12.0: Funktionsumfang, Stufe 2: Die Eingabedialoge (Stab, Lager, Lasten, Querschnitt, neue Eingabe, selektierte Elemente)
  zeigen nur, was zum Umfang gehört (`umfang_anwenden()` je Dialog, `src/styles/umfang-css.ts`). Neues Feld in einem Dialog: Klasse `nur_…` vergeben, auf die Voreinstellung setzen.
- **Davor (30.12.2026):** V4.11.0: Funktionsumfang mit neun Bausteinen, dazu Blöcke in den Tabs Querschnitte und Kombinationen; neue Nutzer starten mit
  Th. I. Ordnung, bisherige (letzte Eingabe im Browser) mit allen Funktionen. Hinweis in fünf Tutorials.
- **Davor (30.12.2026):** V4.10.0: **Funktionsumfang wählen**, Stufe 1 (`umfang_zustand.ts`, `umfang.ts`, `dr-dialog_funktionsumfang.ts`): blendet Tabs,
  Zeilen im Tab Haupt, Knöpfe und Teile des Bedienfelds aus, nur Anzeige. Neue Funktionen in `benoetigt()` und `umfang_sichtbarkeit()` eintragen.
- **Davor (30.12.2026):** V4.9.2: **Tutorial Einflusslinien** (`doku/tutorial_einflusslinien`, Schritt 3 von Teil D), in den fünf Kurzdokus verlinkt.
- **Davor (30.12.2026):** V4.9.1: Unstetigkeit in der Statik wieder mit Strich statt Gelenksymbol, Symbole im Tab System halb so groß; Einflusslinien: erst
  Dialog (`set_neu`), dann Stab oder Lager picken (`cad_einfluss.ts`).
- **Davor (30.12.2026):** V4.9.0: **Wandernde Last** im Tab Ergebnisse bei Einflusslinien (`wanderlast.ts`, `wanderlast_anzeige.ts`, Handbuch 23.6, Tests t117),
  Schritt 2 von Teil D. Dazu die **Sanduhr** „Rechnet …“ ab 0,5 s Rechenzeit (`sanduhr.ts`), am iPad und in Firefox noch nicht angesehen.
- **Davor (30.12.2026):** V4.8.0: **Einflusslinien für Verformungen** u, w (global) und φ an der Stelle x eines Stabes nach dem Satz von
  Maxwell (`GROESSEN_STAB` in `einflusslinien.ts`, `lasten_von` in `cad_rechnen.ts`, Dateiversion 20, Handbuch 23.3, Tests t116). Das ist Schritt 1 von
  Teil D der Einflusslinien, siehe `einflusslinien_entwurf.md`.
- **Davor (30.12.2026):** V4.7.1: Rubin-Stab unabhängig mit Tschebyscheff-Polynomen nachgerechnet (Knicklasten,
  Zustandslinien, Eigenfrequenzen, Steifigkeitsmatrizen des Rechenkerns; `scripts/apptest/nachrechnung/t108_tschebyscheff.py`,
  Handbuch 11.6 und 13.10), der Rechenkern ist unverändert. Der App-Test wartet jetzt auf Ereignisse statt fester Zeiten, Standard 4 Instanzen.
- **Davor (29.12.2026):** V4.7.0: Einflusslinien, Teil C: Gleichlast in ungünstigster Stellung und Lastzug (`einfluss_lasten.ts`, Eingabe im Tab
  Haupt, Laststellung im Tab Ergebnisse, Dateiversion 19, Handbuch 23.4, Tests t115). Die Elementlast „Versetzung“ heißt in Oberfläche und Doku jetzt „Unstetigkeit“
  (Nutzer 29.12.2026), im Code bleibt `versetzung`. Bei Einflusslinien sind die Lasten der Statik im Tab System ausgeblendet, ihre Knöpfe
  gesperrt und der Tab Kombinationen ausgeblendet (`set_lasten_ausgeblendet` in `cad_zustand.ts`).
- **Davor (29.12.2026):** V4.6.2: Bedienfeld bei Einflusslinien mit „Schnittgrößen“ und „Verformungen“ im Wechsel; ohne beides
  Bild mit wandernder Last und Mechanismus (`einfluss_mechanismus_zeichnen` in `einfluss_zeichnen.ts`, Schalter `draw_sg.EL`).
  Elementlast Versetzung im Tab System und Ergebnisse mit Gelenksymbol (`draw_gelenksymbol` in `cad_draw_pfeile.ts`).
- **Davor (29.12.2026):** V4.6.1: Einflusslinien auch für die Lastrichtung **horizontal** (nach rechts, η = u_G), im Tab System
  lassen sie sich über ihr Textfeld (Pickfelder wie bei den Einzellasten) mit dem Auswahlknopf oder der rechten Maustaste ändern und mit dem
  Löschknopf einzeln löschen (`einfluss_marke_finden` in `cad_draw_einfluss.ts`).
- **Davor (29.12.2026):** V4.6.0: **Einflusslinien** als Berechnungsart (`stadyn = '4'`, `einflusslinien` in `rechnen_optionen.ts`,
  Handbuch Kapitel 23, Tests t114, Dateiversion 18). Offen aus dem Entwurf `einflusslinien_entwurf.md`: Teil D (V4.8.0, wandernde
  Last, Verformungen, Tutorial), erst auf Auftrag.
- **Davor (29.12.2026):** V4.5.0: **Elementlast Versetzung** (Sprung Δu, Δw oder Knick Δφ an der Stelle x, `TCAD_Versetzung`,
  Lastart 11, `ist_weglast` in `rechnen_typen.ts`, Dateiversion 17, Handbuch 7.9, Tests t113), Grundlage für die Einflusslinien (V4.6.0).
- **Davor (29.12.2026):** V4.4.0: **Rubin-Stab mit Bewehrung** über ideelle Querschnittswerte wie beim Timoshenko-Stab
  (`ist_ideell_bewehrbar` in `stabtypen.ts`, Handbuch 11.6, Tests t112), geteilt nur am Ende einer Bewehrung, immer ungerissen. Mit Voute
  und mit Spannglied kommt weiter eine Meldung. Handbuch, Literatur [33]: Link zum Herunterladen von Rubeam.
- **Davor (29.12.2026):** V4.3.0: **farbiges Ausgabefeld** im Tab Haupt (`div` statt `textarea`), in `utility.ts`: `write`
  (normale Schrift), `write_farbig(text, farbe, fett)`, `write_fehler` (rot, fett), `write_hinweis` (blau), `write_erfolg` (grün), `output_text`, `output_loeschen`.
  Die Ausgaben von WebAssembly (`printf`) gehen nur in die Browser-Konsole; dafür ist `Module['print']` in
  `d2beam_wasm.js` von Hand geändert. Vor dem nächsten Übersetzen des C-Codes `myprint.js` ebenso ändern.
- **Davor (29.12.2026):** V4.2.0: Laststeigerung mit **Kriterium für kleine Verformungen** (größte Neigung der Biegelinie
  > 0,1 rad: Kurve gestrichelt, Hinweis) und **größter Durchbiegung im Stab** als Achse der Kurve, Hinweis auf die Seilwirkung
  (`verformung_im_stab.ts`, Handbuch 11.7, Tests t111). Alle Diagramme im Kurvenkasten und im PDF haben Teilstriche mit runden Zahlen
  (`achs_marken` in `ausgabe.ts`), Punkte dunkelgrau und bei kleinem Δλ ausgedünnt. Kurzdokus en, fr, it, es haben jetzt alle Abschnitte der deutschen.
- **Davor (28.12.2026):** V4.1.0: **Rubin-Stab: Eigenfrequenzen mit Voute** ohne Elementteilung exakt, längs und quer
  (Handbuch 13.10, Tests t109). Dazu die Tabelle „Welche Stabart kann was?“ im Handbuch (1.4) und in allen fünf Kurzdokus. Wer eine Sperre
  in `cad_rechnen.ts` ändert, passt auch diese Tabelle an. Hinweis des Nutzers behoben: Ausgangszustand und Laststeigerung wirken nach
  Th. II. O. jetzt auch mit linearen Materialeigenschaften (`kette_th2_linear` in `rechnen.ts`, Tests t110), vorher wurden sie übergangen.
- **Davor (28.12.2026):** V4.0.0: **Rubin-Stab, Stufe 3b**: Voute (Rechteck, b und h linear) ohne Elementteilung exakt, auch
  Knicklast, zweiter Querschnitt im Dialog Stab-Eigenschaften, Dateiversion 16 (Handbuch 11.6, Tests t108). Damit ist Stufe 3 fertig.
- **Davor (28.12.2026):** V3.27.0: **Rubin-Stab, Stufe 3c**: Eigenfrequenzen und Eigenformen ohne Elementteilung
  exakt, längs und quer, mit Schub, Drehträgheit und Normalkraft N(x) (`dyn_…` in `rubinstab.ts`, `rubin_dyn_eigenformen` in
  `rechnen.ts`, Handbuch 13.10, Tests t107).
- **Davor (28.12.2026):** V3.26.0: **Rubin-Stab, Stufe 3a**: Normalkraft im Stab veränderlich (Eigengewicht,
  Längslasten) ohne Elementteilung exakt, auch Knicklast, Schiefstellung und Wegsteuerung (`zustand_reihe` in `rubin_funktionen.ts`,
  Handbuch 11.6, Tests t106).
- **Davor (28.12.2026):** V3.25.2: alle Dialoge passen bei 390 px in allen fünf Sprachen ins Fenster (`schmal_css` in
  `styles/dialog-css.ts`, breite Eingabetabellen rollen in `class="tabelle_rollt"` für sich). Die PC-Ansicht hat Vorrang, am Smartphone
  werden nur kleine Systeme gerechnet.
- **Davor (28.12.2026):** V3.25.1: Dialog Stab-Eigenschaften passt bei 360 und 390 px ins Fenster (Federn unter den
  Häkchen der Gelenke, die Bewehrungstabelle rollt für sich).
- **Davor (28.12.2026):** V3.25.0: **Rubin-Stab, Stufe 1 und 2** (Stabtyp 8 „Rubin (exakt)“, `rubinstab.ts`,
  `rubin_funktionen.ts`, `rubin_knicken.ts`, `rubinstab_entwurf.md`): exakte Lösung nach Th. II. O. ohne Elementteilung, auch mit Zug, Schub und Bettung,
  nur statisch, Dateiversion 15; Knicklast, Knickfigur und Schiefstellung ebenfalls ohne Teilung. Handbuch 11.6 und 12.3, Tests t104 und t105.
- **Davor (28.12.2026):** V3.24.0: Wegsteuerung nach Th. II. O. auch dann, wenn nur die Normalkraft die
  Kontrollverschiebung vergrößert (`normalkraft_kopplung` in den Elementen, `normalkraft_koppeln` in `rechnen.ts`, Handbuch 15.7,
  t101). Kontrollrechnung mit der exakten Lösung nach Rubin (Handbuch 11.6, `rubin_kontrolle.py`, t102). Turm aus Rubin,
  Bautechnik 1999, als Test (t103).
- **Davor (27.12.2026):** V3.23.3: breitere Nummernspalte im Inhaltsverzeichnis aller PDFs (`doku/theorie/latex_inhalt.tex`). V3.23.2: Häkchen „Richtung umkehren“ beim künstlichen Beben (t96f, g), Anforderungen der
  Norm an Zeitverläufe im Handbuch 16.6. V3.23.1: drei kleinere Punkte (N aus Elementlasten bei M-N im Zeitverlauf, Bauablauf bei den
  Massen, Hinweis auf große Verschiebungen in allen Berechnungsarten; t98–t100). V3.23.0: Energien auch beim modalen Zeitverlauf, linear und FNA (Handbuch 22.9, Tests t97),
  gebaut, getestet und auf `federgelenke` gepusht.
- **Davor:** V3.22.2 (Schnee bei Erdbeben mit ψ2 = 0,5, φ-Tabelle im Handbuch 13.5, Abschnitt 1) ist
  gebaut, getestet und auf `federgelenke` gepusht. V3.22.3 und V3.22.4: Herleitung der Energien im Zeitverlauf im
  Handbuch 22.9 mit Bild 22.1 (`energie_zeitverlauf_entwurf.md`), am Programm nichts geändert.
- **Davor (26.12.2026):** V3.22.0 (künstliches Beben aus dem Antwortspektrum, Stufe 1; Komma gegen Punkt und Leerzeichen
  in allen Eingabefeldern) und V3.22.1 (Häkchen im Willkommen-Dialog) sind auf `federgelenke` gepusht. Fertig sind die Bernoulli-Stäbe mit
  normalem Querschnitt (`bernoullistab_entwurf.md`, Stufen 1a bis 1c und 2, V3.18.3–V3.19.1) und die Querschnittsart Polygon.
- **Zuletzt fertig (26.12.2026):** V3.22.0: künstliches Beben im Dialog Zeitverlauf (`beben_generator.ts`,
  `beben_spektrum.ts`, `dr-spektrum-beben.ts`, `spektrum_eingabe.ts`), Dateiversion 14, t96a–e, Handbuch 16.6, Texte in en/fr/es/it;
  Regeln für Eingabefelder und Häkchen in `CLAUDE.md`.
  V3.18.0: Vertikalkomponente beim Ersatzkraftverfahren (Variante A, Nutzer 26.12.2026):
  F_i = S_dv · m_i, alle Massen mit derselben Beschleunigung, S_dv bei T_v (Eigenform oder von Hand) oder als Größtwert, eigener
  Lastfall „E Ersatzkraft z“ (`ersatzkraft_vertikal_rechnen` in `ersatzkraft.ts`), Kombination von Hand, t93, Handbuch Kap. 21.
  Rayleigh-Hilfe: ξ₁ und ξ₂ immer getrennt eingebbar.
  V3.17.0: Ausdruck und PDF zum Zeitverlauf nur noch mit Extremwerten und den 10 größten
  lokalen Extrema, ausführliche Tabellen per Häkchen im Dialog (`tabellen_voll`), Export als CSV und JSON (`zv_export.ts`), t91.
  Hilfe zur Rayleigh-Dämpfung im Dialog Zeitverlauf nach dem Tabellenblatt „Rayleigh-Dämpfung“: Diagramm ξ über f mit den
  Eigenfrequenzen der letzten Rechnung, α und β übernehmen (`dr-rayleigh.ts`, `rayleigh_diagramm.ts`), t92, Handbuch 22.5.
  V3.16.0: Zeitintegration Stufe 5: P-Δ mit mitgeführter Normalkraft N(t) (`zv_pdelta.ts`,
  Auswahl „Normalkraft während der Schwingung“ im Tab Dynamik) und starre Lager mit Ausfall, die bei HHT-α und Newmark abheben
  und wieder aufsetzen (mit Masse am Lagerknoten als plastischer Stoß, `aufsetzen` in `zv_direkt.ts`), t70, Handbuch 22.12.
  V3.15.6: Hinweis bei unsinnig großen Verschiebungen, z. B. fast kinematisches System
  (`verschiebungen_pruefen` in `rechnen.ts`, Grenze 1/10 der Systemgröße, Th. I. und II. O.), t90, Handbuch 6.5, Tutorial
  „Kinematische Systeme“ Beispiel 4, Texte in en/fr/es/it.
  V3.15.5: Zeitverlauf und Zeitintegration werten jedes Element an mindestens 4 Intervallen aus
  (`zv_zwischenstellen` in `zeitverlauf.ts`, Merker `zusatz`), nur für Grafik und dort angeschriebene Größtwerte; die Tabellen bleiben
  gleich. Handbuch 16.4. Beim Fachwerkstab statischer Anteil und Elementlasten dort linear zwischen den Teilungspunkten.
  Tutorial „Stoß“, Beispiel 3: Längswelle im Stahlstab und Biegewelle im Balken
  (`stoss_welle_laengs`, `stoss_welle_biegung`, letztere mit Drehträgheit, sonst laufen kurze Biegewellen schneller als die
  Längswelle), Zeitstreifen mit `streifen.py`, alle Bilder mit der neuen Oberfläche.
  V3.15.4: Zeitverlauf mit Zeitlupe bis 1/10000 und Knöpfen für einzelne Zeitschritte (halten =
  weiterlaufen), Zeit mit genug Stellen für kleine Δt; Diagramme der Kontaktkraft mit dem Größtwert aus allen Rechenschritten
  (auch Kurvenkasten und PDF).
  V3.15.3: Diagramme im Tab Ausdruck als Karten mit Titelzeile, Gitter, Achsentiteln, Legende und
  Knopf zum Vergrößern (`zv_karte.ts`, Parameter `gitter` in `ausgabe.ts`; Kurvenkasten und PDF unverändert), neues Diagramm der
  Energien bei der Zeitintegration (nur Tab); Eigenwerttabelle schmaler.
  V3.15.2: Kasten Zeitverlauf bzw. Last-Verformungs-Kurve im Tab Ergebnisse mit Knopf oben rechts
  zum Minimieren: es bleiben Abspielzeile und Zeile mit der aktuellen Zeit bzw. Laststufe (`kurve_minimiert` in `grafik.ts`).
  V3.15.1: Tabellen im Tab Ausdruck: Einheit immer in eckigen Klammern in der zweiten Zeile
  (`tabellen_kopf.ts`, läuft am Ende von `rechnen()` über alle Tabellen), auf dem Smartphone im Hochformat (bis 600 px) schmale
  Spalten und kleinere Schrift (0,8/0,7/0,65rem je nach Spaltenzahl). Breiter als 390 px bleiben Stabelemente ab lm(7),
  Umhüllende mit Spannungen (11 Spalten) und Querschnitte mit ideellen Werten: seitlich scrollen.
- **Davor:** V3.15.0: Trägheitskräfte der Stabmasse in den Stabendgrößen, S = K_e·u_e + F_starr + M_e·ü_e, im
  Zeitverlauf (modal, FNA, Zeitintegration, zentrale Differenzen) und beim multimodalen Antwortspektrum; vorher blieb am gelenkigen Lager ein
  Moment stehen, und N, V, M sprangen zwischen den Elementen. Tests t88, t89, t69i jetzt mit 8 Elementen je Stab, Handbuch 13.9 (dazu
  16.4, 20.9, 21.5, 22.11), Zahlen und Bilder im Tutorial „Stoß“. `dist/` aktuell gebaut.
- **Stand von main:** V4.14.0, gleich mit `federgelenke` (31.12.2026 per Fast-Forward von `federgelenke`, gepusht).
  Weiter auf `federgelenke` entwickeln, main nur auf Wunsch per Fast-Forward nachziehen, danach `dist/` hochladen.
- **Im Branch** gilt: keine Rücksicht auf ältere gespeicherte Dateien, ids und Formate dürfen sich ändern; nur was
  schon in main war, bleibt kompatibel.
- **Tests:** `python3 scripts/apptest/modelle.py`, dann `scripts/apptest/lauf.sh neu` (ganz, höchstens 15 min mit 4 Instanzen;
  mit 5 Instanzen ging am 29.12.2026 der Arbeitsspeicher aus, Rechner AMD 5600G mit 16 GB) bzw.
  `J=3 scripts/apptest/lauf.sh neu 't54*'`, dann `python3 scripts/apptest/pruefen.py neu`. Letzter Gesamtlauf
  (V4.9.0, 30.12.2026): 4586/4586 Prüfungen bestanden, 871 Ergebnisdateien. Beim Dateivergleich zweier Läufe schwanken immer
  t12c, t85a, t85a2, t85b, t85d und t86, weil die Vektoriteration mit Zufallszahlen startet, dazu die Rechenzeiten (Zeilen mit „msec“). Außerhalb der Sandbox, eigener Port: `VPORT=5299
  scripts/apptest/lauf.sh neu`; die Chrome-Profile liegen in einem temporären Ordner außerhalb des Repos (sonst
  ENOSPC beim Datei-Watcher von VS Code). Seit V3.17.0 wartet der Runner, bis die Oberfläche steht; bricht trotzdem ein Modell
  mit „Cannot read properties of null“ ab, einzeln wiederholen. Während eines Gesamtlaufs nichts anderes auf den Ports 9333–9337 und 5199 starten
  und den Rechner nicht zusätzlich belasten.
- **Übersetzungen:** `npx lit-localize extract`, neue Einheiten in `xliff/*.xlf` füllen, `npx lit-localize build`.
- **Handbuch:** `doku/theorie/build.sh` (Kap. 1–23, 189 Seiten, Stand 30.12.2026). Vor jedem Build das Datum
  „Stand …“ im YAML-Kopf von `timoshenko_theorie.md` aktualisieren.
- **Tutorials:** `doku/tutorial_*/build.sh` (Bauzustände, Antwortspektrum, Vorspannung, Stoß, Kinematische Systeme, Einflusslinien) schreiben nach `public/`;
  Bilder per `screenshots.sh` (außerhalb der Sandbox), Beispiele per `beispiele/gen_beispiele.py`.
- **Hochladen auf die eigenen Server erst später (Nutzer 30.12.2026), nicht von selbst daran erinnern:** Auf beiden Servern läuft noch V3.2.6 vom 2.12.2026, auf Netlify V4.7.1. Ganzes `dist/` der dann aktuellen Version auf
  d2beam-gui.statikverstehen.de und d2beam.fea-apps.de; danach auf Wunsch Server-Abgleich (Dateien per curl holen, mit cmp
  vergleichen; .htaccess weicht immer ab). `dist/` liegt nicht im Repo; fehlt es, `npm run build`.
- **Kleine Testläufe:** `vorlagen/testwerkzeuge/` (nur lokal, mit LIESMICH.md): einzelne Modelle rechnen, Bildschirmfotos,
  Zeitverlauf mit letztem Commit gegen Arbeitsstand vergleichen (`vergleich/vergleich.sh`), Dialoge bedienen und abbilden
  (`dialog/`: Rayleigh-Hilfe, Antwortspektrum).
- **Rollbalken im Dialog Zeitverlauf am Handy: fertig (V3.18.1).** Die Auswahlfelder mit langen Texten machten den Dialog breiter
  als das Fenster; bis 600 px sind sie jetzt höchstens 40 % so breit wie das Fenster. Prüfung mit
  `vorlagen/testwerkzeuge/dialog/zeitverlauf_breite.mjs` (nur lokal).
- **Bernoulli-Stäbe 1–4 (bisher Schichtenstab 1–4) auch mit normalem Querschnitt:** fertig (V3.18.3–V3.19.1,
  Tests t94), siehe `bernoullistab_entwurf.md` und Handbuch 20.20.
- **Querschnittsart Polygon: fertig (V3.20.0, Tests t95).** Zeilen (b, z̄) im normalen Querschnittsdialog, daraus A, I_y, z_so, h
  und auf Knopfdruck der Schubfaktor; der Rechenkern ist unverändert. Beim Kriechen
  bestimmt d2beam h0 = 2A/u seit V3.21.0 auch aus TQ und Polygon (t31d2, d3, i); bei Querschnittswerten ohne Breite kommt eine Meldung.
- **Vorschläge für den nächsten Schritt:**
  - **Funktionsumfang (Einsteigermodus):** Entwurf `einsteigermodus_entwurf.md`, Stufe 1 in V4.10.0, Stufe 2 (Dialoge) in V4.12.0, Stufe 3 (Lagerbilder, Link `?umfang=A`) in V4.13.0,
    Stufe 4 (Tutorial „Erste Schritte“) in V4.13.1. Offen: mit Studierenden erproben,
    Ablauf und Beobachtungsbogen zum Drucken in `doku/erprobung_erste_schritte/`.
    Das Tutorial ist seit V4.14.0 im Willkommensdialog verlinkt.
  0. **Einflusslinien (V4.6.0 ff.):** Entwurf `einflusslinien_entwurf.md` vom 29.12.2026, Entscheidungen des Nutzers
     stehen am Ende. Teile A (Unstetigkeit), B (Berechnungsart), C (Auswertung) und von Teil D (Lehre) die Schritte 1 (Verformungen, V4.8.0), 2 (wandernde Last, V4.9.0) und 3 (Tutorial, V4.9.2) sind fertig. Offen, auf Auftrag:
     später vielleicht ein wandernder Lastzug.
  1. Nach dem Hochladen Server-Abgleich. (Der Vergleich des Rubin-Stabes mit IQ 100 ist auf Wunsch des Nutzers gestrichen, die Eingabe
     dort ist zu umständlich.)
  2. Zeitintegration Stufe 6 (Schichtenstab mit zyklischem Material): zuerst einen eigenen Entwurf, siehe
     `zeitintegration_entwurf.md`.
  3. Zurückgestellt: künstliches Beben Stufe 2 (Satz aus 3 oder 7 Beben, `spektrum_beben_entwurf.md`), d2beam soll ein
     Lehrprogramm bleiben (Nutzer 27.12.2026). Die Anforderungen der Norm stehen im Handbuch 16.6.
  4. Vorspannung: P4 und Th. II. O. beim Timoshenko-Stab sind fertig (V4.22.0), beim Schichtenstab mit Spannglied im Verbund seit V4.28.0 (auch mit Rissen), Bauphasen mit Spannglied im Verbund seit V4.29.0, ohne Verbund mit Bauphasen und Kriechen seit V4.30.0 (Schichtenstab); P2 (nachträglicher
     Verbund mit Reibung) ist zurückgestellt (Nutzer 22.12.2026).
  5. Tutorials, Kap. 20–23 und Kurzdoku übersetzen (en/es/fr/it).
- **Verbrauch sparen:** ein Chat je Aufgabe; vor `/clear` „sichere den Stand“ (offene Punkte hier, Entscheidungen in
  Memory, committen).

**Arbeitsweise:** Wir entwickeln auf dem Branch `federgelenke` weiter. main wird nur auf Wunsch per Fast-Forward
nachgezogen, dann werden beide nach `d2beam-gui` gepusht. Nach Änderungen `npm run build`, dann das ganze `dist/`
auf d2beam-gui.statikverstehen.de und d2beam.fea-apps.de hochladen.

## 1. Stufe 7: Lastfall-Kategorien nach EC 0 (abgeschlossen)

Entwurf: `federgelenke_entwurf.md`, Abschnitt „Lastfall-Kategorien, ψ-Werte und Massen“.

**Entscheidung des Nutzers (14.12.2026):** Die Kategorien sind nur für den Erdbebennachweis (Massen aus Lasten)
gedacht. Eine automatische Erzeugung von Kombinationen ist nicht geplant, die Kombinationen sollen Studierende
selbst aufstellen. Mehr ist in Stufe 7 nicht geplant.

- Schritt 1 (V3.6.0): Spalten Kategorie, ψ0/ψ1/ψ2 (aus der Kategorie vorbelegt), „liefert Masse“ in der
  Lastfalltabelle, `lastfall_kategorien.ts`, Dateiversion 11, PDF-Tabelle „Lastfälle“, App-Test t50a/b.
- Schritt 2 (V3.6.1): Massen aus Lasten nach EC 8, m = (ΣG + Σφ·ψ2·Q)/g (`lastmassen.ts`, Spalte φ),
  Theorie-Handbuch 13.5, App-Test t51a–c. ψ-Vorbelegung wählbar: DIN EN 1990/NA (nur Deutschland) oder EN 1990
  empfohlen (`psi_norm`).
- Vom Bauablauf geblieben: Faktor getrennt für veränderliche Lastfälle (`faktor_bau_q`, Handbuch Kap. 17, t52a).
- Wieder entfernt (V3.6.5, 14.12.2026): Dialog „Faktoren nach EC 0“ mit einzelner und automatischer Kombinatorik
  (V3.6.2–V3.6.4, `dr-dialog-ec0.ts`, `ec0_faktoren.ts`, t53a) und die Spalten Gruppe und Einwirkung. In der Datei
  bleibt der Platz der Gruppe leer (6. Eintrag der loadcases-Zeile), damit alte Dateien passen. Handbuch 19.5
  beschreibt die Kombinationen nach EC 0 jetzt für die Eingabe von Hand, mit Beispiel feldweiser Nutzlast.
- Wieder eingebaut (V3.6.6, 14.12.2026, Wunsch des Nutzers): Dialog „Faktoren nach EC 0“ für *eine* Kombination,
  ohne Gruppe/Einwirkung. Beteiligte Lastfälle und Leiteinwirkung je Lastfall ankreuzen; mehrere Lastfälle als
  Leiteinwirkung = eine Einwirkung (feldweise Nutzlast). Keine automatische Kombinatorik.
- Erdbeben (Kategorie AE) liefert nie Masse (V3.7.5), auch mit Häkchen „Masse“.
- Faktoren des Bauablaufs bei den Massen (Frischbeton mit −1): fertig (V3.23.1, `lastfaktoren_bauablauf`, t99).
- Offen: Nationale
  Anhänge anderer Länder als Vorbelegung.

### ψ- und φ-Werte gegen die Normen geprüft (26.12.2026), Schneeregel umgesetzt (V3.22.2, 27.12.2026)

- **ψ0, ψ1, ψ2 in Ordnung:** Alle Vorbelegungen in `lastfall_kategorien.ts` stimmen mit Tabelle NA.A.1.1 (DIN EN 1990/NA:2010-12)
  bzw. Tabelle A1.1 (EN 1990) überein. Spätere Änderungen des NA sind nicht geprüft. Wortlaut: Niedersächsisches Ministerialblatt
  37/2012, Anlagenband 37a,
  https://www.niedersachsen.de/download/80784/Nds._MBl._Nr._37_2012_vom_30.10.2012_Anlagenband_37a.pdf
- **Schnee bei Erdbeben: fertig.** ψ2 = 0,5 nach DIN EN 1998-1/NA, NDP zu 4.2.4(2)P, für S1 und S2 mit Vorbelegung DE, in den Massen und
  in der Kombination 6.12 (`psi2_erdbeben` in `lastfall_kategorien.ts`). Die Tabelle zeigt weiter 0 bzw. 0,2, weil die anderen
  Kombinationen diese Werte brauchen. Hinweis im Tab Kombinationen, im Dialog „Faktoren nach EC 0“, im Protokoll und im PDF. Tests t51d–f.
  Ein von Hand geändertes ψ2 hat Vorrang (vom Nutzer am 27.12.2026 bestätigt).
- **φ:** Vorbelegung 1,0 bleibt (sichere Seite, d2beam kennt das Geschoss nicht). Tabelle mit den Werten von NA, EN und DIN 4149 steht im
  Handbuch 13.5.
- **Vereinfachte Regeln NA.D:** pauschal 30 % der Nutzlasten (80 % bei Lagern, Bibliotheken, Warenhäusern, Parkhäusern, Werkstätten,
  Fabriken) und 50 % Schnee; mit φ·ψ2 trifft man das nur teilweise. DIN 4149 verweist für ψ2 auf DIN 1055-100 (liegt nicht vor).

## 2. Schichtenstab: offene Punkte

Entwurf: `schichtenstab_entwurf.md`.

- Th. II. O. Art B (von Kármán) auch bei linearem Material wählbar machen.
- Vorspannung und Spannschloss: P1, P3 und die σ_p-Grenzen sind fertig, offen ist nur, was am Ende dieses Punkts
  steht. Entwurf vom 18.12.2026: `vorspannung_entwurf.md` (Stufen P1–P4). Darin auch die Idee „Strang“: Verlauf über
  mehrere Stäbe auf einer Geraden definieren und auf die Stäbe verteilen, ebenso für Stabvorverformungen nach
  Th. II. O. (Parabel über ein Bauteil aus mehreren Stäben, exakt als Stabvorverformung je Stab darstellbar).
  V3.7.34: Strang für die Stabvorverformung umgesetzt (`strang.ts`, „Selektierte Stäbe editieren“ → Option 5,
  erzeugt je Stab eine Stabvorverformung mit drei Ordinaten, Strang selbst nicht gespeichert), Tests t58a–c und
  Probe `nachrechnung/strang.ts`.
  V3.7.35: Stufe P1 umgesetzt (sofortiger Verbund und Spannschloss, linear und nichtlinear): Spannstahl als Art
  des Bewehrungssatzes, Spannglied als gespeicherter Strang mit Parabelzug, Vorspannung als Elementlast mit Auswahl
  des Spannglieds, Tests t59a–i.
  V3.7.36: Bewehrungssätze und Spannglieder auch beim Biegestab d2beam (ideelle Querschnittswerte, `ideell.ts`,
  Vorspannung nur Th. I. O.), Tests t60a–h.
  V3.7.37: Tabelle „Spannglieder“ (σ_p0·a, Δσ_p, σ_p, P über die Lauflänge s) in Ausgabe und PDF.
  V3.7.38: Grafik „Spannglieder σ_p“ im Tab Ergebnisse (σ_p als Fläche, σ_p0·a gestrichelt, Werte mit der Maus).
  V3.7.39: Tutorial Vorspannung (doku/tutorial_vorspannung: gerade mit l_pt, Parabel/Lastausgleich, Zweifeldträger
  mit Zwangmoment). Dabei behoben: Reihenfolge der Elementlasten (eload) seit der Elementteilung (8f5d604) nicht mehr
  Streckenlast, Einzellast, Temperatur, Vorspannung, Spannschloss, wenn die Lasten in anderer Reihenfolge eingegeben
  waren (falsche Meldung „Lastart muss zwischen 0 und 4 sein“, Elementlasten im PDF verschoben); jetzt stabil
  sortiert in cad_rechnen.ts, Test t60i. Spannungs- und Spannglied-Tabellen des Biegestabs nehmen N, M exakt über
  sg_punkt statt linear zwischen den Ausgabezeilen (Schichtenstab interpoliert weiter, hat kein sg_punkt).
  V3.7.40: Tab System → Einblenden „Querschnittshöhe“: Biegestäbe und Schichtenstäbe maßstäblich mit ihrer Höhe
  (Bezugsachse wie beim Rechnen, Voute), Spannglieder darin in wahrer Lage; im Tab Ergebnisse dasselbe bei „Umriss
  anzeigen“ ohne Verformungen (mit Verformungen bewusst nicht, Nutzer 19.12.2026).
  V3.7.41: Beschriftung der Bettung k₀ und k₁ in zwei Zeilen (Wert 0 entfällt), im Tab Ergebnisse einmal je
  Eingabestab und über den Flächen.
  V3.9.17: Stufe P3a, Spannglied ohne Verbund (Auswahl im Dialog Spannglied), linear Th. I. O., Biegestab und
  Schichtenstab: ΔP je Lastfall nach dem Kraftgrößenverfahren (`spannglieder_ohne_verbund_rechnen` in rechnen.ts),
  Tests t62a–k, Handbuch Kap. 20 „Spannglied ohne Verbund“, Kurzdoku deutsch.
  V3.9.18: Stufe P3b, Spannglied ohne Verbund beim Schichtenstab nichtlinear Th. I. O. (`spann_ohne_verbund.ts`,
  Spannkombination und Verankern in der Kette der Kombinationen), Tests t63a–j, Handbuch Kap. 20, Kurzdoku deutsch.
  V3.9.19: Stufe P3c, Spannglied ohne Verbund beim Schichtenstab nach Th. II. O., linear und nichtlinear, Tests t64a–j,
  Handbuch Kap. 20, Kurzdoku deutsch.
  V3.9.20: Tutorial Vorspannung Beispiel 4 (ohne Verbund, Variante gerissen), Hinweistext im Dialog Spannglied berichtigt.
  V3.9.21: Grenzen für σ_p nach EN 1992-1-1 (5.10.2.1, 5.10.3, 7.2(5)) mit den empfohlenen Werten (`spann_grenzen.ts`),
  Tests t65a–h, Handbuch Kap. 20 „Grenzen für die Spannstahlspannung“, Kurzdoku deutsch, Tutorial.
  V3.9.22: PDF-Tabelle „Schichtspannungen“: Textspalte nach dem längsten Text, Spannglied und erster Wert überdecken sich
  nicht mehr (Test t65i).
  **Offen bei der Vorspannung:** P2 nachträglicher Verbund (Reibung, Keilschlupf; zurückgestellt).
  P4 (zeitabhängige Verluste) ist fertig: Timoshenko-Stab V4.22.0, Schichtenstab V4.28.0, ohne Verbund V4.30.0.
- Kriechen über 0,45 f_ck(t_0): Hinweis seit V4.23.0, auf Wunsch nichtlinear nach Gl. (3.7) seit V4.24.0 (`TBeton.nichtlinear`, Timoshenko- und
  Fachwerkstab). Ein Faktor je Querschnitt aus der Randspannung; nicht gerechnet wird die Verteilung über die Höhe.
- Spannungsanzeige des nichtlinearen Schichtenstabs ohne Rissgedächtnis: nach Entlastung unter das Rissmoment erscheint der Querschnitt ungerissen.
- Gedächtnis für Druckversagen und Stahlplastizität (heute nur Rissgedächtnis, seit V4.25.0 Hinweis im Protokoll).
- Bauphasen, Kriechen und Schwinden beim Schichtenstab: nicht aus Fortran übernehmen. **Entwurf vom 1.1.2027:**
  `schicht_kriechen_entwurf.md` (Stufen K0–K5, alle Fragen wie empfohlen entschieden). K0 (V4.24.2), K1 (Bauphasen ohne Zeit, V4.25.0) und K2 (Kriechen und Schwinden, linear, V4.26.0) und K3 (mit Rissen, V4.27.0) fertig, K4 im Verbund (V4.28.0, mit Bauphasen V4.29.0) und ohne Verbund (V4.30.0) fertig, Probe
  `nachrechnung/schicht_kriechen_probe.py`.
- Schub: S2 Schubfeder, S3 MCFT-Schichten. S1, Hauptspannungen als Nachlauf, ist fertig.
- Verbund/Schlupf V2 (Schlupf am Stabende als Federgelenk).
- Verankerung als Spannungsgrenze σs ≤ 4·f_bd·a/Ø, mit Schalter „verankert (Haken)“.
- Rissbreiten gegen EC2 7.3.4 vergleichen.
- Snap-back am Erstriss mit Wegsteuerung: braucht Bogenlänge oder eine örtliche Kontrollgröße.
- V3.7.24: Laststeigerung (Kraftsteuerung) mit Schichtenstab nichtlinear übernimmt nicht konvergierte Schritte wie
  s3d (Ereignis „nicht konvergiert (eps_force = …)“, Zähler im Protokoll); halbiert/abgebrochen wird nur bei
  singulär, NaN, kein ε0 zu N oder Verformungszuwachs je Δλ > 1000 × erster Schritt („Verformungen laufen aus dem
  Ruder“). Anlass: Zweifeldträger des Nutzers brach beim ersten Stützriss ab (λ ≈ 21, Residuum linear konvergent,
  Toleranz 1e-12 nicht in 50 Iterationen), jetzt bis λ ≈ 213 (Feldbewehrung z = 35). Test t40g.
  V3.7.25: Ein Versuch endet früher, wenn das Konvergenzmaß g = max(eps_force/tol, eps_disp/tol) in den letzten
  5 Iterationen nicht mehr sinkt oder die gemessene Abnahme g < 1 nicht mehr innerhalb der Iterationsgrenze
  erreicht (nur Kraftsteuerung). Rechenzeit 2,2- bis 5-mal kürzer (Originaldatei Δλ = 0,1: 798 → 157 s), Ergebnisse
  gleich. Wegsteuerung unverändert.
- V3.7.26: Spannungsschnitt des Schichtenstabs zeigt neben σx den Verlauf τ(z) (grün, eigener Maßstab, max |τ|
  mit Höhenbereich z̄). τ b = −dF/dx wie bei den Hauptspannungen; im gerissenen Bereich konstant ≈ V/(b z).
  Probe Zweifeldträger t40g, λ = 40: ∫τ b dz = V auf 0,1 % (800 Streifen; Stab 1/2: 27,39, Stab 3: −12,61, Stab 6:
  −52,61, Stab 7: 52,61 kN). V3.7.27: Spannungen in der Grafik ohne Einheit, „Spannungen in N/mm²“ einmal unten
  links; Rissbreite w nicht mehr an der Stahllage.
  V3.7.28: eigener Eintrag „Schubspannungen τ“ im Bedienfeld (auch ohne σ); Timoshenko-Stab mit Rechteck und TQ:
  τ = −V S/(I b) aus der Geometrie (Schwerpunkt und I numerisch, damit ∫τ b dz = V), Querschnittsumriss im Schnitt;
  Querschnittswerte und Profile ohne Geometrie: Hinweis. Offen: Profile (Blechdicken fehlen in der Profiltabelle).
- V3.7.29: Verlaufsdialog der nichtlinearen Rechnung (nl_verlauf.ts): nonlinear()/laststeigerung_rechnen/iteriere
  asynchron, Abgabe an den Browser höchstens alle 30 ms (MessageChannel, im Hintergrund-Tab nicht gedrosselt),
  Dialog ab 0,5 s: Laststufe, λ, Δλ, Iteration, ohne Konvergenz, Zeit, λ-w-Kurve (nicht konvergiert rot),
  eps_force/eps_disp logarithmisch je Schritt (vorheriger grau, Toleranz grün). Abbrechen: letzter übernommener
  Zustand wird ausgegeben, weitere Kombinationen mit Abbruchmeldung. globalThis.__d2beam_rechnet für App-Test und
  Screenshot-Skripte (runner.mjs wartet darauf). Kostet etwa 10 % Rechenzeit (32 → 35,6 s beim Zweifeldträger).
- V3.7.30: Laststufen abspielen (nl_stufen.ts): nach jedem übernommenen Schritt der letzten Kombination der Kette
  den Nachlauf (komb_nachlauf) in den Ergebnisplatz rechnen und dessen Inhalt speichern (Elementfelder mit „komb“,
  extrema, Federgelenke, disp_lf/disp_print/lagerkraefte/stabendkraefte/nodeDisp0Force, Zeile der kombiTabelle);
  Größtwerte (Maßstab) bleiben die des Endzustands. Kurvenkasten: Abspielknopf, Regler, Dauer 5–40 s, Marke auf der
  Kurve, Klicken/Ziehen auf der Kurve wählt die Stufe. Andere Kombination/Kurve aus: zurück auf den Endzustand.
  Grenze geschätzt 400 MB; Zweifeldträger 427 Stufen: Heap gesamt 84 MB, keine messbare Mehrzeit.
  Stufe 0 ohne eigene Auswertung der inneren Kräfte (störte die Hysterese-Federn, t27). PDF/Export zeigen die
  gerade gewählte Stufe (so gewollt, Nutzer 2026-12-17). Regression 1379/1379.
- V3.7.31: Beton ohne Zuggurt (keine Lage des Teilelements mit Ø, mit Betonklasse): abfallender Ast auf Zug statt
  Ausfall, σ = a/ε² + b ε + c mit σ(ε_cr) = f_ctm, σ(ε_e) = 0 (σ_e = 0), Steigung −E_cm bei ε_cr (Formel des Nutzers
  aus dem Fortran-Programm, symbolisch geprüft; monoton fallend für alle ε_e > ε_cr). ε_e im Schichtquerschnitt
  (eps_e in ‰, fehlt = 1 ‰; ε_e ≤ ε_cr: kein Ast). Gedächtnis: obere Hülle der Dehnungsebenen je Integrationspunkt,
  Entlastung/Wiederbelastung über die Sekante zum Ursprung. Negativer Tangentenanteil wie die Risskante begrenzt
  (5 %), sprung_tangente entfällt mit Ast. Mit Ø in einer Lage unverändert (Zuggurt, keine doppelte Zugversteifung).
  Ältere App-Test-Modelle ohne Ø mit eps_e = 0,01 (ohne Ast); neu t40i/j (Kragarm M = 80/150 kNm gegen pruefen.py),
  Probe nachrechnung/beton_ast.ts. t37–t45: 87/87.
- V3.7.32: Vergleich der M-κ-Linien (30/60, 4 Ø 20, N = 0): Ast mit ε_e = 1 ‰ trifft das Zuggurtmodell bei
  M = 150 kNm (κ 2,64 gegen 2,65 ‰/m), ist kurz über M_cr zu steif (bei 100 kNm 30 %) und darüber etwas weicher
  (Zuggurt: konstanter Versatz ≈ 14 kNm, Ast: abklingend). ε_e = 1 ‰ bleibt Voreinstellung (Nutzer 2026-12-17);
  Hinweis im Dialog Schichtquerschnitt: Ast nur Ersatz, mit Ø genauer.
- V3.7.33: eigene Materialwerte für Versuche: Auswahl „eigene Werte“ (klasse/sorte = EIGENE_WERTE = '*') bei
  Beton (f_cm, f_ctm ≥ 0, ε_c1, ε_cu1, dazu E_cm) und Betonstahl (f_y, k = f_t/f_y ≥ 1, ε_u, dazu E_s); jeder
  geänderte Wert einer Klasse/Sorte macht daraus „eigene Werte“, E_cm bzw. E_s ändern sie nicht mehr auf „frei“
  (früher: Ecm/Es ändern = frei, also nichtlinear ohne Zug bzw. linear). „frei“ heißt jetzt „frei (linear)“.
  Datenformat unverändert (beton_nl/stahl_nl waren schon Kopien).
- GUI-Reste vom 10.12. (prüfen, ob noch offen): eigener Dialog „Bewehrung zuordnen“, Bewehrung ausblenden,
  Verteilung bei Elementteilung.

## 3. Federn, Nichtlinear, Dynamik

- Antwortspektrum (EC 8): siehe Abschnitt 3a.
- V3.9.4: Eigenfrequenzen mit K − K_G (Auswahl „Normalkraft (K − K_G)“ im Tab Dynamik: Lastfall, Kombination,
  Ende einer Bauphase; ein Zeitverlauf mit Ausgangszustand nimmt dessen N), nur Druck, Prüfung auf positive
  Definitheit (Cholesky) vor dem Eigenlöser; Zeitverlauf linear und FNA mit K_G konstant in K_L (P-Δ); nicht bei
  „statisch + Erdbeben“ (θ). Tests t61a–f, Handbuch 13.8 und Kap. 16. Entscheidungen des Nutzers 21.12.2026.
  V3.9.5: Kurzdoku-Abschnitt „Normalkraft in der Dynamik: K − K_G und P-Δ“ (deutsch), V3.9.6 auch
  englisch und französisch.
  N(t) im Zeitverlauf mitführen: fertig (V3.16.0, Zeitintegration Stufe 5). Offen: Übersetzung von 13.8.
- **Zeitintegration und Stoß** (`zeitintegration_entwurf.md`, Stufen 1–6, Tests t66–t70). **Stufe 1 fertig (V3.10.0):** Berechnungsart
  „dynamisch (Zeitintegration)“, Newmark und HHT-α linear am vollen System (`zv_direkt.ts`), Dateiversion 13, Rayleigh über zwei
  Frequenzen, Ausgabeschritt, Energiebilanz, Handbuch Kap. 22, Kurzdoku de/en/fr, t66. **Stufe 2 fertig (V3.11.0):**
  nichtlineare Federgelenke und Knotenfedern (Hysterese, Ausfall, M-N, Ausgangszustand nichtlinear), Schichtenstab nichtlinear
  abgewiesen, t67. **Stufe 3 fertig (V3.12.0):** Stoßkörper (Punktmasse mit Kontaktkennlinie, elastisch oder plastisch, ein
  Knoten), Dialog mit Vorlagen Kugel/Pkw/Lkw, Kontakttabelle, Diagramme, Abspielen, Handbuch 22.8, t68; Stoßkörper mit
  Bodenbeschleunigung wird abgewiesen. **Tutorial „Stoß“ fertig** (`doku/tutorial_stoss`, Kugel auf Balken, Pkw an Stütze).
  **Stufe 4 fertig (V3.13.0):** zentrale Differenzen mit konzentrierten Massen, Δt_cr, „Δt automatisch“, Handbuch 22.11, t69.
  **V3.14.0:** aufgebrachte Last als eigenes Diagramm der Zeitverlaufskurve, Auswahl „dargestellte Kraft“ im Dialog, t28k–o.
  Stufe 5 (P-Δ mit N(t), starre Lager mit Ausfall, t70): fertig (V3.16.0). Offen: Stufe 6 (Schichtenstab zyklisch).
- **Zeitverlauf, Kraftanregung mit Elementlasten: fertig (V3.14.1, t71).** Volleinspanngrößen und Verlauf im Feld mal f(t),
  Lasten direkt im Lager, modal und in der FNA dazu die statische Korrektur für den Lastanteil außerhalb der Eigenformen
  (Handbuch 16, Ergebnisse). Normalkraft aus Elementlasten und statischem Rest bei der M-N-Interaktion: fertig (V3.23.1, t98). Offen: die
  Trägheitskräfte der Stabmasse in diesem N.
- **Verformungsfiguren bei starrem Stabanfang: fertig (V3.14.2, t72).** Zeitverlauf, dynamische Eigenformen und
  Stabvorverformung begannen ohne `aL`; bei Knickfigur und Schiefstellung war nur der Maßpfeil versetzt. Die starren Enden
  selbst zeichnet d2beam im Zeitverlauf seit V3.14.3 (t73), bei der Stabvorverformung seit V3.14.8 (t79), bei Knickfigur,
  Schiefstellung und dynamischen Eigenformen, auch animiert, seit V3.14.9 (t80).
- **Statische Verformungen, starre Enden: fertig (V3.14.4, t74).** Am gedrehten Lager in die globalen Richtungen gedreht; bei
  Kombinationen nach Th. I. O. blieben sie in der Ausgangslage stehen, weil die Überlagerung nie lief (`el[…].elTyp` gibt es nicht).
- **Bodenpressung bei Kombinationen nach Th. I. O.: fertig (V3.14.5, t75).** War immer 0 (Zeichnung, Tabelle, PDF), weil die Abfrage
  `el[…].elTyp` nie zutraf. Dazu die Zeichnung bei „Materialeigenschaften nichtlinear“ (dort gibt es nur Kombinationen).
- **Bauzustände, starre Enden: fertig (V3.14.6, t76).** Die Lage beim Einbau fehlte am starren Ende und in den eingefügten
  Extremwertzeilen, der Zuwachs einer Phase wurde dort nicht abgezogen. Die Biegelinie eines neuen Stabes mit starrem Ende bekam die
  Knotendrehung vor dem Einbau mit (falsches w auch in der Tabelle), jetzt sitzt der Stab gerade zwischen den Knoten.
- **Th. II. O. mit Bauphasen oder Laststufen: fertig (V3.14.6, t76d, t77).** Brach mit „keine Konvergenz“ ab (nicht belegte Werte,
  Knickberechnung mit noch nicht eingebauten Knoten).
- **Th. II. O., Abtriebskraft an starren Enden: fertig (V3.14.7, t78).** Das Moment N·a·φ am Knoten fehlte in Steifigkeit, K_σ,
  Schiefstellung, K − K_G und in der Momentenlinie der starren Enden (Kragstütze 3 m + 1 m starr am Kopf: α_cr 74 % zu groß).
  Wie im Stab gilt die gemittelte Normalkraft, nur Druck.
- **Dynamik, System ohne Masse: fertig (V3.14.10, t81).** Meldung in Protokoll, Dialog, Ergebnis-Tab und PDF statt willkürlicher
  Eigenformen mit Frequenz ∞; modaler Zeitverlauf entfällt, Zeitintegration ohne modale Dämpfung (Stoß auf masselosen Träger) läuft
  weiter.
- **Sturm-Kontrolle für ARPACK (V3.14.14) und Vektoriteration (V3.14.15): fertig, t85, Dynamik und Knicklast.** ARPACK lieferte mit Status 0 falsche Ergebnisse: (1) drei- und
  mehrfache Eigenwerte: eine Kopie fehlt, dafür kommt der nächsthöhere; (2) Massenmatrix bzw. K_σ mit kleinem Rang und mehr als etwa die
  Hälfte verlangt: alle Werte 0 (α_cr = 0,00); (3) Punktmassen: Eigenwerte richtig, Eigenvektoren unbrauchbar. `eigen_kontrolle.ts` zählt die
  negativen Pivots von K − σM knapp unter und über dem größten Wert und prüft die Vektoren mit dem Rayleigh-Quotienten; bei Abweichung oder
  Status ≠ 0 rechnet GSL, mit Hinweis im Protokoll. Ohne Druckkraft ist α_cr = ∞. Die Vektoriteration war an Stabwerken immer richtig (424 von 424),
  nur fast gleiche Eigenwerte trennt sie nicht immer oder sie konvergiert nicht; auch dann rechnet jetzt GSL.
- **Aufwärmen der Eigenwertlöser: fertig (V3.14.16, t86).** Chrome rechnet die erste Eigenwertberechnung in der langsamen Vorstufe
  (Liftoff). `eigen_aufwaermen.ts` rechnet darum nach dem Laden im Leerlauf je Löser 60-mal ein System mit 30 Freiheitsgraden: zusammen
  55–75 ms in Stücken bis 9 ms, etwa 1 s nach dem Laden fertig. Erster Lauf, Rahmen mit 1170 Freiheitsgraden (vorher → jetzt): Dynamik mit
  10 Eigenwerten ARPACK 8,2–8,5 → 1,2 s, GSL 4,6 → 3,1 s, Vektoriteration 29 → 15 s; Knicklast ARPACK 9,2 → 2,3 s, GSL 6,1 → 5,1 s,
  Vektoriteration 5,9 → 4,1 s. Firefox auf demselben PC (erster Lauf
  ohne → mit): Dynamik ARPACK 10,2 → 1,2 s, GSL 4,7 → 3,2 s, Vektoriteration 54 → 13 s; Knicklast ARPACK 11,5 → 2,2 s, GSL 6,6 → 5,7 s,
  Vektoriteration 17 → 4,7 s. In Safari und auf Tablets nicht gemessen. Seit V3.14.17 steht die Rechenzeit des Lösers im Protokoll;
  Messmodelle in `vorlagen/eigenwerte_messung/`.
- **Starrkörperbewegungen kinematischer Systeme: fertig (V3.14.18, t87).** `kinematik.ts` bestimmt alle Lösungen von K·x = 0 (Cholesky mit
  Pivotsuche, Toleranz 1e-12, nur zur Erklärung, die Prüfung in gauss.ts/cholesky.ts ist unverändert), `kinematik_dialog.ts` zeigt sie
  animiert, Theorie-Handbuch Abschnitt 6.5. Aufruf: weniger als drei Festhaltungen, singuläres Gleichungssystem nach Th. I. und II. O., sonst nach der Rechnung (bis 1000
  Freiheitsgrade), falls der Löser wegen Rundungsfehlern nichts gemerkt hat. Nicht bei „Materialeigenschaften nichtlinear“ und
  Bauzuständen; Bewegung linearisiert.
- **Portkonflikt beim Testen:** `doku/tutorial_stoss/screenshots.sh` nimmt Port 9336, die Regression die Ports 9333–9335 (mit J=5 bis 9337). Nicht
  gleichzeitig laufen lassen.
- **Animation des Stoßkörpers und Diagrammachsen: fertig (V3.14.12, t83).** Körper und Tragwerk im selben Maßstab; der größte Abstand bis
  zum letzten Kontakt begrenzt ihn auf 0,3 slmax. Vorher fiel die Kugel im Maßstab 1, der Träger schwang rund hundertfach überhöht. Pfeile
  an den Achsen, Wege nach unten (w, Weg des Körpers) nach unten positiv. Nicht geändert: Kurven der Laststeigerung und des Kriechens.
- **Mehr Eigenformen verlangt als Freiheitsgrade mit Masse: fertig (V3.14.11, t82).** Hinweis, gerechnet werden nur die möglichen (Rang
  der Massenmatrix). Vorher Frequenzen ∞, NaN in den Tabellen, der modale Zeitverlauf komplett NaN; Vektoriteration und ARPACK brachen ab.
  ARPACK schafft nicht alle Eigenwerte eines Systems (lieferte 0 Hz ohne Fehlermeldung), dann rechnet GSL.
- **Stabvorverformung an starren Enden: fertig (V3.14.8, t79).** Die Parabel läuft über den elastischen Teil hinaus bis zum Knoten
  weiter (beim Strang genau die Ordinate des Strangs), das starre Ende verbindet beide Punkte gerade; Moment N·a·φ0 am Knoten.
  Dazu die starren Enden in der Zeichnung der Stabvorverformung und in der Gesamtverformung (dort fehlte auch die Schiefstellung).
  w0m beim Einzelstab gilt für die elastische Länge; Stich über die ganze Länge: Eingabe als Strang (Handbuch 11.4).
- FNA: starre Lager mit Ausfall im Zeitverlauf (volle Energiebilanz: fertig in V3.23.0).
- Weitere Hysteresemodelle (Pinching, kinematische Verfestigung), dissipierte Energie je Zyklus.
- Bogenlängensteuerung nur bei Bedarf.
- Kriechen: Kelvin- oder Dirichlet-Ketten statt voller Spannungsgeschichte.

## 3a. Antwortspektrum (EC 8)

**Stand der bauaufsichtlichen Einführung (31.12.2026, nur zur Kenntnis):** Die MVV TB 2026/1 (DIBt, 18.12.2026, A 1.2.9, S. 17) nennt
DIN EN 1998-1 mit NA:2023-11 statt DIN 4149:2005-04. Verbindlich wird das erst, wenn ein Land sie übernimmt; bis dahin gilt dort
DIN 4149 (Hessen laut HLNUG noch so). Eine Übernahme war nicht zu finden, die Länderübersicht des DIBt ist vom 26.06.2026.
Mittelwert nach Anhang NA.I, der ZDB hatte 2022 den Median (NA.J) gefordert. `SapR.csv` gibt es seit der Ausgabe 2021-07.
Entscheidung: d2beam hält sich aus der Normung heraus, in Tutorial und Handbuch kommt dazu nichts.

**Offen: Beispiel 4 „Schule in Darmstadt“ noch einmal überprüfen** (Tutorial Antwortspektrum, Wunsch des Nutzers vom 31.12.2026):
- S_aP,R beim GFZ für je eine Stelle im Westen und im Osten abfragen, sobald der Server wieder läuft (bisher auf beiden Seiten 0,9096 m/s²).
- Untergrund: West C-S, Ost A-R (Angabe des Nutzers und Karte NA.G.1). Erdbebenzone 1 nach DIN 4149 ist nur aus der Karte abgelesen.
- Grenze a_g·S = 0,5 m/s²: Nachweis nötig ab S_aP,R = 0,80 (West) bzw. 1,04 m/s² (Ost), das Ergebnis kann also kippen.
- Nutzlast: Kategorie A wie in Beispiel 1, eine wirkliche Schule hätte Kategorie C (ψ₂ = 0,6).
- Danach anpassen: `gen_beispiele.py`, `gen_spektren.py`, `screenshots.sh 4`, Text, Handbuch 21.3.

**Erledigt in V4.20.0 (1.1.2027): freies Spektrum „Vier Äste, eigene Werte“.** a_g ist der Bemessungswert (γ_I enthalten), der erste Ast
beginnt fest bei 2/3·a_g·S, kein vertikales Spektrum (auch das künstliche Beben damit nur in x). Die Länderwerte unten sind weiter
ungeprüft und stehen deshalb weder in der App noch in der Doku. Der Nutzer fand den Erdbebenteil sehr
deutschlandlastig und fragte nach Österreich und der Schweiz. Statt weiterer Ländernormen gibt es diesen Eintrag mit a_g, S, T_B, T_C, T_D,
q, β und änderbarem Faktor β₀ (2,5; Italien gibt ihn meines Wissens je Ort als F₀ an).
- Schweiz, SIA 261:2020 (aus Sekundärquellen, Normtext lag nicht vor): a_gd 0,6/0,8/1,0/1,3/1,6 m/s² (Z1a, Z1b, Z2, Z3a, Z3b), γ_f 1,0/1,2/1,5,
  S = 1,00/1,20/1,45/1,70/1,70 (A bis E), 1. Ast mit 0,67, Untergrenze 0,1·γ_f·a_gd, vertikal Faktor 0,7 (ESTI-Richtlinie 248, InfoGraph).
- Österreich, ÖNORM B 1998-1:2017: geht mit „EN 1998-1 (empfohlene Werte)“, Typ 1. Stand 1.1.2027, der Normtext selbst lag nicht vor.
  Die Arbeit von Sonnek (Kap. 5 gibt die Norm wieder) gilt als zuverlässig (Nutzer, 1.1.2027). Hinweis im Handbuch 21.3, keiner in der App.
  - Typ 1 ist allein zulässig (Sonnek, Kap. 5.1). S, T_B, T_C, T_D für A bis E wie in `en1998_1.ts` (ziegel.at), ebenso S_d(T) mit
    2/3, 2,5/q und der Untergrenze, λ und **β = 0,20** (ziegel.at), S_e(T) (Sonnek).
  - **γ_I = 0,8 / 1,0 / 1,2 / 1,4** für Kat. I bis IV, unabhängig von der Zone (ziegel.at, Tab. 6-24 nach ÖNORM B 1998-1, ohne Jahr; ebenso Google).
    Die nach Zonengruppen gestaffelte Tabelle mit 1,1 (Anastasov, Tab. 2.2) ist nur für die Ausgabe **2006** belegt und vermutlich überholt;
    ChatGPT nennt sie für 2017.
  - a_gR im Ortsverzeichnis, in m/s² (ziegel.at): Wien 0,70 bis 0,80 (nordöstlich bzw. südwestlich der Donau, Sonnek), St. Pölten 0,62,
    Eisenstadt 0,82, Linz und Salzburg 0,31, Graz 0,47, Klagenfurt 0,59, Innsbruck 1,09, Bregenz 0,48, Größtwert Nassfeld 1,34.
  - Vertikalkomponente: nach Kap. 6.2.8 grundsätzlich nicht relevant, außer wenn tragende Bauteile nicht vom Fundament bis zum Dach
    durchlaufen (Sonnek, Kap. 5.1); a_vg/a_g (d2beam: 0,90 bei Typ 1) zählt nur dann und ist nicht belegt.
  - ν = 0,5 (Kat. I, II) und 0,4 (Kat. III, IV), α wie in der EN: nur Google, passt zur Vorgabe von d2beam (ν leer, aus γ_I abgeleitet).
  - Fundstellen (am 1.1.2027 nachgelesen): ziegel.at/ziegeltechnik/mauerwerk/bemessung/einwirkungen (Tabellen nur als Bilder); Diplomarbeiten
    der TU Wien: R. Anastasov, Erdbebenertüchtigung von Gründerzeitbauwerken, 2019, repositum.tuwien.at/handle/20.500.12708/10468;
    R. Sonnek, Nachbemessungstafeln für gemauerte gründerzeitliche …, 2022, repositum.tuwien.at/handle/20.500.12708/20055.
- **Erledigt in V4.21.0 (Wunsch des Nutzers): Dialog „Eigene Normen“,** damit man die Werte seiner Norm nicht bei jedem Projekt eintippt.
  Mehrere Normen mit Baugrundklassen (S, T_B, T_C, T_D), β₀, Beginn des ersten Astes, β. Ablage im localStorage (`d2beam_eigene_normen`), als
  JSON sichern und einlesen; unbekannte Felder bleiben erhalten. Im Projekt: Klasse, a_gR, γ_I, q und eine Kopie der Norm
  (`antwortspektrum.norm`, `zeitverlauf.beben.norm`), spätere Änderungen der Liste ändern das Projekt nicht. Nur waagerecht.
  Der Löschen-Knopf leert weiter alles, fragt aber vorher, wenn eigene Normen da sind.
- Ersatzkraftverfahren (λ, Grenze T_1), θ und Stockwerksverschiebung bleiben nach EN 1998-1, für die Schweiz ungeprüft: Hinweis im Dialog.
- Frei verfügbar: Italien NTC 2018, Frankreich Erlass 22.10.2010, Spanien NCSE-02.

Entwurf: `antwortspektrum_entwurf.md`, Handbuch Kap. 21. Erledigt (V3.6.7–V3.7.7): Spektren DIN 4149:2005,
DIN EN 1998-1/NA:2011-01, DIN EN 1998-1/NA:2023-11 (S_aP,R, 475/975/2 475 Jahre, geologische Klasse unbekannt),
EN 1998-1 empfohlen, Wertetabelle frei und aus der GFZ-Abfrage (Text/CSV, JSON einfügen); Ersatzkraftverfahren in x
nach EN 4.3.3.2 und Anhang NA.D (Gl. NA.D.1/NA.D.3, T_1 = 2√u, Torsion +15 %) mit Lastfall „E Ersatzkraft x“;
multimodal in x mit SRSS/CQC, Grundzustand ± E; Berechnungsart „statisch + Erdbeben“ (Eigenwerte linear → Lastfall E
→ Statik wie eingestellt → Ausgabe, bei geänderten Ersatzkräften zweiter Durchlauf). Tests t54a–n.

Offen und erledigt (chronologisch):
- V3.7.23: Grundzustand bei Th. II. O. bzw. nichtlinear: Kombination bzw. Ende einer Bauphase aus der Kette
  (grundzustand_kette), E linear Th. I. O., Hinweis „Näherung, P-Δ über θ“; Lastfall geht dann nicht (Hinweis).
  Tests t54n (Hinweis), t54o (Th. II. O., M_Fuß stat 42,381), t54p (nichtlinear, 40,0).
- V3.7.13: Verschiebungen d_s = q_d · d_e und Stockwerksverschiebung (EN 4.3.4, 4.4.3.2) für Ersatzkraft (d_e = K⁻¹F)
  und multimodal (d_r je Eigenform, dann überlagert); Eingabe q_d, ν, α, Geschossebenen im Dialog (stockwerk.ts),
  Tests t56a/b. V3.7.14: ν leer = nach Norm (NA:2023-11 0,4 und Nachweis entfällt für Kategorie I–III, NA:2011 ohne
  Wert, DIN 4149 ohne Begrenzung; Normtexte in vorlagen/), Test t56c. V3.7.15: θ = P_tot d_r/(V_tot h) je Geschoss
  (EN 4.4.2.2, DIN 4149 Gl. 39; NA ohne NDP, NA.D.8(1): mit NA.D nicht nötig), P_tot aus Massen·g, V_tot je
  Eigenform überlagert. V3.7.16: Faktor 1/(1 − θ_max) bei 0,1 < θ ≤ 0,2 auf Lastfall E bzw. alle E des multimodalen
  Verfahrens, abschaltbar, Tests t56d/e. V3.7.17: d_s ≤ Wert aus dem elastischen Spektrum (je Eigenform S_e/S_d,
  abschaltbar) und q_d = 1 + (q − 1) T_C/T_1 nach Anhang B (einschaltbar, dann Grenze 3-fach, B.11), Tests t56f–h.
- V3.7.18: Vertikalkomponente im multimodalen Verfahren (S_d nach EN 3.2.2.5(5) mit q_v, Parameter je Norm) und
  Kombination der Richtungen (Gl. 4.20–4.22 oder SRSS), Tests t57a–c. V3.18.0: auch beim
  Ersatzkraftverfahren (t93); Teilmodell nach 4.3.3.5.2(2) gibt man als eigenes System ein, keine eigene Funktion.
- Pushover nach N2 (EN Anhang B, NCI im NA).
- Exzentrizitäten NA.D.4(2)/(3) sind räumlich, für 2D eher nicht.
- Optional: Hinweis nach NA:2023-11, NDP 3.2.1(5)P, Anmerkungen 3/4 (S_aP,R < 0,6 bzw. < 0,84 m/s²: immer sehr
  geringe Seismizität).
- Bauablauf (Beispiel t55a, V3.7.8, 15.12.2026): ±E über Ersatzkraft-Lastfall E in K1/K2 ab Ende einer Bauphase
  und Umhüllende funktioniert. Behoben: Gelenke mit Bauphase waren in den Eigenwerten zu weich (Feder 10⁶ statt
  10⁶ · 4EI/L, T_1 0,7 % zu groß); Feldmomente im nichtlinearen Pfad bei Th. I. O. mit −N·w der Elementlasten.
  V3.7.9: Eigenwerte, Ersatzkräfte und multimodales Verfahren am System am Ende des Bauablaufs
  (erdbeben_endsystem_setzen/zurueck in rechnen.ts: zv_endsystem vor der Statik, Nummerierung danach zurück,
  Eigenformen auf die volle Nummerierung erweitert), Tests t55b–d (Verband ausgebaut, Lager entfernt, Lager gesetzt).
  V3.7.10: Grundzustand ± E mit Bauablauf: Kombination oder neu „Bauablauf, Ende der Bauphase“, Ergebnis der Kette
  direkt (grundzustand_kette in rechnen.ts, lf_index = k − 1); Lastfall geht mit Bauablauf nicht (Hinweis). Nur bei
  Th. I. O. ohne „nichtlinear“ (bauphasen_erzwungen). Tests t55a–c.
  V3.7.11: Kombinationen mit Ausgangszustand „Ende von Bk“ sperren in der Tabelle die Lastfälle von B1 … Bk
  (Anzeige der Bauphase, alte Faktoren rot mit Warnung; dr-tabelle set_sperre/set_warnung).
  V3.7.12: Grafik der Eigenformen ohne Linie an Stäben, die im Bauablauf ausgebaut sind (dyn_el_aus), Test t55b.
- V3.7.23: Bedienfeld zeigt „Bewegung absolut“ und „max/min-Linien“ (Klasse nur_zv) nur bei „dynamisch“.
- V3.7.23: Kurzdoku-Abschnitt „Antwortspektrum“ und Tutorial Antwortspektrum (doku/tutorial_antwortspektrum,
  build.sh nach public/, Beispiele per beispiele/gen_beispiele.py, Bilder per screenshots.sh).
  Grafik-Screenshots mit Skalierung 2,5 und 700 px breitem Ausschnitt um die Stütze (Funktion grafik in
  screenshots.mjs). Kosmetisch offen: die Auswahl „Eigenform 1“ steht noch oben im Bild.
- Offen: Handbuch-Kap. 21, Kurzdoku-Abschnitt und Tutorial übersetzen.
- GFZ-Abruf direkt aus der App nur über Proxy bzw. mitgelieferte Daten, beides nur mit Zustimmung des GFZ.

## 4. Schubbettung

- V3.7.42: „Selektierte Stäbe editieren“ → „nur Bettung (k₀, k₁)“ setzt k₀ und k₁ für alle selektierten Stäbe.
- V3.7.43/44: k₀ statt k_b in Dialog, Tab Tabellen, PDF und Handbuch 10.9; Bedienfeld „Bodenpressung“ im Tab
  Ergebnisse (gab es nur noch ohne Schalter): Fläche über alle Teilungspunkte, Wert je Eingabestab, Maus.
- V3.7.45: Dialog Stab-Eigenschaften, aufklappbar „k₀, k₁ aus Bodenkennwerten“ (E oder Eₛ, ν, γ, b, H nach
  Handbuch 10.6, linear bzw. Vlasov), Knopf „Werte übernehmen“. Handbuch-Tabelle 10.6: k₀(γ = 1) = 2,41 statt 2,42.
- V3.7.46: Bodenkennwerte als Tabelle ausgerichtet, Kasten in den Tabellenfarben (Tab ꔷꔷꔷ).
- V3.7.47: Begrüßungsdialog „Willkommen bei d2beam“ (klein), auch en/fr/es/it.
- V3.7.48: d2beam klein auch in index.html (apple-mobile-web-app-title, alternateName) und about.html.
- V3.7.49: Manifest-Name „d2beam GUI“ (vite.config.mts).
- V3.7.50: Kurzdoku Abschnitt „Bettung, Schubbettung und Bodenpressung“ (deutsch); Protokoll Schubbettung k0 statt kb.
- V3.7.51: Abschnitt Bettung auch in der englischen und französischen Kurzdoku.

- Idee: Schalter „Bodenstab“ (EI = EA = 0 intern, Schnittgrößen ausblenden).

## 5. Bekannte Schwachstellen (notiert, nicht behoben)

- Fast kinematische Systeme: Hinweis seit V3.15.6 (t90), wenn ein Knoten sich um mehr als 1/10 der Systemgröße verschiebt
  (`verschiebungen_pruefen` in rechnen.ts), seit V3.23.1 auch bei nichtlinearem Material, Bauzuständen und Zeitverlauf, bei
  Eigenwerten über g/ω₁² > Systemgröße (t100). Er hängt von der Last ab (kleine Last: kein Hinweis), bei Laststeigerung und
  Wegsteuerung entfällt er. Die Grenze bei Eigenwerten hat Claude gewählt.

## 6. Dokumentation und Übersetzung

- Theorie-Handbuch (189 Seiten, Kap. 1–23) übersetzen (en/es/fr/it) und auf fea-apps verlinken.
- Tutorial „Erste Schritte“: Englisch fertig (V4.19.6), fr/es/it offen. Ändert sich die deutsche Fassung (z. B. nach der Erprobung),
  `first_steps_english.md` gleich mit ändern.
- Tutorials Bauzustände, Antwortspektrum und Vorspannung übersetzen.
- Kurzdokus en, fr, it, es: seit V4.2.0 mit allen Abschnitten der deutschen, dazu ein Abschnitt zum Kinematik-Dialog. Neue Abschnitte in der
  deutschen Kurzdoku gleich mit übersetzen. Von Muttersprachlern noch nicht gelesen.

## 7. Langfristige Ausbauziele

- Weitere Elemente mit höherwertigen Ansätzen (innere Knoten).
- Erdbebennachweis nach EC 8 weiter ausbauen (Nachweise, Duktilität, Kapazitätsbemessung).

## 8. Code-Struktur (Refaktorierung V3.7.52–V3.9.15)

Regeln für Stil, Prüfungen und Modulaufbau stehen in `CLAUDE.md` im Projektordner (seit V3.8.12).

- Erledigt: Zustand aus rechnen.ts in `rechnen_typen/_zustand/_optionen/_system/_ergebnisse.ts` (V3.8.0–V3.8.4),
  aus cad.ts in `cad_zustand.ts` (V3.8.6); Weiterleitungen `cad_aufrufe.ts` (V3.8.7); `cad_modus.ts` und
  `cad_hilfe.ts` (V3.8.8); `cad_draw_pfeile.ts` (V3.8.10); `cad_lastfaelle.ts` (V3.8.11); Rückrufe per Hook statt
  Wechselimport; Hooks im klassischen Stil (V3.8.12). Ergebnis: keine direkten Wechselimporte mehr, das
  Laufzeit-Zyklenknäuel schrumpfte von 46 auf 24 Module.
- V3.9.0: rund 1200 Zeilen auskommentierter alter Code in rechnen.ts gelöscht (6778 → 5588 Zeilen), erklärende
  Kommentare bleiben. Skript `vorlagen/abhaengigkeiten/skripte/kommentare_loeschen.py` (nur lokal; Ergebnis immer
  von Hand durchsehen).
- Offen: der 24er-Kern der Oberfläche (index, haupt, haupt_2, haupt3, dr-haupt, dateien, cad, cad_buttons,
  cad_select, rechnen, mypdf, Drawer/Dialoge) hängt über Event-Handler gegenseitig zusammen; nur mit größerem Umbau
  zu lösen, vorerst nicht geplant.
- V3.9.11: auskommentierter Code in allen TypeScript-Dateien unter `src/` gelöscht (rund 3900 Zeilen, ohne
  `src/generated`), zoomtest.ts war ganz auskommentiert und ist weg. V3.9.12: auskommentierte Elemente in den
  HTML-Templates gelöscht (alte Anwenden-Knöpfe, Info-Knöpfe, artboard, id_neigv u. a.). Erklärende Kommentare und
  Trennlinien bleiben.
- V3.9.13: nicht mehr benutzte Funktionen und Methoden gelöscht (rund 540 Zeilen in 25 Dateien), dazu die ungenutzten
  Module `dr-dialog_edit_selected_lastfall.ts` und `saveFile.ts` und die dadurch überflüssigen Importe. Gefunden mit
  dem TypeScript-Language-Service (findReferences), danach jeder Name per grep in `src/`, `scripts/` und
  `doku/tutorial_*/` gegengeprüft, weil Aufrufe über `any` (z. B. `aktualisieren?.()`, Element-Methoden in
  rechnen.ts/grafik.ts) und aus runner.mjs für TypeScript unsichtbar sind.
- V3.9.14: ungenutzte Importe entfernt (rund 80 Import-Anweisungen; esbuild ließ sie ohnehin weg, am Bundle ändert
  sich nichts), ganz ungenutzte Exporte gelöscht (z. B. `picked_element`, `unit_stress_factor`, unbenutzte
  `set_…`-Setter in rechnen_system/rechnen_ergebnisse, die Weiterleitungen `redraw_knotenlast/_knotenmasse/_lager`
  in cad_aufrufe.ts samt Gegenstück in cad.ts, `TFVector`, `nj_antwort`) und bei rund 210 Deklarationen, die nur in
  der eigenen Datei benutzt werden, das `export` entfernt. Exportiert bleibt, was `scripts/` oder `doku/` nutzen
  (runner.mjs, Nachrechnung), z. B. `sd_gewaehlt`, `zv_zustand_werte`, `kurve_steigung`. Skripte (TypeScript-5-API,
  nur im Scratchpad): Exporte nach „unbenutzt“/„nur lokal“ einteilen, Importe per noUnusedLocals-Diagnose kürzen.
- V3.9.15: ungenutzte lokale Variablen entfernt (rund 260 Zeilen in 23 Dateien), auch solche, die nur geschrieben
  und nie gelesen werden (z. B. `berechnung_erforderlich`, `hide_drawer` samt Setter, `input_active`, `nFingers`,
  die Hilfspunkte in `drawBemassung_band`). Werkzeug: TypeScript-Codefix „unusedIdentifier_delete“ für die reinen
  Deklarationen, eigenes Skript für Zuweisungen, jeweils bis nichts mehr übrig war. `tsc --noUnusedLocals
  --noUnusedParameters` meldet jetzt nichts mehr. Ungenutzte Parameter gab es nicht: `noUnusedParameters` ist an;
  die Parameter mit `_` und die mit `@ts-ignore` in den Basisklassen bleiben, sie halten die Signatur für
  überschreibende Methoden und Rückrufe.
- V3.18.2: linkedlist.ts und TFArray.ts geprüft, beide rechnen richtig; sie bleiben mit allen Methoden (Nutzer 26.12.2026,
  TFArray dient der Übernahme von altem Fortran-Code). TFArray belegt neue Felder mit 0 vor. Getter/Setter `P` in
  CCAD_element.ts und das nie gelesene Feld `eigenform_container_node` in rechnen.ts entfernt.
- Hinweis: dr-tabelle.ts wird nur im eigenen Projekt `dr-tabelle`
  geändert. Seit V3.9.16 ist `noUnusedLocals` in tsconfig.json an, `tsc` meldet neue ungenutzte Importe und Variablen.
- Hinweis: V3.9.11 und V3.9.12 zeigten im Footer noch v3.9.10, ab V3.9.13 stimmt er wieder.
- Werkzeuge (nur lokal): dependency-cruiser mit typescript@5 im Scratchpad, Skripte und Graphen in
  `vorlagen/abhaengigkeiten/`.

## Erledigt (zur Einordnung)

- Lasten auf ausgefallenen Fachwerkstäben bei nichtlinearer Rechnung: schon seit 0552d7b (5.12.2026) umgesetzt
  (`lasten_ausgefallen` in truss.ts, Test t25); der Eintrag unter Schwachstellen war veraltet, Handbuch 14.3
  angepasst (21.12.2026).
- V3.9.3: vorgegebene Knotenverformung am Ende eines Stabs, dessen Gelenk in einer Bauphase geschlossen wird, geht
  in s_ref ein (b^T d0 mit den Faktoren bis zur vorigen Bauphase), Test t30j, Handbuch 17.4.
- Code-Struktur: keine Wechselimporte mehr, Zustandsmodule, Hooks, auskommentierter Code überall entfernt,
  ungenutzte Funktionen, Exporte, Importe und lokale Variablen gelöscht (V3.7.52–V3.9.15, siehe Abschnitt 8).
- Oberfläche (21.12.2026): Tab System auf breiten Bildschirmen mit zentrierter Werkzeugleiste, Auswahlboxen rechts
  daneben, abgerundete Ecken (V3.9.7); Dialoge Stab-Eigenschaften und „ausgewählte Stäbe bearbeiten“ gestrafft:
  starre Enden, Stabbettung je in einer Zeile, Gelenke in zwei Spalten a/e, Bewehrungshinweis in Dialogbreite
  (V3.9.8–3.9.10).

- Stufe 7 Lastfall-Kategorien und Massen aus Lasten (V3.6.0–V3.6.6).
- Antwortspektrum EC 8 und Berechnungsart „statisch + Erdbeben“ (V3.6.7–V3.7.7), Beispiel mit Bauablauf und ±E (V3.7.8), Eigenwerte am Endsystem des Bauablaufs (V3.7.9), Grundzustand ± E mit Bauablauf (V3.7.10), Verschiebungen, θ, EN 4.3.4, Vertikale (V3.7.13–3.7.18), Grundzustand Th. II. O./nichtlinear, Kurzdoku, Tutorial (V3.7.23).
- Spannglied ohne Verbund linear, nichtlinear und nach Th. II. O. (P3a–c), Tutorial Vorspannung Beispiel 4, Grenzen
  für σ_p nach EN 1992-1-1, PDF-Tabelle „Schichtspannungen“ ohne Überlappung (V3.9.17–V3.9.22, 22.12.2026).
- Schichtenstab nichtlinear robuster, Verlaufsdialog, Laststufen abspielen, Beton ohne Zuggurt, eigene Materialwerte
  (V3.7.24–3.7.33); Strang für Stabvorverformung (V3.7.34); Vorspannung P1 mit Tabelle, Grafik und Tutorial
  (V3.7.35–3.7.39).

- Stufe 6d Umhüllende (Commits e5842a0 bis 79e50f9).
- Eigenform-Animation in Echtzeit mit Bewegungsunschärfe, Hüllkurve und verschiebbarem Tempo-Regler (V3.5.5–V3.5.7).
