---
title: "Entwurf: Funktionsumfang wählen (Einsteigermodus)"
subtitle: "Stand 30. Dezember 2026 (V4.9.2) – nichts umgesetzt, Entscheidungen des Nutzers offen"
lang: de
---

# Ziel

Wer zum ersten Mal einen Einfeldträger rechnen will, soll nur sehen, was er dafür braucht: Knoten, Stäbe, Lager, Lasten,
Schnittgrößen und die Biegelinie. Alles andere bleibt im Programm und ist mit einem Klick da.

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
| B: wie A, mit Kombinationen | Lastfälle, Register Kombinationen |
| C: wie B, dazu Th. II. Ordnung | Auswahl der Ordnung, Vorverformungen, Knickfigur, Rubin-Stab |

**Bausteine** (beliebig viele ankreuzen):

| Baustein | zeigt | setzt voraus |
|:--------------------------|:--------------------------------------------------------|:-----------:|
| Dynamik | dynamische Berechnungsarten, Erdbeben, Massen, Register Dynamik | – |
| Material nichtlinear | Auswahl Material, Federkennlinien, Stäbe nur Zug oder nur Druck | B |
| Schichtenquerschnitte | Bernoulli-Stäbe, Schichtenquerschnitte, Bewehrung | – |
| Einflusslinien | Berechnungsart, Knopf Einflusslinie | – |
| Bauzustände und Vorspannung | Bauablauf, Kriechen und Schwinden, Spannglieder | B |
| Federn und Bettung | Federn am Lager und am Gelenk, Bettung, starre Enden | – |
| Temperatur und Stützensenkung | Elementlast Temperatur, Knotenverformungen | – |

Die ersten drei Bausteine und die Stufen stammen vom Nutzer, die übrigen vier sind Vorschläge, damit alles Vorhandene einen Platz hat.
Wer einen Baustein ankreuzt, der B voraussetzt, bekommt B automatisch dazu. „Alle Funktionen“ heißt: C und alle Bausteine. Ein Knopf wählt das mit einem Klick.

**Die Auswahl bestimmt nur, was man sieht, nicht, wie gerechnet wird.** In Stufe C rechnet d2beam also weiter nach Th. I. Ordnung, bis man im Tab Haupt umschaltet. Sonst
würde ein Häkchen im Startdialog das Ergebnis ändern, und ein Vergleich zwischen Th. I. und II. Ordnung würde umständlich.

# Ausgangslage

Bei einer neuen statischen Berechnung nach Theorie I. Ordnung sieht man heute:

| Ort | heute |
|:-----------------|:------------------------------------------------------------|
| Register | 10 (ohne Vorverformungen und Dynamik, die schon bei Bedarf kommen) |
| Tab Haupt | 4 Auswahlfelder: Berechnungsart, Ordnung, Material, Bauzustände |
| Tab System | 16 Symbole ohne Text, dazu die Boxen für Querschnitt und Stabtyp |
| Dialog Stab | 6 Blöcke: Querschnitt, Art, Gelenke mit Federn, starre Enden, Bettung mit Bodenkennwerten, Elementteilung |
| Dialog Elementlasten | 7 Arten, davon braucht der Anfänger 2 |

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
und nach Theorie I. Ordnung. Darunter steht eine Zeile: „Umfang: linear elastisch, Th. I. Ordnung. *ändern*“.

## Tab System

| Symbol | Einsteiger |
|:--------------------------------------------------|:----------:|
| rückgängig, wiederholen, löschen, auswählen | ja |
| Knoten, Stab, Lager, Knotenlast, Elementlast | ja, **mit Text** |
| Ansicht zurücksetzen, Kurzanleitung, Rechnen | ja, Rechnen mit Text |
| Knoten bearbeiten | nein (Voraussetzung prüfen: Koordinaten müssen über „auswählen“ änderbar sein) |
| Knotenverformung, Einstellungen, weitere Werkzeuge | nein |
| Box Querschnitt | ja |
| Box Stabtyp | nein, neue Stäbe sind Timoshenko-Stäbe bzw. Fachwerkstäbe |

Es bleiben 12 Symbole. Sechs davon bekommen eine kurze Beschriftung („Knoten“, „Stab“, „Lager“, „Knotenlast“, „Stablast“, „Rechnen“). Für einen
Anfänger hilft das wahrscheinlich mehr als das Ausblenden selbst. Bei schmalen Fenstern fällt der Text wieder weg.

