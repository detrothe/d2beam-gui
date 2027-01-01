# Erzeugt die Beispieldateien des Tutorials „Erdbeben mit dem Antwortspektrum“ aus der Testvorlage t54d
# (scripts/apptest/modelle). Aufruf: python3 gen_beispiele.py (vorher python3 scripts/apptest/modelle.py, falls
# die Vorlage fehlt).
#
# Kragstütze 2 × 3 m, Rechteck 30/40 cm, E = 30 000 MN/m² (EI = 48 000 kNm²), unten eingespannt. Massen aus Lasten
# (EN 1998-1, 3.2.4, m = (G + φ ψ2 Q)/g mit g = 10 m/s²):
#   bei 3 m: G = 179 kN, Q = 100 kN Nutzlast Kategorie A (ψ2 = 0,3, φ = 0,7 für „andere Geschosse“, NA Tab. NA.5)
#            → 17,9 t + 0,7 · 0,3 · 100 / 10 = 2,1 t = 20 t
#   am Kopf: G = 100 kN → 10 t
# Spektrum DIN EN 1998-1/NA:2011-01, Zone 2, C-R, γ_I = 1,0, q = 1,5 (wie App-Tests t54d, t54g, t56a).
import json, os
HIER = os.path.dirname(os.path.abspath(__file__))
VORLAGE = os.path.join(HIER, "../../../scripts/apptest/modelle/t54d_ersatzkraft_eigenform_na2011.d2beam")

def knotenlast(d, seq, i, lf, Pz):
    d["elements"].append({"seq": seq, "qname": "", "className": "TCAD_Knotenlast", "isActive": True,
        "isSelected": False, "multiSelected": False, "elTyp": 3, "index1": i, "two_obj": None,
        "knlast": {"node": i, "lf": lf, "Px": 0.0, "Pz": Pz, "Px_org": 0.0, "Pz_org": Pz, "p": [0.0, Pz, 0.0], "alpha": 0}})
    d["cadNodes"][i]["nel"] += 1

def grundmodell(name):
    d = json.load(open(VORLAGE))
    d.pop("apptest", None)
    d["dateiname"] = name
    d["qswerte"][0][0] = "Stütze 30/40"
    for e in d["elements"]:
        if e["className"] == "TCAD_Stab": e["name_querschnitt"] = "Stütze 30/40"
    d["elements"] = [e for e in d["elements"] if e["className"] != "TCAD_Knotenmasse"]
    for n in d["cadNodes"]: n["nel"] = sum(1 for e in d["elements"] for k in ("index1", "index2") if e.get(k) == n["ID"] - 1)
    seq = max(e["seq"] for e in d["elements"])
    knotenlast(d, seq + 1, 1, 1, 179.0); knotenlast(d, seq + 2, 2, 1, 100.0); knotenlast(d, seq + 3, 1, 2, 100.0)
    # Lastfälle: Bezeichnung, Kategorie, ψ0, ψ1, ψ2, Gruppe (leer), Masse, φ
    d["loadcases"] = [["Eigengewicht und Ausbau", "G", "", "", "", "", "true", ""],
                      ["Nutzlast Geschossdecke", "QA", "0.7", "0.5", "0.3", "", "true", "0.7"],
                      ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""]]
    d["nloadcases"] = d["max_Lastfall"] = 3
    d["max_value_lasten"] = [{"eload": 0.0} for _ in range(3)]
    # Erdbebensituation nach EN 1990, Gl. 6.12b: G + ψ2 Q ± E; K3 ohne E als Grundzustand
    d["combination"] = [["Erdbeben +", "1", "0.3", "1"], ["Erdbeben −", "1", "0.3", "-1"], ["quasi-ständig", "1", "0.3", ""]]
    d["ncombinations"] = 3
    d["umhuellende"] = [["Erdbeben", "1; 2"]]
    d["dyn_neigv"] = 2
    d["raster_xmin"], d["raster_xmax"], d["raster_zmin"], d["raster_zmax"] = -4, 4, -7, 1
    return d

# Beispiel 1: Ersatzkraftverfahren, Verteilung nach der Grundeigenform, Lastfall E = Lastfall 3
d = grundmodell("antwortspektrum_beispiel_1")
d["antwortspektrum"]["ersatzkraft"] = {"aktiv": True, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 3}
json.dump(d, open(os.path.join(HIER, "antwortspektrum_beispiel_1.d2beam"), "w"), indent=1, ensure_ascii=False)
print("antwortspektrum_beispiel_1.d2beam")

