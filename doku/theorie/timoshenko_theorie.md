---
title: "d2beam – Theorie-Handbuch"
subtitle: "Der Timoshenko-Balken im Weggrößenverfahren"
author: "Prof. Dr.-Ing. Detlef Rothe"
date: "Stand 29.11.2026"
lang: de
---

# Bezeichnungen {-}

Hier stehen die Formelzeichen dieses Handbuchs zum schnellen Nachschlagen, geordnet nach Themen in der
Reihenfolge der Kapitel. Die letzte Spalte nennt den Abschnitt, in dem das Zeichen eingeführt oder vor allem
gebraucht wird.

**Schreibweise**

- **Fett** gedruckt sind Vektoren und Matrizen ($\mathbf{k}$, $\boldsymbol{\delta}$), normal gedruckt ihre
  Komponenten und alle skalaren Größen.
- Kleinbuchstaben ($\mathbf{f}$, $\boldsymbol{\delta}$, $\mathbf{k}$, $\mathbf{p}$) beziehen sich auf das
  lokale System des elastischen Stabes, Großbuchstaben ($\mathbf{F}$, $\boldsymbol{\Delta}$, $\mathbf{K}$,
  $\mathbf{P}$) auf die Knotenfreiheitsgrade.
- Der Index $a$ steht für den Stabanfang, $e$ für das Stabende des elastischen Stabes, $K$ für den Knoten.
- Ein Strich bedeutet die Ableitung nach $x$: $w' = dw/dx$.
- Einheiten: kN, m, s und t ($1\ \mathrm{t} = 1\ \mathrm{kN\,s^2/m}$).

## Geometrie und Koordinaten {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $x$, $z$ | globales Koordinatensystem, $z$ nach unten | 2.1 |
| $x_L$, $z_L$ | lokales Koordinatensystem des Stabes, $x_L$ von $a$ nach $e$ | 2.1 |
| $x'$, $z'$ | Knotensystem eines gedrehten Lagers | 5.2 |
| $\alpha$ | Stabwinkel zwischen $x$ und $x_L$, positiv im Uhrzeigersinn | 2.1 |
| $\vartheta$ | Drehwinkel eines gedrehten Lagers, positiv entgegen dem Uhrzeigersinn | 5.2 |
| $K_a$, $K_e$ | Anfangs- und Endknoten des Stabes | 1.3 |
| $a$, $e$ | Anfang und Ende des elastischen Stabes | 1.3 |
| $L_0$ | Abstand der Knoten (Gesamtlänge) | 1.3 |
| $L$ | elastische Länge, $L = L_0 - \ell_a - \ell_e$ | 1.3 |
| $\ell_a$, $\ell_e$ | Längen der starren Enden | 1.3 |
| $\xi$ | bezogene Koordinate $x/L$ | 4.4 |

## Querschnitt und Werkstoff {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $E$, $G$ | Elastizitätsmodul, Schubmodul $G = E/(2(1+\nu))$ | 3.3 |
| $\nu$ | Querdehnzahl | 3.3 |
| $A$, $I_y$ | Querschnittsfläche, Flächenträgheitsmoment | 3.3 |
| $A_s$, $\kappa_s$ | Schubfläche $A_s = \kappa_s A$, Schubfaktor | 3.3 |
| $EA$, $EI_y$, $GA_s$ | Dehn-, Biege- und Schubsteifigkeit | 3.3 |
| $\eta$ | Schubverformungsparameter $EI_y/(GA_s)$ in m² | 3.3 |
| $\psi$ | Schubparameter $1/(1 + 12\eta/L^2)$, schubstarr $\psi = 1$ | 4.1 |
| $\lambda$ | Abkürzung $12\eta/L^2$ | 4.4 |
| $h$, $z_{so}$ | Querschnittshöhe, Abstand des Schwerpunkts vom oberen Rand | 7.5 |
| $\alpha_T$ | Temperaturdehnzahl | 7.5 |
| $\gamma$ | Wichte | 7.2 |

## Schnittgrößen, Verformungen und Verzerrungen {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $N$, $V$, $M$ | Normalkraft, Querkraft, Moment (Konvention I) | 2.2 |
| $u$, $w$ | Verschiebung in Richtung $x_L$ bzw. $z_L$ | 3.2 |
| $w_b$, $w_v$ | Biege- und Schubanteil von $w$ | 3.2 |
| $\beta$ | Querschnittsdrehung, positiv im Uhrzeigersinn (wird ausgegeben) | 2.4 |
| $\varphi$ | Drehwinkel (Freiheitsgrad), positiv entgegen dem Uhrzeigersinn, $\varphi = -\beta$ | 2.4 |
| $\gamma_m$ | mittlere Gleitung | 3.2 |
| $\sigma$ | Normalspannung | 4.2 |
| $\varepsilon_t$ | Dehnung aus der Berechnung, $\varepsilon_t = u'$ | 4.2 |
| $\varepsilon_0$ | spannungsfreie Dehnung (Temperatur, Schwinden, …) | 4.2 |
| $\sigma_V$, $\varepsilon_V$ | Vorspannung und zugehörige Vordehnung $\sigma_V/E$ | 7.7 |
| $\varepsilon_g$ | spannungswirksame Dehnung vom spannungslosen Zustand aus | 7.7 |
| $\kappa_T$ | Krümmung aus Temperaturunterschied | 3.3 |
| $T_o$, $T_u$, $T_s$ | Temperatur oben, unten, in der Schwerachse | 7.5 |

## Stabendgrößen und Elementmatrizen {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $F_a$, $V_a$, $M_a$, … | Stabendgrößen in Konvention II (Längskraft, Querkraft, Moment) | 2.3 |
| $u_a$, $w_a$, $\varphi_a$, … | Stabendverformungen in Konvention II | 2.3 |
| $\mathbf{f}$, $\boldsymbol{\delta}$ | Vektoren der Stabendgrößen und Stabendverformungen | 2.3 |
| $\boldsymbol{\delta}_b$ | Biegeanteil $[w_a, \varphi_a, w_e, \varphi_e]^T$ | 4.1 |
| $\mathbf{k}$ | Elementsteifigkeitsmatrix im lokalen System | 4.3 |
| $\mathbf{p}$ | Volleinspanngrößen der Elementlasten (lokal, Konvention II) | 7.1 |
| $C_1 \ldots C_4$ | Integrationskonstanten | 3.4 |
| $\mathbf{N}_w$, $\mathbf{N}_\varphi$ | Ansatzfunktionen für $w$ und $\varphi$ | 4.4 |

## Transformation und Gesamtsystem {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $U$, $W$, $\Phi$ | Knotenverschiebungen und -verdrehung im globalen System | 5.1 |
| $U'$, $W'$ | Knotenverschiebungen im Knotensystem eines gedrehten Lagers | 5.2 |
| $\mathbf{T}_P$, $\mathbf{T}(\alpha)$ | Drehmatrix für einen Punkt bzw. ein Stabende | 5.1 |
| $\mathbf{T}_a$, $\mathbf{T}_e$ | Drehmatrizen am Stabanfang und -ende, Winkel $\alpha + \vartheta$ | 5.2 |
| $\mathbf{S}_a$, $\mathbf{S}_e$ | Transformation über die starren Enden | 5.3 |
| $\mathbf{G}$ | Einbau der Gelenke | 5.4 |
| $\mathbf{T}_U$ | gesamte Transformation $\boldsymbol{\delta} = \mathbf{T}_U\boldsymbol{\Delta}$ (`transU`) | 5.4 |
| $\mathbf{T}_F$ | Rücktransformation der Kräfte (`TfG2L`) | 5.6 |
| $n_G$, $\Delta_G$ | Anzahl der Gelenke eines Stabes, Gelenkfreiheitsgrad | 5.4 |
| $\boldsymbol{\Delta}$, $\mathbf{F}$ | Freiheitsgrade und Stabendkräfte eines Stabes im Knotensystem | 5.1 |
| $F_{xa}$, $F_{za}$, $M_{ya}$, … | Stabendkräfte im globalen System bzw. Knotensystem (Komponenten von $\mathbf{F}$) | 5.1 |
| $\mathbf{K}_e$, $\mathbf{P}_e$ | Elementsteifigkeitsmatrix und Elementlasten im Knotensystem | 5.5 |
| $\mathbf{K}_g$, $\mathbf{R}_g$, $\boldsymbol{\Delta}_g$ | Gesamtsteifigkeitsmatrix, Lastvektor, Unbekannte | 6.3 |
| `lm` | Zuordnungsvektor (Inzidenzvektor) eines Stabes | 6.1 |
| $\mathbf{A}_e$ | Boolesche Zuordnungsmatrix, ausgeschrieben statt `lm` | 6.2 |
| $\mathbf{P}$, $\mathbf{A}_j$ | Knotenlasten, Lagerkräfte | 6.3 |
| $\mathbf{k}^*$, $\mathbf{p}^*$ | kondensierte Steifigkeitsmatrix und Lasten (nur zum Vergleich) | 5.7 |

## Elementlasten {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $p_a$, $p_e$ | Streckenlast am Stabanfang und -ende, Lastart 0 bis 4 | 7.2 |
| $q_a$, $q_e$, $m_q$ | Querlast (Richtung $z_L$), Steigung $m_q = (q_e - q_a)/L$ | 7.3 |
| $n$, $n_a$, $n_e$ | Längslast (Richtung $x_L$) | 7.4 |
| $L_x$, $L_z$ | Projektionslängen | 7.2 |
| $P$, $M$, $x_P$ | Einzellast, Einzelmoment und ihr Angriffspunkt | 7.6 |
| $\alpha_P$ | Abkürzung $L^3 + 12\eta L$ | 7.6 |
| $N_0$ | Normalkraft aus Vorspannung oder Spannschloss im festgehaltenen Stab | 7.7 |
| $\delta_s$ | Verkürzung durch ein Spannschloss | 7.7 |
| $\boldsymbol{\delta}_0$ | vorgegebene Knotenverformungen bzw. Vorverformungen, lokal | 7.8, 11.4 |
| $u_p$, $w_p$, $\beta_p$ | Partikulärlösung im eingespannten Stab | 7.3, 7.4 |

## Elementteilung und Zustandslinien {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $n_{Teil}$ | Zielteilung eines Stabes | 8.1 |
| $N_L$, $V_L$, $M_L$ | Schnittgrößen am Stabanfang in Konvention I | 9.1 |
| $M_{K_a}$, $M_{K_e}$ | Momente an den Knoten über die starren Enden | 9.3 |

## Elastische Bettung {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $k_0$ | Bettung je m Stablänge in kN/m² ($k_s \cdot b$) | 10.1 |
| $k_s$, $b$ | Bettungsmodul, Breite | 10.1 |
| $\mathbf{k}_B$ | Bettungsmatrix | 10.2 |
| $p_B$ | Bettungspressung | 10.3 |
| $L_c$, $\ell_{el}$ | charakteristische Länge, Elementlänge | 10.4 |

## Theorie II. Ordnung und Knickeigenwerte {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{k}_\sigma$ | geometrische Steifigkeitsmatrix (für $N = 1$) | 11.2 |
| $\mathbf{k}_{II}$ | $\mathbf{k} + N\,\mathbf{k}_\sigma$ | 11.2 |
| $N_E$, $N_{cr}$ | Euler-Knicklast, Knicklast mit Schubverformung | 11.2 |
| $\varepsilon_u$, $\varepsilon_F$ | Abbruchkriterien der Iteration | 11.3 |
| $\mathbf{R}_{int}$ | Vektor der inneren Kräfte | 11.3 |
| $\boldsymbol{\Delta}_0$, $u_{max}$ | Knotenvorverformungen aus der Eigenform, ihr Größtwert | 11.4 |
| $w_0$, $w_{0a}$, $w_{0e}$, $w_{0m}$ | Stabvorverformung, Werte an den Enden, Stich | 11.4 |
| $\mathbf{p}_0$ | Ersatzlasten aus Vorverformungen | 11.4 |
| $w_G$, $\beta_G$ | Gesamtverformung und -drehung einschließlich Vorverformung | 11.5 |
| $T$ | Transversalkraft senkrecht zur unverformten Achse | 11.5 |
| $N_b$, $V_b$ | Bemessungsschnittgrößen bezogen auf die verformte Achse | 11.5 |
| $\alpha_{cr}$ | Knickeigenwert (Laststeigerungsfaktor) | 12.1 |
| $\mathbf{K}_G$ | geometrische Gesamtmatrix mit den Normalkräften der Kombination | 12.1 |

## Dynamik {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{M}$, $\mathbf{m}$ | Massenmatrix des Gesamtsystems bzw. eines Elements | 13.1, 13.2 |
| $\mu$ | Masse je m, $\mu = \gamma A/g$ | 13.2 |
| $g$ | Erdbeschleunigung, im Bauwesen $10\ \mathrm{m/s^2}$ | 13.2 |
| $\rho$, $J$ | Dichte, Drehmasse je m $J = \rho I_y$ | 13.2 |
| $\mathbf{m}_\varphi$ | Massenmatrix der Drehträgheit | 13.2 |
| $\omega$, $f$, $T$ | Kreisfrequenz, Eigenfrequenz, Periode | 13.1 |
| $\boldsymbol{\phi}_j$ | $j$-te Eigenform (auch Knickeigenform in 12.1) | 13.1 |
| $m$, $\theta_y$ | Knotenmasse, Massenträgheitsmoment am Knoten | 13.4 |
| $\Gamma_j$, $m_{eff,j}$ | Beteiligungsfaktor, effektive Masse | 13.6 |

## Nichtlineare Berechnung {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $E_t$ | Tangentenmodul ($E$ oder $0$) | 14.2 |
| $\Delta L$, $u_0$ | Längenänderung, Ersatzverlängerung aus Vorspannung | 14.3 |
| $\mathbf{K}_T$ | Tangentensteifigkeitsmatrix | 14.4 |

**Doppelte Belegungen.** Einige Buchstaben sind in der Literatur so fest vergeben, dass sie hier je nach Kapitel
etwas anderes bedeuten. Der Zusammenhang macht es eindeutig:

- $\alpha$: Stabwinkel; mit Index $\alpha_T$, $\alpha_P$, $\alpha_{cr}$ siehe oben.
- $T$: Temperatur ($T_o$, $T_u$, $T_s$), Transversalkraft (11.5), Periode (13.1); fett $\mathbf{T}$ für
  Transformationsmatrizen.
- $n$: Längslast; in 6.2 die Nummer einer Gleichung.
- $M$: Moment und Einzelmoment; fett $\mathbf{M}$ für die Massenmatrix.
- $N$: Normalkraft; fett $\mathbf{N}_w$, $\mathbf{N}_\varphi$ für die Ansatzfunktionen.
- $A$: Querschnittsfläche; fett $\mathbf{A}$ für die Matrix in 4.1 und $\mathbf{A}_j$ für Lagerkräfte.
- $m$: Knotenmasse; fett $\mathbf{m}$ für die Elementmassenmatrix.

# Einleitung

## Worum es geht

Dieses Handbuch erklärt, was d2beam beim Rechnen mit einem Stab tatsächlich tut. Es richtet sich an dich als
Studierende oder Studierender, die oder der die Ergebnisse nachvollziehen möchte, und an Kolleginnen und
Kollegen, die das Programm in der Lehre einsetzen oder weiterentwickeln.

Alle Formeln in diesem Handbuch wurden mit dem Programmcode abgeglichen. Die symbolischen Herleitungen der
Matrizen wurden zusätzlich mit dem Computeralgebrasystem SymPy nachgerechnet (siehe Anhang A). Wo es hilft,
ist angegeben, in welcher Funktion von `timoshenko_beam.ts` die Formel umgesetzt ist.

Teil 1 (Kapitel 1 bis 6) behandelt

- die Koordinatensysteme und Vorzeichenregeln,
- die Differentialgleichungen des Timoshenko-Balkens,
- die Elementsteifigkeitsmatrix,
- die Transformationen für gedrehte Stäbe, gedrehte Lager, starre Stabenden und Gelenke,
- den Ablauf der Berechnung im Gesamtsystem.

Teil 2 (Kapitel 7 bis 10) behandelt

- die Elementlasten und ihre Volleinspanngrößen,
- die Elementteilung, mit der d2beam einen Stab für die Berechnung in mehrere finite Elemente teilt,
- die Schnittgrößen und Verformungen entlang des Stabes (Zustandslinien),
- die elastische Bettung nach Winkler.

Teil 3 (Kapitel 11 und 12) behandelt

- die Theorie II. Ordnung mit geometrischer Steifigkeitsmatrix, Iteration und Ersatzimperfektionen,
- die Knickeigenwerte.

Teil 4 (Kapitel 13) behandelt die Dynamik: Massenmatrix, Knotenmassen und Eigenfrequenzen, dazu
mögliche Erweiterungen.

Teil 5 (Kapitel 14) behandelt die nichtlineare Berechnung mit Fachwerkstäben, die nur Zug- oder nur
Druckkräfte übertragen.

## Annahmen

