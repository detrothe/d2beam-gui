#!/usr/bin/env python3
"""Nachrechnung zu t64 (Spannglied ohne Verbund nach Th. II. O., Stufe P3c), unabhängig vom Elementansatz:
Einfeldträger 10 m, Rechteck 30/60, Beton linear ohne Zug (E = 33000), Betonstahl 10 cm² bei z = 0,25 m, gerades
Spannglied 10 cm² bei z = 0,20 m. Gleichgewicht am verformten System M(x) = q x (L − x)/2 + N (w + w0), κ(M, N, P)
aus dem Querschnitt, w durch zweimaliges Integrieren, σ_p = f_p(σ_p0/E_p + (Δ_p − Δ_ref)/L), Δ_p = ∫ (ε0 + z_p κ) dx."""
import numpy as np

L, zp, Ep = 10.0, 0.2, 195000.0
n = 400
x = np.linspace(0, L, n + 1)
h = L / n
simpson = np.where(np.arange(n + 1) % 2 == 1, 4.0, 2.0); simpson[0] = simpson[-1] = 1.0
simpson *= h / 3


def rest(e0, k, N, M, P):
    """Rest der beiden Gleichgewichtsbedingungen [MN, MNm]; N Druck positiv"""
    a, b = np.full_like(k, -0.3), np.full_like(k, 0.3)
    kk = np.where(np.abs(k) > 1e-15, k, 1e-15)
    zn = np.clip(-e0 / kk, -0.3, 0.3)
    b = np.where(kk > 0, zn, b); a = np.where(kk < 0, zn, a)
    Nc = 33000 * 0.3 * (e0 * (b - a) + k * (b ** 2 - a ** 2) / 2)
    Mc = 33000 * 0.3 * (e0 * (b ** 2 - a ** 2) / 2 + k * (b ** 3 - a ** 3) / 3)
    es = e0 + 0.25 * k
    Fs = 1e-3 * (200000 * es - 33000 * np.minimum(es, 0.0))
    return Nc + Fs + P + N, Mc + 0.25 * Fs + P * zp - M


def querschnitt(M, N, P, start):
    e0, k = start[0].copy(), start[1].copy()
    for _ in range(200):
        f1, f2 = rest(e0, k, N, M, P)
        if np.max(np.abs(f1) + np.abs(f2)) < 1e-12: return e0, k
        d = 1e-9
        a1, a2 = rest(e0 + d, k, N, M, P); b1, b2 = rest(e0, k + d, N, M, P)
        a, c, b, e = (a1 - f1) / d, (a2 - f2) / d, (b1 - f1) / d, (b2 - f2) / d
        det = a * e - b * c
        de, dk = (-e * f1 + b * f2) / det, (c * f1 - a * f2) / det
        t = np.ones_like(k); alt = np.abs(f1) + np.abs(f2)
        for _ in range(14):
            g1, g2 = rest(e0 + t * de, k + t * dk, N, M, P)
            t = np.where(np.abs(g1) + np.abs(g2) < alt, t, t / 2)
        e0, k = e0 + t * de, k + t * dk
    raise ValueError('Querschnitt: keine Lösung')


def biegelinie(k):
    """w aus w'' = −κ, w(0) = w(L) = 0 (Simpson-genaue Integration über Teilintervalle mit Parabeln)"""
    def summe(f):
        s = np.zeros(n + 1)
        fm = np.empty(n)                              # Wert in der Mitte aus der Parabel durch drei Punkte
        fm[:-1] = (3 * f[:-2] + 6 * f[1:-1] - f[2:]) / 8
        fm[-1] = (3 * f[-1] + 6 * f[-2] - f[-3]) / 8
        s[1:] = np.cumsum(h / 6 * (f[:-1] + 4 * fm + f[1:]))
        return s
    w = summe(summe(-k))
    return w - w[-1] * x / L


