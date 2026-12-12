# Sollwerte für App-Test t47 (Schubbettung, Theorie-Handbuch 10.5–10.9, doku/theorie/sympy/schubbettung.py)
#
# Fundamentbalken 1,0 x 0,6 m, E = 30 000 MN/m² (EI = 540 000 kNm²), L = 10 m, frei, Einzellast P = 1000 kN in
# Feldmitte. Boden E = 20 MN/m², nu = 0,3, H = 5 m, b = 1 m, linearer Verlauf: k0 = b Es/H, k1 = b G H/3.
#   a) Boden nur unter dem Balken          b) Endfedern k_E = sqrt(k0 k1) an beiden Enden
#   c) Bodenstäbe 5/lambda, 10 Elemente, EI ≈ 0, Momentengelenk am Übergang (wie b)
#   c_steif) wie c, biegesteif angeschlossen (FE-Wert, Fehler aus dem erzwungenen gleichen w')
# Exakte Lösung der DGL EI w'''' - k1 w'' + k0 w = 0 (halber Balken, x ab Feldmitte) und FE wie in der App
# (schubstarr, 16 Elemente, Ansätze phi = -w'), daraus V am Balkenanfang und die Bodenpressung.
import numpy as np

Eb, nub, Hb, bb = 20000.0, 0.3, 5.0, 1.0
Esb = Eb * (1 - nub) / ((1 + nub) * (1 - 2 * nub))
Gb = Eb / (2 * (1 + nub))
K0 = bb * Esb / Hb
K1 = bb * Gb * Hb / 3
EI = 3.0e7 * 0.018
Lb, P = 10.0, 1000.0
lam = np.sqrt(K0 / K1)
kE = np.sqrt(K0 * K1)
print(f"k0 = {K0:.4f} kN/m², k1 = {K1:.4f} kN, 1/lambda = {1 / lam:.4f} m, 5/lambda = {5 / lam:.4f} m, kE = {kE:.4f} kN/m")


def exakt(kend):
    r = np.roots([EI, 0.0, -K1, 0.0, K0])
    a = Lb / 2

    def z(xx, ab):
        return r**ab * np.exp(r * xx)
    A = np.array([z(0, 1), -EI * z(0, 3), -EI * z(a, 2), -EI * z(a, 3) + K1 * z(a, 1) + kend * z(a, 0)])
    c = np.linalg.solve(A, np.array([0, -P / 2, 0, 0], dtype=complex))
    return lambda xx, ab=0: float(np.real(np.sum(c * r**ab * np.exp(r * xx))))


def element(le, EIe):
    kb = EIe / le**3 * np.array([[12, -6 * le, -12, -6 * le], [-6 * le, 4 * le**2, 6 * le, 2 * le**2],
                                 [-12, 6 * le, 12, 6 * le], [-6 * le, 2 * le**2, 6 * le, 4 * le**2]])
    kB = K0 * le / 420 * np.array([[156, -22 * le, 54, 13 * le], [-22 * le, 4 * le**2, -13 * le, -3 * le**2],
                                   [54, -13 * le, 156, 22 * le], [13 * le, -3 * le**2, 22 * le, 4 * le**2]])
    kT = K1 / (30 * le) * np.array([[36, -3 * le, -36, -3 * le], [-3 * le, 4 * le**2, 3 * le, -le**2],
                                    [-36, 3 * le, 36, 3 * le], [-3 * le, -le**2, 3 * le, 4 * le**2]])
    return kb + kB + kT


