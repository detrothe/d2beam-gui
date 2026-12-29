"""T108, T109: Rubin-Stab nach Th. II. O. (Voute, veränderliche Normalkraft, Bettung) unabhängig nachgerechnet mit Reihen aus
Tschebyscheff-Polynomen (Kollokation) statt der Potenzreihen von d2beam.

Ansatz je Bereich der Länge l, ξ = 2x/l − 1:  w, β, M und T jeweils als Σ c_n·T_n(ξ), n = 0 … GRAD. Die Beiwerte folgen aus
    w' = β + S·Q,   β' = −M/EI − κ,   M' = Q,   T' = k0·w − q   mit   Q = T + D·w' − N·w0',   D = −N − k1
an den GRAD Nullstellen von T_GRAD, dazu die Randbedingungen und die Übergänge zwischen den Bereichen. Die Knicklasten sind die
Eigenwerte desselben Gleichungssystems, ohne Einschachteln. Ebenso die Eigenfrequenzen: T' = (k0 − ω²·μ)·w − q, M' = Q + ω²·J·β,
längs u' = N/EA, N' = −ω²·μ·u.

Teil 1: Rechenkern src/pages/rubin_funktionen.ts mit voller Stellenzahl: Steifigkeitsmatrix und Zahl der Knicklasten bei
        festgehaltenen Enden (rubin_knickt_im_stab).
Teil 2: Ergebnisse der App für die Modelle t108a1–a3, t108c, t108c2 und t108e auf die ausgegebenen Stellen.
Teil 3: Rechenkern bei Schwingungen: dynamische Steifigkeitsmatrizen quer und längs, Zahl der Eigenfrequenzen bei festgehaltenen
        Enden.
Teil 4: App, Modelle t109a1–a3, t109c–f: Eigenfrequenzen, Beteiligungsfaktoren und Eigenformen am Stabende. Der Rahmen t109b fehlt.

Aufruf aus dem Repo (braucht numpy und Node ab 22.6):
    scripts/apptest/lauf.sh neu 't10[89]*'
    python3 scripts/apptest/nachrechnung/t108_tschebyscheff.py neu      # ohne Namen nur Teil 1 und 3
"""
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from numpy.polynomial import chebyshev, polynomial

APPTEST = Path(__file__).resolve().parents[1]
KERN = APPTEST.parents[1] / 'src' / 'pages' / 'rubin_funktionen.ts'
GRAD = 40
E = 3.0e7               # E-Modul der Modelle t108 [kN/m²]
ALPHA_T = 1.0e-5

anzahl_ok = 0
anzahl_fehler = 0


def pruefe(text, ist, soll, toleranz):
    """vergleicht d2beam (ist) mit Tschebyscheff (soll)"""
    global anzahl_ok, anzahl_fehler
    if abs(ist - soll) <= toleranz:
        anzahl_ok += 1
        ergebnis = 'ok'
    else:                                                   # auch bei nan
        anzahl_fehler += 1
        ergebnis = 'FEHLER'
    print(f'{ergebnis:6s} {text:66s} d2beam {ist:14.6g}   Tschebyscheff {soll:14.6g}')


def null(x):
    return 0.0 * x


# ----------------------------------------------------------------------------------------------------------------------
# Tschebyscheff-Kollokation
# ----------------------------------------------------------------------------------------------------------------------
class Bereich:
    """Stabstück ohne Sprünge. Alle Verläufe sind Funktionen von x ab dem Anfang des Bereichs. P und My: Einzellast und
    Moment am Ende des Bereichs"""

    def __init__(self, l, EI, N, EA=None, S=0.0, k0=0.0, k1=0.0, q=null, kappa=null, dw0=null, eps_T=0.0, P=0.0, My=0.0,
                 mue=null, J=null):
        self.l = l
        self.EI = EI
        self.N = N
        self.EA = EA
        self.S = S
        self.k0 = k0
        self.k1 = k1
        self.q = q
        self.kappa = kappa
        self.dw0 = dw0
        self.eps_T = eps_T
        self.P = P
        self.My = My
        self.mue = mue                  # Masse je Länge [t/m]
        self.J = J                      # Drehträgheit je Länge [t·m]


def basis(xi, grad):
    """Werte T_n(ξ), je Stelle eine Zeile"""
    return chebyshev.chebvander(np.atleast_1d(xi), grad)


def basis_ableitung(xi, grad):
    """dT_n/dξ, je Stelle eine Zeile"""
    werte = np.zeros((len(xi), grad + 1))
    for n in range(grad + 1):
        einheit = np.zeros(grad + 1)
        einheit[n] = 1.0
        werte[:, n] = chebyshev.chebval(xi, chebyshev.chebder(einheit))
    return werte


