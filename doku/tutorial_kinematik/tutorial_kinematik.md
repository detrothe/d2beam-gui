---
title: "Kinematische Systeme – ein Tutorial für d2beam"
lang: de
---

# Worum geht es?

Du klickst auf **Rechnen**, und d2beam meldet: „Das System ist kinematisch“. Dann kann sich dein System bewegen, ohne dass
sich ein Stab verformt. Es ist kein Tragwerk, sondern ein **Mechanismus**. Meistens fehlt ein Lager oder ein Stab, oder es
gibt ein Gelenk zu viel.

d2beam zeigt dir die mögliche Bewegung als Animation. Dieses Tutorial zeigt dir an vier Beispielen, wie du

1. aus der **Bewegungsfigur** abliest, was dem System fehlt,
2. die Zahl der Bewegungen mit dem **Abzählkriterium** von Hand prüfst,
3. das System **reparierst** und das Ergebnis mit einer Handrechnung kontrollierst,
4. die Fälle erkennst, in denen das **Abzählen nicht genügt**.

Die Beispiele werden schwieriger: ein Träger ohne waagerechtes Lager, ein Rahmen mit vier Gelenken, ein Fachwerk ohne
Diagonale und ein Riegel auf drei Stützen, der nach dem Abzählen in Ordnung aussieht.

Du brauchst dafür Grundkenntnisse in d2beam (Knoten, Stäbe, Lager und Gelenke eingeben) und die Gleichgewichtsbedingungen aus
der Statik. Die Theorie steht im Theorie-Handbuch in Abschnitt 6.5.

## Die Idee in d2beam

- Du musst nichts einschalten. Ist das System kinematisch, öffnet sich nach **Rechnen** von selbst ein Dialog.
- In der ersten Zeile steht, **wievielfach** das System verschieblich ist. So viele voneinander unabhängige Bewegungen gibt
  es. Sind es mehrere, wählst du sie in einer Liste aus.
- Grau ist die Ausgangslage, **blau** sind die Stäbe, die sich bewegen. Schwarze Stäbe bleiben in Ruhe.
- Mit **Anhalten** stoppst du die Bewegung, mit **Ausschlag** änderst du ihre Größe. Die Größe hat keine Bedeutung: Ein
  Mechanismus bewegt sich beliebig weit, nur die **Form** liegt fest.
- Im **Protokoll** (Textfeld unten im Register **Haupt**) stehen für jede Bewegungsfigur die Wege $u$, $w$ und die Verdrehung $\varphi$ der Knoten. Sie sind so
  skaliert, dass der größte Weg 1 ist.

## Das Abzählkriterium

Zerleg das System in Gedanken an den Gelenken in $s$ starre Teile, die **Scheiben**. Ein Lager liefert Lagerkräfte, ein
Momentengelenk zwischen zwei Scheiben überträgt zwei Kräfte. Mit $r$ Lagerkräften, $z$ Kräften in den Gelenken und drei
Gleichgewichtsbedingungen je Scheibe ist

$$
n = r + z - 3\cdot s .
$$

- $n < 0$: Es gibt weniger Kräfte als Gleichungen. Das System ist **sicher kinematisch**.
- $n = 0$: Das System **kann** statisch bestimmt sein.
- $n > 0$: Das System **kann** $n$-fach statisch unbestimmt sein.

Das Wort „kann“ ist wichtig. Warum, siehst du in den Beispielen 3 und 4.

Bei einem idealen Fachwerk zählst du einfacher mit $k$ Knoten und $s_F$ Stäben. An jedem Knoten gibt es zwei
Gleichgewichtsbedingungen, jeder Stab hat eine unbekannte Kraft:

$$
n = r + s_F - 2\cdot k .
$$

# Beispiel 1: Träger ohne waagerechtes Lager

## Die Aufgabe

