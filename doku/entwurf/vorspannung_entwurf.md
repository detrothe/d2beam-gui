---
title: "Entwurf: Vorspannung und Spannschloss beim Schichtenstab"
subtitle: "Stand 18. Dezember 2026 (V3.7.33) – Vorschlag, noch nichts entschieden"
lang: de
---

# Ausgangslage

Heute weist `cad_rechnen.ts` Vorspannung (Elementlast typ 3, `TCAD_Vorspannung`, $\sigma_V$) und Spannschloss
(typ 4, `TCAD_Spannschloss`, $\delta_s$) an Schichtenstäben mit einer Meldung ab. Im Schichtenstab-Entwurf steht
dazu nur „wird mit Vordehnung neu durchdacht“, und die über die Stablänge quadratisch veränderliche Höhe $\bar z$
aus s3d wurde ausdrücklich nicht übernommen, weil sie für Spannglieder gedacht war.

**Was der Timoshenko-Stab heute rechnet** (Handbuch 7.7): Eine zentrische Vorspannung $\sigma_V$ auf dem ganzen
Querschnitt mit einem E-Modul. Im festgehaltenen Stab ist $N_0 = \sigma_V A$, das Werkstoffgesetz lautet
$\sigma - \sigma_V = E(\varepsilon_t - \varepsilon_0)$. $\sigma_V$ ist die Spannung zu Beginn der Rechnung
(Zustand 2: vorgedehnt und angeschlossen), der elastische Verlust kommt aus der Rechnung. Das passt genau zu einer
Zugstange. Für Spannbeton passt es nicht, weil dort nur der Spannstahl vorgedehnt ist und der Beton gedrückt wird.

**Was s3d gerechnet hat:** Eine Stahllage mit Höhe links/Mitte/rechts (Parabel über das Element) und einer
Vordehnung $\varepsilon_{0V}$ (`Q_Stahl(6)`), $\sigma = E_s(\varepsilon + \varepsilon_{0V})$. Das ist
sofortiger Verbund. Dazu gab es ein Spannstahlmodell mit Relaxation und „Zeitpunkt des Vorspannens“ (model14).

**Was der Schichtenstab dafür schon mitbringt:**

- Lagen mit eigenem Werkstoff, eigenem $E$ und eigener Wärmedehnzahl,
- eine **spannungsfreie Dehnung je Faser** (Temperatur: $\alpha_T\,T(z)$), Lastvektor
  $\int \mathbf B^T [N_T, M_T]\,dx$ aus den Spannungen bei $\varepsilon_0 = \kappa = 0$, nichtlinear als
  mechanische Dehnung in den Spannungen,
- Zustand je Integrationspunkt (Rissgedächtnis), Laststeigerung mit Ausgangszustand „Ende von K…“,
- Lastfall-Kategorie **P Vorspannung** (ohne ψ, ohne Masse).

Vorspannung ist im Schichtenmodell also **keine Last, sondern eine Vordehnung des Spannstahls**. Das ist dieselbe
Denkweise wie im Handbuch 7.7, nur nicht auf dem ganzen Querschnitt, sondern in einer Lage.

# Grundgedanke

Eine Spannstahllage $j$ hat die Fläche $A_p$, den E-Modul $E_p$, die Höhe $\bar z_p(x)$ (ab Oberkante, im Stab
veränderlich) und eine Vordehnung $\varepsilon_{p0}$. Mit der Gesamtdehnung der Faser
$\varepsilon(x, z) = \varepsilon_0(x) + z\,\kappa(x)$ und $z = \bar z_p - z_{ref}$ (ab Bezugsachse, nach unten
positiv) gilt

$$
\sigma_p = f_p\big(\varepsilon + \varepsilon_{p0} - \alpha_{T,p}\,T\big), \qquad
\varepsilon_{p0} = \frac{\sigma_{p0}}{E_p} .
$$

$f_p$ ist die Kennlinie des Spannstahls (linear: $E_p\,\varepsilon$). Bei $\varepsilon = 0$ ist
$\sigma_p = \sigma_{p0}$, das ist wieder Zustand 2 aus Bild 7.3 des Handbuchs. Die spannungsfreie Dehnung der Lage
ist damit

$$
\varepsilon_{frei,p} = \alpha_{T,p}\,T - \varepsilon_{p0} ,
$$

und die Vorspannung läuft im Element **über denselben Weg wie die Temperatur**: Bei linearem Material gibt sie die
Schnittgrößen der behinderten Dehnung

$$
N_V(x) = A_p\,E_p\,\varepsilon_{p0} = A_p\,\sigma_{p0}, \qquad M_V(x) = A_p\,\sigma_{p0}\,z_p(x)
$$

(Spannungen bei $\varepsilon_0 = \kappa = 0$ wie $N_T$, $M_T$; Vorzeichen beim Einbau am Code prüfen) und den
Lastvektor $\int \mathbf B^T [N_V, M_V]\,dx$.
Nichtlinear steckt $\varepsilon_{p0}$ in der mechanischen Dehnung der Lage, das Element ändert sich nicht.

**Was dabei von selbst herauskommt:**

- Der **elastische Spannkraftverlust** bei sofortigem Verbund: $\Delta\sigma_p = E_p\,\varepsilon_c(z_p)$, also
  $n\cdot\sigma_{c}$ in Höhe des Spannglieds.
- Die **Umlenkkräfte** einer geknickten oder gekrümmten Spanngliedachse und die Ankerkräfte am Stabende. Sie
  stecken in $\int \mathbf B^T [N_V, M_V]\,dx$ mit $z_p(x)$, man muss sie nicht eingeben.
- Der **statisch unbestimmte Anteil** (Zwangsmoment) im Durchlaufträger, aus der Verträglichkeit.
- Th. II. O.: Eine Vorspannung **mit Verbund** ist eine innere Kraft. Die Normalkraft des Gesamtquerschnitts aus
  Vorspannung ist im statisch bestimmten System null, also knickt ein Stab mit Verbund nicht unter seiner eigenen
  Vorspannung. Das ist richtig und ein guter Lehrpunkt (anders beim Spannglied ohne Verbund, siehe P3).

# Eingabe

## Spannstahl im Bewehrungssatz

**Vorschlag:** Ein Bewehrungssatz bekommt eine **Art**: Betonstahl (wie heute) oder **Spannstahl**. Ein
Spannstahlsatz ist das Spannglied, seine Lagen sind die Spannglieder bzw. Spanngliedgruppen.