def gleichungssystem(bereiche, rand, faktor, grad, omega2=0.0):
    """A·c = b, faktor vergrößert die Normalkraft (nicht k1), omega2 = ω². rand: vier Bedingungen (Ort 'a' oder 'e', Größe 0 … 3, Wert).
    Unbekannte sind w, β, M/EIb und T/EIb, damit die Zahlen ähnlich groß sind. Rückgabe A, b, EIb"""
    nf = grad + 1
    EIb = float(bereiche[0].EI(0.0))
    groesse = 4 * nf * len(bereiche)
    A = np.zeros((groesse, groesse))
    b = np.zeros(groesse)
    zeile = 0
    xi = np.cos(math.pi * (np.arange(grad) + 0.5) / grad)
    H = basis(xi, grad)
    dH = basis_ableitung(xi, grad)

    for nr, ber in enumerate(bereiche):
        x = 0.5 * ber.l * (xi + 1.0)
        N = faktor * ber.N(x)
        D = -N - ber.k1
        g = 1.0 / (1.0 - D * ber.S)
        m = -N * ber.dw0(x)
        EI = ber.EI(x)
        bettung = ber.k0 - omega2 * ber.mue(x)
        dreh = omega2 * ber.J(x)
        spalte = []
        for i in range(4):
            anfang = 4 * nf * nr + i * nf
            spalte.append(slice(anfang, anfang + nf))
        for i in range(grad):
            ableitung = dH[i] * 2.0 / ber.l
            # w' = g·(β + S·(T + m))
            A[zeile, spalte[0]] = ableitung
            A[zeile, spalte[1]] = -g[i] * H[i]
            A[zeile, spalte[3]] = -g[i] * ber.S * EIb * H[i]
            b[zeile] = g[i] * ber.S * m[i]
            zeile += 1
            # β' = −M/EI − κ
            A[zeile, spalte[1]] = ableitung
            A[zeile, spalte[2]] = EIb / EI[i] * H[i]
            b[zeile] = -ber.kappa(x)[i]
            zeile += 1
            # M' = Q + ω²·J·β,  Q = g·(T + m + D·β)
            A[zeile, spalte[2]] = ableitung
            A[zeile, spalte[3]] = -g[i] * H[i]
            A[zeile, spalte[1]] = -(g[i] * D[i] + dreh[i]) / EIb * H[i]
            b[zeile] = g[i] * m[i] / EIb
            zeile += 1
            # T' = (k0 − ω²·μ)·w − q
            A[zeile, spalte[3]] = ableitung
            A[zeile, spalte[0]] = -bettung[i] / EIb * H[i]
            b[zeile] = -ber.q(x)[i] / EIb
            zeile += 1

    am_anfang = basis(-1.0, grad)[0]
    am_ende = basis(1.0, grad)[0]
    for nr in range(len(bereiche) - 1):                     # Übergang: rechts − links = Sprung
        sprung = [0.0, 0.0, -bereiche[nr].My / EIb, -bereiche[nr].P / EIb]
        for i in range(4):
            links = 4 * nf * nr + i * nf
            rechts = links + 4 * nf
            A[zeile, links:links + nf] = -am_ende
            A[zeile, rechts:rechts + nf] = am_anfang
            b[zeile] = sprung[i]
            zeile += 1
    for ort, i, wert in rand:
        if ort == 'a':
            anfang = i * nf
            A[zeile, anfang:anfang + nf] = am_anfang
        else:
            anfang = 4 * nf * (len(bereiche) - 1) + i * nf
            A[zeile, anfang:anfang + nf] = am_ende
        if i >= 2:
            wert = wert / EIb
        b[zeile] = wert
        zeile += 1
    return A, b, EIb


def zustandslinien(bereiche, c, EIb, grad):
    """aus den Beiwerten c: je Bereich eine Funktion x -> [w, β, M, T]"""
    beiwerte = c.reshape(len(bereiche), 4, grad + 1).copy()
    beiwerte[:, 2:, :] *= EIb
    linien = []
    for nr, ber in enumerate(bereiche):
        def zustand(x, cb=beiwerte[nr], l=ber.l):
            return chebyshev.chebval(2.0 * x / l - 1.0, cb.T)
        linien.append(zustand)
    return linien


def loesung(bereiche, rand, grad=GRAD, omega2=0.0):
    A, b, EIb = gleichungssystem(bereiche, rand, 1.0, grad, omega2)
    return zustandslinien(bereiche, np.linalg.solve(A, b), EIb, grad)


def eigenwerte(A0, A1):
    """alle λ > 0 aus (A0 + λ·A1)·c = 0, aufsteigend, dazu die Vektoren c"""
    kehrwerte, vektoren = np.linalg.eig(-np.linalg.solve(A0, A1))       # Eigenwerte 1/λ
    groesster = np.max(np.abs(kehrwerte))
    gefunden = []
    for n in range(len(kehrwerte)):
        mu = kehrwerte[n]
        if mu.real > 1.0e-10 * groesster and abs(mu.imag) < 1.0e-6 * mu.real:
            gefunden.append((1.0 / mu.real, n))
    gefunden.sort()
    werte = [paar[0] for paar in gefunden]
    spalten = [vektoren[:, paar[1]].real for paar in gefunden]
    return werte, spalten


def knicklasten(bereiche, rand, grad=GRAD):
    """alle α > 0 aus A(α)·c = 0 mit der kleinsten Knickfigur, nur schubstarr: A(α) = A0 + α·A1"""
    rand0 = []
    for ort, i, _ in rand:
        rand0.append((ort, i, 0.0))
    A0, _, EIb = gleichungssystem(bereiche, rand0, 0.0, grad)
    A1 = gleichungssystem(bereiche, rand0, 1.0, grad)[0] - A0
    alpha, vektoren = eigenwerte(A0, A1)
    figur = zustandslinien(bereiche, vektoren[0], EIb, grad)
    return alpha, figur


def steifigkeit(ber, grad=GRAD, omega2=0.0):
    """4 × 4 zu [w_a, φ_a, w_e, φ_e] mit φ = −β, Kräfte [−T_a, −M_a, T_e, M_e]"""
    K = np.zeros((4, 4))
    for k in range(4):
        d = [0.0, 0.0, 0.0, 0.0]
        d[k] = 1.0
        rand = [('a', 0, d[0]), ('a', 1, -d[1]), ('e', 0, d[2]), ('e', 1, -d[3])]
        linie = loesung([ber], rand, grad, omega2)[0]
        za = linie(0.0)
        ze = linie(ber.l)
        K[:, k] = [-za[3], -za[2], ze[3], ze[2]]
    return K


