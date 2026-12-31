---
title: "Entwurf: Rubin-Stab (exakte Lösung ohne Elementteilung)"
subtitle: "Stand 28. Dezember 2026 (V3.27.0) – Stufe 1, 2, 3a und 3c umgesetzt, 3b mit offenen Entscheidungen"
lang: de
---

# Ziel

Einige Professoren verwenden in der Lehre das Windows-Programm von H. Rubin. Es löst die Differentialgleichung des Stabes nach
Theorie II. Ordnung exakt, eine Elementteilung ist nicht nötig. Mit einem Rubin-Stab in d2beam können Studierende solche
Beispiele direkt vergleichen und im selben Programm sehen, wie sich die Näherung mit 1, 2 und 4 Elementen der exakten Lösung
nähert.

| Stufe | Inhalt |
|---|---|
| 1 | Stabtyp „Rubin (exakt)“: Theorie I. und II. Ordnung, Schub, Bettung, Lasten, Vorverformung, Gelenke |
| 2 | Knicklast und Knickfigur ohne Elementteilung |
| 3a | veränderliche Normalkraft aus Längslasten |
| 3b | Voute (veränderlicher Querschnitt) |
| 3c | Eigenfrequenzen ohne Elementteilung |

**Quellen:** Handbuch 11.6 (Formeln, Vorzeichen), Rubin, Bautechnik 76 (1999), Heft 4 (geprüft, die Formeln sind richtig),
Rubeam V2.11 (VBA). Nicht ungeprüft aus Rubeam übernehmen: Das Lastglied des Streckenmoments in `CFE_Balken` ist falsch.

# Was „exakt“ heißt

Exakt im Rahmen der Theorie II. Ordnung mit linearisierter Krümmung, wenn im Stab konstant sind: $EI$, $GA_s$, Bettung $k_0$,
Schubbettung $k_1$ und die Normalkraft $N$.

- Bei **Theorie I. Ordnung ohne Bettung** ist der Timoshenko-Stab an den Knoten schon exakt. Beide Stabtypen liefern dort
  dasselbe.
- **Ändert sich $N$ im Stab** (Eigengewicht einer Stütze), rechneten Stufe 1 und 2 mit dem Mittelwert und einem Hinweis. Seit
  Stufe 3a ist auch dieser Fall exakt.

Zur Größenordnung (Kragstütze aus Handbuch 11.6, $L = 9$ m, $P = 1096$ kN):

| Rechnung | $w$ Kopf [mm] | Fehler |
|---|---|---|
| Timoshenko, 1 Element | 19,686 | −1,58 % |
| Timoshenko, 4 Elemente | 20,001 | −0,01 % |
| Rubin, 1 Stab | 20,002 | – |

# Schubverformung

**Konstanter Querschnitt: vollständig und exakt enthalten.** Der Schub steckt in
$g = 1/(1 - D/GA_s)$ und in den Gliedern mit $1/GA_s$ (Handbuch 11.6). $D = -N - k_1$ ist die Druckkraft, vermindert um die
Schubbettung. Mit Schubfaktor 0 wird $g = 1$, das ist der schubstarre Stab. $GA_s$ kommt wie beim Timoshenko-Stab aus dem
Schubfaktor des Querschnitts, eine neue Eingabe ist nicht nötig.

**Dieselbe Annahme wie bei Rubin:** $Q = T - N\cdot w'$, die Normalkraft wirkt über die Neigung $w'$ der Stabachse (Ansatz nach
Engesser). Auch die geometrische Matrix des Timoshenko-Stabes beruht auf $w'$. Beide Stabtypen haben mit Schub also denselben
Grenzwert. Für den beidseitig gelenkigen Stab ist

$$
N_{cr} = \frac{N_E}{1 + N_E/GA_s} .
$$

**Grenze:** Für $D \to GA_s$ geht $g$ gegen unendlich. Größer als $GA_s$ kann die Knicklast nicht werden (Schubknicken). Das ist
bei Vollquerschnitten weit weg, bei Gitterstützen und Sandwichquerschnitten nicht. Stufe 1 bricht bei $D \ge 0{,}99\cdot GA_s$ mit
einer Meldung ab, Stufe 2 nimmt den Wert als obere Grenze der Suche.

