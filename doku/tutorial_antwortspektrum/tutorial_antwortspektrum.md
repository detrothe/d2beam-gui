---
title: "Erdbeben mit dem Antwortspektrum – ein Tutorial für d2beam"
lang: de
---

# Worum geht es?

Ein Erdbeben bewegt den Boden, und das Tragwerk schwingt mit. Wie stark es dabei beansprucht wird, hängt von seinen
**Eigenperioden** ab: Ein steifes Tragwerk mit kurzer Periode schwingt anders mit als ein weiches mit langer
Periode. Das **Antwortspektrum** fasst das für die Bemessung zusammen. Für jede Periode $T$ gibt es die größte
Beschleunigung $S_d(T)$ an, die ein Einmassenschwinger mit dieser Periode am Standort erfährt, schon abgemindert um
den Verhaltensbeiwert $q$.

Dieses Tutorial zeigt dir an einer einfachen Kragstütze, wie du in d2beam

1. die **Massen aus den Lasten** gewinnst,
2. mit dem **Ersatzkraftverfahren** einen Lastfall E rechnest und ihn kombinierst (Beispiel 1),
3. dieselbe Stütze mit dem **multimodalen Antwortspektrumverfahren** rechnest und beide Verfahren vergleichst
   (Beispiel 2),
4. die **Verschiebungen**, die **Stockwerksverschiebung** und den Beiwert $\theta$ für die Theorie II. Ordnung
   ausrechnest (Beispiel 3),
5. den **Standort** nach der neuen Norm eingibst und siehst, was sich gegenüber DIN 4149 geändert hat (Beispiel 4),
6. die Werte einer **eigenen Norm** einmal eingibst, als Datei sicherst und im Projekt auswählst (Beispiel 5).

Alle Beispiele benutzen dieselbe Stütze. So siehst du, was sich von Verfahren zu Verfahren ändert und was
gleich bleibt. Die Zahlen sind von Hand nachgerechnet; du kannst sie mit dem Taschenrechner nachvollziehen.

Du brauchst dafür Grundkenntnisse in d2beam (Knoten, Stäbe, Lager und Lasten eingeben, Lastfälle und
Kombinationen). Die Theorie dahinter steht im Theorie-Handbuch, Kapitel 13 (Eigenwerte, Massen aus Lasten) und
Kapitel 21 (Antwortspektrum).

> **Funktionsumfang:** d2beam zeigt am Anfang nur, was man für die lineare Statik braucht. Klick im Register **Haupt** beim
> Funktionsumfang auf **ändern** und wähle dort die Bausteine **Dynamik und Erdbeben** und **Faktoren nach EC 0 und Umhüllende**. Öffnest du eine der Beispieldateien,
> blendet d2beam das Nötige von selbst ein.

## Die Idee in d2beam

- Im Register **Haupt** stellst du die **Berechnungsart** auf **statisch + Erdbeben**. Dann erscheint das Register
  **Dynamik**; dort stehen die Anzahl der Eigenwerte und der Knopf **Antwortspektrum bearbeiten**.
- Die **Massen** kommen aus den Lasten: In der Lastfalltabelle bekommt jeder Lastfall eine **Kategorie** nach EC 0,
  die Werte $\psi$ und den Haken **Masse**. d2beam rechnet daraus $m = (G + \varphi\cdot\psi_2\cdot Q)/g$ mit
  $g = 10$ m/s² (EN 1998-1, 3.2.4). Knotenmassen und die Wichte der Querschnitte gehen genauso.
- Eine Rechnung läuft in drei Schritten: zuerst die **Eigenwerte** (immer linear, Theorie I. Ordnung), dann das
  **Antwortspektrum** (Ersatzkräfte bzw. die Anteile aller Eigenformen), zuletzt die **Statik** aller Lastfälle und
  Kombinationen so, wie im Register Haupt eingestellt.
- Das **Ersatzkraftverfahren** schreibt seine Kräfte in einen eigenen **Lastfall E**. Den kombinierst du selbst,
  wie jeden anderen Lastfall.
- Das **multimodale Verfahren** gibt je Größe einen Wert $E \ge 0$ aus und dazu max/min = Grundzustand ± E.

# Beispiel 1: Kragstütze mit dem Ersatzkraftverfahren

## Die Aufgabe

Eine Stütze aus Stahlbeton, 6 m hoch, unten eingespannt, trägt in 3 m Höhe eine Geschossdecke und oben das Dach.

- Querschnitt Rechteck $b/h = 30/40$ cm, $E = 30\,000$ MN/m², also $EI = 48\,000$ kNm². Die Stütze selbst rechnen
  wir masselos (keine Wichte).
- Geschossdecke in 3 m: ständige Last $G = 179$ kN, Nutzlast $Q = 100$ kN (Kategorie A, Wohnräume).
- Dach in 6 m: ständige Last $G = 100$ kN.
- Standort in Erdbebenzone 2, Untergrund C-R, Bedeutungskategorie II ($\gamma_I = 1{,}0$), Verhaltensbeiwert
  $q = 1{,}5$. Gerechnet wird mit DIN EN 1998-1/NA:2011-01.

Die Beispieldatei [antwortspektrum_beispiel_1.d2beam](beispiele/antwortspektrum_beispiel_1.d2beam) enthält alles,
was in den Schritten 1 bis 5 eingegeben wird.

## Schritt 1: System und Lasten

Gib die Stütze als zwei Stäbe von je 3 m ein (Knoten 1 unten, Knoten 2 in 3 m, Knoten 3 oben) und spanne Knoten 1
ein. Die Lasten sind Knotenlasten in $z$-Richtung:

| Lastfall | Bezeichnung | Knoten 2 | Knoten 3 |
|:---:|:---|---:|---:|
| 1 | Eigengewicht und Ausbau | 179 kN | 100 kN |
| 2 | Nutzlast Geschossdecke | 100 kN | – |

![System mit den Knotenlasten der Lastfälle 1 und 2. Am Knoten in 3 m Höhe stehen beide Lasten übereinander.](bilder/app/b1_system.png){width=70%}

