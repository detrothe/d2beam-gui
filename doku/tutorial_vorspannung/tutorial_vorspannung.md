---
title: "Vorspannung mit Spanngliedern – ein Tutorial für d2beam"
lang: de
---

# Worum geht es?

Beton hält viel Druck aus, aber kaum Zug. Ein Träger aus Stahlbeton reißt deshalb schon unter kleinen Lasten auf
der Zugseite. Die **Vorspannung** dreht den Spieß um: Ein gespannter Stahl (der **Spannstahl**, hier eine Litze)
drückt den Beton zusammen, bevor die Lasten kommen. Liegt der Spannstahl unterhalb der Schwerachse, drückt er
den Beton unten stärker als oben und biegt den Träger nach oben. Die späteren Lasten bauen diesen Druck wieder ab,
und der Beton bleibt überdrückt oder bekommt höchstens wenig Zug.

Dieses Tutorial zeigt dir an einem Fertigteilträger, wie du in d2beam

1. einen **Spannstahlsatz** und ein **Spannglied** anlegst und die **Vorspannung** als Elementlast eingibst,
2. die **Spannungen im Beton und im Spannstahl** abliest und von Hand nachrechnest, mit dem Verlust aus der
   elastischen Verkürzung des Betons und der **Übertragungslänge** am Trägerende (Beispiel 1),
3. mit einem **parabelförmigen** Spannglied die Lasten genau ausgleichst (Beispiel 2),
4. bei einem **Zweifeldträger** das **Zwangmoment** aus der Vorspannung findest (Beispiel 3),
5. ein Spannglied **ohne Verbund** rechnest, auch im gerissenen Träger (Beispiel 4).

Alle Beispiele benutzen denselben Querschnitt und dieselbe Vorspannkraft. Die Zahlen sind von Hand nachgerechnet;
du kannst sie mit dem Taschenrechner nachvollziehen. Nur die gerissene Variante in Beispiel 4 braucht den Computer.

Du brauchst dafür Grundkenntnisse in d2beam (Knoten, Stäbe, Lager und Lasten eingeben, Lastfälle und
Kombinationen) und in der Technischen Mechanik (Spannungen aus Normalkraft und Biegung, Kraftgrößenverfahren).
Die Theorie dahinter steht im Theorie-Handbuch, Kapitel 20 (Schichtenstab, Abschnitte „Vorspannung mit sofortigem
Verbund und Spannschloss“, „Timoshenko-Stab mit Bewehrung und Spannglied“, „Tabelle Spannglieder“ und „Spannglied ohne
Verbund“).

> **Funktionsumfang:** d2beam zeigt am Anfang nur, was man für die lineare Statik braucht. Klick im Register **Haupt** beim
> Funktionsumfang auf **ändern** und wähle dort den Baustein **Bauzustände und Vorspannung**, für die gerissene Variante in Beispiel 4 auch **Schichtenquerschnitte (gerissener Beton)**. Öffnest du eine der Beispieldateien,
> blendet d2beam das Nötige von selbst ein.

## Die Idee in d2beam

- Der **Spannstahl** ist ein **Bewehrungssatz** mit der Art „Spannstahl“ (Register **Querschnitte**). Er legt die
  Fläche $A_p$ und den E-Modul $E_p$ fest.
- Das **Spannglied** legt den Verlauf fest: die Höhe $\bar z$ der Spanngliedachse über die **Lauflänge** $s$ (von
  einem Ende des Spannglieds aus gemessen). Ein Spannglied kann über mehrere Stäbe laufen, die auf einer Geraden
  liegen (ein **Strang**). Du legst es an, indem du die Stäbe selektierst und „Selektierte Stäbe editieren“ →
  „Spannglied anlegen (Strang)“ wählst.
- Die **Vorspannung** selbst ist eine **Elementlast** „Vorspannung“ auf den Stäben, mit der Spannung $\sigma_{p0}$
  im Spannstahl. Sie steht in einem eigenen Lastfall, den du wie jeden anderen kombinierst.
- In den Beispielen 1 bis 3 rechnet d2beam mit **sofortigem Verbund** (Spannbett): Der Spannstahl wird gespannt, der Beton betoniert, und
  nach dem Erhärten wird der Spannstahl gelöst. Ab dann haftet er am Beton und macht jede Dehnung des Betons mit.
  Spannglieder **ohne Verbund** zeigt Beispiel 4.
- Beim **Timoshenko-Stab** rechnet d2beam mit **ideellen Querschnittswerten** $A_i$ und $I_i$: Der Spannstahl zählt
  mit $n_p = E_p/E$ zum Querschnitt (dazu im ersten Beispiel mehr). Für den gerissenen
  Zustand brauchst du den Schichtenstab (Variante in Beispiel 4).

## Die Vorzeichen

- Zugspannungen sind positiv, Druckspannungen negativ.
- $z$ zeigt nach unten. $\bar z$ ist der Abstand von der **Oberkante** des Querschnitts, $e$ der Abstand von der
  **Schwerachse**, nach unten positiv.
- Ein Moment ist positiv, wenn es unten Zug erzeugt. Eine Durchbiegung $w$ ist positiv nach unten; eine Überhöhung
  nach oben hat also ein negatives $w$.

# Beispiel 1: Einfeldträger mit geradem Spannglied

## Die Aufgabe

Ein Fertigteilträger aus Beton, 10 m weit gespannt, liegt auf zwei Lagern (links fest, rechts verschieblich).

- Querschnitt Rechteck $b/h = 30/60$ cm, Beton C35/45 mit $E = 33\,000$ MN/m². Damit ist
  $A = 0{,}18$ m², $I = 0{,}3\cdot 0{,}6^3/12 = 0{,}0054$ m⁴, die Schwerachse liegt 30 cm unter der Oberkante.
- Spannstahl St 1660/1860, eine Litzengruppe mit $A_p = 10$ cm² (etwa sieben Litzen 0,6″ mit je 1,40 cm²),
  $E_p = 195\,000$ MN/m².
- Das Spannglied liegt gerade, 50 cm unter der Oberkante, also $e_p = 50 - 30 = 20$ cm unter der Schwerachse.
- Vorspannung im Spannbett $\sigma_{p0} = 1000$ N/mm², also eine Vorspannkraft $P_0 = \sigma_{p0}\cdot A_p = 1000$ kN.
- Eigengewicht und Ausbau $g = 10$ kN/m (davon Eigengewicht $25\cdot 0{,}18 = 4{,}5$ kN/m).

