# Sollwerte für t28 (Stufe 5c: Zeitverlauf linear modal).
#
# Unabhängig vom App-Code: geschlossene Lösungen für den Einmassenschwinger und direkte Integration des vollen
# Systems (Runge-Kutta 4. Ordnung mit 200 Unterschritten je Zeitschritt, Anregung zwischen den Zeitschritten
# linear wie in der App), also ohne modale Zerlegung.
#
# t28a-c: Kragarm L = 4 m, EI = 48000 kNm², masselos, Kopfmasse 10 t: k = 3 EI / L³ = 2250 kN/m, omega = 15 rad/s
#   a) Sprunglast P = 10 kN, xi = 5 %: u = u_st (1 - e^(-xi w t) (cos wD t + xi/sqrt(1-xi²) sin wD t))
#   b) Ausschwingen aus w0 = 10 mm, xi = 2 %: u = w0 e^(-xi w t) (cos wD t + xi/sqrt(1-xi²) sin wD t)
#   c) Bodenbeschleunigung Halbsinus a = 2 m/s², t_d = 0,2 s, in z, xi = 5 %, dt = 0,005 s
# t28d/e: Stütze, Massen 20 t bei x = 3 m und 10 t bei x = 6 m (masselos, EI = 48000), Steifigkeit aus der
#   Nachgiebigkeit des Kragarms delta_ij = x_i² (3 x_j - x_i) / (6 EI) (x_i <= x_j)
#   d) Aufzeichnung a_x (synthetisch, wie modelle.py) mal 1,5, Rayleigh alpha = 0,3, beta = 0,002, dt = 0,01 s
#   e) P = 5 kN am Kopf mal sin(2 pi t / 0,5) für 3 Perioden, modale Dämpfung 2 % und 4 %, Normierung größte
#      Verschiebung = 1
#   f) wie d mit statischem Ausgangszustand (Streckenlast und Kopflast), Hüllkurven an Stellen im Stab
#   g) wie d, Zustand zu den Zeitpunkten 1,54 s und 3,0 s (Grafik des Zeitverlaufs)
# Aufruf: python3 t28_nachrechnung.py
import math

EI = 48000.0


def rk4_system(M, C, K, p_gitter, dt, u0, v0, n_unter=200):
    """M u'' + C u' + K u = p(t), p linear zwischen den Gitterpunkten; Rückgabe u an den Gitterpunkten"""
    n = len(u0)
    Minv = inv(M)
    u, v = list(u0), list(v0)
    erg = [list(u)]
    h = dt / n_unter

    def a(uu, vv, pp):
        r = [pp[i] - sum(C[i][j] * vv[j] + K[i][j] * uu[j] for j in range(n)) for i in range(n)]
        return [sum(Minv[i][j] * r[j] for j in range(n)) for i in range(n)]

    for k in range(len(p_gitter) - 1):
        p0, p1 = p_gitter[k], p_gitter[k + 1]
        p = lambda s: [p0[i] + (p1[i] - p0[i]) * s / dt for i in range(n)]
        s = 0.0
        for _ in range(n_unter):
            k1u, k1v = v, a(u, v, p(s))
            u2 = [u[i] + h / 2 * k1u[i] for i in range(n)]; v2 = [v[i] + h / 2 * k1v[i] for i in range(n)]
            k2u, k2v = v2, a(u2, v2, p(s + h / 2))
            u3 = [u[i] + h / 2 * k2u[i] for i in range(n)]; v3 = [v[i] + h / 2 * k2v[i] for i in range(n)]
            k3u, k3v = v3, a(u3, v3, p(s + h / 2))
            u4 = [u[i] + h * k3u[i] for i in range(n)]; v4 = [v[i] + h * k3v[i] for i in range(n)]
            k4u, k4v = v4, a(u4, v4, p(s + h))
            u = [u[i] + h / 6 * (k1u[i] + 2 * k2u[i] + 2 * k3u[i] + k4u[i]) for i in range(n)]
            v = [v[i] + h / 6 * (k1v[i] + 2 * k2v[i] + 2 * k3v[i] + k4v[i]) for i in range(n)]
            s += h
        erg.append(list(u))
    return erg


def inv(A):
    n = len(A)
    if n == 1:
        return [[1.0 / A[0][0]]]
    det = A[0][0] * A[1][1] - A[0][1] * A[1][0]
    return [[A[1][1] / det, -A[0][1] / det], [-A[1][0] / det, A[0][0] / det]]


def eigen2(K, M):
    """K phi = w² M phi für 2x2 mit diagonalem M"""
    a = M[0][0] * M[1][1]
    b = -(K[0][0] * M[1][1] + K[1][1] * M[0][0])
    c = K[0][0] * K[1][1] - K[0][1] * K[1][0]
    l = sorted([(-b - math.sqrt(b * b - 4 * a * c)) / (2 * a), (-b + math.sqrt(b * b - 4 * a * c)) / (2 * a)])
    phis = []
    for lam in l:
        phi = [-K[0][1], K[0][0] - lam * M[0][0]]
        phis.append(phi)
    return [math.sqrt(x) for x in l], phis


