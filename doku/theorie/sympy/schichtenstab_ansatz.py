#!/usr/bin/env python3
"""Schichtenstab: Ansatzfunktionen mit Blasen, Genauigkeit und numerische Integration (Theorie-Handbuch Kap. 20).

Die Ansätze sind dieselben wie in src/pages/schicht_rechnen.ts (ansatzfunktionen):
  Reihenfolge u1, w1, φ1, u2, w2, φ2, dann p Blasen für u: ξ(1−ξ)(2ξ−1)^j (j = 0 … p−1),
  dann p−1 Blasen für w: ξ²(1−ξ)²(2ξ−1)^j (j = 0 … p−2); φ = −w'.

Geprüft wird:
  1. Randwerte: Blasen verschwinden an beiden Enden (w-Blasen auch mit der Neigung).
  2. Entkopplung: bei konstantem EA, EI und ES = 0 sind Blasen und Endfunktionen in K entkoppelt.
  3. Galerkin-Lösungen mit einem Element gegen die exakte Lösung (beidseitig eingespannt und gelenkig mit q,
     Trapezlast, Stab mit konstanter Längslast n).
  4. Gauss mit p+1 bzw. Lobatto mit p+2 Punkten integriert K exakt.

Aufruf: python3 schichtenstab_ansatz.py
"""
import sympy as sp

xi, L, EA, EI = sp.symbols('xi L EA EI', positive=True)


def ansatz(p):
    """Liste von (ist_u, N(ξ)) in der Reihenfolge des Programmcodes."""
    h1 = 1 - 3 * xi**2 + 2 * xi**3
    h2 = xi - 2 * xi**2 + xi**3
    h3 = 3 * xi**2 - 2 * xi**3
    h4 = -xi**2 + xi**3
    f = [(True, 1 - xi), (False, h1), (False, -L * h2), (True, xi), (False, h3), (False, -L * h4)]
    for j in range(p):
        f.append((True, sp.expand(xi * (1 - xi) * (2 * xi - 1)**j)))
    for j in range(p - 1):
        f.append((False, sp.expand(xi**2 * (1 - xi)**2 * (2 * xi - 1)**j)))
    return f


def steifigkeit(p, EA_=EA, EI_=EI, ES_=0):
    """K = ∫ Bᵀ D B dx exakt, ε0 = u', κ = −w''."""
    f = ansatz(p)
    n = len(f)
    Be = [sp.diff(N, xi) / L if u else 0 for u, N in f]
    Bk = [0 if u else -sp.diff(N, xi, 2) / L**2 for u, N in f]
    K = sp.zeros(n, n)
    for a in range(n):
        for b in range(n):
            ig = EA_ * Be[a] * Be[b] + ES_ * (Be[a] * Bk[b] + Bk[a] * Be[b]) + EI_ * Bk[a] * Bk[b]
            K[a, b] = sp.integrate(ig * L, (xi, 0, 1))
    return sp.simplify(K)


def lastvektor(p, qz=0, nx=0):
    f = ansatz(p)
    return sp.Matrix([sp.integrate(N * (nx if u else qz) * L, (xi, 0, 1)) for u, N in f])


def loese(p, fest, qz=0, nx=0):
    """Ein Element, fest = Indizes der gehaltenen Endfreiheitsgrade (0..5); Rückgabe d (alle Freiheitsgrade)."""
    K = steifigkeit(p)
    F = lastvektor(p, qz, nx)
    n = K.shape[0]
    frei = [i for i in range(n) if i not in fest]
    d = sp.zeros(n, 1)
    df = K.extract(frei, frei).LUsolve(F.extract(frei, [0]))
    for k, i in enumerate(frei):
        d[i] = sp.simplify(df[k])
    return d


def feld(p, d, welche_u):
    f = ansatz(p)
    return sp.expand(sum(d[i] * N for i, (u, N) in enumerate(f) if u == welche_u))


def gauss(n):
    t = sp.Symbol('t')
    P = sp.legendre(n, t)
    xs = sorted(sp.Poly(P, t).nroots(n=40))
    w = [2 / ((1 - x**2) * sp.diff(P, t).subs(t, x)**2) for x in xs]
    return [(x + 1) / 2 for x in xs], [wi / 2 for wi in w]


def lobatto(n):
    t = sp.Symbol('t')
    dP = sp.diff(sp.legendre(n - 1, t), t)
    innen = sorted(sp.Poly(dP, t).nroots(n=40)) if n > 2 else []
    xs = [-1] + innen + [1]
    w = [sp.Rational(2, n * (n - 1)) / sp.legendre(n - 1, x)**2 for x in xs]
    return [(sp.Float(x, 40) + 1) / 2 for x in xs], [sp.Float(wi, 40) / 2 for wi in w]


