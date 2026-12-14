---
title: "Entwurf: Antwortspektrum (Erdbeben) in d2beam"
subtitle: "Stand 14. Dezember 2026 – erster Entwurf, Entscheidungen offen (Abschnitt „Zu entscheiden“)"
lang: de
---

# Ziel

d2beam bekommt das **Antwortspektrumverfahren** für ebene Stabwerke. Dazu gehören:

- Bemessungsspektren **mehrerer Normen**. Weitere Normen sollen später mit wenig Aufwand dazukommen. Zum Start:
  EN 1998-1 (empfohlene Werte), DIN EN 1998-1/NA (Deutschland), **DIN 4149:2005** und ein frei eingegebenes
  Spektrum als Wertetabelle.
- das **vereinfachte Antwortspektrumverfahren** (Ersatzkraftverfahren). Daraus wird ein statischer Lastfall, den
  Studierende selbst kombinieren.
- das **multimodale Antwortspektrumverfahren** mit SRSS bzw. CQC, Ergebnis $\pm E$ um einen Grundzustand.
- eine **Verbindung zum GFZ Potsdam**, das die Standortwerte liefert.

Was es schon gibt und hier genutzt wird:

- Eigenformen und Eigenfrequenzen, Beteiligungsfaktoren $\Gamma$ und effektive Massen.
- Massen aus Lasten nach EC 8, $m = (\sum G + \sum \varphi\,\psi_2\,Q)/g$ (Stufe 7, Lastfalltabelle).
- Zeitverlauf mit statischem Ausgangszustand und Hüllkurven max/min (Stufe 5c Teil 3). Die Ausgabe
  „Grundzustand ± E“ kann daran angelehnt werden.
- Umhüllende (Stufe 6d) und Bauablauf mit Ausgangszustand B$k$ (Stufe 6c).

Die Kombinatorik bleibt Übungsstoff (Entscheidung vom 14.12.2026). Das Programm liefert $E$, aber keine
automatische Liste aller Kombinationen.

# Spektren als austauschbare Bausteine

## Schnittstelle

Jedes Spektrum ist ein Objekt mit derselben Schnittstelle. Eine neue Norm ist eine neue Datei in
`src/pages/spektren/`, die sich in eine Liste einträgt. Dialog, Grafik, Datei, Rechnung und Ausgabe kennen nur die
Schnittstelle:

```ts
interface TParameter {
    id: string                         // Schlüssel in der Datei, z. B. 'zone', 'ag', 'q'
    text: () => string                 // Beschriftung (übersetzt)
    art: 'zahl' | 'auswahl'
    einheit?: string                   // 'm/s²', 's', ''
    auswahl?: { wert: string, text: () => string }[]
    vorgabe: string
    hilfe?: () => string               // kurzer Hinweis, woher der Wert kommt (z. B. „GFZ-Abfrage“)
}

interface TSpektrum {
    id: string                         // 'EN1998_1', 'DIN_EN_1998_1_NA', 'DIN4149', 'TABELLE', …
    name: () => string                 // „DIN 4149:2005-04“
    parameter: TParameter[]
    richtungen: ('h' | 'v')[]          // horizontal, vertikal (falls die Norm ein Vertikalspektrum hat)
    /** Bemessungsspektrum S_d(T) in m/s² für die Richtung, aus den Parameterwerten */
    sd(T: number, p: Record<string, string>, richtung: 'h' | 'v'): number
    /** Kennwerte für Anzeige und Protokoll: a_g, S, T_B, T_C, T_D, q, … */
    kennwerte(p: Record<string, string>, richtung: 'h' | 'v'): { name: string, wert: number, einheit: string }[]
    pruefen(p: Record<string, string>): string[]   // Fehlermeldungen, leer = in Ordnung
    quelle?: { text: () => string, url: string }   // externe Abfrage, z. B. GFZ
}
```

- **Tabellenwerte der Normen** (Bodenklassen, $S$, $T_B$, $T_C$, $T_D$, Zonen) stehen als Daten in der Datei der
  jeweiligen Norm, nicht im Rechencode.
