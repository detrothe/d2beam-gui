---
title: "Einflusslinien – ein Tutorial für d2beam"
lang: de
---

# Worum geht es?

Ein Fahrzeug fährt über eine Brücke, ein Kran über seinen Träger, Menschen stehen mal in diesem, mal in jenem Raum. Wo muss die
Last stehen, damit das Moment an einer bestimmten Stelle am größten wird? Du könntest viele Laststellungen durchrechnen und
vergleichen. Mit einer **Einflusslinie** siehst du die Antwort auf einen Blick.

Dieses Tutorial zeigt dir an vier Beispielen, wie du

1. eine Einflusslinie **liest** und sie von der Momentenlinie unterscheidest,
2. Einflusslinien in d2beam **eingibst** und mit einer Handrechnung kontrollierst,
3. mit ihnen die **ungünstigste Stellung** von Gleichlast und Lastzug findest,
4. Einflusslinien für **Verformungen** verwendest.

Die Beispiele sind ein Einfeldträger, ein Durchlaufträger, ein Rahmen und ein Fachwerkträger.

Du brauchst dafür Grundkenntnisse in d2beam (Knoten, Stäbe und Lager eingeben) und die Gleichgewichtsbedingungen aus der Statik.
Die Theorie steht im Theorie-Handbuch in Kapitel 23.

> **Funktionsumfang:** d2beam zeigt am Anfang nur, was man für die lineare Statik braucht. Klick im Register **Haupt** beim
> Funktionsumfang auf **ändern** und wähle dort den Baustein **Einflusslinien**. Öffnest du eine der Beispieldateien,
> blendet d2beam das Nötige von selbst ein.

## Zwei Linien, die leicht verwechselt werden

| | Momentenlinie | Einflusslinie für ein Moment |
|:-------------|:------------------------|:------------------------|
| Die Last | steht fest | wandert über das System |
| Die Stelle, an der du das Moment suchst | wandert | steht fest |
| Die Ordinate an der Stelle $s$ ist | das Moment **an der Stelle** $s$ | das Moment an der festen Stelle, wenn die Last 1 **bei** $s$ **steht** |

Die Ordinate der Einflusslinie heißt $\eta$ (Eta). Steht eine Last $F$ an einer Stelle mit der Ordinate $\eta$, dann ist die gesuchte
Größe $F\cdot\eta$. Bei mehreren Lasten addierst du, und bei einer Gleichlast $q$ nimmst du die Fläche $A_\eta$ unter der
Einflusslinie, so weit die Last reicht:

$$
M = \sum F_i\cdot\eta_i + q\cdot A_\eta .
$$

Ordinaten für Momente haben die Einheit m (kNm je kN), für Kräfte haben sie keine Einheit.

## Die Einstellungen in d2beam

- Wähle im Register **Haupt** die Berechnungsart **Einflusslinien**. Lasten gibst du am System keine ein, die Last 1 kommt von d2beam.
- Darunter kannst du eine **Gleichlast** und einen **Lastzug** eingeben. d2beam sucht dann die ungünstigste Laststellung.
- Positive Ordinaten liegen auf der Seite der gestrichelten Faser und sind **blau**, negative sind **rot**.
- Größtwerte, Flächen und die Laststellungen stehen im Register **Ausdruck**.

In allen Beispielen sind die Stäbe schubstarr, dann passen die Handrechnungen genau, nur beim Rahmen bleibt ein winziger Unterschied.

# Beispiel 1: Einfeldträger

## Die Aufgabe

Ein Einfeldträger IPE 400 mit $L = 10$ m hat die Biegesteifigkeit $EI = 48573$ kNm². Gesucht sind die Einflusslinien für

- die Querkraft $V$ und das Moment $M$ bei $x = 4$ m,
- die Durchbiegung $w$ in Feldmitte,
- die linke Auflagerkraft $A$.

![System mit den vier Einflusslinien (violett)](bilder/app/b1_system.png){width=100%}

Die Beispieldatei ist [einfluss_beispiel_1.d2beam](beispiele/einfluss_beispiel_1.d2beam).

## Schritt 1: Einflusslinien eingeben