Ein Einfeldträger IPE 300 mit $L = 6$ m trägt eine Gleichlast $q = 10$ kN/m. Bei der Eingabe wurde links dasselbe Lager gesetzt wie
rechts, nämlich eines, das nur in $z$ hält.

![System: Beide Lager halten nur in z.](bilder/app/b1_system.png){width=90%}

Die Beispieldatei [kinematik_beispiel_1.d2beam](beispiele/kinematik_beispiel_1.d2beam) enthält das System. Das Eigengewicht
lassen wir in allen Beispielen weg (Wichte 0), dann passen die Handrechnungen genau.

## Schritt 1: Von Hand abzählen

Der Träger ist **eine** Scheibe, jedes Lager liefert **eine** Kraft:

$$
n = r + z - 3\cdot s = 2 + 0 - 3\cdot 1 = -1 .
$$

Das System ist sicher kinematisch.

## Schritt 2: Rechnen und die Bewegungsfigur ansehen

![Der Träger rutscht waagerecht weg.](bilder/app/b1_figur.png){width=60%}

Der ganze Träger verschiebt sich waagerecht. Im Protokoll haben beide Knoten $u = 1$, $w = 0$ und $\varphi = 0$: Alle
Punkte bewegen sich gleich, es ist eine reine **Verschiebung**.

Die Gleichlast wirkt nur lotrecht. Trotzdem rechnet d2beam nicht. Schon ein Hauch von Wind schiebt den Träger vom Lager,
und deshalb ist er auch unter lotrechter Last nicht brauchbar.

## Schritt 3: Noch ein Lager weniger

Lösch jetzt auch das rechte Lager (Datei
[kinematik_beispiel_1_ein_lager.d2beam](beispiele/kinematik_beispiel_1_ein_lager.d2beam)).
Abzählen ergibt $n = 1 - 3 = -2$, und der Dialog meldet „2-fach verschieblich“:

![Bewegungsfigur 1: Verschieben](bilder/app/b1_zwei_figur1.png){width=48%}

![Bewegungsfigur 2: Drehen um das linke Lager](bilder/app/b1_zwei_figur2.png){width=48%}

Bei Figur 2 steht im Protokoll $w = 1$ am rechten Ende und $\varphi = -0{,}1667 = -1/6$ an beiden Knoten. Das ist Weg durch
Stablänge. Das Minuszeichen heißt: Der Stab dreht sich im Uhrzeigersinn.

Die beiden Figuren sind nur zwei Vertreter. Der Träger kann auch beides zugleich tun, also gleichzeitig rutschen und kippen.
Um ihn festzuhalten, brauchst du **zwei** zusätzliche Festhaltungen, für jede Bewegung eine.

## Schritt 4: Reparieren

Die Bewegungsfigur sagt dir direkt, was fehlt: Der Träger rutscht waagerecht, also muss ein Lager **waagerecht** halten. Setz
links ein festes Lager ($x$ und $z$ gehalten), oder lade
[kinematik_beispiel_1_repariert.d2beam](beispiele/kinematik_beispiel_1_repariert.d2beam).

Rechts bleibt das verschiebliche Lager. Jetzt ist $n = 3 - 3 = 0$, der Träger ist statisch bestimmt:

![Moment und Lagerkräfte des reparierten Trägers](bilder/app/b1_moment.png){width=90%}

| | von Hand | d2beam |
|:---|---:|---:|
| Lagerkraft $q\,L/2$ [kN] | 30,0 | 30,0 |
| Moment in Feldmitte $q\,L^2/8$ [kNm] | 45,0 | 45,0 |

## Was du daraus lernst

- Such in der Bewegungsfigur zuerst nach **Verschiebung oder Drehung**. Dagegen musst du das System festhalten.
- Der Grad der Verschieblichkeit sagt dir, wie viele Festhaltungen **mindestens** fehlen.
- Drei Festhaltungen sind für ein ebenes System das Minimum. Mit weniger beginnt d2beam die Rechnung gar nicht erst.

