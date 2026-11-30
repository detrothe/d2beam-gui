"""Unabhängige Nachrechnung von Modell t12 (feste_modelle/t12_th2_schiefstellung_knotenverf.d2beam):
Th. II. O., Schiefstellung aus 1. Eigenform, vorgegebene Knotenverschiebung an einem freien Knoten.
Liefert die Sollwerte für pruefen.py (mit n = 1, gleiche Elementteilung wie die App).

Eigenes FE-Programm (numpy), Theorie nach d2beam-Theoriehandbuch:
- Timoshenko-Balken (IPE mit Schubfaktor 0,385), TQ schubstarr
- linearisierte Th. II. O.: k_II = k + N k_sigma, N je Element = Mittelwert, Zug -> 0, Iteration
- Schiefstellung: 1. Knickeigenform mit N aus Th. I. O., größter Betrag aller Freiheitsgrade = 10 mm bzw. mrad,
  Vorzeichen wie Th.-I.-O.-Verschiebung an dieser Stelle; Ersatzlast N k_sigma delta0 ab Schritt 1
- K2: ux(Knoten 3) = 20 mm vorgegeben (Freiheitsgrad festgehalten, auch in der Knickeigenform)
Aufruf: python3 t12_nachrechnung.py [n] [frei]
  n   = Elemente je Stababschnitt (1 = wie App, 8 oder mehr = praktisch exakt)
  frei = Knickeigenform in K2 ohne festgehaltene Vorgabe (Verhalten der App bis V3.1.1)
"""
import sys
import numpy as np

n_teil = int(sys.argv[1]) if len(sys.argv) > 1 else 1
FIX_EIG = not (len(sys.argv) > 2 and sys.argv[2] == 'frei')   # ab V3.1.2 wie die App: Vorgabe auch in der Knickeigenform festgehalten

# Querschnitte: E [kN/m2], I [m4], A [m2], As [m2] (0 = schubstarr), nu
qs = {
    'TQ':  dict(E=30000e3, I=42976.19e-8, A=700e-4, kap=0.0, nu=0.3),
    'IPE': dict(E=210000e3, I=1940e-8, A=28.5e-4, kap=0.385, nu=0.3),
}

# Knoten (x, z) globales System: x rechts, z unten
knoten = [(0.0, 0.0), (0.0, -3.0), (5.0, -3.0), (5.0, 4.0), (5.0, -1.0)]   # 5 = Einzellastpunkt
# Stababschnitte: (Knoten a, Knoten e, Querschnitt, Streckenlast q in lokal z)
abschnitte = [
    (0, 1, 'TQ', 5.0),     # Stab 1
    (2, 4, 'TQ', 0.0),     # Stab 2, 0..2 m
    (4, 3, 'TQ', 0.0),     # Stab 2, 2..7 m
    (1, 2, 'IPE', 0.0),    # Stab 3
]
namen = ['1', '2.1', '2.2', '3']

# feinere Teilung: Zwischenknoten anhängen
elemente = []   # (a, e, qs, q, abschnitt)
for ia, (a, e, q_name, q) in enumerate(abschnitte):
    xa, za = knoten[a]; xe, ze = knoten[e]
    kette = [a]
    for k in range(1, n_teil):
        knoten.append((xa + (xe - xa) * k / n_teil, za + (ze - za) * k / n_teil))
        kette.append(len(knoten) - 1)
    kette.append(e)
    for k in range(n_teil):
        elemente.append((kette[k], kette[k + 1], q_name, q, ia))

nk = len(knoten)
ndof = 3 * nk
gelagert = [0 * 3 + 0, 0 * 3 + 1, 3 * 3 + 0, 3 * 3 + 1]   # Knoten 1 und 4: ux, uz

F_knoten = np.zeros(ndof)
F_knoten[2 * 3 + 1] += 1000.0    # Knoten 3: Pz = 1000 kN (nach unten)
F_knoten[4 * 3 + 0] += 45.0      # Einzellast 45 kN global x am Punkt (5, -1)


def geo(a, e):
    xa, za = knoten[a]; xe, ze = knoten[e]
    L = np.hypot(xe - xa, ze - za)
    c, s = (xe - xa) / L, (ze - za) / L
    return L, c, s


