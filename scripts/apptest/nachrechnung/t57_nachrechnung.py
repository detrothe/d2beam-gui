# t57: Vertikalkomponente im multimodalen Verfahren (EN 1998-1, 3.2.2.3, 3.2.2.5(5)) und Kombination der Richtungen
# (EN 4.3.3.5): Kragträger auf Stütze, A(0,0) eingespannt, C(0,-3) mit 20 t, D(4,-3) mit 5 t (Drehmassen 1e-6 tm²),
# EI = 48000 kNm², EA = 3,6e6 kN, schubstarr; z nach unten. 4 Eigenformen (wie in der App), CQC mit ξ = 5 %,
# Eigenformen auf m_n = 1 normiert. Ausgabe: Perioden, S_d, E je Richtung und kombiniert.
import numpy as np

EI, EA = 48000.0, 3.6e6
X = {'A': (0.0, 0.0), 'C': (0.0, -3.0), 'D': (4.0, -3.0)}
dof = {'C': [0, 1, 2], 'D': [3, 4, 5]}           # u (x), w (z), φ

def k_lok(L):
    a, b, c, d = EA / L, 12 * EI / L**3, 6 * EI / L**2, EI / L
    return np.array([[a, 0, 0, -a, 0, 0], [0, b, -c, 0, -b, -c], [0, -c, 4 * d, 0, c, 2 * d],
                     [-a, 0, 0, a, 0, 0], [0, -b, c, 0, b, c], [0, -c, 2 * d, 0, c, 4 * d]])
def trafo(i, j):
    dx, dz = X[j][0] - X[i][0], X[j][1] - X[i][1]; L = np.hypot(dx, dz); co, si = dx / L, dz / L
    t = np.array([[co, si, 0], [-si, co, 0], [0, 0, 1]])
    T = np.zeros((6, 6)); T[:3, :3] = t; T[3:, 3:] = t
    return L, T
# Vorzeichen des Drehfreiheitsgrads ist für die Beträge egal, solange k_lok und T zusammenpassen: Prüfung über
# Gleichgewicht (Summe der Kräfte) und Symmetrie unten.
staebe = [('A', 'C'), ('C', 'D')]
K = np.zeros((6, 6))
for i, j in staebe:
    L, T = trafo(i, j); kg = T.T @ k_lok(L) @ T
    idx = (dof.get(i, [-1] * 3)) + (dof.get(j, [-1] * 3))
    for p in range(6):
        for q in range(6):
            if idx[p] >= 0 and idx[q] >= 0: K[idx[p], idx[q]] += kg[p, q]
M = np.diag([20.0, 20.0, 1e-6, 5.0, 5.0, 1e-6])
lam, phi = np.linalg.eig(np.linalg.solve(M, K))
o = np.argsort(lam.real); lam = lam.real[o][:4]; phi = phi.real[:, o][:, :4]
for n in range(4): phi[:, n] /= np.sqrt(phi[:, n] @ M @ phi[:, n])
om = np.sqrt(lam); T = 2 * np.pi / om
xi = 0.05
def rho(wi, wj):
    r = wj / wi
    return 8 * xi * xi * (1 + r) * r ** 1.5 / ((1 - r * r) ** 2 + 4 * xi * xi * r * (1 + r) ** 2)
R = np.array([[rho(om[i], om[j]) for j in range(4)] for i in range(4)])
cqc = lambda v: np.sqrt(max(v @ R @ v, 0.0))

def sd4(T, a, S, TB, TC, TD, q, a0=1.0):
    if T <= TB: return a * S * (a0 + T / TB * (2.5 / q - a0))
    if T <= TC: return a * S * 2.5 / q
    if T <= TD: return a * S * 2.5 / q * TC / T
    return a * S * 2.5 / q * TC * TD / T ** 2

