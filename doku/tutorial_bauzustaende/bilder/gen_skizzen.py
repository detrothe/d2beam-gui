# Skizzen für das Tutorial „Bauzustände“ (SVG). Aufruf: python3 gen_skizzen.py
import os
HIER = os.path.dirname(os.path.abspath(__file__))
SCHRIFT = 'font-family="DejaVu Sans, Arial, sans-serif"'


def lager(x, y, fest=True):
    s = f'<path d="M{x},{y} l-9,15 h18 z" fill="#fff" stroke="#000" stroke-width="1.5"/>'
    s += f'<line x1="{x - 13}" y1="{y + 15}" x2="{x + 13}" y2="{y + 15}" stroke="#000" stroke-width="1.5"/>'
    if not fest:
        s += f'<line x1="{x - 13}" y1="{y + 19}" x2="{x + 13}" y2="{y + 19}" stroke="#000" stroke-width="1.5"/>'
    return s


def last(x1, x2, y, h, text, farbe="#c9cde6"):
    s = f'<rect x="{x1}" y="{y - h}" width="{x2 - x1}" height="{h}" fill="{farbe}" stroke="#555" stroke-width="1"/>'
    n = int((x2 - x1) / 30)
    for i in range(n + 1):
        x = x1 + i * (x2 - x1) / n
        s += f'<line x1="{x:.1f}" y1="{y - h}" x2="{x:.1f}" y2="{y - 3}" stroke="#555" stroke-width="1"/>'
        s += f'<path d="M{x:.1f},{y} l-3,-6 h6 z" fill="#555"/>'
    s += f'<rect x="{x1 + 0.25 * (x2 - x1) - 55}" y="{y - h / 2 - 10}" width="110" height="20" fill="{farbe}"/>'
    s += f'<text x="{x1 + 0.25 * (x2 - x1)}" y="{y - h / 2 + 5}" text-anchor="middle" font-size="14" fill="#a00000" {SCHRIFT}>{text}</text>'
    return s


def parabel(x1, x2, y, f, farbe="#7fd4fa"):
    # Momentenlinie (positiv nach unten), Höhe f in Pixeln
    pts = []
    for i in range(41):
        t = i / 40
        pts.append(f"{x1 + t * (x2 - x1):.1f},{y + 4 * f * t * (1 - t):.1f}")
    return f'<polygon points="{x1},{y} {" ".join(pts)} {x2},{y}" fill="{farbe}" stroke="#447" stroke-width="1"/>'


def zweifeld(x0, y, L, fA, fB, MB, farbe_pos="#7fd4fa", farbe_neg="#ff8080"):
    # Momentenlinie Durchlaufträger 2 × L unter Gleichlast: M(x) = q x (L - x)/2 - MB x/L (in Pixeln skaliert)
    s = ""
    for feld in (0, 1):
        pts = []
        for i in range(81):
            t = i / 80
            xx = t if feld == 0 else 1 - t
            m = fA * 4 * xx * (1 - xx) - MB * xx   # Pixel, positiv nach unten
            pts.append((x0 + (feld + t) * L, y + m))
        poly = " ".join(f"{px:.1f},{py:.1f}" for px, py in pts)
        s += f'<polygon points="{x0 + feld * L},{y} {poly} {x0 + (feld + 1) * L},{y}" fill="{farbe_pos}" stroke="#447" stroke-width="1"/>'
    # negativer Teil rot übermalen (Bereich über der Achse)
    s += f'<clipPath id="oben{int(y)}"><rect x="{x0}" y="{y - 200}" width="{2 * L}" height="200"/></clipPath>'
    s2 = s.replace(f'fill="{farbe_pos}"', f'fill="{farbe_neg}"')
    return s + f'<g clip-path="url(#oben{int(y)})">{s2}</g>'