def eigenschwingungen_quer(bereiche, rand, kopfmasse=0.0, grad=GRAD):
    """ω² und Zustandslinien der Eigenformen. kopfmasse am freien Ende: T(L) = ω²·m·w(L), dann ist die letzte Randbedingung T"""
    A0, _, EIb = gleichungssystem(bereiche, rand, 1.0, grad)
    A1 = gleichungssystem(bereiche, rand, 1.0, grad, 1.0)[0] - A0
    if kopfmasse > 0.0:
        anfang = 4 * (grad + 1) * (len(bereiche) - 1)
        A1[-1, anfang:anfang + grad + 1] -= kopfmasse / EIb * basis(1.0, grad)[0]
    omega2, vektoren = eigenwerte(A0, A1)
    formen = [zustandslinien(bereiche, c, EIb, grad) for c in vektoren]
    return omega2, formen


def gleichungssystem_laengs(bereiche, rand, omega2, grad):
    """wie gleichungssystem für u und N/EAb: u' = N/EA, N' = −ω²·μ·u. rand: zwei Bedingungen, Größe 0 = u, 1 = N"""
    nf = grad + 1
    EAb = float(bereiche[0].EA(0.0))
    A = np.zeros((2 * nf * len(bereiche), 2 * nf * len(bereiche)))
    b = np.zeros(2 * nf * len(bereiche))
    xi = np.cos(math.pi * (np.arange(grad) + 0.5) / grad)
    H = basis(xi, grad)
    dH = basis_ableitung(xi, grad)
    am_anfang = basis(-1.0, grad)[0]
    am_ende = basis(1.0, grad)[0]
    zeile = 0
    for nr, ber in enumerate(bereiche):
        x = 0.5 * ber.l * (xi + 1.0)
        EA = ber.EA(x)
        mue = ber.mue(x)
        u = 2 * nf * nr
        N = u + nf
        for i in range(grad):
            A[zeile, u:u + nf] = dH[i] * 2.0 / ber.l
            A[zeile, N:N + nf] = -EAb / EA[i] * H[i]
            zeile += 1
            A[zeile, N:N + nf] = dH[i] * 2.0 / ber.l
            A[zeile, u:u + nf] = omega2 * mue[i] / EAb * H[i]
            zeile += 1
    for nr in range(len(bereiche) - 1):
        for i in range(2):
            links = 2 * nf * nr + i * nf
            rechts = links + 2 * nf
            A[zeile, links:links + nf] = -am_ende
            A[zeile, rechts:rechts + nf] = am_anfang
            zeile += 1
    for ort, i, wert in rand:
        if ort == 'a':
            anfang = i * nf
            A[zeile, anfang:anfang + nf] = am_anfang
        else:
            anfang = 2 * nf * (len(bereiche) - 1) + i * nf
            A[zeile, anfang:anfang + nf] = am_ende
        if i == 1:
            wert = wert / EAb
        b[zeile] = wert
        zeile += 1
    return A, b, EAb


def linien_laengs(bereiche, c, EAb, grad):
    """je Bereich eine Funktion x -> [u, N]"""
    beiwerte = c.reshape(len(bereiche), 2, grad + 1).copy()
    beiwerte[:, 1, :] *= EAb
    linien = []
    for nr, ber in enumerate(bereiche):
        def zustand(x, cb=beiwerte[nr], l=ber.l):
            return chebyshev.chebval(2.0 * x / l - 1.0, cb.T)
        linien.append(zustand)
    return linien


def eigenschwingungen_laengs(bereiche, rand, kopfmasse=0.0, grad=GRAD):
    A0, _, EAb = gleichungssystem_laengs(bereiche, rand, 0.0, grad)
    A1 = gleichungssystem_laengs(bereiche, rand, 1.0, grad)[0] - A0
    if kopfmasse > 0.0:                                     # N(L) = ω²·m·u(L)
        anfang = 2 * (grad + 1) * (len(bereiche) - 1)
        A1[-1, anfang:anfang + grad + 1] -= kopfmasse / EAb * basis(1.0, grad)[0]
    omega2, vektoren = eigenwerte(A0, A1)
    formen = [linien_laengs(bereiche, c, EAb, grad) for c in vektoren]
    return omega2, formen


# ----------------------------------------------------------------------------------------------------------------------
# Teil 1: Rechenkern
# ----------------------------------------------------------------------------------------------------------------------
def voute_polynom(ba, be, ha, he, L):
    """Beiwerte von EI(x) = E·b·h³/12 mit linearem b und h, Maße in m"""
    p = [ba, (be - ba) / L]
    for _ in range(3):
        p = polynomial.polymul(p, [ha, (he - ha) / L])
    return np.array(p) * E / 12.0


