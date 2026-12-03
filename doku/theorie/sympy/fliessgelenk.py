# Fließgelenke als elastisch-ideal-plastische Momentenfedern über Gelenkfreiheitsgrade (Bernoulli, alpha = 0).
# Beidseitig eingespannter Einfeldträger: Einzellast bei L/3 (lambda_u = 9) und Gleichstreckenlast (lambda_u = 16),
# schrittweise Laststeigerung (event-to-event) und Zustandsiteration bei fester Last. Aufruf: python3 fliessgelenk.py
import numpy as np
np.set_printoptions(precision=4, suppress=True)
EI, EA, Mpl = 1.0e4, 1.0e7, 100.0

def k_bern(L):
    k = np.zeros((6, 6))
    k[np.ix_([0, 3], [0, 3])] = EA/L*np.array([[1, -1], [-1, 1]])
    a, b, c, d = 12*EI/L**3, 6*EI/L**2, 4*EI/L, 2*EI/L
    k[np.ix_([1, 2, 4, 5], [1, 2, 4, 5])] = [[a, -b, -a, -b], [-b, c, b, d], [-a, b, a, b], [-b, d, b, c]]
    return k

class Modell:
    """Stäbe alpha=0, Momentenfedern (Fließgelenke) an Stabenden über zusätzliche Freiheitsgrade."""
    def __init__(self, x, elemente, gehalten, cfaktor):
        self.x = x; self.nn = len(x)
        self.el = []; ndof = 3*self.nn
        self.gelenke = []                       # (ielem, ende 0/1, dofG)
        for ie, (n1, n2, ga, ge) in enumerate(elemente):
            L = x[n2]-x[n1]
            dofs = [3*n1, 3*n1+1, 3*n1+2, 3*n2, 3*n2+1, 3*n2+2]
            hg = []
            for ende, g in ((0, ga), (1, ge)):
                if g:
                    hg.append((ende, ndof)); self.gelenke.append((ie, ende, ndof)); ndof += 1
            self.el.append(dict(L=L, dofs=dofs, hg=hg, k=k_bern(L)))
        self.ndof = ndof
        self.frei = [i for i in range(ndof) if i not in gehalten]
        self.cfaktor = cfaktor

    def T_erw(self, e):
        """Zeilen: u_a w_a phi_a u_e w_e phi_e, dann je Gelenk s = DG - Phi_Knoten. Spalten: globale dofs."""
        n = 6 + len(e['hg'])
        T = np.zeros((n, self.ndof))
        for i in range(6): T[i, e['dofs'][i]] = 1.0
        for j, (ende, dG) in enumerate(e['hg']):
            r = 2 if ende == 0 else 5
            T[r, :] = 0.0; T[r, dG] = 1.0               # Gelenkzeile ersetzen
            T[6+j, dG] = 1.0; T[6+j, e['dofs'][r]] = -1.0  # Federzeile s = DG - Phi
        return T

    def K(self, offen):
        K = np.zeros((self.ndof, self.ndof))
        for ie, e in enumerate(self.el):
            T = self.T_erw(e)
            c = [0.0 if offen.get((ie, ende)) else self.cfaktor*EI/e['L'] for ende, _ in e['hg']]
            kerw = np.zeros((T.shape[0],)*2); kerw[:6, :6] = e['k']; kerw[6:, 6:] = np.diag(c)
            K += T.T @ kerw @ T
        return K

    def federmomente(self, D, offen, plast_last):
        """M_F je Gelenk: geschlossen c*s, offen sigma*Mpl (s = DG - Phi)."""
        M = {}
        for ie, e in enumerate(self.el):
            T = self.T_erw(e); d = T @ D
            for j, (ende, _) in enumerate(e['hg']):
                key = (ie, ende)
                M[key] = plast_last[key] if offen.get(key) else self.cfaktor*EI/e['L']*d[6+j]
        return M

    def s_werte(self, D):
        s = {}
        for ie, e in enumerate(self.el):
            d = self.T_erw(e) @ D
            for j, (ende, _) in enumerate(e['hg']): s[(ie, ende)] = d[6+j]
        return s

    def loese(self, K, R):
        f = self.frei; Kf = K[np.ix_(f, f)]
        ev = np.linalg.eigvalsh(Kf)
        if ev.min() < 1e-12*ev.max(): return None   # Kette
        D = np.zeros(self.ndof); D[f] = np.linalg.solve(Kf, R[f]); return D

def lastvektor(m, P_knoten, q):
    """Knotenlasten (W-Richtung, nach unten) und Gleichstreckenlast q (nach unten) als -T^T p."""
    R = np.zeros(m.ndof)
    for n, P in P_knoten.items(): R[3*n+1] += P
    if q:
        for e in m.el:
            L = e['L']; p = np.array([0, -q*L/2, q*L**2/12, 0, -q*L/2, -q*L**2/12])
            T = m.T_erw(e); R -= T[:6].T @ p
    return R