| Satz (Spannstahl) | Bedeutung |
|---|---|
| Sorte | aus dem Normkatalog, z. B. Y1860S7 (Litze), Y1770C (Draht); „eigene Werte“ wie V3.7.33 |
| $E_p$ | Litzen 195 000, Drähte 205 000 MN/m² (EC 2 3.3.6) |
| Werte nichtlinear | $f_{p0,1k}$, $f_{pk}$, $\varepsilon_{uk}$ (zugeklappt wie beim Betonstahl) |
| Verbund | sofortig (Spannbett) / nachträglich / ohne (P3) |
| $\alpha_T$ | wie Betonstahl |

| Lage | Bedeutung |
|---|---|
| $A_p$ [cm²] | Eingabehilfe $n \times$ Litze (z. B. 0,6″ = 1,40 cm²; 0,62″ = 1,50 cm²) |
| $\bar z_a$, $\bar z_m$, $\bar z_e$ [cm] | Höhe am Anfang, in der Mitte und am Ende **des Zuordnungsbereichs** $[x_a, x_e]$, dazwischen Parabel; $\bar z_m$ leer = gerade |
| Bezug | von oben / von unten, wie bei den Lagen |
| $\varnothing_p$ [mm] | Ersatzdurchmesser, für Verbund (ξ, Zuggurt) und Übertragungslänge |

Damit bleibt **ein** Zuordnungsweg (Tabelle im Dialog Stab-Eigenschaften, $x_a$, $x_e$, vom Anfang/Ende). Die
Parabel bezieht sich auf den Zuordnungsbereich, nicht auf den Stab. Ein Spannglied über ein Feld mit Hochpunkt über
der Stütze sind also zwei Zuordnungen (Feldparabel und Stützparabel) mit gleicher Höhe am Wendepunkt. Ein
Spannglied über mehrere Stäbe sind entsprechend mehrere Zuordnungen. Ein Knick der Achse (zwei Parabeln mit
verschiedener Neigung) gibt eine Einzelumlenkkraft; die kommt von selbst.

Begründung gegen eine eigene Liste „Spannglieder“: Geometrie, Stahl und Zuordnung sind dieselben wie beim
Betonstahl, nur die Höhe ist veränderlich. Der Satz „kennt den Querschnitt nicht“ bleibt richtig, weil sich die
Parabel auf den Bereich bezieht.

## Spanngliedverlauf über mehrere Stäbe (Strang) – Idee vom 18. Dezember 2026

Mit einer Parabel je Zuordnung muss man an den Stabgrenzen selbst auf gleiche Höhe **und gleiche Neigung** achten,
sonst entsteht ein ungewollter Knick mit einer Einzelumlenkkraft. Besser: Der Verlauf wird **einmal über mehrere
Stäbe** definiert und beim Rechnen auf die Stäbe verteilt.

- **Eingabe:** Stäbe auf einer Geraden selektieren → Dialog „Spannglied“. Das Programm prüft, dass die Stäbe
  zusammenhängen und auf einer Geraden liegen (Toleranz), ordnet sie und bildet die Lauflänge $s$ von einem Ende.
  Gespeichert wird die **Gerade** (Anfangs- und Endpunkt global), nicht die Stabnummern. Beim Rechnen bekommen alle
  Schichtenstäbe auf dieser Strecke ihr Stück. So übersteht das Spannglied das Teilen von Stäben, Umnummerieren und
  Verschieben von Zwischenknoten; fehlt ein Stab oder ist einer kein Schichtenstab, gibt es einen Fehler.
- **Verlauf:** Punkte $(s, \bar z)$ mit Typ *Hochpunkt/Tiefpunkt* (Tangente waagerecht), *Anker* (Tangente frei)
  und *Knick* (gewollt, z. B. Umlenksattel). Zwischen einem Hoch- und einem Tiefpunkt liegen zwei Parabeln mit
  gemeinsamer Tangente im **Wendepunkt**, dessen Lage als Anteil des Abstands eingegeben wird (Vorbelegung z. B. 0,1
  der Feldlänge vom Stützenhochpunkt). Das ist die übliche Spanngliedführung, $C^1$-stetig, und je Parabel ist die
  Umlenkkraft konstant ($u = P/r$), was sich gut erklären lässt.
  *Alternative:* kubischer Hermite-Spline durch die Punkte (formerhaltend, ohne Überschwingen). Auch $C^1$, aber
  die Umlenkkraft ist nicht stückweise konstant und Hoch-/Tiefpunkte liegen nicht genau fest. Ein natürlicher
  kubischer Spline schwingt über und ist für Spannglieder ungeeignet.
- **Übertragung auf die Elemente:** `cad_rechnen` teilt an den Wende- und Knickpunkten wie an einer
  Bewehrungsgrenze. Dann ist $z_p(x)$ je Teilelement **eine** Parabel, und der Lastvektor bleibt exakt integrierbar.
- **Was der Strang zusätzlich bringt:** Die Spannglied-Länge ist bekannt, deshalb geht die Reibung
  $e^{-\mu(\theta + kx)}$ über die ganze Länge mit Spannanker an einem oder beiden Enden (P2). Auch ein Spannglied
  ohne Verbund (P3) braucht die Kopplung über die ganze Länge. Der Strang ist damit für P2/P3 ohnehin nötig.
- **Steifigkeit und Sorte:** Der Strang verweist auf einen Spannstahlsatz (Sorte, $E_p$, $A_p$, Verbund). Die
  Zuordnung je Stab wird aus dem Strang erzeugt und ist im Stab-Dialog nur sichtbar, nicht änderbar.
- **Später:** Stäbe nicht auf einer Geraden (polygonaler Träger, Rahmenecke). Der Verlauf in $s$ wäre dann längs
  der Stabachsen, ein Knick der Achse gibt eine Umlenkkraft. Zunächst nicht.

Die Parabel je Zuordnung (oben) bleibt für den einfachen Fall eines Stabes erhalten bzw. ist der Sonderfall eines
Strangs aus einem Stab.

**Dasselbe Werkzeug für Vorverformungen nach Th. II. O.:** Wird ein Bauteil aus mehreren Stäben gebildet (z. B.
Stütze mit Zwischenknoten), muss man heute die Stabvorverformung je Stab ausrechnen. Ein „Strang“ mit einer Parabel
(Stich $e_0$, EC 3 5.3.2 bzw. EC 2 5.2) über die ganze Länge lässt sich **exakt** auf die vorhandene
Stabvorverformung (typ 5, `eingabeart = 1`, drei Ordinaten) übertragen, weil jedes Stück einer Parabel wieder eine
Parabel ist; die Endordinaten ergeben die Sehnendrehung je Stab, die Nachbarn passen stetig aneinander. Eine
Sinushalbwelle ginge nur genähert. Vorschlag: Strang mit Lastfall wie eine Elementlast, beim Rechnen in
Stabvorverformungen umgesetzt (gespeichert wird nur der Strang). Test: Druckstab aus drei Stäben mit
Strangvorverformung = ein Stab mit derselben Parabel. Gehört nicht zur Vorspannung, nutzt aber denselben Baustein
(Strang finden, ordnen, Lauflänge, Verteilung auf Stäbe).

