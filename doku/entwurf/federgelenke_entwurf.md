---
title: "Entwurf: Federgelenke in d2beam"
subtitle: "Stand 4. Dezember 2026 – Entscheidungen eingearbeitet, noch nichts gecodet"
lang: de
---

# Ziel und Randbedingungen

An jedem Stabende soll jede der drei Freigaben (N, V, M) nicht nur „starr“ oder „Gelenk“ sein, sondern auch eine
**Feder** mit einer Kennlinie. Die Kennlinie soll sein können:

1. linear elastisch ($c$),
2. elastisch-ideal-plastisch ($c$, Fließgrenze, ggf. unterschiedlich für $+$ und $-$),
3. polygonal nach Eingabe des Nutzers,
4. später mit Hysterese (nichtlineare Dynamik).

Dabei im Auge behalten (siehe Memory „Ausbauziele“):

- inkrementelle Laststeigerung, Traglastfaktor, später Pushover nach EC 8,
- später Bauzustände (Ergebnisse und Federzustände werden an die nächste Phase weitergegeben),
- weitere Elemente mit höherwertigen Ansätzen und inneren Knoten,
- Zeitverlauf linear modal (Nigam-Jennings), nichtlinear später als Fast Nonlinear Analysis (FNA).

Die Theorie steht im Chat vom 3. Dezember 2026
(`doku/theorie/ausgabe/Chat_Federgelenke_Fliessgelenke_2026-12-03.pdf`), die Nachrechnungen in
`doku/theorie/sympy/federgelenk_*.py` und `fliessgelenk.py`.

# Mechanik in einem Satz

Ein Federgelenk ist ein **Gelenk wie heute** (zusätzlicher Freiheitsgrad $\Delta_G$, Zeile von $\mathbf T_U$
ersetzt) **plus eine Feder** zwischen $\Delta_G$ und der ursprünglichen Zeile $\mathbf r_i^T$ von
$\mathbf S\mathbf T$:

$$
s = \Delta_G - \mathbf r_i^T\boldsymbol\Delta = \mathbf b^T\boldsymbol\Delta_{\text{Stab}}, \qquad
\text{Beitrag zu } \mathbf K:\; c_T\,\mathbf b\,\mathbf b^T, \qquad
\text{Beitrag zu } \mathbf R_{\text{innen}}:\; F_F(s)\,\mathbf b .
$$

$\mathbf r_i$ je Freigabe am Stabanfang (am Stabende entsprechend mit $\vartheta_e$ und $+\ell_e$):

| Freigabe | $\mathbf r_i^T$ (Spalten $U_a, W_a, \Phi_a$) |
|---|---|
| N | $[\cos(\alpha+\vartheta_a),\ \sin(\alpha+\vartheta_a),\ 0]$ |
| V | $[-\sin(\alpha+\vartheta_a),\ \cos(\alpha+\vartheta_a),\ -\ell_a]$ |
| M | $[0,\ 0,\ 1]$ |

Unverändert bleiben: $\mathbf T_U$ (`transU`), `TfG2L`, die Zustandslinien, $\mathbf k_\sigma$ und die
Massenmatrix des Stabes. Die Feder hat keine Länge und keine Masse.

# Architektur

## Die Feder als eigenes Element

**Vorschlag:** Jede Feder wird ein eigenes, kleines Element `CGelenkfeder` in der Liste `el[]`, so wie heute
`CSpring` (Knotenfeder) und `CKoppelfeder`. Der Stab selbst ändert sich nicht: Er hat an dieser Stelle einfach ein
Gelenk.

Das Federelement kennt:

- die Gleichungsnummern der drei Knotenfreiheitsgrade des Stabendes und des Gelenkfreiheitsgrades
  (`lm` mit 4 Einträgen, aus dem `lm` des Stabes übernommen),
- den Vektor $\mathbf b$ (4 Einträge: $-\mathbf r_i$ und $1$),
- ein Federgesetz (nächster Abschnitt).

Vorteile:

- `timoshenko_beam.ts` bleibt bis auf das Anlegen der Federn unberührt. Ein späteres Element mit inneren Knoten
  bekommt seine Federn genauso, es muss nur $\mathbf r_i$ und die Nummer von $\Delta_G$ liefern.
- Zusammenbau, Iteration und Ausgabe laufen über dieselben Methoden wie bei allen Elementen
  (`berechneElementsteifigkeitsmatrix`, `addiereElementsteifigkeitmatrix`, `berechneInterneKraefte`,
  `reset_element`, `berechneElementlasten`).
- Für FNA später sind die nichtlinearen Teile sauber getrennt: Es sind genau die Federelemente.

**Umsetzung in Stufe 1 (abweichend vom Vorschlag):** Die Feder steckt im Stabelement selbst. `CTimoshenko_beam`
hat eine Liste `gelenkfedern` mit je Federgelenk der Freigabe $i$, dem Namen der Kennlinie, dem Vektor $\mathbf b$
(Länge `neqeG`, im globalen System), dem Federgesetz und der Federverformung $s$. Der Stab addiert
$c_T\,\mathbf b\,\mathbf b^T$ zu `estiffG` und bei vorgegebener Knotenverformung (Lastart 8) $c\,\mathbf b\,
(\mathbf b^T\mathbf d_0)$ zu `el_r`. Ausgabe über `get_gelenkfeder_werte()`.

Grund: kein Eingriff in die Elementzählung und in `el[]` (Indizes für Ausgabe, Grafik, Elementnamen, Knotenfedern,
Koppelfedern). Damit funktionieren Th. II. O., Knicken und Dynamik ohne weitere Änderungen, weil die Feder in
`estiffG` enthalten ist. Die Schnittstelle `Federgesetz` ist dieselbe; für Stufe 2 (Kraft $F(s)\,\mathbf b$ in
den inneren Kräften) und für FNA lassen sich die Federn über `gelenkfedern` aller Stäbe genauso einsammeln. Ein
späteres Element mit inneren Knoten bekommt dieselbe Liste.

**Vorzeichen (festgelegt mit Stufe 2):** Die Kennlinie beschreibt die Schnittgröße am Gelenk nach Konvention I
(wie in den Zustandslinien) über der Federverformung mit demselben Vorzeichen, an Stabanfang und Stabende gleich.
$F_{y+}$ gilt also für positive, $F_{y-}$ für negative Schnittgrößen, z. B. Stahlbeton mit unterschiedlicher
Bewehrung oben und unten. Im Element wird das mit $\sigma = +1$ (Anfang) bzw. $-1$ (Ende) umgesetzt:
$F = \sigma\,F_K(\sigma s)$, $c_T = F_K'(\sigma s)$. Die Ausgabe zeigt $F_F$ und $s$ ebenfalls in diesem Sinn
(am Stabende hat sich das Vorzeichen gegenüber der ersten Fassung von Stufe 1 umgedreht).

**Umsetzung Stufe 4:** `kombination_nl.ts` (Daten je Kombination, Kette, Abgleich beim Löschen/Einfügen von
Zeilen der Kombinationstabelle), `dr-kombination-nl.ts` (Liste unter der Kombinationstabelle, je Kombination ein
Knopf mit Dialog: Ausgangszustand, voll in $n$ Schritten oder steigern mit $\Delta\lambda$, $\lambda_{max}$,
Kontrollknoten-ID, Richtung). In `nonlinear()` (`rechnen.ts`) ist die Newton-Iteration eine eigene Funktion
`iteriere()`; die Zeile `kombiTabelle[iKomb - 1]` enthält dabei die wirksamen Faktoren des Schritts
($\mathbf f_{fest} + \lambda\,\mathbf f_{eigen}$), so rechnen Elemente und Lastvektor unverändert. Nach der Rechnung
bleiben dort die wirksamen Faktoren des Endzustands stehen (für Grafik und Ausgabe), die Eingabe steht in
`kombiTabelle_eingabe`. `laststeigerung_rechnen()` führt die Schritte, ruft nach jedem konvergierten Schritt
`bestaetigen_schritt()` aller Elemente, halbiert $\Delta\lambda$ bis $\Delta\lambda/64$ und stellt bei Abbruch den
letzten konvergierten Stand wieder her. Ereignisse = geänderte Zustände der nichtlinearen Federn
(`feder_zustaende()`). Th. II. O.: Schiefstellung im ersten Iterationsschritt bei der Gesamtlast der Kette, danach
unbelastet neu beginnen; Stabvorverformungen ebenfalls mit den Faktoren der Gesamtlast. Polygon: Versagen wird mit
`bestaetigen()` festgehalten. Kombinationen ohne Angaben (unbelastet, voll, 1 Schritt) rechnen wie bisher.
Ausgabe: Tabelle „Laststeigerung“ (Schritt, Kombination, $\lambda$, Kontrollverschiebung, Ereignisse),
Traglastfaktor und Last-Verformungs-Kurve (SVG im Protokoll, Linien im PDF). App-Test t23.

**Umsetzung Stufe 4a:** Aufbringen „Wegsteuerung“ im Dialog mit Zielverschiebung (Gesamtwert in mm bzw. mrad),
Anzahl Schritte und Pflichtangabe Kontrollknoten. Statt der zwei Lösungen nach Batoz-Dhatt wird das erweiterte
System
$\begin{bmatrix}\mathbf K_T & -\mathbf R_{\text{eigen}}\\ \mathbf e_k^T & 0\end{bmatrix}
\begin{bmatrix}\delta\mathbf u\\ \delta\lambda\end{bmatrix} =
\begin{bmatrix}\mathbf R - \mathbf R_{\text{innen}}\\ u_{\text{Ziel}} - u_k\end{bmatrix}$
mit `gauss()` (Pivotsuche) gelöst; es bleibt auch dann regulär, wenn $\mathbf K_T$ auf einem Plateau (kinematische
Kette) singulär ist, solange sich die Kontrollverschiebung im Mechanismus bewegt. $\mathbf R_{\text{eigen}}$ ist der
Lastvektor mit den Faktoren der Kombination (ohne Vorverformung, vorgegebene Verschiebungen gestrichen), die Zeile
`kombiTabelle[iKomb - 1]` wird nach jeder Iteration auf $\mathbf f_{fest} + \lambda\,\mathbf f_{eigen}$ gesetzt.
Die Kontrollverschiebung geht in $n$ gleichen Schritten vom Wert am Ende des Ausgangszustands auf das Ziel.
Bei Wegsteuerung nimmt `FederPolygon` auf fallenden Ästen die echte (negative) Tangente statt der Sekante
(`set_wegsteuerung()`). Für Last- und Wegsteuerung gilt jetzt: nach dem Halbieren wird die Schrittweite nach zwei
konvergierten Schritten wieder verdoppelt (höchstens bis zum Eingabewert). Ausgabe: „Zielverschiebung erreicht“
mit $\lambda$ am Ende und Höchstwert $\lambda$ der Schritte mit Kontrollverschiebung; Kurve wie bei Steigerung.
App-Test t24 (fallender Ast am Kragarm, Plateau beim eingespannten Träger und beim Rahmen in der Kette).

**Umsetzung Stufe 5a (Hysterese):** Polygon-Kennlinien haben die Auswahl „Entlastung“ (`hysterese`, fehlt = elastisch):
- *elastisch*: wie bisher auf derselben Kurve zurück, keine Energiedissipation.
- *Masing* (`FederMasing`): Nach einer Umkehr bei $(s_r, F_r)$ gilt $F = F_r + 2\,F_R\big((s - s_r)/2\big)$ mit der
  Erstbelastungskurve $F_R$ (für $s < s_r$ deren negativer Ast). Gedächtnis: Erreicht ein Ast den Umkehrpunkt, an dem
  der vorige Ast begann, ist die innere Schleife geschlossen, es geht auf dem älteren Ast weiter. Der erste Ast geht auf
  der Gegenseite wieder ins Rückgrat über, frühestens beim Spiegelpunkt des Umkehrpunkts bzw. bei der bisher größten
  Verformung dieser Seite (bei unsymmetrischem Polygon näherungsweise). Braucht einen negativen Ast. Ein elastisch-ideal
  plastisches Polygon ergibt genau die Schleife des Typs elastisch-plastisch.
- *Takeda* (`FederTakeda`, vereinfacht): Entlastung geradlinig mit $k_u = k_0\,(s_y/s_{max})^\alpha$ ($k_0$, $s_y$: erster
  Punkt mit $F \ne 0$ dieser Seite; $s_{max}$ bisher größte Verformung dieser Seite auf dem Rückgrat) bis $F = 0$, dann
  geradlinig zum größten bisher erreichten Rückgratpunkt der Gegenseite (anfangs deren erster Punkt), dahinter auf dem
  Rückgrat. Umkehr während der Entlastung: auf der Entlastungsgeraden zurück, am Umkehrpunkt auf dem vorherigen Ast
  weiter. Ohne Ast auf einer Seite bleibt die Feder dort schlaff. $\alpha$ im Dialog (Standard 0,4).
Der Zustand ändert sich nur in `bestaetigen()`; Zustände „Entlastung“ und „Wiederbelastung“ erscheinen als Ereignisse.

**Umsetzung Stufe 5b (zyklischer Pushover):** Aufbringen „zyklisch“ mit einer Liste von Zielverschiebungen (Gesamtwerte,
durch ; getrennt, `zyklus`), jeder Abschnitt in $n$ Schritten mit der Wegsteuerung aus 4a; $\lambda$ läuft weiter und darf
negativ werden. Ausgabe wie bei der Wegsteuerung, dazu der Kleinstwert von $\lambda$. Die Kurve zeigt die
Hystereseschleifen; der Schiebe-Cursor läuft entlang der Kurve (Bogenlänge), also auch durch die Schleifen.

**Kurve im Tab Ergebnisse:** Für die gewählte Kombination steht die Last-Verformungs-Kurve in einem Kasten unten
rechts über der Grafik (mit den Ergebniszeilen), abschaltbar im Bedienfeld („Last-Verformungs-Kurve“, nur bei
nichtlinearer Rechnung sichtbar). Der Kasten liegt über Bedienfeld und Knöpfen und lässt sich überall außer auf der
Kurve verschieben (Kopfzeile und Ergebniszeilen). Die Lage wird relativ zum freien Platz gespeichert, sie bleibt beim
Wechsel der Kombination und beim Drehen des Geräts erhalten. Mit der Maus zeigen die Punkte beim Darüberfahren sofort
(eigener Tooltip, Fangweite 16 px) Schritt, $\lambda$, Kontrollverschiebung und Ereignisse. Mit Finger oder Stift
gibt es stattdessen einen Schiebe-Cursor: Eine senkrechte Linie steht auf einem Kurvenpunkt, Wischen irgendwo über
der Kurve schiebt sie um den Fingerweg (wie ein Touchpad, auch am Rand erreicht man alle Punkte), Antippen setzt sie
auf den nächsten Punkt; die Werte stehen über der Kurve, nicht unter dem Finger. Der Endzustand ist rot, der Höchstwert ist an beiden Achsen gestrichelt
markiert und an der Verschiebungsachse beschriftet. Das SVG erzeugt `kurve_svg()` in
`ausgabe.ts` für Ausdruck und Grafik gemeinsam; gezeigt wird die Kurve, sobald die letzte Kombination der Kette
mehr als einen Schritt hat (auch „voll in $n$ Schritten“).

**Umsetzung Stufe 3a:** Knotenfedern (`CSpring`, `feder.ts`) haben je Richtung $x'$, $z'$, $\varphi$ ein
Federgesetz. Eingabe im Lagerdialog: wahlweise eine Kennlinie (für $x'$, $z'$ Art N oder V, für $\varphi$ Art M; deren
$c$ ersetzt $k$) und die Richtung, in der die Feder ausfällt (wirkt immer, $u < 0$, $u > 0$; für $z'$ heißt $w < 0$
Abheben nach oben). Gespeichert in `TCAD_Lager.node.feder[3]` und `node.ausfall[3]` (fehlt in älteren Dateien =
linear, wirkt immer). Der Ausfall ist ein Wrapper `FederAusfall` um das innere Federgesetz: auf der Ausfallseite
$F = 0$ und $c_T = 0$, bei $s = 0$ wirksam (erste Iteration = lineare Lösung). Vorzeichen: $s$ = Verschiebung bzw.
Verdrehung des Knotens im Lagerkoordinatensystem, $F$ = Kraft in der Feder mit demselben Vorzeichen (bei einem
Auflager von unten ist $w > 0$ Druck). Nichtlinear nur bei „Materialeigenschaften nichtlinear“, sonst linear mit
Hinweis. `CSpring` rechnet die Tangente in `berechneElementsteifigkeitsmatrix(iter)` und die Kraft $F(s)$ in
`berechneInterneKraefte`, $s$ mit den vorgegebenen Knotenverformungen der Kombination. Ausgabe: Tabelle
„Knotenfedern nichtlinear“ (Richtung, Kennlinie, Ausfall, $c$, $F_F$, $s$, Zustand), im Eingabeprotokoll eine Zeile je
Knoten. App-Test t22.

**Starre Lager mit Ausfall** (5. Dezember 2026): Im Lagerdialog lässt sich auch für eine starre Richtung „fällt aus
bei“ wählen. Bei „Materialeigenschaften nichtlinear“ wird diese Richtung frei und bekommt intern eine lineare Feder
mit Ausfall (`node.starr_aus`, `calc_neq_and_springs`). Ihre Steifigkeit ist $10^6$-mal die größte Diagonale der
Elementsteifigkeiten (`CSpring.setze_starr_steifigkeit`), die Verschiebung im wirksamen Lager ist damit praktisch
null. Eine vorgegebene Knotenverformung in dieser Richtung verschiebt den Fußpunkt der Feder ($s = u - u_0$), nicht
den Knoten: Der Träger kann vom gesetzten Lager abheben. Die Kraft erscheint als Lagerreaktion (nicht bei den
Federkräften), in „Knotenfedern nichtlinear“ steht „starr“ statt $c$. Linear, Knicken und Dynamik: starr wie
bisher, mit Hinweis. App-Test t26 (Abheben, Setzung, Laststeigerung, linear).

**Umsetzung Stufe 3:** `FederPolygon` in `federkennlinien.ts`, Punkte $(s, F)$ in m bzw. rad (Dialog in mm bzw.
mrad), Ursprung immer dabei, Spiegeln oder eigener negativer Ast, ohne negativen Ast $F = 0$ für $s < 0$ (Feder nur
in einer Richtung). Nach dem letzten Punkt: konstant, letzte Steigung weiter, Versagen. Entlastung auf derselben
Kurve, Versagen wird noch nicht festgehalten (erst mit `bestaetigen()` in Stufe 4). Tangente für Newton: Steigung,
wenn positiv; im Spiel ($F = 0$ vor dem ersten Punkt mit $F \ne 0$) die Sekante zu diesem Punkt; bei fallenden Ästen
die Sekante $F/s$; waagerechte Äste mit $F \ne 0$, Versagen und fehlender Ast 0. $c$ für die lineare Rechnung ist
die Sekante zum ersten Punkt mit $F \ne 0$. Zustand in der Ausgabe: Ast $k$ (negativ: Ast $-k$), nach letztem
Punkt, ausgefallen, ohne Ast. M-N-Interaktion zusätzlich als Polygon $(N, \eta)$, außerhalb $\eta = 0$. Dialog mit
Punkttabelle und Vorschau der Kennlinie.

**Umsetzung Stufe 2a:** `eta_interaktion()` und `setze_normalkraft()` in `FederElastoPlastisch` (nur Momentenfedern,
Rechteck und I-Profil, $N_{pl}$ für Zug und Druck getrennt). Die Normalkraft am Gelenk wird in
`berechneInterneKraefte` vor der Federkraft aus demselben Iterationsschritt bestimmt (die Korrektur $dF\,\mathbf b$
einer Momenten- oder Querkraftfeder ändert $N$ nicht); in der Tangente bleibt $N$ fest. Ausgabe zusätzlich die
wirksame Fließgrenze $F_y$ und $N$. Polygon $\eta(N)$ für Stahlbeton folgt mit dem Polygon-Editor (Stufe 3).