**Veränderlicher Querschnitt: nicht enthalten.** Rubin setzt dort $1/GA_s = 0$, weil $\gamma = Q/GA_s$ bei veränderlicher Höhe
nicht mehr gilt: Auch $M$ und $N$ erzeugen über die geneigten Ränder Schubspannungen. Für Stufe 1 und 2 spielt das keine Rolle, der
Querschnitt ist je Stab konstant. Mit abgestuften Querschnitten kann d2beam den Schub näherungsweise mitnehmen. Beim Turm aus Rubins
Zahlenbeispiel (Kreisring, Schubfaktor 0,5, 30 Abschnitte) ergibt das:

| | schubstarr | mit Schub | Unterschied |
|---|---|---|---|
| $u$ am Kopf [mm] | 899,69 | 903,80 | +0,46 % |
| $M$ am Fuß [MNm] | −237,43 | −237,64 | +0,09 % |
| $\alpha_{cr}$ | 6,59 | 6,57 | −0,3 % |

**Beim Vergleich mit Rubins Programm** muss der Schub auf beiden Seiten gleich eingestellt sein: entweder Schubfaktor 0 oder
derselbe Wert $GA_s$. Der Standardquerschnitt in d2beam ist schubweich, Handrechnungen sind meist schubstarr. Das gehört in den
Hilfetext.

# Stufe 1: Element

## Klasse

Neue Klasse `CRubinStab` in `src/pages/rubinstab.ts`, abgeleitet von `CTimoshenko_beam`. Geometrie, Transformation, Gelenke,
Federgelenke, starre Enden und Lager bleiben dort, wo sie sind. Neu sind nur die Teile, die heute die Ansatzfunktionen benutzen:

| Methode in `CTimoshenko_beam` | Rubin-Stab |
|---|---|
| `berechneElementsteifigkeitsmatrix` | $\mathbf K(N)$ aus der Übertragungsmatrix statt `estm + N · ksig` |
| `berechneElementlasten` | Lastglieder aus der Übertragungsmatrix, abhängig von $N$ |
| `berechneElementlasten_Vorverformung` | Ersatzlast $N\cdot w_0''$ und Endkräfte exakt statt `ksig · v0` |
| `berechneInterneKraefte` | Normalkraft mit Vorzeichen (siehe Entscheidungen) |
| `sg_wert`, `uw_lokal` | Verlauf von $w$, $\varphi$, $M$, $V$ aus den Anfangswerten |
| `normalkraft_kopplung` | Ableitung nach $N$ (Wegsteuerung) |

Die Funktionen $b_j$ und die Übertragungsmatrix kommen ohne Bezug auf die App in eine eigene Datei `rubin_funktionen.ts`. Sie
lassen sich dann einzeln gegen `doku/theorie/sympy/rubin_kontrolle.py` prüfen.

## Steifigkeit

Die Übertragungsmatrix wird in $2\times 2$-Blöcke geteilt, $\mathbf z$ sind Wege, $\mathbf s$ Kräfte:

$$
\begin{bmatrix}\mathbf z\\ \mathbf s\end{bmatrix}_e =
\begin{bmatrix}\mathbf A & \mathbf B\\ \mathbf C & \mathbf D\end{bmatrix}
\begin{bmatrix}\mathbf z\\ \mathbf s\end{bmatrix}_a
\quad\Rightarrow\quad
\mathbf s_a = \mathbf B^{-1}(\mathbf z_e - \mathbf A\,\mathbf z_a - \mathbf z_q) , \quad
\mathbf s_e = \mathbf C\,\mathbf z_a + \mathbf D\,\mathbf s_a + \mathbf s_q .
$$

$\mathbf z_q$, $\mathbf s_q$ sind die Lastglieder. Daraus folgen $\mathbf K$ (symmetrisch) und der Lastvektor. Der Längsanteil
$EA/L$ mit Dehnfaktor bleibt wie bisher.

## Genauigkeit der Reihen

Relativer Fehler von $\mathbf K$ mit doppelter Genauigkeit gegen 40 Stellen (eigene Vorabrechnung), $\lambda = \sqrt[4]{k_0/4EI}$,
$\varepsilon = L\sqrt{|N|/EI}$:

| $\lambda L$ bzw. $\varepsilon$ | Bettung | Druck | Zug |
|---|---|---|---|
| 1 | $3\cdot 10^{-16}$ | $7\cdot 10^{-16}$ | $7\cdot 10^{-16}$ |
| 10 | $3\cdot 10^{-11}$ | $3\cdot 10^{-13}$ | $7\cdot 10^{-10}$ |
| 20 | $2\cdot 10^{-5}$ | $1\cdot 10^{-8}$ | $6\cdot 10^{-2}$ |

