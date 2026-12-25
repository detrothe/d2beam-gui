---
title: "Entwurf: Dynamik mit numerischer Zeitintegration und Stoß"
subtitle: "Stand 23. Dezember 2026 (V3.13.0) – Stufen 1 bis 4 umgesetzt"
lang: de
---

# Ziel und Entscheidungen

Neben dem modalen Zeitverlauf soll d2beam die Bewegungsgleichung am vollen System Schritt für Schritt integrieren,
implizit und explizit, linear und nichtlinear. Anwendungen: Ausschwingen, äußere Belastung, Erdbeben nichtlinear,
Stoß durch einen Körper (fallende Kugel, Anprall eines Pkw oder Lkw).

**Entscheidungen des Nutzers (23. Dezember 2026):**

- Eigener Eintrag in der Auswahl „Berechnungsart“ im Tab Haupt. Der Tab Dynamik zeigt dann nur die dafür gültigen
  Eingaben.
- Der **Schichtenstab** bleibt nichtlinear gesperrt, bis er zyklische Materialgesetze hat (Stufe 6). Er kennt heute
  nur ein Rissgedächtnis; Entlastung und Energieverzehr wären falsch.
- **Ein Stoßkörper, ein Knoten, eine feste Richtung.** Für einen Treffer im Feld legt man dort einen Knoten an.
- Entwicklung im Branch `federgelenke`, main bleibt unberührt.

**Vom Nutzer bestätigt:** die vier Punkte im letzten Abschnitt.

# Ausgangslage

Vorhanden und weiter nutzbar:

- `zv_integration.ts` trennt System (`TDynSystem`), Verfahren (`Zeitintegrator`) und Lösung (`TDynLoesung`). Einziges
  Verfahren ist `ModalNJ` (Nigam-Jennings, mit nichtlinearen Federn FNA).
- `dyn_zeitverlauf` in `rechnen.ts` baut Anregung, Anfangsverformung und Ausgangszustand auf und macht aus der Lösung
  Extremwerte, Hüllkurven und Kurven. Grafik, Abspielen, Tabellen und PDF lesen nur `TZVErgebnis`.
- Federgesetze (`Federgesetz`: `kraft`, `tangente`, `bestaetigen`) mit Hysterese, Ausfall und M-N-Interaktion.

Drei Punkte passen für das volle System noch nicht:

1. Die Darstellung „Koordinaten mal Formen“ geht zwar auch mit Einheitsvektoren als Formen. Die Schleifen über alle
   Koordinaten je Stab und Zeitschritt würden bei vielen Freiheitsgraden aber zu langsam: Jeder Stab braucht dann nur
   seine eigenen Freiheitsgrade.
2. Rechenschritt und Ausgabeschritt sind dasselbe. Beim expliziten Verfahren (Δt um 10⁻⁵ s) wäre das zu viel Speicher.
3. `zeitverlauf_fuer_datei` speichert nur, wenn `aktiv` gesetzt ist. Bei der neuen Berechnungsart wird immer ein
   Zeitverlauf gerechnet, sie muss also auch ohne `aktiv` speichern.

# Formeln

## Bewegungsgleichung

$$
\mathbf M\,\ddot{\mathbf u} + \mathbf C\,\dot{\mathbf u} + \mathbf f(\mathbf u) = \mathbf F(t),
\qquad
\mathbf F(t) = \mathbf P\,f(t) - \mathbf M\,\mathbf r_x\,a_{gx}(t) - \mathbf M\,\mathbf r_z\,a_{gz}(t)
$$

$\mathbf u$ ist relativ zum Boden und zum statischen Ausgangszustand. Linear ist $\mathbf f = \mathbf K\,\mathbf u$. Mit
nichtlinearen Federn wie bei FNA, jedoch ohne Reduktion auf Ansatzvektoren:

$$
\mathbf f(\mathbf u) = \mathbf K_L\,\mathbf u + \sum_j \mathbf b_j\,r_j,
\qquad r_j = F_j(s_j) - c_j\,s_j - r_{0j},
\qquad s_j = s_{0j} + \mathbf b_j^T\mathbf u ,
$$

$$
\mathbf K_T = \mathbf K_L + \sum_j \mathbf b_j\,\big(c_{T,j} - c_j\big)\,\mathbf b_j^T .
$$

$r_{0j}$ ist die Pseudokraft im Ausgangszustand. Bleiben alle Federn elastisch, ist $r_j = 0$.

**Anfangsbeschleunigung:** $\mathbf M\,\ddot{\mathbf u}_0 = \mathbf F_0 - \mathbf C\,\dot{\mathbf u}_0 - \mathbf f(\mathbf u_0)$.
Freiheitsgrade ohne Masse bekommen $\ddot u_0 = 0$; ihre Verschiebung muss bei $t = 0$ im Gleichgewicht sein und wird
dafür vorab statisch bestimmt (entspricht den quasistatischen Vektoren bei FNA).

## Implizit: Newmark und HHT-α

Ansatz von Newmark mit $h = \Delta t$:

$$
\mathbf u_{n+1} = \mathbf u_n + h\,\dot{\mathbf u}_n + h^2\big[(\tfrac12 - \beta)\,\ddot{\mathbf u}_n + \beta\,\ddot{\mathbf u}_{n+1}\big],
\qquad
\dot{\mathbf u}_{n+1} = \dot{\mathbf u}_n + h\big[(1 - \gamma)\,\ddot{\mathbf u}_n + \gamma\,\ddot{\mathbf u}_{n+1}\big]
$$

Gleichgewicht nach Hilber, Hughes und Taylor mit $-\tfrac13 \le \alpha \le 0$:

$$
\mathbf M\,\ddot{\mathbf u}_{n+1}
+ (1+\alpha)\,\big[\mathbf C\,\dot{\mathbf u}_{n+1} + \mathbf f_{n+1} - \mathbf F_{n+1}\big]
- \alpha\,\big[\mathbf C\,\dot{\mathbf u}_n + \mathbf f_n - \mathbf F_n\big] = \mathbf 0,
\qquad
\beta = \frac{(1-\alpha)^2}{4}, \quad \gamma = \frac{1 - 2\alpha}{2}
$$

Mit $\alpha = 0$ ist das genau Newmark mit $\beta = \tfrac14$, $\gamma = \tfrac12$. **Ein** Programmteil deckt also beide
Verfahren ab. Newton-Schritt mit $\mathbf R$ = linke Seite:

$$
\mathbf K^*\,\Delta\mathbf u = -\mathbf R,
\qquad
\mathbf K^* = \frac{1}{\beta h^2}\,\mathbf M + (1+\alpha)\,\Big[\frac{\gamma}{\beta h}\,\mathbf C + \mathbf K_T\Big]
$$

- Linear und bei festem $h$ wird $\mathbf K^*$ einmal zerlegt. `gauss.ts` löst nur jeweils neu, der
  Pivot-Vergleich dort bleibt unverändert; gebraucht wird eine eigene Zerlegung mit getrenntem Vorwärts- und
  Rückwärtseinsetzen.
- Nichtlinear: Newton mit Liniensuche, Konvergenz über Residuum und Zuwachs. Bei Nichtkonvergenz $h$ halbieren bis $h/64$
  wie bei `ModalNJ`. `bestaetigen()` erst nach dem konvergierten Schritt.

Genauigkeit und Stabilität:

| Verfahren | Stabilität | Periodenfehler bei $\Delta t \approx T/42$ bzw. $T/21$ |
|---|---|---|
| Newmark β = 1/4, γ = 1/2 | linear unbedingt stabil | 0,19 % / 0,74 % |
| HHT-α, α = −0,1 | linear unbedingt stabil, dämpft hohe Frequenzen | 0,24 % / 0,93 % |
| Newmark β = 1/6, γ = 1/2 (lineare Beschleunigung) | nur $\Delta t < 2\sqrt3/\omega_{max}$ | 0,09 % / 0,37 % |
| zentrale Differenzen | nur $\Delta t < 2/\omega_{max}$ | −0,09 % / – |

Die Zahlen stammen aus einer Proberechnung am Einmassenschwinger (ω = 15 1/s, Δt = 0,01 und 0,02 s). „Unbedingt
stabil“ gilt nur für lineare Systeme; nichtlinear ist die Energiebilanz die Kontrolle.

## Explizit: zentrale Differenzen

$$
\dot{\mathbf u}_{n+1/2} = \dot{\mathbf u}_{n-1/2} + h\,\ddot{\mathbf u}_n,
\qquad
\mathbf u_{n+1} = \mathbf u_n + h\,\dot{\mathbf u}_{n+1/2},
\qquad
\mathbf M_L\,\ddot{\mathbf u}_n = \mathbf F_n - \mathbf f(\mathbf u_n) - \mathbf C\,\dot{\mathbf u}_{n-1/2}
$$

Start mit $\dot{\mathbf u}_{1/2} = \dot{\mathbf u}_0 + \tfrac h2\,\ddot{\mathbf u}_0$. Die Dämpfung wirkt mit der Geschwindigkeit
des halben Schritts davor, so bleibt das Verfahren explizit.

**Konzentrierte Massen** $\mathbf M_L$ je Element nach Hinton, Rock und Zienkiewicz (Diagonale der konsistenten Matrix, auf
die Gesamtmasse skaliert). Für den schubstarren Stab:

$$
m_w = \tfrac12\,\mu L, \qquad m_\varphi = \tfrac1{78}\,\mu L^3 .
$$

Starre Enden und Gelenke koppeln Freiheitsgrade eines Elements, $\mathbf M_L$ ist dann nur fast diagonal. Sie wird deshalb
einmal zerlegt; bei den Systemgrößen von d2beam kostet das nichts.

**Freiheitsgrade ohne Masse** machen $\mathbf M_L$ singulär. Vorschlag: Meldung mit Knoten und Richtung, dazu der Hinweis auf
die vorhandene Mindestmasse. Eine statische Kondensation kommt nur, wenn sich das in der Praxis als lästig erweist.

