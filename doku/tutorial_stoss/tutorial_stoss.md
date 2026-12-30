---
title: "Stoß mit der Zeitintegration – ein Tutorial für d2beam"
lang: de
---

# Worum geht es?

Eine Kugel fällt auf einen Balken, ein Auto prallt an eine Stütze. Wie groß die Kraft dabei wird, steht vorher nicht
fest: Sie hängt von Masse und Geschwindigkeit des Körpers ab, aber auch davon, wie weich der Kontakt ist und wie das
Tragwerk nachgibt. d2beam rechnet deshalb den Körper mit. Er ist eine **Punktmasse**, die sich in einer festen Richtung
bewegt, einen Knoten trifft und wieder abspringen kann.

Dieses Tutorial zeigt dir an drei Beispielen, wie du

1. einen **Stoßkörper** eingibst und den Zeitschritt wählst,
2. **Kontaktkraft**, Kontaktdauer und Impuls abliest,
3. die Ergebnisse mit **Handrechnungen** prüfst (Stoßfaktor, Impuls, Energie),
4. erkennst, wann du einen Stoß wie eine **statische Last** behandeln darfst und wann nicht,
5. die **Wellen** sichtbar machst, die ein kurzer Stoß durch das Tragwerk schickt.

Beispiel 1 ist eine Kugel auf einem Stahlträger, Beispiel 2 ein Pkw an einer Stahlbetonstütze. Die beiden verhalten sich
grundverschieden, und genau das ist der Punkt. Beispiel 3 zeigt in Zeitlupe, was in den ersten Millisekunden nach dem Stoß in
einem Stab und in einem Balken geschieht.

Du brauchst dafür Grundkenntnisse in d2beam (Knoten, Stäbe, Lager und Querschnitte eingeben). Die Theorie steht im
Theorie-Handbuch in Kapitel 22, der Stoßkörper in Abschnitt 22.8.

> **Funktionsumfang:** d2beam zeigt am Anfang nur, was man für die lineare Statik braucht. Klick im Register **Haupt** beim
> Funktionsumfang auf **ändern** und wähle dort den Baustein **Dynamik und Erdbeben**. Öffnest du eine der Beispieldateien,
> blendet d2beam das Nötige von selbst ein.

## Die Idee in d2beam

- Im Register **Haupt** stellst du die **Berechnungsart** auf **dynamisch (Zeitintegration)**. Dann erscheint im Register
  **Dynamik** der Block **Stoßkörper**.
- Körper und Knoten sind durch eine Kontaktfeder verbunden, die **nur Druck** überträgt. Ihre Verformung $s$ heißt
  **Eindrückung**, ihre Kraft $F(s)$ gibst du als Kennlinie ein: eine Gerade mit der Steifigkeit $k$ oder ein Polygon.
- Die Entlastung ist **elastisch** (der Körper bekommt die ganze Energie des Kontakts zurück) oder **plastisch** (ein Teil
  bleibt als Verformung im Kontakt).
- Getroffen wird immer ein **Knoten**. Setz ihn vorher an die Stelle, an der der Körper auftrifft.
- Bei Kontakt verkleinert d2beam den Zeitschritt von selbst.

# Beispiel 1: Kugel auf Balken

## Die Aufgabe

Eine Stahlkugel mit 100 kg (Durchmesser etwa 29 cm) fällt aus 1 m Höhe auf die Mitte eines Einfeldträgers.

- Träger IPE 300, $L = 6$ m, $E = 210\,000$ N/mm², $I_y = 8360$ cm⁴. Aus der Wichte 78,5 kN/m³ folgt die Trägermasse 253 kg.
- Kontaktsteifigkeit $k = 20\,000$ kN/m, Entlastung elastisch.
- Keine Dämpfung, kein Eigengewicht als Last.

Die Kontaktsteifigkeit ist eine **Annahme**. Eine Kugel, die genau auf den Steg trifft, hat einen viel steiferen Kontakt als
eine auf einer Holzbohle. Was die Annahme ausmacht, siehst du in Schritt 6.

Die Beispieldatei [stoss_beispiel_1.d2beam](beispiele/stoss_beispiel_1.d2beam) enthält alles, was in den Schritten 1 bis 3
eingegeben wird.

## Schritt 1: System

Gib den Träger als zwei Stäbe von je 3 m ein, damit in der Mitte der Knoten 2 liegt. Den Querschnitt wählst du im
Querschnittsdialog unter **Profil**.

![System: zwei Stäbe IPE 300, Knoten 2 in Feldmitte](bilder/app/b1_system.png){width=90%}

Setz bei beiden Stäben die **Elementteilung** auf 4. Der Träger hat seine Masse über die ganze Länge verteilt, und beim Stoß
läuft eine Welle von der Mitte zu den Lagern. Mit einem Element je Stab wäre sie nur grob beschrieben.

Im Register **Haupt** stellst du die Berechnungsart um:

![Register Haupt: Berechnungsart „dynamisch (Zeitintegration)“](bilder/app/b1_haupt.png){width=50%}