- Ebene Stabwerke in der $x$-$z$-Ebene, Belastung in dieser Ebene.
- Linear-elastischer Werkstoff. Die Option „nichtlinear“ für Zug- und Druckstäbe behandelt Kapitel 14.
- Kleine Verformungen: Gleichgewicht am unverformten System (Theorie I. Ordnung). Die Erweiterung auf
  Theorie II. Ordnung behandelt Kapitel 11.
- **Timoshenko-Balken:** Die Querschnitte bleiben eben, stehen nach der Verformung aber nicht mehr senkrecht auf
  der Stabachse. Die Schubverformung wird also berücksichtigt. Mit Schubfaktor $0$ rechnet d2beam schubstarr;
  dann gehen alle Formeln in die bekannten Formeln des Bernoulli-Balkens über.

## Aufbau eines Stabelements

Ein Stab in d2beam verbindet zwei Knoten $K_a$ (Stabanfang) und $K_e$ (Stabende). Er kann an jedem Ende ein
**starres Ende** der Länge $\ell_a$ bzw. $\ell_e$ besitzen, z. B. um die Ausdehnung eines Knotenbereichs in
einem Rahmen abzubilden. Dazwischen liegt der **elastische Stab** der Länge

$$L = L_0 - \ell_a - \ell_e ,$$

dessen Enden wir mit $a$ und $e$ bezeichnen. $L_0$ ist der Abstand der beiden Knoten. Am Übergang vom starren
Ende zum elastischen Stab können **Gelenke** angeordnet werden (Momenten-, Querkraft- oder Normalkraftgelenk).

![Bild 1.1: Stabelement mit starren Enden und Gelenken](bilder/stab_uebersicht){width=95%}

Ohne starre Enden ($\ell_a = \ell_e = 0$) fallen $K_a$ mit $a$ und $K_e$ mit $e$ zusammen. Die Herleitungen in
Kapitel 3 und 4 beziehen sich immer auf den elastischen Stab von $a$ nach $e$. Die starren Enden und Gelenke
kommen erst in Kapitel 5 über die Transformation hinzu.

# Koordinatensysteme und Vorzeichen

## Globales und lokales Koordinatensystem

Das **globale** Koordinatensystem hat die $x$-Achse nach rechts und die $z$-Achse nach unten. Jeder Stab hat
ein **lokales** Koordinatensystem $x_L$, $z_L$: $x_L$ zeigt vom Stabanfang zum Stabende, $z_L$ ist dazu um
$90°$ im Uhrzeigersinn gedreht. Der Winkel $\alpha$ zwischen $x$ und $x_L$ ist positiv im Uhrzeigersinn
(Bild 5.1).

Drehungen $\varphi$ und Momente in Konvention II (siehe unten) sind bei dieser Achsenlage **positiv entgegen dem
Uhrzeigersinn**.

## Schnittgrößen (Vorzeichenkonvention I)

Für die Schnittgrößen $N$, $V$, $M$ entlang des Stabes gilt die übliche Vorzeichenregel der Statik: Am
positiven Schnittufer (Normale in Richtung $+x_L$) zeigen positive Schnittgrößen in die positiven
Koordinatenrichtungen, am negativen Schnittufer entgegengesetzt. Ein positives Moment erzeugt Zug an der
gestrichelten Faser (Unterseite, $+z_L$).

![Bild 2.1: Positive Schnittgrößen am infinitesimalen Element (Konvention I)](bilder/schnittgroessen){width=75%}

Mit dieser Konvention werden die Zustandslinien gezeichnet und die Schnittgrößen ausgegeben.

## Stabendgrößen und Weggrößen (Vorzeichenkonvention II)

Für das Weggrößenverfahren ist eine andere Regel bequemer: An **beiden** Stabenden sind Kräfte und
Verschiebungen positiv in Richtung der lokalen Achsen, Momente und Drehungen positiv entgegen dem
Uhrzeigersinn.

![Bild 2.2: Positive Stabendgrößen und Stabendverformungen am elastischen Stab (Konvention II)](bilder/stabendgroessen){width=95%}

Die Stabendgrößen und Stabendverformungen fassen wir zu Vektoren zusammen:

$$
\mathbf{f} = \begin{bmatrix} F_a \\ V_a \\ M_a \\ F_e \\ V_e \\ M_e \end{bmatrix}, \qquad
\boldsymbol{\delta} = \begin{bmatrix} u_a \\ w_a \\ \varphi_a \\ u_e \\ w_e \\ \varphi_e \end{bmatrix} .
$$

Am Stabende $e$ ist das Schnittufer positiv, am Stabanfang $a$ negativ. Daraus folgt der Zusammenhang zwischen
beiden Konventionen:

$$
\begin{aligned}
F_a &= -N(0), & V_a &= -V(0), & M_a &= -M(0), \\
F_e &= N(L),  & V_e &= V(L),  & M_e &= M(L).
\end{aligned}
$$

d2beam rechnet intern mit Konvention II und dreht am Ende der Berechnung die Vorzeichen am Stabanfang um
(`berechneInterneKraefte`: „Linke Seite Vorzeichen nach KGV“). Ausgegeben werden die Stabendgrößen deshalb in
Konvention I.

## Drehwinkel $\varphi$ und Querschnittsdrehung $\beta$

Beim Timoshenko-Balken ist die Drehung des Querschnitts nicht mehr gleich der Neigung der Biegelinie. In den
Differentialgleichungen (Kapitel 3) verwenden wir die Querschnittsdrehung $\beta$, die – wie $w'$ – positiv
**im** Uhrzeigersinn ist. Der Freiheitsgrad $\varphi$ ist positiv **entgegen** dem Uhrzeigersinn. Es gilt also

$$
\varphi = -\beta , \qquad \text{beim schubstarren Stab:} \quad \varphi = -w' .
$$

In der Ausgabe von d2beam steht die Querschnittsdrehung $\beta$.

# Differentialgleichungen des Timoshenko-Balkens

## Gleichgewicht

Am infinitesimalen Element (Bild 2.1) mit der Querlast $q(x)$ in $z$-Richtung und der Längslast $n(x)$ in
$x$-Richtung gilt

$$
\frac{dN}{dx} = -n(x), \qquad \frac{dV}{dx} = -q(x), \qquad \frac{dM}{dx} = V(x).
$$

## Kinematik

![Bild 3.1: Kinematik des Timoshenko-Balkens](bilder/kinematik){width=65%}

Ein Querschnitt verschiebt sich um $u$ in Stabrichtung und um $w$ quer dazu und dreht sich um $\beta$. Beim
Bernoulli-Balken bleibt der Querschnitt senkrecht zur verformten Achse, d. h. $\beta = w'$. Beim
Timoshenko-Balken unterscheiden sich beide Winkel um die mittlere Gleitung $\gamma_m$ (Bild 3.1).

Dazu zerlegen wir die Verschiebung $w$ in $z$-Richtung in einen Biegeanteil $w_b$ und einen Schubanteil $w_v$
(Bild 3.2):

$$
w(x) = w_b(x) + w_v(x) .
$$

![Bild 3.2: Schubverformung (links) und Biegeverformung (rechts) am Element $dx$, stark überhöht](bilder/verformungsanteile){width=95%}

- **Schub:** Die Querkraft $V$ verzerrt das Element zum Parallelogramm. Die Querschnitte bleiben dabei
  senkrecht, sie drehen sich nicht. Das rechte Ufer verschiebt sich gegenüber dem linken um
  $dw_v = \gamma_m\,dx$, also ist $dw_v/dx = \gamma_m$.
- **Biegung:** Der Querschnitt dreht sich um $\beta$ und bleibt senkrecht zur Biegelinie $w_b$. Das rechte Ufer
  liegt deshalb um $dw_b = \beta\,dx$ tiefer als das linke, also ist $dw_b/dx = \beta$. Die Gleitung $\gamma_m$
  beim Schub und die Querschnittsdrehung $\beta$ bei der Biegung spielen damit dieselbe Rolle.

Ableiten von $w$ nach $x$ ergibt

$$
\frac{dw}{dx} = \frac{dw_b}{dx} + \frac{dw_v}{dx} = \beta + \gamma_m .
$$

## Werkstoffgesetz

Normalkraft, Moment und Querkraft hängen über die Steifigkeiten mit den Verzerrungen zusammen:

$$
\frac{du}{dx} = \frac{N}{EA}, \qquad
\frac{d\beta}{dx} = -\frac{M}{EI_y} - \kappa_T, \qquad
\gamma_m = \frac{V}{G A_s} .
$$

Zum Minuszeichen in der mittleren Gleichung: Ein positives Moment $M$ (Zug unten) krümmt das Element so, dass
das rechte Ufer weniger stark im Uhrzeigersinn gedreht ist als das linke: links $\beta$, rechts $\beta + d\beta$
mit $d\beta < 0$ (Bild 3.2, rechts). Die Änderung $d\beta$ der Querschnittsdrehung ist also negativ, deshalb
wird ein Minuszeichen eingeführt.

Dabei ist

- $\kappa_T = \alpha_T \, \Delta T / h$ die Krümmung aus einem Temperaturunterschied $\Delta T = T_u - T_o$
  (wird bei den Elementlasten behandelt),
- $G = \dfrac{E}{2\,(1+\nu)}$ der Schubmodul mit der Querdehnzahl $\nu$,
- $A_s = \kappa_s \cdot A$ die Schubfläche mit dem **Schubfaktor** $\kappa_s$ aus der Querschnittseingabe
  (z. B. $5/6$ für das Rechteck).

Für die Schubverformung führen wir die Abkürzung

$$
\eta = \frac{E I_y}{G A_s} \qquad (\text{Einheit } \mathrm{m}^2)
$$

ein. Beim schubstarren Stab (Schubfaktor $0$ in d2beam) ist $\eta = 0$.

In d2beam kann die Dehnsteifigkeit mit einem Faktor (`faktor_dehn`) multipliziert werden, z. B. um einen Stab
näherungsweise dehnstarr zu machen. Er steckt im Folgenden in $EA$.

## Lösung der Differentialgleichungen für den unbelasteten Stab

Für die Steifigkeitsmatrix genügt der unbelastete Stab ($q = 0$, $\kappa_T = 0$). Die Lasten kommen bei den
Elementlasten hinzu. Mit den Integrationskonstanten $C_1 \ldots C_4$ erhält man durch fortgesetzte Integration

$$
\begin{aligned}
V(x) &= C_1 , \\
M(x) &= C_1\, x + C_2 , \\
\beta(x) &= -\frac{1}{E I_y}\left( C_1 \frac{x^2}{2} + C_2\, x \right) + C_3 , \\
w(x) &= -\frac{1}{E I_y}\left( C_1 \frac{x^3}{6} + C_2 \frac{x^2}{2} \right) + C_3\, x + C_4
        + \frac{\eta}{E I_y}\, C_1\, x .
\end{aligned}
$$

Der letzte Summand in $w(x)$ ist der Anteil aus der Schubverformung $w_v = \int \gamma_m\,dx$.

# Elementsteifigkeitsmatrix

Die Steifigkeitsmatrix des Timoshenko-Balkens ist z. B. auch bei Knothe/Wessels [5] hergeleitet.

## Biegeanteil

Die Randbedingungen $w(0) = w_a$, $\varphi(0) = -\beta(0) = \varphi_a$, $w(L) = w_e$, $\varphi(L) = \varphi_e$
ergeben ein lineares Gleichungssystem für die Konstanten:

$$
\begin{bmatrix} w_a \\ \varphi_a \\ w_e \\ \varphi_e \end{bmatrix} =
\begin{bmatrix}
0 & 0 & 0 & 1 \\
0 & 0 & -1 & 0 \\
\dfrac{L\,\eta}{E I_y} - \dfrac{L^3}{6 E I_y} & -\dfrac{L^2}{2 E I_y} & L & 1 \\
\dfrac{L^2}{2 E I_y} & \dfrac{L}{E I_y} & -1 & 0
\end{bmatrix}
\begin{bmatrix} C_1 \\ C_2 \\ C_3 \\ C_4 \end{bmatrix}
\qquad \text{kurz} \quad \boldsymbol{\delta}_b = \mathbf{A}\,\mathbf{C} .
$$

Mit dem **Schubparameter**

$$
\psi = \frac{1}{1 + \dfrac{12\,\eta}{L^2}} = \frac{1}{1 + \dfrac{12\, E I_y}{G A_s\, L^2}}
\qquad (\psi = 1 \text{ beim schubstarren Stab})
$$

lautet die Lösung $\mathbf{C} = \mathbf{A}^{-1}\boldsymbol{\delta}_b$:

$$
\begin{aligned}
C_1 &= \frac{E I_y\,\psi}{L^3}\left( -12\, w_a + 6L\,\varphi_a + 12\, w_e + 6L\,\varphi_e \right), \\
C_2 &= \frac{E I_y}{L^2}\left( 6\psi\, w_a - (1+3\psi)\,L\,\varphi_a - 6\psi\, w_e + (1-3\psi)\,L\,\varphi_e \right), \\
C_3 &= -\varphi_a , \qquad C_4 = w_a .
\end{aligned}
$$

Die Stabendgrößen folgen aus $V$ und $M$ an den Stabenden mit den Beziehungen aus Abschnitt 2.3:

$$
V_a = -C_1, \quad M_a = -C_2, \quad V_e = C_1, \quad M_e = C_1 L + C_2 .
$$

## Längsanteil

Der Längsanteil ist zugleich der Fachwerkstab (Kapitel 14). An ihm lässt sich der ganze Weg von der
Differentialgleichung zur Steifigkeitsbeziehung in wenigen Zeilen zeigen. Wir nehmen gleich die Lasten mit, die
in Längsrichtung wirken: eine konstante Längslast $n$, eine spannungsfreie Dehnung $\varepsilon_0$ (Temperatur,
Schwinden, …) und eine Vorspannung $\sigma_V$ (Abschnitt 7.7). Alle drei seien im Element konstant.

![Bild 4.1: Längsstab mit Stabendkräften und Stabendverschiebungen (oben) und herausgeschnittenes Element $dx$ (unten)](bilder/laengsstab){width=85%}

**Werkstoffgesetz.** Die gesamte Dehnung $\varepsilon_t = du/dx$ setzt sich aus der Dehnung infolge Spannung und
der spannungsfreien Dehnung zusammen, $\varepsilon_t = (\sigma - \sigma_V)/E + \varepsilon_0$. Nach der Normalkraft
aufgelöst:

$$
N = \sigma A = EA\,\big(u' - \varepsilon_0\big) + \sigma_V A .
$$

**Gleichgewicht** am Element $dx$ (Bild 4.1, unten): $-N + (N + dN) + n\,dx = 0$, also $N' = -n$. Mit dem
Werkstoffgesetz und konstantem $EA$, $\varepsilon_0$, $\sigma_V$ folgt die Differentialgleichung

$$
EA\,u'' = -n .
$$

**Integration** zweimal nach $x$:

$$
u(x) = -\frac{n}{EA}\,\frac{x^2}{2} + C_1\,x + C_2 .
$$

**Randbedingungen** $u(0) = u_a$ und $u(L) = u_e$ liefern $C_2 = u_a$ und
$C_1 = (u_e - u_a)/L + nL/(2EA)$, also

$$
\begin{aligned}
u(x) &= \Big(1 - \frac{x}{L}\Big)\,u_a + \frac{x}{L}\,u_e + \frac{n\,x\,(L - x)}{2\,EA}, \\
N(x) &= EA\,\frac{u_e - u_a}{L} + n\,\Big(\frac{L}{2} - x\Big) - EA\,\varepsilon_0 + \sigma_V A .
\end{aligned}
$$

**Stabendkräfte.** Schneidet man die Stabenden frei, gilt am Anfang $F_a + N(0) = 0$ und am Ende
$F_e - N(L) = 0$ (Konvention II, beide Kräfte positiv in $x$-Richtung). Damit:

$$
\begin{bmatrix} F_a \\ F_e \end{bmatrix} =
\frac{EA}{L}\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}
\begin{bmatrix} u_a \\ u_e \end{bmatrix}
+ EA\,\varepsilon_0 \begin{bmatrix} 1 \\ -1 \end{bmatrix}
+ \sigma_V A \begin{bmatrix} -1 \\ 1 \end{bmatrix}
+ \frac{nL}{2} \begin{bmatrix} -1 \\ -1 \end{bmatrix} .
$$

Der erste Term ist die Steifigkeitsmatrix des Längsanteils, die übrigen sind die Volleinspanngrößen der Lasten.
Sie kommen in Kapitel 7 wieder: Längslast (Abschnitt 7.4, dort auch trapezförmig), Temperatur mit
$\varepsilon_0 = \alpha_T T_s$ (Abschnitt 7.5) und Vorspannung (Abschnitt 7.7). Die konstanten Größen
$\varepsilon_0$ und $\sigma_V$ ändern den Verlauf von $u(x)$ nicht, nur die Normalkraft.

## Die Steifigkeitsbeziehung

Zusammengefasst ergibt sich die Steifigkeitsbeziehung $\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta}$
(ohne Lasten) mit

