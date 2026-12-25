# Sollwerte für t55a („statisch + Erdbeben“ mit Bauablauf und Umhüllender ±E).
#
# Unabhängig vom App-Code: eigenes Stabwerksprogramm (Euler-Bernoulli, schubstarr, mit Dehnsteifigkeit) mit
# konsistenter Massenmatrix des Riegels (Masse aus den Lasten G1 + G2 = 30 kN/m → μ = 3 t/m, g = 10 m/s²).
# Rahmen A(0,0)-B(0,4)-C(6,4)-D(6,0) (hier y nach oben), Füße eingespannt, EI = 48000 kNm², EA = 3,6e6 kN.
#   B1: Riegel mit Gelenken an beiden Enden (Einfeldträger), G1 = 20 kN/m
#   B2: Gelenke geschlossen, G2 = 10 kN/m am Rahmen
#   E:  Ersatzkräfte nach DIN 4149 Zone 1, A-R (a_g = 0,4, S = 1, T_C = 0,2, T_D = 2), q = 1, am Endsystem
#   K1/K2 = Ende B2 ± E
# Aufruf: python3 t55_nachrechnung.py
import math
import numpy as np

EI, EA = 48000.0, 3.6e6
mu = 3.0                                   # t/m auf dem Riegel
H, L = 4.0, 6.0


def stab(x1, y1, x2, y2, gel_a=False, gel_e=False):
    """globale Steifigkeit und konsistente Masse (mu nur am Riegel) eines Stabs, 6×6, Gelenke durch Kondensation"""
    dx, dy = x2 - x1, y2 - y1
    l = math.hypot(dx, dy); c, s = dx / l, dy / l
    k = np.zeros((6, 6))
    a = EA / l; b = EI / l ** 3
    k[0, 0] = k[3, 3] = a; k[0, 3] = k[3, 0] = -a
    kb = b * np.array([[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l],
                       [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]])
    idx = [1, 2, 4, 5]
    for i in range(4):
        for j in range(4):
            k[idx[i], idx[j]] = kb[i, j]
    T = np.zeros((6, 6))
    R = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
    T[:3, :3] = R; T[3:, 3:] = R
    return k, T, l


def rahmen(gelenke_offen, mit_masse=True):
    # Freiheitsgrade: B (u, v, φ) = 0, 1, 2; C = 3, 4, 5; bei offenen Gelenken eigene Riegelenddrehungen 6, 7
    n = 8 if gelenke_offen else 6
    K = np.zeros((n, n)); M = np.zeros((n, n))
    staebe = [((0, 0, 0, H), [-1, -1, -1, 0, 1, 2], False),
              ((L, 0, L, H), [-1, -1, -1, 3, 4, 5], False),
              ((0, H, L, H), [0, 1, 6 if gelenke_offen else 2, 3, 4, 7 if gelenke_offen else 5], True)]
    for (x1, y1, x2, y2), lm, riegel in staebe:
        k, T, l = stab(x1, y1, x2, y2)
        kg = T.T @ k @ T
        mg = np.zeros((6, 6))
        if riegel and mit_masse:
            m = np.zeros((6, 6))
            m[0, 0] = m[3, 3] = mu * l / 3; m[0, 3] = m[3, 0] = mu * l / 6
            mb = mu * l / 420 * np.array([[156, 22 * l, 54, -13 * l], [22 * l, 4 * l * l, 13 * l, -3 * l * l],
                                          [54, 13 * l, 156, -22 * l], [-13 * l, -3 * l * l, -22 * l, 4 * l * l]])
            idx = [1, 2, 4, 5]
            for i in range(4):
                for j in range(4):
                    m[idx[i], idx[j]] = mb[i, j]
            mg = T.T @ m @ T
        for i in range(6):
            for j in range(6):
                if lm[i] >= 0 and lm[j] >= 0:
                    K[lm[i], lm[j]] += kg[i, j]; M[lm[i], lm[j]] += mg[i, j]
    return K, M


def riegel_last(q, gelenke_offen):
    """Gleichlast q (nach unten) auf den Riegel: Festeinspannkräfte als Knotenlasten"""
    n = 8 if gelenke_offen else 6
    F = np.zeros(n)
    F[1] -= q * L / 2; F[4] -= q * L / 2
    ia, ie = (6, 7) if gelenke_offen else (2, 5)
    F[ia] -= q * L * L / 12; F[ie] += q * L * L / 12
    return F