Den Knoten zwischen den Stäben brauchst du nicht nur für die Last: An ihm sitzt später auch die Masse der Decke.
Für das Antwortspektrum gilt allgemein: **Masse gibt es nur an Knoten und in Stäben.** Eine Decke, die im ebenen
Modell nur als Last vorkommt, braucht einen Knoten, an dem ihre Last angreift.

## Schritt 2: Massen aus den Lasten

Im Register **Kombinationen** hat die Lastfalltabelle die Spalten **Kategorie**, $\psi_0$, $\psi_1$, $\psi_2$,
**Masse** und $\varphi$:

![Lastfalltabelle mit Kategorie, ψ-Werten, Masse und φ](bilder/app/b1_lastfaelle.png){width=80%}

- Lastfall 1 ist **G ständig**. Ständige Lasten zählen voll: Masse = $G/g$.
- Lastfall 2 ist **Nutzlast A Wohnräume**. Die $\psi$-Werte füllt d2beam aus der Kategorie vor (0,7 / 0,5 / 0,3).
  Für die Masse zählt nur der quasi-ständige Anteil, und zwar mit $\psi_E = \varphi\cdot\psi_2$ (EN 1998-1, 4.2.4).
  Der Nationale Anhang setzt $\varphi = 0{,}7$ für Geschosse unter dem obersten Vollgeschoss (Tabelle NA.5), also
  trägst du in der Spalte $\varphi$ den Wert 0,7 ein.
- Lastfall 3 „E Ersatzkraft x“ legt das Programm in Schritt 3 selbst an. Er liefert nie Masse.

Damit ergeben sich die Massen

$$
m_2 = \frac{179 + 0{,}7\cdot 0{,}3\cdot 100}{10} = 17{,}9 + 2{,}1 = 20{,}0\ \text{t}, \qquad
m_3 = \frac{100}{10} = 10{,}0\ \text{t} .
$$

d2beam gibt sie im Protokoll unter „Massen aus Lasten“ aus (je Knoten und als Summe, hier 30,0 t).

## Schritt 3: Berechnungsart und Spektrum

Stell im Register **Haupt** die **Berechnungsart** auf **statisch + Erdbeben**. Theorie I. Ordnung und lineare
Materialeigenschaften bleiben so.

![Register Haupt: Berechnungsart „statisch + Erdbeben“](bilder/app/b1_haupt.png){width=55%}

Im Register **Dynamik** setzt du die **Anzahl Eigenwerte** auf 2 (die Stütze hat zwei Massen, also zwei
Eigenformen in $x$) und klickst auf **Antwortspektrum bearbeiten**. Im Dialog wählst du die Norm und gibst die
Werte des Standorts ein:

![Dialog Antwortspektrum: Norm, Erdbebenzone, Untergrund, γI und q, rechts das Spektrum](bilder/app/b1_dialog_spektrum.png)

- **Norm:** DIN EN 1998-1/NA:2011-01. Die Erdbebenzone deines Standorts liefert das GFZ (Knopf „Erdbebenzone
  beim GFZ abfragen“, öffnet die Seite in einem eigenen Fenster).
- **Erdbebenzone** 2 ($a_{gR} = 0{,}6$ m/s²), **Untergrundverhältnisse** C-R, **Bedeutungsbeiwert** 1,0,
  **Verhaltensbeiwert** $q = 1{,}5$.
- Unter **Spektrum zeigen** siehst du das Bemessungsspektrum. Darunter stehen die Kennwerte: $S = 1{,}5$,
  $T_B = 0{,}01$ s, $T_C = 0{,}3$ s, $T_D = 2$ s und das Plateau

$$
S_{d,max} = a_g\cdot S\cdot\frac{2{,}5}{q} = 0{,}6\cdot 1{,}5\cdot\frac{2{,}5}{1{,}5} = 1{,}5\ \text{m/s}^2 .
$$

Weiter unten im Dialog schaltest du das **Ersatzkraftverfahren in x** ein:

![Dialog Antwortspektrum: Ersatzkraftverfahren](bilder/app/b1_dialog_ersatzkraft.png)

- Haken bei **bei der Rechnung (Dynamik) Ersatzkräfte ermitteln und als Lastfall E anlegen**.
- **Verfahren** EN 1998-1, 4.3.3.2: $F_b = S_d(T_1)\cdot m\cdot\lambda$.
- **Verteilung** nach der Grundeigenform (Gl. 4.10), **Korrekturbeiwert** $\lambda = 1{,}0$ (bei nur zwei
  Geschossen ist 0,85 nicht erlaubt), **Periode** $T_1$ aus der Eigenform mit der größten effektiven Masse.

Schließt du den Dialog mit **ok**, legt d2beam den Lastfall 3 „E Ersatzkraft x“ an (Kategorie AE, noch ohne
Lasten). So kannst du ihn gleich in Kombinationen verwenden.

## Schritt 4: Kombinationen für die Erdbebensituation

Die Erdbebensituation nach EN 1990, Gl. 6.12b, lautet $\sum G_{k,j} + A_{Ed} + \sum\psi_{2,i}\cdot Q_{k,i}$. Weil
das Beben in beide Richtungen wirkt, legst du zwei Kombinationen an, dazu eine dritte ohne E, die das multimodale
Verfahren in Beispiel 2 als Grundzustand braucht:

![Kombinationen: E mit +1 und −1, dazu der quasi-ständige Grundzustand](bilder/app/b1_kombinationen.png){width=55%}

Unter **Umhüllende** im Register Kombinationen fasst du die Kombinationen 1 und 2 zusammen: Bezeichnung „Erdbeben“,
Kombinationen „1; 2“.

## Schritt 5: Rechnen

Klick im Register Haupt auf **Rechnen**. d2beam rechnet zuerst die Eigenwerte, schreibt dann die Ersatzkräfte in
den Lastfall E und rechnet von selbst noch einmal, damit die Statik sie enthält. Im Register **Ausdruck** steht der Abschnitt zum
Ersatzkraftverfahren:

![Ausdruck: Ersatzkraftverfahren mit T1, Sd, Fb und der Verteilung auf die Knoten](bilder/app/b1_ausdruck_ersatzkraft.png)

## Schritt 6: Mit der Handrechnung vergleichen

**Eigenperiode.** Die Stütze ist ein Kragarm mit zwei Massen. Die Nachgiebigkeiten (Verschiebung in $i$ infolge
einer Kraft 1 in $j$, Höhen $a = 3$ m und $L = 6$ m) sind

$$
f_{22} = \frac{a^3}{3EI} = 1{,}875\cdot 10^{-4},\quad
f_{33} = \frac{L^3}{3EI} = 1{,}5\cdot 10^{-3},\quad
f_{23} = \frac{a^2\,(3L - a)}{6EI} = 4{,}6875\cdot 10^{-4}\ \text{m/kN} .
$$

Die Eigenwerte von $\mathbf F\,\mathbf M$ geben $T_1 = 0{,}8446$ s und $T_2 = 0{,}1640$ s, die Grundeigenform ist
$s = (0{,}3274;\ 1)$. Im Ausdruck stehen dieselben Werte (Tabelle der Eigenwerte und Eigenform 1). Die Eigenform 1
aktiviert 75 % der Masse, die Eigenform 2 die übrigen 25 %.

**Spektralwert.** $T_1$ liegt zwischen $T_C = 0{,}3$ s und $T_D = 2$ s, also auf dem fallenden Ast:

$$
S_d(T_1) = 1{,}5\cdot\frac{T_C}{T_1} = 1{,}5\cdot\frac{0{,}3}{0{,}8446} = 0{,}5328\ \text{m/s}^2 .
$$

**Gesamterdbebenkraft und Verteilung** (EN 1998-1, Gl. 4.5 und 4.10):

$$
F_b = S_d(T_1)\cdot m\cdot\lambda = 0{,}5328\cdot 30\cdot 1{,}0 = 15{,}984\ \text{kN},
\qquad F_i = F_b\cdot\frac{s_i\,m_i}{\sum s_j\,m_j} .
$$

Mit $s_2 m_2 = 0{,}3274\cdot 20 = 6{,}547$ und $s_3 m_3 = 10$ wird $F_2 = 6{,}324$ kN und $F_3 = 9{,}660$ kN. Das
Fußmoment aus E ist

$$
M_\text{Fuß} = 6{,}324\cdot 3 + 9{,}660\cdot 6 = 76{,}93\ \text{kNm} .
$$

## Schritt 7: Ergebnisse ansehen

Im Register **Ergebnisse** wählst du die Umhüllende **Erdbeben** und im Bedienfeld das Moment. Die Grafik zeigt die
max- und min-Linien aus den Kombinationen 1 und 2, am Fuß $\pm 76{,}93$ kNm, dazu die Lagerkräfte:

![Umhüllende „Erdbeben“: Moment mit max/min und maßgebender Kombination](bilder/app/b1_grafik_umhuellende.png){width=60%}

Die Tabelle dazu steht im Ausdruck. Die Normalkraft ist in beiden Kombinationen gleich,
$179 + 100 + 0{,}3\cdot 100 = 309$ kN; das waagerechte Beben ändert sie bei einer einzelnen Stütze nicht.

![Ausdruck: Umhüllende „Erdbeben“, Lagerreaktionen](bilder/app/b1_ausdruck_umhuellende.png){width=55%}

## Was du daraus lernst

- Das Ersatzkraftverfahren ist eine **statische Rechnung** mit Horizontalkräften. Der Lastfall E gehört dem
  Programm: Bei jeder Rechnung ersetzt d2beam seine Lasten. Kombinieren musst du ihn selbst, mit +1 und −1.
- Die **Masse** bestimmt alles: Sie geht in die Periode und in $F_b$ ein. Von der Nutzlast zählt nur
  $\varphi\cdot\psi_2\cdot Q$.
- Liegt $T_1$ auf dem fallenden Ast, macht eine **weichere** Stütze die Kraft kleiner, aber die Verschiebungen
  größer (Beispiel 3).

## Typische Fehler

- **Haken „Masse“ vergessen:** Dann fehlt die Masse, die Periode wird zu kurz, und d2beam meldet keine oder eine zu
  kleine Masse.
- **Kombination nur mit +E:** Das Beben wirkt in beide Richtungen; ohne die Kombination mit −1 fehlt bei
  unsymmetrischen Tragwerken die maßgebende Seite.
- **Zu wenige Eigenwerte:** $T_1$ ist die Eigenform mit der größten effektiven Masse in $x$. Rechnest du nur eine
  Eigenform und ist das eine vertikale, stimmt $T_1$ nicht. Die Tabelle der Eigenwerte zeigt $\sum M^*$ in %.

# Beispiel 2: dieselbe Stütze multimodal

## Die Aufgabe

Das Ersatzkraftverfahren setzt die ganze Masse in der Grundeigenform an. Das multimodale Verfahren rechnet jede
Eigenform mit ihrem eigenen Spektralwert und überlagert die Antworten. Wir rechnen dieselbe Stütze noch einmal und
vergleichen.

Die Beispieldatei [antwortspektrum_beispiel_2.d2beam](beispiele/antwortspektrum_beispiel_2.d2beam) ist Beispiel 1
mit eingeschaltetem multimodalen Verfahren (und den Angaben zu den Verschiebungen für Beispiel 3).

## Schritt 1: Multimodales Verfahren einschalten

Im Dialog **Antwortspektrum** setzt du den Haken bei **Multimodales Verfahren**:

![Dialog Antwortspektrum: multimodales Verfahren](bilder/app/b2_dialog_multimodal.png)

- **Überlagerung CQC** mit $\xi = 5$ % (wie das Spektrum). SRSS ginge hier auch, weil die Perioden weit
  auseinanderliegen; CQC ist nie schlechter.
- **Grundzustand:** Kombination 3, die quasi-ständige Kombination $G + 0{,}3\,Q$ aus Beispiel 1. Ausgegeben werden
  dann max/min = Grundzustand ± E.

