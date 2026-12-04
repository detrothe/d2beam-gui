#!/usr/bin/env python3
"""Sollwerte für t20 (Federgelenke Stufe 2a, M-N-Interaktion): Träger L = 6 m, links eingespannt mit
elastisch-plastischer Drehfeder (c = 1e6 kNm/rad, M_pl = ±50 kNm), rechts verschieblich gelenkig,
Gleichlast q = 10 kN/m (LF 1), Längskraft am rechten Ende (LF 2: Px = -100 kN, Druck), Th. I. O.

Normalkraft im Stab N = Px (statisch bestimmt in Längsrichtung).
Einspannmoment elastisch: |M| = (q L³ / 24 EI) / (1/c + L / (3 EI)), plastisch |M| = eta · M_pl.
Querkraft-Lager rechts: B = q L / 2 - |M| / L.

t20a: I-Querschnitt eta = min(1; 1,11 (1 - n)), N_pl,Zug = 1500 kN, N_pl,Druck = 1000 kN
      K1 = LF1 + 6 LF2 (N = -600), K2 = LF1 - 6 LF2 (N = +600), K3 = LF1 + LF2 (N = -100, elastisch)
t20b: Rechteckquerschnitt eta = 1 - n², N_pl = 1000 kN, K1 (N = -600)
"""
L, EI, c, q, Mpl = 6.0, 48000.0, 1.0e6, 10.0, 50.0


def eta(art, N, Npl_zug, Npl_druck):
    n = abs(N) / (Npl_zug if N >= 0 else Npl_druck)
    if n >= 1: return 0.0
    return 1 - n * n if art == 'rechteck' else min(1.0, 1.11 * (1 - n))


M_el = (q * L**3 / (24 * EI)) / (1 / c + L / (3 * EI))
for name, art, N, Nz, Nd in (("t20a K1", 'i_profil', -600.0, 1500.0, 1000.0), ("t20a K2", 'i_profil', 600.0, 1500.0, 1000.0),
                             ("t20a K3", 'i_profil', -100.0, 1500.0, 1000.0), ("t20b K1", 'rechteck', -600.0, 1000.0, 1000.0)):
    e = eta(art, N, Nz, Nd)
    Fy = e * Mpl
    plast = M_el > Fy
    M = Fy if plast else M_el
    B = q * L / 2 - M / L
    print(f"{name}: N = {N:.0f} kN, eta = {e:.4f}, Fy = {-Fy:.3f} kNm, M_a = {-M:.3f} kNm, plastisch = {plast}, B = {B:.3f} kN")
