---
title: "Entwurf: Kriechen, Schwinden und Bauphasen beim Schichtenstab"
subtitle: "Stand 2. Januar 2027 – alle Fragen entschieden, Stufen K0 (V4.24.2), K1 (V4.25.0), K2 (V4.26.0), K3 (V4.27.0) und K4 für das Spannglied im Verbund (V4.28.0, mit Bauphasen V4.29.0) und ohne Verbund (V4.30.0) umgesetzt"
lang: de
---

# Ziel

Der Schichtenstab soll können, was Timoshenko- und Fachwerkstab schon können: Bauphasen, Kriechen, Schwinden und Relaxation. Dazu kommt,
was nur er kann: Der Querschnitt reißt, und das Kriechen verteilt sich über die Höhe um.

Gesetzt ist nach deinen früheren Entscheidungen: Aus Fortran (Modelle 7 bis 9, `eps0`) wird nichts übernommen, und der nachträgliche
Verbund mit Reibung (P2) bleibt zurückgestellt.

**Entschieden am 1. Januar 2027:** alle acht Fragen wie empfohlen, also jeweils Antwort a).

# Ausgangslage

| | Timoshenko-Stab | Schichtenstab |
|---|---|---|
| Bauphasen | ja | seit K1 (V4.25.0), mit Spannglied im Verbund seit V4.29.0 |
| Kriechen und Schwinden | ja, je Querschnitt | seit K2 (V4.26.0), linear und ohne Spannglied |
| Kriechen über 0,45 $f_{ck}(t_0)$ | ja, ein Faktor je Querschnitt | – |
| Relaxation des Spannstahls | ja, im Verbund | – |
| Riss, Zugversteifung, Druckversagen | nein | ja |

Was schon da ist und bleibt:

- **Kriechzahl, Schwindmaß, $E(t)$, Gl. (3.7)** in `kriechen_ec2.ts` und die Relaxation in `spannstahl_relaxation.ts`.
- **Ablauf in `rechnen.ts`:** Bauablauf, Zeitschritte mit Grenze $\Delta\varphi$, bis $t = \infty$, Zeit in der Schritttabelle. Er ruft je Element
  `kr_anfang`, `kr_merken`, `kr_schritt`, `kr_bestaetigen` usw. auf. Der Schichtenstab bekommt eigene Fassungen dieser Methoden.
- **Spannungsloser Einbau** in die verformte Lage (`einbauen`, `u_akt`).

# Probe am Querschnitt

Mit einem eigenen kleinen Programm (`scripts/apptest/nachrechnung/schicht_kriechen_probe.py`, unabhängig von d2beam) habe ich das
vorgeschlagene Verfahren an einem Querschnitt ausprobiert: Rechteck 30/50 cm, C30/37, 4 Ø 20 unten ($d$ = 45 cm), $N = 0$, $M$ konstant,
$t_0$ = 28 Tage, $RH$ = 50 %, ohne Zugversteifung. $\varphi(\infty, t_0)/1{,}05 = 2{,}28$, Schwinden ab 28 Tagen $-0{,}354$ ‰.

| | $\kappa$ sofort [‰/m] | $\kappa$ bei $t = \infty$ | EN 1992-1-1, 7.4.3, Zustand II |
|---|---|---|---|
| $M$ = 100 kNm, nur Kriechen | 3,02 | 4,24 | 4,21 |
| $M$ = 100 kNm, mit Schwinden | 3,02 | 5,15 | 5,14 |
| $M$ = 30 kNm, nur Kriechen | 0,27 | 0,76 | 1,26 (bleibt hier ungerissen) |
| $M$ = 30 kNm, mit Schwinden | 0,27 | 2,12 | 2,19 |

Daraus folgt:

1. **Gerissen trifft das Verfahren die Handrechnung** nach 7.4.3 auf 1 %. Die Krümmung wächst nur auf das 1,4-Fache und nicht auf das
   3,3-Fache wie im ungerissenen Querschnitt ohne Stahl: Die Druckzone wird größer, der Stahl kriecht nicht.
