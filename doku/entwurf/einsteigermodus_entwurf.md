---
title: "Entwurf: Funktionsumfang wählen (Einsteigermodus)"
subtitle: "Stand 30. Dezember 2026 (V4.11.0) – Stufe 1 der Umsetzung fertig, Stufen 2 bis 4 offen"
lang: de
---

# Ziel

Wer zum ersten Mal einen Einfeldträger rechnen will, soll nur sehen, was er dafür braucht: Knoten, Stäbe, Lager, Lasten,
Schnittgrößen und die Biegelinie. Dazu gehören auch Federn am Lager, Temperatur und Stützensenkung, die schon früh im Studium vorkommen. Alles andere bleibt im Programm und ist mit einem Klick da.

**Drei Grundsätze**

1. **Nur die Anzeige ändert sich.** Der Rechenkern, die Dateien und die Ergebnisse sind bei jedem Umfang gleich.
2. **Nichts wirkt unsichtbar.** Was das Ergebnis beeinflusst, darf nie versteckt sein. Enthält ein System etwas, das der
   gewählte Umfang nicht zeigt, blendet d2beam den passenden Baustein ein und nennt den Grund.
3. **Jederzeit umschaltbar**, ohne neue Rechnung und ohne Verlust von Eingaben.

# Funktionsumfang wählen

Idee des Nutzers (30.12.2026): Im Startdialog wählt man aus, was man braucht, statt nur zwischen „Einsteiger“ und „alles“ umzuschalten.

**Stufe der Berechnung** (genau eine, jede enthält die vorige):

| Stufe | zeigt zusätzlich |
|:-----------------------------------------------|:---------------------------------------------|
| A: linear elastisch, Th. I. Ordnung | das Grundgerüst, siehe „Was man in Stufe A sieht“ |
| B: wie A, mit Kombinationen | Lastfälle, Register Kombinationen, Pro und Tabellen, Spannungen und Optionen im Bedienfeld |
| C: wie B, dazu Th. II. Ordnung | Auswahl der Ordnung, Vorverformungen, Knickfigur, Rubin-Stab |

**Bausteine** (beliebig viele ankreuzen):

| Baustein | zeigt | schaltet mit ein |
|:--------------------------|:--------------------------------------------------------|:-----------|
| Vouten | Rubin-Stab mit anderem Querschnitt am Stabende | – |
| Bettung, Federgelenke, starre Enden | Bettung, Federn (Kennlinien) am Gelenk, starre Enden | – |
| Bewehrung | Norm, Bewehrungssätze (ideelle Querschnittswerte) | – |
| Einflusslinien | Berechnungsart, Knopf Einflusslinie | – |
| Faktoren nach EC 0 und Umhüllende | ψ-Norm, Spalten Kategorie bis φ, „Faktoren nach EC 0“, Umhüllende | B |
| Dynamik und Erdbeben | dynamische Berechnungsarten, Register Dynamik, Spalten Kategorie bis φ, „Faktoren nach EC 0“ (6.12) | B |
| Material nichtlinear | Auswahl Material, Federn, Stäbe nur Zug oder nur Druck, Ausgangszustand und Laststeigerung | B |
| Schichtenquerschnitte | Schichtenquerschnitte, Bernoulli-Stäbe | Bewehrung, Material nichtlinear, B |
| Bauzustände und Vorspannung | Bauablauf, Kriechen und Schwinden, Spannglieder, Bewehrungssätze (Spannstahl), Ausgangszustand | B |

Aufteilung nach den Vorgaben des Nutzers vom 30.12.2026 (V4.11.0). Schichtenquerschnitte braucht man linear elastisch nur für Vouten, die kein Rechteck sind; Rechteck-Vouten rechnet
der Rubin-Stab. Die Laststeigerung gibt es auch bei Th. II. O. mit linearem Material, sie steht trotzdem nur bei „Material nichtlinear“ und bei den Bauzuständen.
Lineare Federn am Lager, Temperatur und Stützensenkung sind kein Baustein, sie gehören schon zu Stufe A (Nutzer 30.12.2026: häufig verwendet, teilweise recht früh im Studium).
Wer einen Baustein ankreuzt, der B voraussetzt, bekommt B automatisch dazu. „Alle Funktionen“ heißt: C und alle Bausteine. Ein Knopf wählt das mit einem Klick.

