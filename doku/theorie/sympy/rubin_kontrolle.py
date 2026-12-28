# Kontrollrechnung mit der exakten Lösung der Biegedifferentialgleichung nach Rubin (Handbuch 11.6): Funktionen b_j,
# Übertragungsmatrix und Lastspalten für konstantes EI, GA_s, N, k0 und k1. Die Formeln stammen aus dem Excel-Programm
# Rubeam V2.11 (D. Rothe, T. Schmidt). Vergleich mit den Elementmatrizen des Handbuchs (Timoshenko-Stab in d2beam).
# Einheiten kN, m. Zustandsvektor z = (w, beta, M, T): beta = Querschnittsdrehung (beta = w' ohne Schub), T = Transversalkraft.
import numpy as np
from math import factorial, sqrt, tan


# ----------------------------------------------------------------------------------------------------------------------
def b_funktionen(x, n, K1, K2):
    """b_0 … b_n an der Stelle x: die vier höchsten aus der Reihe, die übrigen mit der Rekursion"""
    b = np.zeros(n + 1)
    for j in range(n, -1, -1):
        a = x ** j / factorial(j)
        if j <= n - 4:
            b[j] = a + K1 * b[j + 2] + K2 * b[j + 4]
        else:
            alpha_vor, alpha = 0.0, 1.0
            summe = a
            glied = a
            t = 0
            while t < 500:
                t += 1
                alpha_vor, alpha = alpha, K1 * alpha + K2 * alpha_vor
                glied = glied * x * x / ((j + 2 * t - 1) * (j + 2 * t))
                summe += alpha * glied
                if abs(glied) <= 1.0e-19 * abs(summe):
                    break
            b[j] = summe
    return b


class Stab:
    """Stab mit konstanten Werten, N als Zug positiv, GAs = None: schubstarr"""

    def __init__(self, EI, N=0.0, GAs=None, k0=0.0, k1=0.0):
        self.mue = 1.0 / EI
        self.nue = 0.0
        if GAs is not None:
            self.nue = 1.0 / GAs
        self.k0 = k0
        self.D = -N - k1
        self.gamma = 1.0 / (1.0 - self.D * self.nue)
        self.K1 = self.gamma * (k0 * self.nue - self.D * self.mue)
        self.K2 = -self.gamma * k0 * self.mue

    def uebertragung(self, x):
        """z(x) = U(x) · z(0)"""
        b = b_funktionen(x, 3, self.K1, self.K2)
        g, D, mue, nue, k0 = self.gamma, self.D, self.mue, self.nue, self.k0
        u11 = b[0] + g * D * mue * b[2]
        u12 = g * b[1]
        u13 = -g * mue * b[2]
        u14 = -g * (mue * b[3] - nue * b[1])
        u21 = -g * k0 * mue * b[3]
        u22 = b[0] - g * k0 * nue * b[2]
        u23 = -mue * (b[1] - g * k0 * nue * b[3])
        u31 = g * k0 * b[2]
        u32 = g * (D * b[1] + k0 * b[3])
        u41 = k0 * (b[1] + g * D * mue * b[3])
        return np.array([[u11, u12, u13, u14], [u21, u22, u23, u13], [u31, u32, u22, u12], [u41, u31, u21, u11]])

    def gleichlast(self, x, q):
        """Lastspalte der Gleichlast q ab x = 0"""
        b = b_funktionen(x, 4, self.K1, self.K2)
        g, D, mue, nue = self.gamma, self.D, self.mue, self.nue
        return q * np.array([g * (mue * b[4] - nue * b[2]), g * mue * b[3], -g * b[2], -(b[1] + g * D * mue * b[3])])


# ----------------------------------------------------------------------------------------------------------------------
def element(EI, L, N, GAs, k0, k1):
    """Elementmatrix nach dem Handbuch (4.1, 10.2, 11.2), Freiheitsgrade w_a, phi_a, w_e, phi_e mit phi = -beta"""
    eta = 0.0
    if GAs is not None:
        eta = EI / GAs
    psi = L ** 2 / (L ** 2 + 12.0 * eta)
    p2 = psi ** 2
    k_biege = EI * psi / L ** 3 * np.array([
        [12.0, -6.0 * L, -12.0, -6.0 * L],
        [-6.0 * L, 4.0 * L ** 2 + 12.0 * eta, 6.0 * L, 2.0 * L ** 2 - 12.0 * eta],
        [-12.0, 6.0 * L, 12.0, 6.0 * L],
        [-6.0 * L, 2.0 * L ** 2 - 12.0 * eta, 6.0 * L, 4.0 * L ** 2 + 12.0 * eta]])
    k_sigma = 1.0 / (60.0 * L) * np.array([
        [60.0 + 12.0 * p2, -6.0 * p2 * L, -(60.0 + 12.0 * p2), -6.0 * p2 * L],
        [-6.0 * p2 * L, (5.0 + 3.0 * p2) * L ** 2, 6.0 * p2 * L, (3.0 * p2 - 5.0) * L ** 2],
        [-(60.0 + 12.0 * p2), 6.0 * p2 * L, 60.0 + 12.0 * p2, 6.0 * p2 * L],
        [-6.0 * p2 * L, (3.0 * p2 - 5.0) * L ** 2, 6.0 * p2 * L, (5.0 + 3.0 * p2) * L ** 2]])
    k11 = p2 * (13.0 * L ** 4 + 294.0 * eta * L ** 2 + 1680.0 * eta ** 2) / (35.0 * L ** 3)
    k12 = -p2 * (11.0 * L ** 4 + 231.0 * eta * L ** 2 + 1260.0 * eta ** 2) / (210.0 * L ** 2)
    k13 = p2 * (9.0 * L ** 4 + 252.0 * eta * L ** 2 + 1680.0 * eta ** 2) / (70.0 * L ** 3)
    k14 = p2 * (13.0 * L ** 4 + 378.0 * eta * L ** 2 + 2520.0 * eta ** 2) / (420.0 * L ** 2)
    k22 = p2 * (L ** 4 + 21.0 * eta * L ** 2 + 126.0 * eta ** 2) / (105.0 * L)
    k24 = -p2 * (L ** 4 + 28.0 * eta * L ** 2 + 168.0 * eta ** 2) / (140.0 * L)
    k_bettung = k0 * np.array([[k11, k12, k13, k14], [k12, k22, -k14, k24], [k13, -k14, k11, -k12], [k14, k24, -k12, k22]])
    return k_biege + k_bettung + (N + k1) * k_sigma


