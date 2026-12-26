# Sollwerte für t96 (künstliches Beben aus dem Antwortspektrum, V3.22.0).
#
# Der Generator ist nach doku/entwurf/spektrum_beben_entwurf.md noch einmal in Python geschrieben. Die Antwort des
# Einmassenschwingers kommt hier nicht aus Nigam-Jennings, sondern aus der komplexen Form z' = λ z + p(t),
# λ = -ξω + i ω_d, q = Im(z)/ω_d, exakt für linear veränderliches p. modelle.py nimmt das Beben für t96b aus diesem Modul,
# pruefen.py die Sollwerte.
# Aufruf: python3 t96_nachrechnung.py
import math
import numpy as np

DT, XI, N, R = 0.01, 0.05, 100, 3.0


def zufall(startzahl):
    """mulberry32 mit 32-Bit-Arithmetik ohne Vorzeichen"""
    M = 0xFFFFFFFF
    s = startzahl & M
    while True:
        s = (s + 0x6D2B79F5) & M
        x = ((s ^ (s >> 15)) * (1 | s)) & M
        x = ((x + (((x ^ (x >> 7)) * (61 | x)) & M)) & M) ^ x
        yield ((x ^ (x >> 14)) & M) / 4294967296


def se(T, a, S, TB, TC, TD, b=2.5):
    if T <= TB: return a * S * (1 + T / TB * (b - 1))
    if T <= TC: return a * S * b
    if T <= TD: return a * S * b * TC / T
    return a * S * b * TC * TD / T ** 2


def antwort(a, T, xi=XI):
    """größtes ω²|q| je Periode; mindestens 20 Teilschritte je Periode"""
    erg = np.zeros(len(T))
    teile = np.maximum(1, np.ceil(20 * DT / np.asarray(T)).astype(int))
    for m in np.unique(teile):
        ix = np.where(teile == m)[0]
        w = 2 * np.pi / np.asarray(T)[ix]; wd = w * math.sqrt(1 - xi ** 2); lam = -xi * w + 1j * wd; h = DT / m
        E = np.exp(lam * h); I0 = (E - 1) / lam; I1 = (I0 - h) / lam          # ∫e^{λ(h-s)}ds, ∫e^{λ(h-s)} s ds
        fein = np.interp(np.arange((len(a) - 1) * m + 1) / m, np.arange(len(a)), a)
        z = np.zeros(len(ix), complex); gr = np.zeros(len(ix))
        for i in range(1, len(fein)):
            p0, p1 = -fein[i - 1], -fein[i]
            z = E * z + p0 * I0 + (p1 - p0) / h * I1
            gr = np.maximum(gr, np.abs(z.imag))
        erg[ix] = w ** 2 * gr / wd
    return erg


def weg(a):
    v = np.concatenate([[0], np.cumsum((a[1:] + a[:-1]) / 2 * DT)])
    return v[-1], np.concatenate([[0], np.cumsum(v[:-1] * DT + (2 * a[:-1] + a[1:]) / 6 * DT ** 2)])


def rund(x, n=5):
    return float(f"{x:.{n}g}")


def beben(startzahl, ziel, T_von, T_bis, anheben=True, t1=2.0, ts=10.0, dauer=20.0, T_min=0.03, T_max=4.0):
    t = np.arange(round(dauer / DT) + 1) * DT
    huelle = np.where(t < t1, (t / t1) ** 2, np.where(t <= t1 + ts, 1.0, np.exp(-3 * (t - t1 - ts) / (dauer - t1 - ts))))
    form = [huelle, huelle * t / dauer]
    T = T_min * (T_max / T_min) ** (np.arange(N) / (N - 1)); w = 2 * np.pi / T
    z = zufall(startzahl); phase = np.array([2 * np.pi * next(z) for _ in range(N)])
    S = huelle[:, None] * np.sin(np.outer(t, w) + phase)
    soll = np.array([ziel(x) for x in T])
    A = np.sqrt(2 * 2 * XI / (np.pi * w) * (soll / R) ** 2 * w * math.log(T_max / T_min) / (N - 1))
    M = np.array([[weg(f)[0] for f in form], [weg(f)[1][-1] for f in form]])
    bestes, beste = None, math.inf
    for _ in range(11):
        a = S @ A
        v, u = weg(a); c = np.linalg.solve(M, [v, u[-1]]); a = a - c[0] * form[0] - c[1] * form[1]
        q = antwort(a, T) / soll
        f = max(1, 0.9 / q[(T >= T_von) & (T <= T_bis)].min(), ziel(0.0) / np.abs(a).max())
        abw = math.sqrt(np.mean((f * q - 1) ** 2))
        if abw < beste: bestes, beste = a, abw
        A = A / q
    f = 1.0
    if anheben:
        q, _ = pruefen(bestes, ziel, T_von, T_bis)
        noetig = max(0.9 / q.min(), ziel(0.0) / np.abs(bestes).max())
        if noetig > 1: f = noetig * 1.0005
    ug = weg(bestes)[1] * f; ug[-1] = 0.0
    return {"t": [round(x, 2) for x in t], "a": [rund(f * x) for x in bestes], "u": [rund(x) for x in ug], "faktor": f}


def pruefen(a, ziel, T_von, T_bis):
    T = T_von * (T_bis / T_von) ** (np.arange(200) / 199)
    return antwort(np.asarray(a), T) / np.array([ziel(x) for x in T]), T


# t96a/b: DIN 4149, Zone 3, C-S (a = 0,8 m/s², S = 0,75), T1 = 2π/15 s; t96c: DIN EN 1998-1/NA:2023, S_aP,R = 1,5, B-R
OMEGA = 15.0
T1_AB = 0.4189
def ziel_ab(T): return se(T, 0.8, 0.75, 0.10, 0.50, 2.0)
def ziel_cx(T): return se(T, 0.6, 1.20, 0.10, 0.25, 2.0)
def ziel_cz(T): return se(T, 0.42, 1.0, 0.05, 0.20, 1.2, 3.0)


def faelle():
    e = {"ab": beben(1, ziel_ab, 0.2 * T1_AB, 2 * T1_AB),
         "cx": beben(7, ziel_cx, 0.03, 4.0),
         "cz": beben(1000007, ziel_cz, 0.03, 4.0)}
    return e


if __name__ == "__main__":
    e = faelle()
    for n, ziel, von, bis in (("ab", ziel_ab, 0.2 * T1_AB, 2 * T1_AB), ("cx", ziel_cx, 0.03, 4.0), ("cz", ziel_cz, 0.03, 4.0)):
        b = e[n]; q, T = pruefen(b["a"], ziel, von, bis)
        print(f"{n}: max|a| = {np.abs(b['a']).max():.5g} (Soll >= {ziel(0.0):.4g}), Faktor {b['faktor']:.4f}, S/Se min {q.min():.4f} bei T = {T[q.argmin()]:.3f}, max {q.max():.4f}",
              f"a(5) = {b['a'][500]}, a(10) = {b['a'][1000]}, max|u| = {np.abs(b['u']).max():.5g} m")
    s = antwort(np.array(e["ab"]["a"]), [2 * math.pi / OMEGA])[0]
    print(f"ab: Schwinger ω = 15: S = {s:.5f} m/s², max |u| = {s / OMEGA ** 2 * 1000:.4f} mm")