## Schritt 2: Stoßkörper

Im Register **Dynamik** setzt du den Haken bei **Stoßkörper rechnen** und klickst auf **Stoßkörper bearbeiten**:

![Dialog Stoßkörper für die Kugel](bilder/app/b1_dialog_stoss.png){width=50%}

- **getroffener Knoten** 2, **Richtung** 90° (in $z$ nach unten), **Fallhöhe** 1 m, **mit Gravitation**.
- **Kennlinie** linear mit $k = 20\,000$ kN/m, **Entlastung** elastisch.

Unten im Dialog steht schon ein Vergleichswert: Gegen ein **starres Hindernis** wäre die Kraft 199 kN. Der Träger gibt nach,
also muss die Kraft kleiner werden.

## Schritt 3: Zeitschritt und Dauer

Unter **Zeitverlauf bearbeiten** wählst du Zeitschritt und Dauer und gibst als Kontrollknoten Knoten 2 mit der Richtung $w$ an:

![Dialog Zeitverlauf: Verfahren, Zeitschritt, Dauer und Dämpfung](bilder/app/b1_dialog_zeitverlauf.png){width=50%}

- **Dauer** 1 s: Die Kugel fällt $\sqrt{2h/g} = 0{,}45$ s lang und braucht danach noch Zeit zum Zurückspringen.
- **Zeitschritt** $\Delta t = 0{,}0002$ s: Der Kontakt dauert nur etwa 6 ms. Die Kontaktkraft rechnet d2beam von selbst fein genug,
  die **Schnittgrößen** gibt es aber nur zu den gespeicherten Zeitpunkten. Dafür sollte $\Delta t$ höchstens ein Zehntel der
  Kontaktdauer sein. Ist es größer, bekommst du einen Hinweis.
- **Verfahren** HHT-α und **Dämpfung** 0 lassen wir stehen. Die größte Beanspruchung tritt schon im ersten Ausschlag auf, bis
  dahin bewirkt eine übliche Dämpfung wenig.

## Schritt 4: Rechnen und Ergebnisse

Nach **Rechnen** steht im Register **Ausdruck** der Abschnitt **Stoßkörper**:

![Ausdruck: Stoßkörper mit Vergleichswerten und Tabelle der Kontakte](bilder/app/b1_ausdruck_stoss.png)

Die Kugel trifft den Träger **zweimal**, im Abstand von nur 20 ms. Das sieht man mit bloßem Auge nicht, in der Tabelle
kannst du es verfolgen:

1. Beim ersten Kontakt gibt die Kugel fast ihren ganzen Impuls ab. Sie kommt mit 4,43 m/s an und steigt danach nur noch mit
   0,59 m/s.
2. Der Träger schwingt nach unten durch, kommt zurück und holt die langsam steigende Kugel ein. Dieser zweite Stoß wirft sie
   mit 4,06 m/s nach oben.

Im Register **Ergebnisse** wählst du im Kasten **Zeitverlauf**, welche Kurve du sehen willst. Mit dem Pfeil spielst du die
Bewegung ab. Für Fall und Rücksprung passt 1/10 der Geschwindigkeit, für den Stoß selbst brauchst du 1/100 oder weniger. Mit
**◂** und **▸** gehst du einzelne Zeitschritte zurück und weiter. Die Kugel ist während des Kontakts rot.
Kugel und Träger sind im selben Maßstab gezeichnet, darum biegt sich der Träger im Bild nur wenig durch. In den Diagrammen zeigen
die Pfeile die positive Richtung; Wege nach unten sind wie im System nach unten aufgetragen.

![Wege von Kugel (blau) und Knoten 2 (rot): Fall, Stoß und Rücksprung](bilder/app/b1_kurve_wege.png){width=50%}

Nach dem zweiten Kontakt steigt die Kugel um $4{,}06^2/(2\cdot 9{,}81) = 0{,}84$ m. Es fehlen 16 cm zur Fallhöhe. Diese Energie
steckt jetzt in der Schwingung des Trägers.

Das größte Moment in Feldmitte ist 113,6 kNm bei $t = 0{,}4638$ s, die größte Durchbiegung 22,6 mm:

![Moment bei t = 0,464 s. Die Kugel berührt den Träger in diesem Augenblick nicht mehr.](bilder/app/b1_grafik.png){width=90%}

Vergleich die Zeiten: Die Kontaktkraft ist bei 0,454 s am größten, das Moment erst 10 ms später. Da ist der erste Kontakt
schon vorbei.

In den Schnittgrößen stecken auch die **Trägheitskräfte der Trägermasse**. Deshalb ist die Momentenlinie zwischen den Knoten
gekrümmt und an den gelenkigen Lagern null. Wie das gerechnet wird, steht im Theorie-Handbuch in Abschnitt 13.9.

## Schritt 5: Mit der Handrechnung vergleichen