KERNFAELLE = [      # Name, L, (ba, be, ha, he) oder EI, [N, N', N''], k0, k1, S
    ('Voute 2:1, Druck', 6.0, (0.3, 0.15, 0.4, 0.2), [-1000.0], 0.0, 0.0, 0.0),
    ('Voute 1:2, Zug', 6.0, (0.15, 0.3, 0.2, 0.4), [2000.0], 0.0, 0.0, 0.0),
    ('Voute 10:1, Druck', 6.0, (0.3, 0.03, 0.4, 0.04), [-10.0], 0.0, 0.0, 0.0),
    ('Voute 1:20, Druck', 5.0, (0.3, 0.3, 0.03, 0.6), [-20.0], 0.0, 0.0, 0.0),
    ('Voute, N quadratisch, k0, k1', 6.0, (0.3, 0.2, 0.5, 0.25), [-1090.0, 100.0, -70.0 / 6.0], 300.0, 200.0, 0.0),
    ('Voute, Druck über mehreren Knicklasten', 6.0, (0.3, 0.15, 0.4, 0.2), [-60000.0], 0.0, 0.0, 0.0),
    ('Voute, steife Bettung', 20.0, (0.3, 0.2, 0.5, 0.3), [-500.0], 50000.0, 0.0, 0.0),
    ('konstant, Druck', 9.0, 48000.0, [-1096.0], 0.0, 0.0, 0.0),
    ('konstant, Druck über mehreren Knicklasten', 9.0, 48000.0, [-60000.0], 0.0, 0.0, 0.0),
    ('konstant, schubweich, Bettung', 6.0, 48000.0, [-4000.0], 5000.0, 500.0, 1.0e-6),
    ('konstant, schubweich, N quadratisch', 8.0, 48000.0, [-3000.0, 200.0, 30.0], 0.0, 0.0, 5.0e-6),
]

NODE = """
const kern = await import(process.argv[1]);
const erg = [];
for (const f of JSON.parse(process.argv[2])) {
    const w = { r: 0, dr: null, dk0: null, ...f.w };
    const e = { K: kern.rubin_steifigkeit(w, f.L), anzahl: kern.rubin_knickt_im_stab(w, f.L), teile: kern.rubin_anzahl_teile(w, f.L) };
    if (f.laengs) {
        e.laengs = kern.rubin_laengs_steifigkeit(f.laengs, 0, f.L);
        e.anzahl_laengs = kern.rubin_laengs_fest(f.laengs, f.L);
    }
    erg.push(e);
}
console.log(JSON.stringify(erg));
"""


def kern_rechnen(eingaben):
    aufruf = ['node', '--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', NODE, KERN.as_uri(), json.dumps(eingaben)]
    lauf = subprocess.run(aufruf, capture_output=True, text=True)
    if lauf.returncode != 0:
        raise SystemExit('Node: ' + lauf.stderr)
    return json.loads(lauf.stdout)


def abweichung(K_ist, K_soll, l):
    """größte Abweichung, auf Längen bezogen: Drehungen mal l, damit alle Glieder dieselbe Einheit haben"""
    masstab = np.array([1.0, 1.0 / l, 1.0, 1.0 / l])
    bezogen = masstab[:, None] * masstab[None, :]
    return np.max(np.abs((K_ist - K_soll) * bezogen)) / np.max(np.abs(K_soll * bezogen))


def teil_1():
    print('Teil 1: Rechenkern, größte Abweichung der Steifigkeitsmatrix und Zahl der Knicklasten unter N (Enden fest)')
    eingaben = []
    bereiche = []
    for name, L, querschnitt, N, k0, k1, S in KERNFAELLE:
        if isinstance(querschnitt, tuple):
            EI = voute_polynom(*querschnitt, L)
        else:
            EI = np.array([querschnitt])
        dEI = None
        if len(EI) > 1:
            dEI = list(EI[1:])
        dN = None
        N_polynom = [N[0]]
        if len(N) > 1:
            dN = N[1:]
            N_polynom = [N[0], N[1], N[2] / 2.0]
        eingaben.append({'L': L, 'w': {'EI': EI[0], 'dEI': dEI, 'S': S, 'N': N[0], 'dN': dN, 'k0': k0, 'k1': k1}})
        bereiche.append(Bereich(L, lambda x, p=EI: polynomial.polyval(x, p), lambda x, p=N_polynom: polynomial.polyval(x, p) + 0.0 * x,
                                S=S, k0=k0, k1=k1))
    ergebnisse = kern_rechnen(eingaben)

    for fall, ber, erg in zip(KERNFAELLE, bereiche, ergebnisse):
        name = fall[0]
        K_kern = np.array(erg['K'])
        K = steifigkeit(ber)
        fehler = abweichung(K_kern, K, ber.l)
        eigen = abweichung(steifigkeit(ber, GRAD + 12), K, ber.l)
        pruefe(f'{name} ({erg["teile"]} Teile): Abweichung K', fehler, 0.0, 1.0e-8)
        print(f'       Tschebyscheff mit Grad {GRAD} und {GRAD + 12}: Unterschied {eigen:.1e}')
        if ber.S == 0.0:                                    # die Eigenwerte gibt es hier nur schubstarr
            fest = [('a', 0, 0.0), ('a', 1, 0.0), ('e', 0, 0.0), ('e', 1, 0.0)]
            anzahl = 0
            if fall[3][0] < 0.0:
                for alpha in knicklasten([ber], fest)[0]:
                    if alpha < 1.0:
                        anzahl += 1
            pruefe(f'{name}: Zahl der Knicklasten', erg['anzahl'], anzahl, 0.0)


# ----------------------------------------------------------------------------------------------------------------------
# Teil 2: Ergebnisse der App
# ----------------------------------------------------------------------------------------------------------------------
def zahl(text):
    return float(text.replace('.', '').replace(',', '.'))


def lies(ordner, name):
    return (ordner / (name + '.txt')).read_text(encoding='utf-8').splitlines()


def alpha_app(zeilen):
    for zeile in zeilen:
        if 'αcr[Eigenwert 1]' in zeile:
            werte = []
            for teil in zeile.split('αcr[Eigenwert')[1:]:
                werte.append(zahl(teil.split('=')[1].strip()))
            return werte
    raise SystemExit('keine Knicklasten in der Ausgabe')


def element_app(zeilen, element):
    """Zeilen [x, N, Tz, My, ux, wz, β] der Zustandslinien eines Elements"""
    start = zeilen.index(f'## Element {element}')
    werte = []
    for zeile in zeilen[start + 2:]:
        if zeile.startswith('##') or zeile.strip() == '':
            break
        felder = zeile.split('\t')
        werte.append([zahl(feld) for feld in felder[:7]])
    return werte


