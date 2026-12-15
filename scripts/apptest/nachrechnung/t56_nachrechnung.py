# t56: Verschiebungen d_s = q_d · d_e (EN 1998-1, 4.3.4) und Stockwerksverschiebung (EN 4.4.3.2).
# Kragstütze wie t54g: A(0,0) eingespannt, Knoten bei z = -3 (20 t) und z = -6 (10 t), EI = 48000 kNm²,
# NA 2011 Zone 2, C-R, q = 1,5: a_g = 0,6, S = 1,5, T_C = 0,3 s, T_D = 2 s; Plateau a_g S 2,5 / q = 1,5 m/s²,
# abfallender Ast S_d = 1,5 · T_C / T (T_1 = 0,8446 s), Plateau für T_2 = 0,164 s (T_B = 0,01 s).
import numpy as np

EI = 48000.0
m = np.diag([20.0, 10.0])
# Nachgiebigkeit des Kragarms (Biegung): δ(a, b) = a² (3b − a) / (6 EI), a ≤ b
def d(a, b):
    a, b = min(a, b), max(a, b)
    return a * a * (3 * b - a) / (6 * EI)
F = np.array([[d(3, 3), d(3, 6)], [d(6, 3), d(6, 6)]])
K = np.linalg.inv(F)
lam, phi = np.linalg.eig(np.linalg.solve(m, K))
o = np.argsort(lam); lam = lam[o]; phi = phi[:, o]
om = np.sqrt(lam); T = 2 * np.pi / om
sd = lambda t: 1.5 if t <= 0.3 else 1.5 * 0.3 / t
Sd = np.array([sd(t) for t in T])
r = np.ones(2)
q = []
for n in range(2):
    p = phi[:, n]; mn = p @ m @ p; G = p @ m @ r / mn
    q.append(G * Sd[n] / om[n] ** 2)
U = np.array([phi[:, n] * q[n] for n in range(2)])      # [Eigenform][Knoten 3 m, 6 m] in m
xi = 0.05
def rho(wi, wj):
    rr = wj / wi
    return 8 * xi * xi * (1 + rr) * rr ** 1.5 / ((1 - rr * rr) ** 2 + 4 * xi * xi * rr * (1 + rr) ** 2)
R = np.array([[rho(om[i], om[j]) for j in range(2)] for i in range(2)])
cqc = lambda v: np.sqrt(v @ R @ v)
srss = lambda v: np.sqrt(v @ v)
print('T =', T, ' S_d =', Sd)
print('u je Eigenform [mm] (3 m, 6 m):', U * 1000)

def stockwerke(name, qd, nu, alpha, kombi, ebenen):
    print(f'--- {name}: q_d = {qd}, ν = {nu}, α = {alpha}')
    z = [0.0] + ebenen                 # Höhe über dem Fuß
    idx = {3.0: 0, 6.0: 1}
    u = lambda f, h: 0.0 if h == 0 else U[f][idx[h]]
    for h in ebenen:
        de = kombi(np.array([u(f, h) for f in range(2)]))
        print(f'  Ebene {h} m: d_e = {de*1000:.6f} mm, d_s = {qd*de*1000:.6f} mm')
    for i in range(1, len(z)):
        dr = qd * kombi(np.array([u(f, z[i]) - u(f, z[i-1]) for f in range(2)]))
        hh = z[i] - z[i-1]
        print(f'  Geschoss {z[i-1]}–{z[i]} m: d_r = {dr*1000:.6f} mm, d_r ν / h = {dr*nu/hh:.7f}, ok = {dr*nu/hh <= alpha}')

stockwerke('t56a multimodal CQC', 1.5, 0.5, 0.005, cqc, [3.0, 6.0])
stockwerke('t56b multimodal SRSS, Ebene nur oben', 3.0, 1.0, 0.005, srss, [6.0])

# Ersatzkraftverfahren t56a: T_1 aus Eigenform 1, S_d = 0,532801, m = 30 t, λ = 1, linear: z m = 60 / 60
Fb = Sd[0] * 30.0
Fi = np.array([Fb / 2, Fb / 2])
de = F @ Fi
print('--- t56a Ersatzkraft: F_b =', Fb, ' F_i =', Fi, ' d_e [mm] =', de * 1000)
qd, nu = 1.5, 0.5
print(f'  Ebene 3: d_s = {qd*de[0]*1000:.6f}, Ebene 6: d_s = {qd*de[1]*1000:.6f} mm')
for (a, b, hh) in ((0.0, de[0], 3.0), (de[0], de[1], 3.0)):
    dr = qd * (b - a)
    print(f'  d_r = {dr*1000:.6f} mm, d_r ν / h = {dr*nu/hh:.7f}')