# Beispiel 2: Rahmen mit vier Gelenken

## Die Aufgabe

Ein Rahmen aus HEB 200 ist 6 m breit und 4 m hoch. Beide Stiele stehen auf gelenkigen Lagern, und der Riegel ist an beiden
Enden gelenkig angeschlossen. An den Ecken wirken je 20 kN lotrecht, links zusätzlich $H = 10$ kN waagerecht.

![System: Riegel mit Momentengelenken an beiden Enden](bilder/app/b2_system.png){width=65%}

Die Beispieldatei ist [kinematik_beispiel_2.d2beam](beispiele/kinematik_beispiel_2.d2beam).

## Schritt 1: Von Hand abzählen

Es gibt drei Scheiben (zwei Stiele, ein Riegel), zwei Lager mit je zwei Kräften und zwei Gelenke mit je zwei Kräften:

$$
n = r + z - 3\cdot s = 4 + 4 - 3\cdot 3 = -1 .
$$

An Lagern fehlt es hier nicht, es sind vier Lagerkräfte da. Zu viel ist ein **Gelenk**.

## Schritt 2: Rechnen und die Bewegungsfigur ansehen

![Der Rahmen kippt zur Seite, der Riegel bleibt waagerecht.](bilder/app/b2_figur.png){width=60%}

Beide Stiele drehen sich um ihre Fußpunkte, und der Riegel verschiebt sich waagerecht. Im Protokoll haben die Knoten 2 und 3
$u = 1$, und die Stiele drehen sich um $\varphi = -0{,}25 = -1/4$, also Weg durch Stielhöhe.

Vor dem Dialog kommt hier noch eine Meldung: Die Krafttoleranz wurde nicht eingehalten. Der Gleichungslöser hat also gerechnet
und das Problem zuerst nicht bemerkt. Schau dir im Register **Ausdruck** die Verschiebungen an. Knoten 2 verschiebt sich um rund
$7\cdot 10^{14}$ mm, das ist mehr als das Vierfache der Entfernung zur Sonne. Der Grund sind Rundungsfehler: Statt durch null teilt der
Computer durch eine winzige Zahl. Auf einem anderen Gerät kann ein anderer, ebenso sinnloser Wert herauskommen.

> **Merke:** Riesige Verschiebungen sind fast immer ein Zeichen für ein kinematisches System. Sieh sie dir an, bevor du
> die Schnittgrößen verwendest.

## Schritt 3: Reparieren mit einer biegesteifen Ecke

Du kannst die Bewegung verhindern, indem du ein Gelenk entfernst. Nimm das Momentengelenk am rechten Riegelende weg, oder lade die
Datei [kinematik_beispiel_2_rahmenecke.d2beam](beispiele/kinematik_beispiel_2_rahmenecke.d2beam). Riegel und rechter Stiel
sind jetzt **eine** Scheibe:

$$
n = 4 + 2 - 3\cdot 2 = 0 .
$$

Das ist ein Dreigelenkrahmen, du kannst ihn mit Gleichgewicht allein lösen:

- Der linke Stiel ist an beiden Enden gelenkig und zwischen den Enden unbelastet. Er überträgt nur Normalkraft, also ist links die
  waagerechte Lagerkraft null.
- Die ganze Last $H$ geht in das rechte Lager. An der Ecke entsteht der Betrag $|M| = 10\cdot 4 = 40$ kNm.
- Das Kippmoment $H\cdot h = 40$ kNm verteilt die lotrechten Kräfte um: $20 \mp 40/6 = 13{,}33$ kN links und 26,67 kN rechts.

![Momente und Lagerkräfte mit biegesteifer rechter Ecke](bilder/app/b2_moment.png){width=65%}

## Schritt 4: Reparieren mit einer Diagonale