2. **Schwinden kann den Querschnitt erst reißen lassen.** Bei $M$ = 30 kNm ist er mit 28 Tagen ungerissen und reißt im Alter zwischen 440 und 570
   Tagen. Die Krümmung ist am Ende achtmal so groß wie am Anfang. Das kann der Timoshenko-Stab nicht zeigen, und es ist ein gutes Beispiel für
   die Lehre.
3. **Der Stahl ist beim Erstriss gedrückt** (Stahldehnung $-0{,}09$ ‰), weil der Beton beim Schwinden an ihm zieht. Das heutige Zuggurtmodell
   gilt nur für Stahldehnungen über null und würde hier aussetzen. Es muss angepasst werden, siehe unten.

# Mechanik

## Dehnung einer Faser

Die Querschnitte bleiben eben, die Gesamtdehnung ist weiter $\varepsilon = \varepsilon_0 + z\,\kappa$. Der Beton zerlegt sie in

$$
\varepsilon = \varepsilon_\sigma(\sigma) + \varepsilon_{cc} + \varepsilon_{cs} + \alpha_T\,T ,
\qquad
\varepsilon_{cc}(t) = \sum_i \frac{\Delta\sigma_i}{1{,}05\,E_{cm}}\,g_i\,\varphi(t,\tau_i) .
$$

$\varepsilon_\sigma(\sigma)$ ist die heutige Kennlinie (linear oder EN 1992-1-1, 3.1.5 mit Riss), $g$ der Faktor $\varphi_{nl}/\varphi$ nach
Gl. (3.7) oder 1. Der Stahl bekommt die Gesamtdehnung ohne $\varepsilon_{cc}$ und $\varepsilon_{cs}$. Die Umlagerung vom Beton auf den Stahl
ergibt sich dadurch von selbst.

- **Riss:** Er entsteht, wenn $\varepsilon_\sigma$ die Rissdehnung überschreitet, auch mitten in einem Zeitschritt. Danach ist $\sigma = 0$, das bisherige
  Kriechen dieser Faser bleibt stehen. Der Riss schließt sich, wenn $\varepsilon_\sigma$ wieder negativ wird.
- **Druckversagen:** $\varepsilon_{cu1}$ gilt für $\varepsilon_\sigma$, nicht für die Gesamtdehnung.
- **Zug:** Ungerissener Beton kriecht auf Zug mit derselben Kriechzahl wie auf Druck.

## Der laufende Zeitschritt

Wie beim Timoshenko-Stab kriecht der Zuwachs im Schritt ab der Schrittmitte mit $\varphi_h$. Mit $c = g\,\varphi_h$ und der Spannung $\sigma_n$ am
Schrittanfang gilt je Faser

$$
\varepsilon^* = \varepsilon - \varepsilon_{cc,n} - \varepsilon_{cs} - \alpha_T T + \frac{c\,\sigma_n}{E_{cm}}
= \varepsilon_\sigma(\sigma) + \frac{c\,\sigma}{E_{cm}} ,
\qquad
\frac{1}{E_t^*} = \frac{1}{E_t} + \frac{c}{E_{cm}} .
$$

Das ist eine gestreckte Kennlinie mit bekannter Tangente. Der Newton in `nonlinear()` arbeitet damit wie bisher, eine äußere
Wiederholung wie bei `kr_ideell_korrektur` entfällt. Linear ist es der effektive Modul $E/(1+c)$. $E(t)$ steckt man auf dieselbe Weise hinein.

Findet sich auf dem abfallenden Druckast keine Spannung zu $\varepsilon^*$, versagt die Faser unter Dauerlast.

## Werte über die Höhe

Gespeichert wird je Integrationspunkt an festen Höhen: oben, Mitte und unten jeder Teilschicht (`dz_max`), das sind die heutigen Simpson-Punkte.
Dazwischen verläuft $\varepsilon_{cc}$ linear. Die Teilung an Risskante und Nulllinie bleibt, sie wird nur je Teilschicht bestimmt, weil
$\varepsilon_\sigma$ nicht mehr über die ganze Höhe eine Gerade ist.

