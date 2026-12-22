# Erzeugt die Beispieldateien des Tutorials „Vorspannung“ mit der Klasse M aus scripts/apptest/modelle.py.
# Aufruf: python3 gen_beispiele.py
#
# Fertigteilträger im Spannbett (sofortiger Verbund), Biegestab d2beam mit ideellen Querschnittswerten:
#   Rechteck b/h = 30/60 cm, C35/45 mit E = 33 000 MN/m², ohne Betonstahl und ohne Wichte (Eigengewicht als Last)
#   Spannstahlsatz „Litze“: St 1660/1860, A_p = 10 cm², E_p = 195 000 MN/m², σ_p0 = 1000 N/mm² → P_0 = 1000 kN
#   Beispiel 1: Einfeldträger 10 m, gerades Spannglied z̄ = 50 cm (e = 20 cm), g = 10 kN/m; Variante mit l_pt = 1 m
#   Beispiel 2: wie 1, Parabel 30 → 50 → 30 cm (Stich 20 cm), g = 10 kN/m, q = 6 kN/m (Lastausgleich bei g + q)
#   Beispiel 3: Zweifeldträger 2 × 10 m, gerades Spannglied über beide Felder (Zwangmoment 1,5 P e), Variante mit
#               Hoch- und Tiefpunkten
#   Beispiel 4: wie 1, Spannglied ohne Verbund; Variante gerissen (Schichtenstab, nichtlinear, K2 ab Ende von K1)
import json, os
# qswerte: Name, Material, E, I [cm⁴], A [cm²], h, b [cm], aus b und h, Wichte, Schubfaktor, ν, z_so [cm], α_T, …
HIER = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HIER, "../../../scripts/apptest/modelle.py")).read()
ns = {}
a = src.index("QS = ["); exec("import json\n" + src[a:src.index("\n#", src.index("def save", a))], ns)
M = ns["M"]

QS = ["Träger 30/60", "mat-1", 33000, 540000, 1800, 60, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1]
LITZE = {"name": "Litze", "art": "spann", "sorte": "St 1660/1860 Litze", "norm": "DE", "Es": 195000,
         "stahl_nl": {"name": "St 1660/1860 Litze", "fyk": 1600, "k": 1860 / 1600, "eps_uk": 35, "Es": 195000},
         "lagen": [{"n": None, "d": None, "As": 10, "z": 0, "bezug": "o"}]}

def modell(name, lastfaelle, kombis, L, punkte, lpt=0.0):
    m = M(name, nlf=len(lastfaelle), kombis=kombis)
    m.d["version"] = 12
    m.d["loadcases"] = [[t] for t in lastfaelle]
    m.d["qswerte"] = [list(QS)]
    m.d["bewehrungssaetze"] = [dict(LITZE)]
    m.d["spannglieder"] = [{"name": "SG1", "satz": "Litze", "xa": 0.0, "za": 0.0, "xe": L, "ze": 0.0, "bezug": "o",
                            "punkte": [{"s": s_, "z": z_, "waagerecht": w_, "w": a_} for s_, z_, w_, a_ in punkte],
                            "lpt_a": lpt, "lpt_e": lpt}]
    m.d["raster_xmin"], m.d["raster_xmax"], m.d["raster_zmin"], m.d["raster_zmax"] = -1, L + 1, -3, 3
    return m

def stab(m, i, j, nTeil=2):
    st = m.stab(i, j, nTeil=nTeil, qs="Träger 30/60")
    st["elast"].append({"seq": m.s(), "className": "TCAD_Vorspannung", "lastfall": 1, "isActive": True, "isSelected": False,
                        "multiSelected": False, "typ": 3, "sigmaV": 1000.0, "spannglied": "SG1"})
    return st

def speichern(m, name):
    m.save(os.path.join(HIER, name + ".d2beam"))
    d = json.load(open(os.path.join(HIER, name + ".d2beam")))
    d["dateiname"] = name
    json.dump(d, open(os.path.join(HIER, name + ".d2beam"), "w"), indent=1, ensure_ascii=False)
    print(name + ".d2beam")

GERADE = [(0, 50, False, 0.5), (10, 50, False, 0.5)]
PARABEL = [(0, 30, False, 0.5), (5, 50, True, 0.5), (10, 30, False, 0.5)]

