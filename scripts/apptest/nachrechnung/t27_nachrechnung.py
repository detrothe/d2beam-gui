# Sollwerte für t27 (Stufe 5a/5b: Hysterese Masing und Takeda, zyklischer Pushover).
#
# t27a/b: Drehfeder als Lagerfeder am Knoten A, Knotenmoment M = 1 kNm an A, Wegsteuerung auf phi(A):
#         der Lastfaktor ist direkt das Federmoment, lambda = F(s) mit s = phi. Rückgrat Polygon
#         (2 mrad; 50) (12 mrad; 70), gespiegelt, danach konstant. Ziele 6; -6; 12; 4; 14 mrad, je 6 Schritte.
# t27c/d: Kragarm L = 4 m, EI = 48000 kNm², Drehfeder an der Einspannung elastisch-plastisch c = 25000 kNm/rad,
#         M_y = 50 kNm (c: FederElastoPlastisch, d: Polygon mit Masing), P = 1 kN an der Spitze,
#         Wegsteuerung w Spitze 20; -20; 30 mm, je 8 Schritte.
#
# Die Hystereseregeln sind hier unabhängig vom App-Code nach der Beschreibung im Entwurf programmiert
# (Masing mit Gedächtnis, Takeda vereinfacht). Aufruf: python3 t27_nachrechnung.py

def rueckgrat(s):
    """Polygon (0;0) (2;50) (12;70), gespiegelt, danach konstant; s in mrad"""
    a = abs(s)
    if a <= 2.0:
        F = 25.0 * a
    elif a <= 12.0:
        F = 50.0 + 2.0 * (a - 2.0)
    else:
        F = 70.0
    return F if s >= 0 else -F


def masing(pfad):
    """Masing: Äste F = F_r + 2 F_R((s - s_r)/2), Gedächtnis (Schleife schließen), Rückkehr aufs Rückgrat
    auf der Gegenseite frühestens beim Spiegelpunkt des Umkehrpunkts bzw. der größten bisherigen Verformung"""
    erg = []
    smax = {1: 0.0, -1: 0.0}
    stapel = []          # Umkehrpunkte
    d = 0
    sc, Fc = 0.0, 0.0
    for s in pfad:
        r = (s > sc) - (s < sc)
        if r != 0:
            if d != 0 and r != d:
                stapel.append((sc, Fc))
            d = r
        while True:
            if not stapel:
                F = rueckgrat(s)
                break
            if len(stapel) >= 2 and (s - stapel[-2][0]) * d > 0:
                del stapel[-2:]
                continue
            sr, Fr = stapel[-1]
            F = Fr + 2.0 * rueckgrat((s - sr) / 2.0)
            if len(stapel) == 1 and s * d >= max(abs(sr), abs(smax[d])) and d * (F - rueckgrat(s)) >= 0:
                stapel.clear()
                F = rueckgrat(s)
            break
        if not stapel and s != 0.0:
            sg = 1 if s > 0 else -1
            smax[sg] = max(smax[sg], abs(s)) * sg if abs(s) > abs(smax[sg]) else smax[sg]
        sc, Fc = s, F
        erg.append(F)
    return erg


def takeda(pfad, alpha):
    """Takeda vereinfacht: Entlastung k0 (s_y/s_max)^alpha bis F = 0, dann zum größten Punkt der Gegenseite"""
    sy, Fy = 2.0, 50.0
    k0 = Fy / sy
    smax = {1: 0.0, -1: 0.0}

    def ku(seite):
        m = abs(smax[seite])
        return k0 * (sy / m) ** alpha if m > sy else k0

    def ziel(seite):
        m = smax[seite]
        if abs(m) > sy:
            return m, rueckgrat(m)
        return seite * sy, seite * Fy

    erg = []
    modus = ('r',)
    d = 0
    sc, Fc = 0.0, 0.0
    for s in pfad:
        r = (s > sc) - (s < sc)
        if d != 0 and r != 0 and r != d:
            if Fc == 0.0:
                if modus[0] != 'r':
                    modus = ('w', sc, r)
            elif (Fc > 0) - (Fc < 0) == -r and modus[0] != 'e':
                sg = 1 if Fc > 0 else -1
                modus = ('e', sc, Fc, ku(sg), modus)
        if r != 0:
            d = r
        while True:
            if modus[0] == 'r':
                F = rueckgrat(s)
                break
            if modus[0] == 'e':
                _, sr, Fr, k, vorher = modus
                sg = 1 if Fr > 0 else -1
                F = Fr + k * (s - sr)
                if (s - sr) * sg > 0:
                    modus = vorher
                    continue
                if F * sg < 0:
                    modus = ('w', sr - Fr / k, -sg)
                    continue
                break
            _, s0, seite = modus
            zs, zF = ziel(seite)
            if (s - zs) * seite >= 0:
                modus = ('r',)
                continue
            F = zF * (s - s0) / (zs - s0)
            break
        if modus[0] == 'r' and s != 0.0:
            sg = 1 if s > 0 else -1
            if abs(s) > abs(smax[sg]):
                smax[sg] = s
        sc, Fc = s, F
        erg.append(F)
    return erg


def pfad_zyklisch(ziele, n, start=0.0):
    pfad = []
    u0 = start
    for z in ziele:
        pfad += [u0 + (z - u0) * (i + 1) / n for i in range(n)]
        u0 = z
    return pfad


if __name__ == '__main__':
    pfad = pfad_zyklisch([6.0, -6.0, 12.0, 4.0, 14.0], 6)
    m = masing(pfad)
    t = takeda(pfad, 0.5)
    print('t27a/b: Schritt, phi [mrad], lambda Masing, lambda Takeda (alpha = 0,5)')
    for i, (s, a, b) in enumerate(zip(pfad, m, t)):
        print(f'{i + 1:3d} {s:9.4f} {a:10.4f} {b:10.4f}')

    # t27c/d: Kragarm, Feder in Reihe mit dem elastischen Balken, Plateau lambda = M_y / L
    L, EI, c, My = 4.0, 48000.0, 25000.0, 50.0
    k = 1.0 / (L ** 2 / c + L ** 3 / (3.0 * EI)) / 1000.0     # Lastfaktor je mm Spitzenverschiebung
    Py = My / L
    pfad = pfad_zyklisch([20.0, -20.0, 30.0], 8)
    print(f'\nt27c/d: k = {k:.6f} je mm, lambda_y = {Py}')
    lam, uc = 0.0, 0.0
    for i, u in enumerate(pfad):
        lam = max(-Py, min(Py, lam + k * (u - uc)))
        uc = u
        print(f'{i + 1:3d} {u:9.4f} {lam:10.4f}')
