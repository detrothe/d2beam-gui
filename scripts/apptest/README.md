# App-Test d2beam-gui

Rechnet Testmodelle in der echten App (vite + Chrome headless) und vergleicht die Ergebnisse mit
Sollwerten aus Handrechnungen bzw. exakten Lösungen (siehe Theorie-Handbuch, `doku/theorie/`).

```bash
python3 scripts/apptest/modelle.py          # Modelle nach scripts/apptest/modelle/ schreiben
scripts/apptest/lauf.sh neu                 # alle Modelle rechnen -> scripts/apptest/ergebnisse/neu/
scripts/apptest/lauf.sh neu 't3*'           # nur einzelne Modelle
python3 scripts/apptest/pruefen.py neu      # Soll/Ist-Vergleich
```

- `lauf.sh` braucht `google-chrome`, Node ≥ 22 und freie Ports 5199 (vite) und 9333 (Chrome).
  In der Claude-Code-Sandbox nur ohne Sandbox lauffähig (Chrome braucht Sockets).
- Die Modelle werden per simuliertem Drag & Drop geladen; das automatische Speichern der Eingabe im
  localStorage wird im Testbrowser abgeschaltet.
- Vorher/Nachher-Vergleich: alte Version einer Datei einspielen
  (`git show <commit>:src/pages/timoshenko_beam.ts > src/pages/timoshenko_beam.ts`),
  `lauf.sh alt`, danach `git checkout src/pages/timoshenko_beam.ts`.

