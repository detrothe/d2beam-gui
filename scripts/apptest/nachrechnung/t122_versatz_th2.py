"""T122: Rubin-Stab mit Versatz der Schwerachse (e_a, e_e) nach Th. II. O., unabhängig nachgerechnet.

Teil 1: außermittiger Druck mit der geschlossenen Lösung, M(L/2) = P·e/cos(L/2·√(P/EI)).
Teil 2: Differentialgleichungen des Stabes in globalen Koordinaten (x nach rechts, z nach unten), Integration nach Runge-Kutta,
        die Randbedingungen an den Knoten mit dem Newton-Verfahren. Keine Steifigkeitsmatrix, keine Reihen, nichts aus d2beam.

    Zustand: Verschiebung (ux, uz) der Schwerachse, Drehung φ, Kraft (Rx, Rz) und Moment M am positiven Schnittufer
        u' = φ × t + N/EA·t ,  φ' = M/EI ,  R' = −q ,  M' = V + N·φ   mit   N = R·t ,  V = R·n
    t = Richtung der unverformten Schwerachse, n senkrecht dazu. Die Hebelarme sind starr und drehen sich mit dem Knoten: Der Arm (rx, rz)
    wird zu (rx + φ·rz, rz − φ·rx). Das Gleichgewicht am Knoten steht am verdrehten Arm.

Aufruf aus dem Repo (braucht numpy):
    scripts/apptest/lauf.sh neu 't122*'
    python3 scripts/apptest/nachrechnung/t122_versatz_th2.py neu        # ohne Namen nur die Sollwerte
"""
import math
import re
import sys
from pathlib import Path

import numpy as np

E = 3.0e7                # [kN/m²]
SCHRITTE = 400           # Runge-Kutta, durch 10 teilbar (Ausgabestellen)


