#!/usr/bin/env python3
"""Vergleicht die Ergebnisse des App-Tests mit den Sollwerten.

Aufruf: python3 scripts/apptest/pruefen.py <name>     (Ordner ergebnisse/<name>/ von lauf.sh)

Die Sollwerte sind Handrechnungen bzw. exakte Lösungen der Differentialgleichung
(siehe Theorie-Handbuch, doku/theorie/sympy/).
"""
import glob
import json
import copy
import math
import os
import re
import sys

HIER = os.path.dirname(os.path.abspath(__file__))


def zahl(s):
    """Deutsche Zahl '1.234,56' -> 1234.56"""
    return float(s.strip().replace('.', '').replace(',', '.'))


def lies(name, ordner):
    f = os.path.join(HIER, 'ergebnisse', ordner, name + '.txt')
    if not os.path.exists(f):
        return None
    return interne_nummern(open(f, encoding='utf-8').read().split('\n'))


def interne_nummern(zeilen):
    """Bauablauf (Stufe 6c): die Ausgabe heißt 'Bauphase k' bzw. 'Kombination j'. Für die Prüfungen auf die Nummern
    der Rechenliste umschreiben (Bauphasen zuerst, dann Kombinationen): 'Kombination nbau + j', 'Kombination k'."""
    nbau = max([int(m.group(1)) for z in zeilen for m in [re.search(r'Bauphase (\d+)$', z.strip())] if m] + [0])
    if nbau == 0:
        return zeilen
    def neu(z):
        z = re.sub(r'Kombination (\d+)$', lambda m: f'Kombination {nbau + int(m.group(1))}', z)
        return re.sub(r'Bauphase (\d+)$', r'Kombination \1', z)
    return [neu(z) if z.startswith('## ') else z for z in zeilen]


def tabelle(zeilen, titel, element=None):
    """Zeilen (als Listen) der ersten Tabelle nach der Überschrift '## titel' (bzw. '## Element n')."""
    start = None
    for i, z in enumerate(zeilen):
        if element is not None and z.strip() == f'## Element {element}':
            start = i
            break
        if element is None and z.startswith('## ' + titel):
            start = i
            break
    if start is None:
        return []
    erg = []
    for z in zeilen[start + 2:]:
        if z.startswith('##') or z.strip() == '':
            break
        erg.append(z.split('\t'))
    return erg


def schnittgroessen(zeilen):
    """alle Zeilen aller Elemente: [x, N, V, M, u, w, beta, ...] als Zahlen.
    Elemente heißen '1', '2', ... bzw. bei geteilten Stäben '1.1', '1.2', ... (erste Kombination/erster Lastfall)"""
    erg = []
    namen = []
    for z in zeilen:
        if z.startswith('## Element '):
            name = z.strip()[len('## Element '):]
            if name in namen:
                break           # nächste Kombination beginnt
            namen.append(name)
    for el in namen:
        t = tabelle(zeilen, None, element=el)
        for r in t:
            if r and not ist_zahl(r[-1]):
                r = r[:-1]          # Spalte "Extremwert" (max M, min V, ...)
            try:
                erg.append([zahl(v) for v in r if v.strip() != ''])
            except ValueError:
                pass
    return erg


def ist_zahl(s):
    try:
        zahl(s)
        return True
    except ValueError:
        return s.strip() == ''


def extremwerte(zeilen, abschnitt):
    """markierte Zeilen der Schnittgrößentabellen im Abschnitt '## <abschnitt>' (z. B. 'Lastfall 1'):
    [(element, x, N, V, M, text)], text z. B. 'max M'"""
    start = None
    for i, z in enumerate(zeilen):
        if z.strip() == '## ' + abschnitt:
            start = i
    if start is None:
        return []
    erg, el = [], None
    for z in zeilen[start + 1:]:
        if z.startswith('## Lastfall') or z.startswith('## Kombination') or z.startswith('## Ergebnisse'):
            break
        if z.startswith('## Element '):
            el = z.strip()[len('## Element '):].split(' ,')[0].strip()     # bei Kombinationen Th. I. O.: 'Element 1.2 ,  Kombination 1'
            continue
        if z.startswith('##'):
            el = None
            continue
        c = z.split('\t')
        if el and len(c) > 4 and ('max' in c[-1] or 'min' in c[-1]):
            try:
                erg.append((el, zahl(c[0]), zahl(c[1]), zahl(c[2]), zahl(c[3]), c[-1].strip()))
            except ValueError:
                pass
    return erg


def zeile_bei(sg, x):
    for r in sg:
        if abs(r[0] - x) < 1e-6:
            return r
    return None


def alpha_cr(zeilen):
    for z in zeilen:
        if 'αcr[Eigenwert 1]' in z:
            return [zahl(v) for v in re.findall(r'=\s*([-\d.,]+)', z)]
    return []


PRUEFUNGEN = []


def pruefung(name, beschreibung, soll, toleranz):
    def deko(f):
        PRUEFUNGEN.append((name, beschreibung, soll, toleranz, f))
        return f
    return deko


@pruefung('t1_laengslast', 'Trapez-Längslast: u bei x = 2 m [mm]', 2.778, 0.002)
def _(z):
    return zeile_bei(schnittgroessen(z), 2.0)[4]


@pruefung('t2_projektion_x', 'Lastart 4 mit starrem Ende: Summe der Auflagerkräfte x [kN]', 22.93, 0.02)
def _(z):
    return sum(zahl(r[1]) for r in tabelle(z, 'Lagerreaktionen'))


@pruefung('t3_th2_faktor', 'Th. II. O., Faktor 2: N am Stabende [kN]', 0.0, 0.01)
def _(z):
    return zeile_bei(schnittgroessen(z), 4.0)[1]


@pruefung('t3_th2_faktor', 'Th. II. O., Faktor 2: beta bei x = 0,8 m [mrad]', 0.880, 0.002)
def _(z):
    return zeile_bei(schnittgroessen(z), 0.8)[6]


@pruefung('t4_knotenverf_starr', 'Knotenverdrehung mit starrem Ende: Auflagerkraft rechts [kN]', -56.25, 0.01)
def _(z):
    return zahl(tabelle(z, 'Lagerreaktionen')[1][2])


@pruefung('t5_knotenverf_gelenk', 'Knotenverdrehung mit Momentengelenk: Auflagerkraft rechts [kN]', 0.0, 0.01)
def _(z):
    return zahl(tabelle(z, 'Lagerreaktionen')[1][2])


@pruefung('t6_vorverformung_n4', 'Stütze L = 5 m, Vorkrümmung, 4 Elemente: max M [kNm]', 21.146, 0.02)
def _(z):
    return max(r[3] for r in schnittgroessen(z))


@pruefung('t7_vorverformung_L20_n2', 'Stütze L = 20 m, Vorkrümmung, 2 Elemente: max M [kNm]', 20.236, 0.05)
def _(z):
    return max(r[3] for r in schnittgroessen(z))


@pruefung('t8_vorverformung_L20_n8', 'Stütze L = 20 m, Vorkrümmung, 8 Elemente: max M [kNm]', 20.236, 0.02)
def _(z):
    return max(r[3] for r in schnittgroessen(z))


for _name in ('t9_knicken_gsl', 't9b_knicken_arpack'):
    for _i, _soll in enumerate((18.95, 75.84, 170.97)):
        def _f(z, i=_i):
            a = alpha_cr(z)
            return a[i] if len(a) > i else float('nan')
        PRUEFUNGEN.append((_name, f'Knickeigenwert {_i + 1}', _soll, 0.02, _f))


def frequenzen(zeilen):
    return [zahl(r[1]) for r in tabelle(zeilen, 'Eigenwerte')]


# Einfeldträger h = 1 m: Biegeschwingungen exakt nach Euler bzw. Rayleigh (mit Drehträgheit),
# Nr. 2 ist die erste Längsschwingung (173 Hz)
for _name, _sollw in (('t10a_dynamik_drehmasse_false', ((0, 62.832), (2, 251.327))),
                      ('t10b_dynamik_drehmasse_true', ((0, 61.823), (2, 236.262), (3, 496.713)))):
    for _i, _soll in _sollw:
        def _f(z, i=_i):
            fr = frequenzen(z)
            return fr[i] if len(fr) > i else float('nan')
        PRUEFUNGEN.append((_name, f'Eigenfrequenz {_i + 1} [Hz]', _soll, 0.006 * _soll, _f))


# t10a: Einflussvektoren mit den Lagern (M r = M_ff r_f + M_fs 1): effektive Masse der 1. Biege- und der
# 1. Längseigenform genau 8/π² der Gesamtmasse 3,75 t
for _nr, _sp in ((1, 'Γz'), (2, 'Γx')):
    PRUEFUNGEN.append(('t10a_dynamik_drehmasse_false', f'{_sp} der Eigenform {_nr} = √(8/π² m L)', math.sqrt(8 / math.pi ** 2 * 3.75), 0.0005,
                       lambda z, nr=_nr, sp=_sp: eigenwert_spalte(z, nr, sp)))


# Fachwerk mit zwei Diagonalen "nur Zug": gezogene Diagonale 141,42 kN, gedrückte fällt aus
for _el, _soll in ((4, 141.42), (5, 0.0), (3, -100.0), (2, -100.0), (1, 0.0)):
    def _f(z, el=_el):
        return zahl(tabelle(z, 'Stabendkräfte')[el - 1][1])
    PRUEFUNGEN.append(('t11_nichtlinear_nur_zug', f'Normalkraft Stab {_el} [kN]', _soll, 0.01, _f))


# T12: Rahmen, Th. II. O. mit Schiefstellung und vorgegebener Verschiebung ux = 20 mm an Knoten 3 (nur LF 2).
# Sollwerte: nachrechnung/t12_nachrechnung.py (unabhängiges FE-Programm, gleiche Elementteilung).
# K2: die Vorgabe ist auch in der Knickeigenform festgehalten (alpha_cr 3,46 statt 2,14 bis V3.1.1).
# t12b/t12c: dieselben Werte mit den Eigenwertlösern GSL bzw. Simultane Vektoriteration.
T12_MODELLE = ('t12_th2_schiefstellung_knotenverf', 't12b_th2_schiefstellung_knotenverf_gsl',
               't12c_th2_schiefstellung_knotenverf_simvek')


def kombination(zeilen, k):
    """Zeilen ab '## Kombination k' (Ergebnisteil)"""
    for i, z in enumerate(zeilen):
        if z.strip() == f'## Kombination {k}':
            return zeilen[i:]
    return []


def tabellenwert(zeilen, k, titel, zeile, spalte):
    t = tabelle(kombination(zeilen, k), titel)
    return zahl([r for r in t if r[0].strip() == zeile][0][spalte])


def alpha_cr_k(zeilen, k):
    for z in kombination(zeilen, k):
        if 'αcr[Eigenwert 1]' in z:
            return zahl(re.findall(r'=\s*([-\d.,]+)', z)[0])
    return float('nan')


for _k, _titel, _zeile, _spalte, _text, _soll, _tol in (
        (1, 'Knotenverformungen', '3', 1, 'K1: ux Knoten 3 [mm] (Vorgabe aus LF 2 gilt hier nicht)', 241.05, 0.02),
        (1, 'Knotenverformungen', '2', 1, 'K1: ux Knoten 2 [mm]', 240.57, 0.02),
        (1, 'Knotenverformungen', '1', 3, 'K1: phi Knoten 1 [mrad]', -88.25, 0.02),
        (1, 'Stabendkräfte', '1', 6, 'K1: M Ende Element 1 [kNm]', 196.46, 0.02),
        (1, 'Stabendkräfte', '2.1', 6, 'K1: M Ende Element 2.1 [kNm]', -189.36, 0.02),
        (1, 'Stabendkräfte', '2.1', 1, 'K1: N Element 2.1 [kN]', -1056.12, 0.02),
        (1, 'Lagerreaktionen', '1', 1, 'K1: Ax Lager 1 [kN]', 72.99, 0.02),
        (1, 'Lagerreaktionen', '4', 2, 'K1: Az Lager 4 [kN]', 1056.12, 0.02),
        (2, 'Knotenverformungen', '3', 1, 'K2: ux Knoten 3 = Vorgabe [mm]', 20.00, 0.005),
        (2, 'Knotenverformungen', '5', 1, 'K2: ux Knoten 5 [mm]', 37.90, 0.02),
        (2, 'Stabendkräfte', '2.1', 6, 'K2: M Ende Element 2.1 [kNm]', -80.04, 0.02),
        (2, 'Lagerreaktionen', '1', 1, 'K2: Ax Lager 1 [kN]', 7.84, 0.02),
        (2, 'erforderliche Knotenkräfte', '1', 2, 'K2: erforderliche Kraft Fx Knoten 3 [kN]', -45.69, 0.02)):
    def _f(z, k=_k, titel=_titel, zeile=_zeile, spalte=_spalte):
        return tabellenwert(z, k, titel, zeile, spalte)
    for _m in T12_MODELLE:
        PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

for _k, _soll in ((1, 2.033), (2, 3.463)):
    def _f(z, k=_k):
        return alpha_cr_k(z, k)
    for _m in T12_MODELLE:
        PRUEFUNGEN.append((_m, f'K{_k}: alpha_cr', _soll, 0.006, _f))



# T13: Extremwerte Th. I. O. (Einfeldträger 10 m, Stab durch die Einzellasten in 1.1, 1.2, 1.3 geteilt)
# LF 1: max M = q L²/8 = 125 kNm bei x = 5 m (Element 1.2, x = 3 m), als Zeile eingefügt
# LF 2: max M = 82,25 kNm unter der Einzellast bei 6,5 m (Ende 1.2 und Anfang 1.3), sonst keine Extremwerte
# K1:   V = 0 bei x = 77,25 / 13,5 = 5,7222 m (Element 1.2, x = 3,7222 m), max M = 77,25² / 27 + 60 = 281,02 kNm
def _ex(z, abschnitt):
    return extremwerte(z, abschnitt)


PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 1: Anzahl markierter Zeilen', 1, 0, lambda z: len(_ex(z, 'Lastfall 1'))))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 1: max M [kNm]', 125.0, 0.005,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 1') if e[0] == '1.2' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 1: x von max M in Element 1.2 [m]', 3.0, 0.0005,
                   lambda z: [e[1] for e in _ex(z, 'Lastfall 1') if e[0] == '1.2' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 2: Anzahl markierter Zeilen (Knoten bei 6,5 m, beide Teile)', 2, 0,
                   lambda z: len(_ex(z, 'Lastfall 2'))))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 2: max M am Ende von Element 1.2 [kNm]', 82.25, 0.005,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 2') if e[0] == '1.2' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'LF 2: max M am Anfang von Element 1.3 [kNm]', 82.25, 0.005,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 2') if e[0] == '1.3' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'K1: Anzahl markierter Zeilen', 1, 0, lambda z: len(_ex(z, 'Kombination 1'))))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'K1: max M [kNm]', 281.021, 0.005,
                   lambda z: [e[4] for e in _ex(z, 'Kombination 1') if e[0] == '1.2' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'K1: x von max M in Element 1.2 [m]', 3.722, 0.0005,
                   lambda z: [e[1] for e in _ex(z, 'Kombination 1') if e[0] == '1.2' and e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t13_extremwerte_th1', 'K1: V an der Stelle von max M [kN]', 0.0, 0.005,
                   lambda z: [e[3] for e in _ex(z, 'Kombination 1') if e[0] == '1.2' and e[5] == 'max M'][0]))

# T14: Extremwerte Th. II. O., Einfeldträger 5 m, Dreieckslast 0 bis 20 kN/m, Druck P = 1000 kN, 8 Elemente.
# Exakt: M(x) = q/k² (sin kx / sin kL - x/L), k² = P/EI; max bei cos kx = sin kL / (kL):
# x = 2,8699 m (Element 1.5, x = 0,3699 m), max M = 33,840 kNm (Th. I. O.: 32,075 kNm bei 2,887 m)
PRUEFUNGEN.append(('t14_extremwerte_th2', 'K1: Anzahl markierter Zeilen', 1, 0, lambda z: len(_ex(z, 'Kombination 1'))))
PRUEFUNGEN.append(('t14_extremwerte_th2', 'K1: max M [kNm]', 33.840, 0.02,
                   lambda z: [e[4] for e in _ex(z, 'Kombination 1') if e[5] == 'max M'][0]))
PRUEFUNGEN.append(('t14_extremwerte_th2', 'K1: x von max M in Element 1.5 [m]', 0.370, 0.005,
                   lambda z: [e[1] for e in _ex(z, 'Kombination 1') if e[0] == '1.5' and e[5] == 'max M'][0]))


# T15: Bettung, unendlich langer Balken (Hetényi): M(x) = P/(4 lambda) e^(-lambda x) (cos lambda x - sin lambda x)
# max M = 25 kNm unter der Last (Knoten, Ende 1.20 / Anfang 1.21), min M = -25 e^(-pi/2) = -5,197 kNm
# bei x = pi/2 = 1,5708 m neben der Last: links in Element 1.17 bei x = 0,4292 m, rechts in 1.24 bei 0,0708 m
PRUEFUNGEN.append(('t15_extremwerte_bettung', 'max M unter der Last [kNm]', 25.0, 0.25,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 1') if e[0] == '1.20' and 'max M' in e[5]][0]))
PRUEFUNGEN.append(('t15_extremwerte_bettung', 'min M links neben der Last [kNm]', -5.197, 0.08,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 1') if e[0] == '1.17' and 'min M' in e[5]][0]))
PRUEFUNGEN.append(('t15_extremwerte_bettung', 'x von min M in Element 1.17 [m]', 0.429, 0.02,
                   lambda z: [e[1] for e in _ex(z, 'Lastfall 1') if e[0] == '1.17' and 'min M' in e[5]][0]))
PRUEFUNGEN.append(('t15_extremwerte_bettung', 'min M rechts neben der Last [kNm]', -5.197, 0.08,
                   lambda z: [e[4] for e in _ex(z, 'Lastfall 1') if e[0] == '1.24' and 'min M' in e[5]][0]))


# T16: geneigter Rahmen Th. II. O. mit Stabvorverformung auf einem geteilten Stab (Beispiel aus der Praxis).
# Sollwerte aus nachrechnung/t16_nachrechnung.py (n = 1 wie in der App, Lagerkräfte dort mit umgekehrtem
# Vorzeichen); max M in K2 mit n = 40: 2,225 kNm bei s = 5,23 m (Element 1.4, x = 1,235 m).
# K1 prüft außerdem, dass am Zwischenknoten bei 1,9 m (Beginn einer Streckenlast, kein Extremwert) nichts
# markiert wird: bis V3.2.3 wurde die winzige Abweichung der Endmomente aus der Th.-II.-O.-Iteration als
# Sprung gewertet (max M am Ende von 1.1, min M am Anfang von 1.2).
T16 = 't16_th2_vorverformung_rahmen'
for _k, _titel, _zeile, _spalte, _text, _soll, _tol in (
        (1, 'Lagerreaktionen', '1', 1, 'K1: Ax Lager 1 [kN]', -38.65, 0.02),
        (1, 'Lagerreaktionen', '3', 2, 'K1: Az Lager 3 [kN]', 12.04, 0.02),
        (1, 'Stabendkräfte', '1.2', 6, 'K1: M unter der Einzellast (Ende 1.2) [kNm]', 96.99, 0.02),
        (1, 'Stabendkräfte', '1.4', 6, 'K1: M Ende Stab 1 [kNm]', -55.41, 0.02),
        (1, 'Stabendkräfte', '2', 1, 'K1: N Stab 2 [kN]', -74.08, 0.02),
        (2, 'Lagerreaktionen', '1', 1, 'K2: Ax Lager 1 [kN]', -317.56, 0.02),
        (2, 'Lagerreaktionen', '3', 2, 'K2: Az Lager 3 [kN]', -90.75, 0.02),
        (2, 'Stabendkräfte', '1.1', 1, 'K2: N Stab 1 [kN]', -330.27, 0.02),
        (2, 'Stabendkräfte', '1.3', 6, 'K2: M bei s = 4 m (Ende 1.3) [kNm]', 2.10, 0.02),
        (2, 'Stabendkräfte', '1.4', 6, 'K2: M Ende Stab 1 [kNm]', 1.88, 0.02)):
    def _f(z, k=_k, titel=_titel, zeile=_zeile, spalte=_spalte):
        return tabellenwert(z, k, titel, zeile, spalte)
    PRUEFUNGEN.append((T16, _text, _soll, _tol, _f))
PRUEFUNGEN.append((T16, 'K1: Anzahl markierter Zeilen (Einzellast 1.2/1.3, Ende Stab 1, Anfang Stab 2)', 4, 0,
                   lambda z: len(_ex(z, 'Kombination 1'))))
PRUEFUNGEN.append((T16, 'K1: keine Marke am Knoten bei 1,9 m (Ende 1.1, Anfang 1.2)', 0, 0,
                   lambda z: len([e for e in _ex(z, 'Kombination 1') if e[0] == '1.1' or (e[0] == '1.2' and e[1] == 0.0)])))
PRUEFUNGEN.append((T16, 'K2: max M aus der Vorverformung [kNm]', 2.225, 0.01,
                   lambda z: [e[4] for e in _ex(z, 'Kombination 2') if e[0] == '1.4' and e[5] == 'max M'][0]))
PRUEFUNGEN.append((T16, 'K2: x von max M in Element 1.4 [m]', 1.235, 0.01,
                   lambda z: [e[1] for e in _ex(z, 'Kombination 2') if e[0] == '1.4' and e[5] == 'max M'][0]))


# T17: Federgelenke (Stufe 1, linear), Sollwerte aus nachrechnung/t17_nachrechnung.py
# (Ausgabe F, s mit dem Vorzeichen der Schnittgröße am Gelenk, am Stabende also F = N(L) = -F_Skript)


def ab_ueberschrift(zeilen, ueberschrift):
    """Zeilen ab '## Lastfall k' bzw. '## Kombination k'"""
    for i, z in enumerate(zeilen):
        if z.strip() == ueberschrift:
            return zeilen[i:]
    return []


def federgelenk(zeilen, ueberschrift, gelenk, spalte):
    t = tabelle(ab_ueberschrift(zeilen, ueberschrift), 'Federgelenke')
    return zahl([r for r in t if r[1].strip() == gelenk][0][spalte])


for _m, _ue, _titel, _zeile, _spalte, _text, _soll, _tol in (
        ('t17a_federgelenk_kragarm', '## Lastfall 1', 'Knotenverformungen', '2', 2, 'Drehfeder: w Kragarmende [mm]', 11.11, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 1', 'Knotenverformungen', '2', 1, 'LF 1: ux Knoten 2 [mm]', 0.98, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 1', 'Knotenverformungen', '2', 3, 'LF 1: phi Knoten 2 [mrad]', -3.23, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 1', 'Lagerreaktionen', '2', 2, 'LF 1: Az Knoten 2 [kN]', -61.72, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 2', 'Lagerreaktionen', '2', 2, 'LF 2: Az Knoten 2 [kN]', -7.01, 0.005),
        ('t17b_federgelenk_schraeg', '## Kombination 1', 'Knotenverformungen', '2', 1, 'K1: ux Knoten 2 [mm]', 1.46, 0.005),
        ('t17b_federgelenk_schraeg', '## Kombination 1', 'Lagerreaktionen', '2', 2, 'K1: Az Knoten 2 [kN]', -72.24, 0.005)):
    def _f(z, ue=_ue, titel=_titel, zeile=_zeile, spalte=_spalte):
        t = tabelle(ab_ueberschrift(z, ue), titel)
        return zahl([r for r in t if r[0].strip() == zeile][0][spalte])
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

for _m, _ue, _gelenk, _spalte, _text, _soll, _tol in (
        ('t17a_federgelenk_kragarm', '## Lastfall 1', 'Ma', 4, 'Drehfeder: Federmoment [kNm]', -40.00, 0.005),
        ('t17a_federgelenk_kragarm', '## Lastfall 1', 'Ma', 5, 'Drehfeder: Verdrehung s [mrad]', -1.667, 0.0005),
        ('t17b_federgelenk_schraeg', '## Lastfall 1', 'Va', 4, 'LF 1 (Vorgabe 5 mrad, starres Ende): Querkraftfeder F [kN]', 49.38, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 1', 'Ne', 4, 'LF 1: Normalkraftfeder F [kN]', 37.03, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 2', 'Va', 4, 'LF 2: Querkraftfeder F [kN]', -0.39, 0.005),
        ('t17b_federgelenk_schraeg', '## Lastfall 2', 'Ne', 4, 'LF 2: Normalkraftfeder F [kN]', 12.21, 0.005),
        ('t17b_federgelenk_schraeg', '## Kombination 1', 'Va', 4, 'K1: Querkraftfeder F [kN]', 48.79, 0.005),
        ('t17b_federgelenk_schraeg', '## Kombination 1', 'Ne', 4, 'K1: Normalkraftfeder F [kN]', 55.34, 0.005),
        ('t17b_federgelenk_schraeg', '## Kombination 1', 'Ne', 5, 'K1: Normalkraftfeder s [mm]', 1.107, 0.0005)):
    def _f(z, ue=_ue, gelenk=_gelenk, spalte=_spalte):
        return federgelenk(z, ue, gelenk, spalte)
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))


# T18: Federgelenke mit Th. II. O., Knicken und Dynamik, Sollwerte aus nachrechnung/t18_nachrechnung.py;
# t18b ohne geschlossene Lösung: Vergleich mit dem Zwilling, bei dem die Feder als Lagerfeder am Knoten sitzt
ORDNER = ['neu']


def wert(zeilen, titel, zeile, spalte, ue='## Kombination 1'):
    t = tabelle(ab_ueberschrift(zeilen, ue), titel)
    return zahl([r for r in t if r[0].strip() == zeile][0][spalte])


def zwilling(name):
    return lies(name, ORDNER[0]) or []


for _m in ('t18a_federgelenk_th2_knicken', 't18a_federgelenk_th2_knicken_lager'):
    PRUEFUNGEN.append((_m, 'Th. II. O.: w Stützenkopf [mm]', 39.345, 0.006, lambda z: wert(z, 'Knotenverformungen', '2', 2)))
    PRUEFUNGEN.append((_m, 'Th. II. O.: Einspannmoment (Lager) [kNm]', -89.345, 0.006, lambda z: wert(z, 'Lagerreaktionen', '1', 3)))
    PRUEFUNGEN.append((_m, 'Knickeigenwert (kL tan kL = cL/EI)', 2.2265, 0.005, lambda z: alpha_cr(z)[0]))
PRUEFUNGEN.append(('t18a_federgelenk_th2_knicken', 'Th. II. O.: Federmoment [kNm]', -89.345, 0.006,
                   lambda z: federgelenk(z, '## Kombination 1', 'Ma', 4)))
PRUEFUNGEN.append(('t18a_federgelenk_th2_knicken', 'Th. II. O.: Federverdrehung s [mrad]', -4.6534, 0.0006,
                   lambda z: federgelenk(z, '## Kombination 1', 'Ma', 5)))
PRUEFUNGEN.append(('t18a_federgelenk_th2_knicken_lager', 'Th. II. O.: Lagerverdrehung [mrad]', -4.6534, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '1', 3)))

_Z = 't18b_federgelenk_quer_th2_lager'
for _text, _f, _g, _tol in (
        ('Querkraftfeder F = Lagerkraft Az des Zwillings [kN]',
         lambda z: federgelenk(z, '## Kombination 1', 'Va', 4), lambda z: wert(z, 'Lagerreaktionen', '1', 2), 0.006),
        ('Federweg s = Lagerverschiebung w des Zwillings [mm]',
         lambda z: federgelenk(z, '## Kombination 1', 'Va', 5), lambda z: wert(z, 'Knotenverformungen', '1', 2), 0.006),
        ('Lagerkraft Az Kopf wie Zwilling [kN]',
         lambda z: wert(z, 'Lagerreaktionen', '2', 2), lambda z: wert(z, 'Lagerreaktionen', '2', 2), 0.006),
        ('Knickeigenwert wie Zwilling', lambda z: alpha_cr(z)[0], lambda z: alpha_cr(z)[0], 0.006)):
    PRUEFUNGEN.append(('t18b_federgelenk_quer_th2', _text + ': Differenz', 0.0, _tol,
                       lambda z, f=_f, g=_g: f(z) - g(zwilling(_Z))))

for _m in ('t18c_federgelenk_dynamik', 't18c_federgelenk_dynamik_lager'):
    for _i, _soll in ((0, 9.914), (1, 103.451)):
        PRUEFUNGEN.append((_m, f'Kragarm mit Drehfeder: Eigenfrequenz {_i + 1} [Hz]', _soll, 0.006 * _soll,
                           lambda z, i=_i: frequenzen(z)[i]))


# T19: Fließgelenke (Stufe 2), Sollwerte aus nachrechnung/t19_nachrechnung.py
def zustand_plastisch(zeilen, ue, gelenk):
    t = tabelle(ab_ueberschrift(zeilen, ue), 'Federgelenke')
    return 1.0 if [r for r in t if r[1].strip() == gelenk][0][7].strip() == 'plastisch' else 0.0


_T19 = 't19a_fliessgelenk_eingespannt'
for _ue, _k, _F, _s, _spl, _w, _Mf in (('## Kombination 1', 'K1 (q nach unten)', -20.0, -0.625, -0.605, 1.6406, 25.0),
                                       ('## Kombination 2', 'K2 (q nach oben)', 25.0, 0.3125, 0.2875, -1.1719, -20.0)):
    for _g in ('Ma', 'Me'):
        PRUEFUNGEN.append((_T19, f'{_k}: Federmoment {_g} = Fließgrenze [kNm]', _F, 0.006,
                           lambda z, ue=_ue, g=_g: federgelenk(z, ue, g, 4)))
        PRUEFUNGEN.append((_T19, f'{_k}: Zustand {_g} plastisch', 1.0, 0.0,
                           lambda z, ue=_ue, g=_g: zustand_plastisch(z, ue, g)))
    PRUEFUNGEN.append((_T19, f'{_k}: Verdrehung s Ma [mrad]', _s, 0.0006, lambda z, ue=_ue: federgelenk(z, ue, 'Ma', 5)))
    PRUEFUNGEN.append((_T19, f'{_k}: plastische Verdrehung s_pl Me [mrad]', _spl, 0.0006, lambda z, ue=_ue: federgelenk(z, ue, 'Me', 6)))
    PRUEFUNGEN.append((_T19, f'{_k}: Durchbiegung Feldmitte [mm]', _w, 0.006, lambda z, ue=_ue: wert(z, 'Knotenverformungen', '2', 2, ue)))
    PRUEFUNGEN.append((_T19, f'{_k}: Feldmoment [kNm]', _Mf, 0.006,
                       lambda z, ue=_ue: [zahl(r[3]) for r in tabelle(ab_ueberschrift(z, ue), None, element='2')][0]))
_T19b = 't19b_fliessgelenk_linear_gerechnet'
PRUEFUNGEN.append((_T19b, 'linear gerechnet: Hinweis auf nichtlineare Kennlinie', 1.0, 0.0,
                   lambda z: 1.0 if any('wird aber mit der Steigung c linear gerechnet' in r for r in z) else 0.0))
PRUEFUNGEN.append((_T19b, 'linear gerechnet: Federmoment Ma [kNm]', -29.528, 0.006, lambda z: federgelenk(z, '## Lastfall 1', 'Ma', 4)))
PRUEFUNGEN.append((_T19b, 'linear gerechnet: Durchbiegung Feldmitte [mm]', 0.7474, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1')))


# T20: M-N-Interaktion (Stufe 2a), Sollwerte aus nachrechnung/t20_nachrechnung.py
for _m, _ue, _k, _F, _pl, _N, _B in (
        ('t20a_mn_interaktion_i_profil', '## Kombination 1', 'I-Profil, N = -600', -22.20, 1.0, -600.0, 26.30),
        ('t20a_mn_interaktion_i_profil', '## Kombination 2', 'I-Profil, N = +600 (Zug)', -33.30, 1.0, 600.0, 24.45),
        ('t20a_mn_interaktion_i_profil', '## Kombination 3', 'I-Profil, N = -100 (elastisch)', -43.945, 0.0, -100.0, 22.676),
        ('t20b_mn_interaktion_rechteck', '## Kombination 1', 'Rechteck, N = -600', -32.00, 1.0, -600.0, 24.667)):
    PRUEFUNGEN.append((_m, f'{_k}: Einspannmoment = Feder [kNm]', _F, 0.006, lambda z, ue=_ue: federgelenk(z, ue, 'Ma', 4)))
    PRUEFUNGEN.append((_m, f'{_k}: Zustand plastisch', _pl, 0.0, lambda z, ue=_ue: zustand_plastisch(z, ue, 'Ma')))
    PRUEFUNGEN.append((_m, f'{_k}: Normalkraft am Gelenk [kN]', _N, 0.006, lambda z, ue=_ue: federgelenk(z, ue, 'Ma', 9)))
    PRUEFUNGEN.append((_m, f'{_k}: Lagerkraft rechts [kN]', _B, 0.006, lambda z, ue=_ue: wert(z, 'Lagerreaktionen', '2', 2, ue)))
PRUEFUNGEN.append(('t20a_mn_interaktion_i_profil', 'I-Profil, N = -100: wirksame Fließgrenze [kNm]', -49.95, 0.006,
                   lambda z: federgelenk(z, '## Kombination 3', 'Ma', 8)))


# T21: Polygon-Kennlinien (Stufe 3), Sollwerte aus nachrechnung/t21_nachrechnung.py
def zustand_text(zeilen, ue, gelenk):
    t = tabelle(ab_ueberschrift(zeilen, ue), 'Federgelenke')
    return [r for r in t if r[1].strip() == gelenk][0][7].strip()


def ist_text(f, soll):
    return lambda z: 1.0 if f(z) == soll else 0.0


for _m, _ue, _g, _text, _F, _s, _zst in (
        ('t21a_polygon_spiel_kragarm', '## Kombination 1', 'Ma', 'Spiel, Last nach unten', -45.0, -4.0, 'Ast -3'),
        ('t21a_polygon_spiel_kragarm', '## Kombination 2', 'Ma', 'Spiel, Last nach oben', 45.0, 4.0, 'Ast 3'),
        ('t21b_polygon_eingespannt', '## Kombination 1', 'Me', 'eingespannt, zweiter Ast', -21.619, -0.5238, 'Ast -2'),
        ('t21c_polygon_versagen', '## Kombination 1', 'Ma', 'Versagen nach letztem Punkt', 0.0, -1.875, 'ausgefallen'),
        ('t21d_polygon_nur_zug', '## Kombination 1', 'Ne', 'nur Zug, gedrückt', 0.0, None, 'ohne Ast'),
        ('t21d_polygon_nur_zug', '## Kombination 2', 'Ne', 'nur Zug, gezogen', 3.3333, None, 'Ast 1')):
    PRUEFUNGEN.append((_m, f'{_text}: Federkraft [kN, kNm]', _F, 0.006, lambda z, ue=_ue, g=_g: federgelenk(z, ue, g, 4)))
    if _s is not None:
        PRUEFUNGEN.append((_m, f'{_text}: Federverformung s [mrad]', _s, 0.0006, lambda z, ue=_ue, g=_g: federgelenk(z, ue, g, 5)))
    PRUEFUNGEN.append((_m, f'{_text}: Zustand „{_zst}“', 1.0, 0.0, ist_text(lambda z, ue=_ue, g=_g: zustand_text(z, ue, g), _zst)))
for _m, _ue, _knoten, _text, _w in (('t21a_polygon_spiel_kragarm', '## Kombination 1', '2', 'Spiel: w Kragarmende [mm]', 21.0),
                                     ('t21a_polygon_spiel_kragarm', '## Kombination 2', '2', 'Spiel, nach oben: w Kragarmende [mm]', -21.0),
                                     ('t21b_polygon_eingespannt', '## Kombination 1', '2', 'eingespannt: w Feldmitte [mm]', 1.4888),
                                     ('t21c_polygon_versagen', '## Kombination 1', '2', 'Versagen: w Feldmitte (gelenkig) [mm]', 3.5156)):
    PRUEFUNGEN.append((_m, _text, _w, 0.006, lambda z, ue=_ue, k=_knoten: wert(z, 'Knotenverformungen', k, 2, ue)))
PRUEFUNGEN.append(('t21d_polygon_nur_zug', 'nur Zug, gezogen: N im Stab a-m [kN]', -6.6667, 0.006,
                   lambda z: [zahl(r[1]) for r in tabelle(ab_ueberschrift(z, '## Kombination 2'), None, element='1')][0]))
for _ue, _text, _F, _pl, _B in (('## Kombination 1', 'N = -600', -20.0, 1.0, 26.667), ('## Kombination 2', 'N = +600', -38.0, 1.0, 23.667),
                                ('## Kombination 3', 'N = -100 (elastisch)', -43.945, 0.0, 22.676)):
    _m = 't21e_mn_interaktion_polygon'
    PRUEFUNGEN.append((_m, f'Polygon eta(N), {_text}: Einspannmoment [kNm]', _F, 0.006, lambda z, ue=_ue: federgelenk(z, ue, 'Ma', 4)))
    PRUEFUNGEN.append((_m, f'Polygon eta(N), {_text}: Zustand plastisch', _pl, 0.0, lambda z, ue=_ue: zustand_plastisch(z, ue, 'Ma')))
    PRUEFUNGEN.append((_m, f'Polygon eta(N), {_text}: Lagerkraft rechts [kN]', _B, 0.006, lambda z, ue=_ue: wert(z, 'Lagerreaktionen', '2', 2, ue)))



# T22: Knotenfedern mit Ausfall und Kennlinie (Stufe 3a), Sollwerte aus nachrechnung/t22_nachrechnung.py
def knotenfeder(zeilen, ue, knoten, spalte):
    t = tabelle(ab_ueberschrift(zeilen, ue), 'Knotenfedern nichtlinear')
    r = [r for r in t if r[0].strip() == knoten][0]
    return r[spalte].strip() if spalte == 7 else zahl(r[spalte])


for _m, _ue, _kn, _text, _F, _s, _zst in (
        ('t22a_lagerfeder_abheben', '## Kombination 1', '3', 'Lagerfeder hebt ab', 0.0, -2.2222, 'ausgefallen'),
        ('t22a_lagerfeder_abheben', '## Kombination 2', '3', 'Lagerfeder gedrückt', 2.4722, 0.0247, 'wirksam'),
        ('t22b_lagerfeder_kennlinie', '## Kombination 1', '2', 'Pfahl plastisch', 30.0, 4.4444, 'plastisch'),
        ('t22b_lagerfeder_kennlinie', '## Kombination 2', '2', 'Pfahl hebt ab', 0.0, -11.1111, 'ausgefallen')):
    PRUEFUNGEN.append((_m, f'{_text}: Federkraft [kN]', _F, 0.006, lambda z, ue=_ue, k=_kn: knotenfeder(z, ue, k, 5)))
    PRUEFUNGEN.append((_m, f'{_text}: Federweg s [mm]', _s, 0.0006, lambda z, ue=_ue, k=_kn: knotenfeder(z, ue, k, 6)))
    PRUEFUNGEN.append((_m, f'{_text}: Zustand „{_zst}“', 1.0, 0.0, ist_text(lambda z, ue=_ue, k=_kn: knotenfeder(z, ue, k, 7), _zst)))
    PRUEFUNGEN.append((_m, f'{_text}: w am Federknoten [mm]', _s, 0.006, lambda z, ue=_ue, k=_kn: wert(z, 'Knotenverformungen', k, 2, ue)))
for _m, _ue, _kn, _text, _A in (('t22a_lagerfeder_abheben', '## Kombination 1', '2', 'Lagerfeder hebt ab: Lagerkraft Mittelstütze [kN]', 20.0),
                                ('t22a_lagerfeder_abheben', '## Kombination 2', '2', 'Lagerfeder gedrückt: Lagerkraft Mittelstütze [kN]', -24.944),
                                ('t22a_lagerfeder_abheben', '## Kombination 2', '3', 'Lagerfeder gedrückt: Lagerkraft Feder [kN]', 2.4722),
                                ('t22b_lagerfeder_kennlinie', '## Kombination 1', '1', 'Pfahl plastisch: Lagerkraft A [kN]', 25.0),
                                ('t22b_lagerfeder_kennlinie', '## Kombination 2', '1', 'Pfahl hebt ab: Lagerkraft A [kN]', -40.0)):
    PRUEFUNGEN.append((_m, _text, _A, 0.006, lambda z, ue=_ue, k=_kn: wert(z, 'Lagerreaktionen', k, 2, ue)))
_T22c = 't22c_lagerfeder_ausfall_linear'
PRUEFUNGEN.append((_T22c, 'linear gerechnet: Hinweis auf Ausfall', 1.0, 0.0,
                   lambda z: 1.0 if any('Ausfall von Lagerfedern wird nur bei' in r for r in z) else 0.0))
PRUEFUNGEN.append((_T22c, 'linear gerechnet: Feder auf Zug, Lagerkraft [kN]', -2.4722, 0.006,
                   lambda z: wert(z, 'Lagerreaktionen', '3', 2, '## Kombination 1')))



# T23: Laststeigerung (Stufe 4), Sollwerte aus nachrechnung/t23_nachrechnung.py und fliessgelenk.py
def traglast(zeilen, ue='## Kombination 1'):
    for z in ab_ueberschrift(zeilen, ue):
        m = re.search(r'Traglastfaktor λu = ([0-9.,]+)', z)
        if m:
            return zahl(m.group(1))
    return float('nan')


def ereignis(zeilen, ue, text):
    t = tabelle(ab_ueberschrift(zeilen, ue), 'Laststeigerung')
    return 1.0 if any(text in r[4] for r in t if len(r) > 4) else 0.0


for _m, _ue, _lu, _kn, _sp, _w, _text in (
        ('t23a_traglast_einzellast', '## Kombination 1', 9.0, '2', 2, 5.596, 'Einzellast bei L/3'),
        ('t23b_traglast_gleichlast', '## Kombination 1', 16.0, '2', 2, 6.265, 'Gleichlast'),
        ('t23c_rahmen_kette', '## Kombination 2', 7.5, '2', 1, 11.151, 'Rahmen, P fest, H gesteigert')):
    PRUEFUNGEN.append((_m, f'{_text}: Traglastfaktor λu', _lu, 0.005, lambda z, ue=_ue: traglast(z, ue)))
    PRUEFUNGEN.append((_m, f'{_text}: Verschiebung beim letzten Schritt [mm]', _w, 0.006,
                       lambda z, ue=_ue, k=_kn, sp=_sp: wert(z, 'Knotenverformungen', k, sp, ue)))
for _m, _ue, _st in (('t23a_traglast_einzellast', '## Kombination 1', 'Stab 1 Ma: plastisch'),
                     ('t23a_traglast_einzellast', '## Kombination 1', 'Stab 1 Me: plastisch'),
                     ('t23c_rahmen_kette', '## Kombination 2', 'Stab 1 Ma: plastisch'),
                     ('t23c_rahmen_kette', '## Kombination 2', 'Stab 2 Me: plastisch'),
                     ('t23c_rahmen_kette', '## Kombination 2', 'Stab 3 Me: plastisch'),
                     ('t23c_rahmen_kette', '## Kombination 2', 'Stab 4 Ma: plastisch')):
    PRUEFUNGEN.append((_m, f'Ereignis „{_st}“', 1.0, 0.0, lambda z, ue=_ue, st=_st: ereignis(z, ue, st)))
PRUEFUNGEN.append(('t23d_rahmen_kette_th2', 'Rahmen Th. II. O.: λu etwas unter 7,5 (plausibel)', 7.3, 0.2,
                   lambda z: traglast(z, '## Kombination 2')))
for _kn, _sp, _text in (('2', 1, 'u Knoten 2'), ('3', 2, 'w Knoten 3'), ('5', 3, 'phi Knoten 5')):
    PRUEFUNGEN.append(('t23e_kette_superposition', f'Kette in 4 Schritten = Summe: {_text}, K2 - K3', 0.0, 0.0051,
                       lambda z, k=_kn, sp=_sp: wert(z, 'Knotenverformungen', k, sp, '## Kombination 2')
                       - wert(z, 'Knotenverformungen', k, sp, '## Kombination 3')))
PRUEFUNGEN.append(('t23e_kette_superposition', 'Kette = Summe: Lagerkraft Az Knoten 1, K2 - K3', 0.0, 0.0051,
                   lambda z: wert(z, 'Lagerreaktionen', '1', 2, '## Kombination 2') - wert(z, 'Lagerreaktionen', '1', 2, '## Kombination 3')))


# T24: Wegsteuerung (Stufe 4a), Sollwerte aus nachrechnung/t24_nachrechnung.py
def weg_ergebnis(zeilen, ue, muster):
    for z in ab_ueberschrift(zeilen, ue):
        m = re.search(muster, z)
        if m:
            return zahl(m.group(1))
    return float('nan')


def schritt_lambda(zeilen, ue, nr):
    t = tabelle(ab_ueberschrift(zeilen, ue), 'Laststeigerung')
    return zahl([r for r in t if r[0].strip() == str(nr)][0][2])


_ZIEL = r'Zielverschiebung erreicht: u = [-0-9.,]+ m(?:m|rad), λ = ([-0-9.,]+)'
_HOECHST_L = r'Höchstwert λ = ([-0-9.,]+)'
_HOECHST_U = r'Höchstwert λ = [-0-9.,]+ bei u = ([-0-9.,]+)'
_T24A = 't24a_weg_fallender_ast'
for _nr, _lam in ((5, 11.5266), (6, 11.9758), (8, 10.1613)):
    PRUEFUNGEN.append((_T24A, f'fallender Ast: λ in Schritt {_nr}', _lam, 0.0005, lambda z, n=_nr: schritt_lambda(z, '## Kombination 1', n)))
PRUEFUNGEN.append((_T24A, 'Zielverschiebung 25 mm erreicht: λ', 8.3468, 0.0005, lambda z: weg_ergebnis(z, '## Kombination 1', _ZIEL)))
PRUEFUNGEN.append((_T24A, 'Höchstwert der Schritte λ', 11.9758, 0.0005, lambda z: weg_ergebnis(z, '## Kombination 1', _HOECHST_L)))
PRUEFUNGEN.append((_T24A, 'w Spitze am Ende [mm]', 25.0, 0.006, lambda z: wert(z, 'Knotenverformungen', '2', 2)))
PRUEFUNGEN.append((_T24A, 'Einspannmoment am Ende [kNm]', -33.387, 0.006, lambda z: wert(z, 'Lagerreaktionen', '1', 3)))
for _m, _ue, _lu, _kn, _sp, _uz, _text in (('t24b_weg_plateau', '## Kombination 1', 9.0, '2', 2, 20.0, 'Träger'),
                                           ('t24c_weg_rahmen_kette', '## Kombination 2', 7.5, '2', 1, 40.0, 'Rahmen-Kette')):
    PRUEFUNGEN.append((_m, f'{_text}: Plateau, λ am Ziel = λu', _lu, 0.0005, lambda z, ue=_ue: weg_ergebnis(z, ue, _ZIEL)))
    PRUEFUNGEN.append((_m, f'{_text}: Höchstwert λ = λu', _lu, 0.0005, lambda z, ue=_ue: weg_ergebnis(z, ue, _HOECHST_L)))
    PRUEFUNGEN.append((_m, f'{_text}: Kontrollverschiebung am Ende [mm]', _uz, 0.006,
                       lambda z, ue=_ue, k=_kn, sp=_sp: wert(z, 'Knotenverformungen', k, sp, ue)))
PRUEFUNGEN.append(('t24c_weg_rahmen_kette', 'Rahmen-Kette: Lagermoment Fuß links = -Mpl [kNm]', -100.0, 0.006,
                   lambda z: wert(z, 'Lagerreaktionen', '1', 3, '## Kombination 2')))


# T25: Lasten auf ausgefallenen Stäben "nur Zug"/"nur Druck" (Handrechnung: Momente um A, Knotengleichgewicht);
# quer 4 kN je Ende, längs 8 kN ganz an den Knoten, an dem der Stab hängt (nur Zug) bzw. steht (nur Druck)
for _m, _aus, _werte in (('t25a_fw_last_nur_zug', 5, ((1, -8.49), (2, -108.49), (3, -102.83), (4, 141.42))),
                         ('t25b_fw_last_nur_druck', 4, ((1, 97.17), (2, -2.83), (3, 2.83), (5, -141.42)))):
    for _kn, _sp, _soll in (('3', 2, -88.69), ('4', 2, 111.31)):
        PRUEFUNGEN.append((_m, f'Lagerkraft Az Knoten {_kn} [kN]', _soll, 0.006, lambda z, k=_kn, sp=_sp: wert(z, 'Lagerreaktionen', k, sp)))
    for _el, _soll in _werte:
        PRUEFUNGEN.append((_m, f'Normalkraft Stab {_el} [kN]', _soll, 0.006, lambda z, el=_el: zahl(tabelle(z, 'Stabendkräfte')[el - 1][1])))
    _vz = 1.0 if _aus == 5 else -1.0
    PRUEFUNGEN.append((_m, f'ausgefallener Stab {_aus}: Na [kN]', 8.0 * _vz, 0.006, lambda z, el=_aus: zahl(tabelle(z, 'Stabendkräfte')[el - 1][1])))
    PRUEFUNGEN.append((_m, f'ausgefallener Stab {_aus}: Ne [kN]', 0.0, 0.006, lambda z, el=_aus: zahl(tabelle(z, 'Stabendkräfte')[el - 1][3])))
    PRUEFUNGEN.append((_m, f'ausgefallener Stab {_aus}: Va [kN]', 4.0, 0.006, lambda z, el=_aus: zahl(tabelle(z, 'Stabendkräfte')[el - 1][2])))
    PRUEFUNGEN.append((_m, f'ausgefallener Stab {_aus}: N in Stabmitte [kN]', 4.0 * _vz, 0.006,
                       lambda z, el=_aus: zahl(tabelle(z, '', el)[5][1])))


# T26: starre Lager mit Ausfall (intern sehr steife Feder), Handrechnung Zweifeldträger 2 x 4 m, EI = 48000 kNm²:
# Kragende abgehoben w = -q l³/(24 EI) * l = -2,222 mm; gedrückt R = q l / 16 = 2,5 kN; Setzung d: R - 1,5 EI d / l³
for _m, _ue, _text, _A, _M, _B, _w, _zst in (
        ('t26a_starr_abheben', '## Kombination 1', 'hebt ab', 20.0, 20.0, 0.0, -2.2222, 'ausgefallen'),
        ('t26a_starr_abheben', '## Kombination 2', 'gedrückt', -17.5, -25.0, 2.5, 0.0, 'wirksam'),
        ('t26b_starr_setzung', '## Kombination 1', 'Setzung 1 mm, trägt', -18.625, -22.75, 1.375, 1.0, 'wirksam'),
        ('t26b_starr_setzung', '## Kombination 2', 'Setzung 5 mm, hebt vom gesetzten Lager ab', -20.0, -20.0, 0.0, 2.2222, 'ausgefallen')):
    for _kn, _soll, _wo in (('1', _A, 'a'), ('2', _M, 'Mittelstütze'), ('3', _B, 'b')):
        PRUEFUNGEN.append((_m, f'{_text}: Lagerkraft {_wo} [kN]', _soll, 0.006, lambda z, ue=_ue, k=_kn: wert(z, 'Lagerreaktionen', k, 2, ue)))
    PRUEFUNGEN.append((_m, f'{_text}: w an b [mm]', _w, 0.006, lambda z, ue=_ue: wert(z, 'Knotenverformungen', '3', 2, ue)))
    PRUEFUNGEN.append((_m, f'{_text}: Zustand „{_zst}“', 1.0, 0.0, ist_text(lambda z, ue=_ue: knotenfeder(z, ue, '3', 7), _zst)))
    PRUEFUNGEN.append((_m, f'{_text}: Tabelle Knotenfedern zeigt „starr“', 1.0, 0.0, ist_text(lambda z, ue=_ue: [r for r in tabelle(ab_ueberschrift(z, ue), 'Knotenfedern nichtlinear') if r[0].strip() == '3'][0][4].strip(), 'starr')))
PRUEFUNGEN.append(('t26b_starr_setzung', 'Setzung 5 mm: Abstand zum Lager s [mm]', -2.7778, 0.0006,
                   lambda z: knotenfeder(z, '## Kombination 2', '3', 6)))
# t26c: q2 = 10 im zweiten Feld fest, q1 = 10 lambda gesteigert: b hebt bei lambda = 7 ab (7/16 = lambda/16)
_T26C = 't26c_starr_laststeigerung'
def _ls_zeile(z, nr):
    t = tabelle(ab_ueberschrift(z, '## Kombination 2'), 'Laststeigerung')
    return [r for r in t if r[0].strip() == str(nr)][0]
PRUEFUNGEN.append((_T26C, 'Schritt 8 (λ = 7): b trägt noch, w = 0', 0.0, 0.0006, lambda z: zahl(_ls_zeile(z, 8)[3])))
PRUEFUNGEN.append((_T26C, 'Schritt 9 (λ = 8): Ereignis „Knoten 3 z\': ausgefallen“', 1.0, 0.0,
                   ist_text(lambda z: _ls_zeile(z, 9)[4].strip(), "Knoten 3 z': ausgefallen")))
for _kn, _soll, _wo in (('1', 180.0, 'a'), ('2', 260.0, 'Mittelstütze'), ('3', 0.0, 'b')):
    PRUEFUNGEN.append((_T26C, f'λ = 10: Lagerkraft {_wo} [kN]', _soll, 0.006, lambda z, k=_kn: wert(z, 'Lagerreaktionen', k, 2, '## Kombination 2')))
PRUEFUNGEN.append((_T26C, 'λ = 10: w an b [mm]', -6.6667, 0.006, lambda z: wert(z, 'Knotenverformungen', '3', 2, '## Kombination 2')))
_T26D = 't26d_starr_ausfall_linear'
PRUEFUNGEN.append((_T26D, 'linear gerechnet: Hinweis auf Ausfall starrer Lager', 1.0, 0.0,
                   lambda z: 1.0 if any('Ausfall starrer Lager wird nur bei' in r for r in z) else 0.0))
PRUEFUNGEN.append((_T26D, 'linear gerechnet: b starr auf Zug [kN]', -2.5, 0.006, lambda z: wert(z, 'Lagerreaktionen', '3', 2, '## Kombination 1')))


# T27: Hysterese (Stufe 5a) und zyklischer Pushover (Stufe 5b), Sollwerte aus nachrechnung/t27_nachrechnung.py
# t27a/b: lambda = Federmoment der Lagerfeder (Masing bzw. Takeda alpha = 0,5); t27c/d: Kragarm, elastisch-plastische
# Drehfeder als Typ elastisch-plastisch bzw. als Polygon mit Masing (gleiche Schleife)
_T27 = (('t27a_hysterese_masing', 'Masing', ((7, 8.0000), (8, -42.0000), (9, -46.0000), (13, 17.0000), (14, 46.0000), (19, 36.6667), (21, -30.0000), (24, -38.0000), (25, 3.6667), (27, 64.0000), (29, 70.0000), (30, 70.0000))),
        ('t27b_hysterese_takeda', 'Takeda', ((7, 29.1325), (8, 0.2650), (9, -24.8847), (13, -14.6987), (14, 14.3999), (15, 36.2000), (19, 56.3917), (24, -5.9420), (25, 11.5769), (28, 57.7004), (29, 70.0000))),
        ('t27c_zyklisch_elastoplastisch', 'elastisch-plastisch', ((9, 7.8893), (11, -1.3320), (13, -10.5533), (14, -12.5000), (17, -6.7367), (19, 4.7900), (21, 12.5000), (24, 12.5000))),
        ('t27d_zyklisch_polygon_masing', 'Polygon Masing', ((9, 7.8893), (11, -1.3320), (13, -10.5533), (14, -12.5000), (17, -6.7367), (19, 4.7900), (21, 12.5000), (24, 12.5000))))
for _m, _text, _werte in _T27:
    for _nr, _lam in _werte:
        PRUEFUNGEN.append((_m, f'{_text}: λ in Schritt {_nr}', _lam, 0.0006 * max(1.0, abs(_lam)),
                           lambda z, n=_nr: schritt_lambda(z, '## Kombination 1', n)))
    PRUEFUNGEN.append((_m, f'{_text}: alle Zielverschiebungen erreicht', 1.0, 0.0,
                       lambda z: 1.0 if any(r.startswith('## alle Zielverschiebungen erreicht') for r in z) else 0.0))
PRUEFUNGEN.append(('t27a_hysterese_masing', 'Masing: Kleinstwert λ', -58.0, 0.0006, lambda z: weg_ergebnis(z, '## Kombination 1', r'Kleinstwert λ = ([-0-9.,]+)')))


# T28: Zeitverlauf linear modal (Stufe 5c), Sollwerte aus nachrechnung/t28_nachrechnung.py
def tabelle_mit_kopf(zeilen, titel):
    """Kopfzeile und Zeilen der Tabelle nach '## titel'"""
    for i, z in enumerate(zeilen):
        if z.startswith('## ' + titel):
            kopf = zeilen[i + 1].split('\t')
            erg = []
            for r in zeilen[i + 2:]:
                if r.startswith('##') or r.strip() == '':
                    break
                erg.append(r.split('\t'))
            return kopf, erg
    raise ValueError('Tabelle ' + titel + ' fehlt')


def zv_wert(z, t, spalte):
    """Wert der Spalte (Anfang des Spaltenkopfs) zur Zeit t in der Tabelle 'Zeitverlauf am Kontrollknoten'"""
    kopf, rows = tabelle_mit_kopf(z, 'Zeitverlauf am Kontrollknoten')
    j = next(i for i, k in enumerate(kopf) if k.startswith(spalte))
    r = next(r for r in rows if abs(zahl(r[0]) - t) < 1e-6)
    return zahl(r[j])


def zv_text(z, muster):
    for r in z:
        m = re.search(muster, r)
        if m:
            return zahl(m.group(1))
    raise ValueError('Text fehlt: ' + muster)


def eigenwert_spalte(z, nr, spalte):
    kopf, rows = tabelle_mit_kopf(z, 'Eigenwerte')
    ohne = lambda t: re.sub(r'\s', '', t)                 # Kopf mit Zeilenumbruch vor der Einheit [%] (Bildschirm)
    j = [ohne(k) for k in kopf].index(ohne(spalte))
    return zahl(rows[nr - 1][j])


def eigenform_wert(z, nr, knoten, j):
    kopf, rows = tabelle_mit_kopf(z, f'Eigenform {nr}')
    return zahl(next(r for r in rows if r[0] == str(knoten))[j])


def zv_stabende(z, el, groesse, j):
    kopf, rows = tabelle_mit_kopf(z, 'Extremwerte der Stabendgrößen')
    return zahl(next(r for r in rows if r[0] == el and r[1].startswith(groesse))[j])


def zv_knoten(z, knoten, groesse, spalte):
    """Extremwerttabelle der Knotenverschiebungen (eine Zeile je Knoten und Größe, z. B. 'u [mm]')"""
    return zv_spalte(z, 'Extremwerte der Knotenverschiebungen', (str(knoten), groesse), spalte)


def zv_lager(z, knoten, groesse, spalte):
    """Extremwerttabelle der Lagerreaktionen (eine Zeile je Lager und Richtung, z. B. 'My [kNm]')"""
    return zv_spalte(z, 'Extremwerte der Lagerreaktionen', (str(knoten), groesse), spalte)


def zv_zustand(z, t, art, nr, j):
    """Zustand zum Zeitpunkt t wie in der Grafik (runner.mjs, apptest.zv_zeiten): art ZVK/ZVS/ZVL, Nummer, Spalte"""
    i = next(i for i, r in enumerate(z) if r.startswith('##ZV t = ') and abs(float(r.split('=')[1]) - t) < 1e-6)
    for r in z[i + 1:]:
        if r.startswith('##ZV t = '):
            break
        f = r.split('\t')
        if f[0] == art and f[1] == str(nr):
            return float(f[2 + j])
    raise ValueError(f'{art} {nr} fehlt')


def zv_kasten(z, t, muster):
    """Wert aus der Anzeige über der Kurve im Kurvenkasten zum Zeitpunkt t"""
    i = next(i for i, r in enumerate(z) if r.startswith('##ZV t = ') and abs(float(r.split('=')[1]) - t) < 1e-6)
    return zv_text([z[i + 1]], muster)


_T28_U = (('t28a_zv_sprung', 'w Knoten 2', ((0.05, 1.1635), (0.2, 8.2017), (0.65, 7.0835), (1.0, 5.9436))),
          ('t28b_zv_ausschwingen', 'w Knoten 2', ((0.0, 10.0), (0.05, 7.3433), (0.3, -2.1132), (1.0, -5.5167))),
          ('t28h_zv_ausschwingen_ohne_lastfall', 'w Knoten 2', ((0.0, 10.0), (0.05, 7.3433), (0.3, -2.1132), (1.0, -5.5167))),
          ('t28c_zv_halbsinus', 'w Knoten 2', ((0.05, -0.6050), (0.2, -12.6117), (0.4, 10.5902), (1.0, -5.4210))),
          ('t28d_zv_stuetze_aufzeichnung', 'u Knoten 3', ((0.8, 156.3920), (2.0, -407.5261), (4.0, 166.8304))),
          ('t28e_zv_stuetze_kraft_normierung_max', 'u Knoten 3', ((0.6, -9.8131), (2.0, 7.1867), (3.0, 3.8657))))
for _m, _sp, _werte in _T28_U:
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'{_sp} bei t = {_t} s [mm]', _u, 0.0015 + 2e-5 * abs(_u), lambda z, t=_t, sp=_sp: zv_wert(z, t, sp)))
for _m, _sp, _t, _F in (('t28a_zv_sprung', 'ΣAz', 0.2, 18.4539), ('t28c_zv_halbsinus', 'ΣAz', 0.2, -28.3762),
                        ('t28d_zv_stuetze_aufzeichnung', 'ΣAx', 1.6, 344.2768), ('t28e_zv_stuetze_kraft_normierung_max', 'ΣAx', 0.6, -11.1673)):
    PRUEFUNGEN.append((_m, f'{_sp} bei t = {_t} s [kN] = Summe der elastischen Kräfte', _F, 0.002 + 2e-5 * abs(_F), lambda z, t=_t, sp=_sp: zv_wert(z, t, sp)))
for _m, _muster, _soll, _tol in (
        ('t28a_zv_sprung', r'max w Knoten 2 = ([-0-9.,]+) mm', 8.2420, 0.0015),
        ('t28a_zv_sprung', r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.21, 1e-6),
        ('t28b_zv_ausschwingen', r'statisch ([-0-9.,]+) mm', 10.0, 1e-6),
        ('t28b_zv_ausschwingen', r'mit den Eigenformen [-0-9.,]+ mm \(([-0-9.,]+) %\)', 100.0, 1e-6),
        ('t28b_zv_ausschwingen', r'min w Knoten 2 = ([-0-9.,]+) mm', -9.3906, 0.0015),
        ('t28h_zv_ausschwingen_ohne_lastfall', r'statisch ([-0-9.,]+) mm', 10.0, 1e-6),
        ('t28h_zv_ausschwingen_ohne_lastfall', r'mit den Eigenformen [-0-9.,]+ mm \(([-0-9.,]+) %\)', 100.0, 1e-6),
        ('t28h_zv_ausschwingen_ohne_lastfall', r'min w Knoten 2 = ([-0-9.,]+) mm', -9.3906, 0.0015),
        ('t28c_zv_halbsinus', r'max w Knoten 2 = ([-0-9.,]+) mm', 10.7811, 0.0015),
        ('t28c_zv_halbsinus', r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.415, 1e-6),
        ('t28c_zv_halbsinus', r'min w Knoten 2 = ([-0-9.,]+) mm', -12.6191, 0.0015),
        ('t28d_zv_stuetze_aufzeichnung', r'max u Knoten 3 = ([-0-9.,]+) mm', 392.6741, 0.01),
        ('t28d_zv_stuetze_aufzeichnung', r'min u Knoten 3 = ([-0-9.,]+) mm', -407.7759, 0.01),
        ('t28d_zv_stuetze_aufzeichnung', r'min u Knoten 3 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 2.01, 1e-6),
        ('t28d_zv_stuetze_aufzeichnung', r'ξ = ([0-9,]+);', 2.76, 1e-6),
        ('t28d_zv_stuetze_aufzeichnung', r'ξ = [0-9,]+; ([0-9,]+) %', 4.22, 1e-6),
        ('t28e_zv_stuetze_kraft_normierung_max', r'max u Knoten 3 = ([-0-9.,]+) mm', 7.5130, 0.0015),
        ('t28e_zv_stuetze_kraft_normierung_max', r'max u Knoten 3 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.31, 1e-6),
        ('t28e_zv_stuetze_kraft_normierung_max', r'min u Knoten 3 = ([-0-9.,]+) mm', -10.0825, 0.0015)):
    _text = re.sub(r'\\\(|\\\)', '', re.sub(r'\(\[[^]]*\]\+\)|\[[^]]*\]\+', '…', _muster))
    PRUEFUNGEN.append((_m, 'Text: ' + _text, _soll, _tol, lambda z, mu=_muster: zv_text(z, mu)))
PRUEFUNGEN.append(('t28a_zv_sprung', 'min Ma = -4 k max w [kNm]', -74.178, 0.003, lambda z: zv_stabende(z, '1', 'Ma', 4)))
PRUEFUNGEN.append(('t28d_zv_stuetze_aufzeichnung', 'max My Fuß = -min Σ F_i x_i [kNm]', 1795.643, 0.01, lambda z: zv_lager(z, 1, 'My [kNm]', 'max')))
PRUEFUNGEN.append(('t28d_zv_stuetze_aufzeichnung', 'min My Fuß = -max Σ F_i x_i [kNm]', -1705.687, 0.01, lambda z: zv_lager(z, 1, 'My [kNm]', 'min')))
PRUEFUNGEN.append(('t28d_zv_stuetze_aufzeichnung', 'max u Mitte [mm]', 127.6322, 0.0015, lambda z: zv_knoten(z, 2, 'u [mm]', 'max')))
PRUEFUNGEN.append(('t28d_zv_stuetze_aufzeichnung', 'min u Mitte [mm]', -133.4288, 0.0015, lambda z: zv_knoten(z, 2, 'u [mm]', 'min')))
for _m, _nr, _sp, _soll in (('t28a_zv_sprung', 1, 'ΣM*z [%]', 100.0),
                            ('t28d_zv_stuetze_aufzeichnung', 1, 'Γx', 4.7485), ('t28d_zv_stuetze_aufzeichnung', 2, 'Γx', 2.7298),
                            ('t28d_zv_stuetze_aufzeichnung', 1, 'M*x [%]', 75.16), ('t28d_zv_stuetze_aufzeichnung', 2, 'M*x [%]', 24.84),
                            ('t28d_zv_stuetze_aufzeichnung', 2, 'ΣM*x [%]', 100.0), ('t28d_zv_stuetze_aufzeichnung', 1, 'mn', 1.0),
                            ('t28e_zv_stuetze_kraft_normierung_max', 1, 'mn', 12.1433), ('t28e_zv_stuetze_kraft_normierung_max', 2, 'mn', 24.2866),
                            ('t28e_zv_stuetze_kraft_normierung_max', 1, 'Γx', 1.3627), ('t28e_zv_stuetze_kraft_normierung_max', 2, 'Γx', 0.5539)):
    PRUEFUNGEN.append((_m, f'Eigenform {_nr}: {_sp}', _soll, 0.0011 if _soll < 50 else 0.006, lambda z, nr=_nr, sp=_sp: eigenwert_spalte(z, nr, sp)))
def zv_spalte(z, titel, schluessel, spalte):
    """Wert in der Tabelle nach '## titel': Zeile, deren erste Spalten gleich schluessel sind, Spalte mit Kopf spalte
    (bei gleichen Köpfen die erste)"""
    kopf, rows = tabelle_mit_kopf(z, titel)
    j = [k.replace('\xa0', ' ') for k in kopf].index(spalte)
    r = next(r for r in rows if all(zahl(r[i]) == v if isinstance(v, float) else r[i] == v for i, v in enumerate(schluessel)))
    return zahl(r[j])


# t28i: acc-Datei über den Dialog (x <- x · 2, z <- -z · 0,5), Zwilling t28i_ref mit derselben Anregung direkt.
#       u wie t28d (gleiche Anregung in x); Längsschwingung quasistatisch: max N im Fußstab ≈ Σm · a_gz,max
#       = 30 t · 1,5 · 2 m/s² = 90 kN bei t = 0,1 s, Zug (Boden beschleunigt nach unten). Mit falschem Vorzeichen
#       für z wäre es Druck.
for _m in ('t28i_zv_acc_dialog', 't28i_ref_zv_acc_zwilling'):
    for _t, _u in ((0.8, 156.3920), (2.0, -407.5261), (4.0, 166.8304)):
        PRUEFUNGEN.append((_m, f'u Knoten 3 bei t = {_t} s wie t28d [mm]', _u, 0.0015 + 2e-5 * abs(_u), lambda z, t=_t: zv_wert(z, t, 'u Knoten 3')))
    for _schl, _sp, _soll, _tol, _text in (
            (('3', 'u [mm]'), 'max', 392.674, 0.0015, 'max u Kopf wie t28d [mm]'),
            (('3', 'u [mm]'), 'min', -407.776, 0.0015, 'min u Kopf wie t28d [mm]'),
            (('3', 'w [mm]'), 'min', -0.101, 0.0015, 'min w Kopf [mm]')):
        PRUEFUNGEN.append((_m, _text, _soll, _tol, lambda z, schl=_schl, sp=_sp: zv_spalte(z, 'Extremwerte der Knotenverschiebungen', schl, sp)))
    PRUEFUNGEN.append((_m, 'max Na Fußstab ≈ Σm a_gz = 90 kN (Zug) [kN]', 90.0, 0.6,
                       lambda z: zv_spalte(z, 'Extremwerte der Stabendgrößen', ('1', 'Na [kN]'), 'max')))
    PRUEFUNGEN.append((_m, 'max Na Fußstab bei t [s]', 0.1, 1e-6,
                       lambda z: zv_spalte(z, 'Extremwerte der Stabendgrößen', ('1', 'Na [kN]'), 't [s]')))
PRUEFUNGEN.append(('t28i_zv_acc_dialog', 'PDF: Zuordnung „x ← x · 2; z ← −z · 0,5“, Faktor für x', 2.0, 1e-9,
                   lambda z: zv_text(z, r'\(x ← x · ([0-9,]+); z ← −z · 0,5\)')))


# t28f: statischer Ausgangszustand Kombination 1 (Streckenlast, Kopflast), Hüllkurven an Stellen im Stab
_F = 't28f_zv_ausgangszustand'
for _titel, _schl, _sp, _soll, _tol, _text in (
        ('Extremwerte der Knotenverschiebungen', ('3', 'u [mm]'), 'stat.', 14.25, 0.0015, 'statisch u Kopf [mm]'),
        ('Extremwerte der Knotenverschiebungen', ('2', 'u [mm]'), 'stat.', 4.7344, 0.0015, 'statisch u Mitte [mm]'),
        ('Extremwerte der Knotenverschiebungen', ('3', 'u [mm]'), 'max', 406.9241, 0.01, 'max u Kopf = t28d + statisch [mm]'),
        ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'stat.', -66.0, 0.006, 'statisch Fußmoment [kNm]'),
        ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'min', -1771.6869, 0.01, 'min Fußmoment [kNm]'),
        ('Extremwerte der Stabendgrößen', ('1', 'Na [kN]'), 'max', -100.0, 0.006, 'Na = -Pz, ohne dynamischen Anteil [kN]'),
        ('Hüllkurve M', ('1', 1.5), 'max M [kNm]', 1194.2894, 0.01, 'Hülle M Stab 1, x = 1,5 m: max [kNm]'),
        ('Hüllkurve M', ('1', 1.5), 'min M [kNm]', -1232.0216, 0.01, 'Hülle M Stab 1, x = 1,5 m: min [kNm]'),
        ('Hüllkurve M', ('1', 1.5), 'stat. [kNm]', -42.75, 0.006, 'statisch M Stab 1, x = 1,5 m [kNm]'),
        ('Hüllkurve M', ('2', 1.5), 'max M [kNm]', 329.4680, 0.01, 'Hülle M Stab 2, x = 1,5 m: max [kNm]'),
        ('Hüllkurve M', ('2', 1.5), 'min M [kNm]', -349.7632, 0.01, 'Hülle M Stab 2, x = 1,5 m: min [kNm]'),
        ('Hüllkurve V', ('1', 1.5), 'max V [kN]', 362.2255, 0.01, 'Hülle V Stab 1, x = 1,5 m: max [kN]'),
        ('Hüllkurve V', ('2', 1.5), 'max V [kN]', 234.6755, 0.01, 'Hülle V Stab 2, x = 1,5 m: max [kN]'),
        ('Hüllkurve V', ('2', 1.5), 'min V [kN]', -218.1454, 0.01, 'Hülle V Stab 2, x = 1,5 m: min [kN]')):
    PRUEFUNGEN.append((_F, _text, _soll, _tol, lambda z, ti=_titel, sc=_schl, sp=_sp: zv_spalte(z, ti, sc, sp)))
PRUEFUNGEN.append((_F, 'Text: Ausgangszustand Kombination 1', 1.0, 0.0,
                   lambda z: 1.0 if any(r.startswith('## Ausgangszustand: Kombination 1') for r in z) else 0.0))
PRUEFUNGEN.append((_F, 'Zustand t = 1.54 s: u Kopf mit statischem Anteil [m]', 0.3598246, 2e-6, lambda z: zv_zustand(z, 1.54, 'ZVK', 3, 0)))
PRUEFUNGEN.append((_F, 'Zustand t = 1.54 s: Fußmoment mit statischem Anteil [kNm]', -1615.8870, 0.002, lambda z: zv_zustand(z, 1.54, 'ZVL', 1, 2)))

# t28f, PDF-Ausdruck (runner.mjs: apptest.pdf, Text mit pdftotext -layout nach '=====PDF====='): dieselben Werte
def pdf_zeilen(z):
    return z[z.index('=====PDF=====') + 1:] if '=====PDF=====' in z else []


def pdf_wert(z, titel, schluessel, j):
    """PDF-Text: nach der Zeile, die mit titel beginnt, die erste Zeile, deren Wörter mit schluessel beginnen; Wort j"""
    zeilen = pdf_zeilen(z)
    i = next(i for i, r in enumerate(zeilen) if r.strip().startswith(titel))
    for r in zeilen[i + 1:]:
        w = r.split()
        if w[:len(schluessel)] == list(schluessel):
            return zahl(w[j])
    raise ValueError(f'PDF: {titel} {schluessel} fehlt')


for _titel, _schl, _j, _soll, _tol, _text in (
        ('Extremwerte der Knotenverschiebungen', ('3', 'u', '[mm]'), 3, 14.25, 0.0015, 'statisch u Kopf [mm]'),
        ('Extremwerte der Knotenverschiebungen', ('3', 'u', '[mm]'), 4, 406.9241, 0.01, 'max u Kopf [mm]'),
        ('Extremwerte der Lagerreaktionen', ('1', 'My', '[kNm]'), 3, -66.0, 0.006, 'statisch Fußmoment [kNm]'),
        ('Extremwerte der Lagerreaktionen', ('1', 'My', '[kNm]'), 6, -1771.6869, 0.01, 'min Fußmoment [kNm]'),
        ('Hüllkurve M', ('1', '1,50'), 3, 1194.2894, 0.01, 'Hülle M Stab 1, x = 1,5 m: max [kNm]'),
        ('Hüllkurve M', ('1', '1,50'), 5, -1232.0216, 0.01, 'Hülle M Stab 1, x = 1,5 m: min [kNm]'),
        ('Hüllkurve V', ('2', '1,50'), 3, 234.6755, 0.01, 'Hülle V Stab 2, x = 1,5 m: max [kN]'),
        ('Eigenwerte', ('1',), 4, 4.7485, 0.0011, 'Eigenform 1: Γx'),
        ('Zeitverlauf am Kontrollknoten', ('1,600',), 3, 406.924, 0.0015, 'u Kopf bei t = 1,6 s [mm]')):
    PRUEFUNGEN.append((_F, 'PDF: ' + _text, _soll, _tol, lambda z, ti=_titel, sc=_schl, j=_j: pdf_wert(z, ti, sc, j)))
for _muster, _text in ((r'^Ausgangszustand: Kombination 1 \(statisch, Th\. I\. O\.\), überlagert', 'Eingabe Ausgangszustand'),
                       (r'^Dämpfung Rayleigh', 'Eingabe Dämpfung'),
                       (r'^Bodenbeschleunigung: Aufzeichnung „synthetisch“, 201 Werte', 'Eingabe Aufzeichnung'),
                       (r'^Knotenlasten$', 'Lasten bei Dynamik gedruckt (Ausgangszustand braucht sie)'),
                       (r'^Kombinationen und Last-Multiplikatoren', 'Kombinationen bei Dynamik gedruckt'),
                       (r'^max u Knoten 3 = 406,924 mm bei t = 1,600 s', 'Ergebnistext max u')):
    PRUEFUNGEN.append((_F, 'PDF-Text: ' + _text, 1.0, 0.0,
                       lambda z, mu=_muster: 1.0 if any(re.search(mu, r.strip()) for r in pdf_zeilen(z)) else 0.0))

PRUEFUNGEN.append(('t28a_zv_sprung', 'PDF-Text: Eingabe Kraftanregung', 1.0, 0.0,
                   lambda z: 1.0 if any(r.strip().startswith('Kraftanregung: Lastfall 1 × f(t), f: Sprung, Amplitude 1') for r in pdf_zeilen(z)) else 0.0))
PRUEFUNGEN.append(('t28a_zv_sprung', 'PDF: max w bei t = 0,2 s [mm]', 8.2017, 0.0015, lambda z: pdf_wert(z, 'Zeitverlauf am Kontrollknoten', ('0,200',), 2)))

# t28g: Zustand zu einem Zeitpunkt (Grafik), Sollwerte aus RK4 wie t28d
for _t, _werte in ((1.54, (('ZVK', 3, 0, 345.5746e-3, 'u Kopf [m]'), ('ZVK', 2, 0, 114.1021e-3, 'u Mitte [m]'),
                            ('ZVL', 1, 2, -1549.8870, 'My Fuß = -Σ F_i x_i [kNm]'), ('ZVS', 1, 1, 332.7983, 'Va Stab 1 [kN]'),
                            ('ZVS', 2, 2, -551.4921, 'Ma Stab 2 = -3 F_2 [kNm]'), ('ZVS', 2, 1, 183.8307, 'Va Stab 2 [kN]'))),
                   (3.0, (('ZVK', 3, 0, -156.6118e-3, 'u Kopf [m]'), ('ZVK', 2, 0, -51.2541e-3, 'u Mitte [m]'),
                          ('ZVL', 1, 2, 689.8868, 'My Fuß = -Σ F_i x_i [kNm]'), ('ZVS', 1, 1, -143.1765, 'Va Stab 1 [kN]'),
                          ('ZVS', 2, 2, 260.3572, 'Ma Stab 2 = -3 F_2 [kNm]'), ('ZVS', 2, 1, -86.7857, 'Va Stab 2 [kN]')))):
    for _art, _nr, _j, _soll, _text in _werte:
        PRUEFUNGEN.append(('t28g_zv_zustand_zeitpunkt', f'Zustand t = {_t} s: {_text}', _soll, 2e-6 if _art == 'ZVK' else 0.002,
                           lambda z, t=_t, a=_art, nr=_nr, j=_j: zv_zustand(z, t, a, nr, j)))
for _t, _muster, _soll in ((1.54, r'ug = ([-0-9.,]+) mm', -13.127), (3.0, r'ug = ([-0-9.,]+) mm', -15.0),
                           (3.0, r'u \+ ug = ([-0-9.,]+) mm', -171.612)):
    PRUEFUNGEN.append(('t28g_zv_zustand_zeitpunkt', f'Kurvenkasten t = {_t} s: {_muster}', _soll, 0.002,
                       lambda z, t=_t, mu=_muster: zv_kasten(z, t, mu)))
for _knoten, _nr, _soll in ((3, 1, 1.0), (2, 1, 0.327), (2, 2, 1.0), (3, 2, -0.655)):
    PRUEFUNGEN.append(('t28e_zv_stuetze_kraft_normierung_max', f'Normierung max: Eigenform {_nr}, ψu Knoten {_knoten}', _soll, 0.0006,
                       lambda z, k=_knoten, nr=_nr: eigenform_wert(z, nr, k, 1)))


# T29: Zeitverlauf nichtlinear FNA (Stufe 5d), Sollwerte aus nachrechnung/t29_nachrechnung.py (direkte Integration
# des Einmassenschwingers). a) elastisch-plastische Drehfeder: FNA mit linear interpolierten Pseudolasten weicht
# um etwa 0,02 % ab (Toleranz 0,015 mm). b) Feder bleibt elastisch: geschlossene Lösung, wie linear. c) wie a), die
# Drehfeder als Knotenfeder im Lager.
_T29A, _T29B, _T29C = 't29a_fna_elastoplastisch', 't29b_fna_elastisch', 't29c_fna_knotenfeder'
_T29A_W = ((0.2, -27.5437), (0.3, -43.2841), (0.5, -43.0858), (0.8, -43.8259), (1.0, -42.1468), (1.5, -41.6151), (2.0, -41.3452))
for _m, _werte, _tol in ((_T29A, _T29A_W, 0.015), (_T29C, _T29A_W, 0.015),
                         (_T29B, ((0.05, 1.1822), (0.2, 10.3683), (0.5, 1.6744), (0.75, 9.7329), (1.0, 2.9469)), 0.0015)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'w Knoten 2 bei t = {_t} s [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
for _m, _muster, _soll, _tol in (
        (_T29A, r'min w Knoten 2 = ([-0-9.,]+) mm', -47.7646, 0.015),
        (_T29A, r'min w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.395, 1e-6),
        (_T29C, r'min w Knoten 2 = ([-0-9.,]+) mm', -47.7646, 0.015),
        (_T29A, r'aus ([0-9]+) Eigenformen und den Federn', 1.0, 0.0),
        (_T29A, r'Verfahren modal \(Nigam-Jennings\): ([0-9]+) Ansatzvektoren', 2.0, 0.0),
        (_T29B, r'max w Knoten 2 = ([-0-9.,]+) mm', 11.2004, 0.0015),
        (_T29B, r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.24, 1e-6)):
    _text = re.sub(r'\\\(|\\\)', '', re.sub(r'\(\[[^]]*\]\+\)|\[[^]]*\]\+', '…', _muster))
    PRUEFUNGEN.append((_m, 'Text: ' + _text, _soll, _tol, lambda z, mu=_muster: zv_text(z, mu)))
# Federtabelle (Kennliniensinn: Konvention I am Stabanfang, Fußmoment positiv bei w < 0)
for _m, _gr, _sp, _soll, _tol, _text in (
        (_T29A, 's [mrad]', 'max', 10.8305, 0.003, 'Federverdrehung max = plastisch + elastisch [mrad]'),
        (_T29A, 's [mrad]', 'Ende', 10.4057, 0.003, 'Federverdrehung am Ende [mrad]'),
        (_T29A, 'F [kNm]', 'max', 40.0, 1e-6, 'Federmoment max = M_y [kNm]'),
        (_T29A, 'F [kNm]', 'min', -34.1630, 0.02, 'Federmoment min (Rückschwingen elastisch) [kNm]'),
        (_T29A, 'F [kNm]', 'Ende', -2.4967, 0.02, 'Federmoment am Ende [kNm]'),
        (_T29B, 'F [kNm]', 'min', -74.1218, 0.01, 'Federmoment min = -L k max w [kNm]'),
        (_T29B, 's [mrad]', 'min', -0.74122, 0.001, 'Federverdrehung min = M/c [mrad]'),
        (_T29C, 's [mrad]', 'max', 10.8305, 0.003, 'Federverdrehung max [mrad]'),
        (_T29C, 'F [kNm]', 'min', -34.1630, 0.02, 'Federmoment min [kNm]')):
    _st = 'Knoten 1 φ' if _m == _T29C else '1 Ma'
    PRUEFUNGEN.append((_m, f'Feder {_st}: ' + _text, _soll, _tol,
                       lambda z, gr=_gr, sp=_sp, st=_st: zv_spalte(z, 'Nichtlineare Federn im Zeitverlauf', (st, 'Fuss', gr), sp)))
PRUEFUNGEN.append((_T29C, 'min Lagermoment = min Federmoment [kNm]', -34.1630, 0.02, lambda z: zv_lager(z, 1, 'My [kNm]', 'min')))
PRUEFUNGEN.append((_T29C, 'max Lagermoment = M_y [kNm]', 40.0, 1e-6, lambda z: zv_lager(z, 1, 'My [kNm]', 'max')))
PRUEFUNGEN.append((_T29A, 'Text: Ereignisse plastisch bei 0,100 s, elastisch bei 0,400 s (wie Nachrechnung)', 1.0, 0.0,
                   lambda z: 1.0 if any(r.startswith('## Ereignisse: t = 0,100 s 1 Ma plastisch; t = 0,400 s 1 Ma elastisch') for r in z) else 0.0))
PRUEFUNGEN.append((_T29B, 'Text: keine Ereignisse', 1.0, 0.0, lambda z: 0.0 if any(r.startswith('## Ereignisse') for r in z) else 1.0))



# t29d/e: nichtlinearer statischer Ausgangszustand (Kopflast 12 kN, bilineare Fußfeder mit Masing), dann Halbsinus;
# Sollwerte aus t29_nachrechnung.py (Gesamtgrößen, Newmark). Kennliniensinn: F = -M, s = -s der Nachrechnung.
_T29D, _T29E = 't29d_fna_ausgangszustand_plastisch', 't29e_fna_ausgangszustand_elastisch'
for _m, _werte, _tol in ((_T29D, ((0.0, 38.9333), (0.2, 14.8178), (0.4, 24.8086), (0.7, 62.0084), (1.0, 77.2894),
                                  (1.5, 77.0626), (2.0, 76.8564)), 0.015),
                         (_T29E, ((0.0, 7.2533), (0.2, -15.4315), (0.5, 25.2253), (1.0, 19.3663), (2.0, 12.2947)), 0.0015)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'w Knoten 2 bei t = {_t} s (mit statischem Anteil) [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
for _m, _muster, _soll, _tol in (
        (_T29D, r'max w Knoten 2 = ([-0-9.,]+) mm', 77.5607, 0.015),
        (_T29D, r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 1.05, 1e-6),
        (_T29D, r'min w Knoten 2 = ([-0-9.,]+) mm', 10.5241, 0.015),
        (_T29E, r'max w Knoten 2 = ([-0-9.,]+) mm', 27.2777, 0.0015),
        (_T29E, r'min w Knoten 2 = ([-0-9.,]+) mm', -16.1825, 0.0015)):
    _text = re.sub(r'\\\(|\\\)', '', re.sub(r'\(\[[^]]*\]\+\)|\[[^]]*\]\+', '…', _muster))
    PRUEFUNGEN.append((_m, 'Text: ' + _text, _soll, _tol, lambda z, mu=_muster: zv_text(z, mu)))
for _m, _gr, _sp, _soll, _tol, _text in (
        (_T29D, 's [mrad]', 'stat.', -8.4, 1e-6, 'Federverdrehung im Ausgangszustand [mrad]'),
        (_T29D, 'F [kNm]', 'stat.', -48.0, 1e-6, 'Federmoment im Ausgangszustand = -P L [kNm]'),
        (_T29D, 's [mrad]', 'min', -17.7960, 0.003, 'Federverdrehung min [mrad]'),
        (_T29D, 's [mrad]', 'max', -3.6296, 0.003, 'Federverdrehung max [mrad]'),
        (_T29D, 'F [kNm]', 'min', -57.3958, 0.02, 'Federmoment min [kNm]'),
        (_T29D, 'F [kNm]', 'max', 35.9681, 0.02, 'Federmoment max (Rückplastizieren) [kNm]'),
        (_T29D, 'F [kNm]', 'Ende', -52.7309, 0.02, 'Federmoment am Ende [kNm]'),
        (_T29E, 's [mrad]', 'stat.', -0.48, 1e-6, 'Federverdrehung im Ausgangszustand [mrad]'),
        (_T29E, 'F [kNm]', 'min', -180.5141, 0.01, 'Federmoment min [kNm]'),
        (_T29E, 'F [kNm]', 'max', 107.0903, 0.01, 'Federmoment max [kNm]')):
    PRUEFUNGEN.append((_m, 'Feder 1 Ma: ' + _text, _soll, _tol,
                       lambda z, gr=_gr, sp=_sp: zv_spalte(z, 'Nichtlineare Federn im Zeitverlauf', ('1 Ma', 'Fuss', gr), sp)))
for _m in (_T29D, _T29E):
    PRUEFUNGEN.append((_m, 'Text: Ausgangszustand Kombination 1 nichtlinear', 1.0, 0.0,
                       lambda z: 1.0 if any(r.startswith('## Ausgangszustand: Kombination 1 (statisch, nichtlinear)') for r in z) else 0.0))
PRUEFUNGEN.append((_T29D, 'Text: im Ausgangszustand auf dem Verfestigungsast', 1.0, 0.0,
                   lambda z: 1.0 if any(r.startswith('## Zustand im Ausgangszustand: 1 Ma Ast -2') for r in z) else 0.0))
PRUEFUNGEN.append((_T29D, 'Lagermoment im Ausgangszustand = P L [kNm]', -48.0, 1e-6, lambda z: zv_lager(z, 1, 'My [kNm]', 'stat.')))



# t29f/g: M-N-Interaktion (Rechteck, N_pl = 600 kN, M_y = 40 kNm); Sollwerte aus t29_nachrechnung.py
_T29F, _T29G = 't29f_fna_mn_konstant', 't29g_fna_mn_veraenderlich'
for _m, _werte in ((_T29F, ((0.2, -28.8817), (0.4, -58.0362), (0.7, -51.6788), (1.0, -58.3688), (2.0, -56.7275))),
                   (_T29G, ((0.1, -6.1470), (0.2, -28.4562), (0.3, -47.1244), (0.4, -55.3184), (0.7, -44.8244), (2.0, -50.2983)))):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'w Knoten 2 bei t = {_t} s [mm]', _u, 0.015, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
for _t, _N in ((0.1, -213.447), (0.2, -300.216), (0.3, -212.719), (0.5, -1.759)):
    PRUEFUNGEN.append((_T29G, f'ΣAx = N(t) bei t = {_t} s [kN] (Längsschwinger)', _N, 0.002 + 2e-5 * abs(_N), lambda z, t=_t: zv_wert(z, t, 'ΣAx')))
for _m, _muster, _soll, _tol in (
        (_T29F, r'min w Knoten 2 = ([-0-9.,]+) mm', -60.0038, 0.015),
        (_T29F, r'min w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.47, 1e-6),
        (_T29G, r'min w Knoten 2 = ([-0-9.,]+) mm', -55.7279, 0.015),
        (_T29G, r'min w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s', 0.43, 1e-6)):
    _text = re.sub(r'\\\(|\\\)', '', re.sub(r'\(\[[^]]*\]\+\)|\[[^]]*\]\+', '…', _muster))
    PRUEFUNGEN.append((_m, 'Text: ' + _text, _soll, _tol, lambda z, mu=_muster: zv_text(z, mu)))
for _m, _gr, _sp, _soll, _tol, _text in (
        (_T29F, 'F [kNm]', 'max', 30.0, 1e-6, 'Federmoment max = M_y (1 - 0,5²) [kNm]'),
        (_T29F, 'F [kNm]', 'min', -25.6323, 0.02, 'Federmoment min [kNm]'),
        (_T29F, 's [mrad]', 'max', 14.1676, 0.005, 'Federverdrehung max [mrad]'),
        (_T29F, 'N [kN]', 'stat.', -300.0, 1e-6, 'Normalkraft im Ausgangszustand [kN]'),
        (_T29F, 'N [kN]', 'Ende', -300.0, 1e-6, 'Normalkraft am Ende (konstant) [kN]'),
        (_T29G, 'F [kNm]', 'max', 39.9999, 0.003, 'Federmoment max bei N ≈ 0 [kNm]'),
        (_T29G, 'F [kNm]', 'min', -34.1660, 0.02, 'Federmoment min [kNm]'),
        (_T29G, 's [mrad]', 'max', 12.8211, 0.005, 'Federverdrehung max [mrad]'),
        (_T29G, 'N [kN]', 'min', -300.3258, 0.002, 'Normalkraft min [kN]'),
        (_T29G, 'N [kN]', 'max', 7.2084, 0.002, 'Normalkraft max [kN]')):
    PRUEFUNGEN.append((_m, 'Feder 1 Ma: ' + _text, _soll, _tol,
                       lambda z, gr=_gr, sp=_sp: zv_spalte(z, 'Nichtlineare Federn im Zeitverlauf', ('1 Ma', 'Fuss', gr), sp)))



# Stufe 5d Schritt 3: dissipierte Arbeit E_hyst (Nachrechnung: plastische Arbeit bzw. ∫M ds - M²/2c), Zustand zum
# Zeitpunkt (Kurvenkasten, Federmarke), PDF
for _m, _st, _soll in ((_T29A, '1 Ma', 0.41723), (_T29C, 'Knoten 1 φ', 0.41723), (_T29D, '1 Ma', 0.80467),
                       (_T29E, '1 Ma', 0.0), (_T29F, '1 Ma', 0.41603), (_T29G, '1 Ma', 0.40525)):
    PRUEFUNGEN.append((_m, f'Feder {_st}: E_hyst [kNm]', _soll, 0.002 + 0.002 * _soll,
                       lambda z, st=_st: zv_spalte(z, 'Nichtlineare Federn im Zeitverlauf', (st, 'Fuss', 's [mrad]'), 'Ehyst [kNm]')))
for _t, _j, _soll, _text in ((0.2, 0, 5.7748e-3, 's [rad]'), (0.2, 1, 40.0, 'F [kNm]'), (1.0, 0, 10.4587e-3, 's [rad]'), (1.0, 1, 2.8075, 'F [kNm]')):
    PRUEFUNGEN.append((_T29A, f'Zustand t = {_t} s: Feder 1 Ma {_text}', _soll, 2e-5 if _j == 0 else 0.02,
                       lambda z, t=_t, j=_j: zv_zustand(z, t, 'ZVF', '1 Ma', j)))
def zv_feder_zustand(z, t, name):
    i = next(i for i, r in enumerate(z) if r.startswith('##ZV t = ') and abs(float(r.split('=')[1]) - t) < 1e-6)
    for r in z[i + 1:]:
        if r.startswith('##ZV t = '):
            break
        f = r.split('\t')
        if f[0] == 'ZVF' and f[1] == name:
            return f[4] + '/' + f[5]
    return ''
PRUEFUNGEN.append((_T29A, 'Zustand t = 0,2 s: plastisch, Marke rot', 1.0, 0.0, lambda z: 1.0 if zv_feder_zustand(z, 0.2, '1 Ma') == 'plastisch/plastisch' else 0.0))
PRUEFUNGEN.append((_T29A, 'Zustand t = 1,0 s: elastisch, keine Marke', 1.0, 0.0, lambda z: 1.0 if zv_feder_zustand(z, 1.0, '1 Ma') == 'elastisch/-' else 0.0))
PRUEFUNGEN.append((_T29A, 'Kurvenkasten t = 0,2 s: Federwerte', 40.0, 1e-6, lambda z: zv_kasten(z, 0.2, r'1 Ma: s = [-0-9.,]+ mrad, F = ([-0-9.,]+) kNm, plastisch')))
PRUEFUNGEN.append((_T29A, 'PDF: E_hyst [kNm]', 0.41723, 0.003, lambda z: pdf_wert(z, 'Nichtlineare Federn im Zeitverlauf', ('1', 'Ma', 'Fuss', 's'), 10)))
PRUEFUNGEN.append((_T29A, 'PDF: Federverdrehung max [mrad]', 10.8305, 0.003, lambda z: pdf_wert(z, 'Nichtlineare Federn im Zeitverlauf', ('1', 'Ma', 'Fuss', 's'), 5)))


# T30: Bauzustände (Stufe 6a), Handrechnung siehe modelle.py
for _m, _ma, _wc in (('t30a_bau_stiel_riegel_soll', 700.0, 223.40), ('t30a2_bau_stiel_riegel_ohne_versatz', 700.0, 225.06),
                     ('t30a3_bau_stiel_riegel_lage', 702.22, 227.29)):
    PRUEFUNGEN.append((_m, 'K2: M_A [kNm]', -_ma, 0.01, lambda z: tabellenwert(z, 2, 'Lagerreaktionen', '1', 3)))
    PRUEFUNGEN.append((_m, 'K2: w_C [mm]', _wc, 0.01, lambda z: tabellenwert(z, 2, 'Knotenverformungen', '3', 2)))
for _m, _soll in (('t30a_bau_stiel_riegel_soll', 50.0), ('t30a3_bau_stiel_riegel_lage', 94.81)):
    PRUEFUNGEN.append((_m, 'K2: u_C [mm]', _soll, 0.01, lambda z: tabellenwert(z, 2, 'Knotenverformungen', '3', 1)))
_T30B = 't30b_bau_kragarm_fachwerkstab'
for _k, _n, _ma in ((2, -3.077, 67.69), (3, -6.154, 55.38)):
    PRUEFUNGEN.append((_T30B, f'K{_k}: N Fachwerkstab [kN]', _n, 0.01, lambda z, k=_k: tabellenwert(z, k, 'Stabendkräfte', '2', 1)))
    PRUEFUNGEN.append((_T30B, f'K{_k}: M_A [kNm]', -_ma, 0.02, lambda z, k=_k: tabellenwert(z, k, 'Lagerreaktionen', '1', 3)))
# t30c: Rahmig (Poster 2015) 96 / 365 / 259 kN nach 9 Bauphasen; K10 Endsystem auf einmal
for _k, _werte in ((9, (96.04, 364.53, 259.43)), (10, (158.79, 284.10, 277.11))):
    for _kn, _soll in zip(('1', '2', '3'), _werte):
        PRUEFUNGEN.append(('t30c_bau_rahmig_9_geschosse', f'K{_k}: Az Fuß {_kn} [kN]', _soll, 0.05,
                           lambda z, k=_k, kn=_kn: tabellenwert(z, k, 'Lagerreaktionen', kn, 2)))

# t30c: Verschiebung der rechten Ecke (Knoten 3i+3 im Geschoss i) als Betrag sqrt(u² + w²) wie im Poster (Bild
#       „Baufortschrittsmethoden im direkten Vergleich“, Knoten 6, aus dem Bild abgelesen, ± 0,05 mm)
def t30c_ecke(z, k, geschoss):
    kn = str(3 * geschoss + 3)
    return math.hypot(tabellenwert(z, k, 'Knotenverformungen', kn, 1), tabellenwert(z, k, 'Knotenverformungen', kn, 2))
for _k, _text, _werte in ((9, 'Bauphasen', ((1, 0.65), (3, 2.00), (5, 3.70), (7, 4.33), (8, 3.73), (9, 2.30))),
                          (10, 'Gesamtsystem', ((1, 0.68), (5, 4.93), (7, 8.45), (9, 12.50)))):
    for _g, _soll in _werte:
        PRUEFUNGEN.append(('t30c_bau_rahmig_9_geschosse', f'K{_k} {_text}: |u| rechte Ecke Geschoss {_g} [mm]', _soll, 0.05,
                           lambda z, k=_k, g=_g: t30c_ecke(z, k, g)))

# t30d–f: Gelenke schließen/öffnen, Sprieße, Lager setzen/entfernen (Stufe 6a, Schritt 2), Handrechnung in modelle.py
_T30_2 = (('t30d_bau_gelenk_schliessen', ((2, 'Stabendkräfte', '1', 6, -45.0), (2, 'Lagerreaktionen', '2', 2, 135.0),
                                         (3, 'Stabendkräfte', '1', 6, -90.0), (3, 'Lagerreaktionen', '2', 2, 150.0))),
          ('t30d2_bau_gelenk_oeffnen', ((1, 'Stabendkräfte', '1', 6, -45.0), (1, 'Lagerreaktionen', '2', 2, 75.0),
                                       (2, 'Stabendkräfte', '1', 6, 0.0), (2, 'Lagerreaktionen', '2', 2, 120.0))),
          ('t30e_bau_spriesse', ((1, 'Stabendkräfte', '2', 1, -3.077), (1, 'Lagerreaktionen', '1', 3, -27.69),
                                (2, 'Lagerreaktionen', '1', 3, -40.0), (2, 'Knotenverformungen', '2', 2, 4.444))),
          ('t30f_bau_lager_setzen_entfernen', ((1, 'Lagerreaktionen', '2', 2, 0.0), (1, 'Knotenverformungen', '2', 2, 4.444),
                                              (2, 'Lagerreaktionen', '2', 2, 10.0), (2, 'Lagerreaktionen', '1', 3, -40.0),
                                              (2, 'Knotenverformungen', '2', 2, 4.444), (3, 'Lagerreaktionen', '1', 3, -80.0),
                                              (3, 'Knotenverformungen', '2', 2, 8.889), (4, 'Lagerreaktionen', '1', 3, -80.0))))
for _m, _liste in _T30_2:
    for _k, _tab, _z, _sp, _soll in _liste:
        PRUEFUNGEN.append((_m, f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, 0.01,
                           lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))

# t30j: Gelenk schließen nach vorgegebener Verdrehung am Gelenkende (spannungslos), Handrechnung in modelle.py
for _k, _tab, _z, _sp, _soll in ((1, 'Stabendkräfte', '1', 3, 0.0), (1, 'Lagerreaktionen', '2', 2, 0.0),
                                 (2, 'Stabendkräfte', '1', 3, -45.0), (2, 'Lagerreaktionen', '2', 2, 22.5),
                                 (2, 'Lagerreaktionen', '1', 2, 37.5)):
    PRUEFUNGEN.append(('t30j_bau_gelenk_knotenverformung', f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, 0.01,
                       lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))

# t30g: lineare Überlagerung einer Kombination mit Ausgangszustand im Bauablauf (Stufe 6c), Handrechnung in modelle.py
for _k, _tab, _z, _sp, _soll in ((4, 'Stabendkräfte', '1', 6, -67.5), (4, 'Lagerreaktionen', '2', 2, 172.5),
                                 (3, 'Stabendkräfte', '1', 6, -90.0)):
    PRUEFUNGEN.append(('t30g_bau_linear_ueberlagert', f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, 0.01,
                       lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))
PRUEFUNGEN.append(('t30g_bau_linear_ueberlagert', 'Hinweis „Linear überlagert“ im Protokoll', 1.0, 0.0,
                   lambda z: 1.0 if any('Linear überlagert: Zustand am Ende von Bauphase 2' in r for r in z) else 0.0))

# t30h: Faktor auf den Bauablauf (Stufe 6c), Handrechnung in modelle.py
for _k, _tab, _z, _sp, _soll in ((4, 'Stabendkräfte', '1', 6, -94.5), (4, 'Lagerreaktionen', '2', 2, 238.5),
                                 (5, 'Stabendkräfte', '1', 6, -60.75), (5, 'Lagerreaktionen', '2', 2, 182.25),
                                 (6, 'Stabendkräfte', '1', 6, -67.5), (3, 'Stabendkräfte', '1', 6, -90.0)):
    PRUEFUNGEN.append(('t30h_bau_faktor', f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, 0.01,
                       lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))
PRUEFUNGEN.append(('t30h_bau_faktor', 'Hinweis „Lasten des Bauablaufs mit Faktor 1,35“ (K1 und K2)', 2.0, 0.0,
                   lambda z: float(sum('Lasten des Bauablaufs mit Faktor 1,35' in r for r in z))))

# t30 Schritt 3: Grafik je Bauphase (apptest.bau_grafik): Status je Stab (0 aktiv, 1 noch nicht eingebaut,
# 2 ausgebaut), Moment Anfang/Ende, größte Verschiebung [mm], Lager (gesetzt/fehlt, Ax Az My), gesamt oder Zuwachs
def bau_block(z, k, zuwachs):
    kopf = f'##BAU K{k} ' + ('Zuwachs' if zuwachs else 'gesamt')
    i = z.index(kopf) if kopf in z else next(i for i, r in enumerate(z) if r.strip() == kopf)
    erg = []
    for r in z[i + 1:]:
        if r.startswith('##') or not r.startswith('BAU'):
            break
        erg.append(r.split('\t'))
    return erg
def bau_stab(z, k, zw, st, sp):
    r = [r for r in bau_block(z, k, zw) if r[0] == 'BAUS' and r[1] == str(st)][0]
    return float(r[sp]) if r[sp] != '-' else float('nan')
def bau_lager(z, k, zw, kn, j):
    r = [r for r in bau_block(z, k, zw) if r[0] == 'BAUL' and r[1].startswith(f'{kn}:')][0][1].split()
    return (1.0 if r[1] == 'gesetzt' else 0.0) if j < 0 else float(r[2 + j])
_T30_3 = (
    ('t30b_bau_kragarm_fachwerkstab', ((1, False, 'S', 2, 2, 1.0), (2, True, 'S', 1, 3, -27.68), (2, True, 'S', 1, 5, 3.076),
                                       (2, True, 'S', 2, 5, 3.076), (2, True, 'L', 3, 1, 3.08))),
    ('t30d2_bau_gelenk_oeffnen', ((2, False, 'S', 1, 4, 0.0), (2, True, 'S', 1, 4, 45.0), (2, True, 'L', 2, 1, 45.0))),
    ('t30d_bau_gelenk_schliessen', ((2, True, 'S', 1, 4, -45.0), (2, True, 'L', 2, 1, 75.0))),
    ('t30e_bau_spriesse', ((1, False, 'S', 2, 2, 0.0), (2, False, 'S', 2, 2, 2.0), (2, True, 'S', 1, 3, -12.31),
                           (2, True, 'S', 1, 5, 1.368))),
    ('t30f_bau_lager_setzen_entfernen', ((1, False, 'L', 2, -1, 0.0), (2, True, 'L', 2, -1, 1.0), (2, True, 'L', 2, 1, 10.0),
                                         (2, True, 'S', 1, 5, 0.0), (3, False, 'L', 2, -1, 0.0))))
for _m, _liste in _T30_3:
    for _k, _zw, _art, _nr, _sp, _soll in _liste:
        _text = f'Grafik K{_k} {"Zuwachs" if _zw else "gesamt"}: ' + (f'Stab {_nr} Spalte {_sp}' if _art == 'S' else f'Lager {_nr} ' + ('gesetzt' if _sp < 0 else f'Kraft {_sp}'))
        PRUEFUNGEN.append((_m, _text, _soll, 0.01,
                           (lambda z, k=_k, zw=_zw, nr=_nr, sp=_sp: bau_stab(z, k, zw, nr, sp)) if _art == 'S'
                           else (lambda z, k=_k, zw=_zw, nr=_nr, sp=_sp: bau_lager(z, k, zw, nr, sp))))

def pdf_teil(z):
    return z[z.index('=====PDF=====') + 1:] if '=====PDF=====' in z else []
def pdf_vor_huelle(z):
    # PDF bis zur ersten Umhüllenden (Stufe 6d), die die Elemente noch einmal auflistet
    p = pdf_teil(z)
    i = next((j for j, r in enumerate(p) if r.strip().startswith('Umhüllende:')), len(p))
    return p[:i]
PRUEFUNGEN.append(('t30e_bau_spriesse', 'PDF: Systemtext der Bauphase', 1.0, 0.0,
                   lambda z: 1.0 if any('System der Bauphase: ausgebaut: Stäbe 2' in r for r in pdf_teil(z)) else 0.0))
PRUEFUNGEN.append(('t30e_bau_spriesse', 'PDF: Schnittgrößen Element 2 nur in K1', 1.0, 0.0,
                   lambda z: float(sum(1 for r in pdf_vor_huelle(z) if r.strip() == 'Element 2'))))


# t34: Umhüllende über Kombinationen (Stufe 6d), Handrechnung: M = p L²/8, A = p L/2, σ = M / W mit
# W = I / (h/2) = 160000 / 20 = 8000 cm³; K1 p = 21 kN/m, K2 p = 10 kN/m, K3 p = 13,5 kN/m
def huelle_teil(zeilen, name):
    """Zeilen ab der Überschrift '## Umhüllende: name (K1, …)'"""
    kopf = next((x.strip() for x in zeilen if x.strip().startswith('## Umhüllende: ' + name + ' (')), None)
    return ab_ueberschrift(zeilen, kopf) if kopf else []


def huelle(zeilen, name, zeile, spalte):
    """Wert und maßgebende Kombination aus der Tabelle der Umhüllenden name, Element 1"""
    t = tabelle(huelle_teil(zeilen, name), None, 1)
    zelle = [r for r in t if r[0].strip() == zeile][0][spalte].strip()
    m = re.match(r'([-\d.,]+)\s*(?:\((\w+)\))?', zelle)
    return zahl(m.group(1)), m.group(2) or ''


_U = 't34a_umhuellende_einfeldtraeger'
for _name, _zeile, _sp, _soll, _k, _text in (
        ('alle Kombinationen', '5,00', 5, 262.5, 'K1', 'max M Feldmitte = 21·100/8'),
        ('alle Kombinationen', '5,00', 6, 125.0, 'K2', 'min M Feldmitte = 10·100/8'),
        ('alle Kombinationen', '0,00', 3, 105.0, 'K1', 'max V am Auflager = 21·5'),
        ('alle Kombinationen', '0,00', 4, 50.0, 'K2', 'min V am Auflager = 10·5'),
        ('alle Kombinationen', '10,00', 4, -105.0, 'K1', 'min V am Endauflager'),
        ('alle Kombinationen', '5,00', 9, 32.8125, 'K1', 'max σu Feldmitte = 262,5/8000 cm³'),
        ('alle Kombinationen', '5,00', 8, -32.8125, 'K1', 'min σo Feldmitte'),
        ('GZT', '5,00', 6, 168.75, 'K3', 'GZT (K1, K3): min M Feldmitte = 13,5·100/8'),
        ('GZT', '5,00', 5, 262.5, 'K1', 'GZT: max M Feldmitte')):
    PRUEFUNGEN.append((_U, f'Umhüllende {_text} [Wert]', _soll, 0.01,
                       lambda z, n=_name, ze=_zeile, sp=_sp: huelle(z, n, ze, sp)[0]))
    PRUEFUNGEN.append((_U, f'Umhüllende {_text} [maßgebend {_k}]', 1.0, 0.0,
                       lambda z, n=_name, ze=_zeile, sp=_sp, k=_k: 1.0 if huelle(z, n, ze, sp)[1] == k else 0.0))
for _name, _zeile, _soll, _k, _text in (('alle Kombinationen', 2, 105.0, 'K1', 'max'), ('alle Kombinationen', 3, 50.0, 'K2', 'min'),
                                         ('GZT', 3, 67.5, 'K3', 'min')):
    PRUEFUNGEN.append((_U, f'Umhüllende {_name}: {_text} Az Knoten 1 [kN]', _soll, 0.01,
                       lambda z, n=_name, sp=_zeile: zahl([r for r in tabelle(huelle_teil(z, n), 'Lagerreaktionen')
                                                          if r[0].strip() == '1' and 'Az' in r[1]][0][sp].split('(')[0])))
PRUEFUNGEN.append((_U, 'ungültige Umhüllende (K4) nicht ausgegeben', 0.0, 0.0,
                   lambda z: float(sum(1 for x in z if x.strip().startswith('## Umhüllende: falsch')))))
PRUEFUNGEN.append((_U, 'PDF: Umhüllende GZT', 1.0, 0.0,
                   lambda z: 1.0 if any(r.strip() == 'Umhüllende: GZT (K1, K3)' for r in pdf_teil(z)) else 0.0))


# t31: Kriechen und Schwinden nach EC 2 (Stufe 6b), Sollwerte aus nachrechnung/t31_nachrechnung.py
_T31 = (('t31a_kriechen_einfeldtraeger', ((1, 'Knotenverformungen', '3', 2, 50.664, 0.01), (2, 'Knotenverformungen', '3', 2, 50.664, 0.01),
                                          (3, 'Knotenverformungen', '3', 2, 11.405, 0.01))),
        ('t31a2_kriechen_einfeldtraeger_gleichlast', ((1, 'Element 1', '4,50', 5, 23.749, 0.01), (3, 'Element 1', '4,50', 5, 5.346, 0.01))),
        ('t31b_kriechen_schwinden_stuetze', ((1, 'Knotenverformungen', '2', 2, 3.9817, 0.01), (1, 'Knotenverformungen', '4', 2, 4.1990, 0.01))),
        ('t31c_kriechen_rueckkriechen', ((1, 'Knotenverformungen', '2', 2, 4.2916, 0.01), (2, 'Knotenverformungen', '2', 2, 1.7252, 0.01),
                                         (2, 'Stabendkräfte', '1', 1, 0.0, 0.01))),
        ('t31c2_kriechen_relaxation', ((1, 'Stabendkräfte', '1', 1, -1000.0, 0.01), (2, 'Stabendkräfte', '1', 1, -124.49, 0.6))),
        # Vergleich mit Masterarbeit 5.1 (Excel -68,5 / 76,0, SOFiSTiK -69,0 kNm), Einguss geschlossen
        ('t31d_kriechen_zweifeldtraeger_systemwechsel', ((1, 'Stabendkräfte', '1.2', 6, 29.0, 0.01), (2, 'Stabendkräfte', '1.4', 6, -68.5, 0.8),
                                                         (2, 'Stabendkräfte', '2.3', 6, 76.0, 0.8), (3, 'Stabendkräfte', '1.4', 6, -85.75, 0.01))),
        ('t31a3_kriechen_e_t', ((1, 'Knotenverformungen', '3', 2, 51.25, 0.01), (2, 'Knotenverformungen', '3', 2, 11.995, 0.01))),
        # Masterarbeit 5.2, Bemessungswerte am Stützenfuß (Lagerkraft Az): SOFiSTiK je Bauphase (mit E(t)) 133,4 / 268,7 / 406,7
        # außen, 438,8 / 873,6 / 1303,0 innen; Ende außen 951,9 (SOFiSTiK) bzw. 949 (Excel), innen mit Kriechen 2877,3 (SOFiSTiK)
        ('t31e2_kriechen_zweifeldrahmen_e_t', ((1, 'Lagerreaktionen', '1', 2, 133.4, 0.2), (2, 'Lagerreaktionen', '1', 2, 268.7, 0.2),
                                               (3, 'Lagerreaktionen', '1', 2, 406.7, 0.2), (1, 'Lagerreaktionen', '2', 2, 438.8, 0.2),
                                               (2, 'Lagerreaktionen', '2', 2, 873.6, 0.2), (3, 'Lagerreaktionen', '2', 2, 1303.0, 0.2),
                                               (5, 'Lagerreaktionen', '1', 2, 949.0, 5.0), (5, 'Lagerreaktionen', '2', 2, 2877.3, 12.0))),
        ('t31e_kriechen_zweifeldrahmen', ((1, 'Lagerreaktionen', '1', 2, 133.29, 0.01), (5, 'Lagerreaktionen', '1', 2, 947.30, 0.01))),
        # Fachwerkstäbe: dieselben Sollwerte wie t31b und t31c2
        ('t31f_kriechen_fachwerkstuetze', ((1, 'Knotenverformungen', '2', 2, 3.9817, 0.01), (1, 'Knotenverformungen', '4', 2, 4.1990, 0.01))),
        ('t31f2_kriechen_fachwerk_relaxation', ((1, 'Lagerreaktionen', '1', 2, 1000.0, 0.01), (2, 'Lagerreaktionen', '2', 2, -124.49, 0.6))),
        # Stufe 6c: bis t = ∞ (β_c = β_ds = 1)
        ('t31g_kriechen_bis_unendlich', ((1, 'Knotenverformungen', '2', 2, 50.972, 0.01), (2, 'Knotenverformungen', '2', 2, 50.972, 0.01),
                                         (1, 'Knotenverformungen', '5', 2, 4.0005, 0.01), (1, 'Knotenverformungen', '7', 2, 4.2178, 0.01))),
        ('t31g2_kriechen_bauablauf_bis_unendlich', ((1, 'Knotenverformungen', '2', 2, 4.2916, 0.01), (2, 'Knotenverformungen', '2', 2, 1.7371, 0.01),
                                                    (3, 'Knotenverformungen', '2', 2, 5.7680, 0.01))))
for _m, _liste in _T31:
    for _k, _tab, _z, _sp, _soll, _tol in _liste:
        PRUEFUNGEN.append((_m, f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, _tol,
                           lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))

PRUEFUNGEN.append(('t31c_kriechen_rueckkriechen', 'PDF: Zeit-Verformungs-Kurve', 1.0, 0.0,
                   lambda z: 1.0 if any('logarithmisch' in r for r in pdf_teil(z)) else 0.0))
PRUEFUNGEN.append(('t31c_kriechen_rueckkriechen', 'PDF: Zeitpunkt in der Systemzeile', 1.0, 0.0,
                   lambda z: 1.0 if any('t = 18.250 Tage' in r for r in pdf_teil(z)) else 0.0))
PRUEFUNGEN.append(('t31g2_kriechen_bauablauf_bis_unendlich', 'PDF: t = ∞ in der Systemzeile', 1.0, 0.0,
                   lambda z: 1.0 if any('t = ∞' in r for r in pdf_teil(z)) else 0.0))


# t30i/t30i2/t31h: zweistöckiger Rahmen aus dem Tutorial Bauzustände, Beispiel 3 (Kommentar in modelle.py). Interne
# Nummern: B1 … B6 = K1 … K6, „alles auf einmal“ = K7, t31h „t = ∞“ = K8. B3 nach der Rahmenformel (13,5 / -27,0 kNm,
# App mit Längs- und Schubverformung 13,45 / -26,95), sonst Werte der App (Tutorial); Symmetrie des Erdgeschosses
# (Fehler beim Laden des gesicherten Zustands, behoben in b7d0666: vorher in B6 Az = 179,95 / 180,05 kN)
def sym_eg(z, k, el_r):
    return tabellenwert(z, k, 'Stabendkräfte', '3', 3) - tabellenwert(z, k, 'Stabendkräfte', str(el_r), 6)
def sym_fuss(z, k):
    return tabellenwert(z, k, 'Lagerreaktionen', '1', 3) + tabellenwert(z, k, 'Lagerreaktionen', '2', 3)
def sym_og(z, k, el_m):
    # Querkraft in Riegelmitte des OG (Ende des Stabes el_m): 0 bei Symmetrie. Die neuen Knoten des OG-Riegels liegen
    # beim Einbau „folgt“ zwischen den verschobenen Stielköpfen (interpoliert); folgten sie nur dem linken Stielkopf,
    # wäre der rechte Teil kürzer und trüge weniger (vorher -0,10 kN)
    return tabellenwert(z, k, 'Stabendkräfte', str(el_m), 5)
def sym_az(z, k):
    return tabellenwert(z, k, 'Lagerreaktionen', '1', 2) - tabellenwert(z, k, 'Lagerreaktionen', '2', 2)
for _m, _el_r, _liste in (
        ('t30i_bau_rahmen_zweistoeckig', 4, ((3, 'Stabendkräfte', '1', 3, 13.5, 0.06), (3, 'Stabendkräfte', '3', 3, -27.0, 0.06),
                                             (3, 'Stabendkräfte', '3', 6, 108.0, 0.06), (4, 'Stabendkräfte', '3', 6, 251.53, 0.02),
                                             (4, 'Lagerreaktionen', '1', 3, 26.05, 0.02), (6, 'Stabendkräfte', '3', 6, 113.52, 0.02),
                                             (6, 'Stabendkräfte', '3', 3, -21.48, 0.02), (6, 'Stabendkräfte', '7', 6, 116.10, 0.02),
                                             (6, 'Stabendkräfte', '7', 3, -18.58, 0.02), (7, 'Stabendkräfte', '3', 6, 86.96, 0.02),
                                             (7, 'Stabendkräfte', '7', 6, 101.82, 0.02))),
        ('t30i2_bau_rahmen_drei_stuetzen', 6, ((3, 'Stabendkräfte', '4', 6, 108.04, 0.02), (4, 'Stabendkräfte', '4', 6, 221.15, 0.02),
                                               (4, 'Stabendkräfte', '3', 3, -53.67, 0.02), (6, 'Stabendkräfte', '4', 6, 114.25, 0.02),
                                               (6, 'Stabendkräfte', '10', 6, 116.50, 0.02))),
        ('t31h_kriechen_rahmen_drei_stuetzen', 6, ((4, 'Stabendkräfte', '4', 6, 220.85, 0.05), (5, 'Stabendkräfte', '4', 6, 217.04, 0.05),
                                                   (5, 'Stabendkräfte', '9', 3, -2.00, 0.05), (6, 'Stabendkräfte', '4', 6, 110.14, 0.05),
                                                   (8, 'Stabendkräfte', '4', 6, 91.30, 0.05), (8, 'Stabendkräfte', '3', 3, -43.70, 0.05),
                                                   (8, 'Stabendkräfte', '10', 6, 103.81, 0.05), (8, 'Knotenverformungen', '6', 2, 8.55, 0.03)))):
    for _k, _tab, _z, _sp, _soll, _tol in _liste:
        PRUEFUNGEN.append((_m, f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, _tol,
                           lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))
    for _k in sorted({l[0] for l in _liste if l[0] >= 3}):
        PRUEFUNGEN.append((_m, f'K{_k}: Symmetrie EG-Riegel Ecke links - rechts', 0.0, 0.011, lambda z, k=_k, e=_el_r: sym_eg(z, k, e)))
        PRUEFUNGEN.append((_m, f'K{_k}: Symmetrie Fußmomente', 0.0, 0.011, lambda z, k=_k: sym_fuss(z, k)))
        PRUEFUNGEN.append((_m, f'K{_k}: Symmetrie Auflagerkräfte Az', 0.0, 0.011, lambda z, k=_k: sym_az(z, k)))
        if _k == 6:
            PRUEFUNGEN.append((_m, f'K{_k}: Symmetrie OG-Riegel, Querkraft in Feldmitte', 0.0, 0.011,
                               lambda z, k=_k, e=(7 if _el_r == 4 else 10): sym_og(z, k, e)))


# t32: Zeitverlauf am Ende einer Kette mit Bauphasen bzw. Kriechen (Stufe 6b): Dynamik mit dem System am Ende der
#      Kette; Sprung ohne Dämpfung: max = statisch + 2 F/k bei t = π/ω (Kommentare in modelle.py)
_KV = 'Extremwerte der Knotenverschiebungen'
for _m, _liste in (
        ('t32a_zv_bau_spriesse', ((_KV, ('2', 'w [mm]'), 'stat.', 4.4444, 0.0006), (_KV, ('2', 'w [mm]'), 'max', 13.3331, 0.0015),
                                  (_KV, ('2', 'w [mm]'), 't [s]', 0.209, 0.0006),
                                  ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'stat.', -40.0, 0.006),
                                  ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'min', -120.0, 0.006))),
        ('t32b_zv_bau_lager_entfernt', ((_KV, ('2', 'w [mm]'), 'stat.', 1.3889, 0.0006), (_KV, ('2', 'w [mm]'), 'max', 2.5, 0.0015),
                                        (_KV, ('2', 'w [mm]'), 't [s]', 0.0740, 0.0006))),
        ('t32c_zv_kriechen', ((_KV, ('2', 'w [mm]'), 'stat.', 4.2916, 0.0006), (_KV, ('2', 'u [mm]'), 'max', 16.840, 0.006),
                              (_KV, ('2', 'u [mm]'), 't [s]', 0.288, 0.0006))),
        ('t32d_zv_bau_noch_nicht_eingebaut', ((_KV, ('2', 'w [mm]'), 'stat.', 4.4444, 0.0006), (_KV, ('2', 'w [mm]'), 'max', 13.3331, 0.0015),
                                              (_KV, ('2', 'w [mm]'), 't [s]', 0.209, 0.0006)))):
    for _titel, _schl, _sp, _soll, _tol in _liste:
        PRUEFUNGEN.append((_m, f'{_titel} {_schl[0]} {_schl[1]}: {_sp}', _soll, _tol,
                           lambda z, ti=_titel, sc=_schl, sp=_sp: zv_spalte(z, ti, sc, sp)))
for _m, _text in (('t32a_zv_bau_spriesse', '## Eigenformen und Zeitverlauf mit dem System am Ende der Kette (System der Bauphase: ausgebaut: Stäbe 2)'),
                  ('t32b_zv_bau_lager_entfernt', '## Eigenformen und Zeitverlauf mit dem System am Ende der Kette (System der Bauphase: ohne Lager: Knoten 3)'),
                  ('t32c_zv_kriechen', '## Kriechen und Schwinden bis t = 140 Tage nach Beginn der Kette'),
                  ('t32d_zv_bau_noch_nicht_eingebaut', '## Eigenformen und Zeitverlauf mit dem System am Ende der Kette (System der Bauphase: noch nicht eingebaut: Stäbe 2)')):
    PRUEFUNGEN.append((_m, 'Text: ' + _text[3:40] + ' …', 1.0, 0.0, lambda z, t=_text: 1.0 if t in z else 0.0))
PRUEFUNGEN.append(('t32a_zv_bau_spriesse', 'PDF: Ausgangszustand nichtlinear mit System am Ende der Kette', 1.0, 0.0,
                   lambda z: 1.0 if any('Ausgangszustand: Bauablauf, Ende der Bauphase 2 (statisch, nichtlinear)' in r for r in pdf_zeilen(z)) else 0.0))


# t33: Knoten nur mit Fachwerkstäben, Verdrehung festgehalten (Kommentar in modelle.py)
for _m, _k in (('t33a_fw_knoten_drehung', None), ('t33b_fw_knoten_drehung_nl', 1)):
    if _k is None:
        PRUEFUNGEN.append((_m, 'Knoten 3: u [mm]', 0.9428, 0.006, lambda z: zahl(tabelle(z, 'Knotenverformungen')[2][1])))
        PRUEFUNGEN.append((_m, 'Element 3: N [kN]', 14.142, 0.006, lambda z: zahl(tabelle(z, 'Stabendkräfte')[2][1])))
    else:
        PRUEFUNGEN.append((_m, 'K1: Knoten 3: u [mm]', 0.9428, 0.006, lambda z: tabellenwert(z, 1, 'Knotenverformungen', '3', 1)))
        PRUEFUNGEN.append((_m, 'K1: Element 3: N [kN]', 14.142, 0.006, lambda z: tabellenwert(z, 1, 'Stabendkräfte', '3', 1)))

# t35: Schichtenstab Stufe 1 (linear, Th. I. O.), Rechteck 30/60, Ec = 33000 MN/m²: EI = 3,3e7 · 0,0054 = 178200 kNm².
# a–d: q = 10 + 4,5 (Eigengewicht) = 14,5 kN/m, L = 6 m: M = q L²/8 = 65,25, w = 5 q L⁴/(384 EI) = 1,373 mm.
# c: ideell mit (Es − Ec) As, As = 10 cm² bei z = 55 cm: z_s = 30,684 cm, I_i = 570764 cm⁴ → w = 1,299 mm.
# d: Zulage 5 cm² von 2 bis 4 m, Bezugsachse aus der durchgehenden Bewehrung; mit N = 0 wirkt EI − ES²/EA,
#    w = ∫ M M̄ / (EI − ES²/EA) dx = 1,278 mm (numerisch). b: Bezug Oberkante, u(L) = −∫ M dx · 0,3 m / EI = −0,439 mm.
def sg_element(zeilen, el, x):
    for r in tabelle(zeilen, None, element=el):
        if abs(zahl(r[0]) - x) < 1e-6:
            return [zahl(v) for v in r[:7]]
    return None


for _name, _text, _soll, _tol, _f in (
        ('t35a_schicht_einfeldtraeger', 'M Feldmitte [kNm]', 65.25, 0.01, lambda z: zeile_bei(schnittgroessen(z), 3.0)[3]),
        ('t35a_schicht_einfeldtraeger', 'w Feldmitte [mm]', 1.373, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35a_schicht_einfeldtraeger', 'w bei x = 1,2 m [mm] (5. Grad)', 14.5 * 1.2 * (216 - 2 * 6 * 1.44 + 1.2 ** 3) / 24 / 178200 * 1000,
         0.002, lambda z: zeile_bei(schnittgroessen(z), 1.2)[5]),
        ('t35b_schicht_bezug_oben', 'w Feldmitte [mm]', 1.373, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35b_schicht_bezug_oben', 'N Feldmitte [kN]', 0.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 3.0)[1]),
        ('t35b_schicht_bezug_oben', 'u Oberkante bei x = 6 m [mm]', -0.439, 0.002, lambda z: zeile_bei(schnittgroessen(z), 6.0)[4]),
        ('t35c_schicht_bewehrung', 'w Feldmitte ideell [mm]', 1.299, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35d_schicht_zulage', 'M Feldmitte, Element 1.2 [kNm]', 65.25, 0.01, lambda z: sg_element(z, '1.2', 1.0)[3]),
        ('t35d_schicht_zulage', 'w Feldmitte, Element 1.2 [mm]', 1.278, 0.002, lambda z: sg_element(z, '1.2', 1.0)[5]),
        ('t35d_schicht_zulage', 'Anzahl Teilelemente (Teilung an der Zulage)', 3.0, 0.0,
         lambda z: float(sum(1 for r in tabelle(z, 'Stabelemente') if r[0].startswith('1.')))),
        ('t35e_schicht_kragarm', 'w Kragarmende [mm]', 50 * 27 / 3 / 178200 * 1000, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35e_schicht_kragarm', 'M Einspannung [kNm]', -150.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]),
        ('t35f_schicht_temperatur', 'w Feldmitte = α ΔT L²/(8 h) [mm]', 1.5, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35f_schicht_temperatur', 'u bei x = 6 m = α T_m L [mm]', 0.6, 0.002, lambda z: zeile_bei(schnittgroessen(z), 6.0)[4]),
        ('t35f_schicht_temperatur', 'M Feldmitte (statisch bestimmt) [kNm]', 0.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 3.0)[3]),
        ('t35g_schicht_eingespannt', 'M Einspannung = −q L²/12 [kNm]', -30.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]),
        ('t35g_schicht_eingespannt', 'M Feldmitte = q L²/24 [kNm]', 15.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 3.0)[3])):
    PRUEFUNGEN.append((_name, 'Schichtenstab: ' + _text, _soll, _tol, _f))
# t35i–l: Voute, Kragarm P = 50 kN, L = 3 m, w = ∫ P (L − x)² / EI_s(x) dx mit Simpson (20000 Abschnitte) über das linear
# interpolierte Polygon: Rechteck h 60 → 30 cm 4,130 mm, Plattenbalken h 100 → 60 cm 0,415 mm. Umgekehrt eingegebene
# Stäbe laufen vom freien Ende zur Einspannung, lokales z nach oben (gestrichelte Faser oben, der Plattenbalken liegt dann physikalisch unten, für EI_s ohne Bedeutung):
# w(x = 0) = −w_Ende, M(L) = +150 kNm.
for _name, _soll, _umg in (('t35i_schicht_voute', 4.130, False), ('t35j_schicht_voute_umgekehrt', 4.130, True),
                           ('t35k_schicht_voute_t', 0.415, False), ('t35l_schicht_voute_t_umgekehrt', 0.415, True)):
    _xe, _xm, _vz = (0.0, 3.0, -1.0) if _umg else (3.0, 0.0, 1.0)
    PRUEFUNGEN.append((_name, 'Schichtenstab Voute: w freies Ende [mm]', _soll, 0.002,
                       lambda z, x=_xe, v=_vz: v * zeile_bei(schnittgroessen(z), x)[5]))
    PRUEFUNGEN.append((_name, 'Schichtenstab Voute: M Einspannung [kNm]', 150.0 if _umg else -150.0, 0.01,
                       lambda z, x=_xm: zeile_bei(schnittgroessen(z), x)[3]))
# t35m: σ = M z / I_i mit z_s = 30,684 cm, I_i = 570764 cm⁴, M = 65,25 kNm: σo = −3,508, σu = 3,351 N/mm²
for _sp, _soll, _text in ((8, -3.508, 'min σo'), (9, 3.351, 'max σu')):
    PRUEFUNGEN.append(('t35m_schicht_spannungen', f'Schichtenstab: Umhüllende {_text} Feldmitte [N/mm²]', _soll, 0.002,
                       lambda z, sp=_sp: huelle(z, 'alle Kombinationen', '3,00', sp)[0]))
PRUEFUNGEN.append(('t35n_schicht_ohne_querschnitt', 'Schichtenstab ohne normale Querschnitte: M Einspannung [kNm]', -232.75, 0.01,
                   lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]))
PRUEFUNGEN.append(('t35n_schicht_ohne_querschnitt', 'Schichtenstab ohne normale Querschnitte: w Ende [mm]', 9.5 * 7 ** 4 / 8 / 178200 * 1000,
                   0.002, lambda z: zeile_bei(schnittgroessen(z), 7.0)[5]))
# t35o: T = 100 K, Bezugsachse = ideeller Schwerpunkt z_r = 30,684 cm, N_T = Σ E α T A, M_T um z_r (Stahl mit
# Es αs − Ec αc): ε0 = N_T/EA = 1,0065e-3, κ = M_T/EI = 5,164e-5 1/m; u(6) = 6,039 mm, w(3) = κ L²/8 = 0,232 mm;
# σ = E (ε0 + z κ − α T): Beton oben −0,307, unten 0,716 N/mm² (Zug, Stahl dehnt sich mehr), Stahl −36,18 N/mm²
for _name, _text, _soll, _tol, _f in (
        ('t35o_schicht_temperatur_stahl', 'u bei x = 6 m [mm]', 6.039, 0.002, lambda z: zeile_bei(schnittgroessen(z), 6.0)[4]),
        ('t35o_schicht_temperatur_stahl', 'w Feldmitte [mm]', 0.232, 0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t35o_schicht_temperatur_stahl', 'M Feldmitte [kNm]', 0.0, 0.01, lambda z: zeile_bei(schnittgroessen(z), 3.0)[3]),
        ('t35o_schicht_temperatur_stahl', 'Umhüllende min σo (K1) [N/mm²]', -0.307, 0.006, lambda z: huelle(z, 'alle Kombinationen', '3,00', 8)[0]),
        ('t35o_schicht_temperatur_stahl', 'Umhüllende max σu (K1) [N/mm²]', 0.716, 0.006, lambda z: huelle(z, 'alle Kombinationen', '3,00', 9)[0])):
    PRUEFUNGEN.append((_name, 'Schichtenstab: ' + _text, _soll, _tol, _f))
# Tabelle Schichtspannungen (t35c, x = 3 m): Beton oben −3,51, unten 3,35, Stahl n σ(z = 24,3 cm) = 16,85 N/mm²
for _zeile, _soll in (('0,0', -3.51), ('60,0', 3.35), ('55,0', 16.85)):
    PRUEFUNGEN.append(('t35c_schicht_bewehrung', f'Tabelle Schichtspannungen z̄ = {_zeile} cm, x = 3 m [N/mm²]', _soll, 0.006,
                       lambda z, ze=_zeile: zahl([r for r in tabelle(z, 'Schichtspannungen') if r[0].strip() == ze][0][3])))
# PDF (t35m): Tabelle Schichtspannungen für Lastfall 1 und beide Kombinationen, Stahl in Feldmitte 16,85 bzw. 8,42
PRUEFUNGEN.append(('t35m_schicht_spannungen', 'PDF: Anzahl Tabellen Schichtspannungen (LF 1, K1, K2)', 3.0, 0.0,
                   lambda z: float(sum(1 for r in pdf_teil(z) if 'Schichtspannungen' in r))))
PRUEFUNGEN.append(('t35m_schicht_spannungen', 'PDF: Stahlspannung Feldmitte in den Tabellen [N/mm²]', 16.85 + 16.85 + 8.42, 0.02,
                   lambda z: sum(zahl(r.split()[-2]) for r in pdf_teil(z) if 'Stahl unten' in r)))
# t35p: Momentengelenk am Ende, Einspannung links: M(0) = −q L²/8, w(x) = q x² (3 L² − 5 L x + 2 x²)/(48 EI)
PRUEFUNGEN.append(('t35p_schicht_gelenk', 'Schichtenstab mit Momentengelenk: M Einspannung [kNm]', -45.0, 0.01,
                   lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]))
PRUEFUNGEN.append(('t35p_schicht_gelenk', 'Schichtenstab mit Momentengelenk: w Feldmitte [mm]', 10 * 9 * (108 - 90 + 18) / (48 * 178200) * 1000,
                   0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]))
# seit t48 ist die Bettung beim Schichtenstab erlaubt: keine Meldung mehr
PRUEFUNGEN.append(('t35h_schicht_abgewiesen', 'keine Meldung mehr zur Bettung (seit t48 erlaubt)', 0.0, 0.0,
                   lambda z: 1.0 if any('Bettung ist beim Schichtenstab' in x for x in z) else 0.0))
PRUEFUNGEN.append(('t35h_schicht_abgewiesen', 'keine Meldung mehr zu Th. II. O.', 0.0, 0.0,
                   lambda z: 1.0 if any('Theorie II. Ordnung kommt' in x for x in z) else 0.0))

# t38: Schichtenstab Th. II. O. Art A (Stufe 3a), EI = 178200 kNm², P = 10000 kN, k = √(P/EI)
_EI, _P = 178200.0, 10000.0
_k = math.sqrt(_P / _EI)
_EIi = 33000 * 570764e-8 * 1000                          # ideell mit 10 cm² unten (t35c)
_ki = math.sqrt(_P / _EIi)
_ai = math.pi ** 2 * _EIi / (4 * 9 * _P)
def _lager_M(z):
    return zahl(tabelle(z, 'Lagerreaktionen')[0][3])
for _name, _text, _soll, _tol, _f in (
        ('t38a_schicht_th2_euler2', 'Euler 2, Schichtenstab 4, ein Element: α_cr = π² EI/(L² P)', math.pi ** 2 * _EI / 36 / _P, 0.006, alpha_cr_k_1 := (lambda z: alpha_cr_k(z, 1))),
        ('t38b_schicht_th2_euler2_sst1', 'Euler 2, Schichtenstab 1, vier Elemente: α_cr', math.pi ** 2 * _EI / 36 / _P, 0.006, alpha_cr_k_1),
        ('t38b_ts_th2_euler2_timoshenko', 'Euler 2, Timoshenko-Zwilling, vier Elemente: α_cr', math.pi ** 2 * _EI / 36 / _P, 0.006, alpha_cr_k_1),
        ('t38c_schicht_th2_kragstuetze', 'Kragstütze: α_cr = π² EI/(4 L² P)', math.pi ** 2 * _EI / 36 / _P, 0.006, alpha_cr_k_1),
        ('t38c_schicht_th2_kragstuetze', 'Kragstütze: M Fuß = −H tan(kL)/k [kNm]', -50 * math.tan(3 * _k) / _k, 0.01, lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]),
        ('t38c_schicht_th2_kragstuetze', 'Kragstütze: w Kopf = H/P (tan(kL)/k − L) [mm]', 50 / _P * (math.tan(3 * _k) / _k - 3) * 1000, 0.002,
         lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t38d_schicht_th2_gleichlast', 'Gleichlast: M Mitte = q/k² (sec(kL/2) − 1) [kNm]', 20 / _k ** 2 * (1 / math.cos(3 * _k) - 1), 0.01,
         lambda z: zeile_bei(schnittgroessen(z), 3.0)[3]),
        ('t38d_schicht_th2_gleichlast', 'Gleichlast: w Mitte [mm]', (20 / (_k ** 4 * _EI) * (1 / math.cos(3 * _k) - 1) - 20 * 36 / (8 * _k ** 2 * _EI)) * 1000,
         0.002, lambda z: zeile_bei(schnittgroessen(z), 3.0)[5]),
        ('t38e_schicht_th2_vorverformung', 'Vorverformung 20 mm: M Mitte = 8 EI e0/L² (sec(kL/2) − 1) [kNm]', 8 * _EI * 0.02 / 36 * (1 / math.cos(3 * _k) - 1),
         0.01, lambda z: sg_element(z, '1.1', 3.0)[3]),
        ('t38f_schicht_th2_schiefstellung', 'Schiefstellung aus der Eigenform: α_cr ideell', _ai, 0.006, alpha_cr_k_1),
        ('t38f_schicht_th2_schiefstellung', 'Schiefstellung 30 mm: M Fuß = H tan(kL)/k + P e0 α/(α − 1) [kNm]',
         -(50 * math.tan(3 * _ki) / _ki + _P * 0.03 * _ai / (_ai - 1)), 0.15, _lager_M),
        ('t38f_ts_th2_schiefstellung_timoshenko', 'Timoshenko-Zwilling, 8 Elemente: M Fuß [kNm]',
         -(50 * math.tan(3 * _ki) / _ki + _P * 0.03 * _ai / (_ai - 1)), 0.15, _lager_M)):
    PRUEFUNGEN.append((_name, 'Schichtenstab Th. II. O.: ' + _text, _soll, _tol, _f))

# t39: Schichtenstab Dynamik (Stufe 3b), konsistente Massenmatrix aus der Bruttofläche, EI = 178200 kNm², m = 0,45 t/m
_fE = lambda n, L: n * n * math.pi / (2 * L * L) * math.sqrt(178200 / 0.45)
_fL = math.sqrt(33e6 / 2.5) / 24          # Längsschwingung eingespannt–frei, L = 6 m
_fR = lambda n: _fE(n, 6) / math.sqrt(1 + (n * math.pi / 6) ** 2 * 0.03)
_G8 = lambda mL: math.sqrt(8 / math.pi ** 2 * mL)   # Γ bei m_n = 1: effektive Masse 8/π² m L


def _freq(i):
    def f(z):
        fr = frequenzen(z)
        return fr[i] if len(fr) > i else float('nan')
    return f


for _name, _text, _soll, _tol, _f in (
        ('t39a_schicht_dyn_einfeldtraeger', 'ein Element p = 4: f1 = π/(2L²) √(EI/m) [Hz]', _fE(1, 6), 0.01, _freq(0)),
        ('t39a_schicht_dyn_einfeldtraeger', 'ein Element p = 4: f2 Euler [Hz]', _fE(2, 6), 0.006 * _fE(2, 6), _freq(1)),
        ('t39a_schicht_dyn_einfeldtraeger', 'Längsschwingung √(E/ρ)/(4L) [Hz]', _fL, 0.01, _freq(2)),
        ('t39b_schicht_dyn_kragarm', 'Kragarm, ein Element p = 3: f1 = 1,8751²/(2πL²) √(EI/m) [Hz]', 1.8751 ** 2 / (2 * math.pi * 9) * math.sqrt(178200 / 0.45), 0.01, _freq(0)),
        ('t39c_dyn_einfeldtraeger_timoshenko', 'Timoshenko-Zwilling, 8 Elemente: f1 [Hz]', _fE(1, 6), 0.01, _freq(0)),
        ('t39c_dyn_einfeldtraeger_timoshenko', 'Timoshenko-Zwilling, 8 Elemente: f2 [Hz]', _fE(2, 6), 0.006 * _fE(2, 6), _freq(1)),
        ('t39d_schicht_dyn_drehmasse', 'mit Drehträgheit: f1 Rayleigh-Balken [Hz]', _fR(1), 0.01, _freq(0)),
        ('t39d_schicht_dyn_drehmasse', 'mit Drehträgheit: f2 Rayleigh-Balken [Hz]', _fR(2), 0.006 * _fR(2), _freq(1)),
        ('t39d2_schicht_dyn_drehmasse_bezug_oben', 'Bezug und Lager an der Oberkante: f1 Rayleigh-Quotient mit Sinus, '
         'Achse verschiebt sich um e φ(0) [Hz]', _fE(1, 6) / math.sqrt(1 + (math.pi / 6) ** 2 * (0.03 + 2 * 0.09)), 0.08, _freq(0)),
        ('t39a_schicht_dyn_einfeldtraeger', '|Γz| der 1. Eigenform = √(8/π² m L) (Einflussvektor mit Lagern; Vorzeichen frei, '
         'weil alle w-Knotenfreiheitsgrade gehalten sind)', _G8(2.7), 0.0005, lambda z: abs(eigenwert_spalte(z, 1, 'Γz'))),
        ('t39a_schicht_dyn_einfeldtraeger', 'Γx der Längsschwingung = √(8/π² m L)', _G8(2.7), 0.0005, lambda z: eigenwert_spalte(z, 3, 'Γx')),
        ('t39a_schicht_dyn_einfeldtraeger', 'M*z der 1. Eigenform = 8/π² der Gesamtmasse [%]', 800 / math.pi ** 2, 0.01,
         lambda z: eigenwert_spalte(z, 1, 'M*z [%]')),
        ('t39a_schicht_dyn_einfeldtraeger', 'Gesamtmasse Mz = m L [t]', 2.7, 0.0005, lambda z: zv_text(z, r'Gesamtmasse Mx = [0-9,]+ t, Mz = ([0-9,]+) t')),
        ('t39c_dyn_einfeldtraeger_timoshenko', 'Timoshenko-Zwilling: Γz der 1. Eigenform = √(8/π² m L)', _G8(2.7), 0.0005,
         lambda z: eigenwert_spalte(z, 1, 'Γz')),
        ('t39f_schicht_zv_boden_sprung', 'Bodenbeschleunigung 100 m/s² als Sprung: min w Spitze = −2 · 1,566 a/ω1² [mm]',
         -2 * 1.566 * 100 / (2 * math.pi * 1.8751 ** 2 / (2 * math.pi * 9) * math.sqrt(178200 / 0.45)) ** 2 * 1000, 0.01,
         lambda z: zv_text(z, r'min w Knoten 2 = ([-0-9.,]+) mm')),
        ('t39e_schicht_zv_sprung', 'Sprunglast auf Kopfmasse: max w = 2 P L³/(3 EI) [mm]', 2 * 10 * 64 / (3 * 178200) * 1000, 0.002,
         lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')),
        ('t39e_schicht_zv_sprung', 'Sprunglast: Zeitpunkt π/ω [s]', math.pi / math.sqrt(3 * 178200 / 640), 0.0025,
         lambda z: zv_text(z, r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s'))):
    PRUEFUNGEN.append((_name, 'Schichtenstab Dynamik: ' + _text, _soll, _tol, _f))

# t39g: Grafik der Eigenformen am Kragarm L = 6 m, ein Element Schichtenstab 3 (runner.mjs: Zeilen EFG n Element x u w,
#       gezeichnet und unskaliert, dazu ##EFG n max = Maßstab). Biegeform φ(ξ) = cosh βξ − cos βξ − σ (sinh βξ − sin βξ)
def _efg(z, n):
    p = [(float(r[3]), float(r[4]), float(r[5])) for r in (l.split('\t') for l in z if l.startswith('EFG\t')) if r[1] == str(n)]
    if not p:
        raise ValueError('EFG-Zeilen fehlen')
    return p


def _efg_max(z, n):
    for l in z:
        m = re.match(rf'##EFG {n} max = (\S+)', l)
        if m:
            return float(m.group(1))
    raise ValueError('EFG max fehlt')


def _phi_krag(bL, xi):
    s = (math.cosh(bL) + math.cos(bL)) / (math.sinh(bL) + math.sin(bL))
    f = lambda t: math.cosh(bL * t) - math.cos(bL * t) - s * (math.sinh(bL * t) - math.sin(bL * t))
    return f(xi) / f(1.0)


def _efg_mitte(n, k):          # w bzw. u (k = 1) in Stabmitte / am Ende
    def f(z):
        p = _efg(z, n)
        return min(p, key=lambda q: abs(q[0] - 3.0))[k] / p[-1][k]
    return f


def _efg_nullstellen(n):       # Vorzeichenwechsel von w im Stab
    def f(z):
        w = [q[2] for q in _efg(z, n)[1:]]
        return sum(1 for a, b in zip(w, w[1:]) if a * b < 0)
    return f


def _efg_massstab(n):          # größte gezeichnete Verschiebung / Maßstab der Grafik
    def f(z):
        return max(math.hypot(q[1], q[2]) for q in _efg(z, n)) / _efg_max(z, n)
    return f


_t39g = 't39g_schicht_dyn_eigenform_grafik'
for _text, _soll, _tol, _f in (
        ('Eigenform 1: w(L/2)/w(L) Kragarm nach Euler', _phi_krag(1.8751, 0.5), 0.002, _efg_mitte(1, 2)),
        ('Eigenform 2: w(L/2)/w(L) Kragarm nach Euler', _phi_krag(4.6941, 0.5), 0.03, _efg_mitte(2, 2)),
        ('Eigenform 3 (Längsschwingung): u(L/2)/u(L) = sin(π/4)', math.sin(math.pi / 4), 0.002, _efg_mitte(3, 1)),
        ('Eigenform 2: ein Vorzeichenwechsel von w im Stab', 1, 0, _efg_nullstellen(2)),
        ('Eigenform 4: zwei Vorzeichenwechsel von w im Stab', 2, 0, _efg_nullstellen(4)),
        ('Eigenform 1: größte gezeichnete Verschiebung = Maßstab', 1.0, 1e-6, _efg_massstab(1)),
        ('Eigenform 2: größte gezeichnete Verschiebung = Maßstab', 1.0, 1e-6, _efg_massstab(2)),
        ('Eigenform 3: größte gezeichnete Verschiebung = Maßstab', 1.0, 1e-6, _efg_massstab(3)),
        ('Eigenform 4: größte gezeichnete Verschiebung / Maßstab (Abtastung im Stab gröber)', 1.0, 0.05, _efg_massstab(4)),
        ('f2 = 4,6941²/(2πL²) √(EI/m) [Hz]', 4.6941 ** 2 / (2 * math.pi * 36) * math.sqrt(178200 / 0.45), 0.4, _freq(1))):
    PRUEFUNGEN.append((_t39g, 'Schichtenstab Eigenformen in der Grafik: ' + _text, _soll, _tol, _f))

# t36: Hauptspannungen im Schichtenstab (runner.mjs: Zeilen HS Element x k z̄ σx τ σ1 σ2 θ1[°])
def hs_wert(zeilen, x, k, spalte):
    for r in zeilen:
        t = r.split('\t')
        if t[0] == 'HS' and abs(float(t[2]) - x) < 1e-6 and t[3] == str(k):
            return float(t[4 + spalte])
    raise ValueError('HS-Zeile fehlt')


_V0, _A, _I = 43.5, 0.18, 0.3 * 0.6 ** 3 / 12
for _x, _k, _sp, _soll, _text in ((0.0, 1, 2, 1.5 * _V0 / _A / 1000, 'τ Schwerachse x = 0'),
                                  (0.0, 1, 3, 1.5 * _V0 / _A / 1000, 'σ1 Schwerachse x = 0'),
                                  (0.0, 1, 5, 45.0, 'θ1 Schwerachse x = 0 [°]'),
                                  (6.0, 1, 2, -1.5 * _V0 / _A / 1000, 'τ Schwerachse x = 6 m'),
                                  (6.0, 1, 5, -45.0, 'θ1 Schwerachse x = 6 m [°]')):
    PRUEFUNGEN.append(('t36a_schicht_hauptspannungen', 'Hauptspannungen: ' + _text, _soll, 0.001 if _sp != 5 else 0.01,
                       lambda z, x=_x, k=_k, sp=_sp: hs_wert(z, x, k, sp)))
for _k, _zz in enumerate((-0.225, -0.075, 0.075, 0.225), start=1):
    _sx = 41.76 * _zz / _I / 1000
    _tau = 1.5 * 26.1 / _A * (1 - 4 * _zz ** 2 / 0.36) / 1000
    _s1 = _sx / 2 + math.hypot(_sx / 2, _tau)
    for _sp, _soll, _text in ((1, _sx, 'σx'), (2, _tau, 'τ'), (3, _s1, 'σ1'),
                              (5, math.degrees(0.5 * math.atan2(2 * _tau, _sx)), 'θ1 [°]')):
        PRUEFUNGEN.append(('t36a_schicht_hauptspannungen', f'Hauptspannungen x = 1,2 m, z = {_zz:+.3f} m: {_text}', _soll,
                           0.001 if _sp != 5 else 0.05, lambda z, k=_k, sp=_sp: hs_wert(z, 1.2, k, sp)))
PRUEFUNGEN.append(('t36b_schicht_hauptspannungen_bew', 'Hauptspannungen mit Bewehrung: τ = V S_i/(I_i b) halbe Höhe x = 0',
                   43.5 * 30 * 30 * 15.684 / (570764 * 30) * 10, 0.001, lambda z: hs_wert(z, 0.0, 1, 2)))
PRUEFUNGEN.append(('t36c_schicht_hauptspannungen_voute', 'Hauptspannungen Voute: τ = 1,5 (V − M h\'/h)/(b h) Mitte x = 1,5 m',
                   1.5 * (50 - 75 * 0.1 / 0.45) / (0.3 * 0.45) / 1000, 0.001, lambda z: hs_wert(z, 1.5, 1, 2)))

# t37a: Zustand II (Nachlauf). Querschnitt 30/60, C30/37 (Werte wie im Modell), 10 cm² B500B bei d = 55 cm, unabhängig
# gelöst: 6000 Streifen, Newton mit Differenzenquotienten; Beton EC 2 3.1.5 auf Druck, Zug bis f_ctm, dann 0
_C = {"fcm": 38.0, "fctm": 2.9, "Ecm": 33000.0, "eps_c1": 2.2e-3, "eps_cu1": 3.5e-3}
_AST = None                           # abfallender Ast (a, b, c, ε_e) oder None: Beton fällt nach dem Reißen aus
def _ast(ee, se=0.0):                 # σ = a/ε² + b ε + c: σ(ε_r) = f_ctm, σ(ε_e) = σ_e, dσ/dε(ε_r) = −E_cm
    sr, Ec = _C["fctm"], _C["Ecm"]; er = sr / Ec
    a = (sr - se + Ec * (er - ee)) / (3 / er**2 - 1 / ee**2 - 2 * ee / er**3)
    b = -Ec + 2 * a / er**3
    return (a, b, sr - a / er**2 - b * er, ee)
def _beton(e):
    if e >= 0:
        if _C["Ecm"] * e <= _C["fctm"]:
            return _C["Ecm"] * e
        if _AST and e < _AST[3]:
            return _AST[0] / e**2 + _AST[1] * e + _AST[2]
        return 0.0
    if -e > _C["eps_cu1"]:
        return 0.0
    k = 1.05 * _C["Ecm"] * _C["eps_c1"] / _C["fcm"]; eta = -e / _C["eps_c1"]
    return -_C["fcm"] * (k * eta - eta * eta) / (1 + (k - 2) * eta)
def _stahl(e):
    ey = 500 / 200000.0
    if abs(e) <= ey:
        return 200000.0 * e
    return math.copysign(500 + 40 * (abs(e) - ey) / (0.05 - ey), e)
_GP = ((-0.9061798459, 0.2369268851), (-0.5384693101, 0.4786286705), (0.0, 0.5688888889),
       (0.5384693101, 0.4786286705), (0.9061798459, 0.2369268851))
_ZG = {"As": 10e-4, "sr": None}       # Lage: A_s [m²], Rissabstand [mm] (None = blanker Stahl)
def _nm(eo, k):                       # eo: Dehnung Oberkante, k: Krümmung [1/m]; N [kN], M [kNm] um die Oberkante
    # Beton stückweise zwischen den Knicken der Kennlinie (Riss, 0, ε_cu1), je Stück 40 × Gauß mit 5 Punkten
    p = [0.0, 0.6]
    if k != 0:
        for ek in (_C["fctm"] / _C["Ecm"], 0.0, -_C["eps_cu1"]) + ((_AST[3],) if _AST else ()):
            z = (ek - eo) / k
            if 0 < z < 0.6:
                p.append(z)
    p.sort()
    N, M = 0.0, 0.0
    for a, b in zip(p, p[1:]):
        n = 40
        for i in range(n):
            za, zb = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            for xi, w in _GP:
                z = (za + zb) / 2 + xi * (zb - za) / 2
                s = _beton(eo + k * z) * 0.3 * w * (zb - za) / 2
                N += s; M += s * z
    e = eo + k * 0.55
    # Zuggurt (elastisch): Spannung im Riss σ_sr = E_s ε_sm + τ_b0 s_r / Ø, sobald der Beton an der Lage gerissen ist
    ss = 200000 * e + 2 * 2.9 * _ZG["sr"] / 20 if _ZG["sr"] and e > 2.9 / 33000 else _stahl(e)
    ds = ss - _beton(e)
    return (N + ds * _ZG["As"]) * 1000, (M + ds * _ZG["As"] * 0.55) * 1000
_zr_von = lambda As: (1800 * 30 + (200000 / 33000 - 1) * As * 55) / (1800 + (200000 / 33000 - 1) * As) / 100   # ideelle Achse [m], As [cm²]
_zr = _zr_von(10)
def _loese(M, start=(0.0, 0.0), N0=0.0):   # M um die Bezugsachse, Normalkraft N0: (eo, k); Newton mit Schrittweitenhalbierung
    def res(eo, k):
        N, Mo = _nm(eo, k); return N - N0, Mo - _zr * N
    eo, k = start
    N, Mr = res(eo, k)
    for _ in range(100):
        f = abs(N) + abs(Mr - M)
        if f < 1e-6:
            return eo, k
        h = 1e-7
        N1, M1 = res(eo + h, k); N2, M2 = res(eo, k + h)
        a11, a21, a12, a22 = (N1 - N) / h, (M1 - Mr) / h, (N2 - N) / h, (M2 - Mr) / h
        det = a11 * a22 - a12 * a21
        if det == 0:
            break
        d1 = (-N * a22 - (M - Mr) * a12) / det
        d2 = (a11 * (M - Mr) + a21 * N) / det
        lam = 1.0
        while lam > 1e-4:
            Nn, Mn = res(eo + lam * d1, k + lam * d2)
            if abs(Nn) + abs(Mn - M) < f:
                break
            lam /= 2
        if lam <= 1e-4:
            break
        eo += lam * d1; k += lam * d2; N, Mr = Nn, Mn
    if start == (0.0, 0.0):              # über dem Rissmoment: vom gerissenen Zustand aus (Krümmung deutlich größer)
        return _loese(M, (-0.0005, 0.004), N0)
    raise ValueError('t37a: Querschnitt ohne Lösung')
def sp_wert(zeilen, x, spalte):
    for r in zeilen:
        t = r.split('\t')
        if t[0] == 'SP' and abs(float(t[2]) - x) < 1e-6:
            return float(t[3 + spalte])
    raise ValueError('SP-Zeile fehlt')
_M = lambda x: 34.5 * x * (6 - x) / 2
for _x in (0.6, 3.0):  # Stellen der Zustandslinie (dazwischen ist M linear interpoliert)
    _eo, _k = _loese(_M(_x))
    _nl = -_eo / _k - _zr
    for _sp, _soll, _text, _tol in ((0, _beton(_eo), 'σ oben', 0.02), (1, _beton(_eo + 0.6 * _k), 'σ unten', 0.02),
                                    (2, _stahl(_eo + 0.55 * _k), 'σs', 0.2), (3, _nl, 'Nulllinie [m ab Achse]', 0.001),
                                    (4, 1.0, 'konvergiert', 0.0), (5, 1.0 if _x == 3.0 else 0.0, 'gerissen', 0.0),
                                    (6, 0.0, 'Stahl fließt nicht', 0.0)):
        PRUEFUNGEN.append(('t37a_schicht_zustand2', f'Zustand II x = {_x} m (M = {_M(_x):.2f}): {_text}', _soll, _tol,
                           lambda z, x=_x, sp=_sp: sp_wert(z, x, sp)))
# t37b: 4 Ø 20 mit Zuggurt, ρ = A_s / (30 · 12,5), s_r = 2/3 · 20 (1 − ρ)/(4 ρ); x = 3 m
_As = 4 * math.pi                  # 4 Ø 20 [cm²]
_rho = _As / 375; _sr = 2 / 3 * 20 * (1 - _rho) / (4 * _rho)
_ZG.update(As=_As / 1e4, sr=_sr); _zr = _zr_von(_As)
_eo, _k = _loese(_M(3.0))
_esm = _eo + 0.55 * _k
_ecm = 2 * 2.9 * _sr / 20 * _rho / ((1 - _rho) * 33000)
for _sp, _soll, _text, _tol in ((0, _beton(_eo), 'σ oben', 0.02), (2, 200000 * _esm + 2 * 2.9 * _sr / 20, 'σ_sr im Riss', 0.2),
                                (3, -_eo / _k - _zr, 'Nulllinie [m ab Achse]', 0.001), (5, 1.0, 'gerissen', 0.0),
                                (7, _sr * (_esm - _ecm), 'Rissbreite w [mm]', 0.0005), (8, _sr, 's_r [mm]', 1e-4)):
    PRUEFUNGEN.append(('t37b_schicht_zuggurt', f'Zuggurt x = 3 m: {_text}', _soll, _tol, lambda z, sp=_sp: sp_wert(z, 3.0, sp)))
_ZG.update(As=10e-4, sr=None); _zr = _zr_von(10)
# t37c: Plattenbalken 150/20, Steg 30, h = 60, 8 Ø 12 oben bei 5 cm, Bezugsachse Oberkante, λ = 1, N = −200, M = −260;
# Zuggurt mit A_c,wirk = b_f · Risstiefe (Riss flacher als h_c,eff = 12,5 cm), σ_sr = E_s ε_sm + τ_b0 s_r / Ø
_AsT = 8 * math.pi * 1.44 / 4
def _zg_T(eo, k):                     # Stahlspannung oben, Risstiefe [cm], s_r [mm]
    e = eo + 0.05 * k; ecr = 2.9 / 33000
    if e <= ecr:
        return _stahl(e), 0.0, None
    zc = (ecr - eo) / k * 100
    rho = min(_AsT / (150 * min(zc, 12.5)), 0.5); sr = 12 * (1 - rho) / (4 * rho)
    return 200000 * e + 2 * 2.9 * sr / 12, zc, sr
def _nm_T(eo, k):                     # N [kN], M [kNm] um die Oberkante
    p = [0.0, 0.2, 0.6]
    if k != 0:
        for ek in (2.9 / 33000, 0.0, -_C["eps_cu1"]):
            z = (ek - eo) / k
            if 0 < z < 0.6:
                p.append(z)
    p.sort()
    N, M = 0.0, 0.0
    for a, b in zip(p, p[1:]):
        bb = 1.5 if b <= 0.2 + 1e-12 else 0.3
        for i in range(40):
            za, zb = a + (b - a) * i / 40, a + (b - a) * (i + 1) / 40
            for xi, w in _GP:
                z = (za + zb) / 2 + xi * (zb - za) / 2
                sg = _beton(eo + k * z) * bb * w * (zb - za) / 2
                N += sg; M += sg * z
    e = eo + 0.05 * k
    ds = _zg_T(eo, k)[0] - _beton(e)
    return (N + ds * _AsT / 1e4) * 1000, (M + ds * _AsT / 1e4 * 0.05) * 1000
def _loese_T(N0, M0, eo, k):          # Newton mit Schrittweitenhalbierung, Start im Zweig „Riss nur in der Platte“
    N, M = _nm_T(eo, k)
    for _ in range(100):
        f = abs(N - N0) + abs(M - M0)
        if f < 1e-6:
            return eo, k
        h = 1e-8
        N1, M1 = _nm_T(eo + h, k); N2, M2 = _nm_T(eo, k + h)
        a11, a21, a12, a22 = (N1 - N) / h, (M1 - M) / h, (N2 - N) / h, (M2 - M) / h
        det = a11 * a22 - a12 * a21
        r1, r2 = N0 - N, M0 - M
        d1, d2 = (r1 * a22 - a12 * r2) / det, (a11 * r2 - a21 * r1) / det
        lam = 1.0
        while lam > 1e-6:
            Nn, Mn = _nm_T(eo + lam * d1, k + lam * d2)
            if abs(Nn - N0) + abs(Mn - M0) < f:
                break
            lam /= 2
        eo += lam * d1; k += lam * d2; N, M = Nn, Mn
    raise ValueError('t37c: Querschnitt ohne Lösung')
_eo, _k = _loese_T(-200.0, -260.0, 1.5e-4, -8e-4)
_ss, _zc, _srT = _zg_T(_eo, _k)
_esm = _eo + 0.05 * _k
_rhoT = _AsT / (150 * _zc)
_ecmT = 2 * 2.9 * _srT / 12 * _rhoT / ((1 - _rhoT) * 33000)
for _sp, _soll, _text, _tol in ((0, 0.0, 'σ oben (gerissen)', 0.0), (1, _beton(_eo + 0.6 * _k), 'σ unten', 0.02),
                                (2, _ss, 'σ_sr im Riss', 0.2), (3, -_eo / _k, 'Nulllinie [m ab Oberkante]', 0.001),
                                (4, 1.0, 'konvergiert', 0.0), (8, _srT, 's_r mit A_c,wirk = b_f · Risstiefe [mm]', 0.05),
                                (7, _srT * (_esm - _ecmT), 'Rissbreite w [mm]', 0.0005)):
    PRUEFUNGEN.append(('t37c_schicht_zuggurt_risszone', f'Zuggurt Risszone (Risstiefe {_zc:.2f} cm): {_text}', _soll, _tol,
                       lambda z, sp=_sp: sp_wert(z, 1.5, sp)))
# A_c,wirk aus dem s_r der App zurückgerechnet (s_r = Ø (1 − ρ)/(4 ρ) → ρ = Ø/(4 s_r + Ø)), Kraft in kN
def _ts_kraft(z):
    rho = 12 / (4 * sp_wert(z, 1.5, 8) + 12)
    return 2.9 * (_AsT / rho - _AsT) / 10
PRUEFUNGEN.append(('t37c_schicht_zuggurt_risszone', 'Zuggurt Risszone: Betonkraft λ f_ctm (A_c,wirk − A_s) ≤ f_ctm A_riss [Reserve kN]',
                   0.0, 0.0, lambda z: min(0.0, 2.9 * 150 * _zc / 10 - _ts_kraft(z))))
# x = 1,5 m: Biegeriss unten (k = 6), oben nicht (k = 1); τ im gerissenen Bereich über der Bewehrung = (dFs/dx)/b
_d = 1e-4
_Fs = lambda x: (lambda eo, k: _stahl(eo + 0.55 * k) * 10e-4)(*_loese(_M(x)))
_tau = (_Fs(1.5 + _d) - _Fs(1.5 - _d)) / (2 * _d) / 0.3
PRUEFUNGEN.append(('t37a_schicht_zustand2', 'Zustand II x = 1,5 m: Biegeriss unten', 1.0, 0.0, lambda z: hs_wert(z, 1.5, 6, 6)))
PRUEFUNGEN.append(('t37a_schicht_zustand2', 'Zustand II x = 1,5 m: oben kein Biegeriss', 0.0, 0.0, lambda z: hs_wert(z, 1.5, 1, 6)))
PRUEFUNGEN.append(('t37a_schicht_zustand2', 'Zustand II x = 1,5 m: τ gerissen (z̄ = 45 cm) = (dFs/dx)/b', _tau, 0.003,
                   lambda z: hs_wert(z, 1.5, 5, 2)))

# Tabelle „Hauptspannungen im Beton“ (t36a, LF 1): Stellen 0, 3, 6 m, Höhen z̄ = 0, 15, 30, 45, 60 cm; x nur in der ersten
# Zeile je Stelle. x = 0: τ(30) = 0,3625 → 0,36, τ(15) = 0,75 · 0,3625 → 0,27; x = 3 m: σ1 unten = 3,62 ≥ f_ctm = 2,9 → Riss
def haupt_tab(z):
    i = next(k for k, r in enumerate(z) if r.startswith('## Hauptspannungen'))
    j = next(k for k in range(i + 1, len(z)) if z[k].startswith('## Element'))
    erg, x = [], None
    for r in z[j + 2:]:
        if r.startswith('##') or r.strip() == '':
            break
        t = r.split('\t')
        if t[0].strip():
            x = zahl(t[0].replace('*', ''))
        erg.append([x] + t[1:])
    return erg


def haupt_wert(z, x, zbar, spalte):
    r = next(r for r in haupt_tab(z) if abs(r[0] - x) < 1e-6 and r[1].strip() == zbar)
    return zahl(r[spalte]) if spalte < 7 else (1.0 if r[7].strip() == 'ja' else 0.0)


for _x, _zb, _sp, _soll, _text in ((0.0, '30,0', 3, 0.36, 'τ x = 0, Achse'), (0.0, '15,0', 3, 0.27, 'τ x = 0, z̄ = 15 cm'),
                                   (0.0, '30,0', 6, 45.0, 'θ1 x = 0, Achse [°]'), (3.0, '60,0', 4, 3.625, 'σ1 x = 3 m unten (3,625 gerundet)'),
                                   (3.0, '60,0', 7, 1.0, 'Riss x = 3 m unten'), (3.0, '0,0', 7, 0.0, 'kein Riss x = 3 m oben'),
                                   (3.0, '0,0', 5, -3.625, 'σ2 x = 3 m oben (−3,625 gerundet)')):
    PRUEFUNGEN.append(('t36a_schicht_hauptspannungen', 'Tabelle Hauptspannungen: ' + _text, _soll, 0.006,
                       lambda z, x=_x, zb=_zb, sp=_sp: haupt_wert(z, x, zb, sp)))
PRUEFUNGEN.append(('t36a_schicht_hauptspannungen', 'Tabelle Hauptspannungen: Anzahl Zeilen (3 Stellen × 5 Höhen)', 15.0, 0.0,
                   lambda z: float(len(haupt_tab(z)))))
PRUEFUNGEN.append(('t36a_schicht_hauptspannungen', 'PDF: Tabelle Hauptspannungen mit Riss', 1.0, 0.0,
                   lambda z: 1.0 if any('Hauptspannungen im Beton' in r for r in pdf_teil(z))
                   and any(r.rstrip().endswith('ja') for r in pdf_teil(z)) else 0.0))


# t40: Schichtenstab mit nichtlinearem Material (Stufe 4b), Kragarm L = 3 m mit Endmoment (M überall gleich, κ konstant,
# also schon Schichtenstab 1 exakt): Endverdrehung φ = κ L, Endverschiebung w = −κ L²/2
def _kv(z, spalte):
    return zahl(tabelle(z, 'Knotenverformungen')[1][spalte])
# a) Beton ohne Zug, Druck linear, Stahl linear: Zustand II, b x²/2 = n A_s (d − x), I_II = b x³/3 + n A_s (d − x)²
_n2 = 200000 / 33000
_x2 = (-_n2 * 10e-4 + math.sqrt((_n2 * 10e-4) ** 2 + 2 * 0.3 * _n2 * 10e-4 * 0.55)) / 0.3
_k2 = 200.0 / (33e6 * (0.3 * _x2 ** 3 / 3 + _n2 * 10e-4 * (0.55 - _x2) ** 2))
# b) C30/37, B500B blank, M = 150 kNm: κ aus dem Querschnitt wie t37a (unabhängig gelöst)
_k3 = _loese(150.0)[1]
# c) Traglast: größtes Moment der M-κ-Linie (N = 0) bei M = 100 kNm je λ
def _M_hoechst():
    def eo_null(k):          # Randdehnung oben mit N = 0 (Bisektion, N steigt mit eo)
        lo, hi = -0.02, 0.02
        for _ in range(80):
            mid = (lo + hi) / 2
            if _nm(mid, k)[0] < 0: lo = mid
            else: hi = mid
        return (lo + hi) / 2
    best = 0.0
    for i in range(1, 400):
        k = i * 0.0002
        best = max(best, _nm(eo_null(k), k)[1])
    return best
_Mu = _M_hoechst()
_AST = _ast(1e-3)                     # t40i, j: mit abfallendem Ast (ε_e = 1 ‰)
_k_ast = {M: _loese(M)[1] for M in (80.0, 150.0)}
_AST = None
for _name, _M in (('t40i_schicht_nl_ast_80', 80.0), ('t40j_schicht_nl_ast_150', 150.0)):
    PRUEFUNGEN.append((_name, f'Schichtenstab nichtlinear: abfallender Ast, M = {_M:.0f} kNm: φ Ende = κ L [mrad]',
                       _k_ast[_M] * 3 * 1000, 0.01, lambda z: _kv(z, 3)))
    PRUEFUNGEN.append((_name, f'Schichtenstab nichtlinear: abfallender Ast, M = {_M:.0f} kNm: w Ende = −κ L²/2 [mm]',
                       -_k_ast[_M] * 4.5 * 1000, 0.01, lambda z: _kv(z, 2)))
for _name, _text, _soll, _tol, _f in (
        ('t40a_schicht_nl_zustand2_linear', 'Beton ohne Zug: φ Ende = κ_II L [mrad]', _k2 * 3 * 1000, 0.01, lambda z: _kv(z, 3)),
        ('t40a_schicht_nl_zustand2_linear', 'Beton ohne Zug: w Ende = −κ_II L²/2 [mm]', -_k2 * 4.5 * 1000, 0.01, lambda z: _kv(z, 2)),
        ('t40a_schicht_nl_zustand2_linear', 'Einspannmoment [kNm]', 200.0, 0.005, lambda z: zahl(tabelle(z, 'Lagerreaktionen')[0][3])),
        ('t40b_schicht_nl_c30', 'C30/37, M = 150 kNm: φ Ende = κ L [mrad]', _k3 * 3 * 1000, 0.01, lambda z: _kv(z, 3)),
        ('t40b_schicht_nl_c30', 'C30/37, M = 150 kNm: w Ende = −κ L²/2 [mm]', -_k3 * 4.5 * 1000, 0.01, lambda z: _kv(z, 2)),
        ('t40c_schicht_nl_traglast', 'Traglast λu = M_max / 100 kNm (M-κ-Linie, N = 0)', _Mu / 100, 0.01 * _Mu / 100, traglast),
        ('t40a_schicht_nl_zustand2_linear', 'Hinweis mindestens 50 Iterationen', 1.0, 0.0,
         lambda z: 1.0 if any('mindestens 50 Iterationen' in r for r in z) else 0.0)):
    PRUEFUNGEN.append((_name, 'Schichtenstab nichtlinear: ' + _text, _soll, _tol, _f))


# t40d: Einfeldträger 6 m, q = 30 kN/m, C30/37, B500B blank: w Mitte nach dem Arbeitssatz ∫ κ(M(x)) m̄ dx mit κ je Stelle
# aus dem Querschnitt (unabhängig, wie t37a). Das Weggrößenelement kann den Sprung von κ an der Risskante im Element
# nicht darstellen und hat im gerissenen Bereich eine falsche Normalkraft im Integrationspunkt (Entwurf, Weg (a)):
# Abweichung bis etwa 1 %, mit feinerer Teilung kleiner (Schichtenstab 1: 12 Elemente +0,6 %, 48 Elemente +0,5 %)
def _w_arbeitssatz(n=300):
    s = 0.0
    for i in range(n):
        x = (i + 0.5) * 3 / n
        s += _loese(15 * x * (6 - x))[1] * x * 3 / n
    return s * 1000
_wd = _w_arbeitssatz()
for _name, _kn in (('t40d_schicht_nl_einfeld_s4_2', '3'), ('t40d_schicht_nl_einfeld_s4_6', '5'), ('t40d_schicht_nl_einfeld_s1_12', '8')):
    PRUEFUNGEN.append((_name, f'Schichtenstab nichtlinear: Einfeldträger w Mitte = ∫ κ m̄ dx [mm] (gemischt, ±1,2 %)', _wd, 0.012 * _wd,
                       lambda z, kn=_kn: zahl(next(r for r in tabelle(z, 'Knotenverformungen') if r[0] == kn)[2])))

# t40e: Zuggurt (4 Ø 20) wie t37b, M = 150 kNm; t40f: Temperatur spannungsfrei, κ = α ΔT/h
_ZG.update(As=4 * math.pi / 1e4, sr=2 / 3 * 20 * (1 - 4 * math.pi / 375) / (4 * 4 * math.pi / 375)); _zr = _zr_von(4 * math.pi)
_k4 = _loese(150.0)[1]
_ZG.update(As=10e-4, sr=None); _zr = _zr_von(10)
for _name, _text, _soll, _tol, _f in (
        ('t40e_schicht_nl_zuggurt', '4 Ø 20 mit Zuggurt, M = 150 kNm: φ Ende = κ L [mrad]', _k4 * 3000, 0.02, lambda z: _kv(z, 3)),
        ('t40f_schicht_nl_temperatur', 'Temperatur unten +20 K: φ Ende = α ΔT/h L [mrad]', 1e-5 * 20 / 0.6 * 3000, 0.002, lambda z: _kv(z, 3)),
        ('t40f_schicht_nl_temperatur', 'Temperatur unten +20 K: w Ende = −α ΔT/h L²/2 [mm]', -1e-5 * 20 / 0.6 * 4500, 0.002, lambda z: _kv(z, 2)),
        ('t40f_schicht_nl_temperatur', 'Temperatur: spannungsfrei, Einspannmoment [kNm]', 0.0, 0.001, lambda z: zahl(tabelle(z, 'Lagerreaktionen')[0][3]))):
    PRUEFUNGEN.append((_name, 'Schichtenstab nichtlinear: ' + _text, _soll, _tol, _f))

# t41: gemischte Formulierung (b) und Weggrößenelement (a), Einfeldträger wie t40d mit N = −300 kN bzw. N = 0
def _w_arbeitssatz_N(N0, n=300):
    s = 0.0
    for i in range(n):
        x = (i + 0.5) * 3 / n
        s += _loese(15 * x * (6 - x), N0=N0)[1] * x * 3 / n
    return s * 1000
_wN = _w_arbeitssatz_N(-300.0)
for _f, _t in (('a', 'Weggrößenelement'), ('b', 'gemischt')):
    for _v, _kn, _soll, _tol in (('N_s4_2', '3', _wN, 0.025), ('N_s4_6', '5', _wN, 0.025), ('0_s1_12', '8', _wd, 0.012), ('N_s1_12', '8', _wN, 0.012)):
        PRUEFUNGEN.append((f't41{_f}_schicht_nl_{_v}', f'Schichtenstab nichtlinear, {_t}: Einfeldträger ' +
                           ('N = −300 kN' if _v[0] == 'N' else 'N = 0') + f': w Mitte = ∫ κ(M, N) m̄ dx [mm] (±{_tol * 100:.1f} %)'.replace('.', ','),
                           _soll, _tol * _soll, lambda z, kn=_kn: zahl(next(r for r in tabelle(z, 'Knotenverformungen') if r[0] == kn)[2])))

# t42: N = −300 kN fest vorab (K1), Gleichlast in K2 vom Ende von K1 aus: w Mitte in K2 (Rissgedächtnis 'zustand');
# b) mit dem alten, über die Iterationen wachsenden Gedächtnis (zum Vergleich, mehr Risse, w größer)
PRUEFUNGEN.append(('t42a_schicht_nl_N_fest', 'Schichtenstab nichtlinear: N = −300 kN fest, q gesteigert: w Mitte = ∫ κ(M, N) m̄ dx [mm] (±1,2 %)',
                   _wN, 0.012 * _wN, lambda z: tabellenwert(z, 2, 'Knotenverformungen', '2', 2)))
PRUEFUNGEN.append(('t42b_schicht_nl_N_fest_wachsend', 'Schichtenstab nichtlinear: wie t42a, Gedächtnis wachsend: w Mitte [mm] (±3 %)',
                   _wN, 0.03 * _wN, lambda z: tabellenwert(z, 2, 'Knotenverformungen', '2', 2)))

# t43: Th. II. O. mit nichtlinearem Material (Art B, von Kármán); Sollwerte aus nachrechnung/t43_nachrechnung.py
# (Balkengleichung mit κ(M, N) des Querschnitts, 120 Stellen, unabhängig gelöst)
def _kv_knoten(z, kn, spalte):
    return zahl(next(r for r in tabelle(z, 'Knotenverformungen') if r[0] == kn)[spalte])
for _name, _text, _soll, _tol, _f in (
        ('t43a_schicht_th2_druckstab', 'Druckstab L = 10 m, N = −1500 kN, q = 10 kN/m: w Mitte [mm] (±1 %)', 8.1556, 0.01, lambda z: _kv_knoten(z, '7', 2)),
        ('t43b_schicht_th2_vorverformung', 'Druckstab mit Stabvorverformung L/300: w Mitte [mm] (±1 %)', 3.2535, 0.01, lambda z: _kv_knoten(z, '7', 2)),
        ('t43c_schicht_th2_unverschieblich', 'Träger längs unverschieblich, Th. II. O.: w Mitte [mm] (±1,5 %)', 5.4432, 0.015, lambda z: _kv_knoten(z, '8', 2)),
        ('t43c_schicht_th2_unverschieblich', 'Träger längs unverschieblich, Th. II. O.: Längskraft = Lagerkraft Ax [kN] (±1,5 %)', -377.31, 0.015,
         lambda z: zahl(tabelle(z, 'Lagerreaktionen')[0][1])),
        ('t43d_schicht_th1_unverschieblich', 'Träger längs unverschieblich, Th. I. O.: w Mitte [mm] (±1,5 %)', 5.3110, 0.015, lambda z: _kv_knoten(z, '8', 2)),
        ('t43d_schicht_th1_unverschieblich', 'Träger längs unverschieblich, Th. I. O.: Längskraft = Lagerkraft Ax [kN] (±1,5 %)', -374.22, 0.015,
         lambda z: zahl(tabelle(z, 'Lagerreaktionen')[0][1])),
        ('t43e_schicht_th2_druckstab_s4', 'wie t43a, Schichtenstab 4 mit 2 Elementen: w Mitte [mm] (±1 %)', 8.1556, 0.01, lambda z: _kv_knoten(z, '3', 2)),
        ('t43f_schicht_th2_druckstab_weg', 'wie t43a, Weggrößenelement: w Mitte [mm] (±1 %)', 8.1556, 0.01, lambda z: _kv_knoten(z, '7', 2))):
    PRUEFUNGEN.append((_name, 'Schichtenstab nichtlinear Th. II. O.: ' + _text, _soll, abs(_tol * _soll), _f))
# t43g: Wegsteuerung über den Höchstwert, λ bei w Mitte = 20, 40, 52, 56 mm (Wegsteuerung in derselben Rechnung)
def _ls_lambda(z, w_mm):
    for r in tabelle(z, 'Laststeigerung'):
        if len(r) > 3 and abs(zahl(r[3]) - w_mm) < 1e-6:
            return zahl(r[2])
    raise ValueError('Schritt fehlt')
for _w, _l in ((20, 2.07532), (40, 2.85517), (52, 3.00885), (56, 3.02284)):
    PRUEFUNGEN.append(('t43g_schicht_th2_traglast_weg', f'Schichtenstab nichtlinear Th. II. O.: Traglast mit Wegsteuerung, λ bei w = {_w} mm (±0,3 %)',
                       _l, 0.003 * _l, lambda z, w=_w: _ls_lambda(z, w)))
PRUEFUNGEN.append(('t43g_schicht_th2_traglast_weg', 'Schichtenstab nichtlinear Th. II. O.: Kurve über den Höchstwert hinaus (λ bei 60 mm < λ bei 56 mm)',
                   1.0, 0.0, lambda z: 1.0 if _ls_lambda(z, 60) < _ls_lambda(z, 56) else 0.0))
# Abbruch bei rund 61 mm: in Feldmitte erreicht der Beton fast ε_cu1 = −3,5 ‰ (dahinter σ = 0, der Querschnitt kann
# N bei größerer Krümmung nicht mehr aufnehmen, M-κ-Linie endet); die App meldet die größte Betonstauchung
def _stauchung(z):
    r = next(r for r in z if r.startswith('Größte Betonstauchung'))
    return zahl(r.split('ε_c =')[1].split('‰')[0].replace('−', '-'))
PRUEFUNGEN.append(('t43g_schicht_th2_traglast_weg', 'Schichtenstab nichtlinear Th. II. O.: Abbruch mit Meldung der größten Betonstauchung, nahe ε_cu1 [‰] (−3,33 ± 0,15)',
                   -3.33, 0.15, _stauchung))

# t44: „voll, 1 Schritt“ bei Schichtenstäben nichtlinear; geht die volle Last in einem Schritt nicht, rechnet die App
# automatisch in Laststufen. a konvergiert in einem Schritt (Druck verzögert das Reißen), b und c brauchen Laststufen.
# t44b: Th. I. O., N = 0, Sollwert aus der Balkengleichung (t43_nachrechnung.balken(10, 10, th2=False)); mit 10
# Elementen 1,2 % darüber, dasselbe Ergebnis wie mit 6 Laststufen (statisch bestimmt, wegunabhängig)
def _hinweis_stufen(z):
    return 1.0 if any('Rechnung in Laststufen' in r for r in z) else 0.0
def _volle_last(z):
    r = next(r for r in z if r.startswith('Laststeigerung:'))
    return zahl(r.split('λ =')[1])
# t40g: Zweifeldträger, Riss über der Mittelstütze bei λ ≈ 21 -> Laststeigerung läuft bis λmax = 40 weiter
# (nicht konvergierte Schritte übernommen); w Knoten 3 aus der Rechnung mit Δλ = 0,5 (0,704 mm), ±3 %
PRUEFUNGEN.append(('t40g_schicht_nl_zweifeld_stuetzriss', 'Zweifeldträger nichtlinear: λmax = 40 erreicht', 40.0, 1e-9, _volle_last))
PRUEFUNGEN.append(('t40g_schicht_nl_zweifeld_stuetzriss', 'Zweifeldträger nichtlinear: w Knoten 3 bei λ = 40 [mm] (±3 %)', 0.704, 0.03 * 0.704,
                   lambda z: _kv_knoten(z, '3', 2)))
for _name, _text, _soll, _tol, _f in (
        ('t44a_schicht_ein_schritt_th2', 'wie t43a in einem Schritt: w Mitte [mm] (±1 %)', 8.1556, 0.01, lambda z: _kv_knoten(z, '7', 2)),
        ('t44a_schicht_ein_schritt_th2', 'wie t43a: konvergiert in einem Schritt, keine Laststufen', 0.0, 0.0, _hinweis_stufen),
        ('t44b_schicht_ein_schritt_th1', 'q = 10 kN/m auf 10 m, Th. I. O.: Hinweis Rechnung in Laststufen', 1.0, 0.0, _hinweis_stufen),
        ('t44b_schicht_ein_schritt_th1', 'q = 10 kN/m auf 10 m, Th. I. O.: volle Last erreicht, λ', 1.0, 0.0, _volle_last),
        ('t44b_schicht_ein_schritt_th1', 'q = 10 kN/m auf 10 m, Th. I. O.: w Mitte [mm] (±1,5 %)', 29.914, 0.015, lambda z: _kv_knoten(z, '7', 2)),
        ('t44c_schicht_ein_schritt_unverschieblich', 'wie t43c: Hinweis Rechnung in Laststufen', 1.0, 0.0, _hinweis_stufen),
        ('t44c_schicht_ein_schritt_unverschieblich', 'wie t43c: w Mitte [mm] (±1,5 %)', 5.4432, 0.015, lambda z: _kv_knoten(z, '8', 2)),
        ('t44c_schicht_ein_schritt_unverschieblich', 'wie t43c: Längskraft = Lagerkraft Ax [kN] (±1,5 %)', -377.31, 0.015,
         lambda z: zahl(tabelle(z, 'Lagerreaktionen')[0][1]))):
    PRUEFUNGEN.append((_name, 'Schichtenstab nichtlinear, voll in 1 Schritt: ' + _text, _soll, abs(_tol * _soll), _f))

# t45: α_cr am erreichten Zustand bei Art B (Tangente ohne Spannungssteifigkeit, dazu α-fach K_σ aus N(x))
# a) Druckstab nur mit N = −100 kN: α_cr = π² k22 / (L² |N|), k22 = EI − ES²/EA der Querschnittstangente bei
#    gleichmäßiger Stauchung (aus _nm numerisch differenziert, ε_ref = −0,0157 ‰): 193,29
# b–d) wie t43g mit Wegsteuerung bis 52 / 56 / 60 mm: α_cr fällt zum Höchstwert der Last-Weg-Kurve (zwischen 56 und
#    60 mm) auf 1 und ist auf dem fallenden Ast < 1 (dort Hinweis statt Fehler)
def _alpha_folge(z):
    a = {}
    for n in ('b_schicht_alpha_weg_52', 'c_schicht_alpha_weg_56', 'd_schicht_alpha_weg_60'):
        a[n[0]] = alpha_cr(lies('t45' + n, ORDNER[0]))[0]
    return 1.0 if a['b'] > a['c'] > 1.0 > a['d'] > 0.0 and a['c'] < 1.15 else 0.0
for _name, _text, _soll, _tol, _f in (
        ('t45a_schicht_alpha_druckstab', 'Druckstab N = −100 kN: α_cr = π² k22/(L² |N|) (±0,5 %)', 193.29, 0.005 * 193.29, lambda z: alpha_cr(z)[0]),
        ('t45a_schicht_alpha_druckstab', 'Hinweis α_cr im erreichten Zustand', 1.0, 0.0,
         lambda z: 1.0 if any('α_cr im erreichten Zustand' in r for r in z) else 0.0),
        ('t45d_schicht_alpha_weg_60', 'fallender Ast: Hinweis α_cr < 1, kein Fehler', 1.0, 0.0,
         lambda z: 1.0 if any(r.startswith('Hinweis: α_cr < 1') for r in z) and not any('FEHLER' in r for r in z) else 0.0),
        ('t45b_schicht_alpha_weg_52', 'α_cr bei 52 > bei 56 mm > 1 > bei 60 mm, bei 56 mm unter 1,15', 1.0, 0.0, _alpha_folge)):
    PRUEFUNGEN.append((_name, 'Schichtenstab nichtlinear Th. II. O., α_cr im erreichten Zustand: ' + _text, _soll, _tol, _f))

# t46: Einflussvektor am schrägen Schichtenstab (cos α = 0,8, sin α = 0,6, L = 6 m, m L = 2,7 t, beide Enden gehalten).
# Die inneren Freiheitsgrade sind Blasen (an den Enden null), eine Starrkörperverschiebung stellen die Endansätze allein
# dar: r = 0 auf den Blasen, ungedreht. Biegeform quer zum Stab: M*x = sin²α · 8/π², M*z = cos²α · 8/π², Γx/Γz = −tan α;
# Längsschwingung (eingespannt–eingespannt, √(E/ρ)/(2L)): umgekehrt, Γx/Γz = 1/tan α. Erreichbare Masse b^T M⁻¹ b wie
# beim waagerechten Zwilling, gedreht: Mall,x = c² Mall,x,h + s² Mall,z,h
_c2, _s2, _m8 = 0.64, 0.36, 800 / math.pi ** 2


def _mall(name, i):
    def f(z):
        return [zv_text(z, r'erreichbar ([0-9,]+) t'), zv_text(z, r'erreichbar [0-9,]+ t / ([0-9,]+) t')][i]
    return f


def _mall_gedreht(i):
    def f(z):
        h = lies('t46a_h_schicht_dyn_waagerecht', ORDNER[0])
        hx, hz = _mall('', 0)(h), _mall('', 1)(h)
        return _mall('', i)(z) - ((_c2 * hx + _s2 * hz) if i == 0 else (_s2 * hx + _c2 * hz))
    return f


_verh = lambda nr: lambda z: eigenwert_spalte(z, nr, 'Γx') / eigenwert_spalte(z, nr, 'Γz')
for _name, _text, _soll, _tol, _f in (
        ('t46a_schicht_dyn_schraeg', 'Gesamtmasse Mx = m L [t]', 2.7, 0.0005, lambda z: zv_text(z, r'Gesamtmasse Mx = ([0-9,]+) t')),
        ('t46a_schicht_dyn_schraeg', 'Gesamtmasse Mz = m L [t]', 2.7, 0.0005, lambda z: zv_text(z, r'Gesamtmasse Mx = [0-9,]+ t, Mz = ([0-9,]+) t')),
        ('t46a_schicht_dyn_schraeg', 'f1 Euler gelenkig [Hz]', _fE(1, 6), 0.01, _freq(0)),
        ('t46a_schicht_dyn_schraeg', 'Biegeform 1: M*x = sin²α · 8/π² [%]', _s2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 1, 'M*x [%]')),
        ('t46a_schicht_dyn_schraeg', 'Biegeform 1: M*z = cos²α · 8/π² [%]', _c2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')),
        ('t46a_schicht_dyn_schraeg', 'Biegeform 1: |Γz| = cos α √(8/π² m L)', 0.8 * _G8(2.7), 0.0005, lambda z: abs(eigenwert_spalte(z, 1, 'Γz'))),
        ('t46a_schicht_dyn_schraeg', 'Biegeform 1 quer zum Stab: Γx/Γz = −tan α', -0.75, 0.0005, _verh(1)),
        ('t46a_schicht_dyn_schraeg', 'Längsschwingung √(E/ρ)/(2L) [Hz]', 2 * _fL, 0.02, _freq(3)),
        ('t46a_schicht_dyn_schraeg', 'Längsschwingung: M*x = cos²α · 8/π² [%]', _c2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 4, 'M*x [%]')),
        ('t46a_schicht_dyn_schraeg', 'Längsschwingung: M*z = sin²α · 8/π² [%]', _s2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 4, 'M*z [%]')),
        ('t46a_schicht_dyn_schraeg', 'Längsschwingung längs zum Stab: Γx/Γz = 1/tan α', 4 / 3, 0.0005, _verh(4)),
        ('t46a_schicht_dyn_schraeg', 'Biegeform 3 wie waagerecht, gedreht: M*z = cos²α M*z,h [%]', 0.0, 0.01,
         lambda z: eigenwert_spalte(z, 3, 'M*z [%]') - _c2 * eigenwert_spalte(lies('t46a_h_schicht_dyn_waagerecht', ORDNER[0]), 3, 'M*z [%]')),
        ('t46a_schicht_dyn_schraeg', 'erreichbare Masse x − (c² Mall,x,h + s² Mall,z,h) des waagerechten Zwillings [t]', 0.0, 0.002, _mall_gedreht(0)),
        ('t46a_schicht_dyn_schraeg', 'erreichbare Masse z − (s² Mall,x,h + c² Mall,z,h) des waagerechten Zwillings [t]', 0.0, 0.002, _mall_gedreht(1)),
        ('t46b_schicht_dyn_schraeg_2el', 'zwei Elemente p = 3: Gesamtmasse Mx [t]', 2.7, 0.0005, lambda z: zv_text(z, r'Gesamtmasse Mx = ([0-9,]+) t')),
        ('t46b_schicht_dyn_schraeg_2el', 'zwei Elemente p = 3: Biegeform 1 M*z = cos²α · 8/π² [%]', _c2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')),
        ('t46b_schicht_dyn_schraeg_2el', 'zwei Elemente p = 3: Biegeform 1 Γx/Γz = −tan α', -0.75, 0.0005, _verh(1)),
        ('t46b_schicht_dyn_schraeg_2el', 'zwei Elemente p = 3: Längsschwingung M*x = cos²α · 8/π² [%]', _c2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 4, 'M*x [%]')),
        ('t46c_dyn_schraeg_timoshenko', 'Timoshenko-Zwilling, 8 Elemente: Biegeform 1 M*z [%]', _c2 * _m8, 0.01, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')),
        ('t46c_dyn_schraeg_timoshenko', 'Timoshenko-Zwilling, 8 Elemente: Biegeform 1 Γx/Γz = −tan α', -0.75, 0.0005, _verh(1))):
    PRUEFUNGEN.append((_name, 'Schichtenstab Dynamik schräg: ' + _text, _soll, _tol, _f))

# t46d: Zeitverlauf am schrägen Kragarm (L = 3 m, cos α = 0,8, sin α = 0,6), Bodenbeschleunigung 100 m/s² als Sprung in x,
# nur Eigenform 1, ohne Dämpfung: Spitze quer zum Stab d = 2 Γ1 φ1(L) a sin α/ω1² (Γ1 φ1(L) = 1,566), global
# w = cos α d, u = −sin α d, bei t = π/ω1; gegen den waagerechten Zwilling d_h (Sprung in z): d = sin α |w_h|
_om1 = 2 * math.pi * 1.8751 ** 2 / (2 * math.pi * 9) * math.sqrt(178200 / 0.45)
_d46 = 2 * 1.566 * 100 * 0.6 / _om1 ** 2 * 1000
_wh = lambda: -zv_text(lies('t46d_h_schicht_zv_waagerecht_boden_z', ORDNER[0]), r'min w Knoten 2 = ([-0-9.,]+) mm')
_w46 = lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')
_u46 = lambda z: zv_text(z, r'min u Knoten 2 = ([-0-9.,]+) mm')
for _name, _text, _soll, _tol, _f in (
        ('t46d_schicht_zv_schraeg_boden_x', 'max w Spitze = cos α · 2 · 1,566 a sin α/ω1² [mm]', 0.8 * _d46, 0.01 * 0.8 * _d46, _w46),
        ('t46d_schicht_zv_schraeg_boden_x', 'max w bei t = π/ω1 [s]', math.pi / _om1, 0.0003,
         lambda z: zv_text(z, r'max w Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s')),
        ('t46d_u_schicht_zv_schraeg_boden_x_u', 'min u Spitze = −sin α · 2 · 1,566 a sin α/ω1² [mm]', -0.6 * _d46, 0.01 * 0.6 * _d46, _u46),
        ('t46d_schicht_zv_schraeg_boden_x', 'max w − cos α sin α |min w| des waagerechten Zwillings (Sprung in z) [mm]', 0.0, 0.002,
         lambda z: _w46(z) - 0.48 * _wh()),
        ('t46d_u_schicht_zv_schraeg_boden_x_u', 'min u + sin² α |min w| des waagerechten Zwillings [mm]', 0.0, 0.002,
         lambda z: _u46(z) + 0.36 * _wh()),
        ('t46d_schicht_zv_schraeg_boden_x', 'Verschiebung der Spitze quer zum Stab √(u² + w²) − sin α |min w| des Zwillings [mm]', 0.0, 0.002,
         lambda z: math.hypot(_w46(z), _u46(lies('t46d_u_schicht_zv_schraeg_boden_x_u', ORDNER[0]))) - 0.6 * _wh()),
        ('t46d_schicht_zv_schraeg_boden_x', 'Spitze quer zum Stab: u/w = −tan α', -0.75, 0.002,
         lambda z: _u46(lies('t46d_u_schicht_zv_schraeg_boden_x_u', ORDNER[0])) / _w46(z)),
        ('t46d_h_schicht_zv_waagerecht_boden_z', 'waagerechter Zwilling: min w = −2 · 1,566 a/ω1² [mm]', -_d46 / 0.6, 0.01 * _d46 / 0.6,
         lambda z: zv_text(z, r'min w Knoten 2 = ([-0-9.,]+) mm'))):
    PRUEFUNGEN.append((_name, 'Schichtenstab Zeitverlauf schräg: ' + _text, _soll, _tol, _f))

# T47: Schubbettung (Zwei-Parameter-Modell), Sollwerte aus nachrechnung/t47_nachrechnung.py (exakte Lösung der DGL
# EI w⁗ − k1 w″ + k0 w = q; wo die Ausgabe von den Ansätzen abhängt, FE-Wert mit 16 Elementen wie in der App)
def el_wert(z, el, zeile, spalte):
    """Wert der Schnittgrößentabelle '## Element el' (erste Kombination bzw. erster Lastfall): Zeile 0 = Anfang,
    -1 = Ende; Spalten 0 x, 1 N, 2 V, 3 M, 4 u, 5 w, 6 β, 7 press"""
    return zahl(tabelle(z, None, element=el)[zeile][spalte])


for _name, _text, _el, _zeile, _spalte, _soll, _tol in (
        ('t47a_schubbettung_balken', 'w Feldmitte [mm]', '1.8', -1, 5, 22.741, 0.002),
        ('t47a_schubbettung_balken', 'w am freien Ende [mm]', '1.1', 0, 5, 12.604, 0.002),
        ('t47a_schubbettung_balken', 'M Feldmitte [kNm]', '1.8', -1, 3, 998.10, 0.02),
        ('t47a_schubbettung_balken', 'V am freien Ende = Randkraft −k1 w′ [kN]', '1.1', 0, 2, -32.92, 0.02),
        ('t47a_schubbettung_balken', 'Pressung Feldmitte −(k0 w − k1 w″) (FE −146,04, exakt −146,15) [kN/m]', '1.8', -1, 7, -146.04, 0.02),
        ('t47b_schubbettung_endfedern', 'w Feldmitte [mm]', '1.8', -1, 5, 20.967, 0.002),
        ('t47b_schubbettung_endfedern', 'w am Ende [mm]', '1.1', 0, 5, 8.470, 0.002),
        ('t47b_schubbettung_endfedern', 'M Feldmitte [kNm]', '1.8', -1, 3, 1116.37, 0.02),
        ('t47b_schubbettung_endfedern', 'V am Ende = kE w − k1 w′ [kN]', '1.1', 0, 2, 27.56, 0.02),
        ('t47c_schubbettung_bodenstaebe', 'Bodenstäbe mit Gelenk: w Feldmitte wie Endfeder [mm]', '1.8', -1, 5, 20.967, 0.002),
        ('t47c_schubbettung_bodenstaebe', 'Bodenstäbe mit Gelenk: w am Balkenende wie Endfeder [mm]', '1.1', 0, 5, 8.470, 0.002),
        ('t47c_schubbettung_bodenstaebe', 'Bodenstäbe mit Gelenk: M Feldmitte wie Endfeder [kNm]', '1.8', -1, 3, 1116.37, 0.05),
        ('t47c_schubbettung_bodenstaebe', 'Bodenstäbe mit Gelenk: V am Balkenende wie Endfeder [kN]', '1.1', 0, 2, 27.56, 0.03),
        ('t47c_schubbettung_bodenstaebe', 'freies Ende der Kette (5/λ): w = w_e/cosh(5) [mm]', '2.1', 0, 5, 8.470 / math.cosh(5.0), 0.002),
        ('t47c_steif_schubbettung_bodenstaebe_biegesteif', 'biegesteif: w am Balkenende (FE 8,386, exakt 8,470) [mm]', '1.1', 0, 5, 8.386, 0.002),
        ('t47c_steif_schubbettung_bodenstaebe_biegesteif', 'biegesteif: M Feldmitte (FE 1119,55, exakt 1116,37) [kNm]', '1.8', -1, 3, 1119.55, 0.05),
        ('t47e_schubbettung_gegen_druck', 'k1 = 1000 kN und N = −1000 kN Th. II. O.: w Mitte = 5qL⁴/(384EI) [mm]', '1.4', -1, 5, 1.6954, 0.002),
        ('t47e_schubbettung_gegen_druck', 'k1 = 1000 kN und N = −1000 kN Th. II. O.: M Mitte = qL²/8 [kNm]', '1.4', -1, 3, 31.25, 0.02)):
    def _f(z, el=_el, zeile=_zeile, spalte=_spalte):
        return el_wert(z, el, zeile, spalte)
    PRUEFUNGEN.append((_name, 'Schubbettung: ' + _text, _soll, _tol, _f))
PRUEFUNGEN.append(('t47d_schubbettung_knicken', 'Schubbettung: α_cr = (π²EI/L² + k1)/P', 28.950, 0.01, lambda z: alpha_cr_k(z, 1)))
PRUEFUNGEN.append(('t47e_schubbettung_gegen_druck', 'Schubbettung: α_cr = (π²EI/L² + k1)/P', 19.950, 0.01, lambda z: alpha_cr_k(z, 1)))

# T49: Kriechen mit Bettung, der Boden kriecht nicht. a) gleichmäßige Setzung w = q/k0 = 10 mm in K1 (50 Jahre) und
# K2 (elastisch); b) Einzellast gegen den Zwilling b_f mit Knotenfedern k0·ℓ (Lagerfedern kriechen nicht)
def _kw(z, k, el, zeile, spalte):
    return zahl(tabelle(kombination(z, k), None, element=el)[zeile][spalte])
for _k in (1, 2):
    PRUEFUNGEN.append(('t49a_kriechen_bettung_gleichlast', f'K{_k}: Kriechen mit Bettung, Gleichlast: w = q/k0 [mm]', 10.0, 0.005,
                       lambda z, k=_k: _kw(z, k, '1.5', -1, 5)))
    for _text, _elb, _elf, _zeile, _spalte, _tol in (('w Feldmitte', '1.20', '20', -1, 5, 0.002),
                                                     ('M Feldmitte', '1.20', '20', -1, 3, 0.006),
                                                     ('w am Ende', '1.1', '1', 0, 5, 0.012)):
        def _f(z, k=_k, eb=_elb, ef=_elf, zeile=_zeile, spalte=_spalte):
            return _kw(z, k, eb, zeile, spalte) / _kw(lies('t49b_f_kriechen_knotenfedern_zwilling', ORDNER[0]), k, ef, zeile, spalte)
        PRUEFUNGEN.append(('t49b_kriechen_bettung_einzellast', f'K{_k}: Kriechen mit Bettung: {_text} / Zwilling mit Knotenfedern',
                           1.0, _tol, _f))
for _text, _spalte in (('w Feldmitte', 5), ('M Feldmitte', 3)):
    PRUEFUNGEN.append(('t49c_kriechen_bettung_10_elemente', f'K1: Kriechen mit Bettung, 10 Elemente: {_text} / 40 Elemente (t49b)', 1.0, 0.003,
                       lambda z, s=_spalte: _kw(z, 1, '1.5', -1, s) / _kw(lies('t49b_kriechen_bettung_einzellast', ORDNER[0]), 1, '1.20', -1, s)))

# T48: Bettung und Schubbettung beim Schichtenstab (k0 ∫ w_a w_b + k1 ∫ w_a' w_b' über alle Ansätze, auch die inneren),
# Fundamentbalken wie t47 mit EI = 540 000 kNm² aus Schichten; Sollwerte = exakte Lösung (nachrechnung/t47_nachrechnung.py)
for _name, _text, _el, _zeile, _spalte, _soll, _tol in (
        ('t48a_schicht_schubbettung_balken', 'w Feldmitte [mm]', '1.2', -1, 5, 22.741, 0.002),
        ('t48a_schicht_schubbettung_balken', 'w am freien Ende [mm]', '1.1', 0, 5, 12.604, 0.002),
        ('t48a_schicht_schubbettung_balken', 'M Feldmitte [kNm]', '1.2', -1, 3, 998.10, 0.02),
        ('t48a_schicht_schubbettung_balken', 'V am freien Ende = Randkraft −k1 w′ [kN]', '1.1', 0, 2, -32.92, 0.02),
        ('t48a_schicht_schubbettung_balken', 'Pressung Feldmitte −(k0 w − k1 w″) (exakt −146,15) [kN/m]', '1.2', -1, 7, -146.15, 0.02),
        ('t48b_schicht_schubbettung_endfedern', 'Endfedern: w Feldmitte [mm]', '1.2', -1, 5, 20.967, 0.002),
        ('t48b_schicht_schubbettung_endfedern', 'Endfedern: w am Ende [mm]', '1.1', 0, 5, 8.470, 0.002),
        ('t48b_schicht_schubbettung_endfedern', 'Endfedern: M Feldmitte [kNm]', '1.2', -1, 3, 1116.37, 0.02),
        ('t48b_schicht_schubbettung_endfedern', 'Endfedern: V am Ende = kE w − k1 w′ [kN]', '1.1', 0, 2, 27.56, 0.02),
        ('t48b1_schicht1_schubbettung_endfedern', 'Schichtenstab 1, 8 Elemente: w Feldmitte [mm]', '1.4', -1, 5, 20.967, 0.002),
        ('t48b1_schicht1_schubbettung_endfedern', 'Schichtenstab 1, 8 Elemente: M Feldmitte [kNm]', '1.4', -1, 3, 1116.37, 0.05)):
    def _f(z, el=_el, zeile=_zeile, spalte=_spalte):
        return el_wert(z, el, zeile, spalte)
    PRUEFUNGEN.append((_name, 'Schichtenstab mit Schubbettung: ' + _text, _soll, _tol, _f))
PRUEFUNGEN.append(('t48c_schicht_schubbettung_knicken', 'Schichtenstab mit Schubbettung: α_cr = (π²EI/L² + k1)/P',
                   (math.pi ** 2 * 540000 / 25 + 10000) / 10000, 0.01, lambda z: alpha_cr_k(z, 1)))
for _text, _el, _zeile, _spalte in (('w Feldmitte', '1.2', -1, 5), ('w am Ende', '1.1', 0, 5), ('M Feldmitte', '1.2', -1, 3),
                                    ('Pressung Feldmitte', '1.2', -1, 7)):
    def _f(z, el=_el, zeile=_zeile, spalte=_spalte):
        return el_wert(z, el, zeile, spalte) / el_wert(lies('t48d_lin_schicht_schubbettung_zwilling', ORDNER[0]), el, zeile, spalte)
    PRUEFUNGEN.append(('t48d_schicht_nl_schubbettung', f'Schichtenstab nichtlinear mit Schubbettung: {_text} / linearer Zwilling',
                       1.0, 0.002, _f))


# t50: Lastfall-Kategorien (Stufe 7, Schritt 1), PDF-Tabelle „Lastfälle“
def pdf_hat(z, muster):
    return 1.0 if any(re.search(muster, r.strip()) for r in pdf_zeilen(z)) else 0.0
for _muster, _text in ((r'^Lf\s+Bezeichnung\s+Kategorie \(EC 0\)', 'Kopf mit Kategorie'),
                       (r'^1\s+Eigengewicht\s+G ständig\s+–\s+–\s+–\s+ja\s+–$', 'LF 1 ständig, Masse'),
                       (r'^2\s+Büro\s+Nutzlast B Büros\s+0,7\s+0,5\s+0,3\s+ja\s+–$', 'LF 2 Nutzlast B'),
                       (r'^3\s+Wind links\s+Wind\s+0,6\s+0,2\s+0\s+nein\s+–$', 'LF 3 Wind (Gruppe der Datei übergangen)'),
                       (r'^4\s+Wind rechts\s+Wind\s+0,6\s+0,25\s+0,05\s+nein\s+–$', 'LF 4 geänderte ψ')):
    PRUEFUNGEN.append(('t50a_lastfall_kategorien', 'PDF-Text: ' + _text, 1.0, 0.0, lambda z, mu=_muster: pdf_hat(z, mu)))
PRUEFUNGEN.append(('t50b_lastfaelle_alte_datei', 'PDF-Text: alte Datei ohne Kategorie-Spalte', 0.0, 0.0,
                   lambda z: pdf_hat(z, r'Kategorie \(EC 0\)')))
PRUEFUNGEN.append(('t50b_lastfaelle_alte_datei', 'PDF-Text: Bezeichnung LF 2', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'^2\s+Nutzlast$')))


# t51: Massen aus Lasten (Stufe 7, Schritt 2)
PRUEFUNGEN.append(('t51a_lastmassen_streckenlast', 'Masse aus Streckenlast wie t10a: f1 [Hz]', 62.832, 0.006 * 62.832, _freq(0)))
PRUEFUNGEN.append(('t51a_lastmassen_streckenlast', 'Masse aus Streckenlast wie t10a: f3 [Hz]', 251.327, 0.006 * 251.327, _freq(2)))
PRUEFUNGEN.append(('t51a_lastmassen_streckenlast', 'Γz der Eigenform 1 = √(8/π² m L), m L = 3,75 t', math.sqrt(8 / math.pi ** 2 * 3.75), 0.0005,
                   lambda z: eigenwert_spalte(z, 1, 'Γz')))
PRUEFUNGEN.append(('t51a_lastmassen_streckenlast', 'PDF-Text: Summe der Massen aus Lasten 3,75 t', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'^Summe der Massen aus Lasten = 3,75 \[t\]')))
PRUEFUNGEN.append(('t51b_lastmassen_einzellast', 'Einmassenschwinger m = 10 + 0,5·0,3·10 = 11,5 t: f1 [Hz]',
                   math.sqrt(48 * 750000 / 125 / 11.5) / (2 * math.pi), 0.006, _freq(0)))  # Ausgabe auf 0,01 Hz
PRUEFUNGEN.append(('t51b_lastmassen_einzellast', 'PDF-Text: Summe der Massen aus Lasten 11,5 t', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'^Summe der Massen aus Lasten = 11,5 \[t\]')))
PRUEFUNGEN.append(('t51b_lastmassen_einzellast', 'PDF-Text: Knotenmasse 11,50 t in Feldmitte', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'^3\s+11,50$')))
for _name, _m, _text, _regel in (('t51d_lastmassen_schnee_de', 20.0, 'Schnee mit ψ2 = 0,5 (NA), von Hand 0,1 bleibt', 1.0),
                                 ('t51e_lastmassen_schnee_en', 12.6, 'EN 1990: Schnee mit ψ2 der Tabelle', 0.0)):
    PRUEFUNGEN.append((_name, _text + ': f1 [Hz]', math.sqrt(48 * 750000 / 125 / _m) / (2 * math.pi), 0.006, _freq(0)))
    PRUEFUNGEN.append((_name, _text + ': PDF-Text Summe der Massen', 1.0, 0.0,
                       lambda z, mu=r'^Summe der Massen aus Lasten = ' + f'{_m:g}'.replace('.', ',') + r'(,0)? \[t\]': pdf_hat(z, mu)))
    PRUEFUNGEN.append((_name, _text + ': PDF-Text Hinweis Lf 2, 3', _regel, 0.0,
                       lambda z: pdf_hat(z, r'Schnee bei Erdbeben mit ψ2 = 0,5.*: Lf 2, 3$')))
PRUEFUNGEN.append(('t51f_schneehinweis_statisch', 'PDF-Text: Hinweis zur Schneeregel mit Erdbeben-Lastfall', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'Schnee bei Erdbeben mit ψ2 = 0,5.*: Lf 1$')))
PRUEFUNGEN.append(('t51c_lastmassen_schichtenstab', 'Schichtenstab, Masse aus Last wie t39a: f1 [Hz]', _fE(1, 6), 0.01, _freq(0)))
PRUEFUNGEN.append(('t51c_lastmassen_schichtenstab', 'Schichtenstab, Masse aus Last wie t39a: Längsschwingung [Hz]', _fL, 0.01, _freq(2)))


# t52a: Faktor auf den Bauablauf getrennt für ständige (γ_G) und veränderliche (γ_Q) Lastfälle, Handrechnung in modelle.py
# (Nummern der Rechenliste: B1 = 1, B2 = 2, dann die Kombinationen)
for _k, _tab, _z, _sp, _soll in ((4, 'Stabendkräfte', '1', 6, -67.5), (4, 'Lagerreaktionen', '2', 2, 193.5),
                                 (5, 'Stabendkräfte', '1', 6, -60.75), (5, 'Lagerreaktionen', '2', 2, 182.25),
                                 (2, 'Stabendkräfte', '1', 6, -45.0)):
    PRUEFUNGEN.append(('t52a_bau_faktor_g_q', f'K{_k}: {_tab} {_z}, Spalte {_sp}', _soll, 0.01,
                       lambda z, k=_k, t=_tab, zz=_z, sp=_sp: tabellenwert(z, k, t, zz, sp)))
PRUEFUNGEN.append(('t52a_bau_faktor_g_q', 'Hinweis „Faktor 1,35, veränderliche Lastfälle mit Faktor 1,5“', 1.0, 0.0,
                   lambda z: float(sum('Lasten des Bauablaufs mit Faktor 1,35, veränderliche Lastfälle mit Faktor 1,5' in r for r in z))))

# t54a: Antwortspektren (Schritt 1), Handrechnung in modelle.py
def spk(zeilen, id, r, T):
    for z in zeilen:
        t = z.split('\t')
        if t[0] == 'SPK' and t[1] == id and t[2] == r and abs(float(t[3]) - T) < 1e-9:
            return float(t[4])
    return float('nan')


for _id, _r, _T, _soll in (('datei', 'h', 0, 0.6), ('datei', 'h', 0.05, 1.05), ('datei', 'h', 0.1, 1.5), ('datei', 'h', 0.5, 1.5),
                           ('datei', 'h', 1, 0.75), ('datei', 'h', 3, 0.166667), ('datei', 'v', 0, 0.42), ('datei', 'v', 0.1, 1.05),
                           ('datei', 'v', 1, 0.21), ('DIN4149', 'h', 0, 0.72), ('DIN4149', 'h', 0.2, 1.2), ('DIN4149', 'h', 0.6, 0.6),
                           ('EN1998_1', 'h', 0, 0.766667), ('EN1998_1', 'h', 0.4, 1.916667), ('EN1998_1', 'h', 1, 1.15),
                           ('EN1998_1', 'h', 2, 0.575), ('EN1998_1', 'h', 4, 0.2), ('EN1998_1', 'h', 0.5, 2.108333),
                           ('VIER_AESTE', 'h', 0, 0.96), ('VIER_AESTE', 'h', 0.05, 1.344), ('VIER_AESTE', 'h', 0.3, 1.728),
                           ('VIER_AESTE', 'h', 1, 0.6912), ('VIER_AESTE', 'h', 2.2, 0.285620), ('VIER_AESTE', 'h', 2.5, 0.24),
                           ('GFZ_TABELLE', 'h', 0, 0.4905), ('GFZ_TABELLE', 'h', 0.6, 0.858375), ('GFZ_TABELLE', 'h', 2, 0.4905)):
    PRUEFUNGEN.append(('t54a_antwortspektrum', f'{_id} {_r}: S_d({_T}) [m/s²]', _soll, 1e-5,
                       lambda z, i=_id, r=_r, T=_T: spk(z, i, r, T)))


def spk_alle(zeilen, id, r, T):
    """alle Werte S_d(T) eines Spektrums in der Reihenfolge der Ausgabe"""
    w = []
    for z in zeilen:
        t = z.split('\t')
        if t[0] == 'SPK' and t[1] == id and t[2] == r and abs(float(t[3]) - T) < 1e-9:
            w.append(float(t[4]))
    return w


# GFZ-Daten (Text/CSV, JSON): Reihenfolge der Einträge mit T = 0,1: CSV mean, CSV 84 %, JSON mean · 0,5
for _k, _text, _soll in ((0, 'GFZ-CSV mean S(0,1), Einheit g übergangen', 0.9924), (1, 'GFZ-CSV 84 % S(0,1) (Zeilenumbruch)', 1.4905),
                         (2, 'GFZ-JSON mean S(0,1)·0,5', 0.4962)):
    PRUEFUNGEN.append(('t54a_antwortspektrum', _text, _soll, 1e-6,
                       lambda z, k=_k: (spk_alle(z, 'GFZ_TABELLE', 'h', 0.1) + [float('nan')] * 9)[k]))
for _T, _soll in ((0.125, 0.977), (5, 0.019)):
    PRUEFUNGEN.append(('t54a_antwortspektrum', f'GFZ-CSV mean S({_T})', _soll, 1e-6,
                       lambda z, T=_T: spk(z, 'GFZ_TABELLE', 'h', T)))
# DIN EN 1998-1/NA:2023-11, Handrechnung in modelle.py; vertikal seit V3.7.18 Bemessungsspektrum nach EN 3.2.2.5(5):
# a_vg · 2,5/q (hier q = 1,5 des Spektrums, in der Rechnung q_v), vorher elastisch a_vg · 3,0
for _r, _T, _k, _soll in (('h', 0, 0, 0.3432), ('h', 0.05, 0, 0.6006), ('h', 0.5, 0, 0.858), ('h', 1, 0, 0.429), ('h', 3, 0, 0.0953333),
                          ('h', 0.5, 1, 1.287), ('h', 0.2, 0, 1.95), ('h', 0.2, 1, 2.875), ('v', 0.1, 0, 0.462), ('v', 1.4, 0, 0.0565714),
                          ('h', 1, 1, 0.5148), ('h', 0.3, 0, 1.2012), ('h', 1, 2, 0.61875), ('h', 1, 3, 0.495)):
    PRUEFUNGEN.append(('t54a_antwortspektrum', f'NA2023 {_r}: S_d({_T}) Nr. {_k + 1} [m/s²]', _soll, 1e-6,
                       lambda z, r=_r, T=_T, k=_k: (spk_alle(z, 'NA2023', r, T) + [float('nan')] * 5)[k]))
PRUEFUNGEN.append(('t54a_antwortspektrum', 'Datei: Spektrum und Quelle wieder ausgegeben', 1.0, 0.0,
                   lambda z: float(any(r.startswith('SPKD') and '"id":"DIN4149"' in r and '"zone":"3"' in r and
                                       '"quelle_datum":"14.12.2026"' in r for r in z))))

# t54b–e: Ersatzkraftverfahren (Antwortspektrum Schritt 2), Handrechnung in modelle.py
def ek_abschnitt(zeilen):
    """Zeilen des Abschnitts „Antwortspektrum: Ersatzkraftverfahren in x“ (bis zur Meldung zum Lastfall)"""
    for i, z in enumerate(zeilen):
        if z.startswith('## Antwortspektrum: Ersatzkraftverfahren in x'):
            erg = []
            for w in zeilen[i + 1:]:
                if w.startswith('## Lastfall') or w.startswith('LFE') or w.startswith('====='):
                    break
                erg.append(w)
            return erg
    return []


def ek_wert(zeilen, anfang):
    """letzte Zahl der Zeile „## <anfang> …“ im Abschnitt, z. B. 'Fb' oder 'T1'"""
    for z in ek_abschnitt(zeilen):
        if z.startswith('## ' + ('T1' if anfang == 'Sd' else anfang)):
            if anfang == 'T1':
                return zahl(re.search(r'T1 = ([-\d.,]+)', z).group(1))
            if anfang == 'Sd':
                return zahl(re.search(r'Sd\(T1\) = ([-\d.,]+)', z).group(1))
            return zahl(re.findall(r'([-\d.,]+) kN', z)[-1])
    return float('nan')


def lfe(zeilen, tag, *schluessel):
    """Px der Zeile tag (LFE1K/LFE1S/LFE2K) mit den ersten Feldern schluessel"""
    for z in zeilen:
        t = z.split('\t')
        if t[0] == tag and all(t[1 + i] == k for i, k in enumerate(schluessel)):
            return float(t[3] if tag.endswith('K') else t[4])
    return float('nan')


def zaehle(zeilen, text):
    return float(sum(text in z for z in zeilen))


def ek_pdf(zeilen):
    if '=====PDF=====' not in zeilen:
        return float('nan')
    pdf = zeilen[zeilen.index('=====PDF====='):]
    return float(any('Ersatzkraftverfahren in x' in r for r in pdf)) + float(any(re.search(r'10,000 +1,000 +15,000', r) for r in pdf))


_HL = 'Hinweis: λ = 0,85 gilt nur'
_HT = 'nicht erfüllt; das multimodale Verfahren verwenden'
for _m, _text, _soll, _tol, _f in (
        ('t54b_ersatzkraft_einmassenschwinger', 'T_1 [s]', 0.41888, 0.0005, lambda z: ek_wert(z, 'T1')),
        ('t54b_ersatzkraft_einmassenschwinger', 'S_d(T_1) Plateau [m/s²]', 1.5, 1e-4, lambda z: ek_wert(z, 'Sd')),
        ('t54b_ersatzkraft_einmassenschwinger', 'F_b [kN]', 15.0, 0.001, lambda z: ek_wert(z, 'Fb')),
        ('t54b_ersatzkraft_einmassenschwinger', 'PDF: Abschnitt und Zeile m = 10, s = 1, F = 15', 2.0, 0.0, lambda z: ek_pdf(z)),
        ('t54c_ersatzkraft_T1_von_hand', 'T_1 von Hand 1,2 s, λ 0,85: F_b [kN]', 5.3125, 0.001, lambda z: ek_wert(z, 'Fb')),
        ('t54c_ersatzkraft_T1_von_hand', 'Lastfall E: Knotenlast am Kopf Px [kN]', 5.3125, 1e-5, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54c_ersatzkraft_T1_von_hand', 'Hinweis λ (T_1 > 2 T_C)', 1.0, 0.0, lambda z: zaehle(ek_abschnitt(z), _HL)),
        ('t54c_ersatzkraft_T1_von_hand', 'zweite Rechnung: „enthält schon“, Last unverändert', 5.3125, 1e-5,
         lambda z: lfe(z, 'LFE2K', '1', '2') if 'LFE2MELDUNG\t1' in z else float('nan')),
        ('t54c_ersatzkraft_T1_von_hand', 'zweite Rechnung: nur eine Last in Lastfall 2', 1.0, 0.0,
         lambda z: float(sum(r.startswith('LFE2K') for r in z) + sum(r.startswith('LFE2S') for r in z))),
        ('t54d_ersatzkraft_eigenform_na2011', 'T_1 [s]', 0.844592, 0.0005, lambda z: ek_wert(z, 'T1')),
        ('t54d_ersatzkraft_eigenform_na2011', 'NA 2011: S_d(T_1) [m/s²]', 0.532803, 0.0005, lambda z: ek_wert(z, 'Sd')),
        ('t54d_ersatzkraft_eigenform_na2011', 'F_b [kN]', 15.98410, 0.001, lambda z: ek_wert(z, 'Fb')),
        ('t54d_ersatzkraft_eigenform_na2011', 'Lastfall E: F_1 bei 3 m (Eigenform) [kN]', 6.32449, 0.001, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54d_ersatzkraft_eigenform_na2011', 'Lastfall E: F_2 bei 6 m (Eigenform) [kN]', 9.65961, 0.001, lambda z: lfe(z, 'LFE1K', '2', '2')),
        ('t54d_ersatzkraft_eigenform_na2011', 'keine Hinweise (T_1 ≤ 4 T_C, λ = 1)', 0.0, 0.0, lambda z: zaehle(ek_abschnitt(z), 'Hinweis')),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'F_b mit λ = 0,85 [kN]', 6.038426, 0.001, lambda z: ek_wert(z, 'Fb')),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'Lastfall E: Einzellast am Stab bei x = 3 m (global x) [kN]', 3.019213, 0.001, lambda z: lfe(z, 'LFE1S', '1', '2', '3')),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'Lastfall E: Knotenlast am Kopf [kN]', 3.019213, 0.001, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'Hinweise T_1 > 4 T_C und λ', 2.0, 0.0, lambda z: zaehle(ek_abschnitt(z), _HT) + zaehle(ek_abschnitt(z), _HL)),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'Lastfall E: Lastfall 2 von 2, Kategorie AE', 1.0, 0.0,
         lambda z: float('LFE\t2\t2\tE Ersatzkraft x\tAE' in z)),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'zweite Rechnung: „enthält schon“', 1.0, 0.0, lambda z: float('LFE2MELDUNG\t1' in z)),
        ('t54e_ersatzkraft_linear_zwischenknoten', 'statisch LF 2: M_Fuß [kNm]', -27.17, 0.011,
         lambda z: wert(z[z.index('=====STATISCH====='):], 'Lagerreaktionen', '1', 3, '## Lastfall 2')),
        ('t54f_ersatzkraft_lastfall_ersetzen', 'alte Last 99 kN ersetzt: Px [kN]', 15.0, 1e-5, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54f_ersatzkraft_lastfall_ersetzen', 'eine Last, kein neuer Lastfall', 1.0, 0.0,
         lambda z: float(sum(r.startswith('LFE1K') for r in z) == 1 and 'LFE\t2\t2\tE Ersatzkraft x\tAE' in z))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t54k–m: Anhang NA.D, Handrechnung in modelle.py
_HV = 'die Voraussetzungen von NA.D.1'
for _m, _text, _soll, _tol, _f in (
        ('t54k_ersatzkraft_na_d1_u_torsion', 'T_1 = 2 √u [s]', 0.421637, 0.0005, lambda z: ek_wert(z, 'T1')),
        ('t54k_ersatzkraft_na_d1_u_torsion', 'u = 10·10/2250 [mm]', 44.444, 0.01,
         lambda z: next((zahl(re.search(r'u = ([-\d.,]+) mm', r).group(1)) for r in ek_abschnitt(z) if 'u = ' in r and ' mm' in r), float('nan'))),
        ('t54k_ersatzkraft_na_d1_u_torsion', 'S_d Plateau mit q = 2 [m/s²]', 0.6435, 1e-4, lambda z: ek_wert(z, 'Sd')),
        ('t54k_ersatzkraft_na_d1_u_torsion', 'F_b (Gl. NA.D.1) [kN]', 6.435, 0.001,
         lambda z: next((zahl(re.findall(r'([-\d.,]+) kN', r)[-1]) for r in ek_abschnitt(z) if r.startswith('## Fb')), float('nan'))),
        ('t54k_ersatzkraft_na_d1_u_torsion', 'Lastfall E mit Torsion 1,15 F_b [kN]', 7.40025, 1e-4, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54k_ersatzkraft_na_d1_u_torsion', 'Hinweise q ≤ 1,5, Voraussetzungen, Torsionszeile', 3.0, 0.0,
         lambda z: zaehle(ek_abschnitt(z), 'q höchstens 1,5') + zaehle(ek_abschnitt(z), _HV) + zaehle(ek_abschnitt(z), 'Torsion nach NA.D.4(1)')),
        ('t54l_ersatzkraft_na_d3_linear', 'S_dmax = S_aP,R S γ_I / 1,5 [m/s²]', 1.188, 1e-4,
         lambda z: next((zahl(re.search(r'= ([-\d.,]+) m/s²', r).group(1)) for r in ek_abschnitt(z) if r.startswith('## Sdmax')), float('nan'))),
        ('t54l_ersatzkraft_na_d3_linear', 'F_b = S_dmax M (Gl. NA.D.3) [kN]', 35.64, 0.001,
         lambda z: next((zahl(re.findall(r'([-\d.,]+) kN', r)[-1]) for r in ek_abschnitt(z) if r.startswith('## Fb')), float('nan'))),
        ('t54l_ersatzkraft_na_d3_linear', 'Lastfall E: F bei 3 m [kN]', 17.82, 1e-4, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54l_ersatzkraft_na_d3_linear', 'Lastfall E: F am Kopf [kN]', 17.82, 1e-4, lambda z: lfe(z, 'LFE1K', '2', '2')),
        ('t54l_ersatzkraft_na_d3_linear', 'nur Hinweis Voraussetzungen (kein T_1-, q-, γ_I-Hinweis)', 1.0, 0.0,
         lambda z: float(sum(r.startswith('## Hinweis') for r in ek_abschnitt(z)))),
        ('t54m_ersatzkraft_na_d3_falsches_spektrum', 'Fehler: Gl. NA.D.3 braucht NA:2023-11, kein Lastfall E', 1.0, 0.0,
         lambda z: float(zaehle(ek_abschnitt(z), 'Gl. NA.D.3 braucht') == 1 and not any(r.startswith('LFE1K') for r in z)))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t54n: Berechnungsart „statisch + Erdbeben“ mit Th. II. O., Handrechnung in modelle.py
_GZ = 'Grundzustand nach Theorie II. Ordnung bzw. nichtlinear, E linear'
for _m, _text, _soll, _tol, _f in (
        ('t54n_erdbeben_statisch_th2', 'Lastfall E angelegt (leerer Lastfall 2 bleibt): Px [kN]', 15.0, 1e-5, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t54n_erdbeben_statisch_th2', 'Kombination 1 = LF 1 + E nach Th. II. O.: M_Fuß [kNm]', -63.572, 0.011,
         lambda z: wert(z[z.index('=====STATISCH====='):], 'Lagerreaktionen', '1', 3)),
        ('t54n_erdbeben_statisch_th2', 'Kombination 1: Ax\' = −F_b [kN]', 15.0, 0.006,
         lambda z: abs(wert(z[z.index('=====STATISCH====='):], 'Lagerreaktionen', '1', 1))),
        ('t54n_erdbeben_statisch_th2', 'Grundzustand K1 nach Th. II. O. (seit V3.7.23, Hinweis Näherung)', 1.0, 0.0,
         lambda z: float('MMSTATIK\tKombination 1' in z and any(_GZ in r for r in z))),
        ('t54n_erdbeben_statisch_th2', 'multimodal E: Ma = 15 · 4 [kNm]', 60.0, 1e-5, lambda z: mm(z, 'MMS', '1', 2)),
        ('t54n_erdbeben_statisch_th2', 'zweite Rechnung: „enthält schon“', 1.0, 0.0, lambda z: float('LFE2MELDUNG\t1' in z))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t54g–j: multimodales Antwortspektrumverfahren (Schritt 3), Nachrechnung mit 2 Freiheitsgraden in modelle.py
def mm(zeilen, tag, schluessel, spalte):
    """Wert der Zeile tag (MMF/MMK/MML/MMS) mit dem ersten Feld schluessel, Spalte 0-basiert nach dem Schlüssel;
    bei MMV ohne Schlüssel (schluessel None)"""
    for z in zeilen:
        t = z.split('\t')
        if t[0] != tag:
            continue
        if schluessel is None:
            return float(t[1 + spalte])
        if t[1] == schluessel:
            return float(t[2 + spalte])
    return float('nan')


def mmh(zeilen, stab, x, was):
    """Momentenhüllkurve wie gezeichnet: was = 'stat' ((max+min)/2) oder 'E' ((max-min)/2)"""
    for z in zeilen:
        t = z.split('\t')
        if t[0] == 'MMH' and t[1] == stab and abs(float(t[2]) - x) < 1e-6:
            mx, mn = float(t[3]), float(t[4])
            return (mx + mn) / 2 if was == 'stat' else (mx - mn) / 2
    return float('nan')


# t54o/p: Grundzustand bei Th. II. O. bzw. nichtlinear (Handrechnung in modelle.py)
for _m, _stat in (('t54o_grundzustand_th2', -42.38109), ('t54p_grundzustand_nichtlinear', -40.0)):
    for _text, _soll, _tol, _f in (
            ('Grundzustand Kombination 1', 1.0, 0.0, lambda z: float('MMSTATIK\tKombination 1' in z)),
            ('Hinweis Näherung (E linear)', 1.0, 0.0, lambda z: float(any(_GZ in r for r in z))),
            ('E: M_Fuß = 15 · 4 [kNm]', 60.0, 1e-5, lambda z: mm(z, 'MMS', '1', 2)),
            ('Hüllkurve: (max+min)/2 = stat M_Fuß [kNm]', _stat, 0.02, lambda z: mmh(z, '1', 0.0, 'stat')),
            ('Hüllkurve: (max−min)/2 = E(M_Fuß) [kNm]', 60.0, 1e-4, lambda z: mmh(z, '1', 0.0, 'E'))):
        PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

_MG, _MH, _MI, _MJ = 't54g_multimodal_cqc', 't54h_multimodal_srss_kombination', 't54i_multimodal_eine_eigenform', 't54j_multimodal_srss_hinweis'
for _m, _text, _soll, _tol, _f in (
        (_MG, 'T_1 [s]', 0.844592, 1e-5, lambda z: mm(z, 'MMF', '1', 0)),
        (_MG, 'T_2 [s]', 0.163964, 1e-5, lambda z: mm(z, 'MMF', '2', 0)),
        (_MG, 'S_d(T_2) Plateau [m/s²]', 1.5, 1e-9, lambda z: mm(z, 'MMF', '2', 1)),
        (_MG, 'M*_1 [t]', 22.54829, 1e-4, lambda z: mm(z, 'MMF', '1', 3)),
        (_MG, 'M*_2 [t]', 7.45171, 1e-4, lambda z: mm(z, 'MMF', '2', 3)),
        (_MG, 'CQC: Fußschub E(ΣA_x) [kN]', 16.42739, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        (_MG, 'CQC: Lager Ax\' [kN]', 16.42739, 1e-4, lambda z: mm(z, 'MML', '1', 0)),
        (_MG, 'CQC: M_Fuß (Stab 1 Ma) [kNm]', 60.36606, 1e-4, lambda z: mm(z, 'MMS', '1', 2)),
        (_MG, 'CQC: M bei 3 m (Stab 2 Ma) [kNm]', 27.18782, 1e-4, lambda z: mm(z, 'MMS', '2', 2)),
        (_MG, 'CQC: u Kopf [mm]', 13.12303, 1e-4, lambda z: mm(z, 'MMK', '3', 0) * 1000),
        (_MG, 'CQC: u bei 3 m [mm]', 4.33288, 1e-4, lambda z: mm(z, 'MMK', '2', 0) * 1000),
        (_MG, 'Hüllkurve ohne Grundzustand: max = −min = E(M_Fuß)', 60.36606, 1e-4, lambda z: mmh(z, '1', 0.0, 'E') if abs(mmh(z, '1', 0.0, 'stat')) < 1e-9 else float('nan')),
        (_MG, 'keine Hinweise (100 % Masse, CQC)', 0.0, 0.0, lambda z: float(sum(r.startswith('MMHINWEIS') for r in z))),
        (_MG, 'Ergebnis-Tab und PDF: Abschnitt', 2.0, 0.0,
         lambda z: float('## Antwortspektrum: multimodales Verfahren in x' in z) + float(any('multimodales Verfahren in x' in r for r in z[z.index('=====PDF====='):]) if '=====PDF=====' in z else 0)),
        (_MH, 'SRSS: Fußschub [kN]', 16.40940, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        (_MH, 'SRSS: M_Fuß [kNm]', 60.32979, 1e-4, lambda z: mm(z, 'MMS', '1', 2)),
        (_MH, 'SRSS: M bei 3 m [kNm]', 27.21656, 1e-4, lambda z: mm(z, 'MMS', '2', 2)),
        (_MH, 'SRSS: u Kopf [mm]', 13.12385, 1e-4, lambda z: mm(z, 'MMK', '3', 0) * 1000),
        (_MH, 'Grundzustand Kombination 1', 1.0, 0.0, lambda z: float('MMSTATIK\tKombination 1' in z)),
        (_MH, 'Hüllkurve: (max+min)/2 = stat M_Fuß (1,5·10·6, Konv. I) [kNm]', -90.0, 1e-6, lambda z: mmh(z, '1', 0.0, 'stat')),
        (_MH, 'Hüllkurve: (max−min)/2 = E(M_Fuß) [kNm]', 60.32979, 1e-4, lambda z: mmh(z, '1', 0.0, 'E')),
        (_MH, 'Hüllkurve bei 3 m: stat [kNm]', -45.0, 1e-6, lambda z: mmh(z, '1', 3.0, 'stat')),
        (_MH, 'keine Hinweise (Perioden getrennt)', 0.0, 0.0, lambda z: float(sum(r.startswith('MMHINWEIS') for r in z))),
        (_MI, 'eine Eigenform: M_Fuß = Eigenform 1 [kNm]', 57.82214, 1e-4, lambda z: mm(z, 'MMS', '1', 2)),
        (_MI, 'Hinweis < 90 % Masse', 1.0, 0.0, lambda z: float(sum(r.startswith('MMHINWEIS') and 'gefordert sind 90 %' in r for r in z))),
        (_MI, 'Grundzustand Lastfall 1: stat M_Fuß [kNm]', -60.0, 1e-6, lambda z: mmh(z, '1', 0.0, 'stat')),
        (_MI, 'mit Ersatzkraftverfahren: Lastfall E angelegt', 1.0, 0.0, lambda z: float(any('Ersatzkraftverfahren: F_b' in r for r in z))),
        (_MJ, 'SRSS-Hinweis T_2 > 0,9 T_1', 1.0, 0.0, lambda z: float(sum(r.startswith('MMHINWEIS') and 'CQC verwenden' in r for r in z))),
        (_MJ, 'getrennte Stützen: M_Fuß Stütze 2 nur aus ihrer Eigenform [kNm]', 42.44455, 1e-3, lambda z: mm(z, 'MML', '3', 2))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t55a: „statisch + Erdbeben“ mit Bauablauf (Gelenke schließen) und Umhüllender ±E, Sollwerte aus
# nachrechnung/t55_nachrechnung.py (eigenes Stabwerksprogramm, konsistente Masse des Riegels). Interne Nummern
# (interne_nummern): B1, B2 = Kombination 1, 2; K1, K2 = Kombination 3, 4
_E = 't55a_erdbeben_bauablauf_umhuellende'


def huelle_el(zeilen, name, element, zeile, spalte):
    """Wert und maßgebende Kombination aus der Tabelle der Umhüllenden name, Element element"""
    t = tabelle(huelle_teil(zeilen, name), None, element)
    zelle = [r for r in t if r[0].strip() == zeile][0][spalte].strip()
    m = re.match(r'([-\d.,]+)\s*(?:\((\w+)\))?', zelle)
    return zahl(m.group(1)), m.group(2) or ''


for _text, _soll, _tol, _f in (
        ('B1: Riegel als Einfeldträger, M Mitte = 20·6²/8 [kNm]', 90.0, 0.006,
         lambda z: zahl([r for r in tabelle(ab_ueberschrift(z, '## Kombination 1'), None, 3) if r[0] == '3,00'][0][3])),
        ('B2: Rahmenecke M [kNm]', -22.4685, 0.006, lambda z: wert(z, 'Stabendkräfte', '3', 3, '## Kombination 2')),
        ('B2: Riegel M Mitte = 90 + 45 − 22,4685 (ohne N·w, bis V3.7.7 112,55) [kNm]', 112.5315, 0.006,
         lambda z: zahl([r for r in tabelle(ab_ueberschrift(z, '## Kombination 2'), None, 3) if r[0] == '3,00'][0][3])),
        ('Eigenwerte am Endsystem (Gelenke zu): T_1 [s] (bis V3.7.7 0,25403, Gelenkfeder zu weich)', 0.2522808, 2e-6,
         lambda z: mm(z, 'MMF', '1', 0)),
        ('T_2 symmetrische Riegelschwingung [s]', 0.0838003, 2e-6, lambda z: mm(z, 'MMF', '2', 0)),
        ('M*_x Eigenform 1 [t]', 17.89469, 1e-4, lambda z: mm(z, 'MMF', '1', 3)),
        ('F_b = S_d(T_1) · 18 t [kN]', 14.2698, 0.006, lambda z: ek_wert(z, 'Fb')),
        ('Lastfall E: F an Knoten 2 = F_b/2 [kN]', 7.134907, 1e-4, lambda z: lfe(z, 'LFE1K', '1', '3')),
        ('Lastfall E: F an Knoten 3 = F_b/2 [kN]', 7.134907, 1e-4, lambda z: lfe(z, 'LFE1K', '2', '3')),
        ('K1 = Ende B2 + E: My Lager 1 [kNm]', -5.9661, 0.006, lambda z: wert(z, 'Lagerreaktionen', '1', 3, '## Kombination 3')),
        ('K1: Ax Lager 4 [kN]', 15.5448, 0.006, lambda z: wert(z, 'Lagerreaktionen', '4', 1, '## Kombination 3')),
        ('K1: My Lager 4 [kNm]', -28.3084, 0.006, lambda z: wert(z, 'Lagerreaktionen', '4', 3, '## Kombination 3')),
        ('K2 = Ende B2 − E: Ax Lager 1 [kN]', -15.5448, 0.006, lambda z: wert(z, 'Lagerreaktionen', '1', 1, '## Kombination 4')),
        ('K2: Riegel M Anfang [kNm]', -33.8708, 0.006, lambda z: wert(z, 'Stabendkräfte', '3', 3, '## Kombination 4')),
        ('Umhüllende Erdbeben: Stütze 1 Fuß max M (K2) [kNm]', 28.3084, 0.006, lambda z: huelle_el(z, 'Erdbeben', 1, '0,00', 5)[0]),
        ('Umhüllende Erdbeben: Stütze 1 Fuß min M (K1) [kNm]', -5.9661, 0.006, lambda z: huelle_el(z, 'Erdbeben', 1, '0,00', 6)[0]),
        ('Umhüllende Erdbeben: maßgebend K2 / K1 am Fuß', 1.0, 0.0,
         lambda z: float(huelle_el(z, 'Erdbeben', 1, '0,00', 5)[1] == 'K2' and huelle_el(z, 'Erdbeben', 1, '0,00', 6)[1] == 'K1')),
        ('Umhüllende Erdbeben: Riegel Anfang min M (K2) [kNm]', -33.8708, 0.006, lambda z: huelle_el(z, 'Erdbeben', 3, '0,00', 6)[0]),
        ('Umhüllende Erdbeben: Riegel max M bei x = 2,873 (K1) [kNm]', 112.7737, 0.006,
         lambda z: huelle_el(z, 'Erdbeben', 3, '2,873', 5)[0] if huelle_el(z, 'Erdbeben', 3, '2,873', 5)[1] == 'K1' else float('nan')),
        ('Umhüllende Erdbeben: Lager 1 min Ax (K2) [kN]', -15.5448, 0.006,
         lambda z: zahl([r for r in tabelle(huelle_teil(z, 'Erdbeben'), 'Lagerreaktionen') if r[0].strip() == '1' and 'Ax' in r[1]][0][3].split('(')[0])),
        ('multimodal (CQC): Fußschub [kN]', 14.186597, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        ('multimodal: M_Fuß Stütze 1 [kNm]', 17.081227, 1e-4, lambda z: mm(z, 'MML', '1', 2)),
        ('Grundzustand ± E mit Bauablauf (V3.7.10): Kombination 3', 1.0, 0.0, lambda z: float('MMSTATIK\tKombination 3' in z)),
        ('kein Hinweis „Grundzustand nur Th. I. O.“', 0.0, 0.0, lambda z: float(any(_GZ in r for r in z))),
        ('Hüllkurve Stütze 1 Fuß: stat = M_Fuß Ende B2 [kNm]', 11.171157, 1e-4, lambda z: mmh(z, '1', 0.0, 'stat')),
        ('Hüllkurve Stütze 1 Fuß: E [kNm]', 17.081227, 1e-4, lambda z: mmh(z, '1', 0.0, 'E')),
        ('Hüllkurve Riegelanfang: stat = Rahmenecke Ende B2 [kNm]', -22.468463, 1e-4, lambda z: mmh(z, '3', 0.0, 'stat')),
        ('Hüllkurve Riegelanfang: E = E(Stützenkopf) [kNm]', 11.292087, 1e-4, lambda z: mmh(z, '3', 0.0, 'E')),
        ('Hüllkurve Riegelmitte: stat [kNm]', 112.531537, 1e-4, lambda z: mmh(z, '3', 3.0, 'stat'))):
    PRUEFUNGEN.append((_E, _text, _soll, _tol, _f))

# t55b–d: Eigenwerte bei „statisch + Erdbeben“ am System am Ende des Bauablaufs (V3.7.9), nachrechnung/t55_nachrechnung.py
_HE = 'Eigenwerte und Antwortspektrum mit dem System am Ende des Bauablaufs'
for _m, _text, _soll, _tol, _f in (
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Verband ausgebaut: T_1 wie t55a [s] (bis V3.7.8 0,225)', 0.2522808, 2e-6, lambda z: mm(z, 'MMF', '1', 0)),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'F_b wie t55a [kN] (bis V3.7.8 15,98)', 14.2698, 0.006, lambda z: ek_wert(z, 'Fb')),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Lastfall E an Knoten 2 [kN]', 7.134907, 1e-4, lambda z: lfe(z, 'LFE1K', '1', '3')),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'multimodal: Fußschub wie t55a [kN]', 14.186597, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'multimodal: Verband (Stab 4) ohne Anteil', 0.0, 1e-9, lambda z: abs(mm(z, 'MMS', '4', 0))),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'K1 − K2: Ax Lager 4 = 2 · F_b/2 (Rahmen ohne Verband) [kN]', 14.2698, 0.011,
         lambda z: wert(z, 'Lagerreaktionen', '4', 1, '## Kombination 3') - wert(z, 'Lagerreaktionen', '4', 1, '## Kombination 4')),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Eigenform 1 an Knoten 2 wie t55a (ψu)', 0.235, 0.001, lambda z: eigenform_wert(z, 1, '2', 1)),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Hinweis Endsystem', 1.0, 0.0, lambda z: float(any(_HE in r for r in z))),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Grafik Eigenform 1: Linie nur an Stab 1–3, nicht am ausgebauten Verband', 1.0, 0.0,
         lambda z: float(sorted({r.split('\t')[2] for r in z if r.startswith('EFG\t1\t')}) == ['1', '2', '3'])),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Grundzustand Ende von Bauphase 2', 1.0, 0.0, lambda z: float('MMSTATIK\tBauphase 2' in z)),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Hüllkurve Stütze 1 Fuß: stat = Ma Stab 1 in B2 [kNm]', 0.0, 0.006,
         lambda z: mmh(z, '1', 0.0, 'stat') - wert(z, 'Stabendkräfte', '1', 3, '## Kombination 2')),
        ('t55b_erdbeben_bau_verband_ausgebaut', 'Hüllkurve Stütze 1 Fuß: E wie t55a [kNm]', 17.081227, 1e-4, lambda z: mmh(z, '1', 0.0, 'E')),
        ('t55c_erdbeben_bau_lager_entfernt', 'Hilfslager entfernt: T_1 wie t55a [s]', 0.2522808, 2e-6, lambda z: mm(z, 'MMF', '1', 0)),
        ('t55c_erdbeben_bau_lager_entfernt', 'F_b wie t55a [kN]', 14.2698, 0.006, lambda z: ek_wert(z, 'Fb')),
        ('t55c_erdbeben_bau_lager_entfernt', 'multimodal: Fußschub wie t55a [kN]', 14.186597, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        ('t55c_erdbeben_bau_lager_entfernt', 'Grundzustand Lastfall mit Bauablauf: Hinweis, ohne Grundzustand', 1.0, 0.0,
         lambda z: float(any('kein Lastfall; gerechnet ohne Grundzustand' in r for r in z) and 'MMSTATIK\t-' in z)),
        ('t55d_erdbeben_bau_lager_gesetzt', 'Lager in x an C gesetzt: T_1 = Eigenform 3 [s]', 0.0197060, 2e-6, lambda z: mm(z, 'MMF', '3', 0)),
        ('t55d_erdbeben_bau_lager_gesetzt', 'm = Masse am freien Knoten B in x [t]', 9.0, 1e-4,
         lambda z: next((zahl(re.findall(r'· ([-\d.,]+) ·', r)[0]) for r in ek_abschnitt(z) if r.startswith('## Fb')), float('nan'))),
        ('t55d_erdbeben_bau_lager_gesetzt', 'F_b = S_d(T_1) · 9 t [kN]', 5.728248, 0.002, lambda z: ek_wert(z, 'Fb')),
        ('t55d_erdbeben_bau_lager_gesetzt', 'Lastfall E: nur Knoten 2 [kN]', 5.728248, 1e-4, lambda z: lfe(z, 'LFE1K', '1', '3')),
        ('t55d_erdbeben_bau_lager_gesetzt', 'multimodal (CQC, 3 Eigenformen): Fußschub mit Stabmasse [kN]', 8.553512, 1e-4, lambda z: mm(z, 'MMV', None, 0)),
        ('t55d_erdbeben_bau_lager_gesetzt', 'multimodal: E(N) im Riegel am Lager C [kN]', 8.462915, 1e-4, lambda z: mm(z, 'MMS', '3', 3)),
        ('t55d_erdbeben_bau_lager_gesetzt', 'multimodal: E(N) in Riegelmitte (Verlauf im Endsystem) [kN]', 6.324582, 1e-4,
         lambda z: float(next(r for r in z if r.startswith('MMHE\t3\t3.0000')).split('\t')[3]))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t56a/b: Verschiebungen d_s = q_d · d_e und Stockwerksverschiebung, nachrechnung/t56_nachrechnung.py
def vs(zeilen, tag, z, spalte):
    """Zeile tag (VSEEB, VSMGS, …), deren z (bei GS z_oben) gleich z ist; Spalte 0-basiert ab dem ersten Wert"""
    for r in zeilen:
        t = r.split('\t')
        if t[0] != tag:
            continue
        zz = float(t[2] if tag.endswith('GS') else t[1])
        if abs(zz - z) < 1e-6:
            return float(t[1 + spalte])
    return float('nan')
def vs_anzahl(zeilen, tag):
    return float(sum(1 for r in zeilen if r.split('\t')[0] == tag))
_A, _B = 't56a_stockwerk_cqc_ersatzkraft', 't56b_stockwerk_srss_ebene'
for _m, _text, _soll, _tol, _f in (
        (_A, 'multimodal: q_d = q = 1,5', 1.5, 1e-12, lambda z: mm(z, 'VSM', None, 0)),
        (_A, 'multimodal: Ebenen automatisch 0, −3, −6', 3.0, 0.0, lambda z: vs_anzahl(z, 'VSMEB')),
        (_A, 'multimodal: d_e Ebene −3 (CQC) [mm]', 4.332882, 1e-6, lambda z: 1000 * vs(z, 'VSMEB', -3.0, 1)),
        (_A, 'multimodal: d_e Ebene −6 (CQC) [mm]', 13.123034, 1e-6, lambda z: 1000 * vs(z, 'VSMEB', -6.0, 1)),
        (_A, 'multimodal: d_s Ebene −6 = 1,5 d_e [mm]', 19.684551, 2e-6, lambda z: 1000 * vs(z, 'VSMEB', -6.0, 2)),
        (_A, 'multimodal: d_r Geschoss 1 [mm]', 6.499323, 1e-6, lambda z: 1000 * vs(z, 'VSMGS', -3.0, 3)),
        (_A, 'multimodal: d_r Geschoss 2 je Eigenform überlagert [mm]', 13.307350, 1e-6, lambda z: 1000 * vs(z, 'VSMGS', -6.0, 3)),
        (_A, 'multimodal: d_r ν / h Geschoss 2', 0.0022179, 1e-7, lambda z: vs(z, 'VSMGS', -6.0, 4)),
        (_A, 'multimodal: Nachweis erfüllt', 1.0, 0.0, lambda z: vs(z, 'VSMGS', -6.0, 5)),
        (_A, 'Ersatzkraft: d_e Ebene −3 = K⁻¹F [mm]', 5.244764, 1e-6, lambda z: 1000 * vs(z, 'VSEEB', -3.0, 1)),
        (_A, 'Ersatzkraft: d_e Ebene −6 [mm]', 15.734292, 1e-6, lambda z: 1000 * vs(z, 'VSEEB', -6.0, 1)),
        (_A, 'Ersatzkraft: d_r Geschoss 2 [mm]', 15.734292, 1e-6, lambda z: 1000 * vs(z, 'VSEGS', -6.0, 3)),
        (_A, 'Ersatzkraft: größtes d_s am Kopf (Knoten 3) [mm]', 23.601438, 2e-6, lambda z: 1000 * mm(z, 'VSEMAX', None, 0)),
        (_B, 'q_d aus der Eingabe', 3.0, 1e-12, lambda z: mm(z, 'VSM', None, 0)),
        (_B, 'Ebene „-6“ und Fußpunkt', 2.0, 0.0, lambda z: vs_anzahl(z, 'VSMEB')),
        (_B, 'd_r über 6 m (SRSS, q_d = 3) [mm]', 39.371545, 2e-6, lambda z: 1000 * vs(z, 'VSMGS', -6.0, 3)),
        (_B, 'd_r ν / h = 0,0065619', 0.0065619, 1e-7, lambda z: vs(z, 'VSMGS', -6.0, 4)),
        (_B, 'Nachweis nicht erfüllt (α = 0,005)', 0.0, 0.0, lambda z: vs(z, 'VSMGS', -6.0, 5)),
        (_B, 'kein Ersatzkraftverfahren', 1.0, 0.0, lambda z: float('VSE\t-' in z)),
        (_A, 'ν nach Norm: NA:2011 ohne Wert, Empfehlung EN 0,5', 0.5, 1e-12, lambda z: mm(z, 'VSM', None, 1)),
        (_A, 'Hinweis NA:2011 legt ν nicht fest', 1.0, 0.0, lambda z: float(any(r.startswith('VSMHINWEIS') and 'NA:2011-01 legt ν nicht fest' in r for r in z))),
        (_A, 'θ multimodal Geschoss 1: P_tot = 300 kN', 300.0, 1e-6, lambda z: vs(z, 'VSMGS', -3.0, 6)),
        (_A, 'θ multimodal Geschoss 1: V_tot = Fußschub CQC [kN]', 16.427386, 1e-5, lambda z: vs(z, 'VSMGS', -3.0, 7)),
        (_A, 'θ multimodal Geschoss 1', 0.0395639, 1e-7, lambda z: vs(z, 'VSMGS', -3.0, 8)),
        (_A, 'θ multimodal Geschoss 2: V_tot je Eigenform überlagert [kN]', 9.062607, 1e-5, lambda z: vs(z, 'VSMGS', -6.0, 7)),
        (_A, 'θ multimodal Geschoss 2', 0.0489460, 1e-7, lambda z: vs(z, 'VSMGS', -6.0, 8)),
        (_A, 'θ Ersatzkraft Geschoss 1 (V = F_b)', 0.0492187, 1e-7, lambda z: vs(z, 'VSEGS', -3.0, 8)),
        (_A, 'θ Ersatzkraft Geschoss 2: P_tot = 100 kN', 100.0, 1e-6, lambda z: vs(z, 'VSEGS', -6.0, 6)),
        (_A, 'θ Ersatzkraft Geschoss 2', 0.0656250, 1e-7, lambda z: vs(z, 'VSEGS', -6.0, 8)),
        (_B, 'θ über 6 m (SRSS, q_d = 3): 0,1 < θ ≤ 0,2', 0.1199665, 1e-7, lambda z: vs(z, 'VSMGS', -6.0, 8)),
        (_B, 'Faktor 1/(1 − θ_max) angewandt', 1.1363203, 1e-6, lambda z: mm(z, 'VSMFAKTOR', None, 1)),
        (_B, 'E(ΣA_x) mit Faktor [kN]', 18.646332, 1e-5, lambda z: mm(z, 'MMV', None, 0)),
        (_B, 'E(M) am Fuß mit Faktor [kNm]', 68.553962, 1e-4, lambda z: abs(mm(z, 'MMS', '1', 2))),
        (_B, 'E(u) am Kopf mit Faktor [mm]', 14.912896, 1e-5, lambda z: 1000 * abs(mm(z, 'MMK', '3', 0))),
        (_B, 'd_s-Tabelle ohne Faktor (θ aus den Werten selbst)', 39.371545, 2e-6, lambda z: 1000 * vs(z, 'VSMGS', -6.0, 3)),
        ('t56d_theta_faktor_ersatzkraft', 'θ Ersatzkraft über 6 m (q_d = 3)', 0.1476563, 1e-7, lambda z: vs(z, 'VSEGS', -6.0, 8)),
        ('t56d_theta_faktor_ersatzkraft', 'Faktor 1/(1 − θ_max)', 1.1732356, 1e-6, lambda z: mm(z, 'VSEFAKTOR', None, 1)),
        ('t56d_theta_faktor_ersatzkraft', 'Lastfall E: F bei 3 m × Faktor [kN]', 9.376524, 1e-5, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('t56d_theta_faktor_ersatzkraft', 'Lastfall E: F bei 6 m × Faktor [kN]', 9.376524, 1e-5, lambda z: lfe(z, 'LFE1K', '2', '2')),
        ('t56d_theta_faktor_ersatzkraft', 'zweite Rechnung: Lastfall E unverändert', 1.0, 0.0, lambda z: mm(z, 'LFE2MELDUNG', None, 0)),
        ('t56e_theta_faktor_aus', 'Faktor abgeschaltet: 1', 1.0, 0.0, lambda z: mm(z, 'VSEFAKTOR', None, 1)),
        ('t56e_theta_faktor_aus', 'θ trotzdem berechnet', 0.1476563, 1e-7, lambda z: mm(z, 'VSEFAKTOR', None, 0)),
        ('t56e_theta_faktor_aus', 'Lastfall E: F ohne Faktor [kN]', 7.992021, 1e-5, lambda z: lfe(z, 'LFE1K', '2', '2')),
        ('t56f_ds_elastisch_begrenzt', 'T_1 (größte effektive Masse) [s]', 1.689185, 1e-5, lambda z: mm(z, 'VSM', None, 4)),
        ('t56f_ds_elastisch_begrenzt', 'Grenze aus dem elastischen Spektrum aktiv (Faktor 1)', 1.0, 0.0, lambda z: mm(z, 'VSM', None, 6)),
        ('t56f_ds_elastisch_begrenzt', 'multimodal: d_s Ebene −6 begrenzt [mm]', 100.609927, 1e-5, lambda z: 1000 * vs(z, 'VSMEB', -6.0, 2)),
        ('t56f_ds_elastisch_begrenzt', 'multimodal: Ebene −6 als begrenzt markiert', 1.0, 0.0, lambda z: vs(z, 'VSMEB', -6.0, 5)),
        ('t56f_ds_elastisch_begrenzt', 'multimodal: d_s Ebene −3 begrenzt [mm]', 33.218761, 1e-5, lambda z: 1000 * vs(z, 'VSMEB', -3.0, 2)),
        ('t56f_ds_elastisch_begrenzt', 'multimodal: d_r Geschoss 2 begrenzt [mm]', 68.015344, 1e-5, lambda z: 1000 * vs(z, 'VSMGS', -6.0, 3)),
        ('t56f_ds_elastisch_begrenzt', 'Ersatzkraft: d_s Ebene −6 = S_e/S_d · d_e [mm]', 120.629573, 1e-5, lambda z: 1000 * vs(z, 'VSEEB', -6.0, 2)),
        ('t56f_ds_elastisch_begrenzt', 'Ersatzkraft: d_r Geschoss 2 [mm]', 80.419715, 1e-5, lambda z: 1000 * vs(z, 'VSEGS', -6.0, 3)),
        ('t56f_ds_elastisch_begrenzt', 'Ersatzkraft: größtes d_s begrenzt [mm]', 120.629573, 1e-5, lambda z: 1000 * mm(z, 'VSEMAX', None, 0)),
        ('t56h_ds_ohne_begrenzung', 'ohne Begrenzung: Faktor 0', 0.0, 0.0, lambda z: mm(z, 'VSM', None, 6)),
        ('t56h_ds_ohne_begrenzung', 'multimodal: d_s Ebene −6 = 6 d_e [mm]', 118.213316, 1e-5, lambda z: 1000 * vs(z, 'VSMEB', -6.0, 2)),
        ('t56h_ds_ohne_begrenzung', 'Ersatzkraft: d_s Ebene −6 = 6 d_e [mm]', 141.75, 1e-5, lambda z: 1000 * vs(z, 'VSEEB', -6.0, 2)),
        ('t56g_qd_anhang_b', 'multimodal: q_d nach Anhang B', 1.5616220, 1e-6, lambda z: mm(z, 'VSM', None, 0)),
        ('t56g_qd_anhang_b', 'Ersatzkraft: q_d nach Anhang B', 1.5616220, 1e-6, lambda z: mm(z, 'VSE', None, 0)),
        ('t56g_qd_anhang_b', 'Grenze mit Anhang B: 3-fach (B.11)', 3.0, 0.0, lambda z: mm(z, 'VSM', None, 6)),
        ('t56g_qd_anhang_b', 'multimodal: d_s Ebene −6 [mm]', 5.767694, 1e-5, lambda z: 1000 * vs(z, 'VSMEB', -6.0, 2)),
        ('t56g_qd_anhang_b', 'multimodal: d_r Geschoss 2 [mm]', 3.881894, 1e-5, lambda z: 1000 * vs(z, 'VSMGS', -6.0, 3)),
        ('t56g_qd_anhang_b', 'Ersatzkraft: d_s Ebene −6 [mm]', 6.917498, 1e-5, lambda z: 1000 * vs(z, 'VSEEB', -6.0, 2)),
        ('t56g_qd_anhang_b', 'nicht begrenzt', 0.0, 0.0, lambda z: vs(z, 'VSEEB', -6.0, 5)),
        ('t56a_stockwerk_cqc_ersatzkraft', 'NA 2011, Abfall/Plateau: S_e/S_d = q, Grenze greift nicht', 0.0, 0.0, lambda z: vs(z, 'VSMEB', -6.0, 5)),
        ('t56c_stockwerk_na2023_nu', 'ν nach NA:2023-11 = 0,4', 0.4, 1e-12, lambda z: mm(z, 'VSM', None, 1)),
        ('t56c_stockwerk_na2023_nu', 'q_d = q = 2,0', 2.0, 1e-12, lambda z: mm(z, 'VSM', None, 0)),
        ('t56c_stockwerk_na2023_nu', 'Hinweis: Nachweis entfällt für Kategorie I–III', 1.0, 0.0,
         lambda z: float(any(r.startswith('VSMHINWEIS') and 'entfällt der Nachweis der Schadensbegrenzung' in r for r in z)))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t57: Vertikalkomponente des multimodalen Verfahrens und Kombination der Richtungen, nachrechnung/t57_nachrechnung.py
def mmhe(zeilen, stab, x, spalte):
    for r in zeilen:
        t = r.split('\t')
        if t[0] == 'MMHE' and t[1] == stab and abs(float(t[2]) - x) < 1e-6:
            return float(t[3 + spalte])
    return float('nan')
_A, _B, _C = 't57a_vertikal_na2011_30', 't57b_vertikal_srss', 't57c_vertikal_din4149'
for _m, _text, _soll, _tol, _f in (
        (_A, 'z: S_d(T_1) vertikal, a_vg = 0,4, T_C = 0,2, q_v = 1 [m/s²]', 0.3130640, 1e-6, lambda z: mm(z, 'MMZF', '1', 1)),
        (_A, 'z: S_d(T_2) im abfallenden Ast [m/s²]', 0.8015355, 1e-6, lambda z: mm(z, 'MMZF', '2', 1)),
        (_A, 'z: q_1 der Vertikalkomponente', 5.820730e-3, 1e-9, lambda z: mm(z, 'MMZF', '1', 4)),
        (_A, 'x allein: M am Fuß [kNm]', 70.630382, 1e-5, lambda z: mm(z, 'MMXS', '1', 2)),
        (_A, 'z allein: N der Stütze [kN]', 14.231130, 1e-5, lambda z: mm(z, 'MMZS', '1', 0)),
        (_A, 'z allein: M Kragträger an der Stütze [kNm]', 7.064330, 1e-5, lambda z: mm(z, 'MMZS', '2', 2)),
        (_A, 'kombiniert M am Fuß = E_x + 0,3 E_z [kNm]', 74.099407, 1e-5, lambda z: mm(z, 'MMS', '1', 2)),
        (_A, 'kombiniert N Stütze = 0,3 E_x + E_z [kN]', 17.797104, 1e-5, lambda z: mm(z, 'MMS', '1', 0)),
        (_A, 'kombiniert M Kragträger [kNm]', 49.236911, 1e-5, lambda z: mm(z, 'MMS', '2', 2)),
        (_A, 'kombiniert u Kragende [mm]', 4.247278, 1e-5, lambda z: 1000 * mm(z, 'MMK', '3', 0)),
        (_A, 'kombiniert w Kragende [mm]', 11.537283, 1e-5, lambda z: 1000 * mm(z, 'MMK', '3', 1)),
        (_A, 'kombiniert E(ΣA_x) [kN]', 34.767928, 1e-5, lambda z: mm(z, 'MMV', None, 0)),
        (_A, 'kombiniert E(ΣA_z) [kN]', 17.797104, 1e-5, lambda z: mm(z, 'MMV', None, 1)),
        (_A, 'Hüllkurve M am Fuß kombiniert [kNm]', 74.099407, 1e-5, lambda z: mmhe(z, '1', 0.0, 2)),
        (_A, 'Hüllkurve N Stütze kombiniert [kN]', 17.797104, 1e-5, lambda z: mmhe(z, '1', 0.0, 0)),
        (_B, 'z: S_d(T_1) mit q_v = 1,5 [m/s²]', 0.2087093, 1e-6, lambda z: mm(z, 'MMZF', '1', 1)),
        (_B, 'SRSS der Richtungen: M am Fuß [kNm]', 71.049833, 1e-5, lambda z: mm(z, 'MMS', '1', 2)),
        (_B, 'SRSS der Richtungen: N Stütze [kN]', 16.043254, 1e-5, lambda z: mm(z, 'MMS', '1', 0)),
        (_B, 'SRSS der Richtungen: w Kragende [mm]', 10.987625, 1e-5, lambda z: 1000 * mm(z, 'MMK', '3', 1)),
        (_C, 'DIN 4149: S_d vertikal mit S = 1,5, 0,7 a_g, Plateau [m/s²]', 1.2624184, 1e-6, lambda z: mm(z, 'MMZF', '2', 1)),
        (_C, 'DIN 4149: N Stütze 0,3 E_x + E_z [kN]', 25.088481, 1e-5, lambda z: mm(z, 'MMS', '1', 0)),
        (_C, 'DIN 4149: M am Fuß [kNm]', 58.436500, 1e-5, lambda z: mm(z, 'MMS', '1', 2)),
        (_C, 'DIN 4149: V Stütze [kN]', 27.222661, 1e-5, lambda z: mm(z, 'MMS', '1', 1))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t58: Strang für die Stabvorverformung (src/pages/strang.ts): mehrere Stäbe, einer umgekehrt, gleich dem Zwilling
#   aus einem Stab mit derselben Parabel und gleicher Elementteilung. M wechselt im umgekehrten Stab das Vorzeichen,
#   darum |M| und |w|.
def max_abs_m(z):
    return max(abs(r[3]) for r in schnittgroessen(z))
ZW58 = {'t58c_strang_bedienung': 't58a_strang_vorverformung_zwilling'}
for _m in ('t58a_strang_vorverformung', 't58b_strang_senkrecht', 't58c_strang_bedienung'):
    PRUEFUNGEN.append((_m, 'Strang: max |M| wie Zwilling (ein Stab), Differenz [kNm]', 0.0, 1e-3,
                       lambda z, m=_m: max_abs_m(z) - max_abs_m(zwilling(ZW58.get(m, m + '_zwilling')))))
    PRUEFUNGEN.append((_m, 'Strang: max |M| (wie t6) [kNm]', 21.150, 0.005, max_abs_m))
    PRUEFUNGEN.append((_m, 'Strang: max |w| wie Zwilling, Differenz [mm]', 0.0, 1e-3,
                       lambda z, m=_m: max(abs(r[5]) for r in schnittgroessen(z))
                       - max(abs(r[5]) for r in schnittgroessen(zwilling(ZW58.get(m, m + '_zwilling'))))))


# t59: Vorspannung beim Schichtenstab (Stufe P1, sofortiger Verbund). Rechteck 30/60, Ec = 33000, A_p = 10 cm²,
#   E_p = 195000, σ_p0 = 1000 MN/m² (P0 = 1 MN). Querschnitt um die Betonschwerachse (Spannglieder zählen nicht zur
#   ideellen Bezugsachse), ideelle Werte mit (E_p − Ec) A_p in e; Gleichgewicht der Vordehnung bei N = M = 0:
#   EA ε0 + ES κ = −P0, ES ε0 + EI κ = −P0 e (ε = ε0 + z κ, z nach unten). Unabhängig von der App gerechnet.
_EC, _EP, _AP, _P0 = 33000.0, 195000.0, 10e-4, 1.0
def _spann_qs(e):
    k = _EP - _EC
    return _EC * 0.18 + k * _AP, k * _AP * e, _EC * 0.3 * 0.6 ** 3 / 12 + k * _AP * e * e
def _spann_eps(e, f=1.0):
    EA, ES, EI = _spann_qs(e)
    d = EA * EI - ES * ES
    return (-f * _P0 * EI + f * _P0 * e * ES) / d, (-EA * f * _P0 * e + ES * f * _P0) / d
def _spann_z(pts, s):
    """Spanngliedverlauf wie in spannglied.ts beschrieben (Parabelzug), unabhängig programmiert; z̄ [cm]"""
    for a, e in zip(pts, pts[1:]):
        if a[0] <= s <= e[0]:
            d = e[0] - a[0]
            if a[2] and e[2]:
                d1 = a[3] * d; d2 = d - d1; a2 = (a[1] - e[1]) / (d2 * d); a1 = -a2 * d2 / d1
                return a[1] + a1 * (s - a[0]) ** 2 if s <= a[0] + d1 else e[1] + a2 * (s - e[0]) ** 2
            if a[2]: return a[1] + (e[1] - a[1]) / d ** 2 * (s - a[0]) ** 2
            if e[2]: return e[1] + (a[1] - e[1]) / d ** 2 * (s - e[0]) ** 2
            return a[1] + (e[1] - a[1]) * (s - a[0]) / d
def _simpson(f, a, b, n=2000):
    h = (b - a) / n
    return h / 3 * (f(a) + f(b) + sum((4 if i % 2 else 2) * f(a + i * h) for i in range(1, n)))
def _spann_sp(e, f=1.0):
    e0, k = _spann_eps(e, f)
    return _EC * (e0 - 0.3 * k), _EC * (e0 + 0.3 * k), f * 1000.0 + _EP * (e0 + e * k)
# a) gerade, e = 20 cm: κ konstant, w(L/2) = κ L²/8, u(L) = ε0 L
_e0, _k = _spann_eps(0.2)
for _m, _f, _ue in (('t59a_spann_gerade', 1.0, '## Lastfall 1'), ('t59e_spann_kombination', 0.9, '## Kombination 2')):
    PRUEFUNGEN.append((_m, f'gerades Spannglied ({_ue[3:]}): w(L/2) = κ L²/8 [mm]', _f * _k * 100 / 8 * 1000, 0.006,
                       lambda z, u=_ue: wert(z, 'Knotenverformungen', '7', 2, u)))
    PRUEFUNGEN.append((_m, f'gerades Spannglied ({_ue[3:]}): u(L) = ε0 L [mm]', _f * _e0 * 10 * 1000, 0.006,
                       lambda z, u=_ue: wert(z, 'Knotenverformungen', '2', 1, u)))
    PRUEFUNGEN.append((_m, f'gerades Spannglied ({_ue[3:]}): N = M = 0 (statisch bestimmt) [kN, kNm]', 0.0, 0.006,
                       lambda z, u=_ue: max(abs(wert(z, 'Stabendkräfte', '1.5', 1, u)), abs(wert(z, 'Stabendkräfte', '1.5', 6, u)))
                       if u == '## Lastfall 1' else max(abs(r[1]) + abs(r[3]) for r in schnittgroessen(z))))
for _i, _t in enumerate(('σc oben', 'σc unten', 'σp')):
    PRUEFUNGEN.append(('t59a_spann_gerade', f'gerades Spannglied: {_t} [N/mm²]', _spann_sp(0.2)[_i], 0.001 if _i < 2 else 0.01,
                       lambda z, i=_i: sp_wert(z, 1.0, i)))
PRUEFUNGEN.append(('t59e_spann_kombination', 'K2 = 0,9 · LF 1: σp in der Tabelle der Schichtspannungen [N/mm²]',
                   _spann_sp(0.2, 0.9)[2], 0.006,
                   lambda z: zahl(tabelle(ab_ueberschrift(z, '## Kombination 2'), 'Schichtspannungen')[3][2])))
# b) Parabel 30 → 50 → 30 cm: w(L/2) = ∫ M̄ κ dx, M̄ = x/2 (Einheitslast in Feldmitte)
_PB = [(0, 30, False, .5), (5, 50, True, .5), (10, 30, False, .5)]
_wb = 2 * _simpson(lambda x: x / 2 * _spann_eps((_spann_z(_PB, x) - 30) / 100)[1], 0, 5) * 1000
PRUEFUNGEN.append(('t59b_spann_parabel', 'Parabel: w(L/2) = ∫ M̄ κ dx [mm]', _wb, 0.006, lambda z: wert(z, 'Knotenverformungen', '7', 2, '## Lastfall 1')))
PRUEFUNGEN.append(('t59b_spann_parabel', 'Parabel: σp bei x = 4 m (e = 19,2 cm) [N/mm²]', _spann_sp(0.192)[2], 0.01, lambda z: sp_wert(z, 0.0, 2)))
PRUEFUNGEN.append(('t59b_spann_parabel', 'Parabel: σc unten bei x = 4 m [N/mm²]', _spann_sp(0.192)[1], 0.001, lambda z: sp_wert(z, 0.0, 1)))
# c) Zweifeldträger, Strang über beide Stäbe: Grundsystem Einfeldträger 20 m, X = Auflagerkraft in der Mitte,
#   M̄ = −x/2; δ10 = ∫ M̄ κ0 dx, δ11 = ∫ M̄² / (EI − ES²/EA) dx (N = 0); Stützmoment = −5 X (Zwangmoment)
_PC = [(0, 30, False, .5), (4, 50, True, .8), (10, 15, True, .2), (16, 50, True, .5), (20, 30, False, .5)]
def _ei_red(e):
    EA, ES, EI = _spann_qs(e)
    return EI - ES * ES / EA
_brk = [0, 4, 8.8, 10, 11.2, 16, 20]
_d10 = sum(_simpson(lambda x: -min(x, 20 - x) / 2 * _spann_eps((_spann_z(_PC, x) - 30) / 100)[1], a, b, 400) for a, b in zip(_brk, _brk[1:]))
_d11 = sum(_simpson(lambda x: (min(x, 20 - x) / 2) ** 2 / _ei_red((_spann_z(_PC, x) - 30) / 100), a, b, 400) for a, b in zip(_brk, _brk[1:]))
_X = -_d10 / _d11
PRUEFUNGEN.append(('t59c_spann_zweifeld', 'Strang über zwei Felder: Zwangmoment über der Stütze [kNm]', -5 * _X * 1000, 0.01,
                   lambda z: wert(z, 'Stabendkräfte', '1.11', 6, '## Lastfall 1')))
PRUEFUNGEN.append(('t59c_spann_zweifeld', 'Strang über zwei Felder: Auflagerkraft Mitte [kN]', _X * 1000, 0.01,
                   lambda z: wert(z, 'Lagerreaktionen', '2', 2, '## Lastfall 1')))
# d) Spannschloss δ_s = 5 mm, beidseitig festgehalten: N = EA δ_s / L = 5940 MN · 0,0005 = 2970 kN, σ = Ec δ_s / L
PRUEFUNGEN.append(('t59d_spann_spannschloss', 'Spannschloss: N = EA δ_s / L [kN]', 2970.0, 0.006, lambda z: wert(z, 'Stabendkräfte', '1.2', 1, '## Lastfall 1')))
for _x in (0.5, 1.0):
    PRUEFUNGEN.append(('t59d_spann_spannschloss', f'Spannschloss: σ = Ec δ_s / L überall (SP x = {_x}) [N/mm²]', 16.5, 1e-4, lambda z, x=_x: sp_wert(z, x, 0)))

# f/g) nichtlinear (Weg bzw. gemischt): Beton linear ohne Zug, Spannstahl elastisch, M = 500 kNm, N = 0 in Feldmitte;
#   Querschnitt mit Druckzone (exakt integriert) und Newton gelöst
def _spann_riss(M):
    def r(e0, k):
        zn = min(max(-e0 / k, -0.3), 0.3) if k != 0 else (0.3 if e0 < 0 else -0.3)
        Nc = _EC * 0.3 * (e0 * (zn + 0.3) + k * (zn * zn - 0.09) / 2)
        Mc = _EC * 0.3 * (e0 * (zn * zn - 0.09) / 2 + k * (zn ** 3 + 0.027) / 3)
        sp = 1000.0 + _EP * (e0 + 0.2 * k)
        return Nc + sp * _AP, Mc + sp * _AP * 0.2 - M, sp
    x = [-1e-4, 1e-3]
    for _ in range(60):
        F = r(*x)[:2]
        J = [[0, 0], [0, 0]]
        for j in range(2):
            y = x[:]; y[j] += 1e-10; G = r(*y)[:2]
            J[0][j] = (G[0] - F[0]) / 1e-10; J[1][j] = (G[1] - F[1]) / 1e-10
        d = J[0][0] * J[1][1] - J[0][1] * J[1][0]
        x = [x[0] - (J[1][1] * F[0] - J[0][1] * F[1]) / d, x[1] - (-J[1][0] * F[0] + J[0][0] * F[1]) / d]
    e0, k = x
    return _EC * (e0 - 0.3 * k), r(e0, k)[2], -e0 / k
_so, _sp, _nl = _spann_riss(0.5)
for _m in ('t59f_spann_nl_weg', 't59g_spann_nl_gemischt'):
    PRUEFUNGEN.append((_m, 'nichtlinear gerissen: σc oben [N/mm²]', _so, 0.002, lambda z: sp_wert(z, 1.0, 0)))
    PRUEFUNGEN.append((_m, 'nichtlinear gerissen: σp [N/mm²]', _sp, 0.02, lambda z: sp_wert(z, 1.0, 2)))
    PRUEFUNGEN.append((_m, 'nichtlinear gerissen: Nulllinie [m ab Achse]', _nl, 1e-4, lambda z: sp_wert(z, 1.0, 3)))

# h) Spannglied über die Bedienung angelegt (Vorbelegung) gleich dem Zwilling aus der Datei und gleich b (Stich)
PRUEFUNGEN.append(('t59h_spann_bedienung', 'Spannglied über die Bedienung: w(L/2) wie Zwilling, Differenz [mm]', 0.0, 1e-3,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1') - wert(zwilling('t59h_spann_bedienung_zwilling'), 'Knotenverformungen', '2', 2, '## Lastfall 1')))
PRUEFUNGEN.append(('t59h_spann_bedienung_zwilling', 'Parabel auf zwei Stäben: w(L/2) wie t59b [mm]', _wb, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1')))

# i) Meldungen
for _t, _such in (('Stab gegen die Richtung des Spannglieds abgewiesen', 'läuft gegen die Richtung des Spannglieds'),
                  ('Vorspannung ohne Spannglied im Stab abgewiesen', 'nur über ein Spannglied')):
    PRUEFUNGEN.append(('t59i_spann_meldungen', _t, 1.0, 0.0, lambda z, s=_such: 1.0 if any(s in l for l in z) else 0.0))

# t60: Biegestab d2beam mit Bewehrung und Spannglied (ideelle Querschnittswerte, ideell.ts), unabhängig gerechnet:
#   Schwerachse z_i aus Beton und Betonstahl, I_i um z_i mit dem Spannglied ((n_p − 1) A_p · Mittel von e² je
#   Teilelement), A_i mit beiden; Vorspannung als Vordehnung: N_V = P a(x), M_V = P a(x) e(x), κ = (M − M_V) / EI_i
_IE, _IES, _IEP, _IP = 33000.0, 200000.0, 195000.0, 1000.0          # MN/m², kN
_in, _inp = _IES / _IE - 1, _IEP / _IE - 1
_izi = (0.18 * 0.3 + _in * 1e-3 * 0.55) / (0.18 + _in * 1e-3)
_iIc = 0.3 * 0.6 ** 3 / 12 + 0.18 * (0.3 - _izi) ** 2 + _in * 1e-3 * (0.55 - _izi) ** 2
_iA = 0.18 + (_in + _inp) * 1e-3
def _ie(pts, x): return _spann_z(pts, x) / 100 - _izi
def _iEI(pts, a, b): return _IE * 1000 * (_iIc + _inp * 1e-3 * _simpson(lambda x: _ie(pts, x) ** 2, a, b, 200) / (b - a))
def _ianteil(x, L, lpt): return 1.0 if lpt <= 0 else max(0.0, min(1.0, x / lpt, (L - x) / lpt))
def _isp(pts, x, EI, N=0.0, M=0.0, f=1.0):
    """Spannungen [N/mm²]: Beton oben, Beton unten, Stahl unten, Spannglied (Gesamtschnittgrößen N, M)"""
    e = _ie(pts, x); I = EI / (_IE * 1000)
    sc = lambda z: ((N - f * _IP) / _iA + (M - f * _IP * e) * z / I) / 1000
    return sc(-_izi), sc(0.6 - _izi), (_in + 1) * sc(0.55 - _izi), (_inp + 1) * sc(e) + f * 1000.0
# a) gerade: w(L/2) = κ L²/8, u(L) = −P L / EA_i; Spannungen in Feldmitte; K2 = 0,9 · LF 1
_EIa = _iEI(_PG := [(0, 50, False, .5), (10, 50, False, .5)], 0, 10)
_ka = -_IP * _ie(_PG, 5) / _EIa
for _ue, _f in (('## Lastfall 1', 1.0), ('## Kombination 2', 0.9)):
    PRUEFUNGEN.append(('t60a_ideell_gerade', f'Biegestab ideell, gerade ({_ue[3:]}): w(L/2) = κ L²/8 [mm]', _f * _ka * 100 / 8 * 1000, 0.006,
                       lambda z, u=_ue: wert(z, 'Knotenverformungen', '7', 2, u)))
    PRUEFUNGEN.append(('t60a_ideell_gerade', f'Biegestab ideell, gerade ({_ue[3:]}): u(L) = −P L / EA_i [mm]', -_f * _IP * 10 / (_IE * 1000 * _iA) * 1000, 0.006,
                       lambda z, u=_ue: wert(z, 'Knotenverformungen', '2', 1, u)))
    for _i, _t in enumerate(('Beton oben', 'Beton unten', 'Stahl unten', 'Spannglied')):
        _beg = {'Beton oben': 'Beton', 'Beton unten': 'Beton', 'Stahl unten': 'Stahl', 'Spannglied': 'Spannglied'}[_t]
        PRUEFUNGEN.append(('t60a_ideell_gerade', f'Biegestab ideell, gerade ({_ue[3:]}): σ {_t} bei x = 1 m [N/mm²]', _isp(_PG, 1.0, _EIa, f=_f)[_i], 0.006,
                           lambda z, u=_ue, b=_beg, i=_i: zahl([r for r in tabelle(ab_ueberschrift(ab_ueberschrift(z, u), '## Schichtspannungen σ [N/mm²]'), 'Element 1.2 ')
                                                             if r[1].startswith(b)][1 if i == 1 else 0][2])))
# b) Parabel, Teilelemente 0–5 und 5–10 m: w(L/2) = 2 ∫0^5 x/2 κ dx; σ bei x = 2,5 m; g) dasselbe nichtlinear (K1)
_EIb = _iEI(_PP := [(0, 30, False, .5), (5, 50, True, .5), (10, 30, False, .5)], 0, 5)
_wbi = 2 * _simpson(lambda x: x / 2 * -_IP * _ie(_PP, x) / _EIb, 0, 5) * 1000
for _m, _ue in (('t60b_ideell_parabel', '## Lastfall 1'), ('t60g_ideell_parabel_nl', '## Kombination 1')):
    PRUEFUNGEN.append((_m, f'Biegestab ideell, Parabel ({_ue[3:]}): w(L/2) = ∫ M̄ κ dx [mm]', _wbi, 0.006,
                       lambda z, u=_ue: wert(z, 'Knotenverformungen', '3', 2, u)))
_spb = _isp(_PP, 2.5, _EIb)
for _i, _beg, _r in ((0, 'Beton', 0), (1, 'Beton', 1), (2, 'Stahl', 0), (3, 'Spannglied', 0)):
    PRUEFUNGEN.append(('t60b_ideell_parabel', f'Biegestab ideell, Parabel: σ {_beg}{" unten" if _i == 1 else ""} bei x = 2,5 m [N/mm²]', _spb[_i], 0.006,
                       lambda z, b=_beg, r=_r: zahl([q for q in tabelle(ab_ueberschrift(ab_ueberschrift(z, '## Lastfall 1'), '## Schichtspannungen σ [N/mm²]'), 'Element 1.1 ')
                                                    if q[1].startswith(b)][r][3])))
# c/d) Zweifeldträger 2 × 10 m, Teilelemente an den Punkten des Strangs: Grundsystem Einfeldträger 20 m, X = Auflager
#   Mitte, M̄ = −x/2; δ10 = ∫ M̄ κ0 dx, δ11 = ∫ M̄² / EI_k dx (+ ∫ V̄² / G A_s dx mit V̄ = ∓1/2, A_s = 0,833 A_i in d)
_PCi = [(0, 30, False, .5), (4, 50, True, .8), (10, 15, True, .2), (16, 50, True, .5), (20, 30, False, .5)]
_bci = [0, 4, 8.8, 10, 11.2, 16, 20]
_EIc = [_iEI(_PCi, a, b) for a, b in zip(_bci, _bci[1:])]
_d10i = sum(_simpson(lambda x, EI=EI: -min(x, 20 - x) / 2 * -_IP * _ie(_PCi, x) / EI, a, b, 400) for (a, b), EI in zip(zip(_bci, _bci[1:]), _EIc))
_d11i = sum(_simpson(lambda x, EI=EI: (min(x, 20 - x) / 2) ** 2 / EI, a, b, 400) for (a, b), EI in zip(zip(_bci, _bci[1:]), _EIc))
_GAs = _IE * 1000 / (2 * 1.3) * 0.833 * _iA
for _m, _d11 in (('t60c_ideell_zweifeld', _d11i), ('t60d_ideell_zweifeld_schub', _d11i + 20 * 0.25 / _GAs)):
    _Xi = -_d10i / _d11
    PRUEFUNGEN.append((_m, 'Biegestab ideell, Strang über zwei Felder: Zwangmoment über der Stütze [kNm]', -5 * _Xi, 0.01,
                       lambda z: wert(z, 'Stabendkräfte', '1.3', 6, '## Lastfall 1')))
    PRUEFUNGEN.append((_m, 'Biegestab ideell, Strang über zwei Felder: Auflagerkraft Mitte [kN]', _Xi, 0.01,
                       lambda z: wert(z, 'Lagerreaktionen', '2', 2, '## Lastfall 1')))
# e) Übertragungslänge 2 m an beiden Enden: w(L/2) = 2 ∫0^5 x/2 κ dx mit κ = −P a(x) e / EI_i, u(L) = −P ∫ a dx / EA_i
_wei = _simpson(lambda x: min(x * 0.8, 2 * (10 - x) / 10) * -_IP * _ianteil(x, 10, 2) * _ie(_PG, x) / _EIa, 0, 2, 400) * 1000 \
    + _simpson(lambda x: min(x * 0.8, 2 * (10 - x) / 10) * -_IP * _ianteil(x, 10, 2) * _ie(_PG, x) / _EIa, 2, 8, 400) * 1000 \
    + _simpson(lambda x: min(x * 0.8, 2 * (10 - x) / 10) * -_IP * _ianteil(x, 10, 2) * _ie(_PG, x) / _EIa, 8, 10, 400) * 1000
PRUEFUNGEN.append(('t60e_ideell_uebertragung', 'Biegestab ideell, Übertragungslänge 2 m: w(2 m) = ∫ M̄ κ dx [mm]', _wei, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '3', 2, '## Lastfall 1')))
PRUEFUNGEN.append(('t60e_ideell_uebertragung', 'Biegestab ideell, Übertragungslänge 2 m: u(L) [mm]', -_IP * 8 / (_IE * 1000 * _iA) * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 1, '## Lastfall 1')))
PRUEFUNGEN.append(('t60h_ideell_bedienung', 'Biegestab ideell, Spannglied über die Bedienung: w(L/2) wie b [mm]', _wbi, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1')))
# i) Reihenfolge der Elementlasten (Vorspannung vor Streckenlasten): keine Fehlermeldung, Lasten wirken
PRUEFUNGEN.append(('t60i_elementlasten_reihenfolge', 'Vorspannung vor Streckenlasten: keine Meldung „Lastart“', 0.0, 0.0,
                   lambda z: 1.0 if any('Lastart muss' in l for l in z) else 0.0))
PRUEFUNGEN.append(('t60i_elementlasten_reihenfolge', 'Vorspannung vor Streckenlasten: Az = (10 + 6) · 10 / 2 [kN]', 80.0, 0.006,
                   lambda z: wert(z, 'Lagerreaktionen', '1', 2, '## Kombination 1')))
PRUEFUNGEN.append(('t60i_elementlasten_reihenfolge', 'Vorspannung vor Streckenlasten: u(L) = −σ_v L / E [mm]', -10.0 / 30000.0 * 10 * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 1, '## Lastfall 1')))

# t61: Eigenfrequenzen und Zeitverlauf mit K − K_G (Kommentar in modelle.py): Kragstütze mit Kopfmasse 10 t, Ausschwingen
#      ohne Dämpfung u(t) = 10 cos(ω t), ΣAx = k u; ω² = k/m mit k = 3EI/L³ − P/L (P-Δ) bzw. ein Element mit K_G kubisch
def _t61_k(P, pdelta):
    EI, L = 48000.0, 4.0
    if pdelta:
        return 3.0 * EI / L ** 3 - P / L
    a, g = EI / L ** 3, P / (30.0 * L)
    A, B, C = 12.0 * a - 36.0 * g, -6.0 * L * a + 3.0 * L * g, 4.0 * L * L * a - 4.0 * L * L * g
    return A - B * B / C
for _m, _P, _pd in (('t61a_dyn_kg_pdelta', 1000.0, True), ('t61b_dyn_kg_kombination', 1500.0, False),
                    ('t61c_dyn_kg_ausgangszustand', 1000.0, True)):
    _k = _t61_k(_P, _pd); _w = math.sqrt(_k / 10.0)
    for _t in (0.1, 0.2, 0.3, 0.5):
        _u = 10.0 * math.cos(_w * _t)
        PRUEFUNGEN.append((_m, f'K − K_G: u Knoten 2 bei t = {_t} s [mm] = 10 cos(ω t), ω = {_w:.4f}', _u, 0.0015 + 2e-5 * abs(_u),
                           lambda z, t=_t: zv_wert(z, t, 'u Knoten 2')))
    PRUEFUNGEN.append((_m, f'K − K_G: ΣAx bei t = 0 = k · 10 mm [kN], k = {_k:.2f}', _k / 100.0, 0.002,
                       lambda z: zv_wert(z, 0.0, 'ΣAx')))
    PRUEFUNGEN.append((_m, 'K − K_G: Frequenz [Hz]', _w / 2.0 / math.pi, 0.0051, lambda z: eigenwert_spalte(z, 1, 'Frequenz [Hz]')))
PRUEFUNGEN.append(('t61c_dyn_kg_ausgangszustand', 'K − K_G aus dem Ausgangszustand (Lastfall 1), nicht aus Kombination 1', 1.0, 0.0,
                   lambda z: 1.0 if any('Normalkraft aus Lastfall 1' in l for l in z) else 0.0))
PRUEFUNGEN.append(('t61c_dyn_kg_ausgangszustand', 'Ausgangszustand überlagert: ΣAz = P [kN]', 1000.0, 0.01,
                   lambda z: zv_wert(z, 0.3, 'ΣAz')))
PRUEFUNGEN.append(('t61d_dyn_kg_instabil', 'P über der Knicklast: Meldung „instabil“', 1.0, 0.0,
                   lambda z: 1.0 if any('System instabil' in l for l in z) else 0.0))
# t61e/f: FNA mit P-Δ (elastisch-plastische Fußfeder, P = 200 kN), Sollwerte aus nachrechnung/t61_nachrechnung.py
# (direkte Integration; FNA weicht wie bei t29a um etwa 0,02 % ab)
_T61_U = ((0.2, -27.9702), (0.3, -45.4032), (0.5, -53.6952), (0.8, -48.6596), (1.0, -52.6052), (1.5, -51.8276), (2.0, -51.2742))
for _m in ('t61e_fna_kg', 't61f_fna_kg_ausgangszustand'):
    for _t, _u in _T61_U:
        PRUEFUNGEN.append((_m, f'FNA mit P-Δ: u Knoten 2 bei t = {_t} s [mm]', _u, 0.015, lambda z, t=_t: zv_wert(z, t, 'u Knoten 2')))
    PRUEFUNGEN.append((_m, 'FNA mit P-Δ: min u Knoten 2 [mm] (ohne P-Δ −47,76)', -54.4840, 0.015,
                       lambda z: zv_text(z, r'min u Knoten 2 = ([-0-9.,]+) mm')))
    PRUEFUNGEN.append((_m, 'FNA mit P-Δ: Zeitpunkt von min u [s]', 0.45, 1e-6,
                       lambda z: zv_text(z, r'min u Knoten 2 = [-0-9.,]+ mm bei t = ([-0-9.,]+) s')))
PRUEFUNGEN.append(('t61f_fna_kg_ausgangszustand', 'FNA mit P-Δ: Ausgangszustand überlagert, ΣAz = P [kN]', 200.0, 0.01,
                   lambda z: zv_wert(z, 1.0, 'ΣAz')))

# t59/t60: Tabelle Spannglieder (σ_p0, Δσ_p, σ_p, P = σ_p A_p an der Lauflänge s), Schichtenstab und Biegestab ideell
def sg_tab(z, ue, s, spalte, name='SG1'):
    """Wert der Tabelle 'Spannglied name' (Spalten: Element, x, s, z̄, σ_p0, Δσ_p, σ_p, P) in der Zeile mit s"""
    t = tabelle(ab_ueberschrift(z, ue), 'Spannglied ' + name + ' ')
    return zahl([r for r in t if abs(zahl(r[2]) - s) < 1e-6][0][spalte])
for _m, _ue, _s, _soll, _s0 in (('t59a_spann_gerade', '## Lastfall 1', 1.0, _spann_sp(0.2)[2], 1000.0),
                                ('t59e_spann_kombination', '## Kombination 2', 1.0, _spann_sp(0.2, 0.9)[2], 900.0),
                                ('t59b_spann_parabel', '## Lastfall 1', 4.0, _spann_sp(0.192)[2], 1000.0),
                                ('t60b_ideell_parabel', '## Lastfall 1', 2.5, _spb[3], 1000.0),
                                ('t60e_ideell_uebertragung', '## Lastfall 1', 1.0, _isp(_PG, 1.0, _EIa, f=0.5)[3], 500.0),
                                ('t60e_ideell_uebertragung', '## Lastfall 1', 0.0, 0.0, 0.0)):
    _w = f'Tabelle Spannglieder ({_ue[3:]}), s = {_s:g} m:'
    PRUEFUNGEN.append((_m, f'{_w} σ_p [N/mm²]', _soll, 0.01, lambda z, u=_ue, s=_s: sg_tab(z, u, s, 6)))
    PRUEFUNGEN.append((_m, f'{_w} σ_p0 [N/mm²]', _s0, 0.006, lambda z, u=_ue, s=_s: sg_tab(z, u, s, 4)))
    PRUEFUNGEN.append((_m, f'{_w} σ_p0 + Δσ_p − σ_p [N/mm²]', 0.0, 0.011, lambda z, u=_ue, s=_s: sg_tab(z, u, s, 4) + sg_tab(z, u, s, 5) - sg_tab(z, u, s, 6)))
    PRUEFUNGEN.append((_m, f'{_w} P = σ_p A_p (A_p = 10 cm²) [kN]', _soll, 0.01, lambda z, u=_ue, s=_s: sg_tab(z, u, s, 7)))
# PDF (t60e): Tabelle Spannglieder, Zeile s = 1 m (Element 1.1, x = 1 m): σ_p0 = 500, σ_p, P
PRUEFUNGEN.append(('t60e_ideell_uebertragung', 'PDF: Tabelle Spannglieder, Zeile s = 1 m: σ_p [N/mm²]', _isp(_PG, 1.0, _EIa, f=0.5)[3], 0.01,
                   lambda z: zahl([r.split() for r in pdf_teil(z) if r.split()[:3] == ['1.1', '1,00', '1,00']][0][6])))
PRUEFUNGEN.append(('t60e_ideell_uebertragung', 'PDF: Überschrift Spannglieder vorhanden', 1.0, 0.0,
                   lambda z: float(any('Spannglieder' in r and 'A_p' in r for r in pdf_teil(z)))))
PRUEFUNGEN.append(('t60b_ideell_parabel', 'Tabelle Spannglieder, s = 2,5 m: z̄ des Spannglieds [cm]', _spann_z(_PP, 2.5), 0.06,
                   lambda z: sg_tab(z, '## Lastfall 1', 2.5, 3)))

# t62: Spannglied ohne Verbund (P3a), unabhängig mit dem Kraftgrößenverfahren: ΔP = c δ0 / (1 + c (L/EA + ∫ e² dx / EI)),
#   c = E_p A_p / L_p; Querschnitt nur Beton und Betonstahl (ohne Spannglied), Schwerachse z_i wie t60
def dP62(z, lf, name='SG1', spalte='ΔP'):
    """ΔP [kN] bzw. Δσ_p aus der Protokollzeile"""
    for r in z:
        if f'Spannglied {name} ohne Verbund, Lastfall {lf}:' in r:
            return zahl(re.findall(spalte + r' = ([-\d.,]+)', r)[0])
    return float('nan')
_c62 = _IEP * 1000 * 1e-3 / 10
_EA62, _EI62 = _IE * 1000 * (0.18 + _in * 1e-3), _IE * 1000 * _iIc
_M62q = lambda x: 10 * x * (10 - x) / 2
_M62P = lambda x: 50 * 7 / 10 * x if x <= 3 else 50 * 3 / 10 * (10 - x)
def _dP62(e, M, EA, EI, knick=5.0):
    def i(f): return _simpson(f, 0, min(knick, 5), 400) + (_simpson(f, knick, 5, 400) if knick < 5 else 0) + _simpson(f, 5, 10, 400)
    return _c62 * i(lambda x: M(x) * e(x) / EI) / (1 + _c62 * (10 / EA + i(lambda x: e(x) ** 2) / EI))
_ea62 = lambda x: 0.5 - _izi
_a62 = {2: _dP62(_ea62, _M62q, _EA62, _EI62), 3: _dP62(_ea62, _M62P, _EA62, _EI62, 3.0)}
_eb62 = lambda x: (_spann_z(_PP, x) - 30) / 100
_EAb, _EIb62 = 33000e3 * 0.18, 33000e3 * 0.3 * 0.6 ** 3 / 12
_b62 = {2: _dP62(_eb62, _M62q, _EAb, _EIb62), 3: _dP62(_eb62, _M62P, _EAb, _EIb62, 3.0)}
for _m, _w in (('t62a_ohne_verbund_gerade', _a62), ('t62b_ohne_verbund_parabel_schicht', _b62)):
    PRUEFUNGEN.append((_m, 'ohne Verbund: LF 1 (Vorspannung) ΔP = 0 [kN]', 0.0, 0.0011, lambda z: dP62(z, 1)))
    for _lf, _t in ((2, 'Streckenlast'), (3, 'Einzellast')):
        PRUEFUNGEN.append((_m, f'ohne Verbund: {_t}, ΔP nach dem Kraftgrößenverfahren [kN]', _w[_lf], 0.0011, lambda z, l=_lf: dP62(z, l)))
    for _ue, _f in (('## Lastfall 2', (0, 1, 0)), ('## Kombination 1', (1, 1, 1)), ('## Kombination 2', (0.9, 2, 0))):
        _sp = 1000 * _f[0] + _f[1] * _w[2] + _f[2] * _w[3]
        for _s in (0.0, 5.0, 10.0):
            PRUEFUNGEN.append((_m, f'ohne Verbund ({_ue[3:]}), s = {_s:g} m: σ_p konstant über die Länge [N/mm²]', _sp, 0.0061,
                               lambda z, u=_ue, s=_s: sg_tab(z, u, s, 6)))
        PRUEFUNGEN.append((_m, f'ohne Verbund ({_ue[3:]}): σ_p0 [N/mm²]', 1000 * _f[0], 0.0061, lambda z, u=_ue: sg_tab(z, u, 5.0, 4)))
# Verformung: LF 1 w(L/2) aus P = 1000 kN am Querschnitt ohne Spannglied, u(L) = −P L / EA; LF 2 mit ΔP
PRUEFUNGEN.append(('t62a_ohne_verbund_gerade', 'ohne Verbund: LF 1 w(L/2) = −P e L²/(8 EI) [mm]', -1000 * _ea62(0) * 100 / 8 / _EI62 * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '7', 2, '## Lastfall 1')))
PRUEFUNGEN.append(('t62a_ohne_verbund_gerade', 'ohne Verbund: LF 1 u(L) = −P L / EA [mm]', -1000 * 10 / _EA62 * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 1, '## Lastfall 1')))
PRUEFUNGEN.append(('t62a_ohne_verbund_gerade', 'ohne Verbund: LF 2 w(L/2) = 5 q L⁴/(384 EI) − ΔP e L²/(8 EI) [mm]',
                   (5 * 10 * 1e4 / 384 - _a62[2] * _ea62(0) * 100 / 8) / _EI62 * 1000, 0.006, lambda z: wert(z, 'Knotenverformungen', '7', 2, '## Lastfall 2')))
PRUEFUNGEN.append(('t62b_ohne_verbund_parabel_schicht', 'ohne Verbund, Parabel: LF 1 w(L/2) = −∫ M̄ P e dx / EI [mm]',
                   -2 * _simpson(lambda x: x / 2 * 1000 * _eb62(x), 0, 5) / _EIb62 * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '7', 2, '## Lastfall 1')))
# Temperatur: das Spannglied erwärmt sich mit, α_c = 1,0e-5, α_s = 1,2e-5
# Biegestab: Verlängerung aus dem Betonstahl (E_s A_s Δα T_s, um z_i) minus α_s − α_c am Spannglied
_Ns62 = 200000e3 * 1e-3 * 0.2e-5 * 20 * 55 / 60
PRUEFUNGEN.append(('t62a_ohne_verbund_gerade', 'ohne Verbund: Temperatur, α_s = 1,2e-5: ΔP [kN]',
                   _c62 * 10 * (_Ns62 / _EA62 + _Ns62 * (0.55 - _izi) * _ea62(0) / _EI62 - 0.2e-5 * 20 * 50 / 60) / (1 + _c62 * (10 / _EA62 + _ea62(0) ** 2 * 10 / _EI62)),
                   0.0011, lambda z: dP62(z, 4)))
_T62 = _simpson(lambda x: 20 * _spann_z(_PP, x) / 60, 0, 5) * 2
PRUEFUNGEN.append(('t62b_ohne_verbund_parabel_schicht', 'ohne Verbund: Temperatur, ΔP aus α_c − α_s [kN]',
                   _c62 * (1.0e-5 - 1.2e-5) * _T62 / (1 + _c62 * (10 / _EAb + _simpson(lambda x: _eb62(x) ** 2, 0, 10) / _EIb62)), 0.0011,
                   lambda z: dP62(z, 4)))
PRUEFUNGEN.append(('t62a_ohne_verbund_gerade', 'PDF: Spannglied ohne Verbund', 1.0, 0.0, lambda z: float(any('ohne Verbund' in r for r in pdf_teil(z)))))
# c) Zweifeldträger: Unbekannte X (Mittellager) und ΔP; Schnittgrößen am 20-m-Träger, EI konstant, mit Schub
_ec62 = lambda x: _spann_z(_PCi, x) / 100 - _izi
def _ic62(f): return sum(_simpson(f, a, b, 400) for a, b in zip(_bci, _bci[1:]))
_GA62 = _IE * 1000 / (2 * 1.3) * 0.833 * (0.18 + _in * 1e-3)
_mX = lambda x: -min(x, 20 - x) / 2
_mq = lambda x: 75 * x - 5 * x * x if x <= 10 else 25 * (20 - x)
_dXX = _ic62(lambda x: _mX(x) ** 2) / _EI62 + 20 * 0.25 / _GA62
_dXP = _ic62(lambda x: -_mX(x) * _ec62(x)) / _EI62
_dPP = _ic62(lambda x: _ec62(x) ** 2) / _EI62 + 20 / _EA62 + 20 / (_IEP * 1000 * 1e-3)
_dXq = _ic62(lambda x: _mX(x) * _mq(x)) / _EI62 + 10 * (75 - 50) * -0.5 / _GA62 + 10 * -25 * 0.5 / _GA62
_dPq = _ic62(lambda x: -_ec62(x) * _mq(x)) / _EI62
_det = _dXX * _dPP - _dXP ** 2
_X62, _P62 = (-_dXq * _dPP + _dPq * _dXP) / _det, (-_dPq * _dXX + _dXq * _dXP) / _det
PRUEFUNGEN.append(('t62c_ohne_verbund_zweifeld', 'ohne Verbund, Zweifeldträger: LF 1 Zwangmoment über der Stütze [kNm]', 5 * _dXP * 1000 / _dXX, 0.01,
                   lambda z: wert(z, 'Stabendkräfte', '1.3', 6, '## Lastfall 1')))
PRUEFUNGEN.append(('t62c_ohne_verbund_zweifeld', 'ohne Verbund, Zweifeldträger: LF 1 ΔP = 0 [kN]', 0.0, 0.0011, lambda z: dP62(z, 1)))
PRUEFUNGEN.append(('t62c_ohne_verbund_zweifeld', 'ohne Verbund, Zweifeldträger: LF 2 ΔP (2 Unbekannte) [kN]', _P62, 0.0011, lambda z: dP62(z, 2)))
PRUEFUNGEN.append(('t62c_ohne_verbund_zweifeld', 'ohne Verbund, Zweifeldträger: LF 2 Stützmoment [kNm]', 250 - 5 * _X62, 0.01,
                   lambda z: wert(z, 'Stabendkräfte', '1.3', 6, '## Lastfall 2')))
# d) zwei Spannglieder: (1/c + δ_gg) ΔP_g + δ_gh ΔP_h = δ_g0
_e1, _e2 = 0.5 - _izi, 0.2 - _izi
_a11, _a12, _a22 = 1 / _c62 + 10 / _EA62 + _e1 ** 2 * 10 / _EI62, 10 / _EA62 + _e1 * _e2 * 10 / _EI62, 1 / _c62 + 10 / _EA62 + _e2 ** 2 * 10 / _EI62
_b1, _b2 = _e1 * 10 * 1000 / 12 / _EI62, _e2 * 10 * 1000 / 12 / _EI62
_det = _a11 * _a22 - _a12 ** 2
for _g, _soll in (('SG1', (_b1 * _a22 - _b2 * _a12) / _det), ('SG2', (_b2 * _a11 - _b1 * _a12) / _det)):
    PRUEFUNGEN.append(('t62d_ohne_verbund_zwei', f'zwei Spannglieder ohne Verbund: ΔP von {_g} [kN]', _soll, 0.0011, lambda z, g=_g: dP62(z, 2, g)))
    PRUEFUNGEN.append(('t62d_ohne_verbund_zwei', f'zwei Spannglieder: Vorspannen von SG1 gibt in {_g} kein ΔP [kN]', 0.0, 0.0011, lambda z, g=_g: dP62(z, 1, g)))
PRUEFUNGEN.append(('t62e_ohne_verbund_bedienung', 'ohne Verbund über die Bedienung: ΔP aus q [kN]',
                   _dP62(lambda x: _spann_z(_PP, x) / 100 - _izi, _M62q, _EA62, _EI62), 0.0011, lambda z: dP62(z, 2, 'SG 1')))
# f) Fachwerkstab an starren Hebeln: seine Normalkraft ist ΔP
for _lf in (2, 3):
    PRUEFUNGEN.append(('t62f_ohne_verbund_fachwerkstab', f'Vergleich Fachwerkstab an starren Hebeln, LF {_lf}: N = ΔP von t62a [kN]', _a62[_lf], 0.006,
                       lambda z, l=_lf: abs(wert(z, 'Stabendkräfte', '4', 1, f'## Lastfall {l}'))))
for _m, _t in (('t62g_ohne_verbund_th2', 'nach Theorie II. Ordnung nur in Bernoulli-Stäben mit Schichtenquerschnitt, nicht in Timoshenko-Stäben'), ('t62h_ohne_verbund_nl', 'nur in Bernoulli-Stäben mit Schichtenquerschnitt, nicht in Timoshenko-Stäben'),
               ('t62i_ohne_verbund_ungleich', 'muss auf allen Stäben des Spannglieds gleich sein'), ('t62j_ohne_verbund_luecke', 'lückenlos in Biege- oder Schichtenstäben'),
               ('t62k_ohne_verbund_dynamik', 'vorerst nur statisch')):
    PRUEFUNGEN.append((_m, f'Meldung „… {_t}“', 1.0, 0.0, lambda z, t=_t: 1.0 if any(t in r for r in z) else 0.0))

# t63: Spannglied ohne Verbund nichtlinear (P3b): unabhängig aus dem Querschnitt (Beton linear ohne Zug, exakt integriert)
#   unter der Spanngliedkraft P als äußerer Last, Δ_p = ∫ (ε0 + z_p κ) dx mit Simpson, dazu
#   σ_p = f_p(ε_p0 + (Δ_p − Δ_ref)/L), Δ_ref am Ende von K1 mit P = A_p σ_p0
def _qs63(M, P, zp, start):
    """ε0, κ [1/m] (Achse in halber Höhe) zu N = 0 und M [MNm], P [MN] bei z_p [m]; Betonstahl 10 cm² bei z = 0,25"""
    def r(e0, k):
        a, b = -0.3, 0.3                              # gedrückter Bereich (ε < 0)
        if abs(k) > 1e-15:
            zn = -e0 / k
            if k > 0: b = min(max(zn, a), b)
            else: a = max(min(zn, b), a)
        elif e0 >= 0: b = a
        N = 33000 * 0.3 * (e0 * (b - a) + k * (b * b - a * a) / 2)
        Mc = 33000 * 0.3 * (e0 * (b * b - a * a) / 2 + k * (b ** 3 - a ** 3) / 3)
        es = e0 + 0.25 * k
        Fs = 1e-3 * (200000 * es - 33000 * min(es, 0.0))
        return N + Fs + P, Mc + 0.25 * Fs + P * zp - M
    x = list(start)
    for _ in range(100):
        F = r(*x)
        if abs(F[0]) + abs(F[1]) < 1e-12: return x
        h = 1e-9
        J = [[(r(x[0] + h, x[1])[i] - F[i]) / h, (r(x[0], x[1] + h)[i] - F[i]) / h] for i in (0, 1)]
        d = J[0][0] * J[1][1] - J[0][1] * J[1][0]
        dx = ((-J[1][1] * F[0] + J[0][1] * F[1]) / d, (J[1][0] * F[0] - J[0][0] * F[1]) / d)
        t = 1.0
        while t > 1e-4:
            G = r(x[0] + t * dx[0], x[1] + t * dx[1])
            if abs(G[0]) + abs(G[1]) < abs(F[0]) + abs(F[1]): break
            t /= 2
        x = [x[0] + t * dx[0], x[1] + t * dx[1]]
    raise ValueError('_qs63: keine Lösung')
def _traeger63(q, sp, zp, n=400):
    """Δ_p [m] und w(L/2) [m] unter q [kN/m] und σ_p [N/mm²]"""
    x0, D, W = (-1e-4, 1e-5), 0.0, 0.0
    for i in range(n + 1):                            # halber Träger, Simpson
        x = 5.0 * i / n; g = (1 if i in (0, n) else 4 if i % 2 else 2) * 5.0 / n / 3
        x0 = _qs63(q * x * (10 - x) / 2 / 1000, sp * 1e-3, zp(x), x0)
        D += 2 * g * (x0[0] + zp(x) * x0[1]); W += 2 * g * x / 2 * x0[1]
    return D, W
def _fp63(eps):
    e = 1600 / 195000
    return 195000 * eps if eps <= e else 1600 + 260 / (0.035 - e) * (eps - e)
def _loese63(q1, q2, s0, zp):
    """σ_p und w(L/2) [mm] in K2, w in K1"""
    D1, w1 = _traeger63(q1, s0, zp)
    f = lambda sp: _fp63(s0 / 195000 + (_traeger63(q2, sp, zp)[0] - D1) / 10) - sp
    a, m = s0, s0 + 50.0
    fa, fm = f(a), f(m)
    for _ in range(30):                               # Sekantenverfahren
        if abs(fm) < 1e-7: break
        a, m, fa = m, m - fm * (m - a) / (fm - fa), fm
        fm = f(m)
    assert abs(fm) < 1e-7
    return m, _traeger63(q2, m, zp)[1] * 1000, w1 * 1000
_g63, _p63 = lambda x: 0.2, lambda x: 0.2 - 0.2 * (1 - x / 5) ** 2
_e63 = {}
for _m, _q, _s0, _zp in (('t63b_ohne_verbund_nl_gemischt', 35, 1000.0, _g63), ('t63c_ohne_verbund_nl_parabel', 35, 1000.0, _p63),
                         ('t63d_ohne_verbund_nl_fliessen', 60, 1550.0, _g63)):
    _e63[_m] = _loese63(15, _q, _s0, _zp) + (_s0,)
_e63['t63a_ohne_verbund_nl_weg'] = _e63['t63b_ohne_verbund_nl_gemischt']
for _m, (_sp, _w2, _w1, _s0) in sorted(_e63.items()):
    for _s in (0.0, 5.0, 10.0):
        PRUEFUNGEN.append((_m, f'ohne Verbund nichtlinear: K1 (Spannen) σ_p = σ_p0, s = {_s:g} m [N/mm²]', _s0, 0.006,
                           lambda z, s=_s: sg_tab(z, '## Kombination 1', s, 6)))
        PRUEFUNGEN.append((_m, f'ohne Verbund nichtlinear: K2 σ_p aus der ganzen Länge, s = {_s:g} m [N/mm²]', _sp, 0.03,
                           lambda z, s=_s: sg_tab(z, '## Kombination 2', s, 6)))
    PRUEFUNGEN.append((_m, 'ohne Verbund nichtlinear: K1 w(L/2) [mm]', _w1, 0.02, lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 1')))
    PRUEFUNGEN.append((_m, 'ohne Verbund nichtlinear: K2 w(L/2) [mm]', _w2, 0.03, lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 2')))
    PRUEFUNGEN.append((_m, 'ohne Verbund nichtlinear: kein Hinweis auf fehlenden Zuwachs', 0.0, 0.0,
                       lambda z: float(any('wirken schon beim Spannen' in r for r in z))))
PRUEFUNGEN.append(('t63d_ohne_verbund_nl_fliessen', 'ohne Verbund nichtlinear: Ereignis „Spannstahl fließt“', 1.0, 0.0,
                   lambda z: float(any('Spannstahl fließt' in r for r in z))))
# e) Wegsteuerung: w = 40 mm erreicht, λ und σ_p gehören zusammen (σ_p aus der Nachrechnung mit q = 15 + λ 20)
def _weg63(z):
    r = [r for r in z if r.startswith('Laststeigerung:')][-1]
    return zahl(re.findall(r'λ = ([-\d.,]+)', r)[0])
PRUEFUNGEN.append(('t63e_ohne_verbund_nl_wegsteuerung', 'ohne Verbund, Wegsteuerung: w(L/2) = Zielwert [mm]', 40.0, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 2')))
PRUEFUNGEN.append(('t63e_ohne_verbund_nl_wegsteuerung', 'ohne Verbund, Wegsteuerung: σ_p − σ_p(λ) der Nachrechnung [N/mm²]', 0.0, 0.1,
                   lambda z: sg_tab(z, '## Kombination 2', 5.0, 6) - _loese63(15, 15 + 20 * _weg63(z), 1000.0, _g63)[0]))
PRUEFUNGEN.append(('t63f_ohne_verbund_nl_eine_kombination', 'alles in einer Kombination: σ_p = σ_p0 [N/mm²]', 1000.0, 0.006,
                   lambda z: sg_tab(z, '## Kombination 1', 5.0, 6)))
PRUEFUNGEN.append(('t63f_ohne_verbund_nl_eine_kombination', 'alles in einer Kombination: Hinweis', 1.0, 0.0,
                   lambda z: float(any('wirken schon beim Spannen' in r for r in z))))
PRUEFUNGEN.append(('t63g_mit_verbund_nl', 'mit Verbund wächst σ_p in Feldmitte von K1 nach K2 stärker als ohne', 1.0, 0.0,
                   lambda z: float(sg_tab(z, '## Kombination 2', 5.0, 6) - sg_tab(z, '## Kombination 1', 5.0, 6)
                                   > 1.5 * (_e63['t63b_ohne_verbund_nl_gemischt'][0] - 1000))))
# Laststufen abspielen (t63e): Stufe 0 = verankert, σ_p wächst mit jeder Stufe, am Ende wieder der Endzustand
def _stufen63(z): return [[float(v) for v in r.split('\t')[1:]] for r in z if r.startswith('STUFE')]
PRUEFUNGEN.append(('t63e_ohne_verbund_nl_wegsteuerung', 'Laststufen: σ_p in Stufe 0 = σ_p0 [N/mm²]', 1000.0, 0.01, lambda z: _stufen63(z)[0][2]))
PRUEFUNGEN.append(('t63e_ohne_verbund_nl_wegsteuerung', 'Laststufen: σ_p wächst mit jeder Stufe', 1.0, 0.0,
                   lambda z: float(len(_stufen63(z)) > 8 and all(b[2] > a[2] for a, b in zip(_stufen63(z)[:-1], _stufen63(z)[1:-1])))))
PRUEFUNGEN.append(('t63e_ohne_verbund_nl_wegsteuerung', 'Laststufen: letzte Stufe wie die Tabelle [N/mm²]', 0.0, 0.01,
                   lambda z: _stufen63(z)[-1][2] - sg_tab(z, '## Kombination 2', 5.0, 6)))
PRUEFUNGEN.append(('t63b_ohne_verbund_nl_gemischt', 'PDF: σ_p von K2 in der Tabelle Spannglieder', 1.0, 0.0,
                   lambda z: float(any('1.043,17' in r for r in pdf_teil(z)))))
# h) überdrückt: Δσ_p wie linear (Kraftgrößenverfahren), Temperatur aus α_c − α_s
_h63 = 1 + _c62 * (10 / _EAb + 0.05 ** 2 * 10 / _EIb62)
PRUEFUNGEN.append(('t63h_ohne_verbund_nl_ueberdrueckt', 'überdrückt: Δσ_p aus q wie linear [N/mm²]', _dP62(lambda x: 0.05, _M62q, _EAb, _EIb62), 0.006,
                   lambda z: sg_tab(z, '## Kombination 2', 5.0, 5)))
PRUEFUNGEN.append(('t63h_ohne_verbund_nl_ueberdrueckt', 'überdrückt: Δσ_p aus Temperatur, α_c − α_s [N/mm²]',
                   _c62 * (1.0e-5 - 1.2e-5) * 20 * 35 / 60 * 10 / _h63, 0.006, lambda z: sg_tab(z, '## Kombination 3', 5.0, 5)))
PRUEFUNGEN.append(('t63h_ohne_verbund_nl_ueberdrueckt', 'Hinweis: Schichtenstäbe ohne Betonstahl', 1.0, 0.0,
                   lambda z: float(any('ohne Betonstahl' in r for r in z))))
# i/j) Zweifeldträger gegen den Zwilling mit Fachwerkstab an starren Hebeln (A = 10 cm²: N = σ_p · 1 kN/(N/mm²))
def _zw63(f): return f(lies('t63j_ohne_verbund_nl_zweifeld_fachwerkstab', ORDNER[0]))
PRUEFUNGEN.append(('t63i_ohne_verbund_nl_zweifeld', 'Zweifeldträger gerissen: P − N des Fachwerkstabs [kN]', 0.0, 0.011,
                   lambda z: sg_tab(z, '## Kombination 1', 5.0, 7) - abs(_zw63(lambda y: wert(y, 'Stabendkräfte', '5', 1, '## Kombination 1')))))
PRUEFUNGEN.append(('t63i_ohne_verbund_nl_zweifeld', 'Zweifeldträger gerissen: P > 20 kN (der Vergleich sagt etwas aus)', 1.0, 0.0,
                   lambda z: float(sg_tab(z, '## Kombination 1', 5.0, 7) > 20)))
PRUEFUNGEN.append(('t63i_ohne_verbund_nl_zweifeld', 'Zweifeldträger gerissen: Mittelauflager wie Zwilling, Differenz [kN]', 0.0, 0.011,
                   lambda z: wert(z, 'Lagerreaktionen', '2', 2, '## Kombination 1') - _zw63(lambda y: wert(y, 'Lagerreaktionen', '2', 2, '## Kombination 1'))))

# t64: Spannglied ohne Verbund nach Th. II. O. (P3c)
# a) ohne Normalkraft wie Th. I. O. (t62b), d) nichtlinear wie t63b
for _k in (1, 2):
    for _sp, _t in ((6, 'σ_p'), (5, 'Δσ_p')):
        PRUEFUNGEN.append(('t64a_ohne_verbund_th2_ohne_N', f'Th. II. O. ohne N wie Th. I. O.: K{_k} {_t} − Wert von t62b [N/mm²]', 0.0, 0.006,
                           lambda z, k=_k, sp=_sp: sg_tab(z, f'## Kombination {k}', 5.0, sp)
                           - sg_tab(lies('t62b_ohne_verbund_parabel_schicht', ORDNER[0]), f'## Kombination {k}', 5.0, sp)))
PRUEFUNGEN.append(('t64a_ohne_verbund_th2_ohne_N', 'Th. II. O.: Δσ_p ist nicht null (der Vergleich sagt etwas aus)', 1.0, 0.0,
                   lambda z: float(sg_tab(z, '## Kombination 1', 5.0, 5) > 10)))
_m = 't64d_ohne_verbund_nl_th2_ohne_N'
PRUEFUNGEN.append((_m, 'nichtlinear Th. II. O. ohne N: σ_p wie Th. I. O. [N/mm²]', _e63['t63b_ohne_verbund_nl_gemischt'][0], 0.03, lambda z: sg_tab(z, '## Kombination 2', 5.0, 6)))
PRUEFUNGEN.append((_m, 'nichtlinear Th. II. O. ohne N: w(L/2) wie Th. I. O. [mm]', _e63['t63b_ohne_verbund_nl_gemischt'][1], 0.03,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 2')))
# b) Druckstab linear, geschlossen: v = L/2 √(N/EI), Endverdrehung und w(L/2) aus q und den Endmomenten −P e;
#    ΔP = c (Δ(P) − Δ_ref), Δ_ref aus P_0 allein nach Th. I. O.
def _druckstab64(q, N=3000.0, P0=1000.0, e=0.2, L=10.0):
    v = L / 2 * math.sqrt(N / _EIb62); t, sec = math.tan(v), 1 / math.cos(v)
    phi_q = q * L ** 3 / (24 * _EIb62) * 3 * (t - v) / v ** 3
    phi_1 = L / (2 * _EIb62) * t / v                                  # aus Endmomenten 1
    # Δ = −(N + P) L/EA + 2 e (φ_q − P e φ_1), Δ_ref = −P_0 L/EA − P_0 e² L/EI
    d0 = -(N + P0) * L / _EAb + 2 * e * (phi_q - P0 * e * phi_1) + P0 * L / _EAb + P0 * e * e * L / _EIb62
    d1 = L / _EAb + 2 * e * e * phi_1
    dP = _c62 * d0 / (1 + _c62 * d1)
    w = 5 * q * L ** 4 / (384 * _EIb62) * 12 * (2 * sec - 2 - v * v) / (5 * v ** 4) - (P0 + dP) * e * L * L / (8 * _EIb62) * 2 * (sec - 1) / v ** 2
    return dP, w * 1000
_m = 't64b_ohne_verbund_th2_druckstab'
for _k, _q in ((1, 10.0), (2, 0.0)):
    PRUEFUNGEN.append((_m, f'Druckstab linear, geschlossene Lösung: K{_k} Δσ_p [N/mm²]', _druckstab64(_q)[0], 0.011, lambda z, k=_k: sg_tab(z, f'## Kombination {k}', 5.0, 5)))
    PRUEFUNGEN.append((_m, f'Druckstab linear, geschlossene Lösung: K{_k} w(L/2) [mm]', _druckstab64(_q)[1], 0.011,
                       lambda z, k=_k: wert(z, 'Knotenverformungen', '2', 2, f'## Kombination {k}')))
# Knicklast mit Spannglied: 1 + c L/EA + c e² L/EI · tan v / v = 0, N_cr = 4 v² EI / L² (ohne Spannglied v = π/2)
def _ncr64():
    f = lambda v: 1 + _c62 * 10 / _EAb + _c62 * 0.04 * 10 / _EIb62 * math.tan(v) / v
    a, b = math.pi / 2 + 1e-9, 3.0
    for _ in range(100):
        c = (a + b) / 2
        if f(c) < 0: a = c
        else: b = c
    return 4 * a * a * _EIb62 / 100
PRUEFUNGEN.append((_m, 'Druckstab linear: α_cr mit der Steifigkeit des Spannglieds', _ncr64() / 3000, 0.004, lambda z: alpha_cr_k(z, 2)))
PRUEFUNGEN.append((_m, 'α_cr mit Spannglied größer als ohne', 1.0, 0.0, lambda z: float(alpha_cr_k(z, 2) > math.pi ** 2 * _EIb62 / 100 / 3000 + 0.02)))
# c/h) P = 1000 kN > N_cr = 549,6 kN im Hüllrohr: die Vorverformung wächst nur unter N = 1 kN (Parabel w0:
#      w = w0m · 8/π² ... aus w'' + k² (w + w0) = 0, k² L²/4 = v²: w(L/2) = w0m (2 (sec v − 1)/v² − 1))
_ei64 = 33000e3 * 0.3 ** 4 / 12
_v64 = 10 * math.sqrt(1 / _ei64)
for _m in ('t64c_ohne_verbund_th2_kein_knicken', 't64h_ohne_verbund_nl_th2_kein_knicken'):
    PRUEFUNGEN.append((_m, 'P > N_cr im Hüllrohr knickt nicht: w(L/2) nur aus N = 1 kN [mm]', 20 * (2 * (1 / math.cos(_v64) - 1) / _v64 ** 2 - 1), 0.0051,
                       lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 1')))
    PRUEFUNGEN.append((_m, 'P > N_cr im Hüllrohr: α_cr = N_cr / 1 kN', math.pi ** 2 * _ei64 / 400, 0.05, lambda z: alpha_cr_k(z, 1)))
# e/f) nichtlinear mit N und Vorverformung, g) hinter dem Höchstwert: nachrechnung/t64_nachrechnung.py
for _m in ('t64e_ohne_verbund_nl_th2_weg', 't64f_ohne_verbund_nl_th2_gemischt'):
    for _t, _soll, _tol, _f in (('K1 w(L/2) [mm]', -2.5335, 0.01, lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 1')),
                                ('K2 σ_p [N/mm²]', 1013.9920, 0.05, lambda z: sg_tab(z, '## Kombination 2', 5.0, 6)),
                                ('K2 w(L/2) [mm]', 13.7185, 0.03, lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 2'))):
        PRUEFUNGEN.append((_m, 'nichtlinear Th. II. O.: ' + _t, _soll, _tol, _f))
    PRUEFUNGEN.append((_m, 'Ableitung der Verlängerung gegen Differenzenquotient, größter Fehler', 0.0, 1e-8,
                       lambda z: [float(r.split('\t')[1]) for r in z if r.startswith('ABLEITUNG')][0]))
_m = 't64g_ohne_verbund_nl_th2_traglast'
PRUEFUNGEN.append((_m, 'Th. II. O. hinter dem Höchstwert, w = 150 mm: λ', 6.60580, 0.01, _weg63))
PRUEFUNGEN.append((_m, 'Th. II. O. hinter dem Höchstwert, w = 150 mm: σ_p [N/mm²]', 956.6776, 0.5, lambda z: sg_tab(z, '## Kombination 2', 5.0, 6)))
PRUEFUNGEN.append((_m, 'Th. II. O. hinter dem Höchstwert: α_cr < 1', 1.0, 0.0, lambda z: float(alpha_cr_k(z, 2) < 1)))
# i/j) Stützensenkung: Th. II. O. ohne N wie Th. I. O.; geschlossen: Δσ_p > 0 aus der Durchbiegung nach unten
for _t, _tol, _f in (('σ_p [N/mm²]', 0.006, lambda z: sg_tab(z, '## Kombination 1', 5.0, 6)),
                     ('Lagerkraft in der Mitte [kN]', 0.006, lambda z: wert(z, 'Lagerreaktionen', '2', 2, '## Kombination 1'))):
    PRUEFUNGEN.append(('t64i_ohne_verbund_th2_senkung', f'Stützensenkung, Th. II. O. ohne N minus Th. I. O.: {_t}', 0.0, _tol,
                       lambda z, f=_f: f(z) - f(lies('t64j_ohne_verbund_th1_senkung', ORDNER[0]))))
PRUEFUNGEN.append(('t64i_ohne_verbund_th2_senkung', 'Stützensenkung gibt einen Zuwachs Δσ_p > 5 N/mm²', 1.0, 0.0,
                   lambda z: float(sg_tab(z, '## Kombination 1', 5.0, 5) > 5)))

# t65: Grenzen für σ_p nach EN 1992-1-1; Zeile: Spannglied, Zustand, max σ, s, Grenze, Ausnutzung, Urteil
_ZUSTAND65 = {'spannen': '5.10.2.1', 'nach': '5.10.3', 'gebrauch': '7.2(5)'}
def _abschnitt65(z, ue):
    """Zeilen eines Lastfalls bzw. einer Kombination bis zur nächsten Überschrift dieser Art bzw. bis zum PDF"""
    t = ab_ueberschrift(z, ue)
    for i, r in enumerate(t[1:], 1):
        if re.match(r'## (Lastfall|Kombination) \d+$', r.strip()) or r.startswith('=====PDF'):
            return t[:i]
    return t
def _grenz65(z, ue, zustand):
    """Zeile der Tabelle der Grenzen, None wenn sie fehlt"""
    for r in tabelle(_abschnitt65(z, ue), 'Grenzen für'):
        if _ZUSTAND65[zustand] in r[1]:
            return r
    return None
_sp65 = lambda f, M: _isp(_PG, 3.0, _EIa, M=M, f=f)[3]            # Biegestab bei x = 3 m, M = 50 · 3 · 7 / 10 = 105 kNm
for _m, _ue, _zu, _sig, _gr in (
        ('t65a_grenzen_eingehalten', '## Lastfall 1', 'spannen', 1440.0, 1440.0),
        ('t65a_grenzen_eingehalten', '## Lastfall 1', 'nach', 1.44 * _sp65(1, 0), 1360.0),
        ('t65a_grenzen_eingehalten', '## Kombination 1', 'gebrauch', _sp65(1.44, 105.0), 1395.0),
        ('t65a_grenzen_eingehalten', '## Kombination 2', 'gebrauch', _sp65(1.44 * 0.85, 105.0), 1395.0),
        ('t65b_grenzen_ueberschritten', '## Lastfall 1', 'spannen', 1500.0, 1440.0),
        ('t65b_grenzen_ueberschritten', '## Lastfall 1', 'nach', 1.5 * _sp65(1, 0), 1360.0),
        ('t65b_grenzen_ueberschritten', '## Kombination 1', 'gebrauch', _sp65(1.5, 105.0), 1395.0),
        ('t65b_grenzen_ueberschritten', '## Kombination 2', 'gebrauch', _sp65(1.5 * 0.85, 105.0), 1395.0),
        ('t65c_grenzen_ohne_verbund', '## Lastfall 1', 'nach', 1360.0, 1360.0),
        ('t65d_grenzen_ohne_verbund_schicht', '## Lastfall 1', 'nach', 1400.0, 1360.0),
        ('t65h_grenzen_schicht', '## Lastfall 1', 'spannen', 1500.0, 1440.0),
        ('t65h_grenzen_schicht', '## Lastfall 1', 'nach', _spann_sp(0.2, 1.5)[2], 1360.0)):
    _w = f'Grenzen ({_ue[3:]}, {_ZUSTAND65[_zu]}):'
    _z65 = lambda z, u=_ue, zu=_zu: _grenz65(z, u, zu)
    PRUEFUNGEN.append((_m, f'{_w} max σ [N/mm²]', _sig, 0.02, lambda z, f=_z65: zahl(f(z)[2])))
    PRUEFUNGEN.append((_m, f'{_w} Grenze [N/mm²]', _gr, 0.006, lambda z, f=_z65: zahl(f(z)[4])))
    PRUEFUNGEN.append((_m, f'{_w} Ausnutzung', _sig / _gr, 0.0006, lambda z, f=_z65: zahl(f(z)[5])))
    PRUEFUNGEN.append((_m, f'{_w} eingehalten', float(_sig <= _gr + 0.005), 0.0, lambda z, f=_z65: {'eingehalten': 1.0, 'überschritten': 0.0}[f(z)[6].strip()]))
PRUEFUNGEN.append(('t65a_grenzen_eingehalten', 'Grenzen (K1): Stelle des größten σ_p unter der Einzellast, s [m]', 3.0, 0.006,
                   lambda z: zahl(_grenz65(z, '## Kombination 1', 'gebrauch')[3])))
for _m, _ue, _zu, _da, _t in (('t65a_grenzen_eingehalten', '## Kombination 1', 'nach', 0, 'linear, Kombination: keine Zeile 5.10.3'),
                              ('t65a_grenzen_eingehalten', '## Lastfall 1', 'gebrauch', 0, 'Lastfall: keine Zeile 7.2(5)'),
                              ('t65a_grenzen_eingehalten', '## Lastfall 2', 'nach', 0, 'Lastfall ohne Vorspannung: keine Tabelle'),
                              ('t65c_grenzen_ohne_verbund', '## Lastfall 1', 'spannen', 0, 'ohne Verbund: keine Zeile 5.10.2.1'),
                              ('t65c_grenzen_ohne_verbund', '## Lastfall 2', 'nach', 0, 'ohne Verbund, nur Δσ_p: keine Tabelle'),
                              ('t65e_grenzen_stahl_frei', '## Lastfall 1', 'spannen', 0, 'Stahl frei: keine Tabelle'),
                              ('t65f_grenzen_stahl_us', '## Lastfall 1', 'spannen', 0, 'ASTM-Stahl: keine Tabelle'),
                              ('t65g_grenzen_nl', '## Kombination 1', 'nach', 1, 'nichtlinear: Zeile 5.10.3'),
                              ('t65g_grenzen_nl', '## Kombination 1', 'gebrauch', 1, 'nichtlinear: Zeile 7.2(5)')):
    PRUEFUNGEN.append((_m, 'Grenzen, ' + _t, float(_da), 0.0, lambda z, u=_ue, zu=_zu: float(len(_abschnitt65(z, u)) > 5 and _grenz65(z, u, zu) is not None)))
def _hat65(muster, ue=None):
    return lambda z: float(any(re.search(muster, r) for r in (_abschnitt65(z, ue) if ue else z)))
for _m, _mu, _ue, _da, _t in (
        ('t65a_grenzen_eingehalten', r'Hinweis: Spannglied SG1, Lastfall', None, 0, 'Protokoll: kein Hinweis bei σ_p0 = Grenze'),
        ('t65b_grenzen_ueberschritten', r'Hinweis: Spannglied SG1, Lastfall 1: σ_p0 = 1\.?500 N/mm² .*Spannen, 1\.?440 N/mm² .*5\.10\.2\.1', None, 1, 'Protokoll: Hinweis 5.10.2.1'),
        ('t65c_grenzen_ohne_verbund', r'Hinweis: Spannglied SG1, Lastfall', None, 0, 'Protokoll: kein Hinweis bei σ_p0 = Grenze'),
        ('t65c_grenzen_ohne_verbund', r'an der Presse', '## Lastfall 1', 1, 'Hinweis auf die Spannung an der Presse'),
        ('t65d_grenzen_ohne_verbund_schicht', r'Hinweis: Spannglied SG1, Lastfall 1: σ_p0 = 1\.?400 N/mm² .*Spannen, 1\.?360 N/mm² .*5\.10\.3', None, 1, 'Protokoll: Hinweis 5.10.3'),
        ('t65e_grenzen_stahl_frei', r'nicht geprüft', '## Lastfall 1', 1, 'Stahl frei: Text „nicht geprüft“'),
        ('t65f_grenzen_stahl_us', r'nicht geprüft', '## Lastfall 1', 1, 'ASTM-Stahl: Text „nicht geprüft“')):
    PRUEFUNGEN.append((_m, 'Grenzen, ' + _t, float(_da), 0.0, _hat65(_mu, _ue)))
PRUEFUNGEN.append(('t65g_grenzen_nl', 'Grenzen, nichtlinear: max σ wie in der Tabelle Spannglieder [N/mm²]', 0.0, 0.011,
                   lambda z: zahl(_grenz65(z, '## Kombination 1', 'gebrauch')[2]) - max(zahl(r[6]) for r in tabelle(ab_ueberschrift(z, '## Kombination 1'), 'Spannglied SG1 '))))
PRUEFUNGEN.append(('t65b_grenzen_ueberschritten', 'PDF: Zeile 5.10.2.1 überschritten', 1.0, 0.0,
                   lambda z: pdf_hat(z, r'^SG1\s+beim Spannen, 5\.10\.2\.1\s+1\.?500,00\s+0,00\s+1\.?440,00\s+1,042\s+überschritten$')))
# PDF, Tabelle Schichtspannungen: der Text des Spannglieds darf den ersten Wert nicht überdecken (pdftotext setzt den Wert
# sonst in eine eigene Zeile)
for _m, _satz in (('t65a_grenzen_eingehalten', 'Litze'), ('t65h_grenzen_schicht', 'Litze'),
                  ('t65i_pdf_langer_name', 'Litze 0,6 Zoll St 1660/1860')):
    PRUEFUNGEN.append((_m, 'PDF: Schichtspannungen, Spannglied und Werte in einer Zeile', 1.0, 0.0,
                       lambda z, s=_satz: float(any(re.search(r'Spannglied SG1 \(' + re.escape(s) + r', 10,00 cm²\)(\s+1\.?\d{3},\d\d){3,4}\s*$', r) for r in pdf_teil(z))
                                               and not any(re.search(r'Spannglied SG1 \(' + re.escape(s) + r', 10,00 cm²\)\s*$', r) for r in pdf_teil(z)))))


# T66: Zeitintegration am vollen System (Newmark, HHT-α), Sollwerte aus nachrechnung/t66_nachrechnung.py, d an den
#      Rasterpunkten aus t28_nachrechnung.py
_A66, _B66, _C66 = 't66a_zi_newmark_ausschwingen', 't66b_zi_hht_ausschwingen', 't66c_zi_newmark_sprung'
_D66, _E66, _H66 = 't66d_zi_stuetze_aufzeichnung', 't66e_zi_ausgangszustand', 't66h_zi_daempfung_je_eigenform'
for _m, _sp, _t, _soll, _tol in ((_A66, 'w Knoten 2', 1.0, -7.4116, 0.0015), (_B66, 'w Knoten 2', 1.0, -7.3604, 0.0015),
                                 (_C66, 'w Knoten 2', 1.0, 7.7385, 0.0015),
                                 (_D66, 'u Knoten 3', 0.8, 156.3920, 0.05), (_D66, 'u Knoten 3', 2.0, -407.5261, 0.05), (_D66, 'u Knoten 3', 4.0, 166.8304, 0.05),
                                 (_H66, 'u Knoten 3', 0.6, -9.8259, 0.002), (_H66, 'u Knoten 3', 2.0, 7.1961, 0.002), (_H66, 'u Knoten 3', 3.0, 3.8707, 0.002)):
    PRUEFUNGEN.append((_m, f'{_sp} bei t = {_t} s [mm]', _soll, _tol, lambda z, t=_t, sp=_sp: zv_wert(z, t, sp)))
for _m, _soll, _tol in ((_A66, 0.0, 0.006), (_B66, 0.179, 0.002), (_C66, 0.0, 0.006), (_D66, 0.0, 0.006), (_H66, 0.0, 0.006)):
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', _soll, _tol, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
PRUEFUNGEN.append((_C66, 'Ausgabe in jedem 5. Zeitschritt: Anzahl Zeilen der Tabelle', 11.0, 0.0,
                   lambda z: float(len(tabelle_mit_kopf(z, 'Zeitverlauf am Kontrollknoten')[1]))))
PRUEFUNGEN.append((_C66, 'Text: Rechenschritte', 100.0, 0.0, lambda z: zv_text(z, r'Dauer 1 s, (\d+) Zeitschritte')))
for _titel, _schl, _sp, _soll, _tol, _text in (
        ('Extremwerte der Knotenverschiebungen', ('3', 'u [mm]'), 'stat.', 14.25, 0.0015, 'statisch u Kopf [mm]'),
        ('Extremwerte der Knotenverschiebungen', ('3', 'u [mm]'), 'max', 407.1900, 0.02, 'max u Kopf [mm]'),
        ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'min', -1772.0951, 0.1, 'min Fußmoment [kNm]'),
        ('Extremwerte der Stabendgrößen', ('1', 'Na [kN]'), 'max', -100.0, 0.006, 'Na = -Pz [kN]'),
        ('Hüllkurve M', ('1', 1.5), 'max M [kNm]', 1194.8322, 0.1, 'Hülle M Stab 1, x = 1,5 m: max [kNm]'),
        ('Hüllkurve M', ('2', 1.5), 'min M [kNm]', -349.8632, 0.05, 'Hülle M Stab 2, x = 1,5 m: min [kNm]'),
        ('Hüllkurve V', ('1', 1.5), 'max V [kN]', 362.2288, 0.05, 'Hülle V Stab 1, x = 1,5 m: max [kN]')):
    PRUEFUNGEN.append((_E66, _text, _soll, _tol, lambda z, ti=_titel, sc=_schl, sp=_sp: zv_spalte(z, ti, sc, sp)))
PRUEFUNGEN.append((_E66, 'Zustand t = 1.54 s (Grafik): u Kopf [m]', 0.3598246, 5e-5, lambda z: zv_zustand(z, 1.54, 'ZVK', 3, 0)))
PRUEFUNGEN.append((_E66, 'Zustand t = 1.54 s (Grafik): Fußmoment [kNm]', -1615.8870, 0.3, lambda z: zv_zustand(z, 1.54, 'ZVL', 1, 2)))
PRUEFUNGEN.append(('t66f_zi_beta_sechstel_stabil', 'max |w| bleibt bei der Anfangsverformung [mm]', 10.0, 0.01,
                   lambda z: max(zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm'), -zv_text(z, r'min w Knoten 2 = ([-0-9.,]+) mm'))))
PRUEFUNGEN.append(('t66f_zi_beta_sechstel_stabil', 'Text: Stabilitätsgrenze Δt [s]', 0.230940, 1e-6, lambda z: zv_text(z, r'nur bis Δt = ([0-9.,]+) s stabil, der Zeitschritt hält')))
PRUEFUNGEN.append(('t66f2_zi_beta_sechstel_instabil', 'Text: Zeitschritt größer als die Stabilitätsgrenze [s]', 0.230940, 1e-6, lambda z: zv_text(z, r'nur bis Δt = ([0-9.,]+) s stabil, der Zeitschritt ist')))
PRUEFUNGEN.append(('t66f2_zi_beta_sechstel_instabil', 'Lösung wächst an: |w| in 50 Schritten > 10 m', 1.0, 0.0,
                   lambda z: float(max(zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm'), -zv_text(z, r'min w Knoten 2 = ([-0-9.,]+) mm')) > 1.0e4)))
def _t66g(muster):
    return lambda z: float(any(re.search(muster, r) for r in z))
for _mu, _text in ((r'^##UMSCHALTEN 3: Zeitverlauf=true K-K_G=false Normierung=false Schalter=false', 'Zeitintegration: nur gültige Eingaben sichtbar'),
                   (r'^##UMSCHALTEN 1: Zeitverlauf=true K-K_G=false Normierung=true Schalter=true', 'modal: Eingaben wieder sichtbar'),
                   (r'^##UMSCHALTEN zeitverlauf gleich: true', 'Umschalten auf modal: Eingabe gleich'),
                   (r'^##UMSCHALTEN zurück gleich: true', 'zurückgeschaltet: Eingabe gleich'),
                   (r'^##UMSCHALTEN Th. II. O.: K-K_G=true Nr=false Nr=true Kombination$', 'Th. II. O.: Normalkraft (K − K_G) sichtbar, Nummer nur mit Zustand'),
                   (r'^##UMSCHALTEN geladen gleich: true, Zeitverlauf=true K-K_G=false Normierung=false', 'gespeichert und geladen: Eingabe gleich'),
                   (r'^##UMSCHALTEN Dialog gleich: true', 'Dialog mit ok: Eingabe gleich')):
    PRUEFUNGEN.append((_A66, 't66g: ' + _text, 1.0, 0.0, _t66g(_mu)))
PRUEFUNGEN.append((_A66, 'PDF: Verfahren in der Eingabe', 1.0, 0.0, lambda z: pdf_hat(z, r'Verfahren: Newmark, β = 0,25, γ = 0,5')))
PRUEFUNGEN.append((_A66, 'PDF: Energiebilanz', 1.0, 0.0, lambda z: pdf_hat(z, r'Energiebilanz')))
def _t66i(titel, schluessel, spalte):
    """Verhältnis zum modalen Zwilling"""
    return lambda z: zv_spalte(z, titel, schluessel, spalte) / zv_spalte(lies('t66i_ref_zv_stabmasse', ORDNER[0]), titel, schluessel, spalte)
for _titel, _schl, _text in (('Extremwerte der Knotenverschiebungen', ('2', 'w [mm]'), 'w am Gelenk'),
                             ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'Einspannmoment links'),
                             ('Extremwerte der Lagerreaktionen', ('3', "Az' [kN]"), 'Lagerkraft rechts')):
    for _sp in ('max', 'min'):
        PRUEFUNGEN.append(('t66i_zi_stabmasse', f'{_sp} {_text}, Verhältnis zum modalen Zeitverlauf', 1.0, 0.005, _t66i(_titel, _schl, _sp)))


# T67: Zeitintegration mit nichtlinearen Federn (Stufe 2), Sollwerte aus nachrechnung/t67_nachrechnung.py. Tabelle der Federn
#      im Sinn der Kennlinie: F = -M, s = -s der Nachrechnung.
_A67, _B67, _C67, _D67 = 't67a_zi_fliessgelenk', 't67b_zi_feder_elastisch', 't67c_zi_knotenfeder', 't67d_zi_ausgangszustand_plastisch'
_E67, _F67, _H67, _I67 = 't67e_zi_mn_veraenderlich', 't67f_zi_fliessgelenk_rayleigh', 't67h_zi_fliessgelenk_hht', 't67i_zi_lagerfeder_ausfall'
_W67A = ((0.2, -29.7864), (0.4, -60.5363), (0.7, -49.8940), (1.0, -60.3882), (2.0, -59.0018))
for _m, _werte, _tol in ((_A67, _W67A, 0.01), (_C67, _W67A, 0.01),
                         (_B67, ((0.05, 1.1822), (0.2, 10.3683), (0.5, 1.6744), (0.75, 9.7329), (1.0, 2.9469)), 0.003),
                         (_D67, ((0.0, 38.9333), (0.2, 12.8690), (0.4, 19.0796), (0.7, 69.4808), (1.0, 103.9121), (2.0, 106.0227)), 0.01),
                         (_E67, ((0.2, -30.7388), (0.4, -69.1759), (0.7, -62.9977), (1.0, -74.0714), (2.0, -73.5441)), 0.03),
                         (_F67, ((0.2, -28.4036), (0.4, -53.3774), (0.7, -42.7855), (1.0, -49.3746), (2.0, -47.8933)), 0.02),
                         (_H67, _W67A, 0.02),
                         (_I67, ((0.1, -16.0019), (0.5, -17.3847), (1.0, -13.6717)), 0.03)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'w Knoten 2 bei t = {_t} s [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
def _t67_feder(stelle, groesse, spalte, kennlinie='Fuss'):
    return lambda z: zv_spalte(z, 'Nichtlineare Federn im Zeitverlauf', (stelle, kennlinie, groesse), spalte)
for _m, _st, _gr, _sp, _soll, _tol in (
        (_A67, '1 Ma', 's [mrad]', 'max', 14.3841, 0.003), (_A67, '1 Ma', 'F [kNm]', 'max', 40.0, 1e-6),
        (_A67, '1 Ma', 'F [kNm]', 'Ende', 20.2859, 0.02), (_A67, '1 Ma', 's [mrad]', 'Ehyst [kNm]', 0.55936, 0.001),
        (_C67, 'Knoten 1 φ', 's [mrad]', 'max', 14.3841, 0.003), (_C67, 'Knoten 1 φ', 'F [kNm]', 'max', 40.0, 1e-6),
        (_C67, 'Knoten 1 φ', 's [mrad]', 'Ehyst [kNm]', 0.55936, 0.001),
        (_B67, '1 Ma', 'F [kNm]', 'min', -74.1784, 0.002),
        (_D67, '1 Ma', 's [mrad]', 'stat.', -8.4, 1e-6), (_D67, '1 Ma', 's [mrad]', 'min', -25.4131, 0.003),
        (_D67, '1 Ma', 'F [kNm]', 'min', -65.0131, 0.005), (_D67, '1 Ma', 'F [kNm]', 'max', 36.9872, 0.005),
        (_D67, '1 Ma', 's [mrad]', 'Ehyst [kNm]', 1.34673, 0.001),
        (_E67, '1 Ma', 's [mrad]', 'max', 17.4248, 0.01), (_E67, '1 Ma', 'N [kN]', 'min', -307.57, 0.5),
        (_E67, '1 Ma', 's [mrad]', 'Ehyst [kNm]', 0.57178, 0.003),
        (_F67, '1 Ma', 'F [kNm]', 'max', 40.0, 1e-6), (_F67, '1 Ma', 'F [kNm]', 'min', -35.0652, 0.03),
        (_F67, '1 Ma', 's [mrad]', 'max', 12.2805, 0.005), (_F67, '1 Ma', 's [mrad]', 'Ehyst [kNm]', 0.47522, 0.002),
        (_H67, '1 Ma', 's [mrad]', 'max', 14.3841, 0.003), (_H67, '1 Ma', 'F [kNm]', 'max', 40.0, 1e-6),
        (_H67, '1 Ma', 's [mrad]', 'Ehyst [kNm]', 0.55936, 0.001)):
    PRUEFUNGEN.append((_m, f'Feder {_st}: {_gr} {_sp}', _soll, _tol, _t67_feder(_st, _gr, _sp)))
PRUEFUNGEN.append((_F67, 'max Lagermoment: nie über M_y [kNm]', 40.0, 1e-6, lambda z: zv_lager(z, 1, 'My [kNm]', 'max')))
PRUEFUNGEN.append((_C67, 'max Lagermoment = M_y [kNm]', 40.0, 1e-6, lambda z: zv_lager(z, 1, 'My [kNm]', 'max')))
PRUEFUNGEN.append((_I67, "Knotenfeder z': F max [kN]", 90.0, 1e-6, lambda z: zahl(next(r for r in tabelle_mit_kopf(z, 'Nichtlineare Federn im Zeitverlauf')[1] if r[2] == 'F [kN]')[3])))
PRUEFUNGEN.append((_I67, 'Text: min w = -10 mm · ω2/ω1', -22.3607, 0.01, lambda z: zv_text(z, r'min w Knoten 2 = ([-0-9.,]+) mm')))
for _m in (_A67, _B67, _C67, _D67, _E67, _F67, _I67):
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', 0.0, 0.006, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
def _t67_energie(spalte):
    return lambda z: zahl(tabelle_mit_kopf(z, 'Energiebilanz')[1][-1][[k.replace('\xa0', ' ') for k in tabelle_mit_kopf(z, 'Energiebilanz')[0]].index(spalte)])
PRUEFUNGEN.append((_A67, 'Energiebilanz am Ende: Ehyst = M_y · plastische Drehung [kNm]', 0.55936, 0.001, _t67_energie('Ehyst [kNm]')))
PRUEFUNGEN.append((_D67, 'Energiebilanz am Ende: Ehyst wie in der Federtabelle [kNm]', 1.34673, 0.001, _t67_energie('Ehyst [kNm]')))
PRUEFUNGEN.append((_A67, 'Text: Ereignis plastisch', 1.0, 0.0, lambda z: float(any(re.match(r'## Ereignisse: t = 0,1\d+ s 1 Ma plastisch', r) or re.match(r'## Ereignisse: t = 0,09\d+ s 1 Ma plastisch', r) for r in z))))
PRUEFUNGEN.append((_A67, 'PDF: Newton in jedem Zeitschritt', 1.0, 0.0, lambda z: pdf_hat(z, r'Nichtlineare Federn: 1, Gleichgewicht')))
PRUEFUNGEN.append(('t67g_zi_schicht_nichtlinear', 'Meldung Schichtenstab nur linear', 1.0, 0.0,
                   lambda z: float(any(r.startswith('Schichtenstab: bei der Zeitintegration nur mit linearen') for r in z))))
PRUEFUNGEN.append(('t67g_zi_schicht_nichtlinear', 'keine Ergebnisse', 0.0, 0.0, lambda z: float(any(r.startswith('## Zeitverlauf') for r in z))))
PRUEFUNGEN.append(('t67g2_zi_schicht_linear', 'linear wird gerechnet: Anfangsverformung [mm]', 10.0, 1e-6, lambda z: zv_wert(z, 0.0, 'w Knoten 2')))
for _titel, _schl, _text in (('Extremwerte der Knotenverschiebungen', ('2', 'u [mm]'), 'u Knoten 2'),
                             ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'Fußmoment links'),
                             # Az' enthält ungedämpfte Eigenschwingungen mit T um 0,02 s, beide Verfahren nähern sich dort nur langsam
                             # (Δt = 0,0002 s: 10 %, 0,00005 s: 3 %, 0,000025 s: 1,2 %)
                             ('Extremwerte der Lagerreaktionen', ('4', "Az' [kN]"), 'Lagerkraft rechts')):
    for _sp in ('max', 'min'):
        PRUEFUNGEN.append(('t67j_zi_rahmen_vier_gelenke', f'{_sp} {_text}, Verhältnis zur FNA', 1.0, 0.05 if 'Az' in _schl[1] else 0.01,
                           lambda z, ti=_titel, sc=_schl, sp=_sp: zv_spalte(z, ti, sc, sp) / zv_spalte(lies('t67j_ref_fna_rahmen', ORDNER[0]), ti, sc, sp)))
PRUEFUNGEN.append(('t67j_zi_rahmen_vier_gelenke', 'Summe Ehyst aller Federn, Verhältnis zur FNA', 1.0, 0.01, lambda z: _t67_summe(z) / _t67_summe(lies('t67j_ref_fna_rahmen', ORDNER[0]))))
def _t67_summe(z):
    kopf, rows = tabelle_mit_kopf(z, 'Nichtlineare Federn im Zeitverlauf')
    j = [k.replace('\xa0', ' ') for k in kopf].index('Ehyst [kNm]')
    return sum(zahl(r[j]) for r in rows if r[2] == 's [mrad]')


# T68: Stoßkörper (Stufe 3), Sollwerte aus nachrechnung/t68_nachrechnung.py; Zeitschritt bei Kontakt t_c/30, dort Fehler um 0,2 %
def _t68(spalte, nr=1):
    def f(z):
        kopf, rows = tabelle_mit_kopf(z, 'Kontakte (')
        return zahl(rows[nr - 1][[k.replace('\xa0', ' ') for k in kopf].index(spalte)].replace(' *', ''))
    return f
_T68 = {k: v for k, v in (('a', 't68a_stoss_kugel_starr'), ('b', 't68b_stoss_kugel_plastisch'), ('c', 't68c_stoss_kugel_masse'),
    ('d', 't68d_stoss_kugel_masselos'), ('e', 't68e_stoss_pkw_linear'), ('f', 't68f_stoss_pkw_polygon'), ('g', 't68g_stoss_pkw_kragarm'),
    ('h', 't68h_stoss_traeger_eigengewicht'), ('j', 't68j_stoss_schraeg'), ('j2', 't68j2_stoss_schraeg_lager'), ('k', 't68k_stoss_fliessgelenk'))}
# je Kontakt: Beginn [s], Dauer [ms], Fmax [kN], Impuls [kNs], v davor und danach [m/s]
for _m, _nr, _soll in (
        ('a', 1, (0.45153, 31.86, 45.286, 0.9171, 4.4295, -4.4295)), ('b', 1, (0.45153, 23.89, 45.286, 0.6879, 4.4295, -2.2147)),
        ('c', 1, (0.31928, 6.725, 134.457, 0.5757, 3.1321, -2.5591)), ('d', 2, (0.31971, 21.384, 49.704, 0.6465, 3.1297, -3.1252)),
        ('e', 1, (0.0, 222.14, 294.628, 41.6667, 13.8889, -13.8889)), ('f', 1, (0.0, 108.55, 472.859, 29.0235, 13.8889, -5.4601)),
        ('g', 1, (0.0, 106.42, 386.354, 24.9278, 13.8889, -2.7296)), ('h', 1, (0.14280, 6.840, 58.859, 0.2546, 1.4008, -1.0783)),
        ('h', 2, (0.37192, 6.620, 51.843, 0.2164, 1.1022, -0.9970)), ('j', 1, (0.0, 6.992, 133.508, 0.5943, 3.0, -2.9434)),
        ('k', 1, (0.31928, 15.480, 310.372, 3.0555, 3.1321, -2.8271))):
    _rel = 0.005 if (_m, _nr) == ('h', 2) else 0.01 if _m == 'd' else 0.004      # h: der zweite Stoß hängt empfindlich vom ersten ab
    for _sp, _w, _abs in zip(('t [s]', 'Dauer [ms]', 'Fmax [kN]', 'Impuls [kNs]', 'v davor [m/s]', 'v danach [m/s]'), _soll, (0.00005, 0, 0, 0, 0, 0)):
        PRUEFUNGEN.append((_T68[_m], f'Kontakt {_nr}: {_sp}', _w, max(_abs, _rel * abs(_w)) if _sp != 't [s]' or _nr == 1 and _m == 'd' else (0.001 if _nr == 2 else 0.00005), _t68(_sp, _nr)))
PRUEFUNGEN.append((_T68['a'], 'Rücksprung auf die Fallhöhe v²/2g [m]', 1.0, 0.002, lambda z: _t68('v danach [m/s]')(z) ** 2 / 19.62))
PRUEFUNGEN.append((_T68['b'], 'Rücksprung ab Hindernis [m] (Scheitel 0,216 m über dem Berührpunkt)', 0.2160, 0.002,
                   lambda z: zv_text(z, r'bleibende Eindrückung ([0-9.,]+) mm') / 1000 * -1 + _t68('v danach [m/s]')(z) ** 2 / 19.62))
PRUEFUNGEN.append((_T68['c'], 'max w Knoten 2 [mm]', 12.108, 0.02, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
for _m, _werte, _tol in (('c', ((0.35, 11.6597), (0.4, -6.0994), (0.45, -2.9011)), 0.02), ('g', ((0.05, 18.5907), (0.1, 88.6300), (0.3, -69.9575), (0.6, 148.2558)), 0.05),
                         ('h', ((0.2, 3.3333 - 0.8437), (0.3, 3.3333 - 0.4607), (0.4, 3.3333 + 3.0706), (0.5, 3.3333 + 3.4227)), 0.02), ('k', ((0.35, 6.9149), (0.4, 20.2768), (0.5, 39.5004), (0.6, 48.7241)), 0.03)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_T68[_m], f'w Knoten 2 bei t = {_t} s [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
PRUEFUNGEN.append((_T68['d'], 'max w wie nach dem Stoßfaktor [mm]', 20.2375, 0.02 * 20.2375, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
PRUEFUNGEN.append((_T68['g'], 'max w Knoten 2 [mm]', 153.452, 0.05, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
for _m, _s in (('e', 982.093), ('f', 702.858), ('g', 662.932)):
    PRUEFUNGEN.append((_T68[_m], 'größte Eindrückung [mm]', _s, 0.1, lambda z: zv_text(z, r'größte Eindrückung smax = ([0-9.,]+) mm')))
PRUEFUNGEN.append((_T68['f'], 'bleibende Eindrückung [mm]', 702.858 - 472.859 / 5.0, 0.1, lambda z: zv_text(z, r'bleibende Eindrückung ([0-9.,]+) mm')))
PRUEFUNGEN.append((_T68['f'], 'dissipierte Energie = ½ m (v² - v²) [kNm]', 0.75 * (13.8889 ** 2 - 5.4601 ** 2), 0.1, lambda z: zv_text(z, r'dissipierte Energie ([0-9.,]+) kNm')))
PRUEFUNGEN.append((_T68['a'], 'Text: Handrechnung Fmax [kN]', 45.2863, 0.001, lambda z: zv_text(z, r'Zum Vergleich.*Fmax = ([0-9.,]+) kN')))
PRUEFUNGEN.append((_T68['b'], 'Text: Stoßzahl √(k/k_e)', 0.5, 1e-6, lambda z: zv_text(z, r'Stoßzahl e = ([0-9.,]+)')))
PRUEFUNGEN.append((_T68['f'], 'Text: Handrechnung Fmax [kN]', 472.859, 0.01, lambda z: zv_text(z, r'Zum Vergleich.*Fmax = ([0-9.,]+) kN')))
PRUEFUNGEN.append((_T68['e'], 'max Lagerkraft Az\' Knoten 1 = Fmax [kN]', 294.628, 0.02, lambda z: zv_lager(z, 1, "Az' [kN]", 'max')))
PRUEFUNGEN.append((_T68['j2'], 'Fmax = v √(k m_red), m_red mit 10 t/cos²60° [kN]', 3.0 * math.sqrt(20000.0 * 0.1 * 40.0 / 40.1), 0.1, _t68('Fmax [kN]')))
PRUEFUNGEN.append((_T68['j2'], "max Lagerkraft Az' = Fmax sin 60° [kN]", 116.047, 0.15, lambda z: zv_lager(z, 2, "Az' [kN]", 'max')))
PRUEFUNGEN.append((_T68['j'], 'max u in Stoßrichtung bei 0,1 s: w [mm]', 3.405, 0.01, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
PRUEFUNGEN.append((_T68['k'], 'Ehyst des Gelenks [kNm]', 0.42680, 0.002, _t67_feder('1 Ma', 's [mrad]', 'Ehyst [kNm]')))
PRUEFUNGEN.append((_T68['k'], 'Gelenkmoment max [kNm]', 40.0, 1e-6, lambda z: max(abs(_t67_feder('1 Ma', 'F [kNm]', 'max')(z)), abs(_t67_feder('1 Ma', 'F [kNm]', 'min')(z)))))
for _m in _T68.values():
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', 0.0, 0.5, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
PRUEFUNGEN.append(('t68i_stoss_mit_boden', 'Meldung Stoßkörper und Bodenbeschleunigung', 1.0, 0.0,
                   lambda z: float(any(r.startswith('Stoßkörper und Bodenbeschleunigung gehen vorerst nicht zusammen') for r in z))))
PRUEFUNGEN.append(('t68i2_stoss_knoten_fehlt', 'Meldung: Knoten gibt es nicht', 1.0, 0.0,
                   lambda z: float(any(r.startswith('Zeitverlauf: den Knoten mit der ID 7 (Stoßkörper) gibt es nicht') for r in z))))
PRUEFUNGEN.append(('t68i3_stoss_modal', 'Hinweis: Stoßkörper nur mit Zeitintegration', 1.0, 0.0,
                   lambda z: float(any(r.startswith('Hinweis: der Stoßkörper wird nur mit') for r in z))))
for _m in ('t68i_stoss_mit_boden', 't68i2_stoss_knoten_fehlt'):
    PRUEFUNGEN.append((_m, 'keine Ergebnisse', 0.0, 0.0, lambda z: float(any(r.startswith('## Zeitverlauf') for r in z))))
for _mu, _text in ((r'^##STOSS Vergleich: .*F max = 141,06 kN.*Bild=true', 'Dialog: Vergleichswerte und Bild'), (r'^##STOSS Dialog gleich: true', 'Dialog mit ok: Eingabe gleich'),
                   (r'^##STOSS Vorlage Pkw: Masse=1.5 v0=13.89 Knoten=2 Zeilen=3', 'Vorlage Pkw füllt die Felder, Knoten bleibt'),
                   (r'^##STOSS Abbrechen gleich: true', 'Abbrechen verwirft'), (r'^##STOSS Masse 0 abgewiesen: true', 'Masse 0 wird abgewiesen'),
                   (r'^##UMSCHALTEN zurück gleich: true', 'Umschalten: Eingabe gleich'), (r'^##UMSCHALTEN geladen gleich: true', 'gespeichert und geladen: gleich'),
                   (r'^##UMSCHALTEN Dialog gleich: true', 'Dialog Zeitverlauf mit ok: Stoßkörper bleibt')):
    PRUEFUNGEN.append((_T68['c'], _text, 1.0, 0.0, _t66g(_mu)))
PRUEFUNGEN.append((_T68['c'], 'PDF: Stoßkörper in der Eingabe', 1.0, 0.0, lambda z: pdf_hat(z, r'Stoßkörper „Kugel“: Masse 0,1 t, Knoten 2')))
PRUEFUNGEN.append((_T68['c'], 'PDF: Tabelle der Kontakte', 1.0, 0.0, lambda z: pdf_hat(z, r'^Kontakte')))


# T69: zentrale Differenzen (Stufe 4), Sollwerte aus nachrechnung/t69_nachrechnung.py; d wie t68c/g, h wie t67a
def _t69_meldung(anfang):
    return lambda z: float(any(r.startswith(anfang) for r in z))
def _t69_dt_cr(z):
    for r in z:
        m = re.search(r'kritische Zeitschritt Δt_cr = ([0-9.,]+) s|Kritischer Zeitschritt Δt_cr = ([0-9.,]+) s', r)
        if m: return 1000.0 * zahl(m.group(1) or m.group(2))
    raise ValueError('Δt_cr fehlt')
_A69, _A692, _A693, _B69, _C69 = 't69a_zd_ausschwingen', 't69a2_zd_gedaempft', 't69a3_zd_automatisch', 't69b_zd_traeger', 't69c_zd_zeitschritt_zu_gross'
_D69, _D692, _H69 = 't69d_zd_stoss_kugel', 't69d2_zd_stoss_pkw', 't69h_zd_fliessgelenk'
for _m, _werte, _tol in ((_A69, ((0.0, 10.0), (0.5, 3.4001), (1.0, -7.6878)), 0.001), (_A692, ((0.5, 1.9534), (1.0, -1.5929)), 0.001),
                         (_B69, ((0.05, 2.5365), (0.1, -8.5366), (0.2, 5.4550)), 0.001),
                         (_D69, ((0.35, 11.6597), (0.4, -6.0994), (0.45, -2.9011)), 0.02),
                         (_D692, ((0.05, 18.5907), (0.1, 88.6300), (0.3, -69.9575), (0.6, 148.2558)), 0.05),
                         (_H69, ((0.2, -29.7864), (0.4, -60.5363), (0.7, -49.8940), (1.0, -60.3882)), 0.01)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'w Knoten 2 bei t = {_t} s [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'w Knoten 2')))
for _m, _dt in ((_A69, 133.3333), (_A692, 120.6650), (_B69, 0.143390), (_C69, 0.143390)):
    PRUEFUNGEN.append((_m, 'kritischer Zeitschritt [ms]', _dt, 0.001 * _dt, _t69_dt_cr))
for _m, _soll in ((_D69, (0.31928, 6.725, 134.457, 0.5757, 3.1321, -2.5591)), (_D692, (0.0, 106.42, 386.354, 24.9278, 13.8889, -2.7296))):
    for _sp, _w in zip(('t [s]', 'Dauer [ms]', 'Fmax [kN]', 'Impuls [kNs]', 'v davor [m/s]', 'v danach [m/s]'), _soll):
        PRUEFUNGEN.append((_m, f'Kontakt 1: {_sp}', _w, 0.00002 if _sp == 't [s]' else 0.002 * abs(_w), _t68(_sp)))
PRUEFUNGEN.append((_H69, 'Ehyst des Gelenks [kNm]', 0.55936, 0.001, _t67_feder('1 Ma', 's [mrad]', 'Ehyst [kNm]')))
PRUEFUNGEN.append((_H69, 'größte Gelenkverdrehung [mrad]', 14.3841, 0.003, _t67_feder('1 Ma', 's [mrad]', 'max')))
for _m in (_A69, _A692, _A693, _B69, _D69, _D692, _H69, 't69g_zd_boden'):
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', 0.0, 0.006, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
PRUEFUNGEN.append((_A693, 'Δt automatisch: höchstens T₁/20 (48 Schritte je 1 s)', 1.0 / 48.0, 1e-6, lambda z: zv_text(z, r'## Δt = ([0-9.,]+) s')))
PRUEFUNGEN.append((_D69, 'Δt automatisch: höchstens 0,9 Δt_cr', 0.9, 0.01, lambda z: 1000.0 * zv_text(z, r'## Δt = ([0-9.,]+) s') / _t69_dt_cr(z)))
def _t69_periode(z):
    """mittlere Periode aus dem ersten und letzten Nulldurchgang der Tabelle"""
    _, rows = tabelle_mit_kopf(z, 'Zeitverlauf am Kontrollknoten')
    t, u = [zahl(r[0]) for r in rows], [zahl(r[1]) for r in rows]
    n = [t[i - 1] + (t[i] - t[i - 1]) * u[i - 1] / (u[i - 1] - u[i]) for i in range(1, len(t)) if u[i - 1] * u[i] < 0.0]
    return 2.0 * (n[-1] - n[0]) / (len(n) - 1)
PRUEFUNGEN.append((_B69, 'konzentrierte Massen: erste Periode [ms]', 2000.0 * math.pi / 99.22986, 0.1, lambda z: 1000.0 * _t69_periode(z)))
PRUEFUNGEN.append(('t69f_ref_zi_traeger_konsistent', 'konsistente Massen: erste Periode [ms]', 2000.0 * math.pi / 99.42915, 0.1, lambda z: 1000.0 * _t69_periode(z)))
for _m, _anfang, _text in ((_C69, 'Zeitverlauf: nicht gerechnet, der Zeitschritt 0,00015056 s ist größer', 'Meldung: Δt größer als Δt_cr'),
                           ('t69e_zd_ohne_masse', 'Zeitverlauf: nicht gerechnet, zentrale Differenzen brauchen an jedem Freiheitsgrad eine Masse. Ohne Masse: Knoten 2 φ.', 'Meldung: Freiheitsgrad ohne Masse'),
                           ('t69e2_zd_zu_viele_schritte', 'Zeitverlauf: nicht gerechnet, der kritische Zeitschritt Δt_cr = 0,00000009128 s (maßgebend: Knoten 2 φ) ist zu klein', 'Meldung: zu viele Zeitschritte'),
                           ('t69f3_zd_rayleigh_beta', 'Zeitverlauf: nicht gerechnet, der Zeitschritt 0,0001 s ist größer', 'Rayleigh mit β: Δt_cr wird viel kleiner')):
    PRUEFUNGEN.append((_m, _text, 1.0, 0.0, _t69_meldung(_anfang)))
    PRUEFUNGEN.append((_m, 'keine Ergebnisse', 0.0, 0.0, lambda z: float(any(r.startswith('## Zeitverlauf') for r in z))))
_XI69 = 0.5 * 0.001 * 13947.930
PRUEFUNGEN.append(('t69f3_zd_rayleigh_beta', 'kritischer Zeitschritt mit ξ bei ω_max [ms]', 2000.0 / 13947.930 * (math.sqrt(1.0 + _XI69 ** 2) - _XI69), 0.00002, _t69_dt_cr))
for _titel, _schl, _text in (('Extremwerte der Knotenverschiebungen', ('2', 'w [mm]'), 'w in Feldmitte'), ('Extremwerte der Lagerreaktionen', ('1', 'My [kNm]'), 'Einspannmoment'),
                             ('Extremwerte der Lagerreaktionen', ('3', "Az' [kN]"), 'Lagerkraft rechts')):
    PRUEFUNGEN.append(('t69g_zd_boden', f'Bodenbewegung: min {_text}, Verhältnis zu HHT-α mit konsistenten Massen', 1.0, 0.01,
                       lambda z, ti=_titel, sc=_schl: zv_spalte(z, ti, sc, 'min') / zv_spalte(lies('t69g_ref_zi_boden', ORDNER[0]), ti, sc, 'min')))
for _m, _ref, _werte in (('t69i_zd_rahmen', 't69i_ref_rahmen', (('Extremwerte der Knotenverschiebungen', ('2', 'u [mm]'), 'min', 'u Rahmenecke'),
                              ('Extremwerte der Lagerreaktionen', ('1', "Az' [kN]"), 'max', 'Lagerkraft links'), ('Extremwerte der Lagerreaktionen', ('4', 'My [kNm]'), 'max', 'Fußmoment rechts'))),
                         ('t69j_zd_schichtenstab', 't69j_ref_schichtenstab', (('Extremwerte der Knotenverschiebungen', ('4', 'w [mm]'), 'min', 'w'),
                              ('Extremwerte der Lagerreaktionen', ('1', "Az' [kN]"), 'min', 'Lagerkraft')))):
    for _titel, _schl, _sp, _text in _werte:
        PRUEFUNGEN.append((_m, f'{_sp} {_text}, Verhältnis zu HHT-α mit konsistenten Massen', 1.0, 0.025,
                           lambda z, ti=_titel, sc=_schl, sp=_sp, ref=_ref: zv_spalte(z, ti, sc, sp) / zv_spalte(lies(ref, ORDNER[0]), ti, sc, sp)))
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', 0.0, 0.006, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
for _mu, _text in ((r'^##ZENTRAL offen: dt=true auto=true alpha=false beta=false', 'Dialog: Felder der zentralen Differenzen'), (r'^##ZENTRAL Dialog gleich: true', 'Dialog mit ok: Eingabe gleich'),
                   (r'^##ZENTRAL automatisch: dt=false auto=true', 'Δt automatisch blendet Δt aus'), (r'^##ZENTRAL HHT: dt=true auto=false alpha=true beta=false', 'HHT-α: Δt wieder sichtbar'),
                   (r'^##ZENTRAL ohne dt: verfahren=zentral dt_auto=true dt=0.01; zentrale Differenzen \(explizit\), Δt automatisch', 'automatisch: leeres Δt bleibt beim alten Wert'),
                   (r'^##ZENTRAL dt 0 abgewiesen: true', 'ohne Automatik wird Δt = 0 abgewiesen'), (r'^##UMSCHALTEN geladen gleich: true', 'gespeichert und geladen: gleich')):
    PRUEFUNGEN.append((_A69, _text, 1.0, 0.0, _t66g(_mu)))
PRUEFUNGEN.append((_A69, 'PDF: Verfahren in der Eingabe', 1.0, 0.0, lambda z: pdf_hat(z, r'Verfahren: zentrale Differenzen \(explizit\)')))
PRUEFUNGEN.append((_A69, 'PDF: kritischer Zeitschritt', 1.0, 0.0, lambda z: pdf_hat(z, r'Kritischer Zeitschritt Δtcr = 0,1333 s|Kritischer Zeitschritt Δt_cr = 0,1333 s')))

# t28k-o: aufgebrachte Last im eigenen Diagramm der Zeitverlaufskurve (V3.14.0), Sollwerte aus der Lastsumme von Hand
_K28 = 't28k_zv_kraft_automatisch'
for _m, _muster, _soll in ((_K28, r'^##ZV Kasten: .*ΣPz = ([-0-9.,]+) kN', 94.0), (_K28, r'^Aufgebrachte Last ΣPz: max ([-0-9.,]+) kN', 94.0),
                           (_K28, r'^Aufgebrachte Last ΣPz: max .* \(t = ([-0-9.,]+) s\), min', 0.1),
                           ('t28l_zv_kraft_summe_x', r'^##ZV Kasten: .*ΣPx = ([-0-9.,]+) kN', 22.0),
                           ('t28m_zv_kraft_knoten_und_boden', r'^##ZV Kasten: .*Knoten 2: Pz = ([-0-9.,]+) kN', 20.0),
                           ('t28n_zv_kraft_nur_moment', r'^##ZV Kasten: .*f\(t\) = ([-0-9.,]+) -', 2.0)):
    PRUEFUNGEN.append((_m, 'dargestellte Kraft: ' + _muster[1:32], _soll, 1e-3, lambda z, mu=_muster: zv_text(z, mu)))
for _m, _mu, _text in ((_K28, r'^##KRAFTBILD u: Linien=2 Marken=2 ΣPz \[kN\] w \[mm\]', 'zwei Diagramme: Last, Verschiebung'),
                       ('t28m_zv_kraft_knoten_und_boden', r'^##KRAFTBILD u: Linien=3 Marken=3 Knoten 2: Pz \[kN\] agx \[m/s²\] w \[mm\]', 'drei Diagramme: Last, Boden, Verschiebung'),
                       ('t28o_zv_kraft_keine', r'^##KRAFTBILD u: Linien=1 Marken=1 w \[mm\]', 'keine: nur die Verschiebung'),
                       ('t68a_stoss_kugel_starr', r'^##KRAFTBILD u: Linien=2 Marken=2 Kontaktkraft F \[kN\]', 'Stoß: Kontaktkraft über der Verschiebung'),
                       ('t68a_stoss_kugel_starr', r'^##KRAFTBILD KF: Linien=1 Marken=1 Kontaktkraft F \[kN\]$', 'Stoß: Kontaktkraft nicht doppelt'),
                       (_K28, r'^##KRAFTDIALOG Knoten versteckt: true, Kontaktkraft versteckt: true', 'Dialog: nur passende Felder'),
                       (_K28, r'^##KRAFTDIALOG gleich: true', 'Dialog mit ok: Eingabe gleich'), (_K28, r'^##KRAFTDIALOG Knoten sichtbar: true', 'Dialog: Knotenfeld erscheint'),
                       (_K28, r'^##KRAFTDIALOG ohne Knoten abgewiesen: true', 'Dialog: Knoten-ID fehlt'), (_K28, r'^##KRAFTDIALOG gespeichert: knoten 2 0', 'Dialog: Auswahl gespeichert')):
    PRUEFUNGEN.append((_m, _text, 1.0, 0.0, _t66g(_mu)))
PRUEFUNGEN.append((_K28, 'PDF: aufgebrachte Last', 1.0, 0.0, lambda z: pdf_hat(z, r'Aufgebrachte Last ΣPz: max 94,00 kN')))

# T71: Kraftanregung mit Elementlasten. a) geschlossene Lösung: Kopf unter 3qL/8, Fuß M = -(k w L + qL²/8), A = k w + 5qL/8
_A71 = 't71a_zv_streckenlast'
for _t in (0.1, 0.2):
    _kwt = 7.5 * (1.0 - math.cos(15.0 * _t))
    for _art, _nr, _j, _soll, _text in (('ZVK', 2, 1, _kwt / 2250.0, 'w Kopf [m]'), ('ZVS', 1, 2, -4.0 * _kwt - 10.0, 'Ma [kNm]'), ('ZVS', 1, 1, _kwt + 12.5, 'Va [kN]'),
                                        ('ZVS', 1, 4, _kwt - 7.5, 'Ve [kN]'), ('ZVS', 1, 5, 0.0, 'Me [kNm]'), ('ZVL', 1, 1, _kwt + 12.5, 'Az Fuß [kN]')):
        PRUEFUNGEN.append((_A71, f't = {_t} s: {_text}', _soll, 2e-3 * max(1.0, abs(_soll)) if _art != 'ZVK' else 2e-6, lambda z, t=_t, a=_art, n=_nr, j=_j: zv_zustand(z, t, a, n, j)))
PRUEFUNGEN.append((_A71, 'Hülle M in Stabmitte, min = -2·15 + 5 [kNm]', -25.0, 0.05, lambda z: zv_spalte(z, 'Hüllkurve M', ('1', 2.0), 'min M [kNm]')))
PRUEFUNGEN.append((_A71, 'max Az Fuß = 15 + 12,5 [kN]', 27.5, 0.05, lambda z: zv_lager(z, 1, "Az' [kN]", 'max')))


def zv_zustand_vergleich(z, ref, faktor):
    """größte Abweichung aller Stabend- und Lagerkräfte (ZVS, ZVL) vom Zwilling mal faktor, bezogen auf den größten Wert"""
    def werte(zeilen):
        return [[float(x) for x in r.split('\t')[2:]] for r in zeilen if r.startswith(('ZVS\t', 'ZVL\t'))]
    a, b = werte(z), werte(ref)
    if len(a) != len(b) or len(b) == 0:
        raise ValueError('verschieden viele Werte')
    groesst = max(abs(x) for r in b for x in r) * faktor
    return max(abs(x - faktor * y) for r, s in zip(a, b) for x, y in zip(r, s)) / groesst


def zv_huelle_vergleich(z, ref, g, faktor):
    """Hüllkurve g gegen die statische Zustandslinie des Zwillings mal faktor an allen gemeinsamen Stellen; verglichen wird
    der Grenzwert auf der Seite des statischen Werts, Rückgabe größte Abweichung bezogen auf den größten Wert"""
    def zeilen(zz, spalten):
        kopf, rows = tabelle_mit_kopf(zz, 'Hüllkurve ' + g)
        kopf = [k.replace('\xa0', ' ') for k in kopf]
        js = [next(j for j, k in enumerate(kopf) if k.startswith(sp)) for sp in spalten]
        erg = {}
        for r in rows:
            erg.setdefault((r[0], r[1]), []).append([zahl(r[j]) for j in js])
        return erg
    a, b = zeilen(z, ('max', 'min')), zeilen(ref, ('stat.',))
    groesst = max(abs(w[0]) for ww in b.values() for w in ww) * faktor
    abw, anzahl = 0.0, 0
    for stelle, stat in b.items():
        if stelle not in a or len(a[stelle]) != len(stat):
            continue
        for (hi, lo), (s,) in zip(a[stelle], stat):
            abw = max(abw, min(abs(hi - faktor * s), abs(lo - faktor * s)))
            anzahl += 1
    if anzahl < 10:
        raise ValueError('zu wenige gemeinsame Stellen')
    return abw / groesst


for _m, _ref, _f, _gg in (('t71b2_zv_rahmen_modal', 't71b_ref_rahmen', 1.0, 'MVN'), ('t71b_zi_rahmen', 't71b_ref_rahmen', 1.0, 'MVN'), ('t71c_zi_mit_ausgang', 't71b_ref_rahmen', 2.0, 'MVN'),
                          ('t71d_zi_schichtenstab', 't71d_ref_schichtenstab', 1.0, 'MV')):
    PRUEFUNGEN.append((_m, 'Stabend- und Lagerkräfte wie statisch, größte Abweichung', 0.0, 2e-3, lambda z, r=_ref, f=_f: zv_zustand_vergleich(z, lies(r, ORDNER[0]), f)))
    for _g in _gg:
        PRUEFUNGEN.append((_m, f'Zustandslinie {_g} wie statisch, größte Abweichung', 0.0, 2e-3, lambda z, r=_ref, f=_f, g=_g: zv_huelle_vergleich(z, lies(r, ORDNER[0]), g, f)))
# e, f: Kragarm mit Federgelenk am Fuß, q = 2 kN/m und P = -2 kN am Kopf: M = -(2·8 - 2·4) = -8 kNm, Az = 6 kN; f) fließt bei 6 kNm
PRUEFUNGEN.append(('t71e_fna_elastisch', 'Fußmoment = -(qL²/2 - P L) [kNm]', -8.0, 0.02, lambda z: zv_zustand(z, 10.0, 'ZVS', 1, 2)))
PRUEFUNGEN.append(('t71e_fna_elastisch', 'Lagerkraft = qL - P [kN]', 6.0, 0.02, lambda z: zv_zustand(z, 10.0, 'ZVL', 1, 1)))
PRUEFUNGEN.append(('t71f_fna_fliessen', 'Fußmoment = Fließmoment [kNm]', -6.0, 0.02, lambda z: zv_zustand(z, 10.0, 'ZVS', 1, 2)))
# g: Lagerkraftsumme = Lastsumme mal f = 2, auch mit Lasten direkt im Lager
for _r, _soll in (('x', 22.0), ('z', 94.0)):
    PRUEFUNGEN.append(('t71g_zv_lastsumme', f'max ΣA{_r} = ΣP{_r} [kN]', _soll, 0.02, lambda z, r=_r: zv_text(z, 'Summe der Lagerkräfte ΣA' + r + r': max ([-0-9.,]+) kN')))


# T72: Verformungsfiguren bei starren Stabenden, gezeichnete Punkte (Zeilen FIG art Element x x0 z0 X Z)
def figur_punkte(z, art):
    """je Element die Liste der Punkte [x, x0, z0, X, Z]"""
    erg = {}
    for r in z:
        f = r.split('\t')
        if f[0] == 'FIG' and f[1] == art:
            erg.setdefault(int(f[2]), []).append([float(v) for v in f[3:]])
    return erg


def figur_achse(z, art, staebe):
    """größter Abstand [m] der unverformten Bezugspunkte vom Anfang und Ende des elastischen Teils und
    größter Sprung an den Teilungspunkten; staebe: je Stab die Elemente (in
    Stabrichtung), (x1, z1, x2, z2) und die starren Enden aL, aR"""
    punkte = figur_punkte(z, art)
    abstand = 0.0
    for elemente, (x1, z1, x2, z2), a_l, a_r in staebe:
        laenge = math.hypot(x2 - x1, z2 - z1)
        co, si = (x2 - x1) / laenge, (z2 - z1) / laenge
        anfang, ende = punkte[elemente[0]][0], punkte[elemente[-1]][-1]
        abstand = max(abstand, math.hypot(anfang[1] - x1 - a_l * co, anfang[2] - z1 - a_l * si))
        abstand = max(abstand, math.hypot(ende[1] - x2 + a_r * co, ende[2] - z2 + a_r * si))
        for links, rechts in zip(elemente[:-1], elemente[1:]):        # Teilungspunkte: kein Sprung, auch nicht verformt
            p, q = punkte[links][-1], punkte[rechts][0]
            abstand = max(abstand, math.hypot(p[1] - q[1], p[2] - q[2]), math.hypot(p[3] - q[3], p[4] - q[4]))
    return abstand


def figur_knoten(z, staebe, knoten):
    """Zeitverlauf: größter Abstand der gezeichneten Stabenden von der Lage aus Knotenverschiebung und -drehung über das starre
    Ende (Kinematik des starren Körpers), geteilt durch den Maßstab [m]; knoten: je Stab die Knotennummern"""
    punkte = figur_punkte(z, 'zeitverlauf')
    sf = float(next(r for r in z if r.startswith('##FIGUR zeitverlauf')).split('=')[1])
    abstand = 0.0
    for (elemente, (x1, z1, x2, z2), a_l, a_r), (ka, ke) in zip(staebe, knoten):
        laenge = math.hypot(x2 - x1, z2 - z1)
        co, si = (x2 - x1) / laenge, (z2 - z1) / laenge
        for p, xk, zk, nr, a in ((punkte[elemente[0]][0], x1, z1, ka, a_l), (punkte[elemente[-1]][-1], x2, z2, ke, -a_r)):
            u, w, phi = [zv_zustand(z, 10.0, 'ZVK', nr, j) for j in range(3)]
            x_soll = xk + a * co + sf * (u + a * phi * si)
            z_soll = zk + a * si + sf * (w - a * phi * co)
            abstand = max(abstand, math.hypot(p[3] - x_soll, p[4] - z_soll) / sf)
    return abstand


_F72A = [((1, 2), (0, 0, 0, -4), 0.0, 0.2), ((3, 4, 5), (0, -4, 5, -5), 0.3, 0.3), ((6,), (5, 0, 5, -5), 0.0, 0.0),
         ((7, 8), (5, -5, 8, -5), 0.0, 0.0), ((9,), (0, 0, 5, -5), 0.0, 0.0)]
_F72B = [((1, 2), (1, 0, 4, -4), 0.4, 0.3)]
for _m, _st, _arten in (('t72a_figuren_zeitverlauf', _F72A, ('zeitverlauf', 'dyn_eigenform')), ('t72b_figuren_th2', _F72B, ('knickfigur', 'schiefstellung', 'vorverformung'))):
    for _art in _arten:
        PRUEFUNGEN.append((_m, f'{_art}: Biegelinie beginnt und endet am starren Ende, Abstand [m]', 0.0, 1e-6, lambda z, a=_art, s=_st: figur_achse(z, a, s)))
PRUEFUNGEN.append(('t72a_figuren_zeitverlauf', 'zeitverlauf: Stabenden folgen Knotenverschiebung und -drehung, Abstand [m]', 0.0, 3e-6,
                   lambda z: figur_knoten(z, _F72A, ((1, 2), (2, 3), (4, 3), (3, 5), (1, 3)))))


# T73: starre Stabenden im Zeitverlauf (Zeilen FIGS art Element Ende X Z am Knoten, X Z am elastischen Teil), auch am Rahmen t72a
def figur_starr(z, art='zeitverlauf'):
    """gezeichnete starre Enden {(Element, Ende): [X, Z am Knoten, X, Z am elastischen Teil]} und Maßstab"""
    sf = float(next(r for r in z if r.startswith('##FIGUR ' + art + ' ')).split('=')[1])
    erg = {}
    for r in z:
        f = r.split('\t')
        if f[0] == 'FIGS' and f[1] == art:
            erg[(int(f[2]), int(f[3]))] = [float(v) for v in f[4:]]
    return erg, sf


def starr_anschluss(z, art='zeitverlauf'):
    """größter Sprung zwischen starrem Ende und Biegelinie, geteilt durch den Maßstab [m]"""
    enden, sf = figur_starr(z, art)
    punkte = figur_punkte(z, art)
    sprung = 0.0
    for (nr, ende), s in enden.items():
        p = punkte[nr][0] if ende == 1 else punkte[nr][-1]
        sprung = max(sprung, math.hypot(s[2] - p[3], s[3] - p[4]) / sf)
    return sprung


def starr_knoten(z, soll):
    """größter Abstand des Anfangs der starren Enden vom verschobenen Knoten, geteilt durch den Maßstab [m];
    soll: {(Element, Ende): (Knoten, x, z, Lagerdrehung in Grad)}"""
    enden, sf = figur_starr(z)
    abstand = 0.0
    for stelle, (nr, xk, zk, grad) in soll.items():
        ur, wr = [zv_zustand(z, 10.0, 'ZVK', nr, j) for j in range(2)]
        co, si = math.cos(math.radians(grad)), math.sin(math.radians(grad))
        u, w = co * ur + si * wr, -si * ur + co * wr
        abstand = max(abstand, math.hypot(enden[stelle][0] - xk - sf * u, enden[stelle][1] - zk - sf * w) / sf)
    return abstand


_S72 = {(2, 2): (2, 0, -4, 0), (3, 1): (2, 0, -4, 0), (5, 2): (3, 5, -5, 0)}
_S73 = {(1, 1): (1, 0, 0, 0), (2, 2): (2, 1, -4, 0), (3, 1): (2, 1, -4, 0), (3, 2): (3, 6, -4, 30)}
for _m, _soll in (('t72a_figuren_zeitverlauf', _S72), ('t73a_starr_modal', _S73), ('t73b_starr_zi', _S73)):
    PRUEFUNGEN.append((_m, 'Anzahl der gezeichneten starren Enden', float(len(_soll)), 0.0, lambda z: float(len(figur_starr(z)[0]))))
    PRUEFUNGEN.append((_m, 'starre Enden schließen an die Biegelinie an, Sprung [mm]', 0.0, 1e-6, lambda z: 1000.0 * starr_anschluss(z)))
    PRUEFUNGEN.append((_m, 'starre Enden beginnen am verschobenen Knoten, Abstand [mm]', 0.0, 2e-3, lambda z, s=_soll: 1000.0 * starr_knoten(z, s)))
for _m in ('t73a_starr_modal', 't73b_starr_zi'):
    PRUEFUNGEN.append((_m, 'Rollenlager 30°: verschiebt sich längs der Rollbahn, größer als 0,01 mm', 1.0, 0.0,
                       lambda z: 1.0 if abs(zv_zustand(z, 10.0, 'ZVK', 3, 0)) > 1e-5 and abs(zv_zustand(z, 10.0, 'ZVK', 3, 1)) < 1e-9 else 0.0))


# T74: starre Stabenden an gedrehten Lagern, statische Verformungen
def starr_lager(z, art, stelle, xk, zk, grad):
    """Verschiebung (u, w) [mm] des Knotens am starren Ende im gedrehten Lagersystem, aus der Zeichnung zurückgerechnet"""
    enden, sf = figur_starr(z, art)
    u, w = (enden[stelle][0] - xk) / sf, (enden[stelle][1] - zk) / sf
    co, si = math.cos(math.radians(grad)), math.sin(math.radians(grad))
    return 1000.0 * (co * u - si * w), 1000.0 * (si * u + co * w)


for _m, _arten in (('t74a_starr_statisch', (('statisch:1', 0.0), ('statisch:2', 20.0), ('statisch:3', 20.0))), ('t74b_starr_th2', (('statisch:1', 20.0),))):
    for _art, _w in _arten:
        PRUEFUNGEN.append((_m, f'{_art}: Anzahl der starren Enden', 4.0, 0.0, lambda z, a=_art: float(len(figur_starr(z, a)[0]))))
        PRUEFUNGEN.append((_m, f'{_art}: starre Enden schließen an die Biegelinie an, Sprung [mm]', 0.0, 1e-5, lambda z, a=_art: 1000.0 * starr_anschluss(z, a)))
        PRUEFUNGEN.append((_m, f'{_art}: Lager 30°, Verschiebung quer zur Rollbahn [mm]', _w, 1e-5, lambda z, a=_art: starr_lager(z, a, (3, 2), 6, -4, 30)[1]))
        PRUEFUNGEN.append((_m, f'{_art}: Lager 20°, Verschiebung in der starren Richtung [mm]', 0.0, 1e-5, lambda z, a=_art: starr_lager(z, a, (1, 1), 0, 0, 20)[1]))
        PRUEFUNGEN.append((_m, f'{_art}: beide Lager verschieben sich in der freien Richtung (> 0,1 mm)', 1.0, 0.0,
                           lambda z, a=_art: 1.0 if min(abs(starr_lager(z, a, (3, 2), 6, -4, 30)[0]), abs(starr_lager(z, a, (1, 1), 0, 0, 20)[0])) > 0.1 else 0.0))


# T75: Bodenpressung bei Kombinationen, aus der Zeichnung zurückgerechnet (Balken waagerecht, Druck nach unten)
def pressung(z, art):
    """gezeichnete Bodenpressung [kN/m] an allen Punkten, Druck positiv"""
    sf = float(next(r for r in z if r.startswith('##FIGUR ' + art + ' ')).split('=')[1])
    werte = []
    for punkte in figur_punkte(z, art).values():
        for p in punkte:
            werte.append((p[4] - p[2]) / sf)
    if len(werte) == 0:
        raise ValueError('keine Punkte zu ' + art)
    return werte


def pressung_abweichung(z, art, teile, konstant=0.0):
    """größte Abweichung [kN/m] der Pressung art von der Summe Faktor · Pressung(art_i) + konstant"""
    ist = pressung(z, art)
    soll = [konstant] * len(ist)
    for faktor, art_i in teile:
        for i, p in enumerate(pressung(z, art_i)):
            soll[i] += faktor * p
    return max(abs(a - b) for a, b in zip(ist, soll))


def pressung_tabelle(z, titel):
    """größte Bodenpressung (Betrag, Spalte press) in der Schnittgrößentabelle eines Elements"""
    kopf, rows = tabelle_mit_kopf(z, titel)
    j = next(i for i, k in enumerate(kopf) if k.startswith('press'))
    return max(abs(zahl(r[j])) for r in rows)


_A75, _B75, _C75 = 't75a_bodenpressung_kombi', 't75b_bodenpressung_schichtenstab', 't75c_bodenpressung_nichtlinear'
for _m, _art, _soll, _text in ((_A75, 1, 50.0, 'LF1: P λ/2'), (_A75, 2, 30.0, 'LF2: q'), (_A75, 3, 100.0, 'K1 = 2 LF1'), (_A75, 4, 80.0, 'K2 = LF1 + LF2'),
                               (_A75, 5, 100.0, 'alle Kombinationen'), (_C75, 1, 100.0, 'K1 = 2 LF1'), (_C75, 2, 80.0, 'K2 = LF1 + LF2'),
                               (_B75, 1, 10.0, 'LF1: q'), (_B75, 2, 20.0, 'K1 = 2 LF1')):
    PRUEFUNGEN.append((_m, f'größte gezeichnete Bodenpressung {_text} [kN/m]', _soll, 0.05, lambda z, a=_art: max(pressung(z, f'bodenpressung:{a}'))))
PRUEFUNGEN.append((_A75, 'K1 = 2 LF1 an allen Punkten, Abweichung [kN/m]', 0.0, 1e-4, lambda z: pressung_abweichung(z, 'bodenpressung:3', ((2.0, 'bodenpressung:1'),))))
PRUEFUNGEN.append((_A75, 'K2 = LF1 + 30 an allen Punkten, Abweichung [kN/m]', 0.0, 1e-4, lambda z: pressung_abweichung(z, 'bodenpressung:4', ((1.0, 'bodenpressung:1'),), 30.0)))
PRUEFUNGEN.append((_B75, 'K1 = 20 an allen Punkten, Abweichung [kN/m]', 0.0, 1e-4, lambda z: pressung_abweichung(z, 'bodenpressung:2', (), 20.0)))
PRUEFUNGEN.append((_A75, 'Tabelle K1, Element 1.20: Bodenpressung [kN/m]', 100.0, 0.05, lambda z: pressung_tabelle(z, 'Element 1.20 ,  Kombination 1')))
PRUEFUNGEN.append((_A75, 'Tabelle LF1, Element 1.20: Bodenpressung [kN/m]', 50.0, 0.05, lambda z: pressung_tabelle(z, 'Element 1.20')))


# T76: starre Stabenden in den Verformungen der Bauzustände
_K76 = {1: ((0, 0), (1, -4)), 2: ((1, -4), (3.5, -4)), 3: ((3.5, -4), (6, -4)), 4: ((6, -4), (6, 0))}      # Knoten je Element


def bau_starr_lagen(z, art):
    """gezeichnete Verschiebungen [m] {(Element, 'S1'/'S2'): Punkte des starren Endes, (Element, 'B'): Punkte der Biegelinie},
    je Punkt (Abstand vom Knoten 1 längs des unverformten Stabes, u, w)"""
    enden, sf = figur_starr(z, art)
    erg = {}
    for nr, punkte in figur_punkte(z, art).items():
        x1, z1 = _K76[nr][0]
        erg[(nr, 'B')] = [(math.hypot(p[1] - x1, p[2] - z1), (p[3] - p[1]) / sf, (p[4] - p[2]) / sf) for p in punkte]
    a_l, a_r = {1: 0.4, 2: 0.5, 4: 0.3}, {1: 0.3, 3: 0.6}
    for (nr, ende), s in enden.items():
        (x1, z1), (x2, z2) = _K76[nr]
        laenge = math.hypot(x2 - x1, z2 - z1)
        co, si = (x2 - x1) / laenge, (z2 - z1) / laenge
        if ende == 1:
            stellen = (0.0, a_l[nr])
        else:
            stellen = (laenge, laenge - a_r[nr])
        erg[(nr, f'S{ende}')] = [(x, (s[2 * i] - x1 - x * co) / sf, (s[2 * i + 1] - z1 - x * si) / sf) for i, x in enumerate(stellen)]
    return erg


def bau_starr_knoten(z, art, paare):
    """größter Abstand [mm] der gezeichneten starren Enden zweier Stäbe am gemeinsamen Knoten"""
    lagen = bau_starr_lagen(z, art)
    abstand = 0.0
    for a, b in paare:
        p, q = lagen[a][0], lagen[b][0]
        abstand = max(abstand, 1000.0 * math.hypot(p[1] - q[1], p[2] - q[2]))
    return abstand


def bau_starr_gerade(z, art):
    """gerade eingebauter Riegel, Stütze (Elemente 2 bis 4): größte Abweichung [mm] quer zum Stab von der Geraden durch die Knoten"""
    lagen = bau_starr_lagen(z, art)
    anfang = {2: lagen[(2, 'S1')][0], 3: lagen[(3, 'B')][0], 4: lagen[(4, 'S1')][0]}
    ende = {2: lagen[(2, 'B')][-1], 3: lagen[(3, 'S2')][0], 4: lagen[(4, 'B')][-1]}
    abweichung = 0.0
    for (nr, _), punkte in lagen.items():
        if nr == 1:
            continue
        quer = 1 if nr == 4 else 2              # Stütze: u, Riegel: w
        (x1, *v1), (x2, *v2) = anfang[nr], ende[nr]
        for p in punkte:
            soll = v1[quer - 1] + (v2[quer - 1] - v1[quer - 1]) * (p[0] - x1) / (x2 - x1)
            abweichung = max(abweichung, 1000.0 * abs(p[quer] - soll))
    return abweichung


def bau_starr_zuwachs(z, art, minuend, subtrahend, z2=None):
    """größte Abweichung [mm] des gezeichneten Zuwachses von der Differenz zweier Gesamtzustände (aus z2, falls angegeben)"""
    ist, m, s = bau_starr_lagen(z, art), bau_starr_lagen(z2 or z, minuend), bau_starr_lagen(z2 or z, subtrahend)
    if ist.keys() != m.keys():
        raise ValueError('verschiedene Stäbe')
    abweichung = 0.0
    for k in ist:
        for p, q, r in zip(ist[k], m[k], s[k]):
            abweichung = max(abweichung, 1000.0 * math.hypot(p[1] - q[1] + r[1], p[2] - q[2] + r[2]))
    return abweichung


def bau_extremzeile(z, titel):
    """Tabelle eines Elements: größte Abweichung [mm] von uxL in der eingefügten Zeile (x mit drei Nachkommastellen) von der Geraden
    zwischen den Nachbarzeilen (N ist konstant, u also linear)"""
    kopf, rows = tabelle_mit_kopf(z, titel)
    j = next(i for i, k in enumerate(kopf) if k.startswith('uxL'))
    abweichung = None
    for vor, r, nach in zip(rows[:-2], rows[1:-1], rows[2:]):
        if len(r[0].split(',')[-1]) != 3:
            continue
        t = (zahl(r[0]) - zahl(vor[0])) / (zahl(nach[0]) - zahl(vor[0]))
        abweichung = max(abweichung or 0.0, abs(zahl(r[j]) - (1.0 - t) * zahl(vor[j]) - t * zahl(nach[j])))
    if abweichung is None:
        raise ValueError('keine eingefügte Zeile')
    return abweichung


def lagermoment(z, k):
    """Einspannmoment [kNm] am Knoten 1 in der k-ten Tabelle der Lagerreaktionen"""
    stellen = [i for i, r in enumerate(z) if r.startswith('## Lagerreaktionen')]
    return zahl(z[stellen[k - 1] + 2].split('\t')[3])


# Mit Versatz dreht sich die Stabachse beim Einbau mit (20 mm auf 2,45 m), gezeichnet wird mit den Richtungen der Sollgeometrie:
# Unterschiede 2. Ordnung bis etwa 0,3 % der Verschiebung, darum 0,1 mm Toleranz; ohne Versatz (c) exakt
_P76 = (((1, 'S2'), (2, 'S1')), ((3, 'S2'), (4, 'S1')))
for _m, _tol in (('t76a_bau_starr_soll', 0.1), ('t76b_bau_starr_lage', 0.1), ('t76c_bau_starr_ohne_versatz', 1e-4), ('t76d_bau_starr_th2', 0.1)):
    for _art, _nr in (('statisch:1', 2), ('statisch:2', 5), ('statisch:3', 5), ('zuwachs:3', 5)):
        PRUEFUNGEN.append((_m, f'{_art}: Anzahl der starren Enden', float(_nr), 0.0, lambda z, a=_art: float(len(figur_starr(z, a)[0]))))
        PRUEFUNGEN.append((_m, f'{_art}: starre Enden schließen an die Biegelinie an, Sprung [mm]', 0.0, _tol, lambda z, a=_art: 1000.0 * starr_anschluss(z, a)))
        if _nr == 5:
            PRUEFUNGEN.append((_m, f'{_art}: starre Enden treffen sich am Knoten, Abstand [mm]', 0.0, 1e-4, lambda z, a=_art: bau_starr_knoten(z, a, _P76)))
    PRUEFUNGEN.append((_m, 'statisch:2: Stäbe gerade eingebaut, Abweichung quer [mm]', 0.0, _tol, lambda z: bau_starr_gerade(z, 'statisch:2')))
    PRUEFUNGEN.append((_m, 'Zuwachs K3 = K3 - K2, Abweichung [mm]', 0.0, 1e-4, lambda z: bau_starr_zuwachs(z, 'zuwachs:3', 'statisch:3', 'statisch:2')))
PRUEFUNGEN.append(('t76e_bau_starr_einbau_mit_last', 'Zuwachs beim Einbau mit Last wie K3 - K2 von t76a, Abweichung [mm]', 0.0, 1e-4,
                   lambda z: bau_starr_zuwachs(z, 'zuwachs:2', 'statisch:3', 'statisch:2', lies('t76a_bau_starr_soll', ORDNER[0]))))
PRUEFUNGEN.append(('t76e_bau_starr_einbau_mit_last', 'Element 2.1: uxL an der eingefügten Stelle max M, Abweichung [mm]', 0.0, 0.1,
                   lambda z: bau_extremzeile(z, 'Element 2.1')))
PRUEFUNGEN.append(('t76d_bau_starr_th2', 'Th. II. O.: Bauphasen mit neuen Knoten voll aufgebracht', 0.0, 0.0,
                   lambda z: float(sum('nicht voll aufgebracht' in r for r in z))))


# T77: Th. II. O. in Laststufen
def t77_gleichgewicht(z):
    """K1: Einspannmoment und Gleichgewicht am verformten System M = -(Ax·L + V·u) mit L = 4 m, V = 1000 kN, Differenz [kNm]"""
    i = next(i for i, r in enumerate(z) if r.startswith('## Lagerreaktionen'))
    j = next(i for i, r in enumerate(z) if r.startswith('## Knotenverformungen'))
    ax = zahl(z[i + 2].split('\t')[1])
    u = zahl(z[j + 3].split('\t')[1]) / 1000.0
    return lagermoment(z, 1) + ax * 4.0 + 1000.0 * u


PRUEFUNGEN.append(('t77_th2_laststufen', 'K1 in 4 Laststufen voll aufgebracht', 0.0, 0.0, lambda z: float(sum('nicht voll aufgebracht' in r for r in z))))
PRUEFUNGEN.append(('t77_th2_laststufen', 'K1 in 4 Laststufen: Gleichgewicht am verformten System [kNm]', 0.0, 0.03, t77_gleichgewicht))
PRUEFUNGEN.append(('t77_th2_laststufen', 'Einspannmoment in 4 Laststufen wie in einem Schritt [kNm]', 0.0, 0.01, lambda z: lagermoment(z, 1) - lagermoment(z, 2)))


# T78: Abtriebskraft an den starren Enden. Kragstütze mit elastischer Länge l und starrem Ende b am Kopf
def stuetze_knicklast(EI, l, b):
    """kleinste Lösung von k b tan(k l) = 1, P = k² EI"""
    unten, oben = 1e-9, math.pi / 2.0 / l - 1e-12
    for _ in range(200):
        k = (unten + oben) / 2.0
        if k * b * math.tan(k * l) < 1.0:
            unten = k
        else:
            oben = k
    return unten * unten * EI


def stuetze_kopf(EI, l, b, P, H):
    """Kopfverschiebung [m] aus EI y'' = P (u - y) + H (L - x), starres Ende bleibt tangential"""
    k = math.sqrt(P / EI)
    s, c = math.sin(k * l), math.cos(k * l)
    B = H / (P * k)
    A = -B * (s + b * k * c) / (c - b * k * s)
    return -A - H * (l + b) / P


def knotenwerte(z, nr, art='## Knotenverformungen', k=1):
    """drei Werte des Knotens nr in der k-ten Tabelle mit dieser Überschrift"""
    stellen = [i for i, r in enumerate(z) if r.startswith(art)]
    for r in z[stellen[k - 1] + 2:]:
        f = r.split('\t')
        if f[0] == str(nr):
            return [zahl(v) for v in f[1:4]]
    raise ValueError('Knoten fehlt')


def starr_moment(z, komb, element, stelle):
    """Moment an einem starren Ende, stelle 0 bis 3: Knoten, elastischer Anfang, elastisches Ende, Knoten"""
    for r in z:
        f = r.split('\t')
        if f[0] == 'FIGS' and f[1] == f'starr_moment:{komb}' and int(f[2]) == element:
            return float(f[4 + stelle])
    raise ValueError('starr_moment fehlt')


_EI78 = 48000.0
_U78 = stuetze_kopf(_EI78, 3.0, 1.0, 1000.0, 10.0)
_A78 = stuetze_knicklast(_EI78, 3.0, 1.0) / 1000.0
_T78A, _T78B, _T78C, _T78D = 't78a_starr_kragstuetze', 't78b_starr_schiefstellung', 't78c_starr_pendelstab', 't78d_starr_schichtenstab'
_T78E, _T78F, _T78G = 't78e_starr_schicht_nl', 't78f_starr_fussverdrehung', 't78g_starr_dyn_kg'
for _k in (1, 2):
    PRUEFUNGEN.append((_T78A, f'K{_k}: Kopfverschiebung quer [mm]', 1000.0 * _U78, 0.02,
                       lambda z, k=_k: 0.8 * knotenwerte(z, 2, k=k)[0] + 0.6 * knotenwerte(z, 2, k=k)[1]))
    PRUEFUNGEN.append((_T78A, f'K{_k}: Einspannmoment H L + P u [kNm]', -(40.0 + 1000.0 * _U78), 0.02, lambda z, k=_k: knotenwerte(z, 1, '## Lagerreaktionen', k)[2]))
    PRUEFUNGEN.append((_T78A, f'K{_k}: α_cr (k b tan k l = 1)', _A78, 0.02, lambda z, k=_k: alpha_cr_k(z, k)))
    PRUEFUNGEN.append((_T78A, f'K{_k}: Moment am Knoten am Kopf [kNm]', 0.0, 1e-3, lambda z, k=_k: starr_moment(z, k, 8, 3)))
PRUEFUNGEN.append((_T78B, 'Schiefstellung 20 mm: Kopfverschiebung 20/(α - 1) [mm]', 20.0 / (_A78 - 1.0), 0.02, lambda z: knotenwerte(z, 2)[0]))
PRUEFUNGEN.append((_T78B, 'Einspannmoment P (u0 + u) [kNm]', -(20.0 + 20.0 / (_A78 - 1.0)), 0.02, lambda z: knotenwerte(z, 1, '## Lagerreaktionen')[2]))
PRUEFUNGEN.append((_T78C, 'Pendelstab: α_cr (k a tan(k l/2) = 1)', stuetze_knicklast(_EI78, 1.5, 1.0) / 1000.0, 0.02, lambda z: alpha_cr_k(z, 1)))
PRUEFUNGEN.append((_T78C, 'Pendelstab: Moment am Lager unten [kNm]', 0.0, 1e-3, lambda z: starr_moment(z, 1, 1, 0)))
PRUEFUNGEN.append((_T78C, 'Pendelstab: Moment am Lager oben [kNm]', 0.0, 1e-3, lambda z: starr_moment(z, 1, 8, 3)))
PRUEFUNGEN.append((_T78C, 'Pendelstab: Moment am elastischen Anfang V a + P a φ [kNm]', 0.0, 0.02,
                   lambda z: abs(starr_moment(z, 1, 1, 1)) - 15.0 - 1000.0 * abs(knotenwerte(z, 1)[2]) / 1000.0))
PRUEFUNGEN.append((_T78D, 'Schichtenstab: α_cr', stuetze_knicklast(540000.0, 3.0, 1.0) / 10000.0, 0.01, lambda z: alpha_cr_k(z, 1)))
PRUEFUNGEN.append((_T78D, 'Schichtenstab: Kopfverschiebung [mm]', 1000.0 * stuetze_kopf(540000.0, 3.0, 1.0, 10000.0, 100.0), 0.02, lambda z: knotenwerte(z, 2)[0]))
PRUEFUNGEN.append((_T78E, 'Schichtenstab nichtlinear: Einspannmoment - H L - P u [kNm]', 0.0, 0.03,
                   lambda z: abs(knotenwerte(z, 1, '## Lagerreaktionen')[2]) - 40.0 - 0.5 * abs(knotenwerte(z, 2)[1])))
PRUEFUNGEN.append((_T78E, 'Schichtenstab nichtlinear: Moment am Knoten am Kopf [kNm]', 0.0, 1e-3, lambda z: starr_moment(z, 1, 6, 3)))
_K78 = math.sqrt(1000.0 / _EI78)
_U78F = 5.0 * (1.0 + math.tan(_K78 * 3.0) / _K78)
PRUEFUNGEN.append((_T78F, 'Fußverdrehung 5 mrad: Kopfverschiebung φ (a + tan(k l)/k) [mm]', _U78F, 0.02, lambda z: abs(knotenwerte(z, 2)[0])))
PRUEFUNGEN.append((_T78F, 'Fußverdrehung 5 mrad: Einspannmoment P u [kNm]', _U78F, 0.02, lambda z: abs(knotenwerte(z, 1, '## Lagerreaktionen')[2])))
PRUEFUNGEN.append((_T78F, 'Fußverdrehung: gezeichnetes Moment am Fußknoten [kNm]', _U78F, 0.02, lambda z: abs(starr_moment(z, 1, 1, 0))))
PRUEFUNGEN.append((_T78G, 'K - K_G: Eigenfrequenz [Hz]', math.sqrt(10.0 / _U78 / 10.0) / (2.0 * math.pi), 0.006, lambda z: frequenzen(z)[0]))


# T79: Stabvorverformung an den starren Enden (V3.14.8): Pendelstab 1 + 3 + 1 m, Parabel mit Stich f von Knoten zu Knoten
def pendelstab_vorverformt(ei, l, a, p, f):
    """Drehung am Lager [mrad], Moment in Stabmitte und am elastischen Stabende [kNm]; f [m]. ξ ab Stabmitte, b = l/2:
    EI w'' = -P (w + w0), also w + w0 = A cos(k ξ) - 8 f/(k L)²; am starren Ende w(b) + a w'(b) = 0"""
    k, b, laenge = math.sqrt(p / ei), l / 2.0, l + 2.0 * a
    c = -8.0 * f / (k * laenge) ** 2
    w0 = f * (1.0 - 4.0 * b * b / laenge ** 2)
    dw0 = -8.0 * f * b / laenge ** 2
    amp = (w0 - c + a * dw0) / (math.cos(k * b) - a * k * math.sin(k * b))
    drehung = abs(-amp * k * math.sin(k * b) - dw0)
    return 1000.0 * drehung, p * (amp + c), p * (amp * math.cos(k * b) + c)


def figur_quer(z, art, element, ende, stelle, achse):
    """Abstand [mm] eines gezeichneten Punktes des starren Endes von der Stabachse; stelle 0 = Knoten, 1 = elastisches Ende"""
    werte, sf = figur_starr(z, art)
    x, zz = werte[(element, ende)][2 * stelle:2 * stelle + 2]
    (x1, z1), (x2, z2) = achse
    laenge = math.hypot(x2 - x1, z2 - z1)
    return 1000.0 * ((zz - z1) * (x2 - x1) - (x - x1) * (z2 - z1)) / laenge / sf


def starr_gleichgewicht(z, p, enden, achse):
    """größte Abweichung | |M| - P |w + w0| | an Knoten und elastischen Stabenden [kNm], Lage aus der gezeichneten Gesamtverformung"""
    abw = 0.0
    for element, ende in enden:
        for stelle in (0, 1):
            nr = stelle if ende == 1 else 3 - stelle
            m = abs(starr_moment(z, 1, element, nr))
            abw = max(abw, abs(m - p * abs(figur_quer(z, 'gesamt:1', element, ende, stelle, achse)) / 1000.0))
    return abw


def figur_sprung(z, art, enden):
    """größter Abstand [mm] zwischen starrem Ende und Anfang/Ende der gezeichneten Linie des elastischen Teils"""
    werte, sf = figur_starr(z, art)
    punkte = figur_punkte(z, art)
    abw = 0.0
    for element, ende in enden:
        q = punkte[element][0 if ende == 1 else -1]
        w = werte[(element, ende)]
        abw = max(abw, 1000.0 * math.hypot(q[3] - w[2], q[4] - w[3]) / sf)
    return abw


_T79A, _T79B, _T79C, _T79D, _T79E = 't79a_vorverformung_starr', 't79b_vorverformung_starr_strang', 't79c_vorverformung_starr_schicht', 't79d_vorverformung_starr_schicht_nl', 't79e_vorverformung_starr_schicht4_nl'
_ACHSE79 = {_T79A: ((0, 0), (3, -4)), _T79B: ((0, 0), (5, 0)), _T79C: ((0, 0), (0, -5)), _T79D: ((0, 0), (5, 0)), _T79E: ((0, 0), (5, 0))}
_ENDEN79 = {_T79A: ((1, 1), (8, 2)), _T79B: ((1, 1), (4, 2), (5, 1), (10, 2)), _T79C: ((1, 1), (4, 2)), _T79D: ((1, 1), (6, 2)), _T79E: ((1, 1), (2, 2))}
_P79 = {_T79A: 1000.0, _T79B: 1000.0, _T79C: 10000.0, _T79D: 500.0, _T79E: 500.0}
for _m, _ei, _tol in ((_T79A, _EI78, 0.02), (_T79C, 540000.0, 0.1)):
    _soll = pendelstab_vorverformt(_ei, 3.0, 1.0, _P79[_m], 0.02)
    _n = _ENDEN79[_m][1][0]
    PRUEFUNGEN.append((_m, 'Drehung am Lager [mrad]', _soll[0], 0.01, lambda z: abs(knotenwerte(z, 1)[2])))
    PRUEFUNGEN.append((_m, 'Moment am elastischen Anfang P (w + w0) [kNm]', _soll[2], _tol, lambda z: abs(starr_moment(z, 1, 1, 1))))
    PRUEFUNGEN.append((_m, 'Moment am elastischen Ende P (w + w0) [kNm]', _soll[2], _tol, lambda z, n=_n: abs(starr_moment(z, 1, n, 2))))
for _m in (_T79A, _T79B, _T79C, _T79D, _T79E):
    _n = _ENDEN79[_m][-1][0] if _m != _T79B else 5
    _l = 3 if _m != _T79B else 0            # b: der zweite Stab beginnt am rechten Lager
    PRUEFUNGEN.append((_m, 'Moment am Lager links [kNm]', 0.0, 2e-3, lambda z: starr_moment(z, 1, 1, 0)))
    PRUEFUNGEN.append((_m, 'Moment am Lager rechts [kNm]', 0.0, 2e-3, lambda z, n=_n, l=_l: starr_moment(z, 1, n, l)))
    PRUEFUNGEN.append((_m, 'Gleichgewicht M = P (w + w0) an den starren Enden, Abweichung [kNm]', 0.0, 0.02 if _m != _T79C else 0.1,
                       lambda z, m=_m: starr_gleichgewicht(z, _P79[m], _ENDEN79[m], _ACHSE79[m])))
    for _art in ('vorverformung:1', 'gesamt:1'):
        PRUEFUNGEN.append((_m, f'{_art}: starre Enden schließen an die gezeichnete Linie an, Abstand [mm]', 0.0, 1e-2,
                           lambda z, m=_m, a=_art: figur_sprung(z, a, _ENDEN79[m])))
    PRUEFUNGEN.append((_m, 'Vorverformung am linken Lagerknoten [mm]', 0.0, 1e-3, lambda z, m=_m: figur_quer(z, 'vorverformung:1', 1, 1, 0, _ACHSE79[m])))
for _e in (4, 10):
    PRUEFUNGEN.append((_T79B, f'Strang: Vorverformung am Zwischenknoten, Element {_e} [mm]', -19.2, 1e-3, lambda z, e=_e: figur_quer(z, 'vorverformung:1', e, 2, 0, _ACHSE79[_T79B])))


# T80: starre Stabenden in Knickfigur, Schiefstellung und dynamischer Eigenform (V3.14.9), auch t72a und t72b
def starr_gemeinsam(z, art, stellen):
    """Abstand der gezeichneten Knoten zweier starrer Enden am selben Knoten, geteilt durch den Maßstab [m]"""
    enden, sf = figur_starr(z, art)
    p, q = enden[stellen[0]], enden[stellen[1]]
    return math.hypot(p[0] - q[0], p[1] - q[1]) / sf


def starr_animation(z):
    """animierte Eigenform: größter Abstand [Pixel] der starren Enden (Linien mit zwei Punkten, Knoten zuerst) von der nächsten
    Biegelinie, unverformt und verformt, und die Anzahl der starren Enden"""
    linien = figur_punkte(z, 'dyn_animation')
    kurven = [p for p in linien.values() if len(p) > 2]
    starre = [p for p in linien.values() if len(p) == 2]
    abstand = 0.0
    for p in starre:
        abstand = max(abstand, min(max(math.hypot(p[1][1] - q[1], p[1][2] - q[2]), math.hypot(p[1][3] - q[3], p[1][4] - q[4]))
                                   for k in kurven for q in (k[0], k[-1])))
    return abstand, len(starre)


_T80A, _T80B = 't80a_starr_knickfigur', 't80b_starr_dyn_eigenform'
for _m, _art, _zahl in ((_T80A, 'knickfigur', 4), (_T80A, 'schiefstellung', 4), (_T80B, 'dyn_eigenform', 4),
                        ('t72a_figuren_zeitverlauf', 'dyn_eigenform', 3), ('t72b_figuren_th2', 'knickfigur', 2), ('t72b_figuren_th2', 'schiefstellung', 2)):
    PRUEFUNGEN.append((_m, f'{_art}: Anzahl der gezeichneten starren Enden', float(_zahl), 0.0, lambda z, a=_art: float(len(figur_starr(z, a)[0]))))
    PRUEFUNGEN.append((_m, f'{_art}: starre Enden schließen an die Biegelinie an, Sprung [mm]', 0.0, 1e-4, lambda z, a=_art: 1000.0 * starr_anschluss(z, a)))
for _m, _art in ((_T80A, 'knickfigur'), (_T80A, 'schiefstellung'), (_T80B, 'dyn_eigenform')):
    PRUEFUNGEN.append((_m, f'{_art}: starre Enden von Stütze und Riegel treffen sich am Knoten, Abstand [mm]', 0.0, 1e-4,
                       lambda z, a=_art: 1000.0 * starr_gemeinsam(z, a, ((2, 2), (3, 1)))))
    PRUEFUNGEN.append((_m, f'{_art}: Einspannung bleibt stehen, Verschiebung [mm]', 0.0, 1e-4, lambda z, a=_art: math.hypot(*starr_lager(z, a, (1, 1), 0, 0, 0))))
    PRUEFUNGEN.append((_m, f'{_art}: Rollenlager 30° quer zur Rollbahn, Verschiebung / längs', 0.0, 1e-5,
                       lambda z, a=_art: (lambda v: v[1] / v[0])(starr_lager(z, a, (4, 2), 6, -4, 30))))
    PRUEFUNGEN.append((_m, f'{_art}: Fachwerkstab beginnt am Knoten, Abstand [m]', 0.0, 1e-6,
                       lambda z, a=_art: math.hypot(figur_punkte(z, a)[5][0][1] - 4.0, figur_punkte(z, a)[5][0][2])))
PRUEFUNGEN.append((_T80A, 'schiefstellung: vorgegebene Verschiebung am Knoten 2 [mm]', 30.0, 1e-3, lambda z: abs(starr_lager(z, 'schiefstellung', (2, 2), 1, -4, 0)[0])))
PRUEFUNGEN.append((_T80B, 'Animation: Anzahl der starren Enden', 4.0, 0.0, lambda z: float(starr_animation(z)[1])))
PRUEFUNGEN.append((_T80B, 'Animation: starre Enden schließen an die Biegelinie an [Pixel]', 0.0, 1e-4, lambda z: starr_animation(z)[0]))


# T81: System ohne Masse (V3.14.10): Meldung statt willkürlicher Eigenformen
_KEINE_MASSE = 'Das System hat an den freien Knoten keine Masse, deshalb gibt es keine Eigenwerte und Eigenformen.'
_ENDE_OK = 'Berechnung erfolgreich beendet'


def _t81_zeile(anfang):
    return lambda z: float(any(r.startswith(anfang) for r in z))


for _m, _ohne_masse, _erfolg in (('t81a_keine_masse_gsl', 1, 0), ('t81a2_keine_masse_vektoriteration', 1, 0), ('t81a3_keine_masse_arpack', 1, 0),
                                 ('t81b_masse_nur_im_lager', 1, 0), ('t81c_mindestmasse', 0, 1), ('t81d_keine_masse_zeitverlauf', 1, 0),
                                 ('t81e_keine_masse_stoss', 1, 1), ('t81f_keine_masse_erdbeben', 1, 0)):
    PRUEFUNGEN.append((_m, 'Meldung „keine Masse“ im Protokoll', float(_ohne_masse), 0.0, _t81_zeile('Ꚛ ' + _KEINE_MASSE)))
    PRUEFUNGEN.append((_m, 'Meldung „keine Masse“ in den Ergebnissen', float(_ohne_masse), 0.0, _t81_zeile('## ' + _KEINE_MASSE)))
    PRUEFUNGEN.append((_m, 'Tabellen der Eigenformen', 1.0 - _ohne_masse, 0.0, _t81_zeile('## Eigenform 1')))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', float(_erfolg), 0.0, _t81_zeile(_ENDE_OK)))
    PRUEFUNGEN.append((_m, 'Dialog „keine Masse“ am Ende', 1.0 - _erfolg, 0.0, _t81_zeile('##DIALOG ' + _KEINE_MASSE)))
PRUEFUNGEN.append(('t81a_keine_masse_gsl', 'PDF: Meldung', 1.0, 0.0, lambda z: pdf_hat(z, r'^Das System hat an den freien Knoten keine Masse')))
PRUEFUNGEN.append(('t81a_keine_masse_gsl', 'PDF: keine Eigenform', 0.0, 0.0, lambda z: pdf_hat(z, r'^\s*Eigenform 1')))
PRUEFUNGEN.append(('t81d_keine_masse_zeitverlauf', 'Meldung: Zeitverlauf nicht gerechnet', 1.0, 0.0, _t81_zeile('Zeitverlauf: nicht gerechnet, das System hat keine Masse')))
PRUEFUNGEN.append(('t81d_keine_masse_zeitverlauf', 'keine Ergebnisse des Zeitverlaufs', 0.0, 0.0, _t81_zeile('## Zeitverlauf')))
PRUEFUNGEN.append(('t81e_keine_masse_stoss', 'Stoß auf masselosen Träger: max w nach dem Stoßfaktor [mm]', 20.2375, 0.005 * 20.2375, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
PRUEFUNGEN.append(('t81e_keine_masse_stoss', 'kein Hinweis auf T₁/20', 0.0, 0.0, lambda z: float(any('T₁/20' in r for r in z))))
PRUEFUNGEN.append(('t81f_keine_masse_erdbeben', 'Statik trotzdem gerechnet: Lagerkraft [kN]', 10.0, 1e-3, lambda z: abs(knotenwerte(z, 1, '## Lagerreaktionen')[1])))


# T82: mehr Eigenformen verlangt als Freiheitsgrade mit Masse (V3.14.11)
def anzahl_eigenwerte(z):
    _, rows = tabelle_mit_kopf(z, 'Eigenwerte')
    return float(len(rows))


_HINWEIS_ARPACK = 'Hinweis: alle Eigenwerte des Systems verlangt, das kann ARPACK nicht'
_F82 = (math.sqrt(3.0 * _EI78 / 4.0 ** 3 / 10.0) / (2.0 * math.pi), math.sqrt(3.0e7 * 0.12 / 4.0 / 10.0) / (2.0 * math.pi))
_KOPF82 = ('t82a_eigenformen_gsl', 't82a2_eigenformen_vektoriteration', 't82a3_eigenformen_arpack', 't82b_eigenformen_genau', 't82c_eigenformen_erdbeben', 't82d_eigenformen_zeitverlauf')
for _m in _KOPF82:
    _zu_viele = 0.0 if _m.startswith('t82b') else 1.0
    _text82 = 'Hinweis: 5 Eigenwerte verlangt, das System hat aber nur 2 Freiheitsgrade mit Masse. Gerechnet und ausgegeben: 2.'
    PRUEFUNGEN.append((_m, 'Hinweis im Protokoll', _zu_viele, 0.0, lambda z, t=_text82: _t81_zeile(t)(z)))
    PRUEFUNGEN.append((_m, 'Hinweis unter den Eigenwerten', _zu_viele, 0.0, lambda z, t=_text82: _t81_zeile('## ' + t)(z)))
    PRUEFUNGEN.append((_m, 'Anzahl der Eigenwerte', 2.0, 0.0, anzahl_eigenwerte))
    PRUEFUNGEN.append((_m, 'Anzahl der Tabellen der Eigenformen', 2.0, 0.0, lambda z: float(sum(r.startswith('## Eigenform ') for r in z))))
    PRUEFUNGEN.append((_m, 'keine Werte NaN', 0.0, 0.0, lambda z: float(any('NaN' in r for r in z))))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
    for _nr in (1, 2):
        PRUEFUNGEN.append((_m, f'Frequenz {_nr} [Hz]', _F82[_nr - 1], 0.006, lambda z, nr=_nr: frequenzen(z)[nr - 1]))
PRUEFUNGEN.append(('t82a_eigenformen_gsl', 'PDF: Hinweis', 1.0, 0.0, lambda z: pdf_hat(z, r'^Hinweis: 5 Eigenwerte verlangt, das System hat aber nur 2 Freiheitsgrade')))
PRUEFUNGEN.append(('t82a_eigenformen_gsl', 'PDF: Eigenform 2, aber keine 3', 1.0, 0.0, lambda z: pdf_hat(z, r'^Eigenform 2') - pdf_hat(z, r'^Eigenform 3')))
PRUEFUNGEN.append(('t82d_eigenformen_zeitverlauf', 'Sprunglast: max w = 2 P L³/(3 EI) [mm]', 2000.0 * 10.0 * 4.0 ** 3 / (3.0 * _EI78), 0.001, lambda z: zv_text(z, r'max w Knoten 2 = ([-0-9.,]+) mm')))
for _m, _n, _hinweis, _arpack in (('t82e_eigenformen_gelenk', 12, 1.0, 0.0), ('t82e2_eigenformen_arpack_alle', 12, 0.0, 1.0), ('t82e3_eigenformen_arpack_elf', 11, 0.0, 0.0)):
    PRUEFUNGEN.append((_m, 'Hinweis: 50 verlangt, 12 möglich', _hinweis, 0.0, _t81_zeile('Hinweis: 50 Eigenwerte verlangt, das System hat aber nur 12 Freiheitsgrade mit Masse')))
    PRUEFUNGEN.append((_m, 'Hinweis: GSL statt ARPACK', _arpack, 0.0, _t81_zeile(_HINWEIS_ARPACK)))
    PRUEFUNGEN.append((_m, 'Anzahl der Eigenwerte', float(_n), 0.0, anzahl_eigenwerte))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
    PRUEFUNGEN.append((_m, 'Frequenz 11 [Hz]', 902.85, 0.02, lambda z: frequenzen(z)[10]))
PRUEFUNGEN.append(('t82a3_eigenformen_arpack', 'Hinweis: GSL statt ARPACK', 1.0, 0.0, _t81_zeile(_HINWEIS_ARPACK)))


# T83: Animation des Stoßkörpers und Achsen der Zeitverlaufsdiagramme
def stoss_bild(z):
    """Zeilen STB: t -> (Maßstab, x, z des Berührpunkts, x, z des Knotens), Lage wie gezeichnet in m"""
    erg = {}
    for r in z:
        f = r.split('\t')
        if f[0] == 'STB':
            erg[round(float(f[1]), 6)] = tuple(float(v) for v in f[2:])
    return erg


def extrem_verschiebung(z, knoten, groesse):
    """größter und kleinster Wert [m] aus der Tabelle der Extremwerte der Knotenverschiebungen"""
    beginn = next(i for i, r in enumerate(z) if r.startswith('## Extremwerte der Knotenverschiebungen'))
    for r in z[beginn:]:
        f = r.split('\t')
        if f[0] == str(knoten) and len(f) > 2 and f[1].startswith(groesse + ' '):
            return zahl(f[2]) / 1000.0, zahl(f[4]) / 1000.0
    raise ValueError('Extremwerte fehlen')


def achsen(z, unten):
    """Zeile ACHSEN zur Auswahl unten: Liste der Pfeilrichtungen und y der Marke je Zeitpunkt (SVG, nach unten größer)"""
    for r in z:
        f = r.split('\t')
        if f[0] == 'ACHSEN' and f[1] == unten:
            return f[2].split(','), [float(v) for v in f[3:]]
    raise ValueError('Zeile fehlt: ACHSEN ' + unten)


_M83 = 't83a_stoss_animation_kugel'
PRUEFUNGEN.append((_M83, 'Maßstab = 0,3 · 10 m / 0,5 m', 6.0, 1.0e-6, lambda z: stoss_bild(z)[0.0][0]))
for _t in (0.0, 0.1, 0.2, 0.3):         # freier Fall aus 0,5 m, Träger noch in Ruhe
    PRUEFUNGEN.append((_M83, f'gezeichnete Höhe der Kugel, t = {_t} s [m]', 6.0 * (-0.5 + 9.81 * _t ** 2 / 2.0), 1.0e-4, lambda z, t=_t: stoss_bild(z)[t][2]))
# zwischen den Stößen: die gezeichnete Kugel beschleunigt gleichmäßig mit 6 g, die Trägerschwingung überträgt sich nicht
for _t in (0.5, 0.6):
    PRUEFUNGEN.append((_M83, f'gezeichnete Beschleunigung im Flug um t = {_t} s / 6 [m/s²]', 9.81, 0.01,
                       lambda z, t=_t: (stoss_bild(z)[round(t - 0.1, 6)][2] - 2.0 * stoss_bild(z)[t][2] + stoss_bild(z)[round(t + 0.1, 6)][2]) / 0.01 / 6.0))
PRUEFUNGEN.append((_M83, 'gezeichnete Durchbiegung Knoten 2, t = 0,36 s / 6 [mm]', 9.606, 0.001, lambda z: stoss_bild(z)[0.36][4] / 6.0 * 1000.0))
for _unten, _pfeile in (('u', 'rechts,oben,rechts,unten'), ('Kw', 'rechts,oben,rechts,unten'), ('Kv', 'rechts,oben,rechts,oben'), ('Vz', 'rechts,oben,rechts,oben'),
                        ('KF', 'rechts,oben'), ('KH', 'rechts,oben')):
    PRUEFUNGEN.append((_M83, f'Achspfeile {_unten}: {_pfeile}', 1.0, 0.0, lambda z, u=_unten, p=_pfeile: float(achsen(z, u)[0] == p.split(','))))
PRUEFUNGEN.append((_M83, 'max w steht unter min w', 1.0, 0.0, lambda z: float(achsen(z, 'u')[1][0] > achsen(z, 'u')[1][1] + 50.0)))
# Pkw: fliegt nach dem Stoß frei weg, Maßstab bleibt 0,1 · 4 m / größte Verschiebung
_M83B = 't83b_stoss_animation_pkw'
PRUEFUNGEN.append((_M83B, 'Maßstab · größte Verschiebung [m]', 0.4, 1.0e-3, lambda z: stoss_bild(z)[0.0][0] * max(abs(float(v)) for v in extrem_verschiebung(z, 2, 'w'))))
PRUEFUNGEN.append((_M83B, 'u waagerecht: Pfeil nach oben', 1.0, 0.0, lambda z: float(achsen(z, 'u')[0] == ['rechts', 'oben', 'rechts', 'oben'])))
PRUEFUNGEN.append(('t83c_achsen_ohne_stoss', 'w: Pfeil nach unten, Boden nach oben', 1.0, 0.0, lambda z: float(achsen(z, 'u')[0] == ['rechts', 'oben', 'rechts', 'unten'])))
PRUEFUNGEN.append(('t83c_achsen_ohne_stoss', 'Lagerkraft: Pfeil nach oben', 1.0, 0.0, lambda z: float(achsen(z, 'Vz')[0] == ['rechts', 'oben', 'rechts', 'oben'])))

# T84: Überschrift der Zeitverlaufseingabe im PDF je Berechnungsart (V3.14.13)
_MODAL84 = r'^Zeitverlauf \(linear, modale Superposition\)$'
_DIREKT84 = r'^Zeitverlauf \(Zeitintegration am vollen System\)$'
for _m, _direkt in (('t28a_zv_sprung', 0.0), ('t66a_zi_newmark_ausschwingen', 1.0), ('t67a_zi_fliessgelenk', 1.0),
                    ('t69a_zd_ausschwingen', 1.0), ('t83a_stoss_animation_kugel', 1.0)):
    PRUEFUNGEN.append((_m, 'PDF: Überschrift Zeitintegration', _direkt, 0.0, lambda z: pdf_hat(z, _DIREKT84)))
    PRUEFUNGEN.append((_m, 'PDF: Überschrift modale Superposition', 1.0 - _direkt, 0.0, lambda z: pdf_hat(z, _MODAL84)))


# T85: Sturm-Kontrolle der Eigenwerte von ARPACK und der Vektoriteration; je Modell Hinweis (Anzahl der Zeilen) und Werte wie der Zwilling mit GSL bzw. von Hand
def _hinweise85(z):
    return float(sum('(Sturm-Kontrolle); gerechnet mit dem Löser GSL' in r for r in z))


def _alle_alpha(z):
    return [zahl(v) for v in re.findall(r'\]\s*=\s*([-\d.,]+)', next(r for r in z if 'αcr[Eigenwert 1]' in r))]


# Kragarm L = 4 m, Einzelmassen in den Knoten bzw. verteilte Masse nach Euler: f = 1,8751²/(2π)·√(EI/μ)/L², μ = 0,12·25/9,81 t/m
for _kurz, _name, _anzahl in (('t85a', 'sturm_drei_kragarme', 3), ('t85a2', 'sturm_vier_kragarme', 8), ('t85b', 'sturm_punktmassen', 10)):
    for _loeser in ('arpack', 'vektor', 'gsl'):
        _m = f'{_kurz}_{_name}_{_loeser}'
        if _loeser != 'arpack' or _kurz == 't85a2':
            _hinweis = 0.0
        else:
            _hinweis = 1.0
        if _kurz != 't85a2' or _loeser == 'vektor':            # bei a2 trifft ARPACK je nach Startvektor
            PRUEFUNGEN.append((_m, 'Hinweis Sturm-Kontrolle', _hinweis, 0.0, _hinweise85))
        PRUEFUNGEN.append((_m, 'Anzahl der Eigenwerte', float(_anzahl), 0.0, lambda z: float(len(frequenzen(z)))))
        PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
    for _loeser in ('arpack', 'vektor'):
        PRUEFUNGEN.append((f'{_kurz}_{_name}_{_loeser}', 'größter Unterschied der Frequenzen zu GSL [Hz]', 0.0, 0.011,
                           lambda z, g=f'{_kurz}_{_name}_gsl': max(abs(a - b) for a, b in zip(frequenzen(z), frequenzen(lies(g, ORDNER[0]))))))
_F85 = 1.87510 ** 2 / (2.0 * math.pi) * math.sqrt(48000.0 / (0.4 * 0.3 * 25.0 / 9.81)) / 4.0 ** 2
for _i in range(3):
    PRUEFUNGEN.append(('t85a_sturm_drei_kragarme_arpack', f'Frequenz {_i + 1} nach Euler [Hz]', _F85, 0.01 * _F85, lambda z, i=_i: frequenzen(z)[i]))
_A85 = math.pi ** 2 * 48000.0 / (4.0 * 4.0 ** 2) / 100.0          # Kragstütze, 100 kN
for _name, _anzahl, _hinweis in (('t85c_sturm_knicken', 3, 0), ('t85d_sturm_rahmen', 2, 0), ('t85f_sturm_drei_stuetzen', 3, 1), ('t85g_sturm_zwei_elemente', 3, 1)):
    PRUEFUNGEN.append((_name + '_gsl', 'Hinweis Sturm-Kontrolle', 0.0, 0.0, _hinweise85))
    PRUEFUNGEN.append((_name + '_arpack', 'Hinweis Sturm-Kontrolle', float(_hinweis), 0.0, lambda z: min(1.0, _hinweise85(z))))
    PRUEFUNGEN.append((_name + '_vektor', 'Hinweis Sturm-Kontrolle', 0.0, 0.0, _hinweise85))
    for _loeser in ('_arpack', '_vektor'):
        PRUEFUNGEN.append((_name + _loeser, 'Anzahl der Knickeigenwerte', float(_anzahl), 0.0, lambda z: float(len(_alle_alpha(z)))))
        PRUEFUNGEN.append((_name + _loeser, 'größter Unterschied der α_cr zu GSL', 0.0, 0.011,
                           lambda z, g=_name + '_gsl': max(abs(a - b) for a, b in zip(_alle_alpha(z), _alle_alpha(lies(g, ORDNER[0]))))))
        PRUEFUNGEN.append((_name + _loeser, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
for _i in range(3):
    PRUEFUNGEN.append(('t85f_sturm_drei_stuetzen_arpack', f'α_cr {_i + 1} = π² EI/(4 L² P)', _A85, 0.02, lambda z, i=_i: _alle_alpha(z)[i]))
PRUEFUNGEN.append(('t85c_sturm_knicken_arpack', 'α_cr 1 = π² EI/(4 L² P), Zugstütze ohne Einfluss', _A85, 0.02, lambda z: _alle_alpha(z)[0]))
for _loeser in ('arpack', 'vektor', 'gsl'):
    PRUEFUNGEN.append((f't85e_sturm_nur_zug_{_loeser}', 'nur Zug: α_cr = ∞', 1.0, 0.0, lambda z: float(any('αcr[Eigenwert 1]' in r and '∞' in r for r in z))))
    PRUEFUNGEN.append((f't85e_sturm_nur_zug_{_loeser}', 'Hinweis Sturm-Kontrolle', 0.0, 0.0, _hinweise85))
# h: eng benachbarte Eigenwerte, i: abgebrochene Vektoriteration (2 Iterationen), beide Male rechnet GSL
for _m, _n in (('t85h_sturm_fast_gleich_vektor', 1.0), ('t85h_sturm_fast_gleich_gsl', 0.0), ('t85i_sturm_zwei_iterationen', 1.0),
               ('t85i2_sturm_knicken_zwei_iterationen', 1.0)):
    PRUEFUNGEN.append((_m, 'Hinweis Sturm-Kontrolle', _n, 0.0, lambda z: min(1.0, _hinweise85(z))))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
for _loeser in ('arpack', 'vektor'):
    PRUEFUNGEN.append((f't85h_sturm_fast_gleich_{_loeser}', 'größter Unterschied der Frequenzen zu GSL [Hz]', 0.0, 0.001,
                       lambda z: max(abs(a - b) for a, b in zip(frequenzen(z), frequenzen(lies('t85h_sturm_fast_gleich_gsl', ORDNER[0]))))))
for _i, _soll in enumerate((_F85, _F85, 87.69, 87.69)):
    PRUEFUNGEN.append(('t85i_sturm_zwei_iterationen', f'Frequenz {_i + 1} [Hz]', _soll, 0.01 * _soll, lambda z, i=_i: frequenzen(z)[i]))
for _i in range(2):
    PRUEFUNGEN.append(('t85i2_sturm_knicken_zwei_iterationen', f'α_cr {_i + 1} = π² EI/(4 L² P)', _A85, 0.02, lambda z, i=_i: _alle_alpha(z)[i]))


# T86: Aufwärmen der Eigenwertlöser; Federkette mit 30 gleichen Massen: ω = 2·sin(k·π/62)
def _aufwaermen86(z, loeser):
    return [float(v) for v in next(r for r in z if r.startswith(f'##AUFWAERMEN {loeser} ')).split()[2:]]


for _loeser in ('c_arpack_iteration', 'gsl_eigenwert', 'c_simvektoriteration'):
    PRUEFUNGEN.append(('t86_aufwaermen', f'{_loeser}: Läufe', 60.0, 0.0, lambda z, l=_loeser: _aufwaermen86(z, l)[0]))
    PRUEFUNGEN.append(('t86_aufwaermen', f'{_loeser}: größter Fehler der 5 Eigenwerte', 0.0, 1.0e-6,
                       lambda z, l=_loeser: max(abs(w - 2.0 * math.sin((k + 1) * math.pi / 62.0)) for k, w in enumerate(_aufwaermen86(z, l)[1:6]))))
PRUEFUNGEN.append(('t86_aufwaermen', 'Frequenz 1 nach Euler [Hz]', _F85, 0.01 * _F85, lambda z: frequenzen(z)[0]))
PRUEFUNGEN.append(('t86_aufwaermen', 'Hinweis Sturm-Kontrolle', 0.0, 0.0, _hinweise85))
PRUEFUNGEN.append(('t86_aufwaermen', 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))


# Rechenzeit des Eigenwertlösers im Protokoll (V3.14.17): Zeilen je Löser; greift die Sturm-Kontrolle, folgt eine zweite Zeile für GSL
def _zeilen_zeit86(z, loeser):
    return float(sum(re.match(rf'\s*Rechenzeit des Eigenwertlösers \({loeser}\): [\d.,]+ msec', r) is not None for r in z))


for _m, _arpack, _vektor, _gsl in (('t86_aufwaermen', 1, 0, 0), ('t85a_sturm_drei_kragarme_arpack', 1, 0, 1), ('t85a_sturm_drei_kragarme_gsl', 0, 0, 1),
                                   ('t85a_sturm_drei_kragarme_vektor', 0, 1, 0), ('t85i_sturm_zwei_iterationen', 0, 1, 1),
                                   ('t85c_sturm_knicken_arpack', 1, 0, 0), ('t85c_sturm_knicken_gsl', 0, 0, 1), ('t85i2_sturm_knicken_zwei_iterationen', 0, 1, 1)):
    for _loeser, _n in (('ARPACK', _arpack), ('simultane Vektoriteration', _vektor), ('GSL', _gsl)):
        PRUEFUNGEN.append((_m, f'Zeile mit der Rechenzeit ({_loeser})', float(_n), 0.0, lambda z, l=_loeser: min(1.0, _zeilen_zeit86(z, l))))


# T87: Starrkörperbewegungen kinematischer Systeme (V3.14.18)
def _staebe87(z, figur=None):
    liste = []
    for r in z:
        t = r.split('\t')
        if t[0] == 'KIN' and (figur is None or int(t[1]) == figur):
            liste.append((t[2], [float(v) for v in t[3:11]]))
    return liste


def _dehnung87(z):
    # größte Längenänderung eines Stabes in Stabrichtung, muss bei einer Starrkörperbewegung null sein
    groesste = 0.0
    for _, (x1, z1, x2, z2, dx1, dz1, dx2, dz2) in _staebe87(z):
        laenge = math.hypot(x2 - x1, z2 - z1)
        groesste = max(groesste, abs((dx2 - dx1) * (x2 - x1) + (dz2 - dz1) * (z2 - z1)) / laenge)
    return groesste


def _groesste87(z, figur):
    return max(max(math.hypot(*w[4:6]), math.hypot(*w[6:8])) for _, w in _staebe87(z, figur))


def _weg87(x, y, k):
    # Verschiebung u (k = 0) bzw. w (k = 1) des Stabendes im Punkt x, y (Figur 1), Betrag
    def wert(z):
        for _, w in _staebe87(z, 1):
            for e in (0, 2):
                if abs(w[e] - x) < 1e-6 and abs(w[e + 1] - y) < 1e-6:
                    return abs(w[4 + e + k])
        return math.nan
    return wert


def _knoten87(nr, k):
    # u, w, φ des Knotens nr aus dem Protokoll (Figur 1)
    return lambda z: abs(zahl(re.findall(r'= ([-\d.,]+)', next(r for r in z if re.match(rf'\s+Knoten {nr}: u = ', r)))[k].rstrip(',')))


def _kin87(text):
    return lambda z: float(any(r.startswith('##KIN') and text in r for r in z))


for _m, _n in (('t87a_kinematik_rahmen', 1), ('t87a2_kinematik_th2', 1), ('t87a3_kinematik_dynamik', 1), ('t87a4_kinematik_starre_enden', 1),
               ('t87b_kinematik_fachwerk', 1), ('t87c_kinematik_rolle', 2), ('t87c2_kinematik_drehfest', 2), ('t87d_kinematik_drehknoten', 1),
               ('t87e_kinematik_lager_gedreht', 1), ('t87f_kinematik_querkraftgelenk', 1), ('t87f2_kinematik_normalkraftgelenk', 1),
               ('t87i_kinematik_ohne_h', 1)):
    PRUEFUNGEN.append((_m, f'{_n}-fach verschieblich', 1.0, 0.0, _kin87(f'kinematisch: {_n}-fach verschieblich')))
    PRUEFUNGEN.append((_m, 'Animation läuft und lässt sich anhalten', 1.0, 0.0, _kin87('läuft: true, angehalten: true')))
    PRUEFUNGEN.append((_m, 'größte Dehnung eines Stabes', 0.0, 1e-7, _dehnung87))
    PRUEFUNGEN.append((_m, 'nicht als erfolgreich gemeldet', 0.0, 0.0, _t81_zeile(_ENDE_OK)))
    if _m != 't87d_kinematik_drehknoten':
        for _i in range(1, _n + 1):
            PRUEFUNGEN.append((_m, f'Figur {_i}: größte Verschiebung', 1.0, 1e-7, lambda z, i=_i: _groesste87(z, i)))
for _m in ('t87a_kinematik_rahmen', 't87a2_kinematik_th2', 't87a3_kinematik_dynamik', 't87i_kinematik_ohne_h'):
    PRUEFUNGEN.append((_m, 'Riegel links |u|', 1.0, 1e-7, _weg87(0, -4, 0)))
    PRUEFUNGEN.append((_m, 'Riegel rechts |u|', 1.0, 1e-7, _weg87(6, -4, 0)))
    PRUEFUNGEN.append((_m, 'Stiel |φ| = 1/4', 0.25, 1e-4, _knoten87(1, 2)))
_u87 = 1.0 / math.hypot(1.0, 0.5 / 4.0)                    # starre Enden: Gelenk 0,5 m neben dem Knoten hat auch w = 0,5 φ
PRUEFUNGEN.append(('t87a4_kinematik_starre_enden', 'Riegel |u| am Gelenk', _u87, 1e-7, _weg87(0.5, -4, 0)))
PRUEFUNGEN.append(('t87a4_kinematik_starre_enden', 'Riegel |w| am Gelenk', _u87 / 8.0, 1e-7, _weg87(0.5, -4, 1)))
PRUEFUNGEN.append(('t87b_kinematik_fachwerk', 'Obergurt |u|', 1.0, 1e-7, _weg87(3, -3, 0)))
PRUEFUNGEN.append(('t87b_kinematik_fachwerk', 'Untergurt |u|', 0.0, 1e-7, _weg87(3, 0, 0)))
PRUEFUNGEN.append(('t87d_kinematik_drehknoten', 'Knoten 2 dreht sich frei', 1.0, 0.0, _kin87('Drehknoten: 2 ')))
PRUEFUNGEN.append(('t87e_kinematik_lager_gedreht', 'rechtes Ende |w|', 1.0, 1e-7, _weg87(4, 0, 1)))
PRUEFUNGEN.append(('t87e_kinematik_lager_gedreht', 'Mitte |w|', 0.5, 1e-7, _weg87(2, 0, 1)))
PRUEFUNGEN.append(('t87f_kinematik_querkraftgelenk', 'am Gelenk |w|', 1.0, 1e-7, _weg87(0, 0, 1)))
PRUEFUNGEN.append(('t87f2_kinematik_normalkraftgelenk', 'am Gelenk |u|', 1.0, 1e-7, _weg87(0, 0, 0)))
for _m in ('t87g_schraeger_kragarm', 't87h_zweigelenkrahmen'):
    PRUEFUNGEN.append((_m, 'nicht kinematisch, kein Dialog', 0.0, 0.0, lambda z: float(any(r.startswith('##KIN') for r in z))))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))


# T88: Stabendgrößen im Zeitverlauf mit den Trägheitskräften der Stabmasse (V3.15.0)
def _zeiten88(z):
    """je Zeitpunkt (apptest.zv_zeiten) die Zeilen der Stabendgrößen und Lagerkräfte"""
    erg = []
    for r in z:
        f = r.split('\t')
        if r.startswith('##ZV t = '):
            erg.append(([], []))
        elif f[0] == 'ZVS':
            erg[-1][0].append([float(x) for x in f[2:]])
        elif f[0] == 'ZVL':
            erg[-1][1].append([float(x) for x in f[2:]])
    if not erg:
        raise ValueError('keine Zeitpunkte')
    return erg


def _gelenk88(paare):
    """größtes Moment an den gelenkigen Stabenden (Element, Spalte)"""
    return lambda z: max(abs(stab[e][c]) for stab, _ in _zeiten88(z) for e, c in paare)


def _sprung88(knoten, P=0.0):
    """größter Sprung von N, V, M zwischen den Elementen e und e + 1; P = Knotenlast im mittleren Knoten"""
    def f(z):
        groesst = 0.0
        for stab, _ in _zeiten88(z):
            for e in knoten:
                for c in range(3):
                    d = stab[e][c + 3] - stab[e + 1][c]
                    if c == 1 and e == len(stab) // 2 - 1:
                        d -= P
                    groesst = max(groesst, abs(d))
        return groesst
    return f


def _lager88(z):
    """größter Unterschied zwischen Lagerkraft und Querkraft an den Trägerenden"""
    groesst = 0.0
    for stab, lager in _zeiten88(z):
        gelagert = [l for l in lager if l[1] != 0.0]
        groesst = max(groesst, abs(gelagert[0][1] - stab[0][1]), abs(gelagert[-1][1] + stab[-1][4]))
    return groesst


for _m, _ne, _P in (('t88a_kugel_traeger', 2, 0.0), ('t88a4_kugel_traeger_geteilt', 8, 0.0), ('t88b_kugel_schichtenstab', 2, 0.0),
                    ('t88b4_kugel_schichtenstab_geteilt', 8, 0.0), ('t88c_kugel_zentrale_differenzen', 8, 0.0),
                    ('t88d_modal_sprunglast', 6, 10.0), ('t88e_modal_boden', 6, 0.0), ('t88f_zi_boden', 6, 0.0), ('t88h_modal_ausschwingen', 2, 0.0)):
    PRUEFUNGEN.append((_m, 'Moment an den gelenkigen Lagern [kNm]', 0.0, 1e-4, _gelenk88([(0, 2), (_ne - 1, 5)])))
    PRUEFUNGEN.append((_m, 'Sprung von N, V, M zwischen den Elementen', 0.0, 1e-4, _sprung88(range(_ne - 1), _P)))
    PRUEFUNGEN.append((_m, 'Lagerkraft = Querkraft am Trägerende [kN]', 0.0, 1e-4, _lager88))
PRUEFUNGEN.append(('t88g_modal_rahmen', 'Moment am Gelenk des Riegels und am Fuß rechts [kNm]', 0.0, 1e-4, _gelenk88([(4, 2), (8, 2)])))
PRUEFUNGEN.append(('t88g_modal_rahmen', 'Sprung von N, V, M zwischen den Elementen', 0.0, 1e-4, _sprung88((0, 1, 2, 4, 5, 6, 8, 9, 10))))


def _huelle88(x):
    return lambda z: zahl(next(r for r in tabelle_mit_kopf(z, 'Hüllkurve M')[1] if r[0] == '1' and r[1] == x)[2])


# Sinusform mit w = 10 mm in Feldmitte: M(x) = EI (π/L)² w sin(πx/L); je Feldhälfte nur ein Element, 1 % Abweichung
for _x in (1.0, 2.5, 4.0, 5.0):
    _soll = 48000.0 * (math.pi / 10.0) ** 2 * 0.010 * math.sin(math.pi * _x / 10.0)
    PRUEFUNGEN.append(('t88h_modal_ausschwingen', f'max M bei x = {_x} m [kNm]', _soll, 0.01 * _soll, _huelle88(f'{_x:.2f}'.replace('.', ','))))


# T89: multimodales Antwortspektrumverfahren mit den Trägheitskräften der Stabmasse (V3.15.0)
def _stab89(z):
    return [[float(x) for x in r.split('\t')[2:]] for r in z if r.startswith('MMS\t')]


def _gelenk89(paare):
    """größtes Moment an den gelenkigen bzw. freien Stabenden (Element, Spalte)"""
    return lambda z: max(abs(_stab89(z)[e][c]) for e, c in paare)


def _sprung89(knoten):
    """größter Sprung von N, V, M zwischen den Elementen e und e + 1"""
    return lambda z: max(abs(_stab89(z)[e][c + 3] - _stab89(z)[e + 1][c]) for e in knoten for c in range(3))


def _fussschub89(tag, spalte):
    """Verhältnis des Fußschubs zur CQC-Überlagerung von M*_j S_d(T_j) mit ξ = 5 % (EN 1998-1, 4.3.3.3)"""
    def f(z):
        formen = [[float(x) for x in r.split('\t')[2:]] for r in z if r.startswith(tag + '\t')]
        summe = 0.0
        for T_i, Sd_i, _, M_i, _ in formen:
            for T_j, Sd_j, _, M_j, _ in formen:
                r = T_i / T_j
                rho = 8.0 * 0.05 ** 2 * (1.0 + r) * r ** 1.5 / ((1.0 - r * r) ** 2 + 4.0 * 0.05 ** 2 * r * (1.0 + r) ** 2)
                summe += rho * M_i * Sd_i * M_j * Sd_j
        return mm(z, 'MMV', None, spalte) / math.sqrt(summe)
    return f


for _m, _gel, _spr, _z in (('t89a_mm_kragstuetze', [(0, 5)], [], False), ('t89a4_mm_kragstuetze_geteilt', [(3, 5)], range(3), False),
                           ('t89b_mm_zweigelenkrahmen', [(0, 2), (4, 2)], (0, 2, 4), False), ('t89c_mm_ein_element_vertikal', [(0, 2), (0, 5)], [], True),
                           ('t89d_mm_rahmen_starre_enden', [(4, 2), (8, 2)], (0, 1, 2, 4, 5, 6, 8, 9, 10), False),
                           ('t89e_mm_schichtenstab', [(0, 2), (3, 5)], range(3), True)):
    PRUEFUNGEN.append((_m, 'Moment an Gelenken und freien Enden [kNm]', 0.0, 1e-6, _gelenk89(_gel)))
    if len(_spr) > 0:
        PRUEFUNGEN.append((_m, 'Sprung von N, V, M zwischen den Elementen', 0.0, 1e-6, _sprung89(_spr)))
    PRUEFUNGEN.append((_m, 'Fußschub / CQC von M*·S_d', 1.0, 1e-6, _fussschub89('MMF', 0)))
    if _z:
        PRUEFUNGEN.append((_m, 'vertikal: ΣA_z / CQC von M*·S_vd', 1.0, 1e-6, _fussschub89('MMZF', 1)))
for _m in ('t55a_erdbeben_bauablauf_umhuellende', 't55b_erdbeben_bau_verband_ausgebaut', 't55c_erdbeben_bau_lager_entfernt', 't55d_erdbeben_bau_lager_gesetzt',
           't89a_mm_kragstuetze', 't89a4_mm_kragstuetze_geteilt', 't89b_mm_zweigelenkrahmen', 't89c_mm_ein_element_vertikal',
           't89d_mm_rahmen_starre_enden', 't89e_mm_schichtenstab'):
    PRUEFUNGEN.append((_m, 'kein NaN in den Ergebnissen', 0.0, 0.0, lambda z: float(any('NaN' in r for r in z))))
# c von Hand: ein Element, w = φ x (1 - x/L), ω² = 120 EI/(μ L⁴), M* = 5 μL/6 = 2,5 t, S_vd = 0,75 m/s²; V = M* S_vd/2, M_Mitte = 5 p L²/48 mit p = 3 V/L
_T89 = 2.0 * math.pi / math.sqrt(120.0 * 48000.0 / (0.3 * 10.0 ** 4))
PRUEFUNGEN.append(('t89c_mm_ein_element_vertikal', 'T_1 = 2π/√(120 EI/(μ L⁴)) [s]', _T89, 1e-6, lambda z: mm(z, 'MMZF', '1', 0)))
PRUEFUNGEN.append(('t89c_mm_ein_element_vertikal', 'V am Lager [kN]', 0.9375, 1e-6, lambda z: _stab89(z)[0][1]))
PRUEFUNGEN.append(('t89c_mm_ein_element_vertikal', 'M in Feldmitte [kNm]', 2.9296875, 1e-6,
                   lambda z: float(next(r for r in z if r.startswith('MMHE\t1\t5.0000')).split('\t')[5])))
# a4 gegen das Fußmoment mit 8 Elementen
PRUEFUNGEN.append(('t89a4_mm_kragstuetze_geteilt', 'M am Fuß, 8 Elemente liefern 7,246 [kNm]', 7.246, 0.002, lambda z: _stab89(z)[0][2]))


# T90: Hinweis bei unsinnig großen Verschiebungen, z. B. fast kinematisch (V3.15.6), Grenze: 1/10 der Systemgröße
_GROSS90 = 'Ꚛ Sehr große Verschiebungen'


def _weg90(z):
    # Verschiebung in m aus dem Protokoll
    r = next(r for r in z if r.startswith(_GROSS90))
    return zahl(re.search(r'um ([-\d.,]+) m', r).group(1))


for _m, _hinweis in (('t90a_fast_kinematisch', 1), ('t90a2_fast_kinematisch_kombination', 1),
                     ('t90b_nicht_fast_kinematisch', 0), ('t90c_kragarm_ueber_grenze', 1), ('t90c2_kragarm_unter_grenze', 0),
                     ('t90c3_kragarm_th2', 1)):
    PRUEFUNGEN.append((_m, 'Hinweis im Protokoll', float(_hinweis), 0.0, _t81_zeile(_GROSS90)))
    PRUEFUNGEN.append((_m, 'Hinweis als Dialog', float(_hinweis), 0.0, _t81_zeile('##DIALOG Sehr große Verschiebungen')))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
    PRUEFUNGEN.append((_m, 'kein Dialog „kinematisch“', 0.0, 0.0, _t81_zeile('##KIN')))
PRUEFUNGEN.append(('t90a2_fast_kinematisch_kombination', 'Kombination 2 genannt', 1.0, 0.0,
                   lambda z: float(any(r.startswith(_GROSS90) and '(Kombination 2)' in r for r in z))))
PRUEFUNGEN.append(('t90a2_fast_kinematisch_kombination', 'gleicher Weg wie t90a', 0.0, 0.011,
                   lambda z: _weg90(z) - _weg90(lies('t90a_fast_kinematisch', ORDNER[0]))))
PRUEFUNGEN.append(('t90c_kragarm_ueber_grenze', 'Verschiebung [m]', 0.41, 0.001, _weg90))
PRUEFUNGEN.append(('t90c3_kragarm_th2', 'Verschiebung [m]', 0.41, 0.001, _weg90))

# T70: Zeitintegration Stufe 5 (V3.16.0): P-Δ mit N(t) und starre Lager mit Ausfall, Sollwerte aus nachrechnung/t70_nachrechnung.py
_A70, _B70, _C70, _D70 = 't70a_zi_pdelta_konstant', 't70b_zi_pdelta_n_veraenderlich', 't70c_zi_pdelta_fliessgelenk', 't70d_zi_rahmen_hebt_ab'
_B70_2, _B70_3, _B70_4 = 't70b2_zi_pdelta_ausgangszustand', 't70b3_zi_pdelta_n_konstant', 't70b4_zd_pdelta_n_veraenderlich'
_D70_2, _D70_3, _D70_3B = 't70d2_zi_rahmen_hebt_ab_pdelta', 't70d3_zi_rahmen_stabmasse', 't70d3b_zi_rahmen_stabmasse_hht'
_W70B = ((0.25, -8.7112), (0.5, 4.5517), (0.75, 1.3203), (1.0, -7.1493), (1.25, 11.1682), (1.5, -11.9825), (1.75, 9.0080), (2.0, -2.9399))
_W70D3 = ((0.05, -1.5845), (0.15, -28.4561), (0.25, -48.4852), (0.3, -36.6753), (0.4, 12.5854), (0.5, 45.7303), (0.6, 24.6084))
for _m, _werte, _tol in (
        (_A70, ((0.5, 7.0535), (1.0, -0.0497)), 0.004), ('t70a2_zd_pdelta_konstant', ((0.5, 7.0535), (1.0, -0.0497)), 0.004),
        (_B70, _W70B, 0.003), (_B70_4, _W70B, 0.01),
        (_B70_2, ((0.25, -6.4153), (0.5, 6.7536), (0.75, 3.5954), (1.0, -4.9733), (1.25, 13.3891), (1.5, -9.7122), (1.75, 11.2269), (2.0, -0.6521)), 0.003),
        (_B70_3, ((0.25, -8.4378), (0.5, 4.2393), (0.75, 1.2837), (1.0, -6.4056), (1.25, 9.5262), (1.5, -9.6704), (1.75, 6.7933), (2.0, -1.7936)), 0.003),
        (_C70, ((0.25, -42.3473), (0.5, -75.6019), (1.0, -75.9499), (2.0, -76.2583)), 0.02),
        (_D70, ((0.2, -42.4263), (0.25, -44.0162), (0.3, -32.0271), (0.4, 7.1162), (0.5, 28.5628), (0.6, 5.8316)), 0.004),
        (_D70_2, ((0.2, -42.7326), (0.25, -44.7222), (0.3, -33.2601), (0.4, 4.8732), (0.5, 27.5102), (0.6, 7.2165)), 0.004),
        (_D70_3, _W70D3, 0.003), (_D70_3B, _W70D3, 0.15)):
    for _t, _u in _werte:
        PRUEFUNGEN.append((_m, f'u Knoten 2 bei t = {_t} s [mm]', _u, _tol, lambda z, t=_t: zv_wert(z, t, 'u Knoten 2')))
for _m, _mx, _mn, _tol in ((_B70, 12.6041, -12.9721, 0.003), (_B70_2, 14.8274, -10.7207, 0.003), (_C70, None, -77.6732, 0.02),
                           (_D70, 28.5773, -45.2587, 0.003), (_D70_2, 27.5319, -45.7873, 0.003), (_D70_3, 46.2030, -49.1301, 0.003)):
    if _mx is not None:
        PRUEFUNGEN.append((_m, 'Text: max u [mm]', _mx, _tol, lambda z: zv_text(z, r'max u Knoten 2 = ([-0-9.,]+) mm')))
    PRUEFUNGEN.append((_m, 'Text: min u [mm]', _mn, _tol, lambda z: zv_text(z, r'min u Knoten 2 = ([-0-9.,]+) mm')))
# Querkraft und Einspannmoment am Fuß enthalten P-Δ: Q = H + N·u/L, M = k·u·L (Lagerkräfte zum Zeitpunkt t wie in der Grafik)
PRUEFUNGEN.append((_B70, 'Lagerkraft Ax bei 0,25 s [kN]', 19.6002, 0.005, lambda z: abs(zv_zustand(z, 0.25, 'ZVL', 1, 0))))
PRUEFUNGEN.append((_B70, 'Fußmoment bei 0,25 s [kNm]', 78.4007, 0.02, lambda z: abs(zv_zustand(z, 0.25, 'ZVL', 1, 2))))
PRUEFUNGEN.append((_B70, 'Lagerkraft Ax bei 1,0 s [kN]', 15.0896, 0.005, lambda z: abs(zv_zustand(z, 1.0, 'ZVL', 1, 0))))
PRUEFUNGEN.append((_B70, 'Fußmoment bei 1,0 s [kNm]', 64.3439, 0.02, lambda z: abs(zv_zustand(z, 1.0, 'ZVL', 1, 2))))
# Fließgelenk mit P-Δ: gleiche Rechnung mit FNA und konstantem N
for _t in (0.25, 0.5, 1.0, 2.0):
    PRUEFUNGEN.append((_C70, f'u gegen FNA bei t = {_t} s [mm]', 0.0, 0.01,
                       lambda z, t=_t: zv_wert(z, t, 'u Knoten 2') - zv_wert(lies('t70c_ref_fna_pdelta', ORDNER[0]), t, 'u Knoten 2')))
def _t70_feder(stelle, groesse, spalte):
    """Zeile der Tabelle der nichtlinearen Federn; Knotenfedern ohne Kennlinie, Name z. B. 'Knoten 4 z\''"""
    def wert(z):
        kopf, rows = tabelle_mit_kopf(z, 'Nichtlineare Federn im Zeitverlauf')
        j = [k.replace('\xa0', ' ') for k in kopf].index(spalte)
        return zahl(next(r for r in rows if r[0] == stelle and r[2] == groesse)[j])
    return wert
for _m, _st, _gr, _sp, _soll, _tol in (
        (_D70, "Knoten 1 z'", 's [mm]', 'min', -1.1378, 0.002), (_D70, "Knoten 4 z'", 's [mm]', 'min', -14.7837, 0.003),
        (_D70, "Knoten 1 z'", 'F [kN]', 'max', 228.564, 0.02), (_D70, "Knoten 4 z'", 'F [kN]', 'max', 1965.999, 0.3),
        (_D70_2, "Knoten 1 z'", 's [mm]', 'min', -1.013, 0.002), (_D70_2, "Knoten 4 z'", 's [mm]', 'min', -15.8678, 0.003),
        (_D70_2, "Knoten 1 z'", 'F [kN]', 'max', 235.786, 0.1), (_D70_2, "Knoten 4 z'", 'F [kN]', 'max', 2030.647, 0.3),
        (_D70_3, "Knoten 4 z'", 's [mm]', 'min', -4.2318, 0.003)):
    PRUEFUNGEN.append((_m, f'{_st}: {_gr} {_sp}', _soll, _tol, _t70_feder(_st, _gr, _sp)))
# keine Zugkraft im Lager (F im Sinn der Kennlinie: Druck positiv)
for _m in (_D70, _D70_2, _D70_3, _D70_3B):
    for _st in ("Knoten 1 z'", "Knoten 4 z'"):
        PRUEFUNGEN.append((_m, f'{_st}: kein Zug, min F [kN]', 0.0, 1e-6, _t70_feder(_st, 'F [kN]', 'min')))
PRUEFUNGEN.append((_D70_3, 'Stoßverlust beim Aufsetzen = Ehyst [kNm]', 0.30157, 0.002, _t67_energie('Ehyst [kNm]')))
for _m, _tol in ((_A70, 0.006), (_B70, 0.006), (_B70_2, 0.006), (_B70_4, 0.02), (_C70, 0.006), (_D70, 0.02), (_D70_2, 0.02), (_D70_3, 0.02), (_D70_3B, 1.0)):
    PRUEFUNGEN.append((_m, 'Energiebilanz, größte Differenz [%]', 0.0, _tol, lambda z: zv_text(z, r'größte Differenz ([-0-9.,]+) %')))
def _t70_text(anfang):
    return lambda z: float(any(r.startswith(anfang) for r in z))
for _m, _text, _anfang, _soll in (
        (_B70, 'Text: N(t)', '## P-Δ mit veränderlicher Normalkraft N(t)', 1.0), (_B70_3, 'Text: N konstant', '## P-Δ mit konstanter Normalkraft', 1.0),
        ('t70d4_zi_rahmen_ohne_ausgangszustand', 'Hinweis ohne Ausgangszustand', '## Hinweis: ohne Ausgangszustand trägt ein Lager mit Ausfall', 1.0),
        (_D70, 'mit Ausgangszustand kein Hinweis', '## Hinweis: ohne Ausgangszustand', 0.0),
        (_D70, 'kein Hinweis „ohne Ausfall gerechnet“', 'Hinweis Zeitverlauf: starre Lager mit Ausfall', 0.0),
        ('t70d5_zd_rahmen_lager_starr', 'zentrale Differenzen: Hinweis', 'Hinweis Zeitverlauf: starre Lager mit Ausfall', 1.0),
        ('t70d6_fna_rahmen_lager_starr', 'modal: Hinweis', 'Hinweis Zeitverlauf: starre Lager mit Ausfall', 1.0),
        ('t70e_zi_stuetze_kippt_um', 'Warnung Umkippen', '## Warnung: Knoten 2 verschiebt sich um', 1.0),
        (_C70, 'keine Warnung Umkippen', '## Warnung: Knoten 2 verschiebt sich um', 0.0)):
    PRUEFUNGEN.append((_m, _text, _soll, 0.0, _t70_text(_anfang)))
PRUEFUNGEN.append((_A70, 'PDF: P-Δ mit N(t)', 1.0, 0.0, lambda z: pdf_hat(z, r'P-Δ mit veränderlicher Normalkraft')))
PRUEFUNGEN.append((_D70, 'PDF: Lager mit Ausfall in der Federtabelle', 1.0, 0.0, lambda z: pdf_hat(z, r"Knoten 4 z'")))


# T91: kurze Ausgabe des Zeitverlaufs und Export (V3.17.0), Zwillinge mit ausführlichen Tabellen t28f, t70d, t68c
_K91 = (('t91a_kurz_modal', 't28f_zv_ausgangszustand', 'u Knoten 3', 1.0), ('t91b_kurz_zeitintegration', _D70, 'u Knoten 2', 1.0),
        ('t91c_kurz_stoss', 't68c_stoss_kugel_masse', 'w Knoten 2', 1.0))
def _t91_json(z):
    return json.loads(next(r for r in z if r.startswith('##JSON '))[7:])
def _t91_csv(z):
    """Spalten der CSV-Datei: Kopf -> Werte"""
    zeilen = [r[6:] for r in z if r.startswith('##CSV ') and not r.startswith('##CSV Zeilen')]
    kopf = zeilen[0].split(';')
    spalten = list(zip(*[[float(x.replace(',', '.')) for x in r.split(';')] for r in zeilen[1:]]))
    return dict(zip(kopf, spalten))
def _t91_extrem(z, name, spalte):
    return zv_spalte(z, 'Extremwerte im Zeitverlauf', (name,), spalte)
def _t91_stab(z, stab, groesse, j):
    kopf, rows = tabelle_mit_kopf(z, 'Extremwerte der Schnittgrößen')
    return zahl(next(r for r in rows if r[0] == stab and r[1].startswith(groesse))[j])
def _t91_ohne(z, titel):
    return float(any(r.startswith('## ' + titel) for r in z))
for _m, _ref, _name, _faktor in _K91:
    for _sp in ('max', 'min'):
        PRUEFUNGEN.append((_m, f'Extremwerte im Zeitverlauf: {_sp} {_name} wie ausführlich', 0.0, 1e-6, lambda z, n=_name, s=_sp, r=_ref:
                           _t91_extrem(z, n + ' [mm]', s) - zv_text(lies(r, ORDNER[0]), s + ' ' + n + r' = ([-0-9.,]+) mm')))
        PRUEFUNGEN.append((_m, f'CSV: {_sp} {_name} wie Tabelle', 0.0, 0.0006, lambda z, n=_name, s=_sp:
                           (max if s == 'max' else min)(_t91_csv(z)[n + ' [mm]']) - _t91_extrem(z, n + ' [mm]', s)))
    for _titel in ('Zeitverlauf am Kontrollknoten', 'Hüllkurve'):
        PRUEFUNGEN.append((_m, f'keine Tabelle {_titel}', 0.0, 0.0, lambda z, t=_titel: _t91_ohne(z, t)))
    PRUEFUNGEN.append((_m, 'JSON und CSV: gleiche Reihen und Werte, größte Differenz', 0.0, 1e-9, lambda z: max(
        abs(a - b) for (k, w), (n, r) in zip(_t91_csv(z).items(), _t91_json(z)['zeitreihen'].items(), strict=True)
        for a, b in zip(w, r['werte'], strict=True)) if [k.split(' [')[0] for k in _t91_csv(z)] == list(_t91_json(z)['zeitreihen']) else float('nan')))
    for _text in ('KURZDIALOG k versteckt: true', 'KURZDIALOG gleich: true', 'KURZDIALOG k sichtbar: true', 'KURZDIALOG gespeichert: true',
                  'EXPORT CSV zeitverlauf.csv', 'EXPORT JSON zeitverlauf.json'):
        PRUEFUNGEN.append((_m, _text, 1.0, 0.0, lambda z, t=_text: float('##' + t in z)))
    PRUEFUNGEN.append((_m, 'PDF: Extremwerte im Zeitverlauf', 1.0, 0.0, lambda z: pdf_hat(z, r'^Extremwerte im Zeitverlauf')))
    PRUEFUNGEN.append((_m, 'PDF: keine Hüllkurven', 0.0, 0.0, lambda z: pdf_hat(z, r'^Hüllkurve')))
    PRUEFUNGEN.append((_m, 'PDF: keine Export-Knöpfe', 0.0, 0.0, lambda z: pdf_hat(z, r'als Datei speichern')))
# Zahl der gespeicherten Zeitpunkte + Kopfzeile
for _m, _n in (('t91a_kurz_modal', 402), ('t91b_kurz_zeitintegration', 12002), ('t91c_kurz_stoss', 452)):
    PRUEFUNGEN.append((_m, 'CSV: Zeilen', _n, 0.0, lambda z: zv_text(z, r'^##CSV Zeilen (\d+)')))
# Anteil des Ausgangszustands: Knotenlasten von Hand
PRUEFUNGEN.append(('t91a_kurz_modal', 'stat. ΣAx [kN]', 17.0, 1e-6, lambda z: _t91_extrem(z, 'ΣA_x [kN]', 'stat.')))
PRUEFUNGEN.append(('t91b_kurz_zeitintegration', 'stat. ΣAz [kN]', 200.0, 1e-6, lambda z: _t91_extrem(z, 'ΣA_z [kN]', 'stat.')))
# lokale Extrema unabhängig aus der CSV-Datei: Vorzeichenwechsel der Steigung bei a (glatte Reihe, 9 Stück)
def _t91_wechsel(z):
    u = _t91_csv(z)['u Knoten 3 [mm]']
    return [u[i] for i in range(1, len(u) - 1) if (u[i] - u[i - 1]) * (u[i + 1] - u[i]) < 0 and abs(u[i] - 14.25) > 20.0]
PRUEFUNGEN.append(('t91a_kurz_modal', 'lokale Extrema: Anzahl aus der CSV-Datei', 0.0, 0.0, lambda z: len(_t91_wechsel(z)) - len(tabelle_mit_kopf(z, 'Lokale Extrema')[1])))
PRUEFUNGEN.append(('t91a_kurz_modal', 'lokale Extrema: Werte aus der CSV-Datei, größte Differenz [mm]', 0.0, 0.0006, lambda z: max(
    abs(a - zahl(r[1])) for a, r in zip(_t91_wechsel(z), tabelle_mit_kopf(z, 'Lokale Extrema')[1]))))
# je Stab: Extremwerte wie in den Hüllkurven, auch mit zwei Elementen (x ab Stabanfang)
for _m in ('t91a_kurz_modal', 't91a2_kurz_zwei_elemente'):
    for _g, _j, _soll in (('M', 2, 1729.643), ('M', 5, -1771.687), ('M', 6, 0.0), ('V', 2, 365.225), ('V', 5, -361.623), ('V', 6, 3.0), ('V', 7, 2.0)):
        PRUEFUNGEN.append((_m, f'Schnittgrößen Stab 1: {_g}, Spalte {_j}', _soll, 0.0006, lambda z, g=_g, j=_j: _t91_stab(z, '1', g, j)))
PRUEFUNGEN.append(('t91b_kurz_zeitintegration', 'Energie: Größtwert E_kin aus der CSV-Datei [kNm]', 0.0, 0.00006, lambda z:
                   max(_t91_csv(z)['E_kin [kNm]']) - zv_spalte(z, 'Energiebilanz', ('E_kin',), 'max')))
PRUEFUNGEN.append(('t91b_kurz_zeitintegration', 'CSV: kein Zug im Lager, min F Knoten 4 [kN]', 0.0, 1e-9, lambda z: min(_t91_csv(z)["F Knoten 4 z' [kN]"])))
PRUEFUNGEN.append(('t91c_kurz_stoss', 'JSON: Größtwert w wie Knotentabelle [mm]', 0.0, 0.0006, lambda z:
                   _t91_json(z)['extremwerte']['knoten'][1]['w']['max'] - zv_knoten(z, 2, 'w [mm]', 'max')))

# T92: Hilfe zur Rayleigh-Dämpfung (V3.17.0), Sollwerte aus dem Tabellenblatt Rayleigh-Dämpfung, 0,5 und 50 Hz
_K92 = 't92_rayleigh_hilfe'
def _t92_wert(z, text, groesse):
    zeile = next(r for r in z if r.startswith('##RAYLEIGH ' + text + ': '))
    return float(re.search(r'\b' + groesse + r'=([-0-9.e]+)', zeile).group(1))
def _t92_kurve(z, i):
    return float(next(r for r in z if r.startswith('##RAYLEIGH_KURVE ')).split()[1 + i])
def _t92_eigen(z, text):
    """Zeilen Nummer, f [Hz], xi [%]"""
    rows = [r.split()[2:] for r in z if r.startswith('##RAYLEIGH_EIGEN ' + text + ' ')]
    return [[zahl(x) for x in r] for r in rows[1:]]
for _t, _g, _soll, _tol in (('gleich', 'alpha', 0.311048777583, 1e-7), ('gleich', 'beta', 3.15158303e-4, 1e-10), ('verschieden', 'alpha', 1.87257647919, 1e-6),
                            ('verschieden', 'beta', 1.25426637820e-3, 1e-9), ('start', 'alpha', 0.3, 0.0), ('start', 'beta', 0.002, 0.0)):
    PRUEFUNGEN.append((_K92, f'{_t}: {_g}', _soll, _tol, lambda z, t=_t, g=_g: _t92_wert(z, t, g)))
for _i, _soll in enumerate((74.586258626, 4.846354733, 8.625862586)):
    PRUEFUNGEN.append((_K92, f'Kurve xi [%], Punkt {_i + 1} wie Tabellenblatt', _soll, 1e-5, lambda z, i=_i: _t92_kurve(z, i)))
PRUEFUNGEN.append((_K92, 'α und β geändert: xi bei 0,5 Hz [%]', (0.4 / (2 * math.pi) + 0.001 * math.pi / 2) * 100, 1e-4, lambda z: _t92_wert(z, 'beiwerte', 'xi1')))
PRUEFUNGEN.append((_K92, 'Eigenfrequenzen in der Tabelle', 2, 0.0, lambda z: len(_t92_eigen(z, 'start'))))
PRUEFUNGEN.append((_K92, 'Eigenfrequenzen im Diagramm', 2, 0.0, lambda z: _t92_wert(z, 'start', 'punkte')))
PRUEFUNGEN.append((_K92, 'xi der Eigenformen, größte Abweichung von α/(2ω) + βω/2 [%]', 0.0, 0.02, lambda z: max(
    abs(xi - (0.3 / (4 * math.pi * f) + 0.002 * math.pi * f) * 100) for _, f, xi in _t92_eigen(z, 'start'))))
for _text in ('ZU true', 'NEGATIV true', 'GESPEICHERT rayleigh koeffizienten 0.4 0.001'):
    PRUEFUNGEN.append((_K92, _text, 1.0, 0.0, lambda z, t=_text: float('##RAYLEIGH_' + t in z)))

# T93: Vertikalkomponente beim Ersatzkraftverfahren (V3.18.0), Handrechnung in modelle.py
_A93, _B93, _C93, _D93 = ('t93a_ersatz_vertikal_einfeldtraeger', 't93b_ersatz_vertikal_rahmen', 't93c_ersatz_vertikal_ungeteilt',
                          't93d_ersatz_vertikal_wertetabelle')
_T93 = 'Antwortspektrum: Ersatzkräfte in z'
def _t93_text(z, muster):
    i = next(i for i, r in enumerate(z) if r.startswith('## ' + _T93))
    return zv_text(z[i:i + 8], muster)
def _t93_last(z, tag, *schluessel):
    """Lasten in z (K: Knoten, Lastfall; S: Stab, Lastfall, x), Summe der passenden Zeilen"""
    werte = []
    for r in z:
        t = r.split('\t')
        if t[0] == tag and all(t[1 + i] == k for i, k in enumerate(schluessel)):
            werte.append(float(t[4 if tag.endswith('K') else 5]))
    return sum(werte) if werte else float('nan')
def _t93_pz_x(z, lf):
    """größter Betrag der Lasten in z im Lastfall x bzw. in x im Lastfall z"""
    w = 0.0
    for r in z:
        t = r.split('\t')
        if t[0] in ('LFE1K', 'LFE1S') and t[2] == lf:
            px, pz = (t[3], t[4]) if t[0] == 'LFE1K' else (t[4], t[5])
            w = max(w, abs(float(pz if lf == '2' else px)))
    return w
def _t93_stat(z, titel, zeile, spalte, block):
    return wert(z[z.index('=====STATISCH====='):], titel, zeile, spalte, block)
for _m, _text, _soll, _tol, _f in (
        (_A93, 'T_v [s]', 0.10186, 0.0006, lambda z: _t93_text(z, r'Tv = ([\d,]+) s')),
        (_A93, 'S_dv im Plateau [m/s²]', 1.0, 1e-4, lambda z: _t93_text(z, r'Sdv\(Tv\) = ([\d,]+) m')),
        (_A93, 'Einzellast in z bei x = 2 m [kN]', 0.6, 1e-6, lambda z: _t93_last(z, 'LFE1S', '1', '3', '2')),
        (_A93, 'Summe der Lasten in z [kN]', 1.8, 1e-6, lambda z: _t93_last(z, 'LFE1S', '1', '3')),
        (_A93, 'zweite Rechnung: Lasten nicht verdoppelt [kN]', 1.8, 1e-6, lambda z: _t93_last(z, 'LFE2S', '1', '3')),
        (_A93, 'statisch LF 3: M in Feldmitte = p L²/8 [kNm]', 2.4, 0.0051, lambda z: _t93_stat(z, 'Stabendkräfte', '1.2', 6, '## Lastfall 3')),
        (_A93, 'multimodal z allein: M in Feldmitte, 4/π³ · S m L [kNm]', 4 / math.pi ** 3 * 2.4 * 8, 0.02, lambda z: abs(mm(z, 'MMZS', '2', 5))),
        (_A93, 'PDF: Abschnitt Vertikalkomponente', 1.0, 0.0, lambda z: pdf_hat(z, r'^Antwortspektrum: Ersatzkräfte in z')),
        (_B93, 'S_dv bei T_v = 0,4 s von Hand [m/s²]', 0.5, 1e-4, lambda z: _t93_text(z, r'Sdv\(Tv\) = ([\d,]+) m')),
        (_B93, 'Rahmenecke: Knotenlast in z, alte Last ersetzt [kN]', 5.4125, 1e-6, lambda z: _t93_last(z, 'LFE1K', '1', '3')),
        (_B93, 'Riegel: Einzellast in z bei x = 3 m [kN]', 0.225, 1e-6, lambda z: _t93_last(z, 'LFE1S', '2', '3', '3')),
        (_B93, 'Lastfall x ohne Lasten in z', 0.0, 0.0, lambda z: _t93_pz_x(z, '2')),
        (_B93, 'Lastfall z ohne Lasten in x', 0.0, 0.0, lambda z: _t93_pz_x(z, '3')),
        (_B93, 'Lastfälle 2 und 3 behalten', 1.0, 0.0, lambda z: float('LFE\t2\t3\tE Ersatzkraft x\tAE' in z and 'LFEZ\t3\tE Ersatzkraft z\tAE' in z)),
        (_B93, 'K1 = 1,0 E_x + 0,3 E_z: A_z am Knoten 1 [kN]', 0.0, 0.0101, lambda z: _t93_stat(z, 'Lagerreaktionen', '1', 2, '## Kombination 1')
         - _t93_stat(z, 'Lagerreaktionen', '1', 2, '## Lastfall 2') - 0.3 * _t93_stat(z, 'Lagerreaktionen', '1', 2, '## Lastfall 3')),
        (_B93, 'kein Hinweis auf ungeteilte Stäbe', 0.0, 0.0, lambda z: zaehle(z, 'Stäbe ohne Zwischenknoten')),
        (_C93, 'Größtwert mit q_v = 1,5 [m/s²]', 0.66667, 0.0001, lambda z: _t93_text(z, r'Sdv = ([\d,]+) m')),
        (_C93, 'Rahmenecke [kN]', 23 / 3, 1e-5, lambda z: _t93_last(z, 'LFE1K', '1', '3')),
        (_C93, 'Hinweis: Stab 2 ohne Zwischenknoten', 1.0, 0.0, lambda z: float(zaehle(z, 'Stäbe ohne Zwischenknoten: 2. ') > 0)),
        (_D93, 'Meldung: kein vertikales Spektrum', 1.0, 0.0, lambda z: float(zaehle(z, 'dieses Spektrum hat kein vertikales Spektrum') > 0)),
        (_D93, 'E in x wird trotzdem angelegt', 1.0, 0.0, lambda z: float(any(r.startswith('LFE1K\t1\t2\t') for r in z)))):
    PRUEFUNGEN.append((_m, _text, _soll, _tol, _f))

# t94: Bernoulli-Stäbe mit normalem Querschnitt (V3.18.4). Zwillinge: alle Zahlen der Ergebnistabellen vergleichen, erlaubt ist
#      ein Unterschied von einer Einheit in der letzten ausgegebenen Stelle
def _t94_stellen(s):
    return len(s.strip().split(',')[1]) if ',' in s else 0


def _t94_gleich(a, b):
    if a.strip() == b.strip():
        return True
    # Stabkennzahl ε: ohne Normalkraft leer oder 0,000, je nach Rundung von N
    if {a.strip(), b.strip()} == {'', '0,000'}:
        return True
    if a.strip() in ('', '-') or b.strip() in ('', '-') or not ist_zahl(a) or not ist_zahl(b):
        return False
    return abs(zahl(a) - zahl(b)) <= 1.01 * 10.0 ** (-min(_t94_stellen(a), _t94_stellen(b)))


def _t94_zeilen(z, ab):
    """[(Überschrift, Zellen)] der Tabellen ab der Überschrift ab, bis zur PDF-Ausgabe; Eigenformen ohne (Vorzeichen beliebig),
    ebenso die Spannungstabellen des Schichtenstabs und die Zeitpunkte der Extremwerte (bei gleich großen Werten Zufall)"""
    start = next(i for i, r in enumerate(z) if r.strip() == ab)
    titel, erg, spannungen, zeiten = '', [], False, None
    for r in z[start:]:
        if r.startswith('====='):
            break
        if r.startswith('##'):
            titel, zeiten = r.strip(), None
            if titel.startswith(('## Schichtspannungen', '## Hauptspannungen')):
                spannungen = True
            elif titel.startswith(('## Lastfall', '## Kombination', '## Stabschnittgrößen', '## Knotenverformungen', '## Lagerreaktionen')):
                spannungen = False
            if 'αcr' in titel:
                erg.append(('αcr', [re.findall(r'=\s*([-\d.,]+)', titel)[0]]))
        elif r.strip() != '' and 'Eigenform' not in titel and not spannungen:
            zellen = r.split('\t')
            if zeiten is None:                  # Kopfzeile
                zeiten = []
                if titel.startswith(('## Extremwerte', '## Hüllkurve')):
                    zeiten = [i for i, k in enumerate(zellen) if k.startswith('t [s]')]
            erg.append((titel, [k for i, k in enumerate(zellen) if i not in zeiten]))
    return erg


def _t94_abweichungen(z, name, ab='## Ergebnisse', verformung=True, ohne=()):
    """Zahl der abweichenden Zellen; verformung=False: im Stab nur x, N, V, M vergleichen; ohne: Anfänge der ausgelassenen Tabellen"""
    a, b = _t94_zeilen(z, ab), _t94_zeilen(zwilling(name), ab)
    if len(a) != len(b) or len(a) < 5:
        raise ValueError(f'{len(a)} bzw. {len(b)} Zeilen')
    n = 0
    for (ta, ra), (tb, rb) in zip(a, b):
        if any(ta.startswith(o) for o in ohne):
            continue
        zellen = list(zip(ra, rb))
        if ta.startswith('## Element '):
            # die letzte Spalte nennt die Extremwerte, bei gleich großen Werten ist die Stelle Zufall
            zellen = zellen[:-1] if verformung else zellen[:4]
        for x, y in zellen:
            if not _t94_gleich(x, y):
                n += 1
                if '-v' in sys.argv:
                    print('     ', name, ta, x, y)
    return float(n)


for _m, _text in (('t94a_rahmen', 'Th. I. O.'), ('t94b_rahmen_th2', 'Th. II. O.'), ('t94b2_rahmen_pdelta', 'P-Δ')):
    PRUEFUNGEN.append((_m + '_bernoulli', f'Rahmen {_text}: Bernoulli 1 wie Timoshenko schubstarr, abweichende Werte', 0.0, 0.0,
                       lambda z, m=_m: _t94_abweichungen(z, m + '_timoshenko', verformung=False)))
for _d in ('false', 'true'):
    for _i in range(3):
        PRUEFUNGEN.append((f't94c_dyn_drehmasse_{_d}_bernoulli', f'Frequenz {_i + 1} wie Timoshenko schubstarr: Differenz [Hz]', 0.0, 0.0101,
                           lambda z, d=_d, i=_i: frequenzen(z)[i] - frequenzen(zwilling(f't94c_dyn_drehmasse_{d}_timoshenko'))[i]))
for _p in (1, 2, 3, 4):
    for _art, _text in (('d', 'Th. I. O.'), ('e', 'Th. II. O.'), ('f', 'Dynamik')):
        PRUEFUNGEN.append((f't94{_art}{_p}_normal', f'Rahmen {_text}: Bernoulli {_p} wie Schichtenstab {_p}, abweichende Werte', 0.0, 0.0,
                           lambda z, a=_art, p=_p: _t94_abweichungen(z, f't94{a}{p}_schicht')))

# exakte Lösung mal (1 + Abweichung des Ansatzes in %), Abweichungen aus einer eigenen Rechnung für ein Element
_A94 = {'gelenkig': {1: (21.585, 10.99, 27.16), 2: (0.056, 0.03, 27.16), 3: (0.056, 0.03, 0.42), 4: (0.0, 0.0, 0.42)},
        'kragarm': {1: (0.752, 0.48, 57.97), 2: (0.014, 0.03, 0.90), 3: (0.0, 0.0, 0.56), 4: (0.0, 0.0, 0.0)}}
_X94 = {'gelenkig': (math.pi ** 2 * 178200 / 36 / 100, math.pi / 72 * math.sqrt(396000), 4 * math.pi / 72 * math.sqrt(396000)),
        'kragarm': (math.pi ** 2 * 178200 / 144 / 100, 3.516015 / (72 * math.pi) * math.sqrt(396000), 22.03449 / (72 * math.pi) * math.sqrt(396000))}
for _k in _A94:
    for _p in (1, 2, 3, 4):
        _s = [x * (1 + a / 100) for x, a in zip(_X94[_k], _A94[_k][_p])]
        PRUEFUNGEN.append((f't94g{_p}_knicken_{_k}', f'ein Element, {_k}: αcr', _s[0], 1.0e-4 * _s[0] + 0.005, lambda z: alpha_cr(z)[0]))
        for _i in (0, 1):
            PRUEFUNGEN.append((f't94g{_p}_dynamik_{_k}', f'ein Element, {_k}: Frequenz {_i + 1} [Hz]', _s[1 + _i], 2.0e-4 * _s[1 + _i] + 0.005,
                               lambda z, i=_i: frequenzen(z)[i]))

for _q, _n in (('t18a_federgelenk_th2_knicken', 't94h1_federgelenk_th2'), ('t26a_starr_abheben', 't94h2_lager_abheben')):
    PRUEFUNGEN.append((_n, f'wie {_q}, abweichende Werte', 0.0, 0.0, lambda z, q=_q: _t94_abweichungen(z, q, verformung=False)))
for _q, _n in (('t28a_zv_sprung', 't94h3_zv_modal'), ('t29a_fna_elastoplastisch', 't94h4_fna_elastoplastisch'),
               ('t66c_zi_newmark_sprung', 't94h5_zeitintegration'),
               ('t70a_zi_pdelta_konstant', 't94h7_zi_pdelta'), ('t68k_stoss_fliessgelenk', 't94h8_stoss_fliessgelenk')):
    PRUEFUNGEN.append((_n, f'wie {_q}, abweichende Werte', 0.0, 0.0, lambda z, q=_q: _t94_abweichungen(z, q, '## Zeitverlauf')))
PRUEFUNGEN.append(('t94h9_stoss_zentral', 'zentrale Differenzen mit Stabmasse: max w / Timoshenko', 1.0, 0.01,
                   lambda z: zv_text(z, r'max w Knoten 2 = ([\d,]+) mm') / zv_text(zwilling('t88c_kugel_zentrale_differenzen'), r'max w Knoten 2 = ([\d,]+) mm')))
for _m, _text in (('t94i1_meldung_bewehrung', 'nur ohne Bewehrung'), ('t94i2_meldung_spannglied', 'nur ohne Spannglied'),
                  ('t94i3_meldung_kriechen', 'Kriechen und Schwinden gehen nicht beim Bernoulli-Stab'),
                  ('t94h6_zentrale_differenzen', 'Ohne Masse: Stab 1 innerer Freiheitsgrad')):
    PRUEFUNGEN.append((_m, f'Meldung „{_text} …“', 1.0, 0.0, lambda z, t=_text: float(zaehle(z, t) > 0)))
PRUEFUNGEN.append(('t94j_gleicher_name', 'gleicher Name: der Schichtquerschnitt gilt, w = P L³/(3 EI) [mm]', 50 * 27 / 3 / 178200 * 1000, 0.006,
                   lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1')))


# t95: Querschnittsart Polygon wie Rechteck bzw. Plattenbalken (V3.20.0)
for _art, _text in (('a', 'Rechteck'), ('b', 'Plattenbalken')):
    for _n in ('timoshenko', 'bernoulli'):
        PRUEFUNGEN.append((f't95{_art}_{_n}_polygon', f'Polygon wie {_text}, {_n}: abweichende Werte', 0.0, 0.0,
                           lambda z, a=_art, n=_n: _t94_abweichungen(z, f't95{a}_{n}_normal')))

# t31d2/d3, t31i: h0 = 2A/u selbst bestimmt (V3.21.0): TQ und Polygon wie die Eingabe von Hand
for _m, _text in (('t31d2_kriechen_h0_tq', 'TQ'), ('t31d3_kriechen_h0_polygon', 'Polygon')):
    PRUEFUNGEN.append((_m, f'h0 aus {_text} wie h0 = 200 mm (t31d): abweichende Werte', 0.0, 0.0,
                       lambda z: _t94_abweichungen(z, 't31d_kriechen_zweifeldtraeger_systemwechsel')))


def _h0_stuetze(A, u, fck=25.0, RH=50.0, E=31476.0, N=100000.0, L=3.0, t0=10.0, ts=3.0, t=18260.0):
    """Verkürzung in mm nach EC 2, Anhang B, für f_cm <= 35 N/mm² und Zement N, A in cm², u in cm"""
    h0 = 2 * A / u * 10; fcm = fck + 8
    bH = min(1.5 * (1 + (0.012 * RH) ** 18) * h0 + 250, 1500)
    phi = (1 + (1 - RH / 100) / (0.1 * h0 ** (1 / 3))) * 16.8 / math.sqrt(fcm) / (0.1 + t0 ** 0.2) * ((t - t0) / (bH + t - t0)) ** 0.3
    kh = [0.85 + (h0 - 200) / 100 * -0.10, 1.0 + (h0 - 100) / 100 * -0.15][h0 <= 200]
    ecd0 = 0.85 * (220 + 110 * 4) * math.exp(-0.12 * fcm / 10) * 1e-6 * 1.55 * (1 - (RH / 100) ** 3)

    def ecs(x):
        return kh * ecd0 * (x - ts) / (x - ts + 0.04 * math.sqrt(h0 ** 3)) + (1 - math.exp(-0.2 * math.sqrt(x))) * 2.5 * (fck - 10) * 1e-6
    return (N / (E * 1000 * A / 1e4) * (1 + phi / 1.05) + ecs(t) - ecs(t0)) * L * 1000


for _m, _A, _u in (('t31i_kriechen_h0_tq_schraeg', 1900, 80 + 2 * math.hypot(50, 10)), ('t31i1_kriechen_h0_polygon_schraeg', 1800, 60 + 2 * math.hypot(60, 10))):
    for _k, _text in (('2', 'h0 eingegeben'), ('4', 'h0 = 0')):
        PRUEFUNGEN.append((_m, f'Verkürzung der Stütze nach EC 2, {_text} [mm]', _h0_stuetze(_A, _u), 0.02,
                           lambda z, k=_k: tabellenwert(z, 1, 'Knotenverformungen', k, 2)))
PRUEFUNGEN.append(('t31i2_kriechen_h0_meldung', 'Meldung „… wirksame Dicke h0 …“', 1.0, 0.0,
                   lambda z: float(zaehle(z, 'lässt sie sich nicht berechnen') > 0)))


# t96: künstliches Beben aus dem Antwortspektrum, Sollwerte aus nachrechnung/t96_nachrechnung.py (eigener Generator,
#      Schwinger in komplexer Form). Der Einmassenschwinger mit 5 % muss S_vorh/ω² ergeben.
def _beben(z, reihe, feld):
    r = next(r for r in z if r.startswith('##BEBEN ' + reihe + ' '))
    return float(re.search(feld + r'=([-0-9.e]+)', r).group(1))
def _beben_text(text): return lambda z: float(any(r.startswith('##BEBEN ' + text) for r in z))
for _m, _reihe, _w500, _w1000, _max in (
        ('t96a_beben_dialog', 'ax', 0.22206, -0.043705, 0.66505), ('t96a_beben_dialog', 'ux', None, None, 0.033748),
        ('t96c_beben_dialog_x_z', 'ax', -0.44783, 0.0026628, 0.75565), ('t96c_beben_dialog_x_z', 'az', -0.15831, -0.029966, 0.57311),
        ('t96c_beben_dialog_x_z', 'ux', None, None, 0.018768), ('t96c_beben_dialog_x_z', 'uz', None, None, 0.0079465)):
    for _feld, _soll in (('w500', _w500), ('w1000', _w1000), ('max', _max)):
        if _soll is not None:
            PRUEFUNGEN.append((_m, f'{_reihe}: {_feld} [m/s² bzw. m]', _soll, 2e-5 * _max, lambda z, r=_reihe, f=_feld: _beben(z, r, f)))
    if _reihe[0] == 'u':
        PRUEFUNGEN.append((_m, f'{_reihe}: Bodenverschiebung am Ende null [m]', 0.0, 0.0, lambda z, r=_reihe: _beben(z, r, 'ende')))
for _m, _text, _was in (
        ('t96a_beben_dialog', 'versteckt: true', 'Eingabe zum Beben erst nach der Auswahl sichtbar'),
        ('t96a_beben_dialog', 'sichtbar: true, vor dem Erzeugen: Bitte das', 'ohne Beben kein ok'),
        ('t96a_beben_dialog', 'Bilder: 2, Dauer=20 dt=0.01', 'zwei Bilder, Dauer angepasst'),
        ('t96a_beben_dialog', 'Befund Richtung x: max |a| = 0,665 m/s² ≥ ag·S = 0,600 m/s² (eingehalten); Spektrum des Bebens / Zielspektrum '
         'zwischen 0,084 s und 0,838 s: mindestens 0,918 bei T = 0,73 s, höchstens 1,111 (90 % eingehalten)', 'Befund wie Nachrechnung'),
        ('t96a_beben_dialog', 'geändert: Die Eingaben', 'geänderte Startzahl wird bemerkt'), ('t96a_beben_dialog', 'zurück: true', 'alte Startzahl passt wieder'),
        ('t96a_beben_dialog', 'gespeichert: spektrum erzeugt=true Antwortspektrum=DIN4149 {"zone":"3","untergrund":"C-S"', 'Standortwerte im Antwortspektrum'),
        ('t96a_beben_dialog', 'Dialog gleich: true', 'Dialog mit ok ändert nichts'), ('t96a_beben_dialog', 'geladen gleich: true', 'Speichern und Laden'),
        ('t96c_beben_dialog_x_z', 'Bilder: 4', 'vier Bilder für x und z'), ('t96c_beben_dialog_x_z', 'Faktoren 1 1.0033', 'Faktoren aus dem Anheben'),
        ('t96c_beben_dialog_x_z', 'geladen gleich: true', 'Speichern und Laden')):
    PRUEFUNGEN.append((_m, _was, 1.0, 0.0, _beben_text(_text)))
for _m, _tol in (('t96a_beben_dialog', 0.0006), ('t96b_beben_datei_zeitintegration', 0.01), ('t96d_beben_andere_standortwerte', 0.01)):
    PRUEFUNGEN.append((_m, 'größte Kopfverschiebung = S_vorh/ω² [mm]', 6.5413, _tol,
                       lambda z: max(abs(zv_knoten(z, 2, 'u [mm]', 'max')), abs(zv_knoten(z, 2, 'u [mm]', 'min')))))
for _m, _text, _soll in (('t96d_beben_andere_standortwerte', 'die Standortwerte im Dialog Antwortspektrum wurden geändert', 1.0),
                         ('t96b_beben_datei_zeitintegration', 'die Standortwerte im Dialog Antwortspektrum wurden geändert', 0.0),
                         ('t96e_beben_fehlt', 'das künstliche Beben ist noch nicht erzeugt', 1.0),
                         ('t96a_beben_dialog', 'Ein einzelnes Beben reicht für einen Nachweis nicht', 1.0)):
    PRUEFUNGEN.append((_m, f'Meldung „{_text}“ (1 = ja)', _soll, 0.0, lambda z, t=_text: float(any(t in r for r in z))))
# f, g: „Richtung umkehren“ (V3.23.2), Sollwerte wie a und c mit umgekehrtem Vorzeichen
for _m, _reihe, _w500, _w1000, _max in (
        ('t96f_beben_umgekehrt', 'ax', -0.22206, 0.043705, 0.66505),
        ('t96g_beben_umgekehrt_x_z', 'ax', 0.44783, -0.0026628, 0.75565), ('t96g_beben_umgekehrt_x_z', 'az', 0.15831, 0.029966, 0.57311)):
    for _feld, _soll in (('w500', _w500), ('w1000', _w1000), ('max', _max)):
        PRUEFUNGEN.append((_m, f'{_reihe}: {_feld} [m/s²]', _soll, 2e-5 * _max, lambda z, r=_reihe, f=_feld: _beben(z, r, f)))
for _m in ('t96f_beben_umgekehrt', 't96g_beben_umgekehrt_x_z'):
    for _text, _was in (('umgekehrt: Haken=true passt=true Dauer=15 dt=0.005', 'Häkchen dreht das Beben um, Dauer und Δt bleiben'),
                        ('zweimal umgekehrt gleich: true', 'zweimal umkehren ändert nichts'), ('neu erzeugt gleich: true', 'neu erzeugt kommt dasselbe Beben heraus'),
                        ('Dialog gleich: true', 'Dialog mit ok ändert nichts'), ('geladen gleich: true', 'Speichern und Laden')):
        PRUEFUNGEN.append((_m, _was, 1.0, 0.0, _beben_text(_text)))
    PRUEFUNGEN.append((_m, 'PDF: Richtung umgekehrt', 1.0, 0.0, lambda z: pdf_hat(z, r'^Richtung umgekehrt')))
for _a, _b in (('max', 'min'), ('min', 'max')):
    PRUEFUNGEN.append(('t96f_beben_umgekehrt', f'Kopfverschiebung {_a} = -{_b} aus t96a [mm]', 0.0, 0.0, lambda z, a=_a, b=_b:
                       zv_knoten(z, 2, 'u [mm]', a) + zv_knoten(lies('t96a_beben_dialog', ORDNER[0]), 2, 'u [mm]', b)))
PRUEFUNGEN.append(('t96a_beben_dialog', 'ohne Häkchen kein Text „Richtung umgekehrt“', 0.0, 0.0, lambda z: float(any('Richtung umgekehrt' in r for r in z))))

# T97: Energien beim modalen Zeitverlauf (V3.23.0). Geschlossene Lösungen: E_0 = ½ k u_0² = 0,1125 kNm, Sprunglast W = F · 2 F/k
def _t97_spalten(z):
    """Tabelle Energiebilanz als Spalten: Kopf ohne Einheit -> Werte"""
    kopf, rows = tabelle_mit_kopf(z, 'Energiebilanz')
    return {k.split(' [')[0]: [zahl(r[i]) for r in rows] for i, k in enumerate(kopf)}
def _t97_abstand(z, name):
    """größter Unterschied aller Energien zum Vergleichsmodell"""
    a, b = _t97_spalten(z), _t97_spalten(lies(name, ORDNER[0]))
    return max(abs(x - y) for k in a if k != 'Differenz' for x, y in zip(a[k], b[k], strict=True))
_t97_xi = 0.05
def _t97_ausschwingen(t):
    """E_kin + E_el beim Ausschwingen aus 10 mm in Ruhe"""
    wd = 15.0 * math.sqrt(1.0 - _t97_xi ** 2)
    ab = math.exp(-_t97_xi * 15.0 * t)
    u = 0.01 * ab * (math.cos(wd * t) + _t97_xi * 15.0 / wd * math.sin(wd * t))
    v = -0.01 * ab * 15.0 ** 2 / wd * math.sin(wd * t)
    return 0.5 * 10.0 * v ** 2, 0.5 * 2250.0 * u ** 2
_A97 = 't97a_energie_ausschwingen'
for _i, _n in ((0, 'E_kin'), (1, 'E_el')):
    PRUEFUNGEN.append((_A97, f'{_n} gegen geschlossene Lösung, größte Differenz [kNm]', 0.0, 0.00001, lambda z, i=_i, n=_n: max(
        abs(w - _t97_ausschwingen(t)[i]) for t, w in zip(_t91_csv(z)['t [s]'], _t91_csv(z)[n + ' [kNm]']))))
PRUEFUNGEN.append((_A97, 'E_D = E_0 - E_kin - E_el, größte Differenz [kNm]', 0.0, 0.00001, lambda z: max(
    abs(w - 0.1125 + sum(_t97_ausschwingen(t))) for t, w in zip(_t91_csv(z)['t [s]'], _t91_csv(z)['E_D [kNm]']))))
PRUEFUNGEN.append((_A97, 'PDF: Energiebilanz', 1.0, 0.0, lambda z: pdf_hat(z, r'^Energiebilanz')))
PRUEFUNGEN.append((_A97, 'JSON: keine Differenz bei linearer Rechnung', 0.0, 0.0, lambda z: float(any('energie_differenz_prozent' in r for r in z))))
for _n, _soll in (('E_kin', 0.0222), ('E_el', 0.0889), ('E_D', 0.0), ('E_0 + W', 0.0889)):
    PRUEFUNGEN.append(('t97b_energie_sprunglast', f'max {_n} [kNm]', _soll, 0.00006, lambda z, n=_n: zv_spalte(z, 'Energiebilanz', (n,), 'max')))
# Sprunglast P = 5 kN am Kopf: E_0 + W = P u(t) - ½ P u(0) mit u(0) aus dem statischen Rest
PRUEFUNGEN.append(('t97c_energie_statischer_rest', 'E_0 + W = P u - ½ P u(0), größte Differenz [kNm]', 0.0, 0.00006, lambda z: max(
    abs(w - 0.005 * zahl(r[2]) + 0.0025 * zahl(tabelle_mit_kopf(z, 'Zeitverlauf am Kontrollknoten')[1][0][2]))
    for w, r in zip(_t97_spalten(z)['E0 + W'], tabelle_mit_kopf(z, 'Zeitverlauf am Kontrollknoten')[1], strict=True))))
PRUEFUNGEN.append(('t97c_energie_statischer_rest', 'Energien wie mit zwei Eigenformen, größte Differenz [kNm]', 0.0, 0.0004, lambda z: _t97_abstand(z, 't97c_ref_zwei_eigenformen')))
# modal gegen Zeitintegration: FNA mit Ausgangszustand, Bodenbeben (bis 77 kNm), Stabmasse
for _m, _ref, _tol in (('t97d_energie_fna', 't97d_ref_zeitintegration', 0.0003), ('t28d_zv_stuetze_aufzeichnung', 't66d_zi_stuetze_aufzeichnung', 0.02),
                       ('t66i_ref_zv_stabmasse', 't66i_zi_stabmasse', 0.0002)):
    PRUEFUNGEN.append((_m, 'Energien wie Zeitintegration, größte Differenz [kNm]', 0.0, _tol, lambda z, r=_ref: _t97_abstand(z, r)))
for _m in ('t97d_energie_fna', 't29d_fna_ausgangszustand_plastisch'):
    PRUEFUNGEN.append((_m, 'Differenz in der Bilanz [%]', 0.0, 0.05, lambda z: zv_text(z, r'größte Differenz ([\d,]+) %')))
PRUEFUNGEN.append(('t97d_energie_fna', 'Ehyst der Feder wie in der Bilanz', 0.0, 0.0001, lambda z:
                   zahl(tabelle_mit_kopf(z, 'Nichtlineare Federn im Zeitverlauf')[1][0][-1]) - _t97_spalten(z)['Ehyst'][-1]))
for _m, _soll in (('t97e_energie_fna_grob', 1.0), ('t97d_energie_fna', 0.0)):
    PRUEFUNGEN.append((_m, 'Hinweis: in der Energiebilanz fehlt mehr als 1 % (1 = ja)', _soll, 0.0, lambda z: float(any('in der Energiebilanz fehlt mehr als 1 %' in r for r in z))))

# T98: M-N-Interaktion im Zeitverlauf mit N aus der Kraftanregung (V3.23.1), Handrechnung in modelle.py
def _t98_feder(z, zeile, spalte):
    kopf, rows = tabelle_mit_kopf(z, 'Nichtlineare Federn im Zeitverlauf')
    r = next(r for r in rows if r[2] == zeile)
    return zahl(r[kopf.index(spalte)])
for _m in ('t98a_fna_mn_streckenlast', 't98c_fna_mn_kopflast'):
    for _zeile, _spalte, _soll in (('N [kN]', 'max', -300.0), ('N [kN]', 'min', -300.0), ('F [kNm]', 'min', -30.0)):
        PRUEFUNGEN.append((_m, f'{_zeile} {_spalte}', _soll, 0.01, lambda z, a=_zeile, b=_spalte: _t98_feder(z, a, b)))
# Sprunglast ungedämpft: Kopfmasse schwingt längs um den statischen Wert, N = -150 - 150 (1 - cos ωt): -150 bis -450
for _m in ('t98b_fna_mn_laengsschwingung', 't98b_ref_zeitintegration'):
    for _spalte, _soll in (('max', -150.0), ('min', -450.0)):
        PRUEFUNGEN.append((_m, f'N [kN] {_spalte}', _soll, 0.2, lambda z, b=_spalte: _t98_feder(z, 'N [kN]', b)))
for _zeile, _spalte, _tol in (('s [mrad]', 'min', 0.1), ('F [kNm]', 'min', 0.1), ('s [mrad]', 'Ehyst [kNm]', 0.002)):
    PRUEFUNGEN.append(('t98b_fna_mn_laengsschwingung', f'{_zeile} {_spalte} wie Zeitintegration, Differenz', 0.0, _tol,
                       lambda z, a=_zeile, b=_spalte: _t98_feder(z, a, b) - _t98_feder(lies('t98b_ref_zeitintegration', ORDNER[0]), a, b)))

# T99: Massen aus Lasten mit Bauablauf (V3.23.1)
for _m, _soll, _hinweis in (('t99a_massen_bauablauf_erdbeben', 9.0, 'Lf 1: 0'), ('t99b_massen_bauablauf_zeitverlauf', 13.0, 'Lf 2: 0'),
                            ('t99c_massen_ohne_ausgangszustand', 19.0, '')):
    PRUEFUNGEN.append((_m, 'Summe der Massen aus Lasten [t]', _soll, 0.001, lambda z: zv_text(z, r'Summe der Massen aus Lasten = ([\d.,]+)')))
    PRUEFUNGEN.append((_m, 'Hinweis zum Bauablauf (Tab Ausdruck und PDF)', 1.0, 0.0, lambda z, h=_hinweis: float(
        {r.split('Bauablauf: ')[1].strip() for r in z if 'Faktoren aus dem Bauablauf: ' in r} == ({h} if h else set()))))

# T100: Hinweis auf große Verschiebungen und sehr kleine Eigenfrequenz (V3.23.1)
_KLEIN100 = 'Ꚛ Sehr kleine Eigenfrequenz'
for _m, _gross, _klein in (('t100a_zeitverlauf_fast_kinematisch', 1, 0), ('t100a2_zeitverlauf_ohne_hinweis', 0, 0), ('t100b_eigenwerte_fast_kinematisch', 0, 1),
                           ('t100b2_eigenwerte_ohne_hinweis', 0, 0), ('t100c_nichtlinear', 1, 0), ('t100d_bauzustand', 1, 0), ('t100e_laststeigerung_ohne_hinweis', 0, 0)):
    PRUEFUNGEN.append((_m, 'Hinweis große Verschiebungen', float(_gross), 0.0, _t81_zeile(_GROSS90)))
    PRUEFUNGEN.append((_m, 'Hinweis kleine Eigenfrequenz', float(_klein), 0.0, _t81_zeile(_KLEIN100)))
    PRUEFUNGEN.append((_m, 'Dialog', float(_gross + _klein), 0.0, _t81_zeile('##DIALOG Sehr ')))
    PRUEFUNGEN.append((_m, 'Berechnung erfolgreich beendet', 1.0, 0.0, _t81_zeile(_ENDE_OK)))
for _m in ('t100c_nichtlinear', 't100d_bauzustand'):
    PRUEFUNGEN.append((_m, 'Verschiebung [m]', 0.41, 0.001, _weg90))
PRUEFUNGEN.append(('t100d_bauzustand', 'Bauphase genannt', 1.0, 0.0, lambda z: float(any(r.startswith(_GROSS90) and '(Bauphase 1)' in r for r in z))))

# T101: Wegsteuerung nach Th. II. O., nur die Normalkraft vergrößert die Kontrollverschiebung (V3.24.0), Sollwerte aus
# nachrechnung/t101_nachrechnung.py (a, a2, e, d; bei d weicht der kubische Ansatz um 0,05 % ab), dazu K3 kraftgesteuert mit
# dem λ aus K2: gleiche Verschiebung
_K2_101, _K3_101 = '## Kombination 2', '## Kombination 3'
for _m, _lam, _tol, _kn, _sp, _u, _tol_u in (('t101a_weg_th2_kragstuetze', 0.78283, 0.0001, '4', 1, 20.0, 0.01),
                                            ('t101a2_weg_th2_nahe_knicklast', 1.01834, 0.0001, '4', 1, 200.0, 1.0),
                                            ('t101b_weg_th2_vorverformung', 2.4725, 0.0001, '3', 1, 30.0, 0.01),
                                            ('t101c_weg_th2_pendelstuetze', 1.9993, 0.0001, '2', 1, 15.0, 0.01),
                                            ('t101d_weg_th2_temperatur', 18.16244, 0.01, '2', 2, 14.0, 0.01)):
    PRUEFUNGEN.append((_m, 'Zielverschiebung erreicht: λ', _lam, _tol, lambda z: weg_ergebnis(z, _K2_101, _ZIEL)))
    PRUEFUNGEN.append((_m, 'Kontrollverschiebung K2 [mm]', _u, 0.006, lambda z, k=_kn, sp=_sp: wert(z, 'Knotenverformungen', k, sp, _K2_101)))
    PRUEFUNGEN.append((_m, 'kraftgesteuert mit demselben λ [mm]', _u, _tol_u, lambda z, k=_kn, sp=_sp: wert(z, 'Knotenverformungen', k, sp, _K3_101)))
PRUEFUNGEN.append(('t101a_weg_th2_kragstuetze', 'Einspannmoment am Ziel [kNm]', -30.919, 0.006, lambda z: wert(z, 'Lagerreaktionen', '1', 3, _K2_101)))
for _nr, _lam in ((11, 0.78283), (21, 0.51928), (31, 0.91387)):
    PRUEFUNGEN.append(('t101e_weg_th2_zyklisch', f'λ in Schritt {_nr}', _lam, 0.0001, lambda z, n=_nr: schritt_lambda(z, _K2_101, n)))

# T102: Timoshenko-Stab nach Th. II. O. mit n Elementen, Sollwerte aus doku/theorie/sympy/rubin_kontrolle.py (Handbuch 11.6)
def moment102(zeilen):
    t = tabelle(ab_ueberschrift(zeilen, '## Kombination 1'), 'Stabendkräfte')
    return zahl([r for r in t if r[0].strip() in ('2', '2.1')][0][3])


for _n, _w, _mom in ((1, 19.6860, -30.5759), (2, 19.9795, -30.8975), (4, 20.0008, -30.9209)):
    PRUEFUNGEN.append((f't102a{_n}_rubin_kragstuetze', f'{_n} Elemente: u Kopf [mm]', _w, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 1)))
    PRUEFUNGEN.append((f't102a{_n}_rubin_kragstuetze', f'{_n} Elemente: M Fuß [kNm]', _mom, 0.0051, lambda z: wert(z, 'Lagerreaktionen', '1', 3)))
for _n, _w, _mom in ((2, 3.3407, 41.0051), (4, 3.3194, 40.6614), (8, 3.3176, 40.6321)):
    PRUEFUNGEN.append((f't102b{_n}_rubin_gebettet', f'{_n} Elemente: w Feldmitte [mm]', _w, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 2)))
    PRUEFUNGEN.append((f't102b{_n}_rubin_gebettet', f'{_n} Elemente: M Feldmitte [kNm]', _mom, 0.0051, moment102))

# T103: Turm mit veränderlichem Querschnitt, Sollwerte aus Rubin, Bautechnik 76 (1999), H. 4, Tabelle 1, 7.2 und 7.3.
# Die Abweichung durch die abgestuften Querschnitte fällt mit 1/n²: u am Kopf 0,39 mm bei n = 30, 1,54 mm bei n = 15
for _m, _n, _tol_u, _tol_M in (('t103a_rubin_turm', 30, 0.45, 35.0), ('t103a2_rubin_turm_grob', 15, 1.6, 115.0)):
    for _x, _u, _mom in ((50, 116.216, -123611.0), (100, 436.039, -41304.0), (150, 899.301, None)):
        _nr = str(_n * _x // 150 + 1)
        PRUEFUNGEN.append((_m, f'u bei x = {_x} m [mm]', _u, _tol_u, lambda z, k=_nr: wert(z, 'Knotenverformungen', k, 1)))
        if _mom is not None:
            PRUEFUNGEN.append((_m, f'M bei x = {_x} m [kNm]', _mom, _tol_M, lambda z, k=_nr: wert(z, 'Stabendkräfte', k, 3)))
    PRUEFUNGEN.append((_m, 'M am Fuß [kNm]', -237406.0, _tol_M, lambda z: wert(z, 'Stabendkräfte', '1', 3)))
    PRUEFUNGEN.append((_m, 'Längsverschiebung am Kopf [mm]', 33.558, 0.006, lambda z, k=str(_n + 1): wert(z, 'Knotenverformungen', k, 2)))
    PRUEFUNGEN.append((_m, 'Verdrehung am Kopf [mrad]', -10.242, 0.02, lambda z, k=str(_n + 1): wert(z, 'Knotenverformungen', k, 3)))
    PRUEFUNGEN.append((_m, 'Verzweigungslastfaktor', 6.5977, 0.02, lambda z: alpha_cr(z)[0]))
PRUEFUNGEN.append(('t103b_rubin_turm_eigenfrequenz', 'Periode mit Th. II. O. [s]', 4.4813, 0.006, lambda z: eigenwert_spalte(z, 1, 'Periode [s]')))

# T104: Rubin-Stab mit einem Element je Stab (V3.25.0). a), b) Sollwerte aus doku/theorie/sympy/rubin_kontrolle.py, c), d), d2), e) alle
# Schnittgrößentabellen gegen das zweite Modell, f) Einfeldträger mit Zug: M = q/k² (1 - 1/cosh(kL/2)), k² = N/EI
def teil_anfang104(laenge, n, t):
    """Anfang des Teils t (ab 0) von n Teilen; laenge = Stablänge oder Liste der Abschnitte zwischen festen Punkten (Einzellast, Bewehrung)"""
    if not isinstance(laenge, list): return laenge * t / n
    for ziel in range(1, n + 1):           # wie stab_teilen in cad_netz.ts
        teile = [math.ceil(a * ziel / sum(laenge) - 1e-6) for a in laenge]
        if sum(teile) == n: break
    xs = [0.0]
    for a, k in zip(laenge, teile): xs += [xs[-1] + a * (i + 1) / k for i in range(k)]
    return xs[t]


def verlauf104(name, laengen):
    """{(Lastfall bzw. Kombination, Stab): [(x, [N, V, M, u, w, phi])]}, Teile eines Stabes aneinandergehängt"""
    erg, abschnitt, stab, teil, n_teile = {}, '', None, 0, {}
    for z in lies(name, ORDNER[0]) or []:
        if z.startswith('## Umhüllende'): break
        m = re.match(r'## Element (\d+)(?:\.(\d+))?\s*$', z)
        if m:
            stab, teil = m.group(1), int(m.group(2) or 1)
            n_teile[stab] = max(teil, n_teile.get(stab, 1))
        elif z.startswith('##'):
            stab = None
            if re.match(r'## (Kombination|Lastfall) \d+$', z): abschnitt = z
        elif stab and z.strip() and not z.startswith('x '):
            w = [zahl(r) for r in z.split('\t')[:7]]
            erg.setdefault((abschnitt, stab), []).append((teil - 1, w[0], w[1:]))
    return {k: [(teil_anfang104(laengen[k[1]], n_teile[k[1]], t) + x, w) for t, x, w in l] for k, l in erg.items()}


def abweichung104(name, vergleich, laengen, spalten, gleich=0.006):
    """größte Abweichung an gemeinsamen Stellen (x bis auf gleich); an Sprungstellen zählt der bessere Wert"""
    a, b = verlauf104(name, laengen), verlauf104(vergleich, laengen)
    groesste, anzahl = 0.0, 0
    for k in a:
        for x, w in a[k]:
            stellen = [v for y, v in b[k] if abs(y - x) < gleich]
            if not stellen: continue
            anzahl += 1
            groesste = max(groesste, *[min(abs(w[i] - v[i]) for v in stellen) for i in spalten])
    return groesste if anzahl >= 8 else float('nan')


PRUEFUNGEN.append(('t104a_rubin_kragstuetze', 'ein Rubin-Stab: u Kopf [mm]', 20.002, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 1)))
PRUEFUNGEN.append(('t104a_rubin_kragstuetze', 'ein Rubin-Stab: M Fuß [kNm]', -30.922, 0.0051, lambda z: wert(z, 'Lagerreaktionen', '1', 3)))
def feldmitte104(z, x, spalte): return zahl([r for r in tabelle(z, None, element='1') if abs(zahl(r[0]) - x) < 1e-6][0][spalte])
for _m, _x, _sp, _text, _soll in (('t104b_rubin_gebettet', 3.0, 5, 'w Feldmitte [mm]', 3.3173), ('t104b_rubin_gebettet', 3.0, 3, 'M Feldmitte [kNm]', 40.6266),
                                  ('t104f_rubin_zug', 4.0, 3, 'M Feldmitte mit Zug [kNm]', 640.0 * (1.0 - 1.0 / math.cosh(math.sqrt(1500.0 / 48000.0) * 4.0))),
                                  ('t104f_rubin_zug', 4.0, 5, 'w Feldmitte mit Zug [mm]', (160.0 - 640.0 * (1.0 - 1.0 / math.cosh(math.sqrt(1500.0 / 48000.0) * 4.0))) / 1.5)):
    PRUEFUNGEN.append((_m, 'ein Rubin-Stab: ' + _text, _soll, 0.0051, lambda z, x=_x, sp=_sp: feldmitte104(z, x, sp)))
_L104, _B104 = {'1': 7.6, '2': 7.6, '3': 8.0}, {'1': 30.0}
for _m, _v, _l, _text, _tol_S, _tol_u in (('t104c_rubin_th1', 't104c_ref_timoshenko_th1', _L104, 'Th. I. O. wie Timoshenko', 0.0101, 0.0011),
                                         ('t104d_rubin_th2', 't104d_ref_timoshenko_th2', _L104, 'Th. II. O. wie 32 Timoshenko-Elemente', 0.0201, 0.01),
                                         ('t104d2_rubin_schief', 't104d2_ref_timoshenko_schief', _L104, 'mit Schiefstellung (nur Rubin zählt den Zug im Riegel)', 0.25, 0.08),
                                         ('t104e8_rubin_bodenstab', 't104e1_rubin_bodenstab', _B104, 'Bodenstab 8 Teile wie ungeteilt', 0.0101, 0.0011)):
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung N, V, M', 0.0, _tol_S, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (0, 1, 2))))
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung u, w, φ', 0.0, _tol_u, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (3, 4, 5))))
PRUEFUNGEN.append(('t104g_rubin_wegsteuerung', 'Zielverschiebung erreicht: λ', 0.78283, 0.0001, lambda z: weg_ergebnis(z, _K2_101, _ZIEL)))
PRUEFUNGEN.append(('t104g_rubin_wegsteuerung', 'kraftgesteuert mit demselben λ [mm]', 20.0, 0.01, lambda z: wert(z, 'Knotenverformungen', '4', 1, _K3_101)))
for _x, _u in ((50, 116.216), (100, 436.039), (150, 899.301)):
    PRUEFUNGEN.append(('t104h_rubin_turm', f'u bei x = {_x} m [mm]', _u, 0.45, lambda z, k=str(_x // 5 + 1): wert(z, 'Knotenverformungen', k, 1)))
PRUEFUNGEN.append(('t104h_rubin_turm', 'M am Fuß [kNm]', -237406.0, 35.0, lambda z: wert(z, 'Stabendkräfte', '1', 3)))
_KNICKT104, _SCHUB104 = 'Die Druckkraft ist größer als die Knicklast des Stabes', 'Die Druckkraft erreicht fast die Schubsteifigkeit GA_s'
for _m, _t, _da in (('t104i_rubin_bewehrung_meldung', 'nur ohne Bewehrung', 0), ('t104i_rubin_bewehrung_meldung', 'Rubin-Stab nur ohne Spannglied', 1),
                    ('t104j_rubin_kriechen_meldung', 'Kriechen und Schwinden gehen nicht beim Rubin-Stab', 1), ('t104k_rubin_bauphase_meldung', 'Rubin-Stab: nicht mit Bauphasen', 1),
                    ('t104l_rubin_dynamik_meldung', 'Rubin-Stab: In der Dynamik nur Eigenfrequenzen und Eigenformen', 1), ('t104m_rubin_schubknicken_meldung', _SCHUB104, 1),
                    ('t104m2_rubin_knickt_im_stab', _KNICKT104, 1), ('t104m3_rubin_kein_knicken', _KNICKT104, 0),
                    ('t104n_rubin_normalkraft_hinweis', 'Die Normalkraft ist im Stab nicht konstant', 0)):         # seit V3.26.0 exakt
    PRUEFUNGEN.append((_m, f'Meldung „{_t}“', float(_da), 0.0, lambda z, t=_t: float(any(t in r for r in z))))

# T105: Knicklasten von Rubin-Stäben mit einem Element je Stab (V3.25.0), geschlossene Lösungen. EI = 48000, L = 6 m, P = 1000 kN
def alpha105(zeilen, n):
    for z in zeilen:
        if 'αcr[Eigenwert 1]' in z:
            w = re.findall(r'=\s*([-\d.,]+|∞)', z)[n - 1]
            return math.inf if w == '∞' else zahl(w)
    return float('nan')


def nullstelle105(f, a, b):
    for _ in range(100):
        m = 0.5 * (a + b)
        if f(a) * f(m) <= 0.0: b = m
        else: a = m
    return a


_NE105 = [n * n * math.pi ** 2 * 48.0 / 36.0 for n in (1, 2, 3)]             # Euler gelenkig, bezogen auf P
_kl = [nullstelle105(lambda x: math.sin(x) - x * math.cos(x), a, a + 3.0) for a in (4.4, 7.6, 10.8)]           # eingespannt – gelenkig: tan x = x
_ke = [2 * math.pi, 2 * nullstelle105(lambda x: math.sin(x) - x * math.cos(x), 4.4, 4.6), 4 * math.pi]       # eingespannt: symmetrisch, antimetrisch
def _tan_schub(a):       # tan(kL) = kL (1 - D/GA_s), k² = g D/EI
    D = 1000.0 * a; x = 6.0 * math.sqrt(D / (1.0 - D / 5.0e4) / 48000.0); return math.sin(x) - x * (1.0 - D / 5.0e4) * math.cos(x)
for _m, _werte in (('t105a1_kragstuetze', [n * n / 4.0 * _NE105[0] for n in (1, 3, 5)]), ('t105a2_gelenkig', _NE105),
                   ('t105a3_eingespannt_gelenkig', [x * x * 48.0 / 36.0 for x in _kl]), ('t105a4_eingespannt', [x * x * 48.0 / 36.0 for x in _ke]),
                   ('t105a5_gelenkig_schub', [n / (1.0 + n / 50.0) for n in _NE105]), ('t105a6_eingespannt_gelenkig_schub', [nullstelle105(_tan_schub, 12.0, 20.0)]),
                   ('t105a7_gelenkig_bettung', [_NE105[n - 1] + 5.0 / (n * math.pi / 6.0) ** 2 for n in (1, 2, 3)]),
                   ('t105d_doppelter_eigenwert', [_NE105[0] / 4.0, _NE105[0] / 4.0, _NE105[0] / 2.0])):
    for _n, _w in enumerate(_werte):
        PRUEFUNGEN.append((_m, f'α_cr[{_n + 1}]', _w, 0.0051, lambda z, n=_n + 1: alpha105(z, n)))
PRUEFUNGEN.append(('t105e_zug', 'reiner Zug: kein Eigenwert', 1.0, 0.0, lambda z: float(math.isinf(alpha105(z, 1)))))
# gezeichnete Figur: größte Abweichung von der Sollkurve f(x), beide auf den Größtwert 1 bezogen (Vorzeichen frei)
def figur105(z, art, f):
    p = figur_punkte(z, art)[1]
    w = [q[4] - q[2] for q in p]
    m = max(w, key=abs)
    return max(abs(a / m - f(q[0])) for a, q in zip(w, p))


PRUEFUNGEN.append(('t105a4_eingespannt', 'Knickfigur zwischen festen Knoten: (1 − cos 2πx/L)/2, Abweichung', 0.0, 1e-4,
                   lambda z: figur105(z, 'knickfigur', lambda x: 0.5 * (1.0 - math.cos(2.0 * math.pi * x / 6.0)))))
PRUEFUNGEN.append(('t105a2_gelenkig', 'Knickfigur: sin πx/L, Abweichung', 0.0, 1e-4, lambda z: figur105(z, 'knickfigur', lambda x: math.sin(math.pi * x / 6.0))))
PRUEFUNGEN.append(('t105b_schiefstellung_gelenkig', 'Schiefstellung: sin πx/L, Abweichung', 0.0, 1e-4, lambda z: figur105(z, 'schiefstellung', lambda x: math.sin(math.pi * x / 6.0))))
_a105 = _NE105[0] / 4.0
PRUEFUNGEN.append(('t105b_schiefstellung_gelenkig', 'w = w0/(α − 1) in Feldmitte [mm]', 30.0 / (_a105 - 1.0), 0.0011, lambda z: abs(feldmitte104(z, 3.0, 5))))
PRUEFUNGEN.append(('t105b_schiefstellung_gelenkig', 'M = P·w0·α/(α − 1) in Feldmitte [kNm]', 120.0 * _a105 / (_a105 - 1.0), 0.0051, lambda z: abs(feldmitte104(z, 3.0, 3))))
for _m, _v, _l in (('t105b2_ref_30_teile', 't105b2_schiefstellung_schub_bettung', {'1': 6.0}), ('t105c_ref_32_teile', 't105c_rahmen', _L104)):
    PRUEFUNGEN.append((_m, 'mit Schiefstellung, ungeteilt wie geteilt: größte Abweichung N, V, M', 0.0, 0.0201, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (0, 1, 2))))
    PRUEFUNGEN.append((_m, 'ungeteilt wie geteilt: größte Abweichung u, w, φ', 0.0, 0.0021, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (3, 4, 5))))
for _n, _w in enumerate((2.83, 10.65, 25.92)):
    for _m in ('t105c_rahmen', 't105c_ref_32_teile'):
        PRUEFUNGEN.append((_m, f'α_cr[{_n + 1}] ungeteilt und mit 32 Teilen gleich', _w, 0.0001, lambda z, n=_n + 1: alpha105(z, n)))
PRUEFUNGEN.append(('t105f_schubgrenze', 'Hinweis auf das Schubknicken', 1.0, 0.0, lambda z: float(any('99 % der Schubsteifigkeit' in r for r in z))))
PRUEFUNGEN.append(('t104m2_rubin_knickt_im_stab', 'α_cr < 1', 52637.89 / 54000.0, 0.0051, lambda z: alpha105(z, 1)))

# T106: Rubin-Stab mit veränderlicher Normalkraft (V3.26.0), ein Element je Stab. a) Beiwerte q_cr·L³/EI der bekannten Lösungen für
# gleichmäßige Längslast (Kragstütze: 9/4·j² mit der ersten Nullstelle j der Besselfunktion J_-1/3), q = 1000 kN/m
for _m, _beiwert, _tol in (('t106a1_kragstuetze', 7.837347, 0.0051), ('t106a2_gelenkig', 18.568725, 0.0051), ('t106a3_fuss_fest_kopf_gelenkig', 52.500663, 0.0051),
                           ('t106a4_beidseitig_fest', 74.628569, 0.0051), ('t106a1t_64_timoshenko', 7.837347, 0.0051)):
    PRUEFUNGEN.append((_m, 'Knicken unter Längslast: α_cr[1]', _beiwert * 48.0 / 216.0, _tol, lambda z: alpha105(z, 1)))
# N ändert sich um bis zu 900 kN/m: nur Stellen mit gleichem x vergleichen, sonst zählt die Rundung von x (Extremwertzeilen) mit
for _m, _v, _l, _text, _tol_S, _tol_u in (('t106b_ref_30_teile', 't106b_druck_und_zug', {'1': 6.0}, 'Druck und Zug im Stab, ungeteilt wie 30 Teile', 0.0401, 0.0021),
                                         ('t106b2_60_timoshenko', 't106b2_druck', {'1': 6.0}, 'nur Druck, wie 60 Timoshenko-Elemente', 0.06, 0.006),
                                         ('t106c_ref_32_teile', 't106c_rahmen', _L104, 'Rahmen, ungeteilt wie 32 Teile', 0.0201, 0.0021),
                                         ('t106e_ref_26_teile', 't106e_eigengewicht', {'1': 6.5}, 'geneigte Stütze mit Eigengewicht, ungeteilt wie 26 Teile', 0.0201, 0.0021)):
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung N, V, M', 0.0, _tol_S, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (0, 1, 2), 0.0005)))
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung u, w, φ', 0.0, _tol_u, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (3, 4, 5), 0.0005)))
def gleich106(z, vergleich, n):
    """α_cr[n] minus α_cr[n] des Vergleichsmodells"""
    return alpha105(z, n) - alpha105(lies(vergleich, ORDNER[0]) or [], n)
for _m, _v in (('t106b_ref_30_teile', 't106b_druck_und_zug'), ('t106c_ref_32_teile', 't106c_rahmen')):
    for _n in (1, 2, 3): PRUEFUNGEN.append((_m, f'α_cr[{_n}] ungeteilt und geteilt gleich', 0.0, 0.0101, lambda z, v=_v, n=_n: gleich106(z, v, n)))
PRUEFUNGEN.append(('t106e_ref_26_teile', 'α_cr[1] ungeteilt und geteilt gleich', 0.0, 0.0101, lambda z: gleich106(z, 't106e_eigengewicht', 1)))
PRUEFUNGEN.append(('t106d_wegsteuerung_laengslast', 'Zielverschiebung erreicht: λ', 0.96886, 0.0001, lambda z: weg_ergebnis(z, _K2_101, _ZIEL)))
PRUEFUNGEN.append(('t106d_wegsteuerung_laengslast', 'kraftgesteuert mit demselben λ [mm]', 20.0, 0.01, lambda z: wert(z, 'Knotenverformungen', '2', 1, _K3_101)))

# T107: Rubin-Stab, Eigenfrequenzen ohne Elementteilung (V3.27.0), EI = 48000, EA = 3,6e6, μ = 0,3 t/m, L = 6 m. Geschlossene Lösungen,
# dazwischen immer die Längsschwingung (ein Ende frei): f = (2n − 1)/(4L)·√(EA/μ)
_EI107, _MU107, _J107, _S107 = 48000.0, 0.3, 25.0 * 1.6e-3 / 10.0, 1.0 / 5.0e4
_laengs107 = [(2 * n - 1) / 24.0 * math.sqrt(3.6e6 / _MU107) for n in (1, 2)]
def _biegung107(kL): return [(x / 6.0) ** 2 * math.sqrt(_EI107 / _MU107) / (2.0 * math.pi) for x in kL]
def _gelenkig107(P=0.0, k0=0.0):
    k = [n * math.pi / 6.0 for n in range(1, 6)]
    return [math.sqrt((_EI107 * x ** 4 - P * x * x + k0) / _MU107) / (2.0 * math.pi) for x in k]
def _timoshenko107(n):      # k⁴ − ω²(μ/GA_s + J/EI)k² − ω²·μ/EI·(1 − ω²·J/GA_s) = 0, kleinere Wurzel
    k = n * math.pi / 6.0
    a = _MU107 * _J107 * _S107 / _EI107; b = (_MU107 * _S107 + _J107 / _EI107) * k * k + _MU107 / _EI107
    return math.sqrt((b - math.sqrt(b * b - 4.0 * a * k ** 4)) / (2.0 * a)) / (2.0 * math.pi)
_kr107 = [nullstelle105(lambda x: math.cos(x) + 1.0 / math.cosh(x), a, a + 2.0) for a in (1.0, 4.0, 7.0, 10.0)]        # Kragarm
_fest107 = [nullstelle105(lambda x: math.cos(x) - 1.0 / math.cosh(x), a, a + 2.0) for a in (4.0, 7.0, 10.0, 13.5)]    # beidseitig eingespannt
for _m, _werte in (('t107a1_gelenkig', _gelenkig107()), ('t107a2_kragarm', _biegung107(_kr107)), ('t107a3_eingespannt', _biegung107(_fest107)),
                   ('t107a4_gelenkig_schub_drehmasse', [_timoshenko107(n) for n in range(1, 6)]), ('t107a5_gelenkig_druck', _gelenkig107(P=8000.0)),
                   ('t107a6_gelenkig_zug_bettung', _gelenkig107(P=-8000.0, k0=5000.0))):
    for _n, _w in enumerate(sorted(_werte + _laengs107)[:5]):
        PRUEFUNGEN.append((_m, f'Frequenz {_n + 1} [Hz], ein Element', _w, 0.0051, lambda z, n=_n: frequenzen(z)[n]))
    PRUEFUNGEN.append((_m, 'Längsschwingung: M*x = 8/π² [%]', 800.0 / math.pi ** 2, 0.0051,
                       lambda z, n=sorted(_werte + _laengs107).index(_laengs107[0]) + 1: eigenwert_spalte(z, n, 'M*x [%]')))
PRUEFUNGEN.append(('t107a1_gelenkig', 'M*z = 8/π² [%]', 800.0 / math.pi ** 2, 0.0051, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')))
PRUEFUNGEN.append(('t107a1_gelenkig', 'Normierung auf 1 zwischen den Knoten: m = μL/2 [t]', 0.9, 0.0001, lambda z: eigenwert_spalte(z, 1, 'mn')))
PRUEFUNGEN.append(('t107a1_gelenkig', 'Normierung auf 1 zwischen den Knoten: Γz = 4/π', 4.0 / math.pi, 0.0001, lambda z: eigenwert_spalte(z, 1, 'Γz')))
PRUEFUNGEN.append(('t107a2_kragarm', 'M*z der ersten Eigenform [%]', 61.31, 0.0051, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')))
PRUEFUNGEN.append(('t107a3_eingespannt', 'M*z der ersten Eigenform [%]', 69.03, 0.0051, lambda z: eigenwert_spalte(z, 1, 'M*z [%]')))
PRUEFUNGEN.append(('t107a3_eingespannt', 'Biegeform ohne Längsanteil: Γx', 0.0, 0.0, lambda z: eigenwert_spalte(z, 1, 'Γx')))
def _figur107(z, n, f):     # gezeichnete Eigenform gegen f(x), beide auf den Größtwert 1 bezogen (Vorzeichen frei)
    p = _efg(z, n)
    m = max((q[2] for q in p), key=abs)
    return max(abs(q[2] / m - f(q[0])) for q in p)
PRUEFUNGEN.append(('t107a1_gelenkig', 'gezeichnete Eigenform 1: sin πx/L, Abweichung', 0.0, 1e-6, lambda z: _figur107(z, 1, lambda x: math.sin(math.pi * x / 6.0))))
def _form107(x):            # beidseitig eingespannt, erste Eigenform, Größtwert in der Mitte
    b = _fest107[0]; s = (math.cosh(b) - math.cos(b)) / (math.sinh(b) - math.sin(b))
    phi = lambda t: math.cosh(b * t) - math.cos(b * t) - s * (math.sinh(b * t) - math.sin(b * t))
    return phi(x / 6.0) / phi(0.5)
PRUEFUNGEN.append(('t107a3_eingespannt', 'gezeichnete Eigenform 1 zwischen festen Knoten, Abweichung', 0.0, 1e-6, lambda z: _figur107(z, 1, _form107)))
def _gleich107(z, vergleich, spalte, anzahl):
    """größte Abweichung der Beträge in einer Spalte der Eigenwerttabelle vom Vergleichsmodell"""
    v = lies(vergleich, ORDNER[0]) or []
    return max(abs(abs(eigenwert_spalte(z, n, spalte)) - abs(eigenwert_spalte(v, n, spalte))) for n in range(1, anzahl + 1))
for _m, _v, _nr, _text, _tole in (('t107b_ref_32_teile', 't107b_rahmen', 8, 'Rahmen, ungeteilt wie 32 Teile', (0.0001, 0.0002, 0.0002, 0.0101)),
                                  ('t107b_ref_64_timoshenko', 't107b_rahmen', 8, 'Rahmen, ungeteilt wie 64 Timoshenko-Elemente', (0.0351, 0.02, 0.02, 0.15)),
                                  ('t107c_ref_64_timoshenko', 't107c_laengslast', 4, 'Längslast, ungeteilt wie 64 Timoshenko-Elemente', (0.0101, 0.0002, 0.0002, 0.0101))):
    for _spalte, _tol in zip(('Frequenz [Hz]', 'Γx', 'Γz', 'ΣM*x [%]'), _tole):
        PRUEFUNGEN.append((_m, f'{_text}: größte Abweichung {_spalte}', 0.0, _tol, lambda z, v=_v, s=_spalte, n=_nr: _gleich107(z, v, s, n)))
for _n, _w in enumerate((_kr107[0], _kr107[0], _kr107[1], _kr107[1])):
    PRUEFUNGEN.append(('t107d_doppelter_eigenwert', f'Frequenz {_n + 1} [Hz]', _biegung107([_w])[0], 0.0051, lambda z, n=_n: frequenzen(z)[n]))
for _n, _w in ((2, 61.31), (4, 80.14)):
    PRUEFUNGEN.append(('t107d_doppelter_eigenwert', f'ΣM*x bis zur Eigenform {_n} wie eine Stütze [%]', _w, 0.0051, lambda z, n=_n: eigenwert_spalte(z, n, 'ΣM*x [%]')))
PRUEFUNGEN.append(('t107e_masselos_kopfmasse', 'f = √(3EI/(L³·m))/2π [Hz]', math.sqrt(3.0 * _EI107 / 216.0 / 10.0) / (2.0 * math.pi), 0.0051, lambda z: frequenzen(z)[0]))
PRUEFUNGEN.append(('t107e_masselos_kopfmasse', 'f = √(EA/(L·m))/2π [Hz]', math.sqrt(3.6e6 / 6.0 / 10.0) / (2.0 * math.pi), 0.0051, lambda z: frequenzen(z)[1]))
PRUEFUNGEN.append(('t107e_masselos_kopfmasse', 'masselos: nur zwei Eigenwerte', 2.0, 0.0, anzahl_eigenwerte))
PRUEFUNGEN.append(('t107f_instabil_im_stab', 'Druck über der Knicklast zwischen den Knoten: Meldung', 1.0, 0.0,
                   lambda z: float(any('ist das System instabil' in r for r in z))))

# T108: Rubin-Stab mit Voute (V4.0.0). a) b und h im gleichen Verhältnis: EI ~ z⁴ mit z = Abstand zur gedachten Spitze, M = z·sin(K/z + φ).
# Gelenkig: P = n²·π²·EI_a·r²/L² mit r = h_e/h_a, Kragstütze mit r = 1/2: tan s = −s, P = EI_a·K²/z_a⁴ mit K = 12·s, z_a = 12 m
for _n in (1, 2, 3):
    PRUEFUNGEN.append(('t108a1_gelenkig', f'α_cr[{_n}] = n²·π²·EI_a·r²/(L²·P)', (_n * math.pi / 6.0 * 0.5) ** 2 * 48000.0 / 100.0, 0.0051, lambda z, n=_n: alpha105(z, n)))
    PRUEFUNGEN.append(('t108a3_gelenkig_1_zu_10', f'α_cr[{_n}], Höhe und Breite 1:10', (_n * math.pi / 6.0 * 10.0) ** 2 * 4.8 / 10.0, 0.0051, lambda z, n=_n: alpha105(z, n)))
    _s108 = nullstelle105(lambda s: math.sin(s) + s * math.cos(s), (_n - 0.5) * math.pi, _n * math.pi)
    PRUEFUNGEN.append(('t108a2_kragstuetze', f'α_cr[{_n}] aus tan s = −s', 48000.0 * (12.0 * _s108) ** 2 / 12.0 ** 4 / 100.0, 0.0051, lambda z, n=_n: alpha105(z, n)))


def kragarm108(lf, x_ziel, form=None):
    """[N, M, u, w, β] lokal bei x_ziel aus zwei Integralen über N/EA und −M/EI (unabhängig vom Programm), Einheiten wie in der Ausgabe"""
    L, co, si, E = 5.0, 0.8, -0.6, 3.0e7
    b = lambda x: 0.3 - 0.1 * x / L
    h = lambda x: 0.6 - 0.35 * x / L
    fl = lambda x: b(x) * h(x)
    tm = lambda x: b(x) * h(x) ** 3 / 12.0
    alpha, wichte = 1.0e-5, 25.0
    if form:                                                        # t119: Querschnitt aus querschnitt119
        E, alpha, wichte = 2.1e8, 1.2e-5, 78.5
        fl = lambda x: querschnitt119(form, x / L)[0]
        tm = lambda x: querschnitt119(form, x / L)[1]
        h = lambda x: querschnitt119(form, x / L)[2]
    pa, pe = {1: (wichte * fl(0.0), wichte * fl(L)), 3: (12.0, 4.0)}.get(lf, (0.0, 0.0))
    Fx, Fz = (10.0, 20.0) if lf == 2 else (0.0, 0.0)
    To, Tu = {4: (5.0, 25.0), 5: (20.0, 20.0)}.get(lf, (0.0, 0.0))
    def kraefte(x):
        l, p1 = L - x, pa + (pe - pa) * x / L
        P = 0.5 * (p1 + pe) * l                                     # Last rechts von x und ihr Moment um x
        MP = p1 * l * l / 2.0 + (pe - p1) * l * l / 3.0
        return co * Fx + si * (Fz + P), -(co * Fz - si * Fx) * l - co * MP
    n = 2000; dx = x_ziel / n; u = w = beta = 0.0
    for i in range(n):
        x = (i + 0.5) * dx
        N, M = kraefte(x)
        kr = -M / (E * tm(x)) - alpha * (Tu - To) / h(x)
        u += (N / (E * fl(x)) + alpha * 0.5 * (To + Tu)) * dx
        w += beta * dx + 0.5 * kr * dx * dx
        beta += kr * dx
    N, M = kraefte(x_ziel)
    return [N, M, 1000.0 * u, 1000.0 * w, 1000.0 * beta]


def stelle108(z, lf, x, spalte):
    t = tabelle(ab_ueberschrift(z, f'## Lastfall {lf}'), None, element='1')
    return zahl([r for r in t if abs(zahl(r[0]) - x) < 1e-6][0][spalte])


for _lf in (1, 2, 3, 4, 5):
    for _x in (2.5, 5.0):
        _soll = kragarm108(_lf, _x)
        for _i, (_sp, _text, _tol) in enumerate(((1, 'N [kN]', 0.0051), (3, 'M [kNm]', 0.0051), (4, 'u [mm]', 0.00061), (5, 'w [mm]', 0.00061), (6, 'β [mrad]', 0.00061))):
            PRUEFUNGEN.append(('t108b_kragarm_th1', f'LF {_lf}, x = {_x}: {_text}', _soll[_i], _tol, lambda z, lf=_lf, x=_x, sp=_sp: stelle108(z, lf, x, sp)))
for _m, _v, _l in (('t108c_ref_24_teile', 't108c_stuetze', {'1': 6.0}), ('t108d_ref_32_teile', 't108d_rahmen', _L104)):
    PRUEFUNGEN.append((_m, 'Voute ungeteilt wie geteilt: größte Abweichung N, V, M', 0.0, 0.0201, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (0, 1, 2), 0.0005)))
    PRUEFUNGEN.append((_m, 'Voute ungeteilt wie geteilt: größte Abweichung u, w, φ', 0.0, 0.0021, lambda z, m=_m, v=_v, l=_l: abweichung104(m, v, l, (3, 4, 5), 0.0005)))
    for _n in (1, 2, 3): PRUEFUNGEN.append((_m, f'α_cr[{_n}] ungeteilt und geteilt gleich', 0.0, 0.0101, lambda z, v=_v, n=_n: gleich106(z, v, n)))
def stelle108c(z, x, spalte):
    """die Einzellast teilt den Stab bei x = 3 m in die Elemente 1.1 und 1.2"""
    t = tabelle(z, None, element='1.1' if x <= 3.0 else '1.2')
    return zahl([r for r in t if abs(zahl(r[0]) - (x if x <= 3.0 else x - 3.0)) < 1e-6][0][spalte])


_ref108 = 't108c2_ref_120_stufen'
for _x, _kn in ((1.5, '31'), (3.0, '61'), (4.5, '91')):
    PRUEFUNGEN.append(('t108c2_stuetze_ohne_schubbettung', f'x = {_x}: w wie 120 abgestufte Timoshenko-Stäbe, Unterschied [mm]', 0.0, 0.011,
                       lambda z, x=_x, k=_kn: stelle108c(z, x, 5) - wert(zwilling(_ref108), 'Knotenverformungen', k, 1)))
    PRUEFUNGEN.append(('t108c2_stuetze_ohne_schubbettung', f'x = {_x}: M wie 120 abgestufte Timoshenko-Stäbe, Unterschied [kNm]', 0.0, 0.03,
                       lambda z, x=_x, k=str(int(_kn) - 1): stelle108c(z, x, 3) - wert(zwilling(_ref108), 'Stabendkräfte', k, 6)))
for _n in (1, 2, 3): PRUEFUNGEN.append(('t108c2_stuetze_ohne_schubbettung', f'α_cr[{_n}] wie 120 abgestufte Stäbe', 0.0, 0.0301, lambda z, n=_n: gleich106(z, _ref108, n)))
# Turm aus Rubin, Bautechnik 1999, mit nur zwei Stäben (Ersatzrechtecke)
for _text, _soll, _tol, _titel, _zeile, _sp in (('w am Kopf [mm]', 899.301, 0.2, 'Knotenverformungen', '3', 1), ('w bei 100 m [mm]', 436.039, 0.15, 'Knotenverformungen', '2', 1),
                                               ('M am Fuß [kNm]', -237406.0, 20.0, 'Stabendkräfte', '1', 3), ('M bei 100 m [kNm]', -41304.0, 8.0, 'Stabendkräfte', '2', 3)):
    PRUEFUNGEN.append(('t108e_turm_zwei_staebe', 'Rubin 1999: ' + _text, _soll, _tol, lambda z, t=_titel, k=_zeile, sp=_sp: wert(z, t, k, sp)))
PRUEFUNGEN.append(('t108e_turm_zwei_staebe', 'Rubin 1999: Verzweigungslastfaktor', 6.5977, 0.0101, lambda z: alpha105(z, 1)))
for _m, _t in (('t108f1_kein_rechteck', 'I-Querschnitt, Rohr oder Vollkreis, E gehört nicht dazu'), ('t108f2_anderer_e_modul', 'A und E brauchen gleiche Werte'),
               ('t108f4_fehlt', 'den Querschnitt E am Stabende gibt es nicht'),
               ('t108f5_faktor_20', 'höchstens um den Faktor 20 ändern'), ('t108f6_schubfaktor_hinweis', 'schubstarr, der Schubfaktor wirkt nicht')):
    PRUEFUNGEN.append((_m, 'Meldung „' + _t + '“', 1.0, 0.0, lambda z, t=_t: float(any(t in r for r in z))))
PRUEFUNGEN.append(('t108f7_timoshenko_konstant', 'Querschnitt am Stabende wirkt nur beim Rubin-Stab: w = P·L³/3EI + P·L/GA_s [mm]',
                   10.0 * 216.0 / 3.0 / 48.0 + 10.0 * 6.0 / (3.0e7 / 2.6 * 0.12 * 0.833) * 1000.0, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Lastfall 1')))


# T109: Rubin-Stab mit Voute, Eigenfrequenzen (V4.1.0). Unabhängige Vergleichsrechnung: die Gleichungen des schubstarren Stabes nach
# Runge-Kutta integriert, die Eigenfrequenzen sind die Nullstellen der Determinante der Randbedingungen am Stabende
class Schwingung109:
    def __init__(self, b, h, N=0.0, dreh=False, wichte=25.0, L=6.0, n=300):
        self.dx = L / n; self.N = N; self.w = []
        for i in range(2 * n + 1):
            xi = i / (2.0 * n); bx = b[0] + (b[1] - b[0]) * xi; hx = h[0] + (h[1] - h[0]) * xi
            A = bx * hx; I = A * hx * hx / 12.0
            self.w.append((3.0e7 * I, wichte * A / 10.0, wichte * I / 10.0 if dreh else 0.0, 3.0e7 * A))
    def integriere(self, z, ableitung):
        h = self.dx
        for i in range(0, len(self.w) - 1, 2):
            w0, w1, w2 = self.w[i], self.w[i + 1], self.w[i + 2]
            k1 = ableitung(w0, z)
            k2 = ableitung(w1, [a + 0.5 * h * b for a, b in zip(z, k1)])
            k3 = ableitung(w1, [a + 0.5 * h * b for a, b in zip(z, k2)])
            k4 = ableitung(w2, [a + h * b for a, b in zip(z, k3)])
            z = [a + h / 6.0 * (p + 2.0 * q + 2.0 * r + s) for a, p, q, r, s in zip(z, k1, k2, k3, k4)]
        return z
    def quer(self, f, lager):
        o2 = (2.0 * math.pi * f) ** 2
        frei = {'fest': (2, 3), 'gelenk': (1, 3), 'frei': (0, 1)}      # Unbekannte am Anfang in [w, β, M, T], am Ende dieselben Nullwerte
        def abl(w, z): return [z[1], -z[2] / w[0], z[3] + (o2 * w[2] - self.N) * z[1], -o2 * w[1] * z[0]]
        E = [self.integriere([1.0 if j == k else 0.0 for j in range(4)], abl) for k in frei[lager[0]]]
        i, k = [j for j in range(4) if j not in frei[lager[1]]]
        return E[0][i] * E[1][k] - E[0][k] * E[1][i]
    def laengs(self, f):                                               # Anfang fest, Ende frei: N = 0
        o2 = (2.0 * math.pi * f) ** 2
        return self.integriere([0.0, 1.0], lambda w, z: [z[1] / w[3], -o2 * w[1] * z[0]])[1]
    def frequenzen(self, lager, f_max, schritte=60):
        erg = []
        for g in (lambda f: self.quer(f, lager), self.laengs):
            alt = g(1.0e-3); f_alt = 1.0e-3
            for i in range(1, schritte + 1):
                f = f_max * (i / schritte) ** 2; neu = g(f)
                if alt * neu < 0.0:
                    a, b, ga = f_alt, f, alt
                    for _ in range(34):
                        m = 0.5 * (a + b); gm = g(m)
                        if ga * gm <= 0.0: b = m
                        else: a, ga = m, gm
                    erg.append(0.5 * (a + b))
                f_alt, alt = f, neu
        return sorted(erg)


def masse109(z): return zahl(re.search(r'Gesamtmasse Mx = ([\d.,]+) t', '\n'.join(z)).group(1))


for _m, _b, _h, _N, _dreh, _lager, _fmax, _anz in (('t109a1_kragarm', (0.3, 0.15), (0.4, 0.2), 0.0, False, ('fest', 'frei'), 500.0, 6),
                                                   ('t109a2_gelenkig_druck_drehmasse', (0.2, 0.4), (0.6, 0.25), -3000.0, True, ('gelenk', 'gelenk'), 600.0, 6),
                                                   ('t109a3_eingespannt_gelenkig_1_zu_10', (0.03, 0.3), (0.04, 0.4), 0.0, False, ('fest', 'gelenk'), 800.0, 8)):
    _werte = Schwingung109(_b, _h, _N, _dreh).frequenzen(_lager, _fmax)
    for _n in range(_anz):
        PRUEFUNGEN.append((_m, f'Frequenz {_n + 1} [Hz] wie die Integration nach Runge-Kutta', _werte[_n], 0.0051, lambda z, n=_n: frequenzen(z)[n]))
    PRUEFUNGEN.append((_m, 'Gesamtmasse aus ∫A dx [t]', 2.5 * (_b[0] * _h[0] + (_b[0] + _b[1]) * (_h[0] + _h[1]) + _b[1] * _h[1]), 0.00051, masse109))
# längs, b und h im gleichen Verhältnis: u·z schwingt wie beim konstanten Stab (z = Abstand zur Spitze, hier 12 m am Fuß und 6 m am Kopf): tan y = −y
_y109 = nullstelle105(lambda y: math.sin(y) + y * math.cos(y), 1.7, 3.0)
PRUEFUNGEN.append(('t109a1_kragarm', 'Längsschwingung [Hz] aus tan y = −y', _y109 / 6.0 * math.sqrt(3.0e7 / 2.5) / (2.0 * math.pi), 0.0051,
                   lambda z: min(frequenzen(z)[:6], key=lambda f: abs(f - _y109 / 6.0 * math.sqrt(1.2e7) / (2.0 * math.pi)))))
for _spalte, _tol in (('Frequenz [Hz]', 0.0001), ('Γx', 0.0002), ('Γz', 0.0002), ('ΣM*x [%]', 0.0101)):
    PRUEFUNGEN.append(('t109b_ref_32_teile', f'Rahmen, ungeteilt wie 32 Teile: größte Abweichung {_spalte}', 0.0, _tol, lambda z, s=_spalte: _gleich107(z, 't109b_rahmen', s, 8)))
for _spalte, _tol in (('Frequenz [Hz]', 0.06), ('Γx', 0.002), ('Γz', 0.002), ('ΣM*x [%]', 0.03)):
    PRUEFUNGEN.append(('t109c_ref_120_stufen', f'Stütze, ungeteilt wie 120 abgestufte Stäbe: größte Abweichung {_spalte}', 0.0, _tol, lambda z, s=_spalte: _gleich107(z, 't109c_stuetze', s, 5)))
PRUEFUNGEN.append(('t109d_turm_zwei_staebe', 'Rubin 1999: Periode mit Th. II. O. [s]', 4.4813, 0.006, lambda z: eigenwert_spalte(z, 1, 'Periode [s]')))
def _nachgiebigkeit109(f, n=4000):     # ∫ f(x) dx von 0 bis 6
    return sum(f((i + 0.5) * 6.0 / n) for i in range(n)) * 6.0 / n
_quer109 = _nachgiebigkeit109(lambda x: (6.0 - x) ** 2 / (48000.0 * (1.0 - x / 12.0) ** 4)); _lng109 = _nachgiebigkeit109(lambda x: 1.0 / (3.6e6 * (1.0 - x / 12.0) ** 2))
for _n, _d in enumerate((_quer109, _lng109)):
    PRUEFUNGEN.append(('t109e_masselos_kopfmasse', f'f{_n + 1} = 1/√(m·δ)/2π [Hz]', 1.0 / math.sqrt(10.0 * _d) / (2.0 * math.pi), 0.0051, lambda z, n=_n: frequenzen(z)[n]))
PRUEFUNGEN.append(('t109e_masselos_kopfmasse', 'masselos: nur zwei Eigenwerte', 2.0, 0.0, anzahl_eigenwerte))
PRUEFUNGEN.append(('t109f_instabil_im_stab', 'Druck über der Knicklast zwischen den Knoten: Meldung', 1.0, 0.0,
                   lambda z: float(any('ist das System instabil' in r for r in z))))


# T110: Ausgangszustand und Laststeigerung nach Th. II. O. mit linearen Materialeigenschaften (V4.1.0), Sollwerte wie t101a, t101c und t38c
for _m, _lam, _kn, _u in (('t110a_weg_th2_linear', 0.78283, '4', 20.0), ('t110b_weg_th2_linear_nur_zug', 1.9993, '2', 15.0)):
    PRUEFUNGEN.append((_m, 'Zielverschiebung erreicht: λ', _lam, 0.0001, lambda z: weg_ergebnis(z, _K2_101, _ZIEL)))
    PRUEFUNGEN.append((_m, 'Kontrollverschiebung K2 [mm]', _u, 0.006, lambda z, k=_kn: wert(z, 'Knotenverformungen', k, 1, _K2_101)))
    PRUEFUNGEN.append((_m, 'kraftgesteuert mit demselben λ [mm]', _u, 0.01, lambda z, k=_kn: wert(z, 'Knotenverformungen', k, 1, _K3_101)))
def _ref110(titel, sp, zeile='2'): return wert(zwilling('t110c_ref_eine_kombination'), titel, zeile, sp)
for _ue in (_K2_101, _K3_101):
    PRUEFUNGEN.append(('t110c_rahmen_linear', f'{_ue[3:]}: u Knoten 2 minus Rechnung ohne Laststeigerung [mm]', 0.0, 0.006, lambda z, u=_ue: wert(z, 'Knotenverformungen', '2', 1, u) - _ref110('Knotenverformungen', 1)))
    PRUEFUNGEN.append(('t110c_rahmen_linear', f'{_ue[3:]}: Einspannmoment minus Rechnung ohne Laststeigerung [kNm]', 0.0, 0.006, lambda z, u=_ue: wert(z, 'Lagerreaktionen', '1', 3, u) - _ref110('Lagerreaktionen', 3, '1')))
PRUEFUNGEN.append(('t110c_rahmen_linear', 'λ im letzten Schritt', 5.0, 0.0001, lambda z: schritt_lambda(z, _K2_101, 11)))
PRUEFUNGEN.append(('t110c_rahmen_linear', 'kein Fließgelenk', 0.0, 0.0, lambda z: float(any('fließt' in r for r in z))))
_k110 = math.sqrt(10000.0 / 178200.0)
PRUEFUNGEN.append(('t110d_schicht_schritte', 'Kragstütze: α_cr = π² EI/(4 L² P)', math.pi ** 2 * 178200.0 / 36 / 10000.0, 0.006, lambda z: alpha_cr_k(z, 1)))
PRUEFUNGEN.append(('t110d_schicht_schritte', 'Kragstütze: M Fuß = −H tan(kL)/k [kNm]', -50 * math.tan(3 * _k110) / _k110, 0.01, lambda z: zeile_bei(schnittgroessen(z), 0.0)[3]))
PRUEFUNGEN.append(('t110d_schicht_schritte', 'λ in Schritt 4', 0.5, 0.0001, lambda z: schritt_lambda(z, '## Kombination 1', 4)))


# T111: Neigung und Durchbiegung im Stab bei der Laststeigerung (V4.2.0). Beidseitig eingespannter Druckstab mit Gleichlast,
# von der Mitte aus w = A cos κξ + q ξ²/(2P) + C mit w(L/2) = w'(L/2) = 0
def stab111(q, P):
    EI, L = 48000.0, 6.0; k = math.sqrt(P / EI); u = k * L / 2.0; A = q * L / (2.0 * P * k * math.sin(u))
    neigung = max(abs(-A * k * math.sin(k * x) + q * x / P) for x in (i * L / 4000.0 for i in range(2001)))
    return (A * (1.0 - math.cos(u)) - q * L * L / (8.0 * P)) * 1000.0, neigung
def durchbiegung111(z, nr, ue=_K2_101): return zahl([r for r in tabelle(ab_ueberschrift(z, ue), 'Laststeigerung') if r[0].strip() == str(nr)][0][3])
def neigung111(z): return zahl(re.search(r'([\d,]+) rad in Stab', '\n'.join(ab_ueberschrift(z, _K2_101))).group(1))
for _m, _tol in (('t111a_eingespannt_rubin', 0.0006), ('t111b_eingespannt_timoshenko_8', 0.01)):
    for _nr in (2, 6, 11):
        PRUEFUNGEN.append((_m, f'größte Durchbiegung im Stab, λ = {4 * (_nr - 1)} [mm]', stab111(20.0, 4000.0 * (_nr - 1))[0], _tol, lambda z, n=_nr: durchbiegung111(z, n)))
PRUEFUNGEN.append(('t111c_neigung_zu_gross', 'größte Neigung [rad]', stab111(2000.0, 40000.0)[1], 0.001, neigung111))
_ab111 = next(2.0 * i for i in range(1, 21) if stab111(2000.0, 2000.0 * i)[1] > 0.1)
PRUEFUNGEN.append(('t111c_neigung_zu_gross', 'steiler als 0,1 rad ab λ', _ab111, 0.0, lambda z: zahl(re.search(r'Ab λ = ([\d,]+) ist die Biegelinie steiler', '\n'.join(z)).group(1))))
PRUEFUNGEN.append(('t111d_seilwirkung', 'ohne freien Knoten: w = q·L⁴/(384·EI) [mm]', 2000.0 * 1296.0 / 384.0 / 48.0, 0.001, lambda z: durchbiegung111(z, 5)))
_w111 = 2000.0 * 1296.0 / 384.0 / 48000.0      # w = 16 w0 ξ²(1-ξ)²: ∫ w'² dx = 512/105 · w0²/L
PRUEFUNGEN.append(('t111d_seilwirkung', 'Seilkraft EA/(2L)·∫w\'² dx, Verhältnis', 1.0, 0.04, lambda z: float(re.search(r'Zugkraft von etwa ([\d.]+)', '\n'.join(z)).group(1).replace('.', '')) / (3.6e6 * 512.0 / 105.0 * _w111 ** 2 / 36.0 / 2.0)))
PRUEFUNGEN.append(('t111a_eingespannt_rubin', 'keine Meldung zur Seilwirkung', 0.0, 0.0, lambda z: float(any('Seilwirkung' in r for r in z))))

# T112: Rubin-Stab mit Bewehrung (V4.4.0), Kragstütze 9 m mit H = 10 kN, P = 1000 kN. A_i, I_i mit (n − 1)·A_s, unten bzw. überall
_n112 = 200000.0 / 30000.0 - 1.0
_EI112 = 30.0e6 * (0.0016 + 2.0 * _n112 * 1.0e-3 * 0.15 ** 2)
_EA112 = 30.0e6 * (0.12 + 2.0 * _n112 * 1.0e-3)
def kragstuetze112(a, EI1, EI2, H=10.0, P=1000.0, L=9.0):
    """Kopfverschiebung δ [m]: unten EI1 auf der Länge a, darüber EI2. P·(δ − w) + H·(L − x) = EI·w'' """
    k1, k2, b = math.sqrt(P / EI1), math.sqrt(P / EI2), L - a
    # y = δ − w: unten y = A cos + B sin − H/P·(L − x), oben y = C sin k2(L − x) − H/P·(L − x); y'(0) = 0
    B = -H / P / k1
    c, s = math.cos(k1 * a), math.sin(k1 * a)
    # A c + B s = C sin k2b;  −A k1 s + B k1 c = −C k2 cos k2b
    C = (B * k1 * c + B * k1 * s * s / c) / (k1 * s / c * math.sin(k2 * b) - k2 * math.cos(k2 * b))
    A = (C * math.sin(k2 * b) - B * s) / c
    return A - H / P * L
_d112a, _d112b = kragstuetze112(3.0, _EI112, _EI112), kragstuetze112(3.0, _EI112, 48000.0)
_al112a = math.pi ** 2 * _EI112 / (4.0 * 81.0 * 1000.0)
def _knick112(al):
    k1, k2 = math.sqrt(1000.0 * al / _EI112), math.sqrt(1000.0 * al / 48000.0)
    return k1 * math.sin(3.0 * k1) * math.sin(6.0 * k2) - k2 * math.cos(3.0 * k1) * math.cos(6.0 * k2)
_al112b = nullstelle105(_knick112, 1.0, 2.0)
_L112 = {'1': [3.8, 3.8], '2': [3.0, 4.6], '3': 8.0}
def stahl112(z, x):
    return zahl([r for r in tabelle(ab_ueberschrift(ab_ueberschrift(z, '## Kombination 1'), '## Schichtspannungen σ [N/mm²]'), 'Element 1 ') if r[1].startswith('Stahl')][x][2])
for _m, _d, _al, _kn in (('t112a_rubin_bewehrt', _d112a, _al112a, '2'), ('t112b_rubin_teilweise_bewehrt', _d112b, _al112b, '2'), ('t112c_rubin_bewehrt_nl', _d112a, _al112a, '2')):
    PRUEFUNGEN.append((_m, 'u Kopf mit EI_i [mm]', _d * 1000.0, 0.0051, lambda z, k=_kn: wert(z, 'Knotenverformungen', k, 1)))
    PRUEFUNGEN.append((_m, 'M Fuß = −(H·L + P·u) [kNm]', -(90.0 + 1000.0 * _d), 0.0051, lambda z: wert(z, 'Lagerreaktionen', '1', 3)))
    PRUEFUNGEN.append((_m, 'α_cr', _al, 0.0051, lambda z: alpha105(z, 1)))
PRUEFUNGEN.append(('t112a_rubin_bewehrt', 'Stab bleibt ungeteilt', 1.0, 0.0, lambda z: float(any(r.strip() == '## Element 1' for r in z))))
for _i, _v in ((0, -1.0), (1, 1.0)):       # Moment am Fuß negativ: Zug oben
    PRUEFUNGEN.append(('t112a_rubin_bewehrt', f'σ_s am Fuß, Lage {_i + 1} [N/mm²]', 200.0e3 * (-1000.0 / _EA112 - _v * (90.0 + 1000.0 * _d112a) * 0.15 / _EI112), 0.0051,
                       lambda z, i=_i: stahl112(z, i)))
for _m, _v, _text, _tol_S, _tol_u in (('t112d_rubin_th1', 't112d_ref_timoshenko_th1', 'bewehrt, Th. I. O. wie Timoshenko', 0.0101, 0.0011),
                                     ('t112d_rubin_th2', 't112d_ref_timoshenko_th2', 'bewehrt, Th. II. O. wie 32 Timoshenko-Elemente', 0.0201, 0.01)):
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung N, V, M', 0.0, _tol_S, lambda z, m=_m, v=_v: abweichung104(m, v, _L112, (0, 1, 2))))
    PRUEFUNGEN.append((_m, _text + ': größte Abweichung u, w, φ', 0.0, _tol_u, lambda z, m=_m, v=_v: abweichung104(m, v, _L112, (3, 4, 5))))
_f112 = [(x / 6.0) ** 2 * math.sqrt(_EI112 / _MU107) / (2.0 * math.pi) for x in _kr107] + [n * math.sqrt(_EA112 / _MU107) / 24.0 for n in (1, 3)]
for _n, _w in enumerate(sorted(_f112)[:5]):
    PRUEFUNGEN.append(('t112e_rubin_bewehrt_eigenfrequenz', f'Frequenz {_n + 1} [Hz], Masse aus dem Betonquerschnitt', _w, 0.0051, lambda z, n=_n: frequenzen(z)[n]))
PRUEFUNGEN.append(('t112f_rubin_voute_bewehrung_meldung', 'Meldung „mit veränderlichem Querschnitt nur ohne Bewehrung“', 1.0, 0.0,
                   lambda z: float(any('Rubin-Stab mit veränderlichem Querschnitt nur ohne Bewehrung' in r for r in z))))

# T113: Elementlast Versetzung (V4.5.0), Vorzeichen: rechtes minus linkes Schnittufer in den lokalen Richtungen, w' = −φ
def zeile113(z, ue, element, x):
    """[x, N, V, M, u, w, β] an der Stelle x des Elements im Lastfall bzw. in der Kombination"""
    name = f'## Element {element}'
    for i, r in enumerate(z2 := ab_ueberschrift(z, ue)):
        if r.strip() != name: continue
        for r2 in tabelle(z2[i:], None, element=element):
            if abs(zahl(r2[0]) - x) < 0.006: return [zahl(v) for v in r2[:7]]
    raise ValueError(f'{ue}, Element {element}, x = {x} fehlt')
def _lf113(k): return f'## Lastfall {k}'
def _ko113(k): return f'## Kombination {k}'
_phi113 = 12.0 * 48000.0 / (30.0e6 / 2.6 * 0.12 * 5.0 / 6.0 * 36.0)
for _m, _ue, _e6, _x6, _P in (('t113a1_timoshenko', _lf113, '1.2', 4.0, 0.0), ('t113a2_rubin', _lf113, '1.2', 4.0, 0.0), ('t113a3_bernoulli', _lf113, '1.3', 2.0, 0.0),
                              ('t113a4_schubweich', _lf113, '1.3', 2.0, _phi113), ('t113a5_nichtlinear', _ko113, '1.2', 4.0, 0.0)):
    # Schnitt bei a = 2 m: V = −12 EI Δw/(L³(1+Φ)) bzw. 12 EI Δφ (L/2 − a)/(L³(1+Φ)), M = M_m + V (x − L/2), M_m = −EI Δφ/L
    _V113 = 12.0 * 48000.0 * 0.01 / (216.0 * (1.0 + _P))
    for _nr, _N, _V, _Mm in ((1, -6000.0, 0.0, 0.0), (2, 0.0, -_V113, 0.0), (3, 0.0, _V113, -80.0)):
        for _x, _e, _xe in ((0.0, '1.1', 0.0), (2.0, '1.1', 2.0), (2.0, '1.2', 0.0), (6.0, _e6, _x6)):
            for _sp, _was, _soll in ((1, 'N', _N), (2, 'V', _V), (3, 'M', _Mm + _V * (_x - 3.0))):
                PRUEFUNGEN.append((_m, f'eingespannt, {("Δu", "Δw", "Δφ")[_nr - 1]}: {_was} bei x = {_x:.0f}, Element {_e}', _soll, 0.0051, lambda z, u=_ue(_nr), e=_e, x=_xe, s=_sp: zeile113(z, u, e, x)[s]))
for _nr, _sp, _soll in ((1, 4, 10.0), (2, 5, 10.0), (3, 6, -10.0)):      # β = −φ
    for _m, _ue in (('t113a1_timoshenko', _lf113), ('t113a2_rubin', _lf113), ('t113a5_nichtlinear', _ko113)):
        PRUEFUNGEN.append((_m, f'Sprung der Verformung am Schnitt, {("Δu [mm]", "Δw [mm]", "β [mrad]")[_nr - 1]}', _soll, 0.0011,
                           lambda z, u=_ue(_nr), s=_sp: zeile113(z, u, '1.2', 0.0)[s] - zeile113(z, u, '1.1', 2.0)[s]))
PRUEFUNGEN.append(('t113a5_nichtlinear', 'Laststeigerung bis λ = 1: M am Anfang wie in einem Schritt', 0.0, 0.0051, lambda z: zeile113(z, _ko113(4), '1.1', 0.0)[3] - zeile113(z, _ko113(3), '1.1', 0.0)[3]))
for _nr, _e, _x, _sp, _soll, _t in ((1, '1.2', 0.0, 4, 10.0, 'Δu: rechter Teil verschoben'), (2, '1.1', 2.0, 5, -10.0 / 3.0, 'Δw: w links'), (2, '1.2', 0.0, 5, 20.0 / 3.0, 'Δw: w rechts'),
                                    (3, '1.1', 2.0, 5, 40.0 / 3.0, 'Δφ: Spitze nach unten, links'), (3, '1.2', 0.0, 5, 40.0 / 3.0, 'Δφ: Spitze nach unten, rechts')):
    PRUEFUNGEN.append(('t113b_einfeldtraeger', _t + ' [mm]', _soll, 0.0011, lambda z, n=_nr, e=_e, x=_x, s=_sp: zeile113(z, _lf113(n), e, x)[s]))
for _nr in (1, 2, 3):
    PRUEFUNGEN.append(('t113b_einfeldtraeger', f'Lastfall {_nr}: keine Schnittgrößen', 0.0, 0.0051, lambda z, n=_nr: max(abs(v) for e, x in (('1.1', 0.0), ('1.1', 2.0), ('1.2', 4.0)) for v in zeile113(z, _lf113(n), e, x)[1:4])))
PRUEFUNGEN.append(('t113c_versetzung', 'N wie beim Spannschloss Δs = −Δu [kN]', 0.0, 0.0, lambda z: zeile113(z, _lf113(1), '1.1', 0.0)[1] - zeile113(zwilling('t113c_ref_spannschloss'), _lf113(1), '1', 0.0)[1]))
for _m in ('t113d1_enden_timoshenko', 't113d2_enden_rubin'):
    for _nr, _t in ((1, 'Stabanfang'), (3, 'Stabende')):
        PRUEFUNGEN.append((_m, f'Versetzung am {_t} wie Knotenverformung: größte Abweichung N, V, M, u, w, β', 0.0, 0.0011,
                           lambda z, n=_nr: max(abs(p - q) for x in (0.0, 3.0, 6.0) for p, q in zip(zeile113(z, _lf113(n), '1', x), zeile113(z, _lf113(n + 1), '1', x)))))
        PRUEFUNGEN.append((_m, f'Versetzung am {_t}: N ist nicht null', 600.0, 0.0051, lambda z, n=_nr: abs(zeile113(z, _lf113(n), '1', 0.0)[1])))
# Betti: Schnittgröße S_r aus der Last 1000 kN = Weg am Lastangriffspunkt aus dem Sprung 10 mm bzw. mrad, S_r = 100·w [mm]
for _m, _er, _xr, _es, _xs, _tol in (('t113e1_betti_rahmen', '1.1', 1.5, '2.1', 3.4, 0.06), ('t113e2_betti_rahmen_rubin', '1.1', 1.5, '2.1', 3.4, 0.06), ('t113e3_betti_rahmen_bernoulli', '1.1', 1.5, '2.1', 3.4, 0.06)):
    for _nr, _sp, _was in ((2, 1, 'N'), (3, 2, 'V'), (4, 3, 'M')):
        PRUEFUNGEN.append((_m, f'Satz von Betti: {_was} am Schnitt minus Weg an der Last', 0.0, _tol, lambda z, n=_nr, s=_sp, a=(_er, _xr, _es, _xs): zeile113(z, _lf113(1), a[0], a[1])[s] - 100.0 * zeile113(z, _lf113(n), a[2], a[3])[5]))
        PRUEFUNGEN.append((_m, f'Satz von Betti: {_was} am Schnitt ist nicht null', 1.0, 0.0, lambda z, s=_sp, a=(_er, _xr): float(abs(zeile113(z, _lf113(1), a[0], a[1])[s]) > 5.0)))
for _m in ('t113e4_betti_rubin_bettung', 't113e5_betti_rubin_voute'):        # Last längs und quer, darum Summe u + w
    for _nr, _sp, _was in ((2, 1, 'N'), (3, 2, 'V'), (4, 3, 'M')):
        PRUEFUNGEN.append((_m, f'Satz von Betti: {_was} am Schnitt minus Weg an der Last', 0.0, 0.11,
                           lambda z, n=_nr, s=_sp: zeile113(z, _lf113(1), '1.1', 2.0)[s] - 100.0 * sum(zeile113(z, _lf113(n), '1.2', 2.0)[4:6])))
_k113 = math.sqrt(5000.0 / 48000.0); _w113 = 10.0 / (2.0 * _k113) * math.tan(3.0 * _k113)
for _m, _e, _x, _tol in (('t113f1_th2_rubin', '1.1', 3.0, 0.0011), ('t113f2_th2_timoshenko', '1.8', 0.38, 0.05), ('t113f3_th2_bernoulli', '1.4', 0.75, 0.01)):
    for _nr, _f in ((1, 1.0), (2, -0.5)):
        PRUEFUNGEN.append((_m, f'Th. II. O. K{_nr}: w = Δφ/(2k)·tan(kL/2) [mm]', _f * _w113, _tol, lambda z, n=_nr, e=_e, x=_x: zeile113(z, _ko113(n), e, x)[5]))
        PRUEFUNGEN.append((_m, f'Th. II. O. K{_nr}: M = P·w [kNm]', 5.0 * _f * _w113, 5.0 * _tol + 0.005, lambda z, n=_nr, e=_e, x=_x: zeile113(z, _ko113(n), e, x)[3]))
    PRUEFUNGEN.append((_m, 'α_cr = π² EI/(L² P), der Knick ändert nichts', math.pi ** 2 * 48000.0 / 36.0 / 5000.0, 0.006, lambda z: alpha105(z, 1)))
PRUEFUNGEN.append(('t113g_fachwerkstab', 'N = −EA·Δu/L [kN]', -6000.0, 0.0051, lambda z: zeile113(z, _lf113(1), '1', 0.0)[1]))
PRUEFUNGEN.append(('t113h_gelenk_hinweis', 'Knick im Gelenk: keine Schnittgrößen', 0.0, 0.0051, lambda z: max(abs(v) for x in (0.0, 6.0) for v in zeile113(z, _lf113(1), '1', x)[1:4])))
for _m, _text in (('t113h_gelenk_hinweis', 'an der Stelle der Unstetigkeit Δφ ist ein Gelenk'), ('t113i1_meldung_dw_th2', 'Unstetigkeit Δw nur nach Theorie I. Ordnung'),
                  ('t113i2_meldung_stelle', 'Stelle der Unstetigkeit x=7 liegt nicht'), ('t113i3_meldung_fachwerkstab', 'beim Fachwerkstab gibt es nur die Unstetigkeit Δu'),
                  ('t113i4_meldung_schichtenstab', 'Unstetigkeit nicht bei Schichtenstäben'), ('t113i5_meldung_bauphase', 'Unstetigkeit nicht mit Bauphasen'),
                  ('t113i6_meldung_kriechen', 'Unstetigkeit nicht mit Kriechen und Schwinden'), ('t113i7_meldung_zeitverlauf', 'enthält eine Unstetigkeit, sie geht nur in der Statik')):
    PRUEFUNGEN.append((_m, f'Meldung „{_text}“', 1.0, 0.0, lambda z, t=_text: float(any(t in r for r in z))))


# T114: Einflusslinien (V4.6.0). Zu jedem System gehört ein Zwilling mit gewöhnlicher Statik und Lasten von 1000 kN: η·1000 = Größe
def modell114(name): return json.load(open(os.path.join(HIER, 'modelle', name + '.d2beam'), encoding='utf-8'))
def linie114(z, nr):
    """Zeilen [Stab, x, η vertikal, η horizontal, η senkrecht] und die Größtwerte [max η, Stab, x, min η, Stab, x] der Einflusslinie nr (ab 0, Reihenfolge der App)"""
    start = [i for i, r in enumerate(z) if r.startswith('## Einflusslinie ')][nr]
    werte, extrem, art = [], [], ''
    for r in z[start + 1:]:
        if r.startswith('## Einflusslinie '): break
        t = r.split('\t')
        if t[0] == 'Last' and t[1].startswith('max'): art = 'extrem'
        elif t[0] in ('Last', 'Nr.'): art = ''                       # Auswertung und Laststellungen (V4.7.0)
        elif len(t) > 2 and t[1].startswith('x'):
            art = 'werte'; spalte = {r: i for i, s in enumerate(t) for r in ('vertikal', 'horizontal', 'senkrecht') if r in s}
            if 'vertikal' not in spalte: spalte['vertikal'] = 2       # nur eine Spalte: alle Stäbe waagerecht, horizontal null
            spalte.setdefault('senkrecht', spalte['vertikal'])
        elif len(t) < 3 or art == '': continue
        elif art == 'extrem': extrem.append([zahl(v) for v in t[1:]])
        else: werte.append([t[0], zahl(t[1])] + [zahl(t[spalte[r]]) if r in spalte else 0.0 for r in ('vertikal', 'horizontal', 'senkrecht')])
    return werte, extrem
def eta114(z, nr, stab, x, art='v'):
    """Ordinate, an einem Sprung die letzte (rechtes Ufer)"""
    gefunden = [w for w in linie114(z, nr)[0] if w[0] == str(stab) and abs(w[1] - x) < 0.0011]
    if not gefunden: raise ValueError(f'Linie {nr}, Stab {stab}, x = {x} fehlt')
    return gefunden[-1][2 + 'vhs'.index(art)]
def statik114(name, d, linie, lf):
    """gesuchte Größe im Zwilling, Lastfall lf"""
    z, nt = zwilling(name + '_last'), d['apptest']['einfluss']['nt']
    if len(linie) == 2: return wert(z, 'Lagerreaktionen', str(linie[0]), linie[1] + 1, f'## Lastfall {lf}')
    st = [e for e in d['elements'] if e['className'] == 'TCAD_Stab'][linie[0] - 1]
    a, b = (d['cadNodes'][st[i]] for i in ('index1', 'index2'))
    dl = (math.hypot(b['x'] - a['x'], b['z'] - a['z']) - st['aL'] - st['aR']) / nt
    k = max(1, round(linie[2] / dl))                             # Element, das an der Stelle endet
    element = f'{linie[0]}.{k}' if nt > 1 else str(linie[0])
    if st.get('k_1', 0) and linie[1] == 'V': return wert(z, 'Stabendkräfte', element, 5, f'## Lastfall {lf}')     # V + V_G
    return zeile113(z, _lf113(lf), element, 0.0 if linie[2] == 0.0 else dl)['NVM'.index(linie[1]) + 1]
def linien114(d):
    """gesuchte Größen in der Reihenfolge der Elemente im Tab System"""
    linien, stab = [], 0
    for e in d['elements']:
        if e['className'] == 'TCAD_Stab':
            stab += 1
            for l in e['einfluss']: linien.append([stab, l['groesse'], l['x']])
        elif e['className'] == 'TCAD_Lager':
            for l in e['einfluss']: linien.append([e['index1'] + 1, l['richtung']])
    return linien
def abweichung114(z, name, nr):
    d = modell114(name + '_el'); v = d['apptest']['einfluss']; groesste = 0.0; summe = 0.0
    for lf, last in enumerate(v['lasten'], 1):
        if last[0] == 'knoten':
            for i, st in enumerate([e for e in d['elements'] if e['className'] == 'TCAD_Stab']):
                if not st.get('lastgurt', True) or last[1] - 1 not in (st['index1'], st['index2']): continue
                a, b = (d['cadNodes'][st[k]] for k in ('index1', 'index2'))
                eta = eta114(z, nr, i + 1, 0.0 if st['index1'] == last[1] - 1 else math.hypot(b['x'] - a['x'], b['z'] - a['z']), last[2])
        else: eta = eta114(z, nr, *last)
        soll = statik114(name, d, linien114(d)[nr], lf)
        groesste = max(groesste, abs(1000.0 * eta - soll)); summe += abs(soll)
    if summe < 1.0: raise ValueError('alle Werte null, der Vergleich sagt nichts')
    return groesste
for _m, _null in (('t114a_rahmen', ()), ('t114b1_traeger_timoshenko', ()), ('t114b2_traeger_schubweich', ()), ('t114b3_traeger_rubin', ()), ('t114c1_rahmen_timoshenko', ()),
                  ('t114c2_rahmen_rubin', ()), ('t114c3_rahmen_bernoulli', ()), ('t114d_voute', ()), ('t114e_bettung', ()), ('t114f1_fachwerk', ()), ('t114f2_fachwerktraeger', ()),
                  ('t114g_fachwerkstaebe_stabwerk', ())):
    if not os.path.exists(os.path.join(HIER, 'modelle', _m + '_el.d2beam')): continue
    for _nr, _l in enumerate(linien114(modell114(_m + '_el'))):
        _was = f'{_l[1]} Stab {_l[0]}, x = {_l[2]:.2f}' if len(_l) == 3 else f'{("Ax", "Az", "My")[_l[1]]} Knoten {_l[0]}'
        PRUEFUNGEN.append((_m + '_el', f'Einflusslinie {_was}: größte Abweichung zur Last 1000 kN', 0.0, 0.0601, lambda z, m=_m, n=_nr: abweichung114(z, m, n)))
# Rahmen aus Meskouris/Hake, S. 249: angeschriebene Ordinaten (Linie, Stab, x, Wert; x = 'max'/'min': Größtwert über die Punkte des Stabes)
def stab114(z, nr, stab): return [w[2] for w in linie114(z, nr)[0] if w[0] == str(stab)]
for _nr, _st, _x, _soll, _text in ((1, 3, 3.0, 1.1514, 'M Stab 3 am Schnitt'), (1, 2, 'min', -0.0947, 'M Stab 3, kleinster Wert in Stab 2'), (1, 1, 'max', 0.0391, 'M Stab 3, größter Wert in Stab 1'),
                                   (0, 2, 0.0, 1.0, 'V Stab 2, rechts vom Sprung'), (0, 3, 0.0, 0.2086, 'V Stab 2 am Knoten 3'), (0, 1, 3.313, 0.1094, 'V Stab 2 in Stab 1'),
                                   (2, 2, 0.0, -1.0, 'N Stab 4 am Knoten 2'), (2, 1, 'min', -1.0122, 'N Stab 4, kleinster Wert in Stab 1'), (2, 3, 0.0, -0.1791, 'N Stab 4 am Knoten 3'),
                                   (3, 1, 'max', 1.0122, 'Az Knoten 5 = −N Stab 4, Größtwert in Stab 1'), (3, 3, 0.0, 0.1791, 'Az Knoten 5 = −N Stab 4 am Knoten 3')):
    if _x == 'max': _f = lambda z, n=_nr, s=_st: max(stab114(z, n, s))
    elif _x == 'min': _f = lambda z, n=_nr, s=_st: min(stab114(z, n, s))
    else: _f = lambda z, n=_nr, s=_st, x=_x: eta114(z, n, s, x)
    PRUEFUNGEN.append(('t114a_rahmen_el', 'Meskouris/Hake: ' + _text, _soll, 0.00011, _f))
PRUEFUNGEN.append(('t114a_rahmen_el', 'V Stab 2, links vom Sprung', 0.0, 0.00011, lambda z: [w for w in linie114(z, 0)[0] if w[0] == '2'][0][2]))
# Zweifeldträger 2·6 m: Stützmoment −x(L² − x²)/(4L²)/(1 + Φ/4) mit Φ = 12EI/(GA_s L²), daraus Auflagerkräfte; Einfeldträger 6 m, Schnitt bei 2 m
def stuetzmoment114(name, x):
    q = modell114(name)['qswerte'][0]; phi = 0.0
    if q[9] > 0.0: phi = 12.0 * q[2] * q[3] * 1.0e-8 / (q[2] / (2.0 * (1.0 + q[10])) * q[4] * 1.0e-4 * q[9] * 36.0)
    return -x * (36.0 - x * x) / 144.0 / (1.0 + phi / 4.0)
for _m in ('t114b1_traeger_timoshenko_el', 't114b2_traeger_schubweich_el', 't114b3_traeger_rubin_el'):
    if not os.path.exists(os.path.join(HIER, 'modelle', _m + '.d2beam')): continue
    for _x in (1.0, 3.0, 4.0):
        _mb = stuetzmoment114(_m, _x)
        for _nr, _text, _soll in ((0, 'Stützmoment', _mb), (4, 'mittlere Auflagerkraft', _x / 6.0 - 2.0 * _mb / 6.0), (1, 'V am Anfang', 1.0 - _x / 6.0 + _mb / 6.0)):
            PRUEFUNGEN.append((_m, f'Zweifeldträger, Last bei {_x:.0f} m: {_text} nach Formel', _soll, 0.00006, lambda z, n=_nr, x=_x: eta114(z, n, 1, x)))
    for _nr, _x, _soll in ((2, 2.0, 4.0 / 3.0), (2, 4.0, 2.0 / 3.0), (3, 1.0, -1.0 / 6.0), (3, 2.0, 2.0 / 3.0), (3, 4.0, 1.0 / 3.0), (5, 1.0, 5.0 / 6.0)):
        PRUEFUNGEN.append((_m, f'Einfeldträger: {("M", "V", "", "Az")[_nr - 2]}, Last bei {_x:.0f} m', _soll, 0.00006, lambda z, n=_nr, x=_x: eta114(z, n, 3, x)))
for _m, _text in (('t114h_gelenk_hinweis', 'an dieser Stelle ist ein Gelenk'), ('t114i1_meldung_keine', 'Es ist keine Einflusslinie eingegeben'), ('t114i2_meldung_stelle', 'liegt nicht im elastischen Stabteil'),
                  ('t114i3_meldung_zug', 'die nur Zug oder nur Druck übertragen'), ('t114i4_meldung_fachwerkstab', 'Ein Fachwerkstab hat nur eine Normalkraft'),
                  ('t114i5_meldung_lastgurt', 'Die Last fährt über keinen Stab'), ('t114i6_meldung_ausfall', 'Einflusslinien gehen nicht mit einem Lager, das ausfällt'),
                  ('t114i7_meldung_richtung', 'Das Lager hält in dieser Richtung nicht'), ('t114i8_meldung_bettung', 'nur mit dem Rubin-Stab ohne Elementteilung genau'),
                  ('t114i9_meldung_feder', 'die Federkennlinie Mpl ist nichtlinear'), ('t114i10_meldung_schichtenstab', 'Einflusslinien gehen nicht mit Schichtenquerschnitten'),
                  ('t114i11_bauphasen_hinweis', 'Die Einflusslinien gelten für das Endsystem'), ('t114e_bettung_el', 'gilt sie für die gesamte Querkraft V + V_G')):
    PRUEFUNGEN.append((_m, f'Meldung „{_text}“', 1.0, 0.0, lambda z, t=_text: float(any(t in r for r in z))))
PRUEFUNGEN.append(('t114h_gelenk_hinweis', 'Moment im Gelenk: alle Ordinaten null', 0.0, 0.00006, lambda z: max(abs(w[2]) for w in linie114(z, 0)[0])))


# T115: Auswertung der Einflusslinien (V4.7.0)
def auswertung115(z, nr):
    """{(Richtung, 'max'|'min'): [Fläche, aus Gleichlast, aus Lastzug, S]} der Einflusslinie nr"""
    start = [i for i, r in enumerate(z) if r.startswith('## Einflusslinie ')][nr]; aus = {}
    for r in z[start + 1:]:
        if r.startswith('## Einflusslinie '): break
        t = r.split('\t')
        if len(t) > 5 and t[1] in ('max', 'min'): aus[(t[0], t[1])] = [zahl(v) for v in t[2:]]
    return aus
def wege115(d):
    """Fahrwege als Listen (Stab, Länge, gegen die Fahrwegrichtung, co, si) von links nach rechts bzw. von oben nach unten"""
    staebe = []
    for i, e in enumerate([e for e in d['elements'] if e['className'] == 'TCAD_Stab']):
        if not e.get('lastgurt', True): continue
        a, b = (d['cadNodes'][e[k]] for k in ('index1', 'index2')); L = math.hypot(b['x'] - a['x'], b['z'] - a['z'])
        co, si = (b['x'] - a['x']) / L, (b['z'] - a['z']) / L; gegen = co < -1e-6 or (abs(co) < 1e-6 and si < 0)
        von, bis = (e['index2'], e['index1']) if gegen else (e['index1'], e['index2'])
        staebe.append([i + 1, L, gegen, co, si, von, bis, e.get('aL', 0.0)])
    staebe.sort(key=lambda s: (d['cadNodes'][s[5]]['x'], d['cadNodes'][s[5]]['z'])); wege = []
    for s in staebe:
        for w in wege:
            if w[-1][6] == s[5] and abs(w[-1][3] * s[4] - w[-1][4] * s[3]) < 1e-6: w.append(s); break
        else: wege.append([s])
    return wege
def raster115(z, name, nr, art):
    """Fläche +, −, größter und kleinster Wert des Lastzugs aus den ausgegebenen Ordinaten (lineare Interpolation, Schritt 5 mm)"""
    d = modell114(name); e = d['einfluss_lasten']; werte = linie114(z, nr)[0]; sp = 2 + 'vhs'.index(art); flaeche = [0.0, 0.0]
    F = [float(v.replace(',', '.')) for v in e['F'].split(';') if v.strip()]; ab = [float(v.replace(',', '.')) for v in e['abstand'].split(';') if v.strip()]
    d0 = [sum(ab[:i]) for i in range(len(F))]; zug = [0.0, 0.0]
    for weg in wege115(d):
        linie, s0 = [], 0.0
        for st in weg:
            p = [(w[1] + st[7], w[sp]) for w in werte if w[0] == str(st[0])]
            f = 1.0 if e['bezug'] == 'stab' or art == 's' else abs(st[3] if art == 'v' else st[4])
            for (x1, y1), (x2, y2) in zip(p, p[1:]):
                n = 50
                for i in range(n):
                    y = y1 + (y2 - y1) * (i + 0.5) / n; flaeche[y < 0] += f * y * (x2 - x1) / n
            if st[2]: p = [(st[1] - x, y) for x, y in reversed(p)]
            linie += [(s0 + x, y) for x, y in p]; s0 += st[1]
        if art == 'v' and abs(weg[0][3]) < 1e-6: continue
        def eta(s):
            if s < linie[0][0] - 1e-9 or s > linie[-1][0] + 1e-9: return 0.0, 0.0
            links = rechts = None
            for (x1, y1), (x2, y2) in zip(linie, linie[1:]):
                if x2 - x1 < 1e-9: continue
                if x1 - 1e-6 <= s <= x2 + 1e-6:
                    y = y1 + (y2 - y1) * (s - x1) / (x2 - x1); rechts = y
                    if links is None: links = y
            return links, rechts
        tab = [eta(0.005 * i) for i in range(int(round(s0 / 0.005)) + 1)]
        for lasten, orte in ((F, d0), (F[::-1], [d0[-1] - v for v in d0[::-1]] if d0 else [])):
            if lasten != F and not e['umkehren']: continue
            io = [int(round(v / 0.005)) for v in orte]
            for i in range(-(io[-1] if io else 0), len(tab)):
                for seite in (0, 1):
                    S = sum(f * tab[i + o][seite] for f, o in zip(lasten, io) if 0 <= i + o < len(tab)); zug = [max(zug[0], S), min(zug[1], S)]
    return flaeche + zug
_CACHE115 = {}
def abweichung115(z, name, nr, art, i):
    if (name, nr, art) not in _CACHE115: _CACHE115[(name, nr, art)] = raster115(z, name, nr, art)
    zeilen = auswertung115(z, nr); richtung = {'v': 'vertikal', 'h': 'horizontal', 's': 'senkrecht zum Stab'}[art]
    return zeilen[(richtung, ('max', 'min')[i % 2])][0 if i < 2 else 2] - _CACHE115[(name, nr, art)][i]
for _m, _tol_a, _tol_z, _arten in (('t115a2_traeger_drei_lasten', 0.002, 0.3, 'v'), ('t115a3_traeger_nur_vorwaerts', 0.002, 0.3, 'v'), ('t115a4_traeger_langer_zug', 0.002, 0.3, 'v'),
                          ('t115b2_zweifeld_lastzug', 0.012, 0.6, 'v'), ('t115c1_rahmen_projektion', 0.004, 0.3, 'vhs'), ('t115c2_rahmen_stablaenge', 0.004, 0.3, 'vhs'),
                          ('t115d_fachwerktraeger', 0.002, 0.3, 'v'), ('t115e_starre_enden', 0.006, 0.6, 'v')):
    if not os.path.exists(os.path.join(HIER, 'modelle', _m + '.d2beam')): continue
    for _nr in range(len(linien114({'elements': [dict(e, einfluss=e.get('einfluss', [])) for e in modell114(_m)['elements'] if e['className'] in ('TCAD_Stab', 'TCAD_Lager')]}))):
        for _a in _arten:
            for _i, _w in enumerate(('Fläche +', 'Fläche −', 'Lastzug max', 'Lastzug min')):
                PRUEFUNGEN.append((_m, f'Linie {_nr + 1}, Last {_a}: {_w}, Abweichung vom Raster', 0.0, _tol_a if _i < 2 else _tol_z, lambda z, m=_m, n=_nr, a=_a, i=_i: abweichung115(z, m, n, a, i)))
# Einfeldträger 10 m, 2 · 100 kN im Abstand 2 m, q = 10 kN/m: V links bei 4 m, M in der Mitte (q L²/8 = 125, negativ, weil
# Stab 2 von rechts nach links eingegeben ist und die gestrichelte Faser oben liegt), Az links
for _nr, _w, _soll in ((0, 'max', (1.8, 18.0, 100.0, 118.0)), (0, 'min', (-0.8, -8.0, -60.0, -68.0)), (1, 'min', (-12.5, -125.0, -400.0, -525.0)), (1, 'max', (0.0, 0.0, 0.0, 0.0)), (2, 'max', (5.0, 50.0, 180.0, 230.0))):
    for _i, _t in enumerate(('Fläche', 'aus q', 'aus Lastzug', 'Summe')):
        PRUEFUNGEN.append(('t115a1_traeger_zwei_lasten', f'Einfeldträger, {("V", "M", "Az")[_nr]} {_w}: {_t}', _soll[_i], 0.0051, lambda z, n=_nr, w=_w, i=_i: auswertung115(z, n)[('vertikal', w)][i]))
# Zweifeldträger 2 · 6 m: Stützmoment −q L²/8, eine Last 100 kN bei x = L/√3
for _i, _soll in enumerate((-4.5, -45.0, -100.0 * 6.0 / (6.0 * math.sqrt(3.0)))):
    PRUEFUNGEN.append(('t115b1_zweifeld_einzellast', f'Stützmoment min: {("Fläche", "aus q", "Last 100 kN bei L/√3")[_i]}', _soll, 0.0051, lambda z, i=_i: auswertung115(z, 0)[('vertikal', 'min')][i]))
for _m, _text in (('t115f1_meldung_anzahl', 'Der Lastzug hat 2 Lasten und 0 Abstände'), ('t115f2_meldung_zahl', 'Die Lasten F des Lastzugs müssen positive Zahlen sein'),
                  ('t115f3_meldung_negativ', 'Die Gleichlast q muss eine Zahl sein und darf nicht negativ sein'), ('t115f4_meldung_abstand', 'Die Abstände des Lastzugs müssen Zahlen sein')):
    PRUEFUNGEN.append((_m, f'Meldung „{_text}“', 1.0, 0.0, lambda z, t=_text: float(any(t in r for r in z))))


# T116: Einflusslinien für Verformungen (V4.8.0): η [mm/kN bzw. mrad/kN] mal 1000 gegen die Verformung im Zwilling mit Lasten von 1000 kN
def verformung116(name, d, linie, lf):
    """gesuchte Verformung im Zwilling in mm bzw. mrad, u und w global"""
    z, nt = zwilling(name + '_last'), d['apptest']['einfluss']['nt']
    st = [e for e in d['elements'] if e['className'] == 'TCAD_Stab'][linie[0] - 1]
    a, b = (d['cadNodes'][st[i]] for i in ('index1', 'index2')); L = math.hypot(b['x'] - a['x'], b['z'] - a['z'])
    if d['system'] == 1 or st['stabTyp'] == 1:
        knoten = st['index2'] if linie[2] > L / 2 else st['index1']
        return wert(z, 'Knotenverformungen', str(knoten + 1), 1 + 'uw'.index(linie[1]), f'## Lastfall {lf}')
    dl = (L - st['aL'] - st['aR']) / nt; k = max(1, round(linie[2] / dl))
    u, w, beta = zeile113(z, _lf113(lf), f'{linie[0]}.{k}' if nt > 1 else str(linie[0]), 0.0 if linie[2] == 0.0 else dl)[4:7]
    co, si = (b['x'] - a['x']) / L, (b['z'] - a['z']) / L
    return {'u': co * u - si * w, 'w': si * u + co * w, 'phi': -beta}[linie[1]]
def abweichung116(z, name, nr):
    """größte Abweichung, bezogen auf 0,0061 (Rundung der Tabellen) + 0,1 % des größten Wertes"""
    d = modell114(name + '_el'); linie = linien114(d)[nr]; groesste = 0.0; betrag = 0.0
    for lf, last in enumerate(d['apptest']['einfluss']['lasten'], 1):
        etas = []
        if last[0] == 'knoten':
            for i, st in enumerate([e for e in d['elements'] if e['className'] == 'TCAD_Stab']):
                if not st.get('lastgurt', True) or last[1] - 1 not in (st['index1'], st['index2']): continue
                a, b = (d['cadNodes'][st[k]] for k in ('index1', 'index2'))
                etas.append(eta114(z, nr, i + 1, 0.0 if st['index1'] == last[1] - 1 else math.hypot(b['x'] - a['x'], b['z'] - a['z']), last[2]))
        else: etas.append(eta114(z, nr, *last))
        soll = verformung116(name, d, linie, lf); betrag = max(betrag, abs(soll))
        for eta in etas: groesste = max(groesste, abs(1000.0 * eta - soll))
    if betrag < 0.05: raise ValueError('alle Werte fast null, der Vergleich sagt nichts')
    return groesste / (0.0061 + 0.001 * betrag)
for _m in ('t116a1_traeger', 't116a2_traeger_schubweich', 't116b1_rahmen_timoshenko', 't116b2_rahmen_rubin', 't116b3_rahmen_bernoulli', 't116c_voute', 't116d_bettung', 't116e1_fachwerk',
           't116e2_fachwerkstaebe_stabwerk', 't116f_gelenk'):
    if not os.path.exists(os.path.join(HIER, 'modelle', _m + '_el.d2beam')): continue
    for _nr, _l in enumerate(linien114(modell114(_m + '_el'))):
        if _m.startswith('t116e') and _l[1:] == ['u', 0.0]:            # am festen Lager
            PRUEFUNGEN.append((_m + '_el', 'Einflusslinie u am festen Lager: alle Ordinaten null', 0.0, 0.0, lambda z, n=_nr: max(abs(v) for w in linie114(z, n)[0] for v in w[2:])))
        elif _l[1] in ('u', 'w', 'phi'): PRUEFUNGEN.append((_m + '_el', f'Einflusslinie {_l[1]} Stab {_l[0]}, x = {_l[2]:.2f}: Abweichung zur Last 1000 kN, 1 = Schranke', 0.0, 1.0, lambda z, m=_m, n=_nr: abweichung116(z, m, n)))
        else: PRUEFUNGEN.append((_m + '_el', f'Einflusslinie {_l[1]} Stab {_l[0]}, x = {_l[2]:.2f}, im selben Lauf: Abweichung zur Last 1000 kN', 0.0, 0.0601, lambda z, m=_m, n=_nr: abweichung114(z, m, n)))
# Einfeldträger L = 6 m, schubstarr: w(L/2) = P x (3L² − 4x²)/(48 EI) für x ≤ L/2, φ am Anfang (gegen den Uhrzeigersinn) = −P x (L − x)(2L − x)/(6 L EI)
def ei116(name): q = modell114(name)['qswerte'][0]; return q[2] * q[3] * 1.0e-8 * 1.0e3
if os.path.exists(os.path.join(HIER, 'modelle', 't116a1_traeger_el.d2beam')):
    _EI = ei116('t116a1_traeger_el')                               # 48000 kNm²
    for _x in (1.5, 3.0):
        PRUEFUNGEN.append(('t116a1_traeger_el', f'Formel: w in Feldmitte, Last bei {_x} m', 1000.0 * _x * (108.0 - 4.0 * _x * _x) / (48.0 * _EI), 0.00006, lambda z, x=_x: eta114(z, 0, 1, x)))
        PRUEFUNGEN.append(('t116a1_traeger_el', f'Formel: φ am Anfang, Last bei {_x} m', -1000.0 * _x * (6.0 - _x) * (12.0 - _x) / (36.0 * _EI), 0.00006, lambda z, x=_x: eta114(z, 1, 1, x)))
    # Gleichlast 10 kN/m: 5 q L⁴/(384 EI), Einzellast 100 kN in Feldmitte: P L³/(48 EI)
    _soll116 = (1000.0 * 5.0 * 10.0 * 1296.0 / (384.0 * _EI), 1000.0 * 100.0 * 216.0 / (48.0 * _EI))
    def auswertung116(z, spalte):
        for r in z[[i for i, t in enumerate(z) if t.startswith('## Einflusslinie ')][0]:]:
            t = r.split('\t')
            if len(t) >= 6 and t[1].strip() == 'max': return zahl(t[spalte])
    for _i, _was in ((3, 'aus Gleichlast'), (4, 'aus Lastzug')):
        PRUEFUNGEN.append(('t116a3_traeger_lasten', f'w in Feldmitte [mm] {_was} nach Formel', _soll116[_i - 3], 0.0011, lambda z, s=_i: auswertung116(z, s)))
for _m, _text in (('t116g1_meldung_phi', 'gibt es keine Verdrehung φ'), ('t116g2_meldung_fachwerk_x', 'Beim Fachwerkstab muss die Stelle x = 0 oder x = 6 m sein'),
                  ('t116g3_meldung_stelle', 'Die Stelle x liegt nicht im elastischen Stabteil'), ('t116g4_meldung_n_gelenk', 'Am Stabende ist ein Normalkraftgelenk'),
                  ('t116a1_traeger_el', 'φ die Verdrehung gegen den Uhrzeigersinn')):
    PRUEFUNGEN.append((_m, f'Meldung „{_text}“', 1.0, 0.0, lambda z, t=_text: float(any(t in r for r in z))))
# t117: wandernde Last: Wert der gesuchten Größe in jeder Laststellung gegen die Ordinate η, je Einflusslinie über alle Richtungen und Fahrwege (Zeilen WANDER)
def wander117(z, nr):
    """größte Abweichung in Promille des größten Betrags der Einflusslinie"""
    zeilen = [r.split('\t') for r in z if r.startswith('WANDER\t')]
    zeilen = [r for r in zeilen if int(r[3]) == nr]
    if any(r.startswith('##WANDER kein Ergebnis') for r in z) or not zeilen: raise ValueError('kein Ergebnis')
    groesste = max(float(r[6]) for r in zeilen); abweichung = max(float(r[5]) for r in zeilen)
    if groesste < 1.0e-9: return 1000.0 * abweichung                # Linie überall null, z. B. u am festen Lager
    return 1000.0 * abweichung / groesste
for _p in sorted(glob.glob(os.path.join(HIER, 'modelle', 't117*.d2beam'))):
    _m = os.path.basename(_p)[:-7]; _nr = 0
    for _e in modell114(_m)['elements']:
        for _l in _e.get('einfluss') or []:
            _nr += 1
            if _l.get('groesse') == 'V' and _e.get('k_1', 0) > 0: continue          # η gilt dort für V + V_G, die Zustandslinie zeigt V
            PRUEFUNGEN.append((_m, f'wandernde Last, {_nr}. Einflusslinie ({_l.get("groesse", "Lager")}): Abweichung von η [Promille]', 0.0, 0.5, lambda z, n=_nr: wander117(z, n)))
    PRUEFUNGEN.append((_m, 'Einflusslinien nach der wandernden Last unverändert', 1.0, 0.0, lambda z: float('##WANDER Einflusslinien danach gleich: true' in z)))
    PRUEFUNGEN.append((_m, 'neue Rechnung schließt den Kasten', 1.0, 0.0, lambda z: float('##WANDER Kasten offen: true, nach neuer Rechnung: false' in z)))


# t118: I-Querschnitt, Rohr und Vollkreis aus den Maßen wie die Eingabe der Querschnittswerte (V4.15.0)
for _art, _text in (('i', 'I-Querschnitt'), ('ausrundung', 'I-Querschnitt mit Ausrundung'), ('rohr', 'Rohr'), ('kreis', 'Vollkreis')):
    for _n in ('timoshenko', 'bernoulli', 'rubin'):
        PRUEFUNGEN.append((f't118_{_art}_{_n}_masse', f'{_text} wie Querschnittswerte, {_n}: abweichende Werte', 0.0, 0.0,
                           lambda z, a=_art, n=_n: _t94_abweichungen(z, f't118_{a}_{n}_werte')))
PRUEFUNGEN.append(('t118d_kriechen_h0_rohr', 'h0 aus dem Rohr wie h0 = 166,67 mm von Hand: abweichende Werte', 0.0, 0.0,
                   lambda z: _t94_abweichungen(z, 't118d_kriechen_h0_hand')))


# T119: Rubin-Stab mit veränderlichem I-Querschnitt, Rohr und Vollkreis (V4.17.0). Querschnittswerte hier unabhängig vom Programm:
# I-Querschnitt aus dem äußeren Rechteck minus Kammern, Ausrundungen aus Quadrat minus Viertelkreis
MASSE119 = {'i': ((0.80, 0.30, 0.012, 0.020, 0.027), (0.30, 0.20, 0.009, 0.014, 0.012)), 'rohr': ((0.60, 0.02), (0.25, 0.01)), 'kreis': ((0.30,), (0.12,))}


def querschnitt119(form, xi):
    """A [m²], I [m⁴], h [m] an der Stelle xi = 0 … 1"""
    m = [a + (e - a) * xi for a, e in zip(*MASSE119[form])]
    if form == 'i':
        h, b, tw, tf, r = m
        hi = h - 2.0 * tf
        A_ecke = r * r - math.pi * r * r / 4.0
        s_ecke = (r * r * r / 2.0 - math.pi * r * r / 4.0 * (r - 4.0 * r / (3.0 * math.pi))) / A_ecke    # ab Innenseite Flansch
        # Trägheitsmoment der Ecke um die Innenseite des Flansches: Quadrat minus Viertelkreis (Mittelpunkt im Abstand r)
        I_kreis = math.pi * r ** 4 / 16.0 - math.pi * r * r / 4.0 * (4.0 * r / (3.0 * math.pi)) ** 2 + math.pi * r * r / 4.0 * (r - 4.0 * r / (3.0 * math.pi)) ** 2
        I_ecke = r ** 4 / 3.0 - I_kreis - A_ecke * s_ecke ** 2
        return b * h - (b - tw) * hi + 4.0 * A_ecke, (b * h ** 3 - (b - tw) * hi ** 3) / 12.0 + 4.0 * (I_ecke + A_ecke * (hi / 2.0 - s_ecke) ** 2), h
    D = m[0]
    d = D - 2.0 * m[1] if form == 'rohr' else 0.0
    return math.pi / 4.0 * (D * D - d * d), math.pi / 64.0 * (D ** 4 - d ** 4), D


def _bleche119(h, b, tw, tf, r):
    alt = MASSE119['i']
    MASSE119['i'] = ((h, b, tw, tf, r), (h, b, tw, tf, r))
    erg = querschnitt119('i', 0.0)
    MASSE119['i'] = alt
    return erg[1]


for _m, _I in (('t119a1_kreis_gelenkig', math.pi / 64.0 * 0.4 ** 4), ('t119a2_rohr_gelenkig', math.pi / 64.0 * (0.4 ** 4 - 0.36 ** 4)),
               ('t119a3_i_gelenkig', _bleche119(0.4, 0.2, 0.01, 0.02, 0.016))):
    for _n in (1, 2, 3):
        PRUEFUNGEN.append((_m, f'α_cr[{_n}] = n²·π²·EI_a·r²/(L²·P)', (_n * math.pi / 6.0 * 0.5) ** 2 * 2.1e8 * _I / 1000.0, 0.0051, lambda z, n=_n: alpha105(z, n)))
for _f in ('i', 'rohr', 'kreis'):
    for _lf in (1, 2, 3, 4, 5):
        for _x in (2.5, 5.0):
            _soll = kragarm108(_lf, _x, _f)
            for _i, (_sp, _text, _tol) in enumerate(((1, 'N [kN]', 0.0051), (3, 'M [kNm]', 0.0051), (4, 'u [mm]', 0.00061), (5, 'w [mm]', 0.00061), (6, 'β [mrad]', 0.00061))):
                PRUEFUNGEN.append((f't119b_{_f}_kragarm_th1', f'LF {_lf}, x = {_x}: {_text}', _soll[_i], _tol, lambda z, lf=_lf, x=_x, sp=_sp: stelle108(z, lf, x, sp)))
for _f in ('i', 'rohr'):
    _ref = f't119c_{_f}_ref_120_stufen'
    for _x, _kn in ((1.5, '31'), (3.0, '61'), (4.5, '91')):
        PRUEFUNGEN.append((f't119c_{_f}_stuetze', f'x = {_x}: w wie 120 abgestufte Timoshenko-Stäbe, Unterschied [mm]', 0.0, 0.011,
                           lambda z, x=_x, k=_kn, r=_ref: stelle108c(z, x, 5) - wert(zwilling(r), 'Knotenverformungen', k, 1)))
        PRUEFUNGEN.append((f't119c_{_f}_stuetze', f'x = {_x}: M wie 120 abgestufte Timoshenko-Stäbe, Unterschied [kNm]', 0.0, 0.03,
                           lambda z, x=_x, k=str(int(_kn) - 1), r=_ref: stelle108c(z, x, 3) - wert(zwilling(r), 'Stabendkräfte', k, 6)))
    for _n in (1, 2, 3): PRUEFUNGEN.append((f't119c_{_f}_stuetze', f'α_cr[{_n}] wie 120 abgestufte Stäbe', 0.0, 0.0301, lambda z, n=_n, r=_ref: gleich106(z, r, n)))


class Schwingung119(Schwingung109):
    def __init__(self, form, N=0.0, L=6.0, n=300):
        self.dx = L / n; self.N = N; self.w = []
        for i in range(2 * n + 1):
            A, I, _ = querschnitt119(form, i / (2.0 * n))
            self.w.append((2.1e8 * I, 7.85 * A, 7.85 * I, 2.1e8 * A))


for _f, _N, _lager, _fmax in (('i', 0.0, ('fest', 'frei'), 900.0), ('rohr', -1000.0, ('gelenk', 'gelenk'), 900.0), ('kreis', 0.0, ('fest', 'gelenk'), 700.0)):
    _werte = Schwingung119(_f, _N).frequenzen(_lager, _fmax)
    for _n in range(6):
        PRUEFUNGEN.append((f't119d_{_f}_frequenzen', f'Frequenz {_n + 1} [Hz] wie die Integration nach Runge-Kutta', _werte[_n], 0.0051, lambda z, n=_n: frequenzen(z)[n]))
    _A = [querschnitt119(_f, xi)[0] for xi in (0.0, 0.5, 1.0)]
    PRUEFUNGEN.append((f't119d_{_f}_frequenzen', 'Gesamtmasse aus ∫A dx [t]', 7.85 * (_A[0] + 4.0 * _A[1] + _A[2]), 0.00051, masse109))
# Rubin setzt die Krümmung aus Temperatur mit dem Durchmesser 2r an, das Programm mit 2r + t. In Stabmitte sind beide gleich, der
# Verlauf weicht etwas ab: ∫(κ' − κ)·(z − x) dx = 0,232 mm am Kopf und 0,256 mm bei 100 m
for _text, _soll, _tol, _titel, _zeile, _sp in (('w am Kopf [mm]', 899.301 + 0.232, 0.05, 'Knotenverformungen', '3', 1), ('w bei 100 m [mm]', 436.039 + 0.256, 0.05, 'Knotenverformungen', '2', 1),
                                               ('M am Fuß [kNm]', -237406.0, 20.0, 'Stabendkräfte', '1', 3), ('M bei 100 m [kNm]', -41304.0, 8.0, 'Stabendkräfte', '2', 3)):
    PRUEFUNGEN.append(('t119e_turm_kreisring', 'Rubin 1999: ' + _text, _soll, _tol, lambda z, t=_titel, k=_zeile, sp=_sp: wert(z, t, k, sp)))
PRUEFUNGEN.append(('t119e_turm_kreisring', 'Rubin 1999: Verzweigungslastfaktor', 6.5977, 0.0101, lambda z: alpha105(z, 1)))
PRUEFUNGEN.append(('t119e2_turm_kreisring_dynamik', 'Rubin 1999: Periode mit Th. II. O. [s]', 4.4813, 0.006, lambda z: eigenwert_spalte(z, 1, 'Periode [s]')))
for _m, _t in (('t119f1_verschiedene_arten', 'müssen dieselbe Querschnittsart haben'), ('t119f2_faktor_20', 'höchstens um den Faktor 20 ändern'),
               ('t119f3_ausgabe_masse', 'h/b/tw/tf/r = 80/30/1,2/2/2,7 cm am Anfang und 30/30/1,2/2/2,7 cm am Ende')):
    PRUEFUNGEN.append((_m, 'Meldung „' + _t + '“', 1.0, 0.0, lambda z, t=_t: float(any(t in r for r in z))))


# T120: Voute mit gerader Ober- oder Unterkante (V4.18.0). Unabhängig vom Programm: Kragarm nach Th. I. O. mit Einzellasten am Kopf, Schnittgrößen
# aus dem Gleichgewicht an der geneigten Schwerachse, Verschiebungen mit dem Arbeitssatz. Sonst gegen „_ref" (starre kurze Stäbe, siehe modelle.py)
def kragarm120(lage, umgekehrt):
    """Kragarm von (0, 0) nach (4, −3), am Kopf Px = 100, Pz = 20 kN, My = 5 kNm: (N, V, M am Anfang der Schwerachse), (u, w, φ am Kopf in mm, mrad)"""
    hoehe = [0.80, 0.30]
    if umgekehrt:
        hoehe.reverse()
    seite = 0.5 if lage == 'oben' else -0.5
    punkte = []
    for h, (x, z) in zip(hoehe, ((0.0, 0.0), (4.0, -3.0))):
        e = seite * (h - 0.30)
        punkte.append((x + 0.6 * e, z + 0.8 * e))                  # quer zur Systemlinie: (−sin, cos) mit sin = −0,6
    (xa, za), (xe, ze) = punkte
    L = math.hypot(xe - xa, ze - za)
    c, s = (xe - xa) / L, (ze - za) / L

    def schnitt(xi, Px, Pz, My):
        x, z = xa + (xe - xa) * xi, za + (ze - za) * xi
        return Px * c + Pz * s, -Px * s + Pz * c, My + (-3.0 - z) * Px - (4.0 - x) * Pz

    n = 2000
    weg = []
    for eins in ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0)):
        summe = 0.0
        for i in range(n + 1):
            xi = i / n
            A, I, _ = querschnitt119('i', 1.0 - xi if umgekehrt else xi)
            N, _, M = schnitt(xi, 100.0, 20.0, 5.0)
            Nq, _, Mq = schnitt(xi, *eins)
            g = 1.0 if i in (0, n) else (4.0 if i % 2 else 2.0)
            summe += g * (N * Nq / (2.1e8 * A) + M * Mq / (2.1e8 * I))
        weg.append(summe * L / n / 3.0 * 1000.0)
    return schnitt(0.0, 100.0, 20.0, 5.0), weg


def groesste_abweichung120(z, ref, titel, faelle, zeilen, spalten=(1, 2, 3)):
    zw = zwilling(ref)
    groesste = 0.0
    for ue in faelle:
        for zeile in zeilen:
            for sp in spalten:
                groesste = max(groesste, abs(wert(z, titel, zeile, sp, ue) - wert(zw, titel, zeile, sp, ue)))
    return groesste


_LF120 = [f'## Lastfall {_n}' for _n in range(1, 11)]
for _m, _lage, _um, _el in (('t120a1_kragarm_oben_gerade', 'oben', False, '1.1'), ('t120a2_kragarm_unten_gerade', 'unten', True, '1.1'), ('t120a3_kragarm_drei_elemente', 'oben', True, '1.1')):
    _schnitt, _weg = kragarm120(_lage, _um)
    for _i, _text in enumerate(('N [kN]', 'V [kN]', 'M [kNm]')):
        PRUEFUNGEN.append((_m, 'LF 2: Gleichgewicht an der geneigten Schwerachse, Stabanfang ' + _text, _schnitt[_i], 0.0051, lambda z, i=_i, e=_el: wert(z, 'Stabendkräfte', e, i + 1, '## Lastfall 2')))
    for _i, _text in enumerate(('u [mm]', 'w [mm]', 'φ [mrad]')):
        PRUEFUNGEN.append((_m, 'LF 2: Arbeitssatz, Kopf ' + _text, _weg[_i], 0.0051, lambda z, i=_i: wert(z, 'Knotenverformungen', '2', i + 1, '## Lastfall 2')))
    PRUEFUNGEN.append((_m, 'LF 1 bis 10: Kopfverformungen wie mit starren Stäben, größter Unterschied', 0.0, 0.0101, lambda z, r=_m + '_ref': groesste_abweichung120(z, r, 'Knotenverformungen', _LF120, ('2',))))
    PRUEFUNGEN.append((_m, 'LF 1 bis 10: Lagerkräfte wie mit starren Stäben, größter Unterschied', 0.0, 0.0101, lambda z, r=_m + '_ref': groesste_abweichung120(z, r, 'Lagerreaktionen', _LF120, ('1',))))
for _m in ('t120b1_rahmen_th2', 't120b2_rahmen_th2_gelenk'):
    # Verschiebungen über 1 m bzw. Rundung in den Vergleichsstäben (starr ist dort nur sehr steif)
    PRUEFUNGEN.append((_m, 'Th. II. O.: Knotenverformungen wie mit starren Stäben, größter Unterschied', 0.0, 0.0301, lambda z, r=_m + '_ref': groesste_abweichung120(z, r, 'Knotenverformungen', ['## Kombination 1'], ('1', '2', '3', '4', '5', '6'))))
    PRUEFUNGEN.append((_m, 'Th. II. O.: Lagerkräfte wie mit starren Stäben, größter Unterschied', 0.0, 0.0101, lambda z, r=_m + '_ref': groesste_abweichung120(z, r, 'Lagerreaktionen', ['## Kombination 1'], ('1', '6'))))
    for _n in (0, 1, 2):
        PRUEFUNGEN.append((_m, f'α_cr[{_n + 1}] wie mit starren Stäben, Unterschied', 0.0, 0.0101, lambda z, n=_n, r=_m + '_ref': alpha_cr(z)[n] - alpha_cr(zwilling(r))[n]))
for _m in ('t120c1_rahmen_frequenzen', 't120c2_rahmen_frequenzen_druck'):
    for _n in range(5):
        PRUEFUNGEN.append((_m, f'Frequenz {_n + 1} [Hz] wie mit starren Stäben, Unterschied', 0.0, 0.0101, lambda z, n=_n, r=_m + '_ref': frequenzen(z)[n] - frequenzen(zwilling(r))[n]))
for _m, _t in (('t120d1_mit_starrem_ende', 'geht nicht mit starren Stabenden'), ('t120d2_mit_einflusslinie', 'geht nicht bei Einflusslinien'),
               ('t120a1_kragarm_oben_gerade', 'Die Schwerachse liegt am höheren Stabende um 25 cm neben dem Knoten')):
    PRUEFUNGEN.append((_m, 'Meldung „' + _t + '“', 1.0, 0.0, lambda z, t=_t: float(any(t in r for r in z))))


# T121: Rubin-Stab mit eigenem Versatz der Schwerachse e_a, e_e (V4.19.0). Von Hand: Schnittgrößen am Kragarm aus dem Gleichgewicht; Einfeldträger
# mit den Knoten an der Oberkante und festen Lagern, H = q L² e/12/(I/A + e²). Sonst gegen „_ref" (starre kurze Stäbe, siehe modelle.py)
def kragarm121(e_a, e_e):
    """Kragarm von (0, 0) nach (4, −3), am Kopf Px = 100, Pz = 20 kN, My = 5 kNm: N, V, M am Anfang der Schwerachse, e in m"""
    xa, za = 0.6 * e_a, 0.8 * e_a
    xe, ze = 4.0 + 0.6 * e_e, -3.0 + 0.8 * e_e
    L = math.hypot(xe - xa, ze - za)
    c, s = (xe - xa) / L, (ze - za) / L
    return 100.0 * c + 20.0 * s, -100.0 * s + 20.0 * c, 5.0 + (-3.0 - za) * 100.0 - (4.0 - xa) * 20.0


_LF121 = [f'## Lastfall {_n}' for _n in range(1, 12)]
for _m, _ea, _ee, _el in (('t121a1_kragarm_parallel', 0.20, 0.20, '1.1'), ('t121a2_kragarm_geneigt', -0.10, 0.25, '1.1'),
                          ('t121a3_kragarm_bewehrt', 0.20, 0.20, '1.1'), ('t121a4_kragarm_voute', 0.15, -0.05, '1.1')):
    for _i, _text in enumerate(('N [kN]', 'V [kN]', 'M [kNm]')):
        PRUEFUNGEN.append((_m, 'LF 2: Gleichgewicht an der versetzten Schwerachse, Stabanfang ' + _text, kragarm121(_ea, _ee)[_i], 0.0051, lambda z, i=_i, e=_el: wert(z, 'Stabendkräfte', e, i + 1, '## Lastfall 2')))
    _faelle = _LF121 if _m != 't121a4_kragarm_voute' else _LF121[:10]      # Vorspannung σ_V (LF 11) geht nicht mit Voute
    PRUEFUNGEN.append((_m, 'alle Lastfälle: Kopfverformungen wie mit starren Stäben, größter Unterschied', 0.0, 0.0101, lambda z, r=_m + '_ref', f=_faelle: groesste_abweichung120(z, r, 'Knotenverformungen', f, ('2',))))
    PRUEFUNGEN.append((_m, 'alle Lastfälle: Lagerkräfte wie mit starren Stäben, größter Unterschied', 0.0, 0.0101, lambda z, r=_m + '_ref', f=_faelle: groesste_abweichung120(z, r, 'Lagerreaktionen', f, ('1',))))
for _m, _kn, _la in (('t121b1_rahmen_th2', ('1', '2', '3', '4'), ('1', '4')), ('t121b2_rahmen_th2_gelenk', ('1', '2', '3', '4'), ('1', '4')), ('t121b3_stuetze_gebettet', ('1', '2'), ('1',))):
    PRUEFUNGEN.append((_m, 'Th. II. O.: Knotenverformungen wie mit starren Stäben, größter Unterschied', 0.0, 0.0301, lambda z, r=_m + '_ref', k=_kn: groesste_abweichung120(z, r, 'Knotenverformungen', ['## Kombination 1'], k)))
    PRUEFUNGEN.append((_m, 'Th. II. O.: Lagerkräfte wie mit starren Stäben, größter Unterschied', 0.0, 0.0201, lambda z, r=_m + '_ref', k=_la: groesste_abweichung120(z, r, 'Lagerreaktionen', ['## Kombination 1'], k)))
    for _n in (0, 1, 2):
        PRUEFUNGEN.append((_m, f'α_cr[{_n + 1}] wie mit starren Stäben, Unterschied', 0.0, 0.0101, lambda z, n=_n, r=_m + '_ref': alpha_cr(z)[n] - alpha_cr(zwilling(r))[n]))
for _m in ('t121c1_rahmen_frequenzen', 't121c2_rahmen_frequenzen_druck'):
    for _n in range(5):
        PRUEFUNGEN.append((_m, f'Frequenz {_n + 1} [Hz] wie mit starren Stäben, Unterschied', 0.0, 0.0101, lambda z, n=_n, r=_m + '_ref': frequenzen(z)[n] - frequenzen(zwilling(r))[n]))
_H121 = 10.0 * 6.0 ** 2 * 0.2 / 12.0 / (0.4 ** 2 / 12.0 + 0.2 ** 2)          # 112,5 kN
PRUEFUNGEN.append(('t121e_traeger_an_der_oberkante', 'LF 2: H = q L² e/12/(I/A + e²) [kN]', _H121, 0.0051, lambda z: abs(wert(z, 'Lagerreaktionen', '1', 1, '## Lastfall 2'))))
PRUEFUNGEN.append(('t121e_traeger_an_der_oberkante', 'LF 2: Feldmitte M = q L²/8 − H e [kNm]', 45.0 - _H121 * 0.2, 0.0051, lambda z: abs(wert(z, 'Stabendkräfte', '1.1', 6, '## Lastfall 2'))))
for _m, _t in (('t121d1_mit_starrem_ende', 'geht nicht mit starren Stabenden'), ('t121d2_mit_einflusslinie', 'geht nicht bei Einflusslinien'),
               ('t121a2_kragarm_geneigt', 'e_a = -10 cm am Anfang und e_e = 25 cm am Ende')):
    PRUEFUNGEN.append((_m, 'Meldung „' + _t + '“', 1.0, 0.0, lambda z, t=_t: float(any(t in r for r in z))))

# t122: Versatz nach Th. II. O.: a, f) außermittiger Druck mit der geschlossenen Lösung, b bis e) nachrechnung/t122_versatz_th2.py (Runge-Kutta),
#       f, g) Schichtenstab mit Offset, M dort um die Systemlinie
_k122 = math.sqrt(4000.0 / 48000.0)
_M122 = 4000.0 * 0.2 / math.cos(3.0 * _k122)
_phi122 = 200.0 * _k122 * math.tan(3.0 * _k122)
_a122 = math.pi ** 2 * 48000.0 / 36.0 / 4000.0


def stelle122(z, x, spalte):
    t = tabelle(z, None, element='1')
    return zahl([r for r in t if abs(zahl(r[0]) - x) < 1e-6][0][spalte])


for _m, _text, _soll, _tol, _f in (
        ('t122a_aussermittiger_druck', 'M(L/2) = P e/cos(kL/2) [kNm]', _M122, 0.0051, lambda z: stelle122(z, 3.0, 3)),
        ('t122a_aussermittiger_druck', 'w(L/2) = e (1/cos(kL/2) − 1) [mm]', _M122 / 4.0 - 200.0, 0.00051, lambda z: stelle122(z, 3.0, 5)),
        ('t122a_aussermittiger_druck', 'φ am Stabende = e k tan(kL/2) [mrad]', _phi122, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 3)),
        ('t122a_aussermittiger_druck', 'α_cr[1] = π² EI/L²/P', _a122, 0.0051, lambda z: alpha_cr(z)[0]),
        ('t122a_aussermittiger_druck', 'α_cr[2] = 4 π² EI/L²/P', 4.0 * _a122, 0.0051, lambda z: alpha_cr(z)[1]),
        ('t122b_druck_und_last', 'φ am Stabanfang [mrad]', -15.5477, 0.0051, lambda z: wert(z, 'Knotenverformungen', '1', 3)),
        ('t122b_druck_und_last', 'φ am Stabende [mrad]', 46.1957, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 3)),
        ('t122b_druck_und_last', 'M am Ende der Schwerachse [kNm]', 999.3030, 0.0051, lambda z: wert(z, 'Stabendkräfte', '1', 6)),
        ('t122c_kragarm', 'ux Kopf [mm]', 3.4581, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 1)),
        ('t122c_kragarm', 'uz Kopf [mm]', 12.1968, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 2)),
        ('t122c_kragarm', 'φ Kopf [mrad]', 6.5473, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 3)),
        ('t122c_kragarm', 'Einspannmoment im Lager [kNm]', -112.9169, 0.0051, lambda z: wert(z, 'Lagerreaktionen', '1', 3)),
        ('t122d_lager_fest', 'H [kN]', 1164.309, 0.0051, lambda z: wert(z, 'Lagerreaktionen', '2', 1)),
        ('t122d_lager_fest', 'M(L/2) [kNm]', 234.4290, 0.0051, lambda z: stelle122(z, 3.0, 3)),
        ('t122e_voute', 'φ am Stabanfang [mrad]', -17.3344, 0.0051, lambda z: wert(z, 'Knotenverformungen', '1', 3)),
        ('t122e_voute', 'φ am Stabende [mrad]', 14.0541, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 3)),
        ('t122e_voute', 'ux am Stabende [mm]', -4.4797, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 1)),
        ('t122f_druck_schichtenstab', 'M(L/2) um die Systemlinie = P e/cos(kL/2) − P e [kNm]', _M122 - 800.0, 0.0051, lambda z: wert(z, 'Stabendkräfte', '1.4', 6)),
        ('t122f_druck_schichtenstab', 'φ am Stabende = e k tan(kL/2) [mrad]', _phi122, 0.0051, lambda z: wert(z, 'Knotenverformungen', '2', 3)),
        ('t122f_druck_schichtenstab', 'α_cr[1] = π² EI/L²/P', _a122, 0.0051, lambda z: alpha_cr(z)[0]),
        ('t122g_lager_fest_schichtenstab', 'H ohne das Moment T e φ am Hebelarm [kN]', 1163.16, 0.0101, lambda z: wert(z, 'Lagerreaktionen', '2', 1))):
    PRUEFUNGEN.append((_m, 'Th. II. O.: ' + _text, _soll, _tol, _f))

# t123: freies Spektrum „Vier Äste, eigene Werte“, Handrechnung in modelle.py
for _text, _soll, _tol, _f in (
        ('S_d(T_1) im dritten Ast [m/s²]', 1.650118, 0.0005, lambda z: ek_wert(z, 'Sd')),
        ('F_b [kN]', 16.50118, 0.005, lambda z: ek_wert(z, 'Fb')),
        ('Lastfall E: Knotenlast am Kopf Px [kN]', 16.50118, 0.005, lambda z: lfe(z, 'LFE1K', '1', '2')),
        ('Name des Spektrums in der Ausgabe', 1.0, 0.0, lambda z: float(any('Vier Äste, eigene Werte' in r for r in ek_abschnitt(z))))):
    PRUEFUNGEN.append(('t123a_ersatzkraft_vier_aeste', 'Vier Äste: ' + _text, _soll, _tol, _f))
def norm123(z):
    d = json.loads(next(r for r in z if r.startswith('SPKD')).split('\t', 1)[1])
    return float(d['id'] == 'EIGEN:Testnorm' and d['norm']['a0'] == 1 and d['norm']['klassen'][1] == {'name': 'weich', 'S': 1.5, 'T_B': 0.1, 'T_C': 0.3, 'T_D': 1})
for _T, _soll in ((0, 1.8), (0.05, 1.98), (0.2, 2.16), (0.6, 1.08), (2, 0.162), (4, 0.12)):
    PRUEFUNGEN.append(('t123b_ersatzkraft_eigene_norm', f'eigene Norm: S_d({_T}) [m/s²]', _soll, 1e-5, lambda z, T=_T: spk(z, 'datei', 'h', T)))
for _text, _soll, _tol, _f in (
        ('S_d(T_1) im dritten Ast [m/s²]', 1.546982, 0.0005, lambda z: ek_wert(z, 'Sd')),
        ('F_b [kN]', 15.46982, 0.005, lambda z: ek_wert(z, 'Fb')),
        ('Name der Norm in der Ausgabe', 1.0, 0.0, lambda z: float(any('Testnorm' in r for r in ek_abschnitt(z)))),
        ('Datei: Werte der Norm wieder ausgegeben', 1.0, 0.0, norm123)):
    PRUEFUNGEN.append(('t123b_ersatzkraft_eigene_norm', 'eigene Norm: ' + _text, _soll, _tol, _f))

# t124: Kriechen, Schwinden, Relaxation am Querschnitt aus Beton und Stahl: unabhängige Querschnittsrechnung mit Trapezregel
# für das Kriechintegral (die App rechnet mit der Schrittmitte), Ebenbleiben der Querschnitte mit voller Kopplung.
def _phi124(t, t0, fck=30.0, RH=50.0, h0=200.0):
    if t <= t0:
        return 0.0
    fcm = fck + 8
    a1, a2, a3 = (35 / fcm) ** 0.7, (35 / fcm) ** 0.2, (35 / fcm) ** 0.5
    phi_RH = (1 + (1 - RH / 100) / (0.1 * h0 ** (1 / 3)) * a1) * a2
    bH = min(1.5 * (1 + (0.012 * RH) ** 18) * h0 + 250 * a3, 1500 * a3)
    bc = 1.0 if math.isinf(t) else ((t - t0) / (bH + t - t0)) ** 0.3
    return phi_RH * 16.8 / math.sqrt(fcm) / (0.1 + t0 ** 0.2) * bc / 1.05


def _eps124(t, fck=30.0, RH=50.0, h0=200.0, ts=3.0):
    ecd0 = 0.85 * (220 + 110 * 4) * math.exp(-0.12 * (fck + 8) / 10) * 1e-6 * 1.55 * (1 - (RH / 100) ** 3)
    bds = 1.0 if math.isinf(t) else (t - ts) / (t - ts + 0.04 * math.sqrt(h0 ** 3))
    return -(bds * 0.85 * ecd0 + (1 - math.exp(-0.2 * math.sqrt(t))) * 2.5 * (fck - 10) * 1e-6)     # k_h(200) = 0,85


def _relax124(sigma, bisher, dt, fpk=1860.0, rho=2.5):
    """Klasse 2, äquivalente Zeit; sigma ohne Relaxationsverlust [N/mm²], dt [Tage]"""
    mu = sigma / fpk
    a, n = 0.66 * rho * math.exp(9.1 * mu) * 1e-5 * sigma, 0.75 * (1 - mu)
    te = 1000 / 24 * (bisher / a) ** (1 / n) if bisher > 0 else 0.0
    return a * (min(te + dt, 500000 / 24) * 24 / 1000) ** n


class _Schnitt124:
    """Rechteck 30/60, E = 33000, A_p = 10 cm² bei zp [m], stahl [(A_s [m²], z [m])]; N, M [kN, kNm] um z = 0,30 m"""
    def __init__(self, zp=None, stahl=(), kriechen=True, schwinden=True, relax=False, P=1000.0):
        self.Ap = 1e-3 if zp is not None else 0.0
        self.P = P if zp is not None else 0.0
        self.ep = zp - 0.3 if zp is not None else 0.0
        self.st = [(A, z - 0.3) for A, z in stahl]
        self.kriechen, self.schwinden, self.relax = kriechen, schwinden, relax
        self.hist, self.t, self.el, self.sr, self.sp = [], 10.0, (0.0, 0.0), 0.0, 0.0
        self.An = 0.18 - sum(A for A, _ in self.st) - self.Ap
        self.Sn = -sum(A * e for A, e in self.st) - self.Ap * self.ep
        self.In = 0.3 * 0.6 ** 3 / 12 - sum(A * e * e for A, e in self.st) - self.Ap * self.ep ** 2

    def loese(self, N, M, f0, f1, sr):
        """Dehnung und Krümmung bei freier Dehnung f0 + f1·z des Betons und Relaxationsverlust sr [kN/m²]"""
        E, Es, Ep, Ap, ep = 33000e3, 200000e3, 195000e3, self.Ap, self.ep
        a = E * self.An + sum(Es * A for A, _ in self.st) + Ep * Ap
        b = E * self.Sn + sum(Es * A * e for A, e in self.st) + Ep * Ap * ep
        c = E * self.In + sum(Es * A * e * e for A, e in self.st) + Ep * Ap * ep * ep
        r0 = N - self.P + Ap * sr + E * (self.An * f0 + self.Sn * f1)
        r1 = M - self.P * ep + Ap * sr * ep + E * (self.Sn * f0 + self.In * f1)
        d = a * c - b * b
        return (r0 * c - r1 * b) / d, (r1 * a - r0 * b) / d

    def spannung(self, e, k):
        return (self.P / self.Ap + 195000e3 * (e + k * self.ep)) / 1000 if self.Ap else 0.0

    def beginn(self, N, M):
        e, k = self.loese(N, M, 0, 0, 0)
        self.hist, self.el, self.sp = [(10.0, 10.0, e, k)], (e, k), self.spannung(e, k)
        self.kap, self.eps = k, e
        return k

    def schritt(self, t, N, M, merken=False):
        f0 = _eps124(t) - _eps124(10.0) if self.schwinden else 0.0
        f1 = phih = 0.0
        if self.kriechen:
            for ta, tb, d0, d1 in self.hist:
                p = (_phi124(t, ta) + _phi124(t, tb)) / 2
                f0 += p * d0
                f1 += p * d1
            phih = _phi124(t, self.t) / 2
        x, sr = self.el, self.sr
        for _ in range(40):
            g0, g1 = f0 + phih * (x[0] - self.el[0]), f1 + phih * (x[1] - self.el[1])
            e, k = self.loese(N, M, g0, g1, sr * 1000)
            x, sp = (e - g0, k - g1), self.spannung(e, k)
            if self.relax:
                sr = _relax124((self.sp + sp) / 2, self.sr, t - self.t)
        if merken:
            self.hist.append((self.t, t, x[0] - self.el[0], x[1] - self.el[1]))
            self.el, self.sr, self.sp, self.t, self.kap, self.eps = x, sr, sp, t, k, e
        return k

    def ergebnis(self):
        return {'eps': self.eps, 'kap': self.kap, 'sp': self.sp - self.sr, 'sr': self.sr, 'sc_o': 33000 * (self.el[0] - 0.3 * self.el[1]),
                'ss': [200000 * (self.eps + self.kap * z) for _, z in self.st]}


def _zeiten124(t_ende=18250.0, n=100):
    t = [10 + 10 ** (-3 + (math.log10(1e6 if math.isinf(t_ende) else t_ende) + 3) * i / n) for i in range(n + 1)]
    return t + [math.inf] if math.isinf(t_ende) else t


def _schnitt124(M, N=0.0, t_ende=18250.0, n=100, **kw):
    s = _Schnitt124(**kw)
    s.beginn(N, M)
    for t in _zeiten124(t_ende, n):
        s.schritt(t, N, M, True)
    return s.ergebnis()


def _zweifeld124(n=100, **kw):
    """Stützmoment (= Zwangmoment) 2 × 10 m, nur Vorspannung mit konstanter Exzentrizität: ∫ x/L κ dx = 0 in jedem Schritt"""
    gp = [(5 * (1 + s * math.sqrt(0.6)), w) for s, w in ((-1, 5 / 9), (0, 8 / 9), (1, 5 / 9))]
    q = [_Schnitt124(**kw) for _ in gp]
    f = lambda schritt, X: sum(w * x / 10 * schritt(s, X * x / 10) for s, (x, w) in zip(q, gp))
    X = None
    for t in [None] + _zeiten124(n=n):
        g = (lambda s, M: s.beginn(0.0, M)) if t is None else (lambda s, M, t=t: s.schritt(t, 0.0, M))
        X0 = 0.0 if X is None else X
        X1 = X0 + 10.0
        for _ in range(3):                # Sekante, wegen der Relaxation nicht ganz linear
            f0, f1 = f(g, X0), f(g, X1)
            X0, X1 = X1, X1 - f1 * (X1 - X0) / (f1 - f0) if f1 != f0 else X1
            if abs(X1 - X0) < 1e-9:
                break
        X = X1
        for s, (x, _) in zip(q, gp):
            s.beginn(0.0, X * x / 10) if t is None else s.schritt(t, 0.0, X * x / 10, True)
    return X


def _th2_kriechen124(F, q, L=10.0, n=100):
    """w(L/2) nach Th. II. O. mit Kriechen (Spannglied in der Schwerachse, Biegung nur im Beton): Sinusreihe, je Glied
    a = (1 + φ) ∘ (q_m + F k² a) / (EI k⁴), Volterra-Gleichung mit der Trapezregel"""
    EI = 33000e3 * 0.3 * 0.6 ** 3 / 12
    w = 0.0
    for m in range(1, 12, 2):
        k = m * math.pi / L
        c, lam = 4 * q / (m * math.pi) / (EI * k ** 4), F / (EI * k ** 2)
        a = c / (1 - lam)                 # Belastung: elastisch
        s, hist, ta = c + lam * a, [(10.0, 10.0, c + lam * a)], 10.0
        for t in _zeiten124(n=n):
            f = sum((_phi124(t, x) + _phi124(t, y)) / 2 * d for x, y, d in hist)
            ph = _phi124(t, ta) / 2
            # a = s1 + f + ph (s1 − s), s1 = c + lam a
            a = (c * (1 + ph) + f - ph * s) / (1 - lam * (1 + ph))
            s1 = c + lam * a
            hist.append((ta, t, s1 - s))
            s, ta = s1, t
        w += a * math.sin(m * math.pi / 2)
    return w


_K124 = '## Kombination 1'
_ST124 = [(1e-3, 0.55)]
def _pr124(modell, text, soll, tol, f):
    PRUEFUNGEN.append((modell, text, soll, tol, f))
# a) bis c), g): Spannglied in der Schwerachse (exakt), d) exzentrisch: d2beam vernachlässigt die Kopplung (n_p − 1) A_p e_p
for _m, _kw124 in (('t124a_zeit_zentrisch', {}), ('t124b_zeit_relaxation', {'relax': True}),
                ('t124c_nur_relaxation', {'relax': True, 'kriechen': False, 'schwinden': False}),
                ('t124g_unendlich', {'relax': True, 't_ende': math.inf})):
    _e124 = _schnitt124(0.0, zp=0.3, **_kw124)
    _tol124 = 0.1 if _m == 't124g_unendlich' else 0.03
    _pr124(_m, 'Spannglied zentrisch: σ_p nach den Verlusten [N/mm²]', _e124['sp'], _tol124, lambda z: sg_tab(z, _K124, 0.0, 8))
    _pr124(_m, 'Spannglied zentrisch: Verlust aus Relaxation [N/mm²]', -_e124['sr'], _tol124, lambda z: sg_tab(z, _K124, 0.0, 7))
    _pr124(_m, 'Summe σ_p0 + Δσ_p + Δσ_p,c+s + Δσ_p,r − σ_p [N/mm²]', 0.0, 0.021,
           lambda z: sum(sg_tab(z, _K124, 2.5, i) for i in (4, 5, 6, 7)) - sg_tab(z, _K124, 2.5, 8))
    _pr124(_m, 'Verkürzung u(L) [mm]', _e124['eps'] * 1e4, 0.011, lambda z: wert(z, 'Knotenverformungen', '2', 1, _K124))
    _pr124(_m, 'Beton oben am Auflager σ_c [N/mm²]', _e124['sc_o'], 0.011,
           lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), 'Element 1.1  (ideelle')[0][2]))
# a) Durchbiegung: nur der Beton trägt auf Biegung, w = 5 q L⁴ / (384 E I_cn) (1 + φ/1,05) mit I_cn = I_c
_pr124('t124a_zeit_zentrisch', 'w(L/2) = (1 + φ) w_el [mm]', 5 * 20 * 1e4 / 384 / (33000e3 * 0.0054) * (1 + _phi124(18260.0, 10.0)) * 1000, 0.01,
       lambda z: wert(z, 'Knotenverformungen', '3', 2, _K124))
_pr124('t124b_zeit_relaxation', 'PDF: Tabelle Spannglieder mit zehn Spalten, σ_p [N/mm²]', _schnitt124(0.0, zp=0.3, relax=True)['sp'], 0.03,
       lambda z: zahl([r.split() for r in pdf_teil(z) if r.split()[:3] == ['1.1', '2,50', '2,50']][0][8]))
for _s, _M in ((0.0, 0.0), (2.5, 187.5), (5.0, 250.0)):
    _e124 = _schnitt124(_M, zp=0.5, stahl=_ST124, relax=True)
    _pr124('t124d_zeit_exzentrisch', f'Spannglied exzentrisch mit Betonstahl, s = {_s:g} m: σ_p [N/mm²] (mit Kopplung gerechnet)', _e124['sp'], 4.0,
           lambda z, s=_s: sg_tab(z, _K124, s, 8))
    _pr124('t124d_zeit_exzentrisch', f'Spannglied exzentrisch mit Betonstahl, s = {_s:g} m: Relaxation [N/mm²]', -_e124['sr'], 0.15,
           lambda z, s=_s: sg_tab(z, _K124, s, 7))
# e) Umlagerung vom Beton auf den Betonstahl
_e124 = _schnitt124(0.0, N=-1000.0, stahl=[(2e-3, 0.05), (2e-3, 0.55)])
_pr124('t124e_betonstahl', 'Stütze mit Betonstahl: σ_s nach Kriechen und Schwinden [N/mm²]', _e124['ss'][0], 0.02,
       lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), 'Element 1.1  (ideelle')[1][2]))
_pr124('t124e_betonstahl', 'Stütze mit Betonstahl: σ_c [N/mm²]', _e124['sc_o'], 0.006,
       lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), 'Element 1.1  (ideelle')[0][2]))
# f) Zwangmoment über der Mittelstütze, 3 % aus der vernachlässigten Kopplung (schon elastisch)
_X124 = _zweifeld124(zp=0.5, stahl=_ST124, relax=True)
_pr124('t124f_zweifeld', 'Zwangmoment nach Kriechen, Schwinden, Relaxation: |B| = 2 X/L [kN] (mit Kopplung gerechnet)', 2 * _X124 / 10, 0.03 * 2 * _X124 / 10,
       lambda z: abs(wert(z, 'Lagerreaktionen', '2', 2, _K124)))
# h), i) Th. II. O.: w(L/2) = κ0/α² (1/cos(αL/2) − 1), α² = F/EI_i, M = F w; i) ein Element: kubischer Ansatz
_al124 = math.sqrt(1500 / _EIa)
_wh124 = _ka / _al124 ** 2 * (1 / math.cos(_al124 * 5) - 1)
_pr124('t124h_th2_spann', 'Th. II. O. mit Spannglied: w(L/2) [mm]', _wh124 * 1000, 0.01, lambda z: wert(z, 'Knotenverformungen', '7', 2, _K124))
_pr124('t124h_th2_spann', 'Th. II. O. mit Spannglied: M(L/2) = F w [kNm]', 1500 * _wh124, 0.02,
       lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), None, element='1.5')[-1][3]))
def _zeile124(z, x):
    return [r for r in tabelle(ab_ueberschrift(z, _K124), None, element='1') if abs(zahl(r[0]) - x) < 1e-6][0]
_pr124('t124i_th2_spann_ein_teil', 'Th. II. O. mit Spannglied, ein Element: M(L/2) [kNm]', 1500 * _wh124, 0.4, lambda z: zahl(_zeile124(z, 5.0)[3]))
_pr124('t124i_th2_spann_ein_teil', 'Th. II. O. mit Spannglied, ein Element: M(L/2) − F w(L/2) [kNm]', 0.0, 0.01,
       lambda z: zahl(_zeile124(z, 5.0)[3]) - 1500 * zahl(_zeile124(z, 5.0)[5]) / 1000)
# t60f) Th. II. O. ohne äußere Kraft: die Vorspannung im Verbund löst kein Knicken aus, w wie nach Th. I. O.
_pr124('t60f_ideell_th2', 'Th. II. O. ohne äußere Druckkraft: w(L/2) wie Th. I. O. [mm]', _ka * 100 / 8 * 1000, 0.006,
       lambda z: zahl(_zeile124(z, 5.0)[5]))
# j), k) Th. II. O. mit Kriechen
_wj124 = _th2_kriechen124(500.0, 20.0)
_pr124('t124j_th2_kriechen', 'Th. II. O. mit Kriechen: w(L/2) [mm]', _wj124 * 1000, 0.02, lambda z: wert(z, 'Knotenverformungen', '7', 2, _K124))
_pr124('t124j_th2_kriechen', 'Th. II. O. mit Kriechen: M(L/2) = q L²/8 + F w [kNm]', 250 + 500 * _wj124, 0.02,
       lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), None, element='1.5')[-1][3]))
_pr124('t124k_th2_kriechen_ein_teil', 'Th. II. O. mit Kriechen, ein Element: M(L/2) [kNm]', 250 + 500 * _wj124, 0.4, lambda z: zahl(_zeile124(z, 5.0)[3]))
# n), o) dasselbe ohne Stahl (Kriechen über den effektiven Modul)
_pr124('t124n_th2_kriechen_ohne_stahl', 'Th. II. O. mit Kriechen ohne Stahl, ein Element: M(L/2) − q L²/8 − F w(L/2) [kNm]', 0.0, 0.01,
       lambda z: zahl(_zeile124(z, 5.0)[3]) - 250 - 500 * zahl(_zeile124(z, 5.0)[5]) / 1000)
_pr124('t124n_th2_kriechen_ohne_stahl', 'Th. II. O. mit Kriechen ohne Stahl, ein Element: M(L/2) [kNm]', 250 + 500 * _wj124, 0.8, lambda z: zahl(_zeile124(z, 5.0)[3]))
_pr124('t124o_th2_kriechen_ohne_stahl_10', 'Th. II. O. mit Kriechen ohne Stahl: w(L/2) [mm]', _wj124 * 1000, 0.03, lambda z: wert(z, 'Knotenverformungen', '7', 2, _K124))
_pr124('t124o_th2_kriechen_ohne_stahl_10', 'Th. II. O. mit Kriechen ohne Stahl: M(L/2) [kNm]', 250 + 500 * _wj124, 0.03,
       lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), None, element='1.5')[-1][3]))
# l) Kette: kurzzeitige Last nach 18250 Tagen wirkt elastisch, die Verluste bleiben stehen
_pr124('t124l_kette', 'Kette: Zuwachs von σ_p aus q in K2 = n_p M e_p / I_i [N/mm²]', 195 / 33 * 250 * _ie(_PG, 5) / (_EIa / 33000e3) / 1000, 0.02,
       lambda z: sg_tab(z, '## Kombination 2', 5.0, 8) - sg_tab(z, _K124, 5.0, 8))
for _i, _t in ((6, 'Δσ_p,c+s'), (7, 'Δσ_p,r')):
    _pr124('t124l_kette', f'Kette: {_t} in K2 wie in K1 [N/mm²]', 0.0, 0.001,
           lambda z, i=_i: sg_tab(z, '## Kombination 2', 5.0, i) - sg_tab(z, _K124, 5.0, i))
# m) E(t): beim Aufbringen gilt E(10 d)
_Et124 = 33000 * math.exp(0.25 * (1 - math.sqrt(2.8))) ** 0.3
_sct124 = 1000 / (179.0 + 195000 / _Et124)                                 # Druck im Beton [N/mm²], A_cn = 1790 cm²
_pr124('t124m_e_t', 'E(t): σ_p nach dem Vorspannen [N/mm²]', 1000 - 195000 / _Et124 * _sct124, 0.15, lambda z: sg_tab(z, _K124, 0.0, 8))
# b) Näherung EN 1992-1-1, Gl. (5.46): gleiche Größenordnung (Relaxation mit 0,8 Δσ_pr, Alterungsbeiwert 0,8)
def _gl546():
    Ac, ncp, phi = 0.18, 195 / 33, _phi124(18260.0, 10.0)
    sc = (1000.0 - 31.96) * 1e-3 / Ac / 1000 * 1000                  # σ_c,QP [N/mm²]
    pr = _relax124(968.04, 0.0, 18250.0)
    return (-(_eps124(18260.0) - _eps124(10.0)) * 195000 + 0.8 * pr + ncp * phi * sc) / (1 + ncp * 1e-3 / Ac * (1 + 0.8 * phi))
_pr124('t124b_zeit_relaxation', 'Verluste gegen EN 1992-1-1, Gl. (5.46) [N/mm²]', _gl546(), 3.0,
       lambda z: -sg_tab(z, _K124, 0.0, 6) - sg_tab(z, _K124, 0.0, 7))

# t125: Hinweis Betondruckspannung über 0,45 f_ck(t0) bei Belastungsbeginn: (Stab, Alter, σ_c, Grenze) je Hinweis
def _hinweise125(z):
    liste = []
    for r in z:
        t = re.match(r'Hinweis: Stab (\S+): Die Betondruckspannung ist im Alter von (\S+) Tagen mit (\S+) N/mm² größer als 0,45 f_ck\(t₀\) = (\S+) N/mm²', r)
        if t: liste.append((t.group(1), zahl(t.group(2)), zahl(t.group(3)), zahl(t.group(4))))
    return liste
_grenze125 = 0.45 * (38 * math.exp(0.25 * (1 - math.sqrt(2.8))) - 8)
_W125 = 0.3 * 0.6 ** 2 / 6 * 1000
for _m, _n125, _sig125, _gr125, _alter125 in (
        ('t125a_sigma_c_ueber', 1, 250 / _W125, _grenze125, 10),
        ('t125a2_sigma_c_zso_null', 1, 250 / _W125, _grenze125, 10),
        ('t125b_sigma_c_unter', 0, 0, 0, 0),
        ('t125c_sigma_c_parabel', 1, 302.5 / _W125, _grenze125, 10),      # M(5,5 m) = 20·5,5·4,5/2 + 100·0,55
        ('t125d_sigma_c_kette', 1, 375 / _W125, 13.5, 28),
        ('t125e_sigma_c_fachwerk', 1, 2400 / 180, _grenze125, 10),
        ('t125f_sigma_c_bauphasen', 2, 250 / _W125, _grenze125, 10),
        ('t124a_zeit_zentrisch', 1, 1 / (0.18 + (195 / 33 - 1) * 1e-3) + 250 / _W125, _grenze125, 10),
        ('t124c_nur_relaxation', 0, 0, 0, 0)):
    _pr124(_m, 'Hinweis σ_c > 0,45 f_ck(t0): Anzahl', _n125, 0, lambda z: float(len(_hinweise125(z))))
    if _n125 == 0: continue
    _pr124(_m, 'Hinweis σ_c > 0,45 f_ck(t0): σ_c [N/mm²]', _sig125, 0.0051, lambda z: _hinweise125(z)[-1][2])
    _pr124(_m, 'Hinweis σ_c > 0,45 f_ck(t0): Grenze [N/mm²]', _gr125, 0.0051, lambda z: _hinweise125(z)[-1][3])
    _pr124(_m, 'Hinweis σ_c > 0,45 f_ck(t0): Betonalter [Tage]', _alter125, 0, lambda z: _hinweise125(z)[-1][1])
_pr124('t125g_temperatur_zso_null', 'Rechteck mit z_so = 0 in der Datei: u aus T_u = 20 K, T_o = 0 [mm]', 1e-5 * 10 * 5 * 1000, 0.001,
       lambda z: abs(wert(z, 'Knotenverformungen', '2', 1, '## Lastfall 1')))
_pr124('t125e_sigma_c_fachwerk', 'Hinweis σ_c > 0,45 f_ck(t0): zwei Stäbe, ungünstigster Stab 1', 1.0, 0,
       lambda z: float(_hinweise125(z)[0][0] == '1' and any(r.startswith('Die Grenze 0,45 f_ck(t₀) ist in 2 Stäben') for r in z)))

# t126: nichtlineares Kriechen, EN 1992-1-1, Gl. (3.7): unabhängige Rechnung je Querschnitt in Zuwächsen, Faktor aus dem Mittel
# von Schrittanfang und -ende (die App nimmt den Anfang), k_σ = Σ Δσ_c / f_ck(τ), höchstens 1
def _fck126(t):
    return 30.0 if t >= 28 else 38 * math.exp(0.25 * (1 - math.sqrt(28 / t))) - 8
def _faktor126(k):
    return math.exp(1.5 * (min(k, 1.0) - 0.45)) if k > 0.45 else 1.0
class _Schnitt126(_Schnitt124):
    def beginn(self, N, M):
        super().beginn(N, M)
        self.f, self.ks = (0.0, 0.0), self._ks((0.0, 0.0), self.el, 10.0)
    def _ks(self, alt, de, t):
        return tuple(a - 33000 * (de[0] + z * de[1]) / _fck126(t) for a, z in zip(alt, (-0.3, 0.3)))
    def last(self, N, M):
        x = self.loese(N, M, *self.f, 0.0)
        x = (x[0] - self.f[0], x[1] - self.f[1])
        d = (x[0] - self.el[0], x[1] - self.el[1])
        self.hist.append((self.t, self.t, *d)); self.ks = self._ks(self.ks, d, self.t); self.el = x
    def schritt(self, t, N, M, merken=False):
        d0 = d1 = 0.0
        for ta, tb, h0, h1 in self.hist:
            p = (_phi124(t, ta) + _phi124(t, tb) - _phi124(self.t, ta) - _phi124(self.t, tb)) / 2
            d0 += p * h0; d1 += p * h1
        phih, g0, x = _phi124(t, self.t) / 2, _faktor126(max(self.ks)), self.el
        g = g0
        for _ in range(15):
            f = (self.f[0] + g * (d0 + phih * (x[0] - self.el[0])), self.f[1] + g * (d1 + phih * (x[1] - self.el[1])))
            e, k = self.loese(N, M, *f, 0.0)
            x = (e - f[0], k - f[1])
            dx = (x[0] - self.el[0], x[1] - self.el[1])
            ks = self._ks(self.ks, dx, math.sqrt(t * self.t))
            g = (g0 + _faktor126(max(ks))) / 2
        if merken:
            self.hist.append((self.t, t, *dx))
            self.f, self.ks, self.el, self.t, self.eps, self.kap = f, ks, x, t, e, k
        return k
def _schnitt126(N, M, lasten=(), t_ende=18250.0, n=100, **kw):
    """lasten: (Alter, N, M) weitere Laststufen; t_ende ab der letzten Last"""
    s = _Schnitt126(**dict(dict(schwinden=False), **kw))
    s.beginn(N, M)
    t0 = 10.0
    for stufe in list(lasten) + [None]:
        dauer = (stufe[0] - t0) if stufe else t_ende
        for i in range(n + 1):
            s.schritt(t0 + 10 ** (-3 + (math.log10(dauer) + 3) * i / n), N, M, True)
        if stufe:
            t0, N, M = stufe
            s.last(N, M)
    return s
def _relax126(N, l_ende=18250.0, n=150):
    """N(t) bei festgehaltener Dehnung, bezogen auf die Dehnung nach der Belastung"""
    s = _Schnitt126(schwinden=False)
    s.beginn(N, 0.0)
    ziel = s.eps
    for i in range(n + 1):
        t = 10 + 10 ** (-3 + (math.log10(l_ende) + 3) * i / n)
        N0, N1 = N, N * 0.99
        for _ in range(8):
            s.schritt(t, N0, 0.0); e0 = _eps126(s, t, N0)
            e1 = _eps126(s, t, N1)
            if abs(e1 - e0) < 1e-16: break
            N0, N1 = N1, N1 - (e1 - ziel) * (N1 - N0) / (e1 - e0)
        N = N1
        s.schritt(t, N, 0.0, True)
    return N
def _eps126(s, t, N):
    k = copy.copy(s); k.hist = list(s.hist); k.schritt(t, N, 0.0, True)
    return k.eps
def _zweifeld126(q=20.0, m=40, n=25):
    """Stützmoment 2 × 10 m unter q: ∫ x κ dx = 0 (Simpson mit m Abschnitten)"""
    xs = [10 * i / m for i in range(m + 1)]
    gew = [(1 if i in (0, m) else 4 if i % 2 else 2) * 10 / m / 3 for i in range(m + 1)]
    S = [_Schnitt126(schwinden=False) for _ in xs]
    mom = lambda x, X: q * x * (10 - x) / 2 + X * x / 10
    X = -q * 100 / 8
    for s, x in zip(S, xs): s.beginn(0.0, mom(x, X))
    for i in range(n + 1):
        t = 10 + 10 ** (-3 + (math.log10(18250) + 3) * i / n)
        f = lambda Y: sum(w * x * s.schritt(t, 0.0, mom(x, Y)) for w, x, s in zip(gew, xs, S))
        X0, X1 = X, X + 1.0
        for _ in range(3):
            f0, f1 = f(X0), f(X1)
            if abs(f1 - f0) < 1e-16 or abs(f1) < 1e-13: break
            X0, X1 = X1, X1 - f1 * (X1 - X0) / (f1 - f0)
        X = X1
        for s, x in zip(S, xs): s.schritt(t, 0.0, mom(x, X), True)
    return X
def _faktor_text126(z):
    return [zahl(r.split('=')[1]) for r in z if r.startswith('Nichtlineares Kriechen: größter Faktor')]
# a) statisch bestimmt: w = ∫ (1 + φ g(x)) κ_el M̄ dx, M̄ = x/2 bis zur Mitte
_ph126, _EI126 = _phi124(18260.0, 10.0), 33000e3 * 0.0054
def _w126(q, n=2000):
    s = 0.0
    for i in range(n):
        x = (i + 0.5) * 5 / n
        M = q * x * (10 - x) / 2
        s += M / _EI126 * (1 + _ph126 * _faktor126(M / _W125 / _fck126(10))) * x / 2 * 5 / n
    return 2 * s * 1000
_pr124('t126a_nl_kriechen_biegung', 'nichtlineares Kriechen: w(L/2) [mm]', _w126(20.0), 0.03, lambda z: wert(z, 'Knotenverformungen', '7', 2, _K124))
_pr124('t126a_nl_kriechen_biegung', 'nichtlineares Kriechen: größter Faktor φ_nl/φ nach Gl. (3.7)', math.exp(1.5 * (250 / _W125 / _fck126(10) - 0.45)), 0.0006, lambda z: _faktor_text126(z)[0])
_pr124('t126b_nl_kriechen_unter_grenze', 'k_σ < 0,45: w(L/2) wie linear [mm]', 5 * 15 * 1e4 / 384 / _EI126 * (1 + _ph126) * 1000, 0.011, lambda z: wert(z, 'Knotenverformungen', '3', 2, _K124))
_pr124('t126b_nl_kriechen_unter_grenze', 'k_σ < 0,45: kein Hinweis', 0, 0, lambda z: float(len(_hinweise125(z)) + len(_faktor_text126(z))))
_g126 = math.exp(1.5 * (15 / _fck126(10) - 0.45))
for _m, _kn126 in (('t126c_nl_kriechen_druck', '2'), ('t126e_nl_kriechen_fachwerk', '3')):
    _pr124(_m, 'Druck: u(L) = N L/EA (1 + φ_nl) [mm]', -2700 * 10 / (33000e3 * 0.18) * (1 + _ph126 * _g126) * 1000, 0.006, lambda z, k=_kn126: wert(z, 'Knotenverformungen', k, 1, _K124))
    _pr124(_m, 'Druck: Faktor φ_nl/φ', _g126, 0.0006, lambda z: _faktor_text126(z)[0])
# d) von Hand: ε = ε1 [φ(28, 10) g1 + (φ(T, 10) − φ(28, 10)) g2] + ε2 φ(T, 28) g2
_k126 = [2000 / 180 / _fck126(10), 2000 / 180 / _fck126(10) + 1000 / 180 / 30]
_e126 = [2000 / (33000e3 * 0.18), 1000 / (33000e3 * 0.18)]
_T126 = 28.0 + 18250
_u126 = sum(_e126) + _e126[0] * (_phi124(28.0, 10.0) * _faktor126(_k126[0]) + (_phi124(_T126, 10.0) - _phi124(28.0, 10.0)) * _faktor126(_k126[1])) + _e126[1] * _phi124(_T126, 28.0) * _faktor126(_k126[1])
_pr124('t126d_nl_kriechen_zwei_lasten', 'zwei Lasten: u(L) [mm]', -_u126 * 1e4, 0.006, lambda z: wert(z, 'Knotenverformungen', '2', 1, '## Kombination 2'))
_s126 = _schnitt126(-4000.0, 0.0, stahl=[(2e-3, 0.05), (2e-3, 0.55)])
_pr124('t126f_nl_kriechen_betonstahl', 'Betonstahl: σ_s nach dem Kriechen [N/mm²]', 200000 * _s126.eps, 0.3, lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), 'Element 1  (ideelle')[1][2]))
_pr124('t126f_nl_kriechen_betonstahl', 'Betonstahl: σ_c nach dem Kriechen [N/mm²]', 33000 * _s126.el[0], 0.02, lambda z: zahl(tabelle(ab_ueberschrift(z, _K124), 'Element 1  (ideelle')[0][2]))
_pr124('t126g_nl_kriechen_relaxation', 'Relaxation: N am Ende [kN]', _relax126(-3000.0), 3.0, lambda z: wert(z, 'Stabendkräfte', '1', 1, '## Kombination 2'))
_pr124('t126h_nl_kriechen_ueber_fck', 'σ_c > f_ck(t0): Faktor begrenzt auf exp(1,5 · 0,55)', math.exp(0.825), 0.0006, lambda z: _faktor_text126(z)[0])
_pr124('t126h_nl_kriechen_ueber_fck', 'σ_c > f_ck(t0): Hinweis', 1, 0, lambda z: float(sum(r.startswith('Hinweis: Die Betondruckspannung ist größer als f_ck(t₀)') for r in z)))
_X126 = _zweifeld126()
_pr124('t126i_nl_kriechen_zweifeld', 'Zweifeldträger: Stützmoment nach nichtlinearem Kriechen [kNm] (linear −250)', _X126, 0.3, lambda z: zahl([r for r in tabelle(ab_ueberschrift(z, _K124), 'Stabendkräfte') if r[0] == '1.20'][0][6]))


# t127: Bauphasen beim Bernoulli- und beim Schichtenstab (V4.25.0), Kommentare in modelle.py
_TAB127 = ('## Knotenverformungen', '## Lagerreaktionen', '## Stabendkräfte')
def _tabellen127(zeilen):
    """Werte der drei Tabellen: (Abschnitt, Tabelle, Nummer) -> Zahlen; lies() zählt Bauphasen und Kombinationen durch"""
    erg, abschnitt, tab = {}, None, None
    for r in zeilen:
        if re.match(r'## Kombination \d', r): abschnitt, tab = r[3:].strip(), None
        elif r.startswith('## Umhüllende'): abschnitt = None
        elif r.startswith(_TAB127): tab = r[3:18]
        elif r.startswith('##'): tab = None
        elif abschnitt and tab and re.match(r'[\d.]+\t', r):
            f = r.split('\t')
            erg[(abschnitt, tab, f[0].strip())] = [zahl(v) for v in f[1:] if ist_zahl(v)]
    return erg

def _abstand127(a, b, tausch=None, nur=None, tab=None):
    """größte Abweichung der Tabellen von a und b; tausch = Abschnitt in a -> Abschnitt in b (sonst alle, gleicher Name);
    nur = nur die Spalte mit dieser Nummer, tab = nur diese Tabelle"""
    A, B = _tabellen127(a), _tabellen127(b)
    m, n = 0.0, 0
    for (abschnitt, t, nr), werte in A.items():
        if tausch and abschnitt not in tausch: continue
        if tab and not t.startswith(tab): continue
        ziel = B[((tausch or {}).get(abschnitt, abschnitt), t, nr)]
        for i, (x, y) in enumerate(zip(werte, ziel)):
            if nur is not None and i != nur: continue
            m = max(m, abs(x - y)); n += 1
    return m if n > 0 else float('nan')

_T127 = (('t30a_bau_stiel_riegel_soll', 'bsn'), ('t30a2_bau_stiel_riegel_ohne_versatz', 'bn'), ('t30a3_bau_stiel_riegel_lage', 'bsn'),
         ('t30b_bau_kragarm_fachwerkstab', 'bn'), ('t30d_bau_gelenk_schliessen', 'bsn'), ('t30d2_bau_gelenk_oeffnen', 'bn'),
         ('t30e_bau_spriesse', 'bsn'), ('t30f_bau_lager_setzen_entfernen', 'bsn'), ('t30g_bau_linear_ueberlagert', 'bsn'),
         ('t30h_bau_faktor', 'bn'), ('t30j_bau_gelenk_knotenverformung', 'bn'), ('t30i_bau_rahmen_zweistoeckig', 'bn'),
         ('t55b_erdbeben_bau_verband_ausgebaut', 'bs'))
_ART127 = {'b': 'Bernoulli 2', 's': 'Schichtenstab 2 linear', 'n': 'Schichtenstab 2, nichtlineare Rechnung', 't': 'Timoshenko'}
for _q, _arten in _T127:
    for _a in _arten:
        # multimodal (t55b) zählen auch die Eigenformen der inneren Freiheitsgrade
        PRUEFUNGEN.append((f't127a_{_q.split("_")[0]}_{_a}', f'{_ART127[_a]} wie Timoshenko: größte Abweichung', 0.0, 0.0201 if 't55' in _q else 0.0101,
                           lambda z, q=_q: _abstand127(zwilling(q), z)))
for _q in ('t30a', 't30d', 't30e'):
    for _a in 'bs':
        PRUEFUNGEN.append((f't127a_{_q}_2{_a}', f'Th. II. O.: {_ART127[_a]} wie Timoshenko: größte Abweichung', 0.0, 0.0101,
                           lambda z, q=_q: _abstand127(zwilling(f't127a_{q}_2t'), z)))
    # Art B (von Kármán) enthält die Verkürzung der Achse aus der Krümmung, darum nur die Lagerkräfte und -momente
    PRUEFUNGEN.append((f't127a_{_q}_2n', f'Th. II. O.: {_ART127["n"]} (Art B): Lagermoment wie Timoshenko', 0.0, 0.35,
                       lambda z, q=_q: _abstand127(zwilling(f't127a_{q}_2t'), z, nur=2, tab='Lagerreak')))
for _q in ('t32a_zv_bau_spriesse', 't32d_zv_bau_noch_nicht_eingebaut'):
    for _a in 'bs':
        PRUEFUNGEN.append((f't127a_{_q.split("_")[0]}_{_a}', f'Zeitverlauf: {_ART127[_a]} wie Timoshenko, abweichende Werte', 0.0, 0.0,
                           lambda z, q=_q: _t94_abweichungen(z, q, '## Zeitverlauf')))
PRUEFUNGEN.append(('t127b1_riss_eine_phase', 'gerissen: eine Bauphase wie direkt: größte Abweichung', 0.0, 0.0101,
                   lambda z: _abstand127(z, z, {'Kombination 1': 'Kombination 2'})))
for _m, _text in (('t127b2_riss_hilfslager_ausbauen', 'Hilfslager'), ('t127b3_riss_hilfsstuetze_ausbauen', 'Hilfsstütze'),
                  ('t127b9_riss_hilfslager_th2', 'Th. II. O. (Art B): Hilfslager')):
    PRUEFUNGEN.append((_m, f'gerissen: {_text} ausgebaut wie direkt ohne Stütze: größte Abweichung', 0.0, 0.0201,
                       lambda z: _abstand127(z, z, {'Kombination 2': 'Kombination 3'})))
# Zuwachs in der Grafik beim Ausbau: Moment und gerissen die Stahlspannung als Differenz der Zustände B2 und B1
for _m in ('t127b2_riss_hilfslager_ausbauen', 't127b3_riss_hilfsstuetze_ausbauen'):
    PRUEFUNGEN.append((_m, 'Zuwachs des Moments in Feldmitte von B1 zu B2 (Grafik) wie Differenz der Stabendkräfte', 0.0, 0.0101,
                       lambda z: float(bau_stab(z, 2, True, '12', 4)) - (wert(z, 'Stabendkräfte', '1.12', 6, '## Kombination 2') - wert(z, 'Stabendkräfte', '1.12', 6, '## Kombination 1'))))
    PRUEFUNGEN.append((_m, 'Zuwachs der Stahlspannung in Feldmitte = B2 - B1 [N/mm²]', 0.0, 0.00001,
                       lambda z: (lambda s: s[2] - (s[0] - s[1]))([float(r.split('\t')[5]) for r in z if r.startswith('SP\t')])))
PRUEFUNGEN.append(('t127b4_riss_zwei_kombinationen', 'zwei Kombinationen ab B1, Reihenfolge vertauscht: größte Abweichung', 0.0, 0.0,
                   lambda z: _abstand127(z, zwilling('t127b5_riss_zwei_kombinationen_vertauscht'), {'Kombination 1': 'Kombination 1', 'Kombination 2': 'Kombination 3', 'Kombination 3': 'Kombination 2'})))
PRUEFUNGEN.append(('t127b4_riss_zwei_kombinationen', 'wie die Kette von Kombinationen ohne Bauphase: größte Abweichung', 0.0, 0.0101,
                   lambda z: _abstand127(z, zwilling('t127b6_riss_kette'))))
# noch nicht eingebaute Stäbe fehlen in allen Tabellen der Bauphase, auch in denen des Schichtenstabs
for _a in 'sn':
    PRUEFUNGEN.append((f't127a_t30a_{_a}', 'Tabellen zu Stab 2 in B1 (noch nicht eingebaut)', 0.0, 0.0,
                       lambda z: float(zaehle(z[z.index('## Kombination 1'):z.index('## Kombination 2')], '## Element 2'))))
    PRUEFUNGEN.append((f't127a_t30a_{_a}', 'Tabellen zu Stab 2 in B2 vorhanden', 1.0, 0.0,
                       lambda z: float(zaehle(z[z.index('## Kombination 2'):], '## Element 2') > 0)))
for _m, _soll in (('t127b7_fliessen_entlasten', 1.0), ('t127b8_fliessen_ohne_entlasten', 0.0), ('t127b4_riss_zwei_kombinationen', 0.0)):
    PRUEFUNGEN.append((_m, 'Hinweis „Entlastung nach dem Fließen“', _soll, 0.0, lambda z: float(zaehle(z, 'der vorher geflossen ist') > 0)))
PRUEFUNGEN.append(('t127b7_fliessen_entlasten', 'Entlastung: volle Last in B2 erreicht, keine Meldung', 0.0, 0.0, lambda z: float(zaehle(z, 'die Last konnte nicht voll aufgebracht werden'))))

# t128: Th. II. O., Stab an einen schon verschobenen Knoten einbauen, Sollwerte aus nachrechnung/t128_nachrechnung.py
for _m, _ma, _mb, _ub1, _ub2 in (('t128a1', 722.062, 297.717, 45.663, 97.381), ('t128a2', 702.514, 297.778, 44.444, 94.719),
                                 ('t128b1', 407.629, -14.852, 45.663, 44.962), ('t128b2', 398.692, -14.444, 44.444, 43.785)):
    for _a in 'tbsn':
        _name = f'{_m}_einbau_th2_{_a}'
        PRUEFUNGEN.append((_name, f'{_ART127[_a]}: B2: M_A [kNm]', -_ma, 0.03, lambda z: tabellenwert(z, 2, 'Lagerreaktionen', '1', 3)))
        PRUEFUNGEN.append((_name, f'{_ART127[_a]}: B2: Moment am Anfang des neuen Stabs [kNm]', -_mb, 0.03, lambda z: tabellenwert(z, 2, 'Stabendkräfte', '2', 3)))
        PRUEFUNGEN.append((_name, f'{_ART127[_a]}: B1: u_B [mm]', _ub1, 0.02, lambda z: tabellenwert(z, 1, 'Knotenverformungen', '2', 1)))
        PRUEFUNGEN.append((_name, f'{_ART127[_a]}: B2: u_B [mm]', _ub2, 0.02, lambda z: tabellenwert(z, 2, 'Knotenverformungen', '2', 1)))
for _a in 'tbsn':
    PRUEFUNGEN.append((f't127a_t30a_2{_a}', f'Th. II. O.: {_ART127[_a]}: B2: M_A wie t128a1 [kNm]', -722.062, 0.03,
                       lambda z: tabellenwert(z, 2, 'Lagerreaktionen', '1', 3)))


# t129: Kriechen und Schwinden beim Schichtenstab mit linearem Material (V4.26.0), Kommentare in modelle.py
for _q in ('t31a_kriechen_einfeldtraeger', 't31a2_kriechen_einfeldtraeger_gleichlast', 't31a3_kriechen_e_t', 't31b_kriechen_schwinden_stuetze',
           't31c_kriechen_rueckkriechen', 't31c2_kriechen_relaxation', 't31d3_kriechen_h0_polygon', 't31e2_kriechen_zweifeldrahmen_e_t',
           't31g_kriechen_bis_unendlich', 't31g2_kriechen_bauablauf_bis_unendlich', 't31h_kriechen_rahmen_drei_stuetzen',
           't125a_sigma_c_ueber', 't125f_sigma_c_bauphasen', 't124o_th2_kriechen_ohne_stahl_10'):
    PRUEFUNGEN.append(('t129a_' + _q.split('_')[0], 'Schichtenstab 2 mit Kriechen wie Timoshenko: größte Abweichung', 0.0, 0.0101,
                       lambda z, q=_q: _abstand127(zwilling(q), z)))
PRUEFUNGEN.append(('t129a_t32c', 'Zeitverlauf nach dem Kriechen: Schichtenstab 2 wie Timoshenko, abweichende Werte', 0.0, 0.0,
                   lambda z: _t94_abweichungen(z, 't32c_zv_kriechen', '## Zeitverlauf')))
for _q in ('t129b1_stahl_unten', 't129b2_druck_biegung', 't129b3_schichtenstab_1', 't129b4_zweifeld', 't129b5_th2', 't129b6_e_t', 't129b7_unendlich',
           't129b8_schwinden_vorher', 't129b10_senkung', 't129b11_kette'):
    PRUEFUNGEN.append((_q + '_s', 'Beton und Stahl: Schichtenstab wie Timoshenko: größte Abweichung', 0.0, 0.0301 if 'th2' in _q else 0.0101,
                       lambda z, q=_q: _abstand127(zwilling(q + '_t'), z)))
# ein Element nach Th. II. O.: der Schichtenstab trifft die Lösung mit zehn Elementen genauer als der Timoshenko-Stab
PRUEFUNGEN.append(('t129a_t124n', 'Th. II. O., ein Element: Enddrehung wie mit zehn Elementen (t124o) [mrad]', 0.0, 0.0101,
                   lambda z: tabellenwert(z, 1, 'Knotenverformungen', '1', 3) - tabellenwert(zwilling('t124o_th2_kriechen_ohne_stahl_10'), 1, 'Knotenverformungen', '1', 3)))
# unabhängige Querschnittsrechnung: Anteile der Betondehnung in Feldmitte [‰]
def _dehnung129(z, hoehe, i):
    """i = 0 aus σ, 1 Kriechen, 2 Schwinden, in Feldmitte"""
    t = z[[n for n, r in enumerate(z) if r.startswith('## Dehnungen des Betons')][0]:]
    k = [n for n, r in enumerate(t) if r.split('\t')[0] == hoehe][0]
    return zahl(t[k + i].split('\t')[3])
for _m, _kw129, _N129 in (('t129b1_stahl_unten_s', {'stahl': [(1e-3, 0.55)]}, 0.0), ('t129b2_druck_biegung_s', {'stahl': [(2e-3, 0.05), (2e-3, 0.55)]}, -1000.0)):
    _r129 = _schnitt124(250.0, N=_N129, **_kw129)
    for _h129, _zz129 in (('0,0', -0.3), ('60,0', 0.3)):
        _ges129 = _r129['eps'] + _zz129 * _r129['kap']
        _cs129 = _eps124(18260.0) - _eps124(10.0)
        PRUEFUNGEN.append((_m, f'Schwinden bei z = {_h129} cm [‰]', _cs129 * 1000, 0.0002, lambda z, h=_h129: _dehnung129(z, h, 2)))
        PRUEFUNGEN.append((_m, f'Summe der drei Anteile bei z = {_h129} cm, Querschnittsrechnung [‰]', _ges129 * 1000, 0.002, lambda z, h=_h129: sum(_dehnung129(z, h, i) for i in range(3))))
    PRUEFUNGEN.append((_m, 'Anteil aus σ oben, Querschnittsrechnung [‰]', _r129['sc_o'] / 33, 0.001, lambda z: _dehnung129(z, '0,0', 0)))
# beidseitig eingespannt, ΔT = 0/20 K, q, Kriechen und Schwinden: unabhängige Rechnung (voll festgehaltener mittlerer Querschnitt)
def _zwang129():
    """N und Einspannmoment um die ideelle Achse; Stahl mit α_T = 1,2e-5"""
    def spannung(frei, schwinden):     # σ/E bei festgehaltener Gesamtdehnung, Trapezregel
        s, ta = -frei, 10.0
        hist = [(10.0, 10.0, s)]
        for t in _zeiten124(n=200):
            f = sum((_phi124(t, x) + _phi124(t, y)) / 2 * d for x, y, d in hist)
            ph = _phi124(t, ta) / 2
            cs = _eps124(t) - _eps124(10.0) if schwinden else 0.0
            s1 = (ph * s - f - frei - cs) / (1 + ph)
            hist.append((ta, t, s1 - s))
            s, ta = s1, t
        return s
    E, Es, As, e = 33000e3, 200000e3, 1e-3, 0.25
    s0, s1 = spannung(1e-4, True), spannung(2e-4 / 0.6, False)
    st = -1.2 * (1e-4 + 2e-4 / 0.6 * e)
    N = E * ((0.18 - As) * s0 - As * e * s1) + Es * As * st
    M = E * (-As * e * s0 + (0.0054 - As * e * e) * s1) + Es * As * st * e
    nAs = (Es / E - 1) * As
    return N, M - N * nAs * e / (0.18 + nAs) - 20 * 100 / 12
_N129, _M129 = _zwang129()
PRUEFUNGEN.append(('t129b9_temperatur_s', 'Zwang aus Temperatur und Schwinden mit Kriechen: N [kN]', _N129, 1.0, lambda z: tabellenwert(z, 1, 'Stabendkräfte', '1', 1)))
PRUEFUNGEN.append(('t129b9_temperatur_s', 'Zwang aus Temperatur und Schwinden mit Kriechen: M_A [kNm]', _M129, 0.1, lambda z: tabellenwert(z, 1, 'Stabendkräfte', '1', 3)))
PRUEFUNGEN.append(('t129c1_voute', 'Voute: w = w_el (1 + φ/1,05) [mm]', 0.0, 0.03,
                   lambda z: tabellenwert(z, 2, 'Knotenverformungen', '2', 2) - tabellenwert(z, 1, 'Knotenverformungen', '2', 2) * (1 + _phi124(18260.0, 10.0, h0=300.0))))

# t130: Temperatur beim Timoshenko-Stab mit Bewehrung bzw. Spannglied (V4.26.1), Kommentare in modelle.py
PRUEFUNGEN.append(('t129b9_temperatur_s', 'Temperatur mit Kriechen: Schichtenstab wie Timoshenko: größte Abweichung', 0.0, 0.0101, lambda z: _abstand127(zwilling('t129b9_temperatur_t'), z)))
for _m in ('t130a_fest', 't130b_einfeld', 't130c_th2'):
    PRUEFUNGEN.append((_m + '_s', 'Temperatur, Beton und Stahl: Schichtenstab wie Timoshenko: größte Abweichung', 0.0, 0.0301 if 'th2' in _m else 0.0101,
                       lambda z, q=_m: _abstand127(zwilling(q + '_t'), z)))
def _zeile130(z, ue, element, x):
    """wie zeile113, in Kombinationen heißt die Überschrift „## Element 1 ,  Kombination 1“"""
    z2 = ab_ueberschrift(z, ue)
    for i, r in enumerate(z2):
        if r.split(',')[0].strip() != f'## Element {element}': continue
        for zeile in z2[i + 2:]:
            if zeile.startswith('##'): break
            r2 = zeile.split('\t')
            if abs(zahl(r2[0]) - x) < 0.006: return [zahl(v) for v in r2[:7]]
    raise ValueError(f'{ue}, Element {element}, x = {x} fehlt')
def _sigma130(z, ue, element, text, spalte):
    """Zeile der Tabelle Schichtspannungen, deren zweite Spalte mit text anfängt"""
    z2 = ab_ueberschrift(ab_ueberschrift(z, ue), '## Schichtspannungen σ [N/mm²]')
    i = [n for n, r in enumerate(z2) if r.startswith(f'## Element {element} ')][0]
    return zahl([r.split('\t') for r in z2[i:] if r.split('\t')[1:2] and r.split('\t')[1].startswith(text)][0][2 + spalte])
for _m, _x130, _e130 in (('t130a_fest', 5.0, '1'), ('t130c_th2', 1.0, '1.5')):
    _ue130 = '## Kombination 1'
    for _i, _t130, _tol130 in ((1, 'N [kN]', 0.0101), (3, 'M [kNm]', 0.0301), (4, 'u [mm]', 0.0011), (5, 'w [mm]', 0.0051)):
        PRUEFUNGEN.append((_m + '_r', f'Temperatur: Rubin-Stab wie Timoshenko, {_t130}', 0.0, _tol130,
                           lambda z, q=_m, u=_ue130, e=_e130, x=_x130, i=_i: _zeile130(z, u, e, x)[i] - _zeile130(zwilling(q + '_t'), u, e, x)[i]))
# von Hand: Beton mit α_c T(z), Stahl mit α_s T(z_s), Spannglied e(x) ab z_i; N_T, M_T der behinderten Dehnung
def _zwang130(To, Tu, zp=None):
    """N_T [kN], M_T [kNm] um z_i für den festgehaltenen Querschnitt, EA, EI"""
    dT = (Tu - To) / 0.6; Ts = To + dT * _izi; es = 0.55 - _izi
    EA = _IE * 1000 * (0.18 + _in * 1e-3); EI = _IE * 1000 * _iIc
    N = EA * 1e-5 * Ts + _IES * 0.2e-5 * (Ts + dT * es); M = EI * 1e-5 * dT + _IES * 0.2e-5 * (Ts + dT * es) * es
    if zp is not None:
        e = zp - _izi; A = _IE * 1000 * _inp * 1e-3
        EA += A; N += A * 1e-5 * Ts + _IEP * 0.2e-5 * (Ts + dT * e)
        EI += A * e * e; M += A * e * e * 1e-5 * dT + _IEP * 0.2e-5 * (Ts + dT * e) * e
    return N, M, EA, EI
for _m, _zp130 in (('t130a_fest_t', None), ('t130d_spann_fest', 0.5)):
    for _lf130, _T130 in ((1, (0.0, 20.0)), (2, (20.0, 20.0))):
        _w130 = _zwang130(*_T130, _zp130)
        _q130 = 20.0 * 100 / 24 if _lf130 == 2 and _zp130 is None else 0.0
        _u130 = f'## Lastfall {_lf130}'
        PRUEFUNGEN.append((_m, f'eingespannt, T_o/T_u = {_T130[0]:g}/{_T130[1]:g} K: N [kN]', -_w130[0], 0.0101, lambda z, u=_u130: _zeile130(z, u, '1', 5.0)[1]))
        PRUEFUNGEN.append((_m, f'eingespannt, T_o/T_u = {_T130[0]:g}/{_T130[1]:g} K: M(L/2) [kNm]', _q130 - _w130[1], 0.0101, lambda z, u=_u130: _zeile130(z, u, '1', 5.0)[3]))
        if _zp130: PRUEFUNGEN.append((_m, f'eingespannt, LF {_lf130}: σ_p = −E_p α_s T(z_p) [N/mm²]', -195000 * 1.2e-5 * (_T130[0] + (_T130[1] - _T130[0]) * 0.5 / 0.6), 0.0101,
                                      lambda z, u=_u130: _sigma130(z, u, '1', 'Spannglied', 1)))
# e) Parabel, Einfeldträger: I_i mit dem Mittel von e² wie im Stab
_EI130 = _iEI(_PP, 0, 10)
def _kappa130(x):
    e = _ie(_PP, x); T = 20 * (_izi + e) / 0.6; Ts = 20 * 55 / 60
    return 1e-5 * 20 / 0.6 + (_IES * 0.2e-5 * Ts * (0.55 - _izi) + _IEP * 0.2e-5 * T * e) / _EI130
def _w130e(x): return _simpson(lambda s: s * (10 - x) / 10 * _kappa130(s), 0, x) + _simpson(lambda s: x * (10 - s) / 10 * _kappa130(s), x, 10)
for _x130 in (2.0, 5.0):          # x = 2 m: Verformung im Element, der Stab ist in Feldmitte geteilt
    PRUEFUNGEN.append(('t130e_spann_parabel', f'Einfeldträger, Spannglied Parabel: w({_x130:g} m) = ∫ M̄ κ dx [mm]', _w130e(_x130) * 1000, 0.0011, lambda z, x=_x130: _zeile130(z, '## Lastfall 1', '1.1', x)[5]))
PRUEFUNGEN.append(('t130e_spann_parabel', 'Einfeldträger, statisch bestimmt: N = 0 [kN]', 0.0, 0.0011, lambda z: _zeile130(z, '## Lastfall 1', '1.1', 5.0)[1]))
def _sp130(x):
    """σ_p [N/mm²] im Einfeldträger (N = M = 0) aus Dehnung und Krümmung des Querschnitts"""
    e = _ie(_PP, x); dT = 20 / 0.6; T = dT * (_izi + e)
    eps = 1e-5 * dT * _izi + (_IES * 0.2e-5 * 20 * 55 / 60 + _IEP * 0.2e-5 * T) / (_IE * 1000 * _iA)
    return 195000 * (eps + _kappa130(x) * e - 1.2e-5 * T)
for _s130 in (0.0, 2.5, 5.0):
    PRUEFUNGEN.append(('t130e_spann_parabel', f'Einfeldträger, s = {_s130:g} m: Eigenspannung σ_p [N/mm²]', _sp130(_s130), 0.0101, lambda z, s=_s130: _sigma130(z, '## Lastfall 1', '1.1', 'Spannglied', int(s / 2.5))))
# f) Zeitschritt ohne Dauer: wie d in der Kombination
for _i, _t130 in ((1, 'N [kN]'), (3, 'M [kNm]')):
    PRUEFUNGEN.append(('t130f_spann_zeitschritt', f'Zeitschritte mit Dauer 0,001 Tage wie elastisch: {_t130}', 0.0, 0.0301,
                       lambda z, i=_i: _zeile130(z, '## Kombination 1', '1', 5.0)[i] - _zeile130(zwilling('t130d_spann_fest'), '## Kombination 1', '1', 5.0)[i]))
PRUEFUNGEN.append(('t130f_spann_zeitschritt', 'Zeitschritte mit Dauer 0,001 Tage wie elastisch: σ_p [N/mm²]', 0.0, 0.0101,
                   lambda z: _sigma130(z, '## Kombination 1', '1', 'Spannglied', 1) - _sigma130(zwilling('t130d_spann_fest'), '## Kombination 1', '1', 'Spannglied', 1)))

# t131: Kriechen und Schwinden beim Schichtenstab mit Rissen (V4.27.0), Kommentare in modelle.py. Sollwerte aus
# nachrechnung/schicht_kriechen_riss.py (unabhängig, Streifen und Halbieren), Enddrehung = κ L/2 bzw. Durchbiegung in der Mitte
def _verlauf131(z, k='K1'):
    """Zeilen der Tabelle Laststeigerung: [(Nr., λ, Verformung, Ereignis)]"""
    erg = []
    for r in z:
        f = r.split('\t')
        if len(f) >= 4 and f[0].isdigit() and f[1] == k and re.match(r'-?[\d.]+,\d{3}$', f[3]):
            erg.append((int(f[0]), zahl(f[2]), abs(zahl(f[3])), f[4] if len(f) > 4 else ''))
    return erg
def _tage131(ereignis):
    return zahl(re.search(r't = ([\d.,]+)', ereignis).group(1))
for _m, _art, _anfang, _ende, _tol in (
        ('t131a1_m100_kriechen', 'M = 100 kNm, Kriechen', 9.116, 12.675, 0.005), ('t131a2_m100_schwinden', 'M = 100 kNm, Kriechen und Schwinden', 9.116, 15.402, 0.005),
        ('t131a3_m30_kriechen', 'M = 30 kNm, bleibt ungerissen', 0.794, 2.279, 0.003), ('t131a4_m30_schwinden', 'M = 30 kNm, reißt durch das Schwinden', 0.794, 6.420, 0.05),
        ('t131b1_zuggurt_schwinden', 'Zuggurt', 8.065, 14.307, 0.01), ('t131c1_nichtlineares_kriechen', 'N und M, Kriechen nach Gl. (3.7)', 2.701, 6.206, 0.005),
        ('t131c2_lineares_kriechen', 'N und M, lineares Kriechen', 2.701, 6.172, 0.005), ('t131d1_junger_beton', 'Betonalter 3,5 Tage, E(t) und f_ctm(t)', 2.704, 7.865, 0.01),
        ('t131e1_stuetze_haelt', 'Stütze F = 300 kN, Th. II. O.', 1.733, 5.172, 0.01), ('t131e2_stuetze_700', 'Stütze F = 700 kN, Th. II. O.', 4.609, 14.805, 0.02),
        ('t131e3_stuetze_lang', 'Stütze L = 8 m, F = 800 kN, Th. II. O.', 11.003, 48.47, 0.6), ('t131f1_balken', 'Einfeldträger mit Gleichlast', 11.175, 20.199, 0.06),
        ('t131g1_abfallender_ast', 'abfallender Ast', 2.337, 8.676, 0.01)):
    PRUEFUNGEN.append((_m, f'{_art}: Verformung am Anfang [mrad bzw. mm]', _anfang, max(0.006, _anfang * 0.005),
                       lambda z: [v for v in _verlauf131(z) if 't = ' not in v[3]][-1][2]))
    PRUEFUNGEN.append((_m, f'{_art}: Verformung am Ende [mrad bzw. mm]', _ende, _tol, lambda z: _verlauf131(z)[-1][2]))
# EN 1992-1-1, 7.4.3 (Zustand II, E_c,eff = E_cm/(1 + φ), κ_cs = ε_cs α_e S/I): Druckbereich linear statt Parabel, darum gröber
def _en743_131(schwinden):
    import importlib.util
    spec = importlib.util.spec_from_file_location('riss131', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nachrechnung', 'schicht_kriechen_riss.py'))
    r = importlib.util.module_from_spec(spec); spec.loader.exec_module(r)
    b, d, As, M = 0.3, 0.45, 12.566e-4, 0.1
    Ec = 33000 / (1 + r.phi(18278.0, 28.0, 187.5) / 1.05)
    a = 200000 / Ec
    x = (-a * As + math.sqrt((a * As) ** 2 + 2 * b * a * As * d)) / b
    I = b * x ** 3 / 3 + a * As * (d - x) ** 2
    k = M / (Ec * I)
    if schwinden: k += -(r.eps_cs(18278.0, 187.5) - r.eps_cs(28.0, 187.5)) * a * As * (d - x) / I
    return k * 3000
PRUEFUNGEN.append(('t131a1_m100_kriechen', 'wie EN 1992-1-1, 7.4.3 im Zustand II [mrad]', _en743_131(False), 0.15, lambda z: _verlauf131(z)[-1][2]))
PRUEFUNGEN.append(('t131a2_m100_schwinden', 'wie EN 1992-1-1, 7.4.3 mit Schwinden [mrad]', _en743_131(True), 0.15, lambda z: _verlauf131(z)[-1][2]))
PRUEFUNGEN.append(('t131a4_m30_schwinden', 'Riss durch Schwinden nach … Tagen', 355.0, 15.0, lambda z: _tage131([v for v in _verlauf131(z) if 'Riss' in v[3]][0][3])))
PRUEFUNGEN.append(('t131a3_m30_kriechen', 'kein Riss', 0.0, 0.0, lambda z: float(sum('Riss' in v[3] for v in _verlauf131(z)))))
def _sp131(z, i):
    return float([r for r in z if r.startswith('SP\t')][0].split('\t')[i])
PRUEFUNGEN.append(('t131b1_zuggurt_schwinden', 'Stahlspannung im Riss [N/mm²]', 206.79, 0.1, lambda z: _sp131(z, 5)))
PRUEFUNGEN.append(('t131b1_zuggurt_schwinden', 'Rissbreite w = s_r (ε_sm − ε_cm − ε_cs) [mm]', 0.1170, 0.0002, lambda z: _sp131(z, 10)))
PRUEFUNGEN.append(('t131b1_zuggurt_schwinden', 'PDF: Zeile „aus σ und Rissen“', 1.0, 0.0, lambda z: float(zaehle(z[z.index('=====PDF====='):], 'aus σ und Rissen') > 0)))
PRUEFUNGEN.append(('t131b1_zuggurt_schwinden', 'PDF: „mit den Rissen der nichtlinearen Rechnung“', 1.0, 0.0, lambda z: float(zaehle(z[z.index('=====PDF====='):], 'mit den Rissen der nichtlinearen') > 0)))
PRUEFUNGEN.append(('t131c3_nichtlinear_material_linear', 'lineares Material mit Gl. (3.7) kriecht mehr als linear: Faktor > 1', 1.0, 0.0, lambda z: float(zaehle(z, 'größter Faktor φ_nl/φ') > 0)))
PRUEFUNGEN.append(('t131d2_junger_beton_ohne_alter', 'mit f_ctm statt f_ctm(3,5 Tage) reißt er erst später [Tage > 0]', 1.0, 0.0,
                   lambda z: float(_tage131([v for v in _verlauf131(z) if 'Riss' in v[3]][0][3]) > 30.0)))
PRUEFUNGEN.append(('t131e4_stuetze_kriechknicken', 'Kriechknicken: letztes Gleichgewicht nach … Tagen', 840.0, 30.0, lambda z: _tage131(_verlauf131(z)[-1][3])))
PRUEFUNGEN.append(('t131e4_stuetze_kriechknicken', 'Meldung „Abbruch beim Kriechen“', 1.0, 0.0, lambda z: float(zaehle(z, 'Abbruch beim Kriechen nach t =') > 0)))
for _m, _art in (('t131f2_balken_halber_schritt', 'halbe Schrittweite'), ('t131f3_balken_halbe_schicht', 'halbe Schichtdicke')):
    PRUEFUNGEN.append((_m, f'{_art}: Durchbiegung gegen f1 [mm]', 0.0, 0.05, lambda z: _verlauf131(z)[-1][2] - _verlauf131(zwilling('t131f1_balken'))[-1][2]))
PRUEFUNGEN.append(('t131f4_balken_ohne_zeit', 'ohne Dauer wie ohne Kriechwerte: größte Abweichung', 0.0, 0.0, lambda z: _abstand127(zwilling('t131f5_balken_ohne_kriechwerte'), z)))
PRUEFUNGEN.append(('t131h1_bauphasen', 'Bauphasen wie Kette von Kombinationen, Ende [mm]', 0.0, 0.0011, lambda z: _verlauf131(z, 'B2')[-1][2] - _verlauf131(zwilling('t131h2_kette'), 'K2')[-1][2]))
PRUEFUNGEN.append(('t131i_weg', 'Formulierung „weg“ wie gemischt [mrad]', 0.0, 0.0021, lambda z: _verlauf131(z)[-1][2] - _verlauf131(zwilling('t131a4_m30_schwinden'))[-1][2]))

# t132: Spannglied im Verbund mit Kriechen, Schwinden und Relaxation beim Schichtenstab (V4.28.0), Kommentare in modelle.py
for _q in ('t124a_zeit_zentrisch', 't124b_zeit_relaxation', 't124c_nur_relaxation', 't124g_unendlich', 't124m_e_t', 't124j_th2_kriechen'):
    PRUEFUNGEN.append(('t132a_' + _q.split('_')[0], 'Spannglied in der Schwerachse: Schichtenstab wie Timoshenko: größte Abweichung', 0.0, 0.0201 if 't124j' in _q else 0.0101,
                       lambda z, q=_q: _abstand127(zwilling(q), z)))
    if _q != 't124j_th2_kriechen':
        for _i, _t in ((6, 'Δσ_p,c+s'), (7, 'Δσ_p,r'), (8, 'σ_p')):
            PRUEFUNGEN.append(('t132a_' + _q.split('_')[0], f'{_t} wie Timoshenko [N/mm²]', 0.0, 0.0101,
                               lambda z, q=_q, i=_i: sg_tab(z, _K124, 0.0, i) - sg_tab(zwilling(q), _K124, 0.0, i)))
PRUEFUNGEN.append(('t132a_t124b', 'Verluste gegen EN 1992-1-1, Gl. (5.46) [N/mm²]', _gl546(), 3.0, lambda z: -sg_tab(z, _K124, 0.0, 6) - sg_tab(z, _K124, 0.0, 7)))
# exzentrisch, mit der Kopplung von Dehnung und Krümmung
for _s, _M in ((0.0, 0.0), (2.5, 187.5), (5.0, 250.0)):
    _e132 = _schnitt124(_M, zp=0.5, stahl=_ST124, relax=True)
    PRUEFUNGEN.append(('t132b_t124d', f'Spannglied exzentrisch, s = {_s:g} m: σ_p, Querschnittsrechnung [N/mm²]', _e132['sp'], 0.05, lambda z, s=_s: sg_tab(z, _K124, s, 8)))
    PRUEFUNGEN.append(('t132b_t124d', f'Spannglied exzentrisch, s = {_s:g} m: Relaxation, Querschnittsrechnung [N/mm²]', -_e132['sr'], 0.02, lambda z, s=_s: sg_tab(z, _K124, s, 7)))
PRUEFUNGEN.append(('t132b_t124f', 'Zwangmoment nach Kriechen, Schwinden, Relaxation: |B| = 2 X/L [kN]', 2 * _X124 / 10, 0.02, lambda z: abs(wert(z, 'Lagerreaktionen', '2', 2, _K124))))
for _i, _t in ((6, 'Δσ_p,c+s'), (7, 'Δσ_p,r')):
    PRUEFUNGEN.append(('t132b_t124l', f'Kette: {_t} in K2 wie in K1 [N/mm²]', 0.0, 0.001,
                       lambda z, i=_i: sg_tab(z, '## Kombination 2', 5.0, i) - sg_tab(z, _K124, 5.0, i)))
# mit Rissen: nachrechnung/schicht_kriechen_riss.py, Fälle s1 bis s7: Enddrehung κ L/2 [mrad], σ_p und Relaxation [N/mm²]
for _m, _art, _kap, _sp, _sr in (
        ('t132c1_gerissen', 'M = 420 kNm', 4.98729, 1020.370, 20.792), ('t132c2_riss_durch_verluste', 'M = 330 kNm, reißt später', 2.87491, 933.778, 15.227),
        ('t132c3_nur_relaxation', 'M = 420 kNm, nur Relaxation', 1.80529, 1026.801, 21.251), ('t132c5_junger_beton', 'M = 420 kNm, 10 Tage, E(t)', 5.77576, 1020.901, 20.830),
        ('t132c6_ungerissen', 'M = 200 kNm, ungerissen', 0.84470, 868.725, 12.057), ('t132c8_weg', 'Formulierung „weg“', 4.98729, 1020.370, 20.792)):
    _langsam = 5.0 if 't132c2' in _m else 1.0         # langsam wachsender Riss: Krümmung 1,5 % kleiner, feste Höhen zu grob (Entwurf, Umsetzung K4)
    PRUEFUNGEN.append((_m, f'{_art}: Enddrehung [mrad]', 3 * _kap, 0.03 * _langsam, lambda z: abs(tabellenwert(z, 1, 'Knotenverformungen', '1', 3))))
    PRUEFUNGEN.append((_m, f'{_art}: σ_p [N/mm²]', _sp, 0.2 * _langsam, lambda z: sg_tab(z, _K124, 3.0, 8)))
    PRUEFUNGEN.append((_m, f'{_art}: Relaxation [N/mm²]', -_sr, 0.04 * _langsam, lambda z: sg_tab(z, _K124, 3.0, 7)))
    PRUEFUNGEN.append((_m, 'Summe σ_p0 + Δσ_p + Δσ_p,c+s + Δσ_p,r − σ_p [N/mm²]', 0.0, 0.021, lambda z: sum(sg_tab(z, _K124, 3.0, i) for i in (4, 5, 6, 7)) - sg_tab(z, _K124, 3.0, 8)))
PRUEFUNGEN.append(('t132c2_riss_durch_verluste', 'Riss durch die Verluste nach … Tagen', 210.0, 15.0, lambda z: _tage131([v for v in _verlauf131(z) if 'Riss' in v[3]][0][3])))
PRUEFUNGEN.append(('t132c4_kette', 'M = 420 kNm erst nach den Verlusten: Enddrehung [mrad]', 3 * 2.99896, 0.03, lambda z: abs(tabellenwert(z, 2, 'Knotenverformungen', '1', 3))))
PRUEFUNGEN.append(('t132c4_kette', 'M = 420 kNm erst nach den Verlusten: σ_p [N/mm²]', 993.995, 0.5, lambda z: sg_tab(z, '## Kombination 2', 3.0, 8)))
PRUEFUNGEN.append(('t132c4_kette', 'Relaxation in K2 [N/mm²]', -11.121, 0.05, lambda z: sg_tab(z, '## Kombination 2', 3.0, 7)))
PRUEFUNGEN.append(('t132c7_stuetze', 'Stütze mit Spannglied, Th. II. O.: w am Anfang [mm]', 6.154, 0.02, lambda z: [v for v in _verlauf131(z) if 't = ' not in v[3]][-1][2]))
PRUEFUNGEN.append(('t132c7_stuetze', 'Stütze mit Spannglied, Th. II. O.: w am Ende [mm]', 20.775, 0.05, lambda z: _verlauf131(z)[-1][2]))
PRUEFUNGEN.append(('t132c9_unendlich', 't = ∞: Relaxation, Endwert nach 500 000 h [N/mm²]', -21.813, 0.05, lambda z: sg_tab(z, _K124, 3.0, 7)))
PRUEFUNGEN.append(('t132c1_gerissen', 'PDF: Tabelle Spannglieder mit Δσ_p,c+s', 1.0, 0.0, lambda z: float(zaehle(z[z.index('=====PDF====='):], 'Zeitschritten gerechnet: Δσ_p,c+s') > 0)))
PRUEFUNGEN.append(('t132d2_balken_halber_schritt', 'halbe Schrittweite: Durchbiegung gegen d1 [mm]', 0.0, 0.05, lambda z: _verlauf131(z)[-1][2] - _verlauf131(zwilling('t132d1_balken'))[-1][2]))

# t133: Spannglied im Verbund mit Bauphasen (V4.29.0), Kommentare in modelle.py
_K133 = '## Kombination 2'
_A133 = {'t': 'Timoshenko', 's': 'Schichtenstab 2', 'n': 'Schichtenstab 2, nichtlineare Rechnung'}
def _selbst133(modell, text, von, nach):
    """zwei Kombinationen desselben Modells müssen gleich sein"""
    PRUEFUNGEN.append((modell, text + ': größte Abweichung', 0.0, 0.0101, lambda z: _abstand127(z, z, {f'Kombination {von}': f'Kombination {nach}'})))
    for i, t in ((5, 'Δσ_p'), (6, 'σ_p (ohne Zeit) bzw. Δσ_p,c+s')):
        PRUEFUNGEN.append((modell, f'{text}: {t} [N/mm²]', 0.0, 0.0101,
                           lambda z, i=i: sg_tab(z, f'## Kombination {von}', 5.0, i) - sg_tab(z, f'## Kombination {nach}', 5.0, i)))
for _a in 'tsn':
    _selbst133('t133a_eine_phase_' + _a, f'{_A133[_a]}: eine Bauphase wie direkt', 1, 2)
    _selbst133('t133b1_hilfslager_' + _a, f'{_A133[_a]}: Hilfslager entfernt wie direkt', 2, 3)
for _a in 'ts':
    _selbst133('t133b2_hilfslager_th2_' + _a, f'{_A133[_a]}: Hilfslager entfernt, Th. II. O. wie direkt', 2, 3)
    _selbst133('t133h_spaeter_gespannt_' + _a, f'{_A133[_a]}: erst in B2 gespannt wie direkt', 2, 3)
    PRUEFUNGEN.append(('t133h_spaeter_gespannt_' + _a, 'Hinweis „erst in Bauphase 2 gespannt“', 1.0, 0.0, lambda z: float(zaehle(z, 'wird erst in Bauphase 2 gespannt'))))
    _selbst133('t133i_faktor_kategorie_p_' + _a, f'{_A133[_a]}: 1,35 auf den Bauablauf, Kategorie P bleibt 1,0, wie direkt', 2, 3)
    PRUEFUNGEN.append(('t133i_faktor_kategorie_p_' + _a, 'kein Hinweis zum Faktor', 0.0, 0.0, lambda z: float(zaehle(z, 'enthält die Vorspannung eines Spannglieds'))))
    PRUEFUNGEN.append(('t133a_eine_phase_' + _a, 'kein Hinweis „erst in … gespannt“', 0.0, 0.0, lambda z: float(zaehle(z, 'wird erst in'))))
PRUEFUNGEN.append(('t133i2_faktor_ohne_kategorie_s', 'Hinweis: Vorspannung mit 1,35', 1.0, 0.0, lambda z: float(zaehle(z, 'enthält die Vorspannung eines Spannglieds'))))
PRUEFUNGEN.append(('t133i2_faktor_ohne_kategorie_s', 'σ_p0 mit 1,35 [N/mm²]', 1350.0, 0.01, lambda z: sg_tab(z, _K133, 5.0, 4)))
# feldweise: in der Schwerachse gleich, Feld 2 fehlt in B1
PRUEFUNGEN.append(('t133c_feldweise_s', 'feldweise, Spannglied in der Schwerachse: Schichtenstab wie Timoshenko: größte Abweichung', 0.0, 0.0101,
                   lambda z: _abstand127(zwilling('t133c_feldweise_t'), z)))
for _i, _t in ((6, 'Δσ_p,c+s'), (7, 'Δσ_p,r'), (8, 'σ_p')):
    PRUEFUNGEN.append(('t133c_feldweise_s', f'{_t} in Feld 2 wie Timoshenko [N/mm²]', 0.0, 0.0101,
                       lambda z, i=_i: sg_tab(z, _K133, 15.0, i) - sg_tab(zwilling('t133c_feldweise_t'), _K133, 15.0, i)))
for _a in 'ts':
    PRUEFUNGEN.append(('t133c_feldweise_' + _a, 'größtes s in der Spanngliedtabelle von B1 [m]: nur Feld 1', 10.0, 0.0,
                       lambda z: max(zahl(r[2]) for r in tabelle(ab_ueberschrift(z, _K124), 'Spannglied SG1 '))))
# d) Zwang nur aus dem Kriechen nach dem Verbinden, Querschnitt mit Kopplung (Kraftgrößenverfahren je Zeitschritt)
def _verbunden133(t1=28.0, t2=18278.0, q=20.0, n=100):
    """Stützmoment von zwei Einfeldträgern 10 m, im Alter 10 Tage vorgespannt und belastet, t1 Tage später biegesteif verbunden:
    ab dann ∫ x/L (κ − κ(t1)) dx = 0. Rückgabe X und σ_p über der Stütze und am Trägerende"""
    w1, w2 = (322 + 13 * math.sqrt(70)) / 900, (322 - 13 * math.sqrt(70)) / 900
    a, b = math.sqrt(5 - 2 * math.sqrt(10 / 7)) / 3, math.sqrt(5 + 2 * math.sqrt(10 / 7)) / 3
    gp = [(5 * (1 + s), w) for s, w in ((0.0, 128 / 225), (-a, w1), (a, w1), (-b, w2), (b, w2))]
    M0 = lambda x: q * x * (10 - x) / 2
    kw = dict(zp=0.5, stahl=_ST124, relax=True)
    punkte = gp + [(10.0, 0.0), (0.0, 0.0)]                 # dazu Stütze und Trägerende, Gewicht 0
    qs = [_Schnitt124(**kw) for _ in punkte]
    for s, (x, _) in zip(qs, punkte): s.beginn(0.0, M0(x))
    zeiten = lambda ta, tb: [10 + ta + 10 ** (-3 + (math.log10(tb - ta) + 3) * i / n) for i in range(n + 1)]
    for t in zeiten(0.0, t1):
        for s, (x, _) in zip(qs, punkte): s.schritt(t, 0.0, M0(x), True)
    kap1 = [s.kap for s in qs]
    X = 0.0
    for t in zeiten(t1, t2):
        f = lambda X: sum(w * x / 10 * (s.schritt(t, 0.0, M0(x) + X * x / 10) - k) for s, (x, w), k in zip(qs, punkte, kap1))
        X0, X1 = X, X + 10.0
        for _ in range(4):
            f0, f1 = f(X0), f(X1)
            X0, X1 = X1, X1 - f1 * (X1 - X0) / (f1 - f0) if f1 != f0 else X1
            if abs(X1 - X0) < 1e-9: break
        X = X1
        for s, (x, _) in zip(qs, punkte): s.schritt(t, 0.0, M0(x) + X * x / 10, True)
    return X, qs[-2].ergebnis(), qs[-1].ergebnis()
_X133, _st133, _en133 = _verbunden133()
for _a, _tol in (('s', 0.03), ('t', 0.6)):                  # Timoshenko: Kopplung der Dehnung mit der Krümmung vernachlässigt
    PRUEFUNGEN.append(('t133d_zwang_kriechen_' + _a, 'nach 28 Tagen verbunden: Auflagerkraft B = q L − 2 X/L [kN]', 200 - 2 * _X133 / 10, _tol,
                       lambda z: wert(z, 'Lagerreaktionen', '2', 2, _K133)))
PRUEFUNGEN.append(('t133d_zwang_kriechen_s', 'σ_p am Trägerende, Querschnittsrechnung [N/mm²]', _en133['sp'], 0.1, lambda z: sg_tab(z, _K133, 0.0, 8)))
PRUEFUNGEN.append(('t133d_zwang_kriechen_s', 'σ_p über der Stütze, Querschnittsrechnung [N/mm²]', _st133['sp'], 0.1, lambda z: sg_tab(z, _K133, 10.0, 8)))
# Zuwachs der Bauphase bei den Spanngliedern = B2 − B1 (Runner: SPZW Spannglied Element x σp0 Δσp,c+s Δσp,r σp)
def _zuwachs133(z, spalte):
    for r in z:
        t = r.split('\t')
        if t[0] == 'SPZW' and t[2] == '1.1' and float(t[3]) == 0.0: return float(t[spalte])
    return float('nan')
for _m, _j, _i, _t in (('t133d_zwang_kriechen_s', 7, 8, 'σ_p'), ('t133d_zwang_kriechen_s', 5, 6, 'Δσ_p,c+s'), ('t133d_zwang_kriechen_s', 6, 7, 'Δσ_p,r'),
                       ('t133d_zwang_kriechen_t', 7, 8, 'σ_p'), ('t133d_zwang_kriechen_t', 4, 4, 'σ_p0')):
    PRUEFUNGEN.append((_m, f'Zuwachs der Bauphase, {_t} = B2 − B1 [N/mm²]', 0.0, 0.0101,
                       lambda z, j=_j, i=_i: _zuwachs133(z, j) - (sg_tab(z, _K133, 0.0, i) - sg_tab(z, _K124, 0.0, i))))
# h) in B1 liegt das Spannglied ungespannt im Verbund (am Auflager M = 0, also σ_p = 0)
PRUEFUNGEN.append(('t133h_spaeter_gespannt_s', 'Zuwachs σ_p am Auflager = σ_p in B2 [N/mm²]', 0.0, 0.0101, lambda z: _zuwachs133(z, 7) - sg_tab(z, _K133, 0.0, 6)))
# gerissen
PRUEFUNGEN.append(('t133e_gerissen_wie_kette', 'gerissen, M = 150 mit Zeit, dann 420 kNm: Bauphasen wie Kette: größte Abweichung', 0.0, 0.0, lambda z: _abstand127(zwilling('t132c4_kette'), z)))
PRUEFUNGEN.append(('t133e_gerissen_wie_kette', 'gerissen, Bauphasen: σ_p [N/mm²]', 993.995, 0.5, lambda z: sg_tab(z, _K133, 3.0, 8)))
_selbst133('t133f_gerissen_hilfslager', 'gerissen, Hilfslager entfernt wie direkt', 2, 3)
_selbst133('t133f2_gerissen_hilfslager_th2', 'gerissen, Hilfslager entfernt, Th. II. O. wie direkt', 2, 3)
PRUEFUNGEN.append(('t133f_gerissen_hilfslager', 'B1 mit Hilfslager ungerissen, B2 gerissen: Δσ_p in Feldmitte < 100 und > 100 N/mm²', 1.0, 0.0,
                   lambda z: float(sg_tab(z, _K133, 5.0, 5) > 100.0 and abs(sg_tab(z, _K124, 5.0, 5)) < 100.0)))
PRUEFUNGEN.append(('t133g_gerissen_zeit', 'mit Kriechen, Schwinden, Relaxation: Auflagerkraft nach dem Entfernen q L/2 [kN]', 240.0, 0.01, lambda z: wert(z, 'Lagerreaktionen', '1', 2, _K133)))
PRUEFUNGEN.append(('t133g_gerissen_zeit', 'halbe Schrittweite: größte Abweichung', 0.0, 0.05, lambda z: _abstand127(z, zwilling('t133g2_gerissen_zeit_halber_schritt'))))
for _a in 'ts':
    PRUEFUNGEN.append((f't133d_zwang_kriechen_{_a}', 'PDF: Tabelle Spannglieder mit Δσ_p,c+s in beiden Phasen', 1.0, 0.0,
                       lambda z: float(zaehle(z[z.index('=====PDF====='):], 'Zeitschritten gerechnet: Δσ_p,c+s') >= 2)))
# k) Zeitverlauf aus B2 wie aus der direkten Rechnung: alle Zahlen der Ausgabe gleich (ohne Zeilen mit Rechenzeiten und dem Namen des Ausgangszustands)
def _ungleich133(a, b):
    weg = ('msec', '## Ausgangszustand', '## Eigenformen und Zeitverlauf')
    x = [r for r in a if not any(w in r for w in weg)]
    y = [r for r in b if not any(w in r for w in weg)]
    if len(x) != len(y) or len(x) < 100: return float('nan')
    return float(sum(r != s for r, s in zip(x, y)))
for _a in 'ts':
    PRUEFUNGEN.append((f't133k_zeitverlauf_a_{_a}', f'{_A133[_a]}: Zeitverlauf aus Bauphase 2 wie aus der direkten Rechnung: ungleiche Zeilen', 0.0, 0.0,
                       lambda z, a=_a: _ungleich133(z, zwilling(f't133k_zeitverlauf_d_{a}'))))

# t134: Spannglied ohne Verbund mit Bauphasen, Kriechen, Schwinden und Relaxation (V4.30.0), Kommentare in modelle.py
# a) nachrechnung/schicht_kriechen_riss.py, Fälle o1 bis o7
for _m, _art, _kap, _sp, _sr in (
        ('t134a1_gerissen', 'M = 420 kNm', 5.28962, 986.190, 18.333), ('t134a2_nur_relaxation', 'M = 420 kNm, nur Relaxation', 2.02836, 986.835, 18.361),
        ('t134a4_ungerissen', 'M = 200 kNm, ungerissen', 0.78242, 893.406, 13.222), ('t134a5_junger_beton', 'M = 420 kNm, 10 Tage, E(t)', 6.11480, 982.775, 18.104)):
    PRUEFUNGEN.append((_m, f'ohne Verbund, {_art}: Enddrehung [mrad]', 3 * _kap, 0.04, lambda z: abs(tabellenwert(z, 1, 'Knotenverformungen', '1', 3))))
    PRUEFUNGEN.append((_m, f'ohne Verbund, {_art}: σ_p [N/mm²]', _sp, 0.2, lambda z: sg_tab(z, _K124, 3.0, 8)))
    PRUEFUNGEN.append((_m, f'ohne Verbund, {_art}: Relaxation [N/mm²]', -_sr, 0.04, lambda z: sg_tab(z, _K124, 3.0, 7)))
    PRUEFUNGEN.append((_m, 'Δσ_p = 0, alle Lasten wirken schon beim Spannen [N/mm²]', 0.0, 0.0101, lambda z: sg_tab(z, _K124, 3.0, 5)))
    PRUEFUNGEN.append((_m, 'Summe σ_p0 + Δσ_p + Δσ_p,c+s + Δσ_p,r − σ_p [N/mm²]', 0.0, 0.021, lambda z: sum(sg_tab(z, _K124, 3.0, i) for i in (4, 5, 6, 7)) - sg_tab(z, _K124, 3.0, 8)))
PRUEFUNGEN.append(('t134a1_gerissen', 'PDF: Tabelle Spannglieder mit Δσ_p,c+s', 1.0, 0.0, lambda z: float(zaehle(z[z.index('=====PDF====='):], 'Zeitschritten gerechnet: Δσ_p,c+s') > 0)))
PRUEFUNGEN.append(('t134a1_gerissen', 'Protokoll: Δσ_p aus den Lasten und Verluste getrennt', 1.0, 0.0, lambda z: float(zaehle(z, 'Δσ_p = 0,00 N/mm²') == 1 and zaehle(z, 'aus Kriechen, Schwinden und Relaxation Δσ_p,c+s+r = -13,88 N/mm²') == 1)))
PRUEFUNGEN.append(('t134a3_kette', 'ohne Verbund, M = 420 kNm erst nach den Verlusten: Enddrehung [mrad]', 3 * 2.80037, 0.03, lambda z: abs(tabellenwert(z, 2, 'Knotenverformungen', '1', 3))))
PRUEFUNGEN.append(('t134a3_kette', 'ohne Verbund, M = 420 kNm erst nach den Verlusten: σ_p [N/mm²]', 1018.733, 0.5, lambda z: sg_tab(z, '## Kombination 2', 3.0, 8)))
PRUEFUNGEN.append(('t134a6_wie_kette', 'Bauphasen wie Kette von Kombinationen: größte Abweichung', 0.0, 0.0, lambda z: _abstand127(zwilling('t134a3_kette'), z)))
PRUEFUNGEN.append(('t134a7_stuetze', 'Stütze, Th. II. O.: w am Anfang [mm]', 6.168, 0.02, lambda z: [v for v in _verlauf131(z) if 't = ' not in v[3]][-1][2]))
PRUEFUNGEN.append(('t134a7_stuetze', 'Stütze, Th. II. O.: w am Ende [mm]', 20.787, 0.05, lambda z: _verlauf131(z)[-1][2]))
# b) Zwilling mit Fachwerkstab an starren Hebeln (Stab 5, N = σ_p · 10 cm²)
def _n_zug134(z, ue):
    return abs(wert(z, 'Stabendkräfte', '5', 1, ue))
for _m in ('t134b1_linear', 't134b2_gerissen'):
    for _k, _t in ((1, 'B1 mit Hilfslager, 28 Tage'), (2, 'B2 ohne Hilfslager, 500 Tage'), (3, 'K1 mit q, 18250 Tage')):
        _ue = f'## Kombination {_k}'
        PRUEFUNGEN.append((_m, f'{_t}: P minus N des Fachwerkstabs im Zwilling [kN]', 0.0, 0.05,
                           lambda z, m=_m, u=_ue: sg_tab(z, u, 10.0, 8) - _n_zug134(zwilling(m + '_f'), u)))
        PRUEFUNGEN.append((_m, f'{_t}: Durchbiegung in der Mitte wie im Zwilling [mm]', 0.0, 0.05,
                           lambda z, m=_m, u=_ue: wert(z, 'Knotenverformungen', '3', 2, u) - wert(zwilling(m + '_f'), 'Knotenverformungen', '3', 2, u)))
PRUEFUNGEN.append(('t134b2_gerissen', 'gerissen: P in K1 größer als in B2 (die Risse verlängern das Spannglied)', 1.0, 0.0,
                   lambda z: float(sg_tab(z, '## Kombination 3', 10.0, 8) > sg_tab(z, '## Kombination 2', 10.0, 8) + 20.0)))
# c) Kraftgrößenverfahren (t62) bzw. Th. II. O. wie t64b
PRUEFUNGEN.append(('t134c1_kraftgroessen', 'B2: Δσ_p aus q nach dem Kraftgrößenverfahren [N/mm²]', _b62[2], 0.0101, lambda z: sg_tab(z, '## Kombination 2', 5.0, 5)))
PRUEFUNGEN.append(('t134c1_kraftgroessen', 'Zuwachs der Bauphase, σ_p [N/mm²]', _b62[2], 0.0101, lambda z: _zuwachs133(z, 7)))
for _m, _t in (('t134c2_th2_bauphasen', 'Bauphasen'), ('t134c3_th2_kette', 'Kette von Kombinationen')):
    PRUEFUNGEN.append((_m, f'Th. II. O., {_t}: Δσ_p wie in einer Kombination (t64b) [N/mm²]', 0.0, 0.0101,
                       lambda z: sg_tab(z, '## Kombination 2', 5.0, 5) - sg_tab(zwilling('t64b_ohne_verbund_th2_druckstab'), _K124, 5.0, 5)))
    PRUEFUNGEN.append((_m, f'Th. II. O., {_t}: Durchbiegung in der Mitte wie in einer Kombination (t64b) [mm]', 0.0, 0.0021,
                       lambda z: wert(z, 'Knotenverformungen', '2', 2, '## Kombination 2') - wert(zwilling('t64b_ohne_verbund_th2_druckstab'), 'Knotenverformungen', '2', 2)))
# d) SG1 (e = 0,2 m) verliert durch das Spannen von SG2 (e = −0,1 m, P = 1000 kN)
_d134 = -_c62 * 1000 * (10 / _EAb + 0.2 * -0.1 * 10 / _EIb62) / (1 + _c62 * (10 / _EAb + 0.2 ** 2 * 10 / _EIb62))
PRUEFUNGEN.append(('t134d_nacheinander', 'SG1 verliert beim Spannen von SG2, Kraftgrößenverfahren [N/mm²]', _d134, 0.0101, lambda z: sg_tab(z, '## Kombination 2', 5.0, 5)))
PRUEFUNGEN.append(('t134d_nacheinander', 'SG2 beim Spannen: σ_p = σ_p0 [N/mm²]', 1000.0, 0.0101, lambda z: sg_tab(z, '## Kombination 2', 5.0, 6, 'SG2')))
# e) bis zum Spannen ohne Wirkung
PRUEFUNGEN.append(('t134e_spaeter_gespannt', 'B1 vor dem Spannen wie ohne Spannglied: Durchbiegung im Feld am Ende von B1 und Auflagerkraft, Differenz', 0.0, 0.0011,
                   lambda z: wert(z, 'Lagerreaktionen', '3', 2) - wert(zwilling('t134e2_ohne_spannglied'), 'Lagerreaktionen', '3', 2)
                   + wert(z, 'Knotenverformungen', '1', 3) - wert(zwilling('t134e2_ohne_spannglied'), 'Knotenverformungen', '1', 3)))
PRUEFUNGEN.append(('t134e_spaeter_gespannt', 'Protokoll in B1: „nicht gespannt“', 1.0, 0.0, lambda z: float(zaehle(z, 'nicht gespannt, es wirkt hier nicht mit'))))
for _m, _t in (('t134f1_stab_fehlt', 'ist dann noch nicht eingebaut'), ('t134f2_stab_ausgebaut', 'müssen stehen bleiben'),
               ('t134f3_timoshenko', 'mit Bauphasen und Kriechen nur in Bernoulli-Stäben')):
    PRUEFUNGEN.append((_m, f'Meldung „{_t}“', 1.0, 0.0, lambda z, t=_t: float(zaehle(z, t) > 0)))


def main():
    ordner = sys.argv[1] if len(sys.argv) > 1 else 'neu'
    ORDNER[0] = ordner
    fehler = 0
    for name, text, soll, tol, f in PRUEFUNGEN:
        z = lies(name, ordner)
        if z is None:
            print(f'  --    {name}: keine Ergebnisdatei')
            continue
        try:
            ist = f(z)
        except Exception as e:      # Tabelle fehlt o. ä.
            ist = float('nan')
            text += f' ({e})'
        ok = not math.isnan(ist) and abs(ist - soll) <= tol
        fehler += 0 if ok else 1
        print(f'  {"ok  " if ok else "FEHLER"} {name}: {text}: ist {ist:.3f}, soll {soll:.3f}')
    print(f'\n{len(PRUEFUNGEN) - fehler} von {len(PRUEFUNGEN)} Prüfungen bestanden')
    sys.exit(1 if fehler else 0)


if __name__ == '__main__':
    main()
