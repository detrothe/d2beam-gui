# Sollwerte für t69 (Zeitintegration, Stufe 4: zentrale Differenzen).
#
# Unabhängig vom App-Code:
#   a) Einmassenschwinger ω = 15 1/s: die zentralen Differenzen lösen u_n = u_0 cos(n θ) mit sin(θ/2) = ω h/2 genau
#   a2) derselbe mit C = α M (ξ = 10 %): Rekursion über drei Zeitpunkte und kritischer Zeitschritt mit Dämpfung
#   b, c, f) Einfeldträger IPE 300, 8 m, 8 Bernoulli-Elemente: ω_max und ω_1 mit konzentrierten und konsistenten Massen,
#      Ausschwingen aus der Biegelinie einer Einzellast in Feldmitte (10 mm), mit den Eigenformen genau gelöst
# d) wird gegen t68_nachrechnung.py (c und g) geprüft, h) gegen t67_nachrechnung.py (a).
# Aufruf: python3 t69_nachrechnung.py
import math

import numpy as np

w, h, u0 = 15.0, 0.01, 10.0
theta = 2 * math.asin(w * h / 2)
print(f'a) Periodenfehler {100 * (w * h / theta - 1):.4f} %, w bei 0,5 / 1,0 s = {u0 * math.cos(50 * theta):.4f} / {u0 * math.cos(100 * theta):.4f} mm, '
      f'Δt_cr = {2000 / w:.4f} ms')

# a2) u_{n+1} - 2 u_n + u_{n-1} + 2ξωh (u_n - u_{n-1}) + ω²h² u_n = 0, Start v_{1/2} = h/2 a_0
xi = 0.1
v, u, werte = 0.0, u0, {}
a = -w * w * u
for n in range(101):
    if n in (50, 100):
        werte[n] = u
    v += (0.5 * h if n == 0 else h) * a
    u += h * v
    a = -w * w * u - 2 * xi * w * v
print(f'a2) w bei 0,5 / 1,0 s = {werte[50]:.4f} / {werte[100]:.4f} mm, Δt_cr = {2000 / w * (math.sqrt(1 + xi * xi) - xi):.4f} ms')

# b) Längs- und Biegeverformung getrennt, d2beam: Masse = Wichte/10
E, A, I = 2.1e8, 53.8e-4, 8360e-8
mu, L, ne = 78.5 * A / 10, 8.0, 8
l, EI, EA = L / ne, E * I, E * A
ke = EI / l ** 3 * np.array([[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]])
me = mu * l / 420 * np.array([[156, 22 * l, 54, -13 * l], [22 * l, 4 * l * l, 13 * l, -3 * l * l], [54, 13 * l, 156, -22 * l], [-13 * l, -3 * l * l, -22 * l, 4 * l * l]])
ml = np.diag([mu * l / 2, mu * l ** 3 / 78] * 2)
n = 2 * (ne + 1)
K, Mk, Ml = np.zeros((n, n)), np.zeros((n, n)), np.zeros((n, n))
for e in range(ne):
    s = slice(2 * e, 2 * e + 4)
    K[s, s] += ke
    Mk[s, s] += me
    Ml[s, s] += ml
frei = [i for i in range(n) if i not in (0, n - 2)]
K, Mk, Ml = (X[np.ix_(frei, frei)] for X in (K, Mk, Ml))
mitte = frei.index(ne)


def eigen(M):
    c = np.linalg.cholesky(M)
    ci = np.linalg.inv(c)
    lam, y = np.linalg.eigh(ci @ K @ ci.T)
    return np.sqrt(lam), ci.T @ y


ok, _ = eigen(Mk)
ol, phi = eigen(Ml)
# Längs: Stab links gehalten, rechts frei, Massen µl innen und µl/2 am Ende
Kx = EA / l * (2 * np.eye(ne) - np.eye(ne, k=1) - np.eye(ne, k=-1))
Kx[-1, -1] = EA / l
mx = np.full(ne, mu * l)
mx[-1] = mu * l / 2
ox = math.sqrt(np.linalg.eigvalsh(Kx / np.sqrt(np.outer(mx, mx)))[-1])
o = max(ol[-1], ox)
print(f'b) ω_max Biegung {ol[-1]:.3f}, Dehnung {ox:.3f} 1/s, Δt_cr = {2000 / o:.6f} ms')
print(f'f) ω_1 konzentriert {ol[0]:.5f}, konsistent {ok[0]:.5f}, Unterschied {100 * (ol[0] / ok[0] - 1):.4f} %, genau {(math.pi / L) ** 2 * math.sqrt(EI / mu):.5f} 1/s')
P = np.zeros(len(frei))
P[mitte] = 1.0
u0v = np.linalg.solve(K, P)
u0v *= u0 / u0v[mitte]
q0 = phi.T @ Ml @ u0v
# die zentralen Differenzen verkürzen jede Periode wie in a)
h = 1.0e-4
for t in (0.05, 0.1, 0.2):
    m = round(t / h)
    print(f't = {t}: w Mitte = {sum(phi[mitte, i] * q0[i] * math.cos(m * 2 * math.asin(ol[i] * h / 2)) for i in range(len(frei))):.4f} mm')