def rechne(knoten_b, e_a, e_e, last_b, q=0.0, fest_a=(1, 1, 0), fest_b=(0, 1, 0), ende=(0.30, 0.40)):
    """Stab vom Knoten (0 | 0) zum Knoten b, Querschnitt 30/40 am Anfang. Kräfte in kN, Längen in m"""
    L_sys = math.hypot(*knoten_b)
    t_sys = np.array(knoten_b) / L_sys
    n_sys = np.array([-t_sys[1], t_sys[0]])              # zur gestrichelten Seite (unten)
    arm_a = e_a * n_sys
    arm_b = e_e * n_sys
    achse = np.array(knoten_b) + arm_b - arm_a
    L = math.hypot(*achse)
    t = achse / L
    n = np.array([-t[1], t[0]])
    q_vektor = q * L_sys / L * n_sys                     # Richtung und Resultierende wie auf der Systemlinie

    def ableitung(x, y):
        b = 0.30 + (ende[0] - 0.30) * x / L
        h = 0.40 + (ende[1] - 0.40) * x / L
        phi = y[2]
        N = y[3:5] @ t
        V = y[3:5] @ n
        dehnung = N / (E * b * h)
        return np.array([phi * t[1] + dehnung * t[0], -phi * t[0] + dehnung * t[1], y[5] / (E * b * h ** 3 / 12.0),
                         -q_vektor[0], -q_vektor[1], V + N * phi])

    def integriere(y):
        dx = L / SCHRITTE
        verlauf = [y]
        for i in range(SCHRITTE):
            x = i * dx
            k1 = ableitung(x, y)
            k2 = ableitung(x + dx / 2, y + dx / 2 * k1)
            k3 = ableitung(x + dx / 2, y + dx / 2 * k2)
            k4 = ableitung(x + dx, y + dx * k3)
            y = y + dx / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            verlauf.append(y)
        return verlauf

    def verdreht(arm, phi):
        return np.array([arm[0] + phi * arm[1], arm[1] - phi * arm[0]])

    def moment(arm, kraft):
        return arm[1] * kraft[0] - arm[0] * kraft[1]

    # Unbekannte: Knotenverformungen a (3), Schnittkräfte am Stabanfang (3)
    def auswertung(v):
        arm = verdreht(arm_a, v[2])
        anfang = np.array([v[0] + arm[0] - arm_a[0], v[1] + arm[1] - arm_a[1], v[2], v[3], v[4], v[5]])
        verlauf = integriere(anfang)
        y = verlauf[-1]
        lager_a = -np.array([v[3], v[4], v[5] + moment(arm, v[3:5])])
        arm = verdreht(arm_b, y[2])
        knoten = np.array([y[0] - arm[0] + arm_b[0], y[1] - arm[1] + arm_b[1], y[2]])
        lager_b = np.array([y[3], y[4], y[5] + moment(arm, y[3:5])]) - np.array(last_b)
        rest = []
        for i in range(3):
            rest.append(v[i] if fest_a[i] else lager_a[i])
        for i in range(3):
            rest.append(knoten[i] if fest_b[i] else lager_b[i])
        return np.array(rest), verlauf, knoten, lager_a, lager_b

    v = np.zeros(6)
    for _ in range(30):
        rest = auswertung(v)[0]
        jacobi = np.zeros((6, 6))
        for i in range(6):
            schritt = 1.0e-6 if i < 3 else 1.0e-2
            w = v.copy()
            w[i] += schritt
            jacobi[:, i] = (auswertung(w)[0] - rest) / schritt
        aenderung = np.linalg.solve(jacobi, -rest)
        v = v + aenderung
        if np.max(np.abs(aenderung)) < 1.0e-10:
            break
    else:
        raise RuntimeError('keine Konvergenz')
    _, verlauf, knoten, lager_a, lager_b = auswertung(v)
    stellen = []
    for i in range(0, SCHRITTE + 1, SCHRITTE // 10):
        y = verlauf[i]
        stellen.append((i / SCHRITTE * L, y[3:5] @ t, y[3:5] @ n, y[5], 1000 * (y[0:2] @ n)))
    return {'stellen': stellen, 'a': v[0:3] * 1000, 'b': knoten * 1000, 'lager_a': lager_a, 'lager_b': lager_b}


FAELLE = {
    't122a_aussermittiger_druck': dict(knoten_b=(6, 0), e_a=0.20, e_e=0.20, last_b=(-4000, 0, 0)),
    't122b_druck_und_last': dict(knoten_b=(6, 0), e_a=-0.10, e_e=0.25, last_b=(-4000, 0, 0), q=20.0),
    't122c_kragarm': dict(knoten_b=(4, -3), e_a=-0.10, e_e=0.25, last_b=(-1200 + 12, 900 + 16, 5), fest_a=(1, 1, 1), fest_b=(0, 0, 0)),
    't122d_lager_fest': dict(knoten_b=(6, 0), e_a=-0.20, e_e=-0.20, last_b=(0, 0, 0), q=100.0, fest_b=(1, 1, 0)),
    't122e_voute': dict(knoten_b=(6, 0), e_a=0.15, e_e=-0.05, last_b=(-1000, 0, 0), q=20.0, ende=(0.20, 0.25)),
}


def aussermittiger_druck():
    P, e, L, EI = 4000.0, 0.20, 6.0, E * 0.30 * 0.40 ** 3 / 12.0
    k = math.sqrt(P / EI)
    return {'M_mitte': P * e / math.cos(k * L / 2), 'w_mitte': 1000 * e * (1 / math.cos(k * L / 2) - 1),
            'phi_b': 1000 * e * k * math.tan(k * L / 2), 'alpha': math.pi ** 2 * EI / L ** 2 / P}


def zahl(text):
    return float(text.replace('.', '').replace(',', '.'))


def main():
    druck = aussermittiger_druck()
    print('Außermittiger Druck:', ', '.join(f'{name} = {w:.4f}' for name, w in druck.items()))
    ordner = Path(__file__).resolve().parents[1] / 'ergebnisse' / sys.argv[1] if len(sys.argv) > 1 else None
    fehler = 0
    for name, fall in FAELLE.items():
        soll = rechne(**fall)
        print(f'\n{name}: Knoten a [mm, mrad] {soll["a"].round(4)}, Knoten b {soll["b"].round(4)}')
        print(f'  Lager a [kN, kNm] {soll["lager_a"].round(4)}, Lager b {soll["lager_b"].round(4)}')
        if ordner is None:
            for x, N, V, M, w in soll['stellen']:
                print(f'  x = {x:6.3f}   N {N:11.4f}   V {V:10.4f}   M {M:10.4f}   w {w:9.4f}')
            continue
        text = (ordner / f'{name}.txt').read_text()
        groesste = {}

        def merke(art, ist, wert):
            groesste[art] = max(groesste.get(art, 0.0), abs(ist - wert))

        # d2beam gibt die Lagerkräfte mit umgekehrtem Vorzeichen aus
        for titel, paare in (('## Knotenverformungen', (('1', soll['a']), ('2', soll['b']))), ('## Lagerreaktionen', (('1', -soll['lager_a']), ('2', -soll['lager_b'])))):
            block = text.split(titel)[1].split('##')[0].splitlines()
            for nr, werte in paare:
                for zeile in block:
                    felder = zeile.split('\t')
                    if felder[0].strip() == nr:
                        for i in range(3):
                            merke('Knotenverformungen [mm, mrad]' if 'verf' in titel else 'Lagerkräfte [kN, kNm]', zahl(felder[i + 1]), werte[i])
        tabelle = text.split('## Element 1')[1].splitlines()[2:]
        zeilen = [zeile.split('\t') for zeile in tabelle if re.match(r'\s*\d', zeile)]
        for x, N, V, M, w in soll['stellen']:
            passend = [z for z in zeilen if abs(zahl(z[0]) - x) < 0.0051]
            felder = min(passend, key=lambda z: abs(zahl(z[3]) - M))          # die Tabelle enthält auch Extremstellen daneben
            merke('N [kN]', zahl(felder[1]), N)
            merke('V [kN]', zahl(felder[2]), V)
            merke('M [kNm]', zahl(felder[3]), M)
            merke('w [mm]', zahl(felder[5]), w)
        for art, wert in groesste.items():
            ok = wert <= 0.0101
            fehler += 0 if ok else 1
            print(f'  {"ok    " if ok else "FEHLER"} {art}: größter Unterschied zu d2beam {wert:.4f}')
    if ordner is not None:
        print(f'\n{fehler} Fehler')
    sys.exit(1 if fehler else 0)


if __name__ == '__main__':
    main()
