#!/usr/bin/env python3
"""Nachrechnung zu den Stufen K3 und K4 (doku/entwurf/schicht_kriechen_entwurf.md), Tests t131 und t132: Querschnitt mit Rissen unter
Kriechen und Schwinden, auch mit Spannglied im Verbund und Relaxation (Klasse 2, äquivalente Zeit), t134: Spannglied ohne Verbund, unabhängig von d2beam. Streifen über die Höhe (Mittelpunktsregel), Druckparabel nach EN 1992-1-1, 3.1.5, Riss bei f_ctm
mit Gedächtnis, blanker Stahl oder Zuggurt (elastisch), Volterra mit dem Zuwachs des Schritts ab der Schrittmitte. Die Spannung einer
Faser folgt hier durch Halbieren aus ε* = ε_σ(σ) + c σ/E_cm, nicht wie in d2beam aus der quadratischen Gleichung.
Stütze: beidseitig gelenkig, Biegelinie aus den Krümmungen an n Stellen (Simpson), Gleichgewicht am verformten Stab.

Aufruf: python3 schicht_kriechen_riss.py [Fall …]"""
import math
import multiprocessing
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

ES = 200000.0
C30 = dict(fck=30.0, fcm=38.0, fctm=2.9, Ecm=33000.0, ec1=2.2e-3, ecu=3.5e-3)


def phi(t, t0, h0, b=C30, rh=50.0):
    if t <= t0:
        return 0.0
    fcm = b['fck'] + 8
    a1, a2, a3 = (35 / fcm) ** 0.7, (35 / fcm) ** 0.2, (35 / fcm) ** 0.5
    p_rh = (1 + (1 - rh / 100) / (0.1 * h0 ** (1 / 3)) * a1) * a2
    b_h = min(1.5 * (1 + (0.012 * rh) ** 18) * h0 + 250 * a3, 1500 * a3)
    b_c = 1.0 if math.isinf(t) else ((t - t0) / (b_h + t - t0)) ** 0.3
    return p_rh * 16.8 / math.sqrt(fcm) / (0.1 + t0 ** 0.2) * b_c


def eps_cs(t, h0, b=C30, rh=50.0, ts=3.0):
    fcm = b['fck'] + 8
    ecd0 = 0.85 * (220 + 110 * 4) * math.exp(-0.12 * fcm / 10) * 1e-6 * 1.55 * (1 - (rh / 100) ** 3)
    kh = float(np.interp(h0, [100, 200, 300, 500], [1.0, 0.85, 0.75, 0.70]))
    b_ds = 1.0 if math.isinf(t) else (t - ts) / (t - ts + 0.04 * math.sqrt(h0 ** 3))
    eca = (1 - (0 if math.isinf(t) else math.exp(-0.2 * math.sqrt(t)))) * 2.5 * (b['fck'] - 10) * 1e-6
    return -(b_ds * kh * ecd0 + eca)


def beta_cc(t):
    return math.exp(0.25 * (1 - math.sqrt(28 / t)))


def relaxation(sigma, bisher, tage, fpk, rho):
    """Summe der Verluste nach weiteren Tagen, Klasse 2 nach EN 1992-1-1, 3.3.2 und Anhang D; sigma ohne Relaxationsverluste"""
    mu = sigma / fpk
    a, n = 0.66e-5 * rho * math.exp(9.1 * mu) * sigma, 0.75 * (1 - mu)
    stunden = (bisher / a) ** (1 / n) * 1000 if bisher > 0 else 0
    return a * (min(stunden + 24 * tage, 500000) / 1000) ** n


