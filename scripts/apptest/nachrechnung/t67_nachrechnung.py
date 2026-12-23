# Sollwerte für t67 (Zeitintegration am vollen System, Stufe 2: nichtlineare Federn).
#
# Unabhängig vom App-Code. Modelle wie t29: Kragarm L = 4 m, EI = 48000 kNm², Kopfmasse 10 t, Drehfeder c = 1e5 kNm/rad
# am Fuß. t67a, c, d, e mit den Rechnungen aus t29_nachrechnung.py, hier ohne Dämpfung (ξ = 0).
#   f) Rayleigh-Dämpfung a0 M + a1 K_d, K_d ohne die Feder: zwei Unbekannte w (Kopf) und s (Feder), Runge-Kutta 4. Ordnung
#   i) Kopffeder 9000 kN/m, die nur Druck überträgt, Ausschwingen aus 10 mm: von Hand
# Aufruf: python3 t67_nachrechnung.py
import contextlib
import io
import math
import os
import runpy

with contextlib.redirect_stdout(io.StringIO()):
    t29 = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 't29_nachrechnung.py'))
g = t29['newmark_epp'].__globals__
g.update(t29)
g['xi'] = 0.0
g['c_d'] = 0.0
EI, L, c, m, k = 48000.0, 4.0, 1.0e5, 10.0, t29['k']
extrem = t29['extrem']
t = [0.005 * i for i in range(401)]
agz = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
agx = [30.0 * math.sin(math.pi * x / 0.4) if x <= 0.4 + 1e-12 else 0.0 for x in t]


# Lastraster 0,001 s wie der Zeitschritt in der App: im Raster 0,005 s ist der Halbsinus um (ωΔt)²/12 = 0,05 % kleiner
t_f = [0.001 * i for i in range(2001)]
agz_f = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t_f]


def zeigen(name, u, M, s, E, t=t):
    print(f'\n{name}')
    for ti in (0.2, 0.4, 0.7, 1.0, 1.5, 2.0):
        i = round(ti / t[1])
        print(f'  t = {ti}: w = {u[i]:.4f} mm, M = {M[i]:.4f} kNm, s = {s[i]:.4f} mrad')
    for text, w in (('w', u), ('M', M), ('s', s)):
        (mx, tmx), (mn, tmn) = extrem(t, w)
        print(f'  {text}: max {mx:.4f} bei {tmx:.3f}, min {mn:.4f} bei {tmn:.3f}, Ende {w[-1]:.4f}')
    print(f'  E_hyst = {E:.5f} kNm')


erg = t29['newmark_epp'](m, 0.0, k, 10.0, [-m * a for a in agz_f], 0.001, 40)
zeigen('t67a/c elastisch-plastisch, ξ = 0', [1000 * e[0] for e in erg], [L * e[1] for e in erg],
       [1000 * (e[0] - e[1] * L ** 3 / (3 * EI)) / L for e in erg], 10.0 * abs(erg[-1][2]), t_f)
erg = t29['newmark_feder'](40.0, 12.0, agz_f, 0.001, 40)
zeigen('t67d Ausgangszustand plastisch, Masing, ξ = 0', [1000 * e[0] for e in erg], [e[1] for e in erg],
       [1000 * e[2] for e in erg], t29['newmark_feder'].E_hyst, t_f)
t29['newmark_epp_mn'].E = 0.0
erg = t29['newmark_epp_mn'](agz, agx, 0.005, 0.0)
zeigen('t67e M-N-Interaktion mit N(t), ξ = 0', [1000 * e[0] for e in erg], [L * e[1] for e in erg],
       [1000 * (e[0] - e[1] * L ** 3 / (3 * EI)) / L for e in erg], t29['newmark_epp_mn'].E)
N = [e[2] for e in erg]
print(f'  N: min {min(N):.4f}, max {max(N):.4f} kN')

# ---------------------------------------------------------------- f) Rayleigh ohne die Feder
# Balken: Kopfkraft P = k_b ((w - L s) + a1 (w' - L s')), k_b = 3 EI/L³; Gelenk: M(s) = L P; Kopf: m w'' + a0 m w' + P = -m a_g
a0, a1, My = 0.6, 0.004, 40.0
kb = 3 * EI / L ** 3


def rate(zeit, y, sp):
    w, v, s = y
    M = max(-My, min(My, c * (s - sp)))
    P = M / L
    ds = (v - (P / kb - (w - L * s)) / a1) / L
    ag = 3.0 * math.sin(math.pi * zeit / 0.2) if zeit <= 0.2 else 0.0
    return (v, -ag - a0 * v - P / m, ds)


h, y, sp = 2.0e-5, (0.0, 0.0, 0.0), 0.0
verlauf, E = [(0.0, 0.0, 0.0)], 0.0
for n in range(100000):
    z = n * h
    k1 = rate(z, y, sp)
    k2 = rate(z + h / 2, [y[i] + h / 2 * k1[i] for i in range(3)], sp)
    k3 = rate(z + h / 2, [y[i] + h / 2 * k2[i] for i in range(3)], sp)
    k4 = rate(z + h, [y[i] + h * k3[i] for i in range(3)], sp)
    y = [y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(3)]
    sp_neu = sp
    if c * (y[2] - sp) > My: sp_neu = y[2] - My / c
    if c * (y[2] - sp) < -My: sp_neu = y[2] + My / c
    E += My * abs(sp_neu - sp)
    sp = sp_neu
    if (n + 1) % 250 == 0:
        verlauf.append((y[0], c * (y[2] - sp), y[2]))
zeigen(f't67f Rayleigh a0 = {a0}, a1 = {a1} ohne die Feder', [1000 * e[0] for e in verlauf], [e[1] for e in verlauf],
       [1000 * e[2] for e in verlauf], E)

# ---------------------------------------------------------------- i) Feder mit Ausfall
k1, k2 = 2250.0, 2250.0 + 9000.0
w1, w2 = math.sqrt(k1 / m), math.sqrt(k2 / m)
A = -10.0 * w2 / w1
t1 = math.pi / 2 / w2
print(f'\nt67i Feder fällt bei w < 0 aus: Nulldurchgang t1 = {t1:.5f} s, min w = {A:.4f} mm bei {t1 + math.pi / 2 / w1:.5f} s, '
      f'zurück bei 10 mm nach {2 * t1 + math.pi / w1:.5f} s, F_max = {9000 * 0.01} kN')
T = 2 * t1 + math.pi / w1


def w_i(z):
    z = z % T
    if z <= t1: return 10.0 * math.cos(w2 * z)
    if z <= t1 + math.pi / w1: return A * math.sin(w1 * (z - t1))
    return 10.0 * math.cos(w2 * (T - z))


print('  w(t) bei 0,1 / 0,5 / 1,0 s: ' + ', '.join(f'{w_i(z):.4f}' for z in (0.1, 0.5, 1.0)))
