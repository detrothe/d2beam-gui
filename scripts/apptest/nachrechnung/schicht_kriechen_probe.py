#!/usr/bin/env python3
"""Probe zum Entwurf doku/entwurf/schicht_kriechen_entwurf.md: ein Querschnitt unter konstantem M (N = 0) mit Kriechen und
Schwinden je Faser (Volterra, Zuwachs im Schritt ab der Schrittmitte), unabhängig von d2beam.

Rechteck 30/50 cm, C30/37, 4 Ø 20 unten (d = 45 cm), RH = 50 %, Zement N, t0 = 28 Tage, ts = 3 Tage.
Beton linear auf Druck, Riss bei f_ctm mit Gedächtnis, blanker Stahl (ohne Zugversteifung).
Vergleich: EN 1992-1-1, 7.4.3: E_c,eff = E_cm / (1 + φ) und 1/r_cs = ε_cs α_e S / I, reiner Zustand II."""
import math
import sys

B, H, D = 0.30, 0.50, 0.45                     # m
AS, ES = 12.566e-4, 200000.0                   # m², N/mm²
FCK, ECM, FCTM = 30.0, 33000.0, 2.9            # N/mm²
RH, T0, TS = 50.0, 28.0, 3.0
H0 = 2 * B * H / (2 * (B + H)) * 1000          # mm
N_FASER = 400


def phi(t, t0):
    """Kriechzahl nach Anhang B (Zement N, f_cm > 35)"""
    if t <= t0:
        return 0.0
    fcm = FCK + 8
    a1, a2, a3 = (35 / fcm) ** 0.7, (35 / fcm) ** 0.2, (35 / fcm) ** 0.5
    p_rh = (1 + (1 - RH / 100) / (0.1 * H0 ** (1 / 3)) * a1) * a2
    b_h = min(1.5 * (1 + (0.012 * RH) ** 18) * H0 + 250 * a3, 1500 * a3)
    b_c = 1.0 if math.isinf(t) else ((t - t0) / (b_h + t - t0)) ** 0.3
    return p_rh * 16.8 / math.sqrt(fcm) / (0.1 + t0 ** 0.2) * b_c


def eps_cs(t):
    """Schwindmaß nach 3.1.4 und Anhang B, negativ"""
    fcm = FCK + 8
    b_rh = 1.55 * (1 - (RH / 100) ** 3)
    ecd0 = 0.85 * (220 + 110 * 4) * math.exp(-0.12 * fcm / 10) * 1e-6 * b_rh
    kh = 0.85 if H0 == 200 else 1.0 + (0.85 - 1.0) * (H0 - 100) / 100
    b_ds = 1.0 if math.isinf(t) else (t - TS) / (t - TS + 0.04 * math.sqrt(H0 ** 3))
    eca = (1 - (0 if math.isinf(t) else math.exp(-0.2 * math.sqrt(t)))) * 2.5 * (FCK - 10) * 1e-6
    return -(b_ds * kh * ecd0 + eca)