**Umsetzung Stufe 2:** `FederElastoPlastisch` in `federkennlinien.ts`. In `berechneInterneKraefte` wird bei
nichtlinearen Federn der Anteil $c_T\,\mathbf b\,\mathbf b^T\mathbf u$ aus `estiffG` durch $F(s)\,\mathbf b$
ersetzt, mit $s = \mathbf b^T\mathbf u + \sum \text{Faktor}\cdot\mathbf b^T\mathbf d_0$ (vorgegebene
Knotenverformungen der Kombination; bei nichtlinearen Federn nicht in `el_r`). Bei „Materialeigenschaften linear“
wird jede Kennlinie mit $c$ gerechnet, mit Hinweis im Protokoll. Ausgabe zusätzlich $s_{pl}$ und Zustand.

## Federgesetz als austauschbares Objekt mit Zustand

Das Federelement rechnet nur mit $s$. Kraft und Tangente liefert ein Federgesetz. Skizze der Schnittstelle (kein
fertiger Code):

```typescript
interface Federgesetz {
    kraft(s: number): number          // F_F(s) beim aktuellen Iterationsstand
    tangente(s: number): number       // c_T(s) für K
    bestaetigen(s: number): void      // Ende eines Last- oder Zeitschritts: Zustand übernehmen
    zuruecksetzen(): void             // Iteration verwerfen: zum letzten bestätigten Zustand
    anfangszustand(): void            // neue Kombination / neue Rechnung
    ist_plastisch(): boolean          // für Ausgabe und Grafik
    ist_ausgefallen(): boolean        // Bruch nach dem letzten Polygonpunkt, Zugausfall
    knickstellen?(): number[]         // optional: s-Werte der Ecken (Schrittteilung bei Polygonen)
    setze_normalkraft?(N: number): void  // optional: M-N-Interaktion, vor kraft()/tangente() gerufen
}
```

Geplante Klassen:

| Klasse | Parameter | Zustand |
|---|---|---|
| `FederLinear` | $c$ | keiner |
| `FederElastoPlastisch` | $c$, $F_{y+}$, $F_{y-}$ (unsymmetrisch), optional M-N-Interaktion | plastische Verformung $s_{pl}$ |
| `FederPolygon` | Punkte $(s_k, F_k)$, Spiegelung, Verhalten nach dem letzten Punkt, bei Entlastung | je nach Hysteresemodell |
| später `FederHysterese…` | z. B. Masing, Takeda | Umkehrpunkte |

### Elastisch-plastisch: unsymmetrisch

Fließgrenzen für positive und negative Richtung getrennt, $F_{y+} > 0$ und $F_{y-} < 0$ (z. B. Stahlbeton mit
unterschiedlicher Bewehrung oben und unten). Die symmetrische Feder ist der Sonderfall $F_{y-} = -F_{y+}$ und wird im
Dialog mit einem Haken „symmetrisch“ eingegeben.

### M-N-Interaktion

Für Momentenfedern ist vorgesehen, dass die Fließmomente von der Normalkraft im Stab abhängen:
$M_{y\pm} = M_{y\pm}^0 \cdot \eta(N)$. Das Federelement holt dazu vor jeder Iteration die Normalkraft $N$ des
angeschlossenen Stabes an diesem Ende (aus dem letzten Iterationsstand, explizit, ohne Ableitung nach $N$ in der
Tangente) und gibt sie mit `setze_normalkraft` an das Federgesetz. Auswahl für $\eta(N)$:

- keine Interaktion ($\eta = 1$),
- Rechteckquerschnitt: $\eta = 1 - (N/N_{pl})^2$,
- I-Querschnitt (Näherung): $\eta = \min\{1;\ 1{,}11\,(1 - |N|/N_{pl})\}$,
- Polygon $\eta(N)$ nach Eingabe, mit getrennten $N_{pl}$ für Zug und Druck (Stahlbeton).

Ist $|N| \ge N_{pl}$, ist $\eta = 0$. Die Interaktion betrifft nur die Fließgrenze, die elastische Steigung $c$ bleibt.
Bei Entlastung (fallendes $\eta$ bei bereits plastischem Gelenk) wird die Kraft auf die neue Fließgrenze
zurückgesetzt. In der ersten Stufe wird die Interaktion nur vorgesehen (Parameter im Dateiformat, Schnittstelle),
eingebaut wird sie mit Stufe 2 oder danach.

### Polygon

- **Beliebige Punkte** $(s_k, F_k)$, nach $s$ sortiert. Das Polygon muss nicht monoton sein (Entfestigung) und darf
  mit einem waagerechten Ast beginnen, also $F = 0$ für kleine $s$ (Spiel, Lose, Schlupf). Der Ursprung $(0, 0)$
  gehört immer dazu.
- **Negativer Ast:** entweder eigene Punkte mit $s < 0$ oder „am Ursprung spiegeln“ ($F(-s) = -F(s)$).
- **Nach dem letzten Punkt** (je Richtung) wird im Dialog abgefragt:
  - waagerecht weiter ($F$ konstant),
  - letzte Steigung weiter (lineare Verlängerung),
  - Versagen: Feder fällt aus ($F = 0$, $c_T = 0$, `ist_ausgefallen()`, Meldung in der Ausgabe).
- **Entlastung:** in Stufe 3 elastisch nichtlinear (zurück auf demselben Polygon). Hysterese folgt in Stufe 5.

**Folgen für die Rechnung:**

- *Tangente null am Anfang* (waagerechter Ast, Spiel): Mit $c_T = 0$ wird die Gesamtsteifigkeitsmatrix im ersten
  Iterationsschritt evtl. singulär. Abhilfe: Im ersten Schritt die Steigung des ersten Astes mit $F 
e 0$ nehmen,
  danach die Tangente bzw. bei $c_T = 0$ eine kleine Ersatzsteifigkeit, und die Sekante als Rückfall, wenn Newton
  nicht konvergiert.
- *Fallende Äste* (negative Tangente): Bei reiner Laststeuerung ist der Gipfel der Kennlinie zugleich die Grenze
  der Rechnung. Lässt sich das System über den Gipfel hinaus verfolgen, braucht es später Weg- oder
  Bogenlängensteuerung (Wegsteuerung Stufe 4a, umgesetzt). Bei Laststeuerung ist der Gipfel die Grenze.

### Iterationsstand und bestätigter Zustand

Wichtig für Hysterese und Laststeigerung ist die Trennung **Iterationsstand** (`kraft`, `tangente` dürfen beliebig
oft mit verschiedenen $s$ gerufen werden) und **bestätigter Zustand** (`bestaetigen`). Ohne diese Trennung lässt
sich keine Belastungsgeschichte abbilden.

## Ablauf der Berechnung

**Nur lineare Federn:** Die Federn gehen mit $c\,\mathbf b\mathbf b^T$ in $\mathbf K$ ein. Es bleibt eine lineare
Rechnung, Superposition der Lastfälle gilt weiter, Theorie II. Ordnung, Knicken und Dynamik funktionieren ohne
weitere Änderungen.

**Nichtlineare Federn:** wie heute bei „Materialeigenschaften nichtlinear“ (`matprop_flag = 1`, Funktion
`nonlinear()` in `rechnen.ts`): nur Kombinationen, je Kombination Newton-Iteration über
$\mathbf R - \mathbf R_{\text{innen}}$ mit Tangentensteifigkeit. Das Federelement trägt $F_F(s)\,\mathbf b$ in
`R_internal` und $c_T\,\mathbf b\mathbf b^T$ in die Steifigkeitsmatrix ein.

**Laststeigerung (Stufe 4):** über Kombinationen mit Ausgangszustand, siehe nächsten Abschnitt.

**Theorie II. Ordnung:** Die vorhandene Iteration über $N$ und die Iteration über die Federn laufen in derselben
Schleife.

**Knickeigenwerte:** mit der Tangentensteifigkeit $c_T$ im aktuellen Zustand.

**Dynamik:** linear mit $c$ in $\mathbf K$. Nichtlinear später (FNA, siehe Ausbauziele).

## Laststeigerung: Kombinationen mit Ausgangszustand (Stufe 4)

Entschieden am 4. Dezember 2026, Vorbild sind die nichtlinearen statischen Lastfälle in ETABS/SAP2000
(*Nonlinear Static* mit *Initial Conditions: Continue from State at End of Nonlinear Case*), in OpenSees dasselbe
mit `loadConst` und neuem Lastmuster.

**Warum:** Nicht jede Last soll gesteigert werden. Eigengewicht und Ausbaulasten stehen fest, veränderlich ist z. B.
die Erdbebenlast. Weil plastische Federn vom Lastweg abhängen, gehört die feste Last zuerst aufgebracht und danach
nur die veränderliche gesteigert (Pushover nach EC 8: erst Schwerelasten, dann horizontale Lastverteilung).

**Eingabe:** Jede Kombination bekommt für die nichtlineare Rechnung zusätzlich

- **Ausgangszustand:** „unbelastet“ (wie heute) oder „Ende von Kombination $k$“. Übernommen werden die Lasten von
  $k$ (bleiben stehen), die Verformungen und die bestätigten Zustände aller Federgesetze. Erlaubt sind nur
  Kombinationen mit kleinerer Nummer: Dann gibt es keine Kreise, und die Rechenreihenfolge ist die Nummernfolge.
- **Aufbringen:**
  - „voll“: die eigenen Lasten der Kombination in einem Schritt (wie heute), wahlweise in $n$ gleichen Schritten,
  - „steigern“ (Laststeuerung): die eigenen Lasten mal $\lambda$, $\lambda = \Delta\lambda, 2\Delta\lambda, \dots$ bis
    $\lambda_{max}$ oder bis zum Versagen,
  - „Wegsteuerung“ (Stufe 4a): Kontrollknoten, Richtung und Zielverschiebung, $\lambda$ ergibt sich.
- für die Last-Verformungs-Kurve: Kontrollknoten und Richtung (auch bei Laststeuerung).

Ohne diese Angaben (unbelastet, voll) rechnet jede Kombination wie bisher, ältere Dateien ändern sich nicht.
Fall „alles gleichmäßig steigern“ ist eine Kombination mit Ausgangszustand „unbelastet“ und „steigern“; Fall „nur
einzelne Lastfälle steigern“ ist K1 = ständige Lasten, voll, und K2 = veränderliche Lasten, Ausgangszustand K1,
steigern. In K2 stehen dann nur die veränderlichen Lastfälle mit ihren Faktoren.

Im Tab Kombinationen steht unter der Tabelle je Kombination ein Knopf, der einen kleinen Dialog öffnet
(Ausgangszustand, Aufbringen, $n$, $\Delta\lambda$, $\lambda_{max}$, Kontrollknoten, Richtung), entschieden am
4. Dezember 2026. Die Kombinationstabelle selbst (`dr-tabelle`, eigenes Projekt) bleibt unverändert.

**Rechnung:** Lastvektor im Schritt $\mathbf R = \mathbf R_{\text{fest}} + \lambda\,\mathbf R_{\text{eigen}}$ mit
$\mathbf R_{\text{fest}}$ = Gesamtlast am Ende der Ausgangskombination. Je Schritt Newton-Iteration wie heute, danach
`bestaetigen()` für alle Federgesetze und den Schritt speichern. Konvergiert ein Schritt nicht, wird
$\Delta\lambda$ halbiert (bis zu einer Mindestschrittweite). Abbruch bei $\lambda_{max}$, bei nicht positiv
definiter Steifigkeitsmatrix oder ohne Konvergenz bei der Mindestschrittweite: $\lambda_u$ = letzter konvergierter
Schritt. Optional später event-to-event: den Schritt an der nächsten Ecke eines Polygons bzw. am nächsten Fließen
teilen, dann ist $\lambda_u$ exakt.

Der Ausgangszustand wird zunächst nicht gespeichert und geladen, sondern die Kette wird neu gerechnet (für K2 mit
Ausgangszustand K1 läuft erst K1). Das ist bei ebenen Stabwerken billig und braucht keine Schnittstelle zum Sichern
der Zustände. Wird das später zu langsam (lange Ketten, Bauzustände), bekommen die Federgesetze
`zustand_sichern()`/`zustand_laden()`.

**Festhalten des Zustands:** Mit `bestaetigen()` werden plastische Verformungen ($s_{pl}$) und das Versagen nach dem
letzten Polygonpunkt festgehalten (ausgefallen bleibt ausgefallen). Der Ausfall einer Knotenfeder (Abheben) bleibt
umkehrbar: Die Feder wirkt wieder, wenn der Knoten zurückkommt.

**Theorie II. Ordnung:** Die Schiefstellung aus der Eigenform wird einmal am Anfang der Kette bestimmt und bleibt
über alle Schritte fest, bestimmt bei der Gesamtlast der Kette $\mathbf R_{\text{fest}} + \mathbf R_{\text{eigen}}$
(entschieden am 4. Dezember 2026).

**Wegsteuerung (Stufe 4a):** Zusätzliche Unbekannte $\lambda$ mit der Nebenbedingung $u_{\text{Kontroll}} =$ Vorgabe,
gelöst wie bei Batoz-Dhatt mit zwei Lösungen je Iteration ($\mathbf K_T\,\delta\mathbf u_R = \mathbf R_{\text{eigen}}$,
$\mathbf K_T\,\delta\mathbf u_r = \mathbf R - \mathbf R_{\text{innen}}$). Damit lassen sich fallende Äste verfolgen,
die Pushover-Kurve läuft über das Maximum hinaus.

**Ausgabe:** je Kombination wie heute der Endzustand (letzter konvergierter Schritt, mit allen Lasten der Kette),
dazu bei Steigerung eine Tabelle der Schritte ($\lambda$, Kontrollverschiebung, Ereignisse: welche Feder fließt,
fällt aus oder versagt), $\lambda_u$ und die Last-Verformungs-Kurve $\lambda$ über der Kontrollverschiebung
(Pushover-Kurve) als Grafik im Tab Ergebnisse.

**Später Bauzustände:** Dieselbe Kette, nur dass sich zwischen zwei Kombinationen das System ändern darf (Stäbe,
Lager, Gelenke kommen hinzu oder fallen weg), ausgearbeitet im Abschnitt „Bauzustände (Stufe 6)“. Auch die
nichtlineare Zeitverlaufsrechnung (FNA) startet von einem solchen Ausgangszustand (Schwerelast).

## Vorgegebene Knotenverformungen

Hier braucht die Feder einen eigenen Lastanteil: Die vorgegebene Verformung $\mathbf d_0$ des Knotens spannt die
Feder um $-\mathbf r_i^T\mathbf d_0$. Linear: Last $-c\,\mathbf r_i^T\mathbf d_0$ in der Zeile von $\Delta_G$.
Nichtlinear: $\mathbf r_i^T\mathbf d_0$ geht in $s$ ein. Das übernimmt `CGelenkfeder.berechneElementlasten` für
Lasten der Art 8 an seinem Knoten.

## Elementteilung

Wie die Gelenke heute nur an den beiden äußeren Enden des Eingabestabes (`cad_rechnen.ts`, `am_ende`). Ein Fließgelenk
im Feld braucht einen Knoten, also zwei Eingabestäbe (wie im Beispiel `fliessgelenk.py`).

## Starr

Eine Feder mit $c = \infty$ wird nicht angelegt. Für „starr bis zur Fließgrenze“ wird ein großes, aber endliches
$c$ verwendet, Vorschlag $c = 10^4 \cdot EI/L$ (bzw. $EA/L$, $GA_s/L$), automatisch gesetzt, wenn der Nutzer kein
$c$ angibt. Die Nachrechnung zeigt Abweichungen unter $0{,}1\,\%$ in den Zwischenzuständen und keine bei der
Traglast.

## Zeitverlauf linear modal (Stufe 5c, Plan vom 6. Dezember 2026)

Modale Superposition auf Grundlage der vorhandenen Eigenwertberechnung (`dyn_eigenwert`, Einheiten t, kN, m, s).
Alle Anregungen sind linear und dürfen gleichzeitig wirken; sie werden addiert.

**Eigenformen und Normierung** (Auswahl durch den Anwender, voreingestellt $m_n = 1$):

- $m_n = \boldsymbol\varphi_n^T \mathbf M \boldsymbol\varphi_n = 1$ (massennormiert),
- größtes Element von $\boldsymbol\varphi_n$ gleich $+1$ (nur Verschiebungen $u$, $w$, damit Verdrehungen mit
  anderer Einheit nicht stören; das größte Element bekommt das positive Vorzeichen).

Die Ergebnisse $u(t)$, $M(t)$ sind von der Normierung unabhängig, $m_n$, $\Gamma_n$ und die dargestellten Eigenformen
nicht. $m_n$ wird immer selbst ausgerechnet, nicht vom Eigenlöser übernommen.

**Bewegungsgleichung je Eigenform:**

$$\ddot q_n + 2\xi_n\omega_n \dot q_n + \omega_n^2 q_n = \frac{1}{m_n}\,\boldsymbol\varphi_n^T\left(\mathbf P\,f(t) - \mathbf M\,\mathbf r_x\,a_{gx}(t) - \mathbf M\,\mathbf r_z\,a_{gz}(t)\right)$$

Gelöst mit der exakten Rekursion nach Nigam-Jennings für stückweise lineare rechte Seite (Koeffizienten je Eigenform
und $\Delta t$ einmal berechnet), Anfangswerte $q_n(0)$, $\dot q_n(0)$ beliebig. Dämpfung $\xi$ einheitlich (5 %),
je Eigenform als Liste oder aus Rayleigh $\alpha\mathbf M + \beta\mathbf K$ umgerechnet,
$\xi_n = \alpha/(2\omega_n) + \beta\omega_n/2$.

**Einflussvektor** $\mathbf r_x$, $\mathbf r_z$: Einheitsverschiebung aller Knoten in globaler Richtung, bei gedrehten
Knotenkoordinatensystemen projiziert; Verdrehungen und Gelenkfreiheitsgrade $\Delta_G$ erhalten 0. Ausgabe zusätzlich
in der Eigenwerttabelle (auch ohne Zeitverlauf): $m_n$, $\Gamma_n = \boldsymbol\varphi_n^T\mathbf M\mathbf r / m_n$,
effektive Masse $M_n^* = (\boldsymbol\varphi_n^T\mathbf M\mathbf r)^2/m_n$ und deren Summe in % der Gesamtmasse.

**Anregungen:**

1. *Bodenbeschleunigung* $a_{gx}(t)$, $a_{gz}(t)$: Datei mit Spalten $t$, $a_{gx}$, $a_{gz}$ und optional
   $u_{gx}$, $u_{gz}$ (Bodenverschiebung, liegt bei korrigierten Aufzeichnungen vor), Spaltenzuordnung im Dialog,
   Einheit m/s² oder g, Skalierungsfaktor; außerdem PEER-Format (AT2). Generator für Lehre und Test (Sinus,
   Rechteckimpuls, Halbsinusimpuls). Mit $u_g$ wird zusätzlich die absolute Bewegung $\mathbf u + \mathbf r\,u_g$
   gezeigt (Boden und Tragwerk zusammen), ohne $u_g$ nur die Relativbewegung.
2. *Kraftanregung*: Lastfall $\mathbf P$ mal Zeitfunktion $f(t)$ (Tabelle oder Generator), z. B. Anprall,
   Maschinen.