$$
\mathbf{k} =
\begin{bmatrix}
\dfrac{EA}{L} & 0 & 0 & -\dfrac{EA}{L} & 0 & 0 \\[2mm]
0 & \dfrac{12 EI_y\psi}{L^3} & -\dfrac{6 EI_y\psi}{L^2} & 0 & -\dfrac{12 EI_y\psi}{L^3} & -\dfrac{6 EI_y\psi}{L^2} \\[2mm]
0 & -\dfrac{6 EI_y\psi}{L^2} & \dfrac{(1+3\psi)\,EI_y}{L} & 0 & \dfrac{6 EI_y\psi}{L^2} & \dfrac{(3\psi-1)\,EI_y}{L} \\[2mm]
-\dfrac{EA}{L} & 0 & 0 & \dfrac{EA}{L} & 0 & 0 \\[2mm]
0 & -\dfrac{12 EI_y\psi}{L^3} & \dfrac{6 EI_y\psi}{L^2} & 0 & \dfrac{12 EI_y\psi}{L^3} & \dfrac{6 EI_y\psi}{L^2} \\[2mm]
0 & -\dfrac{6 EI_y\psi}{L^2} & \dfrac{(3\psi-1)\,EI_y}{L} & 0 & \dfrac{6 EI_y\psi}{L^2} & \dfrac{(1+3\psi)\,EI_y}{L}
\end{bmatrix} .
$$

Im Programm: `berechneLokaleElementsteifigkeitmatrix`, Matrix `estm`.

**Kontrolle schubstarr:** Mit $\psi = 1$ wird $(1+3\psi) = 4$ und $(3\psi-1) = 2$. Man erhält die bekannte
Steifigkeitsmatrix des Bernoulli-Balkens mit $4EI/L$, $2EI/L$, $6EI/L^2$ und $12EI/L^3$.

**Einfluss der Schubverformung:** In der Literatur wird oft $\Phi = 12EI/(GA_sL^2)$ verwendet, also
$\psi = 1/(1+\Phi)$. Dann lauten die Biegeterme $\frac{(4+\Phi)EI}{(1+\Phi)L}$ und
$\frac{(2-\Phi)EI}{(1+\Phi)L}$. Für einen Rechteckquerschnitt aus Stahlbeton mit $h/L = 1/10$ ist
$\Phi \approx 0{,}03$; die Schubverformung spielt erst bei gedrungenen Stäben ($h/L \gtrsim 1/5$) eine
nennenswerte Rolle.

## Ansatzfunktionen

Setzt man die Konstanten in $w(x)$ und $\varphi(x) = -\beta(x)$ ein, erhält man die Verformungen im Inneren des
unbelasteten Stabes als Funktion der Stabendverformungen:

$$
w(x) = \mathbf{N}_w(x)\,\boldsymbol{\delta}_b , \qquad \varphi(x) = \mathbf{N}_\varphi(x)\,\boldsymbol{\delta}_b ,
\qquad \boldsymbol{\delta}_b = [w_a,\ \varphi_a,\ w_e,\ \varphi_e]^T .
$$

Mit $\xi = x/L$ und $\lambda = 12\,\eta / L^2$ (also $\psi = 1/(1+\lambda)$):

$$
\begin{aligned}
N_{w,1} &= \psi\left(1 - 3\xi^2 + 2\xi^3 + \lambda\,(1-\xi)\right), \\
N_{w,2} &= -\psi\, L\,\xi\left( 1 - 2\xi + \xi^2 + \tfrac{\lambda}{2}\,(1-\xi) \right), \\
N_{w,3} &= \psi\left(3\xi^2 - 2\xi^3 + \lambda\,\xi\right), \\
N_{w,4} &= \psi\, L\,\xi\left( \xi - \xi^2 + \tfrac{\lambda}{2}\,(1-\xi) \right).
\end{aligned}
$$

Für $\lambda = 0$ sind das die kubischen Hermite-Polynome des Bernoulli-Balkens (mit $\varphi = -w'$). Diese
Funktionen sind für den unbelasteten Timoshenko-Balken **exakt**. d2beam verwendet sie, um die Matrizen für
Bettung, Theorie II. Ordnung und Masse zu bilden (Kapitel 10, 11 und 13).

# Transformationen

Die Steifigkeitsbeziehung aus Kapitel 4 gilt im lokalen System des elastischen Stabes. Für das Gesamtsystem
brauchen wir sie für die Knotenfreiheitsgrade. Dazu sind bis zu vier Schritte nötig:

1. Drehung vom globalen in das lokale System (Stabwinkel $\alpha$),
2. ggf. Drehung des Knotensystems bei gedrehten Lagern (Winkel $\vartheta$),
3. Übertragung vom Knoten $K_a$ zum Stabende $a$ über das starre Ende,
4. Einbau der Gelenke.

## Drehung um den Stabwinkel $\alpha$

![Bild 5.1: Gedrehter Stab: Stabendkräfte in lokalen Richtungen (links) und in globalen Richtungen (rechts)](bilder/drehung){width=100%}

Um die Gleichgewichtsbedingungen an einem Knoten aufzustellen, müssen die Stabendkräfte aller dort
angeschlossenen Stäbe in dieselben Richtungen zerlegt werden, und ebenso die Stabendverformungen. Bild 5.1
zeigt dieselben Stabendkräfte einmal in Stabrichtung und quer dazu ($F$, $V$) und einmal in globalen
Richtungen ($F_x$, $F_z$). Eine Kraft mit den globalen Komponenten $F_x$, $F_z$ hat in Stabrichtung und quer
dazu die Komponenten

$$
\begin{bmatrix} F \\ V \end{bmatrix} =
\begin{bmatrix} \cos\alpha & \sin\alpha \\ -\sin\alpha & \cos\alpha \end{bmatrix}
\begin{bmatrix} F_x \\ F_z \end{bmatrix}
= \mathbf{T}_P \begin{bmatrix} F_x \\ F_z \end{bmatrix} .
$$

Verschiebungen sind ebenfalls Vektoren und werden genauso transformiert. Bild 5.2 zeigt das anschaulich: Ein
Stabende verschiebt sich vom Punkt A in den Punkt B, global um $U$ nach rechts und $W$ nach unten. Projiziert
man beide Anteile auf die Stabachse $x_L$, liefert $U$ den Anteil $\cos\alpha\cdot U$ und $W$ den Anteil
$\sin\alpha\cdot W$. Auf die Querrichtung $z_L$ liefert $W$ den Anteil $\cos\alpha\cdot W$, und $U$ zeigt mit
$\sin\alpha\cdot U$ gegen die positive $z_L$-Richtung:

![Bild 5.2: Globale Verschiebungen $U$, $W$ und lokale Verschiebungen $u$, $w$ eines Stabendes](bilder/transformation_punkt){width=85%}

$$
u = \cos\alpha\cdot U + \sin\alpha\cdot W, \qquad w = -\sin\alpha\cdot U + \cos\alpha\cdot W
\qquad\Leftrightarrow\qquad
\begin{bmatrix} u \\ w \end{bmatrix} = \mathbf{T}_P \begin{bmatrix} U \\ W \end{bmatrix} .
$$

Umgekehrt zerlegt man $u$ und $w$ in die globalen Richtungen und erhält
$U = \cos\alpha\cdot u - \sin\alpha\cdot w$ und $W = \sin\alpha\cdot u + \cos\alpha\cdot w$. Das ist die
transponierte Matrix $\mathbf{T}_P^T$, die hier zugleich die Inverse ist. Moment und Drehwinkel bleiben bei der
Drehung um die $y$-Achse unverändert. Für ein Stabende gilt also

$$
\mathbf{T}(\alpha) =
\begin{bmatrix} \cos\alpha & \sin\alpha & 0 \\ -\sin\alpha & \cos\alpha & 0 \\ 0 & 0 & 1 \end{bmatrix},
\qquad \mathbf{T}^T\mathbf{T} = \mathbf{I}, \quad \mathbf{T}^{-1} = \mathbf{T}^T .
$$

Die Drehmatrix ist **orthogonal**. Das gilt für die folgenden Matrizen nicht mehr, deshalb leiten wir die
Transformation in Abschnitt 5.5 allgemein her.

Wie die lokalen Größen in Abschnitt 2.3 fassen wir die Knotenfreiheitsgrade eines Stabes und die zugehörigen
Stabendkräfte im globalen System zu Vektoren zusammen:

$$
\mathbf{F} = \begin{bmatrix} F_{xa} \\ F_{za} \\ M_{ya} \\ F_{xe} \\ F_{ze} \\ M_{ye} \end{bmatrix}, \qquad
\boldsymbol{\Delta} = \begin{bmatrix} U_a \\ W_a \\ \Phi_a \\ U_e \\ W_e \\ \Phi_e \end{bmatrix} .
$$

Kräfte und Verschiebungen sind positiv in Richtung der globalen Achsen $x$ und $z$, Momente und Drehungen
positiv entgegen dem Uhrzeigersinn, und zwar an beiden Stabenden gleich, wie bei Konvention II. $U_a$, $W_a$,
$\Phi_a$ sind die Freiheitsgrade des Knotens $K_a$, an dem der Stab beginnt, und $F_{xa}$, $F_{za}$, $M_{ya}$
die Kräfte, die dort zwischen Knoten und Stab wirken. Solange der Stab weder starre Enden noch Gelenke hat,
ist der Knoten zugleich das Stabende $a$, und es gilt mit der Drehmatrix von oben

$$
\boldsymbol{\delta} = \begin{bmatrix} \mathbf{T} & \mathbf{0} \\ \mathbf{0} & \mathbf{T} \end{bmatrix}
\boldsymbol{\Delta}, \qquad
\mathbf{f} = \begin{bmatrix} \mathbf{T} & \mathbf{0} \\ \mathbf{0} & \mathbf{T} \end{bmatrix} \mathbf{F} .
$$

Die Momente sind dann gleich, $M_a = M_{ya}$ und $M_e = M_{ye}$. Mit einem starren Ende gilt das nicht mehr:
$M_{ya}$ ist das Moment am Knoten, $M_a$ das Moment am Anfang des elastischen Stabes (Abschnitt 5.6). Bei einem
gedrehten Lager beziehen sich die Komponenten am betreffenden Stabende auf das Knotensystem $x'$, $z'$
(Abschnitt 5.2). Hat der Stab Gelenke, wird an $\boldsymbol{\Delta}$ für jedes Gelenk ein Freiheitsgrad
$\Delta_G$ angehängt und an $\mathbf{F}$ die zugehörige Kraftgröße $F_G$ (Abschnitt 5.4).

## Gedrehte Lager

![Bild 5.3: Knotensystem eines gedrehten Lagers](bilder/gedrehtes_lager){width=60%}

An einem Knoten mit gedrehtem Lager beziehen sich die Knotenfreiheitsgrade $U'$, $W'$ und die Lagerkräfte auf
ein Knotensystem $x'$, $z'$, das um den Winkel $\vartheta$ **entgegen** dem Uhrzeigersinn gegen das globale
System gedreht ist (in der App heißt dieser Winkel $\varphi$; hier nennen wir ihn $\vartheta$, um ihn vom
Drehfreiheitsgrad zu unterscheiden). Das gilt für **alle** Stäbe, die an diesem Knoten angeschlossen sind.

Vom Knotensystem zum lokalen Stabsystem ist dann um den Winkel $\alpha + \vartheta$ zu drehen (Bild 5.3):

$$
\mathbf{T}_a = \mathbf{T}(\alpha + \vartheta_a), \qquad \mathbf{T}_e = \mathbf{T}(\alpha + \vartheta_e),
$$

mit den Elementen

$$
t_{00} = \cos\alpha\cos\vartheta - \sin\alpha\sin\vartheta = \cos(\alpha+\vartheta), \qquad
t_{01} = \sin\alpha\cos\vartheta + \cos\alpha\sin\vartheta = \sin(\alpha+\vartheta).
$$

So steht es auch im Programm (`t00`, `t01` bzw. `t33`, `t34`). Ohne gedrehtes Lager ist $\vartheta = 0$.

Die Knotenverschiebungen in lokaler Richtung, aber noch am Knoten, bezeichnen wir mit dem Index $K$:

$$
\begin{bmatrix} u_K \\ w_K \\ \varphi_K \end{bmatrix}_a = \mathbf{T}_a
\begin{bmatrix} U' \\ W' \\ \Phi \end{bmatrix}_{K_a} .
$$

## Starre Enden

![Bild 5.4: Kinematik des starren Endes am Stabanfang](bilder/starres_ende){width=70%}

Das starre Ende ist ein Stück Stab ohne Verformung. Der Punkt $a$ macht deshalb die Starrkörperbewegung des
Knotens mit. Dreht sich der Knoten um $\varphi_K$ (entgegen dem Uhrzeigersinn), hebt sich der Punkt $a$ im
Abstand $\ell_a$ um $\ell_a\,\varphi_K$, also entgegen der positiven $w$-Richtung (Bild 5.4):

$$
u_a = u_K, \qquad w_a = w_K - \ell_a\,\varphi_K, \qquad \varphi_a = \varphi_K .
$$

Am Stabende liegt der Punkt $e$ **vor** dem Knoten $K_e$, das Vorzeichen kehrt sich um:
$w_e = w_K + \ell_e\,\varphi_K$. In Matrizenform:

$$
\mathbf{S}_a = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & -\ell_a \\ 0 & 0 & 1 \end{bmatrix}, \qquad
\mathbf{S}_e = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & \ell_e \\ 0 & 0 & 1 \end{bmatrix} .
$$

Ohne Gelenke ist die Transformation vom Knotensystem zum elastischen Stab damit

$$
\boldsymbol{\delta} =
\begin{bmatrix} \mathbf{S}_a\mathbf{T}_a & \mathbf{0} \\ \mathbf{0} & \mathbf{S}_e\mathbf{T}_e \end{bmatrix}
\boldsymbol{\Delta}, \qquad
\mathbf{S}_a\mathbf{T}_a =
\begin{bmatrix} t_{00} & t_{01} & 0 \\ -t_{01} & t_{00} & -\ell_a \\ 0 & 0 & 1 \end{bmatrix} .
$$

Das starre Ende wird also nicht als eigenes Element gerechnet, sondern steckt vollständig in der
Transformationsmatrix. Die elastische Länge $L$ geht in die Steifigkeitsmatrix ein, die Gesamtlänge $L_0$ in
die Richtung des Stabes.

## Gelenke

![Bild 5.5: Momentengelenk am Übergang vom starren Ende zum elastischen Stab](bilder/gelenk_starr){width=80%}

Ein Gelenk entkoppelt eine Stabendverformung von der Knotenbewegung. In d2beam erhält jede gelenkige
Stabendverformung einen **zusätzlichen Freiheitsgrad** $\Delta_{G}$, der nur zu diesem Stab gehört. Er wird
nach den sechs Knotenfreiheitsgraden angehängt, in der Reihenfolge
$u_a, w_a, \varphi_a, u_e, w_e, \varphi_e$. Ein Stab mit $n_G$ Gelenken hat also $6 + n_G$ Freiheitsgrade.

In der Transformationsmatrix wird die Zeile der gelenkigen Stabendverformung durch einen Einheitsvektor auf den
zusätzlichen Freiheitsgrad **ersetzt**. Die anderen Zeilen bleiben unverändert. Formal ist das eine
Matrix $\mathbf{G}$, die von links multipliziert wird:

$$
\boldsymbol{\delta} = \mathbf{G}
\begin{bmatrix}
\mathbf{S}_a\mathbf{T}_a & \mathbf{0} & \mathbf{0} \\
\mathbf{0} & \mathbf{S}_e\mathbf{T}_e & \mathbf{0} \\
\mathbf{0} & \mathbf{0} & \mathbf{I}_{n_G}
\end{bmatrix}
\begin{bmatrix} \boldsymbol{\Delta} \\ \boldsymbol{\Delta}_G \end{bmatrix}
= \mathbf{T}_U
\begin{bmatrix} \boldsymbol{\Delta} \\ \boldsymbol{\Delta}_G \end{bmatrix} .
$$

$\mathbf{G}$ hat $6$ Zeilen und $6 + n_G$ Spalten. Zeile $i$ ist der Einheitsvektor $\mathbf{e}_i$, wenn
Stabendverformung $i$ kein Gelenk hat, sonst der Einheitsvektor auf den zugehörigen Gelenkfreiheitsgrad.

**Wo sitzt das Gelenk?** Weil $\mathbf{G}$ links von $\mathbf{S}$ steht, sitzt das Gelenk **zwischen starrem
Ende und elastischem Stab**, also im Punkt $a$ bzw. $e$, nicht im Knoten (Bild 5.5). Bei einem Momentengelenk am
Stabanfang bleibt deshalb in der Zeile für $w_a$ der Term $-\ell_a$ stehen: Das starre Ende dreht sich mit dem
Knoten ($\varphi_K$), nur der elastische Stab hat seine eigene Drehung $\varphi_a = \Delta_G$. Das entspricht
der baupraktischen Vorstellung eines biegesteifen Anschlussbereichs mit einem Gelenk an dessen Rand.

**Beispiel:** Stab mit dem Winkel $\alpha$ (keine gedrehten Lager, $\vartheta = 0$) mit starrem Ende $\ell_a$ und
Momentengelenk am Stabanfang. Der Vektor der Freiheitsgrade ist
$[U_a, W_a, \Phi_a, U_e, W_e, \Phi_e, \Delta_G]^T$, und

$$
\mathbf{T}_U =
\begin{bmatrix}
\cos\alpha & \sin\alpha & 0 & 0 & 0 & 0 & 0 \\
-\sin\alpha & \cos\alpha & -\ell_a & 0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0 & 0 & 0 & 1 \\
0 & 0 & 0 & \cos\alpha & \sin\alpha & 0 & 0 \\
0 & 0 & 0 & -\sin\alpha & \cos\alpha & 0 & 0 \\
0 & 0 & 0 & 0 & 0 & 1 & 0
\end{bmatrix} .
$$

Die Zeilen 1, 2 und 4 bis 6 sind die Zeilen von $\mathbf{S}_a\mathbf{T}_a$ bzw. $\mathbf{T}_e$. Die dritte Zeile
($\varphi_a$) ist durch den Einheitsvektor auf $\Delta_G$ ersetzt. Für $\alpha = 0$ wird $\cos\alpha = 1$
und $\sin\alpha = 0$.

Im Programm heißt diese Matrix `transU` (aufgebaut in `initialisiereElementdaten`).

## Transformation der Steifigkeitsbeziehung

Weil $\mathbf{T}_U$ nicht orthogonal und im Allgemeinen nicht einmal quadratisch ist, leiten wir die
Transformation mit dem Prinzip der virtuellen Verschiebungen her. Die virtuelle Arbeit der Stabendgrößen muss in
beiden Beschreibungen gleich sein:

$$
\delta\boldsymbol{\Delta}^T\,\mathbf{F} = \delta\boldsymbol{\delta}^T\,\mathbf{f}
= \delta\boldsymbol{\Delta}^T\,\mathbf{T}_U^T\,\mathbf{f}
\quad\Rightarrow\quad \mathbf{F} = \mathbf{T}_U^T\,\mathbf{f} .
$$

Hier steht $\boldsymbol{\Delta}$ kurz für alle $6+n_G$ Freiheitsgrade des Stabes. Mit
$\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta} + \mathbf{p}$ ($\mathbf{p}$: Elementlasten in lokalen
Stabendgrößen) folgt