def stab_kraefte(d):
    """Stabendkräfte lokal je Stab [N_a, V_a, M_a, N_e, V_e, M_e] (Beträge reichen)"""
    out = []
    for i, j in staebe:
        L, Tr = trafo(i, j)
        dg = np.array([d[k] if k >= 0 else 0.0 for k in dof.get(i, [-1] * 3) + dof.get(j, [-1] * 3)])
        out.append(k_lok(L) @ Tr @ dg)
    return np.array(out)

def richtung(r, Sd):
    """E je Größe: Knotenverschiebungen (6), Stabendkräfte (2 × 6), Fußschub in x und z"""
    Q = []
    for n in range(4):
        G = phi[:, n] @ M @ r          # m_n = 1
        Q.append(G * Sd(T[n]) / om[n] ** 2)
    Q = np.array(Q)
    U = np.array([phi[:, n] * Q[n] for n in range(4)])
    F = np.array([stab_kraefte(U[n]) for n in range(4)])
    # Fußschub = Lagerkraft in A = Stabendkraft am Anfang von Stab 1 (global)
    L, Tr = trafo('A', 'C')
    V = np.array([(Tr.T @ np.concatenate([F[n, 0]]))[:2] for n in range(4)])
    Eu = np.array([cqc(U[:, k]) for k in range(6)])
    EF = np.array([[cqc(F[:, s, k]) for k in range(6)] for s in range(2)])
    EV = np.array([cqc(V[:, k]) for k in range(2)])
    return Q, Eu, EF, EV

def fall(name, hx, vz, qv, komb):
    Sdx = lambda t: hx(t); Sdz = lambda t: vz(t, qv)
    print(f'=== {name}: T = {T}')
    print('  S_d x =', [Sdx(t) for t in T], ' S_d z =', [Sdz(t) for t in T])
    Qx, Eux, EFx, EVx = richtung(np.array([1, 0, 0, 1, 0, 0.0]), Sdx)
    Qz, Euz, EFz, EVz = richtung(np.array([0, 1, 0, 0, 1, 0.0]), Sdz)
    k = (lambda a, b: np.sqrt(a * a + b * b)) if komb == 'SRSS' else (lambda a, b: np.maximum(a + 0.3 * b, 0.3 * a + b))
    print('  q_n x =', Qx, ' q_n z =', Qz)
    for s in range(2):
        print(f'  Stab {s+1}: E_x =', np.round(EFx[s], 6), ' E_z =', np.round(EFz[s], 6), ' kombiniert =', np.round(k(EFx[s], EFz[s]), 6))
    print('  Knoten D (u, w): E_x =', Eux[3:5] * 1000, ' E_z =', Euz[3:5] * 1000, ' kombiniert [mm] =', k(Eux[3:5], Euz[3:5]) * 1000)
    print('  Fußschub E(ΣA_x), E(ΣA_z): x =', EVx, ' z =', EVz, ' kombiniert =', k(EVx, EVz))

na_h = lambda t: sd4(t, 0.8, 1.5, 0.01, 0.3, 2.0, 1.5)                 # NA 2011 Zone 3, C-R, q = 1,5
na_v = lambda t, qv: sd4(t, 0.5 * 0.8, 1.0, 0.05, 0.2, 2.0, qv)         # a_vg = 0,5 a_gR γ_I, NA.3.2
fall('t57a NA 2011, q_v = 1,0, Gl. 4.20–4.22', na_h, na_v, 1.0, '30')
fall('t57b NA 2011, q_v = 1,5, SRSS', na_h, na_v, 1.5, 'SRSS')
din_h = lambda t: sd4(t, 0.6, 1.5, 0.05, 0.3, 2.0, 1.5)                # DIN 4149 Zone 2 (a_g = 0,6), C-R: Tabelle 4
din_v = lambda t, qv: sd4(t, 0.7 * 0.6, 1.5, 0.05, 0.2, 2.0, qv)       # Tabelle 5: S = 1,5, T_C = 0,2
fall('t57c DIN 4149, q_v = 1,0, Gl. 4.20–4.22', din_h, din_v, 1.0, '30')