class Schnitt:
    """b, h in m; stahl = [(A_s [m²], z ab Oberkante [m], Ø [mm] oder 0)]
    spann = [(A_p [m²], z [m], σ_p0 [N/mm²], ρ_1000 [%])], E_p = 195000, f_p0,1k = 1600, f_pk = 1860 N/mm², ε_uk = 35 ‰"""

    def __init__(self, b, h, stahl, n=400, beton=C30, zug=True, eps_e=None, spann=()):
        self.b, self.h, self.stahl, self.B = b, h, stahl, beton
        self.dA = b * h / n
        self.z = (np.arange(n) + 0.5) * h / n
        # Beton an den Stahllagen abziehen (Streifen mit der Lage)
        self.A = np.full(n, self.dA)
        for As, zs in [(a, z) for a, z, _ in stahl] + [(s[0], s[1]) for s in spann if len(s) == 4]:
            i = min(n - 1, int(zs / h * n))
            j = i - 1 if (zs / h * n) % 1 < 1e-9 else i
            self.A[i] -= As / 2
            self.A[j] -= As / 2
        # Spannglied (A_p, z, σ_p0, ρ_1000), ohne Verbund mit einem fünften Eintrag: bis zum Verankern (erstes uebernehmen) ist σ_p = σ_p0,
        # danach zählt die mittlere Dehnung des Stabes in Höhe z: im gleichförmigen Stab die des Schnitts, sonst mittel von außen
        self.spann = spann
        self.ref = [None for _ in spann]
        self.mittel = None
        self.relax = [0.0 for _ in spann]        # Summe der Verluste, am Anfang des Schritts relax_n
        self.relax_n = [0.0 for _ in spann]
        self.sp_n = [0.0 for _ in spann]         # Spannung ohne Verluste am Anfang des Schritts
        self.tage = 0.0
        self.riss = np.zeros(n, bool)
        self.tot = np.zeros(n, bool)
        self.frei = np.zeros(n)
        self.e_n = np.zeros(n)
        self.e_s = np.zeros(n)
        self.ks = np.zeros(n)
        self.g = np.ones(n)
        self.hist = []
        self.fd = self.fz = 1.0
        self.cs = 0.0
        self.e0 = self.k = 0.0
        self.c = np.zeros(n)
        self.zug = zug
        # abfallender Ast σ = a/ε² + b ε + c von f_ctm bei ε_r bis 0 bei ε_e: Steigung −E_cm bei ε_r, σ(ε_r) = f_ctm, σ(ε_e) = 0
        self.ast = None
        self.e_max = np.zeros(n)                 # größte bisherige Dehnung ε_σ, dahinter Sekante zum Ursprung
        if eps_e:
            E, f = beton['Ecm'], beton['fctm']
            er = f / E
            self.er, self.ee = er, eps_e
            self.ast = np.linalg.solve([[-2 / er ** 3, 1, 0], [1 / er ** 2, er, 1], [1 / eps_e ** 2, eps_e, 1]], [-E, f, 0])

    def kennlinie(self, e):
        """σ zu ε_σ ≤ 0"""
        B = self.B
        fc = min(self.fd * B['fcm'], B['Ecm'] * B['ec1']) if self.fd != 1 else B['fcm']
        k = 1.05 * B['Ecm'] * B['ec1'] / fc
        eta = -e / B['ec1']
        s = -fc * (k * eta - eta ** 2) / (1 + (k - 2) * eta)
        return np.where(e >= 0, B['Ecm'] * e, s)

    def sigma_ast(self, e):
        a, b, c = self.ast
        return np.where(e <= self.er, self.B['Ecm'] * e, np.where(e < self.ee, a / np.maximum(e, 1e-9) ** 2 + b * e + c, 0))

    def spannung(self, e_st, c):
        if self.ast is None:
            return self.spannung_ohne_ast(e_st, c)
        s, e, Et, v = self.spannung_ohne_ast(np.minimum(e_st, 0), c)
        E = self.B['Ecm']
        Es = np.where(self.e_max > self.er, self.sigma_ast(self.e_max) / np.maximum(self.e_max, 1e-9), E)
        e_zug = e_st / (1 + c * Es / E)          # Ent- und Wiederbelastung
        lo, hi = np.zeros_like(e_st), np.maximum(e_st, 0)
        for _ in range(45):                      # Erstbelastung: ε + c σ(ε)/E = ε*
            m = (lo + hi) / 2
            kleiner = m + c * self.sigma_ast(m) / E < e_st
            lo, hi = np.where(kleiner, m, lo), np.where(kleiner, hi, m)
        neu = e_zug > np.maximum(self.e_max, self.er)
        e_zug = np.where(neu, (lo + hi) / 2, e_zug)
        s_zug = np.where(neu, self.sigma_ast(e_zug), Es * e_zug)
        d = 1e-9
        Et_zug = np.where(neu, (self.sigma_ast(e_zug + d) - s_zug) / d, Es)
        Et_zug = Et_zug / (1 + c * Et_zug / E)
        zug = (e_st > 0) & ~self.tot
        return np.where(zug, s_zug, s), np.where(zug, e_zug, e), np.where(zug, Et_zug, Et), v

    def spannung_ohne_ast(self, e_st, c):
        """σ, ε_σ, Tangente; e_st = ε*. Druck: Halbieren über ε_σ zwischen dem Gipfel von ε_σ + c σ/E und 0"""
        E = self.B['Ecm']
        F = lambda e: e + c * self.kennlinie(e) / E
        # tiefster zulässiger Punkt: Minimum von F zwischen −ε_cu und 0
        raster = np.linspace(-self.B['ecu'], 0, 701)[:, None]
        if np.any(e_st < -0.5 * self.B['ecu']):
            werte = raster + c * self.kennlinie(raster) / E
            unten = raster[np.argmin(werte, axis=0), 0]
        else:
            unten = np.full_like(e_st, -self.B['ecu'] * 0.57)
        lo, hi = unten.copy(), np.zeros_like(e_st)
        druck = e_st < 0
        versagt = druck & (F(unten) > e_st)
        for _ in range(45):
            m = (lo + hi) / 2
            kleiner = F(m) < e_st
            lo = np.where(kleiner, m, lo)
            hi = np.where(kleiner, hi, m)
        e = np.where(druck, (lo + hi) / 2, e_st / (1 + c))
        s = self.kennlinie(e)
        d = 1e-9
        Et = (self.kennlinie(e + d * np.where(druck, -1, 1)) - s) / (d * np.where(druck, -1, 1))
        Et = Et / (1 + c * Et / E)
        aus = (e_st >= 0) & self.riss | versagt | self.tot
        return np.where(aus, 0, s), np.where(aus, e_st, e), np.where(aus, 0, Et), versagt

    def stahl_sigma(self, es, zs, d):
        """blank oder Zuggurt (elastisch), Rückgabe σ, E, w [mm]"""
        if d and self.zug:
            i = min(len(self.z) - 1, int(zs / self.h * len(self.z)))
            frei = np.interp(zs, self.z, self.frei)
            if self.riss[i] and es > frei:
                unten = zs > self.h / 2
                hc = min(2.5 * (self.h - zs if unten else zs), self.h / 2)
                streifen = (self.z > self.h - hc) if unten else (self.z < hc)
                Ac = float(np.sum(self.riss & streifen)) * self.dA
                As = sum(a for a, z, _ in self.stahl if (z > self.h - hc if unten else z < hc))
                rho = As / Ac
                sr = 2 / 3 * d * (1 - rho) / (4 * rho)
                fct = self.B['fctm'] * min(1, self.fz)
                ds = 2 * fct * sr / d
                w = sr * (es - ds * rho / ((1 - rho) * self.B['Ecm']) - self.cs)
                return ES * es + ds, ES, w
        s = ES * es
        if abs(s) > 500:                         # B500B, k = 1,08, ε_uk = 50 ‰
            Eh = 40 / (0.05 - 0.0025)
            return math.copysign(500 + Eh * (abs(es) - 0.0025), s), Eh, 0
        return s, ES, 0

    def spannstahl(self, i, e0, k):
        """Spannung ohne den Relaxationsverlust und Tangente"""
        _, zs, s0, _ = self.spann[i][:4]
        EP, FY, FT, EU = 195000.0, 1600.0, 1860.0, 0.035
        if len(self.spann[i]) == 5:
            if self.ref[i] is None:
                return s0, 0.0
            dehnung = e0 + k * zs if self.mittel is None else self.mittel[i]
            e = dehnung - self.ref[i] + (s0 - self.relax[i]) / EP
            if self.mittel is not None:
                return (EP * e if e <= FY / EP else FY + (FT - FY) / (EU - FY / EP) * (e - FY / EP)) + self.relax[i], 0.0
        else:
            e = e0 + k * zs + (s0 - self.relax[i]) / EP
        if e <= FY / EP:
            return EP * e + self.relax[i], EP
        Eh = (FT - FY) / (EU - FY / EP)
        return FY + Eh * (e - FY / EP) + self.relax[i], Eh

    def antwort(self, e0, k):
        """Dehnung e0 an der Oberkante, Krümmung k -> N, M um die Oberkante, Tangente"""
        e_st = e0 + k * self.z - self.frei + self.c * self.e_n
        s, es, Et, v = self.spannung(e_st, self.c)
        A, z = self.A, self.z
        N, M = float(s @ A), float(s @ (A * z))
        a11, a12, a22 = float(Et @ A), float(Et @ (A * z)), float(Et @ (A * z * z))
        for As, zs, d in self.stahl:
            ss, Es, _ = self.stahl_sigma(e0 + k * zs, zs, d)
            N += ss * As; M += ss * As * zs
            a11 += Es * As; a12 += Es * As * zs; a22 += Es * As * zs * zs
        for i, (Ap, zs) in enumerate([s[:2] for s in self.spann]):
            ss, Ep = self.spannstahl(i, e0, k)
            ss -= self.relax[i]
            N += ss * Ap; M += ss * Ap * zs
            a11 += Ep * Ap; a12 += Ep * Ap * zs; a22 += Ep * Ap * zs * zs
        return N, M, a11, a12, a22, s, es, v, e_st

    def loese(self, N, M):
        """Gleichgewicht, mit Spannglied dazu die Relaxation des laufenden Schritts mit dem Mittel der Spannungen (Fixpunkt)"""
        for _ in range(50):
            r = self.loese_fest(N, M)
            if r is None or self.tage == 0.0:
                return r
            d = 0.0
            for i, rho in enumerate([s[3] for s in self.spann]):
                neu = relaxation((self.sp_n[i] + self.spannstahl(i, *r)[0]) / 2, self.relax_n[i], self.tage, 1860.0, rho) if rho else 0.0
                d = max(d, abs(neu - self.relax[i]))
                self.relax[i] = neu
            if d < 1e-7:
                return r
        return None

    def loese_fest(self, N, M, merken=True):
        """Gleichgewicht mit N, M [MN, MNm] um die halbe Höhe; Risse einzeln von der am stärksten gezogenen Faser aus"""
        M = M + N * self.h / 2
        e0, k = self.e0, self.k
        for _ in range(3000):
            for it in range(60):
                n, m, a11, a12, a22, s, es, v, e_st = self.antwort(e0, k)
                rn, rm = N - n, M - m
                if abs(rn) + abs(rm) < 1e-10:
                    break
                det = a11 * a22 - a12 * a12
                f = 1.0 if it < 30 else 0.5
                e0 += f * (rn * a22 - rm * a12) / det
                k += f * (a11 * rm - a12 * rn) / det
            else:
                return None
            if self.ast is not None:
                break
            zu = s - self.fz * self.B['fctm']
            i = int(np.argmax(np.where(self.riss, -1, zu)))
            if zu[i] <= 0 or self.riss[i]:
                break
            self.riss[i] = True
        if merken:
            self.e0, self.k, self.sig, self.es, self.est, self.v = e0, k, s, es, e_st, v
        return e0, k

    def uebernehmen(self, tau, kriechen, nichtlinear=False):
        E = self.B['Ecm']
        aus = ((self.est >= 0) & self.riss) | self.v | self.tot
        self.tot |= self.v
        self.e_max = np.maximum(self.e_max, self.es)
        self.relax_n = list(self.relax)
        for i, s in enumerate(self.spann):
            if self.ref[i] is None:
                self.ref[i] = self.e0 + self.k * s[1] if self.mittel is None else self.mittel[i]
        self.sp_n = [self.spannstahl(i, self.e0, self.k)[0] for i in range(len(self.spann))]
        self.tage = 0.0
        eps_m = self.e0 + self.k * self.z
        e_neu = self.sig / E
        de = np.where(aus, 0, e_neu - self.e_n)
        self.frei = np.where(aus, self.frei, self.frei + self.c * de)
        self.e_n = np.where(aus, 0, e_neu)
        self.e_s = np.where(aus, 0, eps_m - self.frei)
        self.ks = np.where(aus, 0, self.ks)
        for h in self.hist:
            h[1][aus] = 0
        if kriechen:
            self.hist.append([tau, de])
            if nichtlinear:
                fck = max(1, beta_cc(tau) * 38 - 8) if tau < 28 else self.B['fck']
                self.ks = self.ks - de * E / fck
                self.g = np.where(self.ks > 0.45, np.exp(1.5 * (np.minimum(self.ks, 1) - 0.45)), 1)
        self.c = np.zeros_like(self.c)

    def alter(self, t, e_t):
        """Festigkeit im Alter t: vorhandene Dehnung bleibt"""
        if not e_t:
            return
        b = beta_cc(t)
        self.fd, self.fz = b, b if t < 28 else b ** (2 / 3)
        druck = self.e_n < 0
        s = self.e_n * self.B['Ecm']
        lo, hi = np.full_like(s, -self.B['ec1']), np.zeros_like(s)
        for _ in range(45):
            m = (lo + hi) / 2
            lo = np.where(self.kennlinie(m) < s, m, lo)
            hi = np.where(self.kennlinie(m) < s, hi, m)
        neu = np.where(druck, (lo + hi) / 2, self.e_s)
        self.frei = self.frei + self.e_s - neu
        self.e_s = neu

    def schritt(self, ta, te, h0, kriechen, schwinden, e_t=False):
        tm = math.sqrt(ta * te) if not math.isinf(te) else math.inf
        self.alter(te if not math.isinf(te) else 1e12, e_t)
        self.tage = te - ta if self.spann else 0.0
        c = 0.0
        g = self.g
        if kriechen:
            for tau, de in self.hist:
                self.frei = self.frei + (phi(te, tau, h0, self.B) - phi(ta, tau, h0, self.B)) / 1.05 * g * de
            c = phi(te, tm, h0, self.B) / 1.05 if not math.isinf(te) else 0.0
        zus = 1 / beta_cc(tm) ** 0.3 - 1 if e_t else 0.0
        if schwinden:
            d = eps_cs(te, h0, self.B) - eps_cs(ta, h0, self.B)
            self.frei = self.frei + d
            self.cs += d
        self.c = g * c + zus
        return tm

    def w(self):
        return max((self.stahl_sigma(self.e0 + self.k * zs, zs, d)[2] for _, zs, d in self.stahl), default=0)