$$
\mathbf{F} = \underbrace{\mathbf{T}_U^T\,\mathbf{k}\,\mathbf{T}_U}_{\mathbf{K}_e}\,\boldsymbol{\Delta}
+ \underbrace{\mathbf{T}_U^T\,\mathbf{p}}_{\mathbf{P}_e} .
$$

Für den reinen Drehfall ($\mathbf{T}_U = \mathbf{T}$, orthogonal) ist das die bekannte Formel
$\mathbf{K}_e = \mathbf{T}^T\mathbf{k}\,\mathbf{T}$. Sie gilt aber auch mit starren Enden und Gelenken.

Im Programm: `berechneElementsteifigkeitsmatrix` (Matrix `estiffG`) und für die Lasten
`berechneElementlasten`. Die Gelenkfreiheitsgrade werden ganz normal mit in das Gesamtgleichungssystem
eingebaut, eine statische Kondensation findet nicht statt (Begründung in Abschnitt 5.7).

**Wie wirkt das Gelenk im Gleichungssystem?** Die Zeile des Gleichungssystems für einen Gelenkfreiheitsgrad lautet
$F_G = 0$ (keine äußere Last). $F_G$ ist nach $\mathbf{F} = \mathbf{T}_U^T\mathbf{f}$ genau die zugehörige
Stabendgröße des elastischen Stabes, bei einem Momentengelenk am Stabanfang also $M_a = 0$.

## Rücktransformation der Kräfte

Nach dem Lösen des Gleichungssystems sind die Knotenverschiebungen bekannt. Die Stabendverformungen folgen
direkt aus $\boldsymbol{\delta} = \mathbf{T}_U\,\boldsymbol{\Delta}$. Für die Kräfte berechnet d2beam zuerst
die Stabendkräfte im Knotensystem

$$
\mathbf{F} = \mathbf{K}_e\,\boldsymbol{\Delta} + \mathbf{P}_e
$$

und transformiert die sechs Knotenanteile dann in die lokalen Stabendgrößen am elastischen Stab. Die Gleichung
$\mathbf{F} = \mathbf{T}_U^T\mathbf{f}$ lässt sich dafür nicht einfach umkehren. Stattdessen nutzen wir das
Gleichgewicht am starren Ende.

![Bild 5.6: Links das starre Ende, rechts der Anfang des elastischen Stabes, jeweils mit den Kräften in lokalen Richtungen (Konvention II)](bilder/kraefte_starr){width=100%}

Zuerst werden die Knotenkräfte mit der orthogonalen Matrix $\mathbf{T}_a$ in die lokale Richtung gedreht. Am
starren Ende (Bild 5.6, links) greifen am Knoten die Kräfte $F_K$, $V_K$, $M_K$ an. $F_K$ und $V_K$ sind
die Knotenkräfte $F_{xa}$, $F_{za}$ aus Abschnitt 5.1, gedreht in Stabrichtung und quer dazu, und $M_K = M_{ya}$. Im Punkt $a$ ist das starre
Ende mit dem elastischen Stab verbunden. Auf den elastischen Stab wirken dort seine Stabendgrößen $F_a$,
$V_a$, $M_a$ in Konvention II (Bild 5.6, rechts), auf das starre Ende nach dem Prinzip actio = reactio dieselben
Kräfte mit umgekehrter Richtung. Kräftegleichgewicht und Momentengleichgewicht um den Punkt $a$
liefern

$$
F_a = F_K, \qquad V_a = V_K, \qquad M_a = M_K + \ell_a\, V_K .
$$

Am Stabende entsprechend $M_e = M_K - \ell_e\, V_K$. In Matrizenform ist das gerade die inverse transponierte
Matrix des starren Endes:

$$
\mathbf{f}_a = \mathbf{S}_a^{-T}\,\mathbf{T}_a\,\mathbf{F}_{K_a}, \qquad
\mathbf{S}_a^{-T} = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & \ell_a & 1 \end{bmatrix}, \qquad
\mathbf{S}_e^{-T} = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & -\ell_e & 1 \end{bmatrix} .
$$

Das folgt auch formal aus der virtuellen Arbeit am starren Ende: Aus
$\boldsymbol{\delta}_a = \mathbf{S}_a\boldsymbol{\delta}_K$ folgt $\mathbf{f}_K = \mathbf{S}_a^T\mathbf{f}_a$
und damit $\mathbf{f}_a = \mathbf{S}_a^{-T}\mathbf{f}_K$.

Die Matrix

$$
\mathbf{T}_{F} =
\begin{bmatrix} \mathbf{S}_a^{-T}\mathbf{T}_a & \mathbf{0} \\ \mathbf{0} & \mathbf{S}_e^{-T}\mathbf{T}_e \end{bmatrix}
$$

heißt im Programm `TfG2L`. Wichtig: Sie hängt **nicht** von den Gelenken ab und ist immer voll besetzt. Das
Gleichgewicht am starren Ende gilt unabhängig davon, welche Kraftkomponente im Gelenk freigegeben ist. Bei
einem Querkraftgelenk an einem schrägen Stab enthält z. B. die globale Kraft $F_x$ trotzdem einen Anteil der
Normalkraft, der bei der Rücktransformation gebraucht wird.

**Kontrolle Momentengelenk:** Die Spalte von $\mathbf{T}_U$ für $\Phi_a$ enthält nur noch den Eintrag
$-\ell_a$ in der Zeile von $w_a$. Damit ist $M_{K} = -\ell_a\,V_a$ und
$M_a = M_K + \ell_a V_a = 0$, wie es sein muss.

Zum Schluss werden die Vorzeichen am Stabanfang umgedreht (Konvention II → I, Abschnitt 2.3). Die Ergebnisse
stehen in `FL` und als Anfangswerte $N_L$, $V_L$, $M_L$ für die Zustandslinien zur Verfügung.

## Warum keine statische Kondensation?

In vielen Lehrbüchern und Programmen werden Gelenke anders behandelt: Die gelenkigen Stabendverformungen werden
auf Elementebene durch **statische Kondensation** eliminiert. Dazu teilt man die Stabendverformungen in die
verbleibenden ($r$) und die gelenkigen ($c$) auf. Aus der Gelenkbedingung $\mathbf{f}_c = \mathbf{0}$ folgt

$$
\mathbf{k}_{cr}\,\boldsymbol{\delta}_r + \mathbf{k}_{cc}\,\boldsymbol{\delta}_c + \mathbf{p}_c = \mathbf{0}
\quad\Rightarrow\quad
\boldsymbol{\delta}_c = -\mathbf{k}_{cc}^{-1}\left(\mathbf{k}_{cr}\,\boldsymbol{\delta}_r + \mathbf{p}_c\right)
$$

und damit die kondensierte Steifigkeitsmatrix und die kondensierten Lasten

$$
\mathbf{k}^* = \mathbf{k}_{rr} - \mathbf{k}_{rc}\,\mathbf{k}_{cc}^{-1}\,\mathbf{k}_{cr}, \qquad
\mathbf{p}^* = \mathbf{p}_r - \mathbf{k}_{rc}\,\mathbf{k}_{cc}^{-1}\,\mathbf{p}_c .
$$

Für Stäbe ohne starre Enden, nach Theorie I. Ordnung und linear gerechnet, liefern beide Wege dieselben
Ergebnisse. d2beam verwendet trotzdem die zusätzlichen Freiheitsgrade aus Abschnitt 5.4. Dafür gibt es vier
Gründe.

**1. Einfache Rückrechnung.** Bei der Kondensation fehlen nach dem Lösen die gelenkigen Stabendverformungen.
Sie müssen mit der obigen Formel für jeden Stab wiederhergestellt werden. Dafür muss jedes Element seine
Teilmatrizen $\mathbf{k}_{cc}$, $\mathbf{k}_{cr}$ und Lastanteile $\mathbf{p}_c$ aufbewahren, und je nach
Gelenkkombination ist die Aufteilung eine andere. Mit zusätzlichen Freiheitsgraden steht der Gelenkknick
direkt im Lösungsvektor. Die Rückrechnung $\boldsymbol{\delta} = \mathbf{T}_U\boldsymbol{\Delta}$,
$\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta} + \mathbf{p}$ ist für alle Stäbe gleich (Abschnitt 5.6).

**2. Knickeigenwerte bleiben ein lineares Eigenwertproblem.** Für $\alpha_{cr}$ (Kapitel 12) gehört zu jedem
Element die Matrix $\mathbf{k} + \alpha\,N\,\mathbf{k}_\sigma$. Dabei ist $\mathbf{k}_\sigma$ die geometrische
Steifigkeitsmatrix eines Elements für $N = 1$ (Abschnitt 11.2). Aus ihr entsteht die Gesamtmatrix
$\mathbf{K}_G$ des Systems (Kapitel 12). Streng genommen müsste man diese ganze Matrix
kondensieren:

$$
\mathbf{k}^*(\alpha) = \left(\mathbf{k}_{rr} + \alpha N \mathbf{k}_{\sigma,rr}\right)
- \left(\mathbf{k}_{rc} + \alpha N \mathbf{k}_{\sigma,rc}\right)
\left(\mathbf{k}_{cc} + \alpha N \mathbf{k}_{\sigma,cc}\right)^{-1}
\left(\mathbf{k}_{cr} + \alpha N \mathbf{k}_{\sigma,cr}\right) .
$$

Wegen der Inversen hängt $\mathbf{k}^*$ nicht mehr linear von $\alpha$ ab, das Eigenwertproblem ist nicht mehr
von der Form $(\mathbf{K} - \alpha\,\mathbf{K}_G)\,\boldsymbol{\phi} = \mathbf{0}$. Die übliche Abhilfe ist,
$\mathbf{k}_\sigma$ mit derselben Transformation wie $\mathbf{k}$ zu reduzieren. Damit wird für die gelenkigen
Verformungen der Zusammenhang aus Theorie I. Ordnung erzwungen. Das ist eine Ritz-Näherung: Der Knickeigenwert
wird **überschätzt**, also auf der unsicheren Seite. Mit zusätzlichen Freiheitsgraden werden $\mathbf{k}$ und
$\mathbf{k}_\sigma$ mit demselben $\mathbf{T}_U$ transformiert, und die Gelenkverdrehungen sind beim Knicken
frei. Das Eigenwertproblem bleibt linear und ist im Rahmen der Elementansätze exakt.

**Beispiel:** Eine Pendelstütze (Momentengelenke an beiden Enden, schubstarr) mit einem Element. Kondensiert
bleibt vom Biegeanteil nur die Starrkörperdrehung übrig. Die Pendelstütze kann dann selbst nicht knicken,
erfasst wird nur ihre abtreibende Wirkung auf das übrige System. Mit zusätzlichen Freiheitsgraden ergibt sich
mit einem Element $N_{cr} = 12\,EI/L^2$, also 22 % über der Eulerlast $\pi^2 EI/L^2$. Mit zwei Elementen
liegt der Wert noch 0,8 % darüber, mit vier Elementen 0,05 %.

**3. Massenmatrix in der Dynamik.** Für die Eigenfrequenzen (Kapitel 13) gilt dasselbe: Eine Massenmatrix lässt
sich nicht exakt kondensieren. Die Reduktion mit der Transformation der Steifigkeitsmatrix heißt
Guyan-Reduktion [6]. Sie überschätzt die Eigenfrequenzen. Mit zusätzlichen Freiheitsgraden geht die
konsistente Massenmatrix unverändert über $\mathbf{T}_U^T\,\mathbf{m}\,\mathbf{T}_U$ in das Gesamtsystem ein.

**4. Nichtlineare Berechnungen.** Bei Theorie II. Ordnung (Kapitel 11) ändert sich die Normalkraft $N$ in
jedem Iterationsschritt und damit auch $\mathbf{k} + N\,\mathbf{k}_\sigma$. Kondensierte Matrizen müssten in
jedem Schritt neu gebildet werden, und die Rückrechnung muss genau mit den Matrizen desselben Schritts
erfolgen. Sonst ist die Gelenkbedingung nicht mehr genau erfüllt, und das Gleichgewicht zwischen äußeren und
inneren Kräften im Abbruchkriterium (Abschnitt 11.3) passt nicht mehr zusammen. Mit zusätzlichen
Freiheitsgraden ist die Gelenkbedingung $F_G = 0$ eine gewöhnliche Zeile des Gesamtgleichungssystems und wird in
jedem Schritt mit erfüllt. Ein Gelenk, das erst während der Berechnung entsteht, oder eine Drehfeder statt
eines Gelenks ließe sich ebenso einfach einbauen: Die Feder verbindet dann nur den Gelenkfreiheitsgrad
$\Delta_G$ mit der Knotendrehung $\Phi_K$ (in d2beam derzeit nicht vorgesehen).

**Was kostet das?** Das Gesamtgleichungssystem wird um einen Freiheitsgrad je Gelenk größer, und die
Bandbreite wächst (Abschnitt 6.1). Für die Systemgrößen, für die d2beam gedacht ist, spielt beides keine
Rolle. Sind an einem Knoten alle Stäbe gelenkig angeschlossen und ist seine Drehung nicht gehalten, wird die
Steifigkeitsmatrix singulär. Das ist bei der Kondensation genauso und kein Nachteil der zusätzlichen
Freiheitsgrade.

Die einzelnen Bausteine dieses Kapitels sind bekannt: die Drehung, die kinematische Transformation der starren
Enden und die Kongruenztransformation $\mathbf{T}_U^T\,\mathbf{k}\,\mathbf{T}_U$ [1, 3, 7]. Die Gelenke als
zusätzliche Freiheitsgrade ohne Kondensation entsprechen mechanisch einer Knotenverdopplung. Der zweite Knoten
wird dabei aber nicht angelegt, sondern steckt in einer Zeile der Transformationsmatrix.

# Gesamtsystem und Ablauf der Berechnung

## Zuordnung der Freiheitsgrade

Jeder Knoten hat drei Freiheitsgrade (im Knotensystem). Gehaltene Freiheitsgrade erhalten keine
Gleichungsnummer. Für jedes Gelenk wird eine weitere Gleichungsnummer vergeben. Der Zuordnungsvektor `lm` eines
Stabes enthält für seine $6 + n_G$ Freiheitsgrade die Gleichungsnummern im Gesamtsystem (bzw. $-1$ für
gehaltene Freiheitsgrade).

