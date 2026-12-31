# Bild zu Beispiel 4: Bemessungsspektren nach DIN 4149:2005 und DIN EN 1998-1/NA:2023-11, Darmstadt westlich und östlich der
# Verwerfung, γ_I = 1,2, q = 1,5. Aufruf: python3 gen_spektren.py (schreibt app/b4_spektren.png, braucht inkscape)
import os, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
T1 = 0.8446

def sd(T, a, S, TB, TC, TD, a0, q=1.5):
    if T <= TB: return a * S * (a0 + T / TB * (2.5 / q - a0))
    if T <= TC: return a * S * 2.5 / q
    if T <= TD: return a * S * 2.5 / q * TC / T
    return a * S * 2.5 / q * TC * TD / T**2

ALT, NEU = 0.4 * 1.2, 0.9096 / 2.5 * 1.2
BILDER = [("Westen: Sand über tiefem Sediment (C-S)", (ALT, 0.75, 0.10, 0.50, 2.0, 1.0), (NEU, 1.30, 0.10, 0.50, 2.0, 2 / 3)),
          ("Osten: Tiefengestein (A-R)", (ALT, 1.00, 0.05, 0.20, 2.0, 1.0), (NEU, 1.00, 0.10, 0.20, 2.0, 2 / 3))]
B, H, TMAX, SMAX = 400, 230, 2.5, 1.0
o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 350" font-family="DejaVu Sans" font-size="14">',
     '<rect width="980" height="350" fill="white"/>']
for n, (titel, alt, neu) in enumerate(BILDER):
    x0, y0 = 62 + n * 490, 40
    X = lambda T: x0 + T / TMAX * B
    Y = lambda s: y0 + H - s / SMAX * H
    o.append(f'<text x="{x0 + B / 2}" y="24" text-anchor="middle" font-weight="bold">{titel}</text>')
    for i in range(6):
        s, T = i * 0.2, i * 0.5
        o.append(f'<path d="M{x0},{Y(s)}h{B}M{X(T)},{y0}v{H}" stroke="#ddd" fill="none"/>')
        o.append(f'<text x="{x0 - 8}" y="{Y(s) + 5}" text-anchor="end">{s:.1f}</text>'.replace(".", ",", 0))
        o.append(f'<text x="{X(T)}" y="{y0 + H + 19}" text-anchor="middle">{T:.1f}</text>')
    o.append(f'<path d="M{x0},{y0}v{H}h{B}" stroke="black" fill="none"/>')
    o.append(f'<path d="M{X(T1)},{y0}v{H}" stroke="#555" stroke-dasharray="3 4"/><text x="{X(T1) + 6}" y="{y0 + 16}" fill="#555">T₁ = 0,845 s</text>')
    for werte, farbe, strich in ((alt, "#1f5fa8", "7 5"), (neu, "#c00000", "none")):
        p = " ".join(f"{X(k / 200):.1f},{Y(sd(k / 200, *werte)):.1f}" for k in range(int(TMAX * 200) + 1))
        o.append(f'<polyline points="{p}" fill="none" stroke="{farbe}" stroke-width="2.6" stroke-dasharray="{strich}"/>')
        s = sd(T1, *werte)
        o.append(f'<circle cx="{X(T1)}" cy="{Y(s)}" r="4.5" fill="{farbe}"/>')
        print(titel, "S_d(T1) =", round(s, 4))
    o.append(f'<text x="{x0 + B}" y="{y0 + H + 38}" text-anchor="end">T [s]</text><text x="{x0 - 40}" y="{y0 - 17}">S_d [m/s²]</text>'.replace("S_d", 'S<tspan dy="4" font-size="10">d</tspan><tspan dy="-4"> </tspan>'))
o.append('<path d="M230,334h44" stroke="#1f5fa8" stroke-width="2.6" stroke-dasharray="7 5"/><text x="282" y="339">DIN 4149:2005-04, Zone 1</text>')
o.append('<path d="M530,334h44" stroke="#c00000" stroke-width="2.6"/><text x="582" y="339">DIN EN 1998-1/NA:2023-11</text></svg>')
svg = "\n".join(o)
import re
svg = re.sub(r">(\d)\.(\d)</text>", r">\1,\2</text>", svg)          # Dezimalkomma an den Achsen
datei = os.path.join(HIER, "b4_spektren.svg")
open(datei, "w").write(svg)
subprocess.run(["inkscape", datei, "-w", "1960", "-o", os.path.join(HIER, "app/b4_spektren.png")], check=True, capture_output=True)