def ereignis(m, P_knoten, q, name):
    print(f"\n=== {name}: Schrittweise Laststeigerung ===")
    offen = {}; lam = 0.0; D = np.zeros(m.ndof)
    Mtot = {(ie, ende): 0.0 for ie, ende, _ in m.gelenke}
    R1 = lastvektor(m, P_knoten, q)
    while True:
        dD = m.loese(m.K(offen), R1)
        if dD is None:
            print(f"  Kette -> Traglastfaktor lambda_u = {lam:.6f}"); return lam, Mtot
        dM = m.federmomente(dD, offen, {k: 0.0 for k in Mtot})
        best = None
        for key in Mtot:
            if offen.get(key) or abs(dM[key]) < 1e-14: continue
            grenze = Mpl*np.sign(dM[key])
            dl = (grenze - Mtot[key])/dM[key]
            if dl > 1e-12 and (best is None or dl < best[0]): best = (dl, key)
        dl, key = best
        lam += dl; D += dl*dD
        for k in Mtot: Mtot[k] += dl*dM[k]
        neu = [k for k in Mtot if not offen.get(k) and abs(Mtot[k]) >= Mpl*(1-1e-5)]
        for k in neu: offen[k] = True
        print(f"  lambda = {lam:9.6f}: offen {[NAME[k] for k in neu]}, M (Konv. I) = " +
              ", ".join(f"{NAME[k]}:{MI(k, v):8.3f}" for k, v in Mtot.items()))

def zustandsiteration(m, P_knoten, q, lam, name):
    print(f"\n=== {name}: Zustandsiteration bei lambda = {lam} (Gesamtlast) ===")
    offen = {}; sig = {}
    R0 = lam*lastvektor(m, P_knoten, q)
    for it in range(20):
        R = R0.copy()
        for ie, e in enumerate(m.el):        # P_e = sigma*Mpl*b -> rechte Seite -= P_e
            T = m.T_erw(e)
            for j, (ende, _) in enumerate(e['hg']):
                if offen.get((ie, ende)): R -= sig[(ie, ende)]*Mpl*T[6+j]
        D = m.loese(m.K(offen), R)
        if D is None: print("  singulär: Last über Traglast"); return
        M = m.federmomente(D, offen, {k: sig.get(k, 0)*Mpl for k in [(a, b) for a, b, _ in m.gelenke]})
        s = m.s_werte(D)
        aend = False
        for key in M:
            if not offen.get(key) and abs(M[key]) > Mpl*(1+1e-9):
                offen[key] = True; sig[key] = np.sign(M[key]); aend = True
            elif offen.get(key) and sig[key]*s[key] < 0:
                offen[key] = False; aend = True
        print(f"  It {it}: M (Konv. I) = " + ", ".join(f"{NAME[k]}:{MI(k, v):8.3f}" for k, v in M.items())
              + f"  -> danach offen: {[NAME[k] for k in offen if offen[k]]}")
        if not aend:
            print("  plastische Gelenkverdrehungen s:", {NAME[k]: round(float(v), 6) for k, v in s.items() if offen.get(k)}); return M

L = 6.0
NAME = {(0, 0): 'A', (0, 1): 'C', (1, 1): 'B'}
MI = lambda k, v: v if k[1] == 0 else -v   # M_I = -M_a bzw. M_e, M_a = M_e = -M_F
for cf in (1e6, 1e3):
    print(f"\n######## Federsteifigkeit geschlossen c = {cf:g}·EI/L ########")
    # 1) Einzellast bei a = L/3
    m = Modell([0, L/3, L], [(0, 1, True, True), (1, 2, False, True)], gehalten=[0, 1, 2, 6, 7, 8], cfaktor=cf)
    ereignis(m, {1: Mpl/L}, 0.0, "Einzellast P bei L/3 (Last = lambda·Mpl/L)")
    if cf == 1e6: zustandsiteration(m, {1: Mpl/L}, 0.0, 8.0, "Einzellast")
    # 2) Gleichstreckenlast, 2 Elemente
    m = Modell([0, L/2, L], [(0, 1, True, True), (1, 2, False, True)], gehalten=[0, 1, 2, 6, 7, 8], cfaktor=cf)
    ereignis(m, {}, Mpl/L**2, "Gleichstreckenlast q (q = lambda·Mpl/L²)")
    if cf == 1e6: zustandsiteration(m, {}, Mpl/L**2, 14.0, "Gleichstreckenlast")