**Stoßfaktor.** Die bekannte Formel gilt für ein Tragwerk **ohne Masse**. Die Steifigkeit des Trägers in Feldmitte mit
Schubverformung ($\kappa = 0{,}386$ aus dem Profildialog, $G = 80\,770$ N/mm²) ist

$$
\frac{1}{k_T} = \frac{L^3}{48\,EI} + \frac{L}{4\,\kappa GA} = 2{,}563\cdot 10^{-4} + 0{,}089\cdot 10^{-4}
\quad\rightarrow\quad k_T = 3770\ \text{kN/m} .
$$

Träger und Kontakt liegen hintereinander:

$$
k_{ges} = \frac{3770\cdot 20\,000}{3770 + 20\,000} = 3172\ \text{kN/m} , \qquad
u_{st} = \frac{m\,g}{k_{ges}} = \frac{0{,}981}{3172} = 0{,}309\ \text{mm} .
$$

Damit wird die statische Ersatzlast

$$
F = m\,g\left(1 + \sqrt{1 + \frac{2h}{u_{st}}}\right) = 0{,}981\cdot 81{,}4 = 79{,}9\ \text{kN} .
$$

**Eine Last von 1 kN wirkt durch den Fall aus 1 m wie 80 kN.** Die Durchbiegung wird $79{,}9/3770 = 21{,}2$ mm, das Moment
$F\,L/4 = 119{,}8$ kNm.

| | Stoßfaktor | d2beam |
|:---|---:|---:|
| Durchbiegung [mm] | 21,2 | 22,6 |
| Moment in Feldmitte [kNm] | 119,8 | 113,6 |
| Kontaktkraft [kN] | 79,9 | 133,8 |

Durchbiegung und Moment passen gut. Die **Kontaktkraft** ist dagegen viel größer. Zum Durchbiegen hat der Träger in den
ersten Millisekunden noch keine Zeit; die Kugel muss zuerst seine Masse beschleunigen. Rechne deshalb nie mit der Kontaktkraft
als statischer Last weiter: $133{,}8\cdot 6/4 = 201$ kNm wäre um 77 % zu groß.

**Impuls.** Der erste Kontakt ist mit 5,8 ms viel kürzer als die Eigenperiode des Trägers mit 36 ms. Er wirkt also fast wie ein
Schlag. Mit der mitschwingenden Masse $m^* = \tfrac{17}{35}\cdot 253 = 123$ kg, der Eigenkreisfrequenz
$\omega = \sqrt{3770/0{,}123} = 175$ 1/s und dem Impuls $I = 0{,}5075$ kNs aus der Tabelle wird

$$
u = \frac{I}{m^*\,\omega} = \frac{0{,}5075}{0{,}123\cdot 175} = 23{,}6\ \text{mm} .
$$

Das liegt 4 % über d2beam. Der Schlag ist eben nicht unendlich kurz.

**Spannung.** Mit $W_y = 557$ cm³ ist $\sigma = 113{,}6\cdot 10^3/557 = 204$ N/mm². Ein Träger aus S235 bleibt gerade noch
elastisch, die lineare Rechnung ist also in Ordnung. Bei größerer Fallhöhe wäre sie es nicht mehr.

## Schritt 6: Was macht der Kontakt aus?

Ändere im Dialog **Stoßkörper** nur den Kontakt und rechne neu. Für die plastische Entlastung gibt es die Beispieldatei
[stoss_beispiel_1_plastisch.d2beam](beispiele/stoss_beispiel_1_plastisch.d2beam). Mit $k_e = 80\,000$ kN/m ist die Stoßzahl
gegen ein starres Hindernis $e = \sqrt{k/k_e} = 0{,}5$.

| | $k = 20\,000$, elastisch | $k = 5000$, elastisch | $k = 20\,000$, plastisch |
|:---|---:|---:|---:|
| Kontaktkraft [kN] | 133,8 | 74,7 | 139,0 |
| Dauer des ersten Kontakts [ms] | 5,8 | 11,8 | 4,6 |
| Durchbiegung [mm] | 22,6 | 22,3 | 18,0 |
| Moment in Feldmitte [kNm] | 113,6 | 105,7 | 109,0 |
| Geschwindigkeit nach dem letzten Kontakt [m/s] | −4,06 | −3,88 | −2,94 |

- Ein viermal weicherer Kontakt senkt die **Kontaktkraft** um 44 %, das **Moment** aber nur um 7 %. Weißt du $k$ nur ungefähr,
  ist das für den Träger also nicht schlimm. Für die örtliche Beanspruchung unter der Kugel ist es entscheidend.
- Mit **plastischem** Kontakt springt die Kugel weniger hoch zurück, nämlich 44 statt 84 cm. Im Kontakt werden 0,36 kNm
  dissipiert, das sind 37 % der Fallenergie von 0,98 kNm.

![Kontaktkennlinie mit plastischer Entlastung. Nach dem ersten Stoß bleibt eine Eindrückung, der zweite Stoß beginnt erst dort.](bilder/app/b1_kennlinie_plastisch.png){width=50%}