Die Gleichungsnummern werden zuerst für alle Knoten vergeben (Knoten für Knoten, je $U$, $W$, $\Phi$). Die
zusätzlichen Freiheitsgrade der Gelenke werden erst danach beim Aufbau der Stäbe **am Ende angehängt**. In der
Gesamtsteifigkeitsmatrix stehen sie deshalb in den letzten Zeilen und Spalten. Ihre Kopplungen zu den
Knotenfreiheitsgraden des Stabes liegen dadurch zum Teil weit von der Hauptdiagonalen entfernt, die Matrix hat
also keine kleine Bandbreite mehr. Das spielt in d2beam keine Rolle: Das Gleichungssystem wird immer mit der
vollständigen Matrix mit dem Cholesky-Verfahren gelöst. Für Systeme in der Größe, für die die App gedacht ist,
ist das weder ein Zeit- noch ein Speicherproblem. Ein Programm, das nur das Band der Matrix speichert,
müsste die Gleichungen dagegen umnummerieren, damit die Gelenkfreiheitsgrade neben den
Freiheitsgraden ihres Knotens liegen. Ein Skyline-Löser (Profilspeicherung) mildert das Problem schon ohne
Umnummerierung: Lang werden nur die Spalten der Gelenkfreiheitsgrade, die übrigen Spalten bleiben kurz. Die
langen Gelenkspalten kosten bei der Zerlegung aber weiterhin Rechenzeit. Beseitigt ist das Problem erst, wenn
jeder Gelenkfreiheitsgrad seine Gleichungsnummer direkt nach den Freiheitsgraden seines Knotens erhält oder
alle Gleichungen automatisch umnummeriert werden (z. B. mit dem Reverse-Cuthill-McKee-Verfahren).

## Zusammenbau der Gesamtsteifigkeitsmatrix

Die Stäbe sind über die Knoten miteinander verbunden. Für den Zusammenbau braucht man nur zwei Dinge:

- **Gleichgewicht:** An jedem Knoten gelten $\Sigma H = 0$, $\Sigma V = 0$ und $\Sigma M = 0$ (im
  Knotensystem), für jeden Gelenkfreiheitsgrad außerdem $F_G = 0$.
- **Verträglichkeit:** Jedes Stabende macht die Verschiebungen seines Knotens mit.

Virtuelle Arbeit oder Inzidenzmatrizen führen zum selben Ergebnis, machen es aber umständlicher.

**Gleichgewicht.** Schneidet man einen Knoten frei, wirken auf ihn die Knotenlast und von jedem
angeschlossenen Stab dessen Stabendkraft mit umgekehrtem Vorzeichen (actio = reactio). Die Gleichung mit der
Nummer $n$ lautet deshalb

$$
\sum_e F^e_i = P_n .
$$

Summiert wird über alle Stäbe $e$ und deren Stabendkräfte $i$ mit $\mathrm{lm}_e[i] = n$.

**Verträglichkeit.** Die Stabendverschiebung $j$ des Stabes $e$ ist die Knotenverschiebung mit der Nummer
$\mathrm{lm}_e[j]$: $\Delta^e_j = \Delta_{\mathrm{lm}_e[j]}$.

**Einsetzen.** Mit der Steifigkeitsbeziehung des Stabes
$F^e_i = \sum_j K_e[i][j]\,\Delta^e_j + P_e[i]$ (Abschnitt 5.5) wird aus dem Gleichgewicht

$$
\sum_e \sum_j K_e[i][j]\;\Delta_{\mathrm{lm}_e[j]} \;=\; P_n - \sum_e P_e[i] .
$$

Daran lässt sich der Einbau direkt ablesen: Der Eintrag $K_e[i][j]$ steht in der Gesamtsteifigkeitsmatrix
in **Zeile** $\mathrm{lm}[i]$ und **Spalte** $\mathrm{lm}[j]$. Die Elementlast $P_e[i]$ wird in Zeile
$\mathrm{lm}[i]$ vom Lastvektor abgezogen. Der eine Vektor `lm` beantwortet also zwei Fragen:

- **Zeile = Gleichgewicht:** In welche Gleichgewichtsbedingung gehört die Stabendkraft $i$? In Gleichung
  $\mathrm{lm}[i]$.
- **Spalte = Verträglichkeit:** Welche Knotenverschiebung ist die Stabendverschiebung $j$? Die Unbekannte
  $\mathrm{lm}[j]$.

Dass für beides dieselbe Zahl gilt, ist kein Zufall: Stabendkraft $i$ und Stabendverschiebung $i$ gehören
zur selben Richtung am selben Knoten.

![Bild 6.1: Einbau der Elementsteifigkeitsmatrix eines Fachwerkstabes über den Inzidenzvektor `lm`](bilder/inzidenz){width=100%}

**Beispiel (Bild 6.1).** Ein Fachwerkstab verbindet einen freien Knoten mit den Gleichungsnummern 6 und 7
mit einem vertikal gehaltenen Knoten, der nur die Gleichungsnummer 9 hat. Zum Rechnen von Hand zählen wir die
Gleichungen hier ab 1 und geben einem gehaltenen Freiheitsgrad die 0. Im Programm beginnt die Zählung bei 0,
gehaltene Freiheitsgrade erhalten −1 (Abschnitt 6.1). Mit $\mathrm{lm} = [6, 7, 9, 0]$ landet zum Beispiel
der Eintrag $K_e[1][3]$ (Zeile $F_{xa}$, Spalte $U_e$) auf dem Platz $(6, 9)$ der Gesamtsteifigkeitsmatrix.

- Zeile 4 ($F_{ze}$) entfällt. Für den gehaltenen Freiheitsgrad gibt es keine Gleichung. Die Kraft geht in
  das Lager und wird nach dem Lösen als Auflagerkraft berechnet (Abschnitt 6.3, Schritt 7).
- Spalte 4 ($W_e$) entfällt, weil $W_e = 0$ ist und nichts beiträgt. Vorgegebene Lagerverschiebungen
  werden als Elementlasten berücksichtigt (Abschnitt 7.8).
- Stoßen an einem Knoten mehrere Stäbe zusammen, schreiben alle in dieselben Zeilen. Das „+=“ in der
  Schleife unten ist genau die Summe im Knotengleichgewicht.

**Im Programm** ist der Zusammenbau deshalb eine doppelte Schleife über die Zeilen und Spalten der
Elementmatrix (`addiereElementsteifigkeitmatrix` in `timoshenko_beam.ts`, die Lasten in `rechnen.ts`):

```typescript
for (let i = 0; i < neqe; i++) {          // Zeilen von Ke: Gleichgewicht
    const lmi = lm[i]
    if (lmi < 0) continue                 // gehalten: keine Gleichung
    R[lmi] -= Pe[i]                       // Elementlasten
    for (let j = 0; j < neqe; j++) {      // Spalten von Ke: Verträglichkeit
        const lmj = lm[j]
        if (lmj >= 0) K[lmi][lmj] += Ke[i][j]
    }
}
```

Dazu noch einige Hinweise:

- **Gelenke** brauchen keine Sonderbehandlung. Der Vektor `lm` hat dann $6 + n_G$ Einträge, und die
  Zeile eines Gelenkfreiheitsgrades ist einfach eine weitere Gleichgewichtsbedingung.
- Weil Zeilen und Spalten mit demselben `lm` einsortiert werden, bleibt die Gesamtsteifigkeitsmatrix
  **symmetrisch**, wenn die Elementmatrizen symmetrisch sind.
- Dieselbe Schleife baut auch die geometrische Matrix $\mathbf{K}_G$ (Kapitel 12) und die Massenmatrix
  $\mathbf{M}$ (Kapitel 13) zusammen.
- **Formal** schreibt man den Zusammenbau oft als
  $\mathbf{K} = \sum_e \mathbf{A}_e^T\,\mathbf{K}_e\,\mathbf{A}_e$. Dabei ist $\mathbf{A}_e$ eine Boolesche
  Matrix, die in Zeile $j$ genau eine 1 in Spalte $\mathrm{lm}[j]$ hat. $\mathbf{A}_e$ beschreibt die
  Verträglichkeit, $\mathbf{A}_e^T$ das Gleichgewicht, wie $\mathbf{T}_U$ und $\mathbf{T}_U^T$ in
  Abschnitt 5.5. Der Vektor `lm` ist nur die kompakte Form von $\mathbf{A}_e$. Im Programm wird
  $\mathbf{A}_e$ nie aufgebaut.

## Ablauf

1. Daten einlesen (Knoten, Stäbe, Lager, Lasten).
2. Für jeden Stab: $\mathbf{k}$ im lokalen System, $\mathbf{T}_U$ und $\mathbf{T}_F$ aufbauen,
   $\mathbf{K}_e = \mathbf{T}_U^T\mathbf{k}\,\mathbf{T}_U$ und $\mathbf{P}_e = \mathbf{T}_U^T\mathbf{p}$.
3. Gesamtsteifigkeitsmatrix $\mathbf{K}_g = \sum \mathbf{K}_e$ (Einbau über `lm`, Abschnitt 6.2).
4. Lastvektor $\mathbf{R}_g = \sum \mathbf{P} - \sum \mathbf{P}_e$ (Knotenlasten minus Elementlasten).
5. Gleichungssystem $\mathbf{K}_g\,\boldsymbol{\Delta}_g = \mathbf{R}_g$ lösen.
6. Für jeden Stab: $\mathbf{F} = \mathbf{K}_e\,\boldsymbol{\Delta} + \mathbf{P}_e$, lokale Stabendgrößen
   $\mathbf{f} = \mathbf{T}_F\,\mathbf{F}$, Stabendverformungen $\boldsymbol{\delta} = \mathbf{T}_U\boldsymbol{\Delta}$.
7. Lagerkräfte aus dem Knotengleichgewicht: $\mathbf{A}_j = -\sum \mathbf{F} + \sum \mathbf{P}_j$
   (im Knotensystem, bei gedrehten Lagern also in $x'$, $z'$).
8. Schnittgrößen und Verformungen entlang der Stabachse (Kapitel 9).

## Matrizen in der App ansehen

Im Tab **Pro** kann man sich mit „Gleichungssystem darstellen“ die Elementmatrizen und die
Gesamtsteifigkeitsbeziehung $\mathbf{K}_g\,\boldsymbol{\Delta}_g = \mathbf{R}_g$ anzeigen lassen und ausdrucken.
Damit nicht für alle Lastfälle und Kombinationen alle Matrizen gespeichert werden müssen, wird nur der
**letzte Rechengang** angezeigt. Zum Nachvollziehen von Hand rechnet man deshalb am besten nur einen Lastfall
oder eine Kombination. Dort sieht man auch die Gelenkfreiheitsgrade am Ende der Gesamtsteifigkeitsmatrix.

# Elementlasten

## Grundgedanke

Lasten, die zwischen den Knoten auf einen Stab wirken, werden im Weggrößenverfahren über
**Volleinspanngrößen** berücksichtigt: Man hält beide Stabenden fest
($\boldsymbol{\delta} = \mathbf{0}$) und bestimmt die Stabendgrößen, die die Last dann hervorruft. Das ist der
Lastvektor $\mathbf{p}$ in

$$
\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta} + \mathbf{p} .
$$

$\mathbf{p}$ wird in Konvention II angegeben (im Programm `eload[].re`) und wie in Abschnitt 5.5 mit
$\mathbf{P}_e = \mathbf{T}_U^T\,\mathbf{p}$ in das Knotensystem transformiert (`eload[].el_r`). Im
Gesamtsystem steht $\mathbf{P}_e$ mit negativem Vorzeichen auf der rechten Seite.

Für die Zustandslinien (Kapitel 9) braucht man zusätzlich den Verlauf der Verformungen im eingespannten Stab,
die **Partikulärlösung**. Auch sie wird hier hergeleitet.

Alle Lasten beziehen sich auf den elastischen Stab ($0 \le x \le L$). Auf den starren Enden gibt es keine
Elementlasten.

## Lastarten der Streckenlast

![Bild 7.1: Die fünf Arten der Trapezstreckenlast](bilder/lastarten){width=100%}

Bei den Projektionslasten (Art 2 und 4) ist die Last wie üblich über bzw. neben dem Stab auf der
Projektionslänge dargestellt. In der App werden diese Lasten aus Platzgründen in Stabmitte gezeichnet.

Die Streckenlast verläuft linear von $p_a$ am Stabanfang bis $p_e$ am Stabende. Sie wird zuerst in eine
Querlast $q$ (Richtung $z_L$) und eine Längslast $n$ (Richtung $x_L$) zerlegt, jeweils bezogen auf die
Stablänge:

| Art | Richtung und Bezugslänge | $q$ (quer) | $n$ (längs) |
|:---:|:---|:---:|:---:|
| 0 | senkrecht auf den Stab | $p$ | $0$ |
| 1 | global $z$, je m Stablänge | $p\cos\alpha$ | $p\sin\alpha$ |
| 2 | global $z$, je m Grundrissprojektion | $p\cos^2\alpha$ | $p\sin\alpha\cos\alpha$ |
| 3 | global $x$, je m Stablänge | $-p\sin\alpha$ | $p\cos\alpha$ |
| 4 | global $x$, je m Projektion auf die $z$-Achse | $-p\sin^2\alpha$ | $p\sin\alpha\cos\alpha$ |

Bei den Projektionslasten (Art 2 und 4) wird die Last zuerst mit dem Verhältnis Projektionslänge zu Stablänge
($L_x/L_0 = \cos\alpha$ bzw. $L_z/L_0 = \sin\alpha$) auf die Stablänge umgerechnet. Das **Eigengewicht**
wird automatisch als Last der Art 1 mit $p = \gamma \cdot A$ angesetzt.

## Querlast (Trapezlast)

Für die Querlast $q(x) = q_a + m_q\,x$ mit $m_q = (q_e - q_a)/L$ liefern die Gleichungen aus Kapitel 3

$$
\begin{aligned}
V(x) &= -q_a\,x - m_q\,\frac{x^2}{2} + C_1 , \\
M(x) &= -q_a\,\frac{x^2}{2} - m_q\,\frac{x^3}{6} + C_1\,x + C_2 , \\
E I_y\,\beta(x) &= q_a\,\frac{x^3}{6} + m_q\,\frac{x^4}{24} - C_1\,\frac{x^2}{2} - C_2\,x + E I_y\, C_3 , \\
E I_y\,w(x) &= q_a\,\frac{x^4}{24} + m_q\,\frac{x^5}{120} - C_1\,\frac{x^3}{6} - C_2\,\frac{x^2}{2} \\
  &\quad + \eta\left( -q_a\,\frac{x^2}{2} - m_q\,\frac{x^3}{6} + C_1\,x \right) + E I_y\,(C_3\,x + C_4) .
\end{aligned}
$$

Beim beidseitig eingespannten Stab ist $w(0) = \beta(0) = 0$, also $C_3 = C_4 = 0$. Aus $w(L) = \beta(L) = 0$
folgen $C_1$ und $C_2$. Sie sind nichts anderes als Querkraft und Moment am Stabanfang des eingespannten
Stabes: $C_1 = V(0)$, $C_2 = M(0)$. Mit dem Schubparameter $\psi$ aus Abschnitt 4.1 lauten die
Volleinspanngrößen

$$
\begin{aligned}
V_a &= -\frac{L}{60}\Big[ (20+\psi)\, q_a + (10-\psi)\, q_e \Big], &
M_a &= \frac{L^2}{120}\Big[ (5+\psi)\, q_a + (5-\psi)\, q_e \Big], \\
V_e &= -\frac{L}{60}\Big[ (10-\psi)\, q_a + (20+\psi)\, q_e \Big], &
M_e &= -\frac{L^2}{120}\Big[ (5-\psi)\, q_a + (5+\psi)\, q_e \Big],
\end{aligned}
$$

und $C_1 = -V_a$, $C_2 = -M_a$.

**Kontrollen:**

- Gleichlast ($q_a = q_e = q$): $V_a = V_e = -qL/2$, $M_a = -M_e = qL^2/12$, unabhängig von der
  Schubverformung.
- Schubstarr ($\psi = 1$): $V_a = -L(7q_a + 3q_e)/20$, $M_a = L^2(3q_a + 2q_e)/60$, die bekannten Werte
  aus den Tabellenwerken.

Im Programm: `berechneElementlasten`, Arten 0 bis 4 (Volleinspanngrößen und $C_1$, $C_2$ für die
Zustandslinien).

## Längslast

Für die Längslast $n(x) = n_a + (n_e - n_a)\,x/L$ folgt aus $EA\,u'' = -n$ mit $u(0) = u(L) = 0$

$$
F_a = -\frac{L}{6}\,(2 n_a + n_e), \qquad F_e = -\frac{L}{6}\,(n_a + 2 n_e)
$$

und die Partikulärlösung

$$
u_p(x) = \frac{x\,(L-x)}{6\,EA\,L}\Big[ (2L - x)\, n_a + (L + x)\, n_e \Big] .
$$

Bei konstanter Längslast ist $u_p = n\,x\,(L-x)/(2EA)$.

## Temperatur

Ein linear über die Querschnittshöhe veränderlicher Temperaturverlauf mit $T_o$ am oberen und $T_u$ am unteren
Rand bewirkt eine Dehnung der Schwerachse und eine Krümmung:

$$
\varepsilon_T = \alpha_T\,T_s, \quad T_s = T_o + (T_u - T_o)\,\frac{z_{so}}{h}, \qquad
\kappa_T = \alpha_T\,\frac{T_u - T_o}{h} .
$$