Bis 10 ist alles in Ordnung, darüber heben sich bei Bettung und Zug große Zahlen auf. Lange Bodenstäbe erreichen das. Darum teilt
das Element sich intern, sobald $\lambda L$ oder $\varepsilon$ größer als 8 ist, und kondensiert die Zwischenpunkte. Von außen bleibt
es ein Stab, das Ergebnis bleibt exakt.

## Lasten

| Last | Umsetzung |
|---|---|
| Trapezlast, auch Teilstrecke | $b_4$, $b_5$; Teilstrecke als Differenz zweier Lasten ab $x_a$ und $x_b$ |
| Einzellast, Einzelmoment | Sprung in $T$ bzw. $M$, Übertragung über den Rest des Stabes |
| Temperatur | eingeprägte Krümmung und Dehnung |
| Stabvorverformung, Schiefstellung | Ersatzlasten mit dem aktuellen $N$ |
| Knotenverformung (`art 8`) | über $\mathbf K(N)$ wie bisher |

**Wichtigste Änderung im Ablauf:** Die Lastvektoren hängen jetzt von $N$ ab. `rechnen.ts` berechnet `el_r` heute einmal vor der
Iteration und nur für `art 8` in jedem Schritt neu (Zeilen 1546 und 6878). Für den Rubin-Stab müssen dort alle Lasten in jedem
Iterationsschritt und je Kombination neu gerechnet werden. Dafür eine Methode `lasten_haengen_von_N()`, die sonst `false` liefert.

## Iteration

Wie bisher: $\mathbf K$ mit dem $N$ des letzten Schritts, bis sich nichts mehr ändert. Der Turm (t103) braucht dafür
2 Schritte.

Für die **Wegsteuerung** (V3.24.0) braucht die Tangente $\partial(\mathbf K\mathbf u - \mathbf r)/\partial N$. Beim Timoshenko-Stab
ist das die Matrix `ksig`. Beim Rubin-Stab wird ein zentraler Differenzenquotient verwendet, das ist kurz und genau genug, weil er nur
die Konvergenz steuert und nicht das Ergebnis.

## Abweisen und Hinweise

Mit einer Meldung, die den Ausweg nennt („Timoshenko- oder Bernoulli-Stab nehmen“):

- Schichtquerschnitt, Spannglied, Bewehrung bei einer Voute (Bewehrung bei konstantem Querschnitt geht seit V4.4.0 mit ideellen Werten)
- Kriechen und Schwinden, Bauphasen
- Dynamik, Zeitverlauf und Antwortspektrum (siehe Entscheidungen)

Hinweise: $N$ im Stab nicht konstant (Abweichung an den Enden über 5 % vom Mittel und Knickeinfluss vorhanden); Abweichend vom
ersten Entwurf wirkt die Elementteilung (`nTeil`) weiter, sie wird bei veränderlichem $N$ gebraucht. P-Δ gibt es nur bei
der Dynamik, die abgewiesen wird.

**Beim Einbau dazugekommen:** Über der Knicklast des beidseitig eingespannten Stabes kann $\mathbf K(N)$ positiv definit bleiben, der
Gleichungslöser merkt nichts, die Verformungen kommen mit falschem Vorzeichen heraus. `rubin_knickt_im_stab` zählt darum $J_0$ (siehe
Stufe 2) durch wiederholtes Halbieren, bei $J_0 > 0$ kommt eine Fehlermeldung (t104m2). Stufe 2 benutzt sie für die Zählung.

# Stufe 2: Knicklast

**Umgesetzt** in `rubin_knicken.ts` (Zählung, Einschachteln, Knickfigur), `rubinstab.ts` (`knick_…`) und `rubin_eigenformen` in
`rechnen.ts`, Handbuch 12.3, Tests t105. Abweichungen und Ergänzungen gegenüber dem Text unten:

- Die drei Eigenwertlöser laufen bei Systemen mit Rubin-Stäben nicht, die Einstellung im Tab Pro hat dort keine Wirkung.
- $\alpha$ vergrößert auch die Zugkräfte in den Rubin-Stäben, passend zur Rechnung nach Theorie II. Ordnung.
- Die Schiefstellung hat im Stab den genauen Verlauf der Knickfigur, die Teillösung dafür ist $N/(N_0 - N)\cdot w_0$ mit
  $N_0 = \alpha_{cr}N$. Ohne vorgegebenen Knoten zählt für den Größtwert auch die Auslenkung zwischen den Knoten.
- Einschachteln endet bei 99 % von $GA_s$ (dort häufen sich unendlich viele Knicklasten), dann steht ein Hinweis im Protokoll.

## Warum der heutige Löser nicht reicht