def linear(a, e, l):
    return lambda x: a + (e - a) * x / l


def rechteck(b, h):
    """EI(x) und EA(x)"""
    return lambda x: E * b(x) * h(x) ** 3 / 12.0, lambda x: E * b(x) * h(x)


def knickstab(b, h, P):
    EI, EA = rechteck(linear(b[0], b[1], 6.0), linear(h[0], h[1], 6.0))
    return [Bereich(6.0, EI, lambda x: -P + 0.0 * x)]


GELENKIG = [('a', 0, 0.0), ('a', 2, 0.0), ('e', 0, 0.0), ('e', 2, 0.0)]


def vergleiche_alpha(name, zeilen, alpha):
    werte = alpha_app(zeilen)
    for n in range(len(werte)):
        pruefe(f'{name}: α_cr[{n + 1}]', werte[n], alpha[n], 0.00501)


def vergleiche_linien(name, zeilen, bereiche, linien, elemente):
    """größte Abweichung je Zustandsgröße über alle ausgegebenen Stellen, Toleranz = halbe letzte Stelle der Ausgabe"""
    titel = ['N [kN]', 'Tz [kN]', 'My [kNm]', 'ux [mm]', 'wz [mm]', 'β [mrad]']
    toleranzen = [0.00501, 0.00501, 0.00501, 0.000501, 0.000501, 0.000501]
    u_anfang = 0.0
    for ber, linie, element in zip(bereiche, linien, elemente):
        groesste = [(-1.0, 0.0, 0.0, 0.0)] * 6                  # Abweichung, x, d2beam, Tschebyscheff
        def u(x, ber=ber, u0=u_anfang):                         # u' = N/EA + ε_T mit 40 Gauss-Punkten
            s, gewicht = np.polynomial.legendre.leggauss(40)
            t = 0.5 * x * (s + 1.0)
            return u0 + 0.5 * x * float(np.sum(gewicht * (ber.N(t) / ber.EA(t) + ber.eps_T)))
        tabelle = element_app(zeilen, element)
        for zeile in tabelle:
            x = zeile[0]
            w, beta, M, T = linie(x)
            # die App gibt T ohne den Anteil k1·w' der Schubbettung aus (schubstarr: w' = β)
            soll = [float(ber.N(x)), T - ber.k1 * beta, M, 1000.0 * u(x), 1000.0 * w, 1000.0 * beta]
            for i in range(6):
                abweichung = abs(zeile[i + 1] - soll[i])
                if abweichung > groesste[i][0]:
                    groesste[i] = (abweichung, x, zeile[i + 1], soll[i])
        for i in range(6):
            _, x, ist, soll = groesste[i]
            pruefe(f'{name}, El. {element}: {titel[i]}, x = {x:g}', ist, soll, toleranzen[i])
        u_anfang = u(ber.l)


def stuetze(k1, dw0_knick):
    """Stütze t108c bzw. t108c2, geteilt bei x = 3 m (Einzellast 25 kN, Moment 8 kNm). dw0_knick: Neigung der Schiefstellung"""
    L = 6.0
    b = linear(0.30, 0.20, L)
    h = linear(0.50, 0.25, L)
    EI, EA = rechteck(b, h)
    N = lambda x: -(700.0 + 100.0 * (L - x) - 70.0 * (L * L - x * x) / (2.0 * L))
    q = linear(12.0, 4.0, L)
    kappa = lambda x: ALPHA_T * (25.0 - 5.0) / h(x)
    dw0 = lambda x: (6.0 / L + 40.0 / L * (1.0 - 2.0 * x / L)) / 1000.0     # 0, 10, 6 mm: Stich 10 mm über der Sehne
    bereiche = []
    for nr in range(2):
        x0 = 3.0 * nr
        P = 0.0
        My = 0.0
        if nr == 0:
            P = 25.0
            My = 8.0
        bereiche.append(Bereich(3.0, lambda x, x0=x0: EI(x + x0), lambda x, x0=x0: N(x + x0), EA=lambda x, x0=x0: EA(x + x0),
                                k0=300.0, k1=k1, q=lambda x, x0=x0: q(x + x0), kappa=lambda x, x0=x0: kappa(x + x0),
                                dw0=lambda x, x0=x0, nr=nr: dw0(x + x0) + dw0_knick[nr](x), eps_T=ALPHA_T * 15.0, P=P, My=My))
    return bereiche


def groesste_ordinate(figur, stellen):
    """Wert w mit dem größten Betrag, an gleich vielen Stellen in jedem Bereich gesucht"""
    groesste = 0.0
    for linie in figur:
        for w in linie(np.linspace(0.0, 3.0, stellen))[0]:
            if abs(w) > abs(groesste):
                groesste = w
    return groesste


def stuetze_schief():
    """t108c: dazu die erste Knickfigur, größte Ordinate 25 mm, in Richtung der Verformung ohne Schiefstellung"""
    ohne = stuetze(200.0, [null, null])
    alpha, figur = knicklasten(ohne, GELENKIG)
    # d2beam sucht den Größtwert an 41 Stellen je Element (form0_groesstes_w in rubinstab.ts). Das legt nur die Größe der
    # Schiefstellung fest, für den Vergleich wird es deshalb genauso gemacht
    groesste = groesste_ordinate(figur, 41)
    wahr = groesste_ordinate(figur, 3001)
    print(f'       t108c: größte Ordinate der Schiefstellung {25.0 * wahr / groesste:.4f} mm statt 25 mm (Suche an 41 Stellen je Element)')
    faktor = 0.025 / groesste                               # Figur damit positiv, die Verformung ist es auch
    neigung = []
    for linie in figur:
        neigung.append(lambda x, linie=linie: faktor * linie(x)[1])
    return stuetze(200.0, neigung), alpha