Die volle Spannungsgeschichte ist bezahlbar. Geschätzt: 100 Elemente mit 5 Integrationspunkten, 21 Höhen und 60 Zeitschritten sind 630 000 Werte,
rund 5 MB. Kelvin-Ketten sind dafür nicht nötig.

## Zugversteifung mit Schwinden

Im Zuggurtmodell ist die Verbundspannung starr-plastisch. Die Stahlspannung im Riss bleibt deshalb
$\sigma_{sr} = E_s\,\varepsilon_{sm} + \Delta\sigma_{ts}$, unabhängig vom Schwinden. Zwei Dinge ändern sich:

- **Bedingung:** Maßgebend ist nicht $\varepsilon_{sm} > 0$, sondern ob sich der Stahl gegen den freien Beton verlängert,
  $\varepsilon_{sm} - \varepsilon_{cc} - \varepsilon_{cs} > 0$ (Befund 3 der Probe).
- **Rissbreite:** $w = s_r\,(\varepsilon_{sm} - \varepsilon_{cm} - \varepsilon_{cs})$. Schwinden ist negativ und vergrößert die Rissbreite.

## Kriechknicken

Nach Th. II. O. (Art B) wächst die Ausmitte einer gedrückten Stütze mit der Zeit, bis es kein Gleichgewicht mehr gibt. Konvergiert ein Zeitschritt
nicht, wird er halbiert. Geht es auch mit dem kleinsten Schritt nicht weiter, nennt die Meldung das Betonalter, bis zu dem die Stütze hält. Heute
bricht die Rechnung beim ersten nicht konvergierten Zeitschritt ab.

# Was im Programm zu ändern ist

Beim Lesen des Codes sind vier Stellen aufgefallen, die vor allem anderen dran sind:

1. **Das Rissgedächtnis wird nicht mitgesichert.** `material_nichtlinear` hält den bestätigten Stand in lokalen Variablen. `zustand_kopie` kopiert
   aber nur Felder von Objekten. Ausprobiert mit einem nachgebauten Objekt: Die Sicherung übernimmt spätere Änderungen. Kombinationen,
   die am Ende einer Bauphase weiterrechnen, bekämen die Risse anderer Kombinationen. Das Gedächtnis muss deshalb in ein eigenes Zustandsobjekt am Element.
2. **Linear bleibt nicht linear.** Bauphasen schalten intern „Materialeigenschaften nichtlinear“ ein (`bauphasen_erzwungen`). Der Schichtenstab
   würde dann reißen, obwohl linear gewählt ist. Er muss beides unterscheiden.
3. **Risszone als Liste.** Heute reicht ein Riss immer von einem Rand nach innen, weil die Dehnung linear verläuft. Mit Kriechen gilt das nicht
   mehr sicher.
4. **Ausbau mit Rissen.** Der Einbau ist allgemein gelöst. Beim Ausbau, etwa einer Stütze unter einem gerissenen Balken, ist zu prüfen, ob die
   frei werdende Kraft in Stufen aufgebracht werden muss. Beim Reißen hängt das Ergebnis vom Weg ab.

# Stufen

Jede Stufe ist für sich brauchbar und wird einzeln getestet, dokumentiert und gepusht.

| Stufe | Inhalt | Das kannst du danach |
|---|---|---|
| **K0** | Umbau: Gedächtnis ins Zustandsobjekt, feste Höhen, Risszone als Liste | nichts Neues, alle Ergebnisse unverändert |
| **K1** | Bauphasen ohne Zeit, linear und gerissen, Th. I. und II. O. | Hilfsstütze ausbauen, Balken reißt dabei |
| **K2** | Kriechen und Schwinden mit linearem Material | Umlagerung auf den Stahl, Vergleich mit dem Timoshenko-Stab |
| **K3** | Kriechen und Schwinden mit Rissen, Gl. (3.7) je Faser, Zuggurt mit Schwinden, Kriechknicken | Langzeitdurchbiegung im Zustand II, Riss durch Schwinden, schlanke Stütze |
| **K4** | Spannglied im Verbund mit Relaxation, Spannglied mit Bauphasen, danach ohne Verbund | Spannkraftverluste am gerissenen Querschnitt |
| **K5** | Querschnittsergänzung: Ortbeton auf Fertigteil mit eigenem Alter | Umlagerung zwischen altem und jungem Beton |

