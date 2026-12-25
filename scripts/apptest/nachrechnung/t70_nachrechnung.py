# Sollwerte für t70 (Zeitintegration, Stufe 5: P-Δ mit N(t) und starre Lager mit Ausfall).
#
# Unabhängig vom App-Code: wenige Freiheitsgrade, Runge-Kutta 4. Ordnung mit kleinem Schritt.
#   a) Kragstütze L = 4 m, EI = 48000, Kopfmasse 10 t, P = 1000 kN, P-Δ: k = 3 EI/L³ - P/L = 2000 kN/m, u = 10 cos ωt
#   b) dieselbe Stütze mit P = 200 kN, dazu senkrechte Bodenbeschleunigung a_gz = 40 sin(2 ω t): N(t) = -(P + k_z w) aus der
#      Längsschwingung, nur Druck zählt; Ausschwingen aus u = 10 mm. b2: Ausgangszustand mit H = 5 kN am Kopf (u_s nach
#      Th. I. O.), gerechnet wird die Änderung gegenüber diesem Zustand
#   c) Fließgelenk am Fuß wie t61e (M_y = 40 kNm, c = 1e5), P = 200 kN, hier ohne Dämpfung
#   d) Zweigelenkrahmen L = 4 m, H = 4 m, beide Fußpunkte können abheben, Kopfmassen 10 t, ständige Last 100 kN je Knoten,
#      Halbsinus 5 m/s², 0,2 s in x. Massen nur an den Kopfknoten, die Füße und Verdrehungen folgen dem Gleichgewicht.
#      d2: mit P-Δ und N(t) in allen drei Stäben
# Aufruf: python3 t70_nachrechnung.py
import math

EI, EA, L, m = 48000.0, 3.6e6, 4.0, 10.0


def rk4(rate, y, t, h):
    k1 = rate(t, y)
    k2 = rate(t + h / 2, [a + h / 2 * b for a, b in zip(y, k1)])
    k3 = rate(t + h / 2, [a + h / 2 * b for a, b in zip(y, k2)])
    k4 = rate(t + h, [a + h * b for a, b in zip(y, k3)])
    return [a + h / 6 * (p + 2 * q + 2 * r + s) for a, p, q, r, s in zip(y, k1, k2, k3, k4)]


# ---------------------------------------------------------------- a)
w_a = math.sqrt(2000.0 / m)
print(f't70a: ω = {w_a:.5f}, u(0,5) = {10 * math.cos(w_a * 0.5):.4f}, u(1) = {10 * math.cos(w_a):.4f} mm')

# ---------------------------------------------------------------- b)
k0, kz = 3 * EI / L ** 3, EA / L


def b(P, amp, H, u0, name, dauer=2.0, nur_konstant=False, h=2.0e-5):
    om = math.sqrt((k0 - P / L) / m)
    us = H / k0

    def N(w):
        if nur_konstant:
            return -P
        return min(-P - kz * w, 0.0)

    def rate(t, y):
        u, v, w, vw = y
        ag = amp * math.sin(2 * om * t)
        R = k0 * u + (N(w) * (us + u) + P * us) / L       # Zustand us ist im Gleichgewicht (Th. I. O.)
        return (v, -R / m, vw, -ag - kz * w / m)

    y = [u0, 0.0, 0.0, 0.0]
    n = round(dauer / h)
    print(f'{name}: 2ω = {2 * om:.6f} rad/s, T_Boden = {math.pi / om:.8f} s')
    Nmin, Nmax, umax, umin = 0.0, -1e9, 0.0, 0.0
    for i in range(n + 1):
        t = i * h
        Nmin, Nmax = min(Nmin, -P - kz * y[2]), max(Nmax, -P - kz * y[2])
        umax, umin = max(umax, y[0] + us), min(umin, y[0] + us)
        if i % round(0.25 / h) == 0:
            Q = k0 * y[0] + H + (N(y[2]) * (us + y[0]) + P * us) / L
            MF = (k0 * y[0] + H) * L
            print(f'  t = {t:.2f}: u = {1000 * (y[0] + us):.4f} mm, N = {-P - kz * y[2]:.3f} kN, Querkraft {Q:.4f} kN, |M_Fuß| {MF:.4f} kNm')
        y = rk4(rate, y, t, h)
    print(f'  max u {1000 * umax:.4f}, min u {1000 * umin:.4f}, N von {Nmin:.2f} bis {Nmax:.2f}')


b(200.0, 40.0, 0.0, 0.010, 't70b N(t)')
b(200.0, 40.0, 0.0, 0.010, 't70b mit konstantem N zum Vergleich', nur_konstant=True)
b(200.0, 40.0, 5.0, 0.010, 't70b2 mit Ausgangszustand H = 5 kN')