def fe(n=16, kend=0.0, na=0, gelenk=True, EIboden=3.0e7 * 1e-12):
    a = 5 / lam
    laengen = [a / na] * na + [Lb / n] * n + [a / na] * na if na else [Lb / n] * n
    art = ['b'] * na + ['B'] * n + ['b'] * na
    nk = len(laengen) + 1
    i0, i1 = na, na + n
    ndof = 2 * nk + (2 if na and gelenk else 0)
    K = np.zeros((ndof, ndof))
    kes, idx = [], []
    for e, (l, t) in enumerate(zip(laengen, art)):
        ke = element(l, EI if t == 'B' else EIboden)
        ix = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]
        if na and gelenk and e == i0 - 1:
            ix[3] = 2 * nk
        if na and gelenk and e == i1:
            ix[1] = 2 * nk + 1
        kes.append(ke); idx.append(ix)
        K[np.ix_(ix, ix)] += ke
    K[2 * i0, 2 * i0] += kend; K[2 * i1, 2 * i1] += kend
    R = np.zeros(ndof); im = na + n // 2; R[2 * im] = P
    d = np.linalg.solve(K, R)
    le = Lb / n
    # erstes Balkenelement (Anfang) und Element links der Last (Ende = Feldmitte)
    e1, em = i0, im - 1
    f1 = kes[e1] @ d[idx[e1]]
    fm = kes[em] @ d[idx[em]]
    d1, dm = d[idx[e1]], d[idx[em]]
    # w_h = Hermite, phi = -w': w'(0) = -phi_a; w''(le) = 6/le²(w_a - w_e) ... aus den Ansätzen
    def wpp(dd, x):
        xi = x / le
        N1 = (-6 + 12 * xi) / le**2; N2 = -(-4 + 6 * xi) / le; N3 = (6 - 12 * xi) / le**2; N4 = -(-2 + 6 * xi) / le
        return N1 * dd[0] + N2 * dd[1] + N3 * dd[2] + N4 * dd[3]
    VGL = -f1[0]
    return {'w_m': d[2 * im] * 1000, 'w_a': d[2 * i0] * 1000, 'M_m': fm[3],
            'V_a': VGL - K1 * (-d1[1]),                      # V(0) = V_G,L - k1 w'(0)
            'press_m': -(K0 * d[2 * im] - K1 * wpp(dm, le))}  # Ausgabe der App: -p


for titel, kend in (("a) Boden nur unter dem Balken", 0.0), ("b) Endfedern kE", kE)):
    w = exakt(kend)
    wd = w(Lb / 2, 1)                 # rechtes Ende; Balkenanfang links: w' = -wd
    V_a = kend * w(Lb / 2) - K1 * (-wd)
    M_m = -EI * w(0, 2)
    p_m = -(K0 * w(0) - K1 * w(0, 2))
    print(f"\n{titel}\n  exakt:  w_Mitte = {w(0) * 1000:.3f} mm, w_Anfang = {w(Lb / 2) * 1000:.3f} mm, M_Mitte = {M_m:.2f} kNm,"
          f" V(0) = {V_a:.2f} kN, Pressung Mitte = {p_m:.2f} kN/m")
    r = fe(16, kend)
    print(f"  FE 16:  w_Mitte = {r['w_m']:.3f} mm, w_Anfang = {r['w_a']:.3f} mm, M_Mitte = {r['M_m']:.2f} kNm,"
          f" V(0) = {r['V_a']:.2f} kN, Pressung Mitte = {r['press_m']:.2f} kN/m")
for titel, gel in (("c) Bodenstäbe mit Gelenk", True), ("c_steif) Bodenstäbe biegesteif", False)):
    r = fe(16, 0.0, 10, gel)
    print(f"\n{titel}\n  FE:     w_Mitte = {r['w_m']:.3f} mm, w_Anfang = {r['w_a']:.3f} mm, M_Mitte = {r['M_m']:.2f} kNm,"
          f" V(0) = {r['V_a']:.2f} kN")

# d) Knicken: gelenkig gelagerter Stab L = 5 m, EI = 48 000 kNm², k1 = 10 000 kN, Druck 1000 kN:
#    N_cr = pi² EI/L² + k1 (Schubbettung wirkt wie eine Zugkraft, nicht mit alpha skaliert)
print(f"\nd) alpha_cr = (pi² EI/L² + k1)/P = {(np.pi**2 * 48000 / 25 + 10000) / 1000:.4f}")
# e) k1 = 1000 kN und Druck N = -1000 kN heben sich auf: Einfeldträger L = 5 m, q = 10 kN/m wie Th. I. O. ohne k1
print(f"e) w_Mitte = 5 q L^4/(384 EI) = {5 * 10 * 5**4 / (384 * 48000) * 1000:.4f} mm, M_Mitte = q L²/8 = {10 * 25 / 8:.4f} kNm")
