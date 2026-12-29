#!/usr/bin/env python3
"""Erzeugt die SVG-Zeichnungen für das Theorie-Handbuch.

Aufruf:  python3 gen_bilder.py      (schreibt *.svg in dieses Verzeichnis)

Farben wie in den Vorlesungsfolien: Kräfte rot, Achsen blau, Verformungen schwarz.
z zeigt nach unten, Drehungen und Momente (Konvention II) positiv entgegen dem Uhrzeigersinn.
"""
import math
import os
import re

ROT = '#c00000'
BLAU = '#2f5597'
SCHWARZ = '#000000'
GRAU = '#808080'
KNOTEN = '#ddd9c3'
FONT = "DejaVu Sans, Arial, Helvetica, sans-serif"

HIER = os.path.dirname(os.path.abspath(__file__))


class Svg:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.items = []

    def add(self, s):
        self.items.append(s)

    # ---------------------------------------------------------------- Grundelemente
    def line(self, x1, y1, x2, y2, color=SCHWARZ, width=2.0, dash=None, cap='butt'):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
                 f'stroke-width="{width}" stroke-linecap="{cap}"{d}/>')

    def arrow(self, x1, y1, x2, y2, color=SCHWARZ, width=2.0, head=10.0, dash=None):
        """Linie mit gefüllter Pfeilspitze bei (x2, y2)."""
        ang = math.atan2(y2 - y1, x2 - x1)
        hl = head
        hw = head * 0.42
        bx, by = x2 - hl * math.cos(ang), y2 - hl * math.sin(ang)
        self.line(x1, y1, bx, by, color, width, dash)
        p1 = (bx + hw * math.sin(ang), by - hw * math.cos(ang))
        p2 = (bx - hw * math.sin(ang), by + hw * math.cos(ang))
        self.add(f'<polygon points="{x2:.1f},{y2:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" fill="{color}"/>')

    def arc_arrow(self, cx, cy, r, a1, a2, color=ROT, width=2.0, head=10.0):
        """Kreisbogen um (cx, cy) von Winkel a1 nach a2 (Grad, mathematisch im Bildschirm:
        0 = rechts, 90 = oben), Pfeilspitze am Ende a2."""
        def pt(a):
            return cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a))
        # Pfeilspitze: Tangente am Ende
        sgn = 1 if a2 > a1 else -1
        # Bogen etwas kürzen, damit die Spitze sauber sitzt
        dl = math.degrees(head / r) * sgn
        x1, y1 = pt(a1)
        xe, ye = pt(a2 - dl)
        large = 1 if abs(a2 - dl - a1) > 180 else 0
        sweep = 0 if sgn > 0 else 1
        self.add(f'<path d="M {x1:.1f} {y1:.1f} A {r} {r} 0 {large} {sweep} {xe:.1f} {ye:.1f}" '
                 f'fill="none" stroke="{color}" stroke-width="{width}"/>')
        x2, y2 = pt(a2)
        ang = math.atan2(y2 - ye, x2 - xe)
        hw = head * 0.42
        p1 = (xe + hw * math.sin(ang), ye - hw * math.cos(ang))
        p2 = (xe - hw * math.sin(ang), ye + hw * math.cos(ang))
        self.add(f'<polygon points="{x2:.1f},{y2:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" fill="{color}"/>')

    def arc(self, cx, cy, r, a1, a2, color=SCHWARZ, width=1.2):
        def pt(a):
            return cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a))
        x1, y1 = pt(a1)
        x2, y2 = pt(a2)
        sweep = 0 if a2 > a1 else 1
        large = 1 if abs(a2 - a1) > 180 else 0
        self.add(f'<path d="M {x1:.1f} {y1:.1f} A {r} {r} 0 {large} {sweep} {x2:.1f} {y2:.1f}" '
                 f'fill="none" stroke="{color}" stroke-width="{width}"/>')

    def path(self, d, color=SCHWARZ, width=2.0, fill='none', dash=None):
        ds = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{width}"{ds}/>')

    def circle(self, cx, cy, r, fill='white', stroke=SCHWARZ, width=1.5):
        self.add(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')

    def text(self, x, y, s, size=17, color=SCHWARZ, anchor='middle', italic=False, weight='normal', halo=False, rotate=0):
        st = ' font-style="italic"' if italic else ''
        if rotate:
            st += f' transform="rotate({rotate:.1f} {x:.1f} {y:.1f})"'
        if halo:
            st += ' stroke="white" stroke-width="4" paint-order="stroke"'
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT}" font-size="{size}" fill="{color}" '
                 f'text-anchor="{anchor}" font-weight="{weight}"{st}>{s}</text>')

    def sym(self, x, y, base, sub='', size=18, color=SCHWARZ, anchor='middle', italic=True):
        """Formelzeichen mit Index, z. B. sym(x, y, 'M', 'a')."""
        st = ' font-style="italic"' if italic else ''
        s = base
        if sub:
            s += f'<tspan dy="5" font-size="{0.72 * size:.0f}" font-style="normal">{sub}</tspan>'
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT}" font-size="{size}" fill="{color}" '
                 f'text-anchor="{anchor}"{st}>{s}</text>')

    def knoten(self, x, y, name, sub=''):
        self.circle(x, y, 15, fill=KNOTEN, stroke=GRAU, width=1.2)
        self.sym(x, y + 6, name, sub, size=16)

    def dim(self, x1, x2, y, label, sub='', ext_from=None):
        """Horizontale Maßlinie mit Pfeilen an beiden Enden."""
        if ext_from is not None:
            self.line(x1, ext_from, x1, y + 6, GRAU, 0.8)
            self.line(x2, ext_from, x2, y + 6, GRAU, 0.8)
        self.arrow((x1 + x2) / 2, y, x1, y, GRAU, 1.0, head=8)
        self.arrow((x1 + x2) / 2, y, x2, y, GRAU, 1.0, head=8)
        self.sym((x1 + x2) / 2, y - 6, label, sub, size=16)

    def save(self, name):
        body = '\n'.join(self.items)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" '
               f'viewBox="0 0 {self.w} {self.h}">\n'
               f'<rect width="100%" height="100%" fill="white"/>\n{body}\n</svg>\n')
        with open(os.path.join(HIER, name + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg)


# ======================================================================================
def bild_stab_uebersicht():
    """Stabelement mit starren Enden und Gelenken."""
    s = Svg(680, 290)
    y = 95
    xa, xA, xE, xe = 70, 170, 510, 610
    # starre Enden
    s.line(xa, y, xA, y, SCHWARZ, 8)
    s.line(xE, y, xe, y, SCHWARZ, 8)
    # elastischer Teil
    s.line(xA, y, xE, y, SCHWARZ, 3)
    s.line(xA + 5, y + 9, xE - 5, y + 9, SCHWARZ, 1, dash='6,4')
    # Gelenke
    s.circle(xA, y, 6)
    s.circle(xE, y, 6)
    # Knoten
    s.knoten(xa, y - 38, 'K', 'a')
    s.knoten(xe, y - 38, 'K', 'e')
    s.sym(xA, y - 16, 'a', size=17)
    s.sym(xE, y - 16, 'e', size=17)
    s.text((xa + xA) / 2, y - 14, 'starr', 13, GRAU)
    s.text((xE + xe) / 2, y - 14, 'starr', 13, GRAU)
    s.text((xA + xE) / 2, y - 14, 'elastisch (Timoshenko)', 13, GRAU)
    s.text(xA + 18, y + 34, 'Gelenk', 13, GRAU, anchor='start')
    s.text(xE - 18, y + 34, 'Gelenk', 13, GRAU, anchor='end')
    # lokale Achsen
    s.arrow(xa + 260, y + 40, xa + 320, y + 40, BLAU, 2)
    s.arrow(xa + 260, y + 40, xa + 260, y + 85, BLAU, 2)
    s.sym(xa + 330, y + 45, 'x', 'L', color=BLAU, anchor='start')
    s.sym(xa + 270, y + 90, 'z', 'L', color=BLAU, anchor='start')
    # Bemaßung
    yd = 225
    s.dim(xa, xA, yd, 'ℓ', 'a', ext_from=y + 8)
    s.dim(xA, xE, yd, 'L', '', ext_from=y + 14)
    s.dim(xE, xe, yd, 'ℓ', 'e', ext_from=y + 8)
    yd2 = 270
    s.dim(xa, xe, yd2, 'L', '0', ext_from=yd + 6)
    s.save('stab_uebersicht')


def bild_stabendgroessen():
    """Stabendgrößen (Konvention II) und Stabendverformungen am elastischen Stab."""
    s = Svg(720, 330)
    y = 110
    xa, xe = 170, 540
    s.line(xa, y, xe, y, SCHWARZ, 5)
    s.line(xa + 5, y + 10, xa + 140, y + 10, SCHWARZ, 1, dash='6,4')
    s.sym(xa - 8, y - 48, 'a', size=18)
    s.sym(xe + 8, y - 48, 'e', size=18)
    # Kräfte links
    s.arrow(xa - 120, y, xa - 30, y, ROT, 4, head=16)
    s.sym(xa - 125, y + 26, 'F', 'a', color=ROT)
    s.arrow(xa - 25, y - 70, xa - 25, y - 4, ROT, 4, head=16)
    s.sym(xa - 40, y - 72, 'V', 'a', color=ROT)
    s.arc_arrow(xa - 75, y + 2, 34, 80, 280, ROT, 4, head=16)
    s.sym(xa - 112, y - 40, 'M', 'a', color=ROT)
    # Kräfte rechts
    s.arrow(xe + 30, y, xe + 120, y, ROT, 4, head=16)
    s.sym(xe + 122, y - 14, 'F', 'e', color=ROT)
    s.arrow(xe + 25, y - 70, xe + 25, y - 4, ROT, 4, head=16)
    s.sym(xe + 40, y - 72, 'V', 'e', color=ROT)
    s.arc_arrow(xe + 75, y + 2, 34, -100, 100, ROT, 4, head=16)
    s.sym(xe + 118, y + 52, 'M', 'e', color=ROT)
    # Verformungen links
    ya2 = y + 70
    s.arrow(xa, y, xa, ya2, SCHWARZ, 1.5)
    s.sym(xa - 18, y + 45, 'w', 'a')
    s.arrow(xa, ya2, xa + 40, ya2, SCHWARZ, 1.5)
    s.sym(xa + 14, ya2 + 26, 'u', 'a')
    # Verformungen rechts
    ye2 = y + 115
    s.arrow(xe, y, xe, ye2, SCHWARZ, 1.5)
    s.sym(xe + 18, y + 60, 'w', 'e')
    s.arrow(xe, ye2, xe + 40, ye2, SCHWARZ, 1.5)
    s.sym(xe + 26, ye2 + 26, 'u', 'e')
    # Biegelinie
    x0, y0 = xa + 40, ya2
    x1, y1 = xe + 40, ye2
    s.path(f'M {x0} {y0} C {x0 + 120} {y0 - 70}, {x1 - 170} {y1 + 90}, {x1} {y1}', ROT, 3)
    # Tangenten und Drehwinkel (positiv entgegen dem Uhrzeigersinn)
    s.line(x0, y0, x0 + 90, y0, SCHWARZ, 1)
    s.line(x0, y0, x0 + 90, y0 - 52, SCHWARZ, 1)
    s.arc_arrow(x0, y0, 70, 0, 30, SCHWARZ, 1.5, head=9)
    s.sym(x0 + 92, y0 - 12, 'φ', 'a', anchor='start')
    s.line(x1, y1, x1 - 90, y1, SCHWARZ, 1)
    s.line(x1, y1, x1 - 90, y1 + 30, SCHWARZ, 1)
    s.arc_arrow(x1, y1, 75, 180, 198, SCHWARZ, 1.5, head=9)
    s.sym(x1 - 100, y1 + 42, 'φ', 'e')
    # lokale Achsen
    s.arrow(600, 285, 680, 285, BLAU, 2)
    s.sym(690, 290, 'x', 'L', color=BLAU, anchor='start')
    s.arrow(40, 210, 40, 290, BLAU, 2)
    s.sym(52, 300, 'z', 'L', color=BLAU, anchor='start')
    s.save('stabendgroessen')


def bild_schnittgroessen():
    """Positive Schnittgrößen (Konvention I) am infinitesimalen Element."""
    s = Svg(560, 270)
    xl, xr, y = 190, 370, 130
    h = 40
    s.add(f'<rect x="{xl}" y="{y - h / 2}" width="{xr - xl}" height="{h}" fill="#eeeeee" stroke="{SCHWARZ}" stroke-width="1.5"/>')
    s.line(xl, y + h / 2 - 6, xr, y + h / 2 - 6, SCHWARZ, 1, dash='6,4')
    # Streckenlast
    for xx in range(xl + 15, xr, 30):
        s.arrow(xx, y - h / 2 - 50, xx, y - h / 2 - 4, BLAU, 1.5, head=8)
    s.line(xl, y - h / 2 - 50, xr, y - h / 2 - 50, BLAU, 1.5)
    s.sym((xl + xr) / 2 + 30, y - h / 2 - 58, 'q(x)', color=BLAU)
    # linke Schnittfläche (negatives Schnittufer)
    s.arrow(xl - 10, y, xl - 90, y, ROT, 3, head=14)
    s.sym(xl - 100, y + 6, 'N', anchor='end', color=ROT)
    s.arrow(xl - 14, y + 50, xl - 14, y - 10, ROT, 3, head=14)
    s.sym(xl - 30, y + 66, 'V', color=ROT)
    s.arc_arrow(xl - 2, y, 50, 240, 120, ROT, 3, head=14)
    s.sym(xl - 50, y - 48, 'M', color=ROT)
    # rechte Schnittfläche (positives Schnittufer)
    s.arrow(xr + 10, y, xr + 90, y, ROT, 3, head=14)
    s.sym(xr + 100, y + 6, 'N + dN', anchor='start', color=ROT)
    s.arrow(xr + 14, y - 50, xr + 14, y + 10, ROT, 3, head=14)
    s.sym(xr + 30, y + 66, 'V + dV', anchor='start', color=ROT)
    s.arc_arrow(xr + 2, y, 50, -60, 60, ROT, 3, head=14)
    s.sym(xr + 50, y - 48, 'M + dM', anchor='start', color=ROT)
    # dx
    s.dim(xl, xr, 225, 'dx', ext_from=y + h / 2 + 4)
    # Achsen
    s.arrow(30, 230, 90, 230, BLAU, 2)
    s.sym(98, 236, 'x', color=BLAU, anchor='start')
    s.arrow(30, 230, 30, 265, BLAU, 2)
    s.sym(42, 266, 'z', color=BLAU, anchor='start')
    s.save('schnittgroessen')


def bild_kinematik():
    """Timoshenko-Kinematik: Querschnittsdrehung β, Neigung w', Gleitung γ."""
    s = Svg(560, 330)
    cx, cy = 280, 160
    tw = math.radians(22)          # Neigung der Stabachse w'
    tb = math.radians(13)          # Querschnittsdrehung β
    # unverformte Achse und Querschnitt
    s.line(60, cy, 500, cy, GRAU, 1.2, dash='6,4')
    s.line(cx, cy - 120, cx, cy + 120, GRAU, 1.2, dash='6,4')
    # verformte Achse (Tangente)
    dx, dy = math.cos(tw), math.sin(tw)
    s.line(cx - 220 * dx, cy - 220 * dy, cx + 220 * dx, cy + 220 * dy, SCHWARZ, 3)
    # Normale zur Achse (gestrichelt)
    nx, ny = -math.sin(tw), math.cos(tw)
    s.line(cx - 120 * nx, cy - 120 * ny, cx + 120 * nx, cy + 120 * ny, SCHWARZ, 1.2, dash='3,3')
    # Querschnitt (um β gedreht)
    qx, qy = -math.sin(tb), math.cos(tb)
    s.line(cx - 115 * qx, cy - 115 * qy, cx + 115 * qx, cy + 115 * qy, ROT, 4)
    # Winkel
    s.arc_arrow(cx, cy, 170, 0, -22, SCHWARZ, 1.5, head=10)
    s.text(cx + 180, cy + 40, "w′", 18, italic=True, anchor='start')
    s.arc_arrow(cx, cy, 95, -90, -90 - 13, ROT, 1.5, head=8)
    s.text(cx - 12, cy + 112, 'β', 18, ROT, italic=True, anchor='end')
    s.arc_arrow(cx, cy, 108, 90 - 13, 90 - 22, SCHWARZ, 1.5, head=7)
    s.text(cx + 30, cy - 112, 'γ', 18, italic=True, anchor='start')
    s.text(cx + 26 + 110 * nx * -1, cy - 110 * ny * 1 - 6, '⊥ Achse', 13, GRAU, anchor='start')
    s.text(cx - 115 * qx - 8, cy - 115 * qy - 8, 'Querschnitt', 13, ROT, anchor='end')
    s.text(cx + 220 * dx - 10, cy + 220 * dy + 24, 'verformte Stabachse', 13, anchor='end')
    # Achsen
    s.arrow(40, 290, 100, 290, BLAU, 2)
    s.sym(108, 296, 'x', color=BLAU, anchor='start')
    s.arrow(40, 290, 40, 325, BLAU, 2)
    s.sym(52, 326, 'z, w', color=BLAU, anchor='start')
    s.text(530, 300, 'γ = w′ − β', 17, anchor='end', italic=True)
    s.save('kinematik')


def bild_verformungsanteile():
    """Zerlegung w = w_b + w_v: links Schubverformung, rechts Biegeverformung am Element dx."""
    s = Svg(1150, 360)
    top, bot = 100, 200
    ym = (top + bot) / 2
    # ---------------------------------------------------------------- Schub
    xl, xr = 120, 290
    d = 40                                   # dw_v (überhöht)
    s.text((xl + xr) / 2, 40, 'Schub', 18, weight='bold')
    s.add(f'<rect x="{xl}" y="{top}" width="{xr - xl}" height="{bot - top}" fill="none" stroke="{GRAU}" '
          f'stroke-width="1.2" stroke-dasharray="6,4"/>')
    s.path(f'M {xl} {top} L {xr} {top + d} L {xr} {bot + d} L {xl} {bot} Z', SCHWARZ, 3, fill='#eeeeee')
    s.line(xl, ym, xr, ym + d, SCHWARZ, 1, dash='6,4')
    # Querkräfte
    s.arrow(xl - 18, bot + 10, xl - 18, top - 10, ROT, 3, head=14)
    s.sym(xl - 32, ym + 6, 'V', color=ROT, anchor='end')
    s.arrow(xr + 18, top + d - 10, xr + 18, bot + d + 10, ROT, 3, head=14)
    s.sym(xr + 30, ym + d + 6, 'V', color=ROT, anchor='start')
    # Gleitung
    g = math.degrees(math.atan2(d, xr - xl))
    s.arc(xl, top, 95, 0, -g, SCHWARZ, 1.5)
    s.sym(xl + 100, top + 42, 'γ', 'm', 18, anchor='start')
    # dw_v
    xd = xr + 75
    s.line(xr + 4, top, xd + 60, top, GRAU, 1.2, dash='3,3')
    s.line(xr + 4, top + d, xd + 60, top + d, GRAU, 1.2)
    s.arrow(xd, top + 0.5 * d, xd, top, GRAU, 1.0, head=7)
    s.arrow(xd, top + 0.5 * d, xd, top + d, GRAU, 1.0, head=7)
    s.add(f'<text x="{xd + 10}" y="{top + d + 22}" font-family="{FONT}" font-size="17" font-style="italic">'
          f'dw<tspan dy="5" font-size="12" font-style="normal">v</tspan><tspan dy="-5"> = γ</tspan>'
          f'<tspan dy="5" font-size="12" font-style="normal">m</tspan><tspan dy="-5"> dx</tspan></text>')
    s.dim(xl, xr, 290, 'dx', ext_from=bot + 4)
    # ---------------------------------------------------------------- Biegung
    # Element dx: linkes Ufer um beta gedreht (Achse fällt mit der Neigung beta), durch das positive
    # Moment gekrümmt, rechtes Ufer um beta + dbeta mit dbeta < 0. Querschnitte bleiben senkrecht zur Achse.
    xl = 680
    L = 170
    h = (bot - top) / 2
    b0 = math.radians(24)                   # beta am linken Ufer (überhöht)
    db = math.radians(-14)                  # dbeta (überhöht, negativ)
    # Krümmungsradius so, dass die Achse waagerecht genau die Länge dx überspannt (kleine Verformungen:
    # der rechte Achspunkt liegt senkrecht über dem rechten Rand des unverformten Elements)
    R = L / (math.sin(b0) - math.sin(b0 + db))
    y0 = ym
    def tang(sv):
        return b0 + db * sv / L             # Neigung der Achse, im Bild nach unten positiv (sv = 0 … L)
    def punkt(sv, z=0.0):
        th = tang(sv)
        x = xl + R * (math.sin(b0) - math.sin(th))
        y = y0 + R * (math.cos(th) - math.cos(b0))
        # Faser im Abstand z (nach unten positiv) senkrecht zur Achse
        return x - z * math.sin(th), y + z * math.cos(th)
    s.text(xl + L / 2, 40, 'Biegung', 18, weight='bold')
    s.add(f'<rect x="{xl}" y="{top}" width="{L}" height="{bot - top}" fill="none" stroke="{GRAU}" '
          f'stroke-width="1.2" stroke-dasharray="6,4"/>')
    n = 24
    oben = [punkt(L * i / n, -h) for i in range(n + 1)]
    unten = [punkt(L * i / n, h) for i in range(n + 1)]
    d = 'M ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in oben + unten[::-1]) + ' Z'
    s.path(d, SCHWARZ, 3, fill='#eeeeee')
    achse = [punkt(L * i / n) for i in range(n + 1)]
    s.path('M ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in achse), SCHWARZ, 1, dash='6,4')
    x0, z0 = achse[0]
    x1, z1 = achse[-1]
    t1 = tang(L)
    # Momente (Konvention I: links entgegen, rechts im Uhrzeigersinn)
    g0, g1 = math.degrees(b0), math.degrees(t1)
    s.arc_arrow(x0 - 4 * math.cos(b0), z0 - 4 * math.sin(b0), 50, 240 - g0, 120 - g0, ROT, 3, head=14)
    s.sym(x0 - 70, z0 - 40, 'M', color=ROT)
    s.arc_arrow(x1 + 4 * math.cos(t1), z1 + 4 * math.sin(t1), 50, -60 - g1, 60 - g1, ROT, 3, head=14)
    s.sym(x1 + 34, z1 - 52, 'M', color=ROT, anchor='start')
    # Winkel beta am linken Ufer: Horizontale und Tangente nach links verlängert
    s.line(x0 - 125, z0, x0 - 60, z0, GRAU, 1.2, dash='3,3')
    s.line(x0 - 60 * math.cos(b0), z0 - 60 * math.sin(b0), x0 - 125 * math.cos(b0), z0 - 125 * math.sin(b0), SCHWARZ, 1.2)
    s.arc(x0, z0, 110, 180, 180 - g0, SCHWARZ, 1.5)
    s.text(x0 - 118, z0 - 16, 'β', 18, italic=True, anchor='end')
    # Winkel beta + dbeta am rechten Ufer
    s.line(x1 + 70, z1, x1 + 215, z1, GRAU, 1.2, dash='3,3')
    s.line(x1 + 70 * math.cos(t1), z1 + 70 * math.sin(t1), x1 + 215 * math.cos(t1), z1 + 215 * math.sin(t1), SCHWARZ, 1.2)
    s.arc(x1, z1, 190, 0, -g1, SCHWARZ, 1.5)
    s.text(x1 + 222, z1 + 26, 'β + dβ', 17, italic=True, anchor='start')
    s.text(x1 + 222, z1 + 46, '(dβ &lt; 0)', 14, anchor='start')
    # dw_b zwischen der Höhe des linken und des rechten Achspunktes
    xd = x1 + 120
    s.line(x0 + 4, z0, xd + 10, z0, GRAU, 0.8, dash='3,3')
    s.arrow(xd, (z0 + z1) / 2, xd, z0, GRAU, 1.0, head=7)
    s.arrow(xd, (z0 + z1) / 2, xd, z1, GRAU, 1.0, head=7)
    s.add(f'<text x="{xd + 10}" y="{(z0 + z1) / 2 + 6}" font-family="{FONT}" font-size="17" font-style="italic" '
          f'text-anchor="start">dw<tspan dy="5" font-size="12" font-style="normal">b</tspan>'
          f'<tspan dy="-5"> = β dx</tspan></text>')
    s.dim(xl, xl + L, 290, 'dx', ext_from=bot + 4)
    # Achsen
    s.arrow(30, 320, 90, 320, BLAU, 2)
    s.sym(98, 326, 'x', color=BLAU, anchor='start')
    s.arrow(30, 320, 30, 355, BLAU, 2)
    s.sym(42, 356, 'z, w', color=BLAU, anchor='start')
    s.save('verformungsanteile')


def bild_drehung():
    """Gedrehter Stab: Stabendkräfte in lokalen (links) und globalen Richtungen (rechts)."""
    s = Svg(1140, 400)
    a = math.radians(25)
    ca, sa = math.cos(a), math.sin(a)
    ex, ez = (ca, sa), (-sa, ca)
    L = 300
    for panel in (0, 1):
        dx = panel * 560
        ox, oy = 30 + dx, 45
        s.arrow(ox, oy, ox + 500, oy, BLAU, 2)
        s.sym(ox + 500, oy - 10, 'x', color=BLAU, size=24)
        s.arrow(ox, oy, ox, 385, BLAU, 2)
        s.sym(ox + 12, 385, 'z', color=BLAU, anchor='start', size=24)
        xa, ya = 150 + dx, 130
        xe, ye = xa + L * ca, ya + L * sa
        s.line(xa, ya, xe, ye, SCHWARZ, 5)
        s.sym(xa + 20 * ez[0] - 8, ya + 20 * ez[1] + 10, 'a', size=24)
        s.sym(xe + 20 * ez[0] - 4, ye + 20 * ez[1] + 12, 'e', size=24)
        s.text(ox + 490, 375, 'lokale Richtungen' if panel == 0 else 'globale Richtungen', 20, GRAU,
               anchor='end', weight='bold')
        if panel == 0:
            # Stabwinkel und lokale Achsen
            s.line(xa, ya, xa + 150, ya, SCHWARZ, 1)
            s.arc_arrow(xa, ya, 125, 0, -25, SCHWARZ, 1.5, head=10)
            s.sym(xa + 135, ya + 28, 'α', anchor='start', size=24)
            mx, my = xa + 0.5 * L * ca, ya + 0.5 * L * sa
            s.arrow(mx + 60 * ez[0], my + 60 * ez[1], mx + 60 * ez[0] + 70 * ca, my + 60 * ez[1] + 70 * sa, BLAU, 2)
            s.sym(mx + 60 * ez[0] + 80 * ca + 4, my + 60 * ez[1] + 80 * sa + 8, 'x', 'L', color=BLAU, anchor='start', size=24)
            s.arrow(mx + 60 * ez[0], my + 60 * ez[1], mx + 130 * ez[0], my + 130 * ez[1], BLAU, 2)
            s.sym(mx + 140 * ez[0] - 4, my + 140 * ez[1] + 8, 'z', 'L', color=BLAU, anchor='end', size=24)
            # F in Richtung x_L, V in Richtung z_L (Konvention II, an beiden Enden)
            g = 6
            s.arrow(xa - 90 * ca, ya - 90 * sa, xa - g * ca, ya - g * sa, ROT, 3.5, head=14)
            s.sym(xa - 95 * ca - 6, ya - 95 * sa - 6, 'F', 'a', color=ROT, anchor='end', size=24)
            s.arrow(xa - 75 * ez[0], ya - 75 * ez[1], xa - g * ez[0], ya - g * ez[1], ROT, 3.5, head=14)
            s.sym(xa - 80 * ez[0] + 6, ya - 80 * ez[1] - 2, 'V', 'a', color=ROT, anchor='start', size=24)
            s.arrow(xe + g * ca, ye + g * sa, xe + 90 * ca, ye + 90 * sa, ROT, 3.5, head=14)
            s.sym(xe + 95 * ca + 4, ye + 95 * sa + 6, 'F', 'e', color=ROT, anchor='start', size=24)
            s.arrow(xe - 75 * ez[0], ye - 75 * ez[1], xe - g * ez[0], ye - g * ez[1], ROT, 3.5, head=14)
            s.sym(xe - 80 * ez[0] + 6, ye - 80 * ez[1] - 2, 'V', 'e', color=ROT, anchor='start', size=24)
        else:
            g = 6
            s.arrow(xa - 90, ya, xa - g, ya, ROT, 3.5, head=14)
            s.sym(xa - 92, ya - 10, 'F', 'xa', color=ROT, anchor='end', size=24)
            s.arrow(xa, ya - 80, xa, ya - g, ROT, 3.5, head=14)
            s.sym(xa + 8, ya - 66, 'F', 'za', color=ROT, anchor='start', size=24)
            s.arrow(xe + g, ye, xe + 90, ye, ROT, 3.5, head=14)
            s.sym(xe + 94, ye + 6, 'F', 'xe', color=ROT, anchor='start', size=24)
            s.arrow(xe, ye - 80, xe, ye - g, ROT, 3.5, head=14)
            s.sym(xe - 8, ye - 66, 'F', 'ze', color=ROT, anchor='end', size=24)
    s.save('drehung')


def bild_gedrehtes_lager():
    """Knotensystem eines gedrehten Lagers und Stabrichtung."""
    s = Svg(520, 360)
    ox, oy = 150, 200
    # globales System
    s.arrow(ox, oy, ox + 200, oy, BLAU, 2)
    s.sym(ox + 210, oy + 6, 'x', color=BLAU, anchor='start')
    s.arrow(ox, oy, ox, oy + 140, BLAU, 2)
    s.sym(ox + 12, oy + 148, 'z', color=BLAU, anchor='start')
    # Knotensystem, um ϑ entgegen dem Uhrzeigersinn gedreht
    t = math.radians(35)
    s.arrow(ox, oy, ox + 190 * math.cos(t), oy - 190 * math.sin(t), ROT, 2)
    s.sym(ox + 200 * math.cos(t) + 6, oy - 200 * math.sin(t), "x′", color=ROT, anchor='start')
    s.arrow(ox, oy, ox + 140 * math.sin(t), oy + 140 * math.cos(t), ROT, 2)
    s.sym(ox + 150 * math.sin(t) + 8, oy + 150 * math.cos(t) + 6, "z′", color=ROT, anchor='start')
    s.arc_arrow(ox, oy, 120, 0, 35, SCHWARZ, 1.5, head=10)
    s.sym(ox + 132, oy - 34, 'ϑ', anchor='start')
    # Stab in Richtung x_L, Winkel α im Uhrzeigersinn
    a = math.radians(20)
    s.line(ox, oy, ox + 230 * math.cos(a), oy + 230 * math.sin(a), SCHWARZ, 5)
    s.sym(ox + 240 * math.cos(a) + 4, oy + 240 * math.sin(a) + 16, 'x', 'L', anchor='start')
    s.arc_arrow(ox, oy, 75, 0, -20, SCHWARZ, 1.5, head=9)
    s.sym(ox + 84, oy + 22, 'α', anchor='start')
    s.arc_arrow(ox, oy, 165, 35, -20, GRAU, 1.2, head=10)
    s.text(ox + 172, oy - 44, 'α + ϑ', 15, GRAU, italic=True, anchor='start')
    s.knoten(ox - 32, oy - 26, 'K', '')
    s.save('gedrehtes_lager')


def bild_starres_ende():
    """Kinematik des starren Endes."""
    s = Svg(560, 260)
    kx, ky = 110, 150
    l = 300
    t = math.radians(12)
    # unverformt
    s.line(kx, ky, kx + l, ky, GRAU, 7, dash='10,6')
    # verformt (nur Drehung φ_K gezeigt)
    ax, ay = kx + l * math.cos(t), ky - l * math.sin(t)
    s.line(kx, ky, ax, ay, SCHWARZ, 7)
    s.knoten(kx - 40, ky + 10, 'K', 'a')
    s.circle(kx, ky, 4, fill=SCHWARZ)
    s.circle(ax, ay, 4, fill=SCHWARZ)
    s.sym(ax + 16, ay - 4, 'a', anchor='start')
    s.circle(kx + l, ky, 4, fill=GRAU, stroke=GRAU)
    # Drehwinkel
    s.arc_arrow(kx, ky, 150, 0, 12, SCHWARZ, 1.5, head=9)
    s.sym(kx + 165, ky - 14, 'φ', 'K', anchor='start')
    # Verschiebung
    s.arrow(kx + l + 40, ky, kx + l + 40, ay + 2, SCHWARZ, 1.5, head=8)
    s.line(kx + l + 8, ky, kx + l + 48, ky, GRAU, 0.8)
    s.line(ax + 8, ay, kx + l + 48, ay, GRAU, 0.8)
    s.text(kx + l + 52, (ky + ay) / 2 + 6, 'ℓ<tspan dy="5" font-size="12" font-style="normal">a</tspan><tspan dy="-5"> · φ</tspan><tspan dy="5" font-size="12" font-style="normal">K</tspan>',
           17, italic=True, anchor='start')
    s.dim(kx, kx + l, 215, 'ℓ', 'a', ext_from=ky + 10)
    s.save('starres_ende')


def bild_gelenk_starr():
    """Gelenk am Übergang starres Ende / elastischer Stab."""
    s = Svg(600, 220)
    kx, ky = 90, 150
    l = 200
    t = math.radians(12)
    ax, ay = kx + l * math.cos(t), ky - l * math.sin(t)
    s.line(kx, ky, kx + l + 260, ky, GRAU, 2, dash='10,6')
    s.line(kx, ky, ax, ay, SCHWARZ, 7)
    # elastischer Stab mit eigener Drehung (im Uhrzeigersinn)
    s.path(f'M {ax} {ay} C {ax + 70} {ay - 33}, {ax + 170} {ky + 10}, {kx + l + 260} {ky + 18}', SCHWARZ, 3)
    s.circle(ax, ay, 7)
    s.knoten(kx - 40, ky + 10, 'K', 'a')
    s.circle(kx, ky, 4, fill=SCHWARZ)
    s.arc_arrow(kx, ky, 130, 0, 12, SCHWARZ, 1.5, head=9)
    s.sym(kx + 145, ky - 10, 'φ', 'K', anchor='start')
    # Tangente elastischer Stab
    tx, ty = math.cos(math.radians(25)), -math.sin(math.radians(25))
    s.line(ax, ay, ax + 110 * tx, ay + 110 * ty, SCHWARZ, 1)
    s.line(ax, ay, ax + 110, ay, SCHWARZ, 1)
    s.arc_arrow(ax, ay, 95, 0, 25, SCHWARZ, 1.5, head=9)
    s.sym(ax + 112, ay - 22, 'φ', 'a', anchor='start')
    s.sym(ax + 4, ay + 30, 'a')
    s.text(ax - 14, ay - 14, 'Gelenk', 13, GRAU, anchor='end')
    s.save('gelenk_starr')


def bild_kraefte_starr():
    """Gleichgewicht am starren Ende (Konvention II)."""
    s = Svg(980, 250)
    kx, ax, y = 170, 450, 120
    s.line(kx, y, ax, y, SCHWARZ, 8)
    s.circle(kx, y, 4, fill='white')
    s.circle(ax, y, 4, fill='white')
    s.sym(kx - 6, y + 34, 'K', 'a', anchor='end')
    s.sym(ax + 8, y + 34, 'a', anchor='start')
    # am Knoten: Stabendgrößen des Gesamtelements (lokale Richtung)
    s.arrow(kx - 110, y, kx - 20, y, ROT, 3.5, head=14)
    s.sym(kx - 112, y - 10, 'F', 'K', color=ROT, anchor='end')
    s.arrow(kx - 15, y - 75, kx - 15, y - 8, ROT, 3.5, head=14)
    s.sym(kx - 30, y - 80, 'V', 'K', color=ROT)
    s.arc_arrow(kx - 60, y + 2, 32, 80, 280, ROT, 3.5, head=14)
    s.sym(kx - 100, y - 40, 'M', 'K', color=ROT)
    # am Punkt a: Kräfte des elastischen Stabes auf das starre Ende = − f_a
    s.arrow(ax + 110, y, ax + 20, y, ROT, 3.5, head=14)
    s.sym(ax + 114, y - 10, 'F', 'a', color=ROT, anchor='start')
    s.arrow(ax + 15, y - 8, ax + 15, y - 75, ROT, 3.5, head=14)
    s.sym(ax + 32, y - 80, 'V', 'a', color=ROT)
    s.arc_arrow(ax + 60, y + 2, 32, 100, -100, ROT, 3.5, head=14)
    s.sym(ax + 100, y - 40, 'M', 'a', color=ROT)
    s.dim(kx, ax, 205, 'ℓ', 'a', ext_from=y + 10)
    s.text((kx + ax) / 2, 240, 'starres Ende', 13, GRAU)
    # rechts: Anfang des elastischen Stabes mit den Stabendgrößen f_a (Konvention II)
    bs = ax + 340
    s.line(bs, y, bs + 160, y, SCHWARZ, 4)
    s.line(bs + 160, y - 18, bs + 160, y + 18, GRAU, 1, dash='3,3')
    s.circle(bs, y, 4, fill='white')
    s.sym(bs + 8, y + 34, 'a', anchor='start')
    s.arrow(bs - 110, y, bs - 20, y, ROT, 3.5, head=14)
    s.sym(bs - 112, y - 10, 'F', 'a', color=ROT, anchor='end')
    s.arrow(bs - 15, y - 75, bs - 15, y - 8, ROT, 3.5, head=14)
    s.sym(bs - 30, y - 80, 'V', 'a', color=ROT)
    s.arc_arrow(bs - 60, y + 2, 32, 80, 280, ROT, 3.5, head=14)
    s.sym(bs - 100, y - 40, 'M', 'a', color=ROT)
    s.text(bs + 80, 240, 'elastischer Stab', 13, GRAU)
    s.save('kraefte_starr')


def bild_lastarten():
    """Die fünf Arten der Trapezstreckenlast am schrägen Stab."""
    s = Svg(1030, 250)
    a = math.radians(28)
    titel = ['0: senkrecht auf Stab', '1: global z, Stablänge', '2: global z, Projektion',
             '3: global x, Stablänge', '4: global x, Projektion']
    for i in range(5):
        ox = 25 + i * 196
        xa, ya = ox + 25, 70
        Ls = 140
        xe, ye = xa + Ls * math.cos(a), ya + Ls * math.sin(a)
        s.line(xa, ya, xe, ye, SCHWARZ, 4)
        s.text(ox + 90, 238, titel[i], 13, SCHWARZ)
        n = 6
        for j in range(n + 1):
            t = j / n
            px, py = xa + t * (xe - xa), ya + t * (ye - ya)
            if i == 0:          # senkrecht auf den Stab (in +z_L)
                nx, ny = -math.sin(a), math.cos(a)
                s.arrow(px - 38 * nx, py - 38 * ny, px - 3 * nx, py - 3 * ny, BLAU, 1.4, head=7)
            elif i == 1:        # vertikal, je m Stablänge
                s.arrow(px, py - 42, px, py - 3, BLAU, 1.4, head=7)
            elif i == 3:        # horizontal, je m Stablänge
                s.arrow(px - 42, py, px - 3, py, BLAU, 1.4, head=7)
            elif i == 2:        # vertikal, auf der Grundrissprojektion (horizontales Lastband über dem Stab)
                s.arrow(px, ya - 41, px, ya - 9, BLAU, 1.4, head=7)
            else:               # horizontal, auf der Projektion in z (vertikales Lastband neben dem Stab)
                s.arrow(xa - 44, py, xa - 12, py, BLAU, 1.4, head=7)
        if i == 0:
            nx, ny = -math.sin(a), math.cos(a)
            s.line(xa - 38 * nx, ya - 38 * ny, xe - 38 * nx, ye - 38 * ny, BLAU, 1.2)
        elif i == 1:
            s.line(xa, ya - 42, xe, ye - 42, BLAU, 1.2)
        elif i == 3:
            s.line(xa - 42, ya, xe - 42, ye, BLAU, 1.2)
        elif i == 2:
            s.line(xa, ya - 41, xe, ya - 41, BLAU, 1.2)
            s.line(xa, ya - 9, xe, ya - 9, BLAU, 1.2)     # Rechteck: Strich unter den Pfeilspitzen
        else:
            s.line(xa - 44, ya, xa - 44, ye, BLAU, 1.2)
            s.line(xa - 12, ya, xa - 12, ye, BLAU, 1.2)
        if i == 2:              # Bezugslänge: horizontale Projektion
            s.dim(xa, xe, 200, 'L', 'x', ext_from=ye + 8)
        if i == 4:              # Bezugslänge: vertikale Projektion
            s.line(xa + 4, ya, xe + 26, ya, GRAU, 0.8, dash='2,3')
            s.line(xe + 8, ye, xe + 26, ye, GRAU, 0.8)
            s.arrow(xe + 20, (ya + ye) / 2, xe + 20, ya, GRAU, 1.0, head=8)
            s.arrow(xe + 20, (ya + ye) / 2, xe + 20, ye, GRAU, 1.0, head=8)
            s.sym(xe + 30, (ya + ye) / 2 + 6, 'L', 'z', size=16, anchor='start')
    s.save('lastarten')


def bild_einzellast():
    """Beidseitig eingespannter Stab mit Einzellast und Einzelmoment."""
    s = Svg(620, 230)
    xa, xe, y = 90, 530, 110
    s.line(xa, y, xe, y, SCHWARZ, 4)
    for xx, sgn in ((xa, -1), (xe, 1)):
        s.line(xx, y - 40, xx, y + 40, SCHWARZ, 2)
        for k in range(-40, 41, 10):
            s.line(xx, y + k, xx + sgn * 10, y + k - 8, SCHWARZ, 1)
    xp = 300
    s.arrow(xp, y - 80, xp, y - 4, ROT, 3.5, head=14)
    s.sym(xp - 14, y - 82, 'P', color=ROT, anchor='end')
    s.arc_arrow(xp, y, 34, -60, 200, ROT, 3, head=12)
    s.sym(xp + 40, y - 30, 'M', color=ROT, anchor='start')
    s.dim(xa, xp, 190, 'x', 'P', ext_from=y + 45)
    s.dim(xa, xe, 222, 'L', ext_from=y + 45)
    s.sym(xa - 8, y - 50, 'a', anchor='end')
    s.sym(xe + 8, y - 50, 'e', anchor='start')
    s.save('einzellast')


def bild_bettung():
    """Elastisch gebetteter Stab (Winkler)."""
    s = Svg(600, 210)
    xa, xe, y = 70, 530, 80
    s.line(xa, y, xe, y, SCHWARZ, 5)
    for xx in range(xa + 10, xe, 28):
        s.arrow(xx, y - 48, xx, y - 5, BLAU, 1.3, head=7)
    s.line(xa, y - 48, xe, y - 48, BLAU, 1.2)
    s.sym((xa + xe) / 2, y - 56, 'q', color=BLAU)
    yb = 160
    s.line(xa - 10, yb, xe + 10, yb, SCHWARZ, 2)
    for k in range(xa - 10, xe + 10, 12):
        s.line(k, yb, k - 8, yb + 10, SCHWARZ, 1)
    for xx in range(xa + 15, xe, 40):
        pts = []
        n = 6
        for j in range(n + 1):
            yy = y + 5 + (yb - y - 10) * j / n
            dx = 0 if j in (0, n) else (7 if j % 2 else -7)
            pts.append(f'{xx + dx},{yy:.1f}')
        s.add(f'<polyline points="{" ".join(pts)}" fill="none" stroke="{GRAU}" stroke-width="1.5"/>')
    s.sym(xe + 20, (y + yb) / 2 + 6, 'k', '0', anchor='start')
    s.save('bettung')


def bild_starr_momente():
    """Momentenlinie über starre Enden und elastischen Teil."""
    s = Svg(640, 290)
    xK, xa, xe, xKe, y = 80, 180, 480, 580, 60
    s.line(xK, y, xa, y, SCHWARZ, 8)
    s.line(xe, y, xKe, y, SCHWARZ, 8)
    s.line(xa, y, xe, y, SCHWARZ, 3)
    s.knoten(xK, y - 32, 'K', 'a')
    s.knoten(xKe, y - 32, 'K', 'e')
    s.sym(xa, y - 14, 'a')
    s.sym(xe, y - 14, 'e')
    # Momentenlinie (unten positiv): Stützmomente negativ an den Knoten
    f = lambda m: y + 90 + 1.0 * m
    Ma, Me, A = -20, -10, 40              # Momente am elastischen Stab, Parabelstich
    Lp = xe - xa
    m_el = lambda t: Ma + (Me - Ma) * t + 4 * A * t * (1 - t)
    s0 = ((Me - Ma) + 4 * A) / Lp         # Steigung dM/dx bei a (= Querkraft, stetig)
    s1 = ((Me - Ma) - 4 * A) / Lp         # Steigung bei e
    MK = Ma - s0 * (xa - xK)              # starres Ende: Gerade mit derselben Steigung, kein Knick
    MKe = Me + s1 * (xKe - xe)
    pts = [(xK, f(MK)), (xa, f(Ma))]
    for j in range(1, 20):
        t = j / 20
        pts.append((xa + t * Lp, f(m_el(t))))
    pts += [(xe, f(Me)), (xKe, f(MKe))]
    s.line(xK, y + 90, xKe, y + 90, SCHWARZ, 1)
    d = 'M ' + ' L '.join(f'{px:.1f} {py:.1f}' for px, py in pts)
    s.path(d + f' L {xKe} {y + 90} L {xK} {y + 90} Z', ROT, 2, fill='#f6d5d5')
    for xx in (xK, xa, xe, xKe):
        s.line(xx, y + 6, xx, y + 200, GRAU, 0.8, dash='4,3')
    s.sym(xK - 6, f(MK) + 4, 'M', 'K', size=15, color=ROT, anchor='end')
    s.sym(xa + 6, f(Ma) - 6, 'M(0)', size=15, color=ROT, anchor='start')
    s.sym(xe - 6, f(Me) - 6, 'M(L)', size=15, color=ROT, anchor='end')
    s.text(xK + 50, 280, 'linear', 13, GRAU)
    s.text(xKe - 50, 280, 'linear', 13, GRAU)
    s.text((xa + xe) / 2, 280, 'aus Zustandslinie des elastischen Stabes', 13, GRAU)
    s.save('starr_momente')


def bild_th2_schnitt():
    """Schnittgrößen am verformten Stab: N, T (Richtung unverformte Achse) und N_b, V_b."""
    s = Svg(640, 300)
    cx, cy = 300, 150
    b = math.radians(16)
    # verformte Achse links vom Schnitt
    s.path(f'M 60 {cy - 70} C 150 {cy - 70}, 220 {cy - 30}, {cx} {cy}', SCHWARZ, 4)
    s.line(60, cy, 560, cy, GRAU, 1, dash='6,4')
    s.text(70, cy + 20, 'unverformte Achse', 13, GRAU, anchor='start')
    # Tangente
    tx, ty = math.cos(b), math.sin(b)
    s.line(cx, cy, cx + 110 * tx, cy + 110 * ty, SCHWARZ, 1, dash='3,3')
    # N und T (Richtungen der unverformten Achse)
    s.arrow(cx + 6, cy, cx + 130, cy, ROT, 3.5, head=14)
    s.sym(cx + 138, cy + 6, 'N', color=ROT, anchor='start')
    s.arrow(cx, cy + 6, cx, cy + 110, ROT, 3.5, head=14)
    s.sym(cx - 10, cy + 112, 'T', color=ROT, anchor='end')
    # N_b, V_b (Richtungen der verformten Achse)
    s.arrow(cx + 4 * tx, cy + 4 * ty, cx + 125 * tx, cy + 125 * ty, BLAU, 2.5, head=12)
    s.sym(cx + 135 * tx + 4, cy + 135 * ty + 14, 'N', 'b', color=BLAU, anchor='start')
    s.arrow(cx - 4 * ty, cy + 4 * tx, cx - 100 * ty, cy + 100 * tx, BLAU, 2.5, head=12)
    s.sym(cx - 104 * ty - 14, cy + 104 * tx + 10, 'V', 'b', color=BLAU, anchor='end')
    s.arc(cx, cy, 90, 0, -16, SCHWARZ, 1.2)
    s.sym(cx + 98, cy + 22, 'β', size=16, anchor='start')
    s.circle(cx, cy, 3, fill=SCHWARZ)
    s.save('th2_schnitt')


def bild_imperfektionen():
    """Ersatzimperfektionen: Schiefstellung aus Eigenform und Vorkrümmung eines Stabes."""
    s = Svg(730, 300)
    # links: Rahmen mit Schiefstellung (skalierte Eigenform)
    x1, x2, yo, yu = 70, 250, 60, 250
    for xx in (x1, x2):
        s.line(xx, yu, xx, yo, GRAU, 2, dash='6,4')
    s.line(x1, yo, x2, yo, GRAU, 2, dash='6,4')
    d = 35
    s.path(f'M {x1} {yu} C {x1} {yu - 80}, {x1 + d} {yo + 80}, {x1 + d} {yo}', SCHWARZ, 3)
    s.path(f'M {x2} {yu} C {x2} {yu - 80}, {x2 + d} {yo + 80}, {x2 + d} {yo}', SCHWARZ, 3)
    s.line(x1 + d, yo, x2 + d, yo, SCHWARZ, 3)
    for xx in (x1, x2):
        s.path(f'M {xx - 12} {yu + 14} L {xx} {yu} L {xx + 12} {yu + 14} Z', SCHWARZ, 1.5, fill='white')
    s.arrow(x2 + 10, yo - 22, x2 + d + 2, yo - 22, ROT, 1.5, head=8)
    s.line(x2, yo - 30, x2, yo - 14, ROT, 1)
    s.sym(x2 + d + 8, yo - 16, 'u', 'max', color=ROT, size=16, anchor='start')
    s.text((x1 + x2) / 2 + 15, 290, 'Schiefstellung: skalierte 1. Eigenform', 13, GRAU)
    # rechts: Stab mit Vorkrümmung (Parabel) und Sehnendrehung
    xa, xe, ya = 400, 660, 90
    s.line(xa, ya, xe, ya, GRAU, 1.5, dash='6,4')
    w0a, w0e, v0 = 15, 35, 45
    pts = []
    for j in range(21):
        t = j / 20
        w = w0a + (w0e - w0a) * t + 4 * v0 * t * (1 - t)
        pts.append(f'{xa + t * (xe - xa):.1f} {ya + w:.1f}')
    s.path('M ' + ' L '.join(pts), SCHWARZ, 3)
    s.line(xa, ya + w0a, xe, ya + w0e, GRAU, 1, dash='3,3')
    xm = (xa + xe) / 2
    s.arrow(xm, ya + (w0a + w0e) / 2, xm, ya + (w0a + w0e) / 2 + v0, ROT, 1.5, head=8)
    s.sym(xm + 8, ya + (w0a + w0e) / 2 + v0 / 2 + 8, 'w', '0m', color=ROT, size=16, anchor='start')
    s.arrow(xa, ya, xa, ya + w0a, ROT, 1.5, head=6)
    s.sym(xa - 8, ya + w0a / 2 + 14, 'w', '0a', color=ROT, size=16, anchor='end')
    s.arrow(xe, ya, xe, ya + w0e, ROT, 1.5, head=8)
    s.sym(xe + 8, ya + w0e / 2 + 6, 'w', '0e', color=ROT, size=16, anchor='start')
    s.sym(xa, ya - 10, 'a')
    s.sym(xe, ya - 10, 'e')
    s.text((xa + xe) / 2, 290, 'Stabvorverformung (Parabel)', 13, GRAU)
    s.save('imperfektionen')


def bild_eigenformen():
    """Erste drei Eigenformen des Einfeldträgers."""
    s = Svg(720, 330)
    xa, xe = 80, 540
    for j, y in ((1, 60), (2, 160), (3, 260)):
        s.line(xa, y, xe, y, GRAU, 1.5, dash='6,4')
        pts = []
        for k in range(61):
            t = k / 60
            pts.append(f'{xa + t * (xe - xa):.1f} {y + 32 * math.sin(j * math.pi * t):.1f}')
        s.path('M ' + ' L '.join(pts), ROT, 3)
        for xx in (xa, xe):
            s.path(f'M {xx - 10} {y + 16} L {xx} {y} L {xx + 10} {y + 16} Z', SCHWARZ, 1.5, fill='white')
        s.sym(xa - 20, y + 6, 'φ', str(j), anchor='end')
        s.text(xe + 15, y + 6, f'f{j} = {j * j} · f1' if j > 1 else 'f1', 14, GRAU, anchor='start')
    s.save('eigenformen')


def bild_nur_zug():
    """Fachwerk mit zwei Diagonalen 'nur Zug': gedrückte Diagonale fällt aus."""
    s = Svg(600, 330)
    C, D, A, B = (140, 70), (380, 70), (140, 290), (380, 290)
    for p, q in ((A, C), (B, D), (C, D)):
        s.line(*p, *q, SCHWARZ, 4)
    s.line(*A, *D, SCHWARZ, 4)                       # gezogen
    s.line(*C, *B, GRAU, 2.5, dash='8,6')            # ausgefallen
    for p in (C, D, A, B):
        s.circle(*p, 5)
    for p in (A, B):
        s.path(f'M {p[0] - 14} {p[1] + 24} L {p[0]} {p[1] + 5} L {p[0] + 14} {p[1] + 24} Z', SCHWARZ, 1.5, fill='white')
    s.arrow(C[0] - 110, C[1], C[0] - 8, C[1], ROT, 3.5, head=14)
    s.text(C[0] - 112, C[1] - 12, 'H = 100 kN', 15, ROT, anchor='start')
    # Beschriftung der Diagonalen parallel zum Stab, leicht oberhalb
    for p, q, t, txt, col in ((A, D, 0.27, 'N = +141,4 kN', SCHWARZ), (C, B, 0.72, 'N = 0 (ausgefallen)', GRAU)):
        a = math.atan2(q[1] - p[1], q[0] - p[0])
        x = p[0] + t * (q[0] - p[0]) + 9 * math.sin(a)
        y = p[1] + t * (q[1] - p[1]) - 9 * math.cos(a)
        s.text(x, y, txt, 13, col, halo=True, rotate=math.degrees(a))
    s.text((C[0] + D[0]) / 2, C[1] - 14, 'N = −100 kN', 14, SCHWARZ)
    s.text(D[0] + 14, (D[1] + B[1]) / 2, 'N = −100 kN', 14, SCHWARZ, anchor='start')
    s.text(C[0] - 14, (C[1] + A[1]) / 2, 'N = 0', 14, SCHWARZ, anchor='end')
    s.dim(A[0], B[0], 322, '4 m', '')
    s.save('nur_zug')


def bild_inzidenz():
    """Einbau der Elementsteifigkeitsmatrix eines Fachwerkstabes über den Inzidenzvektor lm."""
    s = Svg(900, 440)
    HELL = '#eef2f8'
    # ------------------------------------------------ Stab mit Stabenden und Knoten
    A, E = (120, 290), (280, 130)
    s.line(*A, *E, BLAU, 7, cap='round')
    # Stabendverschiebungen (blau) am Stab
    s.arrow(A[0], A[1], A[0] + 50, A[1], BLAU, 2)
    s.sym(A[0] + 56, A[1] + 6, 'U', 'a', 16, BLAU, anchor='start')
    s.arrow(A[0], A[1], A[0], A[1] + 48, BLAU, 2)
    s.sym(A[0] - 8, A[1] + 44, 'W', 'a', 16, BLAU, anchor='end')
    s.arrow(E[0], E[1], E[0] + 50, E[1], BLAU, 2)
    s.sym(E[0] + 2, E[1] - 12, 'U', 'e', 16, BLAU, anchor='middle')
    s.arrow(E[0], E[1], E[0], E[1] + 48, BLAU, 2)
    s.sym(E[0] - 8, E[1] + 44, 'W', 'e', 16, BLAU, anchor='end')

    # Knoten daneben (rot: Knotenverschiebungen = Gleichungsnummern)
    def knoten_box(x, y):
        s.add(f'<rect x="{x - 9}" y="{y - 9}" width="18" height="18" fill="{GRAU}" stroke="{BLAU}" stroke-width="1.5"/>')
    ka = (A[0], A[1] + 95)
    knoten_box(*ka)
    s.arrow(ka[0] + 12, ka[1], ka[0] + 62, ka[1], ROT, 2)
    s.text(ka[0] + 68, ka[1] + 6, 'Δ<tspan dy="5" font-size="12">6</tspan>', 16, ROT, anchor='start')
    s.arrow(ka[0], ka[1] + 12, ka[0], ka[1] + 40, ROT, 2)
    s.text(ka[0] - 10, ka[1] + 40, 'Δ<tspan dy="5" font-size="12">7</tspan>', 16, ROT, anchor='end')
    s.text(ka[0] - 16, ka[1] + 5, 'Knoten frei', 12, GRAU, anchor='end')
    ke = (355, 130)
    knoten_box(*ke)
    s.path(f'M {ke[0] - 9} {ke[1] + 22} L {ke[0]} {ke[1] + 10} L {ke[0] + 9} {ke[1] + 22} Z', SCHWARZ, 1.2)
    s.line(ke[0] - 12, ke[1] + 26, ke[0] + 12, ke[1] + 26, SCHWARZ, 1.2)
    s.arrow(ke[0] + 12, ke[1], ke[0] + 60, ke[1], ROT, 2)
    s.text(ke[0] + 66, ke[1] + 6, 'Δ<tspan dy="5" font-size="12">9</tspan>', 16, ROT, anchor='start')
    s.text(ke[0], ke[1] + 44, 'vertikal gehalten', 12, GRAU)
    s.text(40, 40, 'lm = [ 6, 7, 9, 0 ]', 17, SCHWARZ, anchor='start')
    s.text(40, 62, '(0: gehalten)', 12, GRAU, anchor='start')

    # ------------------------------------------------ Tabelle
    x0, y0 = 480, 62
    cw, ch = 76, 44             # Zellen
    wl, wn = 56, 44             # Spalte Kraft, Spalte lm
    namen = [('U', 'a'), ('W', 'a'), ('U', 'e'), ('W', 'e')]
    kraefte = [('F', 'xa'), ('F', 'za'), ('F', 'xe'), ('F', 'ze')]
    lm = [6, 7, 9, 0]
    xc = x0 + wl + wn           # erste Zellspalte
    yc = y0 + 2 * ch            # erste Zellzeile

    def rect(x, y, w, h, fill):
        s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="white" stroke-width="2"/>')
    # Kopf: Stabendverschiebungen und lm
    for j in range(4):
        rect(xc + j * cw, y0, cw, ch, HELL)
        s.sym(xc + j * cw + cw / 2, y0 + ch / 2 + 6, *namen[j], 17, BLAU)
        rect(xc + j * cw, y0 + ch, cw, ch, KNOTEN)
        s.text(xc + j * cw + cw / 2, y0 + ch + ch / 2 + 7, str(lm[j]), 19, ROT if lm[j] else GRAU)
    s.text(xc - 6, y0 + ch + ch / 2 + 6, 'lm', 15, SCHWARZ, anchor='end', italic=True)
    for k in range(4):
        s.text(xc + k * cw + cw / 2, y0 - 8, f'j = {k + 1}', 12, GRAU)
        s.text(x0 - 6, yc + k * ch + ch / 2 + 5, f'i = {k + 1}', 12, GRAU, anchor='end')
    # Zeilen: Stabendkräfte und lm
    for i in range(4):
        y = yc + i * ch
        rect(x0, y, wl, ch, HELL)
        s.sym(x0 + wl / 2, y + ch / 2 + 6, *kraefte[i], 17, SCHWARZ)
        rect(x0 + wl, y, wn, ch, KNOTEN)
        s.text(x0 + wl + wn / 2, y + ch / 2 + 7, str(lm[i]), 19, ROT if lm[i] else GRAU)
        for j in range(4):
            aktiv = lm[i] > 0 and lm[j] > 0
            rect(xc + j * cw, y, cw, ch, HELL)
            s.text(xc + j * cw + cw / 2, y + ch / 2 + 7, f'{lm[i]},{lm[j]}', 18,
                   SCHWARZ if aktiv else '#b0b0b0', weight='bold' if aktiv else 'normal')
    # Rahmen um die Elementmatrix
    s.add(f'<rect x="{xc}" y="{yc}" width="{4 * cw}" height="{4 * ch}" fill="none" stroke="{SCHWARZ}" stroke-width="1.5"/>')
    # Hinweise: Zeile = Gleichgewicht, Spalte = Verträglichkeit
    yb = yc + 4 * ch + 30
    s.text(x0, yb, 'Zeile i → Gleichung lm[i]: Gleichgewicht', 14, SCHWARZ, anchor='start')
    s.text(x0, yb + 22, 'Spalte j → Unbekannte lm[j]: Verträglichkeit', 14, SCHWARZ, anchor='start')
    s.text(x0, yb + 44, 'K<tspan dy="4" font-size="10">e</tspan><tspan dy="-4">(i, j) wird zu K(lm[i], lm[j]) addiert</tspan>', 14, SCHWARZ, anchor='start')
    s.save('inzidenz')

GRUEN = '#00a050'


def bild_laengsstab():
    """Längsstab mit Streckenlast n: Stabendkräfte, Stabendverschiebungen und Element dx."""
    s = Svg(760, 360)
    y = 100
    xa, xe = 190, 530
    s.line(xa, y, xe, y, SCHWARZ, 6)
    s.sym(xa - 6, y + 32, 'a', size=17)
    s.sym(xe + 6, y + 32, 'e', size=17)
    # Streckenlast n (blau) über dem Stab
    for k in range(5):
        x1 = xa + 15 + k * 66
        s.arrow(x1, y - 16, x1 + 46, y - 16, BLAU, 1.6, head=8)
    s.sym((xa + xe) / 2, y - 26, 'n', color=BLAU)
    # Stabendkräfte (rot), beide positiv in x-Richtung
    s.arrow(xa - 120, y, xa - 14, y, ROT, 4, head=16)
    s.sym(xa - 110, y - 14, 'F', 'a', color=ROT)
    s.arrow(xe + 14, y, xe + 120, y, ROT, 4, head=16)
    s.sym(xe + 100, y - 14, 'F', 'e', color=ROT)
    # Stabendverschiebungen (schwarz)
    s.line(xa, y - 62, xa, y - 44, SCHWARZ, 1)
    s.arrow(xa, y - 53, xa + 42, y - 53, SCHWARZ, 1.5, head=9)
    s.sym(xa + 52, y - 47, 'u', 'a', anchor='start')
    s.line(xe, y - 62, xe, y - 44, SCHWARZ, 1)
    s.arrow(xe, y - 53, xe + 42, y - 53, SCHWARZ, 1.5, head=9)
    s.sym(xe + 52, y - 47, 'u', 'e', anchor='start')
    s.dim(xa, xe, y + 52, 'L', ext_from=y + 8)
    s.arrow(640, y + 52, 710, y + 52, BLAU, 2)
    s.sym(718, y + 58, 'x', anchor='start', color=BLAU)
    # Element dx
    yd = 270
    xl, xr = 330, 410
    s.add(f'<rect x="{xl}" y="{yd - 24}" width="{xr - xl}" height="48" fill="#dfe6f2" stroke="{BLAU}" stroke-width="1.5"/>')
    s.arrow(xl - 6, yd, xl - 120, yd, ROT, 3.5, head=14)
    s.sym(xl - 135, yd + 6, 'N', anchor='end', color=ROT)
    s.arrow(xr + 6, yd, xr + 120, yd, ROT, 3.5, head=14)
    s.text(xr + 132, yd + 6, '<tspan font-style="italic">N</tspan> + d<tspan font-style="italic">N</tspan>', 18, ROT, anchor='start')
    s.arrow(xl + 12, yd - 36, xr - 12, yd - 36, BLAU, 1.6, head=8)
    s.text((xl + xr) / 2, yd - 46, '<tspan font-style="italic">n</tspan> · d<tspan font-style="italic">x</tspan>', 17, BLAU)
    s.dim(xl, xr, yd + 52, 'dx', ext_from=yd + 26)
    s.save('laengsstab')


def bild_transformation_punkt():
    """Verschiebung eines Stabendes: globale Komponenten U, W und lokale Komponenten u, w."""
    s = Svg(760, 470)
    a = math.radians(22)
    ca, sa = math.cos(a), math.sin(a)
    ex, ez = (ca, sa), (-sa, ca)                     # Richtungen x_L und z_L (Bildschirm, z nach unten)
    ox, oy = 40, 40
    s.arrow(ox, oy, 730, oy, BLAU, 2)
    s.sym(722, oy - 10, 'x', color=BLAU)
    s.arrow(ox, oy, ox, 455, BLAU, 2)
    s.sym(ox + 14, 455, 'z', color=BLAU, anchor='start')
    A = (330, 160)
    U, W = 170, 190
    C = (A[0] + U, A[1])
    B = (C[0], C[1] + W)
    u = ca * U + sa * W
    w = -sa * U + ca * W
    P = (A[0] + u * ex[0], A[1] + u * ex[1])
    # Stab (unverformt) bis zum Stabende A
    S0 = (A[0] - 260 * ca, A[1] - 260 * sa)
    s.line(*S0, *A, BLAU, 6, cap='round')
    s.text(S0[0] + 190 * ca + 12 * ez[0], S0[1] + 190 * sa + 12 * ez[1] + 10, 'Stab unverformt', 13, BLAU,
           rotate=math.degrees(a))
    s.line(*S0, S0[0] + 120, S0[1], SCHWARZ, 1)
    s.arc_arrow(*S0, 100, 0, -22, SCHWARZ, 1.3, head=8)
    s.sym(S0[0] + 112, S0[1] + 26, 'α', anchor='start')
    s.text(A[0] - 6, A[1] - 12, 'A', 15, SCHWARZ, anchor='end')
    s.text(B[0] - 10, B[1] + 18, 'B', 15, SCHWARZ, anchor='end')
    # lokale Achse x_L verlängert (dünn)
    s.line(*A, A[0] + (u + 90) * ex[0], A[1] + (u + 90) * ex[1], BLAU, 0.8, dash='5,4')
    s.arrow(A[0] + (u + 90) * ex[0], A[1] + (u + 90) * ex[1], A[0] + (u + 130) * ex[0], A[1] + (u + 130) * ex[1], BLAU, 1.5, head=9)
    s.sym(A[0] + (u + 140) * ex[0] + 4, A[1] + (u + 140) * ex[1] + 6, 'x', 'L', color=BLAU, anchor='start')
    zl0 = (S0[0] + 40 * ca, S0[1] + 40 * sa)
    s.arrow(*zl0, zl0[0] + 90 * ez[0], zl0[1] + 90 * ez[1], BLAU, 1.5, head=9)
    s.sym(zl0[0] + 100 * ez[0] - 6, zl0[1] + 100 * ez[1] + 8, 'z', 'L', color=BLAU, anchor='end')
    # Projektionen (Hilfslinien)
    Q = (A[0] + ca * U * ex[0], A[1] + ca * U * ex[1])        # Fußpunkt von C auf x_L
    R = (A[0] - sa * U * ez[0], A[1] - sa * U * ez[1])        # Fußpunkt von C auf z_L durch A
    S = (A[0] + w * ez[0], A[1] + w * ez[1])                  # Fußpunkt von B auf z_L durch A
    s.line(*C, *Q, GRAU, 1, dash='3,3')
    s.line(*C, *R, GRAU, 1, dash='3,3')
    s.line(*B, *S, GRAU, 1, dash='3,3')
    # globale Komponenten (grün)
    s.arrow(*A, *C, GRUEN, 3, head=13)
    s.sym((A[0] + C[0]) / 2, A[1] - 12, 'U', color=GRUEN)
    s.arrow(*C, *B, GRUEN, 3, head=13)
    s.sym(C[0] - 12, C[1] + 0.8 * W, 'W', color=GRUEN, anchor='end')
    # lokale Komponenten (rot)
    s.arrow(*A, *P, ROT, 3, head=13)
    s.sym(P[0] + 10, P[1] - 8, 'u', color=ROT, anchor='start')
    s.arrow(*P, *B, ROT, 3, head=13)
    s.sym((P[0] + B[0]) / 2 + 14, (P[1] + B[1]) / 2 + 4, 'w', color=ROT, anchor='start')
    # Anteile auf den lokalen Achsen
    off = 8
    s.text(A[0] + ca * U / 2 * ex[0] - off * ez[0] + 30, A[1] + ca * U / 2 * ex[1] + 26, 'cos α · U', 13, SCHWARZ, rotate=math.degrees(a))
    mq = (Q[0] + sa * W / 2 * ex[0] - 12 * ez[0], Q[1] + sa * W / 2 * ex[1] - 12 * ez[1])
    s.text(*mq, 'sin α · W', 13, SCHWARZ, rotate=math.degrees(a), halo=True)
    s.line(*A, *R, SCHWARZ, 1.2)
    s.line(*R, *S, SCHWARZ, 1.2)
    for X in (Q, P):
        s.line(X[0] - 6 * ez[0], X[1] - 6 * ez[1], X[0] + 6 * ez[0], X[1] + 6 * ez[1], SCHWARZ, 1.2)
    s.text(R[0] - 10, R[1] + 4, 'sin α · U', 13, SCHWARZ, anchor='end')
    s.text((R[0] + S[0]) / 2 - 12, (R[1] + S[1]) / 2 + 30, 'cos α · W', 13, SCHWARZ, anchor='end')
    # Formeln
    s.text(60, 400, '<tspan fill="#c00000" font-style="italic">u</tspan> = cos α · <tspan fill="#00a050" font-style="italic">U</tspan> + sin α · <tspan fill="#00a050" font-style="italic">W</tspan>', 17, SCHWARZ, anchor='start')
    s.text(60, 430, '<tspan fill="#c00000" font-style="italic">w</tspan> = −sin α · <tspan fill="#00a050" font-style="italic">U</tspan> + cos α · <tspan fill="#00a050" font-style="italic">W</tspan>', 17, SCHWARZ, anchor='start')
    s.save('transformation_punkt')


def fmt(txt, size):
    """Kurzschreibweise für Indizes: 'σ_v' -> σ mit tiefgestelltem v; '<' wird maskiert."""
    txt = txt.replace('<', '&lt;')
    k = 0.7 * size
    d = 0.25 * size
    return re.sub(r'(\S)_(\w+)', lambda m: f'{m.group(1)}<tspan dy="{d:.0f}" font-size="{k:.0f}">{m.group(2)}</tspan>'
                  f'<tspan dy="-{d:.0f}"> </tspan>', txt)


def bild_vorspannung_zustaende():
    """Drei Zustände eines vorgespannten Stabes: spannungslos, vorgedehnt angeschlossen, im System."""
    s = Svg(820, 330)
    L0 = 300
    x0 = 200
    zeilen = [
        (60, 0, 0, '1  spannungslos', 'σ = 0', GRAU),
        (160, 70, 0, '2  vorgedehnt und angeschlossen', 'σ = σ_V,  ε_t = 0', SCHWARZ),
        (260, 70, -28, '3  im System', 'ε_t < 0,  σ < σ_V', SCHWARZ),
    ]
    for y, dv, dt, titel, txt, col in zeilen:
        s.text(20, y - 30, titel, 14, SCHWARZ, anchor='start', weight='bold')
        xe = x0 + L0 + dv + dt
        s.line(x0, y, xe, y, BLAU if dv else GRAU, 6)
        if dv:
            for xk in (x0, xe):
                s.add(f'<rect x="{xk - 9}" y="{y - 9}" width="18" height="18" fill="{GRAU}" stroke="{BLAU}" stroke-width="1.5"/>')
            s.arrow(x0 - 12, y, x0 - 70, y, ROT, 3, head=12)
            s.arrow(xe + 12, y, xe + 70, y, ROT, 3, head=12)
        s.text(xe + 88 if dv else xe + 20, y + 6, fmt(txt, 15), 15, col, anchor='start')
    s.text(620, 186, '(Berechnungsbeginn)', 13, GRAU, anchor='start')
    # Hilfslinien für die Längen
    s.line(x0, 45, x0, 285, GRAU, 0.8, dash='4,3')
    s.line(x0 + L0, 45, x0 + L0, 185, GRAU, 0.8, dash='4,3')
    s.line(x0 + L0 + 70, 145, x0 + L0 + 70, 285, GRAU, 0.8, dash='4,3')
    s.arrow(x0 + L0 + 35, 128, x0 + L0, 128, GRAU, 1, head=7)
    s.arrow(x0 + L0 + 35, 128, x0 + L0 + 70, 128, GRAU, 1, head=7)
    s.text(x0 + L0 + 35, 120, fmt('ε_V · L', 13), 13, GRAU)
    s.arrow(x0 + L0 + 56, 232, x0 + L0 + 42, 232, GRAU, 1, head=7)
    s.arrow(x0 + L0 + 56, 232, x0 + L0 + 70, 232, GRAU, 1, head=7)
    s.text(x0 + L0 + 82, 226, fmt('|ε_t| · L', 13), 13, GRAU, anchor='start')
    s.save('vorspannung_zustaende')


def bild_sigma_epsilon():
    """Werkstoffgesetz mit Vorspannung: verschobenes Achsenkreuz im Punkt (ε_v, σ_v)."""
    s = Svg(720, 440)
    ox, oy = 110, 370
    sk = 0.62                                   # Steigung der Geraden im Bild
    s.arrow(ox - 20, oy, 680, oy, SCHWARZ, 1.5)
    s.arrow(ox, oy + 20, ox, 40, SCHWARZ, 1.5)
    s.text(ox - 8, 34, 'σ', 18, SCHWARZ, anchor='end', italic=True)
    s.text(675, oy + 32, fmt('ε_g = ε_V + ε_t − ε_0', 16), 16, SCHWARZ, anchor='end', italic=True)
    # Werkstoffgerade
    x2 = 600
    s.line(ox, oy, x2, oy - sk * (x2 - ox), ROT, 3)
    s.arc(ox, oy, 60, 0, math.degrees(math.atan(sk)), SCHWARZ, 1)
    s.text(ox + 72, oy - 16, 'E', 15, SCHWARZ, italic=True, anchor='start')
    s.text(x2 - 30, oy - sk * (x2 - ox) - 18, fmt('σ = σ_V + E · (ε_t − ε_0)', 15), 15, ROT, anchor='end', italic=True)
    # Punkt 2: Berechnungsbeginn
    xv = 330
    yv = oy - sk * (xv - ox)
    s.line(xv, oy - 6, xv, oy + 6, SCHWARZ, 1.5)
    s.text(xv, oy + 26, fmt('ε_V', 16), 16, SCHWARZ, italic=True)
    s.line(ox - 6, yv, ox + 6, yv, SCHWARZ, 1.5)
    s.text(ox - 12, yv + 6, fmt('σ_V', 16), 16, SCHWARZ, anchor='end', italic=True)
    s.line(ox, yv, xv, yv, GRAU, 0.8, dash='4,3')
    # verschobenes Achsenkreuz
    s.arrow(xv - 130, yv, 680, yv, BLAU, 1.5)
    s.arrow(xv, yv + 100, xv, 50, BLAU, 1.5)
    s.text(xv + 10, 60, fmt('σ − σ_V', 16), 16, BLAU, anchor='start', italic=True)
    s.text(675, yv - 12, fmt('ε_t − ε_0', 16), 16, BLAU, anchor='end', italic=True)
    s.circle(xv, yv, 6, fill=SCHWARZ, stroke=SCHWARZ)
    s.text(xv + 14, yv + 26, fmt('2: Berechnungsbeginn, ε_t = 0', 13), 13, SCHWARZ, anchor='start')
    # Punkt 3: im System
    x3 = 255
    y3 = oy - sk * (x3 - ox)
    s.circle(x3, y3, 6, fill='white', stroke=SCHWARZ, width=2)
    s.text(x3 - 14, y3 - 18, fmt('3: im System, ε_t − ε_0 < 0', 13), 13, SCHWARZ, anchor='end', halo=True)
    s.circle(ox, oy, 6, fill='white', stroke=SCHWARZ, width=2)
    s.text(ox + 16, oy + 24, '1: spannungslos', 13, SCHWARZ, anchor='start')
    s.save('sigma_epsilon')

# ======================================================================================
# Kapitel 15: Federn und Federgelenke
def achsen(s, ox, oy, xl, xr, yo, yu, xt='s', yt='F'):
    """Achsenkreuz mit Ursprung (ox, oy), Ausdehnung links/rechts/oben/unten in Pixeln."""
    s.arrow(ox - xl, oy, ox + xr, oy, SCHWARZ, 1.3, head=9)
    s.arrow(ox, oy + yu, ox, oy - yo, SCHWARZ, 1.3, head=9)
    s.text(ox + xr - 2, oy + 24, xt, 17, SCHWARZ, anchor='end', italic=True)
    s.text(ox - 10, oy - yo + 8, yt, 17, SCHWARZ, anchor='end', italic=True)


def polyline(s, pts, color=SCHWARZ, width=2.5, dash=None):
    s.path('M ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in pts), color, width, dash=dash)


def bild_federgelenk():
    """Momentenfeder am Übergang starres Ende / elastischer Stab."""
    s = Svg(640, 250)
    kx, ky = 90, 160
    l = 200
    t = math.radians(12)
    ax, ay = kx + l * math.cos(t), ky - l * math.sin(t)
    s.line(kx, ky, kx + l + 290, ky, GRAU, 2, dash='10,6')
    s.line(kx, ky, ax, ay, SCHWARZ, 7)
    s.path(f'M {ax} {ay} C {ax + 70} {ay - 40}, {ax + 170} {ky + 0}, {kx + l + 290} {ky + 10}', SCHWARZ, 3)
    # Drehfeder als Spirale um a
    pts = []
    for k in range(121):
        u = k / 120
        r = 4 + 16 * u
        w = math.radians(30) + u * 4 * math.pi
        pts.append((ax + r * math.cos(w), ay - r * math.sin(w)))
    polyline(s, pts, ROT, 1.8)
    s.circle(ax, ay, 4, fill=SCHWARZ, stroke=SCHWARZ)
    s.knoten(kx - 40, ky + 10, 'K', 'a')
    s.circle(kx, ky, 4, fill=SCHWARZ)
    s.arc_arrow(kx, ky, 130, 0, 12, SCHWARZ, 1.5, head=9)
    s.sym(kx + 145, ky - 10, 'φ', 'K', anchor='start')
    tx, ty = math.cos(math.radians(30)), -math.sin(math.radians(30))
    s.line(ax, ay, ax + 120 * tx, ay + 120 * ty, SCHWARZ, 1)
    s.line(ax, ay, ax + 125, ay, SCHWARZ, 1)
    s.arc_arrow(ax, ay, 105, 0, 30, SCHWARZ, 1.5, head=9)
    s.text(ax + 122, ay - 30, 'φ<tspan dy="5" font-size="12" font-style="normal">a</tspan><tspan dy="-5"> = Δ</tspan>'
           '<tspan dy="5" font-size="12" font-style="normal">G</tspan>', 17, italic=True, anchor='start')
    s.sym(ax - 6, ay + 36, 'a')
    s.text(ax - 26, ay - 20, 'Feder', 14, ROT, anchor='end')
    s.text(330, 232, 'Federverformung  s = Δ<tspan dy="5" font-size="12">G</tspan><tspan dy="-5"> − φ</tspan>'
           '<tspan dy="5" font-size="12">K</tspan>', 16, SCHWARZ, italic=True)
    s.save('federgelenk')


def bild_kennlinien():
    """Elastisch-plastische und polygonale Kennlinie."""
    s = Svg(960, 380)
    # (a) elastisch-plastisch, unsymmetrisch
    ox, oy, k = 230, 200, 70
    achsen(s, ox, oy, 200, 220, 150, 150)
    Fp, Fm, c = 1.4, -1.0, 1.0
    P = lambda x, y: (ox + k * x, oy - k * y)
    polyline(s, [P(-2.6, Fm), P(Fm / c, Fm), P(0, 0), P(Fp / c, Fp), P(2.9, Fp)], ROT, 3)
    sp = 2.4
    polyline(s, [P(sp, Fp), P(sp - Fp / c, 0)], BLAU, 2.2, dash='7,5')
    polyline(s, [P(sp - Fp / c, 0), P(sp - Fp / c - 0.6, -0.6)], BLAU, 1.2, dash='3,4')
    s.line(*P(0, Fp), *P(Fp / c, Fp), GRAU, 0.8, dash='4,3')
    s.line(*P(0, Fm), *P(Fm / c, Fm), GRAU, 0.8, dash='4,3')
    s.text(ox - 8, P(0, Fp)[1] + 6, fmt('F_y+', 16), 16, SCHWARZ, anchor='end', italic=True)
    s.text(ox + 8, P(0, Fm)[1] + 22, fmt('F_y−', 16), 16, SCHWARZ, anchor='start', italic=True)
    s.text(*P(0.45, 0.75), 'c', 16, SCHWARZ, anchor='end', italic=True)
    x0 = P(sp - Fp / c, 0)
    s.line(ox, oy + 30, ox, oy + 36, SCHWARZ, 0)
    s.arrow(ox + (x0[0] - ox) / 2, oy + 30, ox, oy + 30, BLAU, 1, head=7)
    s.arrow(ox + (x0[0] - ox) / 2, oy + 30, x0[0], oy + 30, BLAU, 1, head=7)
    s.line(x0[0], oy, x0[0], oy + 38, BLAU, 0.8)
    s.text(ox + (x0[0] - ox) / 2, oy + 52, fmt('s_pl', 15), 15, BLAU, italic=True)
    s.text(P(sp, Fp)[0] + 6, P(sp, Fp)[1] + 50, 'Entlastung', 13, BLAU, anchor='start')
    s.text(20, 30, 'a)  elastisch-plastisch', 15, SCHWARZ, anchor='start', weight='bold')
    # (b) Polygon mit Spiel, fallendem Ast und Verhalten nach dem letzten Punkt
    ox, oy, k = 660, 205, 46
    achsen(s, ox, oy, 180, 250, 165, 150)
    pts = [(0, 0), (0.6, 0), (1.5, 1.8), (2.6, 2.4), (3.4, 1.7)]
    P = lambda x, y: (ox + k * x, oy - k * y)
    polyline(s, [P(*p) for p in pts], ROT, 3)
    polyline(s, [P(-x, -y) for x, y in pts], GRAU, 2, dash='7,5')
    for p in pts[1:]:
        s.circle(*P(*p), 4, fill=ROT, stroke=ROT)
    e = pts[-1]
    s.line(*P(*e), *P(e[0] + 0.9, e[1]), SCHWARZ, 1.3, dash='6,4')
    m = (pts[-1][1] - pts[-2][1]) / (pts[-1][0] - pts[-2][0])
    s.line(*P(*e), *P(e[0] + 0.9, e[1] + m * 0.9), SCHWARZ, 1.3, dash='6,4')
    s.line(*P(e[0], 0), *P(e[0] + 0.9, 0), SCHWARZ, 2.5)
    s.line(*P(*e), *P(e[0], 0), SCHWARZ, 1.0, dash='2,3')
    s.text(*P(e[0] + 0.95, e[1] - 0.05), 'konstant', 12, SCHWARZ, anchor='start')
    s.text(*P(e[0] + 0.95, e[1] + m * 0.9 - 0.1), 'verlängern', 12, SCHWARZ, anchor='start')
    s.text(*P(e[0] + 0.95, 0.12), 'Versagen', 12, SCHWARZ, anchor='start')
    s.text(*P(0.3, -0.35), 'Spiel', 12, GRAU)
    s.text(*P(2.95, 2.45), 'fallender Ast', 12, SCHWARZ, anchor='start')
    s.text(*P(-1.2, -2.6), 'gespiegelt', 12, GRAU, anchor='end')
    s.text(470, 30, 'b)  Polygon', 15, SCHWARZ, anchor='start', weight='bold')
    s.save('kennlinien')


def rueckgrat(x, c=1.0, sy=1.0, k2=0.08):
    """bilineare, symmetrische Erstbelastungskurve"""
    a = abs(x)
    f = c * a if a <= sy else c * sy + k2 * c * (a - sy)
    return math.copysign(f, x)


def masing_pfad(umkehr):
    """Masing-Regel für wachsende Amplituden: Ast F = F_r + 2 F_R((s - s_r)/2), danach Rückgrat."""
    out = []
    s_alt, f_alt = 0.0, 0.0
    smax, smin = 0.0, 0.0
    ast = None
    for ziel in umkehr:
        n = 200
        for i in range(1, n + 1):
            x = s_alt + (ziel - s_alt) * i / n
            if ast is None or x > smax or x < smin:
                f = rueckgrat(x)
            else:
                f = ast[1] + 2.0 * rueckgrat((x - ast[0]) / 2.0)
            out.append((x, f))
        smax, smin = max(smax, ziel), min(smin, ziel)
        smax, smin = max(smax, -smin), min(smin, -smax)     # Spiegelpunkt (symmetrisches Rückgrat)
        ast = (ziel, out[-1][1])
        s_alt = ziel
    return out


def takeda_pfad(umkehr, alpha=0.4, sy=1.0, k0=1.0):
    """vereinfachtes Takeda-Modell für wachsende Amplituden."""
    out = [(0.0, 0.0)]
    smax = {1: sy, -1: -sy}
    s_alt = 0.0
    for nr, ziel in enumerate(umkehr):
        d = 1 if ziel > s_alt else -1
        if nr == 0:
            out += [(ziel * i / 100, rueckgrat(ziel * i / 100)) for i in range(1, 101)]
        else:
            sr, fr = out[-1]
            ku = k0 * (sy / abs(sr)) ** alpha
            s0 = sr - fr / ku                      # Entlastung bis F = 0
            out.append((s0, 0.0))
            ps = smax[d]
            out.append((ps, rueckgrat(ps)))       # zum größten Rückgratpunkt der Gegenseite
            out += [(ps + (ziel - ps) * i / 100, rueckgrat(ps + (ziel - ps) * i / 100)) for i in range(1, 101)]
        smax[d] = ziel
        s_alt = ziel
    return out


def bild_hysterese():
    """Hysterese nach Masing und Takeda für dieselbe Verformungsgeschichte."""
    s = Svg(940, 360)
    umkehr = [2.5, -3.0, 3.6]
    for nr, (titel, pfad, ox) in enumerate((('a)  Masing', masing_pfad(umkehr), 240),
                                           ('b)  Takeda (α = 0,4)', takeda_pfad(umkehr), 710))):
        oy, kx, ky = 185, 52, 100
        achsen(s, ox, oy, 215, 220, 150, 150)
        P = lambda x, y: (ox + kx * x, oy - ky * y)
        polyline(s, [P(x, rueckgrat(x)) for x in [i / 50 for i in range(-200, 201)]], GRAU, 1.2, dash='6,4')
        polyline(s, [P(x, y) for x, y in pfad], ROT, 2.5)
        s.text(ox - 220, 30, titel, 15, SCHWARZ, anchor='start', weight='bold')
    s.text(470, 352, 'grau gestrichelt: Erstbelastungskurve (Rückgrat)', 13, GRAU)
    s.save('hysterese')


def bild_fliessgelenke():
    """Beidseitig eingespannter Träger unter Gleichstreckenlast: Momente und Last-Verformungs-Kurve."""
    s = Svg(940, 330)
    xa, xe, y = 60, 440, 90
    s.line(xa, y, xe, y, SCHWARZ, 4)
    for xx, sg in ((xa, -1), (xe, 1)):
        s.line(xx, y - 28, xx, y + 28, SCHWARZ, 2)
        for k in range(6):
            yy = y - 26 + 10 * k
            s.line(xx, yy, xx + sg * 10, yy + 10, SCHWARZ, 1)
    for k in range(11):
        xx = xa + 10 + k * (xe - xa - 20) / 10
        s.arrow(xx, y - 40, xx, y - 6, ROT, 1.4, head=7)
    s.line(xa, y - 40, xe, y - 40, ROT, 1.4)
    s.text((xa + xe) / 2, y - 48, 'q = λ · M<tspan dy="5" font-size="11">pl</tspan><tspan dy="-5"> / L²</tspan>', 15, ROT, italic=True)
    for xx in (xa, xe, (xa + xe) / 2):
        s.circle(xx, y, 5, fill='white')
    # Momente: Ordinate in M_pl, nach unten positiv
    yM, kM = 205, 55
    s.line(xa, yM, xe, yM, GRAU, 1)
    for lam, col, dash in ((12, BLAU, '7,5'), (16, ROT, None)):
        pts = []
        for i in range(61):
            t = i / 60
            m = lam * (t * (1 - t) / 2) - (lam / 12 if lam == 12 else 1.0)
            pts.append((xa + t * (xe - xa), yM + kM * m))
        polyline(s, pts, col, 2.5, dash)
    s.text(xa - 6, yM - kM - 4, '−M<tspan dy="5" font-size="11">pl</tspan>', 14, SCHWARZ, anchor='start', italic=True)
    s.text((xa + xe) / 2, yM + kM + 22, '+M<tspan dy="5" font-size="11">pl</tspan>', 14, ROT, italic=True)
    s.text((xa + xe) / 2 + 40, yM + kM / 2 + 4, 'λ = 12', 13, BLAU, anchor='start')
    s.text((xa + xe) / 2 + 70, yM + kM + 8, 'λ = 16', 13, ROT, anchor='start')
    s.text(20, 30, 'a)', 15, SCHWARZ, anchor='start', weight='bold')
    s.text(xa, 312, 'Fließgelenke an den Enden bei λ = 12, in Feldmitte bei λ = 16', 13, GRAU, anchor='start')
    # Last-Verformungs-Kurve
    ox, oy = 560, 280
    kw, kl = 3200, 13
    achsen(s, ox, oy, 10, 350, 240, 10, 'w', 'λ')
    pts = [(0, 0), (1 / 32, 12), (1 / 12, 16), (0.105, 16)]
    polyline(s, [(ox + kw * w, oy - kl * l) for w, l in pts], ROT, 3)
    for w, l in pts[1:3]:
        s.circle(ox + kw * w, oy - kl * l, 5, fill=ROT, stroke=ROT)
        s.line(ox, oy - kl * l, ox + kw * w, oy - kl * l, GRAU, 0.8, dash='4,3')
        s.line(ox + kw * w, oy, ox + kw * w, oy - kl * l, GRAU, 0.8, dash='4,3')
        s.text(ox - 8, oy - kl * l + 5, f'{l}', 14, SCHWARZ, anchor='end')
    s.text(ox + kw / 32, oy + 20, '1/32', 13, SCHWARZ)
    s.text(ox + kw / 12, oy + 20, '1/12', 13, SCHWARZ)
    s.text(ox + 345, oy + 42, 'w in Feldmitte in M<tspan dy="5" font-size="10">pl</tspan><tspan dy="-5"> L²/EI</tspan>', 13, GRAU, anchor='end')
    s.text(ox - 40, 30, 'b)', 15, SCHWARZ, anchor='start', weight='bold')
    s.save('fliessgelenke')


# ======================================================================================
# Kapitel 17 bis 19: Bauzustände, Kriechen, Umhüllende
def zweifeld_M(x, w1, w2, L):
    """Moment im Zweifeldträger (Stützweiten L, Gleichlasten w1, w2), x von 0 bis 2L, positiv Zug unten."""
    MB = -(w1 + w2) * L * L / 16.0
    if x <= L:
        RA = w1 * L / 2.0 + MB / L
        return RA * x - w1 * x * x / 2.0
    xr = 2 * L - x
    RC = w2 * L / 2.0 + MB / L
    return RC * xr - w2 * xr * xr / 2.0


def zweifeld_balken(s, xa, xe, y, mitte_gelenk=False):
    s.line(xa, y, xe, y, SCHWARZ, 4)
    for xx in (xa, (xa + xe) / 2, xe):
        s.path(f'M {xx - 10} {y + 16} L {xx} {y} L {xx + 10} {y + 16} Z', SCHWARZ, 1.5, fill='white')
    if mitte_gelenk:
        s.circle((xa + xe) / 2, y, 6)


def linie_vorzeichen(s, pts, width=3.0):
    """Linie (x, y_pixel, wert) in Abschnitten nach dem Vorzeichen färben: positiv blau, negativ rot."""
    teil, vz = [], None
    for x, yp, v in pts:
        sg = v >= 0
        if vz is None or sg == vz:
            teil.append((x, yp))
        else:
            polyline(s, teil, BLAU if vz else ROT, width)
            teil = [teil[-1], (x, yp)]
        vz = sg
    if len(teil) > 1:
        polyline(s, teil, BLAU if vz else ROT, width)


def bild_umhuellende():
    """Umhüllende der Momente eines Zweifeldträgers aus drei Kombinationen."""
    s = Svg(820, 380)
    L, g, q = 6.0, 1.35 * 10.0, 1.5 * 15.0
    kombis = [('K1', g + q, g + q), ('K2', g + q, g), ('K3', g, g + q)]
    xa, xe, yb = 80, 740, 70
    zweifeld_balken(s, xa, xe, yb)
    s.text(xa + (xe - xa) / 4, yb - 18, 'L = 6 m', 14, GRAU)
    s.text(xa + 3 * (xe - xa) / 4, yb - 18, 'L = 6 m', 14, GRAU)
    y0, k = 205, 0.55                      # Nulllinie, Pixel je kNm
    s.line(xa, y0, xe, y0, GRAU, 1)
    n = 240
    X = [2 * L * i / n for i in range(n + 1)]
    px = lambda x: xa + (xe - xa) * x / (2 * L)
    for name, w1, w2 in kombis:
        polyline(s, [(px(x), y0 + k * zweifeld_M(x, w1, w2, L)) for x in X], GRAU, 1.2, dash='5,4')
    mx = [max(zweifeld_M(x, w1, w2, L) for _, w1, w2 in kombis) for x in X]
    mn = [min(zweifeld_M(x, w1, w2, L) for _, w1, w2 in kombis) for x in X]
    linie_vorzeichen(s, [(px(x), y0 + k * v, v) for x, v in zip(X, mx)])
    linie_vorzeichen(s, [(px(x), y0 + k * v, v) for x, v in zip(X, mn)])
    imax = max(range(n // 2), key=lambda i: mx[i])
    s.text(px(X[imax]), y0 + k * mx[imax] + 22, f'max M = {mx[imax]:.1f} kNm (K2)'.replace('.', ','), 14, BLAU)
    s.text(px(L) + 8, y0 + k * mn[n // 2] - 8, f'min M = {mn[n // 2]:.1f} kNm (K1)'.replace('.', ',').replace('-', '−'), 14, ROT, anchor='start')
    s.text(xa, 362, 'K1: (1,35 g + 1,5 q) in beiden Feldern, K2: q nur links, K3: q nur rechts; '
           'grau gestrichelt: einzelne Kombinationen', 13, GRAU, anchor='start')
    s.save('umhuellende')
    return mx[imax], mn[n // 2]


def bild_bauzustand_gelenk():
    """Zweifeldträger aus zwei Einfeldträgern: Gelenk über der Mittelstütze wird nach B1 geschlossen."""
    s = Svg(820, 502)
    L, q = 6.0, 10.0
    xa, xe = 150, 730
    px = lambda x: xa + (xe - xa) * x / (2 * L)
    k = 0.75
    zeilen = [
        (80, 'B1: q auf zwei Einfeldträgern', lambda x: zweifeld_M(x, q, q, L) - (-(2 * q) * L * L / 16.0) * (x / L if x <= L else (2 * L - x) / L), True),
        (230, 'B2: Gelenk geschlossen, nochmals q', lambda x: zweifeld_M(x, q, q, L), False),
        (390, 'Summe am Ende von B2', lambda x: zweifeld_M(x, q, q, L) - (-(2 * q) * L * L / 16.0) * (x / L if x <= L else (2 * L - x) / L) + zweifeld_M(x, q, q, L), False),
    ]
    X = [2 * L * i / 240 for i in range(241)]
    for y, titel, f, gelenk in zeilen:
        s.text(20, y - 55, titel, 14, SCHWARZ, anchor='start', weight='bold')
        s.line(xa, y, xe, y, GRAU, 1)
        for xx in (xa, (xa + xe) / 2, xe):
            s.line(xx, y - 4, xx, y + 4, GRAU, 1)
        linie_vorzeichen(s, [(px(x), y + k * f(x), f(x)) for x in X], 2.5)
        mb = f(L)
        s.text(px(L), y + k * mb - 8, f'{mb:.0f}'.replace('-', '−'), 13, ROT if mb < 0 else SCHWARZ)
        mf = max(f(x) for x in X[:121])
        s.text(px(L / 2.6), y + k * mf + 18, f'{mf:.1f}'.replace('.', ','), 13, BLAU)
    # Endsystem in einem Zug zum Vergleich
    y = 390
    polyline(s, [(px(x), y + k * zweifeld_M(x, 2 * q, 2 * q, L)) for x in X], GRAU, 1.2, dash='5,4')
    s.text(px(L) + 10, y + k * zweifeld_M(L, 2 * q, 2 * q, L) + 4, '−90 (Endsystem in einem Zug, grau)', 12, GRAU, anchor='start')
    s.text(20, 492, 'Momente in kNm, L = 2 × 6 m, q = 10 kN/m je Phase', 13, GRAU, anchor='start')
    s.save('bauzustand_gelenk')


def schraffur_unten(s, x1, x2, y, schritt=12):
    s.line(x1, y, x2, y, SCHWARZ, 2)
    for k in range(int(x1), int(x2), schritt):
        s.line(k + 8, y, k, y + 10, SCHWARZ, 1)


def bild_boden_schicht():
    """Balken auf einer Bodenschicht der Dicke H über starrem Grund (Modell von Vlasov)."""
    s = Svg(700, 350)
    yo, yu = 120, 300
    xa, xe = 230, 450
    # Geländeoberkante und Setzungsmulde (gestrichelt, stetig über die Balkenenden hinaus)
    s.line(40, yo, 660, yo, SCHWARZ, 2)
    xm, lam = (xa + xe) / 2, 35.0
    pts = []
    for k in range(0, 621, 5):
        xx = 40 + k
        d = abs(xx - xm) - (xe - xa) / 2
        w = 22 - 6 * ((xx - xm) / ((xe - xa) / 2)) ** 2 if d <= 0 else 16 * math.exp(-d / lam)
        pts.append((xx, yo + w))
    polyline(s, pts, SCHWARZ, 1.3, dash='6,4')
    # Balken (verformt) und Lasten
    s.add(f'<rect x="{xa}" y="{yo - 12}" width="{xe - xa}" height="12" fill="{KNOTEN}" stroke="{SCHWARZ}" stroke-width="1.5"/>')
    for xx in range(xa + 8, xa + 125, 16):
        hq = 30 + 18 * math.sin((xx - xa) / 120 * math.pi)
        s.arrow(xx, yo - 14 - hq, xx, yo - 14, BLAU, 1.3, head=7)
    polyline(s, [(xx, yo - 14 - 30 - 18 * math.sin((xx - xa) / 120 * math.pi)) for xx in range(xa + 8, xa + 121, 4)],
             BLAU, 1.2)
    s.text(xa + 60, yo - 72, fmt('q(x)', 16), 16, BLAU, italic=True)
    s.arrow(410, yo - 75, 410, yo - 14, ROT, 2.5, head=11)
    s.sym(420, yo - 60, 'P', color=ROT, anchor='start')
    s.text(xm + 6, yo + 44, 'w(x)', 15, italic=True, anchor='start')
    s.arrow(xm, yo + 2, xm, yo + 20, SCHWARZ, 1.0, head=6)
    s.dim(xa, xe, yo - 92, 'L', ext_from=yo - 14)
    # Boden, starrer Grund, H
    s.text(xm, 200, 'Boden  E, ν', 16)
    schraffur_unten(s, 40, 660, yu)
    s.text(650, yu - 8, 'starrer Grund,  v(H) = 0', 14, anchor='end', italic=False)
    s.line(60, yo, 60, yu, GRAU, 0.8)
    s.arrow(60, (yo + yu) / 2, 60, yo, GRAU, 1.0, head=8)
    s.arrow(60, (yo + yu) / 2, 60, yu, GRAU, 1.0, head=8)
    s.sym(72, (yo + yu) / 2 + 6, 'H', anchor='start')
    # Achsen
    ox, oy = 600, yo
    s.arrow(ox, oy, ox + 55, oy, BLAU, 2)
    s.text(ox + 30, oy - 10, 'x, u', 16, BLAU, italic=True)
    s.arrow(ox, oy, ox, oy + 55, BLAU, 2)
    s.text(ox + 8, oy + 52, 'z, v', 16, BLAU, italic=True, anchor='start')
    s.circle(ox, oy, 4, fill='white', stroke=BLAU)
    s.save('boden_schicht')


def bild_boden_element():
    """Bodenelement dx·dz: links unverformt und verformt (u = 0), rechts Spannungen am Element."""
    s = Svg(820, 360)
    # --- links: Kinematik
    s.line(30, 40, 300, 40, SCHWARZ, 1.5)
    s.text(30, 30, 'Geländeoberkante', 13, anchor='start')
    s.arrow(40, 40, 40, 110, BLAU, 1.5)
    s.text(48, 108, 'z', 16, BLAU, italic=True, anchor='start')
    s.arrow(250, 40, 300, 40, BLAU, 1.5)
    s.text(300, 60, 'x', 16, BLAU, italic=True, anchor='end')
    x1, x2, y1, y2 = 120, 220, 110, 200
    s.add(f'<rect x="{x1}" y="{y1}" width="{x2 - x1}" height="{y2 - y1}" fill="#eeece1" stroke="{GRAU}" stroke-width="1.2"/>')
    s.text(x2 + 8, y1 + 20, 'unverformt', 13, GRAU, anchor='start')
    s.text((x1 + x2) / 2, y1 + 18, 'dx', 13, GRAU, italic=True)
    s.text(x1 + 14, (y1 + y2) / 2, 'dz', 13, GRAU, italic=True, rotate=-90)
    v, dv = 70, 26
    p = [(x1, y1 + v), (x2, y1 + v + dv), (x2, y2 + v + dv), (x1, y2 + v)]
    s.path('M ' + ' L '.join(f'{a} {b}' for a, b in p) + ' Z', ROT, 1.8, fill='#fbe5e5')
    s.text(x2 + 8, y2 + v + dv - 10, 'verformt', 13, ROT, anchor='start')
    s.arrow(x1 - 18, y1, x1 - 18, y1 + v, SCHWARZ, 1.2, head=8)
    s.line(x1 - 26, y1, x1, y1, GRAU, 0.8)
    s.line(x1 - 26, y1 + v, x1, y1 + v, GRAU, 0.8)
    s.text(x1 - 24, y1 + v / 2 + 6, 'v', 16, italic=True, anchor='end')
    s.line(x1, y1 + v, x2 + 30, y1 + v, GRAU, 0.8, dash='3,3')
    s.arrow(x2 + 22, y1 + v, x2 + 22, y1 + v + dv, SCHWARZ, 1.0, head=6)
    s.text(x2 + 28, y1 + v + dv / 2 + 5, 'dv', 13, italic=True, anchor='start')
    ang = math.degrees(math.atan2(dv, x2 - x1))
    s.arc(x1, y1 + v, 45, 0, -ang, SCHWARZ, 1.2)
    s.text(x1 + 50, y1 + v + 34, fmt('γ_xz', 15), 15, italic=True, anchor='start')
    s.text(150, 345, fmt('u = 0: Seiten bleiben lotrecht,  γ_xz = ∂v/∂x', 14), 14, anchor='middle')
    # --- rechts: Spannungen
    cx, cy, a = 600, 185, 60
    s.add(f'<rect x="{cx - a}" y="{cy - a}" width="{2 * a}" height="{2 * a}" fill="#eeece1" stroke="{GRAU}" stroke-width="1.2"/>')
    s.arrow(cx, cy - a, cx, cy - a - 55, ROT, 2.2)
    s.text(cx + 8, cy - a - 42, fmt('σ_z(x, z)', 15), 15, ROT, italic=True, anchor='start')
    s.arrow(cx, cy + a, cx, cy + a + 55, ROT, 2.2)
    s.text(cx + 8, cy + a + 50, fmt('σ_z + ∂σ_z/∂z · dz', 15), 15, ROT, italic=True, anchor='start')
    s.arrow(cx - a - 10, cy + 30, cx - a - 10, cy - 30, ROT, 2.2)
    s.text(cx - a - 18, cy + 5, fmt('τ_xz(x, z)', 15), 15, ROT, italic=True, anchor='end')
    s.arrow(cx + a + 10, cy - 30, cx + a + 10, cy + 30, ROT, 2.2)
    s.text(cx + a + 18, cy + 5, fmt('τ_xz + ∂τ_xz/∂x · dx', 15), 15, ROT, italic=True, anchor='start')
    s.arrow(cx - a, cy - 40, cx - a - 45, cy - 40, GRAU, 1.6, dash='5,3')
    s.arrow(cx + a, cy - 40, cx + a + 45, cy - 40, GRAU, 1.6, dash='5,3')
    s.text(cx + a + 50, cy - 46, fmt('σ_x', 15), 15, GRAU, italic=True, anchor='start')
    s.text(cx, 345, fmt('σ_x = ν/(1−ν) · σ_z ≠ 0, Gleichgewicht in x nicht erfüllt', 13), 13, GRAU)
    s.save('boden_element')


def bild_boden_fe():
    """FE-Vergleich Streifenlast auf Bodenschicht: Verschiebungen im Boden und Setzung der Oberfläche."""
    import json
    with open(os.path.join(HIER, 'boden_fe_daten.json'), encoding='utf-8') as f:
        d = json.load(f)
    s = Svg(900, 660)
    a, H, X, q = d['a'], d['H'], d['X'], d['q']
    ox, sx = 70, 52.0                  # Pixel je m
    px = lambda x: ox + sx * x
    # --- oben: Verschiebungsfeld (Pfeile, überhöht), Schicht
    y0, sz = 90, 52.0
    pz = lambda z: y0 + sz * z
    s.text(20, 26, 'Verschiebungen im Boden (FE, u frei), Pfeile 10-fach überhöht', 14, anchor='start', weight='bold')
    s.add(f'<rect x="{px(0)}" y="{pz(0)}" width="{sx * X}" height="{sz * H}" fill="#f5f4ee" stroke="none"/>')
    s.line(px(0), pz(0), px(X), pz(0), SCHWARZ, 1.5)
    schraffur_unten(s, px(0), px(X), pz(H), 12)
    s.line(px(0), pz(0) - 10, px(0), pz(H), GRAU, 1, dash='6,4')
    s.text(px(0) + 6, pz(H) + 26, 'Symmetrieachse', 12, GRAU, anchor='start')
    for xx in [k * 0.5 for k in range(int(2 * a))]:
        s.arrow(px(xx + 0.25), pz(0) - 30, px(xx + 0.25), pz(0) - 2, BLAU, 1.0, head=6)
    s.line(px(0), pz(0) - 30, px(a), pz(0) - 30, BLAU, 1)
    s.text(px(a) + 6, pz(0) - 28, f'q = {q:.0f} kN/m²', 13, BLAU, anchor='start')
    f = 10 * sz / 1000.0               # mm -> Pixel bei 10-facher Überhöhung (1 m = sz Pixel)
    for x, z, u, w in d['feld']:
        if z >= H - 1e-6 or (u * u + w * w) < 0.25:
            continue
        x1, y1 = px(x), pz(z)
        x2, y2 = x1 + f * u, y1 + f * w
        if math.hypot(x2 - x1, y2 - y1) < 4:
            continue
        s.arrow(x1, y1, x2, y2, ROT if abs(u) > 0.25 * abs(w) else SCHWARZ, 1.0, head=5)
    s.text(px(X) - 4, pz(H) - 8, f'H = {H:.0f} m', 13, anchor='end')
    s.text(px(X) - 4, pz(H) + 26, 'rot: |u| > |w|/4', 12, ROT, anchor='end')
    # --- unten: Oberfläche
    yb, sw = 450, 3.6                  # Nulllinie, Pixel je mm
    s.text(20, yb - 36, 'Oberfläche: Setzung w und waagerechte Verschiebung u in mm', 14, anchor='start', weight='bold')
    s.line(px(0), yb, px(X), yb, GRAU, 1)
    for xx in range(0, int(X) + 1, 5):
        s.line(px(xx), yb - 4, px(xx), yb + 4, GRAU, 1)
        s.text(px(xx), yb - 8, f'{xx}', 11, GRAU)
    s.text(px(X) + 8, yb + 4, 'x [m]', 12, GRAU, anchor='start')
    s.line(px(a), yb - 14, px(a), yb + 175, GRAU, 0.8, dash='3,3')
    s.text(px(a) + 4, yb + 185, 'Lastrand', 11, GRAU, anchor='start')
    kurven = [('w_frei', SCHWARZ, None, 'w, FE mit u frei'), ('w_u0', BLAU, '7,4', 'w, FE mit u = 0'),
              ('w_zp', '#548235', '2,3', 'w, Zwei-Parameter (Φ linear)'), ('u_frei', ROT, None, 'u, FE mit u frei (nach außen positiv)')]
    for i, (k, col, dash, txt) in enumerate(kurven):
        polyline(s, [(px(x), yb + sw * v) for x, v in zip(d['x'], d[k])], col, 2.2 if dash is None else 2.0, dash)
        yl = yb + 70 + 22 * i
        s.line(px(9.5), yl - 5, px(10.5), yl - 5, col, 2.2, dash)
        s.text(px(10.7), yl, txt, 13, col, anchor='start')
    w = d['w_frei'][0]
    s.text(px(0) + 6, yb + sw * w + 16, f'{w:.1f}'.replace('.', ','), 12, anchor='start')
    w0 = d['w_u0'][0]
    s.text(px(1.6), yb + sw * w0 - 4, f'{w0:.1f}'.replace('.', ','), 12, BLAU, anchor='start')
    s.save('boden_fe')


# ======================================================================================
# Kapitel 20: Schichtenstab
GRUEN = '#00a050'
ORANGE = '#c07000'


def bild_schicht_querschnitt():
    """Plattenbalken aus Polygonzeilen, Bezugsachse, Bewehrungslagen, Dehnung und Spannung."""
    s = Svg(900, 400)
    k = 3.6                                   # Pixel je cm
    xm, yo = 210, 70                          # Mitte, Oberkante
    bf, hf, bw, h = 80, 15, 30, 60
    X = lambda b: (xm - k * b / 2, xm + k * b / 2)
    Y = lambda z: yo + k * z
    pts = [(-bf / 2, 0), (bf / 2, 0), (bf / 2, hf), (bw / 2, hf), (bw / 2, h), (-bw / 2, h), (-bw / 2, hf), (-bf / 2, hf)]
    s.add('<polygon points="' + ' '.join(f'{xm + k * x:.1f},{Y(z):.1f}' for x, z in pts) +
          f'" fill="{KNOTEN}" stroke="{SCHWARZ}" stroke-width="2"/>')
    # Teilschichten im Steg (dz_max = 5 cm)
    for z in range(20, h, 5):
        s.line(X(bw)[0], Y(z), X(bw)[1], Y(z), GRAU, 0.7)
    s.text(X(bw)[0] - 8, Y(40) + 5, 'Teilschichten', 12, GRAU, anchor='end')
    s.text(X(bw)[0] - 8, Y(40) + 20, fmt('≤ dz_max', 12), 12, GRAU, anchor='end')
    # Polygonzeilen
    zeilen = [(0, bf), (hf, bf), (hf, bw), (h, bw)]
    for i, (z, b) in enumerate(zeilen):
        x = X(b)[1]
        s.circle(x, Y(z), 4.5, fill=ROT, stroke=ROT)
    s.text(X(bf)[1] + 10, Y(0) - 6, 'Zeile 1', 12, ROT, anchor='start')
    s.text(X(bf)[1] + 10, Y(hf) + 4, 'Zeile 2', 12, ROT, anchor='start')
    s.text(X(bw)[1] + 10, Y(hf) + 18, 'Zeile 3', 12, ROT, anchor='start')
    s.text(X(bw)[1] + 10, Y(h) + 4, 'Zeile 4', 12, ROT, anchor='start')
    s.text(X(bf)[1] + 70, Y(0) - 6, fmt('(b_i, z̄_i)', 13), 13, ROT, anchor='start', italic=True)
    # z̄ von oben
    xz = X(bf)[0] - 30
    s.line(xz - 6, Y(0), X(bf)[0] - 4, Y(0), GRAU, 0.8)
    s.arrow(xz, Y(0), xz, Y(h), GRAU, 1.2, head=8)
    s.line(xz - 6, Y(h), X(bw)[0] - 4, Y(h), GRAU, 0.8)
    s.text(xz - 6, Y(h) - 6, 'z̄', 17, SCHWARZ, anchor='end', italic=True)
    # Bewehrung
    for zb, n, lab in ((55, 4, 'A_s1'), (4, 6, 'A_s2')):
        bb = bw - 10 if zb > hf else bf - 10
        for j in range(n):
            s.circle(X(bb)[0] + j * k * bb / (n - 1), Y(zb), 4, fill=SCHWARZ, stroke=SCHWARZ)
    s.text(xm, Y(55) - 10, fmt('A_s1', 13), 13, SCHWARZ, italic=True)
    s.text(X(bf)[0] + 30, Y(4) + 22, fmt('A_s2', 13), 13, SCHWARZ, italic=True)
    # Bezugsachse
    zr = 26.0
    s.line(X(bf)[0] - 14, Y(zr), X(bf)[1] + 70, Y(zr), BLAU, 1.6, dash='14,4,3,4')
    s.text(X(bf)[1] + 72, Y(zr) + 5, 'Bezugsachse', 13, BLAU, anchor='start')
    s.arrow(xm, Y(zr), xm, Y(zr) + 70, BLAU, 1.8, head=9)
    s.text(xm + 8, Y(zr) + 66, 'z', 16, BLAU, anchor='start', italic=True)
    # offset: Abstand der Bezugsachse von der Oberkante, als Pfeil von oben bis zur Achse
    s.arrow(xm - 40, Y(0), xm - 40, Y(zr), BLAU, 1.4, head=8)
    s.text(xm - 60, Y(zr) - 7, 'offset', 12, BLAU, anchor='end', halo=True)
    # Dehnungen
    ox = 600
    eo, eu = -1.0, 2.3                        # Dehnung oben, unten (Bildmaß)
    se = 30.0
    ez = lambda z: eo + (eu - eo) * z / h
    s.line(ox, Y(0) - 10, ox, Y(h) + 10, SCHWARZ, 1.2)
    s.add(f'<polygon points="{ox},{Y(0):.1f} {ox + se * eo:.1f},{Y(0):.1f} {ox + se * eu:.1f},{Y(h):.1f} {ox},{Y(h):.1f}" '
          f'fill="#dbe4f3" stroke="{BLAU}" stroke-width="1.8"/>')
    s.line(ox - 40, Y(zr), ox + 90, Y(zr), BLAU, 1.0, dash='14,4,3,4')
    s.arrow(ox, Y(zr), ox + se * ez(zr), Y(zr), ROT, 2.2, head=8)
    s.text(ox + se * ez(zr) + 6, Y(zr) - 6, fmt('ε_ref', 15), 15, ROT, anchor='start', italic=True)
    s.text(ox - 10, Y(h) + 34, 'ε(z) = ε' + '<tspan dy="4" font-size="11">ref</tspan><tspan dy="-4"> + z · κ</tspan>', 15,
           SCHWARZ, italic=True)
    s.text(ox + 64, Y(42), 'κ', 16, SCHWARZ, anchor='start', italic=True)
    s.text(ox, Y(0) - 30, 'Dehnung', 13, SCHWARZ)
    # Spannungen (linear, Beton) und Stahlkräfte
    ox2 = 780
    ss = 26.0
    s.line(ox2, Y(0) - 10, ox2, Y(h) + 10, SCHWARZ, 1.2)
    s.add(f'<polygon points="{ox2},{Y(0):.1f} {ox2 + ss * eo:.1f},{Y(0):.1f} {ox2 + ss * eu:.1f},{Y(h):.1f} {ox2},{Y(h):.1f}" '
          f'fill="#f3dcdc" stroke="{ROT}" stroke-width="1.8"/>')
    for zb in (55, 4):
        e = ez(zb)
        s.arrow(ox2, Y(zb), ox2 + 1.5 * ss * e, Y(zb), SCHWARZ, 2.4, head=9)
    s.text(ox2 + 8, Y(55) - 10, fmt('(σ_s − σ_c) · A_s', 13), 13, SCHWARZ, anchor='start', italic=True, halo=True)
    s.text(ox2 + ss * eo - 4, Y(0) - 4, fmt('σ_c', 14), 14, ROT, anchor='end', italic=True)
    s.text(ox2, Y(0) - 30, 'Spannung', 13, SCHWARZ)
    s.text(ox2 + 10, Y(h) + 34, 'N, M um die Bezugsachse', 13, SCHWARZ)
    s.save('schicht_querschnitt')


def funktions_panel(s, ox, oy, bx, by, kurven, titel, ymin=-0.2, ymax=1.0):
    """Graphen N(ξ) über ξ = 0 … 1; ox, oy: Ursprung, bx, by: Pixel für Δξ = 1 bzw. N = 1."""
    s.arrow(ox - 10, oy, ox + bx + 30, oy, SCHWARZ, 1.2, head=8)
    s.arrow(ox, oy - ymin * by + 10, ox, oy - ymax * by - 22, SCHWARZ, 1.2, head=8)
    s.text(ox + bx + 28, oy + 22, 'ξ', 16, SCHWARZ, anchor='end', italic=True)
    for t, lab in ((0.5, '½'), (1.0, '1')):
        s.line(ox + bx * t, oy - 4, ox + bx * t, oy + 4, SCHWARZ, 1)
        s.text(ox + bx * t, oy + 20, lab, 13, SCHWARZ)
    s.line(ox - 4, oy - by, ox + 4, oy - by, SCHWARZ, 1)
    s.text(ox - 8, oy - by + 5, '1', 13, SCHWARZ, anchor='end')
    s.line(ox + bx, oy - ymax * by - 4, ox + bx, oy - ymin * by, GRAU, 0.6, dash='3,3')
    for f, col, dash, lab, xl in kurven:
        pts = [(ox + bx * t / 100, oy - by * f(t / 100)) for t in range(0, 101)]
        polyline(s, pts, col, 2.4, dash)
        if lab and xl is not None:
            t = xl
            s.text(ox + bx * t, oy - by * f(t) - 8, fmt(lab, 14), 14, col, italic=True, halo=True)
    s.text(ox - 30, oy - ymax * by - 34, titel, 15, SCHWARZ, anchor='start', weight='bold')


def legende(s, lx, ly, kurven):
    for i, (f, col, dash, lab, xl) in enumerate(kurven):
        y = ly + 20 * i
        s.line(lx, y - 5, lx + 30, y - 5, col, 2.4, dash)
        s.text(lx + 36, y, lab, 13, col, anchor='start', italic=True)


def blase_u(j):
    g = lambda t: t * (1 - t) * (2 * t - 1) ** j
    m = max(abs(g(t / 1000)) for t in range(1001))
    return lambda t: g(t) / m


def blase_w(j):
    g = lambda t: t * t * (1 - t) ** 2 * (2 * t - 1) ** j
    m = max(abs(g(t / 1000)) for t in range(1001))
    return lambda t: g(t) / m


FARBEN_J = [ROT, BLAU, GRUEN, ORANGE]


def bild_ansatz_u():
    """Ansatzfunktionen für u: Endfunktionen und Blasen."""
    s = Svg(920, 400)
    bx, by = 300, 165
    funktions_panel(s, 60, 215, bx, by, [
        (lambda t: 1 - t, ROT, None, 'u_1:  1 − ξ', 0.22),
        (lambda t: t, BLAU, None, 'u_2:  ξ', 0.8)], 'a)  Endfunktionen', ymin=-0.1)
    kurven = []
    xl = [0.5, 0.2, 0.32, 0.09]
    for j in range(4):
        kurven.append((blase_u(j), FARBEN_J[j], None if j < 2 else '7,4', f'j = {j}', xl[j]))
    funktions_panel(s, 500, 215, bx, by * 0.95, [(f, c, d, None, x) for f, c, d, lab, x in kurven],
                    'b)  Blasen ξ·(1 − ξ)·(2·ξ − 1)<tspan dy="-7" font-size="11">j</tspan><tspan dy="7">, skaliert</tspan>',
                    ymin=-1.0)
    legende(s, 830, 60, kurven)
    s.save('ansatz_u')


def bild_ansatz_w():
    """Ansatzfunktionen für w: Hermite-Funktionen und Blasen."""
    s = Svg(920, 400)
    bx, by = 300, 165
    h1 = lambda t: 1 - 3 * t * t + 2 * t ** 3
    h3 = lambda t: 3 * t * t - 2 * t ** 3
    h2 = lambda t: (t - 2 * t * t + t ** 3) * 27 / 4
    h4 = lambda t: (-t * t + t ** 3) * 27 / 4
    kh = [(h1, ROT, None, 'h_1', 0.12), (h3, BLAU, None, 'h_3', 0.88),
          (h2, ROT, '7,4', 'h_2', 0.33), (h4, BLAU, '7,4', 'h_4', 0.67)]
    funktions_panel(s, 60, 215, bx, by, [(f, c, d, None, x) for f, c, d, lab, x in kh],
                    'a)  Hermite-Funktionen (h₂, h₄ 6,75-fach)', ymin=-1.0)
    for f, c, d, lab, x in kh:
        y = 215 - by * f(x)
        s.text(60 + bx * x, y - 8, fmt(lab, 14), 14, c, italic=True, halo=True)
    kurven = []
    xl = [0.5, 0.25, 0.14]
    for j in range(3):
        kurven.append((blase_w(j), FARBEN_J[j], None if j < 2 else '7,4', f'j = {j}', None))
    funktions_panel(s, 500, 215, bx, by * 0.95, [(f, c, d, None, x) for f, c, d, lab, x in kurven],
                    'b)  Blasen ξ²·(1 − ξ)²·(2·ξ − 1)<tspan dy="-7" font-size="11">j</tspan><tspan dy="7">, skaliert</tspan>',
                    ymin=-1.0)
    legende(s, 830, 60, kurven)
    s.save('ansatz_w')


def einspannung(s, x, y, links=True):
    d = -1 if links else 1
    s.line(x, y - 26, x, y + 26, SCHWARZ, 2.5)
    for k in range(-26, 26, 8):
        s.line(x, y + k, x + d * 10, y + k + 8, SCHWARZ, 1)


def gelenklager(s, x, y):
    s.add(f'<polygon points="{x},{y + 4} {x - 11},{y + 22} {x + 11},{y + 22}" fill="white" stroke="{SCHWARZ}" stroke-width="1.6"/>')
    s.line(x - 16, y + 26, x + 16, y + 26, SCHWARZ, 1.6)


def bild_blase_beispiel():
    """Biegelinie aus Hermite-Anteil (Endverformungen) und Blase (Verformung bei festgehaltenen Enden)."""
    s = Svg(900, 390)
    sw = 7000.0                               # Pixel je q L⁴/EI (Bildmaßstab)
    for (xa, titel, gelenkig) in ((60, 'a)  beidseitig eingespannt', False), (500, 'b)  gelenkig gelagert', True)):
        Lp, y = 340, 120
        xe = xa + Lp
        s.text(xa - 30, 30, titel, 15, SCHWARZ, anchor='start', weight='bold')
        for k in range(0, 11):
            xx = xa + Lp * k / 10
            s.arrow(xx, y - 42, xx, y - 6, BLAU, 1.2, head=7)
        s.line(xa, y - 42, xe, y - 42, BLAU, 1.2)
        s.text(xa + Lp / 2, y - 50, 'q', 16, BLAU, italic=True)
        s.line(xa, y, xe, y, SCHWARZ, 3)
        if gelenkig:
            gelenklager(s, xa, y)
            gelenklager(s, xe, y)
        else:
            einspannung(s, xa, y, True)
            einspannung(s, xe, y, False)
        y0 = y + 40
        s.line(xa, y0, xe, y0, GRAU, 0.8)
        P = lambda t, w: (xa + Lp * t, y0 + sw * w)
        blase = lambda t: t * t * (1 - t) ** 2 / 24
        herm = lambda t: t * (1 - t) / 24
        if gelenkig:
            polyline(s, [P(t / 100, herm(t / 100)) for t in range(101)], BLAU, 2.2, '7,4')
            polyline(s, [P(t / 100, blase(t / 100)) for t in range(101)], ROT, 2.2, '2,3')
            polyline(s, [P(t / 100, herm(t / 100) + blase(t / 100)) for t in range(101)], SCHWARZ, 2.8)
            s.text(P(0.5, 0)[0], P(0.5, herm(0.5) + blase(0.5))[1] + 22, 'exakt: 5/384', 13, SCHWARZ)
            s.text(P(0.86, 0)[0] + 4, P(0.86, herm(0.86))[1] + 22, 'Hermite: 4/384', 13, BLAU, anchor='start', halo=True)
            s.text(P(0.5, 0)[0], P(0.5, blase(0.5))[1] + 16, 'Blase: 1/384', 13, ROT, halo=True)
            s.text(xa + Lp / 2, 338, 'Bernoulli 1: nur Hermite-Anteil (w zu klein)', 13, BLAU)
        else:
            polyline(s, [P(t / 100, 0) for t in range(101)], BLAU, 2.6, '7,4')
            polyline(s, [P(t / 100, blase(t / 100)) for t in range(101)], SCHWARZ, 2.8)
            s.text(P(0.5, 0)[0], P(0.5, blase(0.5))[1] + 22, 'Blase = exakt: 1/384', 13, SCHWARZ)
            s.text(P(0.06, 0)[0], y0 - 8, 'Hermite-Anteil = 0', 13, BLAU, anchor='start')
            s.text(xa + Lp / 2, 338, 'Bernoulli 1: w = 0 im Element', 13, BLAU)
        s.text(xe + 8, y0 + 5, 'w', 16, SCHWARZ, anchor='start', italic=True)
    s.text(450, 372, fmt('Zahlen: Durchbiegung in Feldmitte in q·L⁴/EI_y', 13), 13, GRAU)
    s.save('blase_beispiel')


def bild_int_punkte():
    """Integrationspunkte nach Gauss und Lobatto für Bernoulli 3 (4 bzw. 5 Punkte)."""
    import numpy as np
    s = Svg(820, 200)
    xa, Lp = 200, 560
    for i, (name, xs, col) in enumerate((('Gauss, 4 Punkte', None, ROT), ('Lobatto, 5 Punkte', None, BLAU))):
        y = 60 + 80 * i
        if i == 0:
            t, w = np.polynomial.legendre.leggauss(4)
        else:
            t = np.array([-1, -math.sqrt(3 / 7), 0, math.sqrt(3 / 7), 1])
            w = np.array([0.1, 49 / 90, 32 / 45, 49 / 90, 0.1])
        s.text(xa - 24, y + 5, name, 14, SCHWARZ, anchor='end')
        s.line(xa, y, xa + Lp, y, SCHWARZ, 3)
        s.line(xa, y - 10, xa, y + 10, SCHWARZ, 1.2)
        s.line(xa + Lp, y - 10, xa + Lp, y + 10, SCHWARZ, 1.2)
        for tt, ww in zip(t, w):
            x = xa + Lp * (tt + 1) / 2
            r = 4 + 12 * math.sqrt(ww / 2)
            s.circle(x, y, r, fill=col, stroke=col)
            s.text(x, y + 34, f'{(tt + 1) / 2:.3f}'.replace('.', ','), 12, col)
    s.text(xa, 188, 'ξ = 0', 12, GRAU)
    s.text(xa + Lp, 188, 'ξ = 1', 12, GRAU)
    s.save('int_punkte')


def bild_schicht_material():
    """Kennlinien: a) Beton nach EC 2 3.1.5 mit Zugast, b) Betonstahl bilinear und Zuggurt."""
    s = Svg(960, 400)
    # a) Beton, C30/37: f_cm = 38, E_cm = 33 000, ε_c1 = 2,16 ‰, ε_cu1 = 3,5 ‰, f_ctm = 2,9
    ox, oy = 380, 110
    kx, ky = 90.0, 6.4                         # Pixel je ‰ bzw. je N/mm²
    s.arrow(ox - 3.9 * kx, oy, ox + 140, oy, SCHWARZ, 1.3, head=9)
    s.arrow(ox, oy + 40 * ky, ox, oy - 80, SCHWARZ, 1.3, head=9)
    s.text(ox + 138, oy - 10, 'ε', 17, SCHWARZ, anchor='end', italic=True)
    s.text(ox - 10, oy - 70, 'σ', 17, SCHWARZ, anchor='end', italic=True)
    fcm, Ec, ec1, ecu = 38.0, 33000.0, 2.16, 3.5
    kk = 1.05 * Ec * ec1 / 1000 / fcm
    pts = []
    for i in range(0, 351):
        e = i / 100
        eta = e / ec1
        sig = fcm * (kk * eta - eta * eta) / (1 + (kk - 2) * eta)
        pts.append((ox - kx * e, oy + ky * sig))
    polyline(s, pts, ROT, 3)
    s.line(pts[-1][0], pts[-1][1], pts[-1][0], oy, ROT, 1.4, dash='4,3')
    ex = ox - kx * ec1
    s.line(ex, oy, ex, oy + ky * fcm, GRAU, 0.8, dash='4,3')
    s.line(ox, oy + ky * fcm, ex, oy + ky * fcm, GRAU, 0.8, dash='4,3')
    s.text(ox + 8, oy + ky * fcm + 5, fmt('−f_cm', 14), 14, SCHWARZ, anchor='start', italic=True)
    s.text(ex, oy - 10, fmt('−ε_c1', 14), 14, SCHWARZ, italic=True)
    s.text(pts[-1][0] - 4, oy - 10, fmt('−ε_cu1', 14), 14, SCHWARZ, anchor='end', italic=True)
    s.text(pts[-1][0] - 6, pts[-1][1] + 40, 'Druckversagen', 12, ROT, anchor='middle')
    # Zugast überhöht (ε 10-fach, σ 3-fach)
    ecr = 2.9 / Ec * 1000
    zx, zy = 10 * kx, 3 * ky
    s.line(ox, oy, ox + zx * ecr, oy - zy * 2.9, ROT, 3)
    s.line(ox + zx * ecr, oy - zy * 2.9, ox + zx * ecr, oy, ROT, 1.6, dash='4,3')
    s.line(ox + zx * ecr, oy, ox + 125, oy, ROT, 3)
    s.text(ox + zx * ecr + 6, oy - zy * 2.9 - 6, fmt('f_ctm', 14), 14, SCHWARZ, anchor='start', italic=True)
    s.text(ox + zx * ecr + 4, oy + 22, 'Riss: σ = 0', 12, ROT, anchor='start')
    s.text(ox + 12, oy + 44, 'Zugast überhöht', 11, GRAU, anchor='start')
    s.text(ox - 0.3 * kx - 6, oy + 52, fmt('E_cm', 14), 14, SCHWARZ, italic=True, anchor='end')
    s.text(20, 30, 'a)  Beton (EC 2, 3.1.5), C30/37', 15, SCHWARZ, anchor='start', weight='bold')
    # b) Betonstahl bilinear und Zuggurt, schematisch (ε nicht maßstäblich)
    ox, oy = 610, 340
    achsen(s, ox, oy, 20, 320, 300, 20, xt='ε', yt='σ')
    ey, eu = 1.0, 6.8                          # Bildmaß
    fy, ft = 500.0, 590.0
    kx, ky = 42.0, 0.44
    P = lambda e, sg: (ox + kx * e, oy - ky * sg)
    polyline(s, [P(0, 0), P(ey, fy), P(eu, ft)], SCHWARZ, 3)
    d0 = 120.0                                 # Spannung im Riss bei ε_sm = 0 (τ_b0 s_r / Ø)
    e1 = ey * (fy - d0) / fy
    zg = [P(0, 0), P(0, d0), P(e1, fy)]
    for k in range(1, 41):                     # Übergang beim Fließen im Riss
        t = k / 40
        e = e1 + t * (eu - 0.5 - e1)
        blank = fy + (ft - fy) * (e - ey) / (eu - ey)
        zg.append(P(e, blank + (1 - t) ** 2 * 40 * math.sin(math.pi * min(1, 3 * t) / 2)))
    zg.append(P(eu - 0.5, ft))
    polyline(s, zg, BLAU, 2.4, '7,4')
    s.line(*P(0, fy), *P(ey, fy), GRAU, 0.8, dash='4,3')
    s.line(*P(0, ft), *P(eu, ft), GRAU, 0.8, dash='4,3')
    s.text(ox - 8, P(0, fy)[1] + 12, fmt('f_yk', 14), 14, SCHWARZ, anchor='end', italic=True)
    s.text(ox - 8, P(0, ft)[1] + 2, fmt('k f_yk', 14), 14, SCHWARZ, anchor='end', italic=True)
    s.text(ox - 8, P(0, d0)[1] + 5, fmt('τ_b0 s_r/Ø', 13), 13, BLAU, anchor='end', italic=True)
    s.line(*P(eu, 0), *P(eu, ft), GRAU, 0.8, dash='4,3')
    s.line(*P(ey, 0), *P(ey, fy), GRAU, 0.8, dash='4,3')
    s.text(P(eu, 0)[0], oy + 22, fmt('ε_uk', 14), 14, SCHWARZ, italic=True)
    s.text(P(ey, 0)[0], oy + 22, fmt('ε_y', 14), 14, SCHWARZ, italic=True)
    s.text(P(0.62, 0)[0] + 4, P(0, 210)[1], fmt('E_s', 14), 14, SCHWARZ, anchor='start', italic=True)
    s.text(P(2.2, 0)[0], P(0, 330)[1], 'blank: σ über ε', 13, SCHWARZ, anchor='start')
    s.text(P(2.2, 0)[0], P(0, 330)[1] + 22, fmt('Zuggurt: σ_sr im Riss über ε_sm', 13), 13, BLAU, anchor='start')
    s.text(470, 30, 'b)  Betonstahl, Zuggurt (schematisch)', 15, SCHWARZ, anchor='start', weight='bold')
    s.save('schicht_material')


def bild_zuggurt():
    """Zuggurt zwischen zwei Rissen: Stahl- und Betonspannung entlang des Stabes."""
    s = Svg(820, 420)
    xa, xe = 150, 670
    yb = 90
    # Betonkörper mit Stab und Rissen
    s.add(f'<rect x="{xa - 60}" y="{yb - 30}" width="{xe - xa + 120}" height="60" fill="{KNOTEN}" stroke="none"/>')
    s.line(xa - 60, yb - 30, xe + 60, yb - 30, SCHWARZ, 1.2)
    s.line(xa - 60, yb + 30, xe + 60, yb + 30, SCHWARZ, 1.2)
    s.line(xa - 80, yb, xe + 80, yb, SCHWARZ, 4)
    for x in (xa, xe):
        s.path(f'M {x} {yb - 30} L {x - 4} {yb - 15} L {x + 3} {yb - 3} M {x + 2} {yb + 3} L {x - 3} {yb + 16} L {x + 2} {yb + 30}',
               SCHWARZ, 2.2)
        s.text(x, yb - 40, 'Riss', 13, SCHWARZ)
    s.arrow(xe + 80, yb, xe + 140, yb, ROT, 2.5, head=11)
    s.arrow(xa - 80, yb, xa - 140, yb, ROT, 2.5, head=11)
    s.text(xe + 110, yb - 10, 'F', 16, ROT, italic=True)
    s.dim(xa, xe, yb + 56, 'sr'.replace('sr', 's'), sub='r', ext_from=yb + 32)
    # Stahlspannung
    y0 = 380
    xm = (xa + xe) / 2
    ssr, dss = 170, 70
    s.line(xa - 30, y0, xe + 30, y0, GRAU, 1)
    polyline(s, [(xa, y0 - ssr), (xm, y0 - ssr + dss), (xe, y0 - ssr)], SCHWARZ, 3)
    s.line(xa, y0 - ssr - 30, xa, y0, GRAU, 0.8, dash='4,3')
    s.line(xe, y0 - ssr - 30, xe, y0, GRAU, 0.8, dash='4,3')
    s.text(xa - 6, y0 - ssr + 4, fmt('σ_sr', 15), 15, SCHWARZ, anchor='end', italic=True)
    s.line(xa, y0 - ssr + dss / 2 + 1, xe, y0 - ssr + dss / 2 + 1, BLAU, 1.6, '7,4')
    s.text(xe + 10, y0 - ssr + dss / 2 + 6, fmt('E_s ε_sm', 15), 15, BLAU, anchor='start', italic=True)
    s.text(xm + 70, y0 - ssr + 0.25 * dss - 12, fmt('Steigung 4 τ_b / Ø', 13), 13, SCHWARZ, anchor='start')
    s.text(xa + 90, y0 - ssr + dss * 90 / (xm - xa) + 26, fmt('σ_s(x)', 15), 15, SCHWARZ, anchor='start', italic=True)
    # Betonspannung
    sc = 45
    polyline(s, [(xa, y0), (xm, y0 - sc), (xe, y0)], ROT, 2.6)
    s.text(xm, y0 - sc - 10, fmt('σ_c(x) ≤ f_ctm', 14), 14, ROT, italic=True)
    s.text(xe + 10, y0 + 5, 'x', 15, GRAU, anchor='start', italic=True)
    s.save('zuggurt')



# ======================================================================================
# Kapitel 21: Antwortspektrum
def spektrum_sd(T, a, S, TB, TC, TD, q, a0, beta0=2.5):
    """Bemessungsspektrum mit vier Ästen (EN 1998-1, Gl. 3.13 bis 3.16, ohne Untergrenze)."""
    pl = a * S * beta0 / q
    if T <= TB:
        return a * S * (a0 + T / TB * (beta0 / q - a0))
    if T <= TC:
        return pl
    if T <= TD:
        return pl * TC / T
    return pl * TC * TD / T ** 2


def bild_spektrum():
    """DIN EN 1998-1/NA:2023-11, C-S, S_aP,R = 0,99 m/s²: elastisch (q = 1) und Bemessung (q = 1,5)."""
    s = Svg(880, 360)
    ox, oy, kx, ky = 90, 290, 230, 170      # Ursprung, Pixel je s bzw. je m/s²
    a, S, TB, TC, TD = 0.396, 1.3, 0.1, 0.5, 2.0
    achsen(s, ox, oy, 0, 720, 255, 0, xt='', yt='')
    s.text(ox + 735, oy + 6, 'T [s]', 16, SCHWARZ, anchor='start', italic=True)
    s.text(ox + 8, oy - 240, fmt('S_d [m/s²]', 16), 16, SCHWARZ, anchor='start', italic=True)
    P = lambda T, v: (ox + kx * T, oy - ky * v)
    X = [3.0 * i / 600 for i in range(601)]
    polyline(s, [P(T, spektrum_sd(T, a, S, TB, TC, TD, 1.0, 1.0)) for T in X], GRAU, 2.2, dash='7,5')
    polyline(s, [P(T, spektrum_sd(T, a, S, TB, TC, TD, 1.5, 2 / 3)) for T in X], ROT, 3)
    for T, name in ((TB, 'T_B'), (TC, 'T_C'), (TD, 'T_D')):
        s.line(*P(T, 0), P(T, 0)[0], oy - 230, GRAU, 0.8, dash='3,4')
        s.text(P(T, 0)[0], oy + 26, fmt(name, 16), 16, SCHWARZ, italic=True)
    for T in (1.0, 3.0):
        s.line(*P(T, 0), P(T, 0)[0], oy + 6, SCHWARZ, 1)
        s.text(P(T, 0)[0], oy + 24, f'{T:.0f}', 14)
    for v in (0.5, 1.0):
        s.line(ox - 6, P(0, v)[1], ox, P(0, v)[1], SCHWARZ, 1)
        s.text(ox - 10, P(0, v)[1] + 5, f'{v:.1f}'.replace('.', ','), 14, anchor='end')
    pl = a * S * 2.5 / 1.5
    s.text(*P(0.56, pl + 0.05), fmt('a_g·S·2,5/q = 0,858', 15), 15, ROT, anchor='start', italic=True)
    s.text(*P(0.56, a * S * 2.5 + 0.04), fmt('elastisch (q = 1): a_g·S·2,5 = 1,287', 15), 15, GRAU, anchor='start', italic=True)
    s.text(*P(0.13, 2 / 3 * a * S - 0.1), fmt('2/3·a_g·S', 14), 14, ROT, anchor='start', italic=True)
    s.text(*P(1.25, pl * TC / 1.25 - 0.17), fmt('~ T_C/T', 15), 15, ROT, anchor='start', italic=True)
    s.text(*P(2.2, pl * TC * TD / 2.2 ** 2 - 0.12), fmt('~ T_C·T_D/T²', 15), 15, ROT, anchor='start', italic=True)
    s.text(ox - 60, 350, 'DIN EN 1998-1/NA:2023-11, C-S, S<tspan dy="3" font-size="9">aP,R</tspan><tspan dy="-3"> = 0,99 m/s², γ</tspan>'
           '<tspan dy="3" font-size="9">I</tspan><tspan dy="-3"> = 1,0; rot: Bemessung mit q = 1,5, grau: elastisch</tspan>', 13, GRAU, anchor='start')
    s.save('spektrum')


# Kapitel 22: Energien beim gedämpften Ausschwingen
def bild_energien():
    """Kragarm aus 22.9/22.10 (ω = 15 1/s), Ausschwingen aus 10 mm mit ξ = 5 %, exakte Lösung. Gestapelt in % von E_0:
    E_el, E_kin und als Rest bis 100 % die Dämpfungsarbeit E_D."""
    s = Svg(880, 390)
    ox, oy, kx, ky = 90, 310, 560, 2.5      # Ursprung, Pixel je s bzw. je %
    w, xi = 15.0, 0.05
    wd = w * math.sqrt(1 - xi ** 2)
    T = 2 * math.pi / wd
    t_ende = 3 * T
    n = 600
    P = lambda t, e: (ox + kx * t, oy - ky * e)
    unten, mitte, oben = [], [], []         # Grenzlinien: 0, E_el, E_el + E_kin
    for i in range(n + 1):
        t = t_ende * i / n
        ab = math.exp(-xi * w * t)
        u = ab * (math.cos(wd * t) + xi * w / wd * math.sin(wd * t))      # u/u_0
        v = -ab * w * w / wd * math.sin(wd * t)                          # Geschwindigkeit/u_0
        e_el = 100 * u * u
        e_kin = 100 * (v / w) ** 2
        unten.append(P(t, 0))
        mitte.append(P(t, e_el))
        oben.append(P(t, e_el + e_kin))
    voll = [P(0, 100), P(t_ende, 100)]
    flaeche = lambda a, b: 'M ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in a + b[::-1]) + ' Z'
    s.path(flaeche(oben, voll), 'none', 0, fill='#e3e3e3')
    s.path(flaeche(mitte, oben), 'none', 0, fill='#efb9b0')
    s.path(flaeche(unten, mitte), 'none', 0, fill='#a9bfe3')
    polyline(s, mitte, BLAU, 1.5)
    polyline(s, oben, ROT, 2.5)
    polyline(s, voll, SCHWARZ, 1.5)
    achsen(s, ox, oy, 0, kx * t_ende + 35, 275, 0, xt='', yt='')
    s.text(ox + kx * t_ende + 42, oy + 6, 't', 17, anchor='start', italic=True)
    s.text(ox + 8, oy - 266, fmt('Energie in % von E_0', 15), 15, anchor='start')
    for e in (0, 50, 100):
        s.line(ox - 6, P(0, e)[1], ox, P(0, e)[1], SCHWARZ, 1)
        s.text(ox - 10, P(0, e)[1] + 5, str(e), 14, anchor='end')
    for j in (1, 2, 3):
        rest = 100 * math.exp(-2 * xi * w * j * T)
        x, y = P(j * T, rest)
        s.line(x, oy + 6, x, P(0, 100)[1], GRAU, 0.8, dash='3,4')
        s.circle(x, y, 4, fill=ROT, stroke=ROT)
        s.text(x - 8, y - 12, f'{rest:.0f} %', 15, ROT, anchor='end', halo=True)
        s.text(x, oy + 25, ('' if j == 1 else str(j) + ' ') + 'T', 15, italic=True)
    s.text(*P(1.75 * T, 75), fmt('Dämpfungsarbeit E_D', 16), 16)
    # Legende
    for x, farbe, name in ((ox, '#a9bfe3', 'elastische Energie E_el'), (ox + 260, '#efb9b0', 'kinetische Energie E_kin'),
                           (ox + 520, '#e3e3e3', 'Dämpfungsarbeit E_D')):
        s.add(f'<rect x="{x}" y="{oy + 48}" width="22" height="15" fill="{farbe}" stroke="{GRAU}" stroke-width="0.8"/>')
        s.text(x + 30, oy + 61, fmt(name, 15), 15, anchor='start')
    s.save('energien')


def rollenlager(s, x, y, waagerecht=False):
    """Verschiebliches Lager unter dem Punkt (x, y), waagerecht = hält nur in waagerechter Richtung (Symbol rechts davon)."""
    if waagerecht:
        s.path(f'M {x} {y} L {x + 18} {y - 11} L {x + 18} {y + 11} Z', SCHWARZ, 1.5, '#dddddd')
        s.line(x + 23, y - 14, x + 23, y + 14, SCHWARZ, 1.5)
    else:
        s.path(f'M {x} {y} L {x - 11} {y + 18} L {x + 11} {y + 18} Z', SCHWARZ, 1.5, '#dddddd')
        s.line(x - 14, y + 23, x + 14, y + 23, SCHWARZ, 1.5)


def festlager(s, x, y):
    s.path(f'M {x} {y} L {x - 11} {y + 18} L {x + 11} {y + 18} Z', SCHWARZ, 1.5, '#dddddd')


def bild_starrkoerper():
    """Kinematische Systeme: Gelenkrahmen, Stab auf einem Rollenlager, Lagerkräfte durch einen Punkt."""
    s = Svg(900, 285)
    # a) Rahmen mit vier Gelenken
    xl, xr, yo, yu, u = 50, 210, 70, 190, 34
    s.path(f'M {xl} {yu} L {xl} {yo} L {xr} {yo} L {xr} {yu}', GRAU, 2)
    festlager(s, xl, yu)
    festlager(s, xr, yu)
    s.path(f'M {xl} {yu} L {xl + u} {yo} L {xr + u} {yo} L {xr} {yu}', BLAU, 3.5)
    s.circle(xl + u + 14, yo, 5)
    s.circle(xr + u - 14, yo, 5)
    s.arrow(xl, yo - 16, xl + u, yo - 16, SCHWARZ, 1.5, head=8)
    s.sym(xl + u / 2, yo - 24, 'U', size=16)
    s.text(135, 262, 'a) Gelenkrahmen, 1-fach', 15)
    # b) Stab auf einem Rollenlager, zwei Figuren
    xa, xe, y1, y2 = 330, 530, 85, 180
    for y in (y1, y2):
        s.line(xa, y, xe, y, GRAU, 2)
        rollenlager(s, xa, y)
    s.line(xa + 30, y1, xe + 30, y1, BLAU, 3.5)
    s.arrow(xe, y1 - 14, xe + 30, y1 - 14, SCHWARZ, 1.5, head=8)
    s.text(xa + 100, y1 - 22, 'Figur 1', 14, GRAU)
    s.line(xa, y2, xe, y2 + 34, BLAU, 3.5)
    s.arrow(xe + 14, y2, xe + 14, y2 + 34, SCHWARZ, 1.5, head=8)
    s.text(xa + 100, y2 - 14, 'Figur 2', 14, GRAU)
    s.text(440, 262, 'b) Stab auf einem Rollenlager, 2-fach', 15)
    # c) Lagerkräfte schneiden sich in einem Punkt
    xa, xe, y = 650, 830, 130
    s.line(xa, y, xe, y, GRAU, 2)
    festlager(s, xa, y)
    rollenlager(s, xe, y, waagerecht=True)
    s.line(xa, y, xe, y + 32, BLAU, 3.5)
    s.arrow(xe - 10, y, xe - 10, y + 30, SCHWARZ, 1.5, head=8)
    s.line(xa - 30, y, xe + 55, y, ROT, 1.2, '7 5')
    s.arrow(xa, y - 55, xa, y - 8, ROT, 2)
    s.arrow(xa - 60, y, xa - 8, y, ROT, 2)
    s.arrow(xe + 62, y, xe + 28, y, ROT, 2)
    s.text(745, 262, 'c) 3 Lagerkräfte, trotzdem 1-fach', 15)
    s.save('starrkoerper')


def bild_einflusslinien():
    """Einfeldträger: Einflusslinien für M, V und die linke Auflagerkraft als Biegelinie zu Knick, Sprung und Lagerverschiebung."""
    s = Svg(960, 300)
    y, eta = 110, 84
    for nr, (titel, a) in enumerate((('a) Moment M', 40), ('b) Querkraft V', 360), ('c) Auflagerkraft A', 680))):
        e = a + 240
        r = a + 80                                           # Stelle x = L/3
        if nr == 0:
            punkte = [(a, y), (r, y + eta * 0.8), (e, y)]
        elif nr == 1:
            punkte = [(a, y), (r, y - eta / 3), (r, y + eta * 2 / 3), (e, y)]
        else:
            punkte = [(a, y), (a, y + eta), (e, y)]
        # gefüllte Flächen: positiv (nach unten) blau, negativ rot
        if nr == 1:
            s.path(f'M {a} {y} L {r} {y - eta / 3:.1f} L {r} {y} Z', ROT, 1.2, '#ff9999')
            s.path(f'M {r} {y} L {r} {y + eta * 2 / 3:.1f} L {e} {y} Z', BLAU, 1.2, '#a6dcff')
        else:
            s.path('M ' + ' L '.join(f'{px:.1f} {pz:.1f}' for px, pz in punkte) + ' Z', BLAU, 1.2, '#a6dcff')
        s.line(a, y, e, y, SCHWARZ, 4)
        s.line(a + 12, y + 7, e - 12, y + 7, GRAU, 1, '6 5')
        festlager(s, a, y)
        rollenlager(s, e, y)
        if nr < 2:
            s.line(r, y - 10, r, y + 10, SCHWARZ, 2)
        # wandernde Last 1
        p = a + 165
        s.arrow(p, y - 62, p, y - 5, ROT, 3, head=12)
        s.text(p + 10, y - 48, '1', 16, ROT, 'start')
        if nr == 0:
            s.text(r, y + eta * 0.8 + 20, 'x (L − x)/L', 15)
            s.text(r + 6, y + eta * 0.8 - 26, 'Δφ = 1', 14, anchor='middle')
        elif nr == 1:
            s.text(r - 8, y - eta / 3 - 6, '−x/L', 15, anchor='end')
            s.text(r + 6, y + eta * 2 / 3 + 20, '(L − x)/L', 15)
            s.text(r + 8, y + 32, 'Δw = 1', 14, anchor='start')
        else:
            s.text(a + 6, y + eta + 20, '1', 15)
            s.text(a + 20, y + 40, 'w = 1', 14, anchor='start')
        if nr < 2:
            s.dim(a, r, 245, 'x')
        s.text((a + e) / 2, 285, titel, 16)
    s.save('einflusslinien')


if __name__ == '__main__':
    bild_stab_uebersicht()
    bild_stabendgroessen()
    bild_schnittgroessen()
    bild_kinematik()
    bild_verformungsanteile()
    bild_drehung()
    bild_gedrehtes_lager()
    bild_starres_ende()
    bild_gelenk_starr()
    bild_kraefte_starr()
    bild_lastarten()
    bild_einzellast()
    bild_bettung()
    bild_starr_momente()
    bild_th2_schnitt()
    bild_imperfektionen()
    bild_eigenformen()
    bild_nur_zug()
    bild_inzidenz()
    bild_laengsstab()
    bild_transformation_punkt()
    bild_vorspannung_zustaende()
    bild_sigma_epsilon()
    bild_federgelenk()
    bild_kennlinien()
    bild_hysterese()
    bild_fliessgelenke()
    print('Umhüllende:', bild_umhuellende())
    bild_bauzustand_gelenk()
    bild_boden_schicht()
    bild_boden_element()
    bild_boden_fe()
    bild_schicht_querschnitt()
    bild_ansatz_u()
    bild_ansatz_w()
    bild_blase_beispiel()
    bild_int_punkte()
    bild_schicht_material()
    bild_zuggurt()
    bild_spektrum()
    bild_energien()
    bild_starrkoerper()
    bild_einflusslinien()
    print('SVG geschrieben')
