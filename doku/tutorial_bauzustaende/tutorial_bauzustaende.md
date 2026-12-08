---
title: "Bauzustände mit d2beam – ein Tutorial für den Einstieg"
lang: de
---

# Worum geht es?

Ein Tragwerk entsteht nicht auf einen Schlag. Es wird Schritt für Schritt gebaut: Fertigteile werden verlegt,
Fugen vergossen, Hilfsstützen gestellt und wieder entfernt. In jedem dieser **Bauzustände** sieht das statische
System anders aus – und jedes System trägt nur die Lasten, die *in diesem Zustand* dazukommen.

Rechnest du alle Lasten auf einmal am fertigen System, kommen deshalb oft andere Schnittgrößen heraus als in
Wirklichkeit. Dieses Tutorial zeigt dir an drei Beispielen, wie du den Bauablauf in d2beam abbildest,
wann sich das lohnt – und wann nicht.

Du brauchst dafür nur Grundkenntnisse in d2beam (Knoten, Stäbe, Lager und Lasten eingeben). Alles andere wird
Schritt für Schritt erklärt.

## Die Idee in d2beam

- Zuerst schaltest du im Register **Haupt** die Bauzustände ein: **Bauzustände berücksichtigen** auf
  **ja, ohne Kriechen und Schwinden** (alle Beispiele hier) oder **ja, mit Kriechen und Schwinden** (Beton nach
  EC 2). Bei **nein** ist alles, was zu Bauzuständen gehört, ausgeblendet.
- Im Register **Kombinationen** gibt es dann den Abschnitt **Bauablauf**. Jeder Bauzustand ist dort eine
  **Bauphase** B1, B2, … Ihre Lastfaktoren enthalten nur die Lasten, die in dieser Phase *neu* dazukommen.
- Die Bauphasen werden **nacheinander** gerechnet. Jede setzt die vorige fort: Die Lasten und Verformungen von
  dort bleiben stehen, die neuen kommen obendrauf. B1 beginnt unbelastet.
- Zu Beginn jeder Phase darf sich das System ändern: Stäbe einbauen oder ausbauen, Lager setzen oder entfernen,
  Gelenke schließen oder öffnen.
- Was neu dazukommt, ist im Moment des Einbaus **spannungslos**. Was ausgebaut wird, gibt seine Kraft als Last an
  das restliche System ab.
- Die **Kombinationen** darunter rechnen wie gewohnt am **fertigen System** – zum Vergleich oder für die
  Lasten im Endzustand. Eine Kombination kann auch vom Ende einer Bauphase ausgehen (Ausgangszustand
  **„Bauablauf, Ende von Bk“**). Dann rechnet sie mit allem, was bis dahin passiert ist.

# Beispiel 1: Zweifeldträger aus zwei Fertigteilen

## Die Aufgabe

Zwei Fertigteilträger (b/h = 30/60 cm, C30/37) mit je 6 m Spannweite werden auf drei Stützen verlegt. Über der
Mittelstütze stoßen sie nur aneinander – dort ist zunächst ein **Gelenk**. Dann wird die Decke betoniert
(g1 = 10 kN/m). Erst danach wird die Fuge über der Mittelstütze vergossen und biegesteif verbunden. Zum Schluss
kommt der Ausbau (Estrich, Belag, Trennwände) mit g2 = 10 kN/m.

![Bauablauf: erst zwei Einfeldträger, dann ein Durchlaufträger](bilder/bauablauf.svg){width=95%}

Die Frage ist: **Wie groß ist das Stützmoment über der Mittelstütze am Ende?**

Bevor du rechnest, schätze selbst: Ist es −90 kNm wie beim Durchlaufträger unter 20 kN/m? Oder weniger?

> **Tipp:** Die fertige Datei [bauzustaende_beispiel_1.d2beam](beispiele/bauzustaende_beispiel_1.d2beam) kannst
> du direkt in d2beam öffnen (Register *Haupt*, Ordner-Symbol, oder Datei auf das Fenster ziehen). Es lohnt sich
> aber, das Beispiel einmal selbst einzugeben.

## Schritt 1: System eingeben

Gib im Register **System** ein:

- Knoten bei x = 0, 6 und 12 m (z = 0),
- Stab 1 von 0 nach 6 m und Stab 2 von 6 nach 12 m, beide mit dem Querschnitt *FT 30/60*,
- links ein festes Lager (horizontal und vertikal gehalten), in der Mitte und rechts verschiebliche Lager
  (nur vertikal gehalten).

![Das System im Register System, mit den Lasten beider Lastfälle](bilder/app/b1_system.png){width=100%}

## Schritt 2: Gelenk am Anfang von Stab 2

Das Gelenk über der Mittelstütze gibst du ganz normal in den Stabeigenschaften ein:

