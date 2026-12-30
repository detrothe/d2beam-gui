---
title: "Entwurf: Einsteigermodus"
subtitle: "Stand 30. Dezember 2026 (V4.9.2) – nichts umgesetzt, Entscheidungen des Nutzers offen"
lang: de
---

# Ziel

Wer zum ersten Mal einen Einfeldträger rechnen will, soll nur sehen, was er dafür braucht: Knoten, Stäbe, Lager, Lasten,
Schnittgrößen und die Biegelinie. Alles andere bleibt im Programm und ist mit einem Klick da.

**Drei Grundsätze**

1. **Nur die Anzeige ändert sich.** Der Rechenkern, die Dateien und die Ergebnisse sind in beiden Ansichten gleich.
2. **Nichts wirkt unsichtbar.** Was das Ergebnis beeinflusst, darf nie versteckt sein. Enthält ein System etwas, das der
   Einsteigermodus nicht zeigt, sagt d2beam das und bietet die volle Ansicht an.
3. **Jederzeit umschaltbar**, ohne neue Rechnung und ohne Verlust von Eingaben.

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

# Was man im Einsteigermodus sieht

## Register

| Register | Einsteiger | Bemerkung |
|:-----------------|:----------:|:------------------------------------------------|
| Haupt, System, Ergebnisse, Querschnitte | ja | |
| Ausdruck | ja | Tabellen und PDF für die Hausübung |
| Info, ꔷꔷꔷ | ja | Hilfe und Einstellungen, auch der Schalter für die Ansicht |
| Kombinationen | nein | siehe „Lastfälle“ |
| Pro, Tabellen | nein | |
| Vorverformungen, Dynamik | nein | kommen nur mit Th. II. O. bzw. Dynamik |

Es bleiben 7 statt 10 Register.

## Tab Haupt

Sichtbar bleiben Datei-Knöpfe, Projekttext, **Eingabe prüfen** und **Rechnen**. Die vier Auswahlfelder entfallen, gerechnet wird statisch, linear
und nach Theorie I. Ordnung. Darunter steht eine Zeile: „Einsteigermodus: statisch, Theorie I. Ordnung. *Alle Funktionen zeigen*“.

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

Empfehlung: a). Wer Lastfälle braucht, ist über den Einstieg hinaus.

# Wenn ein System mehr enthält

Das ist der wichtigste Teil. Beispiel: Du verteilst eine Datei mit Bettung, ein Studierender öffnet sie im Einsteigermodus. Ohne Hinweis sieht er
ein Moment, das zu seiner Handrechnung nicht passt, und findet die Ursache nicht.

- Eine Funktion `mehr_als_einfach()` geht das System durch und liefert eine Liste der Dinge, die der Einsteigermodus nicht zeigt, zum Beispiel
  „Bettung an Stab 2“, „Theorie II. Ordnung“, „2 Lastfälle“.
- Sie läuft nach dem **Einlesen** einer Datei, nach dem Laden der letzten Eingabe, beim **Umschalten** auf den Einsteigermodus und vor jedem **Rechnen**.
- Ist die Liste nicht leer, zeigt d2beam dieses System in der **vollen Ansicht** und nennt den Grund. Die gewählte Einstellung bleibt gespeichert und gilt beim
  nächsten einfachen System wieder.

Man kann also nie mit einem System im Einsteigermodus arbeiten, das versteckte Eigenschaften hat. Das macht auch die Dialoge sicher: Sie dürfen Felder
ausblenden, weil diese immer den Standardwert haben.

Damit eine neue Funktion nicht vergessen wird, muss die Liste an **einer** Stelle stehen, zusammen mit der Liste der ausgeblendeten Elemente.

# Umschalten

- **Willkommen-Dialog:** Dort wählt man „Einsteiger“ oder „alle Funktionen“.
- **Tab ꔷꔷꔷ:** Auswahl „Ansicht“.
- **Tab Haupt:** der Link „Alle Funktionen zeigen“.

Die Voreinstellung bleibt **alle Funktionen**. Wer d2beam schon benutzt, merkt nichts, und die Regression läuft unverändert.

Die Wahl wird sofort im localStorage gespeichert (`ansicht`), nicht in der Datei: Sie gehört zur Person, nicht zum System. Der Löschen-Knopf leert den localStorage weiterhin
komplett, danach gelten wieder alle Funktionen.

Zusätzlich möglich: ein Link `?ansicht=einfach`, mit dem du die App für ein erstes Semester gleich passend verteilst.

# Umsetzung

