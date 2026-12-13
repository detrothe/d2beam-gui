# d2beam-gui: offene und geplante Punkte

Stand 13. Dezember 2026, V3.6.2. Zusammengestellt aus den Entwürfen `federgelenke_entwurf.md` und
`schichtenstab_entwurf.md` sowie den Arbeitsnotizen. Vor dem Beginn eines Punkts mit `git log` prüfen, ob er
inzwischen erledigt ist.

**Arbeitsweise:** Wir entwickeln auf dem Branch `federgelenke` weiter. main wird nur auf Wunsch per Fast-Forward
nachgezogen, dann werden beide nach `d2beam-gui` gepusht. Nach Änderungen `npm run build`, dann das ganze `dist/`
auf d2beam-gui.statikverstehen.de und d2beam.fea-apps.de hochladen.

## 1. Stufe 7: Lastfall-Kategorien nach EC 0 (begonnen)

Entwurf: `federgelenke_entwurf.md`, Abschnitt „Lastfall-Kategorien, ψ-Werte und Massen“.

- Schritt 1 erledigt (V3.6.0, 13.12.2026): Spalten Kategorie, ψ0/ψ1/ψ2 (aus der Kategorie vorbelegt), Gruppe,
  „liefert Masse“ in der Lastfalltabelle, `lastfall_kategorien.ts`, Dateiversion 11, PDF-Tabelle „Lastfälle“,
  App-Test t50a/b. Die Werte werden noch nirgends ausgewertet (Hinweis unter der Tabelle).
- Schritt 2 erledigt (V3.6.1, 13.12.2026): Massen aus Lasten nach EC 8, m = (ΣG + Σφ·ψ2·Q)/g (`lastmassen.ts`,
  Spalte φ, Knotenmassen aus Knoten-/Einzellasten, Massenbelegung `mue_last` aus Streckenlasten), Ausgabe in
  Protokoll und PDF, Theorie-Handbuch 13.5, App-Test t51a–c. ψ-Vorbelegung wählbar: DIN EN 1990/NA (nur
  Deutschland) oder EN 1990 empfohlen (`psi_norm`). Offen: Faktoren des Bauablaufs bei den Massen (Frischbeton
  mit −1), Nationale Anhänge anderer Länder als Vorbelegung.
- Schritt 3 erledigt (V3.6.2, 13.12.2026): Knopf „Faktoren nach EC 0 …“ unter der Kombinationstabelle
  (`dr-dialog-ec0.ts`, `ec0_faktoren.ts`): 6.10, 6.11, 6.12, charakteristisch, häufig, quasi-ständig, Leiteinwirkung,
  beteiligte veränderliche Lastfälle (je Gruppe einer), neue oder vorhandene Kombination. Faktor auf den Bauablauf
  getrennt für veränderliche Lastfälle (`faktor_bau_q`), Lastfälle aus dem Bauablauf nicht doppelt. Handbuch Kap. 17
  und 19.5, App-Test t52a. Offen: Setzungen mit eigenem γ (heute wie veränderliche), γ_G günstig je Lastfall,
  andere Nationale Anhänge.
- Schritt 4 erledigt (V3.6.3, 13.12.2026): im Dialog „Faktoren nach EC 0“ Wahl „alle Kombinationen und
  Umhüllende“ (`ec0_varianten`): jede Leiteinwirkung, Gruppen schließen sich aus, begleitende einzeln an/aus,
  6.10 zusätzlich mit γ_G = 1,0, Ausgangszustand Bauablauf; neue Kombinationen angehängt, dazu eine Zeile
  „Umhüllende“. Höchstens 500. Handbuch 19.5, App-Test t53a. Offen: früher erzeugte Kombinationen beim erneuten
  Erzeugen ersetzen statt anhängen, γ_G günstig je Lastfall, Setzungen mit eigenem γ.