## Dialoge

| Dialog | sichtbar | ausgeblendet |
|:------------------|:-------------------------------|:------------------------------------------|
| neue Eingabe | Stabwerk oder Fachwerk | Stabtyp, Berechnungsart |
| Stab | Querschnitt, Gelenke (Häkchen) | Art, Kennlinien, starre Enden, Bettung, Elementteilung, Bewehrung |
| Lager | starr in x, z und φ, Drehung | Federkonstanten, nichtlineare Federn |
| Knotenlast | Px, Pz, My | Winkel, Lastfall |
| Elementlasten | Strecken- und Einzellasten | Temperatur, Vorspannung, Spannschloss, Vorverformung, Unstetigkeit, Lastfall |
| Querschnitt | Rechteck, Werte, Profil, E-Modul, Wichte, Schubfaktor | TQ, Polygon, Kriechen, Faktor Dehnsteifigkeit |

Im Tab Querschnitte entfallen Norm, Schichtenquerschnitte, Bewehrungssätze, Spannglieder und Federn.

Beim **Lager** wären Bilder zum Antippen (Festlager, verschiebliches Lager, Einspannung) am anschaulichsten, die Häkchen darunter zeigen, was das
Bild bedeutet. Das nützt auch in der vollen Ansicht.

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
  „Federn und Bettung: Bettung an Stab 2“ oder „Stufe B: 2 Lastfälle“.
- Sie läuft nach dem **Einlesen** einer Datei, nach dem Laden der letzten Eingabe, beim **Verkleinern** des Umfangs und vor jedem **Rechnen**.
- Fehlt etwas, schaltet d2beam **genau diese Bausteine** für das System dazu und nennt den Grund. Die gespeicherte Auswahl bleibt und gilt beim nächsten
  System wieder.

Man kann also nie mit einem System im Einsteigermodus arbeiten, das versteckte Eigenschaften hat. Das macht auch die Dialoge sicher: Sie dürfen Felder
ausblenden, weil diese immer den Standardwert haben.

Damit eine neue Funktion nicht vergessen wird, muss die Liste an **einer** Stelle stehen, zusammen mit der Liste der ausgeblendeten Elemente.

# Umschalten

- **Willkommen-Dialog:** Eine Zeile zeigt den aktuellen Umfang mit dem Knopf „ändern“, zum Beispiel „Umfang: alle Funktionen“. Der Knopf öffnet den neuen Dialog. Die Auswahl
  selbst steht nicht im Willkommen-Dialog, sonst müsste jeder bei jedem Start zehn Zeilen lesen.
- **Dialog Funktionsumfang:** oben die drei Stufen als Radioknöpfe, darunter die Bausteine als Häkchen, unten „alle Funktionen“, „ok“ und „Abbrechen“.
- **Tab ꔷꔷꔷ und Tab Haupt:** Derselbe Dialog ist auch dort erreichbar, weil man den Willkommen-Dialog abschalten kann.

Die Voreinstellung bleibt **alle Funktionen**. Wer d2beam schon benutzt, merkt nichts, und die Regression läuft unverändert.

Die Wahl wird sofort im localStorage gespeichert (`umfang`), nicht in der Datei: Sie gehört zur Person, nicht zum System. Der Löschen-Knopf leert den localStorage weiterhin
komplett, danach gelten wieder alle Funktionen.

Zusätzlich möglich: ein Link `?umfang=A`, mit dem du die App für ein erstes Semester gleich passend verteilst.

# Umsetzung

- Neues Zustandsmodul `umfang_zustand.ts` mit Stufe und Bausteinen und `set_umfang(...)`, ohne Importe aus der Oberfläche. So entstehen keine
  neuen Wechselimporte.
- Register, Zeilen und Knöpfe im Shadow Root von `dr-haupt`: in `tabs_sichtbarkeit()`. Achtung: Dort setzen schon Einflusslinien und Dynamik `hidden` und `disabled`.
  Jede Bedingung muss beide Fälle in **einem** Ausdruck berücksichtigen, sonst schaltet die eine Regel wieder ein, was die andere ausblendet.