def turm():
    """t108e: Turm aus Rubin, Bautechnik 1999, Kreisring als Ersatzrechteck mit denselben A und I an den Enden"""
    t = 0.5
    radius = lambda x: 4.0 - 0.01 * x

    def ersatz(x):
        A = 2.0 * math.pi * radius(x) * t
        h = math.sqrt(6.0 * (radius(x) ** 2 + t * t / 4.0))
        return A / h, h

    bereiche = []
    for xa, xe, P in ((0.0, 100.0, 120.0), (100.0, 150.0, 0.0)):
        l = xe - xa
        b_a, h_a = ersatz(xa)
        b_e, h_e = ersatz(xe)
        h = linear(h_a, h_e, l)
        EI, EA = rechteck(linear(b_a, b_e, l), h)
        mitte = radius(0.5 * (xa + xe))
        dT = -15.0 * math.sqrt(6.0 * (mitte ** 2 + t * t / 4.0)) / (2.0 * mitte)
        N = lambda x, xa=xa: -(20000.0 + 480.0 * (150.0 - xa - x) - 0.6 * (150.0 ** 2 - (xa + x) ** 2))
        bereiche.append(Bereich(l, EI, N, EA=EA, q=lambda x, xa=xa: 17.0 - 0.04 * (xa + x), kappa=lambda x, h=h, dT=dT: ALPHA_T * dT / h(x),
                                dw0=lambda x: 0.001 + 0.0 * x, eps_T=0.5 * ALPHA_T * dT, P=P))
    rand = [('a', 0, 0.0), ('a', 1, 0.0), ('e', 2, 0.0), ('e', 3, 250.0)]
    return bereiche, rand


def teil_2(ordner):
    print(f'\nTeil 2: App, Ergebnisse aus {ordner}')
    print('Zustandslinien: alle ausgegebenen Stellen verglichen, gezeigt ist die mit der größten Abweichung')
    kragarm = [('a', 0, 0.0), ('a', 1, 0.0), ('e', 2, 0.0), ('e', 3, 0.0)]
    for name, b, h, P, rand in (('t108a1_gelenkig', (0.30, 0.15), (0.40, 0.20), 100.0, GELENKIG),
                                ('t108a2_kragstuetze', (0.30, 0.15), (0.40, 0.20), 100.0, kragarm),
                                ('t108a3_gelenkig_1_zu_10', (0.03, 0.30), (0.04, 0.40), 10.0, GELENKIG)):
        vergleiche_alpha(name, lies(ordner, name), knicklasten(knickstab(b, h, P), rand)[0])

    name = 't108c2_stuetze_ohne_schubbettung'
    bereiche = stuetze(0.0, [null, null])
    zeilen = lies(ordner, name)
    vergleiche_alpha(name, zeilen, knicklasten(bereiche, GELENKIG)[0])
    vergleiche_linien(name, zeilen, bereiche, loesung(bereiche, GELENKIG), ['1.1', '1.2'])

    name = 't108c_stuetze'
    bereiche, alpha = stuetze_schief()
    zeilen = lies(ordner, name)
    vergleiche_alpha(name, zeilen, alpha)
    vergleiche_linien(name, zeilen, bereiche, loesung(bereiche, GELENKIG), ['1.1', '1.2'])

    name = 't108e_turm_zwei_staebe'
    bereiche, rand = turm()
    zeilen = lies(ordner, name)
    vergleiche_alpha(name, zeilen, knicklasten(bereiche, rand)[0])
    vergleiche_linien(name, zeilen, bereiche, loesung(bereiche, rand), ['1', '2'])


# ----------------------------------------------------------------------------------------------------------------------
# Teil 3: Rechenkern bei Schwingungen
# ----------------------------------------------------------------------------------------------------------------------
SCHWINGFAELLE = [   # Name, L, (ba, be, ha, he), N, Drehträgheit, Frequenz [Hz]
    ('Voute 2:1, f = 100 Hz', 6.0, (0.30, 0.15, 0.40, 0.20), 0.0, False, 100.0),
    ('Voute 2:1, f = 1000 Hz', 6.0, (0.30, 0.15, 0.40, 0.20), 0.0, False, 1000.0),
    ('Voute, Druck, Drehträgheit, f = 300 Hz', 6.0, (0.20, 0.40, 0.60, 0.25), -3000.0, True, 300.0),
    ('Voute, Zug, Drehträgheit, f = 60 Hz', 6.0, (0.20, 0.40, 0.60, 0.25), 3000.0, True, 60.0),
    ('Voute 1:10, f = 300 Hz', 6.0, (0.03, 0.30, 0.04, 0.40), 0.0, False, 300.0),
]


def voute_schwingung(b, h, L, wichte, dreh, N):
    """Bereich mit Masse, Maße in m, g = 10 m/s²"""
    b_x = linear(b[0], b[1], L)
    h_x = linear(h[0], h[1], L)
    EI, EA = rechteck(b_x, h_x)
    rho = wichte / 10.0
    J = null
    if dreh:
        J = lambda x: rho * b_x(x) * h_x(x) ** 3 / 12.0
    return Bereich(L, EI, N, EA=EA, mue=lambda x: rho * b_x(x) * h_x(x), J=J)


def zaehle_unter(werte, grenze):
    anzahl = 0
    for wert in werte:
        if wert < grenze:
            anzahl += 1
    return anzahl


