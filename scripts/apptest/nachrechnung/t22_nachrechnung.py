#!/usr/bin/env python3
"""Sollwerte für t22 (Knotenfedern mit Ausfall und Kennlinie, Stufe 3a): unabhängige Weggrößenrechnung mit NumPy
(Bernoulli, schubstarr, EI = 48000 kNm²) mit Iteration über den Zustand der Feder, dazu geschlossene Lösungen.

z nach unten positiv, Federkraft F = Kraft in der Feder, positiv bei positiver Knotenverschiebung (Druck bei einem
Auflager von unten). Abheben nach oben: w < 0.

t22a: Zweifeldträger 2 x 4 m, a gelenkig, m in z gehalten, b Feder kz = 1e5 kN/m, fällt bei w < 0 aus;
      LF 1 Gleichlast 10 kN/m im ersten Feld; K1 = 1,0 LF 1, K2 = -1,0 LF 1
t22b: Einfeldträger 8 m, Mittenstütze als elastisch-plastische Feder c = 1e5 kN/m, F_y = ±30 kN, fällt bei w < 0 aus;
      Gleichlast 10 kN/m auf beiden Feldern; K1 = 1,0 LF 1, K2 = -1,0 LF 1
"""
import numpy as np

EI = 48000.0
L = 4.0


def k_el(L):
    a, b, c, d = 12 * EI / L**3, 6 * EI / L**2, 4 * EI / L, 2 * EI / L
    # Freiheitsgrade w1, phi1, w2, phi2 (phi gegen den Uhrzeigersinn, z nach unten: phi = -w')
    return np.array([[a, -b, -a, -b], [-b, c, b, d], [-a, b, a, b], [-b, d, b, c]])


def r_el(q, L):
    # Lastvektor Gleichlast q (nach unten) im selben Vorzeichensinn
    return np.array([q * L / 2, -q * L**2 / 12, q * L / 2, q * L**2 / 12])


def rechne(q1, q2, festw, feder_knoten, gesetz):
    """3 Knoten (0, 4, 8), Freiheitsgrade [w0, p0, w1, p1, w2, p2]; festw: Knoten mit w = 0;
    Feder in w am feder_knoten mit gesetz(s) -> (F, cT); Newton-Iteration"""
    n = 6
    K0 = np.zeros((n, n))
    R = np.zeros(n)
    for e, q in ((0, q1), (1, q2)):
        d = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]
        K0[np.ix_(d, d)] += k_el(L)
        R[d] += r_el(q, L)
    frei = [i for i in range(n) if not (i % 2 == 0 and i // 2 in festw)]
    ief = 2 * feder_knoten
    u = np.zeros(n)
    for _ in range(50):
        F, cT = gesetz(u[ief])
        K = K0.copy()
        K[ief, ief] += cT
        Rint = K0 @ u
        Rint[ief] += F
        du = np.zeros(n)
        du[frei] = np.linalg.solve(K[np.ix_(frei, frei)], (R - Rint)[frei])
        u += du
        if np.linalg.norm(du) < 1e-14:
            break
    F, _ = gesetz(u[ief])
    reak = K0 @ u - R
    reak[ief] += F
    return u, F, reak


def ausfall(innen):
    return lambda s: (0.0, 0.0) if s < 0.0 else innen(s)


def linear(c):
    return lambda s: (c * s, c)


def elastoplastisch(c, Fy):
    def f(s):
        F = c * s
        if F > Fy:
            return Fy, 0.0
        if F < -Fy:
            return -Fy, 0.0
        return F, c
    return f


# --- t22a ------------------------------------------------------------------------------------------
for k, fak in (("K1", 1.0), ("K2", -1.0)):
    u, F, reak = rechne(10.0 * fak, 0.0, [0, 1], 2, ausfall(linear(1.0e5)))
    print(f"t22a {k}: w_b = {u[4] * 1000:.4f} mm, F_b = {F:.4f} kN, Lagerkraft m = {reak[2]:.4f} kN,"
          f" Lagerkraft a = {reak[0]:.4f} kN, phi_m = {u[3] * 1000:.4f} mrad")
th = 10.0 * L**3 / (24 * EI)
print(f"t22a K1 geschlossen: b hebt ab, w_b = -theta L = {-th * L * 1000:.4f} mm, Lagerkraft m = {10 * L / 2:.1f} kN")
# linear (beide Richtungen) zum Vergleich mit t22c
for k, fak in (("K1", 1.0), ("K2", -1.0)):
    u, F, reak = rechne(10.0 * fak, 0.0, [0, 1], 2, linear(1.0e5))
    print(f"t22c {k} (linear): w_b = {u[4] * 1000:.4f} mm, F_b = {F:.4f} kN")

# --- t22b ------------------------------------------------------------------------------------------
for k, fak in (("K1", 1.0), ("K2", -1.0)):
    u, F, reak = rechne(10.0 * fak, 10.0 * fak, [0, 2], 1, ausfall(elastoplastisch(1.0e5, 30.0)))
    print(f"t22b {k}: w_m = {u[2] * 1000:.4f} mm, F_m = {F:.4f} kN, Lagerkraft a = {reak[0]:.4f} kN")
Lg = 2 * L
w = 5 * 10.0 * Lg**4 / (384 * EI) - 30.0 * Lg**3 / (48 * EI)
print(f"t22b K1 geschlossen: F = F_y = 30 kN, w_m = {w * 1000:.4f} mm, A = {(10 * Lg - 30) / 2:.1f} kN")
print(f"t22b K2 geschlossen: ausgefallen, w_m = {-5 * 10.0 * Lg**4 / (384 * EI) * 1000:.4f} mm")