def alter_folge(t0, dauer, n):
    return [t0 + math.exp(x) for x in np.linspace(math.log(0.02), math.log(dauer), n)]


def querschnitt(N, M, b=0.3, h=0.5, stahl=((12.566e-4, 0.45, 0),), t0=28.0, dauer=18250.0, kriechen=True, schwinden=False, e_t=False,
                nichtlinear=False, n=150, streifen=400, eps_e=None, spann=(), M_danach=None):
    """N [kN], M [kNm] konstant: Verlauf (Alter, ε in halber Höhe, κ, σ_co, σ_s der letzten Lage, Risshöhe, w, mit Spannglied σ_p und
    Relaxationsverlust); M_danach = Moment am Ende ohne weitere Zeit"""
    N, M = N / 1000, M / 1000
    q = Schnitt(b, h, list(stahl), streifen, eps_e=eps_e, spann=spann)
    h0 = 2 * b * h / (2 * (b + h)) * 1000
    q.alter(t0, e_t)
    if e_t:
        q.c[:] = 1 / beta_cc(t0) ** 0.3 - 1
    erg = []

    def zeile(t):
        erg.append((t, q.e0 + q.k * h / 2, q.k, q.sig[0], q.stahl_sigma(q.e0 + q.k * q.stahl[-1][1], q.stahl[-1][1], q.stahl[-1][2])[0],
                    q.riss.sum() * h / streifen, q.w())
                   + ((q.spannstahl(0, q.e0, q.k)[0] - q.relax[0], q.relax[0]) if spann else ()))
    for lam in ((0.25, 0.5, 0.75, 0.9, 1.0) if eps_e else (1.0,)):
        if q.loese(lam * N, lam * M) is None:
            return erg
        if eps_e:
            q.e_max = np.maximum(q.e_max, q.es)
    q.uebernehmen(t0, kriechen, nichtlinear)
    zeile(t0)
    ta = t0
    for te in alter_folge(t0, dauer, n):
        tm = q.schritt(ta, te, h0, kriechen, schwinden, e_t)
        if q.loese(N, M) is None:
            return erg
        q.uebernehmen(tm, kriechen, nichtlinear)
        zeile(te)
        ta = te
    if M_danach is not None and q.loese(N, M_danach / 1000) is not None:
        zeile(ta)
    return erg


