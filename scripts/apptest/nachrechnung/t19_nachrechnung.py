#!/usr/bin/env python3
"""Sollwerte für t19 (Federgelenke Stufe 2, elastisch-plastisch): beidseitig eingespannter Träger L = 6 m mit
Drehfedern an beiden Einspannungen, c = 1e6 kNm/rad, F_y+ = 25 kNm, F_y- = -20 kNm (unsymmetrisch),
EI = 48000 kNm², Gleichlast q = 10 kN/m (Zwischenknoten in Feldmitte).

Die Kennlinie gilt für die Schnittgröße am Gelenk nach Konvention I, an beiden Stabenden gleich.
Endverdrehung des Trägers bei Endmomenten M (beide gleich, Konvention I):
    theta = q L³ / (24 EI) + M L / (2 EI)      (Betrag der Verdrehung, M < 0 bei Last nach unten)
elastisch: theta = |M| / c, plastisch: M = F_y, s_pl = s - M / c
Durchbiegung in Feldmitte: w = 5 q L⁴ / (384 EI) + M L² / (8 EI)

K1 = 1,0 · LF 1 (q nach unten): Stützmomente erreichen F_y- = -20
K2 = -1,0 · LF 1 (q nach oben): Stützmomente erreichen F_y+ = +25
t19b: dasselbe Modell mit „Materialeigenschaften linear“: Rechnung mit c, Lastfall 1
"""
L, EI, c, q = 6.0, 48000.0, 1.0e6, 10.0
Fy_plus, Fy_minus = 25.0, -20.0


def traeger(q, Fy_plus=None, Fy_minus=None):
    th0 = q * L**3 / (24 * EI)                # Verdrehung bei gelenkiger Lagerung
    M = -th0 / (1 / c + L / (2 * EI))         # elastisch, Konvention I
    plast = False
    if Fy_plus is not None and M > Fy_plus: M, plast = Fy_plus, True
    if Fy_minus is not None and M < Fy_minus: M, plast = Fy_minus, True
    theta = th0 + M * L / (2 * EI)            # Betrag der Endverdrehung (mit Vorzeichen von -M)
    s = -theta                                # Vorzeichen der Schnittgröße
    s_pl = s - M / c
    w = 5 * q * L**4 / (384 * EI) + M * L**2 / (8 * EI)
    Mf = q * L**2 / 8 + M
    return M, s, s_pl, w, Mf, plast


for name, qq, plastisch in (("K1", q, True), ("K2", -q, True), ("t19b LF1 linear", q, False)):
    M, s, s_pl, w, Mf, pl = traeger(qq, Fy_plus, Fy_minus) if plastisch else traeger(qq)
    print(f"{name}: F = {M:.3f} kNm, s = {s * 1000:.4f} mrad, s_pl = {s_pl * 1000:.4f} mrad, "
          f"w_Mitte = {w * 1000:.4f} mm, M_Feld = {Mf:.3f} kNm, plastisch = {pl}")