**Die Auswahl bestimmt nur, was man sieht, nicht, wie gerechnet wird.** In Stufe C rechnet d2beam also weiter nach Th. I. Ordnung, bis man im Tab Haupt umschaltet. Sonst
würde ein Häkchen im Startdialog das Ergebnis ändern, und ein Vergleich zwischen Th. I. und II. Ordnung würde umständlich.

# Ausgangslage

Bei einer neuen statischen Berechnung nach Theorie I. Ordnung sieht man heute:

| Ort | heute |
|:-----------------|:------------------------------------------------------------|
| Register | 10 (ohne Vorverformungen und Dynamik, die schon bei Bedarf kommen) |
| Tab Haupt | 4 Auswahlfelder: Berechnungsart, Ordnung, Material, Bauzustände |
| Tab System | 16 Symbole (Hilfetext mit der Maus und bei langem Drücken), dazu die Boxen für Querschnitt und Stabtyp |
| Dialog Stab | 6 Blöcke: Querschnitt, Art, Gelenke mit Federn, starre Enden, Bettung mit Bodenkennwerten, Elementteilung |
| Dialog Elementlasten | 7 Arten, davon braucht der Anfänger 3 |

Das Ausblenden gibt es im Ansatz schon: `tabs_sichtbarkeit()` in `haupt_2.ts` zeigt Register, Zeilen und Knöpfe passend zur
Berechnungsart. Der Einsteigermodus baut darauf auf.

# Was man in Stufe A sieht

Stufe A ohne Bausteine ist der Einsteigermodus. Die Spalte „Einsteiger“ in den Tabellen meint diesen kleinsten Umfang.

## Register

| Register | Einsteiger | Bemerkung |
|:-----------------|:----------:|:------------------------------------------------|
| Haupt, System, Ergebnisse, Querschnitte | ja | |
| Ausdruck | ja | Tabellen und PDF für die Hausübung |
| Info, ꔷꔷꔷ | ja | Hilfe und Einstellungen, auch der Funktionsumfang |
| Kombinationen | nein | siehe „Lastfälle“ |
| Pro, Tabellen | nein | |
| Vorverformungen, Dynamik | nein | kommen nur mit Th. II. O. bzw. Dynamik |

Es bleiben 7 statt 10 Register.

## Tab Haupt

Sichtbar bleiben Datei-Knöpfe, Projekttext, **Eingabe prüfen** und **Rechnen**. Die vier Auswahlfelder entfallen, gerechnet wird statisch, linear
und nach Theorie I. Ordnung. Dazu kommt eine Zeile: „Funktionsumfang: linear elastisch, Th. I. Ordnung. *ändern*“.

## Tab System

| Symbol | Einsteiger |
|:--------------------------------------------------|:----------:|
| rückgängig, wiederholen, löschen, auswählen | ja |
| Knoten, Stab, Lager, Knotenlast, Elementlast | ja |
| Ansicht zurücksetzen, Kurzanleitung, Rechnen | ja |
| Knoten bearbeiten | ja, „auswählen“ findet nur selbst gesetzte Knoten, nicht die Stabenden |
| Knotenverformung (Stützensenkung) | ja |
| Einstellungen, weitere Werkzeuge | nein |
| Box Querschnitt | ja |
| Box Stabtyp | nein, neue Stäbe sind Timoshenko-Stäbe bzw. Fachwerkstäbe |

Es bleiben 14 Symbole. Beschriftungen sind nicht nötig: Jeder Knopf zeigt schon einen Hilfetext, wenn man mit der Maus darüberfährt oder mit dem Finger lange
drückt (`touch_hint.ts`).

## Dialoge

| Dialog | sichtbar | ausgeblendet |
|:------------------|:-------------------------------|:------------------------------------------|
| neue Eingabe | Stabwerk oder Fachwerk | Stabtyp, Berechnungsart |
| Stab | Querschnitt, Gelenke (Häkchen) | Art, Kennlinien, starre Enden, Bettung, Elementteilung, Bewehrung |
| Lager | starr in x, z und φ, Federkonstanten, Drehung | nichtlineare Federn (Kennlinie, fällt aus) |
| Knotenlast | Px, Pz, My, Winkel | Lastfall |
| Elementlasten | Strecken- und Einzellasten, Temperatur, Spannschloss | Vorspannung, Vorverformung, Unstetigkeit, Lastfall |
| Querschnitt | Rechteck, Werte, Profil, E-Modul, Wichte, Schubfaktor, Temperaturkoeffizient, TQ, Polygon | Kriechen, Faktor Dehnsteifigkeit |