def bauablauf():
    W, H = 760, 600
    L = 300
    x0 = 80
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         f'<rect width="{W}" height="{H}" fill="#fff"/>']
    # Phase 1
    y = 120
    s.append(f'<text x="20" y="30" font-size="17" font-weight="bold" {SCHRIFT}>Bauphase 1: Fertigteile verlegt, Decke betoniert</text>')
    s.append(f'<text x="20" y="52" font-size="14" {SCHRIFT}>Zwei Einfeldträger, über der Mittelstütze nur ein Gelenk</text>')
    s.append(last(x0, x0 + 2 * L, y - 4, 30, "g1 = 10 kN/m"))
    s.append(f'<line x1="{x0}" y1="{y}" x2="{x0 + L - 6}" y2="{y}" stroke="#000" stroke-width="5"/>')
    s.append(f'<line x1="{x0 + L + 6}" y1="{y}" x2="{x0 + 2 * L}" y2="{y}" stroke="#000" stroke-width="5"/>')
    s.append(f'<circle cx="{x0 + L}" cy="{y}" r="6" fill="#fff" stroke="#000" stroke-width="2"/>')
    s.append(lager(x0, y + 3) + lager(x0 + L, y + 3, False) + lager(x0 + 2 * L, y + 3, False))
    y2 = y + 50
    s.append(parabel(x0, x0 + L, y2, 40) + parabel(x0 + L, x0 + 2 * L, y2, 40))
    s.append(f'<line x1="{x0}" y1="{y2}" x2="{x0 + 2 * L}" y2="{y2}" stroke="#000" stroke-width="1.5"/>')
    s.append(f'<text x="{x0 + L / 2}" y="{y2 + 60}" text-anchor="middle" font-size="14" {SCHRIFT}>45 kNm</text>')
    s.append(f'<text x="{x0 + 1.5 * L}" y="{y2 + 60}" text-anchor="middle" font-size="14" {SCHRIFT}>45 kNm</text>')
    s.append(f'<text x="{x0 + L}" y="{y2 - 8}" text-anchor="middle" font-size="14" {SCHRIFT}>M<tspan baseline-shift="sub" font-size="10">B</tspan> = 0</text>')
    s.append(f'<text x="{x0 + 2 * L + 20}" y="{y2 + 20}" font-size="15" font-style="italic" {SCHRIFT}>M</text>')
    # Phase 2
    y = 370
    s.append(f'<text x="20" y="285" font-size="17" font-weight="bold" {SCHRIFT}>Bauphase 2: Fuge vergossen, dann Ausbau</text>')
    s.append(f'<text x="20" y="307" font-size="14" {SCHRIFT}>Jetzt ein Durchlaufträger – er trägt nur die neue Last g2</text>')
    s.append(last(x0, x0 + 2 * L, y - 4, 30, "g2 = 10 kN/m", "#d9e8c9"))
    s.append(f'<line x1="{x0}" y1="{y}" x2="{x0 + 2 * L}" y2="{y}" stroke="#000" stroke-width="5"/>')
    s.append(f'<rect x="{x0 + L - 8}" y="{y - 8}" width="16" height="16" fill="#888" stroke="#000"/>')
    s.append(lager(x0, y + 3) + lager(x0 + L, y + 3, False) + lager(x0 + 2 * L, y + 3, False))
    y2 = y + 100
    s.append(zweifeld(x0, y2, L, 40, 0, 40))
    s.append(f'<line x1="{x0}" y1="{y2}" x2="{x0 + 2 * L}" y2="{y2}" stroke="#000" stroke-width="1.5"/>')
    s.append(f'<text x="{x0 + L + 8}" y="{y2 - 46}" font-size="14" {SCHRIFT}>M<tspan baseline-shift="sub" font-size="10">B</tspan> = −45 kNm</text>')
    s.append(f'<text x="{x0 + 2 * L + 20}" y="{y2 + 20}" font-size="15" font-style="italic" {SCHRIFT}>ΔM</text>')
    s.append(f'<text x="20" y="{H - 20}" font-size="14" {SCHRIFT}>Am Ende: M<tspan baseline-shift="sub" font-size="10">B</tspan> = 0 + (−45) = −45 kNm.  '
             f'Alles auf einmal am Durchlaufträger gerechnet: −90 kNm.</text>')
    s.append('</svg>')
    open(os.path.join(HIER, "bauablauf.svg"), "w").write("\n".join(s))