3. *Ausschwingen aus einer Anfangsverformung* (Ausschwingversuch): Ein Lastfall (z. B. Kraft am Kopf) wird statisch
   nach Th. I. O. mit derselben Steifigkeit gerechnet, $\mathbf u_0 = \mathbf K^{-1}\mathbf P$, bei $t = 0$ wird die
   Last gekappt. Wahlweise wird $\mathbf u_0$ so skaliert, dass ein Knoten eine vorgegebene Verschiebung hat
   („Verformung aufbringen“). Anfangswerte $q_n(0) = \boldsymbol\varphi_n^T\mathbf M\mathbf u_0/m_n$,
   $\dot q_n(0) = 0$. Weil $\mathbf u_0$ mit $n$ Eigenformen nur angenähert wird, zeigt die Ausgabe, wie gut
   $\sum\boldsymbol\varphi_n q_n(0)$ die statische Verformung am Kontrollknoten trifft.

**Ergebnisse:** gespeichert werden nur $q_n(t)$. Modale Schnittgrößen und Lagerkräfte je Eigenform einmal aus
$\boldsymbol\varphi_n$, dann $M(t) = \sum M_n q_n(t)$. Ausgabe: Zeitverlaufskurve am Kontrollknoten (Verschiebung,
Fußpunktquerkraft, Bodenbewegung zum Vergleich) im verschiebbaren Kurvenkasten mit $t$ als Abszisse;
Extremwerte (max/min mit Zeitpunkt) von Verschiebungen, Lagerkräften und Schnittgrößen je Stab, grafisch über die
Extremwertlinien; Verformung und Schnittgrößen zu einem Zeitpunkt über einen Schieberegler (Abspielen später).
Optional „plus Ergebnis von Kombination k“ (Eigengewicht plus Beben).

**Grenzen:** nur linear, Federgelenke und Knotenfedern mit Anfangssteifigkeit, Ausfall und Hysterese werden
ignoriert (Hinweis). Nichtlinear folgt mit FNA (Stufe 5d).

**Prüfung (t28):** Einmassenschwinger (Kragarm mit Kopfmasse) gegen geschlossene Lösung (Halbsinusimpuls,
Ausschwingen $u_0\cos\omega_D t\,e^{-\xi\omega t}$); zweistöckiger Schubrahmen gegen unabhängige Python-Rechnung
am vollen System (Newmark, sehr kleines $\Delta t$); Summe der effektiven Massen mit allen Eigenformen = 100 %;
Kraftanregung mit Sprungfunktion gegen $u_{stat}(1-\cos\omega t)$.

**Umsetzung Stufe 5c, Schritt 1 (6. Dezember 2026):**

- `pages/zeitverlauf.ts`: Eingabe `TZeitverlauf` (Dateiversion 7, Feld `zeitverlauf`, fehlt = Standard), Zeitfunktionen
  (Sprung, Rechteck, Halbsinus, Sinus, Tabelle), Einlesen von Aufzeichnungen (`datei_lesen`: Zahlenspalten mit
  Trenner Leerzeichen/Tabulator/Semikolon/Komma, Dezimalkomma erlaubt, oder PEER-AT2), Nigam-Jennings
  (`nj_koeffizienten`, `nj_antwort`, gegen Runge-Kutta geprüft), Dämpfung je Eigenform.
- `rechnen.ts`: `dyn_modal_rechnen` (Normierung, $m_n$, $L_x$, $L_z$, mitschwingende Masse; Vorzeichen so, dass die
  größte Verschiebung positiv ist), `lastvektor_lastfall`, `dyn_zeitverlauf` (Anregungen, Anfangswerte aus der
  statischen Lösung, modale Antworten, modale Stabendgrößen und Lagerkräfte über `berechneInterneKraefte` mit
  Lastfall 0, Überlagerung und Extremwerte je Zeitschritt). Dynamik rechnet jetzt immer linear
  (`matprop_flag = 0` wie schon `THIIO_flag = 0`), nichtlineare Kennlinien mit ihrer Anfangssteigung (Hinweis).
- Eingabe im Tab Dynamik (`dr-zeitverlauf`): Normierung, Schalter, Dialog. Die Datei wird beim ok mit der
  Spaltenzuordnung und den Einheiten in m/s² bzw. m umgerechnet gespeichert; der Skalierungsfaktor bleibt getrennt.
- Ausgabe: Eigenwerttabelle mit $m_n$, $\Gamma_x$, $\Gamma_z$, effektiven Massen und Summen (auch ohne Zeitverlauf),
  Hinweis unter 90 %; Zeitverlauf mit Anfangsverformung (statisch gegen modal), Extremwerten am Kontrollknoten und
  der Summe der Lagerkräfte, Tabelle jeder k-te Zeitschritt (Bodenbeschleunigung, Bodenverschiebung, f, Kontroll-
  verschiebung, $\Sigma A_x$, $\Sigma A_z$), Extremwerte mit Zeitpunkt für Knotenverschiebungen, Lagerreaktionen und
  Stabendgrößen. Zwischen den Knoten verlaufen die Schnittgrößen linear (Massen nur an den Knoten), für feinere
  Verläufe Stäbe teilen.
- Grafik: der Kurvenkasten zeigt bei Dynamik die Kontrollverschiebung über $t$ (Linie mit Minimum/Maximum je
  Pixelspalte, höchstens etwa 300 Punkte mit Tooltip, Größt- und Kleinstwert rot); Schalter im Bedienfeld heißt dann
  „Zeitverlaufskurve“.
- App-Test t28 a–e, Sollwerte aus `scripts/apptest/nachrechnung/t28_nachrechnung.py` (geschlossene Lösungen und
  Runge-Kutta am vollen System, ohne modale Zerlegung).

**Umsetzung Stufe 5c, Schritt 2, Teil 1 und 2 (6. Dezember 2026):** Zustand zu einem Zeitpunkt und absolute Bewegung.

- Gespeichert werden zusätzlich die modalen Verläufe $q_n(t)$ sowie Stabendgrößen und Lagerkräfte je Eigenform
  (für $q_n = 1$). Der Zustand zu einem Zeitpunkt ist dann die Summe über die Eigenformen, er wird beim Zeichnen
  zusammengesetzt (`zv_summe`, `zv_zustand_werte` in grafik.ts).
- Kurvenkasten: zwei Diagramme über derselben Zeitachse, oben schmal $a_g$, unten die Verschiebung des
  Kontrollknotens relativ zum Boden (blau), mit Bodenverschiebung aus der Aufzeichnung auch $u_g$ (grau) und
  $u + u_g$ (rot); wahlweise unten $\Sigma A_x$ bzw. $\Sigma A_z$. Kein doppeltes Integrieren von $a_g$.
- Der Zeit-Cursor geht durch beide Diagramme, die Werte zum Zeitpunkt stehen über der Kurve. Maus: Klicken bzw.
  Ziehen; Finger: Wischen wie auf einem Touchpad, Antippen setzt.
- Abspielen ▶/⏸ mit Echtzeit, ½, ¼, 1/10; je Bild wird nur die Grafik neu gezeichnet (`zv_nur_bild`). Wird vom
  Zustand nichts gezeigt, schaltet ▶ die Verformungen ein. Nach einer neuen Rechnung hält das Abspielen an.
- In der Dynamik mit Zeitverlauf zeigen die Schalter Verformungen, N, V, M und Lagerkräfte des Bedienfelds den
  Zustand zum gewählten Zeitpunkt. Die Maßstäbe gelten für den ganzen Zeitverlauf (beim Abspielen springt nichts).
  M, V, N verlaufen zwischen den Knoten linear (Massen in den Knoten, keine Elementlasten). Seit V3.15.0 kommt bei
  Stäben mit eigener Masse der gekrümmte Verlauf aus den Trägheitskräften dazu.
- Bedienfeld „Bewegung absolut“: System und Lager um $u_g(t)$ verschoben, im selben Maßstab wie die
  Relativverformung; die unverschobene Lage bleibt blass stehen. Nach dem Ende der Aufzeichnung bleibt $u_g$ auf dem
  letzten Wert stehen (die Beschleunigung ist dann 0).
- Test t28g: Zustand zu zwei Zeitpunkten (Knotenverschiebungen, Stabendgrößen, Fußmoment, Anzeige im
  Kurvenkasten mit gehaltener Bodenverschiebung) gegen Runge-Kutta; der App-Test liest dazu das Modell-Feld
  `apptest.zv_zeiten` (runner.mjs).

**Ausschwingen ohne Lastfall (6. Dezember 2026):** Ist beim Ausschwingen kein Lastfall gewählt (0), aber Knoten und
Verformung (ungleich 0), wird eine Einheitskraft (bei φ ein Einheitsmoment) am Knoten in dieser Richtung statisch
gerechnet und auf die Verformung skaliert (`ausschwingen_aktiv` in zeitverlauf.ts). Nur Knoten oder nur Verformung
ohne Lastfall: Fehlermeldung im Dialog bzw. Hinweis beim Rechnen. Test t28h (wie t28b, ohne Lastfall).

**Umsetzung Stufe 5c, Schritt 2, Teil 3 – Rechnung (6. Dezember 2026):** statischer Ausgangszustand und Hüllkurven.

- Entschieden: Ausgangszustand Lastfall oder Kombination; Extremwerttabellen mit Gesamtwerten und Spalte „stat.“
  (die Spalte ersetzt die geplante kurze Tabelle des Ausgangszustands); Hüllkurven nur für N, V, M, die Verformung
  nur in den Knoten.
- Die Statik Th. I. O. (alle Lastfälle und Kombinationen) steht jetzt in `statik_th1()` (aus `calculate()`
  herausgezogen). Die Dynamik ruft sie mit eigener Steifigkeitsmatrix und ohne Ausgabe auf, wenn ein Ausgangszustand
  gewählt ist; `zv_ausgangszustand()` bildet daraus Knotenverschiebungen (mit vorgegebenen Knotenverformungen),
  Stabendgrößen und Lagerkräfte (Kombination = Summe der Lastfälle mal Faktor).
- Gesamt(t) = statisch + dynamisch(t) in allen Werten: Kontrollknoten, ΣA, Extremwerte, Zustand zum Zeitpunkt.
- Hüllkurven: je Balken an den Stellen der statischen Zustandslinie (`sg_zeilen`, mit Extremstellen aus
  Elementlasten), ohne Ausgangszustand an den Teilungspunkten; dynamischer Anteil linear zwischen den Stabenden.
  Die Hülle ist zwischen den Knoten nicht linear, weil die Endwerte nicht gleichzeitig extrem sind (t28f: Stab 1,
  x = 1,5 m: max M 1194,29 kNm, lineare Interpolation der Endwerte 1192,04 kNm).
- Ausgabe: Tabellen „Hüllkurve M/V/N“ (El, x, stat., max, t, min, t).
- Test t28f: Stütze aus t28d mit Kombination 1 = Lf 1 (q = 2 kN/m in x, Pz = 100 kN) + 0,5 Lf 2 (Px = 10 kN) gegen
  geschlossene Statik plus Runge-Kutta: statische Werte, Extremwerte, Hüllkurven an x = 1,5 m in beiden Stäben,
  Zustand zum Zeitpunkt mit statischem Anteil.
- Grafik zu Teil 3: Zustand zum Zeitpunkt = statischer Anteil an den Punkten von `sg_zeilen` (gekrümmt, mit
  Sprüngen an Einzellasten) plus dynamischer Anteil linear zwischen den Stabenden; Verformung mit interpolierter
  statischer Biegelinie. Beschriftung an den Stabenden und an inneren Extremwerten, Maßstab aus Stabend- und
  Hüllkurvenwerten (bleibt beim Abspielen fest). Bedienfeld „max/min-Linien“ (`id_zv_huellkurven`) zeichnet die
  Hüllkurven max (dunkelblau) und min (dunkelrot) zu N, V, M. Im Kurvenkasten liegt bei Ausgangszustand u_stat als
  grün gestrichelte Waagerechte.

**Umsetzung Stufe 5c, Schritt 2, Teil 4 – PDF (6. Dezember 2026):** Zeitverlauf im Ausdruck.

- Ergebnis-Tab und PDF nutzen dieselben Bausteine: `zeitverlauf_bericht()` in `ausgabe.ts` liefert Absätze,
  Tabellen (Überschrift, Kopf mit Tooltip, Zeilen) und Diagramme; das HTML stellt sie dar (Diagramme nicht, die
  stehen im Kurvenkasten), `pdf_zeitverlauf()` in `mypdf.ts` druckt sie. Ebenso `modal_bericht()` für die
  Spalten m_n, Γ, M* der Eigenwerttabelle und den Text darunter.
- Extremwerte der Knotenverschiebungen und Lagerreaktionen in Zeilenform (eine Zeile je Knoten und Größe, Spalten
  stat./max/t/min/t), damit sie auf A4 hoch passen – im Ergebnis-Tab ebenso.
- Eingabe: Block „Zeitverlauf“ nach den Massen (`zeitverlauf_eingabe_text()`: Zeit, Dämpfung, Anregung,
  Ausschwingen, Ausgangszustand, Kontrollknoten). Lasten, Lastfälle und Kombinationen werden bei Dynamik gedruckt,
  wenn der Zeitverlauf sie braucht (Kraftanregung, Ausschwingen aus Lastfall, Ausgangszustand).
- Diagramme: SVG aus `zeitverlauf_diagramme` über Canvg als Bild (170 mm breit): u mit u_g, u + u_g, u_stat, dazu
  ΣA_x bzw. ΣA_z, wenn sie sich mit der Zeit ändern.
- PDF-Tabellen (`pdf_tabelle`): Spaltenbreite aus dem breitesten Eintrag, Schrift bis 7 pt kleiner, wenn sie
  breiter als 175 mm wird, Zahlen als Block unter dem Kopf zentriert, Kopf auf jeder Seite wiederholt. Bilder
  komprimiert (`FAST`), auch das Systembild (vorher einige MB je Bild).
- App-Test: Modell-Feld `apptest.pdf` (t28a, t28f): runner.mjs fängt den Speichern-Dialog ab, speichert das PDF
  und hängt den Text aus `pdftotext -layout` an; geprüft werden Eingabezeilen, Tabellenwerte und Texte.


# Eingabe

## Zeitverlauf nichtlinear FNA (Stufe 5d, Plan vom 6. Dezember 2026)

**Idee (Wilson):** $\mathbf M\ddot{\mathbf u} + \mathbf C\dot{\mathbf u} + \mathbf K_L\mathbf u = \mathbf F(t) - \mathbf M\mathbf r\,a_g(t)
- \sum_j \mathbf b_j\,r_j(t)$ mit $\mathbf K_L$ wie in 5c (jede Feder mit ihrer Anfangssteifigkeit $c_j$) und der
Pseudokraft $r_j = F_j(s_j) - c_j s_j$ je nichtlinearer Feder, $s_j = \mathbf b_j^T\mathbf u$. Bleiben alle Federn
elastisch, ist $r_j = 0$ und das Ergebnis gleich dem linearen.

**Entscheidungen des Nutzers (6. Dezember 2026):**

- Ansatz: die gewählten Eigenformen plus je nichtlinearer Feder ein Ritz-Vektor $\mathbf K_L^{-1}\mathbf b_j$, über eine
  reduzierte Eigenwertrechnung (Rayleigh-Ritz) M- und K-orthogonal; Vektoren fast ohne Masse quasistatisch.
- Je Zeitschritt Nigam-Jennings je Vektor, die Kopplung über die Pseudokräfte am Schrittende mit Newton in den
  modalen Koordinaten (Tangente des Federgesetzes), bei Nichtkonvergenz Teilschritte bis $\Delta t/16$;
  `bestaetigen()` nach jedem Schritt (Hysterese, Versagen, Ausfall mit Wiederaufsetzen).
- Eingeschaltet über „Materialeigenschaften nichtlinear“, wenn es nichtlineare Federn gibt; sonst 5c.
- Federgelenke und Knotenfedern mit allen Kennlinien, Ausfall von Knotenfedern, M-N-Interaktion mit $N(t)$.
  **Starre Lager mit Ausfall nicht** (sehr steife Zusatzvektoren, schlecht konditioniert): Hinweis, im Zeitverlauf
  eine Knotenfeder mit realistischem $c$ zu nehmen.
- Th. II. O. (P-Δ) im Zeitverlauf erst später (geometrische Steifigkeit des Ausgangszustands in $\mathbf K_L$).
- Ausgangszustand nichtlinear über dieselbe Newton-Iteration wie die Kombinationen; die Federn starten aus diesem
  Zustand, die Pseudokräfte beziehen sich auf den Unterschied dazu.
- **Später weitere Integrationsverfahren** (z. B. Newmark/HHT-α am vollen System mit Newton, zentrale Differenzen):
  die Rechnung wird dafür in drei Teile getrennt:
  1. *System* (`TDynSystem`): $\mathbf M$, $\mathbf K_L$, Dämpfung, Einflussvektoren, Lastvektor $\mathbf F$ mit
     $f(t)$, Bodenbewegung, Liste der nichtlinearen Federn (Freiheitsgrade, $\mathbf b_j$, $c_j$, Federgesetz,
     Element und Stelle), Ausgangszustand. Unabhängig vom Verfahren.
  2. *Verfahren* (Schnittstelle `Zeitintegrator`: vorbereiten, Schritt von $t_i$ nach $t_{i+1}$ mit Rückmeldung
     konvergiert/nicht, Teilschritte, bestätigen): zuerst „modal (Nigam-Jennings)“ – linear wie 5c bzw. mit
     Pseudokräften = FNA. Auswahl später im Zeitverlaufsdialog.
  3. *Ergebnis* (`TZVErgebnis`): Zustand zum Zeitschritt $i$ über eine Darstellung mit $u$, Stabend- und
     Lagerkräften. Modal: Koordinaten mal Formen (Eigen-/Ritz-Vektoren, Pseudokräfte als „Moden“ ohne
     Verschiebungsform); ein späteres Verfahren am vollen System speichert $\mathbf u(t)$ und die Federkräfte.
     Extremwerte, Hüllkurven, Grafik zum Zeitpunkt, Abspielen, Tabellen und PDF lesen nur diese Darstellung.
- Ausgabe zusätzlich: Tabelle der nichtlinearen Federn (max/min $s$, $F$ mit Zeitpunkt, Zustand am Ende, bleibende
  Verformung), Hysteresekurve $F(s)$ im Kurvenkasten, Federzustände zum Zeitpunkt in der Grafik, Energiebilanz.
- Tests t29: Einmassenschwinger mit elastisch-plastischer Fußfeder gegen Python (Newmark mit Newton, kleines
  $\Delta t$), elastisch bleibend = t28, Masing/Takeda, Knotenfeder mit Ausfall, Stütze mit zwei Massen und
  Gelenkfedern am vollen System. Reihenfolge: Rechnung, dann Ausgangszustand nichtlinear und M-N, dann Grafik/PDF.

**Umsetzung Schritt 1 (6. Dezember 2026):**

- `zv_integration.ts`: `TDynSystem`, `TNLFeder`, `TDynLoesung`, Schnittstelle `Zeitintegrator`, Verfahren
  `ModalNJ` („modal (Nigam-Jennings)“). Basis: Eigenformen + $\mathbf K^{-1}\mathbf b_j$, zweimal K-orthonormiert
  (Gram-Schmidt), $\tilde{\mathbf M}$ mit Jacobi diagonalisiert; Vektoren mit $\mu \le 10^{-12}\mu_{max}$
  quasistatisch ($q = (g - \mathbf G^T r)/k$). Ohne nichtlineare Federn unverändert die Eigenformen (= 5c).
  Newton in den Federverformungen $s$ (Größe = Anzahl Federn) mit Liniensuche, bei Nichtkonvergenz Halbierung
  bis $\Delta t/64$; nach jedem Schritt `bestaetigen()`, Zustandswechsel als Ereignisse.