Umgesetzt in V4.12.0. Anders als zuerst geplant bleiben sichtbar: der Winkel der Knotenlast (schräge Lasten gehören zum ersten Stoff) sowie TQ und Polygon (sie berechnen nur
Querschnittswerte). Ein ausgeblendetes Feld steht immer auf der Voreinstellung. Weicht ein Wert ab, bleibt es sichtbar: Art des Stabes, Elementteilung, Faktor
Dehnsteifigkeit. Sind mehrere Stäbe selektiert, zeigt der Stab-Dialog Art und Elementteilung immer, weil die Werte für alle Stäbe übernommen werden.

| Feld | sichtbar ab |
|:------------------------------|:------------------------------------------|
| Lastfall in allen Lastdialogen | Stufe B |
| Stabtyp | Stufe C, Material nichtlinear, Schichtenquerschnitte, Vouten; angeboten werden nur die passenden Typen |
| Elementteilung | wie Stabtyp, dazu Bettung, Dynamik, Einflusslinien, Bauzustände |
| Federn am Gelenk, starre Enden, Bettung | Bettung, Federgelenke, starre Enden |
| Stabvorverformung | Stufe C |
| Vorspannung, Spannglied | Bauzustände und Vorspannung |
| Unstetigkeit, Berechnungsart | Einflusslinien |
| Kennlinie und Ausfall am Lager | Material nichtlinear |
| Faktor Dehnsteifigkeit | Stufe B |

Im Tab Querschnitte entfallen (seit V4.11.0) Norm, Schichtenquerschnitte, Bewehrungssätze, Spannglieder und Federn.

Beim **Lager** gibt es seit V4.13.0 Bilder zum Antippen (Festlager, verschiebliches Lager, Einspannung; im Fachwerk ohne Einspannung), in jedem Funktionsumfang. Die Häkchen
darunter zeigen, was das Bild bedeutet. Federn in den freien Richtungen werden beim Antippen entfernt, die Drehung bleibt. Hervorgehoben ist das Bild, das genau zu Häkchen und Federn passt.

## Tab Ergebnisse

Im Bedienfeld bleiben Beschriftung, Verformungen, Normalkraft, Querkraft, Moment, Skalierung, Lasten und Lagerkräfte. Es entfallen die Spannungen und der ganze Block
Optionen.

Die Meldung bei **kinematischen Systemen** mit der Bewegungsfigur bleibt unverändert. Gerade Anfänger brauchen sie.

# Zwei fachliche Punkte

## Eigengewicht und Schubverformung

Beim Rechteck sind Wichte und Schubfaktor mit null voreingestellt. Wählt man ein **Profil**, trägt d2beam beide Werte von selbst ein.

- **Eigengewicht:** Es wirkt im Lastfall 1 und wird im Tab Ergebnisse mit den Lasten gezeichnet (wie alle Lasten, solange keine Schnittgrößen gewählt sind).
  Ein eigener Hinweis ist nicht nötig. „Lasten anzeigen“ bleibt im Bedienfeld, die Wichte im Querschnittsdialog.
- **Schubverformung:** Sie sieht man im Bild nicht. Wer $5\,q\,L^4/(384\,EI)$ nachrechnet, erhält eine etwas kleinere Durchbiegung als d2beam. Darum bleibt auch der
  Schubfaktor im Querschnittsdialog sichtbar.

Die Voreinstellungen im Einsteigermodus zu ändern (etwa Wichte null), wäre bequem, verletzt aber den Grundsatz 1: Dasselbe System hätte je nach Ansicht
verschiedene Ergebnisse.

## Lastfälle

Zwei Wege sind möglich:

- **a) Nur ein Lastfall.** Das Feld „Lastfall“ entfällt überall, das Register Kombinationen auch. Einfach und klar.
- **b) Mehrere Lastfälle ohne Kombinationen.** Nützlich, wirft aber sofort die Frage auf, wie man sie zusammenzählt.

Empfehlung: a). Wer Lastfälle braucht, wählt Stufe B und bekommt die Kombinationen gleich mit.

# Wenn ein System mehr enthält

Das ist der wichtigste Teil. Beispiel: Du verteilst eine Datei mit Bettung, ein Studierender öffnet sie im Einsteigermodus. Ohne Hinweis sieht er
ein Moment, das zu seiner Handrechnung nicht passt, und findet die Ursache nicht.

- Eine Funktion `benoetigter_umfang()` geht das System durch und liefert die nötige Stufe und die nötigen Bausteine mit dem Grund, zum Beispiel
  „Bettung und Federgelenke: Bettung an Stab 2“ oder „Stufe B: 2 Lastfälle“.
