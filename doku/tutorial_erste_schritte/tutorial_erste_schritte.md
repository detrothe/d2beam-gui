---
title: "Erste Schritte mit d2beam"
lang: de
---

# Worum geht es?

Du gibst deinen ersten Träger in d2beam ein, lässt ihn rechnen und vergleichst das Ergebnis mit der Handrechnung. Vorkenntnisse in
d2beam brauchst du nicht. Von der Statik solltest du Auflagerkräfte und Schnittgrößen am Einfeldträger kennen.

**Die Aufgabe:** Ein Einfeldträger mit der Länge $L = 6$ m trägt eine Gleichlast $q = 10$ kN/m. Links liegt er auf einem Festlager,
rechts auf einem verschieblichen Lager. Gesucht sind die Auflagerkräfte, die Querkraft, das Moment und die Durchbiegung.

So sieht der fertige Träger in d2beam aus:

![Der Einfeldträger, den du gleich eingibst](bilder/app/system.png){width=100%}

## Diese Knöpfe brauchst du

| Knopf | Name | Wozu? |
|:------:|:----------------|:----------------------------------------------|
| ![](bilder/knoepfe/stab.png){height=0.7cm} | Stab | Stab zeichnen |
| ![](bilder/knoepfe/lager.png){height=0.7cm} | Lager | Lager an einen Knoten setzen |
| ![](bilder/knoepfe/elementlast.png){height=0.7cm} | Elementlast | Last auf einen Stab setzen |
| ![](bilder/knoepfe/rechnen_aktiv.png){height=0.7cm} | Rechnen | System berechnen |
| ![](bilder/knoepfe/esc.png){height=0.7cm} | esc | laufende Eingabe beenden |
| ![](bilder/knoepfe/select.png){height=0.7cm} | Auswählen | Stab, Lager oder Last nachträglich ändern |
| ![](bilder/knoepfe/loeschen.png){height=0.7cm} | Löschen | Stab, Lager oder Last löschen |
| ![](bilder/knoepfe/undo.png){height=0.7cm} | Rückgängig | letzten Schritt zurücknehmen |

Alle stehen im Tab **System**. Fährst du mit der Maus über einen Knopf, siehst du, was er macht. Auf dem Tablet hältst du ihn dafür
länger gedrückt.

> **Merke dir für jede Eingabe:** Knopf drücken, in die Zeichnung klicken, **esc** drücken. Solange ein Knopf rot ist, läuft seine
> Eingabe noch. Neben **esc** steht, was d2beam gerade von dir erwartet.

# Den Träger eingeben

## Schritt 1: Ein neues System beginnen

