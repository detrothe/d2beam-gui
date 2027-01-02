---
title: "d2beam – Theorie-Handbuch"
subtitle: "Der Timoshenko-Balken im Weggrößenverfahren"
author: "Prof. Dr.-Ing. Detlef Rothe"
date: "Stand 2.1.2027"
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
| $E$, $G$ | Elastizitätsmodul, Schubmodul $G = E/(2\cdot(1+\nu))$ | 3.3 |
| $\nu$ | Querdehnzahl | 3.3 |
| $A$, $I_y$ | Querschnittsfläche, Flächenträgheitsmoment | 3.3 |
| $A_s$, $\kappa_s$ | Schubfläche $A_s = \kappa_s\cdot A$, Schubfaktor (Näherung) | 3.3.1 |
| $S(z)$, $b(z)$ | statisches Moment der Fläche oberhalb von $z$ um die Schwerachse, Breite in der Höhe $z$ | 3.3.1 |
| $EA$, $EI_y$, $GA_s$ | Dehn-, Biege- und Schubsteifigkeit | 3.3 |
| $\eta$ | Schubverformungsparameter $EI_y/(GA_s)$ in m² | 3.3 |
| $\psi$ | Schubparameter $1/(1 + 12\cdot\eta/L^2)$, schubstarr $\psi = 1$ | 4.1 |
| $\lambda$ | Abkürzung $12\cdot\eta/L^2$ | 4.4 |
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
| $\mathbf{T}_U$ | gesamte Transformation $\boldsymbol{\delta} = \mathbf{T}_U\,\boldsymbol{\Delta}$ (`transU`) | 5.4 |
| $\mathbf{T}_F$ | Rücktransformation der Kräfte (`TfG2L`) | 5.6 |
| $n_G$, $\Delta_G$ | Anzahl der Gelenke eines Stabes, Gelenkfreiheitsgrad | 5.4 |
| $\boldsymbol{\Delta}$, $\mathbf{F}$ | Freiheitsgrade und Stabendkräfte eines Stabes im Knotensystem | 5.1 |
| $F_{xa}$, $F_{za}$, $M_{ya}$, … | Stabendkräfte im globalen System bzw. Knotensystem (Komponenten von $\mathbf{F}$) | 5.1 |
| $\mathbf{K}_e$, $\mathbf{P}_e$ | Elementsteifigkeitsmatrix und Elementlasten im Knotensystem | 5.5 |
| $\mathbf{K}_g$, $\mathbf{R}_g$, $\boldsymbol{\Delta}_g$ | Gesamtsteifigkeitsmatrix, Lastvektor, Unbekannte | 6.3 |
| `lm` | Zuordnungsvektor (Inzidenzvektor) eines Stabes | 6.1 |
| $\mathbf{A}_e$ | Boolesche Zuordnungsmatrix, ausgeschrieben statt `lm` | 6.2 |
| $\mathbf{P}$, $\mathbf{A}_j$ | Knotenlasten, Lagerkräfte | 6.3 |
| $\mathbf{x}$ | Starrkörperbewegung (Bewegungsfigur), $\mathbf{K}_g\,\mathbf{x} = \mathbf{0}$ | 6.5 |
| $n_k$ | Grad der Verschieblichkeit | 6.5 |
| $n_s$ | Zahl der unabhängigen Eigenspannungszustände | 6.5 |
| $r$, $z$, $s$ | Anzahl der Lagerkräfte, der Zwischenreaktionen und der Scheiben (Abzählen) | 6.5 |
| $\mathbf{k}^*$, $\mathbf{p}^*$ | kondensierte Steifigkeitsmatrix und Lasten (nur zum Vergleich) | 5.7 |

## Elementlasten {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $p_a$, $p_e$ | Streckenlast am Stabanfang und -ende, Lastart 0 bis 4 | 7.2 |
| $q_a$, $q_e$, $m_q$ | Querlast (Richtung $z_L$), Steigung $m_q = (q_e - q_a)/L$ | 7.3 |
| $n$, $n_a$, $n_e$ | Längslast (Richtung $x_L$) | 7.4 |
| $L_x$, $L_z$ | Projektionslängen | 7.2 |
| $P$, $M$, $x_P$ | Einzellast, Einzelmoment und ihr Angriffspunkt | 7.6 |
| $\alpha_P$ | Abkürzung $L^3 + 12\cdot\eta\cdot L$ | 7.6 |
| $N_0$ | Normalkraft aus Vorspannung oder Spannschloss im festgehaltenen Stab | 7.7 |
| $\delta_s$ | Verkürzung durch ein Spannschloss | 7.7 |
| $\boldsymbol{\delta}_0$ | vorgegebene Knotenverformungen bzw. Vorverformungen, lokal | 7.8, 11.4 |
| $\Delta u$, $\Delta w$, $\Delta\varphi$ | Unstetigkeit: Sprung in $u$, $w$ und Knick an der Stelle $x$, rechts minus links | 7.9 |
| $\boldsymbol{\delta}_\Delta$ | Vektor der Unstetigkeit am Elementrand, lokal | 7.9 |
| $\eta(s)$ | Ordinate der Einflusslinie, Last 1 an der Stelle $s$ | 23.1 |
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
| $k_1$ | Schubbettung je Stab in kN ($k_G \cdot b$) | 10.5 |
| $p$ | Bodenpressung $k_0\cdot w - k_1\cdot w''$ | 10.5 |
| $E_s$, $G$, $\nu$, $H$ | Steifemodul, Schubmodul, Querdehnzahl, Schichtdicke des Bodens | 10.6 |
| $\Phi(z)$, $\gamma$ | Verlauf der Setzung über die Tiefe, Abklingparameter nach Vlasov | 10.6 |
| $u$, $v$ | waagerechte und lotrechte Verschiebung im Boden (Herleitung nach Vlasov) | 10.6 |
| $\mathbf{k}_T$ | Matrix der Schubbettung ($k_1\cdot\mathbf{k}_\sigma$) | 10.7 |
| $V_G$ | verallgemeinerte Querkraft $V + k_1\cdot w'$ | 10.8 |
| $\lambda$, $k_E$ | $\sqrt{k_0/k_1}$, Endfeder $\sqrt{k_0\cdot k_1}$ | 10.9 |

## Theorie II. Ordnung und Knickeigenwerte {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{k}_\sigma$ | geometrische Steifigkeitsmatrix (für $N = 1$) | 11.2 |
| $\mathbf{k}_{II}$ | $\mathbf{k} + N\cdot\mathbf{k}_\sigma$ | 11.2 |
| $N_E$, $N_{cr}$ | Euler-Knicklast, Knicklast mit Schubverformung | 11.2 |
| $\varepsilon_u$, $\varepsilon_F$ | Abbruchkriterien der Iteration | 11.3 |
| $\mathbf{R}_{int}$ | Vektor der inneren Kräfte | 11.3 |
| $\boldsymbol{\Delta}_0$, $u_{max}$ | Knotenvorverformungen aus der Eigenform, ihr Größtwert | 11.4 |
| $w_0$, $w_{0a}$, $w_{0e}$, $w_{0m}$ | Stabvorverformung, Werte an den Enden, Stich | 11.4 |
| $\mathbf{p}_0$ | Ersatzlasten aus Vorverformungen | 11.4 |
| $w_G$, $\beta_G$ | Gesamtverformung und -drehung einschließlich Vorverformung | 11.5 |
| $T$ | Transversalkraft senkrecht zur unverformten Achse | 11.5 |
| $N_b$, $V_b$ | Bemessungsschnittgrößen bezogen auf die verformte Achse | 11.5 |
| $a_j$, $b_j$ | Potenzen $x^j/j!$ und Reihen der exakten Lösung nach Rubin | 11.6 |
| $D$, $g$, $K_1$, $K_2$ | Druckkraft $-N - k_1$ und Beiwerte dazu | 11.6 |
| $\alpha_{cr}$ | Knickeigenwert (Laststeigerungsfaktor) | 12.1 |
| $\mathbf{K}_G$ | geometrische Gesamtmatrix mit den Normalkräften der Kombination (Dynamik: des gewählten Zustands) | 12.1, 13.8 |

## Dynamik {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{M}$, $\mathbf{m}$ | Massenmatrix des Gesamtsystems bzw. eines Elements | 13.1, 13.2 |
| $\mu$ | Masse je m, $\mu = \gamma\cdot A/g$ | 13.2 |
| $g$ | Erdbeschleunigung, im Bauwesen $10\ \mathrm{m/s^2}$ | 13.2 |
| $\rho$, $J$ | Dichte, Drehmasse je m $J = \rho\cdot I_y$ | 13.2 |
| $\mathbf{m}_\varphi$ | Massenmatrix der Drehträgheit | 13.2 |
| $\omega$, $f$, $T$ | Kreisfrequenz, Eigenfrequenz, Periode | 13.1 |
| $\boldsymbol{\phi}_j$ | $j$-te Eigenform (auch Knickeigenform in 12.1) | 13.1 |
| $m$, $\theta_y$ | Knotenmasse, Massenträgheitsmoment am Knoten | 13.4 |
| $\Gamma_j$, $m_{eff,j}$ | Beteiligungsfaktor, effektive Masse | 13.7, 16.2 |
| $\mathbf{S}$ | Stabendgrößen eines Elements mit Trägheitskräften | 13.9 |
| $\mathbf{F}_{starr}$ | Volleinspanngrößen im Knotensystem, $\mathbf{F}_{starr} = \mathbf{P}_e$ | 13.9 |
| $\ddot{\mathbf{u}}_e$ | Beschleunigungen der Stabenden (absolut, mit Boden) | 13.9 |

## Nichtlineare Berechnung {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $E_t$ | Tangentenmodul ($E$ oder $0$) | 14.2 |
| $\Delta L$, $u_0$ | Längenänderung, Ersatzverlängerung aus Vorspannung | 14.3 |
| $\mathbf{K}_T$ | Tangentensteifigkeitsmatrix | 14.4 |

## Federn und Federgelenke {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $s$, $F_F$ | Federverformung, Federkraft | 15.1 |
| $c$, $c_T$ | Federsteifigkeit (Anfangssteigung), Tangente $dF_F/ds$ | 15.1 |
| $\mathbf{r}_i$ | durch das Gelenk ersetzte Zeile von $\mathbf{S}\mathbf{T}$ | 15.3 |
| $\mathbf{b}$ | Federvektor, $s = \mathbf{b}^T\boldsymbol{\Delta}_{Stab}$ | 15.3 |
| $S_G$ | Schnittgröße am Gelenk (Konvention I) | 15.3 |
| $\chi$, $s_K$, $F_K$ | Vorzeichenfaktor $\pm 1$, Verformung und Kraft im Sinn der Kennlinie | 15.3 |
| $F_{y+}$, $F_{y-}$ | Fließgrenzen für positive und negative Schnittgrößen | 15.4 |
| $s_{pl}$, $F^{tr}$ | plastische Verformung, elastische Versuchskraft | 15.4 |
| $\eta(N)$, $N_{pl}$ | Abminderung der Fließgrenzen (M-N-Interaktion), plastische Normalkraft | 15.4 |
| $\lambda$, $\Delta\lambda$, $\lambda_u$ | Laststeigerungsfaktor, Schrittweite, Traglastfaktor | 15.6 |
| $\mathbf{R}_{fest}$, $\mathbf{R}_{eigen}$ | Last des Ausgangszustands, gesteigerte Last | 15.6 |
| $\mathbf{e}_k$, $u_k$, $u_{Ziel}$ | Einheitsvektor, Verschiebung und Zielwert des Kontrollknotens | 15.7 |
| $s_r$, $F_r$, $F_R$ | Umkehrpunkt, Erstbelastungskurve (Rückgrat) | 15.8 |
| $k_0$, $k_u$, $s_y$, $s_{max}$ | Takeda: Anfangs- und Entlastungssteifigkeit, Verformungen | 15.8 |

## Zeitverlauf {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{C}$, $a_0$, $a_1$ | Dämpfungsmatrix, Rayleigh-Beiwerte (in der App $\alpha$, $\beta$) | 16.1, 16.2 |
| $\mathbf{P}$, $f(t)$ | Lastfall und Zeitfunktion der Kraftanregung | 16.1 |
| $a_{gx}$, $a_{gz}$, $u_g$ | Bodenbeschleunigung, Bodenverschiebung | 16.1 |
| $\mathbf{r}_x$, $\mathbf{r}_z$ | Einflussvektoren | 16.1 |
| $q_j$, $p_j$ | modale Koordinate, modale Anregung | 16.2 |
| $m_j$, $\xi_j$ | generalisierte Masse, Dämpfungsgrad | 16.2 |
| $\Delta t$, $\omega_D$ | Zeitschritt, gedämpfte Kreisfrequenz | 16.3 |
| $A, B, C, D$, $A', \ldots, D'$ | Koeffizienten nach Nigam-Jennings | 16.3 |
| $\mathbf{K}_L$, $r_j$ | lineare Steifigkeit (Federn mit $c$), Pseudokraft der Feder $j$ | 16.5 |
| $\mathbf{y}_n$, $G_{nj}$, $\mathbf{H}$ | Ansatzvektoren, Projektion $\mathbf{y}_n^T\mathbf{b}_j$, Kopplungsmatrix | 16.5 |
| $E_{hyst}$ | in Hysterese dissipierte Arbeit | 16.5 |
| $I(t)$, $A_k$, $\varphi_k$ | künstliches Beben: Hüllkurve, Amplitude und Phase der Schwingung $k$ | 16.6 |
| $S_e$, $S_{vorh}$ | elastisches Zielspektrum, Spektrum des erzeugten Bebens | 16.6 |
| $\beta$, $\gamma$, $\alpha$ | Beiwerte der Zeitintegration nach Newmark bzw. HHT-α | 22.2, 22.3 |
| $\mathbf{K}^*$ | wirksame Steifigkeit der Zeitintegration | 22.2 |
| $\Delta t_{cr}$, $\omega_{max}$ | Stabilitätsgrenze des Zeitschritts, größte Eigenkreisfrequenz | 22.4, 22.11 |
| $\mathbf{M}_L$ | Massenmatrix mit konzentrierten Massen | 22.11 |
| $E_{kin}$, $E_{el}$, $E_D$, $W$ | kinetische und elastische Energie, Dämpfungsarbeit, Arbeit der Lasten | 22.9 |
| $E_0$ | Energie am Anfang der Rechnung | 22.9 |
| $v_g$, $E_{kin,abs}$, $W_{abs}$ | Bodengeschwindigkeit, absolute kinetische Energie, Arbeit der Fußpunktkraft | 22.9 |
| $m_s$, $y$, $\mathbf{n}$, $g_0$ | Stoßkörper: Masse, Weg in Stoßrichtung, Richtung, Abstand am Anfang | 22.8 |
| $F_K(s)$, $k_e$ | Kontaktkraft über der Eindrückung, Steigung der Entlastung | 22.8 |
| $m_{red}$, $t_c$, $e$ | reduzierte Masse, Kontaktdauer, Stoßzahl | 22.8 |

## Bauzustände, Kriechen und Umhüllende {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $B_k$ | Bauphase $k$ | 17.1 |
| $\boldsymbol{\Delta}_{akt}$, $u_{akt}$ | Verschiebungen beim Einbau bzw. beim Setzen eines Lagers | 17.2, 17.4 |
| $e_x$, $e_z$ | Versatz des Stabendes gegenüber dem Knoten | 17.3 |
| $s_{ref}$ | Federverformung beim Schließen eines Gelenks | 17.4 |
| $J(t,\tau)$ | Kriechfunktion | 18.1 |
| $\varphi(t,\tau)$ | Kriechzahl (EC 2, bezogen auf $1{,}05\cdot E_{cm}$) | 18.1 |
| $\varepsilon_{cs}$, $\varepsilon_{cd}$, $\varepsilon_{ca}$ | Schwindmaß, Trocknungs- und autogenes Schwinden | 18.2 |
| $t$, $\tau$, $t_0$, $t_s$ | Betonalter in Tagen, Belastungsalter, Ende der Nachbehandlung | 18.1, 18.2 |
| $f_{ck}$, $f_{cm}$, $RH$, $h_0$ | Festigkeit, relative Luftfeuchte, wirksame Dicke | 18.2 |
| $\varepsilon_0$, $\gamma_0$, $\kappa_0$ | Vordehnung, Vorgleitung, Vorkrümmung | 18.3 |
| $\varphi_h$, $\mathbf{S}$, $\mathbf{S}_n$ | Kriechzahl des laufenden Schritts, Stabendkräfte am Schrittende und -anfang | 18.4 |
| $\sigma_o$, $\sigma_u$ | Normalspannung am oberen und unteren Rand | 19.3 |

## Schichtenstab {-}

| Zeichen | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $p$ | Nummer des Bernoulli-Stabes 1 bis 4, Grad von $\varepsilon_{ref}$ und $\kappa$ | 20.1, 20.4 |
| $b_i$, $\bar z_i$ | Breite und Höhe (ab Oberkante) einer Polygonzeile | 20.2 |
| $A_{s,j}$, $\bar z_j$, $\varnothing$ | Fläche, Höhe und Stabdurchmesser einer Bewehrungslage | 20.2, 20.10 |
| $z$ | Abstand von der Bezugsachse, nach unten positiv | 20.2 |
| $\varepsilon_{ref}$, $\kappa$ | Dehnung der Bezugsachse (Referenzachse), Krümmung $-w''$ | 20.2 |
| $EA$, $ES_y$, $EI_y$ | Dehn-, Koppel- und Biegesteifigkeit um die Bezugsachse ($S_y = \int z\,dA$, $I_y = \int z^2\,dA$) | 20.2 |
| $N_T$, $M_T$ | Schnittgrößen der behinderten Wärmedehnung | 20.2 |
| $h_1 \ldots h_4$ | Hermite-Funktionen der Stabenden | 20.4 |
| $a_k$, $b_k$ | Amplituden der Blasen für $u$ bzw. $w$ (innere Freiheitsgrade) | 20.4 |
| $\mathbf{b}_u$, $\mathbf{b}_\kappa$, $\mathbf{b}_w$ | $\varepsilon_{ref}$, $\kappa$ bzw. $w'$ aus den Elementfreiheitsgraden | 20.6, 20.8 |
| $n$, $\xi_g$, $w_g$ | Zahl, Lage und Gewicht der Integrationspunkte | 20.5 |
| $\mathbf{G}$ | geometrische Matrix $\int \mathbf{b}_w\,\mathbf{b}_w^T\,dx$ | 20.8 |
| $f_{cm}$, $f_{ctm}$, $E_{cm}$ | mittlere Druck- und Zugfestigkeit, E-Modul des Betons | 20.10 |
| $\varepsilon_{c1}$, $\varepsilon_{cu1}$ | Stauchung beim Höchstwert, Bruchstauchung | 20.10 |
| $f_{yk}$, $k$, $\varepsilon_{uk}$ | Streckgrenze, Verhältnis $f_t/f_y$, Dehnung bei Höchstlast des Betonstahls | 20.10 |
| $\tau_{b0}$, $\tau_{b1}$ | Verbundspannung vor und nach dem Fließen (Zuggurt) | 20.10 |
| $s_r$, $\lambda$, $\rho$ | Rissabstand, Faktor auf $s_{r0}$, Bewehrungsgrad der wirksamen Zugzone | 20.10 |
| $\sigma_{sr}$, $\varepsilon_{sm}$, $w_r$ | Stahlspannung im Riss, mittlere Stahldehnung, Rissbreite | 20.10 |
| $k_{11}$, $k_{12}$, $k_{22}$ | Tangente des Querschnitts $EA_t$, $ES_{y,t}$, $EI_{y,t}$ | 20.10 |
| $P_i$, $n_i$ | Legendre-Polynome und Koeffizienten des Normalkraftfeldes | 20.10 |

**Doppelte Belegungen.** Einige Buchstaben sind in der Literatur so fest vergeben, dass sie hier je nach Kapitel
etwas anderes bedeuten. Der Zusammenhang macht es eindeutig:

- $\alpha$: Stabwinkel; mit Index $\alpha_T$, $\alpha_P$, $\alpha_{cr}$ siehe oben; Beiwert des Verfahrens HHT-α (22.3).
- $T$: Temperatur ($T_o$, $T_u$, $T_s$), Transversalkraft (11.5), Periode (13.1); fett $\mathbf{T}$ für
  Transformationsmatrizen.
- $n$: Längslast; in 6.2 die Nummer einer Gleichung.
- $M$: Moment und Einzelmoment; fett $\mathbf{M}$ für die Massenmatrix.
- $N$: Normalkraft; fett $\mathbf{N}_w$, $\mathbf{N}_\varphi$ für die Ansatzfunktionen.
- $A$: Querschnittsfläche; fett $\mathbf{A}$ für die Matrix in 4.1 und $\mathbf{A}_j$ für Lagerkräfte.
- $m$: Knotenmasse; fett $\mathbf{m}$ für die Elementmassenmatrix.
- $\lambda$: Abkürzung $12\cdot\eta/L^2$ (4.4); Laststeigerungsfaktor (15.6).
- $\eta$: Schubverformungsparameter (3.3); Ordinate der Einflusslinie (Kapitel 23).
- $\varphi$: Drehwinkel (Freiheitsgrad); $\varphi(t,\tau)$ Kriechzahl (18.1).
- $\tau$: Betonalter bei Belastung (18.1); Schubspannung (3.3.1, 20.7).
- $\xi$: bezogene Koordinate $x/L$; mit Index $\xi_j$ Dämpfungsgrad (16.2).
- $\mathbf{r}$: $\mathbf{r}_i$ ersetzte Zeile beim Federgelenk (15.3), $\mathbf{r}_x$, $\mathbf{r}_z$
  Einflussvektoren (16.1); normal gedruckt $r_j$ Pseudokraft (16.5).
- $\mathbf{C}$, $C$: fett Dämpfungsmatrix, normal $C_1 \ldots C_4$ Integrationskonstanten und $C$ Koeffizient nach
  Nigam-Jennings.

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
- die elastische Bettung nach Winkler und die Schubbettung (Zwei-Parameter-Modell).

Teil 3 (Kapitel 11 und 12) behandelt

- die Theorie II. Ordnung mit geometrischer Steifigkeitsmatrix, Iteration und Ersatzimperfektionen,
- die Knickeigenwerte.

Teil 4 (Kapitel 13) behandelt die Dynamik: Massenmatrix, Knotenmassen, Eigenfrequenzen und
Beteiligungsfaktoren.

Teil 5 (Kapitel 14 und 15) behandelt die nichtlineare Berechnung:

- Fachwerkstäbe, die nur Zug- oder nur Druckkräfte übertragen,
- Knotenfedern und Federgelenke mit linearen, elastisch-plastischen und polygonalen Kennlinien, Laststeigerung,
  Wegsteuerung und Hysterese.

Teil 6 (Kapitel 16) behandelt den Zeitverlauf: modale Zerlegung, Bodenbeschleunigung, Lösung nach
Nigam-Jennings und die nichtlineare Rechnung mit Federn (Fast Nonlinear Analysis).

Teil 7 (Kapitel 17 bis 19) behandelt Bauzustände (Ein- und Ausbau von Stäben, Lagern und Gelenken), Kriechen und
Schwinden nach EC 2 und die Umhüllende über mehrere Kombinationen.

Teil 8 (Kapitel 20) behandelt den Schichtenstab für Stahlbeton: Querschnitt aus Schichten und Bewehrungslagen,
Ansatzfunktionen mit Blasen, numerische Integration, gerissener Beton, Zuggurtmodell und die gemischte
Formulierung für die Normalkraft.

Teil 9 (Kapitel 21 und 22) behandelt das Antwortspektrum nach EC 8 und die Zeitintegration am vollen System nach Newmark
und HHT-α und mit zentralen Differenzen, auch mit Stoßkörper.

Teil 10 (Kapitel 23) behandelt die Einflusslinien.

## Annahmen

- Ebene Stabwerke in der $x$-$z$-Ebene, Belastung in dieser Ebene.
- Linear-elastischer Werkstoff. Die Option „nichtlinear“ für Zug- und Druckstäbe behandelt Kapitel 14, nichtlineare
  Federn Kapitel 15, den Schichtenstab mit gerissenem Beton und fließendem Stahl Kapitel 20.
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

## Welche Stabart kann was? {#stabarten-tabelle}

Die Art des Stabes wählst du im Dialog Stab-Eigenschaften. Mit „Timoshenko, 2 Knoten“ rechnest du die meisten Aufgaben. Dieser Stab löst
die Differentialgleichung nach Theorie I. Ordnung exakt (Kapitel 4). Für Theorie II. Ordnung, Bettung und Elementmassen werden die
Ansatzfunktionen aus der Lösung nach Theorie I. Ordnung verwendet (Abschnitt 4.4). Dort ist er ein Finites Element, das zu einer
Näherungslösung führt. Sie wird genauer, wenn du den Stab in mehrere Elemente teilst (Kapitel 8). „Bernoulli
Schichten“ ist der Bernoulli-Stab mit Schichtenquerschnitt, in diesem Handbuch heißt er **Schichtenstab** (Kapitel 20). Den Rubin-Stab
beschreibt Abschnitt 11.6, den Bernoulli-Stab mit normalem Querschnitt das Ende von Kapitel 20, den Fachwerkstab Kapitel 14.
„ja“ heißt: geht. Steht eine Zahl dabei, gilt die Anmerkung unter der Tabelle.

| | Timoshenko | Rubin | Bernoulli normal | Bernoulli Schichten | Fachwerk |
|:------------------------------|:------------:|:-------:|:----------:|:----------:|:----------:|
| **Querschnitt und Stab** | | | | | |
| Schubverformung | ja | ja ^1^ | – | – | – |
| veränderlicher Querschnitt (Voute) | – | ja | – | ja | – |
| Bewehrung | ja | ja ^1^ | – | ja | – |
| Spannglieder | ja ^2,3^ | – | – | ja ^3^ | – |
| Gelenke, Federgelenke, starre Enden | ja | ja | ja | ja | – |
| Bettung und Schubbettung | ja | ja | ja | ja | – |
| **Lasten auf dem Stab** | | | | | |
| Streckenlast, Temperatur, Spannschloss | ja | ja | ja | ja | ja |
| Einzellast, Teilstreckenlast | ja | ja | ja | ja | – |
| zentrische Vorspannung $\sigma_V$ | ja | ja ^1^ | ja | ja ^4^ | ja |
| Unstetigkeit (Sprung, Knick) | ja ^10^ | ja ^10^ | ja ^10^ | – | nur $\Delta u$ ^10^ |
| **Statik** | | | | | |
| Einflusslinien ^11^ | ja | ja | ja | – | nur $N$, $u$, $w$ ^12^ |
| Theorie II. Ordnung, Knicklast $\alpha_{cr}$ | ja | ja | ja | ja | ja |
| Theorie II. Ordnung ohne Elementteilung genau | – | ja | ja ^5^ | ja ^5^ | – |
| Zugkraft versteift den Stab (Theorie II. Ordnung) | – | ja | – | ja ^6^ | – |
| nichtlineares Material | – | – | – | ja | ja ^7^ |
| nichtlineare Federgelenke, Fließgelenke | ja | ja | ja | ja | – |
| Bauzustände | ja ^13^ | – | ja | ja ^13^ | ja |
| Kriechen und Schwinden | ja ^8^ | – | – | ja ^14^ | ja ^8^ |
| **Dynamik** | | | | | |
| Eigenfrequenzen, Eigenformen | ja | ja | ja | ja | ja |
| Zeitverlauf (modal, Zeitintegration) | ja | – | ja | ja ^9^ | ja |
| Antwortspektrum | ja | – | ja | ja | ja |

Anmerkungen:

1. nicht mit Voute; die Voute gibt es beim Rubin-Stab für Rechteck, I-Querschnitt, Rohr und Vollkreis
2. nur mit linearem Material; ohne Verbund außerdem nur nach Theorie I. Ordnung, ohne Bauzustände und Kriechen
3. ohne Verbund nur in der Statik, nicht in der Dynamik
4. nur über Spannglieder
5. fast genau ab Bernoulli 2; Bernoulli 1 musst du teilen wie den Timoshenko-Stab
6. nur mit nichtlinearem Material
7. als „nur Zug“ oder „nur Druck“
8. nicht mit Spanngliedern ohne Verbund; beim Fachwerkstab nur für „Zug + Druck“
9. Zeitintegration nur mit linearem Material
10. nur in der Statik, $\Delta w$ nur nach Theorie I. Ordnung; nicht mit Bauzuständen, Kriechen und Spanngliedern ohne Verbund
11. nur Theorie I. Ordnung, linear, am Endsystem; nicht mit Spanngliedern ohne Verbund (Kapitel 23)
12. nur für „Zug + Druck“; die Last steht in den Knoten
13. mit Spanngliedern ohne Verbund nur beim Schichtenstab; dort auch nichtlinear mit gerissenem Beton (Kapitel 17)
14. auch mit Spanngliedern; mit nichtlinearem Material auch mit gerissenem Beton (Kapitel 20)

Verschiedene Stabarten darfst du in einem System mischen. Bei der Dynamik zählt dann das ganze System: Schon ein einziger Rubin-Stab
schließt den Zeitverlauf und das Antwortspektrum aus.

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
  $dw_v = \gamma_m\cdot dx$, also ist $dw_v/dx = \gamma_m$.
- **Biegung:** Der Querschnitt dreht sich um $\beta$ und bleibt senkrecht zur Biegelinie $w_b$. Das rechte Ufer
  liegt deshalb um $dw_b = \beta\cdot dx$ tiefer als das linke, also ist $dw_b/dx = \beta$. Die Gleitung $\gamma_m$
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
\gamma_m = \frac{V}{GA_s} .
$$

Zum Minuszeichen in der mittleren Gleichung: Ein positives Moment $M$ (Zug unten) krümmt das Element so, dass
das rechte Ufer weniger stark im Uhrzeigersinn gedreht ist als das linke: links $\beta$, rechts $\beta + d\beta$
mit $d\beta < 0$ (Bild 3.2, rechts). Die Änderung $d\beta$ der Querschnittsdrehung ist also negativ, deshalb
wird ein Minuszeichen eingeführt.

Dabei ist

- $\kappa_T = \alpha_T\cdot\Delta T / h$ die Krümmung aus einem Temperaturunterschied $\Delta T = T_u - T_o$
  (wird bei den Elementlasten behandelt),
- $G = \dfrac{E}{2\cdot(1+\nu)}$ der Schubmodul mit der Querdehnzahl $\nu$,
- $A_s = \kappa_s \cdot A$ die Schubfläche mit dem **Schubfaktor** $\kappa_s$ aus der Querschnittseingabe
  (z. B. $5/6$ für das Rechteck, Herleitung und Grenzen in Abschnitt 3.3.1).

Für die Schubverformung führen wir die Abkürzung

$$
\eta = \frac{EI_y}{GA_s} \qquad (\text{Einheit } \mathrm{m}^2)
$$

ein. Beim schubstarren Stab (Schubfaktor $0$ in d2beam) ist $\eta = 0$.

In d2beam kann die Dehnsteifigkeit mit einem Faktor (`faktor_dehn`) multipliziert werden, z. B. um einen Stab
näherungsweise dehnstarr zu machen. Er steckt im Folgenden in $EA$.

### Schubfaktor aus der Formänderungsarbeit

Der Timoshenko-Balken kennt nur eine mittlere Gleitung $\gamma_m$ je Querschnitt. In Wirklichkeit ist die
Schubspannung über die Höhe veränderlich, am oberen und unteren Rand ist sie null. Der Schubfaktor $\kappa_s$ gleicht
das aus: Er wird so gewählt, dass die mittlere Gleitung dieselbe Formänderungsarbeit leistet wie die veränderlichen
Schubspannungen. **Er ist eine Näherung**, denn schon der angenommene Verlauf der Schubspannungen ist eine.

**Schubspannung.** Aus dem Gleichgewicht eines Stabstücks $dx$ folgt beim konstanten, ungerissenen Querschnitt

$$
\tau(z) = \frac{V\cdot S(z)}{I_y\cdot b(z)} .
$$

Dabei ist $b(z)$ die Breite in der Höhe $z$ und $S(z)$ das statische Moment der Fläche oberhalb von $z$, bezogen auf die
Schwerachse. Das Vorzeichen von $S$ spielt im Folgenden keine Rolle, weil $S$ nur im Quadrat vorkommt. Die Formel setzt
voraus, dass $\tau$ über die Breite $b$ gleichmäßig verteilt ist.

**Gleiche Arbeit.** Je Längeneinheit des Stabes leisten die Schubspannungen die Arbeit auf der linken Seite. Rechts steht
die Arbeit der Querkraft an der mittleren Gleitung $\gamma_m = V/(G\cdot\kappa_s\cdot A)$:

$$
\frac{1}{2}\cdot\int_A \frac{\tau^2}{G}\,dA = \frac{1}{2}\cdot\frac{V^2}{G\cdot\kappa_s\cdot A} .
$$

Mit $dA = b(z)\,dz$ und der Schubspannung von oben wird die linke Seite zu

$$
\frac{1}{2}\cdot\int_A \frac{\tau^2}{G}\,dA
= \frac{1}{2}\cdot\frac{V^2}{G\cdot I_y^2}\cdot\int \frac{S(z)^2}{b(z)}\,dz .
$$

$V$ und $G$ kürzen sich heraus. Der Schubfaktor hängt also nur von der Form des Querschnitts ab:

$$
\boxed{\ \frac{1}{\kappa_s} = \frac{A}{I_y^2}\cdot\int \frac{S(z)^2}{b(z)}\,dz\ }
$$

**Rechteck von Hand.** Mit $z$ ab der Schwerachse ist der Betrag des statischen Moments

$$
S(z) = \frac{b}{2}\cdot\left( \frac{h^2}{4} - z^2 \right), \qquad
\int_{-h/2}^{h/2} \frac{S(z)^2}{b}\,dz = \frac{b\cdot h^5}{120} .
$$

Mit $A = b\cdot h$ und $I_y = b\cdot h^3/12$ folgt

$$
\frac{1}{\kappa_s} = b\cdot h\cdot\frac{144}{b^2\cdot h^6}\cdot\frac{b\cdot h^5}{120} = \frac{6}{5},
\qquad \kappa_s = \frac{5}{6} .
$$

**Plattenbalken.** Platte $100/15$ cm, Steg $30/45$ cm: $A = 2850$ cm², Schwerpunkt $21{,}71$ cm unter der Oberkante,
$I_y = 895411$ cm⁴. Das Integral ist in der Platte $0{,}293\cdot 10^8$ cm⁶ und im Steg $4{,}352\cdot 10^8$ cm⁶, zusammen
$4{,}645\cdot 10^8$ cm⁶. Damit ist

$$
\kappa_s = \frac{895411^2}{2850\cdot 4{,}645\cdot 10^8} = 0{,}606, \qquad A_s = \kappa_s\cdot A = 1726\ \mathrm{cm^2} .
$$

Fast der ganze Beitrag kommt aus dem Steg. Die Schubfläche ist deshalb ungefähr Stegbreite mal Gesamthöhe
($30\cdot 60 = 1800$ cm²), die breite Platte hilft beim Schub kaum mit.

**In d2beam.** Bei der Querschnittsart **Polygon** berechnet d2beam $\kappa_s$ nach dieser Formel. Zwischen zwei
Polygonzeilen teilt es die Höhe in 200 Streifen, addiert $S(z)$ von oben nach unten auf und bildet das Integral mit den
Werten in Streifenmitte. Bewehrung geht nicht ein. Der Wert gilt erst, wenn du ihn im Dialog mit **übernehmen** und
**ok** bestätigst. Sonst bleibt der eingetragene Schubfaktor stehen, voreingestellt ist $0$, also schubstarr.

**I-Querschnitt, Rohr und Vollkreis.** Bei diesen Querschnittsarten gibst du die Maße ein, d2beam rechnet daraus $A$,
$I_y$ und $\kappa_s$. Der I-Querschnitt besteht aus drei Blechen, auf Wunsch mit Ausrundungen. Sein
$\kappa_s$ folgt aus der Formel von oben. Für $h = 40$ cm, $b = 18$ cm, $t_w = 0{,}86$ cm und $t_f = 1{,}35$ cm (die Bleche
eines IPE 400) ergibt sich $A = 80{,}7$ cm², $I_y = 21876$ cm⁴ und $\kappa_s = 0{,}419$. Das gewalzte Profil hat wegen der
Ausrundungen $I_y = 23130$ cm⁴, also gut 5 % mehr.

**Ausrundungen.** Zwischen Steg und Flansch bleibt je Ecke ein Quadrat $r\cdot r$ minus Viertelkreis übrig. Fläche,
Abstand des Schwerpunkts von der Innenseite des Flansches und Eigenträgheitsmoment sind

$$
A_r = \left(1-\frac{\pi}{4}\right)\cdot r^2 = 0{,}2146\cdot r^2, \qquad
e_r = \frac{10-3\pi}{12-3\pi}\cdot r = 0{,}2234\cdot r,
$$

$$
I_r = \left(\frac{1}{3}-\frac{\pi}{16}-\frac{1}{9\cdot(4-\pi)}\right)\cdot r^4 = 0{,}00755\cdot r^4 .
$$

Alle vier Ecken zusammen ergeben mit dem Steineranteil

$$
\Delta A = 4\cdot A_r, \qquad \Delta I_y = 4\cdot\left[ I_r + A_r\cdot\left( \frac{h}{2}-t_f-e_r \right)^2 \right] .
$$

Beim IPE 400 mit $r = 2{,}1$ cm ist $\Delta A = 3{,}79$ cm² und $\Delta I_y = 1252$ cm⁴, zusammen $A = 84{,}46$ cm² und
$I_y = 23128$ cm⁴ wie in der Profiltabelle. Das Eigenträgheitsmoment $I_r$ trägt dazu fast nichts bei, der Zuwachs kommt aus dem
Steineranteil. Der Schubfaktor wird mit den Ausrundungen etwas kleiner ($0{,}411$), weil $A$ stärker wächst als die Schubfläche.

Beim Rohr und beim Vollkreis verläuft die Schubspannung am Rand parallel zum Rand, die Annahme „gleichmäßig über die Breite“
passt dort schlecht. d2beam nimmt deshalb die Formel von Cowper [29], in der auch die Querdehnzahl $\nu$ steht. Mit
$m = d/D$ (Durchmesser innen durch außen) lautet sie

$$
\kappa_s = \frac{6\cdot(1+\nu)\cdot(1+m^2)^2}{(7+6\cdot\nu)\cdot(1+m^2)^2 + (20+12\cdot\nu)\cdot m^2} .
$$

| Querschnitt | $\nu = 0$ | $\nu = 0{,}3$ |
|---|---|---|
| Vollkreis ($m = 0$) | $0{,}857$ | $0{,}886$ |
| sehr dünnes Rohr ($m \to 1$) | $0{,}500$ | $0{,}531$ |

Beim dünnen Rohr wirkt also ungefähr die halbe Fläche.

**Warum es eine Näherung ist.**

- In breiten Platten und Flanschen ist $\tau$ nicht gleichmäßig über die Breite verteilt. Außerdem wirken dort waagerechte
  Schubspannungen, die in der Formel fehlen. Bei Plattenbalken, I-Querschnitten und Hohlkästen ist $\kappa_s$ deshalb
  ungenauer als beim Rechteck.
- An schrägen Rändern verläuft die Schubspannung parallel zum Rand. Ihr waagerechter Anteil fehlt ebenfalls.
- Der Einfluss der Querdehnung ist nicht enthalten. Cowper [29] erhält für das Rechteck
  $\kappa_s = 10\cdot(1+\nu)/(12 + 11\cdot\nu)$, mit $\nu = 0{,}2$ also $0{,}845$ statt $0{,}833$.
- Risse im Stahlbeton verringern die Schubsteifigkeit viel stärker, als es der Schubfaktor beschreibt.

**Wie genau muss er sein?** Beim Einfeldträger mit Gleichlast ist das Verhältnis der Durchbiegungen in Feldmitte aus Schub
und aus Biegung

$$
\frac{w_v}{w_b} = \frac{q\cdot L^2/(8\cdot GA_s)}{5\cdot q\cdot L^4/(384\cdot EI_y)} = \frac{48}{5}\cdot\frac{\eta}{L^2} .
$$

Für ein Rechteck mit $\nu = 0{,}2$ und $L/h = 10$ sind das $2{,}3$ %. Ist $\kappa_s$ um 10 % falsch, ändert sich
die gesamte Durchbiegung nur um etwa $0{,}2$ %. Bei schlanken Stäben genügt die Näherung also. Bei gedrungenen Trägern, kurzen
Stützen und Wandscheiben ist der Schubanteil groß, dort wirkt sich ihre Ungenauigkeit stärker aus.

## Lösung der Differentialgleichungen für den unbelasteten Stab

Für die Steifigkeitsmatrix genügt der unbelastete Stab ($q = 0$, $\kappa_T = 0$). Die Lasten kommen bei den
Elementlasten hinzu. Mit den Integrationskonstanten $C_1 \ldots C_4$ erhält man durch fortgesetzte Integration

$$
\begin{aligned}
V(x) &= C_1 , \\
M(x) &= C_1\cdot x + C_2 , \\
\beta(x) &= -\frac{1}{EI_y}\cdot\left( C_1\cdot\frac{x^2}{2} + C_2\cdot x \right) + C_3 , \\
w(x) &= -\frac{1}{EI_y}\cdot\left( C_1\cdot\frac{x^3}{6} + C_2\cdot\frac{x^2}{2} \right) + C_3\cdot x + C_4
        + \frac{\eta}{EI_y}\cdot C_1\cdot x .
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
\dfrac{L\cdot\eta}{EI_y} - \dfrac{L^3}{6\cdot EI_y} & -\dfrac{L^2}{2\cdot EI_y} & L & 1 \\
\dfrac{L^2}{2\cdot EI_y} & \dfrac{L}{EI_y} & -1 & 0
\end{bmatrix}
\begin{bmatrix} C_1 \\ C_2 \\ C_3 \\ C_4 \end{bmatrix}
\qquad \text{kurz} \quad \boldsymbol{\delta}_b = \mathbf{A}\,\mathbf{C} .
$$

Mit dem **Schubparameter**

$$
\psi = \frac{1}{1 + \dfrac{12\cdot\eta}{L^2}} = \frac{1}{1 + \dfrac{12\cdot EI_y}{GA_s\cdot L^2}}
\qquad (\psi = 1 \text{ beim schubstarren Stab})
$$

lautet die Lösung $\mathbf{C} = \mathbf{A}^{-1}\boldsymbol{\delta}_b$:

$$
\begin{aligned}
C_1 &= \frac{EI_y\cdot\psi}{L^3}\cdot\left( -12\cdot w_a + 6\cdot L\cdot\varphi_a + 12\cdot w_e + 6\cdot L\cdot\varphi_e \right), \\
C_2 &= \frac{EI_y}{L^2}\cdot\left( 6\cdot\psi\cdot w_a - (1+3\cdot\psi)\cdot L\cdot\varphi_a - 6\cdot\psi\cdot w_e + (1-3\cdot\psi)\cdot L\cdot\varphi_e \right), \\
C_3 &= -\varphi_a , \qquad C_4 = w_a .
\end{aligned}
$$

Die Stabendgrößen folgen aus $V$ und $M$ an den Stabenden mit den Beziehungen aus Abschnitt 2.3:

$$
V_a = -C_1, \quad M_a = -C_2, \quad V_e = C_1, \quad M_e = C_1\cdot L + C_2 .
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
N = \sigma\cdot A = EA\cdot\big(u' - \varepsilon_0\big) + \sigma_V\cdot A .
$$

**Gleichgewicht** am Element $dx$ (Bild 4.1, unten): $-N + (N + dN) + n\cdot dx = 0$, also $N' = -n$. Mit dem
Werkstoffgesetz und konstantem $EA$, $\varepsilon_0$, $\sigma_V$ folgt die Differentialgleichung

$$
EA\cdot u'' = -n .
$$

**Integration** zweimal nach $x$:

$$
u(x) = -\frac{n}{EA}\cdot\frac{x^2}{2} + C_1\cdot x + C_2 .
$$

**Randbedingungen** $u(0) = u_a$ und $u(L) = u_e$ liefern $C_2 = u_a$ und
$C_1 = (u_e - u_a)/L + n\cdot L/(2\cdot EA)$, also

$$
\begin{aligned}
u(x) &= \Big(1 - \frac{x}{L}\Big)\cdot u_a + \frac{x}{L}\cdot u_e + \frac{n\cdot x\cdot(L - x)}{2\cdot EA}, \\
N(x) &= EA\cdot\frac{u_e - u_a}{L} + n\cdot\Big(\frac{L}{2} - x\Big) - EA\cdot\varepsilon_0 + \sigma_V\cdot A .
\end{aligned}
$$

**Stabendkräfte.** Schneidet man die Stabenden frei, gilt am Anfang $F_a + N(0) = 0$ und am Ende
$F_e - N(L) = 0$ (Konvention II, beide Kräfte positiv in $x$-Richtung). Damit:

$$
\begin{bmatrix} F_a \\ F_e \end{bmatrix} =
\frac{EA}{L}\cdot\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}
\begin{bmatrix} u_a \\ u_e \end{bmatrix}
+ EA\cdot\varepsilon_0\cdot\begin{bmatrix} 1 \\ -1 \end{bmatrix}
+ \sigma_V\cdot A\cdot\begin{bmatrix} -1 \\ 1 \end{bmatrix}
+ \frac{n\cdot L}{2}\cdot\begin{bmatrix} -1 \\ -1 \end{bmatrix} .
$$

Der erste Term ist die Steifigkeitsmatrix des Längsanteils, die übrigen sind die Volleinspanngrößen der Lasten.
Sie kommen in Kapitel 7 wieder: Längslast (Abschnitt 7.4, dort auch trapezförmig), Temperatur mit
$\varepsilon_0 = \alpha_T\cdot T_s$ (Abschnitt 7.5) und Vorspannung (Abschnitt 7.7). Die konstanten Größen
$\varepsilon_0$ und $\sigma_V$ ändern den Verlauf von $u(x)$ nicht, nur die Normalkraft.

## Die Steifigkeitsbeziehung

Zusammengefasst ergibt sich die Steifigkeitsbeziehung $\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta}$
(ohne Lasten) mit

$$
\mathbf{k} =
\begin{bmatrix}
\dfrac{EA}{L} & 0 & 0 & -\dfrac{EA}{L} & 0 & 0 \\[2mm]
0 & \dfrac{12\cdot EI_y\cdot\psi}{L^3} & -\dfrac{6\cdot EI_y\cdot\psi}{L^2} & 0 & -\dfrac{12\cdot EI_y\cdot\psi}{L^3} & -\dfrac{6\cdot EI_y\cdot\psi}{L^2} \\[2mm]
0 & -\dfrac{6\cdot EI_y\cdot\psi}{L^2} & \dfrac{(1+3\cdot\psi)\cdot EI_y}{L} & 0 & \dfrac{6\cdot EI_y\cdot\psi}{L^2} & \dfrac{(3\cdot\psi-1)\cdot EI_y}{L} \\[2mm]
-\dfrac{EA}{L} & 0 & 0 & \dfrac{EA}{L} & 0 & 0 \\[2mm]
0 & -\dfrac{12\cdot EI_y\cdot\psi}{L^3} & \dfrac{6\cdot EI_y\cdot\psi}{L^2} & 0 & \dfrac{12\cdot EI_y\cdot\psi}{L^3} & \dfrac{6\cdot EI_y\cdot\psi}{L^2} \\[2mm]
0 & -\dfrac{6\cdot EI_y\cdot\psi}{L^2} & \dfrac{(3\cdot\psi-1)\cdot EI_y}{L} & 0 & \dfrac{6\cdot EI_y\cdot\psi}{L^2} & \dfrac{(1+3\cdot\psi)\cdot EI_y}{L}
\end{bmatrix} .
$$

Im Programm: `berechneLokaleElementsteifigkeitmatrix`, Matrix `estm`.

**Kontrolle schubstarr:** Mit $\psi = 1$ wird $(1+3\cdot\psi) = 4$ und $(3\cdot\psi-1) = 2$. Man erhält die bekannte
Steifigkeitsmatrix des Bernoulli-Balkens mit $4\cdot EI_y/L$, $2\cdot EI_y/L$, $6\cdot EI_y/L^2$ und $12\cdot EI_y/L^3$.

**Einfluss der Schubverformung:** In der Literatur wird oft $\Phi = 12\cdot EI_y/(GA_s\cdot L^2)$ verwendet, also
$\psi = 1/(1+\Phi)$. Dann lauten die Biegeterme $\frac{(4+\Phi)\cdot EI_y}{(1+\Phi)\cdot L}$ und
$\frac{(2-\Phi)\cdot EI_y}{(1+\Phi)\cdot L}$. Für einen Rechteckquerschnitt aus Stahlbeton mit $h/L = 1/10$ ist
$\Phi \approx 0{,}03$; die Schubverformung spielt erst bei gedrungenen Stäben ($h/L \gtrsim 1/5$) eine
nennenswerte Rolle.

## Ansatzfunktionen

Setzt man die Konstanten in $w(x)$ und $\varphi(x) = -\beta(x)$ ein, erhält man die Verformungen im Inneren des
unbelasteten Stabes als Funktion der Stabendverformungen:

$$
w(x) = \mathbf{N}_w(x)\,\boldsymbol{\delta}_b , \qquad \varphi(x) = \mathbf{N}_\varphi(x)\,\boldsymbol{\delta}_b ,
\qquad \boldsymbol{\delta}_b = [w_a,\ \varphi_a,\ w_e,\ \varphi_e]^T .
$$

Mit $\xi = x/L$ und $\lambda = 12\cdot\eta / L^2$ (also $\psi = 1/(1+\lambda)$):

$$
\begin{aligned}
N_{w,1} &= \psi\cdot\left(1 - 3\cdot\xi^2 + 2\cdot\xi^3 + \lambda\cdot(1-\xi)\right), \\
N_{w,2} &= -\psi\cdot L\cdot\xi\cdot\left( 1 - 2\cdot\xi + \xi^2 + \tfrac{\lambda}{2}\cdot(1-\xi) \right), \\
N_{w,3} &= \psi\cdot\left(3\cdot\xi^2 - 2\cdot\xi^3 + \lambda\cdot\xi\right), \\
N_{w,4} &= \psi\cdot L\cdot\xi\cdot\left( \xi - \xi^2 + \tfrac{\lambda}{2}\cdot(1-\xi) \right).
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
t_{00} = \cos\alpha\cdot\cos\vartheta - \sin\alpha\cdot\sin\vartheta = \cos(\alpha+\vartheta), \qquad
t_{01} = \sin\alpha\cdot\cos\vartheta + \cos\alpha\cdot\sin\vartheta = \sin(\alpha+\vartheta).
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
Abstand $\ell_a$ um $\ell_a\cdot\varphi_K$, also entgegen der positiven $w$-Richtung (Bild 5.4):

$$
u_a = u_K, \qquad w_a = w_K - \ell_a\cdot\varphi_K, \qquad \varphi_a = \varphi_K .
$$

Am Stabende liegt der Punkt $e$ **vor** dem Knoten $K_e$, das Vorzeichen kehrt sich um:
$w_e = w_K + \ell_e\cdot\varphi_K$. In Matrizenform:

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
F_a = F_K, \qquad V_a = V_K, \qquad M_a = M_K + \ell_a\cdot V_K .
$$

Am Stabende entsprechend $M_e = M_K - \ell_e\cdot V_K$. In Matrizenform ist das gerade die inverse transponierte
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
$-\ell_a$ in der Zeile von $w_a$. Damit ist $M_{K} = -\ell_a\cdot V_a$ und
$M_a = M_K + \ell_a\cdot V_a = 0$, wie es sein muss.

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
Element die Matrix $\mathbf{k} + \alpha\cdot N\cdot\mathbf{k}_\sigma$. Dabei ist $\mathbf{k}_\sigma$ die geometrische
Steifigkeitsmatrix eines Elements für $N = 1$ (Abschnitt 11.2). Aus ihr entsteht die Gesamtmatrix
$\mathbf{K}_G$ des Systems (Kapitel 12). Streng genommen müsste man diese ganze Matrix
kondensieren:

$$
\mathbf{k}^*(\alpha) = \left(\mathbf{k}_{rr} + \alpha\cdot N\cdot\mathbf{k}_{\sigma,rr}\right)
- \left(\mathbf{k}_{rc} + \alpha\cdot N\cdot\mathbf{k}_{\sigma,rc}\right)
\left(\mathbf{k}_{cc} + \alpha\cdot N\cdot\mathbf{k}_{\sigma,cc}\right)^{-1}
\left(\mathbf{k}_{cr} + \alpha\cdot N\cdot\mathbf{k}_{\sigma,cr}\right) .
$$

Wegen der Inversen hängt $\mathbf{k}^*$ nicht mehr linear von $\alpha$ ab, das Eigenwertproblem ist nicht mehr
von der Form $(\mathbf{K} - \alpha\cdot\mathbf{K}_G)\,\boldsymbol{\phi} = \mathbf{0}$. Die übliche Abhilfe ist,
$\mathbf{k}_\sigma$ mit derselben Transformation wie $\mathbf{k}$ zu reduzieren. Damit wird für die gelenkigen
Verformungen der Zusammenhang aus Theorie I. Ordnung erzwungen. Das ist eine Ritz-Näherung: Der Knickeigenwert
wird **überschätzt**, also auf der unsicheren Seite. Mit zusätzlichen Freiheitsgraden werden $\mathbf{k}$ und
$\mathbf{k}_\sigma$ mit demselben $\mathbf{T}_U$ transformiert, und die Gelenkverdrehungen sind beim Knicken
frei. Das Eigenwertproblem bleibt linear und ist im Rahmen der Elementansätze exakt.

**Beispiel:** Eine Pendelstütze (Momentengelenke an beiden Enden, schubstarr) mit einem Element. Kondensiert
bleibt vom Biegeanteil nur die Starrkörperdrehung übrig. Die Pendelstütze kann dann selbst nicht knicken,
erfasst wird nur ihre abtreibende Wirkung auf das übrige System. Mit zusätzlichen Freiheitsgraden ergibt sich
mit einem Element $N_{cr} = 12\cdot EI_y/L^2$, also 22 % über der Eulerlast $\pi^2\cdot EI_y/L^2$. Mit zwei Elementen
liegt der Wert noch 0,8 % darüber, mit vier Elementen 0,05 %.

**3. Massenmatrix in der Dynamik.** Für die Eigenfrequenzen (Kapitel 13) gilt dasselbe: Eine Massenmatrix lässt
sich nicht exakt kondensieren. Die Reduktion mit der Transformation der Steifigkeitsmatrix heißt
Guyan-Reduktion [6]. Sie überschätzt die Eigenfrequenzen. Mit zusätzlichen Freiheitsgraden geht die
konsistente Massenmatrix unverändert über $\mathbf{T}_U^T\,\mathbf{m}\,\mathbf{T}_U$ in das Gesamtsystem ein.

**4. Nichtlineare Berechnungen.** Bei Theorie II. Ordnung (Kapitel 11) ändert sich die Normalkraft $N$ in
jedem Iterationsschritt und damit auch $\mathbf{k} + N\cdot\mathbf{k}_\sigma$. Kondensierte Matrizen müssten in
jedem Schritt neu gebildet werden, und die Rückrechnung muss genau mit den Matrizen desselben Schritts
erfolgen. Sonst ist die Gelenkbedingung nicht mehr genau erfüllt, und das Gleichgewicht zwischen äußeren und
inneren Kräften im Abbruchkriterium (Abschnitt 11.3) passt nicht mehr zusammen. Mit zusätzlichen
Freiheitsgraden ist die Gelenkbedingung $F_G = 0$ eine gewöhnliche Zeile des Gesamtgleichungssystems und wird in
jedem Schritt mit erfüllt. Ein Gelenk, das erst während der Berechnung entsteht, oder eine Drehfeder statt
eines Gelenks lässt sich ebenso einfach einbauen: Die Feder verbindet dann nur den Gelenkfreiheitsgrad
$\Delta_G$ mit der Knotendrehung $\Phi_K$. So rechnet d2beam die Federgelenke (Kapitel 15).

**Was kostet das?** Das Gesamtgleichungssystem wird um einen Freiheitsgrad je Gelenk größer, und die
Bandbreite wächst (Abschnitt 6.1). Für die Systemgrößen, für die d2beam gedacht ist, spielt beides keine
Rolle. Sind an einem Knoten alle Stäbe gelenkig angeschlossen und ist seine Drehung nicht gehalten, wird die
Steifigkeitsmatrix singulär (Abschnitt 6.5). Das ist bei der Kondensation genauso und kein Nachteil der zusätzlichen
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
$F^e_i = \sum_j K_e[i][j]\cdot\Delta^e_j + P_e[i]$ (Abschnitt 5.5) wird aus dem Gleichgewicht

$$
\sum_e \sum_j K_e[i][j]\cdot\Delta_{\mathrm{lm}_e[j]} \;=\; P_n - \sum_e P_e[i] .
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
   In der Dynamik kommen die Trägheitskräfte $\mathbf{M}_e\,\ddot{\mathbf{u}}_e$ des Elements dazu (Abschnitt 13.9).
7. Lagerkräfte aus dem Knotengleichgewicht: $\mathbf{A}_j = -\sum \mathbf{F} + \sum \mathbf{P}_j$
   (im Knotensystem, bei gedrehten Lagern also in $x'$, $z'$).
8. Schnittgrößen und Verformungen entlang der Stabachse (Kapitel 9).

## Matrizen in der App ansehen

Im Tab **Pro** kann man sich mit „Gleichungssystem darstellen“ die Elementmatrizen und die
Gesamtsteifigkeitsbeziehung $\mathbf{K}_g\,\boldsymbol{\Delta}_g = \mathbf{R}_g$ anzeigen lassen und ausdrucken.
Damit nicht für alle Lastfälle und Kombinationen alle Matrizen gespeichert werden müssen, wird nur der
**letzte Rechengang** angezeigt. Zum Nachvollziehen von Hand rechnet man deshalb am besten nur einen Lastfall
oder eine Kombination. Dort sieht man auch die Gelenkfreiheitsgrade am Ende der Gesamtsteifigkeitsmatrix.

## Kinematische Systeme und Starrkörperbewegungen

Ein System ist **kinematisch** (verschieblich), wenn es sich bewegen kann, ohne dass sich ein Stab verformt. Es
ist dann kein Tragwerk, sondern ein Mechanismus. Meist fehlt ein Lager, oder es sind zu viele Gelenke eingebaut.
d2beam meldet das nicht nur, sondern zeigt dir die möglichen Bewegungen als Animation.

![Bild 6.2: Kinematische Systeme und ihre Starrkörperbewegungen (grau: Ausgangslage, blau: Bewegungsfigur, rot in c: Lagerkräfte)](bilder/starrkoerper){width=100%}

### Was heißt das für die Steifigkeitsmatrix?

Eine Bewegung $\mathbf{x}$ (ein Vektor mit allen Knoten- und Gelenkfreiheitsgraden), bei der sich kein Stab
verformt, weckt keine Stabendkräfte. Man braucht also auch keine äußeren Kräfte, um sie zu erzeugen:

$$
\mathbf{K}_g\,\mathbf{x} = \mathbf{0} \qquad \text{mit } \mathbf{x} \ne \mathbf{0} .
$$

Umgekehrt ist $\tfrac{1}{2}\,\mathbf{x}^T\,\mathbf{K}_g\,\mathbf{x}$ die Formänderungsenergie. Sie ist die
Summe der Energien aller Stäbe und Federn, und keine davon kann negativ sein. Aus
$\mathbf{K}_g\,\mathbf{x} = \mathbf{0}$ folgt deshalb, dass wirklich **jeder** Stab unverformt bleibt. Die
Starrkörperbewegungen sind also genau die Lösungen von $\mathbf{K}_g\,\mathbf{x} = \mathbf{0}$.

Gibt es eine solche Lösung, ist $\mathbf{K}_g$ **singulär**: Die Determinante ist null, und das
Gleichungssystem $\mathbf{K}_g\,\boldsymbol{\Delta}_g = \mathbf{R}_g$ hat keine eindeutige Lösung. Die Anzahl der
voneinander unabhängigen Lösungen ist der **Grad der Verschieblichkeit** $n_k$. Bei $n_k = 2$ gibt es zwei
Bewegungsfiguren, und jede Überlagerung der beiden ist ebenfalls eine mögliche Bewegung.

**Und die Lasten?** Ein kinematisches System kann nur Lasten tragen, die bei keiner der Bewegungen Arbeit
leisten, für die also $\mathbf{x}^T\,\mathbf{R}_g = 0$ gilt. Der Gelenkrahmen in Bild 6.2 a trägt zum Beispiel
lotrechte Lasten, solange seine Stiele genau lotrecht stehen. Die kleinste waagerechte Last wirft ihn um. Auch wenn
sich also ein Gleichgewicht finden lässt, ist das System nicht brauchbar.

### Abzählen genügt nicht

Von Hand prüft man oft mit dem Abzählkriterium. Zerlegt man das System an den Gelenken in $s$ starre Scheiben
mit $r$ Lagerkräften und $z$ Zwischenreaktionen (ein Momentengelenk zwischen zwei Scheiben überträgt zwei Kräfte,
also $z = 2$), so stehen $r + z$ unbekannte Kräfte $3\cdot s$ Gleichgewichtsbedingungen gegenüber. Es gilt

$$
r + z - 3\cdot s = n_s - n_k .
$$

$n_s$ ist die Zahl der unabhängigen Eigenspannungszustände, also der Kräftezustände, die ohne äußere Last im
Gleichgewicht sind. Bei einem unverschieblichen System ($n_k = 0$) ist $n_s$ der Grad der statischen
Unbestimmtheit. Das Abzählen liefert aber nur die **Differenz** $n_s - n_k$:

- Ist sie **negativ**, ist das System sicher kinematisch.
- Ist sie **null oder positiv**, kann es trotzdem kinematisch sein.

Für die drei Systeme aus Bild 6.2 ergibt sich:

| System | $r$ | $z$ | $s$ | $r + z - 3\cdot s$ | $n_s$ | $n_k$ |
|:----------------------------|:---:|:---:|:---:|:--------------:|:---:|:---:|
| a) Gelenkrahmen | 4 | 4 | 3 | $-1$ | 0 | 1 |
| b) Stab auf einem Rollenlager | 1 | 0 | 1 | $-2$ | 0 | 2 |
| c) Festlager und waagerecht haltendes Lager | 3 | 0 | 1 | $0$ | 1 | 1 |

Das System c hat drei Lagerkräfte wie ein statisch bestimmter Träger. Ihre Wirkungslinien schneiden sich aber
alle im linken Lager. Um diesen Punkt kann sich der Stab drehen, denn keine der drei Kräfte hat dort einen
Hebelarm. Dafür gibt es einen Eigenspannungszustand: Die beiden waagerechten Lagerkräfte können den Stab
gegeneinander drücken. Die Steifigkeitsmatrix erkennt solche Ausnahmefälle, das Abzählen nicht.

### Beispiel von Hand

Ein waagerechter Stab der Länge $L$ hat links ein Festlager und rechts kein Lager. Wir nehmen den schubstarren
Stab und lassen die Längsverschiebung weg, sie ist gehalten durch das Festlager und die Dehnsteifigkeit. Es
bleiben die Freiheitsgrade $\Phi_a$, $W_e$ und $\Phi_e$:

$$
\mathbf{K}_g = \frac{EI_y}{L^3}
\begin{bmatrix}
4\cdot L^2 & 6\cdot L & 2\cdot L^2 \\
6\cdot L & 12 & 6\cdot L \\
2\cdot L^2 & 6\cdot L & 4\cdot L^2
\end{bmatrix} .
$$

Eliminiert man $\Phi_a$ mit der ersten Zeile, bleibt für $W_e$ und $\Phi_e$

$$
\frac{EI_y}{L^3}
\begin{bmatrix}
3 & 3\cdot L \\
3\cdot L & 3\cdot L^2
\end{bmatrix} .
$$

Eliminiert man jetzt $W_e$, wird das letzte Diagonalglied $3\cdot L^2 - (3\cdot L)^2/3 = 0$. Eine Gleichung lautet
also $0\cdot\Phi_e = 0$: $\Phi_e$ ist frei wählbar, das System ist 1-fach verschieblich. Mit $\Phi_e = 1$ folgt
rückwärts eingesetzt $W_e = -L$ und $\Phi_a = 1$, zusammen

$$
\mathbf{x} = \begin{bmatrix} \Phi_a \\ W_e \\ \Phi_e \end{bmatrix}
= \begin{bmatrix} 1 \\ -L \\ 1 \end{bmatrix} .
$$

Das ist die Drehung des ganzen Stabes um das linke Lager. $\Phi$ ist entgegen dem Uhrzeigersinn positiv, deshalb
geht das rechte Ende nach oben, und $W_e$ ist negativ.

### So findet d2beam die Bewegungsfiguren

d2beam geht genauso vor wie im Beispiel, nur mit zwei Zusätzen (im Programm in `kinematik.ts`):

1. **Skalieren.** Verschiebungen und Verdrehungen haben verschiedene Einheiten. Jeder Eintrag $K_{ij}$ wird
   deshalb durch $\sqrt{K_{ii}\cdot K_{jj}}$ geteilt, dann stehen auf der Diagonalen lauter Einsen.
2. **Cholesky-Zerlegung mit Pivotsuche.** Eliminiert wird immer der Freiheitsgrad mit dem größten verbliebenen
   Diagonalglied. Sind alle verbliebenen Diagonalglieder null, endet die Zerlegung. Die Zahl der übrigen
   Freiheitsgrade ist $n_k$.

Mit den eliminierten Freiheitsgraden $\mathbf{x}_1$ und den übrigen $\mathbf{x}_2$ lautet das Gleichungssystem

$$
\begin{bmatrix}
\mathbf{K}_{11} & \mathbf{K}_{12} \\
\mathbf{K}_{21} & \mathbf{K}_{22}
\end{bmatrix}
\begin{bmatrix} \mathbf{x}_1 \\ \mathbf{x}_2 \end{bmatrix} = \mathbf{0}
\qquad\Rightarrow\qquad
\mathbf{x}_1 = -\mathbf{K}_{11}^{-1}\,\mathbf{K}_{12}\,\mathbf{x}_2 .
$$

Für jede Bewegungsfigur bekommt einer der übrigen Freiheitsgrade den Wert 1, die anderen in $\mathbf{x}_2$ den Wert 0.
Zum Schluss wird jede Figur so skaliert, dass die größte Verschiebung im System 1 ist. Die Größe einer
Starrkörperbewegung ist ja unbestimmt, nur ihre Form liegt fest.

**Was heißt „null“?** Der Computer rechnet mit etwa 16 Stellen. Wo von Hand genau null herauskommt, bleibt oft
ein Rest in der Größe von $10^{-16}$ stehen. d2beam wertet deshalb skalierte Diagonalglieder unter $10^{-12}$
als null. Diese Grenze gilt nur für die Suche nach den Bewegungsfiguren. Der Gleichungslöser selbst prüft
streng, ob ein Diagonalglied wirklich null (beim Cholesky-Verfahren: nicht positiv) ist. Bleibt dort durch
Rundung ein winziger positiver Rest stehen, rechnet er weiter und liefert riesige oder zufällige Verformungen.
Darum sucht d2beam auch nach einer scheinbar gelungenen linearen Rechnung nach Bewegungsfiguren.

### Grenzen der Darstellung

Die Theorie I. Ordnung gilt für kleine Wege: Jeder Punkt bewegt sich auf einer Geraden statt auf einem
Kreisbogen. Dreht sich ein Stab der Länge $L$ um den kleinen Winkel $\varphi$, erscheint er deshalb um etwa
$L\cdot\varphi^2/2$ zu lang. In der stark vergrößerten Animation sieht man das, bei wirklich kleinen Wegen ist es
belanglos.

Für das System c in Bild 6.2 hat das eine weitere Folge. Bei einer endlichen Drehung müsste sich das rechte
Stabende etwas nach links bewegen, das Lager hält es aber fest. Der Stab wird also gedehnt, sobald die Bewegung
größer wird. Solche Systeme nennt man **unendlich klein verschieblich** (wackelig). Auch sie sind unbrauchbar:
Schon kleine Lasten erzeugen große Verformungen und sehr große Kräfte.

### Frei drehbare Knoten

Sind an einem Knoten alle Stäbe gelenkig angeschlossen und ist seine Verdrehung nicht gehalten, hat der
Freiheitsgrad $\Phi$ dieses Knotens keine Steifigkeit. Auch dann ist $\mathbf{K}_g$ singulär, obwohl sich kein
Stab bewegt: Nur der Knoten selbst kann sich drehen. Abhilfe: Lass an einem der Stäbe das Momentengelenk weg. Am
Tragverhalten ändert das nichts, denn an diesem Stabende ist das Moment weiterhin null, solange am Knoten kein
äußeres Moment angreift. Bei Fachwerkstäben passiert das nicht, dort hält d2beam die Verdrehung der Knoten von selbst fest.

### In der App

Ist das System kinematisch, öffnet sich nach „Rechnen“ ein Dialog mit dem Grad der Verschieblichkeit und der
animierten Bewegungsfigur. Bei mehreren Figuren wählst du sie in der Liste aus. Du kannst die Bewegung anhalten und
den Ausschlag ändern. Im Protokoll stehen für jede Figur die Verschiebungen $u$, $w$ und die Verdrehung $\varphi$
der Knoten. Der Dialog erscheint,

- wenn es weniger als drei Festhaltungen gibt (dann wird gar nicht erst gerechnet),
- wenn der Gleichungslöser nach Theorie I. oder II. Ordnung eine singuläre Matrix meldet und das System auch
  ohne Lasten kinematisch ist,
- nach einer linearen Rechnung (Statik oder Dynamik) mit bis zu 1000 Freiheitsgraden, wenn der Gleichungslöser
  wegen der Rundung nichts gemerkt hat.

Zwei Fälle sind davon zu unterscheiden:

- **Knicken.** Nach Theorie II. Ordnung kann die Matrix auch durch zu große Druckkräfte singulär werden
  (Kapitel 12). Dann ist das System selbst nicht kinematisch, und es erscheint nur die Meldung.
- **Stabilisierung durch Zug.** Zugkräfte machen manche kinematischen Systeme nach Theorie II. Ordnung
  tragfähig. Gelingt die Rechnung, erscheint der Dialog nicht. Oft scheitert sie aber schon im ersten
  Iterationsschritt, weil die Zugkräfte dort noch nicht bekannt sind.

Bei „Materialeigenschaften nichtlinear“ und bei Bauzuständen gibt es die Animation nicht. Fällt dort das
System durch ausfallende Stäbe oder Fließgelenke aus, hängt der Mechanismus vom Zustand ab (Kapitel 14 und 15).

**Fast kinematische Systeme.** Ist ein System nur beinahe kinematisch, ist $\mathbf{K}_g$ regulär, und die Rechnung liefert
eine eindeutige Lösung, aber mit unsinnig großen Verschiebungen und Kräften. Nach der Rechnung vergleicht d2beam deshalb
die größte Knotenverschiebung aller Lastfälle, Kombinationen und Bauphasen und beim Zeitverlauf aller Zeitpunkte mit der
Systemgröße $L_S$ (Diagonale des Rechtecks um alle Knoten). Bei

$$
\max \sqrt{u^2 + w^2} > \frac{L_S}{10}
$$

erscheint ein Hinweis mit Knoten und Lastfall bzw. Kombination, die Ergebnisse bleiben stehen. Die Grenze ist eine Festlegung, keine
Norm: So große Verschiebungen passen nicht mehr zur Annahme kleiner Verformungen. Ursache können auch viel zu große
Lasten oder viel zu weiche Querschnitte sein, oft durch falsche Einheiten. Umgekehrt beweist ein ausbleibender Hinweis
nichts, denn die Verschiebungen hängen von der Last ab. Bei Laststeigerung und Wegsteuerung gibt es den Hinweis nicht, weil
große Verschiebungen dort gewollt sind.

Eigenwerte hängen nicht von einer Last ab. Hier ist die kleinste Eigenkreisfrequenz $\omega_1$ das Maß: Wirkt das Gewicht eines
Einmassenschwingers in Schwingungsrichtung, verschiebt er sich um $m\,g/k = g/\omega_1^2$. Bei

$$
\frac{g}{\omega_1^2} > L_S
$$

erscheint ein eigener Hinweis. Bei $L_S = 10$ m ist das eine Periode von mehr als 6,3 s. Auch diese Grenze ist eine Festlegung.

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
| 1 | global $z$, je m Stablänge | $p\cdot\cos\alpha$ | $p\cdot\sin\alpha$ |
| 2 | global $z$, je m Grundrissprojektion | $p\cdot\cos^2\alpha$ | $p\cdot\sin\alpha\cdot\cos\alpha$ |
| 3 | global $x$, je m Stablänge | $-p\cdot\sin\alpha$ | $p\cdot\cos\alpha$ |
| 4 | global $x$, je m Projektion auf die $z$-Achse | $-p\cdot\sin^2\alpha$ | $p\cdot\sin\alpha\cdot\cos\alpha$ |

Bei den Projektionslasten (Art 2 und 4) wird die Last zuerst mit dem Verhältnis Projektionslänge zu Stablänge
($L_x/L_0 = \cos\alpha$ bzw. $L_z/L_0 = \sin\alpha$) auf die Stablänge umgerechnet. Das **Eigengewicht**
wird automatisch als Last der Art 1 mit $p = \gamma \cdot A$ angesetzt.

## Querlast (Trapezlast)

Für die Querlast $q(x) = q_a + m_q\cdot x$ mit $m_q = (q_e - q_a)/L$ liefern die Gleichungen aus Kapitel 3

$$
\begin{aligned}
V(x) &= -q_a\cdot x - m_q\cdot\frac{x^2}{2} + C_1 , \\
M(x) &= -q_a\cdot\frac{x^2}{2} - m_q\cdot\frac{x^3}{6} + C_1\cdot x + C_2 , \\
EI_y\cdot\beta(x) &= q_a\cdot\frac{x^3}{6} + m_q\cdot\frac{x^4}{24} - C_1\cdot\frac{x^2}{2} - C_2\cdot x + EI_y\cdot C_3 , \\
EI_y\cdot w(x) &= q_a\cdot\frac{x^4}{24} + m_q\cdot\frac{x^5}{120} - C_1\cdot\frac{x^3}{6} - C_2\cdot\frac{x^2}{2} \\
  &\quad + \eta\cdot\left( -q_a\cdot\frac{x^2}{2} - m_q\cdot\frac{x^3}{6} + C_1\cdot x \right) + EI_y\cdot(C_3\cdot x + C_4) .
\end{aligned}
$$

Beim beidseitig eingespannten Stab ist $w(0) = \beta(0) = 0$, also $C_3 = C_4 = 0$. Aus $w(L) = \beta(L) = 0$
folgen $C_1$ und $C_2$. Sie sind nichts anderes als Querkraft und Moment am Stabanfang des eingespannten
Stabes: $C_1 = V(0)$, $C_2 = M(0)$. Mit dem Schubparameter $\psi$ aus Abschnitt 4.1 lauten die
Volleinspanngrößen

$$
\begin{aligned}
V_a &= -\frac{L}{60}\cdot\Big[ (20+\psi)\cdot q_a + (10-\psi)\cdot q_e \Big], &
M_a &= \frac{L^2}{120}\cdot\Big[ (5+\psi)\cdot q_a + (5-\psi)\cdot q_e \Big], \\
V_e &= -\frac{L}{60}\cdot\Big[ (10-\psi)\cdot q_a + (20+\psi)\cdot q_e \Big], &
M_e &= -\frac{L^2}{120}\cdot\Big[ (5-\psi)\cdot q_a + (5+\psi)\cdot q_e \Big],
\end{aligned}
$$

und $C_1 = -V_a$, $C_2 = -M_a$.

**Kontrollen:**

- Gleichlast ($q_a = q_e = q$): $V_a = V_e = -q\cdot L/2$, $M_a = -M_e = q\cdot L^2/12$, unabhängig von der
  Schubverformung.
- Schubstarr ($\psi = 1$): $V_a = -L\cdot(7\cdot q_a + 3\cdot q_e)/20$, $M_a = L^2\cdot(3\cdot q_a + 2\cdot q_e)/60$, die bekannten Werte
  aus den Tabellenwerken.

Im Programm: `berechneElementlasten`, Arten 0 bis 4 (Volleinspanngrößen und $C_1$, $C_2$ für die
Zustandslinien).

## Längslast

Für die Längslast $n(x) = n_a + (n_e - n_a)\cdot x/L$ folgt aus $EA\cdot u'' = -n$ mit $u(0) = u(L) = 0$

$$
F_a = -\frac{L}{6}\cdot(2\cdot n_a + n_e), \qquad F_e = -\frac{L}{6}\cdot(n_a + 2\cdot n_e)
$$

und die Partikulärlösung

$$
u_p(x) = \frac{x\cdot(L-x)}{6\cdot EA\cdot L}\cdot\Big[ (2\cdot L - x)\cdot n_a + (L + x)\cdot n_e \Big] .
$$

Bei konstanter Längslast ist $u_p = n\cdot x\cdot(L-x)/(2\cdot EA)$.

## Temperatur

Ein linear über die Querschnittshöhe veränderlicher Temperaturverlauf mit $T_o$ am oberen und $T_u$ am unteren
Rand bewirkt eine Dehnung der Schwerachse und eine Krümmung:

$$
\varepsilon_T = \alpha_T\cdot T_s, \quad T_s = T_o + (T_u - T_o)\cdot\frac{z_{so}}{h}, \qquad
\kappa_T = \alpha_T\cdot\frac{T_u - T_o}{h} .
$$

$z_{so}$ ist der Abstand des Schwerpunkts vom oberen Rand. Liegt der Schwerpunkt in halber Höhe wie beim Rechteck, ist $T_s$ das Mittel aus
$T_o$ und $T_u$. Hat der Stab Bewehrung oder ein Spannglied, gilt statt $z_{so}$ die ideelle Schwerachse, und der Stahl dehnt sich mit seinem
eigenen $\alpha_T$ (Kapitel 20, Abschnitt „Timoshenko-Stab mit Bewehrung und Spannglied“). Im eingespannten Stab sind die Verformungen null,
also $u' = N/EA + \varepsilon_T = 0$ und $\beta' = -M/EI_y - \kappa_T = 0$:

$$
F_a = -F_e = EA\cdot\varepsilon_T, \qquad M_a = -M_e = EI_y\cdot\kappa_T, \qquad V_a = V_e = 0 .
$$

Weil keine Querkraft entsteht, hat die Schubverformung keinen Einfluss. Die Partikulärlösung ist null.

## Einzellast und Einzelmoment im Feld

![Bild 7.2: Einzellast und Einzelmoment am beidseitig eingespannten Stab](bilder/einzellast){width=70%}

Eine Einzellast $P$ in Richtung $z_L$ und ein Einzelmoment $M$ (positiv entgegen dem Uhrzeigersinn) greifen an
der Stelle $x_P$ an. Die Lösung setzt sich aus zwei Bereichen zusammen, die bei $x_P$ stetig ($w$, $\beta$)
aneinander anschließen. Mit $\alpha_P = L^3 + 12\cdot\eta\cdot L$ erhält man

$$
\begin{aligned}
V_a &= -\frac{P}{\alpha_P}\cdot\Big[ L^3 - 3\cdot L\cdot x_P^2 + 2\cdot x_P^3 + 12\cdot\eta\cdot(L - x_P) \Big]
       - \frac{6\cdot M}{\alpha_P}\cdot x_P\cdot(L - x_P) , \\
M_a &= \frac{P}{\alpha_P}\cdot x_P\cdot(L - x_P)\cdot\Big[ L\cdot(L - x_P) + 6\cdot\eta \Big]
       - \frac{M}{\alpha_P}\cdot\Big[ L^3 - 4\cdot L^2\cdot x_P + 3\cdot L\cdot x_P^2 + 12\cdot\eta\cdot(L - x_P) \Big] ,
\end{aligned}
$$

und aus dem Gleichgewicht des ganzen Stabes

$$
V_e = -V_a - P, \qquad M_e = V_e\cdot L + P\cdot x_P - M_a - M .
$$

Für $\eta = 0$ ergeben sich die bekannten Werte, z. B. $M_a = P\cdot x_P\cdot(L - x_P)^2/L^2$.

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
beidseitig festgehaltenen Stab die Normalkraft $N_0 = \sigma_V\cdot A$ bzw. $N_0 = EA\cdot\delta_s/L$ (Zug).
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
\sigma - \sigma_V = E\cdot\big(\varepsilon_t - \varepsilon_0\big) .
$$

Das ist das Werkstoffgesetz aus Abschnitt 4.2.

![Bild 7.4: Werkstoffgesetz mit Vorspannung. Die Berechnung beginnt im Punkt 2.](bilder/sigma_epsilon){width=85%}

Zwei Grenzfälle machen das anschaulich:

- **Starre Umgebung:** Die Knoten bewegen sich nicht, also $\varepsilon_t = 0$ und $\sigma = \sigma_V$. Das ist
  genau die Volleinspanngröße $N_0 = \sigma_V\cdot A$ von oben.
- **Frei verschieblicher Stab** (statisch bestimmt gelagert, ohne $\varepsilon_0$): Die Normalkraft ist null,
  der Stab verkürzt sich um $\varepsilon_t = -\varepsilon_V$, und der Zustand liegt wieder im Punkt 1.

Jedes reale System liegt dazwischen. Der Unterschied $\sigma_V - \sigma$ ist der elastische Spannkraftverlust.
$\sigma_V$ ist also die Spannung zu Beginn der Berechnung, nicht das Ergebnis. Für das Spannschloss gilt
dasselbe mit $\varepsilon_V = \delta_s/L$.

**Spannbett.** Ein Spannstahl, der im Spannbett gegen die Widerlager vorgespannt ist, befindet sich im
Zustand 2. Bei einem Spannbetonfertigteil ist aber nur der Spannstahl vorgedehnt, nach dem Lösen der
Verankerung wird der Beton gedrückt. Ein einzelner Stab mit $\sigma_V$ auf dem ganzen Querschnitt und nur einem
E-Modul beschreibt das nur vereinfacht. Das Bild des vorgespannten Stahlstabes trifft dagegen genau, was
d2beam mit der zentrischen Vorspannung rechnet. Für ein Fertigteil mit Spannstahl gibt es das **Spannglied**: Der
Spannstahl ist ein eigener Bewehrungssatz mit $A_p$ und $E_p$, sein Verlauf $\bar z(s)$ liegt im Querschnitt, und
$\sigma_V$ ist dann die Spannung $\sigma_{p0}$ im Spannstahl allein (Vordehnung $\varepsilon_{p0} = \sigma_{p0}/E_p$).
Das geht beim Schichtenstab und beim Timoshenko-Stab mit ideellen Querschnittswerten, siehe Kapitel Schichtenstab,
Abschnitte „Vorspannung mit sofortigem Verbund und Spannschloss“ und „Timoshenko-Stab mit Bewehrung und Spannglied“. Ein
durchgerechnetes Beispiel mit Handrechnung steht im Tutorial Vorspannung.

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

## Unstetigkeit

Eine **Unstetigkeit** ist ein Sprung im Inneren des Stabes. An der Stelle $x$ liegen die beiden Schnittufer nicht mehr aufeinander, der
Unterschied ist vorgegeben (rechtes minus linkes Ufer, in den lokalen Richtungen des Stabes):

$$
\Delta u = u_r - u_l , \qquad \Delta w = w_r - w_l , \qquad \Delta\varphi = \varphi_r - \varphi_l .
$$

Du gibst $\Delta u$ und $\Delta w$ in mm und $\Delta\varphi$ in mrad ein. $x$ zählt wie bei den Einzellasten ab Beginn des elastischen
Stabteils.

- $\Delta u > 0$ schiebt die Ufer auseinander. Im festgehaltenen Stab entsteht Druck. Ein Spannschloss mit $\delta_s$ ist dasselbe wie
  $\Delta u = -\delta_s$.
- $\Delta w > 0$ versetzt das rechte Ufer in Richtung $z_L$, beim waagerechten Stab also nach unten.
- $\Delta\varphi > 0$ ist ein Knick, dessen Spitze zur gestrichelten Faser zeigt. Ausgegeben wird die Querschnittsdrehung
  $\beta = -\varphi$, sie springt darum um $-\Delta\varphi$.

In der Zeichnung steht an der Stelle $x$ ein roter Strich quer zum Stab. Ein Gelenk ist dort nicht, der Stab überträgt weiter alle Schnittgrößen.

**Rechnung.** Der Stab wird bei $x$ geteilt (Kapitel 8). Der neue Knoten gehört zum linken Ufer. Der Anfang des rechten Elements liegt
um den Sprung daneben. Mit $\boldsymbol{\delta}_\Delta = [\Delta u,\ \Delta w,\ \Delta\varphi,\ 0,\ 0,\ 0]^T$ sind seine Stabendkräfte

$$
\mathbf{f} = \mathbf{k}\,(\boldsymbol{\delta} + \boldsymbol{\delta}_\Delta) , \qquad\text{also}\qquad
\mathbf{p} = \mathbf{k}\,\boldsymbol{\delta}_\Delta .
$$

Das ist derselbe Weg wie bei den vorgegebenen Knotenverformungen in Abschnitt 7.8. Auch in den Zustandslinien wird
$\boldsymbol{\delta}_\Delta$ zu den Stabendverformungen addiert. Der Sprung gehört aber zum elastischen Stab und nicht zum Knoten: Er wirkt auf
der Stabseite eines Gelenks und am Ende des starren Stabteils. Liegt die Stelle am Stabende ($x = L$), ist der Knoten das rechte Ufer, und das
letzte Element bekommt den Sprung mit umgekehrtem Vorzeichen an seinem Ende.

**Beispiel.** Stab mit $L = 6$ m, $EI = 48000$ kNm², $EA = 3{,}6\cdot 10^6$ kN, schubstarr, beidseitig eingespannt, Unstetigkeit bei $x = 2$ m:

| Unstetigkeit | $N$ [kN] | $V$ [kN] | $M$ am Stabanfang | $M$ bei $x = 2$ m | $M$ am Stabende [kNm] |
|:------------------|:------:|:------:|:------:|:------:|:------:|
| $\Delta u = 1$ mm | −600 | 0 | 0 | 0 | 0 |
| $\Delta w = 1$ mm | 0 | −2,667 | 8,0 | 2,667 | −8,0 |
| $\Delta\varphi = 1$ mrad | 0 | 2,667 | −16,0 | −10,667 | 0 |

Die erste Zeile ist $N = -EA\cdot\Delta u/L$, die zweite $V = -12\,EI\,\Delta w/L^3$. Im statisch bestimmten System entstehen keine
Schnittgrößen, der Stab bewegt sich nur in zwei geraden Teilen. Ein Gelenk an derselben Stelle macht den zugehörigen Anteil
der Unstetigkeit wirkungslos, d2beam weist darauf hin.

**Wozu?** Du kannst damit eine ungenaue Montage oder einen Knick aus einer Schweißnaht erfassen. In der Statik ist die Unstetigkeit
vor allem das Werkzeug für **Einflusslinien**: Ein Sprung 1 an der Stelle einer Schnittgröße erzeugt eine Biegelinie, die zugleich die
Einflusslinie dieser Schnittgröße für Lasten in Richtung der Verschiebung ist (Satz von Betti). Das übernimmt d2beam mit der Berechnungsart
„Einflusslinien“ (Kapitel 23).

**Grenzen.** $\Delta w$ gibt es nur nach Theorie I. Ordnung, weil am Versatz sonst ein zusätzliches Moment $N\cdot\Delta w$ entsteht. Beim
Fachwerkstab gibt es nur $\Delta u$, die Stelle ist dort ohne Bedeutung. Bei Schichtenstäben, mit Bauzuständen, mit Kriechen und
Schwinden, in Stäben mit Spannglied ohne Verbund und als Last im Zeitverlauf gibt es keine Unstetigkeit.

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

1. **Feste Punkte** sind die Stabenden, die Angriffspunkte der Einzellasten, die Stellen von Unstetigkeiten und die Grenzen von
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
- Eine **Unstetigkeit** wirkt am Anfang des Elements rechts von der Stelle $x$ (Abschnitt 7.9).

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
N(x) &= N_L - n_a\cdot x - (n_e - n_a)\cdot\frac{x^2}{2\cdot L} , \\
V(x) &= V_L - q_a\cdot x - (q_e - q_a)\cdot\frac{x^2}{2\cdot L} , \\
M(x) &= M_L + V_L\cdot x - q_a\cdot\frac{x^2}{2} - (q_e - q_a)\cdot\frac{x^3}{6\cdot L} .
\end{aligned}
$$

Hinter einer Einzellast ($x > x_P$) kommen $-P$ in $V$ und $-M - P\cdot(x - x_P)$ in $M$ hinzu. An der Stelle
$x_P$ legt d2beam deshalb zwei Ausgabepunkte direkt hintereinander, um den Sprung darzustellen.

## Verformungen

Die Verformungen entlang des Stabes sind

$$
\begin{aligned}
u(x) &= \left(1 - \frac{x}{L}\right)\cdot u_a + \frac{x}{L}\cdot u_e + u_p(x) , \\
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
M_{K_a} = M(0) - V(0)\cdot\ell_a, \qquad M_{K_e} = M(L) + V(L)\cdot\ell_e .
$$

Nach Theorie II. Ordnung kommt die Normalkraft mit dem Hebelarm aus der Knotendrehung dazu (Abschnitt 11.2, $\varphi$
einschließlich Schiefstellung und Stabvorverformung, Abschnitt 11.4):

$$
M_{K_a} = M(0) - V(0)\cdot\ell_a - N\cdot\ell_a\cdot\varphi_{K_a}, \qquad
M_{K_e} = M(L) + V(L)\cdot\ell_e + N\cdot\ell_e\cdot\varphi_{K_e} .
$$

Die Verformungen der starren Enden sind Starrkörperbewegungen der Knoten.

# Elastische Bettung

## Differentialgleichung

![Bild 10.1: Stab auf elastischer Bettung](bilder/bettung){width=70%}

Bei der Bettung nach Winkler ist die Bettungspressung proportional zur Durchbiegung. Je Meter Stablänge
wirkt die Rückstellkraft $-k_0\cdot w$, wobei $k_0$ in kN/m² der Bettungsmodul mal der Breite des Stabes ist
(z. B. $k_0 = k_s \cdot b$ für einen Streifenfundament-Balken). Die Gleichgewichtsbedingung lautet damit

$$
\frac{dV}{dx} = -q(x) + k_0\cdot w(x) .
$$

Die Bettung wirkt nur quer zur Stabachse.

## Bettungsmatrix

Die Arbeit der Bettungskräfte bei einer virtuellen Verschiebung
$\delta w = \mathbf{N}_w\,\delta\boldsymbol{\delta}_b$ führt auf die zusätzliche Steifigkeitsmatrix

$$
\mathbf{k}_B = k_0\cdot\int_0^L \mathbf{N}_w^T\,\mathbf{N}_w\,dx ,
$$

die zur Biegesteifigkeitsmatrix addiert wird. Mit den Timoshenko-Ansatzfunktionen und dem
Schubparameter $\psi$ aus Abschnitt 4.1 erhält man für die Freiheitsgrade $w_a, \varphi_a, w_e, \varphi_e$ (Indizes 1 bis 4,
die Matrix ist symmetrisch):

$$
\begin{aligned}
k_{B,11} = k_{B,33} &= k_0\cdot\psi^2\cdot\frac{13\cdot L^4 + 294\cdot\eta\cdot L^2 + 1680\cdot\eta^2}{35\cdot L^3} , \\
k_{B,12} = -k_{B,34} &= -k_0\cdot\psi^2\cdot\frac{11\cdot L^4 + 231\cdot\eta\cdot L^2 + 1260\cdot\eta^2}{210\cdot L^2} , \\
k_{B,13} &= k_0\cdot\psi^2\cdot\frac{9\cdot L^4 + 252\cdot\eta\cdot L^2 + 1680\cdot\eta^2}{70\cdot L^3} , \\
k_{B,14} = -k_{B,23} &= k_0\cdot\psi^2\cdot\frac{13\cdot L^4 + 378\cdot\eta\cdot L^2 + 2520\cdot\eta^2}{420\cdot L^2} , \\
k_{B,22} = k_{B,44} &= k_0\cdot\psi^2\cdot\frac{L^4 + 21\cdot\eta\cdot L^2 + 126\cdot\eta^2}{105\cdot L} , \\
k_{B,24} &= -k_0\cdot\psi^2\cdot\frac{L^4 + 28\cdot\eta\cdot L^2 + 168\cdot\eta^2}{140\cdot L} .
\end{aligned}
$$

Schubstarr ($\eta = 0$) ist das die bekannte konsistente Matrix
$\frac{k_0\cdot L}{420}\cdot\left[\begin{smallmatrix} 156 & -22\cdot L & 54 & 13\cdot L \\ & 4\cdot L^2 & -13\cdot L & -3\cdot L^2 \\ & & 156 & 22\cdot L \\ & & & 4\cdot L^2 \end{smallmatrix}\right]$
(mit $\varphi = -w'$). Im Programm: `berechneLokaleElementsteifigkeitmatrix`, Abschnitt `k_0 > 0`.

## Zustandslinien mit Bettung

Die Bettungskraft wird mit derselben Näherung $w_h(x) = \mathbf{N}_w(x)\,\boldsymbol{\delta}_b$ wie in der
Bettungsmatrix über den Stab integriert. Zu Querkraft und Moment aus Abschnitt 9.1 kommen

$$
\Delta V(x) = k_0\cdot\int_0^x w_h(s)\,ds, \qquad
\Delta M(x) = k_0\cdot\int_0^x w_h(s)\cdot(x - s)\,ds
$$

hinzu. So passen $V$ und $M$ am Stabende genau zu den Stabendgrößen. Die ausgegebene Bettungspressung ist
$p_B(x) = -k_0\cdot w(x)$.

## Genauigkeit und Elementteilung

Die Ansatzfunktionen sind für den gebetteten Stab nicht mehr exakt. Maßgebend für die Güte ist das Verhältnis
der Elementlänge $\ell_{el}$ zur **charakteristischen Länge**

$$
L_c = \sqrt[4]{\frac{4\cdot EI_y}{k_0}} .
$$

Die folgende Tabelle zeigt einen frei liegenden Balken ($L = 10$ m, $EI_y = 10^5$ kNm², $k_0 = 5\cdot10^4$ kN/m²,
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

## Schubbettung (Zwei-Parameter-Modell)

Die Schubbettung gibst du im Dialog Stabeigenschaften unter „Stabbettung“ als $k_1$ in kN ein, neben der
Bettung $k_0$ in kN/m². Alle Formeln und Zahlen dieser Abschnitte sind mit dem Skript `schubbettung.py`
nachgerechnet (Anhang A), die App selbst prüft der App-Test t47.

Bei der Bettung nach Winkler sind die Federn unter dem Stab nicht miteinander verbunden. Eine Feder setzt sich
nur, wenn genau an ihrer Stelle eine Last wirkt. Neben einem belasteten Fundament bleibt der Boden deshalb
unverformt, und am Fundamentrand springt die Setzung auf null. Im wirklichen Boden klingt die Setzung dagegen
stetig ab, eine **Setzungsmulde** entsteht.

Die Zwei-Parameter-Modelle (Filonenko-Borodich, Pasternak, Vlasov) koppeln die Federn durch eine
**Schubschicht**. Die Bodenpressung hängt dann nicht nur von der Setzung $w$ ab, sondern auch von ihrer
Krümmung:

$$
p(x) = k_0\cdot w(x) - k_1\cdot w''(x) .
$$

Darin ist

- $k_0$ die Bettung nach Winkler je m Stablänge in kN/m² ($k_0 = k_s \cdot b$ mit Bettungsmodul $k_s$ in
  kN/m³ und Breite $b$),
- $k_1$ die **Schubbettung** je Stab in kN ($k_1 = k_G \cdot b$ mit dem Schubparameter $k_G$ des Bodens in
  kN/m je m Breite).

Mit $k_1 = 0$ ist das wieder die Bettung nach Winkler (Abschnitt 10.1).

Die Gleichgewichtsbedingung am Element (Konvention I, $z$ nach unten, Querlast $q$ positiv nach unten) lautet

$$
\frac{dV}{dx} = -q(x) + k_0\cdot w(x) - k_1\cdot w''(x), \qquad \frac{dM}{dx} = V ,
$$

und für den schubstarren Stab mit $M = -EI_y\cdot w''$ folgt die Differentialgleichung

$$
EI_y\cdot w'''' - k_1\cdot w'' + k_0\cdot w = q(x) .
$$

Das Glied $-k_1\cdot w''$ hat dieselbe Form wie das Glied einer **Zugkraft** $N$ bei Theorie II. Ordnung
($EI_y\cdot w'''' - N\cdot w'' = q$). Die Schubschicht wirkt auf den Stab wie eine vorgespannte Membran mit der
Zugkraft $k_1$. Diese Ähnlichkeit nutzen wir in Abschnitt 10.7 für die Steifigkeitsmatrix.

## Kennwerte $k_0$ und $k_1$ aus dem Boden

Die Kennwerte $k_0$ und $k_1$ lassen sich aus den Eigenschaften des Bodens herleiten. Wir folgen dabei Vlasov
und Vallabhan/Das [17]. Betrachtet wird ein Balken der Länge $L$ (Biegesteifigkeit $E_b I_b$, Breite $b$) auf
einer Bodenschicht der Dicke $H$, die auf starrem Grund liegt (Bild 10.2). Der Boden ist linear elastisch mit
dem Elastizitätsmodul $E$ und der Querdehnzahl $\nu$. Die Koordinate $x$ läuft waagerecht, $z$ ist die Tiefe
unter der Gründungssohle und zeigt nach unten. Im Boden heißen die Verschiebungen $u$ (waagerecht, in
$x$-Richtung) und $v$ (lotrecht, in $z$-Richtung), die Durchbiegung des Balkens heißt $w(x)$.

![Bild 10.2: Balken auf einer Bodenschicht der Dicke $H$ über starrem Grund](bilder/boden_schicht){width=85%}

**Gesamtpotential.** Balken und Boden werden in einem einzigen Energieausdruck zusammengefasst. Das
Gesamtpotential ist die Verzerrungsenergie von Balken und Boden minus der Arbeit der Lasten:

$$
\begin{aligned}
\Pi = {} & \frac{1}{2}\cdot\int_0^L E_b I_b\cdot\left(\frac{d^2 w}{dx^2}\right)^2 dx
+ \frac{1}{2}\cdot\int_{-\infty}^{+\infty}\!\int_0^H b\cdot\big(\sigma_x\cdot\varepsilon_x + \sigma_z\cdot\varepsilon_z
+ \tau_{xz}\cdot\gamma_{xz}\big)\,dz\,dx \\
& - \int_0^L q(x)\cdot w\,dx - P\cdot w(x_P) .
\end{aligned}
$$

Das erste Integral ist die Biegeenergie des Balkens (schubstarr), das zweite die Verzerrungsenergie des
Bodens. Der Boden zählt dabei in $x$ von $-\infty$ bis $+\infty$, also auch **neben** dem Balken. Genau dieser
Anteil führt später auf die Endfeder bzw. die Bodenstäbe (Abschnitt 10.9). Die letzten beiden Glieder sind
die Arbeit der Streckenlast $q(x)$ und einer Einzellast $P$ an der Stelle $x_P$.

**Annahmen.** Vlasov schränkt die Verschiebungen im Boden ein (Bild 10.3):

1. Die waagerechte Verschiebung im Boden ist null, $u = 0$. Damit ist
   $$
   \varepsilon_x = \frac{\partial u}{\partial x} = 0 \quad\text{und}\quad \frac{\partial u}{\partial z} = 0 .
   $$
2. Die lotrechte Verschiebung ist ein Produkt aus der Setzung $w(x)$ der Oberfläche und einem Verlauf
   $\Phi(z)$ über die Tiefe:
   $$
   v(x, z) = w(x)\cdot\Phi(z), \qquad \Phi(0) = 1, \quad \Phi(H) = 0 .
   $$
   Die Randbedingungen sind wesentlich: $\Phi(0) = 1$ sorgt dafür, dass sich die Oberfläche unter dem
   Balken genau um die Balkendurchbiegung $w$ setzt, $\Phi(H) = 0$ hält den Boden auf dem starren Grund fest.
   Neben dem Balken ist $w(x)$ die Setzung der Geländeoberfläche.

Daraus folgen die Verzerrungen im Boden, die lotrechte Dehnung

$$
\varepsilon_z(x, z) = \frac{\partial v}{\partial z} = w(x)\cdot\frac{d\Phi}{dz} = w\cdot\Phi'
$$

und die Gleitung

$$
\gamma_{xz}(x, z) = \frac{\partial u}{\partial z} + \frac{\partial v}{\partial x} = \frac{dw}{dx}\cdot\Phi(z) = w'\cdot\Phi .
$$

![Bild 10.3: Bodenelement $dx \cdot dz$: unverformt und verformt mit $u = 0$ (links), Spannungen am Element (rechts)](bilder/boden_element){width=100%}

Bild 10.3 links zeigt, was die Annahme $u = 0$ bedeutet: Das Element verschiebt sich um $v$ nach unten, seine
Seiten bleiben lotrecht, und die Gleitung $\gamma_{xz} = \partial v/\partial x$ entsteht allein dadurch, dass
sich die rechte Seite um $dv$ mehr setzt als die linke. Rechts sind die Spannungen am Element eingetragen,
alle an der Stelle $(x, z)$, mit $z$ nach unten: oben $\sigma_z(x, z)$, unten
$\sigma_z + \frac{\partial \sigma_z}{\partial z}\,dz$, links $\tau_{xz}(x, z)$, rechts
$\tau_{xz} + \frac{\partial \tau_{xz}}{\partial x}\,dx$.

**Stoffgesetz.** Der Boden ist in $y$-Richtung (quer zur Zeichenebene) weit ausgedehnt, es herrscht ein
ebener Verzerrungszustand ($\varepsilon_y = 0$):

$$
\begin{bmatrix} \sigma_x \\ \sigma_z \\ \tau_{xz} \end{bmatrix}
= \frac{E\cdot(1-\nu)}{(1+\nu)\cdot(1-2\cdot\nu)}\cdot
\begin{bmatrix} 1 & \dfrac{\nu}{1-\nu} & 0 \\[2mm] \dfrac{\nu}{1-\nu} & 1 & 0 \\[2mm] 0 & 0 & \dfrac{1-2\cdot\nu}{2\cdot(1-\nu)} \end{bmatrix}
\begin{bmatrix} \varepsilon_x \\ \varepsilon_z \\ \gamma_{xz} \end{bmatrix} ,
\qquad \sigma_y = \nu\cdot(\sigma_x + \sigma_z) .
$$

Mit $\varepsilon_x = 0$ bleiben

$$
\sigma_z = E_s\cdot\varepsilon_z , \qquad \tau_{xz} = G\cdot\gamma_{xz} , \qquad \sigma_x = \frac{\nu}{1-\nu}\cdot\sigma_z
$$

mit dem **Steifemodul** $E_s$ (Zusammendrückung ohne seitliche Ausdehnung, wie im Ödometer) und dem
**Schubmodul** $G$ des Bodens:

$$
E_s = \frac{E\cdot(1-\nu)}{(1+\nu)\cdot(1-2\cdot\nu)} , \qquad G = \frac{E}{2\cdot(1+\nu)} .
$$

Zur Probe: Das Element rechts unten in der Matrix mal dem Vorfaktor ergibt
$\frac{E\cdot(1-\nu)}{(1+\nu)\cdot(1-2\cdot\nu)}\cdot\frac{1-2\cdot\nu}{2\cdot(1-\nu)} = \frac{E}{2\cdot(1+\nu)} = G$.

Die Spannung $\sigma_x$ ist also **nicht** null, sie leistet aber wegen $\varepsilon_x = 0$ keine Arbeit. Das
Gleichgewicht in $x$-Richtung, $\partial\sigma_x/\partial x + \partial\tau_{xz}/\partial z = 0$, wird mit dem
eingeschränkten Verschiebungsansatz nicht erfüllt, sondern nur im Mittel über das Energieprinzip. Das ist die
eigentliche Näherung des Modells (siehe „Grenzen der Annahme $u = 0$“ am Ende dieses Abschnitts).

**Von der Energie zu $k_0$ und $k_1$.** Setzt du die Verzerrungen und Spannungen in das Gesamtpotential ein, wird
die Energiedichte des Bodens

$$
\sigma_z\cdot\varepsilon_z + \tau_{xz}\cdot\gamma_{xz} = E_s\cdot w^2\cdot\Phi'^2 + G\cdot w'^2\cdot\Phi^2 .
$$

Da $w$ nur von $x$ und $\Phi$ nur von $z$ abhängt, lässt sich über die Tiefe getrennt integrieren:

$$
\Pi = \frac{1}{2}\cdot\int_0^L E_b I_b\cdot w''^2\,dx + \frac{1}{2}\cdot\int_{-\infty}^{+\infty}\big(k_0\cdot w^2 + k_1\cdot w'^2\big)\,dx
- \int_0^L q\cdot w\,dx - P\cdot w(x_P)
$$

mit

$$
k_0 = b\cdot E_s\cdot\int_0^H \Phi'^2\,dz , \qquad k_1 = b\cdot G\cdot\int_0^H \Phi^2\,dz .
$$

Das Glied $\frac{1}{2}\cdot k_0\cdot w^2$ ist die Energie der Federn nach Winkler, das Glied $\frac{1}{2}\cdot k_1\cdot w'^2$ die
Energie der Schubschicht. Die Variation $\delta\Pi = 0$ nach $w$ liefert unter dem Balken die
Differentialgleichung aus Abschnitt 10.5, $E_b I_b\cdot w'''' - k_1\cdot w'' + k_0\cdot w = q$, und neben dem Balken
$-k_1\cdot w'' + k_0\cdot w = 0$ mit der abklingenden Lösung $w = w_e\cdot e^{-\lambda\cdot|x - x_e|}$,
$\lambda = \sqrt{k_0/k_1}$ (Abschnitt 10.9). Die Variation nach $\Phi$ liefert die Gleichung für den
Tiefenverlauf und den Abklingparameter $\gamma$ (siehe unten).

**Linearer Verlauf** $\Phi = 1 - z/H$ (Pasternak):

$$
k_0 = \frac{b\cdot E_s}{H} , \qquad k_1 = \frac{b\cdot G\cdot H}{3} .
$$

**Verlauf nach Vlasov** $\Phi = \sinh\!\big(\gamma\cdot(1 - z/H)\big) / \sinh\gamma$:

$$
k_0 = \frac{b\cdot E_s\cdot\gamma}{2\cdot H}\cdot\frac{\sinh\gamma\cdot\cosh\gamma + \gamma}{\sinh^2\gamma} , \qquad
k_1 = \frac{b\cdot G\cdot H}{2\cdot\gamma}\cdot\frac{\sinh\gamma\cdot\cosh\gamma - \gamma}{\sinh^2\gamma} .
$$

Für $\gamma \to 0$ geht das in den linearen Verlauf über. Mit wachsendem $\gamma$ klingt $\Phi$ schneller mit der
Tiefe ab: $k_0$ wird größer, $k_1$ kleiner. Ein Beispiel ($E = 8$ MN/m², $\nu = 0{,}33$, $H = 5$ m, $b = 1$ m):

| $\gamma$ | 0 (linear) | 1 | 2 | 4 | 8 | 12 |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| $k_0$ [MN/m²] | 2,37 | 2,41 | 2,82 | 4,77 | 9,48 | 14,22 |
| $k_1$ [MN] | 5,01 | 4,43 | 3,33 | 1,87 | 0,94 | 0,63 |

Streng genommen hängt $\gamma$ von der Biegelinie ab,

$$
\gamma^2 = H^2\cdot\frac{1-2\cdot\nu}{2\cdot(1-\nu)}\cdot\frac{\int w'^2\,dx}{\int w^2\,dx} ,
$$

(Vallabhan/Das [17]) und müsste iterativ bestimmt werden. Dabei zählt auch der Boden neben dem Stab mit (Abschnitt 10.9). Für die
Praxis ist das zu aufwendig. Üblich ist, $\gamma$ zu schätzen oder gleich mit dem linearen Verlauf zu rechnen.
Die Unsicherheit in den Bodenkennwerten ist ohnehin größer als der Unterschied zwischen beiden Ansätzen.

**Grenzen der Annahme $u = 0$.** Die Annahme, dass sich der Boden nicht waagerecht verschiebt, stimmt nur
unter der Mitte eines Fundaments gut, wo die waagerechten Verschiebungen aus Symmetrie klein sind. Am
**Stabanfang und Stabende** stimmt sie nicht. Dort ändert sich die Setzung am stärksten, und der Boden weicht
unter der Last seitlich aus. Genauere FE-Rechnungen des Bodens als Scheibe zeigen, dass der Boden dort deutlich
waagerecht verschoben wird.

Bild 10.4 und die Tabelle zeigen das an einem Beispiel: eine Bodenschicht mit $H = 5$ m, $E = 8$ MN/m²,
$\nu = 0{,}33$ auf starrem, rauem Grund, belastet durch einen Streifen der Breite $B = 10$ m mit der
gleichmäßigen, schlaffen Last $q = 100$ kN/m² (ohne Balken). Verglichen werden

- eine FE-Rechnung im ebenen Verzerrungszustand mit freier waagerechter Verschiebung,
- dieselbe FE-Rechnung mit $u = 0$ an allen Knoten, also genau die Annahme von Vlasov, aber mit freiem
  Tiefenverlauf an jeder Stelle,
- das Zwei-Parameter-Modell mit linearem Verlauf $\Phi = 1 - z/H$ ($k_0 = 2371$ kN/m², $k_1 = 5013$ kN je m
  Breite, $1/\lambda = 1{,}45$ m).

Nachgerechnet mit dem Skript `schubbettung_fe.py` (Anhang A).

| Setzung $w$ [mm] | Mitte | Lastrand | 5 m neben dem Lastrand |
|:---|:---:|:---:|:---:|
| FE, $u$ frei | 45,5 | 21,6 | −1,5 (Hebung) |
| FE, $u = 0$ | 40,7 | 21,1 | 0,7 |
| Zwei-Parameter-Modell ($\Phi$ linear) | 40,8 | 21,1 | 0,7 |

![Bild 10.4: Streifenlast auf einer Bodenschicht, FE-Rechnung im ebenen Verzerrungszustand: Verschiebungen im Boden (oben) und an der Oberfläche (unten)](bilder/boden_fe){width=100%}

Daraus lässt sich ablesen:

- Das Zwei-Parameter-Modell trifft die FE-Rechnung **mit** $u = 0$ fast genau. Der lineare Verlauf $\Phi$ ist
  hier nicht das Problem, die Abweichung zur genaueren Rechnung kommt aus der Annahme $u = 0$.
- Mit freier waagerechter Verschiebung weicht der Boden unter dem Lastrand seitlich aus. Die größte waagerechte
  Verschiebung beträgt 10,2 mm in etwa 2,3 m Tiefe dicht neben dem Lastrand, das sind gut 20 % der Setzung in
  der Mitte. An der Oberfläche verschiebt sich der Boden neben der Last um bis zu 3,8 mm nach außen.
- Neben der Last hebt sich die Oberfläche leicht. Das Zwei-Parameter-Modell kann das nicht abbilden, seine
  Setzung $w = w_e\cdot e^{-\lambda\cdot x}$ ist neben dem Stab immer positiv.
- Das Modell ist **zu steif**: Die Setzung in der Mitte ist hier um 11 % zu klein. Das ist kein Zufall. Wer
  die möglichen Verschiebungen einschränkt ($u = 0$), erhält nach dem Prinzip vom Minimum des Gesamtpotentials
  immer ein zu steifes System. Dazu passt, dass mit $\varepsilon_x = 0$ der Steifemodul $E_s$ wirkt und nicht
  ein kleinerer Modul, bei dem sich der Boden seitlich ausdehnen kann.

Für die Bemessung heißt das: $k_0$ und $k_1$ sind Rechenwerte, keine Bodenkonstanten. Die Formeln nach Vlasov
geben die Größenordnung. Die Verteilung der Pressung und die Setzung an den Stabenden, also gerade dort, wo die
Schubbettung gegenüber Winkler etwas ändert, sind am unsichersten. Wo es darauf ankommt, passt du $k_0$ und
$k_1$ an eine Setzungsberechnung oder eine FE-Rechnung des Bodens an (zum Beispiel an die Setzung in der Mitte
und am Rand).

## Matrix der Schubbettung

Die Arbeit der Schubschicht bei einer virtuellen Verschiebung $\delta w = \mathbf{N}_w\,\delta\boldsymbol{\delta}_b$
ist $\int_0^L k_1\cdot w'\cdot\delta w'\,dx$. Daraus folgt die zusätzliche Steifigkeitsmatrix

$$
\mathbf{k}_T = k_1\cdot\int_0^L \mathbf{N}_w'^T\,\mathbf{N}_w'\,dx = k_1\cdot\mathbf{k}_\sigma .
$$

Das ist die geometrische Steifigkeitsmatrix $\mathbf{k}_\sigma$ aus Abschnitt 11.2, mit $k_1$ multipliziert.
Mit den Timoshenko-Ansatzfunktionen und dem Schubparameter $\psi$ aus Abschnitt 4.1 gilt für die Freiheitsgrade
$w_a, \varphi_a, w_e, \varphi_e$

$$
\mathbf{k}_T = \frac{k_1}{60\cdot L}\cdot
\begin{bmatrix}
60 + 12\cdot\psi^2 & -6\cdot\psi^2\cdot L & -(60 + 12\cdot\psi^2) & -6\cdot\psi^2\cdot L \\
-6\cdot\psi^2\cdot L & (5 + 3\cdot\psi^2)\cdot L^2 & 6\cdot\psi^2\cdot L & (3\cdot\psi^2 - 5)\cdot L^2 \\
-(60 + 12\cdot\psi^2) & 6\cdot\psi^2\cdot L & 60 + 12\cdot\psi^2 & 6\cdot\psi^2\cdot L \\
-6\cdot\psi^2\cdot L & (3\cdot\psi^2 - 5)\cdot L^2 & 6\cdot\psi^2\cdot L & (5 + 3\cdot\psi^2)\cdot L^2
\end{bmatrix} .
$$

Schubstarr ($\psi = 1$) wird daraus

$$
\mathbf{k}_T = \frac{k_1}{30\cdot L}\cdot
\begin{bmatrix}
36 & -3\cdot L & -36 & -3\cdot L \\
-3\cdot L & 4\cdot L^2 & 3\cdot L & -L^2 \\
-36 & 3\cdot L & 36 & 3\cdot L \\
-3\cdot L & -L^2 & 3\cdot L & 4\cdot L^2
\end{bmatrix} .
$$

Das ist die Matrix (26) von Teodoru/Mușat [15]. Dort sind die Drehfreiheitsgrade als $\theta = w' = -\varphi$
eingeführt, deshalb haben die Glieder mit $L$ (Kopplung von Verschiebung und Drehung) dort das umgekehrte
Vorzeichen; die Glieder mit $L^2$ und die ohne $L$ sind gleich. Die Elementsteifigkeitsmatrix des gebetteten
Stabes ist damit

$$
\mathbf{k} + \mathbf{k}_B + \mathbf{k}_T ,
$$

mit der Bettungsmatrix $\mathbf{k}_B$ aus Abschnitt 10.2. Gelenke, Federgelenke und starre Enden werden danach wie
bisher eingearbeitet. Wie $k_0$ wirkt $k_1$ nur auf der elastischen Länge $L$, nicht auf den starren Enden. Im
Programm: `berechneLokaleElementsteifigkeitmatrix`, Abschnitt `k_1 !== 0`.

Beim **Schichtenstab** gilt dasselbe mit seinen eigenen Ansätzen: Die Matrizen
$k_0\cdot\int_0^L N_{w,a}\cdot N_{w,b}\,dx$ und $k_1\cdot\int_0^L N_{w,a}'\cdot N_{w,b}'\,dx$ laufen über alle Ansatzfunktionen für
$w$, auch über die inneren Freiheitsgrade. Weil $w$ dort ein Polynom höheren Grades ist, genügen wenige Elemente:
Der Fundamentbalken aus Abschnitt 10.9 trifft mit vier Elementen Bernoulli 3 die exakte Lösung auf alle
angegebenen Stellen, auch die Pressung (App-Test t48). Bei nichtlinearem Material sind Bettung und Schubbettung
weiter linear, sie stehen in den inneren Kräften und in der Tangente.

Für die übrigen Berechnungsarten gilt:

- **Theorie II. Ordnung:** Die Elementmatrix wird
  $\mathbf{k}_{II} = \mathbf{k} + \mathbf{k}_B + (N + k_1)\cdot\mathbf{k}_\sigma$. Die Schubbettung gehört zur
  elastischen Steifigkeit. Die Regel „Zugkräfte versteifen nicht“ (Abschnitt 11.1) gilt nur für $N$, nicht für
  $k_1$.
- **P-Δ-Option:** $\mathbf{k}_T$ wird immer mit der vollständigen Matrix $\mathbf{k}_\sigma$ gebildet, nie mit
  $\mathbf{k}_\sigma^{P\Delta}$.
- **Knickeigenwerte:** $k_1\cdot\mathbf{k}_\sigma$ steht auf der Seite der elastischen Steifigkeit und wird nicht
  mit dem Lastfaktor multipliziert.
- **Dynamik:** Die Schubbettung ist reine Steifigkeit. Die Massenmatrix bleibt unverändert.

Die Ansatzfunktionen sind mit Schubbettung nicht mehr exakt, genauso wie bei der Bettung nach Winkler
(Abschnitt 10.4). Im Beispiel von Abschnitt 10.9 mit der charakteristischen Länge
$L_c = \sqrt[4]{4\cdot EI_y/k_0} = 4{,}47$ m liegt der Fehler von Durchbiegung und Moment in Feldmitte bei 2 Elementen
($\ell_{el} = 1{,}12\cdot L_c$) unter 1 % und bei 4 Elementen ($\ell_{el} = 0{,}56\cdot L_c$) unter 0,1 %. Die Empfehlung
$\ell_{el} \le L_c$ aus Abschnitt 10.4 kann also bleiben.

## Verallgemeinerte Querkraft und Zustandslinien

Durch die Schubschicht wird an jedem Schnitt neben der Querkraft $V$ des Stabes auch die Schubkraft $k_1\cdot w'$ der
Bodenschicht übertragen. Die Stabendkräfte aus $(\mathbf{k} + \mathbf{k}_B + \mathbf{k}_T)\,\boldsymbol{\delta}$
sind deshalb **verallgemeinerte Querkräfte**

$$
V_G(x) = V(x) + k_1\cdot w'(x) .
$$

Das folgt aus der partiellen Integration von $\int k_1\cdot w'\cdot\delta w'\,dx$, die am Stabende das Randglied
$k_1\cdot w'\cdot\delta w$ liefert. Für das Gleichgewicht am Knoten ist $V_G$ maßgebend, für die Bemessung des Stabes
die Querkraft $V$.

Mit $V_{G,L} = -V_a$ und $M_L = -M_a$ am Stabanfang (Konvention I, Abschnitt 9.1) und der Biegelinie
$w_h(x) = \mathbf{N}_w(x)\,\boldsymbol{\delta}_b$ wie in Abschnitt 10.3 kommen zu Querkraft und Moment aus den
Elementlasten hinzu:

$$
\begin{aligned}
\Delta V(x) &= k_0\cdot\int_0^x w_h(s)\,ds \;-\; k_1\cdot w_h'(x) , \\
\Delta M(x) &= k_0\cdot\int_0^x w_h(s)\cdot(x - s)\,ds \;-\; k_1\cdot\big(w_h(x) - w_h(0)\big) ,
\end{aligned}
$$

wobei die Zustandslinien mit $V_{G,L}$ statt $V_L$ beginnen:

$$
V(x) = V_{G,L} + \ldots + \Delta V(x), \qquad M(x) = M_L + V_{G,L}\cdot x + \ldots + \Delta M(x) .
$$

Da $w_h'$ exakt integriert wird, passen $M(L)$ genau zum Stabendmoment $M_e$ und $V(L)$ genau zu
$V_e - k_1\cdot w_h'(L)$ (im Skript bis auf Rundungsfehler nachgeprüft). Im Programm: `sg_wert`, Abschnitt
„Bettung berücksichtigen“.

In der Ausgabe stehen deshalb zwei verschiedene Querkräfte: Die Tabelle der Stabendkräfte enthält die
verallgemeinerte Querkraft $V_G$ (damit gehen die Knotengleichgewichte auf), die Zustandslinien und die Tabellen
entlang des Stabes enthalten die Querkraft $V$ des Stabes.

**Einzelkraft am Stabrand:** Am Ende eines gebetteten Stabes ist die Querkraft $V$ auch ohne äußere Last nicht
null. Ohne Boden jenseits des Stabendes ist dort $V_G = 0$, also $V = -k_1\cdot w'$. Die Schubschicht endet am
Stabrand und gibt ihre Schubkraft als Einzelkraft an den Stab ab. Das ist eine Eigenheit aller
Zwei-Parameter-Modelle. In der Zustandslinie der Querkraft siehst du sie als Wert $V(0) \ne 0$ am Stabende.

**Bodenpressung:** Ausgegeben wird $p_B(x) = k_0\cdot w_h(x) - k_1\cdot w_h''(x)$. Mit den kubischen Ansätzen ist
$w_h''$ im Element linear und springt an den Elementgrenzen. Bei feinerer Elementteilung werden die Sprünge
kleiner.

## Boden über die Stabenden hinaus

Die Setzungsmulde reicht über das Fundament hinaus. Der Boden jenseits der Stabenden trägt dabei mit:
Er wird über die Schubschicht mitgenommen und hält den Stab am Ende fest. Morfidis/Avramidis [16] zeigen, dass
genau dieser Anteil den Unterschied zwischen dem Pasternak- und dem Vlasov-Modell ausmacht. Es gibt zwei
Möglichkeiten, ihn zu erfassen.

**Endfeder.** Jenseits des Stabendes gibt es keinen Stab, also $EI_y = 0$. Aus $k_1\cdot w'' = k_0\cdot w$ folgt mit dem
Abstand $s$ vom Stabende eine abklingende Setzung

$$
w(s) = w_e\cdot e^{-\lambda\cdot s}, \qquad \lambda = \sqrt{\frac{k_0}{k_1}} .
$$

Die verallgemeinerte Querkraft $V_G = k_1\cdot w'$ des Bodenstücks am Stabende ist $-\sqrt{k_0\cdot k_1}\cdot w_e$. Der Boden
wirkt also wie eine **Knotenfeder** in Richtung $z_L$ mit

$$
k_E = \sqrt{k_0\cdot k_1} \quad \text{in kN/m} .
$$

Sie kann als Knotenfeder (Kapitel 15) an jedes Stabende gesetzt werden, an dem kein weiterer gebetteter Stab
anschließt. d2beam schreibt für jeden Stab mit $k_0 > 0$ und $k_1 > 0$ die Abklinglänge und $k_E$ ins Protokoll. $1/\lambda$ ist die **Abklinglänge**: Im Abstand $1/\lambda$ ist die Setzung auf $1/e \approx 37$ %
abgefallen, im Abstand $3/\lambda$ auf 5 %.

**Bodenstäbe.** Wie bei Plattenprogrammen kann man den Boden neben dem Fundament auch mit Stäben modellieren,
deren Biegesteifigkeit null oder vernachlässigbar ist und die nur $k_0$ und $k_1$ tragen. Ihre Elementmatrix ist
$\mathbf{k}_B + \mathbf{k}_T$ und bleibt auch mit $EI_y = 0$ regulär, denn $\int (k_0\cdot w^2 + k_1\cdot w'^2)\,dx$ ist für
jede Biegelinie außer $w = 0$ positiv. Dabei ist wichtig:

- **Momentengelenk am Übergang.** Die Neigung der Bodenoberfläche springt am Fundamentrand: Im Beispiel unten
  hat der Stab am Ende $w' = 0{,}0033$, der Boden daneben $w' = \lambda\cdot w_e = 0{,}0055$. Ein biegesteifer
  Anschluss erzwingt gleiche Neigungen und verfälscht das Ergebnis um etwa 1 %. Feineres Teilen hilft nur
  langsam. Mit einem Gelenk zwischen Stab und erstem Bodenstab ist die Kette praktisch exakt.
- **Länge der Kette** mindestens $4/\lambda$. Das freie Ende darf frei bleiben.
- **Elementlänge** höchstens $1/\lambda$.
- **Längsrichtung:** $EA$ klein, aber nicht null, und das äußere Ende in $x$ festhalten. Sonst ist die
  Längsverschiebung unbestimmt.
- Die Schnittgrößen der Bodenstäbe haben keine Bedeutung. Aussagekräftig sind dort nur Setzung und
  Bodenpressung.
- In d2beam: einen eigenen Querschnitt für die Bodenstäbe anlegen, etwa ein Rechteck 1 × 1 cm. Seine Biege- und
  Dehnsteifigkeit sind gegenüber dem Fundament vernachlässigbar.

Bodenstäbe zeigen die Setzungsmulde neben dem Fundament und erlauben außen andere Kennwerte als unter dem
Stab. Die Endfeder ist die einfachere Wahl, wenn nur der Stab interessiert.

**Beispiel.** Fundamentbalken $1{,}0 \times 0{,}6$ m, $E = 30\,000$ MN/m² ($EI_y = 540$ MNm²), $L = 10$ m, frei
aufliegend, Einzellast $P = 1000$ kN in Feldmitte. Boden $E = 20$ MN/m², $\nu = 0{,}3$, $H = 5$ m,
$b = 1$ m, linearer Verlauf: $k_0 = 5385$ kN/m², $k_1 = 12\,821$ kN, $1/\lambda = 1{,}54$ m,
$k_E = 8309$ kN/m. Exakte Lösung der Differentialgleichung gegen FE mit 16 Elementen:

| Modell | $w$ Mitte [mm] | $w$ Ende [mm] | $M$ Mitte [kNm] |
|:---------------------------------------------------|:------:|:------:|:-------:|
| Boden nur unter dem Balken, exakt | 22,74 | 12,60 | 998 |
| Boden über die Enden hinaus, exakt | 20,97 | 8,47 | 1116 |
| FE mit Endfeder $k_E$ | 20,97 | 8,47 | 1116 |
| FE mit Bodenstäben $5/\lambda$, 10 Elemente, Gelenk | 20,97 | 8,47 | 1116 |
| FE mit Bodenstäben $5/\lambda$, 10 Elemente, biegesteif | 20,96 | 8,39 | 1120 |

Der Boden neben dem Fundament verringert die Setzung am Rand um ein Drittel und vergrößert das Feldmoment um
12 %. Die Fehler der Bodenstäbe hängen von Kettenlänge und Elementlänge ab:

| Kettenlänge | Elemente | $\ell_{el}\cdot\lambda$ | $w$ Ende, Gelenk | $w$ Ende, biegesteif |
|:---:|:---:|:---:|:---:|:---:|
| $1/\lambda$ | 2 | 0,5 | +8,5 % | +7,9 % |
| $2/\lambda$ | 4 | 0,5 | +1,2 % | +0,3 % |
| $3/\lambda$ | 6 | 0,5 | +0,2 % | −0,8 % |
| $4/\lambda$ | 8 | 0,5 | 0,0 % | −1,0 % |
| $5/\lambda$ | 3 | 1,67 | 0,0 % | −3,3 % |
| $5/\lambda$ | 5 | 1,0 | 0,0 % | −2,0 % |
| $5/\lambda$ | 20 | 0,25 | 0,0 % | −0,5 % |

Mit Gelenk genügen schon wenige Elemente, solange die Kette lang genug ist. Ohne Gelenk bleibt ein Fehler, der
nur langsam mit der Elementlänge kleiner wird.

# Theorie II. Ordnung

## Grundgedanke

Bei Theorie II. Ordnung wird das Gleichgewicht am **verformten** System formuliert. Eine Druckkraft $N$
erzeugt mit den Querverschiebungen $w$ zusätzliche Momente $N \cdot w$, die die Verformungen weiter
vergrößern. d2beam verwendet die übliche **linearisierte** Theorie II. Ordnung:

- Die Verformungen sind klein ($\sin\beta \approx \beta$, $\cos\beta \approx 1$).
- Die Normalkraft ist je Element konstant. Sie wird aus dem vorherigen Rechenschritt übernommen und iterativ
  verbessert.
- Zugkräfte versteifen nicht: Ist die Normalkraft eines Elements positiv, wird mit $N = 0$ gerechnet. Eine Ausnahme ist der
  Stabtyp „Rubin (exakt)“ (Abschnitt 11.6).

Theorie II. Ordnung wird in d2beam immer für **Lastkombinationen** gerechnet, weil das Superpositionsprinzip
nicht mehr gilt.

## Geometrische Steifigkeitsmatrix

Im Prinzip der virtuellen Verschiebungen kommt bei Theorie II. Ordnung die Arbeit der Normalkraft an der
Verdrehung der Stabachse hinzu:

$$
\delta W_N = \int_0^L N\cdot w'\cdot\delta w'\,dx .
$$

Mit $w = \mathbf{N}_w\,\boldsymbol{\delta}_b$ und konstantem $N$ folgt die **geometrische
Steifigkeitsmatrix**

$$
\mathbf{k}_\sigma = \int_0^L \mathbf{N}_w'^T\,\mathbf{N}_w'\,dx , \qquad
\mathbf{k}_{II} = \mathbf{k} + N\cdot\mathbf{k}_\sigma .
$$

Mit den Timoshenko-Ansatzfunktionen aus Abschnitt 4.4 erhält man für $w_a, \varphi_a, w_e, \varphi_e$

$$
\mathbf{k}_\sigma = \frac{1}{60\cdot L}\cdot
\begin{bmatrix}
60 + 12\cdot\psi^2 & -6\cdot\psi^2\cdot L & -(60 + 12\cdot\psi^2) & -6\cdot\psi^2\cdot L \\
-6\cdot\psi^2\cdot L & (5 + 3\cdot\psi^2)\cdot L^2 & 6\cdot\psi^2\cdot L & (3\cdot\psi^2 - 5)\cdot L^2 \\
-(60 + 12\cdot\psi^2) & 6\cdot\psi^2\cdot L & 60 + 12\cdot\psi^2 & 6\cdot\psi^2\cdot L \\
-6\cdot\psi^2\cdot L & (3\cdot\psi^2 - 5)\cdot L^2 & 6\cdot\psi^2\cdot L & (5 + 3\cdot\psi^2)\cdot L^2
\end{bmatrix} .
$$

Die Längsverschiebungen kommen in $\mathbf{k}_\sigma$ nicht vor. Schubstarr ($\psi = 1$) ist das die bekannte
Matrix $\frac{1}{30\cdot L}\cdot\left[\begin{smallmatrix} 36 & -3\cdot L & -36 & -3\cdot L \\ & 4\cdot L^2 & 3\cdot L & -L^2 \\ & & 36 & 3\cdot L \\ & & & 4\cdot L^2 \end{smallmatrix}\right]$.
Bei Druck ist $N < 0$, die Steifigkeit nimmt also ab. Im Programm: Matrix `ksig` in
`berechneLokaleElementsteifigkeitmatrix`, $\mathbf{k}_{II}$ als `estmL2` in
`berechneElementsteifigkeitsmatrix`. Die geometrische Steifigkeitsmatrix des Timoshenko-Balkens findet sich
auch bei Knothe/Wessels [5].

**P-Δ-Option:** Mit der Option „P-Δ“ verwendet d2beam statt dessen nur

$$
\mathbf{k}_\sigma^{P\Delta} = \frac{1}{L}\cdot\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}
\quad \text{für } w_a, w_e .
$$

Damit wird nur die Schiefstellung der Stabsehne erfasst (P-Δ-Effekt), nicht die Verkrümmung des Stabes
zwischen den Knoten (P-δ-Effekt).

**Starre Enden.** Ein starres Ende verkrümmt sich nicht, dreht sich aber mit dem Knoten um $\varphi$. Der Anfang des
elastischen Stabes wandert dabei gegenüber dem Knoten quer um $\ell_a\cdot\varphi$, und die Normalkraft bekommt diesen
Hebelarm. Die Neigung der Achse ist auf dem starren Ende konstant, die Arbeit der Normalkraft also

$$
\delta W_N = N\cdot\ell_a\cdot\varphi_{K_a}\cdot\delta\varphi_{K_a} + N\cdot\ell_e\cdot\varphi_{K_e}\cdot\delta\varphi_{K_e} .
$$

In der Elementsteifigkeitsmatrix der Knotenverformungen kommen die Diagonalglieder $N\cdot\ell_a$ und $N\cdot\ell_e$ an den
Knotendrehungen dazu, ebenso in den Knickeigenwerten (Kapitel 12), in $\mathbf{K} - \mathbf{K}_G$ (Abschnitt 13.8) und mit
$\varphi_0$ in den Ersatzlasten der Schiefstellung (Abschnitt 11.4). Bei Druck ist $N < 0$, die Steifigkeit nimmt ab.
Im Programm: `starre_enden_steifigkeit` in `timoshenko_beam.ts`.

**Beispiel:** Kragstütze mit $\ell = 3$ m elastischer Länge, starrem Ende $\ell_e = 1$ m am belasteten Kopf und
$EI = 48\,000$ kNm². Mit $k = \sqrt{P/EI}$ lautet die Knickbedingung $k\cdot\ell_e\cdot\tan(k\cdot\ell) = 1$, daraus
$P_{cr} = 7\,584$ kN. Ohne die Diagonalglieder käme die Knicklast der nur 3 m langen Stütze heraus,
$\pi^2\cdot EI/(2\cdot\ell)^2 = 13\,159$ kN, also 74 % zu viel (App-Test t78).

**Genauigkeit:** Die Ansatzfunktionen sind bei Theorie II. Ordnung nicht mehr exakt. Wie gut die Näherung ist,
zeigt die Knicklast eines beidseitig gelenkig gelagerten Stabes ($L = 5$ m, $EI_y = 10^4$ kNm², Skript
`knicken_konvergenz.py`). Verglichen wird mit der Euler-Knicklast $N_E = \pi^2\cdot EI_y/L^2$ bzw. beim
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
   $N = \tfrac{1}{2}\cdot(N(0) + N(L))$, bei Zug $N = 0$.
2. **Weitere Schritte:** Gesamtsteifigkeitsmatrix mit $\mathbf{k}_{II} = \mathbf{k} + N\cdot\mathbf{k}_\sigma$,
   Lastvektor einschließlich der Ersatzlasten aus Imperfektionen (Abschnitt 11.4), Lösen, neue
   Normalkräfte.
3. **Abbruch**, wenn sich die Verformungen nicht mehr ändern und das Gleichgewicht erfüllt ist:

$$
\varepsilon_u = \frac{\lVert \mathbf{u}_i - \mathbf{u}_{i-1} \rVert}{\lVert \mathbf{u}_i \rVert} < \varepsilon_{u,tol},
\qquad
\varepsilon_F = \frac{\lVert \mathbf{R} - \mathbf{R}_{int} \rVert}{\lVert \mathbf{R} \rVert} < \varepsilon_{F,tol} ,
$$

oder wenn die eingestellte Höchstzahl der Iterationen erreicht ist. $\mathbf{R}_{int}$ sind die inneren
Kräfte $\sum \mathbf{K}_e\,\boldsymbol{\Delta}$ des aktuellen Schritts. Die Toleranzen und die Zahl der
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
w_0(x) = w_{0a} + (w_{0e} - w_{0a})\cdot\xi + 4\cdot w_{0m}\cdot\xi\cdot(1 - \xi), \qquad \xi = x/L .
$$

$w_{0a}$ und $w_{0e}$ sind die Vorverformungen an den Stabenden, $w_{0m}$ der Stich der Parabel gegenüber der
Sehne in Stabmitte (Bild 11.1, rechts).

Bei der Elementteilung erhält jedes Teilelement die Werte $w_0$ an seinen Enden und den Stich gegenüber
seiner Sehne (`vorverformung_teil` in `cad_netz.ts`).

**Vorverformung über mehrere Stäbe (Strang).** Besteht ein Bauteil aus mehreren Stäben auf einer Geraden, z. B.
eine Stütze mit Zwischenknoten, gibst du die Parabel einmal für das ganze Bauteil ein: Stäbe selektieren,
„Selektierte Stäbe editieren“, Option „Stabvorverformung über alle (Strang)“. Die Stäbe müssen lückenlos
aneinander liegen. Mit der Lauflänge $s$ ab dem Anfang des Strangs und seiner Länge $L_S$ gilt dieselbe Formel
wie oben mit $\xi = s/L_S$. Jeder Stab bekommt sein Stück als Stabvorverformung mit drei Ordinaten (Anfang, Mitte,
Ende des elastischen Teils). Das ist exakt, weil jedes Stück einer Parabel wieder eine Parabel ist; der Stich
des Stücks gegenüber seiner Sehne ist $w_{0m}\,(\ell/L_S)^2$. Ein Stab, der entgegen dem Strang gezeichnet ist,
bekommt die Werte mit umgekehrtem Vorzeichen, weil sein lokales $z$ in die andere Richtung zeigt. Anfang und
Richtung des Strangs folgen der Richtung der meisten Stäbe (nach Länge). Die Knoten liegen auch bei starren Enden auf
der Parabel des Strangs.
Vorhandene Stabvorverformungen der Stäbe im gewählten Lastfall werden ersetzt; geändert wird ein Strang, indem
du ihn neu anlegst (`strang.ts`, App-Test t58).

**Starre Enden.** Die Werte $w_{0a}$, $w_{0m}$ und $w_{0e}$ gelten für den elastischen Teil des Stabes. Ein starres Ende
bleibt gerade, wird aber mit geneigt: Die Parabel läuft über den elastischen Teil hinaus bis zum Knoten weiter, das starre
Ende verbindet den Knoten mit dem Anfang bzw. Ende des elastischen Teils. Mit den Ordinaten am Knoten
$w_{0,K_a} = w_0(-\ell_a)$ und $w_{0,K_e} = w_0(L + \ell_e)$ sind die Drehungen der starren Enden

$$
\varphi_{0,K_a} = -\frac{w_{0a} - w_{0,K_a}}{\ell_a}, \qquad \varphi_{0,K_e} = -\frac{w_{0,K_e} - w_{0e}}{\ell_e} .
$$

Die Normalkraft bekommt damit am Knoten den Hebelarm $w_{0a} - w_{0,K_a}$ bzw. $w_{0,K_e} - w_{0e}$. Gibst du bei einem Stab
mit starren Enden $w_{0a} = w_{0e} = 0$ und den Stich $w_{0m}$ ein, ist das der Stich über die elastische Länge $L$. Der
Stich über die ganze Länge $L_0$ zwischen den Knoten ist dann bei gleich langen starren Enden größer, nämlich
$w_{0m}\cdot(L_0/L)^2$. Hast du den Stich für die ganze Länge zwischen den Knoten, z. B. $L_0/300$, dann nimm die Eingabe als
Strang, auch für einen einzelnen Stab. d2beam rechnet daraus die Ordinaten des elastischen Teils.

**Beispiel:** Beidseitig gelenkig gelagerte Stütze, $L_0 = 5$ m, davon je 1 m starr an beiden Enden, $EI = 48\,000$ kNm²,
$P = 1000$ kN, Stich 20 mm über die ganze Länge. Am Anfang des elastischen Teils ist $w_0 = 12{,}8$ mm, das Moment dort
$P\cdot(w + w_0) = 13{,}4$ kNm. Ohne die Neigung der starren Enden kämen nur 0,2 kNm heraus (App-Test t79).

**Ersatzlasten.** Eine Vorverformung $w_0$ ändert die Neigung der Stabachse. In der virtuellen Arbeit der
Normalkraft steht dann $\int N\cdot(w' + w_0')\cdot\delta w'\,dx$. Der Anteil mit $w_0'$ hängt nicht von den
Unbekannten ab und wirkt wie eine Last. Wird $w_0$ mit den Ansatzfunktionen beschrieben, erhält man

$$
\mathbf{p}_0 = N\cdot\mathbf{k}_\sigma\,\boldsymbol{\delta}_0 ,
$$

mit den lokalen Vorverformungen $\boldsymbol{\delta}_0$ des Elements. Für die Schiefstellung ist
$\boldsymbol{\delta}_0 = \mathbf{T}_U\,\boldsymbol{\Delta}_0$. Für die Parabel ist

$$
\boldsymbol{\delta}_{0,b} = \left[\, w_{0a},\ -\frac{w_{0e} - w_{0a}}{L} - \frac{4\cdot w_{0m}}{L},\
w_{0e},\ -\frac{w_{0e} - w_{0a}}{L} + \frac{4\cdot w_{0m}}{L} \,\right]^T .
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
M(x) = M_L + V_L\cdot x - (\text{Lastanteile}) - N_L\cdot\big( w_G(x) - w_G(0) \big) .
$$

$w_G$ ist die Gesamtverformung einschließlich Schiefstellung und Stabvorverformung. Bei Längslasten wird die
Änderung der Normalkraft entlang des Stabes näherungsweise berücksichtigt.

Die Querkraft in dieser Darstellung ist die **Transversalkraft** $T$ senkrecht zur unverformten Achse. Für die
Bemessung braucht man Normal- und Querkraft bezogen auf die verformte Achse (Querschnittsdrehung $\beta_G$):

$$
N_b = N + T\cdot\beta_G, \qquad V_b = T - N\cdot\beta_G .
$$

In den Voreinstellungen wählst du, ob $N$, $T$ (Gleichgewichtsschnittgrößen) oder $N_b$, $V_b$
(Bemessungsschnittgrößen) ausgegeben werden. Das Moment ist in beiden Fällen gleich.

## Kontrollrechnung mit der exakten Lösung nach Rubin

Die geometrische Steifigkeitsmatrix und die Bettungsmatrix sind Näherungen, weil die Ansatzfunktionen aus
Abschnitt 4.4 die Biegelinie eines gedrückten oder gebetteten Stabes nur annähern. Für einen Stab mit konstanten
Werten lässt sich die Differentialgleichung auch exakt lösen. Rubin [32] verwendet dafür Potenzreihen. Der
Timoshenko-Stab in d2beam rechnet nicht damit, die Lösung eignet sich aber gut zur Kontrolle. Als eigenen Stabtyp gibt es sie
unter dem Namen „Rubin (exakt)“, siehe am Ende dieses Abschnitts.

**Differentialgleichung.** Für den schubstarren Stab mit Normalkraft $N$ (Zug positiv, konstant), Bettung $k_0$ und
Schubbettung $k_1$ gilt mit $D = -N - k_1$

$$
EI_y\cdot w'''' + D\cdot w'' + k_0\cdot w = q(x) .
$$

$D$ ist die Druckkraft, vermindert um die Schubbettung, die wie eine Zugkraft wirkt (Abschnitt 10.5).

**Die Funktionen $b_j$.** Ausgangspunkt sind die Potenzen $a_j(x) = x^j/j!$. Leitet man $a_j$ ab, entsteht
$a_{j-1}$. Mit den Beiwerten $K_1$ und $K_2$ des Stabes setzt man

$$
b_j(x) = \sum_{t=0}^{\infty} \alpha_t\cdot a_{j+2t}(x), \qquad
\alpha_0 = 1, \quad \alpha_1 = K_1, \quad \alpha_t = K_1\cdot\alpha_{t-1} + K_2\cdot\alpha_{t-2} .
$$

Daraus folgen zwei nützliche Eigenschaften:

$$
b_j' = b_{j-1} \quad (j \ge 1), \qquad b_j = a_j + K_1\cdot b_{j+2} + K_2\cdot b_{j+4} .
$$

Du musst also nur die vier höchsten $b_j$ aus der Reihe berechnen, die übrigen liefert die zweite Gleichung. Für den
schubstarren Stab ist $K_1 = -D/EI_y$ und $K_2 = -k_0/EI_y$. Ohne Normalkraft und Bettung bleibt
$b_j = a_j$, das ist die Biegelinie nach Theorie I. Ordnung. Bei Druck ohne Bettung wird $b_0 = \cos(k\cdot x)$, bei Zug
$b_0 = \cosh(k\cdot x)$ mit $k^2 = |N|/EI_y$. Die Reihe gilt für alle Fälle, eine Fallunterscheidung ist
nicht nötig, und auch bei sehr kleinem $N$ geht keine Genauigkeit verloren.

**Übertragungsmatrix.** Sie rechnet die Zustandsgrößen vom Stabanfang auf die Stelle $x$ um. $T$ ist die
Transversalkraft aus Abschnitt 11.5, hier mit dem Anteil $k_1\cdot w'$ der Schubbettung, $\beta$ die
Querschnittsdrehung. Mit der Schubverformung und den Abkürzungen

$$
g = \frac{1}{1 - D/GA_s}, \qquad
K_1 = g\cdot\left(\frac{k_0}{GA_s} - \frac{D}{EI_y}\right), \qquad
K_2 = -\frac{g\cdot k_0}{EI_y}
$$

lautet sie

$$
\begin{bmatrix} w \\ \beta \\ M \\ T \end{bmatrix}_x =
\begin{bmatrix}
u_{11} & u_{12} & u_{13} & u_{14} \\
u_{21} & u_{22} & u_{23} & u_{13} \\
u_{31} & u_{32} & u_{22} & u_{12} \\
u_{41} & u_{31} & u_{21} & u_{11}
\end{bmatrix}\cdot
\begin{bmatrix} w \\ \beta \\ M \\ T \end{bmatrix}_0
$$

mit

$$
\begin{aligned}
u_{11} &= b_0 + \frac{g\cdot D}{EI_y}\cdot b_2 , & u_{12} &= g\cdot b_1 , \\
u_{13} &= -\frac{g}{EI_y}\cdot b_2 , & u_{14} &= -g\cdot\left(\frac{b_3}{EI_y} - \frac{b_1}{GA_s}\right) , \\
u_{21} &= -\frac{g\cdot k_0}{EI_y}\cdot b_3 , & u_{22} &= b_0 - \frac{g\cdot k_0}{GA_s}\cdot b_2 , \\
u_{23} &= -\frac{1}{EI_y}\cdot\left(b_1 - \frac{g\cdot k_0}{GA_s}\cdot b_3\right) , & u_{31} &= g\cdot k_0\cdot b_2 , \\
u_{32} &= g\cdot(D\cdot b_1 + k_0\cdot b_3) , & u_{41} &= k_0\cdot\left(b_1 + \frac{g\cdot D}{EI_y}\cdot b_3\right) .
\end{aligned}
$$

Für den schubstarren Stab entfallen die Glieder mit $1/GA_s$, und es ist $g = 1$. Eine Gleichlast $q$ ab dem
Stabanfang addiert zu $w$, $\beta$, $M$ und $T$

$$
q\cdot\begin{bmatrix}
g\cdot\left(\dfrac{b_4}{EI_y} - \dfrac{b_2}{GA_s}\right) &
\dfrac{g\cdot b_3}{EI_y} &
-g\cdot b_2 &
-\left(b_1 + \dfrac{g\cdot D}{EI_y}\cdot b_3\right)
\end{bmatrix}^T .
$$

Zwei der vier Anfangswerte kennst du aus der Lagerung am Stabanfang, die beiden anderen folgen aus den zwei Bedingungen am
Stabende. Die Formeln sind aus dem Excel-Programm Rubeam [33] übernommen.

Rubin [34] leitet die Übertragungsmatrix auch für Stäbe her, bei denen sich Querschnitt, Normalkraft, Bettung und Masse
längs der Stabachse nach Polynomen ändern. Mit konstanten Werten führt seine Differentialgleichung auf dieselben Beiwerte
$g$, $K_1$ und $K_2$. Bei veränderlichem Querschnitt gilt sein Verfahren nur für den schubstarren Stab.

**Beispiel 1: Kragstütze.** $L = 9$ m, $EI_y = 48000$ kNm², schubstarr, am Kopf $H = 1$ kN und $P = 1096$ kN Druck. Am Fuß sind
$w$ und $\beta$ null, am Kopf ist $M = 0$ und $T = H$. Mit einem einzigen Stab ergibt sich genau der Wert der
geschlossenen Lösung aus Abschnitt 15.7. Zum Vergleich die Näherung mit $n$ Timoshenko-Stäben:

| Elemente | $w$ Kopf [mm] | Fehler | $M$ Fuß [kNm] | Fehler |
|:-----|------:|------:|------:|------:|
| 1 | 19,686 | −1,58 % | −30,576 | −1,12 % |
| 2 | 19,979 | −0,11 % | −30,897 | −0,08 % |
| 4 | 20,001 | −0,01 % | −30,921 | −0,01 % |
| Rubin | 20,002 | | −30,922 | |

**Beispiel 2: Gebetteter Druckstab mit Schubverformung.** Gelenkig gelagert, $L = 6$ m, $EI_y = 48000$ kNm²,
$GA_s = 1{,}154\cdot 10^6$ kN, $k_0 = 5000$ kN/m², $k_1 = 500$ kN, $N = -4000$ kN, $q = 20$ kN/m. Werte in
Feldmitte:

| Elemente | $w$ [mm] | Fehler | $M$ [kNm] | Fehler |
|:-----|------:|------:|------:|------:|
| 2 | 3,341 | +0,71 % | 41,005 | +0,93 % |
| 4 | 3,319 | +0,06 % | 40,661 | +0,09 % |
| 8 | 3,318 | +0,01 % | 40,632 | +0,01 % |
| Rubin | 3,317 | | 40,627 | |

Schon mit vier Elementen liegt der Fehler in beiden Beispielen unter 0,1 %. Nahe der Knicklast wächst er, dann hilft eine
feinere Teilung.

**Der Stabtyp „Rubin (exakt)“.** Er rechnet mit dieser Lösung, ein Element je Stab genügt. Du wählst ihn im Dialog
Stab-Eigenschaften. Die Übertragungsmatrix wird in Blöcke für die Wege $\mathbf z = [w,\ \beta]^T$ und die Kräfte
$\mathbf s = [M,\ T]^T$ geteilt und nach den Kräften aufgelöst:

$$
\begin{bmatrix}\mathbf z\\ \mathbf s\end{bmatrix}_e =
\begin{bmatrix}\mathbf A & \mathbf B\\ \mathbf C & \mathbf D\end{bmatrix}\cdot
\begin{bmatrix}\mathbf z\\ \mathbf s\end{bmatrix}_a +
\begin{bmatrix}\mathbf z_q\\ \mathbf s_q\end{bmatrix}
\quad\Rightarrow\quad
\begin{aligned}
\mathbf s_a &= \mathbf B^{-1}\cdot(\mathbf z_e - \mathbf A\cdot\mathbf z_a - \mathbf z_q) , \\
\mathbf s_e &= \mathbf C\cdot\mathbf z_a + \mathbf D\cdot\mathbf s_a + \mathbf s_q .
\end{aligned}
$$

Mit den Vorzeichen der Weggrößen an den Stabenden sind das die Steifigkeitsmatrix und der Lastvektor des Stabes. Beide hängen
von $N$ ab, d2beam stellt sie darum in jedem Schritt der Iteration neu auf. Zwischen den Stabenden liefert die
Übertragungsmatrix die Zustandsgrößen $w$, $\beta$, $M$ und $T$, daraus folgt $V = T - k_1\cdot w'$. Schiefstellung und
Vorverformung $w_0$ wirken wie ein Streckenmoment $-N\cdot w_0'$. Bei langen Bodenstäben und großen Normalkräften heben sich in den
Reihen große Zahlen auf, dann teilt sich der Stab intern; davon merkst du nichts.

Diese Unterschiede zum Timoshenko-Stab solltest du kennen:

- **Zugkräfte zählen.** Zug versteift den Stab, beim Timoshenko-Stab in d2beam bleibt das unberücksichtigt (meist auf der
  sicheren Seite). Nach Theorie I. Ordnung ohne Bettung liefern beide Stabtypen dasselbe.
- **$N$ im Stab veränderlich**, zum Beispiel durch das Eigengewicht einer Stütze: Auch das rechnet der Rubin-Stab ohne Teilung
  richtig, siehe unten. Beim Timoshenko-Stab gilt der Mittelwert aus beiden Stabenden.
- **Knicken zwischen den Knoten.** Liegt die Druckkraft über der Knicklast des beidseitig eingespannten Stabes (schubstarr
  $4\pi^2\cdot EI_y/L^2$), kann die exakte Steifigkeitsmatrix trotzdem positiv definit sein. Der Gleichungslöser merkt dann nichts,
  und die Verformungen haben das falsche Vorzeichen. d2beam prüft diese Grenze für jeden Stab nach Wittrick und Williams [35]
  und meldet einen Fehler. Dasselbe gilt für $D \ge 0{,}99\cdot GA_s$ (Schubknicken).
- **Knicklast und Knickfigur** sind ebenfalls exakt, das Verfahren steht in Abschnitt 12.3.
- **Eigenfrequenzen und Eigenformen** sind exakt, auch bei mehreren Wellen in einem Stab (Abschnitt 13.10). Zeitverlauf und
  Antwortspektrum gibt es mit Rubin-Stäben nicht.
- **Bewehrung** geht über ideelle Querschnittswerte ein, siehe unten. **Spannglieder, Kriechen und Bauphasen** gibt es beim
  Rubin-Stab nicht.

**Rubin-Stab mit Bewehrung.** Die Bewehrung legst du im Dialog Stab-Eigenschaften auf den Stab. d2beam rechnet dann wie beim
Timoshenko-Stab mit den ideellen Werten $A_i$ und $I_i$ (Kapitel 20, „Timoshenko-Stab mit Bewehrung und Spannglied“). Sie sind
entlang der Bewehrung konstant, die Lösung bleibt darum exakt. Endet eine Bewehrung im Stab, teilt d2beam ihn an dieser Stelle.
Der Beton gilt immer als **ungerissen**, auch wenn du im Tab Haupt nichtlineare Materialeigenschaften wählst. Einen gerissenen
Querschnitt rechnet nur der Schichtenstab. Eigengewicht und Masse kommen aus dem Betonquerschnitt. Bei einer Voute ist keine
Bewehrung möglich, weil $EI_i(x)$ dann im Allgemeinen kein Polynom mehr ist.

Beispiel: Kragstütze, $L = 9$ m, $b/h = 30/40$ cm, $E = 30000$ N/mm², am Kopf $H = 10$ kN und $P = 1000$ kN, oben und unten je
$A_s = 10$ cm² im Abstand 5 cm vom Rand. Mit $n = 200000/30000 = 6{,}667$ ist

$$
EI_i = 30\cdot 10^6\cdot\left(0{,}0016 + 2\cdot 5{,}667\cdot 0{,}001\cdot 0{,}15^2\right) = 55650\ \mathrm{kNm^2} .
$$

| Kragstütze, ein Rubin-Stab | $EI$ [kNm²] | $u$ am Kopf [mm] | $M$ am Fuß [kNm] | $\alpha_{cr}$ |
|:-----------------------------|:--------:|:--------:|:--------:|:--------:|
| ohne Bewehrung | 48000 | 158,63 | −248,63 | 1,46 |
| mit Bewehrung | 55650 | 105,61 | −195,61 | 1,70 |

Die Biegesteifigkeit wächst nur um 16 %, die Verschiebung sinkt aber um ein Drittel, weil die Last nahe an der Knicklast liegt.
Rechne dieselbe Stütze mit einem nichtlinearen Schichtenstab: Dort reißt der Beton, und du siehst, wie viel Steifigkeit wirklich
übrig bleibt.

**Veränderliche Normalkraft.** Eine Längslast $p_x$, die trapezförmig verläuft, macht $N(x)$ zu einem Polynom höchstens zweiten
Grades und damit auch $D(x) = -N(x) - k_1$. Die Funktionen $b_j$ gibt es dann nicht mehr. Rubin [34] setzt die Lösung trotzdem als
Potenzreihe an. d2beam macht das für alle Zustandsgrößen und die Neigung $v = w'$ gleichzeitig:

$$
w = \sum_n w_n\cdot x^n , \quad \beta = \sum_n \beta_n\cdot x^n , \quad M = \sum_n M_n\cdot x^n , \quad
T = \sum_n T_n\cdot x^n , \quad v = \sum_n v_n\cdot x^n .
$$

Eingesetzt werden die Gleichungen des Stabes mit dem Streckenmoment $m$ und der eingeprägten Krümmung $\kappa$ aus Temperatur:

$$
v = \beta + \frac{T + D\cdot v + m}{GA_s} , \quad \beta' = -\frac{M}{EI_y} - \kappa , \quad M' = T + D\cdot v + m , \quad
T' = k_0\cdot w - q .
$$

Vergleicht man die Glieder mit $x^n$, ergibt sich ein Beiwert nach dem anderen ($D_k$, $m_n$, $q_n$, $\kappa_n$ sind die Beiwerte der
gegebenen Verläufe):

$$
\begin{aligned}
v_n &= \frac{1}{1 - D_0/GA_s}\cdot\left[\beta_n + \frac{1}{GA_s}\cdot\Big(T_n + m_n + \sum_{k=1}^{2} D_k\cdot v_{n-k}\Big)\right] , \\
w_{n+1} &= \frac{v_n}{n+1} , \qquad \beta_{n+1} = -\frac{1}{n+1}\cdot\left(\frac{M_n}{EI_y} + \kappa_n\right) , \\
M_{n+1} &= \frac{1}{n+1}\cdot\Big(T_n + m_n + \sum_{k=0}^{2} D_k\cdot v_{n-k}\Big) , \qquad
T_{n+1} = \frac{k_0\cdot w_n - q_n}{n+1} .
\end{aligned}
$$

Mit den vier Einheitszuständen am Stabanfang entsteht so die Übertragungsmatrix, alles Weitere läuft wie bei konstantem $N$. Die
Schiefstellung und die Vorverformung $w_0$ gehen mit $m = -N(x)\cdot w_0'(x)$ ein. In der Iteration ist nur der Mittelwert von $N$
unbekannt, die Abweichung davon folgt allein aus den Lasten. Bei der Knicklast vergrößert $\alpha$ den ganzen Verlauf $N(x)$.

**Beispiel 3: Knicken unter Eigengewicht.** Ein Stab mit gleichmäßiger Längslast $q$ (senkrechte Stütze unter Eigengewicht) knickt bei
$q_{cr} = c\cdot EI_y/L^3$. Für die Kragstütze ist $c = \frac94\,j^2$ mit der ersten Nullstelle $j$ der Besselfunktion $J_{-1/3}$. Ein
einziger Rubin-Stab trifft alle vier Werte. Die dritte Spalte zeigt, was die exakte Lösung mit dem Mittelwert $N = -q\cdot L/2$ in
einem ungeteilten Stab ergäbe:

| Lagerung (Fuß – Kopf) | $c$ | $c$ mit Mittelwert | Fehler |
|:------------------|------:|------:|------:|
| eingespannt – frei | 7,837 | 4,935 | −37 % |
| gelenkig – gelenkig | 18,569 | 19,739 | +6 % |
| eingespannt – gelenkig | 52,501 | 40,381 | −23 % |
| eingespannt – eingespannt | 74,629 | 78,957 | +6 % |

Der Mittelwert kann also auch auf der unsicheren Seite liegen. Beim Timoshenko-Stab hilft dagegen die Teilung.

**Veränderlicher Querschnitt (Voute, konisches Rohr).** Du wählst einen Querschnitt am Stabanfang und einen am Stabende. Beide haben dieselbe
Art: Rechteck, I-Querschnitt, Rohr oder Vollkreis (Abschnitt 3.3.1). Jedes Maß $m$ ändert sich dazwischen linear, also Höhe und Breite,
Durchmesser und Wanddicke, beim I-Querschnitt auch die Dicken von Steg und Flanschen und der Radius der Ausrundungen:

$$
m(x) = m_a + (m_e - m_a)\cdot\frac{x}{L} .
$$

Die Fläche ist ein Produkt aus zwei Maßen, das Trägheitsmoment eines aus vier Maßen. Deshalb sind $EA(x)$ und $EI_y(x)$ immer Polynome:

| Querschnitt | veränderlich | Grad von $EA$ | Grad von $EI_y$ |
|:--------------|:-------------------------------|:---:|:---:|
| Rechteck | nur $h$ | 1 | 3 |
| Rechteck | $b$ und $h$ | 2 | 4 |
| I-Querschnitt | nur $h$ (Voute am Rahmeneck) | 1 | 3 |
| I-Querschnitt | alle Maße | 2 | 4 |
| Rohr | nur $D$ | 1 | 3 |
| Rohr | $D$ und $t$ | 2 | 4 |
| Vollkreis | $D$ | 2 | 4 |

Solche Polynome nimmt die Potenzreihe ohne Näherung auf. Mit $\gamma = \beta' + \kappa$ lautet das Elastizitätsgesetz
$EI_y(x)\cdot\gamma = -M$. Der Vergleich der Glieder mit $x^n$ ergibt anstelle der Gleichung für $\beta_{n+1}$ von oben

$$
\gamma_n = -\frac{1}{EI_0}\cdot\Big(M_n + \sum_{k=1}^{4} EI_k\cdot\gamma_{n-k}\Big) , \qquad
\beta_{n+1} = \frac{\gamma_n - \kappa_n}{n+1} .
$$

$EI_k$ sind die Beiwerte des Polynoms $EI_y(x)$. Die Krümmung aus Temperatur $\kappa = \alpha_T\cdot(T_u - T_o)/h(x)$ ist kein Polynom. Weil $h$
linear ist, wird sie aber zu einer geometrischen Reihe:

$$
\kappa(x) = \frac{\kappa_a}{1 + s\cdot x} , \qquad s = \frac{h_e - h_a}{h_a\cdot L} , \qquad
\kappa_n = \kappa_a\cdot(-s)^n .
$$

Damit sie schnell konvergiert, teilt d2beam den Stab dafür intern in genügend kurze Stücke. In Längsrichtung ist

$$
u(x) = u_a + \int_0^x\left(\frac{N}{EA} + \alpha_T\cdot\frac{T_o + T_u}{2}\right) d\xi , \qquad
\left(\frac{EA}{L}\right)_{\text{Stab}} = \left[\int_0^L \frac{dx}{EA}\right]^{-1} .
$$

Das solltest du dabei beachten:

- Voreingestellt läuft die Schwerachse gerade durch die beiden Knoten, die Höhe ändert sich symmetrisch zu ihr. Hat das Bauteil eine gerade Ober-
  oder Unterkante, liegt die Schwerachse schräg. Das stellst du mit „Lage der Schwerachse“ ein, siehe unten.
- Der Stab ist schubstarr, der Schubfaktor der Querschnitte wirkt nicht.
- Beide Querschnitte brauchen dieselbe Art, denselben E-Modul, dieselbe Wichte und dieselbe Temperaturdehnzahl. Kein Maß darf sich um mehr
  als den Faktor 20 ändern. Einen I-Querschnitt ohne Ausrundungen kannst du mit einem mit Ausrundungen verbinden, der Radius wächst dann ab null.
- Das Eigengewicht ist eine Trapezlast aus den Flächen an den beiden Enden. Wo die Fläche quadratisch verläuft, weicht die
  Trapezlast etwas ab. Beim Rechteck mit veränderlichem $b$ und $h$ ist sie um
  $\gamma\cdot(b_a - b_e)\cdot(h_a - h_e)\cdot\frac{x}{L}\cdot(1 - \frac{x}{L})$ zu groß ($\gamma$ ist hier die Wichte). Mit einer
  Elementteilung verschwindet der Fehler.
- Die Spannungen $\sigma = N/A \mp M/W$ rechnet d2beam mit den Werten an der Stelle $x$, so als wären die Ränder parallel zur Schwerachse. Bei steilen
  Vouten sind sie nur eine Näherung, siehe unten. Einen Verlauf von $\tau$ zeigt d2beam nicht, denn $\tau = V\cdot S/(I\cdot b)$ gilt nur bei
  konstantem Querschnitt.
- Vorspannung gibt es mit einer Voute nicht. Eigenfrequenzen und Eigenformen sind auch mit Voute exakt (Abschnitt 13.10).

**Spannungen bei steilen Vouten.** Oberer und unterer Rand sind gegen die Schwerachse um den Winkel $\alpha$ geneigt, mit
$\tan\alpha = |h_e - h_a|/(2\cdot L)$. An einem unbelasteten Rand verläuft die Hauptspannung parallel zum Rand. Aus der angezeigten Spannung $\sigma$ in Richtung der
Schwerachse wird

$$
\sigma_{\text{Rand}} = \frac{\sigma}{\cos^2\alpha} .
$$

| $\alpha$ | 5° | 10° | 15° | 20° |
|:-------------------------------|-----:|-----:|-----:|-----:|
| $\sigma_{\text{Rand}}/\sigma$ | 1,01 | 1,03 | 1,07 | 1,13 |

Bis etwa 10° ist der Fehler klein, bei steileren Vouten liegt die Anzeige auf der unsicheren Seite. Dann steht im Spannungsbild
am Cursor der Hinweis „Rand 16° geneigt: Hauptspannung dort 9 % größer als σ“, auch beim Schichtenstab. Dann ist auch die geradlinige Verteilung über die Höhe
nur noch eine Näherung. Beim I-Querschnitt nehmen die geneigten Flansche außerdem einen Teil der Querkraft auf, mit dem Abstand $h_f$ der
Flanschmitten etwa $|M_y|/h_f\cdot|h_e - h_a|/L$. Wächst $|M_y|$ zum höheren Ende hin, wird der Steg entlastet, sonst zusätzlich belastet. Am Anfang der Voute
knickt der Flansch ab. Die Umlenkkraft dort musst du selbst nachweisen.

**Gerade Ober- oder Unterkante.** Bei einer Rahmenecke läuft die Oberkante des Riegels meist gerade durch, die Voute wächst nach unten. Die
Schwerachse ist dann ebenfalls eine Gerade, aber geneigt. Unten ist die Seite der gestrichelten Linie. d2beam rechnet so:

- Am niedrigeren Stabende geht die Schwerachse durch den Knoten. So schließt der anschließende Stab mit konstanter Höhe ohne Versatz an.
  Am höheren Stabende liegt sie quer zur Systemlinie um $e = |h_e - h_a|/2$ neben dem Knoten: bei gerader Oberkante auf der Seite der gestrichelten Linie, bei gerader Unterkante gegenüber. Ein starrer Hebelarm der
  Länge $e$ verbindet dort den Knoten mit der Schwerachse.
- Der Rubin-Stab liegt auf der geneigten Schwerachse und bleibt exakt. $N$, $V_z$ und $M_y$ beziehen sich auf diese Achse. Zwischen dem Knoten und
  dem Stabende springt das Moment um die Kraft in Richtung der Systemlinie mal $e$: Aus 100 kN und $e = 15$ cm werden 15 kNm.
- Nach Theorie II. Ordnung dreht sich der Hebelarm mit dem Knoten. Das Stabende verschiebt sich dadurch um $e\cdot\varphi$ in Längsrichtung, und die
  Stabendkraft $T$ senkrecht zur Stabachse bekommt einen Hebelarm zum Knoten. Am Knoten entsteht zusätzlich das Moment
  $T\cdot e\cdot\varphi$. Es zählt auch bei der Knicklast und bei Eigenfrequenzen mit Normalkraft ($K - K_G$).
- Stellen $x$ und Lasten gibst du weiter auf der Systemlinie ein. Eine Streckenlast behält Richtung und Resultierende. Weil die Schwerachse etwas länger
  ist, steht im Tab Ergebnisse ein etwas kleinerer Wert je Meter, zum Beispiel 29,92 statt 30 kN/m. Einzellasten im Stab greifen an der Schwerachse an,
  Knotenlasten am Knoten.
- Ein Gelenk sitzt am Ende der Schwerachse, also zwischen dem Hebelarm und dem elastischen Stab. Der Hebelarm bleibt biegesteif am Knoten. Am Gelenk
  ist $M_y = 0$, am Knoten kommt trotzdem ein Moment an, zum Beispiel $N\cdot e$ aus der Normalkraft.
- Das geht nicht zusammen mit starren Stabenden und nicht bei Einflusslinien.

**Eigene Werte $e_a$ und $e_e$.** Den Versatz kannst du beim Rubin-Stab auch selbst eingeben, bei einer Voute und bei konstantem Querschnitt. $e_a$ gilt
am Stabanfang, $e_e$ am Stabende, in cm und quer zur Stabachse, positiv zur Seite der gestrichelten Linie. Das brauchst du, wenn die Systemlinie nicht in
der Schwerachse liegt: Liegen die Knoten an der Oberkante eines Rechtecks mit der Höhe $h$, ist $e_a = e_e = h/2$. Alles andere gilt wie oben. Mit
Bewehrung zählt der Abstand bis zur ideellen Schwerachse. Bei gleichem Versatz an beiden Enden bleibt die Schwerachse parallel zur Systemlinie und gleich lang.

**Beispiel: Träger, der an der Oberkante gelagert ist.** Rechteck 30/40 cm, $L = 6$ m, $q = 10$ kN/m, beide Lager auch waagerecht fest, schubstarr,
$e = 20$ cm. Biegt sich der Träger durch, drehen sich die Stabenden und mit ihnen die Hebelarme. Die festen Lager halten dagegen, es entsteht eine
waagerechte Lagerkraft $H$:

$$
H = \frac{q\cdot L^2\cdot e}{12\cdot\left(\dfrac{I_y}{A} + e^2\right)} = \frac{10\cdot 6^2\cdot 0{,}20}{12\cdot(0{,}01333 + 0{,}04)} = 112{,}5\ \text{kN} .
$$

In Feldmitte bleibt $M_y = q\cdot L^2/8 - H\cdot e = 45 - 22{,}5 = 22{,}5$ kNm, die Hälfte des Wertes ohne Versatz. d2beam rechnet dasselbe. Ist ein
Lager waagerecht verschieblich, wird $H = 0$, und der Versatz ändert die Schnittgrößen nach Theorie I. Ordnung nicht.

**Beispiel: außermittiger Druck nach Theorie II. Ordnung.** Derselbe Träger, ein Lager waagerecht verschieblich, statt der Last eine Druckkraft $P = 4000$ kN
an den Knoten, also mit $e = 20$ cm neben der Schwerachse. Mit $EI_y = 48000$ kNm² und $k = \sqrt{P/EI_y} = 0{,}2887$ 1/m ist in Feldmitte

$$
M_y = \frac{P\cdot e}{\cos(k\cdot L/2)} = \frac{4000\cdot 0{,}20}{0{,}6479} = 1234{,}8\ \text{kNm} ,
$$

$$
w = e\cdot\left(\frac{1}{\cos(k\cdot L/2)} - 1\right) = 108{,}7\ \text{mm} .
$$

Ein einziger Rubin-Stab liefert genau diese Werte. Der Schichtenstab mit `offset` 0 (Abschnitt 20.2) kommt mit acht Elementen auf dasselbe Ergebnis. Sein Moment bezieht
sich auf die Systemlinie und ist um $P\cdot e = 800$ kNm kleiner: 434,8 kNm.

**Unterschied zum Schichtenstab.** Das Moment $T\cdot e\cdot\varphi$ am verdrehten Hebelarm rechnet nur der Rubin-Stab mit. Meist ist es sehr klein: Beim Träger aus dem
Beispiel mit den beiden festen Lagern, aber mit den Knoten an der Unterkante und $q = 100$ kN/m, ist $H = 1164{,}3$ kN beim Rubin-Stab und 1163,2 kN beim Schichtenstab. Geometrisch exakt
gerechnet sind es 1151,6 kN. Der Unterschied der beiden Stäbe ist also viel kleiner als der Fehler der Theorie II. Ordnung selbst.

Im Tab System siehst du die versetzte Schwerachse als blaue strichpunktierte Linie. Geprüft ist das mit den App-Tests t120 und t121 gegen Modelle, in denen kurze,
sehr steife Stäbe die Hebelarme ersetzen, und mit dem Arbeitssatz. Der App-Test t122 vergleicht nach Theorie II. Ordnung mit der Formel für außermittigen Druck, mit dem
Schichtenstab und mit einer unabhängigen Integration der Differentialgleichungen (Skript `t122_versatz_th2.py`). Für Stahlbeton mit Rissen nimmst du weiter den Bernoulli-Stab mit veränderlichem
Schichtenquerschnitt (Schichtenstab).

**Beispiel 4: Knicklast eines gelenkigen Stabes mit Voute.** Ändern sich $b$ und $h$ im gleichen Verhältnis $r = h_e/h_a$, dann ist
$EI_y \sim z^4$ mit dem Abstand $z$ von der gedachten Spitze, und es gibt eine geschlossene Lösung:

$$
N_{cr} = \frac{\pi^2\cdot EI_a\cdot r^2}{L^2} = \frac{\pi^2\cdot\sqrt{EI_a\cdot EI_e}}{L^2} .
$$

Für $b/h = 30/40$ cm am Anfang, $15/20$ cm am Ende, $E = 30000$ N/mm² und $L = 6$ m sind das 3290 kN. Ein einziger Rubin-Stab trifft diesen Wert, auch
beim Verhältnis 1:10. Die Formel gilt genauso für I-Querschnitt, Rohr und Vollkreis, wenn sich alle Maße im gleichen Verhältnis ändern.

**Beispiel 5: Turm aus Rubin [32].** Kreisring, Höhe 150 m, Radius von 4 m auf 2,5 m, Normalkraft von −78,5 MN auf −20 MN. „Voute“ ist die
Rechnung mit zwei Rubin-Stäben, der Kreisring ist darin durch Rechtecke mit denselben Werten $A$ und $I_y$ an den Stabenden ersetzt. Zum Vergleich stehen
15 und 30 abgestufte Timoshenko-Stäbe:

| Größe | Rubin | Voute | 15 Stäbe | 30 Stäbe |
|:--------------------|--------:|--------:|---------:|---------:|
| $w$ am Kopf [mm] | 899,30 | 899,31 | 900,84 | 899,69 |
| $w$ bei 100 m [mm] | 436,04 | 436,06 | 436,90 | 436,26 |
| $M$ am Fuß [MNm] | −237,406 | −237,407 | −237,516 | −237,434 |
| $M$ bei 100 m [MNm] | −41,304 | −41,304 | −41,334 | −41,312 |

Gibst du den Kreisring selbst ein (Rohr mit $D = 2r + t$ und $t = 50$ cm), erhältst du am Kopf 899,57 mm und bei 100 m 436,32 mm. Der Unterschied von
0,3 mm kommt aus der Temperatur: Rubin setzt $\kappa$ mit dem mittleren Durchmesser $2r$ an, d2beam mit dem äußeren Durchmesser $D$.

**Grenzen.** Die exakte Lösung gilt für konstantes $GA_s$, $k_0$ und $k_1$. Weil $N$ in den Reihen steckt, ist die Knicklast
damit kein gewöhnliches Eigenwertproblem mehr, sondern die Nullstelle einer Determinante. Mit der geometrischen
Steifigkeitsmatrix bleibt sie ein lineares Eigenwertproblem (Kapitel 12), darum rechnet d2beam $\alpha_{cr}$ bei
Timoshenko- und Bernoulli-Stäben mit dieser Näherung. Für Rubin-Stäbe gibt es ein eigenes Verfahren (Abschnitt 12.3). Nachgerechnet mit dem
Skript `rubin_kontrolle.py` (Anhang A), die App selbst prüfen die App-Tests t102 (Timoshenko-Stab), t104, t106, t108, t112, t119, t120, t121 und t122 (Rubin-Stab).
Zur unabhängigen Kontrolle rechnet das Skript `t108_tschebyscheff.py` (Ordner `scripts/apptest/nachrechnung/`) Rubin-Stäbe mit Voute, veränderlicher
Normalkraft und Bettung mit Tschebyscheff-Polynomen statt Potenzreihen nach: Knicklasten und Zustandslinien stimmen in allen ausgegebenen Stellen überein.

## Grenze der kleinen Verformungen

Theorie II. Ordnung setzt $\sin\varphi \approx \varphi$ und $\cos\varphi \approx 1$ (Abschnitt 11.1). Nahe der Knicklast wachsen
die Verformungen in dieser Theorie über alle Grenzen, die Rechnung selbst merkt davon nichts. Bei der Laststeigerung (Abschnitt 15.6) sucht d2beam
deshalb in jedem Schritt die größte Neigung der Biegelinie $\varphi$ in allen Stäben, auch zwischen den Knoten. Zum Vergleich die
Fehler der beiden Näherungen:

| $\varphi$ [rad] | 0,05 | 0,1 | 0,2 | 0,3 |
|:------------------------|------:|------:|------:|------:|
| $\varphi$ statt $\sin\varphi$ [%] | 0,04 | 0,17 | 0,67 | 1,5 |
| 1 statt $\cos\varphi$ [%] | 0,13 | 0,50 | 2,0 | 4,7 |

Ist die Neigung größer als **0,1 rad** (5,7°), rechnet d2beam weiter, zeichnet die Last-Verformungs-Kurve ab dort aber gestrichelt und
schreibt einen Hinweis dazu. Die Grenze ist eine Vereinbarung, keine Norm. Beim Einfeldträger entspricht sie etwa der
Durchbiegung $w = L/30$, bei der Kragstütze etwa der Kopfverschiebung $u = L/15$. Für die Gebrauchstauglichkeit ist das meist schon viel zu viel.

**Durchbiegung im Stab.** Beim beidseitig eingespannten Stab mit einem einzigen Element bewegt sich quer zur Achse kein Knoten. Wähle dann als
Achse der Kurve „größte Durchbiegung im Stab“. d2beam misst sie quer zur Verbindungslinie der beiden Stabenden. Hat das System gar keinen
freien Freiheitsgrad, nimmt d2beam diese Achse von selbst.

Achte dabei auf den Stabtyp: Der Rubin-Stab liefert die Durchbiegung mit einem Element exakt. Timoshenko-Stäbe und Bernoulli 1 musst du
teilen, weil ein einzelnes Element den Einfluss der Normalkraft zwischen seinen Knoten nicht richtig erfasst. Beispiel: $L = 6$ m, $EI_y = 48000$ kNm², $q = 20$ kN/m, Druckkraft
$P$ gesteigert. Mit $\kappa^2 = P/EI_y$ und $u = \kappa\cdot L/2$ ist die Durchbiegung in der Mitte

$$
w = \frac{q\cdot L}{2\cdot P\cdot\kappa}\cdot\frac{1 - \cos u}{\sin u} - \frac{q\cdot L^2}{8\cdot P} .
$$

| $P$ [kN] | 0 | 20000 | 40000 |
|:------------------------------|------:|------:|------:|
| geschlossene Lösung $w$ [mm] | 1,406 | 2,256 | 5,794 |
| ein Rubin-Stab | 1,406 | 2,256 | 5,794 |
| acht Timoshenko-Elemente | 1,406 | 2,256 | 5,787 |

**Seilwirkung.** Sind beide Enden auch längs gehalten, wird der Stab beim Durchbiegen länger und bekommt eine Zugkraft, die ihn
entlastet:

$$
N_{Seil} = \frac{EA}{2\cdot L}\cdot\int_0^L w'^2\,dx .
$$

Dieser Anteil ist von zweiter Ordnung in $w$ und fehlt in der linearisierten Theorie II. Ordnung. Für eine sinusförmige Biegelinie und
einen Rechteckquerschnitt mit der Höhe $h$ ist

$$
\frac{N_{Seil}}{N_{ki}} = 3\cdot\left(\frac{w}{h}\right)^2 \ \text{(gelenkig)}, \qquad
\frac{N_{Seil}}{N_{ki}} = 0{,}75\cdot\left(\frac{w}{h}\right)^2 \ \text{(eingespannt)} .
$$

Hier zählt also nicht die Neigung, sondern das Verhältnis der Durchbiegung zur Höhe. Schon bei $w = h/4$ sind es beim gelenkigen Stab 19 %.
Erreicht die Zugkraft mehr als 5 % von $\pi^2\cdot EI_y/L^2$, nennt d2beam sie in einem Hinweis, rechnet sie aber nicht mit. Der Hinweis
erscheint nur, wenn beide Enden desselben Stabes längs starr gelagert sind. Mitgerechnet wird die Seilwirkung beim Schichtenstab der
Art B mit nichtlinearem Material (Kapitel 20). Die App-Tests dazu heißen t111.

# Knickeigenwerte

## Eigenwertproblem

Der Faktor $\alpha_{cr}$, mit dem die Normalkräfte einer Kombination erhöht werden müssen, damit das
System instabil wird, folgt aus dem Eigenwertproblem

$$
\left( \mathbf{K} - \alpha_{cr}\cdot\mathbf{K}_G \right) \boldsymbol{\phi} = \mathbf{0},
\qquad
\mathbf{K}_G = -\sum_e N_e\cdot\mathbf{T}_U^T\,\mathbf{k}_\sigma\,\mathbf{T}_U .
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

ARPACK übersieht manchmal einen von mehreren gleichen Eigenwerten, zum Beispiel bei drei gleichen Stützen, die nicht
miteinander verbunden sind. Die simultane Vektoriteration trennt fast gleiche Eigenwerte nicht immer. Deshalb prüft d2beam das
Ergebnis beider Verfahren mit der **Sturm-Kontrolle**: $\mathbf{K}$ ist positiv
definit, dann hat die Matrix $\mathbf{K} - \sigma\,\mathbf{K}_G$ für $\sigma > 0$ genau so viele negative Pivots, wie es Eigenwerte
zwischen $0$ und $\sigma$ gibt. d2beam zählt sie knapp unter und knapp über dem größten gefundenen Eigenwert. Stimmt die
Zahl nicht oder passt ein Eigenvektor nicht zu seinem Eigenwert, rechnet d2beam mit der GSL neu und schreibt einen Hinweis ins
Protokoll. Bei den Eigenfrequenzen läuft dieselbe Kontrolle mit $\mathbf{M}$ statt $\mathbf{K}_G$ und $\sigma = \omega^2$. Hat kein Stab eine Druckkraft, gibt es
kein Knicken, und d2beam gibt $\alpha_{cr} = \infty$ aus.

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

Für die Genauigkeit gilt dasselbe wie in Abschnitt 11.2: Gedrückte Stäbe sollten geteilt werden. Eine Ausnahme sind
Rubin-Stäbe.

## Knicklast mit Rubin-Stäben

Die Steifigkeitsmatrix des Rubin-Stabes (Abschnitt 11.6) enthält die Normalkraft in den Funktionen $b_j$. Das System
knickt bei dem Faktor $\alpha$, für den

$$
\mathbf{K}(\alpha\cdot N)\cdot\boldsymbol{\phi} = \mathbf{0}
$$

eine Lösung $\boldsymbol\phi \ne \mathbf 0$ hat. $\alpha$ steht nicht mehr linear in der Matrix, die Verfahren aus Abschnitt 12.1 passen nicht.
Es reicht auch nicht, die Nullstellen der Determinante zu suchen: Sie hat Polstellen, bei doppelten
Eigenwerten wechselt sie das Vorzeichen nicht, und Knickfiguren, bei denen sich kein Knoten bewegt, fehlen. Ein Beispiel dafür ist
der beidseitig eingespannte Stab.

**Zählen und einschachteln.** Nach Wittrick und Williams [35] kann man angeben, wie viele Knicklasten unter einem
Faktor $\alpha$ liegen:

$$
J(\alpha) = s\{\mathbf{K}(\alpha\cdot N)\} + \sum_{\text{Stäbe}} J_0(\alpha) .
$$

$s$ ist die Anzahl der negativen Pivots der Matrix. $J_0$ ist die Anzahl der Knicklasten des einzelnen Stabes unter
$\alpha$, wenn seine beiden Enden eingespannt sind. Der $n$-te Eigenwert liegt dort, wo $J$ von $n-1$ auf $n$ springt. d2beam
halbiert den Bereich so lange, bis der Sprung auf elf Stellen genau eingegrenzt ist. So wird kein Eigenwert übersehen, auch kein
doppelter. $J_0$ folgt aus derselben Zählung am halbierten Stab, bis jeder Teil sicher unter seiner eigenen Knicklast liegt.
Timoshenko- und Bernoulli-Stäbe im selben System gehen mit $\mathbf K - \alpha\cdot\mathbf K_G$ ein und bleiben eine Näherung, sie musst du
weiter teilen. Beim Rubin-Stab vergrößert $\alpha$ auch die Zugkräfte.

Ein einziger Rubin-Stab liefert damit die bekannten Eulerfälle. $L = 6$ m, $EI_y = 48000$ kNm², $P = 1000$ kN:

| Lagerung | $GA_s$ [kN] | $\alpha_{cr,1}$ | $\alpha_{cr,2}$ | $\alpha_{cr,3}$ |
|:------------------|------:|------:|------:|------:|
| Kragstütze | ∞ | 3,29 | 29,61 | 82,25 |
| gelenkig – gelenkig | ∞ | 13,16 | 52,64 | 118,44 |
| eingespannt – gelenkig | ∞ | 26,92 | 79,57 | 158,53 |
| eingespannt – eingespannt | ∞ | 52,64 | 107,68 | 210,55 |
| gelenkig – gelenkig | 50000 | 10,42 | 25,64 | 35,16 |

Alle Werte stimmen mit den geschlossenen Lösungen überein. Mit Schubverformung kann keine Knicklast über $GA_s$ liegen, vor dieser
Grenze häufen sie sich. d2beam endet bei 99 % von $GA_s$ und schreibt dann einen Hinweis ins Protokoll.

**Knickfigur.** d2beam teilt jeden Rubin-Stab dafür intern so fein, dass kein Teil allein knicken kann, und berechnet die Figur mit
inverser Iteration. Zwischen den Teilungspunkten liefert die Übertragungsmatrix den genauen Verlauf.

**Schiefstellung.** Die Vorverformung aus der ersten Knickfigur (Abschnitt 11.4) hat im Rubin-Stab ebenfalls den genauen
Verlauf $w_0(x)$. Bei konstanter Normalkraft ist die Lösung dafür einfach: $w_0$ erfüllt die Differentialgleichung ohne Lasten mit der Normalkraft
$N_0 = \alpha_{cr}\cdot N$. Die Vorverformung wirkt wie das Streckenmoment $-N\cdot w_0'$. Setzt man $w = c\cdot w_0$ in die Gleichung
mit der vorhandenen Normalkraft $N$ ein, folgt

$$
c\cdot(N_0 - N)\cdot w_0' = N\cdot w_0'
\quad\Rightarrow\quad
c = \frac{N}{N_0 - N} = \frac{1}{\alpha_{cr} - 1} .
$$

Das ist der Vergrößerungsfaktor, den du vom Eulerstab kennst. d2beam benutzt die erste Form mit $N_0$ und $N$, weil sich $N$ während der
Iteration noch ändert. Ist $N$ im Stab veränderlich, geht die Vorverformung stattdessen als Streckenmoment in die Reihen aus
Abschnitt 11.6 ein. Gibst du keinen Knoten für den Größtwert der Schiefstellung vor, zählt bei Rubin-Stäben auch die Auslenkung
zwischen den Knoten. Beispiel: Beim gelenkigen Stab von oben mit $P = 4000$ kN und 30 mm Vorverformung in
Feldmitte ist $\alpha_{cr} = 3{,}290$ und $w = 30/2{,}290 = 13{,}10$ mm. Die App-Tests dazu heißen t105.

# Dynamik: Eigenfrequenzen und Eigenformen

## Bewegungsgleichung

Für die freie, ungedämpfte Schwingung gilt

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{0} .
$$

Mit dem Ansatz $\mathbf{u}(t) = \boldsymbol{\phi}\cdot\sin(\omega\cdot t)$ folgt das allgemeine Eigenwertproblem

$$
\left( \mathbf{K} - \omega^2\cdot\mathbf{M} \right) \boldsymbol{\phi} = \mathbf{0} ,
\qquad f = \frac{\omega}{2\cdot\pi}, \qquad T = \frac{1}{f} .
$$

$\mathbf{K}$ ist die Steifigkeitsmatrix nach Theorie I. Ordnung (einschließlich Bettung, Federn und
Gelenken) oder auf Wunsch $\mathbf{K} - \mathbf{K}_G$ mit den Normalkräften eines statischen Zustands
(Abschnitt 13.8), $\mathbf{M}$ die Massenmatrix. d2beam rechnet mit den Einheiten kN, m, s und t
($1\ \mathrm{t} = 1\ \mathrm{kN\,s^2/m}$). Ausgegeben werden die gewünschte Anzahl der kleinsten Eigenfrequenzen
$f_j$, die Perioden $T_j$ und die Eigenformen $\boldsymbol{\phi}_j$ (Programm: `dyn_eigenwert` in
`rechnen.ts`). Für die Lösung stehen dieselben drei Verfahren zur Wahl wie bei den Knickeigenwerten.

![Bild 13.1: Die ersten drei Eigenformen des Einfeldträgers](bilder/eigenformen){width=80%}

## Elementmassenmatrix

Die kinetische Energie des Stabes $\tfrac12\cdot\int \mu\cdot(\dot u^2 + \dot w^2)\,dx$ führt mit denselben
Ansatzfunktionen wie für die Steifigkeit auf die **konsistente Massenmatrix**

$$
\mathbf{m} = \mu\cdot\int_0^L \mathbf{N}^T\,\mathbf{N}\,dx .
$$

Die Masse je Meter ist $\mu = \gamma\cdot A / g$ mit dem im Bauwesen üblichen Wert $g = 10\ \mathrm{m/s^2}$
(`mue` in `initialisiereElementdaten`).

**Längsanteil** (lineare Ansatzfunktionen):

$$
\mathbf{m}_u = \frac{\mu\cdot L}{6}\cdot\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} .
$$

**Biegeanteil** mit den Timoshenko-Ansatzfunktionen aus Abschnitt 4.4 (für $w_a, \varphi_a, w_e,
\varphi_e$, symmetrisch):

$$
\begin{aligned}
m_{11} = m_{33} &= \frac{\mu\cdot L}{840}\cdot(280 + 28\cdot\psi + 4\cdot\psi^2), &
m_{12} = -m_{34} &= -\frac{\mu\cdot L^2}{840}\cdot(35 + 7\cdot\psi + 2\cdot\psi^2), \\
m_{13} &= \frac{\mu\cdot L}{840}\cdot(140 - 28\cdot\psi - 4\cdot\psi^2), &
m_{14} = -m_{23} &= \frac{\mu\cdot L^2}{840}\cdot(35 - 7\cdot\psi - 2\cdot\psi^2), \\
m_{22} = m_{44} &= \frac{\mu\cdot L^3}{840}\cdot(7 + \psi^2), &
m_{24} &= -\frac{\mu\cdot L^3}{840}\cdot(7 - \psi^2) .
\end{aligned}
$$

Schubstarr ($\psi = 1$) ist das die bekannte Matrix $\frac{\mu\cdot L}{420}\cdot\left[\begin{smallmatrix} 156 & -22\cdot L & 54 & 13\cdot L \\ & 4\cdot L^2 & -13\cdot L & -3\cdot L^2 \\ & & 156 & 22\cdot L \\ & & & 4\cdot L^2 \end{smallmatrix}\right]$
(mit $\varphi = -w'$). Die Formeln wurden mit SymPy aus den Ansatzfunktionen nachgerechnet
(`bettung_ksig_masse.py`). Im Programm: `berechneLokaleElementmassenmatrix`. Die Massenmatrizen des
Timoshenko-Balkens stehen auch bei Knothe/Wessels [5].

**Drehträgheit (Option).** Wahlweise berücksichtigt d2beam auch die Massenträgheit der Querschnitte bei
ihrer Drehung (Tab Dynamik, „Drehträgheit der Querschnitte“). Mit $J = \rho\cdot I_y = \gamma\cdot I_y/g$ kommt hinzu

$$
\mathbf{m}_\varphi = J\cdot\int_0^L \mathbf{N}_\varphi^T\,\mathbf{N}_\varphi\,dx
= \frac{J}{30\cdot L}\cdot
\begin{bmatrix}
36\cdot\psi^2 & b & -36\cdot\psi^2 & b \\
b & c & -b & d \\
-36\cdot\psi^2 & -b & 36\cdot\psi^2 & -b \\
b & d & -b & c
\end{bmatrix}
$$

mit $b = L\cdot(15\cdot\psi - 18\cdot\psi^2)$, $c = L^2\cdot(10 - 15\cdot\psi + 9\cdot\psi^2)$ und $d = L^2\cdot(5 - 15\cdot\psi + 9\cdot\psi^2)$
(Skript `drehmasse.py`). Schubstarr ($\psi = 1$) ist das die bekannte Matrix
$\frac{J}{30\cdot L}\cdot\left[\begin{smallmatrix} 36 & -3\cdot L & -36 & -3\cdot L \\ & 4\cdot L^2 & 3\cdot L & -L^2 \\ & & 36 & 3\cdot L \\ & & & 4\cdot L^2 \end{smallmatrix}\right]$.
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

## Massen aus Lasten

Für eine Erdbebenberechnung zählen nach EN 1998-1, 3.2.4 [19] nicht nur das Eigengewicht, sondern alle ständigen
Lasten und ein Teil der veränderlichen Lasten als Masse:

$$
m = \frac{1}{g}\Big(\sum G_{k,j} + \sum \psi_{E,i}\cdot Q_{k,i}\Big), \qquad \psi_{E,i} = \varphi\cdot\psi_{2,i} .
$$

Dafür hat die Lastfalltabelle die Spalten **Kategorie**, $\psi_0$, $\psi_1$, $\psi_2$, **liefert Masse** und
$\varphi$. Die Kategorie belegt die $\psi$-Werte vor. Du wählst über der Tabelle, ob nach DIN EN 1990/NA,
Tabelle NA.A.1.1 (gilt nur in Deutschland), oder nach den empfohlenen Werten der EN 1990, Tabelle A1.1 [18].
Für andere Länder trägst du die Werte des Nationalen Anhangs von Hand ein.

**Beiwert $\varphi$.** Er berücksichtigt, dass bei einem Erdbeben selten alle Geschosse gleichzeitig voll belastet sind,
und hängt von der Nutzung und von der Lage des Geschosses ab:

| Nutzlast, Lage | DIN EN 1998-1/NA | EN 1998-1, Tab. 4.2 | DIN 4149, Tab. 6 |
|------------------------------------------|:-----------:|:-----------:|:-----------:|
| A bis C, oberstes Geschoss bzw. Dach | 1,0 | 1,0 | 1,0 |
| A bis C, andere Geschosse, Nutzung in Beziehung zueinander | 0,7 | 0,8 | 0,7 |
| A bis C, andere Geschosse, unabhängig genutzt | 0,7 | 0,5 | 0,5 |
| D bis F, alle Geschosse | 1,0 | 1,0 | 1,0 |
| Schnee auf dem Dach | 1,0 | – | – |

Die Werte des NA stehen in Tabelle NA.4 (Ausgabe 2023 [20]) bzw. NA.5 (Ausgabe 2011 [22], dort ohne die Zeile für
Schnee). Nach der Ausgabe 2023 zählt das oberste Geschoss nur dann als oberstes Vollgeschoss, wenn seine Masse mehr als die
Hälfte der Masse des Geschosses darunter beträgt. Bei der EN gilt die Zeile D bis F auch für Archive. DIN 4149 [21] teilt
nicht nach Kategorien ein: 1,0 gilt dort für Lager, Bibliotheken, Warenhäuser, Parkhäuser sowie Werkstätten und Fabriken mit
schwerem Betrieb, die übrigen Zeilen für sonstige Gebäude wie Wohn- und Bürohäuser. Für Kategorie G (Fahrzeuge über 30 kN)
nennt keine der Tabellen einen Wert.

d2beam kennt die Geschosse nicht und belegt $\varphi = 1$ vor, das gibt die größte Masse; ein leeres Feld gilt ebenfalls
als $\varphi = 1$. Kleinere Werte trägst du selbst ein. Sollen Dach und andere Geschosse verschiedene $\varphi$ bekommen,
brauchst du dafür getrennte Lastfälle.

**Schnee bei Erdbeben.** In Deutschland zählt Schnee im Erdbebenfall mit $\psi_2 = 0{,}5$ (DIN EN 1998-1/NA, NDP zu
4.2.4(2)P), obwohl in Tabelle NA.A.1.1 für Orte bis 1000 m $\psi_2 = 0$ und darüber $\psi_2 = 0{,}2$ steht. Das gilt für
die Massen und für den Standsicherheitsnachweis, also auch für die Kombination 6.12 (Abschnitt 19.5). Hast du DIN EN 1990/NA
als Vorbelegung gewählt, nimmt d2beam in beiden Fällen automatisch 0,5. In der Lastfalltabelle bleibt $\psi_2$ bei 0 bzw.
0,2 stehen, weil die häufige, die quasi-ständige und die außergewöhnliche Kombination diesen Wert brauchen. Ein Hinweis im
Protokoll und im PDF nennt die betroffenen Lastfälle. Hast du $\psi_2$ von Hand geändert, gilt dein Wert auch bei Erdbeben.
Mit den empfohlenen Werten der EN 1990 gibt es diese Regel nicht. Beispiel: 100 kN Schnee auf dem Dach geben
$1{,}0\cdot 0{,}5\cdot 100/10 = 5$ t Masse.

Jeder Lastfall mit Häkchen „liefert Masse“ geht mit dem Faktor

- $1$, wenn er keine $\psi$-Werte hat (ständige Lasten, Kategorie G),
- $\varphi\cdot\psi_2$, wenn er $\psi$-Werte hat (veränderliche Lasten, Schnee in Deutschland mit $\psi_2 = 0{,}5$),

in die Masse ein. Masse geben nur die senkrechten, nach unten gerichteten Anteile der Lasten, also $P_z$ bzw. die
$z$-Komponente einer Streckenlast:

- **Knotenlasten** und **Einzellasten** auf dem Stab werden zu Knotenmassen $m = P_z/g$. Sie wirken wie die
  eingegebenen Knotenmassen in beiden Verschiebungsrichtungen, ohne Drehträgheit. Eine Einzellast am Rand des
  elastischen Stabteils wird nach dem Hebelgesetz auf die beiden Elementknoten verteilt.
- **Streckenlasten** werden zu einer zusätzlichen Massenbelegung $\mu_{Last}$ des Teilelements. Sie geht wie
  $\mu = \gamma\cdot A/g$ in die konsistente Massenmatrix ein. Bei einer Streckenlast senkrecht auf den Stab
  ist die $z$-Komponente $p\cdot\cos\alpha$, bei einer Last auf die Projektion $p\cdot|\Delta x|/L$. Eine
  Trapezlast wird über das Teilelement gemittelt. Die Gesamtmasse stimmt dann, die Verteilung innerhalb des
  Teilelements ist konstant. Mit der Elementteilung wird sie beliebig genau.
- Lasten in $x$-Richtung, Momente, Temperatur, Vorspannung, Spannschloss und vorgegebene Verformungen geben keine
  Masse. Überwiegt in einem Knoten oder Element eine nach oben gerichtete Last, ist die Masse dort null.

Das Eigengewicht aus der Wichte der Querschnitte ist bereits Masse. Steht dasselbe Eigengewicht zusätzlich als
Streckenlast in einem Lastfall, nimmst du dort das Häkchen „liefert Masse“ heraus, sonst zählt es doppelt.

**Bauablauf.** Lastfälle, die im Bauablauf vorkommen, zählen mit der Summe ihrer Faktoren aus den Bauphasen. Beispiel:
Der Frischbeton belastet in B1 die Schalung (Faktor 1) und wird beim Ausschalen in B2 wieder abgezogen (Faktor −1). Die Summe
ist null, er gibt also keine Masse. Welche Bauphasen zählen, hängt von der Berechnungsart ab:

- „statisch + Erdbeben“: alle Bauphasen, wie beim System für die Eigenwerte.
- Eigenwerte und Zeitverlauf: die Bauphasen bis zum gewählten Ausgangszustand (ohne Zeitverlauf bis zum Zustand für die
  Normalkraft). Lasten, die erst später kommen, geben noch keine Masse. Ohne einen solchen Zustand gilt der
  Bauablauf hier nicht, und jeder Lastfall zählt einmal.

Lastfälle außerhalb des Bauablaufs zählen immer einmal. Die Faktoren, mit denen eine Kombination den ganzen
Bauablauf vervielfacht ($\gamma_G$, $\gamma_Q$), gehen nicht ein, weil Massen aus charakteristischen Lasten gebildet werden. Zählt ein Lastfall
wegen des Bauablaufs nicht mit 1, steht das im Ausdruck und im PDF unter der Summe der Massen.

d2beam gibt die Massen aus Lasten je Knoten und je Teilelement sowie ihre Summe im Protokoll und im PDF aus. Sie
stecken in den Eigenfrequenzen, den Beteiligungsfaktoren und effektiven Massen (Abschnitt 13.7) und im Zeitverlauf
(Kapitel 16).

## Genauigkeit und Elementteilung

Die konsistente Massenmatrix liefert Eigenfrequenzen, die zu groß sind und mit feinerer Teilung von oben gegen
den exakten Wert gehen. Die Tabelle zeigt einen Einfeldträger ($L = 5$ m, $EI_y = 10^4$ kNm², $\mu = 0{,}25$ t/m,
Skript `dynamik_konvergenz.py`). Exakt ist $f_j = \frac{j^2\cdot\pi}{2\cdot L^2}\cdot\sqrt{EI_y/\mu}$, beim Timoshenko-Stab ohne
Drehträgheit geteilt durch $\sqrt{1 + (j\cdot\pi/L)^2\cdot\eta}$:

| Elemente | $f_1$ schubstarr | $f_2$ schubstarr | $f_3$ schubstarr | $f_3$, $\eta = 0{,}25$ m² |
|:---:|:---:|:---:|:---:|:---:|
| 1 | +11,0 % | +27,2 % | – | – |
| 2 | +0,4 % | +11,0 % | +24,0 % | +67,2 % |
| 4 | +0,03 % | +0,4 % | +1,8 % | +10,5 % |
| 8 | 0,00 % | +0,03 % | +0,13 % | +2,7 % |
| exakt | 12,57 Hz | 50,27 Hz | 113,10 Hz | 82,30 Hz |

**Faustregel:** Für die $j$-te Eigenform sollte ein Stab in mindestens $4\cdot j$ Elemente geteilt sein
(schubstarr). Bei ausgeprägter Schubverformung ist eine feinere Teilung nötig.

## Beteiligungsfaktoren und Erweiterungen

Für eine Anregung in Richtung $\mathbf{r}$ (Einsvektor in $x$- oder $z$-Richtung) gibt d2beam in der
Eigenwerttabelle den Beteiligungsfaktor $\Gamma_j$ und die effektive Masse $m_{eff,j}$ jeder Eigenform aus. Daran
lässt sich ablesen, wie viele Eigenformen für eine Erdbebenberechnung nötig sind (Summe der effektiven Massen
mindestens 90 % der Gesamtmasse). Die Formeln und die Zeitverlaufsberechnung stehen in Kapitel 16.

Das **Antwortspektrumverfahren** (Ersatzkraftverfahren und multimodal mit SRSS oder CQC) beschreibt Kapitel 21.
Den Einfluss der Normalkraft auf die Eigenfrequenzen beschreibt der nächste Abschnitt, die Stabendgrößen aus der Schwingung Abschnitt 13.9.

## Einfluss der Normalkraft: $\mathbf{K} - \mathbf{K}_G$

Druckkräfte machen ein Tragwerk weicher, seine Eigenfrequenzen sinken. Unter der Auswahl **„Normalkraft
(K − K_G)“** (Tab Dynamik, sichtbar bei „Berechnung nach Th. II. Ordnung“ im Tab Haupt) wählst du dafür einen statischen Zustand: einen Lastfall, eine Kombination oder das Ende
einer Bauphase. d2beam rechnet diesen Zustand zuerst statisch (Lastfall und Kombination nach Theorie I. Ordnung,
Ketten mit Bauphasen oder „Ende von …“ wie in Kapitel 15 und 17) und löst dann

$$
\left( \mathbf{K} - \mathbf{K}_G - \omega^2\cdot\mathbf{M} \right) \boldsymbol{\phi} = \mathbf{0} ,
\qquad
\mathbf{K}_G = -\sum_e N_e\cdot\mathbf{T}_U^T\,\mathbf{k}_\sigma\,\mathbf{T}_U .
$$

$\mathbf{K}$ ist die Steifigkeitsmatrix nach Theorie I. Ordnung, $\mathbf{k}_\sigma$ die geometrische
Steifigkeitsmatrix des Stabes aus Abschnitt 11.2 (mit der Option „P-Δ“ nur die Schiefstellung der Stabsehne) und
$N_e$ die Normalkraft des Stabes im gewählten Zustand (bei der Zeitintegration auf Wunsch mitgeführt, Abschnitt 22.12), das Mittel aus Anfang und Ende (Druck negativ, deshalb das
Minuszeichen). Wie bei Theorie II. Ordnung zählt **nur Druck**: Für $N_e > 0$ setzt d2beam $N_e = 0$, Zug versteift
also nicht. Ist ein Zeitverlauf mit Ausgangszustand gewählt (Kapitel 16), nimmt d2beam die Normalkraft dieses
Ausgangszustands, damit Eigenformen und Zeitverlauf zum selben System gehören; die Auswahl muss dafür nur von
„keine“ verschieden sein. Bei Rubin-Stäben zählt auch der Zug, und $N$ darf sich im Stab ändern (Abschnitt 13.10).

Ist $\mathbf{K} - \mathbf{K}_G$ nicht positiv definit, liegt der Zustand über der Knicklast ($\alpha_{cr} \le 1$,
Kapitel 12). Das prüft d2beam vor der Eigenwertrechnung mit einer Cholesky-Zerlegung und gibt dann eine
Fehlermeldung aus.

Ist die Eigenform ähnlich der Knickfigur, gilt näherungsweise

$$
\omega^2 \approx \omega_0^2\cdot\left(1 - \frac{1}{\alpha_{cr}}\right) ,
$$

$\omega_0$ ist die Eigenkreisfrequenz ohne Normalkraft. Beim Einmassenschwinger mit P-Δ ist das exakt.

**Beispiel** (App-Test t61a). Kragstütze $L = 4$ m, $EI_y = 48\,000$ kNm², masselos, Kopfmasse $m = 10$ t, Druck
$P = 1000$ kN am Kopf, Option „P-Δ“. Die Steifigkeit am Kopf ist

$$
k = \frac{3\cdot EI_y}{L^3} - \frac{P}{L} = 2250 - 250 = 2000\ \mathrm{kN/m} ,
\qquad \omega = \sqrt{k/m} = 14{,}14\ \mathrm{s^{-1}} ,
\qquad f = 2{,}25\ \mathrm{Hz}
$$

statt $f_0 = 2{,}39$ Hz ohne Normalkraft. Mit der vollen Matrix $\mathbf{k}_\sigma$ eines Elements und
$P = 1500$ kN (t61b) erhält man $k = 1799{,}5$ kN/m, $f = 2{,}14$ Hz.

Für die Genauigkeit gilt dasselbe wie in Abschnitt 11.2: Gedrückte Stäbe sollten in mindestens 2, besser 4 Elemente
geteilt werden. Beim Antwortspektrumverfahren („statisch + Erdbeben“, Kapitel 21) wirkt die Auswahl nicht: Dort
erfasst EN 1998-1 den P-Δ-Effekt über den Empfindlichkeitsbeiwert $\theta$ und den Faktor $1/(1 - \theta)$, mit
$\mathbf{K} - \mathbf{K}_G$ zählte er doppelt.

## Stabendgrößen: Die Elementmassen gehören dazu

In der Statik folgen die Stabendgrößen aus den Verformungen und den Volleinspanngrößen der Elementlasten (Abschnitt 7.1). In der
Dynamik reicht das nicht. Hat der Stab eine eigene Masse, wirken auf ihn auch **Trägheitskräfte**. Sie sind über die
Stablänge verteilt wie eine Streckenlast und müssen in den Stabendgrößen berücksichtigt werden:

$$
\boxed{\;\mathbf{S}(t) = \mathbf{K}_e\,\mathbf{u}_e(t) + \mathbf{F}_{starr}(t) + \mathbf{M}_e\,\ddot{\mathbf{u}}_e(t)\;}
$$

| Anteil | Bedeutung | Abschn. |
|:----------------|:--------------------------------------------|:------:|
| $\mathbf{K}_e\,\mathbf{u}_e$ | Kräfte aus den Verformungen der Stabenden | 5.5 |
| $\mathbf{F}_{starr} = \mathbf{P}_e\,f(t)$ | Volleinspanngrößen der Elementlasten am starr eingespannten Stab, mal Zeitfunktion | 7.1 |
| $\mathbf{M}_e\,\ddot{\mathbf{u}}_e$ | Kräfte an den Stabenden, die die Stabmasse beschleunigen | 13.2, 13.3 |

Im lokalen System des Stabes lautet dieselbe Gleichung
$\mathbf{f} = \mathbf{k}\,\boldsymbol{\delta} + \mathbf{p} + \mathbf{m}\,\ddot{\boldsymbol{\delta}}$. Ohne Bewegung ist
$\ddot{\mathbf{u}}_e = \mathbf{0}$, und es bleibt die Formel der Statik.

**Warum das so sein muss.** Die Gesamtmatrizen entstehen aus den Elementmatrizen. Am Knoten müssen die Stabendgrößen aller
angeschlossenen Stäbe mit den Knotenlasten $\mathbf{P}$ und den Trägheitskräften der Knotenmassen $\mathbf{M}_K$ im Gleichgewicht sein:

$$
\sum_e \mathbf{S}_e = \mathbf{P}(t) - \mathbf{M}_K\,\ddot{\mathbf{u}} .
$$

Setzt du $\mathbf{S}_e$ ein, entsteht mit $\mathbf{K} = \sum\mathbf{K}_e$ und $\mathbf{M} = \sum\mathbf{M}_e + \mathbf{M}_K$ genau die
Bewegungsgleichung

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{P}(t) - \sum_e \mathbf{F}_{starr,e}(t) .
$$

Lässt du $\mathbf{M}_e\,\ddot{\mathbf{u}}_e$ bei den Stabendgrößen weg, passen sie nicht mehr zu der Gleichung, die du gelöst hast. Du erkennst
den Fehler daran, dass

- an einem gelenkigen Lager oder freien Ende ein Moment stehen bleibt,
- N, V und M zwischen zwei Elementen springen, obwohl dort keine Last und keine Masse am Knoten sitzt,
- die Lagerkräfte zu klein oder zu groß sind.

Eine feinere Elementteilung macht den Fehler kleiner, beseitigt ihn aber nicht. Knotenmassen gehören nicht in $\mathbf{S}$, sie
greifen direkt am Knoten an. Haben die Stäbe keine eigene Masse (Wichte null, keine Massen aus Streckenlasten), ist
$\mathbf{M}_e = \mathbf{0}$, und der dritte Anteil entfällt.

**Welche Beschleunigung?** $\ddot{\mathbf{u}}_e$ ist die Beschleunigung der Stabenden gegenüber dem ruhenden Raum. Je nach Berechnung ist sie

| Berechnung | Beschleunigung | Abschn. |
|:------------------------------|:------------------------------------------|:------:|
| Eigenform $j$, Antwortspektrum | $\ddot{\mathbf{u}} = -\omega_j^2\,\boldsymbol{\phi}_j\,q_j$ | 21.5 |
| Zeitverlauf mit Last oder Stoß | aus dem Gleichgewicht des ganzen Systems | 16.4 |
| Zeitverlauf mit Bodenbeschleunigung | relative Beschleunigung $+\ \mathbf{r}\,a_g$ | 16.4 |

**Verlauf im Stab.** Zwischen den Stabenden wirkt die Trägheitskraft wie eine veränderliche Streckenlast. Mit den Ansatzfunktionen
für $u$, $w$ und $\varphi$ gilt ohne äußere Elementlasten

$$
N' = \mu\,\ddot u , \qquad V' = \mu\,\ddot w , \qquad M' = V + J\,\ddot\varphi .
$$

Die Querkraft ist also nicht konstant und das Moment nicht linear. Das Glied mit $J$ gibt es nur mit der Option „Drehträgheit der
Querschnitte“.

### Beispiel von Hand

Ein schubstarrer Einfeldträger mit konstanter Masse $\mu$ schwingt in der ersten Eigenform. Wir rechnen mit **einem** Element. Beide
Enden verdrehen sich gegengleich um den Betrag $\varphi$, dann ist $w(x) = \varphi\,x\,(1 - x/L)$ mit $w_m = \varphi\,L/4$ in Feldmitte. Aus den
Matrizen in den Abschnitten 4.3 und 13.2 bleiben je Stabende die Momente (in Richtung von $\varphi$)

$$
M_{\text{Verformung}} = \frac{(4-2)\,EI}{L}\,\varphi = \frac{2\,EI}{L}\,\varphi , \qquad
M_{\text{Masse}} = -\omega^2\,\frac{\mu L^3}{420}\,(4+3)\,\varphi = -\omega^2\,\frac{\mu L^3}{60}\,\varphi .
$$

Das Lager ist gelenkig, die Summe muss null sein. Daraus folgt die Eigenkreisfrequenz

$$
\omega^2 = \frac{120\,EI}{\mu L^4} , \qquad \omega = 10{,}95\,\sqrt{\frac{EI}{\mu L^4}}
\quad\text{(exakt } \pi^2 = 9{,}87 \text{, also } +11\ \%\text{)} .
$$

**Ohne** den Massenanteil bliebe am gelenkigen Lager das Moment $2\,EI\,\varphi/L$ stehen, und die Querkraft wäre null, obwohl der Träger
schwingt. **Mit** dem Massenanteil ist das Moment am Lager null. Die Trägheitskraft $p(x) = \mu\,\omega^2\,w(x)$ ist eine Parabel mit dem Größtwert
$p_m = \mu\,\omega^2\,w_m$, und es wird

$$
V = \frac{p_m L}{3} , \qquad M_m = \frac{5\,p_m L^2}{48} = 12{,}5\,\frac{EI}{L^2}\,w_m .
$$

Exakt ist $M_m = \pi^2\,EI\,w_m/L^2 = 9{,}87\,EI\,w_m/L^2$. Das Gleichgewicht stimmt also schon mit einem Element, für die Größe des Moments
brauchst du mehr: Mit zwei Elementen ist der Fehler kleiner als 1 % (App-Test `t88h`, Abschnitt 16.4).

Im Programm: `traegheit_stabendgroessen` und `traegheit_verlauf` in `timoshenko_beam.ts`, `schichtenstab.ts` und `truss.ts`,
aufgerufen von `traegheit_addieren` in `rechnen.ts`.

## Eigenfrequenzen mit Rubin-Stäben

Die Massenmatrix aus Abschnitt 13.2 ist eine Näherung, weil die Ansatzfunktionen aus der Statik stammen. Beim Rubin-Stab
(Abschnitt 11.6) geht es ohne diese Näherung. Schwingt der Stab mit der Kreisfrequenz $\omega$, wirken auf ihn die Trägheitskräfte
$\mu\cdot\omega^2\cdot w$ quer, $\mu\cdot\omega^2\cdot u$ längs und, mit der Option Drehträgheit, das Streckenmoment
$J\cdot\omega^2\cdot\beta$. Die Gleichungen für die Biegung lauten dann

$$
w' = \beta + \frac{Q}{GA_s}, \qquad \beta' = -\frac{M}{EI_y}, \qquad
M' = Q + J\cdot\omega^2\cdot\beta, \qquad T' = (k_0 - \mu\cdot\omega^2)\cdot w .
$$

Die Trägheitskraft wirkt also wie eine negative Bettung: In den Formeln der Statik wird $k_0$ durch $k_0 - \mu\cdot\omega^2$
ersetzt. Längs ist die Lösung von $EA\cdot u'' + \mu\cdot\omega^2\cdot u = 0$ aus Sinus und Kosinus zusammengesetzt. Mit $s = \omega\cdot\sqrt{\mu/EA}$ folgt

$$
\mathbf k_u = \frac{EA\cdot s}{\sin(s\cdot L)}\cdot\begin{bmatrix} \cos(s\cdot L) & -1 \\ -1 & \cos(s\cdot L) \end{bmatrix} .
$$

Zusammen ergibt das die **dynamische Steifigkeitsmatrix** $\mathbf K(\omega^2)$. Sie enthält Steifigkeit und Masse. Die Eigenfrequenzen
sind die Werte $\omega$, für die $\mathbf K(\omega^2)\cdot\boldsymbol\phi = \mathbf 0$ eine Lösung $\boldsymbol\phi \ne \mathbf 0$ hat.

**Zählen und einschachteln.** d2beam benutzt das Verfahren von Wittrick und Williams [35] aus Abschnitt 12.3, mit $\omega^2$ statt
$\alpha$. $J_0$ ist jetzt die Anzahl der Eigenfrequenzen des Stabes unter $\omega$, wenn seine beiden Enden festgehalten sind, längs
und quer zusammen. Timoshenko- und Bernoulli-Stäbe im selben System gehen mit $\mathbf K - \omega^2\cdot\mathbf M$ ein und bleiben eine Näherung.
Für die Eigenform teilt d2beam den Stab wieder intern.

**Ein Stab hat unendlich viele Eigenfrequenzen.** Mit der Massenmatrix gibt es höchstens so viele, wie es Freiheitsgrade mit Masse
gibt. Ein Rubin-Stab mit Masse kennt diese Grenze nicht. Zwischen den Biegeformen tauchen auch die Längsschwingungen auf. Beispiel: ein Rubin-Stab mit
$L = 6$ m, $EI_y = 48000$ kNm², $EA = 3{,}6\cdot 10^6$ kN und $\mu = 0{,}3$ t/m, alle Werte in Hz:

| Lagerung | $f_1$ | $f_2$ | $f_3$ | $f_4$ | $f_5$ |
|:----------------------------------|-----:|-----:|-----:|-----:|-----:|
| gelenkig – gelenkig | 17,45 | 69,81 | **144,34** | 157,08 | 279,25 |
| Kragarm | 6,22 | 38,97 | 109,10 | **144,34** | 213,80 |
| eingespannt – eingespannt, längs verschieblich | 39,56 | 109,06 | **144,34** | 213,80 | 353,43 |
| gelenkig – gelenkig, $GA_s = 50000$ kN, mit Drehträgheit | 15,51 | 48,64 | 85,46 | 122,20 | **144,34** |
| gelenkig – gelenkig, Druck 8000 kN | 10,93 | 64,29 | **144,34** | 151,68 | 273,90 |

Fett gedruckt ist die Längsschwingung $f = \frac{1}{4\cdot L}\cdot\sqrt{EA/\mu}$, ein Ende ist längs frei. Alle Werte stimmen mit den
geschlossenen Lösungen überein. In der letzten Zeile ist $\omega^2 = (EI_y\cdot k^4 - P\cdot k^2)/\mu$ mit $k = n\cdot\pi/L$.

**Veränderlicher Querschnitt (Voute, konisches Rohr).** Ändern sich die Maße linear (Abschnitt 11.6), sind auch die Masse und die Drehträgheit
je Länge Polynome: $\mu(x) = \rho\cdot A(x) + \mu_{Last}$ hat höchstens den Grad 2, $J(x) = \rho\cdot I_y(x)$ höchstens den Grad 4. $\mu_{Last}$ ist die Masse aus
Lasten, d2beam setzt sie je Element mit ihrem Mittelwert an. In der Potenzreihe aus Abschnitt 11.6 werden aus den Produkten mit $\mu$ und $J$ Summen,
zum Beispiel für die Querkraft

$$
T_{n+1} = \frac{1}{n+1}\cdot\Big(k_0\cdot w_n - \omega^2\cdot\sum_{k=0}^{\min(2,\,n)} \mu_k\cdot w_{n-k}\Big) .
$$

Längs reichen Sinus und Kosinus nicht mehr, dafür nimmt d2beam dieselbe Art von Reihe. Mit $\varepsilon = u'$ und $N = EA(x)\cdot\varepsilon$ gilt

$$
\varepsilon_n = \frac{1}{EA_0}\cdot\Big(N_n - \sum_{k=1}^{\min(2,\,n)} EA_k\cdot\varepsilon_{n-k}\Big) , \qquad
u_{n+1} = \frac{\varepsilon_n}{n+1} ,
$$

$$
N_{n+1} = -\frac{\omega^2}{n+1}\cdot\sum_{k=0}^{\min(2,\,n)} \mu_k\cdot u_{n-k} .
$$

Den Längsanteil von $J_0$ findet d2beam durch Zählen: So oft die Lösung mit $u(0) = 0$ im Stab null wird, so viele Eigenfrequenzen des
an beiden Enden festgehaltenen Stabes liegen unter $\omega$.

Beispiel: ein Kragarm aus einem einzigen Rubin-Stab mit $L = 6$ m, $b/h = 30/40$ cm am Fuß und $15/20$ cm am freien Ende,
$E = 30000$ N/mm² und $\rho = 2{,}5$ t/m³. Zum Vergleich steht darunter eine unabhängige Integration der Differentialgleichungen
nach Runge-Kutta, alle Werte in Hz:

| | $f_1$ | $f_2$ | $f_3$ | $f_4$ | $f_5$ | $f_6$ |
|:------------------|-----:|-----:|-----:|-----:|-----:|-----:|
| Rubin-Stab | 8,18 | 34,57 | 85,91 | 162,36 | **186,42** | 264,18 |
| Integration | 8,179 | 34,568 | 85,906 | 162,361 | **186,419** | 264,179 |

Fett gedruckt ist die Längsschwingung. Für sie gibt es hier eine geschlossene Lösung, weil sich $b$ und $h$ im gleichen Verhältnis ändern:
$f = \frac{y}{2\pi\cdot L}\cdot\sqrt{E/\rho}$ mit $\tan y = -y$, also $y = 2{,}029$. Der Turm aus Rubins Aufsatz [34] hat, mit zwei Rubin-Stäben und nach
Theorie II. Ordnung gerechnet, die Periode $4{,}48$ s, Rubin gibt $4{,}4813$ s an. Zur unabhängigen Kontrolle rechnet das Skript
`t108_tschebyscheff.py` (Ordner `scripts/apptest/nachrechnung/`) solche Stäbe mit Tschebyscheff-Polynomen statt Potenzreihen nach, die
Eigenfrequenzen und Beteiligungsfaktoren stimmen in allen ausgegebenen Stellen überein.

**Normalkraft.** Du wählst den Zustand wie in Abschnitt 13.8. Beim Rubin-Stab zählt auch der Zug, er erhöht die Eigenfrequenzen
wie bei einer Saite. Längslasten machen $N(x)$ veränderlich, das ist ebenfalls exakt enthalten. Vor der Rechnung prüft d2beam, ob
der Zustand unter der Knicklast liegt, auch für das Knicken zwischen den Knoten.

**Modale Größen.** Generalisierte Masse und Beteiligungsfaktoren (Abschnitt 13.7) sind Integrale über die genaue Eigenform:

$$
m_j = \int_0^L \left[\mu\cdot(u_j^2 + w_j^2) + J\cdot\varphi_j^2\right] dx , \qquad
\Gamma_j = \frac{1}{m_j}\cdot\int_0^L \mu\cdot(u_j\cdot r_u + w_j\cdot r_w)\, dx .
$$

$r_u$ und $r_w$ sind die Anteile der Einheitsverschiebung längs und quer zum Stab, dazu kommen die Knotenmassen. Bei der Normierung „größte Verschiebung = 1“
zählt auch die Verschiebung zwischen den Knoten. Beim gelenkigen Stab ist deshalb $m_1 = \mu\cdot L/2$, $\Gamma_1 = 4/\pi$, und die
erste Eigenform erfasst $8/\pi^2 = 81{,}06$ % der Masse.

**Grenzen.** Zeitverlauf und Antwortspektrum brauchen eine Massenmatrix, die nicht von $\omega$ abhängt. Dafür nimmst du Timoshenko- oder
Bernoulli-Stäbe. Mit dem Rubin-Stab kannst du vorher prüfen, wie fein du sie teilen musst. Die Matrizen $\mathbf K$ und $\mathbf M$,
die d2beam im Tab Pro anzeigt, gelten für die Näherung mit einem Element und dienen nur zum Vergleich. Die App-Tests dazu
heißen t107, mit Voute t109, t119 und t120, mit eigenem Versatz t121.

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
\mathbf{k} = \frac{E_t\cdot A}{L}\cdot
\begin{bmatrix} 1 & 0 & -1 & 0 \\ 0 & 0 & 0 & 0 \\ -1 & 0 & 1 & 0 \\ 0 & 0 & 0 & 0 \end{bmatrix}
\quad \text{für } u_a, w_a, u_e, w_e .
$$

$E_t$ ist der aktuelle Tangentenmodul: $E_t = E$, solange der Stab mitwirkt, sonst $E_t = 0$. Die
Transformation entspricht Abschnitt 5.1 ohne den Drehfreiheitsgrad (Programm: `truss.ts`).

## Zustand eines Stabes

Maßgebend ist die Längenänderung des Stabes aus den gesamten Knotenverschiebungen (einschließlich
vorgegebener Knotenverformungen), ergänzt um eine Ersatzverlängerung $u_0$ aus Vorspannung
($u_0 = \sigma_V\cdot L/E$) oder Spannschloss ($u_0 = \delta_s$):

$$
\Delta L = u_e - u_a + u_0 .
$$

- **nur Zug:** Bei $\Delta L < 0$ würde der Stab gedrückt. Er fällt aus: $E_t = 0$, $N = 0$.
- **nur Druck:** Bei $\Delta L > 0$ würde der Stab gezogen. Er fällt aus.
- Sonst wirkt der Stab mit $E_t = E$ mit.

Ein ausgefallener Stab trägt nichts mehr, seine Streckenlasten gehen aber weiter ins System. Der Queranteil
geht wie beim Einfeldträger auf beide Knoten. Der Längsanteil geht ganz an den Knoten, an dem der Stab hängt
(„nur Zug“, $N \ge 0$) bzw. auf dem er steht („nur Druck“, $N \le 0$). Der Stab zeigt diesen Verlauf von $N$ und
$V$, am anderen Ende ist $N = 0$. Temperatur, Vorspannung, Spannschloss und vorgegebene Knotenverformungen des
ausgefallenen Stabes erzeugen nur Normalkraft und entfallen (`lasten_ausgefallen` in `truss.ts`, App-Test t25).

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
N_{\text{Diag}} &= \sqrt{2}\cdot H = 141{,}4\ \mathrm{kN}, \\
N_{\text{Riegel}} = N_{\text{Stütze, rechts}} &= -100\ \mathrm{kN} .
\end{aligned}
$$

d2beam erreicht die Lösung nach zwei Iterationsschritten.

## Federn

Federn mit nichtlinearen Kennlinien (Knotenfedern und Federgelenke) werden in derselben Iteration berechnet. Sie
sind in Kapitel 15 beschrieben, zusammen mit der schrittweisen Laststeigerung. Der Rechenkern enthält außerdem
Koppelfedern mit elastisch-ideal-plastischem Verhalten, die über die grafische Eingabe derzeit nicht erreichbar
sind.

# Federn und Federgelenke

## Überblick

Federn verbinden in d2beam zwei Bewegungen elastisch oder nichtlinear miteinander. Es gibt zwei Arten:

- **Knotenfedern** verbinden einen Knoten mit dem Boden, in jeder der drei Richtungen $x'$, $z'$ und $\varphi$ des
  Knotensystems (Lagerdialog).
- **Federgelenke** verbinden das Stabende mit dem Knoten. An jedem Stabende kann jede der drei Freigaben
  (Normalkraft N, Querkraft V, Moment M) statt „starr“ oder „Gelenk“ auch eine Feder sein (Dialog
  „Stabeigenschaften“).

Beide bekommen eine **Kennlinie**: linear mit der Steifigkeit $c$, elastisch-plastisch, polygonal und bei Polygonen
mit Hysterese. Solange alle Federn linear sind, bleibt die ganze Rechnung linear: Lastfälle dürfen überlagert
werden, Theorie II. Ordnung, Knickeigenwerte und Dynamik funktionieren ohne weitere Änderungen, weil die Federn
einfach in der Steifigkeitsmatrix stecken. Nichtlineare Kennlinien wirken nur bei **Materialeigenschaften
„nichtlinear“**. Dann wird wie in Kapitel 14 je Kombination iteriert. Bei „linear“ rechnet d2beam jede Kennlinie
mit ihrer Anfangssteifigkeit $c$ und schreibt einen Hinweis ins Protokoll.

Im Folgenden ist $s$ immer die **Federverformung** (Verschiebung in m oder Verdrehung in rad) und $F_F$ die
**Federkraft** (kN oder kNm). Die Kennlinie liefert zu jedem $s$ die Kraft $F_F(s)$ und die Tangente
$c_T = dF_F/ds$.

## Knotenfedern

Eine Knotenfeder wirkt auf einen einzigen Freiheitsgrad des Knotens, und zwar im Knotensystem $x'$, $z'$ (bei
einem gedrehten Lager um $\vartheta$ gegen das globale System gedreht, Abschnitt 5.2). Ihre Federverformung ist
einfach die Knotenverschiebung bzw. -verdrehung in dieser Richtung:

$$
s = U', \quad s = W' \quad \text{bzw.} \quad s = \Phi .
$$

Die Federkraft hat dasselbe Vorzeichen wie $s$. Bei einem Auflager von unten bedeutet $W' > 0$ (Knoten bewegt sich
nach unten) Druck in der Feder. Linear trägt die Feder $c$ auf die Diagonale der Gesamtsteifigkeitsmatrix bei, in
der Zeile und Spalte dieses Freiheitsgrades (Programm: `CSpring` in `feder.ts`). In der nichtlinearen Rechnung ist
es die Tangente $c_T(s)$ in der Matrix und die Kraft $F_F(s)$ im Vektor der inneren Kräfte.

**Ausfall.** Für jede Richtung kann eingestellt werden, dass die Feder auf einer Seite ausfällt, z. B. bei $W' < 0$
(Abheben). Auf der Ausfallseite ist $F_F = 0$ und $c_T = 0$, bei $s = 0$ wirkt die Feder. Der erste
Iterationsschritt ist damit die lineare Lösung. Kommt der Knoten zurück, wirkt die Feder wieder; der Ausfall ist
umkehrbar.

**Starre Lager mit Ausfall.** Auch eine starre Lagerrichtung kann „ausfallen“. Bei Materialeigenschaften
„nichtlinear“ wird diese Richtung dann frei und bekommt intern eine lineare Feder mit Ausfall. Ihre Steifigkeit ist
das $10^6$-Fache der größten Diagonale aller Elementsteifigkeitsmatrizen, die Verschiebung im wirksamen Lager ist
damit praktisch null. Eine vorgegebene Knotenverformung $u_0$ in dieser Richtung verschiebt den Fußpunkt der Feder,
nicht den Knoten: $s = u - u_0$. So kann ein Träger von einem abgesenkten Lager abheben. Die Kraft erscheint als
Lagerreaktion.

## Federgelenke

![Bild 15.1: Momentenfeder am Übergang vom starren Ende zum elastischen Stab](bilder/federgelenk){width=80%}

Ein Federgelenk ist ein **Gelenk wie in Abschnitt 5.4 plus eine Feder**. Zur Erinnerung: Ein Gelenk für die
Stabendverformung $i$ bekommt einen eigenen Freiheitsgrad $\Delta_G$, und in der Transformationsmatrix
$\mathbf{T}_U$ wird die Zeile $i$ durch den Einheitsvektor auf $\Delta_G$ ersetzt. Die ersetzte Zeile nennen wir
$\mathbf{r}_i^T$. Sie beschreibt, wie sich das Ende des starren Bereichs (bzw. der Knoten) in Richtung $i$ bewegt.
Am Stabanfang mit Stabwinkel $\alpha$, Lagerdrehung $\vartheta_a$ und starrem Ende $\ell_a$ ist sie, bezogen auf
die Knotenfreiheitsgrade $U_a$, $W_a$, $\Phi_a$, eine Zeile von $\mathbf{S}_a\mathbf{T}_a$ (Abschnitt 5.3). Mit
$t_{00} = \cos(\alpha+\vartheta)$ und $t_{01} = \sin(\alpha+\vartheta)$ wie in Abschnitt 5.2 ($\vartheta_a$ bzw.
$\vartheta_e$ am jeweiligen Ende):

| Freigabe | $\mathbf{r}_i^T$ am Stabanfang | $\mathbf{r}_i^T$ am Stabende |
|:---:|:---:|:---:|
| N | $[\,t_{00},\ t_{01},\ 0\,]$ | $[\,t_{00},\ t_{01},\ 0\,]$ |
| V | $[\,-t_{01},\ t_{00},\ -\ell_a\,]$ | $[\,-t_{01},\ t_{00},\ +\ell_e\,]$ |
| M | $[\,0,\ 0,\ 1\,]$ | $[\,0,\ 0,\ 1\,]$ |

Die Feder sitzt wie das Gelenk zwischen starrem Ende und elastischem Stab (Bild 15.1). Ihre Verformung ist der
Unterschied zwischen der Bewegung des elastischen Stabendes ($\Delta_G$) und der Bewegung des starren Endes
($\mathbf{r}_i^T\boldsymbol{\Delta}$):

$$
s = \Delta_G - \mathbf{r}_i^T\,\boldsymbol{\Delta} = \mathbf{b}^T\,\boldsymbol{\Delta}_{Stab} .
$$

$\boldsymbol{\Delta}_{Stab}$ sind alle $6 + n_G$ Freiheitsgrade des Stabes (Knotenfreiheitsgrade und
Gelenkfreiheitsgrade). Der Vektor $\mathbf{b}$ hat an den drei Stellen des betroffenen Stabendes die Einträge
$-\mathbf{r}_i$, an der Stelle von $\Delta_G$ eine 1 und sonst Nullen. Bei der Momentenfeder in Bild 15.1 ist
einfach $s = \Delta_G - \Phi_a = \varphi_a - \varphi_K$.

**Steifigkeit und innere Kräfte.** Die Formänderungsenergie der linearen Feder ist
$\Pi_F = \tfrac{1}{2}\,c\,s^2 = \tfrac{1}{2}\,c\,\boldsymbol{\Delta}_{Stab}^T\,\mathbf{b}\,\mathbf{b}^T\,
\boldsymbol{\Delta}_{Stab}$. Ihre Ableitungen nach den Freiheitsgraden liefern den Beitrag zur
Elementsteifigkeitsmatrix und zu den inneren Kräften:

$$
\mathbf{K}_F = c\cdot\mathbf{b}\,\mathbf{b}^T, \qquad \mathbf{F}_F = c\cdot s\cdot\mathbf{b} = F_F\cdot\mathbf{b} .
$$

Nichtlinear tritt die Tangente $c_T$ an die Stelle von $c$ in $\mathbf{K}_F$, und $F_F(s)$ kommt aus der
Kennlinie. Der Stab selbst (Matrix $\mathbf{k}$, Transformation $\mathbf{T}_U$, Rücktransformation, Zustandslinien,
geometrische und Massenmatrix) bleibt unverändert, die Feder hat keine Länge und keine Masse. Im Programm addiert
`CTimoshenko_beam` den Anteil $c_T\,\mathbf{b}\,\mathbf{b}^T$ zu seiner Matrix `estiffG` (Liste `gelenkfedern`).

**Was die Feder überträgt.** Die Gleichung für den Gelenkfreiheitsgrad lautet jetzt (ohne äußere Last)

$$
f_i + F_F = 0 ,
$$

$f_i$ ist die Stabendgröße $i$ des elastischen Stabes in Konvention II (vgl. Abschnitt 5.5: beim reinen Gelenk
war es $f_i = 0$). Mit $f_i = -N(0)$, $-V(0)$ bzw. $-M(0)$ am Stabanfang und $f_i = N(L)$, $V(L)$ bzw. $M(L)$ am
Stabende (Abschnitt 2.3) ist die Schnittgröße am Gelenk in Konvention I

$$
S_G = F_F \ \text{(Stabanfang)}, \qquad S_G = -F_F \ \text{(Stabende)} .
$$

**Vorzeichen der Kennlinie.** Damit eine Kennlinie an beiden Stabenden dasselbe bedeutet, beschreibt sie in d2beam
die **Schnittgröße am Gelenk in Konvention I** über einer Federverformung $s_K$ mit demselben Vorzeichen:
$S_G = F_K(s_K)$. Eine positive Fließgrenze gilt also für ein positives Moment (Zug unten), eine negative für ein
negatives, z. B. bei Stahlbeton mit unterschiedlicher Bewehrung oben und unten. Mit dem Vorzeichenfaktor
$\chi = +1$ am Stabanfang und $\chi = -1$ am Stabende ist

$$
s_K = \chi\cdot s, \qquad F_F = \chi\cdot F_K(\chi\cdot s), \qquad c_T = \frac{dF_F}{ds} = F_K'(\chi\cdot s) .
$$

Die Tabelle „Federgelenke“ der Ausgabe zeigt genau diese Werte: $s_K$ als $s$ und $S_G$ als $F_F$.

**Beispiel.** Ein Kragarm der Länge $L$ (Biegesteifigkeit $EI_y$) ist über eine Momentenfeder $c$ an der Einspannung
angeschlossen und am freien Ende durch eine Querlast $P$ belastet. Das Moment an der Feder ist $M = -P\cdot L$, die Feder
verdreht sich um $s = M/c$, das Stabende verschiebt sich zusätzlich um $|s|\cdot L$:

$$
w_e = \frac{P\cdot L^3}{3\cdot EI_y} + \frac{P\cdot L^2}{c} .
$$

Das Skript `federgelenk_kontrolle_moment.py` (Anhang A) rechnet das mit Stabwinkel 30° und starrem Ende über die
Matrizen nach; für die Querkraftfeder (`federgelenk_kontrolle_quer.py`) ist der Zusatzterm $P/c$.

**Vorgegebene Knotenverformungen.** Wird der Knoten um $\mathbf{d}_0$ vorgegeben verschoben (Abschnitt 7.8), spannt
das die Feder. In der nichtlinearen Rechnung geht dieser Anteil, mit dem Faktor der Kombination, direkt in die
Federverformung ein: $s = \mathbf{b}^T(\boldsymbol{\Delta}_{Stab} + \mathbf{d}_0)$. Linear wird daraus ein
Lastanteil wie bei den übrigen Elementlasten.

**Elementteilung.** Federgelenke sitzen wie Gelenke nur an den Enden des Eingabestabes. Ein Fließgelenk im Feld
braucht einen Knoten, also zwei Eingabestäbe.

## Kennlinien

![Bild 15.2: Kennlinien: a) elastisch-plastisch, unsymmetrisch; b) Polygon mit Spiel, fallendem Ast und den drei Möglichkeiten nach dem letzten Punkt](bilder/kennlinien){width=100%}

Jede Feder rechnet nur mit ihrer Verformung $s$. Kraft und Tangente liefert ein **Federgesetz**, ein kleines Objekt
mit eigenem Zustand (`federkennlinien.ts`). Seine wichtigsten Methoden sind `kraft(s)`, `tangente(s)` und
`bestaetigen(s)`. Der Unterschied zwischen Iterationsstand und bestätigtem Zustand ist in Abschnitt 15.5
erklärt.

**Linear.** $F = c\cdot s$, $c_T = c$, kein Zustand.

**Elastisch-plastisch** (Bild 15.2 a). Parameter: Steifigkeit $c$, Fließgrenzen $F_{y+} > 0$ und $F_{y-} < 0$ (die
symmetrische Feder ist der Sonderfall $F_{y-} = -F_{y+}$). Zustand ist die plastische Verformung $s_{pl}$. Zu einer
Verformung $s$ rechnet das Federgesetz vom zuletzt bestätigten $s_{pl,n}$ aus zuerst eine elastische
Versuchskraft und projiziert sie, wenn nötig, auf die Fließgrenze zurück:

$$
F^{tr} = c\cdot(s - s_{pl,n}) , \qquad
\begin{cases}
F = F_{y+},\ c_T = 0,\ s_{pl} = s - F_{y+}/c & \text{für } F^{tr} > F_{y+}, \\
F = F_{y-},\ c_T = 0,\ s_{pl} = s - F_{y-}/c & \text{für } F^{tr} < F_{y-}, \\
F = F^{tr},\ c_T = c,\ s_{pl} = s_{pl,n} & \text{sonst.}
\end{cases}
$$

Entlastet wird also mit der elastischen Steigung $c$, und es bleibt die Verformung $s_{pl}$ (Bild 15.2 a, blau).

**M-N-Interaktion.** Bei Momentenfedern können beide Fließgrenzen von der Normalkraft $N$ im Stab am Gelenk
abhängen: $F_{y\pm}(N) = \eta(N)\cdot F_{y\pm}$. Zur Wahl stehen

- Rechteckquerschnitt: $\eta = 1 - (N/N_{pl})^2$,
- I-Querschnitt (Näherung): $\eta = \min\{1;\ 1{,}11\cdot(1 - |N|/N_{pl})\}$,
- ein Polygon $(N, \eta)$ nach Eingabe, z. B. für Stahlbeton.

$N_{pl}$ wird für Zug und Druck getrennt angegeben, für $|N| \ge N_{pl}$ ist $\eta = 0$. Die Steigung $c$ bleibt.
$N$ wird in jedem Iterationsschritt aus dem aktuellen Stand bestimmt, bevor die Federkraft gerechnet wird. In der
Tangente bleibt $N$ fest (keine Ableitung nach $N$).

**Polygon** (Bild 15.2 b). Punkte $(s_k, F_k)$, der Ursprung gehört immer dazu. Das Polygon darf mit einem
waagerechten Ast beginnen (Spiel, Schlupf) und darf fallen (Entfestigung). Den negativen Ast gibst du mit eigenen
Punkten ein oder lässt den positiven am Ursprung spiegeln; fehlt er, ist $F = 0$ für $s < 0$. Nach dem letzten Punkt
bleibt die Kraft **konstant**, die letzte Steigung wird **verlängert**, oder die Feder **versagt** ($F = 0$). Für das
Newton-Verfahren ist die Tangente

- die Steigung des Astes, wenn sie positiv ist,
- im Spiel ($F = 0$ vor dem ersten Punkt mit $F \ne 0$) die Sekante zu diesem Punkt, damit die Matrix nicht
  singulär wird,
- auf fallenden Ästen die Sekante $F/s$ (bei Wegsteuerung die echte, negative Steigung, Abschnitt 15.7),
- auf waagerechten Ästen mit $F \ne 0$, nach dem Versagen und ohne Ast null.

Für die lineare Rechnung verwendet d2beam als $c$ die Sekante zum ersten Punkt mit $F \ne 0$. Ein festgestelltes
Versagen bleibt nach dem Bestätigen bestehen.

**Starr bis zur Fließgrenze.** Eine Feder mit $c = \infty$ gibt es nicht. Für ein starr-plastisches Gelenk nimmst
du ein großes, endliches $c$, z. B. $c = 10^4\cdot EI_y/L$. Die Nachrechnung `fliessgelenk.py` zeigt, dass schon
$c = 10^3\cdot EI_y/L$ den Traglastfaktor exakt und die Zwischenzustände auf etwa 0,1 % genau trifft.

## Nichtlineare Rechnung

Die Rechnung läuft wie in Abschnitt 14.4 mit dem Newton-Raphson-Verfahren je Kombination
(`nonlinear` in `rechnen.ts`):

$$
\mathbf{K}_T(\mathbf{u}_i)\,\Delta\mathbf{u} = \mathbf{R} - \mathbf{R}_{int}(\mathbf{u}_i), \qquad
\mathbf{u}_{i+1} = \mathbf{u}_i + \Delta\mathbf{u} .
$$

$\mathbf{K}_T$ enthält von jedem Federgelenk $c_T\,\mathbf{b}\,\mathbf{b}^T$ und von jeder Knotenfeder $c_T$ auf der
Diagonale. $\mathbf{R}_{int}$ enthält die inneren Kräfte der Stäbe und von jeder Feder $F_F(s)\cdot\mathbf{b}$ bzw.
$F_F(s)$, jeweils über den Zuordnungsvektor `lm` eingebaut. Abgebrochen wird mit denselben Kriterien wie bei
Theorie II. Ordnung (Abschnitt 11.3). Ist auch Theorie II. Ordnung gewählt, laufen die Iteration über die
Normalkräfte und die Iteration über die Federn in derselben Schleife.

**Iterationsstand und bestätigter Zustand.** Während der Iteration dürfen `kraft(s)` und `tangente(s)` beliebig
oft mit verschiedenen $s$ gerufen werden; sie rechnen immer vom zuletzt **bestätigten** Zustand aus (z. B.
$s_{pl,n}$). Erst wenn ein Last- oder Zeitschritt konvergiert ist, übernimmt `bestaetigen(s)` den neuen Zustand.
Ohne diese Trennung ließe sich keine Belastungsgeschichte abbilden: Ein Iterationsschritt, der zu weit über die
Fließgrenze schießt, würde sonst eine plastische Verformung hinterlassen, die es nie gab.

## Laststeigerung

Plastische Federn hängen vom Lastweg ab. Deshalb kann jede Kombination in d2beam einen **Ausgangszustand** haben
(„unbelastet“ oder „Ende von Kombination $k$“ mit $k$ kleiner als die eigene Nummer). Übernommen werden die Lasten
von $k$, die Verformungen und die bestätigten Zustände aller Federn. Die eigenen Lasten der Kombination werden
dann gesteigert:

$$
\mathbf{R}(\lambda) = \mathbf{R}_{fest} + \lambda\cdot\mathbf{R}_{eigen} .
$$

$\mathbf{R}_{fest}$ ist die Gesamtlast am Ende der Ausgangskombination, $\mathbf{R}_{eigen}$ der Lastvektor der
eigenen Lastfälle mit ihren Faktoren. So werden z. B. erst die ständigen Lasten aufgebracht und danach nur die
Horizontallast gesteigert (Pushover). Zur Wahl stehen

- **voll**: $\lambda = 1$ in einem oder in $n$ gleichen Schritten,
- **steigern** (Laststeuerung): $\lambda = \Delta\lambda, 2\cdot\Delta\lambda, \ldots$ bis $\lambda_{max}$ oder bis
  zum Versagen,
- **Wegsteuerung** und **zyklisch** (Abschnitte 15.7 und 15.8).

Je Schritt wird mit Newton iteriert und danach `bestaetigen` für alle Federn gerufen. Konvergiert ein Schritt nicht,
wird $\Delta\lambda$ halbiert, höchstens bis $\Delta\lambda/64$. Nach zwei konvergierten Schritten wird die
Schrittweite wieder verdoppelt, höchstens bis zum Eingabewert. Konvergiert auch der kleinste Schritt nicht, endet
die Rechnung; der letzte konvergierte Schritt liefert den **Traglastfaktor** $\lambda_u$ (genau bis auf die letzte
Schrittweite). Die Ausgabe zeigt je Schritt $\lambda$, die Verschiebung eines Kontrollknotens und die
**Ereignisse** (eine Feder fließt, fällt aus, versagt) und zeichnet die Last-Verformungs-Kurve. Als waagerechte
Achse kannst du beim Steigern statt der Knotenverschiebung die größte Durchbiegung im Stab wählen. Wo die Biegelinie steiler als 0,1 rad ist,
wird die Kurve gestrichelt (Abschnitt 11.7).

Bei Theorie II. Ordnung wird die Schiefstellung aus der Eigenform einmal am Anfang der Kette bestimmt, und zwar
für die Gesamtlast $\mathbf{R}_{fest} + \mathbf{R}_{eigen}$. Sie bleibt über alle Schritte fest.

![Bild 15.3: Beidseitig eingespannter Träger mit Fließgelenken: a) Momentenlinien beim ersten Fließen und bei der Traglast, b) Last-Verformungs-Kurve](bilder/fliessgelenke){width=100%}

**Beispiel.** Ein beidseitig eingespannter Träger (Länge $L$, Biegesteifigkeit $EI_y$, Fließmoment $M_{pl}$) mit
elastisch-plastischen Momentenfedern an beiden Enden und in Feldmitte wird durch $q = \lambda\cdot M_{pl}/L^2$
belastet (Bild 15.3, Skript `fliessgelenk.py`). Bis zum ersten Fließen ist das Einspannmoment $q\cdot L^2/12$, die
Gelenke an den Enden fließen bei $\lambda = 12$. Danach trägt der Träger zusätzliche Last wie ein Einfeldträger,
bis auch in Feldmitte $M_{pl}$ erreicht ist:

$$
-M_{pl} + \frac{q\cdot L^2}{8} = M_{pl} \quad\Rightarrow\quad \lambda_u = 16 .
$$

Die Durchbiegung in Feldmitte ist bis $\lambda = 12$ gleich $q\cdot L^4/(384\cdot EI_y)$ $= \lambda\cdot M_{pl}\cdot L^2/(384\cdot EI_y)$, also
$M_{pl}\cdot L^2/(32\cdot EI_y)$ beim ersten Fließen. Im zweiten Abschnitt kommt $5\cdot\Delta q\cdot L^4/(384\cdot EI_y)$ hinzu; bei
$\lambda_u$ ist $w = M_{pl}\cdot L^2/(12\cdot EI_y)$. Danach bleibt $\lambda$ konstant, das System ist eine kinematische Kette.

## Wegsteuerung

Bei Laststeuerung ist der Gipfel der Last-Verformungs-Kurve zugleich das Ende der Rechnung: Hinter dem Gipfel gibt
es zu einem größeren $\lambda$ keine Lösung mehr, und auf einem Plateau (kinematische Kette) ist $\mathbf{K}_T$
singulär. Bei der **Wegsteuerung** gibst du stattdessen die Verschiebung $u_k$ eines Kontrollknotens in einer
Richtung vor, und $\lambda$ wird zur Unbekannten. Mit dem Einheitsvektor $\mathbf{e}_k$ auf diesen Freiheitsgrad
lautet die linearisierte Gleichung je Iteration

$$
\begin{bmatrix} \mathbf{K}_T & -\mathbf{R}_{eigen} \\ \mathbf{e}_k^T & 0 \end{bmatrix}
\begin{bmatrix} \delta\mathbf{u} \\ \delta\lambda \end{bmatrix} =
\begin{bmatrix} \mathbf{R}(\lambda) - \mathbf{R}_{int}(\mathbf{u}) \\ u_{Ziel} - u_k \end{bmatrix} .
$$

Die erste Zeile ist die Newton-Gleichung, bei der sich jetzt auch die Last um $\delta\lambda\cdot\mathbf{R}_{eigen}$
ändern darf. Die zweite Zeile verlangt, dass die Kontrollverschiebung nach dem Schritt den Zielwert hat. Das
erweiterte System wird mit dem Gauß-Verfahren mit Pivotsuche gelöst. Es bleibt regulär, auch wenn $\mathbf{K}_T$
singulär ist, solange sich der Kontrollknoten im Mechanismus bewegt. Damit lassen sich Plateaus und fallende Äste
verfolgen. Die Kontrollverschiebung geht in $n$ gleichen Schritten vom Wert am Ende des Ausgangszustands auf die
Zielverschiebung.

**Theorie II. Ordnung.** Bei einer Stütze mit fester Horizontallast und gesteigerter Vertikallast wächst die
Kopfverschiebung nur, weil die Normalkraft $N$ die Steifigkeit verringert. Die Tangente muss diesen Einfluss kennen,
sonst findet das erweiterte System kein $\delta\lambda$ zur Kontrollverschiebung und ist singulär. Mit der geometrischen
Steifigkeit $\mathbf{G}$ für $N = 1$ (Zug positiv) und der Vorverformung $\mathbf{u}_0$ sind die Knotenkräfte eines Stabes
$\mathbf{K}\cdot\mathbf{u} + N\cdot\mathbf{G}\cdot(\mathbf{u} + \mathbf{u}_0)$. Ändern sich $\mathbf{u}$ und $\lambda$, ändert
sich auch $N$, und zur Tangente $\mathbf{K} + N\cdot\mathbf{G}$ kommt der Anteil

$$
\mathbf{G}\cdot(\mathbf{u} + \mathbf{u}_0)\cdot\delta N \quad\text{mit}\quad
\delta N = \frac{\partial N}{\partial \mathbf{u}}\cdot\delta\mathbf{u} + \frac{\partial N}{\partial \lambda}\cdot\delta\lambda .
$$

Der zweite Teil von $\delta N$ kommt aus Elementlasten, z. B. einer Erwärmung zwischen festen Lagern. Wie sonst auch zählt nur
Druck. Ganz ohne Horizontallast und ohne Vorverformung bleibt die Stütze gerade, dann gibt es auch mit diesem Anteil keine
Lösung: Gib eine kleine Horizontallast oder eine Vorverformung ein.

**Beispiel.** Kragstütze mit $L = 9$ m, $EI_y = 48000$ kNm², $H = 1$ kN fest und $P = \lambda\cdot 1400$ kN. Aus

$$
u = \frac{H}{P}\cdot\left(\frac{\tan(k\cdot L)}{k} - L\right), \qquad k = \sqrt{\frac{P}{EI_y}}
$$

folgt für $u = 20$ mm die Last $P = 1096$ kN, also $\lambda = 0{,}783$. d2beam findet mit der Wegsteuerung denselben Wert. Für
große $u$ nähert sich $P$ der Knicklast $\pi^2\cdot EI_y/(4\cdot L^2) = 1462$ kN.

## Hysterese

![Bild 15.4: Hysterese für dieselbe Verformungsgeschichte: a) Masing, b) Takeda](bilder/hysterese){width=100%}

Bei Polygon-Kennlinien kann eingestellt werden, wie die Feder entlastet wird:

- **elastisch:** zurück auf derselben Kurve, ohne Energiedissipation.
- **Masing** (Bild 15.4 a): Nach einer Umkehr im Punkt $(s_r, F_r)$ folgt die Feder der um den Faktor 2
  vergrößerten Erstbelastungskurve $F_R$ (dem Rückgrat) [11]:
  $$
  F = F_r + 2\cdot F_R\!\left(\frac{s - s_r}{2}\right) .
  $$
  Erreicht ein Ast den Umkehrpunkt, an dem der vorige Ast begann, ist die innere Schleife geschlossen, und die Feder
  folgt wieder dem älteren Ast. Hinter der bisher größten Verformung geht es auf dem Rückgrat weiter. Ein
  elastisch-plastisches Polygon ergibt genau die Schleife der elastisch-plastischen Feder.
- **Takeda** (vereinfacht, Bild 15.4 b), für Stahlbeton: Entlastung geradlinig mit der abgeminderten Steifigkeit
  $$
  k_u = k_0\cdot\left(\frac{s_y}{s_{max}}\right)^{\alpha}
  $$
  bis $F = 0$ ($s_y$: Verformung des ersten Polygonpunkts mit $F \ne 0$ auf dieser Seite, $k_0$: Sekante zu
  diesem Punkt, $s_{max}$: bisher größte Verformung auf dieser Seite, $\alpha$ standardmäßig 0,4) [12]. Danach
  geradlinig zum bisher größten Punkt des Rückgrats auf der Gegenseite (anfangs zu deren erstem Punkt) und dahinter
  auf dem Rückgrat weiter. Eine Umkehr während der Entlastung läuft auf der Entlastungsgeraden zurück.

Der Zustand (Umkehrpunkte, größte Verformungen) ändert sich nur beim Bestätigen.

**Zyklischer Pushover.** Bei „zyklisch“ gibst du eine Liste von Zielverschiebungen des Kontrollknotens vor (z. B.
$+20$; $-20$; $+40$; $-40$ mm). Jeder Abschnitt wird mit der Wegsteuerung aus Abschnitt 15.7 in $n$ Schritten
gerechnet, $\lambda$ darf dabei negativ werden. Die Last-Verformungs-Kurve zeigt dann die Hystereseschleifen des
ganzen Tragwerks.

# Dynamik: Zeitverlauf

## Bewegungsgleichung

Kapitel 13 behandelt die freie, ungedämpfte Schwingung. Für einen Zeitverlauf kommen Dämpfung und Anregung hinzu:

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{C}\,\dot{\mathbf{u}} + \mathbf{K}\,\mathbf{u}
= \mathbf{P}\cdot f(t) - \mathbf{M}\,\mathbf{r}_x\cdot a_{gx}(t) - \mathbf{M}\,\mathbf{r}_z\cdot a_{gz}(t) .
$$

- $\mathbf{M}$, $\mathbf{K}$: Massen- und Steifigkeitsmatrix wie in Kapitel 13 (Theorie I. Ordnung bzw.
  $\mathbf{K} - \mathbf{K}_G$ mit der Normalkraft des Ausgangszustands, Abschnitt 13.8; Federn mit ihrer
  Anfangssteifigkeit $c$).
- $\mathbf{P}\cdot f(t)$: **Kraftanregung**, ein Lastfall $\mathbf{P}$ mal einer Zeitfunktion $f(t)$ (Sprung,
  Rechteck, Halbsinus, Sinus oder Tabelle).
- $a_{gx}(t)$, $a_{gz}(t)$: **Bodenbeschleunigung** (Aufzeichnung aus einer Datei, auch im PEER-Format, einfache
  Funktion wie Sinus oder Halbsinus, oder künstliches Beben aus dem Antwortspektrum, Abschnitt 16.6).
  $\mathbf{u}$ ist dann die Bewegung **relativ zum Boden**.
- $\mathbf{r}_x$, $\mathbf{r}_z$: **Einflussvektoren**. Sie enthalten die Verschiebung aller Freiheitsgrade, wenn
  sich das ganze Tragwerk mitsamt den Lagern starr um 1 in $x$- bzw. $z$-Richtung bewegt (bei gedrehten
  Knotensystemen projiziert). Verdrehungen erhalten 0, Gelenkfreiheitsgrade die Verschiebung des Stabendes in
  ihrer Richtung, innere Freiheitsgrade des Schichtenstabs 0. Weil sich auch die gehaltenen Freiheitsgrade
  mitbewegen, steht $\mathbf{M}\,\mathbf{r}_x$ hier für die volle Massenmatrix mal der Starrkörperbewegung, nur die
  Zeilen der freien Freiheitsgrade $f$ genommen:
  $\mathbf{M}\,\mathbf{r}_x = \mathbf{M}_{ff}\,\mathbf{r}_{x,f} + \mathbf{M}_{fs}\,\mathbf{r}_{x,s}$ ($s$ = gehaltene
  Freiheitsgrade). Mit der konsistenten Massenmatrix ist $\mathbf{M}_{fs} \ne \mathbf{0}$: Ein Stab, der zwischen zwei
  Lagern liegt, schwingt mit, auch wenn keiner seiner Knoten frei ist. Ohne diesen Anteil bekäme ein Einfeldträger
  aus einem einzigen Element keine Anregung, und mit wenigen Elementen wäre die effektive Masse zu klein.

Alle Anregungen sind linear und dürfen gleichzeitig wirken.

## Modale Zerlegung

Mit den Eigenformen $\boldsymbol{\phi}_j$ und Kreisfrequenzen $\omega_j$ aus Kapitel 13 wird die Verschiebung als
Summe über die gewählten $n$ Eigenformen angesetzt:

$$
\mathbf{u}(t) = \sum_{j=1}^{n} \boldsymbol{\phi}_j\cdot q_j(t) .
$$

Weil die Eigenformen bezüglich $\mathbf{M}$ und $\mathbf{K}$ orthogonal sind
($\boldsymbol{\phi}_i^T\mathbf{M}\boldsymbol{\phi}_j = 0$ für $i \ne j$), zerfällt die Bewegungsgleichung nach
Multiplikation mit $\boldsymbol{\phi}_j^T$ in $n$ unabhängige Einmassenschwinger:

$$
\ddot q_j + 2\cdot\xi_j\cdot\omega_j\cdot\dot q_j + \omega_j^2\cdot q_j = p_j(t), \qquad
p_j(t) = \frac{1}{m_j}\cdot\boldsymbol{\phi}_j^T
\left( \mathbf{P}\cdot f(t) - \mathbf{M}\,\mathbf{r}_x\cdot a_{gx}(t) - \mathbf{M}\,\mathbf{r}_z\cdot a_{gz}(t) \right) ,
$$

mit der **generalisierten Masse** $m_j = \boldsymbol{\phi}_j^T\mathbf{M}\boldsymbol{\phi}_j$ und dem
**Dämpfungsgrad** $\xi_j$ der Eigenform $j$. Vorausgesetzt ist, dass auch die Dämpfung die Eigenformen nicht
koppelt (modale Dämpfung).

**Normierung.** Eine Eigenform ist nur bis auf einen Faktor bestimmt. d2beam normiert wahlweise auf
$m_j = 1$ (massennormiert, Voreinstellung) oder so, dass die größte Verschiebung ($u$ oder $w$, ohne
Verdrehungen) gleich $+1$ ist. $m_j$ wird in jedem Fall selbst ausgerechnet. Die Ergebnisse $\mathbf{u}(t)$ und die
Schnittgrößen hängen von der Normierung nicht ab, $m_j$, $\Gamma_j$ und die gezeichneten Eigenformen schon.

**Beteiligungsfaktoren und effektive Massen.** Für die Bodenbeschleunigung in $x$-Richtung ist
$p_j = -\Gamma_{x,j}\cdot a_{gx}(t)$ mit dem Beteiligungsfaktor und der effektiven Masse

$$
\Gamma_{x,j} = \frac{\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}_x}{m_j}, \qquad
m_{eff,x,j} = \frac{\left(\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}_x\right)^2}{m_j} ,
$$

in $z$-Richtung entsprechend. Die Eigenwerttabelle zeigt die effektiven Massen in Prozent der **Gesamtmasse**
$\mathbf{r}_x^T\mathbf{M}\,\mathbf{r}_x$, hier über alle Freiheitsgrade genommen, auch die gehaltenen (das ist die Masse
aller Stäbe plus die Knotenmassen an freien Knoten), und darunter die Summe der gewählten Eigenformen. Über alle
Eigenformen summiert ergibt $m_{eff,x,j}$ die **erreichbare Masse**
$(\mathbf{M}\,\mathbf{r}_x)^T\,\mathbf{M}_{ff}^{-1}\,(\mathbf{M}\,\mathbf{r}_x)$ (mit $\mathbf{M}\,\mathbf{r}_x$ wie oben). Sie ist
etwas kleiner als die Gesamtmasse, weil ein Teil der Stabmasse an den Lagern unmittelbar mit dem Boden geht, und
nähert sich ihr mit feinerer Teilung. Beim Einfeldträger mit der Masse $mL$ ist die effektive Masse der ersten
Biegeeigenform genau $8/\pi^2\cdot m\cdot L = 0{,}811\cdot m\cdot L$; d2beam trifft das schon mit einem Element Bernoulli 4 oder acht
Timoshenko-Elementen. Bleibt die Summe der gewählten Eigenformen unter 90 % der Gesamtmasse, gibt es einen Hinweis,
dass Eigenformen fehlen; ist schon die erreichbare Masse kleiner als 90 %, helfen mehr Eigenformen nicht, dann
heißt der Hinweis, die Stäbe feiner zu teilen.

**Dämpfung.** Der Dämpfungsgrad ist für alle Eigenformen gleich (Voreinstellung 5 %), als Liste je Eigenform
angegeben oder aus der Rayleigh-Dämpfung $\mathbf{C} = a_0\cdot\mathbf{M} + a_1\cdot\mathbf{K}$ umgerechnet (in der App
heißen die Beiwerte $\alpha$ und $\beta$):

$$
\xi_j = \frac{a_0}{2\cdot\omega_j} + \frac{a_1\cdot\omega_j}{2} .
$$

**Anfangswerte.** Beim **Ausschwingen** wird ein Lastfall statisch gerechnet, $\mathbf{u}_0 = \mathbf{K}^{-1}
\mathbf{P}$, und bei $t = 0$ weggenommen (wahlweise auf eine vorgegebene Verschiebung eines Knotens skaliert; ohne
Lastfall mit einer Einheitskraft am Knoten). Die modalen Anfangswerte sind

$$
q_j(0) = \frac{\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{u}_0}{m_j}, \qquad \dot q_j(0) = 0 .
$$

Weil $n$ Eigenformen $\mathbf{u}_0$ nur annähern, zeigt die Ausgabe, wie gut $\sum\boldsymbol{\phi}_j\cdot q_j(0)$ die
statische Verschiebung am Kontrollknoten trifft.

## Lösung nach Nigam-Jennings

Die Anregung liegt nur zu den Zeitpunkten $t_i = i\cdot\Delta t$ vor. Zwischen zwei Zeitpunkten wird $p_j(t)$ linear
angenommen. Für eine lineare rechte Seite lässt sich der Einmassenschwinger **exakt** lösen (Nigam und Jennings
[8], Koeffizienten auch bei Chopra [10]). Das ergibt eine Rekursion, die von $(q_i, \dot q_i)$ zu $(q_{i+1}, \dot q_{i+1})$ führt (Index $j$ der
Eigenform weggelassen):

$$
\begin{aligned}
q_{i+1} &= A\cdot q_i + B\cdot\dot q_i + C\cdot p_i + D\cdot p_{i+1}, \\
\dot q_{i+1} &= A'\cdot q_i + B'\cdot\dot q_i + C'\cdot p_i + D'\cdot p_{i+1} .
\end{aligned}
$$

Mit den Abkürzungen $\omega_D = \omega\cdot\sqrt{1-\xi^2}$ (gedämpfte Kreisfrequenz), $e = \exp(-\xi\cdot\omega\cdot\Delta t)$,
$\bar s = \sin(\omega_D\cdot\Delta t)$, $\bar c = \cos(\omega_D\cdot\Delta t)$ und $\bar\xi = \xi/\sqrt{1-\xi^2}$ sind die
Koeffizienten

$$
\begin{aligned}
A &= e\cdot(\bar\xi\cdot\bar s + \bar c), \qquad B = \frac{e\cdot\bar s}{\omega_D}, \\
C &= \frac{1}{\omega^2}\cdot\left[\frac{2\cdot\xi}{\omega\cdot\Delta t}
 + e\cdot\left(\left(\frac{1-2\cdot\xi^2}{\omega_D\cdot\Delta t} - \bar\xi\right)\cdot\bar s
 - \left(1 + \frac{2\cdot\xi}{\omega\cdot\Delta t}\right)\cdot\bar c\right)\right], \\
D &= \frac{1}{\omega^2}\cdot\left[1 - \frac{2\cdot\xi}{\omega\cdot\Delta t}
 + e\cdot\left(\frac{2\cdot\xi^2-1}{\omega_D\cdot\Delta t}\cdot\bar s + \frac{2\cdot\xi}{\omega\cdot\Delta t}\cdot\bar c\right)\right], \\
A' &= -\frac{e\cdot\omega\cdot\bar s}{\sqrt{1-\xi^2}}, \qquad B' = e\cdot(\bar c - \bar\xi\cdot\bar s), \\
C' &= \frac{1}{\omega^2}\cdot\left[-\frac{1}{\Delta t}
 + e\cdot\left(\left(\frac{\omega}{\sqrt{1-\xi^2}} + \frac{\bar\xi}{\Delta t}\right)\cdot\bar s + \frac{\bar c}{\Delta t}\right)\right], \qquad
D' = \frac{1 - e\cdot(\bar\xi\cdot\bar s + \bar c)}{\omega^2\cdot\Delta t} .
\end{aligned}
$$

Die Koeffizienten werden je Eigenform und Zeitschritt einmal berechnet (`nj_koeffizienten` in `zeitverlauf.ts`),
danach kostet jeder Schritt nur acht Multiplikationen. Das Verfahren ist für jedes $\Delta t$ stabil und für
stückweise lineare Anregung exakt. $\Delta t$ muss trotzdem so klein sein, dass die Aufzeichnung und die höchste
benutzte Eigenform aufgelöst werden. Das Skript `nigam_jennings.py` prüft die Koeffizienten gegen die geschlossene
Lösung.

## Ergebnisse

Gespeichert werden nur die modalen Verläufe $q_j(t)$. Stabendgrößen und Lagerkräfte werden je Eigenform einmal für
$q_j = 1$ aus $\mathbf{K}\,\boldsymbol{\phi}_j$ berechnet und dann überlagert, z. B.

$$
M(t) = M_{stat} + \sum_{j} M_j\cdot q_j(t) .
$$

$M_{stat}$ ist ein wählbarer statischer **Ausgangszustand** (Lastfall oder Kombination, z. B. Eigengewicht), der in
allen Werten zum dynamischen Anteil addiert wird. Der Anteil aus $\mathbf{K}\,\boldsymbol{\phi}_j$ wird nur an den
Stabenden berechnet und verläuft dazwischen linear.

**Trägheitskräfte der Stabmasse.** Hat ein Stab eine eigene, verteilte Masse, ist $\mathbf{K}_e\,\mathbf{u}_e$ allein an den
Knoten nicht im Gleichgewicht. An einem gelenkigen Lager bliebe ein Moment stehen, und die Momentenlinie hätte
Sprünge zwischen den Elementen. Zu den Stabendgrößen gehören deshalb auch die Trägheitskräfte des Elements (Abschnitt 13.9):

$$
\mathbf{S}(t) = \mathbf{K}_e\,\mathbf{u}_e(t) + \mathbf{F}_{starr}(t) + \mathbf{M}_e\,\ddot{\mathbf{u}}_{e,ges}(t) .
$$

$\mathbf{F}_{starr}$ gibt es nur bei einer Kraftanregung mit Elementlasten, siehe unten.

$\ddot{\mathbf{u}}_{ges}$ ist die Beschleunigung aus dem Gleichgewicht des ganzen Systems. Darin sind die Bodenbeschleunigung
$\mathbf{r}\,a_g$ und die Dämpfungskräfte enthalten, die d2beam dabei wie Trägheitskräfte auf die Stabmasse verteilt:

$$
\mathbf{M}\,\ddot{\mathbf{u}}_{ges} = \mathbf{P}\,f(t) - \mathbf{K}\,\mathbf{u} - \mathbf{M}_{fs}\,\mathbf{1}\,a_g ,
$$

bei nichtlinearen Federn und beim Stoß dazu deren Kräfte. Für eine freie, ungedämpfte Eigenschwingung ist
$\ddot{\mathbf{u}} = -\omega_j^2\,\boldsymbol{\phi}_j\,q_j$. Die Momentenlinie ist im Element gekrümmt (Abschnitt 13.9). Auch die Lagerkräfte
enthalten die Trägheitskräfte. Knotenmassen wirken dagegen direkt am Knoten, eine Knotenmasse mit Drehträgheit $\theta_y$ erzeugt dort
weiterhin einen Sprung im Moment.

Beispiel (App-Test t88h): Einfeldträger mit $L = 10$ m und $EI = 48\,000$ kNm², zwei Elemente, schwingt in der ersten Eigenform mit
10 mm in Feldmitte. Exakt ist dort $M = EI\,(\pi/L)^2\,w = 47{,}37$ kNm, d2beam liefert 47,09 kNm und am Lager null. Aus
$\mathbf{K}_e\,\mathbf{u}_e$ allein kämen 54,54 kNm und am gelenkigen Lager 5,37 kNm. Für höhere Eigenformen und Stöße teilst du die
Stäbe feiner (Kapitel 8).

**Kraftanregung mit Elementlasten.** Wirkt der Lastfall $\mathbf{P}$ auch auf die Stäbe (Strecken- und Einzellasten,
Temperatur), reicht $\mathbf{K}\,\mathbf{u}$ allein nicht. Wie in der Statik kommen die Volleinspanngrößen
der Elementlasten dazu, hier mal der Zeitfunktion, bei Stäben mit eigener Masse außerdem die Trägheitskräfte:

$$
\mathbf{S}(t) = \mathbf{K}_e\,\mathbf{u}_e(t) + \mathbf{F}_{starr}(t) + \mathbf{M}_e\,\ddot{\mathbf{u}}_{e,ges}(t) , \qquad
\mathbf{F}_{starr}(t) = \mathbf{P}_e\,f(t) .
$$

Im Stab addiert d2beam den Verlauf bei festgehaltenen Knoten, ebenfalls mal $f(t)$, zum Beispiel die Parabel des Moments
unter einer Gleichstreckenlast. Lasten, die in Richtung eines starren Lagers wirken, gehen mit $f(t)$ direkt in die
Lagerkraft.

**Statische Korrektur.** Wenige Eigenformen geben die Last meist nicht vollständig wieder. Die fehlende
Verschiebung wird statisch ergänzt, sie folgt der Last ohne Trägheit:

$$
\mathbf{u}(t) = \sum_{j} \boldsymbol{\phi}_j\cdot q_j(t) + \mathbf{u}_{rest}\cdot f(t), \qquad
\mathbf{u}_{rest} = \mathbf{K}^{-1}\,\mathbf{P}
 - \sum_{j} \boldsymbol{\phi}_j\cdot\frac{\boldsymbol{\phi}_j^T\mathbf{P}}{\boldsymbol{\phi}_j^T\mathbf{K}\,\boldsymbol{\phi}_j} .
$$

Für Freiheitsgrade ohne Masse, z. B. Knotenverdrehungen bei reinen Knotenmassen, ist das exakt. Ohne die Korrektur
blieben dort die Volleinspannmomente unausgeglichen stehen, das Moment am freien Ende eines Kragarms wäre nicht null.
Gerät eine nicht gerechnete Eigenform selbst in Schwingung, erfasst die Korrektur das nicht; dann
rechnest du mehr Eigenformen. Bei der Zeitintegration am vollen
System (Kapitel 22) entfällt sie, weil dort alle Freiheitsgrade mitgerechnet werden.

Beispiel (App-Test t71a): Kragarm mit $L = 4$ m, $EI = 48\,000$ kNm² und 10 t am Kopf unter der plötzlich
aufgebrachten Streckenlast $q = 5$ kN/m, ungedämpft. Am Kopf wirkt $3\cdot q\cdot L/8 = 7{,}5$ kN, dynamisch verdoppelt
auf 15 kN. Dazu kommen am Fuß die Größen des Stabes mit gehaltenem Kopf, $5\cdot q\cdot L/8 = 12{,}5$ kN und
$q\cdot L^2/8 = 10$ kNm. Die größte Lagerkraft ist $15 + 12{,}5 = 27{,}5$ kN, das größte Einspannmoment dem Betrag nach
$15\cdot 4 + 10 = 70$ kNm.

Für jeden Zeitschritt werden die Werte gebildet und ihre Größt- und Kleinstwerte mit Zeitpunkt festgehalten. Die
**Hüllkurven** von N, V und M sind auch bei Stäben ohne eigene Masse zwischen den Knoten nicht linear, obwohl es jeder einzelne Zustand ist: Die
Endwerte sind nicht gleichzeitig extrem. Im App-Test t28f ist z. B. an einer Stelle max $M = 1194{,}29$ kNm, die
lineare Interpolation der Extremwerte an den Stabenden ergäbe $1192{,}04$ kNm.

Die „Stabteilungen Ausgabe“ (Register Pro) gelten für den ganzen Stab; bei vielen Elementen je Stab bliebe je Element nur ein
Intervall. Weil die Trägheitskräfte die Zustandslinien krümmen, wertet d2beam im Zeitverlauf jedes Element an mindestens vier
Intervallen aus. Die zusätzlichen Stellen gehen in die Grafik und in die dort angeschriebenen Größtwerte ein. In den ausführlichen
Tabellen der Hüllkurven stehen sie nicht: Liegt ein Größtwert dazwischen, erhöhst du die Stabteilungen, wenn du ihn auch in der Tabelle
brauchst.

**Ausgabe.** Ausdruck und PDF enthalten nur die Extremwerte, die Schnittgrößen je Stab mit Stelle und Zeitpunkt. Für den
Kontrollknoten und die Summen der Lagerkräfte kommen die 10 größten **lokalen Extrema** dazu, also die mit dem größten Abstand
zum Ausgangszustand. Schwankungen unter 2 % des Bereichs zwischen Größt- und Kleinstwert zählen nicht. Den ganzen Verlauf
speicherst du im Tab Ausdruck als CSV oder JSON. Die Tabellen über die Zeit und die Hüllkurven an jeder Stelle bekommst du mit
„ausführliche Tabellen“ im Dialog Zeitverlauf.

**Energien.** Die Tabelle „Energiebilanz“ zeigt, wie viel Energie in der Bewegung und in der Verformung steckt, wie viel die
Dämpfung verbraucht hat und wie viel die Anregung zugeführt hat. Die Formeln für die Eigenformen stehen in Abschnitt 22.9.

Liegt die Bodenverschiebung $u_g(t)$ als Spalte der Aufzeichnung vor, zeigt d2beam auch die absolute Bewegung
$\mathbf{u} + \mathbf{r}\cdot u_g$. Die Beschleunigung wird dafür nicht zweimal integriert.

## Nichtlinear: Fast Nonlinear Analysis

Mit nichtlinearen Federn (Federgelenke und Knotenfedern, Kapitel 15) und Materialeigenschaften „nichtlinear“
rechnet d2beam den Zeitverlauf als **Fast Nonlinear Analysis** (FNA) nach Wilson [9]. Die Idee: Das Tragwerk ist
linear bis auf wenige Federn. Jede nichtlineare Feder $j$ mit der Verformung $s_j = \mathbf{b}_j^T\mathbf{u}$ und der
Kraft $F_j(s_j)$ wird in einen linearen Teil mit der Anfangssteifigkeit $c_j$ und einen Rest zerlegt:

$$
F_j(s_j)\cdot\mathbf{b}_j = c_j\cdot s_j\cdot\mathbf{b}_j + r_j\cdot\mathbf{b}_j, \qquad r_j = F_j(s_j) - c_j\cdot s_j .
$$

Der lineare Teil steckt in der Steifigkeitsmatrix $\mathbf{K}_L$ (dieselbe wie im linearen Zeitverlauf), der Rest
$r_j$ wird als **Pseudokraft** auf die rechte Seite gebracht:

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{C}\,\dot{\mathbf{u}} + \mathbf{K}_L\,\mathbf{u}
= \mathbf{P}\cdot f(t) - \mathbf{M}\,\mathbf{r}_x\cdot a_{gx}(t) - \mathbf{M}\,\mathbf{r}_z\cdot a_{gz}(t)
- \sum_j \mathbf{b}_j\cdot r_j(t) .
$$

Bleiben alle Federn elastisch, ist $r_j = 0$ und das Ergebnis gleich dem linearen.

**Ansatzvektoren.** Die Eigenformen allein können die örtliche Verformung an einer fließenden Feder schlecht
darstellen. Deshalb kommt je nichtlinearer Feder der Vektor $\mathbf{K}_L^{-1}\mathbf{b}_j$ hinzu (die statische
Antwort auf ein Kräftepaar in der Feder). Alle Ansatzvektoren werden so umgerechnet (Gram-Schmidt und eine kleine
Eigenwertrechnung, Rayleigh-Ritz), dass sie bezüglich $\mathbf{K}_L$ und $\mathbf{M}$ orthogonal sind. Damit
zerfällt das System wieder in Einmassenschwinger, die nur noch über die Pseudokräfte gekoppelt sind. Vektoren fast
ohne Masse werden quasistatisch behandelt.

**Zeitschritt.** Mit Nigam-Jennings je Ansatzvektor $n$ ist die Koordinate am Ende des Schritts

$$
q_{n,i+1} = \hat a_n - d_n\cdot\sum_j G_{nj}\cdot r_j(s_{i+1}), \qquad G_{nj} = \mathbf{y}_n^T\,\mathbf{b}_j .
$$

$\hat a_n$ enthält alles Bekannte (Werte am Schrittanfang und die äußere Anregung am Schrittende), $d_n$ ist der
Koeffizient $D$ geteilt durch die generalisierte Masse, $\mathbf{y}_n$ der Ansatzvektor. Die Federverformungen am
Schrittende sind $s_{i+1} = s_0 + \mathbf{G}^T\mathbf{q}_{i+1}$. Setzt man das ein, bleibt ein kleines nichtlineares
Gleichungssystem nur in den Federverformungen,

$$
\mathbf{s} - \hat{\mathbf{s}} + \mathbf{H}\,\mathbf{r}(\mathbf{s}) = \mathbf{0}, \qquad
\mathbf{H} = \mathbf{G}^T\,\mathrm{diag}(d_n)\,\mathbf{G} ,
$$

das mit Newton gelöst wird (Jacobimatrix $\mathbf{I} + \mathbf{H}\,\mathrm{diag}(c_{T,j} - c_j)$, mit
Liniensuche). Seine Größe ist die Anzahl der nichtlinearen Federn, deshalb ist FNA schnell. Konvergiert ein Schritt
nicht, wird er halbiert, höchstens bis $\Delta t/64$. Nach jedem Schritt werden die Federzustände bestätigt
(Hysterese, Versagen, Ausfall). Bei M-N-Interaktion wird die Normalkraft an der Feder aus demselben Ansatz
mitgeführt:

$$
N(t) = N_0 + \mathbf{a}^T\big(\mathbf{Y}\,\mathbf{q}(t) + \mathbf{u}_{rest}\,f(t)\big) + \sum_k d_k\,r_k(t) + N_f\,f(t) .
$$

$N_0$ kommt aus dem Ausgangszustand, $\mathbf{a}$ enthält die Normalkraft am Gelenk für Einheitsverschiebungen, $d_k$ den Anteil der
Pseudokräfte im selben Stab. $N_f$ ist die Volleinspannkraft der Elementlasten der Kraftanregung, $\mathbf{u}_{rest}$ die statische
Korrektur (Abschnitt 16.4). Ohne sie würde eine Längslast fehlen, wenn du nur Biegeeigenformen rechnest. Die
Trägheitskräfte der Stabmasse (Abschnitt 16.4) sind in diesem $N$ nicht enthalten; mit mehreren Elementen je Stab wird dieser Anteil klein.

Beispiel (App-Test t98a): Kragarm mit 75 kN/m Druck in Stablängsrichtung auf $L = 4$ m, plötzlich aufgebracht, nur die Biegeeigenform. Am Fuß ist
$N = -75\cdot 4 = -300$ kN, je zur Hälfte aus $N_f$ und aus $\mathbf{u}_{rest}$. Mit $M_y = 40$ kNm und $N_{pl} = 600$ kN fließt das Gelenk bei
$40\cdot(1 - 0{,}5^2) = 30$ kNm.

**Ausgangszustand.** Ist eine Kombination als Ausgangszustand gewählt, wird sie zuerst nichtlinear statisch
gerechnet (Kapitel 15). Die Federn starten mit ihrer Verformung $s_0$ und ihrem Zustand aus der Statik, die
Pseudokräfte beziehen sich auf den Unterschied dazu.

**Dissipierte Energie.** Für jede Feder gibt d2beam die in Hysterese verbrauchte Arbeit an, die gesamte Arbeit
abzüglich der am Ende elastisch gespeicherten:

$$
E_{hyst} = \int F\,ds - \frac{F_{Ende}^2 - F_0^2}{2\cdot c} .
$$

Die Tabelle „Energiebilanz“ stellt sie den anderen Energien gegenüber (Abschnitt 22.9). Fehlt dort mehr als 1 %, prüfst du das
Ergebnis mit einem kleineren Zeitschritt.

**P-Δ im Zeitverlauf.** Mit der Auswahl „Normalkraft (K − K_G)“ (Abschnitt 13.8) steckt
$\mathbf{K}_G$ fest in $\mathbf{K}_L$, im linearen Zeitverlauf ebenso wie bei FNA. Die Normalkraft ist die des
Ausgangszustands und bleibt während der Schwingung gleich; Änderungen von $N$ gehen nicht in $\mathbf{K}_G$ ein.
Ohne Ausgangszustand im Zeitverlauf wirkt die Normalkraft des gewählten Zustands nur über $\mathbf{K}_G$, der
Zustand selbst wird nicht überlagert. Das Fußmoment einer Stütze enthält dann den Anteil $P\cdot u$. Fließt eine
elastisch-plastische Fußfeder, ist die Tangente $-P/L$, also negativ, und die Stütze driftet zur Seite.

**Beispiel** (App-Test t61e, Sollwerte aus `t61_nachrechnung.py`). Kragstütze wie in Abschnitt 13.8 mit
Federgelenk am Fuß ($c = 10^5$ kNm/rad, elastisch-plastisch $M_y = \pm 40$ kNm), $P = 200$ kN mit P-Δ,
Bodenbeschleunigung Halbsinus 3 m/s² mit $t_d = 0{,}2$ s, $\xi = 5$ %. Die größte Kopfverschiebung ist
$-54{,}5$ mm statt $-47{,}8$ mm ohne Normalkraft. Bei $P = 500$ kN kommt die Stütze nicht mehr zurück und kippt um.

**Grenzen.** Theorie II. Ordnung gibt es im modalen Zeitverlauf nur so linearisiert. Starre Lager mit Ausfall bleiben hier
starr, weil die sehr steifen Zusatzvektoren das System schlecht konditionieren würden; nimm dort eine Knotenfeder
mit realistischer Steifigkeit. Die Zeitintegration kann beides: Normalkraft mitführen und Lager abheben lassen
(Abschnitt 22.12).

## Künstliches Beben aus dem Antwortspektrum

Für einen Zeitverlauf brauchst du eine Bodenbeschleunigung, die zum Standort passt. Die Normen geben aber keine
Verläufe an, sondern Antwortspektren (Kapitel 21). Mit der Auswahl „künstliches Beben aus Antwortspektrum“ im Dialog
Zeitverlauf erzeugt d2beam einen Verlauf, dessen Spektrum dem Spektrum der Norm nahe kommt. Das Verfahren folgt dem
Vorbild des Programms SIMQKE [30].

**Zielspektrum.** Ziel ist das elastische Antwortspektrum $S_e(T)$ mit 5 % Dämpfung (DIN EN 1998-1, 3.2.3.1.2). Es gibt
zu jeder Periode $T$ die größte Beschleunigung eines Einmassenschwingers an. Der Verhaltensbeiwert $q$ kommt darin nicht
vor. Rechnest du linear, sind die Schnittgrößen des Zeitverlaufs deshalb elastisch, also wie mit $q = 1$. Vergleiche sie
nicht mit den Ergebnissen eines Bemessungsspektrums, das schon durch $q$ geteilt ist. Rechnest du nichtlinear, verzehren
die Federn die Energie selbst.

**Ansatz.** Das Beben ist eine Summe von $n = 100$ Sinusschwingungen mal einer Hüllkurve $I(t)$:

$$
a(t) = I(t)\cdot\sum_{k=1}^{n} A_k\cdot\sin(\omega_k\,t + \varphi_k) , \qquad \omega_k = \frac{2\pi}{T_k} .
$$

- Die **Perioden** $T_k$ sind auf der logarithmischen Achse gleichmäßig verteilt, voreingestellt von 0,03 s bis 4 s.
- Die **Phasen** $\varphi_k$ sind zufällig zwischen 0 und $2\pi$. Die **Startzahl** legt die Folge der Zufallszahlen
  fest: Gleiche Startzahl und gleiche Eingaben ergeben dasselbe Beben, eine andere Startzahl ein anderes.
- Die **Hüllkurve** steigt mit $(t/t_1)^2$ bis zur Zeit $t_1$ an, bleibt während der Starkbebenphase $T_s$ bei 1 und
  klingt bis zum Ende $t_d$ auf 5 % ab:

$$
I(t) = \left\{
\begin{array}{ll}
(t/t_1)^2 & t < t_1 \\
1 & t_1 \le t \le t_1 + T_s \\
\exp\left(-3\cdot\dfrac{t - t_1 - T_s}{t_d - t_1 - T_s}\right) & t > t_1 + T_s
\end{array}
\right.
$$

Voreingestellt sind $t_1 = 2$ s, $T_s = 10$ s und $t_d = 20$ s. Ohne genauere Angaben zum Standort verlangt
DIN EN 1998-1 eine Starkbebenphase von mindestens 10 s. Der Zeitschritt des Bebens ist $\Delta t_B = 0{,}01$ s.

**Startwerte der Amplituden.** Sie folgen näherungsweise aus der spektralen Leistungsdichte $G$, das ist die Verteilung der
Schwingungsenergie auf die Kreisfrequenzen. Mit $\xi = 0{,}05$ und dem Spitzenfaktor $r = 3$ (größter Wert durch
Effektivwert) ist

$$
G(\omega_k) \approx \frac{2\,\xi}{\pi\,\omega_k}\cdot\frac{S_e(T_k)^2}{r^2} , \qquad
A_k = \sqrt{2\cdot G(\omega_k)\cdot\Delta\omega_k} , \qquad
\Delta\omega_k = \omega_k\cdot\frac{\ln(T_{max}/T_{min})}{n - 1} .
$$

Der genaue Wert von $r$ ist unwichtig, die Iteration gleicht ihn aus.

**Iteration.** Zu jedem $T_k$ rechnet d2beam den Einmassenschwinger mit 5 % Dämpfung nach Nigam-Jennings
(Abschnitt 16.3) durch und bestimmt daraus das Spektrum des Bebens. Danach passt es die Amplituden an:

$$
S_{vorh}(T_k) = \omega_k^2\cdot\max|u_k(t)| , \qquad
A_k \leftarrow A_k\cdot\frac{S_e(T_k)}{S_{vorh}(T_k)} .
$$

$u_k$ ist die Verschiebung des Schwingers relativ zum Boden. Bei kurzen Perioden wird der Zeitschritt so geteilt, dass
mindestens 20 Schritte auf eine Periode kommen. Nach dem Startwert folgen 10 Durchläufe. Die Iteration konvergiert
nicht streng, denn jede Schwingung wirkt auch auf die Nachbarperioden. Deshalb nimmt d2beam den Durchlauf mit der
kleinsten mittleren Abweichung und nicht den letzten.

**Grundlinie.** Ohne Korrektur hätte der Boden am Ende noch eine Geschwindigkeit, und seine Verschiebung liefe weg.
Darum wird in jedem Durchlauf ein kleiner Anteil abgezogen:

$$
a(t) \leftarrow a(t) - I(t)\cdot\left(c_0 + c_1\cdot\frac{t}{t_d}\right) .
$$

$c_0$ und $c_1$ folgen aus den zwei Bedingungen, dass Geschwindigkeit und Verschiebung des Bodens bei $t = t_d$ null sind.

**Regeln der Norm.** DIN EN 1998-1, 3.2.3.1.2(4) verlangt für künstliche Beben:

a) mindestens drei Zeitverläufe,
b) im Mittel der Verläufe einen Spektralwert bei $T = 0$ von mindestens $a_g\cdot S$. Der Spektralwert bei $T = 0$ ist die
   größte Bodenbeschleunigung,
c) zwischen $0{,}2\,T_1$ und $2\,T_1$ ein mittleres Spektrum, das nirgends unter 90 % des Zielspektrums liegt. $T_1$ ist die
   Grundperiode des Tragwerks in der Richtung des Bebens.

d2beam prüft b) und c) für das **einzelne** Beben. Das ist strenger als die Norm, die den Mittelwert betrachtet. Gibst du
$T_1$ nicht an, wird der ganze Periodenbereich geprüft, in $z$-Richtung immer. Ist „anheben“ eingeschaltet, multipliziert
d2beam das ganze Beben mit einem Faktor $\ge 1$, sodass beide Regeln erfüllt sind. Dialog und Ausdruck zeigen den Faktor.

Regel a) erfüllst du selbst: Rechne mit mindestens drei Startzahlen.

**Was die Norm für einen Nachweis verlangt (zur Information).** d2beam ist ein Lehrprogramm und rechnet immer nur ein Beben. Wer
mit Zeitverläufen einen Nachweis führen will, muss nach DIN EN 1998-1 [19] und dem Nationalen Anhang [20] mehr beachten:

| Thema | Anforderung | Stelle |
|--------------------|----------------------------------------------------------------------|---------------|
| Zulässigkeit | In Deutschland ist die nichtlineare Zeitverlaufsberechnung nur in Ausnahmefällen vorgesehen, bei ausreichender Erfahrung und mit abgesicherten Eingangsparametern | NA, NDP zu 4.3.3.1(4) |
| Anzahl | mindestens drei Zeitverläufe | 3.2.3.1.2(4) |
| Spektrum | Regeln b) und c) von oben, für den Mittelwert aller Verläufe | 3.2.3.1.2(4) |
| Dauer | passend zur Magnitude des Bebens; ohne Angaben zum Standort Starkbebenphase mindestens 10 s | 3.2.3.1.2(2), (3) |
| Echte Aufzeichnungen | müssen zu Herd und Boden des Standorts passen, werden auf $a_g\cdot S$ skaliert und erfüllen als Satz ebenfalls 3.2.3.1.2(4) | 3.2.3.1.3 |
| Räumliches Modell | drei gleichzeitige Verläufe, in den beiden waagerechten Richtungen nicht derselbe | 3.2.3.1.1(2) |
| Bauteile | mindestens bilineare Kennlinie, bei Stahlbeton mit der Steifigkeit des gerissenen Querschnitts, in der Regel mit Mittelwerten der Baustoffe | 4.3.3.4.1(2), (4) |
| Hysterese | Entlastung und Wiederbelastung so, dass die verzehrte Energie wirklichkeitsnah ist | 4.3.3.4.3(2) |
| Ständige Lasten | wirken gleichzeitig; die Normalkraft daraus geht in die Kennlinien ein | 4.3.3.4.1(5), (6) |
| Vorzeichen | Beben in positiver und in negativer Richtung | 4.3.3.4.1(7) |
| Auswertung | ab sieben nichtlinearen Berechnungen der Mittelwert der Antwortgrößen, sonst der ungünstigste Wert | 4.3.3.4.3(3) |

So kannst du das in d2beam nachvollziehen: Erzeuge nacheinander Beben mit drei Startzahlen, rechne jedes und schreibe die
Größtwerte auf, zum Beispiel die Kopfverschiebung und das Einspannmoment. Maßgebend ist der ungünstigste der drei Werte. An den
Unterschieden siehst du, wie stark das Ergebnis vom Zufall abhängt. Mit dem
Häkchen „Richtung umkehren“ rechnest du dasselbe Beben in der Gegenrichtung. Die ständigen Lasten wählst du als Ausgangszustand (Abschnitt 16.4), die Kennlinien und die Hysterese
der Federn beschreibt Kapitel 15.

**Zwei Richtungen.** Mit $x$ und $z$ bekommt jede Richtung ihr eigenes Zielspektrum und eigene Phasen. Für $z$ gilt das
vertikale Spektrum der Norm.

**Richtung umkehren.** Das Häkchen ersetzt $a(t)$ durch $-a(t)$, bei $x$ und $z$ in beiden Richtungen. Das Antwortspektrum
bleibt gleich, weil darin nur der Betrag der größten Antwort steht. Bei einem linearen Tragwerk wechseln alle Antworten des
Bebens das Vorzeichen: Aus dem größten Wert wird der kleinste. Ohne ständige Lasten bringt das nichts Neues. Kommen ständige Lasten dazu,
sind die Summen verschieden, zum Beispiel $M = M_G + M_E$ und $M = M_G - M_E$. Bei nichtlinearen Federn kann ein
unsymmetrisches oder einseitig belastetes Tragwerk in einer Richtung deutlich stärker fließen als in der anderen. Rechne dann
beide Richtungen.

**Beispiel** (App-Test t96a, nachgerechnet mit `t96_nachrechnung.py`). Einmassenschwinger mit $\omega_1 = 15$ 1/s,
also $T_1 = 0{,}419$ s, und $\xi = 5$ %, Spektrum nach DIN 4149, Zone 3, Untergrund C-S. Das erzeugte Beben hat bei $T_1$ den Spektralwert
$S_{vorh} = 1{,}4718$ m/s². Die größte Verschiebung der Masse muss dann

$$
\max|u| = \frac{S_{vorh}}{\omega_1^2} = S_{vorh}\cdot\left(\frac{T_1}{2\pi}\right)^2 = 6{,}54\ \text{mm}
$$

sein. d2beam liefert 6,541 mm, mit dem modalen Zeitverlauf ebenso wie mit der Zeitintegration.

**Grenzen.** Ein künstliches Beben enthält alle Perioden gleichzeitig in voller Stärke. Es hat mehr starke Zyklen und
mehr Energie als ein echtes Beben. Bei Federn mit Hysterese oder Ausfall kann das Ergebnis deshalb zu ungünstig sein.
Verschiedene Startzahlen liefern verschiedene Ergebnisse, bei nichtlinearen Systemen können sie weit auseinanderliegen.
Wähle den Zeitschritt der Berechnung höchstens so groß wie $\Delta t_B = 0{,}01$ s, sonst gehen Spitzen verloren.

# Bauzustände

## Grundgedanke

Ein Tragwerk entsteht nicht auf einmal. Stäbe werden nacheinander eingebaut, Hilfsstützen wieder entfernt, Gelenke
später biegesteif geschlossen. Jeder Bauteil sieht dabei nur die Lasten, die nach seinem Einbau aufgebracht werden.
Das Ergebnis am Ende kann sich deutlich von einer Rechnung am fertigen System in einem Zug unterscheiden.

In d2beam beschreibt der **Bauablauf** (Tab Kombinationen, sichtbar mit „Bauzustände berücksichtigen“ im Tab Haupt)
die Bauphasen $B_1, B_2, \ldots, B_n$. Jede Phase setzt die vorige fort, $B_1$ beginnt unbelastet. Je Phase gibst du
an

- die Lastfälle, die in dieser Phase **dazukommen**, mit Faktoren (Faktor $-1$ nimmt einen Lastfall wieder weg, z. B.
  Schalungslast beim Ausschalen),
- die **Systemänderung**: Stäbe einbauen oder ausbauen, Lager setzen oder entfernen, Gelenke schließen oder öffnen,
- eine **Dauer** für Kriechen und Schwinden (Kapitel 18).

Gerechnet wird mit demselben Newton-Verfahren wie in Kapitel 14 und 15, über die **inneren Kräfte** der in dieser
Phase aktiven Elemente:

$$
\mathbf{K}_T\,\Delta\mathbf{u} = \mathbf{R} - \mathbf{R}_{int}, \qquad
\mathbf{R}_{int} = \sum_{\text{aktive Elemente}} \mathbf{F}_{el} .
$$

$\mathbf{R}$ enthält alle bis jetzt aufgebrachten Lasten. Weil das Gleichgewicht über $\mathbf{R}_{int}$ gebildet wird
und nicht über $\mathbf{K}\,\mathbf{u}$ des ganzen Systems, kann sich das System von Phase zu Phase ändern. So rechnen
im Kern auch kommerzielle Programme wie SOFiSTiK und ETABS/SAP2000: jedes Element
sieht nur die Verschiebungen seit seinem Einbau, neue Elemente sind beim Einbau spannungslos.

## Stäbe einbauen und ausbauen

**Einbau.** Ein Stab, der in Phase $B_k$ eingebaut wird, merkt sich die Verschiebungen seiner Freiheitsgrade beim
Einbau, $\mathbf{u}_{akt}$. Seine Stabendkräfte entstehen nur aus der Verformung danach:

$$
\mathbf{F}_{el} = \mathbf{K}_e\,(\boldsymbol{\Delta} - \boldsymbol{\Delta}_{akt}) + \mathbf{P}_e .
$$

$\boldsymbol{\Delta}$ sind die Freiheitsgrade des Stabes (Knoten und Gelenke), $\mathbf{K}_e$ und $\mathbf{P}_e$ seine
Steifigkeitsmatrix und seine Elementlasten im Knotensystem (Abschnitt 5.5). Elementlasten gehören zum Stab: Sie
kommen mit ihm und gehen mit ihm. Federgelenke in einem neuen Stab beginnen im Nullzustand. Freiheitsgrade, an denen
noch kein aktiver Stab hängt, werden festgehalten.

**Ausbau.** Fällt ein Stab weg, fehlt sein $\mathbf{F}_{el}$ in $\mathbf{R}_{int}$. Das Residuum
$\mathbf{R} - \mathbf{R}_{int}$ ist dann nicht mehr null, und zwar genau um die Kräfte, die der Stab bisher auf die
Knoten ausgeübt hat. Die Newton-Iteration bringt sie als Last auf das Restsystem. Das ist das Ausbauen einer Sprieße
oder Hilfsstütze: Ihre Kraft geht auf das Tragwerk über. Eine eigene Rechnung dafür braucht es nicht.

## Bauphasen beim Schichtenstab

Die Gleichungen gelten für alle Stäbe, die Bauzustände können: Timoshenko-, Bernoulli- und Fachwerkstab. Beim Schichtenstab mit
nichtlinearem Material (Kapitel 20) kommt dreierlei dazu.

**Der Riss bleibt.** Ein Querschnitt, der in einer Bauphase reißt, ist in allen späteren Phasen und Kombinationen gerissen, auch wenn
das Moment wieder kleiner wird (Abschnitt „Rissgedächtnis“). Gehen mehrere Kombinationen von derselben Bauphase aus, beginnt jede
mit den Rissen vom Ende dieser Phase und weiß nichts von den anderen. Ein neu eingebauter Stab ist spannungslos und ungerissen.

**Die Kraft geht in Stufen über.** Beim Ausbau einer Stütze kann der Beton in einem Zug auf ganzer Länge reißen. d2beam merkt sich
deshalb das Residuum $\mathbf{r}_0 = \mathbf{R} - \mathbf{R}_{int}$ gleich nach der Systemänderung und hält davon den Anteil
$1 - \lambda$ noch fest:

$$
\mathbf{K}_T\,\Delta\mathbf{u} = \mathbf{R}(\lambda) - \mathbf{R}_{int} - (1 - \lambda)\,\mathbf{r}_0 .
$$

Mit den Laststufen der Phase wächst $\lambda$ von 0 auf 1. Am Ende steht die ganze Kraft auf dem Restsystem. Genauso geht es beim
Entfernen eines Lagers und beim Öffnen eines Gelenks.

**Beispiel (Test t127b2).** Ein Stahlbetonbalken 30/60 (C30/37, oben und unten je 4 Ø 20, $z = 5$ cm) mit $L = 6$ m und $q = 30$ kN/m steht in $B_1$ in der Mitte auf einer Hilfsstütze.
Sie trägt $1{,}25\cdot 30\cdot 3 = 112{,}5$ kN, das Moment über ihr ist $-30\cdot 3^2/8 = -33{,}75$ kNm, der Balken bleibt
ungerissen. In $B_2$ wird sie ausgebaut. Das Moment in der Mitte wächst um $112{,}5\cdot 6/4 = 168{,}75$ kNm auf
$30\cdot 6^2/8 = 135$ kNm, der Balken reißt. Durchbiegung ($8{,}16$ mm) und Lagerkräfte sind dieselben wie bei einer
Rechnung ohne Hilfsstütze in einem Zug. Das muss so sein, weil in $B_1$ nichts gerissen ist. Ist der Balken schon über der Hilfsstütze
gerissen, unterscheiden sich die Ergebnisse.

**Zuwachs der Bauphase.** Mit gerissenem Querschnitt lassen sich Spannungen nicht überlagern. Die Grafik „Zuwachs der Bauphase“ zeigt
beim Schichtenstab deshalb die Differenz der Zustände am Ende dieser und der vorigen Phase.

**Grenzen.** Ein Gedächtnis gibt es nur für Risse. Wird Stahl entlastet, der vorher geflossen ist, oder Beton, der vorher auf Druck
versagt hat, fehlt die bleibende Dehnung, und das Ergebnis ist dort nicht brauchbar. d2beam schreibt dann einen Hinweis mit den
betroffenen Stäben ins Protokoll. Kriechen und Schwinden gehen auch mit gerissenem Beton (Kapitel 20).

## Spannglieder in Bauphasen {#spannglieder-bauphasen}

Spannglieder im Verbund kannst du beim Timoshenko-Stab und beim Schichtenstab mit Bauphasen rechnen, linear, mit Rissen und mit Kriechen, Schwinden
und Relaxation (Kapitel 20). Gespannt wird in der Phase, in der du dem Lastfall mit der Vorspannung einen Faktor gibst. Am besten bekommt die
Vorspannung jeder Phase einen eigenen Lastfall.

**Sofortiger Verbund.** Das Spannglied gehört zum Querschnitt, sobald der Stab eingebaut ist. Spannst du es erst in einer späteren Phase, rechnet
d2beam es bis dahin als nicht gespannten Stahl im Verbund, der die Lasten der früheren Phasen mitträgt. Ein Hinweis im Protokoll sagt dir das. Bei
einem Fertigteil aus dem Spannbett spannst du deshalb in der Phase, in der der Stab eingebaut wird. Einen Verbund, der erst nach dem Spannen entsteht
(Hüllrohr später verpresst), gibt es noch nicht.

**Ohne Verbund.** Ein Spannglied ohne Verbund liegt im Hüllrohr und wirkt erst, wenn es gespannt ist. Bis dahin ist es ohne Kraft und ohne
Steifigkeit. Das geht nur in Schichtenstäben (Kapitel 20, Abschnitt „Spannglied ohne Verbund mit Bauphasen und Kriechen“).

Die Relaxation beginnt mit dem Spannen, das Kriechen mit dem Einbau des Stabes.

**Beispiel (Test t133d).** Zwei Einfeldträger mit je $L = 10$ m (30/60, C30/37, $A_p = 10$ cm² bei $\bar z_p = 50$ cm, $\sigma_{p0} = 1000$ N/mm²,
10 cm² Betonstahl unten) werden im Alter von 10 Tagen vorgespannt und mit $q = 20$ kN/m belastet. Nach 28 Tagen werden sie über der Mittelstütze
biegesteif verbunden, eine neue Last kommt nicht dazu. Im Augenblick des Verbindens ist das Stützmoment null. Danach will der Beton weiter
kriechen, an der Stütze können sich die beiden Enden aber nicht mehr gegeneinander verdrehen. Dadurch entsteht ein Zwangmoment. Nach 50 Jahren ist
die Auflagerkraft in der Mitte $213{,}19$ kN statt $q\cdot L = 200$ kN, das Stützmoment also

$$
M_B = -\frac{(213{,}19 - 200)\cdot 10}{2} = -65{,}95\ \text{kNm} .
$$

Eine unabhängige Rechnung mit dem Kraftgrößenverfahren in jedem Zeitschritt gibt $213{,}20$ kN. Der Timoshenko-Stab kommt auf $212{,}79$ kN, bei ihm
fehlt die Kopplung von Normalkraft und Biegung bei einem Spannglied mit Ausmitte.

**Faktor auf den Bauablauf.** Der Faktor $\gamma_G$ gilt für Lasten, nicht für die Vorspannung. Lastfälle der Kategorie P behalten deshalb im
Bauablauf den Faktor 1 ($\gamma_P = 1$). Steht die Vorspannung in einem Lastfall ohne diese Kategorie, wird sie mit vergrößert, und im Protokoll
steht ein Hinweis.

**Zuwachs der Bauphase.** Die Grafik „Spannglieder σ_p“ zeigt mit diesem Häkchen nur die Änderung $\Delta\sigma_p$ in der gewählten Phase, also
neue Lasten, Umlagerung und Verluste zusammen. Verluste liegen auf der Oberseite des Stabes.

## Lage beim Einbau

Ein neuer Stab wird zwischen den **verschobenen** Lagen seiner Knoten eingebaut, Sollkoordinate $\mathbf{X}$ plus
Verschiebung beim Einbau, und ist dort spannungslos. Länge und Richtung ergeben sich aus diesen Lagen. Das
Gleichgewicht wird aber (Theorie I. Ordnung) an den Sollknoten gebildet. Das Stabende hat deshalb gegenüber seinem
Knoten einen **Versatz** $\mathbf{e} = (e_x, e_z)$.

Der Versatz wird wie ein starres Ende behandelt (Abschnitt 5.3), nur in beliebiger Richtung. Dreht sich der Knoten
um $\Phi$ (entgegen dem Uhrzeigersinn), verschiebt sich das Stabende um $\Phi\,e_z$ in $x$ und um $-\Phi\cdot e_x$ in
$z$. In lokaler Richtung des Stabes (Winkel $\alpha$, $c = \cos\alpha$, $s = \sin\alpha$) wird daraus

$$
\begin{bmatrix} u \\ w \\ \varphi \end{bmatrix}_{Stabende} =
\begin{bmatrix} c & s & c\cdot e_z - s\cdot e_x \\ -s & c & -s\cdot e_z - c\cdot e_x \\ 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} U \\ W \\ \Phi \end{bmatrix}_{Knoten} .
$$

Mit $\mathbf{e} = \ell_a\cdot(c, s)$ ist das genau die Matrix $\mathbf{S}_a\mathbf{T}_a$ aus Abschnitt 5.3 (dritte Spalte
$0$ und $-\ell_a$). In d2beam enthält $\mathbf{e}$ beides, starres Ende und Versatz; das Programm stellt die
Transformation in `transformation_aufstellen` damit neu auf. Der Versatz ist abschaltbar (dann wird der Stab
zwischen den Sollknoten eingebaut, nur spannungslos), z. B. zum Vergleich mit Programmen, die ihn nicht kennen.

**Theorie II. Ordnung: kein Versatz.** Hier steht das Gleichgewicht schon an den verschobenen Knoten, denn die Stäbe, die vorher da waren,
rechnen $N\cdot\Delta w$ mit ihrer ganzen Verschiebung. Der neue Stab beginnt am verschobenen Knoten, sein Hebelarm gegenüber
diesem Knoten ist null. Länge und Richtung kommen weiter aus der Lage beim Einbau. Ein Versatz zählte die Kraft des neuen Stabes mal
der Verschiebung beim Einbau doppelt.

**Neue Knoten.** Altknoten, die schon an einem aktiven Stab hängen, haben ihre Verschiebung aus der Rechnung. Für
Knoten, die erst mit dem Stab dazukommen, legt der **Einbau-Modus** der Phase fest, wo sie liegen:

| Modus | neue Knoten | Anwendung |
|:---|:---|:---|
| Soll | Sollkoordinaten ($u = w = 0$) | Ortbeton bei kleinen Verschiebungen |
| Lage folgt, Höhe Soll (Standard) | $u$ wie der Bezugsknoten, $w = 0$ | Ortbeton im Hochbau: Höhe neu eingemessen |
| folgt | $u$ und $w$ wie der Bezugsknoten | Fertigteile, Stahlbau mit fester Länge |

Bezugsknoten ist der Altknoten am selben Eingabestab. Liegen neue Knoten in einer Kette neuer Stäbe zwischen zwei
Altknoten, wird ihre Verschiebung entlang der Kette linear interpoliert. Ausgegeben wird immer die Verschiebung
gegenüber der Sollgeometrie.

**Beispiel** (App-Test t30a). Eine eingespannte Stütze, Höhe 4 m, wird am Kopf durch $H = 100$ kN belastet und
verschiebt sich dort um 44,4 mm. Danach wird ein Kragriegel von 6 m angeschlossen und an seiner Spitze mit
$V = 50$ kN belastet. Mit „Soll“ liegt die Spitze bei $x = 6$ m, das Einspannmoment ist $400 + 50 \cdot 6 = 700$ kNm.
Mit „Lage folgt“ ist die Spitze um 44,4 mm mitgewandert: $400 + 50 \cdot 6{,}0444 = 702{,}22$ kNm.

Dasselbe nach Theorie II. Ordnung mit „Soll“ und zusätzlich $P = 200$ kN am Stützenkopf (Test t128a1): In $B_1$ verschiebt sich der Kopf um
$45{,}66$ mm, in $B_2$ insgesamt um $97{,}38$ mm. Der Riegel ist beim Einbau $6 - 0{,}04566 = 5{,}95434$ m lang, sein Anfangsmoment ist
$50\cdot 5{,}95434 = 297{,}72$ kNm. In der Stütze wirken jetzt $250$ kN:

$$
M_A = 100\cdot 4 + 250\cdot 0{,}09738 + 297{,}72 = 722{,}06\ \mathrm{kNm} .
$$

## Lager und Gelenke

**Lager setzen und entfernen.** Ein Lager mit Bauphase wird intern wie ein starres Lager mit Ausfall behandelt
(Abschnitt 15.2): Die Richtung ist frei und bekommt eine sehr steife Feder, $c = 10^6$ mal die größte Diagonale der
Elementsteifigkeiten. Beim **Setzen** merkt sich die Feder die Verschiebung $u_{akt}$ und hält den Knoten dort fest,
wo er gerade ist, nicht bei $u = 0$:

$$
F = c\cdot(u - u_{akt}) .
$$

Beim **Entfernen** wird die Feder abgeschaltet. Ihre Kraft fehlt in $\mathbf{R}_{int}$ und geht wie beim Ausbau
eines Stabes als Last auf das System.

**Gelenke schließen und öffnen.** Der Gelenkfreiheitsgrad $\Delta_G$ (Abschnitt 5.4) bleibt erhalten. Ein
geschlossenes Gelenk ist eine sehr steife lineare Feder zwischen $\Delta_G$ und dem Knoten, genau wie ein Federgelenk
(Abschnitt 15.3) mit $s = \mathbf{b}^T\boldsymbol{\Delta}$. Ihre Steifigkeit ist $10^6$ mal die Steifigkeit des
Stabendes in dieser Richtung (z. B. $4\cdot EI_y/L$). Spannungslos ist sie bei der Federverformung $s_{ref}$ beim Schließen:

$$
F = c\cdot(\mathbf{b}^T\boldsymbol{\Delta} - s_{ref}) .
$$

In $\boldsymbol{\Delta}$ zählen auch vorgegebene Knotenverformungen $\mathbf{d}_0$ an gehaltenen Freiheitsgraden des
Stabendes. Sie stehen nicht im Verschiebungsvektor, sondern wirken als Elementlast. $s_{ref}$ enthält darum auch den
Anteil $\mathbf{b}^T\mathbf{d}_0$ mit den Lastfaktoren bis zum Ende der vorigen Bauphase. Sonst entstünde beim Schließen
ein Zwang, z. B. das Moment $3\,EI_y/L\cdot\varphi_0$ nach einer vorgegebenen Verdrehung $\varphi_0$ am Gelenkende
(App-Test t30j).

Beim Öffnen wird die Feder abgeschaltet, das Gelenkmoment wird über das Residuum zur Last.

Bei diesen steifen Federn ist die Federkraft die Differenz großer Zahlen. Ihr Rundungsfehler (etwa
$10^{-16}\cdot c\cdot|s|$) begrenzt, wie klein das Residuum werden kann. Die Kraftkonvergenz gilt deshalb als erreicht, wenn
das Residuum unter $10^{-14}\cdot\sum c\cdot|s|$ liegt.

![Bild 17.1: Zweifeldträger aus zwei Einfeldträgern, das Gelenk über der Mittelstütze wird nach $B_1$ geschlossen](bilder/bauzustand_gelenk){width=90%}

**Beispiel** (Bild 17.1, App-Test t30d). Zwei Einfeldträger mit je $L = 6$ m tragen in $B_1$ die Last
$q = 10$ kN/m. In $B_2$ wird das Gelenk über der Mittelstütze geschlossen und nochmals $q$ aufgebracht. Nur diese
zweite Last wirkt am Zweifeldträger:

$$
M_B = 0 - \frac{q\cdot L^2}{8} = -45\ \mathrm{kNm}, \qquad B = 2 \cdot \frac{q\cdot L}{2} + \frac{5}{4}\cdot q\cdot L = 135\ \mathrm{kN} .
$$

Am fertigen Zweifeldträger in einem Zug wären es $M_B = -90$ kNm und $B = 150$ kN.

## Bauablauf und Nachweiskombinationen

**Ausgangszustand.** Eine Kombination kann vom „Bauablauf, Ende von $B_k$“ ausgehen. Sie rechnet dann am System dieser
Phase weiter, mit allen Lasten, Verformungen, Federzuständen und der Kriechgeschichte. So lassen sich Wind von rechts
und Wind von links, Anprall oder ein Zeitverlauf (Kapitel 16) auf das halb oder ganz fertige Bauwerk rechnen.
Kombinationen ohne Ausgangszustand rechnen am **Endsystem**, also am System nach allen Phasen.

Die Lastfälle, die in den Bauphasen $B_1 \ldots B_k$ schon einen Faktor haben, stecken im Ausgangszustand. In der
Kombinationstabelle sind ihre Zellen deshalb gesperrt und zeigen die Bauphase, in der der Lastfall aufgebracht wird
(z. B. „B1“). Die Kombination bringt nur noch ihre eigenen Lasten auf, etwa die Erdbebenlast mit $+1$ oder $-1$. Ein
Teilsicherheitsbeiwert auf das Eigengewicht gehört in den Faktor auf den Bauablauf (unten). Steht in einer solchen
Zelle aus einer älteren Datei noch ein Faktor, wird sie rot markiert: Der Lastfall käme dann ein zweites Mal dazu,
am System von $B_k$.

**Zustand sichern.** Am Ende jeder Phase wird der ganze Zustand gesichert: Verschiebungen, je Element alle eigenen
Daten (Einbaulage, Federgesetze, Kriechgeschichte, Gelenke) und die Zeit $t$. Jede Kombination lädt den Zustand ihrer
Phase und rechnet nur ihren eigenen Teil. Der Bauablauf wird also einmal gerechnet, wie auf der Baustelle.

**Lineare Überlagerung.** Verhält sich eine Kombination selbst linear (Theorie I. Ordnung, Lasten voll, keine Dauer,
keine wirksamen nichtlinearen Federn), ist das Ergebnis

$$
\text{Zustand am Ende von } B_k + \text{lineare Lösung der eigenen Lasten am System von } B_k ,
$$

gerechnet in einem Schritt. Das Protokoll vermerkt das.

**Faktor auf den Bauablauf.** Für die Tragfähigkeit braucht man denselben Ablauf mit $\gamma_G = 1{,}35$. Im Dialog
der Kombination kann deshalb ein Faktor auf alle Lasten des Bauablaufs angegeben werden. Der Bauablauf wird dann
einmal mit diesem Faktor gerechnet und gesichert, alle Kombinationen mit demselben Faktor setzen dort fort.
Beispiel (App-Test t30h, Zweifeldträger wie oben, Nutzlast $5$ kN/m am fertigen Träger):
$M_B = 1{,}35 \cdot (-45) + 1{,}5 \cdot (-22{,}5)$ $= -94{,}5$ kNm. Das gilt streng nur, solange alles linear ist; mit
Kriechen oder Fließen läuft der vergrößerte Bauablauf tatsächlich mit den vergrößerten Lasten durch.

Lastfälle der Kategorie P (Vorspannung) behalten den Faktor 1, siehe Abschnitt „Spannglieder in Bauphasen“.

Haben die Lastfälle eine Kategorie (Lastfalltabelle, Abschnitt 19.5), kann im selben Dialog ein zweiter Faktor für
die **veränderlichen** Lastfälle des Bauablaufs angegeben werden, z. B. $\gamma_G = 1{,}35$ für das Eigengewicht und
$\gamma_Q = 1{,}5$ für Montagelasten. Beispiel (App-Test t52a, Zweifeldträger wie oben, die Last der Phase B2 ist
eine Montagelast): $M_B = 1{,}35 \cdot 0 + 1{,}5 \cdot (-45) = -67{,}5$ kNm, $B = 1{,}35 \cdot 60 + 1{,}5 \cdot 75
= 193{,}5$ kN.

**Theorie II. Ordnung.** Schiefstellung und Stabvorverformungen hängen von der Gesamtlast ab. Dem gesicherten
Bauablauf liegt die Imperfektion der jeweiligen Phase zugrunde, die Kombination setzt ihre eigene für ihren Teil an.

**Dynamik.** Eigenformen und Zeitverlauf mit einem Ausgangszustand aus dem Bauablauf rechnen mit dem System am Ende
dieser Phase: Ausgebaute und noch nicht eingebaute Stäbe fehlen, Lager und Gelenke haben den Zustand dieser Phase.
Kriechen wirkt nur im statischen Ausgangszustand; der dynamische Anteil rechnet mit $E$.

# Kriechen und Schwinden

## Kriechfunktion

Beton verformt sich unter dauernder Spannung weiter (Kriechen) und verkürzt sich auch ohne Spannung (Schwinden). Für
eine Spannung $\sigma$, die zum Betonalter $\tau$ aufgebracht wird, ist die Dehnung zur Zeit $t$

$$
\varepsilon(t) = \sigma\cdot J(t,\tau), \qquad J(t,\tau) = \frac{1}{E(\tau)} + \frac{\varphi(t,\tau)}{1{,}05\cdot E} .
$$

$J$ heißt **Kriechfunktion**, $\varphi(t,\tau)$ ist die Kriechzahl. Nach EC 2 [13] ist sie auf den Tangentenmodul
$E_c = 1{,}05\cdot E_{cm}$ bezogen; d2beam rechnet mit dem eingegebenen $E = E_{cm}$, deshalb steht $1{,}05$ im Nenner.
Ohne „$E(t)$“ ist $E(\tau) = E$.

Ändert sich die Spannung, werden die Zuwächse $\Delta\sigma_i$ zu den Zeitpunkten $\tau_i$ überlagert (Prinzip von
Boltzmann), dazu kommt das Schwinden:

$$
\varepsilon(t) = \sum_i \Delta\sigma_i\cdot J(t,\tau_i) + \varepsilon_{cs}(t) .
$$

Für Stäbe gilt dasselbe mit den Schnittgrößen: Dehnung $N/(EA)$, Krümmung $M/(EI_y)$, Gleitung $V/(GA_s)$.

## Kriechzahl und Schwindmaß nach EC 2

Die Betonparameter stehen am Querschnitt: Festigkeitsklasse ($f_{ck}$, $f_{cm} = f_{ck} + 8$ N/mm²), Zementklasse
(S, N, R), relative Luftfeuchte $RH$ in %, wirksame Dicke $h_0 = 2\cdot A_c/u$ in mm,
Betonalter beim Einbau und Ende der Nachbehandlung $t_s$. Alle Zeiten sind Betonalter in Tagen. Der Einfluss der
Temperatur (EC 2, B.10) ist nicht berücksichtigt.

**Wirksame Dicke.** $A_c$ ist die Fläche des Betonquerschnitts, $u$ der Teil des Umfangs, an dem der Beton austrocknet. Mit
der Eingabe $h_0 = 0$ bestimmt d2beam $h_0$ beim Rechteck, beim TQ und beim Polygon selbst und setzt dabei den ganzen äußeren
Umfang an. Beispiel Plattenbalken, Platte $230/20$ cm, Steg $30/40$ cm: $A_c = 5800$ cm²,
$u = 230 + 30 + 2\cdot 20 + (230 - 30) + 2\cdot 40$ $= 580$ cm, also $h_0 = 2\cdot 5800/580 = 20$ cm $= 200$ mm. Gib $h_0$ selbst
ein, wenn ein Teil der Oberfläche nicht austrocknet (z. B. unter einer Abdichtung), beim Hohlkasten, dessen Innenflächen im
Polygon nicht vollständig vorkommen, und bei Querschnitten, die du nur über ihre Querschnittswerte eingibst. Beim Hohlkasten zählt in Deutschland der
innere Umfang zur Hälfte mit (NA zu 3.1.4 (5)).

**Kriechzahl** (EC 2, Anhang B):

$$
\begin{aligned}
\varphi(t,t_0) &= \varphi_{RH}\cdot\beta(f_{cm})\cdot\beta(t_0)\cdot\beta_c(t,t_0), \\
\varphi_{RH} &= 1 + \frac{1 - RH/100}{0{,}1\cdot\sqrt[3]{h_0}} \quad (f_{cm} \le 35), \\
\varphi_{RH} &= \left(1 + \frac{1 - RH/100}{0{,}1\cdot\sqrt[3]{h_0}}\cdot\alpha_1\right)\cdot\alpha_2 \quad (f_{cm} > 35), \\
\beta(f_{cm}) &= \frac{16{,}8}{\sqrt{f_{cm}}}, \qquad
\beta(t_0) = \frac{1}{0{,}1 + t_0^{0{,}2}}, \qquad
\beta_c(t,t_0) = \left(\frac{t - t_0}{\beta_H + t - t_0}\right)^{0{,}3}, \\
\beta_H &= 1{,}5\cdot\left(1 + (0{,}012\cdot RH)^{18}\right)\cdot h_0 + 250\cdot\alpha_3 \le 1500\cdot\alpha_3 ,
\end{aligned}
$$

mit $\alpha_1 = (35/f_{cm})^{0{,}7}$, $\alpha_2 = (35/f_{cm})^{0{,}2}$, $\alpha_3 = (35/f_{cm})^{0{,}5}$ (für
$f_{cm} \le 35$ ist $\alpha_3 = 1$ zu setzen). Die Zementklasse geht über ein wirksames Belastungsalter ein:
$t_0 \leftarrow t_0\cdot\big(9/(2 + t_0^{1{,}2}) + 1\big)^{\alpha} \ge 0{,}5$ mit $\alpha = -1$, $0$, $1$ für S, N, R.

**Schwindmaß** (EC 2, 3.1.4 und Anhang B): $\varepsilon_{cs} = \varepsilon_{cd} + \varepsilon_{ca}$ aus
Trocknungs- und autogenem Schwinden,

$$
\begin{aligned}
\varepsilon_{cd}(t) &= \beta_{ds}(t,t_s)\cdot k_h\cdot\varepsilon_{cd,0}, \qquad
\beta_{ds} = \frac{t - t_s}{(t - t_s) + 0{,}04\cdot\sqrt{h_0^3}}, \\
\varepsilon_{cd,0} &= 0{,}85\cdot\left[(220 + 110\cdot\alpha_{ds1})\cdot\exp\!\left(-\alpha_{ds2}\cdot\frac{f_{cm}}{10}\right)\right]
\cdot 10^{-6}\cdot\beta_{RH}, \\
\beta_{RH} &= 1{,}55\cdot\left[1 - \left(\frac{RH}{100}\right)^3\right], \\
\varepsilon_{ca}(t) &= \left(1 - e^{-0{,}2\cdot\sqrt{t}}\right)\cdot 2{,}5\cdot(f_{ck} - 10)\cdot 10^{-6} ,
\end{aligned}
$$

mit $\alpha_{ds1} = 3$, $4$, $6$ und $\alpha_{ds2} = 0{,}13$, $0{,}12$, $0{,}11$ für S, N, R und $k_h$ aus der Tabelle
3.3 des EC 2 (1,0 bei $h_0 \le 100$ mm bis 0,70 ab 500 mm, dazwischen linear). Für $t = \infty$ ist
$\beta_c = \beta_{ds} = 1$ und $\varepsilon_{ca}$ der Endwert.

**E-Modul abhängig vom Alter** (Schalter $E(t)$, EC 2, 3.1.2):
$E_{cm}(t) = \beta_{cc}(t)^{0{,}3}\cdot E_{cm}$ mit $\beta_{cc}(t) = \exp\!\big(s\cdot(1 - \sqrt{28/t})\big)$ und
$s = 0{,}38$, $0{,}25$, $0{,}20$ für S, N, R. Der deutsche Nationale Anhang setzt für hochfeste Betone bei allen Zementen $s = 0{,}20$;
wähle dort für $E(t)$ die Klasse R, beachte aber, dass sie auch Kriechzahl und Schwindmaß ändert.

**Grenze des linearen Kriechens.** d2beam rechnet das Kriechen proportional zur Spannung. Nach EC 2, 3.1.4 (4) gilt das nur, solange die
Betondruckspannung bei Belastungsbeginn höchstens $0{,}45\,f_{ck}(t_0)$ beträgt. Darüber kriecht der Beton stärker. d2beam vergleicht
deshalb jedes Mal, wenn nach dem Aufbringen der Lasten Zeit vergeht, die größte Randspannung des Betons mit dieser Grenze. Ist sie
überschritten, steht nach der Ausgabe der Kombination ein Hinweis im Protokoll, mit dem ungünstigsten Stab und der Zahl der betroffenen
Stäbe. Gerechnet wird trotzdem linear, außer du wählst das nichtlineare Kriechen (nächster Absatz). Bei Querschnitten mit Bewehrung oder Spannglied zählt die Spannung im Beton des ideellen
Querschnitts. Die Festigkeit kommt aus EC 2, 3.1.2 (5):
$$
f_{ck}(t) = \beta_{cc}(t)\,(f_{ck} + 8) - 8 \ \text{N/mm}^2 \quad \text{für } t < 28 \text{ Tage}, \qquad f_{ck}(t) = f_{ck} \quad \text{ab 28 Tagen.}
$$
Unter drei Tagen verlangt die Norm Versuche, d2beam nimmt auch dort diese Formel. Beispiel: C30/37 mit Zement N, belastet nach 10 Tagen:
$\beta_{cc} = 0{,}845$, $f_{ck}(10) = 24{,}1$ N/mm², Grenze $10{,}85$ N/mm². Ein Einfeldträger 30/60 cm mit $L = 10$ m und $q = 20$ kN/m hat
$\sigma_c = 13{,}89$ N/mm², hier erscheint der Hinweis. Bei $q = 15$ kN/m sind es $10{,}42$ N/mm², hier nicht. Die Spannung gilt für die
Lasten der gerechneten Kombination. Die Norm meint beim Kriechen die quasi-ständigen Lasten, lass also nur diese über längere Zeit wirken.

**Nichtlineares Kriechen** (Schalter „Nichtlinear kriechen“ am Querschnitt, EC 2, 3.1.4 (4), Gl. (3.7)). Über der Grenze wird die Kriechzahl
mit einem Faktor vergrößert:

$$
\varphi_{nl} = g\cdot\varphi, \qquad g = e^{\,1{,}5\,(k_\sigma - 0{,}45)} \quad \text{für } k_\sigma > 0{,}45, \qquad
k_\sigma = \frac{\sigma_c}{f_{ck}(t_0)} .
$$

Die Norm beschreibt nur eine Spannung, die ab $t_0$ konstant bleibt. Für den allgemeinen Fall trifft d2beam vier Annahmen:

- **Mehrere Lasten und Umlagerung:** Jeder Spannungszuwachs zählt mit der Festigkeit in dem Alter, in dem er entsteht,
  $k_\sigma(t) = \sum_i \Delta\sigma_{c,i}/f_{ck}(\tau_i)$. Mit dem Faktor $g$ am Anfang des Zeitschritts kriechen in diesem Schritt alle Zuwächse.
  Lässt die Spannung nach, wird auch $g$ kleiner.
- **Ein Faktor je Querschnitt:** Maßgebend ist die Druckspannung am stärker gedrückten Rand. Der Faktor gilt dann für den ganzen Querschnitt, also
  für Dehnung, Krümmung und Gleitung. Bei Biegung überschätzt das die Verformung etwas, denn zur Nulllinie hin ist die Spannung kleiner. Dafür kannst du
  es von Hand nachrechnen.
- **Entlang des Stabes** wird $g$ an den Stellen Anfang, Mitte und Ende jedes Teilelements bestimmt. Teile biegebeanspruchte Stäbe deshalb
  in mindestens zehn Teilelemente. Beim Zweifeldträger unten sind es besser 20.
- **Höchstens** $k_\sigma = 1$, also $g \le 2{,}28$. Darüber ist die Druckspannung größer als die Festigkeit. Dann steht im Protokoll, dass das
  Ergebnis nicht brauchbar ist.

Den größten Faktor einer Kombination nennt das Protokoll. Unter $0{,}45\,f_{ck}(t_0)$ ändert der Schalter nichts.

*Beispiel Druckstab.* 30/60 cm, C30/37, $E = 33\,000$ MN/m², $L = 10$ m, belastet nach 10 Tagen mit $N = -2700$ kN: $\sigma_c = 15$ N/mm²,
$k_\sigma = 15/24{,}1 = 0{,}622$, $g = e^{1{,}5\cdot 0{,}172} = 1{,}294$. Nach 50 Jahren verkürzt sich der Stab um $20{,}5$ mm statt um $16{,}9$ mm mit
linearem Kriechen (Test t126c).

*Beispiel Biegung.* Der Einfeldträger von oben mit $q = 20$ kN/m hat in der Mitte $g = 1{,}208$ und dort nach 50 Jahren $w = 59{,}1$ mm statt
$54{,}3$ mm (Test t126a).

*Beispiel Zweifeldträger.* Bei $2\times 10$ m und $q = 20$ kN/m ändert lineares Kriechen das Stützmoment nicht, es bleibt bei $-250$ kNm.
Nichtlinear kriecht der Beton über der Stütze stärker als im Feld, und das Stützmoment geht auf $-247{,}5$ kNm zurück (Test t126i).

**Schwinden vor dem Einbau.** Bei Fertigteilen ist ein Teil des Schwindens schon vor dem Einbau abgelaufen. Mit
dem Schalter „Schwinden vor dem Einbau“ wird das bis dahin aufgelaufene Schwindmaß im ersten Zeitschritt mit
angesetzt, sonst zählt nur das Schwinden ab dem Einbau.

## Verfahren der Anfangsdehnungen

d2beam rechnet in **Zeitschritten** $t_n \to t_{n+1}$ und behandelt Kriechen und Schwinden als **Vordehnungen**
(Anfangsdehnungen), genau wie eine Temperaturdehnung (Abschnitt 7.5). Je Stab werden dazu die Zuwächse der
Schnittgrößen mit ihrem Betonalter gespeichert, die Spannungsgeschichte $(\tau_i, \Delta N_i, \Delta V_i, \Delta M_i)$.

Im Zeitschritt wächst die Kriechzahl jedes Zuwachses um
$\Delta\varphi_i = \big[\varphi(t_{n+1},\tau_i) - \varphi(t_n,\tau_i)\big]/1{,}05$. Daraus folgen die Zuwächse der
Vordehnung, Vorgleitung und Vorkrümmung

$$
\Delta\varepsilon_0 = \sum_i \frac{\Delta N_i}{EA}\cdot\Delta\varphi_i + \Delta\varepsilon_{cs}, \qquad
\Delta\gamma_0 = \sum_i \frac{\Delta V_i}{GA_s}\cdot\Delta\varphi_i, \qquad
\Delta\kappa_0 = \sum_i \frac{\Delta M_i}{EI_y}\cdot\Delta\varphi_i .
$$

Die Geschichte wird an drei Stellen je Abschnitt gespeichert (Anfang, Mitte, Ende; Abschnitte zwischen Einzellasten),
die Vordehnungen verlaufen also quadratisch. Das passt zum parabelförmigen Moment unter Streckenlast.

Aus den Vordehnungen werden wie bei der Temperatur **Volleinspanngrößen** $\mathbf{r}$ gebildet. Dazu wird der links
eingespannte Kragarm gedanklich frei verformt,

$$
u(x) = \int_0^x \varepsilon_0\,d\xi, \qquad \varphi(x) = \int_0^x \kappa_0\,d\xi, \qquad
w(x) = -\int_0^x \varphi\,d\xi + \int_0^x \gamma_0\,d\xi ,
$$

(abschnittsweise exakt integriert) und das freie Ende mit der Steifigkeitsmatrix zurückgestellt:
$\mathbf{r} = -\mathbf{k}\,[0, 0, 0, u_L, w_L, \varphi_L]^T$. Die Verformung im Stab ist die Kragarmverformung minus
dieser Rückstellung mit den Ansatzfunktionen (Abschnitt 4.4).

Nach Theorie II. Ordnung gibt diese Verformung $w_{kr}(x)$ auch zwischen den Knoten ein Moment, $\Delta M = -N\cdot w_{kr}$. Ein Einfeldträger aus
Beton mit $L = 10$ m, $q = 20$ kN/m und $F = 500$ kN Druck hat nach 50 Jahren $M(L/2) = 279{,}8$ kNm. Ohne Teilung des Stabes
gibt d2beam $279{,}1$ kNm, mit zehn Teilelementen den genauen Wert (Tests t124n und t124o). Bis Version 4.22.0 fehlte $\Delta M$ beim Stab ohne
Bewehrung und Spannglied; ohne Teilung waren es $275{,}0$ kNm.

Fachwerkstäbe kriechen ebenso, nur mit der Normalkraft und einer gleichmäßigen Vordehnung. Liegen Betonstahl oder ein Spannglied im
Timoshenko-Stab, kriecht nur der Beton; wie sich die Spannungen dann umlagern, steht in Kapitel 20 („Kriechen, Schwinden und Relaxation beim
Timoshenko-Stab mit Bewehrung und Spannglied“). Beim Schichtenstab kriecht der Beton in jeder Höhe für sich, auch das steht in Kapitel 20.

## Der laufende Zeitschritt

Auch der Zuwachs der Schnittgrößen **im** laufenden Schritt kriecht schon, sonst hinge das Ergebnis stark von der
Schrittweite ab. d2beam setzt ihn ab der Schrittmitte an (Mittelpunktregel nach Bažant [14]) mit

$$
\varphi_h = \frac{\varphi\big(t_{n+1},\ \sqrt{t_n\cdot t_{n+1}}\big)}{1{,}05} .
$$

Sind $\mathbf{S}$ die Stabendkräfte am Ende und $\mathbf{S}_n$ am Anfang des Schritts, setzt sich die Verformung
$\mathbf{e}$ des Stabes aus dem elastischen Anteil, den Vordehnungen und dem Kriechen des Zuwachses zusammen:

$$
\mathbf{e} = \mathbf{k}^{-1}(\mathbf{S} - \mathbf{r}) + \varphi_h\cdot\mathbf{k}^{-1}(\mathbf{S} - \mathbf{S}_n)
\quad\Rightarrow\quad
\mathbf{S} = \frac{\mathbf{k}\,\mathbf{e} + \mathbf{r} + \varphi_h\cdot\mathbf{S}_n}{1 + \varphi_h} .
$$

Der Stab wirkt im Schritt also mit dem **effektiven Modul** $E/(1 + \varphi_h)$; seine Tangentensteifigkeit ist
$\mathbf{k}/(1 + \varphi_h)$. Gelöst wird in der normalen Newton-Iteration. Nach der Konvergenz geht der Zuwachs
$\mathbf{S} - \mathbf{S}_n$ mit dem Alter $\sqrt{t_n\cdot t_{n+1}}$ in die Spannungsgeschichte ein, und sein Kriechen
$\varphi_h\cdot(\mathbf{S} - \mathbf{S}_n)$ wird zu den Vordehnungen addiert. Mit $E(t)$ kommt
$E/E(\sqrt{t_n\cdot t_{n+1}}) - 1$ zu $\varphi_h$ hinzu.

**Bettung kriecht nicht.** Bei einem gebetteten Stab gilt das alles nur für den Stab selbst. Die Bettung $k_0$ und
die Schubbettung $k_1$ (Kapitel 10) gehören zum Boden, nicht zum Beton. Ihre Matrix $\mathbf{k}_B + \mathbf{k}_T$ steht
deshalb im Schritt ohne den Faktor $1/(1 + \varphi_h)$ in der Steifigkeit, und ihre Kräfte gehören weder zu
$\mathbf{S}$ noch in die Spannungsgeschichte:

$$
\mathbf{F} = \frac{\mathbf{k}\,\mathbf{e} + \mathbf{r} + \varphi_h\cdot\mathbf{S}_n}{1 + \varphi_h}
+ (\mathbf{k}_B + \mathbf{k}_T)\,\mathbf{e} ,
$$

mit $\mathbf{k}$ ohne Bettung, auch in den Einspannkräften $\mathbf{r}$ der Vordehnungen. Unter Dauerlast gibt der
kriechende Stab so Last an den Boden ab: Beim Stab auf Bettung mit einer Einzellast in Feldmitte (App-Test t49b)
wächst die Setzung unter der Last in 50 Jahren von 4,5 auf 6,3 mm, das Feldmoment fällt von 62 auf 38 kNm. Ein
Zwilling mit Lagerfedern $k_0\,\ell$ an den Knoten statt der Bettung gibt dasselbe. Eine gleichmäßige Setzung
$w = q/k_0$ bleibt beim Kriechen unverändert (t49a).

Bis Version 3.5.0 standen die Kräfte der Bettung mit in $\mathbf{S}$. Unter Dauerlast kroch der Boden dadurch zwar nicht
mit, aber die Änderung der Bodenkräfte im Element ging als Spannung des Stabes in die Kriechdehnungen ein. Das Ergebnis
hing von der Elementlänge ab: Bei t49b mit 10 statt 40 Elementen war die Setzung um 3 % zu klein, mit 4 Elementen das
Feldmoment um 16 % zu groß. Jetzt geben 10 Elemente dasselbe wie 40 (t49c).

## Zeitschritte

Die Schritte werden so gewählt, dass

- die Kriechzahl der Spannungen aus Lasten und Systemänderungen je Schritt höchstens um $\Delta\varphi$ wächst
  (Eingabe, z. B. 0,1), und
- das Betonalter je Schritt höchstens um 50 % wächst.

Die Schritte werden damit am Anfang kurz und später lang (etwa logarithmisch). Bei „bis $t = \infty$“ fragt die
Rechnung vor jedem Schritt jeden Betonstab, wie viel Kriechen und Schwinden noch aussteht. Ist es überall höchstens
$10^{-3}$, geht der letzte Schritt auf $t = \infty$.

Die Ausgabe zeigt die Zeitschritte in der Tabelle der Laststeigerung und die Kontrollverschiebung über der Zeit
(Achse $\log_{10}(1 + t)$).

## Beispiele

**Konstante Spannung** (App-Test t31a). Einfeldträger 9 m, $b/h = 25/40$ cm, C20/25, $RH = 50$ %,
$h_0 = 153{,}8$ mm, Einzellast 30 kN in Feldmitte, belastet mit 10 Tagen, nach 50 Jahren. Bei konstanter Spannung
gilt einfach $w(t) = w_0\cdot\big(1 + \varphi(t,t_0)/1{,}05\big)$:

$$
w = 11{,}405 \cdot \left(1 + \frac{3{,}6144}{1{,}05}\right) = 50{,}66\ \mathrm{mm} .
$$

d2beam trifft das unabhängig von der Zahl der Zeitschritte, weil sich die Spannung nicht ändert.

**Relaxation** (App-Test t31c2). Eine Stütze wird mit 7 Tagen durch $P = 1000$ kN zusammengedrückt, danach wird der
Kopf festgehalten. Die Kraft baut sich durch Kriechen ab. Die genaue Lösung ist eine Volterra-Integralgleichung, in
Python mit sehr feinen Schritten gelöst (`scripts/apptest/nachrechnung/t31_nachrechnung.py`): nach 50 Jahren bleiben
124,49 kN. d2beam liefert mit $\Delta\varphi \le 0{,}1$ den Wert 124,03 kN, mit $\Delta\varphi \le 0{,}01$ den Wert
124,47 kN.

Weitere Vergleiche mit der Masterarbeit, auf der das Verfahren aufbaut, und mit SOFiSTiK stehen in den App-Tests
t31 (u. a. Zweifeldträger mit Systemwechsel nach 30 Tagen: $M_B = -68{,}26$ kNm, SOFiSTiK $-69{,}0$ kNm).

# Umhüllende

## Bildung

Eine **Umhüllende** zeigt je Stelle den größten und den kleinsten Wert aus mehreren Kombinationen, jeweils mit der
**maßgebenden Kombination**. d2beam bildet sie für „alle Kombinationen“ und für die Umhüllenden, die du im Tab
Kombinationen mit Bezeichnung und Liste anlegst (z. B. „1-4; 7“ oder „B1-B6“ für Bauphasen).

Die Umhüllende wird nicht neu gerechnet, sondern aus den Zustandslinien der Kombinationen gebildet
(`huelle_element` in `umhuellende.ts`):

1. Je Element werden die Stellen $x$ aller Kombinationen vereinigt. Jede Kombination hat Stützstellen an den
   Teilungspunkten und zusätzliche Stellen an ihren Extremwerten und Einzellasten.
2. Zwischen ihren Stellen wird jede Kombination linear interpoliert. An einem Sprung (zwei Werte an derselben Stelle, z. B.
   unter einer Einzellast) gelten linker und rechter Grenzwert getrennt.
3. An jeder Stelle werden Größt- und Kleinstwert mit der zugehörigen Kombination bestimmt. Bei Gleichstand (bis auf
   $10^{-9}$ relativ) gilt die erste Kombination.

Stäbe, die in einer Bauphase nicht eingebaut sind, zählen in dieser Phase nicht mit.

**Warum nicht nur die Endwerte?** Die maßgebende Kombination wechselt entlang des Stabes. Die Umhüllende ist deshalb
im Allgemeinen keine Zustandslinie einer einzelnen Kombination, und ihr Extremwert im Feld kann zu einer anderen
Kombination gehören als die Werte an den Enden.

![Bild 19.1: Umhüllende der Momente eines Zweifeldträgers aus drei Kombinationen](bilder/umhuellende){width=95%}

**Beispiel** (Bild 19.1). Zweifeldträger mit $2 \times 6$ m, ständige Last $g = 10$ kN/m und Nutzlast
$q = 15$ kN/m, Kombinationen K1 ($1{,}35\cdot g + 1{,}5\cdot q$ in beiden Feldern), K2 (Nutzlast nur links), K3 (nur rechts).
Das Stützmoment ist am größten, wenn beide Felder belastet sind:

$$
\min M_B = -\frac{(1{,}35 \cdot 10 + 1{,}5 \cdot 15) \cdot 6^2}{8} = -162{,}0\ \mathrm{kNm} \quad (\mathrm{K1}),
$$

das Feldmoment links dagegen, wenn nur das linke Feld die Nutzlast trägt: $\max M = 111{,}1$ kNm (K2) statt
91,1 kNm bei K1. Über der Stütze ist auch die max-Linie negativ; d2beam färbt die Linien deshalb wie die
Zustandsflächen nach dem **Vorzeichen** (positiv blau, negativ rot) und nicht nach max und min.

## Starre Enden

Im starren Ende verläuft jede Kombination linear (Abschnitt 9.3). Wo sich zwei Kombinationen schneiden, hat die
Umhüllende einen Knick. Für zwei lineare Verläufe $f_1(x)$, $f_2(x)$ zwischen $x_a$ und $x_e$ liegt der
Schnittpunkt bei

$$
x^* = x_a + (x_e - x_a)\cdot\frac{f_1(x_a) - f_2(x_a)}{\big(f_1(x_a) - f_2(x_a)\big) - \big(f_1(x_e) - f_2(x_e)\big)} .
$$

Diese Stellen werden eingefügt. Tabellen und PDF bleiben wie bei den einzelnen Kombinationen beim elastischen Teil.

## Spannungen

Die Normalspannung am oberen und unteren Rand ist ($z_{so}$: Abstand des Schwerpunkts vom oberen Rand, $h$:
Querschnittshöhe, $M$ positiv mit Zug unten)

$$
\sigma_o = \frac{N}{A} - \frac{M}{I_y}\cdot z_{so}, \qquad \sigma_u = \frac{N}{A} + \frac{M}{I_y}\cdot(h - z_{so}) .
$$

Die Umhüllende der Spannungen wird je Kombination aus deren $N$ und $M$ an derselben Stelle gebildet und erst dann
nach max und min sortiert. Aus max $N$ und max $M$ getrennt dürfte man sie nicht bilden, weil die beiden Werte im
Allgemeinen zu verschiedenen Kombinationen gehören.

## Verformungen und Lagerkräfte

Für die Verformungen bildet d2beam die Umhüllende der Verschiebung $w$ senkrecht zur Stabachse (lokal) auf dieselbe
Weise. Für die Lagerkräfte gibt es je Lagerrichtung Größt- und Kleinstwert mit Kombination; Bauphasen, in denen das
Lager nicht gesetzt ist, zählen nicht mit.

Die Tabellen im Tab Ausdruck und im PDF zeigen je Umhüllende die Lagerreaktionen und je Element max und min von
$N$, $V$, $M$, $\sigma_o$, $\sigma_u$ an den Stützstellen, dazu die Stellen, an denen die Umhüllende im Inneren einen
Extremwert hat, jeweils mit der maßgebenden Kombination.

## Kombinationen nach EC 0

Welche Kombinationen in eine Umhüllende gehören, legt die Norm fest [18]. d2beam stellt sie nicht selbst auf: Du
entscheidest, welche Kombinationen nötig sind, gibst ihre Lastfaktoren in der Kombinationstabelle ein (von Hand
oder mit dem Knopf **Faktoren nach EC 0**, siehe unten) und fasst sie in der Tabelle **Umhüllende** zusammen. Für die Bemessungssituationen der EN 1990 gilt:

| Situation | $G$ | $P$ | Leiteinwirkung $Q_1$ | begleitend $Q_i$ | $A_d$, $A_{Ed}$ |
|------------------------------|------|------|------------------|--------------|--------|
| ständig/vorübergehend (6.10) | $\gamma_G$ | $\gamma_P$ | $\gamma_Q$ | $\gamma_Q\cdot\psi_{0,i}$ | – |
| außergewöhnlich (6.11) | 1 | 1 | $\psi_{1,1}$ oder $\psi_{2,1}$ | $\psi_{2,i}$ | 1 |
| Erdbeben (6.12) | 1 | 1 | – | $\psi_{2,i}$ | 1 |
| charakteristisch (6.14) | 1 | 1 | 1 | $\psi_{0,i}$ | – |
| häufig (6.15) | 1 | 1 | $\psi_{1,1}$ | $\psi_{2,i}$ | – |
| quasi-ständig (6.16) | 1 | 1 | – | $\psi_{2,i}$ | – |

Üblich sind $\gamma_G = 1{,}35$ (wirkt die ständige Last günstig: $1{,}0$), $\gamma_Q = 1{,}5$ und $\gamma_P = 1{,}0$.
Die Beiwerte $\psi_0$, $\psi_1$, $\psi_2$ stehen in der Lastfalltabelle, wenn du dort eine Kategorie wählst
(vorbelegt nach DIN EN 1990/NA oder nach den empfohlenen Werten, Abschnitt 13.5). In der Situation Erdbeben (6.12) gilt für
Schnee in Deutschland $\psi_2 = 0{,}5$ statt 0 bzw. 0,2 (DIN EN 1998-1/NA, NDP zu 4.2.4(2)P); der Knopf **Faktoren nach
EC 0** setzt das bei der Vorbelegung DIN EN 1990/NA von selbst ein.

**Eine Einwirkung, mehrere Lastfälle.** Die Nutzlast einer Kategorie ist *eine* Einwirkung, auch wenn du sie
feldweise mit einem Lastfall je Feld eingibst. Alle belasteten Felder bekommen deshalb denselben Faktor, in 6.10
also jedes $1{,}5$. $\psi_0$ gilt nur gegenüber *anderen* Einwirkungen wie Schnee oder Wind. Jedes Feld kann
belastet sein oder nicht; gesucht ist die Anordnung, die an der betrachteten Stelle am ungünstigsten ist. Lastfälle,
die sich ausschließen, z. B. Wind von links und Wind von rechts, kommen nie zusammen in einer Kombination vor.

Beispiel: Zweifeldträger $2 \times 6$ m, ständige Last $g = 9{,}5$ kN/m (Eigengewicht 4,5 kN/m aus der Wichte und
Ausbaulast 5 kN/m) und Nutzlast $q = 10$ kN/m als Lastfall in Feld 1 und Lastfall in Feld 2. Für 6.10 genügen acht
Kombinationen:

| | $G$ | $q$ Feld 1 | $q$ Feld 2 | maßgebend für |
|----|------|------|------|----------------------------|
| K1 | 1,35 | – | – | |
| K2 | 1,0 | – | – | kleinste Kraft am Mittelauflager |
| K3 | 1,35 | 1,5 | – | größtes Moment in Feld 1, größte Kraft $A$ |
| K4 | 1,0 | 1,5 | – | kleinste Kraft $C$ |
| K5 | 1,35 | – | 1,5 | größtes Moment in Feld 2, größte Kraft $C$ |
| K6 | 1,0 | – | 1,5 | kleinste Kraft $A$ |
| K7 | 1,35 | 1,5 | 1,5 | Stützmoment, größte Kraft $B$ |
| K8 | 1,0 | 1,5 | 1,5 | |

Mit der Umhüllenden „1-8“ zeigt d2beam je Stelle den größten und kleinsten Wert und die maßgebende Kombination:
größtes Feldmoment $83{,}7$ kNm aus K3 (Nutzlast nur in Feld 1), Stützmoment
$M_B = -(1{,}35 \cdot 9{,}5 + 1{,}5 \cdot 10) \cdot 6^2/8$ $= -125{,}2$ kNm aus K7,
$A_{\max} = 68{,}2$ kN aus K3 und $A_{\min} = 1{,}0 \cdot 21{,}375 - 1{,}5 \cdot 3{,}75 = 15{,}75$ kN aus K6.
Hätte das zweite Feld nur $\gamma_Q \psi_0 = 1{,}05$ bekommen, läge das Stützmoment bei $-115{,}1$ kNm, also auf der
unsicheren Seite.

**Knopf „Faktoren nach EC 0“.** Unter der Kombinationstabelle füllt dieser Knopf die Faktoren *einer* Kombination
aus den Kategorien und $\psi$-Werten der Lastfälle. Du wählst die Bemessungssituation, welche veränderlichen
Lastfälle beteiligt sind und welche die Leiteinwirkung bilden, und ob eine neue Kombination angehängt oder eine
vorhandene überschrieben wird. Bei feldweiser Nutzlast kreuzt du bei der Leiteinwirkung alle beteiligten Felder an,
im Beispiel für K7 Lf 3 und Lf 4: Beide bekommen 1,5. Kreuzt du nur Lf 3 an, bekommt Lf 4 als begleitende
Einwirkung $\gamma_Q \psi_0 = 1{,}05$. Das ist nur richtig, wenn Lf 4 eine andere Einwirkung ist, z. B. Schnee.
Geht die Kombination vom Bauablauf aus, kommen Lastfälle, die schon in den Bauphasen bis dorthin stehen, nicht noch
einmal dazu; der Faktor auf den Bauablauf wird in 6.10 auf $\gamma_G$ und für die veränderlichen Lastfälle auf
$\gamma_Q$ gesetzt (Kapitel 17), sonst auf 1.

Die Faktoren gelten für eine lineare Überlagerung. Bei Theorie II. Ordnung oder nichtlinearem Material werden die
Lasten der Kombination mit diesen Faktoren aufgebracht und das System damit gerechnet, wie es EC 3 und EC 2 für
diese Berechnungen vorsehen.

# Schichtenstab

## Wozu ein Schichtenstab?

Bis hierher hatte jeder Stab einen Querschnitt mit festen Werten $A$, $I_y$ und $E$. Für Stahlbeton reicht das oft
nicht: Der Querschnitt besteht aus Beton und Bewehrung, der Beton reißt auf Zug, und unter hoher Druckspannung ist
er nicht mehr linear-elastisch. Der **Schichtenstab** rechnet deshalb nicht mit $EA$ und $EI_y$ als festen Zahlen.
Er zerlegt den Querschnitt in dünne Schichten, bestimmt in jeder Schicht die Dehnung und daraus mit dem
Werkstoffgesetz die Spannung und summiert die Spannungen zu Normalkraft und Moment.

Du bekommst ihn, wenn du in den Stabeigenschaften als Art des Stabes **Bernoulli 1** bis **Bernoulli 4** und dazu einen
**Schichtenquerschnitt** wählst. Die Zahl $p$ sagt, welchen Polynomgrad Dehnung und Krümmung im Element haben
(Abschnitt 20.4). In diesem Kapitel heißt „Schichtenstab“ also immer: Bernoulli-Stab mit Schichtenquerschnitt. Wählst du
einen normalen Querschnitt, rechnet der Bernoulli-Stab linear mit festen Werten $EA$ und $EI_y$; das steht im letzten
Abschnitt dieses Kapitels, „Bernoulli-Stab mit normalem Querschnitt“. Kurz zusammengefasst:

- Der Schichtenstab ist ein **Bernoulli-Balken**: Die Querschnitte bleiben eben und stehen senkrecht auf der
  verformten Stabachse, eine Schubverformung gibt es nicht.
- Der Querschnitt ist ein **Schichtenquerschnitt** aus Polygonzeilen, die Bewehrung liegt in **Bewehrungssätzen**,
  die du wie eine Teilstreckenlast auf den Stab legst.
- Bei linearem Material sind die Ergebnisse für Trapezlasten mit Bernoulli 3 exakt.
- Mit der Option **Materialeigenschaften nichtlinear** rechnet der Stab mit gerissenem Beton, der Druckparabel nach
  EC 2 und fließendem Betonstahl, auch nach Theorie II. Ordnung, mit Laststeigerung und Wegsteuerung.
- Theorie II. Ordnung, Knickeigenwerte, Dynamik, Zeitverlauf, Temperatur, Einzellasten, Gelenke, Federgelenke,
  starre Enden, Bettung und Schubbettung gibt es wie beim Timoshenko-Stab.
- Vorspannung mit sofortigem Verbund (Spannglieder) und Spannschloss gibt es, siehe Abschnitt „Vorspannung mit
  sofortigem Verbund und Spannschloss“ unten, dazu Spannglieder ohne Verbund, auch mit
  nichtlinearem Material und nach Th. II. O. (Abschnitte „Spannglied ohne Verbund“).
- Bauphasen gibt es auch mit gerissenem Beton und mit Spanngliedern im Verbund (Kapitel 17, „Bauphasen beim Schichtenstab“ und
  „Spannglieder in Bauphasen“).
- Kriechen und Schwinden gibt es auch mit gerissenem Beton und mit Spanngliedern im Verbund, dort mit der Relaxation des
  Spannstahls (Abschnitte „Kriechen und Schwinden beim Schichtenstab“, „Kriechen und Schwinden mit Rissen“ und „Spannglied im
  Verbund mit Kriechen, Schwinden und Relaxation“).
- Noch nicht möglich ist Vorspannung mit nachträglichem Verbund.

## Querschnitt aus Schichten

**Polygonzeilen.** Der Querschnitt ist symmetrisch zur senkrechten Achse. Du beschreibst ihn von oben nach unten
durch Zeilen $(b_i, \bar z_i)$: $b_i$ ist die Breite in der Höhe $\bar z_i$, $\bar z$ zählt von der Oberkante nach
unten (Bild 20.1). Zwischen zwei Zeilen ändert sich die Breite linear. Ein Sprung der Breite, z. B. am Übergang von
der Platte zum Steg eines Plattenbalkens, sind zwei Zeilen mit demselben $\bar z$.

![Bild 20.1: Plattenbalken aus vier Polygonzeilen mit Bewehrungslagen und Bezugsachse; rechts Dehnung und Spannung bei linearem Material](bilder/schicht_querschnitt){width=100%}

**Bewehrung.** Ein Bewehrungssatz enthält Lagen mit der Fläche $A_{s,j}$ (direkt oder als $n \times \varnothing$)
und der Höhe $\bar z_j$, gemessen von der Oberkante oder von der Unterkante. Jede Lage wirkt als Punktfläche in
ihrer Höhe. Weil der Beton an dieser Stelle schon voll mitgezählt ist, rechnet d2beam mit der Differenz
$\sigma_s - \sigma_c$ (Nettoquerschnitt). Bei linearem Material ergibt das die bekannten ideellen Werte mit
$(E_s - E_c)\cdot A_s$. Mehrere Bewehrungssätze auf einem Stab überlagern sich, z. B. eine durchgehende
Grundbewehrung und eine Zulage über der Stütze.

**Bezugsachse.** Die Systemlinie des Stabes, auf der Knoten, Lager und Lasten liegen, ist die **Bezugsachse**. Ihr
Abstand von der Oberkante heißt `offset`. Von ihr aus zählt die Koordinate $z$ nach unten. Lässt du `offset` leer,
legt d2beam die Bezugsachse in die **ideelle Schwerachse** aus Beton und der Bewehrung, die über den ganzen Stab
durchläuft:

$$
\bar z_s = \frac{E_c\cdot\int \bar z\,dA + \sum_j (E_s - E_c)\cdot A_{s,j}\cdot\bar z_j}{E_c\cdot A + \sum_j (E_s - E_c)\cdot A_{s,j}} .
$$

Mit einem festen `offset` kannst du z. B. zwei übereinanderliegende Träger mit gemeinsamer Systemlinie oder einen
Rahmen mit Systemlinie an der Oberkante modellieren.

**Kinematik und Schnittgrößen.** Beim Bernoulli-Balken ist die Dehnung linear über die Höhe:

$$
\varepsilon(x,z) = \varepsilon_{ref}(x) + z\cdot\kappa(x), \qquad \varepsilon_{ref} = u', \qquad \kappa = -w'' .
$$

$\varepsilon_{ref}$ ist die Dehnung der Bezugsachse (Referenzachse), $\kappa$ die Krümmung, $u$ die Längs- und $w$ die
Querverschiebung der Bezugsachse ($z$ nach unten). Normalkraft und Moment um die Bezugsachse sind

$$
N = \int_A \sigma\,dA, \qquad M = \int_A \sigma\cdot z\,dA .
$$

Bei linearem Material mit $\sigma = E\cdot\varepsilon$ wird daraus

$$
\begin{bmatrix} N \\ M \end{bmatrix} =
\begin{bmatrix} EA & ES_y \\ ES_y & EI_y \end{bmatrix}
\begin{bmatrix} \varepsilon_{ref} \\ \kappa \end{bmatrix},
\qquad EA = \int_A E\,dA, \quad ES_y = \int_A E\cdot z\,dA, \quad EI_y = \int_A E\cdot z^2\,dA ,
$$

jeweils mit den Lagen als $(E_s - E_c)\cdot A_{s,j}$. $ES_y$ koppelt Normalkraft und Biegung. Es verschwindet nur, wenn
die Bezugsachse in der ideellen Schwerachse liegt. Mit festem `offset` ist $ES_y \ne 0$: Dann erzeugt schon eine
reine Längskraft eine Krümmung, und ein reines Moment dehnt die Bezugsachse.

**Integration über die Höhe.** Zwischen zwei Polygonzeilen integriert d2beam mit der Simpsonregel

$$
\int_{z_1}^{z_2} f(z)\,dz \approx \frac{z_2 - z_1}{6}\cdot\Big( f(z_1) + 4\cdot f\big(\tfrac{z_1 + z_2}{2}\big) + f(z_2) \Big) .
$$

Bei linearem Material ist der Integrand von $EI_y$ das Produkt aus der linearen Breite $b(z)$ und $z^2$, also ein
Polynom 3. Grades, und die Simpsonregel ist exakt. Für nichtlineares Material teilt d2beam jede Schicht in
Teilschichten von höchstens `dz_max` (Voreinstellung 5 cm) und zusätzlich an den Höhen, an denen die Dehnung einen
Knick der Betonkennlinie erreicht (Rissdehnung, $\varepsilon = 0$, Bruchstauchung). So ist der Spannungsverlauf in
jedem Stück glatt.

**Temperatur.** Mit $T_o$ an der Oberkante und $T_u$ an der Unterkante ist die Temperatur linear über die Höhe. Die
mechanische Dehnung einer Faser ist $\varepsilon - \alpha_T\cdot T(z)$, mit eigenem $\alpha_T$ für Beton und für jeden
Bewehrungssatz. Die Schnittgrößen der behinderten Wärmedehnung

$$
N_T = \int_A E\cdot\alpha_T\cdot T\,dA, \qquad M_T = \int_A E\cdot\alpha_T\cdot T\cdot z\,dA
$$

(die Lagen wieder mit $E_s\cdot\alpha_s - E_c\cdot\alpha_c$) gehen in den Lastvektor (Abschnitt 20.6). Haben Beton und
Stahl verschiedene $\alpha_T$, erzeugt schon eine gleichmäßige Erwärmung Eigenspannungen zwischen Beton und
Bewehrung.

**Veränderlicher Querschnitt (Voute).** Ein Schichtenquerschnitt kann am Stabanfang und am Stabende verschiedene
Polygone haben. Dazwischen werden die Zeilen linear interpoliert. Mit **Querschnitt umgekehrt** gilt das Polygon
des Anfangs am Stabende, so kannst du einen Kragarm auch vom freien Ende aus eingeben. Die Bezugsachse ist dann
eine Gerade zwischen den Werten an den Enden. Lagen mit Bezug von unten folgen dem unteren Rand.

## Kinematik des Elements: warum $w$ einen Grad höher ist als $u$

Die Dehnung einer Schicht hängt an **einer** Ableitung von $u$ und an **zwei** Ableitungen von $w$. Damit
$\varepsilon_{ref} = u'$ und $\kappa = -w''$ denselben Polynomgrad $p$ haben, muss $w$ einen Grad höher sein als $u$:

$$
u \text{ vom Grad } p + 1, \qquad w \text{ vom Grad } p + 2, \qquad \varepsilon_{ref},\ \kappa \text{ vom Grad } p .
$$

Warum ist der gleiche Grad wichtig? Bei $ES_y \ne 0$ folgen $\varepsilon_{ref}$ und $\kappa$ aus $N$ und $M$ gemeinsam:

$$
\varepsilon_{ref} = \frac{EI_y\cdot N - ES_y\cdot M}{EA\cdot EI_y - ES_y^2}, \qquad \kappa = \frac{EA\cdot M - ES_y\cdot N}{EA\cdot EI_y - ES_y^2} .
$$

Unter einer Trapezlast ist $M$ kubisch und $N$ konstant. Dann sind **beide**, $\varepsilon_{ref}$ und $\kappa$, kubisch.
Ein Element, in dem $\varepsilon_{ref}$ nur linear sein kann, würde hier falsch rechnen, obwohl $\kappa$ richtig wäre.

## Ansatzfunktionen und Blasen

### Was ist eine Blasenfunktion?

Stell dir eine Seifenblase auf einem Drahtring vor. Der Rand hängt fest am Ring, nur das Innere wölbt sich. So
ähnlich ist eine **Blasenfunktion** im Element: eine Verschiebungsform, die an beiden Stabenden null ist. Bei $w$
ist zusätzlich die Neigung an beiden Enden null, also auch die Verdrehung $\varphi$.

Daraus folgt der wichtigste Punkt: Eine Blase ändert nichts an den Verschiebungen und Verdrehungen der Stabenden.
Die Nachbarelemente und der Knoten bekommen von ihr nichts mit. Sie gehört ganz dem einen Element und verfeinert
nur den Verlauf **im Inneren**. Ihr Freiheitsgrad ist deshalb keine Verschiebung an einem Punkt, sondern die
**Amplitude** der Form, mit der sie zum Verlauf beiträgt.

Ein Element mit Blasen besteht also aus zwei Teilen:

- den **Endfunktionen**, die die sechs Freiheitsgrade der Stabenden $u_1, w_1, \varphi_1, u_2, w_2, \varphi_2$
  in das Element hinein fortsetzen,
- den **Blasen**, die alles beschreiben, was sich bei festgehaltenen Enden im Element noch verformt.

### Endfunktionen

Mit der bezogenen Koordinate $\xi = x/L$ ($L$ Länge des elastischen Elements) sind die Endfunktionen für $u$
linear (Bild 20.2 a) und für $w$ die kubischen Hermite-Funktionen (Bild 20.3 a), wie beim Bernoulli-Balken:

$$
h_1 = 1 - 3\cdot\xi^2 + 2\cdot\xi^3, \quad h_2 = \xi - 2\cdot\xi^2 + \xi^3, \quad
h_3 = 3\cdot\xi^2 - 2\cdot\xi^3, \quad h_4 = -\xi^2 + \xi^3 .
$$

$h_1$ und $h_3$ gehören zu den Durchbiegungen $w_1$ und $w_2$ (Wert 1 am eigenen Ende, Neigung null an beiden
Enden). $h_2$ und $h_4$ gehören zu den Verdrehungen (Wert null an beiden Enden, Neigung 1 am eigenen Ende). Wie
überall in d2beam ist $\varphi = -w'$, deshalb stehen die Drehfunktionen mit dem Faktor $-L$ im Ansatz.

### Blasen für $u$ und $w$

Die Blasen sind

$$
\begin{aligned}
&\text{für } u: \quad \xi\cdot(1-\xi)\cdot(2\cdot\xi - 1)^j, & j &= 0 \ldots p-1 , \\
&\text{für } w: \quad \xi^2\cdot(1-\xi)^2\cdot(2\cdot\xi - 1)^j, & j &= 0 \ldots p-2 .
\end{aligned}
$$

- Der Faktor $\xi\cdot(1-\xi)$ ist an beiden Enden null. Das macht aus jeder Funktion eine Blase für $u$.
- Der Faktor $\xi^2\cdot(1-\xi)^2$ ist an beiden Enden null **und** hat dort die Neigung null (doppelte Nullstelle). Das
  macht aus jeder Funktion eine Blase für $w$.
- Der Faktor $(2\cdot\xi - 1)^j$ läuft von $-1$ am Anfang über $0$ in der Mitte bis $+1$ am Ende. Er erhöht mit jedem
  $j$ den Grad um eins. Bei geradem $j$ ist die Blase symmetrisch zur Mitte, bei ungeradem $j$ antisymmetrisch
  (Bild 20.2 b und 20.3 b).

![Bild 20.2: Ansatzfunktionen für die Längsverschiebung $u$: a) Endfunktionen, b) Blasen, für das Bild auf den Größtwert 1 skaliert](bilder/ansatz_u){width=100%}

![Bild 20.3: Ansatzfunktionen für die Durchbiegung $w$: a) Hermite-Funktionen der Stabenden, b) Blasen, für das Bild auf den Größtwert 1 skaliert](bilder/ansatz_w){width=100%}

Zusammen lauten die Ansätze

$$
u(\xi) = (1-\xi)\cdot u_1 + \xi\cdot u_2 + \sum_{j=0}^{p-1} a_{j+1}\cdot\xi\cdot(1-\xi)\cdot(2\cdot\xi-1)^j ,
$$

$$
w(\xi) = h_1\cdot w_1 - L\cdot h_2\cdot\varphi_1 + h_3\cdot w_2 - L\cdot h_4\cdot\varphi_2 + \sum_{j=0}^{p-2} b_{j+1}\cdot\xi^2\cdot(1-\xi)^2\cdot(2\cdot\xi-1)^j .
$$

$a_k$ und $b_k$ sind die inneren Freiheitsgrade (Amplituden der Blasen). Der Vektor der Elementfreiheitsgrade ist

$$
\mathbf{d} = \big[\,u_1,\ w_1,\ \varphi_1,\ u_2,\ w_2,\ \varphi_2,\ a_1 \ldots a_p,\ b_1 \ldots b_{p-1}\,\big]^T .
$$

| Stabtyp | $u$ | $w$ | $\varepsilon_{ref}$, $\kappa$ | Freiheits­grade (innen) | exakt bei linearem Material und konstantem Querschnitt für |
|:-----------------------|:----:|:----:|:--------------:|:-----------:|:----------------------------------------|
| Bernoulli 1 | $\xi^2$ | $\xi^3$ | linear | 7 (1) | Knotenlasten, konstante Längslast $n$ |
| Bernoulli 2 | $\xi^3$ | $\xi^4$ | quadratisch | 9 (3) | konstante Querlast $q$, trapezförmige Längslast $n$ |
| Bernoulli 3 | $\xi^4$ | $\xi^5$ | kubisch | 11 (5) | trapezförmige Querlast $q$ und Längslast $n$ |
| Bernoulli 4 | $\xi^5$ | $\xi^6$ | quartisch | 13 (7) | quadratische Querlast $q$, kubische Längslast $n$ |

Die Ansätze sind **hierarchisch**: Bernoulli $p+1$ enthält alle Funktionen von Bernoulli $p$ und dazu eine
Blase für $u$ und eine für $w$. Ein höherer Stabtyp kann also nie schlechter rechnen als ein niedrigerer.

### Warum Blasen die Elementlösung exakt machen

Die Lösung eines Stabes setzt sich immer aus zwei Teilen zusammen:

1. dem Anteil aus den Verschiebungen und Verdrehungen der Stabenden, bei unbelastetem Stab. Beim Bernoulli-Balken
   mit konstantem $EI_y$ ist das ein Polynom 3. Grades, also genau der Raum der Hermite-Funktionen,
2. dem Anteil aus den Lasten **bei festgehaltenen Enden**. Er ist an beiden Enden null und hat dort die Neigung
   null, er ist also selbst eine Blase.

Beim Timoshenko-Stab steckt der zweite Anteil in den Volleinspanngrößen und der Partikulärlösung (Kapitel 7 und 9).
Beim Schichtenstab übernehmen das die Blasen. Bild 20.4 zeigt es am Träger unter der Gleichstreckenlast $q$:

- **Beidseitig eingespannt** (a): Alle Endfreiheitsgrade sind null, der Hermite-Anteil verschwindet. Die exakte
  Biegelinie ist

  $$
  w = \frac{q\cdot L^4}{24\cdot EI_y}\cdot\xi^2\cdot(1-\xi)^2 ,
  $$

  also genau die erste Blase für $w$ ($j = 0$). Bernoulli 2 trifft sie exakt. Bernoulli 1 hat keine Blase
  für $w$ und liefert im Element $w = 0$.
- **Gelenkig gelagert** (b): Die Enden verdrehen sich um $\varphi = \mp q\cdot L^3/(24\cdot EI_y)$. Der Hermite-Anteil ist
  $\frac{q\cdot L^4}{24\cdot EI_y}\cdot\xi\cdot(1-\xi)$ mit $4/384\cdot q\cdot L^4/EI_y$ in Feldmitte. Dazu kommt **dieselbe** Blase wie in a mit
  $1/384\cdot q\cdot L^4/EI_y$. Zusammen ergibt das die exakte Durchbiegung $5/384\cdot q\cdot L^4/EI_y$.

![Bild 20.4: Biegelinie eines Elements unter Gleichstreckenlast als Summe aus Hermite-Anteil (Endverformungen) und Blase (Verformung bei festgehaltenen Enden)](bilder/blase_beispiel){width=100%}

Für $u$ gilt dasselbe: Ein Stab mit konstanter Längslast $n$, der an beiden Enden längs gehalten ist, hat die
Verschiebung $u = \frac{n\cdot L^2}{2\cdot EA}\cdot\xi\cdot(1-\xi)$, die erste Blase für $u$. Schon Bernoulli 1 rechnet sie
exakt.

**Was bei zu niedrigem Grad passiert.** Mit einem Element und Gleichstreckenlast liefert Bernoulli 1 am
gelenkig gelagerten Träger nur den Hermite-Anteil: $w = 1/96\cdot q\cdot L^4/EI_y$ statt $5/384$ in Feldmitte (80 %), und das
Moment aus der zweiten Ableitung des Ansatzes wäre konstant $q\cdot L^2/12$ statt $q\cdot L^2/8$ in Feldmitte. Die
Knotenverdrehungen sind trotzdem exakt, und die Zustandslinien von $N$, $V$ und $M$, die d2beam aus dem
Gleichgewicht mit den Stabendkräften bestimmt (Abschnitt 20.7), stimmen ebenfalls. Unter der Dreieckslast
$q\cdot\xi$ ist die Durchbiegung bei $L/4$ mit Bernoulli 1, 2 und 3 das 0,85-, 1,016- und 1,000-Fache des exakten
Werts $109/24576\cdot q\cdot L^4/EI_y$ (Skript `schichtenstab_ansatz.py`).

**Blasen und Endfreiheitsgrade sind entkoppelt.** Bei konstantem Querschnitt und Bezugsachse in der ideellen
Schwerachse ($ES_y = 0$) sind alle Einträge der Steifigkeitsmatrix zwischen Blasen und Endfreiheitsgraden null. Für
Bernoulli 1 ist

$$
\mathbf{k} =
\begin{bmatrix}
\frac{EA}{L} & 0 & 0 & -\frac{EA}{L} & 0 & 0 & 0 \\
0 & \frac{12\cdot EI_y}{L^3} & -\frac{6\cdot EI_y}{L^2} & 0 & -\frac{12\cdot EI_y}{L^3} & -\frac{6\cdot EI_y}{L^2} & 0 \\
0 & -\frac{6\cdot EI_y}{L^2} & \frac{4\cdot EI_y}{L} & 0 & \frac{6\cdot EI_y}{L^2} & \frac{2\cdot EI_y}{L} & 0 \\
-\frac{EA}{L} & 0 & 0 & \frac{EA}{L} & 0 & 0 & 0 \\
0 & -\frac{12\cdot EI_y}{L^3} & \frac{6\cdot EI_y}{L^2} & 0 & \frac{12\cdot EI_y}{L^3} & \frac{6\cdot EI_y}{L^2} & 0 \\
0 & -\frac{6\cdot EI_y}{L^2} & \frac{2\cdot EI_y}{L} & 0 & \frac{6\cdot EI_y}{L^2} & \frac{4\cdot EI_y}{L} & 0 \\
0 & 0 & 0 & 0 & 0 & 0 & \frac{EA}{3\cdot L}
\end{bmatrix} .
$$

Der obere Block ist die bekannte Matrix des Bernoulli-Balkens. Der Grund: Die Ableitung einer Blase hat über das
Element das Integral null (sie beginnt und endet bei null), und die Ableitungen der Endfunktionen sind dort, wo sie
mit ihr multipliziert werden, konstant bzw. linear. Für dich heißt das: Unter reinen Knotenlasten bleiben die
Blasen null, und der Schichtenstab rechnet wie der Bernoulli-Balken. Die Blasen werden nur von Lasten im Feld
angeregt. Mit $ES_y \ne 0$, mit Voute oder mit nichtlinearem Material koppeln sie, dann rechnet d2beam beides
zusammen.

### Innere Freiheitsgrade im Gesamtsystem

d2beam kondensiert die inneren Freiheitsgrade nicht heraus. Jede Blase bekommt eine eigene Gleichung im
Gesamtsystem, hinter den Freiheitsgraden der Gelenke des Elements. Eine Transformation brauchen sie nicht: An
ihnen hängt kein Knoten, kein Lager, kein Gelenk und kein starres Ende. Die sechs Endfreiheitsgrade laufen dagegen
wie beim Timoshenko-Stab über die Transformation aus Kapitel 5. Das Gleichungssystem wird damit etwas größer
(Bernoulli 3: fünf Gleichungen mehr je Element), dafür bleibt die Tangente in der nichtlinearen Rechnung
konsistent, und die Verformungen im Feld lassen sich direkt aus den Ansätzen auswerten.

## Numerische Integration entlang des Stabes

Die Steifigkeit wird entlang des Stabes numerisch integriert, weil sich bei nichtlinearem Material $EA$, $ES_y$ und
$EI_y$ von Punkt zu Punkt ändern. In den Stabeigenschaften wählst du unter **Integration entlang des Stabes** das
Verfahren und die Zahl der Punkte $n$:

- **Gauss** integriert Polynome bis zum Grad $2\cdot n - 1$ exakt. Die Punkte liegen im Inneren.
- **Lobatto** integriert Polynome bis zum Grad $2\cdot n - 3$ exakt. Zwei Punkte liegen an den Stabenden. Das ist bei
  nichtlinearem Material nützlich, weil am Stabende oft das größte Moment und damit der stärkste Riss liegt.

![Bild 20.5: Integrationspunkte für Bernoulli 3; die Größe der Punkte zeigt das Gewicht](bilder/int_punkte){width=85%}

Bei konstantem Querschnitt und linearem Material hat der Integrand von $\mathbf{k}$ den Grad $2\cdot p$. Daraus folgt die
Mindestzahl der Punkte:

| Stabtyp | Grad des Integranden | Gauss mindestens | Lobatto mindestens |
|:-----------------|:------:|:------:|:------:|
| Bernoulli 1 | 2 | 2 | 3 |
| Bernoulli 2 | 4 | 3 | 4 |
| Bernoulli 3 | 6 | 4 | 5 |
| Bernoulli 4 | 8 | 5 | 6 |

Bei einer Voute ist $EI_y \sim b\cdot h^3$ bis zu vier Grade höher, d2beam empfiehlt dann zwei Punkte mehr. Voreingestellt
ist Lobatto mit der Mindestzahl. Nimmst du weniger Punkte, erscheint ein Hinweis. Bei nichtlinearem Material
erfassen mehr Punkte die Rissbereiche feiner. Lastvektor, Massenmatrix, Bettung und geometrische Matrix
integriert d2beam immer mit 8 Gauss-Punkten (exakt bis Grad 15).

## Steifigkeitsmatrix und Lasten

**Steifigkeitsmatrix.** Mit den Ansatzfunktionen $N_{u,k}(\xi)$ und $N_{w,k}(\xi)$ (jeweils null, wenn die
Funktion $k$ zur anderen Verschiebung gehört) sind Dehnung und Krümmung

$$
\varepsilon_{ref} = \mathbf{b}_u^T\,\mathbf{d}, \quad b_{u,k} = \frac{1}{L}\,\frac{dN_{u,k}}{d\xi},
\qquad
\kappa = \mathbf{b}_\kappa^T\,\mathbf{d}, \quad b_{\kappa,k} = -\frac{1}{L^2}\,\frac{d^2N_{w,k}}{d\xi^2} ,
$$

und die Elementsteifigkeitsmatrix ist

$$
\mathbf{k} = \int_0^L
\begin{bmatrix} \mathbf{b}_u & \mathbf{b}_\kappa \end{bmatrix}
\begin{bmatrix} EA & ES_y \\ ES_y & EI_y \end{bmatrix}
\begin{bmatrix} \mathbf{b}_u^T \\ \mathbf{b}_\kappa^T \end{bmatrix} dx
\approx \sum_g w_g\cdot L\cdot \big( \ldots \big)_{\xi_g} .
$$

$EA$, $ES_y$ und $EI_y$ kommen in jedem Integrationspunkt $\xi_g$ aus der Integration über die Schichten. Bei linearem
Material sind sie im spannungslosen Zustand berechnet, bei nichtlinearem Material sind es die Tangenten im
aktuellen Zustand (Abschnitt 20.10).

**Teilelemente.** Jeder Stab wird für die Berechnung an Einzellasten, an Anfang und Ende von Teilstreckenlasten
und an jeder Grenze eines Bewehrungssatzes geteilt (Kapitel 8). In jedem Teilelement ist die Bewehrung also
konstant, und die exakte Lösung bleibt ein Polynom.

**Lastvektor.** Für eine Streckenlast mit $p_x$ längs und $p_z$ quer, linear zwischen Anfang und Ende des
Teilelements, gilt

$$
f_k = \int_0^L \big( N_{u,k}\cdot p_x + N_{w,k}\cdot p_z \big)\,dx ,
$$

für die Temperatur

$$
f_k = \int_0^L \big( b_{u,k}\cdot N_T + b_{\kappa,k}\cdot M_T \big)\,dx .
$$

Die Lasten wirken auch auf die Blasen. Gerade dort entsteht der Anteil bei festgehaltenen Enden aus
Abschnitt 20.4. Das **Eigengewicht** kommt aus der Bruttofläche des Betons und der Wichte des Schichtenquerschnitts,
bei einer Voute als Trapezlast.

## Schnittgrößen, Verformungen und Spannungen

**Zustandslinien.** $N$, $V$ und $M$ entlang des Stabes bestimmt d2beam wie beim Timoshenko-Stab aus dem
Gleichgewicht mit den Stabendkräften und den Lasten (Kapitel 9). Sie sind damit auch dann richtig, wenn der Ansatz
zu grob ist. Die Verformungen $u$, $w$ und $\varphi$ kommen dagegen aus den Ansatzfunktionen mit den Endwerten
**und** den Amplituden der Blasen.

**Spannungen.** Zu $N$ und $M$ an einer Stelle $x$ sucht d2beam $\varepsilon_{ref}$ und $\kappa$ so, dass der
Querschnitt genau diese Schnittgrößen liefert (Newton am Querschnitt). Bei linearem Material ist das eine
$2 \times 2$-Gleichung, bei nichtlinearem Material eine Iteration. Daraus folgen die Spannungen im Beton an jeder
Polygonzeile und in jeder Lage. Im Bedienfeld **Zustand II (gerissen)** kannst du die Spannungen der linearen
Rechnung zusätzlich mit den nichtlinearen Kennlinien aus Abschnitt 20.10 anzeigen lassen: gleiche Schnittgrößen,
aber gerissener Querschnitt. Rechnest du mit nichtlinearem Material, stecken die Risse schon in der Rechnung. Das Häkchen
bewirkt dann nichts und fehlt im Bedienfeld.

Den Verlauf über die Querschnittshöhe siehst du in der Grafik: Schalte **Spannungen σ** ein, wähle einen einzelnen Lastfall,
eine Kombination oder eine Bauphase und fahre mit der Maus auf den Stab. An der Stelle des Cursors erscheint der Querschnitt mit der
Betonspannung, der Spannung im Betonstahl ($\sigma_s$, im Riss $\sigma_{sr}$) und der Spannung im Spannglied ($\sigma_p$).

**Hauptspannungen und Risse.** Die Schubspannung folgt aus dem Gleichgewicht eines Stabstücks $dx$. Ist $F(x,z)$
die Längskraft aller Fasern oberhalb der Höhe $z$, dann ist

$$
\tau(z)\cdot b(z) = -\frac{\partial F(x,z)}{\partial x} .
$$

Im ungerissenen Zustand ist das das bekannte $\tau = V\cdot S_y/(I_y\cdot b)$. Im gerissenen Zustand folgt es von selbst der
verschobenen Nulllinie: In der gerissenen Zugzone ändert sich $F$ nur über die Stahlkraft, $\tau$ ist dort bis zur
Bewehrung etwa $V/(b\cdot z)$. d2beam bildet $\partial F/\partial x$ als Differenzenquotient. An den Stellen
$x - \delta$, $x$ und $x + \delta$ wird jeweils der Querschnitt für die linear fortgesetzten Schnittgrößen
$N + \Delta x\cdot N'$ und $M + \Delta x\cdot V$ gelöst. Aus $\sigma_x$ und $\tau$ ergeben sich die Hauptspannungen
$\sigma_1$, $\sigma_2$ und ihre Richtung. Die Grafik **Hauptspannungen, Risse** zeigt einen Rissstrich senkrecht zu
$\sigma_1$, wo $\sigma_1 \ge f_{ctm}$ ist. Mit **Zustand II** zeigt sie dort, wo der Beton schon durch Biegung
gerissen ist, den Biegeriss senkrecht zur Stabachse. Die Hauptspannungen sind eine Anzeige: Sie wirken nicht auf die Steifigkeit zurück, und
Bügel oder Druckstreben gibt es im Modell nicht.

## Theorie II. Ordnung und Knicken

d2beam kennt zwei Arten.

**Art A, linearisiert (lineares Material).** Wie beim Timoshenko-Stab (Kapitel 11) wird die Steifigkeit mit der
Normalkraft $N$ des Teilelements aus dem vorigen Iterationsschritt korrigiert:

$$
\mathbf{k} = \mathbf{k}_0 + N\cdot\mathbf{G}, \qquad \mathbf{G} = \int_0^L \mathbf{b}_w\,\mathbf{b}_w^T\,dx,
\qquad w' = \mathbf{b}_w^T\,\mathbf{d} .
$$

$\mathbf{G}$ läuft über **alle** Ansatzfunktionen für $w$, auch über die Blasen. Druck ist negativ, eine
Druckkraft macht den Stab also weicher. Zugkräfte versteifen wie beim Timoshenko-Stab nicht. Mit der Option
P-Δ enthält $\mathbf{G}$ nur die Sehnendrehung. Die Knickeigenwerte folgen aus Kapitel 12 mit
$\mathbf{K}_G = -N\cdot\mathbf{G}$ über alle Freiheitsgrade. Ersatzimperfektionen wirken als Ersatzlast
$N\cdot\mathbf{G}\,\mathbf{d}_0$. Die parabelförmige Stabvorverformung liegt dabei schon im Raum der Hermite-Funktionen.

**Art B, von Kármán (nichtlineares Material).** Mit nichtlinearem Material rechnet d2beam geometrisch nichtlinear
mit der Dehnung

$$
\varepsilon_{ref} = u' + w_0'\cdot w' + \tfrac12\cdot w'^2 ,
$$

$w_0$ ist die Vorverformung (Schiefstellung und Stabvorverformung). Die Normalkraft $N(x)$ darf sich dabei entlang
des Stabes ändern, und Zug versteift, wie es aus der Dehnung folgt. Die Tangente enthält den Anteil
$\int N(x)\cdot\mathbf{b}_w\,\mathbf{b}_w^T\,dx$. Für $\alpha_{cr}$ im erreichten Zustand löst d2beam

$$
\big(\mathbf{K}_{T,0} - \alpha_{cr}\cdot\mathbf{K}_G\big)\,\boldsymbol\phi = \mathbf{0}, \qquad
\mathbf{K}_G = -\int_0^L N(x)\cdot\mathbf{b}_w\,\mathbf{b}_w^T\,dx ,
$$

mit der Tangente $\mathbf{K}_{T,0}$ ohne diesen Anteil. Bei linearem Material und kleinen Verformungen ist das
dasselbe $\alpha_{cr}$ wie bei Art A. Auf einem fallenden Ast der Last-Verformungs-Kurve ist $\alpha_{cr} < 1$:
Der Zustand wäre unter Laststeuerung nicht stabil, d2beam gibt dann einen Hinweis.

## Dynamik

Die konsistente Massenmatrix kommt aus dem Bruttoquerschnitt des Betons mit der Dichte $\rho$ = Wichte$/g$,
$g = 10\ \mathrm{m/s^2}$, und läuft über alle Ansatzfunktionen:

$$
m_{ab} = \int_0^L \rho\cdot\Big( A\cdot(N_{u,a}\cdot N_{u,b} + N_{w,a}\cdot N_{w,b}) + I_y\cdot N_{w,a}'\cdot N_{w,b}' - S_y\cdot(N_{u,a}\cdot N_{w,b}' + N_{w,a}'\cdot N_{u,b}) \Big)\,dx .
$$

$A$, $S_y$ und $I_y$ sind Fläche, statisches Moment und Trägheitsmoment des Bruttoquerschnitts um die Bezugsachse. Die
Glieder mit $I_y$ und $S_y$ (Drehträgheit aus $u(z) = u_0 - z\cdot w'$) rechnet d2beam nur mit der Option
**Drehträgheit der Querschnitte**. Liegt die Bezugsachse nicht im Schwerpunkt, koppelt $-\rho\cdot S_y$ Längs- und
Biegeschwingung.

Bei der Bodenbeschleunigung (Kapitel 16) bewegt sich das ganze Bauwerk als starrer Körper. Diese Bewegung
beschreiben die Endfunktionen allein, die Blasen sind daran nicht beteiligt. Im Einflussvektor $\mathbf{r}$ stehen
deshalb an den inneren Freiheitsgraden Nullen, auch beim schrägen Stab.

Die Stabendgrößen enthalten wie beim Timoshenko-Stab die Trägheitskräfte $\mathbf{M}_e\,\ddot{\mathbf{u}}_e$ (Abschnitt 13.9), hier mit den inneren
Freiheitsgraden der Blasen.

## Nichtlineares Material

### Kennlinien

Mit der Option **Materialeigenschaften nichtlinear** rechnet jede Faser mit ihrer Kennlinie (Bild 20.6). Die
Werte kommen aus der Festigkeitsklasse des Schichtenquerschnitts und der Stahlsorte des Bewehrungssatzes
(Mittel- bzw. charakteristische Werte, ohne Teilsicherheitsbeiwerte).

**Beton auf Druck** nach EC 2, 3.1.5, mit $\eta = \varepsilon_c/\varepsilon_{c1}$ und
$k = 1{,}05\cdot E_{cm}\cdot\varepsilon_{c1}/f_{cm}$ (Stauchung und Spannung hier als Beträge):

$$
\frac{\sigma_c}{f_{cm}} = \frac{k\cdot\eta - \eta^2}{1 + (k - 2)\cdot\eta}, \qquad 0 \le \varepsilon_c \le \varepsilon_{cu1} .
$$

Jenseits von $\varepsilon_{cu1}$ trägt die Faser nicht mehr, d2beam meldet Druckversagen.

**Beton auf Zug** linear mit $E_{cm}$ bis $f_{ctm}$, danach reißt er und trägt keinen Zug mehr ($\sigma = 0$). Es
gibt bewusst keinen abfallenden Ast: Die Mitwirkung des Betons zwischen den Rissen steckt im Zuggurt der
Bewehrung (unten), so wird sie genau einmal gezählt. Ohne Betonklasse (freie Werte) hat der Beton keine
Zugfestigkeit und ist auf Druck linear.

**Betonstahl** bilinear: $E_s$ bis $f_{yk}$, dann Verfestigung bis $k\cdot f_{yk}$ bei $\varepsilon_{uk}$, für Zug und
Druck gleich.

![Bild 20.6: Kennlinien: a) Beton nach EC 2 (Zugast überhöht), b) Betonstahl bilinear und mit Zuggurt](bilder/schicht_material){width=100%}

### Zuggurt: Zugversteifung über die Bewehrung

Reißt der Beton in der Höhe einer Lage, rechnet die Lage mit dem **Zuggurtmodell** (Marti u. a.). Zwischen zwei
Rissen im Abstand $s_r$ gibt der Stahl über den Verbund Kraft an den Beton ab (Bild 20.7). Die Verbundspannung ist
starr-plastisch: $\tau_{b0} = 2\cdot f_{ctm}$, solange der Stahl elastisch ist, und $\tau_{b1} = f_{ctm}$, wenn er fließt.
Damit fällt die Stahlspannung vom Wert $\sigma_{sr}$ im Riss linear mit der Steigung $4\cdot\tau_b/\varnothing$ zur
Mitte hin ab.

![Bild 20.7: Zuggurt zwischen zwei Rissen: Stahlspannung mit dem Höchstwert im Riss, mittlere Stahldehnung und Betonspannung](bilder/zuggurt){width=85%}

Für die Kinematik zählt die **mittlere** Stahldehnung $\varepsilon_{sm}$, für das Gleichgewicht im Riss die
Spannung $\sigma_{sr}$. Solange der Stahl elastisch ist, gilt

$$
\varepsilon_{sm} = \frac{\sigma_{sr}}{E_s} - \frac{\tau_{b0}\cdot s_r}{E_s\cdot\varnothing} .
$$

Die Kennlinie der Lage ist also gegenüber dem blanken Stahl nach links verschoben, der Querschnitt wird steifer
(Bild 20.6 b). Fließt der Stahl im Riss schon, während er zwischen den Rissen noch elastisch ist, mittelt d2beam
über beide Bereiche. Für $\varepsilon_{sm}$ über dem Wert bei $k\cdot f_{yk}$ reißt die Lage.

Der Rissabstand ist

$$
s_r = \lambda\cdot s_{r0}, \qquad s_{r0} = \frac{\varnothing\cdot(1 - \rho)}{4\cdot\rho}, \qquad \rho = \frac{A_s}{A_{c,wirk}} ,
$$

mit $\lambda$ zwischen 0,5 und 1 (Voreinstellung 2/3, im Schichtenquerschnitt einstellbar). $A_{c,wirk}$ ist der
Streifen der Höhe $h_{c,eff} = \min(2{,}5\cdot(h - d),\ h/2)$ am näheren Rand, aber nur so weit, wie der Beton dort
gerissen ist. Ist der Querschnitt oben und unten gerissen, zählt der ungerissene Beton dazwischen nicht mit. Alle Lagen im selben Streifen tragen gemeinsam. Die Rissbreite ist
$w_r = s_r\cdot(\varepsilon_{sm} - \varepsilon_{cm})$ mit der mittleren Betondehnung
$\varepsilon_{cm} = \tau_{b0}\cdot s_r\cdot\rho/\big(\varnothing\cdot(1-\rho)\cdot E_{cm}\big)$. Im Spannungsschnitt siehst du je
Lage $\sigma_{sr}$, $s_r$ und $w_r$. Ohne Durchmesser der Lage oder ohne Betonklasse rechnet die Lage auch im
gerissenen Beton mit blankem Stahl.

### Rissgedächtnis

Ein einmal gerissener Beton trägt auch dann keinen Zug mehr, wenn die Dehnung wieder kleiner wird. Druck überträgt
er weiter, der Riss schließt sich. Deshalb merkt sich jeder Integrationspunkt, wie tief er von oben und von unten
gerissen ist. Weil die Dehnung linear über die Höhe ist, reicht ein Riss immer von einem Rand nach innen. Mit Kriechen
und Schwinden kann er auch im Inneren liegen, darum merkt sich d2beam die Risse als Liste von Bereichen. Jede Iteration beginnt beim zuletzt bestätigten Stand. So hängt die Antwort nur von der
aktuellen Verformung ab und nicht davon, welche Zustände der Newton auf dem Weg dorthin ausprobiert hat. Erst wenn
ein Lastschritt konvergiert, wird der neue Stand bestätigt.

### Normalkraft im gerissenen Querschnitt: gemischte Formulierung

Im reinen Weggrößenelement kommt $\varepsilon_{ref} = u'$ aus dem Ansatz, und im Integrationspunkt ist

$$
N(x) = EA_t(x)\cdot\varepsilon_{ref}(x) + ES_{y,t}(x)\cdot\kappa(x)
$$

mit den Tangenten $EA_t$, $ES_{y,t}$ des Querschnitts. Reißt der Querschnitt, wandert die Nulllinie weit von der
Bezugsachse weg, $ES_{y,t}$ wird groß und ändert sich mit der Risstiefe von Punkt zu Punkt. Damit z. B. in einem
Biegeträger $N = 0$ bleibt, müsste $\varepsilon_{ref} = -ES_{y,t}\cdot\kappa/EA_t$ sein, eine gebrochen rationale Funktion, die
kein Polynomansatz für $u$ darstellen kann. Der Rest erscheint als Fehler in $N$ von der Größenordnung der
Stahlzugkraft, und der Querschnitt rechnet mit einer falschen Risstiefe.

d2beam verwendet deshalb voreingestellt eine **gemischte Formulierung**. Die Normalkraft ist ein eigenes Feld vom
Grad $p$ (Legendre-Polynome $P_i$):

$$
N(x) = \sum_i n_i\cdot P_i(x) .
$$

In jedem Integrationspunkt folgt $\varepsilon_{ref}$ aus der Bedingung, dass der Querschnitt zu $\varepsilon_{ref}$ und
$\kappa = -w''$ genau die Normalkraft $N(x)$ liefert. Die Verträglichkeit mit $u$ gilt im Mittel,

$$
\int_0^L P_i\cdot\big(u' - \varepsilon_{ref}\big)\,dx = 0 .
$$

Mit der Querschnittstangente $k_{11} = EA_t$, $k_{12} = ES_{y,t}$, $k_{22} = EI_{y,t}$ ist linearisiert

$$
d\varepsilon_{ref} = \frac{dN - k_{12}\cdot d\kappa}{k_{11}}, \qquad
dM = \frac{k_{12}}{k_{11}}\cdot dN + \bar k_{22}\cdot d\kappa, \qquad \bar k_{22} = k_{22} - \frac{k_{12}^2}{k_{11}} .
$$

Die Koeffizienten $n_i$ bestimmt d2beam im Element und kondensiert sie heraus. Die Elementtangente ist

$$
\mathbf{k}_T = \mathbf{G}_N^T\,\mathbf{H}^{-1}\,\mathbf{G}_N + \int_0^L \bar k_{22}\cdot\mathbf{b}_\kappa\,\mathbf{b}_\kappa^T\,dx,
\qquad
\mathbf{H} = \int_0^L \frac{\mathbf{P}\,\mathbf{P}^T}{k_{11}}\,dx, \qquad
\mathbf{G}_N = \int_0^L \mathbf{P}\,\Big(\mathbf{b}_u + \frac{k_{12}}{k_{11}}\cdot\mathbf{b}_\kappa\Big)^T dx .
$$

Nach außen hat das Element dieselbe Schnittstelle wie vorher. Bei linearem Material ist $N = EA\cdot u' + ES_y\cdot\kappa$
ohnehin ein Polynom vom Grad $p$, und beide Formulierungen liefern dasselbe. Nach Theorie II. Ordnung steht in der
Verträglichkeit $u' + w_0'\cdot w' + \frac12\cdot w'^2$ statt $u'$. Weil $\frac12\cdot w'^2$ dabei nur im Mittel auf den Grad von
$N$ projiziert wird, wird das Element bei längs gehaltenen Stäben mit großer Durchbiegung nicht zu steif
(kein Membranlocking).

### Lastschritte und Versagen

Die nichtlineare Rechnung läuft über die Kombinationen mit Laststeigerung oder Wegsteuerung wie bei den
nichtlinearen Federn (Abschnitt 15.6 und 15.7). In jedem Schritt iteriert d2beam mit dem Newton-Verfahren und der
Tangente aus den Integrationspunkten. Wo ein Riss beim Weiterbelasten tiefer wird, enthält die Tangente auch den
Anteil der wandernden Risskante. Dadurch konvergiert der Newton schneller. Damit er unter Laststeuerung auf dem
ansteigenden Ast bleibt, begrenzt d2beam diesen Anteil auf 5 % der Biegesteifigkeit ohne ihn. Nur bei der
Wegsteuerung rechnet d2beam mit der vollen Tangente, damit auch fallende Äste mit ihrer echten Steigung verfolgt
werden.

Schichtenstäbe mit nichtlinearem Material rechnen mit mindestens 50 Iterationen je Schritt. Lässt sich die volle
Last einer Kombination nicht in einem Schritt erreichen, teilt d2beam sie automatisch in Laststufen und gibt einen
Hinweis. Wie bei den Federn nennt d2beam die Ereignisse der Laststeigerung je Teilelement: erster Riss, Stahl
fließt, Beton auf Druck versagt. Konvergiert ein Schritt nicht mehr, endet die Laststeigerung. Der
Laststeigerungsfaktor des letzten konvergierten Schritts ist dann die Traglast des Modells. Die Meldung nennt die
größte Betonstauchung im letzten Zustand und den Stab, in dem sie auftritt. Liegt sie nahe an
$\varepsilon_{cu1}$, hat der Beton auf Druck versagt.

## Vorspannung mit sofortigem Verbund und Spannschloss

**Spannglied.** Ein Spannglied liegt auf einer Geraden, auf der ein oder mehrere Schichtenstäbe lückenlos
hintereinander liegen und in dieselbe Richtung laufen. Du legst es über **Selektierte Stäbe editieren → Spannglied
anlegen** an. Sein Verlauf ist die Höhe $\bar z(s)$ der Spanngliedachse (Abstand von der Ober- bzw. Unterkante des
Querschnitts) über der Lauflänge $s$ ab dem Anfang der Geraden. Du gibst Punkte $(s_i, \bar z_i)$ ein, jeder ist
entweder ein Hoch- oder Tiefpunkt (Tangente parallel zur Stabachse) oder frei (Anker, Knick). Zwischen zwei Punkten
mit $d = s_{i+1} - s_i$ gilt:

- beide Hoch-/Tiefpunkte: zwei Parabeln mit gemeinsamer Tangente im Wendepunkt bei $s_i + w\cdot d$
  ($0 < w < 1$). Mit $d_1 = w\cdot d$ und $d_2 = d - d_1$ ist
  $$
  \bar z = \bar z_i + a_1\,(s - s_i)^2 \;\text{ bis zum Wendepunkt}, \qquad
  \bar z = \bar z_{i+1} + a_2\,(s - s_{i+1})^2 \;\text{ danach},
  $$
  $$
  a_2 = \frac{\bar z_i - \bar z_{i+1}}{d_2\cdot d}, \qquad a_1 = -a_2\cdot\frac{d_2}{d_1} .
  $$
  Der Wendepunkt liegt dann auf der Sehne zwischen den beiden Punkten.
- ein Hoch-/Tiefpunkt: eine Parabel mit dem Scheitel dort, $\bar z = \bar z_S + (\bar z_F - \bar z_S)\,(s - s_S)^2/d^2$
  ($S$ = Scheitelpunkt, $F$ = freier Punkt),
- beide frei: eine Gerade.

So hat das Spannglied über alle Stäbe eine stetige Tangente, auch dort, wo zwei Stäbe aneinanderstoßen. Beim
Rechnen bekommt jeder Stab sein Stück. Die Punkte, Wendepunkte und Enden der Übertragungslängen sind zusätzliche
Teilungspunkte, damit $\bar z(x)$ in jedem Teilelement ein Polynom 2. Grades ist.

**Spannstahl.** Die Fläche $A_p$ und das Material kommen aus einem Bewehrungssatz der Art **Spannstahl**: $A_p$ ist
die Summe seiner Zeilen, $E_p$ und die Sorte (Kennwerte $f_{p0,1k}$, $f_{pk}$, $\varepsilon_{uk}$) stehen im Satz. Das
Spannglied ist im Querschnitt eine Lage wie eine Bewehrungslage: eine Punktfläche $A_p$ in der Höhe $\bar z(x)$, an der
der Beton abgezogen wird (Nettoquerschnitt). Es wirkt mit seiner Steifigkeit in $EA$, $ES_y$ und $EI_y$ mit. Zur
ideellen Bezugsachse zählt es nicht, damit die Systemlinie nicht vom Spannglied abhängt.

**Vorspannung als Vordehnung.** Die Vorspannung $\sigma_{p0}$ ist eine Elementlast **Vorspannung** im Lastfall. Sie
gilt für alle Spannglieder im Stab oder für ein gewähltes. Beim sofortigen Verbund (Spannbett) wird der Spannstahl
gespannt, der Beton betoniert, und beim Lösen verkürzen sich Beton und Spannstahl gemeinsam. Das beschreibt eine
Vordehnung des Spannstahls

$$
\varepsilon_{p0} = \frac{\sigma_{p0}}{E_p} .
$$

Die mechanische Dehnung der Spannstahllage ist dann $\varepsilon_{ref} + z_p\cdot\kappa + \varepsilon_{p0}$, die des
Betons bleibt $\varepsilon_{ref} + z\cdot\kappa$ ($z$ ab Bezugsachse, nach unten positiv). Über die Übertragungslänge
$\ell_{pt}$ am Anfang und Ende des Spannglieds steigt $\varepsilon_{p0}$ linear von null auf den vollen Wert. Das ist
derselbe Weg wie bei der Temperatur: Der Lastvektor ist

$$
f_k = \int_0^L \big( b_{u,k}\cdot N_V + b_{\kappa,k}\cdot M_V \big)\,dx ,
$$

$N_V$ und $M_V$ sind die Schnittgrößen, die der Querschnitt bei $\varepsilon_{ref} = \kappa = 0$ mit der Vordehnung
liefert, mit umgekehrtem Vorzeichen. Für eine Lage allein ist das $N_V = E_p A_p\,\varepsilon_{p0} = P_0$ und
$M_V = P_0\cdot z_p$. In einer Kombination wird $\varepsilon_{p0}$ mit dem Faktor des Lastfalls multipliziert
(z. B. $0{,}9\cdot P$). Bei nichtlinearem Material steckt die Vordehnung in der Spannung des Spannstahls, der
bilinear bis $f_{p0,1k}$ und dann bis $f_{pk}$ bei $\varepsilon_{uk}$ läuft (ohne Zugversteifung).

**Was die Schnittgrößen bedeuten.** $N$ und $M$ sind die Schnittgrößen des **Gesamtquerschnitts** aus Beton,
Betonstahl und Spannstahl. Die Vorspannung ist eine innere Kraft: Im statisch bestimmten Träger sind $N = M = 0$, der
Träger verkürzt sich und hebt sich, Beton und Spannstahl stehen unter Eigenspannungen. Du siehst sie in den
Schichtspannungen (Zeile „Spannglied …“). Im statisch unbestimmten System entstehen aus der behinderten Verformung
Zwangschnittgrößen, das sind die bekannten statisch unbestimmten Anteile $M_{p,ind}$ der Vorspannung. Nach
Th. II. O. (Art A) erzeugt die innere Vorspannung deshalb auch keine Druckkraft, die knicken könnte, so wie es sein
soll.

**Beispiel.** Rechteck $30/60$ cm, $E_c = 33\,000$ MN/m², ein gerades Spannglied mit $A_p = 10$ cm², $E_p = 195\,000$
MN/m² und $\sigma_{p0} = 1000$ MN/m² ($P_0 = 1$ MN), $e = 20$ cm unter der Schwerachse, Einfeldträger $L = 10$ m. Mit
$k = E_p - E_c$:

$$
EA = E_c\cdot A_c + k\cdot A_p = 6102 \text{ MN}, \qquad ES_y = k\cdot A_p\cdot e = 32{,}4 \text{ MNm},
$$
$$
EI_y = E_c\cdot I_c + k\cdot A_p\cdot e^2 = 184{,}68 \text{ MNm}^2 .
$$

Aus $EA\cdot\varepsilon_{ref} + ES_y\cdot\kappa = -P_0$ und $ES_y\cdot\varepsilon_{ref} + EI_y\cdot\kappa = -P_0\cdot e$
folgen $\varepsilon_{ref} = -0{,}158$ ‰ und $\kappa = -1{,}055\cdot 10^{-3}$ 1/m. Damit hebt sich der Träger in der
Mitte um $\kappa\cdot L^2/8 = 13{,}19$ mm, die Randspannungen sind $+5{,}22$ (oben) und $-15{,}67$ MN/m² (unten), und
im Spannstahl bleiben $\sigma_p = \sigma_{p0} + E_p\,(\varepsilon_{ref} + e\cdot\kappa) = 927{,}98$ MN/m² (Test t59a).

**Spannschloss.** Ein Spannschloss $\delta_s$ verkürzt den Stab spannungsfrei um $\delta_s$. Beim Schichtenstab ist
es eine zusätzliche mechanische Dehnung $\delta_s/L$ aller Fasern (Beton, Betonstahl und Spannstahl), gleichmäßig
über den elastischen Teil verteilt. Im beidseitig festgehaltenen Stab ist $N = EA\cdot\delta_s/L$ (Test t59d).

**Zum Üben.** Das Tutorial Vorspannung rechnet drei Beispiele mit dem Timoshenko-Stab von Hand nach: ein gerades
Spannglied mit Übertragungslänge, ein parabelförmiges Spannglied mit Lastausgleich ($u = 8\,P_0\,f/L^2$) und einen
Zweifeldträger mit dem Zwangmoment $1{,}5\cdot P_0\cdot e_p$ über der Mittelstütze.

**Was es noch nicht gibt.** Nachträglicher Verbund (Spannen gegen den erhärteten Beton, Reibung), Verluste aus Kriechen, Schwinden und Relaxation beim Schichtenstab (dort pauschal über den Faktor in der Kombination, der
Timoshenko-Stab rechnet sie) und der Zuggurt um das Spannglied.

## Timoshenko-Stab mit Bewehrung und Spannglied (ideelle Querschnittswerte)

Bewehrungssätze und Spannglieder gibt es auch für den **Timoshenko-Stab** mit einem linear-elastischen Querschnitt
(Rechteck, Plattenbalken oder allgemein mit $A$, $I$, Schwerpunktabstand $z_{so}$ von der Oberkante, Höhe $h$ und
E-Modul $E$). Die Bewehrung legst du im Dialog Stab-Eigenschaften wie beim Schichtenstab auf den Stab, das Spannglied
über **Selektierte Stäbe editieren → Spannglied anlegen**. Der Stab rechnet dann linear mit **ideellen
Querschnittswerten**.

**Ideelle Werte.** Jede Bewehrungslage ist eine Punktfläche $A_s$ in der Höhe $\bar z_s$ (ab Oberkante) mit
$n = E_s/E$, das Spannglied eine Punktfläche $A_p$ in der Höhe $\bar z_p(x)$ mit $n_p = E_p/E$. Weil der Beton an
der Stelle der Lage schon in $A$ und $I$ steckt, zählt jede Lage mit dem Faktor $n - 1$. Die ideelle Schwerachse
kommt aus Beton und Betonstahl,

$$
\bar z_i = \frac{A\cdot z_{so} + \sum (n - 1)\,A_s\,\bar z_s}{A + \sum (n - 1)\,A_s} ,
$$

und die Systemlinie liegt dort. Dass sie etwas unter dem Betonschwerpunkt liegt, wird nicht als Exzentrizität
angesetzt (übliche Näherung). Das Spannglied läuft im Stab schräg oder gekrümmt; es zählt wie beim Schichtenstab
nicht zur Schwerachse, aber zur Steifigkeit:

$$
A_i = A + \sum (n - 1)\,A_s + (n_p - 1)\,A_p ,
$$
$$
I_i = I + A\,(z_{so} - \bar z_i)^2 + \sum (n - 1)\,A_s\,(\bar z_s - \bar z_i)^2 + (n_p - 1)\,A_p\cdot
\overline{e^2} ,
$$

$e(x) = \bar z_p(x) - \bar z_i$ ist der Abstand des Spannglieds von der Systemlinie (nach unten positiv) und
$\overline{e^2}$ sein quadratisches Mittel über das Teilelement. Der Timoshenko-Stab hat je Teilelement konstante Werte. Die
Kopplung von Normalkraft und Biegung, die ein Spannglied außerhalb der Achse eigentlich bringt ($ES_y$), fehlt hier;
der Schichtenstab hat sie. Eigengewicht und Masse kommen weiter aus der Bruttofläche $A$. Für die Bewehrung gilt das alles auch
beim Rubin-Stab mit konstantem Querschnitt (Abschnitt 11.6), Spannglieder gibt es dort nicht.

**Vorspannung.** Die Elementlast Vorspannung $\sigma_{p0}$ wirkt wie beim Schichtenstab als Vordehnung
$\varepsilon_{p0} = \sigma_{p0}/E_p$ des Spannstahls (sofortiger Verbund). Im Querschnitt sind das die Schnittgrößen

$$
N_V(x) = P_0\cdot a(x), \qquad M_V(x) = P_0\cdot a(x)\cdot e(x), \qquad P_0 = \sigma_{p0}\cdot A_p ,
$$

$a(x)$ ist der Anteil der Vorspannung (über die Übertragungslänge linear von 0 auf 1). Die Schnittgrößen des
Gesamtquerschnitts sind $N = EA_i\,\varepsilon + N_V$ und $M = EI_i\,\kappa + M_V$. Im Teilelement ist $e(x)$ eine
Parabel und $a(x)$ linear, $M_V$ also ein Polynom 3. Grades. d2beam rechnet den beidseitig eingespannten
Timoshenko-Stab damit geschlossen: Mit $N = \bar N$, $V = \bar V$, $M = \bar M_0 + \bar V x$ und

$$
\varepsilon = \frac{N - N_V}{EA_i}, \qquad \beta' = \kappa = \frac{M - M_V}{EI_i}, \qquad
w' = -\beta + \frac{V}{GA_s}
$$

($\beta$ Verdrehung des Querschnitts) folgen aus $u(L) = \beta(L) = w(L) = 0$

$$
\bar N = \frac{1}{L}\int_0^L N_V\,dx, \qquad
\bar V = \frac{12\,\big(I_1 - I_0 L/2\big)}{L^3 + 12\,\eta L}, \qquad \bar M_0 = \frac{I_0}{L} - \frac{\bar V L}{2},
$$

mit $I_0 = \int_0^L M_V\,dx$, $I_1 = \int_0^L x\,M_V\,dx$ und $\eta = EI_i/GA_s$. Diese Einspannkräfte sind der
Lastvektor; die Verformungen im Stab sind die Formfunktionen plus die Verformung des eingespannten Stabes. Weil die
Vorspannung keine äußere Last ist, sind die Schnittgrößen linear über den Stab (keine Umlenkkräfte im
Gesamtquerschnitt): im statisch bestimmten Träger $N = M = 0$, im unbestimmten System die Zwangschnittgrößen
$M_{p,ind}$.

**Theorie II. Ordnung.** Das Spannglied im Verbund liegt fest im Beton und verformt sich mit ihm. Seine Zugkraft und der Druck im
Beton heben sich im Gesamtquerschnitt auf, deshalb lässt die Vorspannung den Stab nicht knicken. Für die geometrische Steifigkeit
zählt nur die Normalkraft $N$ des Gesamtquerschnitts aus den äußeren Lasten. Die Krümmung aus der Vorspannung wirkt dagegen
wie eine Vorverformung und wächst unter der Druckkraft an. Zwischen den Knoten kommt zum Moment der Anteil $-N\cdot w$ aus der
Verformung des eingespannten Stabes dazu.

Beispiel: der Einfeldträger $L = 10$ m mit dem geraden Spannglied aus dem Beispiel unten, dazu am Ende die Druckkraft $F = 1500$ kN.
Mit der Krümmung $\kappa_0 = -P_0 e/EI_i$ aus der Vorspannung und $\alpha = \sqrt{F/EI_i}$ ist in Feldmitte

$$
w = \frac{\kappa_0}{\alpha^2}\left(\frac{1}{\cos(\alpha L/2)} - 1\right) = -13{,}50 \text{ mm}, \qquad M = F\cdot w = -20{,}26 \text{ kNm}
$$

statt $-12{,}42$ mm und $M = 0$ nach Theorie I. Ordnung. d2beam gibt mit zehn Teilelementen dieselben Werte. Ohne Teilung ist $M = -19{,}91$ kNm,
weil die Ansatzfunktionen aus der Theorie I. Ordnung stammen (Tests t124h und t124i). Ein Spannglied ohne Verbund geht nach Theorie
II. Ordnung nur im Schichtenstab.

Ohne Spannglied im Stab bleibt die Vorspannung beim Timoshenko-Stab zentrisch,
$N_V = \sigma_V\cdot A$, wie bisher.

**Spannungen.** Die Tabelle „Schichtspannungen“ zeigt für den Timoshenko-Stab mit Bewehrung die Spannungen an Anfang, Mitte
und Ende jedes Teilelements:

$$
\sigma_c(e) = \frac{N - N_V}{A_i} + \frac{M - M_V}{I_i}\,e, \qquad \sigma_s = n\cdot\sigma_c(e_s), \qquad
\sigma_p = n_p\cdot\sigma_c(e_p) + \sigma_{p0}\cdot a ,
$$

Beton an Ober- und Unterkante ($e = -\bar z_i$ und $e = h - \bar z_i$).

**Temperatur.** $T_s$ ist die Temperatur in der ideellen Schwerachse, $T(e) = T_s + \dfrac{T_u - T_o}{h}\,e$ die in der Höhe $e$:

$$
T_s = T_o + (T_u - T_o)\cdot\frac{\bar z_i}{h} .
$$

Hätten Beton und Stahl dasselbe $\alpha_T$, würde sich der Querschnitt wie in Abschnitt 7.5 mit $\alpha_T\,T_s$ dehnen und mit
$\alpha_T\,(T_u - T_o)/h$ krümmen, ohne Eigenspannungen. Der Stahl hat aber sein eigenes $\alpha_s$. Du gibst es im Bewehrungssatz ein, voreingestellt sind
$1{,}2\cdot 10^{-5}$ 1/K, beim Beton $1{,}0\cdot 10^{-5}$ 1/K. Der Stahl will sich also stärker dehnen, als der Beton es zulässt. Der Unterschied
wirkt wie eine negative Vordehnung, bei jeder Stahllage und beim Spannglied im Verbund in ihrer Höhe:

$$
N_V = -\sum E_s A_s\,(\alpha_s - \alpha_T)\,T(e_s), \qquad M_V = -\sum E_s A_s\,(\alpha_s - \alpha_T)\,T(e_s)\,e_s .
$$

Damit rechnet d2beam weiter wie mit der Vorspannung. In die Spannung des Stahls geht der Unterschied direkt ein:
$\sigma_s = n\,\sigma_c(e_s) - E_s\,(\alpha_s - \alpha_T)\,T(e_s)$. Auch im statisch bestimmten Stab entstehen so kleine
Eigenspannungen.

Beispiel: Rechteck $30/60$ cm, $E = 33\,000$ MN/m², unten $A_s = 10$ cm² bei $\bar z_s = 55$ cm, oben 0 K, unten 20 K, beide Enden
eingespannt. Mit $\bar z_i = 30{,}68$ cm ist $T_s = 10{,}23$ K, am Stahl sind es $18{,}33$ K:

$$
N = -\big(33\cdot 10^6\cdot 0{,}1851\cdot 10^{-5}\cdot 10{,}23 + 200\cdot 10^6\cdot 10^{-3}\cdot 0{,}2\cdot 10^{-5}\cdot 18{,}33\big)
= -(624{,}6 + 7{,}3) = -632{,}0 \text{ kN} .
$$

Dasselbe kommt heraus, wenn du Beton und Stahl getrennt festhältst, und der Schichtenstab gibt denselben Wert (Tests t130a bis t130c). Im
Einfeldträger sind $N$ und $M$ null, im Stahl bleiben $-6{,}6$ N/mm² als Eigenspannung.

**Beispiel.** Rechteck $30/60$ cm, $E = 33\,000$ MN/m², unten $A_s = 10$ cm² bei $\bar z_s = 55$ cm
($E_s = 200\,000$), gerades Spannglied $A_p = 10$ cm² bei $\bar z_p = 50$ cm ($E_p = 195\,000$,
$\sigma_{p0} = 1000$ MN/m², $P_0 = 1$ MN), Einfeldträger $L = 10$ m. Mit $n - 1 = 5{,}061$ und $n_p - 1 = 4{,}909$:

$$
\bar z_i = 30{,}68 \text{ cm}, \quad A_i = 0{,}1900 \text{ m}^2, \quad I_i = 0{,}005891 \text{ m}^4, \quad
e = 19{,}32 \text{ cm} .
$$

Statisch bestimmt ist $N = M = 0$, also $\kappa = -P_0 e/EI_i = -0{,}994\cdot 10^{-3}$ 1/m: der Träger hebt sich in der
Mitte um $\kappa L^2/8 = 12{,}42$ mm und verkürzt sich um $P_0 L/EA_i = 1{,}60$ mm. Die Spannungen sind
$+4{,}80$ (oben) und $-14{,}88$ MN/m² (unten), im Betonstahl $-80{,}2$ und im Spannstahl $931{,}5$ MN/m²
(Test t60a). Der Schichtenstab gibt für dasselbe Spannglied ohne Betonstahl $13{,}19$ mm (Test t59a).

## Kriechen, Schwinden und Relaxation beim Timoshenko-Stab mit Bewehrung und Spannglied

Kriecht und schwindet der Beton, wird er kürzer. Der Stahl im Verbund macht das nur gegen Widerstand mit: Betonstahl bekommt
Druck, das Spannglied verliert Zug. Dazu kommt die **Relaxation**: Unter konstanter Dehnung nimmt die Spannung im Spannstahl mit
der Zeit ab. d2beam rechnet beides beim Timoshenko-Stab in denselben Zeitschritten wie das Kriechen ohne Stahl (Kapitel 18).

**Was du eingibst.** Am Querschnitt die Betonparameter (Kriechen, Schwinden), im Spannstahlsatz die Relaxationsklasse mit
$\rho_{1000}$ und in der Kombination eine Dauer. Ohne Dauer bleibt alles elastisch. Auch ohne Betonparameter rechnet d2beam
die Relaxation, wenn die Kombination eine Dauer hat.

**Querschnitt.** Der Beton hat neben der elastischen Dehnung eine **freie Dehnung** aus Kriechen und Schwinden, die linear über die
Höhe verläuft, $\varepsilon_0(e) = e_0 + k_0\,e$. Das Spannglied hat den Spannungsverlust $\Delta\sigma_{pr}$ aus der Relaxation. Die
Querschnitte bleiben eben, also gilt für die Dehnung $\varepsilon$ und die Krümmung $\kappa$ des ganzen Querschnitts

$$
\varepsilon = \frac{N - N_V}{EA_i} + \varepsilon^*, \qquad \kappa = \frac{M - M_V}{EI_i} + \kappa^*,
$$
$$
\varepsilon^* = \frac{E\,(A_{cn}\,e_0 + S_{cn}\,k_0) + \sum A_p\,\Delta\sigma_{pr}}{EA_i},
$$
$$
\kappa^* = \frac{E\,(S_{cn}\,e_0 + I_{cn}\,k_0) + \sum A_p\,\Delta\sigma_{pr}\,e_p}{EI_i} .
$$

$A_{cn}$, $S_{cn}$ und $I_{cn}$ sind die Werte des Betons ohne die Flächen der Stahllagen, auf die ideelle Schwerachse
bezogen:

$$
A_{cn} = A_i - \sum n\,A_s - n_p\,A_p, \quad S_{cn} = -\sum n\,A_s\,e_s - n_p\,A_p\,e_p,
$$
$$
I_{cn} = I_i - \sum n\,A_s\,e_s^2 - n_p\,A_p\,\overline{e^2} .
$$

$\varepsilon^*$ und $\kappa^*$ sind die Vordehnung und die Vorkrümmung, mit denen der Stab wie in Abschnitt 18.3 weiterrechnet. In
statisch unbestimmten Systemen entstehen daraus von selbst die Umlagerungen der Zwangschnittgrößen.

**Spannungen.** Der Beton spürt nur seine elastische Dehnung, der Stahl die ganze:

$$
\sigma_c(e) = E\,\big[\varepsilon - e_0 + (\kappa - k_0)\,e\big], \quad
\sigma_s = E_s\,(\varepsilon + \kappa\,e_s), \quad
\sigma_p = \sigma_{p0}\,a + E_p\,(\varepsilon + \kappa\,e_p) - \Delta\sigma_{pr} .
$$

**Zeitschritt.** Weil Beton und Stahl die Kräfte untereinander umlagern, speichert d2beam hier als Spannungsgeschichte nicht $N$ und $M$, sondern die
Zuwächse der elastischen Betondehnung an drei Stellen je Abschnitt. Der Zuwachs im laufenden Schritt kriecht ab der
Schrittmitte mit $\varphi_h$ wie in Abschnitt 18.4. Die Steifigkeit bleibt dabei aber $EA_i$, $EI_i$, denn der Stahl
kriecht nicht. Der Kriechanteil kommt als freie Dehnung dazu, und d2beam wiederholt den Schritt, bis sich nichts mehr ändert.

**Relaxation** (EN 1992-1-1, 3.3.2). Mit $\mu = \sigma_p/f_{pk}$, $\rho_{1000}$ in % und der Zeit $t$ in Stunden ist bei konstanter Dehnung

$$
\frac{\Delta\sigma_{pr}}{\sigma_p} = c\cdot\rho_{1000}\cdot e^{k\mu}\cdot\left(\frac{t}{1000}\right)^{0{,}75\,(1-\mu)}\cdot 10^{-5} .
$$

| Klasse | Spannstahl | $c$ | $k$ | $\rho_{1000}$ |
|:--|:---------------------------|---:|---:|---:|
| 1 | Draht, Litze, normal | 5,39 | 6,7 | 8 % |
| 2 | Draht, Litze, niedrig | 0,66 | 9,1 | 2,5 % |
| 3 | Stäbe | 1,98 | 8,0 | 4 % |

Der Endwert gilt bei $t = 500\,000$ h (rund 57 Jahre). Sinkt $\sigma_p$ durch Kriechen und Schwinden, relaxiert der Stahl weniger. Das
erfasst d2beam mit dem **Verfahren der äquivalenten Zeit** (Anhang D): Zur Spannung im Zeitschritt und zum bisherigen Verlust
gehört eine Zeit $t_e$, nach der er bei konstanter Spannung gerade so groß wäre. Von dort geht es um $\Delta t$ weiter.
Als Spannung gilt das Mittel aus Anfang und Ende des Schritts ohne den Abzug der Relaxation.

In **Deutschland** ersetzt der Nationale Anhang (DIN EN 1992-1-1/NA:2013-04) die Absätze 3.3.2 (4) bis (7): Für die Relaxation gelten die
Angaben in der Zulassung des Spannstahls. Die Formeln oben sind dort also nur eine Näherung. Steht in der Zulassung ein anderer Wert nach
1000 Stunden, kannst du $\rho_{1000}$ anpassen; den zeitlichen Verlauf gibt weiter die Formel vor.

**Beispiel.** Rechteck $30/60$ cm, C30/37 mit $E = 33\,000$ MN/m², $RH = 50$ %, Belastung nach 10 Tagen, ein Spannglied $A_p = 10$ cm² in halber Höhe mit
$\sigma_{p0} = 1000$ N/mm², St 1660/1860, Klasse 2, kein Betonstahl. Nach 18 250 Tagen (50 Jahren) ist $\varphi/1{,}05 = 2{,}715$, und
ab dem Einbau kommt das Schwindmaß $-0{,}410$ ‰ dazu.

| | $\sigma_{p0}$ | elastisch | Kriechen, Schwinden | Relaxation | $\sigma_p$ |
|:--------------------|------:|------:|------:|------:|------:|
| ohne Relaxation (t124a) | 1000 | −31,96 | −152,50 | 0 | 815,55 |
| mit Relaxation (t124b) | 1000 | −31,96 | −151,85 | −9,65 | 806,54 |
| nur Relaxation (t124c) | 1000 | −31,96 | +0,52 | −16,25 | 952,31 |

Alle Werte in N/mm². Die Relaxation allein kostet 16,25 N/mm², zusammen mit Kriechen und Schwinden nur 9,65. In der letzten Zeile steht in der
Spalte Kriechen und Schwinden ein kleiner Gewinn: Lässt die Vorspannung nach, federt der Beton elastisch zurück. Eine unabhängige
Querschnittsrechnung mit der Trapezregel gibt dieselben Werte auf 0,01 N/mm² genau.

Zum Vergleich die Näherung EN 1992-1-1, Gl. (5.46), mit $\varphi/1{,}05$ statt $\varphi$, weil hier $E = E_{cm}$ ist:

$$
\Delta\sigma_{p,c+s+r} = \frac{|\varepsilon_{cs}|\,E_p + 0{,}8\,\Delta\sigma_{pr} + n_p\,\varphi\,|\sigma_c|}
{1 + n_p\,\dfrac{A_p}{A_c}\left(1 + \dfrac{A_c}{I_c}\,z_{cp}^2\right)(1 + 0{,}8\,\varphi)}
= 162{,}3 \text{ N/mm²} .
$$

d2beam kommt auf $151{,}85 + 9{,}65 = 161{,}5$ N/mm².

**Genauigkeit.** Liegt das Spannglied in der Schwerachse oder liegen die Stähle symmetrisch, ist die Rechnung bis auf die Zeitschritte genau. Bei
einem Spannglied mit Ausmitte fehlt wie bisher die Kopplung von Normalkraft und Biegung. Im Beispiel mit $\bar z_p = 50$ cm
und Betonstahl unten ist $\sigma_p$ am Auflager $751{,}5$ statt $754{,}6$ N/mm² (Test t124d), das Zwangmoment über der Mittelstütze
eines Zweifeldträgers wird 3 % zu groß (Test t124f). Der Beton ist immer ungerissen.

**Theorie II. Ordnung mit Kriechen.** Der Stab kriecht unter dem Moment am verformten System, die Durchbiegung wächst also stärker als nach
Theorie I. Ordnung. Im Beispiel mit dem zentrischen Spannglied, $q = 20$ kN/m und $F = 500$ kN wächst $w(L/2)$ nach 50 Jahren auf
$59{,}54$ mm und $M(L/2)$ auf $250 + 500\cdot 0{,}05954 = 279{,}8$ kNm (Test t124j).

**Grenzen.** Nicht möglich sind beim Timoshenko-Stab Spannglieder ohne Verbund mit Kriechen, außerdem Kriechen beim Rubin-Stab und
beim Bernoulli-Stab mit normalem Querschnitt. Den Schichtenstab behandeln die nächsten Abschnitte, auch mit Spannglied.

## Kriechen und Schwinden beim Schichtenstab

Beim Schichtenstab verfolgt d2beam den Beton in jeder Höhe für sich. Das geht nach Theorie I. und II. Ordnung und in Bauphasen. Dieser Abschnitt
beschreibt die Rechnung mit linearem Material, der Beton bleibt dabei ungerissen. Der nächste Abschnitt ergänzt die Risse.

**Was du eingibst.** Im Tab Haupt stellst du die Bauzustände auf „ja, mit Kriechen und Schwinden“. Dann hat der Dialog des
Schichtenquerschnitts die aufklappbare Gruppe „Kriechen und Schwinden (EC 2, Anhang B)“ mit denselben Werten wie beim Rechteck. $f_{ck}$ kommt aus
der Festigkeitsklasse. Die Kombination oder Bauphase braucht eine Dauer, sonst bleibt alles elastisch.

**Dehnung einer Faser.** Die Querschnitte bleiben eben, die Gesamtdehnung ist weiter $\varepsilon = \varepsilon_{ref} + z\,\kappa$. Der Beton teilt sie auf,
der Stahl macht sie ganz mit:

$$
\varepsilon = \frac{\sigma_c}{E} + \varepsilon_{cc} + \varepsilon_{cs} + \alpha_T\,T, \qquad
\sigma_s = E_s\,(\varepsilon - \alpha_{T,s}\,T) .
$$

Die Kriechdehnung $\varepsilon_{cc}$ folgt wie in Kapitel 18 aus der Spannungsgeschichte, hier aus den Zuwächsen von $\sigma_c$ in dieser Faser:

$$
\varepsilon_{cc}(t) = \sum_i \frac{\Delta\sigma_{c,i}}{1{,}05\,E}\,\varphi(t,\tau_i) .
$$

Gespeichert werden die Zuwächse in jedem Integrationspunkt des Elements an festen Höhen.

**Zeitschritt.** Der Zuwachs im laufenden Schritt kriecht ab der Schrittmitte mit $\varphi_h$ (Abschnitt 18.4). Ist $\sigma_n$ die Spannung am Anfang des
Schritts und $\varepsilon_n$ die Kriechdehnung aus allen früheren Zuwächsen, gilt am Ende

$$
\sigma_c = \frac{E}{1+\varphi_h}\left(\varepsilon - \alpha_T\,T - \varepsilon_{cs} - \varepsilon_n + \varphi_h\,\frac{\sigma_n}{E}\right) .
$$

Der Beton hat im Schritt also den effektiven Modul $E/(1+\varphi_h)$, der Stahl behält $E_s$. Mit diesen Steifigkeiten wird die
Elementmatrix gebildet. Die übrigen Glieder der Klammer sind bekannt und kommen als Vordehnung in die Knotenkräfte. Weil das in jeder
Höhe geschieht, ist die Kopplung von Normalkraft und Biegung enthalten, auch bei unsymmetrischer Bewehrung und bei Vouten.

**Ausgabe.** Unter den Schichtspannungen steht die Tabelle „Dehnungen des Betons“ mit den drei Anteilen aus $\sigma$, Kriechen und Schwinden am
oberen und unteren Rand und an den Zeilen dazwischen. Der Spannungsschnitt in der Grafik nennt Kriechen und Schwinden oben und unten.

**Beispiel (Test t129b1).** Einfeldträger mit $L = 10$ m, Rechteck $30/60$ cm, $E = 33\,000$ N/mm², $f_{ck} = 30$ N/mm², $RH = 50$ %, unten $A_s = 10$ cm² bei
$\bar z = 55$ cm, $q = 20$ kN/m ab einem Alter von 10 Tagen. In Feldmitte ist $M = 250$ kNm. Der Beton würde dabei reißen, die Rechnung zeigt nur das Kriechen.

| in Feldmitte | 10 Tage | nach 50 Jahren |
|:------------------------------|------:|------:|
| $\sigma_c$ oben [N/mm²] | −13,44 | −12,85 |
| $\sigma_c$ unten [N/mm²] | 12,84 | 11,46 |
| $\sigma_s$ [N/mm²] | 64,6 | 134,6 |
| Krümmung $\kappa$ [1/km] | 1,33 | 4,62 |
| Durchbiegung $w$ [mm] | 13,8 | 48,6 |

Die Spannung im Stahl verdoppelt sich, die im Beton wird etwas kleiner. Oben setzt sich die Dehnung des Betons nach 50 Jahren aus $-0{,}389$ ‰ aus der Spannung,
$-1{,}067$ ‰ Kriechen und $-0{,}410$ ‰ Schwinden zusammen. Eine unabhängige Querschnittsrechnung mit der Trapezregel gibt dieselben Werte.
Auch ohne Last verkrümmt sich der Querschnitt: Der Beton schwindet, der Stahl unten hält dagegen.

**Zwang wird kleiner.** Ist derselbe Stab an beiden Enden eingespannt und unten um 20 K wärmer als oben, entsteht ein Zwangmoment. Es geht mit der Zeit durch das
Kriechen zurück, während die Zugkraft aus dem behinderten Schwinden wächst (Test t129b9). Auch das Moment aus einer Stützensenkung baut sich so ab (t129b10).

**Vergleich mit dem Timoshenko-Stab.** Mit Schubfaktor 0 (schubstarr) geben beide Stäbe dieselben Verformungen und Schnittgrößen (Tests t129a und
t129b). Nach Theorie II. Ordnung ist der Schichtenstab ohne Teilung genauer: In dem Beispiel aus Abschnitt 18.3 trifft er die Enddrehung mit einem
Element auf 0,01 mrad genau.

**Hohe Druckspannung.** Ist die Betondruckspannung größer als $0{,}45\,f_{ck}(t_0)$, steht wie beim Timoshenko-Stab ein Hinweis im Protokoll. Mit dem Häkchen
„Nichtlinear kriechen“ erhöht d2beam die Kriechzahl nach EN 1992-1-1, Gl. (3.7), beim Schichtenstab in jeder Höhe mit der Spannung, die dort herrscht.
Beim Timoshenko-Stab gilt ein Faktor für den ganzen Querschnitt (Kapitel 18).

## Kriechen und Schwinden mit Rissen

Wähle im Tab Haupt „Materialeigenschaften: nichtlinear“. Dann reißt der Beton bei $f_{ctm}$, und auf Druck gilt die Parabel nach EN 1992-1-1, 3.1.5. Damit
rechnet d2beam die Durchbiegung nach vielen Jahren im Zustand II, einen Riss, der erst durch das Schwinden entsteht, und das Kriechknicken schlanker Stützen.

**Dehnung einer Faser.** An die Stelle von $\sigma_c/E$ tritt die Dehnung $\varepsilon_\sigma(\sigma_c)$ aus der Kennlinie des Betons (Abschnitt „Nichtlineares
Material“):

$$
\varepsilon = \varepsilon_\sigma(\sigma_c) + \varepsilon_{cc} + \varepsilon_{cs} + \alpha_T\,T .
$$

Im laufenden Zeitschritt kennt man $\varepsilon$ und sucht $\sigma_c$. Mit $c = \varphi_h$ (bei hoher Druckspannung mal dem Faktor nach Gl. (3.7)) stehen alle
bekannten Glieder links:

$$
\varepsilon^* = \varepsilon - \alpha_T\,T - \varepsilon_{cs} - \varepsilon_n + c\,\frac{\sigma_n}{E}
= \varepsilon_\sigma(\sigma_c) + c\,\frac{\sigma_c}{E} , \qquad
\frac{1}{E_t^*} = \frac{1}{E_t} + \frac{c}{E} .
$$

Das ist dieselbe Kennlinie, nur in Richtung der Dehnung gestreckt. Mit linearem Material kommt der effektive Modul $E/(1+\varphi_h)$ heraus.

**Riss.** Eine Faser reißt, wenn ihre Spannung $f_{ctm}$ erreicht, auch mitten in der Zeit. Danach ist $\sigma_c = 0$. Gerissener Beton kriecht nicht weiter, die
Kriechdehnung bis dahin bleibt stehen. Schließt sich der Riss wieder, überträgt er Druck. Nahe am Rissmoment gibt es für dieselbe Last zwei Gleichgewichte,
ungerissen und gerissen. d2beam rechnet darum jeden Schritt zuerst mit den vorhandenen Rissen. Liegt die Spannung danach irgendwo über $f_{ctm}$, reißt der
Beton dort, und der Schritt wird mit dem größeren Riss wiederholt.

**Zugversteifung.** Der Zuggurt (Abschnitt „Zuggurt“) wirkt mit dem Schwinden fast wie vorher. Zwei Dinge ändern sich:

- Er wirkt, sobald sich der Stahl gegen den freien Beton verlängert, auch wenn das Schwinden den Stahl insgesamt verkürzt.
- Die Rissbreite wird größer: $w_r = s_r\cdot(\varepsilon_{sm} - \varepsilon_{cm} - \varepsilon_{cs})$. Das Schwindmaß $\varepsilon_{cs}$ ist negativ.

Den Faktor $\lambda$ vermindert d2beam unter Dauerlast nicht. Der deutsche Nationale Anhang setzt wegen des Verbundkriechens in der Regel $k_t = 0{,}4$ statt $0{,}6$.
Der Zuggurt mit $\lambda = 2/3$ entspricht etwa $k_t = \lambda/2 = 0{,}33$ und liegt schon darunter.

**Junger Beton.** Mit dem Häkchen „E-Modul und Festigkeit abhängig vom Betonalter“ gelten $E_{cm}(t)$, $f_{cm}(t)$ und $f_{ctm}(t)$ nach EN 1992-1-1, 3.1.2. Früh
belasteter Beton reißt dann eher.

**Beispiel (Tests t131a und t131b).** Rechteck $30/50$ cm, C30/37, unten $A_s = 12{,}57$ cm² bei $\bar z = 45$ cm, $RH = 50$ %, belastet im Alter von 28 Tagen mit
konstantem Moment. Krümmung in 1/km:

| | sofort | nach 50 Jahren | EC 2, 7.4.3 |
|:-----------------------------------------------|------:|------:|------:|
| $M = 100$ kNm, nur Kriechen | 3,04 | 4,23 | 4,20 |
| $M = 100$ kNm, Kriechen und Schwinden | 3,04 | 5,13 | 5,12 |
| dazu Zugversteifung mit $\varnothing\,20$ | 2,69 | 4,77 | – |
| $M = 30$ kNm, nur Kriechen (ungerissen) | 0,26 | 0,76 | – |
| $M = 30$ kNm, Kriechen und Schwinden | 0,26 | 2,13 | – |

Im Zustand II wächst die Krümmung viel weniger als die Kriechzahl ($\varphi = 2{,}4$) erwarten lässt: Nur die Druckzone kriecht, der Stahl nicht. Bei $M = 30$ kNm
hält der Querschnitt zuerst. Das Schwinden des Betons, das der Stahl unten behindert, lässt ihn nach rund einem Jahr reißen, und die Krümmung springt auf das
Doppelte. Mit der Zugversteifung wächst die Rissbreite von 0,08 auf 0,12 mm, obwohl die Stahlspannung im Riss nur von 195 auf 207 N/mm² steigt.

**Kriechknicken (Tests t131e).** Eine beidseitig gelenkige Stütze $30/30$ cm mit $L = 8$ m, oben und unten $6{,}28$ cm², trägt ihre Last mit 3 cm Ausmitte. Nach
Theorie II. Ordnung wächst die Durchbiegung mit der Zeit und damit auch das Moment:

| $F$ [kN] | $w$ sofort [mm] | $w$ nach 50 Jahren [mm] |
|------:|------:|:------|
| 800 | 11,0 | 48 |
| 900 | 13,2 | kein Gleichgewicht mehr nach etwa 860 Tagen |

Findet d2beam in einem Zeitschritt kein Gleichgewicht, halbiert es ihn. Geht es auch mit sehr kleinen Schritten nicht weiter, endet die Rechnung mit einer
Meldung, die das Betonalter nennt. Die Ergebnisse zeigen dann den letzten Zustand im Gleichgewicht.

**Ausgabe.** In der Tabelle „Dehnungen des Betons“ heißt die erste Zeile „aus $\sigma$ und Rissen“. Im gerissenen Beton ist das die mittlere Dehnung aus der Öffnung
der Risse. In der Tabelle der Laststeigerung steht bei jedem Riss das Betonalter.

**Kontrolle.** Eine unabhängige Rechnung mit 400 Streifen über die Höhe gibt dieselben Werte (Abweichung meist unter 0,1 %, beim Riss durch Schwinden und nahe am
Kriechknicken etwa 1 %). Halbe Schrittweite und halbe Schichtdicke ändern die Durchbiegung eines Balkens um etwa 0,1 % (Tests t131f).

**Grenzen.** Versagt Beton auf Druck, fällt er mit Kriechen dauerhaft aus. Für Stahl, der nach dem Fließen entlastet wird, fehlt weiter die bleibende Dehnung.

## Spannglied im Verbund mit Kriechen, Schwinden und Relaxation

Liegt ein Spannglied im Verbund im Schichtenstab, verkürzt sich der Beton durch Kriechen und Schwinden, und das Spannglied verliert Zug. Dazu kommt die
Relaxation des Spannstahls nach EN 1992-1-1, 3.3.2. Das geht mit linearem und mit nichtlinearem Material, nach Theorie I. und II. Ordnung.

**Was du eingibst.** Du brauchst dasselbe wie beim Timoshenko-Stab mit Spannglied: am Querschnitt die Werte für Kriechen und Schwinden, im Spannstahlsatz die
Relaxationsklasse mit $\rho_{1000}$ und in der Kombination eine Dauer. Die Relaxation wirkt auch allein, wenn der Beton weder kriecht noch schwindet.

**Spannung im Spannglied.** Das Spannglied macht die Gesamtdehnung auf seiner Höhe $z_p$ mit und behält seine Vordehnung. Davon geht der Verlust
$\Delta\sigma_{pr}$ aus der Relaxation ab:

$$
\sigma_p = E_p\left(\varepsilon_{ref} + z_p\,\kappa - \alpha_{T,p}\,T + \frac{\sigma_{p0}}{E_p} - \frac{\Delta\sigma_{pr}}{E_p}\right) .
$$

Mit nichtlinearem Material steht an der Stelle von $E_p\,(\dots)$ die Kennlinie des Spannstahls.

**Zeitschritt.** In jedem Integrationspunkt rechnet d2beam $\Delta\sigma_{pr}$ mit der äquivalenten Zeit aus der Spannung ohne Relaxationsverluste, dem Mittel aus
Anfang und Ende des Schritts. Die Spannung am Ende hängt selbst vom Verlust ab, darum wiederholt d2beam Gleichgewicht und Relaxation, bis sich nichts mehr ändert.
Reißt der Beton, wächst die Spannung im Spannglied, und der Spannstahl relaxiert stärker.

**Beispiel (Tests t132c).** Rechteck $30/60$ cm, C30/37, Spannglied $A_p = 10$ cm² bei $\bar z = 50$ cm mit $\sigma_{p0} = 1000$ N/mm² (St 1660/1860, Klasse 2,
$\rho_{1000} = 2{,}5$ %), dazu Betonstahl $10$ cm² bei $\bar z = 55$ cm. Belastet im Alter von 28 Tagen mit konstantem Moment, $RH = 50$ %, nichtlineares Material:

| | $M = 200$ kNm | $M = 330$ kNm | $M = 420$ kNm |
|:------------------------------------------|------:|------:|------:|
| Zustand | ungerissen | reißt nach rund 200 Tagen | sofort gerissen |
| $\sigma_p$ sofort [N/mm²] | 971,5 | 996,2 | 1042,5 |
| $\Delta\sigma_{p,c+s}$ [N/mm²] | −90,7 | −49,8 | −1,5 |
| $\Delta\sigma_{p,r}$ [N/mm²] | −12,1 | −15,1 | −20,8 |
| $\sigma_p$ nach 50 Jahren [N/mm²] | 868,7 | 933,2 | 1020,2 |
| $\kappa$ sofort [1/km] | 0,06 | 0,76 | 1,72 |
| $\kappa$ nach 50 Jahren [1/km] | 0,84 | 2,83 | 4,98 |

Ungerissen verliert das Spannglied rund 10 % seiner Spannung. Bei $M = 330$ kNm hält der Querschnitt zuerst. Die Verluste verkleinern die Druckkraft im Beton, und
nach rund 200 Tagen reißt er. Im Zustand II zieht die wachsende Krümmung das Spannglied wieder lang und gleicht das Schwinden fast aus. Die Spannkraft sagt dann wenig, schau
auf die Krümmung: Sie wächst auf fast das Dreifache.

**Ausgabe.** Die Tabelle „Spannglieder“ zeigt wie beim Timoshenko-Stab $\Delta\sigma_{p,c+s}$ und $\Delta\sigma_{p,r}$ getrennt. In $\Delta\sigma_{p,c+s}$ steckt alles, was
sich während der Zeit an der Dehnung des Spannglieds ändert, also auch ein Riss.

**Kontrolle.** Liegt das Spannglied in der Schwerachse, gibt der Schichtenstab dieselben Werte wie der schubstarre Timoshenko-Stab (Tests t132a), und die Verluste
passen zu EN 1992-1-1, Gl. (5.46): $161{,}5$ gegen $162{,}3$ N/mm². Liegt es außerhalb, enthält der Schichtenstab auch die Kopplung von Normalkraft und Biegung, die beim
Timoshenko-Stab fehlt. Eine unabhängige Querschnittsrechnung gibt dann $\sigma_p$ auf 0,02 N/mm² genau (Tests t132b). Mit Rissen stimmt die Krümmung mit einer
Rechnung mit 400 Streifen auf 0,1 % überein, wenn der Riss langsam wächst ($M = 330$ kNm), auf 1,5 %. Dünnere Schichten verkleinern diesen Unterschied.

**Grenzen.** Bauphasen beschreibt Kapitel 17, „Spannglieder in Bauphasen“, das Spannglied ohne Verbund ein eigener Abschnitt weiter unten. Fließt der Spannstahl, ist seine Relaxation nicht richtig
gerechnet. Unter Gebrauchslast kommt das nicht vor.

## Tabelle Spannglieder

Für jeden Lastfall und jede Kombination zeigt die Ausgabe (und das PDF) nach den Schichtspannungen je Spannglied eine
Tabelle entlang des Spannglieds, beim Schichtenstab wie beim Timoshenko-Stab. Die Zeilen liegen an Anfang, Mitte und
Ende jedes Teilelements, nach der Lauflänge $s$ geordnet; am Stoß zweier Elemente steht nur eine Zeile, wenn beide
Seiten dieselben Werte haben (ein Sprung bleibt sichtbar). Die Spalten:

- Element und $x$: Teilelement und Stelle im elastischen Teil des Elements [m],
- $s$: Lauflänge ab dem Anfang der Geraden des Spannglieds [m] (Projektion der Stelle auf die Gerade),
- $\bar z$: Höhe der Spanngliedachse ab Oberkante [cm],
- $\sigma_{p0}$: eingeprägte Vorspannung mit dem Anteil $a(s)$ aus der Übertragungslänge, also $\sigma_{p0}\cdot a$;
  in einer Kombination mit dem Faktor des Lastfalls,
- $\Delta\sigma_p = \sigma_p - \sigma_{p0}\cdot a$: Spannungsänderung aus dem Verbund, also aus der elastischen
  Verkürzung des Betons unter der Vorspannung und aus den übrigen Lasten des Lastfalls,
- $\Delta\sigma_{p,c+s}$ und $\Delta\sigma_{p,r}$: nur, wenn mit Zeitschritten gerechnet ist, die Änderung aus Kriechen und
  Schwinden und der Verlust aus der Relaxation; $\Delta\sigma_p$ ist dann nur der elastische Anteil,
- $\sigma_p$: Spannung im Spannstahl [N/mm²], Zug positiv,
- $P = \sigma_p\cdot A_p$: Kraft im Spannglied [kN]; mit $\sigma_p$ in N/mm² und $A_p$ in cm² ist
  $P = \sigma_p\cdot A_p / 10$.

Beim Timoshenko-Stab (ideelle Querschnittswerte) ist

$$
\sigma_p = n_p\cdot\sigma_c(e_p) + \sigma_{p0}\cdot a, \qquad
\sigma_c(e) = \frac{N - N_V}{A_i} + \frac{M - M_V}{I_i}\,e, \qquad n_p = E_p / E ,
$$

mit $N$, $M$ den Schnittgrößen des Gesamtquerschnitts, $N_V = \sigma_{p0} A_p\,a$ und $M_V = N_V\,e_p$, $e_p$ dem
Abstand des Spannglieds von der ideellen Schwerachse (nach unten positiv). Beim Schichtenstab ist
$\sigma_p = E_p\,(\varepsilon(e_p) + \varepsilon_{p0}\,a)$ mit der Dehnung $\varepsilon$ des Querschnitts an der
Stelle des Spannglieds und $\varepsilon_{p0} = \sigma_{p0}/E_p$ (bei „Materialeigenschaften nichtlinear“ mit dem
Spannstahlgesetz).

**Beispiel.** Das gerade Spannglied aus dem Beispiel oben ($A_p = 10$ cm², $\sigma_{p0} = 1000$ N/mm², Einfeldträger
$L = 10$ m, Timoshenko-Stab), jetzt mit der Übertragungslänge $l_{pt} = 2$ m an beiden Enden: bei $s = 1$ m ist
$a = 0{,}5$, also $\sigma_{p0}\cdot a = 500$ N/mm². Statisch bestimmt ist $N = M = 0$, damit
$\sigma_c(e_p)$ $= -0{,}5\cdot(1/0{,}1900 + 0{,}1932^2/0{,}005891)$ MN/m² $= -5{,}80$ N/mm² und
$\Delta\sigma_p = n_p\cdot\sigma_c$ $= 5{,}909\cdot(-5{,}80) = -34{,}27$ N/mm²: $\sigma_p = 465{,}73$ N/mm²,
$P = 465{,}7$ kN. Ab $s = 2$ m ist $\sigma_p = 931{,}47$ N/mm², $P = 931{,}5$ kN (Test t60e, auch im PDF).

**Grafik.** Im Tab Ergebnisse zeigt das Bedienfeld die Zeile „Spannglieder σ_p“, sobald ein Stab ein Spannglied hat.
Eingeschaltet zeichnet die Grafik für den gewählten Lastfall bzw. die gewählte Kombination $\sigma_p$ als Fläche auf
der Unterseite der Stäbe, senkrecht zur Stabachse, an 11 Stellen je Teilelement, je Spannglied in einer eigenen
Farbe. Gestrichelt dazu die eingeprägte Vorspannung $\sigma_{p0}\cdot a$ (mit der Übertragungslänge); der Abstand der
beiden Linien ist $\Delta\sigma_p = \sigma_p - \sigma_{p0}\cdot a$ aus dem Verbund. Das größte $\sigma_p$ jedes
Spannglieds ist mit $P = \sigma_p\cdot A_p$ beschriftet, mit der Maus erscheinen $\sigma_p$ und $P$ an jeder Stelle.
Im Beispiel steigt $\sigma_p$ auf den ersten 2 m linear von 0 auf 931,47 N/mm², bei $s = 1$ m zeigt die Maus
$\sigma_p = 465{,}7$ N/mm², $P = 465{,}7$ kN. Für „alle Kombinationen“ (Umhüllende) zeichnet die Grafik nichts.

## Grenzen für die Spannstahlspannung

Unter den Tabellen der Spannglieder vergleicht d2beam das größte $\sigma_p$ jedes Spannglieds mit den Grenzen nach
EN 1992-1-1, mit den empfohlenen Werten der Norm. Nationale Anhänge können andere Werte festlegen.

| Zustand | Grenze | verglichen wird | steht unter |
|:------------------|:----------------------|:----------------|:-----------|
| beim Spannen, 5.10.2.1 | $\min(0{,}80\,f_{pk};\ 0{,}90\,f_{p0,1k})$ | $\sigma_{p0}$ (nur sofortiger Verbund) | Lastfall |
| nach dem Spannen, 5.10.3 | $\min(0{,}75\,f_{pk};\ 0{,}85\,f_{p0,1k})$ | $\sigma_p$ | Lastfall |
| Gebrauch, 7.2(5) | $0{,}75\,f_{pk}$ | $\sigma_p$ | Kombination |

$f_{p0,1k}$ und $f_{pk}$ sind die Festigkeiten aus dem Spannstahlsatz. Das größte $\sigma_p$ sucht d2beam an 11
Stellen je Teilelement; es kann deshalb etwas größer sein als der größte Wert der Tabelle Spannglieder, die nur
Anfang, Mitte und Ende zeigt. Die Ausnutzung ist die Spannung geteilt durch die Grenze.

- **Sofortiger Verbund:** $\sigma_{p0}$ ist die Spannung im Spannbett, sie muss die Grenze beim Spannen einhalten. Nach
  dem Lösen verkürzt sich der Beton, und $\sigma_p$ ist kleiner; dafür gilt die Grenze nach dem Spannen.
- **Ohne Verbund:** $\sigma_{p0}$ ist die Spannung nach dem Verankern, dafür gilt die Grenze nach dem Spannen. Die
  Spannung an der Presse, vor Reibung und Keilschlupf, kennt d2beam nicht. Die Grenze beim Spannen prüfst du selbst.
- **Gebrauch:** Die Grenze gilt für die charakteristische (seltene) Kombination. Welche deiner Kombinationen das ist,
  weiß d2beam nicht, darum steht der Vergleich unter jeder. Bei einer Kombination mit Teilsicherheitsbeiwerten hat er
  keine Bedeutung.
- **Theorie II. Ordnung und nichtlineares Material:** Hier gibt es keine Ergebnisse je Lastfall. Unter der Kombination
  stehen deshalb beide Grenzen, nach dem Spannen und im Gebrauch. Die erste gilt nur, wenn die Kombination den Zustand
  direkt nach dem Spannen beschreibt, zum Beispiel Vorspannung und Eigengewicht.

Die Norm meint mit 7.2(5) die Spannung nach allen Verlusten. Beim Timoshenko-Stab mit Spannglied im Verbund rechnet d2beam sie, wenn
die Kombination eine Dauer hat (Abschnitt „Kriechen, Schwinden und Relaxation beim Timoshenko-Stab“). Sonst erfasst du sie über den Faktor, den
du der Vorspannung in der Kombination gibst. Bei linearer Rechnung ist der
Querschnitt ungerissen; reißt der Beton, ist $\sigma_p$ größer als in der Tabelle.

Der deutsche Nationale Anhang (DIN EN 1992-1-1/NA:2013-04) übernimmt die Grenzen aus 5.10.2.1 und 5.10.3, weicht aber bei 7.2(5) ab:
$0{,}65\,f_{pk}$ unter der quasi-ständigen Kombination nach allen Verlusten, dazu $\min(0{,}90\,f_{p0,1k};\ 0{,}80\,f_{pk})$ unter der seltenen
Kombination. d2beam vergleicht nur mit den empfohlenen Werten der EN, diese beiden Grenzen prüfst du selbst.

Liegt schon das eingegebene $\sigma_{p0}$ über seiner Grenze, steht vor der Rechnung ein Hinweis im Protokoll. Gerechnet
wird trotzdem. Ohne Festigkeiten (Sorte „frei“) und für Spannstahl nach ASTM gibt es keinen Vergleich.

**Beispiel.** Timoshenko-Stab mit dem geraden Spannglied von oben, St 1660/1860 mit $f_{p0,1k} = 1600$ und $f_{pk} = 1860$
N/mm², aber $\sigma_{p0} = 1500$ N/mm². Beim Spannen ist die Grenze $\min(1488;\ 1440) = 1440$ N/mm², die Ausnutzung
$1500/1440 = 1{,}042$: überschritten. Nach dem Lösen ist $\sigma_p = 1{,}5\cdot 931{,}47 = 1397{,}20$ N/mm² gegen
$\min(1395;\ 1360) = 1360$ N/mm², Ausnutzung $1{,}027$: überschritten. Mit einer Einzellast von 50 kN bei $x = 3$ m
($M = 105$ kNm) wächst $\sigma_p$ dort um $20{,}35$ auf $1417{,}55$ N/mm², mehr als $0{,}75\cdot 1860 = 1395$ N/mm².
Mit $\sigma_{p0} = 1440$ N/mm² sind alle drei Grenzen eingehalten (Tests t65a und t65b).

## Mehrere Spannglieder und Lastfälle

Ein Spannglied mit sofortigem Verbund ist **immer im Querschnitt vorhanden**, in jedem Lastfall und in jeder Kombination, auch wenn seine
Vorspannung einem anderen Lastfall zugeordnet ist oder es gar nicht vorgespannt wird. Die Elementlast Vorspannung
bringt nur die Vordehnung $\varepsilon_{p0} = \sigma_{p0}/E_p$ des Spannstahls; die Fläche $A_p$ gehört unabhängig
davon zum Querschnitt. Beim Timoshenko-Stab steckt jedes Spannglied mit $(n_p - 1)\,A_p$ in den ideellen Werten

$$
A_i = A + \sum (n - 1)\,A_s + \sum (n_p - 1)\,A_p ,
$$
$$
I_i = I + A\,(z_{so} - \bar z_i)^2 + \sum (n - 1)\,A_s\,(\bar z_s - \bar z_i)^2 + \sum (n_p - 1)\,A_p\cdot
\overline{e^2} ,
$$

die Summen über alle Bewehrungslagen bzw. alle Spannglieder im Teilelement, $n = E_s/E$, $n_p = E_p/E$. Beim
Schichtenstab ist jedes Spannglied eine Stahllage der Schichten.

**Warum.** Kombinationen werden aus den Lastfällen linear überlagert,

$$
\mathbf{u}_K = \sum_j \gamma_j\,\mathbf{u}_j ,
$$

mit $\mathbf{u}_j$ den Verformungen des Lastfalls $j$ und $\gamma_j$ seinem Faktor in der Kombination. Das stimmt nur,
wenn alle Lastfälle mit derselben Steifigkeitsmatrix $\mathbf{K}$ gerechnet werden. Käme ein Spannglied nur in dem
Lastfall in den Querschnitt, in dem es vorgespannt wird, hätte jeder Lastfall sein eigenes $A_i$ und $I_i$, und die
Kombination wäre nicht mehr die Summe der Lastfälle. Auch im Bauteil liegen beide Spannglieder im Beton, auch wenn nur
eines gespannt ist.

**Folge.** Ein Spannglied ohne Vorspannung im Lastfall wirkt wie Betonstahl: $\sigma_{p0}\cdot a = 0$, aber es dehnt
sich im Verbund mit und bekommt

$$
\sigma_p = \Delta\sigma_p = n_p\cdot\sigma_c(e_p), \qquad
\sigma_c(e) = \frac{N - N_V}{A_i} + \frac{M - M_V}{I_i}\,e ,
$$

mit $N_V$, $M_V$ nur aus den Spanngliedern, die im Lastfall vorgespannt sind, und $e_p$ dem Abstand des Spannglieds von
der ideellen Schwerachse (nach unten positiv). Die Tabelle „Spannglieder“ und die Grafik „Spannglieder σ_p“ zeigen
trotzdem nur die Spannglieder, die im gewählten Lastfall bzw. in der gewählten Kombination vorgespannt sind
($\sigma_{p0}\cdot a \neq 0$ an mindestens einer Stelle); die übrigen wirken in der Rechnung mit, werden aber nicht
ausgegeben. Jedes Spannglied hat in der Grafik in allen Lastfällen dieselbe Farbe.

**Beispiel.** Zweifeldträger mit zwei Spanngliedern SG 1 und SG 2 über beide Felder, Lastfall 1 spannt SG 1 mit
$\sigma_{p0} = 100$ N/mm², Lastfall 2 spannt SG 2 mit 300 N/mm². In Lastfall 1 rechnen beide Spannglieder in $A_i$ und
$I_i$ mit, ausgegeben wird nur SG 1; in Lastfall 2 nur SG 2. Eine Kombination mit beiden Lastfällen zeigt beide.
Ein Spannglied gehört zum Querschnitt, sobald der Stab eingebaut ist, auch wenn du es erst in einer späteren Bauphase spannst (Kapitel 17,
„Spannglieder in Bauphasen“).

## Spannglied ohne Verbund

Ein Spannglied ohne Verbund (Monolitze) liegt im Hüllrohr und ist nur an seinen beiden Enden verankert. Dazwischen kann
es gleiten. Du wählst es im Dialog Spannglied mit **Verbund: ohne Verbund**, beim Schichtenstab wie beim Timoshenko-Stab
d2beam. Der Spannstahl folgt dann nicht mehr der Dehnung des Betons an derselben Stelle. Seine Kraft hängt nur daran, um
wie viel sich das **ganze** Spannglied zwischen den Ankern verlängert, und ohne Reibung ist sie überall gleich:

$$
P = P_0 + \Delta P, \qquad \Delta P = \frac{E_p A_p}{L_p}\,\Delta_p, \qquad
\Delta_p = \int_0^{L_p} \big(\varepsilon_0(x) + e(x)\,\kappa(x)\big)\,dx .
$$

$e(x)$ ist der Abstand des Spannglieds von der Systemlinie (nach unten positiv), $L_p$ der Abstand der Anker auf der
Geraden. Wird das Spannglied selbst wärmer, geht seine Wärmedehnung mit dem $\alpha_T$ des Spannstahls von $\Delta_p$ ab.

**Querschnitt.** Das Spannglied zählt nicht zum Querschnitt, weder zu $A_i$ und $I_i$ noch zu den Schichten. Es wirkt
nur mit seiner Kraft, also mit $N_V = P$ und $M_V = P\,e(x)$ wie im Abschnitt über den sofortigen Verbund. Das Loch durch
das Hüllrohr ist vernachlässigt.

**Vorspannen.** Gespannt wird gegen den erhärteten Beton, der Beton verkürzt sich schon beim Spannen. $\sigma_{p0}$ ist
deshalb die Spannung **nach** dem Verankern, und im Lastfall der Vorspannung ist $\Delta P = 0$, also genau
$\sigma_p = \sigma_{p0}$. Bei mehreren Spanngliedern gilt das für alle zusammen: $\sigma_{p0}$ ist der Wert, wenn alle
gespannt sind.

**Kraftzuwachs aus den Lasten.** In jedem anderen Lastfall ist $\Delta P$ unbekannt. d2beam bestimmt es mit dem
**Kraftgrößenverfahren**. $\delta_{g0}$ ist die Verlängerung der Achse des Spannglieds $g$ aus den Lasten, $\delta_{gh}$
die aus $\Delta P_h = 1$ (für $g = h$ negativ, denn die Kraft drückt den Beton zusammen). Mit $c_g = E_p A_p/L_p$ gilt

$$
\Delta P_g = c_g\,\Big(\delta_{g0} + \sum_h \delta_{gh}\,\Delta P_h\Big), \qquad
\text{bei einem Spannglied:} \quad \Delta P = \frac{c\,\delta_{0}}{1 - c\,\delta_{1}} .
$$

Die Verlängerungen rechnet d2beam am ganzen System, im statisch unbestimmten Tragwerk steckt der Zwang also schon darin.
Danach wirkt $\Delta P$ im Lastfall wie eine weitere Vorspannung. Die Steifigkeitsmatrix bleibt dieselbe, darum
darfst du die Lastfälle wie immer zu Kombinationen überlagern. Die Werte von $\Delta P$ stehen im Protokoll, $\sigma_p$ in
der Tabelle „Spannglieder“. Dort ist $\Delta\sigma_p = \Delta P/A_p$ über die ganze Länge konstant.

**Beispiel.** Der Einfeldträger von oben ($30/60$ cm mit $A_s = 10$ cm², $L = 10$ m, gerades Spannglied
$A_p = 10$ cm² bei $\bar z_p = 50$ cm), jetzt ohne Verbund, unter $q = 10$ kN/m. Ohne den Anteil des Spannglieds ist
$A_i = 0{,}1851$ m², $I_i = 0{,}005708$ m⁴ und $e = 19{,}32$ cm. Mit $c = 195\,000\cdot 10^{-3}/10 = 19{,}5$ MN/m:

$$
\delta_0 = \frac{e}{EI_i}\cdot\frac{q L^3}{12} = 0{,}8546 \text{ mm}, \qquad
-\delta_1 = \frac{L}{EA_i} + \frac{e^2 L}{EI_i} = 3{,}618 \text{ mm/MN}, \qquad
\Delta P = \frac{19{,}5\cdot 0{,}8546}{1 + 19{,}5\cdot 0{,}003618} = 15{,}57 \text{ kN} .
$$

Also wächst $\sigma_p$ überall um $15{,}6$ N/mm². Mit sofortigem Verbund wären es in Feldmitte $24{,}2$ N/mm² und an den
Auflagern null: Ohne Verbund verteilt sich die Dehnung auf die ganze Länge (Test t62a). Rechnest du das Spannglied als
Fachwerkstab, der mit starren Hebeln an die Trägerenden angeschlossen ist, kommt dieselbe Kraft heraus (Test t62f).

**Näherung beim Eigengewicht.** Auch das Eigengewicht gibt im linearen Lastfall ein $\Delta P$. In Wirklichkeit hebt sich
der Träger beim Spannen meist schon von der Schalung ab, das Eigengewicht wirkt dann bereits und $\sigma_{p0}$ enthält
seinen Anteil. Der Unterschied ist klein gegen $\sigma_{p0}$.

**Voraussetzungen und Grenzen.** Das Spannglied muss zwischen den Ankern lückenlos in Biege- oder Schichtenstäben liegen,
und $\sigma_{p0}$ muss in einem Lastfall auf allen diesen Stäben gleich sein, sonst meldet d2beam einen Fehler. Eine
Übertragungslänge gibt es nicht. Reibung ist vernachlässigt. Dynamik geht vorerst nicht. Beim
Schichtenstab geht es auch mit nichtlinearem Material, nach Theorie II. Ordnung und mit Bauphasen und Kriechen (nächste Abschnitte). Externe Spannglieder, die zwischen Umlenkstellen frei liegen, gibst du als
Fachwerkstäbe mit Vorspannung ein.

## Spannglied ohne Verbund bei nichtlinearem Material

Stellst du die Materialeigenschaften auf „nichtlinear“, darf der Beton reißen. Lastfälle lassen sich dann nicht mehr
überlagern, und $\Delta P$ ist in jeder Kombination ein anderes. d2beam rechnet es deshalb in der Newton-Iteration mit.
Das geht nur in **Schichtenstäben**; läuft das Spannglied ohne Verbund durch einen Timoshenko-Stab, kommt eine Fehlermeldung.

**Spannung des Spannglieds.** Die Verlängerung $\Delta_p$ des Spannglieds zwischen den Ankern ist nach Theorie I. Ordnung
auch im gerissenen Zustand linear in den Verschiebungen $\mathbf{U}$ des Systems:

$$
\Delta_p = \int_0^{L_p} \big(\varepsilon_0(x) + e(x)\,\kappa(x)\big)\,dx = \mathbf{h}^T\,\mathbf{U} .
$$

Eine Wärmedehnung des Spannglieds selbst geht wieder ab. Mit der Kennlinie $f_p$ des Spannstahls, die über der
Fließgrenze flacher ansteigt, ist

$$
\sigma_p = f_p\Big(\varepsilon_{p0} + \frac{\Delta_p - \Delta_{ref}}{L_p}\Big), \qquad
\varepsilon_{p0} = \frac{\sigma_{p0}}{E_p}, \qquad P = \sigma_p\,A_p .
$$

$\Delta_{ref}$ ist die Verlängerung im Augenblick des Verankerns. Die Kraft $P$ wirkt wie beim linearen Rechnen mit
$N_V = P$ und $M_V = P\,e(x)$ in allen Teilelementen. Die Tangente bekommt den Anteil

$$
\mathbf{K}_p = \frac{E_t\,A_p}{L_p}\;\mathbf{h}\,\mathbf{h}^T
$$

mit der Steigung $E_t$ der Kennlinie. Er koppelt alle Stäbe, durch die das Spannglied läuft, und steht deshalb in der
Matrix des ganzen Systems.

**Die Reihenfolge zählt.** Beim Spannen drückt sich der Beton zusammen, ohne dass $\sigma_p$ davon abnimmt. Erst nach dem
Verankern hängt die Kraft an der Verlängerung. d2beam richtet sich nach der Kette der Kombinationen:

- Die erste Kombination der Kette mit der Vorspannung ist die **Spannkombination**. In ihr ist $\sigma_p = \sigma_{p0}$, und
  das Spannglied hat keine Steifigkeit. Alle ihre Lasten wirken schon beim Spannen.
- An ihrem Ende wird verankert, $\Delta_{ref}$ wird gemerkt.
- In den folgenden Kombinationen wächst $\sigma_p$ mit den Lasten.
- Vor der Spannkombination ist das Spannglied noch ohne Kraft.
- Mehrere Spannglieder darfst du in verschiedenen Kombinationen spannen. Ein schon verankertes Spannglied verliert dann
  etwas Kraft, weil der Beton beim Spannen des nächsten kürzer wird.

Gib also zum Beispiel K1 = Eigengewicht + Vorspannung ein und K2 = Verkehrslast mit dem Ausgangszustand „Ende von K1“.
Die Näherung beim Eigengewicht aus dem vorigen Abschnitt entfällt damit. Stehen alle Lasten in einer einzigen
Kombination, gibt es keinen Zuwachs, und d2beam schreibt einen Hinweis ins Protokoll. Kommt die Vorspannung in der ganzen
Kette nicht vor, wirkt das Spannglied von Anfang an als Zugglied ohne Vorspannung (nicht in Bauphasen und beim Kriechen, siehe unten).

**Betonstahl.** Ohne Verbund verteilt das Spannglied die Risse nicht. Liegt kein Betonstahl im Querschnitt, öffnet sich
womöglich nur ein einziger Riss, und das Ergebnis hängt von der Länge der Teilelemente ab. d2beam weist darauf hin. Lege
deshalb immer Betonstahl ein.

**Beispiel.** Einfeldträger $30/60$ cm, $L = 10$ m, $E_c = 33\,000$ N/mm² ohne Zugfestigkeit, Betonstahl 10 cm² bei
$\bar z = 55$ cm, gerades Spannglied 10 cm² bei $\bar z_p = 50$ cm mit $\sigma_{p0} = 1000$ N/mm². K1 ist
Vorspannung und $g = 15$ kN/m, K2 bringt $q = 20$ kN/m ab dem Ende von K1.

| | $\sigma_p$ [N/mm²] | $w(L/2)$ [mm] |
|:--------------------------|--------:|--------:|
| K1 (Spannen) | 1000,0 | −2,53 |
| K2 | 1043,2 | 14,79 |

Der Zuwachs von $43{,}2$ N/mm² ist überall im Spannglied gleich. Eine unabhängige Rechnung, die den Querschnitt an vielen
Stellen löst und die Dehnung in Höhe des Spannglieds über die Länge integriert, liefert dieselben Werte (Test t63b).

## Spannglied ohne Verbund nach Theorie II. Ordnung

Auch nach Theorie II. Ordnung geht das Spannglied ohne Verbund nur in **Schichtenstäben**, mit linearem und mit
nichtlinearem Material.

**Die Vorspannung lässt den Stab nicht knicken.** Das Spannglied liegt im Hüllrohr und folgt der Biegelinie. Biegt sich der
Stab aus, drückt das gekrümmte Spannglied gegen die Wand des Hüllrohrs. Diese Umlenkkräfte heben die abtreibende Wirkung
der Druckkraft im Beton gerade auf. In das Gleichgewicht am verformten Stab geht deshalb nur die Normalkraft $N$ des
Gesamtquerschnitts ein, und die Spannkraft $P$ steckt darin als innere Kraft. Ohne äußere Längskraft
ist $N = 0$, wenn die Lager den Stab längs nicht behindern. Bei einem
externen Spannglied, das frei neben dem Stab verläuft, ist das anders, es wirkt wie eine äußere Druckkraft.

**Lineares Material.** Die Dehnung der Systemlinie ist $\varepsilon_0 = u'$ wie nach Theorie I. Ordnung, also bleibt
$\Delta_p = \mathbf{h}^T\,\mathbf{U}$. d2beam rechnet jede Kombination für sich mit

$$
P = P_0 + \frac{E_p A_p}{L_p}\,\big(\mathbf{h}^T\,\mathbf{U} - \Delta_{ref}\big) .
$$

$\Delta_{ref}$ ist die Verlängerung aus der Vorspannung allein, nach Theorie I. Ordnung gerechnet. So geben alle Lasten der
Kombination außer der Vorspannung einen Zuwachs, genau wie in der linearen Rechnung nach Theorie I. Ordnung. Ohne
Normalkraft liefern beide Theorien dasselbe. Die Näherung beim Eigengewicht gilt auch hier.

**Nichtlineares Material.** Hier rechnet der Schichtenstab mit der Dehnung nach von Kármán,
$\varepsilon_0 = u' + w_0'\,w' + \tfrac12\,w'^2$ mit der Vorverformung $w_0$. Das Spannglied bekommt dieselbe Dehnung:

$$
\Delta_p = \mathbf{h}^T\,\mathbf{U} + \int_0^{L_p} \Big(w_0'\,w' + \tfrac12\,w'^2\Big)\,dx .
$$

Die Ableitung von $\Delta_p$ nach den Verschiebungen hängt jetzt vom Zustand ab. Sie tritt in der Tangente
$\mathbf{K}_p$ an die Stelle von $\mathbf{h}$:

$$
\mathbf{h}_T = \mathbf{h} + \int_0^{L_p} \big(w' + w_0'\big)\,\mathbf{b}_w\,dx .
$$

Der Anteil $P \int \mathbf{b}_w \mathbf{b}_w^T\,dx$ aus der zweiten Ableitung steckt schon in der Tangente der Stäbe, weil dort
mit der Normalkraft des Gesamtquerschnitts gerechnet wird. Für das Spannen und Verankern gilt dieselbe Reihenfolge der
Kombinationen wie im vorigen Abschnitt.

**Knickeigenwerte.** Knickt der Stab aus, verlängert sich ein ausmittiges Spannglied und hält mit $\mathbf{K}_p$ dagegen. Diese
Steifigkeit steht in der Steifigkeitsmatrix der Eigenwertberechnung. In der Spannkombination fehlt sie, denn dort ist das
Spannglied noch nicht verankert. Bei linearem Material rechnet d2beam sie immer mit.

**Beispiel 1, linear.** Einfeldträger $30/60$ cm, $L = 10$ m, $E = 33\,000$ N/mm², gerades Spannglied
$A_p = 10$ cm² mit $e = 20$ cm und $\sigma_{p0} = 1000$ N/mm², äußere Druckkraft $N = 3000$ kN. Die geschlossene Lösung des
Druckstabs mit Endmomenten $-P\,e$ liefert dieselben Werte (Test t64b).

| | $\Delta\sigma_p$ [N/mm²] | $w(L/2)$ [mm] |
|:--------------------------|--------:|--------:|
| $P$, $N$ und $q = 10$ kN/m | −77,4 | −6,87 |
| $P$ und $N$ | −97,7 | −15,34 |

Der Zuwachs ist negativ, weil die Druckkraft $N$ den Stab und damit das Spannglied verkürzt. Der Verzweigungslastfaktor
ist $\alpha_{cr} = 6{,}06$, ohne die Steifigkeit des Spannglieds wären es $5{,}86$.

**Beispiel 2, nichtlinear.** Der gerissene Träger aus dem vorigen Abschnitt, jetzt mit einer Vorverformung von 20 mm in
Feldmitte und zusätzlich $N = 800$ kN Druck in K2, die in halber Höhe angreift. In K2 sind $\sigma_p = 1014{,}0$ N/mm² und
$w(L/2) = 13{,}72$ mm. Eine unabhängige Rechnung, die Querschnitt und Gleichgewicht am verformten Stab an vielen Stellen
löst, liefert dieselben Werte (Tests t64e und t64f), auch hinter dem Höchstwert der Last (Test t64g).

## Spannglied ohne Verbund mit Bauphasen und Kriechen

Auch das geht nur in **Schichtenstäben**, mit linearem und mit nichtlinearem Material, nach Theorie I. und II. Ordnung.

**Die Reihenfolge zählt jetzt immer.** In Bauphasen und mit Zeitschritten gilt die Kette aus Spannen und Verankern, die du vom
nichtlinearen Material kennst, auch bei linearem Material:

- Vor dem Spannen liegt das Spannglied ohne Kraft und ohne Steifigkeit im Hüllrohr. Im Protokoll steht „nicht gespannt, es wirkt hier
  nicht mit“. Ein Spannglied im Verbund trägt dagegen schon als nicht gespannter Stahl mit.
- Gespannt wird in der Phase oder Kombination, in der der Lastfall mit der Vorspannung einen Faktor hat. Alle Lasten dieser Phase wirken schon
  beim Spannen.
- Hat diese Phase eine Dauer, wird nach ihren Lasten verankert, bevor der erste Zeitschritt beginnt. Sonst wird am Ende der Phase
  verankert.
- Beim Spannen müssen alle Stäbe eingebaut sein, durch die das Spannglied läuft, und keiner davon darf später ausgebaut werden. Sonst
  meldet d2beam einen Fehler.

**Der Beton kriecht, das Spannglied merkt es über die ganze Länge.** Kriechen und Schwinden ändern die Dehnung
$\varepsilon_0 + e\,\kappa$ in Höhe des Spannglieds. Im Verbund verliert der Stahl an jeder Stelle so viel Spannung, wie der Beton dort kürzer wird. Ohne
Verbund zählt nur die Summe über die Länge, also die Verlängerung $\Delta_p$ zwischen den Ankern. Mit dem Verlust $\Delta\sigma_{pr}$ aus der
Relaxation ($\ge 0$) gilt

$$
\sigma_p = f_p\Big(\varepsilon_{p0} + \frac{\Delta_p - \Delta_{ref}}{L_p} - \frac{\Delta\sigma_{pr}}{E_p}\Big) .
$$

Bei linearem Material ist $f_p(\varepsilon) = E_p\,\varepsilon$. Die Relaxation rechnet d2beam wie beim Spannglied im Verbund mit der äquivalenten Zeit,
aber nur einmal je Spannglied, weil $\sigma_p$ überall gleich ist. Kriechen und Relaxation beeinflussen sich gegenseitig, d2beam iteriert
deshalb in jedem Zeitschritt.

**Beispiel (Tests t134a).** Der Querschnitt aus dem Abschnitt „Spannglied im Verbund mit Kriechen, Schwinden und Relaxation“ ($30/60$ cm, C30/37, $A_p = 10$ cm² bei $\bar z_p = 50$ cm,
$\sigma_{p0} = 1000$ N/mm², Betonstahl $10$ cm² bei $\bar z = 55$ cm), jetzt ohne Verbund, mit konstantem Moment. Alle Lasten wirken schon beim Spannen:

| | $M = 200$ kNm | $M = 420$ kNm |
|:------------------------------------------|------:|------:|
| Zustand | ungerissen | gerissen |
| $\sigma_p$ sofort [N/mm²] | 1000,0 | 1000,0 |
| $\Delta\sigma_{p,c+s}$ [N/mm²] | −93,4 | +4,5 |
| $\Delta\sigma_{p,r}$ [N/mm²] | −13,2 | −18,3 |
| $\sigma_p$ nach 50 Jahren [N/mm²] | 893,4 | 986,1 |
| $\kappa$ sofort [1/km] | 0,04 | 1,95 |
| $\kappa$ nach 50 Jahren [1/km] | 0,78 | 5,29 |

Im gerissenen Querschnitt wächst die Krümmung mit der Zeit und zieht das Spannglied länger. Das gleicht das Schwinden mehr als aus, es bleibt nur der
Verlust aus der Relaxation.

**Kommt die Last später, ist es anders (Test t134a3).** Wirken zuerst 50 Jahre lang nur $M = 150$ kNm und danach $420$ kNm, geht $\sigma_p$ erst auf $879{,}9$ N/mm²
zurück. Die neue Last bringt dann $138{,}7$ N/mm² dazu, am Ende sind es $1018{,}5$ N/mm².

**Bauablauf (Test t134b2).** Ein Träger mit $20$ m Länge und demselben Querschnitt wird mit $g = 6$ kN/m gespannt, in der Mitte steht noch eine Hilfsstütze. Nach 28 Tagen wird sie
entfernt, nach weiteren 500 Tagen kommt $q = 3$ kN/m dazu. Ohne Relaxation geht $\sigma_p$ auf $959{,}4$, dann auf $926{,}8$ N/mm² zurück. Mit $q$ reißt der Träger, und nach
50 Jahren sind es $983{,}1$ N/mm².

**Kontrolle.** Beim konstanten Moment stimmen $\sigma_p$ und Krümmung mit einer unabhängigen Querschnittsrechnung auf 0,2 % überein. Beim Träger mit Hilfsstütze
liefert ein Fachwerkstab, der mit starren Hebeln an die Trägerenden angeschlossen ist, in allen drei Phasen dieselbe Kraft und dieselbe Durchbiegung. Ohne Zeit stimmt der
Zuwachs mit dem Kraftgrößenverfahren überein (Test t134c1). Spannst du zwei Spannglieder nacheinander, verliert das erste beim Spannen des zweiten so viel, wie die Handrechnung sagt (Test t134d).

**Unterschied zur linearen Rechnung ohne Phasen.** Dort gibt jeder Lastfall außer der Vorspannung ein $\Delta P$, auch wenn alle in einer
Kombination stehen. In Bauphasen und mit Kriechen geben die Lasten der Spannkombination keinen Zuwachs. Die Ergebnisse unterscheiden sich deshalb etwas, auch ohne Kriechen.

**Grenzen.** Öffnet sich der Träger in einem Gelenk zwischen zwei Stäben, zählt dieser Spalt nicht zur Verlängerung des Spannglieds. Wie beim Spannglied im Verbund ist die Relaxation nicht richtig
gerechnet, wenn der Spannstahl fließt.

## Bettung, Kriechen und Grenzen

**Bettung und Schubbettung.** Die Matrix der elastischen Bettung und der Schubbettung (Kapitel 10) läuft beim
Schichtenstab über alle Ansatzfunktionen für $w$, auch über die Blasen:

$$
\mathbf{k}_B = \int_0^L \big( k_0\cdot\mathbf{n}_w\,\mathbf{n}_w^T + k_1\cdot\mathbf{b}_w\,\mathbf{b}_w^T \big)\,dx .
$$

Der Boden bleibt dabei linear, auch bei nichtlinearem Material des Stabes.

**Was es noch nicht gibt.**

- Vorspannung mit nachträglichem Verbund,
- Schubverformung und Schubtragfähigkeit (Bügel, Druckstreben). Die Hauptspannungen sind nur eine Anzeige,
- Schlupf der Bewehrung am Stabende (Verankerung): Eine Lage wirkt ab ihrem Anfang sofort mit voller Fläche.

## Bernoulli-Stab mit normalem Querschnitt

Die Bernoulli-Stäbe 1 bis 4 rechnen auch mit den normalen, linear-elastischen Querschnitten, die der Timoshenko-Stab
benutzt. Schichten gibt es dann nicht: Der Stab hat feste Werte $EA$ und $EI_y$, die Bezugsachse ist die Schwerachse, und das
Material bleibt linear. Damit kannst du die Ansätze aus Abschnitt 20.4 direkt mit dem Timoshenko-Stab vergleichen.

**Welche Stäbe es gibt.** In den Stabeigenschaften wählst du die Art des Stabes und den Querschnitt:

| Art des Stabes | Ansatz für $w$ | Schub | normaler Querschnitt | Schichten­querschnitt |
|:----------------------|:-----------|:-----------|:-------------:|:-------------:|
| Timoshenko, 2 Knoten | Grad 3 | schubweich | ja | nein |
| Bernoulli 1 | Grad 3 | schubstarr | ja | ja |
| Bernoulli 2 | Grad 4 | schubstarr | ja | ja |
| Bernoulli 3 | Grad 5 | schubstarr | ja | ja |
| Bernoulli 4 | Grad 6 | schubstarr | ja | ja |

Auch die Bernoulli-Stäbe haben nur zwei Knoten. Ihre zusätzlichen Freiheitsgrade, $2\cdot p-1$ Stück, sind die Blasen im
Inneren des Elements. Voreingestellt für neue Stäbe ist „Timoshenko, 2 Knoten“.

**Steifigkeitsmatrix.** Die Ansätze sind dieselben wie beim Schichtenstab, nur sind $EA$ und $EI_y$ konstant und
$ES_y = 0$:

$$
\mathbf{k} = \int_0^L \big( EA\cdot\mathbf{b}_u\,\mathbf{b}_u^T + EI_y\cdot\mathbf{b}_\kappa\,\mathbf{b}_\kappa^T \big)\,dx .
$$

$\mathbf{b}_u$ enthält die ersten Ableitungen der Ansatzfunktionen für $u$, $\mathbf{b}_\kappa$ die zweiten Ableitungen der
Ansatzfunktionen für $w$. d2beam integriert mit $p+1$ Gauss-Punkten, das ist hier exakt. Eine Eingabe zur Integration gibt es
deshalb nicht.

**Schub und Ansatz sind zwei verschiedene Dinge.** Der Timoshenko-Stab ist schubweich, wenn der Schubfaktor $\kappa_s$
größer als null ist. Die Bernoulli-Stäbe sind immer schubstarr, der Schubfaktor des Querschnitts wirkt bei ihnen nicht.
Willst du nur die Ansätze vergleichen, gib $\kappa_s = 0$ ein: Dann haben „Timoshenko, 2 Knoten“ und „Bernoulli 1“ dieselben
Biegeansätze und liefern dieselben Ergebnisse.

**Beispiel zum Nachrechnen.** Stütze $L = 6$ m, an beiden Enden gelenkig gelagert, Rechteck $30/60$ cm,
$E = 33000$ N/mm², also $EI_y = 178200$ kNm². Drucklast $P = 100$ kN. Für die Eigenfrequenzen ist es ein Träger mit denselben
Abmessungen, der an beiden Enden auch in Längsrichtung gehalten ist, mit $m = 0{,}45$ t/m aus der Wichte $25$ kN/m³ und ohne
Drehträgheit. Die exakten Werte für den schubstarren Stab sind

$$
\alpha_{cr} = \frac{\pi^2\cdot EI_y}{L^2\cdot P} = 488{,}55 , \qquad
f_n = \frac{n^2\cdot\pi}{2\cdot L^2}\cdot\sqrt{\frac{EI_y}{m}} , \qquad f_1 = 27{,}46\ \text{Hz} , \quad f_2 = 109{,}83\ \text{Hz} .
$$

d2beam liefert:

| Stab | Schubfaktor | $\alpha_{cr}$ | $f_1$ [Hz] | $f_2$ [Hz] |
|:-------------------------------|:------:|:------:|:------:|:------:|
| Timoshenko, 1 Element | 0 | 594,00 | 30,48 | 139,66 |
| Bernoulli 1, 1 Element | – | 594,00 | 30,48 | 139,66 |
| Bernoulli 2, 1 Element | – | 488,82 | 27,47 | 139,66 |
| Bernoulli 3, 1 Element | – | 488,82 | 27,47 | 110,30 |
| Bernoulli 4, 1 Element | – | 488,55 | 27,46 | 110,30 |
| Timoshenko, 2 Elemente | 0 | 492,22 | 27,57 | 121,90 |
| Timoshenko, 4 Elemente | 0 | 488,80 | 27,46 | 110,26 |
| **exakt, schubstarr** | | **488,55** | **27,46** | **109,83** |
| Timoshenko, 16 Elemente | 0,8333 | 477,28 | 27,14 | 105,03 |

Das siehst du daran:

- Ein Element mit kubischem Ansatz ist für das Knicken zu steif: $\alpha_{cr}$ ist 21,6 % zu groß und liegt damit auf der
  **unsicheren** Seite. Die Knickfigur ist eine Sinushalbwelle, die ein Polynom 3. Grades nur grob trifft.
- Schon die eine Blase von Bernoulli 2 drückt den Fehler auf 0,06 %. Dafür brauchst du beim kubischen Ansatz vier
  Elemente (0,05 %).
- Bernoulli 3 bringt für $\alpha_{cr}$ und $f_1$ nichts Neues, wohl aber für $f_2$: Seine zusätzliche Blase ist antimetrisch,
  die erste Eigenform ist symmetrisch, die zweite antimetrisch.
- Bernoulli 3 hat hier vier freie Freiheitsgrade der Biegung, genauso viele wie zwei Elemente mit kubischem Ansatz. Ein
  höherer Ansatz ist also genauer als eine feinere Teilung mit gleich vielen Gleichungen.
- Die letzte Zeile zeigt den Einfluss des Schubs. Sie ist **kein** Fehler des Elements: Der schubweiche Stab knickt
  früher und schwingt langsamer, hier um 2,3 % bei $\alpha_{cr}$ und 4,4 % bei $f_2$. Kein Bernoulli-Stab kann das abbilden,
  auch nicht mit höherem Ansatz.

So rechnest du es nach: Querschnitt mit Schubfaktor 0 anlegen, einen Stab eingeben, Theorie II. Ordnung mit einer
Kombination rechnen und $\alpha_{cr}$ ablesen. Dann nur die Art des Stabes oder die Anzahl der Elemente ändern und neu rechnen.
Bei der Druckkraft allein genügt für $\alpha_{cr}$ die Wichte 0.

**Theorie I. Ordnung.** Bei konstantem Querschnitt siehst du zwischen den Stäben ohne Schub fast keinen Unterschied: Die
Knotenverformungen sind schon mit dem kubischen Ansatz exakt, und $N$, $V$ und $M$ bestimmt d2beam aus dem Gleichgewicht
(Abschnitt 20.7).

**Wann welcher Stab?**

- „Timoshenko, 2 Knoten“ ist der richtige Stab für die meisten Aufgaben. Bei Theorie II. Ordnung, Knicken und
  Dynamik teilst du ihn in mehrere Elemente (Kapitel 8).
- Die Bernoulli-Stäbe mit normalem Querschnitt sind zum Vergleichen und Lernen da, oder wenn du ohne Elementteilung
  genau rechnen willst und die Schubverformung klein ist.
- Mit Schichtenquerschnitt nimmst du sie für gerissenen Stahlbeton und nichtlineares Material.

**Was mit normalem Querschnitt nicht geht.** Bewehrung, Spannglieder sowie Kriechen und Schwinden. d2beam meldet das
vor der Rechnung. Bauphasen, Theorie II. Ordnung, Knickeigenwerte, Dynamik, Zeitverlauf, Zeitintegration, Temperatur, Gelenke,
Federgelenke, starre Enden, Bettung und Schubbettung gibt es wie beim Timoshenko-Stab.

# Dynamik: Antwortspektrum

## Grundgedanke

Ein Zeitverlauf (Kapitel 16) braucht eine Aufzeichnung der Bodenbeschleunigung $a_g(t)$ und liefert die Antwort zu
jedem Zeitpunkt. Für die Bemessung genügen meist die **größten** Werte. Das **Antwortspektrum** gibt sie für einen
Einmassenschwinger an: Für jede Periode $T$ und einen Dämpfungsgrad (in den Normen 5 %) ist $S_e(T)$ die größte
(Pseudo-)Beschleunigung $\omega^2\cdot\max|q(t)|$ eines Einmassenschwingers mit dieser Periode unter dem Erdbeben des
Standorts. Die Normen geben geglättete Spektren an, die viele Aufzeichnungen einhüllen.

Das **Bemessungsspektrum** $S_d(T)$ ist das elastische Spektrum geteilt durch den **Verhaltensbeiwert** $q$. Er
berücksichtigt pauschal, dass ein duktiles Tragwerk Energie durch plastische Verformungen abbaut und deshalb kleinere
Kräfte aufnehmen muss als ein elastisch bleibendes. $q = 1$ bedeutet elastisches Verhalten. Welches $q$ zulässig ist,
regeln die Abschnitte 5 bis 9 der EN 1998-1 [19] für die Bauarten.

d2beam bietet zwei Verfahren an (Berechnungsart „statisch + Erdbeben“ im Tab Haupt, dann Tab Dynamik, Knopf
„Antwortspektrum bearbeiten“):

- das **Ersatzkraftverfahren** (vereinfachtes Antwortspektrumverfahren, EN 1998-1, 4.3.3.2, auch nach Anhang NA.D
  des deutschen Nationalen Anhangs). Es legt einen Lastfall E mit statischen Ersatzkräften an, den du wie jeden anderen
  Lastfall kombinierst;
- das **multimodale Antwortspektrumverfahren** (EN 1998-1, 4.3.3.3). Es überlagert die größten Antworten aller
  Eigenformen mit SRSS oder CQC und gibt die Ergebnisse als $\pm E$ um einen statischen Grundzustand aus.

Eine Rechnung mit der Berechnungsart **„statisch + Erdbeben“** läuft in drei Schritten:

1. Eigenwerte und Eigenformen, immer linear nach Theorie I. Ordnung (Kapitel 13);
2. Ersatzkräfte und Lastfall E, dazu die Anteile der Eigenformen für das multimodale Verfahren;
3. die Statik aller Lastfälle und Kombinationen, so wie im Tab Haupt eingestellt (Theorie I. oder II. Ordnung,
   linear oder nichtlinear), mit dem Lastfall E.

Haben sich die Ersatzkräfte geändert (bei der ersten Rechnung immer), schreibt d2beam sie in den Lastfall E und
rechnet von selbst ein zweites Mal, damit die Statik die neuen Kräfte enthält. Die Berechnungsarten „dynamisch
(modal)“ und „dynamisch (Zeitintegration)“ bleiben für den Zeitverlauf (Kapitel 16 und 22); dort gibt es kein
Antwortspektrum.

Beide Verfahren wirken in **$x$-Richtung**, also horizontal in der Ebene des Tragwerks. Das multimodale Verfahren kann
auf Wunsch zusätzlich die **Vertikalkomponente** in $z$ rechnen und die Richtungen kombinieren (Abschnitt
„Vertikalkomponente und Kombination der Richtungen“). Grundlage sind die Eigenformen aus Kapitel 13; die Massen
setzen sich aus der Wichte der Querschnitte, den Knotenmassen und den Massen aus Lasten zusammen (Abschnitt 13.5).

## Das Bemessungsspektrum

Alle Normspektren in d2beam haben dieselbe Form aus vier Ästen (EN 1998-1, Gl. 3.13 bis 3.16):

$$
S_d(T) = \begin{cases}
a\cdot S\cdot\left[a_0 + \dfrac{T}{T_B}\cdot\left(\dfrac{\beta_0}{q} - a_0\right)\right] & 0 \le T \le T_B \\[2ex]
a\cdot S\cdot\dfrac{\beta_0}{q} & T_B \le T \le T_C \\[2ex]
\max\left(a\cdot S\cdot\dfrac{\beta_0}{q}\cdot\dfrac{T_C}{T};\ \beta\cdot a\right) & T_C \le T \le T_D \\[2ex]
\max\left(a\cdot S\cdot\dfrac{\beta_0}{q}\cdot\dfrac{T_C\cdot T_D}{T^2};\ \beta\cdot a\right) & T_D \le T
\end{cases}
$$

- $a$: Bemessungswert der Bodenbeschleunigung, $a = \gamma_I\cdot a_{gR}$ mit der Referenz-Bodenbeschleunigung
  $a_{gR}$ des Standorts und dem **Bedeutungsbeiwert** $\gamma_I$ (0,8 / 1,0 / 1,2 / 1,4 für die Kategorien I bis IV);
- $S$: Bodenparameter (Verstärkung durch den Baugrund);
- $T_B$, $T_C$, $T_D$: Kontrollperioden. Zwischen $T_B$ und $T_C$ liegt das **Plateau**, dahinter fällt das Spektrum
  mit $1/T$ (konstante Geschwindigkeit) und ab $T_D$ mit $1/T^2$ (konstante Verschiebung);
- $\beta_0 = 2{,}5$: Überhöhung des Plateaus gegenüber der Bodenbeschleunigung;
- $a_0$: Beginn des ersten Astes. Die EN hat $a_0 = 2/3$, DIN 4149 und DIN EN 1998-1/NA:2011 haben $a_0 = 1$;
- $\beta$: Untergrenze (EN-Empfehlung 0,2; in Deutschland $\beta = 0$, keine Untergrenze).

Bild 21.1 zeigt das Spektrum für einen Standort mit $S_{aP,R} = 0{,}99$ m/s² auf dem Untergrund C-S. Mit $q = 1{,}5$
sinkt das Plateau von $1{,}287$ auf $0{,}858$ m/s². Der erste Ast beginnt bei $2/3\cdot a_g\cdot S$; bei sehr steifen
Tragwerken ($T \to 0$) bewegt sich das Tragwerk wie der Boden.

![Bild 21.1: Elastisches Spektrum und Bemessungsspektrum nach DIN EN 1998-1/NA:2023-11](bilder/spektrum){width=95%}

Programm: `sd_vier_aeste` in `spektren/spektrum.ts`; jede Norm ist eine eigene Datei im Ordner `spektren/`.

## Spektren in d2beam

Im Dialog wählst du die Norm und gibst ihre Parameter ein. Daneben zeigt d2beam das Spektrum horizontal und vertikal
und die Eigenperioden der letzten Rechnung, darunter die Kennwerte ($a_g$, $S$, $T_B$, $T_C$, $T_D$, Plateau). Die
Werte des Standorts (Erdbebenzone, $a_{gR}$ oder $S_{aP,R}$) liefert für Deutschland das Deutsche
GeoForschungsZentrum (GFZ, [24]). Der Knopf „Spektrum beim GFZ abfragen“ öffnet dessen Seite in einem eigenen
Fenster; eine Abfrage aus der App heraus ist nicht möglich, weil der Server des GFZ das nicht erlaubt. Für die Quelle
gibt es ein Text- und ein Datumsfeld, die in Ausgabe und PDF erscheinen.

**DIN 4149:2005-04** [21]. Erdbebenzone 1 bis 3 mit $a_g = 0{,}4 / 0{,}6 / 0{,}8$ m/s², Untergrundverhältnisse A-R
bis C-S (Baugrundklasse A bis C und geologische Untergrundklasse R, T, S) nach Tabelle 4, $\gamma_I$ nach Tabelle 3,
$a_0 = 1$, keine Untergrenze. Vertikal $0{,}7\cdot a_g$ mit den Werten der Tabelle 5.

**DIN EN 1998-1/NA:2011-01** [22]. Dieselben Zonen ($a_{gR}$) und Untergrundverhältnisse, $S$, $T_C$, $T_D$ nach
Tabelle NA.4, für das Bemessungsspektrum $T_B = 0{,}01$ s, $a_0 = 1$ und $\beta = 0$ (Gl. NA.10 bis NA.13). Vertikal
$a_{vg} = 0{,}5\cdot a_{gR}\cdot\gamma_I$, $S = 1$, $T_B = 0{,}05$ s, $T_C = 0{,}2$ s, $T_D = 2{,}0$ s.

**DIN EN 1998-1/NA:2023-11** [20]. Statt Erdbebenzonen gibt dieser Nationale Anhang die **spektrale
Antwortbeschleunigung im Plateau** $S_{aP,R}$ für das Untergrundverhältnis A-R an (Karte Bild NA.1 für die
Wiederkehrperiode 475 Jahre, digital beim GFZ: der Wert über dem Diagramm der Abfrage). Die geologische
Untergrundklasse R, T oder S zeigt die Karte Bild NA.G.1 (digital Anhang NA.K). Daraus folgt mit
$\beta_0 = 2{,}5$ (Gl. NA.1)

$$
a_{gR} = \frac{S_{aP,R}}{2{,}5}, \qquad a_g = \gamma_I\cdot a_{gR} .
$$

**Mittelwert, nicht Median.** Das GFZ gibt für jede Periode drei Werte an: Mittelwert, Median und 84-%-Fraktile. Sie stammen aus
dem logischen Baum der Gefährdungsberechnung, also aus vielen Rechnungen mit verschiedenen Annahmen. Nach dem normativen Anhang NA.I
(S. 56) ist $S_{aP,R}$ der **Mittelwert** der Ergebnisse, gemittelt über die Spektralwerte bei $T = 0{,}1$ s, $0{,}15$ s und $0{,}2$ s. Die
Fraktilwerte (16 %, 50 % = Median, 84 %) stehen nur im informativen Anhang NA.J (S. 57). Für Darmstadt (8,65° O, 49,87° N) ist

$$
S_{aP,R} = \frac{0{,}9924 + 0{,}9616 + 0{,}7749}{3} = 0{,}9096\ \text{m/s}^2 ;
$$

genau diesen Wert schreibt das GFZ über das Diagramm. Er gilt nur für diese Stelle, nicht für die ganze Stadt. Aus dem Median ergäben sich $0{,}780$ m/s², 14 % zu wenig und auf der
unsicheren Seite, aus der 84-%-Fraktile $1{,}343$ m/s². Die Wiederkehrperiode bleibt für alle Bedeutungskategorien 475 Jahre
(NDP zu 2.1(1)P, S. 11); die Bedeutung des Bauwerks erfasst $\gamma_I$.

**Raster.** Der NA gibt $S_{aP,R}$ digital in einem Raster von 0,1° geographischer Länge und Breite an, in Deutschland sind das etwa
7 km mal 11 km. Zwischen den Rasterpunkten darf linear interpoliert werden (S. 13 und 56). Der Standortwert ändert sich deshalb von Ort zu
Ort nur allmählich. Sprünge auf kurzer Strecke, etwa an einer Verwerfung, kommen vom Untergrund, also von $S$ und $T_C$.

Für das Spektrum gilt:

- $T_B = 0{,}10$ s, $T_D = 2{,}0$ s, $T_C$ je Untergrundverhältnis nach Tabelle NA.1 (0,20 s für A-R bis 0,50 s für
  C-S).
- $S$ nach Tabelle NA.2 in drei Stufen von $S_{aP,R}$ ($\le 1{,}0$; $\le 2{,}0$; $> 2{,}0$ m/s²); bei kräftigeren
  Beben verstärkt weicher Baugrund weniger (C-S: 1,30 / 1,15 / 0,95). Für B-S gilt $S$ wie für C-S (Fußnote a).
- Ist die geologische Untergrundklasse unbekannt, darf ein einhüllendes Spektrum verwendet werden: $S$ der Klasse R
  und $T_C$ der Klasse S. In d2beam heißen diese Fälle „B, geologische Klasse unbekannt“ und „C, geologische Klasse
  unbekannt“.
- Für die Wiederkehrperioden 975 und 2 475 Jahre (Anhang NA.E, informativ) gelten größere $T_C$ nach Tabelle NA.E.1;
  $S_{aP,R}$ ist dann der Wert für diese Wiederkehrperiode.
- Das Bemessungsspektrum ändert der NA nur bei der Untergrenze ($\beta = 0$, NDP zu 3.2.2.5(4)P). Es gilt also
  EN-Gl. 3.13 mit $a_0 = 2/3$. Die Periode $T_A = 0{,}02$ s aus Bild NA.2 ist nur für die Darstellung im
  Frequenzbereich gedacht und wird nicht verwendet.
- Vertikal (Tabelle NA.3, elastisch): $a_{vg} = 0{,}7\cdot a_g$, $S = 1{,}0$, $\beta_0 = 3{,}0$, $T_B = 0{,}05$ s,
  $T_C = 0{,}20$ s, $T_D = 1{,}20$ s.
- Ist $a_g\cdot S \le 0{,}5$ m/s², liegt nach NDP zu 3.2.1(5)P ein Fall **sehr geringer Seismizität** vor. Der Dialog
  weist darauf hin; Anmerkung 1 des NA nennt Fälle, in denen trotzdem ein Nachweis nötig sein kann.

**Alte und neue Beiwerte im Vergleich.** DIN 4149:2005 und der NA von 2011 haben dieselben $S$ und $T_C$. Die Ausgabe 2021-07 hat
beide neu festgelegt, die Ausgabe 2023-11 hat diese Werte übernommen und die Karte der geologischen Untergrundklassen neu erstellt. In der Tabelle heißt „alt“ 2005 und 2011,
„neu“ 2023; das neue $S$ gilt in drei Stufen von $S_{aP,R}$ in m/s²:

| | $S$ alt | neu, $\le 1$ | neu, $\le 2$ | neu, $> 2$ | $T_C$ alt | $T_C$ neu |
|:-----|------:|--------:|--------:|--------:|-------:|-------:|
| A-R | 1,00 | 1,00 | 1,00 | 1,00 | 0,20 | 0,20 |
| B-R | 1,25 | 1,25 | 1,20 | 1,20 | 0,25 | 0,25 |
| C-R | 1,50 | 1,50 | 1,30 | 1,15 | 0,30 | 0,30 |
| B-T | 1,00 | 1,05 | 1,00 | 1,00 | 0,30 | 0,25 |
| C-T | 1,25 | 1,45 | 1,25 | 1,10 | 0,40 | 0,40 |
| B-S | – | 1,30 | 1,15 | 0,95 | – | 0,40 |
| C-S | 0,75 | 1,30 | 1,15 | 0,95 | 0,50 | 0,50 |

Am stärksten hat sich C-S geändert, die tiefen Sedimentbecken wie der Rheingraben: Früher wurde die Beschleunigung dort auf drei
Viertel abgemindert, heute wird sie bei schwachen Beben um 30 % erhöht. Eine Berechnung nach DIN 4149 lässt sich deshalb nicht mit
einem festen Faktor umrechnen. Das Tutorial Antwortspektrum zeigt das in Beispiel 4 für Darmstadt. In Entwürfen und älteren Unterlagen zur neuen Norm
weichen Tabellennummern und Formelzeichen zum Teil ab.

**EN 1998-1 (empfohlene Werte)** [19]. Spektrum Typ 1 oder 2, Baugrundklasse A bis E nach Tabelle 3.2 bzw. 3.3,
$a_{gR}$ als Zahl, $a_0 = 2/3$ und Untergrenze $\beta\cdot a_g$. Für Länder, deren Nationaler Anhang die empfohlenen
Werte übernimmt. Auch $\gamma_I$ gibst du als Zahl ein: Die EN empfiehlt 0,8 / 1,0 / 1,2 / 1,4 für die Bedeutungskategorien I bis IV,
ein Nationaler Anhang kann andere Werte festlegen. Dann passt die Kategorie, die d2beam für $\nu$ aus $\gamma_I$ ableitet
(Abschnitt „Verschiebungen und Stockwerksverschiebung“), vielleicht nicht mehr; gib $\nu$ in diesem Fall selbst ein.

Für **Österreich** (ÖNORM B 1998-1:2017) nimmst du diesen Eintrag mit Typ 1, ein anderer Typ ist dort nicht zulässig. $a_{gR}$ steht im
Ortsverzeichnis der Norm. $\gamma_I$ (0,8 / 1,0 / 1,2 / 1,4) und $\beta = 0{,}2$ sind nach ziegel.at (Mauerwerk, Bemessung, Einwirkungen)
dieselben wie in der EN. Ältere Unterlagen zur Ausgabe 2006 geben $\gamma_I$ für die Kategorien III und IV noch nach der Erdbebenzone
gestaffelt an.

**Vier Äste, eigene Werte.** Steht die Norm deines Landes nicht in der Liste, gibst du $a_g$, $S$, $T_B$, $T_C$, $T_D$,
$\beta_0$, $q$ und $\beta$ selbst ein. Die Form ist die der EN 1998-1 mit $a_0 = 2/3$ und der Untergrenze $\beta\cdot a_g$;
in den Gleichungen steht $\beta_0$ anstelle von 2,5. $a_g$ ist der Bemessungswert, der Bedeutungsbeiwert $\gamma_I$ ist
also schon enthalten. Beispiel (App-Tests `t54a` und `t123a`): $a_g = 1{,}2$ m/s², $S = 1{,}2$, $T_B / T_C / T_D = 0{,}1 / 0{,}4 / 2{,}0$ s,
$\beta_0 = 2{,}4$, $q = 2$ geben das Plateau $1{,}2\cdot 1{,}2\cdot 2{,}4/2 = 1{,}728$ m/s². Ein vertikales Spektrum hat dieser
Eintrag nicht. Die Anwendungsgrenze des Ersatzkraftverfahrens, $\theta$ und die Stockwerksverschiebung rechnet d2beam
auch hier nach EN 1998-1; ob deine Norm davon abweicht, musst du selbst prüfen.

**Eigene Normen.** Brauchst du die Werte deiner Norm in mehreren Projekten, gibst du sie einmal im Dialog „Eigene Normen“ ein
(Knopf unter der Auswahl der Norm): einen Namen, eine Tabelle der Baugrundklassen mit $S$, $T_B$, $T_C$, $T_D$, dazu $\beta_0$,
den Beginn des ersten Astes $a_0$ und $\beta$. Danach steht die Norm in der Auswahlliste, und du wählst im Projekt nur noch die
Baugrundklasse und gibst $a_{gR}$, $\gamma_I$ und $q$ ein; gerechnet wird mit $a_g = \gamma_I\cdot a_{gR}$. Form und
Einschränkungen sind dieselben wie bei „Vier Äste, eigene Werte“, nur $a_0$ ist frei. Du kannst mehrere Normen anlegen.

Beispiel (App-Test `t123b`): $a_{gR} = 1{,}0$ m/s², $\gamma_I = 1{,}2$, $S = 1{,}5$, $T_B / T_C / T_D = 0{,}1 / 0{,}3 / 1{,}0$ s, $\beta_0 = 2{,}4$,
$a_0 = 1$, $\beta = 0{,}1$, $q = 2$. Der erste Ast beginnt bei $a_0\cdot a_g\cdot S = 1{,}8$ m/s², das Plateau ist
$1{,}2\cdot 1{,}5\cdot 2{,}4/2 = 2{,}16$ m/s², die Untergrenze $0{,}1\cdot 1{,}2 = 0{,}12$ m/s².

Die Normen stehen im Speicher deines Browsers und lassen sich als JSON-Datei sichern und wieder einlesen. Die Datei kannst du im
Texteditor ergänzen, auch um weitere Normen:

```
{
  "format": "d2beam-eigene-normen",
  "version": 1,
  "normen": [
    {
      "name": "Testnorm",
      "quelle": "Beispiel im Handbuch",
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

Fehlen `beta0`, `a0` oder `beta`, gelten 2,5, 0,6667 und 0,2; 0,6667 rechnet d2beam als 2/3. Jedes Projekt speichert die Werte
seiner Norm selbst. Änderst du die Norm später in deiner Liste, rechnet ein altes Projekt deshalb unverändert weiter; der Dialog
weist auf den Unterschied hin und bietet an, die neuen Werte zu übernehmen.

**Wertetabelle.** Ein Spektrum als Tabelle $(T, S_d)$, eingefügt aus der Zwischenablage (Tabulator, Semikolon oder
Leerzeichen; Komma oder Punkt). Zwischen den Stützstellen wird linear interpoliert, außerhalb gilt der erste bzw.
letzte Wert. Die Werte dürfen in m/s² oder in $g$ angegeben werden; ein Faktor rechnet ein elastisches Spektrum um,
etwa mit $\gamma_I/q$. Die Daten der GFZ-Seite (Download als Text/CSV oder JSON) erkennt d2beam selbst und bietet
die Fraktile zur Auswahl an (Mittelwert, Median, 84 %). Den Eintrag gibt es zweimal: frei und „aus der GFZ-Abfrage“ für das
Standortspektrum des GFZ. Für das Normspektrum nach DIN EN 1998-1/NA:2023-11 genügt dagegen der Plateauwert
$S_{aP,R}$ (siehe oben).

## Ersatzkraftverfahren

Das Ersatzkraftverfahren ersetzt die Erdbebenwirkung durch statische Horizontalkräfte. Es setzt voraus, dass die
Grundeigenform das Verhalten bestimmt: regelmäßige Tragwerke, deren höhere Eigenformen wenig beitragen.

**Massen.** Die Masse des Knotens $i$ in $x$-Richtung ist

$$
m_i = \sum_{k} r_{x,k}\cdot\left(\mathbf{M}\,\mathbf{r}_x\right)_k ,
$$

summiert über die beiden Verschiebungsfreiheitsgrade $k$ des Knotens, mit dem Einflussvektor $\mathbf{r}_x$ aus
Kapitel 16 ($\mathbf{M}\,\mathbf{r}_x$ einschließlich des Anteils $\mathbf{M}_{fs}\,\mathbf{r}_{x,s}$ der gehaltenen
Freiheitsgrade). Bei der konsistenten Massenmatrix ist das die Zeilensumme. Die Masse eines Stabes verteilt sich
dadurch auf seine Knoten; der Anteil an den Lagerknoten geht unmittelbar mit dem Boden und zählt nicht mit. Die
Gesamtmasse ist $m = \sum m_i$.

**Grundperiode $T_1$.** d2beam bietet drei Wege an:

- die **Eigenform mit der größten effektiven Masse** $m_{eff,x,j}$ in $x$ (Voreinstellung);
- die Näherung nach EN 1998-1, Gl. 4.9 bzw. DIN EN 1998-1/NA, Gl. NA.D.2:

  $$
  T_1 = 2\cdot\sqrt{u} \qquad (T_1 \text{ in s}, u \text{ in m}).
  $$

  $u$ ist die horizontale Verschiebung der Oberkante, wenn die Gewichtskräfte $g\cdot m$ der Massen in $x$-Richtung
  angesetzt werden. d2beam löst dafür $\mathbf{K}\,\mathbf{u} = g\cdot\mathbf{M}\,\mathbf{r}_x$ mit $g = 10$ m/s², also
  mit genau den Gewichten, aus denen die Massen entstanden sind (Abschnitt 13.2 und 13.5). Als Oberkante gelten die
  Knoten mit Masse auf der obersten Höhe; maßgebend ist dort die größte Verschiebung. Die Formel folgt aus
  $T = 2\cdot\pi\cdot\sqrt{m/k}$ für einen Einmassenschwinger mit $u = m\cdot g/k$: $T = 2\cdot\pi/\sqrt{g}\cdot\sqrt{u} \approx 2\cdot\sqrt{u}$.
  Bei mehreren Massen ist sie eine Näherung, weil nur die Verschiebung der Oberkante eingeht; das Beispiel unten
  zeigt den Unterschied zur Eigenwertberechnung;
- **von Hand**.

**Gesamterdbebenkraft** (EN 1998-1, Gl. 4.5; NA.D.1):

$$
F_b = S_d(T_1)\cdot m\cdot\lambda .
$$

Der Korrekturbeiwert ist $\lambda = 0{,}85$ für $T_1 \le 2\cdot T_C$ bei Gebäuden mit mehr als zwei Geschossen, sonst
$\lambda = 1{,}0$. Die Geschosse kennt d2beam nicht; du wählst $\lambda$, und d2beam weist darauf hin, wenn
$T_1 > 2\cdot T_C$ ist.

**Verteilung** auf die Knoten (EN 1998-1, Gl. 4.10 bzw. 4.11):

$$
F_i = F_b\cdot\frac{s_i\cdot m_i}{\sum_j s_j\cdot m_j} .
$$

$s_i$ ist entweder die $x$-Verschiebung des Knotens in der Grundeigenform (größte Verschiebung einer Masse $= 1$)
oder die Höhe $z_i$ über dem Fußpunkt. Als Fußpunkt gilt der tiefste gelagerte Knoten (größtes $z$, weil $z$ nach
unten zeigt).

**Anwendungsgrenze.** Nach EN 1998-1, 4.3.3.2.1 gilt das Verfahren für $T_1 \le \min(4\cdot T_C;\ 2{,}0\ \mathrm{s})$.
Ist die Bedingung verletzt, gibt d2beam einen Hinweis und rechnet trotzdem; dann ist das multimodale Verfahren zu
verwenden. Bei einer Wertetabelle kennt d2beam $T_C$ nicht und erinnert daran, die Grenze selbst zu prüfen.

### Anhang NA.D: vereinfachte Auslegungsregeln

DIN EN 1998-1/NA:2023-11 [20] enthält im normativen Anhang NA.D vereinfachte Regeln für übliche Hochbauten der
Bedeutungskategorien I bis III mit höchstens sechs Geschossen und höchstens 20 m Höhe, wenn Baugrund und
Regelmäßigkeit die Bedingungen von NA.D.1 erfüllen. In d2beam wählst du dafür beim Verfahren eine der beiden
Gleichungen:

- **Gl. NA.D.1:** $F_b = S_d(T_1)\cdot M\cdot\lambda$, dieselbe Formel wie oben. Der Verhaltensbeiwert ist
  höchstens $q = 1{,}5$ (NA.D.2(4)); ist im Spektrum ein größeres $q$ eingetragen, gibt es einen Hinweis.
- **Gl. NA.D.3:** auf der sicheren Seite ohne Grundperiode, mit dem Plateauwert für $q = 1{,}5$:

  $$
  F_b = S_{d,max}\cdot M, \qquad S_{d,max} = \frac{S_{aP,R}\cdot S\cdot\gamma_I}{1{,}5} \quad \text{(Gl. NA.D.4)}.
  $$

  Das geht nur mit dem Spektrum DIN EN 1998-1/NA:2023-11, weil $S_{aP,R}$ gebraucht wird. $\lambda$ und die
  Grenze für $T_1$ entfallen; $T_1$ wird nur noch für die Verteilung nach der Eigenform gebraucht.

Die Verteilung nach NA.D.5 ist die lineare mit der Höhe, $F_i = F_b\cdot z_i\cdot m_i/\sum z_j\cdot m_j$. Bei nahezu
symmetrischem Grundriss deckt nach NA.D.4(1) eine Erhöhung der Erdbebenschnittgrößen um 15 % die Torsion ab; mit dem
Haken „Torsion“ multipliziert d2beam alle Ersatzkräfte mit 1,15. Die Exzentrizitäten nach NA.D.4(2) und (3) sind
räumlich und in einem ebenen Modell nicht abbildbar.

d2beam prüft, was es prüfen kann: $q \le 1{,}5$ (bei Gl. NA.D.1), Kategorie I bis III ($\gamma_I \le 1{,}2$) und die
Höhe der Massen über dem Fußpunkt bis 20 m. Die übrigen Voraussetzungen von NA.D.1 und die Massen nach NA.D.2(2)
(ständige Lasten, 30 % der Nutzlasten bzw. 80 % bei Lagern, Bibliotheken, Parkhäusern usw., 50 % des Schnees) bleiben
bei dir; die Massen gibst du über die Lastfälle ein (Abschnitt 13.5). Die Verformungen sind nach NA.D.6 mit
$d_s = q\cdot d_e$ aus den elastisch berechneten $d_e$ zu bestimmen; d2beam gibt sie mit der Stockwerksverschiebung aus
(Abschnitt „Verschiebungen und Stockwerksverschiebung“ unten).

### Lastfall E

Die Ersatzkräfte schreibt d2beam als **Lastfall „E Ersatzkraft x“** der Kategorie AE (Erdbeben) in die
Lastfalltabelle, sobald du den Dialog „Antwortspektrum“ mit „ok“ schließt, zunächst ohne Lasten; so kannst du ihn
gleich in Kombinationen verwenden. Kräfte an Knoten des Systems werden Knotenlasten; Kräfte an Zwischenknoten eines geteilten Stabes
werden Einzellasten in globaler $x$-Richtung an derselben Stelle, damit sich die Elementteilung nicht ändert. Der
Lastfall gehört dem Programm: Bei jeder Rechnung mit Ersatzkraftverfahren werden seine Lasten ersetzt. Er liefert
keine Masse, auch wenn in der Spalte „Masse“ ein Haken steht: Die Massen kommen aus den Gewichtslasten der anderen
Lastfälle (Abschnitt 13.5), und die Ersatzkräfte sind waagerecht. Die Kombination für die Erdbebensituation nach
EN 1990, 6.4.3.4 (Gl. 6.12b), legst du selbst an (Kapitel 19); für die Gegenrichtung genügt eine zweite Kombination
mit dem Faktor $-1$. Gerechnet wird sie in derselben Rechnung, bei Theorie II. Ordnung mit der Normalkraft aus der
ganzen Kombination.

### Vertikalkomponente

Auf Wunsch legt d2beam zusätzlich Ersatzkräfte in $z$ an (im Dialog „Vertikalkomponente (z) dazu, als eigener
Lastfall E“). Wann die Vertikale nötig ist und welche Spektren gelten, steht im Abschnitt „Vertikalkomponente und
Kombination der Richtungen“. Die Norm beschreibt das Ersatzkraftverfahren nur für waagerechte Kräfte; die Verteilung in
$z$ ist deshalb eine Festlegung von d2beam. Alle Massen bekommen dieselbe Beschleunigung:

$$
F_{z,i} = S_{d,v}\cdot m_i .
$$

$m_i$ ist die Masse des freien Knotens $i$ in $z$. Für $S_{d,v}$ hast du drei Möglichkeiten: den Wert bei der Periode $T_v$ der
Eigenform mit der größten effektiven Masse in $z$, den Wert bei einem $T_v$ von Hand oder den Größtwert des vertikalen
Bemessungsspektrums. Der Verhaltensbeiwert ist $q_v$ (Vorgabe 1,0). Haben mehrere Träger verschiedene Perioden, liegst
du mit dem Größtwert auf der sicheren Seite.

Eine Verteilung nach einer Eigenform wie in $x$ wäre hier ungünstig: Bei mehreren Trägern schwingt in einer Eigenform oft nur
einer, die anderen bekämen fast keine Last. Beim Einfeldträger mit der Masse $m$ und der Länge $L$ ergibt die gleichmäßige
Beschleunigung das Moment $S_{d,v}\,m\,L/8 = 0{,}125\cdot S_{d,v}\,m\,L$, die erste Eigenform allein
$4/\pi^3\cdot S_{d,v}\,m\,L = 0{,}129\cdot S_{d,v}\,m\,L$, also 3 % mehr.

**Elementteilung.** Teile die Träger in mindestens 4 Elemente. Bei einem ungeteilten Stab sitzt die ganze Masse an den
Enden und die Biegung im Feld fehlt; d2beam gibt dann einen Hinweis aus. Die Masse, die an den Lagern unmittelbar mit dem
Boden geht, fehlt in der Auflagerkraft.

**Kombination.** Die Kräfte stehen im Lastfall „E Ersatzkraft z“, positiv nach unten. Du kombinierst sie selbst nach
EN 1998-1, Gl. (4.20) und (4.22): $E_x$ mit 1,0 und $E_z$ mit 0,3, dann $E_x$ mit 0,3 und $E_z$ mit 1,0, jeweils mit allen
Vorzeichen. Der Faktor $1/(1-\theta)$ wirkt nur auf $E_x$.

**Beispiel (App-Test `t93a`).** Einfeldträger $L = 8$ m, $EI = 48\,000$ kNm², Eigengewicht 3 kN/m, also 0,3 t/m, vier
Elemente, NA:2011, Zone 3, $q_v = 1{,}0$: $T_v = 2L^2/\pi\cdot\sqrt{0{,}3/48\,000} = 0{,}102$ s liegt im Plateau,
$S_{d,v} = 0{,}4\cdot 2{,}5 = 1{,}0$ m/s². An den drei Zwischenknoten wirken je $0{,}6\cdot 1{,}0 = 0{,}6$ kN, das Moment in
Feldmitte ist $0{,}3\cdot 8^2/8 = 2{,}4$ kNm. Das multimodale Verfahren liefert 2,48 kNm.

### Beispiel

Eine Kragstütze von 6 m Höhe ($EI_y = 48\,000$ kNm², masselos, Elementteilung 2 × 3 m) trägt 20 t bei 3 m und 10 t am
Kopf. Spektrum DIN EN 1998-1/NA:2011, Zone 2, C-R ($a_{gR} = 0{,}6$ m/s², $S = 1{,}5$, $T_C = 0{,}3$ s), $q = 1{,}5$:
Plateau $0{,}6\cdot 1{,}5\cdot 2{,}5/1{,}5 = 1{,}5$ m/s².

- Eigenwerte: $T_1 = 0{,}8446$ s mit der Eigenform $s = (0{,}3274;\ 1)$, $T_2 = 0{,}1640$ s.
- $S_d(T_1) = 1{,}5\cdot 0{,}3/0{,}8446 = 0{,}5328$ m/s², $F_b = 0{,}5328\cdot 30\cdot 1{,}0 = 15{,}984$ kN
  (zwei Geschosse, $\lambda = 1$).
- Verteilung nach der Eigenform: $s_i\cdot m_i = 6{,}547$ und $10$, also $F_1 = 6{,}324$ kN bei 3 m und
  $F_2 = 9{,}660$ kN am Kopf. Fußmoment $M = 6{,}324\cdot 3 + 9{,}660\cdot 6 = 76{,}93$ kNm.
- Mit $T_1 = 2\cdot\sqrt{u}$: Die Gewichte 200 kN und 100 kN verschieben den Kopf um $u = 0{,}2438$ m, also
  $T_1 = 0{,}987$ s, $S_d = 0{,}4557$ m/s² und $F_b = 13{,}67$ kN. Die Näherung ergibt hier eine längere Periode
  als die Eigenwertberechnung und damit, weil $T_1$ auf dem fallenden Ast liegt, eine kleinere Kraft.

Die Werte stehen im App-Test `t54d`; `t54k` und `t54l` prüfen $T_1 = 2\cdot\sqrt{u}$, die Torsion und Gl. NA.D.3.

## Multimodales Antwortspektrumverfahren

Jede Eigenform $j$ verhält sich wie ein Einmassenschwinger (Abschnitt 16.2). Unter der Bodenbeschleunigung in
$x$-Richtung gilt für ihre Koordinate $\ddot q_j + 2\cdot\xi\cdot\omega_j\cdot\dot q_j + \omega_j^2\cdot q_j = -\Gamma_j\cdot a_g(t)$
mit dem Beteiligungsfaktor und der effektiven Masse

$$
\Gamma_j = \frac{\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}_x}{m_j}, \qquad
M^*_j = \frac{\left(\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}_x\right)^2}{m_j}, \qquad
m_j = \boldsymbol{\phi}_j^T\,\mathbf{M}\,\boldsymbol{\phi}_j .
$$

Die größte Antwort liest man am Spektrum ab:

$$
q_j = \frac{\Gamma_j\cdot S_d(T_j)}{\omega_j^2} .
$$

Damit ist die größte Antwort einer Größe $E$ (Verschiebung, Stabendgröße, Lagerkraft) in der Eigenform $j$

$$
E_j = q_j\cdot E(\boldsymbol{\phi}_j),
$$

wobei $E(\boldsymbol{\phi}_j)$ die Größe für den Verschiebungszustand $\boldsymbol{\phi}_j$ ist, wie beim Zeitverlauf
ohne Elementlasten berechnet. Die Normierung der Eigenformen kürzt sich heraus. Bei Stäben mit eigener Masse gehören auch hier die
Trägheitskräfte zu den Stabendgrößen (Abschnitt 13.9). Mit $\mathbf{F}_{starr} = \mathbf{0}$ und
$\ddot{\mathbf{u}} = -\omega_j^2\,\boldsymbol{\phi}_j\,q_j$ ist

$$
\mathbf{S}_j = \left(\mathbf{K}_e - \omega_j^2\,\mathbf{M}_e\right)\boldsymbol{\phi}_{j,e}\;q_j .
$$

Die Fußschubkraft der Eigenform ist $\Gamma_j\cdot S_d(T_j)\cdot\boldsymbol{\phi}_j^T\,\mathbf{M}\,\mathbf{r}_x = M^*_j\cdot S_d(T_j)$.

### Überlagerung

Die Größtwerte der Eigenformen treten nicht gleichzeitig auf. Die Normen überlagern sie statistisch:

$$
\text{SRSS:}\quad E = \sqrt{\sum_j E_j^2}, \qquad
\text{CQC:}\quad E = \sqrt{\sum_i\sum_j \rho_{ij}\cdot E_i\cdot E_j} .
$$

Der Korrelationsbeiwert der CQC (Complete Quadratic Combination) nach Der Kiureghian [23] ist für gleiche Dämpfung
$\xi$ und $r = \omega_j/\omega_i$

$$
\rho_{ij} = \frac{8\cdot\xi^2\cdot(1 + r)\cdot r^{1{,}5}}{(1 - r^2)^2 + 4\cdot\xi^2\cdot r\cdot(1 + r)^2} .
$$

Es ist $\rho_{ii} = 1$, und $\rho_{ij}$ fällt schnell ab, wenn die Perioden auseinanderliegen; dann geht die CQC in die
SRSS über. Liegen zwei Perioden dicht beieinander, ist $\rho_{ij}$ groß und die Vorzeichen der $E_i$ zählen. Die
SRSS ist nach EN 1998-1, 4.3.3.3.2(2) nur zulässig, wenn alle maßgebenden Eigenformen unabhängig sind,
$T_j \le 0{,}9\cdot T_i$. d2beam prüft das für alle Eigenformen mit mindestens 1 % effektiver Masse und gibt sonst
einen Hinweis. Voreinstellung ist die CQC mit $\xi = 5$ %.

### Anzahl der Eigenformen

Nach EN 1998-1, 4.3.3.3.1(3) müssen die berücksichtigten Eigenformen zusammen mindestens 90 % der Gesamtmasse
aktivieren, und alle Eigenformen mit mehr als 5 % effektiver Masse müssen dabei sein. d2beam überlagert alle
gerechneten Eigenformen (Anzahl im Tab Dynamik) und gibt einen Hinweis,

- wenn $\sum M^*_j$ unter 90 % der Gesamtmasse bleibt. Ist schon die mit allen Eigenformen erreichbare Masse
  (Abschnitt 16.2) kleiner als 90 %, weil ein Teil der Masse an den Lagern unmittelbar mit dem Boden geht, verweist
  der Hinweis auf 4.3.3.3.1(5);
- wenn die letzte gerechnete Eigenform noch mehr als 5 % hat und von der erreichbaren Masse noch mehr als 5 % fehlen:
  Dann kann eine nicht gerechnete Eigenform über 5 % liegen.

### Grundzustand und Ergebnisse

Die überlagerten Werte haben kein Vorzeichen und gehören nicht zusammen: Das größte Moment am Fuß und die größte
Kopfverschiebung treten nicht im selben Augenblick auf. Ausgegeben wird deshalb je Größe $E \ge 0$, um einen
wählbaren **Grundzustand** (kein, ein Lastfall, eine Kombination oder das Ende einer Bauphase):

$$
\max = E_{stat} + E, \qquad \min = E_{stat} - E .
$$

Für die Erdbebensituation ist der Grundzustand die quasi-ständige Kombination $\sum G_{k,j} + \sum\psi_{2,i}\cdot Q_{k,i}$
(EN 1990, Gl. 6.12b ohne $A_{Ed}$), die du als Kombination anlegst. Überlagern lassen sich $E_{stat}$ und $E$ nur,
wenn die Statik linear nach Theorie I. Ordnung rechnet; streng genommen gilt das Superpositionsprinzip nur dann.
Bei **Theorie II. Ordnung** oder **nichtlinearen Materialeigenschaften** ist der Grundzustand das Ergebnis einer
Kombination (bzw. mit Bauablauf das Ende einer Bauphase) so, wie d2beam sie nach Theorie II. Ordnung bzw. nichtlinear
gerechnet hat; ein einzelner Lastfall geht dann nicht, weil d2beam in diesem Fall nur Kombinationen rechnet. $E$
bleibt linear nach Theorie I. Ordnung, denn die Eigenformen sind die des linearen Systems. max/min = Grundzustand
$\pm E$ ist deshalb eine Näherung, auf die d2beam im Ausdruck hinweist: Die Verformung des Grundzustands und die
Normalkräfte (P-$\Delta$) wirken nicht auf $E$ zurück. Den P-$\Delta$-Effekt für $E$ erfasst die Norm über den
Beiwert $\theta$ (EN 1998-1, 4.4.2.2, Abschnitt „Verschiebungen und Stockwerksverschiebung“). Beispiel: Eine 4 m hohe
Kragstütze ($EI = 48\,000$ kNm²) mit $P_x = 10$ kN und $P_z = 500$ kN am Kopf hat nach Theorie II. Ordnung das
Fußmoment $10\cdot\tan(4\varepsilon)/\varepsilon = 42{,}38$ kNm statt 40 kNm; dieser Wert ist der Grundzustand, $E$
kommt unverändert dazu (App-Tests `t54o`, nichtlinear `t54p`).

Mit **Bauablauf** (Kapitel 17) ist der Grundzustand das Ergebnis einer Kombination oder das Ende einer Bauphase, so
wie die Kette es gerechnet hat, also mit allen Systemwechseln (z. B. Riegel erst gelenkig, dann biegesteif). Ein
einzelner Lastfall geht dann nicht, weil d2beam mit Bauphasen keine Ergebnisse je Lastfall rechnet. $E$ kommt aus
den Eigenformen des Systems am Ende des Bauablaufs. Beispiel (App-Test `t55a`): Am Stützenfuß ist der Grundzustand am
Ende von B2 $11{,}17$ kNm und $E = 17{,}08$ kNm, also $\max = 28{,}25$ und $\min = -5{,}91$ kNm.

Die Tabellen im Tab Ergebnisse und im PDF zeigen die Eigenformen ($T_j$, $S_d(T_j)$, $\Gamma_j$, $M^*_j$, $q_j$) mit
ihrer Summe und dem Fußschub, dann für Knoten, Lager, Stabenden und die Schnittgrößen entlang der Stäbe jeweils
stat., $E$, max und min. Entlang eines Stabes ohne eigene Masse ist $E$ je Eigenform linear zwischen den
Stabenden, mit Stabmasse kommt der Verlauf aus den Trägheitskräften dazu (wie beim Zeitverlauf, Abschnitt 16.4); überlagert wird an
jeder Stelle. In der Grafik zeichnet d2beam unter der Auswahl
„Antwortspektrum (multimodal)“ den Grundzustand als Fläche und max und min als Linien.

Die Verschiebungen in den Tabellen sind die elastischen $d_e$ aus dem Bemessungsspektrum. Die wirklichen
Verschiebungen $d_s = q_d\cdot d_e$ und die Stockwerksverschiebungen stehen im eigenen Abschnitt am Ende (unten).

### Beispiel

Dieselbe Stütze wie oben (2 × 3 m, 20 t bei 3 m, 10 t am Kopf, NA 2011, Zone 2, C-R, $q = 1{,}5$). Die beiden
Eigenformen aktivieren zusammen $\sum M^*_j = 30{,}000$ t, also 100 % der Masse. $V_{\text{Fuß}}$ ist die
Fußschubkraft, $M_3$ das Moment bei 3 m:

| $j$ | $T_j$ [s] | $S_d$ [m/s²] | $M^*_j$ [t] | $V_{\text{Fuß}}$ [kN] | $M_{\text{Fuß}}$ [kNm] | $M_3$ [kNm] | $u_{\text{Kopf}}$ [mm] |
|:---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 0,8446 | 0,5328 | 22,548 | 12,014 | 57,822 | 21,781 | 13,119 |
| 2 | 0,1640 | 1,5000 | 7,452 | 11,178 | 17,213 | −16,320 | −0,370 |
| SRSS | | | | 16,409 | 60,330 | 27,217 | 13,124 |
| CQC | | | | 16,427 | 60,366 | 27,188 | 13,123 |

Die Perioden liegen weit auseinander ($r = 5{,}15$, $\rho_{12} = 0{,}0022$); CQC und SRSS unterscheiden sich kaum. Das
Ersatzkraftverfahren lieferte $F_b = 15{,}98$ kN, aber ein Fußmoment von $76{,}93$ kNm: Es setzt die ganze Masse in
der Grundeigenform an, die das größte Hebelmoment hat, während die zweite Eigenform viel Schub, aber wenig Moment
bringt. Die Werte sind mit einem Modell aus zwei Freiheitsgraden nachgerechnet (App-Tests `t54g` bis `t54j`).

Diese Stütze hat nur Knotenmassen. Wie wichtig der Anteil $\omega_j^2\,\mathbf{M}_e$ bei Stäben mit eigener Masse ist, zeigt eine 6 m hohe
Kragstütze (30/40 cm, Wichte 25 kN/m³), die nur ihre eigene Masse trägt, mit demselben Spektrum:

| | 1 Element | 4 Elemente | 8 Elemente |
|:------------------------------------|---:|---:|---:|
| Querkraft am Fuß ohne $\mathbf{M}_e$ [kN] | 1,272 | 1,725 | 1,739 |
| Querkraft am Fuß, d2beam [kN] | 1,680 | 1,741 | 1,741 |
| Moment am freien Ende ohne $\mathbf{M}_e$ [kNm] | 1,059 | 0,121 | 0,034 |
| Moment am freien Ende, d2beam [kNm] | 0 | 0 | 0 |

Ohne den Massenanteil wäre die Querkraft mit einem Element um 24 % zu klein. Mit ihm ist der Fußschub für jede Teilung genau die Überlagerung der
$M^*_j\cdot S_d(T_j)$ (App-Tests `t89a` bis `t89e`). Dasselbe gilt für Massen
aus Streckenlasten (Abschnitt 13.5): Im App-Test `t55d` hält ein Lager den Riegel in $x$, und der Fußschub steigt von 5,702 auf 8,554 kN, weil der
Teil der Riegelmasse nahe am Lager seine Trägheitskraft direkt dort abgibt.

## Verschiebungen und Stockwerksverschiebung

Die Rechnung mit dem Bemessungsspektrum ist linear und um den Verhaltensbeiwert $q$ abgemindert. Ihre Verschiebungen
$d_e$ sind deshalb zu klein: Das Tragwerk plastiziert und verformt sich etwa so weit wie ein elastisches Tragwerk unter
dem unabgeminderten Spektrum („Prinzip gleicher Verschiebungen“). EN 1998-1, 4.3.4 setzt

$$
d_s = q_d \cdot d_e ,
$$

mit $q_d = q$, wenn nichts anderes festgelegt ist. DIN 4149:2005, 6.3 (Gl. 33) und Anhang NA.D.6 des NA (Gl. NA.D.8
bzw. NA.D.11) schreiben dasselbe mit $q$. Im Dialog Antwortspektrum gibst du $q_d$ an; leer heißt $q_d = q$ des
gewählten Spektrums. Hat das Spektrum kein $q$ (Wertetabelle), nimmt d2beam $q_d = 1$ an und weist darauf hin.

**Begrenzung durch das elastische Spektrum.** Nach EN 1998-1, 4.3.4 braucht $d_s$ nicht größer zu sein als der Wert,
der sich aus dem elastischen Spektrum ergibt. Im Plateau und im abfallenden Ast ist $S_e = q\,S_d$, die Grenze ist dann
genau $q\,d_e$. Sie greift dort, wo das Bemessungsspektrum nicht einfach $S_e/q$ ist: unterhalb von $T_B$ und vor allem
an der Untergrenze $\beta\,a_g$ bei langen Perioden. d2beam bildet je Eigenform bzw. beim Ersatzkraftverfahren bei
$T_1$ das Verhältnis $S_e(T)/S_d(T)$ und überlagert die Anteile $d_e\,S_e/S_d$ genauso wie $d_e$:

$$
d_s = \min\big(q_d \cdot E(d_{e,j}),\; E(d_{e,j}\,S_e(T_j)/S_d(T_j))\big) .
$$

Das gilt für jede Ebene, jede Stockwerksverschiebung $d_r$ und das größte $d_s$ eines Knotens; begrenzte Werte sind in
der Tabelle mit * markiert, die Spalte $d_{s,el}$ zeigt die Grenze. Das elastische Spektrum (5 % Dämpfung, $\eta = 1$)
kennt d2beam für EN 1998-1, DIN 4149 und beide NA; beim NA:2011 mit $T_B = 0{,}05$ bzw. $0{,}1$ s aus Tabelle NA.4 (das
Bemessungsspektrum hat $T_B = 0{,}01$ s). Bei einer Wertetabelle gibt es keine Grenze, d2beam weist darauf hin. Die
Begrenzung ist im Dialog abschaltbar; sie gilt auch für ein eingegebenes $q_d$ (z. B. wird $q_d = 3$ bei $q = 1{,}5$ im
abfallenden Ast auf $1{,}5\,d_e$ zurückgenommen).

**$q_d$ nach Anhang B.** Die Anmerkung zu 4.3.4 sagt, dass $q_d$ im Allgemeinen größer als $q$ ist, wenn die
Grundperiode kleiner als $T_C$ ist (Bild B.2). Anhang B (informativ) gibt dafür für den äquivalenten Einmassenschwinger
Gl. (B.10): $d_t^* = d_{et}^*/q_u\,\big(1 + (q_u - 1)\,T_C/T^*\big)$. Mit $q_u = q$ und $d_e = d_{et}^*/q$ folgt

$$
q_d = 1 + (q - 1)\,\frac{T_C}{T_1} \quad (T_1 < T_C), \qquad q_d = q \quad (T_1 \ge T_C) .
$$

$q_u = q$ liegt auf der sicheren Seite: $q_d$ wächst mit $q_u$, und die tatsächliche Überfestigkeit macht $q_u$ eher
kleiner als $q$. Diese Regel schaltest du im Dialog ein (nur bei leerem $q_d$). $T_1$ ist beim Ersatzkraftverfahren
dessen Grundperiode, beim multimodalen Verfahren die Periode der Eigenform mit der größten effektiven Masse in $x$;
$T_C$ kommt aus dem Spektrum. Statt der Grenze aus dem elastischen Spektrum gilt dann Gl. (B.11): $d_t^* \le 3\,d_{et}^*$,
also $d_s \le 3\,E(d_{e,j}\,S_e/S_d)$, sonst höbe die Grenze die Vergrößerung wieder auf.

**Beispiele (App-Tests `t56f` bis `t56h`).** Dieselbe Stütze mit vierfachen Massen (80 t und 40 t) und dem Spektrum der
EN, Typ 1, Baugrund C, $a_g = 1{,}0$ m/s², $q = 6$: $T_1 = 1{,}689$ s, dort ist die Untergrenze $S_d = \beta\,a_g = 0{,}2$
m/s² maßgebend, $S_e = 1{,}021$ m/s², also $S_e/S_d = 5{,}106 < q$. Die zweite Eigenform ($T = 0{,}328$ s, Plateau) hat
$S_e/S_d = 6$. Am Kopf wird $d_s$ beim multimodalen Verfahren (CQC) von $6\cdot 19{,}702 = 118{,}213$ mm auf
$100{,}610$ mm begrenzt, beim Ersatzkraftverfahren von $6\cdot 23{,}625 = 141{,}750$ mm auf $5{,}106\cdot 23{,}625 =
120{,}630$ mm. Mit einem Zehntel der Massen und dem NA:2011 (C-R, $q = 1{,}5$, $T_C = 0{,}3$ s) wird $T_1 = 0{,}267$ s
und nach Anhang B $q_d = 1 + 0{,}5\cdot 0{,}3/0{,}267 = 1{,}562$; die Grenze $3 \cdot 1{,}5\,d_e$ greift nicht.

**Stockwerksverschiebung.** Für die Schadensbegrenzung (EN 1998-1, 4.4.3.2) zählt der Unterschied der Verschiebungen
zwischen Ober- und Unterkante eines Geschosses, die Stockwerksverschiebung $d_r$. EN 1998-1, 4.4.2.2(2) bildet sie aus
den **mittleren** seitlichen Verschiebungen $d_s$ der beiden Decken. Der Nachweis lautet

$$
d_r \, \nu \le \alpha \, h ,
\qquad
\alpha = 0{,}005 \text{ (spröde nichttragende Bauteile am Tragwerk)}, \; 0{,}0075 \text{ (duktile)}, \; 0{,}010
\text{ (ohne Einfluss)} .
$$

$h$ ist die Geschosshöhe. Der Abminderungsbeiwert $\nu$ berücksichtigt, dass die Schadensbegrenzung für ein häufigeres
Erdbeben gilt; EN empfiehlt $\nu = 0{,}5$ für die Bedeutungskategorien I und II und $0{,}4$ für III und IV. Lässt du $\nu$
im Dialog leer, nimmt d2beam den Wert nach der Norm des Spektrums:

- **DIN EN 1998-1/NA:2023-11:** $\nu = 0{,}4$ (NDP zu 4.4.3.2(2), Bedeutungskategorie IV). Für die Kategorien I bis III
  entfällt der Nachweis der Schadensbegrenzung ganz (NDP zu 2.1(1)P); d2beam gibt die Tabelle dann nur zur Information
  aus und sagt das.
- **DIN EN 1998-1/NA:2011-01:** Das NDP zu 4.4.3.2(2) nennt keinen Wert, es verlangt nur, dass nichttragende Bauteile
  und ihre Befestigungen den Einwirkungen standhalten. d2beam nimmt die Empfehlung der EN (nach $\gamma_I$).
- **DIN 4149:2005:** keine Begrenzung der Stockwerksverschiebung, nur $d_s = q\cdot d_e$ (6.3) und die Forderung an
  nichttragende Bauteile (6.4(2)); Tabelle zur Information, $\nu$ nach der Empfehlung der EN.
- **EN 1998-1, eigene Werte und Wertetabellen:** Empfehlung der EN, Kategorie aus $\gamma_I$ ($\ge 1{,}2$: $0{,}4$, sonst $0{,}5$;
  ohne $\gamma_I$ immer $0{,}5$).

**Geschossebenen.** Ein ebenes Stabwerk kennt keine Decken. d2beam nimmt deshalb als Ebenen entweder die $z$-Werte, die
du im Dialog angibst, oder automatisch alle Höhen der Knoten des Systems (ohne die Zwischenknoten, die nur die Rechnung
anlegt). Der Fußpunkt ist der tiefste gelagerte Knoten und kommt immer dazu. Die mittlere Verschiebung einer Ebene ist
das Mittel der Verschiebungen in $x$ aller Knoten auf dieser Höhe (gedrehte Lager auf $x$ projiziert). Liegen Knoten
zwischen den Decken, z. B. in Stützen, gibst du die Ebenen besser von Hand an, sonst entstehen Zwischengeschosse.

**Ersatzkraftverfahren.** $d_e$ ist die Verformung unter den Ersatzkräften, $\mathbf{d}_e = \mathbf{K}^{-1}\mathbf{F}$,
mit der linearen Steifigkeit des Systems der Eigenwerte (mit Bauablauf das System am Ende). Das sind dieselben Werte wie
die Verschiebungen des Lastfalls E nach Theorie I. Ordnung. Die Stockwerksverschiebung ist der Unterschied der
Mittelwerte.

**Multimodales Verfahren.** Hier darf man die Stockwerksverschiebung **nicht** aus den überlagerten Verschiebungen
bilden: $E(u_{oben}) - E(u_{unten})$ ist keine Größe, die je zusammen auftritt, und die Vorzeichen sind bei der
Überlagerung verloren. Wie jede andere Größe wird $d_r$ je Eigenform gebildet und dann überlagert:

$$
d_{r} = q_d \cdot E\big(\bar u_{oben,j} - \bar u_{unten,j}\big), \qquad \bar u_{\dots,j} = q_j \cdot
\text{Mittel der } \varphi_j \text{ in } x ,
$$

mit $E$ = SRSS bzw. CQC über die Eigenformen $j$. Ohne Grundzustand: Die statischen Verschiebungen aus den Gewichtslasten
gehören nicht zu $d_s$.

**Beispiel.** Dieselbe Stütze wie oben, $q_d = q = 1{,}5$, $\nu = 0{,}5$, Ebenen bei 3 m und 6 m:

| Geschoss | $d_e$ oben [mm] | $d_s$ oben [mm] | $d_r$ [mm] | $d_r\,\nu/h$ |
|:---|---:|---:|---:|---:|
| multimodal (CQC), 0–3 m | 4,333 | 6,499 | 6,499 | 0,00108 |
| multimodal (CQC), 3–6 m | 13,123 | 19,685 | 13,307 | 0,00222 |
| Ersatzkraft, 0–3 m | 5,245 | 7,867 | 7,867 | 0,00131 |
| Ersatzkraft, 3–6 m | 15,734 | 23,601 | 15,734 | 0,00262 |

Beim multimodalen Verfahren ist $d_r$ im oberen Geschoss mit 13,307 mm größer als $1{,}5\cdot(13{,}123 - 4{,}333) =
13{,}185$ mm: In der zweiten Eigenform bewegen sich die beiden Ebenen gegeneinander ($0{,}566$ und $-0{,}370$ mm), das
vergrößert den Unterschied. Die Ersatzkräfte sind hier $F_1 = F_2 = 7{,}992$ kN (lineare Verteilung,
$z_i m_i = 60$ je Knoten), $d_e = \mathbf{K}^{-1}\mathbf{F}$ mit der Nachgiebigkeit des Kragarms. Alle Werte sind mit
`nachrechnung/t56_nachrechnung.py` nachgerechnet (App-Tests `t56a` bis `t56c`).

**Theorie II. Ordnung: Empfindlichkeitsbeiwert $\theta$.** Aus der Stockwerksverschiebung folgt nach EN 1998-1,
4.4.2.2(2) je Geschoss

$$
\theta = \frac{P_{tot}\, d_r}{V_{tot}\, h} .
$$

$P_{tot}$ ist die gesamte Gewichtskraft am und oberhalb des betrachteten Geschosses in der
Erdbeben-Bemessungssituation, $V_{tot}$ der gesamte Erdbebenschub des Geschosses (die Geschossquerkraft), $d_r$ die
Stockwerksverschiebung von oben und $h$ die Geschosshöhe. Die Folgerungen (4.4.2.2(2) bis (4)):

- $\theta \le 0{,}10$: Theorie II. Ordnung braucht nicht berücksichtigt zu werden.
- $0{,}10 < \theta \le 0{,}20$: Es reicht, die Erdbebenschnittgrößen mit $1/(1-\theta)$ zu vergrößern.
- $0{,}20 < \theta \le 0{,}30$: Theorie II. Ordnung ist zu rechnen (in d2beam: Kombination mit Lastfall E nach
  Th. II. O.).
- $\theta > 0{,}30$: nicht zulässig.

DIN 4149:2005, 7.2.2(2) bis (4) mit Gl. (39) ist gleich. Die nationalen Anhänge DIN EN 1998-1/NA:2011-01 und
NA:2023-11 legen zu 4.4.2.2 nichts fest. Wer aber nach den vereinfachten Regeln des Anhangs NA.D rechnet, braucht Effekte
nach Theorie II. Ordnung bei der Ermittlung der Erdbebeneinwirkung nicht zu berücksichtigen (NA.D.8(1)); dann sagt
d2beam, dass $\theta$ nur zur Information dasteht.

d2beam bildet die Werte so:

- $P_{tot}$ ist die Summe der Gewichte aller Knoten über der Unterkante des Geschosses, Masse mal $g = 10$ m/s²
  (wie bei den Massen aus Lasten). Die Massen enthalten $G + \psi_{E}\,Q$, die EN meint $G + \psi_{2}\,Q$; mit
  $\varphi < 1$ liegt $P_{tot}$ deshalb etwas zu niedrig. d2beam weist darauf hin.
- $V_{tot}$ ist die Summe der Erdbebenkräfte in $x$ derselben Knoten. Beim Ersatzkraftverfahren sind das die
  Ersatzkräfte $F_i$, beim multimodalen Verfahren die Trägheitskräfte $\mathbf{K}\,\boldsymbol{\varphi}_j\,q_j$ je
  Eigenform, deren Summe erst je Eigenform gebildet und dann mit SRSS bzw. CQC überlagert wird (wie $d_r$).
- $d_r$ ist die Stockwerksverschiebung aus der Tabelle davor, also schon mit $q_d$ vergrößert.

Für das Beispiel oben ($P_{tot} = 300$ kN im unteren, $100$ kN im oberen Geschoss, $h = 3$ m):

| Geschoss | $V_{tot}$ [kN] | $d_r$ [mm] | $\theta$ |
|:---|---:|---:|---:|
| multimodal (CQC), 0–3 m | 16,427 | 6,499 | 0,0396 |
| multimodal (CQC), 3–6 m | 9,063 | 13,307 | 0,0489 |
| Ersatzkraft, 0–3 m | 15,984 | 7,867 | 0,0492 |
| Ersatzkraft, 3–6 m | 7,992 | 15,734 | 0,0656 |

Alle $\theta \le 0{,}1$. Mit nur einer Ebene bei 6 m und $q_d = 3$ (SRSS, App-Test `t56b`) wird $\theta = 0{,}120$,
die Erdbebenschnittgrößen sind dann mit $1/(1 - 0{,}120) = 1{,}136$ zu vergrößern.

**Faktor $1/(1-\theta)$.** Liegt das größte $\theta$ aller Geschosse zwischen 0,1 und 0,2, vergrößert d2beam die
Erdbebengrößen des Verfahrens mit $1/(1-\theta_{max})$ (EN 1998-1, 4.4.2.2(3)); im Dialog Antwortspektrum kannst du
das abschalten. Beim Ersatzkraftverfahren bekommt der Lastfall E die Kräfte $F_i/(1-\theta_{max})$, die Tabelle der
Ersatzkräfte zeigt $F_i$ ohne Faktor, und eine Zeile darüber nennt ihn. Beim multimodalen Verfahren werden alle
Größen $E$ (Verschiebungen, Lagerkräfte, Schnittgrößen, Hüllkurven) mit dem Faktor multipliziert. $\theta$ selbst und
die Tabellen der Verschiebungen und Stockwerke bleiben ohne Faktor, sonst hinge $\theta$ von sich selbst ab. Bei
$\theta_{max} > 0{,}2$ wendet d2beam keinen Faktor an und schreibt die Zeile rot: dann ist Theorie II. Ordnung zu rechnen
(Kombination mit Lastfall E nach Th. II. O.) bzw. das Tragwerk steifer zu machen.

Im Beispiel mit einer Ebene bei 6 m und $q_d = 3$ wird beim Ersatzkraftverfahren $d_r = 3\cdot 15{,}734 = 47{,}203$ mm
und $\theta = 300\cdot 0{,}047203/(15{,}984\cdot 6) = 0{,}1477$; der Lastfall E bekommt
$F_i = 7{,}992\cdot 1{,}1732 = 9{,}377$ kN (App-Tests `t56d`, abgeschaltet `t56e`). Beim multimodalen Verfahren mit SRSS
(`t56b`) wird $E(\Sigma A_x) = 16{,}409\cdot 1{,}1363 = 18{,}646$ kN.

## Vertikalkomponente und Kombination der Richtungen

**Wann nötig.** Nach EN 1998-1, 4.3.3.5.2(1) sollte die Vertikalkomponente berücksichtigt werden, wenn
$a_{vg} > 0{,}25\,g = 2{,}5$ m/s² ist, und zwar für horizontale oder fast horizontale Bauteile mit 20 m Spannweite oder
mehr, für auskragende Bauteile über 5 m, für vorgespannte Bauteile, für Balken, die Stützen tragen, und für
schwingungsisolierte Bauwerke. In Deutschland ist $a_{vg}$ immer kleiner; dort sagen DIN 4149:2005, 6.2.4.2 und der NA
(NA.D.5(2), 2011 und 2023 gleich), dass die Vertikalkomponente üblicherweise vernachlässigt werden darf, außer bei Balken
und Decken, die Stützen oder aussteifende bzw. tragende Wände tragen. Die Schnittgrößen daraus brauchen nur für diese
Bauteile und die unmittelbar angeschlossenen gebildet zu werden (4.3.3.5.2(3)).

**Spektrum.** Elastisch gilt EN 1998-1, 3.2.2.3 mit $\beta_0 = 3{,}0$. Für die Bemessung nimmt EN 1998-1, 3.2.2.5(5)
die Gleichungen (3.13) bis (3.16) des horizontalen Bemessungsspektrums, mit $a_{vg}$ statt $a_g$, $S = 1$ und den
Kontrollperioden des vertikalen Spektrums; der Verhaltensbeiwert $q_v$ sollte im Normalfall nicht größer als 1,5 sein
(3.2.2.5(6)). Die Werte je Norm:

| Norm | $a_{vg}$ | $S$ | $T_B$ | $T_C$ | $T_D$ |
|:---|:---|:---|---:|---:|---:|
| EN 1998-1 (Tabelle 3.4) | $0{,}90\,a_g$ (Typ 1), $0{,}45\,a_g$ (Typ 2) | 1 | 0,05 | 0,15 | 1,0 |
| NA:2011 (NDP zu 3.2.2.3) | $0{,}5\,a_{gR}\gamma_I$ | 1 | 0,05 | 0,20 | 2,0 |
| NA:2023 (Tabelle NA.3) | $0{,}7\,a_g$ | 1 | 0,05 | 0,20 | 1,20 |
| DIN 4149 (5.4.1(4), Tabelle 5) | $0{,}7\,a_g\gamma_I$ | wie Tabelle 5 (1,0 bis 1,5) | 0,05/0,1 | 0,20 | 2,0 |

DIN 4149 nimmt ausdrücklich das horizontale Spektrum (Gl. 6 bis 9) mit abgeminderter Beschleunigung, also auch mit
$S$ nach Tabelle 5. Im Dialog Antwortspektrum gibst du $q_v$ an (Vorgabe 1,0); die gestrichelte Kurve der Grafik ist das
vertikale Bemessungsspektrum mit diesem $q_v$.

**Rechnung.** Die Eigenformen sind dieselben; nur der Einflussvektor ist $\mathbf{r}_z$ statt $\mathbf{r}_x$:

$$
\Gamma_{z,n} = \frac{\boldsymbol{\varphi}_n^T \mathbf{M}\,\mathbf{r}_z}{m_n}, \qquad
q_{z,n} = \Gamma_{z,n}\,\frac{S_{d,v}(T_n)}{\omega_n^2} ,
$$

und jede Größe wird wie in $x$ über die Eigenformen überlagert (SRSS bzw. CQC), das gibt $E_z$. Die Bemessungswerte
aus beiden Richtungen kombiniert d2beam je Größe, wahlweise nach EN 1998-1, Gl. (4.20) bis (4.22), in der Ebene ohne
$E_y$:

$$
E = \max\big(E_x + 0{,}3\,E_z;\; 0{,}3\,E_x + E_z\big) ,
$$

oder nach 4.3.3.5.1(2) b), auf die Vertikale erweitert (4.3.3.5.2(4)): $E = \sqrt{E_x^2 + E_z^2}$. Weil $E_x$ und $E_z$
immer positiv sind, ist damit das ungünstigste Vorzeichen jeder Komponente gewählt (4.3.3.5.1(5)P). Kombiniert werden
Knotenverschiebungen, Lagerkräfte, Stabendgrößen, Fußschub und die Hüllkurven an jeder Stelle; max/min = Grundzustand
$\pm E$ wie bisher. Die Verschiebungen $d_s$, die Stockwerksverschiebungen und $\theta$ bleiben aus $x$ allein, der
Faktor $1/(1-\theta)$ wirkt nur auf $E_x$.

**Beispiel (App-Tests `t57a` bis `t57c`).** Stütze 3 m (eingespannt) mit 20 t am Kopf und einem 4 m langen Kragträger
mit 5 t am Ende, $EI = 48\,000$ kNm², $EA = 3{,}6\cdot 10^6$ kN, vier Eigenformen, CQC. NA:2011, Zone 3, C-R, $q = 1{,}5$,
$q_v = 1{,}0$: $T_1 = 0{,}639$ s, $T_2 = 0{,}250$ s; vertikal $S_{d,v}(T_1) = 0{,}4\cdot 2{,}5\cdot 0{,}2/0{,}639 = 0{,}313$
m/s². Am Fuß der Stütze:

| Größe | $E_x$ | $E_z$ | $E_x + 0{,}3E_z$ | $0{,}3E_x + E_z$ | $\sqrt{E_x^2+E_z^2}$ ($q_v = 1{,}5$) |
|:---|---:|---:|---:|---:|---:|
| $M$ [kNm] | 70,630 | 11,563 | **74,099** | 32,753 | 71,050 |
| $N$ [kN] | 11,887 | 14,231 | 16,156 | **17,797** | 16,043 |

Beim Moment ist $x$ maßgebend, bei der Normalkraft die Vertikale. Mit DIN 4149 (Zone 2, C-R, vertikal $S = 1{,}5$) wird
die Normalkraft der Stütze $0{,}3\cdot 8{,}915 + 22{,}414 = 25{,}088$ kN. Nachgerechnet mit
`nachrechnung/t57_nachrechnung.py` (Stabwerk mit Euler-Bernoulli-Stäben, Eigenformen mit numpy).

## Grenzen

- Die Vertikalkomponente gibt es nicht für die Verschiebungen und Stockwerke. Beim multimodalen Verfahren kombiniert
  d2beam die Richtungen selbst, beim Ersatzkraftverfahren machst du das mit den beiden Lastfällen E.
- Die Vertikalkomponente wirkt im ganzen Modell. Nach EN 1998-1, 4.3.3.5.2(2) genügt auch ein **Teilmodell**: nur die
  Bauteile, auf die die Vertikale wirkt (z. B. ein Abfangträger mit den Stützen darüber und darunter), und die Steifigkeit der
  Nachbarbauteile, etwa als Federn. Dafür gibst du den Ausschnitt als eigenes System mit seinen Massen ein. Die
  Schnittgrößen brauchst du nach 4.3.3.5.2(3) nur für diese Bauteile und die unmittelbar stützenden.
- Torsion und zufällige Exzentrizitäten sind räumlich; im ebenen Modell gibt es nur den pauschalen Zuschlag nach
  NA.D.4(1).
- $E$ des multimodalen Verfahrens ist immer linear nach Theorie I. Ordnung, auch wenn der Grundzustand nach
  Theorie II. Ordnung gerechnet ist. Den Lastfall E des Ersatzkraftverfahrens rechnet d2beam in Kombinationen so wie
  im Register Haupt eingestellt, also auch nach Theorie II. Ordnung. Den Beiwert $\theta$ (EN 1998-1, 4.4.2.2)
  rechnet d2beam je Geschoss aus und bringt bei $0{,}1 < \theta \le 0{,}2$ den Faktor $1/(1-\theta_{max})$ an, für
  alle Geschosse derselbe. Nichtlineare statische Verfahren (Pushover) sind nicht eingebaut; für nichtlineares
  Verhalten bleibt der Zeitverlauf (Kapitel 16).
- Mit Bauablauf geht der Lastfall E des Ersatzkraftverfahrens wie jeder andere Lastfall in Kombinationen ab dem Ende
  einer Bauphase, z. B. „Ende von B2 $+$ E“ und „Ende von B2 $-$ E“ (Faktor $-1$); die Umhüllende über beide
  Kombinationen gibt die Grenzwerte (App-Test `t55a`). Eigenwerte, Ersatzkräfte und multimodales Verfahren rechnen
  mit dem System am Ende des Bauablaufs: Stäbe, die ausgebaut werden (z. B. ein Montageverband), fehlen; Lager mit
  Bauphase sind gesetzt (dann starr) oder fehlen; Gelenke haben ihren Endzustand (App-Tests `t55b` bis `t55d`).

# Dynamik: Zeitintegration

## Wozu ein zweites Verfahren?

Kapitel 16 zerlegt die Bewegung in Eigenformen und löst jede für sich exakt. Für lineare Tragwerke ist das schnell und
genau. Die **Zeitintegration** arbeitet dagegen am vollen System: Sie berechnet aus dem Zustand zur Zeit $t_n$ den Zustand
zur Zeit $t_{n+1} = t_n + \Delta t$, Schritt für Schritt und ohne Eigenformen. Du wählst sie im Tab Haupt mit der
Berechnungsart **„dynamisch (Zeitintegration)“**; der modale Zeitverlauf heißt dort „dynamisch (modal)“.

| | dynamisch (modal), Kapitel 16 | dynamisch (Zeitintegration) |
|:-----------------|:---------------------------------|:---------------------------------|
| Unbekannte | wenige modale Koordinaten $q_j$ | alle Freiheitsgrade $\mathbf{u}$ |
| Fehler durch | weggelassene Eigenformen | den Zeitschritt $\Delta t$ |
| Dämpfung | je Eigenform | als Matrix $\mathbf{C}$ |
| Aufwand | gering | größer |

Anregung, Anfangsverformung, Ausgangszustand und Ausgabe sind bei beiden Verfahren gleich. Du kannst also dieselbe
Eingabe mit beiden rechnen und die Ergebnisse vergleichen.

Beide rechnen auch nichtlineare Federn, das modale Verfahren als FNA (Abschnitt 16.5), die Zeitintegration nach
Abschnitt 22.7. Einen Stoßkörper, zum Beispiel eine fallende Kugel, gibt es nur bei der Zeitintegration (Abschnitt 22.8).

Auch P-Δ rechnen beide (Abschnitt 13.8). Nur die Zeitintegration kann die Normalkraft während der Schwingung mitführen und
starre Lager abheben lassen (Abschnitt 22.12).

**Grenzen:** Den Schichtenstab rechnet die Zeitintegration nur mit linearen Materialeigenschaften, weil Materialgesetze für wechselnde Belastung fehlen.

Zur Auswahl stehen Newmark, HHT-α und die zentralen Differenzen. Die ersten beiden sind für fast alle Aufgaben richtig, das dritte
Verfahren braucht sehr kleine Zeitschritte und steht deshalb weiter hinten (Abschnitt 22.11).

## Verfahren von Newmark

Zu lösen ist die Bewegungsgleichung aus Abschnitt 16.1:

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{C}\,\dot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{F}(t) .
$$

Newmark [25] nimmt an, wie die Beschleunigung innerhalb eines Zeitschritts verläuft. Daraus folgen Verschiebung und
Geschwindigkeit am Ende des Schritts:

$$
\begin{aligned}
\mathbf{u}_{n+1} &= \mathbf{u}_n + \Delta t\,\dot{\mathbf{u}}_n
 + \Delta t^2\left[\left(\tfrac12 - \beta\right)\ddot{\mathbf{u}}_n + \beta\,\ddot{\mathbf{u}}_{n+1}\right] , \\
\dot{\mathbf{u}}_{n+1} &= \dot{\mathbf{u}}_n + \Delta t\left[(1 - \gamma)\,\ddot{\mathbf{u}}_n
 + \gamma\,\ddot{\mathbf{u}}_{n+1}\right] .
\end{aligned}
$$

- $\beta = \tfrac14$, $\gamma = \tfrac12$: Die Beschleunigung ist im Schritt konstant, gleich dem Mittelwert aus Anfang
  und Ende.
- $\beta = \tfrac16$, $\gamma = \tfrac12$: Die Beschleunigung verläuft im Schritt linear.

Löst du die erste Gleichung nach $\ddot{\mathbf{u}}_{n+1}$ auf und setzt beide in das Gleichgewicht zur Zeit $t_{n+1}$
ein, bleibt ein lineares Gleichungssystem für $\mathbf{u}_{n+1}$ mit der **wirksamen Steifigkeit**

$$
\mathbf{K}^* = \frac{1}{\beta\,\Delta t^2}\,\mathbf{M} + \frac{\gamma}{\beta\,\Delta t}\,\mathbf{C} + \mathbf{K} .
$$

Bei festem $\Delta t$ ändert sich $\mathbf{K}^*$ nicht. d2beam zerlegt die Matrix einmal (Cholesky) und löst in jedem Schritt
nur noch mit einer neuen rechten Seite.

## Verfahren HHT-α

Ein Modell mit vielen Elementen hat sehr hohe Eigenfrequenzen, die kein sinnvoller Zeitschritt mehr auflöst. Sie
haben keine Aussage, können aber die Ergebnisse stören. Hilber, Hughes und Taylor [26] bilden das Gleichgewicht deshalb aus
Anteilen am Ende und am Anfang des Schritts, mit $-\tfrac13 \le \alpha \le 0$:

$$
\mathbf{M}\,\ddot{\mathbf{u}}_{n+1}
+ (1+\alpha)\left[\mathbf{C}\,\dot{\mathbf{u}}_{n+1} + \mathbf{K}\,\mathbf{u}_{n+1} - \mathbf{F}_{n+1}\right]
- \alpha\left[\mathbf{C}\,\dot{\mathbf{u}}_n + \mathbf{K}\,\mathbf{u}_n - \mathbf{F}_n\right] = \mathbf{0} ,
$$

$$
\beta = \frac{(1-\alpha)^2}{4} , \qquad \gamma = \frac{1 - 2\,\alpha}{2} .
$$

Das dämpft hohe Frequenzen und verändert die niedrigen kaum. Diese **numerische Dämpfung** wächst, je kleiner $\alpha$ ist;
mit $\alpha = 0$ bleibt genau Newmark mit $\beta = \tfrac14$, $\gamma = \tfrac12$. Vorgabe in d2beam ist HHT-α mit
$\alpha = -0{,}05$. Verwechsle dieses $\alpha$ nicht mit dem $\alpha$ der Rayleigh-Dämpfung.

## Zeitschritt: Stabilität und Genauigkeit

**Stabilität.** HHT-α und Newmark mit $\beta \ge \gamma/2$ sind bei linearen Systemen für jeden Zeitschritt stabil. Für
$\beta < \gamma/2$ wächst die Lösung über alle Grenzen, sobald der Zeitschritt zu groß wird. Mit $\gamma = \tfrac12$ gilt

$$
\Delta t_{cr} = \frac{1}{\omega_{max}\sqrt{\gamma/2 - \beta}} ,
\qquad \text{für } \beta = \tfrac16: \quad \Delta t_{cr} = \frac{2\sqrt{3}}{\omega_{max}} .
$$

Maßgebend ist die **größte** Eigenkreisfrequenz $\omega_{max}$ des Modells, auch wenn dich nur die kleinste interessiert.
Freiheitsgrade ohne Masse haben $\omega = \infty$, dann ist $\Delta t_{cr} = 0$. d2beam rechnet $\Delta t_{cr}$ aus und
schreibt die Grenze in die Ausgabe.

**Genauigkeit.** Stabil heißt nicht genau. Alle Verfahren verändern die Periode etwas. Am Einmassenschwinger sind es:

| Verfahren | $\Delta t \approx T/42$ | $\Delta t \approx T/21$ |
|:------------------------------------------|:-----:|:-----:|
| Newmark, $\beta = \tfrac14$ | +0,19 % | +0,74 % |
| HHT-α, $\alpha = -0{,}1$ | +0,24 % | +0,93 % |
| Newmark, $\beta = \tfrac16$ | +0,09 % | +0,37 % |
| zentrale Differenzen (Abschnitt 22.11) | −0,09 % | −0,38 % |

Der Fehler geht mit $\Delta t^2$ zurück und wächst als Phasenverschiebung mit jeder Schwingung an. Als Anhalt nimmst du
$\Delta t \le T/20$ für die höchste Eigenform, auf die es ankommt. Ist $\Delta t$ größer als $T_1/20$, gibt d2beam
einen Hinweis aus. Sicher bist du, wenn eine zweite Rechnung mit halbem Zeitschritt dieselben Ergebnisse liefert.

**Ausgabeschritt.** Rechnest du mit sehr kleinem $\Delta t$, muss nicht jeder Schritt gespeichert werden. Der Ausgabeschritt
legt fest, welche Zeitpunkte in Kurven, Tabellen und Extremwerte eingehen.

## Dämpfung

**Rayleigh:** $\mathbf{C} = a_0\,\mathbf{M} + a_1\,\mathbf{K}$, in der App $\alpha = a_0$ und $\beta = a_1$. Statt der Beiwerte
kannst du die Dämpfungsgrade $\xi_1$, $\xi_2$ bei zwei Frequenzen $f_1 < f_2$ eingeben. Aus $\xi = a_0/(2\omega) + a_1\,\omega/2$
folgt mit $\omega_i = 2\pi f_i$

$$
a_1 = \frac{2\,(\xi_2\,\omega_2 - \xi_1\,\omega_1)}{\omega_2^2 - \omega_1^2} ,
\qquad
a_0 = 2\,\xi_1\,\omega_1 - a_1\,\omega_1^2 .
$$

Bei gleichen Dämpfungsgraden $\xi_1 = \xi_2$ ist die Dämpfung zwischen $f_1$ und $f_2$ kleiner als an den Rändern, außerhalb
größer. Am kleinsten ist sie bei $\omega = \sqrt{a_0/a_1}$ mit $\xi_{min} = \sqrt{a_0\,a_1}$.

Den Beiwerten selbst siehst du nicht an, wie stark sie dämpfen. Im Dialog Zeitverlauf kannst du deshalb bei Rayleigh
den Abschnitt „α und β aus dem Diagramm bestimmen“ aufklappen. Er zeigt den Dämpfungsgrad über der Frequenz, dazu die
Eigenfrequenzen der letzten Rechnung mit ihren Dämpfungsgraden. Die beiden Frequenzen wählst du so, dass die
Eigenfrequenzen dazwischen liegen, auf die es ankommt. Beispiel: $f_1 = 0{,}5$ Hz, $f_2 = 50$ Hz und
$\xi_1 = \xi_2 = 5$ % ergeben $a_0 = 0{,}311$ 1/s und $a_1 = 3{,}15\cdot 10^{-4}$ s. Bei 5 Hz bleiben davon nur 0,99 % übrig.
Der Knopf „α und β übernehmen“ trägt die Beiwerte in den Dialog ein.

Nichtlineare Federn zählen im Anteil $a_1\,\mathbf{K}$ nicht mit. Sonst entstünde in einem fließenden Gelenk ein
Dämpfungsmoment $a_1\,c\,\dot{s}$ zusätzlich zum Fließmoment, das es dort nicht geben kann. Die ausgegebenen Dämpfungsgrade
sind deshalb etwas kleiner als nach der Formel für $\xi$.

**Einheitlich oder je Eigenform:** d2beam baut die Matrix aus den gerechneten Eigenformen auf:

$$
\mathbf{C} = \sum_j \frac{2\,\xi_j\,\omega_j}{m_j}\,(\mathbf{M}\,\boldsymbol{\phi}_j)(\mathbf{M}\,\boldsymbol{\phi}_j)^T .
$$

Jede dieser Eigenformen hat dann genau den Dämpfungsgrad $\xi_j$. Höhere Eigenformen bleiben ungedämpft, in der
Zeitintegration schwingen sie aber mit. Stören sie, erhöhst du die Anzahl der Eigenwerte oder nimmst HHT-α.

## Anfangswerte und Freiheitsgrade ohne Masse

Die Anfangsbeschleunigung folgt aus dem Gleichgewicht zur Zeit $t = 0$:
$\mathbf{M}\,\ddot{\mathbf{u}}_0 = \mathbf{F}_0 - \mathbf{K}\,\mathbf{u}_0$ (die Anfangsgeschwindigkeit ist null).

Hat ein Freiheitsgrad keine Masse, kann er keine Trägheitskraft aufnehmen und muss immer im statischen Gleichgewicht sein.
Mit den Zeigern $m$ (mit Masse) und $f$ (ohne Masse) bestimmt d2beam seine Anfangsverschiebung deshalb vorab:

$$
\mathbf{K}_{ff}\,\mathbf{u}_{f,0} = \mathbf{F}_{f,0} - \mathbf{K}_{fm}\,\mathbf{u}_{m,0} .
$$

## Nichtlineare Federn

Mit „Materialeigenschaften nichtlinear“ wirken Federgelenke und Knotenfedern mit ihrer Kennlinie, mit Hysterese, Ausfall
und M-N-Interaktion (Kapitel 15; $N$ enthält wie in Abschnitt 16.5 auch die Elementlasten der Kraftanregung). Wie bei FNA steckt jede Feder mit der Anfangssteifigkeit $c$ in $\mathbf{K}$, der Rest ist
eine Pseudokraft

$$
r_j = F_j(s_j) - c_j\,s_j - r_{0j} , \qquad s_j = s_{0j} + \mathbf{b}_j^T\,\mathbf{u} .
$$

$s_{0j}$ und $r_{0j}$ gehören zum Ausgangszustand. Mit $\mathbf{B} = [\mathbf{b}_1, \mathbf{b}_2, \ldots]$ sind die inneren Kräfte
$\mathbf{K}\,\mathbf{u} + \mathbf{B}\,\mathbf{r}$. Eingesetzt in das Gleichgewicht nach 22.3 wird aus dem Zeitschritt

$$
\mathbf{u}_{n+1} = \hat{\mathbf{u}} - (1+\alpha)\,\mathbf{K}^{*-1}\,\mathbf{B}\,\mathbf{r}_{n+1} ,
\qquad
\mathbf{K}^* = \frac{1}{\beta\,\Delta t^2}\,\mathbf{M} + (1+\alpha)\left[\frac{\gamma}{\beta\,\Delta t}\,\mathbf{C} + \mathbf{K}\right] .
$$

$\hat{\mathbf{u}}$ ist die Lösung ohne die neuen Pseudokräfte. Multiplizierst du mit $\mathbf{B}^T$, bleiben nur die
Federverformungen als Unbekannte:

$$
\mathbf{s} - \hat{\mathbf{s}} + \mathbf{H}\,\mathbf{r}(\mathbf{s}) = \mathbf{0} , \qquad
\mathbf{H} = (1+\alpha)\,\mathbf{B}^T\,\mathbf{K}^{*-1}\,\mathbf{B} .
$$

Das ist dieselbe Gleichung wie bei FNA, und d2beam löst sie genauso: Newton mit Liniensuche, bei Bedarf mit geteiltem
Zeitschritt bis $\Delta t/64$. Der Unterschied liegt in $\mathbf{H}$. Bei FNA kommt es aus den Ansatzvektoren, hier aus dem
vollen System. Es wird also nichts vernachlässigt, und $\mathbf{K}^*$ muss trotzdem nur einmal zerlegt werden.

**Zeitschritt.** Beginn und Ende des Fließens fallen immer auf das Ende eines Schritts. Das kostet Genauigkeit, die du
wieder mit einer zweiten Rechnung mit halbem $\Delta t$ prüfst. Ohne Dämpfung regt jeder Wechsel zwischen
elastisch und plastisch hohe Eigenschwingungen an. Verschiebungen und Gelenkmomente stimmen dann schon, wenn Lagerkräfte
noch um einige Prozent schwanken (App-Test t67j).

**Beispiel** (App-Test t67a). Kragarm aus 22.10 mit einem Federgelenk am Fuß, $c = 10^5$ kNm/rad, elastisch-plastisch mit
$M_y = \pm 40$ kNm, ohne Dämpfung. Bodenbeschleunigung in $z$ als Halbsinus mit 3 m/s² und $t_d = 0{,}2$ s,
$\Delta t = 0{,}001$ s. Nach 0,4 s ist die Spitze um 60,54 mm verschoben, das Gelenk verdreht sich höchstens um
14,38 mrad und dissipiert 0,559 kNm. Eine unabhängige Rechnung am Einmassenschwinger ergibt dieselben Werte.

## Stoßkörper

Eine Kugel fällt auf einen Balken, ein Fahrzeug prallt an eine Stütze: d2beam rechnet den stoßenden Körper als Punktmasse
$m_s$, die sich in einer festen Richtung $\mathbf{n}$ bewegt und einen Knoten trifft. Sein Weg $y$ ist eine zusätzliche
Unbekannte. Am Anfang hat er den Abstand $g_0$ vom Knoten und die Geschwindigkeit $v_0$. Mit der Verschiebung $\mathbf{u}_k$
des Knotens ist die **Eindrückung** im Kontakt

$$
s = y - g_0 - \mathbf{n}^T\mathbf{u}_k .
$$

Solange $s \le 0$ ist, fliegt der Körper frei. Bei $s > 0$ wirkt die Kontaktkraft $F_K$ auf den Körper zurück und auf den
Knoten in Stoßrichtung:

$$
m_s\,\ddot{y} = m_s\,g_n - F_K(s) , \qquad
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{C}\,\dot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{F}(t) + \mathbf{n}\,F_K(s) .
$$

$g_n$ ist der Anteil der Erdbeschleunigung $g = 9{,}81$ m/s² in Stoßrichtung, bei senkrechtem Fall also $g$. Zug kann der
Kontakt nicht übertragen. Der Körper springt deshalb zurück und kann wieder auftreffen.

**Kontaktkennlinie.** $F_K(s)$ ist linear ($F_K = k\,s$) oder ein Polygon. Mit dem Polygon beschreibst du zum Beispiel ein
Fahrzeug mit weicher Knautschzone und steifer Fahrgastzelle. Bei der Entlastung gibt es zwei Möglichkeiten:

- **elastisch:** Die Kraft geht auf derselben Linie zurück, es bleibt keine Verformung.
- **plastisch:** Nach der größten Eindrückung $s_{max}$ fällt die Kraft mit der Steigung $k_e$. Es bleibt die Eindrückung
  $s_{pl} = s_{max} - F_{max}/k_e$, und die Fläche zwischen Be- und Entlastung ist dissipiert. Beim nächsten Stoß beginnt der
  Kontakt erst wieder bei $s_{pl}$.

**Stoßzahl.** Gegen ein starres Hindernis ist die Stoßzahl $e$ das Verhältnis der Geschwindigkeiten nach und vor dem Stoß. Bei
linearer Kennlinie mit plastischer Entlastung folgt sie aus den Energien $F_{max}^2/(2k)$ und $F_{max}^2/(2k_e)$:

$$
e = \sqrt{k/k_e} .
$$

Ein elastischer Kontakt hat $e = 1$. Willst du eine bestimmte Stoßzahl haben, gibst du $k_e = k/e^2$ ein.

**Lösung.** Der Körper wird als weitere Gleichung mit der Masse $m_s$ und ohne Steifigkeit an das System angehängt. Der Kontakt
ist eine nichtlineare Feder mit $c = 0$, ihre ganze Kraft steckt in der Pseudokraft $r$. Gelöst wird mit dem Verfahren aus
22.7, zusammen mit allen anderen nichtlinearen Federn.

**Zeitschritt.** Ein Kontakt dauert oft nur wenige Millisekunden. Bei linearer Kennlinie und freier Knotenmasse $m_k$ ist die
Dauer

$$
t_c = \pi\,\sqrt{\frac{m_{red}}{k}} , \qquad m_{red} = \frac{m_s\,m_k}{m_s + m_k} .
$$

Steht der Körper kurz vor einem Kontakt oder berührt er den Knoten, teilt d2beam den Zeitschritt $\Delta t$ in gleiche Teile
von höchstens $t_c/30$; für $k$ gilt dabei die steilste Steigung der Kennlinie. Die größte Kontaktkraft ist damit auf etwa
0,2 % genau. Kraft, Dauer und Impuls jedes Kontakts kommen aus allen Rechenschritten. **Schnittgrößen und Lagerkräfte** gibt es
aber nur zu den gespeicherten Zeitpunkten. Brauchst du ihre Größtwerte beim Stoß, wähle $\Delta t \le t_c/10$. Ist $\Delta t$
zu groß, weist d2beam darauf hin.

**Handformeln zur Kontrolle.** Trifft der Körper mit der Geschwindigkeit $v$ ohne Gravitation auf ein starres Hindernis,
wird aus $\tfrac12 m_s v^2 = \tfrac12 k\,s_{max}^2$

$$
F_{max} = v\,\sqrt{k\,m_s} .
$$

Das ist Gl. (C.1) in DIN EN 1991-1-7 [27]. Der Ausdruck nennt diesen Wert, mit Gravitation und Polygon entsprechend aus der
Energie. Fällt der Körper aus der Höhe $h$ auf ein Tragwerk, dessen Masse klein gegen $m_s$ ist, gilt der **Stoßfaktor**

$$
u_{max} = u_{st}\left(1 + \sqrt{1 + \frac{2h}{u_{st}}}\right) , \qquad u_{st} = \frac{m_s\,g}{k_{ges}} .
$$

$k_{ges}$ ist die Steifigkeit von Kontakt und Tragwerk hintereinander, $u_{max}$ der Weg des Körpers ab der ersten Berührung.
Hat das Tragwerk eine nennenswerte Masse, wird $F_{max}$ größer, weil der Knoten durch seine Trägheit wie ein festes
Hindernis wirkt, die Verschiebung aber kleiner.

**Beispiele.** Kragarm aus 22.10 mit $k = 2250$ kN/m an der Spitze, ohne Dämpfung. Die Sollwerte kommen aus einer unabhängigen
Rechnung nach Runge-Kutta (`scripts/apptest/nachrechnung/t68_nachrechnung.py`):

| App-Test | Fall | Größe | Soll | d2beam |
|:-----|:----------------------------------------|:-------------|--------:|--------:|
| t68a | Kugel 0,1 t aus 1 m, starr, $k = 1000$ kN/m | $F_{max}$ [kN] | 45,29 | 45,18 |
| t68c | Kugel 0,1 t aus 0,5 m auf 1 t, $k = 20\,000$ kN/m | $F_{max}$ [kN] | 134,46 | 134,29 |
| | | $u_{max}$ [mm] | 12,11 | 12,10 |
| t68f | Pkw 1,5 t, 50 km/h, Polygon, starr | $F_{max}$ [kN] | 472,86 | 472,88 |
| | | $s_{max}$ [mm] | 702,9 | 702,9 |
| t68g | derselbe Pkw auf den Kragarm mit 10 t | $F_{max}$ [kN] | 386,35 | 386,44 |
| | | $u_{max}$ [mm] | 153,45 | 153,47 |

Das Polygon des Pkw geht durch (0,1 m; 150 kN), (0,6 m; 250 kN) und (0,9 m; 900 kN), $k_e = 5000$ kN/m. Der Pkw hat am Anfang
144,7 kNm kinetische Energie. Beim Stoß gegen das starre Hindernis werden davon 122,3 kNm dissipiert, er prallt mit
5,46 m/s zurück.

**Grenzen:**

- Es gibt einen Stoßkörper und einen getroffenen Knoten. Die Richtung bleibt fest, Reibung quer dazu gibt es nicht.
- Stoßkörper und Bodenbeschleunigung zusammen weist d2beam ab, weil der Körper nicht mit dem Boden verbunden ist.
- Die Werte der Vorlagen Pkw und Lkw sind **Lehrbeispiele**. Anpralllasten nach DIN EN 1991-1-7 ersetzen sie nicht. Der
  Anhang C zur Stoßdynamik ist in Deutschland nicht verbindlich und in der Regel nur für eine Vorbemessung geeignet.
- Örtliche Schäden am Tragwerk und höhere Festigkeiten bei schneller Belastung sind nicht erfasst.

## Energien und Energiebilanz

**Zuerst am Einmassenschwinger.** Masse $m$, Dämpfung $d$ und Feder $k$ stehen auf einem Boden, der sich mit $a_g(t)$ beschleunigt;
$u$ ist der Weg relativ zum Boden. Das dynamische Gleichgewicht lautet

$$
m\,\ddot u + d\,\dot u + k\,u = -m\,a_g .
$$

Multiplizierst du mit dem Wegzuwachs $du = \dot u\,dt$ und integrierst, wird aus jeder Kraft eine Arbeit. Mit
$\ddot u\,du = \dot u\,d\dot u$ folgt für den Start aus der Ruhe

$$
\underbrace{\tfrac12\,m\,\dot u^2}_{E_{kin}} + \underbrace{\int_0^t d\,\dot u^2\,d\tau}_{E_D}
+ \underbrace{\tfrac12\,k\,u^2}_{E_{el}} = \underbrace{-\int_0^t m\,a_g\,\dot u\,d\tau}_{W} .
$$

Ist die Feder nichtlinear, tritt $\int_0^t f(u)\,\dot u\,d\tau$ an die Stelle von $\tfrac12\,k\,u^2$ und muss numerisch bestimmt
werden. Genauso geht es mit vielen Freiheitsgraden.

**Vom Gleichgewicht zur Leistung.** Ausgangspunkt ist die Bewegungsgleichung, also das Gleichgewicht der Kräfte zu jedem
Zeitpunkt:

$$
\mathbf{M}\,\ddot{\mathbf{u}} + \mathbf{C}\,\dot{\mathbf{u}} + \mathbf{K}\,\mathbf{u} = \mathbf{F}(t) .
$$

Kraft mal Geschwindigkeit ist Leistung. Multiplizierst du die Gleichung von links mit $\dot{\mathbf{u}}^T$, wird aus dem
Gleichgewicht der Kräfte eine einzige skalare Gleichung, die Bilanz der Leistungen in kNm/s = kW:

$$
\dot{\mathbf{u}}^T\mathbf{M}\,\ddot{\mathbf{u}} + \dot{\mathbf{u}}^T\mathbf{C}\,\dot{\mathbf{u}}
+ \dot{\mathbf{u}}^T\mathbf{K}\,\mathbf{u} = \dot{\mathbf{u}}^T\mathbf{F}(t) .
$$

**Von der Leistung zur Energie.** $\mathbf{M}$ und $\mathbf{K}$ sind symmetrisch und konstant. Nach der Produktregel ist dann

$$
\frac{d}{dt}\left(\tfrac12\,\dot{\mathbf{u}}^T\mathbf{M}\,\dot{\mathbf{u}}\right)
= \tfrac12\,\ddot{\mathbf{u}}^T\mathbf{M}\,\dot{\mathbf{u}} + \tfrac12\,\dot{\mathbf{u}}^T\mathbf{M}\,\ddot{\mathbf{u}}
= \dot{\mathbf{u}}^T\mathbf{M}\,\ddot{\mathbf{u}} , \qquad
\frac{d}{dt}\left(\tfrac12\,\mathbf{u}^T\mathbf{K}\,\mathbf{u}\right) = \dot{\mathbf{u}}^T\mathbf{K}\,\mathbf{u} .
$$

Das erste und das dritte Glied sind also Ableitungen und lassen sich sofort integrieren. Von $0$ bis $t$ folgt

$$
\underbrace{\tfrac12\,\dot{\mathbf{u}}^T\mathbf{M}\,\dot{\mathbf{u}}}_{E_{kin}(t)}
+ \underbrace{\tfrac12\,\mathbf{u}^T\mathbf{K}\,\mathbf{u}}_{E_{el}(t)}
+ \underbrace{\int_0^t \dot{\mathbf{u}}^T\mathbf{C}\,\dot{\mathbf{u}}\,d\tau}_{E_D(t)}
= \underbrace{E_{kin}(0) + E_{el}(0)}_{E_0}
+ \underbrace{\int_0^t \mathbf{F}^T\dot{\mathbf{u}}\,d\tau}_{W(t)} .
$$

- $E_{kin}$ und $E_{el}$ hängen nur vom augenblicklichen Zustand ab. Sie wandeln sich ineinander um und können wieder kleiner
  werden.
- $E_D$ und $W$ hängen vom ganzen Verlauf ab, deshalb bleibt das Integral stehen. Bei der Rayleigh-Dämpfung mit
  $a_0, a_1 \ge 0$ und bei modaler Dämpfung ist $\dot{\mathbf{u}}^T\mathbf{C}\,\dot{\mathbf{u}} \ge 0$: $E_D$ wächst oder bleibt gleich, diese Energie
  ist für die Schwingung verloren.
- $W$ kann auch abnehmen, nämlich dann, wenn die Last der Bewegung entgegenwirkt und dem Tragwerk Energie entzieht.

Die Bilanz ist keine zusätzliche Bedingung: Sie folgt allein aus dem Gleichgewicht. Deshalb taugt sie als Kontrolle der
Rechnung.

**Ausgangszustand.** $\mathbf{u}$ ist die Bewegung gegenüber dem Ausgangszustand $\mathbf{u}_s$ mit $\mathbf{K}\,\mathbf{u}_s = \mathbf{F}_s$. Die gesamte elastische
Energie wäre

$$
\tfrac12\,(\mathbf{u}_s + \mathbf{u})^T\mathbf{K}\,(\mathbf{u}_s + \mathbf{u})
= \tfrac12\,\mathbf{u}_s^T\mathbf{K}\,\mathbf{u}_s + \mathbf{F}_s^T\,\mathbf{u} + \tfrac12\,\mathbf{u}^T\mathbf{K}\,\mathbf{u} .
$$

Der erste Anteil ist konstant, und der zweite ist genau die Arbeit der stehenden Lasten $\mathbf{F}_s$. Beide heben sich in der
Bilanz heraus. d2beam gibt deshalb nur $\tfrac12\,\mathbf{u}^T\mathbf{K}\,\mathbf{u}$ aus, und $W$ enthält nur die Arbeit der veränderlichen Lasten.

**Bodenbeschleunigung.** Hier ist $\mathbf{u}$ die Bewegung relativ zum Boden, und die Last ist $\mathbf{F} = -\mathbf{M}\,\mathbf{r}\,a_g(t)$
(Abschnitt 16.1). Damit sind

$$
E_{kin} = \tfrac12\,\dot{\mathbf{u}}^T\mathbf{M}\,\dot{\mathbf{u}} , \qquad
W = -\int_0^t \dot{\mathbf{u}}^T\,\mathbf{M}\,\mathbf{r}\,a_g\,d\tau
$$

**relative** Größen. Ein Beobachter, der nicht mitbewegt wird, sieht die Geschwindigkeit $\dot{\mathbf{u}} + \mathbf{r}\,v_g$ mit der
Bodengeschwindigkeit $v_g$ und misst die **absolute** kinetische Energie

$$
E_{kin,abs} = E_{kin} + v_g\,\dot{\mathbf{u}}^T\mathbf{M}\,\mathbf{r} + \tfrac12\,v_g^2\,\mathbf{r}^T\mathbf{M}\,\mathbf{r} .
$$

$\mathbf{M}\,\mathbf{r}$ ist wie in Abschnitt 16.1 mit der vollen Massenmatrix gebildet, $\mathbf{r}^T\mathbf{M}\,\mathbf{r}$ ist die gesamte bewegte Masse.

Um denselben Unterschied weichen auch die eingetragenen Energien voneinander ab [31]. Beim Einmassenschwinger leistet der Boden mit
der Fußpunktkraft $m\,(\ddot u + a_g)$ die Arbeit

$$
W_{abs} = \int_0^t m\,(\ddot u + a_g)\,v_g\,d\tau , \qquad
W_{abs} - W = m\,\dot u\,v_g + \tfrac12\,m\,v_g^2 .
$$

Für $W_{abs}$ brauchst du die Bodengeschwindigkeit, also das Integral der Aufzeichnung, das empfindlich auf kleine Fehler der
Nulllinie ist. Für $W$ genügt $a_g$. $E_{el}$ und $E_D$ sind in beiden
Fällen gleich. Steht der Boden am Ende still, stimmen beide Bilanzen wieder überein. d2beam gibt die relativen Werte aus.

**Im Zeitschritt.** Die Integrale bildet d2beam mit der Trapezregel: mittlere Kraft mal Wegzuwachs
$\Delta\mathbf{u} = \mathbf{u}_{n+1} - \mathbf{u}_n$,

$$
\Delta W = \tfrac12\,(\mathbf{F}_n + \mathbf{F}_{n+1})^T\Delta\mathbf{u} , \qquad
\Delta E_D = \tfrac12\,(\mathbf{C}\,\dot{\mathbf{u}}_n + \mathbf{C}\,\dot{\mathbf{u}}_{n+1})^T\Delta\mathbf{u} .
$$

Bei Newmark mit $\beta = \tfrac14$, $\gamma = \tfrac12$ gilt im Schritt
$\Delta\mathbf{u} = \tfrac{\Delta t}{2}(\dot{\mathbf{u}}_n + \dot{\mathbf{u}}_{n+1})$ und
$\Delta\dot{\mathbf{u}} = \tfrac{\Delta t}{2}(\ddot{\mathbf{u}}_n + \ddot{\mathbf{u}}_{n+1})$. Die Arbeit der mittleren Trägheitskraft ist dann

$$
\Delta\mathbf{u}^T\,\mathbf{M}\,\tfrac12(\ddot{\mathbf{u}}_n + \ddot{\mathbf{u}}_{n+1})
= \tfrac12\,(\dot{\mathbf{u}}_n + \dot{\mathbf{u}}_{n+1})^T\mathbf{M}\,(\dot{\mathbf{u}}_{n+1} - \dot{\mathbf{u}}_n)
= \Delta E_{kin} ,
$$

und ebenso ist $\Delta\mathbf{u}^T\,\mathbf{K}\,\tfrac12(\mathbf{u}_n + \mathbf{u}_{n+1}) = \Delta E_{el}$. Bildest du das Mittel aus dem Gleichgewicht zu
$t_n$ und zu $t_{n+1}$ und multiplizierst es mit $\Delta\mathbf{u}^T$, steht da

$$
\Delta E_{kin} + \Delta E_{el} + \Delta E_D = \Delta W .
$$

Die Bilanz geht also **für jeden Zeitschritt** bis auf Rundungsfehler auf. Bei HHT-α ist die Differenz im Wesentlichen die
numerische Dämpfung. Bei den zentralen Differenzen steht die passende Form der kinetischen Energie in Abschnitt 22.11.

**Nichtlineare Federn.** Der Weg $s$ einer Feder besteht aus einem elastischen und einem bleibenden Teil,
$ds = dF/c + ds_{pl}$. Die Arbeit der Federkraft wird damit

$$
\int F\,ds = \underbrace{\int \frac{F}{c}\,dF}_{\text{elastisch}} + \underbrace{\int F\,ds_{pl}}_{E_{hyst}}
\qquad\Rightarrow\qquad
E_{hyst} = \int F\,ds - \frac{F^2 - F_a^2}{2\,c} ,
$$

mit der Kraft $F_a$ zu Beginn, wie in Abschnitt 16.5. Startet die Feder aus einem Ausgangszustand mit der Kraft $F_0$, zählt in der
Bilanz nur der Zuwachs $F - F_0$:

$$
\int (F - F_0)\,ds = \Delta\,\frac{(F - F_0)^2}{2\,c} + E_{hyst} - F_0\,\Delta s_{pl} .
$$

Das erste Glied gehört zu $E_{el}$, das zweite steht als eigene Spalte in der Tabelle. Das dritte bringt d2beam auf die
rechte Seite: $F_0\,\Delta s_{pl}$ ist die Arbeit, die die stehenden Lasten an der bleibenden Verformung leisten, und zählt zu $W$.
Mit nichtlinearen Federn lautet die Bilanz

$$
E_{kin} + E_{el} + E_D + E_{hyst} = E_0 + W .
$$

**Weitere Anteile:**

- **Normalkraft (P-Δ).** Rechnest du mit $\mathbf{K} - \mathbf{K}_G$, ist
  $E_{el} = \tfrac12\,\mathbf{u}^T(\mathbf{K} - \mathbf{K}_G)\,\mathbf{u}$. Darin steckt neben der Formänderung auch die Arbeit der Druckkräfte beim Absenken;
  $E_{el}$ ist deshalb kleiner als die reine Formänderungsenergie. Ändert sich $N$ mit der Zeit, zählt die Arbeit von
  $-\mathbf{p}$ zu $W$ (Abschnitt 22.12).
- **Stoßkörper.** $E_0$ enthält auch seine kinetische Energie am Anfang und $W$ die Arbeit der Gravitation. Die Energie des
  Kontakts berechnet d2beam aus der Kennlinie und nicht mit der Trapezregel. Die Bilanz geht deshalb nicht von selbst auf: Die
  Differenz zeigt hier, ob der Kontakt fein genug aufgelöst ist.
- **Aufsetzende Lager.** Beim plastischen Stoß nach Abschnitt 22.12 springt die Geschwindigkeit. Verloren geht dabei

  $$
  \Delta E = \tfrac12\,\mathbf{v}_L^T\,\big(\mathbf{B}^T\mathbf{M}^{-1}\mathbf{B}\big)^{-1}\,\mathbf{v}_L ,
  \qquad \mathbf{v}_L = \mathbf{B}^T\,\dot{\mathbf{u}}^{-} ,
  $$

  mit den Geschwindigkeiten $\mathbf{v}_L$ der aufsetzenden Lagerknoten. Dieser Anteil zählt zu $E_{hyst}$.

**Beispiel.** Kragarm aus Abschnitt 22.10 mit $k = 2250$ kN/m, $m = 10$ t und $\omega = 15$ 1/s.

*Ausschwingen aus 10 mm:* $E_0 = \tfrac12\cdot 2250\cdot 0{,}01^2 = 0{,}1125$ kNm. Ohne Dämpfung ist beim Nulldurchgang alles in
Bewegung umgewandelt: $\tfrac12\,m\,v^2 = E_0$ gibt $v = 0{,}15$ m/s $= \omega\cdot 0{,}01$ m. Mit $\xi = 5$ % nimmt die Amplitude
je Periode auf das $e^{-2\pi\xi/\sqrt{1-\xi^2}} = 0{,}73$-Fache ab, die Energie auf das $0{,}73^2 = 0{,}53$-Fache. 47 % der Energie
gehen also in jeder Periode in die Dämpfung.

![Bild 22.1: Gestapelte Energien beim Ausschwingen mit $\xi = 5$ %](bilder/energien){width=95%}

Bild 22.1 zeigt die drei Anteile übereinander. Weil keine Last wirkt, ist $W = 0$ und die Summe immer $E_0$. In den Umkehrpunkten
($0$, $\tfrac12 T$, $T$, …) ist $E_{kin} = 0$, beim Nulldurchgang ist $E_{el} = 0$. Die rote Linie ist die Energie, die noch in der Schwingung
steckt. Sie fällt in Stufen: steil, wenn die Geschwindigkeit groß ist, und fast waagerecht in den Umkehrpunkten, weil die
Dämpfungsleistung mit $\dot u^2$ geht.

*Sprunglast 10 kN ohne Dämpfung:* Die statische Verschiebung ist $u_{st} = F/k = 4{,}44$ mm.

| Zeitpunkt | $u$ [mm] | $W = F\,u$ [kNm] | $E_{el}$ [kNm] | $E_{kin}$ [kNm] |
|:---------------------------|:-----:|:------:|:------:|:------:|
| $u = u_{st}$ | 4,44 | 0,0444 | 0,0222 | 0,0222 |
| Umkehrpunkt | 8,89 | 0,0889 | 0,0889 | 0 |

Bei $u_{st}$ ist erst die halbe Arbeit in der Feder gespeichert, die andere Hälfte steckt in der Bewegung. Deshalb schwingt der
Kragarm weiter bis zur doppelten statischen Verschiebung. Das ist der Schwingbeiwert 2 der plötzlich aufgebrachten Last.

**Ausgabe.** Der Ausdruck zeigt für alle Anteile den Größtwert und den Stand am Ende (mit „ausführliche Tabellen“ den ganzen
Verlauf) und die größte Differenz bezogen auf die größte Energie. Ab 1 % gibt d2beam einen Hinweis, ab 5 % eine Warnung aus.

**Beim modalen Zeitverlauf** (Kapitel 16) gibt d2beam dieselben Energien aus. Die Eigenformen sind zu $\mathbf{M}$ und $\mathbf{K}$
orthogonal, darum darfst du die Anteile der Eigenformen einfach addieren:

$$
E_{kin} = \sum_j \tfrac12\,m_j\,\dot q_j^2 , \qquad
E_{el} = \sum_j \tfrac12\,m_j\,\omega_j^2\,q_j^2 ,
$$

$$
E_D = \sum_j \int_0^t 2\,\xi_j\,\omega_j\,m_j\,\dot q_j^2\,d\tau , \qquad
W = \sum_j \int_0^t g_j\,\dot q_j\,d\tau
$$

mit den modalen Massen $m_j = \boldsymbol{\phi}_j^T\mathbf{M}\,\boldsymbol{\phi}_j$ und den modalen Lasten $g_j(t)$, also $\boldsymbol{\phi}_j^T\mathbf{P}\,f(t)$ bzw.
$-\boldsymbol{\phi}_j^T\mathbf{M}\,\mathbf{r}\,a_g(t)$. $g_j$ ist im Zeitschritt linear und $q_j$ dazu exakt (Abschnitt 16.3). Deshalb lässt sich auch die Arbeit
exakt angeben. Partielle Integration im Schritt von $A$ nach $B$ mit der Länge $h$ ergibt

$$
\Delta W_j = g_B\,q_B - g_A\,q_A - \frac{g_B - g_A}{h}\int_A^B q_j\,d\tau ,
$$

und das Integral von $q_j$ folgt aus der integrierten Bewegungsgleichung:

$$
\omega_j^2 \int_A^B q_j\,d\tau = \frac{h}{2}\,\frac{g_A + g_B}{m_j} - \Delta\dot q_j - 2\,\xi_j\,\omega_j\,\Delta q_j .
$$

Die Dämpfungsarbeit ist der Rest, $\Delta E_{D,j} = \Delta W_j - \Delta E_{kin,j} - \Delta E_{el,j}$. Die Bilanz geht dadurch immer auf, und d2beam
gibt hier **keine Differenz** aus: Sie wäre keine Kontrolle. Die Energien gelten für die gerechneten Eigenformen. Ob das genug sind,
siehst du an den effektiven Massen oder daran, dass sich die Energien mit mehr Eigenformen kaum noch ändern. Bei einer
Kraftanregung mit statischer Korrektur (Abschnitt 16.4) kommt deren Energie $\tfrac12\,f^2\,\mathbf{P}^T\mathbf{u}_{rest}$ zu $E_{el}$ dazu, ihr Zuwachs seit
$t = 0$ zu $W$. $E_0$ enthält den Anfangswert.

Bei **FNA** (Abschnitt 16.5) wirken die Federn als Pseudokräfte, die im Zeitschritt linear angesetzt sind. $E_{hyst}$ rechnet d2beam
dagegen mit der Trapezregel aus der Kennlinie. Beide stimmen nur überein, wenn der Zeitschritt das Fließen gut trifft. Hier ist die Differenz also
eine echte Kontrolle, und die Grenzen 1 % und 5 % gelten wie oben.

Beispiel (App-Tests t28d und t66d): Kragstütze mit zwei Massen unter einer Bodenbeschleunigung. Am Ende sind $E_0 + W = 77{,}334$ kNm
beim modalen Zeitverlauf und $77{,}332$ kNm bei der Zeitintegration, davon in der Dämpfung $53{,}327$ und $53{,}325$ kNm.

**Vorsicht:** Eine aufgehende Bilanz zeigt bei der Zeitintegration, dass richtig integriert wurde. Den Periodenfehler durch einen zu großen
Zeitschritt zeigt sie nicht. Mit nichtlinearen Federn und Newmark ($\beta = \tfrac14$, $\gamma = \tfrac12$) geht sie sogar bei
jedem Zeitschritt auf, auch wenn das Fließen nur grob getroffen wird. Prüfe hier immer mit halbem $\Delta t$.

## Beispiel

Kragarm ohne Eigenmasse, $EI = 48\,000$ kNm², $L = 4$ m, mit 10 t an der Spitze: $k = 3\,EI/L^3 = 2250$ kN/m,
$\omega = \sqrt{k/m} = 15$ 1/s, $T = 0{,}419$ s, ohne Dämpfung. Zeitschritt $\Delta t = 0{,}01$ s $\approx T/42$. Ergebnis für die
Verschiebung der Spitze nach 1 s, also nach 2,4 Schwingungen, in mm (App-Tests t66a bis t66c):

| Fall | exakt | Newmark $\beta = \tfrac14$ | HHT-α, $\alpha = -0{,}1$ |
|:-------------------------------------|:--------:|:--------:|:--------:|
| Ausschwingen aus 10 mm | −7,597 | −7,412 | −7,360 |
| Sprunglast 10 kN | 7,821 | 7,739 | – |

Der Unterschied von 2 % kommt allein aus der Phasenverschiebung: Die Amplitude bleibt bei Newmark genau 10 mm. Mit
$\Delta t = 0{,}001$ s wäre er hundertmal kleiner. Bei HHT-α fehlen nach 1 s nur 0,18 % der Energie.

## Explizit: zentrale Differenzen

Newmark und HHT-α sind **implizit**: Die neue Verschiebung steht auf beiden Seiten der Gleichung, in jedem Schritt ist ein
Gleichungssystem zu lösen. Die zentralen Differenzen sind **explizit**. Sie schreiben das Gleichgewicht am **Anfang** des
Schritts an, dort ist alles bekannt:

$$
\mathbf{M}_L\,\ddot{\mathbf{u}}_n = \mathbf{F}_n - \mathbf{K}\,\mathbf{u}_n - \mathbf{B}\,\mathbf{r}_n - \mathbf{C}\,\dot{\mathbf{u}}_{n-1/2} ,
$$

$$
\dot{\mathbf{u}}_{n+1/2} = \dot{\mathbf{u}}_{n-1/2} + \Delta t\,\ddot{\mathbf{u}}_n , \qquad
\mathbf{u}_{n+1} = \mathbf{u}_n + \Delta t\,\dot{\mathbf{u}}_{n+1/2} .
$$

Die Geschwindigkeit wird in der Mitte der Schritte bestimmt, daher der Name. Der Start ist
$\dot{\mathbf{u}}_{1/2} = \dot{\mathbf{u}}_0 + \tfrac12\,\Delta t\,\ddot{\mathbf{u}}_0$. Nichtlineare Federn und der Kontakt des Stoßkörpers brauchen
keine Iteration, denn ihre Verformung $\mathbf{s}_{n+1}$ folgt direkt aus $\mathbf{u}_{n+1}$. Nur die Abhängigkeit $M_y(N)$ bei
M-N-Interaktion wird noch iteriert.

**Konzentrierte Massen.** Das Verfahren lohnt sich nur, wenn die Massenmatrix diagonal ist. d2beam nimmt deshalb nach Hinton, Rock
und Zienkiewicz [28] von jeder Elementmassenmatrix nur die Diagonale und vergrößert sie je Richtung so, dass die Gesamtmasse
stimmt. Für den schubstarren Stab ergibt das an jedem Ende

$$
m_u = m_w = \tfrac12\,\mu L , \qquad m_\varphi = \tfrac{1}{78}\,\mu L^3 .
$$

Starre Stabenden koppeln die Freiheitsgrade eines Knotens, $\mathbf{M}_L$ ist dann nur fast diagonal. d2beam zerlegt die Matrix
deshalb einmal am Anfang. Auch die Lasten aus der Bodenbeschleunigung greifen jetzt an den Knoten an. Teile ein Feld daher in
mindestens acht Elemente. Die erste Eigenfrequenz eines Einfeldträgers mit acht Elementen ist mit konzentrierten Massen nur um
0,2 % kleiner als mit konsistenten.

Auch die Trägheitskräfte in den Stabendgrößen (Abschnitt 13.9) rechnet d2beam hier mit den konzentrierten Massen, damit das Gleichgewicht an den
Knoten stimmt. An einer Einspannung liefern sie kein Moment aus der Stabmasse, das Einspannmoment ist deshalb bei grober Teilung ungenau. Im App-Test `t69i` weicht es
mit 4 Elementen je Stab um 3,5 % von HHT-α mit konsistenten Massen ab, mit 8 Elementen um 0,9 % und mit 16 um 0,2 %.

**Freiheitsgrade ohne Masse** sind nicht erlaubt, weil sich ihre Beschleunigung nicht berechnen lässt. d2beam nennt Knoten und
Richtung und rechnet nicht. Oft ist es die Verdrehung an einem Knoten ohne Stabmasse oder in einem Federgelenk. Gib dort eine
Drehmasse ein oder im Tab Dynamik einen Mindestwert auf der Diagonalen der Massenmatrix.

**Kritischer Zeitschritt.** Die Lösung bleibt nur beschränkt, solange der Zeitschritt klein genug ist:

$$
\Delta t_{cr} = \frac{2}{\omega_{max}} , \qquad \text{mit Dämpfung:} \quad
\Delta t_{cr} = \frac{2}{\omega_{max}}\left(\sqrt{1 + \xi^2} - \xi\right) .
$$

$\xi$ ist der Dämpfungsgrad der höchsten Eigenform. Für beliebige Matrizen $\mathbf{C}$ prüft d2beam genauer: $\Delta t_{cr}$ ist der
größte Zeitschritt, für den $4\,\mathbf{M}_L - \Delta t^2\,\mathbf{K} - 2\,\Delta t\,\mathbf{C}$ positiv definit ist. Jede nichtlineare
Feder und der Kontakt gehen dabei mit ihrer steilsten Steigung ein, die Grenze gilt also in jedem Zustand. Ist dein $\Delta t$ größer
als $\Delta t_{cr}$, rechnet d2beam nicht. Mit **„Δt automatisch“** nimmt es $0{,}9\,\Delta t_{cr}$, für die Genauigkeit aber höchstens
$T_1/20$.

Für ein einzelnes, schubstarres Element kannst du die Größe abschätzen:

$$
\Delta t_{Dehnung} = L\,\sqrt{\frac{\mu}{EA}} , \qquad
\Delta t_{Biegung} \approx \frac{2\,L^2}{22{,}7}\,\sqrt{\frac{\mu}{EI}} .
$$

| IPE 300, Elementlänge | Dehnung | Biegung |
|:----------------------|:--------------:|:--------------:|
| 1,00 m | 0,19 ms | 0,14 ms |
| 0,50 m | 0,097 ms | 0,034 ms |
| 0,25 m | 0,048 ms | 0,0085 ms |

Halbe Elementlänge bedeutet bei Biegung also viermal so viele Zeitschritte. Ebenso wirken steife Federn, sehr leichte Teile und kleine
Drehmassen. Braucht die Rechnung mehr als 1 000 000 Zeitschritte, meldet d2beam das und nennt die Stelle.

**Dämpfung.** Der Anteil $\beta\,\mathbf{K}$ der Rayleigh-Dämpfung dämpft hohe Frequenzen besonders stark und verkleinert dadurch
$\Delta t_{cr}$. Beim Einfeldträger unten genügt $\beta = 0{,}001$ s, und aus 0,143 ms werden 0,010 ms. Nimm hier deshalb möglichst nur
$\alpha\,\mathbf{M}$.

**Energiebilanz.** Für die Kontrolle nimmt d2beam die kinetische Energie aus den beiden Geschwindigkeiten vor und nach dem
Zeitpunkt, $\tfrac12\,\dot{\mathbf{u}}_{n-1/2}^T\,\mathbf{M}_L\,\dot{\mathbf{u}}_{n+1/2}$. Damit geht die Bilanz bei linearen Systemen genau auf. Die Tabelle
zeigt weiter $E_{kin}$ zum Zeitpunkt selbst.

**Welches Verfahren?** Für Ausschwingen und Erdbeben sind HHT-α und Newmark fast immer die bessere Wahl, weil der Zeitschritt sich nach der
Genauigkeit richtet und nicht nach dem steifsten Element. Die zentralen Differenzen passen zu sehr kurzen Vorgängen wie einem Stoß. Und sie sind
eine unabhängige Kontrolle: Ein anderes Verfahren muss dasselbe Ergebnis liefern.

**Beispiele** (Sollwerte aus `scripts/apptest/nachrechnung/t69_nachrechnung.py`):

| App-Test | Fall | Größe | Soll | d2beam |
|:-----|:----------------------------------------|:-------------|--------:|--------:|
| t69a | $\omega = 15$ 1/s, aus 10 mm, $\Delta t = 0{,}01$ s | $w(1\,\text{s})$ [mm] | −7,688 | −7,688 |
| t69b | Einfeldträger IPE 300, 8 m, 8 Elemente | $\Delta t_{cr}$ [ms] | 0,1434 | 0,1433 |
| | | $w(0{,}2\,\text{s})$ [mm] | 5,455 | 5,455 |
| t69d | Kugel auf 1 t (wie t68c) | $F_{max}$ [kN] | 134,46 | 134,46 |
| t69d2 | Pkw auf den Kragarm (wie t68g) | $F_{max}$ [kN] | 386,35 | 386,35 |
| t69h | Fließgelenk mit Halbsinus (wie t67a) | $E_{hyst}$ [kNm] | 0,5594 | 0,5594 |

d2beam zeigt $\Delta t_{cr}$ abgerundet an, damit der angezeigte Wert noch zulässig ist. Exakt wäre bei t69a $w = -7{,}597$ mm. Die zentralen Differenzen **verkürzen** die Periode, hier um 0,09 %; Newmark mit $\beta = \tfrac14$ verlängert sie.

## P-Δ mit $N(t)$ und abhebende Lager

**Normalkraft während der Schwingung.** Mit der Auswahl „Normalkraft (K − K_G)“ im Tab Dynamik rechnet auch die Zeitintegration
mit $\mathbf{K} - \mathbf{K}_G$ (Abschnitt 13.8). Beim modalen Verfahren bleibt die Normalkraft dabei konstant, weil die
Eigenformen sonst nicht mehr gelten. Die Zeitintegration kann sie **mitführen**. Das ist wichtig, wenn sich $N$ stark ändert: beim
Kippen eines Rahmens, bei senkrechter Bodenbeschleunigung oder bei Lasten, die mit der Zeit wachsen.

In $\mathbf{K}$ steckt weiter die Normalkraft $N_{ref}$ des Ausgangszustands, ohne Ausgangszustand die des gewählten Zustands. Ändert
sich die Normalkraft eines Stabes, kommt eine Zusatzkraft auf die Seite der inneren Kräfte:

$$
\mathbf{p}(t) = \sum_e \big( N_e(t) - N_{ref,e} \big)\,\mathbf{G}_e\,(\mathbf{u}_s + \mathbf{u}) , \qquad
\mathbf{G}_e = \mathbf{T}_U^T\,\mathbf{k}_\sigma\,\mathbf{T}_U .
$$

$\mathbf{u}_s$ sind die Verschiebungen des Ausgangszustands. Es zählt wie immer **nur Druck**, für $N_e(t) > 0$ setzt d2beam
$N_e = 0$. $\mathbf{p}$ hängt selbst von $\mathbf{u}$ ab, deshalb iteriert d2beam in jedem Zeitschritt. $\mathbf{K}^*$ bleibt
dabei gleich und muss nur einmal zerlegt werden. Konvergiert ein Schritt nicht, wird er geteilt. Schnittgrößen und Lagerkräfte
enthalten den Anteil aus $\mathbf{p}$, und in der Energiebilanz zählt seine Arbeit zu $W$. Mit der Einstellung „konstant“ entfällt
$\mathbf{p}$. Dann kannst du direkt mit dem modalen Verfahren vergleichen.

**Lager, die abheben.** Starre Lager mit Ausfall (Abschnitt 15.2) können bei HHT-α und Newmark abheben und wieder aufsetzen, wenn
„Materialeigenschaften nichtlinear“ gewählt ist. Wie in der Statik ersetzt d2beam das Lager durch eine sehr steife Feder, die nur
Druck überträgt. Zwei Dinge musst du beachten:

- **Ausgangszustand:** Wähle eine Kombination mit den ständigen Lasten. Ohne sie trägt das Lager am Anfang nichts und hebt schon beim
  kleinsten Zug ab. d2beam weist darauf hin.
- **Zeitschritt:** Abheben und Aufsetzen fallen auf das Ende eines Zeitschritts. Nach mehreren Kontakten reagiert der Verlauf
  empfindlich auf kleine Unterschiede. Prüfe das Ergebnis mit halbem $\Delta t$.

**Aufsetzen als Stoß.** Hat der Lagerknoten eine Masse, trifft er mit einer Geschwindigkeit auf das starre Lager. Die steife Feder
würde ihn zurückschleudern, und weil kein sinnvoller Zeitschritt diesen Kontakt auflöst, gewänne das System dabei Energie. d2beam
rechnet das Aufsetzen deshalb als **plastischen Stoß**: Die Geschwindigkeit des Lagerknotens springt auf null, die übrigen
Freiheitsgrade folgen über die Massenmatrix,

$$
\dot{\mathbf{u}}^{+} = \dot{\mathbf{u}}^{-}
- \mathbf{M}^{-1}\mathbf{B}\,\big(\mathbf{B}^T\mathbf{M}^{-1}\mathbf{B}\big)^{-1}\mathbf{B}^T\,\dot{\mathbf{u}}^{-} .
$$

$\mathbf{B}$ wählt die Freiheitsgrade der geschlossenen Lager aus. Die verlorene Bewegungsenergie steht in der Tabelle der Federn
unter $E_{hyst}$. Die sehr kurze Kraftspitze des Stoßes ist in den Lagerkräften nicht enthalten. Willst du sie kennen, nimm statt des
starren Lagers eine Knotenfeder mit einer realistischen Steifigkeit und einen Zeitschritt, der den Kontakt auflöst.

**Grenzen:** Die Rechnung gilt für kleine Verformungen. Verschiebt sich ein Knoten um mehr als 1/10 der Systemgröße, warnt d2beam, meist
kippt das Tragwerk dann um. Bei den zentralen Differenzen gibt es P-Δ mit $N(t)$, starre Lager bleiben dort aber starr.

**Beispiele** (Sollwerte aus `scripts/apptest/nachrechnung/t70_nachrechnung.py`). Die Kragstütze ist die aus 22.10 mit senkrechter Last
$P$ am Kopf, sie schwingt aus 10 mm aus. Der Zweigelenkrahmen ist 4 m hoch und 4 m breit, trägt 10 t und 100 kN je Kopfknoten und
bekommt einen Halbsinus mit 5 m/s² und $t_d = 0{,}2$ s:

| App-Test | Fall | Größe | Soll | d2beam |
|:-----|:----------------------------------------|:-------------|--------:|--------:|
| t70a | $P = 1000$ kN konstant | $u(0{,}5\,\text{s})$ [mm] | 7,053 | 7,054 |
| t70b | $P = 200$ kN, Boden senkrecht 40 m/s² mit $2\,\omega$, $N(t)$ | min $u$ [mm] | −12,972 | −12,972 |
| t70b3 | dasselbe mit konstantem $N$ | $u(2\,\text{s})$ [mm] | −1,794 | −1,794 |
| t70c | Fließgelenk am Fuß, $P = 200$ kN, Halbsinus 3 m/s² | min $u$ [mm] | −77,673 | −77,667 |
| t70d | Rahmen hebt ab, ohne P-Δ | max. Abheben [mm] | 14,784 | 14,784 |
| t70d2 | Rahmen hebt ab, P-Δ mit $N(t)$ | max. Abheben [mm] | 15,868 | 15,868 |
| t70d3 | Rahmen mit Stabmasse und Fundamenten | $E_{hyst}$ [kNm] | 0,302 | 0,302 |

Bei t70b schwankt die Normalkraft mit der doppelten Eigenfrequenz. Dadurch schaukelt sich die Schwingung auf, von 10 auf fast
13 mm. Mit konstantem $N$ bleibt die Amplitude bei 10 mm.

# Einflusslinien {#einflusslinien}

## Wozu Einflusslinien?

Eine Zustandslinie, zum Beispiel die Momentenlinie, zeigt **eine Größe an allen Stellen für eine feste Last**. Bei einer Einflusslinie ist es
umgekehrt: Sie zeigt **eine Größe an einer festen Stelle für alle Stellungen der Last**. Die Ordinate $\eta(s)$ ist der Wert der gesuchten Größe,
wenn die Last 1 an der Stelle $s$ steht. Du brauchst sie, wenn eine Last wandert, etwa bei Brücken und Kranbahnen, und wenn du wissen willst,
welche Felder du belasten musst, damit eine Größe möglichst groß wird.

Kennst du die Einflusslinie, folgt die Größe $S$ für beliebige Lasten in Lastrichtung aus

$$
S = \sum_i F_i\cdot\eta_i + \int q(s)\cdot\eta(s)\,ds .
$$

Dahinter steckt die Überlagerung. Einflusslinien gibt es darum nur nach **Theorie I. Ordnung mit linear-elastischem Material**.

## Die Biegelinie ist die Einflusslinie

Man könnte die Last 1 Stelle für Stelle über das System schieben und jedes Mal neu rechnen. Mit dem **Satz von Betti** genügt eine einzige
Rechnung. Betrachte zwei Zustände am selben System:

- Zustand 1: Die Last 1 steht an der Stelle $s$. An der Stelle $r$ entsteht die gesuchte Schnittgröße $S_r$.
- Zustand 2: Es gibt keine Last, nur an der Stelle $r$ einen Sprung der Größe 1, der zu $S_r$ gehört (Unstetigkeit, Abschnitt 7.9).

Die Kräfte des einen Zustands leisten an den Wegen des anderen dieselbe Arbeit wie umgekehrt. Im Zustand 2 gibt es keine äußere Kraft, also ist

$$
1\cdot\eta(s) - S_r\cdot 1 = 0 \qquad\Rightarrow\qquad S_r = \eta(s) .
$$

Die Verschiebung $\eta(s)$ des Zustands 2 in Richtung der Last ist die gesuchte Ordinate. Das gilt auch mit Schubverformung, Dehnung der Stäbe,
Bettung und linearen Federn.

| Gesuchte Größe | Ansatz | Einheit von $\eta$ |
|:------------------------------|:------------------------------------------------|:---------:|
| Normalkraft $N$ | $\Delta u = 1$ an der Stelle $x$ | – |
| Querkraft $V$ | $\Delta w = 1$ an der Stelle $x$ | – |
| Moment $M$ | $\Delta\varphi = 1$ an der Stelle $x$ | m |
| Auflagerkraft $A_x$, $A_z$ | Lagerverschiebung 1 gegen die positive Kraftrichtung | – |
| Einspannmoment $M_y$ | Lagerverdrehung 1 gegen die positive Momentenrichtung | m |
| Kraft in einer Lagerfeder | Verschiebung 1 am Fußpunkt der Feder | – |

![Bild 23.1: Einflusslinien des Einfeldträgers für das Moment und die Querkraft an der Stelle $x$ und für die linke Auflagerkraft](bilder/einflusslinien){width=100%}

Im statisch bestimmten System entstehen durch den Sprung keine Schnittgrößen, die Stäbe bewegen sich nur als starre Teile. Die Einflusslinie besteht
dann aus geraden Stücken (Bild 23.1). Im statisch unbestimmten System ist sie gekrümmt.

**Rechnung in d2beam.** Jede Einflusslinie ist intern ein eigener Lastfall, der nur ihren Sprung oder ihre Lagerverschiebung enthält. Eine
Gleichungslösung liefert alle Einflusslinien auf einmal. Deine Lasten, Kombinationen und das Eigengewicht wirken dabei nicht. Im Tab System sind die Lasten ausgeblendet, die Knöpfe
für Knotenlasten, Elementlasten und Knotenverformungen sind gesperrt, und der Tab Kombinationen fehlt. Alles bleibt aber gespeichert,
ebenso die Einstellungen für Theorie II. Ordnung und nichtlineares Material. Schaltest du die Berechnungsart zurück, ist alles wie vorher.

## Einflusslinien für Verformungen {#einflusslinien-verformungen}

Auch eine Verformung an einer festen Stelle hat eine Einflusslinie. Du brauchst sie zum Beispiel, wenn du die größte Durchbiegung eines
Kranbahnträgers unter wandernden Lasten suchst. Hier gibt es keinen Sprung, du belastest das System an der Stelle $r$ mit der **Last 1 in
Richtung der gesuchten Verschiebung**, bei einer Verdrehung mit dem **Moment 1**. Der Satz von Betti für zwei Zustände mit je einer Last 1 lautet

$$
1\cdot\delta_{sr} = 1\cdot\delta_{rs} .
$$

Das ist der **Satz von Maxwell**: Die Verformung an der Stelle $r$ infolge der Last 1 bei $s$ ist gleich der Verschiebung an der Stelle $s$ infolge der
Last 1 bei $r$. Die Biegelinie infolge der Last 1 bei $r$ ist also die gesuchte Einflusslinie.

| Gesuchte Größe | Ansatz an der Stelle $x$ | Positive Richtung | Einheit von $\eta$ |
|:------------------|:-----------------------|:------------------------------|:---------:|
| Verschiebung $u$ | Last 1 horizontal | nach rechts | mm/kN |
| Verschiebung $w$ | Last 1 vertikal | nach unten | mm/kN |
| Verdrehung $\varphi$ | Moment 1 | gegen den Uhrzeigersinn | mrad/kN |

$u$ und $w$ sind die globalen Verschiebungen, auch an einem schrägen Stab. $\varphi$ hat dieselbe positive Richtung wie die Knotenverdrehung. Anders als bei
den Schnittgrößen ist die Einflusslinie einer Verformung **auch im statisch bestimmten System gekrümmt**, und sie hängt immer von den Steifigkeiten ab.

**Beispiel.** Einfeldträger, $L = 6$ m, schubstarr, $EI = 48000$ kNm². Für die Durchbiegung in Feldmitte ist mit der Last bei $x \le L/2$

$$
\eta(x) = \frac{x\cdot(3 L^2 - 4 x^2)}{48\cdot EI} , \qquad \eta(L/2) = \frac{L^3}{48\cdot EI} = 0{,}09375\ \text{mm/kN} .
$$

Eine Last von 100 kN in Feldmitte ergibt $w = 100\cdot 0{,}09375 = 9{,}375$ mm. Eine Gleichlast von 10 kN/m ergibt mit der Fläche
$\int\eta\,ds = 5 L^4/(384\,EI) = 0{,}35156$ m·mm/kN die Durchbiegung $w = 3{,}516$ mm (Test t116a).

## So gehst du vor

1. Wähle im Tab Haupt die **Berechnungsart „Einflusslinien“**. Bei einer neuen Eingabe kannst du sie gleich im Dialog einstellen.
2. Drücke im Tab System den Knopf **Einflusslinie**. Im Dialog wählst du „Stab“ oder „Lager“. Beim Stab kreuzt du $N$, $V$, $M$ oder eine der
   Verformungen $u$, $w$, $\varphi$ an und gibst die Stelle $x$ ein, gezählt ab Beginn des elastischen Stabteils, ohne Eingabe ist es die Stabmitte. Beim Lager kreuzt du die Auflagergrößen an. Der Name ist
   freigestellt, sonst bildet d2beam ihn selbst, zum Beispiel „M Stab 3, x = 3 m“. Nach „ok“ **pickst du den Stab oder das Lager**, auch mehrere nacheinander.
3. Fährt die Last nicht über alle Stäbe, entfernst du bei den anderen im Dialog Stab-Eigenschaften das Häkchen **„Last fährt über diesen Stab“**. Für
   mehrere Stäbe zugleich geht das über „Selektierte Stäbe editieren“. Der Lastweg ist dann im Tab System orange gezeichnet.
4. Rechne, und wähle im Tab Ergebnisse die Einflusslinie über ihren Namen aus.

**Lastrichtung.** Drei Richtungen stehen zur Wahl, das Umschalten braucht keine neue Rechnung:

- **vertikal:** Die Last wirkt nach unten, $\eta$ ist die globale Verschiebung $w_G$. $x$ läuft auch bei einem Schrägstab entlang des Stabes.
- **horizontal:** Die Last wirkt nach rechts, $\eta$ ist die globale Verschiebung $u_G$. Das brauchst du zum Beispiel für Wind oder Anprall an einer
  Stütze. An einem waagerechten Stab ist es eine Last in Richtung der Stabachse.
- **senkrecht zum Stab:** Die Last wirkt in Richtung der lokalen $z$-Achse, also zur gestrichelten Faser hin, $\eta$ ist $w_L$. An einem Stiel ist das
  eine horizontale Last, ihr Vorzeichen hängt aber davon ab, von welchem Ende aus du den Stab eingegeben hast. Bei „horizontal“ ist das nicht so.

**Ändern und Löschen.** Drücke im Tab System den Auswahlknopf und tippe den violetten Namen der Einflusslinie an. Der Dialog öffnet sich, der Cursor steht
schon bei dieser Einflusslinie. Mit dem Knopf zum Löschen entfernst du auf dieselbe Weise nur die angetippte Einflusslinie, der Stab oder das Lager
bleibt. Dünne Rahmen zeigen dir, wo du tippen kannst, wie bei den Einzellasten.

**Darstellung.** Positive Ordinaten liegen auf der Seite der gestrichelten Faser und sind blau, negative sind rot. Die violetten Pfeile zeigen die gesuchte
Größe mit ihrer positiven Richtung, der rote Pfeil die Last 1 an der Stelle des betragsmäßig größten Wertes. Bewegst du die Maus über das Bild, liest du
jede Ordinate ab. Im Bedienfeld wählst du entweder „Schnittgrößen“
(die Einflusslinie) oder „Verformungen“ (den ganzen verschobenen Zustand 2). Ist beides aus, siehst du die Aufgabe: Grüne Kreise mit Pfeil zeigen, über
welche Stäbe die Last 1 in der gewählten Richtung fährt, und das rote Symbol zeigt den Mechanismus, also das Gelenk an der Stelle $x$ (Kreis für $M$, zwei
Parallelen für $V$, Hülse für $N$). Bei einer Verformung gibt es
keinen Mechanismus, dort zeigt ein violetter Pfeil ihre positive Richtung. Am Lager ist die Bindung gelöst, die zur gesuchten Größe gehört: ein Kreis für $M_y$, eine Hülse in Kraftrichtung für
$A_x$ und $A_z$. Im Tab Ausdruck stehen der größte und der kleinste Wert mit ihrer Stelle und die
Ordinaten in der Ausgabeteilung der Stäbe, auch als CSV. An einem Sprung gibt es zwei Zeilen mit gleichem $x$, links und rechts vom Schnitt.

**Vorzeichen.** Es gelten dieselben Regeln wie bei der gewöhnlichen Statik, $N$, $V$ und $M$ nach Vorzeichenkonvention I (Abschnitt 2.2), die Auflagergrößen
wie in der Tabelle „Lagerreaktionen“. Bei gedrehten Lagern sind es die Richtungen $x'$ und $z'$.

## Auswertung: Gleichlast und Lastzug

Im Tab Haupt gibst du unter der Berechnungsart „Einflusslinien“ die Lasten ein, für die d2beam die Einflusslinien auswertet. Beides ist
freigestellt, du kannst auch nur eines davon eingeben:

- **Gleichlast** $q$ in kN/m. Sie darf an jeder Stelle stehen oder fehlen.
- **Lastzug** aus bis zu 50 Einzellasten $F_i$ mit festen Abständen, von links nach rechts, zum Beispiel „100; 100; 50“ mit den Abständen „1,2; 3“. Es ist
  immer ein Abstand weniger als Lasten. Eine einzelne Last braucht keinen Abstand. Mit dem Häkchen „auch umgekehrte Reihenfolge“ probiert d2beam den Lastzug auch
  andersherum.

**Gleichlast in ungünstigster Stellung.** Den größten Wert erhältst du, wenn die Gleichlast nur dort steht, wo die Ordinaten positiv sind, den kleinsten, wenn sie nur
auf den negativen Bereichen steht:

$$
\max S_q = q\cdot\int_{\eta > 0}\eta\,ds , \qquad \min S_q = q\cdot\int_{\eta < 0}\eta\,ds .
$$

Die beiden Flächen stehen in der Tabelle, auch ohne Lasten. d2beam sucht die Nullstellen und integriert dazwischen mit drei Gauss-Punkten je Teilstück. Ohne Bettung und Voute ist $\eta$ in
jedem Element ein Polynom dritten Grades, dann ist das Ergebnis genau.

An schrägen und lotrechten Stäben kommt es darauf an, worauf sich $q$ bezieht. Voreingestellt ist bei einer vertikalen Last der **Grundriss** und bei einer horizontalen Last die
**Höhe**, die Fläche wird dann mit $|\cos\alpha|$ bzw. $|\sin\alpha|$ verkleinert. Eine lotrechte Verkehrslast wirkt so auf einen Stiel gar nicht. Wählst du „Stablänge“, zählt jeder Meter
Stab voll, wie beim Eigengewicht. Steht die Last senkrecht zum Stab, gilt immer die Stablänge.

**Lastzug in ungünstigster Stellung.** Steht die erste Last an der Stelle $s_0$ und die Last $i$ um $d_i$ dahinter, ist

$$
S(s_0) = \sum_i F_i\cdot\eta(s_0 + d_i) .
$$

d2beam schiebt den Lastzug von einem Ende bis zum anderen über den Fahrweg. Springen oder knicken kann $S(s_0)$ nur, wenn eine Last über einem Stabende, einem Lager, einem Sprung oder
einer Elementgrenze steht. Zwischen zwei solchen Stellungen ist der Verlauf glatt, dort sucht d2beam mit einem Raster und verfeinert die beste Stelle. Darum steht im Ergebnis fast
immer eine Last genau über einer Spitze der Einflusslinie. Beachte dabei:

- Der Lastzug bleibt ganz. Auch Lasten, die auf einem Bereich mit dem anderen Vorzeichen stehen und deshalb entlasten, zählen mit.
- Lasten, die noch nicht oder nicht mehr auf dem Fahrweg stehen, wirken nicht. In der Tabelle steht dort „daneben“.
- Ein **Fahrweg** ist eine Folge von Stäben auf einer Geraden, die sich in den Knoten berühren und das Häkchen „Last fährt über diesen Stab“ haben. Knickt der Weg ab, sind es zwei Fahrwege. Der Lastzug steht immer
  nur auf einem davon, d2beam nimmt den ungünstigsten. Ein lotrechter Lastzug fährt nicht über lotrechte Stäbe.
- Bei „senkrecht zum Stab“ gehören nur Stäbe zu einem Fahrweg, die in derselben Richtung eingegeben sind, sonst würde die Last unterwegs ihre Richtung wechseln.

**Gleichlast und Lastzug zusammen.** d2beam addiert beide Größtwerte. Die Gleichlast steht dabei auch unter dem Lastzug. Verlangt eine Norm dort eine Lücke oder eigene Beiwerte, musst du das
selbst berücksichtigen. Fertige Lastmodelle aus Normen gibt es in d2beam nicht.

**Ausgabe.** Im Tab Ergebnisse steht neben der Lastrichtung eine zweite Auswahl mit „Last 1“, dem größten und dem kleinsten Wert. Bei max und min siehst du die Gleichlast als roten Streifen am Stab und den Lastzug als Pfeile in der
ungünstigsten Stellung. Im Tab Ausdruck und im PDF stehen die Flächen, die Anteile und für jede Last des Lastzugs Stab, $x$, $\eta$ und $F\cdot\eta$, damit du die Summe
nachrechnen kannst.

**Beispiel.** Einfeldträger, $L = 10$ m, $q = 10$ kN/m und zwei Lasten von 100 kN im Abstand 2 m. Für die Querkraft an der Stelle $x = 4$ m springt die Einflusslinie von −0,4 auf 0,6:

| | $\int\eta\,ds$ [m] | aus $q$ | aus dem Lastzug | $V$ [kN] |
|:-------|:-----------------:|:-------------------:|:------------------------------:|:-------:|
| max | $0{,}6\cdot 6/2 = 1{,}8$ | 18 | $100\cdot(0{,}6 + 0{,}4) = 100$ | 118 |
| min | $-0{,}4\cdot 4/2 = -0{,}8$ | −8 | $-100\cdot(0{,}4 + 0{,}2) = -60$ | −68 |

Eine Last steht jeweils unmittelbar neben dem Schnitt. d2beam liefert dieselben Werte (Test t115a).

## Die wandernde Last {#wandernde-last}

Momentenlinie und Einflusslinie sehen oft ähnlich aus, sagen aber etwas Verschiedenes:

- Die **Momentenlinie** zeigt das Moment an **allen Stellen**, die Last steht dabei fest.
- Die **Einflusslinie** für ein Moment zeigt das Moment an **einer Stelle**, die Last steht dabei nacheinander an allen Stellen.

Mit dem Knopf **„Wandernde Last“** im Tab Ergebnisse siehst du beides zugleich. d2beam rechnet dann für etwa 100 Stellungen der Last 1 auf dem Fahrweg die
Zustandslinien und öffnet einen Kasten:

- Mit dem **Abspielknopf** fährt die Last über das System, die Dauer stellst du daneben ein. Mit dem Regler bringst du sie an eine bestimmte Stelle, du kannst sie
  auch im Bild mit der Maus oder dem Finger ziehen.
- **Am System** siehst du die Zustandslinie für die jetzige Stellung der Last, wahlweise $M$, $V$, $N$ oder die Biegelinie. Der Maßstab bleibt über die ganze Fahrt gleich.
- **Im Kasten** wächst die Einflusslinie Punkt für Punkt. Der violette Punkt markiert die gesuchte Größe, am System und in der Einflusslinie ist es derselbe Wert.
- Gibt es mehrere Fahrwege, wählst du einen davon aus. Wechselst du die Lastrichtung, rechnet d2beam beim nächsten Abspielen neu. An Fachwerkstäben steht die Last
  nur in den Knoten.

Gerechnet wird hier nicht mit dem Sprung aus Abschnitt 23.2, sondern mit der gewöhnlichen Statik, jede Laststellung ist ein Lastfall mit einer Einzellast. Darum ist der Vergleich eine echte Kontrolle:
Beide Wege müssen in jeder Stellung denselben Wert ergeben. Nur bei einem Stab mit Schubbettung $k_1$ gibt es für $V$ einen Unterschied, weil die Einflusslinie dort für die gesamte Querkraft
$V + V_G$ von Stab und Boden gilt, die Zustandslinie aber für $V$ im Stab.

**Beispiel.** Zweifeldträger mit $L = 6$ m je Feld und gleichem $EI$, gesucht ist das Moment über der Mittelstütze. Mit der Last 1 bei $x$ im ersten Feld ist (schubstarr)

$$
\eta(x) = -\frac{x\cdot(L^2 - x^2)}{4\cdot L^2} , \qquad \eta(4{,}8) = -\frac{4{,}8\cdot(36 - 23{,}04)}{144} = -0{,}432\ \text{m} .
$$

In dieser Stellung hat die Momentenlinie ihre positive Spitze unter der Last und über der Stütze den Wert −0,432 m. Die Einflusslinie hat an der Stelle $x = 4{,}8$ m die Ordinate
−0,432 m, über der Stütze selbst ist sie null: Steht die Last genau auf der Stütze, trägt der Träger nichts (Test t117a).

## Besonderheiten und Grenzen

- **Fachwerkstäbe** haben unter den Schnittgrößen nur eine Einflusslinie für $N$, eine Stelle $x$ gibt es dort nicht. $u$ und $w$ gibt es nur an den Enden, $x = 0$ oder $x = L$. Die Last kann nur in den Knoten stehen, dazwischen ist die
  Einflusslinie die gerade Verbindung.
- **Gelenk an der Stelle $x$:** Die zugehörige Größe ist dort immer null, d2beam weist darauf hin.
- **Verformung am Gelenk:** An einem Momentengelenk am Stabende ist $\varphi$ die Verdrehung des Stabendes, nicht die des Knotens. $u$ und $w$ am Stabende gehen nicht, wenn dort ein Normalkraftgelenk ist, d2beam meldet das.
- **Starre Enden:** Die Stelle $x$ muss im elastischen Teil liegen. Die Last fährt auch über die starren Enden.
- **Bettung:** Genau ist die Linie nur mit dem Rubin-Stab ohne Elementteilung. Andere Stäbe teilst du in genügend Elemente.
- **Schubbettung $k_1$:** Zum Sprung $\Delta w$ gehört die gesamte Querkraft im Schnitt, denn auch der Boden macht den Sprung mit. Die Einflusslinie gilt darum für $V + V_G$
  (Abschnitt 10.8).
- **Nicht möglich** sind Einflusslinien mit Schichtenquerschnitten, mit Spanngliedern ohne Verbund, mit Fachwerkstäben „nur Zug“ oder „nur Druck“, mit
  nichtlinearen Federkennlinien und mit Lagern, die ausfallen. d2beam meldet das.
- **Bauphasen** werden nicht berücksichtigt, die Einflusslinien gelten für das Endsystem.

## Beispiel: Zweifeldträger

Träger über zwei Felder mit je $L = 6$ m, schubstarr. Steht die Last 1 im ersten Feld an der Stelle $x$, ist das Stützmoment

$$
M_B = -\frac{x\cdot(L^2 - x^2)}{4\cdot L^2} ,
$$

und aus dem Gleichgewicht folgen die Querkraft am Anfang und die mittlere Auflagerkraft:

$$
V_A = 1 - \frac{x}{L} + \frac{M_B}{L} , \qquad B = \frac{x}{L} - \frac{2\cdot M_B}{L} .
$$

| Last bei | $M_B$ [m] | $V_A$ [–] | $B$ [–] |
|:--------|:------:|:------:|:------:|
| $x = 1$ m | −0,2431 | 0,7928 | 0,2477 |
| $x = 3$ m | −0,5625 | 0,4063 | 0,6875 |
| $x = 4$ m | −0,5556 | 0,2407 | 0,8519 |

d2beam liefert dieselben Werte, mit dem Timoshenko- und mit dem Rubin-Stab (Tests t114b). Eine Last von 10 kN in der Mitte des ersten Feldes ergibt
also $M_B = 10\cdot(-0{,}5625) = -5{,}63$ kNm. Eine Gleichlast $q$ in einem Feld ergibt mit $\int_0^L \eta\,dx = -L^2/16$ das Stützmoment $-q\cdot L^2/16$. Weil $\eta$ in beiden
Feldern negativ ist, wird das Stützmoment am größten, wenn beide Felder belastet sind.

## Beispiel: verschieblicher Rahmen

Der Rahmen steht in \[1\], S. 249, und in der Dokumentation des Excel-Programms \[36\]. Drei Riegel mit je 6 m, ein eingespannter lotrechter Stiel (Stab 4) mit 4 m Höhe und ein schräger
Stiel (Stab 5), Biegesteifigkeit überall $EI = 4074$ kNm². Last vertikal:

| Einflusslinie | Stelle der Last | $\eta$ aus \[1\], \[36\] | d2beam |
|:------------------------|:------------------------|:------:|:------:|
| $M$, Stab 3, $x = 3$ m | am Schnitt | 1,1514 | 1,1514 |
| | kleinster Wert in Stab 2 | −0,0947 | −0,0947 |
| $V$, Stab 2, $x = 0$ | Knoten 3 | 0,2086 | 0,2086 |
| $N$, Stab 4 | Knoten 2 | −1 | −1,0000 |
| | Knoten 3 | −0,1791 | −0,1791 |

Zur Kontrolle rechnet der App-Test t114 jedes System ein zweites Mal als gewöhnliche Statik mit einer Last von 1000 kN an mehreren Stellen, und vergleicht die
gesuchte Größe mit $1000\cdot\eta$. Das stimmt für alle Stabarten, mit starren Enden, Federgelenken, gedrehten Lagern, Lagerfedern, Voute und Bettung
auf 0,06 kN, das ist die Rundung der ausgegebenen Werte. Der Test t115 sucht die ungünstigste Stellung des Lastzugs noch einmal mit einem Raster von 5 mm.
Der Test t116 macht denselben Vergleich mit der gewöhnlichen Statik für die Verformungen.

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
- `schubbettung.py`: Matrix der Schubbettung gegen $k_1\cdot\mathbf{k}_\sigma$ und Teodoru/Mușat, Kennwerte nach
  Vlasov, Endfeder $\sqrt{k_0\cdot k_1}$, Fundamentbalken exakt gegen FE mit Endfeder und mit Bodenstäben (mit und ohne
  Gelenk), Zustandslinien mit verallgemeinerter Querkraft.
- `schubbettung_fe.py`: Streifenlast auf einer Bodenschicht, ebene FE-Rechnung mit und ohne waagerechte
  Verschiebung gegen das Zwei-Parameter-Modell (Grenzen der Annahme $u = 0$, Bild 10.4).
- `schichtenstab_ansatz.py`: Ansatzfunktionen des Schichtenstabes mit Blasen, Entkopplung von Blasen und
  Endfreiheitsgraden, Lösungen mit einem Element gegen die exakte Lösung (Bild 20.4), Mindestzahl der
  Integrationspunkte nach Gauss und Lobatto.
- `knicken_konvergenz.py`: Knicklast des gelenkig gelagerten Stabes in Abhängigkeit von der Elementteilung.
- `rubin_kontrolle.py`: exakte Lösung nach Rubin mit Normalkraft, Bettung und Schubverformung gegen die
  Elementmatrizen von d2beam (Abschnitt 11.6).
- `vorverformung.py`: Ersatzlasten der parabelförmigen Stabvorverformung gegen die konsistente Herleitung.
- `dynamik_konvergenz.py`: Eigenfrequenzen des Einfeldträgers in Abhängigkeit von der Elementteilung.
- `drehmasse.py`: Drehträgheitsmatrix aus den Ansatzfunktionen.
- `federgelenk_Ke_normal.py`, `federgelenk_Ke_quer.py`, `federgelenk_Ke_moment.py`: Elementsteifigkeitsmatrix
  mit Federgelenk ($\mathbf{K}_e = \mathbf{T}^T\,\mathbf{k}\,\mathbf{T}$ mit der Feder als zusätzlicher Zeile)
  symbolisch.
- `federgelenk_kontrolle_moment.py`, `federgelenk_kontrolle_quer.py`: Kragarm mit Momenten- bzw. Querkraftfeder,
  Stabwinkel 30° und starrem Ende gegen die Handformel.
- `fliessgelenk.py`: Fließgelenke als elastisch-plastische Momentenfedern, Laststeigerung von Ereignis zu
  Ereignis und Zustandsiteration, Traglastfaktoren 9 (Einzellast) und 16 (Gleichstreckenlast).
- `nigam_jennings.py`: Koeffizienten der Nigam-Jennings-Rekursion gegen die geschlossene Lösung.

Zusätzlich rechnet ein App-Test (`scripts/apptest/`) Testmodelle in der App selbst und vergleicht die Ergebnisse
mit Handrechnungen und exakten Lösungen. Die Sollwerte für Zeitverlauf und Kriechen (Runge-Kutta am vollen System,
Volterra-Gleichung der Relaxation) rechnen die Skripte in `scripts/apptest/nachrechnung/`.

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

\[8\] Nigam, N. C.; Jennings, P. C.: Calculation of Response Spectra from Strong-Motion Earthquake Records.
Bulletin of the Seismological Society of America 59 (1969), Nr. 2, S. 909–922.

\[9\] Wilson, E. L.: Three-Dimensional Static and Dynamic Analysis of Structures. 3. Auflage, Computers and
Structures, Inc., Berkeley, 2002. Kapitel „Fast Nonlinear Analysis“.

\[10\] Chopra, A. K.: Dynamics of Structures. Pearson. Abschnitt 5.2 mit den Koeffizienten der Rekursion für
stückweise lineare Anregung.

\[11\] Masing, G.: Eigenspannungen und Verfestigung beim Messing. Proceedings of the 2nd International Congress of
Applied Mechanics, Zürich, 1926.

\[12\] Takeda, T.; Sozen, M. A.; Nielsen, N. N.: Reinforced Concrete Response to Simulated Earthquakes. Journal of
the Structural Division, ASCE 96 (1970), Nr. ST12, S. 2557–2573.

\[13\] DIN EN 1992-1-1: Eurocode 2: Bemessung und Konstruktion von Stahlbeton- und Spannbetontragwerken – Teil 1-1.
Abschnitt 3.1 und Anhang B (Kriechen und Schwinden).

\[14\] Bažant, Z. P.: Numerical determination of long-range stress history from strain history in concrete.
Materials and Structures 5 (1972), S. 135–141.

\[15\] Teodoru, I.-B.; Mușat, V.: Beam Elements on Linear Variable Two-Parameter Elastic Foundation. Buletinul
Institutului Politehnic din Iași, Secția Construcții. Arhitectură, LIV (LVIII), Fasc. 2 (2008), S. 69–78.
Steifigkeitsmatrizen der Schubbettung, auch für linear veränderliche $k_0$ und $k_1$.

\[16\] Morfidis, K.; Avramidis, I. E.: Formulation of a generalized beam element on a two-parameter elastic
foundation with semi-rigid connections and rigid offsets. Computers and Structures 80 (2002), S. 1919–1934.

\[17\] Vallabhan, C. V. G.; Das, Y. C.: Modified Vlasov Model for Beams on Elastic Foundations. Journal of
Geotechnical Engineering 117 (1991), Nr. 6, S. 956–966.

\[18\] DIN EN 1990: Eurocode: Grundlagen der Tragwerksplanung, mit DIN EN 1990/NA:2010-12. Anhang A1,
Tabelle A1.1 bzw. NA.A.1.1 (Kombinationsbeiwerte $\psi$).

\[19\] DIN EN 1998-1: Eurocode 8: Auslegung von Bauwerken gegen Erdbeben – Teil 1. Abschnitte 3.2.4 und 4.2.4
(Massen, $\psi_E = \varphi\cdot\psi_2$), 3.2.2 (Spektren), 4.3.3.2 und 4.3.3.3 (Ersatzkraftverfahren und
multimodales Antwortspektrumverfahren).

\[20\] DIN EN 1998-1/NA:2023-11: Nationaler Anhang – National festgelegte Parameter – Eurocode 8: Auslegung von
Bauwerken gegen Erdbeben – Teil 1. Spektrale Antwortbeschleunigung $S_{aP,R}$, Tabellen NA.1 bis NA.3, Anhang NA.D
(vereinfachte Auslegungsregeln), NA.E (975 und 2 475 Jahre) und NA.G/NA.K (geologische Untergrundklassen). Die
Vorgängerausgabe 2021-07 mit denselben Spektrumswerten wurde bauaufsichtlich nicht eingeführt.

\[21\] DIN 4149:2005-04: Bauten in deutschen Erdbebengebieten – Lastannahmen, Bemessung und Ausführung üblicher
Hochbauten.

\[22\] DIN EN 1998-1/NA:2011-01: Nationaler Anhang zu Eurocode 8, Teil 1 (Fassung mit Erdbebenzonen).

\[23\] Der Kiureghian, A.: A response spectrum method for random vibration analysis of MDF systems. Earthquake
Engineering and Structural Dynamics 9 (1981), S. 419–435.

\[24\] Grünthal, G.; Stromeyer, D.; Bosse, C.; Cotton, F.; Bindi, D.: The probabilistic seismic hazard assessment of
Germany – version 2016, considering the range of epistemic uncertainties and aleatory variability. Bulletin of
Earthquake Engineering 16 (2018), S. 4339–4395. Abfrage der Standortwerte: <https://d-eqhaz16.gfz.de/>.

\[25\] Newmark, N. M.: A Method of Computation for Structural Dynamics. Journal of the Engineering Mechanics Division,
ASCE 85 (1959), Nr. EM3, S. 67–94.

\[26\] Hilber, H. M.; Hughes, T. J. R.; Taylor, R. L.: Improved Numerical Dissipation for Time Integration Algorithms in
Structural Dynamics. Earthquake Engineering and Structural Dynamics 5 (1977), S. 283–292.

\[27\] DIN EN 1991-1-7: Eurocode 1: Einwirkungen auf Tragwerke – Teil 1-7: Allgemeine Einwirkungen –
Außergewöhnliche Einwirkungen, mit Nationalem Anhang DIN EN 1991-1-7/NA.

\[28\] Hinton, E.; Rock, T.; Zienkiewicz, O. C.: A Note on Mass Lumping and Related Processes in the Finite Element
Method. Earthquake Engineering and Structural Dynamics 4 (1976), S. 245–249.

\[29\] Cowper, G. R.: The Shear Coefficient in Timoshenko’s Beam Theory. Journal of Applied Mechanics 33 (1966), Nr. 2,
S. 335–340.

\[30\] Gasparini, D. A.; Vanmarcke, E. H.: Simulated Earthquake Motions Compatible with Prescribed Response Spectra.
MIT, Department of Civil Engineering, Report R76-4, Cambridge (Mass.) 1976.

\[31\] Uang, C.-M.; Bertero, V. V.: Evaluation of Seismic Energy in Structures. Earthquake Engineering and Structural
Dynamics 19 (1990), Nr. 1, S. 77–90.

\[32\] Rubin, H.: Lösung linearer Differentialgleichungen beliebiger Ordnung mit Polynomkoeffizienten und Anwendung auf
ein baustatisches Problem. Zeitschrift für Angewandte Mathematik und Mechanik (ZAMM) 76 (1996), Nr. 2, S. 105–117.

\[33\] Schmidt, T.: Rubeam, Ebenes Stabwerk. Excel-Programm mit der Übertragungsmatrix nach Rubin, Version 2.21.
Zum Herunterladen auf <https://statikverstehen.de/excel.html>.

\[34\] Rubin, H.: Analytische Berechnung von Stäben und Stabwerken mit stetig veränderlichen Systemgrößen nach Theorie I.
und II. Ordnung. Bautechnik 76 (1999), Heft 4, S. 316–327.

\[35\] Wittrick, W. H.; Williams, F. W.: A general algorithm for computing natural frequencies of elastic structures.
Quarterly Journal of Mechanics and Applied Mathematics 24 (1971), S. 263–284.

\[36\] Rothe, D.: Ebenes Stabwerk_EFL. Excel-Programm für Einflusslinien mit Kurzdokumentation, 2021. Zum Herunterladen auf
<https://statikverstehen.de/excel.html>.
:::