Die Werte sind so gewählt, dass die Rechnung rund bleibt. Im Spannbett darfst du nach EN 1992-1-1, 5.10.2.1,
höchstens $\min(0{,}8\,f_{pk};\ 0{,}9\,f_{p0,1k})$ $= \min(1488;\ 1440) = 1440$ N/mm² aufbringen; in der Praxis nutzt
man das weitgehend aus.

Die Beispieldatei [vorspannung_beispiel_1.d2beam](beispiele/vorspannung_beispiel_1.d2beam) enthält alles, was in
den Schritten 1 bis 5 eingegeben wird.

## Schritt 1: System, Querschnitt und Lasten

Gib den Träger als einen Stab von 10 m ein (Art des Stabes **Timoshenko, 2 Knoten**, Querschnitt „Träger 30/60“) und setze
die beiden Lager. Lege zwei Lastfälle an:

| Lastfall | Bezeichnung | Last |
|:---:|:---|:---|
| 1 | Vorspannung | Elementlast Vorspannung (Schritt 4) |
| 2 | Eigengewicht + Ausbau | Streckenlast $g = 10$ kN/m |

Dazu kommt die Kombination 1 „Vorspannung + g“ mit den Faktoren 1 und 1. Den Querschnitt gibst du im Register
**Querschnitte** mit **neuer Querschnitt** ein (Rechteck, $E = 33\,000$ MN/m², $b = 30$ cm, $h = 60$ cm). Die
Wichte bleibt 0, weil das Eigengewicht schon in der Streckenlast steckt. Wichtig ist die **Höhe** $h$: Ohne sie
kann d2beam das Spannglied nicht in den Querschnitt legen.

![System mit der Streckenlast (Lastfall 2) und der Vorspannung (Lastfall 1); unter dem Stab das Spannglied SG1](bilder/app/b1_system.png)

## Schritt 2: Spannstahlsatz anlegen

Im Register **Querschnitte** klickst du unter **Bewehrungssätze** auf **neuer Bewehrungssatz**:

![Register Querschnitte: Querschnitt, Bewehrungssatz „Litze“ und Spannglied „SG1“](bilder/app/b1_querschnitte.png){width=70%}

Im Dialog stellst du die **Art** auf **Spannstahl (für ein Spannglied)**, wählst die Stahlsorte St 1660/1860 Litze
und trägst in der Tabelle $A_s = 10$ cm² ein. $\bar z$ und Bezug spielen beim Spannstahl keine Rolle; die Höhe
kommt aus dem Verlauf des Spannglieds. Die Klasse der Relaxation (Vorgabe 2) hat hier keine Wirkung, weil die Kombinationen
keine Dauer haben.

![Dialog Bewehrungssatz: Spannstahl St 1660/1860, E_p = 195 000 MN/m², A_p = 10 cm²](bilder/app/b1_dialog_bewehrungssatz.png){width=60%}

## Schritt 3: Spannglied anlegen

Wechsle in das Register **System**. Selektiere den Stab (im Menü „selektiere mehrere Elemente“) und wähle
„Editiere selektierte Elemente“. Im Dialog **Selektierte Stäbe editieren** wählst du **Spannglied anlegen
(Strang)**:

![Dialog Selektierte Stäbe editieren: Spannglied anlegen (Strang)](bilder/app/b1_editieren.png){width=45%}

Mit **ok** öffnet sich der Dialog **Spannglied**. Er ist mit einer Parabel vorbelegt (Enden in halber Höhe, in der
Mitte 10 cm über der Unterkante). Für das gerade Spannglied änderst du die Tabelle auf zwei Punkte:

![Dialog Spannglied: gerade, z̄ = 50 cm von oben bei s = 0 und s = 10 m](bilder/app/b1_dialog_spannglied.png){width=75%}

- **Name** SG1, **Spannstahlsatz** Litze, $\bar z$ **von oben**.
- Punkt 1 bei $s = 0$, Punkt 2 bei $s = 10$ m, beide mit $\bar z = 50$ cm und der Art **frei**. Zwischen zwei freien
  Punkten liegt eine Gerade.
- **Übertragungslänge** $\ell_{pt}$ an beiden Enden 0 (die Variante am Ende des Beispiels setzt sie auf 1 m).

Die Skizze unten im Dialog zeigt den Verlauf im Querschnitt. Welche Stäbe das Spannglied durchläuft, erkennt d2beam
an der Lage: Es liegt auf der Geraden vom Anfang zum Ende des Strangs.

## Schritt 4: Vorspannung als Elementlast

Gib dem Stab im Lastfall 1 die Elementlast **Vorspannung**, $\sigma_v = 1000$ N/mm², und wähle das Spannglied SG1:

![Dialog Elementlasten: Vorspannung σ_v = 1000 N/mm² im Spannglied SG1](bilder/app/b1_dialog_vorspannung.png){width=45%}

Mit Spannglied im Stab ist $\sigma_v$ die Spannung $\sigma_{p0}$ im Spannglied. Ohne Spannglied wirkt $\sigma_v$
beim Timoshenko-Stab zentrisch (über den ganzen Querschnitt), das ist eine andere, einfachere Art der Vorspannung.

## Schritt 5: Rechnen und Spannungen ablesen

Klick im Register Haupt auf **Rechnen**. Im Register **Ausdruck** steht je Lastfall und Kombination die Tabelle
**Schichtspannungen**. Für den Lastfall 1 (nur Vorspannung):

![Ausdruck, Lastfall 1: Spannungen im Beton oben und unten und im Spannglied](bilder/app/b1_ausdruck_spannungen_lf1.png){width=60%}

Der Beton bekommt oben **Zug** (5,31 N/mm²) und unten kräftigen Druck (−16,13 N/mm²). Im Spannglied steht
nicht mehr 1000 N/mm², sondern 925,81 N/mm². Die Schnittgrößen $N$, $M$ und die Lagerkräfte sind im Lastfall 1
alle null. Warum, siehst du in der Handrechnung.

## Schritt 6: Mit der Handrechnung vergleichen

**Ideelle Querschnittswerte.** Nach dem Lösen haftet der Spannstahl am Beton. Er wirkt dann wie ein Stück Beton
mit der $n_p$-fachen Steifigkeit:

$$
n_p = \frac{E_p}{E} = \frac{195\,000}{33\,000} = 5{,}909 .
$$