d2beam löst $(\mathbf K - \alpha\,\mathbf K_\sigma)\,\mathbf v = \mathbf 0$, linear in $\alpha$. Beim Rubin-Stab steht $\alpha$ in den
Reihen: $\mathbf K(\alpha N)\,\mathbf v = \mathbf 0$. Nur nach Nullstellen der Determinante zu suchen reicht nicht, weil

- die Determinante Polstellen hat, an denen sie das Vorzeichen ohne Nullstelle wechselt,
- doppelte Eigenwerte keinen Vorzeichenwechsel zeigen,
- Knickformen fehlen, bei denen sich kein Knoten bewegt (beidseitig eingespannter Stab, ein Element).

## Verfahren: zählen und einschachteln

Nach Wittrick und Williams lässt sich angeben, wie viele Knicklasten unter $\alpha$ liegen:

$$
J(\alpha) = s\{\mathbf K(\alpha N)\} + \sum_{\text{Stäbe}} J_0(\alpha) .
$$

$s$ ist die Zahl der negativen Pivots der Systemmatrix, $J_0$ die Zahl der Knicklasten des einzelnen Stabes unter $\alpha$, wenn
seine Enden eingespannt sind. Der $n$-te Eigenwert liegt dort, wo $J$ von $n-1$ auf $n$ springt. Einschachteln findet ihn sicher,
auch doppelte Werte.

- **$J_0$:** Den Stab intern so fein teilen, dass kein Teil allein knicken kann
  ($D_e < 4\pi^2 EI/l^2$ mit $D_e = g\cdot D$; Bettung wirkt nur günstig). Dann ist $J_0$ die Zahl der negativen Pivots der inneren
  Matrix. Das gilt für Schub und Bettung ohne neue Formel.
- **Negative Pivots:** `anzahl_eigenwerte_unter` in `eigen_kontrolle.ts` zählt schon so. `gauss.ts` und `cholesky.ts` bleiben
  unberührt.
- **Andere Stäbe im System:** Timoshenko- und Bernoulli-Stäbe gehen mit $\mathbf K - \alpha\,\mathbf K_\sigma$ ein, das ist mit derselben
  Zählung verträglich.
- **Knickfigur:** inverse Iteration mit $\mathbf K(\alpha_{cr}N)$. Springt $J$ wegen $J_0$, wird der betroffene Stab intern geteilt,
  dann erscheint die Form auch dort. Die Kurve im Stab kommt aus der Übertragungsmatrix.
- **Schiefstellung aus der Eigenform** benutzt dieselbe Figur.

$\alpha_{cr}$ behält seine Bedeutung: Faktor für die Normalkräfte aus der Rechnung nach Theorie II. Ordnung, Bettung und
Federn werden nicht gesteigert. So definiert es auch Rubin.

## Vorabrechnung

Ein einziger Stab, $L = 6$ m, $EI = 48000$ kNm², $P = 1000$ kN, Prototyp in Python, je Eigenwert 34 Schritte:

| Fall | $GA_s$ [kN] | $\alpha_{cr}$ Prototyp | geschlossen |
|---|---|---|---|
| Kragstütze | ∞ | 3,289868 | 3,289868 |
| gelenkig – gelenkig | ∞ | 13,159473 | 13,159473 |
| eingespannt – gelenkig | ∞ | 26,920971 | 26,920971 |
| eingespannt – eingespannt | ∞ | 52,637890 | 52,637890 |
| gelenkig – gelenkig | $1{,}154\cdot 10^6$ | 13,011102 | 13,011102 |
| gelenkig – gelenkig | $5\cdot 10^4$ | 10,417656 | 10,417656 |
| gelenkig – gelenkig, $k_0 = 5000$ kN/m² | ∞ | 31,397286 | 31,397286 |

Auch die zweite und dritte Knickform des gelenkigen Stabes stimmen mit einem Element (52,6379 und 118,4353). Der eingespannte
Stab hat mit einem Element gar keinen freien Freiheitsgrad, sein Wert kommt allein aus $J_0$.

Beim Fall eingespannt – gelenkig mit Schub gilt $N_E/(1 + N_E/GA_s)$ nicht. Die Bedingung lautet $\tan(kL) = kL\cdot(1 - D/GA_s)$ mit
$k^2 = g\,D/EI$. Für $GA_s = 5\cdot 10^4$ kN ist $\alpha_{cr} = 16{,}9225$.

# Stufe 3a: Veränderliche Normalkraft (umgesetzt, V3.26.0)