Das Ersatzkraftverfahren darf eingeschaltet bleiben; beide Verfahren laufen in derselben Rechnung.

## Schritt 2: Rechnen und Ergebnisse

Nach dem Rechnen steht im Ausdruck ein eigener Abschnitt zum multimodalen Verfahren. Zuerst die Eigenformen mit ihren Spektralwerten:

![Ausdruck: Eigenformen und Spektralwerte des multimodalen Verfahrens](bilder/app/b2_ausdruck_eigenformen.png)

Eigenform 1 liegt auf dem fallenden Ast ($S_d = 0{,}5328$ m/s²), Eigenform 2 mit $T_2 = 0{,}164$ s auf dem Plateau
($S_d = 1{,}5$ m/s²). Beide zusammen aktivieren 100 % der Masse; die Norm verlangt mindestens 90 % (EN 1998-1,
4.3.3.3.1(3)).

Dann folgen Knotenverschiebungen, Lagerreaktionen, Stabendgrößen und die Schnittgrößen entlang der Stäbe, jeweils
mit stat., E, max und min:

![Ausdruck: Stabendgrößen mit Grundzustand, E, max und min](bilder/app/b2_ausdruck_stabenden.png){width=70%}

Im Register Ergebnisse zeigt die Auswahl **Antwortspektrum (multimodal)** die Hüllkurven:

![Hüllkurve des Moments aus dem multimodalen Verfahren](bilder/app/b2_grafik_multimodal.png){width=60%}

## Schritt 3: Vergleich der Verfahren

| | Fußschub [kN] | $M_\text{Fuß}$ [kNm] | $M$ bei 3 m [kNm] |
|:---|---:|---:|---:|
| Eigenform 1 | 12,014 | 57,822 | 21,781 |
| Eigenform 2 | 11,178 | 17,213 | −16,320 |
| CQC (d2beam) | 16,427 | 60,366 | 27,188 |
| SRSS | 16,409 | 60,330 | 27,217 |
| Ersatzkraftverfahren | 15,984 | 76,93 | 28,98 |

Die Werte je Eigenform sind $V_j = S_d(T_j)\cdot M^*_j$, also $0{,}5328\cdot 22{,}548 = 12{,}01$ kN und
$1{,}5\cdot 7{,}452 = 11{,}18$ kN. SRSS ist $\sqrt{57{,}822^2 + 17{,}213^2} = 60{,}33$ kNm. CQC nimmt die Kopplung
der Eigenformen dazu; bei $T_1/T_2 = 5{,}15$ ist sie mit $\rho_{12} = 0{,}0022$ verschwindend klein.

Beim **Fußschub** liegen beide Verfahren nahe beieinander. Beim **Fußmoment** liefert das Ersatzkraftverfahren 27 %
mehr: Es setzt die ganze Masse mit dem Hebelarm der Grundeigenform an, während die zweite Eigenform viel Schub, aber
wenig Moment bringt.

## Was du daraus lernst

- $E$ hat **kein Vorzeichen**, und die Werte verschiedener Größen gehören nicht zusammen: Das größte Fußmoment und
  die größte Kopfverschiebung treten nicht im selben Augenblick auf. Deshalb gibt d2beam je Größe max/min aus.
- Das Ersatzkraftverfahren liegt bei regelmäßigen Tragwerken meist **auf der sicheren Seite**. Das multimodale
  Verfahren ist genauer und bei unregelmäßigen Tragwerken vorgeschrieben (EN 1998-1, 4.3.3.1).
- Der Grundzustand wird nur addiert: max = stat + E, min = stat − E. Er sollte deshalb die quasi-ständige
  Kombination sein, nicht eine Kombination mit Teilsicherheitsbeiwerten.

## Typische Fehler

- **Grundzustand mit E darin:** Enthält die Kombination schon den Lastfall E, zählt das Beben doppelt.
- **Zu wenige Eigenformen:** Bei größeren Systemen die Anzahl der Eigenwerte erhöhen, bis $\sum M^*_x \ge 90$ %
  ist; d2beam weist darauf hin.

# Beispiel 3: Verschiebungen, Stockwerksverschiebung und θ

## Die Aufgabe

Die Rechnung mit dem Bemessungsspektrum ist um $q$ abgemindert. Ihre Verschiebungen $d_e$ sind deshalb zu klein:
Das Tragwerk plastiziert und verformt sich etwa so weit wie ein elastisches unter dem vollen Spektrum. EN 1998-1,
4.3.4, setzt dafür

$$
d_s = q_d\cdot d_e
$$

mit $q_d = q$, wenn nichts anderes festgelegt ist. Mit $d_s$ werden die **Stockwerksverschiebung** für die
Schadensbegrenzung (4.4.3.2) und der Beiwert $\theta$ für die Theorie II. Ordnung (4.4.2.2) nachgewiesen. Wir
bleiben bei der Stütze aus Beispiel 2.

## Schritt 1: Eingaben im Dialog

Ganz unten im Dialog **Antwortspektrum** steht der Abschnitt **Verschiebungen und Stockwerksverschiebung**:

![Dialog Antwortspektrum: Verschiebungen und Stockwerksverschiebung](bilder/app/b3_dialog_verschiebung.png)

- $q_d$ leer: d2beam nimmt $q = 1{,}5$ des Spektrums.
- **$d_s$ höchstens wie aus dem elastischen Spektrum** bleibt eingeschaltet (EN 1998-1, 4.3.4). Hier greift die
  Grenze nicht: Beide Perioden liegen über $T_B$, und dort ist das elastische Spektrum genau $q$-mal so groß wie
  das Bemessungsspektrum.
- $\nu = 0{,}5$: Der Nationale Anhang 2011 legt $\nu$ nicht fest, d2beam weist darauf hin; 0,5 ist die Empfehlung
  der EN für Bedeutungskategorie II.
- **Grenze** $d_r\cdot\nu/h \le 0{,}005$ für spröde nichttragende Bauteile am Tragwerk.
- **Geschossebenen** −3; −6. Ohne Eingabe nimmt d2beam alle Knotenhöhen; das wäre hier dasselbe, aber bei Knoten
  in Stützen zwischen den Decken nicht.