Weil dort, wo der Spannstahl liegt, kein Beton ist, zählt er mit $(n_p - 1)\,A_p$. Die Schwerachse lässt d2beam beim
Beton (das Spannglied läuft im Allgemeinen schräg durch den Stab, deshalb verschiebt es die Achse nicht), also

$$
A_i = A + (n_p - 1)\,A_p = 0{,}18 + 4{,}909\cdot 0{,}001 = 0{,}18491\ \text{m}^2 ,
$$
$$
I_i = I + (n_p - 1)\,A_p\,e_p^2 = 0{,}0054 + 4{,}909\cdot 0{,}001\cdot 0{,}2^2 = 0{,}0055964\ \text{m}^4 .
$$

**Spannungen.** Die Vorspannkraft $P_0 = 1000$ kN greift mit dem Hebelarm $e_p = 0{,}2$ m an. Der Beton (mit dem
haftenden Spannstahl) bekommt die Druckkraft $P_0$ und das Moment $P_0\cdot e_p = 200$ kNm, das unten drückt:

$$
\sigma_c(e) = -\frac{P_0}{A_i} - \frac{P_0\,e_p}{I_i}\,e
= -5{,}408 - 35{,}737\cdot e\ \ [\text{N/mm}^2,\ e\ \text{in m}] .
$$

Oben ($e = -0{,}3$ m) ist $\sigma_c = -5{,}408 + 10{,}721 = +5{,}31$ N/mm², unten ($e = +0{,}3$ m)
$\sigma_c = -5{,}408 - 10{,}721 = -16{,}13$ N/mm². In Höhe des Spannglieds ($e = 0{,}2$ m) ist
$\sigma_c = -12{,}556$ N/mm².

**Verlust aus elastischer Verkürzung.** Der Spannstahl haftet am Beton und verkürzt sich mit ihm. Seine Spannung
ändert sich um das $n_p$-fache der Betonspannung an seiner Stelle:

$$
\Delta\sigma_p = n_p\cdot\sigma_c(e_p) = 5{,}909\cdot(-12{,}556) = -74{,}19\ \text{N/mm}^2, \qquad
\sigma_p = \sigma_{p0} + \Delta\sigma_p = 925{,}81\ \text{N/mm}^2 .
$$

Von den 1000 kN im Spannbett bleiben also 925,8 kN, ein Verlust von 7,4 %. Genau das zeigt die Tabelle
**Spannglieder** im Ausdruck:

![Ausdruck, Lastfall 1: Tabelle Spannglieder mit σ_p0, Δσ_p, σ_p und P = σ_p · A_p](bilder/app/b1_ausdruck_spannglied_lf1.png)

**Warum $N = M = 0$?** Die Schnittgrößen in d2beam gehören zum **Gesamtquerschnitt**, also Beton und Spannstahl
zusammen. Die Vorspannung ist eine innere Kraft: Der Spannstahl zieht, der Beton drückt, beide gleich stark. Beim
statisch bestimmt gelagerten Träger gibt es keine äußere Kraft, die etwas dagegen hält, also sind $N$, $M$ und die
Lagerkräfte null. Was der Beton allein spürt, sind die Spannungen oben, $P_0$ und $P_0\,e_p$.

**Überhöhung.** Der Beton bekommt das konstante Moment $-P_0\,e_p$ (oben Zug) und biegt sich nach oben:

$$
w(L/2) = -\frac{P_0\,e_p\,L^2}{8\,EI_i} = -\frac{200\cdot 10^2}{8\cdot 33\,000\,000\cdot 0{,}0055964}
= -0{,}01354\ \text{m} = -13{,}54\ \text{mm} .
$$

Das Minus heißt: nach oben. Das rechte Lager wandert um $u = -P_0\,L/(E A_i) = -1{,}64$ mm nach links, weil der
Träger kürzer wird. Im Register **Ergebnisse** siehst du die Verformung:

![Verformung im Lastfall 1: Überhöhung nach oben (die Grafik beschriftet den Betrag der Verschiebung mit u)](bilder/app/b1_grafik_verformung_lf1.png)

## Schritt 7: Vorspannung und Eigengewicht

Einen Träger ohne Lasten gibt es nicht: Beim Lösen im Spannbett hebt er sich und trägt sofort sein Eigengewicht.
Die Kombination 1 enthält beides. Das Moment aus $g$ ist in der Mitte $g\,L^2/8 = 125$ kNm und gibt dort

$$
\sigma_c = \pm\frac{125\cdot 0{,}3}{0{,}0055964} = \pm 6{,}70\ \text{N/mm}^2 \ \ (\text{oben Druck, unten Zug}) .
$$

Zusammen mit der Vorspannung wird der Beton in Feldmitte oben $5{,}31 - 6{,}70 = -1{,}39$ N/mm² und unten
$-16{,}13 + 6{,}70 = -9{,}43$ N/mm². Er ist dort überall überdrückt:

![Ausdruck, Kombination 1: Spannungen in Element 1.1 und 1.2](bilder/app/b1_ausdruck_spannungen_k1.png){width=60%}

Auch der Spannstahl merkt die Last. Er haftet am Beton und wird bei der Biegung mitgedehnt. An seiner Stelle ist
$\sigma_c = +125\cdot 0{,}2/0{,}0055964 = +4{,}467$ N/mm², also

$$
\Delta\sigma_p = -74{,}19 + 5{,}909\cdot 4{,}467 = -74{,}19 + 26{,}40 = -47{,}79\ \text{N/mm}^2,
\qquad \sigma_p = 952{,}21\ \text{N/mm}^2 .
$$

![Ausdruck, Kombination 1: Tabelle Spannglieder; in der Mitte trägt der Spannstahl mehr](bilder/app/b1_ausdruck_spannglied_k1.png)

Die Durchbiegung aus $g$ ist $5\,g\,L^4/(384\,EI_i) = 7{,}05$ mm nach unten; mit der Überhöhung bleiben
$-13{,}54 + 7{,}05 = -6{,}49$ mm nach oben.

## Schritt 8: Variante mit Übertragungslänge

An den Auflagern ist das Moment aus $g$ null. Dort bleibt oben die volle Zugspannung von 5,31 N/mm². Der Beton
C35/45 hat eine mittlere Zugfestigkeit $f_{ctm} = 3{,}2$ N/mm²: Der Träger würde an den Enden oben reißen.