Drück im Register **System** den Knopf **Einflusslinie**. Zuerst kommt der Dialog:

![Dialog für die Einflusslinien V und M bei x = 4 m](bilder/app/b1_dialog.png){width=45%}

Kreuz $V$ und $M$ an und gib $x = 4$ ein. Nach **ok** pickst du den Stab. Lässt du den Namen leer, vergibt d2beam selbst einen.
Danach drückst du den Knopf noch einmal für $w$ bei $x = 5$ m. Für die Auflagerkraft wählst du im Dialog bei „Gesucht an einem“ das
Lager und pickst danach das linke Lager.

## Schritt 2: Von Hand rechnen

Die Last 1 steht an der Stelle $s$. Die Auflagerkräfte sind

$$
A = \frac{L - s}{L} , \qquad B = \frac{s}{L} .
$$

Die Einflusslinie für $A$ ist damit schon fertig: eine Gerade von 1 am linken Lager bis 0 am rechten.

Für den Schnitt bei $x = 4$ m nimmst du immer den Teil des Trägers, auf dem die Last **nicht** steht:

- **Last links vom Schnitt** ($s < 4$ m): Rechts wirkt nur $B$, also ist $V = -B = -s/10$ und $M = B\cdot 6 = 0{,}6\cdot s$.
- **Last rechts vom Schnitt** ($s > 4$ m): Links wirkt nur $A$, also ist $V = A = (10 - s)/10$ und
  $M = A\cdot 4 = 0{,}4\cdot(10 - s)$.

Bei $s = 4$ m springt $V$ von $-0{,}4$ auf $+0{,}6$, und $M$ hat dort die Spitze $2{,}4$ m.

## Schritt 3: Rechnen und vergleichen

Drück **Rechnen** und wähle die Einflusslinien im Register **Ergebnisse** über ihren Namen aus.

![Einflusslinie für die Querkraft bei x = 4 m](bilder/app/b1_V.png){width=90%}

![Einflusslinie für das Moment bei x = 4 m](bilder/app/b1_M.png){width=90%}

Die violetten Pfeile zeigen die gesuchte Größe, der rote Pfeil ist die wandernde Last 1. Beide Linien bestehen aus **geraden** Stücken.
Das ist bei statisch bestimmten Systemen für Schnittgrößen und Auflagerkräfte immer so.

Die Einflusslinie für die Durchbiegung ist dagegen gekrümmt:

![Einflusslinie für die Durchbiegung in Feldmitte](bilder/app/b1_w.png){width=90%}

Es ist die Biegelinie unter einer Last 1 in Feldmitte. Warum, siehst du beim Rahmen in Beispiel 3.

| | von Hand | d2beam |
|:-------------------------------------------|----------:|----------:|
| $\eta_V$ links / rechts vom Schnitt | −0,4 / +0,6 | −0,4 / +0,6 |
| größtes $\eta_M$ [m] | 2,4 | 2,4 |
| größtes $\eta_w = L^3/(48\,EI)$ [mm/kN] | 0,4289 | 0,4289 |
| Fläche unter $\eta_M$: $2{,}4\cdot 10/2$ [m²] | 12,0 | 12,0 |

## Schritt 4: Die Last wandern lassen

Wähle die Einflusslinie für $M$ und drück **Wandernde Last**. Die Last 1 fährt über den Träger. Am Träger siehst du die **Momentenlinie**
zur jeweiligen Laststellung, im Kasten wächst die **Einflusslinie**:

![Die Last steht bei 7 m: oben die Momentenlinie, im Kasten die Einflusslinie.](bilder/app/b1_wander.png){width=100%}

Halte die Last bei 7 m an. Die Momentenlinie hat ihre Spitze **unter der Last**: $7\cdot 3/10 = 2{,}1$ m. Am Schnitt bei 4 m ist das Moment
$0{,}4\cdot(10 - 7) = 1{,}2$ m. Diesen Wert zeigt der violette Punkt in beiden Bildern: am Träger an der **Schnittstelle**, im Kasten an
der **Laststelle**.