K3 ist der Kern, K0 bis K2 bereiten ihn vor. K5 nur, wenn du es willst (Frage 7).

**Ausgabe ab K2:** Im Spannungsschnitt $\sigma$ wie heute, dazu die Anteile $\varepsilon_\sigma$, $\varepsilon_{cc}$, $\varepsilon_{cs}$ über die Höhe.
Ereignisse wie „Riss“ stehen mit ihrem Betonalter in der Schritttabelle. Die Kriechwerte am Querschnitt brauchen eine neue Dateiversion (27).

# Tests

| Stufe | Vergleich |
|---|---|
| K0 | volle Regression, alle Ergebnisse des Schichtenstabs unverändert |
| K1 | Bauphasen des Timoshenko-Stabs (t30) mit schubstarrem Stab; gerissen: eine Phase = direkte Rechnung; zwei Kombinationen ab derselben Bauphase in vertauschter Reihenfolge |
| K2 | Timoshenko-Stab mit Betonstahl (t124) mit schubstarrem Stab; Volterra-Lösung für die festgehaltene Stütze (t31) |
| K3 | Probe oben, EN 1992-1-1, 7.4.3; Nichtlinearität ohne Kriechen = heutige Ergebnisse; halbe Schrittweite und halbe Schichtdicke; Stütze nach Th. II. O. gegen eigene Nachrechnung |
| K4 | Timoshenko-Stab mit Spannglied (t124), solange nichts reißt; Gl. (5.46) |
| K5 | Zwei Betone mit verschiedenem Alter, Nachrechnung in Python |

# Fragen an dich (alle mit a) entschieden)

**1. Kriechen je Faser oder je Querschnitt?**

- a) **Je Faser (Empfehlung).** Die Umlagerung in der Druckzone und neue Risse kommen von selbst heraus. Aufwand vor allem in K0.
- b) Je Querschnitt mit ebener Kriechdehnung wie beim Timoshenko-Stab. Einfacher, passt aber nicht mehr, sobald der Querschnitt reißt.

**2. Wie kommen die Kennlinie nach 3.1.5 und das Kriechen zusammen?**

- a) **Kurzzeit-Kennlinie plus Kriechen aus der Spannungsgeschichte (Empfehlung).** Geht mit Bauphasen und wechselnden Lasten.
- b) Kennlinie mit $(1 + \varphi_{ef})$ strecken, EN 1992-1-1, 5.8.6 (4). Ohne Zeitschritte, kennt aber keine Lastgeschichte. Die Norm lässt das zu,
  wenn genauere Modelle fehlen. Ich würde es nur als Vergleichswert in den Tests nutzen.

**3. Kriechen über 0,45 $f_{ck}(t_0)$:** Soll Gl. (3.7) je Faser mit deren eigener Spannung gelten, mit demselben Häkchen wie beim Rechteck?

- a) **Ja, je Faser (Empfehlung).** Der Randbeton entzieht sich dann der Last. Die Ergebnisse weichen damit etwas von V4.24.0 ab, wo der stärker
  gedrückte Rand den Faktor für den ganzen Querschnitt gibt.
- b) Ein Faktor je Querschnitt, damit Timoshenko- und Schichtenstab dasselbe liefern.

**4. Zugversteifung unter Dauerlast:** Der deutsche NA setzt zu 7.3.4 (2) wegen des Verbundkriechens in der Regel $k_t$ = 0,4 statt 0,6. Unser
Zuggurt mit $\lambda = 2/3$ entspricht etwa $k_t = \lambda/2 = 0{,}33$, liegt also schon darunter.