def stuetze(F, e, L, b, h, stahl, t0=28.0, dauer=18250.0, kriechen=True, schwinden=False, n=80, teile=8, streifen=100, spann=()):
    """beidseitig gelenkig, Last F [kN] mit gleicher Ausmitte e [m] an beiden Enden, halbe Stütze mit teile Abschnitten (symmetrisch).
    Rückgabe: Verlauf (Alter, w in der Mitte [mm]) bis zum letzten Gleichgewicht"""
    F = F / 1000
    h0 = 2 * b * h / (2 * (b + h)) * 1000
    q = [Schnitt(b, h, list(stahl), streifen, spann=spann) for _ in range(teile + 1)]
    x = np.linspace(0, L / 2, teile + 1)
    dx = x[1]
    w = np.zeros(teile + 1)

    def biegelinie(kap):
        """w(0) = 0, w'(L/2) = 0, w'' = −κ; Krümmung zwischen den Stellen parabelförmig (Simpson mit Mittelwerten aus Interpolation)"""
        xf = np.linspace(0, L / 2, 20 * teile + 1)
        from_poly = np.interp(xf, x, kap)
        for i in range(teile):                      # quadratische Interpolation je Abschnitt
            j = min(max(i, 1), teile - 1)
            p = np.polyfit(x[j - 1:j + 2], kap[j - 1:j + 2], 2)
            m = (xf >= x[i]) & (xf <= x[i + 1])
            from_poly[m] = np.polyval(p, xf[m])
        d = xf[1]
        innen = np.concatenate([[0], np.cumsum((from_poly[1:] + from_poly[:-1]) / 2 * d)])
        s = innen[-1] - innen                       # w' = ∫_x^{L/2} κ
        wf = np.concatenate([[0], np.cumsum((s[1:] + s[:-1]) / 2 * d)])
        return np.interp(x, xf, wf)

    def dehnung_spannglied(i):
        """mittlere Dehnung der halben Stütze in Höhe des Spannglieds (Simpson)"""
        e = [s.e0 + s.k * spann[i][1] for s in q]
        return (e[0] + e[-1] + 4 * sum(e[1:-1:2]) + 2 * sum(e[2:-1:2])) / (3 * teile)

    ohne = bool(spann) and len(spann[0]) == 5
    if ohne:
        for s in q:
            s.mittel = [0.0 for _ in spann]

    def gleichgewicht():
        if not ohne:
            return gleichgewicht_fest()
        for _ in range(60):
            if not gleichgewicht_fest():
                return False
            neu = [dehnung_spannglied(i) for i in range(len(spann))]
            d = max(abs(a - b) for a, b in zip(neu, q[0].mittel))
            for s in q:
                s.mittel = neu
            if d < 1e-10:
                return True
        return False

    def gleichgewicht_fest():
        nonlocal w
        start = w.copy()
        alt_w, alt_r = None, None
        omega = 1.0
        for it in range(400):
            kap = np.zeros(teile + 1)
            for i, s in enumerate(q):
                r = s.loese(-F, F * (e + w[i]))
                if r is None:
                    w = start
                    return False
                kap[i] = r[1]
            neu = biegelinie(kap)
            r = neu - w
            if np.max(np.abs(r)) < 1e-8:
                return True
            if np.max(np.abs(neu)) > L / 5:
                break
            if alt_r is not None:                   # Aitken
                d = r - alt_r
                omega = -omega * float(alt_r @ d) / max(float(d @ d), 1e-30)
                omega = min(max(omega, 0.05), 20.0)
            alt_w, alt_r = w.copy(), r.copy()
            w = w + omega * r
        w = start
        return False
    erg = []
    # Last in Stufen, damit die Risse vom Rand her kommen
    F_voll = F
    for lam in (0.25, 0.5, 0.75, 1.0):
        F = lam * F_voll
        if not gleichgewicht():
            return erg
    for s in q:
        s.uebernehmen(t0, kriechen)
    erg.append((t0, w[-1] * 1000))
    ta = t0
    for te in alter_folge(t0, dauer, n):
        tm = 0
        for s in q:
            tm = s.schritt(ta, te, h0, kriechen, schwinden)
        if not gleichgewicht():
            return erg
        for s in q:
            s.uebernehmen(tm, kriechen)
        erg.append((te, w[-1] * 1000))
        ta = te
    return erg