## Was du daraus lernst

- Die Kontaktkraft ist ein **Ergebnis**, keine Eingabe. Sie hängt stark von der Kontaktsteifigkeit ab.
- Ist der Stoß **kurz gegen die Eigenperiode**, zählt für das Tragwerk der Impuls und nicht die größte Kraft.
- Der Stoßfaktor ist hier eine gute Kontrolle für Durchbiegung und Moment. Ist die Masse des Tragwerks deutlich größer als die
  des Körpers, weicht er stärker ab.

## Typische Fehler

- **$\Delta t$ zu groß:** Die Kontaktkraft stimmt trotzdem, aber das größte Moment liegt dann vielleicht zwischen zwei
  gespeicherten Zeitpunkten. Achte auf den Hinweis im Ausdruck.
- **Dauer zu kurz:** Berührt der Körper das Tragwerk gar nicht, meldet d2beam das. Fehlt nur der zweite Stoß, merkst du es nicht.
  Schau dir die Wege an.
- **Eigengewicht vergessen:** Die Rechnung oben zeigt nur die Wirkung der Kugel. Willst du das Eigengewicht des Trägers dabei
  haben, wähl im Dialog Zeitverlauf als **Ausgangszustand** den Lastfall 1. Das Moment steigt dann um 1,9 kNm auf 115,5 kNm.

# Beispiel 2: Pkw an Stütze

## Die Aufgabe

Ein Pkw mit 1500 kg prallt mit 50 km/h ungebremst an eine Stahlbetonstütze.

- Querschnitt 40/40 cm, $E = 30\,000$ N/mm², also $EI = 64\,000$ kNm², Wichte 25 kN/m³. Die Stütze rechnen wir ungerissen.
- Höhe $L = 4$ m, unten eingespannt, oben horizontal gehalten.
- Der Pkw trifft in $a = 0{,}5$ m Höhe. Das ist die Höhe, die der Nationale Anhang zu DIN EN 1991-1-7 für Pkw nennt.

> **Lehrbeispiel, keine Bemessung.** Die Werte der Vorlage Pkw zeigen, wie ein Fahrzeug grundsätzlich wirkt. Für die
> Bemessung gelten in Deutschland die Anpralllasten aus DIN EN 1991-1-7 mit Nationalem Anhang. Der Anhang C der Norm, der die
> Stoßdynamik beschreibt, ist in Deutschland nicht verbindlich und in der Regel nur für eine Vorbemessung geeignet.

Die Beispieldatei [stoss_beispiel_2.d2beam](beispiele/stoss_beispiel_2.d2beam) enthält alle Eingaben.

## Schritt 1: System und Fahrzeug

Gib die Stütze als zwei Stäbe ein, 0,5 m und 3,5 m lang. Knoten 2 liegt dann an der Anprallstelle. Den oberen Stab teilst du
in 4 Elemente.

![System: Stütze mit Knoten 2 an der Anprallstelle in 0,5 m Höhe](bilder/app/b2_system.png){width=35%}

Im Dialog **Stoßkörper** wählst du die Vorlage **Pkw** und gibst Knoten 2 an, alles andere ist ausgefüllt:

![Dialog Stoßkörper mit der Vorlage Pkw](bilder/app/b2_dialog_stoss.png){width=45%}

- **Richtung** 0° (in $x$), **Anfangsgeschwindigkeit** 13,89 m/s $= 50$ km/h, ohne Gravitation. Der Abstand ist 0, die Rechnung
  beginnt also mit der ersten Berührung.
- Die **Kennlinie** hat drei Abschnitte: Zuerst baut sich die Kraft auf 150 kN auf. Dann faltet sich die weiche Knautschzone
  auf 50 cm Länge, und die Kraft steigt nur auf 250 kN. Danach wird es steif, denn jetzt kommen Motor und Fahrgastzelle.
- **Entlastung** plastisch: Das Blech federt nur wenig zurück.

Im Dialog **Zeitverlauf** genügen $\Delta t = 0{,}0005$ s und eine Dauer von 0,2 s. Der Kontrollknoten ist wieder Knoten 2,
diesmal in Richtung $u$.

## Schritt 2: Rechnen und Ergebnisse

![Ausdruck: Stoßkörper Pkw, 50 km/h](bilder/app/b2_ausdruck_stoss.png)

Der Anprall dauert 109 ms, die größte Kraft ist 473 kN. Gegen ein starres Hindernis wäre sie ebenfalls 473 kN. Die Stütze gibt
nur 0,24 mm nach, das Auto wird um 70 cm eingedrückt: Für den Pkw **ist** die Stütze ein starres Hindernis.

![Kontaktkraft über die Zeit. Der Knick bei etwa 55 ms zeigt das Ende der Knautschzone.](bilder/app/b2_kurve_kraft.png){width=50%}

Das größte Moment entsteht an der Einspannung:

![Moment und Lagerkräfte beim größten Einspannmoment](bilder/app/b2_grafik.png){width=35%}

