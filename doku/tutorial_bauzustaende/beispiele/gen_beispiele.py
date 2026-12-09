# Erzeugt die Beispieldateien des Tutorials „Bauzustände“ aus der Testvorlage t30d (scripts/apptest/modelle).
# Aufruf: python3 gen_beispiele.py   (vorher python3 scripts/apptest/modelle.py, falls die Vorlage fehlt)
import json, os
HIER = os.path.dirname(os.path.abspath(__file__))
VORLAGE = os.path.join(HIER, "../../../scripts/apptest/modelle/t30d_bau_gelenk_schliessen.d2beam")

# Beispiel 1: Zweifeldträger aus zwei Fertigteil-Einfeldträgern, Gelenk über der Mittelstütze wird geschlossen
d = json.load(open(VORLAGE))
d.pop("apptest", None)
d["dateiname"] = "bauzustaende_beispiel_1"
# Fertigteilträger b/h = 30/60 cm, C30/37 (E = 33000 MN/m²), Werte aus b und h (werte[7] = 1)
d["qswerte"] = [["FT 30/60", "mat-1", 33000, 540000, 1800, 60, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1]]
for e in d["elements"]:
    if e["className"] == "TCAD_Stab": e["name_querschnitt"] = "FT 30/60"
d["loadcases"] = [["Fertigteile + Decke (g1)"], ["Ausbau (g2)"]]
# Bauablauf (Stufe 6c): B1 Montage, B2 verbunden; Kombination K1 = Endsystem zum Vergleich
d["bauablauf"][0].update(name="Montage", faktoren=["1", ""])
d["bauablauf"][1].update(name="verbunden", faktoren=["", "1"])
d["combination"] = [["Endsystem", "1", "1"]]
d["raster_xmin"], d["raster_xmax"], d["raster_zmin"], d["raster_zmax"] = -1, 13, -4, 4
json.dump(d, open(os.path.join(HIER, "bauzustaende_beispiel_1.d2beam"), "w"), indent=1, ensure_ascii=False)
print("bauzustaende_beispiel_1.d2beam")

# Beispiel 1 mit Nutzlast (Schritt 10): LF 3 Nutzlast q = 5 kN/m, K2 = 1,35 × Bauablauf (Ende B2) + 1,5 × Nutzlast,
# K3 = Bauablauf + Nutzlast (Gebrauch); M_B = 1,35·(-45) + 1,5·(-22,5) = -94,5 kNm bzw. -45 - 22,5 = -67,5 kNm
d1 = json.load(open(os.path.join(HIER, "bauzustaende_beispiel_1.d2beam")))
d1["dateiname"] = "bauzustaende_beispiel_1_nutzlast"
d1["loadcases"].append(["Nutzlast (q)"]); d1["nloadcases"] = 3; d1["max_Lastfall"] = 3
seq = max(e.get("seq", 0) for e in d1["elements"] for e in [e] + e.get("elast", []))
for e in d1["elements"]:
    if e["className"] == "TCAD_Stab":
        seq += 1
        e["elast"].append(dict(e["elast"][0], seq=seq, lastfall=3, pL=5.0, pR=5.0))
if len(d1.get("max_value_lasten", [])) >= 1:
    while len(d1["max_value_lasten"]) < 3: d1["max_value_lasten"].append(dict(d1["max_value_lasten"][0]))
d1["bauablauf"][0]["faktoren"] = ["1", "", ""]; d1["bauablauf"][1]["faktoren"] = ["", "1", ""]
d1["combination"] = [["Endsystem", "1", "1", ""], ["GZT", "", "", "1.5"], ["GZG", "", "", "1"]]
d1["ncombinations"] = 3
k0 = d1["kombination_nl"][0]
d1["kombination_nl"] = [dict(k0), dict(k0, ausgang_bau=2, faktor_bau=1.35), dict(k0, ausgang_bau=2)]
d1["bauzustaende"] = 1
json.dump(d1, open(os.path.join(HIER, "bauzustaende_beispiel_1_nutzlast.d2beam"), "w"), indent=1, ensure_ascii=False)
print("bauzustaende_beispiel_1_nutzlast.d2beam")