**Umgesetzt für die Vorverformung (V3.7.34, 18. Dezember 2026):** `src/pages/strang.ts` (`strang_bilden`,
`strang_vorverformung`, reine Geometrie), Bedienung über „Selektierte Stäbe editieren“ → Option „Stabvorverformung
über alle (Strang)“ → Dialog Elementlast (Typ fest Stabvorverformung). Abweichend vom Vorschlag oben wird der Strang
**nicht gespeichert**: Jeder Stab bekommt beim Anlegen sein Stück als gewöhnliche Stabvorverformung (eingabeart 1);
vorhandene Stabvorverformungen der Stäbe im selben Lastfall werden ersetzt, ändern = neu anlegen. Damit kein neues
Dateiformat und alle vorhandenen Wege (Zeichnung, Teilung, Kombinationen) unverändert. Strangrichtung = Mehrheit der
Stäbe nach Länge; umgekehrt gezeichnete Stäbe bekommen das Vorzeichen gedreht; starre Enden bleiben gerade.
Tests: Probe `scripts/apptest/nachrechnung/strang.ts`, App-Test t58a–c (t58c über die Bedienung). Für das
Spannglied (Reibung über die Länge, ohne Verbund) muss der Strang dagegen gespeichert werden.

## Vorspannung als Elementlast

**Vorschlag:** Die vorhandene Elementlast **Vorspannung** (typ 3) bekommt beim Schichtenstab eine andere Bedeutung:
$\sigma_{p0}$ [N/mm²] für die Spannstahlsätze des Stabes. Im Dialog erscheint bei Schichtenstäben eine Auswahl
„Spannstahlsatz: alle / Name“. Damit

- gehört die Vorspannung zu einem Lastfall (Kategorie P), und die Faktoren der Kombination wirken auf
  $\varepsilon_{p0}$ ($\gamma_P$ = 1,0 / 0,9 / 1,1, pauschale Verluste, siehe unten),
- ist ein Spannstahlsatz ohne Vorspannung im Lastfall einfach schlaffe Bewehrung mit Spannstahlkennlinie,
- bleibt der Ablauf wie gewohnt: Stäbe wählen, Elementlast eingeben.

Ein Stab ohne Spannstahlsatz mit Vorspannung: Fehler beim Rechnen („Vorspannung beim Schichtenstab braucht einen
Spannstahlsatz“). Die Bedeutung „$\sigma_V$ auf dem ganzen Querschnitt“ gibt es beim Schichtenstab nicht, weil
Beton und Stahl verschiedene E-Moduln haben und das Ergebnis vom gewählten $E$ abhinge.

**Alternative:** $\sigma_{p0}$ und Lastfall direkt im Satz. Spart den Dialog, passt aber nicht zum Lastkonzept von
d2beam (Lasten sind Elementlasten je Lastfall) und lässt einen Satz nicht an zwei Stellen verschieden vorspannen.

## Was $\sigma_{p0}$ bedeutet (Hinweis im Dialog)

- **Sofortiger Verbund:** Spannung im Spannbett unmittelbar vor dem Lösen, also **vor** dem elastischen Verlust.
  Die Rechnung liefert $\sigma_{pm0}$.
- **Nachträglicher Verbund:** Spannung nach dem Verankern an der Stelle $x$ ($\sigma_{pm0}(x)$ nach Reibung und
  Keilschlupf). Der elastische Verlust aus dem eigenen Spannglied entfällt (Spannen gegen den Beton), der aus später
  gespannten Spanngliedern nicht (siehe Grenzen).

Hinweis, wenn $\sigma_{p0} > \min(0{,}75 f_{pk};\ 0{,}85 f_{p0,1k})$ (EC 2 5.10.3) bzw. beim Anspannen
$> \min(0{,}8 f_{pk};\ 0{,}9 f_{p0,1k})$ (5.10.2.1). **Eingebaut in V3.9.21** (`spann_grenzen.ts`): Hinweis im Protokoll
und Tabelle „Grenzen für σ_p“ unter den Tabellen der Spannglieder, dazu 7.2(5) je Kombination; empfohlene Werte der
EN 1992-1-1 für alle Länder (Nutzer 22.12.2026), Beiwerte als Konstanten oben in der Datei.

# Verbundarten

## Sofortiger Verbund (Spannbett) – Stufe P1

Genau das Modell oben: Die Lage ist immer im Verbund, ihre Steifigkeit wirkt in allen Lastfällen, die Vordehnung nur
im Lastfall P. Linear gilt die Überlagerung exakt, nichtlinear über die mechanische Dehnung.

**Übertragungslänge** (EC 2 8.10.2.2): Am Stabende baut sich die Spannkraft über $\ell_{pt}$ auf. Vorschlag:
$\varepsilon_{p0}$ steigt von einem freien Ende (Zuordnung endet am Stabende eines Endauflagers, Schalter wie
„verankert“) linear über $\ell_{pt}$ an. $\ell_{pt}$ wird eingegeben, Vorbelegung leer = 0 (sofort voll). Die
Berechnung nach 8.10.2.2 ($\alpha_1 \alpha_2 \varnothing\,\sigma_{pm0}/f_{bpt}$) kann später als Eingabehilfe kommen.
Im Element ist das nur eine in $x$ veränderliche freie Dehnung, die Teilung an der Stelle $\ell_{pt}$ macht
`cad_rechnen` wie an einer Bewehrungsgrenze.

## Nachträglicher Verbund – Stufe P2

Beim Spannen ist das Spannglied nicht im Verbund: Es zieht mit der Kraft $A_p\,\sigma_{p0}(x)$ und hat keine
Steifigkeit. Erst nach dem Verpressen folgt es den Dehnungen des Betons. Je Integrationspunkt heißt das

$$
\text{vor dem Verbund: } \sigma_p = \sigma_{p0}, \quad E_t = 0; \qquad
\text{danach: } \sigma_p = f_p\big(\varepsilon - \varepsilon_{ref} + \varepsilon_{p0}\big),
$$

mit $\varepsilon_{ref}$ = Dehnung des Betons in Höhe des Spannglieds beim Verpressen, je Integrationspunkt gemerkt
(wie das Rissgedächtnis). Das ist wieder eine freie Dehnung, nur mit dem gemerkten $\varepsilon_{ref}$.