- Neues Zustandsmodul `ansicht_zustand.ts` mit `export let einsteiger` und `set_einsteiger(...)`, ohne Importe aus der Oberfläche. So entstehen keine
  neuen Wechselimporte.
- Register, Zeilen und Knöpfe im Shadow Root von `dr-haupt`: in `tabs_sichtbarkeit()`. Achtung: Dort setzen schon Einflusslinien und Dynamik `hidden` und `disabled`.
  Jede Bedingung muss beide Fälle in **einem** Ausdruck berücksichtigen, sonst schaltet die eine Regel wieder ein, was die andere ausblendet.
- Dialoge haben eigene Shadow Roots. Sie bekommen beim Öffnen das Attribut `einfach`, ausgeblendet wird per CSS mit der Klasse `nur_voll`.
- Knöpfe der Leiste (`cad_buttons.ts`) entstehen per DOM: Beschriftung als `<span>`, sichtbar nur im Einsteigermodus. Danach `cad_boxen_platzieren()`, weil die Leiste
  breiter wird.
- Tastenkürzel und Kontextmenüs dürfen keine ausgeblendeten Dialoge öffnen.
- Neue Texte in allen fünf Sprachen, Kurzdokus ergänzen.

| Stufe | Inhalt | für sich nutzbar |
|:-----:|:------------------------------------------------------------|:------:|
| 1 | Schalter, Register, Tab Haupt, Werkzeugleiste mit Text, Bedienfeld, `mehr_als_einfach()` | ja |
| 2 | Dialoge Stab, Lager, Lasten, Querschnitt, neue Eingabe | ja |
| 3 | Lagerbilder, Auswahl im Willkommen-Dialog, Link mit `?ansicht=einfach` | ja |
| 4 | Tutorial „Erste Schritte“: Einfeldträger in wenigen Minuten, geschrieben für den Einsteigermodus | ja |

`mehr_als_einfach()` gehört in Stufe 1, nicht später: Ohne sie wäre schon die erste Stufe nicht sicher. In Stufe 1 bleiben die Dialoge vollständig, dort eingegebene
Besonderheiten schalten deshalb beim nächsten Rechnen auf die volle Ansicht um.

**Prüfung:** volle Regression mit der Voreinstellung (unverändert 4586 Prüfungen). Dazu headless in Chrome: dieselben einfachen Systeme in beiden Ansichten mit
gleichen Ergebnissen; je eine Datei mit Bettung, Feder, Th. II. O., zwei Lastfällen, Einflusslinie und Vorspannung muss die volle Ansicht mit dem richtigen Grund
öffnen; Umschalten vor und nach dem Rechnen, Undo/Redo, 390 px Breite, fünf Sprachen.

# Was dagegen spricht

- **Dauerhafter Aufwand:** Jede neue Funktion braucht künftig die Entscheidung „auch für Einsteiger?“ und einen Eintrag in der Liste.
- **Anleitungen:** Videos, Kurzdokus und Tutorials zeigen die volle Ansicht. Wer im Einsteigermodus einem Tutorial folgt, findet die Knöpfe nicht. Die Tutorials
  brauchen einen Satz dazu.
- **Ob es hilft, ist nicht belegt.** Dass die Fülle Anfänger stört, ist eine Vermutung. Ein Versuch mit drei bis fünf Studierenden, die ohne Hilfe einen Einfeldträger
  rechnen, zeigt es schnell, am besten vor Stufe 2.

Eine **kleinere Alternative** ohne zweiten Modus: nur die beschrifteten Knöpfe, Lagerbilder und selten gebrauchte Blöcke in den Dialogen zum Aufklappen. Das nützt allen
und braucht keine Erkennung, lässt aber alle Register stehen.

# Offene Entscheidungen

| Nr. | Frage | Empfehlung |
|:---:|:----------------------------------------------|:------------------------------------------|
| 1 | Einsteigermodus oder kleinere Alternative? | Modus, aber Stufe 1 zuerst erproben |
| 2 | Name in der App | „Ansicht: einfach / alle Funktionen“, „Einsteiger“ klingt für manche abwertend |
| 3 | Lastfälle | nur einer |
| 4 | Gelenke im Stab-Dialog | ja, Gerberträger und Dreigelenkrahmen gehören zum ersten Stoff |
| 5 | Temperatur und Stützensenkung | nein |
| 6 | Voreinstellung für neue Nutzer | alle Funktionen, Wahl im Willkommen-Dialog |
| 7 | Beschriftete Knöpfe auch in der vollen Ansicht | als Einstellung, voreingestellt aus |
