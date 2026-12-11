#!/usr/bin/env python3
"""Sollwerte für t43 (Schichtenstab nichtlinear nach Th. II. O., Art B von Kármán).

Rechteck 30/60, C30/37, 10 cm² B500B bei d = 55 cm (blank), Bezugsachse = ideelle Schwerachse; Querschnitt wie
in pruefen.py (_loese: κ und ε zu M, N unabhängig gelöst, ungerissen, solange es geht, sonst gerissen; das passt zu
monoton wachsenden Momenten unter Laststeigerung).
Balken auf zwei Lagern, Länge L, an n Stellen (Mittelpunktregel) gelöst:
  M(x) = q x (L − x)/2 − N (w + w0)       (Th. II. O.; N < 0 Druck; Th. I. O. ohne den letzten Term)
  κ(x) = κ(M, N),  w(x) = ∫ G(x, s) κ(s) ds  (Einflussfunktion des Einfeldträgers)
Fixpunktiteration für w; bei längs unverschieblichen Lagern zusätzlich N aus
  ∫ u' dx = ∫ (ε_Bezugsachse − w0' w' − ½ w'²) dx = 0   (Th. I. O.: ∫ ε dx = 0), Sekantenverfahren.
t43g (Wegsteuerung): q = λ q0, N = λ N0, zu vorgegebenem w in Feldmitte λ gesucht (balken_weg).
Aufruf aus dem Repo: python3 scripts/apptest/nachrechnung/t43_nachrechnung.py      (a–d, einige Minuten)
                     python3 scripts/apptest/nachrechnung/t43_nachrechnung.py g    (g, rund 20 Minuten)
"""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import pruefen as P   # noqa: E402


def eo_zu(k, N):
    # Dehnung der Oberkante zu κ und N (Einschluss; springt N an der Lage, gilt die gerissene Seite)
    lo, hi = -0.0035 - max(k, 0) * 0.6, 0.01
    for _ in range(80):
        mi = 0.5 * (lo + hi)
        if P._nm(mi, k)[0] > N:
            hi = mi
        else:
            lo = mi
    return hi


def m_zu(k, N):
    eo = eo_zu(k, N)
    Nq, Mo = P._nm(eo, k)
    return Mo - P._zr * Nq, eo


def loese(M, N):
    # schnell wie P._loese; sonst robust: ungerissen bis zum Rissmoment, darüber der ansteigende gerissene Ast
    try:
        return P._loese(M, (0.0, 0.0), N)
    except ValueError:
        pass
    k = 1e-5
    while m_zu(k, N)[0] < M:          # vom kleinen κ aus nach oben bis über M (über die Delle nach dem Reißen)
        k *= 1.05
        if k > 0.05:
            raise ValueError(f'Querschnitt ohne Lösung: M = {M}, N = {N}')
    lo, hi = k / 1.05, k
    # ist der Wert unter dem Rissmoment schon erreicht, ist hi der ungerissene Ast, sonst der gerissene
    for _ in range(60):
        mi = 0.5 * (lo + hi)
        if m_zu(mi, N)[0] < M:
            lo = mi
        else:
            hi = mi
    return m_zu(hi, N)[1], hi