def teil_3():
    print('\nTeil 3: Rechenkern bei Schwingungen, dynamische Steifigkeit und Zahl der Eigenfrequenzen unter f (Enden fest)')
    eingaben = []
    bereiche = []
    for name, L, (ba, be, ha, he), N, dreh, f in SCHWINGFAELLE:
        omega2 = (2.0 * math.pi * f) ** 2
        flaeche = polynomial.polymul([ba, (be - ba) / L], [ha, (he - ha) / L])
        EI = voute_polynom(ba, be, ha, he, L)
        traegheit = -omega2 * 2.5 * flaeche                 # wirkt wie eine negative Bettung
        r = 0.0 * EI
        if dreh:
            r = omega2 * 2.5 * EI / E
        w = {'EI': EI[0], 'dEI': list(EI[1:]), 'S': 0.0, 'N': N, 'dN': None, 'k0': traegheit[0], 'dk0': list(traegheit[1:]), 'k1': 0.0,
             'r': r[0], 'dr': list(r[1:])}
        eingaben.append({'L': L, 'w': w, 'laengs': {'EA': list(E * flaeche), 'mue': list(-traegheit)}})
        bereiche.append(voute_schwingung((ba, be), (ha, he), L, 25.0, dreh, lambda x, N=N: N + 0.0 * x))
    ergebnisse = kern_rechnen(eingaben)
    for fall, ber, erg in zip(SCHWINGFAELLE, bereiche, ergebnisse):
        name = fall[0]
        omega2 = (2.0 * math.pi * fall[5]) ** 2
        K = steifigkeit(ber, GRAD, omega2)
        eigen = abweichung(steifigkeit(ber, GRAD + 12, omega2), K, ber.l)
        pruefe(f'{name} ({erg["teile"]} Teile): Abweichung K quer', abweichung(np.array(erg['K']), K, ber.l), 0.0, 1.0e-8)
        print(f'       Tschebyscheff mit Grad {GRAD} und {GRAD + 12}: Unterschied {eigen:.1e}')

        k_laengs = []                                       # [k_aa, k_ae, k_ee] aus u_a = 1 und u_e = 1
        for ua, ue in ((1.0, 0.0), (0.0, 1.0)):
            A, b, EAb = gleichungssystem_laengs([ber], [('a', 0, ua), ('e', 0, ue)], omega2, GRAD)
            linie = linien_laengs([ber], np.linalg.solve(A, b), EAb, GRAD)[0]
            k_laengs.append((-linie(0.0)[1], linie(ber.l)[1]))
        soll = np.array([k_laengs[0][0], k_laengs[0][1], k_laengs[1][1]])
        fehler = np.max(np.abs(np.array(erg['laengs']) - soll)) / np.max(np.abs(soll))
        pruefe(f'{name}: Abweichung K längs', fehler, 0.0, 1.0e-8)

        fest = [('a', 0, 0.0), ('a', 1, 0.0), ('e', 0, 0.0), ('e', 1, 0.0)]
        pruefe(f'{name}: Zahl quer', erg['anzahl'], zaehle_unter(eigenschwingungen_quer([ber], fest)[0], omega2), 0.0)
        fest = [('a', 0, 0.0), ('e', 0, 0.0)]
        pruefe(f'{name}: Zahl längs', erg['anzahl_laengs'], zaehle_unter(eigenschwingungen_laengs([ber], fest)[0], omega2), 0.0)


# ----------------------------------------------------------------------------------------------------------------------
# Teil 4: Eigenfrequenzen der App
# ----------------------------------------------------------------------------------------------------------------------
FEST = [('a', 0, 0.0), ('a', 1, 0.0)]
GELENK_A = [('a', 0, 0.0), ('a', 2, 0.0)]
FREI = [('e', 2, 0.0), ('e', 3, 0.0)]
GELENK_E = [('e', 0, 0.0), ('e', 2, 0.0)]
LAENGS = [('a', 0, 0.0), ('e', 1, 0.0)]                     # in allen Modellen: Anfang fest, Ende längs frei


def eigenformen(bereiche, rand, kopfmasse=0.0):
    """alle Eigenformen quer und längs, aufsteigend: (f [Hz], quer?, |Γ|, [|u|, |w|, |β|] am Stabende), generalisierte Masse 1"""
    s, gewicht = np.polynomial.legendre.leggauss(60)
    alle = []
    for quer in (True, False):
        if quer:
            omega2, formen = eigenschwingungen_quer(bereiche, rand, kopfmasse)
        else:
            omega2, formen = eigenschwingungen_laengs(bereiche, LAENGS, kopfmasse)
        for wert, linien in zip(omega2, formen):
            ende = linien[-1](bereiche[-1].l)
            masse = kopfmasse * ende[0] ** 2
            anteil = kopfmasse * ende[0]
            for ber, linie in zip(bereiche, linien):
                x = 0.5 * ber.l * (s + 1.0)
                dx = 0.5 * ber.l * gewicht
                z = linie(x)
                masse += np.sum(dx * ber.mue(x) * z[0] ** 2)
                if quer:
                    masse += np.sum(dx * ber.J(x) * z[1] ** 2)
                anteil += np.sum(dx * ber.mue(x) * z[0])
            wurzel = math.sqrt(masse)
            if quer:
                am_ende = [0.0, abs(ende[0]) / wurzel, abs(ende[1]) / wurzel]
            else:
                am_ende = [abs(ende[0]) / wurzel, 0.0, 0.0]
            alle.append((math.sqrt(wert) / (2.0 * math.pi), quer, abs(anteil) / wurzel, am_ende))
    alle.sort(key=lambda form: form[0])
    return alle