In Wirklichkeit ist die Vorspannkraft am Trägerende aber noch gar nicht da. Der Spannstahl gibt seine Kraft über
den Verbund ab, und das braucht eine gewisse Länge, die **Übertragungslänge** $\ell_{pt}$ (EN 1992-1-1, 8.10.2.2).
Am Ende ist die Spannung im Spannstahl null, nach $\ell_{pt}$ hat sie den vollen Wert. d2beam lässt sie dazwischen
linear ansteigen.

Die Datei [vorspannung_beispiel_1_lpt.d2beam](beispiele/vorspannung_beispiel_1_lpt.d2beam) ist Beispiel 1 mit
$\ell_{pt} = 1$ m an beiden Enden (im Dialog Spannglied). Im Register **Ergebnisse** schaltest du im Bedienfeld
**Spannglieder σ_p** ein:

![Spannglieder σ_p im Lastfall 1: σ_p steigt auf dem ersten Meter von 0 auf 925,8 N/mm²; gestrichelt σ_p0 mit der Übertragungslänge](bilder/app/b1_grafik_sp_lpt.png)

Die Fläche ist $\sigma_p$, die gestrichelte Linie die eingeprägte Spannung $\sigma_{p0}$ mit dem Anteil der
Übertragungslänge. Der Abstand der beiden Linien ist $\Delta\sigma_p$, der Verlust aus dem Verbund. Mit der Maus
siehst du $\sigma_p$ und $P$ an jeder Stelle.

Bei $x = 1$ m ist die Vorspannung voll, das Moment aus $g$ aber schon $g\,x\,(L - x)/2 = 45$ kNm. Oben ist dort
$\sigma_c = 5{,}31 - 45\cdot 0{,}3/0{,}0055964/1000$ $= 5{,}31 - 2{,}41 = 2{,}90$ N/mm², weniger als $f_{ctm}$:

![Ausdruck, Kombination 1 mit Übertragungslänge: Element 1.1 (0 bis 1 m) und 1.2](bilder/app/b1_ausdruck_spannungen_lpt_k1.png){width=60%}

d2beam teilt den Stab an der Stelle $\ell_{pt}$ von selbst (Elemente 1.1 bis 1.4).

## Was du daraus lernst

- Die Vorspannung ist eine **innere** Kraft. Beim statisch bestimmten Träger macht sie keine Schnittgrößen am
  Gesamtquerschnitt und keine Lagerkräfte, aber Spannungen im Beton und eine Überhöhung.
- Der Spannstahl verliert beim Lösen einen Teil seiner Spannung, weil sich der Beton verkürzt:
  $\Delta\sigma_p = n_p\cdot\sigma_c(e_p)$. Spätere Lasten ändern $\sigma_p$ auf dieselbe Weise.
- Ein gerades Spannglied passt nur in der Feldmitte zum Moment aus den Lasten. An den Enden drückt es den Beton
  zu exzentrisch. Abhilfe schaffen die Übertragungslänge, ein Spannglied, das an den Enden höher liegt (Beispiel 2),
  oder ein Teil der Litzen, die an den Enden ohne Verbund bleiben.

## Typische Fehler

- **Querschnitt ohne Höhe:** Für ein Spannglied braucht der Querschnitt die Höhe $h$ und den E-Modul. d2beam meldet
  das beim Rechnen.
- **Bewehrungssatz mit der Art Betonstahl:** Im Dialog Spannglied stehen nur Sätze mit der Art Spannstahl.
- **Vorspannung ohne Spannglied:** Fehlt die Auswahl SG1 und läuft kein Spannglied durch den Stab, wirkt $\sigma_v$
  zentrisch auf den ganzen Querschnitt, und es gibt keine Überhöhung.
- **Stab läuft gegen das Spannglied:** Alle Stäbe eines Strangs müssen in dieselbe Richtung laufen wie das
  Spannglied. Sonst meldet d2beam „Stab umdrehen“.

# Beispiel 2: Parabelförmiges Spannglied und Lastausgleich

## Die Aufgabe

Das gerade Spannglied hat den Träger an den Enden unnötig verbogen. Besser folgt das Spannglied dem Momentenverlauf
der Lasten: in der Mitte tief, an den Enden in der Schwerachse. Wir nehmen denselben Träger und dieselbe
Vorspannung, aber ein **parabelförmiges** Spannglied mit $\bar z = 30$ cm an den Enden ($e = 0$) und $\bar z = 50$ cm
in der Mitte ($e = 0{,}2$ m). Der **Stich** ist $f = 0{,}2$ m. Zur Last $g = 10$ kN/m kommt im Lastfall 3 eine
Nutzlast $q = 6$ kN/m.

Die Beispieldatei [vorspannung_beispiel_2.d2beam](beispiele/vorspannung_beispiel_2.d2beam) enthält die
Lastfälle 1 bis 3, die Kombination 1 (Vorspannung + g + q) und die Kombination 2 (Vorspannung + g).

Ein Hinweis zur Praxis: Parabelförmige Spannglieder sind meist Spannglieder in Hüllrohren, die nach dem Erhärten
gespannt und dann verpresst werden (**nachträglicher Verbund**). Den rechnet d2beam noch nicht, wir nehmen hier den
sofortigen Verbund.
Der Unterschied liegt hier nur im Verlust aus der elastischen Verkürzung: Beim nachträglichen Verbund gibt es ihn
für ein einzelnes Spannglied nicht, weil die Presse gegen den schon verkürzten Beton spannt. Zum Lernen ist das
unerheblich.

## Schritt 1: Spannglied als Parabel

Der Dialog **Spannglied** braucht drei Punkte:

![Dialog Spannglied: Parabel, freie Enden bei z̄ = 30 cm, Tiefpunkt bei s = 5 m mit z̄ = 50 cm](bilder/app/b2_dialog_spannglied.png){width=75%}

- $s = 0$: $\bar z = 30$ cm, **frei** (Anker am Trägerende),
- $s = 5$ m: $\bar z = 50$ cm, **Hoch-/Tiefpunkt**,
- $s = 10$ m: $\bar z = 30$ cm, **frei**.

Neben einem freien Punkt liegt eine Parabel mit dem Scheitel im Hoch-/Tiefpunkt. Die beiden Hälften bilden so
zusammen eine einzige Parabel mit waagerechter Tangente in der Mitte. Das ist übrigens fast genau die Vorbelegung
des Dialogs.

## Schritt 2: Die Umlenkkraft

Ein gekrümmtes Spannglied drückt quer zu seiner Achse gegen den Beton, so wie ein gespanntes Seil gegen eine Rolle.
Bei einer Parabel mit dem Stich $f$ ist diese **Umlenkkraft** gleichmäßig verteilt:

$$
u = \frac{8\,P_0\,f}{L^2} = \frac{8\cdot 1000\cdot 0{,}2}{10^2} = 16\ \text{kN/m}\ \ (\text{nach oben}) .
$$

Der Beton spürt also eine Gleichlast von 16 kN/m nach oben und an den Enden die Druckkraft $P_0$ in der
Schwerachse. Das ist das **Lastausgleichsverfahren**: Die Vorspannung wird durch die Lasten ersetzt, die das
Spannglied auf den Beton ausübt. d2beam rechnet anders (mit der Vordehnung des Spannstahls im Querschnitt), kommt
aber auf dasselbe.

## Schritt 3: Lastfall 1 nachrechnen

Für die Überhöhung brauchst du $I_i$ mit dem Mittel von $e^2$ über die Parabel. Für jede Hälfte ist das Mittel von
$e(x)^2 = (0{,}2\cdot 4\,x\,(L-x)/L^2)^2$ gleich $0{,}2^2\cdot 8/15 = 0{,}021333$ m², also

$$
I_i = 0{,}0054 + 4{,}909\cdot 0{,}001\cdot 0{,}021333 = 0{,}0055047\ \text{m}^4,
\qquad EI_i = 181\,656\ \text{kNm}^2 .
$$

Die Gleichlast $u$ nach oben biegt den Träger um

$$
w(L/2) = -\frac{5\,u\,L^4}{384\,EI_i} = -\frac{5\cdot 16\cdot 10^4}{384\cdot 181\,656} = -11{,}47\ \text{mm} .
$$

Das ist weniger als beim geraden Spannglied (13,54 mm), weil das Moment $P_0\,e(x)$ zu den Enden hin abnimmt. Die
Spannungen an den Enden sind jetzt zentrisch, $-P_0/A_i = -5{,}41$ N/mm² über den ganzen Querschnitt, ohne Zug oben:

![Ausdruck, Lastfall 1: am Ende −5,41 N/mm² oben und unten, in der Mitte wie beim geraden Spannglied](bilder/app/b2_ausdruck_spannungen_lf1.png){width=60%}

Weil $\sigma_c(e_p)$ jetzt von Stelle zu Stelle anders ist, ist auch der Verlust verschieden: am Ende
$\Delta\sigma_p = 5{,}909\cdot(-5{,}408) = -31{,}96$ N/mm², in der Mitte $\Delta\sigma_p = 5{,}909\cdot(-12{,}675) = -74{,}90$ N/mm², also $\sigma_p = 925{,}10$ N/mm² (etwas mehr Verlust als in
Beispiel 1, weil $I_i$ hier kleiner ist).

![Verformung im Lastfall 1: Überhöhung 11,5 mm](bilder/app/b2_grafik_verformung_lf1.png)

## Schritt 4: Lastausgleich

Die Kombination 1 enthält $g + q = 16$ kN/m nach unten, genau so viel wie die Umlenkkraft nach oben. Das Moment aus
den Lasten ist überall so groß wie $P_0\,e(x)$:

$$
M(x) = \frac{16\,x\,(L-x)}{2} = 8\,x\,(10 - x), \qquad P_0\,e(x) = 1000\cdot 0{,}2\cdot\frac{4\,x\,(10-x)}{100} = 8\,x\,(10-x) .
$$

Der Beton bekommt dann keine Biegung mehr, nur noch die Druckkraft $P_0$: überall $\sigma_c = -5{,}41$ N/mm², keine
Durchbiegung, und der Spannstahl hat überall $\sigma_p = 968{,}04$ N/mm².

![Ausdruck, Kombination 1: überall σ_c = −5,41 N/mm²](bilder/app/b2_ausdruck_spannungen_k1.png){width=60%}

![Ausdruck, Kombination 1: keine Durchbiegung](bilder/app/b2_ausdruck_verformung_k1.png){width=55%}

In der Kombination 2 (ohne Nutzlast) bleibt ein Rest der Umlenkkraft von $16 - 10 = 6$ kN/m nach oben; die
Überhöhung ist dann $11{,}47\cdot 6/16 = 4{,}30$ mm.

## Was du daraus lernst

- Ein Spannglied, das dem Momentenverlauf folgt, gleicht die Lasten aus. Die Vorspannung wirkt dann wie eine
  Gleichlast nach oben, $u = 8\,P\,f/L^2$.
- Unter der ausgeglichenen Last ist der Beton nur zentrisch gedrückt und biegt sich nicht. Jede andere Last
  (weniger oder mehr) wirkt wie bei einem Träger ohne Vorspannung.
- Bemessen wird meist so, dass die ständigen Lasten (oder ein Teil der veränderlichen) ausgeglichen sind.

# Beispiel 3: Zweifeldträger und Zwangmoment

## Die Aufgabe

Jetzt legen wir zwei Felder von 10 m zu einem Durchlaufträger zusammen (Lager bei 0, 10 und 20 m) und spannen
ihn mit einem **geraden** Spannglied über die ganze Länge, $\bar z = 50$ cm, $P_0 = 1000$ kN, nur Lastfall 1.

Die Beispieldatei [vorspannung_beispiel_3.d2beam](beispiele/vorspannung_beispiel_3.d2beam) enthält zwei Stäbe.
Für das Spannglied selektierst du **beide** Stäbe und legst wie in Beispiel 1 ein Spannglied mit zwei freien
Punkten bei $s = 0$ und $s = 20$ m an. Die Vorspannung gibst du auf beiden Stäben ein.

![System des Zweifeldträgers mit dem Spannglied über beide Stäbe](bilder/app/b3_system.png)

## Schritt 1: Ergebnis

Diesmal sind die Schnittgrößen nicht null. Über der Mittelstütze steht ein Moment von 300 kNm, und die Lager
haben Kräfte: 30 kN nach oben an den Enden, 60 kN nach unten in der Mitte.

![Moment im Lastfall 1: Zwangmoment, über der Mittelstütze 300 kNm](bilder/app/b3_grafik_moment.png)

## Schritt 2: Handrechnung mit dem Kraftgrößenverfahren

Ohne die Mittelstütze ist der Träger statisch bestimmt, ein Einfeldträger mit $L = 20$ m. Er würde sich wie in
Beispiel 1 nach oben biegen, in der Mitte um

$$
\delta_{10} = -\frac{P_0\,e_p\,L^2}{8\,EI_i} = -\frac{200\cdot 20^2}{8\,EI_i} = -\frac{10\,000}{EI_i} .
$$