def traeger(q, N, sp, w0, start, w=None):
    """q [kN/m], N [kN] Druck, σ_p [N/mm²]; Δ_p [m], w [m]"""
    w = np.zeros(n + 1) if w is None else w
    for _ in range(500):
        M = (q * x * (L - x) / 2 + N * (w + w0)) / 1000
        start = querschnitt(M, N / 1000, sp / 1000, start)
        neu = biegelinie(start[1])
        diff = np.max(np.abs(neu - w)); w = neu
        if diff < 1e-12: break
    else: raise ValueError('Th. II. O.: keine Konvergenz')
    return float(np.sum(simpson * (start[0] + zp * start[1]))), w, start


def traeger_ziel(lasten, sp, w0, wm, start, w, lam):
    """wie traeger, aber w(L/2) = wm vorgegeben und λ gesucht (auch hinter dem Höchstwert); lasten(λ) = q, N"""
    for _ in range(500):
        def f(la):
            q, N = lasten(la)
            r = querschnitt((q * x * (L - x) / 2 + N * (w + w0)) / 1000, N / 1000, sp / 1000, start)
            return biegelinie(r[1])[n // 2] - wm, r
        a, b = lam, lam + 1e-3
        fa, fb = f(a)[0], f(b)[0]
        for _ in range(40):
            if abs(fb) < 1e-13 or fa == fb: break
            a, b, fa = b, b - fb * (b - a) / (fb - fa), fb
            fb = f(b)[0]
        lam, start = b, f(b)[1]
        neu = biegelinie(start[1])
        diff = np.max(np.abs(neu - w)); w = neu
        if diff < 1e-12: break
    else: raise ValueError('Zielwert: keine Konvergenz')
    return float(np.sum(simpson * (start[0] + zp * start[1]))), w, start, lam


def fp(eps):
    e = 1600 / Ep
    return Ep * eps if eps <= e else 1600 + 260 / (0.035 - e) * (eps - e)


def sekante(f, a, b, tol=1e-7):
    fa, fb = f(a), f(b)
    for _ in range(50):
        if abs(fb) < tol: return b
        a, b, fa = b, b - fb * (b - a) / (fb - fa), fb
        fb = f(b)
    raise ValueError('Sekante: keine Konvergenz')


START = (np.full(n + 1, -1e-4), np.full(n + 1, 1e-5))
if __name__ == '__main__':
    s0 = 1000.0
    w0 = 0.02 * 4 * x / L * (1 - x / L)
    # e/f: K1 = P + g (15) + Vorverformung 20 mm, K2 = + q (20) + N (800)
    D1, w1, st = traeger(15, 0, s0, w0, START)
    letzt = {}
    def f(sp):
        letzt['r'] = traeger(35, 800, sp, w0, st)
        return fp(s0 / Ep + (letzt['r'][0] - D1) / L) - sp
    sp = sekante(f, s0, s0 + 50)
    print(f't64e/f: w1 = {w1[n // 2] * 1000:.4f} mm, σ_p = {sp:.4f}, w2 = {letzt["r"][1][n // 2] * 1000:.4f} mm')
    # g: K1 = P + g (15), K2: λ (q = 5 kN/m und N = 2000 kN) mit Wegsteuerung bis zum Zielwert
    lasten = lambda la: (15 + 5 * la, 2000 * la)
    D1, w1, st1 = traeger(15, 0, s0, 0 * x, START)
    st, w, lam, sp = st1, w1, 1.0, s0
    for wm in range(10, 161, 10):
        def f(s):
            letzt['r'] = traeger_ziel(lasten, s, 0 * x, wm / 1000, st, w, lam)
            return fp(s0 / Ep + (letzt['r'][0] - D1) / L) - s
        sp = sekante(f, sp, sp + 5)
        _, w, st, lam = letzt['r']
        print(f't64g: w = {wm} mm: λ = {lam:.5f}, σ_p = {sp:.4f}')