# θ = P_tot d_r / (V_tot h) (EN 4.4.2.2(2)), P_tot = 10 · Masse oberhalb der Unterkante, V_tot = Erdbebenkräfte darüber
print('--- θ')
mm_ = np.array([20.0, 10.0])
Fm = np.array([mm_ * om[n] ** 2 * U[n] for n in range(2)])   # Trägheitskräfte je Eigenform [kN]
def theta(name, kombi, qd, drift, V):
    for i, (P, h) in enumerate(((300.0, 3.0), (100.0, 3.0))):
        print(f'  {name} Geschoss {i+1}: P = {P}, V = {V[i]:.6f} kN, d_r = {drift[i]*1000:.6f} mm, θ = {P*drift[i]/(V[i]*h):.7f}')
# multimodal CQC (t56a)
V_mm = [cqc(Fm.sum(axis=1)), cqc(Fm[:, 1])]
dr_mm = [1.5 * cqc(U[:, 0]), 1.5 * cqc(U[:, 1] - U[:, 0])]
theta('multimodal CQC', cqc, 1.5, dr_mm, V_mm)
# Ersatzkraft (t56a)
theta('Ersatzkraft', None, 1.5, [1.5 * de[0], 1.5 * (de[1] - de[0])], [Fi.sum(), Fi[1]])
# t56b: SRSS, ein Geschoss 0..6 m, q_d = 3: P = 300, V = SRSS Fußschub, h = 6
Vb = srss(Fm.sum(axis=1)); drb = 3.0 * srss(U[:, 1])
print(f'  t56b: V = {Vb:.6f}, d_r = {drb*1000:.6f} mm, θ = {300.0*drb/(Vb*6.0):.7f}')

# Faktor 1/(1 − θ_max) bei 0,1 < θ_max ≤ 0,2 (EN 4.4.2.2(3)), V3.7.16
print('--- Faktor 1/(1 − θ)')
thb = 300.0 * drb / (Vb * 6.0); fb = 1.0 / (1.0 - thb)
Mb = srss(np.array([Fm[n, 0] * 3.0 + Fm[n, 1] * 6.0 for n in range(2)]))   # Einspannmoment SRSS
print(f'  t56b (SRSS, multimodal): Faktor = {fb:.7f}, E(ΣA_x) = {Vb*fb:.6f} kN, E(M_Fuß) = {Mb*fb:.6f} kNm, '
      f'E(u 6 m) = {srss(U[:, 1])*fb*1000:.6f} mm')
dr_d = 3.0 * de[1]; th_d = 300.0 * dr_d / (Fi.sum() * 6.0); f_d = 1.0 / (1.0 - th_d)
print(f'  t56d (Ersatzkraft, Ebene -6, q_d = 3): θ = {th_d:.7f}, Faktor = {f_d:.7f}, Lastfall E: F_i = {Fi[0]*f_d:.6f} kN je Knoten '
      f'(ohne Faktor {Fi[0]:.6f}), M_Fuß = {(Fi[0]*3+Fi[1]*6)*f_d:.6f} kNm')

