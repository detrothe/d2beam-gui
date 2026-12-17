---
title: "Entwurf: Schichtenstab (Stahlbeton) in d2beam"
subtitle: "Stand 10. Dezember 2026 (alle Entscheidungen getroffen, Stabtyp-Eingabe vorhanden) – Planung mit linearem Material"
lang: de
---

# Ziel und Herkunft

d2beam bekommt ein zweites Stabelement neben dem Timoshenko-Stab: einen **Bernoulli-Stab mit geschichtetem
Querschnitt und Bewehrungslagen**. Später soll er Stahlbeton nichtlinear rechnen können (Modell 3 aus s3d: Beton nach
EC 2, Betonstahl bilinear, Tension Stiffening). Die Planung beginnt mit **linearem Material**. Alles, was für die
nichtlineare Rechnung später gebraucht wird, wird von Anfang an so angelegt, dass es nur ergänzt werden muss.

Vorlage ist das Fortran-Element D2BEAM aus s3d (`vorlagen/d2beam/`, `vorlagen/Modelle/`, Folien
`~/h_da/FEM/d2beam in s3d.pdf`).

## Bereits entschieden (9. Dezember 2026)

- Übernommen werden die Elementansätze, der Schichtenquerschnitt, die Bewehrungslagen und später nur Modell 3. Die
  zyklischen Modelle wurden zuletzt nicht mehr benutzt.
- Gelenke, Federgelenke und starre Stabenden kommen aus dem jetzigen d2beam, nicht aus dem Fortran-Code.
- Vordehnung, Kriechen und Schwinden aus Fortran werden nicht übernommen. Sie werden später neu durchdacht.
- s3d hat echte, für den Anwender unsichtbare Knoten erzeugt. In d2beam werden daraus Freiheitsgrade, die dem Element
  gehören (wie heute der Gelenkfreiheitsgrad $\Delta_G$).
- Ein Element soll bei linearem Material Trapezlasten exakt liefern (jetzt Schichtenstab 3).
- Die Bewehrung kann sich entlang des Stabes ändern (Stütze anders als Feld). Sie wird separat eingegeben und wie
  eine Streckenlast mit Anfang und Ende auf Stäbe gelegt.

# Mechanik

## Kinematik

Bezugsachse ist die Stabachse, auf der Lager und Lasten liegen. Ihr Abstand von der Oberkante ist `offset`. Mit $z$
von der Bezugsachse nach unten:

$$
\varepsilon(x,z) = u'(x) - z\,w''(x) \;\big(+\tfrac12\,w'(x)^2 \text{ bei Th. II. O., von Kármán}\big)
$$

Die Dehnung einer Schicht hängt also an **einer** Ableitung von $u$ und an **zwei** Ableitungen von $w$. Damit
Längsdehnung $\varepsilon_0 = u'$ und Krümmung $\kappa = -w''$ denselben Polynomgrad haben, muss $w$ einen Grad
höher sein als $u$.

## Elementansätze (geändert 10. Dezember 2026)

In s3d waren die Ansätze durch die inneren Knoten bestimmt (drei Freiheitsgrade je Knoten). Daher hatten Dehnung und
Krümmung verschiedene Grade (z. B. „4“: $\varepsilon_0$ kubisch, $\kappa \sim x^4$). In d2beam gehören die inneren
Freiheitsgrade dem Element, dieser Zwang fällt weg. **Neu:** Dehnung $\varepsilon_0 = u'$ und Krümmung
$\kappa = -w''$ haben **denselben Grad** $p$. Damit verlaufen die Spannungsanteile aus $\varepsilon_0$ und aus
$\kappa$ in jeder Schicht gleich, und bei Bezugsachse ≠ Schwerachse ($ES \ne 0$) passen $N$ und $M$ zueinander.

| Schichtenstab | stabTyp | $u$ | $w$ | $\varepsilon_0$, $\kappa$ | Freiheitsgrade (davon innen) | exakt bei linearem Material für |
|---|---|---|---|---|---|---|
| 1 | 4 | $x^2$ | $x^3$ | linear | 7 (1) | Knotenlasten, konstante Last $n$ |
| 2 | 5 | $x^3$ | $x^4$ | quadratisch | 9 (3) | konstante Last $q$, Trapezlast $n$ |
| 3 | 6 | $x^4$ | $x^5$ | kubisch | 11 (5) | **Trapezlast** $q$ und $n$ |
| 4 | 7 | $x^5$ | $x^6$ | $x^4$ | 13 (7) | Last $q$ quadratisch, $n$ kubisch |

Allgemein: $u$ vom Grad $p+1$ ($p$ innere Freiheitsgrade), $w$ vom Grad $p+2$ ($p-1$ innere), zusammen $6 + 2p - 1$.
Bei einer Trapezlast ist die exakte Biegelinie ein Polynom 5. Grades und die exakte Längsverschiebung ein Polynom
3. Grades; **Schichtenstab 3** enthält beide und ist damit exakt, mit einem Freiheitsgrad weniger als das frühere
„4“. Das gilt nur, solange Querschnitt und Last im Element glatt sind, siehe Abschnitt „Segmente“.

**Innere Ansätze hierarchisch (Vorschlag):** Statt innerer Knoten Blasenfunktionen, die an den Stabenden
verschwinden: für $u$ integrierte Legendre-Polynome $\int P_{k-1}$ ($k = 2 \ldots p+1$), für $w$ $\xi^2(1-\xi)^2
P_{k}$ ($k = 0 \ldots p-2$), dazu die Hermite-Funktionen für $w$, $\varphi$ an den Enden. Vorteile: gut konditioniert,
die Ansätze 1 bis 4 sind ineinander enthalten. Die inneren Freiheitsgrade bleiben wie in s3d als eigene Gleichungen
erhalten (nicht kondensieren, Festlegung vom 11. Dezember 2026). Die Funktionen werden mit sympy erzeugt und geprüft.

## Numerische Integration entlang des Stabes

Gauss mit $n$ Punkten integriert Polynome bis Grad $2n-1$ exakt, Lobatto bis $2n-3$. Lobatto hat Punkte an den
Enden (Spannungen am Stabanfang und -ende). Der Integrand von $\mathbf K$ hat bei konstantem Querschnitt den Grad $2p$:

| Schichtenstab | Grad in $\mathbf K$ | Gauss mindestens | Lobatto mindestens |
|---|---|---|---|
| 1 | 2 | 2 | 3 |
| 2 | 4 | 3 | 4 |
| 3 | 6 | 4 | 5 |
| 4 | 8 | 5 | 6 |

**Vorschlag:** Schichtenstab 3 mit 5 Lobatto-Punkten für Stahlbeton, einstellbar je Stab. Bei weniger Punkten als
nötig gibt es einen Hinweis (umgesetzt im Dialog Stab-Eigenschaften).

## Integration über die Querschnittshöhe

Wie in s3d: Der Querschnitt ist ein symmetrisches Polygon aus Zeilen $(b_i, \bar z_i)$, von oben nach unten. Zwischen
zwei Zeilen wird eine Zwischenschicht gelegt und mit Simpson integriert. Bei linear veränderlicher Breite und linearer
Dehnung ist das exakt, für lineares Material reichen also die Polygonpunkte. Ein Sprung im Querschnitt sind zwei
Zeilen mit gleichem $\bar z$.

Die Bewehrung wird als Punktflächen $A_{s,j}$ in der Höhe $\bar z_j$ addiert. Wie in s3d wird an dieser Stelle der
Beton mit $A_{s,j}$ abgezogen (Nettoquerschnitt). Bei linearem Material ergibt das die ideellen Werte mit
$(E_s - E_c)\,A_s$.

Bei linearem Material sind damit $EA$, $ES$ (Kopplung bei Bezugsachse ≠ ideeller Schwerpunkt) und $EI$ je Segment
konstant. Trotzdem wird schon in Stufe 2 über die Schichten integriert (Spannung je Schicht), damit der Weg zur
nichtlinearen Rechnung derselbe ist.

## Segmente: unsichtbare Unterteilung im Element

Ändert sich die Bewehrung mitten im Stab, springen $EA$, $ES$ und $EI$. Dann ist die exakte Lösung kein Polynom mehr,
und die numerische Integration über einen Sprung hinweg ist ungenau. Dasselbe gilt für Einzellasten und für Anfang
und Ende einer Teilstreckenlast.

**Vorschlag:** Der Schichtenstab teilt sich intern in **Segmente**. Grenzen liegen an jedem Bewehrungswechsel, an
jeder Einzellast und an jedem Anfang und Ende einer Teilstreckenlast. Jedes Segment hat den gewählten Ansatz (Schichtenstab 1–4
usw.). An den Segmentgrenzen liegen $u, w, \varphi$ als Freiheitsgrade, die dem Element gehören (über `incr_neq()`,
wie $\Delta_G$). Für dich als Anwender bleibt es ein Stab:

- keine zusätzlichen Knoten im System, kein Eingriff in die Elementteilung,
- Ausgabe zusammenhängend je Stab,
- bei linearem Material und Schichtenstab 3 exakt für Trapez- und Teilstreckenlasten, Einzellasten und abgestufte Bewehrung.

Das entspricht den unsichtbaren Knoten aus s3d, nur innerhalb des Elements.

# Eingabe

## Sichtbarkeit: nur wer den Schichtenstab nutzt, sieht ihn (geändert 10. Dezember 2026)

Die Eingabe soll übersichtlich bleiben. Solange nur Biegestäbe d2beam (Timoshenko) und Fachwerkstäbe vorkommen, ist
von Schichtenquerschnitt und Bewehrung **nichts** zu sehen. Alles Folgende erscheint erst, wenn der Schichtenstab „im
Spiel“ ist, das heißt

- die Voreinstellung für neue Stäbe ist ein Schichtenstab (Dialog „neue Eingabe“ oder Box im Tab System), **oder**
- mindestens ein Stab ist ein Schichtenstab, **oder**
- es gibt schon einen Schichtenquerschnitt bzw. Bewehrungssatz (damit eingegebene Daten nie unsichtbar werden).

Es gibt **keinen eigenen Tab** für Materialien oder Stahlbeton.

## Materialwerte: im Querschnitt bzw. im Bewehrungssatz statt in einer Materialliste

Bei linearem Material braucht man nur $E$ und die Wichte. Eine eigene Materialliste wäre dafür Überbau. Deshalb wie
beim Rechteckquerschnitt (der heute schon $E$, Wichte und für Kriechen eine Festigkeitsklasse hat):

- **Beton im Schichtenquerschnitt:** $E_{cm}$ und Wichte. Eingabehilfe: Festigkeitsklasse wählen → $E_{cm}$ nach EC 2
  Tab. 3.1. Die Werte für die nichtlineare Rechnung ($f_{cm}$, $f_{ctm}$, $\varepsilon_{c1}$, $\varepsilon_{cu1}$)
  stehen in einem zugeklappten Bereich „Werte für nichtlineare Rechnung“, der erst ab Stufe 4 und nur bei
  „Materialeigenschaften nichtlinear“ aufgeht; sie kommen aus der Festigkeitsklasse und lassen sich überschreiben.
- **Betonstahl im Bewehrungssatz:** $E_s$ = 200 000 MN/m² vorbelegt, Sorte B500B; $f_y$, $f_t$, $\varepsilon_u$
  ebenso im zugeklappten Bereich.