- Ergebnis „Koordinaten mal Formen“: $q$ = Ritz-Koordinaten und Pseudokräfte, Formen = Ritz-Vektoren bzw.
  Nullvektoren; Stabend- und Lagerkräfte je Koordinate (Pseudokraft: $-\mathbf b_j$ als Elementkraft bzw.
  Lagerkraft der Knotenfeder). Elementkräfte aus $\mathbf K\mathbf u$ ohne Elementlasten
  (`berechneInterneKraefte(…, nur_steifigkeit)`).
- Das System bleibt in der Dynamik linear (`matprop_flag = 0`, Eigenwerte mit $c_j$); „nichtlinear“ wirkt über
  `matprop_zv` nur auf den Zeitverlauf. Jede Feder bekommt dafür ein eigenes nichtlineares Federgesetz aus ihrer
  Kennlinie (Knotenfedern mit Ausfall). Starre Lager mit Ausfall: Hinweis, bleiben starr.
- Ausgabe: Zeile „Nichtlinear (FNA …)“, Tabelle der nichtlinearen Federn ($s$ und $F$ im Sinn der Kennlinie, max/min
  mit Zeitpunkt, Ende), Zustand am Ende, Ereignisse. Nichtlinearer statischer Ausgangszustand noch gesperrt
  (Meldung, folgt mit Schritt 2).
- Tests t29a (elastisch-plastisch, Halbsinus; Abweichung zur direkten Integration etwa 0,02 %), t29b (elastisch
  bleibend = geschlossene Lösung), t29c (Drehfeder als Knotenfeder, gleiche Werte wie a).

**Umsetzung Schritt 2 (6. Dezember 2026):**

- Nichtlinearer statischer Ausgangszustand (`zv_ausgangszustand_nl`): die Elemente bekommen vorübergehend die
  nichtlinearen Federgesetze des Zeitverlaufs, `nonlinear(…, nur_komb)` rechnet nur die gewählte Kombination (mit
  Kette „Ende von Kombination k“) ohne Ausgabe und bestätigt die Zustände; danach wieder lineare Gesetze, K_L und
  Eigenformen mit der Anfangssteigung c (Entscheidung des Nutzers). Die Federn starten mit $s_0$ und $N_0$ aus der
  Statik, $r_0 = F(s_0) - c\,s_0$. Ergebnisse der Kombination liegen bei den Elementen unter ihrem Index, „linear“
  gelesen unter `nlastfaelle + k` (Extremstellen dorthin kopiert). Ein Lastfall als Ausgangszustand geht nur linear
  (Meldung: Kombination wählen), weil `nonlinear()` mit Kombinationen arbeitet.
- M-N-Interaktion mit $N(t)$: je Federgelenk mit Interaktion $N = N_0 + \mathbf a^T\mathbf u + \sum_k d_k r_k$
  (`TNLFeder.normalkraft`; $\mathbf a$ aus Einheitsverschiebungen der Stabfreiheitsgrade, $d_k$ aus den Pseudokräften
  im selben Stab). Im Newton wird $N$ mit dem letzten $r$ gesetzt (ohne Ableitung nach $N$, wie in der Statik),
  Konvergenz verlangt zusätzlich $\Delta N \le 10^{-10}$. Die Längsschwingung muss in den Eigenformen enthalten sein.
- Ausgabe: Ausgangszustand „(statisch, nichtlinear)“, Federtabelle mit Spalte „stat.“ und Zeile N, Zustand im
  Ausgangszustand.
- Tests t29d (statisch schon plastisch, Masing), t29e (elastisch bleibend), t29f (N konstant aus dem
  Ausgangszustand), t29g (N(t) aus Bodenbeschleunigung in Stablängsrichtung).

**Umsetzung Schritt 3 (6. Dezember 2026):**

- Kurvenkasten: Auswahl der Feder; unteres Diagramm wahlweise $F(t)$, $s(t)$, $N(t)$ (mit Fließgrenzen als graue
  Linien) oder Hysterese $F(s)$ (Kurve bis $t$ kräftig, Marke, Klick wählt den nächsten Punkt). Ereignisse als rote
  Striche auf der Zeitachse (Tooltip), Federwerte in der Wertezeile.
- Grafik: Federzustände zum Zeitpunkt $t$ mit denselben Marken und derselben Legende wie in der Statik. Der Zustand
  wird vor dem Bestätigen gelesen (letzte Auswertung im Newton), sonst hieße eine Feder genau auf der Fließgrenze
  „elastisch“.
- Dissipierte Arbeit je Feder $E_{hyst} = \int F\,ds - (F_{Ende}^2 - F_0^2)/(2c)$ (Trapezregel) in der Federtabelle;
  vollständige Energiebilanz später.
- Ergebnis-Tab und PDF: Hysterese und $F(t)$ für höchstens 6 Federn, nach $|E_{hyst}|$ sortiert (Hinweis, wenn es
  mehr gibt).
- Tests: t29a mit `apptest.zv_zeiten` (Zustände, Federwerte, Kurvenkasten) und `apptest.pdf`; $E_{hyst}$ für a, d–g
  gegen die Nachrechnung; Ereignisse wie die Nachrechnung (plastisch ab 0,100 s, elastisch ab 0,400 s).

## Bauzustände (Stufe 6, Plan vom 6. Dezember 2026)

**Grundlagen:** Masterarbeit Martin N. „Bauzustände“ (Erweiterung des Excel-Programms V1.3 von D. Rothe, Kapitel 4
Rechenverfahren, Kapitel 5 Vergleiche mit SOFiSTiK), Poster Rahmig 2015 (Uni Stuttgart, IBB, Programm StaR²),
ETABS/SAP2000 *Nonlinear Staged Construction*, SOFiSTiK *Construction Stage Manager* (Parameter
„Schalungsposition“). Alle drei Programme und die Masterarbeit rechnen im Kern gleich: Residuum mit den inneren
Kräften, jedes Element sieht nur die Verschiebungen seit seinem Einbau, neue Elemente sind beim Einbau spannungslos.

Zwei Teile:

- **Teil A** (Stufe 6a): Bauzustände ohne Zeiteffekte – Stäbe, Lager, Gelenke und Lasten ändern sich von Phase zu
  Phase, Verformungsausgleich, Exzentrizität, Sprießen.
- **Teil B** (Stufe 6b): Kriechen und Schwinden in Zeitschritten, Betonalter je Stab, wahlweise $E(t)$.

### Teil A: Rechenverfahren

Die Phasen sind die Kette „Kombination mit Ausgangszustand“ aus Stufe 4. Neu ist, dass sich zwischen zwei Gliedern
das System ändern darf. Gleichgewicht wie bisher in `nonlinear()`:

$$\mathbf K_T\,\Delta\mathbf u = \mathbf R_{ext} - \mathbf R_{innen}, \qquad
\mathbf R_{innen} = \sum_{\text{aktive Elemente}} \mathbf F_{el}$$

**Stabzustand statt $\mathbf K\mathbf u_{gesamt}$:** Heute rechnet `berechneInterneKraefte` $\mathbf F = \mathbf K\,\mathbf u$
aus den Gesamtverschiebungen. Ein später eingebauter Stab wäre damit nicht spannungslos. Jeder Stab bekommt deshalb
einen bestätigten Zustand wie die Federgesetze (Masterarbeit Gl. 4.5, Rahmig „differenzieller Ansatz“):

$$\mathbf F_{el} = \mathbf F_{el,best} + \mathbf K_{el}\,(\mathbf u_{el} - \mathbf u_{el,best}) - \Delta\mathbf P_{\varepsilon,el}$$

mit `bestaetigen()` am Ende jeder Phase bzw. jedes Schritts ($\mathbf F_{el,best} \leftarrow \mathbf F_{el}$,
$\mathbf u_{el,best} \leftarrow \mathbf u_{el}$). $\Delta\mathbf P_\varepsilon$ ist der Anteil aus Vordehnung und
Vorkrümmung (Teil B, sonst null). Beim Einbau ist $\mathbf F_{el,best} = 0$ und $\mathbf u_{el,best} = \mathbf u_{akt}$
(Verschiebungen der Knoten beim Einbau). Ohne Bauphasen und ohne Zeiteffekte ist das dasselbe wie heute. Die gespeicherte
Form (statt $\mathbf K(\mathbf u - \mathbf u_{akt})$) ist nötig, sobald sich $\mathbf K_{el}$ ändert ($E(t)$, Th. II. O. mit
neuem $N$) und für das Kriechen. Elementlasten (Volleinspannkräfte) gehören zum Stab und kommen mit ihm bzw. gehen mit
ihm. Federgelenke in einem neuen Stab starten im Nullzustand.

**Ausbau ohne eigenen Mechanismus:** Fällt ein Stab weg, fehlt sein $\mathbf F_{el}$ in $\mathbf R_{innen}$; das
Residuum bringt seine Kräfte als Gegenlast auf das Restsystem (Sprießen, Hilfsstützen, Rüstung). Ebenso beim
Wegfall eines Lagers: Die Lagerkraft wird zur Last. Ein Lager, das in einer Phase hinzukommt, hält den Knoten dort
fest, wo er gerade ist: vorgegebene Verschiebung $= u_{akt}$ in dieser Richtung (nicht $u = 0$; Beispiel
Relaxation, Masterarbeit 4.5.2). Knotenfedern sinngemäß mit Federweg ab $u_{akt}$.

**Gelenke schließen und öffnen** über den Gelenkfreiheitsgrad $\Delta_G$ wie bei den Federgelenken:

- *schließen*: $\Delta_G$ bleibt auf dem Wert beim Schließen stehen, danach ist der Stab dort biegesteif
  (Zweifeldträger aus zwei Einfeldträgern, Masterarbeit 5.1 – dort nur mit einem Trick über einen 1 mm langen Stab).
  Umsetzung als Federgesetz „starr ab $s_{akt}$“ bzw. als Zwangsbedingung.
- *öffnen*: das Moment im Gelenk wird über das Residuum zur Last. Damit lassen sich auch Pendelstützen abbilden,
  die vor der Decke stehen (im Zwischenzustand sonst verschieblich, Masterarbeit Kapitel 6).

### Teil A: Einbau neuer Stäbe (Verformungsausgleich)

**Einheitliche Regel:** Ein Stab wird zwischen den Lagen $\mathbf X + \mathbf u_{akt}$ seiner Knoten eingebaut
(Sollkoordinate plus Verschiebung beim Einbau), spannungslos. Länge und Richtung des Stabs ergeben sich aus diesen
Lagen. Da das Gleichgewicht nach Th. I. O. an den Sollknoten $\mathbf X$ gebildet wird, hat das Stabende gegenüber
dem Knoten den Versatz $\mathbf e = (u_{x,akt}, u_{z,akt})$. Er geht über die Transformation
$\mathbf K = (\mathbf T\mathbf T_u)^T\,\mathbf K_{lok}\,(\mathbf T\mathbf T_u)$ ein (Masterarbeit Gl. 4.6 bis 4.18). Die vorhandene
Transformation der starren Enden ($\mathbf S$ in `timoshenko_beam.ts`, heute nur $a_L$, $a_R$ in Stabrichtung) wird dazu
auf einen beliebigen Versatzvektor $(e_x, e_z)$ je Ende erweitert. Ohne Versatz wäre die Lage aus früheren Phasen
„vergessen“ (Beispiel Stiel und Riegel, Masterarbeit 4.5.5: 678,8 statt 700 kNm). Bei Th. II. O. bezieht sich auch
die geometrische Steifigkeit auf die tatsächliche Lage. Der Versatz ist abschaltbar (Häkchen im Register
Kombinationen unter der Liste der nichtlinearen Kombinationen, erscheint, sobald eine Bauphase vorkommt; Standard: an), dann wird der Stab zwischen den Sollknoten eingebaut, nur spannungslos.

**Altknoten** (schon an einem aktiven Stab) haben ihr $\mathbf u_{akt}$ aus der Rechnung. **Neue Knoten** (bisher an
keinem aktiven Stab, Freiheitsgrade bis dahin stillgelegt) bekommen ihr $\mathbf u_{akt}$ aus dem **Einbau-Modus**
des Stabs:

| Modus | neue Knoten | entspricht | Anwendung |
|---|---|---|---|
| **Soll** | $u_{akt} = 0$ in x und z | SOFiSTiK „Anbau in Systemlage“, ETABS-Standard, Excel-Programm, Rahmig | Ortbeton bei kleinen Seitenverschiebungen |
| **Lage folgt, Höhe Soll** (Standard) | $u_{x,akt}$ vom Bezugsknoten, $u_{z,akt} = 0$ | – | Ortbeton im Hochbau: Höhe vom Meterriss neu eingemessen, Stütze steht auf den Anschlusseisen der unteren |
| **folgt** | $u_{x,akt}$ und $u_{z,akt}$ vom Bezugsknoten | SOFiSTiK „in Ausgangslage“ | Fertigteile und Stahlbau mit fester Werkstattlänge |

Bezugsknoten ist der Altknoten am selben Eingabestab (bei Elementteilung folgen alle inneren Knoten mit). Hat ein
neuer Knoten keinen Altknoten am Eingabestab, gilt Soll. Liegen neue Knoten in einer Kette aus mehreren neuen Eingabestäben zwischen
zwei Altknoten (Knoten an genau zwei der neuen Eingabestäbe, z. B. Riegel aus zwei Stäben mit neuem Mittelknoten),
wird ihre Verschiebung entlang der ganzen Kette linear interpoliert (9. Dezember 2026; vorher folgte der Mittelknoten
nur dem zuerst gefundenen Ende, der Riegel wurde unsymmetrisch, Test t30i). Ausgegeben wird bei allen Knoten die Verschiebung gegenüber
der Sollgeometrie, also einschließlich $\mathbf u_{akt}$.

Folgen, die man kennen muss (Masterarbeit 5.3 und 5.4): Mit „Soll“ entsteht je Geschoss ein Knick in den
Horizontalverschiebungen, weil immer auf die Sollachse zurückgebaut wird; wird die Decke später als die Stützen
betoniert, entstehen kleine Knicke in der Decke über den Stützen. Mit „folgt“ summiert sich die Schiefstellung
(9-Geschosser: größte Horizontalverschiebung 18,5 statt 28 mm). Je größer die Seitenverschiebung, desto wichtiger
die Wahl.

Später als Option: **Einbau mit Zwang** (Fertigteil mit Solllänge zwischen verschobene Knoten gezwängt, Pressen):
Vordehnung bzw. Vorkrümmung aus $\mathbf u_{akt}$. **Iterative Überhöhung** (wie ETABS „Modify Undeformed Geometry“):
Sollkoordinaten so verschieben, dass am Ende der Bauphasen die Sollgeometrie erreicht wird.

### Teil A: Eingabe

- Eine Kombination mit Ausgangszustand wird zur **Bauphase**, wenn sie eine Systemänderung hat. Im Dialog der
  nichtlinearen Kombination (Stufe 4) kommt ein Bereich „Systemänderung“ dazu: Stäbe einbauen/ausbauen, Lager setzen/
  entfernen, Gelenke schließen/öffnen, Einbau-Modus. Die Lasten der Phase sind wie bisher die Lastfälle der
  Kombination (nur das, was in dieser Phase dazukommt).
- Je Stab, Lager und Gelenk wird gespeichert, in welcher Kombination es eingebaut bzw. ausgebaut wird (`ein`, `aus`;
  fehlt der Eintrag: von Anfang an vorhanden und bleibt). Auswahl über die Grafik: Phase wählen, Stäbe selektieren,
  „in dieser Phase einbauen“ bzw. „ausbauen“. In der Grafik zur gewählten Phase sind noch nicht eingebaute Teile
  grau gestrichelt, ausgebaute fehlen.
- Das System einer Kombination ist das System ihres Ausgangszustands plus ihre eigenen Änderungen. Lastfälle und
  Kombinationen ohne Ausgangszustand rechnen am **Endsystem** (ohne Teile mit `aus`, also ohne Sprießen).
- Verkehrslast auf das fertige Bauwerk: Kombination mit Ausgangszustand „Ende letzte Phase“ (bei SOFiSTiK
  „Primärlastfall“), schon mit Stufe 4 möglich.

### Teil A: Ausgabe

- je Phase der Gesamtzustand und wahlweise der Zuwachs der Phase (Verformung, Schnittgrößen, Lagerkräfte),
- Umhüllende max/min über alle Phasen („Im einzelnen Bauzustand kann es zu höheren Beanspruchungen kommen als im
  Gesamtsystem“, Masterarbeit 4.3),
- Zuwächse als Bausteine für Kombinationen mit eigenen Teilsicherheitsbeiwerten (SOFiSTiK-Differenzlastfälle:
  Eigengewicht 1,35, Kriechen 1,0 oder 0) nur, solange alles linear bleibt; bei nichtlinearen Federn gesperrt.

### Teil B: Kriechen und Schwinden

**Verfahren** (Masterarbeit 4.3/4.4, „Method of Initial Strains“ nach Kraus): Zeitschritte, je Schritt
Kriechdehnung und -krümmung aus der gespeicherten Spannungsgeschichte (Boltzmann), angesetzt als Vordehnung und
Vorkrümmung ($\Delta\mathbf P_\varepsilon$ im Stabzustand). Je Stab werden die Zuwächse der Schnittgrößen je Schritt
gespeichert ($t_i$, $\Delta N_i$, $\Delta M_i$ an mehreren Stellen):

$$\Delta\varepsilon_{cc}(t_n \to t_{n+1}) = \sum_i \frac{\Delta N_i}{E A}\,\big[\varphi(t_{n+1},t_i) - \varphi(t_n,t_i)\big],
\qquad \Delta\kappa_{cc}(x) = \sum_i \frac{\Delta M_i(x)}{E I}\,\big[\dots\big]$$

dazu $\Delta\varepsilon_{cs} = \varepsilon_{cs}(t_{n+1},t_s) - \varepsilon_{cs}(t_n,t_s)$. Kriechzahl und Schwindmaß nach
EC 2 Anhang B (Kriechzahl auf $E_c = 1{,}05\,E_{cm}$ bezogen).

**Abweichungen von der Masterarbeit:**

- *Spannungszuwachs des laufenden Schritts mitnehmen*: Die Masterarbeit setzt die Spannung im Schritt konstant
  (explizit). Bei veränderlichen Spannungen ist das von der Schrittweite abhängig ($\Delta\varphi$ bis 1,18 in 5.3);
  im langen Endintervall weichen Excel und SOFiSTiK stark voneinander ab (Kern: $\Delta N$ = 44 statt 23 kN). Hier:
  der Zuwachs $\Delta N_{n+1}$ wirkt ab Schrittmitte mit (Trapezregel, Bažant), gelöst in der vorhandenen
  Newton-Schleife.
- *Schritte nach $\Delta\varphi$*: Zeitschritte logarithmisch geteilt, so dass $\Delta\varphi$ je Schritt eine Grenze
  (z. B. 0,1) nicht überschreitet, statt gleich langer Schritte. Testkriterium: Ergebnis unabhängig von der Schrittzahl.
- *Krümmungsverlauf*: Die Masterarbeit nimmt $\kappa$ linear zwischen den Stabenden an. Mit Elementlasten ist $M$
  parabelförmig; deshalb $\Delta M$ an Anfang, Mitte, Ende speichern und $\kappa_0(x)$ quadratisch ansetzen
  (Elementlasten der Vorkrümmung wie bei der Temperatur, nur veränderlich). Schubverformung beim Timoshenko-Balken
  sinngemäß mit $\gamma_0 = \Delta V/(G A_s)\cdot\Delta\varphi$.