def einspannung(x, y, h=50):
    # Wand links vom Punkt (x, y), schraffiert
    s = f'<rect x="{x - 14}" y="{y - h / 2}" width="14" height="{h}" fill="#ddd" stroke="none"/>'
    s += f'<line x1="{x}" y1="{y - h / 2}" x2="{x}" y2="{y + h / 2}" stroke="#000" stroke-width="2"/>'
    for i in range(5):
        yy = y - h / 2 + i * h / 5
        s += f'<line x1="{x}" y1="{yy:.1f}" x2="{x - 12}" y2="{yy + 10:.1f}" stroke="#000" stroke-width="1"/>'
    return s


def momentenflaeche(x0, y, L, f, n=80, farbe_pos="#7fd4fa", farbe_neg="#ff8080", name="m"):
    # Momentenfläche aus f(t), t = 0 … 1, Pixel positiv nach unten; negativer Teil (oberhalb) rot
    pts = " ".join(f"{x0 + i / n * L:.1f},{y + f(i / n):.1f}" for i in range(n + 1))
    poly = f'<polygon points="{x0},{y} {pts} {x0 + L},{y}" stroke="#447" stroke-width="1"'
    s = f'<clipPath id="{name}o"><rect x="{x0 - 5}" y="{y - 300}" width="{L + 10}" height="300"/></clipPath>'
    s += f'<clipPath id="{name}u"><rect x="{x0 - 5}" y="{y}" width="{L + 10}" height="300"/></clipPath>'
    s += f'<g clip-path="url(#{name}o)">{poly} fill="{farbe_neg}"/></g><g clip-path="url(#{name}u)">{poly} fill="{farbe_pos}"/></g>'
    return s


def gelenk(x, y):
    return f'<circle cx="{x}" cy="{y}" r="5" fill="#fff" stroke="#000" stroke-width="2"/>'