def k_numerisch(p, pkte):
    f = ansatz(p)
    n = len(f)
    xs, ws = pkte
    K = sp.zeros(n, n)
    for a in range(n):
        ua, Na = f[a]
        for b in range(n):
            ub, Nb = f[b]
            if ua != ub:
                continue
            if ua:
                ig = sp.diff(Na, xi) * sp.diff(Nb, xi)
            else:
                ig = sp.diff(Na, xi, 2) * sp.diff(Nb, xi, 2)
            K[a, b] = sum(w * ig.subs({xi: x, L: 1}) for x, w in zip(xs, ws))
    return K


if __name__ == '__main__':
    print('1. Randwerte der Blasen')
    for p in range(1, 5):
        f = ansatz(p)
        for u, N in f[6:]:
            assert N.subs(xi, 0) == 0 and N.subs(xi, 1) == 0
            if not u:
                assert sp.diff(N, xi).subs(xi, 0) == 0 and sp.diff(N, xi).subs(xi, 1) == 0
        grad_u = max(sp.degree(N, xi) for u, N in f if u)
        grad_w = max(sp.degree(N, xi) for u, N in f if not u)
        print(f'   Schichtenstab {p}: {len(f)} Freiheitsgrade ({len(f) - 6} innen), u Grad {grad_u}, w Grad {grad_w}')

    print('2. Entkopplung bei konstantem Querschnitt und ES = 0')
    for p in range(1, 5):
        K = steifigkeit(p)
        assert all(K[a, b] == 0 for a in range(6) for b in range(6, K.shape[0])), p
    print('   Blasen und Endfreiheitsgrade entkoppelt (Schichtenstab 1 bis 4)')
    K = steifigkeit(1, ES_=sp.Symbol('ES'))
    print('   mit ES ≠ 0, Schichtenstab 1, Zeile der u-Blase:', list(K.row(6)))
    print('   Schichtenstab 1, K:')
    sp.pprint(steifigkeit(1))

    q = sp.Symbol('q', positive=True)
    print('3a. beidseitig eingespannt, q konstant, ein Element: w(L/2) in qL⁴/(EI)')
    for p in range(1, 5):
        d = loese(p, [0, 1, 2, 3, 4, 5], qz=q)
        w = feld(p, d, False)
        print(f'   Schichtenstab {p}: w(L/2) = {sp.nsimplify(sp.simplify(w.subs(xi, sp.Rational(1, 2)) * EI / (q * L**4)))}'
              f',  w = {sp.factor(w)}')
    print('   exakt: 1/384, w = q L⁴/(24 EI) ξ²(1−ξ)²')

    print('3b. gelenkig, q konstant, ein Element: w(L/2) und M = −EI w\'\' in der Mitte (aus dem Ansatz)')
    for p in range(1, 5):
        d = loese(p, [0, 1, 4], qz=q)
        w = feld(p, d, False)
        wm = sp.simplify(w.subs(xi, sp.Rational(1, 2)) * EI / (q * L**4))
        Mm = sp.simplify(-EI * sp.diff(w, xi, 2).subs(xi, sp.Rational(1, 2)) / L**2 / (q * L**2))
        print(f'   Schichtenstab {p}: w(L/2) = {wm} qL⁴/EI,  M(L/2) = {Mm} qL²')
    print('   exakt: 5/384 = 0.0130208, M = 1/8')

    print('3c. gelenkig, Dreieckslast q ξ, ein Element: w(L/4) (in der Mitte ist schon Schichtenstab 2 exakt, Symmetrie)')
    wex = sp.Rational(1, 360) * (7 * xi - 10 * xi**3 + 3 * xi**5)     # exakte Biegelinie in q L⁴/EI
    for p in range(1, 5):
        d = loese(p, [0, 1, 4], qz=q * xi)
        w = feld(p, d, False)
        print(f'   Schichtenstab {p}: w(L/4) = {sp.simplify(w.subs(xi, sp.Rational(1, 4)) * EI / (q * L**4))} qL⁴/EI')
    print(f'   exakt: {wex.subs(xi, sp.Rational(1, 4))} = {float(wex.subs(xi, sp.Rational(1, 4))):.7f}')

    n = sp.Symbol('n', positive=True)
    print('3d. Stab mit konstanter Längslast n, beide Enden längs gehalten')
    for p in range(1, 3):
        d = loese(p, [0, 1, 2, 3, 4, 5], nx=n)
        u = feld(p, d, True)
        print(f'   Schichtenstab {p}: u = {sp.factor(u)}')
    print('   exakt: u = n L²/(2 EA) ξ(1−ξ)')

    print('4. numerische Integration von K (L = 1, EA = EI = 1)')
    for p in range(1, 5):
        Kex = steifigkeit(p).subs({L: 1, EA: 1, EI: 1})
        for name, pk, nmin in (('Gauss', gauss, p + 1), ('Lobatto', lobatto, p + 2)):
            for m in (nmin - 1, nmin):
                if name == 'Lobatto' and m < 2:
                    continue
                Kn = k_numerisch(p, pk(m))
                fehler = max(abs(float(Kn[a, b] - Kex[a, b])) for a in range(Kex.shape[0]) for b in range(Kex.shape[0]))
                print(f'   Schichtenstab {p}, {name} {m} Punkte: größter Fehler in K = {fehler:.2e}')
