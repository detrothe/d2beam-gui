# Sollwerte t31 (Kriechen und Schwinden nach EC 2, Anhang B): Kriechzahl, Schwindmaß, Rückkriechen (geschlossen,
# Spannung bekannt) und Relaxation (Volterra-Gleichung mit sehr feinen Zeitschritten, Mittelpunktregel nach Bažant).
# Aufruf: python3 nachrechnung/t31_nachrechnung.py
import math

def phi(t, t0, fck, RH, h0, zem='N'):
    if t <= t0: return 0.0
    fcm = fck + 8
    a1 = (35 / fcm) ** 0.7; a2 = (35 / fcm) ** 0.2; a3 = (35 / fcm) ** 0.5
    phiRH = 1 + (1 - RH / 100) / (0.1 * h0 ** (1 / 3)) if fcm <= 35 else (1 + (1 - RH / 100) / (0.1 * h0 ** (1 / 3)) * a1) * a2
    bf = 16.8 / math.sqrt(fcm)
    al = {'S': -1, 'N': 0, 'R': 1}[zem]
    t0a = max(0.5, t0 * (9 / (2 + t0 ** 1.2) + 1) ** al)
    bt0 = 1 / (0.1 + t0a ** 0.2)
    bH = min(1.5 * (1 + (0.012 * RH) ** 18) * h0 + 250, 1500) if fcm <= 35 else min(1.5 * (1 + (0.012 * RH) ** 18) * h0 + 250 * a3, 1500 * a3)
    return phiRH * bf * bt0 * ((t - t0) / (bH + t - t0)) ** 0.3

def kh(h0):
    p = [(100, 1.0), (200, 0.85), (300, 0.75), (500, 0.70)]
    if h0 <= 100: return 1.0
    if h0 >= 500: return 0.7
    for (a, ka), (b, kb) in zip(p, p[1:]):
        if h0 <= b: return ka + (kb - ka) * (h0 - a) / (b - a)

def eps_cs(t, ts, fck, RH, h0, zem='N'):
    fcm = fck + 8
    ads1 = {'S': 3, 'N': 4, 'R': 6}[zem]; ads2 = {'S': .13, 'N': .12, 'R': .11}[zem]
    ecd0 = 0.85 * ((220 + 110 * ads1) * math.exp(-ads2 * fcm / 10)) * 1e-6 * 1.55 * (1 - (RH / 100) ** 3)
    bds = (t - ts) / ((t - ts) + 0.04 * math.sqrt(h0 ** 3)) if t > ts else 0
    return -(bds * kh(h0) * ecd0 + (1 - math.exp(-0.2 * t ** 0.5)) * 2.5 * (fck - 10) * 1e-6)

def relaxation(t0, t_ende, fck, RH, h0, n=3000):
    # σ(t)/σ0 bei festgehaltener Dehnung ab t0 (Kriechzahl auf 1,05 E_cm bezogen, gerechnet mit E_cm)
    J = lambda t, tau: 1 + phi(t, tau, fck, RH, h0) / 1.05
    ts = [t0 + (t_ende - t0) * (math.exp(i / n * math.log(1e6)) - 1) / (1e6 - 1) for i in range(n + 1)]
    ds = [1.0]; tau = [t0]
    for k in range(1, n + 1):
        tm = math.sqrt(ts[k - 1] * ts[k])
        summe = sum(d * J(ts[k], tj) for d, tj in zip(ds, tau))
        ds.append((1.0 - summe) / J(ts[k], tm)); tau.append(tm)
    return sum(ds)

if __name__ == '__main__':
    # t31a: Einfeldträger 25/40, C20/25, E = 29962, l = 9 m, F = 30 kN, t0 = 10, t = 18260
    EI = 29962e3 * 0.25 * 0.4 ** 3 / 12
    p = phi(18260, 10, 20, 50, 2 * 25 * 40 / (2 * 65) * 10)
    w0 = 30 * 9 ** 3 / (48 * EI) * 1000
    print(f"t31a: phi = {p:.4f}, w0 = {w0:.3f} mm, w(t) = {w0 * (1 + p / 1.05):.3f} mm")
    w0q = 5 * 2.5 * 9 ** 4 / (384 * EI) * 1000
    print(f"t31a2: w0 = {w0q:.3f} mm, w(t) = {w0q * (1 + p / 1.05):.3f} mm")
    # t31b: Stütze 25/25, C25/30, E = 31476, l = 3 m, N = 400 kN, t0 = 10, ts = 3
    p = phi(18260, 10, 25, 50, 125); E = 31476e3; A = 0.0625
    e1 = eps_cs(18260, 3, 25, 50, 125); e0 = eps_cs(10, 3, 25, 50, 125)
    dl = (400 / (E * A) * (1 + p / 1.05) - (e1 - e0)) * 3000
    print(f"t31b: phi = {p:.4f}, eps_cs = {e1:.4e} / {e0:.4e}, dl = {dl:.4f} mm, mit Schwinden vor Einbau {dl - e0 * 3000:.4f} mm")
    # t31c: Stütze 25/25, C30/37 (E = 32837), l = 3 m, P = 1000 kN mit 10 Tagen, entlastet mit 150 Tagen, t = 18260:
    #       Rückkriechen, Verkürzung = P/(EA)·[φ(t,10) - φ(t,150)]/1,05 (geschlossen)
    E = 32837e3; A = 0.0625; P = 1000
    for t in (150, 18260):
        d = P / (E * A) * ((1 + phi(t, 10, 30, 50, 125) / 1.05) - ((1 + phi(t, 150, 30, 50, 125) / 1.05) if t > 150 else 0)) * 3000
        print(f"t31c: Verkürzung bei t = {t}: {d:.4f} mm")
    # t31c2: Relaxation: P = 1000 kN mit 7 Tagen, dann Lager gesetzt und entlastet, 22550 Tage
    for n in (1000, 3000):
        r = relaxation(7, 7 + 22550, 30, 50, 125, n)
        print(f"t31c2: n = {n}: N(t)/N0 = {r:.5f} -> N = {1000 * r:.2f} kN")
