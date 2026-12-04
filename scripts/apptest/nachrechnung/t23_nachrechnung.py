#!/usr/bin/env python3
"""Sollwerte für t23 (Laststeigerung, Stufe 4): unabhängige Rechnung mit NumPy und Fließgelenktheorie.

Ebenes Stabwerk (Bernoulli, EI = 48000 kNm², EA = 3,6e6 kN wie in modelle.py), Fließgelenke als
elastisch-ideal-plastische Drehfedern c = 1e7 kNm/rad, M_pl = 100 kNm über Gelenkfreiheitsgrade
(s = Delta_G - phi_Knoten). Schrittweise Laststeigerung mit Newton und Rückprojektion, Δλ halbieren bis Δλ/64,
wie in der App, dazu die kinematische Methode (Mechanismen).

t23a/b: beidseitig eingespannter Träger, Einzellast bei L/3 bzw. Gleichlast: lambda_u = 9 bzw. 16
        (siehe doku/theorie/sympy/fliessgelenk.py)
t23c:   eingespannter Rahmen h = 4 m, L = 6 m, P = 100 kN in Riegelmitte fest, H = 10 kN am linken Eck gesteigert:
        Balken: P L/2 θ = 4 Mpl θ -> P_u = 133,3 > 100 (trägt);  Seitenverschiebung: H h = 4 Mpl -> λ = 10;
        kombiniert: H h θ + P L/2 θ = 6 Mpl θ -> λ = (600 - 300) / 4 / 10 = 7,5
"""
import numpy as np

EI, EA, C, MPL = 48000.0, 3.6e6, 1.0e7, 100.0


def k_lokal(L):
    k = np.zeros((6, 6))
    k[np.ix_([0, 3], [0, 3])] = EA / L * np.array([[1, -1], [-1, 1]])
    a, b, c, d = 12 * EI / L**3, 6 * EI / L**2, 4 * EI / L, 2 * EI / L
    k[np.ix_([1, 2, 4, 5], [1, 2, 4, 5])] = [[a, -b, -a, -b], [-b, c, b, d], [-a, b, a, b], [-b, d, b, c]]
    return k


def r_lokal(qz, L):
    return np.array([0.0, qz * L / 2, -qz * L**2 / 12, 0.0, qz * L / 2, qz * L**2 / 12])