1. Klicke in der Werkzeugleiste auf das Auswahl-Werkzeug (Hand mit Zeigefinger, *„Element auswählen und danach
   editieren“*).
2. Klicke auf **Stab 2**. Der Dialog *Stab-Eigenschaften* öffnet sich.
3. Setze das Häkchen bei **M~a~** (Momentengelenk am Stabanfang) und bestätige mit *ok*.

![Momentengelenk am Anfang von Stab 2](bilder/app/b1_stabeigenschaften.png){width=32%}

Wichtig: Das Gelenk gehört zum **Anfangssystem**. In der zweiten Bauphase wird es geschlossen.

## Schritt 3: Lastfälle anlegen

Im Register **Kombinationen** legst du zwei Lastfälle an. Die Bezeichnung ist freiwillig, hilft dir aber beim
Lesen der Ergebnisse:

![Zwei Lastfälle: g1 vor dem Vergießen, g2 danach](bilder/app/b1_lastfaelle.png){width=45%}

Dann gibst du im Register **System** auf beiden Stäben eine Streckenlast von 10 kN/m in Lastfall 1 und noch einmal
10 kN/m in Lastfall 2 ein (Werkzeug *Eingabe Elementlasten*).

## Schritt 4: Bauablauf anlegen

Stelle im Register **Haupt** **Bauzustände berücksichtigen** auf **ja, ohne Kriechen und Schwinden**. Dann
steht im Register **Kombinationen** unter den Lastfällen der Abschnitt **Bauablauf**. Stelle die **Anzahl
Bauphasen** auf 2 und trage in die Tabelle ein:

- **B1** *Montage* = Lastfall 1: Fertigteile verlegen, Decke betonieren,
- **B2** *verbunden* = Lastfall 2: Fuge vergossen, Ausbau.

![Der Bauablauf. In B2 steht nur Lastfall 2 – g1 ist aus B1 schon da](bilder/app/b1_bauablauf.png){width=40%}

Achte darauf: In B2 steht **nur Lastfall 2**. Die Last g1 ist ja schon da – B2 setzt B1 fort. Würdest du sie in
B2 noch einmal eintragen, wäre sie doppelt.

## Schritt 5: Systemänderung festlegen

Unter der Tabelle steht für jede Bauphase ein Knopf B1, B2. Ein Klick darauf öffnet den Dialog der Bauphase.

In diesem Dialog nennst du Stäbe und Knoten über ihre **ID**. Das ist eine feste Nummer, die d2beam beim Zeichnen
vergibt. Sie ändert sich nicht, wenn du später andere Stäbe oder Knoten löschst. Damit du die IDs nicht suchen
musst, kannst du sie im Register **System** anzeigen lassen: *Weitere Werkzeuge* öffnen und unter *Einblenden*
die Häkchen bei **Knoten-IDs** und **Stab-IDs** setzen. Die Stab-ID steht außerdem oben im Dialog
*Stab-Eigenschaften*, die Knoten-ID im Knotendialog.

**Bauphase 1** brauchst du nicht zu öffnen. Sie rechnet mit dem **Anfangssystem**, also mit offenem Gelenk.

**Bauphase 2:** Trage bei *Gelenke schließen* **2a** ein (Stab 2, Anfang) und bestätige mit *ok*.

![Bauphase 2: das Gelenk am Anfang von Stab 2 wird geschlossen](bilder/app/b1_dialog_b2.png){width=50%}

Die übrigen Felder bleiben leer. Die grauen Einträge sind nur Beispiele für die Schreibweise. Die Änderung gilt
zu **Beginn** der Phase: Erst wird das Gelenk geschlossen, dann kommt g2.

Neben den Knöpfen siehst du zur Kontrolle, was in jeder Phase passiert:

![Übersicht der Bauphasen](bilder/app/b1_liste_bau.png){width=60%}

## Schritt 6: Vergleichskombination anlegen

Darunter, im Abschnitt **Eingabe der Kombinationen**, legst du eine Kombination an:

- **K1** *Endsystem* = Lastfall 1 + Lastfall 2: zum Vergleich *alles auf einmal* am fertigen System.

![Die Kombination zum Vergleich](bilder/app/b1_kombinationen.png){width=40%}

Eine Kombination rechnet am **Endsystem**, also so, als wäre das Gelenk von Anfang an geschlossen gewesen. Der
Bauablauf geht sie nichts an.

## Schritt 7: Rechnen

Klicke im Register **Haupt** auf *Rechnen*. Im Protokoll erscheint ein Hinweis, dass Bauphasen immer über die
nichtlineare Rechnung der Kombinationen gehen. Das ist richtig so: Nur so kann d2beam die Zustände nacheinander
aufbauen. Du musst dafür bei *Materialeigenschaften* nichts umstellen.

