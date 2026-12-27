---
title: "Entwurf: Bodenbeschleunigung aus dem Antwortspektrum erzeugen"
subtitle: "Stand 26. Dezember 2026 (V3.22.0) – Stufe 1 umgesetzt"
lang: de
---

# Ziel und Entscheidungen

Im Dialog „Zeitverlauf“ kann die Bodenbeschleunigung heute aus einer Funktion (Sinus, Rechteck …) oder aus einer Datei
kommen. Neu dazu kommt ein **künstliches Beben**, das d2beam aus dem Antwortspektrum der Norm erzeugt. Man braucht dann
keine Aufzeichnung zu suchen und zu skalieren, und die Anregung passt zum Standort.

**Entscheidungen des Nutzers (26. Dezember 2026):**

- Das Beben wird im Dialog Zeitverlauf erzeugt, die Eingaben zum Spektrum werden dort eingeblendet.
- Verfahren nach dem Vorbild von SIMQKE (Gasparini und Vanmarcke, 1976): Sinusschwingungen mit zufälligen Phasen,
  deren Amplituden schrittweise an das Zielspektrum angepasst werden.

- Die Standortwerte gelten gemeinsam mit dem Block Antwortspektrum. Ist dort eine Tabelle gewählt, bleibt sie
  unverändert, und das Beben hat eigene Werte.
- Das Anheben auf die Normregeln ist voreingestellt und abschaltbar, der Faktor wird angezeigt.
- Die vertikale Richtung gehört schon zu Stufe 1.
- Stufe 2 ist zurückgestellt (Nutzer, 27. Dezember 2026): d2beam soll ein Lehrprogramm bleiben. Die Anforderungen der Norm stehen
  zur Information im Handbuch 16.6.

Stufe 1 ist in V3.22.0 umgesetzt (Tests t96a–e, Handbuch 16.6). Die Abschnitte „Ausgangslage“ und „Vorabprobe“
beschreiben den Stand davor.

# Ausgangslage

Vorhanden und weiter nutzbar:

- `TAkzelerogramm` (`zeitverlauf.ts`) enthält eine Aufzeichnung: Zeiten, Beschleunigungen in x und z in m/s², auf Wunsch
  Bodenverschiebungen. Die Rechnung in `rechnen.ts` liest nur diese Daten. Ein erzeugtes Beben, das dort abgelegt wird,
  läuft ohne Änderung am Rechenkern in der modalen Berechnung und in der Zeitintegration.
- `TSpektrum.se(T, p, r)` liefert das elastische Spektrum mit 5 % Dämpfung für EN 1998-1, DIN EN 1998-1/NA:2011,
  NA:2023 und DIN 4149. Das eingegebene Tabellenspektrum hat kein `se`.
- `nj_koeffizienten` (Nigam-Jennings) rechnet den Einmassenschwinger exakt für linear veränderliche Beschleunigung.
  Damit lässt sich das Spektrum des erzeugten Bebens bestimmen.

Es fehlen der Generator, das Vergleichsbild und die Eingaben. Der Block „Antwortspektrum“ im Tab Dynamik ist beim
modalen Zeitverlauf und bei der Zeitintegration ausgeblendet, sein Formular steht dort also nicht zur Verfügung.

# Was die Norm verlangt

DIN EN 1998-1:2010-12, 3.2.3.1.2 und 4.3.3.4.3:

| Regel | Inhalt |
|---|---|
| 3.2.3.1.2(1)P | Zielspektrum ist das **elastische** Spektrum mit 5 % Dämpfung |
| 3.2.3.1.2(2)P | Die Dauer muss zur Magnitude und den anderen Merkmalen des Bebens passen |
| 3.2.3.1.2(3) | Ohne standortspezifische Angaben: gleichbleibend starker (stationärer) Teil mindestens 10 s |
| 3.2.3.1.2(4) a | Mindestens 3 Zeitverläufe |
| 3.2.3.1.2(4) b | Mittel der Spektralwerte bei T = 0 nicht kleiner als a_g·S |
| 3.2.3.1.2(4) c | Zwischen 0,2 T₁ und 2 T₁ liegt das mittlere Spektrum überall bei mindestens 90 % des Zielspektrums |
| 4.3.3.4.3(3) | Ab 7 nichtlinearen Berechnungen gilt der Mittelwert der Antwort, sonst der ungünstigste Wert |

Im NA:2021 und im älteren NA wurde per Textsuche keine abweichende Festlegung zu 3.2.3.1.2 gefunden. DIN 4149 enthält
nach derselben Suche keine Regeln für Zeitverläufe; für ihr Spektrum würden wir die Regeln der EN anwenden.

