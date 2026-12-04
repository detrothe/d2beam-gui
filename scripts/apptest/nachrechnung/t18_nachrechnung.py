#!/usr/bin/env python3
"""Sollwerte für t18 (Federgelenke mit Th. II. O., Knicken und Dynamik): geschlossene Lösungen der
Differentialgleichung für die Kragstütze mit Drehfeder an der Einspannung (Bernoulli, schubstarr).

Kragstütze L = 5 m, am Fuß (x = 0) Drehfeder c, Kopf frei. Druckkraft P, Horizontalkraft H am Kopf.
  EI w'' + P w = H (L - x) + P w_L,   w(0) = 0,   w'(0) = M(0) / c = (H L + P w_L) / c

t18a: Knicken, EI = 48000 kNm², c = 2 EI / L = 19200 kNm/rad, P = 1000 kN:
      Knickbedingung kL·tan(kL) = c L / EI  ->  alpha_cr = P_cr / P
t18b: Th. II. O., wie t18a mit H = 10 kN: Kopfverschiebung w_L und Federmoment M(0)
t18c: Eigenfrequenzen, QS h = 1 m (EI = 750000 kNm², m = 0,75 t/m bei g = 10), c = EI / L = 150000 kNm/rad,
      ohne Drehträgheit: EI w'''' - m w ω² = 0, w(0) = 0, EI w''(0) = c w'(0), w''(L) = 0, w'''(L) = 0
"""
import numpy as np


def brentq(f, a, b, tol=1e-13):
    """Nullstelle durch Bisektion (ohne scipy)"""
    fa = f(a)
    for _ in range(200):
        m = 0.5 * (a + b)
        fm = f(m)
        if fa * fm <= 0:
            b = m
        else:
            a, fa = m, fm
        if b - a < tol:
            break
    return 0.5 * (a + b)


L = 5.0

# --- t18a: Knicken --------------------------------------------------------------------------------
EI, c, P = 48000.0, 19200.0, 1000.0
kL = brentq(lambda x: x * np.tan(x) - c * L / EI, 1e-6, np.pi / 2 - 1e-9)
Pcr = kL**2 * EI / L**2
print(f"t18a: kL = {kL:.5f}, P_cr = {Pcr:.2f} kN, alpha_cr = {Pcr / P:.4f}")

# --- t18b: Th. II. O. -----------------------------------------------------------------------------
H = 10.0
k = np.sqrt(P / EI)
# Unbekannte A, B, w_L in w = A cos kx + B sin kx + (H (L - x) + P w_L) / P
Amat = np.array([
    [1.0, 0.0, 1.0],                                       # w(0) = 0:  A + H L / P + w_L = 0
    [0.0, k, -P / c],                                      # w'(0) = B k - H / P = (H L + P w_L) / c
    [np.cos(k * L), np.sin(k * L), 0.0],                   # w(L) = w_L:  A cos + B sin + w_L = w_L
])
rhs = np.array([-H * L / P, H / P + H * L / c, 0.0])
A, B, wL = np.linalg.solve(Amat, rhs)
M0 = H * L + P * wL
print(f"t18b: w_L = {wL * 1000:.3f} mm, M(0) = {M0:.3f} kNm, Federverdrehung = {M0 / c * 1000:.4f} mrad"
      f"  (Th. I. O.: w_L = {(H * L**3 / 3 / EI + H * L**2 / c) * 1000:.3f} mm)")

# --- t18c: Eigenfrequenzen ------------------------------------------------------------------------
EI, m = 750000.0, 0.75
c = EI / L


def det(bL):
    b = bL / L
    # w = C1 cos bx + C2 sin bx + C3 cosh bx + C4 sinh bx
    M = np.array([
        [1.0, 0.0, 1.0, 0.0],                                                   # w(0) = 0
        [-EI * b**2, -c * b, EI * b**2, -c * b],                                # EI w''(0) - c w'(0) = 0
        [-np.cos(bL), -np.sin(bL), np.cosh(bL), np.sinh(bL)],                   # w''(L) = 0
        [np.sin(bL), -np.cos(bL), np.sinh(bL), np.cosh(bL)],                    # w'''(L) = 0
    ])
    return np.linalg.det(M)


wurzeln = []
xs = np.linspace(0.1, 12.0, 4000)
for x0, x1 in zip(xs[:-1], xs[1:]):
    if det(x0) * det(x1) < 0:
        wurzeln.append(brentq(det, x0, x1))
for i, bL in enumerate(wurzeln[:3]):
    om = (bL / L)**2 * np.sqrt(EI / m)
    print(f"t18c: Biegeeigenform {i + 1}: beta L = {bL:.5f}, f = {om / 2 / np.pi:.3f} Hz")
print(f"t18c: erste Längsschwingung f = {np.sqrt(9.0e6 / m) / 4 / L:.3f} Hz (zum Einordnen)")
