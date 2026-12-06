# Sollwerte für t29 (Stufe 5d: Zeitverlauf nichtlinear, FNA).
#
# Unabhängig vom App-Code: direkte Integration des Einmassenschwingers mit elastisch-plastischer Rückstellkraft
# (Newmark, mittlere Beschleunigung, Newton, 200 Unterschritte je Zeitschritt, Anregung zwischen den
# Zeitschritten linear wie in der App), also ohne Ansatzvektoren und Pseudolasten.
#
# Modell wie t28a-c: Kragarm L = 4 m, EI = 48000 kNm², masselos, Kopfmasse 10 t, am Fuß ein Federgelenk (Drehfeder)
# c = 1e5 kNm/rad. Kopfverschiebung w = P (L³/(3 EI) + L²/c), also k = 1/(L³/(3 EI) + L²/c). Fußmoment M = P L.
#   a) Drehfeder elastisch-plastisch M_y = ±40 kNm, d. h. P_y = 10 kN: Einmassenschwinger mit elastisch-plastischer
#      Rückstellkraft (Entlastung mit k). Bodenbeschleunigung Halbsinus in z, a = 3 m/s², t_d = 0,2 s, xi = 5 %
#      (bezogen auf die elastische Eigenfrequenz), dt = 0,005 s, 2 s. Federverdrehung im Gelenk
#      s = M/c + plastischer Anteil = (w - P L³/(3 EI)) / L.
#   b) dieselbe Feder mit M_y = ±1000 kNm (bleibt elastisch), Sprunglast P = 10 kN am Kopf, xi = 5 %: geschlossene
#      Lösung u = u_st (1 - e^(-xi w t) (cos wD t + xi/sqrt(1-xi²) sin wD t)).
#   c) wie a), die Drehfeder als Knotenfeder im Lager: dieselben Werte.
# Vorzeichen: hier M = L·R (positiv bei w > 0). Die App gibt Federverdrehung und -moment im Sinn der Kennlinie aus
# (Konvention I am Stabanfang), dort ist bei w < 0 das Moment positiv: Federtabelle max s = -min s von hier.
# Aufruf: python3 t29_nachrechnung.py
import math

EI, L, c_feder, m = 48000.0, 4.0, 1.0e5, 10.0
k = 1.0 / (L ** 3 / (3 * EI) + L ** 2 / c_feder)
w = math.sqrt(k / m)
print(f'k = {k:.4f} kN/m, omega = {w:.5f} rad/s, T = {2 * math.pi / w:.5f} s')


def newmark_epp(m, c, k, Py, p_gitter, dt, n_unter=200):
    """m u'' + c u' + R(u) = p(t), R elastisch-plastisch (k, ±Py), p linear zwischen den Gitterpunkten.
    Rückgabe: u, R, plastische Verschiebung u_p an den Gitterpunkten"""
    h = dt / n_unter
    u, v, up = 0.0, 0.0, 0.0
    R = lambda uu, upp: max(-Py, min(Py, k * (uu - upp)))
    a = (p_gitter[0] - c * v - R(u, up)) / m
    erg = [(u, R(u, up), up)]
    for i in range(len(p_gitter) - 1):
        for j in range(n_unter):
            p1 = p_gitter[i] + (p_gitter[i + 1] - p_gitter[i]) * (j + 1) / n_unter
            # Newmark beta = 1/4, gamma = 1/2: u1 = u + h v + h²/4 (a + a1), v1 = v + h/2 (a + a1)
            def res(u1):
                a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
                v1 = v + h / 2 * (a + a1)
                return m * a1 + c * v1 + R(u1, up) - p1
            # R stückweise linear: Newton mit Tangente, sicherheitshalber mit Intervallhalbierung
            u1 = u + h * v
            for _ in range(60):
                r = res(u1)
                kt = 4 * m / h ** 2 + 2 * c / h + (k if abs(k * (u1 - up)) < Py else 0.0)
                du = -r / kt
                u1 += du
                if abs(du) < 1e-15:
                    break
            a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
            v = v + h / 2 * (a + a1)
            a = a1
            u = u1
            if k * (u - up) > Py:
                up = u - Py / k
            elif k * (u - up) < -Py:
                up = u + Py / k
        erg.append((u, R(u, up), up))
    return erg


def extrem(t, w):
    imax = max(range(len(w)), key=lambda i: w[i]); imin = min(range(len(w)), key=lambda i: w[i])
    return (w[imax], t[imax]), (w[imin], t[imin])