> **Vorsicht:** Beim Einfeldträger sieht die Einflusslinie für $M$ bei 4 m genauso aus wie die Momentenlinie für eine Last 1 bei 4 m.
> Das ist eine Besonderheit dieses Systems. Beim Durchlaufträger in Beispiel 2 unterscheiden sich die beiden Linien deutlich.

## Schritt 5: Gleichlast und Lastzug

Über den Träger fahren jetzt zwei Lasten von je 100 kN im Abstand von 2 m, dazu kommt eine Gleichlast $q = 10$ kN/m, die an beliebiger
Stelle wirken kann. Gib im Register **Haupt** die Gleichlast `10`, die Lasten `100; 100` und den Abstand `2` ein, oder lade
[einfluss_beispiel_1_lasten.d2beam](beispiele/einfluss_beispiel_1_lasten.d2beam).

Im Register **Ergebnisse** kannst du nun die Laststellung für den größten und den kleinsten Wert auswählen. Für die Querkraft sind das:

![Laststellung für die größte Querkraft](bilder/app/b1_V_max.png){width=90%}

![Laststellung für die kleinste Querkraft](bilder/app/b1_V_min.png){width=90%}

Die Gleichlast steht nur dort, wo sie den gesuchten Wert vergrößert: für max auf dem blauen, für min auf dem roten Teil. Von Hand:

$$
\max V = 10\cdot\frac{0{,}6\cdot 6}{2} + 100\cdot(0{,}6 + 0{,}4) = 18 + 100 = 118\ \text{kN} ,
$$

$$
\min V = -10\cdot\frac{0{,}4\cdot 4}{2} - 100\cdot(0{,}2 + 0{,}4) = -8 - 60 = -68\ \text{kN} .
$$

| Größe | Lasten stehen bei | aus $q$ | aus 2 × 100 kN | zusammen (d2beam) |
|:------------------|:-------------:|--------:|--------:|--------:|
| max $V$ [kN] | 4 und 6 m | 18 | 100 | 118 |
| min $V$ [kN] | 2 und 4 m | −8 | −60 | −68 |
| max $M$ [kNm] | 4 und 6 m | 120 | 400 | 520 |
| max $w$ [mm] | 4 und 6 m | 26,8 | 81,0 | 107,8 |
| max $A$ [kN] | 0 und 2 m | 50 | 180 | 230 |

Für max $A$ steht der Lastzug ganz links, für max $V$ und max $M$ mit der ersten Last am Schnitt. **Jede Größe hat ihre eigene ungünstigste Laststellung.**

## Was du daraus lernst

- Die Einflusslinie gehört zu **einer** Größe an **einer** Stelle.
- Setz eine der Lasten des Lastzugs an die Spitze der Einflusslinie und die anderen auf die Seite, auf der die Linie langsamer abfällt.
- Bei der Querkraft brauchst du beide Vorzeichen: Der Größt- und der Kleinstwert gehören zu verschiedenen Laststellungen.

# Beispiel 2: Durchlaufträger

## Die Aufgabe

Ein Träger IPE 400 läuft über drei Felder von je $L = 6$ m. Die Lager heißen von links nach rechts A, B, C und D. Die Gleichlast $q = 10$ kN/m
kann in jedem Feld stehen oder fehlen. Gesucht sind

- das Stützmoment über dem Lager B,
- das Moment im Feld 1 bei $x = 2{,}4$ m,
- die Auflagerkraft B.

Die Beispieldatei ist [einfluss_beispiel_2.d2beam](beispiele/einfluss_beispiel_2.d2beam).

## Schritt 1: Das Stützmoment

![Einflusslinie für das Stützmoment über B](bilder/app/b2_stuetz.png){width=100%}

Der Träger ist statisch unbestimmt, die Einflusslinie ist jetzt **gekrümmt**. Steht die Last im Feld 1 oder 2, wird das Stützmoment
negativ. Steht sie im Feld 3, wird es positiv.

Zur Kontrolle: Mit dem Kraftgrößenverfahren bekommst du für eine Last 1 an der Stelle $s$ im Feld 1

$$
\eta = -\frac{4}{15}\cdot\frac{s\,(L^2 - s^2)}{L^2} .
$$