**Verhaltensbeiwert q:** Er geht nicht in das Beben ein, denn das elastische Spektrum enthält ihn nicht. Bei einer
nichtlinearen Rechnung verzehren die Federn die Energie selbst. Bei einer linearen Rechnung sind die Schnittgrößen
elastisch, also mit q = 1. Das muss im Dialog und im Ausdruck stehen, sonst vergleicht man sie falsch mit dem
Antwortspektrumverfahren.

# Verfahren

## Ansatz

Das Beben ist eine Summe aus n Sinusschwingungen mit einer Hüllkurve I(t):

$$ a(t) = I(t) \sum_{k=1}^{n} A_k \sin(\omega_k t + \varphi_k) $$

- **Perioden** T_k = 2π/ω_k: n = 100, gleichmäßig verteilt auf der logarithmischen Achse, Vorgabe 0,03 s bis 4 s.
- **Phasen** φ_k: zufällig zwischen 0 und 2π. Sie kommen aus einem eigenen kleinen Zufallsgenerator mit einer
  **Startzahl**. Gleiche Startzahl ergibt das gleiche Beben. `Math.random` scheidet aus, weil es keine Startzahl hat.
- **Hüllkurve**: Anstieg (t/t₁)² bis t₁, dann 1 während der Starkbebenphase T_s, danach exponentielles Abklingen auf
  5 % am Ende. Vorgabe: t₁ = 2 s, T_s = 10 s, Gesamtdauer 20 s.
- **Zeitschritt des Bebens**: 0,01 s.

## Startwerte der Amplituden

Aus dem Zielspektrum S_e und der Dämpfung ξ = 5 % folgt näherungsweise die spektrale Leistungsdichte G und daraus die
Amplitude:

$$ G(\omega_k) \approx \frac{2 \xi}{\pi \omega_k} \frac{S_e(T_k)^2}{r^2}, \qquad A_k = \sqrt{2\, G(\omega_k)\, \Delta\omega_k} $$

Der Spitzenfaktor r (Größtwert durch Effektivwert) wird fest mit 3 angesetzt. Der genaue Wert ist unwichtig, weil die
folgende Iteration ihn ausgleicht. SIMQKE bestimmt die Startwerte genauer.

## Iteration

1. a(t) aus den Amplituden berechnen, Grundlinie korrigieren.
2. Für jede Periode T_k den Schwinger mit 5 % Dämpfung durchrechnen: S_vorh(T_k) = ω_k²·max|u|.
3. Amplituden anpassen: A_k ← A_k · S_e(T_k)/S_vorh(T_k).
4. Zurück zu 1., 10 Durchläufe.

Die Iteration **konvergiert nicht streng**, denn jede Schwingung beeinflusst auch die Nachbarperioden. Nach wenigen
Schritten schwankt die Abweichung. Deshalb wird der beste Durchlauf behalten, nicht der letzte.

## Grundlinienkorrektur

Ohne Korrektur bleibt am Ende eine Geschwindigkeit übrig, und die Bodenverschiebung läuft weg. Von a(t) wird deshalb
I(t)·(c₀ + c₁·t) abgezogen. c₀ und c₁ folgen aus zwei linearen Gleichungen, sodass Geschwindigkeit und Verschiebung am
Ende null sind. Die Korrektur gehört **in** die Iteration, damit das gezeigte Spektrum zum gespeicherten Beben gehört.

Die Bodenverschiebungen u(t) werden durch genaue Integration mitgeliefert (`ux`, `uz`).

## Beide Richtungen

Horizontal und vertikal bekommen eigene Phasen und eigene Zielspektren (`se` mit Richtung `h` bzw. `v`). In der Ebene
gibt es nur eine horizontale Richtung. Vorgabe ist nur x, z lässt sich zuschalten.

# Vorabprobe

Das Verfahren wurde mit einem kurzen Python-Programm erprobt: 100 Perioden, 8 Iterationen, Startzahlen 1 bis 7,
Starkbebenphase 10 s, Dauer 20 s, Δt = 0,01 s, a_g = 1 m/s². Verglichen wird an 120 Perioden zwischen 0,04 s und 4 s,
also auch zwischen den Stützstellen. Angegeben ist S_vorh/S_e.

| Auswertung | kleinster Wert | größter Wert |
|---|---|---|
| einzelne Beben | 0,77 bis 0,92 | 1,15 bis 1,32 |
| Mittel der Beben 1–3 | 0,87 | 1,13 |
| Mittel der Beben 4–6 | 0,93 | 1,13 |
| Mittel der Beben 1–7 | 0,94 | 1,08 |