- **Lösung:** `zustand_reihe` in `rubin_funktionen.ts`, Potenzreihen für $w$, $\beta$, $M$, $T$ und $w'$ mit einer Rekursion
  (Handbuch 11.6). Bei konstantem $N$ laufen weiter die Funktionen $b_j$, die bisherigen Ergebnisse ändern sich nicht.
- **$N(x)$** = Mittelwert + $\Delta N(x)$. Der Mittelwert bleibt die Unbekannte der Iteration, $\Delta N(x)$ kommt aus den Längslasten der
  Kombination (`verlauf_N` in `rubinstab.ts`), höchstens quadratisch. Starre Enden rechnen mit $N$ am jeweiligen Stabende.
- **Schiefstellung:** Die Teillösung $c\cdot w_0$ gilt nur bei konstantem $N$, sonst wirkt $w_0$ als Streckenmoment $-N\cdot w_0'$ in der Reihe.
- **Knicklast:** $\alpha$ vergrößert den ganzen Verlauf. Für die Zählung $J_0$ zählt die größte Druckkraft jedes Teils.
- **Wegsteuerung:** zusätzlicher Anteil `dF_dlam`, wenn die Längslast gesteigert wird.
- **Interne Teilung** auch dann, wenn sich $1 - D(x)/GA_s$ im Stab stark ändert (Konvergenz der Reihen).
- **Keine neue Eingabe, Dateiversion bleibt 15.** Der Hinweis „Normalkraft ist im Stab nicht konstant“ entfällt.
- **Prüfung:** Steifigkeit, Lastvektor und Verlauf gegen eine Runge-Kutta-Rechnung mit 30 Stellen (Schub, Bettung, alle Lasten):
  Abweichung $6\cdot 10^{-11}$, das ist etwa der Fehler der Vergleichsrechnung. Tests t106.

# Stufe 3b: Voute (umgesetzt, V4.0.0)

Alle Vorschläge sind vom Nutzer bestätigt (28.12.2026). Seine Hinweise: Querschnittshöhe linear, Querschnittswerte daraus. Polynome als Eingabe
wie in IQ 100 sind nicht praktisch. Die Stabachse läuft durch die Schwerpunkte, für eine horizontale Oberkante gibt es den Schichtenstab.

Umsetzung: `TRubinWerte.dEI` und `TRubinLast.MT` in `rubin_funktionen.ts`, `set_voute`, `voute_bei` und `voute_integral` in `rubinstab.ts`,
Eingabeprüfung `voute_pruefen` in `cad_rechnen.ts`, `Stab.name_querschnitt_ende`. Handbuch 11.6, Tests t108. Die Teile sind so kurz, dass die
veränderlichen Anteile von $EI(x)$ zusammen höchstens so groß sind wie $EI$ am Anfang des Teils (Konvergenz der Reihen); $h$ und $b$ dürfen
sich höchstens um den Faktor 20 ändern. Eigenfrequenzen mit Voute ($\mu(x)$ vom Grad 2, $J(x)$ vom Grad 4, Längsschwingung als Reihe): umgesetzt in V4.1.0, Tests t109.

Die Rekursion nimmt einen veränderlichen Querschnitt auf: Aus $EI(x)\cdot\beta' = -M$ wird
$\beta_{n+1} = -\left[M_n + \sum_{k\ge1} EI_k\cdot(n+1-k)\cdot\beta_{n+1-k}\right]/\left[(n+1)\cdot EI_0\right]$. Voraussetzung ist, dass
$EI(x)$ ein Polynom ist. Die Arbeit liegt in Eingabe, Längsanteil mit $EA(x)$, Spannungen, Eigengewicht und Zeichnung.

| Frage | Vorschlag |
|---|---|
| **Eingabe** | zweites Auswahlfeld „Querschnitt am Stabende“ im Dialog Stab-Eigenschaften, nur beim Rubin-Stab; leer = konstant |
| **Querschnitte** | nur Rechteck: $b$ und $h$ linear, $EI$ ist dann ein Polynom vierten Grades und exakt. T- und Polygonquerschnitte ergeben kein Polynom, sie werden abgewiesen |
| **Schub** | schubstarr wie bei Rubin, mit Hinweis, wenn ein Schubfaktor eingegeben ist |
| **Stabachse** | gerade Verbindung der Schwerpunkte, die Höhe ändert sich symmetrisch zur Achse |
| **Knicklast** | von Anfang an ohne Teilung |
| **Eigenfrequenzen** | bei Vouten in V4.0.0 abgewiesen, seit V4.1.0 exakt |
| **Eigengewicht** | trapezförmig aus den Flächen an den Enden; der quadratische Anteil bei veränderlichem $b$ und $h$ wird vernachlässigt |

