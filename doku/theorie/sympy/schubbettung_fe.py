# Schubbettung, Kapitel 10.6: Wie gut ist die Annahme u = 0 (keine waagerechte Verschiebung im Boden)?
#
# Ebene FE-Rechnung (ebener Verzerrungszustand, bilineare Viereckelemente) einer Bodenschicht der Dicke H auf
# starrem Grund unter einem Streifen mit gleichmäßiger, schlaffer Last q (Breite B = 2a). Wegen der Symmetrie
# nur die rechte Hälfte, x = 0 ... X, z = 0 ... H (z nach unten).
#
#   (1) FE, u frei             : genaue Lösung (bis auf die Netzfeinheit)
#   (2) FE, u = 0 überall      : genau die Annahme von Vlasov, aber Phi(z) an jeder Stelle frei
#   (3) Zwei-Parameter-Modell  : Phi = 1 - z/H (Pasternak), k0 = Es/H, k1 = G H/3, je m Breite
#
# Ausgabe: Setzungen in der Mitte und am Rand, größte waagerechte Verschiebung an der Oberfläche,
# Datei ../bilder/boden_fe_daten.json für das Bild in Abschnitt 10.6 (gen_bilder.py liest sie).
#
# Aufruf: python3 schubbettung_fe.py   (braucht nur numpy, Laufzeit einige Sekunden)
import json
import os
import numpy as np

E, nu = 8000.0, 0.33          # kN/m², Boden
H, a, X = 5.0, 5.0, 30.0      # Schichtdicke, halbe Lastbreite, Länge des Ausschnitts (m)
q = 100.0                     # kN/m²
h = 0.25                      # Elementgröße (m)

nx, nz = int(round(X / h)), int(round(H / h))
xs = np.linspace(0.0, X, nx + 1)
zs = np.linspace(0.0, H, nz + 1)


def nid(i, j):                # Knoten (i in x, j in z)
    return j * (nx + 1) + i


nn = (nx + 1) * (nz + 1)
c = E / ((1 + nu) * (1 - 2 * nu))
D = c * np.array([[1 - nu, nu, 0], [nu, 1 - nu, 0], [0, 0, (1 - 2 * nu) / 2]])

# Elementsteifigkeit eines Rechtecks h x h (2x2 Gauß), Knoten 0..3 gegen den Uhrzeigersinn im (x, z)-System
gp = [-1 / np.sqrt(3), 1 / np.sqrt(3)]
xi_n = np.array([-1, 1, 1, -1])
et_n = np.array([-1, -1, 1, 1])
Ke = np.zeros((8, 8))
for xi in gp:
    for et in gp:
        dNdxi = 0.25 * xi_n * (1 + et_n * et)
        dNdet = 0.25 * et_n * (1 + xi_n * xi)
        dNdx, dNdz = dNdxi * 2 / h, dNdet * 2 / h
        Bm = np.zeros((3, 8))
        Bm[0, 0::2] = dNdx
        Bm[1, 1::2] = dNdz
        Bm[2, 0::2] = dNdz
        Bm[2, 1::2] = dNdx
        Ke += Bm.T @ D @ Bm * (h / 2) ** 2

nd = 2 * nn
K = np.zeros((nd, nd))
for j in range(nz):
    for i in range(nx):
        n = [nid(i, j), nid(i + 1, j), nid(i + 1, j + 1), nid(i, j + 1)]
        dofs = np.array([[2 * k, 2 * k + 1] for k in n]).ravel()
        K[np.ix_(dofs, dofs)] += Ke

F = np.zeros(nd)
for i in range(nx):            # Streifenlast an der Oberfläche j = 0, z nach unten, also +z
    xm = 0.5 * (xs[i] + xs[i + 1])
    if xm < a:
        F[2 * nid(i, 0) + 1] += q * h / 2
        F[2 * nid(i + 1, 0) + 1] += q * h / 2


