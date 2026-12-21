# Sollwerte für t61e/f (FNA mit P-Δ: K − K_G aus der Normalkraft, nur Druck).
#
# Unabhängig vom App-Code: direkte Integration des Einmassenschwingers (Newmark, mittlere Beschleunigung, Newton,
# 200 Unterschritte je Zeitschritt, Anregung zwischen den Zeitschritten linear wie in der App) wie t29_nachrechnung.py.
#
# Modell: Kragstütze L = 4 m (EI = 48000 kNm², masselos), Kopfmasse 10 t, am Fuß ein Federgelenk (Drehfeder)
# c = 1e5 kNm/rad, elastisch-plastisch M_y = ±40 kNm. Druck P = 200 kN am Kopf, P-Δ (K_G nur in der Querrichtung,
# P/L). Der elastische Teil (Stab und Feder in Reihe) gibt die Querkraft V = M_Feder / L mit k = 1/(L³/(3EI) + L²/c),
# die Feder fließt bei M = M_y, also V_y = M_y / L = 10 kN; das Fußmoment enthält P u (M = H L + P u). Rückstellkraft
# insgesamt R(u) = V(u) - P/L u, Tangente k - P/L bzw. -P/L im Fließen.
# Bodenbeschleunigung Halbsinus in x, a = 3 m/s², t_d = 0,2 s, ξ = 5 % bezogen auf ω von K − K_G, dt = 0,005 s, 2 s.
# Nach dem Fließen ist die Tangente -P/L < 0; mit P = 500 kN kommt die Stütze nicht mehr zurück und kippt um.
# Ohne P-Δ (t29a, liegend) min w = -47,76 mm, hier min u = -54,48 mm.
# Aufruf: python3 t61_nachrechnung.py
import math

EI, L, c_feder, m, P, My = 48000.0, 4.0, 1.0e5, 10.0, 200.0, 40.0
k = 1.0 / (L ** 3 / (3 * EI) + L ** 2 / c_feder)
kG = P / L
w = math.sqrt((k - kG) / m)
print(f'k = {k:.4f} kN/m, k - P/L = {k - kG:.4f} kN/m, omega = {w:.5f} rad/s, f = {w / 2 / math.pi:.4f} Hz')


def newmark(m, c, p_gitter, dt, n_unter=200):
    """m u'' + c u' + R(u) = p(t), R = V(u) - kG u mit V elastisch-plastisch (k, ±V_y). Rückgabe: u, V, u_p"""
    Vy = My / L
    h = dt / n_unter
    u, v, up = 0.0, 0.0, 0.0
    V = lambda uu, upp: max(-Vy, min(Vy, k * (uu - upp)))
    R = lambda uu, upp: V(uu, upp) - kG * uu
    a = (p_gitter[0] - c * v - R(u, up)) / m
    erg = [(u, V(u, up), up)]
    for i in range(len(p_gitter) - 1):
        for j in range(n_unter):
            p1 = p_gitter[i] + (p_gitter[i + 1] - p_gitter[i]) * (j + 1) / n_unter

            def res(u1):
                a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
                v1 = v + h / 2 * (a + a1)
                return m * a1 + c * v1 + R(u1, up) - p1
            u1 = u + h * v
            for _ in range(60):
                r = res(u1)
                kt = 4 * m / h ** 2 + 2 * c / h + (k if abs(k * (u1 - up)) < Vy else 0.0) - kG
                du = -r / kt
                u1 += du
                if abs(du) < 1e-15:
                    break
            a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
            v = v + h / 2 * (a + a1)
            a = a1
            u = u1
            if k * (u - up) > Vy:
                up = u - Vy / k
            elif k * (u - up) < -Vy:
                up = u + Vy / k
        erg.append((u, V(u, up), up))
    return erg


xi, dt = 0.05, 0.005
c_d = 2 * xi * w * m
t = [dt * i for i in range(401)]
ag = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
erg = newmark(m, c_d, [-m * a for a in ag], dt)
u = [1000 * e[0] for e in erg]
M = [L * e[1] for e in erg]
print('\nt61e/f elastisch-plastisch mit P-Δ, Halbsinus 3 m/s² in x, t_d = 0,2 s')
for i in range(0, len(t), 20):
    print(f'  t = {t[i]:6.3f}  u = {u[i]:10.4f} mm  M_Feder = {M[i]:9.4f} kNm')
imax = max(range(len(u)), key=lambda i: u[i]); imin = min(range(len(u)), key=lambda i: u[i])
print(f'  u: max {u[imax]:.4f} mm bei {t[imax]:.3f}, min {u[imin]:.4f} mm bei {t[imin]:.3f}, Ende {u[-1]:.4f} mm')
print(f'  bleibende Kopfverschiebung (plastisch) {1000 * erg[-1][2]:.4f} mm')
