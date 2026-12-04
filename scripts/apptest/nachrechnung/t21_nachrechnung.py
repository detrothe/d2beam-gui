#!/usr/bin/env python3
"""Sollwerte für t21 (Federgelenke Stufe 3, Polygon-Kennlinien und Polygon eta(N)); EI = 48000 kNm², EA = 3,6e6 kN.

t21a: Kragarm L = 4 m, Drehfeder am eingespannten Anfang mit Spiel: Punkte (s [mrad]; M [kNm]) = (1; 0) (3; 40)
      (5; 50), gespiegelt, danach konstant. K1: Pz = 11,25 kN am Ende -> M(0) = -45 kNm (statisch bestimmt),
      s aus der Umkehrung des Polygons, w_Ende = P L³ / 3EI + |s| L. K2: Last nach oben.
t21b: beidseitig eingespannter Träger L = 6 m, q = 10 kN/m, Drehfedern (0,2; 20) (1; 24), gespiegelt, konstant:
      M = F(theta), theta = q L³ / 24EI - |M| L / 2EI  (Schnitt mit dem zweiten Ast)
t21c: wie t21b mit (0,2; 10) (0,5; 12), danach Versagen: kein Schnittpunkt -> Federn fallen aus, M = 0
t21d: Stäbe a-m-b in Reihe (je 2 m), a und b fest, Px am Mittelknoten; Normalkraftfeder am Ende b nur auf Zug
      (Punkt (1 mm; 1800 kN), kein negativer Ast): Px = +10 -> Feder gedrückt, F = 0; Px = -10 -> Feder gezogen,
      Steifigkeiten EA/2 und (EA/2 in Reihe mit c = 1,8e6) -> N_mb = 10/3
t21e: wie t20 (Träger eingespannt mit M_pl = 50, rechts verschieblich, q = 10, Längskraft) mit Polygon eta(N):
      (N; eta) = (-1000; 0) (-500; 0,5) (0; 1) (1000; 0,6) (1500; 0)
"""
import numpy as np

EI, EA = 48000.0, 3.6e6


def polygon(s, pts):
    """Kraft aus Punkten (s, F) inkl. Ursprung, gespiegelt"""
    p = [(-a, -b) for a, b in reversed(pts)] + [(0, 0)] + pts
    return float(np.interp(s, [q[0] for q in p], [q[1] for q in p]))


def umkehr(F, pts):
    """s zu F auf dem steigenden Teil (positiver Ast)"""
    p = [(0, 0)] + pts
    for (s0, F0), (s1, F1) in zip(p[:-1], p[1:]):
        if F1 > F0 and F0 <= F <= F1:
            return s0 + (s1 - s0) * (F - F0) / (F1 - F0)


# t21a
pts = [(0.001, 0.0), (0.003, 40.0), (0.005, 50.0)]
P, L = 11.25, 4.0
s = umkehr(P * L, pts)
print(f"t21a K1: M(0) = {-P * L:.3f} kNm, s = {-s * 1000:.4f} mrad, w_Ende = {(P * L**3 / 3 / EI + s * L) * 1000:.4f} mm"
      f" (K2 mit umgekehrten Vorzeichen)")

# t21b, t21c
L, q = 6.0, 10.0
th0 = q * L**3 / (24 * EI)
for name, pts in (("t21b", [(0.0002, 20.0), (0.001, 24.0)]), ("t21c", [(0.0002, 10.0), (0.0005, 12.0)])):
    # Schnittpunkt von M = F(theta) mit theta = th0 - M L / 2EI über alle Äste suchen
    loes = None
    p = [(0, 0)] + pts
    for (s0, F0), (s1, F1) in zip(p[:-1], p[1:]):
        m = (F1 - F0) / (s1 - s0)
        # M = F0 + m (theta - s0), theta = th0 - M L / (2EI)
        M = (F0 + m * (th0 - s0)) / (1 + m * L / (2 * EI))
        th = th0 - M * L / (2 * EI)
        if s0 - 1e-15 <= th <= s1 + 1e-15:
            loes = (M, th)
    if loes is None:
        M, th = 0.0, th0                                    # Versagen
    else:
        M, th = loes
    w = 5 * q * L**4 / (384 * EI) - M * L**2 / (8 * EI)
    print(f"{name}: M_Stütze = {-M:.4f} kNm, s = {-th * 1000:.4f} mrad, M_Feld = {q * L**2 / 8 - M:.4f} kNm, w_Mitte = {w * 1000:.4f} mm"
          + ("  (Federn ausgefallen)" if loes is None else ""))

# t21d
k1 = EA / 2.0
c = 1.8e6
k2 = 1 / (1 / (EA / 2.0) + 1 / c)
for Px in (10.0, -10.0):
    if Px > 0:
        N_am, N_mb = Px, 0.0                                 # Feder gedrückt -> F = 0
    else:
        u = Px / (k1 + k2)
        N_am, N_mb = k1 * u, -k2 * u
    print(f"t21d Px = {Px:+.0f}: N_am = {N_am:.4f} kN, N_mb = Federkraft = {N_mb:.4f} kN")


# t21e
def eta(N, pts=((-1000, 0), (-500, 0.5), (0, 1), (1000, 0.6), (1500, 0))):
    if N < pts[0][0] or N > pts[-1][0]: return 0.0
    return float(np.interp(N, [a for a, b in pts], [b for a, b in pts]))


L, c, Mpl = 6.0, 1.0e6, 50.0
M_el = (q * L**3 / (24 * EI)) / (1 / c + L / (3 * EI))
for name, N in (("K1", -600.0), ("K2", 600.0), ("K3", -100.0)):
    e = eta(N)
    M = min(M_el, e * Mpl)
    print(f"t21e {name}: N = {N:.0f}, eta = {e:.4f}, Fy = {-e * Mpl:.3f}, M_a = {-M:.3f} kNm, plastisch = {M_el > e * Mpl},"
          f" B = {q * L / 2 - M / L:.3f} kN")