Der kleinste Wert liegt bei $s = L/\sqrt{3} = 3{,}464$ m, also nicht genau in der Feldmitte:

$$
\eta = -\frac{4}{15}\cdot\frac{3{,}464\cdot(36 - 12)}{36} = -0{,}616\ \text{m} .
$$

d2beam liefert $-0{,}6158$ m an derselben Stelle.

## Schritt 2: Die ungünstigsten Felder

Für eine Gleichlast brauchst du die Flächen. Sie sind für die drei Felder

| Feld | Formel | Fläche [m²] | Fläche mal $q$ [kNm] |
|:---:|:---:|---:|---:|
| 1 | $-L^2/15$ | −2,4 | −24 |
| 2 | $-L^2/20$ | −1,8 | −18 |
| 3 | $+L^2/60$ | +0,6 | +6 |

Für das kleinste Stützmoment belastest du nur die Felder mit negativer Fläche, also die Felder 1 und 2:

![Laststellung für das kleinste Stützmoment: Felder 1 und 2](bilder/app/b2_stuetz_min.png){width=100%}

$$
\min M_B = -24 - 18 = -42\ \text{kNm} .
$$

Mit der Last auf **allen** Feldern sind es nur $-24 - 18 + 6 = -36$ kNm $= -q\,L^2/10$. Mehr Last ist also nicht immer ungünstiger: Das
Feld 3 entlastet das Lager B.

## Schritt 3: Feldmoment und Auflagerkraft

![Einflusslinie für das Moment im Feld 1 bei x = 2,4 m](bilder/app/b2_feld.png){width=100%}

![Einflusslinie für die Auflagerkraft B](bilder/app/b2_lager.png){width=100%}

Das Feldmoment wird am größten, wenn die Felder 1 und 3 belastet sind und das Feld 2 leer ist. Für die Auflagerkraft B belastest du
die beiden Felder neben dem Lager.

| Größe | größtes $\eta$ | belastet für max | max | belastet für min | min |
|:------------------------|---------:|:-------------:|------:|:-------------:|------:|
| Stützmoment B [kNm] | 0,154 m | Feld 3 | 6 | Felder 1, 2 | −42 |
| Feldmoment 1 [kNm] | 1,225 m | Felder 1, 3 | 36 | Feld 2 | −7,2 |
| Auflagerkraft B [kN] | 1,006 | Felder 1, 2 | 72 | Feld 3 | −6 |

Daraus kannst du dir eine Regel merken:

- **Feldmoment:** das Feld selbst belasten, dann jedes zweite.
- **Stützmoment und Auflagerkraft:** die beiden Nachbarfelder belasten, dann jedes zweite.

Genau über dem Lager B ist die Ordinate der Auflagerkraft 1, denn dort geht die Last direkt ins Lager. Der größte Wert 1,006 liegt
knapp daneben im Feld 1.

## Schritt 4: Kontrolle mit einer gewöhnlichen Rechnung

In [einfluss_beispiel_2_statik.d2beam](beispiele/einfluss_beispiel_2_statik.d2beam) ist derselbe Träger ohne Einflusslinien
gerechnet: Jedes Feld hat seinen eigenen Lastfall, und drei Kombinationen setzen sie zusammen. Das Stützmoment über B ist

| | Stützmoment B [kNm] |
|:---------------------------|-------:|
| Lastfall 1 (Feld 1) | −24 |
| Lastfall 2 (Feld 2) | −18 |
| Lastfall 3 (Feld 3) | +6 |
| Kombination Felder 1 und 2 | −42 |

Das sind genau die Werte aus den Flächen. Der Unterschied: Bei der gewöhnlichen Rechnung musst du selbst wissen, welche Felder du belastest.
Die Einflusslinie sagt es dir.

## Schritt 5: Ständige Last nicht vergessen

Das Eigengewicht kannst du nicht feldweise weglassen, es wirkt immer auf **allen** Feldern. Ist $g = 8$ kN/m ständig vorhanden und
$q = 10$ kN/m veränderlich, dann nimmst du für $g$ die Summe aller Flächen und für $q$ nur die ungünstigen:

$$
\min M_B = 8\cdot(-2{,}4 - 1{,}8 + 0{,}6) + 10\cdot(-2{,}4 - 1{,}8) = -28{,}8 - 42 = -70{,}8\ \text{kNm} .
$$

Sicherheitsbeiwerte sind hier noch nicht dabei.

## Schritt 6: Momentenlinie und Einflusslinie im Vergleich

Wähle das Stützmoment B und lass die Last wandern:

![Die Last steht bei 2,4 m im Feld 1.](bilder/app/b2_wander.png){width=100%}

Jetzt siehst du den Unterschied gut. Die **Momentenlinie** am Träger besteht aus geraden Stücken, hat eine Spitze unter der Last und einen Knick
an jedem Lager. Die **Einflusslinie** im Kasten ist gekrümmt und am Lager B null, denn eine Last direkt über dem Lager erzeugt kein Moment.
Gemeinsam haben sie nur den violetten Wert, hier $-0{,}5376$ m. Setz zur Kontrolle $s = 2{,}4$ m in die Formel aus Schritt 1 ein.

## Was du daraus lernst

- Bei statisch unbestimmten Systemen sind die Einflusslinien von Schnittgrößen und Auflagerkräften im Allgemeinen gekrümmt.
- Ihr **Vorzeichen** sagt dir, welche Felder du belasten musst, noch bevor du eine Zahl ausrechnest.
- Veränderliche Lasten stehen nur auf den ungünstigen Bereichen, ständige Lasten überall.

# Beispiel 3: Zweigelenkrahmen

## Die Aufgabe

Ein Rahmen aus HEB 300 ist $l = 8$ m breit und $h = 4$ m hoch. Beide Stiele stehen auf gelenkigen Lagern, die Ecken sind biegesteif. Gesucht sind
die Einflusslinien für das Moment in der linken Ecke, das Moment in der Riegelmitte und den Horizontalschub am linken Lager. Dazu kommen
zwei Verformungen: die Verschiebung $u$ der linken Ecke und die Durchbiegung $w$ des Riegels bei $x = 2$ m.

![System mit den fünf Einflusslinien](bilder/app/b3_system.png){width=85%}

Die Beispieldatei ist [einfluss_beispiel_3.d2beam](beispiele/einfluss_beispiel_3.d2beam).

## Schritt 1: Von Hand rechnen

Der Rahmen ist einfach statisch unbestimmt. Aus Formelsammlungen bekommst du den Horizontalschub $H$ für eine lotrechte Last 1 an der
Stelle $s$ des Riegels. Mit $k = (I_R\cdot h)/(I_S\cdot l) = 0{,}5$ ist

$$
H = \frac{3\,s\,(l - s)}{2\,h\,l\,(2k + 3)} = \frac{3\,s\,(8 - s)}{256} .
$$

In der Mitte ($s = 4$ m) ist $H = 0{,}1875$. Daraus folgen die Momente:

- Ecke: $M_E = -H\cdot h = -0{,}75$ m,
- Riegelmitte: $M_R = l/4 - H\cdot h = 2 - 0{,}75 = 1{,}25$ m.

## Schritt 2: Rechnen und vergleichen

![Einflusslinie für das Moment in der linken Ecke, Last vertikal](bilder/app/b3_eck.png){width=75%}

![Einflusslinie für das Moment in der Riegelmitte, Last vertikal](bilder/app/b3_riegel.png){width=75%}

Das Eckmoment ist überall negativ. Für die Ecke ist also die Gleichlast auf dem **ganzen** Riegel ungünstig. Mit $q = 10$ kN/m sind das von Hand
$q\,l^2/(4\,(2k + 3)) = 40$ kNm.

| | von Hand | d2beam |
|:---------------------------------|--------:|--------:|
| Horizontalschub, Last in Riegelmitte (Betrag) | 0,1875 | 0,1874 |
| Eckmoment, Last in Riegelmitte [m] | −0,75 | −0,7494 |
| Riegelmoment, Last in Riegelmitte [m] | 1,25 | 1,2506 |
| Eckmoment aus $q$ [kNm] | −40,0 | −39,97 |
| Riegelmoment aus $q$ [kNm] | 40,0 | 40,03 |