def extrem(t, w):
    imax = max(range(len(w)), key=lambda i: w[i]); imin = min(range(len(w)), key=lambda i: w[i])
    return (w[imax], t[imax]), (w[imin], t[imin])


def ausgabe(name, t, u_mm, extra=None, k=1):
    print(name)
    for i in range(0, len(t), k):
        print(f'  t = {t[i]:6.3f}  u = {u_mm[i]:10.4f}' + (f'  {extra[i]:10.4f}' if extra else ''))
    (mx, tmx), (mn, tmn) = extrem(t, u_mm)
    print(f'  max {mx:.4f} bei {tmx:.3f}, min {mn:.4f} bei {tmn:.3f}')


# ---------------------------------------------------------------- Einmassenschwinger
k, m = 3 * EI / 4.0 ** 3, 10.0
w = math.sqrt(k / m)
print(f'Einmassenschwinger: k = {k}, omega = {w}, f = {w / 2 / math.pi:.4f} Hz')

xi = 0.05; wd = w * math.sqrt(1 - xi * xi); ust = 10.0 / k
t = [0.01 * i for i in range(101)]
u = [1000 * ust * (1 - math.exp(-xi * w * x) * (math.cos(wd * x) + xi / math.sqrt(1 - xi * xi) * math.sin(wd * x))) for x in t]
ausgabe('t28a Sprunglast', t, u, [k * x for x in u], 5)

xi = 0.02; wd = w * math.sqrt(1 - xi * xi)
u = [10.0 * math.exp(-xi * w * x) * (math.cos(wd * x) + xi / math.sqrt(1 - xi * xi) * math.sin(wd * x)) for x in t]
ausgabe('t28b Ausschwingen', t, u, [k * x for x in u], 5)

