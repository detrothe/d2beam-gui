# Erzeugt die Beispieldateien des Tutorials „Einflusslinien“.
# Aufruf: python3 gen_beispiele.py (die Klasse M kommt aus scripts/apptest/modelle.py)
#
# Beispiel 1: Einfeldträger, L = 10 m, IPE 400: A, V und M bei x = 4 m, Durchbiegung w in Feldmitte
#             1: nur die Einflusslinien, 1_lasten: dazu q = 10 kN/m und zwei Lasten von 100 kN im Abstand 2 m
# Beispiel 2: Dreifeldträger, 3 x 6 m, IPE 400: Stützmoment, Feldmoment, Auflagerkraft B; q = 10 kN/m
#             2: Einflusslinien, 2_statik: gewöhnliche Statik, Lastfall 1 bis 3 = Last in Feld 1 bis 3, zwei Kombinationen
# Beispiel 3: Zweigelenkrahmen, 8 m x 4 m, HEB 300: Eckmoment, Riegelmoment, Horizontalschub, Verschiebungen u und w; q = 10 kN/m
# Beispiel 4: Fachwerkträger, 6 Felder zu 3 m, 3 m hoch, Last nur auf dem Untergurt; q = 10 kN/m, drei Lasten zu 100 kN
#
# Schubfaktor 0 (schubstarr) und Wichte 0, damit die Handrechnungen genau passen.
import os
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


#           Name       mat      E       Iy     A     h   b  Def Wichte κ   ν    zso αT
IPE400 = ["IPE 400", "mat-1", 210000, 23130, 84.5, 40, 18, 3, 0, 0, 0.3, 20, 1.2e-05, 0, 0, 0, 0, 0, 1]
HEB300 = ["HEB 300", "mat-1", 210000, 25170, 149.0, 30, 30, 3, 0, 0, 0.3, 15, 1.2e-05, 0, 0, 0, 0, 0, 1]
ROHR = ["RO 139,7x8", "mat-1", 210000, 720, 33.1, 13.97, 13.97, 3, 0, 0, 0.3, 6.985, 1.2e-05, 0, 0, 0, 0, 0, 1]


def neu(name, querschnitte, xmax, zmin):
    m = M(name)
    m.d["version"] = 20
    m.d["qswerte"] = querschnitte
    m.d["qsclassname"] = ["QuerschnittRechteck"] * len(querschnitte)
    m.d["nquerschnittsets"] = len(querschnitte)
    m.d["loadcases"] = [["Last"]]
    m.d["raster_xmin"], m.d["raster_xmax"], m.d["raster_zmin"], m.d["raster_zmax"] = -1, xmax, zmin, 2
    return m


def linien(stab, *liste):
    """liste: (Größe, x, Name)"""
    stab["einfluss"] = [{"name": name, "groesse": groesse, "x": x} for groesse, x, name in liste]


def lager(m, knoten, fest, *liste):
    """liste: (Richtung 0 = Ax, 1 = Az, 2 = My, Name)"""
    m.lager(knoten, fest)
    m.d["elements"][-1]["einfluss"] = [{"name": name, "richtung": richtung} for richtung, name in liste]


def lasten(m, q, F="", abstand=""):
    m.d["einfluss_lasten"] = {"q": q, "bezug": "projektion", "F": F, "abstand": abstand, "umkehren": True}


def speichern(m, name, einflusslinien=True):
    nr = 0
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab":
            nr += 1
            e["elNo"] = nr
    if einflusslinien:
        m.d["stadyn"] = "4"
    m.save(os.path.join(HIER, name + ".d2beam"))
    print(name + ".d2beam")


# Beispiel 1 --------------------------------------------------------------------------------------------------------
def einfeldtraeger(name, mit_lasten):
    m = neu(name, [IPE400], 11, -4)
    a = m.knoten(0, 0); b = m.knoten(10, 0)
    st = m.stab(a, b, qs="IPE 400")
    linien(st, ("V", 4.0, "V bei 4 m"), ("M", 4.0, "M bei 4 m"), ("w", 5.0, "w Feldmitte"))
    lager(m, a, (1, 1, 0), (1, "Lager A"))
    lager(m, b, (0, 1, 0))
    if mit_lasten:
        lasten(m, "10", "100; 100", "2")
    m.d["nelteilungen"] = 20
    speichern(m, name)