- Sie läuft nach dem **Einlesen** einer Datei, nach dem Laden der letzten Eingabe, beim **Verkleinern** des Umfangs und vor jedem **Rechnen**.
- Fehlt etwas, schaltet d2beam **genau diese Bausteine** für das System dazu und nennt den Grund. Die gespeicherte Auswahl bleibt und gilt beim nächsten
  System wieder.

Man kann also nie mit einem System im Einsteigermodus arbeiten, das versteckte Eigenschaften hat. Das macht auch die Dialoge sicher: Sie dürfen Felder
ausblenden, weil diese immer den Standardwert haben.

Damit eine neue Funktion nicht vergessen wird, muss die Liste an **einer** Stelle stehen, zusammen mit der Liste der ausgeblendeten Elemente.

# Umschalten

- **Willkommen-Dialog:** In der Kachel „Neues System“ zeigt eine Zeile den aktuellen Umfang mit dem Knopf „ändern“, zum Beispiel „Umfang: alle Funktionen“. Der Knopf öffnet den neuen Dialog. Die Auswahl
  selbst steht nicht im Willkommen-Dialog, sonst müsste jeder bei jedem Start zehn Zeilen lesen.
- **Dialog Funktionsumfang:** oben die drei Stufen als Radioknöpfe, darunter die Bausteine als Häkchen, unten „alle Funktionen“, „ok“ und „Abbrechen“.
- **Tab ꔷꔷꔷ und Tab Haupt:** Derselbe Dialog ist auch dort erreichbar, weil man den Willkommen-Dialog abschalten kann.

**Voreinstellung (Nutzer 30.12.2026):** eine gespeicherte Auswahl gilt immer. Ohne sie: Gibt es im Browser eine letzte Eingabe, wurde d2beam dort schon benutzt, dann alle
Funktionen; sonst Stufe A. Das Ergebnis wird gleich beim ersten Start gespeichert, weil es beim zweiten immer eine letzte Eingabe gibt. Die Regression trägt „alle“ vorher ein.

Die Wahl wird sofort im localStorage gespeichert (`d2beam_umfang`), nicht in der Datei: Sie gehört zur Person, nicht zum System. Der Löschen-Knopf leert den localStorage weiterhin
komplett und trägt danach Stufe A ein: Man beginnt wie ein neuer Benutzer.

Seit V4.13.0: ein Link `?umfang=A`, mit dem du die App für ein erstes Semester gleich passend verteilst. Bausteine folgen mit Komma (`?umfang=C,voute,bettung`), `alle` steht für alle Funktionen.
Der Link ersetzt die gespeicherte Auswahl und verschwindet danach aus der Adresse, damit beim Neuladen die eigene Auswahl bleibt (`umfang_aus_link()` in `umfang_zustand.ts`).

# Umsetzung

- Neues Zustandsmodul `umfang_zustand.ts` mit Stufe und Bausteinen, ohne Importe aus der Oberfläche. Texte und Erkennung (`benoetigt()`, `umfang_pruefen()`) stehen in `umfang.ts`. So entstehen keine
  neuen Wechselimporte.
- Register, Zeilen und Knöpfe im Shadow Root von `dr-haupt`: in `tabs_sichtbarkeit()`. Achtung: Dort setzen schon Einflusslinien und Dynamik `hidden` und `disabled`.
  Jede Bedingung muss beide Fälle in **einem** Ausdruck berücksichtigen, sonst schaltet die eine Regel wieder ein, was die andere ausblendet.
- Dialoge haben eigene Shadow Roots. `umfang_sichtbarkeit()` setzt an jedem das Attribut `ohne` (z. B. `ohne="kombi bettung"`) und ruft `umfang_anwenden()` auf; ausgeblendet wird per CSS mit Klassen wie
  `nur_bettung` (`src/styles/umfang-css.ts`).
- Knöpfe der Leiste (`cad_buttons.ts`) entstehen per DOM und werden dort ein- und ausgeblendet. Danach `cad_boxen_platzieren()`, weil sich die Breite der Leiste
  ändert.
- Tastenkürzel und Kontextmenüs dürfen keine ausgeblendeten Dialoge öffnen.
- Neue Texte in allen fünf Sprachen, Kurzdokus ergänzen.

