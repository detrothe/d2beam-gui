# Erzeugt die Beispieldateien des Tutorials „Kinematische Systeme“.
# Aufruf: python3 gen_beispiele.py (die Klasse M kommt aus scripts/apptest/modelle.py)
#
# Beispiel 1: Träger IPE 300, L = 6 m, q = 10 kN/m
#             1: links und rechts nur lotrecht gehalten, 1_ein_lager: rechts kein Lager, 1_repariert: links Festlager
# Beispiel 2: Rahmen 6 m x 4 m, HEB 200, H = 10 kN, P = 20 kN je Stiel
#             2: vier Gelenke, 2_rahmenecke: rechte Ecke biegesteif, 2_diagonale: Fachwerkstab als Diagonale,
#             2_drehknoten: Diagonale, aber an der linken Ecke Gelenk im Riegel und im Stiel
# Beispiel 3: Fachwerkträger, drei Felder 3 m x 3 m, Untergurtknoten mit 30 kN und 15 kN belastet
#             3: keine Diagonale im Mittelfeld, 3_doppelt: zwei Diagonalen im linken Feld, keine im mittleren,
#             3_repariert: eine Diagonale je Feld
# Beispiel 4: Riegel auf drei Pendelstützen, H = 10 kN
#             4: Achsen der Stützen schneiden sich in einem Punkt, 4_e100: Fuß der mittleren Stütze um 1 m verschoben,
#             4_e010: um 10 cm, 4_e001: um 1 cm
import os, sys
HIER = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HIER, "../../../scripts/apptest/modelle.py")) as f:
    quelle = f.read()
anfang = quelle.index("def basis(")
ende = quelle.index("_BAU_FELDER = ")
import json
QS = []
exec(quelle[anfang:ende])


def bauablauf_umwandeln(d):
    pass                                  # hier gibt es keinen Bauablauf


#           Name       mat      E       Iy    A     h   b  Def Wichte κ   ν    zso αT
IPE300 = ["IPE 300", "mat-1", 210000, 8360, 53.8, 30, 15, 3, 0, 0, 0.3, 15, 1.2e-05, 0, 0, 0, 0, 0, 1]
HEB200 = ["HEB 200", "mat-1", 210000, 5700, 78.1, 20, 20, 3, 0, 0, 0.3, 10, 1.2e-05, 0, 0, 0, 0, 0, 1]
ROHR = ["RO 88,9x5", "mat-1", 210000, 116, 13.2, 8.89, 8.89, 3, 0, 0, 0.3, 4.445, 1.2e-05, 0, 0, 0, 0, 0, 1]
MOMENT_ANFANG = (0, 0, 1, 0, 0, 0)
MOMENT_ENDE = (0, 0, 0, 0, 0, 1)
MOMENT_BEIDE = (0, 0, 1, 0, 0, 1)
OHNE = (0, 0, 0, 0, 0, 0)


def neu(name, querschnitte, xmax, zmin):
    m = M(name)
    m.d["qswerte"] = querschnitte
    m.d["qsclassname"] = ["QuerschnittRechteck"] * len(querschnitte)
    m.d["nquerschnittsets"] = len(querschnitte)
    m.d["loadcases"] = [["Last"]]
    m.d["raster_xmin"], m.d["raster_xmax"], m.d["raster_zmin"], m.d["raster_zmax"] = -1, xmax, zmin, 1
    return m


def fachwerkstab(m, i, j, qs):
    m.stab(i, j, qs=qs)["stabTyp"] = 1


def speichern(m, name):
    nr = 0
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab":
            nr += 1
            e["elNo"] = nr
    m.save(os.path.join(HIER, name + ".d2beam"))
    print(name + ".d2beam")


# Beispiel 1 --------------------------------------------------------------------------------------------------------
def traeger(name, links, rechts):
    m = neu(name, [IPE300], 7, -2)
    a = m.knoten(0, 0); b = m.knoten(6, 0)
    st = m.stab(a, b, qs="IPE 300")
    m.lager(a, links)
    if rechts:
        m.lager(b, rechts)
    m.streckenlast(st, 1, 0, 10.0, 10.0)
    speichern(m, name)