![Hinweis im Protokoll](bilder/app/b1_rechnen.png){width=100%}

## Schritt 8: Ergebnisse ansehen

Im Register **Ergebnisse** wählst du oben aus, was du sehen willst: zuerst die Bauphasen, dann die
Kombinationen. Im *Bedienfeld* schaltest du **Moment** und **Beschriftung** ein.

**Bauphase 1:** Zwei Einfeldträger. Das Gelenk ist offen (kleiner Kreis), das Stützmoment ist null, das
Feldmoment ist q L²/8 = 10 · 6²/8 = 45 kNm.

![B1: zwei Einfeldträger unter g1](bilder/app/b1_ergebnis_b1.png){width=100%}

**Bauphase 2 – Ende des Bauablaufs:** Das ist der Zustand nach dem ganzen Bauablauf, also g1 *und* g2. Das
Stützmoment beträgt nur **−45 kNm**, die Mittelstütze bekommt 135 kN.

![B2: Gesamtzustand am Ende des Bauablaufs](bilder/app/b1_ergebnis_b2.png){width=100%}

**Bauphase 2 mit „Zuwachs der Bauphase“:** Setzt du im Bedienfeld das Häkchen *Zuwachs der Bauphase*, siehst du
nur, was in dieser Phase dazugekommen ist. Das ist der Durchlaufträger unter g2 allein: −q L²/8 = −45 kNm über
der Stütze.

![B2, nur der Zuwachs der Bauphase: Durchlaufträger unter g2](bilder/app/b1_ergebnis_b2_zuwachs.png){width=100%}

**Kombination 1 – alles am Endsystem:** Zum Vergleich: Würdest du g1 und g2 gemeinsam auf den fertigen
Durchlaufträger stellen, kämen **−90 kNm** heraus – doppelt so viel wie in Wirklichkeit.

![K1: beide Lasten auf einmal am Durchlaufträger](bilder/app/b1_ergebnis_k1.png){width=100%}

## Schritt 9: Mit der Handrechnung vergleichen

Weil beide Felder gleich lang sind, kannst du alles mit wenigen Formeln nachrechnen (q = 10 kN/m, L = 6 m):

- Einfeldträger: Auflager q L/2 = 30 kN, Feldmoment q L²/8 = 45 kNm.
- Zweifeldträger: Stützmoment −q L²/8 = −45 kNm, Mittelauflager 1,25 q L = 75 kN, Endauflager 0,375 q L =
  22,5 kN.

| | B1 (g1, Gelenk offen) | Zuwachs B2 (g2, durchlaufend) | Ende des Bauablaufs (B2) | alles am Endsystem (K1) |
|---|---:|---:|---:|---:|
| Stützmoment M~B~ | 0 | −45 kNm | **−45 kNm** | −90 kNm |
| Mittelauflager B | 60 kN | 75 kN | **135 kN** | 150 kN |
| Endauflager A, C | 30 kN | 22,5 kN | **52,5 kN** | 45 kN |
| größtes Feldmoment | 45 kNm | 25,3 kNm | **68,9 kNm** | 50,6 kNm |

Die Spalte „Ende des Bauablaufs“ ist einfach die Summe der beiden Spalten davor (Superposition – das geht hier,
weil alles linear ist). Das größte Feldmoment ist eine Ausnahme: Es liegt in den beiden Phasen an verschiedenen
Stellen, deshalb ist 68,9 kNm etwas kleiner als 45 + 25,3.

## Was du daraus lernst

- Das Stützmoment ist **halb so groß** wie am Endsystem gerechnet, das Feldmoment dafür **um ein Drittel größer**.
  Wer nur am Endsystem rechnet, bemisst die Felder zu schwach.
- Ein Bauteil trägt nur die Lasten, die *nach* seiner Herstellung dazukommen. Die Fuge über der Stütze „weiß“
  nichts von g1.
- In d2beam bildest du das mit dem **Bauablauf** ab: eine Bauphase je Bauzustand, in jeder nur die neuen Lasten
  und die Änderung am System.

> **Tipp:** Kommt später noch eine Nutzlast dazu, legst du dafür eine Kombination an und wählst im Dialog der
> Kombination (Knopf K1, K2, … unter *Ausgangszustand und Laststeigerung*) den Ausgangszustand
> **„Bauablauf, Ende von B2“**. Dann trägt sie der Durchlaufträger, der schon die Spannungen aus dem Bauablauf hat.

## Typische Fehler

- **Kein Abschnitt Bauablauf zu sehen:** Im Register **Haupt** steht **Bauzustände berücksichtigen** noch auf
  **nein**.
