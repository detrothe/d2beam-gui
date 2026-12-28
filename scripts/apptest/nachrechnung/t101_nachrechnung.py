"""T101: Wegsteuerung nach Th. II. O., geschlossene Lösungen (EI = 48000 kNm², EA = 3,6e6 kN, schubstarr)."""
from math import cos, pi, sqrt, tan

EI = 48000.0
EA = 3.6e6


def halbieren(f, a, b):
    """Nullstelle der steigenden Funktion f zwischen a und b"""
    for _ in range(200):
        m = 0.5 * (a + b)
        if f(m) > 0.0:
            b = m
        else:
            a = m
    return 0.5 * (a + b)


def kopf(P, L=9.0, H=1.0):
    """Kragstütze, H und P am Kopf: Kopfverschiebung [m]"""
    k = sqrt(P / EI)
    return H / P * (tan(k * L) / k - L)


def feldmitte(N, L=6.0, q=20.0):
    """Einfeldträger mit Gleichlast q und Druckkraft N: Durchbiegung in Feldmitte [m]"""
    k = sqrt(N / EI)
    return q / (N * k * k) * (1.0 / cos(k * L / 2.0) - 1.0) - q * L * L / (8.0 * N)


P_krit = pi ** 2 * EI / (4.0 * 81.0)
for u in (0.010, 0.020, 0.040, 0.200):
    P = halbieren(lambda x: kopf(x) - u, 1.0, P_krit * 0.999999)
    print(f'a) u = {1000 * u:.0f} mm: P = {P:.3f} kN, λ = {P / 1400.0:.5f}, M Fuß = {-(9.0 + P * u):.3f} kNm')

N = halbieren(lambda x: feldmitte(x) - 0.014, 10.0, pi ** 2 * EI / 36.0 * 0.999999)
print(f'd) w = 14 mm: N = {-N:.2f} kN, λ = N / (EA · αT · 10 K) = {N / (EA * 1.0e-5 * 10.0):.5f}')
