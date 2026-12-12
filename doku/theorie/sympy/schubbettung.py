# Schubbettung (Zwei-Parameter-Bettung nach Pasternak/Vlasov), Nachrechnung zu Kapitel 10, Abschnitte 10.5 - 10.9
#
#   EI w'''' - k1 w'' + k0 w = q          Bodenpressung  p = k0 w - k1 w''
#
# Teil 1: Matrix der Schubbettung k_T = k1 * Int Nw'^T Nw' dx  ist k1 * k_sigma (Timoshenko-Ansätze, Programmcode)
#         und schubstarr die Matrix (26) von Teodoru/Musat (dort phi = +w').
# Teil 2: k0 und k1 aus dem Vlasov-Modell (Phi = sinh-Verlauf, Grenzfall linear), Vergleich mit Bodenmodelle.pdf.
# Teil 3: Endfeder des Bodens jenseits des Stabendes:  k_E = sqrt(k0 k1).
# Teil 4: Beispiel Fundamentbalken: exakte Lösung gegen FE
#         (a) Boden nur unter dem Balken, (b) Endfeder, (c) Kette aus Bodenelementen mit EI = 0.
# Teil 5: Zustandslinien mit verallgemeinerter Querkraft: V und M am Elementende passen zu den Stabendgrößen.
#
# Aufruf: python3 schubbettung.py   (im Ordner doku/theorie/sympy, braucht ansatz.pkl, sympy, numpy)
import pickle
import numpy as np
import sympy as sp

x, L, eta, psi, k1, k0 = sp.symbols('x L eta psi k_1 k_0', positive=True)

# ----------------------------------------------------------------------------------------------------------------
print("=== Teil 1: Matrix der Schubbettung ===")
d = pickle.load(open('ansatz.pkl', 'rb'))
Nw = d['Nw']                                    # Timoshenko-Ansatz für w_a, phi_a, w_e, phi_e (phi = -w' schubstarr)
dN = Nw.diff(x)
kT = (dN.T * dN).applyfunc(lambda e: sp.simplify(sp.integrate(sp.expand(e), (x, 0, L)))) * k1
# k_sigma wie im Programmcode (ksig, nicht P-Delta), psi = 1/(1 + 12 eta/L^2)
f = 1 / (60 * L)
ksig = sp.Matrix([
    [(60 + 12 * psi**2) * f, -6 * psi**2 * f * L, -(60 + 12 * psi**2) * f, -6 * psi**2 * f * L],
    [-6 * psi**2 * f * L, (5 + 3 * psi**2) * f * L**2, 6 * psi**2 * f * L, (3 * psi**2 - 5) * f * L**2],
    [-(60 + 12 * psi**2) * f, 6 * psi**2 * f * L, (60 + 12 * psi**2) * f, 6 * psi**2 * f * L],
    [-6 * psi**2 * f * L, (3 * psi**2 - 5) * f * L**2, 6 * psi**2 * f * L, (5 + 3 * psi**2) * f * L**2]])
diff = (kT - k1 * ksig).subs(eta, (1 / psi - 1) * L**2 / 12).applyfunc(sp.simplify)
print("k_T - k1*k_sigma (Timoshenko) = 0:", diff == sp.zeros(4, 4))
# Teodoru/Musat Gl. (26), Freiheitsgrade w1, theta1 = +w', w2, theta2
kT26 = k1 / (30 * L) * sp.Matrix([[36, 3 * L, -36, 3 * L], [3 * L, 4 * L**2, -3 * L, -L**2],
                                   [-36, -3 * L, 36, -3 * L], [3 * L, -L**2, -3 * L, 4 * L**2]])
D = sp.diag(1, -1, 1, -1)                       # phi = -theta
print("schubstarr = Teodoru/Musat (26):", (D * kT26 * D - kT.subs(eta, 0)).applyfunc(sp.simplify) == sp.zeros(4, 4))