- **Lastfall doppelt:** In B2 nur die *neuen* Lasten eintragen. Die alten sind aus B1 schon da.
- **Vergleich im Bauablauf:** Die Vergleichsrechnung „alles auf einmal“ gehört in die **Kombinationen**. Als
  Bauphase B3 würde sie den Bauablauf fortsetzen, g1 und g2 stünden dann doppelt auf dem Träger.
- **Falsches Stabende:** „2a“ ist der Anfang von Stab 2, „2e“ das Ende. Der Anfang ist der Knoten, bei dem du
  den Stab zu zeichnen begonnen hast – hier x = 6 m. Gibst du nur „2“ ein, werden die Gelenke an beiden Enden
  geschlossen.

# Beispiel 2: Kragträger mit Sprieße

Im ersten Beispiel war das Ergebnis am Ende ein anderes als „alles auf einmal“. Das ist aber nicht immer so. In
diesem Beispiel wird eine Hilfsstütze eingebaut und wieder entfernt – und am Ende kommt genau dasselbe heraus wie
am fertigen System. Warum, siehst du am Schluss.

## Die Aufgabe

Ein Fertigteil-Kragträger (b/h = 30/50 cm, C30/37) mit 4 m Auskragung ist links fest eingespannt. Beim Einbau
wird er an der Spitze mit einer **Sprieße** abgestützt, einer Baustütze aus Stahlrohr (114,3 × 5 mm, 3 m lang).
Dann wird die Platte betoniert (g = 10 kN/m). Wenn der Beton erhärtet ist, wird die Sprieße entfernt.

![Bauablauf: erst mit Sprieße, dann Kragträger allein (Werte für eine starre Sprieße)](bilder/kragarm_spriesse.svg){width=90%}

Die Fragen sind: **Wie groß ist das Einspannmoment, solange die Sprieße steht? Und wie groß ist es am Ende?**

> **Tipp:** Die fertige Datei [bauzustaende_beispiel_2.d2beam](beispiele/bauzustaende_beispiel_2.d2beam) kannst
> du direkt in d2beam öffnen.

## Schritt 1: System eingeben

Gib im Register **System** ein:

- Knoten A (0 | 0), B (4 | 0) und C (4 | 3). Denk daran: z zeigt in d2beam nach **unten**, C liegt also 3 m
  unter der Kragarmspitze.
- Stab 1 von A nach B mit dem Querschnitt *FT 30/50*: der Kragträger.
- Stab 2 von B nach C mit dem Querschnitt *Rohr 114,3x5*: die Sprieße.
- In A ein eingespanntes Lager (alle drei Richtungen gehalten), in C ein festes Gelenklager (horizontal und
  vertikal gehalten).
- Auf Stab 1 eine Streckenlast von 10 kN/m in Lastfall 1.

![Das System: Kragträger mit Sprieße an der Spitze](bilder/app/b2_system.png){width=90%}

## Schritt 2: Die Sprieße als Fachwerkstab

Eine Sprieße kann keine Momente übertragen, sie ist oben und unten gelenkig angeschlossen. In d2beam machst du
sie deshalb zum **Fachwerkstab**: Auswahl-Werkzeug, auf Stab 2 klicken und bei *Art des Stabes* den Eintrag
**FW-Stab Zug + Druck** wählen.

![Stab 2 wird ein Fachwerkstab](bilder/app/b2_stabeigenschaften.png){width=30%}

## Schritt 3: Bauablauf und Kombination anlegen

Im Register **Kombinationen** reicht ein Lastfall (*Platte betonieren (g)*). Lege im Abschnitt **Bauablauf**
zwei Bauphasen an:

- **B1** *gestützt* = Lastfall 1: Platte betonieren, die Sprieße steht,
- **B2** *Sprieße raus* = **kein** Lastfall: die Sprieße wird entfernt, es kommt keine neue Last dazu.

![Der Bauablauf. B2 hat keine eigene Last](bilder/app/b2_bauablauf.png){width=36%}

Eine Bauphase ganz ohne Last ist hier richtig: In B2 passiert nur etwas am System, die Last g ist aus B1 schon
da.

Unten bei den Kombinationen legst du zum Vergleich **K1** *Endsystem* = Lastfall 1 an.

## Schritt 4: Systemänderung festlegen

**Bauphase 1** bleibt, wie sie ist – genau wie in Beispiel 1.

**Bauphase 2:** Knopf B2, bei *Stäbe ausbauen* **2** eintragen (die Sprieße).

![Bauphase 2: Stab 2 wird ausgebaut](bilder/app/b2_dialog_b2.png){width=50%}

![Übersicht der Bauphasen](bilder/app/b2_liste_bau.png){width=60%}

**Kombination 1** rechnet am **Endsystem**. Dazu gehören alle Stäbe, die am Ende des Bauablaufs noch da sind –
die Sprieße wird in B2 ausgebaut, also fehlt sie im Endsystem. K1 ist damit ein reiner Kragträger.