einfeldtraeger("einfluss_beispiel_1", False)
einfeldtraeger("einfluss_beispiel_1_lasten", True)


# Beispiel 2 --------------------------------------------------------------------------------------------------------
def dreifeldtraeger(name, einflusslinien):
    m = neu(name, [IPE400], 19, -4)
    k = [m.knoten(6 * i, 0) for i in range(4)]
    st = [m.stab(k[i], k[i + 1], qs="IPE 400") for i in range(3)]
    lager(m, k[0], (1, 1, 0))
    if einflusslinien:
        linien(st[0], ("M", 6.0, "Stützmoment B"), ("M", 2.4, "Feldmoment 1"))
        lager(m, k[1], (0, 1, 0), (1, "Lager B"))
        lasten(m, "10")
    else:
        lager(m, k[1], (0, 1, 0))
        for i in range(3):
            m.streckenlast(st[i], i + 1, 0, 10.0, 10.0)
        m.d["loadcases"] = [["Feld 1"], ["Feld 2"], ["Feld 3"]]
        m.d["nloadcases"] = 3
        m.d["max_Lastfall"] = 3
        m.d["combination"] = [["Felder 1 und 2", "1", "1", ""], ["Felder 1 und 3", "1", "", "1"], ["alle Felder", "1", "1", "1"]]
        m.d["ncombinations"] = 3
    lager(m, k[2], (0, 1, 0)); lager(m, k[3], (0, 1, 0))
    m.d["nelteilungen"] = 20
    speichern(m, name, einflusslinien)


dreifeldtraeger("einfluss_beispiel_2", True)
dreifeldtraeger("einfluss_beispiel_2_statik", False)


# Beispiel 3 --------------------------------------------------------------------------------------------------------
def rahmen(name):
    m = neu(name, [HEB300], 9, -6)
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(8, -4); d = m.knoten(8, 0)
    m.stab(a, b, qs="HEB 300")
    riegel = m.stab(b, c, qs="HEB 300")
    m.stab(c, d, qs="HEB 300")
    linien(riegel, ("M", 0.0, "Eckmoment links"), ("u", 0.0, "u Ecke links"), ("M", 4.0, "Riegelmoment"), ("w", 2.0, "w Riegel, x = 2 m"))
    lager(m, a, (1, 1, 0), (0, "Horizontalschub links")); lager(m, d, (1, 1, 0))
    lasten(m, "10")
    m.d["nelteilungen"] = 16
    speichern(m, name)


rahmen("einfluss_beispiel_3")


# Beispiel 4 --------------------------------------------------------------------------------------------------------
def fachwerk(name):
    m = neu(name, [ROHR], 19, -5)
    m.d["system"] = 1                     # Fachwerk
    unten = [m.knoten(3 * i, 0) for i in range(7)]
    oben = [m.knoten(3 * i, -3) for i in range(1, 6)]       # oben[i] steht über unten[i + 1]

    def stab(i, j, lastgurt=False):
        s = m.stab(i, j, qs="RO 139,7x8")
        s["stabTyp"] = 1
        s["lastgurt"] = lastgurt
        return s
    untergurt = [stab(unten[i], unten[i + 1], True) for i in range(6)]
    obergurt = [stab(oben[i], oben[i + 1]) for i in range(4)]
    pfosten = [stab(unten[i + 1], oben[i]) for i in range(5)]
    stab(unten[0], oben[0]); stab(oben[4], unten[6])
    stab(oben[0], unten[2])
    diagonale = stab(oben[1], unten[3])
    stab(unten[3], oben[3]); stab(unten[4], oben[4])
    linien(untergurt[2], ("N", 0.0, "Untergurt U3"))
    linien(obergurt[1], ("N", 0.0, "Obergurt O3"))
    linien(diagonale, ("N", 0.0, "Diagonale D3"))
    linien(pfosten[2], ("N", 0.0, "Pfosten P3"))
    lager(m, unten[0], (1, 1, 0)); lager(m, unten[6], (0, 1, 0))
    lasten(m, "10", "100; 100; 100", "1,5; 1,5")
    speichern(m, name)


fachwerk("einfluss_beispiel_4")
