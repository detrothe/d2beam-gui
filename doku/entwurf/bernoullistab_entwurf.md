---
title: "Entwurf: Bernoulli-Stäbe mit normalem Querschnitt"
subtitle: "Stand 26. Dezember 2026 (V3.19.1) – Stufen 1a bis 1c und 2 umgesetzt"
lang: de
---

# Ziel und Entscheidungen

Die Elementarten sind für Einsteiger schwer zu überblicken, vor allem weil jede Elementart nur bestimmte Querschnitte
zulässt. Künftig sollen die höherwertigen Ansätze des Schichtenstabs auch mit den **normalen (linear-elastischen)
Querschnitten** rechnen. Damit lassen sich Elemente bei Theorie II. Ordnung und Dynamik direkt vergleichen.

**Entscheidungen des Nutzers (26. Dezember 2026):**

- Die Schichtquerschnitte bleiben daneben bestehen.
- Der bisherige Standardstab („Biegestab d2beam“) heißt künftig **„Timoshenko, 2 Knoten“**, damit der Unterschied zu
  den Bernoulli-Stäben zu sehen ist.
- Mit normalem Querschnitt gibt es beim Bernoulli-Stab keine Bewehrung.
- Mit normalem Querschnitt gilt: Material immer linear, Querschnitt über die Stablänge konstant, keine Integration über
  die Höhe, Bezugsachse ist die Schwerachse.
- Die Typen 4–7 heißen „Bernoulli 1 (w kubisch)“ bis „Bernoulli 4 (w Grad 6)“.
- Der Knopf „neuer Schichtquerschnitt“ ist **immer** sichtbar. In der Zeile darunter steht, dass Schichtquerschnitte nur mit
  Bernoulli-Stäben funktionieren.
- Voreinstellung für neue Stäbe bleibt „Timoshenko, 2 Knoten“.

# Elemente und Querschnitte

| stabTyp | Name bisher | Name neu | normaler Querschnitt | Schichtquerschnitt |
|---|---|---|---|---|
| 0 | Biegestab d2beam | Timoshenko, 2 Knoten | ja | nein |
| 1–3 | FW-Stab … | unverändert | ja | nein |
| 4 | Schichtenstab 1 | Bernoulli 1 (w kubisch) | **neu** | ja |
| 5 | Schichtenstab 2 | Bernoulli 2 (w Grad 4) | **neu** | ja |
| 6 | Schichtenstab 3 | Bernoulli 3 (w Grad 5) | **neu** | ja |
| 7 | Schichtenstab 4 | Bernoulli 4 (w Grad 6) | **neu** | ja |

Der **Querschnitt entscheidet**, wie ein Stab vom Typ 4–7 rechnet: mit normalem Querschnitt linear mit $EA$ und $EI$, mit
Schichtquerschnitt wie bisher. „Schichtenstab“ bleibt der Begriff für einen Bernoulli-Stab mit Schichtquerschnitt.

Auch die Bernoulli-Stäbe haben nur zwei sichtbare Knoten. Ihre zusätzlichen Freiheitsgrade liegen im Element ($2p-1$
Stück) und stehen als eigene Gleichungen im Gesamtsystem. Das gehört in den Hilfetext, weil der Name „2 Knoten“ sonst
vermuten lässt, die anderen hätten mehr.

Dateiformat: `stabTyp` und `name_querschnitt` werden schon gespeichert, neue Felder sind nicht nötig. Alte Dateien
rechnen unverändert, denn ihre Stäbe vom Typ 4–7 haben immer einen Schichtquerschnitt.

**Eindeutige Namen:** Beim Schichtquerschnitt prüft der Dialog heute gegen alle Namen, beim normalen Querschnitt aber nur gegen
die normalen (`check_if_name_exists`). Es kann also schon gleiche Namen geben. Künftig prüfen beide Dialoge gegen beide
Listen; steht in einer alten Datei ein Name doppelt, hat beim Typ 4–7 der Schichtquerschnitt Vorrang.

# Was der Vergleich zeigt