## Schritt 5: Rechnen und Ergebnisse ansehen

Rechne wie in Beispiel 1 und wechsle ins Register **Ergebnisse**. Lass im Bedienfeld zusätzlich
**Lagerkräfte anzeigen** eingeschaltet, dann siehst du auch die Kraft in der Sprieße (als Lagerkraft in C).

**Bauphase 1 – Sprieße steht:** Der Träger liegt an der Spitze auf. Die Sprieße bekommt 14,4 kN, das
Einspannmoment ist nur −22,3 kNm. Im Feld gibt es sogar ein **positives** Moment von 10,4 kNm – der Träger
braucht im Bauzustand also auch unten Bewehrung.

![B1: Kragträger mit Sprieße unter g](bilder/app/b2_ergebnis_b1.png){width=100%}

**Bauphase 2 – Sprieße entfernt:** Jetzt trägt der Kragträger allein. Das Einspannmoment ist −80 kNm.

![B2: Zustand nach dem Ausbau der Sprieße](bilder/app/b2_ergebnis_b2.png){width=100%}

**Bauphase 2 mit „Zuwachs der Bauphase“:** Beim Ausbau gibt die Sprieße ihre Kraft von 14,4 kN an den Träger
ab. Sie wirkt jetzt als Einzellast an der Spitze, das Einspannmoment wächst um 14,4 · 4 = 57,7 kNm. In C siehst du,
wie die Lagerkraft um 14,4 kN zurückgeht – auf null.

![B2, nur der Zuwachs: die Sprießenkraft wird zur Last an der Kragarmspitze](bilder/app/b2_ergebnis_b2_zuwachs.png){width=100%}

**Kombination 1 – alles am Endsystem:** −80 kNm, genau wie am Ende von B2.

![K1: alles auf einmal am Kragträger](bilder/app/b2_ergebnis_k1.png){width=100%}

## Schritt 6: Mit der Handrechnung vergleichen

Mit einer starren Sprieße wäre der Träger in B1 ein einseitig eingespannter Einfeldträger
(q = 10 kN/m, L = 4 m):

- Sprießenkraft 3/8 · q L = 15 kN, Einspannmoment −q L²/8 = −20 kNm, Feldmoment 9/128 · q L² = 11,3 kNm.
- Kragträger allein: Einspannmoment −q L²/2 = −80 kNm, Durchbiegung der Spitze q L⁴ / (8 EI) = 3,10 mm
  (EI = 33 000 MN/m² · 0,003125 m⁴ = 103 125 kNm²).

| | B1 (Sprieße steht) | Zuwachs B2 (Sprieße raus) | Ende des Bauablaufs (B2) | alles am Endsystem (K1) |
|---|---:|---:|---:|---:|
| Sprießenkraft | 14,4 kN | −14,4 kN | 0 | – |
| Einspannmoment M~A~ | −22,3 kNm | −57,7 kNm | **−80 kNm** | −80 kNm |
| Auflagerkraft A | 25,6 kN | 14,4 kN | **40 kN** | 40 kN |
| Durchbiegung Spitze | 0,1 mm | 3,0 mm | **3,10 mm** | 3,10 mm |

d2beam rechnet in B1 mit einer etwas kleineren Sprießenkraft als die Handrechnung (14,4 statt 15 kN): Die Sprieße
wird unter der Last um gut 0,1 mm kürzer und gibt dabei etwas nach. Am Endergebnis ändert das nichts.

## Was du daraus lernst

- Das fertige System ist hier ein Kragträger – und der ist **statisch bestimmt**. Seine Schnittgrößen folgen
  allein aus dem Gleichgewicht: −q L²/2, ganz egal, wie die Last dorthin gekommen ist. Deshalb sind das Ende von
  B2 und K1 gleich.
- Im Bauzustand selbst sieht es anders aus: Solange die Sprieße steht, ist das System statisch **unbestimmt**,
  und es treten Schnittgrößen auf, die es am Ende nicht mehr gibt (das positive Feldmoment, die Sprießenkraft).
  Für diese Zustände musst du das Bauteil ebenfalls bemessen.
- Im Beispiel 1 war das fertige System ein Durchlaufträger, also statisch unbestimmt. Dort hat der Bauablauf
  das Ergebnis am Ende verändert.

Als Faustregel: **Ist das Endsystem statisch bestimmt, ändert der Bauablauf die Schnittgrößen am Ende nicht.**
Es lohnt sich dann trotzdem, die Bauzustände zu rechnen – wegen der Zwischenzustände.

## Typische Fehler

- **Last in B2 noch einmal eintragen:** B2 bekommt keinen Lastfall. Sonst stünde g doppelt auf dem Träger.
- **Sprieße als Biegestab:** Dann hängt sie biegesteif am Träger und überträgt Momente – das macht eine Baustütze
  nicht. Wähle *FW-Stab*.