- a) **Nichts zusätzlich abmindern (Empfehlung),** im Handbuch erklären. $\lambda$ bleibt am Querschnitt einstellbar.
- b) Verbundspannung mit der Zeit abmindern.

**5. Junger Beton:** Sollen auch $f_{ctm}(t)$ und $f_{cm}(t)$ vom Alter abhängen? Das ist für frühe Risse aus Zwang wichtig.

- a) **Ja, zusammen mit dem Häkchen für $E(t)$ (Empfehlung),** das dann „E-Modul und Festigkeit vom Alter abhängig“ heißt. Kein weiteres
  Häkchen. Beim Timoshenko-Stab ändert sich nichts.
- b) Nein, immer die Werte mit 28 Tagen.

**6. Wo werden die Kriechwerte eingegeben?**

- a) **Am Schichtenquerschnitt (Empfehlung),** mit derselben aufklappbaren Gruppe wie beim Rechteck. $f_{ck}$ kommt aus der Betonklasse und wird nicht
  ein zweites Mal eingegeben, nur bei „eigene Werte“ und „frei“ gibt es ein Feld.
- b) Je Stab, zum Beispiel für verschiedene Betonalter bei gleichem Querschnitt. Das Alter beim Einbau ließe sich auch bei a) über die Bauphase oder
  einen zweiten Querschnitt abbilden.

**7. Querschnittsergänzung (K5), Ortbeton auf Fertigteil?**

- a) **In K0 nur die Datenstruktur so anlegen, dass jede Höhe ein eigenes Betonalter haben kann, und nach K4 entscheiden (Empfehlung).**
- b) Fest einplanen.
- c) Weglassen. Dann wird K0 etwas einfacher.

**8. Bernoulli-Stäbe mit normalem Querschnitt** sind bei Bauphasen heute ebenfalls abgewiesen. Gleich in K1 mitnehmen?

- a) **Ja, nur die Bauphasen (Empfehlung).** Der Schichtenstab baut auf derselben Klasse auf. Kriechen bleibt dort dem Timoshenko-Stab vorbehalten.
- b) Nein.

# Umsetzung K0 (V4.24.2, 1. Januar 2027)

- **Gedächtnis:** `TRissGedaechtnis` (bestätigt, Versuch, bis zum Schrittende) steht als reine Daten je Integrationspunkt am Element
  (`gedaechtnis` in `schichtenstab.ts`) und wird mit `zustand_kopie` gesichert. Die Kennlinien (`mat_ip`) sind Funktionen, sie werden nicht
  mehr kopiert und holen sich den aktuellen Stand bei jedem Zugriff.
- **Risszonen als Liste** (`zone_dazu`), vom Rand aus bis $\pm\infty$. Die Zugversteifung rechnet unverändert mit dem Bereich von der obersten
  bis zur untersten Risskante. Bei Rissen an beiden Rändern zählt damit auch ungerissener Beton dazwischen mit: in K3 ansehen.
- **Feste Höhen** (`feste_hoehen`) mit einer Nummer des Betonteils für K5, **freie Dehnung** als `frei` in `TZwang`. Dehnung, Teilung an Nulllinie
  und Risskante und die Tangente der Risskanten berücksichtigen sie. In der App setzt sie noch niemand, das kommt mit K2.
- **Regression:** alle Ergebnisse wie vorher. Nur der Iterationsweg von t44b ist anders: Liegt die Risskante in einem gemerkten Riss vom anderen
  Rand, zählt sie jetzt nicht mehr zur Tangente, weil dort keine Spannung mehr wegfällt.
- **Offen für K3:** Der abfallende Ast (Beton ohne Ø) merkt sich Dehnungsebenen. Mit freier Dehnung sind das keine Ebenen mehr.
- **Probe** `nachrechnung/schicht_zustand.ts`: sichern und mehrfach laden, freie Dehnung wie Temperatur, Riss im Inneren, Fuge, Tangente. Die
  Proben brauchen in node `browser_ersatz.mjs`, der Aufruf steht im Kopf der Datei.

