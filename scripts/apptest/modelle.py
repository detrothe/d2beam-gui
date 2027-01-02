# Erzeugt die Testmodelle (.d2beam, Version 6, t17 Version 7) im Ordner modelle/.
# Aufruf: python3 modelle.py
# Die Sollwerte stehen in pruefen.py.
import json, os
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelle"), exist_ok=True)
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelle"))
QS = ["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]   # EI=48000, EA=3.6e6, schubstarr

def basis(name, th2=False, nlf=1, kombis=None):
    return {"created_by": "d2beam-gui", "version": 6, "system": 0, "dateiname": name,
            "nloadcases": nlf, "ncombinations": len(kombis or []), "nquerschnittsets": 1, "nelteilungen": 10,
            "einheit_kraft": "kN", "einheit_bemassung": "m", "n_iter": 20, "THIIO_flag": "1" if th2 else "0",
            "matprop_flag": "0", "maxU_node_ID": "", "maxU_dir": "1", "maxU_schief": "0", "neigv": 1,
            "P_delta": "false", "ausgabe_SG": "true", "epsDisp_tol": "1e-9", "epsForce_tol": "1e-12", "stadyn": "0",
            "dyn_neigv": 1, "eig_solver": "2", "niter_neigv": "500", "freetxt": "", "max_Lastfall": nlf,
            "raster_dx": 1, "raster_dz": 1, "raster_offset_x": 0, "raster_offset_z": 0, "raster_xmin": -1,
            "raster_xmax": 15, "raster_zmin": -10, "raster_zmax": 10, "fangweite_cursor": 20, "maxBettung": 0,
            "minMass": "0.0", "loadcases": [[""] for _ in range(nlf)], "combination": kombis or [],
            "qsclassname": ["QuerschnittRechteck"], "qswerte": [QS], "cadNodes": [], "elements": [],
            "max_value_lasten": [{"eload": 0} for _ in range(nlf)]}

class M:
    def __init__(self, name, **kw):
        self.d = basis(name, **kw); self.seq = 0
    def s(self):
        self.seq += 1; return self.seq
    def knoten(self, x, z):
        i = len(self.d["cadNodes"])
        self.d["cadNodes"].append({"qname": "", "isActive": True, "ID": i + 1, "x": x, "z": z, "nel": 0,
                                   "index_FE": -1, "offset_Px": 0, "offset_Pz": 0, "offset_My": 0})
        return i
    def stab(self, i1, i2, aL=0, aR=0, gelenk=(0,)*6, nTeil=1, k0=0, feder=(None,)*6, k1=0, qs="t"):
        e = {"seq": self.s(), "qname": "", "className": "TCAD_Stab", "isActive": True, "isSelected": False,
             "multiSelected": False, "elTyp": 2, "index1": i1, "two_obj": None, "elNo": 1, "stabTyp": 0,
             "index2": i2, "name_querschnitt": qs, "nGelenke": sum(1 for g in gelenk if g), "gelenk": list(gelenk),
             "sinus": 0, "cosinus": 1, "alpha": 0, "aL": aL, "aR": aR, "k_0": k0, "nTeil": nTeil, "elast": [],
             "feder": list(feder)}
        if k1:
            e["k_1"] = k1                 # Schubbettung, ab Dateiversion 10
            self.d["version"] = max(self.d["version"], 10)
        self.d["elements"].append(e)
        for i in (i1, i2): self.d["cadNodes"][i]["nel"] += 1
        return e
    def streckenlast(self, st, lf, art, pL, pR):
        st["elast"].append({"seq": self.s(), "className": "TCAD_Streckenlast", "lastfall": lf, "isActive": True,
                            "isSelected": False, "multiSelected": False, "typ": 0, "art": art, "pL": pL, "pR": pR,
                            "xa": 0.0, "xb": -1.0})
    def einzellast(self, st, lf, xe, Pz, Px=0.0, My=0.0):
        st["elast"].append({"seq": self.s(), "className": "TCAD_Einzellast", "lastfall": lf, "isActive": True,
                            "isSelected": False, "multiSelected": False, "typ": 1, "xe": xe, "Pz": Pz, "Px": Px,
                            "M": My, "alpha": 0.0, "stabbezug": True})
    def vorverformung(self, st, lf, w0a, w0m, w0e, eingabeart=0):
        st["elast"].append({"seq": self.s(), "className": "TCAD_Stabvorverformung", "lastfall": lf, "isActive": True,
                            "isSelected": False, "multiSelected": False, "typ": 5, "w0a": w0a, "w0m": w0m, "w0e": w0e,
                            "eingabeart": eingabeart})
    def lager(self, i, Lorg, kx=0, kz=0, kphi=0, feder=(None,) * 3, ausfall=(0, 0, 0)):
        """Lorg[j] = 1 starr, 0 frei bzw. Feder kx, kz, kphi; feder: Kennlinie je Richtung, ausfall: -1/+1 fällt bei
        negativer/positiver Verschiebung aus (Stufe 3a)"""
        n = self.d["cadNodes"][i]
        self.d["elements"].append({"seq": self.s(), "qname": "", "className": "TCAD_Lager", "isActive": True,
            "isSelected": False, "multiSelected": False, "elTyp": 4, "index1": i, "two_obj": None, "nel": 0,
            "node": {"x": n["x"], "z": n["z"], "L": [0, 0, 0], "L_org": list(Lorg), "kx": kx, "kz": kz, "kphi": kphi,
                     "nel": 0, "is_used": False, "phi": 0, "co": 1, "si": 0, "show_phi": True, "spring_index": -1,
                     "feder": list(feder), "ausfall": list(ausfall)}})
        n["nel"] += 1
    def knotenlast(self, i, lf, Px, Pz, My=0):
        self.d["elements"].append({"seq": self.s(), "qname": "", "className": "TCAD_Knotenlast", "isActive": True,
            "isSelected": False, "multiSelected": False, "elTyp": 3, "index1": i, "two_obj": None,
            "knlast": {"node": i, "lf": lf, "Px": Px, "Pz": Pz, "Px_org": Px, "Pz_org": Pz, "p": [Px, Pz, My], "alpha": 0}})
        self.d["cadNodes"][i]["nel"] += 1
    def knotenverformung(self, i, lf, ux="", uz="", phi=""):
        self.d["elements"].append({"seq": self.s(), "qname": "", "className": "TCAD_Knotenverformung", "isActive": True,
            "isSelected": False, "multiSelected": False, "elTyp": 12, "index1": i, "two_obj": None,
            "nodeDisp": {"node": i, "lf": lf, "dispx0": ux, "dispz0": uz, "phi0": phi}})
        self.d["cadNodes"][i]["nel"] += 1
    def federkennlinie(self, name, art, c, Fy_plus=None, Fy_minus=None, interaktion=None, Npl_zug=0.0, Npl_druck=0.0):
        """linear, oder elastisch-plastisch mit Fy_plus > 0, Fy_minus < 0, optional M-N-Interaktion"""
        self.d["version"] = 7
        k = {"name": name, "art": art, "typ": "linear", "c": c}
        if Fy_plus is not None:
            k.update({"typ": "elastoplastisch", "Fy_plus": Fy_plus, "Fy_minus": Fy_minus, "symmetrisch": Fy_minus == -Fy_plus})
        if interaktion:
            k.update({"interaktion": interaktion, "Npl_zug": Npl_zug, "Npl_druck": Npl_druck})
        self.d.setdefault("federkennlinien", []).append(k)
        return k

    def polygon(self, name, art, punkte, spiegeln=True, nach_plus="konstant", nach_minus="konstant"):
        """Polygon-Kennlinie, punkte [(s [m bzw. rad], F)], ohne Ursprung"""
        k = self.federkennlinie(name, art, 1.0)
        k.update({"typ": "polygon", "punkte": [list(p) for p in punkte], "spiegeln": spiegeln,
                  "nach_letztem_punkt_plus": nach_plus, "nach_letztem_punkt_minus": nach_minus})
        q = sorted([p for p in punkte if p[0] > 0])
        k["c"] = next(p[1] / p[0] for p in q if p[1] != 0)    # Sekante zum ersten Punkt mit F != 0
        return k
    def save(self, f):
        # Maxima der Streckenlasten je Lastfall: die App skaliert damit die Darstellung (0 = nicht sichtbar)
        mx = [0.0] * self.d["nloadcases"]
        for e in self.d["elements"]:
            for l in e.get("elast", []):
                if l.get("typ") == 0 and 1 <= l["lastfall"] <= len(mx):
                    mx[l["lastfall"] - 1] = max(mx[l["lastfall"] - 1], abs(l["pL"]), abs(l["pR"]))
        self.d["max_value_lasten"] = [{"eload": v} for v in mx]
        bauablauf_umwandeln(self.d)
        json.dump(self.d, open(f, "w"), indent=1)


_BAU_FELDER = ("bauphase", "stab_ein", "stab_aus", "einbau", "lager_ein", "lager_aus", "gelenk_zu", "gelenk_auf")


def bauablauf_umwandeln(d):
    """Stufe 6c: Kombinationen mit bauphase (wie bau() sie erzeugt) am Anfang der Liste werden zum Bauablauf
    (Phasen B1 … Bn), die übrigen Kombinationen bekommen ausgang_bau statt eines Verweises auf eine Phase.
    Die Rechnung stellt die Phasen wieder vor die Kombinationen, die interne Nummerierung bleibt also gleich."""
    kn = d.get("kombination_nl") or []
    nbau = 0
    while nbau < len(kn) and kn[nbau].get("bauphase") and kn[nbau].get("ausgangszustand", 0) == nbau:
        nbau += 1
    assert not any(k.get("bauphase") for k in kn[nbau:]), "Bauphasen müssen am Anfang stehen und aufeinander folgen"
    if nbau == 0:
        return
    tab = d["combination"]
    phasen = []
    for i, k in enumerate(kn[:nbau]):
        p = {"name": tab[i][0], "faktoren": tab[i][1:], "n_schritte": k.get("n_schritte", 1)}
        for f in _BAU_FELDER[1:] + ("dauer", "dphi"):
            if f in k:
                p[f] = k[f]
        assert k.get("aufbringen", "voll") == "voll", "Bauphasen werden immer voll aufgebracht"
        phasen.append(p)
    rest = []
    for k in kn[nbau:]:
        k = {f: v for f, v in k.items() if f not in _BAU_FELDER}
        a = k.get("ausgangszustand", 0)
        k["ausgang_bau"] = a if 1 <= a <= nbau else 0
        k["ausgangszustand"] = a - nbau if a > nbau else 0
        rest.append(k)
    d["bauablauf"] = phasen
    d["kombination_nl"] = rest
    d["combination"] = tab[nbau:]
    d["ncombinations"] = len(d["combination"])
    zv = d.get("zeitverlauf")
    if zv and zv.get("ausgang_art") == "kombination":
        if zv.get("ausgang_nr", 1) <= nbau:
            zv["ausgang_art"] = "bauablauf"
        else:
            zv["ausgang_nr"] -= nbau

# T1: Längslast trapezförmig (Art 3, global x längs Stab), beidseitig in x gehalten
m = M("t1"); a = m.knoten(0, 0); b = m.knoten(4, 0); st = m.stab(a, b)
m.streckenlast(st, 1, 3, 0.0, 10000.0); m.lager(a, (1, 1, 0)); m.lager(b, (1, 1, 0)); m.save("t1_laengslast.d2beam")

# T2: schräger Stab 45°, starres Ende links 1 m, Last Art 4 (global x, Projektion)
m = M("t2"); a = m.knoten(0, 0); b = m.knoten(3, 3); st = m.stab(a, b, aL=1.0)
m.streckenlast(st, 1, 4, 10.0, 10.0); m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 0)); m.save("t2_projektion_x.d2beam")

# T3: Th. II. O., Kombination 2*LF1 + 2*LF2; LF1 Art 3 (x längs), LF2 Art 0 (quer)
m = M("t3", th2=True, nlf=2, kombis=[["K1", "2", "2"]]); a = m.knoten(0, 0); b = m.knoten(4, 0); st = m.stab(a, b)
m.streckenlast(st, 1, 3, 10.0, 10.0); m.streckenlast(st, 2, 0, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t3_th2_faktor.d2beam")

# T4: Knotenverformung (Drehung 5 mrad) an Einspannung mit starrem Ende 1 m, rechts gelenkig
m = M("t4"); a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, aL=1.0)
m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); m.knotenverformung(a, 1, phi="5"); m.save("t4_knotenverf_starr.d2beam")

# T5: Knotenverformung (Drehung 5 mrad) an Einspannung, Momentengelenk am Stabanfang, rechts gelenkig
m = M("t5"); a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0))
m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); m.knotenverformung(a, 1, phi="5"); m.save("t5_knotenverf_gelenk.d2beam")

# T6: Th. II. O., gelenkige Stütze (waagerecht gezeichnet) mit Druck 1000 kN und Vorkrümmung Stich 20 mm, nTeil=4
for n in (1, 4):
    m = M("t6", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=n)
    m.vorverformung(st, 1, 0.0, 20.0, 0.0); m.knotenlast(b, 1, -1000.0, 0.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save(f"t6_vorverformung_n{n}.d2beam")

# T7/T8: Stütze L = 20 m, Druck 300 kN, Vorkrümmung Stich 50 mm, 2 bzw. 8 Elemente
m = M("t7", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(20, 0); st = m.stab(a, b, nTeil=2)
m.vorverformung(st, 1, 0.0, 50.0, 0.0); m.knotenlast(b, 1, -300.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t7_vorverformung_L20_n2.d2beam")
m.d["elements"][0]["nTeil"] = 8; m.save("t8_vorverformung_L20_n8.d2beam")

# T9: Knickeigenwerte mit GSL (eig_solver 0) und ARPACK (2), neigv = 3, dyn_neigv = 1
m = M("t9", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=8)
m.knotenlast(b, 1, -1000.0, 0.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.d["eig_solver"] = "0"; m.d["neigv"] = 3; m.d["dyn_neigv"] = 1; m.save("t9_knicken_gsl.d2beam")
m.d["eig_solver"] = "2"; m.save("t9b_knicken_arpack.d2beam")

# T10: Eigenfrequenzen Einfeldträger (h = 1 m, b = 0,3 m, wichte 25), 16 Elemente, ohne/mit Drehträgheit
QS10 = ["d", "mat-1", 30000, 2500000, 3000, 100, 30, 1, 25, 0, 0.3, 50, 1e-05, 0, 0, 0, 0, 0, 1]
for dm in ("false", "true"):
    m = M("t10", nlf=1); m.d["qswerte"] = [QS10]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 4; m.d["drehmasse"] = dm
    a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=16); st["name_querschnitt"] = "d"
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    m.save(f"t10{'b' if dm == 'true' else 'a'}_dynamik_drehmasse_{dm}.d2beam")

# T11: nichtlinear, Fachwerk 4 x 4 m mit zwei Diagonalen "nur Zug", H = 100 kN oben links
m = M("t11", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"; m.d["system"] = 1
C = m.knoten(0, 0); D = m.knoten(4, 0); A = m.knoten(0, 4); B = m.knoten(4, 4)
for (i, j, typ) in ((A, C, 1), (B, D, 1), (C, D, 1), (A, D, 2), (C, B, 2)):
    st = m.stab(i, j); st["stabTyp"] = typ
m.knotenlast(C, 1, 100.0, 0.0); m.lager(A, (1, 1, 0)); m.lager(B, (1, 1, 0))
m.save("t11_nichtlinear_nur_zug.d2beam")
# T12: Rahmen mit Th. II. O., Schiefstellung aus 1. Eigenform (10 mm), vorgegebene Verschiebung 20 mm an
# einem freien Knoten (nur LF 2); in der App erstelltes Modell, Sollwerte aus nachrechnung/t12_nachrechnung.py
import shutil
shutil.copy(os.path.join("..", "feste_modelle", "t12_th2_schiefstellung_knotenverf.d2beam"), "t12_th2_schiefstellung_knotenverf.d2beam")
# dieselbe Rechnung mit den anderen Eigenwertlösern (Vorlage: 2 = ARPACK; 0 = GSL, 1 = Simultane Vektoriteration)
for _solver, _name in (("0", "t12b_th2_schiefstellung_knotenverf_gsl"), ("1", "t12c_th2_schiefstellung_knotenverf_simvek")):
    _d = json.load(open("t12_th2_schiefstellung_knotenverf.d2beam")); _d["eig_solver"] = _solver
    json.dump(_d, open(_name + ".d2beam", "w"))

# T13: Extremwerte Th. I. O., Einfeldträger L = 10 m; LF 1 Gleichlast 10 kN/m, LF 2 Einzellasten 20 kN bei
# x = 2 m und 30 kN bei x = 6,5 m (Stab wird in 1.1, 1.2, 1.3 geteilt); K1 = 1,35 LF 1 + 1,5 LF 2
m = M("t13", nlf=2, kombis=[["K1", "1.35", "1.5"]]); a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.einzellast(st, 2, 2.0, 20.0); m.einzellast(st, 2, 6.5, 30.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t13_extremwerte_th1.d2beam")

# T14: Extremwerte Th. II. O., Einfeldträger L = 5 m, Dreieckslast 0 bis 20 kN/m, Druck 1000 kN, 8 Elemente
m = M("t14", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=8)
m.streckenlast(st, 1, 0, 0.0, 20.0); m.knotenlast(b, 1, -1000.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t14_extremwerte_th2.d2beam")

# T15: Extremwerte mit Bettung: Balken L = 20 m auf elastischer Bettung k = 192000 kN/m² (lambda = 1/m),
# Einzellast 100 kN in der Mitte, 40 Elemente (praktisch unendlich langer Balken)
m = M("t15", nlf=1); a = m.knoten(0, 0); b = m.knoten(20, 0); st = m.stab(a, b, nTeil=40, k0=192000.0)
m.einzellast(st, 1, 10.0, 100.0); m.lager(a, (1, 0, 0)); m.save("t15_extremwerte_bettung.d2beam")
# T16: geneigter Rahmen (Satteldach) mit Th. II. O., K1 Strecken- und Einzellasten, K2 Horizontallast 500 kN
# und Stabvorverformung (Anfang 0, Stich 3, Ende 5 mm) auf dem in 4 Teile geteilten Stab 1; in der App
# erstelltes Modell, Sollwerte aus nachrechnung/t16_nachrechnung.py
shutil.copy(os.path.join("..", "feste_modelle", "t16_th2_vorverformung_rahmen.d2beam"), "t16_th2_vorverformung_rahmen.d2beam")
# T40g: Zweifeldträger 2 × 3 m, Schichtenstab 3 nichtlinear, je zwei Einzellasten im Feld, Laststeigerung Δλ = 1 bis 40,
# Kraft-Toleranz 1e-12 (Datei des Nutzers, Feldbewehrung unten auf z = 35 cm korrigiert): früher Abbruch beim
# ersten Riss über der Mittelstütze (λ ≈ 21), Schritte ohne Konvergenz werden jetzt übernommen
shutil.copy(os.path.join("..", "feste_modelle", "t40g_schicht_nl_zweifeld_stuetzriss.d2beam"), "t40g_schicht_nl_zweifeld_stuetzriss.d2beam")

# T17: Federgelenke (Stufe 1, linear), Sollwerte aus nachrechnung/t17_nachrechnung.py
# t17a: Kragarm L = 4 m, Drehfeder am eingespannten Anfang c = 24000 kNm/rad, Pz = 10 kN am Ende
m = M("t17a"); m.federkennlinie("Dreh", "M", 24000.0); a = m.knoten(0, 0); b = m.knoten(4, 0)
st = m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Dreh", None, None, None))
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 10.0); m.save("t17a_federgelenk_kragarm.d2beam")
# t17b: schräger Stab (0,0)-(4,3), starres Ende 1 m, Querkraftfeder am Anfang 20000 kN/m, Normalkraftfeder am
# Ende 50000 kN/m; a eingespannt, b in z gehalten; LF 1 Verdrehung 5 mrad an a, LF 2 Px = 10 kN an b,
# K1 = 1,0 LF 1 + 1,5 LF 2
m = M("t17b", nlf=2, kombis=[["K1", "1", "1.5"]]); m.federkennlinie("Quer", "V", 20000.0)
m.federkennlinie("Laengs", "N", 50000.0); a = m.knoten(0, 0); b = m.knoten(4, 3)
st = m.stab(a, b, aL=1.0, gelenk=(0, 1, 0, 1, 0, 0), feder=(None, "Quer", None, "Laengs", None, None))
m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); m.knotenverformung(a, 1, phi="5"); m.knotenlast(b, 2, 10.0, 0.0)
m.save("t17b_federgelenk_schraeg.d2beam")

# T18: Federgelenke mit Th. II. O., Knicken und Dynamik; Sollwerte aus nachrechnung/t18_nachrechnung.py.
# Jedes Modell zusätzlich als Zwilling „_lager“, bei dem die Feder als Lagerfeder am Knoten sitzt (gleiche Mechanik).
# t18a: Kragstütze L = 5 m (waagerecht gezeichnet), Drehfeder am Fuß c = 19200 kNm/rad, Kopf: P = 1000 kN Druck,
#       H = 10 kN; Th. II. O. mit Knickeigenwert, 8 Elemente
for zwilling in (False, True):
    m = M("t18a", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0)
    if zwilling:
        st = m.stab(a, b, nTeil=8); m.lager(a, (1, 1, 0), kphi=19200.0)
    else:
        m.federkennlinie("Fuss", "M", 19200.0)
        st = m.stab(a, b, nTeil=8, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None))
        m.lager(a, (1, 1, 1))
    m.knotenlast(b, 1, -1000.0, 10.0)
    m.save("t18a_federgelenk_th2_knicken" + ("_lager" if zwilling else "") + ".d2beam")
# t18b: Stütze L = 5 m, am Fuß eingespannt mit Querkraftfeder c = 5000 kN/m, Kopf gelenkig verschieblich in
#       Längsrichtung; P = 1000 kN Druck, Einzellast 10 kN in der Mitte; Th. II. O. mit Knickeigenwert.
#       Zwilling: Lagerfeder kz = 5000 kN/m
for zwilling in (False, True):
    m = M("t18b", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0)
    if zwilling:
        st = m.stab(a, b, nTeil=8); m.lager(a, (1, 0, 1), kz=5000.0)
    else:
        m.federkennlinie("Quer", "V", 5000.0)
        st = m.stab(a, b, nTeil=8, gelenk=(0, 1, 0, 0, 0, 0), feder=(None, "Quer", None, None, None, None))
        m.lager(a, (1, 1, 1))
    m.lager(b, (0, 1, 0)); m.knotenlast(b, 1, -1000.0, 0.0); m.einzellast(st, 1, 2.5, 10.0)
    m.save("t18b_federgelenk_quer_th2" + ("_lager" if zwilling else "") + ".d2beam")
# t18c: Eigenfrequenzen Kragarm L = 5 m (QS h = 1 m wie t10), Drehfeder am Fuß c = EI/L = 150000 kNm/rad,
#       16 Elemente, ohne Drehträgheit
for zwilling in (False, True):
    m = M("t18c", nlf=1); m.d["qswerte"] = [QS10]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 3; m.d["drehmasse"] = "false"
    a = m.knoten(0, 0); b = m.knoten(5, 0)
    if zwilling:
        st = m.stab(a, b, nTeil=16); m.lager(a, (1, 1, 0), kphi=150000.0)
    else:
        m.federkennlinie("Fuss", "M", 150000.0)
        st = m.stab(a, b, nTeil=16, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None))
        m.lager(a, (1, 1, 1))
    st["name_querschnitt"] = "d"
    m.save("t18c_federgelenk_dynamik" + ("_lager" if zwilling else "") + ".d2beam")

# T19: Fließgelenke (Stufe 2): beidseitig eingespannter Träger L = 6 m (Zwischenknoten in der Mitte), Drehfedern
#      an beiden Einspannungen c = 1e6 kNm/rad, F_y+ = 25 kNm, F_y- = -20 kNm, Gleichlast 10 kN/m;
#      t19a nichtlinear K1 = 1,0 LF 1, K2 = -1,0 LF 1; t19b dasselbe linear (Hinweis, Rechnung mit c)
for nl in (True, False):
    m = M("t19", nlf=1, kombis=[["K1", "1"], ["K2", "-1"]]); m.d["matprop_flag"] = "1" if nl else "0"
    m.federkennlinie("Fliess", "M", 1.0e6, 25.0, -20.0)
    a = m.knoten(0, 0); mi = m.knoten(3, 0); b = m.knoten(6, 0)
    s1 = m.stab(a, mi, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fliess", None, None, None))
    s2 = m.stab(mi, b, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Fliess"))
    for st in (s1, s2): m.streckenlast(st, 1, 0, 10.0, 10.0)
    m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1))
    m.save("t19a_fliessgelenk_eingespannt.d2beam" if nl else "t19b_fliessgelenk_linear_gerechnet.d2beam")

# T20: M-N-Interaktion (Stufe 2a): Träger L = 6 m, links eingespannt mit Drehfeder c = 1e6, M_pl = ±50 kNm,
#      rechts verschieblich gelenkig; LF 1 Gleichlast 10 kN/m, LF 2 Px = -100 kN am rechten Ende;
#      t20a I-Querschnitt (Npl Zug 1500, Druck 1000): K1 = LF1 + 6 LF2, K2 = LF1 - 6 LF2, K3 = LF1 + LF2
#      t20b Rechteckquerschnitt (Npl 1000): K1 = LF1 + 6 LF2
for name, ia, nz, nd, kombis in (("t20a_mn_interaktion_i_profil", "i_profil", 1500.0, 1000.0, [["K1", "1", "6"], ["K2", "1", "-6"], ["K3", "1", "1"]]),
                                 ("t20b_mn_interaktion_rechteck", "rechteck", 1000.0, 1000.0, [["K1", "1", "6"]])):
    m = M(name[:4], nlf=2, kombis=kombis); m.d["matprop_flag"] = "1"
    m.federkennlinie("MN", "M", 1.0e6, 50.0, -50.0, ia, nz, nd)
    a = m.knoten(0, 0); b = m.knoten(6, 0)
    st = m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "MN", None, None, None))
    m.streckenlast(st, 1, 0, 10.0, 10.0); m.knotenlast(b, 2, -100.0, 0.0)
    m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); m.save(name + ".d2beam")

# T21: Polygon-Kennlinien (Stufe 3), Sollwerte aus nachrechnung/t21_nachrechnung.py
# t21a: Kragarm L = 4 m, Drehfeder mit Spiel (1 mrad; 0) (3; 40) (5; 50), gespiegelt; K1 Pz = 11,25 kN, K2 nach oben
m = M("t21a", nlf=1, kombis=[["K1", "1"], ["K2", "-1"]]); m.d["matprop_flag"] = "1"
m.polygon("Spiel", "M", [(0.001, 0.0), (0.003, 40.0), (0.005, 50.0)])
a = m.knoten(0, 0); b = m.knoten(4, 0)
m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Spiel", None, None, None))
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 11.25); m.save("t21a_polygon_spiel_kragarm.d2beam")
# t21b/c: eingespannter Träger L = 6 m wie t19, Drehfedern als Polygon; c: danach Versagen
for name, pts, nach in (("t21b_polygon_eingespannt", [(0.0002, 20.0), (0.001, 24.0)], "konstant"),
                        ("t21c_polygon_versagen", [(0.0002, 10.0), (0.0005, 12.0)], "versagen")):
    m = M(name[:4], nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
    m.polygon("Poly", "M", pts, nach_plus=nach)
    a = m.knoten(0, 0); mi = m.knoten(3, 0); b = m.knoten(6, 0)
    s1 = m.stab(a, mi, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Poly", None, None, None))
    s2 = m.stab(mi, b, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Poly"))
    for st in (s1, s2): m.streckenlast(st, 1, 0, 10.0, 10.0)
    m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1)); m.save(name + ".d2beam")
# t21d: Stäbe a-m-b in Reihe, Normalkraftfeder am Ende b nur auf Zug (kein negativer Ast); K1 Px = +10, K2 Px = -10
m = M("t21d", nlf=1, kombis=[["K1", "1"], ["K2", "-1"]]); m.d["matprop_flag"] = "1"
m.polygon("nurZug", "N", [(0.001, 1800.0)], spiegeln=False)
a = m.knoten(0, 0); mi = m.knoten(2, 0); b = m.knoten(4, 0)
m.stab(a, mi); m.stab(mi, b, gelenk=(0, 0, 0, 1, 0, 0), feder=(None, None, None, "nurZug", None, None))
m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 0)); m.knotenlast(mi, 1, 10.0, 0.0); m.save("t21d_polygon_nur_zug.d2beam")
# t21e: wie t20 mit M-N-Interaktion als Polygon eta(N)
m = M("t21e", nlf=2, kombis=[["K1", "1", "6"], ["K2", "1", "-6"], ["K3", "1", "1"]]); m.d["matprop_flag"] = "1"
k = m.federkennlinie("MN", "M", 1.0e6, 50.0, -50.0, "polygon")
k["interaktion_punkte"] = [[-1000, 0], [-500, 0.5], [0, 1], [1000, 0.6], [1500, 0]]
a = m.knoten(0, 0); b = m.knoten(6, 0)
st = m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "MN", None, None, None))
m.streckenlast(st, 1, 0, 10.0, 10.0); m.knotenlast(b, 2, -100.0, 0.0)
m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); m.save("t21e_mn_interaktion_polygon.d2beam")

# T22: Knotenfedern mit Ausfall und Kennlinie (Stufe 3a), Sollwerte aus nachrechnung/t22_nachrechnung.py
# t22a: Zweifeldträger 2 x 4 m, a gelenkig, m in z gehalten, b Feder kz = 1e5 kN/m, fällt bei w < 0 (Abheben) aus;
#       LF 1 Gleichlast 10 kN/m nur im ersten Feld; K1 = 1,0 LF 1 (b hebt ab), K2 = -1,0 LF 1 (b drückt)
# t22c: wie t22a, aber linear gerechnet (Hinweis, Feder wirkt in beiden Richtungen)
for nl in (True, False):
    m = M("t22", nlf=1, kombis=[["K1", "1"], ["K2", "-1"]]); m.d["matprop_flag"] = "1" if nl else "0"
    a = m.knoten(0, 0); mi = m.knoten(4, 0); b = m.knoten(8, 0)
    s1 = m.stab(a, mi); m.stab(mi, b)
    m.streckenlast(s1, 1, 0, 10.0, 10.0)
    m.lager(a, (1, 1, 0)); m.lager(mi, (0, 1, 0)); m.lager(b, (0, 0, 0), kz=1.0e5, ausfall=(0, -1, 0))
    m.save("t22a_lagerfeder_abheben.d2beam" if nl else "t22c_lagerfeder_ausfall_linear.d2beam")
# t22b: Einfeldträger 8 m mit Mittenstütze als Federkennlinie elastisch-plastisch (Pfahl, c = 1e5 kN/m,
#       F_y+ = 30 kN Druck), fällt bei Abheben aus; Gleichlast 10 kN/m, K1 = 1,0 LF 1, K2 = -1,0 LF 1
m = M("t22b", nlf=1, kombis=[["K1", "1"], ["K2", "-1"]]); m.d["matprop_flag"] = "1"
m.federkennlinie("Pfahl", "V", 1.0e5, 30.0, -30.0)
a = m.knoten(0, 0); mi = m.knoten(4, 0); b = m.knoten(8, 0)
for st in (m.stab(a, mi), m.stab(mi, b)): m.streckenlast(st, 1, 0, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(mi, (0, 0, 0), kz=1.0e5, feder=(None, "Pfahl", None), ausfall=(0, -1, 0))
m.lager(b, (0, 1, 0)); m.save("t22b_lagerfeder_kennlinie.d2beam")

# T23: Laststeigerung (Stufe 4), Sollwerte aus doku/theorie/sympy/fliessgelenk.py und nachrechnung/t23_nachrechnung.py
def knl(ausgang=0, aufbringen="voll", n=1, dl=0.1, lmax=10.0, kk="", r=1, uz=0.0):
    return {"ausgangszustand": ausgang, "aufbringen": aufbringen, "n_schritte": n, "dlambda": dl, "lambda_max": lmax,
            "kontrollknoten": kk, "richtung": r, "u_ziel": uz}
# t23a: beidseitig eingespannter Träger L = 6 m, Fließgelenke M_pl = 100 kNm an A, C (bei L/3) und B,
#       LF 1 Einzellast P = M_pl / L bei L/3, gesteigert -> lambda_u = 9 (Gelenke bei 6,75 / 8,68 / 9)
m = M("t23a", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
a = m.knoten(0, 0); c = m.knoten(2, 0); b = m.knoten(6, 0)
m.stab(a, c, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Mpl", None, None, "Mpl"))
m.stab(c, b, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Mpl"))
m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1)); m.knotenlast(c, 1, 0.0, 100.0 / 6.0)
m.d["kombination_nl"] = [knl(aufbringen="steigern", dl=0.25, lmax=20.0, kk="2", r=1)]
m.save("t23a_traglast_einzellast.d2beam")
# t23b: wie t23a mit Gleichlast q = M_pl / L² -> lambda_u = 16
m = M("t23b", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
a = m.knoten(0, 0); c = m.knoten(3, 0); b = m.knoten(6, 0)
s1 = m.stab(a, c, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Mpl", None, None, "Mpl"))
s2 = m.stab(c, b, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Mpl"))
for st in (s1, s2): m.streckenlast(st, 1, 0, 100.0 / 36.0, 100.0 / 36.0)
m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1))
m.d["kombination_nl"] = [knl(aufbringen="steigern", dl=0.5, lmax=30.0, kk="2", r=1)]
m.save("t23b_traglast_gleichlast.d2beam")
# t23c/d: eingespannter Rahmen h = 4 m, L = 6 m, Fließgelenke M_pl = 100 kNm an beiden Fußpunkten, beiden Riegelenden
#       und in Riegelmitte; LF 1 P = 100 kN in Riegelmitte (fest, K1 voll), LF 2 H = 10 kN am linken Rahmeneck,
#       K2 = LF 2 mit Ausgangszustand K1 gesteigert -> kombinierter Mechanismus lambda_u = 7,5 (Th. I. O.);
#       t23d dasselbe nach Th. II. O.
for name, th2 in (("t23c_rahmen_kette", False), ("t23d_rahmen_kette_th2", True)):
    m = M(name[:4], th2=th2, nlf=2, kombis=[["K1 fest", "1", ""], ["K2 Wind", "", "1"]]); m.d["matprop_flag"] = "1"
    m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
    A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(3, -4); D = m.knoten(6, -4); E = m.knoten(6, 0)
    m.stab(A, B, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None))
    m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Mpl", None, None, "Mpl"))
    m.stab(C, D, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Mpl"))
    m.stab(E, D, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None))
    m.lager(A, (1, 1, 1)); m.lager(E, (1, 1, 1))
    m.knotenlast(C, 1, 0.0, 100.0); m.knotenlast(B, 2, 10.0, 0.0)
    m.d["kombination_nl"] = [knl(), knl(ausgang=1, aufbringen="steigern", dl=0.5, lmax=20.0, kk="2", r=0)]
    m.save(name + ".d2beam")
# t23e: Kette mit linearem Verhalten = Superposition: Rahmen ohne Gelenke, K1 = LF 1 voll, K2 = LF 2 mit
#       Ausgangszustand K1 in 4 Schritten, K3 = LF 1 + LF 2 in einem Schritt -> K2 und K3 gleich
m = M("t23e", nlf=2, kombis=[["K1", "1", ""], ["K2", "", "1"], ["K3", "1", "1"]]); m.d["matprop_flag"] = "1"
A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(3, -4); D = m.knoten(6, -4); E = m.knoten(6, 0)
m.stab(A, B); m.stab(B, C); m.stab(C, D); m.stab(E, D)
m.lager(A, (1, 1, 1)); m.lager(E, (1, 1, 0))
m.knotenlast(C, 1, 0.0, 100.0); m.knotenlast(B, 2, 10.0, 0.0)
m.d["kombination_nl"] = [knl(), knl(ausgang=1, n=4), knl()]
m.save("t23e_kette_superposition.d2beam")
# T24: Wegsteuerung (Stufe 4a), Sollwerte aus nachrechnung/t24_nachrechnung.py
# t24a: Kragarm L = 4 m, Drehfeder an der Einspannung als Polygon (2 mrad; 50) (6 mrad; 30) mit fallendem Ast,
#       LF 1 P = 1 kN an der Spitze, Wegsteuerung w Spitze bis 25 mm in 10 Schritten:
#       Höchstwert lambda = 12,5 bei w = 13,556 mm, am Ende lambda = 8,347
m = M("t24a", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
m.polygon("Abfall", "M", [(0.002, 50.0), (0.006, 30.0)])
a = m.knoten(0, 0); b = m.knoten(4, 0)
m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Abfall", None, None, None))
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1.0)
m.d["kombination_nl"] = [knl(aufbringen="weg", n=10, kk="2", r=1, uz=25.0)]
m.save("t24a_weg_fallender_ast.d2beam")
# t24b: wie t23a (Fließgelenke, lambda_u = 9), Wegsteuerung w Knoten 2 bis 20 mm in 10 Schritten: Plateau lambda = 9
m = M("t24b", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
a = m.knoten(0, 0); c = m.knoten(2, 0); b = m.knoten(6, 0)
m.stab(a, c, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Mpl", None, None, "Mpl"))
m.stab(c, b, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Mpl"))
m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1)); m.knotenlast(c, 1, 0.0, 100.0 / 6.0)
m.d["kombination_nl"] = [knl(aufbringen="weg", n=10, kk="2", r=1, uz=20.0)]
m.save("t24b_weg_plateau.d2beam")
# t24c: wie t23c (Rahmen, P fest in K1), K2 = H mit Ausgangszustand K1 und Wegsteuerung u Knoten 2 bis 40 mm:
#       Plateau lambda = 7,5 (kombinierter Mechanismus)
m = M("t24c", nlf=2, kombis=[["K1 fest", "1", ""], ["K2 Wind", "", "1"]]); m.d["matprop_flag"] = "1"
m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(3, -4); D = m.knoten(6, -4); E = m.knoten(6, 0)
m.stab(A, B, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None))
m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Mpl", None, None, "Mpl"))
m.stab(C, D, gelenk=(0, 0, 0, 0, 0, 1), feder=(None, None, None, None, None, "Mpl"))
m.stab(E, D, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None))
m.lager(A, (1, 1, 1)); m.lager(E, (1, 1, 1))
m.knotenlast(C, 1, 0.0, 100.0); m.knotenlast(B, 2, 10.0, 0.0)
m.d["kombination_nl"] = [knl(), knl(ausgang=1, aufbringen="weg", n=10, kk="2", r=0, uz=40.0)]
m.save("t24c_weg_rahmen_kette.d2beam")
# T25: Lasten auf ausgefallenen Stäben "nur Zug"/"nur Druck" (wie t11, Streckenlast 2 kN/m global z auf beiden
# Diagonalen): quer wie Einfeldträger auf beide Knoten, längs ganz an den Knoten, an dem der Stab hängt (nur Zug)
# bzw. auf dem er steht (nur Druck); a) nur Zug, Stab 5 fällt aus, b) nur Druck, Stab 4 fällt aus
for _typ, _name in ((2, "t25a_fw_last_nur_zug"), (3, "t25b_fw_last_nur_druck")):
    m = M("t25", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"; m.d["system"] = 1
    C = m.knoten(0, 0); D = m.knoten(4, 0); A = m.knoten(0, 4); B = m.knoten(4, 4)
    for (i, j, typ) in ((A, C, 1), (B, D, 1), (C, D, 1), (A, D, _typ), (C, B, _typ)):
        st = m.stab(i, j); st["stabTyp"] = typ
        if typ == _typ: m.streckenlast(st, 1, 1, 2.0, 2.0)
    m.knotenlast(C, 1, 100.0, 0.0); m.lager(A, (1, 1, 0)); m.lager(B, (1, 1, 0))
    m.save(_name + ".d2beam")
# T26: starre Lager mit Ausfall (nichtlinear intern eine sehr steife Feder mit Ausfall), Handrechnung
# Zweifeldträger 2 x 4 m wie t22a, a gelenkig, m in z gehalten, b starr in z, fällt bei w < 0 (Abheben) aus
# t26a: LF 1 Gleichlast 10 kN/m im ersten Feld; K1 = 1,0 LF 1 (b hebt ab), K2 = -1,0 LF 1 (b drückt, 1/16 q l)
# t26b: Setzung von b (LF 2: 1 mm, LF 3: 5 mm nach unten) verschiebt den Fußpunkt: K1 = -LF 1 + LF 2 (b trägt
#       weniger, Zwang 1,5 EI d / l³), K2 = -LF 1 + LF 3 (b hebt vom gesetzten Lager ab)
# t26c: Laststeigerung: K1 = LF 2 (10 kN/m im zweiten Feld) fest, K2 = LF 1 mit Ausgangszustand K1 gesteigert bis
#       lambda = 10, b hebt bei lambda = 7 ab (7/16 q l = 1/16 lambda q l)
# t26d: wie t26a linear gerechnet (Hinweis, b bleibt starr in beiden Richtungen)
def t26(name, nlf, kombis, nl=True):
    m = M("t26", nlf=nlf, kombis=kombis); m.d["matprop_flag"] = "1" if nl else "0"
    a = m.knoten(0, 0); mi = m.knoten(4, 0); b = m.knoten(8, 0)
    s1 = m.stab(a, mi); s2 = m.stab(mi, b)
    m.streckenlast(s1, 1, 0, 10.0, 10.0)
    m.lager(a, (1, 1, 0)); m.lager(mi, (0, 1, 0)); m.lager(b, (0, 1, 0), ausfall=(0, -1, 0))
    return m, b, s2
m, b, s2 = t26("t26a", 1, [["K1", "1"], ["K2", "-1"]]); m.save("t26a_starr_abheben.d2beam")
m, b, s2 = t26("t26b", 3, [["K1", "-1", "1", ""], ["K2", "-1", "", "1"]])
m.knotenverformung(b, 2, uz="1"); m.knotenverformung(b, 3, uz="5"); m.save("t26b_starr_setzung.d2beam")
m, b, s2 = t26("t26c", 2, [["K1 fest", "", "1"], ["K2", "1", ""]])
m.streckenlast(s2, 2, 0, 10.0, 10.0)
m.d["kombination_nl"] = [knl(), knl(ausgang=1, aufbringen="steigern", dl=1.0, lmax=10.0, kk="3", r=1)]
m.save("t26c_starr_laststeigerung.d2beam")
m, b, s2 = t26("t26d", 1, [["K1", "1"], ["K2", "-1"]], nl=False); m.save("t26d_starr_ausfall_linear.d2beam")
# T27: Hysterese (Stufe 5a) und zyklischer Pushover (Stufe 5b), Sollwerte aus nachrechnung/t27_nachrechnung.py
# t27a/b: Drehfeder als Lagerfeder an A (Polygon (2 mrad; 50) (12 mrad; 70), gespiegelt, konstant), freier Stab A-B,
#         Knotenmoment 1 kNm an A, zyklisch phi(A) = 6; -6; 12; 4; 14 mrad je 6 Schritte: lambda = Federmoment;
#         a) Masing, b) Takeda alpha = 0,5
for _h, _name in (("masing", "t27a_hysterese_masing"), ("takeda", "t27b_hysterese_takeda")):
    m = M("t27", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
    k = m.polygon("Hyst", "M", [(0.002, 50.0), (0.012, 70.0)]); k["hysterese"] = _h; k["takeda_alpha"] = 0.5
    a = m.knoten(0, 0); b = m.knoten(4, 0)
    m.stab(a, b)
    m.lager(a, (1, 1, 0), kphi=k["c"], feder=(None, None, "Hyst"))
    m.knotenlast(a, 1, 0.0, 0.0, 1.0)
    m.d["kombination_nl"] = [dict(knl(aufbringen="zyklisch", n=6, kk="1", r=2), zyklus="6; -6; 12; 4; 14")]
    m.save(_name + ".d2beam")
# t27c/d: Kragarm L = 4 m, Drehfeder an der Einspannung elastisch-plastisch c = 25000, M_y = 50 (c: Typ
#         elastisch-plastisch, d: Polygon mit Masing), P = 1 kN an der Spitze, zyklisch w = 20; -20; 30 mm je 8 Schritte
for _name in ("t27c_zyklisch_elastoplastisch", "t27d_zyklisch_polygon_masing"):
    m = M("t27", nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = "1"
    if _name.startswith("t27c"): m.federkennlinie("EP", "M", 25000.0, 50.0, -50.0)
    else: k = m.polygon("EP", "M", [(0.002, 50.0)]); k["hysterese"] = "masing"
    a = m.knoten(0, 0); b = m.knoten(4, 0)
    m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "EP", None, None, None))
    m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1.0)
    m.d["kombination_nl"] = [dict(knl(aufbringen="zyklisch", n=8, kk="2", r=1), zyklus="20; -20; 30")]
    m.save(_name + ".d2beam")
# T28: Zeitverlauf linear modal (Stufe 5c), Sollwerte aus nachrechnung/t28_nachrechnung.py
def knotenmasse(m, i, mass, theta):
    m.d["elements"].append({"seq": m.s(), "qname": "", "className": "TCAD_Knotenmasse", "isActive": True,
        "isSelected": False, "multiSelected": False, "elTyp": 8, "index1": i, "two_obj": None,
        "masse": {"node": i, "mass": mass, "theta": theta}})
    m.d["cadNodes"][i]["nel"] += 1
def zv(**kw):
    z = {"normierung": "masse", "aktiv": True, "dt": 0.01, "dauer": 1.0, "daempfung": "einheitlich", "xi": 5.0,
         "xi_liste": "", "rayleigh_alpha": 0.0, "rayleigh_beta": 0.0, "boden": "keine", "boden_richtung": 0,
         "boden_f": {"form": "sinus", "amplitude": 1.0, "td": 1.0, "perioden": 1, "tabelle": ""},
         "akzelerogramm": {"name": "", "t": [], "ax": [], "az": [], "ux": [], "uz": []}, "faktor": 1.0,
         "kraft_lf": 0, "kraft_f": {"form": "sprung", "amplitude": 1.0, "td": 1.0, "perioden": 1, "tabelle": ""},
         "anfang_lf": 0, "anfang_knoten": "", "anfang_richtung": 0, "anfang_wert": 0.0, "kontrollknoten": "",
         "kontroll_richtung": 0, "tabelle_k": 10, "tabellen_voll": True, "ausgang_art": "keiner", "ausgang_nr": 1}
    z.update(kw); return z
# t28a-c: Einmassenschwinger, Kragarm L = 4 m (masselos, EI = 48000) mit Kopfmasse 10 t: k = 3EI/L^3 = 2250 kN/m,
#         omega = 15 rad/s; Lf 1: P = 10 kN in z an der Spitze (u_stat = 4,444 mm)
def sdof(name, last=True):
    m = M(name, nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6)
    if last: m.knotenlast(b, 1, 0.0, 10.0)
    return m
m = sdof("t28a"); m.d["zeitverlauf"] = zv(kraft_lf=1, dt=0.01, dauer=1.0, tabelle_k=5, kontrollknoten="2", kontroll_richtung=1)
m.d["apptest"] = {"pdf": True}
m.save("t28a_zv_sprung.d2beam")
m = sdof("t28b"); m.d["zeitverlauf"] = zv(anfang_lf=1, anfang_knoten="2", anfang_richtung=1, anfang_wert=10.0, xi=2.0,
                                          dt=0.01, dauer=1.0, tabelle_k=5, kontrollknoten="2", kontroll_richtung=1)
m.save("t28b_zv_ausschwingen.d2beam")
# t28h: wie t28b, aber ohne Lastfall (Einheitskraft am Knoten, skaliert auf 10 mm); Lastfall 1 bleibt leer
m = sdof("t28h", last=False)
m.d["zeitverlauf"] = zv(anfang_lf=0, anfang_knoten="2", anfang_richtung=1, anfang_wert=10.0, xi=2.0,
                        dt=0.01, dauer=1.0, tabelle_k=5, kontrollknoten="2", kontroll_richtung=1)
m.save("t28h_zv_ausschwingen_ohne_lastfall.d2beam")
m = sdof("t28c"); m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1,
    boden_f={"form": "halbsinus", "amplitude": 2.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=1.0,
    tabelle_k=10, kontrollknoten="2", kontroll_richtung=1)
m.save("t28c_zv_halbsinus.d2beam")
# t28d/e: Stütze h = 2 x 3 m (masselos, EI = 48000), Massen 20 t bei 3 m und 10 t bei 6 m, zwei Eigenformen
import math
def stuetze(name):
    m = M(name, nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); m.stab(a, c); m.stab(c, b); m.lager(a, (1, 1, 1))
    knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6); m.knotenlast(b, 1, 5.0, 0.0)
    return m
def akz_t28d():
    t = [round(0.01 * i, 2) for i in range(201)]
    ax = [round((3.0 * math.sin(2 * math.pi * 1.3 * x) + 2.0 * math.sin(2 * math.pi * 3.1 * x + 0.5)) * math.sin(math.pi * x / 2.0), 6) for x in t]
    ux = [round(-0.01 * math.sin(math.pi * x / 2.0) ** 2, 6) for x in t]
    return {"name": "synthetisch", "t": t, "ax": ax, "az": [], "ux": ux, "uz": []}
m = stuetze("t28d"); m.d["zeitverlauf"] = zv(boden="datei", akzelerogramm=akz_t28d(), faktor=1.5, daempfung="rayleigh",
    rayleigh_alpha=0.3, rayleigh_beta=0.002, dt=0.01, dauer=4.0, tabelle_k=20, kontrollknoten="3", kontroll_richtung=0)
m.save("t28d_zv_stuetze_aufzeichnung.d2beam")
m = stuetze("t28e"); m.d["zeitverlauf"] = zv(normierung="max", kraft_lf=1, daempfung="liste", xi_liste="2; 4",
    kraft_f={"form": "sinus", "amplitude": 1.0, "td": 0.5, "perioden": 3, "tabelle": ""}, dt=0.01, dauer=3.0,
    tabelle_k=20, kontrollknoten="3", kontroll_richtung=0)
m.save("t28e_zv_stuetze_kraft_normierung_max.d2beam")
# t28f: wie t28d mit statischem Ausgangszustand Kombination 1 = 1,0 Lf 1 + 0,5 Lf 2 (Th. I. O.): Lf 1 Streckenlast
#       q = 2 kN/m in globaler x-Richtung (Art 3) auf beiden Stäben und Pz = 100 kN am Kopf, Lf 2 Px = 10 kN am Kopf
m = M("t28f", nlf=2, kombis=[["K1", "1", "0.5"]]); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); s1 = m.stab(a, c); s2 = m.stab(c, b); m.lager(a, (1, 1, 1))
knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6)
m.streckenlast(s1, 1, 3, 2.0, 2.0); m.streckenlast(s2, 1, 3, 2.0, 2.0); m.knotenlast(b, 1, 0.0, 100.0); m.knotenlast(b, 2, 10.0, 0.0)
m.d["zeitverlauf"] = zv(boden="datei", akzelerogramm=akz_t28d(), faktor=1.5, daempfung="rayleigh", rayleigh_alpha=0.3,
    rayleigh_beta=0.002, dt=0.01, dauer=4.0, tabelle_k=20, kontrollknoten="3", kontroll_richtung=0,
    ausgang_art="kombination", ausgang_nr=1)
m.d["apptest"] = {"zv_zeiten": [1.54], "pdf": True}
m.save("t28f_zv_ausgangszustand.d2beam")
# t28g: wie t28d, Bodenverschiebung endet nicht bei null (wird nach dem Ende gehalten); Zustand zu einzelnen
#       Zeitpunkten wie in der Grafik (runner.mjs: apptest.zv_zeiten)
m = stuetze("t28g"); a = akz_t28d(); a["ux"] = [round(-0.01 * math.sin(math.pi * x / 4.0) ** 2, 6) for x in a["t"]]
m.d["zeitverlauf"] = zv(boden="datei", akzelerogramm=a, faktor=1.5, daempfung="rayleigh",
    rayleigh_alpha=0.3, rayleigh_beta=0.002, dt=0.01, dauer=4.0, tabelle_k=20, kontrollknoten="3", kontroll_richtung=0)
m.d["apptest"] = {"zv_zeiten": [1.54, 3.0]}
m.save("t28g_zv_zustand_zeitpunkt.d2beam")
# t28k-o: aufgebrachte Last im eigenen Diagramm der Zeitverlaufskurve (V3.14.0). Waagerechter Stab 4 m mit Gelenk am Ende,
#       schräger Stab (3; -4), L = 5 m. Lf 1: Streckenlast 5 kN/m auf dem waagerechten Stab, 2 kN/m quer zum schrägen Stab,
#       Einzellast 4 kN, Knotenlasten (3; 10) in der Mitte und (0; 7) im Lager:
#       ΣPx = 8 + 3 = 11 kN, ΣPz = 20 + 6 + 4 + 10 + 7 = 47 kN; f(t) = Halbsinus 2,0 über 0,2 s, Größtwert bei t = 0,1 s
def kraftbild(name, last=True, **kw):
    m = M(name, nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(4, 0); c = m.knoten(7, -4)
    s1 = m.stab(a, b, gelenk=(0, 0, 0, 0, 0, 1)); s2 = m.stab(b, c); m.lager(a, (1, 1, 1)); m.lager(c, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6)
    if last:
        m.streckenlast(s1, 1, 0, 5.0, 5.0); m.einzellast(s1, 1, 1.0, 4.0); m.streckenlast(s2, 1, 0, 2.0, 2.0)
        m.knotenlast(b, 1, 3.0, 10.0); m.knotenlast(a, 1, 0.0, 7.0)
    else: m.knotenlast(b, 1, 0.0, 0.0, 6.0)
    m.d["zeitverlauf"] = zv(**{**dict(kraft_lf=1, kraft_f={"form": "halbsinus", "amplitude": 2.0, "td": 0.2, "perioden": 1, "tabelle": ""},
                                      dt=0.01, dauer=1.0, kontrollknoten="2", kontroll_richtung=1), **kw})
    m.d["apptest"] = {"zv_zeiten": [0.1], "kraft_bild": True}
    return m
m = kraftbild("t28k"); m.d["apptest"].update({"pdf": True, "kraft_dialog": True}); m.save("t28k_zv_kraft_automatisch.d2beam")
kraftbild("t28l", kraft_anzeige="summe_x").save("t28l_zv_kraft_summe_x.d2beam")
kraftbild("t28m", kraft_anzeige="knoten", kraft_knoten="2", kraft_richtung=1, boden="generator", boden_richtung=0).save("t28m_zv_kraft_knoten_und_boden.d2beam")
kraftbild("t28n", last=False).save("t28n_zv_kraft_nur_moment.d2beam")
kraftbild("t28o", kraft_anzeige="keine").save("t28o_zv_kraft_keine.d2beam")
# t28i: Aufzeichnung im acc-Format über den Dialog eingelesen (runner.mjs: apptest.acc). Kopf Δt; 3 3; Anzahl,
#       Spalten a_x a_y a_z u_x u_y u_z der Datei. Zuordnung x <- x · 2 mit Datei-x = halbe t28d-Anregung (u am Kopf
#       wie t28d), Datei-y Unsinn (darf nicht wirken), z <- -z · 0,5 (z der Datei nach oben) mit Datei-z = -2 a_z:
#       ergibt dieselbe Anregung a_z (Halbsinus 2 m/s² nach unten, 0,2 s) wie der Zwilling t28i_ref, der sie direkt
#       als Aufzeichnung hat. Vier Eigenformen, damit die Längsschwingung mitgenommen wird.
def akz_t28i():
    a = akz_t28d()
    a["az"] = [round(2.0 * math.sin(math.pi * x / 0.2), 6) if x <= 0.2 else 0.0 for x in a["t"]]
    a["uz"] = [round(0.001 * math.sin(math.pi * x / 4.0) ** 2, 6) for x in a["t"]]
    return a
def acc_text(a):
    zeilen = ["0.01", "3 3", str(len(a["t"]))]
    for i in range(len(a["t"])):
        w = (a["ax"][i] / 2.0, 9.99, -2.0 * a["az"][i], a["ux"][i] / 2.0, 0.123, -2.0 * a["uz"][i])
        zeilen.append("\t".join(f"{x:.8g}" for x in w))
    return "\n".join(zeilen) + "\n"
for _n in ("t28i", "t28i_ref"):
    m = stuetze(_n); m.d["dyn_neigv"] = 4
    leer = {"name": "", "t": [], "ax": [], "az": [], "ux": [], "uz": []}
    a = akz_t28i(); a["name"] = "t28i_ref"
    m.d["zeitverlauf"] = zv(boden="datei", akzelerogramm=leer if _n == "t28i" else a, faktor=1.5, daempfung="rayleigh",
        rayleigh_alpha=0.3, rayleigh_beta=0.002, dt=0.01, dauer=4.0, tabelle_k=20, kontrollknoten="3", kontroll_richtung=0)
    if _n == "t28i":
        m.d["apptest"] = {"acc": {"name": "t28i.acc", "inhalt": acc_text(akz_t28i()), "x": 0, "z": 2, "f": ["2", "7", "0.5"],
                                  "oben": True, "dauer": "4"}, "pdf": True}
    m.save(_n + ("_zv_acc_dialog.d2beam" if _n == "t28i" else "_zv_acc_zwilling.d2beam"))
# T29: Zeitverlauf nichtlinear FNA (Stufe 5d), Sollwerte aus nachrechnung/t29_nachrechnung.py
# Kragarm wie t28a-c mit Federgelenk am Fuß (Drehfeder c = 1e5 kNm/rad), „Materialeigenschaften nichtlinear“
def sdof_feder(name, My, last=True, knotenfeder=False, kombis=None, masing=False, P=10.0):
    m = M(name, nlf=1, kombis=kombis or []); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["matprop_flag"] = "1"
    if masing:      # bilinear mit Verfestigung (c = 1e5, M_y, danach 1000 kNm/rad), Masing = kinematisch
        k = m.polygon("Fuss", "M", [(My / 1.0e5, My), (My / 1.0e5 + 0.02, My + 20.0)], nach_plus="verlaengern", nach_minus="verlaengern")
        k["hysterese"] = "masing"
    else:
        m.federkennlinie("Fuss", "M", 1.0e5, My, -My)
    a = m.knoten(0, 0); b = m.knoten(4, 0)
    if knotenfeder:     # Drehfeder als Knotenfeder im Lager statt Federgelenk am Stab
        m.stab(a, b); m.lager(a, (1, 1, 0), kphi=1.0e5, feder=(None, None, "Fuss"))
    else:
        m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None)); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6)
    if last: m.knotenlast(b, 1, 0.0, P)
    return m
# t29a: M_y = ±40 kNm (P_y = 10 kN), Bodenbeschleunigung Halbsinus in z 3 m/s², t_d = 0,2 s
m = sdof_feder("t29a", 40.0, last=False)
m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1,
    boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=2.0,
    tabelle_k=20, kontrollknoten="2", kontroll_richtung=1)
m.d["apptest"] = {"zv_zeiten": [0.2, 1.0], "pdf": True}
m.save("t29a_fna_elastoplastisch.d2beam")
# t29b: M_y = ±1000 kNm (bleibt elastisch), Sprunglast 10 kN am Kopf: muss der linearen Lösung entsprechen
m = sdof_feder("t29b", 1000.0)
m.d["zeitverlauf"] = zv(kraft_lf=1, dt=0.01, dauer=1.0, tabelle_k=5, kontrollknoten="2", kontroll_richtung=1)
m.save("t29b_fna_elastisch.d2beam")
# t29c: wie t29a, aber die Drehfeder als Knotenfeder im Lager: dieselben Ergebnisse
m = sdof_feder("t29c", 40.0, last=False, knotenfeder=True)
m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1,
    boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=2.0,
    tabelle_k=20, kontrollknoten="2", kontroll_richtung=1)
m.save("t29c_fna_knotenfeder.d2beam")
# t29d: nichtlinearer Ausgangszustand: Kopflast 12 kN (Kombination 1) bringt die Fußfeder (bilinear mit Verfestigung,
#       Masing) ins Fließen, dann Halbsinus 3 m/s² in z; t29e: dieselbe Feder mit M_y = 1000 kNm (bleibt elastisch)
for _name, _My in (("t29d_fna_ausgangszustand_plastisch", 40.0), ("t29e_fna_ausgangszustand_elastisch", 1000.0)):
    m = sdof_feder(_name[:4], _My, kombis=[["K1", "1"]], masing=True, P=12.0)
    m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1,
        boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=2.0,
        tabelle_k=20, kontrollknoten="2", kontroll_richtung=1, ausgang_art="kombination", ausgang_nr=1)
    m.save(_name + ".d2beam")
# t29f/g: M-N-Interaktion (Rechteck, N_pl = 600 kN Zug und Druck, M_y = 40 kNm) an der Fußfeder
def sdof_mn(name, kombis=None):
    m = M(name, nlf=1, kombis=kombis or []); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["matprop_flag"] = "1"
    m.federkennlinie("Fuss", "M", 1.0e5, 40.0, -40.0, interaktion="rechteck", Npl_zug=600.0, Npl_druck=600.0)
    a = m.knoten(0, 0); b = m.knoten(4, 0)
    m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None)); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6)
    return m, b
# t29f: Druck 300 kN aus dem Ausgangszustand (Kombination 1, Kopflast in -x), konstant: M_y,N = 40 (1 - 0,25) = 30 kNm
m, b = sdof_mn("t29f", kombis=[["K1", "1"]]); m.knotenlast(b, 1, -300.0, 0.0)
m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1,
    boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=2.0,
    tabelle_k=20, kontrollknoten="2", kontroll_richtung=1, ausgang_art="kombination", ausgang_nr=1)
m.save("t29f_fna_mn_konstant.d2beam")
# t29g: N(t) aus Bodenbeschleunigung in x (Stablängsrichtung, Halbsinus 30 m/s², 0,4 s), gleichzeitig in z wie t29a;
#       zwei Eigenformen (Biegung und Längsschwingung), ohne Ausgangszustand
def akz_t29g():
    t = [round(0.005 * i, 3) for i in range(401)]
    ax = [round(30.0 * math.sin(math.pi * x / 0.4), 9) if x <= 0.4 + 1e-12 else 0.0 for x in t]
    az = [round(3.0 * math.sin(math.pi * x / 0.2), 9) if x <= 0.2 + 1e-12 else 0.0 for x in t]
    return {"name": "Halbsinus x/z", "t": t, "ax": ax, "az": az, "ux": [], "uz": []}
m, b = sdof_mn("t29g"); m.d["dyn_neigv"] = 2
m.d["zeitverlauf"] = zv(boden="datei", akzelerogramm=akz_t29g(), faktor=1.0, dt=0.005, dauer=2.0,
    tabelle_k=20, kontrollknoten="2", kontroll_richtung=1)
m.save("t29g_fna_mn_veraenderlich.d2beam")

# T30: Bauzustände (Stufe 6a), Handrechnung bzw. Masterarbeit Bauzustände / Poster Rahmig 2015
def bau(k, ein="", aus="", einbau="soll", lager_ein="", lager_aus="", gelenk_zu="", gelenk_auf=""):
    """Kombination k (dict aus knl) als Bauphase"""
    k.update({"bauphase": True, "stab_ein": ein, "stab_aus": aus, "einbau": einbau, "lager_ein": lager_ein,
              "lager_aus": lager_aus, "gelenk_zu": gelenk_zu, "gelenk_auf": gelenk_auf})
    return k
def qs(m, name, E, I_cm4, A_cm2):
    # werte[7] = 0: A und Iy direkt (1 hieße A = b·h aus 40 × 30 cm)
    m.d["qswerte"].append([name, "mat-1", E, I_cm4, A_cm2, 40, 30, 0, 0, 0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1])
    m.d["qsclassname"].append("QuerschnittRechteck"); m.d["nquerschnittsets"] = len(m.d["qswerte"])
# t30a: Stiel A(0,0)-B(0,-4) eingespannt (EI = 48000), K1: H = 100 kN am Kopf (u_B = 44,44 mm),
#       K2 (Ausgang K1): Riegel B-C(6,-4) als Kragarm eingebaut, V = 50 kN an C -> M_A = 4 H + 6 V = 700 kNm;
#       Einbau Soll / Soll ohne Versatz / Lage folgt (C folgt B in x: u_C um 44,44 mm größer als bei Soll)
for _name, _einbau, _versatz in (("t30a_bau_stiel_riegel_soll", "soll", True), ("t30a2_bau_stiel_riegel_ohne_versatz", "soll", False),
                                 ("t30a3_bau_stiel_riegel_lage", "lage", True)):
    m = M(_name[:5], nlf=2, kombis=[["Stiel", "1", ""], ["Riegel", "", "1"]])
    A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(6, -4)
    m.stab(A, B); m.stab(B, C); m.lager(A, (1, 1, 1))
    m.knotenlast(B, 1, 100.0, 0.0); m.knotenlast(C, 2, 0.0, 50.0)
    m.d["kombination_nl"] = [bau(knl(), ein="1"), bau(knl(ausgang=1), ein="2", einbau=_einbau)]
    if not _versatz: m.d["bau_versatz"] = False
    m.save(_name + ".d2beam")
# t30b: Kragarm A(0,0)-B(4,0) (EI = 48000, k1 = 3EI/L³ = 2250 kN/m), K1: P = 10 kN an B; K2 (Ausgang K1): Fachwerkstab
#       B-C(4,3) mit EA = 3000 kN (k2 = 1000 kN/m) spannungslos eingebaut, nochmals P = 10 kN an B -> Stab 2 bekommt
#       nur den Anteil der zweiten Last 10·k2/(k1+k2) = 3,077 kN (Druck), M_A = 40 + 4·6,923 = 67,69 kNm;
#       K3 Endsystem (beide Lasten auf einmal): N = -6,154 kN, M_A = 55,38 kNm
m = M("t30b", nlf=2, kombis=[["P1", "1", ""], ["P2", "", "1"], ["Endsystem", "1", "1"]])
qs(m, "fw", 30000, 1.0, 1.0)
A = m.knoten(0, 0); B = m.knoten(4, 0); C = m.knoten(4, 3)
m.stab(A, B); st = m.stab(B, C); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 0))
m.knotenlast(B, 1, 0.0, 10.0); m.knotenlast(B, 2, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl(), ein="1"), bau(knl(ausgang=1), ein="2"), knl()]
m.d["apptest"] = {"bau_grafik": [[1, False], [2, True]]}
m.save("t30b_bau_kragarm_fachwerkstab.d2beam")
# t30c: 9-geschossiger Rahmen nach Rahmig (Poster 2015, Masterarbeit Bauzustände 5.3): Geschosshöhe 3 m,
#       Kern x = 0 (b = h = 1 m), Mittelstütze x = 2, Außenstütze x = 8 (b = h = 0,2 m), Riegel b = 1 m, h = 0,2 m,
#       Füße eingespannt, C25/30 (E = 31000), je Phase ein Geschoss mit g = 10 kN/m auf beiden Riegeln;
#       Auflagerkräfte nach der Bauphasenanalyse (Th. I. O., Anbau in Systemlage) 96 / 365 / 259 kN;
#       K10 = alle Lasten am Endsystem zum Vergleich
_n = 9
m = M("t30c", nlf=_n, kombis=[[f"G{i + 1}"] + ["1" if j == i else "" for j in range(_n)] for i in range(_n)]
      + [["Gesamt"] + ["1"] * _n])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs(m, "kern", 31000, 1.0e8 / 12.0, 10000.0); qs(m, "stuetze", 31000, 0.2 ** 4 / 12.0 * 1e8, 400.0)
qs(m, "riegel", 31000, 0.2 ** 3 / 12.0 * 1e8, 2000.0)
_fuss = [m.knoten(x, 0) for x in (0, 2, 8)]
for k in _fuss: m.lager(k, (1, 1, 1))
_unten = _fuss
_knl = []
for i in range(1, _n + 1):
    _oben = [m.knoten(x, -3 * i) for x in (0, 2, 8)]
    for u_, o_, q_ in zip(_unten, _oben, ("kern", "stuetze", "stuetze")):
        m.stab(u_, o_)["name_querschnitt"] = q_
    for a_, b_ in ((_oben[0], _oben[1]), (_oben[1], _oben[2])):
        st = m.stab(a_, b_); st["name_querschnitt"] = "riegel"; m.streckenlast(st, i, 0, 10.0, 10.0)
    _knl.append(bau(knl(ausgang=i - 1), ein=f"{5 * (i - 1) + 1}-{5 * i}"))
    _unten = _oben
m.d["kombination_nl"] = _knl + [knl()]
m.save("t30c_bau_rahmig_9_geschosse.d2beam")
# t30d: Gelenk schließen: Zweifeldträger 2 × 6 m mit Gelenk über der Mittelstütze B (Anfang Stab 2), K1: q = 10 kN/m
#       auf beiden Feldern (Einfeldträger, M_B = 0, B = 60 kN); K2 (Ausgang K1): Gelenk geschlossen, nochmals q = 10 ->
#       Durchlaufträger nur für den Zuwachs: M_B = -qL²/8 = -45 kNm, B = 60 + 1,25·60 = 135 kN;
#       K3 Endsystem (biegesteif, beide Lasten): M_B = -90 kNm, B = 150 kN
# t30d2: Gelenk öffnen: K1 durchlaufend mit q = 10 (M_B = -45, B = 75 kN), K2 (Ausgang K1): Gelenk geöffnet, nochmals
#       q = 10 -> das Stützmoment wird zur Last: M_B = 0, B = 120 kN, Feldmoment Stab 1 bei 3 m = 2·45 = 90 kNm
for _name, _zu in (("t30d_bau_gelenk_schliessen", True), ("t30d2_bau_gelenk_oeffnen", False)):
    m = M(_name[:6], nlf=2, kombis=[["G1", "1", ""], ["G2", "", "1"], ["Endsystem", "1", "1"]])
    A = m.knoten(0, 0); B = m.knoten(6, 0); C = m.knoten(12, 0)
    s1 = m.stab(A, B); s2 = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 0))
    m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
    for _lf in (1, 2):
        for _st in (s1, s2): m.streckenlast(_st, _lf, 0, 10.0, 10.0)
    m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="2a" if _zu else "", gelenk_auf="" if _zu else "2a"), knl()]
    m.d["apptest"] = {"bau_grafik": [[1, False], [2, False], [2, True]]}     # Grafik je Phase, Zuwachs (Schritt 3)
    m.save(_name + ".d2beam")
# t30g: lineare Überlagerung (Stufe 6c): wie t30d (Gelenk schließen), dazu Nutzlast q = 5 kN/m (LF 3) als Kombination
#       mit Ausgangszustand „Bauablauf, Ende von B2“ in 3 Schritten -> linear, eine Laststufe:
#       M_B = -45 - 5·6²/8 = -67,5 kNm, B = 135 + 1,25·5·6 = 172,5 kN
m = M("t30g", nlf=3, kombis=[["G1", "1", "", ""], ["G2", "", "1", ""], ["Endsystem", "1", "1", ""], ["Nutzlast", "", "", "1"]])
A = m.knoten(0, 0); B = m.knoten(6, 0); C = m.knoten(12, 0)
s1 = m.stab(A, B); s2 = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 0))
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
for _lf, _q in ((1, 10.0), (2, 10.0), (3, 5.0)):
    for _st in (s1, s2): m.streckenlast(_st, _lf, 0, _q, _q)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="2a"), knl(), knl(ausgang=2, n=3)]
m.save("t30g_bau_linear_ueberlagert.d2beam")
# t30h: Faktor auf den Bauablauf (Stufe 6c): wie t30g, K2 = 1,35 × Bauablauf + 1,5 × Nutzlast (Ausgang B2):
#       M_B = 1,35·(-45) + 1,5·(-22,5) = -94,5 kNm, B = 1,35·135 + 1,5·37,5 = 238,5 kN; K3 = 1,35 × Bauablauf ohne
#       eigene Last (setzt den gesicherten Ablauf mit 1,35 fort): M_B = -60,75 kNm, B = 182,25 kN;
#       K4 = Bauablauf mit 1,0 + Nutzlast: M_B = -67,5 kNm
m = M("t30h", nlf=3, kombis=[["G1", "1", "", ""], ["G2", "", "1", ""], ["Endsystem", "1", "1", ""], ["ULS", "", "", "1.5"],
                             ["1,35 G", "", "", ""], ["SLS", "", "", "1"]])
A = m.knoten(0, 0); B = m.knoten(6, 0); C = m.knoten(12, 0)
s1 = m.stab(A, B); s2 = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 0))
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
for _lf, _q in ((1, 10.0), (2, 10.0), (3, 5.0)):
    for _st in (s1, s2): m.streckenlast(_st, _lf, 0, _q, _q)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="2a"), knl(),
                         dict(knl(ausgang=2), faktor_bau=1.35), dict(knl(ausgang=2), faktor_bau=1.35), knl(ausgang=2)]
m.save("t30h_bau_faktor.d2beam")
# t30j: Gelenk schließen nach vorgegebener Knotenverformung am Gelenkende: Stab 6 m, A eingespannt mit Momentengelenk
#       am Stabanfang, B verschieblich gelagert. K1: Verdrehung φ = 5 mrad an A (LF 1): Einfeldträger, kräftefrei;
#       K2 (Ausgang K1): Gelenk geschlossen (spannungslos), q = 10 kN/m (LF 2) -> nur der Zuwachs am eingespannten
#       Träger: M_A = -qL²/8 = -45 kNm, B = 3/8·qL = 22,5 kN. Bis V3.9.2 fehlte φ in s_ref: Zwangmoment 3EI/L·φ
m = M("t30j", nlf=2, kombis=[["B1", "1", ""], ["B2", "", "1"]])
A = m.knoten(0, 0); B = m.knoten(6, 0)
s1 = m.stab(A, B, gelenk=(0, 0, 1, 0, 0, 0))
m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0))
m.knotenverformung(A, 1, phi="5")
m.streckenlast(s1, 2, 0, 10.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="1a")]
m.save("t30j_bau_gelenk_knotenverformung.d2beam")
# t30e: Sprieße: Kragarm A(0,0)-B(4,0) (EI = 48000, k1 = 2250 kN/m) mit Fachwerkstab B-C(4,3) (EA = 3000 kN, k2 = 1000)
#       als Sprieße, K1: P = 10 kN an B -> N = -10·1000/3250 = -3,077 kN, M_A = 4·6,923 = 27,69 kNm; K2 (Ausgang K1):
#       Sprieße ausgebaut, ohne neue Last -> ihre Kraft geht auf den Kragarm: M_A = 40 kNm, w_B = 4,444 mm
m = M("t30e", nlf=2, kombis=[["P", "1", ""], ["Ausbau", "", ""]])
qs(m, "fw", 30000, 1.0, 1.0)
A = m.knoten(0, 0); B = m.knoten(4, 0); C = m.knoten(4, 3)
m.stab(A, B); st = m.stab(B, C); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 0))
m.knotenlast(B, 1, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), aus="2")]
m.d["apptest"] = {"bau_grafik": [[1, False], [2, False], [2, True]], "pdf": True}
m.save("t30e_bau_spriesse.d2beam")
# t30f: Lager setzen und entfernen: Kragarm A(0,0)-B(4,0), Lager in z an B (Knoten-ID 2) erst in K2 gesetzt;
#       K1: P = 10 kN an B -> w_B = 4,444 mm, M_A = 40 kNm, B = 0; K2 (Ausgang K1): Lager gesetzt (hält B in der
#       verschobenen Lage), nochmals P = 10 -> geht ganz ins Lager: B = 10 kN, M_A = 40, w_B = 4,444 mm;
#       K3 (Ausgang K2): Lager entfernt, ohne neue Last -> M_A = 80 kNm, w_B = 8,889 mm; K4 Endsystem (ohne das
#       entfernte Lager) mit beiden Lasten: M_A = 80 kNm
m = M("t30f", nlf=2, kombis=[["P1", "1", ""], ["P2", "", "1"], ["Ausbau", "", ""], ["Endsystem", "1", "1"]])
A = m.knoten(0, 0); B = m.knoten(4, 0)
m.stab(A, B); m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0))
m.knotenlast(B, 1, 0.0, 10.0); m.knotenlast(B, 2, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), lager_ein="2"), bau(knl(ausgang=2), lager_aus="2"), knl()]
m.d["apptest"] = {"bau_grafik": [[1, False], [2, True], [3, False]]}
m.save("t30f_bau_lager_setzen_entfernen.d2beam")
# T31: Kriechen und Schwinden nach EC 2 (Stufe 6b), Masterarbeit Bauzustände 4.5, Sollwerte aus nachrechnung/t31_nachrechnung.py
def beton(kriechen=True, schwinden=False, fck=20, RH=50, h0=0, alter=10, ts=3, vor=False, zement="N"):
    return {"kriechen": kriechen, "schwinden": schwinden, "fck": fck, "zement": zement, "RH": RH, "h0": h0,
            "alter_einbau": alter, "ts": ts, "schwinden_vor_einbau": vor}
def qs_beton(m, name, E, b_cm, h_cm, bet, schub=0):
    m.d["qswerte"].append([name, "mat-1", E, b_cm * h_cm ** 3 / 12.0, b_cm * h_cm, h_cm, b_cm, 1, 0, schub, 0.2, h_cm / 2, 1e-05,
                           0, 0, 0, 0, 0, 1, bet])
    m.d["qsclassname"].append("QuerschnittRechteck"); m.d["nquerschnittsets"] = len(m.d["qswerte"])
# t31a: Einfeldträger 2 × 4,5 m, b/h = 25/40 cm, C20/25 (E = 29962), RH 50 %, h0 = 153,8 mm, F = 30 kN in Feldmitte,
#       belastet mit 10 Tagen, 50 Jahre (18250 Tage): w = 11,4 mm elastisch, 50,7 mm mit Kriechen (konstante Spannung,
#       exakt unabhängig von der Schrittzahl); K1 mit Δφ ≤ 0,1, K2 ein einziger Zeitschritt, K3 nur elastisch;
#       t31a2: ein Stab mit Gleichlast q = 2,5 kN/m (Eigengewicht): w = 5,35 -> 23,8 mm (Verformung im Stab aus den
#       parabelförmigen Vorkrümmungen)
for _name, _ein in (("t31a_kriechen_einfeldtraeger", False), ("t31a2_kriechen_einfeldtraeger_gleichlast", True)):
    m = M(_name[:5], nlf=1, kombis=[["K1", "1"], ["K2", "1"], ["K3", "1"]])
    m.d["qswerte"] = []; m.d["qsclassname"] = []
    qs_beton(m, "c20", 29962, 25, 40, beton())
    A = m.knoten(0, 0); C = m.knoten(9, 0)
    if _ein:
        st = m.stab(A, C); st["name_querschnitt"] = "c20"; m.streckenlast(st, 1, 0, 2.5, 2.5)
    else:
        B = m.knoten(4.5, 0)
        for a_, b_ in ((A, B), (B, C)): m.stab(a_, b_)["name_querschnitt"] = "c20"
        m.knotenlast(B, 1, 0.0, 30.0)
    m.lager(A, (1, 1, 0)); m.lager(C, (0, 1, 0))
    k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1}); k2 = knl(); k2.update({"dauer": 18250, "dphi": 100})
    m.d["kombination_nl"] = [k1, k2, knl()]
    m.save(_name + ".d2beam")
# t31b: Stütze 25/25 cm, l = 3 m, C25/30 (E = 31476), N = 400 kN, Kriechen und Schwinden, t0 = 10 d, ts = 3 d,
#       t = 18260 d, Schwinden erst ab dem Einbau: Δl = 3,98 mm; rechte Stütze mit Schwinden vor dem Einbau
m = M("t31b", nlf=1, kombis=[["K1", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c25", 31476, 25, 25, beton(schwinden=True, fck=25))
qs_beton(m, "c25v", 31476, 25, 25, beton(schwinden=True, fck=25, vor=True))
A = m.knoten(0, 0); B = m.knoten(0, -3); C = m.knoten(2, 0); D = m.knoten(2, -3)
m.stab(A, B)["name_querschnitt"] = "c25"; m.stab(C, D)["name_querschnitt"] = "c25v"
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 1))
m.knotenlast(B, 1, 0.0, 400.0); m.knotenlast(D, 1, 0.0, 400.0)
k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1})
m.d["kombination_nl"] = [k1]
m.save("t31b_kriechen_schwinden_stuetze.d2beam")
# t31c: Rückkriechen: Stütze 25/25, l = 3 m, C30/37 (E = 32837), K1: P = 1000 kN mit 10 Tagen, Dauer 140 Tage;
#       K2 (Ausgang K1): entlastet, Dauer 18110 Tage -> Verkürzung 4,2916 mm (t = 150) bzw. 1,7252 mm (t = 18260)
m = M("t31c", nlf=2, kombis=[["Last", "1", ""], ["Entlastet", "", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 32837, 25, 25, beton(fck=30))
A = m.knoten(0, 0); B = m.knoten(0, -3)
m.stab(A, B)["name_querschnitt"] = "c30"; m.lager(A, (1, 1, 1))
m.knotenlast(B, 1, 0.0, 1000.0); m.knotenlast(B, 2, 0.0, -1000.0)
k1 = knl(); k1.update({"dauer": 140, "dphi": 0.1}); k2 = knl(ausgang=1); k2.update({"dauer": 18110, "dphi": 0.1})
m.d["kombination_nl"] = [k1, k2]
m.d["apptest"] = {"pdf": True}
m.save("t31c_kriechen_rueckkriechen.d2beam")
# t31c2: Relaxation: dieselbe Stütze, alter 7 Tage, K1: P = 1000 kN; K2 (Ausgang K1): Lager am Kopf gesetzt (hält die
#       Verkürzung fest) und entlastet, Dauer 22550 Tage -> N = -124,49 kN (Volterra-Gleichung, feine Schritte),
#       Lagerkraft am Kopf 875,5 kN
m = M("t31c", nlf=2, kombis=[["Last", "1", ""], ["Relaxation", "", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 32837, 25, 25, beton(fck=30, alter=7))
A = m.knoten(0, 0); B = m.knoten(0, -3)
m.stab(A, B)["name_querschnitt"] = "c30"; m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0))
m.knotenlast(B, 1, 0.0, 1000.0); m.knotenlast(B, 2, 0.0, -1000.0)
k2 = bau(knl(ausgang=1), lager_ein="2"); k2.update({"dauer": 22550, "dphi": 0.1})
m.d["kombination_nl"] = [bau(knl()), k2]
m.save("t31c2_kriechen_relaxation.d2beam")
# t31f: wie t31b, aber Fachwerkstäbe (Kopf seitlich gehalten): Δl = 3,98 / 4,20 mm
m = M("t31f", nlf=1, kombis=[["K1", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c25", 31476, 25, 25, beton(schwinden=True, fck=25))
qs_beton(m, "c25v", 31476, 25, 25, beton(schwinden=True, fck=25, vor=True))
A = m.knoten(0, 0); B = m.knoten(0, -3); C = m.knoten(2, 0); D = m.knoten(2, -3)
for a_, b_, q_ in ((A, B, "c25"), (C, D, "c25v")):
    st = m.stab(a_, b_); st["stabTyp"] = 1; st["name_querschnitt"] = q_
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 1)); m.lager(B, (1, 0, 1)); m.lager(D, (1, 0, 1))
m.knotenlast(B, 1, 0.0, 400.0); m.knotenlast(D, 1, 0.0, 400.0)
k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1})
m.d["kombination_nl"] = [k1]
m.save("t31f_kriechen_fachwerkstuetze.d2beam")
# t31f2: wie t31c2 (Relaxation), aber Fachwerkstab, Kopf über einen waagerechten Stahlstab seitlich gehalten:
#       N = -124,49 kN
m = M("t31f2", nlf=2, kombis=[["Last", "1", ""], ["Relaxation", "", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 32837, 25, 25, beton(fck=30, alter=7))
A = m.knoten(0, 0); B = m.knoten(0, -3)
qs(m, "st", 210000, 1000, 10)
E_ = m.knoten(2, -3)
st = m.stab(A, B); st["stabTyp"] = 1; st["name_querschnitt"] = "c30"
st = m.stab(B, E_); st["stabTyp"] = 1; st["name_querschnitt"] = "st"      # hält den Kopf seitlich
m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0)); m.lager(E_, (1, 1, 1))
m.knotenlast(B, 1, 0.0, 1000.0); m.knotenlast(B, 2, 0.0, -1000.0)
k2 = bau(knl(ausgang=1), lager_ein="2"); k2.update({"dauer": 22550, "dphi": 0.1})
m.d["kombination_nl"] = [bau(knl()), k2]
m.save("t31f2_kriechen_fachwerk_relaxation.d2beam")
# t31d: Zweifeldträger 4 m + 6 m aus zwei Einfeldträgern (Masterarbeit 5.1, InfoCAD-Plattenbalken): T-Querschnitt
#       230/20 + 30/40 (A = 5800 cm², I = 1169882 cm⁴, h0 = 2A/u = 200 mm), C20/25 (E = 29962), RH 80 %, Zement N;
#       K1: Eigengewicht g = 14,5 kN/m mit 10 Tagen auf die Einfeldträger, Kriechen bis 30 Tage; K2 (Ausgang K1):
#       Gelenk über der Stütze geschlossen, Ausbaulast 10 kN/m (M_B = -35,0), Kriechen bis 18260 Tage;
#       Endzustand M_B = -69,0 (SOFiSTiK) bzw. -68,5 kNm (Excel), Einguss -85,75 kNm
m = M("t31d", nlf=2, kombis=[["G", "1", ""], ["G2", "", "1"], ["Einguss", "1", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
m.d["qswerte"].append(["T", "mat-1", 29962, 1169882, 5800, 60, 230, 0, 0, 0, 0.2, 16.2, 1e-05, 0, 0, 0, 0, 0, 1,
                       beton(fck=20, RH=80, h0=200)])
m.d["qsclassname"].append("QuerschnittRechteck"); m.d["nquerschnittsets"] = 1
A = m.knoten(0, 0); B = m.knoten(4, 0); C = m.knoten(10, 0)
s1 = m.stab(A, B, nTeil=4); s2 = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 0), nTeil=6)
for st in (s1, s2):
    st["name_querschnitt"] = "T"; m.streckenlast(st, 1, 0, 14.5, 14.5); m.streckenlast(st, 2, 0, 10.0, 10.0)
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
k1 = bau(knl()); k1.update({"dauer": 20, "dphi": 0.1})
k2 = bau(knl(ausgang=1), gelenk_zu="2a"); k2.update({"dauer": 18230, "dphi": 0.1})
m.d["kombination_nl"] = [k1, k2, knl()]
m.save("t31d_kriechen_zweifeldtraeger_systemwechsel.d2beam")
# t31d2/t31d3: wie t31d, h0 = 0: d2beam bestimmt 2A/u aus TQ (Art 4) bzw. Polygon (Art 5), u = 2 · 230 + 2 · 60 = 580 cm, h0 = 200 mm
for _n, _art, _teile, _zeilen in (
        ("t31d2_kriechen_h0_tq", 4, [230, 20, 30, 30, 40], None),
        ("t31d3_kriechen_h0_polygon", 5, [0, 0, 0, 0, 0], [{"b": 230, "z": 0}, {"b": 230, "z": 20}, {"b": 30, "z": 20}, {"b": 30, "z": 60}])):
    d = json.load(open("t31d_kriechen_zweifeldtraeger_systemwechsel.d2beam"))
    q = d["qswerte"][0]; q[6] = 0; q[7] = _art; q[13:18] = _teile; q[19] = beton(fck=20, RH=80, h0=0)
    if _zeilen: q.append(_zeilen)
    json.dump(d, open(_n + ".d2beam", "w"), indent=1)
# t31i: Stütze mit Trapezquerschnitt b = 40/20, h = 60 cm, Kriechen und Schwinden: links h0 = 2A/u von Hand, rechts h0 = 0;
#       (N = 100 MN, damit die Ausgabe mit 0,01 mm auch 1 % Fehler in h0 zeigt); a) TQ mit schrägem Steg (Flansch 40/10, Steg 40 -> 20, h = 50), b) Polygon 40 -> 20; t31i2: Querschnittswerte ohne Breite: Meldung
for _n, _hf, _hw, _art in (("t31i_kriechen_h0_tq_schraeg", 10, 50, 4), ("t31i1_kriechen_h0_polygon_schraeg", 0, 60, 5)):
    _A = 40 * _hf + 30 * _hw; _u = 40 + 20 + 2 * _hf + 2 * math.hypot(_hw, 10)
    m = M(_n.split("_")[0], nlf=1, kombis=[["K1", "1"]]); m.d["qswerte"] = []; m.d["qsclassname"] = []
    for _name, _h0 in (("hand", 2 * _A / _u * 10), ("auto", 0)):
        q = [_name, "mat-1", 31476, 500000, _A, 60, 0, _art, 0, 0, 0.2, 27, 1e-05, 0, 0, 0, 0, 0, 1, beton(schwinden=True, fck=25, h0=_h0)]
        if _art == 4: q[13:18] = [40, _hf, 40, 20, _hw]
        else: q.append([{"b": 40, "z": 0}, {"b": 20, "z": 60}])
        m.d["qswerte"].append(q); m.d["qsclassname"].append("QuerschnittRechteck")
    m.d["nquerschnittsets"] = 2
    A = m.knoten(0, 0); B = m.knoten(0, -3); C = m.knoten(2, 0); D = m.knoten(2, -3)
    m.stab(A, B)["name_querschnitt"] = "hand"; m.stab(C, D)["name_querschnitt"] = "auto"
    m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 1)); m.knotenlast(B, 1, 0.0, 100000.0); m.knotenlast(D, 1, 0.0, 100000.0)
    k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1}); m.d["kombination_nl"] = [k1]
    m.save(_n + ".d2beam")
    if _art == 4:
        for q in m.d["qswerte"]: q[7] = 2; q[13:18] = [0, 0, 0, 0, 0]
        m.save("t31i2_kriechen_h0_meldung.d2beam")
# t31e: Zweifeld-Rahmen (Masterarbeit 5.2): 3 Geschosse à 4,5 m, Felder 2 × 7 m, Riegel Plattenbalken 1220/220 + 220/380
#       (A = 3520 cm², I = 782550 cm⁴, h0 = 193 mm), Innenstütze C25/30 28/28, Außenstützen HEB 200 (A = 78,1 cm²,
#       I = 5696 cm⁴, E = 210000), Stützen gelenkig angeschlossen, Riegel durchlaufend, seitlich gehalten; C25/30
#       (E = 31476), RH 60 %, Zement N, Belastung immer mit 7 Tagen; je Geschoss eine Bauphase mit Eigengewicht +
#       Δg1 = 27,5 kN/m (Riegel 8,8 kN/m), dann g2 = 12,44 und kriechwirksam 0,3 q = 9,33 kN/m, 70 Jahre Kriechen und
#       Schwinden, dann 0,3 q weg und q = 31,1 kN/m; alles mit 1,35 bzw. 1,5 (Bemessungswerte, linear):
#       Normalkraft am Fuß außen 951,9 / innen 2938 kN (SOFiSTiK), 949 / 2932 kN (Excel)
def t31e(name, et):
    m = M(name[:4], nlf=6, kombis=[["BA1", "1.35", "", "", "", "", ""], ["BA2", "", "1.35", "", "", "", ""],
                                   ["BA3", "", "", "1.35", "", "", ""], ["G2", "", "", "", "1.35", "", "1.35"],
                                   ["Q", "", "", "", "", "1.5", "-1.35"]])
    m.d["qswerte"] = []; m.d["qsclassname"] = []
    b = beton(fck=25, RH=60, alter=7, schwinden=True, h0=193); b["e_t"] = et
    m.d["qswerte"].append(["riegel", "mat-1", 31476, 782550, 3520, 60, 122, 0, 0, 0, 0.2, 18.1, 1e-05, 0, 0, 0, 0, 0, 1, b])
    b2 = dict(b); b2["h0"] = 0
    m.d["qswerte"].append(["c28", "mat-1", 31476, 28 ** 4 / 12, 28 * 28, 28, 28, 1, 0, 0, 0.2, 14, 1e-05, 0, 0, 0, 0, 0, 1, b2])
    m.d["qswerte"].append(["heb200", "mat-1", 210000, 5696, 78.1, 20, 20, 0, 0, 0, 0.3, 10, 1.2e-05, 0, 0, 0, 0, 0, 1, None])
    m.d["qsclassname"] = ["QuerschnittRechteck"] * 3; m.d["nquerschnittsets"] = 3
    xs = (0, 7, 14)
    unten = [m.knoten(x, 0) for x in xs]
    for k in unten: m.lager(k, (1, 1, 0))
    knl_ = []
    nst = 0
    for g in range(1, 4):
        oben = [m.knoten(x, -4.5 * g) for x in xs]
        for i, (u_, o_) in enumerate(zip(unten, oben)):
            st = m.stab(u_, o_, gelenk=(0, 0, 0 if g == 1 else 1, 0, 0, 1))
            st["name_querschnitt"] = "c28" if i == 1 else "heb200"
            m.streckenlast(st, g, 1, 0.28 * 0.28 * 25 if i == 1 else 0.613, 0.28 * 0.28 * 25 if i == 1 else 0.613)
        for a_, b_ in ((oben[0], oben[1]), (oben[1], oben[2])):
            st = m.stab(a_, b_, nTeil=4); st["name_querschnitt"] = "riegel"
            m.streckenlast(st, g, 0, 8.8 + 27.5, 8.8 + 27.5)
            m.streckenlast(st, 4, 0, 12.44, 12.44); m.streckenlast(st, 5, 0, 31.1, 31.1); m.streckenlast(st, 6, 0, 9.33, 9.33)
        m.lager(oben[2], (1, 0, 0))
        knl_.append(bau(knl(ausgang=g - 1), ein=f"{nst + 1}-{nst + 5}", einbau="soll"))
        nst += 5
        unten = oben
    k4 = knl(ausgang=3); k4.update({"dauer": 25550, "dphi": 0.1})
    m.d["kombination_nl"] = knl_ + [k4, knl(ausgang=4)]
    m.save(name + ".d2beam")
t31e("t31e_kriechen_zweifeldrahmen", False)
t31e("t31e2_kriechen_zweifeldrahmen_e_t", True)
# t31a3: wie t31a mit E(t) (EC 2, 3.1.2): E(10 d) = 0,9508 E -> w = 11,405·(1/0,9508 + φ/1,05) = 51,25 mm; K2 ohne Kriechen: 11,995 mm
m = M("t31a3", nlf=1, kombis=[["K1", "1"], ["K2", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
_b = beton(); _b["e_t"] = True
qs_beton(m, "c20", 29962, 25, 40, _b)
A = m.knoten(0, 0); C = m.knoten(9, 0); B = m.knoten(4.5, 0)
for a_, b_ in ((A, B), (B, C)): m.stab(a_, b_)["name_querschnitt"] = "c20"
m.knotenlast(B, 1, 0.0, 30.0); m.lager(A, (1, 1, 0)); m.lager(C, (0, 1, 0))
k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1}); k2 = knl()
m.d["kombination_nl"] = [k1, k2]
m.save("t31a3_kriechen_e_t.d2beam")
# t31g (Stufe 6c): Kriechen und Schwinden bis t = ∞ (EC 2: β_c = β_ds = 1): Träger wie t31a, K1 mit Δφ ≤ 0,1, K2 grob
#       (Δφ ≤ 100): w = 11,405·(1 + 3,6427/1,05) = 50,972 mm; Stützen wie t31b: Δl = 4,0005 / 4,2178 mm
m = M("t31g", nlf=1, kombis=[["K1", "1"], ["K2", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c20", 29962, 25, 40, beton())
qs_beton(m, "c25", 31476, 25, 25, beton(schwinden=True, fck=25))
qs_beton(m, "c25v", 31476, 25, 25, beton(schwinden=True, fck=25, vor=True))
A = m.knoten(0, 0); B = m.knoten(4.5, 0); C = m.knoten(9, 0)
for a_, b_ in ((A, B), (B, C)): m.stab(a_, b_)["name_querschnitt"] = "c20"
m.knotenlast(B, 1, 0.0, 30.0); m.lager(A, (1, 1, 0)); m.lager(C, (0, 1, 0))
D = m.knoten(20, 0); E_ = m.knoten(20, -3); F_ = m.knoten(22, 0); G = m.knoten(22, -3)
m.stab(D, E_)["name_querschnitt"] = "c25"; m.stab(F_, G)["name_querschnitt"] = "c25v"
m.lager(D, (1, 1, 1)); m.lager(F_, (1, 1, 1))
m.knotenlast(E_, 1, 0.0, 400.0); m.knotenlast(G, 1, 0.0, 400.0)
k1 = knl(); k1.update({"bis_unendlich": True, "dphi": 0.1}); k2 = knl(); k2.update({"bis_unendlich": True, "dphi": 100})
m.d["kombination_nl"] = [k1, k2]
m.save("t31g_kriechen_bis_unendlich.d2beam")
# t31g2: Bauablauf und t = ∞: Stütze wie t31c, B1: P = 1000 kN mit 10 Tagen, Dauer 140 Tage; K1 (Ausgang B1): entlastet
#       bis ∞ -> Rückkriechen 1000/(EA)·[φ(∞,10) - φ(∞,150)]/1,05·3000 = 1,7371 mm; K2 (Ausgang B1) ohne eigene Last
#       bis ∞ -> 1000/(EA)·(1 + φ(∞,10)/1,05)·3000 = 5,7680 mm
m = M("t31g2", nlf=2, kombis=[["B1", "1", ""], ["Entlastet", "", "1"], ["Dauerlast", "", ""]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 32837, 25, 25, beton(fck=30))
A = m.knoten(0, 0); B = m.knoten(0, -3)
m.stab(A, B)["name_querschnitt"] = "c30"; m.lager(A, (1, 1, 1))
m.knotenlast(B, 1, 0.0, 1000.0); m.knotenlast(B, 2, 0.0, -1000.0)
b1 = bau(knl()); b1.update({"dauer": 140, "dphi": 0.1})
k1 = knl(ausgang=1); k1.update({"bis_unendlich": True, "dphi": 0.1}); k2 = knl(ausgang=1); k2.update({"bis_unendlich": True, "dphi": 0.1})
m.d["kombination_nl"] = [b1, k1, k2]
m.d["apptest"] = {"pdf": True}
m.save("t31g2_kriechen_bauablauf_bis_unendlich.d2beam")
# T32: Zeitverlauf aus dem Ende einer Kette mit Bauphasen bzw. Kriechen (Stufe 6b): die Dynamik rechnet mit dem
#      System am Ende der Kette; Sprung-Kraftanregung ohne Dämpfung: max = statisch + 2 · F/k bei t = π/ω
def zv_bau(name, nlf, kombis):
    m = M(name, nlf=nlf, kombis=kombis); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    return m
# t32a: Kragarm A(0,0)-B(4,0) (EI = 48000, k = 2250 kN/m) mit Kopfmasse 10 t und Sprieße B-C (k2 = 1000) wie t30e;
#       K2 (Ausgang K1): Sprieße ausgebaut -> w_B = 4,444 mm; Zeitverlauf aus K2 mit P = 10 kN (Lf 2) als Sprung:
#       ω = 15 (ohne Sprieße, mit wären es 18,03), max w_B = 4,444 + 8,889 = 13,333 mm bei t = π/15 = 0,209 s
m = zv_bau("t32a", 2, [["P", "1", ""], ["Ausbau", "", ""]])
qs(m, "fw", 30000, 1.0, 1.0)
A = m.knoten(0, 0); B = m.knoten(4, 0); C = m.knoten(4, 3)
m.stab(A, B); st = m.stab(B, C); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"
m.lager(A, (1, 1, 1)); m.lager(C, (1, 1, 0)); knotenmasse(m, B, 10.0, 1.0e-6)
m.knotenlast(B, 1, 0.0, 10.0); m.knotenlast(B, 2, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), aus="2")]
m.d["zeitverlauf"] = zv(kraft_lf=2, xi=0.0, dt=0.001, dauer=0.5, tabelle_k=50, kontrollknoten="2", kontroll_richtung=1,
                        ausgang_art="kombination", ausgang_nr=2)
m.d["apptest"] = {"pdf": True}
m.save("t32a_zv_bau_spriesse.d2beam")
# t32b: Kragarm A(0,0)-M(2,0)-B(4,0) mit Masse 10 t in M, Lager in z an B (Knoten-ID 3); K1: P = 10 kN an B (geht
#       ins Lager), K2 (Ausgang K1): Lager entfernt -> w_M = 1,3889 mm; Zeitverlauf aus K2 mit P = 10 kN in M (Lf 2):
#       Kragarm k_M = 3EI/8 = 18000, ω = 42,43 (mit Lager 90,71), max w_M = 1,3889 + 1,1111 = 2,5 mm bei t = 0,0740 s
m = zv_bau("t32b", 2, [["P", "1", ""], ["Lager weg", "", ""]])
A = m.knoten(0, 0); Mi = m.knoten(2, 0); B = m.knoten(4, 0)
m.stab(A, Mi); m.stab(Mi, B); m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0)); knotenmasse(m, Mi, 10.0, 1.0e-6)
m.d["minMass"] = "1.0"           # 1 kg an den masselosen Freiheitsgraden von B (nach dem Entfernen des Lagers)
m.knotenlast(B, 1, 0.0, 10.0); m.knotenlast(Mi, 2, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), lager_aus="3")]
m.d["zeitverlauf"] = zv(kraft_lf=2, xi=0.0, dt=0.0005, dauer=0.2, tabelle_k=20, kontrollknoten="2", kontroll_richtung=1,
                        ausgang_art="kombination", ausgang_nr=2)
m.save("t32b_zv_bau_lager_entfernt.d2beam")
# t32c: Kriechen: Stütze wie t31c (25/25, l = 3 m, C30/37, E = 32837), Kopfmasse 10 t; K1: P = 1000 kN mit 10 Tagen,
#       Dauer 140 Tage -> w = 4,2916 mm; Zeitverlauf aus K1 mit H = 10 kN (Lf 2) als Sprung, Steifigkeit mit E (nicht
#       E/(1+φ)): k = 3EI/l³ = 1187,7 kN/m, ω = 10,898, max u = 16,840 mm bei t = 0,288 s
m = zv_bau("t32c", 2, [["Last", "1", ""]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 32837, 25, 25, beton(fck=30))
A = m.knoten(0, 0); B = m.knoten(0, -3)
m.stab(A, B)["name_querschnitt"] = "c30"; m.lager(A, (1, 1, 1)); knotenmasse(m, B, 10.0, 1.0e-6)
m.knotenlast(B, 1, 0.0, 1000.0); m.knotenlast(B, 2, 10.0, 0.0)
k1 = knl(); k1.update({"dauer": 140, "dphi": 0.1})
m.d["kombination_nl"] = [k1]
m.d["zeitverlauf"] = zv(kraft_lf=2, xi=0.0, dt=0.001, dauer=0.5, tabelle_k=50, kontrollknoten="2", kontroll_richtung=0,
                        ausgang_art="kombination", ausgang_nr=1)
m.save("t32c_zv_kriechen.d2beam")
# t32d: Kragarm A(0,0)-B(4,0) mit Kopfmasse 10 t; K1: P = 10 kN an B; K2 (Ausgang K1): Verlängerung B-D(6,0) eingebaut;
#       Zeitverlauf aus K1 (D hängt noch an keinem Stab): ω = 15, max w_B = 4,444 + 8,889 = 13,333 mm bei t = 0,209 s
m = zv_bau("t32d", 2, [["P", "1", ""], ["Einbau", "", ""]])
A = m.knoten(0, 0); B = m.knoten(4, 0); D = m.knoten(6, 0)
m.stab(A, B); m.stab(B, D); m.lager(A, (1, 1, 1)); knotenmasse(m, B, 10.0, 1.0e-6)
m.knotenlast(B, 1, 0.0, 10.0); m.knotenlast(B, 2, 0.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), ein="2")]
m.d["zeitverlauf"] = zv(kraft_lf=2, xi=0.0, dt=0.001, dauer=0.5, tabelle_k=50, kontrollknoten="2", kontroll_richtung=1,
                        ausgang_art="kombination", ausgang_nr=1)
m.save("t32d_zv_bau_noch_nicht_eingebaut.d2beam")
# T33: Knoten, an denen nur Fachwerkstäbe hängen (Stabwerk): Verdrehung festgehalten, auch bei drehbarem Lager
#      (vorher singulär). Kragarm A(0,0)-B(4,0) (Biegestab), Fachwerkstäbe B-D(2,2), D-A, B-E(6,2), EA = 30000 kN;
#      Lager A eingespannt, E gelenkig (drehbar); Last (10, 10) kN an D in Richtung D-A -> N_DA = 14,142 kN,
#      N_BD = 0, u_D = w_D = N L/EA/√2 = 0,9428 mm; a) linear, b) „Materialeigenschaften nichtlinear“
for _name, _mat in (("t33a_fw_knoten_drehung", "0"), ("t33b_fw_knoten_drehung_nl", "1")):
    m = M(_name[:4], nlf=1, kombis=[["K1", "1"]]); m.d["matprop_flag"] = _mat
    qs(m, "fw", 30000, 1.0, 10.0)
    A = m.knoten(0, 0); B = m.knoten(4, 0); D = m.knoten(2, 2); E = m.knoten(6, 2)
    m.stab(A, B)
    for a_, b_ in ((B, D), (D, A), (B, E)):
        st = m.stab(a_, b_); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"
    m.lager(A, (1, 1, 1)); m.lager(E, (1, 1, 0))
    m.knotenlast(D, 1, 10.0, 10.0)
    m.save(_name + ".d2beam")
# t30i: zweistöckiger Rahmen aus dem Tutorial Bauzustände (Beispiel 3, Schalung als Lasten, 6 Bauphasen, Stäbe mit
#       „folgt“ und „Lage folgt“ eingebaut). Regression für das Laden des gesicherten Zustands (x_ und Elementlasten
#       an die Lage des Stabes anpassen, sonst unsymmetrisch): B3 nach der Rahmenformel (k = 4,67) Ecke -q L²/(6(k+2))
#       = -27,0, Fuß q L²/(12(k+2)) = 13,5 kNm; danach Symmetrie und Werte der App (Tutorial). t30i2: drei Stützen.
#       t31h: drei Stützen mit Kriechen (C30/37, RH 50 %) und K „t = ∞“ ab Ende von B6
import importlib.util as _ilu
_sp = _ilu.spec_from_file_location("gen_rahmen_varianten", os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                   "../../doku/tutorial_bauzustaende/beispiele/gen_rahmen_varianten.py"))
_gr = _ilu.module_from_spec(_sp); _sp.loader.exec_module(_gr)
for _name, _n, _kr in (("t30i_bau_rahmen_zweistoeckig", 1, False), ("t30i2_bau_rahmen_drei_stuetzen", 3, False),
                       ("t31h_kriechen_rahmen_drei_stuetzen", 3, True)):
    _gr.rahmen(_name, _n, _kr, os.getcwd())
# T34: Umhüllende (Stufe 6d), Einfeldträger L = 10 m, LF 1 g = 10 kN/m, LF 2 q = 5 kN/m;
# K1 = 1,35 g + 1,5 q, K2 = 1,0 g, K3 = 1,35 g; benannte Umhüllende „GZT“ = K1 und K3
m = M("t34a", nlf=2, kombis=[["K1", "1.35", "1.5"], ["K2", "1.0", ""], ["K3", "1.35", ""]])
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.streckenlast(st, 2, 1, 5.0, 5.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.d["umhuellende"] = [["GZT", "1; 3"], ["falsch", "4"]]
m.d["apptest"] = {"pdf": True}
m.save("t34a_umhuellende_einfeldtraeger.d2beam")

# T35: Schichtenstab Stufe 1 (linear, Th. I. O.), Rechteck 30/60, C30/37 Ecm = 33000 MN/m², L = 6 m
#   a–d mit Eigengewicht 25 kN/m³ (immer in Lastfall 1, 4,5 kN/m), e–g ohne
#   a) Schichtenstab 3, q = 10 kN/m, Bezugsachse = Schwerachse: w = 5 q L⁴ / (384 EI), M = q L²/8
#   b) wie a, Bezugsachse an der Oberkante (Kopplung ES)
#   c) wie a, Bewehrung unten 10 cm² (ideelle Werte)
#   d) wie c, Zulage 5 cm² von 2 bis 4 m (Elementteilung, Bezugsachse aus der durchgehenden Bewehrung)
#   e) Kragarm L = 3 m, Schichtenstab 1, P = 50 kN am Ende: w = P L³ / (3 EI)
#   f) Einfeldträger, Schichtenstab 1, Temperatur oben 0, unten 20 K: w = α ΔT L² / (8 h), u = α T_m L
#   g) beidseitig eingespannt, Schichtenstab 1, q = 10 kN/m: M_Einspannung = -q L²/12
def schicht_modell(name, typ=6, offset=None, bew=(), wichte=25, kombis=None, nlf=1):
    m = M(name, kombis=kombis, nlf=nlf)
    m.d["version"] = 9
    m.d["schichtquerschnitte"] = [{"name": "R30/60", "zeilen": [{"b": 30, "z": 0}, {"b": 30, "z": 60}], "Ecm": 33000,
                                   "wichte": wichte, "klasse": "", "offset": offset, "dz_max": 5}]
    m.d["bewehrungssaetze"] = [{"name": "unten", "sorte": "", "Es": 200000, "lagen": [{"n": None, "d": None, "As": 10, "z": 5, "bezug": "u"}]},
                               {"name": "zulage", "sorte": "", "Es": 200000, "lagen": [{"n": None, "d": None, "As": 5, "z": 5, "bezug": "u"}]}]
    m.schicht = lambda st: st.update({"stabTyp": typ, "name_querschnitt": "R30/60", "int_art": 1,
                                      "n_int": (typ - 3) + 2,   # Lobatto, Mindestzahl p + 2 "qs_umgekehrt": False,
                                      "bewehrung": [{"satz": b, "xa": xa, "xe": xe, "vom_ende": False, "verankert_a": False,
                                                     "verankert_e": False} for b, xa, xe in bew]})
    return m

for _n, _off, _bew in (("t35a_schicht_einfeldtraeger", None, ()), ("t35b_schicht_bezug_oben", 0, ()),
                       ("t35c_schicht_bewehrung", None, (("unten", 0, -1),)),
                       ("t35d_schicht_zulage", None, (("unten", 0, -1), ("zulage", 2, 4)))):
    m = schicht_modell(_n, 6, _off, _bew)
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
    m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save(_n + ".d2beam")

m = schicht_modell("t35e", 4, wichte=0)
a = m.knoten(0, 0); b = m.knoten(3, 0); st = m.stab(a, b); m.schicht(st)
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 50.0); m.save("t35e_schicht_kragarm.d2beam")

m = schicht_modell("t35f", 4, wichte=0)
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
st["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": 1, "isActive": True, "isSelected": False,
                    "multiSelected": False, "typ": 2, "To": 0.0, "Tu": 20.0})
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t35f_schicht_temperatur.d2beam")

m = schicht_modell("t35g", 4, wichte=0)
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1)); m.save("t35g_schicht_eingespannt.d2beam")

# t35i–l: Voute (Kragarm L = 3 m, eingespannt bei x = 0, P = 50 kN am freien Ende, ohne Eigengewicht, Schichtenstab 4)
#   i) Rechteck b = 30, h = 60 → 30 cm; j) derselbe Stab vom freien Ende aus eingegeben, „Querschnitt umgekehrt“
#   k) Plattenbalken 150/20, Steg 30, h = 100 → 60 cm (Schwerachse nicht gerade, Kopplung ES); l) k umgekehrt
#   Sollwert w = ∫ P (L − x)² / EI_s(x) dx (EI um den eigenen Schwerpunkt, da N = 0), siehe pruefen.py
VOUTE_R = ([{"b": 30, "z": 0}, {"b": 30, "z": 60}], [{"b": 30, "z": 0}, {"b": 30, "z": 30}])
VOUTE_T = ([{"b": 150, "z": 0}, {"b": 150, "z": 20}, {"b": 30, "z": 20}, {"b": 30, "z": 100}],
           [{"b": 150, "z": 0}, {"b": 150, "z": 20}, {"b": 30, "z": 20}, {"b": 30, "z": 60}])
for _n, _v, _umg in (("t35i_schicht_voute", VOUTE_R, False), ("t35j_schicht_voute_umgekehrt", VOUTE_R, True),
                     ("t35k_schicht_voute_t", VOUTE_T, False), ("t35l_schicht_voute_t_umgekehrt", VOUTE_T, True)):
    m = schicht_modell(_n, 7, wichte=0)
    q = m.d["schichtquerschnitte"][0]
    q.update({"zeilen": _v[0], "veraenderlich": True, "zeilen_e": _v[1]})
    a = m.knoten(0, 0); b = m.knoten(3, 0)
    st = m.stab(b, a) if _umg else m.stab(a, b)
    m.schicht(st); st["n_int"] = 8; st["qs_umgekehrt"] = _umg     # Lobatto, Voute: p + 4
    m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 50.0); m.save(_n + ".d2beam")

# t35m: wie c mit Kombinationen K1 = 1,0 · LF 1, K2 = 0,5 · LF 1: Spannungen in der Umhüllenden aus dem Schichtenquerschnitt
m = schicht_modell("t35m", 6, None, (("unten", 0, -1),), kombis=[["K1", "1.0"], ["K2", "0.5"]])
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t35m_schicht_spannungen.d2beam")

# t35n: nur Schichtenstäbe, keine normalen Querschnitte (Rechnung muss ohne Querschnittsliste laufen); Kragarm L = 7 m,
#   Schichtenstab 2, q = 5 kN/m + Eigengewicht 4,5 kN/m: M = −9,5 · 49/2 = −232,75 kNm, w = q L⁴/(8 EI) = 16,00 mm
m = schicht_modell("t35n", 5)
m.d.update({"qsclassname": [], "qswerte": [], "nquerschnittsets": 0})
a = m.knoten(0, 0); b = m.knoten(7, 0); st = m.stab(a, b); m.schicht(st)
m.streckenlast(st, 1, 1, 5.0, 5.0); m.lager(a, (1, 1, 1)); m.save("t35n_schicht_ohne_querschnitt.d2beam")

# t35o: Temperatur 100 K gleichmäßig, Rechteck 30/60 mit 10 cm² unten, α_T Beton 1,0e-5, Stahl 1,2e-5 (Voreinstellung);
#   statisch bestimmt, N = M = 0, aber Eigenspannungen zwischen Beton und Stahl; Kombinationen K1 = 1,0, K2 = 0,5
m = schicht_modell("t35o", 4, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1.0"], ["K2", "0.5"]])
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
st["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": 1, "isActive": True, "isSelected": False,
                    "multiSelected": False, "typ": 2, "To": 100.0, "Tu": 100.0})
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t35o_schicht_temperatur_stahl.d2beam")

# t35p: wie g mit Momentengelenk am Stabende (Gelenkfreiheitsgrad vor den inneren Freiheitsgraden), Schichtenstab 3,
#   beidseitig eingespannt, q = 10 kN/m: Einspannmoment links −q L²/8 = −45 kNm, w(x) wie Kragträger mit Stütze
m = schicht_modell("t35p", 6, wichte=0)
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, gelenk=(0, 0, 0, 0, 0, 1)); m.schicht(st)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1)); m.save("t35p_schicht_gelenk.d2beam")

# t35h: früher abgewiesen (Bettung, Th. II. O.); Th. II. O. seit Stufe 3a, Bettung seit t48 erlaubt: keine Meldung mehr
m = schicht_modell("t35h", 4, wichte=0); m.d["THIIO_flag"] = "1"
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, k0=1000); m.schicht(st)
m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t35h_schicht_abgewiesen.d2beam")

# t36: Hauptspannungen im Schichtenstab (Nachlauf, τ b = −dF/dx), Lastfall 1, runner.mjs: apptest.hs
#   a) t35a mit C30/37: x = 0 Schwerachse τ = 1,5 V/A = 0,3625, σ1 = τ, θ1 = 45°; x = 1,2 m vier Höhen
#      σ = M z/I, τ = 1,5 V/A (1 − 4 z²/h²); x = 6 m τ = −0,3625, θ1 = −45°
#   b) t35c (10 cm² unten): x = 0 auf halber Höhe τ = V S_i/(I_i b), S_i = 30·30·15,684 cm³, I_i = 570764 cm⁴
#   c) Voute t35i (Rechteck h 60 → 30 cm, Kragarm P = 50 kN): x = 1,5 m Mitte τ = 1,5 (V − M h'/h)/(b h) = 0,37037
C3037 = {"name": "C30/37", "fck": 30, "fcm": 38, "fctm": 2.9, "Ecm": 33000, "eps_c1": 2.2, "eps_cu1": 3.5}
for _n, _bew, _hs in (("t36a_schicht_hauptspannungen", (), [[1, 0.0, 1], [1, 1.2, 4], [1, 6.0, 1]]),
                      ("t36b_schicht_hauptspannungen_bew", (("unten", 0, -1),), [[1, 0.0, 1]])):
    m = schicht_modell(_n, 6, None, _bew)
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
    m.streckenlast(st, 1, 1, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    m.d["apptest"] = {"hs": _hs, "pdf": _n.endswith("hauptspannungen")}; m.save(_n + ".d2beam")
m = schicht_modell("t36c_schicht_hauptspannungen_voute", 7, wichte=0)
m.d["schichtquerschnitte"][0].update({"zeilen": VOUTE_R[0], "veraenderlich": True, "zeilen_e": VOUTE_R[1]})
a = m.knoten(0, 0); b = m.knoten(3, 0); st = m.stab(a, b); m.schicht(st); st["n_int"] = 8
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 50.0); m.d["apptest"] = {"hs": [[1, 1.5, 1]]}
m.save("t36c_schicht_hauptspannungen_voute.d2beam")

# t37: Zustand II als Nachlauf (Stufe 4, Bedienfeld „Zustand II (gerissen)“, runner.mjs: apptest.zustand2, sp, hs)
#   Einfeldträger 6 m, Rechteck 30/60, C30/37, 10 cm² B500B unten, q = 30 kN/m + Eigengewicht 4,5 kN/m (Schnittgrößen
#   linear). x = 0,6 m M = 55,9 kNm knapp unter dem Rissmoment, x = 3 m M = 155,25 kNm gerissen, x = 1,5 m Hauptspannungen.
#   Sollwerte: Querschnitt in pruefen.py unabhängig gelöst (Streifen, Newton)
B500B = {"name": "B500B", "fyk": 500, "k": 1.08, "eps_uk": 50, "Es": 200000}
m = schicht_modell("t37a_schicht_zustand2", 6, None, (("unten", 0, -1),))
m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.schicht(st)
m.streckenlast(st, 1, 1, 30.0, 30.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.d["apptest"] = {"zustand2": True, "sp": [[1, 0.6], [1, 3.0]], "hs": [[1, 1.5, 6]]}
m.save("t37a_schicht_zustand2.d2beam")
#   b) wie a mit 4 Ø 20 (Zuggurtmodell, λ = 2/3): x = 3 m σ_sr, Nulllinie, Rissbreite w = s_r (ε_sm − ε_cm)
m.d["bewehrungssaetze"][0]["lagen"] = [{"n": 4, "d": 20, "As": 4 * 3.141592653589793, "z": 5, "bezug": "u"}]
m.d["apptest"] = {"zustand2": True, "sp": [[1, 0.6], [1, 3.0]]}
m.save("t37b_schicht_zuggurt.d2beam")
#   c) Zuggurt mit gerissener Fläche: Plattenbalken 150/20, Steg 30, h = 60, 8 Ø 12 oben bei 5 cm, Bezugsachse
#      Oberkante, λ = 1; Kragarm 3 m, am Ende N = −200 kN und M = −260 kNm (überall gleich): Riss nur in der Platte,
#      flacher als h_c,eff = 12,5 cm, also A_c,wirk = b_f · Risstiefe (pruefen.py löst den Querschnitt unabhängig)
m = schicht_modell("t37c_schicht_zuggurt_risszone", 4, 0, (("oben", 0, -1),), wichte=0)
m.d["schichtquerschnitte"][0].update({"zeilen": [{"b": 150, "z": 0}, {"b": 150, "z": 20}, {"b": 30, "z": 20}, {"b": 30, "z": 60}],
                                      "klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "dz_max": 1, "lambda_sr": 1})
m.d["bewehrungssaetze"].append({"name": "oben", "sorte": "B500B", "norm": "DE", "stahl_nl": B500B, "Es": 200000,
                               "lagen": [{"n": 8, "d": 12, "As": 8 * 3.141592653589793 * 1.44 / 4, "z": 5, "bezug": "o"}]})
a = m.knoten(0, 0); b = m.knoten(3, 0); st = m.stab(a, b); m.schicht(st)
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, -200.0, 0.0, -260.0)
m.d["apptest"] = {"zustand2": True, "sp": [[1, 1.5]]}
m.save("t37c_schicht_zuggurt_risszone.d2beam")

# t38: Schichtenstab Th. II. O. Art A (Stufe 3a), Rechteck 30/60, Ec = 33000 MN/m², EI = 178200 kNm², ohne Eigengewicht,
#   Kombination K1 = 1,0 · LF 1; K_σ aus N an den Teilelementen, innere Freiheitsgrade mit K0 + N G kondensiert
#   a) Euler 2 (gelenkig), L = 6 m, P = 10000 kN, Schichtenstab 4, ein Element: α_cr = π² EI/(L² P) (Sekantenverfahren)
#   b) wie a, Schichtenstab 1, vier Elemente, und b_ts) Timoshenko-Zwilling (EI gleich, schubstarr): gleiches α_cr
#   c) Euler 1 (Kragstütze), L = 3 m, P = 10000 kN, H = 50 kN, Schichtenstab 3, ein Element:
#      α_cr = π² EI/(4 L² P), M_Fuß = H tan(kL)/k, w_Kopf = H/P (tan(kL)/k − L)
#   d) gelenkig, L = 6 m, P = 10000 kN, q = 20 kN/m, Schichtenstab 4, ein Element:
#      M_Mitte = q/k² (sec(kL/2) − 1), w_Mitte = q/(k⁴ EI) (sec(kL/2) − 1) − q L²/(8 k² EI)
#   e) gelenkig, L = 6 m, P = 10000 kN, Stabvorverformung Parabel mit Stich 20 mm, Schichtenstab 3, zwei Elemente:
#      M_Mitte = 8 EI e0/L² (sec(kL/2) − 1)
#   f) Kragstütze wie c mit Schiefstellung aus der Eigenform (Kopf 30 mm), Schichtenstab 3 mit Bewehrung unten,
#      zwei Elemente; f_ts) Timoshenko-Zwilling mit den ideellen Werten, 8 Elemente (Vergleich)
def th2_schicht(name, typ, L, nTeil=1, bew=(), kragarm=False):
    m = schicht_modell(name, typ, None, bew, wichte=0, kombis=[["K1", "1.0"]])
    m.d["THIIO_flag"] = "1"; m.d["neigv"] = 1; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(0, -L)      # senkrechte Stütze, Fuß a unten
    st = m.stab(a, b, nTeil=nTeil); m.schicht(st)
    m.lager(a, (1, 1, 1) if kragarm else (1, 1, 0))
    if not kragarm: m.lager(b, (1, 0, 0))
    return m, a, b, st

def th2_timo(name, L, nTeil, I_cm4, kragarm=False):
    # Rechteck h = 60 cm mit der Breite zu I (die App rechnet A und I aus h und b)
    bb = I_cm4 * 12 / 60 ** 3
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1.0"]])
    m.d["qswerte"] = [["t", "mat-1", 33000, I_cm4, bb * 60, 60, bb, 1, 0, 0, 0.3, 30, 1e-05, 0, 0, 0, 0, 0, 1]]
    m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(0, -L)
    st = m.stab(a, b, nTeil=nTeil)
    m.lager(a, (1, 1, 1) if kragarm else (1, 1, 0))
    if not kragarm: m.lager(b, (1, 0, 0))
    return m, a, b, st

m, a, b, st = th2_schicht("t38a", 7, 6.0); m.knotenlast(b, 1, 0.0, 10000.0); m.save("t38a_schicht_th2_euler2.d2beam")
m, a, b, st = th2_schicht("t38b", 4, 6.0, nTeil=4); m.knotenlast(b, 1, 0.0, 10000.0); m.save("t38b_schicht_th2_euler2_sst1.d2beam")
m, a, b, st = th2_timo("t38b_ts", 6.0, 4, 540000); m.knotenlast(b, 1, 0.0, 10000.0); m.save("t38b_ts_th2_euler2_timoshenko.d2beam")
m, a, b, st = th2_schicht("t38c", 6, 3.0, kragarm=True); m.knotenlast(b, 1, 50.0, 10000.0); m.save("t38c_schicht_th2_kragstuetze.d2beam")
m, a, b, st = th2_schicht("t38d", 7, 6.0); m.knotenlast(b, 1, 0.0, 10000.0); m.streckenlast(st, 1, 3, 20.0, 20.0)
m.save("t38d_schicht_th2_gleichlast.d2beam")
m, a, b, st = th2_schicht("t38e", 6, 6.0, nTeil=2); m.knotenlast(b, 1, 0.0, 10000.0); m.vorverformung(st, 1, 0.0, 20.0, 0.0)
m.save("t38e_schicht_th2_vorverformung.d2beam")
m, a, b, st = th2_schicht("t38f", 6, 3.0, nTeil=2, bew=(("unten", 0, -1),), kragarm=True)
m.knotenlast(b, 1, 50.0, 10000.0); m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"
m.save("t38f_schicht_th2_schiefstellung.d2beam")
# ideell (t35c): z_s = 30,684 cm, I_i = 570764 cm⁴ (A im Zwilling anders, nur die Längsverkürzung weicht ab)
m, a, b, st = th2_timo("t38f_ts", 3.0, 8, 570764, kragarm=True)
m.knotenlast(b, 1, 50.0, 10000.0); m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"
m.save("t38f_ts_th2_schiefstellung_timoshenko.d2beam")

# t39: Schichtenstab Dynamik (Stufe 3b), Rechteck 30/60, Ec = 33000 MN/m², EI = 178200 kNm², Wichte 25 kN/m³:
#   m = 0,45 t/m aus der Bruttofläche, konsistente Massenmatrix über alle Freiheitsgrade
#   a) Einfeldträger L = 6 m, Schichtenstab 4, ein Element, ohne Drehträgheit: f_n = n² π/(2 L²) √(EI/m), Nr. 3 Längsschwingung
#   b) Kragarm L = 3 m, Schichtenstab 3, ein Element: f1 = 1,8751²/(2π L²) √(EI/m)
#   c) Timoshenko-Zwilling von a (schubstarr, 8 Elemente)
#   d) wie a mit Drehträgheit (Rayleigh-Balken): f_n = f_n,Euler / √(1 + (nπ/L)² I/A)
#   d2) wie d, Bezugsachse an der Oberkante (Kopplung −ρS in der Massenmatrix), Lager an der Oberkante
#   e) Zeitverlauf: Kragarm L = 4 m ohne Eigengewicht, Kopfmasse 10 t, Sprunglast P = 10 kN, ohne Dämpfung:
#      max w = 2 P L³/(3 EI) bei t = π/ω, ω = √(3 EI/(L³ m))
def dyn_schicht(name, typ, L, offset=None, wichte=25, drehm="false", kragarm=False, neigv=3):
    m = schicht_modell(name, typ, offset, wichte=wichte)
    m.d["stadyn"] = "1"; m.d["dyn_neigv"] = neigv; m.d["eig_solver"] = "0"; m.d["drehmasse"] = drehm
    a = m.knoten(0, 0); b = m.knoten(L, 0); st = m.stab(a, b); m.schicht(st)
    if kragarm: m.lager(a, (1, 1, 1))
    else: m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    return m, a, b, st
m, a, b, st = dyn_schicht("t39a", 7, 6.0); m.save("t39a_schicht_dyn_einfeldtraeger.d2beam")
m, a, b, st = dyn_schicht("t39b", 6, 3.0, kragarm=True, neigv=1); m.save("t39b_schicht_dyn_kragarm.d2beam")
m = M("t39c", nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
m.d["qswerte"] = [["t", "mat-1", 33000, 540000, 1800, 60, 30, 1, 25, 0, 0.3, 30, 1e-05, 0, 0, 0, 0, 0, 1]]
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, nTeil=8); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.save("t39c_dyn_einfeldtraeger_timoshenko.d2beam")
m, a, b, st = dyn_schicht("t39d", 7, 6.0, drehm="true"); m.save("t39d_schicht_dyn_drehmasse.d2beam")
m, a, b, st = dyn_schicht("t39d2", 7, 6.0, offset=0, drehm="true"); m.save("t39d2_schicht_dyn_drehmasse_bezug_oben.d2beam")
m, a, b, st = dyn_schicht("t39e", 6, 4.0, wichte=0, kragarm=True, neigv=1)
knotenmasse(m, b, 10.0, 1.0e-6); m.knotenlast(b, 1, 0.0, 10.0)
m.d["zeitverlauf"] = zv(kraft_lf=1, xi=0.0, dt=0.002, dauer=0.3, tabelle_k=5, kontrollknoten="2", kontroll_richtung=1)
m.save("t39e_schicht_zv_sprung.d2beam")
# t39f: Bodenbeschleunigung als Sprung a_gz = 100 m/s² auf den Kragarm t39b (Eigengewicht, ohne Kopfmasse), nur Eigenform 1,
#       ohne Dämpfung: Spitze max |w| = 2 Γ1 φ1(L) a/ω1² mit Γ1 φ1(L) = 1,566 (Kragarm nach Euler); die Masse kommt nur
#       über M r mit der Kopplung zum eingespannten Knoten und den inneren Freiheitsgraden ins Spiel
m, a, b, st = dyn_schicht("t39f", 6, 3.0, kragarm=True, neigv=1)
m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=1, xi=0.0,
    boden_f={"form": "sprung", "amplitude": 100.0, "td": 1.0, "perioden": 1, "tabelle": ""}, dt=0.0002, dauer=0.03,
    tabelle_k=10, kontrollknoten="2", kontroll_richtung=1)
m.save("t39f_schicht_zv_boden_sprung.d2beam")
# t39g: Grafik der Eigenformen 1–4 (Nr. 3 Längsschwingung) am Kragarm L = 6 m, ein Element Schichtenstab 3 (die höheren Formen stecken fast
#       ganz in den inneren Freiheitsgraden): gezeichnete Punkte und Maßstab (runner.mjs: apptest.eigenform_grafik)
m, a, b, st = dyn_schicht("t39g", 6, 6.0, kragarm=True, neigv=4)
m.d["apptest"] = {"eigenform_grafik": [1, 2, 3, 4]}
m.save("t39g_schicht_dyn_eigenform_grafik.d2beam")

# t40: Schichtenstab mit nichtlinearem Material (Stufe 4b, Weggrößenelement), Laststeigerung, Kragarm L = 3 m mit
#   Endmoment M (überall gleich), Rechteck 30/60, 10 cm² unten bei d = 55 cm, ohne Eigengewicht, Schichtenstab 1
#   a) Beton ohne Klasse (kein Zug, Druck linear), Stahl frei (linear): Zustand II geschlossen, κ = M/(E_c I_II),
#      φ = κ L, w = κ L²/2; M = 200 kNm in 4 Schritten
#   b) C30/37, B500B (blank): M = 150 kNm in 6 Schritten, κ aus dem Querschnitt (pruefen.py wie t37a)
#   c) wie b, gesteigert bis zum Versagen: λu = M_u/M mit M = 100 kNm (Höchstwert der M-κ-Linie)
def nl_kragarm(name, klasse, M, kombi_nl, typ=4):
    m = schicht_modell(name, typ, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
    m.d["matprop_flag"] = "1"      # n_iter 20 aus basis(): die App rechnet mit mindestens 50 (Hinweis)
    if klasse:
        m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
        m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); b = m.knoten(3, 0); st = m.stab(a, b); m.schicht(st)
    m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 0.0, M)
    m.d["kombination_nl"] = [kombi_nl]
    return m
nl_kragarm("t40a", False, 200.0, knl(n=4)).save("t40a_schicht_nl_zustand2_linear.d2beam")
nl_kragarm("t40b", True, 150.0, knl(n=6)).save("t40b_schicht_nl_c30.d2beam")
nl_kragarm("t40c", True, 100.0, knl(aufbringen="steigern", dl=0.25, lmax=10.0, kk="2", r=2)).save("t40c_schicht_nl_traglast.d2beam")

#   d) Einfeldträger L = 6 m, q = 30 kN/m (M bis 135 kNm, gerissen ab 1,4 m vom Lager), C30/37, B500B blank,
#      6 Laststufen; Sollwert w Mitte = ∫ κ(M(x)) m̄(x) dx (Arbeitssatz, κ je x aus dem Querschnitt).
#      Varianten: Schichtenstab 4 mit 2 bzw. 6 Elementen, Schichtenstab 1 mit 12 Elementen
for _n, _typ, _nt in (("t40d_schicht_nl_einfeld_s4_2", 7, 2), ("t40d_schicht_nl_einfeld_s4_6", 7, 6), ("t40d_schicht_nl_einfeld_s1_12", 4, 12)):
    m = schicht_modell(_n, _typ, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
    m.d["matprop_flag"] = "1"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, nTeil=_nt); m.schicht(st)
    m.streckenlast(st, 1, 1, 30.0, 30.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    m.d["kombination_nl"] = [knl(n=6)]
    m.save(_n + ".d2beam")

#   e) wie b mit 4 Ø 20 (Zuggurtmodell, λ = 2/3): κ aus dem Querschnitt wie t37b
m = nl_kragarm("t40e", True, 150.0, knl(n=6))
m.d["bewehrungssaetze"][0]["lagen"] = [{"n": 4, "d": 20, "As": 4 * 3.141592653589793, "z": 5, "bezug": "u"}]
m.save("t40e_schicht_nl_zuggurt.d2beam")
#   f) wie b ohne Last, Temperatur unten +20 K, Stahl mit α_T des Betons (statisch bestimmt, also spannungsfrei):
#      φ = α ΔT/h L, w = −α ΔT/h L²/2
m = nl_kragarm("t40f", True, 0.0, knl(n=2))
m.d["bewehrungssaetze"][0]["alpha_T"] = 1.0e-5
st = next(e for e in m.d["elements"] if e.get("className") == "TCAD_Stab")
st["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": 1, "isActive": True, "isSelected": False,
                    "multiSelected": False, "typ": 2, "To": 0.0, "Tu": 20.0})
m.save("t40f_schicht_nl_temperatur.d2beam")
#   i, j) wie b ohne Ø, aber mit abfallendem Ast des Betons auf Zug (ε_e = 1 ‰, Voreinstellung): σ = a/ε² + b ε + c
#      mit σ(ε_cr) = f_ctm, σ(ε_e) = 0, Steigung −E_cm bei ε_cr; i) M = 80 kNm in 4 Schritten, j) M = 150 kNm in 6
for _n, _M, _s in (("t40i_schicht_nl_ast_80", 80.0, 4), ("t40j_schicht_nl_ast_150", 150.0, 6)):
    m = nl_kragarm(_n[:4], True, _M, knl(n=_s))
    del m.d["schichtquerschnitte"][0]["eps_e"]
    m.save(_n + ".d2beam")

# t41: gemischte Formulierung (Normalkraft als eigenes Feld, Weg (b)) gegen das Weggrößenelement (Weg (a), Modell-Feld
#      apptest.schicht_formulierung = "weg"): Einfeldträger wie t40d mit Normalkraft N = −300 kN (Längslast am
#      verschieblichen Lager); Sollwert w Mitte = ∫ κ(M(x), N) m̄(x) dx. Toleranz der Kräfte 1e-10 (an der gemerkten
#      Risskante hat die Kennlinie einen Knick, der Newton läuft dort nur linear)
def nl_einfeld_N(name, typ, nTeil, N, form=None):
    m = schicht_modell(name, typ, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
    m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, nTeil=nTeil); m.schicht(st)
    m.streckenlast(st, 1, 1, 30.0, 30.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    if N: m.knotenlast(b, 1, N, 0.0, 0.0)
    m.d["kombination_nl"] = [knl(n=n)]
    if form: m.d["apptest"] = {"schicht_formulierung": form}
    return m
for _f, _k in ((None, "b"), ("weg", "a")):
    for _typ, _nt, _t in ((7, 2, "s4_2"), (7, 6, "s4_6")):
        nl_einfeld_N(f"t41{_k}_N_{_t}", _typ, _nt, -300.0, _f).save(f"t41{_k}_schicht_nl_N_{_t}.d2beam")
    nl_einfeld_N(f"t41{_k}_0_s1_12", 4, 12, 0.0, _f).save(f"t41{_k}_schicht_nl_0_s1_12.d2beam")
    nl_einfeld_N(f"t41{_k}_N_s1_12", 4, 12, -300.0, _f).save(f"t41{_k}_schicht_nl_N_s1_12.d2beam")

# t42: Erstriss mit Druckkraft, N fest vorab (K1), Gleichlast in K2 mit Ausgangszustand K1 in 6 Schritten,
#      Schichtenstab 1, zwei Stäbe mit je 6 Elementen; Soll wie t41 (∫ κ(M, N) m̄ dx, N = −300 kN)
def nl_einfeld_N_fest(name, N, ged=None):
    m = schicht_modell(name, 4, None, (("unten", 0, -1),), wichte=0, kombis=[["K1 N", "1", ""], ["K2 q", "", "1"]])
    m.d.update({"nloadcases": 2, "max_Lastfall": 2, "loadcases": [[""], [""]], "max_value_lasten": [{"eload": 0}, {"eload": 0}]})
    m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); c = m.knoten(3, 0); b = m.knoten(6, 0)
    for st in (m.stab(a, c, nTeil=6), m.stab(c, b, nTeil=6)):
        m.schicht(st); m.streckenlast(st, 2, 1, 30.0, 30.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.knotenlast(b, 1, N, 0.0, 0.0)
    m.d["kombination_nl"] = [knl(), knl(ausgang=1, n=6)]
    if ged: m.d["apptest"] = {"schicht_gedaechtnis": ged}
    return m
nl_einfeld_N_fest("t42a", -300.0).save("t42a_schicht_nl_N_fest.d2beam")
nl_einfeld_N_fest("t42b", -300.0, "wachsend").save("t42b_schicht_nl_N_fest_wachsend.d2beam")

# t43: Schichtenstab nichtlinear nach Th. II. O. (Art B, von Kármán), Sollwerte aus nachrechnung/t43_nachrechnung.py
#      (Balkengleichung mit κ(M, N) des Querschnitts, unabhängig gelöst); Rechteck 30/60, C30/37, 10 cm² B500B unten
# a) Druckstab L = 10 m gelenkig, N = −1500 kN am verschieblichen Ende, q = 10 kN/m, Schichtenstab 1 mit 10 Elementen
# b) wie a mit Stabvorverformung w0m = L/300 = 33,3 mm, ohne q
# c) Einfeldträger L = 6 m, q = 30 kN/m, beide Lager längs unverschieblich (Zugkraft aus der Durchbiegung),
#    Schichtenstab 1 mit 12 Elementen; d) dasselbe nach Th. I. O. (Längskraft nur aus der Dehnung der Bezugsachse)
# e) wie a mit Schichtenstab 4 und 2 Elementen; f) wie a mit dem Weggrößenelement (a)
def nl_th2(name, typ, nTeil, L, q, N=0.0, w0m=0.0, fest=False, th2=True, form=None, n=6):
    m = schicht_modell(name, typ, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
    m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"; m.d["THIIO_flag"] = "1" if th2 else "0"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); b = m.knoten(L, 0); st = m.stab(a, b, nTeil=nTeil); m.schicht(st)
    if q: m.streckenlast(st, 1, 1, q, q)
    if w0m: m.vorverformung(st, 1, 0.0, w0m, 0.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (1 if fest else 0, 1, 0))
    if N: m.knotenlast(b, 1, N, 0.0, 0.0)
    m.d["kombination_nl"] = [knl(n=n)]
    if form: m.d["apptest"] = {"schicht_formulierung": form}
    return m
nl_th2("t43a", 4, 10, 10.0, 10.0, N=-1500.0).save("t43a_schicht_th2_druckstab.d2beam")
nl_th2("t43b", 4, 10, 10.0, 0.0, N=-1500.0, w0m=1000.0 / 30).save("t43b_schicht_th2_vorverformung.d2beam")
nl_th2("t43c", 4, 12, 6.0, 30.0, fest=True).save("t43c_schicht_th2_unverschieblich.d2beam")
nl_th2("t43d", 4, 12, 6.0, 30.0, fest=True, th2=False).save("t43d_schicht_th1_unverschieblich.d2beam")
nl_th2("t43e", 7, 2, 10.0, 10.0, N=-1500.0).save("t43e_schicht_th2_druckstab_s4.d2beam")
nl_th2("t43f", 4, 10, 10.0, 10.0, N=-1500.0, form="weg").save("t43f_schicht_th2_druckstab_weg.d2beam")
# g) Traglast: q = 10 kN/m und N = −1000 kN mit λ gesteigert, Wegsteuerung w Mitte bis 120 mm (über den Höchstwert
#    λu hinaus), zwei Stäbe mit je 5 Elementen (Schichtenstab 1)
m = schicht_modell("t43g", 4, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"; m.d["THIIO_flag"] = "1"
m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
a = m.knoten(0, 0); c = m.knoten(5, 0); b = m.knoten(10, 0)
for st in (m.stab(a, c, nTeil=5), m.stab(c, b, nTeil=5)):
    m.schicht(st); m.streckenlast(st, 1, 1, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.knotenlast(b, 1, -1000.0, 0.0, 0.0)
m.d["kombination_nl"] = [knl(aufbringen="weg", n=30, kk="2", r=1, uz=120.0)]
m.save("t43g_schicht_th2_traglast_weg.d2beam")

# t44: „voll, 1 Schritt“ bei Schichtenstäben nichtlinear: konvergiert die volle Last in einem Schritt nicht,
#      rechnet die App automatisch in Laststufen (a wie t43a nach Th. II. O., b Th. I. O. ohne N, c wie t43c)
nl_th2("t44a", 4, 10, 10.0, 10.0, N=-1500.0, n=1).save("t44a_schicht_ein_schritt_th2.d2beam")
nl_th2("t44b", 4, 10, 10.0, 10.0, th2=False, n=1).save("t44b_schicht_ein_schritt_th1.d2beam")
nl_th2("t44c", 4, 12, 6.0, 30.0, fest=True, n=1).save("t44c_schicht_ein_schritt_unverschieblich.d2beam")

# t45: α_cr am erreichten Zustand bei Art B (Tangente ohne Spannungssteifigkeit + α K_σ mit N(x) des Zustands)
# a) Druckstab L = 10 m nur mit N = −100 kN (ungerissen, gleichmäßig gestaucht): α_cr = π² k22 / (L² |N|)
nl_th2("t45a", 4, 10, 10.0, 0.0, N=-100.0).save("t45a_schicht_alpha_druckstab.d2beam")
# b–d) wie t43g mit Wegsteuerung bis 52, 56 (fast am Höchstwert λu) und 60 mm (fallender Ast), je 4 mm Schritt
for _n, _uz in (("b", 52.0), ("c", 56.0), ("d", 60.0)):
    m = schicht_modell("t45" + _n, 4, None, (("unten", 0, -1),), wichte=0, kombis=[["K1", "1"]])
    m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"; m.d["THIIO_flag"] = "1"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    m.d["bewehrungssaetze"][0].update({"sorte": "B500B", "norm": "DE", "stahl_nl": B500B})
    a = m.knoten(0, 0); c = m.knoten(5, 0); b = m.knoten(10, 0)
    for st in (m.stab(a, c, nTeil=5), m.stab(c, b, nTeil=5)):
        m.schicht(st); m.streckenlast(st, 1, 1, 10.0, 10.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.knotenlast(b, 1, -1000.0, 0.0, 0.0)
    m.d["kombination_nl"] = [knl(aufbringen="weg", n=int(_uz / 4), kk="2", r=1, uz=_uz)]
    m.save(f"t45{_n}_schicht_alpha_weg_{int(_uz)}.d2beam")

# t46: Einflussvektor der Bodenbewegung am schrägen Schichtenstab (innere Freiheitsgrade = Blasen, ungedreht, r = 0):
#   Stab (0,0)-(4,8; 3,6), L = 6 m, cos α = 0,8, sin α = 0,6, beide Enden in x und z gehalten (alle Masse kommt über
#   M_fs 1 und die Blasen), Rechteck 30/60, m = 0,45 t/m, ohne Drehträgheit
#   a) Schichtenstab 4, ein Element; a_h) derselbe Stab waagerecht (Zwilling für die erreichbare Masse);
#   b) Schichtenstab 3, zwei Elemente (innerer Knoten frei); c) Timoshenko-Zwilling von a, 8 Elemente
def dyn_schraeg(name, typ, dx, dz, nTeil=1):
    if typ:
        m = schicht_modell(name, typ)
    else:
        m = M(name, nlf=1)
        m.d["qswerte"] = [["t", "mat-1", 33000, 540000, 1800, 60, 30, 1, 25, 0, 0.3, 30, 1e-05, 0, 0, 0, 0, 0, 1]]
    m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 6; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
    a = m.knoten(0, 0); b = m.knoten(dx, dz); st = m.stab(a, b, nTeil=nTeil)
    if typ: m.schicht(st)
    m.lager(a, (1, 1, 0)); m.lager(b, (1, 1, 0))
    return m
dyn_schraeg("t46a", 7, 4.8, 3.6).save("t46a_schicht_dyn_schraeg.d2beam")
dyn_schraeg("t46a_h", 7, 6.0, 0.0).save("t46a_h_schicht_dyn_waagerecht.d2beam")
dyn_schraeg("t46b", 6, 4.8, 3.6, nTeil=2).save("t46b_schicht_dyn_schraeg_2el.d2beam")
dyn_schraeg("t46c", 0, 4.8, 3.6, nTeil=8).save("t46c_dyn_schraeg_timoshenko.d2beam")

# t46d: Zeitverlauf, schräger Kragarm (0,0)-(2,4; 1,8), L = 3 m, Schichtenstab 3, ein Element, Eigengewicht, nur
#       Eigenform 1, ohne Dämpfung; Bodenbeschleunigung 100 m/s² als Sprung in x. Quer zum Stab wirkt a sin α = 60 m/s²:
#       Spitze quer d = 2 Γ1 φ1(L) a sin α/ω1² mit Γ1 φ1(L) = 1,566, global w = cos α d (Kontrolle w), d_u: dasselbe
#       mit Kontrolle u = −sin α d; d_h: waagerechter Zwilling (wie t39f) mit dem Sprung in z
def zv_kragarm_schraeg(name, dx, dz, richtung, kontrolle):
    m = schicht_modell(name, 6)
    m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
    a = m.knoten(0, 0); b = m.knoten(dx, dz); st = m.stab(a, b); m.schicht(st); m.lager(a, (1, 1, 1))
    m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=richtung, xi=0.0,
        boden_f={"form": "sprung", "amplitude": 100.0, "td": 1.0, "perioden": 1, "tabelle": ""}, dt=0.0002, dauer=0.03,
        tabelle_k=10, kontrollknoten="2", kontroll_richtung=kontrolle)
    return m
zv_kragarm_schraeg("t46d", 2.4, 1.8, 0, 1).save("t46d_schicht_zv_schraeg_boden_x.d2beam")
zv_kragarm_schraeg("t46d_u", 2.4, 1.8, 0, 0).save("t46d_u_schicht_zv_schraeg_boden_x_u.d2beam")
zv_kragarm_schraeg("t46d_h", 3.0, 0.0, 1, 1).save("t46d_h_schicht_zv_waagerecht_boden_z.d2beam")

# t47: Schubbettung (Zwei-Parameter-Modell), Sollwerte aus nachrechnung/t47_nachrechnung.py, Theorie-Handbuch 10.5–10.9.
#      Fundamentbalken 1,0 x 0,6 m (EI = 540 000 kNm², schubstarr), L = 10 m, frei, P = 1000 kN in Feldmitte, 16 Elemente;
#      Boden E = 20 MN/m², nu = 0,3, H = 5 m, b = 1 m: k0 = 5384,6154 kN/m², k1 = 12 820,5128 kN, 1/lambda = 1,543 m
#      a) Boden nur unter dem Balken; b) Endfedern kE = sqrt(k0 k1) = 8308,64 kN/m; c) Bodenstäbe 5/lambda = 7,7152 m
#      mit 10 Elementen, EI ≈ 0, EA klein, Momentengelenk am Übergang, äußere Enden in x gehalten; c_steif) ohne Gelenk
T47_K0, T47_K1, T47_KE, T47_A = 5384.6154, 12820.5128, 8308.6419, 7.7152
def fundament(name, endfeder=False, bodenstaebe=False, gelenk=True):
    m = M(name, nlf=1)
    m.d["qswerte"] = [["fb", "mat-1", 30000, 1.8e6, 6000, 60, 100, 1, 0, 0, 0.3, 0, 1e-05, 0, 0, 0, 0, 0, 1],
                      ["bo", "mat-1", 30000, 1e-4, 1.0, 1, 1, 1, 0, 0, 0.3, 0, 1e-05, 0, 0, 0, 0, 0, 1]]
    m.d["qsclassname"] = ["QuerschnittRechteck", "QuerschnittRechteck"]; m.d["nquerschnittsets"] = 2
    m.d["raster_xmin"] = -9; m.d["raster_xmax"] = 19
    a = m.knoten(0, 0); b = m.knoten(10, 0)
    st = m.stab(a, b, nTeil=16, k0=T47_K0, k1=T47_K1, qs="fb"); m.einzellast(st, 1, 5.0, 1000.0)
    if bodenstaebe:
        l = m.knoten(-T47_A, 0); r = m.knoten(10 + T47_A, 0)
        m.stab(l, a, nTeil=10, k0=T47_K0, k1=T47_K1, qs="bo", gelenk=(0, 0, 0, 0, 0, 1) if gelenk else (0,) * 6)
        m.stab(b, r, nTeil=10, k0=T47_K0, k1=T47_K1, qs="bo", gelenk=(0, 0, 1, 0, 0, 0) if gelenk else (0,) * 6)
        m.lager(l, (1, 0, 0)); m.lager(r, (1, 0, 0))
    if endfeder:
        m.lager(a, (1, 0, 0), kz=T47_KE); m.lager(b, (0, 0, 0), kz=T47_KE)
    elif not bodenstaebe:
        m.lager(a, (1, 0, 0))
    return m
fundament("t47a").save("t47a_schubbettung_balken.d2beam")
fundament("t47b", endfeder=True).save("t47b_schubbettung_endfedern.d2beam")
fundament("t47c", bodenstaebe=True).save("t47c_schubbettung_bodenstaebe.d2beam")
fundament("t47c_steif", bodenstaebe=True, gelenk=False).save("t47c_steif_schubbettung_bodenstaebe_biegesteif.d2beam")

# t47d: Knicken mit Schubbettung: gelenkig gelagerter Stab L = 5 m (EI = 48 000 kNm²), k1 = 10 000 kN, Druck 1000 kN,
#       8 Elemente: N_cr = pi² EI/L² + k1, alpha_cr = 28,950 (k1 gehört zur elastischen Steifigkeit)
m = M("t47d", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0)
st = m.stab(a, b, nTeil=8, k1=10000.0); m.streckenlast(st, 1, 0, 1.0, 1.0); m.knotenlast(b, 1, -1000.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t47d_schubbettung_knicken.d2beam")
# t47e: k1 = 1000 kN und Druck 1000 kN nach Th. II. O. heben sich auf: Einfeldträger L = 5 m, q = 10 kN/m, 8 Elemente
#       wie Th. I. O. ohne k1: w = 5 q L^4/(384 EI) = 1,6954 mm, M = q L²/8 = 31,25 kNm
m = M("t47e", th2=True, nlf=1, kombis=[["K1", "1"]]); a = m.knoten(0, 0); b = m.knoten(5, 0)
st = m.stab(a, b, nTeil=8, k1=1000.0); m.streckenlast(st, 1, 0, 10.0, 10.0); m.knotenlast(b, 1, -1000.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t47e_schubbettung_gegen_druck.d2beam")

# t48: Bettung und Schubbettung beim Schichtenstab, Fundamentbalken wie t47 (R 100/60 aus Schichten, Ecm = 30 000 MN/m²:
#      EI = 540 000 kNm², schubstarr wie der Schichtenstab), L = 10 m, P = 1000 kN in Feldmitte, k0, k1 wie t47
#      a) Schichtenstab 3, vier Elemente, Boden nur unter dem Balken: Sollwerte wie t47a (exakt)
#      b) wie a mit Endfedern kE: Sollwerte wie t47b; b1) Schichtenstab 1, acht Elemente
#      c) Knicken: L = 5 m, k1 = 10 000 kN, Druck 10 000 kN, Schichtenstab 3, zwei Elemente:
#         α_cr = (π² EI/L² + k1)/P = 22,318
#      d) nichtlineares Material mit fast linearem Beton (f_ctm, ε_c1 sehr groß: Druck mit der Anfangstangente
#         1,05 Ecm, Zug mit Ecm), P = 100 kN; d_lin) linearer Zwilling mit dem Ersatzmodul des Rechtecks aus zwei
#         Moduln 4 E1 E2/(√E1 + √E2)² = 1,024541 Ecm: gleiche Ergebnisse (KB d in den inneren Kräften)
def fundament_schicht(name, typ=6, nTeil=4, endfeder=False, Ec=30000.0, P=1000.0, nl=False, k1=T47_K1):
    m = schicht_modell(name, typ, None, (), wichte=0, kombis=[["K1", "1"]] if nl else None)
    m.d["schichtquerschnitte"][0].update({"name": "R100/60", "zeilen": [{"b": 100, "z": 0}, {"b": 100, "z": 60}],
                                          "Ecm": Ec, "dz_max": 2})
    if nl:
        m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-10"
        m.d["schichtquerschnitte"][0].update({"klasse": "linear", "norm": "DE", "beton_nl": {"name": "linear",
            "fck": 1.0e5, "fcm": 1.0e5, "fctm": 1.0e5, "Ecm": Ec, "eps_c1": 1000.0, "eps_cu1": 2000.0}})
        m.d["kombination_nl"] = [knl()]
    m.d["raster_xmin"] = -2; m.d["raster_xmax"] = 12
    a = m.knoten(0, 0); b = m.knoten(10, 0)
    st = m.stab(a, b, nTeil=nTeil, k0=T47_K0, k1=k1); m.schicht(st); st["name_querschnitt"] = "R100/60"
    m.einzellast(st, 1, 5.0, P)
    if endfeder:
        m.lager(a, (1, 0, 0), kz=T47_KE); m.lager(b, (0, 0, 0), kz=T47_KE)
    else:
        m.lager(a, (1, 0, 0))
    return m
fundament_schicht("t48a").save("t48a_schicht_schubbettung_balken.d2beam")
fundament_schicht("t48b", endfeder=True).save("t48b_schicht_schubbettung_endfedern.d2beam")
fundament_schicht("t48b1", typ=4, nTeil=8, endfeder=True).save("t48b1_schicht1_schubbettung_endfedern.d2beam")
fundament_schicht("t48d", P=100.0, nl=True).save("t48d_schicht_nl_schubbettung.d2beam")
fundament_schicht("t48d_lin", P=100.0, Ec=30000.0 * 1.024541).save("t48d_lin_schicht_schubbettung_zwilling.d2beam")
m = schicht_modell("t48c", 6, None, (), wichte=0, kombis=[["K1", "1.0"]])
m.d["schichtquerschnitte"][0].update({"name": "R100/60", "zeilen": [{"b": 100, "z": 0}, {"b": 100, "z": 60}], "Ecm": 30000})
m.d["THIIO_flag"] = "1"; m.d["neigv"] = 1; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(5, 0)
st = m.stab(a, b, nTeil=2, k1=10000.0); m.schicht(st); st["name_querschnitt"] = "R100/60"
m.streckenlast(st, 1, 0, 1.0, 1.0); m.knotenlast(b, 1, -10000.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t48c_schicht_schubbettung_knicken.d2beam")

# t49: Kriechen mit Bettung: der Boden kriecht nicht (nur der Stab mit 1/(1 + φ_h), Bettung und Schubbettung ohne).
#      Balken 25/40 cm, C20/25 (E = 29962, wie t31a), belastet mit 10 Tagen, K1 Kriechen 50 Jahre (Δφ ≤ 0,1),
#      K2 nur elastisch
#      a) L = 10 m frei auf k0 = 5000 kN/m², k1 = 10 000 kN, Gleichlast q = 50 kN/m: w = q/k0 = 10 mm in K1 und K2
#         (gleichmäßige Setzung, M = 0; vorher kroch der Boden mit: w ≈ 10·(1 + φ/1,05) mm)
#      b) L = 10 m auf k0 = 5000 kN/m², P = 100 kN in Feldmitte, 40 Elemente; b_f) Zwilling mit Knotenfedern
#         k0·ℓ (Enden k0·ℓ/2) statt Bettung (Lagerfedern kriechen nicht): gleiche Ergebnisse in K1 und K2
#      c) wie b mit 10 statt 40 Elementen: K1 wie b (vorher bekam der Stab aus den Bodenkräften im Element Kriechdehnungen,
#         abhängig von der Elementlänge: mit 10 Elementen w 3 %, M 1,5 % daneben, mit 4 Elementen M 16 %)
def kriech_bettung(name, federn=False, gleichlast=False, n=None):
    m = M(name[:6].rstrip("_"), nlf=1, kombis=[["K1", "1"], ["K2", "1"]])
    m.d["qswerte"] = []; m.d["qsclassname"] = []
    qs_beton(m, "c20", 29962, 25, 40, beton())
    m.d["raster_xmin"] = -2; m.d["raster_xmax"] = 12
    n = n or (10 if gleichlast else 40)
    A = m.knoten(0, 0); B = m.knoten(10, 0)
    if federn:
        h = 10.0 / n
        kn = [A] + [m.knoten(i * h, 0) for i in range(1, n)] + [B]
        for i in range(n):
            st = m.stab(kn[i], kn[i + 1]); st["name_querschnitt"] = "c20"
        m.knotenlast(kn[n // 2], 1, 0.0, 100.0)
        for i, k in enumerate(kn):
            m.lager(k, (1 if i == 0 else 0, 0, 0), kz=5000.0 * h * (0.5 if i in (0, n) else 1.0))
    else:
        st = m.stab(A, B, nTeil=n, k0=5000.0, k1=10000.0 if gleichlast else 0.0); st["name_querschnitt"] = "c20"
        if gleichlast: m.streckenlast(st, 1, 0, 50.0, 50.0)
        else: m.einzellast(st, 1, 5.0, 100.0)
        m.lager(A, (1, 0, 0))
    k1 = knl(); k1.update({"dauer": 18250, "dphi": 0.1})
    m.d["kombination_nl"] = [k1, knl()]
    return m
kriech_bettung("t49a", gleichlast=True).save("t49a_kriechen_bettung_gleichlast.d2beam")
kriech_bettung("t49b").save("t49b_kriechen_bettung_einzellast.d2beam")
kriech_bettung("t49b_f", federn=True).save("t49b_f_kriechen_knotenfedern_zwilling.d2beam")
kriech_bettung("t49c", n=10).save("t49c_kriechen_bettung_10_elemente.d2beam")

# t50a: Lastfall-Kategorien nach EC 0 (Stufe 7, Schritt 1, Dateiversion 11): Kategorie, ψ, Gruppe, Masse werden gelesen
#       und im PDF ausgegeben; LF 4 mit geänderten ψ-Werten. t50b: alte Datei nur mit Bezeichnungen -> alte Tabelle
m = M("t50a", nlf=4)
m.d["version"] = 11
m.d["loadcases"] = [["Eigengewicht", "G", "", "", "", "", "true"],
                    ["Büro", "QB", "0.7", "0.5", "0.3", "", "true"],
                    ["Wind links", "W", "0.6", "0.2", "0", "Wind", "false"],
                    ["Wind rechts", "W", "0.6", "0.25", "0.05", "Wind", "false"]]
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b)
for lf in range(1, 5): m.streckenlast(st, lf, 1, 10.0 * lf, 10.0 * lf)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t50a_lastfall_kategorien.d2beam")
m = M("t50b", nlf=2)
m.d["loadcases"] = [["Eigengewicht"], ["Nutzlast"]]
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b)
for lf in range(1, 3): m.streckenlast(st, lf, 1, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t50b_lastfaelle_alte_datei.d2beam")

# t51: Massen aus Lasten (Stufe 7, Schritt 2), m = (ΣG + Σ φ ψ2 Q)/g, g = 10
#   a) wie t10a ohne Wichte, dafür LF 1 „G ständig“ mit Streckenlast 7,5 kN/m (global z) -> μ = 0,75 t/m wie t10a;
#      LF 2 Wind mit Streckenlast in x (liefert keine Masse)
#   b) Einfeldträger L = 5 m ohne Wichte (EI = 750000 kNm²), Einzellasten in Feldmitte: LF 1 G 100 kN -> 10 t,
#      LF 2 Nutzlast B 100 kN, φ = 0,5 -> 100·0,5·0,3/10 = 1,5 t, LF 3 Wind (Knotenlast in x, keine Masse),
#      LF 4 Nutzlast A ohne „liefert Masse“; m = 11,5 t, f1 = √(48 EI/L³ / m)/(2π)
#   c) wie t39a (Schichtenstab 4, ein Element) ohne Wichte, LF 1 G 4,5 kN/m -> 0,45 t/m wie t39a
#   d) wie b, Schnee bei Erdbeben nach DIN EN 1998-1/NA mit ψ2 = 0,5 (psi_norm DE), je Lastfall 100 kN: LF 1 G -> 10 t,
#      LF 2 S1 (Tabelle 0) -> 5 t, LF 3 S2 (Tabelle 0,2) mit φ = 0,8 -> 4 t, LF 4 S1 mit ψ2 = 0,1 von Hand -> 1 t; 20 t
#   e) wie d mit psi_norm EN (keine Schneeregel): 10 + 0 + 0,8·0,2·10 + 1 = 12,6 t
#   f) nur statisch, LF 1 Schnee S1, LF 2 Erdbeben: Hinweis zur Schneeregel unter der Lastfalltabelle im PDF
QS10_0 = list(QS10); QS10_0[8] = 0
m = M("t51a", nlf=2); m.d["version"] = 11; m.d["qswerte"] = [QS10_0]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 4
m.d["drehmasse"] = "false"
m.d["loadcases"] = [["Ausbau", "G", "", "", "", "", "true", ""], ["Wind", "W", "0.6", "0.2", "0", "", "false", ""]]
a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=16); st["name_querschnitt"] = "d"
m.streckenlast(st, 1, 1, 7.5, 7.5); m.streckenlast(st, 2, 3, 5.0, 5.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t51a_lastmassen_streckenlast.d2beam")
m = M("t51b", nlf=4); m.d["version"] = 11; m.d["qswerte"] = [QS10_0]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1
m.d["drehmasse"] = "false"; m.d["eig_solver"] = "0"; m.d["minMass"] = "1e-6"
m.d["loadcases"] = [["Ausbau", "G", "", "", "", "", "true", ""], ["Büro", "QB", "0.7", "0.5", "0.3", "", "true", "0.5"],
                    ["Wind", "W", "0.6", "0.2", "0", "", "false", ""], ["Wohnen", "QA", "0.7", "0.5", "0.3", "", "false", "1"]]
a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=2); st["name_querschnitt"] = "d"
m.einzellast(st, 1, 2.5, 100.0); m.einzellast(st, 2, 2.5, 100.0); m.einzellast(st, 4, 2.5, 100.0); m.knotenlast(b, 3, 10.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t51b_lastmassen_einzellast.d2beam")
for _name, _norm in (("t51d", "DE"), ("t51e", "EN")):
    m = M(_name, nlf=4); m.d["version"] = 11; m.d["qswerte"] = [QS10_0]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1
    m.d["drehmasse"] = "false"; m.d["eig_solver"] = "0"; m.d["minMass"] = "1e-6"; m.d["psi_norm"] = _norm
    m.d["loadcases"] = [["Ausbau", "G", "", "", "", "", "true", ""], ["Schnee", "S1", "0.5", "0.2", "0", "", "true", "1"],
                        ["Schnee hoch", "S2", "0.7", "0.5", "0.2", "", "true", "0.8"],
                        ["Schnee Hand", "S1", "0.5", "0.2", "0.1", "", "true", ""]]
    a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=2); st["name_querschnitt"] = "d"
    for _lf in (1, 2, 3, 4): m.einzellast(st, _lf, 2.5, 100.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
    m.save(_name + "_lastmassen_schnee_" + _norm.lower() + ".d2beam")
m = M("t51f", nlf=2); m.d["version"] = 11; m.d["qswerte"] = [QS10_0]; m.d["psi_norm"] = "DE"
m.d["loadcases"] = [["Schnee", "S1", "0.5", "0.2", "0", "", "true", "1"], ["Beben", "AE", "", "", "", "", "false", ""]]
a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=2); st["name_querschnitt"] = "d"
m.einzellast(st, 1, 2.5, 100.0); m.einzellast(st, 2, 2.5, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
m.save("t51f_schneehinweis_statisch.d2beam")
m, a, b, st = dyn_schicht("t51c", 7, 6.0, wichte=0)
m.d["version"] = max(m.d["version"], 11); m.d["loadcases"] = [["Ausbau", "G", "", "", "", "", "true", ""]]
m.streckenlast(st, 1, 1, 4.5, 4.5)
m.save("t51c_lastmassen_schichtenstab.d2beam")

# t52a: Faktor auf den Bauablauf getrennt nach Kategorie (Stufe 7, Schritt 3): wie t30h, LF 1 „G“ (B1, gelenkig:
#       M_B = 0, B = 60 kN), LF 2 Nutzlast B als Montagelast (B2, durchlaufend: M_B = -45, B = 75), LF 3 Nutzlast B.
#       Kombination 2 (Rechenliste K4) = Bauablauf mit γ_G = 1,35 / γ_Q = 1,5 ohne eigene Last: M_B = 1,5·(-45) = -67,5 kNm,
#       B = 1,35·60 + 1,5·75 = 193,5 kN; Kombination 3 (K5) = Bauablauf mit 1,35 für alles (wie t30h K5): M_B = -60,75, B = 182,25
m = M("t52a", nlf=3, kombis=[["G1", "1", "", ""], ["G2", "", "1", ""], ["Endsystem", "1", "1", ""], ["γG/γQ", "", "", ""],
                             ["1,35", "", "", ""]])
m.d["version"] = 11
m.d["loadcases"] = [["Eigengewicht", "G", "", "", "", "", "true", ""], ["Montage", "QB", "0.7", "0.5", "0.3", "", "true", "1"],
                    ["Nutzlast", "QB", "0.7", "0.5", "0.3", "", "true", "1"]]
A = m.knoten(0, 0); B = m.knoten(6, 0); C = m.knoten(12, 0)
s1 = m.stab(A, B); s2 = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 0))
m.lager(A, (1, 1, 0)); m.lager(B, (0, 1, 0)); m.lager(C, (0, 1, 0))
for _lf, _q in ((1, 10.0), (2, 10.0), (3, 5.0)):
    for _st in (s1, s2): m.streckenlast(_st, _lf, 0, _q, _q)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="2a"), knl(),
                         dict(knl(ausgang=2), faktor_bau=1.35, faktor_bau_q=1.5), dict(knl(ausgang=2), faktor_bau=1.35)]
m.save("t52a_bau_faktor_g_q.d2beam")

# t54a: Antwortspektren (Antwortspektrum Schritt 1, Dateiversion 12), Handrechnung:
#   DIN 4149:2005 Zone 3 (a_g = 0,8), Untergrund C-S (S = 0,75, T_B = 0,1, T_C = 0,5, T_D = 2,0), γ_I = 1,0, q = 1,0
#   (aus der Datei): S_d(0) = 0,8·0,75 = 0,6; S_d(0,05) = 0,6·(1 + 0,5·1,5) = 1,05; Plateau 0,8·0,75·2,5 = 1,5;
#   S_d(1) = 1,5·0,5/1 = 0,75; S_d(3) = 1,5·0,5·2/9 = 0,16667. Vertikal a_vg = 0,7·0,8 = 0,56, T_C = 0,2:
#   S_d(0) = 0,42; Plateau 1,05; S_d(1) = 1,05·0,2 = 0,21.
#   DIN 4149 Zone 2, B-T (S = 1,0, T_B = 0,1, T_C = 0,3), γ_I = 1,2, q = 1,5: Plateau 0,6·1,2·1,0·2,5/1,5 = 1,2;
#   S_d(0) = 0,72; S_d(0,6) = 1,2·0,3/0,6 = 0,6.
#   EN 1998-1 Typ 1, C (S = 1,15, T_B = 0,2, T_C = 0,6, T_D = 2,0), a_gR = 1,0, γ_I = 1,0, q = 1,5, β = 0,2:
#   S_d(0) = 1,15·2/3 = 0,76667; Plateau 1,15·2,5/1,5 = 1,91667; S_d(1) = 1,15; S_d(2) = 0,575;
#   S_d(4) = max(1,91667·0,6·2/16, 0,2) = 0,2 (Untergrenze β·a_g).
#   Wertetabelle in g mit Faktor 0,5 (Kopfzeile, Komma, Semikolon): S_d(0) = 0,1·9,81·0,5 = 0,4905;
#   S_d(0,6) = (0,25 − 0,15·0,5)·4,905 = 0,858375; S_d(2) = 0,4905 (außerhalb konstant).
GFZ_X = [0.02, 0.04, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.3, 1.5, 1.8, 2, 2.6, 3]
GFZ_84 = [0.6063, 0.792, 1.4905, 1.4081, 1.1298, 0.713, 0.4848, 0.3687, 0.2905, 0.2375, 0.1973, 0.1685, 0.1502, 0.1085, 0.0887, 0.0674, 0.0575, 0.0366, 0.029]
GFZ_MEAN = [0.409, 0.5412, 0.9924, 0.9616, 0.7749, 0.4998, 0.3516, 0.2628, 0.2069, 0.1651, 0.135, 0.1158, 0.1021, 0.0731, 0.0592, 0.0447, 0.0368, 0.0237, 0.019]
GFZ_MED = [0.3563, 0.4593, 0.8363, 0.8259, 0.6786, 0.4376, 0.3076, 0.2289, 0.1771, 0.1458, 0.1176, 0.1017, 0.0874, 0.0626, 0.0506, 0.0373, 0.0304, 0.0199, 0.0163]
_l = lambda v: ",".join(str(x) for x in v)
GFZ_CSV = ("location,Darmstadt, Wissenschaftsstadt\nlon,8.65\nlat,49.87\nreturnperiod,10% in 50a: RP=475a\n"
           "xvalues_spectralperiod," + _l(GFZ_X) + "\nyvalues_fractile84," + _l(GFZ_84[:10]) + "\n" + _l(GFZ_84[10:])
           + "\nyvalues_mean," + _l(GFZ_MEAN) + "\nyvalues_median," + _l(GFZ_MED) + "\n")
GFZ_JSON = json.dumps({"location": "Darmstadt, Wissenschaftsstadt", "lon": 8.65, "lat": 49.87, "returnperiod": "10% in 50a: RP=475a",
                       "xvalues": {"spectralperiod": GFZ_X}, "yvalues": {"fractile84": GFZ_84, "mean": GFZ_MEAN, "median": GFZ_MED},
                       "unit": {"xvalues": "s", "yvalues": "m/s/s"}})
VIER_P = {"ag": "1.2", "S": "1.2", "TB": "0.1", "TC": "0.4", "TD": "2.0", "beta0": "2.4", "q": "2", "beta": "0.2"}
m = M("t54a", nlf=1); m.d["version"] = 12
a = m.knoten(0, 0); b = m.knoten(4, 0); st = m.stab(a, b); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 10.0)
m.d["antwortspektrum"] = {"id": "DIN4149", "p": {"zone": "3", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.0"},
                          "quelle_text": "Handrechnung", "quelle_datum": "14.12.2026"}
m.d["apptest"] = {"spektrum": [
    {"r": "h", "T": [0, 0.05, 0.1, 0.5, 1, 3]}, {"r": "v", "T": [0, 0.1, 1]},
    {"id": "DIN4149", "p": {"zone": "2", "untergrund": "B-T", "gamma_I": "1.2", "q": "1.5"}, "r": "h", "T": [0, 0.2, 0.6]},
    {"id": "EN1998_1", "p": {"typ": "1", "baugrund": "C", "agR": "1.0", "gamma_I": "1.0", "q": "1.5", "beta": "0.2"},
     "r": "h", "T": [0, 0.4, 1, 2, 4]},
    # γ_I als freie Zahl (V4.20.3): γ_I = 1,1: Plateau 1,1·1,15·2,5/1,5 = 2,108333 bei T = 0,5
    {"id": "EN1998_1", "p": {"typ": "1", "baugrund": "C", "agR": "1.0", "gamma_I": "1.1", "q": "1.5", "beta": "0.2"}, "r": "h", "T": [0.5]},
    # Vier Äste, eigene Werte (V4.20.0): a_g = 1,2, S = 1,2, a_g S = 1,44, q = 2, β0 = 2,4: S_d(0) = 2/3·1,44 = 0,96,
    # S_d(0,05) = 1,44·(2/3 + 0,5·(1,2 − 2/3)) = 1,344, Plateau 1,44·1,2 = 1,728, S_d(1) = 1,728·0,4 = 0,6912,
    # S_d(2,2) = 1,728·0,4·2/2,2² = 0,285620, S_d(2,5) = 0,221184 < β a_g = 0,24
    {"id": "VIER_AESTE", "p": VIER_P, "r": "h", "T": [0, 0.05, 0.3, 1, 2.2, 2.5]},
    {"id": "GFZ_TABELLE", "p": {"tabelle": "T\tS\n0\t0,1\n0,2\t0,25\n1;0.1", "einheit": "g", "faktor": "0.5"},
     "r": "h", "T": [0, 0.6, 2]},
    # GFZ-Daten Darmstadt (D-EQHAZ16, 475 a) als Text/CSV (mit Zeilenumbruch in der Zahlenreihe) bzw. JSON:
    # mean S(0,1) = 0,9924, S(0,125) = (0,9924 + 0,9616)/2 = 0,977, 84 % S(0,1) = 1,4905; Einheit „g“ wird bei GFZ-Daten
    # übergangen (m/s²), Faktor 0,5: 0,4962; außerhalb konstant: S(5) = mean bei 3 s = 0,019
    {"id": "GFZ_TABELLE", "p": {"tabelle": GFZ_CSV, "einheit": "g", "faktor": "1", "fraktil": "mean"}, "r": "h", "T": [0.1, 0.125, 5]},
    {"id": "GFZ_TABELLE", "p": {"tabelle": GFZ_CSV, "einheit": "ms2", "faktor": "1", "fraktil": "fractile84"}, "r": "h", "T": [0.1]},
    {"id": "GFZ_TABELLE", "p": {"tabelle": GFZ_JSON, "einheit": "ms2", "faktor": "0.5", "fraktil": "mean"}, "r": "h", "T": [0.1]},
    # DIN EN 1998-1/NA:2023-11: S_aP,R = 0,99, C-S, II, q = 1,5: a_g = 0,396, S = 1,3, a_g S = 0,5148,
    # S_d(0) = 2/3·0,5148 = 0,3432, S_d(0,05) = 0,5148·(2/3 + 0,5·(2,5/1,5 − 2/3)) = 0,6006 (EN Gl. 3.13),
    # S_d(0,5) = 0,858, S_d(1) = 0,429, S_d(3) = 0,0953333 (wie Antwortspektrum.xlsm, Blatt „DIN EN 2020“);
    # q = 1: S(0,5) = 1,287; C-R mit S_aP,R = 1,5 bzw. 2,5, q = 1: Plateau 0,6·1,3·2,5 = 1,95 bzw. 1,0·1,15·2,5 = 2,875;
    # 975 Jahre (Tab. NA.E.1, C-S: T_C = 0,6): S_d(1) = 0,858·0,6 = 0,5148; γ_I = 1,4: Plateau 1,4·0,858 = 1,2012;
    # B, geologisch unbekannt, q = 1: S = 1,25 (B-R), T_C = 0,4 (B-S): S_d(1) = 0,396·1,25·2,5·0,4 = 0,495, mit 2 475 Jahren
    # T_C = 0,5 (B-S in NA.E.1): 0,61875;
    # vertikal (Tabelle NA.3, Bemessung nach EN 3.2.2.5(5) mit β0 = 2,5 und q = 1,5): 0,7·0,396·2,5/1,5 = 0,462 bei 0,1 s,
    # 0,462·0,2·1,2/1,4² = 0,0565714 bei 1,4 s (bis V3.7.17 elastisch 0,7·0,396·3,0 = 0,8316)
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.5"}, "r": "h", "T": [0, 0.05, 0.5, 1, 3]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.0"}, "r": "h", "T": [0.5]},
    {"id": "NA2023", "p": {"SaPR": "1.5", "wiederkehr": "475", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.0"}, "r": "h", "T": [0.2]},
    {"id": "NA2023", "p": {"SaPR": "2.5", "wiederkehr": "475", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.0"}, "r": "h", "T": [0.2]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.5"}, "r": "v", "T": [0.1, 1.4]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "975", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.5"}, "r": "h", "T": [1]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "C-S", "gamma_I": "1.4", "q": "1.5"}, "r": "h", "T": [0.3]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "2475", "untergrund": "B-?", "gamma_I": "1.0", "q": "1.0"}, "r": "h", "T": [1]},
    {"id": "NA2023", "p": {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "B-?", "gamma_I": "1.0", "q": "1.0"}, "r": "h", "T": [1]}]}
m.save("t54a_antwortspektrum.d2beam")

# t54b–e: Ersatzkraftverfahren in x (Antwortspektrum Schritt 2), Stützen masselos (EI = 48000), Handrechnung:
# t54b: Kragstütze h = 4 m, Kopfmasse 10 t: k = 3EI/h³ = 2250 kN/m, ω = 15 rad/s, T_1 = 0,41888 s; DIN 4149 Zone 3, C-S,
#       Plateau 0,1 … 0,5 s: S_d = 1,5 m/s², F_b = 1,5·10·1,0 = 15 kN als Knotenlast am Kopf (Lastfall 2 „E“);
#       Abschnitt im PDF.
# t54c: wie t54b, T_1 = 1,2 s von Hand, λ = 0,85: S_d = 1,5·0,5/1,2 = 0,625, F_b = 0,625·10·0,85 = 5,3125 kN;
#       Hinweis λ (T_1 > 2 T_C = 1,0 s).
# t54d: Stütze 2 × 3 m mit 20 t bei 3 m und 10 t bei 6 m (wie t28d, Knotenmassen an CAD-Knoten): T_1 = 0,844592 s,
#       Eigenform s = (0,327362; 1); DIN EN 1998-1/NA:2011 Zone 2, C-R (S = 1,5, T_C = 0,3), q = 1,5:
#       S_d = 0,6·1,5·2,5/1,5·0,3/T_1 = 0,532803, F_b = 15,98410 kN, F_1 = F_b·6,54724/16,54724 = 6,32449,
#       F_2 = F_b·10/16,54724 = 9,65961 kN.
# t54e: dieselbe Stütze als ein Stab mit zwei Teilen; 20 t bei 3 m aus einer Einzellast 200 kN (Lastfall G mit Masse, g = 10)
#       am Zwischenknoten, 10 t Kopfmasse; DIN 4149 Zone 1, A-R (T_C = 0,2): T_1 = 0,844592 > 4 T_C = 0,8 (Hinweis),
#       S_d = 1,0·0,2/T_1 = 0,236801, λ = 0,85 (Hinweis): F_b = 0,236801·30·0,85 = 6,038426 kN; linear mit der Höhe:
#       F_1 = F_b·60/120 = 3,019213 (Einzellast am Stab bei x = 3 m), F_2 = 3,019213 kN; statisch LF 2:
#       M_Fuß = 3,019213·3 + 3,019213·6 = 27,17292 kNm.
def as_spektrum(id, p, **e):
    d = {"aktiv": True, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 0}; d.update(e)
    return {"id": id, "p": p, "quelle_text": "", "quelle_datum": "", "ersatzkraft": d}
DIN_Z3_CS = {"zone": "3", "untergrund": "C-S", "gamma_I": "1.0", "q": "1.0"}
for _name, _e in (("t54b_ersatzkraft_einmassenschwinger", {}), ("t54c_ersatzkraft_T1_von_hand", {"T1_art": "hand", "T1": "1.2", "lambda": "0.85"})):
    m = M(_name[:4], nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
    m.d["antwortspektrum"] = as_spektrum("DIN4149", DIN_Z3_CS, **_e)
    m.d["apptest"] = {"pdf": True} if _name.startswith("t54b") else {"lastfall_e": True}   # t54b: PDF der Dynamik
    m.save(_name + ".d2beam")
# t54f: wie t54b, Lastfall 2 „E Ersatzkraft x“ (AE) gibt es schon mit einer alten Last 99 kN: wird ersetzt, nicht verdoppelt
m = M("t54f", nlf=2); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
m.d["loadcases"] = [["", "", "", "", "", "", "false", ""], ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""]]
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.knotenlast(b, 2, 99.0, 0.0)
m.d["antwortspektrum"] = as_spektrum("DIN4149", DIN_Z3_CS, lf=2)
m.d["apptest"] = {"lastfall_e": True}
m.save("t54f_ersatzkraft_lastfall_ersetzen.d2beam")
m = M("t54d", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); m.stab(a, c); m.stab(c, b); m.lager(a, (1, 1, 1))
knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("NA2011", {"zone": "2", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"})
m.d["apptest"] = {"lastfall_e": True}
m.save("t54d_ersatzkraft_eigenform_na2011.d2beam")
m = M("t54e", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
m.d["loadcases"] = [["Ausbau", "G", "", "", "", "", "true", ""]]
a = m.knoten(0, 0); b = m.knoten(0, -6); st = m.stab(a, b, nTeil=2); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
st["elast"].append({"seq": m.s(), "className": "TCAD_Einzellast", "lastfall": 1, "isActive": True, "isSelected": False,
                    "multiSelected": False, "typ": 1, "xe": 3.0, "Pz": 200.0, "Px": 0.0, "M": 0.0, "alpha": 0.0, "stabbezug": False})
m.d["antwortspektrum"] = as_spektrum("DIN4149", {"zone": "1", "untergrund": "A-R", "gamma_I": "1.0", "q": "1.0"},
                                     verteilung="linear", **{"lambda": "0.85"})
m.d["apptest"] = {"lastfall_e": True}
m.save("t54e_ersatzkraft_linear_zwischenknoten.d2beam")

# t54k–m: DIN EN 1998-1/NA:2023-11, Anhang NA.D (Spektrum NA2023, S_aP,R = 0,99 m/s², a_g = 0,396 m/s²):
# t54k: Kragstütze wie t54b (k = 2250 kN/m, 10 t), Gl. NA.D.1, T_1 = 2 √u (NA.D.2): u = 10·10/2250 = 0,044444 m (g = 10),
#       T_1 = 2·√0,044444 = 0,421637 s (Plateau, T_C = 0,5); C-S (S = 1,3), q = 2,0 (Hinweis q ≤ 1,5):
#       S_d = 0,396·1,3·2,5/2 = 0,6435, F_b = 6,435 kN; Torsion NA.D.4(1): F = 1,15·6,435 = 7,40025 kN.
# t54l: Stütze wie t54d (20 t bei 3 m, 10 t bei 6 m), Gl. NA.D.3, C-R (S = 1,5), γ_I = 1,2:
#       S_dmax = 0,99·1,5·1,2/1,5 = 1,188, F_b = 1,188·30 = 35,64 kN; linear (NA.D.5): z m = 60 / 60, F_1 = F_2 = 17,82 kN.
# t54m: wie t54b mit Gl. NA.D.3 und dem Spektrum DIN 4149: Fehler (S_aP,R fehlt), kein Lastfall E.
NA23 = {"SaPR": "0.99", "wiederkehr": "475", "untergrund": "C-S", "gamma_I": "1.0", "q": "2.0"}
m = M("t54k", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("NA2023", NA23, verfahren="na_d1", T1_art="u", torsion=True)
m.d["apptest"] = {"lastfall_e": True}
m.save("t54k_ersatzkraft_na_d1_u_torsion.d2beam")
m = M("t54l", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); m.stab(a, c); m.stab(c, b); m.lager(a, (1, 1, 1))
knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("NA2023", dict(NA23, untergrund="C-R", gamma_I="1.2", q="1.5"), verfahren="na_d3",
                                     verteilung="linear")
m.d["apptest"] = {"lastfall_e": True}
m.save("t54l_ersatzkraft_na_d3_linear.d2beam")
m = M("t54m", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("DIN4149", DIN_Z3_CS, verfahren="na_d3")
m.d["apptest"] = {"lastfall_e": True}
m.save("t54m_ersatzkraft_na_d3_falsches_spektrum.d2beam")

# t54g–j: multimodales Antwortspektrumverfahren in x (Schritt 3), Stütze wie t54d (2 × 3 m, 20 t bei 3 m, 10 t bei 6 m),
#   NA 2011 Zone 2, C-R, q = 1,5. Nachrechnung mit 2 Freiheitsgraden (Nachgiebigkeit des Kragarms, EI = 48000):
#   T = 0,844592 / 0,163964 s, S_d = 0,532801 / 1,5 m/s², M* = 22,54829 / 7,45171 t, ρ_12 = 0,0021994 (ξ = 5 %);
#   je Eigenform Fußschub V = 12,01376 / 11,17756 kN, Fußmoment 57,82214 / 17,21288 kNm, Moment bei 3 m
#   21,78085 / −16,31980 kNm, Kopfverschiebung 13,11862 / −0,37045 mm, bei 3 m 4,29454 / 0,56581 mm.
#   SRSS: V 16,40940, M_Fuß 60,32979, M_3 27,21656, u_Kopf 13,12385 mm, u_3 4,33165 mm;
#   CQC:  V 16,42739, M_Fuß 60,36606, M_3 27,18782, u_Kopf 13,12303 mm, u_3 4,33288 mm.
# t54g: CQC, ohne Grundzustand, PDF. t54h: SRSS, Grundzustand Kombination 1 = 1,5 · LF 1 (10 kN am Kopf): stat M_Fuß 90.
# t54i: nur 1 Eigenform (Hinweis < 90 %), CQC = Eigenform 1: M_Fuß 57,82214; Grundzustand LF 1 (stat 60); dazu das
#   Ersatzkraftverfahren (legt LF 2 an). t54j: zwei getrennte Kragstützen 4 m und 4,1 m mit je 10 t, SRSS: Hinweis
#   (T_2 > 0,9 T_1).
def as_modal(id, p, ersatz=None, **mm):
    d = {"aktiv": True, "ueberlagerung": "CQC", "xi": "5", "grund_art": "keiner", "grund_nr": 1}; d.update(mm)
    e = {"aktiv": False, "verteilung": "eigenform", "lambda": "1.0", "T1": "", "lf": 0}; e.update(ersatz or {})
    return {"id": id, "p": p, "quelle_text": "", "quelle_datum": "", "ersatzkraft": e, "multimodal": d}
NA_Z2_CR = {"zone": "2", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"}
for _name, _nlf, _kombis, _neigv, _mm, _ersatz, _at in (
        ("t54g_multimodal_cqc", 1, None, 2, {}, None, {"multimodal": True, "pdf": True}),
        ("t54h_multimodal_srss_kombination", 1, [["K1", "1.5"]], 2, {"ueberlagerung": "SRSS", "grund_art": "kombination", "grund_nr": 1}, None, {"multimodal": True}),
        ("t54i_multimodal_eine_eigenform", 1, None, 1, {"grund_art": "lastfall", "grund_nr": 1}, {"aktiv": True}, {"multimodal": True})):
    m = M(_name[:4], nlf=_nlf, kombis=_kombis); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = _neigv; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); m.stab(a, c); m.stab(c, b); m.lager(a, (1, 1, 1))
    knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6)
    if _name[:4] != "t54g": m.knotenlast(b, 1, 10.0, 0.0)
    m.d["antwortspektrum"] = as_modal("NA2011", NA_Z2_CR, _ersatz, **_mm)
    m.d["apptest"] = _at
    m.save(_name + ".d2beam")
m = M("t54j", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
c = m.knoten(3, 0); d = m.knoten(3, -4.1); m.stab(c, d); m.lager(c, (1, 1, 1)); knotenmasse(m, d, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_modal("NA2011", NA_Z2_CR, ueberlagerung="SRSS")
m.d["apptest"] = {"multimodal": True}
m.save("t54j_multimodal_srss_hinweis.d2beam")

# t54n: Berechnungsart „statisch + Erdbeben“ mit Th. II. O.: Kragstütze wie t54b (F_b = 15 kN), LF 1 = 500 kN Druck am Kopf
#   (ohne Masse), LF 2 „E“ (AE) noch leer, Kombination K1 = LF 1 + LF 2. Die erste Rechnung legt die Ersatzkraft an und
#   rechnet noch einmal; Th. II. O. (EI = 48000, schubstarr): ε = √(500/48000), M_Fuß = 15 · tan(4 ε)/ε = 63,57163 kNm.
#   Multimodal mit Grundzustand K1: Hinweis (Grundzustand nur bei Th. I. O. linear), gerechnet ohne.
m = M("t54n", th2=True, nlf=2, kombis=[["K1", "1", "1"]]); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
m.d["loadcases"] = [["Auflast", "G", "", "", "", "", "false", ""], ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""]]
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.knotenlast(b, 1, 0.0, 500.0)
m.d["antwortspektrum"] = as_modal("DIN4149", DIN_Z3_CS, {"aktiv": True, "lf": 2}, grund_art="kombination", grund_nr=1)
m.d["apptest"] = {"lastfall_e": True, "multimodal": True}
m.save("t54n_erdbeben_statisch_th2.d2beam")

# t54o/p: Grundzustand des multimodalen Verfahrens bei Th. II. O. bzw. nichtlinearen Materialeigenschaften (V3.7.23).
#   Kragstütze wie t54n (4 m, EI = 48000, 10 t am Kopf), LF 1 = 500 kN Druck + 10 kN horizontal am Kopf, K1 = LF 1.
#   E aus einer Eigenform linear: M_Fuß = F_b · 4 = 60 kNm (wie t54n). Grundzustand K1:
#   t54o Th. II. O.: M_Fuß = 10 · tan(4 ε)/ε = 42,38109 kNm (ε = √(500/48000)); t54p Th. I. O. nichtlinear: 40 kNm.
for _name, _th2, _nl in (("t54o_grundzustand_th2", True, False), ("t54p_grundzustand_nichtlinear", False, True)):
    m = M(_name[:4], th2=_th2, nlf=1, kombis=[["K1", "1"]]); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    if _nl: m.d["matprop_flag"] = "1"
    a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
    m.knotenlast(b, 1, 10.0, 500.0)
    m.d["antwortspektrum"] = as_modal("DIN4149", DIN_Z3_CS, grund_art="kombination", grund_nr=1)
    m.d["apptest"] = {"multimodal": True}
    m.save(_name + ".d2beam")

# t55a: „statisch + Erdbeben“ mit Bauablauf und Umhüllender ±E (Entwurf). Rahmen A(0,0)-B(0,-4)-C(6,-4)-D(6,0),
#   Füße eingespannt, alle EI = 48000. Riegel mit Gelenken an beiden Enden, B1: G1 = 20 kN/m auf den Riegel als
#   Einfeldträger, B2: Gelenke geschlossen, G2 = 10 kN/m. Massen aus G1 + G2 (18 t). DIN 4149 Zone 1, A-R, q = 1.
#   K1 = Ende B2 + E, K2 = Ende B2 − E, K3 = Ende B2 (Grundzustand des multimodalen Verfahrens); Umhüllende „Erdbeben“ = K1; K2.
m = M("t55a", nlf=3, kombis=[["B1 Rohbau", "1", "", ""], ["B2 Ausbau", "", "1", ""], ["G + E", "", "", "1"],
                             ["G - E", "", "", "-1"], ["G", "", "", ""]])
m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"
m.d["loadcases"] = [["G1 Rohbau", "G", "", "", "", "", "true", ""], ["G2 Ausbau", "G", "", "", "", "", "true", ""],
                    ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""]]
A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(6, -4); D = m.knoten(6, 0)
m.stab(A, B); m.stab(D, C); r = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 1))
m.lager(A, (1, 1, 1)); m.lager(D, (1, 1, 1))
m.streckenlast(r, 1, 0, 20.0, 20.0); m.streckenlast(r, 2, 0, 10.0, 10.0)
m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), gelenk_zu="3"), knl(ausgang=2), knl(ausgang=2), knl(ausgang=2)]
m.d["umhuellende"] = [["Erdbeben", "1; 2"]]
m.d["antwortspektrum"] = as_modal("DIN4149", {"zone": "1", "untergrund": "A-R", "gamma_I": "1.0", "q": "1.0"},
                                  {"aktiv": True, "lf": 3}, grund_art="kombination", grund_nr=3)
m.d["apptest"] = {"lastfall_e": True, "multimodal": True}
m.save("t55a_erdbeben_bauablauf_umhuellende.d2beam")
# t55b–d: wie t55a, Eigenwerte am System am Ende des Bauablaufs (V3.7.9):
#   b) Montageverband A–C (Fachwerkstab 4) in B1, in B2 ausgebaut: Eigenwerte, F_b und multimodal wie t55a
#      (bis V3.7.8 mit Verband: T_1 = 0,225 s, F_b = 15,98 kN)
#   c) Hilfslager in x an C (Knoten 3) in B1, in B2 entfernt: wie t55a
#   d) Lager in x an C erst in B2 gesetzt: im Endsystem starr, Eigenwerte und F_b aus nachrechnung/t55_nachrechnung.py
#   b) zusätzlich Grafik der Eigenform 1: der ausgebaute Verband bekommt keine Linie (V3.7.12)
#   Grundzustand ± E mit Bauablauf (V3.7.10): a) Kombination 3 (= Ende B2 ohne eigene Last), b) Ende von Bauphase 2,
#   c) Lastfall 1: Hinweis, gerechnet ohne (mit Bauablauf gibt es keine Ergebnisse je Lastfall)
for _name, _verband, _lager in (("t55b_erdbeben_bau_verband_ausgebaut", True, None),
                                ("t55c_erdbeben_bau_lager_entfernt", False, "aus"),
                                ("t55d_erdbeben_bau_lager_gesetzt", False, "ein")):
    m = M(_name[:4], nlf=3, kombis=[["B1 Rohbau", "1", "", ""], ["B2 Ausbau", "", "1", ""], ["G + E", "", "", "1"],
                                    ["G - E", "", "", "-1"], ["G", "", "", ""]])
    m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"
    m.d["loadcases"] = [["G1 Rohbau", "G", "", "", "", "", "true", ""], ["G2 Ausbau", "G", "", "", "", "", "true", ""],
                        ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""]]
    A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(6, -4); D = m.knoten(6, 0)
    m.stab(A, B); m.stab(D, C); r = m.stab(B, C, gelenk=(0, 0, 1, 0, 0, 1))
    if _verband:
        qs(m, "fw", 30000, 1.0, 10.0)
        v = m.stab(A, C); v["stabTyp"] = 1; v["name_querschnitt"] = "fw"
    m.lager(A, (1, 1, 1)); m.lager(D, (1, 1, 1))
    if _lager: m.lager(C, (1, 0, 0))
    m.streckenlast(r, 1, 0, 20.0, 20.0); m.streckenlast(r, 2, 0, 10.0, 10.0)
    b1 = bau(knl()); b2 = bau(knl(ausgang=1), gelenk_zu="3", aus="4" if _verband else "")
    if _lager == "aus": b2["lager_aus"] = "3"
    if _lager == "ein": b2["lager_ein"] = "3"
    m.d["kombination_nl"] = [b1, b2, knl(ausgang=2), knl(ausgang=2), knl(ausgang=2)]
    m.d["umhuellende"] = [["Erdbeben", "1; 2"]]
    m.d["antwortspektrum"] = as_modal("DIN4149", {"zone": "1", "untergrund": "A-R", "gamma_I": "1.0", "q": "1.0"},
                                      {"aktiv": True, "lf": 3},
                                      **({"grund_art": "bauablauf", "grund_nr": 2} if _verband else
                                         {"grund_art": "lastfall", "grund_nr": 1} if _lager == "aus" else {"grund_art": "keiner"}))
    m.d["apptest"] = {"lastfall_e": True, "multimodal": True, **({"eigenform_grafik": [1]} if _verband else {})}
    m.save(_name + ".d2beam")

# t56a–c: Verschiebungen d_s = q_d · d_e (EN 4.3.4) und Stockwerksverschiebung (EN 4.4.3.2), Stütze wie t54g
#   (2 × 3 m, 20 t bei 3 m, 10 t bei 6 m, NA 2011 Zone 2 C-R, q = 1,5), nachrechnung/t56_nachrechnung.py:
#   a) CQC und Ersatzkraft (linear, T_1 aus Eigenform 1), Ebenen automatisch, q_d = q = 1,5, ν = 0,5, α = 0,005.
#      multimodal: d_e = 4,332882 / 13,123034 mm; d_r = 6,499323 / 13,307350 mm (je Eigenform gebildet, nicht
#      1,5 · (13,12 − 4,33) = 13,18); Ersatzkraft: d_e = 5,244764 / 15,734292 mm, d_r = 7,867146 / 15,734292 mm.
#   b) SRSS, Ebene nur „-6“ (Fußpunkt kommt dazu), q_d = 3 (Grenze elastisches Spektrum aus, sie gäbe 1,5 d_e), ν = 1: d_r = 39,371545 mm, d_r ν / h = 0,0065619 > 0,005
#   ν ohne Eingabe nach Norm (V3.7.14): a) NA:2011-01 legt keinen Wert fest, EN-Empfehlung 0,5 (γ_I = 1,0) mit Hinweis;
#   c) NA:2023-11 (q = 2,0): ν = 0,4 und Hinweis, dass der Nachweis für Kategorie I bis III entfällt
#   θ = P_tot d_r / (V_tot h) (V3.7.15): a) multimodal 0,0395639 / 0,0489460 (V_tot = 16,427386 / 9,062607 kN),
#   Ersatzkraft 0,0492187 / 0,0656250 (V_tot = F_b bzw. F_2, P_tot = 300 / 100 kN); b) 0,1199665 → Faktor 1/(1 − θ)
#   Faktor 1/(1 − θ_max) automatisch (V3.7.16): b) multimodal × 1,1363203 (E(ΣA_x) = 18,646332 kN, E(M_Fuß) = 68,553962);
#   d) Ersatzkraft, Ebene -6, q_d = 3: θ = 0,1476563, Lastfall E F_i = 7,992021 × 1,1732356 = 9,376524 kN;
#   e) wie d, Faktor im Dialog abgeschaltet: F_i = 7,992021 kN
#   Begrenzungen EN 4.3.4 (V3.7.17): f) EN Typ 1, C, q = 6, Massen × 4: T_1 = 1,689 s, S_d = β a_g = 0,2,
#      S_e/S_d = 5,106 < q: d_s auf den elastischen Wert begrenzt (multimodal Ebene 6: 100,609927 statt 118,213316 mm,
#      Ersatzkraft 120,629573 statt 141,75 mm); h) wie f ohne Begrenzung; g) NA 2011 C-R, q = 1,5, Massen / 10:
#      T_1 = 0,267 s < T_C = 0,3 s, q_d = 1 + 0,5 · 0,3/T_1 = 1,5616220 (Anhang B), Grenze 3-fach greift nicht
for _name, _mm, _ersatz, _vs in (
        ("t56a_stockwerk_cqc_ersatzkraft", {}, {"aktiv": True, "verteilung": "linear"}, None),
        ("t56b_stockwerk_srss_ebene", {"ueberlagerung": "SRSS"}, None, {"qd": "3", "nu": "1", "grenze": "0.005", "ebenen": "-6", "elastisch": False}),
        ("t56c_stockwerk_na2023_nu", {}, None, None),
        ("t56d_theta_faktor_ersatzkraft", {}, {"aktiv": True, "verteilung": "linear"}, {"qd": "3", "nu": "1", "grenze": "0.005", "ebenen": "-6", "elastisch": False}),
        ("t56e_theta_faktor_aus", {}, {"aktiv": True, "verteilung": "linear"},
         {"qd": "3", "nu": "1", "grenze": "0.005", "ebenen": "-6", "elastisch": False, "theta_faktor": False}),
        ("t56f_ds_elastisch_begrenzt", {}, {"aktiv": True, "verteilung": "linear"}, {"qd": "", "nu": "", "grenze": "0.005", "ebenen": ""}),
        ("t56g_qd_anhang_b", {}, {"aktiv": True, "verteilung": "linear"}, {"qd": "", "nu": "", "grenze": "0.005", "ebenen": "", "qd_b": True}),
        ("t56h_ds_ohne_begrenzung", {}, {"aktiv": True, "verteilung": "linear"},
         {"qd": "", "nu": "", "grenze": "0.005", "ebenen": "", "elastisch": False})):
    m = M(_name[:4], nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); m.stab(a, c); m.stab(c, b); m.lager(a, (1, 1, 1))
    _mf = 4.0 if _name[:4] in ("t56f", "t56h") else 0.1 if _name[:4] == "t56g" else 1.0
    knotenmasse(m, c, 20.0 * _mf, 1.0e-6); knotenmasse(m, b, 10.0 * _mf, 1.0e-6)
    m.knotenlast(b, 1, 10.0, 0.0)
    m.d["antwortspektrum"] = (as_modal("NA2023", NA23, _ersatz, **_mm) if _name.startswith("t56c")
                              else as_modal("EN1998_1", {"typ": "1", "baugrund": "C", "agR": "1.0", "gamma_I": "1.0", "q": "6", "beta": "0.2"},
                                            _ersatz, **_mm) if _name[:4] in ("t56f", "t56h")
                              else as_modal("NA2011", NA_Z2_CR, _ersatz, **_mm))
    if _vs: m.d["antwortspektrum"]["verschiebung"] = _vs
    m.d["apptest"] = {"multimodal": True, "stockwerk": True, **({"lastfall_e": True} if _ersatz else {})}
    m.save(_name + ".d2beam")

# t57a–c: Vertikalkomponente des multimodalen Verfahrens und Kombination der Richtungen (EN 3.2.2.3, 3.2.2.5(5),
#   4.3.3.5), Kragträger auf Stütze: A(0,0) eingespannt, C(0,-3) 20 t, D(4,-3) 5 t, EI = 48000, EA = 3,6e6, 4 Eigenformen,
#   CQC; Sollwerte aus nachrechnung/t57_nachrechnung.py:
#   a) NA:2011 Zone 3, C-R, q = 1,5, q_v = 1,0, max(E_x + 0,3 E_z; 0,3 E_x + E_z)
#   b) wie a, q_v = 1,5, Richtungen mit SRSS
#   c) DIN 4149 Zone 2, C-R (vertikal S = 1,5, a_vg = 0,7 a_g), q = 1,5, q_v = 1,0, Gl. 4.20–4.22
for _name, _id, _p, _qv, _komb in (
        ("t57a_vertikal_na2011_30", "NA2011", {"zone": "3", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"}, "1.0", "30"),
        ("t57b_vertikal_srss", "NA2011", {"zone": "3", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"}, "1.5", "SRSS"),
        ("t57c_vertikal_din4149", "DIN4149", {"zone": "2", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"}, "1.0", "30")):
    m = M(_name[:4], nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); c = m.knoten(0, -3); d = m.knoten(4, -3); m.stab(a, c); m.stab(c, d); m.lager(a, (1, 1, 1))
    knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, d, 5.0, 1.0e-6)
    m.knotenlast(d, 1, 0.0, 10.0)
    m.d["antwortspektrum"] = as_modal(_id, _p, None, vertikal=True, qv=_qv, kombination=_komb)
    m.d["apptest"] = {"multimodal": True}
    m.save(_name + ".d2beam")

# t58a/b: Strang (src/pages/strang.ts) für die Stabvorverformung: gelenkige Stütze L = 5 m wie t6, Druck 1000 kN,
#   Parabel mit Stich 20 mm über den ganzen Strang. Der Strang besteht aus mehreren Stäben, ein Stab ist umgekehrt
#   gezeichnet (lokales z andersherum); jedes Stück ist als Stabvorverformung mit drei Ordinaten (eingabeart 1)
#   eingegeben, so wie strang_vorverformung sie erzeugt (Ordinate = Richtung · Parabel an Anfang/Mitte/Ende).
#   Zwilling: ein Stab mit derselben Parabel und gleicher Elementteilung (Elemente 0,25 m). Soll: gleiche Ergebnisse.
#   a) waagerecht, Stäbe 0–1,5, 3,5→1,5 (umgekehrt), 3,5–5; b) senkrecht (z nach unten), Stäbe 0→−2, −5→−2 (umgekehrt)
def strang_stuetze(name, knoten, staebe, teil, zwilling=False):
    """knoten: [(x, z)], staebe: [(i, j)] von Knoten i nach j; Strang von knoten[0] nach knoten[-1]"""
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]])
    idx = [m.knoten(x, z) for x, z in knoten]
    x0, z0 = knoten[0]; x1, z1 = knoten[-1]; L = ((x1 - x0) ** 2 + (z1 - z0) ** 2) ** 0.5
    ex, ez = (x1 - x0) / L, (z1 - z0) / L
    s = lambda k: (knoten[k][0] - x0) * ex + (knoten[k][1] - z0) * ez
    w = lambda t: 4 * 20.0 * t / L * (1 - t / L)
    if zwilling:
        st = m.stab(idx[0], idx[-1], nTeil=sum(teil)); m.vorverformung(st, 1, 0.0, 20.0, 0.0)
    else:
        for (i, j), n in zip(staebe, teil):
            st = m.stab(idx[i], idx[j], nTeil=n)
            r = 1 if s(j) > s(i) else -1
            m.vorverformung(st, 1, r * w(s(i)), r * w((s(i) + s(j)) / 2), r * w(s(j)), eingabeart=1)
    m.lager(idx[0], (1, 1, 0)); m.lager(idx[-1], (0, 1, 0) if ez == 0 else (1, 0, 0))
    m.knotenlast(idx[-1], 1, -1000.0 * ex, -1000.0 * ez)
    return m

_K = [(0, 0), (1.5, 0), (3.5, 0), (5, 0)]
strang_stuetze("t58a", _K, [(0, 1), (2, 1), (2, 3)], [6, 8, 6]).save("t58a_strang_vorverformung.d2beam")
strang_stuetze("t58a", [_K[0], _K[3]], None, [6, 8, 6], zwilling=True).save("t58a_strang_vorverformung_zwilling.d2beam")
# c) wie a, aber ohne Stabvorverformungen in der Datei: der Runner legt den Strang über die Bedienung an
#   (Selektion, „Selektierte Stäbe editieren“, Option 5, Dialog Elementlast mit Stich 20 mm); Zwilling wie a
m = strang_stuetze("t58c", _K, [(0, 1), (2, 1), (2, 3)], [6, 8, 6])
for e in m.d["elements"]:
    if "elast" in e: e["elast"] = [l for l in e["elast"] if l.get("typ") != 5]
m.d["apptest"] = {"strang": {"staebe": [0, 1, 2], "lf": 1, "w0a": 0, "w0m": 20, "w0e": 0, "eingabeart": 0}}
m.save("t58c_strang_bedienung.d2beam")
_K = [(0, 0), (0, -2), (0, -5)]
strang_stuetze("t58b", _K, [(0, 1), (2, 1)], [8, 12]).save("t58b_strang_senkrecht.d2beam")
strang_stuetze("t58b", [_K[0], _K[2]], None, [8, 12], zwilling=True).save("t58b_strang_senkrecht_zwilling.d2beam")

# t59: Vorspannung beim Schichtenstab (Stufe P1, sofortiger Verbund; src/pages/spannglied.ts), Rechteck 30/60,
#   Ec = 33000, ohne Betonstahl und Eigengewicht, Spannstahlsatz 10 cm², E_p = 195000, σ_p0 = 1000 MN/m² (LF 1).
#   Sollwerte in pruefen.py aus dem Querschnitt unabhängig gelöst (ideelle Werte, Gleichgewicht der Vordehnung)
#   a) Einfeldträger 10 m, gerades Spannglied 20 cm unter der Schwerachse: N = M = 0, σ_c oben/unten, σ_p, Stich, u
#   b) wie a mit Parabel (Mitte z̄ = 50 cm, Enden 30 cm): Stich aus ∫ M̄ κ dx
#   c) Zweifeldträger 2 × 10 m, ein Spannglied über beide Stäbe (Strang, Hoch- und Tiefpunkte, Wendepunkte):
#      Zwangmoment über der Stütze aus δ10 + X δ11 = 0
#   d) Spannschloss δ_s = 5 mm im beidseitig festgehaltenen Schichtenstab: N = EA δ_s / L, σ überall gleich
#   e) wie a mit Kombinationen K1 = 1,0 · LF 1, K2 = 0,9 · LF 1 (Faktor auf die Vordehnung)
SPANN = {"name": "Litze", "art": "spann", "sorte": "St 1660/1860 Litze", "norm": "DE", "Es": 195000,
         "stahl_nl": {"name": "St 1660/1860 Litze", "fyk": 1600, "k": 1860 / 1600, "eps_uk": 35, "Es": 195000},
         "lagen": [{"n": None, "d": None, "As": 10, "z": 0, "bezug": "o"}]}
def spann_modell(name, punkte, L=10.0, kombis=None, nlf=1):
    m = schicht_modell(name, 6, wichte=0, kombis=kombis, nlf=nlf)
    m.d["bewehrungssaetze"].append(dict(SPANN))
    m.d["spannglieder"] = [{"name": "SG1", "satz": "Litze", "xa": 0.0, "za": 0.0, "xe": L, "ze": 0.0, "bezug": "o",
                            "punkte": [{"s": s_, "z": z_, "waagerecht": w_, "w": a_} for s_, z_, w_, a_ in punkte],
                            "lpt_a": 0.0, "lpt_e": 0.0}]
    return m
def vorspannung(m, st, lf, sigma, sg=""):
    st["elast"].append({"seq": m.s(), "className": "TCAD_Vorspannung", "lastfall": lf, "isActive": True,
                        "isSelected": False, "multiSelected": False, "typ": 3, "sigmaV": sigma, "spannglied": sg})
for _n, _p, _k in (("t59a_spann_gerade", [(0, 50, False, 0.5), (10, 50, False, 0.5)], None),
                   ("t59b_spann_parabel", [(0, 30, False, 0.5), (5, 50, True, 0.5), (10, 30, False, 0.5)], None),
                   ("t59e_spann_kombination", [(0, 50, False, 0.5), (10, 50, False, 0.5)], [["K1", "1.0"], ["K2", "0.9"]])):
    m = spann_modell(_n, _p, kombis=_k)
    a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"sp": [[5, 0.0], [5, 1.0]]}
    m.save(_n + ".d2beam")
m = spann_modell("t59c", [(0, 30, False, 0.5), (4, 50, True, 0.8), (10, 15, True, 0.2), (16, 50, True, 0.5), (20, 30, False, 0.5)], L=20.0)
a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.lager(c, (0, 1, 0))
m.save("t59c_spann_zweifeld.d2beam")
m = schicht_modell("t59d", 6, wichte=0)
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=4); m.schicht(st)
st["elast"].append({"seq": m.s(), "className": "TCAD_Spannschloss", "lastfall": 1, "isActive": True, "isSelected": False,
                    "multiSelected": False, "typ": 4, "ds": 5.0})
m.lager(a, (1, 1, 0)); m.lager(b, (1, 1, 0)); m.d["apptest"] = {"sp": [[1, 0.5], [3, 1.0]]}
m.save("t59d_spann_spannschloss.d2beam")
#   h) Spannglied über die Bedienung (Option 6, Vorbelegung des Dialogs: Enden h/2 = 30 cm frei, Mitte h − 10 = 50 cm
#      Tiefpunkt) auf zwei Stäben 2 × 5 m, Einfeldträger; Zwilling mit demselben Spannglied in der Datei (wie b)
for _n, _ui in (("t59h_spann_bedienung", True), ("t59h_spann_bedienung_zwilling", False)):
    m = spann_modell(_n, [(0, 30, False, 0.5), (5, 50, True, 0.5), (10, 30, False, 0.5)])
    if _ui: m.d["spannglieder"] = []
    a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
    for i, j in ((a, b), (b, c)):
        st = m.stab(i, j, nTeil=5); m.schicht(st); vorspannung(m, st, 1, 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0))
    if _ui: m.d["apptest"] = {"spannglied": {"staebe": [0, 1]}}
    m.save(_n + ".d2beam")
#   i) Meldungen: Stab 1 läuft gegen das Spannglied (abgewiesen), Stab 2 liegt außerhalb des Spannglieds und hat eine
#      Vorspannung (abgewiesen: beim Schichtenstab nur über ein Spannglied)
m = spann_modell("t59i_spann_meldungen", [(0, 30, False, 0.5), (5, 50, True, 0.5), (10, 30, False, 0.5)])
a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(15, 0)
st = m.stab(b, a, nTeil=2); m.schicht(st); vorspannung(m, st, 1, 1000.0)
st = m.stab(b, c, nTeil=2); m.schicht(st); vorspannung(m, st, 1, 1000.0)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.save("t59i_spann_meldungen.d2beam")
#   f) wie a, nichtlinear: Beton linear ohne Zug (Klasse frei), Spannstahl bilinear (bleibt elastisch), K1 = Vorspannung
#      + q = 40 kN/m (M = 500 kNm in Feldmitte, gerissen); Querschnitt in pruefen.py mit Druckzone gelöst.
#      Weg (a) und gemischt (b)
for _n, _f in (("t59f_spann_nl_weg", "weg"), ("t59g_spann_nl_gemischt", "gemischt")):
    m = spann_modell(_n, [(0, 50, False, 0.5), (10, 50, False, 0.5)], kombis=[["K1", "1", "1"]], nlf=2)
    m.d["matprop_flag"] = "1"
    a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0)
    m.streckenlast(st, 2, 1, 40.0, 40.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"sp": [[5, 1.0]], "schicht_formulierung": _f}
    m.save(_n + ".d2beam")

# t60: Biegestab d2beam mit Bewehrung und Spannglied, ideelle Querschnittswerte (ideell.ts). Rechteck 30/60, E = 33000,
#   schubstarr (d: mit Schub), Bewehrung „unten“ 10 cm² bei z̄ = 55 cm, Spannglied A_p = 10 cm², σ_p0 = 1000 N/mm²
#   a) gerade z̄ = 50 cm, Einfeldträger 10 m (mit K1 = 1,0 und K2 = 0,9 · LF 1)
#   b) Parabel 30 → 50 → 30 cm, nTeil = 1 (Teilelemente 0–5, 5–10 m)
#   c) Zweifeldträger 2 × 10 m, Strang wie t59c, nTeil = 1; d) wie c mit Schubverformung (Schubfaktor 0,833)
#   e) gerade, Übertragungslänge 2 m an beiden Enden
#   f) Th. II. O. mit Spannglied-Vorspannung (K1 = LF 1, ohne äußere Druckkraft: wie Th. I. O.); g) wie b mit „Materialeigenschaften nichtlinear“ (K1 = LF 1)
QS_R = ["R", "mat-1", 33000, 540000, 1800, 60, 30, 1, 0, 0, 0.3, 30, 1e-05, 0, 0, 0, 0, 0, 1]
def ideell_modell(name, punkte, L=10.0, kombis=None, nlf=1, schub=0.0, lpt=0.0, th2=False):
    m = M(name, kombis=kombis, nlf=nlf, th2=th2)
    m.d["version"] = 9
    q = list(QS_R); q[9] = schub
    m.d["qswerte"] = [q]
    m.d["bewehrungssaetze"] = [{"name": "unten", "sorte": "", "Es": 200000, "lagen": [{"n": None, "d": None, "As": 10, "z": 5, "bezug": "u"}]},
                               dict(SPANN)]
    m.d["spannglieder"] = [{"name": "SG1", "satz": "Litze", "xa": 0.0, "za": 0.0, "xe": L, "ze": 0.0, "bezug": "o",
                            "punkte": [{"s": s_, "z": z_, "waagerecht": w_, "w": a_} for s_, z_, w_, a_ in punkte],
                            "lpt_a": lpt, "lpt_e": lpt}]
    m.ideell = lambda st: st.update({"name_querschnitt": "R", "bewehrung": [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False,
                                     "verankert_a": False, "verankert_e": False}]})
    return m
_PG = [(0, 50, False, 0.5), (10, 50, False, 0.5)]
_PP = [(0, 30, False, 0.5), (5, 50, True, 0.5), (10, 30, False, 0.5)]
for _n, _p, _k, _nt, _lpt, _th2, _nl in (("t60a_ideell_gerade", _PG, [["K1", "1.0"], ["K2", "0.9"]], 10, 0.0, False, False),
                                        ("t60b_ideell_parabel", _PP, None, 1, 0.0, False, False),
                                        ("t60e_ideell_uebertragung", _PG, None, 1, 2.0, False, False),
                                        ("t60f_ideell_th2", _PG, [["K1", "1.0"]], 1, 0.0, True, False),
                                        ("t60g_ideell_parabel_nl", _PP, [["K1", "1.0"]], 1, 0.0, False, True)):
    m = ideell_modell(_n, _p, kombis=_k, lpt=_lpt, th2=_th2)
    if _nl: m.d["matprop_flag"] = "1"
    a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=_nt); m.ideell(st); vorspannung(m, st, 1, 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    if _n == "t60e_ideell_uebertragung": m.d["apptest"] = {"pdf": True}     # Tabelle Spannglieder im PDF
    m.save(_n + ".d2beam")
for _n, _schub in (("t60c_ideell_zweifeld", 0.0), ("t60d_ideell_zweifeld_schub", 0.833)):
    m = ideell_modell(_n, [(0, 30, False, 0.5), (4, 50, True, 0.8), (10, 15, True, 0.2), (16, 50, True, 0.5), (20, 30, False, 0.5)],
                      L=20.0, schub=_schub)
    a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
    for i, j in ((a, b), (b, c)):
        st = m.stab(i, j, nTeil=1); m.ideell(st); vorspannung(m, st, 1, 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.lager(c, (0, 1, 0))
    m.save(_n + ".d2beam")

#   h) Spannglied über die Bedienung auf zwei Biegestäben 2 × 5 m (Vorbelegung des Dialogs mit h = 60 cm aus dem
#      Querschnitt: Enden 30 cm frei, Mitte 50 cm Tiefpunkt), Einfeldträger: w(L/2) wie b
m = ideell_modell("t60h_ideell_bedienung", _PP)
m.d["spannglieder"] = []
a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=1); m.ideell(st); vorspannung(m, st, 1, 1000.0)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.d["apptest"] = {"spannglied": {"staebe": [0, 1]}}
m.save("t60h_ideell_bedienung.d2beam")

#   i) Reihenfolge der Elementlasten: Vorspannung vor zwei Streckenlasten auf einem Stab mit zwei Teilelementen
#      (eload muss nach der Art geordnet sein, sonst „Lastart muss zwischen 0 und 4 sein“; Fehler seit der Elementteilung)
m = M("t60i", nlf=3, kombis=[["K1", "1", "1", "1"]])
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=2)
vorspannung(m, st, 1, 10.0); m.streckenlast(st, 2, 0, 10.0, 10.0); m.streckenlast(st, 3, 0, 6.0, 6.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.save("t60i_elementlasten_reihenfolge.d2beam")

# t61: Eigenfrequenzen und Zeitverlauf mit K − K_G (Normalkraft nur Druck). Kragstütze L = 4 m (masselos, EI = 48000)
#      mit Kopfmasse 10 t, Lf 1: Druck P am Kopf, Lf 2: H = 10 kN (Form für das Ausschwingen, 10 mm, ξ = 0):
#      u(t) = 10 cos(ω t).
#   a) N aus Lf 1 (P = 1000), P-Δ: k = 3EI/L³ − P/L = 2250 − 250 = 2000 kN/m, ω = 14,1421, f = 2,2508 Hz;
#      Zeitverlauf ohne Ausgangszustand nimmt dieselbe Steifigkeit
#   b) N aus Kombination 1,5 × Lf 1 (P = 1500), K_G des Biegestabs (ein Element, kubisch): k = 1799,52, ω = 13,4146
#   c) Zeitverlauf mit Ausgangszustand Lf 1 und Auswahl Kombination 1: es gilt N des Ausgangszustands (wie a)
#   d) P = 10000 kN über P_cr = 3EI/L² = 9000 kN (P-Δ: k = 2250 − 2500 < 0): Meldung „instabil“
def t61(name, P, N_art, N_nr, pdelta, ausgang="keiner"):
    m = M(name, nlf=2, kombis=[["K1", "1.5", ""]]); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    m.d["P_delta"] = "true" if pdelta else "false"
    a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6)
    m.knotenlast(b, 1, 0.0, P); m.knotenlast(b, 2, 10.0, 0.0)
    m.d["dyn_N_art"] = N_art; m.d["dyn_N_nr"] = N_nr
    m.d["zeitverlauf"] = zv(anfang_lf=2, anfang_knoten="2", anfang_richtung=0, anfang_wert=10.0, xi=0.0, dt=0.01,
                            dauer=1.0, tabelle_k=10, kontrollknoten="2", kontroll_richtung=0, ausgang_art=ausgang, ausgang_nr=1)
    m.save(name + ".d2beam")
t61("t61a_dyn_kg_pdelta", 1000.0, "lastfall", 1, True)
t61("t61b_dyn_kg_kombination", 1000.0, "kombination", 1, False)
t61("t61c_dyn_kg_ausgangszustand", 1000.0, "kombination", 1, True, ausgang="lastfall")
t61("t61d_dyn_kg_instabil", 10000.0, "lastfall", 1, True)
# t61e/f: FNA mit P-Δ: Kragstütze wie a), am Fuß Federgelenk c = 1e5 kNm/rad, elastisch-plastisch M_y = ±40 kNm,
#         P = 200 kN (P-Δ), Halbsinus 3 m/s² in x, t_d = 0,2 s; e) N aus Lf 1 ohne Ausgangszustand, f) Ausgangszustand
#         Kombination 1 (= Lf 1, nichtlinear über nonlinear()) mit derselben Normalkraft; Sollwerte aus
#         nachrechnung/t61_nachrechnung.py (ohne P-Δ wie t29a min −47,76 mm, hier −54,48 mm)
for _name, _ausgang in (("t61e_fna_kg", "keiner"), ("t61f_fna_kg_ausgangszustand", "kombination")):
    m = M(_name, nlf=1, kombis=[["K1", "1"]]); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    m.d["matprop_flag"] = "1"; m.d["P_delta"] = "true"
    m.federkennlinie("Fuss", "M", 1.0e5, 40.0, -40.0)
    a = m.knoten(0, 0); b = m.knoten(0, -4)
    m.stab(a, b, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None)); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6); m.knotenlast(b, 1, 0.0, 200.0)
    m.d["dyn_N_art"] = "lastfall" if _ausgang == "keiner" else "kombination"; m.d["dyn_N_nr"] = 1
    m.d["zeitverlauf"] = zv(boden="generator", boden_richtung=0,
        boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dt=0.005, dauer=2.0,
        tabelle_k=20, kontrollknoten="2", kontroll_richtung=0, ausgang_art=_ausgang, ausgang_nr=1)
    m.save(_name + ".d2beam")

# t62: Spannglied ohne Verbund (Stufe P3a, spannglieder_ohne_verbund_rechnen in rechnen.ts), linear Th. I. O.
#   LF 1 Vorspannung σ_p0 = 1000 (ΔP = 0), LF 2 q = 10 kN/m, LF 3 Einzellast 50 kN bei x = 3 m, LF 4 Tu = 20 K
#   a) Biegestab (Rechteck 30/60 mit Betonstahl wie t60), gerade; b) Schichtenstab wie t59b, Parabel
#   c) Zweifeldträger 2 × 10 m, Biegestab mit Schub, Strang wie t60d; q nur im ersten Feld
#   d) zwei Spannglieder (z̄ = 50 cm und 20 cm), nur SG1 vorgespannt; e) wie a über die Bedienung (Parabel)
#   f) Zwilling zu a ohne Spannglied: Fachwerkstab (A = 10 cm², E = 195000) an starren Hebeln, LF 2 und LF 3
#   g–k) Meldungen: Biegestab nach Th. II. O. und nichtlinear, ungleiche Vorspannung, Lücke, Dynamik
def temperaturlast(m, st, lf, To, Tu):
    st["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": lf, "isActive": True, "isSelected": False,
                        "multiSelected": False, "typ": 2, "To": To, "Tu": Tu})
def ohne(m):
    for g in m.d["spannglieder"]: g["verbund"] = "ohne"
    return m
def lasten62(m, st):
    m.streckenlast(st, 2, 1, 10.0, 10.0); m.einzellast(st, 3, 3.0, 50.0); temperaturlast(m, st, 4, 0.0, 20.0)
_K62 = [["K1", "1", "1", "1", "0"], ["K2", "0.9", "2", "0", "0"]]
m = ohne(ideell_modell("t62a", _PG, kombis=_K62, nlf=4))
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.ideell(st); vorspannung(m, st, 1, 1000.0); lasten62(m, st)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}; m.save("t62a_ohne_verbund_gerade.d2beam")
m = ohne(spann_modell("t62b", _PP, kombis=_K62, nlf=4))
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0); lasten62(m, st)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t62b_ohne_verbund_parabel_schicht.d2beam")
m = ohne(ideell_modell("t62c", [(0, 30, False, 0.5), (4, 50, True, 0.8), (10, 15, True, 0.2), (16, 50, True, 0.5), (20, 30, False, 0.5)],
                       L=20.0, schub=0.833, nlf=2))
a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=1); m.ideell(st); vorspannung(m, st, 1, 1000.0)
    if i == a: m.streckenlast(st, 2, 1, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.lager(c, (0, 1, 0)); m.save("t62c_ohne_verbund_zweifeld.d2beam")
m = ideell_modell("t62d", _PG, nlf=2)
_g2 = json.loads(json.dumps(m.d["spannglieder"][0])); _g2["name"] = "SG2"
for _p in _g2["punkte"]: _p["z"] = 20
m.d["spannglieder"].append(_g2); ohne(m)
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=1); m.ideell(st); vorspannung(m, st, 1, 1000.0, "SG1")
m.streckenlast(st, 2, 1, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t62d_ohne_verbund_zwei.d2beam")
m = ideell_modell("t62e", _PP, nlf=2); m.d["spannglieder"] = []
a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=1); m.ideell(st); vorspannung(m, st, 1, 1000.0); m.streckenlast(st, 2, 1, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.d["apptest"] = {"spannglied": {"staebe": [0, 1], "verbund": "ohne"}}
m.save("t62e_ohne_verbund_bedienung.d2beam")
m = ideell_modell("t62f", _PG, nlf=3); m.d["spannglieder"] = []
_qp = list(QS_R); _qp[0] = "Zug"; _qp[2] = 195000; _qp[4] = 10; _qp[3] = 1000 / 12; _qp[5] = 10; _qp[6] = 1
_qs = list(QS_R); _qs[0] = "starr"; _qs[2] = 3.3e9
m.d["qswerte"] += [_qp, _qs]; m.d["qsclassname"] = ["QuerschnittRechteck"] * 3; m.d["nquerschnittsets"] = 3
_zi = (1800 * 30 + (200000 / 33000 - 1) * 10 * 55) / (1800 + (200000 / 33000 - 1) * 10) / 100
a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(0, 0.5 - _zi); d = m.knoten(10, 0.5 - _zi)
st = m.stab(a, b, nTeil=1); m.ideell(st); m.streckenlast(st, 2, 1, 10.0, 10.0); m.einzellast(st, 3, 3.0, 50.0)
m.stab(a, c, qs="starr"); m.stab(b, d, qs="starr"); st = m.stab(c, d, qs="Zug"); st["stabTyp"] = 1
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t62f_ohne_verbund_fachwerkstab.d2beam")
for _n, _art in (("t62g_ohne_verbund_th2", "th2"), ("t62h_ohne_verbund_nl", "nl"), ("t62i_ohne_verbund_ungleich", "ungleich"),
                 ("t62j_ohne_verbund_luecke", "luecke"), ("t62k_ohne_verbund_dynamik", "dyn")):
    m = ohne(ideell_modell(_n, _PG, kombis=[["K1", "1"]], th2=_art == "th2"))
    if _art == "nl": m.d["matprop_flag"] = "1"
    if _art == "dyn": m.d["stadyn"] = "1"
    a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
    st = m.stab(a, b); m.ideell(st); vorspannung(m, st, 1, 1000.0)
    if _art != "luecke":
        st = m.stab(b, c); m.ideell(st); vorspannung(m, st, 1, 900.0 if _art == "ungleich" else 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(b if _art == "luecke" else c, (0, 1, 0)); m.save(_n + ".d2beam")

# t63: Spannglied ohne Verbund nichtlinear (Stufe P3b, spann_ohne_verbund.ts): Beton linear ohne Zug (Klasse frei),
#   Rechteck 30/60, Betonstahl 10 cm² bei z̄ = 55 cm (elastisch), Spannglied 10 cm² bei z̄ = 50 cm, Einfeldträger 10 m
#   LF 1 Vorspannung σ_p0 = 1000, LF 2 g = 15 kN/m, LF 3 q = 20 kN/m; K1 = LF 1 + LF 2, K2 = LF 3 ab Ende von K1
#   a) Weg, b) gemischt, c) wie b mit Parabel, d) σ_p0 = 1550 und q = 45: der Spannstahl fließt, e) K2 mit Wegsteuerung
#      (dazu die Laststufen wie beim Abspielen)
#   f) wie b, aber alles in K1: kein Zuwachs, Hinweis; g) wie b mit sofortigem Verbund (nur zum Vergleich)
def t63(name, punkte=_PG, form="gemischt", sigma=1000.0, q=20.0, kombis=None, nl=None, verbund="ohne", nTeil=20):
    m = spann_modell(name, punkte, kombis=kombis or [["K1", "1", "1", ""], ["K2", "", "", "1"]], nlf=3)
    if verbund == "ohne": ohne(m)
    m.d["matprop_flag"] = "1"
    m.d["kombination_nl"] = nl or [knl(), knl(ausgang=1)]
    a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
    for i, j in ((a, b), (b, c)):
        st = m.stab(i, j, nTeil=nTeil // 2); m.schicht(st)
        st["bewehrung"] = [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
        vorspannung(m, st, 1, sigma); m.streckenlast(st, 2, 1, 15.0, 15.0); m.streckenlast(st, 3, 1, q, q)
    m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.d["apptest"] = {"schicht_formulierung": form}
    if "wegsteuerung" in name: m.d["apptest"]["stufen"] = [2, 10, 0.5]      # Laststufen abspielen
    if "gemischt" in name: m.d["apptest"]["pdf"] = True
    m.save(name + ".d2beam")
t63("t63a_ohne_verbund_nl_weg", form="weg")
t63("t63b_ohne_verbund_nl_gemischt")
t63("t63c_ohne_verbund_nl_parabel", _PP)
t63("t63d_ohne_verbund_nl_fliessen", sigma=1550.0, q=45.0)
t63("t63e_ohne_verbund_nl_wegsteuerung", nl=[knl(), knl(ausgang=1, aufbringen="weg", n=10, kk="2", r=1, uz=40.0)])
t63("t63f_ohne_verbund_nl_eine_kombination", kombis=[["K1", "1", "1", "1"]], nl=[knl()])
t63("t63g_mit_verbund_nl", verbund="sofort")
#   h) ohne Betonstahl, z̄ = 35 cm, bleibt ganz überdrückt: Δσ_p wie linear (t62); K2 = q 10 kN/m, K3 = Tu 20 K, beide ab K1
m = ohne(spann_modell("t63h", [(0, 35, False, 0.5), (10, 35, False, 0.5)], kombis=[["K1", "1", "", ""], ["K2", "", "1", ""], ["K3", "", "", "1"]], nlf=3))
m.d["matprop_flag"] = "1"; m.d["kombination_nl"] = [knl(), knl(ausgang=1), knl(ausgang=1)]
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0)
m.streckenlast(st, 2, 1, 10.0, 10.0); temperaturlast(m, st, 3, 0.0, 20.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t63h_ohne_verbund_nl_ueberdrueckt.d2beam")
#   i) Zweifeldträger 2 × 10 m, gerissen, ohne Vorspannung (Spannglied als Zugglied von Anfang an), q = 20 kN/m;
#   j) Zwilling: statt des Spannglieds ein Fachwerkstab an starren Hebeln
for _n, _tw in (("t63i_ohne_verbund_nl_zweifeld", False), ("t63j_ohne_verbund_nl_zweifeld_fachwerkstab", True)):
    m = ohne(spann_modell(_n, [(0, 50, False, 0.5), (20, 50, False, 0.5)], L=20.0, kombis=[["K1", "1"]], nlf=1))
    m.d["matprop_flag"] = "1"; m.d["schichtquerschnitte"][0]["offset"] = 30
    m.d["bewehrungssaetze"][0]["lagen"].append({"n": None, "d": None, "As": 10, "z": 5, "bezug": "o"})
    a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
    for i, j in ((a, b), (b, c)):
        st = m.stab(i, j, nTeil=10); m.schicht(st); m.streckenlast(st, 1, 1, 20.0, 20.0)
        st["bewehrung"] = [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
    if _tw:
        m.d["spannglieder"] = []
        m.d["qswerte"] += [_qp, _qs]; m.d["qsclassname"] = ["QuerschnittRechteck"] * 3; m.d["nquerschnittsets"] = 3
        d = m.knoten(0, 0.2); e = m.knoten(20, 0.2)
        m.stab(a, d, qs="starr"); m.stab(c, e, qs="starr"); st = m.stab(d, e, qs="Zug"); st["stabTyp"] = 1
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.lager(c, (0, 1, 0)); m.d["apptest"] = {"schicht_formulierung": "gemischt"}
    m.save(_n + ".d2beam")

# t64: Spannglied ohne Verbund nach Th. II. O. (Stufe P3c), nur Schichtenstäbe; Sollwerte linear geschlossen in pruefen.py,
#   nichtlinear aus nachrechnung/t64_nachrechnung.py
#   a) linear, Modell und Lasten wie t62b, keine Normalkraft: wie Th. I. O.
#   b) linear, gerades Spannglied, q = 10 kN/m und N = −3000 kN, alles in einer Kombination (K2 ohne q: nur N)
#   c) linear, schlanke Stütze R30/30, L = 20 m, P = 1000 kN mittig (N_cr = 549,6 kN), Vorverformung 20 mm und N = −1 kN
#   d) nichtlinear wie t63b, keine Normalkraft: wie Th. I. O.
#   e/f) nichtlinear, K1 = P + g mit Vorverformung 20 mm, K2 = q + N (−800 kN) ab K1; Weg bzw. gemischt
#   g) nichtlinear, K2 = λ (q = 5 kN/m, N = −2000 kN) mit Wegsteuerung bis 150 mm, hinter dem Höchstwert (P-δ);
#   h) wie c, nichtlinear (Art B)
#   i/j) linear, Zweifeldträger 2 × 10 m, Lf 1 P, Lf 2 Senkung des Mittelauflagers 20 mm, ohne N: i) Th. II. O., j) Th. I. O.
m = ohne(spann_modell("t64a", _PP, kombis=_K62, nlf=4)); m.d["THIIO_flag"] = "1"
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0); lasten62(m, st)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}; m.save("t64a_ohne_verbund_th2_ohne_N.d2beam")
m = ohne(spann_modell("t64b", _PG, kombis=[["K1", "1", "1", "1"], ["K2", "1", "", "1"]], nlf=3)); m.d["THIIO_flag"] = "1"
a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=5); m.schicht(st); vorspannung(m, st, 1, 1000.0); m.streckenlast(st, 2, 1, 10.0, 10.0)
m.knotenlast(c, 3, -3000.0, 0.0, 0.0)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.save("t64b_ohne_verbund_th2_druckstab.d2beam")
for _n, _nl in (("t64c_ohne_verbund_th2_kein_knicken", False), ("t64h_ohne_verbund_nl_th2_kein_knicken", True)):
    m = ohne(spann_modell(_n, [(0, 15, False, 0.5), (20, 15, False, 0.5)], L=20.0, kombis=[["K1", "1", "1"]], nlf=2))
    m.d["THIIO_flag"] = "1"; m.d["matprop_flag"] = "1" if _nl else "0"
    m.d["schichtquerschnitte"][0]["zeilen"][1]["z"] = 30
    a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
    for i, j, wa, we in ((a, b, 0.0, 20.0), (b, c, 20.0, 0.0)):
        st = m.stab(i, j, nTeil=5); m.schicht(st); vorspannung(m, st, 1, 1000.0); m.vorverformung(st, 2, wa, 5.0, we)
    m.knotenlast(c, 2, -1.0, 0.0, 0.0)
    m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.save(_n + ".d2beam")
def t64(name, form="gemischt", nl=None, qN=(20.0, -800.0), w0=True, abl=False):
    m = ohne(spann_modell(name, _PG, kombis=[["K1", "1", "1", ""], ["K2", "", "", "1"]], nlf=3))
    m.d["matprop_flag"] = "1"; m.d["THIIO_flag"] = "1"; m.d["schichtquerschnitte"][0]["offset"] = 30     # N in halber Höhe
    m.d["kombination_nl"] = nl or [knl(), knl(ausgang=1)]
    a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0)
    for i, j, wa, we in ((a, b, 0.0, 20.0), (b, c, 20.0, 0.0)):
        st = m.stab(i, j, nTeil=10); m.schicht(st)
        st["bewehrung"] = [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
        vorspannung(m, st, 1, 1000.0); m.streckenlast(st, 2, 1, 15.0, 15.0); m.streckenlast(st, 3, 1, qN[0], qN[0])
        if w0: m.vorverformung(st, 2, wa, 5.0, we)
    if qN[1]: m.knotenlast(c, 3, qN[1], 0.0, 0.0)
    m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.d["apptest"] = {"schicht_formulierung": form}
    if abl: m.d["apptest"]["spann_ableitung"] = True
    m.save(name + ".d2beam")
t64("t64d_ohne_verbund_nl_th2_ohne_N", qN=(20.0, 0.0), w0=False)
t64("t64e_ohne_verbund_nl_th2_weg", form="weg", abl=True)
t64("t64f_ohne_verbund_nl_th2_gemischt", abl=True)
t64("t64g_ohne_verbund_nl_th2_traglast", nl=[knl(), knl(ausgang=1, aufbringen="weg", n=30, kk="2", r=1, uz=150.0)], qN=(5.0, -2000.0), w0=False)
for _n, _th in (("t64i_ohne_verbund_th2_senkung", "1"), ("t64j_ohne_verbund_th1_senkung", "0")):
    m = ohne(spann_modell(_n, [(0, 50, False, 0.5), (20, 50, False, 0.5)], L=20.0, kombis=[["K1", "1", "1"]], nlf=2)); m.d["THIIO_flag"] = _th
    a = m.knoten(0, 0); b = m.knoten(10, 0); c = m.knoten(20, 0)
    for i, j in ((a, b), (b, c)):
        st = m.stab(i, j, nTeil=5); m.schicht(st); vorspannung(m, st, 1, 1000.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.lager(c, (0, 1, 0)); m.knotenverformung(b, 2, uz="20"); m.save(_n + ".d2beam")

# t65: Grenzen für σ_p nach EN 1992-1-1 (spann_grenzen.ts), St 1660/1860: 1440 beim Spannen, 1360 danach, 1395 im Gebrauch
#   Einfeldträger 10 m, gerades Spannglied, LF 1 Vorspannung, LF 2 Einzellast 50 kN bei x = 3 m; K1 = LF 1 + LF 2,
#   K2 = 0,85 · LF 1 + LF 2
#   a) Biegestab, 1 Teilelement, σ_p0 = 1440: genau die Grenze, Maximum in K1 bei s = 3 m; b) σ_p0 = 1500: überschritten
#   c/d) Biegestab bzw. Schichtenstab ohne Verbund, σ_p0 = 1360 bzw. 1400; e) Sorte „frei“; f) ASTM-Stahl;
#   g) Schichtenstab nichtlinear; h) Schichtenstab mit Verbund, σ_p0 = 1500
def t65(name, sigma, art="ideell", verbund="sofort", stahl=None, nl=False, satzname=None):
    kombis = [["K1", "1", "1"], ["K2", "0.85", "1"]]
    if art == "ideell": m = ideell_modell(name, _PG, kombis=kombis, nlf=2)
    else: m = spann_modell(name, _PG, kombis=kombis, nlf=2)
    if verbund == "ohne": ohne(m)
    if stahl is not None:
        satz = next(b for b in m.d["bewehrungssaetze"] if b["name"] == "Litze"); satz.update(stahl)
    if satzname is not None:
        satz = next(b for b in m.d["bewehrungssaetze"] if b["name"] == "Litze"); satz["name"] = satzname
        for sg in m.d["spannglieder"]: sg["satz"] = satzname
    if nl: m.d["matprop_flag"] = "1"; m.d["kombination_nl"] = [knl(), knl()]
    a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=1 if art == "ideell" else 10)
    if art == "ideell": m.ideell(st)
    else: m.schicht(st)
    vorspannung(m, st, 1, sigma); m.einzellast(st, 2, 3.0, 50.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}; m.save(name + ".d2beam")
t65("t65a_grenzen_eingehalten", 1440.0)
t65("t65b_grenzen_ueberschritten", 1500.0)
t65("t65c_grenzen_ohne_verbund", 1360.0, verbund="ohne")
t65("t65d_grenzen_ohne_verbund_schicht", 1400.0, art="schicht", verbund="ohne")
t65("t65e_grenzen_stahl_frei", 1500.0, stahl={"sorte": "", "norm": None, "stahl_nl": None})
t65("t65f_grenzen_stahl_us", 1500.0, stahl={"sorte": "Grade 270 strand", "norm": "US", "Es": 197000,
    "stahl_nl": {"name": "Grade 270 strand", "fyk": 1675, "k": 1860 / 1675, "eps_uk": 35, "Es": 197000}})
t65("t65g_grenzen_nl", 1300.0, art="schicht", nl=True)
t65("t65h_grenzen_schicht", 1500.0, art="schicht")
# langer Name des Bewehrungssatzes: Textspalte der Tabelle Schichtspannungen im PDF
t65("t65i_pdf_langer_name", 1440.0, satzname="Litze 0,6 Zoll St 1660/1860")

# T66: Zeitintegration am vollen System (Stufe 1: Newmark und HHT-α, linear), Berechnungsart „dynamisch
#      (Zeitintegration)“ = stadyn 3. Sollwerte aus nachrechnung/t66_nachrechnung.py bzw. t28_nachrechnung.py
def zi(m, **kw):
    """Zeitverlauf m mit Zeitintegration; aktiv = False, weil der Schalter hier nicht zählt"""
    m.d["version"] = 13; m.d["stadyn"] = "3"
    z = zv(aktiv=False, verfahren="newmark", hht_alpha=-0.05, newmark_beta=0.25, newmark_gamma=0.5, dt_ausgabe=0,
           rayleigh_art="koeffizienten", rayleigh_f=[1.0, 10.0], rayleigh_xi=[5.0, 5.0])
    z.update(kw); m.d["zeitverlauf"] = z
_SPITZE = dict(kontrollknoten="2", kontroll_richtung=1)
_U0 = dict(anfang_lf=0, anfang_knoten="2", anfang_richtung=1, anfang_wert=10.0)
# t66a/b: Ausschwingen aus 10 mm ohne Dämpfung, Newmark bzw. HHT-α mit α = -0,1; a zusätzlich PDF und Umschalten
#         der Berechnungsart (runner.mjs: apptest.zv_umschalten)
m = sdof("t66a", last=False); zi(m, **_SPITZE, **_U0, xi=0.0, dt=0.01, dauer=1.0, tabelle_k=10)
m.d["apptest"] = {"pdf": True, "zv_umschalten": True, "zv_zeiten": [0.5]}; m.save("t66a_zi_newmark_ausschwingen.d2beam")
m = sdof("t66b", last=False); zi(m, **_SPITZE, **_U0, xi=0.0, dt=0.01, dauer=1.0, tabelle_k=10, verfahren="hht", hht_alpha=-0.1)
m.save("t66b_zi_hht_ausschwingen.d2beam")
# t66c: Sprunglast 10 kN ohne Dämpfung, Ausgabe nur in jedem 5. Zeitschritt
m = sdof("t66c"); zi(m, **_SPITZE, kraft_lf=1, xi=0.0, dt=0.01, dauer=1.0, tabelle_k=2, dt_ausgabe=0.05)
m.save("t66c_zi_newmark_sprung.d2beam")
# t66d: wie t28d (Aufzeichnung, Rayleigh), Δt = 0,001 s, Rayleigh über zwei Frequenzen mit denselben α, β
def _xi_ray(f): w = 2 * math.pi * f; return 100 * (0.3 / (2 * w) + 0.002 * w / 2)
m = stuetze("t66d"); zi(m, boden="datei", akzelerogramm=akz_t28d(), faktor=1.5, daempfung="rayleigh",
    rayleigh_art="frequenzen", rayleigh_f=[1.0, 8.0], rayleigh_xi=[_xi_ray(1.0), _xi_ray(8.0)], dt=0.001, dauer=4.0,
    tabelle_k=200, kontrollknoten="3", kontroll_richtung=0)
m.save("t66d_zi_stuetze_aufzeichnung.d2beam")
# t66e: wie t28f (statischer Ausgangszustand Kombination 1), Δt = 0,001 s
m = M("t66e", nlf=2, kombis=[["K1", "1", "0.5"]]); m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); c = m.knoten(0, -3); b = m.knoten(0, -6); s1 = m.stab(a, c); s2 = m.stab(c, b); m.lager(a, (1, 1, 1))
knotenmasse(m, c, 20.0, 1.0e-6); knotenmasse(m, b, 10.0, 1.0e-6)
m.streckenlast(s1, 1, 3, 2.0, 2.0); m.streckenlast(s2, 1, 3, 2.0, 2.0); m.knotenlast(b, 1, 0.0, 100.0); m.knotenlast(b, 2, 10.0, 0.0)
zi(m, boden="datei", akzelerogramm=akz_t28d(), faktor=1.5, daempfung="rayleigh", rayleigh_alpha=0.3,
   rayleigh_beta=0.002, dt=0.001, dauer=4.0, tabelle_k=200, kontrollknoten="3", kontroll_richtung=0,
   ausgang_art="kombination", ausgang_nr=1)
m.d["apptest"] = {"zv_zeiten": [1.54]}
m.save("t66e_zi_ausgangszustand.d2beam")
# t66f/f2: Stab mit einem einzigen Freiheitsgrad (Kopf nur in z verschieblich, k = 12EI/L³ = 9000 kN/m, m = 40 t,
#          ω = 15 rad/s), β = 1/6: Δt = 0,22 s bleibt beschränkt, 0,24 s wächst an (Grenze 0,2309 s)
for _n, _dt in (("t66f_zi_beta_sechstel_stabil", 0.22), ("t66f2_zi_beta_sechstel_instabil", 0.24)):
    m = M(_n, nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.lager(b, (1, 0, 1)); knotenmasse(m, b, 40.0, 0.0)
    zi(m, **_SPITZE, **_U0, xi=0.0, dt=_dt, dauer=50 * _dt, tabelle_k=10, newmark_beta=1.0 / 6.0); m.save(_n + ".d2beam")
# t66h: wie t28e (Kraftanregung, Dämpfung je Eigenform 2 % und 4 %), Δt = 0,001 s
m = stuetze("t66h"); zi(m, kraft_lf=1, daempfung="liste", xi_liste="2; 4",
    kraft_f={"form": "sinus", "amplitude": 1.0, "td": 0.5, "perioden": 3, "tabelle": ""}, dt=0.001, dauer=3.0,
    tabelle_k=200, kontrollknoten="3", kontroll_richtung=0)
m.save("t66h_zi_daempfung_je_eigenform.d2beam")
# t66i: Einfeldträger mit Stabmasse (10 Elemente), Momentengelenk in x = 4 m; Halbsinuslast. Vergleich mit
#       dem modalen Zeitverlauf (Zwilling t66i_ref, 20 Eigenformen)
for _n in ("t66i_zi_stabmasse", "t66i_ref_zv_stabmasse"):
    m = M(_n, nlf=1); m.d["dyn_neigv"] = 20; m.d["eig_solver"] = "0"
    m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    a = m.knoten(0, 0); g = m.knoten(4, 0); b = m.knoten(8, 0)
    s1 = m.stab(a, g, nTeil=5); s2 = m.stab(g, b, nTeil=5, gelenk=(0, 0, 1, 0, 0, 0)); m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 1))
    m.streckenlast(s1, 1, 0, 10.0, 10.0); m.streckenlast(s2, 1, 0, 5.0, 5.0)
    _kw = dict(kraft_lf=1, kraft_f={"form": "halbsinus", "amplitude": 1.0, "td": 0.1, "perioden": 1, "tabelle": ""},
               daempfung="rayleigh", rayleigh_alpha=0.5, rayleigh_beta=0.00005, dt=0.0001, dauer=0.5, tabelle_k=500, kontrollknoten="2", kontroll_richtung=1)
    if _n.startswith("t66i_zi"): zi(m, **_kw)
    else: m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**_kw)
    m.save(_n + ".d2beam")

# T67: Zeitintegration am vollen System mit nichtlinearen Federn (Stufe 2), Sollwerte aus nachrechnung/t67_nachrechnung.py
_HALBSINUS = dict(boden="generator", boden_richtung=1,
    boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""})
# t67a/c: wie t29a/c (Fußfeder ±40 kNm als Federgelenk bzw. Knotenfeder) ohne Dämpfung
m = sdof_feder("t67a", 40.0, last=False); zi(m, **_SPITZE, **_HALBSINUS, xi=0.0, dt=0.001, dauer=2.0, tabelle_k=100)
m.d["apptest"] = {"zv_zeiten": [0.2, 1.0], "pdf": True}; m.save("t67a_zi_fliessgelenk.d2beam")
m = sdof_feder("t67c", 40.0, last=False, knotenfeder=True); zi(m, **_SPITZE, **_HALBSINUS, xi=0.0, dt=0.001, dauer=2.0, tabelle_k=100)
m.save("t67c_zi_knotenfeder.d2beam")
# t67b: wie t29b, die Feder bleibt elastisch, Sprunglast, ξ = 5 % (geschlossene Lösung)
m = sdof_feder("t67b", 1000.0); zi(m, **_SPITZE, kraft_lf=1, dt=0.001, dauer=1.0, tabelle_k=50); m.save("t67b_zi_feder_elastisch.d2beam")
# t67d: wie t29d, Ausgangszustand mit fließender Feder (Masing)
m = sdof_feder("t67d", 40.0, kombis=[["K1", "1"]], masing=True, P=12.0)
zi(m, **_SPITZE, **_HALBSINUS, xi=0.0, dt=0.001, dauer=2.0, tabelle_k=100, ausgang_art="kombination", ausgang_nr=1)
m.save("t67d_zi_ausgangszustand_plastisch.d2beam")
# t67e: wie t29g, M-N-Interaktion mit N(t)
m, b = sdof_mn("t67e"); m.d["dyn_neigv"] = 2
zi(m, **_SPITZE, boden="datei", akzelerogramm=akz_t29g(), faktor=1.0, xi=0.0, dt=0.0005, dauer=2.0, tabelle_k=200)
m.save("t67e_zi_mn_veraenderlich.d2beam")
# t67f: wie t67a mit Rayleigh-Dämpfung, die nichtlineare Feder zählt bei β K nicht mit
m = sdof_feder("t67f", 40.0, last=False)
zi(m, **_SPITZE, **_HALBSINUS, daempfung="rayleigh", rayleigh_alpha=0.6, rayleigh_beta=0.004, dt=0.001, dauer=2.0, tabelle_k=100)
m.save("t67f_zi_fliessgelenk_rayleigh.d2beam")
# t67g: Schichtenstab: mit nichtlinearem Material Meldung und keine Rechnung, linear (g2) wird gerechnet
for _n, _nl in (("t67g_zi_schicht_nichtlinear", "1"), ("t67g2_zi_schicht_linear", "0")):
    m, a, b, st = dyn_schicht(_n, 6, 3.0, kragarm=True, neigv=1); m.d["matprop_flag"] = _nl
    zi(m, **_SPITZE, **_U0, xi=0.0, dt=0.001, dauer=0.2, tabelle_k=20); m.save(_n + ".d2beam")
# t67h: wie t67a mit HHT-α (Vorgabe) und Ausgabe in jedem 20. Schritt: Federwerte trotzdem aus allen Schritten
m = sdof_feder("t67h", 40.0, last=False)
zi(m, **_SPITZE, **_HALBSINUS, xi=0.0, dt=0.001, dauer=2.0, tabelle_k=5, dt_ausgabe=0.02, verfahren="hht"); m.save("t67h_zi_fliessgelenk_hht.d2beam")
# t67i: Kopffeder 9000 kN/m, die bei w < 0 ausfällt, Ausschwingen aus 10 mm (von Hand)
m = M("t67i", nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["matprop_flag"] = "1"
a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.lager(b, (0, 0, 0), kz=9000.0, ausfall=(0, -1, 0))
knotenmasse(m, b, 10.0, 1.0e-6)
zi(m, **_SPITZE, **_U0, xi=0.0, dt=0.0005, dauer=1.0, tabelle_k=200); m.save("t67i_zi_lagerfeder_ausfall.d2beam")
# t67j: Rahmen mit Stabmasse und vier Federgelenken (Füße Takeda, Riegelenden elastisch-plastisch), Bodenbeschleunigung in x;
#       Vergleich mit FNA (Zwilling t67j_ref mit 30 Eigenformen)
for _n in ("t67j_zi_rahmen_vier_gelenke", "t67j_ref_fna_rahmen"):
    m = M(_n, nlf=1); m.d["dyn_neigv"] = 30; m.d["eig_solver"] = "0"; m.d["matprop_flag"] = "1"
    m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    k = m.polygon("Fuss", "M", [(0.0005, 60.0), (0.02, 90.0)]); k["hysterese"] = "takeda"; k["takeda_alpha"] = 0.5
    m.federkennlinie("Riegel", "M", 1.0e5, 40.0, -40.0)
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
    m.stab(a, b, nTeil=2, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None))
    m.stab(b, c, nTeil=2, gelenk=(0, 0, 1, 0, 0, 1), feder=(None, None, "Riegel", None, None, "Riegel"))
    m.stab(d, c, nTeil=2, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None))
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 1)); knotenmasse(m, b, 10.0, 0.1); knotenmasse(m, c, 10.0, 0.1)
    _kw = dict(boden="generator", boden_richtung=0, boden_f={"form": "sinus", "amplitude": 5.0, "td": 0.5, "perioden": 3, "tabelle": ""},
               xi=0.0, dt=0.00005, dauer=1.3, tabelle_k=2000, kontrollknoten="2", kontroll_richtung=0)
    if _n.startswith("t67j_zi"): zi(m, **_kw)
    else: m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**_kw)
    m.save(_n + ".d2beam")

# T68: Stoßkörper (Stufe 3), Sollwerte aus nachrechnung/t68_nachrechnung.py
def stoss(**kw):
    s = {"aktiv": True, "name": "Kugel", "vorlage": "kugel", "masse": 0.1, "knoten": "2", "richtung": 90.0, "abstand": 0.5, "v0": 0.0,
         "gravitation": True, "kennlinie": "linear", "k": 20000.0, "punkte": [], "entlastung": "elastisch", "ke": 20000.0}
    s.update(kw); return s
_PKW = dict(name="Pkw", vorlage="pkw", masse=1.5, abstand=0.0, v0=50 / 3.6, gravitation=False)
_POLY = dict(kennlinie="polygon", punkte=[[0.1, 150.0], [0.6, 250.0], [0.9, 900.0]], entlastung="plastisch", ke=5000.0)
def zi_stoss(m, st, **kw):
    a = dict(xi=0.0, dt=0.001, dauer=0.5, tabelle_k=50); a.update(kw); zi(m, **_SPITZE, stoss=st, **a)
def kragarm_masse(name, masse):
    m = M(name, nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, masse, 1.0e-6)
    return m
# a, b, e, f: starres Hindernis = Einspannung (Knoten 1)
m = kragarm_masse("t68a", 10.0); zi_stoss(m, stoss(knoten="1", abstand=1.0, k=1000.0), dauer=1.2, tabelle_k=100)
m.d["apptest"] = {"kraft_bild": True}; m.save("t68a_stoss_kugel_starr.d2beam")
m = kragarm_masse("t68b", 10.0); zi_stoss(m, stoss(knoten="1", abstand=1.0, k=1000.0, entlastung="plastisch", ke=4000.0), dauer=1.2, tabelle_k=100)
m.save("t68b_stoss_kugel_plastisch.d2beam")
m = kragarm_masse("t68c", 1.0); zi_stoss(m, stoss(), dauer=0.45); m.d["apptest"] = {"pdf": True, "zv_umschalten": True, "stoss_dialog": True}
m.save("t68c_stoss_kugel_masse.d2beam")
m = kragarm_masse("t68d", 1.0e-4); zi_stoss(m, stoss(), dauer=0.345, dt=0.0005); m.save("t68d_stoss_kugel_masselos.d2beam")
m = kragarm_masse("t68e", 10.0); zi_stoss(m, stoss(knoten="1", k=300.0, **_PKW), dauer=0.3); m.save("t68e_stoss_pkw_linear.d2beam")
m = kragarm_masse("t68f", 10.0); zi_stoss(m, stoss(knoten="1", **_PKW, **_POLY), dauer=0.3); m.save("t68f_stoss_pkw_polygon.d2beam")
m = kragarm_masse("t68g", 10.0); zi_stoss(m, stoss(**_PKW, **_POLY), dauer=0.6); m.save("t68g_stoss_pkw_kragarm.d2beam")
# h: Einfeldträger mit Stabmasse (4 Elemente), Eigengewicht als Ausgangszustand, zwei Kontakte
m = M("t68h", nlf=1, kombis=[["K1", "1"]]); m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.d["drehmasse"] = "false"
a = m.knoten(0, 0); c = m.knoten(4, 0); b = m.knoten(8, 0)
m.stab(a, c, nTeil=2); m.stab(c, b, nTeil=2)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
zi_stoss(m, stoss(abstand=0.1), dt=0.0001, dauer=0.5, tabelle_k=500, ausgang_art="kombination", ausgang_nr=1); m.save("t68h_stoss_traeger_eigengewicht.d2beam")
# i: Stoßkörper und Bodenbeschleunigung zusammen: Meldung; i2: Knoten fehlt; i3: modal gerechnet, Hinweis
m = kragarm_masse("t68i", 10.0); zi_stoss(m, stoss(), **_HALBSINUS); m.save("t68i_stoss_mit_boden.d2beam")
m = kragarm_masse("t68i2", 10.0); zi_stoss(m, stoss(knoten="7")); m.save("t68i2_stoss_knoten_fehlt.d2beam")
m = kragarm_masse("t68i3", 10.0); zi_stoss(m, stoss(), aktiv=True); m.d["stadyn"] = "1"; m.save("t68i3_stoss_modal.d2beam")
# j: schräger Stoß 60° auf die Kragarmspitze; j2: 60° auf ein Lager, das nur in z hält (Lagerkraft = F sin 60°)
m = kragarm_masse("t68j", 10.0); zi_stoss(m, stoss(richtung=60.0, abstand=0.0, v0=3.0, gravitation=False), dt=0.0001, dauer=0.1, tabelle_k=100); m.save("t68j_stoss_schraeg.d2beam")
m = M("t68j2", nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.lager(b, (0, 1, 0)); knotenmasse(m, b, 10.0, 1.0e-6)
zi_stoss(m, stoss(richtung=60.0, abstand=0.0, v0=3.0, gravitation=False), dt=0.0001, dauer=0.02, tabelle_k=10); m.save("t68j2_stoss_schraeg_lager.d2beam")
# k: Fließgelenk am Fuß und Stoß; Ausgabe in jedem 5. Schritt
m = sdof_feder("t68k", 40.0, last=False); zi_stoss(m, stoss(masse=0.5), dauer=0.6, tabelle_k=10, dt_ausgabe=0.005); m.save("t68k_stoss_fliessgelenk.d2beam")

# T69: zentrale Differenzen (Stufe 4), Sollwerte aus nachrechnung/t69_nachrechnung.py
_ZD = dict(verfahren="zentral", dt_auto=False)
def ein_fg(name):       # ein einziger Freiheitsgrad wie t66f: k = 12EI/L³ = 9000 kN/m, m = 40 t, ω = 15 1/s
    m = M(name, nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.lager(b, (1, 0, 1)); knotenmasse(m, b, 40.0, 0.0)
    return m
# a: Ausschwingen aus 10 mm; a2: mit C = αM (ξ = 10 %); a3: Δt automatisch, hier T₁/20
m = ein_fg("t69a"); zi(m, **_SPITZE, **_U0, **_ZD, xi=0.0, dt=0.01, dauer=1.0, tabelle_k=10)
m.d["apptest"] = {"pdf": True, "zv_umschalten": True, "zentral_dialog": True}; m.save("t69a_zd_ausschwingen.d2beam")
m = ein_fg("t69a2"); zi(m, **_SPITZE, **_U0, **_ZD, daempfung="rayleigh", rayleigh_alpha=3.0, dt=0.01, dauer=1.0, tabelle_k=10); m.save("t69a2_zd_gedaempft.d2beam")
m = ein_fg("t69a3"); zi(m, **_SPITZE, **_U0, xi=0.0, verfahren="zentral", dt_auto=True, dt=0.5, dauer=1.0, tabelle_k=1); m.save("t69a3_zd_automatisch.d2beam")
# b, c, f: Einfeldträger IPE 300, 8 m, 8 Elemente, schubstarr, Ausschwingen aus der Biegelinie einer Einzellast in Feldmitte;
#          c: Δt = 1,05 Δt_cr; f_ref: konsistente Massen mit Newmark; f3: Rayleigh mit β drückt Δt_cr
def ipe_traeger(name):
    m = M(name, nlf=1); m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
    m.d["qswerte"] = [["IPE 300", "mat-1", 210000, 8360, 53.8, 30, 15, 3, 78.5, 0, 0.3, 15, 1.2e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); c = m.knoten(4, 0); b = m.knoten(8, 0)
    m.stab(a, c, qs="IPE 300", nTeil=4); m.stab(c, b, qs="IPE 300", nTeil=4); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    return m
for _n, _kw in (("t69b_zd_traeger", dict(dt=0.0001, **_ZD)), ("t69c_zd_zeitschritt_zu_gross", dict(dt=1.05 * 0.14339e-3, **_ZD)),
                ("t69f_ref_zi_traeger_konsistent", dict(dt=0.0001)), ("t69f3_zd_rayleigh_beta", dict(daempfung="rayleigh", rayleigh_beta=0.001, dt=0.0001, **_ZD))):
    m = ipe_traeger(_n); _a = dict(xi=0.0, dauer=0.4, tabelle_k=5); _a.update(_kw); zi(m, **_SPITZE, **_U0, **_a); m.save(_n + ".d2beam")
# d: t68c und t68g mit automatischem Zeitschritt (kleine Drehmasse am Kopf: Δt_cr um 0,01 ms), Ausgabe je 1 ms
_AUTO = dict(verfahren="zentral", dt_auto=True, dt_ausgabe=0.001)
m = kragarm_masse("t69d", 1.0); zi_stoss(m, stoss(), dauer=0.45, **_AUTO); m.save("t69d_zd_stoss_kugel.d2beam")
m = kragarm_masse("t69d2", 10.0); zi_stoss(m, stoss(**_PKW, **_POLY), dauer=0.6, **_AUTO); m.save("t69d2_zd_stoss_pkw.d2beam")
# e: Kopf ohne Drehmasse: Meldung; e2: Drehmasse 1e-10, zu viele Zeitschritte: Meldung
m = M("t69e", nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 0.0)
zi(m, **_SPITZE, **_U0, **_ZD, daempfung="rayleigh", dt=0.001, dauer=1.0); m.save("t69e_zd_ohne_masse.d2beam")
m = M("t69e2", nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-10)
zi(m, **_SPITZE, **_U0, xi=0.0, verfahren="zentral", dt_auto=True, dauer=1.0); m.save("t69e2_zd_zu_viele_schritte.d2beam")
# g: Bodenbeschleunigung auf Träger mit Stabmasse (10 Elemente) in z und x, gegen HHT-α mit konsistenten Massen (Zwilling)
for _n, _kw in (("t69g_zd_boden", dict(verfahren="zentral", dt_auto=True, dt_ausgabe=0.0002)), ("t69g_ref_zi_boden", dict(dt=0.0002))):
    m = M(_n, nlf=1); m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    a = m.knoten(0, 0); c = m.knoten(4, 0); b = m.knoten(8, 0); m.stab(a, c, nTeil=5); m.stab(c, b, nTeil=5); m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 0))
    zi(m, **_SPITZE, **_HALBSINUS, daempfung="rayleigh", rayleigh_alpha=2.0, dauer=0.5, tabelle_k=250, **_kw); m.save(_n + ".d2beam")
# h: t67a (Fließgelenk am Fuß) mit Mindestmasse 1 kg für die Verdrehung im Gelenk
m = sdof_feder("t69h", 40.0, last=False); m.d["minMass"] = "1"; zi(m, **_SPITZE, **_HALBSINUS, xi=0.0, dauer=1.0, tabelle_k=100, **_AUTO); m.save("t69h_zd_fliessgelenk.d2beam")
# i: Rahmen mit starren Stabenden, Momentengelenk, Fachwerkstab und Drehträgheit der Querschnitte; j: Schichtenstab linear;
#    jeweils Bodenbeschleunigung gegen HHT-α mit konsistenten Massen (Zwilling)
#    (i mit 8 Elementen je Stab: konzentrierte Massen geben am eingespannten Fuß kein Moment aus der Stabmasse, der Fehler geht mit L²
#    zurück: 3,5 % mit 4, 0,9 % mit 8, 0,2 % mit 16 Elementen)
for _n, _kw in (("zd", dict(verfahren="zentral", dt_auto=True, dt_ausgabe=0.0005)), ("ref", dict(dt=0.0005))):
    m = M("t69i", nlf=1); m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.d["drehmasse"] = "true"
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(5, -4); d = m.knoten(5, 0)
    m.stab(a, b, aR=0.2, nTeil=8); m.stab(b, c, aL=0.3, aR=0.3, nTeil=8, gelenk=(0, 0, 1, 0, 0, 0)); m.stab(d, c, aR=0.2, nTeil=8)
    st = m.stab(a, c); st["stabTyp"] = 1; m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 1)); knotenmasse(m, c, 5.0, 0.1)
    _b = {**_HALBSINUS, "boden_f": {**_HALBSINUS["boden_f"], "amplitude": 30.0}}
    zi(m, kontrollknoten="2", kontroll_richtung=0, **{**_b, "boden_richtung": 0}, daempfung="rayleigh", rayleigh_alpha=2.0, dauer=0.3, tabelle_k=100, **_kw); m.save(f"t69i_{_n}_rahmen.d2beam")
    m, a, b, st = dyn_schicht("t69j", 7, 6.0); st["nTeil"] = 6
    zi(m, kontrollknoten="", **_b, daempfung="rayleigh", rayleigh_alpha=2.0, dauer=0.3, tabelle_k=100, **_kw); m.save(f"t69j_{_n}_schichtenstab.d2beam")

# T71: Kraftanregung mit Elementlasten: Volleinspanngrößen in Stabendgrößen, Lagerkräften und Hüllkurven (V3.14.1)
# a: Kragarm wie t28 (EI = 48000, 10 t am Kopf) unter plötzlicher Gleichstreckenlast q = 5 kN/m, ungedämpft; die fast masselose
#    Kopfverdrehung (3. Eigenform, 2. = längs) stark gedämpft. Kopf bewegt sich unter 3qL/8 = 7,5 kN: w = 7,5/2250·(1 - cos 15t)
m = M("t71a", nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(4, 0); st = m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6); m.streckenlast(st, 1, 0, 5.0, 5.0)
m.d["zeitverlauf"] = zv(kraft_lf=1, daempfung="liste", xi_liste="0; 0; 90", dt=0.001, dauer=1.0, tabelle_k=50, kontrollknoten="2", kontroll_richtung=1)
m.d["apptest"] = {"zv_zeiten": [0.1, 0.2]}; m.save("t71a_zv_streckenlast.d2beam")
# b-f: sehr langsamer Halbsinus (20 s), bei t = 10 s wirkt der Lastfall praktisch statisch: alle Größen gegen den Zwilling
#      „ref“, der denselben Lastfall als statischen Ausgangszustand ohne Anregung rechnet
_LANGSAM = dict(kraft_lf=1, kraft_f={"form": "halbsinus", "amplitude": 1.0, "td": 20.0, "perioden": 1, "tabelle": ""})
_ZEIT71 = dict(daempfung="rayleigh", rayleigh_alpha=5.0, dt=0.02, dauer=10.4, tabelle_k=100, kontrollknoten="2", kontroll_richtung=1)
def rahmen71(name):
    m = M(name, nlf=1); m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(5, -5); d = m.knoten(5, 0); e = m.knoten(8, -5)
    s1 = m.stab(a, b, aR=0.2, nTeil=2); s2 = m.stab(b, c, aL=0.3, aR=0.3, gelenk=(0, 0, 1, 0, 0, 0)); s3 = m.stab(d, c); s4 = m.stab(c, e)
    st = m.stab(a, c); st["stabTyp"] = 1
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0), kphi=5000.0); m.lager(e, (0, 1, 0), kx=2000.0)
    m.streckenlast(s1, 1, 3, 4.0, 2.0); m.streckenlast(s2, 1, 1, 10.0, 6.0); m.streckenlast(s2, 1, 2, 3.0, 3.0); m.streckenlast(s3, 1, 0, 3.0, 5.0)
    m.streckenlast(s3, 1, 4, 2.0, 2.0); m.streckenlast(st, 1, 1, 0.5, 1.0); m.einzellast(s2, 1, 1.7, 12.0, My=5.0); m.einzellast(s4, 1, 1.5, 8.0)
    s4["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": 1, "isActive": True, "isSelected": False,
                        "multiSelected": False, "typ": 2, "To": 0.0, "Tu": 20.0})
    m.knotenlast(c, 1, 6.0, 20.0, 3.0); m.knotenlast(a, 1, 2.0, 7.0, 4.0); m.knotenlast(e, 1, 5.0, 9.0)
    return m
_STAT71 = dict(ausgang_art="lastfall", ausgang_nr=1)
for _n, _kw in (("b_zi_rahmen", _LANGSAM), ("b_ref_rahmen", _STAT71), ("c_zi_mit_ausgang", {**_LANGSAM, **_STAT71})):
    m = rahmen71("t71" + _n); zi(m, **_ZEIT71, **_kw); m.d["apptest"] = {"zv_zeiten": [10.0]}; m.save("t71" + _n + ".d2beam")
# b2: Rahmen modal mit nur einer Eigenform, der Rest kommt aus der statischen Korrektur
m = rahmen71("t71b2"); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["zeitverlauf"] = zv(**{**_ZEIT71, "daempfung": "einheitlich", "xi": 30.0}, **_LANGSAM)
m.d["apptest"] = {"zv_zeiten": [10.0]}; m.save("t71b2_zv_rahmen_modal.d2beam")
for _n, _kw in (("d_zi_schichtenstab", _LANGSAM), ("d_ref_schichtenstab", _STAT71)):
    m, a, b, st = dyn_schicht("t71" + _n, 7, 6.0); st["nTeil"] = 2; m.streckenlast(st, 1, 0, 5.0, 8.0)
    zi(m, **{**_ZEIT71, "kontrollknoten": ""}, **_kw); m.d["apptest"] = {"zv_zeiten": [10.0]}; m.save("t71" + _n + ".d2beam")
# e: Federgelenk am Fuß, nichtlinear gerechnet (FNA), Fließmoment wird nicht erreicht; Fließen siehe f (M_y = 6 kNm < qL²/8)
for _n, _My in (("e_fna_elastisch", 500.0), ("f_fna_fliessen", 6.0)):
    m = sdof_feder("t71" + _n, _My, last=False); m.d["dyn_neigv"] = 3
    st = next(x for x in m.d["elements"] if x["className"] == "TCAD_Stab"); m.streckenlast(st, 1, 0, 2.0, 2.0); m.knotenlast(1, 1, 0.0, -2.0)
    m.d["zeitverlauf"] = zv(**{**_ZEIT71, "daempfung": "einheitlich", "xi": 30.0, "dt": 0.005}, **_LANGSAM); m.d["apptest"] = {"zv_zeiten": [10.0]}; m.save("t71" + _n + ".d2beam")
# g: wie t28k (Lasten auch direkt im Lager), langsam, nur eine Eigenform (Rest über die statische Korrektur): Summe der Lagerkräfte = Summe der Lasten
m = kraftbild("t71g", kraft_f={**_LANGSAM["kraft_f"], "amplitude": 2.0}, dt=0.01, dauer=10.4, xi=50.0); m.d["dyn_neigv"] = 1
m.d["apptest"] = {"zv_zeiten": [10.0]}; m.save("t71g_zv_lastsumme.d2beam")

# T72: Verformungsfiguren bei starren Stabenden (V3.14.2): gezeichnete Punkte (runner.mjs: apptest.figuren) gegen die Geometrie
# a: Rahmen t71b2 mit geteiltem Riegel (starres Ende nur am ersten bzw. letzten Teil), Fachwerkstab mit stehen gebliebenem aL (gilt dort nicht)
m = rahmen71("t72a"); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["zeitverlauf"] = zv(**{**_ZEIT71, "daempfung": "einheitlich", "xi": 30.0}, **_LANGSAM)
_staebe = [x for x in m.d["elements"] if x["className"] == "TCAD_Stab"]; _staebe[1]["nTeil"] = 2; _staebe[4]["aL"] = 0.5
m.d["apptest"] = {"zv_zeiten": [10.0], "figuren": ["zeitverlauf", "dyn_eigenform"]}; m.save("t72a_figuren_zeitverlauf.d2beam")
# b: schräge Kragstütze nach Th. II. O. mit Schiefstellung und Stabvorverformung, starre Enden 0,4 m und 0,3 m
m = M("t72b", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["eig_solver"] = "0"; a = m.knoten(1, 0); b = m.knoten(4, -4)
st = m.stab(a, b, aL=0.4, aR=0.3, nTeil=2); m.lager(a, (1, 1, 1)); m.vorverformung(st, 1, 0.0, 20.0, 0.0); m.knotenlast(b, 1, 0.0, 100.0)
m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"
m.d["apptest"] = {"figuren": ["knickfigur", "schiefstellung", "vorverformung"]}; m.save("t72b_figuren_th2.d2beam")

# T73: starre Stabenden in der Verformungsfigur des Zeitverlaufs (V3.14.3): Rahmen mit starren Enden, gedrehtem Rollenlager (30°) am
#      starren Ende und Lastfall 1 als statischem Ausgangszustand; a: modal, b: Zeitintegration am vollen System
for _n in ("a_starr_modal", "b_starr_zi"):
    m = M("t73" + _n, nlf=1); m.d["dyn_neigv"] = 4; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(6, -4)
    m.stab(a, b, aL=0.4, aR=0.3, nTeil=2); st = m.stab(b, c, aL=0.5, aR=0.6, gelenk=(0, 0, 1, 0, 0, 0))
    m.lager(a, (1, 1, 1)); m.lager(c, (0, 1, 0)); m.d["elements"][-1]["node"]["phi"] = 30
    m.streckenlast(st, 1, 0, 10.0, 10.0); m.knotenlast(b, 1, 20.0, 0.0)
    _kw = {**_ZEIT71, **_LANGSAM, **_STAT71}
    if _n.startswith("a"):
        m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**{**_kw, "daempfung": "einheitlich", "xi": 30.0})
    else:
        zi(m, **_kw)
    m.d["apptest"] = {"zv_zeiten": [10.0], "figuren": ["zeitverlauf"]}; m.save("t73" + _n + ".d2beam")

# T74: starre Stabenden an gedrehten Lagern in den statischen Verformungen (V3.14.4): Rahmen wie t73, Rollenlager 30° rechts, links
#      Lager um 20° gedreht mit freier Drehung; a: Lastfall 1, Lastfall 2 = Rollenlager 20 mm quer zur Rollbahn, Kombination; b: Th. II. O.
for _n, _th2, _fig in (("a_starr_statisch", False, ["statisch:1", "statisch:2", "statisch:3"]), ("b_starr_th2", True, ["statisch:1"])):
    m = M("t74" + _n, th2=_th2, nlf=2, kombis=[["K1", "1", "1"]]); m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(6, -4)
    m.stab(a, b, aL=0.4, aR=0.3, nTeil=2); st = m.stab(b, c, aL=0.5, aR=0.6)
    m.lager(a, (0, 1, 1), kx=5000.0); m.d["elements"][-1]["node"]["phi"] = 20
    m.lager(c, (0, 1, 0)); m.d["elements"][-1]["node"]["phi"] = 30
    m.streckenlast(st, 1, 0, 10.0, 10.0); m.knotenlast(b, 1, 20.0, 0.0); m.knotenverformung(c, 2, uz="20")
    m.d["apptest"] = {"figuren": _fig}; m.save("t74" + _n + ".d2beam")

# T75: Bodenpressung bei Kombinationen nach Th. I. O. (V3.14.5), gezeichnet und in der Tabelle: Balken auf elastischer Bettung wie t15,
#      LF 1 Einzellast 100 kN in der Mitte (p = P·λ/2 = 50 kN/m), LF 2 Gleichlast 30 kN/m (p = 30 kN/m überall)
#      a: Th. I. O., K1 = 2·LF1, K2 = LF1 + LF2, 5 = alle Kombinationen; c: Materialeigenschaften nichtlinear, nur Kombinationen
for _n, _nl, _fig in (("a_bodenpressung_kombi", "0", [1, 2, 3, 4, 5]), ("c_bodenpressung_nichtlinear", "1", [1, 2])):
    m = M("t75" + _n, nlf=2, kombis=[["K1", "2", ""], ["K2", "1", "1"]]); m.d["matprop_flag"] = _nl
    a = m.knoten(0, 0); b = m.knoten(20, 0); st = m.stab(a, b, nTeil=40, k0=192000.0); m.lager(a, (1, 0, 0))
    m.einzellast(st, 1, 10.0, 100.0); m.streckenlast(st, 2, 0, 30.0, 30.0)
    m.d["apptest"] = {"figuren": [f"bodenpressung:{i}" for i in _fig]}; m.save("t75" + _n + ".d2beam")
#      b: Schichtenstab, Gleichlast 10 kN/m, K1 = 2·LF1: p = 20 kN/m überall
m = schicht_modell("t75b", 4, wichte=0); m.d["combination"] = [["K1", "2"]]; m.d["ncombinations"] = 1
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, k0=1000); m.schicht(st); m.lager(a, (1, 0, 0)); m.streckenlast(st, 1, 0, 10.0, 10.0)
m.d["apptest"] = {"figuren": ["bodenpressung:1", "bodenpressung:2"]}; m.save("t75b_bodenpressung_schichtenstab.d2beam")

# T76: starre Stabenden in den Verformungen der Bauzustände (V3.14.6): schräger Stiel A(0,0)-B(1,-4) mit starren Enden, K1: H = 50 kN,
#      V = 20 kN am Kopf; K2 (Ausgang K1): Riegel B-C(6,-4) in zwei Teilungen und Stütze C-D(6,0) mit starren Enden eingebaut, noch ohne
#      Last; K3 (Ausgang K2): Streckenlast. a: Sollage, b: Lage folgt, c: Sollage ohne Versatz, d: Sollage nach Th. II. O.
#      e: wie a, aber die Streckenlast schon in der Phase des Einbaus (K2): Zuwachs von K2 wie der von K3 bei a
for _n, _einbau, _versatz, _th2 in (("a_bau_starr_soll", "soll", True, False), ("b_bau_starr_lage", "lage", True, False),
                                    ("c_bau_starr_ohne_versatz", "soll", False, False), ("d_bau_starr_th2", "soll", True, True),
                                    ("e_bau_starr_einbau_mit_last", "soll", True, False)):
    m = M("t76" + _n, th2=_th2, nlf=2, kombis=[["Stiel", "1", ""], ["Riegel", "", ""], ["Last", "", "1"]]); m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
    m.stab(a, b, aL=0.4, aR=0.3); st = m.stab(b, c, aL=0.5, aR=0.6, nTeil=2); m.stab(c, d, aL=0.3)
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0))
    m.knotenlast(b, 1, 50.0, 20.0); m.streckenlast(st, 2, 0, 20.0, 20.0)
    m.d["kombination_nl"] = [bau(knl(), ein="1"), bau(knl(ausgang=1), ein="2-3", einbau=_einbau), bau(knl(ausgang=2))]
    if not _versatz: m.d["bau_versatz"] = False
    if _n.startswith("e"): m.d["combination"][1][2] = "1"; m.d["combination"][2][2] = ""
    m.d["apptest"] = {"figuren": ["zuwachs:2"] if _n.startswith("e") else ["statisch:1", "statisch:2", "statisch:3", "zuwachs:3"]}; m.save("t76" + _n + ".d2beam")
# T77: Th. II. O. in Laststufen (V3.14.6; vorher NaN, „keine Konvergenz“): Kragstütze L = 4 m (EI = 48000) mit Fachwerkstab am Kopf,
#      V = 1000 kN, H = 10 kN; K1 in 4 Schritten (als erste Kombination, sonst trat der Fehler nicht auf), K2 in einem Schritt: gleiche Ergebnisse
m = M("t77", th2=True, nlf=1, kombis=[["K1", "1"], ["K2", "1"]]); qs(m, "fw", 30000, 1.0, 1.0)
a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(3, -4)
m.stab(a, b, nTeil=2); st = m.stab(b, c); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"
m.lager(a, (1, 1, 1)); m.lager(c, (1, 1, 0)); m.knotenlast(b, 1, 10.0, 1000.0)
m.d["matprop_flag"] = "1"; m.d["kombination_nl"] = [knl(n=4), knl()]; m.save("t77_th2_laststufen.d2beam")
# T78: Th. II. O., Abtriebskraft N·a·φ an den starren Enden (V3.14.7). Kragstütze: elastisch l = 3 m (EI = 48000), starr b = 1 m am
#      belasteten Kopf, 8 Elemente; geschlossene Lösung in pruefen.py (Knicken: k b tan(k l) = 1)
#      a: schräge Stütze (0,0)-(2.4,-3.2), P = 1000 kN längs, H = 10 kN quer, K2 in 3 Laststufen (Kombinationen nichtlinear)
#      b: senkrecht, nur P, Schiefstellung 20 mm am Kopf aus der Knickfigur: Zuwachs u = 20/(α - 1)
#      c: Pendelstab 1 + 3 + 1 m mit starren Enden an beiden Gelenklagern, Gleichlast auf dem elastischen Teil: M = 0 an den Lagern
#      d: wie a senkrecht als Schichtenstab 4 (linear, EI = 540000), P = 10000 kN
#      e: Schichtenstab nichtlinear (Stahlbeton), P = 500 kN, H = 10 kN in 4 Laststufen: Gleichgewicht am verformten System
#      f: starres Ende 1 m am eingespannten Fuß, vorgegebene Fußverdrehung 5 mrad, P = 1000 kN
#      g: wie a senkrecht, masselos mit 10 t am Kopf, Eigenfrequenz mit K − K_G
def stuetze78(name, bx=0.0, bz=-4.0, aL=0, aR=1.0, nlf=1, kombis=None, nTeil=8, th2=True):
    m = M("t78" + name, th2=th2, nlf=nlf, kombis=kombis or [["K1"] + ["1"] * nlf]); m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(bx, bz); st = m.stab(a, b, aL=aL, aR=aR, nTeil=nTeil)
    return m, a, b, st
m, a, b, st = stuetze78("a", 2.4, -3.2, kombis=[["K1", "1"], ["K2", "1"]]); m.lager(a, (1, 1, 1)); m.d["matprop_flag"] = "1"
m.knotenlast(b, 1, -600.0 + 8.0, 800.0 + 6.0); m.d["kombination_nl"] = [knl(), knl(n=3)]
m.d["apptest"] = {"figuren": ["starr_moment:1", "starr_moment:2"]}; m.save("t78a_starr_kragstuetze.d2beam")
m, a, b, st = stuetze78("b"); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1000.0)
m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "20"; m.save("t78b_starr_schiefstellung.d2beam")
m, a, b, st = stuetze78("c", 0.0, -5.0, aL=1.0); m.lager(a, (1, 1, 0)); m.lager(b, (1, 0, 0))
m.knotenlast(b, 1, 0.0, 1000.0); m.streckenlast(st, 1, 0, 10.0, 10.0)
m.d["apptest"] = {"figuren": ["starr_moment:1"]}; m.save("t78c_starr_pendelstab.d2beam")
m = schicht_modell("t78d", 7, wichte=0, kombis=[["K1", "1"]]); m.d["THIIO_flag"] = "1"; m.d["eig_solver"] = "0"
m.d["schichtquerschnitte"][0].update({"name": "R100/60", "zeilen": [{"b": 100, "z": 0}, {"b": 100, "z": 60}], "Ecm": 30000})
a = m.knoten(0, 0); b = m.knoten(0, -4); st = m.stab(a, b, aR=1.0, nTeil=4); m.schicht(st); st["name_querschnitt"] = "R100/60"
m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 100.0, 10000.0); m.save("t78d_starr_schichtenstab.d2beam")
m = nl_th2("t78e", 4, 6, 4.0, 0.0, n=4); _st = [x for x in m.d["elements"] if x["className"] == "TCAD_Stab"][0]; _st["aR"] = 1.0
m.d["elements"] = [x for x in m.d["elements"] if x["className"] != "TCAD_Lager"]
for _k in m.d["cadNodes"]: _k["nel"] = 1
m.lager(0, (1, 1, 1)); m.knotenlast(1, 1, -500.0, 10.0); m.d["apptest"] = {"figuren": ["starr_moment:1"]}; m.save("t78e_starr_schicht_nl.d2beam")
m, a, b, st = stuetze78("f", aL=1.0, aR=0); m.lager(a, (1, 1, 1)); m.knotenverformung(a, 1, phi="5"); m.knotenlast(b, 1, 0.0, 1000.0)
m.d["apptest"] = {"figuren": ["starr_moment:1"]}; m.save("t78f_starr_fussverdrehung.d2beam")
m, a, b, st = stuetze78("g", th2=False); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1000.0); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1
knotenmasse(m, b, 10.0, 1.0e-6); m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1; m.save("t78g_starr_dyn_kg.d2beam")
# T79: Stabvorverformung an den starren Enden (V3.14.8): Pendelstab 1 + 3 + 1 m wie t78c, P = 1000 kN, Parabel mit Stich 20 mm von Knoten
#      zu Knoten, eingegeben als Ordinaten am elastischen Teil; geschlossene Lösung in pruefen.py
#      a: schräg, ein Stab; b: waagerechter Strang aus zwei Stäben (einer umgekehrt, starre Enden auch am Zwischenknoten), über die
#      Bedienung angelegt; c: Schichtenstab linear (EI = 540000, P = 10000); d, e: Schichtenstab 1 und 4 nichtlinear (P = 500)
def w79(s, L=5.0, f=20.0):
    return 4.0 * f * s / L * (1.0 - s / L)
_FIG79 = {"figuren": ["vorverformung:1", "gesamt:1", "starr_moment:1"]}
m, a, b, st = stuetze78("a", 3.0, -4.0, aL=1.0); m.vorverformung(st, 1, w79(1.0), w79(2.5), w79(4.0), eingabeart=1)
m.lager(a, (1, 1, 0)); m.lager(b, (1, 0, 0)); m.d["elements"][-1]["node"]["phi"] = -math.degrees(math.atan2(3.0, 4.0)); m.knotenlast(b, 1, -600.0, 800.0)
m.d["apptest"] = _FIG79; m.save("t79a_vorverformung_starr.d2beam")
m = M("t79b", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(2.0, 0); c = m.knoten(5.0, 0)
m.stab(a, b, aL=0.5, aR=0.3, nTeil=4); m.stab(c, b, aL=0.6, aR=0.4, nTeil=6)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.knotenlast(c, 1, -1000.0, 0.0)
m.d["apptest"] = {**_FIG79, "strang": {"staebe": [0, 1], "lf": 1, "w0a": 0, "w0m": 20, "w0e": 0, "eingabeart": 0}}
m.save("t79b_vorverformung_starr_strang.d2beam")
m = schicht_modell("t79c", 7, wichte=0, kombis=[["K1", "1"]]); m.d["THIIO_flag"] = "1"; m.d["eig_solver"] = "0"
m.d["schichtquerschnitte"][0].update({"name": "R100/60", "zeilen": [{"b": 100, "z": 0}, {"b": 100, "z": 60}], "Ecm": 30000})
a = m.knoten(0, 0); b = m.knoten(0, -5); st = m.stab(a, b, aL=1.0, aR=1.0, nTeil=4); m.schicht(st); st["name_querschnitt"] = "R100/60"
m.vorverformung(st, 1, w79(1.0), w79(2.5), w79(4.0), eingabeart=1)
m.lager(a, (1, 1, 0)); m.lager(b, (1, 0, 0)); m.knotenlast(b, 1, 0.0, 10000.0); m.d["apptest"] = _FIG79; m.save("t79c_vorverformung_starr_schicht.d2beam")
for _n, _typ, _teil in (("d_vorverformung_starr_schicht_nl", 4, 6), ("e_vorverformung_starr_schicht4_nl", 7, 2)):
    m = nl_th2("t79" + _n[0], _typ, _teil, 5.0, 0.0, N=-500.0, n=4); _st = [x for x in m.d["elements"] if x["className"] == "TCAD_Stab"][0]; _st["aL"] = _st["aR"] = 1.0
    m.vorverformung(_st, 1, w79(1.0), w79(2.5), w79(4.0), eingabeart=1); m.d["apptest"] = _FIG79; m.save("t79" + _n + ".d2beam")
# T80: starre Stabenden in Knickfigur, Schiefstellung und dynamischer Eigenform (V3.14.9): Rahmen wie t74, Stütze oben und Riegel mit
#      starren Enden am gemeinsamen Knoten, Rollenlager 30°, Fachwerkstab mit stehen gebliebenem aL; a: Th. II. O., b: Dynamik mit Animation
for _n in ("a_starr_knickfigur", "b_starr_dyn_eigenform"):
    m = M("t80" + _n, th2=_n.startswith("a"), nlf=1, kombis=[["K1", "1"]]); m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(6, -4); d = m.knoten(4, 0)
    m.stab(a, b, aL=0.4, aR=0.3, nTeil=2); m.stab(b, c, aL=0.5, aR=0.6, nTeil=2)
    st = m.stab(d, c); st["stabTyp"] = 1; st["aL"] = 0.5
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.d["elements"][-1]["node"]["phi"] = 30
    m.knotenlast(b, 1, 0.0, 100.0)
    if _n.startswith("a"):
        m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"
        m.d["apptest"] = {"figuren": ["knickfigur", "schiefstellung"]}
    else:
        m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2
        m.d["apptest"] = {"figuren": ["dyn_eigenform", "dyn_animation"]}
    m.save("t80" + _n + ".d2beam")

# T81: System ohne Masse (V3.14.10): Meldung statt willkürlicher Eigenformen mit Frequenz ∞. Kragarm 4 m
#      a: ohne Wichte und Knotenmasse, je Eigenwertlöser, mit PDF; b: Knotenmasse nur an der Einspannung; c: Mindestmasse 1 kg, keine Meldung
def kragarm81(name, stadyn="1", eig="0"):
    m = M(name, nlf=1); m.d["version"] = 13; m.d["stadyn"] = stadyn; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = eig
    a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 10.0)
    return m, a, b
m, a, b = kragarm81("t81a"); m.d["apptest"] = {"pdf": True}; m.save("t81a_keine_masse_gsl.d2beam")
m, a, b = kragarm81("t81a2", eig="1"); m.save("t81a2_keine_masse_vektoriteration.d2beam")
m, a, b = kragarm81("t81a3", eig="2"); m.save("t81a3_keine_masse_arpack.d2beam")
m, a, b = kragarm81("t81b"); knotenmasse(m, a, 10.0, 1.0); m.save("t81b_masse_nur_im_lager.d2beam")
m, a, b = kragarm81("t81c"); m.d["minMass"] = "1.0"; m.save("t81c_mindestmasse.d2beam")
#      d: Zeitverlauf modal: nicht gerechnet; e: Zeitintegration ohne Dämpfung, Kugelstoß wie t68d: wird gerechnet; f: statisch + Erdbeben
m, a, b = kragarm81("t81d"); m.d["zeitverlauf"] = zv(kraft_lf=1, dt=0.01, dauer=1.0, kontrollknoten="2", kontroll_richtung=1); m.save("t81d_keine_masse_zeitverlauf.d2beam")
m, a, b = kragarm81("t81e"); zi_stoss(m, stoss(), dauer=0.345, dt=0.0005); m.save("t81e_keine_masse_stoss.d2beam")
m, a, b = kragarm81("t81f", stadyn="2"); m.d["antwortspektrum"] = as_modal("DIN4149", DIN_Z3_CS, {"aktiv": True}); m.save("t81f_keine_masse_erdbeben.d2beam")

# T82: mehr Eigenformen verlangt als Freiheitsgrade mit Masse (V3.14.11): Kragarm 4 m, Knotenmasse 10 t ohne Drehmasse am Kopf = 2 Freiheitsgrade
#      mit Masse (u, w), φ ohne. a: 5 verlangt, je Eigenwertlöser; b: genau 2, kein Hinweis; c: Ersatzkraftverfahren (rechnet zweimal);
#      d: modaler Zeitverlauf mit Sprunglast; e: Stab mit Wichte, geteilt, mit Gelenk (Zusatzfreiheitsgrad), 50 verlangt
def kopfmasse82(name, neigv, stadyn="1", eig="0"):
    m, a, b = kragarm81(name, stadyn=stadyn, eig=eig); m.d["dyn_neigv"] = neigv; knotenmasse(m, b, 10.0, 0.0)
    return m, a, b
m, a, b = kopfmasse82("t82a", 5); m.d["apptest"] = {"pdf": True}; m.save("t82a_eigenformen_gsl.d2beam")
m, a, b = kopfmasse82("t82a2", 5, eig="1"); m.save("t82a2_eigenformen_vektoriteration.d2beam")
m, a, b = kopfmasse82("t82a3", 5, eig="2"); m.save("t82a3_eigenformen_arpack.d2beam")
m, a, b = kopfmasse82("t82b", 2); m.save("t82b_eigenformen_genau.d2beam")
m, a, b = kopfmasse82("t82c", 5, stadyn="2"); m.d["antwortspektrum"] = as_spektrum("DIN4149", DIN_Z3_CS); m.save("t82c_eigenformen_erdbeben.d2beam")
m, a, b = kopfmasse82("t82d", 5); m.d["zeitverlauf"] = zv(kraft_lf=1, xi=0.0, dt=0.001, dauer=1.0, tabelle_k=100, kontrollknoten="2", kontroll_richtung=1)
m.save("t82d_eigenformen_zeitverlauf.d2beam")
m = M("t82e", nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 50; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
a = m.knoten(0, 0); b = m.knoten(4, 0); c = m.knoten(8, 0); m.stab(a, b, nTeil=2); m.stab(b, c, gelenk=(0, 0, 1, 0, 0, 0), nTeil=2)
m.lager(a, (1, 1, 1)); m.lager(c, (0, 1, 0)); m.save("t82e_eigenformen_gelenk.d2beam")
#      e2: ARPACK, genau alle 12 verlangt (kann ARPACK nicht, d2beam nimmt GSL); e3: ARPACK mit 11
m.d["eig_solver"] = "2"; m.d["dyn_neigv"] = 12; m.save("t82e2_eigenformen_arpack_alle.d2beam")
m.d["dyn_neigv"] = 11; m.save("t82e3_eigenformen_arpack_elf.d2beam")

# T83: Animation des Stoßkörpers und Achsen der Zeitverlaufsdiagramme (V3.14.12)
# a: Kugel 100 kg fällt 0,5 m auf einen Einfeldträger 2 x 5 m (Beispiel des Nutzers, Dauer gekürzt): Körper und Träger im selben Maßstab
m = M("t83a", nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "2"; m.d["drehmasse"] = "false"
m.d["qswerte"] = [["R", "mat-1", 30000, 160000, 1200, 40, 30, 1, 25, 0, 0.3, 20, 1.0e-05, 0, 0, 0, 0, 0, 1]]
a = m.knoten(0, 0); c = m.knoten(5, 0); b = m.knoten(10, 0)
m.stab(a, c, qs="R", nTeil=1); m.stab(c, b, qs="R", nTeil=1); m.lager(a, (1, 1, 0)); m.lager(b, (1, 1, 0))
zi(m, xi=5.0, dt=0.01, dauer=2.0, tabelle_k=10, verfahren="hht", kontrollknoten="2", kontroll_richtung=1, stoss=stoss())
m.d["apptest"] = {"stoss_bild": [0.0, 0.1, 0.2, 0.3, 0.36, 0.4, 0.5, 0.6, 0.7], "achsen": [0.36, 0.44], "pdf": True}; m.save("t83a_stoss_animation_kugel.d2beam")
# b: Pkw prallt waagerecht an den Kopf und fliegt danach frei weg: das darf den Maßstab nicht verkleinern
m = kragarm_masse("t83b", 10.0); zi_stoss(m, stoss(**_PKW, **_POLY), dauer=0.6); m.d["zeitverlauf"].update(kontroll_richtung=0)
m.d["apptest"] = {"stoss_bild": [0.0, 0.5, 0.6], "achsen": [0.02, 0.05]}; m.save("t83b_stoss_animation_pkw.d2beam")
# c: ohne Stoßkörper, w am Kontrollknoten: Pfeil nach unten auch hier, Lagerkraft und Bodenbeschleunigung nach oben
m = sdof("t83c", last=False); zi(m, **_SPITZE, **_U0, xi=0.0, dt=0.01, dauer=1.0, tabelle_k=10, boden="generator", boden_richtung=0,
                                 boden_f={"form": "sinus", "amplitude": 1.0, "td": 0.5, "perioden": 1, "tabelle": ""})
m.d["apptest"] = {"achsen": [0.0]}; m.save("t83c_achsen_ohne_stoss.d2beam")

# T85: Sturm-Kontrolle der Eigenwerte von ARPACK (V3.14.14) und der simultanen Vektoriteration (V3.14.15), je Modell alle drei Löser
#      a: drei gleiche, nicht verbundene Kragarme = dreifache Eigenfrequenzen, 3 verlangt; a2: vier Kragarme, 8 verlangt
def paar85(name, m):
    m.d["eig_solver"] = "0"; m.save(name + "_gsl.d2beam")
    m.d["eig_solver"] = "1"; m.save(name + "_vektor.d2beam")
    m.d["eig_solver"] = "2"; m.save(name + "_arpack.d2beam")
def kragarme85(name, anzahl, neigv):
    m = M(name, nlf=1); m.d["version"] = 13; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = neigv; m.d["drehmasse"] = "false"
    m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    for i in range(anzahl):
        a = m.knoten(0, 3 * i); b = m.knoten(4, 3 * i); m.stab(a, b, nTeil=6); m.lager(a, (1, 1, 1))
    return m
paar85("t85a_sturm_drei_kragarme", kragarme85("t85a", 3, 3))
paar85("t85a2_sturm_vier_kragarme", kragarme85("t85a2", 4, 8))
#      b: Kragarm mit 8 Knotenmassen ohne Drehmasse (16 Freiheitsgrade mit Masse), 10 verlangt: ARPACK lieferte nur 0 Hz
m = M("t85b", nlf=1); m.d["version"] = 13; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 10
_k = [m.knoten(0.5 * i, 0) for i in range(9)]
for i in range(8): m.stab(_k[i], _k[i + 1]); knotenmasse(m, _k[i + 1], 1.0, 0.0)
m.lager(_k[0], (1, 1, 1)); paar85("t85b_sturm_punktmassen", m)
#      Knicklast (Kragstützen 4 m): c: Druck- und Zugstütze nebeneinander, kein Hinweis; d: durch einen Riegel zum Rahmen verbunden,
#      Schiefstellung aus der Eigenform, kein Hinweis; e: nur Zug, α_cr = ∞ (vorher 0,00); f: drei gleiche Stützen, 3 verlangt;
#      g: eine Stütze mit 2 Elementen, 3 verlangt
def stuetzen85(name, neigv, F1, F2, riegel=False):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["version"] = 13; m.d["neigv"] = neigv
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(3, 0); d = m.knoten(3, -4)
    m.stab(a, b, nTeil=6); m.stab(c, d, nTeil=6); m.lager(a, (1, 1, 1)); m.lager(c, (1, 1, 1))
    if riegel: m.stab(b, d, nTeil=2)
    m.knotenlast(b, 1, 0.0, F1); m.knotenlast(d, 1, 0.0, F2)
    return m
paar85("t85c_sturm_knicken", stuetzen85("t85c", 3, 100.0, -500.0))
m = stuetzen85("t85d", 2, 300.0, -400.0, riegel=True); m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "20"; m.knotenlast(1, 1, 5.0, 0.0); paar85("t85d_sturm_rahmen", m)
paar85("t85e_sturm_nur_zug", stuetzen85("t85e", 1, -100.0, -500.0))
def knicken85(name, anzahl, neigv, nTeil):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["version"] = 13; m.d["neigv"] = neigv
    for i in range(anzahl):
        a = m.knoten(3 * i, 0); b = m.knoten(3 * i, -4); m.stab(a, b, nTeil=nTeil); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 100.0)
    return m
paar85("t85f_sturm_drei_stuetzen", knicken85("t85f", 3, 3, 6))
paar85("t85g_sturm_zwei_elemente", knicken85("t85g", 1, 3, 2))
#      h: drei fast gleich lange Kragarme (Eigenwerte 0,1 % auseinander), 2 verlangt; i: Vektoriteration mit nur 2 Iterationen
def fast_gleich85(name, neigv, schritt):
    m = kragarme85(name, 0, neigv)
    for i in range(3):
        a = m.knoten(0, 3 * i); b = m.knoten(4 + schritt * i, 3 * i); m.stab(a, b, nTeil=6); m.lager(a, (1, 1, 1))
    return m
paar85("t85h_sturm_fast_gleich", fast_gleich85("t85h", 2, 0.001))
m = kragarme85("t85i", 2, 4); m.d["niter_neigv"] = "2"; m.d["eig_solver"] = "1"; m.save("t85i_sturm_zwei_iterationen.d2beam")
m = knicken85("t85i2", 2, 2, 6); m.d["niter_neigv"] = "2"; m.d["eig_solver"] = "1"; m.save("t85i2_sturm_knicken_zwei_iterationen.d2beam")

# T86: Aufwärmen der Eigenwertlöser nach dem Laden (V3.14.16): 60 Läufe je Löser, Eigenwerte der Federkette, danach ein Kragarm mit ARPACK
m = kragarme85("t86", 1, 3); m.d["eig_solver"] = "2"; m.d["apptest"] = {"aufwaermen": True}; m.save("t86_aufwaermen.d2beam")

# T87: kinematische Systeme, Starrkörperbewegungen im Dialog (V3.14.18). a: Rahmen mit vier Gelenken (a2: Th. II. O., a3: Dynamik,
#      a4: starre Stabenden), b: Fachwerkfeld ohne Diagonale, c: Stab auf einem Rollenlager (2-fach), c2: ohne Lager in x und z, nur
#      an der Verdrehung gehalten (2-fach), d: frei drehbarer Knoten, e: Rollenlager um 90° gedreht, f: Querkraftgelenk, f2: Normalkraftgelenk,
#      g: schräger Kragarm mit 100 Elementen (nicht kinematisch), h: Rahmen mit 2 Gelenken (nicht kinematisch), i: Rahmen ohne Horizontallast
_MG = (0, 0, 1, 0, 0, 1)
def rahmen87(name, riegel=_MG, H=10.0, th2=False, starr=0.0):
    m = M(name, nlf=1, th2=th2, kombis=[["K1", "1"]] if th2 else None)
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
    m.stab(a, b, aL=starr, aR=starr); m.stab(b, c, aL=starr, aR=starr, gelenk=riegel, nTeil=2); m.stab(d, c, aL=starr, aR=starr)
    m.lager(a, (1, 1, 0)); m.lager(d, (1, 1, 0)); m.knotenlast(b, 1, H, 20.0); m.knotenlast(c, 1, 0.0, 20.0)
    return m
rahmen87("t87a").save("t87a_kinematik_rahmen.d2beam")
rahmen87("t87a2", th2=True).save("t87a2_kinematik_th2.d2beam")
m = rahmen87("t87a3"); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.save("t87a3_kinematik_dynamik.d2beam")
rahmen87("t87a4", starr=0.5).save("t87a4_kinematik_starre_enden.d2beam")
m = M("t87b"); _k = [m.knoten(0, 0), m.knoten(3, 0), m.knoten(3, -3), m.knoten(0, -3)]
for _i, _j in ((0, 1), (1, 2), (2, 3), (3, 0)): m.stab(_k[_i], _k[_j])["stabTyp"] = 1
m.lager(_k[0], (1, 1, 0)); m.lager(_k[1], (0, 1, 0)); m.knotenlast(_k[2], 1, 5.0, 10.0); m.save("t87b_kinematik_fachwerk.d2beam")
def stab87(name, lager_a, lager_b=None, gelenk=(0,) * 6, phi_b=0.0):
    m = M(name); a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b, gelenk=gelenk, nTeil=2); m.lager(a, lager_a)
    if lager_b:
        m.lager(b, lager_b); m.d["elements"][-1]["node"]["phi"] = phi_b
    m.knotenlast(b, 1, 1.0, 10.0); return m
stab87("t87c", (0, 1, 0)).save("t87c_kinematik_rolle.d2beam")
stab87("t87c2", (0, 0, 1)).save("t87c2_kinematik_drehfest.d2beam")
m = M("t87d"); _k = [m.knoten(4 * i, 0) for i in range(3)]; m.stab(_k[0], _k[1], gelenk=(0, 0, 0, 0, 0, 1)); m.stab(_k[1], _k[2], gelenk=(0, 0, 1, 0, 0, 0))
m.lager(_k[0], (1, 1, 1)); m.lager(_k[1], (0, 1, 0)); m.lager(_k[2], (0, 1, 1)); m.knotenlast(_k[1], 1, 1.0, 10.0); m.save("t87d_kinematik_drehknoten.d2beam")
stab87("t87e", (1, 1, 0), (0, 1, 0), phi_b=90.0).save("t87e_kinematik_lager_gedreht.d2beam")
stab87("t87f", (1, 1, 1), gelenk=(0, 1, 0, 0, 0, 0)).save("t87f_kinematik_querkraftgelenk.d2beam")
stab87("t87f2", (1, 1, 1), gelenk=(1, 0, 0, 0, 0, 0)).save("t87f2_kinematik_normalkraftgelenk.d2beam")
m = M("t87g"); a = m.knoten(0, 0); b = m.knoten(6, -8); m.stab(a, b, nTeil=100); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1.0); m.save("t87g_schraeger_kragarm.d2beam")
rahmen87("t87h", riegel=(0,) * 6).save("t87h_zweigelenkrahmen.d2beam")
rahmen87("t87i", H=0.0).save("t87i_kinematik_ohne_h.d2beam")

# T88: Stabendgrößen im Zeitverlauf mit den Trägheitskräften der Stabmasse (V3.15.0): kein Moment am gelenkigen Lager, keine Sprünge
#      zwischen den Elementen. a: Kugel auf Einfeldträger (Beispiel des Nutzers), a4: Stäbe in 4 Elemente geteilt, b/b4: Schichtenstab,
#      c: zentrale Differenzen, d: modal mit Sprunglast und nur 3 Eigenformen, e: modal mit Bodenbeschleunigung in z, f: dasselbe mit
#      HHT-α, g: Rahmen wie t69i (starre Enden, Gelenk, Fachwerkstab, Drehträgheit) modal, h: Ausschwingen in der 1. Eigenform
_R88 = ["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 25, 0, 0.3, 20, 0.00001, 0, 0, 0, 0, 0, 1]
_ZT88 = [0.33, 0.35, 0.4, 0.5, 0.7]
def traeger88(name, nTeil=1, zeiten=_ZT88):
    m = M(name, nlf=1); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["qswerte"] = [list(_R88)]; m.d["drehmasse"] = "false"
    a = m.knoten(0, 0); b = m.knoten(5, 0); c = m.knoten(10, 0); m.stab(a, b, nTeil=nTeil); m.stab(b, c, nTeil=nTeil)
    m.lager(a, (1, 1, 0)); m.lager(c, (1, 1, 0)); m.d["apptest"] = {"zv_zeiten": list(zeiten)}
    return m
_KU88 = dict(xi=5.0, dt=0.01, dauer=1.0, tabelle_k=10, verfahren="hht")
for _n, _t in (("t88a_kugel_traeger", 1), ("t88a4_kugel_traeger_geteilt", 4)):
    m = traeger88(_n, _t); zi_stoss(m, stoss(), **_KU88); m.save(_n + ".d2beam")
for _n, _t in (("t88b_kugel_schichtenstab", 1), ("t88b4_kugel_schichtenstab_geteilt", 4)):
    m, a, b, st = dyn_schicht(_n, 6, 10.0); st["nTeil"] = 2 * _t
    m.d["apptest"] = {"zv_zeiten": list(_ZT88)}
    zi(m, kontrollknoten="", kraft_lf=0, anfang_lf=0, xi=5.0, dt=0.001, dauer=0.8, tabelle_k=100, boden="generator", boden_richtung=1,
       boden_f={"form": "halbsinus", "amplitude": 5.0, "td": 0.1, "perioden": 1, "tabelle": ""}); m.save(_n + ".d2beam")
m = traeger88("t88c", 4); zi_stoss(m, stoss(), dauer=1.0, tabelle_k=100, verfahren="zentral", dt_auto=True, dt_ausgabe=0.001); m.save("t88c_kugel_zentrale_differenzen.d2beam")
_SP88 = dict(kontrollknoten="2", kontroll_richtung=1)
_ZM88 = [0.01, 0.05, 0.13, 0.4]
m = traeger88("t88d", 3, _ZM88); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 3; m.knotenlast(1, 1, 0.0, 10.0)
m.d["zeitverlauf"] = zv(kraft_lf=1, xi=5.0, dt=0.001, dauer=0.5, tabelle_k=50, **_SP88); m.save("t88d_modal_sprunglast.d2beam")
_BO88 = dict(boden="generator", boden_richtung=1, boden_f={"form": "halbsinus", "amplitude": 5.0, "td": 0.1, "perioden": 1, "tabelle": ""})
m = traeger88("t88e", 3, _ZM88); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 4
m.d["zeitverlauf"] = zv(xi=5.0, dt=0.001, dauer=0.5, tabelle_k=50, **_BO88, **_SP88); m.save("t88e_modal_boden.d2beam")
m = traeger88("t88f", 3, _ZM88); m.d["dyn_neigv"] = 4; zi(m, xi=5.0, dt=0.001, dauer=0.5, tabelle_k=50, verfahren="hht", **_BO88, **_SP88); m.save("t88f_zi_boden.d2beam")
m = M("t88g", nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 6; m.d["eig_solver"] = "0"; m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.d["drehmasse"] = "true"
a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(5, -4); d = m.knoten(5, 0)
m.stab(a, b, aR=0.2, nTeil=4); m.stab(b, c, aL=0.3, aR=0.3, nTeil=4, gelenk=(0, 0, 1, 0, 0, 0)); m.stab(d, c, aR=0.2, nTeil=4)
st = m.stab(a, c); st["stabTyp"] = 1; m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0)); m.d["apptest"] = {"zv_zeiten": _ZM88}
m.d["zeitverlauf"] = zv(xi=5.0, dt=0.001, dauer=0.5, tabelle_k=50, **{**_BO88, "boden_richtung": 0}, **{**_SP88, "kontroll_richtung": 0}); m.save("t88g_modal_rahmen.d2beam")
m = traeger88("t88h", 1, [0.05]); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1
m.d["zeitverlauf"] = zv(anfang_lf=0, anfang_knoten="2", anfang_richtung=1, anfang_wert=10.0, xi=0.0, dt=0.001, dauer=0.5, tabelle_k=50, **_SP88); m.save("t88h_modal_ausschwingen.d2beam")

# T89: Multimodales Antwortspektrumverfahren mit Stabmasse (V3.15.0): Stabendgrößen mit den Trägheitskräften -ω² M_e φ. a, a4: Kragstütze
#      mit einem und vier Elementen, b: Zweigelenkrahmen mit 20 t am Riegel, c: Einfeldträger mit nur einem Element, Vertikalkomponente
#      (von Hand), d: Rahmen mit starren Enden, Gelenk, Fachwerkstab und Drehträgheit, e: Schichtenstab, Vertikalkomponente
def mm89(m, neigv, vertikal=False):
    m.d["version"] = 13; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = neigv; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
    kw = dict(vertikal=True, qv="1.0", kombination="30") if vertikal else {}
    m.d["antwortspektrum"] = as_modal("NA2011", NA_Z2_CR, None, **kw); m.d["apptest"] = {"multimodal": True}
for _n, _t, _ne in (("t89a_mm_kragstuetze", 1, 3), ("t89a4_mm_kragstuetze_geteilt", 4, 4)):
    m = M(_n, nlf=1); mm89(m, _ne); m.d["qswerte"] = [list(_R88)]
    a = m.knoten(0, 0); b = m.knoten(0, -6); m.stab(a, b, nTeil=_t); m.lager(a, (1, 1, 1)); m.save(_n + ".d2beam")
m = M("t89b", nlf=1); mm89(m, 4); m.d["qswerte"] = [list(_R88)]
a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
m.stab(a, b, nTeil=2); m.stab(b, c, nTeil=2); m.stab(d, c, nTeil=2); m.lager(a, (1, 1, 0)); m.lager(d, (1, 1, 0))
knotenmasse(m, b, 10.0, 0.0); knotenmasse(m, c, 10.0, 0.0); m.save("t89b_mm_zweigelenkrahmen.d2beam")
m = M("t89c", nlf=1); mm89(m, 3, True); m.d["qswerte"] = [list(_R88)]
a = m.knoten(0, 0); b = m.knoten(10, 0); m.stab(a, b); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.save("t89c_mm_ein_element_vertikal.d2beam")
m = M("t89d", nlf=1); mm89(m, 6); m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]; m.d["drehmasse"] = "true"
a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(5, -4); d = m.knoten(5, 0)
m.stab(a, b, aR=0.2, nTeil=4); m.stab(b, c, aL=0.3, aR=0.3, nTeil=4, gelenk=(0, 0, 1, 0, 0, 0)); m.stab(d, c, aR=0.2, nTeil=4)
st = m.stab(a, c); st["stabTyp"] = 1; m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0)); m.save("t89d_mm_rahmen_starre_enden.d2beam")
m, a, b, st = dyn_schicht("t89e", 6, 10.0); st["nTeil"] = 4; mm89(m, 6, True); m.save("t89e_mm_schichtenstab.d2beam")

# T90: Hinweis bei unsinnig großen Verschiebungen (V3.15.6). a: Riegel auf drei Pendelstützen, die mittlere um e = 1 cm versetzt (fast
#      kinematisch), a2: Last 0,001-fach, erst die Kombination ist zu groß, b: e = 1 m (kein Hinweis),
#      c, c2: Kragarm knapp über und unter der Grenze u = L/10, c3: c nach Th. II. O.
def pendel90(name, e, F, **kw):
    m = M(name, nlf=1, **kw)
    f = [m.knoten(0, 0), m.knoten(4 + e, 0), m.knoten(8, 0)]; k = [m.knoten(2, -3), m.knoten(4, -3), m.knoten(6, -3)]
    m.stab(k[0], k[1]); m.stab(k[1], k[2])
    for i in range(3): m.stab(f[i], k[i])["stabTyp"] = 1; m.lager(f[i], (1, 1, 0))
    m.knotenlast(k[0], 1, F, 0.0); return m
pendel90("t90a", 0.01, 10.0).save("t90a_fast_kinematisch.d2beam")
pendel90("t90a2", 0.01, 0.01, kombis=[["K1", "1"], ["K2", "1000"]]).save("t90a2_fast_kinematisch_kombination.d2beam")
pendel90("t90b", 1.0, 10.0).save("t90b_nicht_fast_kinematisch.d2beam")
F90 = 0.4 * 3.0 * 48000.0 / 4.0 ** 3        # u = F L³/(3 EI) = L/10 = 0,4 m
for _n, _f, _th2 in (("t90c_kragarm_ueber_grenze", 1.02, False), ("t90c2_kragarm_unter_grenze", 0.98, False), ("t90c3_kragarm_th2", 1.02, True)):
    m = M(_n, nlf=1, th2=_th2, kombis=[["K1", "1"]] if _th2 else None); a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, _f * F90); m.save(_n + ".d2beam")

# T70: Zeitintegration, Stufe 5 (V3.16.0): P-Δ mit N(t) und starre Lager mit Ausfall, Sollwerte aus nachrechnung/t70_nachrechnung.py
def stuetze70(name, P, H=0.0, **kw):
    """Kragstütze L = 4 m mit Kopfmasse 10 t, Lf 1: Druck P (und H) am Kopf"""
    m = M(name, nlf=1, kombis=[["K1", "1"]]); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["P_delta"] = "true"
    a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b, **kw); m.lager(a, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6); m.knotenlast(b, 1, H, P)
    m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1; return m
_KOPF70 = dict(kontrollknoten="2", kontroll_richtung=0, xi=0.0)
_U70 = dict(anfang_lf=0, anfang_knoten="2", anfang_richtung=0, anfang_wert=10.0)
# a: konstantes P = 1000 kN, wie t61a; a2: zentrale Differenzen
m = stuetze70("t70a", 1000.0); zi(m, **_KOPF70, **_U70, dt=0.001, dauer=1.0, tabelle_k=100)
m.d["apptest"] = {"pdf": True, "zv_zeiten": [0.5]}; m.save("t70a_zi_pdelta_konstant.d2beam")
m = stuetze70("t70a2", 1000.0); m.d["minMass"] = "1"; zi(m, **_KOPF70, **_U70, dauer=1.0, tabelle_k=100, **_AUTO); m.save("t70a2_zd_pdelta_konstant.d2beam")
# b: P schwankt durch senkrechte Bodenbeschleunigung mit der doppelten Eigenfrequenz, zeitweise Zug; b2: Ausgangszustand mit
#    H = 5 kN, b3: N bleibt konstant (Auswahl), b4: zentrale Differenzen
_BODEN70 = dict(boden="generator", boden_richtung=1, boden_f={"form": "sinus", "amplitude": 40.0,
    "td": math.pi / math.sqrt((2250.0 - 50.0) / 10.0), "perioden": 100, "tabelle": ""})
for _n, _H, _kw in (("t70b_zi_pdelta_n_veraenderlich", 0.0, {}), ("t70b2_zi_pdelta_ausgangszustand", 5.0, dict(ausgang_art="lastfall", ausgang_nr=1)),
                    ("t70b3_zi_pdelta_n_konstant", 0.0, {}), ("t70b4_zd_pdelta_n_veraenderlich", 0.0, None)):
    m = stuetze70(_n, 200.0, _H)
    if _n.startswith("t70b3"): m.d["dyn_N_verlauf"] = "konstant"
    if _kw is None: m.d["minMass"] = "1"; _kw = {**_AUTO, "dt_ausgabe": 0.0005}
    else: _kw = dict(dt=0.00025, dt_ausgabe=0.0005, **_kw)
    zi(m, **_KOPF70, **_U70, **_BODEN70, dauer=2.0, tabelle_k=500, **_kw); m.d["apptest"] = {"zv_zeiten": [0.25, 1.0]}; m.save(_n + ".d2beam")
# c: Fließgelenk am Fuß mit P-Δ (P = 200 kN), die Stütze driftet; c_ref: FNA mit konstantem N
for _n in ("t70c_zi_pdelta_fliessgelenk", "t70c_ref_fna_pdelta"):
    m = stuetze70(_n, 200.0, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None)); m.d["matprop_flag"] = "1"
    m.federkennlinie("Fuss", "M", 1.0e5, 40.0, -40.0)
    _kw = dict(**_KOPF70, dt=0.001, dauer=2.0, tabelle_k=250, boden="generator", boden_richtung=0,
               boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""})
    if _n.startswith("t70c_zi"): zi(m, **_kw)
    else: m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**_kw)
    m.save(_n + ".d2beam")
# d: Zweigelenkrahmen, beide Füße können abheben (starre Lager mit Ausfall), ständige Last 100 kN je Kopfknoten; d2: dazu P-Δ mit N(t);
#    d3: Stabmasse und Fundamente 1 t, das Aufsetzen ist ein plastischer Stoß, d3b: HHT-α mit Δt = 0,001 s; d4: ohne Ausgangszustand (Hinweis); d5: zentrale Differenzen und
#    d6: modal (Lager bleiben starr, Hinweis)
def rahmen70(name, masse=False):
    m = M(name, nlf=1, kombis=[["K1", "1"]]); m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"; m.d["matprop_flag"] = "1"; m.d["P_delta"] = "true"
    if masse: m.d["qswerte"] = [QS[:8] + [25] + QS[9:]]
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(4, -4); d = m.knoten(4, 0)
    m.stab(a, b); m.stab(b, c); m.stab(d, c)
    for k in (a, d):
        m.lager(k, (1, 1, 0), ausfall=(0, -1, 0))
    for k in (b, c): knotenmasse(m, k, 10.0, 0.0); m.knotenlast(k, 1, 0.0, 100.0)
    if masse:
        for k in (a, d): knotenmasse(m, k, 1.0, 0.0); m.knotenlast(k, 1, 0.0, 10.0)
    return m
_STOSS70 = dict(**_KOPF70, boden="generator", boden_richtung=0,
    boden_f={"form": "halbsinus", "amplitude": 5.0, "td": 0.2, "perioden": 1, "tabelle": ""}, dauer=0.6)
_AUSG70 = dict(ausgang_art="kombination", ausgang_nr=1)
m = rahmen70("t70d"); zi(m, **_STOSS70, **_AUSG70, dt=0.00005, tabelle_k=1000); m.d["apptest"] = {"pdf": True, "zv_zeiten": [0.3]}; m.save("t70d_zi_rahmen_hebt_ab.d2beam")
m = rahmen70("t70d2"); m.d["dyn_N_art"] = "kombination"; m.d["dyn_N_nr"] = 1
zi(m, **_STOSS70, **_AUSG70, dt=0.00005, tabelle_k=1000); m.d["apptest"] = {"zv_zeiten": [0.3]}; m.save("t70d2_zi_rahmen_hebt_ab_pdelta.d2beam")
m = rahmen70("t70d3", True); zi(m, **_STOSS70, **_AUSG70, dt=0.00005, tabelle_k=1000); m.d["apptest"] = {"zv_zeiten": [0.3, 0.55]}; m.save("t70d3_zi_rahmen_stabmasse.d2beam")
m = rahmen70("t70d3b", True); zi(m, **_STOSS70, **_AUSG70, dt=0.001, tabelle_k=50, verfahren="hht"); m.save("t70d3b_zi_rahmen_stabmasse_hht.d2beam")
m = rahmen70("t70d4"); zi(m, **_STOSS70, dt=0.001, tabelle_k=100); m.save("t70d4_zi_rahmen_ohne_ausgangszustand.d2beam")
m = rahmen70("t70d5", masse=True); m.d["minMass"] = "1"; zi(m, **_STOSS70, **_AUSG70, tabelle_k=1000, **_AUTO); m.save("t70d5_zd_rahmen_lager_starr.d2beam")
m = rahmen70("t70d6"); m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**_STOSS70, **_AUSG70, dt=0.001, tabelle_k=100); m.save("t70d6_fna_rahmen_lager_starr.d2beam")
# e: Kragstütze über der Knicklast des fließenden Gelenks (P = 500 kN): kippt um, Warnung
m = stuetze70("t70e", 500.0, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Fuss", None, None, None)); m.d["matprop_flag"] = "1"
m.federkennlinie("Fuss", "M", 1.0e5, 40.0, -40.0)
zi(m, **_KOPF70, dt=0.001, dauer=2.0, tabelle_k=250, boden="generator", boden_richtung=0,
   boden_f={"form": "halbsinus", "amplitude": 3.0, "td": 0.2, "perioden": 1, "tabelle": ""}); m.save("t70e_zi_stuetze_kippt_um.d2beam")

# T91: kurze Ausgabe des Zeitverlaufs (V3.17.0, Extremwerte statt Tabellen) und Export als CSV und JSON. Zwillinge mit ausführlichen
#      Tabellen: a t28f (modal, Ausgangszustand, Aufzeichnung), b t70d (Zeitintegration, Federn, Energie), c t68c (Stoßkörper);
#      a2: Stab 1 aus zwei Elementen
for _n, _quelle in (("t91a_kurz_modal", "t28f"), ("t91b_kurz_zeitintegration", "t70d_zi"), ("t91c_kurz_stoss", "t68c")):
    _datei = [f for f in sorted(os.listdir(".")) if f.startswith(_quelle + "_")]
    _d = json.load(open(_datei[0])); _d["zeitverlauf"]["tabellen_voll"] = False
    _d["apptest"] = {"pdf": True, "zv_export": True}
    json.dump(_d, open(_n + ".d2beam", "w"), indent=1)
_d = json.load(open("t91a_kurz_modal.d2beam")); _d["elements"][0]["nTeil"] = 2; del _d["apptest"]
json.dump(_d, open("t91a2_kurz_zwei_elemente.d2beam", "w"), indent=1)

# t92: Hilfe zur Rayleigh-Dämpfung im Dialog Zeitverlauf (V3.17.0), Kontrollwerte aus dem Tabellenblatt Rayleigh-Dämpfung
_d = json.load(open("t91a_kurz_modal.d2beam")); _d["apptest"] = {"rayleigh_hilfe": True}
json.dump(_d, open("t92_rayleigh_hilfe.d2beam", "w"), indent=1)

# t93: Vertikalkomponente beim Ersatzkraftverfahren (V3.18.0), F_i = S_dv · m_i, Handrechnung:
#   NA:2011 Zone 3: a_vg = 0,5·0,8 = 0,4 m/s², T_B = 0,05, T_C = 0,2 s, q_v = 1: Plateau 0,4·2,5 = 1,0 m/s². Stäbe EI = 48000,
#   A = 0,12 m², Wichte 25: 0,3 t/m (g = 10).
#   a) Einfeldträger 8 m, 4 Elemente: T_v = 2π / (π²/64 · √(48000/0,3)) = 0,10186 s, F_i = 0,6 · 1,0 an drei Knoten, M = 0,3·8²/8 = 2,4 kNm
#   b) Rahmen 6 m x 4 m, Riegel 4 Elemente, 10 t je Rahmenecke, T_v = 0,4 s von Hand: S_dv = 0,5 m/s², F Ecke = 0,5·(10 + 0,6 + 0,225)
#      = 5,4125 kN, F Riegel = 0,5·0,45 = 0,225 kN; Lastfälle 2 (x) und 3 (z, mit alter Last 99 kN) gibt es schon, K1 = 1,0 E_x + 0,3 E_z
#   c) wie b, Riegel ungeteilt (Hinweis), Größtwert mit q_v = 1,5: S_dv = 0,66667 m/s², F Ecke = 0,66667·(10 + 0,6 + 0,9) = 7,66667 kN
#   d) freie Wertetabelle: kein vertikales Spektrum, Meldung, E in x wird trotzdem gerechnet
_QS93 = [QS[:8] + [25] + QS[9:]]; _NA_Z3 = {"zone": "3", "untergrund": "C-R", "gamma_I": "1.0", "q": "1.5"}
def as_vertikal(id, p, qv="1.0", modal=False, **e):
    d = as_modal(id, p, None, vertikal=True, qv=qv); d["multimodal"]["aktiv"] = modal
    d["ersatzkraft"] = as_spektrum(id, p, vertikal=True, **e)["ersatzkraft"]
    return d
m = M("t93a", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 10; m.d["eig_solver"] = "0"; m.d["qswerte"] = _QS93
a = m.knoten(0, 0); b = m.knoten(8, 0); m.stab(a, b, nTeil=4); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.d["antwortspektrum"] = as_vertikal("NA2011", _NA_Z3, modal=True); m.d["apptest"] = {"lastfall_e": True, "multimodal": True, "pdf": True}
m.save("t93a_ersatz_vertikal_einfeldtraeger.d2beam")
for _name, _teil, _qv, _e in (("t93b_ersatz_vertikal_rahmen", 4, "1.0", {"Tv_art": "hand", "Tv": "0.4", "lf": 2, "lf_z": 3}),
                              ("t93c_ersatz_vertikal_ungeteilt", 1, "1.5", {"Tv_art": "max"}), ("t93d_ersatz_vertikal_wertetabelle", 4, "1.0", {})):
    _b = _name.startswith("t93b")
    m = M(_name[:4], nlf=3 if _b else 1, kombis=[["K1", "", "1", "0.3"]] if _b else None)
    m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"; m.d["qswerte"] = _QS93
    a = m.knoten(0, 0); b = m.knoten(0, -4); c = m.knoten(6, -4); d = m.knoten(6, 0)
    m.stab(a, b); m.stab(b, c, nTeil=_teil); m.stab(c, d); m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 1))
    knotenmasse(m, b, 10.0, 1.0e-6); knotenmasse(m, c, 10.0, 1.0e-6)
    if _b:
        m.d["loadcases"] = [["", "", "", "", "", "", "false", ""], ["E Ersatzkraft x", "AE", "", "", "", "", "false", ""], ["E Ersatzkraft z", "AE", "", "", "", "", "false", ""]]
        m.knotenlast(b, 3, 0.0, 99.0)
    if _name.startswith("t93d"): m.d["antwortspektrum"] = as_vertikal("TABELLE", {"tabelle": "0 1,0\n4 1,0"}, **_e)
    else: m.d["antwortspektrum"] = as_vertikal("NA2011", _NA_Z3, _qv, **_e)
    m.d["apptest"] = {"lastfall_e": True}
    m.save(_name + ".d2beam")

# t94: Bernoulli-Stäbe (Typ 4–7) mit normalem Querschnitt (V3.18.4, Entwurf doku/entwurf/bernoullistab_entwurf.md, Stufe 1b)
#   a) Rahmen Th. I. O.: Bernoulli 1 gegen Timoshenko mit Schubfaktor 0, freie Eingabe von A und I, Dehnfaktor 0,5, zso außermittig,
#      starre Enden, Gelenk, Winkler- und Schubbettung; Lf 1 Strecken- und Einzellasten, Lf 2 Temperatur, Spannschloss und zentrische
#      Vorspannung, Lf 3 Knotenlasten und Stützensenkung
#   b) derselbe Rahmen nach Th. II. O. mit Schiefstellung und Stabvorverformung, ohne Lasten im Feld (dort rechnet der
#      Timoshenko-Stab mit der genauen Biegelinie); b2) Option P-Δ. a und b ohne Wichte, das Eigengewicht wäre eine Feldlast
#   c) Einfeldträger 6 m mit vier Elementen, Dynamik ohne und mit Drehträgheit; längs festgehalten, weil Bernoulli 1 für u einen
#      Ansatz mehr hat und die Längsschwingung sonst unter die ersten drei Frequenzen kommt
#   d) Bernoulli 1–4 mit normalem Querschnitt gegen Schichtenstab 1–4 (Rechteck 30/60), Rahmen mit allen Lastarten, Th. I. O.
#      (d), Th. II. O. (e) und Dynamik mit Drehträgheit (f)
#   g) ein Element, beidseitig gelenkig bzw. Kragarm: Knicklast und Frequenzen gegen die exakte Lösung
#   h) vorhandene Zeitverlaufs- und Federmodelle mit Bernoulli 1
#   i) Meldungen: Bewehrung, Spannglied, Kriechen, Bauphase; j) gleicher Name in beiden Listen: Schichtquerschnitt hat Vorrang
_QS94 = ["t", "mat-1", 30000, 170000, 1100, 40, 30, 0, 0, 0, 0.3, 18, 1e-05, 0, 0, 0, 0, 0, 0.5]
_QR94 = ["t", "mat-1", 33000, 540000, 1800, 60, 30, 1, 25, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1]
_QR94_0 = _QR94[:8] + [0] + _QR94[9:]        # ohne Eigengewicht
_K94 = [["K1", "1", "1", "1"], ["K2", "0.5", "-1", "1.5"]]

def last94(m, st, lf, klasse, typ, **kw):
    e = {"seq": m.s(), "className": klasse, "lastfall": lf, "isActive": True, "isSelected": False, "multiSelected": False, "typ": typ}
    e.update(kw); st["elast"].append(e)

def rahmen94(name, setze, th2=False, m=None, feldlasten=True):
    if m is None:
        m = M(name, nlf=3, kombis=_K94, th2=th2)
        m.d["qswerte"] = [_QS94]
    m.d["version"] = 13; m.d["eig_solver"] = "0"
    k = [m.knoten(0, 0), m.knoten(0, -4), m.knoten(6, -4), m.knoten(6, 0), m.knoten(9, 0)]
    s1 = m.stab(k[0], k[1])
    s2 = m.stab(k[1], k[2], aL=0.2, aR=0.3, gelenk=(0, 0, 0, 0, 0, 1))
    s3 = m.stab(k[3], k[2], nTeil=2)
    s4 = m.stab(k[3], k[4], k0=20000, k1=5000)
    for st in (s1, s2, s3, s4): setze(m, st)
    m.lager(k[0], (1, 1, 1)); m.lager(k[3], (1, 1, 0)); m.lager(k[4], (0, 0, 0), kz=3000)
    if feldlasten:
        m.streckenlast(s2, 1, 1, 10.0, 25.0); m.einzellast(s1, 1, 1.5, 30.0, My=8.0)
    temperaturlast(m, s2, 2, 5.0, 30.0)
    # im ungeteilten Stab: beim Schichtenstab verteilt sich δ_s auf alle Teilelemente, sonst liegt es im mittleren
    last94(m, s2, 2, "TCAD_Spannschloss", 4, ds=2.0)
    if setze is not schicht94: vorspannung(m, s3, 2, 1.5)
    f = 20.0 if th2 else 1.0
    m.knotenlast(k[1], 3, 15.0, 40.0 * f); m.knotenlast(k[2], 3, 0.0, 40.0 * f); m.knotenlast(k[4], 3, 0.0, 12.0)
    if not th2: m.knotenverformung(k[0], 3, uz="4")
    if th2:
        m.vorverformung(s1, 3, 0.0, 10.0, 0.0)
        m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "15"
    return m

def typ94(typ):
    def setze(m, st): st["stabTyp"] = typ
    return setze
def schicht94(m, st): m.schicht(st)

for _n, _typ in (("bernoulli", 4), ("timoshenko", 0)):
    m = rahmen94("t94a", typ94(_typ)); m.d["apptest"] = {"pdf": True}; m.save(f"t94a_rahmen_{_n}.d2beam")
    m = rahmen94("t94b", typ94(_typ), th2=True, feldlasten=False); m.save(f"t94b_rahmen_th2_{_n}.d2beam")
    m = rahmen94("t94b2", typ94(_typ), th2=True, feldlasten=False); m.d["P_delta"] = "true"; m.save(f"t94b2_rahmen_pdelta_{_n}.d2beam")
    for _d in ("false", "true"):
        m = M("t94c", nlf=1); m.d["version"] = 13; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 3; m.d["eig_solver"] = "0"; m.d["drehmasse"] = _d
        m.d["qswerte"] = [_QR94]
        a = m.knoten(0, 0); b = m.knoten(6, 0); m.stab(a, b, nTeil=4)["stabTyp"] = _typ; m.lager(a, (1, 1, 0)); m.lager(b, (1, 1, 0))
        m.save(f"t94c_dyn_drehmasse_{_d}_{_n}.d2beam")

for _p in (1, 2, 3, 4):
    for _n in ("normal", "schicht"):
        for _art in ("d", "e", "f"):
            m = schicht_modell(f"t94{_art}{_p}", 3 + _p, kombis=_K94, nlf=3)
            m.d["qswerte"] = [_QR94]
            if _art == "e": m.d["THIIO_flag"] = "1"
            _setze = schicht94
            if _n == "normal": _setze = typ94(3 + _p)
            rahmen94("", _setze, th2=_art == "e", m=m)
            # beim Schichtenstab gibt es keine zentrische Vorspannung ohne Spannglied, also auch im normalen Zwilling keine
            for e in m.d["elements"]:
                if "elast" in e: e["elast"] = [l for l in e["elast"] if l["typ"] != 3]
            if _art == "f": m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 4; m.d["drehmasse"] = "true"
            m.save(f"t94{_art}{_p}_{_n}.d2beam")
    for _kragarm in (False, True):
        _k = "kragarm" if _kragarm else "gelenkig"
        m = M("t94g", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["version"] = 13; m.d["qswerte"] = [_QR94_0]; m.d["eig_solver"] = "0"
        a = m.knoten(0, 0); b = m.knoten(0, -6); m.stab(a, b)["stabTyp"] = 3 + _p
        m.lager(a, (1, 1, 1) if _kragarm else (1, 1, 0))
        if not _kragarm: m.lager(b, (1, 0, 0))
        m.knotenlast(b, 1, 0.0, 100.0); m.save(f"t94g{_p}_knicken_{_k}.d2beam")
        m = M("t94g", nlf=1); m.d["version"] = 13; m.d["qswerte"] = [_QR94]; m.d["eig_solver"] = "0"; m.d["stadyn"] = "1"
        m.d["dyn_neigv"] = 2; m.d["drehmasse"] = "false"
        a = m.knoten(0, 0); b = m.knoten(6, 0); m.stab(a, b)["stabTyp"] = 3 + _p
        m.lager(a, (1, 1, 1) if _kragarm else (1, 1, 0))
        # Längsschwingung ausschalten, damit nur Biegeschwingungen gezählt werden
        m.lager(b, (1, 0, 0) if _kragarm else (1, 1, 0))
        m.save(f"t94g{_p}_dynamik_{_k}.d2beam")

T94H = (("t18a_federgelenk_th2_knicken", "t94h1_federgelenk_th2"), ("t26a_starr_abheben", "t94h2_lager_abheben"), ("t28a_zv_sprung", "t94h3_zv_modal"),
        ("t29a_fna_elastoplastisch", "t94h4_fna_elastoplastisch"), ("t66c_zi_newmark_sprung", "t94h5_zeitintegration"),
        ("t69a_zd_ausschwingen", "t94h6_zentrale_differenzen"), ("t70a_zi_pdelta_konstant", "t94h7_zi_pdelta"),
        ("t68k_stoss_fliessgelenk", "t94h8_stoss_fliessgelenk"), ("t88c_kugel_zentrale_differenzen", "t94h9_stoss_zentral"))
def mit_bernoulli94(quelle, name, typ=4):
    d = json.load(open(quelle + ".d2beam")); d["version"] = max(d["version"], 13)
    for e in d["elements"]:
        if e["className"] == "TCAD_Stab" and e["stabTyp"] == 0: e["stabTyp"] = typ
    json.dump(d, open(name + ".d2beam", "w"), indent=1)
for _q, _n in T94H: mit_bernoulli94(_q, _n)

m = schicht_modell("t94i1", 4); m.d["version"] = 13
a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); st["stabTyp"] = 5; m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
st["bewehrung"] = [{"satz": "unten", "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
m.save("t94i1_meldung_bewehrung.d2beam")
m = spann_modell("t94i2", [(0, 50, False, 0.5), (10, 50, False, 0.5)]); m.d["version"] = 13
a = m.knoten(0, 0); b = m.knoten(10, 0); m.stab(a, b)["stabTyp"] = 5; m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.save("t94i2_meldung_spannglied.d2beam")
mit_bernoulli94("t31a_kriechen_einfeldtraeger", "t94i3_meldung_kriechen")

m = schicht_modell("t94j", 5, wichte=0); m.d["version"] = 13; m.d["schichtquerschnitte"][0]["name"] = "t"
a = m.knoten(0, 0); b = m.knoten(3, 0); st = m.stab(a, b); m.schicht(st); st["name_querschnitt"] = "t"; m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 50.0)
m.save("t94j_gleicher_name.d2beam")

# t95: Querschnittsart Polygon (V3.20.0): Zwillinge mit gleichen Querschnittswerten, Rahmen aus t94 mit allen Lastarten
#   a) Rechteck 30/60 (Art 1) gegen Polygon (Art 5), b) Plattenbalken 100/15, Steg 30/45 (Art 4) gegen Polygon,
#      je Timoshenko mit Schubfaktor und Bernoulli 2
def qs95(art, polygon):
    if art == "a":
        A, I, zso, h, kappa, teile = 1800, 540000, 30, 60, 0.8333, [0, 0, 0, 0, 0]
        zeilen = [{"b": 30, "z": 0}, {"b": 30, "z": 60}]
        defq, breite = 1, 30
    else:
        A = 100 * 15 + 30 * 45
        zso = (1500 * 7.5 + 1350 * 37.5) / A
        I = 100 * 15 ** 3 / 12 + 1500 * (zso - 7.5) ** 2 + 30 * 45 ** 3 / 12 + 1350 * (37.5 - zso) ** 2
        h, kappa, teile = 60, 0.4, [100, 15, 30, 30, 45]
        zeilen = [{"b": 100, "z": 0}, {"b": 100, "z": 15}, {"b": 30, "z": 15}, {"b": 30, "z": 60}]
        defq, breite = 4, 0
    if polygon:
        return ["t", "mat-1", 33000, I, A, h, 0, 5, 25, kappa, 0.2, zso, 1e-05, 0, 0, 0, 0, 0, 1, None, zeilen]
    return ["t", "mat-1", 33000, I, A, h, breite, defq, 25, kappa, 0.2, zso, 1e-05] + teile + [1]

for _art in ("a", "b"):
    for _n, _typ in (("timoshenko", 0), ("bernoulli", 5)):
        for _q in ("normal", "polygon"):
            m = rahmen94(f"t95{_art}", typ94(_typ)); m.d["qswerte"] = [qs95(_art, _q == "polygon")]
            m.save(f"t95{_art}_{_n}_{_q}.d2beam")

print("Modelle geschrieben")

# t96: künstliches Beben aus dem Antwortspektrum (V3.22.0), Sollwerte aus nachrechnung/t96_nachrechnung.py.
#      Kragstütze L = 4 m (EI = 48000), Kopfmasse 10 t: k = 2250 kN/m, omega = 15 rad/s, T1 = 0,4189 s, xi = 5 %
#      a) Beben im Dialog erzeugt (runner.mjs: apptest.beben), DIN 4149, Zone 3, C-S; modaler Zeitverlauf
#      b) dasselbe Beben fertig in der Datei (aus der Nachrechnung), Zeitintegration mit Newmark
#      c) x und z, DIN EN 1998-1/NA:2023, S_aP,R = 1,5 m/s², B-R, Startzahl 7, ohne T1; modal
#      d) wie b, aber im Block Antwortspektrum stehen andere Standortwerte: Hinweis
#      e) Anregung gewählt, aber kein Beben erzeugt: Fehlermeldung
#      f, g) wie a und c, aber mit dem Häkchen „Richtung umkehren“ (V3.23.2): alles mit umgekehrtem Vorzeichen
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "nachrechnung"))
import t96_nachrechnung as n96
def stuetze96(name):
    m = M(name, nlf=1); m.d["version"] = 14; m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
    a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
    return m
_KOPF96 = dict(kontrollknoten="2", kontroll_richtung=0, tabelle_k=100)
_DIN96 = {"zone": "3", "untergrund": "C-S", "gamma_I": "1.0"}
m = stuetze96("t96a"); m.d["zeitverlauf"] = zv(**_KOPF96)
m.d["apptest"] = {"beben": {"norm": "DIN4149", "p": _DIN96, "felder": {"startzahl": "1", "T1": "0,4189"}, "richtung": "x"}, "pdf": True}
m.save("t96a_beben_dialog.d2beam")
m.d["apptest"]["beben"]["umkehren"] = True; m.save("t96f_beben_umgekehrt.d2beam")
m = stuetze96("t96c"); m.d["zeitverlauf"] = zv(**_KOPF96)
m.d["apptest"] = {"beben": {"norm": "NA2023", "p": {"SaPR": "1.5", "untergrund": "B-R", "gamma_I": "1.0"}, "felder": {"startzahl": "7", "T1": ""},
                            "richtung": "xz"}, "pdf": True}
m.save("t96c_beben_dialog_x_z.d2beam")
m.d["apptest"]["beben"]["umkehren"] = True; m.save("t96g_beben_umgekehrt_x_z.d2beam")
_b96 = n96.beben(1, n96.ziel_ab, 0.2 * n96.T1_AB, 2 * n96.T1_AB)
_akz96 = {"name": "künstliches Beben", "t": _b96["t"], "ax": _b96["a"], "az": [], "ux": _b96["u"], "uz": [], "quelle": ""}
_beb96 = {"erzeugt": True, "spektrum": "DIN4149", "werte": dict(_DIN96, q="1.0"), "startzahl": 1, "t_anstieg": 2, "t_stark": 10, "dauer": 20,
          "T_min": 0.03, "T_max": 4, "richtung": "x", "T1": 0.4189, "anheben": True, "faktor_x": 1, "faktor_z": 1}
for _n, _p in (("t96b_beben_datei_zeitintegration", dict(_DIN96, q="1.5")), ("t96d_beben_andere_standortwerte", dict(_DIN96, zone="2", q="1.5"))):
    m = stuetze96(_n[:4]); zi(m, **_KOPF96, boden="spektrum", akzelerogramm=_akz96, beben=_beb96, dt=0.002, dauer=20.0, dt_ausgabe=0.01); m.d["version"] = 14
    m.d["antwortspektrum"] = as_spektrum("DIN4149", _p, aktiv=False); m.save(_n + ".d2beam")
m = stuetze96("t96e"); m.d["zeitverlauf"] = zv(**_KOPF96, boden="spektrum"); m.save("t96e_beben_fehlt.d2beam")

# t97: Energien beim modalen Zeitverlauf (V3.23.0)
#      a) Ausschwingen aus 10 mm mit xi = 5 %, b) Sprunglast ohne Dämpfung, c) Sprunglast auf zwei Massen mit einer Eigenform
#      (statischer Rest), dazu c_ref mit beiden Eigenformen, d) FNA wie t29d ohne Dämpfung, d_ref dasselbe mit
#      Zeitintegration, e) FNA mit grobem Zeitschritt: Differenz in der Bilanz
m = sdof("t97a", last=False); m.d["zeitverlauf"] = zv(**_SPITZE, **_U0, xi=5.0, dt=0.001, dauer=0.42, tabelle_k=10, tabellen_voll=False)
m.d["apptest"] = {"pdf": True, "zv_export": True}; m.save("t97a_energie_ausschwingen.d2beam")
m = sdof("t97b"); m.d["zeitverlauf"] = zv(**_SPITZE, kraft_lf=1, xi=0.0, dt=0.001, dauer=1.0, tabelle_k=50, tabellen_voll=False)
m.save("t97b_energie_sprunglast.d2beam")
for _n, _neigv in (("t97c_energie_statischer_rest", 1), ("t97c_ref_zwei_eigenformen", 2)):
    m = stuetze("t97c"); m.d["dyn_neigv"] = _neigv
    m.d["zeitverlauf"] = zv(kontrollknoten="3", kontroll_richtung=0, kraft_lf=1, xi=5.0, dt=0.01, dauer=2.0, tabelle_k=20); m.save(_n + ".d2beam")
_kw97 = dict(**_SPITZE, **_HALBSINUS, xi=0.0, dt=0.001, dauer=2.0, tabelle_k=100, ausgang_art="kombination", ausgang_nr=1)
m = sdof_feder("t97d", 40.0, kombis=[["K1", "1"]], masing=True, P=12.0); m.d["zeitverlauf"] = zv(**_kw97); m.save("t97d_energie_fna.d2beam")
m = sdof_feder("t97d", 40.0, kombis=[["K1", "1"]], masing=True, P=12.0); zi(m, **_kw97); m.save("t97d_ref_zeitintegration.d2beam")
m = sdof_feder("t97e", 40.0, last=False); m.d["zeitverlauf"] = zv(**_SPITZE, **_HALBSINUS, dt=0.08, dauer=2.0, tabelle_k=2)
m.save("t97e_energie_fna_grob.d2beam")

# t98: M-N-Interaktion im Zeitverlauf mit der Normalkraft aus der Kraftanregung (V3.23.1). sdof_mn (L = 4 m, M_y = 40 kNm,
#      N_pl = 600 kN), Sprunglast: 75 kN/m Druck in Stablängsrichtung (am Fuß N = -300 kN, M_y,N = 40 (1 - 0,25) = 30 kNm) und 6 kN quer
#      a) eine Eigenform (nur Biegung): N(t) = -300 kN fest, b) mit Längsschwingung, b_ref dasselbe mit Zeitintegration,
#      c) wie a, aber Kopflast 300 kN statt der Streckenlast: N kommt ganz aus dem statischen Rest
def mn98(name, kopflast=False):
    m, b = sdof_mn(name)
    m.knotenlast(b, 1, -300.0 if kopflast else 0.0, 6.0)
    if not kopflast: m.streckenlast(m.d["elements"][0], 1, 3, -75.0, -75.0)
    return m
_kw98 = dict(**_SPITZE, kraft_lf=1, dauer=1.0)
m = mn98("t98a"); m.d["zeitverlauf"] = zv(**_kw98, dt=0.001, tabelle_k=100); m.save("t98a_fna_mn_streckenlast.d2beam")
m = mn98("t98b"); m.d["dyn_neigv"] = 2; m.d["zeitverlauf"] = zv(**_kw98, xi=0.0, dt=0.0001, tabelle_k=1000); m.save("t98b_fna_mn_laengsschwingung.d2beam")
m = mn98("t98b"); m.d["dyn_neigv"] = 2; zi(m, **_kw98, xi=0.0, dt=0.0001, tabelle_k=1000); m.save("t98b_ref_zeitintegration.d2beam")
m = mn98("t98c", True); m.d["zeitverlauf"] = zv(**_kw98, dt=0.001, tabelle_k=100); m.save("t98c_fna_mn_kopflast.d2beam")

# t99: Massen aus Lasten mit Bauablauf (V3.23.1). Einfeldträger wie t51b, Einzellasten in Feldmitte: Lf 1 Frischbeton 100 kN (B1 mit +1,
#      B2 mit -1), Lf 2 Ausbau 60 kN (B2), Lf 3 Nutzlast B 100 kN, nur in Kombination 1 (100 · 0,3 / 10 = 3 t)
#      a) statisch + Erdbeben: Ende des Bauablaufs, 0 + 6 + 3 = 9 t, b) Eigenwerte, Zeitverlauf ab Ende von B1: 10 + 0 + 3 = 13 t,
#      c) Eigenwerte ohne Ausgangszustand: Bauablauf gilt nicht, 10 + 6 + 3 = 19 t
def massen99(name):
    m = M(name, nlf=3, kombis=[["B1", "1", "", ""], ["B2", "-1", "1", ""], ["K1", "", "", "1"]])
    m.d["version"] = 12; m.d["qswerte"] = [QS10_0]; m.d["dyn_neigv"] = 1; m.d["drehmasse"] = "false"; m.d["eig_solver"] = "0"; m.d["minMass"] = "1e-6"
    m.d["loadcases"] = [["Frischbeton", "G", "", "", "", "", "true", ""], ["Ausbau", "G", "", "", "", "", "true", ""],
                        ["Büro", "QB", "0.7", "0.5", "0.3", "", "true", "1"]]
    a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b, nTeil=2); st["name_querschnitt"] = "d"
    m.einzellast(st, 1, 2.5, 100.0); m.einzellast(st, 2, 2.5, 60.0); m.einzellast(st, 3, 2.5, 100.0)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["apptest"] = {"pdf": True}
    m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1)), knl(ausgang=2)]
    return m
m = massen99("t99a"); m.d["stadyn"] = "2"
m.d["antwortspektrum"] = as_modal("DIN4149", {"zone": "1", "untergrund": "A-R", "gamma_I": "1.0", "q": "1.0"}, grund_art="kombination", grund_nr=1)
m.save("t99a_massen_bauablauf_erdbeben.d2beam")
_kw99 = dict(kontrollknoten="2", kontroll_richtung=0, boden="generator", boden_richtung=1, dt=0.01, dauer=0.5,
             boden_f={"form": "sinus", "amplitude": 1.0, "td": 0.2, "perioden": 1, "tabelle": ""})
m = massen99("t99b"); m.d["stadyn"] = "1"; m.d["zeitverlauf"] = zv(**_kw99, ausgang_art="kombination", ausgang_nr=1); m.save("t99b_massen_bauablauf_zeitverlauf.d2beam")
m = massen99("t99c"); m.d["stadyn"] = "1"; m.save("t99c_massen_ohne_ausgangszustand.d2beam")

# t100: Hinweis auf große Verschiebungen auch bei Zeitverlauf, Eigenwerten, nichtlinearem Material und Bauzuständen (V3.23.1),
#       fast kinematisches System aus t90
def pendel100(name, e=0.01, F=10.0, masse=None, **kw):
    m = pendel90(name, e, F, **kw)
    if masse: knotenmasse(m, 4, masse, 1.0e-6); m.d["dyn_neigv"] = 1; m.d["eig_solver"] = "0"; m.d["stadyn"] = "1"
    return m
_kw100 = dict(kontrollknoten="4", kontroll_richtung=0, kraft_lf=1, dt=0.01, dauer=5.0, tabelle_k=50)
m = pendel100("t100a", masse=1.0); m.d["zeitverlauf"] = zv(**_kw100); m.save("t100a_zeitverlauf_fast_kinematisch.d2beam")
m = pendel100("t100a2", e=1.0, masse=1.0); m.d["zeitverlauf"] = zv(**_kw100); m.save("t100a2_zeitverlauf_ohne_hinweis.d2beam")
pendel100("t100b", masse=100.0).save("t100b_eigenwerte_fast_kinematisch.d2beam")
pendel100("t100b2", e=1.0, masse=100.0).save("t100b2_eigenwerte_ohne_hinweis.d2beam")
# c–e: Kragarm wie t90c (u = 0,41 m), das Pendelsystem konvergiert nichtlinear nicht und hat dafür eine eigene Meldung
def kragarm100(name, kombis, knls):
    m = M(name, nlf=1, kombis=kombis); a = m.knoten(0, 0); b = m.knoten(4, 0); m.stab(a, b); m.lager(a, (1, 1, 1))
    m.knotenlast(b, 1, 0.0, 1.02 * F90); m.d["kombination_nl"] = knls
    return m
m = kragarm100("t100c", [["K1", "1"]], [knl()]); m.d["matprop_flag"] = "1"; m.save("t100c_nichtlinear.d2beam")
kragarm100("t100d", [["B1", "1"], ["K1", ""]], [bau(knl()), knl(ausgang=1)]).save("t100d_bauzustand.d2beam")
m = kragarm100("t100e", [["K1", "1"]], [knl(aufbringen="steigern", dl=0.5, lmax=1.0, kk="2", r=1)]); m.d["matprop_flag"] = "1"
m.save("t100e_laststeigerung_ohne_hinweis.d2beam")

# t101: Wegsteuerung nach Th. II. O., bei der nur die Normalkraft die Kontrollverschiebung vergrößert (V3.24.0). K1 = waagerechte
#       Last fest, K2 = λ-fache Last bis zur Zielverschiebung ab K1, K3 = dieselbe Last kraftgesteuert mit dem λ aus K2 ab K1
#       a) Kragstütze des Nutzers: 3 Bernoulli-Stäbe Grad 3, H = 1 kN, P = λ · 1400 kN, u Kopf = 20 mm, Toleranzen und 10 Iterationen
#          wie dort, Sollwerte aus nachrechnung/t101_nachrechnung.py, a2) dasselbe bis 200 mm (dicht unter der Knicklast)
#       b) Timoshenko-Stäbe mit starrem Stabanfang, Schiefstellung und Stabvorverformung statt H, ohne Ausgangszustand
#       c) Kragstütze mit angehängter Pendelstütze (Fachwerkstab), nur diese trägt P
#       d) Einfeldträger mit festen Lagern, q fest, Erwärmung λ · 10 K: N kommt nur aus der Elementlast
#       e) wie a, zyklisch: 20 mm, zurück auf 10 mm, dann 40 mm
LAMBDA101 = {"t106d": 0.96886, "a": 0.78283, "a2": 1.01834, "b": 2.4725, "c": 1.9993, "d": 18.1718}
def weg101(name, u, kk, r=0, n=50, h=True, nr=None):
    lam = str(LAMBDA101[nr or name[4:]])
    if h: kombis = [["K1", "1", ""], ["K2", "", "1"], ["K3", "", lam]]; ausgang = 1
    else: kombis = [["K1", "1", ""], ["K2", "1", "1"], ["K3", "1", lam]]; ausgang = 0
    m = M(name, th2=True, nlf=2, kombis=kombis); m.d["matprop_flag"] = "1"; m.d["n_iter"] = 50
    m.d["kombination_nl"] = [knl(), knl(ausgang=ausgang, aufbringen="weg", n=n, kk=kk, r=r, uz=u), knl(ausgang=ausgang, n=10, kk=kk, r=r)]
    return m
def stuetze101(name, u, **kw):
    m = weg101(name, u, "4", **kw); m.d["version"] = 14
    m.d["n_iter"] = 10; m.d["epsDisp_tol"] = "1e-5"; m.d["epsForce_tol"] = "1e-8"
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 0, 0.3, 20, 0.00001, 0, 0, 0, 0, 0, 1, None, []]]
    kn = [m.knoten(0, -3 * i) for i in range(4)]
    for i in range(3): m.stab(kn[i], kn[i + 1])["stabTyp"] = 6
    m.lager(kn[0], (1, 1, 1)); m.knotenlast(kn[3], 1, 1.0, 0.0); m.knotenlast(kn[3], 2, 0.0, 1400.0)
    return m
stuetze101("t101a", 20.0).save("t101a_weg_th2_kragstuetze.d2beam")
stuetze101("t101a2", 200.0).save("t101a2_weg_th2_nahe_knicklast.d2beam")
m = stuetze101("t101e", 40.0, nr="a"); m.d["kombination_nl"][1].update({"aufbringen": "zyklisch", "n_schritte": 10, "zyklus": "20; 10; 40"})
m.save("t101e_weg_th2_zyklisch.d2beam")
m = weg101("t101b", 30.0, "3", n=20, h=False)
a = m.knoten(0, 0); b = m.knoten(0, -3); c = m.knoten(0, -6); s1 = m.stab(a, b, aL=1, nTeil=2); s2 = m.stab(b, c, nTeil=2)
m.vorverformung(s1, 1, 0.0, 3.0, 0.0); m.vorverformung(s2, 1, 0.0, 3.0, 0.0); m.lager(a, (1, 1, 1)); m.knotenlast(c, 2, 0.0, 1000.0)
m.d["maxU_node_ID"] = "3"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"; m.save("t101b_weg_th2_vorverformung.d2beam")
m = weg101("t101c", 15.0, "2", n=20)
a = m.knoten(0, 0); b = m.knoten(0, -6); c = m.knoten(4, 0); d = m.knoten(4, -6); m.stab(a, b, nTeil=4)
for i, j in ((c, d), (b, d)): m.stab(i, j)["stabTyp"] = 1
m.lager(a, (1, 1, 1)); m.lager(c, (1, 1, 0)); m.knotenlast(b, 1, 5.0, 0.0); m.knotenlast(d, 2, 0.0, 1000.0)
m.save("t101c_weg_th2_pendelstuetze.d2beam")
m = weg101("t101d", 14.0, "2", r=1, n=20)
a = m.knoten(0, 0); b = m.knoten(3, 0); c = m.knoten(6, 0)
for i, j in ((a, b), (b, c)):
    st = m.stab(i, j, nTeil=2); m.streckenlast(st, 1, 0, 20.0, 20.0)
    st["elast"].append({"seq": m.s(), "className": "TCAD_Temperaturlast", "lastfall": 2, "isActive": True, "isSelected": False,
                        "multiSelected": False, "typ": 2, "To": 10.0, "Tu": 10.0})
m.lager(a, (1, 1, 0)); m.lager(c, (1, 1, 0)); m.save("t101d_weg_th2_temperatur.d2beam")

# t102: Timoshenko-Stab nach Th. II. O. gegen die exakte Lösung nach Rubin (Handbuch 11.6), Sollwerte aus
#       doku/theorie/sympy/rubin_kontrolle.py. a) Kragstütze L = 9 m, H = 1 kN, P = 1096 kN mit 1, 2 und 4 Elementen,
#       b) Einfeldträger mit Schubverformung, k0, k1, N = -4000 kN und q = 20 kN/m mit 2, 4 und 8 Elementen
for n in (1, 2, 4):
    m = M("t102a", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50
    a = m.knoten(0, 0); b = m.knoten(0, -9); m.stab(a, b, nTeil=n); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 1.0, 1096.0)
    m.save(f"t102a{n}_rubin_kragstuetze.d2beam")
for n in (2, 4, 8):
    m = M("t102b", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 5.0 / 6.0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); b = m.knoten(3, 0); c = m.knoten(6, 0)
    for i, j in ((a, b), (b, c)): m.streckenlast(m.stab(i, j, nTeil=n // 2, k0=5000.0, k1=500.0), 1, 0, 20.0, 20.0)
    m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.knotenlast(c, 1, -4000.0, 0.0)
    m.save(f"t102b{n}_rubin_gebettet.d2beam")

# t103: Turm aus Rubin, Bautechnik 76 (1999), H. 4, S. 316-327: L = 150 m, Kreisring t = 0,5 m, Radius 4 -> 2,5 m, schubstarr, Th. II. O.
#       d2beam rechnet mit n Abschnitten von konstantem Querschnitt (Wert in Abschnittsmitte). Lf 2: Kopflast und Längslast n (daraus N),
#       Lf 3: Wind, H, H*, Temperatur, Schiefstellung 1/1000. a) n = 30, a2) n = 15, b) Eigenfrequenz mit K - K_G, n = 30
def turm103(name, n, schub=0.0, dyn=False):
    """n Abschnitte je Stab mit dem Querschnitt in Abschnittsmitte; Kräfte in kN, Lf 1 bleibt für das Eigengewicht frei"""
    L, t = 150.0, 0.5
    r = lambda x: 4.0 - 0.01 * x
    m = M(name, th2=not dyn, nlf=3, kombis=[["K1", "", "1", "1"]]); m.d["n_iter"] = 50; m.d["epsForce_tol"] = "1e-9"; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "false"
    m.d["qswerte"] = []; m.d["qsclassname"] = []
    kn = [m.knoten(0, -L * i / n) for i in range(n + 1)]
    m.lager(kn[0], (1, 1, 1))
    for i in range(n):
        xa, xb = L * i / n, L * (i + 1) / n
        rm = r(0.5 * (xa + xb)); A = 2.0 * math.pi * rm * t; I = math.pi * rm * t * (rm * rm + t * t / 4.0)
        # Wichte so, dass die Masse 9 t/m je m Radius ist (36 t/m unten, 22,5 t/m oben); d2beam rechnet mue = Wichte * A / 10
        wichte = 90.0 / (2.0 * math.pi * t) if dyn else 0.0
        m.d["qswerte"].append([f"r{i + 1}", "mat-1", 30000, I * 1e8, A * 1e4, 200.0 * rm, 100.0, 2, wichte, schub, 0.2, 100.0 * rm, 1e-05, 0, 0, 0, 0, 0, 1])
        m.d["qsclassname"].append("QuerschnittRechteck")
        st = m.stab(kn[i], kn[i + 1], qs=f"r{i + 1}")
        nx = lambda x: 480.0 - 1.2 * x
        q = lambda x: 17.0 - 0.04 * x
        m.streckenlast(st, 2, 1, nx(xa), nx(xb))                         # Längslast n nach unten (z)
        if not dyn:
            m.streckenlast(st, 3, 0, q(xa), q(xb))
            temperaturlast(m, st, 3, 0.0, -15.0)
            m.vorverformung(st, 3, xa, 0.0, xb)                           # psi0 = 1/1000: 1 mm je m
    m.d["nquerschnittsets"] = n
    m.knotenlast(kn[n], 2, 0.0, 20000.0)
    if dyn:
        m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 1; m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 2
    else:
        m.knotenlast(kn[n], 3, 250.0, 0.0); m.knotenlast(kn[2 * n // 3], 3, 120.0, 0.0)
    return m
turm103("t103a", 30).save("t103a_rubin_turm.d2beam")
turm103("t103a", 15).save("t103a2_rubin_turm_grob.d2beam")
turm103("t103b", 30, dyn=True).save("t103b_rubin_turm_eigenfrequenz.d2beam")

# t104: Rubin-Stab (Stabtyp 8, V3.25.0): exakte Lösung nach Th. II. O. mit einem Element je Stab
#       a) Kragstütze und b) gebetteter Druckstab wie t102, c) Rahmen nach Th. I. O. mit allen Lastarten, starren Enden, Gelenk und
#       Drehfeder, dazu dasselbe mit Timoshenko-Stäben, d) derselbe Rahmen nach Th. II. O. mit Vorverformung gegen
#       32 Timoshenko-Elemente, d2) mit Schiefstellung nach der Knickfigur, beide mit 32 Teilen (der Riegel hat Zug,
#       den nur der Rubin-Stab berücksichtigt: Unterschied 0,02 mm), e) langer Bodenstab (λL = 20) ungeteilt und mit 8 Teilen, f) Zugstab, g) Wegsteuerung wie t101a,
#       h) Turm wie t103a, i–n) Meldungen und Hinweise
def rubin104(m):
    m.d["version"] = 15
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab" and e["stabTyp"] in (0, 6): e["stabTyp"] = 8
    return m
def kragstuetze104(name, P=1096.0, schub=0.0):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, schub, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); b = m.knoten(0, -9); m.stab(a, b); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 1.0, P)
    return m
rubin104(kragstuetze104("t104a")).save("t104a_rubin_kragstuetze.d2beam")
m = M("t104b", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50
m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 5.0 / 6.0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
a = m.knoten(0, 0); c = m.knoten(6, 0); m.streckenlast(m.stab(a, c, k0=5000.0, k1=500.0), 1, 0, 20.0, 20.0)
m.lager(a, (1, 1, 0)); m.lager(c, (0, 1, 0)); m.knotenlast(c, 1, -4000.0, 0.0); rubin104(m).save("t104b_rubin_gebettet.d2beam")
def rahmen104(name, th2, nTeil=1, schief=False):
    kombis = [["K1", "1", "1", "1", "1", "1"], ["K2", "0.5", "1", "-1", "0", "0"]] if th2 else None
    m = M(name, th2=th2, nlf=5, kombis=kombis); m.d["n_iter"] = 50; m.d["nelteilungen"] = 8
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 5.0 / 6.0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); b = m.knoten(0, -8); c = m.knoten(8, -8); d = m.knoten(8, 0)
    m.federkennlinie("Dreh", "M", 20000.0)
    s1 = m.stab(a, b, aR=0.4, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Dreh", None, None, None), nTeil=nTeil); s2 = m.stab(b, c, aL=0.2, aR=0.2, gelenk=(0, 0, 0, 0, 0, 1), nTeil=nTeil); s3 = m.stab(c, d, nTeil=nTeil)
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0), kphi=5000.0)
    m.streckenlast(s1, 1, 0, 6.0, 2.0); m.streckenlast(s2, 1, 0, 10.0, 25.0)
    m.einzellast(s2, 2, 3.0, 40.0, My=15.0); m.knotenlast(b, 2, 0.0, 500.0); m.knotenlast(c, 2, 0.0, 700.0)
    temperaturlast(m, s2, 3, 5.0, 25.0); m.knotenverformung(d, 4, ux="10", uz="5")
    if th2:
        m.vorverformung(s1, 5, 0.0, 12.0, 0.0); m.vorverformung(s3, 5, 0.0, -10.0, 0.0)
        if schief: m.d["maxU_node_ID"] = "2"; m.d["maxU_dir"] = "0"; m.d["maxU_schief"] = "30"
    else: m.streckenlast(s3, 5, 1, 7.0, 3.0)
    return m
rahmen104("t104c", False).save("t104c_ref_timoshenko_th1.d2beam")
rubin104(rahmen104("t104c", False)).save("t104c_rubin_th1.d2beam")
rahmen104("t104d", True, 32).save("t104d_ref_timoshenko_th2.d2beam")
rubin104(rahmen104("t104d", True)).save("t104d_rubin_th2.d2beam")
rahmen104("t104d2", True, 32, True).save("t104d2_ref_timoshenko_schief.d2beam")
rubin104(rahmen104("t104d2", True, 32, True)).save("t104d2_rubin_schief.d2beam")
for n in (1, 8):        # λ = (k0/(4 EI))^(1/4) = 2/3 1/m, L = 30 m; EI = 48000
    m = M("t104e", nlf=1); m.d["nelteilungen"] = 40 // n
    a = m.knoten(0, 0); b = m.knoten(30, 0); st = m.stab(a, b, nTeil=n, k0=4 * 48000.0 * (2 / 3) ** 4, k1=2000.0)
    m.einzellast(st, 1, 15.0, 100.0); m.lager(a, (1, 0, 0)); rubin104(m).save(f"t104e{n}_rubin_bodenstab.d2beam")
m = M("t104f", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50
a = m.knoten(0, 0); b = m.knoten(8, 0); m.streckenlast(m.stab(a, b), 1, 0, 20.0, 20.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.knotenlast(b, 1, 1500.0, 0.0); rubin104(m).save("t104f_rubin_zug.d2beam")
rubin104(stuetze101("t104g", 20.0, nr="a")).save("t104g_rubin_wegsteuerung.d2beam")
rubin104(turm103("t104h", 30)).save("t104h_rubin_turm.d2beam")
# i–n) Meldungen und Hinweise
def meldung104(name, stadyn="0", nlf=1, kombis=None):
    m = M(name, nlf=nlf, kombis=kombis); m.d["stadyn"] = stadyn; a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b)
    m.streckenlast(st, 1, 0, 10.0, 10.0); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    return m, st, b
m = ideell_modell("t104i", _PG); a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b); m.ideell(st); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
m.streckenlast(st, 1, 0, 10.0, 10.0); rubin104(m).save("t104i_rubin_bewehrung_meldung.d2beam")
m, st, b = meldung104("t104j", kombis=[["K1", "1"]]); m.d["qswerte"] = []; m.d["qsclassname"] = []; qs_beton(m, "c20", 29962, 25, 40, beton())
st["name_querschnitt"] = "c20"; _k = knl(); _k.update({"dauer": 18250, "dphi": 0.1}); m.d["kombination_nl"] = [_k]
rubin104(m).save("t104j_rubin_kriechen_meldung.d2beam")
m, st, b = meldung104("t104k", kombis=[["B1", "1"], ["K1", "1"]]); m.d["kombination_nl"] = [bau(knl()), knl(ausgang=1)]
rubin104(m).save("t104k_rubin_bauphase_meldung.d2beam")
m, st, b = meldung104("t104l", "2"); knotenmasse(m, b, 5.0, 1.0e-6); rubin104(m).save("t104l_rubin_dynamik_meldung.d2beam")
# beidseits eingespannt, L = 6 m, P_cr = 4 pi^2 EI/L^2 = 52638 kN (m2: darüber, m3: darunter); m) GA_s = 0,001 · 11,54e6 · 0,12 = 1385 kN
def eingespannt104(name, P, schub=0.0):
    m = kragstuetze104(name, P, schub); m.d["cadNodes"][1]["z"] = -6; m.d["elements"] = m.d["elements"][:1]
    m.lager(0, (1, 1, 1)); m.lager(1, (1, 0, 1)); m.knotenlast(1, 1, 0.0, P); m.streckenlast(m.d["elements"][0], 1, 0, 10.0, 10.0)
    return rubin104(m)
eingespannt104("t104m", 1380.0, 0.001).save("t104m_rubin_schubknicken_meldung.d2beam")
eingespannt104("t104m2", 54000.0).save("t104m2_rubin_knickt_im_stab.d2beam")
eingespannt104("t104m3", 51000.0).save("t104m3_rubin_kein_knicken.d2beam")
m = kragstuetze104("t104n", 400.0); m.streckenlast(m.d["elements"][0], 1, 1, 60.0, 60.0); rubin104(m).save("t104n_rubin_normalkraft_hinweis.d2beam")

# t105: Rubin-Stab, Knicklast ohne Elementteilung (V3.25.0), ein Element je Stab, EI = 48000, L = 6 m, P = 1000 kN
#       a) Eulerfälle, Schub und Bettung mit drei Eigenwerten, geschlossene Lösungen in pruefen.py, b) Schiefstellung des gelenkigen Stabes:
#       Stich 30 mm zwischen den Knoten, b2) mit Schub und Bettung gegen b2_ref (30 Teile), c) Rahmen wie t104d2 mit einem Element je
#       Stab gegen 32 Teile, d) zwei gleiche Stützen (doppelter Eigenwert) neben einem Timoshenko-Stab, e) reiner Zug: kein Knicken,
#       f) Schubgrenze
def euler105(name, a, b, schub=0.0, k0=0.0, neigv=3, nTeil=1, schief="0", q=0.0, P=1000.0):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = neigv; m.d["maxU_schief"] = schief
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, schub, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    A = m.knoten(0, 0); B = m.knoten(6, 0); st = m.stab(A, B, k0=k0, nTeil=nTeil); m.lager(A, a)
    if b: m.lager(B, b)
    m.knotenlast(B, 1, -P, 0.0)
    if q: m.streckenlast(st, 1, 0, q, q)
    return rubin104(m)
_GS5 = 5.0e4 * 2.6 / (30000.0 * 1000.0 * 0.12)                    # Schubfaktor für GA_s = 5e4 kN
for _n, _a, _b, _kw in (("a1_kragstuetze", (1, 1, 1), None, {}), ("a2_gelenkig", (1, 1, 0), (0, 1, 0), {}), ("a3_eingespannt_gelenkig", (1, 1, 1), (0, 1, 0), {}),
                        ("a4_eingespannt", (1, 1, 1), (0, 1, 1), {}), ("a5_gelenkig_schub", (1, 1, 0), (0, 1, 0), {"schub": _GS5}),
                        ("a6_eingespannt_gelenkig_schub", (1, 1, 1), (0, 1, 0), {"schub": _GS5, "neigv": 1}), ("a7_gelenkig_bettung", (1, 1, 0), (0, 1, 0), {"k0": 5000.0})):
    m = euler105("t105" + _n[:2], _a, _b, **_kw); m.d["apptest"] = {"figuren": ["knickfigur"]}; m.save(f"t105{_n}.d2beam")
m = euler105("t105b", (1, 1, 0), (0, 1, 0), neigv=1, schief="30", P=4000.0); m.d["apptest"] = {"figuren": ["schiefstellung"]}
m.save("t105b_schiefstellung_gelenkig.d2beam")
_kw105 = dict(schub=_GS5, k0=300.0, neigv=1, schief="30", q=-10.0, P=4000.0)
euler105("t105b2", (1, 1, 1), (0, 1, 0), **_kw105).save("t105b2_schiefstellung_schub_bettung.d2beam")
euler105("t105b2", (1, 1, 1), (0, 1, 0), nTeil=30, **_kw105).save("t105b2_ref_30_teile.d2beam")
def rahmen105(nTeil):
    m = rubin104(rahmen104("t105c", True, nTeil, True)); m.d["neigv"] = 3; return m
rahmen105(1).save("t105c_rahmen.d2beam"); rahmen105(32).save("t105c_ref_32_teile.d2beam")
m = M("t105d", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["maxU_schief"] = "0"
for _i in range(3):
    a = m.knoten(3 * _i, 0); b = m.knoten(3 * _i, -6); m.stab(a, b, nTeil=16 if _i == 2 else 1); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 0.0, 1000.0 if _i < 2 else 500.0)
rubin104(m); [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][2]["stabTyp"] = 0; m.save("t105d_doppelter_eigenwert.d2beam")
m = euler105("t105e", (1, 1, 0), (0, 1, 0), P=-1000.0); m.save("t105e_zug.d2beam")
euler105("t105f", (1, 1, 0), (0, 1, 0), schub=0.00005, P=10.0, neigv=1).save("t105f_schubgrenze.d2beam")

# t106: Rubin-Stab mit veränderlicher Normalkraft (V3.26.0), ein Element je Stab. EI = 48000, L = 6 m
#       a) Knicken unter gleichmäßiger Längslast 1000 kN/m, vier Lagerungen (bekannte Werte, a1 mit Besselfunktionen), dazu a1t mit
#       64 Timoshenko-Elementen, b) Stab mit Schub, Bettung, Trapezlast längs, Druck und Zug im selben Stab, Einzellast, Temperatur,
#       Vorverformung und Schiefstellung gegen b_ref (30 Teile) und b_tim (nur Druck, 60 Timoshenko-Elemente gegen b_druck),
#       c) Rahmen wie t104d2 mit Längslasten auf den Stielen, starre Enden, gegen 32 Teile, d) Wegsteuerung mit gesteigerter Längslast,
#       e) geneigte Stütze mit Eigengewicht aus der Wichte
def stab106(name, a, b, nTeil=1, neigv=3, schub=0.0, k0=0.0, rubin=True, schief="0", nl=(1000.0, 1000.0), P=0.0, lasten=False, k1=0.0):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = neigv; m.d["maxU_schief"] = schief
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, schub, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    A = m.knoten(0, 0); B = m.knoten(0, -6); st = m.stab(A, B, k0=k0, k1=k1, nTeil=nTeil); m.lager(A, a)
    if b: m.lager(B, b)
    m.streckenlast(st, 1, 1, *nl)                                   # nach unten, vom Fuß zum Kopf
    if P: m.knotenlast(B, 1, 0.0, P)
    if lasten:
        m.streckenlast(st, 1, 0, 12.0, 4.0); m.einzellast(st, 1, 3.0, 0.0, Px=25.0, My=8.0)       # teilt den Stab in zwei gleiche Hälften
        temperaturlast(m, st, 1, 5.0, 25.0)
        m.vorverformung(st, 1, 0.0, 10.0, 6.0)
    return rubin104(m) if rubin else m
for _n, _a, _b in (("a1_kragstuetze", (1, 1, 1), None), ("a2_gelenkig", (1, 1, 0), (1, 0, 0)), ("a3_fuss_fest_kopf_gelenkig", (1, 1, 1), (1, 0, 0)), ("a4_beidseitig_fest", (1, 1, 1), (1, 0, 1))):
    stab106("t106" + _n[:2], _a, _b).save(f"t106{_n}.d2beam")
stab106("t106a1", (1, 1, 1), None, nTeil=64, rubin=False).save("t106a1t_64_timoshenko.d2beam")
_kw106 = dict(schub=_GS5, k0=300.0, k1=200.0, schief="25", lasten=True)
for _t, _n in ((1, "t106b_druck_und_zug"), (30, "t106b_ref_30_teile")): stab106("t106b", (1, 1, 0), (1, 0, 0), nTeil=_t, nl=(300.0, 900.0), P=-1500.0, **_kw106).save(_n + ".d2beam")
stab106("t106b2", (1, 1, 1), (1, 0, 0), nl=(300.0, 900.0), P=500.0, **_kw106).save("t106b2_druck.d2beam")
stab106("t106b2", (1, 1, 1), (1, 0, 0), nTeil=60, rubin=False, nl=(300.0, 900.0), P=500.0, **_kw106).save("t106b2_60_timoshenko.d2beam")
def rahmen106(nTeil):
    m = rubin104(rahmen104("t106c", True, nTeil, True)); m.d["neigv"] = 3
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"]
    m.streckenlast(st[0], 2, 1, 60.0, 30.0); m.streckenlast(st[2], 2, 1, 20.0, 80.0); return m
rahmen106(1).save("t106c_rahmen.d2beam"); rahmen106(32).save("t106c_ref_32_teile.d2beam")
m = weg101("t106d", 20.0, "2", nr="t106d")
m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 0, 0, 0.3, 20, 0.00001, 0, 0, 0, 0, 0, 1, None, []]]
a = m.knoten(0, 0); b = m.knoten(0, -9); st = m.stab(a, b); m.lager(a, (1, 1, 1)); m.knotenlast(b, 1, 1.0, 0.0); m.streckenlast(st, 2, 1, 400.0, 400.0)
rubin104(m).save("t106d_wegsteuerung_laengslast.d2beam")
for _t, _n in ((1, "t106e_eigengewicht"), (26, "t106e_ref_26_teile")):
    m = M("t106e", th2=True, nlf=2, kombis=[["K1", "1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 1; m.d["maxU_schief"] = "0"; m.d["nelteilungen"] = 13; m.d["epsForce_tol"] = "1e-9"
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 1500.0, 0.0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); b = m.knoten(2.5, -6); m.stab(a, b, nTeil=_t); m.lager(a, (1, 1, 1)); m.knotenlast(b, 2, 3.0, 0.0); rubin104(m).save(_n + ".d2beam")

# t107: Rubin-Stab, Eigenfrequenzen ohne Elementteilung (V3.27.0), ein Element je Stab. EI = 48000, EA = 3,6e6, μ = 0,3 t/m, L = 6 m
#       a) geschlossene Lösungen: gelenkig, Kragstütze, eingespannt, mit Schub und Drehträgheit, mit Druck, Zug und Bettung, b) Rahmen
#       mit Federgelenk, starren Enden, Knotenmasse, Einzel- und Längslasten (Normalkraft aus Kombination) gegen 32 Rubin-Teile und
#       gegen 64 Timoshenko-Elemente (ohne Zug, der zählt dort nicht), c) Stütze mit Eigengewicht in N(x), Druckkraft fast bis zum
#       Knicken, d) zwei gleiche Stützen (doppelter Eigenwert), e) masseloser Stab mit Kopfmasse, f) über der Knicklast, die der Stab
#       nur zwischen seinen Knoten hat
def dyn107(name, a, b, neigv=5, schub=0.0, k0=0.0, P=0.0, wichte=25.0, drehm="false", nTeil=1, rubin=True, senkrecht=False, nl=None, norm="masse"):
    m = M(name, nlf=1); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = neigv; m.d["eig_solver"] = "0"; m.d["drehmasse"] = drehm
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, wichte, schub, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    A = m.knoten(0, 0); B = m.knoten(0, -6) if senkrecht else m.knoten(6, 0); st = m.stab(A, B, k0=k0, nTeil=nTeil); m.lager(A, a)
    if b: m.lager(B, b)
    if P: m.knotenlast(B, 1, 0.0 if senkrecht else -P, P if senkrecht else 0.0)
    if nl: m.streckenlast(st, 1, 1, nl, nl)
    if P or nl: m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1
    m.d["zeitverlauf"] = dict(zv(), aktiv=False, normierung=norm)
    m.d["apptest"] = {"eigenform_grafik": [1, 2]}
    return rubin104(m) if rubin else m
for _n, _a, _b, _kw in (("a1_gelenkig", (1, 1, 0), (0, 1, 0), {"norm": "max"}), ("a2_kragarm", (1, 1, 1), None, {}), ("a3_eingespannt", (1, 1, 1), (0, 1, 1), {}),
                        ("a4_gelenkig_schub_drehmasse", (1, 1, 0), (0, 1, 0), {"schub": _GS5, "drehm": "true"}), ("a5_gelenkig_druck", (1, 1, 0), (0, 1, 0), {"P": 8000.0}),
                        ("a6_gelenkig_zug_bettung", (1, 1, 0), (0, 1, 0), {"P": -8000.0, "k0": 5000.0})):
    dyn107("t107" + _n[:2], _a, _b, **_kw).save(f"t107{_n}.d2beam")
def rahmen107(nTeil, rubin=True, faktor=1.0):
    m = M("t107b", nlf=2, kombis=[["K1", str(faktor), str(faktor)]]); m.d["stadyn"] = "1"; m.d["dyn_neigv"] = 8; m.d["eig_solver"] = "0"; m.d["drehmasse"] = "true"
    m.d["qswerte"] = [["t", "mat-1", 30000, 160000, 1200, 40, 30, 1, 25.0, 5.0 / 6.0, 0.3, 20, 1e-05, 0, 0, 0, 0, 0, 1]]
    a = m.knoten(0, 0); b = m.knoten(1, -8); c = m.knoten(9, -8); d = m.knoten(8, 0)
    m.federkennlinie("Dreh", "M", 20000.0)
    s1 = m.stab(a, b, aR=0.4, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Dreh", None, None, None), nTeil=nTeil)
    s2 = m.stab(b, c, aL=0.2, aR=0.2, gelenk=(0, 0, 0, 0, 0, 1), nTeil=nTeil); s3 = m.stab(c, d, nTeil=nTeil)
    m.lager(a, (1, 1, 1)); m.lager(d, (1, 1, 0), kphi=5000.0); knotenmasse(m, b, 2.0, 0.1)
    m.streckenlast(s1, 1, 1, -60.0, -30.0); m.streckenlast(s3, 1, 1, 20.0, 80.0); m.knotenlast(b, 2, -300.0, 900.0); m.knotenlast(c, 2, 0.0, 700.0)
    m.d["dyn_N_art"] = "kombination"; m.d["dyn_N_nr"] = 1; m.d["zeitverlauf"] = dict(zv(), aktiv=False)
    return rubin104(m) if rubin else m
rahmen107(1).save("t107b_rahmen.d2beam"); rahmen107(32).save("t107b_ref_32_teile.d2beam"); rahmen107(64, rubin=False).save("t107b_ref_64_timoshenko.d2beam")
_kw107 = dict(neigv=4, senkrecht=True, nl=300.0, schub=5.0 / 6.0)
dyn107("t107c", (1, 1, 1), None, **_kw107).save("t107c_laengslast.d2beam")
dyn107("t107c", (1, 1, 1), None, nTeil=64, rubin=False, **_kw107).save("t107c_ref_64_timoshenko.d2beam")
m = dyn107("t107d", (1, 1, 1), None, neigv=4, senkrecht=True); a = m.knoten(3, 0); b = m.knoten(3, -6); m.stab(a, b); m.lager(a, (1, 1, 1))
rubin104(m).save("t107d_doppelter_eigenwert.d2beam")
m = dyn107("t107e", (1, 1, 1), None, neigv=5, wichte=0.0); knotenmasse(m, 1, 10.0, 0.0); m.save("t107e_masselos_kopfmasse.d2beam")
dyn107("t107f", (1, 1, 1), (0, 1, 1), P=53000.0).save("t107f_instabil_im_stab.d2beam")

# t108: Rubin-Stab mit Voute (V4.0.0): Rechteck, b und h linear, ein Element je Stab. E = 30000 N/mm²
#       a) Knicklast mit geschlossener Lösung (b und h im gleichen Verhältnis, I vom Grad 4): gelenkig und Kragstütze, a3) wie a1 mit
#       vertauschten Enden, b) Kragarm nach Th. I. O. mit Einzellast, Längslast, Eigengewicht und Temperatur gegen Integrale, c) Stütze
#       nach Th. II. O. mit allen Lasten, Bettung, Schubbettung, Vorverformung und Schiefstellung gegen 24 Teile, c2) ohne
#       Schubbettung gegen 120 abgestufte Timoshenko-Stäbe, d) Rahmen mit starren Enden und Gelenk gegen 32 Teile, e) Turm von Rubin
#       (t103) mit zwei Stäben, Ersatzrechtecke mit denselben A und I an den Enden, f) Meldungen
def qs108(name, b, h, E=30000, wichte=0.0, schub=0.0, alphaT=1e-05, art=1):
    return [name, "mat-1", E, b * h ** 3 / 12.0, b * h, h, b, art, wichte, schub, 0.3, 0.5 * h, alphaT, 0, 0, 0, 0, 0, 1]
def querschnitte108(m, liste):
    m.d["qswerte"] = liste; m.d["qsclassname"] = ["QuerschnittRechteck"] * len(liste); m.d["nquerschnittsets"] = len(liste); m.d["version"] = 16
def voute108(st, a, e): st["stabTyp"] = 8; st["name_querschnitt"] = a; st["name_querschnitt_ende"] = e
def knick108(name, qa, qe, a, b, P=100.0):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["epsForce_tol"] = "1e-9"; m.d["neigv"] = 3; m.d["maxU_schief"] = "0"
    querschnitte108(m, [qs108("A", *qa), qs108("E", *qe)])
    A = m.knoten(0, 0); B = m.knoten(0, -6); voute108(m.stab(A, B), "A", "E"); m.lager(A, a)
    if b: m.lager(B, b)
    m.knotenlast(B, 1, 0.0, P); return m
knick108("t108a1", (30, 40), (15, 20), (1, 1, 0), (1, 0, 0)).save("t108a1_gelenkig.d2beam")
knick108("t108a2", (30, 40), (15, 20), (1, 1, 1), None).save("t108a2_kragstuetze.d2beam")
knick108("t108a3", (3, 4), (30, 40), (1, 1, 0), (1, 0, 0), P=10.0).save("t108a3_gelenkig_1_zu_10.d2beam")
m = M("t108b", nlf=5); querschnitte108(m, [qs108("A", 30, 60, wichte=25.0), qs108("E", 20, 25, wichte=25.0)])
A = m.knoten(0, 0); B = m.knoten(4, -3); st = m.stab(A, B); voute108(st, "A", "E"); m.lager(A, (1, 1, 1))
m.knotenlast(B, 2, 10.0, 20.0); m.streckenlast(st, 3, 1, 12.0, 4.0); temperaturlast(m, st, 4, 5.0, 25.0); temperaturlast(m, st, 5, 20.0, 20.0)
m.save("t108b_kragarm_th1.d2beam")
def stuetze108(name, nTeil=1, k1=200.0, stufen=0):
    """stufen > 0: abgestufte Timoshenko-Stäbe mit dem Querschnitt in ihrer Mitte"""
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["epsForce_tol"] = "1e-9"; m.d["neigv"] = 3; m.d["maxU_schief"] = "25" if not stufen and k1 else "0"
    L, k0 = 6.0, 300.0
    lin = lambda a, e, x: a + (e - a) * x / L
    if stufen:
        kn = [m.knoten(0, -L * i / stufen) for i in range(stufen + 1)]; n = stufen
        querschnitte108(m, [qs108(f"q{i}", lin(30, 20, (i + 0.5) * L / n), lin(50, 25, (i + 0.5) * L / n)) for i in range(n)])
        m.d["nelteilungen"] = 1; w0 = lambda x: 6.0 * x / L + 40.0 * x / L * (1.0 - x / L)
    else:
        kn = [m.knoten(0, 0), m.knoten(0, -L)]; n = 1; querschnitte108(m, [qs108("A", 30, 50), qs108("E", 20, 25)]); m.d["nelteilungen"] = 24
    m.lager(kn[0], (1, 1, 0)); m.lager(kn[-1], (1, 0, 0)); m.knotenlast(kn[-1], 1, 0.0, 700.0)
    for i in range(n):
        xa, xe = L * i / n, L * (i + 1) / n
        st = m.stab(kn[i], kn[i + 1], k0=k0, k1=k1, nTeil=nTeil, qs=f"q{i}")
        if not stufen: voute108(st, "A", "E")
        m.streckenlast(st, 1, 1, lin(100.0, 30.0, xa), lin(100.0, 30.0, xe)); m.streckenlast(st, 1, 0, lin(12.0, 4.0, xa), lin(12.0, 4.0, xe))
        # Temperatur: gleiche Krümmung wie bei der Voute, also ΔT/h mit der Höhe in der Mitte
        temperaturlast(m, st, 1, 5.0, 25.0)
        if stufen: m.vorverformung(st, 1, w0(xa), w0(0.5 * (xa + xe)) - 0.5 * (w0(xa) + w0(xe)), w0(xe))
        else: m.einzellast(st, 1, 3.0, 25.0, My=8.0); m.vorverformung(st, 1, 0.0, 10.0, 6.0)
    if stufen: m.knotenlast(kn[n // 2], 1, 25.0, 0.0, 8.0)
    return m
stuetze108("t108c").save("t108c_stuetze.d2beam"); stuetze108("t108c", 24).save("t108c_ref_24_teile.d2beam")
stuetze108("t108c2", k1=0.0).save("t108c2_stuetze_ohne_schubbettung.d2beam"); stuetze108("t108c2", k1=0.0, stufen=120).save("t108c2_ref_120_stufen.d2beam")
def rahmen108(nTeil):
    m = rubin104(rahmen104("t108d", True, nTeil, True)); m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"
    querschnitte108(m, [qs108("t", 30, 40), qs108("dick", 35, 70)])
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab": voute108(e, "t", "dick")
    return m
rahmen108(1).save("t108d_rahmen.d2beam"); rahmen108(32).save("t108d_ref_32_teile.d2beam")
def turm108():
    L, t = 150.0, 0.5; r = lambda x: 4.0 - 0.01 * x
    m = M("t108e", th2=True, nlf=3, kombis=[["K1", "", "1", "1"]]); m.d["n_iter"] = 50; m.d["epsForce_tol"] = "1e-9"; m.d["maxU_schief"] = "0"; m.d["nelteilungen"] = 20
    def ersatz(name, x):
        A = 2.0 * math.pi * r(x) * t; h = math.sqrt(6.0 * (r(x) ** 2 + t * t / 4.0)); return qs108(name, 100.0 * A / h, 100.0 * h)
    querschnitte108(m, [ersatz("x0", 0.0), ersatz("x100", 100.0), ersatz("x150", 150.0)])
    kn = [m.knoten(0, 0), m.knoten(0, -100), m.knoten(0, -150)]; m.lager(kn[0], (1, 1, 1))
    for i, (xa, xe) in enumerate(((0.0, 100.0), (100.0, 150.0))):
        st = m.stab(kn[i], kn[i + 1]); voute108(st, ("x0", "x100")[i], ("x100", "x150")[i])
        m.streckenlast(st, 2, 1, 480.0 - 1.2 * xa, 480.0 - 1.2 * xe); m.streckenlast(st, 3, 0, 17.0 - 0.04 * xa, 17.0 - 0.04 * xe)
        rm = r(0.5 * (xa + xe)); temperaturlast(m, st, 3, 0.0, -15.0 * math.sqrt(6.0 * (rm * rm + t * t / 4.0)) / (2.0 * rm))     # Krümmung wie mit dem Durchmesser 2r
        m.vorverformung(st, 3, xa, 0.0, xe)
    m.knotenlast(kn[2], 2, 0.0, 20000.0); m.knotenlast(kn[2], 3, 250.0, 0.0); m.knotenlast(kn[1], 3, 120.0, 0.0); return m
turm108().save("t108e_turm_zwei_staebe.d2beam")
def meldung108(name, qe, stadyn="0", typ=8):
    m = M(name, nlf=1); querschnitte108(m, [qs108("A", 30, 40, schub=0.833)] + ([qe] if qe else [])); m.d["stadyn"] = stadyn
    A = m.knoten(0, 0); B = m.knoten(6, 0); st = m.stab(A, B); voute108(st, "A", "E"); st["stabTyp"] = typ
    m.lager(A, (1, 1, 1)); m.knotenlast(B, 1, 0.0, 10.0); m.save(name + ".d2beam")
meldung108("t108f1_kein_rechteck", qs108("E", 30, 60, art=2)); meldung108("t108f2_anderer_e_modul", qs108("E", 30, 60, E=33000))
meldung108("t108f4_fehlt", None)
meldung108("t108f5_faktor_20", qs108("E", 30, 1.9)); meldung108("t108f6_schubfaktor_hinweis", qs108("E", 30, 60))
meldung108("t108f7_timoshenko_konstant", qs108("E", 30, 60), typ=0)

# t109: Rubin-Stab mit Voute, Eigenfrequenzen ohne Elementteilung (V4.1.0), ein Element je Stab, E = 30000 N/mm², Wichte 25 kN/m³
#       a) gegen eine unabhängige Integration (Runge-Kutta), längs dazu geschlossene Lösungen: a1) Kragarm 30/40 auf 15/20, a2) gelenkig, b
#       wächst und h fällt, mit Druckkraft und Drehträgheit, a3) eingespannt – gelenkig 3/4 auf 30/40, b) Rahmen (wie t107b) mit
#       Federgelenk, starren Enden, Knotenmasse, Masse aus Lasten, N(x) aus einer Kombination gegen 32 Teile, c) Stütze mit
#       Eigengewicht und Längslast in N(x) gegen 120 abgestufte Timoshenko-Stäbe, d) Turm von Rubin (t103b) mit zwei Stäben,
#       e) masselos mit Kopfmasse, f) zwischen den Knoten ausgeknickt
def dyn109(m, neigv, drehm="false", norm="masse"):
    m.d["stadyn"] = "1"; m.d["dyn_neigv"] = neigv; m.d["eig_solver"] = "0"; m.d["drehmasse"] = drehm
    m.d["zeitverlauf"] = dict(zv(), aktiv=False, normierung=norm); return m
def stab109(name, qa, qe, a, b, neigv, P=0.0, wichte=25.0, **kw):
    m = dyn109(M(name, nlf=1), neigv, **kw); querschnitte108(m, [qs108("A", *qa, wichte=wichte), qs108("E", *qe, wichte=wichte)])
    A = m.knoten(0, 0); B = m.knoten(6, 0); voute108(m.stab(A, B), "A", "E"); m.lager(A, a); m.d["apptest"] = {"eigenform_grafik": [1, 2]}
    if b: m.lager(B, b)
    if P: m.knotenlast(B, 1, -P, 0.0); m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1
    return m
stab109("t109a1", (30, 40), (15, 20), (1, 1, 1), None, 6).save("t109a1_kragarm.d2beam")
stab109("t109a2", (20, 60), (40, 25), (1, 1, 0), (0, 1, 0), 6, P=3000.0, drehm="true").save("t109a2_gelenkig_druck_drehmasse.d2beam")
stab109("t109a3", (3, 4), (30, 40), (1, 1, 1), (0, 1, 0), 8).save("t109a3_eingespannt_gelenkig_1_zu_10.d2beam")
def rahmen109(nTeil):
    m = rahmen107(nTeil); querschnitte108(m, [qs108("t", 30, 40, wichte=25.0), qs108("dick", 35, 70, wichte=25.0)])
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab": voute108(e, "t", "dick")
    m.streckenlast([e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][1], 3, 1, 15.0, 15.0)     # Gleichlast: Masse je Element ist der Mittelwert
    m.d["nloadcases"] = m.d["max_Lastfall"] = 3; m.d["combination"] = [["K1", "1", "1", "1"]]; m.d["max_value_lasten"].append({"eload": 0}); m.d["loadcases"] = [["Wind", "W", "0.6", "0.2", "0", "", "false", ""]] * 2 + [["Ausbau", "G", "", "", "", "", "true", ""]]
    return m
rahmen109(1).save("t109b_rahmen.d2beam"); rahmen109(32).save("t109b_ref_32_teile.d2beam")
def stuetze109(stufen=0):
    m = dyn109(M("t109c", nlf=2, kombis=[["K1", "1", "1"]]), 5, drehm="true"); L = 6.0; n = stufen or 1; lin = lambda a, e, x: a + (e - a) * x / L
    kn = [m.knoten(0, -L * i / n) for i in range(n + 1)]; m.lager(kn[0], (1, 1, 1)); m.knotenlast(kn[-1], 2, 0.0, 300.0)
    if stufen: querschnitte108(m, [qs108(f"q{i}", lin(30, 20, (i + 0.5) * L / n), lin(50, 25, (i + 0.5) * L / n), wichte=25.0) for i in range(n)])
    else: querschnitte108(m, [qs108("A", 30, 50, wichte=25.0), qs108("E", 20, 25, wichte=25.0)])
    for i in range(n):
        st = m.stab(kn[i], kn[i + 1], qs=f"q{i}"); m.streckenlast(st, 2, 1, lin(200.0, 80.0, L * i / n), lin(200.0, 80.0, L * (i + 1) / n))
        if not stufen: voute108(st, "A", "E")
    m.d["dyn_N_art"] = "kombination"; m.d["dyn_N_nr"] = 1; return m
stuetze109().save("t109c_stuetze.d2beam"); stuetze109(120).save("t109c_ref_120_stufen.d2beam")
def turm109():
    r = lambda x: 4.0 - 0.01 * x
    m = dyn109(M("t109d", nlf=2), 3)
    def ersatz(name, x):
        A = math.pi * r(x); h = math.sqrt(6.0 * (r(x) ** 2 + 0.0625)); return qs108(name, 100.0 * A / h, 100.0 * h, wichte=90.0 / math.pi)
    querschnitte108(m, [ersatz("x0", 0.0), ersatz("x100", 100.0), ersatz("x150", 150.0)])
    kn = [m.knoten(0, 0), m.knoten(0, -100), m.knoten(0, -150)]; m.lager(kn[0], (1, 1, 1)); m.knotenlast(kn[2], 2, 0.0, 20000.0)
    for i, (xa, xe) in enumerate(((0.0, 100.0), (100.0, 150.0))):
        st = m.stab(kn[i], kn[i + 1]); voute108(st, ("x0", "x100")[i], ("x100", "x150")[i]); m.streckenlast(st, 2, 1, 480.0 - 1.2 * xa, 480.0 - 1.2 * xe)
    m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 2; return m
turm109().save("t109d_turm_zwei_staebe.d2beam")
m = stab109("t109e", (30, 40), (15, 20), (1, 1, 1), None, 5, wichte=0.0); knotenmasse(m, 1, 10.0, 0.0); m.save("t109e_masselos_kopfmasse.d2beam")
stab109("t109f", (30, 40), (15, 20), (1, 1, 1), (0, 1, 1), 3, P=13200.0).save("t109f_instabil_im_stab.d2beam")

# t110: Ausgangszustand und Laststeigerung nach Th. II. O. mit linearen Materialeigenschaften (V4.1.0, vorher wurde die Einstellung übergangen)
#       a) Kragstütze wie t101a mit Wegsteuerung, b) wie t101c, Pendelstütze „nur Zug“ unter Druck und Riegel „nur Druck“: beide wirken linear,
#       c) Rahmen wie t23d: Fließgelenke bleiben elastisch, K2 = 5 LF 2 in Schritten ab K1, K3 = dieselbe Last auf einmal,
#       c_ref) nur K3 ohne Laststeigerung, d) Schichtenstab wie t38c, Last in 8 Schritten
m = stuetze101("t110a", 20.0, nr="a"); m.d["matprop_flag"] = "0"; m.save("t110a_weg_th2_linear.d2beam")
m = weg101("t110b", 15.0, "2", n=20, nr="c"); m.d["matprop_flag"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -6); c = m.knoten(4, 0); d = m.knoten(4, -6); m.stab(a, b, nTeil=4)
m.stab(c, d)["stabTyp"] = 2; m.stab(b, d)["stabTyp"] = 3
m.lager(a, (1, 1, 1)); m.lager(c, (1, 1, 0)); m.knotenlast(b, 1, 5.0, 0.0); m.knotenlast(d, 2, 0.0, 1000.0)
m.save("t110b_weg_th2_linear_nur_zug.d2beam")
for name in ("t110c_rahmen_linear", "t110c_ref_eine_kombination"):
    ref = "ref" in name
    m = M(name[:5], th2=True, nlf=2, kombis=[["K3", "1", "5"]] if ref else [["K1", "1", ""], ["K2", "", "1"], ["K3", "1", "5"]]); m.d["matprop_flag"] = "0"
    m.federkennlinie("Mpl", "M", 1.0e7, 100.0, -100.0)
    A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(3, -4); D = m.knoten(6, -4); E = m.knoten(6, 0)
    m.stab(A, B, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None)); m.stab(B, C); m.stab(C, D)
    m.stab(E, D, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Mpl", None, None, None))
    m.lager(A, (1, 1, 1)); m.lager(E, (1, 1, 1)); m.knotenlast(C, 1, 0.0, 100.0); m.knotenlast(B, 2, 10.0, 0.0)
    if not ref: m.d["kombination_nl"] = [knl(), knl(ausgang=1, aufbringen="steigern", dl=0.5, lmax=5.0, kk="2", r=0), knl()]
    m.save(name + ".d2beam")
m, a, b, st = th2_schicht("t110d", 6, 3.0, kragarm=True); m.knotenlast(b, 1, 50.0, 10000.0)
m.d["kombination_nl"] = [knl(n=8, kk="2", r=0)]; m.save("t110d_schicht_schritte.d2beam")
# t111: Verformungen im Stab bei der Laststeigerung (V4.2.0). Beidseitig eingespannter Stab L = 6 m, q = 20 kN/m (LF 1, K1 fest), Druck P (LF 2) gesteigert
#       a) Rubin-Stab mit einem Element gegen die geschlossene Lösung, b) dasselbe mit acht Timoshenko-Elementen, c) hundertfache Gleichlast:
#       Biegelinie steiler als 0,1 rad, d) beide Enden auch längs fest, q gesteigert: kein freier Knoten, Durchbiegung im Stab von selbst, Seilwirkung
def stab111(name, typ=8, nTeil=1, achse="stab", laengs_fest=False, q=20.0, P=1000.0, lmax=40.0, dl=4.0):
    m = M(name, th2=True, nlf=2, kombis=[["K1", "1", ""], ["K2", "", "1"]]); m.d["matprop_flag"] = "0"
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, nTeil=nTeil); st["stabTyp"] = typ
    m.streckenlast(st, 1, 0, q, q); m.lager(a, (1, 1, 1)); m.lager(b, (1 if laengs_fest else 0, 1, 1)); m.knotenlast(b, 2, -P, 0.0)
    m.d["kombination_nl"] = [knl(), {**knl(ausgang=1, aufbringen="steigern", dl=dl, lmax=lmax), "achse": achse}]
    return m
stab111("t111a").save("t111a_eingespannt_rubin.d2beam")
stab111("t111b", typ=0, nTeil=8).save("t111b_eingespannt_timoshenko_8.d2beam")
stab111("t111c", q=2000.0, dl=2.0).save("t111c_neigung_zu_gross.d2beam")
m = stab111("t111d", laengs_fest=True, q=200.0, achse="knoten"); m.d["combination"] = [["K1", "", "1"], ["K2", "1", ""]]
m.d["kombination_nl"] = [knl(), knl(aufbringen="steigern", dl=2.0, lmax=10.0)]; m.save("t111d_seilwirkung.d2beam")
# t112: Rubin-Stab mit Bewehrung, ideelle Querschnittswerte wie beim Timoshenko-Stab (V4.4.0). Rechteck 30/40, E = 30000, Bewehrung
#       oben und unten je 10 cm² im Abstand 5 cm vom Rand (E_s = 200000), Kragstütze 9 m mit H = 10 kN und P = 1000 kN:
#       a) ein Element gegen die geschlossene Lösung mit EI_i, Stahlspannung am Fuß, b) Bewehrung nur in den unteren 3 m (zwei Elemente),
#       c) wie a mit „Materialeigenschaften nichtlinear“: bleibt ungerissen, d) Rahmen wie t104c/d mit Bewehrung nur unten, im Stiel nur
#       auf der halben Höhe, gegen Timoshenko-Stäbe (Th. I. O. ungeteilt, Th. II. O. 32 Teile), e) Eigenfrequenzen, f) Voute: Meldung
def bewehrt112(m, staebe, satz="beidseits", xe=-1):
    m.d["version"] = 15
    lage = lambda z, bezug: {"n": None, "d": None, "As": 10, "z": z, "bezug": bezug}
    m.d["bewehrungssaetze"] = [{"name": "beidseits", "sorte": "", "Es": 200000, "lagen": [lage(5, "o"), lage(5, "u")]},
                               {"name": "unten", "sorte": "", "Es": 200000, "lagen": [lage(5, "u")]}]
    for st in staebe:
        st["bewehrung"] = [{"satz": satz, "xa": 0, "xe": xe, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
    return m
def stuetze112(name, xe=-1, nl=False):
    m = kragstuetze104(name, 1000.0); m.d["elements"][-1]["knlast"].update({"Px": 10.0, "Px_org": 10.0, "p": [10.0, 1000.0, 0]})
    if nl: m.d["matprop_flag"] = "1"
    return rubin104(bewehrt112(m, m.d["elements"][:1], xe=xe))
stuetze112("t112a").save("t112a_rubin_bewehrt.d2beam")
stuetze112("t112b", xe=3.0).save("t112b_rubin_teilweise_bewehrt.d2beam")
stuetze112("t112c", nl=True).save("t112c_rubin_bewehrt_nl.d2beam")
def rahmen112(name, th2, nTeil=1):
    m = rahmen104(name, th2, nTeil); staebe = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"]
    bewehrt112(m, staebe[1:], "unten"); return bewehrt112(m, staebe[:1], "unten", 3.8)
rahmen112("t112d", False).save("t112d_ref_timoshenko_th1.d2beam"); rubin104(rahmen112("t112d", False)).save("t112d_rubin_th1.d2beam")
rahmen112("t112d", True, 32).save("t112d_ref_timoshenko_th2.d2beam"); rubin104(rahmen112("t112d", True)).save("t112d_rubin_th2.d2beam")
m = dyn107("t112e", (1, 1, 1), None); bewehrt112(m, m.d["elements"][:1]).save("t112e_rubin_bewehrt_eigenfrequenz.d2beam")
m = stab109("t112f", (30, 40), (30, 60), (1, 1, 1), None, 3); m.d["stadyn"] = "0"; del m.d["apptest"]
v = m.d["version"]; bewehrt112(m, [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"]); m.d["version"] = v; m.save("t112f_rubin_voute_bewehrung_meldung.d2beam")
# t113: Elementlast Versetzung (V4.5.0): Sprung Δu, Δw [mm] bzw. Knick Δφ [mrad], rechtes minus linkes Schnittufer. L = 6 m, EI = 48000,
#       EA = 3,6e6. a) beidseitig eingespannt, Schnitt bei 2 m: Timoshenko-, Rubin-, Bernoulli-Stab, schubweich, Kombinationspfad (nichtlinear) und
#       Laststeigerung, b) Einfeldträger: keine Schnittgrößen, c) Δu gegen Spannschloss, d) an den Stabenden gegen Knotenverformungen,
#       e) Satz von Betti: Rahmen mit starren Enden, Federgelenk und gedrehtem Lager, Rubin-Stab mit Bettung bzw. Voute, f) Th. II. O.: Druckstab mit
#       Knick, g) Fachwerkstab, h) Gelenk an der Schnittstelle, i) Meldungen
def versetzung(m, st, lf, x, du=0.0, dw=0.0, dphi=0.0):
    m.d["version"] = 17
    st["elast"].append({"seq": m.s(), "className": "TCAD_Versetzung", "lastfall": lf, "isActive": True, "isSelected": False,
                        "multiSelected": False, "typ": 6, "xv": x, "du": du, "dw": dw, "dphi": dphi})
def stab113(name, lager_a, lager_b, typ=0, nlf=3, th2=False, kombis=None, x=2.0, nTeil=1, schub=0.0):
    m = M(name, nlf=nlf, th2=th2, kombis=kombis); m.d["qswerte"][0][9] = schub
    a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b, nTeil=nTeil); st["stabTyp"] = typ; m.lager(a, lager_a); m.lager(b, lager_b)
    if x is not None:
        versetzung(m, st, 1, x, du=10.0); versetzung(m, st, 2, x, dw=10.0); versetzung(m, st, 3, x, dphi=10.0)
    return m, a, b, st
_F113 = (1, 1, 1)
for _n, _t, _s, _nt in (("t113a1_timoshenko", 0, 0.0, 1), ("t113a2_rubin", 8, 0.0, 1), ("t113a3_bernoulli", 4, 0.0, 3), ("t113a4_schubweich", 0, 5.0 / 6.0, 2)):
    m, a, b, st = stab113(_n[:6], _F113, _F113, typ=_t, schub=_s, nTeil=_nt); m.d["apptest"] = {"pdf": _t == 0}; m.save(_n + ".d2beam")
m, a, b, st = stab113("t113a5", _F113, _F113, kombis=[["K1", "1", "", ""], ["K2", "", "1", ""], ["K3", "", "", "1"], ["K4", "", "", "1"]])
m.d["matprop_flag"] = "1"; m.d["kombination_nl"] = [knl(), knl(), knl(), knl(aufbringen="steigern", dl=0.5, lmax=1.0)]; m.save("t113a5_nichtlinear.d2beam")
m, a, b, st = stab113("t113b", (1, 1, 0), (0, 1, 0)); m.save("t113b_einfeldtraeger.d2beam")
m, a, b, st = stab113("t113c", _F113, _F113, nlf=2, x=None); versetzung(m, st, 1, 2.0, du=10.0); m.save("t113c_versetzung.d2beam")
m, a, b, st = stab113("t113c", _F113, _F113, nlf=2, x=None)
st["elast"].append({"seq": m.s(), "className": "TCAD_Spannschloss", "lastfall": 1, "isActive": True, "isSelected": False, "multiSelected": False, "typ": 4, "ds": -10.0})
m.save("t113c_ref_spannschloss.d2beam")
for _n, _t in (("t113d1_enden_timoshenko", 0), ("t113d2_enden_rubin", 8)):
    m, a, b, st = stab113(_n[:6], _F113, _F113, typ=_t, nlf=4, x=None)
    versetzung(m, st, 1, 0.0, 1.0, 5.0, 3.0); m.knotenverformung(a, 2, "1.0", "5.0", "3.0")
    versetzung(m, st, 3, 6.0, 1.0, 5.0, 3.0); m.knotenverformung(b, 4, "-1.0", "-5.0", "-3.0"); m.save(_n + ".d2beam")
def rahmen113(name, typ):
    m = M(name, nlf=4); m.d["qswerte"][0][9] = 5.0 / 6.0
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(7, -4); d = m.knoten(7, 0); m.federkennlinie("Dreh", "M", 20000.0)
    s1 = m.stab(a, b, aR=0.3, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Dreh", None, None, None)); s2 = m.stab(b, c, aL=0.2, aR=0.4); s3 = m.stab(c, d)
    for s in (s1, s2, s3): s["stabTyp"] = typ
    m.lager(a, (1, 1, 1)); m.lager(d, (0, 1, 0)); m.d["elements"][-1]["node"]["phi"] = 30
    m.einzellast(s2, 1, 3.4, 1000.0); versetzung(m, s1, 2, 1.5, du=10.0); versetzung(m, s1, 3, 1.5, dw=10.0); versetzung(m, s1, 4, 1.5, dphi=10.0)
    return m
rahmen113("t113e1", 0).save("t113e1_betti_rahmen.d2beam"); rahmen113("t113e2", 8).save("t113e2_betti_rahmen_rubin.d2beam")
rahmen113("t113e3", 4).save("t113e3_betti_rahmen_bernoulli.d2beam")
def betti113(name):
    m, a, b, st = stab113(name, (1, 1, 1), (0, 1, 0), typ=8, nlf=4, x=None)
    m.einzellast(st, 1, 4.0, 1000.0, 1000.0); versetzung(m, st, 2, 2.0, du=10.0); versetzung(m, st, 3, 2.0, dw=10.0); versetzung(m, st, 4, 2.0, dphi=10.0)
    return m, st
m, st = betti113("t113e4"); st["k_0"] = 20000.0; m.save("t113e4_betti_rubin_bettung.d2beam")
m, st = betti113("t113e5"); querschnitte108(m, [qs108("A", 30, 60), qs108("E", 20, 30)]); voute108(st, "A", "E"); m.d["version"] = 17
m.save("t113e5_betti_rubin_voute.d2beam")
for _n, _t, _nt in (("t113f1_th2_rubin", 8, 1), ("t113f2_th2_timoshenko", 0, 16), ("t113f3_th2_bernoulli", 5, 8)):
    m, a, b, st = stab113(_n[:6], (1, 1, 0), (0, 1, 0), typ=_t, nlf=2, th2=True, kombis=[["K1", "1", "1"], ["K2", "1", "-0.5"]], x=None, nTeil=_nt)
    m.d["n_iter"] = 50; m.knotenlast(b, 1, -5000.0, 0.0); versetzung(m, st, 2, 3.0, du=4.0, dphi=10.0); m.save(_n + ".d2beam")
m, a, b, st = stab113("t113g", _F113, _F113, nlf=1, x=None); st["stabTyp"] = 1; versetzung(m, st, 1, 0.0, du=10.0); m.save("t113g_fachwerkstab.d2beam")
m, a, b, st = stab113("t113h", _F113, _F113, x=None, nlf=1); st["gelenk"] = [0, 0, 1, 0, 0, 0]; st["nGelenke"] = 1
versetzung(m, st, 1, 0.0, dphi=10.0); m.save("t113h_gelenk_hinweis.d2beam")
m, a, b, st = stab113("t113i1", _F113, _F113, th2=True, kombis=[["K1", "1", "1", "1"]]); m.save("t113i1_meldung_dw_th2.d2beam")
m, a, b, st = stab113("t113i2", _F113, _F113, x=7.0); m.save("t113i2_meldung_stelle.d2beam")
m, a, b, st = stab113("t113i3", _F113, _F113); st["stabTyp"] = 1; m.save("t113i3_meldung_fachwerkstab.d2beam")
def dazu113(quelle, name):
    d = json.load(open(quelle + ".d2beam")); d["version"] = 17
    st = next(e for e in d["elements"] if e["className"] == "TCAD_Stab")
    st["elast"].append({"seq": 9999, "className": "TCAD_Versetzung", "lastfall": 1, "isActive": True, "isSelected": False, "multiSelected": False,
                        "typ": 6, "xv": 1.0, "du": 1.0, "dw": 0.0, "dphi": 0.0})
    json.dump(d, open(name + ".d2beam", "w"), indent=1)
dazu113("t59a_spann_gerade", "t113i4_meldung_schichtenstab"); dazu113("t30a_bau_stiel_riegel_soll", "t113i5_meldung_bauphase")
dazu113("t31a_kriechen_einfeldtraeger", "t113i6_meldung_kriechen"); dazu113("t28a_zv_sprung", "t113i7_meldung_zeitverlauf")
# t114: Einflusslinien (V4.6.0, stadyn "4"). Zu jedem System ..._el ein Zwilling ..._last mit gewöhnlicher Statik: je Lastfall eine Last 1000 kN,
#       die Ordinate mal 1000 ist die gesuchte Größe (Vergleich in pruefen.py über das Feld apptest.einfluss). Im Modell ..._el stehen dieselben
#       Lasten, Th. II. O. und nichtlineares Material, nichts davon darf wirken. a) verschieblicher Rahmen (Meskouris/Hake, S. 249), b) Einfeld- und
#       Zweifeldträger mit Formeln, c) Rahmen mit starren Enden, Federgelenk, gedrehtem Lager, Lagerfedern, mit drei Stabtypen, d) Rubin-Stab mit
#       Voute, e) mit Bettung, f) Fachwerke mit Lastgurt, g) Fachwerkstäbe im Stabwerk, h) Gelenk an der Stelle, i) Meldungen
def einfluss114(name, m, linien, lasten, nt, last_nt=None, **felder):
    """linien: (Stab, 'N'|'V'|'M', x) oder (Lager, Richtung 0..2); lasten: (Stab, x, 'v'|'h'|'s') oder (Knoten, None, 'v'|'h'); nt: Teile je Stab"""
    staebe = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"]
    lager = [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
    for e in staebe + lager: e["einfluss"] = []
    vergleich = {"lasten": [], "nt": last_nt or nt}
    for l in linien:
        if len(l) == 3:
            l[0]["einfluss"].append({"name": "", "groesse": l[1], "x": l[2]})
        else:
            l[0]["einfluss"].append({"name": "", "richtung": l[1]})
    for i, (st, x, art) in enumerate(lasten):
        if x is None:
            m.knotenlast(st, i + 1, 1000.0 * (art == "h"), 1000.0 * (art == "v")); vergleich["lasten"].append(["knoten", st + 1, art])
            continue
        m.einzellast(st, i + 1, x, 1000.0 * (art != "h"), 1000.0 * (art == "h")); st["elast"][-1]["stabbezug"] = art == "s"
        vergleich["lasten"].append([staebe.index(st) + 1, x, art])
    m.d["version"] = 18; m.d["nloadcases"] = m.d["max_Lastfall"] = len(lasten); m.d["loadcases"] = [[""] for _ in lasten]
    m.d["apptest"] = {"einfluss": vergleich}
    for art in ("last", "el"):
        d = json.loads(json.dumps(m.d))
        for e in d["elements"]:
            if e["className"] == "TCAD_Stab": e["nTeil"] = nt if art == "el" else (last_nt or nt)
        if art == "last":
            for q in d["qswerte"]: q[8] = 0.0                    # ohne Eigengewicht, im Modell _el darf es nicht wirken
        neu = M(name); neu.d = d
        if art == "el":
            d.update({"stadyn": "4", "THIIO_flag": "1", "matprop_flag": "1", "ncombinations": 1, "combination": [["K1"] + ["1"] * len(lasten)]}); d.update(felder)
        neu.save(name + "_" + art + ".d2beam")
def rahmen114():
    m = M("t114a"); querschnitte108(m, [["IPE", "mat-1", 210000, 1940, 28.5, 20, 10, 2, 78.5, 0, 0.3, 10, 1.2e-05, 0, 0, 0, 0, 0, 1],
                                       ["Stiel", "mat-2", 210000, 1940, 1000, 20, 10, 2, 78.5, 0, 0.3, 10, 1.2e-05, 0, 0, 0, 0, 0, 1]])
    k = [m.knoten(*p) for p in ((0, 0), (6, 0), (12, 0), (18, 0), (6, 4), (15, 4))]
    s = [m.stab(k[a], k[b], qs=q) for a, b, q in ((0, 1, "IPE"), (1, 2, "IPE"), (2, 3, "IPE"), (4, 1, "Stiel"), (2, 5, "Stiel"))]
    for i, f in ((0, (0, 1, 0)), (3, (0, 1, 0)), (4, (1, 1, 1)), (5, (1, 1, 0))): m.lager(k[i], f)
    return m, s, [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
m, s, lg = rahmen114()
einfluss114("t114a_rahmen", m, [(s[2], "M", 3.0), (s[1], "V", 0.0), (s[3], "N", 2.0), (lg[2], 1), (lg[2], 2), (lg[3], 0)],
            [(st, x, "v") for st in s[:3] for x in (1.5, 3.0, 4.5)] + [(s[3], 3.0, "s"), (s[4], 2.5, "s"), (s[4], 2.5, "v"), (s[1], 3.0, "h"), (s[3], 3.0, "h"), (s[4], 2.5, "h")], 4, nelteilungen=96)
for _n, _t, _schub in (("t114b1_traeger_timoshenko", 0, 0.0), ("t114b2_traeger_schubweich", 0, 5.0 / 6.0), ("t114b3_traeger_rubin", 8, 5.0 / 6.0)):
    m = M(_n[:6]); m.d["qswerte"][0][9] = _schub
    k = [m.knoten(x, 0) for x in (0, 6, 12, 14, 20)]; s = [m.stab(k[0], k[1]), m.stab(k[1], k[2]), m.stab(k[3], k[4])]
    for st in s: st["stabTyp"] = _t
    for i, f in ((0, (1, 1, 0)), (1, (0, 1, 0)), (2, (0, 1, 0)), (3, (1, 1, 0)), (4, (0, 1, 0))): m.lager(k[i], f)
    lg = [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
    einfluss114(_n, m, [(s[2], "M", 2.0), (s[2], "V", 2.0), (lg[3], 1), (s[0], "M", 6.0), (lg[1], 1), (s[0], "V", 0.0)],
                [(st, x, "v") for st in s for x in (1.0, 3.0, 4.0)], 1, 6, nelteilungen=12)
for _n, _t in (("t114c1_rahmen_timoshenko", 0), ("t114c2_rahmen_rubin", 8), ("t114c3_rahmen_bernoulli", 4)):
    m = M(_n[:6]); m.d["qswerte"][0][9] = 5.0 / 6.0
    a = m.knoten(0, 0); b = m.knoten(1, -4); c = m.knoten(7, -4); d = m.knoten(7, 0); e = m.knoten(11, -5); m.federkennlinie("Dreh", "M", 20000.0)
    _L = math.sqrt(17.0) - 0.3
    s1 = m.stab(a, b, aR=0.3, gelenk=(0, 0, 1, 0, 0, 0), feder=(None, None, "Dreh", None, None, None)); s2 = m.stab(b, c, aL=0.2, aR=0.4); s3 = m.stab(c, d); s4 = m.stab(c, e)
    for st in (s1, s2, s3, s4): st["stabTyp"] = _t
    m.lager(a, (1, 1, 1)); m.lager(d, (0, 1, 0)); m.d["elements"][-1]["node"]["phi"] = 30
    m.lager(e, (0, 0, 0), kx=3000.0, kz=8000.0, kphi=5000.0); m.d["elements"][-1]["node"]["phi"] = -20
    lg = [x for x in m.d["elements"] if x["className"] == "TCAD_Lager"]
    einfluss114(_n, m, [(s1, g, _L / 2) for g in "NVM"] + [(s2, g, 1.35) for g in "NVM"] + [(lg[0], 0), (lg[0], 2), (lg[1], 1), (lg[2], 0), (lg[2], 1), (lg[2], 2)],
                [(s1, _L / 4, "v"), (s1, _L / 4, "s"), (s1, 0.75 * _L, "s"), (s2, 2.7, "v"), (s2, 4.05, "v"), (s3, 1.0, "s"), (s3, 3.0, "v"), (s4, math.sqrt(17.0) / 2, "v"), (s4, math.sqrt(17.0) / 4, "s"), (s1, _L / 4, "h"), (s2, 2.7, "h"), (s3, 1.0, "h"), (s4, math.sqrt(17.0) / 2, "h")], 4)
def stab114(name, voute=False, k0=0.0, k1=0.0, **kw):
    m = M(name, **kw); a = m.knoten(0, 0); b = m.knoten(6, -2); st = m.stab(a, b, k0=k0, k1=k1); st["stabTyp"] = 8
    if voute: querschnitte108(m, [qs108("A", 30, 60), qs108("E", 20, 30)]); voute108(st, "A", "E")
    else: m.d["qswerte"][0][9] = 5.0 / 6.0
    m.lager(a, (1, 1, 1)); m.lager(b, (1, 1, 0)); _l = math.sqrt(40.0); lg = [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
    einfluss114(name, m, [(st, g, _l / 4) for g in "NVM"] + [(lg[0], 1), (lg[0], 2), (lg[1], 0)], [(st, _l / 2, "v"), (st, _l / 2, "s"), (st, 0.75 * _l, "v"), (st, 0.75 * _l, "s"), (st, _l / 2, "h"), (st, 0.75 * _l, "h")], 1, 4, nelteilungen=20)
stab114("t114d_voute", voute=True); stab114("t114e_bettung", k0=20000.0, k1=5000.0)
def fachwerk114(name, punkte, staebe, lager, gurt, linien, system=1):
    """linien: (Stab ab 0,) bzw. (Lager ab 0, Richtung); Lasten 1 in den Knoten des Lastgurts"""
    m = M(name); m.d["system"] = system; k = [m.knoten(*p) for p in punkte]; s = [m.stab(a, b) for a, b in staebe]
    for i, st in enumerate(s): st["stabTyp"] = 1; st["lastgurt"] = i in gurt
    for i, f in lager: m.lager(k[i], f)
    lg = [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
    kn = sorted({n for i in gurt for n in staebe[i]})
    einfluss114(name, m, [(s[l[0]], "N", 0.0) if len(l) == 1 else (lg[l[0]], l[1]) for l in linien], [(n, None, "v") for n in kn] + [(n, None, "h") for n in kn], 1)
_FW1 = ([(0, 0), (3, -3), (6, -6), (6, -3), (10, -6), (6, 0)], [(2, 4), (3, 4), (2, 3), (1, 2), (1, 3), (0, 1), (1, 5), (3, 5)], [(0, (1, 1, 0)), (5, (1, 1, 0))], range(8), [(0, 1), (4,), (6,), (1, 0)])
fachwerk114("t114f1_fachwerk", *_FW1)
_FW2 = ([(0, 0), (3, 0), (6, 0), (9, 0), (12, 0), (3, -3), (6, -3), (9, -3)],
        [(0, 1), (1, 2), (2, 3), (3, 4), (5, 6), (6, 7), (0, 5), (5, 1), (5, 2), (2, 6), (2, 7), (7, 3), (7, 4)], [(0, (1, 1, 0)), (4, (0, 1, 0))], range(4), [(1,), (4,), (8,), (0, 1)])
fachwerk114("t114f2_fachwerktraeger", *_FW2); fachwerk114("t114g_fachwerkstaebe_stabwerk", *_FW2, system=0)
def meldung114(name, was):
    m = M(name); a = m.knoten(0, 0); b = m.knoten(6, 0); st = m.stab(a, b); m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["version"] = 18; m.d["stadyn"] = "4"
    lg = m.d["elements"][-1]; m.streckenlast(st, 1, 0, 5.0, 5.0); linie = {"name": "", "groesse": "M", "x": 3.0}
    if was != "keine": st["einfluss"] = [linie, dict(linie)]
    if was == "gelenk":
        st["gelenk"] = [0, 0, 1, 0, 0, 0]; st["nGelenke"] = 1; linie["x"] = 0.0; lager_a = m.d["elements"][-2]["node"]
        for _k in ("L", "L_org"): lager_a[_k] = [1, 1, 1]
    if was == "stelle": linie["x"] = 7.0
    if was == "zug": st["stabTyp"] = 2
    if was == "fachwerkstab": st["stabTyp"] = 1
    if was == "lastgurt": st["lastgurt"] = False
    if was == "ausfall": lg["node"]["ausfall"] = [0, 1, 0]
    if was == "richtung": lg["einfluss"] = [{"name": "Ax rechts", "richtung": 0}]
    if was == "bettung": st["k_0"] = 1000.0
    if was == "feder":
        m.federkennlinie("Mpl", "M", 1.0e5, 50.0, -50.0); m.d["version"] = 18
        st["gelenk"] = [0, 0, 0, 0, 0, 1]; st["nGelenke"] = 1; st["feder"] = [None] * 5 + ["Mpl"]
    m.save(name + ".d2beam")
for _i, _w in enumerate(("gelenk", "keine", "stelle", "zug", "fachwerkstab", "lastgurt", "ausfall", "richtung", "bettung", "feder")):
    meldung114("t114h_gelenk_hinweis" if _i == 0 else f"t114i{_i}_meldung_{_w}", _w)
def dazu114(quelle, name):
    d = json.load(open(quelle + ".d2beam")); d["version"] = 18; d["stadyn"] = "4"; d.pop("apptest", None)
    next(e for e in d["elements"] if e["className"] == "TCAD_Stab")["einfluss"] = [{"name": "Mitte", "groesse": "M", "x": 1.0}]
    json.dump(d, open(name + ".d2beam", "w"), indent=1)
dazu114("t59a_spann_gerade", "t114i10_meldung_schichtenstab"); dazu114("t30a_bau_stiel_riegel_soll", "t114i11_bauphasen_hinweis")
# t115: Auswertung der Einflusslinien (V4.7.0): Gleichlast in ungünstigster Stellung und Lastzug. a) Einfeldträger mit Formeln, zweiter Stab
#       andersherum eingegeben, b) Zweifeldträger, c) Rahmen aus t114a, q je m Grundriss bzw. Höhe und je m Stablänge, d) Fachwerkträger mit Lastgurt,
#       e) starre Enden, f) Meldungen. pruefen.py sucht die ungünstigste Stellung noch einmal mit einem feinen Raster in den ausgegebenen Ordinaten
def lasten115(d, name, q, F, abstand, bezug="projektion", umkehren=True, **felder):
    d = json.loads(json.dumps(d)); d.update({"version": 19, "stadyn": "4", "einfluss_lasten": {"q": q, "bezug": bezug, "F": F, "abstand": abstand, "umkehren": umkehren}})
    d.pop("apptest", None); d.update(felder); neu = M(name); neu.d = d; neu.save(name + ".d2beam")
def traeger115(name, xs, gedreht, linien, starr=0.0):
    m = M(name); k = [m.knoten(x, 0) for x in xs]; s = []
    for i in range(len(xs) - 1): s.append(m.stab(k[i + 1], k[i]) if i in gedreht else m.stab(k[i], k[i + 1], aL=starr, aR=starr))
    for i, x in enumerate(xs):
        if x in (0, xs[-1]) or xs.count(x) and x == 6: m.lager(k[i], (int(i == 0), 1, 0))
    for i, g, x in linien: s[i].setdefault("einfluss", []).append({"name": "", "groesse": g, "x": x})
    m.d["elements"][-len([x for x in xs if x in (0, 6, xs[-1])])]["einfluss"] = [{"name": "", "richtung": 1}]
    return m.d
_t115a = traeger115("t115a", (0, 4, 10), (1,), [(0, "V", 4.0), (1, "M", 5.0)])
lasten115(_t115a, "t115a1_traeger_zwei_lasten", "10", "100; 100", "2", nelteilungen=20); lasten115(_t115a, "t115a2_traeger_drei_lasten", "7.5", "100; 50; 20", "1,2; 3", nelteilungen=20)
lasten115(_t115a, "t115a3_traeger_nur_vorwaerts", "", "100; 50; 20", "1,2; 3", umkehren=False, nelteilungen=20); lasten115(_t115a, "t115a4_traeger_langer_zug", "", "10; 200; 200; 10", "15; 2; 15", nelteilungen=20)
_t115b = traeger115("t115b", (0, 6, 12), (), [(0, "M", 6.0), (0, "M", 2.4)]); _t115b["qswerte"][0][9] = 0.0
lasten115(_t115b, "t115b1_zweifeld_einzellast", "10", "100", "", nelteilungen=24); lasten115(_t115b, "t115b2_zweifeld_lastzug", "10", "80; 120; 60", "2; 1,5", nelteilungen=24)
_d = json.load(open("t114a_rahmen_el.d2beam"))
lasten115(_d, "t115c1_rahmen_projektion", "5", "100; 60", "1,5"); lasten115(_d, "t115c2_rahmen_stablaenge", "5", "100; 60", "1,5", bezug="stab")
lasten115(json.load(open("t114f2_fachwerktraeger_el.d2beam")), "t115d_fachwerktraeger", "8", "50; 70", "2,5")
lasten115(traeger115("t115e", (0, 6, 12), (), [(0, "M", 2.5), (1, "V", 1.0)], starr=0.4), "t115e_starre_enden", "10", "80; 120; 60", "2; 1,5", nelteilungen=24)
for _n, _q, _F, _a in (("t115f1_meldung_anzahl", "", "100; 50", ""), ("t115f2_meldung_zahl", "", "100, 50", ""), ("t115f3_meldung_negativ", "-5", "", ""), ("t115f4_meldung_abstand", "", "100; 50", "-1")): lasten115(_t115a, _n, _q, _F, _a)
# t116: Einflusslinien für Verformungen u, w, φ (V4.8.0, Satz von Maxwell). Systeme wie t114, wieder mit einem Zwilling ..._last. a) Einfeldträger mit
#       Formeln und Lastzug, b) Rahmen mit starren Enden, Drehfeder, gedrehtem Lager und Lagerfedern, drei Stabtypen, c) Voute, d) Bettung, e) Fachwerk
#       und Fachwerkstäbe im Stabwerk, f) Momentengelenk am Stabende, g) Meldungen. Schnittgrößen und Verformungen stehen gemischt in einem Lauf
def traeger116(name, schub):
    m = M(name); m.d["qswerte"][0][9] = schub; k = [m.knoten(x, 0) for x in (0, 6)]; st = m.stab(k[0], k[1])
    m.lager(k[0], (1, 1, 0)); m.lager(k[1], (0, 1, 0)); return m, st
for _n, _schub in (("t116a1_traeger", 0.0), ("t116a2_traeger_schubweich", 5.0 / 6.0)):
    m, st = traeger116(_n[:6], _schub)
    einfluss114(_n, m, [(st, "w", 3.0), (st, "phi", 0.0), (st, "phi", 6.0), (st, "M", 3.0), (st, "u", 6.0)], [(st, x, "v") for x in (1.5, 3.0, 4.5)] + [(st, 3.0, "h")], 1, 4, nelteilungen=12, version=20)
lasten115(json.load(open("t116a1_traeger_el.d2beam")), "t116a3_traeger_lasten", "10", "100", ""); _d = json.load(open("t116a3_traeger_lasten.d2beam")); _d["version"] = 20; json.dump(_d, open("t116a3_traeger_lasten.d2beam", "w"), indent=1)
for _n, _t in (("t116b1_rahmen_timoshenko", 0), ("t116b2_rahmen_rubin", 8), ("t116b3_rahmen_bernoulli", 4)):
    _d = json.load(open({0: "t114c1_rahmen_timoshenko", 8: "t114c2_rahmen_rubin", 4: "t114c3_rahmen_bernoulli"}[_t] + "_el.d2beam")); _last = json.load(open({0: "t114c1_rahmen_timoshenko", 8: "t114c2_rahmen_rubin", 4: "t114c3_rahmen_bernoulli"}[_t] + "_last.d2beam"))
    _L = math.sqrt(17.0) - 0.3; _l4 = math.sqrt(17.0)
    _linien = {0: [("u", _L / 2), ("w", _L / 2), ("phi", 0.0), ("phi", _L), ("u", _L)], 1: [("w", 0.0), ("w", 2.7), ("phi", 2.7), ("phi", 5.4), ("N", 2.7)], 2: [("u", 2.0), ("w", 4.0), ("phi", 4.0)], 3: [("u", _l4 / 2), ("w", _l4), ("phi", _l4 / 4)]}
    for _q, _art in ((_d, "el"), (_last, "last")):
        _q["version"] = 20; _i = 0
        for _e in _q["elements"]:
            if _e["className"] == "TCAD_Lager": _e["einfluss"] = []
            if _e["className"] == "TCAD_Stab": _e["einfluss"] = [{"name": "", "groesse": g, "x": x} for g, x in _linien[_i]]; _i += 1
        neu = M(_n); neu.d = _q; neu.save(_n + "_" + _art + ".d2beam")
def dazu116(quelle, name, linien):
    """Zwillingspaar aus t114 mit anderen Linien am ersten Stab"""
    for art in ("el", "last"):
        d = json.load(open(quelle + "_" + art + ".d2beam")); d["version"] = 20
        for e in d["elements"]:
            if "einfluss" in e: e["einfluss"] = []
        next(e for e in d["elements"] if e["className"] == "TCAD_Stab")["einfluss"] = [{"name": "", "groesse": g, "x": x} for g, x in linien]
        neu = M(name); neu.d = d; neu.save(name + "_" + art + ".d2beam")
_l = math.sqrt(40.0)
dazu116("t114d_voute", "t116c_voute", [("u", _l / 2), ("w", _l / 4), ("phi", _l / 4)]); dazu116("t114e_bettung", "t116d_bettung", [("u", _l / 2), ("w", _l / 4), ("phi", _l / 4), ("V", _l / 2)])
for _q, _n in (("t114f2_fachwerktraeger", "t116e1_fachwerk"), ("t114g_fachwerkstaebe_stabwerk", "t116e2_fachwerkstaebe_stabwerk")): dazu116(_q, _n, [("w", 3.0), ("u", 3.0), ("u", 0.0), ("N", 0.0)])
m = M("t116f"); _k = [m.knoten(x, 0) for x in (0, 4, 10)]; _s = [m.stab(_k[0], _k[1]), m.stab(_k[1], _k[2], gelenk=(0, 0, 1, 0, 0, 0))]; m.lager(_k[0], (1, 1, 1)); m.lager(_k[2], (0, 1, 0))
einfluss114("t116f_gelenk", m, [(_s[0], "phi", 4.0), (_s[0], "w", 4.0), (_s[1], "phi", 0.0), (_s[1], "w", 0.0)], [(_s[0], 2.0, "v"), (_s[1], 1.5, "v"), (_s[1], 3.0, "v")], 1, 4, nelteilungen=12, version=20)
def meldung116(name, groesse, x, typ=0, gelenk=None):
    m, st = traeger116(name, 0.0); m.d["version"] = 20; m.d["stadyn"] = "4"; st["stabTyp"] = typ; st["einfluss"] = [{"name": "", "groesse": groesse, "x": x}]
    if gelenk: st["gelenk"] = gelenk; st["nGelenke"] = 1
    m.save(name + ".d2beam")
meldung116("t116g1_meldung_phi", "phi", 0.0, 1); meldung116("t116g2_meldung_fachwerk_x", "w", 2.0, 1); meldung116("t116g3_meldung_stelle", "w", 7.0); meldung116("t116g4_meldung_n_gelenk", "u", 6.0, 0, [0, 0, 0, 1, 0, 0])
# t117: wandernde Last (V4.9.0). Der Runner fährt die Last 1 in allen drei Richtungen über jeden Fahrweg und vergleicht den Wert der gesuchten Größe in jeder
#       Stellung mit der Ordinate η (Zeilen ##WANDER). a) Träger, b) Rahmen mit starren Enden, Federgelenk und Lagerfedern, Schnitte auch an den Stabenden,
#       drei Stabtypen, c) Verformungen, d) Voute, e) Bettung, f) Fachwerke, g) Normalkraftgelenk am Stabende, Stäbe gegen den Fahrweg
def wander117(quelle, name, linien=None):
    """linien: je Stab eine Liste (Größe, x), x negativ = vom Ende des elastischen Teils; None: Linien der Quelle"""
    d = json.load(open(quelle + ".d2beam")); d["version"] = 20; d["apptest"] = {"wander": True}
    if linien is not None:
        for e in d["elements"]:
            if e["className"] == "TCAD_Stab": e["einfluss"] = []
        for e, liste in zip([e for e in d["elements"] if e["className"] == "TCAD_Stab"], linien):
            a, b = d["cadNodes"][e["index1"]], d["cadNodes"][e["index2"]]; l = math.hypot(b["x"] - a["x"], b["z"] - a["z"]) - e["aL"] - e["aR"]
            e["einfluss"] = [{"name": "", "groesse": g, "x": l if x == "L" else x} for g, x in liste]
    neu = M(name); neu.d = d; neu.save(name + ".d2beam")
_enden = [(g, x) for g in "NVM" for x in (0.0, "L")]
wander117("t114b1_traeger_timoshenko_el", "t117a1_traeger"); wander117("t114b2_traeger_schubweich_el", "t117a2_traeger_enden", [_enden + [("V", 2.5)]] * 3)
for _n, _q in (("t117b1_rahmen_timoshenko", "t114c1_rahmen_timoshenko"), ("t117b2_rahmen_rubin", "t114c2_rahmen_rubin"), ("t117b3_rahmen_bernoulli", "t114c3_rahmen_bernoulli")): wander117(_q + "_el", _n, [_enden + [(g, 1.3) for g in "NVM"]] * 4)
wander117("t114a_rahmen_el", "t117b4_rahmen_drehfeder"); wander117("t116b1_rahmen_timoshenko_el", "t117c1_verformung_timoshenko"); wander117("t116b2_rahmen_rubin_el", "t117c2_verformung_rubin")
wander117("t114d_voute_el", "t117d_voute"); wander117("t114e_bettung_el", "t117e_bettung"); wander117("t114f1_fachwerk_el", "t117f1_fachwerk"); wander117("t116e1_fachwerk_el", "t117f2_fachwerktraeger"); wander117("t116e2_fachwerkstaebe_stabwerk_el", "t117f3_fachwerkstaebe")
m = M("t117g"); _k = [m.knoten(x, 0) for x in (0, 4, 10, 13)]; _s = [m.stab(_k[1], _k[0]), m.stab(_k[1], _k[2], gelenk=(1, 0, 0, 0, 0, 0)), m.stab(_k[3], _k[2], gelenk=(0, 0, 0, 0, 0, 1))]
m.lager(_k[0], (1, 1, 1)); m.lager(_k[2], (1, 1, 0)); m.lager(_k[3], (0, 1, 0)); _lg = [e for e in m.d["elements"] if e["className"] == "TCAD_Lager"]
einfluss114("t117g", m, [(_s[0], g, x) for g in "NVM" for x in (0.0, 1.5, 4.0)] + [(_s[1], "V", 0.0), (_s[1], "M", 3.0), (_s[1], "u", 3.0), (_s[2], "V", 3.0), (_s[2], "phi", 3.0), (_lg[0], 0), (_lg[0], 1), (_lg[0], 2), (_lg[1], 1)], [(_s[0], 2.0, "v")], 1, 4, nelteilungen=12, version=20)
wander117("t117g_el", "t117g_n_gelenk"); os.remove("t117g_el.d2beam"); os.remove("t117g_last.d2beam")
# t118: Querschnittsarten I-Querschnitt (6), Rohr (7) und Vollkreis (8) (V4.15.0): Rahmen aus t94, Zwillinge mit gleichen Querschnittswerten (Art 2).
#       In der Datei stehen bei den neuen Arten absichtlich falsche Werte für A und I (1), d2beam muss sie aus den Maßen rechnen
#       d) Rohr aus Beton mit Kriechen (Modell t31d): h0 = 2A/u aus dem äußeren Umfang gegen Eingabe von Hand
def qs118(art, werte):
    kappa = 0.4
    if art == "i":
        h, b, tw, tf, t = 60.0, 30.0, 1.2, 2.5, 0
        A = 2 * b * tf + tw * (h - 2 * tf); I = tw * (h - 2 * tf) ** 3 / 12 + 2 * (b * tf ** 3 / 12 + b * tf * ((h - tf) / 2) ** 2)
        defq, teile = 6, [b, tf, tw, tw, h - 2 * tf]
    elif art == "ausrundung":
        # wie "i" mit Radius 2,7 cm: Ausrundung zahlenmäßig in 20000 Streifen je Flansch integriert
        q = qs118("i", True); h, b, tw, tf, t = 60.0, 30.0, 1.2, 2.5, 0; radius = 2.7; n = 20000; ds = radius / n
        A, I = q[4], q[3]
        for k in range(n):
            s = (k + 0.5) * ds; breite = 2 * (radius - math.sqrt(radius ** 2 - (radius - s) ** 2))
            A += 2 * breite * ds; I += 2 * breite * ds * (h / 2 - tf - s) ** 2
        defq, teile = 6, [b, tf, tw, tw, h - 2 * tf]
    elif art == "rohr":
        h, b, t = 60.0, 60.0, 2.0; d = h - 2 * t
        A = math.pi * (h + d) / 2 * t; I = A * (h ** 2 + d ** 2) / 16
        defq, teile = 7, [0, 0, 0, 0, 0]
    else:
        h, b, t = 60.0, 60.0, 0; A = math.pi * 30.0 ** 2; I = A * 30.0 ** 2 / 4
        defq, teile = 8, [0, 0, 0, 0, 0]
    if werte: return ["t", "mat-1", 33000, I, A, h, 0, 2, 25, kappa, 0.2, h / 2, 1e-05, 0, 0, 0, 0, 0, 1]
    return ["t", "mat-1", 33000, 1, 1, h, b, defq, 25, kappa, 0.2, h / 2, 1e-05] + teile + [1, None, [], t] + ([2.7] if art == "ausrundung" else [])

for _art in ("i", "ausrundung", "rohr", "kreis"):
    for _n, _typ in (("timoshenko", 0), ("bernoulli", 5), ("rubin", 8)):
        for _q in ("masse", "werte"):
            m = rahmen94(f"t118_{_art}", typ94(_typ)); m.d["qswerte"] = [qs118(_art, _q == "werte")]; m.d["version"] = 21
            m.save(f"t118_{_art}_{_n}_{_q}.d2beam")
# d) h0 von Hand: 2A/u = 2 · π · 50 · 10 / (π · 60) cm = 166,67 mm beim Rohr 60 × 10
for _n, _h0 in (("t118d_kriechen_h0_rohr", 0), ("t118d_kriechen_h0_hand", 500.0 / 3.0)):
    d = json.load(open("t31d_kriechen_zweifeldtraeger_systemwechsel.d2beam")); d["version"] = 21
    for q in d["qswerte"]:
        while len(q) < 22: q.append({18: 1, 19: None, 20: []}.get(len(q), 0))
        q[5] = 60; q[6] = 60; q[7] = 7; q[11] = 30; q[21] = 10
        if q[19]: q[19]["h0"] = _h0
    neu = M(_n); neu.d = d; neu.save(_n + ".d2beam")

# t119: Rubin-Stab mit veränderlichem I-Querschnitt, Rohr und Vollkreis (V4.17.0), alle Maße linear, ein Element je Stab
#       a) Knicklast mit geschlossener Lösung (alle Maße im gleichen Verhältnis, I ~ z⁴), b) Kragarm nach Th. I. O. mit Einzellast, Längslast,
#       Eigengewicht und Temperatur gegen Integrale, c) Stütze nach Th. II. O. (wie t108c2) gegen 120 abgestufte Timoshenko-Stäbe, d) Eigen-
#       frequenzen gegen Runge-Kutta, e) Turm von Rubin (t108e, t109d) mit dem Kreisring selbst statt Ersatzrechtecken, f) Meldungen
def qs119(name, art, masse, E=210000, wichte=78.5, alphaT=1.2e-05):
    """masse in cm: art 6 (h, b, tw, tf, r), 7 (D, t), 8 (D,)"""
    h = masse[0]; b, tw, tf, r, t = h, 0, 0, 0, 0
    if art == 6: b, tw, tf, r = masse[1:]
    if art == 7: t = masse[1]
    return [name, "mat-1", E, 1, 1, h, b, art, wichte, 0, 0.3, 0.5 * h, alphaT, b, tf, tw, tw, h - 2 * tf, 1, None, [], t, r]
def querschnitte119(m, liste): querschnitte108(m, liste); m.d["version"] = 21
MASSE119 = {"i": (6, (80.0, 30.0, 1.2, 2.0, 2.7), (30.0, 20.0, 0.9, 1.4, 1.2)), "rohr": (7, (60.0, 2.0), (25.0, 1.0)), "kreis": (8, (30.0,), (12.0,))}
def knick119(name, art, qa, qe, P):
    m = knick108(name, (30, 40), (15, 20), (1, 1, 0), (1, 0, 0), P=P); querschnitte119(m, [qs119("A", art, qa, wichte=0.0), qs119("E", art, qe, wichte=0.0)]); return m
knick119("t119a1", 8, (40.0,), (20.0,), 1000.0).save("t119a1_kreis_gelenkig.d2beam")
knick119("t119a2", 7, (40.0, 2.0), (20.0, 1.0), 1000.0).save("t119a2_rohr_gelenkig.d2beam")
knick119("t119a3", 6, (40.0, 20.0, 1.0, 2.0, 1.6), (20.0, 10.0, 0.5, 1.0, 0.8), 1000.0).save("t119a3_i_gelenkig.d2beam")
for _art in MASSE119:
    _nr, _qa, _qe = MASSE119[_art]
    m = M(f"t119b_{_art}", nlf=5); querschnitte119(m, [qs119("A", _nr, _qa), qs119("E", _nr, _qe)])
    A = m.knoten(0, 0); B = m.knoten(4, -3); st = m.stab(A, B); voute108(st, "A", "E"); m.lager(A, (1, 1, 1))
    m.knotenlast(B, 2, 10.0, 20.0); m.streckenlast(st, 3, 1, 12.0, 4.0); temperaturlast(m, st, 4, 5.0, 25.0); temperaturlast(m, st, 5, 20.0, 20.0)
    m.save(f"t119b_{_art}_kragarm_th1.d2beam")
def stuetze119(name, art, stufen=0):
    m = stuetze108(name, k1=0.0, stufen=stufen); nr, qa, qe = MASSE119[art]; n = stufen or 1
    if stufen: querschnitte119(m, [qs119(f"q{i}", nr, [a + (e - a) * (i + 0.5) / n for a, e in zip(qa, qe)], wichte=0.0) for i in range(n)])
    else: querschnitte119(m, [qs119("A", nr, qa, wichte=0.0), qs119("E", nr, qe, wichte=0.0)])
    return m
for _art in ("i", "rohr"):
    stuetze119(f"t119c_{_art}", _art).save(f"t119c_{_art}_stuetze.d2beam"); stuetze119(f"t119c_{_art}", _art, 120).save(f"t119c_{_art}_ref_120_stufen.d2beam")
for _art, _a, _b, _P in (("i", (1, 1, 1), None, 0.0), ("rohr", (1, 1, 0), (0, 1, 0), 1000.0), ("kreis", (1, 1, 1), (0, 1, 0), 0.0)):
    _nr, _qa, _qe = MASSE119[_art]
    m = stab109(f"t119d_{_art}", (30, 40), (15, 20), _a, _b, 6, P=_P, drehm="true"); querschnitte119(m, [qs119("A", _nr, _qa), qs119("E", _nr, _qe)])
    m.save(f"t119d_{_art}_frequenzen.d2beam")
def ringe119(m, wichte):       # Kreisring, mittlerer Radius r, Wanddicke 50 cm; im Rechenmodell E = 30000 N/mm²
    querschnitte119(m, [qs119(n, 7, (200.0 * r + 50.0, 50.0), E=30000, wichte=wichte, alphaT=1e-05) for n, r in (("x0", 4.0), ("x100", 3.0), ("x150", 2.5))]); return m
def turm119():
    m = turm108(); ringe119(m, 0.0); mitte = [3.5, 2.75]                # mittlerer Radius in Stabmitte
    for st, r in zip([e for e in m.d["elements"] if e["className"] == "TCAD_Stab"], mitte):
        for last in st["elast"]:                                        # Krümmung in Stabmitte wie bei Rubin, dort ΔT/2r
            if last["className"] == "TCAD_Temperaturlast": last["Tu"] = -15.0 * (2.0 * r + 0.5) / (2.0 * r)
    return m
turm119().save("t119e_turm_kreisring.d2beam"); ringe119(turm109(), 90.0 / math.pi).save("t119e2_turm_kreisring_dynamik.d2beam")
def meldung119(name, qa, qe):
    m = M(name, nlf=1); querschnitte119(m, [qs119("A", *qa), qs119("E", *qe)])
    A = m.knoten(0, 0); B = m.knoten(6, 0); voute108(m.stab(A, B), "A", "E"); m.lager(A, (1, 1, 1)); m.knotenlast(B, 1, 0.0, 10.0); m.save(name + ".d2beam")
meldung119("t119f1_verschiedene_arten", (7, (40.0, 1.0)), (8, (30.0,)))
meldung119("t119f2_faktor_20", (6, (40.0, 20.0, 1.0, 2.0, 0.0)), (6, (40.0, 20.0, 1.0, 0.09, 0.0)))
meldung119("t119f3_ausgabe_masse", (6, (80.0, 30.0, 1.2, 2.0, 2.7)), (6, (30.0, 30.0, 1.2, 2.0, 2.7)))

# ----------------------------------------------------------------------------------------------------------------------
# t120: Voute mit gerader Ober- oder Unterkante (V4.18.0): Schwerachse am höheren Stabende um (h_e − h_a)/2 neben dem Knoten. Zu jedem Modell
#   ein Vergleichsmodell („_ref"): Voute mit gerader Schwerachse zwischen zusätzlichen Knoten, starre kurze Stäbe zu den Systemknoten,
#   Lasten von Hand umgerechnet
LAGE120 = {"mitte": 0, "oben": 1, "unten": 2}
STARR120 = qs108("starr", 100, 100, E=2.1e7, alphaT=1.2e-05)
def versatz120(lage, ha, he, si, co):
    """Ende der Schwerachse ab dem Knoten: ((x, z) am Anfang, (x, z) am Ende), Höhen in cm"""
    f = {"oben": 0.5, "unten": -0.5}[lage] / 100.0; hm = min(ha, he)
    return tuple((-si * f * (h - hm), co * f * (h - hm)) for h in (ha, he))
def voute120(m, i, k, qa, qe, lage, ref, **kw):
    """qa, qe = (Name, Höhe in cm). Gibt (Stab, Länge der Schwerachse / Länge der Systemlinie, co, si) zurück"""
    n = m.d["cadNodes"]; dx, dz = n[k]["x"] - n[i]["x"], n[k]["z"] - n[i]["z"]; L = math.hypot(dx, dz); co, si = dx / L, dz / L
    if not ref:
        st = m.stab(i, k, **kw); voute108(st, qa[0], qe[0]); st["voute_lage"] = LAGE120[lage]; return st, 1.0, co, si
    va, ve = versatz120(lage, qa[1], qe[1], si, co); enden = []
    for kn, v in ((i, va), (k, ve)):
        if v == (0.0, 0.0) or math.hypot(*v) < 1e-12: enden.append(kn); continue
        neu = m.knoten(n[kn]["x"] + v[0], n[kn]["z"] + v[1]); s = m.stab(kn, neu, qs="starr"); s["stabTyp"] = 8; enden.append(neu)
    st = m.stab(enden[0], enden[1], **kw); voute108(st, qa[0], qe[0]); return st, math.hypot(dx + ve[0] - va[0], dz + ve[1] - va[1]) / L, co, si
def strecke120(m, st, lf, art, pa, pe, f, co, si, ref, xa=0.0, xb=-1.0):
    if not ref: m.streckenlast(st, lf, art, pa, pe); st["elast"][-1].update({"xa": xa, "xb": xb}); return
    gx, gz = {0: (-si, co), 1: (0, 1), 2: (0, co), 3: (1, 0), 4: (si, 0)}[art]
    for a, g in ((3, gx), (1, gz)):
        if g: m.streckenlast(st, lf, a, pa * g / f, pe * g / f); st["elast"][-1].update({"xa": xa * f, "xb": xb if xb < 0 else xb * f})
def einzel120(m, st, lf, xe, Px, Pz, My, f, co, si, ref):
    """Px längs, Pz quer zur Systemlinie; im Vergleichsmodell von Hand auf die Richtungen der Schwerachse gedreht"""
    if ref:
        n = m.d["cadNodes"]; a, e = n[st["index1"]], n[st["index2"]]; l = math.hypot(e["x"] - a["x"], e["z"] - a["z"]); c, s = (e["x"] - a["x"]) / l, (e["z"] - a["z"]) / l
        gx, gz = Px * co - Pz * si, Px * si + Pz * co; Px, Pz, xe = gx * c + gz * s, -gx * s + gz * c, xe * f
    m.einzellast(st, lf, xe, Pz, Px, My)
def kragarm120(name, lage, umgekehrt, ref, **kw):
    """schräger Kragarm (4 | −3) m, eingespannt am Anfang, I-Querschnitt 80 → 30 cm bzw. umgekehrt"""
    m = M(name, nlf=10); _, gross, klein = MASSE119["i"]
    querschnitte119(m, [qs119("G", 6, gross), qs119("K", 6, klein), STARR120]); m.d["version"] = 22
    A = m.knoten(0, 0); B = m.knoten(4, -3); m.lager(A, (1, 1, 1)); paar = [("G", 80.0), ("K", 30.0)]
    if umgekehrt: paar.reverse()
    st, f, co, si = voute120(m, A, B, *paar, lage, ref, **kw); m.knotenlast(B, 2, 100.0, 20.0, 5.0)
    for lf, art in ((3, 0), (4, 1), (5, 2), (6, 3), (7, 4)): strecke120(m, st, lf, art, 12.0, 4.0, f, co, si, ref)
    einzel120(m, st, 8, 2.0, 50.0, 30.0, 7.0, f, co, si, ref); einzel120(m, st, 8, 5.0, -40.0, 15.0, 0.0, f, co, si, ref); einzel120(m, st, 8, 0.0, 60.0, 15.0, 3.0, f, co, si, ref)
    temperaturlast(m, st, 9, 5.0, 25.0); strecke120(m, st, 10, 0, 10.0, 20.0, f, co, si, ref, 1.0, 3.0); return m
for _ref in (False, True):
    _z = "_ref" if _ref else ""
    kragarm120("t120a1", "oben", False, _ref).save(f"t120a1_kragarm_oben_gerade{_z}.d2beam")
    kragarm120("t120a2", "unten", True, _ref).save(f"t120a2_kragarm_unten_gerade{_z}.d2beam")
    kragarm120("t120a3", "oben", True, _ref, nTeil=3).save(f"t120a3_kragarm_drei_elemente{_z}.d2beam")
def rahmen120(m, ref, lasten=True, gelenk=False, wichte=0.0, F=20.0):
    """Zweigelenkrahmen 12 × 5 m, Riegel mit Vouten 60 → 30 cm auf 2 m, Oberkante gerade"""
    querschnitte119(m, [qs119("V", 6, (60.0, 20.0, 1.0, 1.5, 1.5), wichte=wichte), qs119("R", 6, (30.0, 20.0, 1.0, 1.5, 1.5), wichte=wichte), qs119("S", 6, (30.0, 30.0, 1.1, 1.9, 2.7), wichte=wichte), STARR120])
    m.d["version"] = 22; k = [m.knoten(*p) for p in ((0, 0), (0, -5), (2, -5), (10, -5), (12, -5), (12, 0))]
    m.lager(k[0], (1, 1, 0)); m.lager(k[5], (1, 1, 0))
    staebe = [m.stab(k[0], k[1], qs="S")]; st1, f, co, si = voute120(m, k[1], k[2], ("V", 60.0), ("R", 30.0), "oben", ref, gelenk=(0, 0, 1 if gelenk else 0, 0, 0, 0)); staebe.append(m.stab(k[2], k[3], qs="R"))
    st2, f, co, si = voute120(m, k[3], k[4], ("R", 30.0), ("V", 60.0), "oben", ref); staebe.append(m.stab(k[4], k[5], qs="S"))
    for s in staebe: s["stabTyp"] = 8
    if lasten:
        for s in (st1, st2): strecke120(m, s, 1, 1, 30.0, 30.0, f, co, si, ref)
        m.streckenlast(staebe[1], 1, 1, 30.0, 30.0)
        for i in (1, 4): m.knotenlast(k[i], 1, 0.0, 400.0)
        m.knotenlast(k[1], 1, F, 0.0)
    return m
for _ref in (False, True):
    _z = "_ref" if _ref else ""
    for _nr, _gel in ((1, False), (2, True)):
        m = M(f"t120b{_nr}", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"; m.d["maxU_schief"] = "20" if _nr == 1 else "0"
        rahmen120(m, _ref, gelenk=_gel); m.save(f"t120b{_nr}_rahmen_th2{'_gelenk' if _gel else ''}{_z}.d2beam")
    m = dyn109(M("t120c1", nlf=1), 5, drehm="true"); rahmen120(m, _ref, lasten=False, wichte=78.5); m.d["apptest"] = {"eigenform_grafik": [1, 2]}; m.save(f"t120c1_rahmen_frequenzen{_z}.d2beam")
    m = dyn109(M("t120c2", nlf=1), 5); rahmen120(m, _ref, wichte=78.5, F=250.0); m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1; m.save(f"t120c2_rahmen_frequenzen_druck{_z}.d2beam")
m = kragarm120("t120d1", "oben", False, False, aL=0.2); m.save("t120d1_mit_starrem_ende.d2beam")
_t120d = traeger115("t120d2", (0, 6), (), [(0, "M", 3.0)])
_m = M("t120d2"); _m.d = _t120d; querschnitte119(_m, [qs119("A", 6, MASSE119["i"][1]), qs119("E", 6, MASSE119["i"][2])])
_st = [e for e in _t120d["elements"] if e["className"] == "TCAD_Stab"][0]; voute108(_st, "A", "E"); _st["voute_lage"] = 1
lasten115(_t120d, "t120d2_mit_einflusslinie", "10", "100", "", version=22, nelteilungen=10)
# ----------------------------------------------------------------------------------------------------------------------
# t121: Rubin-Stab mit eigenem Versatz der Schwerachse e_a und e_e (V4.19.0), auch ohne Voute. Vergleichsmodelle „_ref" wie bei t120:
#   Stab auf der Schwerachse zwischen zusätzlichen Knoten, starre kurze Stäbe zu den Systemknoten. e in cm, positiv zur gestrichelten Linie
def versatz121(m, i, k, qs, ea, ee, ref, qe=None, **kw):
    """wie voute120: (Stab, Länge der Schwerachse / Länge der Systemlinie, co, si)"""
    n = m.d["cadNodes"]; dx, dz = n[k]["x"] - n[i]["x"], n[k]["z"] - n[i]["z"]; L = math.hypot(dx, dz); co, si = dx / L, dz / L
    m.d["version"] = 23; f = 1.0; enden = [i, k]
    if ref:
        va, ve = ((-si * e / 100.0, co * e / 100.0) for e in (ea, ee)); f = math.hypot(dx + ve[0] - va[0], dz + ve[1] - va[1]) / L
        for nr, (kn, v) in enumerate(((i, va), (k, ve))):
            if v[0] == 0.0 and v[1] == 0.0: continue
            enden[nr] = m.knoten(n[kn]["x"] + v[0], n[kn]["z"] + v[1]); m.stab(kn, enden[nr], qs="starr")["stabTyp"] = 8
    st = m.stab(enden[0], enden[1], qs=qs, **kw); st["stabTyp"] = 8
    if qe: st["name_querschnitt_ende"] = qe
    if not ref: st.update({"voute_lage": 3, "versatz_a": ea, "versatz_e": ee})
    return st, f, co, si
def kragarm121(name, ea, ee, ref, qe=None, bewehrt=False, **kw):
    """schräger Kragarm (4 | −3) m wie t120a; ohne Voute Rechteck 30/40 mit Schubverformung"""
    m = M(name, nlf=11); _, gross, klein = MASSE119["i"]
    if qe: querschnitte119(m, [qs119("G", 6, gross), qs119("K", 6, klein), STARR120])
    else: querschnitte108(m, [qs108("G", 30, 40, wichte=25.0, schub=5.0 / 6.0), STARR120])
    A = m.knoten(0, 0); B = m.knoten(4, -3); m.lager(A, (1, 1, 1))
    st, f, co, si = versatz121(m, A, B, "G", ea, ee, ref, qe=qe, **kw); m.knotenlast(B, 2, 100.0, 20.0, 5.0)
    if bewehrt: bewehrt112(m, [st], "unten"); m.d["version"] = 23
    for lf, art in ((3, 0), (4, 1), (5, 2), (6, 3), (7, 4)): strecke120(m, st, lf, art, 12.0, 4.0, f, co, si, ref)
    einzel120(m, st, 8, 2.0, 50.0, 30.0, 7.0, f, co, si, ref); einzel120(m, st, 8, 5.0, -40.0, 15.0, 0.0, f, co, si, ref); einzel120(m, st, 8, 0.0, 60.0, 15.0, 3.0, f, co, si, ref)
    temperaturlast(m, st, 9, 5.0, 25.0); strecke120(m, st, 10, 0, 10.0, 20.0, f, co, si, ref, 1.0, 3.0)
    if not qe: vorspannung(m, st, 11, 10.0)
    return m
def rahmen121(m, ref, lasten=True, gelenk=False, wichte=0.0, F=20.0):
    """Zweigelenkrahmen 8 × 5 m: Systemlinie des Riegels an der Oberkante (e = h/2), Stiele nach außen versetzt, rechts nur am Kopf"""
    querschnitte108(m, [qs108("R", 30, 60, wichte=wichte, schub=5.0 / 6.0), qs108("S", 30, 40, wichte=wichte, schub=5.0 / 6.0), STARR120])
    k = [m.knoten(*p) for p in ((0, 0), (0, -5), (8, -5), (8, 0))]; m.lager(k[0], (1, 1, 0)); m.lager(k[3], (1, 1, 0))
    versatz121(m, k[0], k[1], "S", -10.0, -10.0, ref)
    st, f, co, si = versatz121(m, k[1], k[2], "R", 30.0, 30.0, ref, gelenk=(0, 0, 0, 0, 0, 1 if gelenk else 0)); versatz121(m, k[2], k[3], "S", -15.0, 0.0, ref)
    if lasten:
        strecke120(m, st, 1, 1, 30.0, 30.0, f, co, si, ref); m.knotenlast(k[1], 1, F, 400.0); m.knotenlast(k[2], 1, 0.0, 400.0)
    return m
def stuetze121(name, ref):
    """Kragstütze 6 m mit parallel versetzter Achse, elastisch gebettet mit Schubbettung, Vorverformung mit Stich 20 mm, Th. II. O."""
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"; m.d["maxU_schief"] = "0"
    querschnitte108(m, [qs108("S", 30, 40, schub=5.0 / 6.0), STARR120]); A = m.knoten(0, 0); B = m.knoten(0, -6); m.lager(A, (1, 1, 1))
    st, f, co, si = versatz121(m, A, B, "S", 12.0, 12.0, ref, k0=300.0, k1=50.0); m.d["version"] = 23
    m.vorverformung(st, 1, 0.0, 20.0, 0.0); m.knotenlast(B, 1, 10.0, 600.0); return m
def traeger121(name, e):
    """Einfeldträger 6 m, 30/40, schubstarr, beide Lager waagerecht fest, Knoten an der Oberkante: Horizontalkraft von Hand"""
    m = M(name, nlf=2); querschnitte108(m, [qs108("G", 30, 40)]); A = m.knoten(0, 0); B = m.knoten(6, 0); m.lager(A, (1, 1, 0)); m.lager(B, (1, 1, 0))
    st, f, co, si = versatz121(m, A, B, "G", e, e, False, nTeil=2); m.streckenlast(st, 2, 0, 10.0, 10.0); return m
for _ref in (False, True):
    _z = "_ref" if _ref else ""
    kragarm121("t121a1", 20.0, 20.0, _ref).save(f"t121a1_kragarm_parallel{_z}.d2beam")
    kragarm121("t121a2", -10.0, 25.0, _ref, nTeil=3).save(f"t121a2_kragarm_geneigt{_z}.d2beam")
    kragarm121("t121a3", 20.0, 20.0, _ref, bewehrt=True).save(f"t121a3_kragarm_bewehrt{_z}.d2beam")
    kragarm121("t121a4", 15.0, -5.0, _ref, qe="K").save(f"t121a4_kragarm_voute{_z}.d2beam")
    for _nr, _gel in ((1, False), (2, True)):
        m = M(f"t121b{_nr}", th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"; m.d["maxU_schief"] = "20" if _nr == 1 else "0"
        rahmen121(m, _ref, gelenk=_gel).save(f"t121b{_nr}_rahmen_th2{'_gelenk' if _gel else ''}{_z}.d2beam")
    stuetze121("t121b3", _ref).save(f"t121b3_stuetze_gebettet{_z}.d2beam")
    m = dyn109(M("t121c1", nlf=1), 5, drehm="true"); rahmen121(m, _ref, lasten=False, wichte=25.0); m.save(f"t121c1_rahmen_frequenzen{_z}.d2beam")
    m = dyn109(M("t121c2", nlf=1), 5); rahmen121(m, _ref, wichte=25.0, F=100.0); m.d["dyn_N_art"] = "lastfall"; m.d["dyn_N_nr"] = 1; m.save(f"t121c2_rahmen_frequenzen_druck{_z}.d2beam")
traeger121("t121e", 20.0).save("t121e_traeger_an_der_oberkante.d2beam")
kragarm121("t121d1", 20.0, 20.0, False, aL=0.2).save("t121d1_mit_starrem_ende.d2beam")
_t121d = traeger115("t121d2", (0, 6), (), [(0, "M", 3.0)])
_st = [e for e in _t121d["elements"] if e["className"] == "TCAD_Stab"][0]; _st.update({"stabTyp": 8, "voute_lage": 3, "versatz_a": 20.0, "versatz_e": 20.0})
lasten115(_t121d, "t121d2_mit_einflusslinie", "10", "100", "", version=23, nelteilungen=10)
# ----------------------------------------------------------------------------------------------------------------------
# t122: Versatz e_a und e_e nach Th. II. O. gegen die Formel für außermittigen Druck (a) und gegen nachrechnung/t122_versatz_th2.py (b bis e).
#   Einfeldträger 6 m: a) gleicher Versatz, nur P, b) ungleicher Versatz, P und q, d) beide Lager waagerecht fest, nur q, e) Voute.
#   c) schräger Kragarm. Alle schubstarr, ein Element
def versatz122(name, ea, ee, P=0.0, q=0.0, fest=False, qe=None, kragarm=False):
    m = M(name, th2=True, nlf=1, kombis=[["K1", "1"]]); m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"; m.d["maxU_schief"] = "0"
    querschnitte108(m, [qs108("G", 30, 40)] + ([qs108("E", *qe)] if qe else [])); A = m.knoten(0, 0)
    if kragarm: B = m.knoten(4, -3); m.lager(A, (1, 1, 1)); m.knotenlast(B, 1, -0.8 * P + 12.0, 0.6 * P + 16.0, 5.0)
    else:
        B = m.knoten(6, 0); m.lager(A, (1, 1, 0)); m.lager(B, (1 if fest else 0, 1, 0))
        if P: m.knotenlast(B, 1, -P, 0.0)
    st, f, co, si = versatz121(m, A, B, "G", ea, ee, False, qe="E" if qe else None)
    if q: m.streckenlast(st, 1, 0, q, q)
    m.save(f"{name}.d2beam")
versatz122("t122a_aussermittiger_druck", 20.0, 20.0, P=4000.0)
versatz122("t122b_druck_und_last", -10.0, 25.0, P=4000.0, q=20.0)
versatz122("t122c_kragarm", -10.0, 25.0, P=1500.0, kragarm=True)
versatz122("t122d_lager_fest", -20.0, -20.0, q=100.0, fest=True)
versatz122("t122e_voute", 15.0, -5.0, P=1000.0, q=20.0, qe=(20, 25))
# f, g) wie a und d mit dem Schichtenstab: Offset 0 bzw. 40 cm, die Systemlinie liegt an der Ober- bzw. Unterkante. Bei d und g entsteht Druck,
#   denn Zug zählt nach Th. II. O. nur der Rubin-Stab
def offset122(name, offset, P=0.0, q=0.0, fest=False):
    m = schicht_modell(name, 7, offset, wichte=0, kombis=[["K1", "1"]]); m.d["THIIO_flag"] = "1"; m.d["n_iter"] = 50; m.d["neigv"] = 3; m.d["epsForce_tol"] = "1e-9"
    sq = m.d["schichtquerschnitte"][0]; sq["zeilen"] = [{"b": 30, "z": 0}, {"b": 30, "z": 40}]; sq["Ecm"] = 30000
    A = m.knoten(0, 0); B = m.knoten(6, 0); m.lager(A, (1, 1, 0)); m.lager(B, (1 if fest else 0, 1, 0)); st = m.stab(A, B, nTeil=8); m.schicht(st)
    if P: m.knotenlast(B, 1, -P, 0.0)
    if q: m.streckenlast(st, 1, 0, q, q)
    m.save(f"{name}.d2beam")
offset122("t122f_druck_schichtenstab", 0, P=4000.0)
offset122("t122g_lager_fest_schichtenstab", 40, q=100.0, fest=True)

# t123: freies Spektrum „Vier Äste, eigene Werte“: Kragstütze wie t54b (T_1 = 0,41888 s), Werte wie in t54a:
# S_d(T_1) = 1,728·0,4/0,41888 = 1,650118 m/s², F_b = 10·S_d = 16,50118 kN. Verschiebungen: d_e = F_b/2250 = 7,33386 mm,
# q_d = q = 2, T_1 ≥ T_C: elastisch S_e/S_d = 2, d_s = 14,6677 mm.
m = M("t123a", nlf=1); m.d["version"] = 12; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("VIER_AESTE", VIER_P)
m.d["apptest"] = {"lastfall_e": True}
m.save("t123a_ersatzkraft_vier_aeste.d2beam")
# b) eigene Norm (Werte im Projekt, Dateiversion 24), Klasse „weich“, a_g = 1,2·1,0, a·S = 1,8, Plateau 1,8·2,4/2 = 2,16:
# S_d(0) = 1,8, S_d(0,05) = 1,98, S_d(0,6) = 1,08, S_d(2) = 2,16·0,3/4 = 0,162, S_d(4) = Untergrenze 0,1·1,2 = 0,12,
# S_d(T_1) = 2,16·0,3/0,41888 = 1,546982 m/s², F_b = 15,46982 kN
NORM123 = {"name": "Testnorm", "quelle": "", "beta0": 2.4, "a0": 1, "beta": 0.1, "klassen": [
    {"name": "fest", "S": 1, "T_B": 0.1, "T_C": 0.2, "T_D": 1}, {"name": "weich", "S": 1.5, "T_B": 0.1, "T_C": 0.3, "T_D": 1}]}
m = M("t123b", nlf=1); m.d["version"] = 24; m.d["stadyn"] = "2"; m.d["dyn_neigv"] = 2; m.d["eig_solver"] = "0"
a = m.knoten(0, 0); b = m.knoten(0, -4); m.stab(a, b); m.lager(a, (1, 1, 1)); knotenmasse(m, b, 10.0, 1.0e-6)
m.d["antwortspektrum"] = as_spektrum("EIGEN:Testnorm", {"klasse": "weich", "agR": "1.0", "gamma_I": "1.2", "q": "2"}); m.d["antwortspektrum"]["norm"] = NORM123
m.d["apptest"] = {"lastfall_e": True, "spektrum": [{"r": "h", "T": [0, 0.05, 0.2, 0.6, 2, 4]}]}
m.save("t123b_ersatzkraft_eigene_norm.d2beam")

# t124: Kriechen, Schwinden und Relaxation beim Timoshenko-Stab mit Bewehrung bzw. Spannglied, dazu Th. II. O. mit
#   Spannglied. Querschnitt, Spannglied und Bewehrung wie t60 (30/60, C30/37, E = 33000, A_p = 10 cm², σ_p0 = 1000),
#   Betonalter 10 Tage, RH 50 %, 18250 Tage, Δφ ≤ 0,02. Einfeldträger 10 m, LF 1 Vorspannung, LF 2 q = 20 kN/m.
#   a) Spannglied in der Schwerachse, keine Bewehrung: Kriechen und Schwinden; b) dazu Relaxation (Klasse 2, 2,5 %)
#   c) nur Relaxation (Beton ohne Kriechen und Schwinden); d) Spannglied z̄ = 50 cm und Betonstahl, alles zusammen
#   e) Betonstahl oben und unten gleich, kein Spannglied, Druck N = −1000 kN (Umlagerung auf den Stahl)
#   f) wie d über zwei Felder 2 × 10 m, nur Vorspannung; g) wie b bis t = ∞
#   h) Th. II. O.: wie t60a mit Druck F = 1500 kN am Ende, 10 Teilelemente; i) ein Teilelement
#   j) Th. II. O. mit Kriechen: wie a ohne Schwinden, F = 500 kN und q = 20 kN/m; k) wie j mit einem Teilelement
def zeit124(name, punkte, bet, relax=None, staebe=1, nTeil=2, stahl=True, spann=True, th2=False, q=20.0, F=0.0, unendlich=False, dauer=18250):
    nlf = 2
    m = ideell_modell(name, punkte, L=10.0 * staebe, kombis=[["K1", "1", "1"]], nlf=nlf, th2=th2)
    m.d["version"] = 25
    m.d["qswerte"] = [list(m.d["qswerte"][0]) + ([bet] if bet else [])]
    if relax: m.d["bewehrungssaetze"][1]["relaxation"] = {"klasse": relax[0], "rho1000": relax[1]}
    if stahl == "symmetrisch":
        m.d["bewehrungssaetze"][0]["lagen"] = [{"n": None, "d": None, "As": 20, "z": 5, "bezug": "o"}, {"n": None, "d": None, "As": 20, "z": 5, "bezug": "u"}]
    if not spann: m.d["spannglieder"] = []
    kn = [m.knoten(10.0 * i, 0) for i in range(staebe + 1)]
    for i in range(staebe):
        st = m.stab(kn[i], kn[i + 1], nTeil=nTeil); m.ideell(st)
        if not stahl: st["bewehrung"] = []
        if spann: vorspannung(m, st, 1, 1000.0)
        if q: m.streckenlast(st, 2, 0, q, q)
    m.lager(kn[0], (1, 1, 0))
    for k in kn[1:]: m.lager(k, (0, 1, 0))
    if F: m.knotenlast(kn[-1], 2, -F, 0.0)
    k1 = knl()
    if dauer: k1.update({"dauer": dauer, "dphi": 0.02})
    if unendlich: k1["bis_unendlich"] = True
    m.d["kombination_nl"] = [k1]
    m.save(name + ".d2beam")
    return m
_Z30 = [(0, 30, False, 0.5), (10, 30, False, 0.5)]
_B124 = beton(schwinden=True, fck=30)
zeit124("t124a_zeit_zentrisch", _Z30, _B124, stahl=False)
m = zeit124("t124b_zeit_relaxation", _Z30, _B124, relax=(2, 2.5), stahl=False)
m.d["apptest"] = {"pdf": True}; m.save("t124b_zeit_relaxation.d2beam")
zeit124("t124c_nur_relaxation", _Z30, None, relax=(2, 2.5), stahl=False)
zeit124("t124d_zeit_exzentrisch", _PG, _B124, relax=(2, 2.5))
zeit124("t124e_betonstahl", _PG, _B124, stahl="symmetrisch", spann=False, q=0.0, F=1000.0)
zeit124("t124f_zweifeld", [(0, 50, False, 0.5), (20, 50, False, 0.5)], _B124, relax=(2, 2.5), staebe=2, nTeil=4, q=0.0)
zeit124("t124g_unendlich", _Z30, _B124, relax=(2, 2.5), stahl=False, unendlich=True)
zeit124("t124h_th2_spann", _PG, None, th2=True, nTeil=10, q=0.0, F=1500.0, dauer=0)
zeit124("t124i_th2_spann_ein_teil", _PG, None, th2=True, nTeil=1, q=0.0, F=1500.0, dauer=0)
zeit124("t124j_th2_kriechen", _Z30, beton(fck=30), stahl=False, th2=True, nTeil=10, F=500.0)
zeit124("t124k_th2_kriechen_ein_teil", _Z30, beton(fck=30), stahl=False, th2=True, nTeil=1, F=500.0)
#   l) Kette: K1 wie d nur mit Vorspannung (18250 Tage), K2 danach q = 20 kN/m ohne Zeit: Zuwachs elastisch
m = zeit124("t124l_kette", _PG, _B124, relax=(2, 2.5))
m.d["combination"] = [["K1", "1", "0"], ["K2", "0", "1"]]; m.d["ncombinations"] = 2     # Kette: Lasten kommen hinzu
m.d["kombination_nl"].append(knl(ausgang=1))
m.save("t124l_kette.d2beam")
#   m) E(t): Spannglied in der Schwerachse, Belastung nach 10 Tagen mit E(10 d) = 0,9508 E, 0,001 Tage, ohne Kriechen
m = zeit124("t124m_e_t", _Z30, dict(beton(kriechen=False, schwinden=True, fck=30), e_t=True), stahl=False, q=0.0, dauer=0.001)
#   n) wie k ohne Spannglied (Timoshenko-Stab ohne Stahl, ein Element), o) mit zehn Teilelementen: die Vordehnungen aus dem
#      Kriechen geben auch zwischen den Knoten den Anteil −N·w zum Moment (fehlte bis V4.22.0)
zeit124("t124n_th2_kriechen_ohne_stahl", _Z30, beton(fck=30), stahl=False, spann=False, th2=True, nTeil=1, F=500.0)
zeit124("t124o_th2_kriechen_ohne_stahl_10", _Z30, beton(fck=30), stahl=False, spann=False, th2=True, nTeil=10, F=500.0)

# t125: Hinweis im Protokoll, wenn die Betondruckspannung bei Belastungsbeginn über 0,45 f_ck(t0) liegt (EN 1992-1-1, 3.1.4 (4)).
#   Querschnitt 30/60, C30/37, Alter 10 Tage: f_ck(10) = 24,11, Grenze 10,85 N/mm². Einfeldträger 10 m, ein Element
#   a) q = 20 kN/m: σ_c = 13,89, Hinweis; b) q = 15 kN/m: σ_c = 10,42, kein Hinweis
#   c) q = 20 und Endmoment 100 kNm: das größte Feldmoment liegt zwischen den Stellen Anfang, Mitte, Ende
#   d) Kette: K1 q = 10 (18 Tage), K2 dazu q = 20 im Alter 28 Tage (100 Tage), K3 wie K2 aber ohne Zeit danach
#   a2) wie a, in der Datei steht z_so = 0 wie beim automatisch angelegten Rechteck: gleiches Ergebnis
#   g) Kragarm mit z_so = 0, T_o = 0, T_u = 20 K: u = α_T · 10 K · L (bis V4.22.1: 0)
#   e) zwei Fachwerkstäbe mit N = −2200 und −2400 kN; f) wie a als Bauphase, zweite Phase ohne Last und ohne Zeit
zeit124("t125a_sigma_c_ueber", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1)
zeit124("t125b_sigma_c_unter", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1, q=15.0)
m = zeit124("t125a2_sigma_c_zso_null", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1)
m.d["qswerte"][0][11] = 0; m.save("t125a2_sigma_c_zso_null.d2beam")
m = M("t125g", nlf=1)
m.d["qswerte"][0][11] = 0
a = m.knoten(0, 0); b = m.knoten(5, 0); st = m.stab(a, b); m.lager(a, (1, 1, 1))
temperaturlast(m, st, 1, 0.0, 20.0)
m.save("t125g_temperatur_zso_null.d2beam")
m = zeit124("t125c_sigma_c_parabel", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1)
m.knotenlast(1, 2, 0.0, 0.0, 100.0); m.save("t125c_sigma_c_parabel.d2beam")
m = zeit124("t125d_sigma_c_kette", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1)
m.d["combination"] = [["K1", "0", "0.5"], ["K2", "0", "1"], ["K3", "0", "1"]]; m.d["ncombinations"] = 3
_k1, _k2 = knl(), knl(ausgang=1)
_k1.update({"dauer": 18, "dphi": 0.02}); _k2.update({"dauer": 100, "dphi": 0.02})
m.d["kombination_nl"] = [_k1, _k2, knl(ausgang=1)]
m.save("t125d_sigma_c_kette.d2beam")
m = M("t125e", nlf=1, kombis=[["K1", "1"]])
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 33000, 30, 60, beton(fck=30))
kn = [m.knoten(5.0 * i, 0) for i in range(3)]
for i in range(2):
    st = m.stab(kn[i], kn[i + 1]); st["stabTyp"] = 1; st["name_querschnitt"] = "c30"
m.lager(kn[0], (1, 1, 1)); m.lager(kn[1], (0, 1, 1)); m.lager(kn[2], (0, 1, 1))
m.knotenlast(kn[1], 1, -200.0, 0.0); m.knotenlast(kn[2], 1, -2200.0, 0.0)
_k1 = knl(); _k1.update({"dauer": 18250, "dphi": 0.02}); m.d["kombination_nl"] = [_k1]
m.save("t125e_sigma_c_fachwerk.d2beam")
m = zeit124("t125f_sigma_c_bauphasen", _Z30, beton(fck=30), stahl=False, spann=False, nTeil=1)
m.d["combination"] = [["Phase 1", "0", "1"], ["Phase 2", "0", "0"]]; m.d["ncombinations"] = 2
_k1 = knl(); _k1.update({"dauer": 18250, "dphi": 0.02})
m.d["kombination_nl"] = [bau(_k1), bau(knl(ausgang=1))]
m.save("t125f_sigma_c_bauphasen.d2beam")

# t126: nichtlineares Kriechen nach EN 1992-1-1, Gl. (3.7), Dateiversion 26. Querschnitt, Alter und Grenze wie t125, unabhängige
#   Rechnung in pruefen.py
#   a) q = 20 kN/m, zehn Teilelemente; b) q = 15 kN/m: unter der Grenze, wie linear; c) Druck F = 2700 kN (k_σ = 0,622)
#   d) Kette: F = 2000 kN im Alter 10 Tage, dazu 1000 kN im Alter 28 Tage; e) wie c als Fachwerkstäbe
#   f) Betonstahl oben und unten, F = 4000 kN; g) Relaxation: P = 3000 kN, danach Kopf festgehalten und entlastet
#   h) F = 5000 kN: σ_c > f_ck(t0), Faktor begrenzt; i) zwei Felder 2 × 10 m, q = 20 kN/m: Umlagerung von der Stütze ins Feld
_B126 = dict(beton(fck=30), nichtlinear=True)
def zeit126(name, aendern=None, **kw):
    m = zeit124(name, _Z30, _B126, **dict(dict(stahl=False, spann=False, nTeil=1, q=0.0), **kw))
    m.d["version"] = 26
    if aendern: aendern(m)
    m.save(name + ".d2beam")
    return m
zeit126("t126a_nl_kriechen_biegung", q=20.0, nTeil=10)
zeit126("t126b_nl_kriechen_unter_grenze", q=15.0, nTeil=2)
zeit126("t126c_nl_kriechen_druck", F=2700.0)
def _kette126(m):
    m.d["combination"] = [["K1", "0", "2"], ["K2", "0", "1"]]; m.d["ncombinations"] = 2
    k1, k2 = knl(), knl(ausgang=1)
    k1.update({"dauer": 18, "dphi": 0.02}); k2.update({"dauer": 18250, "dphi": 0.02})
    m.d["kombination_nl"] = [k1, k2]
zeit126("t126d_nl_kriechen_zwei_lasten", _kette126, F=1000.0)
m = M("t126e", nlf=1, kombis=[["K1", "1"]]); m.d["version"] = 26
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 33000, 30, 60, _B126)
kn = [m.knoten(5.0 * i, 0) for i in range(3)]
for i in range(2):
    st = m.stab(kn[i], kn[i + 1]); st["stabTyp"] = 1; st["name_querschnitt"] = "c30"
m.lager(kn[0], (1, 1, 1)); m.lager(kn[1], (0, 1, 1)); m.lager(kn[2], (0, 1, 1))
m.knotenlast(kn[2], 1, -2700.0, 0.0)
_k1 = knl(); _k1.update({"dauer": 18250, "dphi": 0.02}); m.d["kombination_nl"] = [_k1]
m.save("t126e_nl_kriechen_fachwerk.d2beam")
zeit126("t126f_nl_kriechen_betonstahl", stahl="symmetrisch", F=4000.0)
m = M("t126g", nlf=2, kombis=[["Last", "1", ""], ["Relaxation", "", "1"]]); m.d["version"] = 26
m.d["qswerte"] = []; m.d["qsclassname"] = []
qs_beton(m, "c30", 33000, 30, 60, _B126)
A = m.knoten(0, 0); B = m.knoten(0, -3)
m.stab(A, B)["name_querschnitt"] = "c30"; m.lager(A, (1, 1, 1)); m.lager(B, (0, 1, 0))
m.knotenlast(B, 1, 0.0, 3000.0); m.knotenlast(B, 2, 0.0, -3000.0)
k2 = bau(knl(ausgang=1), lager_ein="2"); k2.update({"dauer": 18250, "dphi": 0.02})
m.d["kombination_nl"] = [bau(knl()), k2]
m.save("t126g_nl_kriechen_relaxation.d2beam")
zeit126("t126h_nl_kriechen_ueber_fck", F=5000.0)
def _toleranz126(m): m.d["epsForce_tol"] = "1e-8"            # wie voreingestellt, 1e-12 geht bei so vielen Elementen in der Rundung unter
zeit126("t126i_nl_kriechen_zweifeld", _toleranz126, q=20.0, staebe=2, nTeil=20)

# t127: Bauphasen beim Bernoulli-Stab und beim Schichtenstab (V4.25.0, Stufe K1 aus doku/entwurf/schicht_kriechen_entwurf.md)
#   a) Zwillinge der Modelle t30, t32, t55 (schubstarrer Timoshenko-Stab) mit Bernoulli-Stab 2 (_b), Schichtenstab 2 linear (_s) und
#      Schichtenstab 2 mit „Materialeigenschaften nichtlinear“ und linearen Kennlinien (_n, keine Betonklasse): gleiche Werte
#      _2: dasselbe nach Th. II. O. (Timoshenko, Bernoulli und Schichtenstab, 8 Elemente je Stab)
#   b) gerissen, C30/37, B500B, 30/60, 4 Ø 20 unten und oben (Kommentare bei den Modellen)
T127Z = (("t30a_bau_stiel_riegel_soll", "bsn"), ("t30a2_bau_stiel_riegel_ohne_versatz", "bn"), ("t30a3_bau_stiel_riegel_lage", "bsn"),
         ("t30b_bau_kragarm_fachwerkstab", "bn"), ("t30d_bau_gelenk_schliessen", "bsn"), ("t30d2_bau_gelenk_oeffnen", "bn"),
         ("t30e_bau_spriesse", "bsn"), ("t30f_bau_lager_setzen_entfernen", "bsn"), ("t30g_bau_linear_ueberlagert", "bsn"),
         ("t30h_bau_faktor", "bn"), ("t30j_bau_gelenk_knotenverformung", "bn"), ("t30i_bau_rahmen_zweistoeckig", "bn"),
         ("t32a_zv_bau_spriesse", "bs"), ("t32d_zv_bau_noch_nicht_eingebaut", "bs"), ("t55b_erdbeben_bau_verband_ausgebaut", "bs"))
T127_TH2 = ("t30a_bau_stiel_riegel_soll", "t30d_bau_gelenk_schliessen", "t30e_bau_spriesse")
def _stabtyp127(d, art):
    """Biegestäbe auf Bernoulli-Stab 2 (b) bzw. Schichtenstab 2 (s, n) umstellen; Rechteck mit gleichem A und I"""
    namen = set()
    for e in d["elements"]:
        if e["className"] != "TCAD_Stab" or e["stabTyp"] != 0: continue
        e["stabTyp"] = 5
        if art == "b": continue
        namen.add(e["name_querschnitt"])
        e.update({"name_querschnitt": "s_" + e["name_querschnitt"], "int_art": 1, "n_int": 4, "qs_umgekehrt": False, "bewehrung": []})
        if art == "n":
            e["bewehrung"] = [{"satz": e["name_querschnitt"], "xa": 0, "xe": -1, "vom_ende": False, "verankert_a": False, "verankert_e": False}]
    d["schichtquerschnitte"] = []; d["bewehrungssaetze"] = []
    for w in d["qswerte"]:
        if w[0] not in namen: continue
        h = (12.0 * w[3] / w[4]) ** 0.5; b = w[4] / h
        d["schichtquerschnitte"].append({"name": "s_" + w[0], "zeilen": [{"b": b, "z": 0}, {"b": b, "z": h}], "Ecm": w[2], "wichte": 0,
                                         "klasse": "", "offset": None, "dz_max": 5})
        if art == "n":               # Beton ohne Klasse trägt keinen Zug: A und I aus zwei linearen Stahllagen, Beton fast ohne Steifigkeit
            d["schichtquerschnitte"][-1]["Ecm"] = w[2] * 1e-7
            i = (w[3] / w[4]) ** 0.5
            d["bewehrungssaetze"].append({"name": "s_" + w[0], "sorte": "", "Es": w[2], "alpha_T": w[12], "lagen": [
                {"n": None, "d": None, "As": w[4] / 2.0, "z": h / 2.0 + v * i, "bezug": "o"} for v in (-1, 1)]})
for _q, _arten in T127Z:
    for _a in _arten:
        d = json.load(open(_q + ".d2beam")); d["version"] = max(d["version"], 13)
        _stabtyp127(d, _a)
        if _a == "n": d["matprop_flag"] = "1"; d["epsForce_tol"] = "1e-10"
        json.dump(d, open("t127a_" + _q.split("_")[0] + "_" + _a + ".d2beam", "w"), indent=1)
for _q in T127_TH2:
    for _a in "tbsn":
        d = json.load(open(_q + ".d2beam")); d["version"] = max(d["version"], 13); d["THIIO_flag"] = "1"; d["epsForce_tol"] = "1e-9"
        if _a != "t": _stabtyp127(d, _a)
        if _a == "n": d["matprop_flag"] = "1"
        for e in d["elements"]:
            if e["className"] == "TCAD_Stab" and e["stabTyp"] != 1: e["nTeil"] = 8
        for e in d["elements"]:                       # Druck im Stiel bzw. im Träger
            if e["className"] == "TCAD_Knotenlast" and e["knlast"]["lf"] == 1 and "t30a" in _q:
                e["knlast"].update({"Pz": 200.0, "Pz_org": 200.0, "p": [e["knlast"]["Px"], 200.0, 0]})
        json.dump(d, open("t127a_" + _q.split("_")[0] + "_2" + _a + ".d2beam", "w"), indent=1)

def riss127(name, lfs, kombis, stuetze="lager", nTeil=12):
    """Balken 2 x 3 m, gelenkig, mit Hilfsstütze in der Mitte (Lager bzw. Fachwerkstab), Schichtenstab 2; lfs = Gleichlasten je Lastfall"""
    m = schicht_modell(name, 5, None, (("unten", 0, -1), ("oben", 0, -1)), wichte=0, kombis=kombis, nlf=len(lfs))
    m.d["version"] = 13; m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-9"
    m.d["schichtquerschnitte"][0].update({"klasse": "C30/37", "norm": "DE", "beton_nl": C3037, "eps_e": 0.01})
    _l = {"n": 4, "d": 20, "As": 4 * 3.141592653589793, "z": 5}
    m.d["bewehrungssaetze"] = [{"name": "unten", "sorte": "B500B", "norm": "DE", "stahl_nl": B500B, "Es": 200000, "lagen": [{**_l, "bezug": "u"}]},
                               {"name": "oben", "sorte": "B500B", "norm": "DE", "stahl_nl": B500B, "Es": 200000, "lagen": [{**_l, "bezug": "o"}]}]
    a = m.knoten(0, 0); c = m.knoten(3, 0); b = m.knoten(6, 0)
    for st in (m.stab(a, c, nTeil=nTeil), m.stab(c, b, nTeil=nTeil)):
        m.schicht(st)
        for i, q in enumerate(lfs):
            if q: m.streckenlast(st, i + 1, 1, q, q)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    if stuetze == "lager": m.lager(c, (0, 1, 0))
    elif stuetze == "stab":
        qs(m, "fw", 30000, 1.0, 100.0)
        f = m.knoten(3, 3); st = m.stab(c, f); st["stabTyp"] = 1; st["name_querschnitt"] = "fw"; m.lager(f, (1, 1, 0))
    return m
# b1: eine Bauphase (B1) = direkte Rechnung (K1), q = 30 kN/m ohne Hilfsstütze
m = riss127("t127b1", [30.0], [["B", "1"], ["direkt", "1"]], "keine")
m.d["kombination_nl"] = [bau(knl()), knl()]; m.save("t127b1_riss_eine_phase.d2beam")
# b2: Hilfsstütze (Lager) in B2 ausgebaut, q = 30 kN/m: in B1 ungerissen (M = 34 kNm), danach M = 135 kNm wie direkt (K1, Endsystem)
# b3: dasselbe mit einem Fachwerkstab als Stütze
for _n, _s, _aus in (("t127b2_riss_hilfslager_ausbauen", "lager", {"lager_aus": "2"}), ("t127b3_riss_hilfsstuetze_ausbauen", "stab", {"aus": "3"})):
    m = riss127(_n[:6], [30.0], [["B1", "1"], ["B2", ""], ["direkt", "1"]], _s)
    m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1), **_aus), knl()]
    m.d["apptest"] = {"bau_grafik": [[2, True]], "sp": [[12, 0.25, 2, 0], [12, 0.25, 1, 0], [12, 0.25, 2, 1]], "pdf": _s == "stab"}
    m.save(_n + ".d2beam")
# b4, b5: zwei Kombinationen ab dem Ende derselben Bauphase (B1: q = 15 kN/m, M = 67,5 kNm gerissen), K1 und K2 vertauscht: gleiche
#      Ergebnisse, auch wenn die erste Kombination weiter reißt (Rissgedächtnis aus der Sicherung)
for _n, _r in (("t127b4_riss_zwei_kombinationen", (["viel", "", "1", ""], ["wenig", "", "", "1"])),
               ("t127b5_riss_zwei_kombinationen_vertauscht", (["wenig", "", "", "1"], ["viel", "", "1", ""]))):
    m = riss127(_n[:6], [15.0, 25.0, -10.0], [["B1", "1", "", ""]] + list(_r), "keine")
    m.d["kombination_nl"] = [bau(knl()), knl(ausgang=1, n=4), knl(ausgang=1, n=4)]; m.save(_n + ".d2beam")
# b6: wie b4 ohne Bauphase als Kette von Kombinationen mit Ausgangszustand
m = riss127("t127b6", [15.0, 25.0, -10.0], [["g", "1", "", ""], ["viel", "", "1", ""], ["wenig", "", "", "1"]], "keine")
m.d["kombination_nl"] = [knl(n=4), knl(ausgang=1, n=4), knl(ausgang=1, n=4)]; m.save("t127b6_riss_kette.d2beam")
# b7: Stahl fließt in B1 (q = 72 kN/m, M = 324 kNm > M_y), in B2 entlastet: Hinweis; b8: Zuwachs ohne Entlastung: kein Hinweis
for _n, _q in (("t127b7_fliessen_entlasten", -40.0), ("t127b8_fliessen_ohne_entlasten", 2.0)):
    m = riss127(_n[:6], [72.0, _q], [["B1", "1", ""], ["B2", "", "1"]], "keine")
    m.d["kombination_nl"] = [bau(knl(n=6)), bau(knl(ausgang=1, n=4))]; m.save(_n + ".d2beam")
# b9: Hilfslager ausgebaut nach Th. II. O. (Art B) mit N = -300 kN (LF 2) wie direkt (K1)
m = riss127("t127b9", [30.0, 0.0], [["B1", "1", "1"], ["B2", "", ""], ["direkt", "1", "1"]], "lager", nTeil=4)
m.d["THIIO_flag"] = "1"; m.d["epsForce_tol"] = "1e-8"
m.knotenlast(2, 2, -300.0, 0.0)
m.d["kombination_nl"] = [bau(knl(n=10)), bau(knl(ausgang=1, n=10), lager_aus="2"), knl(n=10)]; m.save("t127b9_riss_hilfslager_th2.d2beam")

# t128: Th. II. O., Stab an einen schon verschobenen Knoten einbauen (nachrechnung/t128_nachrechnung.py). Stiel A(0,0)-B(0,-4)
#       eingespannt, EI = 48000, B1: H = 100 kN und P1 am Kopf; B2: a Riegel B-C(6,-4) mit V = 50 kN an C,
#       b zweiter Stiel B-C(0,-8) mit P2 = 300 kN an C. 1: P1 = 200 kN, 2: P1 = 0 (die Druckkraft kommt erst mit dem neuen Stab)
for _f, _xc, _zc, _v in (("a", 6, -4, 50.0), ("b", 0, -8, 300.0)):
    for _i, _p1 in ((1, 200.0), (2, 0.0)):
        for _a in "tbsn":
            m = M("t128" + _f, nlf=2, kombis=[["Stiel", "1", ""], ["neuer Stab", "", "1"]])
            A = m.knoten(0, 0); B = m.knoten(0, -4); C = m.knoten(_xc, _zc)
            m.stab(A, B, nTeil=8); m.stab(B, C); m.lager(A, (1, 1, 1))
            m.knotenlast(B, 1, 100.0, _p1); m.knotenlast(C, 2, 0.0, _v)
            m.d["version"] = 13; m.d["THIIO_flag"] = "1"; m.d["epsForce_tol"] = "1e-9"
            m.d["kombination_nl"] = [bau(knl(), ein="1"), bau(knl(ausgang=1), ein="2")]
            if _a != "t": _stabtyp127(m.d, _a)
            if _a == "n": m.d["matprop_flag"] = "1"
            m.save(f"t128{_f}{_i}_einbau_th2_{_a}.d2beam")

# t129: Kriechen und Schwinden beim Schichtenstab mit linearem Material (Stufe K2 aus doku/entwurf/schicht_kriechen_entwurf.md)
#   a) Zwillinge der Modelle t31, t32c, t124n/o, t125 (schubstarrer Timoshenko-Stab): Stäbe mit Kriechen als Schichtenstab 2, gleiche Werte
#   b) Querschnitt aus Beton und Stahl wie t124 (30/60, ohne Spannglied), Timoshenko (_t) und Schichtenstab (_s)
T129Z = ("t31a_kriechen_einfeldtraeger", "t31a2_kriechen_einfeldtraeger_gleichlast", "t31a3_kriechen_e_t", "t31b_kriechen_schwinden_stuetze",
         "t31c_kriechen_rueckkriechen", "t31c2_kriechen_relaxation", "t31d3_kriechen_h0_polygon", "t31e2_kriechen_zweifeldrahmen_e_t",
         "t31g_kriechen_bis_unendlich", "t31g2_kriechen_bauablauf_bis_unendlich", "t31h_kriechen_rahmen_drei_stuetzen", "t32c_zv_kriechen",
         "t125a_sigma_c_ueber", "t125f_sigma_c_bauphasen", "t124n_th2_kriechen_ohne_stahl", "t124o_th2_kriechen_ohne_stahl_10")
def _schicht129(d, grad=2):
    """Stäbe, deren Querschnitt kriecht, als Schichtenstab: Rechteck mit gleichem A und I bzw. Polygon, Bewehrung bleibt"""
    d["version"] = 27; d.setdefault("bewehrungssaetze", []); d["schichtquerschnitte"] = []
    namen = set()
    for w in d["qswerte"]:
        if len(w) < 20 or not w[19]: continue
        namen.add(w[0])
        h = (12.0 * w[3] / w[4]) ** 0.5; b = w[4] / h
        zeilen = [{"b": b, "z": 0}, {"b": b, "z": h}]
        if len(w) > 20 and w[20]: zeilen = w[20]
        d["schichtquerschnitte"].append({"name": "s_" + w[0], "zeilen": zeilen, "Ecm": w[2], "wichte": 0, "klasse": "", "offset": None,
                                         "dz_max": 5, "beton": w[19]})
    for e in d["elements"]:
        if e["className"] == "TCAD_Stab" and e["stabTyp"] == 0 and e["name_querschnitt"] in namen:
            e.update({"stabTyp": 3 + grad, "name_querschnitt": "s_" + e["name_querschnitt"], "int_art": 1, "n_int": grad + 2, "qs_umgekehrt": False})
            e.setdefault("bewehrung", [])
for _q in T129Z:
    d = json.load(open(_q + ".d2beam")); _schicht129(d)
    json.dump(d, open("t129a_" + _q.split("_")[0] + ".d2beam", "w"), indent=1)

def paar129(name, aendern=None, bet=None, grad=2, **kw):
    """dasselbe Modell mit Timoshenko-Stab (_t) und mit Schichtenstab (_s)"""
    m = zeit124(name + "_t", _Z30, bet or _B124, spann=False, **kw)
    m.d["version"] = 27; m.d["epsForce_tol"] = "1e-9"
    if aendern: aendern(m)
    m.save(name + "_t.d2beam")
    _schicht129(m.d, grad); m.save(name + "_s.d2beam")
    return m
#   b1: Einfeldträger 10 m, 10 cm² unten, q = 20 kN/m, ein Element; b2: F = -1000 kN Druck und q, Stahl oben und unten; b3: Schichtenstab 1
#   b4: zwei Felder 2 × 10 m; b5: Th. II. O., F = 1500 kN, q = 20 kN/m; b6: E(t); b7: bis t = ∞; b8: Schwinden vor dem Einbau
paar129("t129b1_stahl_unten", nTeil=1)
m = json.load(open("t129b1_stahl_unten_s.d2beam")); m["apptest"] = {"pdf": True}; json.dump(m, open("t129b1_stahl_unten_s.d2beam", "w"), indent=1)
paar129("t129b2_druck_biegung", nTeil=1, stahl="symmetrisch", F=1000.0)
paar129("t129b3_schichtenstab_1", grad=1, nTeil=10)
paar129("t129b4_zweifeld", staebe=2, nTeil=2)
paar129("t129b5_th2", th2=True, nTeil=4, F=1500.0)
paar129("t129b6_e_t", bet=dict(_B124, e_t=True), nTeil=1)
paar129("t129b7_unendlich", unendlich=True, nTeil=1)
paar129("t129b8_schwinden_vorher", bet=dict(_B124, schwinden_vor_einbau=True), nTeil=1)
#   b9: beidseitig eingespannt, T_o = 0, T_u = 20 K und q; b10: zwei Felder, Stützensenkung 2 cm: der Zwang wird durch das Kriechen kleiner
#   b11: Kette q = 20 (18 Tage), dazu 10 mehr (18250 Tage)
def _temperatur129(m):
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab": temperaturlast(m, e, 1, 0.0, 20.0)
        elif e["className"] == "TCAD_Lager": e["node"]["L_org"] = [1, 1, 1]
def _senkung129(m): m.knotenverformung(1, 1, uz="20")
def _kette129(m):
    m.d["combination"] = [["K1", "0", "1"], ["K2", "0", "0.5"]]; m.d["ncombinations"] = 2
    k1, k2 = knl(), knl(ausgang=1); k1.update({"dauer": 18, "dphi": 0.02}); k2.update({"dauer": 18250, "dphi": 0.02})
    m.d["kombination_nl"] = [k1, k2]
paar129("t129b9_temperatur", _temperatur129, nTeil=1)
paar129("t129b10_senkung", _senkung129, staebe=2, nTeil=1)
paar129("t129b11_kette", _kette129, nTeil=1)
#   c1) Voute wie t35i (Kragarm 3 m, h = 60 -> 30 cm, P = 50 kN) ohne Stahl, h0 = 300 mm: K1 elastisch, K2 18250 Tage: w = w_el · (1 + φ/1,05)
m = json.load(open("t35i_schicht_voute.d2beam")); m["version"] = 27
for q in m["schichtquerschnitte"]: q["beton"] = beton(fck=30, h0=300)
m["combination"] = [["K1", "1"], ["K2", "1"]]; m["ncombinations"] = 2
k2 = knl(); k2.update({"dauer": 18250, "dphi": 0.02}); m["kombination_nl"] = [knl(), k2]
json.dump(m, open("t129c1_voute.d2beam", "w"), indent=1)
# t130: Temperatur beim Timoshenko-Stab mit Bewehrung bzw. Spannglied: T_s in der ideellen Schwerachse, Stahl mit eigenem α_T = 1,2e-5
#   Rechteck 30/60, 10 cm² unten, L = 10 m, LF 1: T_o/T_u = 0/20 K, LF 2: 20/20 K und q = 20 kN/m, K1 = LF 1 + 0,5 LF 2, Zwillinge _t (Timoshenko), _s (Schichtenstab)
#   a) beidseitig eingespannt, b) Einfeldträger (Eigenspannungen), c) wie b nach Th. II. O. mit F = 1500 kN; a und c auch als Rubin-Stab
def _temperatur130(fest):
    def aendern(m):
        if fest: _temperatur129(m)
        else:
            for e in m.d["elements"]:
                if e["className"] == "TCAD_Stab": temperaturlast(m, e, 1, 0.0, 20.0)
        for e in m.d["elements"]:
            if e["className"] == "TCAD_Stab": temperaturlast(m, e, 2, 20.0, 20.0)
        m.d["combination"] = [["K1", "1", "0.5"]]
    return aendern
def drei130(name, fest, **kw):
    paar129(name, _temperatur130(fest), dauer=0, **kw)
    d = json.load(open(name + "_t.d2beam"))
    for e in d["elements"]:
        if e["className"] == "TCAD_Stab": e["stabTyp"] = 8
    for w in d["qswerte"]: del w[19:]
    json.dump(d, open(name + "_r.d2beam", "w"), indent=1)
drei130("t130a_fest", True, nTeil=1)
paar129("t130b_einfeld", _temperatur130(False), dauer=0, nTeil=1)
drei130("t130c_th2", False, th2=True, nTeil=10, F=1500.0)
#   d) Spannglied im Verbund gerade (z = 50 cm), beidseitig eingespannt; e) Parabel, Einfeldträger (Verformung zwischen den Knoten)
#   f) wie d mit Schwinden und Dauer 0,001 Tage: der Zeitschritt ändert (fast) nichts
for _n, _p, _fest, _kw in (("t130d_spann_fest", _PG, True, {"dauer": 0}), ("t130e_spann_parabel", _PP, False, {"dauer": 0}),
                           ("t130f_spann_zeitschritt", _PG, True, {"dauer": 0.001})):
    m = zeit124(_n, _p, beton(kriechen=False, schwinden=True, fck=30) if _n.startswith("t130f") else None, nTeil=1, **_kw)
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab": e["elast"] = []
    _temperatur130(_fest)(m); m.d["epsForce_tol"] = "1e-9"; m.save(_n + ".d2beam")

# t131: Kriechen und Schwinden beim Schichtenstab mit Rissen (Stufe K3), Sollwerte aus nachrechnung/schicht_kriechen_riss.py
#   Rechteck 30/50, C30/37, 4 Ø 20 unten (d = 45 cm), RH 50 %, t0 = 28 Tage, 18250 Tage, M konstant (Endmomente, L = 6 m), Schichtenstab 2
#   a) blanker Stahl: a1 M = 100 kNm Kriechen, a2 dazu Schwinden, a3 und a4 dasselbe mit M = 30 kNm (a4 reißt erst durch das Schwinden)
def riss131(name, M, bet, d_stab=None, N=0.0, oben=False, th2=False, L=6.0, h=50, As=4 * 3.141592653589793, nTeil=1, dphi=0.02, dauer=18250, e=None, dz=1, kombis=None):
    m = schicht_modell(name, 5, None, (("unten", 0, -1),), wichte=0, kombis=kombis or [["K1", "1"]])
    m.d["version"] = 27; m.d["matprop_flag"] = "1"; m.d["epsForce_tol"] = "1e-8"
    m.d["schichtquerschnitte"][0].update({"name": "R30/60", "zeilen": [{"b": 30, "z": 0}, {"b": 30, "z": h}], "klasse": "C30/37", "norm": "DE",
                                          "beton_nl": C3037, "eps_e": 0.01, "dz_max": dz, "beton": bet, "offset": h / 2})
    l = {"n": 4 if d_stab else None, "d": d_stab, "As": As, "z": 5}
    m.d["bewehrungssaetze"] = [{"name": "unten", "sorte": "B500B", "norm": "DE", "stahl_nl": B500B, "Es": 200000,
                                "lagen": ([{**l, "bezug": "o"}] if oben else []) + [{**l, "bezug": "u"}]}]
    a = m.knoten(0, 0); b = m.knoten(L, 0); st = m.stab(a, b, nTeil=nTeil); m.schicht(st)
    m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0))
    m.knotenlast(a, 1, 0.0, 0.0, -M); m.knotenlast(b, 1, -N, 0.0, M)
    if th2: m.d["THIIO_flag"] = "1"
    k1 = knl()
    if dauer: k1.update({"dauer": dauer, "dphi": dphi})
    m.d["kombination_nl"] = [k1]
    m.save(name + ".d2beam")
    return m
_B131 = beton(fck=30, alter=28); _B131S = beton(fck=30, alter=28, schwinden=True)
for _n, _mm, _b in (("t131a1_m100_kriechen", 100.0, _B131), ("t131a2_m100_schwinden", 100.0, _B131S), ("t131a3_m30_kriechen", 30.0, _B131),
                    ("t131a4_m30_schwinden", 30.0, _B131S)):
    riss131(_n, _mm, _b)
#   b) Zuggurt (4 Ø 20, λ = 2/3) mit Schwinden: Stahlspannung im Riss und Rissbreite w = s_r (ε_sm − ε_cm − ε_cs)
m = riss131("t131b1_zuggurt_schwinden", 100.0, _B131S, 20); m.d["apptest"] = {"sp": [[1, 3.0, 1, 0]], "pdf": True}; m.save("t131b1_zuggurt_schwinden.d2beam")
#   c) N = -1500 kN, M = 100 kNm, Stahl oben und unten (σ_co = 15,7 N/mm² > 0,45 f_ck): c1 Kriechen nach Gl. (3.7) je Faser, c2 linear,
#      c3 wie c1 mit linearem Material
riss131("t131c1_nichtlineares_kriechen", 100.0, dict(_B131, nichtlinear=True), N=1500.0, oben=True)
riss131("t131c2_lineares_kriechen", 100.0, _B131, N=1500.0, oben=True)
m = riss131("t131c3_nichtlinear_material_linear", 100.0, dict(_B131, nichtlinear=True), N=1500.0, oben=True)
m.d["matprop_flag"] = "0"; m.save("t131c3_nichtlinear_material_linear.d2beam")
#   d) M = 30 kNm im Alter von 3,5 Tagen mit E(t), f_cm(t), f_ctm(t): reißt sofort; d2 mit den Werten nach 28 Tagen: später
riss131("t131d1_junger_beton", 30.0, dict(beton(fck=30, alter=3.5, schwinden=True), e_t=True))
riss131("t131d2_junger_beton_ohne_alter", 30.0, beton(fck=30, alter=3.5, schwinden=True))
#   e) Stütze 30/30, L = 6 m, gelenkig, Ausmitte 3 cm an beiden Enden, 2 × 6,28 cm², Th. II. O.: e1 F = 300 kN, e2 F = 700 kN,
#      L = 8 m: e3 F = 800 kN hält mit w = 48 mm, e4 F = 900 kN knickt durch das Kriechen aus (elastisch w = 13 mm)
def stuetze131(name, F, **kw):
    m = riss131(name, -0.03 * F, _B131, N=F, oben=True, th2=True, h=30, As=6.2832, **{"nTeil": 4, **kw})
    return m
stuetze131("t131e1_stuetze_haelt", 300.0); stuetze131("t131e2_stuetze_700", 700.0)
stuetze131("t131e3_stuetze_lang", 800.0, L=8.0); stuetze131("t131e4_stuetze_kriechknicken", 900.0, L=8.0)
#   f) Einfeldträger 6 m mit q = 25 kN/m (M = 112,5 kNm), Zuggurt, Kriechen und Schwinden: f1 Δφ = 0,05, dz = 2 cm, f2 halbe Schrittweite,
#      f3 halbe Schichtdicke; f4 ohne Zeit mit Kriechwerten, f5 ohne Kriechwerte am Querschnitt: gleich
def balken131(name, q=25.0, bet=_B131S, kombis=None, nlf=1, nTeil=8, **kw):
    m = riss131(name, 0.0, bet, 20, nTeil=nTeil, kombis=kombis, **{"dphi": 0.05, "dz": 2, **kw})
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][0]
    m.streckenlast(st, 1, 1, q, q); m.save(name + ".d2beam")
    return m
balken131("t131f1_balken"); balken131("t131f2_balken_halber_schritt", dphi=0.025); balken131("t131f3_balken_halbe_schicht", dz=1)
balken131("t131f4_balken_ohne_zeit", dauer=0); m = balken131("t131f5_balken_ohne_kriechwerte", dauer=0)
m.d["schichtquerschnitte"][0].pop("beton"); m.save("t131f5_balken_ohne_kriechwerte.d2beam")
#   g) abfallender Ast (Lage ohne Ø, ε_e = 1 ‰) mit Kriechen und Schwinden, M = 60 kNm
m = riss131("t131g1_abfallender_ast", 60.0, _B131S); m.d["schichtquerschnitte"][0]["eps_e"] = 1.0; m.save("t131g1_abfallender_ast.d2beam")
#   h) Kette wie Bauablauf: q = 25 im Alter 28 Tage, 500 Tage, dann 15 kN/m mehr und 18250 Tage; h1 Bauphasen, h2 Kette von Kombinationen
def kette131(name, bauphasen):
    m = balken131(name, kombis=[["A", "1"], ["B", "0.6"]])
    k1, k2 = knl(), knl(ausgang=1); k1.update({"dauer": 500, "dphi": 0.05}); k2.update({"dauer": 18250, "dphi": 0.05})
    if bauphasen: k1, k2 = bau(k1), bau(k2)
    m.d["ncombinations"] = 2; m.d["kombination_nl"] = [k1, k2]; m.save(name + ".d2beam")
kette131("t131h1_bauphasen", True); kette131("t131h2_kette", False)
#   i) wie a4 mit der Formulierung „weg“
m = riss131("t131i_weg", 30.0, _B131S); m.d["apptest"] = {"schicht_formulierung": "weg"}; m.save("t131i_weg.d2beam")

# t132: Spannglied im Verbund mit Kriechen, Schwinden und Relaxation beim Schichtenstab (Stufe K4)
#   a) Zwillinge von t124 mit dem Spannglied in der Schwerachse, Schichtenstab 2: gleiche Werte wie der Timoshenko-Stab
#   b) exzentrisch (Kopplung der Dehnung mit der Krümmung, beim Timoshenko-Stab vernachlässigt): gegen die Querschnittsrechnung
T132A = ("t124a_zeit_zentrisch", "t124b_zeit_relaxation", "t124c_nur_relaxation", "t124g_unendlich", "t124m_e_t")
T132B = ("t124d_zeit_exzentrisch", "t124f_zweifeld", "t124l_kette")
for _q in T132A + T132B:
    d = json.load(open(_q + ".d2beam"))
    if len(d["qswerte"][0]) < 20: d["qswerte"][0].append(beton(kriechen=False, fck=30))     # nur Relaxation
    d["epsForce_tol"] = "1e-9"
    _schicht129(d)
    _ab = "a" if _q in T132A else "b"
    json.dump(d, open("t132" + _ab + "_" + _q.split("_")[0] + ".d2beam", "w"), indent=1)
d = json.load(open("t124j_th2_kriechen.d2beam")); _schicht129(d)
json.dump(d, open("t132a_t124j.d2beam", "w"), indent=1)
#   c) mit Rissen, Sollwerte aus nachrechnung/schicht_kriechen_riss.py (s1 bis s7): 30/60, C30/37, A_p = 10 cm² bei z = 50 cm,
#      σ_p0 = 1000 N/mm², Klasse 2 mit 2,5 %, 10 cm² blank unten, M konstant, L = 6 m, Alter 28 Tage, 18250 Tage
#      c1 M = 420 kNm gerissen, c2 M = 330 reißt durch die Verluste, c3 wie c1 nur Relaxation, c4 M = 150 mit Zeit, danach 420 ohne Zeit,
#      c5 wie c1 im Alter von 10 Tagen mit E(t), c6 M = 200 bleibt ungerissen, c8 wie c1 mit „weg“, c9 wie c1 bis t = ∞
def spann132(name, M, bet=_B131S, relax=(2, 2.5), **kw):
    m = riss131(name, M, bet, **{"h": 60, "As": 10, "dz": 1, **kw})
    m.d["bewehrungssaetze"].append(dict(SPANN, relaxation={"klasse": relax[0], "rho1000": relax[1]}))
    m.d["spannglieder"] = [{"name": "SG1", "satz": "Litze", "xa": 0.0, "za": 0.0, "xe": kw.get("L", 6.0), "ze": 0.0, "bezug": "o",
                            "punkte": [{"s": 0, "z": 50, "waagerecht": False, "w": 0.5}, {"s": kw.get("L", 6.0), "z": 50, "waagerecht": False, "w": 0.5}],
                            "lpt_a": 0.0, "lpt_e": 0.0}]
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][0]
    vorspannung(m, st, 1, 1000.0)
    m.save(name + ".d2beam")
    return m
m = spann132("t132c1_gerissen", 420.0); m.d["apptest"] = {"sp": [[1, 3.0, 1, 0]], "pdf": True}; m.save("t132c1_gerissen.d2beam")
spann132("t132c2_riss_durch_verluste", 330.0)
spann132("t132c3_nur_relaxation", 420.0, bet=beton(kriechen=False, fck=30, alter=28))
m = spann132("t132c4_kette", 150.0)
m.d.update({"nloadcases": 2, "max_Lastfall": 2, "loadcases": [[""], [""]], "max_value_lasten": [{"eload": 0}, {"eload": 0}], "ncombinations": 2,
            "combination": [["K1", "1", "0"], ["K2", "0", "1"]]})
m.knotenlast(0, 2, 0.0, 0.0, -270.0); m.knotenlast(1, 2, 0.0, 0.0, 270.0)
m.d["kombination_nl"].append(knl(ausgang=1)); m.save("t132c4_kette.d2beam")
spann132("t132c5_junger_beton", 420.0, bet=dict(beton(fck=30, alter=10, schwinden=True), e_t=True))
spann132("t132c6_ungerissen", 200.0)
m = spann132("t132c8_weg", 420.0); m.d["apptest"] = {"schicht_formulierung": "weg"}; m.save("t132c8_weg.d2beam")
m = spann132("t132c9_unendlich", 420.0); m.d["kombination_nl"][0]["bis_unendlich"] = True; m.save("t132c9_unendlich.d2beam")
#      c7 Stütze wie t131e3 mit Spannglied in der Achse (A_p = 3 cm², P = 300 kN), F = 500 kN, Kriechen, Schwinden und Relaxation, Th. II. O.
m = stuetze131("t132c7_stuetze", 500.0, L=8.0)
m.d["schichtquerschnitte"][0]["beton"] = _B131S
m.d["bewehrungssaetze"].append(dict(SPANN, relaxation={"klasse": 2, "rho1000": 2.5}, lagen=[{"n": None, "d": None, "As": 3, "z": 0, "bezug": "o"}]))
m.d["spannglieder"] = [{"name": "SG1", "satz": "Litze", "xa": 0.0, "za": 0.0, "xe": 8.0, "ze": 0.0, "bezug": "o", "lpt_a": 0.0, "lpt_e": 0.0,
                        "punkte": [{"s": 0, "z": 15, "waagerecht": False, "w": 0.5}, {"s": 8, "z": 15, "waagerecht": False, "w": 0.5}]}]
vorspannung(m, [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][0], 1, 1000.0); m.save("t132c7_stuetze.d2beam")
#   d) Einfeldträger 10 m mit Parabel, q = 34 kN/m, gerissen in Feldmitte; d2 halbe Schrittweite
for _n, _dphi in (("t132d1_balken", 0.05), ("t132d2_balken_halber_schritt", 0.025)):
    m = spann132(_n, 0.0, L=10.0, nTeil=10, dphi=_dphi, dz=2)
    m.d["spannglieder"][0]["punkte"] = [{"s": s_, "z": z_, "waagerecht": w_, "w": a_} for s_, z_, w_, a_ in _PP]
    m.streckenlast([e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][0], 1, 1, 34.0, 34.0); m.save(_n + ".d2beam")

# t133: Spannglied im Verbund mit Bauphasen (Stufe K4, zweiter Teil). Querschnitt, Spannglied und Beton wie t124 (Felder je 10 m, LF 1
#   Vorspannung, LF 2 q = 20 kN/m), _t Timoshenko-Stab, _s Schichtenstab 2, _n Schichtenstab 2 in der nichtlinearen Rechnung
#   a) eine Bauphase mit Kriechen, Schwinden und Relaxation = direkte Rechnung (K1), Spannglied exzentrisch
#   b) 20 m mit Hilfslager in der Mitte, in B2 entfernt = direkte Rechnung am Endsystem (K1), ohne Zeit; b2 Th. II. O. mit F = 500 kN
#   c) feldweise: B1 Feld 1 mit Vorspannung und Last, 28 Tage, B2 Feld 2 eingebaut, 18250 Tage; Spannglied in der Schwerachse: _s wie _t
#   d) zwei Einfeldträger mit exzentrischem Spannglied, nach 28 Tagen über der Stütze biegesteif verbunden: Zwang nur aus dem Kriechen
#   h) erst in B2 gespannt, ohne Zeit = direkt, Hinweis; i) Kombination ab B1 mit 1,35 auf den Bauablauf: Lastfall 1 mit Kategorie P
#      bleibt bei 1,0 (wie K2 direkt mit 1,0 P + 1,35 q); i2 ohne Kategorie: Hinweis
def bau133(name, kombis, knls, arten="ts", punkte=_PG, bet=_B124, aendern=None, **kw):
    for art in arten:
        m = zeit124(name + "_" + art, punkte, bet, **kw)
        m.d["version"] = 27; m.d["epsForce_tol"] = "1e-9"
        m.d["combination"] = kombis; m.d["ncombinations"] = len(kombis)
        m.d["kombination_nl"] = knls()
        if aendern: aendern(m)
        if art != "t": _schicht129(m.d)
        if art == "n": m.d["matprop_flag"] = "1"
        m.save(name + "_" + art + ".d2beam")
def dauer133(k, tage):
    k.update({"dauer": tage, "dphi": 0.02})
    return k
bau133("t133a_eine_phase", [["B1", "1", "1"], ["direkt", "1", "1"]], lambda: [bau(dauer133(knl(), 18250)), dauer133(knl(), 18250)],
       "tsn", relax=(2, 2.5))
_P20 = [(0, 30, False, 0.5), (10, 50, True, 0.5), (20, 30, False, 0.5)]
def _zuwachs133(m): m.d["apptest"] = {"spann_zuwachs": [[2, 1]], "bau_grafik": [[2, True]], "pdf": True}
bau133("t133b1_hilfslager", [["B1", "1", "1"], ["B2", "", ""], ["direkt", "1", "1"]], lambda: [bau(knl()), bau(knl(ausgang=1), lager_aus="2"), knl()],
       "tsn", punkte=_P20, staebe=2, aendern=_zuwachs133)
bau133("t133b2_hilfslager_th2", [["B1", "1", "1"], ["B2", "", ""], ["direkt", "1", "1"]],
       lambda: [bau(knl()), bau(knl(ausgang=1), lager_aus="2"), knl()], "ts", punkte=_P20, staebe=2, nTeil=4, th2=True, F=500.0)
def _feldweise133(m):
    """Lastfälle je Feld: 1 P und 2 q in Feld 1, 3 P und 4 q in Feld 2"""
    m.d.update({"nloadcases": 4, "max_Lastfall": 4, "loadcases": [[""]] * 4})
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][1]
    for l in st["elast"]: l["lastfall"] += 2
bau133("t133c_feldweise", [["B1", "1", "1", "", ""], ["B2", "", "", "1", "1"]],
       lambda: [bau(dauer133(knl(), 28), ein="1"), bau(dauer133(knl(ausgang=1), 18250), ein="2")],
       punkte=[(0, 30, False, 0.5), (20, 30, False, 0.5)], stahl=False, relax=(2, 2.5), staebe=2, aendern=_feldweise133)
def _gelenk133(m):
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][1]
    st["gelenk"] = [0, 0, 1, 0, 0, 0]; st["nGelenke"] = 1
    m.d["apptest"] = {"spann_zuwachs": [[2, 1]], "pdf": True}
bau133("t133d_zwang_kriechen", [["B1", "1", "1"], ["B2", "", ""]],
       lambda: [bau(dauer133(knl(), 28)), bau(dauer133(knl(ausgang=1), 18250), gelenk_zu="2a")],
       punkte=[(0, 50, False, 0.5), (20, 50, False, 0.5)], relax=(2, 2.5), staebe=2, nTeil=4, aendern=_gelenk133)
bau133("t133h_spaeter_gespannt", [["B1", "", "1"], ["B2", "1", ""], ["direkt", "1", "1"]], lambda: [bau(knl()), bau(knl(ausgang=1)), knl()],
       aendern=lambda m: m.d.update({"apptest": {"spann_zuwachs": [[2, 1]]}}))
def _kategorie133(m): m.d["loadcases"] = [["Vorspannung", "P", "", "", "", "", "true", ""], ["Eigengewicht", "G", "", "", "", "", "true", ""]]
for _n, _k in (("t133i_faktor_kategorie_p", _kategorie133), ("t133i2_faktor_ohne_kategorie", None)):
    bau133(_n, [["B1", "1", "1"], ["1,35", "", ""], ["direkt", "1", "1.35"]],
           lambda: [bau(knl()), dict(knl(ausgang=1), faktor_bau=1.35), knl()], "ts" if _k else "s", aendern=_k)
#   e) gerissen: t132c4 (M = 150 kNm mit Zeit, danach 420 kNm) als Bauphasen = Kette von Kombinationen
d = json.load(open("t132c4_kette.d2beam")); _k1, _k2 = d["kombination_nl"]
d["kombination_nl"] = [bau(_k1), bau(_k2)]; bauablauf_umwandeln(d); json.dump(d, open("t133e_gerissen_wie_kette.d2beam", "w"), indent=1)
#   f) gerissen, Einfeldträger 10 m, q = 48 kN/m, Parabel: Hilfslager in der Mitte ausgebaut wie direkt (K1); f2 Th. II. O.
#   g) wie f mit Kriechen, Schwinden und Relaxation: 28 Tage mit Hilfslager, 18250 Tage ohne; g2 halbe Schrittweite
def balken133(name, knls, kombis, q=48.0, th2=False):
    m = spann132(name, 0.0, L=10.0, nTeil=10, dz=2, kombis=kombis, th2=th2)
    m.d["spannglieder"][0]["punkte"] = [{"s": s_, "z": z_, "waagerecht": w_, "w": a_} for s_, z_, w_, a_ in _PP]
    st = [e for e in m.d["elements"] if e["className"] == "TCAD_Stab"][0]
    m.d["elements"].remove(st)
    c = m.knoten(5, 0)
    for i, j in ((0, c), (c, 1)):
        t = m.stab(i, j, nTeil=6); m.schicht(t); vorspannung(m, t, 1, 1000.0); m.streckenlast(t, 1, 1, q, q)
    m.lager(c, (0, 1, 0))
    m.d["kombination_nl"] = knls; m.d["ncombinations"] = len(kombis)
    return m
for _n, _th2 in (("t133f_gerissen_hilfslager", False), ("t133f2_gerissen_hilfslager_th2", True)):
    m = balken133(_n, [bau(knl()), bau(knl(ausgang=1), lager_aus="3"), knl()], [["B1", "1"], ["B2", ""], ["direkt", "1"]], th2=_th2)
    m.d["apptest"] = {"spann_zuwachs": [[2, 1]]}; m.save(_n + ".d2beam")
for _n, _dphi in (("t133g_gerissen_zeit", 0.05), ("t133g2_gerissen_zeit_halber_schritt", 0.025)):
    _k1, _k2 = knl(), knl(ausgang=1)
    _k1.update({"dauer": 28, "dphi": _dphi}); _k2.update({"dauer": 18250, "dphi": _dphi})
    m = balken133(_n, [bau(_k1), bau(_k2, lager_aus="3")], [["B1", "1"], ["B2", ""]])
    m.save(_n + ".d2beam")
#   k) Zeitverlauf aus dem Ausgangszustand: b1 mit Masse 10 t in der Mitte, Sprungkraft LF 3; aus B2 (_a) = aus der direkten Rechnung K1 (_d)
def _dynamik133(ausgang):
    def aendern(m):
        m.d.update({"nloadcases": 3, "max_Lastfall": 3, "loadcases": [[""]] * 3, "stadyn": "1", "dyn_neigv": 2, "eig_solver": "0"})
        knotenmasse(m, 1, 10.0, 1.0e-6); m.knotenlast(1, 3, 0.0, 10.0)
        m.d["zeitverlauf"] = zv(kraft_lf=3, xi=0.0, dt=0.002, dauer=1.0, tabelle_k=50, kontrollknoten="2", kontroll_richtung=1,
                                ausgang_art="kombination", ausgang_nr=ausgang)
    return aendern
for _n, _a in (("t133k_zeitverlauf_a", 2), ("t133k_zeitverlauf_d", 3)):
    bau133(_n, [["B1", "1", "1", ""], ["B2", "", "", ""], ["direkt", "1", "1", ""]], lambda: [bau(knl()), bau(knl(ausgang=1), lager_aus="2"), knl()],
           punkte=_P20, staebe=2, aendern=_dynamik133(_a))

# t134: Spannglied ohne Verbund mit Bauphasen, Kriechen, Schwinden und Relaxation (Stufe K4, dritter Teil), nur Schichtenstäbe
#   a) wie t132c ohne Verbund (M = 420 kNm gerissen usw.), Sollwerte aus nachrechnung/schicht_kriechen_riss.py (o1 bis o7)
def ohne134(name, M, aendern=None, **kw):
    m = ohne(spann132(name, M, **kw))
    if aendern: aendern(m)
    m.save(name + ".d2beam")
    return m
ohne134("t134a1_gerissen", 420.0, lambda m: m.d.update({"apptest": {"sp": [[1, 3.0, 1, 0]], "pdf": True}}))
ohne134("t134a2_nur_relaxation", 420.0, bet=beton(kriechen=False, fck=30, alter=28))
ohne134("t134a4_ungerissen", 200.0)
ohne134("t134a5_junger_beton", 420.0, bet=dict(beton(fck=30, alter=10, schwinden=True), e_t=True))
for _n, _bau in (("t134a3_kette", False), ("t134a6_wie_kette", True)):
    d = json.load(open("t132c4_kette.d2beam")); d["spannglieder"][0]["verbund"] = "ohne"
    if _bau:
        d["kombination_nl"] = [bau(k_) for k_ in d["kombination_nl"]]; bauablauf_umwandeln(d)
    json.dump(d, open(_n + ".d2beam", "w"), indent=1)
d = json.load(open("t132c7_stuetze.d2beam")); d["spannglieder"][0]["verbund"] = "ohne"; json.dump(d, open("t134a7_stuetze.d2beam", "w"), indent=1)
#   b) 20 m, Spannglied gerade bei z̄ = 50 cm, Hilfslager in der Mitte: B1 P + g mit Hilfslager, 28 Tage; B2 Hilfslager entfernt, 500 Tage;
#      K1 ab B2 mit q und 18250 Tagen. _f Zwilling mit Fachwerkstab an starren Hebeln statt des Spannglieds, seine Vorspannung so, dass er nach
#      den Lasten von B1 auch 1000 N/mm² hat. b1 linear, b2 gerissen; ohne Relaxation
def zwilling134(name, fachwerk, sigma, nl, g, q):
    m = ohne(spann132(name, 0.0, L=20.0, dz=2, bet=_B131S))
    m.d["bewehrungssaetze"][1].pop("relaxation"); m.d["matprop_flag"] = "1" if nl else "0"
    m.d.update({"nloadcases": 3, "max_Lastfall": 3, "loadcases": [[""]] * 3, "max_value_lasten": [{"eload": 0}] * 3})
    m.d["spannglieder"][0]["punkte"] = [{"s": s_, "z": 50, "waagerecht": False, "w": 0.5} for s_ in (0, 20)]
    m.d["elements"] = [e for e in m.d["elements"] if e["className"] not in ("TCAD_Stab", "TCAD_Knotenlast")]
    c = m.knoten(10, 0)
    for i, j in ((0, c), (c, 1)):
        t = m.stab(i, j, nTeil=8); m.schicht(t); m.streckenlast(t, 2, 1, g, g); m.streckenlast(t, 3, 1, q, q)
        if not fachwerk: vorspannung(m, t, 1, 1000.0)
    if fachwerk:
        m.d["spannglieder"] = []
        _hebel = list(_qs); _hebel[2] = 3.3e7
        m.d["qswerte"] += [_qp, _hebel]; m.d["qsclassname"] = ["QuerschnittRechteck"] * len(m.d["qswerte"]); m.d["nquerschnittsets"] = len(m.d["qswerte"])
        u, v = m.knoten(0, 0.2), m.knoten(20, 0.2)
        m.stab(0, u, qs="starr"); m.stab(1, v, qs="starr"); t = m.stab(u, v, qs="Zug"); t["stabTyp"] = 1; vorspannung(m, t, 1, sigma)
    m.lager(c, (0, 1, 0))
    k = [knl(), knl(ausgang=1), knl(ausgang=2)]
    for k_, t_ in zip(k, (28, 500, 18250)): k_.update({"dauer": t_, "dphi": 0.05})
    m.d["combination"] = [["B1", "1", "1", ""], ["B2", "", "", ""], ["K1", "", "", "1"]]; m.d["ncombinations"] = 3
    m.d["kombination_nl"] = [bau(k[0]), bau(k[1], lager_aus="3"), k[2]]
    m.save(name + ".d2beam")
S134 = {"b1_linear": 1039.92, "b2_gerissen": 1039.52}       # aus zwei Vorläufen ohne Zeit (1000 und 1100) gemittelt
for _n, _nl, _g, _q in (("b1_linear", False, 4.0, 2.0), ("b2_gerissen", True, 6.0, 3.0)):
    zwilling134("t134" + _n, False, 0.0, _nl, _g, _q); zwilling134("t134" + _n + "_f", True, S134[_n], _nl, _g, _q)
#   c) linear ohne Zeit, Modell t62b: B1 P, B2 q = 10 kN/m: Δσ_p wie das Kraftgrößenverfahren; c2 Th. II. O. mit N wie t64b (dort P, q und
#      N in einer Kombination), c3 dasselbe als Kette von Kombinationen
m = ohne(spann_modell("t134c1_kraftgroessen", _PP, kombis=[["B1", "1", ""], ["B2", "", "1"]], nlf=2))
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=10); m.schicht(st); vorspannung(m, st, 1, 1000.0); m.streckenlast(st, 2, 1, 10.0, 10.0)
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1))]
m.d["apptest"] = {"spann_zuwachs": [[2, 1]]}; m.save("t134c1_kraftgroessen.d2beam")
for _n, _bau in (("t134c2_th2_bauphasen", True), ("t134c3_th2_kette", False)):
    d = json.load(open("t64b_ohne_verbund_th2_druckstab.d2beam"))
    d["combination"] = [["B1", "1", "", ""], ["B2", "", "1", "1"]]; d["kombination_nl"] = [knl(), knl(ausgang=1)]
    if _bau:
        d["kombination_nl"] = [bau(k_) for k_ in d["kombination_nl"]]; bauablauf_umwandeln(d)
    json.dump(d, open(_n + ".d2beam", "w"), indent=1)
#   d) zwei Spannglieder (z̄ = 50 und 20 cm) nacheinander gespannt: das erste verliert Kraft durch die Verkürzung aus dem zweiten
m = ohne(spann_modell("t134d_nacheinander", _PG, kombis=[["B1", "1", ""], ["B2", "", "1"]], nlf=2))
_g2 = json.loads(json.dumps(m.d["spannglieder"][0])); _g2["name"] = "SG2"
for _p in _g2["punkte"]: _p["z"] = 20
m.d["spannglieder"].append(_g2)
a = m.knoten(0, 0); b = m.knoten(10, 0); st = m.stab(a, b, nTeil=4); m.schicht(st); vorspannung(m, st, 1, 1000.0, "SG1"); vorspannung(m, st, 2, 1000.0, "SG2")
m.lager(a, (1, 1, 0)); m.lager(b, (0, 1, 0)); m.d["kombination_nl"] = [bau(knl()), bau(knl(ausgang=1))]; m.save("t134d_nacheinander.d2beam")
#   e) erst in B2 gespannt: in B1 (q, 100 Tage) wirkt das Spannglied nicht mit; e2 dasselbe ohne Spannglied, für B1
#   f) Meldungen: f1 gespannt, bevor Stab 2 eingebaut ist, f2 Stab mit Spannglied ausgebaut, f3 Timoshenko-Stab
def phasen134(name, kn, kombis, aendern=None):
    m = ohne(spann132(name, 0.0, L=20.0, dz=5, bet=_B131S)); m.d["matprop_flag"] = "0"
    m.d.update({"nloadcases": 2, "max_Lastfall": 2, "loadcases": [[""]] * 2, "max_value_lasten": [{"eload": 0}] * 2})
    m.d["elements"] = [e for e in m.d["elements"] if e["className"] not in ("TCAD_Stab", "TCAD_Knotenlast")]
    c = m.knoten(10, 0)
    for i, j in ((0, c), (c, 1)):
        t = m.stab(i, j, nTeil=2); m.schicht(t); vorspannung(m, t, 1, 1000.0); m.streckenlast(t, 2, 1, 10.0, 10.0)
    m.lager(c, (0, 1, 0)); m.d["combination"] = kombis; m.d["ncombinations"] = len(kombis); m.d["kombination_nl"] = kn
    if aendern: aendern(m)
    m.save(name + ".d2beam")
_k134 = [["B1", "", "1"], ["B2", "1", ""]]
def _zeit134(k, tage): k.update({"dauer": tage, "dphi": 0.05}); return k
for _n in ("t134e_spaeter_gespannt", "t134e2_ohne_spannglied"):
    def _weg134(m):
        if "e2" in _n:
            m.d["spannglieder"] = []
            for e in m.d["elements"]:
                if e["className"] == "TCAD_Stab": e["elast"] = [l for l in e["elast"] if l["className"] != "TCAD_Vorspannung"]
    phasen134(_n, [bau(_zeit134(knl(), 100)), bau(_zeit134(knl(ausgang=1), 1000))], _k134, _weg134)
phasen134("t134f1_stab_fehlt", [bau(knl(), ein="1"), bau(knl(ausgang=1), ein="2")], [["B1", "1", "1"], ["B2", "", "1"]])
phasen134("t134f2_stab_ausgebaut", [bau(knl()), bau(knl(ausgang=1), aus="2")], [["B1", "1", "1"], ["B2", "", ""]])
def _timoshenko134(m):
    for e in m.d["elements"]:
        if e["className"] == "TCAD_Stab": e.update({"stabTyp": 0, "name_querschnitt": m.d["qswerte"][0][0]})
phasen134("t134f3_timoshenko", [bau(knl()), bau(knl(ausgang=1))], _k134, _timoshenko134)