Die Mittelstütze hält ihn fest. Sie zieht mit der Kraft $X$ nach unten; eine Kraft 1 in der Mitte biegt den
Träger um $\delta_{11} = L^3/(48\,EI_i) = 166{,}67/EI_i$. Aus $\delta_{10} + X\,\delta_{11} = 0$ folgt

$$
X = \frac{10\,000}{166{,}67} = 60\ \text{kN} = \frac{6\,P_0\,e_p}{L},
\qquad M_\text{Stütze} = \frac{X\,L}{4} = 300\ \text{kNm} = 1{,}5\cdot P_0\,e_p .
$$

$EI_i$ kürzt sich heraus. Das Moment heißt **Zwangmoment** (oder statisch unbestimmter Anteil der Vorspannung):
Es kommt nicht aus einer Last, sondern daraus, dass die Lager die Verformung aus der Vorspannung behindern. Es
verläuft wie das Moment aus der Lagerkraft $X$ linear zwischen den Lagern.

## Schritt 3: Was der Beton spürt

Der Beton bekommt zusätzlich zum Zwangmoment das Moment $-P_0\,e_p = -200$ kNm aus der Exzentrizität. Über der
Stütze ist das Moment im Beton also $300 - 200 = +100$ kNm: Die Druckkraft $P_0$ wirkt dort so, als läge sie
$100/1000 = 0{,}1$ m **über** der Schwerachse, obwohl das Spannglied 0,2 m darunter liegt. Die Lage dieser
resultierenden Druckkraft heißt **Drucklinie**.

Das zeigt auch die Grafik **Spannglieder σ_p**: Über der Stütze ist der Beton in Höhe des Spannglieds weniger
gedrückt, also verliert der Spannstahl dort weniger ($\sigma_p = 989{,}16$ N/mm² statt 925,81 N/mm² an den Enden):

![Spannglieder σ_p im Lastfall 1: über der Mittelstütze ist σ_p am größten](bilder/app/b3_grafik_sp.png)

## Schritt 4: Variante mit Hoch- und Tiefpunkten

Ein gerades Spannglied über der Stütze ist ungünstig: Dort ist das Moment aus den Lasten negativ (oben Zug), das
Spannglied müsste also **oben** liegen. Die Datei
[vorspannung_beispiel_3_kurve.d2beam](beispiele/vorspannung_beispiel_3_kurve.d2beam) hat ein Spannglied mit
Hoch- und Tiefpunkten, wie es in der Praxis aussieht:

![Dialog Spannglied: Tiefpunkte in den Feldern, Hochpunkt über der Stütze, Wendepunkte dazwischen](bilder/app/b3_kurve_dialog_spannglied.png){width=75%}

- Enden in der Schwerachse ($\bar z = 30$ cm, frei),
- Tiefpunkte bei $s = 4$ und $16$ m ($\bar z = 50$ cm), Hochpunkt über der Stütze bei $s = 10$ m ($\bar z = 15$ cm),
- zwischen Tief- und Hochpunkt zwei Parabeln mit gemeinsamer Tangente im **Wendepunkt**. Der Anteil 0,8 bzw. 0,2
  legt ihn nahe an die Stütze, so dass das Spannglied über der Stütze eng gekrümmt ist.

Das Zwangmoment ist jetzt viel kleiner, 78,85 kNm statt 300 kNm, mit 7,89 und −15,77 kN an den Lagern:

![Moment im Lastfall 1 mit Hoch- und Tiefpunkten: Zwangmoment 78,85 kNm](bilder/app/b3_kurve_grafik_moment.png)

Ein Spannglied, dessen Zwangmoment genau null ist, heißt **konkordant**. Seine Drucklinie fällt mit dem
Spannglied zusammen. Mit dem Hochpunkt etwas tiefer oder dem Wendepunkt anders kommst du in d2beam ausprobierend
dorthin.

## Was du daraus lernst

- Im statisch unbestimmten System macht die Vorspannung **Zwangschnittgrößen** und Lagerkräfte. Die Summe der
  Lagerkräfte ist null, denn die Vorspannung ist eine innere Kraft.
- Das Moment im Beton ist $M - P\,e$: Zwangmoment minus Moment aus der Exzentrizität. Es entscheidet über die
  Spannungen, nicht das Zwangmoment allein.
- Für ein gerades, mittiges Spannglied gibt es kein Zwangmoment. Über der Stütze nach oben geführt, wird es kleiner.

## Typische Fehler

- **Nur einen Stab selektiert:** Dann bekommt nur dieser Stab ein Spannglied, und die Spannglieder der beiden Felder
  haben an der Stütze einen Knick. Selektiere den ganzen Strang auf einmal.
- **Vorspannung nur auf einem Stab:** Das Spannglied läuft durch beide Stäbe, aber die Elementlast Vorspannung
  braucht jeder Stab im Lastfall 1.

# Beispiel 4: Spannglied ohne Verbund

## Die Aufgabe

Wir nehmen noch einmal den Träger aus Beispiel 1: 10 m, $30/60$ cm, gerades Spannglied mit $\bar z = 50$ cm,
$\sigma_{p0} = 1000$ N/mm², $g = 10$ kN/m. Diesmal ist das Spannglied aber eine **Monolitze**: Die Litze steckt mit Fett
in einem Kunststoffmantel. Sie ist nur an den beiden Trägerenden verankert und kann dazwischen gleiten. Das heißt
**ohne Verbund**. So werden zum Beispiel Flachdecken vorgespannt.

Zwei Dinge sind anders als in Beispiel 1:

- **Gespannt wird erst, wenn der Beton hart ist.** Die Presse stützt sich gegen den Beton, der verkürzt sich schon dabei.
  Darum ist $\sigma_{p0}$ hier die Spannung **nach** dem Verankern, der Verlust aus Beispiel 1 entfällt.
- **Der Spannstahl spürt nicht die Dehnung an einer Stelle,** sondern nur die Verlängerung des ganzen Spannglieds zwischen
  den Ankern. Ohne Reibung ist seine Spannung deshalb überall gleich.

Die Beispieldatei [vorspannung_beispiel_4.d2beam](beispiele/vorspannung_beispiel_4.d2beam) enthält den Träger mit den
Lastfällen 1 (Vorspannung) und 2 ($g$) und der Kombination 1 wie in Beispiel 1.

## Schritt 1: Verbund umstellen