# Umsetzung K1 (V4.25.0, 2. Januar 2027)

- **Bauphasen** gehen jetzt beim Bernoulli-Stab und beim Schichtenstab, linear und gerissen, nach Theorie I. und II. Ordnung. Abgewiesen bleiben
  Kriechen und Schwinden (K2) und Bauphasen mit Spannglied (K4).
- **Umlagerung in Laststufen:** Beim Ausbau geht die frei werdende Kraft mit $1-\lambda$ auf das System (`TBauUmlagerung` in `rechnen.ts`),
  nur bei nichtlinearen Schichtenstäben. Eine Phase mit einem Schritt beginnt dann mit $\Delta\lambda = 1/8$.
- **Hinweis im Protokoll**, wenn geflossener Stahl oder auf Druck versagter Beton entlastet wird (`entlastung_pruefen`).
- **Grafik „Zuwachs der Bauphase“:** beim Schichtenstab Differenz der beiden Zustände statt Spannungen aus der Differenz von $N$ und $M$.
- **Nebenbei behoben:** `zustand_laden` überschrieb beim Bernoulli-Stab $K_0$ mit $K$ (dasselbe Feld), Folge: falsche Werte nach Theorie II. Ordnung
  ab der zweiten Phase. „Gelenk schließen“ wurde bei Bernoulli-Stäben abgewiesen.
- **Tests t127:** lineare Zwillinge der t30-, t32- und t55-Modelle gleich dem Timoshenko-Stab (höchstens 0,02 Abweichung durch Rundung), gerissen: eine
  Phase = direkt, Hilfsstütze ausbauen = direkt, zwei Kombinationen vertauscht, Kette, Theorie II. Ordnung.
- **Grenze:** Art B (von Kármán, nichtlineares Material) enthält die Verkürzung der Achse aus der Biegung, deshalb weicht die waagerechte
  Verschiebung nach Theorie II. Ordnung vom Timoshenko-Stab ab. Die Spannungsanzeige rechnet aus $N$ und $M$ ohne Rissgedächtnis: Nach
  Entlastung unter das Rissmoment zeigt sie den Querschnitt ungerissen (wie schon bisher bei Ketten von Kombinationen).

# Umsetzung K2 (V4.26.0, 2. Januar 2027)

- **Je Integrationspunkt und Höhe** gespeichert: freie Dehnung und Spannungszuwächse (`schicht_kriechen.ts`), an den
  festen Höhen aus K0.
- **Zeitschritt** mit dem effektiven Modul des Betons allein, ohne äußere Wiederholung. $E(t)$ läuft über denselben Weg.
- **Eingabe** als aufklappbare Gruppe im Dialog des Schichtenquerschnitts, Dateiversion 27 (`schichtquerschnitte[].beton`). Ältere Dateien bleiben lesbar.
- **Ausgabe:** Tabelle „Dehnungen des Betons“ (auch im PDF), Kriechen und Schwinden im Spannungsschnitt, Hinweis über $0{,}45\,f_{ck}(t_0)$.
- **Abgewiesen** mit Meldung: nichtlineares Material (K3), Spannglied (K4).
- **Tests t129:** Zwillinge von t31, t32c, t124 und t125 gleich dem schubstarren Timoshenko-Stab (höchstens 0,01), Beton mit Stahl, Dehnungsanteile und Zwang gegen
  unabhängige Querschnittsrechnung, Voute.
- **Dabei gefunden:** Der Timoshenko-Stab mit Bewehrung setzt die mittlere Temperatur $(T_o + T_u)/2$ in der ideellen statt in der geometrischen Schwerachse an und
  nimmt für den Stahl $\alpha_T$ des Betons. Bei ungleichmäßiger Temperatur und behinderter Längsdehnung weicht $N$ deshalb etwas ab (im Beispiel t129b9 elastisch
  610,7 statt 632,0 kN). Der Schichtenstab rechnet hier richtig. Mit V4.26.1 behoben (Tests t130).