**Kritischer Zeitschritt:** $\omega_{max}$ aus einer Vektoriteration mit $\mathbf M_L^{-1}\mathbf K$, dabei $\mathbf K$ mit der größten
Steigung jeder Feder und der Kontaktfeder. Mit Dämpfung $\Delta t_{cr} = \tfrac{2}{\omega_{max}}(\sqrt{1+\xi^2} - \xi)$, $\xi$ bei
$\omega_{max}$. d2beam zeigt $\Delta t_{cr}$ immer an und rechnet auf Wunsch automatisch mit $0{,}9\,\Delta t_{cr}$. Anhaltswerte
für einen Stab, schubstarr:

$$
\Delta t_{Dehnung} = L\,\sqrt{\frac{\mu}{EA}}, \qquad \Delta t_{Biegung} \approx \frac{2\,L^2}{22{,}7}\,\sqrt{\frac{\mu}{EI}}
$$

| IPE 300, Elementlänge | Dehnung | Biegung |
|---|---|---|
| 1,00 m | 1,9 · 10⁻⁴ s | 1,4 · 10⁻⁴ s |
| 0,50 m | 9,7 · 10⁻⁵ s | 3,4 · 10⁻⁵ s |
| 0,25 m | 4,8 · 10⁻⁵ s | 8,5 · 10⁻⁶ s |

Feine Teilung wird also teuer. Dasselbe gilt für steife Ersatzfedern (Gelenke in Bauphasen, 10⁶ · 4EI/L): Mit ihnen ist
das explizite Verfahren nicht sinnvoll, d2beam meldet dann den winzigen Zeitschritt und rechnet nicht.

## Dämpfung

- **Rayleigh:** $\mathbf C = a_0\,\mathbf M + a_1\,\mathbf K_d$. Eingabe direkt oder über zwei Frequenzen mit Dämpfungsgrad:

$$
a_1 = \frac{2\,(\xi_2\,\omega_2 - \xi_1\,\omega_1)}{\omega_2^2 - \omega_1^2}, \qquad a_0 = 2\,\xi_1\,\omega_1 - a_1\,\omega_1^2
$$

- **Einheitlich bzw. je Eigenform:** $\mathbf C = \mathbf M\,\Big(\sum_n \frac{2\,\xi_n\,\omega_n}{m_n}\,\boldsymbol\varphi_n\boldsymbol\varphi_n^T\Big)\,\mathbf M$ aus den
  berechneten Eigenformen. Damit ist der Vergleich mit dem modalen Zeitverlauf direkt möglich. Höhere Eigenformen
  bleiben ungedämpft (Hinweis).
- $\mathbf K_d$ enthält die **nichtlinearen Federn nicht**, sonst wirken in einem fließenden Gelenk Dämpfungsmomente über der
  Fließgrenze. Die Kontaktfeder ist nie in $\mathbf C$. FNA dämpft dagegen mit den Eigenformen von $\mathbf K_L$; Vergleiche mit
  FNA deshalb mit ξ = 0.
- Explizit senkt der Anteil $a_1\mathbf K_d$ den kritischen Zeitschritt stark. Hinweis, nur $a_0$ zu nehmen.

## Stoßkörper

Punktmasse $m_s$ mit einem eigenen Freiheitsgrad $y$ entlang der festen Richtung $\mathbf n = (\cos\vartheta, \sin\vartheta)$ (global,
0° = in x, 90° = nach unten in z). Mit der Verschiebung $\mathbf u_k$ des getroffenen Knotens und dem anfänglichen Abstand $g_0$
ist die Eindrückung

$$
s = y - \mathbf n^T\mathbf u_k - g_0 .
$$

$$
m_s\,\ddot y = m_s\,g\,\sin\vartheta - F(s), \qquad \text{Knoten: } +\mathbf n\,F(s), \qquad F(s) = 0 \text{ ohne Kontakt}
$$

Für das Verfahren ist das eine weitere nichtlineare Feder mit $c = 0$ und
$\mathbf b = (+1 \text{ bei } y,\; -\mathbf n \text{ beim Knoten})$; bei gedrehten Lagern wird $\mathbf n$ in die Knotenrichtungen
umgerechnet. Der Freiheitsgrad $y$ kommt hinter die Gleichungen des Tragwerks. Seine Steifigkeit ist null, deshalb gehört er
weder in die Statik noch in die Eigenwerte. Das modale Verfahren kann keinen Stoßkörper rechnen. Gravitation mit
$g = 9{,}81$ m/s² (`G_ERDE`).

**Zurückspringen und erneutes Auftreffen** ergeben sich von selbst: $F$ wird null, sobald $s$ die bleibende Eindrückung
unterschreitet.

**Stoßkennlinie** $F(s)$, nur Druck, als eigenes Federgesetz `FederStoss`:

- Erstbelastung linear mit $k$ oder als Polygon (Knautschzone weich, Fahrgastzelle steif), nach dem letzten Punkt weiter mit
  der letzten Steigung.
- Entlastung **elastisch** (auf derselben Kurve zurück) oder **plastisch** mit der Steigung $k_e$:

$$
F = \max\big(0,\; F_{max} - k_e\,(s_{max} - s)\big) \quad \text{für } s < s_{max},
\qquad s_{bl} = s_{max} - \frac{F_{max}}{k_e} .
$$

  $k_e$ muss mindestens so groß sein wie die steilste Steigung des Polygons, das prüft der Dialog.