- **Wertetabelle** als eigenes „Spektrum“: Paare $(T, S_d)$ mit linearer Interpolation, konstant außerhalb.
  Darüber geht auch alles, was die Normen nicht abdecken. Spektren aus der GFZ-Abfrage oder aus einem Gutachten
  kommen per Einfügen aus der Zwischenablage hinein.
- **Mehrere Spektren im Modell:** Zum Start eines je Richtung (horizontal $x$, vertikal $z$). Die Schnittstelle
  verhindert keine späteren Erweiterungen, z. B. mehrere Spektren für Vergleiche.

## Spektren zum Start

Die Zahlen unten sind der Plan. Vor der Umsetzung prüfst du sie bitte gegen den Normtext. Bei DIN 4149 und beim
NA 2021/2023 schreibe ich sie nicht aus dem Gedächtnis ab.

**EN 1998-1, 3.2.2.5 (empfohlene Werte).** Bemessungsspektrum

$$
S_d(T) = \begin{cases}
a_g S \left[\tfrac23 + \tfrac{T}{T_B}\left(\tfrac{2{,}5}{q} - \tfrac23\right)\right] & 0 \le T \le T_B\\
a_g S\,\tfrac{2{,}5}{q} & T_B \le T \le T_C\\
\max\!\left(a_g S\,\tfrac{2{,}5}{q}\,\tfrac{T_C}{T},\; \beta a_g\right) & T_C \le T \le T_D\\
\max\!\left(a_g S\,\tfrac{2{,}5}{q}\,\tfrac{T_C T_D}{T^2},\; \beta a_g\right) & T_D \le T
\end{cases}
\qquad a_g = \gamma_I\,a_{gR},\; \beta = 0{,}2
$$

Parameter: Spektrum Typ 1 oder Typ 2, Baugrundklasse A–E (Tabellen 3.2 und 3.3), $a_{gR}$, $\gamma_I$, $q$.
Vertikal (3.2.2.3) mit $a_{vg}/a_g$ = 0,90 bzw. 0,45 und eigenen $T_B$, $T_C$, $T_D$.

**DIN 4149:2005-04.** Eingabe: Erdbebenzone 1–3 (daraus $a_g$), geologische Untergrundklasse R/T/S,
Baugrundklasse A/B/C (Kombinationen A-R, B-R, C-R, B-T, C-T, C-S mit $S$, $T_B$, $T_C$, $T_D$),
Bedeutungsbeiwert $\gamma_I$, Verhaltensbeiwert $q$, Dämpfungs-Korrekturbeiwert $\eta$, $\beta_0 = 2{,}5$. Der Verlauf
ist wie oben, Zahlen und Untergrenze kommen aus DIN 4149 (Tabellen 2 und 4, Abschnitt 5.4.3).

**DIN EN 1998-1/NA (2021 bzw. 2023).** Der neue NA geht von standortbezogenen Spektralwerten des GFZ aus (Plateauwert
$S_{aP,R}$ u. a. für die Wiederkehrperiode der Norm) statt von Zonen. Eingabe: die Werte der GFZ-Abfrage,
Untergrundklasse, $\gamma_I$, $q$. Welche Ausgabe hier gilt, 2021-07 oder 2023-11, und wie das Spektrum aus
den GFZ-Werten gebildet wird, entnimmst du dem NA. Bis das geklärt ist, geht der NA über die Wertetabelle.

**Wertetabelle.** $(T_i, S_{d,i})$, eingefügt aus der Zwischenablage (zwei Spalten, Komma oder Punkt), optional mit
Faktor (z. B. $1/q$, wenn ein elastisches Spektrum eingefügt wird).

# Verbindung zum GFZ Potsdam

## Was das GFZ anbietet

Stand der Recherche vom 14.12.2026:

| Norm | GFZ-Angebot | Eingabe | Ausgabe |
|---|---|---|---|
| DIN 4149:2005 bzw. DIN EN 1998-1/NA:2011 | Erdbebenzonenabfrage, `https://www.gfz.de/din4149-erdbebenzonenabfrage` | Ortsname | Erdbebenzone (informativ, ohne Gewähr) |
| DIN EN 1998-1/NA:2023-11 | interaktive Abfrage, `https://d-eqhaz16.gfz.de/` (JavaScript-Anwendung) | Standort | Antwortspektren der Bodenbeschleunigung für beliebige Orte (Einzelheiten nicht geprüft) |
| Untergrundklassen | keine GFZ-Abfrage. Karten der Landesämter, Tabelle des DIBt je Gemeinde (xlsx) | – | Zone und Untergrundklasse |