# Umsetzung K3 (V4.27.0, 2. Januar 2027)

- **Faser:** gestreckte Kennlinie wie oben (`beton_kr` in `schicht_material.ts`). Der Faktor nach Gl. (3.7) und $E(t)$ stecken in $c$ je Höhe. Gerissene Fasern
  behalten ihr Kriechen, ihre Spannungsgeschichte wird gelöscht. Druckversagen hat mit Kriechen ein Gedächtnis.
- **Zwei Gleichgewichte am Rissmoment:** Mit einem gewöhnlichen Newton riss der Beton zu früh oder die Rechnung brach ab. `iteriere_mit_rissen` in
  `rechnen.ts` rechnet mit festgehaltenen Rissen, lässt den Beton dort reißen, wo er danach über $f_{ctm}$ liegt, und wiederholt das, bis höchstens 0,1 % der Höhe
  dazukommen. Das gilt für Zeitschritte und für die Laststufen von Ketten mit Dauer, diese beginnen mit $\Delta\lambda = 1/8$.
- **Kriechknicken:** nicht konvergierte Zeitschritte werden bis 1/256 halbiert, danach Meldung mit dem Betonalter.
- **Zuggurt:** Bedingung und Rissbreite wie oben. $A_{c,wirk}$ zählt jetzt nur gerissene Bereiche (offener Punkt aus K0).
- **Junger Beton:** $f_{cm}(t)$ und $f_{ctm}(t)$ mit demselben Häkchen wie $E(t)$.
- **Dabei gefunden:** Im ersten Schritt eines weiteren Glieds der Kette konnte ein nicht konvergierter, unsinniger Zustand übernommen werden (t127b7). Er wird
  jetzt mit der vorhandenen Verschiebung verglichen und halbiert.
- **Dialog:** Häkchen für das nichtlineare Kriechen, keine neue Dateiversion.
- **Abgewiesen** mit Meldung: Spannglied (K4).
- **Tests t131** gegen `nachrechnung/schicht_kriechen_riss.py` (Streifen, Halbieren, unabhängig von d2beam): Querschnitt, Zuggurt, Stütze, Balken, abfallender Ast,
  meist unter 0,1 %. Größte Abweichung 1,1 % bei einer Stütze kurz vor dem Kriechknicken, mit 0,25 cm statt 1 cm Schichtdicke 0,6 %.

# Umsetzung K4, Spannglied im Verbund (V4.28.0, 2. Januar 2027)

- **Umfang:** Spannglied im Verbund mit Kriechen, Schwinden und Relaxation, linear und gerissen, Th. I. und II. O., Ketten von Kombinationen. Auch nur
  Relaxation (dann ohne Kriechwerte am Querschnitt).
- **Relaxationsverlust** $\Delta\sigma_{pr}$ je Lage und Integrationspunkt (`kr_relax`), äquivalente Zeit wie beim Timoshenko-Stab (`relaxation_schritt`). Gerissen geht
  er als `relax` in `TZwang` von der Vordehnung ab, linear als Schnittgröße in `kr_kraft` ein.
- **Fixpunkt** im Zeitschritt (`kr_ideell_korrektur`). Mit Rissen läuft er vor der Entscheidung, ob der Schritt gilt, er wird also mit halbiert.
- **Ausgabe:** $\Delta\sigma_{p,c+s}$ und $\Delta\sigma_{p,r}$ in der Tabelle „Spannglieder“ und im PDF, Hauptspannungen mit dem Gefälle der Verluste. Keine neue Dateiversion.
- **Abgewiesen** mit Meldung: Bauphasen mit Spannglied (bis V4.28.0), Spannglied ohne Verbund mit Kriechen.
- **Tests t132:** Zwillinge der Timoshenko-Modelle t124 (Spannglied in der Schwerachse: gleich), exzentrisch gegen die Querschnittsrechnung, Gl. (5.46), gerissen gegen die
  erweiterte `nachrechnung/schicht_kriechen_riss.py`.