# ----------------------------------------------------------------------------------------------------------------
print("\n=== Teil 2: Parameter nach Vlasov ===")
z, H, g, b, E, nu = sp.symbols('z H gamma b E nu', positive=True)
Es = E * (1 - nu) / ((1 + nu) * (1 - 2 * nu))   # Steifemodul
G = E / (2 * (1 + nu))
Phi = sp.sinh(g * (1 - z / H)) / sp.sinh(g)      # Verlauf der Setzung über die Tiefe, Phi(0) = 1, Phi(H) = 0
k0V = b * Es * sp.integrate(sp.diff(Phi, z)**2, (z, 0, H))
k1V = b * G * sp.integrate(Phi**2, (z, 0, H))
k0_pdf = b * Es * g / (2 * H) * (sp.sinh(g) * sp.cosh(g) + g) / sp.sinh(g)**2
k1_pdf = b * G * H / (2 * g) * (sp.sinh(g) * sp.cosh(g) - g) / sp.sinh(g)**2
probe = [{E: 8000, nu: sp.Rational(33, 100), H: 5, b: 1, g: gv} for gv in (sp.Rational(3, 10), 2, 7, 15)]
print("k0 = b Es gamma/(2H) (sinh cosh + gamma)/sinh^2:",
      all(abs(sp.N((k0V - k0_pdf).subs(p_) / k0_pdf.subs(p_))) < 1e-12 for p_ in probe))
print("k1 = b G H/(2 gamma) (sinh cosh - gamma)/sinh^2:",
      all(abs(sp.N((k1V - k1_pdf).subs(p_) / k1_pdf.subs(p_))) < 1e-12 for p_ in probe))
print("gamma -> 0 (Phi linear): k0 =", sp.simplify(sp.limit(k0_pdf, g, 0) / (b * Es / H)), "* b Es/H,",
      " k1 =", sp.simplify(sp.limit(k1_pdf, g, 0) / (b * G * H)), "* b G H")
# Zahlen wie im Beispiel von Bodenmodelle.pdf: E = 8000 kN/m², nu = 0,33, H = 5 m, b = 1 m
num = {E: 8000, nu: sp.Rational(33, 100), H: 5, b: 1}
print(" gamma   k0 [MN/m³]   k1 [MN/m]   (E = 8 MN/m², nu = 0,33, H = 5 m)")
for gv in (0.01, 1, 2, 4, 8, 12):
    print(f"{gv:5.2f}   {float(k0_pdf.subs(num).subs(g, gv)) / 1000:9.3f}   {float(k1_pdf.subs(num).subs(g, gv)) / 1000:9.3f}")

# ----------------------------------------------------------------------------------------------------------------
print("\n=== Teil 3: Boden jenseits des Stabendes ===")
s, we, lam = sp.symbols('s w_e lambda', positive=True)
wfun = sp.Function('w')
sol = sp.dsolve(k1 * wfun(s).diff(s, 2) - k0 * wfun(s), wfun(s)).rhs
C1, C2 = sorted(sol.free_symbols - {s, k0, k1}, key=str)
wa = sol.subs(C2, 0) if sol.subs(C2, 0).subs(s, sp.oo) == 0 else sol.subs(C1, 0)  # abklingender Teil
wa = wa.subs(list((wa.free_symbols - {s, k0, k1}))[0], we)
print("w(s) =", wa)
# verallgemeinerte Querkraft im Bodenstück (EI = 0): V_G = k1 w'; sie wirkt am Stabende auf den Balken
print("V_G(0) =", sp.simplify(k1 * wa.diff(s).subs(s, 0)), " ->  Endfeder k_E = sqrt(k0 k1)")