Die zweite Möglichkeit: Alle Gelenke bleiben, und ein Fachwerkstab vom linken Fußpunkt zur rechten oberen Ecke steift den Rahmen aus:
[kinematik_beispiel_2_diagonale.d2beam](beispiele/kinematik_beispiel_2_diagonale.d2beam).

In der Bewegungsfigur wandert die rechte obere Ecke nach rechts und entfernt sich dabei vom linken Fußpunkt. Ein Stab zwischen diesen
beiden Punkten müsste also **länger** werden. Genau das verhindert die Bewegung, und du siehst gleich, dass die Diagonale unter
der Last $H$ Zug bekommt. Mit der Länge $\sqrt{6^2 + 4^2} = 7{,}21$ m ist

$$
N_D = \frac{H}{\cos\alpha} = 10\cdot\frac{7{,}21}{6} = 12{,}0\ \text{kN} .
$$

![Normalkräfte und Lagerkräfte mit Diagonale (blau: Zug, rot: Druck)](bilder/app/b2_normalkraft.png){width=65%}

Der Vergleich der beiden Lösungen:

| | biegesteife Ecke | Diagonale |
|:---|---:|---:|
| größtes Moment [kNm] | 40,0 | 0 |
| Kraft in der Diagonale [kN] | – | 12,0 |
| waagerechte Lagerkraft links / rechts [kN] | 0 / 10,0 | 10,0 / 0 |
| Verschiebung $u$ an der linken Ecke [mm] | 44,6 | 0,46 |

Beide Systeme sind statisch bestimmt und tragen die Last. Mit der Diagonale ist der Rahmen fast hundertmal so steif, weil die
Last über Normalkräfte statt über Biegung abgetragen wird. Dafür steht der Stab im Weg, wenn dort eine Tür hin soll.

## Schritt 5: Ein Gelenk zu viel am Knoten

Ein häufiger Eingabefehler: Am linken Ende des Riegels sitzt ein Momentengelenk, und jemand gibt am oberen Ende des linken Stiels
noch eines ein. In [kinematik_beispiel_2_drehknoten.d2beam](beispiele/kinematik_beispiel_2_drehknoten.d2beam) ist das beim Rahmen
mit Diagonale so:

![Nur der Knoten 2 dreht sich, alle Stäbe bleiben in Ruhe (schwarz).](bilder/app/b2_drehknoten.png){width=60%}

Der Rahmen steht fest, aber der **Knoten** selbst kann sich drehen, weil ihn kein Stab mehr festhält. Auch dafür gibt es keine
eindeutige Lösung, und d2beam rechnet nicht. Das sagt auch das Abzählen, wenn du den Knoten als eigene kleine Scheibe zählst.

Abhilfe: Lass an einem der Stäbe das Gelenk weg. Treffen sich an einem Knoten $m$ Stäbe gelenkig, brauchst du nur
$m - 1$ Momentengelenke. Am Tragverhalten ändert das nichts, das Moment ist dort weiterhin null.

Bei Fachwerkstäben gibt es dieses Problem nicht. Hängen an einem Knoten nur Fachwerkstäbe, hält d2beam die Verdrehung selbst
fest.

## Was du daraus lernst

- Auch mit genügend Lagern kann ein System kinematisch sein, dann nämlich, wenn es **innen** zu viele Gelenke hat.
- Eine Bewegung kannst du auf mehrere Arten verhindern: ein Gelenk schließen, einen Stab ergänzen oder ein Lager ergänzen.
- Such dir in der Bewegungsfigur zwei Punkte, deren **Abstand sich ändert**. Ein Stab zwischen ihnen hält das System fest.

# Beispiel 3: Fachwerk ohne Diagonale

## Die Aufgabe

Ein Fachwerkträger hat drei Felder von je 3 m und ist 3 m hoch. Im mittleren Feld wurde die Diagonale vergessen. An den beiden
inneren Knoten des Untergurts hängen 30 kN und 15 kN.