def balken(L, q, N=0.0, w0m=0.0, fest=False, th2=True, n=120):
    h = L / n
    xs = [(i + 0.5) * h for i in range(n)]
    w0 = [4 * w0m * x * (L - x) / L ** 2 for x in xs]
    w0p = [4 * w0m * (L - 2 * x) / L ** 2 for x in xs]
    G = [[(s * (L - x) if s < x else x * (L - s)) / L * h for s in xs] for x in xs]
    Gx = [[(-s if s < x else L - s) / L * h for s in xs] for x in xs]
    w = [0.0] * n
    Nalt = rest_alt = None
    for it in range(1000):
        M = [q * x * (L - x) / 2 - (N * (w[i] + w0[i]) if th2 else 0.0) for i, x in enumerate(xs)]
        ek = [loese(Mi, N) for Mi in M]
        kap = [k for _, k in ek]
        wn = [sum(G[i][j] * kap[j] for j in range(n)) for i in range(n)]
        dw = max(abs(a - b) for a, b in zip(wn, w))
        w = [0.5 * (a + b) for a, b in zip(w, wn)] if th2 else wn
        if fest:
            wp = [sum(Gx[i][j] * kap[j] for j in range(n)) for i in range(n)]
            rest = sum(eo + P._zr * k - ((w0p[i] + 0.5 * wp[i]) * wp[i] if th2 else 0.0)
                       for i, (eo, k) in enumerate(ek)) * h
            if Nalt is None or rest == rest_alt:
                Nneu = N - 1.0e5 * rest
            else:
                Nneu = N - rest * (N - Nalt) / (rest - rest_alt)
            Nalt, rest_alt = N, rest
            N = N + 0.5 * (Nneu - N)
            if dw < 1e-10 and abs(rest) < 1e-12:
                break
        elif dw < 1e-10:
            break
    else:
        raise RuntimeError('keine Konvergenz')
    # w in Feldmitte (n gerade: Mittel der beiden mittleren Stellen, quadratisch extrapoliert)
    xm = L / 2
    wmid = sum(((s * (L - xm) if s < xm else xm * (L - s)) / L * h) * kap[j] for j, s in enumerate(xs))
    return wmid * 1000, N


def balken_weg(L, q0, N0, wm, n=120, lam=1.0):
    # Wegsteuerung: q = λ q0, N = λ N0, λ so, dass w in Feldmitte = wm [m] (Sekante in λ je Fixpunktschritt)
    h = L / n
    xs = [(i + 0.5) * h for i in range(n)]
    G = [[(s * (L - x) if s < x else x * (L - s)) / L * h for s in xs] for x in xs]
    gm = [((s * (L - L / 2) if s < L / 2 else L / 2 * (L - s)) / L * h) for s in xs]
    w = [wm * 4 * x * (L - x) / L ** 2 for x in xs]
    def mitte(la):
        kap = [loese(la * q0 * x * (L - x) / 2 - la * N0 * w[i], la * N0)[1] for i, x in enumerate(xs)]
        return sum(g * k for g, k in zip(gm, kap)), kap
    for it in range(300):
        l0, l1 = lam, lam * 1.001
        f0, kap = mitte(l0)
        f0 -= wm
        for _ in range(20):
            f1 = mitte(l1)[0] - wm
            if f1 == f0:
                break
            l0, l1, f0 = l1, l1 - f1 * (l1 - l0) / (f1 - f0), f1
            if abs(l1 - l0) < 1e-12:
                break
        lam = l1
        kap = mitte(lam)[1]
        wn = [sum(G[i][j] * kap[j] for j in range(n)) for i in range(n)]
        dw = max(abs(a - b) for a, b in zip(wn, w))
        w = [0.5 * (a + b) for a, b in zip(w, wn)]
        if dw < 1e-10:
            return lam
    raise RuntimeError('keine Konvergenz')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'g':
        lam = 0.5
        for wm in (0.020, 0.040, 0.052, 0.056):
            lam = balken_weg(10.0, 10.0, -1000.0, wm, lam=lam)
            print(f't43g: w Mitte = {wm * 1000:.1f} mm, λ = {lam:.5f}', flush=True)
        sys.exit(0)
    for name, kw in (('t43a', dict(L=10.0, q=10.0, N=-1500.0)),
                     ('t43b', dict(L=10.0, q=0.0, N=-1500.0, w0m=10.0 / 300)),
                     ('t43c', dict(L=6.0, q=30.0, fest=True)),
                     ('t43d', dict(L=6.0, q=30.0, fest=True, th2=False))):
        wm, N = balken(**kw)
        print(f'{name}: w Mitte = {wm:.4f} mm, N = {N:.2f} kN')