Du gibst alles wie in Beispiel 1 ein. Nur im Dialog **Spannglied** stellst du bei **Verbund** auf **ohne Verbund** um:

![Dialog Spannglied: Verbund „ohne Verbund“, die Übertragungslänge entfällt](bilder/app/b4_dialog_spannglied.png){width=75%}

Eine Übertragungslänge gibt es nicht mehr, denn die Kraft geht an den Ankern sofort voll in den Beton.

## Schritt 2: Lastfall 1, nur Vorspannung

![Ausdruck, Lastfall 1: σ_p bleibt überall 1000 N/mm²](bilder/app/b4_ausdruck_spannglied_lf1.png)

$\sigma_p$ bleibt $1000$ N/mm². Das Spannglied zählt nicht zum Querschnitt, weil es nicht am Beton haftet. Du rechnest also
mit $A = 0{,}18$ m² und $I = 0{,}0054$ m⁴ statt mit den ideellen Werten:

$$
\sigma_c = -\frac{P_0}{A} \pm \frac{P_0\,e_p}{I}\cdot 0{,}3 = -5{,}56 \pm 11{,}11\ \text{N/mm}^2 ,
$$

oben $+5{,}56$ N/mm², unten $-16{,}67$ N/mm². Die Überhöhung ist

$$
w(L/2) = -\frac{P_0\,e_p\,L^2}{8\,EI} = -\frac{200\cdot 10^2}{8\cdot 178\,200} = -0{,}01403\ \text{m} = -14{,}03\ \text{mm} .
$$

Alle Werte sind etwas größer als in Beispiel 1, weil keine Kraft verloren geht.

## Schritt 3: Der Kraftzuwachs aus der Last

Unter $g$ biegt sich der Träger nach unten, und der Beton wird in Höhe des Spannglieds länger. Die beiden Anker rücken
auseinander und dehnen das Spannglied. Seine Kraft wächst um $\Delta P$. Wie groß $\Delta P$ ist, sagt dir das
**Kraftgrößenverfahren** wie in Beispiel 3, nur ist die Unbekannte jetzt die Kraft im Spannglied.

**Ohne** $\Delta P$ würden sich die Anker aus der Biegung unter $g$ um

$$
\delta_0 = \int_0^L \frac{M(x)}{EI}\,e_p\,dx = \frac{e_p\,g\,L^3}{12\,EI} = \frac{0{,}2\cdot 10\cdot 10^3}{12\cdot 178\,200}
= 0{,}935\ \text{mm}
$$

voneinander entfernen. Eine Kraft von 1 MN im Spannglied drückt den Beton zusammen und biegt ihn zurück, sie verkürzt den
Abstand um

$$
\delta_1 = \frac{L}{EA} + \frac{e_p^2\,L}{EI} = 1{,}684 + 2{,}245 = 3{,}928\ \text{mm/MN} .
$$

Das Spannglied selbst hat die Federsteifigkeit $c = E_p A_p/L = 195\,000\cdot 0{,}001/10 = 19{,}5$ MN/m. Seine Verlängerung
$\Delta P/c$ muss zum Abstand der Anker passen:

$$
\frac{\Delta P}{c} = \delta_0 - \delta_1\,\Delta P \quad\Rightarrow\quad
\Delta P = \frac{c\,\delta_0}{1 + c\,\delta_1} = \frac{19{,}5\cdot 0{,}935}{1 + 19{,}5\cdot 0{,}003928} = 16{,}94\ \text{kN} .
$$

Mit $A_p = 10$ cm² ist $\Delta\sigma_p = 16{,}94$ N/mm². d2beam schreibt $\Delta P$ für jeden Lastfall ins Protokoll.

## Schritt 4: Kombination 1 und Vergleich

![Ausdruck, Kombination 1: σ_p ist über die ganze Länge gleich](bilder/app/b4_ausdruck_spannglied_k1.png)

![Spannglieder σ_p in Kombination 1: ein Rechteck, der Zuwachs ist überall gleich](bilder/app/b4_grafik_sp_k1.png)

Im Beton wirkt jetzt $P = 1016{,}94$ kN. In Feldmitte ist $M = 125$ kNm und damit unten

$$
\sigma_c = -\frac{1{,}01694}{0{,}18} - \frac{1{,}01694\cdot 0{,}2 - 0{,}125}{0{,}0054}\cdot 0{,}3 = -10{,}00\ \text{N/mm}^2 .
$$

![Ausdruck, Kombination 1: Spannungen in Element 1.1 und 1.2](bilder/app/b4_ausdruck_spannungen_k1.png){width=60%}

Der Vergleich mit Beispiel 1:

| Kombination 1 | mit Verbund | ohne Verbund |
|:--------------------------------------------|----------:|----------:|
| $\Delta\sigma_p$ nur aus $g$, Feldmitte [N/mm²] | 26,40 | 16,94 |
| $\Delta\sigma_p$ nur aus $g$, am Auflager [N/mm²] | 0,00 | 16,94 |
| $\sigma_p$ in Feldmitte [N/mm²] | 952,21 | 1016,94 |
| $\sigma_c$ unten in Feldmitte [N/mm²] | −9,43 | −10,00 |
| $w(L/2)$ [mm] | −6,49 | −6,96 |

Mit Verbund folgt $\Delta\sigma_p$ dem Moment: viel in der Mitte, nichts am Auflager. Ohne Verbund verteilt sich die Dehnung
auf die ganze Länge. Es bleibt ungefähr der Mittelwert der Parabel, $\tfrac23\cdot 26{,}40 = 17{,}6$ N/mm².

Eine kleine Näherung steckt darin: Der Träger hebt sich beim Spannen meist schon von der Schalung ab. Dann wirkt das
Eigengewicht bereits beim Spannen und gibt keinen Zuwachs mehr. d2beam weist im Protokoll darauf hin. In der nächsten
Variante gibst du die Reihenfolge genau vor.

## Schritt 5: Variante mit gerissenem Beton

Jetzt kommt so viel Last, dass der Beton reißt. Die Beispieldatei dazu:

[vorspannung_beispiel_4_gerissen.d2beam](beispiele/vorspannung_beispiel_4_gerissen.d2beam)

Das Spannglied ist dasselbe. Neu sind:

- die Art des Stabes **Bernoulli 3** mit dem Schichtenquerschnitt $30/60$ cm, geteilt in 20 Elemente. Mit dem Timoshenko-Stab
  geht es hier nicht,