$z_{so}$ ist der Abstand des Schwerpunkts vom oberen Rand. Im eingespannten Stab sind die Verformungen null,
also $u' = N/EA + \varepsilon_T = 0$ und $\beta' = -M/EI_y - \kappa_T = 0$:

$$
F_a = -F_e = EA\,\varepsilon_T, \qquad M_a = -M_e = EI_y\,\kappa_T, \qquad V_a = V_e = 0 .
$$

Weil keine Querkraft entsteht, hat die Schubverformung keinen Einfluss. Die Partikulärlösung ist null.

## Einzellast und Einzelmoment im Feld

![Bild 7.2: Einzellast und Einzelmoment am beidseitig eingespannten Stab](bilder/einzellast){width=70%}

Eine Einzellast $P$ in Richtung $z_L$ und ein Einzelmoment $M$ (positiv entgegen dem Uhrzeigersinn) greifen an
der Stelle $x_P$ an. Die Lösung setzt sich aus zwei Bereichen zusammen, die bei $x_P$ stetig ($w$, $\beta$)
aneinander anschließen. Mit $\alpha_P = L^3 + 12\,\eta\,L$ erhält man

$$
\begin{aligned}
V_a &= -\frac{P}{\alpha_P}\Big[ L^3 - 3L\,x_P^2 + 2x_P^3 + 12\,\eta\,(L - x_P) \Big]
       - \frac{6\,M}{\alpha_P}\,x_P\,(L - x_P) , \\
M_a &= \frac{P}{\alpha_P}\,x_P\,(L - x_P)\Big[ L\,(L - x_P) + 6\,\eta \Big]
       - \frac{M}{\alpha_P}\Big[ L^3 - 4L^2 x_P + 3L\,x_P^2 + 12\,\eta\,(L - x_P) \Big] ,
\end{aligned}
$$

und aus dem Gleichgewicht des ganzen Stabes

$$
V_e = -V_a - P, \qquad M_e = V_e\,L + P\,x_P - M_a - M .
$$

Für $\eta = 0$ ergeben sich die bekannten Werte, z. B. $M_a = P\,x_P\,(L - x_P)^2/L^2$.

Für die Zustandslinien werden zusätzlich Durchbiegung $w_P$ und Drehwinkel $\varphi_P$ des eingespannten
Stabes am Lastangriffspunkt gebraucht (`CwP`, `CphiP`, `CwM`, `CphiM` im Programm). Die Partikulärlösung
besteht dann aus zwei eingespannten Teilstäben $[0, x_P]$ und $[x_P, L]$, deren gemeinsames Ende sich um
$w_P$, $\varphi_P$ verformt; sie wird mit den Ansatzfunktionen aus Abschnitt 4.4 für die Teillängen
berechnet.

**Hinweis:** Seit der Elementteilung (Kapitel 8) wirken Einzellasten im Inneren eines Stabes als Knotenlasten
auf einen Zwischenknoten. Als Elementlast bleiben sie nur am Rand des elastischen Bereichs ($x_P = 0$ oder
$x_P = L$) erhalten, siehe Abschnitt 8.3.

## Vorspannung und Spannschloss

Eine zentrische Vorspannung $\sigma_V$ und ein Spannschloss, das den Stab um $\delta_s$ verkürzt, erzeugen im
beidseitig festgehaltenen Stab die Normalkraft $N_0 = \sigma_V A$ bzw. $N_0 = EA\,\delta_s/L$ (Zug).
Damit ist

$$
F_a = -N_0, \qquad F_e = N_0 .
$$

**Was bedeutet $\sigma_V$?** Bild 7.3 zeigt drei Zustände eines vorgespannten Stahlstabes, z. B. einer
Zugstange:

1. Der Stab ist spannungslos.
2. Er wird um $\varepsilon_V = \sigma_V/E$ vorgedehnt und in diesem Zustand an die Knoten angeschlossen. Hier
   beginnt die Berechnung, die Dehnung aus der Berechnung ist $\varepsilon_t = 0$.
3. Im System geben die Knoten nach. Der Stab verkürzt sich ($\varepsilon_t < 0$), und die Spannung fällt unter
   $\sigma_V$.

![Bild 7.3: Drei Zustände eines vorgespannten Stabes](bilder/vorspannung_zustaende){width=90%}

Bild 7.4 zeigt dieselben drei Zustände im $\sigma$-$\varepsilon$-Diagramm. Die rote Gerade ist das
Werkstoffgesetz vom spannungslosen Zustand aus. Auf der Abszisse steht die **spannungswirksame** Dehnung
$\varepsilon_g = \varepsilon_V + \varepsilon_t - \varepsilon_0$. Eine spannungsfreie Dehnung $\varepsilon_0$, z. B.
aus Temperatur, gehört nicht dazu. Die Berechnung arbeitet im verschobenen Achsenkreuz mit dem Ursprung im
Punkt 2:

$$
\sigma - \sigma_V = E\,\big(\varepsilon_t - \varepsilon_0\big) .
$$

Das ist das Werkstoffgesetz aus Abschnitt 4.2.

![Bild 7.4: Werkstoffgesetz mit Vorspannung. Die Berechnung beginnt im Punkt 2.](bilder/sigma_epsilon){width=85%}

Zwei Grenzfälle machen das anschaulich:

- **Starre Umgebung:** Die Knoten bewegen sich nicht, also $\varepsilon_t = 0$ und $\sigma = \sigma_V$. Das ist
  genau die Volleinspanngröße $N_0 = \sigma_V A$ von oben.
- **Frei verschieblicher Stab** (statisch bestimmt gelagert, ohne $\varepsilon_0$): Die Normalkraft ist null,
  der Stab verkürzt sich um $\varepsilon_t = -\varepsilon_V$, und der Zustand liegt wieder im Punkt 1.

Jedes reale System liegt dazwischen. Der Unterschied $\sigma_V - \sigma$ ist der elastische Spannkraftverlust.
$\sigma_V$ ist also die Spannung zu Beginn der Berechnung, nicht das Ergebnis. Für das Spannschloss gilt
dasselbe mit $\varepsilon_V = \delta_s/L$.

**Spannbett.** Ein Spannstahl, der im Spannbett gegen die Widerlager vorgespannt ist, befindet sich im
Zustand 2. Bei einem Spannbetonfertigteil ist aber nur der Spannstahl vorgedehnt, nach dem Lösen der
Verankerung wird der Beton gedrückt. Ein einzelner Stab mit $\sigma_V$ auf dem ganzen Querschnitt und nur einem
E-Modul beschreibt das nur vereinfacht. Das Bild des vorgespannten Stahlstabes trifft dagegen genau, was
d2beam rechnet.

## Vorgegebene Knotenverformungen

Eine vorgegebene Verschiebung oder Verdrehung eines gehaltenen Knotens (z. B. eine Lagersenkung) wird als
Elementlast der angeschlossenen Stäbe behandelt. Aus den vorgegebenen Knotenwerten wird mit den Zeilen von
$\mathbf{T}_U$ der lokale Verformungsvektor $\boldsymbol{\delta}_0$ gebildet, und es ist

$$
\mathbf{p} = \mathbf{k}\,\boldsymbol{\delta}_0 .
$$

Bei Theorie II. Ordnung steht hier die Matrix einschließlich des geometrischen Anteils. In den
Zustandslinien wird $\boldsymbol{\delta}_0$ zu den Stabendverformungen addiert.

Im Gleichungssystem wird der vorgegebene Freiheitsgrad festgehalten (Zeile und Spalte gestrichen). Die Kraft, die
nötig ist, um ihn auf dem vorgegebenen Wert zu halten, gibt d2beam als „erforderliche Knotenkraft“ aus. Eine
Vorgabe darf auch an einem Knoten ohne Lager stehen; sie gilt nur in Kombinationen, die ihren Lastfall enthalten.

# Elementteilung

## Warum teilen?

Ein Timoshenko-Element mit den Ansatzfunktionen aus Abschnitt 4.4 liefert für die Lasten aus Kapitel 7 die
**exakte** Lösung der Stabtheorie I. Ordnung. Ein Element je Stab genügt dann. Bei der Bettung (Kapitel 10),
bei Theorie II. Ordnung und in der Dynamik sind die Ansatzfunktionen dagegen nur Näherungen. Die Genauigkeit
lässt sich verbessern, indem man den Stab in mehrere Elemente teilt.

d2beam unterscheidet deshalb zwischen dem **Stab**, wie du ihn eingibst, und den **finiten Elementen**, mit
denen gerechnet wird. Bei der Eingabe gibst du je Stab eine Zielteilung $n_{Teil}$ an (Vorgabe 1).

## Teilungspunkte

Der elastische Bereich $0 \le x \le L$ wird so geteilt (`stab_teilen` in `cad_netz.ts`):

1. **Feste Punkte** sind die Stabenden, die Angriffspunkte der Einzellasten und die Grenzen von
   Teilstreckenlasten.
2. Liegen zwei feste Punkte näher als eine Fangtoleranz beieinander, werden sie zusammengefasst. Einzellasten
   haben dabei Vorrang. Die Ausgabe meldet zusammengefasste Punkte.
3. Jeder Abschnitt zwischen zwei festen Punkten wird gleichmäßig so geteilt, dass die Elemente höchstens etwa
   $L/n_{Teil}$ lang sind.

An jedem inneren Teilungspunkt entsteht ein neuer Knoten. Starre Enden und Gelenke des Stabes gehören nur zum
ersten bzw. letzten Element.

## Lasten bei der Teilung

- **Streckenlasten** werden auf alle Elemente verteilt, die im Lastbereich liegen. Anfangs- und Endwert je
  Element werden linear interpoliert. Wird die Grenze einer Teilstreckenlast auf einen benachbarten Punkt
  gefangen, wird die Last so skaliert, dass die Resultierende erhalten bleibt.
- **Einzellasten im Inneren** werden zu Knotenlasten am entsprechenden Zwischenknoten (Kraftkomponenten in
  $x$, $z$ und Moment).
- **Einzellasten am Rand des elastischen Bereichs** ($x_P = 0$ oder $x_P = L$) bleiben Elementlasten
  (Abschnitt 7.6): Queranteil und Moment wirken so auf der Stabseite eines eventuellen Gelenks und mit dem
  Hebelarm des starren Endes. Der Längsanteil wird als Knotenlast am Endknoten angesetzt, weil der starre Arm in
  Stabrichtung liegt. Bei einem Normalkraftgelenk an diesem Ende ist ein Längsanteil nicht möglich.
- **Temperatur** und **Vorspannung** wirken auf alle Elemente, ein **Spannschloss** nur auf das mittlere.

# Schnittgrößen und Verformungen entlang des Stabes

## Überlagerung

Nach der Lösung des Gleichungssystems sind für jedes Element die Stabendverformungen
$\boldsymbol{\delta}$ und die Stabendgrößen $\mathbf{f}$ bekannt (Abschnitt 5.6). Die Zustandslinien setzen
sich aus zwei Anteilen zusammen:

1. dem **homogenen Anteil** aus den Stabendverformungen, berechnet mit den Ansatzfunktionen
   (Abschnitt 4.4), und
2. dem **Partikulärteil** der Elementlasten am beidseitig eingespannten Stab (Kapitel 7).

Für die Schnittgrößen ist es einfacher, vom Stabanfang aus mit dem Gleichgewicht zu rechnen. Mit den
Stabendgrößen am Stabanfang in Konvention I ($N_L = -F_a$, $V_L = -V_a$, $M_L = -M_a$) gilt
(Programm: `berechneElementSchnittgroessen`):

$$
\begin{aligned}
N(x) &= N_L - n_a\,x - (n_e - n_a)\,\frac{x^2}{2L} , \\
V(x) &= V_L - q_a\,x - (q_e - q_a)\,\frac{x^2}{2L} , \\
M(x) &= M_L + V_L\,x - q_a\,\frac{x^2}{2} - (q_e - q_a)\,\frac{x^3}{6L} .
\end{aligned}
$$

Hinter einer Einzellast ($x > x_P$) kommen $-P$ in $V$ und $-M - P\,(x - x_P)$ in $M$ hinzu. An der Stelle
$x_P$ legt d2beam deshalb zwei Ausgabepunkte direkt hintereinander, um den Sprung darzustellen.

## Verformungen

Die Verformungen entlang des Stabes sind

$$
\begin{aligned}
u(x) &= \left(1 - \frac{x}{L}\right) u_a + \frac{x}{L}\,u_e + u_p(x) , \\
w(x) &= \mathbf{N}_w(x)\,\boldsymbol{\delta}_b + w_p(x) , \\
\beta(x) &= -\mathbf{N}_\varphi(x)\,\boldsymbol{\delta}_b + \beta_p(x) .
\end{aligned}
$$

$w_p$ und $\beta_p$ sind die Ausdrücke aus Abschnitt 7.3 mit $C_3 = C_4 = 0$, $u_p$ ist die Partikulärlösung
der Längslast aus Abschnitt 7.4. Ausgegeben wird die Querschnittsdrehung $\beta$ (positiv im Uhrzeigersinn).
Weil die Ansatzfunktionen für den unbelasteten Timoshenko-Stab exakt sind, sind die Zustandslinien für
Theorie I. Ordnung ohne Bettung **exakt**.

## Starre Enden

![Bild 9.1: Momentenlinie über starre Enden und elastischen Stab](bilder/starr_momente){width=80%}

Auf den starren Enden wirken keine Lasten. Normal- und Querkraft sind dort konstant und gleich den Werten am
Rand des elastischen Bereichs, das Moment verläuft linear (`sg_starre_enden` in `grafik.ts`):

$$
M_{K_a} = M(0) - V(0)\,\ell_a, \qquad M_{K_e} = M(L) + V(L)\,\ell_e .
$$

Die Verformungen der starren Enden sind Starrkörperbewegungen der Knoten.

# Elastische Bettung

## Differentialgleichung

![Bild 10.1: Stab auf elastischer Bettung](bilder/bettung){width=70%}

Bei der Bettung nach Winkler ist die Bettungspressung proportional zur Durchbiegung. Je Meter Stablänge
wirkt die Rückstellkraft $-k_0\,w$, wobei $k_0$ in kN/m² der Bettungsmodul mal der Breite des Stabes ist
(z. B. $k_0 = k_s \cdot b$ für einen Streifenfundament-Balken). Die Gleichgewichtsbedingung lautet damit

$$
\frac{dV}{dx} = -q(x) + k_0\,w(x) .
$$

Die Bettung wirkt nur quer zur Stabachse.

## Bettungsmatrix

Die Arbeit der Bettungskräfte bei einer virtuellen Verschiebung
$\delta w = \mathbf{N}_w\,\delta\boldsymbol{\delta}_b$ führt auf die zusätzliche Steifigkeitsmatrix

$$
\mathbf{k}_B = k_0 \int_0^L \mathbf{N}_w^T\,\mathbf{N}_w\,dx ,
$$

die zur Biegesteifigkeitsmatrix addiert wird. Mit den Timoshenko-Ansatzfunktionen und dem
Schubparameter $\psi$ aus Abschnitt 4.1 erhält man für die Freiheitsgrade $w_a, \varphi_a, w_e, \varphi_e$ (Indizes 1 bis 4,
die Matrix ist symmetrisch):

$$
\begin{aligned}
k_{B,11} = k_{B,33} &= k_0\,\psi^2\,\frac{13L^4 + 294\,\eta L^2 + 1680\,\eta^2}{35\,L^3} , \\
k_{B,12} = -k_{B,34} &= -k_0\,\psi^2\,\frac{11L^4 + 231\,\eta L^2 + 1260\,\eta^2}{210\,L^2} , \\
k_{B,13} &= k_0\,\psi^2\,\frac{9L^4 + 252\,\eta L^2 + 1680\,\eta^2}{70\,L^3} , \\
k_{B,14} = -k_{B,23} &= k_0\,\psi^2\,\frac{13L^4 + 378\,\eta L^2 + 2520\,\eta^2}{420\,L^2} , \\
k_{B,22} = k_{B,44} &= k_0\,\psi^2\,\frac{L^4 + 21\,\eta L^2 + 126\,\eta^2}{105\,L} , \\
k_{B,24} &= -k_0\,\psi^2\,\frac{L^4 + 28\,\eta L^2 + 168\,\eta^2}{140\,L} .
\end{aligned}
$$