def kragarm_mit_spriesse():
    W, H = 760, 700
    L, x0, sk = 400, 110, 1.3          # 4 m = 400 px, Momente 1,3 px je kNm
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         f'<rect width="{W}" height="{H}" fill="#fff"/>']
    # Bauzustand: Sprieße steht
    y = 100
    s.append(f'<text x="20" y="30" font-size="17" font-weight="bold" {SCHRIFT}>Bauzustand: Sprieße steht, Platte wird betoniert</text>')
    s.append(f'<text x="20" y="52" font-size="14" {SCHRIFT}>Einseitig eingespannter Träger – statisch unbestimmt</text>')
    s.append(last(x0, x0 + L, y - 4, 30, "g = 10 kN/m"))
    s.append(einspannung(x0, y))
    s.append(f'<line x1="{x0}" y1="{y}" x2="{x0 + L}" y2="{y}" stroke="#000" stroke-width="5"/>')
    s.append(f'<line x1="{x0 + L}" y1="{y + 6}" x2="{x0 + L}" y2="{y + 100}" stroke="#555" stroke-width="3"/>')
    s.append(gelenk(x0 + L, y + 6) + gelenk(x0 + L, y + 100) + lager(x0 + L, y + 105))
    s.append(f'<text x="{x0 + L + 14}" y="{y + 60}" font-size="14" {SCHRIFT}>Sprieße, Kraft 15 kN</text>')
    y2 = y + 190
    s.append(momentenflaeche(x0, y2, L, lambda t: sk * (-20 + 25 * 4 * t - 5 * (4 * t) ** 2), name="m1"))
    s.append(f'<line x1="{x0}" y1="{y2}" x2="{x0 + L}" y2="{y2}" stroke="#000" stroke-width="1.5"/>')
    s.append(f'<text x="{x0 - 8}" y="{y2 - 30}" text-anchor="end" font-size="14" {SCHRIFT}>−20 kNm</text>')
    s.append(f'<text x="{x0 + 0.625 * L}" y="{y2 + 34}" text-anchor="middle" font-size="14" {SCHRIFT}>+11,3 kNm</text>')
    s.append(f'<text x="{x0 + L + 20}" y="{y2 + 5}" font-size="15" font-style="italic" {SCHRIFT}>M</text>')
    # Endzustand: Sprieße ausgebaut, ihre Kraft wird zur Last
    y = 450
    s.append(f'<text x="20" y="{y - 80}" font-size="17" font-weight="bold" {SCHRIFT}>Sprieße ausgebaut</text>')
    s.append(f'<text x="20" y="{y - 50}" font-size="14" {SCHRIFT}>Kragträger – statisch bestimmt.</text>')
    s.append(f'<text x="20" y="{y - 28}" font-size="14" {SCHRIFT}>Die Sprießenkraft wirkt jetzt als Last an der Spitze.</text>')
    s.append(einspannung(x0, y))
    s.append(f'<line x1="{x0}" y1="{y}" x2="{x0 + L}" y2="{y}" stroke="#000" stroke-width="5"/>')
    s.append(f'<line x1="{x0 + L}" y1="{y - 60}" x2="{x0 + L}" y2="{y - 12}" stroke="#a00000" stroke-width="3"/>')
    s.append(f'<path d="M{x0 + L},{y - 3} l-7,-13 h14 z" fill="#a00000"/>')
    s.append(f'<text x="{x0 + L + 12}" y="{y - 30}" font-size="14" fill="#a00000" {SCHRIFT}>15 kN</text>')
    s.append(f'<text x="{x0 + L / 2}" y="{y + 24}" text-anchor="middle" font-size="13" fill="#555" {SCHRIFT}>(g = 10 kN/m bleibt stehen)</text>')
    y2 = y + 150
    s.append(momentenflaeche(x0, y2, L, lambda t: sk * (-5 * (4 - 4 * t) ** 2), name="m2"))
    s.append(f'<line x1="{x0}" y1="{y2}" x2="{x0 + L}" y2="{y2}" stroke="#000" stroke-width="1.5"/>')
    s.append(f'<text x="{x0 - 8}" y="{y2 - 90}" text-anchor="end" font-size="14" {SCHRIFT}>−80 kNm</text>')
    s.append(f'<text x="{x0 + L + 20}" y="{y2 + 5}" font-size="15" font-style="italic" {SCHRIFT}>M</text>')
    s.append(f'<text x="20" y="{H - 20}" font-size="14" {SCHRIFT}>Am Ende: M<tspan baseline-shift="sub" font-size="10">A</tspan> = −20 + (−15 · 4) = −80 kNm '
             f'= −g L²/2 – genau wie alles auf einmal am Kragträger.</text>')
    s.append('</svg>')
    open(os.path.join(HIER, "kragarm_spriesse.svg"), "w").write("\n".join(s))


def pfeil(x, y, laenge, text, nach_unten=True, farbe="#c00000", links=False):
    # Kraftpfeil mit Spitze bei (x, y); nach_unten: Pfeil kommt von oben
    if nach_unten:
        s = f'<line x1="{x}" y1="{y - laenge}" x2="{x}" y2="{y - 10}" stroke="{farbe}" stroke-width="2.5"/>'
        s += f'<path d="M{x},{y} l-6,-12 h12 z" fill="{farbe}"/>'
        ty = y - laenge + 4
    else:
        s = f'<line x1="{x}" y1="{y - 10}" x2="{x}" y2="{y - laenge}" stroke="{farbe}" stroke-width="2.5"/>'
        s += f'<path d="M{x},{y - laenge - 2} l-6,12 h12 z" fill="{farbe}"/>'
        ty = y - laenge + 14
    anker, dx = ("end", -8) if links else ("start", 8)
    s += f'<text x="{x + dx}" y="{ty}" text-anchor="{anker}" font-size="13" fill="{farbe}" {SCHRIFT}>{text}</text>'
    return s