# Beispiel 2: dazu das multimodale Verfahren (CQC, Grundzustand Kombination 3) und die Verschiebungen
d = grundmodell("antwortspektrum_beispiel_2")
d["antwortspektrum"]["ersatzkraft"] = {"aktiv": True, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 3}
d["antwortspektrum"]["multimodal"] = {"aktiv": True, "ueberlagerung": "CQC", "xi": "5", "grund_art": "kombination", "grund_nr": 3}
d["antwortspektrum"]["verschiebung"] = {"qd": "", "nu": "0.5", "grenze": "0.005", "ebenen": "-3; -6", "theta_faktor": True, "qd_b": False, "elastisch": True}
json.dump(d, open(os.path.join(HIER, "antwortspektrum_beispiel_2.d2beam"), "w"), indent=1, ensure_ascii=False)
print("antwortspektrum_beispiel_2.d2beam")

# Beispiel 4: dieselbe Stütze als Teil einer Schule in Darmstadt (γ_I = 1,2), DIN EN 1998-1/NA:2023-11, S_aP,R = 0,9096 m/s²
# (GFZ, 475 Jahre), westlich (C-S) und östlich (A-R) der Rheingrabenverwerfung
for ort, untergrund in (("west", "C-S"), ("ost", "A-R")):
    name = "antwortspektrum_beispiel_4_" + ort
    d = grundmodell(name)
    d["antwortspektrum"] = {"id": "NA2023",
                            "p": {"SaPR": "0.9096", "wiederkehr": "475", "untergrund": untergrund, "gamma_I": "1.2", "q": "1.5"},
                            "quelle_text": "GFZ D-EQHAZ16, Darmstadt (8.65° O, 49.87° N), 10% in 50a: RP=475a", "quelle_datum": "",
                            "ersatzkraft": {"aktiv": True, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 3}}
    json.dump(d, open(os.path.join(HIER, name + ".d2beam"), "w"), indent=1, ensure_ascii=False)
    print(name + ".d2beam")

# Beispiel 5: dieselbe Stütze mit einer eigenen, erfundenen Norm; uebungsnorm.json ist die Datei zum Einlesen im Dialog „Eigene Normen“
# S_d(T_1) = 0,72 · 1,5 · 2,4/1,5 · 0,3/0,8446 = 0,6138 m/s², F_b = 18,41 kN = 1,152 · Beispiel 1
NORM = {"name": "Übungsnorm", "quelle": "erfunden, Tutorial Antwortspektrum", "beta0": 2.4, "a0": 1, "beta": 0.1, "klassen": [
    {"name": "fest", "S": 1, "T_B": 0.1, "T_C": 0.2, "T_D": 1},
    {"name": "mittel", "S": 1.2, "T_B": 0.1, "T_C": 0.25, "T_D": 1},
    {"name": "weich", "S": 1.5, "T_B": 0.1, "T_C": 0.3, "T_D": 1}]}
d = grundmodell("antwortspektrum_beispiel_5")
d["version"] = 24                       # Dateiversion mit eigenen Normen
d["antwortspektrum"] = {"id": "EIGEN:" + NORM["name"], "p": {"klasse": "weich", "agR": "0.6", "gamma_I": "1.2", "q": "1.5"}, "norm": NORM,
                        "ersatzkraft": {"aktiv": True, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 3}}
json.dump(d, open(os.path.join(HIER, "antwortspektrum_beispiel_5.d2beam"), "w"), indent=1, ensure_ascii=False)
print("antwortspektrum_beispiel_5.d2beam")

# gleiche Form wie normen_text in spektren/eigene_normen.ts: jede Baugrundklasse in einer Zeile
text = json.dumps({"format": "d2beam-eigene-normen", "version": 1, "normen": [NORM]}, indent=2, ensure_ascii=False)
for k in NORM["klassen"]:
    lang = json.dumps(k, indent=2, ensure_ascii=False).replace("\n", "\n" + 8 * " ")
    kurz = "{ " + json.dumps(k, ensure_ascii=False)[1:-1] + " }"
    text = text.replace(lang, kurz)
open(os.path.join(HIER, "uebungsnorm.json"), "w").write(text + "\n")
print("uebungsnorm.json")
