"""Sollwerte zu t128: Stab einbauen an einen schon verschobenen Knoten, Theorie II. Ordnung (unabhängig von d2beam).

Stiel A(0,0)-B(0,-4) eingespannt, EI = 48000 kNm², schubstarr, B1: H = 100 kN und P1 am Kopf.
B2, Fall a: Riegel von B (verschoben) nach C(6,-4), V = 50 kN an C.
B2, Fall b: Stiel von B (verschoben) nach C(0,-8) (Solllage), P2 = 300 kN an C.
Gleichgewicht am verformten System, Koordinate s von unten, x = waagerechte Lage. Jeder Stab wird mit vielen Abschnitten
vom Fuß aus integriert (Anfangswertproblem, Kopf durch Iteration).
Dehnung: EA = 3 600 000 kN. Die Zusammendrückung ändert in der linearisierten Theorie (d2beam) die Momente nicht.
"""
EI, H, L, N_TEIL = 48000.0, 100.0, 4.0, 4000


def stiel(P, H, M_kopf, L=L, x0=0.0, phi0=0.0, neigung=0.0):
    """Kopflage und Kopfneigung eines unten eingespannten Stabes, dessen spannungslose Achse x0 + neigung·s ist;
    phi0 = Drehung der Einspannung. M(s) = H (L - s) + P (x_L - x(s)) + M_kopf, x'' = M/EI"""
    xL = x0 + neigung * L
    h = L / N_TEIL
    for _ in range(200):
        x, phi = x0, phi0
        for i in range(N_TEIL):
            # Mittelpunktregel
            s = i * h
            M = H * (L - s) + P * (xL - x) + M_kopf
            xm, phim = x + 0.5 * h * (neigung + phi), phi + 0.5 * h * M / EI
            Mm = H * (L - s - 0.5 * h) + P * (xL - xm) + M_kopf
            x += h * (neigung + phim)
            phi += h * Mm / EI
        if abs(x - xL) < 1e-13:
            break
        xL = x
    return xL, phi, H * L + P * (xL - x0) + M_kopf


for P1 in (200.0, 0.0):
    uB1, phiB1, MA1 = stiel(P1, H, 0.0)
    print(f'P1 = {P1:.0f}: B1: u_B = {uB1 * 1000:.4f} mm, M_A = {MA1:.4f} kNm')
    V = 50.0
    uB2, _, MA2 = stiel(P1 + V, H, V * (6.0 - uB1))
    print(f'   a) Riegel: u_B = {uB2 * 1000:.4f} mm, M_A = {MA2:.4f} kNm, M_Riegel = {V * (6.0 - uB1):.4f} kNm')
    P2 = 300.0
    M_B = 0.0
    for _ in range(200):
        uB, phiB, MA = stiel(P1 + P2, H, M_B)
        xC, _, M_neu = stiel(P2, 0.0, 0.0, x0=uB, phi0=phiB - phiB1, neigung=-uB1 / L)
        if abs(M_neu - M_B) < 1e-12:
            break
        M_B = M_neu
    print(f'   b) Stiel:  u_B = {uB * 1000:.4f} mm, M_A = {MA:.4f} kNm, M_B = {M_B:.4f} kNm, u_C = {xC * 1000:.4f} mm')