**Wann der Verbund entsteht – Vorschlag:** über den vorhandenen Ausgangszustand der Kombinationen.

- Eine Kombination, die den Lastfall P enthält und nicht von einer anderen startet, ist die **Spannkombination**
  (typisch $1{,}0\,G + 1{,}0\,P$, denn beim Spannen hebt sich der Träger ab und das Eigengewicht wird aktiviert).
  Darin sind nachträglich verbundene Spannglieder ohne Verbund.
- Am Ende der Spannkombination wird $\varepsilon_{ref}$ gemerkt. Jede Kombination „ab Ende von K…“ rechnet mit
  Verbund.
- Später mit Bauphasen beim Schichtenstab: „Verbund ab Bauphase …“ als Eigenschaft der Zuordnung.

**Linear (ohne Kette):** Die Überlagerung kennt keine Reihenfolge. Vorschlag: Im Lastfall P wird ohne die
Steifigkeit der nachträglich verbundenen Lagen gerechnet (eigene Matrix für diesen Lastfall, prüfen, wie aufwendig
das im linearen Pfad ist), in allen anderen Lastfällen mit. Dann ist $\sigma_p$ aus P genau $\sigma_{p0}$, aber
das Eigengewicht dehnt das Spannglied rechnerisch mit, obwohl es beim Spannen noch keinen Verbund gab. Der Fehler ist
$n\,\sigma_c(G)$ in Höhe des Spannglieds (wenige N/mm² bei rund 1000 N/mm²). Hinweis in der Ausgabe: „linear:
Näherung, genauer mit Spannkombination und Ausgangszustand“. Falls die eigene Matrix zu aufwendig ist: auch im
Lastfall P mit Verbund rechnen und den elastischen Verlust des eigenen Spannglieds im Hinweis nennen.

**Reibung** (EC 2 5.10.5.2): $\sigma_{p0}(x) = \sigma_{p,max}\,e^{-\mu(\theta(x) + k\,x)}$. Vorschlag für P2:
Eingabe am Satz $\mu$, $k$ (Vorbelegung nach Spannverfahren leer = ohne Reibung) und am Zuordnungsende, an dem
gespannt wird („Spannanker a/e/beide“). $\theta(x)$ aus der Parabel. Über mehrere Zuordnungen (Spannglied über
mehrere Felder) muss die Kette bekannt sein: dafür bekommt eine Zuordnung die Angabe „Fortsetzung von …“. Das ist
der aufwendigste Teil der Eingabe. Für den Anfang reicht: $\sigma_{p0}$ am Anfang und Ende der Zuordnung eingeben,
dazwischen exponentiell bzw. linear. Keilschlupf später.

Die Änderung von $N_V$ entlang $x$ (Reibungskräfte auf den Beton) steckt automatisch im Lastvektor.

## Ohne Verbund (extern oder unverpresst) – Stufe P3, später

Die Spannkraft hängt nicht an der örtlichen Dehnung, sondern an der Längenänderung des ganzen Spannglieds zwischen
den Ankern:

$$
P = A_p\,f_p\Big(\varepsilon_{p0} + \frac{1}{L_p}\int \big(\varepsilon_0 + z_p\,\kappa\big)\,dx\Big) .
$$

Das koppelt alle Teilelemente, über die das Spannglied läuft: $\mathbf K \mathrel{+}= \frac{E_p A_p}{L_p}\,\mathbf
g\,\mathbf g^T$ mit $\mathbf g = \sum \int \mathbf B^T [1, z_p]\,dx$ (Rang-1-Anteil über viele Elemente). Machbar,
passt aber nicht in die Elementschleife. Th. II. O.: Ein externes Spannglied ist eine äußere Druckkraft auf den
Beton und kann Knicken auslösen; zwischen den Umlenkstellen ändert sich die Exzentrizität mit der Verformung.

Heute schon möglich und für die Lehre ausreichend: Spannglied als Fachwerkstab mit Vorspannung $\sigma_V$ (Zustand 2
wie Handbuch 7.7) und starren Enden zum Anker. Vorschlag: P3 erst, wenn danach gefragt wird.

**Berichtigung (22. Dezember 2026):** Dass ein Spannglied ohne Verbund Knicken auslösen kann, gilt nur für externe
Spannglieder zwischen den Umlenkstellen. Im Hüllrohr folgt das Spannglied der Biegelinie, seine Umlenkkräfte heben die
Wirkung der Druckkraft auf, wie bei Verbund.

**Umsetzung P3a (V3.9.17, 22. Dezember 2026), linear, Th. I. O.** Entschieden: Verbundart am Spannglied
(`TSpannglied.verbund`, fehlt = sofort), keine externen Spannglieder, Reibung vernachlässigt (später mit P2). Statt der
Rang-1-Kopplung in der Matrix das Kraftgrößenverfahren mit ΔP als Unbekannter:

- `spannglieder_ohne_verbund_rechnen` in `rechnen.ts`, aufgerufen am Anfang von `statik_th1`: je Lastfall die
  Verlängerungen der Spanngliedachsen aus den Lasten und aus Δσ_p = 1 N/mm² je Spannglied (jeweils ganze Lösung), daraus
  ΔP. ΔP kommt als zusätzliche Elementlast Art 9 mit `ist_zuwachs` ans Ende von `eload`; alles Weitere läuft wie bei
  jeder Last. Aufstellen des Gleichungssystems dafür als `gleichungssystem_lastfall` aus `statik_th1` herausgezogen.
- Vorspannung über Spannglieder gibt kein ΔP (auch nicht in anderen Spanngliedern): σ_p0 gilt nach dem Verankern aller.
- Verlängerung je Element: `verlaengerung_spannglied` im Timoshenko-Stab (aus u und φ, `ideell.ts`) und im Schichtenstab
  (Lastvektor der Einheitskraft mal Freiheitsgrade), abzüglich der Wärmedehnung des Spannglieds.
- Kein Anteil am Querschnitt: `ohne_verbund` an `TSchichtLage` und `TIdeellSpann`.
- Prüfungen in `cad_rechnen.ts`: lückenlos in Biege- oder Schichtenstäben, σ_p0 im Lastfall auf allen Stäben gleich;
  Th. II. O., nichtlinear, Bauphasen, Kriechen und Dynamik werden abgewiesen.
- Tests t62a–k.

**Umsetzung P3b (V3.9.18, 22. Dezember 2026), Schichtenstab nichtlinear, Th. I. O.** Modul `spann_ohne_verbund.ts`:

- σ_p = f_p(ε_p0 + (Δ_p − Δ_ref)/L_p) mit Δ_p = hᵀ u, vor jeder Berechnung der inneren Kräfte (`ohne_verbund_spannungen`
  in `innere_kraefte`); Tangente E_t A_p/L_p · h hᵀ in der Gesamtmatrix (`ohne_verbund_tangente`), auch bei Wegsteuerung.
- Abschnitte ungespannt / spannen / verankert je Glied der Kette (`ohne_verbund_glied`), Δ_ref am Ende der
  Spannkombination (der ersten mit der Vorspannung). Keine Vorspannung in der Kette: Zugglied von Anfang an, Δ_ref = 0.
- Zuwachs Δσ_p/E_p als zusätzliche Vordehnung je Kombination und Lage (`vd_zuwachs_komb` im Schichtenstab); damit laufen
  Spannungen, Tabelle, PDF, Grafik und Laststufen ohne weitere Änderung.
- Entschieden (Nutzer): alles in einer Kombination wird gerechnet, mit Hinweis; Biegestab nichtlinear wird abgewiesen.
- Hinweis bei Schichtenstäben ohne Betonstahl (Risse verteilen sich nicht).
- Tests t63a–j (unabhängige Nachrechnung in `pruefen.py`), t62h geändert.

**Umsetzung P3c (V3.9.19, 22. Dezember 2026), Schichtenstab nach Th. II. O.** Damit ist P3 fertig:

- Entschieden (Nutzer): bei linearem Material geben alle Lasten außer der Vorspannung ein Δσ_p (wie P3a), nichtlinear gilt
  die Kette aus P3b; Biegestab mit Spannglied nach Th. II. O. bleibt abgewiesen.
- Linear (Art A, eigener Rechenweg in `rechnen.ts`, jede Kombination für sich): Δ_p = hᵀ u, Matrixanteil c h hᵀ, fester Anteil
  auf der rechten Seite (`ohne_verbund_lastvektor`), Δ_ref aus der Vorspannung allein nach Th. I. O.
  (`ohne_verbund_linear_beginn`), ΔP h in den Stabkräften (`spann_zuwachs_kraft` im Schichtenstab).