- Der Vergleichswert 780 kN der Relaxation (Masterarbeit 4.5.2) ist $N_0\,e^{-\varphi}$ nach Dischinger und keine
  exakte Lösung für die EC-2-Kriechfunktion; als Referenz dient eine eigene Nachrechnung in Python mit sehr feinen
  Schritten.

**Eingabe Teil B:** je Phase Zeitpunkt bzw. Dauer, reine Kriechphasen ohne Last mit Anzahl Schritte (oder
$\Delta\varphi$-Grenze); je Stab bzw. Material Betonparameter (Festigkeitsklasse, Zementklasse, relative
Luftfeuchte, $h_0$ aus dem Querschnitt, Herstellzeitpunkt = Phase des Einbaus, Betonalter beim Einbau),
Schalter: Kriechen, Schwinden, $E(t)$, „Schwinden vor dem Einbau ansetzen“ (SOFiSTiK: nein; in der Masterarbeit nur
global, hier je Stab, damit Fertigteile und Ortbeton gemischt werden können). Stahl und Holz ohne Kriechen.

**Später:** Kelvin- oder Dirichlet-Ketten statt voller Spannungsgeschichte (wenige Zustandsgrößen je Stab), Bewehrung
und Rissbildung nicht vorgesehen.

### Tests

| Test | Inhalt | Vergleichswert |
|---|---|---|
| t30a | Stiel und Riegel (Masterarbeit 4.5.5, eigene Zahlen): Stiel mit $H = 100$ kN, dann Riegel als Kragarm mit $V = 50$ kN; a) Soll, a2) Soll ohne Versatz, a3) Lage folgt | $M_A = 700$ / 700 / 702,22 kNm, $w_C$ = 223,40 / 225,06 / 227,29 mm (Handrechnung mit starrem Arm), $u_C$ = 50,00 bzw. 94,81 mm ✓ |
| t30b | Kragarm, dann Fachwerkstab als Stütze spannungslos eingebaut, zweite Last | $N = -3{,}077$ kN, $M_A = 67{,}69$ kNm; Endsystem $-6{,}154$ kN, 55,38 kNm ✓ |
| t30c | 9-geschossiger Rahmen nach Rahmig: Geschosshöhe 3,00 m, Kern – 2,00 m – Mittelstütze – 6,00 m – Außenstütze, Füße eingespannt, Ecken biegesteif; Kern $b = h = 1{,}0$ m, Stützen $b = h = 0{,}2$ m, Riegel $b = 1{,}0$ m, $h = 0{,}2$ m; C25/30; je Phase ein Geschoss mit $g = 10$ kN/m auf 8 m, kein Eigengewicht | Auflagerkräfte 96 / 365 / 259 kN (Excel = SOFiSTiK, Summe 720 kN): App 96,04 / 364,53 / 259,43 ✓; Endsystem auf einmal 158,79 / 284,10 / 277,11 kN; Verschiebung der rechten Ecke (Poster: Betrag $\sqrt{u^2 + w^2}$ an Knoten 6 über die Geschosse) Bauphasen 0,64 … 4,29 (Geschoss 7) … 2,29 mm, Gesamtsystem oben 12,52 mm, deckungsgleich mit der Poster-Kurve (StaR², Systemwechsel, MicroFe) ✓ |
| t30d | Gelenk schließen: zwei Einfeldträger 2 × 6 m mit $q = 10$ kN/m, dann durchlaufend mit nochmals $q$; d2) Gelenk öffnen: erst durchlaufend, dann Gelenk auf mit nochmals $q$ | $M_B = -45$ kNm, $B = 135$ kN (Endsystem $-90$ / 150); d2: $M_B = -45 \to 0$, $B = 75 \to 120$ kN ✓ |
| t30e | Sprieße ausbauen (Bauphase ohne Last): Kragarm mit Fachwerkstab als Sprieße | $N = -3{,}077$ kN, $M_A = 27{,}69 \to 40$ kNm, $w_B = 4{,}444$ mm ✓ |
| t30f | Lager in verschobener Lage setzen, dann entfernen: Kragarm, Lager an der Spitze erst in K2 | K2: $B = 10$ kN, $w_B$ bleibt 4,444 mm; K3 nach Entfernen $M_A = 80$ kNm, $w_B = 8{,}889$ mm; Endsystem ohne das Lager ✓ |
| t31a | Einfeldträger mit Einzellast, Kriechen bei konstanter Spannung (Masterarbeit 4.5.3); a2 ein Stab mit Gleichlast (Verformung im Stab) | 11,405 → 50,664 mm (φ = 3,6144 statt 3,6156 in der Masterarbeit), unabhängig von der Schrittzahl ✓; a2: 5,346 → 23,749 mm ✓ |
| t31b | Stütze mit Kriechen und Schwinden (4.5.4) | 3,98 mm ✓; mit Schwinden vor dem Einbau 4,20 mm ✓ |
| t31c | Rückkriechen (4.5.1, geschlossen) und c2 Relaxation (4.5.2, Volterra-Gleichung in Python mit feinen Schritten) | 4,292 / 1,725 mm ✓; N = 124,49 kN von 1000 kN (App mit Δφ ≤ 0,1: 124,03, mit 0,01: 124,47) ✓ |
| t31d | Zweifeldträger mit Systemwechsel nach 30 Tagen (5.1, InfoCAD-Handbuch S. 161–162) | $M_B$ = −68,26 kNm (Excel −68,5, SOFiSTiK −69,0), Feld 76,1 (Excel 76,0) ✓ |
| t31a3 | wie t31a mit $E(t)$ | $11{,}405\,(1/0{,}9508 + \varphi/1{,}05) = 51{,}25$ mm, ohne Dauer 11,995 mm ✓ |
| t31e | Zweifeld-Rahmen mit Stahl-Außenstützen und Betonmittelstütze (5.2), Bemessungswerte (1,35 G, 1,5 Q, Kriechen unter 1,35 G + 0,3 q); e2 mit $E(t)$ | e2: Bauphasen 133,34 / 268,60 / 406,60 und 438,74 / 873,64 / 1303,09 kN (SOFiSTiK 133,4 / 268,7 / 406,7 und 438,8 / 873,6 / 1303,0) ✓; Ende außen 946,9 kN (Excel 949, SOFiSTiK 951,9), innen 2887,2 kN (SOFiSTiK mit Kriechen 2877,3; die 2938 kN der Masterarbeit sind ohne Kriechen, weil es innen entlastet) ✓; Kriechumlagerung außen +25,6 kN gegen +30,6 bei SOFiSTiK (Schwindbeginn, $h_0$ und 9 Kriechschritte dort nicht genau bekannt) |
| t31f, f2 | wie t31b bzw. t31c2, aber Fachwerkstäbe | 3,980 / 4,200 mm; $N = -124{,}03$ kN (wie Biegestab) ✓ |
| t32a–d | Zeitverlauf (Sprung, ohne Dämpfung) am Ende einer Kette: Sprieße ausgebaut, Lager entfernt, Kriechen, Stab noch nicht eingebaut | max $w$ = 13,333 / 2,500 mm, max $u$ = 16,840 mm, 13,333 mm; Zeitpunkte π/ω ✓ |


### Umsetzung Schritt 1 (6. Dezember 2026): Stäbe ein- und ausbauen

- Dialog der nichtlinearen Kombination: Häkchen „Bauphase“, Felder „Stäbe einbauen“ / „Stäbe ausbauen“ (Nummern der
  Eingabestäbe, z. B. `3; 5-7`) und Einbau-Modus (Lage folgt, Höhe Soll / Soll / folgt). Ein Stab darf nur in einer
  Phase eingebaut und nur in einer späteren ausgebaut werden. Eine Kette mit einer Bauphase beginnt ohne die
  einzubauenden Stäbe; Kombinationen ohne Bauphase rechnen am Endsystem (ohne ausgebaute Stäbe).
- Sobald eine Bauphase vorkommt, wird immer nichtlinear über die Kombinationen gerechnet (wie „Materialeigenschaften
  nichtlinear“, mit Hinweis in der Ausgabe).
- Elementzustand `u_akt` (Verschiebungen beim Einbau), Kräfte aus $\mathbf u - \mathbf u_{akt}$; Freiheitsgrade
  ohne aktiven Stab werden festgehalten.
- **Bezugsverschiebung neuer Knoten:** Knoten, die erst mit der Phase hinzukommen, werden nach dem Einbau-Modus
  verschoben (z. B. „Lage folgt“: wie der bekannte Nachbarknoten in $x$, Höhe Soll) und merken sich diese
  Verschiebung. Der Versatz eines Stabendes ist globale Verschiebung beim Einbau minus Bezugsverschiebung des Knotens;
  die Stabgeometrie liegt an der verschobenen Lage. Damit greifen Lasten an neuen Knoten an der verschobenen Stelle an
  (t30a3: $M_A = 400 + 50 \cdot 6{,}0444 = 702{,}22$ kNm).
- Gestaffelte Kette als Ausgangszustand des Zeitverlaufs: umgesetzt in 6b, Schritt 5.

### Umsetzung Schritt 2 (7. Dezember 2026): Lager und Gelenke

- Dialog der Bauphase: „Lager setzen“ / „Lager entfernen“ (Knoten-IDs; es gilt das im Knotendialog eingegebene
  Lager des Knotens mit allen starren Richtungen und Federn) und „Gelenke schließen“ / „Gelenke öffnen“
  (Stabnummer mit `a` = Anfang, `e` = Ende, ohne Buchstabe beide Enden; es gelten die in den Stabeigenschaften
  eingegebenen Gelenke, keine Federgelenke). Ein Lager mit „setzen“ fehlt bis zu dieser Phase, eines mit
  „entfernen“ ist bis dahin da. Ein Gelenk mit „schließen“ ist bis dahin offen, eines mit „öffnen“ bis dahin
  geschlossen; beides an einem Gelenk geht in verschiedenen Phasen. Das Endsystem (Kombinationen ohne Bauphase in der
  Kette) hat den Zustand nach allen Phasen.
- Eine Bauphase darf ohne Lastfall sein (nur Systemänderung, z. B. Sprieße ausbauen, Lager entfernen).
- **Lager:** Die starren Richtungen werden wie beim Lager mit Ausfall frei und bekommen eine intern sehr steife Feder
  ($c = 10^6 \cdot$ größte Diagonale); diese Feder wird mit der Phase ein- bzw. ausgeschaltet. Beim Setzen merkt sie
  sich die Knotenverschiebung $u_{akt}$ und hält den Knoten dort fest (Kraft $c\,(u - u_{akt})$); beim Entfernen
  geht ihre Kraft über das Residuum als Last auf das System. Knotenfedern des Lagers ebenso mit Federweg ab $u_{akt}$.
  Ein Knoten mit noch nicht gesetztem Lager gilt beim Einbau neuer Stäbe nicht als „bekannt“.
- **Gelenke:** Der Gelenkfreiheitsgrad $\Delta_G$ bleibt; ein geschlossenes Gelenk ist eine sehr steife lineare
  Feder zwischen $\Delta_G$ und Knoten wie ein Federgelenk ($c = 10^6 \cdot$ Steifigkeit des Stabendes in dieser
  Richtung, z. B. $4EI/L$), spannungslos bei der Federverformung $s_{ref}$ beim Schließen: $F = c\,(\mathbf b^T
  \mathbf u - s_{ref})$. Öffnen schaltet die Feder ab, das Gelenkmoment geht als Last auf das System.
- **Konvergenz:** Bei diesen steifen Federn ist die Federkraft die Differenz großer Terme; ihr Rundungsfehler
  (etwa $10^{-16} \cdot c\,|s|$) begrenzt die erreichbare Genauigkeit des Residuums. Die Kraftkonvergenz gilt daher
  als erreicht, wenn das Residuum unter $10^{-14} \cdot \sum c\,|s|$ liegt (sonst wäre eine Toleranz wie
  $10^{-12}$ nicht erreichbar).
- Offen: vorgegebene Knotenverformung am Ende eines Stabs, dessen Gelenk geschlossen wird, geht nicht in $s_{ref}$
  ein. Dynamik ohne Ausgangszustand bzw. mit Lastfall als Ausgangszustand: Eingabesystem; mit einer Kombination
  als Ausgangszustand: System am Ende ihrer Kette (6b, Schritt 5).

### Umsetzung Schritt 3 (7. Dezember 2026): Ausgabe je Phase

- Nach der Rechnung sind wieder alle Teile aktiv; je Kombination wird deshalb der Systemzustand gespeichert
  (`bau_zustand_komb` in `rechnen.ts`: Status je Stab aktiv / noch nicht eingebaut / ausgebaut, gesetzte Lager,
  geschlossene Gelenke, Ausgangszustand). Grafik und PDF fragen ihn über `bau_stab_status`, `bau_lager_gesetzt`,
  `bau_gelenk_status` ab.
- **Text und PDF:** unter der Überschrift der Kombination eine Zeile „System der Bauphase: noch nicht eingebaut:
  Stäbe …; ausgebaut: …; ohne Lager: Knoten …; Gelenke geschlossen/offen: …“ (bei Kombinationen ohne Bauphase
  „Endsystem: …“, nur wenn etwas fehlt oder geschaltet ist). Schnittgrößen nur der eingebauten Stäbe.
- **Grafik:** noch nicht eingebaute Stäbe grau gestrichelt, ihre Knoten grau; ausgebaute Stäbe fehlen. Lager, die
  in der Phase nicht da sind, ohne Symbol und Kraft; geschlossene Gelenke ohne Gelenksymbol. Verformungen,
  Zustandslinien und Elementlasten nur an eingebauten Stäben.
- **Zuwachs der Bauphase** (Bedienfeld, Häkchen): Verformungen, Zustandslinien und Lagerkräfte als Differenz zum
  Ausgangszustand der Kombination, mit eigenem Maßstab. Bei einem neu eingebauten Stab zählt die Verformung ab der
  Lage beim Einbau (die Schnittgrößen sind beim Einbau null). Eingefügte Extremstellen entfallen im Zuwachs.
- **Umhüllende:** die vorhandene Auswahl „alle Kombinationen“ (max/min) überspringt je Kombination die Stäbe, die
  dort nicht eingebaut sind. Eine Umhüllende nur über die Phasen einer Kette gibt es nicht eigens; dafür reichen
  die Kombinationen der Bauphasen (ohne zusätzliche Endsystem-Kombinationen).
- App-Test: Modell-Feld `apptest.bau_grafik` ([[Kombination, Zuwachs], …]) zeichnet die Grafik und gibt Status,
  Momente an den Stabenden, größte Verschiebung und Lagerkräfte aus (`bau_grafik_werte` in `grafik.ts`); t30e
  zusätzlich mit PDF.

### Umsetzung Teil B, Schritt 1 (7. Dezember 2026): Kriechen und Schwinden

- `kriechen_ec2.ts`: Kriechzahl und Schwindmaß nach EC 2 Anhang B (ohne Temperatureinfluss), Betonparameter `TBeton`
  am Querschnitt (Dialog: aufklappbarer Bereich „Kriechen und Schwinden“; Datei: `qswerte[i][19]`, `null` = ohne).
  $h_0 = 0$: $2A/u$ aus Breite und Höhe.
- Kombination: `dauer` (Tage nach dem Aufbringen der Lasten) und `dphi` (Grenze je Zeitschritt). Eine Kombination mit
  Dauer rechnet über `nonlinear()` (wie Bauphasen, auch ohne „Materialeigenschaften nichtlinear“).
- Element (`timoshenko_beam.ts`, `kr_*`): Vordehnung, Gleitung und Vorkrümmung an Anfang, Mitte, Ende je Abschnitt
  (Abschnitte an Einzellasten geteilt), Spannungsgeschichte als Zuwächse von $N$, $V$, $M$ an diesen Stellen.
  Einspannkräfte über den Kragarm (Endverformung exakt integriert, dann $-\mathbf K\,\mathbf d_0$), Verformung im Stab
  mit der Teillösung bei festgehaltenen Enden. Zuwachs des laufenden Schritts implizit:
  $\mathbf S = (\mathbf K\mathbf e + \mathbf r + \varphi_h\mathbf S_n)/(1+\varphi_h)$, Tangente $\mathbf K/(1+\varphi_h)$,
  $\varphi_h = \varphi(t_{n+1}, \sqrt{t_n t_{n+1}})/1{,}05$.
- Zeitschritte: $\Delta\varphi$ der Spannungen aus Lasten und Systemänderungen $\le$ `dphi`, Betonalter je Schritt
  höchstens $\times 1{,}5$ (sonst wäre ein Schritt bei reinem Schwinden zu grob). Der Zuwachs aus den Zeitschritten selbst
  zählt für die Grenze nicht mit, sonst würden die Schritte nach dem Belasten winzig.
- Ausgabe: Zeitpunkt und Anzahl der Zeitschritte in der Systemzeile (Text, PDF).

### Umsetzung Teil B, Schritt 2 (7. Dezember 2026): E(t), Zeitschritte in der Tabelle, Zweifeld-Rahmen

- $E(t)$ als Schalter am Querschnitt (`TBeton.e_t`): $E_{cm}(t)/E_{cm} = \beta_{cc}(t)^{0{,}3}$ (EC 2, 3.1.2). Gerechnet
  bleibt mit der Steifigkeit $E$ (28 Tage); der Zuwachs aus Lasten und Systemänderungen bekommt die Vordehnung
  $(E/E(t) - 1)\,\Delta/E$ (Fixpunkt mit Gleichgewichtsiterationen, konvergiert schnell, da der Faktor klein ist), der
  Zuwachs im Zeitschritt $\varphi_h + E/E(t_m) - 1$. Damit gilt $J(t,\tau) = 1/E(\tau) + \varphi(t,\tau)/(1{,}05\,E)$.
- Gibt es Stäbe mit Betonparametern, rechnen alle Kombinationen über die Laststeigerung (auch ohne Dauer, für $E(t)$).
- Zeitschritte erscheinen in der Tabelle der Laststeigerung mit „t = … Tage“ bei den Ereignissen, die Kontrollverschiebung
  zeigt den Kriechverlauf (senkrechte Äste in der Last-Verformungs-Kurve).

### Umsetzung Teil B, Schritt 3 (7. Dezember 2026): Verformung über der Zeit

- Jeder Schritt der Laststeigerung trägt bei Modellen mit Betonstäben die Zeit `t` (Tage ab Beginn der Kette).
  Ergebnis-Tab und PDF zeigen unter der Last-Verformungs-Kurve die Kontrollverschiebung über der Zeit für die ganze
  Kette (Zeitachse $\log_{10}(1+t)$, Marken 1, 10, 100, … Tage); Lastschritte erscheinen als senkrechte Äste beim
  Zeitpunkt ihrer Phase. Test: t31c mit PDF.

### Umsetzung Teil B, Schritt 4 (7. Dezember 2026): Kriechen in Fachwerkstäben

- `CTruss` (nur Stabtyp „normal“, nicht „nur Zug“/„nur Druck“) bekommt dieselben `kr_*`-Methoden wie der Biegestab,
  aber nur mit der Normalkraft (Mittel aus Anfang und Ende) und einer gleichmäßigen Vordehnung $\varepsilon_0$:
  $N = (EA(\varepsilon - \varepsilon_0) + \varphi_h N_n)/(1 + \varphi_h)$, Steifigkeit $EA/(1+\varphi_h)$,
  Schwinden, $E(t)$ und Schwinden vor dem Einbau wie beim Biegestab.
- Tests: t31f (t31b mit Fachwerkstäben, 3,98 / 4,20 mm), t31f2 (t31c2 als Fachwerkstab, Relaxation 124,03 kN).
- Beobachtet: ein Knoten, an dem nur Fachwerkstäbe hängen (Stabwerk, frei oder mit drehbarem Lager), machte das
  Gleichungssystem singulär, linear wie nichtlinear (nur in Bauphasen nicht, dort hält `bau_gleichungen` die
  Verdrehung fest). Behoben in V3.3.0: `calc_neq_and_springs` hält die Verdrehung solcher Knoten fest; die Grafik
  zeichnet Lager nach `L_org[2]` statt nach der Gleichungsnummer. Test t33a/b.