- **Lager in C vergessen:** Die Sprieße braucht unten ein Lager. Nach dem Ausbau bleibt es ohne Stab stehen, das
  stört die Rechnung nicht.

# Beispiel 3: Zweistöckiger Rahmen aus Ortbeton

Jetzt wird es etwas größer. Ein zweistöckiger Rahmen wird Geschoss für Geschoss betoniert. Du lernst dabei, wie
du **Schalung und Frischbeton** abbildest – und du siehst, dass ein Bauzustand maßgebend werden kann.

## Die Aufgabe

Der Rahmen hat eine Spannweite von 6 m und zwei Geschosse mit je 3,5 m Höhe (bis zur Riegelachse). Die Stiele
(30/30 cm) sind unten eingespannt, die Riegel sind 30/60 cm groß, alles C30/37. Auf jedem Riegel liegt nach dem
Betonieren q = 30 kN/m (Riegel mit einem Streifen Decke). Eigengewichte der Stiele lassen wir weg.

Der Bauablauf ist in jedem Geschoss gleich:

1. Die Stiele werden hergestellt.
2. Die Schalung für den Riegel wird eingebaut. Sie liegt auf den Stielköpfen und auf einer Stahlstütze in
   Feldmitte. Schalung und Stütze sind der Einfachheit halber gewichtslos.
3. Der Riegel wird betoniert. Der flüssige Beton liegt auf der Schalung.
4. Der Beton erhärtet.
5. Die Schalung und die Stütze werden entfernt. Erst jetzt trägt der Riegel sein Gewicht selbst.

Im Obergeschoss steht die Stütze der Schalung **auf dem Riegel des Erdgeschosses**.

> **Tipp:** Die fertige Datei [bauzustaende_beispiel_3.d2beam](beispiele/bauzustaende_beispiel_3.d2beam) kannst
> du direkt in d2beam öffnen.

## Die Schalung als Lasten

Flüssiger Beton hat ein Gewicht, aber keine Steifigkeit. Der Riegel darf seine Last also erst tragen, wenn er
erhärtet ist. Bis dahin trägt die Schalung.

Du könntest die Schalung und die Stütze als eigene Stäbe eingeben. Das ist aber mühsam: Die Schalung liegt direkt
unter dem Riegel, die Knoten liegen fast übereinander und sind mit der Maus kaum zu treffen. Einfacher ist es,
nur die **Kräfte** einzugeben, die die Schalung weitergibt.

Die Schalung ist ein Zweifeldträger mit 2 × 3 m. Aus der Tabelle für den Zweifeldträger unter Gleichlast
bekommst du die Auflagerkräfte:

![Die Schalung als Zweifeldträger: so verteilt sich der Frischbeton](bilder/schalung_lasten.svg){width=70%}

Damit sieht der Bauablauf im Modell so aus:

- **Betonieren:** An den Stielköpfen wirken je 33,75 kN. Die 112,5 kN der Stütze gehen im Erdgeschoss direkt in
  den Boden – sie kommen im Modell nicht vor. Im Obergeschoss steht die Stütze auf dem Erdgeschoss-Riegel, dort
  wirken die 112,5 kN als Knotenlast in Feldmitte.
- **Ausschalen:** Die Schalung ist weg, also verschwinden auch ihre Kräfte. Das erreichst du, indem du denselben
  Lastfall mit dem Faktor **−1** noch einmal aufbringst. Gleichzeitig bekommt der Riegel seine Streckenlast
  q = 30 kN/m.

![Der Bauablauf im Modell. Grau: Schalung und Stütze, die nur über ihre Kräfte vorkommen](bilder/rahmen_bauablauf.svg){width=95%}

## Schritt 1: System eingeben

- Knoten (x | z in m): Füße (0 | 0) und (6 | 0), Erdgeschoss (0 | −3,5), (3 | −3,5), (6 | −3,5),
  Obergeschoss (0 | −7), (3 | −7), (6 | −7). Weil z nach unten zeigt, liegen die Geschosse bei **negativem** z.
- Stäbe in dieser Reihenfolge – die Nummern brauchst du später für die Bauphasen:

| Stab | von – nach | Bauteil |
|---|---|---|
| 1, 2 | Füße – Erdgeschoss | Stiele EG (*Stiel 30/30*) |
| 3, 4 | links – Mitte – rechts | Riegel EG (*Riegel 30/60*), zwei Stäbe wegen des Knotens in Feldmitte |
| 5, 6 | Erdgeschoss – Obergeschoss | Stiele OG |
| 7, 8 | links – Mitte – rechts | Riegel OG |

- An beiden Füßen eingespannte Lager.