- Linear mit $k_e$ ist die Stoßzahl gegen ein starres Hindernis ohne Gravitation $e = \sqrt{k/k_e}$. Der Dialog zeigt sie an.

Die vorhandenen Hysteresen (Masing, Takeda) passen hier nicht: Sie erzeugen bei der Umkehr Zugkräfte.

**Zeitschritt beim Stoß:** Die Kontaktdauer ist etwa $t_c = \pi\sqrt{m_{red}/k}$ mit der reduzierten Masse aus Körper und Knoten.
Solange Kontakt besteht oder im nächsten Schritt möglich ist, rechnet d2beam mit $h_K \le t_c/30$, sonst mit dem
eingegebenen Δt. Bei der Proberechnung lag die Kontaktkraft mit 27 Schritten je Kontakt um 0,2 % daneben, mit 13 Schritten um
0,9 %. Beim Polygon zählt die steilste Steigung. Wechselt $h$, wird $\mathbf K^*$ neu zerlegt; beide Zerlegungen werden behalten.

**Kontrollen von Hand** (Ausgabe neben dem Rechenergebnis):

- Starres Hindernis, linear: $F_{max} = v_0\sqrt{k\,m_s}$, Gl. (C.1) für den harten Stoß in DIN EN 1991-1-7:2010-12, Anhang C
  (am Normtext geprüft, liegt mit NA:2010-12 in `vorlagen/`). Mit $k = 300$ kN/m aus Tabelle C.1 gibt sie die Werte $F_0$ in
  Tabelle C.2 gerundet wieder, zum Beispiel 30 t mit 90 km/h: 2372 kN (Tabelle 2400), 1,5 t mit 20 km/h: 118 kN (Tabelle 120).
  Ausnahme ist die Einfahrt mit 30 t und 15 km/h: 395 kN gegen 500 kN in der Tabelle.
- Anhang C ist informativ und nach NA in Deutschland nicht verbindlich, die Stoßdynamik nach C.2 „in der Regel nur für eine
  Vorbemessung geeignet“. Das kommt als Hinweis in Dialog und Doku.
- Fall aus der Höhe $h$ auf ein leichtes, elastisches Tragwerk: $\delta = \delta_{st}\,\big(1 + \sqrt{1 + 2h/\delta_{st}}\,\big)$, wobei
  $\delta_{st}$ die Nachgiebigkeit von Tragwerk und Kontaktfeder enthält. Bei schwerem Tragwerk ist die Formel zu ungünstig.

## Energiebilanz

$$
E_{kin} + E_{Tragwerk} + E_{Federn} + E_{Dämpfung} = E_0 + W_{außen}
$$

Die Arbeiten werden je Rechenschritt mit der Trapezregel aufsummiert, $E_{Federn}$ getrennt nach gespeichert und dissipiert.
Die Restdifferenz in % der größten Energie ist die Güteanzeige: über 1 % Hinweis, über 5 % Warnung. Bei HHT-α enthält sie auch
die numerische Dämpfung.

# Eingabe

**Tab Haupt, Berechnungsart:** „statisch“, „dynamisch (modal)“ (bisher „dynamisch“), „statisch + Erdbeben“, neu
„dynamisch (Zeitintegration)“.

**Tab Dynamik** bei „dynamisch (Zeitintegration)“:

| Block | Felder |
|---|---|
| Verfahren | Newmark, HHT-α, zentrale Differenzen; α bzw. β und γ (aufklappbar „Parameter“) |
| Zeit | Δt, Dauer, Ausgabeschritt; explizit: „Δt automatisch“, Anzeige Δt_cr |
| Dämpfung | wie bisher, Rayleigh zusätzlich über f₁, ξ₁, f₂, ξ₂ |
| Anregung | wie bisher: Boden, Kraft, Ausschwingen |
| Ausgangszustand | wie bisher |
| Stoßkörper | siehe unten, ab Stufe 3 |

Anregung, Dauer, Dämpfung und Ausgangszustand sind **dieselben Daten** wie beim modalen Zeitverlauf. Man kann die
Berechnungsart umschalten und die Ergebnisse vergleichen. Der Schalter „Zeitverlauf berechnen“ entfällt hier, ebenso die
Normierung der Eigenformen und „Normalkraft (K − K_G)“ (bis Stufe 5). Anzahl der Eigenformen und Eigenwertlöser bleiben
sichtbar, wenn die Dämpfung Eigenformen braucht.

**Dialog Stoßkörper:** Vorlage (Kugel, Pkw, Lkw, eigene Werte), Masse in t, Knoten-ID, Richtung in Grad, Abstand $g_0$ in m,
Anfangsgeschwindigkeit in m/s (Anzeige auch in km/h), Gravitation ja/nein, Kennlinie mit kleinem Bild, Entlastung. Bei der
Vorlage „Kugel“ wird die Fallhöhe als $g_0$ eingegeben. Die Werte der Vorlagen Pkw und Lkw sind Lehrbeispiele und werden so
gekennzeichnet.

