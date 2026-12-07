# Beispiel 3: zweistöckiger Ortbetonrahmen, Schalung nur als Lasten (keine Schalungsstäbe). Aufruf: python3 gen_rahmen_lasten.py datei.d2beam
import json, re, sys
src = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '../../../scripts/apptest/modelle.py')).read()
ns = {}
anfang = src.index('QS = ['); ende = src.index('# T30: Bauzustände')
sv = src.index('def save', anfang); exec('import json\n' + src[anfang:src.index('\n#', sv)], ns)   # QS, basis, class M
k = src.index('def knl('); exec(src[k:src.index('\n#', k)], ns)
b = src.index('def bau('); exec(src[b:src.index('\n#', b)], ns)
M, knl, bau = ns['M'], ns['knl'], ns['bau']

# Die Schalung ist ein Zweifeldträger (je L/2) auf den Stielköpfen und der Stütze in Feldmitte: Frischbeton q gibt
# 3/8·q·L/2 an jeden Stielkopf und 10/8·q·L/2 an die Stütze. Die EG-Stütze steht auf dem Boden (geht nicht ins
# Modell ein), die OG-Stütze steht auf dem EG-Riegel. Ausschalen = Lastfall Frischbeton mit Faktor -1.
m = M('bauzustaende_beispiel_3', nlf=4, kombis=[['Betonieren EG', '1', '', '', ''], ['Erhärten EG', '', '', '', ''],
                                  ['Ausschalen EG', '-1', '1', '', ''], ['Betonieren OG', '', '', '1', ''],
                                  ['Erhärten OG', '', '', '', ''], ['Ausschalen OG', '', '', '-1', '1'],
                                  ['alles auf einmal', '', '1', '', '1']])
m.d['loadcases'] = [['Frischbeton EG (Schalung)'], ['Beton im EG-Riegel'], ['Frischbeton OG (Schalung)'], ['Beton im OG-Riegel']]
m.d['qswerte'] = [
  ['Riegel 30/60', 'mat-1', 33000, 540000, 1800, 60, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1],
  ['Stiel 30/30', 'mat-1', 33000, 67500, 900, 30, 30, 1, 0, 0, 0.2, 30, 1e-05, 0, 0, 0, 0, 0, 1]]
m.d['qsclassname'] = ['QuerschnittRechteck'] * 2; m.d['nquerschnittsets'] = 2
H, L, q = 3.5, 6.0, 30.0
P_stiel, P_stuetze = 3 / 8 * q * L / 2, 10 / 8 * q * L / 2      # 33,75 und 112,5 kN
def st(i, j, qs):
    e = m.stab(i, j); e['name_querschnitt'] = qs; return e
A = m.knoten(0, 0); B = m.knoten(L, 0)
m.lager(A, (1, 1, 1)); m.lager(B, (1, 1, 1))
links, rechts, mitte_unten = A, B, None
for g in (1, 2):                      # g = 1 EG: Stäbe 1-4, g = 2 OG: Stäbe 5-8
    A2 = m.knoten(0, -g * H); B2 = m.knoten(L, -g * H); M2 = m.knoten(L / 2, -g * H)
    st(links, A2, 'Stiel 30/30'); st(rechts, B2, 'Stiel 30/30')
    for e in (st(A2, M2, 'Riegel 30/60'), st(M2, B2, 'Riegel 30/60')): m.streckenlast(e, 2 * g, 0, q, q)
    m.knotenlast(A2, 2 * g - 1, 0.0, P_stiel); m.knotenlast(B2, 2 * g - 1, 0.0, P_stiel)
    if mitte_unten is not None: m.knotenlast(mitte_unten, 2 * g - 1, 0.0, P_stuetze)   # OG-Stütze auf dem EG-Riegel
    links, rechts, mitte_unten = A2, B2, M2
m.d['kombination_nl'] = [bau(knl()),                                       # K1 Betonieren EG
                         bau(knl(ausgang=1), ein='3-4', einbau='folgt'),   # K2 Erhärten EG
                         bau(knl(ausgang=2)),                              # K3 Ausschalen EG
                         bau(knl(ausgang=3), ein='5-6', einbau='lage'),    # K4 Stiele OG, Betonieren OG
                         bau(knl(ausgang=4), ein='7-8', einbau='folgt'),   # K5 Erhärten OG
                         bau(knl(ausgang=5)),                              # K6 Ausschalen OG
                         knl()]                                            # K7 alles auf einmal
m.d['raster_xmin'], m.d['raster_xmax'], m.d['raster_zmin'], m.d['raster_zmax'] = -2, 8, -9.5, 1
m.save(sys.argv[1])