### Umsetzung Teil B, Schritt 5 (7. Dezember 2026): Bauphasen und Kriechen als Ausgangszustand des Zeitverlaufs

- **Entscheidung des Nutzers:** Eigenformen und Zeitverlauf rechnen mit dem **System am Ende der Kette** des
  Ausgangszustands (ausgebaute Stäbe fehlen, noch nicht eingebaute ebenso, entfernte bzw. noch nicht gesetzte Lager
  fehlen, Gelenke mit Bauphase im Zustand am Ende der Kette).
- Ist der Ausgangszustand eine Kombination und hat das Modell Bauphasen, die Kette mehrere Glieder oder Kriechen
  (Dauer > 0), geht der Ausgangszustand über `nonlinear(…, nur_komb)` wie beim nichtlinearen Zeitverlauf (auch ohne
  nichtlineare Federn). Die Lager mit Bauphase werden dafür auch in der Dynamik freigegeben und als steife Federn
  gerechnet (`zv_bau_lager_frei` in `calc_neq_and_springs`).
- `nonlinear()` merkt sich den Systemzustand am Ende der Kette (`zv_bau_zustand`); `zv_endsystem()` schaltet danach
  Stäbe, Lagerfedern und Gelenkfedern auf diesen Zustand und nummeriert die Gleichungen neu: Freiheitsgrade ohne
  aktives Element und die starren Richtungen gesetzter Lager fallen heraus (Knoten-`L` und Element-`lm`). Gesetzte
  Lager sind damit für den dynamischen Zuwachs echte starre Lager, geschlossene Gelenke bleiben steife Federn. Im
  Endsystem fehlende Lager liefern keine Lagerkräfte (`zv_lager_weg`). Der Zustand bleibt nach der Rechnung, damit
  die Grafik die fehlenden Stäbe weglässt.
- Kriechen wirkt nur im statischen Ausgangszustand; der dynamische Zuwachs rechnet mit $E$ (nicht $E/(1+\varphi)$).
- Eine Bauphase ohne Lastfall ist jetzt auch bei Dynamik erlaubt; der Hinweis „Ausgangszustand und Laststeigerung
  … werden hier überlagert“ entfällt bei Dynamik.
- Ausgabe: unter dem Ausgangszustand „Kriechen und Schwinden bis t = … Tage nach Beginn der Kette“ bzw.
  „Eigenformen und Zeitverlauf mit dem System am Ende der Kette (…)“, ebenso im Eingabeblock des PDF.
- App-Test: `runner.mjs` meldet jetzt auch `console.error` der App (abgefangene Ausnahmen in `calculate`).
- Tests t32a–d (Sprung ohne Dämpfung, max = statisch + 2 F/k bei t = π/ω): a) Sprieße ausgebaut, ω = 15 statt 18,03;
  b) Lager entfernt, ω = 42,43 statt 90,71; c) Kriechen 140 Tage, ω mit E; d) Ausgang vor dem Einbau eines Stabs
  (Knoten ohne Stab fällt heraus).
- Nicht umgesetzt: nichtlineare Federn (FNA) in Stäben, die am Ende der Kette fehlen, werden nicht gesondert
  behandelt; Lastfall als Ausgangszustand bleibt Th. I. O. am Eingabesystem.

### Entscheidungen (6. Dezember 2026)

1. **Standard-Einbau-Modus** ist „Lage folgt, Höhe Soll“; „Soll“ und „folgt“ wählbar je Stab.
2. **Versatz (Exzentrizität)** wird standardmäßig angesetzt, ist aber abschaltbar (zum Vergleich, z. B. mit
   Programmen ohne Versatz).
3. **Eingabe der Systemänderung im Dialog der nichtlinearen Kombination** (Bereich „Systemänderung“), keine eigene
   Liste „Bauablauf“.
   Am 7. Dezember 2026 neu überlegt, siehe Abschnitt „Bauablauf als eigene Liste (Stufe 6c)“.
4. **Teil B nur nach EC 2** (Anhang B); MC 2010 entfällt.

## Bauablauf als eigene Liste (Stufe 6c, Entwurf vom 7. Dezember 2026)

**Anlass:** Beim Tutorial zu den Bauzuständen (`doku/tutorial_bauzustaende/`) ist aufgefallen, dass Bauphasen als
gewöhnliche Kombinationen nicht gut zu den Nachweisen danach passen. Auf das fertige (oder halb fertige) Bauwerk
sollen weitere Einwirkungen gerechnet werden: Wind von rechts *oder* von links (schließen sich aus), Anprall,
Erdbeben nach EC 8 (Antwortspektrum, Pushover, Zeitverlauf). Alle brauchen den Zustand nach dem Bauablauf als
Ausgangszustand.

### Was heute geht und was stört

Heute ist der Bauablauf eine Kette von Kombinationen mit Häkchen „Bauphase“. Weitere Kombinationen können vom Ende
einer Phase ausgehen (K8 Wind rechts und K9 Wind links mit Ausgangszustand K6); die Kette verzweigt sich, `kette()`
läuft für jeden Zweig zurück bis „unbelastet“. Das funktioniert, hat aber Nachteile:

1. **Unübersichtlich:** Bauphasen und Nachweiskombinationen stehen in einer Liste. Man muss wissen, welche
   K-Nummer das Ende des Bauablaufs ist. Das Häkchen „Bauphase“ muss auch an der ersten Phase gesetzt werden, die
   nichts ändert (sonst rechnet sie am Endsystem) – im Tutorial als typischer Fehler beschrieben.
2. **Rechenzeit:** Jeder Zweig rechnet die ganze Kette neu, mit Kriechen über viele Zeitschritte.
3. **Keine Umhüllende** über Kombinationen, die sich ausschließen (max/min über Wind rechts/links).
4. **Teilsicherheitsbeiwerte:** Der Zustand nach dem Bauablauf lässt sich nicht einfach mit $\gamma_G = 1{,}35$
   hochrechnen, sobald etwas nichtlinear ist (Ausfall, Fließen, Kriechen, Th. II. O.).

### Vorschlag

**Eigene Liste „Bauablauf“** im Register Kombinationen, über der Kombinationstabelle:

- Phasen B1, B2, …, Bn in fester Reihenfolge. Jede Phase setzt **immer** die vorige fort, B1 beginnt unbelastet
  am Anfangssystem. Kein Ausgangszustand zum Auswählen, kein Häkchen „Bauphase“.
- Je Phase: Bezeichnung, **Lastfälle mit Faktoren** (nur was in der Phase dazukommt, Faktor −1 zum Wegnehmen, z. B.
  Ausschalen), **Systemänderung** (Stäbe ein/aus, Einbau-Modus, Lager setzen/entfernen, Gelenke schließen/öffnen,
  wie heute), Aufbringen (voll, $n$ Schritte), **Dauer** und $\Delta\varphi$ für Kriechen und Schwinden.
- Eingabe: eine zweite Instanz von `dr-tabelle` mit den Spalten Bezeichnung und Lastfälle (wie die
  Kombinationstabelle, die Komponente selbst bleibt unverändert), darunter je Phase ein Knopf mit dem Dialog für
  Systemänderung, Aufbringen und Dauer (heutiger Dialog ohne Ausgangszustand und Laststeigerung).
- Rechnung immer über `nonlinear()` wie heute bei Bauphasen.

**Kombinationen** werden wieder reine Nachweiskombinationen:

- Ausgangszustand: „unbelastet“, „Ende von K$k$“ (Laststeigerung, wie Stufe 4) oder neu **„Bauablauf, Ende von
  B$k$“**. Das System der Kombination ist dann das System am Ende von B$k$ – Wind am halb fertigen Rahmen ist so
  ein normaler Bauzustandsnachweis.
- Kombinationen ohne Ausgangszustand rechnen am **Endsystem** = System am Ende von Bn (wie heute: ohne ausgebaute
  Teile).
- Wind rechts, Wind links, Anprall usw. sind getrennte Kombinationen mit demselben Ausgangszustand. Sie schließen
  sich damit von selbst aus; zusammen werden sie erst in der Umhüllenden (Stufe 6d).
- Die Felder `bauphase`, `stab_ein` … verschwinden aus `kombination_nl`.

**Dynamik und EC 8:**

- Zeitverlauf und Eigenformen: Ausgangszustand „Bauablauf, Ende von B$k$“ (heute über eine Kombination mit Kette,
  Stufe 6b Schritt 5), System am Ende von B$k$.
- Pushover: Kombination mit Ausgangszustand B$k$, dann horizontale Last steigern bzw. Wegsteuerung.
- Antwortspektrum (später): Grundzustand B$k$ plus $\pm E$ aus der modalen Überlagerung am System von B$k$.

### Zustand sichern statt neu rechnen

Am Ende jeder Phase wird der Zustand gesichert, Kombinationen und Zeitverlauf laden ihn nur noch. Zum Zustand
gehören: Verschiebungen ($u$, $u_{gesamt}$), je Element der bestätigte Zustand ($\mathbf F_{el,best}$,
$\mathbf u_{el,best}$, Federgesetze, Kriechgeschichte, Gelenke mit Bauphase, Versatz beim Einbau), aktive Stäbe und
Lager, Lage neuer Knoten (`bau_bezug`), Zeit $t$ (Kriechen). Dazu bekommen Elemente und Federgesetze
`zustand_sichern()` / `zustand_laden()` – in Stufe 4 schon als spätere Erweiterung vorgesehen.

Umsetzung in zwei Schritten: zuerst wie heute neu rechnen (Bauablauf läuft je Kombination bis B$k$, keine neue
Schnittstelle), danach Sichern und Laden. Die Ergebnisse müssen gleich bleiben (App-Tests).

### Überlagerung bei linearen Nachweisen

Ist die Kombination selbst linear (Th. I. O., keine wirksamen nichtlinearen Federn, kein Ausfall, kein Kriechen in
der Kombination), dann gilt

$$\text{Ergebnis} = \text{Zustand am Ende von B}k + \text{lineare Rechnung der eigenen Lasten am System von B}k .$$

Das ist dasselbe, was die nichtlineare Fortsetzung liefert, nur ohne Iteration. Wichtiger: Die eigenen Lasten
lassen sich dann frei mit Faktoren kombinieren und überlagern (z. B. EC 0 mit Wind als Leiteinwirkung,
Antwortspektrum $\pm E$). Bei nichtlinearen Kombinationen wird immer vom gesicherten Zustand aus weitergerechnet.

### Teilsicherheitsbeiwerte auf den Bauablauf

Die Lasten des Bauablaufs stehen mit ihren Faktoren in den Phasen. Für Tragfähigkeit ($\gamma_G = 1{,}35$) und
Gebrauchstauglichkeit (1,0) braucht man denselben Ablauf mit anderen Faktoren. Möglichkeiten:

- **a) Faktor am Bauablauf:** ein Faktor $\gamma$ für alle Phasenlasten, je Kombination wählbar („Bauablauf mit
  1,35“). Dann gibt es je verwendetem Faktor einen gesicherten Ablauf.
- **b) Mehrere Bauabläufe:** Liste von Bauabläufen (A, B, …) mit eigenen Phasen, z. B. für Bauvarianten. Größerer
  Umfang bei Eingabe und Ausgabe.

Vorschlag: a), b) nur, wenn Bauvarianten wirklich gebraucht werden.

### Ergebnisse

- In der Auswahl im Register Ergebnisse stehen vor den Kombinationen die Phasen B1 … Bn (Gesamtzustand und
  „Zuwachs der Bauphase“ wie heute).
- Umhüllende über alle Phasen (schon in Teil A vorgesehen).
- Text- und PDF-Ausgabe: eigener Abschnitt „Bauablauf“ vor den Kombinationen, bei Kombinationen die Zeile
  „Ausgangszustand: Bauablauf, Ende von B$k$“.

### Umhüllende über Kombinationen (Stufe 6d)

Getrennte Stufe: max/min der Schnittgrößen, Verformungen und Lagerkräfte über eine gewählte Menge von
Kombinationen (z. B. „Wind“ = K8, K9), je Stab mit zugehörigen Werten. Später auch Gruppen nach EC 0
(sich ausschließende veränderliche Einwirkungen).

**Entscheidungen (9. Dezember 2026):**

1. **Mehrere benannte Umhüllende:** neue Tabelle „Umhüllende“ im Tab Kombinationen, je Zeile Bezeichnung und
   Liste der Kombinationen, z. B. „GZT: 1-4; 7“ oder „Bau: B1-B6“ (Kombinationen K$j$ als $j$ oder K$j$,
   Bauphasen als B$k$, Bereiche mit „-“, Trenner „;“, „,“ oder Leerzeichen). Dateiformat: Liste `umhuellende`
   mit `[Bezeichnung, Liste]`, fehlt in alten Dateien.
2. **„alle Kombinationen“ wird eine echte Umhüllende:** statt der übereinandergezeichneten Zustandslinien je
   Stelle max- und min-Linie (dunkelblau max, dunkelrot min) mit der maßgebenden Kombination.
3. **Schritt 1 nur Grafik N, V, M.** Spannungen $\sigma$, Tabellen und PDF folgen.

**Schritt 1 (umgesetzt, 9.12.2026):**

- Die Umhüllende wird nicht gerechnet, sondern beim Zeichnen aus den Zustandslinien der Kombinationen gebildet
  (`draw_huelle_sg` in `grafik.ts`, Eingabe in `umhuellende.ts`). Je Element werden die Stellen aller
  Kombinationen vereinigt, dazwischen linear interpoliert; an Sprüngen (zwei Zeilen an derselben Stelle, z. B.
  Einzellast) gelten linker und rechter Grenzwert getrennt. Stäbe, die in einer Bauphase nicht eingebaut sind,
  zählen in dieser Phase nicht mit.
- Auswahl in der Liste der Ergebnisse hinter „alle Kombinationen“; ungültige Zeilen (z. B. K4 bei drei
  Kombinationen) erscheinen ausgegraut mit „(ungültig: …)“.
- Beschriftung je Eingabestab: Werte an beiden Enden und der größte bzw. kleinste Wert im Inneren, wenn er über
  den Endwerten liegt, jeweils mit der maßgebenden Kombination, z. B. „221,15 kNm (B4)“. Unter dem Cursor
  „max M = … (K1)“ bzw. „min M = …“.
- Verformungen und Spannungslinien zeigen bei einer gewählten Umhüllenden wie bei „alle Kombinationen“ die
  einzelnen Kombinationen, aber nur die der Umhüllenden.

**Schritt 2 (umgesetzt, 9.12.2026):**

- Auswertung gemeinsam für Grafik und Tabellen in `umhuellende.ts` (`huelle_element`: N, V, M, $\sigma_o$,
  $\sigma_u$ je Stelle mit maßgebender Kombination; `huelle_lager`: Lagerreaktionen, Bauphasen ohne das Lager
  zählen nicht). Die Querschnittswerte für $\sigma$ (`spannung_qs`, `qs_oben_unten`) liegen jetzt dort.
- **Spannungen $\sigma$:** bei „alle Kombinationen“ bzw. einer Umhüllenden je Faser die größte Zugspannung
  (blau) und die größte Druckspannung (rot) als Betrag wie die Spannungslinien, Oberseite über, Unterseite unter
  dem Stab; Abschnitte ohne Zug bzw. Druck bleiben leer, Nulldurchgänge werden eingefügt. Beschriftet werden
  die größte Zug- und Druckspannung mit Kombination; den Querschnitt unter dem Cursor gibt es nur für eine
  einzelne Kombination.
- **Tabellen (Tab Ausdruck):** hinter den Ergebnissen der Kombinationen je Umhüllende (bei mehr als einer
  Kombination zuerst „alle Kombinationen“) die Lagerreaktionen (max/min) und je Element eine Tabelle mit
  max/min von N, V, M, $\sigma_o$, $\sigma_u$ an den Stützstellen, dazu die eingefügten Stellen, an denen die
  Umhüllende einen Extremwert hat (x mit drei Stellen). Hinter jedem Wert die maßgebende Kombination, außer
  wenn alle Kombinationen denselben Wert geben; der größte bzw. kleinste Wert einer Spalte ist fett.
- Nach Durchsicht (9.12.2026): Die max/min-Linien sind nach dem **Vorzeichen** gefärbt wie die Zustandsflächen
  (positiv dunkelblau, negativ dunkelrot, an Nulldurchgängen geteilt), nicht nach max/min – eine blaue max-Linie
  über der Stütze war verwirrend. Unter dem Cursor und an den beschrifteten Extremwerten im Inneren steht die
  Stelle $x$ vom Anfang des Eingabestabs. Option **„Flächen aller Kombinationen“** (Bedienfeld, Optionen): die
  Zustandsflächen der einzelnen Kombinationen der Umhüllenden im selben Maßstab unter den Linien (lehrreich),
  ohne deren Beschriftung.

**Schritt 3 (umgesetzt, 9.12.2026):** PDF. Die Tabellen entstehen für Ausdruck und PDF aus derselben Funktion
`huelle_bericht()` (`umhuellende.ts`). Im PDF stehen sie am Ende der Statik-Ergebnisse, je Umhüllende mit
Trennlinie; je Element Schnittgrößen und Spannungen in zwei Tabellen untereinander (Seitenbreite), Extremwerte
fett (`pdf_tabelle` mit optionalem Feld `fett`). Bei Gleichstand gilt auch bei den Lagerreaktionen die erste
Kombination (Toleranz wie bei den Stäben).

**Starre Stabenden (9.12.2026):** In der Grafik enthalten die max/min-Linien für N, V, M auch die starren
Stabenden (Werte wie bei den Zustandslinien aus den Stabendgrößen des elastischen Teils, `TStarr` an
`huelle_element`). Dort verläuft jede Kombination linear; wo sich zwei Kombinationen schneiden, hat die
Umhüllende einen Knick, diese Stellen werden eingefügt. Am Übergang zum elastischen Teil ein Sprung wie bei den
Zustandslinien. Tabellen und PDF bleiben beim elastischen Teil (wie die Tabellen der einzelnen Kombinationen),
Spannungen ebenso.

**Verformungen und Lagerreaktionen (9.12.2026):** Bei „alle Kombinationen“ bzw. einer Umhüllenden zeigt die
Grafik bei den Verformungen max/min-Linien der Verschiebung $w$ senkrecht zur Stabachse (lokal, mm, Maßstab wie
bei den Verformungen, ohne starre Enden), auf der unverformten Achse gezeichnet, Farben, Beschriftung, Stelle $x$
und Cursorwerte wie bei den Schnittgrößen. Die Biegelinien der einzelnen Kombinationen nur mit der Option
„Flächen aller Kombinationen“. Lagerreaktionen: je Lagerrichtung ein Pfeil in positiver Richtung mit
„max = … (K1) / min = … (K2)“, vorzeichenrichtig zum Pfeil; bei gleichem Wert in allen Kombinationen nur der Wert.

### Dateiformat

- neue Liste `bauablauf`: je Phase `name`, `faktoren` (je Lastfall), `aufbringen`, `n_schritte`, `stab_ein`,
  `stab_aus`, `einbau`, `lager_ein`, `lager_aus`, `gelenk_zu`, `gelenk_auf`, `dauer`, `dphi`,
- in `kombination_nl` neu `ausgang_bau` (0 = keine, sonst Nummer der Phase) und ggf. `faktor_bau`; `bauphase` und
  die Felder der Systemänderung entfallen,