Die Verschiebungen rechnet d2beam bei beiden Verfahren mit; einschalten musst du nichts.

## Schritt 2: Ergebnis

Im Ausdruck steht am Ende des multimodalen Abschnitts die Tabelle der Geschosse und die Tabelle für $\theta$:

![Ausdruck: Verschiebungen, Stockwerksverschiebung und θ je Geschoss](bilder/app/b3_ausdruck_verschiebung.png)

## Schritt 3: Mit der Handrechnung vergleichen

**Verschiebungen.** $d_e$ sind die überlagerten Verschiebungen aus Beispiel 2: 4,333 mm in 3 m und 13,123 mm oben.
Mit $q_d = 1{,}5$ wird $d_s = 6{,}499$ und $19{,}685$ mm.

**Stockwerksverschiebung.** Im oberen Geschoss ist $d_r = 13{,}307$ mm und nicht $19{,}685 - 6{,}499 = 13{,}186$ mm.
Beim multimodalen Verfahren bildet d2beam den Unterschied **je Eigenform** und überlagert erst dann. Das ist
richtig, weil die größten Verschiebungen der beiden Decken nicht gleichzeitig auftreten. Der Nachweis:

$$
\frac{d_r\cdot\nu}{h} = \frac{13{,}307\cdot 0{,}5}{3000} = 0{,}00222 \le 0{,}005 .
$$

**Beiwert θ** (EN 1998-1, Gl. 4.4) je Geschoss:

$$
\theta = \frac{P_{tot}\cdot d_r}{V_{tot}\cdot h}, \qquad
\theta_{oben} = \frac{100\cdot 13{,}307}{9{,}063\cdot 3000} = 0{,}049, \qquad
\theta_{unten} = \frac{300\cdot 6{,}499}{16{,}427\cdot 3000} = 0{,}040 .
$$

$P_{tot}$ ist die Gewichtskraft über dem Geschoss, $V_{tot}$ die Geschossquerkraft aus E. Beide $\theta$ liegen
unter 0,1, die Theorie II. Ordnung braucht also nicht berücksichtigt zu werden. Bei $0{,}1 < \theta \le 0{,}2$
würde d2beam alle Erdbebengrößen mit $1/(1-\theta_{max})$ vergrößern (Haken im Dialog), über 0,2 musst du die
Kombination mit dem Lastfall E nach Theorie II. Ordnung rechnen.

d2beam nimmt $P_{tot}$ aus den Massen, also 300 kN unter dem unteren Geschoss. Gemeint ist in der Norm die
Gewichtskraft der Erdbebensituation, $179 + 100 + 0{,}3\cdot 100 = 309$ kN. Mit $\varphi < 1$ liegt $P_{tot}$ daher
etwas zu niedrig; der Ausdruck weist darauf hin. Hier ändert das $\theta_{unten}$ nur von 0,040 auf 0,041.

Das **Ersatzkraftverfahren** gibt im selben Ausdruck eine eigene Tabelle aus. Weil es die ganze Masse in der
Grundeigenform ansetzt, sind die Verschiebungen größer ($d_s = 26{,}18$ mm oben, $\theta_{oben} = 0{,}061$).

## Was du daraus lernst

- Die Verschiebungen aus dem Bemessungsspektrum sind **nicht** die wirklichen: Erst $d_s = q_d\cdot d_e$ geht in
  die Nachweise.
- Die Stockwerksverschiebung ist beim multimodalen Verfahren **nicht** die Differenz der überlagerten
  Verschiebungen.
- $\theta$ zeigt, ob die Normalkraft das Tragwerk im Beben merklich weicher macht. Bei schlanken, hoch belasteten
  Stützen kommt man schnell über 0,1.

# Beispiel 4: eine Schule in Darmstadt, alte und neue Norm

## Die Aufgabe

Die Spektren haben sich mit den Normen stark geändert. DIN 4149:2005 und DIN EN 1998-1/NA:2011 teilen Deutschland in
**Erdbebenzonen** ein. DIN EN 1998-1/NA:2023-11 gibt stattdessen für jeden Ort die **spektrale Antwortbeschleunigung**
$S_{aP,R}$ an und hat auch die Beiwerte für den Untergrund neu festgelegt. Was das ausmacht, siehst du an einer Stadt mit zwei ganz
verschiedenen Untergründen.

Darmstadt liegt am Rand des Rheingrabens, und eine Verwerfung teilt die Stadt:

- Im **Westen** steht Sand über mächtigen Ablagerungen an. Mitteldichter Sand ist Baugrundklasse C, das tiefe
  Sedimentbecken die geologische Untergrundklasse S, zusammen **C-S**.
- Im **Osten** steht Tiefengestein an. Ist es unverwittert, gilt **A-R**.

Die Stütze aus Beispiel 1 soll jetzt zu einer Schule gehören, also Bedeutungskategorie III mit $\gamma_I = 1{,}2$; $q = 1{,}5$
bleibt. Damit du nur die Wirkung des Spektrums siehst, bleiben auch Lasten, Massen und Perioden wie in Beispiel 1. (In einer
wirklichen Schule wäre die Nutzlast Kategorie C mit $\psi_2 = 0{,}6$, die Masse also etwas größer.)

Die Beispieldateien sind
[antwortspektrum_beispiel_4_west.d2beam](beispiele/antwortspektrum_beispiel_4_west.d2beam) und
[antwortspektrum_beispiel_4_ost.d2beam](beispiele/antwortspektrum_beispiel_4_ost.d2beam).

## Schritt 1: Den Standortwert holen

Wähl im Dialog **Antwortspektrum** die Norm **DIN EN 1998-1/NA:2023-11** und klick auf **Spektrum beim GFZ abfragen**. Auf der Seite
des GFZ gibst du den Ort ein und wählst **10 % in 50 Jahren (475 Jahre)**. Über dem Diagramm steht für die Stelle
8,65° O, 49,87° N in Darmstadt $S_{aP,R} = 0{,}9096$ m/s². Den Wert trägst du ein.