![System: Dem mittleren Feld fehlt die Diagonale.](bilder/app/b3_system.png){width=85%}

Die Beispieldatei ist [kinematik_beispiel_3.d2beam](beispiele/kinematik_beispiel_3.d2beam).

## Schritt 1: Von Hand abzählen

Es gibt $k = 8$ Knoten, $s_F = 12$ Stäbe (je drei Gurtstäbe oben und unten, vier Pfosten, zwei Diagonalen) und
drei Lagerkräfte:

$$
n = r + s_F - 2\cdot k = 3 + 12 - 2\cdot 8 = -1 .
$$

## Schritt 2: Rechnen und die Bewegungsfigur ansehen

![Das mittlere Feld wird zum Parallelogramm.](bilder/app/b3_figur.png){width=60%}

Vergleich die Felder: Das linke und das rechte Feld drehen sich nur, sie bleiben **starr**, weil jedes aus zwei Dreiecken
besteht. Nur das mittlere Feld ändert seine Form, aus dem Rechteck wird ein Parallelogramm. Dort musst du eingreifen.

(Auch in den Randfeldern wirken die Quadrate verzerrt. Das liegt an der starken Vergrößerung: Die Animation gilt für kleine Wege,
gedrehte Stäbe erscheinen etwas zu lang.)

## Schritt 3: Die Diagonale am falschen Platz

Es fehlt ein Stab. Reicht es, **irgendeinen** zu ergänzen? Gib dem linken Feld eine zweite Diagonale, oder lade die Datei
[kinematik_beispiel_3_doppelt.d2beam](beispiele/kinematik_beispiel_3_doppelt.d2beam). Das Abzählen ergibt jetzt

$$
n = 3 + 13 - 16 = 0 .
$$

Nach dem Abzählen sieht das System jetzt statisch bestimmt aus. Rechne es:

![Das Abzählen ergibt 0, das System bewegt sich trotzdem.](bilder/app/b3_doppelt.png){width=60%}

Es ist weiterhin 1-fach verschieblich, mit derselben Bewegungsfigur. Das linke Feld war schon starr, der neue Stab bringt dort nichts.
Er macht das Feld nur innerlich **statisch unbestimmt**. Das Abzählen verrechnet beides miteinander:

$$
n = n_s - n_k = 1 - 1 = 0 .
$$

Dabei ist $n_s$ die Zahl der unabhängigen Eigenspannungszustände (Kräfte, die ohne Last im Gleichgewicht sind) und $n_k$ der Grad der
Verschieblichkeit. Beim Abzählen siehst du nur die **Differenz**. Ein Stab zu viel an der einen Stelle verdeckt einen fehlenden an
der anderen.

## Schritt 4: Reparieren

Die Diagonale gehört ins mittlere Feld:
[kinematik_beispiel_3_repariert.d2beam](beispiele/kinematik_beispiel_3_repariert.d2beam).

![Normalkräfte des reparierten Fachwerks (blau: Zug, rot: Druck)](bilder/app/b3_normalkraft.png){width=85%}

Kontrolle von Hand: Die Lagerkräfte sind

$$
A = \frac{30\cdot 6 + 15\cdot 3}{9} = 25\ \text{kN} , \qquad B = 45 - 25 = 20\ \text{kN} .
$$

Ein lotrechter Schnitt durch ein Feld schneidet nur einen schrägen Stab. Er muss die **ganze Querkraft** des Feldes aufnehmen,
unter 45° ist sein Betrag also $\sqrt{2}$-mal so groß:

| Feld | Querkraft $V$ [kN] | $\sqrt{2}\cdot\lvert V\rvert$ [kN] | d2beam $N$ [kN] |
|:---|---:|---:|---:|
| links | 25 | 35,4 | 35,4 |
| Mitte | −5 | 7,1 | −7,1 |
| rechts | −20 | 28,3 | 28,3 |