def balken(q, L, **kw):
    """Einfeldträger mit Gleichlast q [kN/m]: Durchbiegung in der Mitte [mm] am Anfang und am Ende, w = ∫ κ x dx bis L/2 (statisch
    bestimmt, darum jeder Querschnitt für sich), 4 Abschnitte mit je 3 Gaußpunkten"""
    xg, wg = np.polynomial.legendre.leggauss(3)
    l = L / 8
    w = [0.0, 0.0]
    for x0 in (0, l, 2 * l, 3 * l):
        for g, wi in zip(xg, wg):
            x = x0 + l * (1 + g) / 2
            erg = querschnitt(0, q * x * (L - x) / 2, **kw)
            for i in (0, -1):
                w[i] += wi * l / 2 * x * erg[i][2] * 1e3
    return [(28.0, w[0]), (28.0 + 18250.0, w[1])]


S4 = ((12.566e-4, 0.45, 0),)
S4D = ((12.566e-4, 0.45, 20),)
SP_O = ((10e-4, 0.50, 1000.0, 2.5, 'ohne'),)
SP_U = ((10e-4, 0.50, 1000.0, 2.5),)            # 10 cm² bei z = 50 cm, σ_p0 = 1000, ρ_1000 = 2,5 %
S10 = ((10e-4, 0.55, 0),)
V60 = dict(b=0.3, h=0.6, stahl=S10, spann=SP_U)
STUETZE = ((6.2832e-4, 0.05, 0), (6.2832e-4, 0.25, 0))
FAELLE = {
    'a1': lambda: querschnitt(0, 100),
    'a2': lambda: querschnitt(0, 100, schwinden=True),
    'a3': lambda: querschnitt(0, 30),
    'a4': lambda: querschnitt(0, 30, schwinden=True),
    'b1': lambda: querschnitt(0, 100, stahl=S4D, schwinden=True),
    'c1': lambda: querschnitt(-1500, 100, stahl=((12.566e-4, 0.05, 0),) + S4, nichtlinear=True),
    'c2': lambda: querschnitt(-1500, 100, stahl=((12.566e-4, 0.05, 0),) + S4),
    'd1': lambda: querschnitt(0, 30, t0=3.5, e_t=True, schwinden=True),
    'e1': lambda: stuetze(300, 0.03, 6.0, 0.3, 0.3, STUETZE),
    'e2': lambda: stuetze(700, 0.03, 6.0, 0.3, 0.3, STUETZE),
    'e3': lambda: stuetze(800, 0.03, 8.0, 0.3, 0.3, STUETZE),
    'e4': lambda: stuetze(900, 0.03, 8.0, 0.3, 0.3, STUETZE),
    'f1': lambda: balken(25, 6.0, stahl=S4D, schwinden=True, n=100, streifen=300),
    'g1': lambda: querschnitt(0, 60, schwinden=True, eps_e=1e-3),
    's1': lambda: querschnitt(0, 420, schwinden=True, **V60),
    's2': lambda: querschnitt(0, 330, schwinden=True, **V60),
    's3': lambda: querschnitt(0, 420, kriechen=False, **V60),
    's4': lambda: querschnitt(0, 150, schwinden=True, M_danach=420, **V60),
    's5': lambda: querschnitt(0, 420, schwinden=True, t0=10.0, e_t=True, **V60),
    's6': lambda: querschnitt(0, 200, schwinden=True, **V60),
    'o1': lambda: querschnitt(0, 420, schwinden=True, **{**V60, 'spann': SP_O}),
    'o2': lambda: querschnitt(0, 420, kriechen=False, **{**V60, 'spann': SP_O}),
    'o3': lambda: querschnitt(0, 150, schwinden=True, M_danach=420, **{**V60, 'spann': SP_O}),
    'o4': lambda: querschnitt(0, 200, schwinden=True, **{**V60, 'spann': SP_O}),
    'o5': lambda: querschnitt(0, 420, schwinden=True, t0=10.0, e_t=True, **{**V60, 'spann': SP_O}),
    'o7': lambda: stuetze(500, 0.03, 8.0, 0.3, 0.3, STUETZE, schwinden=True, spann=((3e-4, 0.15, 1000.0, 2.5, 'ohne'),)),
    's7': lambda: stuetze(500, 0.03, 8.0, 0.3, 0.3, STUETZE, schwinden=True, spann=((3e-4, 0.15, 1000.0, 2.5),)),
}


def rechne(name):
    return name, FAELLE[name]()


if __name__ == '__main__':
    namen = sys.argv[1:] or list(FAELLE)
    with ProcessPoolExecutor(4, mp_context=multiprocessing.get_context("fork")) as pool:
        for name, erg in pool.map(rechne, namen):
            print(name)
            riss = next((z for z in erg if len(z) > 2 and z[5] > 0), None)
            for z in (erg[0], erg[-1]):
                if len(z) == 2:
                    print(f'   Alter {z[0]:9.1f}: w = {z[1]:.3f} mm')
                else:
                    print(f'   Alter {z[0]:9.1f}: eps_m = {z[1] * 1e3:.5f} ‰, kappa = {z[2] * 1e3:.5f} ‰/m, s_co = {z[3]:.3f}, '
                          f's_s = {z[4]:.3f}, Riss {z[5] * 100:.2f} cm, w = {z[6]:.4f} mm'
                          + (f', s_p = {z[7]:.3f}, Relaxation {z[8]:.3f}' if len(z) > 7 else ''))
            if riss and riss is not erg[0]:
                i = erg.index(riss)
                print(f'   Erstriss zwischen Alter {erg[i - 1][0]:.1f} und {riss[0]:.1f}')