Eine dokumentierte Programmierschnittstelle (API) oder freie Datendateien zum Abruf aus einer App habe ich **nicht**
gefunden, ebenso keine Lizenz für eine automatische Nutzung. Es gibt Datenpublikationen mit DOI zum
Gefährdungsmodell 2016. Die sind aber für Fachleute gedacht, nicht für den Abruf je Standort.

## Möglichkeiten

1. **Eigenes Fenster (Vorschlag).** Ein Knopf „Werte beim GFZ abfragen ↗“ neben den Parametern öffnet die passende
   GFZ-Seite für die gewählte Norm in einem neuen Tab bzw. Fenster. Du liest die Werte ab und trägst sie ein oder
   fügst sie über „Werte einfügen“ ein (Textfeld, das Zahlen und Tabellen aus der Zwischenablage erkennt). In der
   Datei und im Protokoll stehen dann Quelle, Abfragedatum und Ort als Text. Das klappt auf jedem Gerät, braucht
   keine Erlaubnis des GFZ und zeigt Studierenden, woher die Werte kommen.
2. **Im Programm eingebettet (iframe, Overlay).** Viele Seiten verbieten die Einbettung, eine JavaScript-Karte im
   iframe ist auf dem Smartphone kaum bedienbar, und die Werte kommen trotzdem nicht automatisch zurück. Nicht
   empfohlen.
3. **Automatischer Abruf.** Aus dem Browser heraus scheitert das an fehlender API und an CORS. Über einen
   Zwischendienst auf statikverstehen.de wäre es technisch möglich, aber nur mit ausdrücklicher Erlaubnis des GFZ und
   stabiler Schnittstelle. Erst wenn das GFZ eine API anbietet oder auf Anfrage erlaubt. Die Schnittstelle oben
   hat dafür schon den Platz (`quelle`).

## Externe Seiten in der installierten App

Für den Knopf gilt das Muster der Doku-Links (`dokument_overlay.ts`), aber **ohne Overlay**, weil fremde Seiten:

- **Browser am PC:** neuer Tab. Das Programm bleibt offen, Rückkehr über den Tab.
- **iPad/iPhone, installierte App:** Ein Link mit `target="_blank"` zu einer fremden Domain öffnet sich in einer
  Safari-Ansicht über der App, mit „Fertig“ geht es zurück. Der Zustand des Programms bleibt erhalten, er liegt ohnehin
  im localStorage. Vor der Umsetzung auf dem iPad testen.
- **Android, installierte App:** öffnet in einer Browser-Ansicht (Custom Tab), Zurück-Taste führt in die App.
- Kopieren und Einfügen zwischen den Fenstern geht überall. Auf dem Smartphone ist das Einfügefeld bequemer als
  einzelne Felder.

# Bedienung und Platz auf Smartphone und Tablet

## Wo

Im Tab **Dynamik** (intern `tab-mass`, nur bei Dynamik freigeschaltet) unter dem Zeitverlauf ein Abschnitt **Antwortspektrum**
mit einem Knopf, wie beim Zeitverlauf. Die Eingabe steht in einem Dialog, die Ergebnisse im Tab Ergebnisse und im
PDF.

## Dialog

Von oben nach unten, einspaltig. Auf breiten Bildschirmen stehen Parameter und Grafik nebeneinander:

1. **Norm** (Auswahl aus der Liste der Spektren), daneben „Werte beim GFZ abfragen ↗“, wenn die Norm eine Quelle hat.
2. **Parameter** der Norm als kurze Zeilen „Beschriftung – Feld – Einheit“, Auswahlfelder statt Tabellen. Abhängige
   Werte ($S$, $T_B$, $T_C$, $T_D$, $a_g$) erscheinen grau darunter. So siehst du, was aus deiner Wahl folgt.
