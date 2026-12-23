# Erzeugt die Beispieldateien des Tutorials „Stoß“ aus den Testvorlagen t68h und t68g (scripts/apptest/modelle).
# Aufruf: python3 gen_beispiele.py (vorher python3 scripts/apptest/modelle.py, falls die Vorlagen fehlen).
#
# Beispiel 1: Einfeldträger IPE 300, L = 6 m, Kugel 0,1 t fällt aus 1 m auf die Feldmitte, k = 20 000 kN/m
#             stoss_beispiel_1: elastisch, stoss_beispiel_1_plastisch: k_e = 4 k, Stoßzahl 0,5
# Beispiel 2: Stütze 40/40 cm, h = 4 m, unten eingespannt, oben gehalten, Pkw 1,5 t in 0,5 m Höhe
#             stoss_beispiel_2: 50 km/h, stoss_beispiel_2_30kmh: 30 km/h
import copy, json, os
HIER = os.path.dirname(os.path.abspath(__file__))
MODELLE = os.environ.get("D2BEAM_MODELLE", os.path.join(HIER, "../../../scripts/apptest/modelle"))


def vorlage(datei):
    with open(os.path.join(MODELLE, datei + ".d2beam")) as f:
        d = json.load(f)
    d.pop("apptest", None)
    return d


def speichern(d, name):
    d["dateiname"] = name
    with open(os.path.join(HIER, name + ".d2beam"), "w") as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
    print(name + ".d2beam")


def knoten(d, i, x, z):
    d["cadNodes"][i]["x"], d["cadNodes"][i]["z"] = x, z
    for e in d["elements"]:
        if e["className"] == "TCAD_Lager" and e["index1"] == i:
            e["node"]["x"], e["node"]["z"] = x, z


def zeitverlauf(d, **werte):
    # Vorgaben des Dialogs: HHT-α mit α = -0,05, ohne Dämpfung und ohne Ausgangszustand
    z = d["zeitverlauf"]
    z.update(verfahren="hht", hht_alpha=-0.05, xi=0.0, ausgang_art="keiner", kontrollknoten="2")
    z.update(werte)


# Beispiel 1 --------------------------------------------------------------------------------------------------------
d = vorlage("t68h_stoss_traeger_eigengewicht")
#               Name       mat      E       Iy    A     h   b    Def  γ     κ  ν    zso αT
d["qswerte"] = [["IPE 300", "mat-1", 210000, 8360, 53.8, 30, 15, 3, 78.5, 0.386, 0.3, 15, 1.2e-05, 0, 0, 0, 0, 0, 1]]
knoten(d, 0, 0, 0); knoten(d, 1, 3, 0); knoten(d, 2, 6, 0)
nr = 0
for e in d["elements"]:
    if e["className"] == "TCAD_Stab":
        nr += 1
        e["name_querschnitt"], e["elNo"], e["nTeil"] = "IPE 300", nr, 4
d["loadcases"], d["combination"], d["ncombinations"] = [["Eigengewicht"]], [], 0
d["raster_xmin"], d["raster_xmax"], d["raster_zmin"], d["raster_zmax"] = -1, 7, -2, 2
zeitverlauf(d, dt=0.0002, dauer=1.0, tabelle_k=250, kontroll_richtung=1)
d["zeitverlauf"]["stoss"].update(name="Kugel", masse=0.1, knoten="2", richtung=90.0, abstand=1.0, v0=0.0, k=20000.0, ke=20000.0)
speichern(d, "stoss_beispiel_1")
d["zeitverlauf"]["stoss"].update(entlastung="plastisch", ke=80000.0)
speichern(d, "stoss_beispiel_1_plastisch")

# Beispiel 2 --------------------------------------------------------------------------------------------------------
d = vorlage("t68g_stoss_pkw_kragarm")
d["qswerte"] = [["Stütze 40/40", "mat-1", 30000, 213333.333333333, 1600, 40, 40, 1, 25, 0, 0.2, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
d["elements"] = [e for e in d["elements"] if e["className"] != "TCAD_Knotenmasse"]
n3 = copy.deepcopy(d["cadNodes"][1]); n3["ID"] = 3; d["cadNodes"].append(n3)
stab = d["elements"][0]; stab["name_querschnitt"] = "Stütze 40/40"
stab2 = copy.deepcopy(stab)
stab2.update(seq=10, index1=1, index2=2, elNo=2, nTeil=4)
lager = copy.deepcopy(d["elements"][1])
lager.update(seq=11, index1=2); lager["node"]["L_org"] = [1, 0, 0]
d["elements"] += [stab2, lager]
knoten(d, 0, 0, 0); knoten(d, 1, 0, -0.5); knoten(d, 2, 0, -4)
for n in d["cadNodes"]:
    n["nel"] = 2
d["loadcases"] = [["Eigengewicht"]]
d["dyn_neigv"], d["drehmasse"] = 4, "false"
d["raster_xmin"], d["raster_xmax"], d["raster_zmin"], d["raster_zmax"] = -3, 3, -5, 1
zeitverlauf(d, dt=0.0005, dauer=0.2, tabelle_k=20, kontroll_richtung=0)
d["zeitverlauf"]["stoss"].update(richtung=0.0, v0=13.89)
speichern(d, "stoss_beispiel_2")
d["zeitverlauf"]["stoss"].update(v0=8.33)
speichern(d, "stoss_beispiel_2_30kmh")