| Stufe | Inhalt | für sich nutzbar |
|:-----:|:------------------------------------------------------------|:------:|
| 1 (fertig, V4.10.0) | Dialog Funktionsumfang, Zeile im Willkommen-Dialog, Register, Tab Haupt, Werkzeugleiste, Bedienfeld, `benoetigter_umfang()` | ja |
| 2 (fertig, V4.12.0) | Dialoge Stab, Lager, Lasten, Querschnitt, neue Eingabe | ja |
| 3 (fertig, V4.13.0) | Lagerbilder, Link mit `?umfang=A` | ja |
| 4 (fertig, V4.13.1) | Tutorial „Erste Schritte“: Einfeldträger in wenigen Minuten, geschrieben für Stufe A | ja |

`benoetigter_umfang()` gehört in Stufe 1 der Umsetzung, nicht später: Ohne sie wäre schon der erste Schritt nicht sicher. Solange die Dialoge noch vollständig sind,
schalten dort eingegebene Besonderheiten beim nächsten Rechnen den passenden Baustein dazu.

**Prüfung:** volle Regression mit der Voreinstellung (unverändert 4586 Prüfungen). Dazu headless in Chrome: dieselben einfachen Systeme in Stufe A und mit allen Funktionen mit
gleichen Ergebnissen; je eine Datei mit Bettung, Federgelenk, Th. II. O., zwei Lastfällen, Einflusslinie und Vorspannung muss in Stufe A genau den passenden Baustein mit dem richtigen Grund
dazuschalten. Kombinationen von Bausteinen stichprobenweise; Umschalten vor und nach dem Rechnen, Undo/Redo, 390 px Breite, fünf Sprachen.

# Was dagegen spricht

- **Dauerhafter Aufwand:** Jede neue Funktion braucht künftig die Entscheidung, zu welcher Stufe oder welchem Baustein sie gehört, und einen Eintrag in der Liste.
- **Mehr Fälle als bei einem Schalter:** Drei Stufen und sechs Bausteine ergeben viele Kombinationen, die nicht alle geprüft werden können. Darum darf jeder Baustein nur seine
  eigenen Elemente ein- und ausblenden.
- **Anleitungen:** Videos, Kurzdokus und Tutorials zeigen die volle Ansicht. Wer im Einsteigermodus einem Tutorial folgt, findet die Knöpfe nicht. Die Tutorials
  brauchen einen Satz dazu.
- **Ob es hilft, ist nicht belegt.** Dass die Fülle Anfänger stört, ist eine Vermutung. Ein Versuch mit drei bis fünf Studierenden, die ohne Hilfe einen Einfeldträger
  rechnen, zeigt es schnell, am besten vor Stufe 2.

Eine **kleinere Alternative** ohne zweiten Modus: nur Lagerbilder und selten gebrauchte Blöcke in den Dialogen zum Aufklappen. Das nützt allen
und braucht keine Erkennung, lässt aber alle Register stehen.

# Entscheidungen

Der Nutzer hat am 30.12.2026 entschieden: Nr. 5 (Stufe A), Nr. 7 (nur die Anzeige) und Nr. 8 (Federgelenke bleiben im Baustein). Die übrigen Punkte sind in Stufe 1
nach der Empfehlung umgesetzt; Nr. 3 und 4 wirken erst mit den Dialogen (Stufe 2).

Seit V4.12.0 gehört die Unstetigkeit zu den Einflusslinien. Das Spannschloss ist immer sichtbar (V4.13.0): Es gehört zur Aussteifung, z. B. bei Hallen (Nutzer 30.12.2026).

| Nr. | Frage | Empfehlung |
|:---:|:----------------------------------------------|:------------------------------------------|
| 1 | Auswahl mit Stufen und Bausteinen oder kleinere Alternative? | Stufen und Bausteine (Idee des Nutzers) |
| 2 | Name in der App | „Funktionsumfang“ |
| 3 | Lastfälle in Stufe A | nur einer |
| 4 | Gelenke im Stab-Dialog | ja, Gerberträger und Dreigelenkrahmen gehören zum ersten Stoff |
| 5 | Federn am Lager, Temperatur und Stützensenkung | entschieden (Nutzer 30.12.2026): in Stufe A |
| 6 | Voreinstellung für neue Nutzer | entschieden (Nutzer 30.12.2026): Stufe A, für bisherige Nutzer alle Funktionen |
| 7 | Bestimmt die Auswahl nur die Anzeige? | ja, gerechnet wird, was im Tab Haupt steht |
| 8 | Die zusätzlichen Bausteine Einflusslinien, Bauzustände und Vorspannung, Bettung und Federgelenke | alle drei, sonst hätten diese Funktionen keinen Platz |
