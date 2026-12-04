#!/usr/bin/env python3
"""Sollwerte für t17 (Federgelenke, Stufe 1): unabhängige Weggrößenrechnung mit NumPy.

Federgelenk = Gelenkfreiheitsgrad Delta_G + Feder c zwischen Delta_G und der ursprünglichen Zeile r_i von S·T:
s = Delta_G - r_i·Delta, Beitrag c·b·b^T mit b = e_G - r_i (doku/entwurf/federgelenke_entwurf.md).
Schubstarrer Stab (Bernoulli), EI = 48000 kNm², EA = 3,6e6 kN wie in modelle.py.

t17a: Kragarm L = 4 m, Drehfeder am eingespannten Anfang c = 24000 kNm/rad, Pz = 10 kN am Ende
      -> w_e = PL³/3EI + PL²/c = 11,111 mm (geschlossen), F = M(0) = -40 kNm, s = -1,667 mrad
t17b: schräger Stab (0,0)-(4,3), starres Ende 1 m am Anfang, Querkraftfeder am Anfang c = 20000 kN/m,
      Normalkraftfeder am Ende c = 50000 kN/m; Knoten a eingespannt, Knoten b in z gehalten.
      LF 1: vorgegebene Verdrehung 5 mrad an a, LF 2: Px = 10 kN an b, K1 = 1,0 LF 1 + 1,5 LF 2
"""
import numpy as np

EI, EA = 48000.0, 3.6e6


def k_bernoulli(L):
    k = np.zeros((6, 6))
    k[np.ix_([0, 3], [0, 3])] = EA / L * np.array([[1, -1], [-1, 1]])
    a, b, c, d = 12 * EI / L**3, 6 * EI / L**2, 4 * EI / L, 2 * EI / L
    # Konvention II, z nach unten, phi gegen den Uhrzeigersinn (wie Theorie-Handbuch Abschnitt 4.3, psi = 1)
    k[np.ix_([1, 2, 4, 5], [1, 2, 4, 5])] = [[a, -b, -a, -b], [-b, c, b, d], [-a, b, a, b], [-b, d, b, c]]
    return k


def stab(xa, za, xe, ze, aL, aR, federn, ndof, dofs_a, dofs_e, dofs_G):
    """Elementmatrix im Gesamtsystem. federn: {i: c} (i = 0..5), dofs_G: {i: Gleichungsnummer}"""
    L0 = np.hypot(xe - xa, ze - za)
    co, si = (xe - xa) / L0, (ze - za) / L0
    L = L0 - aL - aR
    T = np.array([[co, si, 0], [-si, co, 0], [0, 0, 1]])
    Sa = np.array([[1, 0, 0], [0, 1, -aL], [0, 0, 1]])
    Se = np.array([[1, 0, 0], [0, 1, aR], [0, 0, 1]])
    ST = np.zeros((6, ndof))
    ST[:3, dofs_a] = Sa @ T
    ST[3:, dofs_e] = Se @ T
    TU = ST.copy()
    K = np.zeros((ndof, ndof))
    for i, c in federn.items():
        TU[i, :] = 0.0
        TU[i, dofs_G[i]] = 1.0
        b = -ST[i, :].copy()
        b[dofs_G[i]] += 1.0
        K += c * np.outer(b, b)
    K += TU.T @ k_bernoulli(L) @ TU
    return K, ST


def loese(K, R, frei, D0):
    D = D0.copy()
    f = np.array(frei)
    D[f] = np.linalg.solve(K[np.ix_(f, f)], R[f] - K[np.ix_(f, range(len(D)))] @ D0)
    return D


# --- t17a ---------------------------------------------------------------------------------------
c = 24000.0
K, ST = stab(0, 0, 4, 0, 0, 0, {2: c}, 7, [0, 1, 2], [3, 4, 5], {2: 6})
R = np.zeros(7); R[4] = 10.0
D = loese(K, R, [3, 4, 5, 6], np.zeros(7))
s = D[6] - ST[2] @ D
print(f"t17a: w_e = {D[4]*1000:.4f} mm (geschlossen {(10*64/3/EI + 10*16/c)*1000:.4f}),"
      f" F = {c*s:.4f} kNm, s = {s*1000:.4f} mrad")

# --- t17b ---------------------------------------------------------------------------------------
cw, cn = 20000.0, 50000.0
K, ST = stab(0, 0, 4, 3, 1.0, 0.0, {1: cw, 3: cn}, 8, [0, 1, 2], [3, 4, 5], {1: 6, 3: 7})
frei = [3, 5, 6, 7]                     # b: U, Phi frei (W gehalten), Gelenkfreiheitsgrade
erg = {}
for lf in (1, 2):
    R = np.zeros(8); D0 = np.zeros(8)
    if lf == 1: D0[2] = 0.005
    if lf == 2: R[3] = 10.0
    D = loese(K, R, frei, D0)
    erg[lf] = D
for name, D in (("LF1", erg[1]), ("LF2", erg[2]), ("K1", erg[1] + 1.5 * erg[2])):
    sV = D[6] - ST[1] @ D
    sN = D[7] - ST[3] @ D
    Az = -(K @ D)[4]          # Lagerkraft, positiv in negativer z-Richtung (Ausgabe der App)
    print(f"t17b {name}: ux_b = {D[3]*1000:.4f} mm, phi_b = {D[5]*1000:.4f} mrad,"
          f" F_Va = {cw*sV:.4f} kN (s = {sV*1000:.4f} mm), F_Ne = {cn*sN:.4f} kN (s = {sN*1000:.4f} mm),"
          f" Az_b = {Az:.4f} kN")