| Modell | prüft |
|---|---|
| t1 | Längsverschiebung bei trapezförmiger Längslast |
| t2 | Lastart 4 (x-Projektion) mit starrem Ende |
| t3 | Th. II. O. mit Kombinationsfaktor: N und β entlang des Stabes |
| t4, t5 | vorgegebene Knotenverdrehung mit starrem Ende bzw. Momentengelenk |
| t6–t8 | Th. II. O. mit Stabvorverformung und Elementteilung |
| t9 | Knickeigenwerte mit GSL- und ARPACK-Löser |
| t10 | Eigenfrequenzen ohne/mit Drehträgheit |
| t11 | nichtlineare Berechnung: Fachwerk mit Diagonalen „nur Zug“ |
| t12 | Rahmen mit Th. II. O., Schiefstellung aus 1. Eigenform, vorgegebene Verschiebung an einem freien Knoten (nur LF 2): Knotentabelle, Stabendgrößen, Lagerkräfte, erforderliche Knotenkraft, α_cr (Vorgabe auch in der Knickeigenform festgehalten) |
| t12b, t12c | wie t12 mit den Eigenwertlösern GSL bzw. Simultane Vektoriteration (t12: ARPACK) |
| t13 | Extremwerte Th. I. O.: Feldmoment als eingefügte Zeile (Lastfall, Kombination), Extremwert am Zwischenknoten unter einer Einzellast |
| t14 | Extremwerte Th. II. O.: max M bei Dreieckslast und Druckkraft gegen die exakte Lösung |
| t15 | Extremwerte bei Bettung: unendlich langer Balken mit Einzellast (max M unter der Last, min M daneben) |
| t16 | geneigter Rahmen Th. II. O. mit Stabvorverformung (Anfang, Stich, Ende) auf einem geteilten Stab; keine falschen Extremwert-Marken an Zwischenknoten durch die Iterationsrestfehler; Sollwerte aus `nachrechnung/t16_nachrechnung.py` |
| t17 | Federgelenke (Stufe 1, linear): a) Kragarm mit Drehfeder an der Einspannung, b) schräger Stab mit starrem Ende, Querkraftfeder am Anfang und Normalkraftfeder am Ende, vorgegebene Verdrehung, Lastfälle und Kombination; Sollwerte aus `nachrechnung/t17_nachrechnung.py` |
| t18 | Federgelenke mit Th. II. O., Knicken und Dynamik: a) Kragstütze mit Drehfeder am Fuß (Th. II. O. und Knickeigenwert, geschlossene Lösung), b) Stütze mit Querkraftfeder am Fuß (Vergleich mit Zwilling), c) Eigenfrequenzen Kragarm mit Drehfeder; jeweils Zwilling `_lager` mit Lagerfeder statt Federgelenk; Sollwerte aus `nachrechnung/t18_nachrechnung.py` |
| t19 | Fließgelenke (Stufe 2): beidseitig eingespannter Träger mit elastisch-plastischen Drehfedern, unsymmetrische Fließgrenzen (+25/−20 kNm), Last nach unten und oben; b) dasselbe Modell linear gerechnet (Hinweis, Rechnung mit c); Sollwerte aus `nachrechnung/t19_nachrechnung.py` |
| t20 | M-N-Interaktion (Stufe 2a): Träger links eingespannt mit elastisch-plastischer Drehfeder, rechts verschieblich gelenkig, Gleichlast und Längskraft; a) I-Querschnitt mit N_pl,Zug ≠ N_pl,Druck (Druck, Zug, kleine Normalkraft elastisch), b) Rechteckquerschnitt; Sollwerte aus `nachrechnung/t20_nachrechnung.py` |
| t21 | Polygon-Kennlinien (Stufe 3): a) Kragarm mit Drehfeder mit Spiel (statisch bestimmt, Umkehrung des Polygons), b) eingespannter Träger, Lösung auf dem zweiten Ast, c) Versagen nach dem letzten Punkt, d) Normalkraftfeder nur auf Zug, e) M-N-Interaktion als Polygon η(N); Sollwerte aus `nachrechnung/t21_nachrechnung.py` |
| t22 | Knotenfedern nichtlinear (Stufe 3a): a) Zweifeldträger, Endauflager als Feder, die beim Abheben ausfällt (hebt ab bzw. wird gedrückt), b) Mittenstütze als elastisch-plastische Kennlinie mit Ausfall (Fließen bzw. Abheben), c) wie a linear gerechnet (Hinweis, Feder wirkt in beiden Richtungen); Sollwerte aus `nachrechnung/t22_nachrechnung.py` |
| t23 | Laststeigerung (Stufe 4): a) eingespannter Träger mit Einzellast bei L/3 (λu = 9, Reihenfolge der Fließgelenke), b) mit Gleichlast (λu = 16), c) Rahmen mit fester Vertikallast (K1) und gesteigerter Horizontallast (K2 mit Ausgangszustand K1), kombinierter Mechanismus λu = 7,5, d) dasselbe nach Th. II. O. (plausibel etwas kleiner), e) Kette in 4 Schritten mit linearem Verhalten = Summe der Lastfälle; Sollwerte aus `nachrechnung/t23_nachrechnung.py` und `doku/theorie/sympy/fliessgelenk.py` |
| t24 | Wegsteuerung (Stufe 4a): a) Kragarm mit Drehfeder-Polygon mit fallendem Ast, Kurve über den Höchstwert (λ = 12,5) hinaus bis w = 25 mm (λ = 8,347), b) eingespannter Träger wie t23a bis w = 20 mm: Plateau λ = 9, c) Rahmen-Kette wie t23c bis u = 40 mm: Plateau λ = 7,5; Sollwerte aus `nachrechnung/t24_nachrechnung.py` |
| t25 | Lasten auf ausgefallenen Stäben (Fachwerk wie t11, Streckenlast auf den Diagonalen): quer wie Einfeldträger auf beide Knoten, längs ganz an den Knoten, an dem der Stab hängt bzw. steht; a) „nur Zug“, b) „nur Druck“; Handrechnung (Lagerkräfte, Stabkräfte, N im ausgefallenen Stab 8 → 0 kN) |
| t26 | starre Lager mit Ausfall (nichtlinear intern eine sehr steife Feder mit Ausfall), Zweifeldträger wie t22a: a) Endlager hebt ab bzw. wird gedrückt, b) Setzung verschiebt den Fußpunkt (1 mm: trägt weniger, 5 mm: Träger hebt vom gesetzten Lager ab), c) Laststeigerung, Lager hebt bei λ = 7 ab, d) linear gerechnet (Hinweis, bleibt starr); Handrechnung |
| t27 | Hysterese (Stufe 5a) und zyklischer Pushover (Stufe 5b): a/b) Drehfeder als Lagerfeder, λ = Federmoment, Zielverschiebungen 6; −6; 12; 4; 14 mrad mit Masing (Gedächtnis: innere Schleife schließt bei 12 mrad) bzw. Takeda (α = 0,5), c/d) Kragarm mit elastisch-plastischer Drehfeder zyklisch 20; −20; 30 mm, als Typ elastisch-plastisch bzw. als Polygon mit Masing (gleiche Schleife); Sollwerte aus `nachrechnung/t27_nachrechnung.py` |
| t28 | Zeitverlauf linear modal (Stufe 5c): Kragarm mit Kopfmasse als Einmassenschwinger a) Sprunglast, b) Ausschwingen aus statischer Anfangsverformung (auf 10 mm skaliert), h) dasselbe ohne Lastfall (Einheitskraft am Knoten), c) Halbsinus-Bodenbeschleunigung in z; Stütze mit zwei Massen d) Aufzeichnung (Datei-Inhalt mit Bodenverschiebung, Faktor 1,5) und Rayleigh-Dämpfung, e) Sinuskraft am Kopf, Dämpfung je Eigenform, Normierung größte Verschiebung = 1, f) wie d mit statischem Ausgangszustand (Kombination aus Streckenlast und Kopflasten) und Hüllkurven M/V an Stellen im Stab, g) Zustand zu zwei Zeitpunkten wie in der Grafik und Anzeige im Kurvenkasten (Modell-Feld `apptest.zv_zeiten`, runner.mjs); PDF-Ausdruck bei a und f (Modell-Feld `apptest.pdf`: runner.mjs fängt den Speichern-Dialog ab, legt `ergebnisse/<ordner>/<modell>.pdf` ab und hängt den Text aus `pdftotext -layout` hinter `=====PDF=====` an; geprüft werden Eingabe, Tabellen und Texte); Beteiligungsfaktoren, effektive Massen, Extremwerte und Fußmoment; Sollwerte aus `nachrechnung/t28_nachrechnung.py` (geschlossene Lösungen, Runge-Kutta am vollen System) |
| t29 | Zeitverlauf nichtlinear FNA (Stufe 5d, Federkräfte als Pseudolasten, Ritz-Basis aus Eigenformen und K⁻¹b je Feder): Kragarm mit Kopfmasse und Drehfeder am Fuß, a) elastisch-plastisch M_y = ±40 kNm unter Halbsinus-Bodenbeschleunigung (bleibende Verformung), b) Feder bleibt elastisch, Sprunglast (= lineare Lösung), c) wie a mit der Drehfeder als Knotenfeder im Lager, d) nichtlinearer statischer Ausgangszustand (Kopflast 12 kN, bilineare Fußfeder mit Verfestigung und Masing-Hysterese, fließt schon statisch), e) dasselbe elastisch bleibend, f) M-N-Interaktion mit konstanter Normalkraft aus dem Ausgangszustand, g) M-N-Interaktion mit N(t) aus Bodenbeschleunigung in Stablängsrichtung (zwei Eigenformen); Zeitverlauf, Federtabelle (stat., s, F, N, Ende, dissipierte Arbeit E_hyst), Zustände, Ereignisse, Lagermoment, bei a zusätzlich Federzustände und -werte im Kurvenkasten zu zwei Zeitpunkten (`apptest.zv_zeiten`) und PDF (`apptest.pdf`); Sollwerte aus `nachrechnung/t29_nachrechnung.py` (direkte Newmark-Integration des Einmassenschwingers bzw. mit Längsschwinger) |
| t30 | Bauzustände (Stufe 6a, Stäbe ein- und ausbauen über den Bauablauf, seit Stufe 6c eigene Liste B1 … Bn; `modelle.py` schreibt die mit `bau()` erzeugten Phasen in dieses Format): a) Stiel mit Horizontallast, dann Riegel als Kragarm eingebaut, Einbau Soll mit Versatz, a2) ohne Versatz, a3) „Lage folgt, Höhe Soll“; b) Kragarm, dann Fachwerkstab als Stütze spannungslos eingebaut (bekommt nur den Anteil der zweiten Last), K3 Endsystem; c) 9-geschossiger Rahmen nach Rahmig (Poster 2015), je Phase ein Geschoss, Auflagerkräfte 96 / 365 / 259 kN, K10 Endsystem auf einmal, Eckverschiebungen wie im Poster; d) Gelenk über der Mittelstütze eines Zweifeldträgers schließen, d2) öffnen; e) Sprieße ausbauen (Bauphase ohne Last); f) Lager an der Kragarmspitze in der verschobenen Lage setzen und wieder entfernen; g) Nutzlast als Kombination mit Ausgangszustand „Bauablauf, Ende von B2“ in 3 Schritten: lineare Überlagerung (eine Laststufe, Hinweis im Protokoll); h) Faktor auf den Bauablauf: 1,35 × Bauablauf + 1,5 × Nutzlast, 1,35 × Bauablauf allein (setzt den gesicherten Ablauf mit 1,35 fort), 1,0 × Bauablauf + Nutzlast; b, d, d2, e, f zusätzlich mit Grafik je Phase und Zuwachs (`apptest.bau_grafik`: Status je Stab, Momente, Verschiebung, Lagerkräfte), e mit PDF; Sollwerte aus Handrechnung (Kommentare in `modelle.py`) |
| t31 | Kriechen und Schwinden nach EC 2 (Stufe 6b, Kombinationen mit Dauer, Betonparameter am Querschnitt): a) Einfeldträger mit Einzellast, konstante Spannung (Δφ ≤ 0,1 und grobe Schritte), a2) ein Stab mit Gleichlast (Verformung im Stab), b) Stütze mit Kriechen und Schwinden, mit und ohne Schwinden vor dem Einbau, c) Rückkriechen nach Entlastung, c2) Relaxation (Lager in einer Bauphase gesetzt), d) Zweifeldträger aus zwei Einfeldträgern, Gelenk nach 30 Tagen geschlossen (Masterarbeit 5.1), a3) E(t), e) Zweifeld-Rahmen mit Stahl- und Betonstützen, je Geschoss eine Bauphase, Bemessungswerte (Masterarbeit 5.2), e2) dasselbe mit E(t) gegen SOFiSTiK, f/f2) b und c2 mit Fachwerkstäben; Sollwerte aus `nachrechnung/t31_nachrechnung.py` bzw. Masterarbeit |
| t32 | Zeitverlauf am Ende einer Kette mit Bauphasen bzw. Kriechen (Stufe 6b, Dynamik mit dem System am Ende der Kette): a) Sprieße ausgebaut, b) Lager entfernt, c) Kriechen, d) Stab noch nicht eingebaut; Sprung ohne Dämpfung, max = statisch + 2 F/k bei t = π/ω |
| t33 | Knoten, an denen nur Fachwerkstäbe hängen (Stabwerk, drehbares Lager bzw. frei): Verdrehung festgehalten, a) linear, b) nichtlinear |

Die meisten Modelle erzeugt `modelle.py`. In der App erstellte Modelle liegen in `feste_modelle/` und werden von
`modelle.py` nach `modelle/` kopiert. Für t12 stammen die Sollwerte aus einem unabhängigen FE-Programm nach den
Formeln des Theorie-Handbuchs: `python3 nachrechnung/t12_nachrechnung.py [n] [fix]` (n = Elemente je Stababschnitt,
1 wie in der App; mit 8 oder mehr praktisch exakt).