Den Knoten in Feldmitte des Erdgeschoss-Riegels brauchst du, weil dort später die Stütze des Obergeschosses
steht.

## Schritt 2: Lastfälle und Lasten

Lege vier Lastfälle an:

![Die vier Lastfälle](bilder/app/b3_lastfaelle.png){width=40%}

- **LF 1** *Frischbeton EG*: Knotenlasten P~z~ = 33,75 kN an den beiden Stielköpfen des Erdgeschosses.
- **LF 2** *Beton im EG-Riegel*: Streckenlast 30 kN/m auf den Stäben 3 und 4.
- **LF 3** *Frischbeton OG*: Knotenlasten 33,75 kN an den beiden Stielköpfen des Obergeschosses und 112,5 kN in
  Feldmitte des Erdgeschoss-Riegels (3 | −3,5).
- **LF 4** *Beton im OG-Riegel*: Streckenlast 30 kN/m auf den Stäben 7 und 8.

![Das System mit allen Lasten (die Zahl vor dem Strich ist der Lastfall)](bilder/app/b3_system.png){width=75%}

## Schritt 3: Bauablauf und Kombination

Jeder Bauschritt bekommt eine Bauphase. Lege im Abschnitt **Bauablauf** sechs Bauphasen an und achte auf die
**−1** beim Ausschalen:

![Die sechs Bauphasen](bilder/app/b3_bauablauf.png){width=55%}

- **B1** *Betonieren EG*: LF 1.
- **B2** *Erhärten EG*: keine Last, nur der Riegel wird eingebaut.
- **B3** *Ausschalen EG*: LF 1 mit Faktor −1 (Schalungskräfte weg) und LF 2 (der Riegel trägt).
- **B4** *Betonieren OG*: LF 3.
- **B5** *Erhärten OG*: keine Last, der Riegel des Obergeschosses wird eingebaut.
- **B6** *Ausschalen OG*: LF 3 mit Faktor −1 und LF 4.

Zum Vergleich legst du unten eine Kombination an:

- **K1** *alles auf einmal*: LF 2 + LF 4 am fertigen Rahmen.

## Schritt 4: Systemänderung festlegen

Jede Bauphase setzt die vorige fort. Über die Knöpfe B1 … B6 trägst du ein:

| Bauphase | Stäbe einbauen | Einbau |
|---|---|---|
| B1 | – | – |
| B2 | 3-4 (Riegel EG) | folgt (x und z) |
| B3 | – | – |
| B4 | 5-6 (Stiele OG) | Lage folgt, Höhe Soll |
| B5 | 7-8 (Riegel OG) | folgt (x und z) |
| B6 | – | – |

Stäbe, die erst in einer späteren Bauphase eingebaut werden, gibt es vorher nicht. In B1 stehen also nur die
beiden Stiele des Erdgeschosses.

![Bauphase 4: die Stiele des Obergeschosses werden eingebaut](bilder/app/b3_dialog_b4.png){width=50%}

Was bedeutet **Einbau**? Wenn ein neuer Stab eingebaut wird, hat sich das Tragwerk darunter schon verformt. Die
Einstellung sagt, wo seine neuen Knoten liegen:

- **Soll**: genau dort, wo du sie eingegeben hast.
- **folgt (x und z)**: Sie wandern mit den Knoten mit, an die der Stab anschließt. Der neue Riegel wird so
  zwischen die verformten Stielköpfe betoniert.
- **Lage folgt, Höhe Soll**: Sie wandern waagerecht mit, die Höhe ist aber wieder die Sollhöhe. So baut man
  Stiele auf der Baustelle: lotrecht über dem Stielkopf darunter und auf die geplante Höhe.

Bei den kleinen Verformungen hier ist der Unterschied winzig. Bei hohen Gebäuden spielt er eine Rolle.

![Übersicht aller Bauphasen](bilder/app/b3_liste_bau.png){width=70%}

## Schritt 5: Rechnen und Ergebnisse

Rechne und schau dir im Register **Ergebnisse** die Momente an.

**B3 – Erdgeschoss fertig:** Der einstöckige Rahmen trägt seine eigene Last. Das Feldmoment ist 108 kNm, das
Eckmoment −27 kNm. Die Schalungskräfte aus B1 sind wieder weg.

![B3: das Erdgeschoss nach dem Ausschalen](bilder/app/b3_ergebnis_b3.png){width=75%}

**B4 – das Obergeschoss wird betoniert:** Die Stütze drückt mit 112,5 kN auf die Mitte des Erdgeschoss-Riegels.
Das Feldmoment steigt auf **252 kNm** – mehr als doppelt so viel wie am Ende. Das ist der **maßgebende
Zustand** für den Erdgeschoss-Riegel, und der Beton ist zu diesem Zeitpunkt noch jung.