**Hinweise und Sperren:**

- Schichtenstab und „Materialeigenschaften nichtlinear“: Meldung, keine Rechnung. Linear elastisch geht er wie beim modalen
  Zeitverlauf.
- Stoßkörper und Bodenbeschleunigung zusammen: vorerst Meldung, weil der Körper nicht mit dem Boden verbunden ist.
- Getroffener Knoten in Stoßrichtung starr gelagert: erlaubt (starres Hindernis), die Lagerkraft enthält dann $F$.
- Δt größer als T/20 der wichtigsten Eigenform oder als der Abtastschritt der Aufzeichnung: Hinweis.
- Die nichtlinearen Federn wirken wie bei FNA nur mit „Materialeigenschaften nichtlinear“. Die Kontaktfeder wirkt immer.

**Ergebnisse:** Verschiebungen, Schnittgrößen, Hüllkurven, Abspielen und Federdiagramme wie bisher. Neu: Kontaktkraft $F(t)$,
Kennlinie $F(s)$, Weg und Geschwindigkeit des Stoßkörpers, Energien über der Zeit, Tabelle der Kontakte (Beginn, Dauer,
$F_{max}$, Impuls, Geschwindigkeit davor und danach). Die Grafik zeichnet den Stoßkörper und bewegt ihn beim Abspielen.
Lagerkräfte und Stabendgrößen kommen wie beim modalen Zeitverlauf aus $\mathbf K\,\mathbf u$, also ohne Dämpfungsanteil.

# Dateiformat

Dateiversion **13**, damit ältere Programmversionen warnen. Alte Dateien bleiben lesbar, fehlende Felder bekommen die
Vorgabe.

- `stadyn`: neuer Wert `"3"` = dynamisch (Zeitintegration).
- `zeitverlauf` bekommt zusätzlich:

```json
{
  "verfahren": "hht",
  "hht_alpha": -0.05,
  "newmark_beta": 0.25,
  "newmark_gamma": 0.5,
  "dt_auto": true,
  "dt_ausgabe": 0,
  "rayleigh_art": "koeffizienten",
  "rayleigh_f": [1.0, 10.0],
  "rayleigh_xi": [5.0, 5.0],
  "stoss": {
    "aktiv": true,
    "name": "Pkw",
    "masse": 1.5,
    "knoten": "2",
    "richtung": 0.0,
    "abstand": 0.0,
    "v0": 13.89,
    "gravitation": false,
    "kennlinie": "polygon",
    "k": 300.0,
    "punkte": [[0.1, 150], [0.6, 250], [0.9, 900]],
    "entlastung": "plastisch",
    "ke": 5000.0
  }
}
```

- `verfahren`: `"newmark"`, `"hht"` oder `"zentral"`. Beim modalen Zeitverlauf ohne Wirkung.
- `dt_auto`: gilt nur explizit. `dt_ausgabe` = 0: jeder Rechenschritt, höchstens aber 20 000 gespeicherte Zeitpunkte.
- `rayleigh_art`: `"koeffizienten"` (vorhandene Felder `rayleigh_alpha`, `rayleigh_beta`) oder `"frequenzen"`.
- `stoss` fehlt = kein Stoßkörper. Einheiten t, m, s, kN; der Punkt (0; 0) des Polygons wird nicht gespeichert.
- `zeitverlauf` wird auch dann gespeichert, wenn `stadyn` = 3 und `aktiv` = false ist.

# Aufbau im Programm

- **`stadyn` bleibt intern 1**, dazu kommt eine Variable `zeitintegration` in `rechnen_optionen.ts`. So gelten die rund 25
  Abfragen `stadyn === 1` in Grafik, PDF, Bedienfeld und Elementen weiter. Anzupassen sind nur die Stellen, die den Wert
  der Auswahl direkt lesen: `haupt_2.ts` (`tabs_sichtbarkeit`), `cad_rechnen.ts`, `dateien.ts`, `rechnen.ts`.
- **Neue Module ohne Importe aus cad oder rechnen:** `zv_direkt.ts` (Newmark/HHT-α und zentrale Differenzen als
  `Zeitintegrator`), `stoss.ts` (Eingabe, `FederStoss`, Handformeln), Komponente `dr-stosskoerper.ts`.
- `TDynSystem` erhält Dämpfungsmatrix, Parameter des Verfahrens und den Stoßkörper als zusätzliche Gleichung.
- `TDynLoesung` erhält Zeitpunkte der Ausgabe, Energien und Kontakte. Extremwerte von Federn und Kontakt sammelt das Verfahren
  in jedem Rechenschritt. Die der Stäbe kommen aus den gespeicherten Zeitpunkten; reicht das beim Stoß nicht, werden sie auch
  im Rechenschritt gebildet.
- `dyn_zeitverlauf` wird in Aufbau des Systems, Verfahren und Auswertung zerlegt. Der modale Weg liefert danach exakt dieselben
  Ergebnisse (t28, t29, t61 unverändert).
- Lange Rechnungen: Verlaufsdialog mit Abbruch wie bei der nichtlinearen Statik (bisher nicht nötig, siehe Stufe 4).

# Stufen und Tests