Abweichung von der exakten Bernoulli-Lösung, Euler-Stab beidseitig gelenkig, konsistente Massen, ohne Drehträgheit
(eigene Vorabrechnung, nicht mit d2beam). „FG“ zählt nur die freien Freiheitsgrade der Biegung.

| Stab | FG | $\alpha_{cr}$ | $f_1$ | $f_2$ |
|---|---|---|---|---|
| 1 Element, Bernoulli 1 | 2 | +21,6 % | +11,0 % | +27,2 % |
| 1 Element, Bernoulli 2 | 3 | +0,06 % | +0,03 % | +27,2 % |
| 1 Element, Bernoulli 3 | 4 | +0,06 % | +0,03 % | +0,4 % |
| 1 Element, Bernoulli 4 | 5 | 0,00 % | 0,00 % | +0,4 % |
| 2 Elemente, Bernoulli 1 | 4 | +0,75 % | +0,39 % | +11,0 % |
| 4 Elemente, Bernoulli 1 | 8 | +0,05 % | +0,03 % | +0,39 % |

Bei gleicher Zahl von Freiheitsgraden (4) ist ein Element Bernoulli 3 also deutlich genauer als zwei Elemente Bernoulli 1.
Der Schritt von 2 auf 3 bringt für die erste Eigenform nichts, weil der neue Ansatz antimetrisch ist, die Form aber
symmetrisch.

Bei Theorie I. Ordnung mit konstantem Querschnitt ist kaum ein Unterschied zu sehen: Die Knotenwerte sind schon mit dem
kubischen Ansatz exakt, und $N$, $V$, $M$ kommen aus dem Gleichgewicht.

**Schub nicht mit dem Ansatzfehler verwechseln:** Der Timoshenko-Stab ist schubweich, die Bernoulli-Stäbe sind
schubstarr. Für den Vergleich der Ansätze muss beim Timoshenko-Stab der Schubfaktor 0 sein. Dann haben Timoshenko und
Bernoulli 1 dieselben Biegeansätze.

# Element

## Klassen

Heute ist `CSchichtStab` Unterklasse von `CTimoshenko_beam`. Dazwischen kommt eine neue Klasse in
`src/pages/bernoullistab.ts`:

```
CTimoshenko_beam
  └─ CBernoulliStab      Ansätze vom Grad p, linear, EA und EI konstant
       └─ CSchichtStab   Schichtquerschnitt: Fasern, Bewehrung, Voute, nichtlinear, Vorspannung
```

| Wandert nach `CBernoulliStab` | Bleibt in `CSchichtStab` |
|---|---|
| Ansatzfunktionen, innere Freiheitsgrade, `auf_element`, `lokal` | `sd`, Lagen, Materialgesetze |
| $\mathbf K_0$, Bettung $k_0$ und $k_1$, geometrische Matrix $\mathbf G$ | `nl_weg`, `nl_gemischt`, Rissgedächtnis, Art B |
| Massenmatrix, konzentrierte Massen, `traegheit_dichte` | Spannglieder, Zwang aus der Vordehnung |
| Lastvektoren aus Strecken-, Einzel- und Temperaturlast | Temperatur je Faser |
| Verformungsverlauf und Schnittgrößen (`sg_wert`), Vorverformung | Spannungen, Hauptspannungen, Umriss der Voute |

Den Querschnitt liefern vier Methoden (`steifigkeit_bei`, `masse_bei`, `lastvektor_aus_zwang`, `stuetzstellen`). Seit Stufe 1a
sind sie in `CSchichtStab` mit den bisherigen Aufrufen belegt, seit Stufe 1b in `CBernoulliStab` mit dem normalen Querschnitt:

| Methode | `CBernoulliStab` | `CSchichtStab` |
|---|---|---|
| Steifigkeit an der Stelle $\xi$ | $EA \cdot$ Dehnfaktor, $ES = 0$, $EI$ | `querschnitt_steifigkeit` |
| Masse an der Stelle $\xi$ | $A$, $S = 0$, $I$ | `brutto_momente` |
| Schnittgrößen aus Temperatur | $EA\,\alpha_T\,T_s$, $EI\,\alpha_T\,\Delta T/h$ | `temperatur_schnittgroessen` |
| Integration entlang des Stabes | Gauß mit $p+1$ Punkten, exakt | Eingabe je Stab |