3. **Richtung:** horizontal ($x$), vertikal ($z$), beide. Je Richtung eigenes Spektrum oder dasselbe.
4. **Verfahren:** vereinfacht (Ersatzkraft) oder multimodal; Überlagerung SRSS/CQC; Richtungsüberlagerung.
5. **Grundzustand:** keiner, Kombination K$k$ oder Bauablauf B$k$ (wie beim Zeitverlauf).
6. **Grafik** $S_d(T)$ mit den Eigenperioden $T_n$ als senkrechte Striche, sobald gerechnet wurde.

Platz:

- **Smartphone hochkant:** Dialog über die volle Breite und Höhe (`100dvw`/`100dvh`), Grafik zuklappbar
  („Spektrum zeigen“), Höhe etwa 40 % der Breite, Achsen mit wenigen Teilstrichen. Eingabefelder 5–6 rem breit, wie in
  der schmalen Lastfalltabelle.
- **Tablet hochkant:** Dialog etwa 36 rem breit, Grafik darunter in voller Dialogbreite.
- **Tablet quer und PC:** Parameter links (etwa 24 rem), Grafik rechts. Der Wechsel geht per CSS-Grid mit
  `auto-fit`, ohne eigene Logik.
- Die Wertetabelle wird nicht im Dialog bearbeitet. Es gibt „Werte einfügen“ und eine kurze Liste (erste und letzte
  Zeile, Anzahl). So bleibt der Dialog auf dem Smartphone kurz.

# Rechnung

## Vereinfachtes Antwortspektrumverfahren (Schritt 2)

EN 1998-1, 4.3.3.2 (DIN 4149 entsprechend):

- $T_1$ aus der ersten Eigenform in der gewählten Richtung (die mit dem größten $\Gamma$, nicht blind Nr. 1),
  alternativ von Hand eingegeben.
- Gesamterdbebenkraft $F_b = S_d(T_1)\,m\,\lambda$, $m$ = Summe der Massen, $\lambda$ = 0,85 oder 1,0 (Regel
  der Norm, zur Wahl).
- Verteilung auf die Knoten mit Masse: $F_i = F_b\,\dfrac{s_i m_i}{\sum s_j m_j}$, $s_i$ aus der ersten
  Eigenform oder linear über die Höhe ($z_i$).
- **Ergebnis ist ein Lastfall** „E (Ersatzkraft)“ mit Knotenlasten, den die App anlegt bzw. überschreibt. Die
  Studierenden kombinieren ihn selbst (6.12, auch mit dem Dialog „Faktoren nach EC 0“, Kategorie AE) und rechnen ihn
  wie jeden Lastfall. Das ist der didaktische Einstieg: Alles bleibt sichtbar und nachrechenbar.

## Multimodales Antwortspektrumverfahren (Schritt 3)

Je Eigenform $n$ und Richtung $r$ (Einflussvektor $\mathbf r$ wie beim Zeitverlauf, mit Lagern):

$$
\Gamma_n = \frac{\boldsymbol\phi_n^T \mathbf M \mathbf r}{\boldsymbol\phi_n^T \mathbf M \boldsymbol\phi_n},\qquad
\mathbf u_n = \Gamma_n\,\frac{S_d(T_n)}{\omega_n^2}\,\boldsymbol\phi_n
$$

Aus $\mathbf u_n$ folgen mit der Elementrechnung Schnittgrößen, Auflagerkräfte und Verformungen der Eigenform
(linear). Die Werte $E_n$ werden je Größe überlagert:

- SRSS: $E = \sqrt{\sum E_n^2}$, zulässig bei gut getrennten Eigenformen ($T_j \le 0{,}9\,T_i$).
- CQC: $E = \sqrt{\sum_i \sum_j \rho_{ij} E_i E_j}$ mit $\rho_{ij}$ nach Der Kiureghian aus der Dämpfung
  $\xi$ (vorgegeben 5 %).

Kontrollen und Hinweise:

- Summe der effektiven Massen $\ge$ 90 % je Richtung und alle Eigenformen mit $m_{eff} > 5$ % (EN 1998-1,
  4.3.3.3.1). Sonst Hinweis „mehr Eigenformen rechnen“.
- Ohne Masse aus Lasten bzw. Wichte: Fehlermeldung.

Richtungen: $E_x$ und $E_z$ einzeln, kombiniert nach Wahl $E_x \oplus 0{,}3E_z$ und $0{,}3E_x \oplus E_z$
(4.3.3.5.2) oder SRSS.