Die kleinen Unterschiede sind kein Fehler: In der Formelsammlung sind die Stäbe **dehnstarr**, d2beam rechnet mit ihrer wirklichen Dehnsteifigkeit.

Auf den Stielen ist die Einflusslinie praktisch null. Eine lotrechte Last am Stiel geht als Normalkraft direkt ins Lager und biegt den Rahmen
praktisch nicht.

## Schritt 3: Die Last von der Seite

Stell im Register **Ergebnisse** die Lastrichtung auf **Last horizontal**. Du musst dafür nicht neu rechnen.

![Einflusslinie für das Moment in der linken Ecke, Last horizontal nach rechts](bilder/app/b3_eck_h.png){width=75%}

Jetzt zählen die Stiele. Greift die Last 1 an der linken Ecke an, nehmen beide Lager je die Hälfte auf. Das Eckmoment ist

$$
M_E = \frac{1}{2}\cdot h = 2{,}0\ \text{m} ,
$$

und d2beam liefert 2,0016 m. Eine waagerechte Last am Riegel wirkt praktisch überall gleich, egal wo sie angreift. Deshalb verläuft die Linie dort
fast waagerecht. Windlasten nach rechts erzeugen in der linken Ecke ein positives Moment, lotrechte Lasten ein negatives.

## Schritt 4: Einflusslinien für Verformungen

Wie weit verschiebt sich die linke Ecke, wenn die Last über den Riegel fährt?

![Einflusslinie für die Verschiebung u der linken Ecke, Last vertikal](bilder/app/b3_u.png){width=75%}

Steht die Last links, weicht der Rahmen nach **rechts** aus (blau), steht sie rechts, nach **links** (rot). In der Mitte bleibt er
fast stehen, denn dann ist die Belastung symmetrisch. Bei $s = 2$ m liest du $\eta = 0{,}0377$ mm/kN ab.

Nun die umgekehrte Frage: Wie groß ist die Durchbiegung $w$ des Riegels bei $x = 2$ m, wenn die Last **waagerecht** an der linken Ecke zieht?

![Einflusslinie für die Durchbiegung w des Riegels bei x = 2 m, Last horizontal](bilder/app/b3_w_h.png){width=75%}

An der linken Ecke liest du **denselben** Wert ab: 0,0377 mm/kN. Das ist der **Satz von Maxwell**:

> Die Verschiebung am Ort 1 durch eine Last 1 am Ort 2 ist genauso groß wie die Verschiebung am Ort 2 durch eine Last 1 am Ort 1.
> Die Richtungen musst du dabei mit den Orten vertauschen.

Deshalb braucht d2beam für die Einflusslinie einer Verformung nur **eine** Rechnung: Es setzt die Last 1 dorthin, wo du die Verformung suchst. Die
Biegelinie dazu ist die Einflusslinie. So war es auch bei der Durchbiegung in Beispiel 1.

Für Schnittgrößen geht es ähnlich. Dort bringt d2beam statt der Last einen Sprung oder einen Knick der Größe 1 an, für ein Moment zum Beispiel
einen Knick. Schalte im Bedienfeld **Schnittgrößen** und **Verformungen** aus, dann zeigt dir d2beam den Mechanismus dazu.

## Was du daraus lernst

- Beim Rahmen gehört zu jeder Einflusslinie auch die **Richtung** der Last.
- Eine Einflusslinie kann auf einem ganzen Stab null sein. Lasten in dieser Richtung spielen dort für die gesuchte Größe keine Rolle.
- Ort und Ursache darfst du bei Verschiebungen vertauschen (Maxwell).

# Beispiel 4: Fachwerkträger

## Die Aufgabe

Eine Fachwerkbrücke hat sechs Felder von je 3 m und ist $h = 3$ m hoch. Die Fahrbahn liegt am **Untergurt**. Darüber fahren drei Lasten von je 100 kN im
Abstand von 1,5 m, dazu kommt die Gleichlast $q = 10$ kN/m. Gesucht sind die Kräfte in vier Stäben im dritten Feld und in der Mitte.