## Schritt 3: Mit der Handrechnung vergleichen

**Kontaktkraft aus der Energie.** Das Auto bringt

$$
E_{kin} = \tfrac12\,m\,v^2 = \tfrac12\cdot 1{,}5\cdot 13{,}89^2 = 144{,}7\ \text{kNm}
$$

mit. Bis zum Ende der Knautschzone bei $s = 0{,}6$ m nimmt die Kennlinie

$$
\tfrac12\cdot 0{,}1\cdot 150 + 0{,}5\cdot\frac{150 + 250}{2} = 7{,}5 + 100 = 107{,}5\ \text{kNm}
$$

auf. Es bleiben 37,2 kNm für den steifen Teil mit der Steigung $650/0{,}3 = 2167$ kN/m:

$$
250\,x + \tfrac12\cdot 2167\,x^2 = 37{,}2 \quad\rightarrow\quad x = 0{,}103\ \text{m} , \qquad
F_{max} = 250 + 2167\cdot 0{,}103 = 473\ \text{kN} .
$$

**Schnittgrößen.** Nun behandeln wir diese Kraft wie eine **statische Last** am Träger, der einseitig eingespannt und auf der
anderen Seite gelenkig gelagert ist ($a = 0{,}5$ m, $b = 3{,}5$ m):

$$
\begin{aligned}
M_A &= \frac{F\,a\,b\,(L + b)}{2\,L^2} = \frac{473\cdot 0{,}5\cdot 3{,}5\cdot 7{,}5}{2\cdot 4^2} = 194\ \text{kNm} , \\
V_A &= \frac{F\,b\,(3L^2 - b^2)}{2\,L^3} = \frac{473\cdot 3{,}5\cdot 35{,}75}{2\cdot 4^3} = 462\ \text{kN} .
\end{aligned}
$$

| | statisch mit 473 kN | d2beam dynamisch | Verhältnis |
|:---|---:|---:|---:|
| Einspannmoment [kNm] | 194 | 200,6 | 1,03 |
| Querkraft am Fuß [kN] | 462 | 469,9 | 1,02 |

Hier darfst du also mit der Kontaktkraft statisch weiterrechnen, ganz anders als bei der Kugel. Der Grund ist die Zeit: Der
Anprall dauert 109 ms, die Eigenperiode der Stütze ist 16 ms. Die Kraft steigt so langsam an, dass die Stütze einfach mitgeht.

## Schritt 4: Langsamer fahren

Die Datei [stoss_beispiel_2_30kmh.d2beam](beispiele/stoss_beispiel_2_30kmh.d2beam) enthält denselben Anprall mit
30 km/h $= 8{,}33$ m/s.

| | 30 km/h | 50 km/h | Verhältnis |
|:---|---:|---:|---:|
| kinetische Energie [kNm] | 52,0 | 144,7 | 2,8 |
| Kontaktkraft [kN] | 200,8 | 472,7 | 2,4 |
| Eindrückung [mm] | 354 | 703 | 2,0 |
| Einspannmoment [kNm] | 85,9 | 200,6 | 2,3 |

Bei linearer Kennlinie wäre die Kraft proportional zur Geschwindigkeit, also nur 1,67-mal so groß. Hier ist es mehr, weil
die **Knautschzone** bei 30 km/h ausreicht und bei 50 km/h nicht. Die Kennlinien zeigen es:

![30 km/h: Die Eindrückung endet in der Knautschzone.](bilder/app/b2_kennlinie_30.png){width=45%}

![50 km/h: Die Knautschzone ist aufgebraucht, die Kraft steigt steil an.](bilder/app/b2_kennlinie.png){width=45%}

## Schritt 5: Einordnung mit der Norm

**Gl. (C.1).** Anhang C der DIN EN 1991-1-7 gibt für ein starres Hindernis und eine lineare Kennlinie $F = v\,\sqrt{k\,m}$ an,
für Fahrzeuge mit $k = 300$ kN/m. Für einen Pkw mit 1500 kg und 20 km/h wird

$$
F = 5{,}56\cdot\sqrt{300\cdot 1{,}5} = 118\ \text{kN} ,
$$

die Tabelle im Anhang C nennt gerundet 120 kN. Probier es in d2beam aus: Kennlinie linear, $k = 300$ kN/m,
$v_0 = 5{,}56$ m/s. Der Vergleichswert steht schon im Dialog.

**Ersatzlasten.** Für die Bemessung legt der Nationale Anhang statisch äquivalente Kräfte fest (Tabelle NA.2–4.1). In
Fahrtrichtung sind das zum Beispiel:

| Kategorie | $F_{dx}$ [kN] |
|:---|---:|
| Straßen außerorts | 1500 |
| Straßen innerorts, $v \ge 50$ km/h | 1000 |
| Straßen innerorts, $v < 50$ km/h, an ausspringenden Gebäudeecken | 500 |
| Straßen innerorts, $v < 50$ km/h, in allen anderen Fällen | 250 |
| für Pkw befahrbare Verkehrsflächen | 50 |
| Parkgaragen für Pkw bis 30 kN, außer Einzel- und Doppelgaragen | 40 |