**Ergebnis $S_{stat} \pm E$:** Grundzustand (keiner, Kombination oder Bauablauf B$k$) plus/minus $E$, ausgegeben
wie eine Umhüllende: je Stelle max und min, dazu $E$ allein. Das Vorzeichen geht bei der Überlagerung verloren.
Zusammengehörige Werte (z. B. $M$ und $N$ für den Nachweis) gibt es nicht. Das steht im Handbuch.

Verschiebungen: $d_s = q_d\,d_e$ (4.3.4), ausgewiesen neben $d_e$. Der Empfindlichkeitsbeiwert $\theta$ (4.4.2.2)
braucht Geschosse und kommt später.

## Bezug zu Theorie II. Ordnung und Nichtlinearität

Das Antwortspektrum ist linear. Am System des Grundzustands (Bauablauf B$k$, ggf. mit $K - K_G$ später) werden die
Eigenformen gerechnet. Bei nichtlinearem Material oder Federn mit Kennlinie gilt die Anfangssteifigkeit, mit
Hinweis. Für Nichtlineares sind Pushover und Zeitverlauf da.

# Datei

Neues Feld `antwortspektrum` (Dateiversion 12), fehlt in alten Dateien:

```json
"antwortspektrum": {
  "spektren": { "h": { "id": "DIN4149", "p": { "zone": "2", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5" } },
                "v": null },
  "quelle": { "text": "GFZ Erdbebenzonenabfrage, Darmstadt", "datum": "2026-12-14" },
  "verfahren": "modal", "ueberlagerung": "CQC", "xi": 0.05, "richtungen": "x",
  "grundzustand": { "art": "bau", "nr": 3 },
  "ersatzkraft": { "lambda": "0.85", "verteilung": "eigenform", "T1": "" }
}
```

Parameter werden als Text gespeichert wie in den Tabellen, damit Normen ohne Programmänderung neue Parameter
bekommen können. Unbekannte `id`: Hinweis „Spektrum dieser Norm gibt es in dieser Version nicht“, Rechnung ohne
Spektrum.

# Ausgabe

- Tab Ergebnisse: Kennwerte des Spektrums, Tabelle je Eigenform ($T_n$, $S_d(T_n)$, $\Gamma_n$, $m_{eff}$,
  Anteil), Summe der effektiven Massen, dann $E$ und $S_{stat} \pm E$ für Knoten, Lager und Stäbe wie bei der
  Umhüllenden.
- Grafik: Zustandslinien max/min wie bei der Umhüllenden, Eigenformen wie bisher.
- PDF: dieselben Blöcke, Spektrum als Grafik (wie die Diagramme des Zeitverlaufs per Canvg).
- Theorie-Handbuch: neues Kapitel „Antwortspektrum“ mit Herleitung, SRSS/CQC, Ersatzkraftverfahren, Beispiel.

# Tests (App-Test t54 ff.)

- Einmassenschwinger (Kragstütze mit Kopfmasse): $F = m\,S_d(T)$, $M_{Fuß} = F h$, je Norm ein Punkt in jedem
  Ast des Spektrums (Handrechnung).
- Spektrum allein: $S_d(T)$ an festen Perioden für jede Norm und Bodenklasse gegen eine Tabelle in `pruefen.py`
  (Werte aus dem Normtext).
- Kragstütze mit zwei Massen: SRSS und CQC gegen `nachrechnung/t55_nachrechnung.py` (geschlossene Eigenformen).
- Ersatzkraftverfahren: erzeugter Lastfall (Knotenlasten) und Schnittgrößen.
- Grundzustand B$k$ ± E: max/min = stat ± E.
- Datei: alte Datei ohne Feld, unbekannte Norm-`id`.

# Schritte

1. **Spektren und Dialog:** Schnittstelle, EN 1998-1, DIN 4149, Wertetabelle (NA zunächst über die
   Wertetabelle), Grafik, GFZ-Knopf, Datei, Tests der Spektrenwerte. **Erledigt V3.6.7** (14.12.2026):
   `src/pages/spektren/`, `src/pages/antwortspektrum.ts`, `src/components/dr-antwortspektrum.ts` (Tab Dynamik
   unter dem Zeitverlauf), Dateiversion 12, App-Test t54a. DIN 4149-Werte aus der Norm in `vorlagen/` (Tab. 2–5,
   Gl. (6)–(9)); die EN-1998-1-Werte (Tab. 3.2/3.3/3.4) sind noch gegen den Normtext zu prüfen.