# Beispiel 2: Kragträger mit Sprieße (Baustütze), Sprieße wird nach dem Betonieren ausgebaut
src = open(os.path.join(HIER, "../../../scripts/apptest/modelle.py")).read()
ns = {}
a = src.index("QS = ["); exec("import json\n" + src[a:src.index("\n#", src.index("def save", a))], ns)
for f in ("def knl(", "def bau("):
    k = src.index(f); exec(src[k:src.index("\n#", k)], ns)
M, knl, bau = ns["M"], ns["knl"], ns["bau"]
m = M("bauzustaende_beispiel_2", nlf=1, kombis=[["gestützt", "1"], ["Sprieße raus", ""], ["Endsystem", "1"]])
m.d["loadcases"] = [["Platte betonieren (g)"]]
m.d["qswerte"] = [["FT 30/50", "mat-1", 33000, 312500, 1500, 50, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1],
                  ["Rohr 114,3x5", "mat-1", 210000, 257, 17.2, 11.4, 11.4, 0, 0, 0, 0.3, 30, 1.2e-05, 0, 0, 0, 0, 0, 1]]
m.d["qsclassname"] = ["QuerschnittRechteck"] * 2; m.d["nquerschnittsets"] = 2
A = m.knoten(0, 0); B = m.knoten(4, 0); C = m.knoten(4, 3)
st = m.stab(A, B); st["name_querschnitt"] = "FT 30/50"; m.streckenlast(st, 1, 0, 10.0, 10.0)
sp = m.stab(B, C); sp["name_querschnitt"] = "Rohr 114,3x5"; sp["stabTyp"] = 1      # Sprieße als Fachwerkstab
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 0))
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), aus="2"), knl()]
m.d["raster_xmin"], m.d["raster_xmax"], m.d["raster_zmin"], m.d["raster_zmax"] = -1, 6, -1, 4
m.save(os.path.join(HIER, "bauzustaende_beispiel_2.d2beam"))
print("bauzustaende_beispiel_2.d2beam")

# Beispiel 3: zweistöckiger Ortbetonrahmen, Schalung als Lasten (eigenes Skript)
import subprocess, sys
subprocess.run([sys.executable, os.path.join(HIER, "gen_rahmen_lasten.py"), os.path.join(HIER, "bauzustaende_beispiel_3.d2beam")], check=True)
print("bauzustaende_beispiel_3.d2beam")

# Beispiel 4: Zweifeldträger 4 m + 6 m aus Fertigteilen mit Kriechen (Testvorlage t31d): T-Querschnitt 230/20 + 30/40,
# C20/25, RH 80 %, h0 = 200 mm, Belastung mit 10 Tagen; B1 Montage (g = 14,5 kN/m, 20 Tage), B2 verbunden (Gelenk
# geschlossen, Ausbau 10 kN/m); K1 = Ende B2 ohne eigene Last bis t = ∞, K2 = Einguss (alles am Endsystem)
d4 = json.load(open(os.path.join(HIER, "../../../scripts/apptest/modelle/t31d_kriechen_zweifeldtraeger_systemwechsel.d2beam")))
d4.pop("apptest", None)
d4["dateiname"] = "bauzustaende_beispiel_4"
d4["qswerte"][0][0] = "T 230/60"
for e in d4["elements"]:
    if e["className"] == "TCAD_Stab": e["name_querschnitt"] = "T 230/60"
d4["loadcases"] = [["Fertigteil + Ortbeton (g1)"], ["Ausbau (g2)"]]
d4["bauablauf"][0].update(name="Montage", dauer=20)
d4["bauablauf"][1].update(name="verbunden", dauer=0)
k0 = d4["kombination_nl"][0]
d4["combination"] = [["t = ∞", "", ""], ["Einguss", "1", "1"]]; d4["ncombinations"] = 2
d4["kombination_nl"] = [dict(k0, ausgang_bau=2, bis_unendlich=True, dphi=0.1), dict(k0)]
d4["bauzustaende"] = 2
d4["raster_xmin"], d4["raster_xmax"], d4["raster_zmin"], d4["raster_zmax"] = -1, 11, -4, 4
json.dump(d4, open(os.path.join(HIER, "bauzustaende_beispiel_4.d2beam"), "w"), indent=1, ensure_ascii=False)
print("bauzustaende_beispiel_4.d2beam")

# Beispiel 3, Varianten: Schalung auf drei Stützen, mit Kriechen (eigenes Skript)
subprocess.run([sys.executable, os.path.join(HIER, "gen_rahmen_varianten.py"), HIER], check=True)