- Nichtlinear (Art B): Δ_p + ∫ (w0' w' + ½ w'²) dx und h(u) aus `verlaengerung_geometrisch`, integriert wie das Element.
- `eigenwertberechnung` mit der Steifigkeit der Spannglieder; vor der Schiefstellung wird der Abschnitt des letzten Glieds
  gesetzt.
- Tests t64a–j, `nachrechnung/t64_nachrechnung.py`; t62g geändert.

# Spannstahl nichtlinear

- Kennlinie nach EC 2 3.3.6 (Bild 3.10): linear bis $f_{p0,1k}$, dann ansteigend bis $f_{pk}$ bei $\varepsilon_{uk}$
  (3,5 %), wie die bilineare Betonstahlkennlinie mit $f_y = f_{p0,1k}$, $k = f_{pk}/f_{p0,1k}$. `stahl_bilinear`
  lässt sich mit einer neuen Sortenart wiederverwenden.
- Normkatalog: Spannstahlsorten je Norm (EN 10138: Y1770S7, Y1860S7, Y1570C, Y1770C; DIN-Bezeichnungen
  St 1570/1770 als Zweitname; ACI: Grade 270 strand). Werte beim Einbau gegen die Normen in `vorlagen/` prüfen.
- Gedächtnis Stahlplastizität: Beim Spannstahl wichtiger als beim Betonstahl, weil die Vordehnung schon bei
  $0{,}7 f_{pk}$ liegt. Fließt die Lage im Bruchzustand und wird entlastet, muss sie elastisch zurück. Vorschlag: mit
  dem offenen Punkt „Gedächtnis für Stahlplastizität“ zusammen erledigen; bis dahin Hinweis, wie heute.
- Zuggurt (V1): Litzen haben schlechteren Verbund, EC 2 6.8.2 bzw. 7.3.2 mit
  $\xi_1 = \sqrt{\xi\,\varnothing_s/\varnothing_p}$. Vorschlag P1: Spannstahllagen rechnen **blank** (ohne
  Zuggurt) und zählen nicht als „Lage mit Ø“ für die Entscheidung Zuggurt/abfallender Ast (V3.7.31). P2 oder später:
  Zuggurt mit $\tau_{b} = \xi\,\tau_{b0}$ und gemeinsamer Wirkungszone mit dem Betonstahl.
- Laststeigerung: Die Vorspannung soll in der Regel nicht mit λ wachsen. Das geht schon heute: Kombination 1 mit
  $G + P$, Laststeigerung von $Q$ „ab Ende von K1“. Steht P in der gesteigerten Kombination, wird $\varepsilon_{p0}$
  mit λ gesteigert, das ist erlaubt (Hinweis im Protokoll).
- Rissmoment: Mit Vorspannung reißt der Querschnitt später ($M_{cr} \approx (f_{ctm} + P/A_i)\,W_i + P\,e$),
  die Risskante und das Rissgedächtnis brauchen nichts Neues.

# Zeitabhängige Verluste

**Beim Timoshenko-Stab mit Spannglied im Verbund und mit Betonstahl umgesetzt (V4.22.0), siehe „Umsetzung P4“ am Ende.** Beim
Schichtenstab gibt es Kriechen und Schwinden noch nicht. Vorschlag:

- **P1/P2:** pauschal über den Faktor der Kombination, z. B. $0{,}85 \cdot P$ für $t = \infty$. Ein Faktor auf
  $\varepsilon_{p0}$ entspricht einer kleineren Vordehnung; für Relaxation ist das genau, für Kriechen und Schwinden
  eine Näherung (die zusätzliche Krümmung und Stauchung des Betons fehlt). Hinweis im Handbuch.
- **Später mit Kriechen beim Schichtenstab:** Kriechen und Schwinden je Betonschicht, Relaxation je
  Spannstahllage (EC 2 3.3.2, Klasse 2), dann ergeben sich die Verluste nach 5.10.6 aus der Rechnung. Das gehört
  zum offenen Punkt „Bauphasen, Kriechen und Schwinden beim Schichtenstab neu durchdenken“.

# Spannschloss

Ein Spannschloss verkürzt den Stab um $\delta_s$. Beim Timoshenko-Stab ist $N_0 = EA\,\delta_s/L$. Im Schichtenstab
ist das eine **gleichmäßige freie Dehnung aller Fasern**, Beton und Stahl:

$$
\varepsilon_{frei} = -\frac{\delta_s}{L} \quad (L \text{ = elastische Länge des Eingabestabes}),
$$

also wie eine gleichmäßige Temperatur mit gleichem $\alpha_T$ in Beton und Stahl. Vorschlag: auf **alle**
Teilelemente legen (nicht nur auf das mittlere wie beim Timoshenko-Stab), dann stimmt auch die Spannungsverteilung
entlang des Stabes. Linear ist das Ergebnis gleich dem Timoshenko-Zwilling mit ideellen Werten. Aufwand gering,
darum in P1.

# Ausgabe

- **Spannungsschnitt:** Spannstahllagen in eigener Farbe (nicht blau wie der Betonstahl), mit $\sigma_p$ und
  $\Delta\sigma_p = \sigma_p - \sigma_{p0}$, Spanngliedachse als gestrichelte Linie in der Systemzeichnung (Parabel).
- **Tabelle „Spannglieder“** je Teilelement an Anfang, Mitte, Ende: $\bar z_p$, $e = z_p$, $P = A_p\,\sigma_p$,
  $\sigma_p$, $\Delta\sigma_p$, im Textausdruck und im PDF.
- **Schnittgrößen.** Die Schnittgrößen des Schichtenstabes sind die des **Gesamtquerschnitts** (Beton und Stahl).
  Aus einer Vorspannung mit Verbund sind sie im statisch bestimmten System null, im Durchlaufträger bleibt genau der
  **statisch unbestimmte Anteil** $M_{p,ind}$. Gewohnt sind dagegen die Schnittgrößen am Betonquerschnitt mit der
  Vorspannung als Last, $M_c = M - P\,z_p$, $N_c = N - P$. Vorschlag: Standard bleibt der Gesamtquerschnitt
  (passt zu Lagerkräften und Stabendkräften), dazu ein Schalter im Bedienfeld „Schnittgrößen des Betonquerschnitts
  (Spannglied als Last)“ und im Lastfall P die Aufteilung $M_{p,dir} = -P\,e$ und $M_{p,ind}$. Für die Lehre ist
  gerade dieser Unterschied wertvoll (EC 2: im GZT ist das Spannglied Widerstand, nur $M_{p,ind}$ ist Einwirkung).
- **Ersatzlasten** als Probe, nur Anzeige: Umlenkkraft $u = 8\,P\,f/\ell^2$ je Parabel, Einzelumlenkkräfte an
  Knicken, Ankerkräfte. Optional, P2.

# Im Element

- `TSchichtLage` bekommt `art: 'spann'`, `verbund`, eine Höhe als Funktion von $x$ (`z_bei(x)` statt festem
  `lage.z`, Parabel über den Zuordnungsbereich, umgerechnet auf das Teilelement) und $\varepsilon_{p0}$ je Lastfall.
- Die **freie Dehnung je Faser** wird verallgemeinert: heute $\alpha_T T(z)$, neu je Lage zusätzlich
  $-\varepsilon_{p0}\cdot$Faktor (P1), $-\delta_s/L$ (Spannschloss) und $\varepsilon_{ref} - \varepsilon_{p0}$
  (P2). Dafür wäre ein gemeinsamer Name sinnvoll, z. B. `freie_dehnung(q, lage)`, und die Elementlast-Arten 9 und 10
  laufen beim Schichtenstab über die Temperatur-Schnittstelle (`berechneElementlasten`, heute Zeile 782 in
  `schichtenstab.ts`: Weitergabe an den Timoshenko-Stab).
- **Integration:** $z_p(x)$ quadratisch macht $ES$ und $EI$ in $x$ veränderlich (Anteil von $A_p$, klein). Linear ist
  das Element dann nicht mehr exakt; der Hinweis zur Mindestzahl der Stützstellen bekommt wie bei der Voute
  Zuschläge (Grad +2 in $ES$, +4 in $EI$). Der Lastvektor $\int \mathbf B^T [N_V, N_V z_p]\,dx$ ist ein Polynom und
  wird mit genug Stützstellen exakt.
- **Bezugsachse leer:** Ein über die ganze Stablänge durchlaufendes Spannglied zählt mit $E_p$ zur ideellen
  Schwerachse wie durchgehender Betonstahl (bei veränderlicher Höhe mit der Höhe am Stabanfang/-ende, die Achse
  bleibt eine Gerade). Nachträglicher Verbund: vorschlagsweise ebenfalls mitzählen, die Achse soll nicht vom
  Lastfall abhängen.
- **Nettoquerschnitt:** $A_p$ wird wie $A_s$ vom Beton abgezogen. Das Hüllrohr ist größer; vor dem Verpressen fehlt
  mehr Beton. Vernachlässigt, Hinweis im Handbuch.
- **Th. II. O.:** Art A nimmt die Normalkraft des Gesamtquerschnitts aus den Stabendkräften. Die innere Vorspannung
  gibt dort nichts, wie es sein soll. Art B: ebenso über $N(x)$ des Gesamtquerschnitts.
- **Dynamik:** Masse des Spannstahls vernachlässigt (wie beim Betonstahl), Vorspannung mit Verbund ändert die
  Eigenfrequenzen nicht.
- **Dateiformat:** im Branch frei (Art am Satz, $\bar z_a/\bar z_m/\bar z_e$ an der Lage, Satzname an der
  Vorspannung). Alte Dateien ohne diese Felder: Betonstahl, feste Höhe.

# Stufenplan

1. **P1 – sofortiger Verbund und Spannschloss (linear und nichtlinear):** Satzart Spannstahl mit Sorten,
   parabelförmige Lage, Vorspannung als Elementlast mit Satzauswahl, freie Dehnung, Übertragungslänge (Eingabe),
   Spannschloss, Spannungsschnitt und Tabelle „Spannglieder“, Hinweise σ-Grenzen. Abweisung in `cad_rechnen.ts`
   entfällt für diese Fälle.
2. **P2 – nachträglicher Verbund (zurückgestellt, 22. Dezember 2026):** Spannkombination, $\varepsilon_{ref}$ je Integrationspunkt, linear mit eigener
   Matrix im Lastfall P (oder Hinweis), Reibung, Schnittgrößen des Betonquerschnitts, $M_{p,dir}/M_{p,ind}$,
   Ersatzlasten.
3. **P3 – ohne Verbund:** P3a linear Th. I. O. erledigt (V3.9.17), P3b nichtlinear erledigt (V3.9.18), P3c Th. II. O. im Hüllrohr
   erledigt (V3.9.19), mit Bauphasen und Kriechen beim Schichtenstab erledigt (V4.30.0).
4. **P4 – zeitabhängig:** beim Timoshenko-Stab erledigt (V4.22.0), beim Schichtenstab erledigt (V4.28.0, ohne Verbund V4.30.0).

## Umsetzung P1 (V3.7.35, 18. Dezember 2026)

Entschieden (Fragen 1, 2, 3, 6): $\sigma_{p0}$ als Elementlast Vorspannung je Lastfall mit Auswahl des Spannglieds
(„alle im Stab“ oder ein Name); Spannstahl als Art des Bewehrungssatzes; Spanngliedverlauf als gespeicherter Strang
(Parabelzug); die alte zentrische Vorspannung $\sigma_V$ auf einem Schichtenstab ohne Spannglied wird abgewiesen.

- `normen.ts`: Spannstahlsorten je Norm (DE: St 1470/1670 … St 1660/1860, Litze und Draht nach Zulassung; EN:
  Y1770S7, Y1860S7, Y1570C, Y1770C; US: Grade 250/270 strand), $f_{p0,1k}$ als `fyk`, $k = f_{pk}/f_{p0,1k}$,
  $\varepsilon_{uk} = 35$ ‰, $E_p$ 195 000 (Litze) bzw. 205 000 (Draht). **Werte vor der Bemessung gegen die
  Normen prüfen.**
- `schichtquerschnitt.ts`: `TBewehrungssatz.art = 'spann'`; $A_p$ = Summe der Lagen, $\bar z$ und Bezug der Lagen
  zählen nicht. Ein Spannstahlsatz lässt sich nicht als Bewehrung zuordnen.
- `spannglied.ts`: `TSpannglied {name, satz, xa, za, xe, ze, bezug, punkte [{s, z, waagerecht, w}], lpt_a, lpt_e}`,
  Liste `spannglieder` in der Datei (`spannglieder`). Kurvenstücke $\bar z(s)$ als Polynome 2. Grades
  (`spannglied_kurve`), Grenzen (Punkte, Wendepunkte, Enden der Übertragungslängen) werden in `cad_rechnen.ts`
  Teilungspunkte, damit $\bar z(x)$ und der Anteil der Vorspannung je Teilelement glatt sind.
- `cad_rechnen.ts`: jedes Spannglied, das durch den elastischen Teil eines Schichtenstabs läuft, wird in jedem
  Teilelement innerhalb des Spannglieds eine Lage `TSchichtLage` mit `spann`, `z_bei(x, Z)` und `vd_anteil(x)`.
  Spannglieder zählen nicht zur ideellen Bezugsachse. Stäbe gegen die Richtung des Spannglieds werden abgewiesen.
  Spannschloss beim Schichtenstab: Anteil $\delta_s\,\ell_k/L$ auf jedem Teilelement.
- `schicht_rechnen.ts`: Zwang `TZwang {vd: ε_p0 je Lage, ef: δ_s/L}` neben der Temperatur in `querschnitt_antwort`,
  `querschnitt_loesen`, `schichtspannungen`, `hauptspannungen`, `temperatur_schnittgroessen`. Mechanische Dehnung
  Beton $\varepsilon + \delta_s/L$, Lage $\varepsilon + \delta_s/L + \varepsilon_{p0}\cdot$Anteil.
- `schicht_material.ts`: Spannstahllagen blank bilinear, ohne Zuggurt und ohne Einfluss auf die Erkennung „mit Ø“.
- `schichtenstab.ts`: `zwang(lf)` mit den Faktoren wie bei der Temperatur; Lastvektor von Art 9/10 wie Art 5 über
  `temperatur_schnittgroessen` mit dem Zwang dieser einen Last; nichtlinear wird er in `kraft_aus_verformung`
  wieder addiert.
- Bedienung: „Selektierte Stäbe editieren“ → „Spannglied anlegen (Strang, Schichtenstab)“ → Dialog Spannglied
  (Name, Spannstahlsatz, $\bar z$ von oben/unten, Punkte, Übertragungslängen, Skizze); Liste „Spannglieder“ im Tab
  Querschnitte (ändern, löschen); Auswahl des Spannglieds im Dialog Elementlast (Vorspannung); Spannglieder im
  System schematisch (violett) bei „Bewehrung zeigen“; Zeile „Spannglied SG … (Satz, A_p)“ in den Schichtspannungen.

**Biegestab mit Bewehrung und Spannglied (V3.7.36).** Bewehrungssätze und Spannglieder auch beim Biegestab d2beam
mit linear-elastischem Querschnitt: ideelle Querschnittswerte (`ideell.ts`), Systemlinie in der ideellen Schwerachse
aus Beton und Betonstahl (Verschiebung gegen den Betonschwerpunkt nicht als Exzentrizität), Spannglied in $A_i$ und
$I_i$ (Mittel von $e^2$ je Teilelement), nicht in der Achse; Eigengewicht und Masse aus der Bruttofläche. Vorspannung
über das Spannglied als Vordehnung: Einspannkräfte des Timoshenko-Stabes mit $N_V$, $M_V$ (Polynome) geschlossen,
Verformung im Stab dazu (`einspannung_vordehnung`); Schnittgrößen des Gesamtquerschnitts wie beim Schichtenstab.
Spannungen (Beton oben/unten, Stahl, Spannglied) in der Tabelle der Schichtspannungen. Nur Th. I. O. (auch mit
„Materialeigenschaften nichtlinear“ für Federn); Th. II. O., Bauphasen und Kriechen mit Spannglied-Vorspannung
werden abgewiesen, Kriechen auch bei Bewehrung allein. Ohne Spannglied im Stab bleibt $\sigma_V$ beim Biegestab
zentrisch. Tests t60a–h (u. a. Zwangmoment mit und ohne Schubverformung, Übertragungslänge, Bedienung).

**Tabelle Spannglieder (V3.7.37).** Je Spannglied und Lastfall bzw. Kombination nach den Schichtspannungen, in der
Ausgabe und im PDF, für Schichtenstab und Biegestab d2beam: Zeilen an Anfang, Mitte und Ende jedes Teilelements nach
der Lauflänge $s$, Spalten Element, $x$, $s$, $\bar z$, $\sigma_{p0}\cdot a$, $\Delta\sigma_p$ (Verbund),
$\sigma_p$, $P = \sigma_p A_p$ (`spann_tabellen` in `ausgabe_schicht.ts`). Tests in t59a/b/e und t60b/e.

**Grafik Spannglieder (V3.7.38).** Im Tab Ergebnisse, Bedienfeld „Spannglieder σ_p“ (nur wenn ein Spannglied
existiert): $\sigma_p$ als Fläche auf der Unterseite der Stäbe, je Spannglied eine Farbe, $\sigma_{p0}\cdot a$
gestrichelt, größtes $\sigma_p$ mit $P$ beschriftet, Werte mit der Maus; 11 Stellen je Teilelement, nur für einen
Lastfall bzw. eine Kombination (`draw_spannglieder` in `grafik.ts`).

Noch offen aus P1: Hinweise auf σ-Grenzen, Zuggurt mit $\varnothing_p$.

# Tests (Vorschlag)

Umgesetzt in P1 (`scripts/apptest`, Sollwerte unabhängig in `pruefen.py`): t59a gerade, t59b Parabel, t59c
Zweifeldträger mit Strang über zwei Stäbe (Zwangmoment über das Kraftgrößenverfahren), t59d Spannschloss, t59e
Faktor 0,9 in der Kombination, t59f/g nichtlinear gerissen (Weg und gemischt), t59h Spannglied über die Bedienung,
t59i Meldungen. Die Vorschläge unten sind die ursprüngliche Liste.

- **t59a** Einfeldträger, gerades exzentrisches Spannglied, sofortiger Verbund, linear: $\sigma_p$ nach dem Lösen
  gegen $\sigma_{p0}/(1 + n\rho_p(1 + e^2/i_i^2))$ mit den ideellen Werten (ohne Spannstahl), Randspannungen
  $-P/A_i \pm P e/W_i$.
- **t59b** Einfeldträger, Parabel mit Stich $f$, ohne Eigengewicht: Hebung in Feldmitte $5\,P f L^2/(48\,EI)$
  (bei konstantem $P$, d. h. mit nachträglichem Verbund oder $n\rho_p \to 0$), $M = 0$ am Gesamtquerschnitt,
  $M_c = -P e(x)$.
- **t59c** Zweifeldträger mit Feld- und Stützparabeln: Stützmoment $M_{p,ind}$ gegen das Kraftgrößenverfahren mit
  den Ersatzlasten.
- **t59d** wie t58a mit nachträglichem Verbund (Spannkombination $G + P$, dann $Q$ ab Ende K1): $\sigma_p$ nach dem
  Spannen genau $\sigma_{p0}$, Zuwachs aus $Q$ gleich $n\,\sigma_c(Q)$; Vergleich mit sofortigem Verbund.
- **t59e** nichtlinear: vorgespannter Balken bis zur Traglast, Rissmoment und $\lambda_u$ gegen den Querschnitt,
  unabhängig in `pruefen.py` gelöst (wie t37a/t40c), Spannstahl über $f_{p0,1k}$.
- **t59f** Spannschloss am beidseitig festgehaltenen Stab gegen den Timoshenko-Zwilling mit ideellen Werten.
- **t59g** Faktor 0,9/1,1 auf P in Kombinationen, linear und nichtlinear (Spannstahl noch elastisch: proportional).
- **t59h** Übertragungslänge: Normalkraft im Beton steigt über $\ell_{pt}$ linear an.

# Offene Fragen an dich

1. **Wo steht $\sigma_{p0}$:** als Elementlast Vorspannung je Lastfall mit Satzauswahl (Vorschlag) oder im Satz?
2. **Spannstahl als Art des Bewehrungssatzes** (Vorschlag) oder eigene Liste „Spannglieder“?
3. **Strang über mehrere Stäbe** (Idee vom 18.12.): Parabelzug mit Hoch-/Tiefpunkten und Wendepunkten (Vorschlag)
   oder Hermite-Spline? Strang als Gerade global gespeichert (Vorschlag) oder als Liste der Stäbe? Schon in P1 oder
   erst mit der Reibung in P2 (dann in P1 nur Parabel je Zuordnung)?
4. **Nachträglicher Verbund linear:** eigene Matrix im Lastfall P oder nur Hinweis auf den kleinen Fehler?
5. **Schnittgrößen:** Standard Gesamtquerschnitt mit Schalter „Betonquerschnitt“ (Vorschlag) oder umgekehrt?
6. **Alte Vorspannung $\sigma_V$ beim Schichtenstab:** abweisen, wenn kein Spannstahlsatz da ist (Vorschlag), oder
   als Vordehnung $\sigma_V/E$ aller Fasern deuten wie beim Timoshenko-Stab?
7. **P3 (ohne Verbund)** vorerst nur über Fachwerkstab mit starren Enden?

## Umsetzung P4 beim Timoshenko-Stab und Th. II. O. (V4.22.0, 1. Januar 2027)

- **Th. II. O.:** Abweisung in `cad_rechnen.ts` entfernt. Im Feldmoment fehlte der Anteil $-N\cdot w$ aus der Verformung der
  Vorspannung bei festen Enden (`sg_wert`, Art 9). Ohne Verbund bleibt der Timoshenko-Stab abgewiesen.
- **Kriechen und Schwinden:** Der Beton hat die freie Dehnung `kr_frei` [e0, γ, k0], daraus folgt mit
  `ideell_zeit_vordehnung` die Vordehnung `kr_eps` des ganzen Querschnitts. Die Spannungsgeschichte steht als elastische
  Betondehnung. Der Zuwachs im laufenden Schritt geht nicht über den effektiven Modul, sondern als Fixpunkt (`kr_ideell_korrektur`), weil der
  Stahl seine Steifigkeit behält. Gilt auch für Betonstahl ohne Spannglied.
- **Relaxation:** `spannstahl_relaxation.ts`, EN 1992-1-1, 3.3.2 mit äquivalenter Zeit (Anhang D). Klasse und $\rho_{1000}$ am
  Spannstahlsatz (`relaxation`, Dateiversion 25, fehlt = keine; neue Sätze Klasse 2, 2,5 %). Gegen DIN EN 1992-1-1:2011-01 geprüft (1.1.2027,
  `vorlagen/DIN EN`): Gl. (3.28) bis (3.30), $\rho_{1000}$, Endwert, Anhang D, Gl. (5.46), dazu 3.1.4 und Anhang B. Anhang D schreibt 9,09 statt
  9,1 im Exponenten der Klasse 2 (Rundung). Der deutsche NA verweist für die Relaxation auf die Zulassung und hat bei 7.2(5) eigene Grenzen,
  beides steht im Handbuch.
- **Ausgabe:** Zustand je Kombination in `TSGKontext.kr_i`; Tabelle Spannglieder mit Δσ_p,c+s und Δσ_p,r.
- **Timoshenko-Stab ohne Bewehrung und Spannglied:** Nach Th. II. O. mit Kriechen fehlte derselbe Anteil $-N\cdot w_{kr}$ im Moment
  zwischen den Knoten, behoben in V4.22.1 (Tests t124n, t124o).
- Tests t124a–m, t60f.