class Querschnitt:
    def __init__(self, n=N_FASER):
        self.dz = H / n
        self.z = [(i + 0.5) * self.dz for i in range(n)]
        self.riss = [False] * n
        self.frei = [0.0] * n                   # Kriechen und Schwinden [-]
        self.sig = [0.0] * n
        self.hist = []                          # (tau, [Δσ je Faser])

    def loese(self, M, c=0.0, sig0=None):
        """ε_o, κ zu N = 0 und M [MNm]; c = φ_h der Schrittmitte, sig0 = Spannungen am Schrittanfang"""
        sig0 = sig0 or [0.0] * len(self.z)
        for _ in range(500):
            a11 = a12 = a22 = b1 = b2 = 0.0
            E = ECM / (1 + c)
            for i, z in enumerate(self.z):
                if self.riss[i]:
                    continue
                dA = B * self.dz
                s0 = E * (-self.frei[i] + c * sig0[i] / ECM)
                a11 += E * dA; a12 += E * dA * z; a22 += E * dA * z * z
                b1 -= s0 * dA; b2 -= s0 * dA * z
            a11 += ES * AS; a12 += ES * AS * D; a22 += ES * AS * D * D
            b2 += M
            det = a11 * a22 - a12 * a12
            e0, k = (b1 * a22 - b2 * a12) / det, (a11 * b2 - a12 * b1) / det
            sig, neu = [], None
            for i, z in enumerate(self.z):
                s = 0.0 if self.riss[i] else E * (e0 + k * z - self.frei[i] + c * sig0[i] / ECM)
                sig.append(s)
                if s > FCTM and (neu is None or s > sig[neu]):
                    neu = i
            if neu is None:
                return e0, k, sig
            self.riss[neu] = True               # nur die am stärksten gezogene Faser, dann neu
        raise SystemExit('keine Lösung')

    def zeit(self, M, schritte=60, kriechen=True, schwinden=True):
        e0, k, s = self.loese(M)
        erg = [(T0, e0, k, s, sum(self.riss) * self.dz)]
        self.hist, self.sig = [(T0, s)], s
        alter = [T0 + 10 ** (-1 + 7 * j / schritte) for j in range(schritte + 1)] + [math.inf]
        ta = T0
        for te in alter:
            tm = math.sqrt(ta * te) if not math.isinf(te) else ta * 1.5
            if kriechen:
                for tau, ds in self.hist:
                    f = (phi(te, tau) - phi(ta, tau)) / 1.05
                    self.frei = [a + f * b / ECM for a, b in zip(self.frei, ds)]
            if schwinden:
                d = eps_cs(te) - eps_cs(ta)
                self.frei = [a + d for a in self.frei]
            c = phi(te, tm) / 1.05 if kriechen else 0.0
            alt = self.sig
            e0, k, s = self.loese(M, c, alt)
            ds = [b - a for a, b in zip(alt, s)]
            self.frei = [f + c * d / ECM for f, d in zip(self.frei, ds)]
            self.hist.append((tm, ds)); self.sig = s
            erg.append((te, e0, k, s, sum(self.riss) * self.dz))
            ta = te
        return erg


def zustand2(M, E):
    a = ES / E
    x = (-a * AS + math.sqrt((a * AS) ** 2 + 2 * B * a * AS * D)) / B
    I = B * x ** 3 / 3 + a * AS * (D - x) ** 2
    return x, I, a, M / (E * I)


if __name__ == '__main__':
    print(f'h0 = {H0:.1f} mm, φ(∞,28) = {phi(math.inf, T0):.3f}, /1,05 = {phi(math.inf, T0) / 1.05:.3f}, '
          f'ε_cs(∞) − ε_cs(28) = {(eps_cs(math.inf) - eps_cs(T0)) * 1e3:.3f} ‰')
    for M in (0.100, 0.030):
        for kr, sw in ((True, False), (True, True)):
            e = Querschnitt().zeit(M, kriechen=kr, schwinden=sw)
            a, z = e[0], e[-1]
            print(f'M = {M * 1000:.0f} kNm, Schwinden {sw}: κ0 = {a[2] * 1e3:.3f}, κ∞ = {z[2] * 1e3:.3f} ‰/m; '
                  f'σ_co {a[3][0]:.2f} → {z[3][0]:.2f} N/mm²; σ_s {ES * (a[1] + a[2] * D):.1f} → {ES * (z[1] + z[2] * D):.1f}; '
                  f'Riss {a[4] * 100:.1f} → {z[4] * 100:.1f} cm')
            vor = None
            for q in e:
                if q[4] > 0:
                    if q is not e[0]:
                        print(f'    Erstriss zwischen Alter {vor[0]:.1f} und {q[0]:.1f} Tagen; Stahldehnung unmittelbar davor '
                              f'{(vor[1] + vor[2] * D) * 1e3:.3f} ‰')
                    break
                vor = q
        Ee = ECM / (1 + phi(math.inf, T0) / 1.05)
        x0, I0, _, k0 = zustand2(M, ECM)
        x, I, al, k = zustand2(M, Ee)
        k_cs = abs(eps_cs(math.inf) - eps_cs(T0)) * al * AS * (D - x) / I
        print(f'    EC 2, 7.4.3, Zustand II: κ0 = {k0 * 1e3:.3f}, κ∞ = {k * 1e3:.3f}, mit Schwinden {(k + k_cs) * 1e3:.3f} ‰/m')