# ---------------------------------------------------------------- c)
c_f, My, P = 1.0e5, 40.0, 200.0
k = 1.0 / (L ** 3 / (3 * EI) + L * L / c_f)


def c(name):
    h, u, v, up = 1.0e-5, 0.0, 0.0, 0.0
    ex = [0.0, 0.0]
    print(name)
    for i in range(200001):
        t = i * h
        if i % 25000 == 0:
            print(f'  t = {t:.2f}: u = {1000 * u:.4f} mm, M = {L * k * (u - up):.4f} kNm')

        def rate(t, y):
            V = max(-My / L, min(My / L, k * (y[0] - up)))
            ag = 3.0 * math.sin(math.pi * t / 0.2) if t <= 0.2 else 0.0
            return (y[1], -ag - (V - P / L * y[0]) / m)
        u, v = rk4(rate, [u, v], t, h)
        if k * (u - up) > My / L: up = u - My / L / k
        if k * (u - up) < -My / L: up = u + My / L / k
        ex = [max(ex[0], u), min(ex[1], u)]
    print(f'  max {1000 * ex[0]:.4f}, min {1000 * ex[1]:.4f} mm, plastisch {1000 * up:.4f} mm')


c('t70c Fließgelenk, P-Δ, ξ = 0')


# ---------------------------------------------------------------- d)
def loesen(A, b):
    n = len(b)
    A = [z[:] + [x] for z, x in zip(A, b)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(A[r][i]))
        A[i], A[p] = A[p], A[i]
        for r in range(i + 1, n):
            f = A[r][i] / A[i][i]
            for s in range(i, n + 1): A[r][s] -= f * A[i][s]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (A[i][n] - sum(A[i][j] * x[j] for j in range(i + 1, n))) / A[i][i]
    return x


def stab_k(xa, za, xe, ze):
    """globale Steifigkeit [u, w, φ]a, [u, w, φ]e; x nach rechts, z nach unten, φ gegen den Uhrzeigersinn (w' = -φ)"""
    l = math.hypot(xe - xa, ze - za); co, si = (xe - xa) / l, (ze - za) / l
    a, b, c, d = EA / l, 12 * EI / l ** 3, 6 * EI / l ** 2, 4 * EI / l
    kl = [[a, 0, 0, -a, 0, 0], [0, b, -c, 0, -b, -c], [0, -c, d, 0, c, d / 2], [-a, 0, 0, a, 0, 0], [0, -b, c, 0, b, c],
          [0, -c, d / 2, 0, c, d]]
    T = [[co, si, 0, 0, 0, 0], [-si, co, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, co, si, 0], [0, 0, 0, -si, co, 0], [0, 0, 0, 0, 0, 1]]
    h = [[sum(kl[i][k] * T[k][j] for k in range(6)) for j in range(6)] for i in range(6)]
    return [[sum(T[k][i] * h[k][j] for k in range(6)) for j in range(6)] for i in range(6)], l, co, si


# Knoten 1 (0,0) Fuß, 2 (0,-4), 3 (4,-4), 4 (4,0) Fuß; Freiheitsgrade 3 je Knoten
XZ = [(0, 0), (0, -4), (4, -4), (4, 0)]
ST = [(0, 1), (1, 2), (3, 2)]
K = [[0.0] * 12 for _ in range(12)]
S = []
for a, e in ST:
    ke, l, co, si = stab_k(*XZ[a], *XZ[e])
    lm = [3 * a, 3 * a + 1, 3 * a + 2, 3 * e, 3 * e + 1, 3 * e + 2]
    S.append((lm, l, co, si))
    for i in range(6):
        for j in range(6): K[lm[i]][lm[j]] += ke[i][j]
KOPF = [3, 4, 6, 7]                     # u, w der Knoten 2 und 3 (mit Masse)
G0 = 100.0                              # ständige Last je Kopfknoten


# Kondensation einmal je Kontaktzustand: Kräfte an den Kopf-FG und Fußverschiebungen linear in den Kopfverschiebungen
KOND = {}
for z1 in (True, False):
    for z4 in (True, False):
        innen = [2, 5, 8, 11] + ([] if z1 else [1]) + ([] if z4 else [10])
        A = [[K[i][j] for j in innen] for i in innen]
        sp = []
        for kf in KOPF:
            x = loesen(A, [-K[i][kf] for i in innen])
            v = [0.0] * 12
            v[kf] = 1.0
            for i, w in zip(innen, x): v[i] = w
            sp.append(v)
        KOND[(z1, z4)] = sp