Die Hilfe zu IQ 100 (`vorlagen/IQ100-Hilfe.pdf`, nur lokal) zeigt Rubins eigene Eingabe: Höhe als Polynom dritten Grades, Breite zweiten Grades,
Querverformung nur bei konstantem Querschnitt.

Dateiversion 16. Geprüft an Rubins Turm (Kreisring, daher über Ersatzrechtecke: 899,31 statt 899,30 mm mit zwei Stäben) und gegen 120 abgestufte Stäbe.

# Stufe 3d: Vouten mit I-Querschnitt, konischem Rohr und Vollkreis

Anlass (Nutzer, 31.12.2026): Rahmenecken mit Voute, bei der die Steghöhe linear zunimmt, und konische Rohre. Der Vollkreis kam auf seinen Wunsch dazu.
Annahme: Die Schwerachse ist die Bezugsachse.

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Querschnittsarten I-Querschnitt (6), Rohr (7) und Vollkreis (8) mit $A$, $I$, $z_{so}$, $\kappa_s$ und $h_0$ aus den Maßen, für alle Stabtypen mit normalem Querschnitt (Timoshenko, Bernoulli, Rubin …) | umgesetzt, V4.15.0; Ausrundungen beim I-Querschnitt (Radius $r$, wahlweise, Vorschlag des Nutzers) in V4.16.0 |
| 2 | veränderlicher Verlauf, nur beim Rubin-Stab: beide Enden dieselbe Art, mit Eigengewicht, Temperatur, Spannungen, Eigenfrequenzen und Zeichnung | umgesetzt, V4.17.0 (`voute.ts`), alle Maße dürfen sich linear ändern |
| 3 | Vergleich mit fein abgestuften Stäben und mit Rubins Turm (Kreisring, bisher nur über Ersatzrechtecke) | umgesetzt, V4.17.0, Tests t119, Handbuch 11.6 und 13.10 |
| 4 | Versatz der Schwerachse bei gerader Ober- oder Unterkante | umgesetzt, V4.18.0 (auf Wunsch des Nutzers), Tests t120, Handbuch 11.6 |
| 5 | Eigener Versatz e_a und e_e, auch ohne Voute | umgesetzt, V4.19.0 (auf Wunsch des Nutzers), Tests t121, Handbuch 11.6 |

**Warum es exakt geht.** Die Rekursion verlangt nur, dass $EI(x)$ ein Polynom ist. Das ist bei linearen Maßen immer so:

- I-Querschnitt mit linearer Höhe, Flansche und Steg gleich dick: $I = [b\cdot h^3 - (b-t_w)\cdot(h-2t_f)^3]/12$, Grad 3; $A$ linear. Ausrundungen mit gleichem Radius ergänzen $4\cdot[I_r + A_r\cdot(h/2-t_f-e_r)^2]$, Grad 2.
- Rohr mit linearem Durchmesser: $I = \pi/64\cdot(D^4-d^4)$, bei konstanter Wanddicke Grad 3, bei linearer Wanddicke Grad 4; $A$ Grad 1 bzw. 2.
- Vollkreis: $I$ Grad 4, $A$ Grad 2.

**Umsetzung von Schritt 2 und Grenzen.**

- Alle Maße dürfen sich linear ändern, auch Flansche, Steg und Radius. $A$ hat dann höchstens Grad 2, $I$ höchstens Grad 4. An beiden Enden steht
  dieselbe Querschnittsart, kein Maß ändert sich um mehr als den Faktor 20.
- Der Rubin-Stab bleibt schubstarr. Schweißnähte sind nicht enthalten.
- Temperatur: $\kappa(x) = \kappa_a/(1+s\cdot x)$ geht als geometrische Reihe ein. Das frühere Moment $EI\cdot\kappa$ (nur beim Rechteck ein Polynom) entfällt.
- Eigengewicht weiter als Trapezlast aus den Flächen an den Enden.
- Nur doppeltsymmetrische Querschnitte.
- Die Schubspannung $\tau$ aus $V\cdot S/(I\cdot b)$ gilt bei Vouten nicht, wie bisher Hinweis statt Bild.

