# Beispiel 3, Varianten: Schalung auf n Stützen (Durchlaufträger mit n + 1 gleichen Feldern), ohne und mit Kriechen.
# Aufruf: python3 gen_rahmen_varianten.py <Zielordner>   (aus gen_beispiele.py); rahmen() nutzt auch
# scripts/apptest/modelle.py für die Tests t30i und t31h.
# Stäbe: EG-Stiele 1-2, EG-Riegel 3 … 2+nf, OG-Stiele, OG-Riegel. Kriechen: C30/37, Zement N, RH 50 %, h0 aus dem
# Querschnitt, nur Kriechen; Riegel mit 1 Tag eingebaut (Erhärten), Stiele mit 7 Tagen. Zeiten: B1 1 d, B2 6 d,
# B3 7 d, B4 1 d, B5 6 d, B6 0 d (t = 21 d), dann K „t = ∞“ ab Ende von B6 ohne eigene Last.
import json, os, sys
import numpy as np
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
src = open(REPO + '/scripts/apptest/modelle.py').read()
ns = {}
anfang = src.index('QS = ['); sv = src.index('def save', anfang); exec('import json\n' + src[anfang:src.index('\n#', sv)], ns)
for f in ('def knl(', 'def bau(', 'def beton('):
    k = src.index(f); exec(src[k:src.index('\n#', k)], ns)
M, knl, bau, beton = ns['M'], ns['knl'], ns['bau'], ns['beton']

def auflager_dlt(nf, l, q):
    # Durchlaufträger mit nf gleichen Feldern, Gleichlast: Auflagerkräfte über Dreimomentengleichung
    n = nf - 1
    if n == 0: return [q * l / 2] * 2
    A = np.zeros((n, n)); b = np.full(n, -q * l ** 3 / 4 * 2 / l)   # M_{i-1} + 4 M_i + M_{i+1} = -q l²/2
    for i in range(n):
        A[i, i] = 4
        if i > 0: A[i, i - 1] = 1
        if i < n - 1: A[i, i + 1] = 1
    Ms = np.concatenate([[0], np.linalg.solve(A, np.full(n, -q * l * l / 2)), [0]])
    R = [0.0] * (nf + 1)
    for i in range(nf):
        V = (Ms[i + 1] - Ms[i]) / l
        R[i] += q * l / 2 + V; R[i + 1] += q * l / 2 - V
    return R

def rahmen(name, ns_, kriechen, ordner):
    nf = ns_ + 1
    H, L, q = 3.5, 6.0, 30.0
    R = auflager_dlt(nf, L / nf, q)
    m = M(name, nlf=4, kombis=[['Betonieren EG', '1', '', '', ''], ['Erhärten EG', '', '', '', ''],
                              ['Ausschalen EG', '-1', '1', '', ''], ['Betonieren OG', '', '', '1', ''],
                              ['Erhärten OG', '', '', '', ''], ['Ausschalen OG', '', '', '-1', '1'],
                              ['alles auf einmal', '', '1', '', '1']] + ([['t = ∞', '', '', '', '']] if kriechen else []))
    m.d['loadcases'] = [['Frischbeton EG (Schalung)'], ['Beton im EG-Riegel'], ['Frischbeton OG (Schalung)'], ['Beton im OG-Riegel']]
    m.d['qswerte'] = []; m.d['qsclassname'] = []
    bR = beton(fck=30, RH=50, alter=1) if kriechen else None     # Riegel: mit 1 Tag eingebaut (Erhärten), mit 7 Tagen ausgeschalt
    bS = beton(fck=30, RH=50, alter=7) if kriechen else None     # Stiele: 7 Tage alt, wenn sie ins Modell kommen
    for nm, I, A_, h, bet in (('Riegel 30/60', 540000, 1800, 60, bR), ('Stiel 30/30', 67500, 900, 30, bS)):
        w = [nm, 'mat-1', 33000, I, A_, h, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1]
        if bet: w.append(bet)
        m.d['qswerte'].append(w); m.d['qsclassname'].append('QuerschnittRechteck')
    m.d['nquerschnittsets'] = 2
    def st(i, j, qs):
        e = m.stab(i, j); e['name_querschnitt'] = qs; return e
    A = m.knoten(0, 0); B = m.knoten(L, 0); m.lager(A, (1, 1, 1)); m.lager(B, (1, 1, 1))
    links, rechts, innen_unten = A, B, None
    nst = 0; riegel = []
    for g in (1, 2):
        A2 = m.knoten(0, -g * H); B2 = m.knoten(L, -g * H)
        innen = [m.knoten(L * i / nf, -g * H) for i in range(1, nf)]
        st(links, A2, 'Stiel 30/30'); st(rechts, B2, 'Stiel 30/30')
        kn = [A2] + innen + [B2]
        for i in range(nf): m.streckenlast(st(kn[i], kn[i + 1], 'Riegel 30/60'), 2 * g, 0, q, q)
        riegel.append(f'{nst + 3}-{nst + 2 + nf}'); stiele_og = f'{nst + 1}-{nst + 2}'
        nst += 2 + nf
        R = [float(r) for r in R]; m.knotenlast(A2, 2 * g - 1, 0.0, R[0]); m.knotenlast(B2, 2 * g - 1, 0.0, R[-1])
        if innen_unten is not None:
            for k_, r in zip(innen_unten, R[1:-1]): m.knotenlast(k_, 2 * g - 1, 0.0, r)
        links, rechts, innen_unten = A2, B2, innen
    def ph(k, dauer):
        if kriechen: k.update({'dauer': dauer, 'dphi': 0.1})
        return k
    m.d['kombination_nl'] = [ph(bau(knl()), 1),
                             ph(bau(knl(ausgang=1), ein=riegel[0], einbau='folgt'), 6),
                             ph(bau(knl(ausgang=2)), 7),
                             ph(bau(knl(ausgang=3), ein=stiele_og, einbau='lage'), 1),
                             ph(bau(knl(ausgang=4), ein=riegel[1], einbau='folgt'), 6),
                             ph(bau(knl(ausgang=5)), 0),
                             knl()]
    if kriechen:
        k = knl(ausgang=6); k.update({'bis_unendlich': True, 'dphi': 0.1}); m.d['kombination_nl'].append(k)
    m.d['bauzustaende'] = 2 if kriechen else 1
    m.d['raster_xmin'], m.d['raster_xmax'], m.d['raster_zmin'], m.d['raster_zmax'] = -2, 8, -9.5, 1
    m.save(os.path.join(ordner, name + '.d2beam'))
    print(name + '.d2beam', 'Schalungskräfte', [round(float(r), 3) for r in R], 'Riegel', riegel)

if __name__ == '__main__':
  for name, n, kr in (('bauzustaende_beispiel_3_drei_stuetzen', 3, False), ('bauzustaende_beispiel_3_kriechen', 3, True),
                      ('bauzustaende_beispiel_3_kriechen_eine_stuetze', 1, True)):
    rahmen(name, n, kr, sys.argv[1])