# ---------------------------------------------------------------- a) elastisch-plastisch, Halbsinus
xi, dt = 0.05, 0.005
c_d = 2 * xi * w * m
Py = 40.0 / L
t = [dt * i for i in range(401)]
ag = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
erg = newmark_epp(m, c_d, k, Py, [-m * a for a in ag], dt)
u = [1000 * e[0] for e in erg]
M = [L * e[1] for e in erg]
s = [1000 * (e[0] - e[1] * L ** 3 / (3 * EI)) / L for e in erg]        # Federverdrehung in mrad
print('\nt29a elastisch-plastisch, Halbsinus 3 m/s², t_d = 0,2 s')
for i in range(0, len(t), 20):
    print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {M[i]:9.4f} kNm  s = {s[i]:9.4f} mrad')
(mx, tmx), (mn, tmn) = extrem(t, u)
print(f'  w: max {mx:.4f} mm bei {tmx:.3f}, min {mn:.4f} mm bei {tmn:.3f}, Ende {u[-1]:.4f} mm')
(mx, tmx), (mn, tmn) = extrem(t, s)
print(f'  s: max {mx:.4f} mrad bei {tmx:.3f}, min {mn:.4f} mrad bei {tmn:.3f}, Ende {s[-1]:.4f} mrad')
(mx, tmx), (mn, tmn) = extrem(t, M)
print(f'  M: max {mx:.4f} kNm, min {mn:.4f} kNm')
print(f'  bleibende Kopfverschiebung (plastisch) {1000 * erg[-1][2]:.4f} mm')
# dissipierte Arbeit = plastische Arbeit P_y |Δu_p| (Last nur in eine Richtung plastisch), in kNm
print(f'  E_hyst = P_y |u_p| = {Py * abs(erg[-1][2]):.5f} kNm')

# ---------------------------------------------------------------- b) bleibt elastisch, Sprunglast
wd = w * math.sqrt(1 - xi * xi); ust = 10.0 / k
t = [0.01 * i for i in range(101)]
u = [1000 * ust * (1 - math.exp(-xi * w * x) * (math.cos(wd * x) + xi / math.sqrt(1 - xi * xi) * math.sin(wd * x))) for x in t]
print('\nt29b elastisch bleibend, Sprunglast 10 kN')
for i in range(0, len(t), 5):
    print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {k * u[i] / 1000 * L:9.4f} kNm')
(mx, tmx), _ = extrem(t, u)
print(f'  max {mx:.4f} mm bei {tmx:.3f}')


# ---------------------------------------------------------------- d/e) nichtlinearer statischer Ausgangszustand
# Fußfeder bilinear: c = 1e5 kNm/rad bis M_y, danach Verfestigung 1000 kNm/rad, Masing-Hysterese (bei bilinearer
# Kennlinie = kinematische Verfestigung, elastischer Bereich 2 M_y). Kopflast P = 12 kN bleibt stehen (Kombination 1,
# statisch: M = 48 kNm, bei M_y = 40 im Fließen), dann Halbsinus 3 m/s² wie a). Gerechnet in Gesamtgrößen:
# m w'' + c w' + R(w) = P - m a_g mit R aus Stab (L³/3EI) und Feder in Reihe (innere Newton-Iteration in s).
# d) M_y = 40 kNm, e) M_y = 1000 kNm (bleibt elastisch, Ergebnis = statisch + linear).
class Kinematisch:
    def __init__(self, k1, k2, My):
        self.k1, self.My = k1, My
        self.H = k1 * k2 / (k1 - k2)
        self.sp, self.q = 0.0, 0.0                   # bestätigt
    def kraft(self, s):
        """Kraft und Tangente zum Stand s vom bestätigten Zustand aus (Rückprojektion)"""
        M = self.k1 * (s - self.sp)
        f = abs(M - self.q) - self.My
        if f <= 0.0:
            return M, self.k1, self.sp, self.q
        dg = f / (self.k1 + self.H); sg = 1.0 if M - self.q > 0 else -1.0
        sp, q = self.sp + sg * dg, self.q + sg * self.H * dg
        return self.k1 * (s - sp), self.k1 * self.H / (self.k1 + self.H), sp, q
    def bestaetigen(self, s):
        _, _, self.sp, self.q = self.kraft(s)


def stab_feder(feder, w, s_start):
    """w = M L²/(3EI) + L s: s und M zu w; Rückgabe R = M/L, dR/dw, s"""
    s = s_start
    for _ in range(100):
        M, kt, _, _ = feder.kraft(s)
        h = M * L ** 2 / (3 * EI) + L * s - w
        ds = -h / (kt * L ** 2 / (3 * EI) + L)
        s += ds
        if abs(ds) < 1e-16:
            break
    M, kt, _, _ = feder.kraft(s)
    return M / L, (kt / L) / (kt * L ** 2 / (3 * EI) + L), s