Diese Werte hängen vom **Ort** ab und nicht von einem bestimmten Fahrzeug, auf Straßen musst du zum Beispiel auch mit Lkw
rechnen. Mit unserem einzelnen Pkw, der ungebremst und mittig auftrifft, kannst du sie nicht direkt vergleichen. Das Beispiel
hilft dir, den Vorgang zu verstehen. Es ersetzt die Normlast nicht.

## Was du daraus lernst

- Ist der Stoß **lang gegen die Eigenperiode**, wirkt er fast wie eine statische Last mit der größten Kontaktkraft.
- Ein steifes Tragwerk schont sich nicht selbst: Beim Anprall an eine kräftige Stütze bestimmt das **Fahrzeug** die Kraft.
- Die Fläche unter der Kennlinie ist die aufgenommene Energie. Damit bekommst du die größte Kraft gegen ein starres Hindernis
  mit dem Taschenrechner.

## Typische Fehler

- **Kein Knoten an der Anprallstelle:** Der Körper kann nur einen Knoten treffen. Teil den Stab dort.
- **Falsche Richtung:** 0° heißt Bewegung in $+x$. Kommt das Auto von rechts, gibst du 180° ein.
- **Statisch mit der falschen Kraft:** Prüf zuerst, ob die Kontaktdauer deutlich größer ist als die Eigenperiode. Beide
  Werte stehen im Ausdruck.
- **Ergebnis für bare Münze nehmen:** Die Stütze ist hier linear-elastisch gerechnet. Ob sie die 200 kNm und vor allem die
  470 kN Querkraft am Fuß aushält, musst du getrennt nachweisen.

# Beispiele 1 und 2 im Vergleich

| | Kugel auf Balken | Pkw an Stütze |
|:---|---:|---:|
| Kontaktdauer $t_c$ [ms] | 5,8 | 109 |
| Eigenperiode $T_1$ des Tragwerks [ms] | 36 | 16 |
| $t_c/T_1$ | 0,16 | 6,7 |
| maßgebend für das Tragwerk | Impuls bzw. Energie | größte Kontaktkraft |
| einfache Handrechnung | Stoßfaktor | $F_{max}$ aus der Energie, dann statisch |

Das Verhältnis $t_c/T_1$ sagt dir also vorab, welche Handrechnung passt. Liegt es in der Nähe von 1, hilft keine der beiden.
Dann brauchst du die Zeitintegration.

# Beispiel 3: Wellen in Stab und Balken

## Die Aufgabe

Ein Stoß wirkt nicht überall gleichzeitig. Zuerst weiß nur die getroffene Stelle davon, der Rest des Tragwerks erfährt es durch
eine **Welle**. In den Beispielen 1 und 2 war das schwer zu sehen. Hier sind die Kontakte so steif, dass der Stoß weniger als
eine Millisekunde dauert. Dann kannst du der Welle zuschauen.

| | Teil A: Längswelle | Teil B: Biegewelle |
|:------|:-------------|:-------------|
| Datei | [stoss_welle_laengs.d2beam](beispiele/stoss_welle_laengs.d2beam) | [stoss_welle_biegung.d2beam](beispiele/stoss_welle_biegung.d2beam) |
| System | Stahlstab 10/10 cm, $L = 10$ m, links frei, rechts eingespannt | Stahlbetonbalken 30/60 cm, $L = 12$ m, gelenkig gelagert |
| Baustoff | $E = 210\,000$ N/mm², $\gamma = 78{,}5$ kN/m³ | $E = 33\,000$ N/mm², $\gamma = 25$ kN/m³ |
| Stoßkörper | 20 kg, 5 m/s, in Stabrichtung auf das freie Ende | 50 kg, 5 m/s, von oben auf die Feldmitte |
| Kontakt | $k = 1\,000\,000$ kN/m, elastisch | $k = 1\,000\,000$ kN/m, elastisch |
| Elemente | 100 zu 10 cm | 48 Schichtelemente zu 25 cm |
| Zeitschritt, Dauer | 0,01 ms, 8 ms | 0,02 ms, 12 ms |

> **Lehrbeispiel.** Beide Modelle rechnen linear-elastisch und ohne Dämpfung. Der Betonbalken würde bei diesem Stoß reißen.

## Schritt 1: Elemente und Zeitschritt

Eine Welle siehst du nur, wenn das Netz und der Zeitschritt fein genug sind:

- **Elemente:** Auf die Länge der Welle sollten mindestens 10 Elemente kommen. In Teil A ist die Welle 2,3 m lang (Rechnung in
  Schritt 3), das sind 23 Elemente.
- **Zeitschritt:** In einem Zeitschritt sollte die Welle höchstens ein Element weit laufen. In Teil A sind es 5 cm, also ein halbes
  Element.