traeger("kinematik_beispiel_1", (0, 1, 0), (0, 1, 0))
traeger("kinematik_beispiel_1_ein_lager", (0, 1, 0), None)
traeger("kinematik_beispiel_1_repariert", (1, 1, 0), (0, 1, 0))


# Beispiel 2 --------------------------------------------------------------------------------------------------------
def rahmen(name, riegel, stiel_links=OHNE, diagonale=False):
    querschnitte = [HEB200]
    if diagonale:
        querschnitte = [HEB200, ROHR]
    m = neu(name, querschnitte, 7, -6)
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
    m.stab(a, b, gelenk=stiel_links, qs="HEB 200")
    m.stab(b, c, gelenk=riegel, qs="HEB 200")
    m.stab(d, c, qs="HEB 200")
    if diagonale:
        fachwerkstab(m, a, c, "RO 88,9x5")
    m.lager(a, (1, 1, 0)); m.lager(d, (1, 1, 0))
    m.knotenlast(b, 1, 10.0, 20.0); m.knotenlast(c, 1, 0.0, 20.0)
    speichern(m, name)


rahmen("kinematik_beispiel_2", MOMENT_BEIDE)
rahmen("kinematik_beispiel_2_rahmenecke", MOMENT_ANFANG)
rahmen("kinematik_beispiel_2_diagonale", MOMENT_BEIDE, diagonale=True)
rahmen("kinematik_beispiel_2_drehknoten", MOMENT_BEIDE, stiel_links=MOMENT_ENDE, diagonale=True)


# Beispiel 3 --------------------------------------------------------------------------------------------------------
def fachwerk(name, diagonalen):
    m = neu(name, [ROHR], 10, -4)
    m.d["system"] = 1                     # Fachwerk
    unten = [m.knoten(3 * i, 0) for i in range(4)]
    oben = [m.knoten(3 * i, -3) for i in range(4)]
    for i in range(3):
        fachwerkstab(m, unten[i], unten[i + 1], "RO 88,9x5")
    for i in range(3):
        fachwerkstab(m, oben[i], oben[i + 1], "RO 88,9x5")
    for i in range(4):
        fachwerkstab(m, unten[i], oben[i], "RO 88,9x5")
    for u, o in diagonalen:
        fachwerkstab(m, unten[u], oben[o], "RO 88,9x5")
    m.lager(unten[0], (1, 1, 0)); m.lager(unten[3], (0, 1, 0))
    m.knotenlast(unten[1], 1, 0.0, 30.0); m.knotenlast(unten[2], 1, 0.0, 15.0)
    speichern(m, name)


fachwerk("kinematik_beispiel_3", [(1, 0), (2, 3)])
fachwerk("kinematik_beispiel_3_doppelt", [(1, 0), (2, 3), (0, 1)])
fachwerk("kinematik_beispiel_3_repariert", [(1, 0), (2, 3), (2, 1)])


# Beispiel 4 --------------------------------------------------------------------------------------------------------
def pendelstuetzen(name, e):
    m = neu(name, [HEB200, ROHR], 9, -7)
    f1 = m.knoten(0, 0); f2 = m.knoten(4 + e, 0); f3 = m.knoten(8, 0)
    k1 = m.knoten(2, -3); k2 = m.knoten(4, -3); k3 = m.knoten(6, -3)
    m.stab(k1, k2, qs="HEB 200"); m.stab(k2, k3, qs="HEB 200")
    fachwerkstab(m, f1, k1, "RO 88,9x5"); fachwerkstab(m, f2, k2, "RO 88,9x5"); fachwerkstab(m, f3, k3, "RO 88,9x5")
    for f in (f1, f2, f3):
        m.lager(f, (1, 1, 0))
    m.knotenlast(k1, 1, 10.0, 0.0)
    speichern(m, name)


pendelstuetzen("kinematik_beispiel_4", 0.0)
pendelstuetzen("kinematik_beispiel_4_e100", 1.0)
pendelstuetzen("kinematik_beispiel_4_e010", 0.1)
pendelstuetzen("kinematik_beispiel_4_e001", 0.01)
