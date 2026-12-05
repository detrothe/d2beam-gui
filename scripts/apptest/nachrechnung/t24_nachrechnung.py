#!/usr/bin/env python3
"""Sollwerte für t24 (Wegsteuerung, Stufe 4a).

t24a: Kragarm L = 4 m, EI = 48000 kNm² (schubstarr), Drehfeder an der Einspannung als Polygon
      (s; M) = (0; 0) (2 mrad; 50) (6 mrad; 30), danach konstant; P = lambda · 1 kN an der Spitze.
      Statisch bestimmt: M = 4 lambda, w = lambda L³/(3 EI) + L · s(M).
      Wegsteuerung w = 2,5; 5; …; 25 mm: lambda aus w, auch auf dem fallenden Ast.
t24b/c: wie t23a/c (Fließgelenke): nach Bildung der kinematischen Kette bleibt lambda = lambda_u
      (9 bzw. 7,5, siehe t23_nachrechnung.py), die Verschiebung wächst beliebig (Plateau).
"""
EI, L = 48000.0, 4.0
f_balken = L**3 / (3 * EI)          # w je kN aus Biegung
c1 = 50.0 / 0.002                   # erster Ast
m2 = (30.0 - 50.0) / (0.006 - 0.002)  # fallender Ast (negativ)


def lam_aus_w(w):
    # erster Ast: w = lambda (f_balken + L · 4 / c1)
    lam = w / (f_balken + L * 4.0 / c1)
    if 4.0 * lam <= 50.0:
        return lam
    # fallender Ast: s = 0,002 + (4 lambda - 50) / m2
    return (w - L * (0.002 - 50.0 / m2)) / (f_balken + L * 4.0 / m2)


lam_peak = 50.0 / 4.0
print(f"t24a: Höchstwert lambda = {lam_peak:.4f} bei w = {lam_peak * (f_balken + L * 4.0 / c1) * 1000:.3f} mm")
for i in range(1, 11):
    w = 0.0025 * i
    lam = lam_aus_w(w)
    print(f"t24a: w = {w * 1000:6.3f} mm  lambda = {lam:.4f}  M = {-4 * lam:.3f} kNm")