Schubstarr ($\eta = 0$) ist das die bekannte konsistente Matrix
$\frac{k_0 L}{420}\left[\begin{smallmatrix} 156 & -22L & 54 & 13L \\ & 4L^2 & -13L & -3L^2 \\ & & 156 & 22L \\ & & & 4L^2 \end{smallmatrix}\right]$
(mit $\varphi = -w'$). Im Programm: `berechneLokaleElementsteifigkeitmatrix`, Abschnitt `k_0 > 0`.

## Zustandslinien mit Bettung

Die Bettungskraft wird mit derselben Näherung $w_h(x) = \mathbf{N}_w(x)\,\boldsymbol{\delta}_b$ wie in der
Bettungsmatrix über den Stab integriert. Zu Querkraft und Moment aus Abschnitt 9.1 kommen

$$
\Delta V(x) = k_0 \int_0^x w_h(s)\,ds, \qquad
\Delta M(x) = k_0 \int_0^x w_h(s)\,(x - s)\,ds
$$

hinzu. So passen $V$ und $M$ am Stabende genau zu den Stabendgrößen. Die ausgegebene Bettungspressung ist
$p_B(x) = -k_0\,w(x)$.

## Genauigkeit und Elementteilung

Die Ansatzfunktionen sind für den gebetteten Stab nicht mehr exakt. Maßgebend für die Güte ist das Verhältnis
der Elementlänge $\ell_{el}$ zur **charakteristischen Länge**

$$
L_c = \sqrt[4]{\frac{4\,E I_y}{k_0}} .
$$

Die folgende Tabelle zeigt einen frei liegenden Balken ($L = 10$ m, $EI = 10^5$ kNm², $k_0 = 5\cdot10^4$ kN/m²,
$L_c = 1{,}68$ m) mit einer Einzellast $P = 500$ kN in Feldmitte. Verglichen werden Durchbiegung und Moment in
Feldmitte mit der exakten Lösung der Differentialgleichung (Skript `bettung_konvergenz.py`):

| Elemente | $\ell_{el}/L_c$ | $w$ [mm] | Fehler | $M$ [kNm] | Fehler |
|:---:|:---:|:---:|:---:|:---:|:---:|
| 2 | 2,97 | 2,575 | −14,9 % | 220,4 | +5,2 % |
| 4 | 1,49 | 2,966 | −1,9 % | 209,0 | −0,3 % |
| 6 | 0,99 | 3,012 | −0,4 % | 209,3 | −0,1 % |
| 8 | 0,74 | 3,020 | −0,1 % | 209,5 | 0,0 % |
| exakt | | 3,024 | | 209,6 | |

**Empfehlung:** Wähle die Zielteilung so, dass die Elemente nicht länger als die charakteristische Länge
sind ($\ell_{el} \le L_c$). Dann liegen die Fehler unter 0,5 %.

# Theorie II. Ordnung

## Grundgedanke

Bei Theorie II. Ordnung wird das Gleichgewicht am **verformten** System formuliert. Eine Druckkraft $N$
erzeugt mit den Querverschiebungen $w$ zusätzliche Momente $N \cdot w$, die die Verformungen weiter
vergrößern. d2beam verwendet die übliche **linearisierte** Theorie II. Ordnung:

- Die Verformungen sind klein ($\sin\beta \approx \beta$, $\cos\beta \approx 1$).
- Die Normalkraft ist je Element konstant. Sie wird aus dem vorherigen Rechenschritt übernommen und iterativ
  verbessert.
- Zugkräfte versteifen nicht: Ist die Normalkraft eines Elements positiv, wird mit $N = 0$ gerechnet.

Theorie II. Ordnung wird in d2beam immer für **Lastkombinationen** gerechnet, weil das Superpositionsprinzip
nicht mehr gilt.

## Geometrische Steifigkeitsmatrix

Im Prinzip der virtuellen Verschiebungen kommt bei Theorie II. Ordnung die Arbeit der Normalkraft an der
Verdrehung der Stabachse hinzu:

$$
\delta W_N = \int_0^L N\, w'\,\delta w'\,dx .
$$

Mit $w = \mathbf{N}_w\,\boldsymbol{\delta}_b$ und konstantem $N$ folgt die **geometrische
Steifigkeitsmatrix**

$$
\mathbf{k}_\sigma = \int_0^L \mathbf{N}_w'^T\,\mathbf{N}_w'\,dx , \qquad
\mathbf{k}_{II} = \mathbf{k} + N\,\mathbf{k}_\sigma .
$$

Mit den Timoshenko-Ansatzfunktionen aus Abschnitt 4.4 erhält man für $w_a, \varphi_a, w_e, \varphi_e$

$$
\mathbf{k}_\sigma = \frac{1}{60\,L}
\begin{bmatrix}
60 + 12\psi^2 & -6\psi^2 L & -(60 + 12\psi^2) & -6\psi^2 L \\
-6\psi^2 L & (5 + 3\psi^2)\,L^2 & 6\psi^2 L & (3\psi^2 - 5)\,L^2 \\
-(60 + 12\psi^2) & 6\psi^2 L & 60 + 12\psi^2 & 6\psi^2 L \\
-6\psi^2 L & (3\psi^2 - 5)\,L^2 & 6\psi^2 L & (5 + 3\psi^2)\,L^2
\end{bmatrix} .
$$

Die Längsverschiebungen kommen in $\mathbf{k}_\sigma$ nicht vor. Schubstarr ($\psi = 1$) ist das die bekannte
Matrix $\frac{1}{30L}\left[\begin{smallmatrix} 36 & -3L & -36 & -3L \\ & 4L^2 & 3L & -L^2 \\ & & 36 & 3L \\ & & & 4L^2 \end{smallmatrix}\right]$.
Bei Druck ist $N < 0$, die Steifigkeit nimmt also ab. Im Programm: Matrix `ksig` in
`berechneLokaleElementsteifigkeitmatrix`, $\mathbf{k}_{II}$ als `estmL2` in
`berechneElementsteifigkeitsmatrix`. Die geometrische Steifigkeitsmatrix des Timoshenko-Balkens findet sich
auch bei Knothe/Wessels [5].

**P-Δ-Option:** Mit der Option „P-Δ“ verwendet d2beam statt dessen nur

$$
\mathbf{k}_\sigma^{P\Delta} = \frac{1}{L}\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}
\quad \text{für } w_a, w_e .
$$

Damit wird nur die Schiefstellung der Stabsehne erfasst (P-Δ-Effekt), nicht die Verkrümmung des Stabes
zwischen den Knoten (P-δ-Effekt).

**Genauigkeit:** Die Ansatzfunktionen sind bei Theorie II. Ordnung nicht mehr exakt. Wie gut die Näherung ist,
zeigt die Knicklast eines beidseitig gelenkig gelagerten Stabes ($L = 5$ m, $EI = 10^4$ kNm², Skript
`knicken_konvergenz.py`). Verglichen wird mit der Euler-Knicklast $N_E = \pi^2 EI/L^2$ bzw. beim
Timoshenko-Stab mit der Knicklast nach Engesser $N_{cr} = N_E/(1 + N_E/GA_s)$:

| Elemente | schubstarr | Fehler | $\eta = 0{,}25$ m² | Fehler |
|:---:|:---:|:---:|:---:|:---:|
| 1 | 4800,0 kN | +21,6 % | 4800,0 kN | +33,6 % |
| 2 | 3977,5 kN | +0,75 % | 3672,0 kN | +2,2 % |
| 4 | 3949,9 kN | +0,05 % | 3609,5 kN | +0,45 % |
| 8 | 3948,0 kN | 0,00 % | 3597,1 kN | +0,11 % |
| exakt | 3947,8 kN | | 3593,2 kN | |

Mit einem Element je Stab ist die Knicklast deutlich zu groß. **Für Theorie II. Ordnung und Knickeigenwerte
sollten gedrückte Stäbe in mindestens 2, besser 4 Elemente geteilt werden** (Zielteilung, Kapitel 8).

## Iteration

Die Normalkräfte hängen von den Verformungen ab und umgekehrt. Für jede Kombination rechnet d2beam deshalb
iterativ (`calculate` in `rechnen.ts`):

1. **Schritt 0:** Berechnung nach Theorie I. Ordnung. Daraus die Normalkraft jedes Elements
   $N = \tfrac{1}{2}\,(N(0) + N(L))$, bei Zug $N = 0$.
2. **Weitere Schritte:** Gesamtsteifigkeitsmatrix mit $\mathbf{k}_{II} = \mathbf{k} + N\,\mathbf{k}_\sigma$,
   Lastvektor einschließlich der Ersatzlasten aus Imperfektionen (Abschnitt 11.4), Lösen, neue
   Normalkräfte.
3. **Abbruch**, wenn sich die Verformungen nicht mehr ändern und das Gleichgewicht erfüllt ist:

$$
\varepsilon_u = \frac{\lVert \mathbf{u}_i - \mathbf{u}_{i-1} \rVert}{\lVert \mathbf{u}_i \rVert} < \varepsilon_{u,tol},
\qquad
\varepsilon_F = \frac{\lVert \mathbf{R} - \mathbf{R}_{int} \rVert}{\lVert \mathbf{R} \rVert} < \varepsilon_{F,tol} ,
$$

oder wenn die eingestellte Höchstzahl der Iterationen erreicht ist. $\mathbf{R}_{int}$ sind die inneren
Kräfte $\sum \mathbf{K}_e\boldsymbol{\Delta}$ des aktuellen Schritts. Die Toleranzen und die Zahl der
Iterationen stellst du in den Voreinstellungen ein; das Protokoll zeigt beide Werte für jeden Schritt.

## Ersatzimperfektionen

![Bild 11.1: Ersatzimperfektionen](bilder/imperfektionen){width=95%}

**Schiefstellung aus der Eigenform.** Nach Schritt 0 berechnet d2beam die erste Knickeigenform
(Kapitel 12) und skaliert sie so, dass ihr größter Wert – oder der Wert an einem gewählten Knoten und in einer
gewählten Richtung – gleich der vorgegebenen Vorverformung $u_{max}$ ist (Eingabe in mm bzw. mrad). Das
Vorzeichen wird so gewählt, dass die Imperfektion in dieselbe Richtung zeigt wie die Verformung nach
Theorie I. Ordnung an dieser Stelle, also ungünstig wirkt. Das Ergebnis ist ein Vektor
$\boldsymbol{\Delta}_0$ von Knotenvorverformungen.

**Stabvorverformung.** Für einzelne Stäbe kann eine Vorkrümmung als Parabel vorgegeben werden:

$$
w_0(x) = w_{0a} + (w_{0e} - w_{0a})\,\xi + 4\,w_{0m}\,\xi\,(1 - \xi), \qquad \xi = x/L .
$$

$w_{0a}$ und $w_{0e}$ sind die Vorverformungen an den Stabenden, $w_{0m}$ der Stich der Parabel gegenüber der
Sehne in Stabmitte (Bild 11.1, rechts).

Bei der Elementteilung erhält jedes Teilelement die Werte $w_0$ an seinen Enden und den Stich gegenüber
seiner Sehne (`vorverformung_teil` in `cad_netz.ts`).

**Ersatzlasten.** Eine Vorverformung $w_0$ ändert die Neigung der Stabachse. In der virtuellen Arbeit der
Normalkraft steht dann $\int N\,(w' + w_0')\,\delta w'\,dx$. Der Anteil mit $w_0'$ hängt nicht von den
Unbekannten ab und wirkt wie eine Last. Wird $w_0$ mit den Ansatzfunktionen beschrieben, erhält man

$$
\mathbf{p}_0 = N\,\mathbf{k}_\sigma\,\boldsymbol{\delta}_0 ,
$$

mit den lokalen Vorverformungen $\boldsymbol{\delta}_0$ des Elements. Für die Schiefstellung ist
$\boldsymbol{\delta}_0 = \mathbf{T}_U\,\boldsymbol{\Delta}_0$. Für die Parabel ist

$$
\boldsymbol{\delta}_{0,b} = \left[\, w_{0a},\ -\frac{w_{0e} - w_{0a}}{L} - \frac{4 w_{0m}}{L},\
w_{0e},\ -\frac{w_{0e} - w_{0a}}{L} + \frac{4 w_{0m}}{L} \,\right]^T .
$$

Beim schubstarren Stab ist das für die Parabel exakt (Skript `vorverformung.py`). Die Ersatzlasten werden
wie Elementlasten mit $\mathbf{T}_U^T$ transformiert und gehen ab Schritt 1 in den Lastvektor ein
(`berechneElementlasten_Vorverformung`).

## Schnittgrößen nach Theorie II. Ordnung

![Bild 11.2: Schnittgrößen am verformten Stab](bilder/th2_schnitt){width=70%}

Für die Zustandslinien wird das Gleichgewicht am verformten Stababschnitt von $0$ bis $x$ gebildet. Mit
den Kraftrichtungen der unverformten Achse (Bild 11.2) kommt zum Moment nach Abschnitt 9.1 der Anteil der
Normalkraft hinzu:

$$
M(x) = M_L + V_L\,x - (\text{Lastanteile}) - N_L\,\big( w_G(x) - w_G(0) \big) .
$$

$w_G$ ist die Gesamtverformung einschließlich Schiefstellung und Stabvorverformung. Bei Längslasten wird die
Änderung der Normalkraft entlang des Stabes näherungsweise berücksichtigt.

Die Querkraft in dieser Darstellung ist die **Transversalkraft** $T$ senkrecht zur unverformten Achse. Für die
Bemessung braucht man Normal- und Querkraft bezogen auf die verformte Achse (Querschnittsdrehung $\beta_G$):

$$
N_b = N + T\,\beta_G, \qquad V_b = T - N\,\beta_G .
$$

In den Voreinstellungen wählst du, ob $N$, $T$ (Gleichgewichtsschnittgrößen) oder $N_b$, $V_b$
(Bemessungsschnittgrößen) ausgegeben werden. Das Moment ist in beiden Fällen gleich.

# Knickeigenwerte

## Eigenwertproblem

Der Faktor $\alpha_{cr}$, mit dem die Normalkräfte einer Kombination erhöht werden müssen, damit das
System instabil wird, folgt aus dem Eigenwertproblem

$$
\left( \mathbf{K} - \alpha_{cr}\,\mathbf{K}_G \right) \boldsymbol{\phi} = \mathbf{0},
\qquad
\mathbf{K}_G = -\sum_e \mathbf{T}_U^T\, N_e\,\mathbf{k}_\sigma\,\mathbf{T}_U .
$$

$\mathbf{K}$ ist die Steifigkeitsmatrix nach Theorie I. Ordnung, $\mathbf{K}_G$ die geometrische Matrix mit
den Normalkräften $N_e$ der Kombination (Druck negativ, deshalb das Minuszeichen). $\boldsymbol{\phi}$ ist die
zugehörige Knickeigenform. Im Programm: `eigenwertberechnung` in `rechnen.ts`, die Elementanteile in
`berechneElementsteifigkeitsmatrix_Ksig`.

d2beam berechnet die gewünschte Anzahl der kleinsten Eigenwerte

- nach Schritt 0 mit den Normalkräften nach Theorie I. Ordnung (für die Schiefstellung) und
- am Ende der Iteration mit den endgültigen Normalkräften (Ausgabe).

Für die Lösung stehen drei Verfahren zur Wahl: die QR-Methode der GNU Scientific Library, die simultane
Vektoriteration und die Lanczos-Iteration von ARPACK (Vorgabe).

Freiheitsgrade mit einer vorgegebenen Knotenverformung (Abschnitt 7.8) aus einem Lastfall der Kombination sind
im Eigenwertproblem genauso festgehalten wie in der statischen Rechnung. Das ist vor allem bei einer Vorgabe an
einem sonst freien Freiheitsgrad wichtig: Er wirkt in dieser Kombination wie ein Lager, und Knickfigur,
$\alpha_{cr}$ und Schiefstellung gehören dann zum so gehaltenen System.

## Bedeutung von $\alpha_{cr}$

- $\alpha_{cr} < 1$: Das System ist unter der Kombination instabil. d2beam gibt eine Fehlermeldung aus.
- $\alpha_{cr} \ge 10$ (bei elastischer Berechnung): Nach DIN EN 1993-1-1, 5.2.1 darf Theorie II. Ordnung
  vernachlässigt werden.
- Der Vergrößerungsfaktor der Verformungen und Momente aus Theorie II. Ordnung liegt näherungsweise bei
  $1/(1 - 1/\alpha_{cr})$.

Für die Genauigkeit gilt dasselbe wie in Abschnitt 11.2: Gedrückte Stäbe sollten geteilt werden.

# Dynamik: Eigenfrequenzen und Eigenformen

## Bewegungsgleichung

Für die freie, ungedämpfte Schwingung gilt

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{0} .
$$

Mit dem Ansatz $\mathbf{u}(t) = \boldsymbol{\phi}\,\sin(\omega t)$ folgt das allgemeine Eigenwertproblem

$$
\left( \mathbf{K} - \omega^2\,\mathbf{M} \right) \boldsymbol{\phi} = \mathbf{0} ,
\qquad f = \frac{\omega}{2\pi}, \qquad T = \frac{1}{f} .
$$

$\mathbf{K}$ ist die Steifigkeitsmatrix nach Theorie I. Ordnung (einschließlich Bettung, Federn und
Gelenken), $\mathbf{M}$ die Massenmatrix. d2beam rechnet mit den Einheiten kN, m, s und t
($1\ \mathrm{t} = 1\ \mathrm{kN\,s^2/m}$). Ausgegeben werden die gewünschte Anzahl der kleinsten Eigenfrequenzen
$f_j$, die Perioden $T_j$ und die Eigenformen $\boldsymbol{\phi}_j$ (Programm: `dyn_eigenwert` in
`rechnen.ts`). Für die Lösung stehen dieselben drei Verfahren zur Wahl wie bei den Knickeigenwerten.