Alle Sollwerte kommen aus einer unabhängigen Python-Nachrechnung in `scripts/apptest/nachrechnung/`. Die Zahlen unten stammen aus
einer Proberechnung für diesen Entwurf und werden dabei noch einmal bestätigt. Grundmodell ist der Kragarm aus t28
(EI = 48000 kNm², L = 4 m, Kopfmasse 10 t, k = 2250 kN/m, ω = 15 1/s).

## Stufe 1: Newmark und HHT-α, linear

Neue Berechnungsart, Tab Dynamik, Dateiversion 13, volles System, Zerlegung, Ausgabeschritt, Dämpfung, Energiebilanz.

**Umgesetzt in V3.10.0** (`zv_direkt.ts`, Handbuch Kapitel 22). Erkenntnisse und Abweichungen:

- t66e und t66h vergleichen mit einer Python-Rechnung im Raster 0,001 s statt mit den Werten von t28: Dort fehlt der Größtwert
  zwischen den Rasterpunkten, und die Sinuslast ist nur alle 0,01 s abgetastet (0,13 % kleinere Amplitude).
- t66f braucht ein Modell mit genau einem Freiheitsgrad, sonst bestimmen Verdrehung und Längsschwingung die Grenze.
- Zusätzlich: t66h (Dämpfung je Eigenform) und t66i (Balken mit Stabmasse und Gelenk gegen den modalen Zwilling).
- Nichtlineare Federn rechnen mit der Anfangssteifigkeit, K − K_G wirkt nicht; beides steht als Hinweis in App und Doku.

| Test | Inhalt | Soll |
|---|---|---|
| t66a | Ausschwingen aus 10 mm, ξ = 0, Newmark, Δt = 0,01 s | u(1,0) = −7,412 mm (exakt −7,597) |
| t66b | dasselbe mit HHT-α, α = −0,1 | u(1,0) = −7,360 mm |
| t66c | Sprunglast 10 kN, ξ = 0, Newmark, Δt = 0,01 s | u(1,0) = 7,739 mm (exakt 7,821), max ≈ 2 · u_stat = 8,889 mm |
| t66d | Stütze mit zwei Massen aus t28d, Rayleigh, Δt = 0,001 s | wie modal, Abweichung unter 0,5 % |
| t66e | t28f mit Ausgangszustand | wie modal, Hüllkurven unter 0,5 % |
| t66f | β = 1/6, Δt = 0,22 s und 0,24 s | Grenze 0,231 s: einmal beschränkt, einmal wächst die Lösung an (Hinweis) |
| t66g | Speichern, Laden, Umschalten modal ↔ Zeitintegration | Eingaben bleiben gleich |

## Stufe 2: nichtlineare Federn

Federgelenke und Knotenfedern mit Hysterese, Ausfall und M-N-Interaktion, Newton am vollen System, Ausgangszustand nichtlinear.

**Umgesetzt in V3.11.0** (`zv_direkt.ts`, Klasse `TFederSatz` in `zv_integration.ts` gemeinsam mit FNA, Handbuch 22.7).
Erkenntnisse und Abweichungen:

- K* bleibt konstant (Federn mit c in K). Newton läuft exakt reduziert auf die Federverformungen, s = ŝ − H·r mit
  H = (1+α)·BᵀK*⁻¹B, dieselbe Gleichung wie bei FNA. Konvergiert ein Schritt nicht, wird er bis Δt/64 geteilt.
- Rayleigh: nichtlineare Federn zählen bei βK nicht mit, die ausgegebenen Dämpfungsgrade sind daraus berechnet.
- Bei Newmark ¼, ½ geht die Energiebilanz auch nichtlinear konstruktionsbedingt auf, sie ist also kein Genauigkeitsnachweis.
- Sollwerte im Lastraster 0,001 s gerechnet: Im Raster 0,005 s ist der Halbsinus um 0,05 % kleiner.
- Zusätzlich: t67h (HHT-α, Ausgabe in jedem 20. Schritt), t67i (Kopffeder mit Ausfall, Handrechnung), t67j (Rahmen mit vier
  Federgelenken gegen FNA). In t67j stimmen u, Gelenkmomente und E_hyst, die Lagerkraft Az' enthält ungedämpfte
  Längsschwingungen der Stützen und nähert sich nur langsam (Δt = 0,0002 s: 10 %, 0,00005 s: 3 %, 0,000025 s: 1,2 %).

| Test | Inhalt | Soll |
|---|---|---|
| t67a | Kragarm mit Fließgelenk (t29a), ξ = 0 | wie FNA und Python, unter 0,5 % |
| t67b | dasselbe, Feder bleibt elastisch (t29b) | wie Stufe 1 |
| t67c | Knotenfeder statt Federgelenk (t29c) | wie t67a |
| t67d | Ausgangszustand plastisch, Masing (t29d) | wie FNA |
| t67e | M-N-Interaktion mit N(t) (t29g) | wie FNA |
| t67f | ξ = 5 %, Fließgelenk | Gelenkmoment nie über M_y |
| t67g | Schichtenstab und „nichtlinear“ | Meldung, keine Ergebnisse |

## Stufe 3: Stoßkörper