- Spalte Einwirkung (V3.6.4, 14.12.2026): Lastfälle mit demselben Namen sind eine Einwirkung (feldweise
  Nutzlast): einzeln an/aus, Leiteinwirkung für alle ihre Lastfälle, kein ψ0 zwischen den Feldern. Vorher bekam
  das Nachbarfeld γ_Q·ψ0 (unsichere Seite). In der Datei als 9. Eintrag der loadcases-Zeile (keine neue
  Dateiversion), PDF-Spalte, t53a korrigiert (22 Kombinationen, max B = 241,875 kN).
- Vorher die ψ- und φ-Werte gegen DIN EN 1990/NA und EN 1998-1/NA prüfen.

## 2. Schichtenstab: offene Punkte

Entwurf: `schichtenstab_entwurf.md`.

- Th. II. O. Art B (von Kármán) auch bei linearem Material wählbar machen.
- Vorspannung und Spannschloss beim Schichtenstab (werden zurzeit abgewiesen).
- Gedächtnis für Druckversagen und Stahlplastizität (heute nur Rissgedächtnis).
- Bauphasen, Kriechen und Schwinden beim Schichtenstab: neu durchdenken, nicht aus Fortran übernehmen.
- Schub: S2 Schubfeder, S3 MCFT-Schichten. S1, Hauptspannungen als Nachlauf, ist fertig.
- Verbund/Schlupf V2 (Schlupf am Stabende als Federgelenk).
- Verankerung als Spannungsgrenze σs ≤ 4·f_bd·a/Ø, mit Schalter „verankert (Haken)“.
- Rissbreiten gegen EC2 7.3.4 vergleichen.
- Snap-back am Erstriss mit Wegsteuerung: braucht Bogenlänge oder eine örtliche Kontrollgröße.
- GUI-Reste vom 10.12. (prüfen, ob noch offen): eigener Dialog „Bewehrung zuordnen“, Bewehrung ausblenden,
  Verteilung bei Elementteilung.

## 3. Federn, Nichtlinear, Dynamik

- Antwortspektrum (EC 8): Grundzustand Bk plus ±E aus modaler Überlagerung am System von Bk.
- Einfluss der Normalkraft auf die Eigenfrequenzen: Eigenwertproblem mit K − K_G aus einer wählbaren Kombination
  (Theorie-Handbuch Kap. 13, Abschnitt „Beteiligungsfaktoren und Erweiterungen“).
- FNA: P-Δ, starre Lager mit Ausfall im Zeitverlauf, volle Energiebilanz.
- Weitere Hysteresemodelle (Pinching, kinematische Verfestigung), dissipierte Energie je Zyklus.
- Bogenlängensteuerung nur bei Bedarf.
- Kriechen: Kelvin- oder Dirichlet-Ketten statt voller Spannungsgeschichte.

## 4. Schubbettung

- Idee: Schalter „Bodenstab“ (EI = EA = 0 intern, Schnittgrößen ausblenden).

## 5. Bekannte Schwachstellen (notiert, nicht behoben)

- Lasten auf ausgefallenen Stäben fehlen bei nichtlinearer Rechnung (rechnen.ts, ca. Zeile 4286).
- Bauzustände: Eine vorgegebene Knotenverformung am Ende eines Stabs, dessen Gelenk geschlossen wird, geht nicht in
  s_ref ein.

## 6. Dokumentation und Übersetzung

- Theorie-Handbuch (101 Seiten, Kap. 1–20) übersetzen (en/es/fr/it) und auf fea-apps verlinken.
- Tutorial Bauzustände übersetzen.
- Kurzdokumentation ergänzen: Eigenform-Animation mit Tempo-Regler und Hüllkurve, Schichtenstab, Schubbettung,
  Extremwerte (prüfen, was schon drinsteht).

## 7. Langfristige Ausbauziele

- Weitere Elemente mit höherwertigen Ansätzen (innere Knoten).
- Erdbebennachweis nach EC 8 (baut auf Stufe 7 und dem Antwortspektrum auf).

## Erledigt (zur Einordnung)

- Stufe 6d Umhüllende (Commits e5842a0 bis 79e50f9).
- Eigenform-Animation in Echtzeit mit Bewegungsunschärfe, Hüllkurve und verschiebbarem Tempo-Regler (V3.5.5–V3.5.7).
