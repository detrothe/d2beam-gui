# Sollwerte für t68 (Zeitintegration, Stufe 3: Stoßkörper).
#
# Unabhängig vom App-Code: Körper (Masse ms, Weg y in Stoßrichtung) und Tragwerk (Matrizen M, K) mit Runge-Kutta 4. Ordnung,
# Kontaktkraft F(s) mit s = y - u_k - g0, Entlastung elastisch oder plastisch mit k_e. Alles ohne Dämpfung.
#   a, b, e, f) starres Hindernis    c, d, g) Kragarm EI = 48000 kNm², L = 4 m, k = 2250 kN/m, mit Kopfmasse
#   h) Einfeldträger 8 m mit Stabmasse (4 Bernoulli-Elemente, konsistente Massen) und Eigengewicht als Ausgangszustand
#   j) schräger Stoß (60°) auf den Kragarm, Kopf mit 10 t: Längs- und Biegerichtung
#   k) Kragarm mit Fließgelenk am Fuß (c = 1e5 kNm/rad, M_y = 40 kNm), Kugel 0,5 t
# Aufruf: python3 t68_nachrechnung.py [Buchstaben]
import math
import sys

import numpy as np

G = 9.81


class Feder:
    def __init__(self, punkte, ke=None):
        self.p, self.ke, self.sm = [(0.0, 0.0)] + punkte, ke, 0.0

    def erst(self, s):
        if s <= 0.0:
            return 0.0
        p = self.p
        for i in range(1, len(p)):
            if s <= p[i][0] or i == len(p) - 1:
                return p[i - 1][1] + (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0]) * (s - p[i - 1][0])

    def kraft(self, s):
        if self.ke is None or s >= self.sm:
            return self.erst(s)
        return max(0.0, self.erst(self.sm) - self.ke * (self.sm - s))


def rechnen(ms, feder, g0, v0, grav, tend, h, k=0.0, mk=0.0, M=None, K=None, ort=None, werte=(), P_y=None):
    """mk > 0: Einmassenschwinger; M, K, ort: System mit getroffenem Freiheitsgrad; sonst starr"""
    if mk > 0.0:
        A, ie = [[k / mk]], [1.0 / mk]
        ort = 0
    elif M is not None:
        Mi = np.linalg.inv(M)
        A, ie = (Mi @ K).tolist(), Mi[:, ort].tolist()
    else:
        A, ie, ort = [], [], None
    n = len(ie)
    pl = [0.0]                                       # bleibende Verschiebung (nur mit P_y, elastisch-plastisch)
    x = [0.0] * (n + 1) + [0.0] * n + [v0]            # Wege (Tragwerk, y), Geschwindigkeiten

    def f(z):
        s = z[n] - g0 - (z[ort] if n else 0.0)
        F = feder.kraft(s)
        if P_y is not None:
            R = max(-P_y, min(P_y, k * (z[0] - pl[0])))
            return z[n + 1:] + [(F - R) / mk, grav - F / ms], F, s
        a = [ie[i] * F - sum(A[i][j] * z[j] for j in range(n)) for i in range(n)]
        return z[n + 1:] + a + [grav - F / ms], F, s

    aus = {'Fmax': (0.0, 0.0), 'smax': (0.0, 0.0), 'umax': (0.0, 0.0), 'umin': (0.0, 0.0), 'ymin_nach': (1e9, 0.0), 'kontakte': [], 't': {}}
    offen, t, m = None, 0.0, 2 * n + 2
    ns = round(tend / h)
    marken = {round(w / h): w for w in werte}
    imp = 0.0
    for i in range(ns + 1):
        d1, F, s = f(x)
        feder.sm = max(feder.sm, s)
        if P_y is not None and abs(k * (x[0] - pl[0])) > P_y:
            neu = x[0] - math.copysign(P_y / k, x[0] - pl[0])
            aus['E_hyst'] = aus.get('E_hyst', 0.0) + P_y * abs(neu - pl[0])
            pl[0] = neu
        if F > aus['Fmax'][0]:
            aus['Fmax'] = (F, t)
        if s > aus['smax'][0]:
            aus['smax'] = (s, t)
        u = x[ort] if n else 0.0
        if u > aus['umax'][0]:
            aus['umax'] = (u, t)
        if u < aus['umin'][0]:
            aus['umin'] = (u, t)
        if F > 0.0 and offen is None:
            offen = [t, x[-1], 0.0, 0.0]
        if offen is not None:
            offen[2] = max(offen[2], F)
            offen[3] += F * h
            if F <= 0.0:
                aus['kontakte'].append((offen[0], t - offen[0], offen[2], offen[3], offen[1], x[-1]))
                offen = None
        if aus['kontakte'] and x[n] < aus['ymin_nach'][0]:
            aus['ymin_nach'] = (x[n], t)
        if i in marken:
            aus['t'][marken[i]] = (u, x[n])
        d2 = f([x[j] + 0.5 * h * d1[j] for j in range(m)])[0]
        d3 = f([x[j] + 0.5 * h * d2[j] for j in range(m)])[0]
        d4 = f([x[j] + h * d3[j] for j in range(m)])[0]
        x = [x[j] + h / 6.0 * (d1[j] + 2 * d2[j] + 2 * d3[j] + d4[j]) for j in range(m)]
        t += h
    return aus