Der Dehnfaktor (`faktor_dehn`), die Lage der Schwerachse `zso` bei Temperatur und die Werte aus freier Eingabe von $A$ und $I$
müssen genauso wirken wie beim Timoshenko-Stab.

## Theorie II. Ordnung

Art A (linearisiert) wie beim Timoshenko-Stab: gemittelte Normalkraft je Element, nur Druck. Art B (von Kármán) bleibt den
Schichtenstäben mit nichtlinearem Material vorbehalten. Die Option P-Δ wirkt wie heute.

## „Materialeigenschaften nichtlinear“

Der Bernoulli-Stab mit normalem Querschnitt bleibt elastisch, wie der Timoshenko-Stab. Federgelenke und Knotenfedern
wirken mit ihrer Kennlinie. Weil er linear ist, sollte er auch bei der nichtlinearen Zeitintegration laufen, wo der
Schichtenstab gesperrt ist. Belegt mit t94h (Fließgelenk mit Stoß, abhebendes Lager, P-Δ mit $N(t)$).

## Was in Stufe 1 abgewiesen wird

Jeweils mit einer Meldung, die den Ausweg nennt:

- Bewehrung oder Spannglied am Bernoulli-Stab mit normalem Querschnitt: Schichtquerschnitt oder Timoshenko-Stab nehmen.
- Kriechen und Schwinden, wenn der Querschnitt Betonwerte dafür hat: Timoshenko-Stab nehmen.

- Bauphasen: Sie sind auch beim Schichtenstab gesperrt, darum hier ebenso (geklärt in Stufe 1b).

**Spannschloss:** Beim normalen Querschnitt liegt es wie beim Timoshenko-Stab im mittleren Teilelement, beim Schichtquerschnitt
verteilt es sich auf alle. $N$ ist gleich, nur die Längsverschiebung innerhalb eines geteilten Stabs ist verschieden.

**Zentrale Differenzen** brauchen an jedem Freiheitsgrad eine Masse, auch an den inneren. Ein Bernoulli-Stab ohne Wichte wird darum
mit der vorhandenen Meldung abgewiesen, wo der Timoshenko-Stab mit Knotenmassen auskommt.

# Eingabe

- **Querschnittsliste:** Beim Timoshenko-Stab und bei Fachwerkstäben nur normale Querschnitte. Beim Bernoulli-Stab beide, in
  zwei Gruppen „Querschnitte“ und „Schichtquerschnitte“.
- **Wechsel des Stabtyps:** Der gewählte Querschnitt bleibt, wenn er zum neuen Typ passt. Sonst wird der erste passende
  gewählt und ein Hinweis gezeigt.
- **Integration, Bezugsachse, Querschnitt umkehren:** nur bei Schichtquerschnitt sichtbar.
- **Bewehrung:** beim Timoshenko-Stab und bei Schichtquerschnitt sichtbar, wie bisher.
- **Sichtbarkeit des Schichtenstabs:** Schichtquerschnitte und Bewehrung erscheinen heute, sobald ein Stab den Typ 4–7 hat.
  Künftig ist der Knopf „neuer Schichtquerschnitt“ immer da, mit dem Hinweis auf die Bernoulli-Stäbe darunter. Bewehrung und
  Spannglieder erscheinen erst, wenn es einen Schichtquerschnitt gibt. Beim Timoshenko-Stab darf dabei nichts verloren gehen, was
  heute sichtbar ist (Bewehrung über ideelle Werte); das ist in Stufe 1c zuerst nachzusehen.
- **Hinweis zum Schub** im Dialog Stab-Eigenschaften bei Bernoulli: „schubstarr, der Schubfaktor des Querschnitts wirkt
  nicht“.

# Stellen im Programm

`ist_schichtenstab(typ)` beantwortet heute zwei Fragen auf einmal. Sie werden getrennt: `ist_bernoullistab(typ)` für den
Ansatz und eine Abfrage am Stab, ob sein Querschnitt ein Schichtquerschnitt ist. Jede Verwendung ist einzeln zuzuordnen.