![System mit den vier gesuchten Stabkräften](bilder/app/b4_system.png){width=100%}

Die Beispieldatei ist [einfluss_beispiel_4.d2beam](beispiele/einfluss_beispiel_4.d2beam).

## Schritt 1: Nur der Untergurt wird befahren

Bei allen anderen Stäben ist im Dialog **Stab-Eigenschaften** das Häkchen „Last fährt über diesen Stab“ entfernt. Sonst würde die Last auch
über Obergurt, Pfosten und Diagonalen wandern. Mehrere Stäbe änderst du auf einmal, indem du sie zusammen auswählst.

Ein Fachwerkstab kann keine Last zwischen seinen Enden aufnehmen. Steht die Last zwischen zwei Knoten, verteilt sie sich nach dem Hebelgesetz
auf beide. Deshalb verläuft die Einflusslinie zwischen den Knoten immer **gerade**.

## Schritt 2: Die Gurte mit dem Ritterschnitt

Schneide das dritte Feld (zwischen 6 m und 9 m). Der Schnitt trifft den Obergurt O3, die Diagonale D3 und den Untergurt U3.

- **U3:** Bezugspunkt ist der Obergurtknoten bei 6 m, dort schneiden sich O3 und D3. Also ist $N_U = M(6)/h$. Dabei ist $M(6)$ das Moment eines
  Einfeldträgers mit 18 m Länge. Steht die Last bei 6 m, ist $M(6) = 6\cdot 12/18 = 4$ m und $N_U = 4/3 = 1{,}333$.
- **O3:** Bezugspunkt ist der Untergurtknoten bei 9 m. Also ist $N_O = -M(9)/h$. Steht die Last bei 9 m, ist
  $M(9) = 9\cdot 9/18 = 4{,}5$ m und $N_O = -1{,}5$.

![Einflusslinie für den Untergurt U3](bilder/app/b4_U.png){width=100%}

![Einflusslinie für den Obergurt O3](bilder/app/b4_O.png){width=100%}

Du kennst die Form schon: Es sind die Einflusslinien für das Moment eines Einfeldträgers wie in Beispiel 1, geteilt durch die Höhe $h$. Der Untergurt
bekommt immer Zug, der Obergurt immer Druck, egal wo die Last steht.

## Schritt 3: Die Diagonale

Im geschnittenen Feld nimmt nur die Diagonale D3 eine lotrechte Kraft auf. Sie trägt also die ganze **Querkraft** des Feldes und ist unter 45°
$\sqrt{2}$-mal so groß:

- Last am Knoten bei 9 m: $V = A = 9/18 = 0{,}5$, also $N_D = 0{,}5\cdot\sqrt{2} = 0{,}707$ (Zug),
- Last am Knoten bei 6 m: $V = -B = -6/18 = -1/3$, also $N_D = -0{,}471$ (Druck).

![Einflusslinie für die Diagonale D3](bilder/app/b4_D.png){width=100%}

Zwischen den beiden Knoten verläuft die Linie gerade und geht bei 7,2 m durch null. Beim Einfeldträger in Beispiel 1 war an dieser Stelle ein Sprung, hier
verteilt sich der Übergang auf das ganze Feld.

## Schritt 4: Die ungünstigste Laststellung

Für die Diagonale brauchst du beide Vorzeichen:

![Laststellung für den größten Zug in D3](bilder/app/b4_D_max.png){width=100%}

![Laststellung für den größten Druck in D3](bilder/app/b4_D_min.png){width=100%}

Für den größten Zug stehen die Lasten bei 9 m, 10,5 m und 12 m:

$$
\max N_D = 10\cdot\frac{0{,}707\cdot 10{,}8}{2} + 100\cdot(0{,}707 + 0{,}589 + 0{,}471)
$$

$$
\max N_D = 38{,}2 + 176{,}8 = 215{,}0\ \text{kN} .
$$

Für den größten Druck stehen sie bei 3 m, 4,5 m und 6 m:

$$
\min N_D = -10\cdot\frac{0{,}471\cdot 7{,}2}{2} - 100\cdot(0{,}236 + 0{,}354 + 0{,}471)
$$