Zuerst Rechnung und Tabellen, danach Dialog mit Vorlagen, Bild und Abspielen, zuletzt PDF und Kurzdoku.

**Umgesetzt in V3.12.0** (`stoss.ts`, `dr-stosskoerper.ts`, `TKontaktverlauf` in `zv_direkt.ts`, Handbuch 22.8). Erkenntnisse
und Abweichungen:

- Der Körper ist eine zusätzliche Gleichung hinter dem Tragwerk, der Kontakt die letzte Feder mit c = 0. Er läuft damit durch
  denselben reduzierten Newton wie die Federn aus Stufe 2.
- Bei Kontakt wird Δt in gleiche Teile von höchstens t_c/30 geteilt (t_c aus m_red, mindestens m_s/100). F_max liegt dann um
  0,1 bis 0,2 % unter dem Sollwert. Kontaktdaten kommen aus allen Schritten, Schnittgrößen nur aus den gespeicherten.
- Der Hinweis auf ein zu großes Δt richtet sich nach dem stärksten Kontakt. Bei fast masselosem Knoten gibt es sonst viele sehr
  kurze Kontakte, die nicht maßgebend sind.
- Die Energie des Kontakts kommt exakt aus der Kennlinie, die Bilanz ist hier also ein echter Gütenachweis.
- t68h: Der zweite Kontakt hängt empfindlich vom ersten ab. Mit Δt = 0,0005 s weicht F_max um 2,5 % ab, mit 0,0001 s um
  0,3 %. Die Masse der Stäbe ist in d2beam Wichte/10, die Nachrechnung muss das ebenso ansetzen.
- Zusätzlich: t68i2 (Knoten fehlt), t68i3 (modal gerechnet, Hinweis), t68j (schräger Stoß), t68j2 (schräg auf ein Lager),
  t68k (mit Fließgelenk).

| Test | Inhalt | Soll |
|---|---|---|
| t68a | Kugel 0,1 t, Fall 1 m auf starres Lager, k = 1000 kN/m, elastisch | F_max = 45,29 kN, springt auf 1,00 m zurück |
| t68b | dasselbe, plastisch mit k_e = 4000 kN/m | Scheitel 0,216 m über dem ersten Berührpunkt |
| t68c | Kugel 0,1 t, Fall 0,5 m auf Masse 1 t mit k = 2250 kN/m, Kontakt 20 000 kN/m | erster Stoß F_max = 134,5 kN, u_max = 12,11 mm bis t = 0,45 s |
| t68d | Kugel auf fast masseloses Tragwerk (Masse 10⁻⁴ t) | u_max = 20,2 mm nach Stoßfaktor, Abweichung unter 2 % |
| t68e | Pkw 1,5 t, 50 km/h, gegen starres Hindernis, k = 300 kN/m linear | F_max = 294,6 kN, s_max = 0,982 m |
| t68f | Pkw mit Polygon wie oben, k_e = 5000 kN/m, starr | F_max = 472,9 kN, s_max = 0,703 m, Rückprall 5,46 m/s |
| t68g | derselbe Pkw gegen den Kragarm mit 10 t | F_max = 386,4 kN, u_max = 153,5 mm |
| t68h | Träger auf Eigengewicht als Ausgangszustand, Kugel in Feldmitte, zwei Kontakte | gegen Python, Energiebilanz unter 1 % |
| t68i | Stoßkörper und Bodenbeschleunigung | Meldung |

## Stufe 4: zentrale Differenzen

**Umgesetzt in V3.13.0** (`DirekteIntegration` und `kritischer_zeitschritt` in `zv_direkt.ts`, `massen_konzentriert` in
`element.ts`, `zv_explizit` in `rechnen.ts`, Handbuch 22.11). Erkenntnisse und Abweichungen:

- Implizit und explizit teilen sich Anfangswerte, Federn, Stoßkörper, Energien und Ausgabe, verschieden ist nur der einzelne
  Schritt. Die Klasse heißt deshalb nicht mehr `NewmarkHHT`, sondern `DirekteIntegration`.
- Δt_cr entscheidet eine Zerlegung: stabil, solange 4M − h²K − 2hC positiv definit ist. Das gilt auch für beliebiges C und liegt auf der
  sicheren Seite, die Vektoriteration allein unterschätzt ω_max etwas. Jede Feder liefert dafür ihre steilste Steigung
  (`steilste()` im `Federgesetz`).
- „Δt automatisch“ nimmt 0,9 Δt_cr, höchstens aber T₁/20. Beim Einmassenschwinger wären 0,9 Δt_cr sonst nur T/3,5.
- Bei Kontakt bleibt die Teilung auf t_c/30, die zentralen Differenzen laufen dann mit wechselnder Schrittweite.
- Energiebilanz mit ½ v(n−½)ᵀ M v(n+½): geht linear genau auf, bis auf Rundung. Mit ½ vᵀMv zum Zeitpunkt n schwankt sie um (ωh)²/4.
- Konzentriert werden auch die Lasten aus der Bodenbeschleunigung. Bei 6 Elementen je Feld fehlen dadurch rund 2 % der Durchbiegung, bei
  10 Elementen 0,6 %.