def rahmen_zustand(kopf):
    """alle Verschiebungen (gesamt, mit ständiger Last) zu den Kopfverschiebungen, Füße mit einseitigem Kontakt"""
    for zu, sp in KOND.items():
        d = [sum(sp[j][i] * kopf[j] for j in range(4)) for i in range(12)]
        ok = True
        A1 = sum(K[1][j] * d[j] for j in range(12)); A4 = sum(K[10][j] * d[j] for j in range(12))
        # Lagerkraft auf den Stab: Druck heißt nach oben (negativ in z)
        if zu[0] and A1 > 1e-9: ok = False
        if zu[1] and A4 > 1e-9: ok = False
        if not zu[0] and d[1] > 1e-15: ok = False
        if not zu[1] and d[10] > 1e-15: ok = False
        if ok: return d, A1, A4, zu
    raise RuntimeError('kein Kontaktzustand')


def achse(d, i):
    lm, l, co, si = S[i]
    return EA / l * (co * (d[lm[3]] - d[lm[0]]) + si * (d[lm[4]] - d[lm[1]]))


def pdelta(d, Nl):
    p = [0.0] * 12
    for (lm, l, co, si), N in zip(S, Nl):
        q = N / l * (-si * (d[lm[3]] - d[lm[0]]) + co * (d[lm[4]] - d[lm[1]]))
        p[lm[3]] += -si * q; p[lm[4]] += co * q; p[lm[0]] -= -si * q; p[lm[1]] -= co * q
    return p


def rahmen(name, amp, td, mit_pd, h=2.0e-5, dauer=0.6):
    # ständige Last: beide Füße im Kontakt, symmetrisch
    sp = KOND[(True, True)]
    Kk = [[sum(K[KOPF[i]][r] * sp[j][r] for r in range(12)) for j in range(4)] for i in range(4)]
    ks = loesen(Kk, [0.0, G0, 0.0, G0])
    ds = rahmen_zustand(ks)[0]
    Ns = [min(achse(ds, i), 0.0) for i in range(3)]
    ps = pdelta(ds, Ns)
    y = ks + [0.0] * 4

    def rate(t, y):
        d = rahmen_zustand(y[:4])[0]
        F = [-sum(K[i][j] * d[j] for j in range(12)) for i in KOPF]
        if mit_pd:
            pp = pdelta(d, [min(achse(d, i), 0.0) for i in range(3)])
            F = [f - pp[i] + ps[i] for f, i in zip(F, KOPF)]
        ag = amp * math.sin(math.pi * t / td) if t <= td else 0.0
        F[1] += G0; F[3] += G0; F[0] -= m * ag; F[2] -= m * ag
        return list(y[4:]) + [f / m for f in F]

    print(name)
    ex = dict(u=[0, 0], w1=[0, 0], w4=[0, 0], A1=[0, 0], A4=[0, 0])
    zeiten = []
    alt = (True, True)
    for i in range(round(dauer / h) + 1):
        t = i * h
        d, A1, A4, zu = rahmen_zustand(y[:4])
        for n, w in (('u', d[3]), ('w1', d[1]), ('w4', d[10]), ('A1', A1), ('A4', A4)): ex[n] = [max(ex[n][0], w), min(ex[n][1], w)]
        if zu != alt:
            zeiten.append((round(t, 4), zu)); alt = zu
        if i % round(0.05 / h) == 0:
            print(f'  t = {t:.2f}: u2 = {1000 * d[3]:.4f}, w1 = {1000 * d[1]:.4f}, w4 = {1000 * d[10]:.4f} mm, A1 = {A1:.3f}, A4 = {A4:.3f} kN')
        y = rk4(rate, y, t, h)
    print('  Extremwerte (max, min):', {n: [round(1000 * w if n[0] != 'A' else w, 4) for w in v] for n, v in ex.items()})
    print('  Kontaktwechsel:', zeiten[:14], len(zeiten))


if __name__ == '__main__':
    rahmen('t70d Rahmen hebt ab', 5.0, 0.2, False)
    rahmen('t70d2 mit P-Δ, N(t)', 5.0, 0.2, True)

# ---------------------------------------------------------------- d3)
# Rahmen mit Stabmasse (Wichte 25: 0,3 t/m, konsistent, Biegung kubisch) und Fundamenten 1 t, je 10 kN: alle 12 Freiheitsgrade mit
# Masse, geschlossene Lager sind feste Bindungen. Beim Aufsetzen verschwindet die Geschwindigkeit des Fußes (plastischer Stoß), ein
# Lager öffnet, wenn seine Kraft Zug würde. Braucht numpy.