# ----------------------------------------------------------------------------------------------------------------
print("\n=== Teil 4: Fundamentbalken, exakt gegen FE ===")
# Boden: E = 20 MN/m², nu = 0,3, H = 5 m, Breite b = 1 m, Phi linear (Pasternak)
Eb, nub, Hb, bb = 20000.0, 0.3, 5.0, 1.0
Esb = Eb * (1 - nub) / ((1 + nub) * (1 - 2 * nub))
Gb = Eb / (2 * (1 + nub))
K0 = bb * Esb / Hb                     # kN/m²
K1 = bb * Gb * Hb / 3                  # kN
EI = 3.0e7 * 1.0 * 0.6**3 / 12          # kNm², Balken 1,0 x 0,6 m
Lb, P = 10.0, 1000.0                   # m, kN in Feldmitte
lam_s = np.sqrt(K0 / K1)
kE = np.sqrt(K0 * K1)
print(f"k0 = {K0:.1f} kN/m², k1 = {K1:.1f} kN, EI = {EI:.0f} kNm², L = {Lb} m, P = {P} kN")
print(f"lambda = sqrt(k0/k1) = {lam_s:.4f} 1/m, Abklinglänge 1/lambda = {1 / lam_s:.3f} m, k_E = {kE:.1f} kN/m")


def exakt(kend):
    """Halber Balken 0 <= x <= L/2 (x ab Feldmitte), EI w'''' - k1 w'' + k0 w = 0.
    Rand x = 0: w' = 0, V = -P/2.  Rand x = L/2: M = 0, V_G = V + k1 w' = -kend w."""
    r = np.roots([EI, 0.0, -K1, 0.0, K0])           # EI r^4 - k1 r^2 + k0 = 0
    a = Lb / 2

    def zeile(xx, ab):                              # ab-te Ableitung der Basisfunktionen exp(r x)
        return r**ab * np.exp(r * xx)
    A = np.array([zeile(0, 1),
                  -EI * zeile(0, 3),
                  -EI * zeile(a, 2),
                  -EI * zeile(a, 3) + K1 * zeile(a, 1) + kend * zeile(a, 0)])
    rhs = np.array([0, -P / 2, 0, 0], dtype=complex)
    c = np.linalg.solve(A, rhs)

    def w(xx, ab=0):
        return float(np.real(np.sum(c * r**ab * np.exp(r * xx))))
    return w


def element(le, EIe, k0e, k1e):
    """Schubstarr, Freiheitsgrade w_a, phi_a, w_e, phi_e mit phi = -w' (wie d2beam)."""
    kb = EIe / le**3 * np.array([[12, -6 * le, -12, -6 * le], [-6 * le, 4 * le**2, 6 * le, 2 * le**2],
                                 [-12, 6 * le, 12, 6 * le], [-6 * le, 2 * le**2, 6 * le, 4 * le**2]])
    kB = k0e * le / 420 * np.array([[156, -22 * le, 54, 13 * le], [-22 * le, 4 * le**2, -13 * le, -3 * le**2],
                                    [54, -13 * le, 156, 22 * le], [13 * le, -3 * le**2, 22 * le, 4 * le**2]])
    kTe = k1e / (30 * le) * np.array([[36, -3 * le, -36, -3 * le], [-3 * le, 4 * le**2, 3 * le, -le**2],
                                      [-36, 3 * le, 36, 3 * le], [-3 * le, -le**2, 3 * le, 4 * le**2]])
    return kb + kB + kTe


def hermite(l, xx, de):
    """w(x) im Element aus w_a, phi_a, w_e, phi_e (phi = -w')."""
    xi = xx / l
    return (de[0] * (1 - 3 * xi**2 + 2 * xi**3) - de[1] * l * (xi - 2 * xi**2 + xi**3)
            + de[2] * (3 * xi**2 - 2 * xi**3) - de[3] * l * (-xi**2 + xi**3))