Das GFZ zeigt drei Kurven: Mittelwert, Median und 84-%-Fraktile. Nach der Norm (Anhang NA.I) gilt der **Mittelwert**, und zwar
gemittelt über die Perioden 0,1 s, 0,15 s und 0,2 s:

$$
S_{aP,R} = \frac{0{,}9924 + 0{,}9616 + 0{,}7749}{3} = 0{,}9096\ \text{m/s}^2 .
$$

Mit dem Median kämen nur 0,780 m/s² heraus, 14 % zu wenig. Der Wert gilt immer für Fels (A-R). Den Untergrund bringst du erst mit
der Auswahl **Untergrundverhältnisse** hinein.

$S_{aP,R}$ hängt vom Ort ab und kann sich auch innerhalb einer Stadt ändern. Frag deshalb immer mit der **genauen Lage des Bauwerks** ab,
nicht nur mit dem Namen der Stadt. Hier rechnen wir im Westen und im Osten mit demselben Wert, damit du nur den Einfluss des
Untergrunds siehst.

![Dialog Antwortspektrum für den Westen: $S_{aP,R}$, Untergrund C-S und $\gamma_I = 1{,}2$](bilder/app/b4_dialog_spektrum.png)

## Schritt 2: Muss überhaupt nachgewiesen werden?

Ist $a_g\cdot S \le 0{,}5$ m/s², liegt nach dem Nationalen Anhang ein Fall **sehr geringer Seismizität** vor. DIN EN 1998 braucht dann
nicht beachtet zu werden (3.2.1(5)P). Mit $a_{gR} = S_{aP,R}/2{,}5 = 0{,}364$ m/s² und $a_g = 1{,}2\cdot 0{,}364 = 0{,}437$ m/s²
wird

- im Westen $a_g\cdot S = 0{,}437\cdot 1{,}30 = 0{,}568$ m/s²: Der Nachweis ist nötig.
- im Osten $a_g\cdot S = 0{,}437\cdot 1{,}00 = 0{,}437$ m/s²: Der Nachweis kann entfallen. d2beam weist im Dialog darauf hin.

Die Grenze liegt für die Schule im Westen bei $S_{aP,R} = 0{,}5\cdot 2{,}5/(1{,}2\cdot 1{,}30) = 0{,}80$ m/s², im Osten bei
$0{,}5\cdot 2{,}5/1{,}2 = 1{,}04$ m/s². Ein etwas anderer Standortwert kann die Antwort also umdrehen.

Ein Wohnhaus ($\gamma_I = 1{,}0$) läge auch im Westen mit 0,473 m/s² knapp unter der Grenze.

## Schritt 3: Rechnen und vergleichen

Rechne beide Dateien. Im Westen steht im Ausdruck:

![Ausdruck: Ersatzkraftverfahren für den Westen von Darmstadt](bilder/app/b4_ausdruck_west.png)

Von Hand: $T_1 = 0{,}8446$ s liegt hinter $T_C = 0{,}5$ s, also

$$
S_d(T_1) = a_g\cdot S\cdot\frac{2{,}5}{q}\cdot\frac{T_C}{T_1}
= 0{,}4366\cdot 1{,}30\cdot\frac{2{,}5}{1{,}5}\cdot\frac{0{,}5}{0{,}8446} = 0{,}560\ \text{m/s}^2 ,
$$

$$
F_b = S_d(T_1)\cdot m\cdot\lambda = 0{,}560\cdot 30\cdot 1{,}0 = 16{,}80\ \text{kN} .
$$

Stell jetzt im Dialog die Norm auf **DIN 4149:2005-04** um: Erdbebenzone 1, derselbe Untergrund, $\gamma_I = 1{,}2$ und
$q = 1{,}5$. Mit $a_g = 0{,}4$ m/s² bekommst du die Spalten „alt“:

| | West, alt | West, neu | Ost, alt | Ost, neu |
|:-----------------------------|---------:|---------:|---------:|---------:|
| $\gamma_I\cdot a_g$ bzw. $\gamma_I\cdot a_{gR}$ [m/s²] | 0,480 | 0,437 | 0,480 | 0,437 |
| $S$ | 0,75 | 1,30 | 1,00 | 1,00 |
| $T_C$ [s] | 0,5 | 0,5 | 0,2 | 0,2 |
| Plateau von $S_d$ [m/s²] | 0,600 | 0,946 | 0,800 | 0,728 |
| $S_d(T_1)$ [m/s²] | 0,355 | 0,560 | 0,189 | 0,172 |
| $F_b$ [kN] | 10,66 | 16,80 | 5,68 | 5,17 |
| $M_\text{Fuß}$ aus E [kNm] | 51,29 | 80,86 | 27,35 | 24,88 |

![Bemessungsspektren nach DIN 4149 und nach DIN EN 1998-1/NA:2023-11 für die beiden Seiten der Verwerfung](bilder/app/b4_spektren.png)

Im Westen wächst die Erdbebenkraft um 58 %, im Osten sinkt sie um 9 %. Der Grund ist $S$: Nach DIN 4149 **vermindert** das tiefe
Sediment die Beschleunigung ($S = 0{,}75$), nach dem heutigen Nationalen Anhang **verstärkt** es sie ($S = 1{,}30$). Für steife
Bauwerke auf dem Plateau hat sich sogar die Reihenfolge umgedreht: Früher war der Osten ungünstiger, heute ist es der Westen.

Im Osten meldet d2beam außerdem, dass $T_1 = 0{,}845$ s größer ist als $4\,T_C = 0{,}8$ s. Das Ersatzkraftverfahren ist dort nicht
mehr zulässig, für einen Nachweis nimmst du das multimodale Verfahren aus Beispiel 2. Hier dienen die Zahlen nur dem Vergleich.

## Was du daraus lernst

- Der **Untergrund** entscheidet oft mehr als der Ort. Zwei Schulen in derselben Stadt bekommen Kräfte, die sich um mehr als das
  Dreifache unterscheiden.
- Eine alte Berechnung nach DIN 4149 lässt sich **nicht** mit einem festen Faktor auf die neue Norm umrechnen. Je nach Untergrund
  wird die Kraft größer oder kleiner.