def einspannung_unten(x, y):
    s = f'<line x1="{x - 14}" y1="{y}" x2="{x + 14}" y2="{y}" stroke="#000" stroke-width="2"/>'
    for i in range(5):
        xx = x - 14 + i * 7
        s += f'<line x1="{xx}" y1="{y}" x2="{xx - 6}" y2="{y + 8}" stroke="#000" stroke-width="1"/>'
    return s


def rahmen_bauablauf():
    W, H = 780, 790
    Lp, Hp = 200, 120                  # 6 m und 3,5 m in Pixeln
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         f'<rect width="{W}" height="{H}" fill="#fff"/>']
    grau = 'stroke="#999" stroke-width="2.5" stroke-dasharray="7,4"'

    def feld(ox, oy, titel, zeile2, stufe):
        # stufe 1: EG betonieren, 2: EG ausgeschalt, 3: OG betonieren, 4: OG ausgeschalt
        t = [f'<text x="{ox}" y="{oy}" font-size="15" font-weight="bold" {SCHRIFT}>{titel}</text>',
             f'<text x="{ox}" y="{oy + 19}" font-size="13" {SCHRIFT}>{zeile2}</text>']
        x0, yb = ox + 70, oy + 345           # Fußpunkt links
        xa, xb, xm = x0, x0 + Lp, x0 + Lp / 2
        y1, y2 = yb - Hp, yb - 2 * Hp
        t.append(einspannung_unten(xa, yb) + einspannung_unten(xb, yb))
        t.append(f'<line x1="{xa}" y1="{yb}" x2="{xa}" y2="{y1}" stroke="#000" stroke-width="4"/>')
        t.append(f'<line x1="{xb}" y1="{yb}" x2="{xb}" y2="{y1}" stroke="#000" stroke-width="4"/>')
        if stufe == 1:   # Schalung und Stütze EG (nur zur Anschauung), Frischbeton als Knotenlasten
            t.append(f'<line x1="{xa + 4}" y1="{y1 + 6}" x2="{xb - 4}" y2="{y1 + 6}" {grau}/>')
            t.append(f'<line x1="{xm}" y1="{y1 + 8}" x2="{xm}" y2="{yb}" {grau}/>')
            t.append(f'<rect x="{xa + 4}" y="{y1 - 6}" width="{Lp - 8}" height="10" fill="#ddd" stroke="#999"/>')
            t.append(pfeil(xa, y1, 55, "33,75", links=True) + pfeil(xb, y1, 55, "33,75"))
        else:
            t.append(f'<line x1="{xa}" y1="{y1}" x2="{xb}" y2="{y1}" stroke="#000" stroke-width="5"/>')
        if stufe == 2:
            t.append(last(xa, xb, y1 - 4, 22, "q = 30 kN/m").replace('font-size="14"', 'font-size="12"'))
            t.append(pfeil(xa, y1 + 60, 50, "33,75", nach_unten=False, links=True) + pfeil(xb, y1 + 60, 50, "33,75", nach_unten=False))
        if stufe >= 3:
            t.append(f'<line x1="{xa}" y1="{y1}" x2="{xa}" y2="{y2}" stroke="#000" stroke-width="4"/>')
            t.append(f'<line x1="{xb}" y1="{y1}" x2="{xb}" y2="{y2}" stroke="#000" stroke-width="4"/>')
        if stufe == 3:
            t.append(f'<line x1="{xa + 4}" y1="{y2 + 6}" x2="{xb - 4}" y2="{y2 + 6}" {grau}/>')
            t.append(f'<line x1="{xm}" y1="{y2 + 8}" x2="{xm}" y2="{y1 - 3}" {grau}/>')
            t.append(f'<rect x="{xa + 4}" y="{y2 - 6}" width="{Lp - 8}" height="10" fill="#ddd" stroke="#999"/>')
            t.append(pfeil(xa, y2, 45, "33,75", links=True) + pfeil(xb, y2, 45, "33,75"))
            t.append(pfeil(xm + 0, y1, 45, "112,5").replace(f'x="{xm + 8}"', f'x="{xm + 8}"'))
        if stufe == 4:
            t.append(f'<line x1="{xa}" y1="{y2}" x2="{xb}" y2="{y2}" stroke="#000" stroke-width="5"/>')
            t.append(last(xa, xb, y2 - 4, 22, "q = 30 kN/m").replace('font-size="14"', 'font-size="12"'))
            t.append(pfeil(xa, y2 + 60, 50, "33,75", nach_unten=False, links=True) + pfeil(xb, y2 + 60, 50, "33,75", nach_unten=False))
            t.append(pfeil(xm, y1 + 60, 50, "112,5", nach_unten=False))
        return "".join(t)

    s.append(feld(20, 30, "B1: Betonieren EG", "Frischbeton auf Schalung → Knotenlasten (LF 1)", 1))
    s.append(feld(410, 30, "B2, B3: Erhärten, Ausschalen EG", "Riegel einbauen; LF 1 · (−1) + LF 2", 2))
    s.append(feld(20, 400, "B4: Betonieren OG", "OG-Stiele einbauen; LF 3 (Stütze auf EG-Riegel)", 3))
    s.append(feld(410, 400, "B5, B6: Erhärten, Ausschalen OG", "OG-Riegel einbauen; LF 3 · (−1) + LF 4", 4))
    s.append(f'<text x="20" y="{H - 8}" font-size="12" fill="#666" {SCHRIFT}>grau gestrichelt: Schalung und Stütze, nur zur Anschauung – im Modell stehen nur ihre Kräfte (in kN)</text>')
    s.append('</svg>')
    open(os.path.join(HIER, "rahmen_bauablauf.svg"), "w").write("\n".join(s))