Jetzt verstehst du auch, warum das Fachwerk ohne Diagonale versagt: Im mittleren Feld kann nichts die Querkraft von 5 kN aufnehmen.

## Schritt 5: Und wenn die Diagonale keine Kraft hat?

Ändere im reparierten System die kleinere Last von 15 auf 30 kN. Die Belastung ist nun symmetrisch, im mittleren Feld ist
$V = 0$, und die Diagonale hat die Kraft **null**. Ist sie dann überflüssig?

Nein. Lösch sie und rechne: d2beam meldet wieder „kinematisch“. Der Grad der Verschieblichkeit hängt nur vom **System** ab, nicht
von den Lasten. Ohne die Diagonale wäre das Gleichgewicht nur bei genau symmetrischer Last möglich, und schon eine kleine Abweichung
lässt das Fachwerk einstürzen. Nullstäbe sind oft Stäbe, die das System zusammenhalten.

## Was du daraus lernst

- Ein Fachwerk aus **Dreiecken** ist starr. Ein Viereck ohne Diagonale ist die erste verdächtige Stelle.
- $n = 0$ heißt nicht „statisch bestimmt“. Es kommt auch darauf an, **wo** die Stäbe sitzen.
- Ein Stab ohne Kraft ist nicht automatisch ein überflüssiger Stab.

# Beispiel 4: Abzählen ergibt null, und trotzdem bewegt es sich

## Die Aufgabe

Ein biegesteifer Riegel aus HEB 200 (4 m lang, 3 m über dem Boden) liegt auf drei Pendelstützen. Die mittlere steht lotrecht, die beiden äußeren
sind symmetrisch nach innen geneigt. Am linken Riegelende wirkt $H = 10$ kN.

![System: Riegel auf drei Pendelstützen](bilder/app/b4_system.png){width=75%}

Die Beispieldatei ist [kinematik_beispiel_4.d2beam](beispiele/kinematik_beispiel_4.d2beam).

## Schritt 1: Von Hand abzählen

Eine Pendelstütze ist an beiden Enden gelenkig und überträgt nur eine Kraft in Richtung ihrer Achse. Du kannst jede Stütze also
wie ein Lager mit **einer** Kraft zählen. Dann bleibt der Riegel als einzige Scheibe:

$$
n = 3 + 0 - 3\cdot 1 = 0 .
$$

Nach dem Abzählen ist alles in Ordnung. Auch die Stäbe sitzen auf den ersten Blick sinnvoll.

## Schritt 2: Rechnen und die Bewegungsfigur ansehen

![Der Riegel verschiebt und dreht sich zugleich.](bilder/app/b4_figur.png){width=60%}

Der Riegel wandert nach rechts, links senkt er sich und rechts hebt er sich. Das ist eine **Drehung**, aber um welchen Punkt? Im Protokoll stehen

| Knoten | $u$ | $w$ | $\varphi$ |
|:---|---:|---:|---:|
| 4 (links) | 0,8321 | 0,5547 | 0,2774 |
| 5 (Mitte) | 0,8321 | 0,0000 | 0,2774 |
| 6 (rechts) | 0,8321 | −0,5547 | 0,2774 |

Der Drehpunkt $D$ liegt über dem Knoten 5, denn der bewegt sich nur waagerecht. Der Abstand ist Weg durch Winkel, also
$0{,}8321/0{,}2774 = 3{,}0$ m. Damit liegt $D$ 6 m über dem Boden.

## Schritt 3: Warum gerade dieser Punkt?

Verlängere die Achsen der drei Stützen nach oben. Sie treffen sich genau in $D$:

![Links schneiden sich alle drei Achsen in D, rechts geht die Achse 2 an D vorbei.](bilder/app/b4_skizze.png)