- **Drehträgheit:** In Teil B steht im Register **Dynamik** die **Drehträgheit der Querschnitte** auf ja. Warum das hier wichtig
  ist, steht in Schritt 5.

## Schritt 2: Die Welle abspielen

Lade eine der Dateien, klick auf **Rechnen** und schalte im Register **Ergebnisse** die Normalkraft (Teil A) oder das Moment
(Teil B) ein. Im Kasten **Zeitverlauf** wählst du 1/1000 der Geschwindigkeit. Die 8 ms von Teil A dauern dann 8 Sekunden.

![Kasten Zeitverlauf zu Teil B mit Zeitlupe 1/1000 und den Knöpfen für einzelne Zeitschritte](bilder/app/b3_kasten.png){width=50%}

- Mit **◂** und **▸** gehst du einen Zeitschritt zurück oder weiter. Hältst du den Knopf gedrückt, läuft es weiter.
- Mit **–** oben rechts verkleinerst du den Kasten. Auf dem Smartphone klapp auch das Bedienfeld ein, dann hast du Platz für das
  Bild.

## Schritt 3: Längswelle im Stab

![Teil A: Normalkraft im Stab zu sieben Zeitpunkten (rot = Druck, blau = Zug)](bilder/app/b3_laengs.png){width=100%}

Der Stoß dauert 0,45 ms, die größte Kontaktkraft ist 552 kN. Danach läuft die Druckwelle durch den Stab, fast ohne ihre Form zu
ändern. Verfolge sie im Bild:

1. **0,5 bis 1,5 ms:** Die Druckwelle läuft nach rechts. Vor und hinter ihr ist der Stab praktisch spannungslos.
2. **2,2 ms:** Sie trifft auf die Einspannung und wird zurückgeworfen. Ankommende und zurücklaufende Welle überlagern sich, die
   Druckkraft **verdoppelt** sich.
3. **3,0 ms:** Die Welle läuft nach links, immer noch als Druck.
4. **4,5 ms:** Am freien Ende wurde sie ein zweites Mal zurückgeworfen und ist jetzt eine **Zugwelle**.
5. **5,5 ms:** Die Zugwelle läuft zur Einspannung. Dort verdoppelt sie sich wieder, diesmal als Zug.

**Geschwindigkeit.** Eine Längswelle läuft mit

$$
c = \sqrt{\frac{E}{\rho}} = \sqrt{\frac{210\cdot 10^6}{7{,}85}} = 5172\ \text{m/s} , \qquad
\frac{L}{c} = \frac{10}{5172} = 1{,}93\ \text{ms} .
$$

Die Dichte $\rho = 7{,}85$ t/m³ folgt aus der Wichte mit $g = 10$ m/s², so rechnet d2beam bei den Stabmassen. $c$ hängt nur vom
Baustoff ab, nicht von der Größe der Kraft und nicht vom Querschnitt.

**Länge.** Während der Kontakt 0,451 ms dauert, läuft der Anfang der Welle schon weiter. Die Welle wird also
$5172\cdot 0{,}000451 = 2{,}3$ m lang.

**Ränder.** Am festen Ende kann sich der Stab nicht bewegen, dort verdoppelt sich die Kraft. Am freien Ende muss die Normalkraft
null sein. Das geht nur, wenn die zurücklaufende Welle das umgekehrte Vorzeichen hat.

| | Handrechnung | d2beam |
|:---|---:|---:|
| größte Druckkraft bei $x = 9$ m nach der bei $x = 1$ m [ms] | $8/5172 = 1{,}55$ | 1,54 |
| größte Druckkraft an der Einspannung [kN] | $2\cdot 552 = 1105$ | 1103 |
| Zeitpunkt dazu [ms] | $0{,}20 + 1{,}93 = 2{,}13$ | 2,13 |
| größte Zugkraft an der Einspannung [kN] | 1105 | 1104 |
| Zeitpunkt dazu [ms] | $0{,}20 + 3\cdot 1{,}93 = 6{,}00$ | 5,99 |

Die 0,20 ms sind der Zeitpunkt der größten Kontaktkraft. Die Einspannung bekommt also die **doppelte** Stoßkraft ab, und zwar
erst, wenn der Hammer schon lange wieder weg ist. Und obwohl er nur drückt, entsteht im Stab auch **Zug**. Bei Beton, der wenig
Zug aushält, können deshalb auf der freien Rückseite eines getroffenen Bauteils Stücke abplatzen.

## Schritt 4: Biegewelle im Balken

![Teil B: Moment im Balken zu sechs Zeitpunkten (blau = Zug unten, rot = Zug oben)](bilder/app/b3_biegung.png){width=100%}

Der Stoß dauert 0,68 ms, die größte Kontaktkraft ist 1049 kN. Das Bild sieht ganz anders aus als beim Stab:

1. **0,4 ms:** Nur ein kurzes Stück um die Feldmitte ist beansprucht. Die Lager sind noch völlig kraftlos. Der Rest des Balkens ist
   in Ruhe und wirkt durch seine Trägheit fast wie eine Einspannung, darum gibt es neben der Mitte Zug **oben**.