# Begrenzungen nach EN 4.3.4 (V3.7.17): d_s ≤ Wert aus dem elastischen Spektrum, q_d nach Anhang B bei T_1 < T_C
def begrenzung(name, mf, spek_d, spek_e, q, qd_b=False, TC=None, elastisch=True):
    mm2 = np.diag([20.0 * mf, 10.0 * mf])
    lam2, phi2 = np.linalg.eig(np.linalg.solve(mm2, K))
    o2 = np.argsort(lam2); lam2 = lam2[o2]; phi2 = phi2[:, o2]
    om2 = np.sqrt(lam2); T2 = 2 * np.pi / om2
    Sd2 = np.array([spek_d(t) for t in T2]); Se2 = np.array([spek_e(t) for t in T2])
    U2, meff = [], []
    for n in range(2):
        p = phi2[:, n]; mn = p @ mm2 @ p; G = p @ mm2 @ r / mn
        U2.append(phi2[:, n] * G * Sd2[n] / om2[n] ** 2); meff.append(G * G * mn)
    U2 = np.array(U2)
    R2 = np.array([[rho(om2[i], om2[j]) for j in range(2)] for i in range(2)])
    cqc2 = lambda v: np.sqrt(v @ R2 @ v)
    T1 = T2[int(np.argmax(meff))]
    qd = 1 + (q - 1) * TC / T1 if qd_b and T1 < TC else q
    g = 3.0 if qd_b and T1 < TC else 1.0
    rr = Se2 / Sd2
    print(f'--- {name}: T = {T2}, S_d = {Sd2}, S_e/S_d = {rr}, T_1 = {T1:.6f}, q_d = {qd:.7f}')
    def ds(werte, kombi, rv):
        d = qd * kombi(werte); el = g * kombi(rv * werte)
        return (min(d, el) if elastisch else d), el
    # multimodal CQC: Ebenen 3 und 6, Geschosse
    for h, w in ((3, U2[:, 0]), (6, U2[:, 1])):
        d, el = ds(w, cqc2, rr); print(f'  multimodal Ebene {h}: d_e = {cqc2(w)*1000:.6f}, d_s = {d*1000:.6f}, d_s,el = {el*1000:.6f} mm')
    d, el = ds(U2[:, 1] - U2[:, 0], cqc2, rr); print(f'  multimodal Geschoss 2: d_r = {d*1000:.6f}, d_r,el = {el*1000:.6f} mm')
    # Ersatzkraft: T_1 aus Eigenform mit größter effektiver Masse, linear (z m gleich), λ = 1
    Sd1 = spek_d(T1); Fb2 = Sd1 * 30.0 * mf; de2 = F @ np.array([Fb2 / 2, Fb2 / 2])
    r1 = spek_e(T1) / Sd1
    for h, w in ((3, de2[0]), (6, de2[1])):
        d, el = ds(np.array([w]), lambda v: abs(v[0]), np.array([r1])); print(f'  Ersatzkraft Ebene {h}: d_e = {w*1000:.6f}, d_s = {d*1000:.6f}, d_s,el = {el*1000:.6f} mm')
    d, el = ds(np.array([de2[1] - de2[0]]), lambda v: abs(v[0]), np.array([r1])); print(f'  Ersatzkraft Geschoss 2: d_r = {d*1000:.6f} mm')

def sd_en(T, ag=1.0, S=1.15, TB=0.2, TC=0.6, TD=2.0, q=6.0, beta=0.2):
    if T <= TB: return ag * S * (2 / 3 + T / TB * (2.5 / q - 2 / 3))
    if T <= TC: return ag * S * 2.5 / q
    if T <= TD: return max(ag * S * 2.5 / q * TC / T, beta * ag)
    return max(ag * S * 2.5 / q * TC * TD / T ** 2, beta * ag)
def se_4(T, a, S, TB, TC, TD):
    if T <= TB: return a * S * (1 + T / TB * 1.5)
    if T <= TC: return a * S * 2.5
    if T <= TD: return a * S * 2.5 * TC / T
    return a * S * 2.5 * TC * TD / T ** 2
se_en = lambda T: se_4(T, 1.0, 1.15, 0.2, 0.6, 2.0)
begrenzung('t56f EN Typ 1, C, q = 6, Massen × 4 (Untergrenze β a_g)', 4.0, sd_en, se_en, 6.0)
begrenzung('t56h wie t56f ohne Begrenzung', 4.0, sd_en, se_en, 6.0, elastisch=False)
def sd_na(T):   # NA 2011 Zone 2 C-R, q = 1,5, T_B = 0,01
    if T <= 0.01: return 0.9 * (1 + T / 0.01 * (2.5 / 1.5 - 1))
    return 1.5 if T <= 0.3 else 1.5 * 0.3 / T
se_na = lambda T: se_4(T, 0.6, 1.5, 0.05, 0.3, 2.0)
begrenzung('t56g NA 2011 C-R, q = 1,5, Massen / 10, Anhang B', 0.1, sd_na, se_na, 1.5, qd_b=True, TC=0.3)