# Beispiel 1 und Variante mit Übertragungslänge
for name, lpt in (("vorspannung_beispiel_1", 0.0), ("vorspannung_beispiel_1_lpt", 1.0)):
    m = modell(name, ["Vorspannung", "Eigengewicht + Ausbau"], [["Vorspannung + g", "1", "1"]], 10.0, GERADE, lpt)
    A = m.knoten(0, 0); B = m.knoten(10, 0)
    st = stab(m, A, B); m.streckenlast(st, 2, 0, 10.0, 10.0)
    m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0))
    speichern(m, name)

# Beispiel 2: Parabel, Lastausgleich
m = modell("vorspannung_beispiel_2", ["Vorspannung", "Eigengewicht + Ausbau", "Nutzlast"],
           [["Vorspannung + g + q", "1", "1", "1"], ["Vorspannung + g", "1", "1", ""]], 10.0, PARABEL)
A = m.knoten(0, 0); B = m.knoten(10, 0)
st = stab(m, A, B); m.streckenlast(st, 2, 0, 10.0, 10.0); m.streckenlast(st, 3, 0, 6.0, 6.0)
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0))
speichern(m, "vorspannung_beispiel_2")

# Beispiel 3: Zweifeldträger, Spannglied über beide Stäbe
for name, punkte in (("vorspannung_beispiel_3", [(0, 50, False, 0.5), (20, 50, False, 0.5)]),
                     ("vorspannung_beispiel_3_kurve", [(0, 30, False, 0.5), (4, 50, True, 0.8), (10, 15, True, 0.2),
                                                       (16, 50, True, 0.5), (20, 30, False, 0.5)])):
    m = modell(name, ["Vorspannung"], [], 20.0, punkte)
    A = m.knoten(0, 0); B = m.knoten(10, 0); C = m.knoten(20, 0)
    stab(m, A, B); stab(m, B, C)
    m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
    speichern(m, name)

# Beispiel 4: wie Beispiel 1, ohne Verbund
m = modell("vorspannung_beispiel_4", ["Vorspannung", "Eigengewicht + Ausbau"], [["Vorspannung + g", "1", "1"]], 10.0, GERADE)
m.d["spannglieder"][0]["verbund"] = "ohne"
A = m.knoten(0, 0); B = m.knoten(10, 0)
st = stab(m, A, B); m.streckenlast(st, 2, 0, 10.0, 10.0)
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0))
speichern(m, "vorspannung_beispiel_4")

# Variante gerissen: Schichtenstab, Beton linear ohne Zugfestigkeit (Klasse frei), Betonstahl 10 cm² bei z̄ = 55 cm,
# nichtlinear; K1 = Vorspannung + g (15 kN/m), K2 = q (20 kN/m) ab Ende von K1 (Test t63b)
m = modell("vorspannung_beispiel_4_gerissen", ["Vorspannung", "Ständige Last g", "Nutzlast q"],
           [["Spannen: Vorspannung + g", "1", "1", ""], ["Nutzlast q ab Ende von K1", "", "", "1"]], 10.0, GERADE)
m.d["spannglieder"][0]["verbund"] = "ohne"
m.d["schichtquerschnitte"] = [{"name": "Schichten 30/60", "zeilen": [{"b": 30, "z": 0}, {"b": 30, "z": 60}], "Ecm": 33000,
                               "wichte": 0, "klasse": "", "offset": None, "dz_max": 5}]
m.d["bewehrungssaetze"].append({"name": "unten", "sorte": "", "Es": 200000,
                                "lagen": [{"n": None, "d": None, "As": 10, "z": 5, "bezug": "u"}]})
m.d["matprop_flag"] = "1"
m.d["kombination_nl"] = [{"ausgangszustand": k, "aufbringen": "voll", "n_schritte": 1, "dlambda": 0.1, "lambda_max": 10.0,
                          "kontrollknoten": "", "richtung": 1, "u_ziel": 0.0} for k in (0, 1)]
A = m.knoten(0, 0); B = m.knoten(10, 0)
st = stab(m, A, B, nTeil=20)
st.update({"stabTyp": 6, "name_querschnitt": "Schichten 30/60", "int_art": 1, "n_int": 5,
           "bewehrung": [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]})
m.streckenlast(st, 2, 0, 15.0, 15.0); m.streckenlast(st, 3, 0, 20.0, 20.0)
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0))
speichern(m, "vorspannung_beispiel_4_gerissen")