def zeigen(name, e, g0=0.0):
    print(name)
    print('  Fmax = %.4f kN bei %.4f s, smax = %.4f mm bei %.4f s' % (*e['Fmax'], e['smax'][0] * 1e3, e['smax'][1]))
    print('  u: max %.4f mm bei %.4f, min %.4f mm bei %.4f' % (e['umax'][0] * 1e3, e['umax'][1], e['umin'][0] * 1e3, e['umin'][1]))
    print('  Scheitel nach dem ersten Kontakt %.4f m über dem Berührpunkt' % (g0 - e['ymin_nach'][0]))
    for k in e['kontakte'][:6]:
        print('  Kontakt t = %.5f s, Dauer %.3f ms, Fmax %.3f kN, Impuls %.4f kNs, v %.4f -> %.4f m/s' % (k[0], k[1] * 1e3, *k[2:]))
    for t, (u, y) in e['t'].items():
        print('  t = %s: u = %.4f mm, y = %.4f m' % (t, u * 1e3, y))


PKW = [(0.1, 150.0), (0.6, 250.0), (0.9, 900.0)]
wahl = sys.argv[1] if len(sys.argv) > 1 else 'abcdefgh'
if 'a' in wahl:
    zeigen('a) Kugel 0,1 t, 1 m, starr, k = 1000', rechnen(0.1, Feder([(1.0, 1000.0)]), 1.0, 0.0, G, 1.2, 1e-5), 1.0)
if 'b' in wahl:
    zeigen('b) dasselbe, k_e = 4000', rechnen(0.1, Feder([(1.0, 1000.0)], 4000.0), 1.0, 0.0, G, 0.85, 1e-5), 1.0)
if 'c' in wahl:
    zeigen('c) Kugel 0,1 t, 0,5 m, auf 1 t', rechnen(0.1, Feder([(1.0, 20000.0)]), 0.5, 0.0, G, 0.45, 2e-6 * 2.5, k=2250.0, mk=1.0, werte=(0.35, 0.4, 0.45)), 0.5)
if 'd' in wahl:
    zeigen('d) Kugel 0,1 t, 0,5 m, auf 1e-4 t', rechnen(0.1, Feder([(1.0, 20000.0)]), 0.5, 0.0, G, 0.36, 2e-6, k=2250.0, mk=1e-4), 0.5)
    k = 1.0 / (1.0 / 2250.0 + 1.0 / 20000.0)
    d = 0.1 * G / k
    F = k * d * (1.0 + math.sqrt(1.0 + 2 * 0.5 / d))
    print('  Stoßfaktor: Fmax = %.4f kN, u_max = %.4f mm' % (F, F / 2250.0 * 1e3))
if 'e' in wahl:
    zeigen('e) Pkw linear, starr', rechnen(1.5, Feder([(1.0, 300.0)]), 0.0, 50 / 3.6, 0.0, 0.3, 1e-5))
if 'f' in wahl:
    zeigen('f) Pkw Polygon, starr', rechnen(1.5, Feder(PKW, 5000.0), 0.0, 50 / 3.6, 0.0, 0.3, 1e-5))
if 'g' in wahl:
    zeigen('g) Pkw Polygon, Kragarm mit 10 t', rechnen(1.5, Feder(PKW, 5000.0), 0.0, 50 / 3.6, 0.0, 0.6, 1e-5, k=2250.0, mk=10.0, werte=(0.05, 0.1, 0.3, 0.6)))
if 'h' in wahl:
    # QS der Testmodelle: EI = 48000, A = 0,12 m², Wichte 25 -> Eigengewicht 3 kN/m, µ = 0,3 t/m (d2beam: Masse = Wichte/10); Elementlänge 2 m
    EI, mu, l = 48000.0, 0.12 * 25.0 / 10.0, 2.0
    ke = EI / l ** 3 * np.array([[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]])
    me = mu * l / 420 * np.array([[156, 22 * l, 54, -13 * l], [22 * l, 4 * l * l, 13 * l, -3 * l * l], [54, 13 * l, 156, -22 * l], [-13 * l, -3 * l * l, -22 * l, 4 * l * l]])
    K, M = np.zeros((10, 10)), np.zeros((10, 10))
    for e in range(4):
        K[2 * e:2 * e + 4, 2 * e:2 * e + 4] += ke
        M[2 * e:2 * e + 4, 2 * e:2 * e + 4] += me
    frei = [1, 2, 3, 4, 5, 6, 7, 9]
    K, M = K[np.ix_(frei, frei)], M[np.ix_(frei, frei)]
    print('h) statisch w Mitte = %.4f mm, µ = %.6f t/m' % (5 * 3.0 * 8 ** 4 / 384 / EI * 1e3, mu))
    zeigen('h) Träger mit Stabmasse, Kugel 0,1 t aus 0,1 m, k = 20000', rechnen(0.1, Feder([(1.0, 20000.0)]), 0.1, 0.0, G, 0.6, 2e-5, M=M, K=K, ort=3, werte=(0.2, 0.3, 0.4, 0.5, 0.6)), 0.1)
if 'j' in wahl:
    c, s = math.cos(math.radians(60)), math.sin(math.radians(60))
    R = np.array([[c, -s], [s, c]])                   # Spalten: in Stoßrichtung, quer dazu
    Kn = R.T @ np.diag([3.6e6 / 4, 2250.0]) @ R
    zeigen('j) Kugel 0,1 t, v0 = 3 m/s unter 60°', rechnen(0.1, Feder([(1.0, 20000.0)]), 0.0, 3.0, 0.0, 0.1, 2e-6, M=10.0 * np.eye(2), K=Kn, ort=0, werte=(0.05, 0.1)))
if 'k' in wahl:
    k = 1.0 / (1.0 / 2250.0 + 16.0 / 1e5)
    e = rechnen(0.5, Feder([(1.0, 20000.0)]), 0.5, 0.0, G, 0.6, 5e-6, k=k, mk=10.0, P_y=10.0, werte=(0.35, 0.4, 0.5, 0.6))
    zeigen('k) Kugel 0,5 t aus 0,5 m, Fließgelenk', e, 0.5)
    print('  E_hyst im Gelenk = %.5f kNm' % e['E_hyst'])