Öffne d2beam mit diesem Link: [d2beam-gui.statikverstehen.de/?umfang=A](https://d2beam-gui.statikverstehen.de/?umfang=A).
Er stellt den **Funktionsumfang** auf die kleinste Stufe, dann siehst du nur das, was du hier brauchst. Mehr Funktionen schaltest du
später mit **ändern** wieder ein.

Hast du das Tutorial aus dem Willkommensdialog von d2beam geöffnet, geht es auch ohne den Link: Drück dort beim Funktionsumfang auf
**ändern** und wähl „linear elastisch, Th. I. Ordnung“.

![Willkommensdialog](bilder/app/willkommen.png){width=75%}

Klick auf **Neues System**. Im nächsten Dialog ist **Stabwerk** schon ausgewählt, also drückst du nur noch **ok**.

![Dialog für ein neues System](bilder/app/neue_eingabe.png){width=60%}

d2beam wechselt in den Tab **System**. Du siehst ein Raster mit 1 m Abstand und den Nullpunkt mit den Achsen $x$ (nach rechts) und $z$
(nach unten).

Oben rechts neben den Knöpfen steht **Rechteck**. Das ist der Querschnitt für deinen Stab: 30 cm breit, 40 cm hoch, mit dem
E-Modul 30000 MN/m². Du kannst ihn im Tab **Querschnitte** ändern, für dieses Beispiel lässt du ihn so.

## Schritt 2: Den Stab zeichnen

1. Drück den Knopf **Stab**.
2. Klick auf den Nullpunkt. Dort beginnt der Stab.
3. Fahr mit der Maus nach rechts bis zum sechsten Rasterpunkt. Klick, sobald dort das blaue Quadrat erscheint.
4. Drück **esc**.

![Das blaue Quadrat zeigt den Rasterpunkt, den d2beam nimmt.](bilder/app/stab.png){width=100%}

Du musst nicht genau treffen. Die angezeigte Länge gehört zum Fadenkreuz, darum steht dort 5,85 m. Beim Klick nimmt d2beam den
Rasterpunkt mit dem blauen Quadrat, und der Stab wird genau 6 m lang.

> **Mit dem Finger:** Das Fadenkreuz steht neben deinem Finger, damit du es sehen kannst. Setz den Finger auf, schieb das Fadenkreuz an
> die richtige Stelle und heb den Finger ab. Das Abheben ist der Klick.

## Schritt 3: Die Lager setzen

1. Drück den Knopf **Lager**, tipp auf das Bild **Festlager** und drück **ok**.
2. Klick auf das linke Ende des Stabes.
3. Drück **esc**.

![Dialog für das Lager](bilder/app/lager.png){width=50%}

Die Häkchen unter den Bildern zeigen, was das Lager festhält: Beim Festlager sind es die Verschiebungen in $x$ und $z$, die Verdrehung
$\varphi$ bleibt frei.

Für das rechte Lager machst du dasselbe noch einmal, diesmal mit dem Bild **horizontal verschieblich** und einem Klick auf das rechte Ende.
Es hält nur in $z$. Die Lücke zwischen Dreieck und Strich zeigt, dass es sich seitlich bewegen kann.

## Schritt 4: Die Last aufbringen

1. Drück den Knopf **Elementlast**. **Streckenlasten** ist schon gewählt.
2. Gib bei $p_a$ (Anfang) und $p_e$ (Ende) jeweils `10` ein und drück **ok**.
3. Klick irgendwo auf den Stab.
4. Drück **esc**.

![Dialog für die Streckenlast](bilder/app/last.png){width=42%}

Die Felder $x_a$ und $x_e$ lässt du, wie sie sind, dann wirkt die Last auf der ganzen Länge. Eine positive Last „senkrecht auf Stab“
zeigt bei diesem Stab nach unten.

Vergleich deinen Träger jetzt mit dem Bild am Anfang. Sieht etwas anders aus, nimm den Schritt mit **Rückgängig** zurück und mach ihn neu.

# Rechnen und vergleichen

## Schritt 5: Von Hand rechnen

Rechne zuerst selbst, dann weißt du, was herauskommen muss. Aus der Symmetrie folgen die Auflagerkräfte

$$
A = B = \frac{q\,L}{2} = \frac{10\cdot 6}{2} = 30\ \text{kN} .
$$

Die Querkraft beginnt links mit $+30$ kN und endet rechts mit $-30$ kN. In Feldmitte ist sie null, dort ist das Moment am größten:

$$
\max M = \frac{q\,L^2}{8} = \frac{10\cdot 6^2}{8} = 45\ \text{kNm} .
$$

Für die Durchbiegung brauchst du die Biegesteifigkeit des Rechtecks:

$$
I = \frac{b\,h^3}{12} = \frac{0{,}30\cdot 0{,}40^3}{12} = 0{,}0016\ \text{m}^4 , \qquad
EI = 30\cdot 10^6\cdot 0{,}0016 = 48000\ \text{kNm}^2 ,
$$

$$
\max w = \frac{5\,q\,L^4}{384\,EI} = \frac{5\cdot 10\cdot 6^4}{384\cdot 48000} = 0{,}00352\ \text{m} = 3{,}52\ \text{mm} .
$$

## Schritt 6: Mit d2beam rechnen

Drück den blauen Knopf **Rechnen**. d2beam wechselt in den Tab **Ergebnisse** und zeigt die Last und die Auflagerkräfte:

![Last und Auflagerkräfte](bilder/app/nach_rechnen.png){width=100%}

An beiden Lagern stehen 30 kN, wie in der Handrechnung. Waagerecht wirkt nichts, darum steht am linken Lager zusätzlich 0,0 kN.

Was du sehen möchtest, wählst du links im **Bedienfeld**. Setz die Häkchen bei **Beschriftung** und **Moment**:

![Momentenlinie](bilder/app/moment.png){width=100%}

Das Moment ist eine Parabel mit 45 kNm in Feldmitte. Die gestrichelte Linie am Stab ist die **gestrichelte Faser**. Ein positives
Moment erzeugt dort Zug. Es wird auf dieser Seite gezeichnet und ist blau, negative Werte sind rot.

Nimm das Häkchen bei **Moment** weg und setz es bei **Querkraft**:

![Querkraftlinie](bilder/app/querkraft.png){width=100%}

Mit dem Häkchen bei **Verformungen** siehst du die Biegelinie. Sie ist stark vergrößert, in Wirklichkeit biegt sich der Träger nur um
3,5 mm durch:

![Biegelinie](bilder/app/verformung.png){width=100%}

## Schritt 7: Die Zahlen ablesen

Genauere Werte stehen im Tab **Ausdruck**. Die Schnittgrößen findest du unten in der Tabelle „Stabschnittgrößen und lokale Verformungen“:

![Schnittgrößen und Durchbiegung entlang des Stabes](bilder/app/tabelle_schnitt.png){width=80%}

In der Spalte $w_{zL}$ steht die Durchbiegung.

| | von Hand | d2beam |
|:-----------------------------|----------:|----------:|
| Auflagerkräfte $A = B$ [kN] | 30 | 30,00 |
| $\max M$ [kNm] | 45 | 45,00 |
| $\max w$ [mm] | 3,52 | 3,516 |

Den Träger ohne Eintippen gibt es auch als Datei: [einfeldtraeger.d2beam](beispiele/einfeldtraeger.d2beam). Öffnen und speichern kannst du
Dateien im Tab **Haupt**.

# Den Träger verändern

## Schritt 8: Eine Einzellast dazu

In Feldmitte kommt eine Einzellast $F = 20$ kN dazu.

1. Geh zurück in den Tab **System** und drück **Elementlast**.
2. Wähl **Einzellasten** und gib $x = 3$ und $P_z = 20$ ein.
3. Drück **ok**, klick auf den Stab und drück **esc**.

![Dialog für die Einzellast](bilder/app/einzellast.png){width=40%}

Überleg dir vor dem Rechnen, was herauskommt. Die Anteile aus beiden Lasten darfst du addieren:

$$
\max M = \frac{q\,L^2}{8} + \frac{F\,L}{4} = 45 + \frac{20\cdot 6}{4} = 75\ \text{kNm} , \qquad A = B = 30 + 10 = 40\ \text{kN} .
$$

Drück **Rechnen**:

![Momentenlinie mit Gleichlast und Einzellast](bilder/app/moment_2.png){width=100%}

Unter der Einzellast hat die Momentenlinie jetzt einen Knick. Die Durchbiegung wächst auf

$$
\max w = 3{,}516 + \frac{F\,L^3}{48\,EI} = 3{,}516 + 1{,}875 = 5{,}391\ \text{mm} .
$$

Diesen Wert findest du auch im Tab **Ausdruck**.
Im Ausdruck teilt d2beam den Stab an der Einzellast in die Abschnitte 1.1 und 1.2.

Auch dieser Träger liegt als Datei bereit: [einfeldtraeger_einzellast.d2beam](beispiele/einfeldtraeger_einzellast.d2beam).

## Schritt 9: Wenn ein Lager nicht stimmt

Nimm die Einzellast mit **Rückgängig** wieder weg und mach absichtlich einen Fehler:

1. Drück **Auswählen** und klick auf das **Dreieck** des linken Lagers.
2. Tipp im Dialog auf **horizontal verschieblich** und drück **ok**, danach **esc**.
3. Drück **Rechnen**.

![d2beam zeigt, wie sich der Träger bewegen kann.](bilder/app/kinematisch.png){width=100%}

Jetzt hält kein Lager den Träger waagerecht fest. Ein solches System heißt **kinematisch**, und d2beam zeigt dir die mögliche
Bewegung. Das gilt auch, wenn keine waagerechte Last wirkt. Schließ den Dialog mit **ok** und nimm die Änderung mit **Rückgängig** zurück.

## Selbst ausprobieren

Ändere das linke Lager mit **Auswählen** in eine **Einspannung** und rechne wieder nur mit der Gleichlast. Danach löschst du das rechte Lager, dann hast du
einen Kragträger. Schätz vorher ab, wie sich das Moment verändert.

| System mit $q = 10$ kN/m | $M$ an der Einspannung [kNm] | größtes Feldmoment [kNm] | $A$ links [kN] | $B$ rechts [kN] |
|:-----------------------------|----------:|----------:|----------:|----------:|
| Einfeldträger | – | 45,00 | 30,0 | 30,0 |
| links eingespannt, rechts verschieblich | −45,00 | 25,31 | 37,5 | 22,5 |
| Kragträger | −180,00 | – | 60,0 | – |

Der Kragträger biegt sich am freien Ende um $q L^4/(8\,EI) = 33{,}75$ mm durch, fast zehnmal so viel wie der Einfeldträger.

# Wenn etwas nicht klappt

| Was passiert? | Was hilft? |
|:-------------------------------------|:-------------------------------------------------|
| Ein Klick macht etwas anderes, als du willst. | Ein Knopf ist noch rot. Drück **esc**. |
| Der Stab ist zu lang oder zu kurz. | **Rückgängig**, dann neu zeichnen und auf das blaue Quadrat achten. |
| Das Lager lässt sich nicht setzen. | Lager gehen nur an Stabenden und anderen Knoten. Zeichne zuerst den Stab. |
| Last oder Lager haben falsche Werte. | **Auswählen** und das Lager oder die Last anklicken. |
| Die Zeichnung ist verschoben. | Den Knopf „Ansicht zurücksetzen“ drücken. |
| d2beam meldet „kinematisch“. | Prüf die Lager wie in Schritt 9. |

# Wie geht es weiter?

- Brauchst du mehrere Lastfälle, Theorie II. Ordnung oder Einflusslinien, dann klick im Tab **Haupt** beim Funktionsumfang auf **ändern**.
- Die **Kurzdokumentation** im Tab **Info** erklärt alle Knöpfe und Dialoge.
- Im [Tutorial Kinematische Systeme](Tutorial_Kinematik_deutsch.html) lernst du, wie du fehlende Lager und falsche Gelenke findest.
- Im [Tutorial Einflusslinien](Tutorial_Einflusslinien_deutsch.html) wandert eine Last über den Träger.