def fe(n, kend=0.0, a=0.0, na=0, EIboden=0.0, gelenk=False):
    """n Balkenelemente, an beiden Enden Feder kend und/oder Kette aus na Bodenelementen der Länge a.
    gelenk: Momentengelenk zwischen Balken und Kette (eigene Drehung des Bodens am Balkenende)."""
    le = Lb / n
    laengen = [a / na] * na + [le] * n + [a / na] * na if na else [le] * n
    art = ['boden'] * na + ['balken'] * n + ['boden'] * na
    nk = len(laengen) + 1
    i0, i1 = na, na + n                              # Knoten an den Balkenenden
    ndof = 2 * nk + (2 if (na and gelenk) else 0)
    K = np.zeros((ndof, ndof))
    kes, idx = [], []
    for e, (l, t) in enumerate(zip(laengen, art)):
        ke = element(l, EI if t == 'balken' else EIboden, K0, K1)
        ix = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]
        if na and gelenk and e == i0 - 1:
            ix[3] = 2 * nk                           # Drehung des Bodens links am Balkenanfang
        if na and gelenk and e == i1:
            ix[1] = 2 * nk + 1                       # Drehung des Bodens rechts am Balkenende
        kes.append(ke)
        idx.append(ix)
        K[np.ix_(ix, ix)] += ke
    K[2 * i0, 2 * i0] += kend
    K[2 * i1, 2 * i1] += kend
    R = np.zeros(ndof)
    im = na + n // 2
    R[2 * im] = P
    dd = np.linalg.solve(K, R)
    e = im - 1
    Mm = (kes[e] @ dd[idx[e]])[3]                    # M_e des Elements links der Last = M in Feldmitte
    erg = {'w_m': dd[2 * im], 'M_m': Mm, 'w_end': dd[2 * i0], 'd': dd, 'kes': kes, 'idx': idx, 'laengen': laengen}
    if na:
        # Setzung im Abstand 1/lambda vor dem Balkenanfang, mit dem Ansatz im Element ausgewertet
        xs = np.cumsum([0] + laengen)
        xk = xs[i0] - 1 / lam_s
        e = int(np.searchsorted(xs, xk, side='right') - 1)
        erg['w_aussen'] = hermite(laengen[e], xk - xs[e], dd[idx[e]])
    return erg


for titel, kend in (("(a) Boden nur unter dem Balken (Pasternak)", 0.0),
                    ("(b) Boden über die Enden hinaus (Endfeder k_E)", kE)):
    w = exakt(kend)
    M0 = -EI * w(0, 2)
    print(f"\n{titel}")
    print(f"  exakt:  w_Mitte = {w(0) * 1000:.3f} mm,  w_Ende = {w(Lb / 2) * 1000:.3f} mm,  M_Mitte = {M0:.1f} kNm")
    if kend:
        print(f"          w im Abstand 1/lambda vom Ende = {w(Lb / 2) * np.exp(-1) * 1000:.3f} mm")
    print("    n   le*lambda_B   w_Mitte [mm]  Fehler   w_Ende [mm]   M_Mitte [kNm]  Fehler")
    lamB = (K0 / (4 * EI))**0.25
    for n in (2, 4, 8, 16):
        r_ = fe(n, kend)
        print(f"   {n:2d}   {Lb / n * lamB:8.2f}     {r_['w_m'] * 1000:8.3f}   {100 * (r_['w_m'] - w(0)) / w(0):6.2f} %"
              f"   {r_['w_end'] * 1000:8.3f}     {r_['M_m']:8.1f}   {100 * (r_['M_m'] - M0) / M0:6.2f} %")
    if kend:
        wb = exakt(kE)
        wa_ex = wb(Lb / 2) * np.exp(-1)
        for gel in (False, True):
            print("\n(c) Kette aus Bodenelementen (EI = 0) statt Endfeder, Balken mit 16 Elementen, "
                  + ("mit Momentengelenk am Übergang" if gel else "biegesteif an den Balken angeschlossen"))
            print("  Kettenlänge a*lambda  Elemente  le*lambda   Fehler w_Mitte  w_Ende  M_Mitte  w(1/lambda)")
            for alam, na in ((1, 2), (2, 4), (3, 6), (4, 8), (5, 10), (8, 16), (5, 3), (5, 5), (5, 20)):
                r_ = fe(16, 0.0, alam / lam_s, na, gelenk=gel)
                print(f"        {alam:4.1f}            {na:3d}      {alam / na:5.2f}      "
                      f"{100 * (r_['w_m'] - wb(0)) / wb(0):7.2f} %"
                      f" {100 * (r_['w_end'] - wb(Lb / 2)) / wb(Lb / 2):7.2f} %"
                      f" {100 * (r_['M_m'] - (-EI * wb(0, 2))) / (-EI * wb(0, 2)):7.2f} %"
                      f" {100 * (r_['w_aussen'] - wa_ex) / wa_ex:7.2f} %")
        r_ = fe(16, 0.0, 5 / lam_s, 10, EIboden=1e-6 * EI, gelenk=True)
        print(f"  Kette 5/lambda, 10 Elemente, Gelenk, EI_Boden = 1e-6 EI statt 0: w_Mitte = {r_['w_m'] * 1000:.4f} mm"
              f" (EI = 0: {fe(16, 0.0, 5 / lam_s, 10, gelenk=True)['w_m'] * 1000:.4f} mm)")
        wd = wb(Lb / 2, 1)                       # exakt am rechten Ende (x ab Feldmitte); links mit umgekehrtem Vorzeichen
        print(f"  Neigung am linken Balkenende: Balken w' = {-wd:.6f}, Boden w' = lambda w_e = {lam_s * wb(Lb / 2):.6f}"
              f" -> Knick in der Bodenoberfläche, Einzelkraft k1 (w'_Boden - w'_Balken) ="
              f" {K1 * (lam_s * wb(Lb / 2) + wd):.4f} kN")