- Achte bei Unterlagen auf die **Ausgabe** der Norm. Zwischen den Entwürfen und der Ausgabe 2023-11 wurde mehrfach überarbeitet,
  dabei haben sich auch Tabellennummern und Formelzeichen geändert.

## Typische Fehler

- **Untergrund nur nach der Karte:** Nahe einer Verwerfung kann der Untergrund auf kurzer Strecke wechseln. Baugrundklasse und
  geologische Untergrundklasse klärst du für das Grundstück mit dem Baugrundgutachten.
- **Median statt Mittelwert:** Der Wert über dem GFZ-Diagramm ist schon der richtige. Lies nichts aus der blauen Kurve ab.
- **Längere Wiederkehrperiode für die Schule:** Es bleibt bei 475 Jahren, die Bedeutung steckt in $\gamma_I$.
- **A-R für jeden Fels:** Verwittertes Gestein ist B-R oder C-R mit $S = 1{,}25$ bzw. $1{,}50$. Dann läge die Schule auch im Osten über
  der Grenze von 0,5 m/s².

# Beispiel 5: eine eigene Norm

## Die Aufgabe

d2beam kennt die DIN 4149, die EN 1998-1 und deren deutschen Nationalen Anhang. Brauchst du eine andere Norm, gibst du ihre Werte
**einmal** ein und wählst sie danach in jedem Projekt aus. Das geht für alle Normen, deren Bemessungsspektrum die vier Äste der
EN 1998-1, 3.2.2.5, hat und nur andere Zahlen benutzt.

Hier legst du eine **Übungsnorm** an und rechnest damit die Stütze aus Beispiel 1. Die Werte sind **erfunden** und gelten nirgends:

| Baugrundklasse | $S$ | $T_B$ [s] | $T_C$ [s] | $T_D$ [s] |
|:---------------|----:|----:|----:|----:|
| fest | 1,0 | 0,1 | 0,2 | 1,0 |
| weich | 1,5 | 0,1 | 0,3 | 1,0 |

Dazu kommen $\beta_0 = 2{,}4$ (Plateau), der Beginn des ersten Astes mit dem Faktor 1 und die Untergrenze $\beta = 0{,}1$.
Der Standort hat $a_{gR} = 0{,}6$ m/s² und den Untergrund „weich“, das Bauwerk $\gamma_I = 1{,}2$ und $q = 1{,}5$.

Öffne zum Mitmachen die Datei [antwortspektrum_beispiel_1.d2beam](beispiele/antwortspektrum_beispiel_1.d2beam). Das fertige
Beispiel ist [antwortspektrum_beispiel_5.d2beam](beispiele/antwortspektrum_beispiel_5.d2beam).

## Schritt 1: Die Norm anlegen

Klick im Register **Dynamik** auf **Antwortspektrum bearbeiten** und dort unter der Auswahl der Norm auf **Eigene Normen**. Hast du
schon eigene Normen, klick auf **Neu**. Eine neue Norm ist mit den empfohlenen Werten der EN 1998-1, Typ 1, vorausgefüllt.

1. Trag als **Name** „Übungsnorm“ ein. Unter **Quelle, Bemerkung** hältst du fest, woher die Werte kommen, bei einer wirklichen
   Norm also Ausgabe und Tabelle.
2. Überschreib in der Tabelle die Zeile A mit den Werten für „fest“ und die Zeile B mit denen für „weich“. Die Zeilen C, D und E
   löschst du mit dem Kreuz am Ende der Zeile.
3. Gib darunter 2,4 für den **Faktor** $\beta_0$, 1 für den **Beginn des ersten Astes** und 0,1 für die **Untergrenze** $\beta$ ein.
4. Klick auf **Speichern**.

![Dialog „Eigene Normen“ mit der gespeicherten Übungsnorm](bilder/app/b5_dialog_norm.png){width=65%}

## Schritt 2: Als JSON-Datei sichern und ergänzen

Die Norm steht jetzt nur in diesem Browser. Klick unten im Dialog auf **Diese Norm sichern**, dann bekommst du sie als Datei, zum
Weitergeben oder für ein anderes Gerät. Das ist reiner Text, den du mit jedem Texteditor öffnen kannst:

```
{
  "format": "d2beam-eigene-normen",
  "version": 1,
  "normen": [
    {
      "name": "Übungsnorm",
      "quelle": "erfunden, Tutorial Antwortspektrum",
      "beta0": 2.4,
      "a0": 1,
      "beta": 0.1,
      "klassen": [
        { "name": "fest", "S": 1, "T_B": 0.1, "T_C": 0.2, "T_D": 1 },
        { "name": "weich", "S": 1.5, "T_B": 0.1, "T_C": 0.3, "T_D": 1 }
      ]
    }
  ]
}
```

Ergänze im Texteditor eine dritte Baugrundklasse, zum Beispiel zwischen den beiden vorhandenen:

```
        { "name": "mittel", "S": 1.2, "T_B": 0.1, "T_C": 0.25, "T_D": 1 },
```

In der Datei steht bei den Zahlen ein **Punkt** statt des Kommas, und zwischen zwei Zeilen der Tabelle gehört ein Komma, nach der
letzten nicht. Speichere die Datei und hol sie mit **Aus Datei einlesen** zurück. Weil es die Übungsnorm schon mit anderen Angaben
gibt, fragt d2beam, ob es sie ersetzen soll. Antworte mit **ja**, dann hat die Tabelle drei Zeilen. Zum Vergleich gibt es die
ergänzte Datei hier: [uebungsnorm.json](beispiele/uebungsnorm.json). Öffnet der Browser sie als Text, klick mit der rechten Maustaste
auf den Link und speichere das Ziel.

## Schritt 3: Die Norm im Projekt auswählen

Schließ den Dialog „Eigene Normen“. In der Auswahl **Norm** steht jetzt auch die Übungsnorm. Wähl sie aus und gib nur noch das ein,
was zum Projekt gehört: Baugrundklasse **weich**, $a_{gR} = 0{,}6$ m/s², $\gamma_I = 1{,}2$ und $q = 1{,}5$.