- **Genauigkeit:** Wächst der Riss langsam (t132c2), ist die Krümmung 1,5 % zu klein, mit 1/8 der Schichtdicke 0,5 %. Ursache sind die festen Höhen: An der Risspitze
  wird das Kriechen über eine halbe Teilschicht interpoliert.
- Das Spannglied ohne Verbund mit Bauphasen und Kriechen kam mit V4.30.0, siehe unten.

# Umsetzung K4, Spannglied im Verbund mit Bauphasen (V4.29.0, 2. Januar 2027)

- **Umfang:** Timoshenko- und Schichtenstab, linear und gerissen, Th. I. und II. O., mit Kriechen, Schwinden und Relaxation. Der Rechenkern konnte es schon,
  die Abweisungen in `cad_rechnen.ts` sind entfallen.
- **Spannen in einer späteren Phase:** Das Spannglied liegt bis dahin als nicht gespannter Stahl im Verbund, Hinweis im Protokoll (`spaet_gespannt_hinweise`).
  Ein Verbund erst nach dem Spannen gehört zu P2.
- **Faktor auf den Bauablauf:** Lastfälle der Kategorie P behalten 1,0. Ohne Kategorie P wird die Vorspannung vergrößert, mit Hinweis.
- **Zuwachs der Bauphase** auch in der Grafik „Spannglieder σ_p“ (`spann_tabellen_zuwachs`).
- **Tests t133:** eine Phase = direkt, Hilfslager entfernt = direkt (linear, gerissen, Th. II. O.), feldweise, Phasen = Kette (gerissen), Zwang aus dem Kriechen nach dem
  Verbinden zweier Einfeldträger gegen das Kraftgrößenverfahren (213,19 gegen 213,20 kN), Zeitverlauf aus einer Bauphase.

# Umsetzung K4, Spannglied ohne Verbund mit Bauphasen und Kriechen (V4.30.0, 2. Januar 2027)

- **Umfang:** nur Schichtenstäbe, linear und gerissen, Th. I. und II. O. Beim Timoshenko-Stab Meldung, wie schon bei nichtlinearem Material und Th. II. O.
- **Kette** ungespannt, spannen, verankert jetzt auch bei linearem Material, sobald schrittweise gerechnet wird (`spann_ohne_verbund.ts`). Lasten der
  Spannkombination geben kein $\Delta\sigma_p$, anders als in der linearen Rechnung ohne Phasen und Zeit. Vergeht in der Spannkombination Zeit, wird vor dem
  ersten Zeitschritt verankert.
- **Nicht gespannt** heißt im Bauablauf und mit Zeitschritten: keine Kraft, keine Steifigkeit, Zeile im Protokoll.
- **Relaxation** je Spannglied, als $\Delta\sigma_{pr}/E_p$ von der Dehnung abgezogen, Fixpunkt zusammen mit `kr_ideell_korrektur`.
- **Eingabefehler:** Stab beim Spannen noch nicht eingebaut, Stab mit Spannglied ausgebaut (`ohne_verbund_bauphasen_pruefen` in `rechnen.ts`).
- **Ausgabe:** Verluste getrennt in Tabelle, PDF und Protokoll.
- **Tests t134:** Querschnittsrechnung (o1–o7), Zwilling mit Fachwerkstab, Kraftgrößenverfahren, t64b.
- **Grenze:** Die Klaffung in einem Gelenk zählt nicht zur Verlängerung des Spannglieds.

# Was nicht dazugehört

- Nachträglicher Verbund mit Reibung und Keilschlupf (P2), auch nicht „Verbund ab Bauphase …“.
- Gedächtnis für Druckversagen und fließenden Stahl. Entlastet der Stahl nach dem Fließen in einer Bauphase, ist das Ergebnis falsch. Dafür kommt
  in K1 ein Hinweis ins Protokoll.
- Schubverformung, Temperatureinfluss auf das Kriechen, Dynamik mit Kriechen.