# ----------------------------------------------------------------------------------------------------------------
print("\n=== Teil 5: Zustandslinien mit verallgemeinerter Querkraft ===")
# Erstes Balkenelement von (b) mit 8 Elementen: Stabendgrößen f = k d (Konvention II),
# V_G,L = -V_a, M_L = -M_a (Konvention I am Anfang), dann
#   V(x) = V_G,L + k0 Int_0^x w ds - k1 w'(x)
#   M(x) = M_L + V_G,L x + k0 Int_0^x w(s)(x - s) ds - k1 (w(x) - w(0))
# Am Elementende muss M(le) = M_e und V(le) = V_e - k1 w'(le) sein (V_e ist die verallgemeinerte Querkraft).
r_ = fe(8, kE)
le = Lb / 8
de = r_['d'][r_['idx'][0]]
fend = r_['kes'][0] @ de
xs_ = sp.symbols('x_s')
Nh = sp.Matrix([[1 - 3 * xs_**2 / le**2 + 2 * xs_**3 / le**3, -(xs_ - 2 * xs_**2 / le + xs_**3 / le**2),
                 3 * xs_**2 / le**2 - 2 * xs_**3 / le**3, -(-xs_**2 / le + xs_**3 / le**2)]])   # phi = -w'
wh = (Nh * sp.Matrix(de))[0]
VGL, ML = -fend[0], -fend[1]
Vx = VGL + K0 * sp.integrate(wh, (xs_, 0, xs_)) - K1 * wh.diff(xs_)
t = sp.symbols('t')
Mx = ML + VGL * xs_ + K0 * sp.integrate(wh.subs(xs_, t) * (xs_ - t), (t, 0, xs_)) - K1 * (wh - wh.subs(xs_, 0))
print(f"  M(le) aus Integration = {float(Mx.subs(xs_, le)):.6f} kNm,  M_e aus k*d = {fend[3]:.6f} kNm")
print(f"  V(le) aus Integration = {float(Vx.subs(xs_, le)):.6f} kN,   V_e - k1 w'(le) = "
      f"{fend[2] - K1 * float(wh.diff(xs_).subs(xs_, le)):.6f} kN")
print(f"  am Balkenende: V(0) = {float(Vx.subs(xs_, 0)):.4f} kN (Balkenquerkraft), V_G,L = {VGL:.4f} kN,"
      f" k_E w_a = {kE * de[0]:.4f} kN")