**Schritt 4: Versatz der Schwerachse.** Verläuft die Oberkante gerade und nimmt die Höhe nach unten linear zu, ist die Schwerachse beim doppeltsymmetrischen
Querschnitt eine Gerade, um $h/2$ unter der Oberkante. Der Stab ist dann ein leicht geneigter Rubin-Stab, der an den Enden über starre Hebelarme quer zur Achse an
die Knoten anschließt. Der Unterschied der Hebelarme ist $e = (h_e - h_a)/2$. Das bleibt exakt, die Normalkraft bekommt den richtigen Hebelarm zum Knoten.
Aufwand vor allem bei Lasten (Länge und Richtung), Ausgabe und Zeichnung.

**Umsetzung von Schritt 4 (V4.18.0).** Feld `voute_lage` am Stab (0 Schwerachse gerade, 1 Oberkante, 2 Unterkante gerade), Dateiversion 22.

- Bezug: Am niedrigeren Ende geht die Schwerachse durch den Knoten, am höheren liegt sie um $|h_e-h_a|/2$ daneben (`voute_versatz()` in `voute.ts`).
- `cad_rechnen.ts` legt Zwischenknoten auf die Schwerachse, rechnet Stellen $x$ um und macht aus Streckenlasten globale Lasten mit gleicher Resultierender.
- `achsversatz` am Element geht in die Transformation ein, `starr_moment()` in `rubinstab.ts` ergänzt nach Th. II. O. das Moment $T\cdot e\cdot\varphi$, auch bei
  Knicklast und $K - K_G$.
- Abgewiesen mit starren Stabenden und bei Einflusslinien. Timoshenko- und Bernoulli-Stab haben keine Voute (dafür gibt es den Schichtenstab).

**Schritt 5: eigener Versatz (V4.19.0).** `voute_lage` = 3 mit `versatz_a` und `versatz_e` in cm, positiv zur gestrichelten Linie, Dateiversion 23. Gilt bei
jedem Rubin-Stab, der Rechenkern ist derselbe wie in Schritt 4. Sind beide Werte null, gilt der Stab als nicht versetzt. Bei parallelem Versatz bleiben
Streckenlasten in ihrer eingegebenen Lastart. Gelenke sitzen am Ende der Schwerachse, der Hebelarm bleibt biegesteif am Knoten. Im Funktionsumfang gehört
der Versatz zum Baustein Vouten.

# Stufe 3c: Eigenfrequenzen (umgesetzt, V3.27.0)

Alle Vorschläge unten sind vom Nutzer bestätigt. Umsetzung: `dyn_…`-Methoden in `rubinstab.ts`, `rubin_dyn_eigenformen` in
`rechnen.ts`, gezählt und eingeschachtelt wird in `rubin_knicken.ts` mit $\alpha = \omega^2$. Die Drehträgheit steht als $r = \omega^2\cdot J$ in
`TRubinWerte`. Zug zählt wie in der Statik. Modale Massen und Beteiligungsfaktoren sind Integrale über die genaue Eigenform.
Handbuch 13.10, Tests t107.

Mit der Massenbelegung $\mu$ wird aus $k_0$ der Wert $k_0 - \mu\cdot\omega^2$, der Längsanteil bekommt $\cos$ und $\sin$. Gezählt wird wie bei der
Knicklast, jetzt über $\omega$ (Wittrick und Williams haben ihr Verfahren dafür entwickelt).

| Frage | Vorschlag |
|---|---|
| **Umfang** | nur Eigenfrequenzen und Eigenformen. Zeitverlauf und Antwortspektrum brauchen eine Massenmatrix und bleiben abgewiesen |
| **Drehträgheit** | wie beim Timoshenko-Stab über das vorhandene Häkchen |
| **Normalkraft** | $K - K_G$ wie bisher auswählbar, beim Rubin-Stab exakt, auch veränderlich |
| **Längsschwingungen** | ebenfalls exakt |

Nutzen für die Lehre: Ein Stab liefert alle Eigenfrequenzen, die Näherung mit konsistenter Massenmatrix lässt sich direkt
vergleichen.

# Eingabe und Dateiformat

- **Stabtyp 8**, Name „Rubin (exakt)“, in der Auswahl nach „Timoshenko, 2 Knoten“. Nur normale Querschnitte.
- `stabTyp` wird schon gespeichert, neue Felder sind nicht nötig. Die Dateiversion steigt, damit ältere Programmstände die Datei
  nicht falsch lesen.
- `stabtypen.ts`: `ist_rubinstab(typ)`. Alle Abfragen auf `stabTyp` in `cad_rechnen.ts`, `querschnitte.ts`, `cad_select.ts`,
  `cad_draw_elemente.ts`, `cad_elemente_laden.ts`, `verlauf.ts` und `dateien.ts` einzeln durchsehen.