def tabelle_app(zeilen, titel):
    """Zeilen der Tabelle nach der Überschrift '## titel' ohne den Kopf"""
    start = zeilen.index('## ' + titel)
    erg = []
    for zeile in zeilen[start + 2:]:
        if zeile.startswith('##') or zeile.strip() == '':
            break
        erg.append(zeile.split('\t'))
    return erg


def vergleiche_eigenformen(name, zeilen, formen, senkrecht, anzahl):
    """senkrecht: Stab läuft nach oben, dann schwingt er quer in x und längs in z"""
    tabelle = tabelle_app(zeilen, 'Eigenwerte')
    pruefe(f'{name}: Zahl der Eigenwerte', len(tabelle), anzahl, 0.0)
    for n in range(len(tabelle)):
        f, quer, gamma, am_ende = formen[n]
        pruefe(f'{name}: f{n + 1} [Hz]', zahl(tabelle[n][1]), f, 0.00501)
        u, w, beta = am_ende
        if quer == senkrecht:
            soll = [gamma, 0.0]
        else:
            soll = [0.0, gamma]
        if senkrecht:
            u, w = w, u
        soll = soll + [u, w, beta]
        knoten = tabelle_app(zeilen, f'Eigenform {n + 1}')[-1]              # letzter Knoten = Stabende
        ist = [zahl(tabelle[n][4]), zahl(tabelle[n][5]), zahl(knoten[1]), zahl(knoten[2]), zahl(knoten[3])]
        namen = ['Γx', 'Γz', 'ψu', 'ψw', 'ψφ']
        toleranzen = [0.0000501, 0.0000501, 0.000501, 0.000501, 0.000501]
        for i in range(5):                                  # das Vorzeichen einer Eigenform ist frei
            if ist[i] == 0.0 and soll[i] < 1.0e-9:          # Null am Lager, bei Tschebyscheff bis auf Rundung
                continue
            pruefe(f'{name}: |{namen[i]}| der Eigenform {n + 1}', abs(ist[i]), soll[i], toleranzen[i])


def stuetze_109():
    """t109c: N aus Kopflast, Längslast und Eigengewicht. d2beam setzt das Eigengewicht als Last trapezförmig an, die Masse genau"""
    L = 6.0
    p_a = 200.0 + 25.0 * 0.30 * 0.50
    p_e = 80.0 + 25.0 * 0.20 * 0.25
    N = lambda x: -(300.0 + p_a * (L - x) + (p_e - p_a) * (L * L - x * x) / (2.0 * L))
    return [voute_schwingung((0.30, 0.20), (0.50, 0.25), L, 25.0, True, N)]


def turm_109():
    """t109d: derselbe Turm wie t108e, dazu die Masse"""
    bereiche = turm()[0]
    for ber in bereiche:
        ber.mue = lambda x, EA=ber.EA: 9.0 / math.pi * EA(x) / E
    return bereiche


def teil_4(ordner):
    print(f'\nTeil 4: App, Eigenfrequenzen aus {ordner}')
    ohne_N = lambda x: 0.0 * x
    druck = lambda x: -3000.0 + 0.0 * x
    a1 = [voute_schwingung((0.30, 0.15), (0.40, 0.20), 6.0, 25.0, False, ohne_N)]
    a2 = [voute_schwingung((0.20, 0.40), (0.60, 0.25), 6.0, 25.0, True, druck)]
    a3 = [voute_schwingung((0.03, 0.30), (0.04, 0.40), 6.0, 25.0, False, ohne_N)]
    masselos = [voute_schwingung((0.30, 0.15), (0.40, 0.20), 6.0, 0.0, False, ohne_N)]
    for name, bereiche, rand, senkrecht, anzahl, kopfmasse in (
            ('t109a1_kragarm', a1, FEST + FREI, False, 6, 0.0),
            ('t109a2_gelenkig_druck_drehmasse', a2, GELENK_A + GELENK_E, False, 6, 0.0),
            ('t109a3_eingespannt_gelenkig_1_zu_10', a3, FEST + GELENK_E, False, 8, 0.0),
            ('t109c_stuetze', stuetze_109(), FEST + FREI, True, 5, 0.0),
            ('t109d_turm_zwei_staebe', turm_109(), FEST + FREI, True, 3, 0.0),
            ('t109e_masselos_kopfmasse', masselos, FEST + FREI, False, 2, 10.0)):
        formen = eigenformen(bereiche, rand, kopfmasse)
        if kopfmasse > 0.0:
            pruefe(f'{name}: Zahl der Eigenwerte bei Tschebyscheff', len(formen), anzahl, 0.0)
        vergleiche_eigenformen(name, lies(ordner, name), formen, senkrecht, anzahl)

    name = 't109f_instabil_im_stab'
    alpha = knicklasten(knickstab((0.30, 0.15), (0.40, 0.20), 13200.0), FEST + [('e', 0, 0.0), ('e', 1, 0.0)])[0][0]
    gemeldet = any('ist das System instabil' in zeile for zeile in lies(ordner, name))
    print(f'       {name}: Knicklastfaktor des beidseitig eingespannten Stabes {alpha:.4f}')
    pruefe(f'{name}: als instabil gemeldet (1 = ja)', float(gemeldet), float(alpha < 1.0), 0.0)


teil_1()
teil_3()
if len(sys.argv) > 1:
    ergebnisordner = APPTEST / 'ergebnisse' / sys.argv[1]
    teil_2(ergebnisordner)
    teil_4(ergebnisordner)
print(f'\n{anzahl_ok} ok, {anzahl_fehler} Fehler')
if anzahl_fehler > 0:
    sys.exit(1)