- **Betonstahl** $A_s = 10$ cm² bei $\bar z = 55$ cm. Er verteilt die Risse, denn das gleitende Spannglied kann das nicht,
- im Register Haupt **Materialeigenschaften: nichtlinear**. Der Beton trägt Druck mit $E = 33\,000$ MN/m², aber keinen Zug,
- die ständige Last $g = 15$ kN/m (Lastfall 2) und die Nutzlast $q = 20$ kN/m (Lastfall 3).

**Die Reihenfolge zählt.** Nichtlinear rechnet d2beam nur Kombinationen, und jede kann dort weitermachen, wo eine
frühere aufhört:

| | Lastfälle | Ausgangszustand | Was passiert |
|:--|:------|:------|:------|
| K1 | Vorspannung + $g$ | unbelastet | Spannen, dann verankern |
| K2 | nur $q$ | Ende von K1 | Spannglied wird gedehnt |

In K1 ist $\sigma_p = \sigma_{p0}$. Was dort schon wirkt, gibt keinen Zuwachs.

Den Ausgangszustand stellst du im Register **Kombinationen** unter der Tabelle ein, mit dem Knopf vor K2:

![Dialog Kombination 2: Ausgangszustand „Ende von K1“](bilder/app/b4_gerissen_dialog_kombination.png){width=55%}

In K2 trägst du nur $q$ ein. Vorspannung und $g$ bleiben aus K1 stehen, du darfst sie nicht noch einmal ansetzen.

Das Ergebnis:

| | $\sigma_p$ [N/mm²] | $w(L/2)$ [mm] |
|:--------------------------|--------:|--------:|
| K1 (Spannen) | 1000,00 | −2,53 |
| K2 | 1043,17 | 14,79 |

![Spannglieder σ_p in Kombination 2: auch im gerissenen Träger überall gleich](bilder/app/b4_gerissen_grafik_sp_k2.png)

Aus dem Zuwachs kannst du ablesen, wie weit die Anker auseinandergerückt sind:
$43{,}17/195\,000\cdot 10\ \text{m} = 2{,}2$ mm. Zum Vergleich: Stellst du das Spannglied auf **sofortiger Verbund** um, wächst
$\sigma_p$ in Feldmitte von K1 nach K2 um $86{,}4$ N/mm², also doppelt so viel. Am Riss wird der Spannstahl mit Verbund
stark gedehnt, ohne Verbund verteilt sich diese Dehnung wieder auf die ganze Länge.

## Was du daraus lernst

- Ohne Verbund ist $\sigma_p$ über die ganze Länge gleich. Der Zuwachs kommt aus der Verlängerung zwischen den Ankern.
- $\sigma_{p0}$ gilt nach dem Verankern, einen Verlust aus der elastischen Verkürzung gibt es bei einem einzelnen Spannglied
  nicht.
- Der Spannstahl nimmt an der höchstbelasteten Stelle weniger zusätzliche Kraft auf als mit Verbund. Deshalb brauchst du
  dort Betonstahl.
- Im gerissenen Zustand darfst du Lastfälle nicht mehr überlagern. Dann zählt, was beim Spannen schon wirkt und was erst
  danach kommt.

## Typische Fehler

- **Alle Lasten in einer Kombination (nichtlinear):** Dann wirkt auch $q$ schon beim Spannen, $\sigma_p$ bleibt bei
  $1000$ N/mm², und die Durchbiegung wird mit $16{,}68$ mm zu groß. d2beam schreibt einen Hinweis ins Protokoll.
- **Kein Betonstahl im Schichtenstab:** Es öffnet sich womöglich nur ein einziger Riss, und das Ergebnis hängt von der
  Elementteilung ab. Auch dazu gibt es einen Hinweis.
- **Verschiedene Vorspannung auf den Stäben:** Läuft das Spannglied durch mehrere Stäbe, muss $\sigma_v$ im Lastfall auf
  allen gleich sein. Sonst meldet d2beam einen Fehler.

# Wie geht es weiter?

- **Schichtenstab:** Für den gerissenen Zustand und nichtlineares Material nimmst du den
  Schichtenstab, also einen **Bernoulli-Stab** mit einem Schichtenquerschnitt. Spannglied und Vorspannung gibst du genauso ein; der
  Spannstahl ist dann eine Lage im Querschnitt, und d2beam rechnet über die Dehnung jeder Schicht.
- **Theorie II. Ordnung ohne Verbund:** Das Spannglied im Hüllrohr folgt der Biegelinie. Seine Druckkraft auf den Beton
  lässt den Stab deshalb nicht knicken, es zählt nur die äußere Normalkraft.
- **Betonstahl dazu:** Ein Bewehrungssatz mit der Art Betonstahl, den du dem Stab im Dialog Stab-Eigenschaften
  zuordnest, zählt beim Timoshenko-Stab ebenfalls zu den ideellen Querschnittswerten (dann mit eigener Schwerachse).
- **Spannschloss:** Die Elementlast „Spannschloss“ verkürzt einen Stab um ein vorgegebenes Maß, etwa ein Zugband,
  das nachgespannt wird.
- **Zeitabhängige Verluste:** Kriechen, Schwinden und Relaxation rechnet d2beam beim Timoshenko-Stab mit Spannglied im
  Verbund, beim Schichtenstab mit und ohne Verbund. Gib dafür am Querschnitt die Betonparameter, im Spannstahlsatz die Relaxationsklasse und in der Kombination eine Dauer
  ein. Die Tabelle „Spannglieder“ zeigt dann die Verluste getrennt. Die Theorie mit einem Zahlenbeispiel steht im Theorie-Handbuch,
  Kapitel 20. Sonst kannst du die Verluste pauschal mit einem Faktor auf den Lastfall Vorspannung in einer Kombination
  berücksichtigen, zum Beispiel 0,85 für $t = \infty$.
- **Grenzen nach EN 1992-1-1:** Nach dem Lösen darf $\sigma_{pm0}$ höchstens $\min(0{,}75\,f_{pk};\ 0{,}85\,f_{p0,1k})$
  sein (5.10.3), im Gebrauch unter der seltenen Kombination höchstens $0{,}75\,f_{pk}$ (7.2(5)). d2beam
  vergleicht das größte $\sigma_p$ damit in der Tabelle „Grenzen für $\sigma_p$“ unter den Tabellen der Spannglieder,
  mit den empfohlenen Werten der Norm. Die Grenze 7.2(5) gilt nur für die seltene Kombination. Welche das ist, weißt
  du, d2beam nicht.