- Dialoge haben eigene Shadow Roots. Sie bekommen beim Öffnen je Baustein ein Attribut, ausgeblendet wird per CSS mit Klassen wie `nur_bettung`.
- Knöpfe der Leiste (`cad_buttons.ts`) entstehen per DOM: Beschriftung als `<span>`, sichtbar nur im Einsteigermodus. Danach `cad_boxen_platzieren()`, weil die Leiste
  breiter wird.
- Tastenkürzel und Kontextmenüs dürfen keine ausgeblendeten Dialoge öffnen.
- Neue Texte in allen fünf Sprachen, Kurzdokus ergänzen.

| Stufe | Inhalt | für sich nutzbar |
|:-----:|:------------------------------------------------------------|:------:|
| 1 | Dialog Funktionsumfang, Zeile im Willkommen-Dialog, Register, Tab Haupt, Werkzeugleiste mit Text, Bedienfeld, `benoetigter_umfang()` | ja |
| 2 | Dialoge Stab, Lager, Lasten, Querschnitt, neue Eingabe | ja |
| 3 | Lagerbilder, Link mit `?umfang=A` | ja |
| 4 | Tutorial „Erste Schritte“: Einfeldträger in wenigen Minuten, geschrieben für Stufe A | ja |

`benoetigter_umfang()` gehört in Stufe 1 der Umsetzung, nicht später: Ohne sie wäre schon der erste Schritt nicht sicher. Solange die Dialoge noch vollständig sind,
schalten dort eingegebene Besonderheiten beim nächsten Rechnen den passenden Baustein dazu.

**Prüfung:** volle Regression mit der Voreinstellung (unverändert 4586 Prüfungen). Dazu headless in Chrome: dieselben einfachen Systeme in Stufe A und mit allen Funktionen mit
gleichen Ergebnissen; je eine Datei mit Bettung, Feder, Th. II. O., zwei Lastfällen, Einflusslinie und Vorspannung muss in Stufe A genau den passenden Baustein mit dem richtigen Grund
dazuschalten. Kombinationen von Bausteinen stichprobenweise; Umschalten vor und nach dem Rechnen, Undo/Redo, 390 px Breite, fünf Sprachen.

# Was dagegen spricht

- **Dauerhafter Aufwand:** Jede neue Funktion braucht künftig die Entscheidung, zu welcher Stufe oder welchem Baustein sie gehört, und einen Eintrag in der Liste.
- **Mehr Fälle als bei einem Schalter:** Drei Stufen und sieben Bausteine ergeben viele Kombinationen, die nicht alle geprüft werden können. Darum darf jeder Baustein nur seine
  eigenen Elemente ein- und ausblenden.
- **Anleitungen:** Videos, Kurzdokus und Tutorials zeigen die volle Ansicht. Wer im Einsteigermodus einem Tutorial folgt, findet die Knöpfe nicht. Die Tutorials
  brauchen einen Satz dazu.
- **Ob es hilft, ist nicht belegt.** Dass die Fülle Anfänger stört, ist eine Vermutung. Ein Versuch mit drei bis fünf Studierenden, die ohne Hilfe einen Einfeldträger
  rechnen, zeigt es schnell, am besten vor Stufe 2.

Eine **kleinere Alternative** ohne zweiten Modus: nur die beschrifteten Knöpfe, Lagerbilder und selten gebrauchte Blöcke in den Dialogen zum Aufklappen. Das nützt allen
und braucht keine Erkennung, lässt aber alle Register stehen.

# Offene Entscheidungen

| Nr. | Frage | Empfehlung |
|:---:|:----------------------------------------------|:------------------------------------------|
| 1 | Auswahl mit Stufen und Bausteinen oder kleinere Alternative? | Stufen und Bausteine (Idee des Nutzers) |
| 2 | Name in der App | „Funktionsumfang“ |
| 3 | Lastfälle in Stufe A | nur einer |
| 4 | Gelenke im Stab-Dialog | ja, Gerberträger und Dreigelenkrahmen gehören zum ersten Stoff |
| 5 | Temperatur und Stützensenkung in Stufe A | nein, eigener Baustein |
| 6 | Voreinstellung für neue Nutzer | alle Funktionen |
| 7 | Beschriftete Knöpfe auch in der vollen Ansicht | als Einstellung, voreingestellt aus |
| 8 | Bestimmt die Auswahl nur die Anzeige? | ja, gerechnet wird, was im Tab Haupt steht |
| 9 | Die vier zusätzlichen Bausteine | alle vier, sonst hätten diese Funktionen keinen Platz |