def stabenden(u, gelenke_offen, q=0.0):
    """Stabendgrößen im lokalen System je Stab (N, V, M am Anfang und Ende), Riegel mit Gleichlast q"""
    erg = []
    lms = [[-1, -1, -1, 0, 1, 2], [-1, -1, -1, 3, 4, 5],
           [0, 1, 6 if gelenke_offen else 2, 3, 4, 7 if gelenke_offen else 5]]
    koord = [(0, 0, 0, H), (L, 0, L, H), (0, H, L, H)]
    for i, (lm, kk) in enumerate(zip(lms, koord)):
        k, T, l = stab(*kk)
        ug = np.array([u[j] if j >= 0 else 0.0 for j in lm])
        f = k @ (T @ ug)
        if i == 2 and q != 0.0:
            f += np.array([0, q * l / 2, q * l * l / 12, 0, q * l / 2, -q * l * l / 12])
        erg.append(f)
    return erg


def sd_din4149(T):
    ag, S, TB, TC, TD = 0.4, 1.0, 0.05, 0.2, 2.0
    if T <= TB: return ag * S * (1 + T / TB * 1.5)
    if T <= TC: return ag * S * 2.5
    if T <= TD: return ag * S * 2.5 * TC / T
    return ag * S * 2.5 * TC * TD / T ** 2


def eigen(K, M):
    # K⁻¹ M φ = (1/ω²) φ: masselose Freiheitsgrade (Knotendrehungen der Stützen) geben 1/ω² = 0
    lam, phi = np.linalg.eig(np.linalg.solve(K, M))
    lam, phi = lam.real, phi.real
    o = [i for i in np.argsort(-lam) if lam[i] > 1e-12]
    return 1.0 / np.sqrt(lam[o]), phi[:, o]


r_x = lambda n: np.array([1.0 if j in (0, 3) else 0.0 for j in range(n)])

print("=== Statik ===")
K1o, _ = rahmen(True)
u1 = np.linalg.solve(K1o, riegel_last(20.0, True))
f1 = stabenden(u1, True, 20.0)
print("B1: M Riegel Mitte = 20·36/8 =", 20 * 36 / 8, " Riegelenden", f1[2][2], f1[2][5])
Kz, M = rahmen(False)
u2 = np.linalg.solve(Kz, riegel_last(10.0, False))
f2 = stabenden(u2, False, 10.0)
print("B2 Zuwachs G2: Stab 1 (Fuß, Kopf) N V M:", f2[0])
print("              Riegel:", f2[2], " M Mitte =", -f2[2][2] + 10 * 36 / 8)

print("\n=== Eigenwerte ===")
for name, offen in (("Gelenke offen (Eingabesystem)", True), ("Gelenke zu (Endsystem)", False)):
    K, M = rahmen(offen)
    om, phi = eigen(K, M)
    r = r_x(K.shape[0]); Mx = r @ M @ r
    for n in range(3):
        p = phi[:, n]; mn = p @ M @ p; Lx = p @ M @ r
        print(f"{name}: n={n + 1} f={om[n] / 2 / math.pi:.5f} Hz T={2 * math.pi / om[n]:.6f} s  M*x={Lx * Lx / mn:.5f} t ({Lx * Lx / mn / Mx * 100:.3f} %)")

print("\n=== Ersatzkraft (Endsystem) ===")
K, M = rahmen(False)
om, phi = eigen(K, M)
r = r_x(6); Mx = r @ M @ r
T1 = 2 * math.pi / om[0]; Sd = sd_din4149(T1); Fb = Sd * Mx
mi = M @ r                                 # Zeilensummen in x
print(f"T1 = {T1:.6f} s, Sd = {Sd:.6f}, m = {Mx:.4f} t, Fb = {Fb:.6f} kN; m_B = {mi[0]:.4f}, m_C = {mi[3]:.4f}")
s = phi[:, 0] / phi[0, 0]
FB = Fb * s[0] * mi[0] / (s[0] * mi[0] + s[3] * mi[3]); FC = Fb * s[3] * mi[3] / (s[0] * mi[0] + s[3] * mi[3])
print(f"F_B = {FB:.6f}, F_C = {FC:.6f} kN")
FE = np.zeros(6); FE[0] = FB; FE[3] = FC
uE = np.linalg.solve(K, FE)
fE = stabenden(uE, False)
print("E: Stab 1 N V M (Fuß, Kopf):", fE[0]); print("   Stab 2:", fE[1]); print("   Riegel:", fE[2])
print("K1 = B1 + B2 + E, K2 = B1 + B2 - E (Stabendgrößen, lokale Konvention dieses Skripts):")
for i in range(3):
    print(f"  Stab {i + 1}: G = {f1[i] + f2[i]}\n          K1 = {f1[i] + f2[i] + fE[i]}\n          K2 = {f1[i] + f2[i] - fE[i]}")