![Bild 13.1: Die ersten drei Eigenformen des Einfeldträgers](bilder/eigenformen){width=80%}

## Elementmassenmatrix

Die kinetische Energie des Stabes $\tfrac12 \int \mu\,(\dot u^2 + \dot w^2)\,dx$ führt mit denselben
Ansatzfunktionen wie für die Steifigkeit auf die **konsistente Massenmatrix**

$$
\mathbf{m} = \mu \int_0^L \mathbf{N}^T\,\mathbf{N}\,dx .
$$

Die Masse je Meter ist $\mu = \gamma\,A / g$ mit dem im Bauwesen üblichen Wert $g = 10\ \mathrm{m/s^2}$
(`mue` in `initialisiereElementdaten`).

**Längsanteil** (lineare Ansatzfunktionen):

$$
\mathbf{m}_u = \frac{\mu L}{6}\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} .
$$

**Biegeanteil** mit den Timoshenko-Ansatzfunktionen aus Abschnitt 4.4 (für $w_a, \varphi_a, w_e,
\varphi_e$, symmetrisch):

$$
\begin{aligned}
m_{11} = m_{33} &= \frac{\mu L}{840}\,(280 + 28\psi + 4\psi^2), &
m_{12} = -m_{34} &= -\frac{\mu L^2}{840}\,(35 + 7\psi + 2\psi^2), \\
m_{13} &= \frac{\mu L}{840}\,(140 - 28\psi - 4\psi^2), &
m_{14} = -m_{23} &= \frac{\mu L^2}{840}\,(35 - 7\psi - 2\psi^2), \\
m_{22} = m_{44} &= \frac{\mu L^3}{840}\,(7 + \psi^2), &
m_{24} &= -\frac{\mu L^3}{840}\,(7 - \psi^2) .
\end{aligned}
$$

Schubstarr ($\psi = 1$) ist das die bekannte Matrix $\frac{\mu L}{420}\left[\begin{smallmatrix} 156 & -22L & 54 & 13L \\ & 4L^2 & -13L & -3L^2 \\ & & 156 & 22L \\ & & & 4L^2 \end{smallmatrix}\right]$
(mit $\varphi = -w'$). Die Formeln wurden mit SymPy aus den Ansatzfunktionen nachgerechnet
(`bettung_ksig_masse.py`). Im Programm: `berechneLokaleElementmassenmatrix`. Die Massenmatrizen des
Timoshenko-Balkens stehen auch bei Knothe/Wessels [5].

**Drehträgheit (Option).** Wahlweise berücksichtigt d2beam auch die Massenträgheit der Querschnitte bei
ihrer Drehung (Tab Dynamik, „Drehträgheit der Querschnitte“). Mit $J = \rho\,I_y = \gamma\,I_y/g$ kommt hinzu

$$
\mathbf{m}_\varphi = J \int_0^L \mathbf{N}_\varphi^T\,\mathbf{N}_\varphi\,dx
= \frac{J}{30\,L}
\begin{bmatrix}
36\psi^2 & b & -36\psi^2 & b \\
b & c & -b & d \\
-36\psi^2 & -b & 36\psi^2 & -b \\
b & d & -b & c
\end{bmatrix}
$$

mit $b = L\,(15\psi - 18\psi^2)$, $c = L^2\,(10 - 15\psi + 9\psi^2)$ und $d = L^2\,(5 - 15\psi + 9\psi^2)$
(Skript `drehmasse.py`). Schubstarr ($\psi = 1$) ist das die bekannte Matrix
$\frac{J}{30L}\left[\begin{smallmatrix} 36 & -3L & -36 & -3L \\ & 4L^2 & 3L & -L^2 \\ & & 36 & 3L \\ & & & 4L^2 \end{smallmatrix}\right]$.
Bei schlanken Stäben ist der Einfluss vernachlässigbar. Bei gedrungenen Stäben und höheren Eigenformen ist er
von gleicher Größenordnung wie der Einfluss der Schubverformung: Beim Einfeldträger mit $L = 5$ m und
$h = 1$ m sinkt die dritte Biegeeigenfrequenz durch die Drehträgheit um 12 % (App-Test `t10`).

## Transformation, starre Enden und Gelenke

Die Elementmassenmatrix wird wie die Steifigkeitsmatrix transformiert:

$$
\mathbf{M}_e = \mathbf{T}_U^T\,\mathbf{m}\,\mathbf{T}_U .
$$

Damit sind gedrehte Lager und Gelenke automatisch berücksichtigt. Die Masse wird nur über die elastische Länge
$L$ verteilt; **die starren Enden sind masselos**. Das ist gewollt: Ein starres Ende bildet oft einen Bereich ab,
der zu einem anderen Bauteil gehört, z. B. den Anschluss eines Riegels in einer Wandscheibe, und dessen Masse dort
erfasst wird. Gehört die Masse doch zum Stab, kann sie als Knotenmasse angesetzt werden.

## Knotenmassen

Zusätzlich können an den Knoten Einzelmassen $m$ (in t) und Massenträgheitsmomente $\theta_y$ (in tm²)
angeordnet werden. $m$ wirkt in beiden Verschiebungsrichtungen, $\theta_y$ auf den Drehfreiheitsgrad. Die Werte
werden auf die Diagonale der Massenmatrix addiert.

Freiheitsgrade ganz ohne Masse machen $\mathbf{M}$ singulär. Für diesen Fall kann in den Voreinstellungen eine
Mindestmasse angegeben werden, die auf alle Diagonalglieder mit dem Wert null gesetzt wird. Sie sollte klein
gegenüber den übrigen Massen sein, damit sie die Ergebnisse nicht verfälscht.

## Genauigkeit und Elementteilung

Die konsistente Massenmatrix liefert Eigenfrequenzen, die zu groß sind und mit feinerer Teilung von oben gegen
den exakten Wert gehen. Die Tabelle zeigt einen Einfeldträger ($L = 5$ m, $EI = 10^4$ kNm², $\mu = 0{,}25$ t/m,
Skript `dynamik_konvergenz.py`). Exakt ist $f_j = \frac{j^2\pi}{2L^2}\sqrt{EI/\mu}$, beim Timoshenko-Stab ohne
Drehträgheit geteilt durch $\sqrt{1 + (j\pi/L)^2\,\eta}$:

| Elemente | $f_1$ schubstarr | $f_2$ schubstarr | $f_3$ schubstarr | $f_3$, $\eta = 0{,}25$ m² |
|:---:|:---:|:---:|:---:|:---:|
| 1 | +11,0 % | +27,2 % | – | – |
| 2 | +0,4 % | +11,0 % | +24,0 % | +67,2 % |
| 4 | +0,03 % | +0,4 % | +1,8 % | +10,5 % |
| 8 | 0,00 % | +0,03 % | +0,13 % | +2,7 % |
| exakt | 12,57 Hz | 50,27 Hz | 113,10 Hz | 82,30 Hz |

**Faustregel:** Für die $j$-te Eigenform sollte ein Stab in mindestens $4\,j$ Elemente geteilt sein
(schubstarr). Bei ausgeprägter Schubverformung ist eine feinere Teilung nötig.

## Mögliche Erweiterungen

Die Dynamik soll in d2beam weiter ausgebaut werden. Die folgenden Erweiterungen bauen direkt auf den
vorhandenen Matrizen auf:

- **Modale Beteiligungsfaktoren und effektive Massen** für eine Anregung in Richtung $\mathbf{r}$ (Einsvektor in
  $x$- oder $z$-Richtung):
  $$
  \Gamma_j = \frac{\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}}{\boldsymbol{\phi}_j^T\,\mathbf{M}\,\boldsymbol{\phi}_j},
  \qquad
  m_{eff,j} = \Gamma_j^2\;\boldsymbol{\phi}_j^T\,\mathbf{M}\,\boldsymbol{\phi}_j .
  $$
  Daran lässt sich ablesen, wie viele Eigenformen für eine Erdbebenberechnung nötig sind (Summe der effektiven
  Massen mindestens 90 % der Gesamtmasse).
- **Antwortspektrenverfahren:** maximale modale Antworten aus einem Bemessungsspektrum $S_d(T_j)$,
  Überlagerung mit SRSS oder CQC.
- **Zeitverlaufsberechnung** mit Dämpfung (z. B. Rayleigh-Dämpfung
  $\mathbf{C} = a_0\mathbf{M} + a_1\mathbf{K}$) und einem Zeitintegrationsverfahren wie Newmark.
- **Einfluss der Normalkraft auf die Eigenfrequenzen** mit $\mathbf{K} - \mathbf{K}_G$ (Kapitel 12).

# Nichtlineare Berechnung: Stäbe nur für Zug oder nur für Druck

## Anwendungsbereich

Mit der Option **Materialeigenschaften „nichtlinear“** kann d2beam Fachwerkstäbe berechnen, die nur
Zugkräfte (z. B. Seile, schlanke Verbandsdiagonalen) oder nur Druckkräfte (z. B. Kontaktstellen,
Druckstreben) übertragen. Die Stabart wird im Dialog „Stabeigenschaften“ gewählt: FW-Stab Zug und Druck, nur
Zug oder nur Druck. Biegestäbe und normale Fachwerkstäbe bleiben linear-elastisch.

Ob ein solcher Stab mitwirkt, hängt vom Verformungszustand ab, der wiederum davon abhängt, welche Stäbe
mitwirken. Die Berechnung ist deshalb iterativ und wird wie bei Theorie II. Ordnung für **Lastkombinationen**
durchgeführt. Beide Optionen lassen sich kombinieren.

## Fachwerkstab

Der Fachwerkstab hat an jedem Ende die Verschiebungen $u$ und $w$. Steif ist er nur in Längsrichtung:

$$
\mathbf{k} = \frac{E_t A}{L}
\begin{bmatrix} 1 & 0 & -1 & 0 \\ 0 & 0 & 0 & 0 \\ -1 & 0 & 1 & 0 \\ 0 & 0 & 0 & 0 \end{bmatrix}
\quad \text{für } u_a, w_a, u_e, w_e .
$$

$E_t$ ist der aktuelle Tangentenmodul: $E_t = E$, solange der Stab mitwirkt, sonst $E_t = 0$. Die
Transformation entspricht Abschnitt 5.1 ohne den Drehfreiheitsgrad (Programm: `truss.ts`).

## Zustand eines Stabes

Maßgebend ist die Längenänderung des Stabes aus den gesamten Knotenverschiebungen (einschließlich
vorgegebener Knotenverformungen), ergänzt um eine Ersatzverlängerung $u_0$ aus Vorspannung
($u_0 = \sigma_V L/E$) oder Spannschloss ($u_0 = \delta_s$):

$$
\Delta L = u_e - u_a + u_0 .
$$

- **nur Zug:** Bei $\Delta L < 0$ würde der Stab gedrückt. Er fällt aus: $E_t = 0$, $N = 0$.
- **nur Druck:** Bei $\Delta L > 0$ würde der Stab gezogen. Er fällt aus.
- Sonst wirkt der Stab mit $E_t = E$ mit.

Elementlasten eines ausgefallenen Stabes werden in diesem Iterationsschritt nicht angesetzt.

## Iteration

d2beam verwendet ein Newton-Raphson-Verfahren mit der Tangentensteifigkeit (`nonlinear` in `rechnen.ts`):

$$
\mathbf{K}_T(\mathbf{u}_i)\,\Delta\mathbf{u} = \mathbf{R} - \mathbf{R}_{int}(\mathbf{u}_i), \qquad
\mathbf{u}_{i+1} = \mathbf{u}_i + \Delta\mathbf{u} .
$$

$\mathbf{R}$ ist der Lastvektor der Kombination, $\mathbf{R}_{int}$ der Vektor der inneren Kräfte aller
mitwirkenden Stäbe. Im Schritt 0 wirken alle Stäbe mit. Danach wird für jeden Stab der Zustand bestimmt und die
Tangentensteifigkeit neu aufgebaut. Abgebrochen wird mit denselben Kriterien wie bei Theorie II. Ordnung
(Abschnitt 11.3).

Da das Verhalten jedes Stabes stückweise linear ist, ändert sich nach wenigen Schritten nichts mehr: Sobald
die Menge der mitwirkenden Stäbe gleich bleibt, ist die Lösung im nächsten Schritt exakt. Wechselt ein Stab
dagegen ständig zwischen den Zuständen hin und her, wird die eingestellte Höchstzahl der Iterationen erreicht;
das Protokoll zeigt dann, dass keine Konvergenz erreicht wurde.

Fallen so viele Stäbe aus, dass das System kinematisch wird, ist die Steifigkeitsmatrix singulär und d2beam
bricht mit einer Meldung ab.

## Beispiel

![Bild 14.1: Fachwerk mit zwei Diagonalen „nur Zug“ unter Horizontallast](bilder/nur_zug){width=65%}

Ein quadratisches Fachwerkfeld (4 m × 4 m) mit zwei gekreuzten Diagonalen „nur Zug“ wird oben links durch
$H = 100$ kN belastet (Bild 14.1, App-Test `t11`). Linear gerechnet würden sich beide Diagonalen die Last teilen,
eine davon mit Druck. Nichtlinear fällt die gedrückte Diagonale aus, und es ergibt sich das statisch bestimmte
Fachwerk mit

$$
\begin{aligned}
N_{\text{Diag}} &= \sqrt{2}\,H = 141{,}4\ \mathrm{kN}, \\
N_{\text{Riegel}} = N_{\text{Stütze, rechts}} &= -100\ \mathrm{kN} .
\end{aligned}
$$

d2beam erreicht die Lösung nach zwei Iterationsschritten.

## Im Rechenkern vorbereitet

Der Rechenkern enthält außerdem Koppelfedern mit elastisch-ideal-plastischem Verhalten (Federsteifigkeit bis
zu einer Grenzkraft, danach konstante Kraft). Über die grafische Eingabe sind sie derzeit nicht erreichbar.

# Anhang A: Nachrechnung mit SymPy {-}

Die Formeln dieses Handbuchs wurden mit Python-Skripten und dem Computeralgebra-Paket SymPy nachgerechnet. Die
Skripte liegen im Quellcode von d2beam auf GitHub im Ordner `doku/theorie/sympy`:
<https://github.com/detrothe/d2beam-gui/tree/main/doku/theorie/sympy>

- `k_timoshenko.py`: Lösung der Differentialgleichung, Steifigkeitsmatrix, Vergleich mit dem Programmcode,
  Ansatzfunktionen.
- `konstanten.py`: Matrix $\mathbf{A}$ und Integrationskonstanten $C_1 \ldots C_4$.
- `bettung_ksig_masse.py`: Bettungs-, geometrische und Massenmatrix aus den Ansatzfunktionen, Vergleich mit dem
  Programmcode.
- `ansatz_code.py`: Ansatzfunktionen der Zustandslinien im Programmcode gegen die Herleitung.
- `elementlasten.py`: Volleinspanngrößen und Partikulärlösungen von Trapezlast, Längslast, Einzellast und
  Einzelmoment, Vergleich mit dem Programmcode.
- `bettung_konvergenz.py`: Genauigkeit der Bettungsmatrix in Abhängigkeit von der Elementteilung.
- `knicken_konvergenz.py`: Knicklast des gelenkig gelagerten Stabes in Abhängigkeit von der Elementteilung.
- `vorverformung.py`: Ersatzlasten der parabelförmigen Stabvorverformung gegen die konsistente Herleitung.
- `dynamik_konvergenz.py`: Eigenfrequenzen des Einfeldträgers in Abhängigkeit von der Elementteilung.
- `drehmasse.py`: Drehträgheitsmatrix aus den Ansatzfunktionen.

Zusätzlich rechnet ein App-Test (`scripts/apptest/`) Testmodelle in der App selbst und vergleicht die Ergebnisse
mit Handrechnungen und exakten Lösungen.

Aufruf jeweils mit `python3 <skript>.py` (benötigt das Paket `sympy`).

# Literatur {-}

::: {.literatur}
\[1\] Meskouris, K.; Hake, E.: Statik der Stabtragwerke. Springer, 2009.

\[2\] Kindmann, R.: Stahlbau, Teil 2: Stabilität und Theorie II. Ordnung. Ernst & Sohn.

\[3\] Przemieniecki, J. S.: Theory of Matrix Structural Analysis. McGraw-Hill, 1968 (Dover 1985).

\[4\] Rothe, D.: Allgemeines Weggrößenverfahren. Vorlesungsunterlagen, Stand 5.2.2020.

\[5\] Knothe, K.; Wessels, H.: Finite Elemente – Eine Einführung für Ingenieure. 5. Auflage, Springer Vieweg, 2017.
Enthält die Steifigkeitsmatrizen des Timoshenko-Balkens einschließlich Theorie II. Ordnung sowie die
Massenmatrizen.

\[6\] Guyan, R. J.: Reduction of Stiffness and Mass Matrices. AIAA Journal 3 (1965), Nr. 2, S. 380.

\[7\] McGuire, W.; Gallagher, R. H.; Ziemian, R. D.: Matrix Structural Analysis. 2. Auflage, Wiley, 2000.
Behandelt starre Enden und Gelenke (über Kondensation).
:::