Die Werte gelten für zwei Spektren zusammen: T_B/T_C/T_D = 0,15/0,5/2,0 s mit S = 1,2 und 0,05/0,2/2,0 s mit S = 1,0.

Daraus folgt:

- **Ein einzelnes Beben erfüllt die 90 % oft nicht**, das Mittel aus drei Beben fast oder ganz. Die Beben 1–3 brauchen
  einen gemeinsamen Faktor von 1,033.
- Die größte Bodenbeschleunigung liegt im Mittel 16 bis 21 % über a_g·S. Regel b ist damit eingehalten.
- Mehr Perioden (200 oder 300 statt 100) brachten bei drei Startzahlen keine klare Verbesserung, ein gedämpfter
  Korrekturschritt (Exponent 0,6) auch nicht.
- Geschwindigkeit und Verschiebung am Ende sind bis auf Rundungsfehler null. Die größte Bodenverschiebung liegt
  zwischen 1 und 7 cm.
- Ein Beben mit 10 Iterationen braucht in Python knapp 2 s. Kompiliert im Browser ist deutlich weniger zu erwarten, das
  ist aber nicht gemessen.

**Folge für das Programm:** Nach der Iteration wird das Beben auf Wunsch mit einem Faktor ≥ 1 so angehoben, dass die
Regeln b und c erfüllt sind. In Stufe 1 gilt der Faktor für das einzelne Beben, in Stufe 2 für den ganzen Satz.

# Bedienung

Im Dialog Zeitverlauf erhält die Auswahl „Bodenbeschleunigung“ den Eintrag **„künstliches Beben aus Antwortspektrum“**.
Darunter erscheinen dann:

1. **Spektrum:** Norm und Standortwerte, dieselben Felder wie im Block Antwortspektrum. Der Verhaltensbeiwert q bleibt
   ausgeblendet. Das Tabellenspektrum steht nicht zur Wahl, weil d2beam nicht weiß, ob es elastisch ist.
2. **Beben:** Starkbebenphase, Gesamtdauer, Startzahl mit Knopf „nächste Startzahl“, Richtung x bzw. x und z.
   Hüllkurvenanstieg und Periodenbereich stehen unter „weitere Einstellungen“.
3. **T₁** für die Prüfung von 0,2 T₁ bis 2 T₁: aus der letzten Eigenwertberechnung, wenn vorhanden, sonst von Hand.
   Ohne T₁ wird der ganze Periodenbereich geprüft, in z immer.
4. **Knopf „Beben erzeugen“** mit zwei Bildern: a(t) sowie Zielspektrum, 90-%-Linie und erreichtes Spektrum. Darunter
   stehen die Prüfungen b und c in Worten („eingehalten“ bzw. bei welcher Periode nicht).

Ändert man danach eine Eingabe, passt das Beben nicht mehr dazu. Der Dialog weist darauf hin und verlangt vor dem OK ein
neues Beben. Es wird **nicht** still neu erzeugt.

Ist die Berechnungsdauer kürzer als das Beben, bietet der Dialog an, sie anzupassen.

# Daten und Datei

- `Bodenart` bekommt den Wert `'spektrum'`.
- Neue Klasse `TSpektrumBeben` in `TZeitverlauf`: Startzahl, T_s, Dauer, t₁, Periodenbereich, Richtung, T₁ und eine
  Kopie von Spektrum-id und Parametern, mit denen das Beben erzeugt wurde. An der Kopie erkennt der Dialog, ob das Beben
  noch zu den Eingaben passt.
- Das Beben selbst steht in `akzelerogramm`, gerundet auf 5 gültige Stellen. Es wird **gespeichert** und beim Laden nicht
  neu erzeugt. So bleiben Ergebnisse gleich, auch wenn sich der Generator später ändert. Bei 2 001 Punkten und einer
  Richtung sind das mit Bodenverschiebung grob 50 kB.
- Wechselt man von „Datei“ zu „künstliches Beben“, würde die eingelesene Aufzeichnung überschrieben. Vorher fragt der
  Dialog nach.
- Undo/Redo speichert Zwischenstände der ganzen Eingabe. Diese liegen nur im
  Arbeitsspeicher, höchstens 200 Stände. Im localStorage steht nur der aktuelle Stand.
- Ältere d2beam-Versionen kennen `'spektrum'` nicht. Daher neue Dateiversion.

# Programmaufbau