print("\n=== multimodal CQC (Endsystem), xi = 5 % ===")
xi = 0.05
nf = len(om)
qn = []; V = []; Mfuss = []
for n in range(nf):
    p = phi[:, n]; mn = p @ M @ p; G = (p @ M @ r) / mn
    T = 2 * math.pi / om[n]; q_n = G * sd_din4149(T) / om[n] ** 2
    u = p * q_n
    f = stabenden(u, False)
    V.append(f[0][0 + 1] * 0 + (-(f[0][1]) - f[1][1]))       # Fußschub: Querkräfte der Stützen am Fuß
    Mfuss.append(f[0][2])
    qn.append(q_n)
def cqc(werte, om=om):
    nf = len(werte)
    s = 0.0
    for i in range(nf):
        for j in range(nf):
            r_ = om[j] / om[i]
            rho = 8 * xi * xi * (1 + r_) * r_ ** 1.5 / ((1 - r_ * r_) ** 2 + 4 * xi * xi * r_ * (1 + r_) ** 2)
            s += werte[i] * rho * werte[j]
    return math.sqrt(s)
print(f"Fußschub E(ΣA_x) = {cqc(V):.6f} kN, M_Fuß Stütze 1 = {cqc(Mfuss):.6f} kNm")

print("\n=== t55d: Lager in x an C erst in B2 gesetzt (Endsystem: u_C = 0) ===")
# Einflussvektor der Bodenbewegung: b = M_ff r_f + M_fs 1 (das Lager an C bewegt sich mit dem Boden)
K, M = rahmen(False)
frei = [0, 1, 2, 4, 5]
Kf = K[np.ix_(frei, frei)]; Mf = M[np.ix_(frei, frei)]
r = r_x(6); b = (M @ r)[frei]; rf = r[frei]
om, phi = eigen(Kf, Mf)
eff = []
for n in range(len(om)):
    p = phi[:, n]; mn = p @ Mf @ p; Lx = p @ b
    eff.append(Lx * Lx / mn)
    if n < 3: print(f"n={n + 1} f={om[n] / 2 / math.pi:.5f} Hz T={2 * math.pi / om[n]:.7f} s M*x={Lx * Lx / mn:.5f} t")
n1 = int(np.argmax(eff)); T1 = 2 * math.pi / om[n1]; m = rf @ b
print(f"T1 = {T1:.7f} s (Eigenform {n1 + 1}), Sd = {sd_din4149(T1):.6f}, m = {m:.4f} t, Fb = F_B = {sd_din4149(T1) * m:.6f} kN")
V = []; N0 = []; N3 = []; NL = []
for n in range(3):                                    # wie die App mit dyn_neigv = 3 Eigenformen
    p = phi[:, n]; mn = p @ Mf @ p; G = (p @ b) / mn
    q_n = G * sd_din4149(2 * math.pi / om[n]) / om[n] ** 2
    u = np.zeros(6); u[frei] = p * q_n
    p_ = mu * om[n] ** 2 * u[0]                       # Trägheitskraft des Riegels in x am Knoten B, linear auf 0 bei C
    V.append(p_ * L / 2)                              # Fußschub = ganze Trägheitskraft (vor V3.15.0 nur (K u)_B, ohne den Anteil am Lager C)
    st = stabenden(u, False)[0]                       # Stütze A–B; Riegel im Gleichgewicht: N(x) = N_B - ∫ p ds, N_B aus der Stütze
    F_st = st[4] * -1.0                               # Querkraft der Stütze am Kopf in x
    N0.append(F_st); N3.append(F_st - p_ * (3.0 - 3.0 ** 2 / (2 * L))); NL.append(F_st - p_ * L / 2)
print(f"multimodal (CQC, 3 Eigenformen): Fußschub E(ΣA_x) = {cqc(V, om[:3]):.6f} kN")
print(f"Riegel: |N| bei x = 0: {cqc(N0, om[:3]):.6f}, 3 m: {cqc(N3, om[:3]):.6f}, 6 m: {cqc(NL, om[:3]):.6f} kN")

print("\n=== t55a: multimodal am Riegelanfang (Grundzustand ± E) ===")
# Endmoment des Riegels = Kopfmoment der Stütze (Knotengleichgewicht, der Knoten selbst hat keine Masse). K_e·u am
# Riegelende enthielte noch das äquivalente Knotenträgheitsmoment der konsistenten Riegelmasse (11,517 kNm).
K, M = rahmen(False)
om, phi = eigen(K, M); r = r_x(6)
Mr = []
for n in range(len(om)):
    p = phi[:, n]; mn = p @ M @ p; G = (p @ M @ r) / mn
    u = p * G * sd_din4149(2 * math.pi / om[n]) / om[n] ** 2
    Mr.append(stabenden(u, False)[0][5])
print(f"E(M Riegelanfang) = E(M Stützenkopf) = {cqc(Mr[:3], om[:3]):.6f} kNm; Grundzustand (Ende B2) M = {-(f1[2][2] + f2[2][2]):.6f} kNm")