def schalung_lasten():
    W, H = 560, 230
    x0, L, y = 60, 440, 80
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         f'<rect width="{W}" height="{H}" fill="#fff"/>']
    s.append(last(x0, x0 + L, y - 4, 26, "q = 30 kN/m"))
    s.append(f'<line x1="{x0}" y1="{y}" x2="{x0 + L}" y2="{y}" stroke="#555" stroke-width="5"/>')
    s.append(lager(x0, y + 3) + lager(x0 + L / 2, y + 3, False) + lager(x0 + L, y + 3, False))
    for x, t in ((x0, "33,75 kN"), (x0 + L / 2, "112,5 kN"), (x0 + L, "33,75 kN")):
        s.append(f'<text x="{x}" y="{y + 45}" text-anchor="middle" font-size="14" fill="#c00000" {SCHRIFT}>{t}</text>')
    s.append(f'<text x="{x0}" y="{y + 65}" text-anchor="middle" font-size="12" {SCHRIFT}>Stielkopf</text>')
    s.append(f'<text x="{x0 + L / 2}" y="{y + 65}" text-anchor="middle" font-size="12" {SCHRIFT}>Stütze</text>')
    s.append(f'<text x="{x0 + L}" y="{y + 65}" text-anchor="middle" font-size="12" {SCHRIFT}>Stielkopf</text>')
    s.append(f'<text x="{x0 + L / 4}" y="{y + 90}" text-anchor="middle" font-size="13" {SCHRIFT}>3 m</text>')
    s.append(f'<text x="{x0 + 3 * L / 4}" y="{y + 90}" text-anchor="middle" font-size="13" {SCHRIFT}>3 m</text>')
    s.append(f'<text x="{W / 2}" y="{H - 10}" text-anchor="middle" font-size="13" {SCHRIFT}>Stielköpfe: 3/8 · 30 · 3 = 33,75 kN,   Stütze: 10/8 · 30 · 3 = 112,5 kN</text>')
    s.append('</svg>')
    open(os.path.join(HIER, "schalung_lasten.svg"), "w").write("\n".join(s))


bauablauf()
print("bauablauf.svg")
kragarm_mit_spriesse()
print("kragarm_spriesse.svg")
rahmen_bauablauf()
print("rahmen_bauablauf.svg")
schalung_lasten()
print("schalung_lasten.svg")