def T_mat(c, s):
    t = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1.0]])
    T = np.zeros((6, 6)); T[:3, :3] = t; T[3:, 3:] = t
    return T


def k_lokal(L, p):
    E, I, A = p['E'], p['I'], p['A']
    EI, EA = E * I, E * A
    if p['kap'] > 0:
        G = E / (2 * (1 + p['nu'])); eta = EI / (G * p['kap'] * A)
    else:
        eta = 0.0
    psi = 1.0 / (1.0 + 12 * eta / L**2)
    k = np.zeros((6, 6))
    k[0, 0] = k[3, 3] = EA / L; k[0, 3] = k[3, 0] = -EA / L
    b = EI / L**3 * np.array([
        [12 * psi, -6 * psi * L, -12 * psi, -6 * psi * L],
        [-6 * psi * L, (1 + 3 * psi) * L**2, 6 * psi * L, (3 * psi - 1) * L**2],
        [-12 * psi, 6 * psi * L, 12 * psi, 6 * psi * L],
        [-6 * psi * L, (3 * psi - 1) * L**2, 6 * psi * L, (1 + 3 * psi) * L**2]])
    ks = 1.0 / (60 * L) * np.array([
        [60 + 12 * psi**2, -6 * psi**2 * L, -(60 + 12 * psi**2), -6 * psi**2 * L],
        [-6 * psi**2 * L, (5 + 3 * psi**2) * L**2, 6 * psi**2 * L, (3 * psi**2 - 5) * L**2],
        [-(60 + 12 * psi**2), 6 * psi**2 * L, 60 + 12 * psi**2, 6 * psi**2 * L],
        [-6 * psi**2 * L, (3 * psi**2 - 5) * L**2, 6 * psi**2 * L, (5 + 3 * psi**2) * L**2]])
    idx = [1, 2, 4, 5]
    ksig = np.zeros((6, 6))
    for i in range(4):
        for j in range(4):
            k[idx[i], idx[j]] = b[i, j]
            ksig[idx[i], idx[j]] = ks[i, j]
    return k, ksig


def p_last(L, q):
    # arbeitsäquivalente Knotenlasten der konstanten Querlast q (lokal z), Konvention II, phi = -w'
    return np.array([0, q * L / 2, -q * L**2 / 12, 0, q * L / 2, q * L**2 / 12])


EL = []
for (a, e, qn, q, ia) in elemente:
    L, c, s = geo(a, e)
    k, ksig = k_lokal(L, qs[qn])
    EL.append(dict(a=a, e=e, L=L, T=T_mat(c, s), k=k, ksig=ksig, p=p_last(L, q),
                   dofs=[3 * a, 3 * a + 1, 3 * a + 2, 3 * e, 3 * e + 1, 3 * e + 2], ia=ia))


def loesen(N, delta0_glob, vorgabe):
    """vorgabe: dict dof -> Wert (gelagert = 0). Gibt u (global) und Element-Endkräfte (lokal, Konv. II) zurück"""
    K = np.zeros((ndof, ndof)); R = F_knoten.copy()
    for el, n in zip(EL, N):
        kII = el['k'] + n * el['ksig']
        T = el['T']
        K[np.ix_(el['dofs'], el['dofs'])] += T.T @ kII @ T
        R[el['dofs']] += T.T @ el['p']
        if delta0_glob is not None:
            d0 = T @ delta0_glob[el['dofs']]
            R[el['dofs']] -= T.T @ (n * el['ksig'] @ d0)
    fest = dict.fromkeys(gelagert, 0.0); fest.update(vorgabe)
    frei = [i for i in range(ndof) if i not in fest]
    u = np.zeros(ndof)
    for i, v in fest.items(): u[i] = v
    fi = list(fest)
    u[frei] = np.linalg.solve(K[np.ix_(frei, frei)], R[frei] - K[np.ix_(frei, fi)] @ u[fi])
    reakt = K @ u - R      # Auflager- bzw. erforderliche Knotenkräfte
    f = []
    for el, n in zip(EL, N):
        T = el['T']; d = T @ u[el['dofs']]
        fe = (el['k'] + n * el['ksig']) @ d - el['p']
        if delta0_glob is not None:
            fe += n * el['ksig'] @ (T @ delta0_glob[el['dofs']])
        f.append(fe)
    return u, f, reakt, K