$$
\min N_D = -17{,}0 - 106{,}1 = -123{,}0\ \text{kN} .
$$

| Stab | größtes $\lvert\eta\rvert$ | aus $q$ [kN] | aus 3 × 100 kN [kN] | zusammen (d2beam) [kN] |
|:------------------|-------:|-------:|-------:|-------:|
| Untergurt U3 | 1,333 | 120 | 350 | 470 |
| Obergurt O3 | 1,5 | −135 | −400 | −535 |
| Diagonale D3, max | 0,707 | 38,2 | 176,8 | 215,0 |
| Diagonale D3, min | 0,471 | −17,0 | −106,1 | −123,0 |
| Pfosten P3 | 0 | 0 | 0 | 0 |

**Die Diagonale bekommt je nach Laststellung Zug oder Druck.** Du musst sie auch gegen Knicken nachweisen, obwohl sie unter Last auf der ganzen
Brücke nur Zug hat. Mit einer einzigen Laststellung hättest du das übersehen.

## Schritt 5: Ein Pfosten ohne Kraft

Der Pfosten P3 in der Mitte ist für **jede** Laststellung am Untergurt ein Nullstab. Das siehst du am oberen Knoten: Dort treffen
sich nur die beiden waagerechten Obergurtstäbe und der Pfosten, und eine Last greift nicht an. Also kann der Pfosten keine Kraft haben.

Probier aus, was passiert, wenn die Fahrbahn oben liegt: Entferne das Häkchen beim Untergurt und setz es beim Obergurt. Dann bekommt der Pfosten Druck,
sobald die Last in seiner Nähe steht. Steht sie genau über ihm, ist $\eta = -1$.

## Was du daraus lernst

- Leg fest, **welche** Stäbe befahren werden. Das ändert die Einflusslinien.
- Gurtkräfte folgen dem **Moment**, Diagonalkräfte der **Querkraft** eines Einfeldträgers.
- Bei einer Einflusslinie mit zwei Vorzeichen musst du beide Grenzwerte untersuchen.

# So gehst du vor

1. Leg fest, welche Größe du an welcher Stelle suchst.
2. Überleg dir vor dem Rechnen, wie die Einflusslinie ungefähr aussieht: Wo ist sie null? Wo hat sie einen Sprung oder einen Knick?
3. Rechne und prüf **eine** Ordinate von Hand, am besten die größte.
4. Such die ungünstigste Stellung: Gleichlast auf alle Bereiche mit demselben Vorzeichen, eine Last des Lastzugs an die Spitze.
5. Rechne auch das andere Vorzeichen.
6. Nimm für ständige Lasten immer die **ganze** Fläche.

## Typische Fehler

- **Mit der Momentenlinie verwechseln:** Die Einflusslinie zeigt nicht den Momentenverlauf im Träger. Ihre Ordinate gehört zum Ort der **Last**.
- **Alle Felder belasten:** Beim Durchlaufträger war das Stützmoment damit um 6 kNm zu klein.
- **Ein Vorzeichen vergessen:** Die Diagonale des Fachwerks hat Zug **und** Druck.
- **Größtwerte mischen:** max $M$ und max $V$ gehören meistens zu verschiedenen Laststellungen und treten nicht gleichzeitig auf.
- **Last auf den falschen Stäben:** Beim Fachwerk und beim Rahmen immer prüfen, wo und in welcher Richtung die Last wirklich wirkt.

# Wie geht es weiter?

- **Selbst ausprobieren:** Verschieb beim Einfeldträger den Schnitt von 4 m nach 1 m. Wie ändern sich die Einflusslinien für $V$ und $M$?
- **Lager verschieben:** Setz beim Dreifeldträger das Lager B auf 4 m. Welche Felder musst du jetzt für das Stützmoment belasten?
- **Gelenk einbauen:** Gib beim Dreifeldträger zwei Momentengelenke so ein, dass er statisch bestimmt wird. Die Einflusslinien bestehen dann wieder aus geraden
  Stücken.
- **Theorie:** Im Theorie-Handbuch steht in Kapitel 23, warum die Biegelinie aus einem Sprung oder Knick die Einflusslinie ist.