**Länderspezifisch (umgesetzt 10. Dezember 2026):** Klassen, Sorten und Werte kommen aus einem Normkatalog
(`src/pages/normen.ts`): EN 1992-1-1 mit NA Deutschland, UK, Frankreich, Italien (NTC 2018), Spanien (Código
Estructural, HA-…, B 500 SD) und ACI 318M (f'c in psi, Grade 60). Die Norm wird im Tab Querschnitte unabhängig von der
Sprache gewählt, ist bei einer neuen Eingabe aus der Sprache vorbelegt und steht in der Datei. Eine gewählte Klasse
bzw. Sorte kopiert ihre Werte in den Querschnitt bzw. Bewehrungssatz; ein späterer Wechsel der Norm ändert vorhandene
Eingaben nicht. Die national festgelegten Parameter ($\alpha_{cc}$, $\gamma_c$, $\gamma_s$) stehen schon im Katalog,
gebraucht werden sie erst für die Bemessung.

Wer mit linearem Material ohne Bewehrung rechnet, sieht also nur: Schichtenstab wählen, Schichtenquerschnitt mit
Polygon, $E$ und Wichte.

## Schichtenquerschnitt

Neuer Querschnittstyp „Schichten“ in der Querschnittsliste (das Dialog-Gerüst `dr-dialog-layerquerschnitt.ts` ist
schon da):

- Tabelle $(b, \bar z)$ von oben nach unten [cm], Skizze daneben. Die Tabelle beschreibt nur die **Geometrie**
  (Rechteck: 2 Zeilen, Plattenbalken: 4 Zeilen),
- **feinere Unterteilung automatisch:** größte Schichtdicke [cm] bzw. Mindestzahl der Schichten. In s3d hat man dafür
  Zeilen mit gleicher Breite eingegeben (Rechteck 20/40 mit 9 Zeilen alle 5 cm). Bei linearem Material ist das egal,
  nichtlinear bestimmt es die Risstiefe,
- Beton: $E_{cm}$, Wichte, Festigkeitsklasse als Eingabehilfe (siehe „Materialwerte“),
- `offset` [cm] = Abstand der Bezugsachse von der Oberkante, **leer = ideelle Schwerachse** (siehe nächster
  Abschnitt),
- Anzeige der Bruttowerte $A$, $I$, $z_s$ und der ideellen Werte mit der durchgehenden Bewehrung.

Elementansatz und Integration gehören nicht zum Querschnitt, sondern zum Stab (Abschnitt „Stabtyp“). Ein Schichtenstab
braucht einen Schichtenquerschnitt, sonst gibt es beim Rechnen einen Fehler. Ein Biegestab d2beam mit
Schichtenquerschnitt rechnet mit den ideellen Werten (Beton plus durchgehende Bewehrung) als Rechteck-Ersatz.

## Stabtyp (umgesetzt 10. Dezember 2026)

Der Elementansatz steckt im Stabtyp (`stabTyp`, Spalte „Typ“ der Elementtabelle, `src/pages/stabtypen.ts`):

| stabTyp | Element |
|---|---|
| 0 | Biegestab d2beam (Timoshenko) |
| 1–3 | Fachwerkstab Zug + Druck, nur Zug, nur Druck |
| 4–7 | Schichtenstab 1–4 ($\varepsilon_0$, $\kappa$ linear, quadratisch, kubisch, $x^4$) |

- Je Stab zusätzlich `int_art` (0 = Gauss, 1 = Lobatto) und `n_int` (Stützstellen). Voreinstellung Lobatto mit der
  Mindestzahl (3, 4, 6, 7), bei weniger ein Hinweis im Dialog.
- Voreinstellung für neue Stäbe im Dialog „neue Eingabe“ (nur Stabwerk) und mit einer verschiebbaren Box im Tab
  System neben der Querschnitts-Box. Positionen der Boxen und Voreinstellung stehen in der Eingabedatei (Version 9).
- Nachträglich änderbar im Dialog Stab-Eigenschaften, auch für mehrere selektierte Stäbe.
- Bis das Element fertig ist, bricht die Berechnung mit einer Meldung ab, sobald ein Schichtenstab vorkommt.

## Bezugsachse und `offset`

Die Knoten des Systems liegen auf der Bezugsachse. Lager, Lasten, Gelenke und starre Enden wirken dort.

**Fester `offset` (wie s3d):** Damit lassen sich vertikal versetzte Stäbe modellieren. Beispiel: Zwei Träger
verschiedener Höhe mit bündiger Oberkante. Beide bekommen denselben `offset` von der Oberkante, die Systemlinie läuft
gerade durch, und der Versatz der Schwerachsen erscheint im Element als Kopplung über $ES$. Das gilt genauso für
Plattenbalken mit der Systemlinie in Plattenmitte oder für eine Voute in Stufen.

**`offset` leer = ideelle Schwerachse:** Bei linearem Material sind $N$ und $M$ dann entkoppelt. Die Ergebnisse
stimmen mit der klassischen Stabstatik mit ideellen Werten überein, das ist für Studierende wichtig. Weil sich die
Bewehrung entlang des Stabes ändert, ändert sich aber auch der ideelle Schwerpunkt. Die Bezugsachse muss innerhalb
eines Stabes eine Gerade sein. **Vorschlag:** Die ideelle Schwerachse wird mit Beton plus der Bewehrung bestimmt, die
über die **ganze Stablänge** durchläuft. Gibt es keine durchgehende Bewehrung, zählt der Bruttobeton. In Segmenten mit
Zulagen bleibt eine kleine Kopplung $ES \ne 0$, die das Element ohnehin richtig rechnet. Die gewählte Achse steht im
Ausdruck.

Zwei Stäbe mit verschiedener ideeller Schwerachse an einem Knoten werden so verbunden, dass ihre Bezugsachsen durch
den Knoten gehen. Der Sprung der Schwerachse wird also nicht als Exzentrizität erfasst. Wer das will, gibt einen
festen `offset` ein. Das steht als Hinweis im Dialog.

**Mit starren Enden passt das zusammen:** Ein starres Ende liegt in Richtung der Bezugsachse (lokal $x$), der `offset`
senkrecht dazu. Der Knoten wird über $\ell_a$ bzw. $\ell_e$ starr an den Anfang des elastischen Teils auf derselben
Achse gekoppelt, danach rechnet das Element wie ohne starre Enden. Die Bewehrungsbereiche $x_a$, $x_e$ zählen ab dem
elastischen Teil. Auch Gelenke und Federgelenke sitzen auf der Bezugsachse, ein Gelenk liegt also in Höhe der
Systemlinie und nicht in Höhe einer bestimmten Faser. Eine Höhenlage des Gelenks (z. B. Betongelenk an der Unterkante)
wäre ein exzentrischer Anschluss und ist nicht vorgesehen.

## Veränderlicher Querschnitt (Voute) – Vorschlag 10. Dezember 2026

Ein Schichtenquerschnitt kann **über die Stablänge linear veränderlich** sein: Polygon am Stabanfang und am Stabende
mit **gleicher Zeilenzahl**, dazwischen wird jede Zeile $(b_i, \bar z_i)$ linear in $x$ interpoliert. Typischer Fall:
gevouteter Balken, Oberseite horizontal, Unterseite geneigt; dann bleiben die $b_i$ gleich und nur die unteren $\bar
z_i$ ändern sich. Die Breiten dürfen sich genauso linear ändern, z. B. Steg mit Anzug, Plattenbalken mit zur Stütze
hin kleinerer mitwirkender Plattenbreite oder ein Kragarm, der in Breite und Höhe abnimmt.

- **Eingabe:** im Dialog Schichtenquerschnitt ein Schalter „über die Stablänge veränderlich“. Die Tabelle hat dann vier
  Spalten $b_a$, $\bar z_a$, $b_e$, $\bar z_e$. Der Generator bekommt $h_a$ und $h_e$ (bei Plattenbalken nur der Steg
  veränderlich). Die Skizze zeigt beide Enden übereinander, dazu eine kleine Ansicht des Stabes.
- **Im Element:** Die Querschnittswerte werden ohnehin an jedem Integrationspunkt aus den Schichten gebildet. Dort wird
  das Polygon an der Stelle $x$ interpoliert. Mehr ändert sich im Element nicht.
- **Bezugsachse:** Sie muss im Stab eine Gerade bleiben. Bei einer Voute mit waagerechter Oberseite ist ein **fester
  `offset` von der Oberkante** das Natürliche: Die Systemlinie läuft parallel zur Oberseite, der Versatz der
  Schwerachse wirkt über $ES(x)$. Bei leerem `offset` wird die Gerade durch die ideellen Schwerpunkte an Anfang und Ende
  genommen; die Abweichung dazwischen ($ES \ne 0$) rechnet das Element mit. Die Systemlinie ist dann geneigt
  gegenüber der Oberseite, das steht als Hinweis im Dialog.
- **Richtung:** Anfang und Ende beziehen sich auf die Stabrichtung. Ist ein Stab andersherum gezeichnet, gibt es im
  Stab-Dialog den Schalter „Querschnitt umgekehrt (Ende ↔ Anfang)“. Bei starren Enden wird über den elastischen Teil
  interpoliert, bei der Elementteilung bekommt jedes Teilelement seinen Abschnitt.
- **Voute nur über einen Teil des Feldes:** eigener Stab für die Voute, anschließend ein Stab mit konstantem Querschnitt.
- **Genauigkeit:** Mit $EI(x)$ veränderlich ist die exakte Lösung kein Polynom mehr; kein Ansatz ist dann exakt. Der
  Fehler wird mit höherem $p$ bzw. mehr Elementen kleiner. Der Integrand ist um bis zu 4 Grad höher (Rechteck: $I \sim
  b\,h^3$ mit $b$ und $h$ linear), Mindestzahl der Stützstellen daher Gauss $p+3$, Lobatto $p+4$; der Hinweis im Stab-Dialog berücksichtigt das.
- **Eigengewicht:** $A(x)$ ist veränderlich, das Eigengewicht wird an den Integrationspunkten integriert und ist damit
  automatisch richtig.
- **Bewehrung in der Voute:** Untere Bewehrung folgt der geneigten Unterseite. Mit $\bar z$ von der Oberkante ginge
  das nicht. **Vorschlag:** je Lage ein Bezug „von oben“ (Voreinstellung, wie s3d) oder „von unten“; „von unten“ zählt
  ab der Unterkante an der jeweiligen Stelle $x$. Das ergänzt Entscheidung 6 und hilft auch, wenn derselbe Satz auf
  verschieden hohe Querschnitte gelegt wird.

### Schnitte und Spannungen bei geneigtem Rand

Gerechnet wird in **lotrechten Schnitten** (senkrecht zur Bezugsachse), wie im ganzen Element.

- **Schnittgrößen:** $N$, $V$, $M$ sind Resultierende im lotrechten Schnitt und kommen aus dem Gleichgewicht. Daran
  ändert der schräge Rand nichts. Die Kopplung von $N$ und $M$ (Schwerachse ≠ Bezugsachse) erfasst $ES(x)$.
- **Randbedingung:** Der schräge Rand (Neigung $\alpha$) ist lastfrei. Daraus folgt am Rand
  $\tau_{xz} = \sigma_x \tan\alpha$, und die Spannung wirkt **parallel zum Rand** mit
  $\sigma_R = \sigma_x / \cos^2\alpha$. Die Querkraft teilt sich auf: Die geneigten Gurtkräfte tragen den Anteil
  $V_R = \int \sigma_x \tan\alpha_j\, dA$ (Resal-Effekt, vgl. $V_{ccd}$ bzw. $V_{td}$ in EC 2, 6.2.1), der Steg nur
  $V - V_R$. Bei einer Voute mit zur Stütze wachsender Höhe und Druck unten ist das günstig.
- **Schichten folgen den Zeilenlinien:** Weil jede Zeile linear interpoliert wird, ist jede Schicht ein gerades Band
  mit eigener Neigung $\alpha_j$ (oben 0, unten die Randneigung, dazwischen gestaffelt). Das ist eine gute Näherung
  für den Verlauf der Spannungstrajektorien.
- **Lineares Material:** Die Steifigkeit bleibt die übliche ($\sigma_x = E\,\varepsilon_x$). Der Fehler der elementaren
  Biegetheorie ist von der Ordnung $\tan^2\alpha$; bis etwa 1 : 3 (rund 18°) ist das ausreichend. Bei steilerer Neigung
  gibt es einen Hinweis. Zusätzlich ausgegeben werden $\sigma_R$ am Rand und $V_R$ bzw. $V - V_R$.
- **Nichtlinear (Stufe 4):** Das Materialgesetz gilt **in Schichtrichtung**: $\varepsilon_t = \varepsilon_x /
  \cos^2\alpha_j$, $\sigma_t = f(\varepsilon_t)$, $\sigma_x = \sigma_t \cos^2\alpha_j$. Im linearen Bereich ergibt das
  genau $E$, die Steifigkeit ändert sich also nicht; Reißen und Druckversagen treten aber bei der richtigen Spannung
  am Rand ein ($\sigma_R$, nicht $\sigma_x$). Die Bewehrung „von unten“ ist ebenso geneigt; ihre Vertikalkomponente
  geht in $V_R$ ein (geneigter Zuggurt).
- **Im Element:** $\mathbf K$ und das Residuum enthalten nur $\sigma_x$ im lotrechten Schnitt. Die Aufteilung von $V$
  und $\sigma_R$ ist Ausgabe; nichtlinear ändert sich nur das Materialgesetz der Schicht. Die Formulierung bleibt
  dieselbe, und die Schnittstelle für Schub (S1 bis S3) bekommt die Schichtneigung $\alpha_j$ mit.

## Bewehrungssätze

Eigene Liste. Ein Bewehrungssatz ist ein Name, die Stahlwerte (siehe „Materialwerte“) und Lagen:

| Spalte | Bedeutung |
|---|---|
| $A_s$ [cm²] | Fläche der Lage; Eingabehilfe $n \times \varnothing$ |
| $\bar z$ [cm] | Abstand von der Oberkante des Querschnitts (wie in s3d) |
| $\varnothing$ [mm] | Stabdurchmesser (Eingabehilfe für $A_s$, später Verbund und Verankerung) |

Beispiele: „Feld unten 4 Ø 20“, „Stütze oben 6 Ø 16“, „Grundbewehrung oben 2 Ø 12“. Der Bewehrungssatz kennt den
Querschnitt nicht. Derselbe Satz kann an verschiedenen Stäben und Stellen liegen. Liegt eine Lage außerhalb des
Querschnitts eines Stabes, gibt es einen Fehler beim Rechnen.

Nicht übernommen: die über die Stablänge quadratisch veränderliche Höhe $\bar z$ aus s3d. Die war für Spannglieder
gedacht, und Vorspannung wird neu durchdacht.

## Bewehrung auf Stäbe legen

Wie eine Teilstreckenlast, aber ohne Lastfall:

- Stäbe selektieren → Dialog „Bewehrung zuordnen“: Bewehrungssatz, $x_a$, $x_e$ [m], Bezug **Stabanfang** oder
  **Stabende** (damit Stützbewehrung ohne Rechnen eingegeben werden kann: „vom Stabende 2,50 m“), $x_e = -1$: bis zum
  Ende,
- mehrere Zuordnungen an einem Stab **überlagern sich additiv** (Grundbewehrung über die ganze Länge plus Zulage an
  der Stütze),
- $x$ ab Beginn des elastischen Stabteils, wie bei den Streckenlasten (starre Enden haben keine Bewehrung).

Darstellung im System: die Bewehrung als Linien parallel zur Stabachse an der Seite der Lage (oben/unten), mit Namen,
ein- und ausschaltbar wie die Lasten.

Bei der Elementteilung werden die Zuordnungen wie die Streckenlasten auf die Teilstäbe verteilt.

## Verankerung (entschieden 10. Dezember 2026)

**Lineares Material (Stufe 1 bis 3):** Eine Lage wirkt ab $x_a$ sofort mit voller Fläche. Bei linearem Material ist
die Stahlspannung am Ende eines Stabes ohnehin klein, und mit einem Sprung der Steifigkeit an der Segmentgrenze bleibt
das Element exakt.

**Nichtlineares Material (ab Stufe 4) – wie eine Verankerungslänge funktionieren würde:** Am Ende eines Bewehrungsstabes
baut sich die Stahlkraft über den Verbund auf. Mit einer konstanten Verbundspannung $f_{bd}$ (EC 2, 8.4.2) gilt im
Abstand $a$ vom Stabende

$$\sigma_s(a) \le \sigma_{s,max}(a) = \frac{4\, f_{bd}\, a}{\varnothing}, \qquad
\ell_{b,rqd} = \frac{\varnothing}{4}\,\frac{\sigma_{sd}}{f_{bd}} .$$

Das wird **nicht** als abgeminderte Fläche eingebaut, sondern als **Spannungsgrenze in der Stahlkennlinie** der Lage
am jeweiligen Integrationspunkt: Solange die Spannung unter der Grenze bleibt, wirkt die Lage voll; erreicht sie die
Grenze, gleitet der Stab (Tangente $E_t = 0$ für diese Lage). Damit

- ändert sich bei kleiner Beanspruchung nichts gegenüber der linearen Rechnung,
- zieht sich ein zu kurz verankerter Stab bei hoher Last aus dem Beton, und Steifigkeit und Tragfähigkeit fallen
  dort ab, wie es sein soll,
- wird $\varnothing$ je Lage gebraucht. Den speichert der Bewehrungssatz wegen V1 (Zuggurtmodell) ohnehin.

Welche Enden verankert werden müssen: Ein Ende einer Zuordnung, das genau auf dem Stabanfang bzw. -ende liegt, gilt als
**durchlaufend** (der Stab läuft in den nächsten Stab weiter, z. B. Stützbewehrung über den Knoten), dort gibt es keine
Grenze. Für Endauflager mit Haken oder Ankerkörper bekommt die Zuordnung je Ende einen Schalter „verankert
(Haken/Ankerkörper)“, dann ebenfalls keine Grenze. Nur Enden mitten im Stab (gestaffelte Bewehrung) bekommen die
Grenze. $f_{bd}$ kommt aus dem Betonmaterial (gute/mäßige Verbundbedingungen als Auswahl in der Zuordnung).

Das ist eine vereinfachte Form von V2 (Schlupf am Stabende) und passt später mit dem Zuggurtmodell (V1) zusammen.

## Wo eingegeben wird (geändert 10. Dezember 2026)

Alles im vorhandenen Aufbau, kein neuer Tab:

- **Tab Querschnitte:** neben „neuer Querschnitt“ ein Button „neuer Schichtenquerschnitt“ und im Baum ein Zweig
  „Schichtenquerschnitte“. Darunter, wie heute die Federn, ein Abschnitt **„Bewehrungssätze“** (Liste mit Dialog).
  Button, Zweig und Abschnitt sind nur sichtbar, wenn der Schichtenstab im Spiel ist.
- **Tab System:** Bewehrung zuordnen über die Selektion, wie bei den Elementlasten (Dialog „Bewehrung zuordnen“).
  Der Button bzw. Menüpunkt dafür erscheint ebenfalls nur mit Schichtenstab. Die Bewehrung wird wie die Lasten im
  System gezeichnet und lässt sich ausblenden.
- **Kontrolle der Zuordnungen:** im Dialog Stab-Eigenschaften eines Schichtenstabes eine kleine Liste seiner
  Zuordnungen (Satz, $x_a$, $x_e$, Bezug) zum Ändern und Löschen, statt einer großen Übersichtstabelle.
- Die Querschnittsauswahl im Dialog Stab-Eigenschaften und in der Box im Tab System zeigt bei einem Schichtenstab
  nur Schichtenquerschnitte, bei den anderen Stabtypen nur die übrigen.
- **Umgesetzt (10. Dezember 2026):** Die Zuordnung ist eine Tabelle (dr-tabelle) im Dialog Stab-Eigenschaften:
  Satz, $x_a$, $x_e$ (leer = bis zum Ende), gemessen ab Stabanfang/Stabende, verankert a/e. Mit mehreren selektierten
  Stäben zeigt sie die Zuordnungen des ersten Stabes und überträgt sie nur, wenn die Tabelle geändert wurde. Dort
  steht auch der Schalter „Querschnitt umgekehrt“ für veränderliche Querschnitte. Gezeichnet wird blau an der Seite,
  auf der der Schwerpunkt der Lagen liegt (unten = Seite der gestrichelten Faser). Ein eigener Dialog „Bewehrung
  zuordnen“ und das Ausblenden in der Zeichnung fehlen noch.

# Element

## Klasse

`CSchichtStab extends CElement` in `src/pages/schichtenstab.ts`, mit denselben Methoden wie der Timoshenko-Stab:
`berechneElementsteifigkeitsmatrix`, `addiereElementsteifigkeitmatrix`, `berechneInterneKraefte`,
`berechneElementlasten`, Schnittgrößen- und Verformungsausgabe, Massenmatrix.

- **Freiheitsgrade:** 6 Endfreiheitsgrade, dann je Segment die inneren, dann die Segmentgrenzen, dann wie heute die
  Gelenkfreiheitsgrade. Alle nicht-Knoten-Freiheitsgrade über `incr_neq()`.
- **Gelenke, Federgelenke, starre Enden:** Der Code dafür wird aus `timoshenko_beam.ts` in einen gemeinsamen Baustein
  herausgezogen ($\mathbf T_U$, Gelenkfreiheitsgrade $\Delta_G$, `gelenkfedern`, $\ell_a$, $\ell_e$). Er wirkt nur auf
  die 6 Endfreiheitsgrade, die inneren Freiheitsgrade laufen durch. Der Timoshenko-Stab benutzt danach denselben
  Baustein; seine App-Tests müssen unverändert durchlaufen.
- **Residuum von Anfang an:** `berechneInterneKraefte` integriert $\int \mathbf B^T \sigma\, dA\, dx$ über
  Integrationspunkte und Schichten, auch bei linearem Material. Die Steifigkeit integriert
  $\int \mathbf B^T E_t \mathbf B\, dA\, dx$. Für lineares Material ist $E_t = E$.
- **Materialschnittstelle:** je Integrationspunkt und Schicht bzw. Lage ein Zustandsobjekt:
  `spannung(eps) → { sigma, Et }`, `bestaetigen()`, `zuruecksetzen()`. In Stufe 2 gibt es nur `LinearElastisch`. In
  Stufe 4 kommt Modell 3 dazu, ohne dass das Element sich ändert. Das ist dasselbe Muster wie bei den Federgesetzen.

## Lasten in der ersten Ausbaustufe

| Last | Umsetzung |
|---|---|
| Trapez- und Teilstreckenlast (alle Richtungsarten) | konsistent über $w$ bzw. $u$ integriert, Segmentgrenzen an $x_a$, $x_e$ |
| Einzellast, Einzelmoment im Stab | Segmentgrenze an der Stelle |
| Temperatur ($\Delta T$, $\Delta T_{oben-unten}$) | Dehnung je Schicht $\alpha_T\,T(z)$, natürlich im Schichtenmodell |
| Eigengewicht | aus Fläche und Wichte |
| Knotenlasten, vorgegebene Knotenverformungen, Vorverformungen | wie bisher |
| Vorspannung, Spannschloss | **noch nicht**, wird mit Vordehnung neu durchdacht → Fehlermeldung |

## Ausgabe

- $N$, $M$ über den Stab aus den Integrationspunkten bzw. exakt aus der Biegelinie; $V$ aus dem Gleichgewicht
  (Bernoulli: keine Schubverformung, kein Querkraftversagen – im Hinweis für Studierende sagen),
- Verformungen $u$, $w$ aus den Ansatzfunktionen,
- Spannungsverteilung über die Höhe an einer wählbaren Stelle $x$: Beton je Schicht, Stahl je Lage,
- Randspannungen oben/unten entlang des Stabes (wie die Normalspannungen seit V3.4.1),
- Bewehrung und ideelle Querschnittswerte je Segment im Textausdruck und im PDF,
- wie in s3d (Ergebnisbaum „D2BEAM“): Spannung und Dehnung im Querschnitt bzw. in der Bewehrung, später Risse
  (Risstiefe als Striche an den Integrationspunkten) und Bettung.

# Normalkraft bei stark gerissenem Querschnitt

## Beobachtung aus s3d

Bei stark gerissenen Querschnitten war die Normalkraft mit großen Fehlern behaftet.

## Ursache

Im Weggrößenelement kommen $\varepsilon_0 = u'$ und $\kappa = -w''$ aus den Ansätzen. Die Normalkraft im
Integrationspunkt ist

$$
N(x) = \int_A \sigma\,dA = EA_t(x)\,\varepsilon_0(x) - ES_t(x)\,\kappa(x) .
$$

Ungerissen und mit Bezugsachse im Schwerpunkt ist $ES_t \approx 0$, dann hängt $N$ nur an $\varepsilon_0$. Reißt der
Querschnitt, wandert die Nulllinie weit von der Bezugsachse weg: $ES_t/EA_t = e$ wird groß (bei 40 cm Höhe leicht
10–15 cm) und ändert sich mit $x$, weil die Risstiefe sich ändert. Für ein konstantes $N$ (z. B. $N = 0$ im
Biegeträger) müsste dann

$$
\varepsilon_0(x) = \frac{N + ES_t(x)\,\kappa(x)}{EA_t(x)}
$$

sein, also eine gebrochen rationale Funktion. Kein Polynomansatz für $u$ kann das darstellen. Der Rest erscheint als
Fehler $\Delta N \approx EA_t\,e\,\Delta\kappa$. Das ist in der Größenordnung der Stahlzugkraft $M/z$, also nicht
klein. Die höheren Ansätze (Schichtenstab 2 bis 4) verkleinern den Fehler, beseitigen ihn aber nicht. Die Knotenkräfte stimmen im
Mittel trotzdem (schwaches Gleichgewicht), deshalb war $N$ aus den Stabendkräften in Ordnung, $N$ aus den
Integrationspunkten nicht.

Schlimmer als die falsche Ausgabe ist: Der **Zustand im Querschnitt** (Risstiefe, Stahlspannung) wird mit dem falschen
$N$ bestimmt. Ein Biegeträger rechnet im Integrationspunkt mit scheinbarem Druck oder Zug.

Bei **linearem Material** tritt das nicht auf, solange $EA$ und $ES$ je Segment konstant sind. Dann ist die exakte
Lösung ein Polynom und Schichtenstab 3 trifft sie. Es betrifft also erst Stufe 4. Die Elementformulierung muss aber jetzt
festgelegt werden.

## Möglichkeiten

**(a) Nur die Ausgabe aus dem Gleichgewicht.** $N$, $V$, $M$ aus den Stabendkräften und den Lasten, wie
`use_gleichgewichtSG` beim Timoshenko-Stab. Das ist einfach, ändert aber nichts am falschen Zustand im Querschnitt.
Es wird in jedem Fall gemacht, reicht allein aber nicht.

**(a') Weggrößenelement mit reicherem $u$ (Frage 10. Dezember 2026).** Zum Beispiel Schichtenstab 4 mit einem
Längsfreiheitsgrad mehr ($u \sim x^6$, $\varepsilon_0 \sim x^5$, $\kappa \sim x^4$). Gerissen gilt im
Integrationspunkt $N = EA_t\,\varepsilon_0 + ES_t\,\kappa$ (Vorzeichen je nach Definition). Damit $N$ ohne Längslast konstant
bleibt, müsste $\varepsilon_0 = (N - ES_t\kappa)/EA_t$ sein. Wegen der Risse ist $ES_t/EA_t$ entlang des Stabes kein
Polynom, oft springt der Wert sogar. Ein Grad mehr in $\varepsilon_0$ verkleinert den Fehler in $N$, beseitigt ihn aber
nicht. Bei linearem Material mit konstantem Querschnitt bringt er nichts, das Element ist dort schon exakt. Kosten: ein
Freiheitsgrad, Integration Gauss 6 bzw. Lobatto 7 statt 5 bzw. 6. Mit den hierarchischen Ansätzen ist das nur eine
weitere Funktion für $u$, also leicht auszuprobieren. Mit (b) ist es überflüssig, weil dort die inneren
$u$-Freiheitsgrade ganz entfallen. **Vorgehen:** In Stufe 4 am Beispiel aus s3d (stark gerissen) (a), (a') und (b)
vergleichen. Einen eigenen Stabtyp „4+“ gibt es nur, falls (a') dort wirklich hilft.

**(b) Gemischt: Normalkraft als eigene Unbekannte (Vorschlag).** Die Biegung bleibt weggrößenbasiert ($w$, Schichtenstab 3). Die
Normalkraft $\bar N$ wird je Segment eine eigene Unbekannte, konstant bzw. mit dem Verlauf aus den Längslasten. In
jedem Integrationspunkt wird $\varepsilon_0$ nicht aus $u'$ genommen, sondern aus der Querschnittsbedingung
$N_{QS}(\varepsilon_0, \kappa) = \bar N$ bestimmt (eine Gleichung, Newton im Querschnitt). Die Verträglichkeit mit $u$
gilt im Mittel: $\int (u' + \tfrac12 w'^2 - \varepsilon_0)\,dx = 0$. Linearisiert gilt mit der Querschnittstangente
$[k_{11}, k_{12}; k_{12}, k_{22}]$:

$$
d\varepsilon_0 = \frac{d\bar N - k_{12}\,d\kappa}{k_{11}}, \qquad
dM = \frac{k_{12}}{k_{11}}\,d\bar N + \Big(k_{22} - \frac{k_{12}^2}{k_{11}}\Big)\,d\kappa .
$$

$\bar N$ wird im Element herauskondensiert. Nach außen hat das Element dieselbe Schnittstelle (Endfreiheitsgrade, $\mathbf
K$, $\mathbf R$, $\mathbf K_\sigma$ mit $\bar N$). $N$ ist exakt im Gleichgewicht, die Risstiefe stimmt.
$\mathbf K_\sigma$ und Th. II. O. (Art A und B) bleiben wie geplant. Die inneren $u$-Freiheitsgrade werden dann überflüssig. Es bleiben nur die $w$-Freiheitsgrade. Dadurch verschwindet auch das Membranlocking
bei Art B. Bei linearem Material liefert (b) dieselben Ergebnisse wie das reine Weggrößenelement. Das ist ein guter
Test.

**(c) Kraftgrößenelement (Flexibilitätselement).** $N$ und $M$ werden aus dem Gleichgewicht interpoliert ($N$ konstant,
$M$ aus Endmomenten plus Lastanteil). Damit ist das Gleichgewicht im Stab exakt, und ein Element je Stab reicht. Das
ist die in der Literatur übliche Lösung für Stahlbeton-Faserelemente (Spacone, Filippou, Taucer 1996; Vergleich der
Formulierungen bei Alemdar & White 2005). Nachteile: eine Iteration im Element (Zustandsbestimmung), und Th. II. O.
im Stab ist aufwendiger (meist Korotation mit Unterteilung). $\alpha_{cr}$ und die Art A wie beim Timoshenko-Stab
passen schlechter. Bei Entfestigung (abfallender Ast) braucht es eine Regularisierung.

Empfehlung: (a) immer, dazu (b). (c) bleibt im Blick, falls (b) bei Entfestigung nicht reicht. Die
Materialschnittstelle (Zustand je Integrationspunkt und Schicht) ist für alle drei Wege dieselbe.

# Theorie II. Ordnung: zwei Arten

## Was der Fortran-Code macht

`beam2.f90` rechnet von Kármán: $\varepsilon = u' - z\,w'' + \tfrac12 w'^2$, Residuum mit
$(\mathbf b + w'\,\mathbf b_w)\,\sigma$. `beam1.f90` integriert zwar $\mathbf K_\sigma$ aus den Schichtspannungen,
addiert sie aber sofort zu $\mathbf K$. Für eine Eigenwertaufgabe steht sie nicht getrennt zur Verfügung, $\alpha_{cr}$
lässt sich also nicht berechnen. Außerdem fehlt in $\mathbf K$ der verschiebungsabhängige Anteil (mit $w'\,\mathbf b_w$).
Die Tangente ist deshalb nicht konsistent. Das Ergebnis stimmt trotzdem, weil das Residuum richtig ist, nur die
Konvergenz ist langsamer.

## Gemeinsamer Baustein: $\mathbf K_\sigma$ getrennt

Da $w'$ nicht von $z$ abhängt, braucht $\mathbf K_\sigma$ nur die Normalkraft $N(x)$, nicht die einzelnen Schichten:

$$
\mathbf K_\sigma = \int_0^\ell N(x)\,\mathbf b_w\,\mathbf b_w^T\,dx, \qquad
N(x) = \int_A \sigma\,dA \;(+\textstyle\sum A_s\,\sigma_s), \qquad \mathbf b_w: w' = \mathbf b_w^T\mathbf d .
$$

$N(x)$ kommt aus den Integrationspunkten und darf sich entlang des Stabes ändern (genauer als das konstante $N$ des
Timoshenko-Stabes). Der Schichtenstab liefert $\mathbf K_\sigma$ über dieselben Methoden wie der Timoshenko-Stab
(`berechneElementsteifigkeitsmatrix_Ksig`, `addiereElementsteifigkeitmatrix_ksig`). Damit funktionieren
`eigenwertberechnung()`, $\alpha_{cr}$, Knickfiguren und die Schiefstellung aus der Knickfigur unverändert.

## Art A: linearisiert, wie heute in d2beam (Voreinstellung bei linearem Material)

- $\varepsilon = u' - z\,w''$ ohne $\tfrac12 w'^2$,
- $\mathbf K = \mathbf K_0 + \mathbf K_\sigma(N)$ mit $N$ aus dem vorigen Schritt, Iteration über $N$ je Kombination wie
  beim Timoshenko-Stab,
- Zugnormalkraft wie beim Timoshenko-Stab nicht versteifend ($N > 0 \to 0$), damit gemischte Systeme gleich
  behandelt werden,
- $\alpha_{cr}$ aus $(\mathbf K_0 + \alpha\,\mathbf K_\sigma)\,\boldsymbol\phi = \mathbf 0$.

Für Studierende ist das dieselbe Theorie wie in der Vorlesung und beim Timoshenko-Stab. Vergleichsrechnungen gehen
direkt.

## Art B: von Kármán, geometrisch nichtlinear (immer in `nonlinear()`)

- $\varepsilon = u' - z\,w'' + \tfrac12 w'^2$, $\;\mathbf b_{nl} = \mathbf b + w'\,\mathbf b_w$,
- Residuum $\int \mathbf b_{nl}^T\sigma\,dA\,dx$, Tangente
  $\mathbf K_T = \int \mathbf b_{nl}^T E_t\,\mathbf b_{nl}\,dA\,dx + \mathbf K_\sigma$ (konsistent, anders als in Fortran),
- Zug versteift, wie es von Kármán ergibt,
- $\alpha_{cr}$ am erreichten Zustand: $(\mathbf K_T - \mathbf K_\sigma + \alpha\,\mathbf K_\sigma)\,\boldsymbol\phi = \mathbf 0$,
  also Materialtangente plus Anfangsverschiebungsanteil gegen $\mathbf K_\sigma$. Bei linearem Material und kleinen
  Verformungen ist das dasselbe $\alpha_{cr}$ wie bei Art A.

Art B wird für Modell 3 gebraucht (Laststeigerung, Wegsteuerung, Traglast). Bei linearem Material ist sie wählbar,
z. B. für Bögen oder Seile mit Zug.

**Vorsicht Membranlocking:** Bei Art B ist $\tfrac12 w'^2$ von höherem Grad als $u'$ (Schichtenstab 3: $w'^2 \sim x^{8}$,
$u' \sim x^3$). Bei axial gehaltenen Stäben mit großen Durchbiegungen wird das Element dann zu steif. Abhilfe, falls
die Tests es zeigen: den Anteil $\tfrac12 w'^2$ in $\varepsilon_0$ über das Segment bzw. auf den Grad von $u'$
projizieren. Bei Art A tritt das nicht auf.

## Auswahl

Die Auswahl erscheint im Tab „Haupt“ neben Th. I./II. O. als „Th. II. O. linearisiert / geometrisch nichtlinear“ und
gilt für alle Schichtenstäbe. Bei nichtlinearem Material gilt immer Art B. Timoshenko-Stäbe rechnen bei Art B
weiter wie heute.

# Ausblick: Verbund und Schlupf der Bewehrung im Riss

Im Schichtenmodell haben Beton und Stahl in jeder Höhe dieselbe Dehnung (starrer Verbund). In Wirklichkeit gleitet
der Stab im Riss gegenüber dem Beton (Schlupf $s$), die Verbundspannung $\tau_b(s)$ gibt zwischen den Rissen Kraft
an den Beton ab. Daraus folgen Tension Stiffening, Rissbreite und Rissabstand. Modelle, nach Aufwand geordnet:

**V0: Verschmiert über die Krümmung (EC 2 7.4.3).** $\kappa = \zeta\,\kappa_{II} + (1-\zeta)\,\kappa_I$ mit
$\zeta = 1 - \beta\,(\sigma_{sr}/\sigma_s)^2$. Wirkt auf den ganzen Querschnitt, nicht auf die Schicht. Gut für
Durchbiegungen im Gebrauchszustand, passt aber schlecht zum Schichtenmodell.

**V1: Zuggurtmodell als Stahlkennlinie der Lage (Vorschlag für Modell 3).** Zuggurtmodell (Tension Chord Model,
Marti, Alvarez, Kaufmann & Sigrist 1998): Verbundspannung starr-plastisch, $\tau_{b0} = 2 f_{ctm}$ solange der Stahl
elastisch ist, $\tau_{b1} = f_{ctm}$ nach dem Fließen. Damit ist die Verteilung der Stahlspannung zwischen zwei Rissen
geschlossen lösbar. Daraus ergibt sich für jede Lage eine Beziehung zwischen mittlerer Stahldehnung $\varepsilon_{sm}$
(die geht in die Kinematik) und Stahlspannung im Riss $\sigma_{sr}$ (die geht ins Gleichgewicht):

- Eingaben je Lage: $A_s$, $\varnothing$ (aus der Eingabehilfe $n \times \varnothing$), wirksame Zugzone $A_{c,eff}$
  (aus $h_{c,eff}$ wie in Fortran), Rissabstand aus $\varnothing/\rho_{eff}$ (Bandbreite $\lambda = 0{,}5 \dots 1$),
- Beton in den Schichten nach dem Riss $\sigma = 0$. **Tension Stiffening ist dann genau einmal drin**, nämlich in der
  Stahlkennlinie. Das löst die Doppelzählung aus Fortran (Entfestigung im Beton plus `Stahl_TS`),
- Ausgabe: $\sigma_{sr}$ im Riss, Rissbreite $w = s_{rm}\,(\varepsilon_{sm} - \varepsilon_{cm})$, Vergleich mit EC 2
  7.3.4. Für die Lehre ist das sehr anschaulich,
- auch das Fließen und Reißen des Stahls im Riss wird richtig erfasst (der Stahl fließt im Riss früher, als die
  mittlere Dehnung zeigt).

**V1 umgesetzt am 11. Dezember 2026** (`schicht_material.ts`, Anzeige „Zustand II“ als Nachlauf):
- Die Lage rechnet blank, solange der Beton auf ihrer Höhe ungerissen ist ($\varepsilon_c \le f_{ctm}/E_{cm}$), danach
  mit dem Zuggurt. Beim Reißen springt die Stahlspannung auf die Spannung im Riss (die Querschnittsiteration fängt das
  mit dem zweiten Start vom gerissenen Zustand ab).
- $\varepsilon_{sm}(\sigma_{sr})$ geschlossen: elastisch $\sigma_{sr}/E_s - \tau_{b0} s_r/(E_s \varnothing)$; teilweise
  fließend (Fließbereich $x_1 = (\sigma_{sr} - f_y)\varnothing/(4\tau_{b1})$ kürzer als $s_r/2$) gemittelt aus beiden
  Bereichen; ganz fließend $\varepsilon_y + (\sigma_{sr} - f_y - \tau_{b1} s_r/\varnothing)/E_{sh}$. Umkehrung
  elastisch geschlossen, sonst Bisektion; über $\varepsilon_{sm}(f_t)$ Bruch.
- $h_{c,eff} = \min(2{,}5\,(h-d), h/2)$ vom näheren Rand, alle Lagen im selben Streifen tragen gemeinsam.
  $s_r = \lambda s_{r0}$, $\lambda$ im Schichtenquerschnitt (Werte für die nichtlineare Rechnung), Voreinstellung 2/3,
  beim Rechnen auf 0,5 … 1 begrenzt.
- **Grenze der Zugversteifung (11. Dezember 2026):** Die größte Betonkraft zwischen zwei Rissen ist
  $A_s \Delta\sigma_s = \lambda f_{ctm} (A_{c} - A_s)$. Sie darf nicht größer sein als $f_{ctm} A_{riss}$. Deshalb
  zählt je Zustand nur der gerissene Teil des Streifens: $A_{c,wirk} = A_{c,eff} \cap A_{riss}$ (Geometrie an der
  Stelle $x$, Risskante aus $\varepsilon = f_{ctm}/E_{cm}$), daraus $\rho$ und $s_r$. Das ersetzt die Grenze
  $(h-x)/3$ aus EC 2, nur an der Risskante statt an der Nulllinie. Probe `zuggurt_risszone.ts` und App-Test t37c
  (Plattenbalken, Lage in der Platte, $N = -200$ kN, $M = -260$ kNm, Risstiefe 8,7 cm < $h_{c,eff}$ = 12,5 cm;
  ungekürzt wäre die Betonkraft 541 kN statt höchstens 376 kN).
- **Mehrdeutigkeit beim Reißen:** Ohne Gedächtnis hat der Querschnitt nahe am Reißen mehrere Gleichgewichtslagen
  (im Beispiel Riss nur in der Platte oder durch die Platte bis in den Steg, und dazwischen Lücken ohne Lösung). Welche
  Newton findet, hängt vom Startwert ab. Das klärt erst die Systemrechnung mit Gedächtnis und Laststeigerung.
- Rissbreite $w = s_r(\varepsilon_{sm} - \varepsilon_{cm})$ mit $\varepsilon_{cm} = \tau_{b0} s_r \rho/(\varnothing (1-\rho) E_{cm})$
  (elastischer Ansatz, auch beim Fließen). Anzeige im Spannungsschnitt: $\sigma_{sr}$ und $w$ je Lage.
- Ohne Ø der Lage oder ohne Betonklasse: blanker Stahl (Hinweis im Spannungsschnitt).
- Proben: `scripts/apptest/nachrechnung/zuggurt.ts` ($\varepsilon_{sm}$ gegen schrittweise Integration des
  Verbundgesetzes, Umkehrung und Tangente, Querschnitt nachgerechnet, steifer als blank, $w$, $\int\tau b\,dz = V$),
  App-Test t37b. Offen: Vergleich mit EC 2 7.3.4, Ausgabe in Tabelle/PDF.

**V2: Schlupf am Stabende (strain penetration) als Federgelenk.** An Einspannungen und Rahmenecken zieht sich die
Bewehrung aus dem Anschlussbauteil heraus. Das gibt eine zusätzliche Endverdrehung
$\theta_{slip} = s_{End}/(d - x)$. Der Schlupf folgt aus einer Verbundannahme im Verankerungsbereich (z. B. konstante
Verbundspannung oder Verbundgesetz nach Model Code 2010, Zhao & Sritharan 2007). Daraus wird automatisch eine
$M$-$\theta$-Kennlinie berechnet und als **Federgelenk** an das Stabende gelegt. Die Infrastruktur dafür gibt es schon.

**V3: Diskreter Verbund mit eigenem Stahlfreiheitsgrad.** Jede Lage bekommt eine eigene Längsverschiebung
$u_s(x)$ neben der Betonverschiebung, verbunden über ein Verbundgesetz $\tau_b(s)$ (Model Code 2010 bzw.
Eligehausen, Popov & Bertero 1983, mit zyklischer Schädigung). Im Stab z. B. bei Monti & Spacone 2000. Das sind
zusätzliche Freiheitsgrade, die dem Element gehören, also technisch möglich. Sinnvoll ist es aber erst, wenn auch die
Risse einzeln (diskret) abgebildet werden. Eher Forschung, für d2beam vorerst nicht vorgesehen.

Für die Architektur folgt daraus: Die Materialschnittstelle der Stahllage bekommt Zugriff auf Querschnittsdaten
($\varnothing$, $A_{c,eff}$, $f_{ctm}$), und der Bewehrungssatz speichert $\varnothing$ je Lage, nicht nur $A_s$.

# Ausblick: Schub und schräge Risse

Das Bernoulli-Schichtenmodell kennt nur $\sigma_x$. Risse stehen darum immer senkrecht zur Stabachse, Querkraft
verformt nichts, und Querkraftversagen gibt es nicht. Schräge Risse brauchen in jeder Schicht einen **ebenen
Verzerrungszustand** $(\varepsilon_x, \varepsilon_z, \gamma_{xz})$ und ein zweiachsiges Betonmodell. Drei Ausbaustufen,
jede für sich nützlich:

## S1: Hauptspannungen und Rissrichtung als Nachlauf (einfach)

Aus der Rechnung sind $\sigma_x(z)$ je Schicht und $V$ bekannt. Die Schubspannung folgt aus dem Gleichgewicht eines
Stabstücks $dx$ (Schubfluss aus der Änderung der Schichtkräfte, $\tau(z)\,b(z) = -\int_{\text{oben}}^{z}
\partial\sigma_x/\partial x\; b\,dz$). Im ungerissenen Zustand ist das $V S/(I b)$, im gerissenen Zustand folgt es
automatisch der verschobenen Nulllinie. Daraus ergeben sich je Schicht die Hauptspannungen und ihre Richtung.

- Grafik: Hauptspannungstrajektorien und dort, wo $\sigma_1 > f_{ct}$, ein Rissstrich **senkrecht zu $\sigma_1$**, also
  schräg im Auflagerbereich,
- keine Rückwirkung auf die Steifigkeit, also eine Anzeige, kein Modell. Für die Lehre sehr anschaulich.
- **Umgesetzt am 10. Dezember 2026** (`hauptspannungen` in `schicht_rechnen.ts`, Grafik „Hauptspannungen, Risse“ im
  Bedienfeld, nur bei Schichtenstäben): $dF/dx$ als Differenzenquotient mit $N$, $M$ linear fortgesetzt
  ($dN/dx$ aus der Zustandslinie, $dM/dx = V$), auch für die Voute (der schräge Rand steckt in $F$). Raster je
  Element etwa $h/2$ in Stabrichtung, Kreuze aus $\sigma_1$, $\sigma_2$ mit Länge $\sim\sqrt{|\sigma|}$, Rissstrich
  bei $\sigma_1 \ge f_{ctm}$ der Betonklasse (freie Werte: keine Risse). Nur Beton, Stahl nicht. App-Test t36.

### τ im gerissenen Zustand (Festlegung vom 10. Dezember 2026)

Der Schubfluss bleibt in Stufe 4 derselbe Nachlauf, $\tau(z)\,b(z) = -\partial F(x,z)/\partial x$. Damit er im
gerissenen Zustand stimmt, gilt:

1. **Faserintegration mit dem Materialgesetz.** $F(x,z) = \int_{\text{oben}}^{z} \sigma_c(\varepsilon)\,b\,dz' +
   \sum_{\text{Lagen oberhalb}} A_s\,(\sigma_s - \sigma_c)$. Der Beton wird in Teilschichten von höchstens
   `dz_max` integriert (Simpson je Teilschicht, an der Höhe $z$ abgeschnitten), die Spannungen kommen aus der
   **Materialschnittstelle** `TSchichtMaterial` (`beton(ε, z̄)`, `stahl(ε, Lage)` mit Spannung und Tangente, $\varepsilon$
   mechanisch, also ohne Wärmedehnung). Heute ist sie linear (`material_linear`), Stufe 4 tauscht nur die Kennlinien.
2. **Querschnittsiteration statt Verschiebungsansatz.** An den Stellen $x-\delta$, $x$, $x+\delta$ werden
   $\varepsilon_0$ und $\kappa$ für die linear fortgesetzten Schnittgrößen $N + \Delta x\,N'$, $M + \Delta x\,V$ mit
   Newton am Querschnitt bestimmt (`querschnitt_loesen`; Rückfall auf die Anfangssteifigkeit, wenn die Tangente
   singulär ist, z. B. gerissener Beton bei $\varepsilon = 0$). Die Dehnungen aus dem Verschiebungsansatz des Elements
   wären im gerissenen Zustand zu ungenau (siehe „Normalkraft bei stark gerissenem Querschnitt“); die Iteration
   wird für die gemischte Formulierung mit $\bar N$ ohnehin gebraucht.
3. **Was dabei herauskommt.** In der Druckzone wächst $\tau$ bis zur Nulllinie, in der gerissenen Zugzone ändert
   sich $F$ nur über die Stahlkraft, $\tau$ ist dort bis zur Bewehrung konstant $\approx V/(b\,z)$ (Mörsch), unter der
   Bewehrung null. Nulllinie und Risstiefe dürfen sich entlang $x$ ändern, das steckt im Differenzenquotienten.
   Probe: `scripts/apptest/nachrechnung/schub_gerissen.ts` (Beton ohne Zug, Rechteck 30/60, 10 cm²: Nulllinie wie
   Zustand II, $\tau = V/(b\,z)$ auf 4 Stellen genau).
4. **Hauptspannungen und Risse.** In ungerissenen Schichten wie bisher, Rissstrich senkrecht zu $\sigma_1$, wo
   $\sigma_1 \ge f_{ctm}$ (**Schubriss** bzw. Rissneigung im Steg). In Schichten, die schon durch Biegung gerissen sind
   ($\varepsilon$ über der Rissdehnung), gilt das Kriterium nicht mehr: dort wird der **Biegeriss** angezeigt (senkrecht
   zur Stabachse, aus der Schichtrechnung). Mit $\sigma_x \approx 0$ wäre $\sigma_1 = |\tau|$ unter 45°; das ist die
   Neigung der Druckstreben nach Mörsch und wird so beschriftet, nicht als zweiter Riss.
5. **Grenzen.** $\tau$ wirkt nicht auf das Materialgesetz zurück (kein zweiachsiger Beton, keine Bügel, keine
   Druckstrebe). Die Rissrichtung ist eine Anzeige. Wechselwirkung erst mit S3; D-Bereiche wie unten.
6. **Ein Weg über die Fasern (umgesetzt am 10. Dezember 2026).** Auch die Element-Steifigkeit
   (`querschnitt_steifigkeit`: Tangente aus `integriere`, heute im spannungslosen Zustand), die Temperatur-Schnittgrößen
   $N_T$, $M_T$ (Spannungen bei $\varepsilon_0 = \kappa = 0$) und die Schichtspannungen (`schichtspannungen` über
   `querschnitt_loesen`) laufen über `integriere` und `TSchichtMaterial`. Die alten Funktionen `fasern`/`steifigkeit`
   sind entfallen. Für Stufe 4 fehlt nur noch, dass die Steifigkeit mit dem Zustand der Integrationspunkte
   (`q` statt spannungslos) aufgerufen wird.

## S2: Schubfeder je Querschnitt (mittel)

Timoshenko-Kinematik ($\gamma = w' - \varphi$) mit einer eigenen $V$-$\gamma$-Beziehung je Integrationspunkt
(ungerissen $GA_s$, nach Schubrissbildung abgemindert, z. B. aus einem Fachwerkmodell mit Bügeln), unabhängig von
$N$-$M$. Damit gibt es Schubverformungen und einen Querkraft-Grenzzustand, aber keine echte Wechselwirkung und keine
Rissrichtung aus der Rechnung.

## S3: Gekoppeltes Schichtenmodell mit zweiachsigem Beton (aufwendig)

Jede Schicht bekommt $(\varepsilon_x, \gamma_{xz})$ aus der Kinematik. $\varepsilon_z$ wird je Schicht so bestimmt, dass
die Querrichtung im Gleichgewicht ist ($\sigma_{z,c} + \rho_w\,\sigma_{sw} = 0$ mit Bügeln). Beton als verschmiertes
Rissmodell mit drehenden Rissen, z. B. nach der Modified Compression Field Theory (Vecchio & Collins 1986). Der
Risswinkel $\theta$ kommt aus der Rechnung, die Risse werden schräg, und Biegung und Querkraft wirken
aufeinander. Vorbilder: Response-2000 (Bentz, Querschnittsebene) und Timoshenko-Schichtenelemente mit zweiachsigen
Schichten (z. B. Mohr, Bairán & Marí 2010; Übersicht bei Ceresa, Petrini & Pinho 2007). Der Schubverlauf über die
Höhe wird angenommen (parabolisch) oder wie in S1 aus dem Gleichgewicht bestimmt.

Grenzen aller Stabmodelle: Im Bereich etwa $h$ vor Auflagern und Einzellasten (D-Bereich) gilt Ebenbleiben nicht.
Die direkte Druckstrebe ins Auflager (Sprengwerkwirkung) fehlt, die Querkrafttragfähigkeit dort wird unterschätzt.
Die Risse sehen richtig aus, die Last am Auflager ist auf der sicheren Seite. Für D-Bereiche bleibt die Scheibe bzw.
das Stabwerkmodell.

## Was daraus jetzt für die Architektur folgt

- Die **Querschnittsschnittstelle** wird gleich allgemein angelegt: Verzerrungen $(\varepsilon_0, \kappa, \gamma)$ →
  Schnittgrößen $(N, M, V)$ mit $3\times3$-Tangente. Der Bernoulli-Stab benutzt nur die ersten beiden. S2 und S3
  tauschen nur den Querschnitt aus.
- Die **Materialschnittstelle** der Schicht bekommt einen Verzerrungsvektor statt einer Zahl. Einachsig ist der
  Sonderfall mit einem Eintrag.
- **Bügel** als weitere Art im Bewehrungssatz ($a_{sw}$ [cm²/m], Material) und genauso als Bereich mit $x_a$, $x_e$ auf
  Stäbe gelegt: im Auflagerbereich dichter als im Feld. In Stufe 1 schon eingebbar, wirksam erst ab S2.
- Das Element wird so geschrieben, dass $w$ und $\varphi$ später getrennt angesetzt werden können (Timoshenko).
  Bernoulli ist dann der Grenzfall. Dabei muss die Ansatzwahl Schublocking vermeiden. Der Timoshenko-Stab von
  d2beam hat dafür schon die exakte Lösung.

# Zusammenspiel mit dem Bestehenden

| Funktion | Stufe 2 (linear) |
|---|---|
| Kombinationen, Umhüllende, Extremwerte | wie beim Timoshenko-Stab über die Schnittgrößen |
| Th. II. O., $\alpha_{cr}$ | Stufe 3, zwei Arten (siehe oben), $\mathbf K_\sigma$ immer getrennt; Art A umgesetzt (3a) |
| Eigenwerte, Dynamik, Zeitverlauf linear | umgesetzt (3b): konsistente Masse aus der Bruttofläche über alle Freiheitsgrade (`mass1.f90` hatte konzentrierte Massen) |
| Bauphasen (Stäbe ein-/ausbauen) | sollte über die allgemeinen Element-Methoden laufen; prüfen |
| Kriechen nach Stufe 6b | **nicht** für Schichtenstäbe → Fehlermeldung; später schichtweise neu |
| Federgelenke, Knotenfedern, Laststeigerung | über den gemeinsamen Baustein bzw. unverändert; nichtlineares Material mit Laststeigerung umgesetzt (4b) |
| Elementteilung | Bewehrungszuordnungen werden verteilt |

# Im Hinterkopf: nichtlineare Rechnung (Stufe 4)

Damit Modell 3 später nur ergänzt werden muss:

- Zustandsobjekte je Integrationspunkt × Schicht/Lage sind schon da (Stufe 2).
- Die Segmentgrenzen an Bewehrungswechseln sind nichtlinear erst recht nötig (Riss und Fließen beginnen dort).
- Die Simpson-Zwischenschichten bleiben; mehr Schichten geben eine genauere Risstiefe.
- Entscheidungen, die dann anstehen (schon notiert, siehe Chat vom 9. Dezember 2026):
  1. Gedächtnis: Stahl elastisch-plastisch, gerissener Beton entlastet über die Sekante, Druck nach $\varepsilon_{c1}$
     elastisch zurück (in Fortran ohne Gedächtnis),
  2. Tension Stiffening nur einmal (in Fortran Entfestigung im Beton **und** Zuschlag am Stahl),
  3. echte Tangente mit Wegsteuerung statt $E_t \approx 0$,
  4. Rechenwerte (Mittelwerte, Bemessungswerte nach EC 2 5.7/5.8.6).
- Ausgabe dann zusätzlich: Risstiefe, Fließen der Lagen, Zustände in der Grafik, $M$-$\kappa$ an einer Stelle.

# Stufenplan

1. **Eingabe:** Schichtenquerschnitt (mit Betonwerten), Bewehrungssätze (mit Stahlwerten), Zuordnung auf Stäbe,
   Sichtbarkeit nur mit Schichtenstab,
   Darstellung im System, Dateiformat (neue Version, alte Dateien unverändert lesbar), Übersetzungen.
2. **Element linear, Th. I. O.:** Schichtenstab 1 bis 4, Segmente, gemeinsamer Baustein für Gelenke und
   starre Enden, Lasten wie oben, Ausgabe, PDF.
   - **Umgesetzt (10. Dezember 2026):** `CSchichtStab` (`src/pages/schichtenstab.ts`) erbt von
     `CTimoshenko_beam` und ersetzt nur Steifigkeit, Lastvektoren und den Verformungsverlauf. Gelenke, Federgelenke,
     starre Enden, Kombinationen, Umhüllende, Extremwerte und PDF laufen damit über den Timoshenko-Stab; $N$, $V$, $M$
     im Stab aus dem Gleichgewicht. Ansätze, Fasern (Beton mit Simpson je Schicht, Stahl mit $(E_s - E_c) A_s$),
     Bezugsachse und Integrationspunkte in `schicht_rechnen.ts`. Die inneren Freiheitsgrade sind seit dem
     11. Dezember 2026 eigene Gleichungen im Gesamtsystem (`incr_neq` hinter den Gelenkfreiheitsgraden, ohne
     Transformation, Hook `anzahl_innere_fg` im Timoshenko-Stab); vorher waren sie statisch kondensiert. **Statt Segmenten im Element** wird der Stab an den Grenzen der
     Bewehrungszuordnungen in Teilelemente geteilt (wie bei Teilstreckenlasten); je Teilelement ist die Bewehrung
     konstant. Die Bezugsachse (leerer offset) ist der ideelle Schwerpunkt aus Beton und durchgehender Bewehrung,
     gerade vom Stabanfang zum Stabende. Lasten: Streckenlasten aller Arten konsistent, Temperatur über
     $\int \mathbf B^T [N_T, M_T]$ mit $\alpha_T$ je Faser, Einzellasten, Knotenverformungen, Eigengewicht aus der
     Bruttofläche (Lastfall 1). Abgewiesen mit Meldung: Th. II. O., Nichtlinearität/Bauphasen/Kriechen, Dynamik,
     Bettung, Vorspannung, Spannschloss. Beim Schichtenstab 1 ist $w$ im Stab kubisch: ohne Teilung zeigt z. B. ein
     beidseitig eingespannter Träger in Feldmitte $w = 0$ (die Schnittgrößen stimmen). Tests: App-Test t35a–h.
   - **Spannungen (10. Dezember 2026):** $[\varepsilon_0, \kappa]$ aus der Querschnittsiteration
     (linear gleich $\mathbf D^{-1} [N + N_T, M + M_T]$), $\sigma = E(\varepsilon_0 + z\kappa - \alpha_T T(z))$ für Beton (Ober-/Unterkante) und je Lage für den Stahl
     (`schichtspannungen` in `schicht_rechnen.ts`), Temperatur des Lastfalls bzw. der Kombination aus den Elementlasten.
     $\alpha_T$ im Schichtenquerschnitt (Beton, Voreinstellung $10 \cdot 10^{-6}$/K) und im Bewehrungssatz (Stahl,
     $12 \cdot 10^{-6}$/K); mit verschiedenen Werten erzeugt auch eine gleichmäßige Temperatur Eigenspannungen
     zwischen Beton und Stahl (Test t35o). Spannungslinien und Umhüllende zeigen die Betonspannungen, der Schnitt mit
     Maus oder Finger zusätzlich die Bezugsachse und $\sigma_s$ je Lage (gleicher Maßstab). Die Systemlinie ist die
     Bezugsachse (`zso` für den Umriss). Voute und „Querschnitt umgekehrt“: t35i–l gegen
     $\int P(L-x)^2/EI_s\,dx$, Spannungen t35m.
     Im Spannungsschnitt ist der Querschnittsumriss an der Stelle in die Zeichenebene geklappt (mit Schichtgrenzen;
     Stahlpfeile höchstens 90 Pixel). Tabelle „Schichtspannungen“ je Teilelement in der Ausgabe und im PDF (Beton an
     den Schichtgrenzen, Stahl je Lage) an Anfang, Mitte, Ende und an der Stelle des betragsgrößten Moments, je
     Lastfall und Kombination (`ausgabe_schicht.ts`).
3. **Th. II. O. und Dynamik:** $\mathbf K_\sigma$ getrennt, Art A (linearisiert, $\alpha_{cr}$) und Art B (von Kármán), Knicklasten, Masse, Eigenformen, Zeitverlauf linear.
   - **Umgesetzt (11. Dezember 2026): Stufe 3a, Art A.** Geometrische Matrix $\mathbf G = \int w_a' w_b'\,dx$ über
     alle Ansatzfunktionen, auch die inneren (Gauss mit 8 Punkten, exakt). Die Steifigkeit ist $\mathbf K_0 + N\mathbf G$ mit
     der konstanten Druckkraft $N = (N_a + N_e)/2 \le 0$ des Teilelements (Zug versteift nicht, wie beim
     Timoshenko-Stab), $\mathbf K_\sigma = -N\mathbf G$ über alle Freiheitsgrade, das Knickeigenwertproblem bleibt linear.
     Weil die inneren Freiheitsgrade im System stehen, wirken sie auch beim Knicken voll mit: Euler 2 mit einem
     Element Schichtenstab 4 $1{,}000\,002\,P_{cr}$, Schichtenstab 2/3 $1{,}0006\,P_{cr}$. Schichtenstab 1 hat keine inneren
     $w$-Funktionen und ist gleich dem schubstarren Timoshenko-Stab (eine statische Kondensation nur über $\mathbf K_0$
     hätte für alle Ansätze dasselbe ergeben: die inneren $w$-Funktionen sind zu den Hermite-Funktionen
     „$\kappa$-orthogonal“, Euler 2 mit einem Element $12\,EI/L^2$ statt $\pi^2 EI/L^2$). Ersatzlasten aus Schiefstellung und
     Stabvorverformung $N\mathbf G\,\mathbf d_0$ auch auf die inneren Gleichungen (die Parabel liegt im Raum der
     Hermite-Funktionen), vorgegebene Knotenverformungen mit $\mathbf K_{ib}\,\mathbf d_0$. Im Stab:
     $M(x) = M_I(x) - N_a\,(w_G(x) - w_G(0)) + \int_0^x p_x(s)\,(w_G(x) - w_G(s))\,ds$ mit dem Verlauf $w$ aus den Ansätzen
     (mit den inneren Freiheitsgraden) plus Schiefstellung (Hermite) und Stabvorverformung; $N_b$, $V_b$ mit $w_G'$.
     P-Δ: $\mathbf G$ nur aus der Sehnendrehung. Temperatur in Spannungen und Tabellen bei Th. II. O. mit dem Faktor der
     Kombination. Tests: App-Test t38a–f (Euler 1 und 2, Kragstütze mit $H$, Gleichlast, Vorverformung, Schiefstellung
     aus der Eigenform, jeweils gegen die geschlossene Lösung, dazu Timoshenko-Zwillinge), t35p (Momentengelenk vor den
     inneren Freiheitsgraden), t35h prüft nur noch die Bettung. Noch abgewiesen: Art B (mit Stufe 4).
   - **Umgesetzt (11. Dezember 2026): Stufe 3b, Dynamik.** Konsistente Massenmatrix
     $\mathbf M = \int \rho A\,(N_a N_b)\,dx$ über alle Ansatzfunktionen ($u$ mit $u$, $w$ mit $w$), $\rho A$ aus der
     Bruttofläche an der Stelle $x$ (Gauss mit 8 Punkten, auch für veränderliche Querschnitte), Wichte/10 wie beim
     Timoshenko-Stab. Mit Drehträgheit zusätzlich $\rho I\,w_a' w_b'$ und die Kopplung $-\rho S\,(N_a^u w_b' + w_a' N_b^u)$,
     $S$ und $I$ der Bruttofläche um die Bezugsachse (`brutto_momente`): bei einer Bezugsachse außerhalb des
     Schwerpunkts bewegt sich die Schwerachse in Längsrichtung mit. Die Masse geht wie die Steifigkeit mit
     `auf_element` ins System, die inneren Freiheitsgrade sind eigene Gleichungen mit Masse. Abweichung von s3d:
     `mass1.f90` hat die Massen konzentriert (diagonal); bei hierarchischen Ansätzen gibt es keine inneren Knoten, auf
     die man sie verteilen könnte, darum konsistent. Zeitverlauf: Stabendkräfte und Verlauf im Stab wie beim
     Timoshenko-Stab (dynamischer Anteil linear zwischen den Stabenden). Tests: App-Test t39a–e (Einfeldträger ein
     Element Schichtenstab 4: $f_1$ exakt, $f_2$ +0,4 %, Längsschwingung; Kragarm Schichtenstab 3; Timoshenko-Zwilling;
     Rayleigh-Balken mit Drehträgheit; Bezug und Lager an der Oberkante; Zeitverlauf Sprunglast auf Kopfmasse).
     Einflussvektoren (11. Dezember 2026, für alle Stabtypen): Bodenbewegung mit $\mathbf M\mathbf r =
     \mathbf M_{ff}\mathbf r_f + \mathbf M_{fs}\mathbf 1$ (`einfluss_Mr`, Element-Methode `addiere_masse_starrkoerper`), vorher fehlte die
     Kopplung zu den gehaltenen Freiheitsgraden und ein Schichtenstab über ein ganzes Feld wurde nicht angeregt
     ($\Gamma_z = 0$). Prozente jetzt auf die Gesamtmasse bezogen, dazu die mit allen Eigenformen erreichbare Masse
     $\mathbf b^T\mathbf M_{ff}^{-1}\mathbf b$. t39a: effektive Masse der 1. Eigenform genau $8/\pi^2\,mL$, t39f: Bodenbeschleunigung
     als Sprung am Kragarm, $\max|w| = 2\cdot 1{,}566\,a/\omega_1^2$ exakt.

4. **Modell 3 nichtlinear** mit den Entscheidungen oben.
   - **Begonnen am 10. Dezember 2026: Kennlinien und Zustand II als Nachlauf.** `schicht_material.ts`:
     Beton nach EC 2 3.1.5 auf Druck ($f_{cm}$, $\varepsilon_{c1}$, $k = 1{,}05\,E_{cm}\varepsilon_{c1}/f_{cm}$, über
     $\varepsilon_{cu1}$ $\sigma = 0$ und „versagt“), auf Zug linear bis $f_{ctm}$, danach $\sigma = 0$ (Zugversteifung
     über das Zuggurtmodell V1 am Stahl, siehe unten; Entscheidung 2 damit gefallen). Seit V3.7.31: hat keine Lage
     des Teilelements ein Ø (kein Zuggurt), abfallender Ast
     $\sigma = a/\varepsilon^2 + b\,\varepsilon + c$ mit $\sigma(\varepsilon_{cr}) = f_{ctm}$,
     $\sigma(\varepsilon_e) = 0$ und $\mathrm d\sigma/\mathrm d\varepsilon(\varepsilon_{cr}) = -E_{cm}$, also
     $a = \dfrac{f_{ctm} + E_{cm}(\varepsilon_{cr} - \varepsilon_e)}{3/\varepsilon_{cr}^2 - 1/\varepsilon_e^2 - 2\varepsilon_e/\varepsilon_{cr}^3}$,
     $b = -E_{cm} + 2a/\varepsilon_{cr}^3$, $c = f_{ctm} - a/\varepsilon_{cr}^2 - b\,\varepsilon_{cr}$;
     $\varepsilon_e$ im Schichtquerschnitt (Voreinstellung 1 ‰), Entlastung über die Sekante zum Ursprung. Betonstahl
     bilinear mit Verfestigung bis $f_t = k f_{yk}$ bei $\varepsilon_{uk}$ (wie `DIN_Stahl_7_01`). Vorläufig zu
     Entscheidung 4: Beton mit Mittelwerten, Stahl mit charakteristischen Werten der Sorte. Ohne Betonklasse: Beton
     ohne Zug, auf Druck linear; ohne Stahlsorte: Stahl linear. Noch ohne Gedächtnis (Entscheidung 1).
     `integriere` teilt die Teilschichten an den Knicken der Kennlinie (Rissdehnung, 0, $\varepsilon_{cu1}$), damit
     $F(x,z)$ stetig bleibt, wenn Risskante und Nulllinie wandern. `querschnitt_loesen`: Newton mit
     Schrittweitenhalbierung, Rückfall auf die Anfangssteifigkeit, zweiter Versuch vom gerissenen Zustand aus (über dem
     Rissmoment springt die $M$-$\kappa$-Linie); `konvergiert` = false, wenn kein Gleichgewicht (Tragfähigkeit).
     Anzeige: Bedienfeld „Zustand II (gerissen)“ für Spannungslinien, Spannungsschnitt (Verlauf über die Höhe,
     Nulllinie, Risskante, Fließen, Hinweis ohne Gleichgewicht) und Hauptspannungen (Biegeriss senkrecht zur
     Stabachse in gerissenen Schichten). **Die Schnittgrößen kommen noch aus der linearen Rechnung**, Tabellen in
     Ausgabe und PDF bleiben linear. Proben: `scripts/apptest/nachrechnung/querschnitt_nl.ts` (Kennlinien,
     Gleichgewicht mit 20 000 Streifen nachgerechnet, ∫ τ b dz = V gerissen und fließend), App-Test t37a (Querschnitt
     in `pruefen.py` unabhängig gelöst).
   - **Umgesetzt (11. Dezember 2026): Stufe 4b, Systemrechnung nichtlinear mit Laststeigerung.** Mit
     „nichtlineares Material“ (matprop) und Th. I. O. rechnet der Schichtenstab in `nonlinear()` (voll, steigern,
     Wegsteuerung). **Weggrößenformulierung (a) wie s3d:** je Integrationspunkt
     $[\varepsilon_0, \kappa] = [\mathbf B_e, \mathbf B_\kappa]\,\mathbf d$ aus allen Freiheitsgraden (mit den inneren),
     $N$, $M$ und die Querschnittstangente $\partial(N,M)/\partial(\varepsilon_0,\kappa)$ aus den Fasern
     (`querschnitt_antwort`), $\mathbf F_{int} = \int \mathbf B^T [N, M]\,dx$ und $\mathbf K_T = \int \mathbf B^T
     \mathbf D_T \mathbf B\,dx$ (Hook `kraft_aus_verformung` im Timoshenko-Stab). Temperatur steckt als mechanische
     Dehnung in den Spannungen; ihr Lastvektor wird in $\mathbf F$ wieder addiert, damit $\mathbf R - \mathbf R_{innen}$
     und die Stabendkräfte stimmen. **Rissgedächtnis** (Entscheidung 1, zunächst nur für Risse): je Integrationspunkt
     die gerissene Zone von jedem Rand aus (die Vereinigung ist exakt, weil $\varepsilon$ linear in $z$ ist); dort
     trägt der Beton keinen Zug mehr und der Stahl rechnet mit dem Zuggurt. Während der Iterationen wächst ein
     Versuchsgedächtnis, `bestaetigen_schritt` übernimmt es nach einem konvergierten Schritt, `schritt_verwerfen`
     (neu in `CElement`, aus `laststeigerung` beim Halbieren) wirft es weg. Ohne Gedächtnis sprang der Newton am
     Rissmoment zwischen gerissen und ungerissen hin und her. **Tangente an der wandernden Risskante:** Der Sprung
     $f_{ctm} \to 0$ an der Risskante gibt einen negativen Anteil $-f_{ctm} b(z_r)/|\kappa|\,[1, z_r, z_r^2]$; er kommt nur
     dazu, solange die Querschnittstangente damit positiv definit bleibt (sonst findet der Newton den Sprung auf den
     ansteigenden Ast nicht). Damit konvergiert z. B. t40b mit 10 statt 30 Iterationen. Schichtenstäbe mit
     nichtlinearem Material rechnen **mindestens 50 Iterationen** je Schritt (Hinweis in der Ausgabe). Zustände der
     Querschnitte (Riss, Stahl fließt, Beton versagt) in der Laststeigerungstabelle wie bei den Federn.
     Abgewiesen: Th. II. O. mit nichtlinearem Material (Art B kommt später), Bauphasen und Kriechen. Die Spannungen in
     der Grafik kommen weiterhin aus dem Querschnitt zu $N$, $M$ (Nachlauf, ohne Gedächtnis).
     **Genauigkeit:** Einfeldträger 6 m, $q$ = 30 kN/m (t40d), $w$ Mitte gegen $\int \kappa(M)\,\bar m\,dx$ = 11,716 mm:
     Schichtenstab 4 mit 2/6/12/24 Elementen 11,769/11,828/11,782/11,773, Schichtenstab 1 mit 12/24/48 Elementen
     11,788/11,809/11,776, also etwa $O(h)$ und bis 1 % zu steif oder zu weich: $\kappa$ springt an der Risskante
     mitten im Element, und das $N = 0$ wird nur im Mittel erfüllt (siehe „Normalkraft bei stark gerissenem
     Querschnitt“). Nächster Schritt dazu: gemischte Formulierung (b) mit $\bar N$ (Entscheidung 8) zum Vergleich (umgesetzt, siehe unten).
     Tests: App-Test t40a (Beton ohne Zug: $\kappa_{II}$ geschlossen), t40b (C30/37, $\kappa$ aus dem Querschnitt),
     t40c (Laststeigerung bis zur Traglast, $\lambda_u = M_{max}$ der $M$-$\kappa$-Linie), t40d (Einfeldträger, ±1,2 %),
     t40e (Zuggurt, 4 Ø 20), t40f (Temperatur am statisch bestimmten Kragarm spannungsfrei, Stahl mit $\alpha_T$ des
     Betons). Offen: Gedächtnis für Druckversagen und Stahlplastizität, gemischte Formulierung, Art B.
   - **Umgesetzt (11. Dezember 2026): gemischte Formulierung (b), jetzt Voreinstellung.** Die Normalkraft ist ein
     eigenes Feld $N(x) = \sum_i n_i P_i(x)$ vom Grad $p$ (Legendre-Polynome, so viele wie $u'$ Freiheiten hat, höchstens
     so viele wie Integrationspunkte). In jedem Integrationspunkt folgt $\varepsilon_0$ aus $N_{QS}(\varepsilon_0, \kappa) = N$,
     $\kappa = -w''$ aus den Ansätzen. Verträglichkeit schwach: $\int P_i\,(u' - \varepsilon_0)\,dx = 0$. Gleichgewicht
     $\mathbf F = \int (\mathbf B_u N + \mathbf B_\kappa M)\,dx$. **Abweichend vom Vorschlag oben bleiben die inneren
     $u$-Freiheitsgrade:** ihre Gleichungen erzwingen zusammen mit den Lasten den Verlauf von $N$ (ohne Längslast konstant,
     mit $p_x$ der passende Polynomverlauf), und der Lastfaktor der Laststeigerung wirkt darüber von selbst; $N$ braucht
     keinen eigenen Lastanteil. Die $n_i$ werden im Element bestimmt (Newton über $n_i$ und die $\varepsilon_0$ der
     Integrationspunkte zugleich, bei Hin und Her an einem Knick mit halbem Schritt; wenn das nicht reicht, vom Start aus
     robust: $\varepsilon_0$ je Integrationspunkt mit Einschluss, Newton über $n_i$ mit Schrittweitenhalbierung, dann
     nachschärfen) und herauskondensiert: mit der Querschnittstangente $[k_{11}, k_{12}; k_{12}, k_{22}]$ ist
     $\mathbf H = \int \mathbf P\mathbf P^T/k_{11}\,dx$, $\mathbf G = \int \mathbf P\,(\mathbf B_u + k_{12}/k_{11}\,\mathbf B_\kappa)^T dx$
     und $\mathbf K = \mathbf G^T\mathbf H^{-1}\mathbf G + \int \mathbf B_\kappa (k_{22} - k_{12}^2/k_{11}) \mathbf B_\kappa^T dx$
     (konsistent, mit Differenzen nachgeprüft). Bei linearem Material ist $N = EA\,u' - ES\,\kappa$ ein Polynom vom
     Grad $p$, dann ist (b) gleich (a).
     **Sprung beim Reißen:** Springt der Stahl auf den Zuggurt, wenn der Beton an der Lage reißt, springt auch $N$ bei
     festem $\kappa$; dann gibt es zu manchem $N$ kein $\varepsilon_0$. Der Einschluss endet am Sprung; dort wird der Riss auf
     der gerissenen Seite gemerkt (Versuchsgedächtnis), danach ist $N$ stetig. Im Weggrößenelement gibt es dieses Problem
     nicht, weil $\varepsilon_0$ vorgegeben ist.
     **Ergebnis:** Normalkraft in den Integrationspunkten (Einfeldträger 6 m, $q$ = 30 kN/m, Endzustand): (a) mit
     Schichtenstab 4 und 2 Elementen $N = 0 \pm 20$ kN (die Stahlzugkraft ist rund 270 kN), mit $N$ = −300 kN
     −318 … −282 kN, mit 6 Elementen −305 … −295 kN, Schichtenstab 1 mit 12 Elementen bis +15 kN im Element mit der
     Risskante; (b) überall genau $N$. Die Durchbiegung ändert sich dagegen kaum: $N = 0$: (a) 11,77/11,83/11,79 mm,
     (b) 11,78/11,84/11,79 mm (Soll 11,716); $N$ = −300 kN: (a) 6,25/6,43 mm, (b) 6,27/6,48 mm (Soll 6,384). Der
     Fehler in $w$ kommt also vom Sprung von $\kappa$ an der Risskante innerhalb der Elemente, nicht von $N$. Was (b)
     verbessert, ist der Zustand im Querschnitt (Risstiefe, Stahlspannung) in den Integrationspunkten. Konvergenz: an
     der gerade gemerkten Risskante hat die Kennlinie einen Knick (Weiterreißen mit, Schließen ohne den Anteil der
     Risskante), der Newton läuft dort in beiden Formulierungen nur linear; mit der strengen Toleranz der App-Tests
     ($10^{-12}$) braucht (b) bis 45 Iterationen (a: bis 27), mit den Voreinstellungen deutlich weniger. Rechenzeit (b)
     etwa 1,2- bis 2-mal (a). Beim Erstriss mit Druckkraft (Schichtenstab 1, 12 Elemente, $N$ = −300 kN) blieben beide
     Formulierungen bei $\lambda \approx 0{,}6$ hängen (behoben, siehe nächsten Punkt).
     Umschalten für Vergleiche: `schicht_optionen.formulierung` ('gemischt' | 'weg'), im App-Test über das Modell-Feld
     `apptest.schicht_formulierung`. Tests: t40a–f mit (b), t41a/b (a) und (b) mit $N$ = −300 kN und $N = 0$.
   - **Untersucht (11. Dezember 2026): Erstriss mit Druckkraft, Laststeuerung und Wegsteuerung.**
     *Die Querschnittskennlinie fällt nach dem Reißen.* Rechteck 30/60, C30/37, 10 cm² B500B, Rissgedächtnis,
     $\varepsilon_0$ jeweils zu festem $N$: Mit $N = 0$ steigt $M$ bis rund 57 kNm ($\kappa \approx 0{,}3$ ‰), fällt beim
     Reißen auf 35 kNm ($\kappa \approx 0{,}57$ ‰) und erreicht 57 kNm erst wieder bei $\kappa \approx 1{,}3$ ‰. Mit
     $N$ = −300 kN liegt die Spitze bei 86,0 kNm ($\kappa$ = 0,465 ‰). Danach fällt $M$ auf 84,2 kNm, springt auf
     85,25 kNm (der Stahl kommt auf den Zuggurt) und ist bis $\kappa \approx 0{,}68$ ‰ fast waagerecht.
     *Wegsteuerung hilft hier nicht.* Fällt $M$ in einem kleinen Bereich (Integrationspunkte an der Feldmitte), entlastet
     sich der Rest des Trägers elastisch. Die Durchbiegung in Feldmitte geht dann mit $\lambda$ zurück
     (Snap-back), und die Wegsteuerung mit $w$ in Feldmitte kann nicht folgen.
     - Wegsteuerung mit $w$ Mitte als Kontrollverschiebung bleibt in beiden Fällen am Erstriss stehen ($N = 0$:
       $\lambda \approx 0{,}42$, $N$ = −300 kN: $\lambda \approx 0{,}65$).
     - Physikalisch springt der Träger hier dynamisch in den gerissenen Zustand. Die Laststeuerung springt mit und findet
       den Gleichgewichtszustand danach; das ist für die Bemessung das Richtige.
     - Der Ast dazwischen ließe sich nur mit einem Bogenlängenverfahren oder einer örtlichen Kontrollgröße (Krümmung im
       Riss) verfolgen. Das ist nicht umgesetzt.

     *Ursache des Hängens unter Laststeuerung.* Es lag nicht an der Kennlinie, sondern am Rissgedächtnis während der
     Iteration. Bisher blieb jeder Riss gemerkt, den irgendeine Iteration des Schritts erzeugt hatte, auch in
     Zwischenständen, die zu weit gingen. Die Antwort des Elements hing dadurch vom Iterationsweg ab: zu viele Risse oder
     ein Hin und Her. Umgebaut:
     - Jede Auswertung eines Elements beginnt beim bestätigten Stand des letzten Schritts (`iteration_beginnen`, in (b)
       auch die Startwerte $n_i$, $\varepsilon_0$). Die Antwort hängt damit nur von der aktuellen Verformung ab.
       Ausnahme sind Risse am Sprung von $N$ in (b): Gibt es zu $N$ kein ungerissenes $\varepsilon_0$, bleibt der Riss bis zum
       Schrittende gemerkt. Sonst springt der Integrationspunkt von Iteration zu Iteration zwischen gerissen und
       ungerissen.
     - Die Tangente: Der Anteil der wandernden Risskante entfällt nicht mehr ganz, sobald die Querschnittstangente nicht
       mehr positiv definit ist. Stattdessen wird $k_{22} - k_{12}^2/k_{11}$ auf 5 % des Werts ohne diesen Anteil
       begrenzt. Auf dem fast waagerechten Stück liegt der Konvergenzfaktor $1 - k_{wahr}/k$ sonst nahe 1.
     - Ergebnis:
       - Schichtenstab 1 mit 12 Elementen und $N$ = −300 kN (mit $q$ gesteigert) läuft in beiden Formulierungen durch:
         $w$ = 6,41 mm (Soll 6,384, +0,4 %). Ebenso mit $N$ fest vorab (Kombination 1) und $q$ gesteigert vom Ende
         von K1 aus.
       - Die übrigen Ergebnisse von t40/t41 ändern sich nicht in den geprüften Stellen.
       - t40d mit 12 Elementen rechnet 0,3 s statt 3,1 s.
       - Mit dem alten Gedächtnis (`schicht_optionen.gedaechtnis = 'wachsend'`, Modell-Feld
         `apptest.schicht_gedaechtnis`) kommt zu $N$ fest vorab $w$ = 6,49 mm heraus (mehr Risse).
     - Tests: t41a/b um $N$ = −300 kN mit Schichtenstab 1 und 12 Elementen ergänzt, t42a ($N$ fest, $q$ gesteigert),
       t42b (dasselbe mit dem alten Gedächtnis).
   - **Umgesetzt (11. Dezember 2026): Stufe 4c, Th. II. O. mit nichtlinearem Material (Art B, von Kármán).** Bei
     nichtlinearem Material und Th. II. O. gilt immer Art B; bei linearem Material bleibt Art A.
     - Dehnung der Bezugsachse $\varepsilon_0 = u' + w_0'\,w' + \tfrac12 w'^2$ in den festen lokalen Achsen (kleine
       Drehungen, die Sehnendrehung steckt in $w'$). $w_0$ ist die Vorverformung aus Schiefstellung und
       Stabvorverformung: Endwerte wie bei Art A, die Parabel liegt im Raum der Hermite-Funktionen. Sie steckt in der
       Dehnung, deshalb gibt es keine Ersatzlast $N\,\mathbf G\,\mathbf d_0$. Bei P-Δ steht für $w'$ und $w_0'$ nur die
       Sehnendrehung.
     - Weggrößenelement (a): $\mathbf B_u$ wird zu $\mathbf B_u + (w' + w_0')\,\mathbf B_w$, die Tangente bekommt
       $\int N\,\mathbf B_w\mathbf B_w^T dx$, alles in den Integrationspunkten des Materials.
     - Gemischte Formulierung (b): in der Verträglichkeit $\int P_i\,(u' + w_0' w' + \tfrac12 w'^2 - \varepsilon_0)\,dx = 0$.
       Die geometrischen Anteile werden genau integriert (Gauß mit 8 Punkten, $N(x)$ ist ein Polynom):
       $\mathbf G$ += $\int \mathbf P\,(w' + w_0')\,\mathbf B_w^T dx$, $\mathbf F$ += $\int N\,(w' + w_0')\,\mathbf B_w\,dx$,
       $\mathbf K$ += $\int N\,\mathbf B_w\mathbf B_w^T dx$. Weil $\tfrac12 w'^2$ dabei schwach auf den Grad $p$ von $N$
       projiziert wird, ist (b) frei von Membranlocking; das ist genau die Abhilfe, die oben vorgeschlagen ist.
     - Zug wirkt mit (anders als bei Art A, wo die Normalkraft für $\mathbf G$ auf Druck begrenzt ist). Die
       Schnittgrößen der Ausgabe ($M(x)$ aus dem Gleichgewicht am verformten Stab) rechnen deshalb auch mit Zug.
     - Globaler Newton: Wird das Residuum größer, wird der Schritt halbiert, bis 1/8 (nur bei Schichtenstäben mit
       nichtlinearem Material, nicht bei Wegsteuerung). Ohne das lief der längs unverschiebliche Träger (t43c) in (b)
       ab λ ≈ 0,66 im Kreis. Grund war ein Integrationspunkt, der gerade reißt (Delle der $M$-$\kappa$-Linie) und von
       Iteration zu Iteration hin- und herspringt.
     - Geprüft gegen eine unabhängige Lösung der Balkengleichung mit $\kappa(M, N)$ des Querschnitts
       (`scripts/apptest/nachrechnung/t43_nachrechnung.py`, 120 Stellen):

       | Test | App | unabhängig |
       |---|---|---|
       | t43a Druckstab 10 m, $N$ = −1500 kN, $q$ = 10: $w$ Mitte | 8,16 mm | 8,156 mm |
       | t43b dasselbe mit Stabvorverformung L/300, ohne $q$ | 3,25 mm | 3,254 mm |
       | t43c Träger 6 m längs unverschieblich, $q$ = 30, Th. II. O.: $w$, $N$ | 5,44 mm, −375,8 kN | 5,443 mm, −377,3 kN |
       | t43d dasselbe nach Th. I. O. | 5,31 mm, −373,2 kN | 5,311 mm, −374,2 kN |
       | t43e wie a mit Schichtenstab 4, 2 Elemente | 8,16 mm | 8,156 mm |
       | t43f wie a mit dem Weggrößenelement | 8,16 mm | 8,156 mm |
       | t43g Traglast, $q$ und $N$ mit λ, Wegsteuerung: λ bei $w$ = 20/40/52/56 mm | 2,0755/2,855/3,009/3,0229 | 2,0753/2,8552/3,0089/3,0228 |

       Der längs unverschiebliche Träger bekommt Druck, keinen Zug: Beim Reißen dehnt sich die Bezugsachse (ideelle
       Schwerachse) stark, und das überwiegt die Verlängerung aus $\tfrac12 w'^2$. t43g geht über den Höchstwert
       λu ≈ 3,023 bei 56 mm hinaus und endet bei 61,3 mm mit Druckversagen in Feldmitte (siehe unten).
     - Nicht umgesetzt: Art B wählbar bei linearem Material. ($\alpha_{cr}$ am erreichten Zustand: umgesetzt, siehe unten.)
     - Gefunden, unabhängig von Art B: Rechnet eine Kombination in einem Schritt (voll, 1 Schritt) und reißt der
       Querschnitt dabei stark, wird die Steifigkeitsmatrix im Newton singulär bzw. der Newton konvergiert nicht.
       Behoben (siehe nächster Punkt).
   - **Untersucht (11. Dezember 2026): Ende von t43g bei rund 61 mm.** Ursache ist das Druckversagen des Betons in
     Feldmitte, kein Fehler im Verfahren. Die M-κ-Linie des Querschnitts bei $N$ = −3005 kN hat ihren Höchstwert
     M = 558,5 kNm bei κ = 0,0078 1/m (Randstauchung −3,0 ‰), fällt bis κ = 0,0090 1/m leicht ab und endet dort mit
     ε_cu1 = −3,5 ‰: dahinter ist σ = 0 (Kennlinie nach EC 2 3.1.5 mit Abbruch), und der Querschnitt kann die
     Normalkraft bei größerer Krümmung nicht mehr aufnehmen (M fällt sprunghaft, in der gemischten Formulierung gibt
     es dann zu N kein ε0 mehr). In Feldmitte ist M bei 61 mm schon am Höchstwert. Der erste Newton-Schritt zur
     nächsten Zielverschiebung schießt über κ_u hinaus, die Elemente finden kein ε0, die Iteration läuft davon.
     - Beim Schritt von 61,0 auf 61,06 mm lief die Iteration erst linear gegen die Lösung (Faktor 0,55) und dann wieder weg (Faktor 1,67):
       Ein Integrationspunkt in Feldmitte liegt auf dem fallenden Ast, die nach unten begrenzte Tangente
       ($k_{22} \ge$ 5 % des Werts ohne Risskante, für die Laststeuerung) ist dort positiv statt negativ. Unter
       Wegsteuerung gilt jetzt die Tangente ohne diese Begrenzung (`set_wahre_tangente`, wie bei den Federkennlinien
       die echte Steigung fallender Äste). Damit geht t43g bis 61,3 mm, die übrigen Ergebnisse bleiben gleich.
     - Bei 61,3 mm hat der Querschnitt in Feldmitte κ = 0,0088 1/m und am Rand −3,33 ‰, knapp vor ε_cu1. Weiter geht
       es nicht: Zu ε_cu1 fehlt ein kurzes Stück des fallenden Astes, danach endet die Kurve. Der Abbruch ist
       hier also das Versagen des Tragwerks.
     - Neue Meldung bei jedem Abbruch einer Laststeigerung mit Schichtenstäben nichtlinear: „Größte Betonstauchung
       im letzten Zustand: ε_c = … ‰ in Stab … (ε_cu1 = … ‰)“, damit sichtbar wird, ob der Beton am Ende ist.
     - Nicht übernommen aus s3d: einen Schritt ohne Konvergenz einfach annehmen und weitergehen. Am Erstriss ist das
       hier nicht mehr nötig (Rissgedächtnis je Iteration, Tangente mit Risskante, Halbieren, Line Search), und am
       Druckversagen gibt es keinen Gleichgewichtszustand, zu dem man weitergehen könnte. BFGS würde die Kosten je
       Iteration senken, ändert aber an beiden Stellen nichts.
   - **Umgesetzt (12. Dezember 2026): $\alpha_{cr}$ im erreichten Zustand bei Art B.** Vorher stand in der
     Eigenwertaufgabe die volle Tangente $\mathbf K_T$ der Rechnung, die bei Art B die Spannungssteifigkeit
     $\mathbf K_\sigma = \int N\,\mathbf b_w \mathbf b_w^T\,dx$ schon enthält, dazu noch einmal $-N\,\mathbf G$ mit der
     mittleren Normalkraft: herauskam genau $\alpha_{cr} - 1$ (in allen t43/t44, z. B. t43a 10,43 statt 11,43). Jetzt:
     $$\det\big(\mathbf K_T - \mathbf K_\sigma + \alpha\,\mathbf K_\sigma\big) = 0$$
     mit $\mathbf K_\sigma$ aus dem Normalkraftverlauf des Zustands (gemischt: Feld $N(x)$ in den 8 Gauß-Punkten der
     geometrischen Anteile, Weg: $N$ in den Integrationspunkten), in beiden Formulierungen als `KG` neben `KT`
     gemerkt. $\mathbf K_T - \mathbf K_\sigma$ enthält die Materialtangente (mit Rissen, Fließen, Entfestigung) und die
     Anfangsverschiebungsanteile $(w_0' + w')\,\mathbf b_w$. Deutung: $\alpha = 1$ gibt genau die Tangente der Rechnung,
     also ist $\alpha_{cr} = 1$ am Höchstwert der Last-Verformungs-Kurve und $\alpha_{cr} < 1$ auf dem fallenden Ast.
     Dort steht statt des Fehlers „alpha_cr < 1“ (mit Dialog) ein Hinweis, die Ergebnisse sind gültig (Wegsteuerung).
     Im Protokoll steht „α_cr im erreichten Zustand: …“. Andere Stäbe im System rechnen wie bisher ($\mathbf K_0$ und
     $-N\mathbf G$).
     - App-Test t45a: Druckstab 10 m nur mit $N$ = −100 kN, ungerissen und gleichmäßig gestaucht:
       $\alpha_{cr} = \pi^2 k_{22}/(L^2 |N|)$ mit $k_{22} = EI - ES^2/EA$ der Querschnittstangente (aus der
       Kennlinie numerisch differenziert, die Anfangstangente des Betons ist $1{,}05\,E_{cm}$): 193,29, App 193,29.
     - t45b–d wie t43g mit Wegsteuerung bis 52 / 56 / 60 mm: $\alpha_{cr}$ = 1,35 / 1,07 / 0,53. Mit $\lambda$ =
       3,009 / 3,0229 / 3,0154 liegt der Höchstwert der Parabel durch die drei Punkte bei 56,6 mm; $\alpha_{cr}$ linear
       interpoliert wird bei 56,5 mm zu 1. Das passt.
   - **Umgesetzt (11. Dezember 2026): aussichtslose Versuche früh beenden.** Mit Schichtenstäben nichtlinear endet
     ein Versuch (ein Schritt der Laststeigerung) vor der Höchstzahl der Iterationen, wenn
     - ein Element in der gemischten Formulierung zu N in einem Integrationspunkt kein ε0 findet (Rest über
       10⁻⁸ EA; der Querschnitt kann N bei dieser Krümmung nicht aufnehmen, meist ein Iterationsschritt über das
       Druckversagen hinaus), oder
     - das Kraftresiduum fünfmal hintereinander wächst und dabei über das Zehnfache seines kleinsten Werts im Versuch
       steigt (die Iteration läuft weg), oder
     - Residuum bzw. Verschiebungsänderung nicht endlich sind.
     Die Laststeigerung halbiert dann den Schritt wie bei fehlender Konvergenz. t43g rechnet damit 0,7 s statt 5,6 s
     (vorher je Fehlversuch 50 Iterationen) und endet an derselben Stelle; alle übrigen Ergebnisse sind gleich.
   - **Umgesetzt (11. Dezember 2026): voll in 1 Schritt, automatisch in Laststufen.** Sind Schichtenstäbe mit nichtlinearem Material
     aktiv, versucht die App die volle Last wie bisher in einem Schritt (mit Ausgabe der Iterationen). Konvergiert
     das nicht oder wird die Steifigkeitsmatrix singulär, geht sie ohne Dialog auf den unbelasteten Zustand zurück
     (Verschiebungen und Gedächtnis der Integrationspunkte, `reset_element`) und rechnet die Kombination wie eine
     Laststeigerung: Start mit Δλ = 1/8, nach zwei konvergierten Schritten verdoppeln bis Δλ = 1, bei fehlender
     Konvergenz halbieren bis Δλ = 1/512. Im Protokoll steht „Volle Last in einem Schritt nicht erreicht
     (Schichtenstäbe nichtlinear), Rechnung in Laststufen“, die Ausgabe zeigt die Tabelle der Laststeigerung. Geht
     auch das nicht, endet die Rechnung mit „die Last konnte nicht voll aufgebracht werden, erreicht λ = …“
     (kinematisches System: λ = 0). Ohne Schichtenstäbe mit nichtlinearem Material bleibt alles wie bisher.
     App-Test t44: a) wie t43a konvergiert in einem Schritt (Druck verzögert das Reißen), b) $q$ = 10 kN/m auf
     10 m nach Th. I. O. in 5 Laststufen, $w$ = 30,26 mm wie mit 6 vorgegebenen Laststufen (Balkengleichung 29,91 mm,
     10 Elemente), c) wie t43c in 5 Laststufen, $w$ = 5,44 mm, $N$ = −375,8 kN wie t43c.
    - **Umgesetzt (12. Dezember 2026): Bettung und Schubbettung.** $\mathbf K_B = k_0 \int w_a w_b\,dx + k_1 \int
     w_a' w_b'\,dx$ über alle $w$-Ansätze, auch die inneren (Gauss mit 8 Punkten exakt), steht in $\mathbf K_0$ und
     damit in Th. II. O., $\alpha_{cr}$ und Dynamik auf der elastischen Seite; die Schubbettung immer mit dem vollen
     $w'$, auch bei P-Δ. Nichtlineares Material: $\mathbf K_B \mathbf d$ in den inneren Kräften, $\mathbf K_B$ in der
     Tangente. Zustandslinien mit dem Verlauf $w$ des Elements (mit den inneren Freiheitsgraden):
     $V \mathrel{+}= k_0 \int_0^x w\,ds - k_1 w'$, $M \mathrel{+}= k_0 \int_0^x w(s)(x-s)\,ds - k_1 (w(x) - w(0))$,
     Pressung $-(k_0 w - k_1 w'')$; der Timoshenko-Anteil mit seiner kubischen Biegelinie (ctx.bw) bleibt außen vor.
     App-Test t48: Fundamentbalken wie t47 mit vier Elementen Schichtenstab 3 trifft die exakte Lösung auf alle
     Stellen (auch die Pressung −146,15 kN/m, der Timoshenko-Stab mit 16 Elementen −146,04), Endfedern, Schichtenstab 1,
     Knicken $(\pi^2 EI/L^2 + k_1)/P$, nichtlinear mit fast linearem Beton gegen den linearen Zwilling mit dem
     Ersatzmodul $4 E_1 E_2/(\sqrt{E_1} + \sqrt{E_2})^2$. t35h prüft, dass keine Meldung mehr kommt.
5. **Schub:** S1 (Hauptspannungen, Rissrichtung), dann S2 bzw. S3.
6. **Verbund:** V1 (Zuggurtmodell) mit Modell 3, V2 (Schlupf am Stabende als Federgelenk).

# Tests (Stufe 2)

- Einfeldträger mit Trapezlast, Schichtenstab 3 und ein Segment: $w$, $M$ an mehreren Stellen gleich der analytischen Lösung
  (Rundung).
- Derselbe Träger als Timoshenko-Stab mit ideellen Werten und sehr großer Schubsteifigkeit: gleiche Ergebnisse.
- Zweifeldträger mit Feld- und Stützbewehrung (abgestuft): Vergleich mit einer Rechnung, bei der die
  Bewehrungsgrenzen echte Knoten sind.
- Vertikal versetzte Stäbe (zwei Höhen, bündige Oberkante, fester `offset`): Vergleich mit Handrechnung bzw.
  Timoshenko-Stäben mit starrer Kopplung.
- Bezugsachse ≠ ideeller Schwerpunkt: Kopplung $N$–$M$ (z. B. Temperatur oder Normalkraft erzeugt Krümmung).
- Teilstreckenlast und Einzellast mitten im Stab: exakt dank Segmenten.
- Gelenk, Federgelenk, starre Enden: wie beim Timoshenko-Stab.
- Elementteilung eines Stabes mit Bewehrung: gleiche Ergebnisse wie ungeteilt.

# Entscheidungen vom 10. Dezember 2026

Alle offenen Punkte sind entschieden, jeweils wie vorgeschlagen:

1. **Überlagerung:** Mehrere Bewehrungszuordnungen an einer Stelle addieren sich.
2. **Tab:** kein neuer Tab (geändert gegenüber dem Vorschlag). Schichtenquerschnitte und Bewehrungssätze im Tab
   Querschnitte, Zuordnen im Tab System über die Selektion, alles nur sichtbar, wenn der Schichtenstab im Spiel ist.
   Keine Materialliste: Betonwerte im Querschnitt, Stahlwerte im Bewehrungssatz.
3. **Segmente im Element** mit eigenen Freiheitsgraden an den Segmentgrenzen.
4. **Bezugsachse:** fester `offset` von der Oberkante oder leer. Leer = ideelle Schwerachse, vom Programm aus Beton
   und der über die ganze Stablänge durchgehenden Bewehrung berechnet; ohne durchgehende Bewehrung Bruttobeton.
5. **Verankerung:** bei linearem Material wirkt die Bewehrung ab $x_a$ sofort voll. Ab Stufe 4 Verankerung als
   Spannungsgrenze in der Stahlkennlinie, siehe Abschnitt „Verankerung“.
6. **Höhenangabe der Lagen:** $\bar z$ von der Oberkante, wie in s3d.
7. **Th. II. O.:** Art A (linearisiert) als Voreinstellung bei linearem Material, Art B (von Kármán) wählbar und bei
   Modell 3 immer.
8. **Normalkraft:** Ausgabe aus dem Gleichgewicht und gemischte Formulierung (b) mit $\bar N$ je Segment.
9. **Schub:** Querschnitts- und Materialschnittstelle schon jetzt für $(\varepsilon_0, \kappa, \gamma)$, Bügel als
   Bewehrungsart vorgesehen; erste Stufe S1 (Nachlauf) direkt nach Modell 3.
10. **Verbund:** V1 (Zuggurtmodell als Stahlkennlinie, Beton nach dem Riss spannungslos, $\varnothing$ je Lage im
    Bewehrungssatz); V2 (Schlupf am Stabende) später.