def normalkraft(f):
    # Konvention I: N(0) = -Fa, N(L) = Fe; Mittelwert, Zug -> 0
    return [min(0.0, (-fe[0] + fe[3]) / 2) for fe in f]


def eigen(N, vorgabe_fix):
    Ks = np.zeros((ndof, ndof)); K = np.zeros((ndof, ndof))
    for el, n in zip(EL, N):
        T = el['T']
        K[np.ix_(el['dofs'], el['dofs'])] += T.T @ el['k'] @ T
        Ks[np.ix_(el['dofs'], el['dofs'])] += T.T @ (n * el['ksig']) @ T
    fest = set(gelagert) | (set(vorgabe_fix) if FIX_EIG else set())
    frei = [i for i in range(ndof) if i not in fest]
    A = np.linalg.solve(K[np.ix_(frei, frei)], -Ks[np.ix_(frei, frei)])
    w, V = np.linalg.eig(A)
    w = np.real(w); i = np.argmax(w)
    v = np.zeros(ndof); v[frei] = np.real(V[:, i])
    return 1.0 / w[i], v


def kombination(name, vorgabe):
    N0 = [0.0] * len(EL)
    u1, f1, _, _ = loesen(N0, None, vorgabe)            # Schritt 0: Th. I. O.
    N = normalkraft(f1)
    alpha0, v = eigen(N, vorgabe)
    frei = [i for i in range(ndof) if i not in gelagert]
    ieq = max(frei, key=lambda i: abs(v[i]))
    faktor = np.sign(u1[ieq] or 1.0) * np.sign(v[ieq]) * 0.010 / abs(v[ieq])
    d0 = v * faktor
    for it in range(100):
        u, f, reakt, _ = loesen(N, d0, vorgabe)
        Nn = normalkraft(f)
        if max(abs(a - b) for a, b in zip(Nn, N)) < 1e-10:
            break
        N = Nn
    alpha_end, _ = eigen(N, vorgabe)
    return dict(u=u, f=f, reakt=reakt, alpha0=alpha0, alpha=alpha_end, ieq=ieq, iter=it, d0max=abs(d0[ieq]))


def ausgabe(name, r):
    print(f'=== {name}  (n_teil={n_teil}, Iterationen {r["iter"]}, alpha_cr Schritt0 = {r["alpha0"]:.3f}, '
          f'am Ende = {r["alpha"]:.3f}, Schiefstellung max bei DOF {r["ieq"]} (Knoten {r["ieq"]//3+1}, '
          f'{"ux uz phi".split()[r["ieq"]%3]}))')
    print('Knoten  ux[mm]   uz[mm]   phi[mrad]')
    for i in range(5):
        u = r['u']
        print(f'{i+1:4d} {u[3*i]*1000:9.2f} {u[3*i+1]*1000:8.2f} {u[3*i+2]*1000:9.2f}')
    print('Reaktionen  Knoten 1: Ax={:.2f} Az={:.2f} | Knoten 4: Ax={:.2f} Az={:.2f} | Knoten 3: Fx={:.2f}'.format(
        r['reakt'][0], r['reakt'][1], r['reakt'][9], r['reakt'][10], r['reakt'][6]))
    print('Abschnitt  Na      Va      Ma      Ne      Ve      Me   (Konvention I)')
    for ia in range(4):
        els = [j for j, el in enumerate(EL) if el['ia'] == ia]
        fa, fe = r['f'][els[0]], r['f'][els[-1]]
        print(f'{namen[ia]:>5s} {-fa[0]:8.2f} {-fa[1]:7.2f} {-fa[2]:8.2f} {fe[3]:8.2f} {fe[4]:7.2f} {fe[5]:8.2f}')


ausgabe('Kombination 1 (LF 1)', kombination('K1', {}))
ausgabe('Kombination 2 (LF 1 + LF 2, ux3 = 20 mm)', kombination('K2', {2 * 3 + 0: 0.020}))