def fe(EI, L, n, N, GAs, k0, k1, q, H, fest):
    """n gleiche Elemente, Gleichlast q, Einzellast H am Ende; fest = gehaltene Freiheitsgrade. Rückgabe w, M an den Knoten"""
    le = L / n
    ke = element(EI, le, N, GAs, k0, k1)
    last = q * np.array([le / 2.0, -le ** 2 / 12.0, le / 2.0, le ** 2 / 12.0])
    K = np.zeros((2 * n + 2, 2 * n + 2))
    R = np.zeros(2 * n + 2)
    for e in range(n):
        i = 2 * e
        K[i:i + 4, i:i + 4] += ke
        R[i:i + 4] += last
    R[2 * n] += H
    frei = [i for i in range(2 * n + 2) if i not in fest]
    d = np.zeros(2 * n + 2)
    d[frei] = np.linalg.solve(K[np.ix_(frei, frei)], R[frei])
    M = np.zeros(n + 1)
    for e in range(n):
        f = ke @ d[2 * e:2 * e + 4] - last
        M[e] = -f[1]
        M[e + 1] = f[3]
    return d[0::2], M


def prozent(wert, exakt):
    return 100.0 * (wert - exakt) / exakt


# ----------------------------------------------------------------------------------------------------------------------
print('1. Übertragungsmatrix: U(9) = U(5) · U(4), größte bezogene Abweichung')
for text, werte in (('Druck', dict(N=-1096.0)), ('Zug', dict(N=1096.0)), ('N = 0', dict()),
                    ('Druck, Schub, Bettung k0 und k1', dict(N=-1096.0, GAs=5.0e4, k0=3000.0, k1=500.0))):
    s = Stab(48000.0, **werte)
    U = s.uebertragung(9.0)
    abweichung = np.max(np.abs(s.uebertragung(5.0) @ s.uebertragung(4.0) - U) / (1.0 + np.abs(U)))
    print(f'   {text}: {abweichung:.1e}')

print('2. Kragstütze aus 15.7: L = 9 m, EI = 48000 kNm², H = 1 kN, P = 1096 kN, schubstarr')
EI, L, H, P = 48000.0, 9.0, 1.0, 1096.0
k = sqrt(P / EI)
w_formel = H / P * (tan(k * L) / k - L)
U = Stab(EI, N=-P).uebertragung(L)
# Fuß w = beta = 0, Kopf M = 0 und T = H
M0, T0 = np.linalg.solve(U[2:, 2:], [0.0, H])
w_rubin = U[0, 2] * M0 + U[0, 3] * T0
print(f'   geschlossene Lösung w = {1000 * w_formel:.4f} mm, Rubin w = {1000 * w_rubin:.4f} mm, M = {M0:.4f} kNm')
for n in (1, 2, 4, 8):
    w, M = fe(EI, L, n, -P, None, 0.0, 0.0, 0.0, H, (0, 1))
    print(f'   {n} Elemente: w = {1000 * w[-1]:.4f} mm ({prozent(w[-1], w_rubin):+.3f} %), M = {M[0]:.4f} kNm ({prozent(M[0], M0):+.3f} %)')

print('3. Einfeldträger: L = 6 m, EI = 48000 kNm², GA_s = 1,154e6 kN, k0 = 5000 kN/m², k1 = 500 kN, N = -4000 kN, q = 20 kN/m')
L, N, k0, k1, q = 6.0, -4000.0, 5000.0, 500.0, 20.0
GAs = 3.0e7 / 2.6 * 0.12 * 5.0 / 6.0
s = Stab(EI, N=N, GAs=GAs, k0=k0, k1=k1)
U = s.uebertragung(L)
zq = s.gleichlast(L, q)
# links w = M = 0, rechts w = M = 0
beta0, T0 = np.linalg.solve(U[np.ix_([0, 2], [1, 3])], -zq[[0, 2]])
z = s.uebertragung(L / 2.0) @ np.array([0.0, beta0, 0.0, T0]) + s.gleichlast(L / 2.0, q)
print(f'   Rubin: Feldmitte w = {1000 * z[0]:.4f} mm, M = {z[2]:.4f} kNm')
for n in (2, 4, 8, 16):
    w, M = fe(EI, L, n, N, GAs, k0, k1, q, 0.0, (0, 2 * n))
    m = n // 2
    print(f'   {n} Elemente: w = {1000 * w[m]:.4f} mm ({prozent(w[m], z[0]):+.3f} %), M = {M[m]:.4f} kNm ({prozent(M[m], z[2]):+.3f} %)')