def newmark_feder(My, P, ag, dt, n_unter=200):
    feder = Kinematisch(1.0e5, 1000.0, My)
    # statischer Ausgangszustand: P monoton bis M = P L
    w, s = 0.0, 0.0
    for _ in range(100):
        R, kt, s = stab_feder(feder, w, s)
        w += (P - R) / kt
    R, kt, s = stab_feder(feder, w, s); feder.bestaetigen(s)
    erg = [(w, R * L, s)]
    W = 0.0; M_alt, s_alt, M0 = R * L, s, R * L
    h = dt / n_unter
    v = 0.0; a = (P - R) / m
    for i in range(len(ag) - 1):
        for j in range(n_unter):
            p1 = P - m * (ag[i] + (ag[i + 1] - ag[i]) * (j + 1) / n_unter)
            w1 = w + h * v; s1 = s
            for _ in range(60):
                R1, kt, s1 = stab_feder(feder, w1, s1)
                a1 = 4.0 / h ** 2 * (w1 - w - h * v) - a
                v1 = v + h / 2 * (a + a1)
                r = m * a1 + c_d * v1 + R1 - p1
                dw = -r / (4 * m / h ** 2 + 2 * c_d / h + kt)
                w1 += dw
                if abs(dw) < 1e-15:
                    break
            R1, _, s1 = stab_feder(feder, w1, s1)
            a1 = 4.0 / h ** 2 * (w1 - w - h * v) - a
            v = v + h / 2 * (a + a1); a = a1; w = w1; s = s1
            feder.bestaetigen(s)
            W += 0.5 * (R1 * L + M_alt) * (s - s_alt); M_alt, s_alt = R1 * L, s
        erg.append((w, R1 * L, s))
    newmark_feder.E_hyst = W - (M_alt ** 2 - M0 ** 2) / (2 * 1.0e5)     # ∫M ds minus elastisch gespeichert
    return erg


t = [0.005 * i for i in range(401)]
ag = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
for name, My in (('t29d plastischer Ausgangszustand, M_y = 40 kNm', 40.0), ('t29e elastisch bleibend, M_y = 1000 kNm', 1000.0)):
    erg = newmark_feder(My, 12.0, ag, 0.005)
    u = [1000 * e[0] for e in erg]; M = [e[1] for e in erg]; s = [1000 * e[2] for e in erg]
    print(f'\n{name}, Kopflast 12 kN, Halbsinus 3 m/s²')
    for i in range(0, len(t), 20):
        print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {M[i]:9.4f} kNm  s = {s[i]:9.4f} mrad')
    (mx, tmx), (mn, tmn) = extrem(t, u)
    print(f'  w: max {mx:.4f} mm bei {tmx:.3f}, min {mn:.4f} mm bei {tmn:.3f}, Ende {u[-1]:.4f} mm')
    (mx, tmx), (mn, tmn) = extrem(t, s)
    print(f'  s: stat {s[0]:.4f} mrad, max {mx:.4f} bei {tmx:.3f}, min {mn:.4f} bei {tmn:.3f}, Ende {s[-1]:.4f} mrad')
    (mx, tmx), (mn, tmn) = extrem(t, M)
    print(f'  M: stat {M[0]:.4f} kNm, max {mx:.4f} bei {tmx:.3f}, min {mn:.4f} bei {tmn:.3f}, Ende {M[-1]:.4f} kNm')
    print(f'  E_hyst (ab Ausgangszustand) = {newmark_feder.E_hyst:.5f} kNm')