2. **Vereinfachtes Verfahren:** $T_1$, $F_b$, Verteilung, Lastfall „E“ erzeugen, Ausgabe, Tests. **Erledigt V3.6.8**
   (14.12.2026): `src/pages/ersatzkraft.ts` (Rechnung), `src/pages/ersatzkraft_lastfall.ts` (Lastfall E, Tabelle),
   Aufruf in `rechnen.ts` nach der Eigenwertberechnung, PDF, App-Tests t54b–f. Festlegungen:
   - nur Richtung x; $T_1$ = Eigenform mit der größten effektiven Masse in x oder von Hand;
   - $m_i$ = Massen der freien Knoten in x, $m_i = \mathbf r_i^T(\mathbf M\mathbf r)_i$ (Zeilensummen der Massenmatrix),
     $m = \sum m_i$ (Masse an den Lagern zählt nicht);
   - $s_i$ = x-Verschiebung der Grundeigenform (größte = 1) oder Höhe über dem tiefsten gelagerten Knoten;
   - $\lambda$ = 1,0 oder 0,85 zur Wahl, Hinweis bei $T_1 > 2T_C$; Hinweis bei $T_1$ über der Grenze der Norm
     (DIN 4149: $4T_C$, EN/NA: $\min(4T_C;\,2\,\mathrm s)$);
   - Lastfall „E Ersatzkraft x“, Kategorie AE, ohne Masse; Kräfte an CAD-Knoten als Knotenlast, an Zwischenknoten als
     Einzellast in globaler x-Richtung am Stab; bei jeder Rechnung ersetzt, unverändert, wenn die Kräfte gleich sind;
   - zusätzlich das Spektrum DIN EN 1998-1/NA:2011-01 (Gl. NA.10–NA.13, $T_B$ = 0,01 s, $\beta$ = 0).

   **GFZ-Daten einfügen, V3.6.9:** Die Seite https://d-eqhaz16.gfz.de/ zeigt nach „Search“/„Plot“ die Werte unter
   „download as“ (Text/CSV oder JSON). Der Text wird in die Wertetabelle eingefügt und erkannt (`spektren/gfz.ts`):
   Perioden 0,02–3 s, Fraktile mean/median/84 % wählbar, Einheit m/s², Quelle (Ort, Koordinaten, Wiederkehrperiode) und
   Datum werden eingetragen. Ein Abruf direkt aus der App geht nicht: der GFZ-Server sendet keine CORS-Freigabe
   (`db_access/db_autocomplete.php`, `plugins/plotly/gshap_plotly.php?id=…&retper=R475a`). Ganz automatisch nur
   über einen Proxy auf dem eigenen Server oder mitgelieferte Daten, beides nur mit Zustimmung des GFZ.
