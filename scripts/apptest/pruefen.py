#!/usr/bin/env python3
"""Vergleicht die Ergebnisse des App-Tests mit den Sollwerten.

Aufruf: python3 scripts/apptest/pruefen.py <name>     (Ordner ergebnisse/<name>/ von lauf.sh)

Die Sollwerte sind Handrechnungen bzw. exakte Lösungen der Differentialgleichung
(siehe Theorie-Handbuch, doku/theorie/sympy/).
"""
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
    return open(f, encoding='utf-8').read().split('\n')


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
            try:
                erg.append([zahl(v) for v in r if v.strip() != ''])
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



def main():
    ordner = sys.argv[1] if len(sys.argv) > 1 else 'neu'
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
