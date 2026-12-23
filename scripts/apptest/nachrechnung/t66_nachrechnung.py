# Sollwerte für t66 (Zeitintegration am vollen System, Stufe 1: Newmark und HHT-α, linear).
#
# Unabhängig vom App-Code: Einmassenschwinger mit Unbekannter a_{n+1} (in der App ist es u_{n+1}), Gleichgewicht nach
# Hilber, Hughes und Taylor. k = 2250 kN/m, m = 10 t, omega = 15 rad/s (Kragarm aus t28), ξ = 0:
#   a) Ausschwingen aus 10 mm, Newmark β = 1/4, γ = 1/2, Δt = 0,01 s; b) dasselbe mit HHT-α, α = -0,1
#   c) Sprunglast 10 kN, Newmark, Δt = 0,01 s
#   f) β = 1/6: Grenze Δt = 2 sqrt(3)/omega; beschränkt bei 0,22 s, anwachsend bei 0,24 s
# t66d: Werte wie t28d (t28_nachrechnung.py); t66e, t66h: wie t28f, t28e, aber im Raster 0,001 s (unten)
# Aufruf: python3 t66_nachrechnung.py
import math


def hht(m, k, P, u0, h, n, alpha=0.0, beta=None, gamma=None):
    if beta is None:
        beta, gamma = (1 - alpha) ** 2 / 4, (1 - 2 * alpha) / 2
    u, v = u0, 0.0
    a = (P - k * u) / m
    erg = [u]
    diss = 0.0
    W = 0.0
    E0 = 0.5 * k * u0 * u0
    Emax = E0
    for _ in range(n):
        up = u + h * v + h * h * (0.5 - beta) * a
        # m a1 + (1+α)(k (up + β h² a1) - P) - α (k u - P) = 0
        a1 = ((1 + alpha) * (P - k * up) + alpha * (k * u - P)) / (m + (1 + alpha) * k * beta * h * h)
        u1 = up + beta * h * h * a1
        v += h * ((1 - gamma) * a + gamma * a1)
        W += P * (u1 - u)
        u, a = u1, a1
        erg.append(u)
        E = 0.5 * m * v * v + 0.5 * k * u * u
        Emax = max(Emax, E, abs(W))
        diss = max(diss, abs(E0 + W - E))
    return erg, 100 * diss / Emax


for name, arg in (('t66a Newmark', dict(P=0.0, u0=0.01, h=0.01, n=100)),
                  ('t66b HHT-α = -0,1', dict(P=0.0, u0=0.01, h=0.01, n=100, alpha=-0.1)),
                  ('t66c Sprunglast', dict(P=10.0, u0=0.0, h=0.01, n=100))):
    e, d = hht(10.0, 2250.0, **arg)
    print(f'{name}: u(0,5) = {1000 * e[50]:.4f}, u(1,0) = {1000 * e[100]:.4f}, max {1000 * max(e):.4f}, min {1000 * min(e):.4f} mm, '
          f'Energiebilanz {d:.3f} %')
print(f'exakt: a) u(1,0) = {10 * math.cos(15):.4f} mm, c) u(1,0) = {10 / 2.25 * (1 - math.cos(15)):.4f} mm')
print(f'Grenze β = 1/6: {2 * math.sqrt(3) / 15:.6f} s')
for h in (0.22, 0.24):
    e, d = hht(10.0, 2250.0, 0.0, 0.01, h, 50, beta=1 / 6, gamma=0.5)
    print(f'  Δt = {h}: max |u| in 50 Schritten = {1000 * max(abs(x) for x in e):.4e} mm')

# ---------------------------------------------------------------- t66e, t66h: Stütze mit zwei Massen aus t28, Raster 0,001 s
# Die Werte in t28_nachrechnung.py gelten für das Raster 0,01 s: dort fehlt der Größtwert zwischen den Rasterpunkten
# (t66e), und die Sinuslast ist nur alle 0,01 s abgetastet (t66h, (2 pi f Δt)²/12 = 0,13 % kleinere Amplitude).
import contextlib
import io
import os
import runpy

with contextlib.redirect_stdout(io.StringIO()):
    t28 = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 't28_nachrechnung.py'))
K, M, x = t28['K'], t28['M'], t28['x']
dt = 0.001
_, aa = t28['akz']()


def boden(s):
    """Beschleunigung zur Zeit s, linear zwischen den Punkten der Aufzeichnung (0,01 s)"""
    i = int(s / 0.01 + 1e-9)
    if i >= len(aa) - 1:
        if i == len(aa) - 1:
            return 1.5 * aa[-1]
        return 0.0
    r = s / 0.01 - i
    return 1.5 * (aa[i] + (aa[i + 1] - aa[i]) * r)


C = [[0.3 * M[i][j] + 0.002 * K[i][j] for j in range(2)] for i in range(2)]
ag = [boden(dt * i) for i in range(4001)]
u = t28['rk4_system'](M, C, K, [[-M[0][0] * a, -M[1][1] * a] for a in ag], dt, [0.0, 0.0], [0.0, 0.0], 10)
F = [[K[0][0] * q[0] + K[0][1] * q[1], K[1][0] * q[0] + K[1][1] * q[1]] for q in u]
print(f"t66e: max u Kopf = {max(1000 * (q[1] + t28['w_stat'](6.0)) for q in u):.4f} mm")
print(f"t66e: min Fußmoment = {min(t28['schnitt'](0.0, f)[0] for f in F):.4f} kNm")
print(f"t66e: max M in s = 1,5 m: {max(t28['schnitt'](1.5, f)[0] for f in F):.4f}, min M in s = 4,5 m: "
      f"{min(t28['schnitt'](4.5, f)[0] for f in F):.4f} kNm, max V in s = 1,5 m: {max(t28['schnitt'](1.5, f)[1] for f in F):.4f} kN")

C = t28['C']                # Dämpfung je Eigenform 2 % / 4 %, zuletzt in t28 gesetzt
f = [math.sin(2 * math.pi * dt * i / 0.5) if i <= 1500 else 0.0 for i in range(3001)]
u = t28['rk4_system'](M, C, K, [[0.0, 5.0 * fi] for fi in f], dt, [0.0, 0.0], [0.0, 0.0], 10)
print('t66h: u Kopf bei 0,6 / 2,0 / 3,0 s = ' + ', '.join(f'{1000 * u[i][1]:.4f}' for i in (600, 2000, 3000)) + ' mm')
