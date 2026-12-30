---
title: "Entwurf: Elementlast Versetzung und Einflusslinien"
subtitle: "Stand 30. Dezember 2026 – Teil A (Versetzung) mit V4.5.0 und Teil B (Einflusslinien) mit V4.6.0 bis V4.6.2 und Teil C (Auswertung) mit V4.7.0 umgesetzt, von Teil D der Schritt 1 (Verformungen) mit V4.8.0"
lang: de
---

# Ziel

1. **Versetzung** (V4.5.0): eine neue Elementlast mit einem Sprung $\Delta u$, $\Delta w$ oder einem Knick $\Delta\varphi$ an der
   Stelle $x$ eines Stabes, in einem gewöhnlichen Lastfall.
2. **Einflusslinien** (V4.6.0): eine Berechnungsart, die solche Sprünge mit dem Wert 1 selbst ansetzt und die Biegelinie als
   Einflusslinie ausgibt.
3. **Auswertung** (V4.7.0): Gleichlast und Lastzug in ungünstigster Stellung.
4. **Lehre** (V4.8.0 bis V4.9.1): Einflusslinien für Verformungen, wandernde Einheitslast, Tutorial.

Vorlage ist das Excel-Programm `EbenesStabwerk_EFL.xlsm` (Ordner `vorlagen/`, zum Herunterladen auf
<https://statikverstehen.de/excel.html>). Es setzt N-, V- und M-Gelenke in das System ein, je
Rechnung nur eines. d2beam lässt das System unverändert, darum gehen beliebig viele Einflusslinien in einem Lauf.

Es gilt Theorie I. Ordnung mit linear-elastischem Material. Einflusslinien beruhen auf der Überlagerung, mit Theorie II. Ordnung oder
nichtlinearem Material gibt es sie nicht.

# Entscheidungen des Nutzers (29.12.2026)

- Der Sprung kommt als allgemeine Elementlast, die Einflusslinien bauen darauf auf.
- „Einflusslinien“ wird eine Berechnungsart im Tab Haupt. Der Dialog „neue Eingabe“ bietet sie als Vorauswahl an.
- Die Stelle $x$ gibt man wie bei einer Elementlast am Stab ein.
- Jede Einflusslinie hat einen Namen statt einer Lastfallnummer.

# Teil A: Elementlast Versetzung

**Umgesetzt mit V4.5.0** (Handbuch 7.9, Tests t113). Abweichungen vom Entwurf: Beim Fachwerkstab wird $\Delta u$ als Spannschloss
mit $d_s = -\Delta u$ gerechnet. In Stäben mit Spannglied ohne Verbund kommt eine Meldung. Ausgegeben wird $\beta = -\varphi$, die
Drehung springt in der Tabelle darum um $-\Delta\varphi$. An steilen Stäben stehen die Symbole längs zum Stab untereinander.

## Definition und Vorzeichen

An der Stelle $x$ springt der Weg vom linken zum rechten Schnittufer, positiv in den lokalen Richtungen des Stabes:

$$
\Delta u = u_r - u_l , \qquad \Delta w = w_r - w_l , \qquad \Delta\varphi = \varphi_r - \varphi_l .
$$

Eingabe in mm und mrad wie bei den Knotenverformungen. Mit $w' = -\varphi$ (schubstarr) ist ein positives $\Delta\varphi$ ein Knick, bei dem
die Biegelinie eine Spitze **nach unten** bekommt.

Mit diesen Vorzeichen gilt die einfache Regel: **Ein Sprung $+1$ liefert die Einflusslinie der positiven Schnittgröße** $N$, $V$ oder
$M$ (siehe Teil B). Es ist kein Minuszeichen nötig.

**Abgrenzung zum Spannschloss:** Der Spannweg $d_s > 0$ verkürzt den Stab und erzeugt Zug. Ein positives $\Delta u$ schiebt die Ufer
auseinander und erzeugt Druck. Es ist also $d_s = -\Delta u$. Beide Lasten bleiben, der Dialog weist darauf hin.

## Rechnung

Der Stab wird bei $x$ geteilt wie bei einer Einzellast (`stab_teilen` in `cad_netz.ts`, die Stelle kommt in `p_einzel`). Der neue
Knoten gehört zum linken Schnittufer. Das rechte Teilelement beginnt bei Knotenweg plus Sprung. Mit
$\boldsymbol\delta_\Delta = [\Delta u,\ \Delta w,\ \Delta\varphi,\ 0,\ 0,\ 0]^T$ und der lokalen Steifigkeit $\mathbf k$ sind seine
Stabendkräfte

$$
\mathbf f = \mathbf k\cdot(\boldsymbol\delta + \boldsymbol\delta_\Delta) ,
\qquad\text{also}\qquad \mathbf r_e = \mathbf k\cdot\boldsymbol\delta_\Delta .
$$

Das ist derselbe Weg wie bei der Knotenverformung (`art 8`, Vektor `dispL0`), nur ohne die Transformation vom Knoten. Neue Lastart:
**`art 11`**, Felder `dispL0` und `x = 0`. Eine geschlossene Lösung für den Sprung mitten im Element ist nicht nötig.

**Sonderfälle**

| Stelle | Behandlung |
|:-------------------------|:------------------------------------------------------------------|
| $0 < x < L_{el}$ | rechtes Teilelement, Sprung an dessen Anfang |
| $x = 0$ | erstes Teilelement, Sprung an dessen Anfang; der Stabanfang ist das rechte Ufer |
| $x = L_{el}$ | letztes Teilelement, Sprung mit $-\Delta$ an dessen Ende; der Knoten ist das rechte Ufer |
| näher als `tol` an einem Teilungspunkt | wird dorthin geschoben, mit Hinweis wie bei Einzellasten |
| Gelenk an derselben Stelle | der freigegebene Anteil ändert keine Schnittgröße, Hinweis |
| starre Enden | $x$ zählt ab Beginn des elastischen Teils, im starren Ende ist kein Sprung möglich |

Bei einem Gelenk am Stabende muss der Sprung vor der Elimination angesetzt werden: $\boldsymbol\delta_\Delta$ gehört zum elastischen
Stabende. `estmL2` ist die Matrix des Stabes ohne Gelenke, die Gelenke stecken in `transU`. Es genügt darum, $\mathbf r_e$ wie die anderen
Lasten mit `transU` zu übertragen.

## Wo die Last erlaubt ist

| Stab bzw. Berechnung | V4.5.0 |
|:------------------------------------------|:-----------------------------------------|
| Timoshenko, Rubin (auch Voute), Bernoulli mit normalem Querschnitt | ja |
| Fachwerkstab | nur $\Delta u$, ohne Teilung, $x$ ist ohne Bedeutung |
| Bettung, Federgelenke, starre Enden, Bewehrung (ideell) | ja |
| Theorie II. Ordnung | $\Delta u$ und $\Delta\varphi$ ja, $\Delta w$ mit Meldung abgewiesen |
| Schichtenstab, Bauphasen, Kriechen und Schwinden | Meldung |
| Dynamik, Zeitverlauf, Antwortspektrum | im gewählten Zustand für $N$ und im Grundzustand ja, als zeitabhängige Last Meldung |

**Warum $\Delta w$ bei Theorie II. Ordnung noch nicht:** Die Normalkraft geht am Versatz von einer Achse auf die andere über. Dabei entsteht das
Moment $N\cdot\Delta w$ am Knoten, das in $\mathbf k\cdot\boldsymbol\delta_\Delta$ fehlt. Es lässt sich später je Iterationsschritt ergänzen. Beim
Rubin-Stab hängt $\mathbf r_e$ von $N$ ab, die Last wird dort ohnehin in jedem Schritt neu gerechnet (`lasten_haengen_von_N`).

## Ausgabe

- **Verformungen im Stab:** Am Teilelement kommt $\boldsymbol\delta_\Delta$ zu den Wegen des Stabanfangs, danach läuft alles wie bisher. An der
  Sprungstelle gibt es zwei Zeilen in der Tabelle, links und rechts.
- **Biegelinie:** Zwischen den beiden Ufern zeichnet d2beam eine dünne gestrichelte Verbindung, damit der Versatz als solcher zu erkennen ist.
  Beim Knick ist nichts zu tun.
- **Symbol im Tab System:** $\Delta u$ zwei Striche quer zum Stab mit Pfeilen, $\Delta w$ zwei versetzte Striche, $\Delta\varphi$ ein kleiner
  Winkel. Daneben der Wert.
- **Extremwerte:** `extremwerte.ts` sucht je Element. Der Sprung liegt auf einer Elementgrenze, dort ist nichts zu ändern.
- **Hinweis auf große Verschiebungen** (`verschiebungen_pruefen`) gilt weiter.

## Eingabe und Datei

- Dialog Elementlasten: neuer Typ „Versetzung“ mit Lastfall, $x$, $\Delta u$ [mm], $\Delta w$ [mm], $\Delta\varphi$ [mrad]. Beim Fachwerk nur $\Delta u$.
  Mindestens ein Wert muss ungleich null sein. Zahlenfelder nach den Regeln in `CLAUDE.md`.
- Klasse `TCAD_Versetzung` (typ 6) in `CCAD_element.ts`, Undo wie bei den anderen Elementlasten.
- **Dateiversion 17**, ältere Dateien bleiben lesbar.
- Tabelle „Versetzungen“ in Protokoll und PDF, Texte in en, fr, es, it.

## Tests t113

Stab $L = 6$ m, $EI = 48000$ kNm², $EA = 3{,}6\cdot 10^6$ kN, beidseitig eingespannt, Sprung bei $x = 2$ m. Nachgerechnet mit einem
eigenen Python-Programm:

| Sprung | $N$ [kN] | $V$ [kN] | $M$ am Schnitt [kNm] | $M$ am Ende [kNm] |
|:-----------------|:-------:|:-------:|:-------:|:-------:|
| $\Delta u = 1$ mm | −600 | 0 | 0 | 0 |
| $\Delta w = 1$ mm | 0 | −2,667 | 2,667 | −8,0 |
| $\Delta\varphi = 1$ mrad | 0 | 2,667 | −10,667 | 0 |

Dazu:

- Einfeldträger: keine Schnittgrößen, geknickte bzw. versetzte Biegelinie
- schubweicher Stab: $V = -12\,EI\,\Delta w/(L^3\,(1 + \Phi))$ mit $\Phi = 12\,EI/(GA_s L^2)$
- $\Delta u$ gegen Spannschloss mit $d_s = -\Delta u$
- $x = 0$ und $x = L$ gegen eine Knotenverformung am Lager
- Rahmen mit starren Enden, Federgelenk und gedrehtem Lager: Satz von Betti, zwei Lastfälle gegeneinander
- Theorie II. Ordnung: gelenkiger Druckstab mit Knick in der Mitte, $w = \frac{\Delta\varphi}{2k}\tan\frac{kL}{2}$, $k^2 = P/EI$
- Fachwerkstab, Rubin-Stab mit Bettung und mit Voute, Bernoulli-Stab
- alle Meldungen

# Teil B: Einflusslinien

**Umgesetzt mit V4.6.0** (Handbuch Kapitel 23, Tests t114). Abweichungen vom Entwurf und Ergänzungen: Auch Spannglieder ohne Verbund werden abgewiesen.
Mit der Schubbettung $k_1$ gilt die Linie für die gesamte Querkraft $V + V_G$, d2beam weist darauf hin. Bei einer Lagerfeder wird statt der Fußpunktverschiebung
die gleichwertige Knotenlast $k\cdot 1$ angesetzt. Die Einträge für das Eigengewicht bleiben im Rechenkern, mit dem Gewicht null. Der Dialog für einen Stab zeigt alle seine Einflusslinien, dort lassen sie sich
auch ändern und löschen. Der Name ist leer, solange man keinen eingibt, und wird dann beim Rechnen gebildet; gleiche Namen bekommen eine Nummer. Rechenkern in `einflusslinien.ts` und
`cad_rechnen.ts`, Eingabe in `cad_einfluss.ts`, Grafik in `einfluss_zeichnen.ts`, Tabellen in `einfluss_ausgabe.ts`.

## Warum die Biegelinie die Einflusslinie ist

Zwei Zustände am selben System: Im ersten wirkt die Einheitslast an der Stelle $s$, im zweiten nur der Sprung $+1$ an der Stelle $r$. Nach
dem Satz von Betti ist die Arbeit der Kräfte des einen Zustands an den Wegen des anderen gleich null, weil der Sprung keine äußere Kraft hat:

$$
1\cdot\eta(s) - S_r\cdot 1 = 0 \qquad\Rightarrow\qquad S_r(\text{Last bei } s) = \eta(s) .
$$

Die Verschiebung $\eta(s)$ in Lastrichtung ist die Ordinate der Einflusslinie. Das gilt auch mit Schubverformung, Dehnung, Bettung und
linearen Federn.

| Gesuchte Größe | Ansatz | Einheit der Ordinate |
|:---------------------|:---------------------------------------------|:---------:|
| $N$, $V$ | $\Delta u = 1$ bzw. $\Delta w = 1$ | – |
| $M$ | $\Delta\varphi = 1$ | m |
| Auflagerkraft | Lagerverschiebung 1 **gegen** die positive Kraftrichtung | – |
| Einspannmoment | Lagerverdrehung 1 gegen die positive Momentenrichtung | m |
| Kraft in einer Lagerfeder | wie Auflagerkraft, angesetzt am Fußpunkt der Feder | – |

Die positiven Richtungen der Auflagergrößen sind dieselben wie in der Tabelle „Lagerreaktionen“, auch bei gedrehten Lagern in den
lokalen Richtungen $x'$, $z'$.

## Rechenablauf

Jede Einflusslinie wird intern ein Lastfall, der nur ihren Sprung (`art 11`) bzw. ihre Lagerverschiebung (`art 8`) enthält. Die vorhandenen
Lasten, Kombinationen und das Eigengewicht werden bei dieser Berechnungsart nicht gelesen, bleiben aber gespeichert. Danach läuft die lineare
Statik nach Theorie I. Ordnung wie bisher. Der Sprung wird mit 1 m bzw. 1 rad gerechnet, der Hinweis auf große Verschiebungen
entfällt.

Eingestellt bleiben Theorie II. Ordnung und nichtlineares Material im Tab Haupt, d2beam blendet sie aus und rechnet ohne sie. So ist beim Zurückschalten
alles wie vorher.

**Timoshenko oder Rubin?** Es gilt der Stabtyp, den der Stab hat. Ohne Bettung sind beide nach Theorie I. Ordnung gleich und exakt.
Bei Bettung ist nur der Rubin-Stab ohne Teilung exakt, darauf weist d2beam hin.

**Abgewiesen** mit Meldung: Schichtenstäbe, Fachwerkstäbe „nur Zug“ und „nur Druck“, nichtlineare Federkennlinien, Lager mit Ausfall. Bauphasen
werden nicht berücksichtigt, gerechnet wird das Endsystem (Hinweis).

## Lastrichtung

Auswahl im Tab Ergebnisse, ohne neue Rechnung:

| Auswahl | Ordinate |
|:--------------------------|:---------------------------------------------------------|
| vertikal (Vorgabe) | Verschiebung $w_G$, Last nach unten |
| senkrecht zum Stab | Verschiebung $w_L$, Last in Richtung der lokalen z-Achse, also zur gestrichelten Faser hin |

Mehr Richtungen gibt es nicht. An einem lotrechten Stiel ist „senkrecht zum Stab“ die horizontale Last, bei einem waagerechten Stab von links nach
rechts sind beide gleich.

Auf Fachwerkstäben wirken Lasten nur in den Knoten. Dazwischen ist die Einflusslinie die gerade Verbindung.

**Lastgurt:** Voreinstellung sind alle Stäbe. Bei einem Fachwerkträger fährt die Last aber nur über den Untergurt, darum bekommt jeder Stab ein Häkchen
„Last fährt über diesen Stab“ (gemeinsam änderbar über „Selektierte Stäbe editieren“). Stäbe ohne Häkchen zeigen keine Einflusslinie.

## Eingabe

- **Tab Haupt:** Berechnungsart „Einflusslinien“ (`stadyn = '4'`).
- **Dialog „neue Eingabe“:** Auswahl „Berechnungsart: statisch / Einflusslinien“, setzt nur die Voreinstellung.
- **Schnittgröße:** Knopf „Einflusslinie“ im Tab System, Stab antippen, Dialog mit Größe ($N$, $V$, $M$), Stelle $x$ und Name. Vorbelegt ist zum
  Beispiel „M Stab 3, x = 3 m“. Mehrere Größen an derselben Stelle lassen sich zusammen ankreuzen.
- **Auflagergröße:** Lager antippen, Auswahl der vorhandenen Richtungen, Name zum Beispiel „Az Knoten 5“.
- Gespeichert wird die Einflusslinie am Stab bzw. am Lager. Kopieren, Löschen, Umnummerieren und Undo laufen dann mit.
- **Dateiversion 18.**

## Ausgabe

- **Grafik:** Auswahl der Einflusslinie über ihren Namen statt über den Lastfall. Ordinaten senkrecht zum Stab, positiv auf der Seite der
  gestrichelten Faser, gefüllt: **blau positiv, rot negativ** wie im Excel-Programm, dazu das Vorzeichen als Zahl. Beschriftet werden die
  Größtwerte je Stab und beide Werte am Sprung. Mit der Maus oder dem Finger liest man jede Ordinate ab.
- Ein Symbol zeigt die gesuchte Größe mit ihrer positiven Richtung, ein kleiner Pfeil die Lastrichtung.
- Umschalten auf „verformtes System“ wie die Richtung v im Excel-Programm.
- **Tabelle** je Einflusslinie: Stab, $x$, $\eta$. Größter und kleinster Wert mit Stelle stehen darüber. Export als CSV.
- Keine Schnittgrößen, Lagerreaktionen und Gleichgewichtskontrollen dieses Hilfszustands, sie verwirren nur.
- **PDF:** System, Grafik und Tabelle je Einflusslinie.

## Tests t114

**Verschieblicher Rahmen** aus der Dokumentation des Excel-Programms (Meskouris/Hake, S. 249), IPE 200, Stiele mit $A = 1000$ cm². Mein
Python-Programm trifft alle dort angeschriebenen Werte und stimmt auf $10^{-12}$ mit der wandernden Einheitslast überein:

| Einflusslinie | Ordinaten |
|:----------------------------|:--------------------------------------------------------------|
| $M$, Stab 3, $x = 3$ m | 1,1514 am Schnitt; −0,0947 in Stab 2; 0,0391 in Stab 1 |
| $V$, Stab 2, $x = 0$ | 0 / 1 am Sprung; 0,2086 an Knoten 3; 0,1094 in Stab 1 |
| $N$, Stab 4 | −1 an Knoten 2; −1,012 in Stab 1; −0,1791 an Knoten 3 |
| $A_z$, Knoten 5 | wie $N$ in Stab 4 mit umgekehrtem Vorzeichen |

Zum Nachrechnen: Im Excel-Bild steht 1,0116 statt 1,0122, weil dort das nächste der 20 Teilstücke abgelesen wird. In der gespeicherten Excel-Datei
hat Knoten 2 ein vertikales Lager, das zu diesem Beispiel nicht gehört. Mit ihm werden die Einflusslinien für $N$ in Stab 4 und $A_z$ auf den
Riegeln null.

Dazu:

- Einfeldträger und Zweifeldträger mit den bekannten Formeln, auch mit Schubverformung
- beide Fachwerke aus der Dokumentation, mit Lastgurt
- gedrehtes Lager, Lagerfeder, Federgelenk, starre Enden, Voute
- Balken auf Bettung mit dem Rubin-Stab
- **Kontrolle für jedes Modell:** dieselbe Größe aus einer gewöhnlichen statischen Rechnung mit der Einheitslast an mehreren Stellen
- Umschalten der Berechnungsart: Lasten, Kombinationen und Einstellungen bleiben erhalten

# Teil C: Auswertung (V4.7.0)

**Umgesetzt mit V4.7.0** (Handbuch 23.5, Tests t115, `einfluss_lasten.ts`). Die Lasten stehen im Tab Haupt und gelten für alle Einflusslinien. Voreinstellung für die Gleichlast ist
der Grundriss (Last vertikal) bzw. die Höhe (Last horizontal). Einzelne feste Lasten $F_i$ an vorgegebener Stelle gibt es nicht als eigene Eingabe. Der Lastzug zählt entlastende Lasten mit, die Gleichlast steht auch unter ihm.

- **Einzellasten und Gleichlast:** $S = \sum F_i\cdot\eta_i + q\cdot\int\eta\,ds$. Die Flächen der positiven und negativen Bereiche stehen in der Tabelle,
  bei der Lastrichtung „vertikal“ wahlweise je Meter Stablänge oder Grundriss.
- **Gleichlast in ungünstigster Stellung:** max $S$ nur auf den positiven, min $S$ nur auf den negativen Bereichen.
- **Lastzug:** Liste aus Lasten und Abständen, dazu eine Gleichlast. d2beam schiebt ihn über den Lastgurt. Die ungünstigste Stellung liegt vor,
  wenn eine Einzellast über einem örtlichen Größtwert oder einem Sprung steht oder die Neigungen sich aufheben; gesucht wird mit einem Raster und
  anschließender Verfeinerung wie in `extremwerte.ts`.
- Lastzug und Fahrspur brauchen eine zusammenhängende Folge von Stäben, dafür gibt es `strang_bilden`. Abknickende Fahrwege bleiben außen vor.
- Keine fertigen Lastmodelle aus Normen, höchstens ein Beispiel im Tutorial. d2beam bleibt ein Lehrprogramm.

# Teil D: Lehre (V4.8.0 bis V4.9.2)

Aufgeteilt in drei Schritte (Nutzer 30.12.2026), jeder ist für sich nutzbar. Handbuch 23 und die fünf Kurzdokus wachsen in den Schritten 1 und 2 mit.

## Schritt 1: Einflusslinien für Verformungen (V4.8.0)

**Umgesetzt mit V4.8.0** (Handbuch 23.3, Tests t116, Dateiversion 20).

- Größen $u$, $w$, $\varphi$ an der Stelle $x$ eines Stabes, einen Knoten erreicht man über $x = 0$ oder $x = L$. $u$ (nach rechts) und $w$ (nach unten)
  sind **global**, $\varphi$ gegen den Uhrzeigersinn wie die Knotenverdrehung. Gespeichert als `groesse` `'u'`, `'w'`, `'phi'`.
- Statt des Sprungs wirkt die Last 1 bzw. das Moment 1 (Satz von Maxwell) als gewöhnliche Einzellast (`lasten_von` in `cad_rechnen.ts`), beim
  Fachwerkstab als Knotenlast (`einfluss_knotenlasten`). Gerechnet wird mit 1000 kN, dann sind die Wege in m die Ordinaten in mm/kN bzw. mrad/kN.
- Gleichlast und Lastzug aus Teil C gelten auch hier, das Ergebnis ist in mm bzw. mrad. Die Ordinaten haben so viele Nachkommastellen, dass
  der größte Wert mindestens vier gültige Ziffern hat.
- Fachwerkstab: nur $u$ und $w$ an den Enden. $u$ oder $w$ an einem Stabende mit Normalkraftgelenk wird gemeldet, wenn die Last einen Längsanteil hat.

## Schritt 2: Wandernde Last (V4.9.0)

**Umgesetzt mit V4.9.0** (Handbuch 23.6, Tests t117). `wanderlast.ts` plant die Stellungen und liest die Zustandslinien aus, `wanderlast_anzeige.ts` zeichnet Kasten und bewegte Schicht.

- Knopf „Wandernde Last“ im Tab Ergebnisse: eigener Lauf von `rechnen()`, jede Laststellung ein Lastfall, danach eine gewöhnliche Rechnung, die die Einflusslinien
  wieder herstellt. Nur in diesem Lauf zerlegt `statik_th1` die Matrix einmal für alle Lastfälle, die normale Statik ist unverändert.
- Etwa 100 Stellungen je Fahrweg, dazu Stabenden, Lager und die Stellen $x$; an Fachwerkstäben nur die Knoten. Gerechnet werden nur die gewählte Lastrichtung und der gewählte Fahrweg.
- Rechenzeit (200 Lastfälle, einmal statt je Lastfall zerlegt): Fünffeldträger 0,2 statt 3,3 s, Rahmen 2×2 0,4 statt 8 s, 4×3 2 statt 64 s; 8×4 mit 100 Lastfällen 6 statt 275 s.
- Die Vorauswahl der Zustandslinie passt zur gesuchten Größe, bei Verformungen und Lagergrößen ist es die Biegelinie. Der Maßstab bleibt über die Fahrt gleich. Zeichnet das Gerät
  langsam, fallen Stellungen aus, die Dauer bleibt.
- Bei Schubbettung $k_1$ zeigt die Zustandslinie $V$ ohne $V_G$, der Kasten weist darauf hin.
- Dieselbe Sanduhr „Rechnet …“ (`sanduhr.ts`) erscheint ab 0,5 s Rechenzeit auch beim Knopf „Rechnen“ in den Tabs Haupt und System.

Aus dem Entwurf:

- Die Last 1 fährt über einen Fahrweg, dazu laufen Biegelinie oder $M$-, $V$-, $N$-Linie mit, und die Einflusslinie wächst Punkt für Punkt. An der Stelle $x$ ist
  der Wert in beiden Linien markiert. So sieht man den Unterschied zwischen Momentenlinie und Einflusslinie, der am häufigsten verwechselt wird.
- Bedienung wie beim Abspielen der Laststufen: Abspielknopf, Regler, Dauer, dazu Ziehen mit Maus oder Finger.
- Gerechnet wird **nur auf Knopfdruck**, damit die normale Rechnung schnell bleibt (Nutzer 30.12.2026).
- Je Laststellung ein interner Lastfall, vertikal und horizontal, „senkrecht zum Stab“ folgt durch Überlagerung. `statik_th1` zerlegt die Matrix heute für jeden
  Lastfall neu: zuerst die Rechenzeit messen, bei Bedarf nur einmal zerlegen.
- Zunächst **nur die Last 1**, der wandernde Lastzug kann später kommen (Nutzer 30.12.2026).
- Prüfung (t117): Der Wert aus jeder Laststellung ist gleich der Ordinate $\eta$.

## Schritt 3: Tutorial „Einflusslinien“ (V4.9.2)

**Umgesetzt mit V4.9.2** (`doku/tutorial_einflusslinien`), mit Einfeldträger, Dreifeldträger, Zweigelenkrahmen und Fachwerkträger. Damit ist Teil D fertig.

- Einfeldträger (Momentenlinie gegen Einflusslinie), Durchlaufträger (feldweise Belastung, Lastzug), Rahmen aus Handbuch 23 und Fachwerk mit Lastgurt.
- `build.sh`, Beispiele und Bilder wie bei den anderen Tutorials.

# Reihenfolge und Prüfung

| Version | Inhalt | Dateiversion | Tests |
|:-------|:------------------------------------------------|:--------:|:------:|
| V4.5.0 | Elementlast Versetzung | 17 | t113 |
| V4.6.0 | Berechnungsart Einflusslinien | 18 | t114 |
| V4.6.1 | Lastrichtung horizontal, Einflusslinien über ihr Textfeld ändern und löschen | 18 | t114 |
| V4.6.2 | Tab Ergebnisse: Bild mit wandernder Last und Mechanismus | 18 | – |
| V4.7.0 | Auswertung mit Gleichlast und Lastzug | 19 | t115 |
| V4.8.0 | Einflusslinien für Verformungen | 20 | t116 |
| V4.9.0 | wandernde Last | – | t117 |
| V4.9.1 | Eingabe: erst Dialog, dann Stab oder Lager picken | – | – |
| V4.9.2 | Tutorial | – | – |

Vor jedem Commit die volle Regression. Bestehende Ergebnisse dürfen sich nicht ändern, weil beide Teile nur etwas hinzufügen.

# Entschieden am 29. Dezember 2026

1. **Seite der positiven Ordinaten:** auf der Seite der gestrichelten Faser, wie bei den Momenten. So sieht die Einflusslinie wie die Biegelinie aus.
2. **Lastrichtung:** „vertikal“ und „senkrecht zum Stab“, auf Wunsch des Nutzers seit V4.6.1 auch „horizontal“ (nach rechts). $x$ läuft auch bei Schrägstäben entlang des Stabes.
3. **$\Delta w$ bei Theorie II. Ordnung:** erst nach V4.6.0, falls es jemand braucht.
4. **Tabellenteilung:** wie die Ausgabeteilung der Stäbe, zusätzlich die Größtwerte und beide Werte am Sprung.

# Entschieden am 30. Dezember 2026

1. **Verformungen:** $u$ und $w$ global (horizontal, vertikal), nicht lokal zum Stab.
2. **Wandernde Last:** nur auf Knopfdruck rechnen.
3. **Umfang:** zunächst nur die Last 1, ein wandernder Lastzug später.