| Datei | Inhalt |
|---|---|
| `src/pages/beben_generator.ts` (neu) | Zufallsgenerator, Hüllkurve, Iteration, Grundlinie, Spektrum eines Verlaufs, Prüfungen; ohne Oberfläche und ohne globalen Zustand |
| `src/pages/beben_spektrum.ts` (neu) | verbindet Eingabe, Normspektren und Generator: Fehlerprüfung, Erzeugen, Befund, Texte |
| `src/components/spektrum_eingabe.ts` (neu) | Felder zu Norm und Parametern, aus `dr-antwortspektrum.ts` herausgelöst und von beiden Dialogen benutzt |
| `src/components/dr-spektrum-beben.ts` (neu) | Eingaben, Bilder und Prüfungen des künstlichen Bebens |
| `dr-zeitverlauf.ts` | neuer Eintrag, Rückfrage beim Überschreiben einer Aufzeichnung, Dauer anpassen |
| `zeitverlauf.ts` | `TSpektrumBeben`, Lesen und Schreiben |
| `rechnen.ts`, `cad_rechnen.ts` | `'spektrum'` wie `'datei'` behandeln |
| `ausgabe.ts` | Norm, Parameter, Startzahl, Dauer und Prüfungen drucken |

Das Herauslösen der Spektrumfelder ist ein eigener Schritt vorweg, der am Verhalten nichts ändert.

# Stufen

**Stufe 1: ein Beben.** Generator, Dialog mit Vergleichsbild, Speichern, Rechnung, Ausdruck, Übersetzung, Handbuch. Der
Ausdruck weist darauf hin, dass ein einzelnes Beben für einen Nachweis nicht reicht. Drei Beben kann man schon jetzt von
Hand rechnen, indem man die Startzahl ändert.

**Stufe 2: ein Satz aus 3 oder 7 Beben (zurückgestellt).** Aufeinanderfolgende Startzahlen, ein gemeinsamer Faktor, Prüfung am mittleren
Spektrum, Rechnung aller Beben nacheinander. Ausgewertet wird der ungünstigste Wert, ab 7 nichtlinearen Berechnungen der
Mittelwert. Dafür muss `dyn_zeitverlauf` mehrfach laufen und seine Extremwerte zusammenführen. Das greift in Hüllkurven,
Tabellen und PDF ein und ist deutlich mehr Arbeit als Stufe 1.

# Tests

- **Schwingerspektrum:** Halbsinus bzw. Sinus als Anregung, Vergleich mit der geschlossenen Lösung.
- **Startzahl:** Zweimal erzeugen ergibt dieselben Werte, eine andere Startzahl andere Werte.
- **Grundlinie:** Geschwindigkeit und Verschiebung am Ende null.
- **Spektrum:** Das erreichte Spektrum unabhängig in Python nachrechnen, auch zwischen den Stützstellen.
- **Ganze Rechnung:** Einmassenschwinger mit 5 % Dämpfung in d2beam. Die größte Verschiebung muss S_vorh(T)·(T/2π)²
  ergeben, und zwar modal und mit Zeitintegration (dort bis auf den Verfahrensfehler).
- **Datei:** Speichern und Laden ergibt dieselben Ergebnisse. Eine Datei aus main bleibt lesbar.

# Grenzen

- Ein künstliches Beben enthält alle Perioden gleichzeitig in voller Stärke. Es hat mehr starke Zyklen und mehr Energie
  als ein echtes Beben. Bei Federn mit Hysterese oder Ausfall kann das Ergebnis deshalb zu ungünstig sein.
- Die Schwankung zwischen zwei Startzahlen ist Teil des Verfahrens. Bei nichtlinearen Systemen kann sie groß sein.
- Rechenschritt der Zeitintegration: höchstens 0,01 s, sonst gehen Spitzen verloren. Der vorhandene Hinweis greift auch
  hier.

# Andere Verfahren

| Verfahren | Vorteil | Warum nicht zuerst |
|---|---|---|
| Anpassung im Frequenzbereich an einer echten Aufzeichnung | behält den Charakter des Bebens weitgehend | braucht eine Aufzeichnung als Eingabe |
| Anpassung mit Wavelets im Zeitbereich (RspMatch) | verändert die Aufzeichnung wenig, trifft das Spektrum gut | deutlich aufwendiger |
| Echte Beben auswählen und skalieren | realistisch | geht schon heute über „Datei“; Auswahl passender Beben bleibt beim Nutzer |

Die Anpassung im Frequenzbereich könnte später den Generator mitbenutzen: Die Phasen kämen dann aus der Aufzeichnung
statt aus dem Zufallsgenerator.