![B4: die Stütze des Obergeschosses steht auf dem Erdgeschoss-Riegel](bilder/app/b3_ergebnis_b4.png){width=75%}

**B6 – Ende des Bauablaufs:** Beide Geschosse sind ausgeschalt.

![B6: der fertige Rahmen nach dem Bauablauf](bilder/app/b3_ergebnis_b6.png){width=75%}

**K1 – alles auf einmal:** So sähe es aus, wenn du beide Lasten auf einmal auf den fertigen Rahmen stellst.

![K1: beide Lasten auf einmal am fertigen Rahmen](bilder/app/b3_ergebnis_k1.png){width=75%}

## Schritt 6: Vergleich

Momente in kNm:

| | B3 EG fertig | B4 OG betonieren | B6 Ende des Bauablaufs | K1 alles auf einmal |
|---|---:|---:|---:|---:|
| EG-Riegel Feldmitte | 108,1 | **251,5** | **113,5** | 87,0 |
| EG-Riegel Ecke | −27,0 | −52,2 | −21,5 | −48,0 |
| EG-Stiel Fuß | 13,5 | 26,1 | 14,6 | 9,1 |
| OG-Riegel Feldmitte | – | – | 116,1 | 101,8 |
| OG-Riegel Ecke | – | – | −18,6 | −33,2 |

Zur Kontrolle:

- In jedem Riegel ergeben Feldmoment und Eckmoment zusammen q L²/8 = 30 · 6²/8 = 135 kNm, z. B. in B6
  113,5 + 21,5 = 135.
- B3 kannst du mit den Formeln für den eingespannten Rahmen nachrechnen. Mit
  k = (I~R~ · h) / (I~S~ · L) = (540 000 · 3,5) / (67 500 · 6) = 4,67 ist das Eckmoment
  −q L² / (6 (k + 2)) = −27,0 kNm und das Fußmoment q L² / (12 (k + 2)) = 13,5 kNm.
- In B4 kommen 251,5 − 108,1 = 143,4 kNm im Feld dazu. Am Einfeldträger wären es P L/4 = 112,5 · 6/4 =
  169 kNm. Der Rahmen hält den Riegel an den Enden etwas fest, deshalb ist es weniger.

## Was du daraus lernst

- **Ein Bauzustand kann maßgebend sein.** Beim Betonieren des Obergeschosses wird der Erdgeschoss-Riegel mehr
  als doppelt so stark beansprucht wie im fertigen Gebäude. Deshalb plant man auf der Baustelle, wie lange die
  Stützen unter einem Geschoss stehen bleiben müssen.
- **Am Ende ist das Ergebnis ein anderes als „alles auf einmal“.** Das Erdgeschoss hat sein Gewicht getragen,
  bevor es das Obergeschoss gab. Außerdem hat die Stützenlast aus B4 auf den einstöckigen Rahmen gewirkt, beim
  Ausschalen wird sie aber vom zweistöckigen Rahmen weggenommen. Der Erdgeschoss-Riegel hat deshalb am Ende ein
  um 30 % größeres Feldmoment als in K1. Der Rahmen ist statisch unbestimmt – wie in Beispiel 1.
- **Schalung als Lasten:** Hilfskonstruktionen, die du nur über ihre Kräfte kennst, gibst du als Lastfall ein und
  nimmst sie mit dem Faktor −1 wieder weg.

> **Für Fortgeschrittene:** Gibst du Schalung und Stützen als Stäbe ein und baust sie später aus, kommen etwas
> andere Zahlen heraus (z. B. 237 statt 252 kNm in B4). Die Schalung des Obergeschosses verbindet dann die
> Stielköpfe wie ein Zugband, und die Stütze gibt unter der Last etwas nach. Bei einem statisch unbestimmten
> Tragwerk hängt das Ergebnis auch von der Steifigkeit der Hilfskonstruktion ab.

## Typische Fehler

- **Faktor −1 vergessen:** Dann bleiben die Schalungskräfte für immer im Tragwerk, und der Riegel bekommt seine
  Last zusätzlich.
- **Frischbeton als Streckenlast auf den Riegel:** Der Riegel ist beim Betonieren noch gar nicht eingebaut. Lasten
  auf Stäben, die es in einer Bauphase noch nicht gibt, berücksichtigt d2beam nicht – die Last würde fehlen.
- **Falsche Stab-IDs:** In *Stäbe einbauen* stehen die IDs der Stäbe, nicht die Nummern der Ergebnisse. Hast du
  zwischendurch Stäbe gelöscht, können beide verschieden sein. Blende die IDs im Register System ein und prüfe sie
  in der Übersicht der Bauphasen.
- **Ein Stab in zwei Bauphasen eingebaut:** d2beam meldet das als Fehler. Jeder Stab wird höchstens einmal
  eingebaut und höchstens einmal ausgebaut.