3. **Multimodal:** $\mathbf u_n$, Elementrechnung je Eigenform, SRSS/CQC, Massenkontrolle, $S_{stat} \pm E$,
   Ausgabe in Tab Ergebnisse, Grafik und PDF, Tests. **Erledigt V3.7.0** (14.12.2026): `src/pages/multimodal.ts`
   (Γ, q_n, ρ nach Der Kiureghian, Überlagerung, Kontrollen, Bericht), `as_multimodal` in `rechnen.ts` (Stabendgrößen
   und Lagerkräfte je Eigenform mit denselben Hilfsfunktionen wie der Zeitverlauf), Grafik `draw_as_huelle`,
   App-Tests t54g–j. Festlegungen:
   - nur Richtung x; SRSS und CQC beide, CQC vorgegeben, ξ für die CQC einstellbar (5 %);
   - alle gerechneten Eigenformen werden überlagert, die Anzahl kommt aus dem Tab Dynamik;
   - Kontrollen als Hinweise: Σ M* < 90 % (mit Unterscheidung, ob Masse an den Lagern hängt, 4.3.3.3.1(5)); letzte
     Eigenform noch > 5 % und mehr als 5 % fehlen; bei SRSS maßgebende Eigenformen (M* ≥ 1 %) mit T_j > 0,9 T_i;
   - Grundzustand keiner, Lastfall oder Kombination (Th. I. O.); Bauablauf noch nicht;
   - Schnittgrößen entlang der Stäbe: je Eigenform linear zwischen den Stabenden (wie beim Zeitverlauf), an den
     Stellen der Zustandslinie des Grundzustands bzw. an den Teilungspunkten;
   - Ausgabe: Tabelle der Eigenformen (T, S_d, Γ, M*, q), Fußschub, Knoten, Lager, Stabenden, Schnittgrößen mit
     stat., E, max, min; Grafik: Grundzustand als Fläche, max/min als Linien (seit V3.7.6 unter der Auswahl
     „Antwortspektrum (multimodal)“); PDF wie der Tab;
   - $d_s = q_d d_e$ nur als Hinweis, $\theta$ später.
   **Spektrum DIN EN 1998-1/NA:2021-07, V3.7.2** (V3.7.1 hieß es „NA 2020“, nach Folien und Excel-Tabelle):
   `spektren/na2021.ts`, id `NA2021`, nach dem Normtext `vorlagen/DIN EN 1998-1-NA - 2021.pdf`: Eingabe S_aP,R (GFZ),
   a_gR = S_aP,R/2,5 (Gl. NA.1), a_g = γ_I a_gR, γ_I nach Tab. NA.5; T_B/T_C/T_D nach Tab. NA.1, für 975 und 2 475 Jahre
   nach Tab. NA.E.1 (Auswahl Wiederkehrperiode); S nach Tab. NA.2 in drei Stufen, B-S wie C-S; geologische Klasse
   unbekannt (B-?, C-?): S der Klasse R, T_C der Klasse S. Bemessungsspektrum nach EN Gl. 3.13–3.16 (der NA ändert nur
   β = 0), also erster Ast ab 2/3 a_g S (die VBA-Funktion `SD_2020` beginnt bei a_g S); T_A = 0,02 s aus Bild NA.2 nur
   für die Darstellung im Frequenzbereich, nicht verwendet. Vertikal elastisch nach Tab. NA.3 (0,7 a_g, S = 1, β0 = 3,0,
   T_B 0,05 s, T_C 0,2 s, T_D 1,2 s). Hinweis im Dialog bei a_g S ≤ 0,5 m/s² (sehr geringe Seismizität, NDP 3.2.1(5)P).
   Neue optionale Schnittstelle `TSpektrum.hinweise`.
   **Spektrum DIN EN 1998-1/NA:2023-11, V3.7.7:** Die Ausgabe 2021-07 wurde nie eingeführt; ersetzt durch die
   Ausgabe 2023-11 (`vorlagen/DIN EN 1998-1-NA.pdf`), `spektren/na2023.ts`, id `NA2023`. Wortweiser Vergleich der
   Normtexte: Tabellen NA.1–NA.5, NA.E.1, die Regel „geologische Klasse unbekannt“ und Anhang NA.D sind gleich; neu
   sind nur die Baugrundklassen (NDP 3.1.2(1), Text), die Karte der geologischen Untergrundklassen (Bild NA.G.1, digital
   NA.K) und NDP 5.4.3.5.2(1). Die Wertetabelle „NA:2023-11“ heißt jetzt „aus der GFZ-Abfrage“ (id `GFZ_TABELLE`).
   **Anhang NA.D im Ersatzkraftverfahren, V3.7.3:** Auswahl Verfahren EN 4.3.3.2 / Gl. NA.D.1 (F_b = S_d(T_1) M λ, wie EN,
   aber mit Hinweisen: q ≤ 1,5, Kategorie I–III, Höhe ≤ 20 m, Voraussetzungen NA.D.1 und Massen NA.D.2(2) selbst
   prüfen, d_s = q d_e) / Gl. NA.D.3 (F_b = S_dmax M, S_dmax = S_aP,R S γ_I/1,5 über `TSpektrum.sd_max_na_d`, nur NA2021;
   ohne λ und ohne T_1-Grenze). T_1 wahlweise aus der Eigenform, als 2 √u (EN Gl. 4.9, NA.D.2: u = x-Verschiebung der
   Oberkante, d. h. größte unter den Massenknoten mit kleinstem z, unter g·M r_x, K⁻¹ aus der elastischen Steifigkeit)
   oder von Hand. Verteilung NA.D.5 = linear mit der Höhe. Torsion NA.D.4(1): auf Wunsch F_i · 1,15. Nicht gebaut:
   Exzentrizitäten NA.D.4(2)/(3) (räumlich), Richtungskombination NA.D.5, NA.D.7–10. Tests t54k–m.
   **Berechnungsart „statisch + Erdbeben“, V3.7.6** (`stadyn` = 2, Wunsch des Nutzers, weil das Umschalten zwischen
   statisch und dynamisch verwirrte): Tab Dynamik sichtbar, dort nur das Antwortspektrum (der Zeitverlauf nur bei
   „dynamisch“, dort kein Antwortspektrum mehr). Ablauf in `calculate()`: `erdbeben_vorab` (Massenmatrix,
   Eigenwerte linear Th. I. O., u_g, Ersatzkräfte, Lastfall E, `as_multimodal_formen` mit der linearen Elementsteifigkeit),
   dann die Statik wie eingestellt (Th. I./II. O., linear/nichtlinear), dann `erdbeben_nachlauf` (Ausgabe Eigenwerte,
   Ersatzkraft, `as_multimodal_huelle` mit dem Grundzustand nur bei Th. I. O. linear, sonst Hinweis). Haben sich die
   Lasten des Lastfalls E geändert, gibt `calculate()` 2 zurück und `rechnen()` rechnet einmal neu (die Eingabe ist
   vorher gelesen). Lastfall E legt schon „ok“ im Dialog an (leer); `cad_rechnen` lässt ihn bei „statisch + Erdbeben“
   stehen, auch ohne Lasten (sonst fielen der letzte Lastfall und seine Spalte in den Kombinationen weg). Grafik:
   Auswahl „Antwortspektrum (multimodal)“ im Lastfall-Menü für die Hüllkurven. Test t54n (Th. II. O., Kombination
   mit E, Hinweis zum Grundzustand); t54b–m rechnen mit `stadyn` 2.