| Datei | Änderung |
|---|---|
| `stabtypen.ts` | Namen, getrennte Abfragen |
| `cad_rechnen.ts` | Prüfungen, Teilung, `element[].schicht` nur bei Schichtquerschnitt, Grad $p$ für beide, Spannschloss |
| `rechnen.ts` | Erzeugen des Elements, `instanceof CSchichtStab` durchsehen |
| `dr-dialog_stab_eigenschaften.ts`, `cad_select.ts` | Querschnittsliste, Sichtbarkeit, Mehrfachauswahl |
| `cad_boxen.ts`, `cad.ts`, `querschnitte.ts` | Voreinstellung des Querschnitts für neue Stäbe |
| `schicht_eingabe.ts` | Sichtbarkeit |
| `cad_draw_elemente.ts`, `grafik.ts` | helle Mittellinie, Umriss, Spannungen |
| `umhuellende.ts`, `ausgabe_schicht.ts`, `mypdf.ts` | prüfen: Bernoulli-Stab mit normalem Querschnitt wie Timoshenko behandeln |

Spannungsausgabe und Grafik erkennen den Schichtenstab meist daran, dass es `spannungen_bei` gibt. Diese Methode bleibt in
`CSchichtStab`, damit greift dort die normale Ausgabe. $\tau$ kommt auch beim Bernoulli-Stab aus $V$.

# Tests

Alle Modelle neu als Gruppe t94:

1. **Bernoulli 1 gegen Timoshenko mit Schubfaktor 0:** gleiche Knotenverformungen, Schnittgrößen, $\alpha_{cr}$ und Frequenzen
   bis auf Rundung. Th. I. O., Th. II. O., Dynamik mit und ohne Drehträgheit, dazu Bettung, starre Enden, Gelenke und
   Temperatur.
2. **Bernoulli 1–4 mit normalem Querschnitt gegen Schichtenstab 1–4** mit gleichwertigem Rechteck ohne Bewehrung und mit
   Bezugsachse in der Schwerachse.
3. **Gegen die exakte Lösung:** Euler-Stab und Eigenfrequenzen aus der Tabelle oben, beidseitig gelenkig und Kragarm.
4. **Dehnfaktor**, freie Eingabe von $A$ und $I$, Spannschloss, Stabvorverformung und Schiefstellung.
5. **Zeitverlauf:** modal, Zeitintegration, zentrale Differenzen; nichtlineare Feder am Bernoulli-Stab.
6. **Meldungen:** Bewehrung, Spannglied und Kriechen werden abgewiesen.

Dazu die volle Regression. Beim Umhängen des Schichtenstabs dürfen sich seine Ergebnisdateien nicht ändern. Dialoge,
Mehrfachauswahl, Undo/Redo und Speichern/Laden werden zusätzlich headless in Chrome bedient.

# Stufen

| Stufe | Inhalt |
|---|---|
| 1a | **fertig (V3.18.3):** `CBernoulliStab` aus `CSchichtStab` herausgezogen, abstrakt, keine neue Funktion |
| 1b | **fertig (V3.18.4):** Normaler Querschnitt am Bernoulli-Stab: Rechnen, Prüfungen, Tests t94 (64 Modelle, 59 Prüfungen). In den Dialogen noch nicht wählbar, nur über Dateien |
| 1c | Eingabe (`ist_schichtenstab` in den Dialogen durch `ist_bernoullistab` bzw. `hat_schichtquerschnitt` ersetzen): Namen, Querschnittsliste, Sichtbarkeit, Übersetzungen der neuen Texte |
| 2 | Handbuch, Kurzdoku, Umbenennung in den Dokumenten, Vergleichsbeispiel für Studierende |
| 3 | nur bei Bedarf: Bewehrung und Spannglieder über ideelle Werte wie beim Timoshenko-Stab |

„Biegestab d2beam“ steht außer in der Oberfläche auch im Handbuch, in der Kurzdoku und im Tutorial Vorspannung. Bis Stufe 2
fertig ist, passen Programm und Dokumente dort nicht zusammen; Stufe 1c und die Umbenennung in den Dokumenten sollten darum
zusammen hochgeladen werden.