Stell das Gleichgewicht der Momente um $D$ auf. Keine der drei Stützenkräfte hat dort einen Hebelarm, also kann keine von ihnen
ein Moment um $D$ aufnehmen. Die Last $H$ hat aber einen Hebelarm von 3 m und dreht den Riegel mit
$10\cdot 3 = 30$ kNm. Dagegen wirkt nichts.

Das ist der **Ausnahmefall der Statik**: Drei Lagerkräfte genügen nur, wenn sich ihre Wirkungslinien **nicht** in einem Punkt
schneiden. Sie dürfen auch nicht alle parallel sein. Drei lotrechte Pendelstützen halten einen Riegel nicht, er schiebt
sich waagerecht weg.

## Schritt 4: Reparieren

Versetz den Fuß der mittleren Stütze um $e = 1$ m nach rechts:
[kinematik_beispiel_4_e100.d2beam](beispiele/kinematik_beispiel_4_e100.d2beam). Ihre Achse geht jetzt an $D$ vorbei (rechtes Bild),
und zwar im Abstand

$$
a = \frac{3\cdot e}{\sqrt{3^2 + e^2}} = \frac{3\cdot 1}{\sqrt{10}} = 0{,}949\ \text{m} .
$$

Die äußeren Stützen haben um $D$ weiterhin keinen Hebelarm. Die mittlere muss das Moment von 30 kNm allein aufnehmen:

$$
|N_2| = \frac{30}{0{,}949} = 31{,}6\ \text{kN} .
$$

![Normalkräfte und Lagerkräfte mit e = 1 m (blau: Zug, rot: Druck)](bilder/app/b4_normalkraft.png){width=75%}

d2beam liefert $N_2 = -31{,}6$ kN (Druck) und in den äußeren Stützen je 18,0 kN Zug.

## Schritt 5: Fast kinematisch

Was passiert, wenn du die Stütze nur ein kleines Stück versetzt? Probier es mit
[e = 10 cm](beispiele/kinematik_beispiel_4_e010.d2beam) und [e = 1 cm](beispiele/kinematik_beispiel_4_e001.d2beam):

| Versatz $e$ | $N_2$ [kN] | größtes $\lvert M\rvert$ im Riegel [kNm] | Verschiebung $u$ des Riegels |
|---:|---:|---:|---:|
| 1 m | −31,6 | 30 | 12 mm |
| 10 cm | −300 | 300 | 1,19 m |
| 1 cm | −3000 | 3000 | 119 m |
| 0 | – | – | kinematisch |

Aus einer Last von 10 kN werden Kräfte von 3000 kN. Bei jedem Zehntel von $e$ wird die Kraft zehnmal und die
Verschiebung hundertmal so groß. Eine Verschiebung von 119 m ist natürlich Unsinn: Die lineare Rechnung setzt kleine Verformungen
voraus, und kein Stab hält solche Kräfte aus.

**Der Dialog mit der Bewegungsfigur erscheint hier nicht**, denn das System ist streng genommen unverschieblich, und die Gleichungen
haben eine eindeutige Lösung. Bei $e = 10$ cm und $e = 1$ cm warnt d2beam aber nach der Rechnung vor „sehr großen Verschiebungen“. Der
Hinweis kommt, sobald sich ein Knoten um mehr als ein Zehntel der Systemgröße verschiebt. Er nennt die ganze Verschiebung
aus $u$ und $w$, bei $e = 1$ cm also 143 m statt 119 m. Verlass dich nicht allein darauf: Bei einer
kleineren Last bleibt er aus, obwohl das System genauso schlecht ist. Schau dir deshalb immer die Verschiebungen und die Kräfte an.

## Was du daraus lernst

- Prüf bei drei Lagerkräften immer, ob sich ihre Wirkungslinien in einem Punkt schneiden oder parallel sind.
- Aus zwei Zahlen im Protokoll findest du den **Drehpunkt**: Abstand gleich Weg durch Winkel.
- Halte auch **Abstand** vom Ausnahmefall. Ein fast kinematisches System lässt sich rechnen, aber nicht bauen.