- Die Kopplung von Längs- und Querbewegung bei exzentrischer Masse (Schichtenstab, Bezugsachse nicht im Schwerpunkt) entfällt in M_L.
- Federgelenke ohne Stabmasse haben eine Verdrehung ohne Masse. Dafür reicht die Mindestmasse von 1 kg (t69h).
- **Kein Verlaufsdialog mit Abbruch:** 750 000 Schritte dauern am Rechner etwa 10 s, die Grenze liegt bei 1 000 000 Schritten.
- Zusätzlich: t69a2 (gedämpft), t69a3 (Δt automatisch), t69e2 (zu viele Zeitschritte), t69f3 (Rayleigh mit β), t69g (Bodenbeschleunigung),
  t69h (Fließgelenk), t69i (Rahmen mit starren Enden, Gelenk, Fachwerkstab), t69j (Schichtenstab linear).

| Test | Inhalt | Soll |
|---|---|---|
| t69a | t66a explizit, Δt = 0,01 s | Periodenfehler −0,09 % |
| t69b | Einfeldträger IPE 300 mit 8 Elementen, Δt_cr | gegen Python (ω_max des Gesamtsystems) |
| t69c | Δt = 1,05 · Δt_cr | Meldung, keine Rechnung |
| t69d | t68c und t68g explizit | wie implizit, unter 1 % |
| t69e | Freiheitsgrad ohne Masse | Meldung mit Knoten und Richtung |
| t69f | konzentrierte gegen konsistente Massen, 8 Elemente | erste Eigenfrequenz unter 1 % Unterschied |

## Stufe 5: P-Δ mit N(t) und starre Lager mit Ausfall (erledigt, V3.16.0)

Umgesetzt in `zv_pdelta.ts` und `zv_direkt.ts`, Tests t70a–e, Handbuch 22.12. Abweichungen vom Entwurf:

- K enthält K_G mit der Normalkraft des Ausgangszustands, nur die Änderung von N wirkt als Kraft p, je Zeitschritt mit festem K* iteriert.
- Die steife Lagerfeder war implizit **nicht** unkritisch: Hat der Lagerknoten Masse, gewann das System beim Aufsetzen Energie
  (Differenz 44 %). Deshalb rechnet `aufsetzen` in `zv_direkt.ts` einen plastischen Stoß, der Verlust zählt zu Ehyst des Lagers.
  Knotenfedern mit Ausfall rechnen ohne diesen Stoß; sehr steife brauchen ein kleines Δt, sonst warnt die Energiebilanz.
- Zentrale Differenzen: P-Δ mit N(t) geht, starre Lager bleiben starr (Hinweis).
- Auswahl `dyn_N_verlauf` ('veraenderlich' | 'konstant') im Tab Dynamik, nur bei der Zeitintegration sichtbar.

$\mathbf f(\mathbf u)$ bekommt den Anteil $-\mathbf K_G(N(t))\,\mathbf u$ mit der Normalkraft des aktuellen Schritts, nur Druck wie bisher. Starre Lager mit
Ausfall gehen als steife Feder mit Ausfall ein, implizit ist das unkritisch.

| Test | Inhalt | Soll |
|---|---|---|
| t70a | Kragstütze mit konstantem P = 1000 kN | wie K − K_G (t61), k = 2000 kN/m |
| t70b | P schwankt durch vertikale Bodenbeschleunigung | gegen Python |
| t70c | Fließgelenk mit P-Δ, Stütze driftet | gegen Python und FNA mit konstantem N |
| t70d | Rahmen hebt am Lager ab und setzt wieder auf | gegen Python, keine Zugkraft im Lager |

## Stufe 6: Schichtenstab mit zyklischem Material

Eigener Entwurf nötig: Stahl mit Verfestigung und Bauschinger-Effekt (z. B. Menegotto-Pinto), Beton mit Entlastung und
bleibender Stauchung, Zugast mit Rissgedächtnis. Zuerst statisch zyklisch prüfen, dann dynamisch. Die Schnittgrößen sind dann
nicht mehr linear in $\mathbf u$ und müssen je Zeitpunkt gespeichert werden.

# Dokumentation

Theorie-Handbuch: Kapitel 22 „Dynamik: Zeitintegration“ ab Stufe 1, ab Stufe 3 mit Stoß. Kurzdoku deutsch, englisch und französisch je Stufe.
Tutorial „Stoß“ mit Kugel auf Balken und Anprall an eine Stütze: fertig, `doku/tutorial_stoss`.

# Vom Nutzer bestätigt (23. Dezember 2026)

1. **Vorgaben:** neue Rechnungen starten mit HHT-α und α = −0,05. Linear ist der Unterschied zu Newmark klein, beim Stoß beruhigt
   es die hohen Frequenzen.
2. **Dämpfung:** nichtlineare Federn bleiben aus dem steifigkeitsproportionalen Anteil heraus. Vergleiche mit FNA dann nur mit ξ = 0.
3. **Stoß und Erdbeben gleichzeitig** wird vorerst abgewiesen.
4. **Umbenennung** von „dynamisch“ in „dynamisch (modal)“.