- `instanceof CTimoshenko_beam` in `rechnen.ts` trifft auch die neue Klasse (wie beim Bernoulli-Stab), jede Stelle prüfen.
- Hilfetext: wann der Stab exakt ist, Schubfaktor beim Vergleich, $N$ im Stab konstant.

# Tests

Gruppe t104 (Stufe 1) und t105 (Stufe 2), immer mit einem Element je Stab:

1. Kragstütze (20,002 mm, −30,922 kNm) und gebetteter Druckstab mit Schub (3,317 mm, 40,627 kNm) aus Handbuch 11.6.
2. Theorie I. Ordnung ohne Bettung: gleiche Werte wie Timoshenko, alle Lastarten, Gelenke, starre Enden, Federgelenke.
3. Rahmen nach Theorie II. Ordnung: ein Rubin-Stab je Stab gegen 32 Timoshenko-Elemente, mit Schiefstellung und Vorverformung.
4. Langer Bodenstab mit $\lambda L = 20$: ungeteilt gleich geteilt (prüft die interne Teilung).
5. Wegsteuerung: t101a mit Rubin-Stab.
6. Turm nach Rubin (t103 ist mit Timoshenko-Stäben schon im Test) mit 30 Rubin-Stäben.
   Punkte 1 bis 8 sind umgesetzt (t104a–n, t105a–f).
7. Knicklast: Tabelle oben, dazu Rahmen gegen feine Teilung, zwei gleiche Stützen (doppelter Eigenwert), gemischtes System.
8. Meldungen: Bewehrung, Kriechen, Dynamik, $D \ge 0{,}99\cdot GA_s$.
9. Wenn vorhanden: Beispiele mit Ergebnissen aus Rubins Programm (in `vorlagen/`).

Dazu die volle Regression. Ergebnisse der bisherigen Stabtypen dürfen sich nicht ändern.

## Was t103 schon zeigt

Rubins Zahlenbeispiel (Turm 150 m, Radius 4 m auf 2,5 m, $N$ von −78,5 auf −20 MN), schubstarr, Timoshenko-Stäbe mit Querschnitt in
Abschnittsmitte:

| Größe | Rubin 1999 | 15 Abschnitte | 30 Abschnitte |
|---|---|---|---|
| $w$ am Kopf [mm] | 899,301 | 900,84 | 899,69 |
| $M$ am Fuß [MNm] | −237,406 | −237,516 | −237,434 |
| $w$ bei 100 m [mm] | 436,039 | 436,90 | 436,26 |
| $M$ bei 100 m [MNm] | −41,304 | −41,334 | −41,312 |
| Verzweigungslastfaktor | 6,5977 | 6,58 | 6,59 |
| Periode, $1/f$ [s] | 4,4813 | 4,49 | 4,48 |

Halbe Abschnittslänge ergibt ein Viertel des Fehlers (1,54 und 0,39 mm). Der Rest kommt aus den Abstufungen von Querschnitt und
$N$. Rubin-Stäbe der Stufe 1 würden daran kaum etwas ändern, erst Stufe 3 käme hier mit einem Stab aus.

# Entscheidungen (28.12.2026, Vorschläge angenommen)

| Frage | Vorschlag |
|---|---|
| **Name** | „Rubin (exakt)“, weil die Studierenden den Namen aus der Vorlesung kennen |
| **Zug:** d2beam setzt $N > 0$ bei Theorie II. Ordnung zu null („keine Zugversteifung“) | Beim Rubin-Stab auch Zug berücksichtigen. Sonst ist er bei Zug nicht exakt und kann von Rubins Programm abweichen. Hinweis im Hilfetext, weil sich die Stabtypen dann bei Zug unterscheiden |
| **Dynamik** | In Stufe 1 und 2 abweisen, nicht still mit anderen Matrizen rechnen |
| **$N$ im Stab nicht konstant** | Mittelwert mit Hinweis, nicht abweisen (seit V3.26.0 exakt) |

# Aufwand

Grob geschätzte Zeit für Claude, einschließlich der Tests:

| Stufe | Zeit |
|---|---|
| 1 | gut 1 h, davon mindestens 20 min Regression |
| 2 | knapp 1 h, davon mindestens 20 min Regression |
| Handbuch (11.6 erweitern, Knicklast mit Zählung) und Kurzdoku | etwa 15 min |

Das größte Risiko liegt nicht in den Formeln, sondern in den Anschlussstellen: Lastvektoren je Iteration, Schnittgrößenverlauf und die
Knickfigur im Stab.