def loesen(u_null):
    fest = set()
    for i in range(nx + 1):                    # starrer Grund
        fest |= {2 * nid(i, nz), 2 * nid(i, nz) + 1}
    for j in range(nz + 1):                    # Symmetrie und ferner Rand: u = 0
        fest |= {2 * nid(0, j), 2 * nid(nx, j)}
    if u_null:
        fest |= {2 * k for k in range(nn)}
    frei = np.array(sorted(set(range(nd)) - fest))
    d = np.zeros(nd)
    d[frei] = np.linalg.solve(K[np.ix_(frei, frei)], F[frei])
    u = d[0::2].reshape(nz + 1, nx + 1)
    w = d[1::2].reshape(nz + 1, nx + 1)
    return u, w


u1, w1 = loesen(False)
u2, w2 = loesen(True)

# Zwei-Parameter-Modell, Streifenlast ohne Balken: k0 w - k1 w'' = q (|x| < a), = 0 außerhalb
Es = E * (1 - nu) / ((1 + nu) * (1 - 2 * nu))
G = E / (2 * (1 + nu))
k0, k1 = Es / H, G * H / 3
lam = np.sqrt(k0 / k1)


def w_pasternak(x):
    x = np.abs(x)
    innen = q / k0 * (1 - np.exp(-lam * a) * np.cosh(lam * x))
    aussen = q / k0 * np.sinh(lam * a) * np.exp(-lam * x)
    return np.where(x <= a, innen, aussen)


w3 = w_pasternak(xs)
ia = int(round(a / h))
print(f"Es = {Es:.1f} kN/m², G = {G:.1f} kN/m², k0 = {k0:.1f} kN/m², k1 = {k1:.1f} kN, 1/lambda = {1/lam:.3f} m")
print(f"{'':28s}{'Mitte':>10s}{'Rand':>10s}{'x = 2a':>10s}   [mm]")
for name, w in (("FE, u frei", w1[0]), ("FE, u = 0", w2[0]), ("Zwei-Parameter (linear)", w3)):
    print(f"{name:28s}{1000*w[0]:10.2f}{1000*w[ia]:10.2f}{1000*w[2*ia]:10.2f}")
iu = int(np.argmax(np.abs(u1[0])))
print(f"FE, u frei: größte waagerechte Verschiebung an der Oberfläche u = {1000*u1[0, iu]:.2f} mm bei x = {xs[iu]:.2f} m"
      f" ({100*abs(u1[0, iu])/w1[0, 0]:.0f} % der Setzung in der Mitte)")
umax = np.max(np.abs(u1))
jj, ii = np.unravel_index(np.argmax(np.abs(u1)), u1.shape)
print(f"FE, u frei: größte waagerechte Verschiebung im Boden u = {1000*u1[jj, ii]:.2f} mm bei x = {xs[ii]:.2f} m,"
      f" z = {zs[jj]:.2f} m")

# Daten für das Bild: Oberfläche und Verschiebungen im Feld (gröberes Raster)
st = 2
daten = {
    'a': a, 'H': H, 'X': 15.0, 'q': q,
    'x': [round(v, 3) for v in xs if v <= 15.0 + 1e-9],
    'w_frei': [round(1000 * v, 3) for v, x in zip(w1[0], xs) if x <= 15.0 + 1e-9],
    'u_frei': [round(1000 * v, 3) for v, x in zip(u1[0], xs) if x <= 15.0 + 1e-9],
    'w_u0': [round(1000 * v, 3) for v, x in zip(w2[0], xs) if x <= 15.0 + 1e-9],
    'w_zp': [round(1000 * v, 3) for v, x in zip(w3, xs) if x <= 15.0 + 1e-9],
    'feld': [[round(xs[i], 3), round(zs[j], 3), round(1000 * u1[j, i], 3), round(1000 * w1[j, i], 3)]
             for j in range(0, nz + 1, st) for i in range(0, nx + 1, st) if xs[i] <= 15.0 + 1e-9],
}
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bilder', 'boden_fe_daten.json')
with open(ziel, 'w', encoding='utf-8') as f:
    json.dump(daten, f)
print("geschrieben:", os.path.normpath(ziel))