- **keine Umwandlung alter Dateien nötig:** Bauphasen gibt es bisher nur auf dem Branch `federgelenke`, nicht in
  main und nicht auf den Servern. Die App-Tests t30–t32 und die Tutorial-Beispiele werden auf `bauablauf`
  umgestellt. Dateiversion bleibt 7 (noch nicht veröffentlicht).

### Auswirkungen

- Tutorial Bauzustände: einfacher (kein Häkchen, kein Ausgangszustand je Phase); Beispiele und Screenshots neu.
- `rechnen.ts`: `kette()` und `bau_ist_gestaffelt()` werden durch „Bauablauf bis B$k$, dann Kombination“ ersetzt;
  `bau_anwenden(k)` arbeitet auf Phasen statt Kombinationen; Grafik `bau_zustand_komb` je Phase.
- Kriechen in Kombinationen (Dauer an einer Nachweiskombination, z. B. Kriechen unter Verkehrslast) bleibt
  möglich; offen, ob das gebraucht wird.

### Entscheidungen (7. Dezember 2026)

1. **Ein Bauablauf mit Faktor** (Variante a), keine mehreren Bauabläufe.
2. **Ausgangszustand nach jeder Phase** wählbar („Bauablauf, Ende von B$k$“), nicht nur am Ende.
3. **Lineare Kombinationen werden überlagert** (automatisch erkannt, im Protokoll vermerkt); nichtlineare werden
   vom gesicherten Zustand aus fortgesetzt.
4. **Umhüllende (6d) später.**
5. **Kriechen auch nach dem Bauablauf:** Eine Nachweiskombination mit Ausgangszustand B$k$ darf eine Dauer haben,
   mindestens **$t = \infty$** muss möglich sein (Endkriechzahl, Endschwindmaß). Typischer Fall: Kombination
   „t = ∞“ mit Ausgangszustand Bn, ohne oder mit quasi-ständiger Last. Eine solche Kombination ist nie linear, sie
   wird immer vom gesicherten Zustand aus fortgesetzt.

### Umsetzung Schritt 1 (8. Dezember 2026): eigene Liste, neu rechnen

- Eingabe im Register Kombinationen zwischen Lastfällen und Kombinationen: Anzahl Bauphasen, Tabelle „Bauablauf“
  (`dr-tabelle`, Spalten Bezeichnung und Lastfälle, Zeilen löschen/einfügen), darunter Komponente `dr-bauablauf`
  mit Knopf B$k$ je Phase (Dialog: Lasten in $n$ Schritten, Systemänderung, Dauer, $\Delta\varphi$) und dem Schalter
  für den Versatz. Kontrollknoten haben Phasen nicht.
- Kombinationsdialog: Häkchen „Bauphase“ und Systemänderung entfallen; Ausgangszustand „unbelastet“, „Bauablauf,
  Ende von B$k$“ oder „Ende von K$j$“. Zeitverlauf: Ausgangszustand „Bauablauf, Ende der Bauphase“ $k$.
- Rechnung: `rechenliste_aufbauen()` (in `rechnen()` vor `cad_rechnen()`) stellt die Phasen als Kombinationen mit
  Bauphase vor die Kombinationen der Tabelle (`komb_r`, `nbau_r`); `nkombinationen` = Phasen + Kombinationen,
  `kombiTabelle` liest beide Tabellen. Kette, Bauzustände, Ergebnisfelder und Grafik bleiben damit unverändert.
  Beschriftung über `komb_titel()` / `komb_name()`: „Bauphase $k$“ / B$k$ bzw. „Kombination $j$“ / K$j$ in Text,
  PDF, Auswahl im Register Ergebnisse und Meldungen.
- Dateiformat wie oben (`bauablauf` mit `name` und `faktoren`, `ausgang_bau`). **Doch eine Umwandlung:** Dateien
  mit Bauphasen als Kombinationen (Branch, Vorlagen) werden beim Einlesen umgewandelt (führende Phasen, die jeweils
  die vorige fortsetzen, werden zum Bauablauf, Verweise zu `ausgang_bau`, Zeitverlauf auf „bauablauf“), mit
  Hinweis im Protokoll. Die App-Tests erzeugen das neue Format (`bauablauf_umwandeln` in `modelle.py`);
  `pruefen.py` rechnet die Überschriften auf die Nummern der Rechenliste um. Ergebnisse t30–t32 unverändert.

### Umsetzung Schritt 2 (8. Dezember 2026): Zustand sichern und laden

- Statt `zustand_sichern()` / `zustand_laden()` in jeder Elementklasse eine **allgemeine Tiefkopie**
  (`src/pages/zustand.ts`): alle eigenen Felder der Elemente samt Federgesetzen, Kriechgeschichte, Gelenken mit
  Bauphase, Einbaulage und `isActive` (mit Prototyp, Map, Set, gemeinsamen Verweisen). Ausgenommen sind die
  Ergebnisse je Lastfall bzw. Kombination (Feldnamen mit „komb“, Endung „_lf“, Verläufe entlang des Stabes,
  Extremwerte); beim Laden werden Felder an Ort und Stelle überschrieben, sodass diese Ergebnisse auch in
  verschachtelten Objekten (z. B. `gelenkfedern[].s_komb`) stehen bleiben. Neue Felder in Elementen werden damit
  automatisch mitgesichert.
- Dazu in `nonlinear()`: $u$, $u_{gesamt}$, $U_{total}$, $R_{internal}$, $u_{last}$, Bezugslage neuer Knoten,
  Zeit $t$ und Zahl der Zeitschritte (Kriechen), Iterationszähler; in `laststeigerung_rechnen()`: feste
  Lastfaktoren der Kette, Schritttabelle, Kontrollknoten (ohne eigenen Kontrollknoten der in B1 bestimmte).
- Gesichert wird am Ende jeder Bauphase B$k$ bei ihrer eigenen Rechnung (nur wenn die Last voll aufgebracht
  wurde). Jede Kette (spätere Phase, Kombination mit „Bauablauf, Ende von B$k$“, auch über „Ende von K$j$“) lädt den
  Zustand des letzten gesicherten Glieds und rechnet nur den Rest. Der Ausgangszustand des Zeitverlaufs rechnet
  wie bisher die Kette neu (eigene Rechnung nur dieser Kombination).
- Ergebnisse t30–t32 gleich bis auf die letzte Stelle: In der Kette wurde B1 vorher mit einem Lastschritt
  gerechnet, in der eigenen Rechnung von B1 mit zwei (Halbierung, schon vorher so); jetzt erscheint in der
  Schritttabelle jeder Kette die Rechnung der Phase selbst. 705/705 App-Tests.
- **Folge bei Th. II. O. und Stabvorverformungen:** Schiefstellung und Vorverformungen hängen von der Gesamtlast
  der Kombination ab. Bisher wurde der Bauablauf für jede Kombination mit deren Imperfektion neu gerechnet, jetzt
  liegt dem gesicherten Bauablauf die Imperfektion der jeweiligen Phase zugrunde (wie auf der Baustelle: der Bau
  geschieht einmal); die Kombination setzt ihre eigene Imperfektion für ihren Teil an.

### Umsetzung lineare Überlagerung (8. Dezember 2026)

- Eine **Kombination** (nicht eine Bauphase, deren Lastschritte bleiben) wird linear überlagert, wenn nach dem
  Laden des gesicherten Zustands nur noch sie selbst zu rechnen ist (Ausgangszustand „Bauablauf, Ende von B$k$“,
  nicht über „Ende von K$j$“) und sie sich linear verhält: Th. I. O., Aufbringen „voll“, keine Dauer, kein Stab mit
  $E(t)$, alle aktiven Elemente `wirkt_linear()` (neue Elementmethode: Biegestäbe ohne nichtlineare Federgelenke,
  Fachwerkstäbe nicht „nur Zug/Druck“, Knotenfedern ohne Kennlinie und Ausfall – die intern steifen Federn starrer
  Lager mit Bauphase zählen als linear –, Koppelfedern ohne Fließkräfte).
- Gerechnet wird dann in **einer Laststufe** am System von B$k$ (die eingegebene Schrittzahl entfällt); das
  Newton-Verfahren ist bei linearem Verhalten nach dem ersten Lösen im Gleichgewicht, das Ergebnis ist also
  Zustand B$k$ + lineare Lösung der eigenen Lasten. Im Protokoll: „Linear überlagert: Zustand am Ende von
  Bauphase $k$ …“. Test t30g (Nutzlast auf dem Zweifeldträger nach dem Bauablauf, $M_B = -67{,}5$ kNm).
- Noch nicht: die eigenen Lasten getrennt je Lastfall speichern und frei mit Faktoren kombinieren (EC 0,
  $\pm E$) – das kommt mit Stufe 7 bzw. dem Antwortspektrum; die Erkennung `linear(k)` ist dafür die Grundlage.

### Umsetzung Faktor am Bauablauf (8. Dezember 2026)

- Im Dialog der Kombination bei Ausgangszustand „Bauablauf, Ende von B$k$“ das Feld *Faktor auf die Lasten des
  Bauablaufs* (Standard 1, größer null), Datei: `faktor_bau` in `kombination_nl`. In der Übersicht „Bauablauf, Ende
  von B$k$ (Faktor 1.35)“, im Protokoll der Kombination „Lasten des Bauablaufs mit Faktor 1,35“.
- Rechnung: Der Faktor gehört zur ersten Kombination der Kette nach den Phasen (auch bei „Ende von K$j$“ dahinter).
  Die Lastfaktoren der Phasen B1 … B$k$ werden für diese Kette damit multipliziert (auch Schiefstellung und
  Stabvorverformungen aus der Gesamtlast). Gesichert wird je Phase **und Faktor**: Die erste Kombination mit 1,35
  rechnet den Bauablauf mit 1,35 und sichert dabei jede Phase, weitere Kombinationen mit 1,35 setzen dort fort (und
  werden, wenn linear, überlagert). Ohne Sicherung bleibt nur, wenn die Kombination einen eigenen Kontrollknoten hat.
- Kriechen im Bauablauf läuft mit den vergrößerten Lasten mit (der Faktor wirkt auf alles, was im Bauablauf
  passiert). Mit Kategorien (Stufe 7) wird daraus $\gamma_G$ / $\gamma_Q$ getrennt.
- Eine Kombination ohne eigene Lastfälle ist jetzt erlaubt, wenn sie einen Ausgangszustand hat (z. B. „1,35 ×
  Bauablauf“ allein, später Kriechen bis $t = \infty$).
- Test t30h: $M_B = 1{,}35 \cdot (-45) + 1{,}5 \cdot (-22{,}5) = -94{,}5$ kNm, $1{,}35 \cdot (-45) = -60{,}75$ kNm.

### Umsetzung Kriechen bis $t = \infty$ (8. Dezember 2026)

- Eingabe: im Dialog der Kombination neben *Dauer* das Häkchen „bis $t = \infty$“ (Dauer dann gesperrt), Datei:
  `bis_unendlich` in `kombination_nl`. Nur für Kombinationen, die Phasen des Bauablaufs haben weiter eine Dauer. In
  der Übersicht „Kriechen und Schwinden bis t = ∞ (Δφ ≤ …)“.
- EC 2 Anhang B: $\beta_c(\infty,t_0) = 1$, $\beta_{ds}(\infty) = 1$, $\beta_{as}(\infty) = 1$ (in `kriechzahl` und
  `schwindmass` für `t = Infinity`); mit $E(t)$ nach 3.1.2 ergibt sich von selbst $\beta_{cc}(\infty) = e^{s}$,
  also $E(\infty) = e^{0{,}3\,s} \cdot E_{cm}$.
- Zeitschritte wie bei einer Dauer (Δφ, Alter höchstens × 1,5). Vor jedem Schritt fragt die Rechnung jeden
  Betonstab, was bis $t = \infty$ noch aussteht (`kr_rest`): größter Rest der Kriechzahl aller Spannungsanteile der
  Lastgeschichte (/1,05) bzw. relativer Rest des Schwindmaßes. Sind es überall höchstens $10^{-3}$, geht der letzte
  Schritt auf $t = \infty$. Bei konstanter Spannung ist das Ergebnis wie bisher exakt, sonst ist der Fehler des letzten
  Schritts klein.
- Ausgabe: Zeitpunkt „t = ∞“ in der Systemzeile, in den Laststufen und in der Liste der Ereignisse; die Kurve
  $u(\log t)$ bekommt rechts einen eigenen Punkt „∞“ (Achse um 12 % verlängert, Marken ab $10^5$ als 1eN).
- Nie linear überlagert. Typisch: Ausgangszustand „Bauablauf, Ende von B$n$“ ohne eigene Last (oder mit
  quasi-ständiger Last), bis $t = \infty$.
- Tests t31g (Träger wie t31a: $w = 11{,}405 \cdot (1 + 3{,}6427/1{,}05) = 50{,}972$ mm, fein und grob; Stützen wie
  t31b: 4,0005 / 4,2178 mm) und t31g2 (Bauablauf B1 mit 140 Tagen, dann entlastet bis ∞: Rückkriechen 1,737 mm,
  ohne eigene Last bis ∞: 5,768 mm).

### Übersichtlichkeit: Bauzustände im Tab Haupt (8. Dezember 2026)

- Tab Haupt, **Bauzustände berücksichtigen:** nein / ja, ohne Kriechen und Schwinden / ja, mit Kriechen und
  Schwinden (`bau_modus` 0/1/2 in `kombination_nl.ts`, Datei: `bauzustaende`; fehlt der Eintrag, wird er aus dem
  Inhalt bestimmt: Betonparameter oder Dauer → 2, Bauphasen → 1, sonst 0).
- **nein:** Block Bauablauf im Tab Kombinationen ausgeblendet, kein Ausgang „Bauablauf, Ende von Bk“ in den
  Dialogen (Kombination, Zeitverlauf), Bedienfeld ohne „Zuwachs der Bauphase“; gerechnet wird ohne Bauphasen
  (nbau = 0), ein gespeicherter Ausgang im Bauablauf bleibt erhalten.
- **ohne Kriechen und Schwinden:** Dauer, Δφ und bis $t = \infty$ in den Dialogen und die Betonparameter im
  Querschnittsdialog ausgeblendet; gerechnet ohne Dauer und ohne Betonparameter (auch kein $E(t)$). Die
  eingegebenen Werte bleiben erhalten.
- Außerdem: Tab Vorverformungen nur bei Th. II. O. (wie Tab Dynamik nur bei dynamisch), Knöpfe „Tabelle
  anpassen“ entfallen (der Zähler ändert die Tabelle sofort, Verkleinern mit Rückgängig).

### Feste Stab-IDs für die Bauphasen (8. Dezember 2026)

- Problem: Die Bauphasen nannten die Stäbe über `elNo`, die laufende Nummer in der Liste, die erst in
  `cad_rechnen` vergeben wird. Nach dem Löschen eines Stabes rücken die Nummern nach, die Bauphasen zeigen dann
  auf falsche Stäbe.
- `TCAD_Stab.ID`: feste Nummer wie bei den Knoten, Zähler in `CCAD_element.ts`, neue und kopierte Stäbe
  bekommen eine neue ID. Speichern in der Datei (Version 8) und im Undo-Verlauf (gehört nicht zu `FLUECHTIG`).
  Nach dem Laden (Datei, Undo/Redo) setzt `stab_IDs_pruefen` den Zähler auf die größte ID; Dateien ohne IDs
  bekommen die laufende Nummer, also die bisherige Stabnummer – alte Bauphasen bleiben richtig. Doppelte IDs
  werden neu vergeben. Wie bei den Knoten wird nach Undo eines neuen Stabes dessen ID wieder frei.
- Bauphasen (Stäbe ein/aus, Gelenke) über die Stab-ID, Lager wie bisher über die Knoten-ID. Die Ergebnisse
  bleiben bei der laufenden Nummer (`elNo`, Elementnamen „3.2“).
- Anzeige im Tab System: Weitere Werkzeuge, *Einblenden*: Knoten-IDs, Stab-IDs (Darstellung wie die Nummern im
  Tab Ergebnisse: Stab-ID im Kreis auf der Stabmitte, Knoten-ID im blauen Kästchen rechts unter dem Knoten).
  Die Stab-ID steht auch im Dialog Stab-Eigenschaften.

## Lastfall-Kategorien, ψ-Werte und Massen (Stufe 7, Entwurf vom 7. Dezember 2026)

**Ziel:** Jeder Lastfall bekommt eine Kategorie nach EC 0. Damit kann d2beam die Kombinationsbeiwerte $\psi$ und
die Teilsicherheitsbeiwerte $\gamma$ selbst bestimmen und für Erdbeben nach EC 8 die Massen aus den Lasten
berechnen. Reihenfolge (entschieden am 7. Dezember 2026): **erst Stufe 6c (Bauablauf), dann Stufe 7.**

### Kategorien

Vorbelegung nach DIN EN 1990/NA, Tabelle NA.A.1.1 (vor der Umsetzung gegen die Norm prüfen):

| Kategorie | $\psi_0$ | $\psi_1$ | $\psi_2$ |
|---|---:|---:|---:|
| G ständig (Eigengewicht, Ausbau) | – | – | – |
| P Vorspannung | – | – | – |
| Nutzlast A Wohnräume, B Büros | 0,7 | 0,5 | 0,3 |
| Nutzlast C Versammlung, D Verkauf | 0,7 | 0,7 | 0,6 |
| Nutzlast E Lager | 1,0 | 0,9 | 0,8 |
| Nutzlast F Fahrzeuge ≤ 30 kN | 0,7 | 0,7 | 0,6 |
| Nutzlast G Fahrzeuge 30–160 kN | 0,7 | 0,5 | 0,3 |
| Nutzlast H Dächer | 0 | 0 | 0 |
| Schnee ≤ 1000 m ü. NN | 0,5 | 0,2 | 0 |
| Schnee > 1000 m ü. NN | 0,7 | 0,5 | 0,2 |
| Wind | 0,6 | 0,2 | 0 |
| Temperatur | 0,6 | 0,5 | 0 |
| Baugrundsetzungen | 1,0 | 1,0 | 1,0 |
| sonstige veränderliche | 0,8 | 0,7 | 0,5 |
| A außergewöhnlich (Anprall) | – | – | – |
| AE Erdbeben | – | – | – |

Ohne Kategorie („–“, Standard für alte Dateien) verhält sich ein Lastfall wie heute.

### Eingabe

Neue Spalten in der Lastfalltabelle:

- **Kategorie** (Auswahl aus der Liste oben),
- **$\psi_0$, $\psi_1$, $\psi_2$**: beim Wählen der Kategorie vorbelegt, danach änderbar,
- **Gruppe** (Text, optional): Lastfälle derselben Gruppe schließen sich aus (Wind rechts/links). Wird erst mit
  Stufe 6d (Umhüllende, Kombinatorik) ausgewertet, steht aber gleich im Dateiformat,
- **liefert Masse** (Häkchen), vorbelegt aus der Kategorie (G, P und Nutzlasten ja, Schnee nach NA, Wind,
  Temperatur, Setzungen, A, AE nein). Damit lässt sich verhindern, dass das Eigengewicht doppelt als Masse zählt,
  wenn es schon über die Wichte der Querschnitte eingeht.

**`dr-tabelle` muss dafür erweitert werden** (nur im Projekt `~/git-code/dr-tabelle`, danach kopiert der Nutzer):
allgemeine Auswahlspalte mit fester Liste von Einträgen (heute ist `select` an die Querschnittsnamen gebunden), ein
Ereignis bei Änderung einer Zelle (zum Vorbelegen der $\psi$-Spalten) und eine Häkchen-Spalte.

### Verwendung