def rahmen_mit_masse(amp=5.0, td=0.2, h=1.0e-5, dauer=0.6):
    import numpy as np
    mue = 25 * 0.12 / 10
    Kn = np.array(K)
    Mn = np.zeros((12, 12))
    for lm, l, co, si in S:
        b_ = mue * l / 420
        ml = np.zeros((6, 6))
        for i, j, w in ((0, 0, 140), (3, 3, 140), (0, 3, 70), (1, 1, 156), (4, 4, 156), (1, 4, 54), (1, 2, -22 * l), (4, 5, 22 * l),
                        (1, 5, 13 * l), (2, 4, -13 * l), (2, 2, 4 * l * l), (5, 5, 4 * l * l), (2, 5, -3 * l * l)):
            ml[i, j] = ml[j, i] = b_ * w
        T = np.zeros((6, 6))
        for o in (0, 3): T[o, o], T[o, o + 1], T[o + 1, o], T[o + 1, o + 1], T[o + 2, o + 2] = co, si, -si, co, 1
        Mn[np.ix_(lm, lm)] += T.T @ ml @ T
    for kn, w in ((0, 1.0), (1, 10.0), (2, 10.0), (3, 1.0)):
        Mn[3 * kn, 3 * kn] += w; Mn[3 * kn + 1, 3 * kn + 1] += w
    P = np.zeros(12); P[[1, 10]] = 10.0; P[[4, 7]] = G0
    P[[1, 4, 7, 10]] += 25 * 0.12 * 4.0 / 2       # Eigengewicht der Stützen und des Riegels (3 kN/m)
    P[[4, 7]] += 6.0; P[5] -= 4.0; P[8] += 4.0
    r = np.zeros(12); r[[0, 3, 6, 9]] = 1.0
    Mr = Mn @ r
    fest_x = [0, 9]
    daten = {}

    def system(zu):
        if zu not in daten:
            frei = [i for i in range(12) if i not in fest_x and i not in zu]
            daten[zu] = (frei, np.linalg.inv(Mn[np.ix_(frei, frei)]))
        return daten[zu]

    def beschl(t, d, zu):
        frei, Mi = system(zu)
        ag = amp * math.sin(math.pi * t / td) if t <= td else 0.0
        F = P - Mr * ag - Kn @ d
        a = np.zeros(12)
        a[frei] = Mi @ F[frei]
        return a, Mn @ a - F                      # Lagerkräfte auf das Tragwerk

    zu = (1, 10)
    frei, _ = system(zu)
    d = np.zeros(12); d[frei] = np.linalg.solve(Kn[np.ix_(frei, frei)], P[frei])
    d0 = d.copy()
    v = np.zeros(12)
    verlust, ereignisse, ex = 0.0, [], [0.0, 0.0, 0.0]
    print('t70d3 Rahmen mit Stabmasse und Fundamenten')
    for i in range(round(dauer / h) + 1):
        t = i * h
        a, R = beschl(t, d, zu)
        auf = [z for z in zu if R[z] > 1e-9]      # Zug (nach unten): Lager öffnet
        if auf:
            zu = tuple(z for z in zu if z not in auf)
            ereignisse.append((round(t, 5), 'auf', auf))
            a, R = beschl(t, d, zu)
        ex = [max(ex[0], d[3]), min(ex[1], d[3]), min(ex[2], d[10])]
        if i % round(0.05 / h) == 0:
            print(f'  t = {t:.2f}: u2 = {1000 * d[3]:.4f}, w1 = {1000 * d[1]:.4f}, w4 = {1000 * d[10]:.4f} mm, '
                  f'A1 = {-R[1] if 1 in zu else 0:.3f}, A4 = {-R[10] if 10 in zu else 0:.3f} kN, Verlust {verlust:.5f} kNm')
        k1v, k1a = v, a
        k2v = v + h / 2 * k1a; k2a = beschl(t + h / 2, d + h / 2 * k1v, zu)[0]
        k3v = v + h / 2 * k2a; k3a = beschl(t + h / 2, d + h / 2 * k2v, zu)[0]
        k4v = v + h * k3a; k4a = beschl(t + h, d + h * k3v, zu)[0]
        d = d + h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); v = v + h / 6 * (k1a + 2 * k2a + 2 * k3a + k4a)
        neu = [z for z in (1, 10) if z not in zu and d[z] > 0.0]
        if neu:
            zu = tuple(sorted(zu + tuple(neu)))
            d[neu] = 0.0
            E = 0.5 * v @ Mn @ v
            frei, Mi = system(zu)
            v_neu = np.zeros(12); v_neu[frei] = Mi @ (Mn @ v)[frei]
            verlust += E - 0.5 * v_neu @ Mn @ v_neu
            v = v_neu
            ereignisse.append((round(t + h, 5), 'zu', neu))
    print(f'  max u2 {1000 * ex[0]:.4f}, min u2 {1000 * ex[1]:.4f}, min w4 {1000 * ex[2]:.4f} mm, Stoßverlust {verlust:.5f} kNm')
    print('  Ereignisse:', ereignisse[:12], len(ereignisse))


if __name__ == '__main__':
    rahmen_mit_masse()