# Alle Beispiele im Vergleich

| System | $n$ | $n_s$ | $n_k$ | Bewegung | Abhilfe |
|:-------------------------|:--:|:--:|:--:|:-------------------|:-------------------|
| 1: Träger, zwei Lager nur in $z$ | −1 | 0 | 1 | rutscht waagerecht | Festlager |
| 1: Träger, ein Lager | −2 | 0 | 2 | rutscht und dreht sich | zwei Festhaltungen |
| 2: Rahmen, vier Gelenke | −1 | 0 | 1 | kippt zur Seite | steife Ecke oder Diagonale |
| 3: Fachwerk ohne Diagonale | −1 | 0 | 1 | Mittelfeld verzerrt sich | Diagonale im Mittelfeld |
| 3: Diagonale im falschen Feld | 0 | 1 | 1 | Mittelfeld verzerrt sich | Diagonale versetzen |
| 4: drei Stützen durch einen Punkt | 0 | 1 | 1 | dreht sich um $D$ | Stütze versetzen |

Immer gilt $n = n_s - n_k$. Ist $n$ negativ, hast du sofort Gewissheit. Ist $n$ null oder positiv, brauchst du die Bewegungsfigur
oder musst dir das System genau ansehen.

# So gehst du vor

Wenn d2beam ein kinematisches System meldet:

1. Lies ab, **wievielfach** es verschieblich ist, und sieh dir jede Bewegungsfigur an.
2. Bewegt sich **alles** wie ein starrer Körper? Dann fehlt ein Lager, oder die Lagerkräfte liegen ungünstig.
3. Bewegt sich nur ein **Teil**, oder ändert das System seine Form? Dann ist innen ein Gelenk zu viel oder ein Stab zu wenig.
4. Bleibt alles schwarz, und nur ein **Knoten** dreht sich? Dann nimm dort ein Momentengelenk weg.
5. Reparier **eine** Stelle und rechne neu. Ist das System mehrfach verschieblich, wiederhol es, bis der Dialog ausbleibt.

## Typische Fehler

- **Richtung vergessen:** Ein Lager hält nur in den Richtungen, die du im Lagerdialog als starr oder mit einer Feder eingibst.
- **Stäbe treffen sich nicht:** Zwei Knoten liegen fast an derselben Stelle, und der eine Stab hängt am falschen. In der
  Bewegungsfigur löst sich das System dort auf.
- **Kreuzung ohne Knoten:** Zwei Stäbe, die sich nur kreuzen, sind nicht verbunden. Setz einen Knoten, wenn sie es sein sollen.
- **Dem Abzählen blind vertrauen:** Das Fachwerk mit der Diagonale im falschen Feld und der Riegel auf drei Stützen
  haben beide $n = 0$ und sind trotzdem kinematisch.
- **Der fehlenden Meldung blind vertrauen:** Fast kinematische Systeme rechnet d2beam ohne Hinweis. Sieh dir immer die
  Verschiebungen an.

# Wie geht es weiter?

- **Selbst ausprobieren:** Öffne ein eigenes System, das funktioniert, und nimm nacheinander Lager oder Stäbe weg. Überleg vor dem Rechnen,
  wie es sich bewegen wird.
- **Andere Gelenke:** Gib am Kragarm ein Querkraft- oder ein Normalkraftgelenk ein. Welche Bewegung entsteht?
- **Theorie:** Im Theorie-Handbuch steht in Abschnitt 6.5, was die Bewegungsfiguren mit der Steifigkeitsmatrix zu tun haben und wie
  d2beam sie berechnet.
- **Knicken:** Nach Theorie II. Ordnung kann auch ein unverschiebliches System instabil werden, wenn die Druckkräfte zu groß sind. Dann
  ist nicht das System kinematisch, sondern die Last zu hoch (Theorie-Handbuch, Kapitel 12).