1. **Faktoren nach EC 0:** Knopf im Dialog einer Kombination, der die Faktoren der Lastfälle füllt: Grundkombination
   (6.10) mit wählbarer Leiteinwirkung, außergewöhnlich (6.11), Erdbeben (6.12), charakteristisch, häufig,
   quasi-ständig. $\gamma$ nach NA (G 1,35/1,0, Q 1,5/0, P 1,0, A und AE 1,0).
2. **Faktor am Bauablauf (6c):** Mit Kategorien wirkt der Faktor getrennt: $\gamma_G$ auf Lastfälle der Kategorie G,
   $\gamma_Q$ auf veränderliche (Montagelasten). Ohne Kategorien gilt ein Faktor für alles.
3. **Massen für Dynamik und Erdbeben** (EC 8, 3.2.4 und 4.2.4):
   $$m = \frac{1}{g}\Big(\sum G_{k,j} + \sum \psi_{E,i}\,Q_{k,i}\Big), \qquad \psi_{E,i} = \varphi\,\psi_{2,i}$$
   - Senkrechte, nach unten gerichtete Streckenlasten werden zur Massenbelegung des Stabes, senkrechte Knotenlasten
     zu Knotenmassen. Lasten in globaler x-Richtung und alle Lasten mit „liefert Masse“ = nein geben keine Masse.
   - Die ständigen Lasten kommen mit ihren Faktoren aus dem Bauablauf bis zum Ausgangszustand B$k$ (Summe der
     Phasenfaktoren je Lastfall). Ein Frischbeton-Lastfall, der beim Ausschalen mit −1 wieder abgezogen wird,
     gibt damit richtig keine Masse.
   - $\varphi$ nach EN 1998-1, Tabelle 4.2, bzw. NA: je Lastfall oder je Kombination eingeben (Werte des NA vor
     der Umsetzung nachschlagen).
   - Die Massen aus der Wichte der Querschnitte und die eingegebenen Knotenmassen bleiben, die Massen aus Lasten
     kommen dazu. Ausgabe der Massen je Knoten und Stab im Protokoll.
4. **Automatische Kombinatorik** nach EC 0 mit Gruppen und Umhüllender: mit Stufe 6d.

### Dateiformat

Je Lastfall zusätzlich `kategorie` (Kürzel, leer = keine), `psi` ($[\psi_0, \psi_1, \psi_2]$), `gruppe`,
`masse` (true/false), ggf. `phi_E`. Ältere Dateien: keine Kategorie.

### Schritte

1. Kategorie, $\psi$, Gruppe, Masse in der Lastfalltabelle (`dr-tabelle` zuerst), Dateiformat, Ausgabe – umgesetzt
   13.12.2026 (V3.6.0, App-Test t50a/b). Abweichend vom Entwurf: Nutzlast A/B und C/D getrennt wählbar;
   `loadcases` bleibt eine Liste von Tabellenzeilen [Bezeichnung, Kategorie, ψ0, ψ1, ψ2, Gruppe, Masse]
   (Dateiversion 11); „liefert Masse“ vorbelegt für G, Nutzlasten A–G und Schnee, nicht für P, H, Wind,
   Temperatur, Setzungen, A, AE.
2. Massen aus Lastfällen für Eigenformen, Zeitverlauf und später das Antwortspektrum – umgesetzt 13.12.2026
   (V3.6.1, App-Test t51a–c, Theorie-Handbuch 13.5). φ je Lastfall als eigene Spalte (leer = 1), Streckenlasten
   über das Teilelement gemittelt als `mue_last`, Einzellasten als Knotenmassen. Abweichend: der Bauablauf geht
   noch nicht ein (jeder Lastfall einmal). ψ-Vorbelegung umschaltbar DIN EN 1990/NA ↔ EN 1990 empfohlen, weil die
   NA-Werte nur in Deutschland gelten (Nutzer, 13.12.2026).
3. „Faktoren nach EC 0“ für Kombinationen und den Bauablauf – umgesetzt 13.12.2026 (V3.6.2, App-Test t52a,
   Theorie-Handbuch 19.5). Eigener Knopf mit Dialog unter der Kombinationstabelle statt im Dialog der Kombination;
   füllt eine neue oder eine vorhandene Zeile. Am Bauablauf `faktor_bau_q` für veränderliche Lastfälle
   (null = wie `faktor_bau`); Lastfälle, die schon im Bauablauf stehen, bekommen in der Kombination keinen Faktor.
4. Mit 6d: automatische Kombinatorik und Umhüllende – umgesetzt 13.12.2026 (V3.6.3, App-Test t53a,
   Theorie-Handbuch 19.5). Im Dialog „Faktoren nach EC 0“ als zweite Wahl „alle Kombinationen und Umhüllende“:
   Kombinationen werden angehängt (nicht ersetzt), die Umhüllende als Zeile in der Tabelle „Umhüllende“. Begleitende
   veränderliche einzeln an/aus und „ständige günstig“ als Schalter, weil die Anzahl sonst schnell wächst.
   Nachtrag 14.12.2026 (V3.6.4): Spalte „Einwirkung“ in der Lastfalltabelle. Feldweise Lastfälle derselben
   Nutzlast sind eine Einwirkung nach EN 1990 (gleicher Faktor, kein ψ0 untereinander) und werden immer einzeln
   an und aus geschaltet; Leiteinwirkung ist die Einwirkung, nicht der Lastfall. Ohne Namen bildet eine Gruppe eine
   Einwirkung, sonst jeder Lastfall.

**Nachtrag 14.12.2026 (V3.6.5):** Schritte 3 und 4 (Dialog „Faktoren nach EC 0“, automatische Kombinatorik,
Spalten Gruppe und Einwirkung) wieder entfernt. Die Kategorien dienen nur dem Erdbebennachweis; Kombinationen
stellen die Studierenden selbst auf (Entscheidung des Nutzers). `faktor_bau_q` bleibt.
V3.6.6: Der Dialog „Faktoren nach EC 0“ für eine einzelne Kombination ist wieder da (Nutzer), ohne Gruppe und
Einwirkung: die Leiteinwirkung wird je Lastfall angekreuzt, mehrere bilden zusammen eine Einwirkung.

## Kennlinien als eigene Liste

**Entschieden:** wie die Querschnitte. Kennlinien werden einmal mit Namen definiert und dann an Stabenden
ausgewählt. Neuer Eingabebereich „Federkennlinien“ mit:

- Name,
- Art (für N, V oder M – für Einheiten und Plausibilität),
- Typ: linear / elastisch-plastisch / Polygon,
- Parameter je Typ: $c$; $F_{y+}$, $F_{y-}$ bzw. „symmetrisch“; Tabelle der Polygonpunkte, „negativ spiegeln“,
  Verhalten nach dem letzten Punkt; bei M zusätzlich die M-N-Interaktion,
- kleine Grafik der Kennlinie zur Kontrolle.

Eine Kennlinie, die noch an Stäben verwendet wird, kann nicht gelöscht werden (wie bei Querschnitten). Wird sie
geändert, gilt die Änderung für alle Stäbe, die sie verwenden.

## Stabeigenschaften

Im Dialog Stabeigenschaften wird jede der sechs Gelenk-Checkboxen zu einer Auswahl:

- starr (wie heute nicht angehakt),
- Gelenk (wie heute angehakt),
- Feder: `<Name der Kennlinie>`.

In der Tabelle „Stäbe“ zeigen die Gelenkspalten statt `1` den Namen der Kennlinie bzw. ein Kürzel.

## Federmodelle an selektierten Stäben austauschen

Mehrere Stäbe werden wie heute selektiert und über das Seitenmenü bearbeitet. Der Vordialog
`dr-dialog_edit_selected_staebe` (heute: nur Elementteilung / nur Querschnitt / alles) bekommt eine weitere Option
**„nur Gelenke und Federn“**. Danach ein Dialog mit den sechs Freigaben (Anfang N, V, M; Ende N, V, M), je Freigabe:

- „unverändert lassen“ (Vorgabe),
- starr,
- Gelenk,
- Feder: Kennlinie.

Zusätzlich ein Austausch „Kennlinie A → Kennlinie B“: In allen selektierten Stäben wird jede Verwendung von A durch B
ersetzt, unabhängig davon, an welchem Ende sie sitzt. So lässt sich z. B. für eine Variantenrechnung schnell das
Federmodell wechseln. Beides geht über den Undo-Verlauf.

## Grafik

Federgelenk mit eigenem Symbol (Spirale für M, Wegfeder für N/V). Im Ergebnis: offene (plastische) Gelenke
farbig wie bei den Koppelfedern (`grafik.ts`, `kphi_is_plastic`).

**Umsetzung:** Im Tab Ergebnisse zeigt `draw_federzustaende()` (`grafik.ts`) bei nichtlinearen
Materialeigenschaften den Zustand der Federn in der gewählten Kombination: M-Gelenk als gefärbter Gelenkkreis,
N- und V-Gelenk sowie Knotenfedern als kleine Marke daneben. Rot = plastisch, orange = Polygon nach dem ersten Ast
(Ast ±2, … oder nach dem letzten Punkt), weißer Kreis mit rotem Kreuz = ausgefallen bzw. unwirksam (F = 0, auch
„ohne Ast“ und abgehobene Lagerfedern). Oben rechts steht eine Legende mit den vorkommenden Zuständen. Die Zustände
kommen aus `get_gelenkfeder_werte()` bzw. `get_knotenfeder_werte()`, also je Kombination wie in den Tabellen.

## Dateiformat

Neue Version 7:

- `federkennlinien`: Liste der Kennlinien (Name, Typ, Parameter, Punkte),
- Kennlinie: `name`, `art` (N/V/M), `typ`, `c`, `Fy_plus`, `Fy_minus`, `punkte: [s, F][]`, `spiegeln`,
  `nach_letztem_punkt` (`konstant` / `verlaengern` / `versagen`, je Richtung), `interaktion` (Typ, `Npl_zug`,
  `Npl_druck`, ggf. Punkte $\eta(N)$), Platz für Hysteresemodell,
- je Stab zusätzlich `feder: (string | null)[6]` mit dem Namen der Kennlinie je Freigabe. `gelenk[i] = 1` bleibt
  gesetzt, damit ältere Programmversionen die Datei wenigstens mit Gelenken lesen.
- je Lager zusätzlich `node.feder[3]`, `node.ausfall[3]` (Stufe 3a),
- Stufe 4: eigene Liste `kombination_nl` parallel zu `combination` (nicht an die Zeilen von `combination` anhängen,
  ältere Versionen lesen die Faktoren nach Spalten): je Kombination `ausgangszustand` (0 = unbelastet, sonst
  Nummer), `aufbringen` (`voll` / `steigern` / `weg`), `n_schritte`, `dlambda`, `lambda_max`, `kontrollknoten`,
  `richtung`, `u_ziel`. Fehlt die Liste: unbelastet, voll. Solange Version 7 nicht veröffentlicht ist, bleibt es bei 7.

# Ausgabe

- je Federgelenk und Kombination bzw. Laststufe: $s$, $F_F$, Zustand (elastisch / plastisch), $s_{pl}$,
- bei Laststeigerung: Lastfaktor je Stufe, Reihenfolge der Fließgelenke und Ausfälle, Traglastfaktor $\lambda_u$,
  Last-Verformungs-Kurve (Pushover-Kurve) am Kontrollknoten,
- Federn in der PDF-Ausgabe und im Tab Ausdruck.

# Stufenplan

| Stufe | Inhalt | Prüfung |
|---|---|---|
| 1 | `FederLinear` im Stabelement (`gelenkfedern`), Eingabe, Dateiformat 7, Ausgabe – umgesetzt, App-Test t17, t18 (Th. II. O., Knicken, Dynamik) | `federgelenk_kontrolle_*.py`, $\mathbf K_e$ aus `federgelenk_Ke_*.py` |
| 2 | `FederElastoPlastisch` in `nonlinear()` (feste Last, Newton) – umgesetzt, App-Test t19 | `fliessgelenk.py`, Zustandsiteration |
| 2a | M-N-Interaktion (Rechteck, I-Profil; Polygon $\eta(N)$ später) – umgesetzt, App-Test t20 | Stütze mit Normalkraft, Handrechnung $M_{pl,N}$ |
| 3 | `FederPolygon` ohne Hysterese, waagerechter Anfangsast, Verhalten nach letztem Punkt, Polygon $\eta(N)$ – umgesetzt, App-Test t21 | Handrechnung mit zwei Knicken, Spiel am Anfang, Versagen |
| 3a | Knotenfedern auf Federgesetze umstellen, Zugausfall – umgesetzt, App-Test t22 | Lager mit Zugausfall, Vergleich mit Handrechnung |
| 4 | Kombinationen mit Ausgangszustand, Laststeuerung mit `bestaetigen()`, Schrittweitenhalbierung, Traglastfaktor, Schritttabelle und Last-Verformungs-Kurve – umgesetzt, App-Test t23 | `fliessgelenk.py` ($\lambda_u = 9$ und $16$); Rahmen mit fester Vertikallast und gesteigerter Horizontallast (Handrechnung Mechanismus); Kette „voll“ mit linearen Federn = Summe der Kombinationen |
| 4a | Wegsteuerung (Kontrollknoten), fallende Äste – umgesetzt, App-Test t24 | Polygon mit fallendem Ast, Kurve über das Maximum |
| 5a | Hysterese für Polygon-Kennlinien: Masing (kinematisch, mit Gedächtnis) und Takeda (Steifigkeitsabbau) – umgesetzt, App-Test t27 | eigene Nachrechnung der Regeln, elastisch-plastisches Polygon mit Masing = Typ elastisch-plastisch |
| 5b | Zyklischer Pushover: Wegsteuerung auf eine Liste von Zielverschiebungen – umgesetzt, App-Test t27 | Kragarm zyklisch, Handrechnung der Schleife |
| 5c | Lineare Zeitverlaufsrechnung modal (Nigam-Jennings): Bodenbeschleunigung (mit Bodenverschiebung), Kraftanregung, Ausschwingen aus statischer Anfangsverformung – Schritt 1, Schritt 2 Teil 1/2 (Zeitpunkt, Abspielen, absolute Bewegung) Teil 3 (Ausgangszustand, Hüllkurven, Grafik) und Teil 4 (PDF) umgesetzt (Abschnitt „Zeitverlauf linear modal“) | App-Test t28 |
| 5d | Nichtlinearer Zeitverlauf FNA (Wilson, Eigenformen + Federvektoren, Pseudokräfte, Newton je Schritt; Verfahren austauschbar, Abschnitt „Zeitverlauf nichtlinear FNA“) | Schritt 1 bis 3 umgesetzt (t29) |
| 6a | Bauzustände ohne Zeiteffekte: Stabzustand mit gespeicherten Kräften, Ein-/Ausbau von Stäben, Lagern, Gelenken, Einbau-Modi mit Versatz (Abschnitt „Bauzustände“) | t30a–f, Rahmen nach Rahmig |
| 6b | Kriechen und Schwinden in Zeitschritten (EC 2, Trapezregel, Schritte nach $\Delta\varphi$), wahlweise $E(t)$ | t31a–e, Beispiele der Masterarbeit |
| 6c | Bauablauf als eigene Liste (Phasen B1 … Bn), Ausgangszustand „Bauablauf, Ende von B$k$“ für Kombinationen und Zeitverlauf; Schritt 1 neu rechnen, Schritt 2 Zustand sichern/laden, lineare Überlagerung und Faktor am Bauablauf, Kriechen bis $t = \infty$ – umgesetzt (8.12.2026) (Abschnitt „Bauablauf als eigene Liste“) | t30–t32 umgestellt, gleiche Ergebnisse; Wind rechts/links aus derselben Phase |
| 6d | Umhüllende über gewählte Kombinationen (sich ausschließende Einwirkungen) – Schritt 1 (Tabelle, Grafik N, V, M, „alle Kombinationen“ als max/min) und Schritt 2 (σ, Tabellen im Ausdruck) und Schritt 3 (PDF) umgesetzt (9.12.2026) | Handrechnung max/min |
| 7 | Lastfall-Kategorien nach EC 0 ($\psi$, Gruppe, Masse), Faktoren nach EC 0, Massen aus Lasten für Dynamik/EC 8 (Abschnitt „Lastfall-Kategorien“), nach 6c | Kombinationen von Hand nachgerechnet; Eigenfrequenz Einmassenschwinger mit Masse aus Last |

Zu jeder Stufe passende Fälle in den App-Test (`scripts/apptest/`) aufnehmen.

# Entscheidungen (4. Dezember 2026)

1. **Kennlinien als Liste** wie die Querschnitte. An selektierten Stäben sollen Federmodelle ausgetauscht werden
   können (Abschnitt „Federmodelle an selektierten Stäben austauschen“).
2. **Fließgrenzen unsymmetrisch** ($F_{y+}$, $F_{y-}$), symmetrisch als Sonderfall.
3. **M-N-Interaktion vorsehen**: in Schnittstelle und Dateiformat von Anfang an, Einbau ab Stufe 2.
4. **Polygon beliebig**, auch mit waagerechtem Anfangsast und fallenden Ästen, negativer Ast durch Spiegeln möglich.
   Das Verhalten nach dem letzten Punkt wird im Dialog abgefragt (konstant, verlängern, Versagen).
5. **Lineare Federn** in der normalen Rechnung mit Lastfällen, **nichtlineare** nur bei „Materialeigenschaften
   nichtlinear“ (Kombinationen).
6. **Knotenfedern** (`CSpring`, `feder.ts`) sollen in Zukunft mindestens auf Zug ausfallen können. Das wird über
   dieselben Federgesetze gelöst: Eine Kennlinie „nur Druck“ ist ein Polygon mit $F = 0$ auf der Zugseite. Die
   Knotenfeder bekommt dazu je Richtung ($k_x$, $k_z$, $k_\varphi$) wahlweise eine Kennlinie (Stufe 3a). Dabei
   wird die Richtung, in der die Feder ausfällt, im Dialog ausgewählt (z. B. „fällt aus bei Abheben nach oben“),
   entschieden am 4. Dezember 2026.
7. **Koppelfedern** (`koppelfeder.ts`) sind ein Relikt des Vorgängerprogramms und werden nicht berücksichtigt.
8. **Laststeigerung über Kombinationen mit Ausgangszustand** (wie ETABS: nichtlinearer Lastfall setzt einen
   anderen fort), nicht über Häkchen „steigern“ je Lastfall. Damit sind beide Fälle abgedeckt (alles steigern; feste
   Lasten zuerst, dann nur veränderliche steigern), und Bauzustände sowie FNA können später darauf aufbauen.
9. **Lasten auf ausgefallenen Fachwerkstäben** („nur Zug“, „nur Druck“; entschieden am 5. Dezember 2026): Der
   Stab trägt nichts mehr, seine Elementlasten gehen trotzdem ins System. Der Queranteil geht wie beim
   Einfeldträger auf beide Knoten. Der Längsanteil geht ganz an den Knoten, an dem der Stab hängt („nur Zug“,
   $N \ge 0$) bzw. auf dem er steht („nur Druck“, $N \le 0$). Der Stab zeigt diesen Verlauf von $N$ und $V$, am
   anderen Ende ist $N = 0$. Temperatur, Vorspannung, Spannschloss und Knotenverformung des Stabes entfallen.
   Umgesetzt in `truss.ts` (`lasten_ausgefallen`, `stabendkraefte_ausgefallen`) und `lasten_addieren` in
   `rechnen.ts`, App-Test t25.

# Noch offen

- weitere Hysteresemodelle bei Bedarf (Pinching, kinematische Verfestigung beim Typ elastisch-plastisch).
- dissipierte Energie je Zyklus in der Ausgabe.
- Bogenlängensteuerung nur bei Bedarf (Snap-back, wenn auch die Kontrollverschiebung zurückläuft); Wegsteuerung
  ist mit Stufe 4a umgesetzt.
