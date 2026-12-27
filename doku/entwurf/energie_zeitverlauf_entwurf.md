---
title: "Entwurf: Energien im Zeitverlauf (Handbuch 22.9)"
subtitle: "Stand 27. Dezember 2026 (V3.23.0) – ins Handbuch 22.9 übernommen, modal ergänzt"
lang: de
---

# Was es schon gibt und was fehlt

Abschnitt 22.9 „Kontrolle: Energiebilanz“ nennt die fertige Gleichung, die Anteile und die Hinweise auf 1 % und 5 %. Es fehlen:

- die Herleitung aus der Bewegungsgleichung (Multiplikation mit der Geschwindigkeit, Integration über die Zeit),
- die Begründung, warum die Bilanz bei Newmark mit $\beta = \tfrac14$, $\gamma = \tfrac12$ genau aufgeht,
- die Bedeutung der Arbeit $W$ bei Bodenbeschleunigung (Bewegung relativ zum Boden),
- die Herleitung der Zusatzglieder bei nichtlinearen Federn, veränderlicher Normalkraft und aufsetzenden Lagern,
- ein Beispiel zum Nachrechnen.

**Vorschlag:** Der Text unten ersetzt 22.9 bis auf den Absatz „Vorsicht“, der bleibt. Überschrift neu: „Energien und
Energiebilanz“. Das Programm ändert sich nicht. Neue Formelzeichen für die Liste am Anfang: $E_{hyst}$, $E_0$, $v_g$.

Alle Formeln sind gegen `src/pages/zv_direkt.ts` abgeglichen und an kleinen Beispielen numerisch nachgerechnet (siehe Ende).

# Text für das Handbuch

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

*Sprunglast 10 kN ohne Dämpfung:* Die statische Verschiebung ist $u_{st} = F/k = 4{,}44$ mm.

| Zeitpunkt | $u$ [mm] | $W = F\,u$ [kNm] | $E_{el}$ [kNm] | $E_{kin}$ [kNm] |
|:---------------------------|:-----:|:------:|:------:|:------:|
| $u = u_{st}$ | 4,44 | 0,0444 | 0,0222 | 0,0222 |
| Umkehrpunkt | 8,89 | 0,0889 | 0,0889 | 0 |

Bei $u_{st}$ ist erst die halbe Arbeit in der Feder gespeichert, die andere Hälfte steckt in der Bewegung. Deshalb schwingt der
Kragarm weiter bis zur doppelten statischen Verschiebung. Das ist der Schwingbeiwert 2 der plötzlich aufgebrachten Last.

**Ausgabe.** Der Ausdruck zeigt für alle Anteile den Größtwert und den Stand am Ende (mit „ausführliche Tabellen“ den ganzen
Verlauf) und die größte Differenz bezogen auf die größte Energie. Ab 1 % gibt d2beam einen Hinweis, ab 5 % eine Warnung aus.
Die Energien gibt es nur bei der Zeitintegration, nicht beim modalen Zeitverlauf.

*(Hier folgt unverändert der Absatz „Vorsicht“.)*

## Neue Literaturstelle

[31] Uang, C.-M.; Bertero, V. V.: Evaluation of Seismic Energy in Structures. Earthquake Engineering and Structural Dynamics 19
(1990), Nr. 1, S. 77–90.

# Nachrechnung

Eigene Rechnung in Python, unabhängig vom Programmcode, größte Differenz bezogen auf die größte Energie:

| Fall | Differenz |
|:-----------------------------------------------------------------|:---------|
| Zweimassenschwinger, Bodenbeschleunigung, Newmark, $\Delta t = 0{,}01$ und $0{,}05$ s | $< 10^{-13}$ |
| dasselbe, HHT-α mit $\alpha = -0{,}05$, $\Delta t = 0{,}01$ s | 0,016 % |
| dasselbe, absolute Bilanz, Newmark, $\Delta t = 0{,}01$ / $0{,}001$ s (Trapezregel) | 0,29 % / 0,003 % |
| Einmassenschwinger, elastisch-plastische Feder mit $F_0 \ne 0$, Newmark | $< 10^{-12}$ |
| Energieverlust beim plastischen Stoß, Formel gegen direkte Rechnung | gleich |

# Vergleich mit der Vorlage „Energiebetrachtungen.pdf“ (Nutzer, 2013)

- Der relative Teil (Gleichgewicht mal $du$, elastisch und nichtlinear) stimmt mit dem Text oben überein. Der Einstieg am
  Einmassenschwinger ist daraus übernommen.
- Der absolute Teil ist hier anders. In der Vorlage wird im zweiten und dritten Integral $du_g$ durch $du$ ersetzt, das erste und die
  rechte Seite behalten $du_g$. Diese Gleichung geht nicht auf. Richtig wird sie mit $du = du_t - du_g$ und
  $u_t = u + u_g$: $\int m\,\ddot u_t\,du_t + \int d\,\dot u\,du + \int k\,u\,du = \int m\,\ddot u_t\,du_g$.
- Damit ist auch die Differenz eine andere: $W_{abs} - W = \int m\,\ddot u_t\,du_g + \int m\,\ddot u_g\,du$ statt
  $\int m\,\ddot u_t\,du_g - \int m\,\ddot u_t\,du$.

# Offene Fragen

1. Energien auch beim modalen Zeitverlauf ausgeben? Je Eigenform wären es $\tfrac12 m_j\dot q_j^2$, $\tfrac12 m_j\omega_j^2 q_j^2$ und
   $\int 2\,\xi_j\,\omega_j\,m_j\,\dot q_j^2\,dt$. Das wäre eine Erweiterung des Programms.
   **Ja, gebaut in V3.23.0**, linear und FNA, mit statischem Rest (Handbuch 22.9, Tests t97).
