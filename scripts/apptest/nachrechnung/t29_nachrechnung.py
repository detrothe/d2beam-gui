# Sollwerte für t29 (Stufe 5d: Zeitverlauf nichtlinear, FNA).
#
# Unabhängig vom App-Code: direkte Integration des Einmassenschwingers mit elastisch-plastischer Rückstellkraft
# (Newmark, mittlere Beschleunigung, Newton, 200 Unterschritte je Zeitschritt, Anregung zwischen den
# Zeitschritten linear wie in der App), also ohne Ansatzvektoren und Pseudolasten.
#
# Modell wie t28a-c: Kragarm L = 4 m, EI = 48000 kNm², masselos, Kopfmasse 10 t, am Fuß ein Federgelenk (Drehfeder)
# c = 1e5 kNm/rad. Kopfverschiebung w = P (L³/(3 EI) + L²/c), also k = 1/(L³/(3 EI) + L²/c). Fußmoment M = P L.
#   a) Drehfeder elastisch-plastisch M_y = ±40 kNm, d. h. P_y = 10 kN: Einmassenschwinger mit elastisch-plastischer
#      Rückstellkraft (Entlastung mit k). Bodenbeschleunigung Halbsinus in z, a = 3 m/s², t_d = 0,2 s, xi = 5 %
#      (bezogen auf die elastische Eigenfrequenz), dt = 0,005 s, 2 s. Federverdrehung im Gelenk
#      s = M/c + plastischer Anteil = (w - P L³/(3 EI)) / L.
#   b) dieselbe Feder mit M_y = ±1000 kNm (bleibt elastisch), Sprunglast P = 10 kN am Kopf, xi = 5 %: geschlossene
#      Lösung u = u_st (1 - e^(-xi w t) (cos wD t + xi/sqrt(1-xi²) sin wD t)).
#   c) wie a), die Drehfeder als Knotenfeder im Lager: dieselben Werte.
# Vorzeichen: hier M = L·R (positiv bei w > 0). Die App gibt Federverdrehung und -moment im Sinn der Kennlinie aus
# (Konvention I am Stabanfang), dort ist bei w < 0 das Moment positiv: Federtabelle max s = -min s von hier.
# Aufruf: python3 t29_nachrechnung.py
import math

EI, L, c_feder, m = 48000.0, 4.0, 1.0e5, 10.0
k = 1.0 / (L ** 3 / (3 * EI) + L ** 2 / c_feder)
w = math.sqrt(k / m)
print(f'k = {k:.4f} kN/m, omega = {w:.5f} rad/s, T = {2 * math.pi / w:.5f} s')


def newmark_epp(m, c, k, Py, p_gitter, dt, n_unter=200):
    """m u'' + c u' + R(u) = p(t), R elastisch-plastisch (k, ±Py), p linear zwischen den Gitterpunkten.
    Rückgabe: u, R, plastische Verschiebung u_p an den Gitterpunkten"""
    h = dt / n_unter
    u, v, up = 0.0, 0.0, 0.0
    R = lambda uu, upp: max(-Py, min(Py, k * (uu - upp)))
    a = (p_gitter[0] - c * v - R(u, up)) / m
    erg = [(u, R(u, up), up)]
    for i in range(len(p_gitter) - 1):
        for j in range(n_unter):
            p1 = p_gitter[i] + (p_gitter[i + 1] - p_gitter[i]) * (j + 1) / n_unter
            # Newmark beta = 1/4, gamma = 1/2: u1 = u + h v + h²/4 (a + a1), v1 = v + h/2 (a + a1)
            def res(u1):
                a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
                v1 = v + h / 2 * (a + a1)
                return m * a1 + c * v1 + R(u1, up) - p1
            # R stückweise linear: Newton mit Tangente, sicherheitshalber mit Intervallhalbierung
            u1 = u + h * v
            for _ in range(60):
                r = res(u1)
                kt = 4 * m / h ** 2 + 2 * c / h + (k if abs(k * (u1 - up)) < Py else 0.0)
                du = -r / kt
                u1 += du
                if abs(du) < 1e-15:
                    break
            a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
            v = v + h / 2 * (a + a1)
            a = a1
            u = u1
            if k * (u - up) > Py:
                up = u - Py / k
            elif k * (u - up) < -Py:
                up = u + Py / k
        erg.append((u, R(u, up), up))
    return erg


def extrem(t, w):
    imax = max(range(len(w)), key=lambda i: w[i]); imin = min(range(len(w)), key=lambda i: w[i])
    return (w[imax], t[imax]), (w[imin], t[imin])


# ---------------------------------------------------------------- a) elastisch-plastisch, Halbsinus
xi, dt = 0.05, 0.005
c_d = 2 * xi * w * m
Py = 40.0 / L
t = [dt * i for i in range(401)]
ag = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
erg = newmark_epp(m, c_d, k, Py, [-m * a for a in ag], dt)
u = [1000 * e[0] for e in erg]
M = [L * e[1] for e in erg]
s = [1000 * (e[0] - e[1] * L ** 3 / (3 * EI)) / L for e in erg]        # Federverdrehung in mrad
print('\nt29a elastisch-plastisch, Halbsinus 3 m/s², t_d = 0,2 s')
for i in range(0, len(t), 20):
    print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {M[i]:9.4f} kNm  s = {s[i]:9.4f} mrad')
(mx, tmx), (mn, tmn) = extrem(t, u)
print(f'  w: max {mx:.4f} mm bei {tmx:.3f}, min {mn:.4f} mm bei {tmn:.3f}, Ende {u[-1]:.4f} mm')
(mx, tmx), (mn, tmn) = extrem(t, s)
print(f'  s: max {mx:.4f} mrad bei {tmx:.3f}, min {mn:.4f} mrad bei {tmn:.3f}, Ende {s[-1]:.4f} mrad')
(mx, tmx), (mn, tmn) = extrem(t, M)
print(f'  M: max {mx:.4f} kNm, min {mn:.4f} kNm')
print(f'  bleibende Kopfverschiebung (plastisch) {1000 * erg[-1][2]:.4f} mm')

# ---------------------------------------------------------------- b) bleibt elastisch, Sprunglast
wd = w * math.sqrt(1 - xi * xi); ust = 10.0 / k
t = [0.01 * i for i in range(101)]
u = [1000 * ust * (1 - math.exp(-xi * w * x) * (math.cos(wd * x) + xi / math.sqrt(1 - xi * xi) * math.sin(wd * x))) for x in t]
print('\nt29b elastisch bleibend, Sprunglast 10 kN')
for i in range(0, len(t), 5):
    print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {k * u[i] / 1000 * L:9.4f} kNm')
(mx, tmx), _ = extrem(t, u)
print(f'  max {mx:.4f} mm bei {tmx:.3f}')
