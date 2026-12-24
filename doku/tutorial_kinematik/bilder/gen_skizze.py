# Skizze zu Beispiel 4: Achsen der drei Pendelstützen, links in einem Punkt, rechts mit versetztem Fuß (e = 1 m)
# Aufruf: python3 gen_skizze.py, schreibt skizze_b4.svg und mit Inkscape app/b4_skizze.png
import os
import subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
ROT, BLAU, GRAU, SCHWARZ = "#c00000", "#0057b8", "#808080", "#000000"
M = 52                                                    # Pixel je Meter
teile = []


def linie(x1, y1, x2, y2, farbe=SCHWARZ, dicke=2.0, strich="", pfeil=""):
    teile.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{farbe}" '
                 f'stroke-width="{dicke}" stroke-dasharray="{strich}" {pfeil}/>')


def kreis(x, y, r, farbe, rand):
    teile.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{farbe}" stroke="{rand}" stroke-width="1.5"/>')


def text(x, y, inhalt, farbe=SCHWARZ, anker="middle", groesse=17):
    teile.append(f'<text x="{x:.1f}" y="{y:.1f}" fill="{farbe}" text-anchor="{anker}" font-size="{groesse}">{inhalt}</text>')


def skizze(x0, e, titel):
    z0 = 380                                              # Höhe der Fußpunkte im Bild
    fuss = [(0, 0), (4 + e, 0), (8, 0)]
    kopf = [(2, -3), (4, -3), (6, -3)]
    for (x1, z1), (x2, z2) in zip(fuss, kopf):
        t = 6.6 / 3.0                                     # Achse bis über den Schnittpunkt verlängern
        linie(x0 + M * x1, z0 + M * z1, x0 + M * (x1 + t * (x2 - x1)), z0 + M * (z1 + t * (z2 - z1)), GRAU, 1.2, "7 5")
        linie(x0 + M * x1, z0 + M * z1, x0 + M * x2, z0 + M * z2, SCHWARZ, 3)
        x, z = x0 + M * x1, z0 + M * z1
        teile.append(f'<path d="M{x:.1f} {z:.1f} l-11 17 h22 z" fill="#dddddd" stroke="{SCHWARZ}" stroke-width="1.5"/>')
    linie(x0 + M * 2, z0 - M * 3, x0 + M * 6, z0 - M * 3, SCHWARZ, 6)
    for x, z in fuss + kopf:
        kreis(x0 + M * x, z0 + M * z, 5, "#ffffff", SCHWARZ)
    linie(x0 + M * 0.4, z0 - M * 3, x0 + M * 1.75, z0 - M * 3, ROT, 2.5, "", 'marker-end="url(#rot)"')
    text(x0 + M * 0.95, z0 - M * 3 - 12, "H", ROT)
    text(x0 + M * 0.55, z0 - M * 1.5, "1"); text(x0 + M * 7.45, z0 - M * 1.5, "3")
    kreis(x0 + M * 4, z0 - M * 6, 6, BLAU, BLAU)
    text(x0 + M * 4 + 24, z0 - M * 6 + 6, "D", BLAU, "start", 20)
    if e == 0:
        text(x0 + M * 3.75, z0 - M * 1.5, "2")
        x, z = x0 + M * 4, z0 - M * 3 - 34                # Drehung des Riegels um D
        teile.append(f'<path d="M{x - 62:.1f} {z - 13:.1f} Q{x:.1f} {z + 13:.1f} {x + 62:.1f} {z - 13:.1f}" fill="none" '
                     f'stroke="{BLAU}" stroke-width="2" marker-start="url(#blau)" marker-end="url(#blau)"/>')
    else:
        text(x0 + M * 4.85, z0 - M * 1.5, "2")
        linie(x0 + M * 4, z0 - M * 3, x0 + M * 4, z0 + 40, GRAU, 1, "2 4")
        linie(x0 + M * 4, z0 + 32, x0 + M * (4 + e), z0 + 32, SCHWARZ, 1.2, "", 'marker-start="url(#schwarz)" marker-end="url(#schwarz)"')
        text(x0 + M * (4 + e / 2), z0 + 52, "e")
    text(x0 + M * 4, z0 + 84, titel)


skizze(40, 0, "kinematisch: alle Achsen durch D")
skizze(560, 1, "unverschieblich: Achse 2 geht an D vorbei")
marken = ""
for name, farbe in (("rot", ROT), ("blau", BLAU), ("schwarz", SCHWARZ)):
    marken += (f'<marker id="{name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" '
               f'orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{farbe}"/></marker>')
svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="1020" height="480" viewBox="0 0 1020 480" '
       'font-family="DejaVu Sans, Arial, sans-serif"><defs>' + marken + '</defs><rect width="1020" height="480" fill="#ffffff"/>\n'
       + "\n".join(teile) + "\n</svg>\n")
with open(os.path.join(HIER, "skizze_b4.svg"), "w") as f:
    f.write(svg)
subprocess.run(["inkscape", os.path.join(HIER, "skizze_b4.svg"), "--export-type=png", "--export-width=2040",
                "--export-filename=" + os.path.join(HIER, "app/b4_skizze.png")], check=True, stderr=subprocess.DEVNULL)
print("app/b4_skizze.png")