xi = 0.05; dt = 0.005
t = [dt * i for i in range(201)]
ag = [2.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
u = rk4_system([[m]], [[2 * xi * w * m]], [[k]], [[-m * a] for a in ag], dt, [0.0], [0.0])
ausgabe('t28c Halbsinus (Bodenbeschleunigung in z)', t, [1000 * x[0] for x in u], [1000 * k * x[0] for x in u], 10)

# ---------------------------------------------------------------- Stütze mit zwei Massen
x = [3.0, 6.0]
d = [[x[min(i, j)] ** 2 * (3 * x[max(i, j)] - x[min(i, j)]) / (6 * EI) for j in range(2)] for i in range(2)]
K = inv(d)
M = [[20.0, 0.0], [0.0, 10.0]]
om, phis = eigen2(K, M)
print('\nStütze: omega =', om, 'f =', [o / 2 / math.pi for o in om])
for n, phi in enumerate(phis):
    s = max(phi, key=abs)
    pm = [p / s for p in phi]                                   # größte Verschiebung = +1
    mn = sum(M[i][i] * pm[i] ** 2 for i in range(2))
    L = sum(M[i][i] * pm[i] for i in range(2))
    pmm = [p / math.sqrt(mn) for p in pm]                       # m_n = 1
    Lm = sum(M[i][i] * pmm[i] for i in range(2))
    print(f'  Eigenform {n + 1}: max=1: phi = {pm}, m_n = {mn:.4f}, Gamma = {L / mn:.4f}; m=1: phi = {pmm}, Gamma = {Lm:.4f}, '
          f'M* = {L * L / mn:.4f} t = {L * L / mn / 30 * 100:.3f} %')


def akz():
    tt = [round(0.01 * i, 2) for i in range(201)]
    return tt, [round((3.0 * math.sin(2 * math.pi * 1.3 * s) + 2.0 * math.sin(2 * math.pi * 3.1 * s + 0.5)) * math.sin(math.pi * s / 2.0), 6) for s in tt]


dt = 0.01
t = [round(dt * i, 2) for i in range(401)]
ta, aa = akz()
ag = [1.5 * aa[i] if i < len(aa) else 0.0 for i in range(len(t))]
C = [[0.3 * M[i][j] + 0.002 * K[i][j] for j in range(2)] for i in range(2)]
u = rk4_system(M, C, K, [[-M[0][0] * a, -M[1][1] * a] for a in ag], dt, [0.0, 0.0], [0.0, 0.0])
F = [[K[0][0] * q[0] + K[0][1] * q[1], K[1][0] * q[0] + K[1][1] * q[1]] for q in u]
ausgabe('t28d Aufzeichnung, Kopf u [mm], Summe der elastischen Kräfte [kN]', t, [1000 * q[1] for q in u], [f[0] + f[1] for f in F], 20)
Mb = [x[0] * f[0] + x[1] * f[1] for f in F]
(mx, tmx), (mn, tmn) = extrem(t, Mb)
print(f'  Fußmoment sum F_i x_i: max {mx:.3f} bei {tmx:.3f}, min {mn:.3f} bei {tmn:.3f}')
(mx, tmx), (mn, tmn) = extrem(t, [1000 * q[0] for q in u])
print(f'  Mitte u: max {mx:.4f} bei {tmx:.3f}, min {mn:.4f} bei {tmn:.3f}')

# g) wie d, Zustand zu einzelnen Zeitpunkten (Grafik): Verschiebungen, Fußmoment, Querkräfte der beiden Stäbe
for ti in (1.54, 3.0):
    i = round(ti / dt); q = u[i]
    F = [K[0][0] * q[0] + K[0][1] * q[1], K[1][0] * q[0] + K[1][1] * q[1]]
    print(f't28g t = {ti}: u Mitte {1000 * q[0]:.4f} mm, u Kopf {1000 * q[1]:.4f} mm, Fußmoment sum F_i x_i '
          f'{x[0] * F[0] + x[1] * F[1]:.4f} kNm, Moment Mitte F_2 * 3 = {3 * F[1]:.4f} kNm, '
          f'Querkraft unten {F[0] + F[1]:.4f} kN, oben {F[1]:.4f} kN')

# f) wie d, dazu statischer Ausgangszustand Kombination 1 = 1,0 Lf 1 + 0,5 Lf 2: q = 2 kN/m in x über die ganze Höhe,
#    P = 0,5 * 10 = 5 kN am Kopf (Pz = 100 kN ändert in Th. I. O. die waagerechte Schwingung nicht).
#    Schnitt in Höhe s: M = -(q (L - s)² / 2 + P (L - s)) - sum_{x_i > s} F_i(t) (x_i - s), V = q (L - s) + P + sum F_i
#    (Vorzeichen wie die App: Stabanfang unten). Hüllkurve = max/min über t an festen Stellen s.
qf, Pf, L = 2.0, 5.0, 6.0
w_stat = lambda s: qf * s * s * (6 * L * L - 4 * L * s + s * s) / (24 * EI) + Pf * s * s * (3 * L - s) / (6 * EI)
print(f'\nt28f statisch: u Mitte {1000 * w_stat(3.0):.4f} mm, u Kopf {1000 * w_stat(6.0):.4f} mm, Fußmoment '
      f'{-(qf * L * L / 2 + Pf * L):.4f} kNm')
Fd = [[K[0][0] * q[0] + K[0][1] * q[1], K[1][0] * q[0] + K[1][1] * q[1]] for q in u]
def schnitt(s, Fi):
    M = -(qf * (L - s) ** 2 / 2 + Pf * (L - s)) - sum(Fi[i] * (x[i] - s) for i in range(2) if x[i] > s)
    V = qf * (L - s) + Pf + sum(Fi[i] for i in range(2) if x[i] > s)
    return M, V
for s_ in (0.0, 1.5, 3.0, 4.5):
    Ms = [schnitt(s_, F)[0] for F in Fd]; Vs = [schnitt(s_, F)[1] for F in Fd]
    (mx, tmx), (mn, tmn) = extrem(t, Ms); (vx, tvx), (vn, tvn) = extrem(t, Vs)
    print(f't28f Hülle s = {s_}: max M {mx:.4f} (t {tmx:.2f}), min M {mn:.4f} (t {tmn:.2f}), max V {vx:.4f}, min V {vn:.4f}')
i = 154
print(f't28f t = 1.54: u Kopf {1000 * (u[i][1] + w_stat(6.0)):.4f} mm, Fußmoment {schnitt(0.0, Fd[i])[0]:.4f} kNm')

# e) Kraft am Kopf, modale Dämpfung 2 % / 4 %: C = sum 2 xi w / m_n (M phi)(M phi)^T
xis = [0.02, 0.04]
C = [[0.0, 0.0], [0.0, 0.0]]
for n, phi in enumerate(phis):
    mn = sum(M[i][i] * phi[i] ** 2 for i in range(2))
    Mp = [M[i][i] * phi[i] for i in range(2)]
    for i in range(2):
        for j in range(2):
            C[i][j] += 2 * xis[n] * om[n] / mn * Mp[i] * Mp[j]
t = [round(dt * i, 2) for i in range(301)]
f = [math.sin(2 * math.pi * s / 0.5) if s <= 1.5 + 1e-12 else 0.0 for s in t]
u = rk4_system(M, C, K, [[0.0, 5.0 * fi] for fi in f], dt, [0.0, 0.0], [0.0, 0.0])
F = [[K[0][0] * q[0] + K[0][1] * q[1], K[1][0] * q[0] + K[1][1] * q[1]] for q in u]
ausgabe('t28e Kraft am Kopf, Kopf u [mm], Summe der elastischen Kräfte [kN]', t, [1000 * q[1] for q in u],
        [F[i][0] + F[i][1] for i in range(len(t))], 20)