2. **0,8 bis 1,6 ms:** Die Welle wird breiter und zerfällt in mehrere Berge und Täler. Kurze Wellen laufen schneller als lange und
   eilen voraus.
3. **2,0 und 3,0 ms:** An den Lagern wird die Welle zurückgeworfen und überlagert sich mit dem Teil, der noch ankommt.

Dass kurze und lange Wellen verschieden schnell laufen, heißt **Dispersion**. Die Längswelle in Teil A behält ihre Form, die
Biegewelle verliert sie.

**Vergleich mit der statischen Rechnung.** Als statische Last in Feldmitte gäbe die Kontaktkraft

$$
M = \frac{F\,L}{4} = \frac{1049\cdot 12}{4} = 3147\ \text{kNm} .
$$

d2beam rechnet 183 kNm, das ist nur ein **Siebzehntel**. Zum Zeitpunkt des größten Moments bei 0,50 ms hat der Stoß die Lager
noch gar nicht erreicht. Der Balken „weiß“ nicht, wie lang er ist. Die **Querkraft** neben der Stoßstelle ist dagegen
sofort da: Sie erreicht 525 kN, die halbe Kontaktkraft.

## Schritt 5: Warum die Drehträgheit hier zählt

Stell im Register **Dynamik** die **Drehträgheit der Querschnitte** auf nein und rechne noch einmal. Das größte Moment ändert
sich kaum (182,6 statt 182,9 kNm). Schau dir aber an, ab wann jedes Lager mehr als
10 kN bekommt:

| Modell | über 10 kN ab [ms] |
|:---|---:|
| Schichtelement ohne Drehträgheit | 0,56 |
| Schichtelement mit Drehträgheit (Beispieldatei) | 1,54 |
| Timoshenko-Stab mit Drehträgheit, 120 Elemente | 2,11 |

Eine Längswelle braucht im Beton mit $c = \sqrt{33\cdot 10^6/2{,}5} = 3633$ m/s für die 6 m bis zum Lager 1,65 ms. Ohne
Drehträgheit wäre die Biegewelle viel schneller, und zwar umso mehr, je kürzer sie ist. Das kann nicht stimmen. Mit
Drehträgheit liegt die Laufzeit in der richtigen Größenordnung, sie ist aber immer noch etwas zu kurz: Das Schichtelement
rechnet ohne **Schubverformung**, und die bremst kurze Wellen zusätzlich. Der Timoshenko-Stab hat beides, dort kommt die Welle noch
später an.

Für das größte Moment und die größte Kontaktkraft ist der Unterschied klein: Der Timoshenko-Stab liefert 177 kNm und 1014 kN,
beides rund 3 % weniger.

## Was du daraus lernst

- Ein kurzer Stoß beansprucht zuerst nur die Umgebung der Stoßstelle. Wie das Tragwerk gelagert ist, spielt am Anfang keine Rolle.
- An einem **festen** Ende verdoppelt sich die Kraft einer Längswelle, an einem **freien** Ende wechselt sie das Vorzeichen.
- Längswellen behalten ihre Form, Biegewellen laufen auseinander.
- Für sehr kurze Vorgänge brauchst du ein feines Netz, kleine Zeitschritte und die Drehträgheit.

## Typische Fehler

- **Zu wenige Elemente:** Mit 10 statt 100 Elementen passt die Welle in Teil A auf gut zwei Elemente. Sie
  verliert dann ihre Form, und hinter ihr bleiben Schwingungen, die es in Wirklichkeit nicht gibt.
- **Kontakt zu weich:** Dauert der Stoß länger, als die Welle zum Lager und zurück braucht, überlagert sich alles, und du
  erkennst keine einzelne Welle mehr.
- **Zu schnell abgespielt:** In Echtzeit ist der ganze Vorgang nach 8 ms vorbei. Du siehst nichts und denkst, es sei nichts passiert.

# Wie geht es weiter?

- **Fließgelenk:** Gib am Fuß der Stütze ein Federgelenk mit elastisch-plastischer Kennlinie ein und stell die
  Materialeigenschaften auf nichtlinear. Dann nimmt auch die Stütze Energie auf (Theorie-Handbuch, Abschnitt 22.7).
- **Lkw:** Die Vorlage Lkw hat 12 t und eine steifere Kennlinie. Der Nationale Anhang setzt den Anprall von Lkw in 1,25 m Höhe an.
  Verschieb den Knoten und vergleich das Einspannmoment.
- **Energiebilanz:** Im Ausdruck siehst du, wie sich die Energie auf Bewegung, Verformung und Dissipation verteilt. Geht die
  Bilanz auf, ist der Zeitschritt fein genug für den Kontakt.
- **Noch nicht möglich:** Stoßkörper und Erdbeben in derselben Rechnung, mehrere Stoßkörper und ein Stoß zwischen zwei Knoten.