# ---------------------------------------------------------------- f/g) M-N-Interaktion
# Fußfeder elastisch-plastisch M_y = 40 kNm mit Rechteck-Interaktion M_y,N = M_y (1 - (N/N_pl)²), N_pl = 600 kN.
# f) Druck N = -300 kN aus dem Ausgangszustand (Kopflast in -x), konstant (Längsschwingung nicht angeregt):
#    Einmassenschwinger wie a) mit M_y,N = 30 kNm, Halbsinus in z wie a).
# g) ohne Ausgangszustand, Bodenbeschleunigung in x (Stablängsrichtung) Halbsinus 30 m/s², 0,4 s, und in z wie a):
#    Längsschwinger m u'' + c_a u' + (EA/L) u = -m a_gx (ξ = 5 %), N = EA/L·u (Zug positiv), gleichzeitig der
#    Biegeschwinger mit der Fließgrenze aus N(t) (Rückprojektion mit der aktuellen Fließgrenze).
def newmark_epp_mn(ag_z, ag_x, dt, N0=0.0, n_unter=200):
    EA = 30000.0 * 1000.0 * 0.12                  # E = 30000 MN/m², A = 1200 cm²
    ka = EA / L; wa = math.sqrt(ka / m); ca = 2 * xi * wa * m
    h = dt / n_unter
    u, v, up = 0.0, 0.0, 0.0                      # Biegung
    x, vx = 0.0, 0.0                              # Längs
    Py = lambda N: 40.0 / L * max(0.0, 1.0 - (N / 600.0) ** 2)
    R = lambda uu, upp, N: max(-Py(N), min(Py(N), k * (uu - upp)))
    a = 0.0; ax_ = -ag_x[0]
    erg = [(u, R(u, up, N0), N0)]
    for i in range(len(ag_z) - 1):
        for j in range(n_unter):
            f = (j + 1) / n_unter
            pz = -m * (ag_z[i] + (ag_z[i + 1] - ag_z[i]) * f)
            px = -m * (ag_x[i] + (ag_x[i + 1] - ag_x[i]) * f)
            # Längs linear (Newmark exakt lösbar)
            x1 = (px + m * (4 / h ** 2 * (x + h * vx) + ax_) + ca * (2 / h * x + vx)) / (4 * m / h ** 2 + 2 * ca / h + ka)
            ax1 = 4 / h ** 2 * (x1 - x - h * vx) - ax_
            vx = vx + h / 2 * (ax_ + ax1); ax_ = ax1; x = x1
            N = N0 + ka * x
            u1 = u + h * v
            for _ in range(60):
                a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
                v1 = v + h / 2 * (a + a1)
                r = m * a1 + c_d * v1 + R(u1, up, N) - pz
                kt = 4 * m / h ** 2 + 2 * c_d / h + (k if abs(k * (u1 - up)) < Py(N) else 0.0)
                du = -r / kt; u1 += du
                if abs(du) < 1e-15:
                    break
            a1 = 4.0 / h ** 2 * (u1 - u - h * v) - a
            v = v + h / 2 * (a + a1); a = a1; u = u1
            up_alt = up
            if k * (u - up) > Py(N): up = u - Py(N) / k
            elif k * (u - up) < -Py(N): up = u + Py(N) / k
            newmark_epp_mn.E += Py(N) * abs(up - up_alt)          # plastische Arbeit
        erg.append((u, R(u, up, N), N))
    return erg


t = [0.005 * i for i in range(401)]
agz = [3.0 * math.sin(math.pi * x / 0.2) if x <= 0.2 + 1e-12 else 0.0 for x in t]
agx = [30.0 * math.sin(math.pi * x / 0.4) if x <= 0.4 + 1e-12 else 0.0 for x in t]
for name, ax_l, N0 in (('t29f N = -300 kN konstant', [0.0] * len(t), -300.0), ('t29g N(t) aus a_gx', agx, 0.0)):
    newmark_epp_mn.E = 0.0
    erg = newmark_epp_mn(agz, ax_l, 0.005, N0)
    u = [1000 * e[0] for e in erg]; M = [L * e[1] for e in erg]; N = [e[2] for e in erg]
    s = [1000 * (e[0] - e[1] * L ** 3 / (3 * EI)) / L for e in erg]
    print(f'\n{name}')
    for i in range(0, len(t), 20):
        print(f'  t = {t[i]:6.3f}  w = {u[i]:10.4f} mm  M = {M[i]:9.4f} kNm  s = {s[i]:9.4f} mrad  N = {N[i]:9.3f} kN')
    (mx, tmx), (mn, tmn) = extrem(t, u)
    print(f'  w: min {mn:.4f} mm bei {tmn:.3f}, Ende {u[-1]:.4f} mm')
    (mx, tmx), (mn, tmn) = extrem(t, s)
    print(f'  s: min {mn:.4f} mrad bei {tmn:.3f}, Ende {s[-1]:.4f} mrad')
    (mx, tmx), (mn, tmn) = extrem(t, M)
    print(f'  M: max {mx:.4f} kNm bei {tmx:.3f}, min {mn:.4f} kNm bei {tmn:.3f}, Ende {M[-1]:.4f}')
    (mx, tmx), (mn, tmn) = extrem(t, N)
    print(f'  N: max {mx:.4f} kN bei {tmx:.3f}, min {mn:.4f} kN bei {tmn:.3f}')
    print(f'  E_hyst = ∫P_y |du_p| = {newmark_epp_mn.E:.5f} kNm')