class Modell:
    """knoten [(x, z)], staebe [(n1, n2, gelenk_a, gelenk_e, qz)], gehalten: Liste globaler Freiheitsgrade 3n+j"""

    def __init__(self, knoten, staebe, gehalten):
        self.nk = len(knoten)
        nd = 3 * self.nk
        self.el = []
        self.gelenke = []                       # (Element, lokale Zeile 2/5, dofG)
        for ie, (n1, n2, ga, ge, qz) in enumerate(staebe):
            (x1, z1), (x2, z2) = knoten[n1], knoten[n2]
            L = np.hypot(x2 - x1, z2 - z1)
            co, si = (x2 - x1) / L, (z2 - z1) / L
            T3 = np.array([[co, si, 0], [-si, co, 0], [0, 0, 1]])
            dofs = [3 * n1, 3 * n1 + 1, 3 * n1 + 2, 3 * n2, 3 * n2 + 1, 3 * n2 + 2]
            hg = []
            for r, g in ((2, ga), (5, ge)):
                if g:
                    hg.append((r, nd)); self.gelenke.append((ie, r, nd)); nd += 1
            self.el.append(dict(L=L, T3=T3, dofs=dofs, hg=hg, qz=qz))
        self.nd = nd
        self.frei = [i for i in range(nd) if i not in gehalten]

    def TU(self, e):
        """lokale Stabendverformungen (Gelenkzeilen durch Delta_G ersetzt) aus den globalen Freiheitsgraden"""
        T = np.zeros((6, self.nd))
        T[:3, e['dofs'][:3]] = e['T3']; T[3:, e['dofs'][3:]] = e['T3']
        S = T.copy()
        for r, dG in e['hg']:
            T[r, :] = 0.0; T[r, dG] = 1.0
        return T, S

    def lastvektor(self, knotenlasten, mit_q):
        R = np.zeros(self.nd)
        for (n, j), P in knotenlasten.items(): R[3 * n + j] += P
        if mit_q:
            for e in self.el:
                T, _ = self.TU(e)
                R += T.T @ r_lokal(e['qz'], e['L'])
        return R

    def rechne(self, R_fest, R_var, dl, lmax, kontroll):
        """Laststeigerung lambda·R_var auf R_fest; Federzustand s_pl je Gelenk; liefert lambda_u, Schritte"""
        spl = {g: 0.0 for g in self.gelenke}
        u = np.zeros(self.nd)

        def kraft(g, s, spl_g):
            F = C * (s - spl_g)
            if F > MPL: return MPL, 0.0
            if F < -MPL: return -MPL, 0.0
            return F, C

        def newton(R, u0):
            u = u0.copy()
            for _ in range(30):
                K = np.zeros((self.nd, self.nd)); Ri = np.zeros(self.nd)
                for ie, e in enumerate(self.el):
                    T, S = self.TU(e)
                    K += T.T @ k_lokal(e['L']) @ T
                    Ri += T.T @ k_lokal(e['L']) @ (T @ u)
                for g in self.gelenke:
                    ie, r, dG = g
                    T, S = self.TU(self.el[ie])
                    b = -S[r].copy(); b[dG] += 1.0
                    F, cT = kraft(g, b @ u, spl[g])
                    K += cT * np.outer(b, b); Ri += F * b
                f = self.frei
                rest = (R - Ri)[f]
                if np.linalg.norm(rest) < 1e-9 * max(1.0, np.linalg.norm(R[f])):
                    return u, True
                try:
                    du = np.linalg.solve(K[np.ix_(f, f)], rest)
                except np.linalg.LinAlgError:
                    return u, False
                if np.linalg.cond(K[np.ix_(f, f)]) > 1e14:
                    return u, False
                u[f] += du
            return u, False

        if R_fest is not None:
            u, ok = newton(R_fest, u)
            assert ok
            for g in self.gelenke: spl[g] = self.s_pl_neu(g, u, spl[g])
            R0 = R_fest
        else:
            R0 = np.zeros(self.nd)
        lam, d = 0.0, dl
        schritte = []
        while lam < lmax:
            un, ok = newton(R0 + (lam + d) * R_var, u)
            if ok:
                lam += d; u = un
                for g in self.gelenke: spl[g] = self.s_pl_neu(g, u, spl[g])
                schritte.append((lam, u[kontroll]))
            elif d / 2 >= dl / 64 * (1 - 1e-12):
                d /= 2
            else:
                break
        return lam, schritte

    def s_pl_neu(self, g, u, spl_g):
        ie, r, dG = g
        _, S = self.TU(self.el[ie])
        b = -S[r].copy(); b[dG] += 1.0
        s = b @ u
        F = C * (s - spl_g)
        if F > MPL: return s - MPL / C
        if F < -MPL: return s + MPL / C
        return spl_g


# --- t23a: Einzellast bei L/3 ------------------------------------------------------------------------
m = Modell([(0, 0), (2, 0), (6, 0)], [(0, 1, True, True, 0.0), (1, 2, False, True, 0.0)], [0, 1, 2, 6, 7, 8])
lam, s = m.rechne(None, m.lastvektor({(1, 1): MPL / 6}, False), 0.25, 20.0, 4)
print(f"t23a: lambda_u = {lam:.4f} (Fließgelenktheorie 9), w Knoten 2 = {s[-1][1] * 1000:.3f} mm")

# --- t23b: Gleichlast --------------------------------------------------------------------------------
q = MPL / 36
m = Modell([(0, 0), (3, 0), (6, 0)], [(0, 1, True, True, q), (1, 2, False, True, q)], [0, 1, 2, 6, 7, 8])
lam, s = m.rechne(None, m.lastvektor({}, True), 0.5, 30.0, 4)
print(f"t23b: lambda_u = {lam:.4f} (Fließgelenktheorie 16), w Knoten 2 = {s[-1][1] * 1000:.3f} mm")

# --- t23c: Rahmen, P fest, H gesteigert --------------------------------------------------------------
kn = [(0, 0), (0, -4), (3, -4), (6, -4), (6, 0)]
st = [(0, 1, True, False, 0.0), (1, 2, True, True, 0.0), (2, 3, False, True, 0.0), (4, 3, True, False, 0.0)]
m = Modell(kn, st, [0, 1, 2, 12, 13, 14])
lam, s = m.rechne(m.lastvektor({(2, 1): 100.0}, False), m.lastvektor({(1, 0): 10.0}, False), 0.5, 20.0, 3)
print(f"t23c: lambda_u = {lam:.4f} (kombinierter Mechanismus 7,5), u Knoten 2 = {s[-1][1] * 1000:.3f} mm")
print(f"t23c Mechanismen: Seitenverschiebung lambda = {4 * MPL / 4 / 10:.2f}, kombiniert lambda = {(6 * MPL - 100 * 3) / 4 / 10:.2f}")