4. **Handbuch-Kapitel**, Übersetzungen, Kurzdoku.
5. Später: Vertikalspektrum je Norm, $\theta$-Beiwert, Pushover nach N2
   (Anhang B), weitere Länder.

# Zu entscheiden

Beantwortet (14.12.2026): 1. NA 2023-11 zunächst über die Wertetabelle; 2. DIN 4149:2005-04 liegt in `vorlagen/`;
3. der GFZ-Knopf reicht; 5. erst das Ersatzkraftverfahren; 4. die App legt den Lastfall E selbst an, die Tabelle wird
trotzdem ausgegeben; 6. SRSS und CQC beide gleich (V3.7.0). Offen: 7.

1. **DIN EN 1998-1/NA:** Ausgabe 2021-07 oder 2023-11? Gleich als eigenes Spektrum (dann brauche ich die Formeln
   aus dem NA) oder zuerst über die Wertetabelle?
2. **DIN 4149:** Gilt die Fassung 2005-04? Bitte die Tabellenwerte ($a_g$ je Zone, $S$/$T_B$/$T_C$/$T_D$ je
   Untergrund-Kombination, Untergrenze) bestätigen oder die Normseiten in `vorlagen/` legen.
3. **GFZ:** Reicht der Knopf, der ein eigenes Fenster öffnet, plus „Werte einfügen“? Willst du beim GFZ nach einer
   Schnittstelle fragen?
4. **Ersatzkraftverfahren als Lastfall:** Soll die App den Lastfall „E“ selbst anlegen (und bei neuer Rechnung
   überschreiben), oder nur die Kräfte als Tabelle zeigen, die die Studierenden dann von Hand eintragen?
5. **Reihenfolge:** Erst Schritt 2 (Ersatzkraft) als Einstieg, dann 3 (multimodal)? Oder umgekehrt?
6. **Überlagerung:** SRSS und CQC beide von Anfang an, oder CQC später?
7. **Vertikal:** Vertikalspektrum gleich mit oder später?