![Dialog Antwortspektrum mit der Übungsnorm und ihrem Spektrum](bilder/app/b5_dialog_spektrum.png)

Prüf eine eigene Norm immer an den Kennwerten und an der Grafik, bevor du mit ihr rechnest:

$$
a_g = \gamma_I\cdot a_{gR} = 1{,}2\cdot 0{,}6 = 0{,}72\ \text{m/s}^2 ,
$$

$$
S_{d,max} = a_g\cdot S\cdot\frac{\beta_0}{q} = 0{,}72\cdot 1{,}5\cdot\frac{2{,}4}{1{,}5} = 1{,}728\ \text{m/s}^2 .
$$

Bei $T = 0$ beginnt die Kurve mit $1\cdot a_g\cdot S = 1{,}08$ m/s², und rechts fällt sie nicht unter
$\beta\cdot a_g = 0{,}072$ m/s².

## Schritt 4: Rechnen und mit der Handrechnung vergleichen

Das Ersatzkraftverfahren ist in der Datei schon eingeschaltet. Schließ den Dialog mit **ok** und rechne:

![Ausdruck: Ersatzkraftverfahren mit der Übungsnorm](bilder/app/b5_ausdruck.png)

Massen und Steifigkeit sind dieselben wie in Beispiel 1, also bleibt $T_1 = 0{,}8446$ s. Die Periode liegt zwischen
$T_C = 0{,}3$ s und $T_D = 1$ s:

$$
S_d(T_1) = 1{,}728\cdot\frac{0{,}3}{0{,}8446} = 0{,}6138\ \text{m/s}^2, \qquad
F_b = 0{,}6138\cdot 30\cdot 1{,}0 = 18{,}41\ \text{kN} .
$$

Das lässt sich auch mit Beispiel 1 kontrollieren. Dort waren $S$ und $T_C$ gleich, nur $\gamma_I = 1{,}0$ und $\beta_0 = 2{,}5$.
Die Kräfte wachsen also auf das $1{,}2\cdot 2{,}4/2{,}5 = 1{,}152$-Fache: $F_b = 1{,}152\cdot 15{,}984 = 18{,}41$ kN und
$M_\text{Fuß} = 1{,}152\cdot 76{,}93 = 88{,}62$ kNm.

## Schritt 5: Wenn sich die Norm ändert

Jedes Projekt speichert die Werte seiner Norm **selbst**. Ändere zur Probe im Dialog „Eigene Normen“ bei „weich“ den Wert $S$ auf
1,6, klick auf **Speichern** und schließ ihn. Das Projekt rechnet weiter mit 1,5, und im Dialog Antwortspektrum steht ein Hinweis:

![Hinweis, wenn die Liste andere Werte hat als das Projekt](bilder/app/b5_abgleich.png)

Erst mit **Werte aus meiner Liste übernehmen** gelten die neuen Werte auch im Projekt. So ändert sich eine alte Berechnung nicht
unbemerkt.

Öffnest du die Datei zu Beispiel 5 auf einem Gerät, das die Übungsnorm nicht kennt, rechnet sie trotzdem. In der Auswahl steht dann
„Übungsnorm (nur in diesem Projekt)“, und mit **In meine Liste übernehmen** holst du sie in deine Liste.

## Was du daraus lernst

- Die Norm liefert $S$, $T_B$, $T_C$, $T_D$, $\beta_0$ und $\beta$. Standort und Bauwerk liefern Baugrundklasse, $a_{gR}$,
  $\gamma_I$ und $q$. Nur diese vier Angaben machst du in jedem Projekt neu.
- Zwei Normen mit derselben Form des Spektrums lassen sich mit **einem Faktor** vergleichen, solange $T_C$ gleich ist und $T_1$ auf
  demselben Ast liegt.

## Typische Fehler

- **Norm nicht gesichert:** Die Liste steht nur im Speicher deines Browsers. Löschst du die Websitedaten oder drückst in d2beam auf
  **Löschen**, ist sie weg. Sichere sie deshalb als Datei.
- **$a_g$ statt $a_{gR}$ eingetragen:** d2beam multipliziert selbst mit $\gamma_I$. Trägst du $a_g$ ein, zählt $\gamma_I$ doppelt.
- **Nur die Zahlen verglichen:** Form des Spektrums, Ersatzkraftverfahren, $\theta$ und Stockwerksverschiebung folgen bei einer
  eigenen Norm der EN 1998-1. Prüf, ob deine Norm dort etwas anderes verlangt. Ein vertikales Spektrum gibt es nicht.

# Wie geht es weiter?

- **Vertikalkomponente:** Bei weit gespannten oder lang auskragenden Bauteilen verlangt EN 1998-1, 4.3.3.5.2, auch
  das vertikale Spektrum. Der Haken **Vertikalkomponente (z)** im multimodalen Verfahren rechnet es mit und
  kombiniert die Richtungen nach Gl. 4.20 bis 4.22.
- **Theorie II. Ordnung und nichtlineares Material:** Die Kombinationen mit Lastfall E rechnen so, wie im Register
  Haupt eingestellt. Der Grundzustand des multimodalen Verfahrens ist dann das Ergebnis der Kombination nach
  Theorie II. Ordnung bzw. nichtlinear; $E$ bleibt linear.
- **Bauablauf:** Mit Bauzuständen rechnen Eigenwerte und Antwortspektrum am System am Ende des Bauablaufs; der
  Grundzustand kann das Ende einer Bauphase sein (Tutorial Bauzustände, Theorie-Handbuch Kapitel 17 und 21).
- **Andere Normen:** Im Dialog gibt es außer den hier benutzten auch die
  empfohlenen Werte der EN 1998-1, ein Spektrum mit vier Ästen und eigenen Werten ($a_g$, $S$, $T_B$, $T_C$, $T_D$,
  $\beta_0$, $q$, $\beta$) und eine freie Wertetabelle. Die Werte einer weiteren Norm
  speicherst du wie in Beispiel 5.
