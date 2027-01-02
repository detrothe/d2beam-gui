#!/usr/bin/env python3
"""Katalog des App-Tests als PDF: alle Tests nach Themen, mit kurzer Beschreibung (aus README.md), den Prüfungen
mit Soll- und Istwert (aus pruefen.py und einem Lauf von lauf.sh) und verlinktem Inhaltsverzeichnis.

Aufruf: python3 scripts/apptest/katalog.py [ordner]     (Standard: neu, also ergebnisse/neu/)
Ausgabe: scripts/apptest/katalog/App_Test_Katalog.pdf (XeLaTeX über pandoc)
"""
import datetime
import glob
import os
import re
import shutil
import subprocess
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import pruefen  # noqa: E402

# Themen mit Kurztitel je README-Zeile (Schlüssel wie in der ersten Spalte der Tabelle)
THEMEN = [
    ("Stabwerk linear, Theorie I. Ordnung", [
        ("t1", "Längsverschiebung bei trapezförmiger Längslast"),
        ("t2", "Lastart 4 (x-Projektion) mit starrem Ende"),
        ("t4, t5", "Vorgegebene Knotenverdrehung mit starrem Ende bzw. Momentengelenk"),
        ("t33", "Knoten, an denen nur Fachwerkstäbe hängen"),
        ("t95", "Querschnittsart Polygon"),
    ]),
    ("Lastfälle, Extremwerte und Umhüllende", [
        ("t50", "Lastfall-Kategorien nach EC 0"),
        ("t13", "Extremwerte Th. I. O."),
        ("t14", "Extremwerte Th. II. O."),
        ("t15", "Extremwerte bei Bettung"),
        ("t34", "Umhüllende über Kombinationen"),
    ]),
    ("Theorie II. Ordnung und Knicken", [
        ("t3", "Th. II. O. mit Kombinationsfaktor"),
        ("t6–t8", "Th. II. O. mit Stabvorverformung und Elementteilung"),
        ("t9", "Knickeigenwerte mit GSL- und ARPACK-Löser"),
        ("t12", "Rahmen Th. II. O. mit Schiefstellung aus der 1. Eigenform"),
        ("t12b, t12c", "Rahmen t12 mit den Eigenwertlösern GSL und Simultane Vektoriteration"),
        ("t16", "Geneigter Rahmen Th. II. O. mit Stabvorverformung"),
        ("t58", "Stabvorverformung über mehrere Stäbe (Strang)"),
        ("t77", "Th. II. O. in Laststufen"),
    ]),
    ("Starre Stabenden", [
        ("t72", "Verformungsfiguren bei starren Stabenden"),
        ("t73", "Starre Stabenden im Zeitverlauf"),
        ("t74", "Starre Stabenden an gedrehten Lagern"),
        ("t76", "Starre Stabenden bei Bauzuständen"),
        ("t78", "Abtriebskraft an starren Stabenden, Th. II. O."),
        ("t79", "Stabvorverformung an starren Stabenden, Th. II. O."),
        ("t80", "Starre Stabenden in Knickfigur, Schiefstellung und Eigenform"),
    ]),
    ("Kinematische Systeme", [
        ("t87", "Kinematische Systeme: Starrkörperbewegungen"),
        ("t90", "Hinweis bei unsinnig großen Verschiebungen (fast kinematisch)"),
    ]),
    ("Elastische Bettung", [
        ("t47", "Schubbettung (Zwei-Parameter-Modell): Endfeder, Bodenstäbe, Knicken"),
        ("t48", "Bettung und Schubbettung beim Schichtenstab"),
        ("t49", "Kriechen mit Bettung: der Boden kriecht nicht"),
        ("t75", "Bodenpressung bei Kombinationen"),
    ]),
    ("Federgelenke (linear)", [
        ("t17", "Federgelenke linear: Drehfeder, Querkraft- und Normalkraftfeder"),
        ("t18", "Federgelenke mit Th. II. O., Knicken und Dynamik"),
    ]),
    ("Nichtlineare Federn und Lager", [
        ("t19", "Fließgelenke"),
        ("t20", "M-N-Interaktion"),
        ("t21", "Polygon-Kennlinien"),
        ("t22", "Knotenfedern nichtlinear"),
        ("t26", "Starre Lager mit Ausfall"),
    ]),
    ("Nichtlineare Berechnung: Ausfall, Laststeigerung, Wegsteuerung, Hysterese", [
        ("t11", "Fachwerk mit Diagonalen „nur Zug“"),
        ("t25", "Lasten auf ausgefallenen Stäben"),
        ("t23", "Laststeigerung bis zur Traglast"),
        ("t24", "Wegsteuerung über den Höchstwert"),
        ("t27", "Hysterese und zyklischer Pushover"),
    ]),
    ("Dynamik: Eigenfrequenzen", [
        ("t10", "Eigenfrequenzen ohne und mit Drehträgheit"),
        ("t51", "Massen aus Lasten"),
        ("t61", "Dynamik mit Normalkraft (K − K\\_G)"),
        ("t81", "Dynamik: Meldung bei System ohne Masse"),
        ("t82", "Dynamik: mehr Eigenformen verlangt als möglich"),
        ("t85", "Eigenwerte: Sturm-Kontrolle für ARPACK und Vektoriteration"),
        ("t86", "Eigenwerte: Aufwärmen der Löser nach dem Laden"),
    ]),
    ("Dynamik: Zeitverlauf", [
        ("t28", "Zeitverlauf linear modal"),
        ("t29", "Zeitverlauf nichtlinear (FNA)"),
        ("t32", "Zeitverlauf am Ende einer Kette mit Bauphasen bzw. Kriechen"),
        ("t66", "Zeitintegration am vollen System (Newmark, HHT-α)"),
        ("t67", "Zeitintegration mit nichtlinearen Federn"),
        ("t68", "Zeitintegration mit Stoßkörper"),
        ("t69", "Zeitintegration mit zentralen Differenzen"),
        ("t70", "Zeitintegration: P-Δ mit N(t), abhebende Lager"),
        ("t71", "Kraftanregung mit Elementlasten"),
        ("t96", "Künstliches Beben aus dem Antwortspektrum"),
        ("t97", "Energien beim modalen Zeitverlauf"),
        ("t98", "M-N-Interaktion im Zeitverlauf mit N aus der Kraftanregung"),
        ("t99", "Massen aus Lasten mit Bauablauf"),
        ("t100", "Hinweis auf große Verschiebungen und sehr kleine Eigenfrequenz"),
        ("t101", "Wegsteuerung nach Th. II. O."),
        ("t102", "Th. II. O. gegen die exakte Lösung nach Rubin"),
        ("t103", "Turm nach Rubin (Bautechnik 1999)"),
        ("t104", "Rubin-Stab: exakte Lösung ohne Elementteilung"),
        ("t105", "Rubin-Stab: Knicklast und Schiefstellung ohne Elementteilung"),
        ("t106", "Rubin-Stab: veränderliche Normalkraft ohne Elementteilung"),
        ("t107", "Rubin-Stab: Eigenfrequenzen ohne Elementteilung"),
        ("t108", "Rubin-Stab: veränderlicher Querschnitt (Voute)"),
        ("t109", "Rubin-Stab: Eigenfrequenzen mit veränderlichem Querschnitt"),
        ("t110", "Laststeigerung nach Th. II. O. mit linearem Material"),
        ("t111", "Laststeigerung: Neigung und Durchbiegung im Stab"),
        ("t112", "Rubin-Stab mit Bewehrung"),
        ("t113", "Elementlast Versetzung"),
        ("t114", "Einflusslinien"),
        ("t115", "Auswertung der Einflusslinien: Gleichlast und Lastzug"),
        ("t116", "Einflusslinien für Verformungen"),
        ("t117", "Wandernde Last"),
        ("t118", "I-Querschnitt, Rohr, Vollkreis"),
        ("t119", "Rubin-Stab: Voute mit I-Querschnitt, konisches Rohr"),
        ("t120", "Rubin-Stab: Voute mit gerader Ober- oder Unterkante"),
        ("t121", "Rubin-Stab: Versatz der Schwerachse mit eigenen Werten"),
        ("t122", "Versatz der Schwerachse nach Theorie II. Ordnung"),
        ("t83", "Stoßkörper in der Animation, Achsen der Zeitverlaufsdiagramme"),
        ("t84", "Überschrift der Zeitverlaufseingabe im PDF"),
        ("t88", "Zeitverlauf: Trägheitskräfte der Stabmasse in den Schnittgrößen"),
        ("t91", "Zeitverlauf: kurze Ausgabe mit Extremwerten, Export als CSV und JSON"),
        ("t92", "Dialog Zeitverlauf: Hilfe zur Rayleigh-Dämpfung mit Diagramm"),
    ]),
    ("Dynamik: Antwortspektrum", [
        ("t54", "Antwortspektrum: Spektren, Ersatzkraftverfahren, multimodal"),
        ("t123", "Antwortspektrum: freies Spektrum mit vier Ästen, eigene Norm"),
        ("t55", "Erdbeben mit Bauablauf und Umhüllender"),
        ("t56", "Verschiebungen d\\_s, Stockwerksverschiebung und θ"),
        ("t57", "Vertikalkomponente multimodal, Kombination der Richtungen"),
        ("t89", "Multimodales Antwortspektrum: Trägheitskräfte der Stabmasse"),
        ("t93", "Ersatzkraftverfahren: Vertikalkomponente als eigener Lastfall"),
    ]),
    ("Bauzustände, Kriechen und Schwinden", [
        ("t30", "Bauzustände"),
        ("t127", "Bauphasen beim Bernoulli- und Schichtenstab"),
        ("t128", "Einbau an einen verschobenen Knoten nach Theorie II. Ordnung"),
        ("t129", "Kriechen und Schwinden beim Schichtenstab"),
        ("t133", "Spannglied im Verbund mit Bauphasen"),
        ("t134", "Spannglied ohne Verbund mit Bauphasen, Kriechen, Schwinden und Relaxation"),
        ("t132", "Spannglied mit Kriechen, Schwinden und Relaxation beim Schichtenstab"),
        ("t131", "Kriechen und Schwinden beim Schichtenstab mit Rissen"),
        ("t130", "Temperatur beim Stab mit Bewehrung und Spannglied"),
        ("t31", "Kriechen und Schwinden nach EC 2"),
        ("t124", "Zeitabhängige Verluste: Kriechen, Schwinden und Relaxation mit Stahl"),
        ("t125", "Hinweis zu hoher Betondruckspannung beim Kriechen"),
        ("t126", "Nichtlineares Kriechen nach EN 1992-1-1, Gl. (3.7)"),
        ("t52", "Faktor auf den Bauablauf nach Kategorie"),
    ]),
    ("Schichtenstab linear: Schnittgrößen, Spannungen, Zustand II", [
        ("t35", "Schichtenstab linear, Th. I. O."),
        ("t36", "Hauptspannungen und Risse im Schichtenstab"),
        ("t37", "Zustand II als Nachlauf"),
    ]),
    ("Schichtenstab: Theorie II. Ordnung und Dynamik", [
        ("t38", "Schichtenstab Th. II. O. Art A"),
        ("t39", "Schichtenstab Dynamik"),
        ("t46", "Einflussvektor der Bodenbewegung am schrägen Schichtenstab"),
    ]),
    ("Schichtenstab nichtlinear", [
        ("t40", "Schichtenstab nichtlinear mit Laststeigerung"),
        ("t41", "Gemischte Formulierung gegen das Weggrößenelement"),
        ("t42", "Erstriss mit Druckkraft"),
        ("t43", "Nichtlinear nach Th. II. O. (Art B)"),
        ("t44", "Kombination „voll, 1 Schritt“"),
        ("t45", "$\\alpha_\\mathrm{cr}$ im erreichten Zustand"),
    ]),
    ("Bernoulli-Stäbe mit normalem Querschnitt", [
        ("t94", "Bernoulli-Stäbe 1–4 mit normalem Querschnitt"),
    ]),
    ("Vorspannung", [
        ("t59", "Vorspannung mit Verbund beim Schichtenstab"),
        ("t60", "Timoshenko-Stab mit Bewehrung und Spannglied (ideelle Werte)"),
        ("t62", "Spannglied ohne Verbund, linear"),
        ("t63", "Spannglied ohne Verbund, nichtlinear"),
        ("t64", "Spannglied ohne Verbund, Th. II. O."),
        ("t65", "Grenzen für die Spannstahlspannung"),
    ]),
]


def readme_zeilen():
    """README-Tabelle: Schlüssel -> Beschreibung"""
    d = {}
    for z in open(os.path.join(HIER, 'README.md'), encoding='utf-8'):
        m = re.match(r'^\| (t[^|]*?) \| (.*) \|\s*$', z)
        if m:
            d[m.group(1)] = m.group(2)
    return d


def nummern(schluessel):
    """'t4, t5' -> [('4', ''), ('5', '')], 't6–t8' -> 6, 7, 8, 't12b, t12c' -> [('12', 'b'), ('12', 'c')]"""
    m = re.fullmatch(r't(\d+)–t(\d+)', schluessel)
    if m:
        return [(str(n), '') for n in range(int(m.group(1)), int(m.group(2)) + 1)]
    return [re.fullmatch(r't(\d+)([a-z]?)', s.strip()).groups() for s in schluessel.split(',')]


def zeile_zu_modell(modell, schluessel_liste):
    """README-Zeile eines Modells: t12b_... gehört zu 't12b, t12c', t12_... zu 't12'"""
    m = re.match(r't(\d+)([a-z]?)', modell)
    n, b = m.groups()
    for s in schluessel_liste:
        if (n, b) in nummern(s):
            return s
    for s in schluessel_liste:
        if (n, '') in nummern(s):
            return s
    return None


def md_text(s):
    """Prüfungstext aus pruefen.py für Markdown: Sonderzeichen schützen"""
    return re.sub(r'([\\`*_{}\[\]<>#|$~^])', r'\\\1', s)


def zahl(x):
    if x != x:
        return 'nan'
    if abs(x) < 5e-5:
        x = 0.0
    s = f'{x:,.4f}'.replace(',', ' ').replace('.', ',').replace(' ', '.')
    s = s.rstrip('0').rstrip(',') if ',' in s else s
    return s.replace('-', '−')


def main():
    ordner = sys.argv[1] if len(sys.argv) > 1 else 'neu'
    pruefen.ORDNER[0] = ordner
    readme = readme_zeilen()
    alle_schluessel = [s for _, liste in THEMEN for s, _ in liste]
    fehlt = set(readme) - set(alle_schluessel)
    if fehlt:
        sys.exit('README-Zeilen ohne Thema in katalog.py: ' + ', '.join(sorted(fehlt)))
    ohne_readme = set(alle_schluessel) - set(readme)
    if ohne_readme:
        sys.exit('Tests aus katalog.py ohne Zeile in README.md: ' + ', '.join(sorted(ohne_readme)))

    # Prüfungen rechnen (wie pruefen.main)
    je_modell, ok_ges, n_ges = {}, 0, 0
    for name, text, soll, tol, f in pruefen.PRUEFUNGEN:
        z = pruefen.lies(name, ordner)
        if z is None:
            ist, ok, text = float('nan'), False, text + ' (keine Ergebnisdatei)'
        else:
            try:
                ist = f(z)
            except Exception as e:
                ist, text = float('nan'), text + f' ({e})'
            ok = ist == ist and abs(ist - soll) <= tol
        je_modell.setdefault(name, []).append((text, soll, tol, ist, ok))
        n_ges += 1; ok_ges += ok
    modelle = sorted({os.path.basename(p)[:-7] for p in glob.glob(os.path.join(HIER, 'modelle', 't*.d2beam'))} | set(je_modell),
                     key=lambda s: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', s)])
    je_zeile = {}
    for mo in modelle:
        je_zeile.setdefault(zeile_zu_modell(mo, alle_schluessel), []).append(mo)
    if None in je_zeile:
        sys.exit('Modelle ohne Zeile in README.md und katalog.py: ' + ', '.join(je_zeile[None]))

    erg = os.path.join(HIER, 'ergebnisse', ordner)
    stand = datetime.date.fromtimestamp(max(os.path.getmtime(p) for p in glob.glob(os.path.join(erg, '*.txt')))).strftime('%d.%m.%Y')
    md = ['---', 'title: "App-Test d2beam-gui"', 'subtitle: "Katalog der Testmodelle und Prüfungen"', f'date: "Lauf vom {stand}"',
          'lang: de-DE', '---', '',
          '# Überblick {.unnumbered}', '',
          'Der App-Test rechnet Testmodelle in der echten App (vite + Chrome headless) und vergleicht die Ergebnisse '
          'mit Sollwerten aus Handrechnungen, geschlossenen Lösungen oder unabhängigen Nachrechnungen '
          '(`scripts/apptest/nachrechnung/`, Theorie-Handbuch). Je Test stehen hier eine kurze Beschreibung, die Modelle '
          'und die Prüfungen mit Sollwert, Toleranz und Istwert aus dem Lauf. Die Istwerte sind so genau, wie die App sie '
          'ausgibt (Tabellen und Texte der Ausgabe); bestanden ist eine Prüfung bei |Ist − Soll| ≤ Toleranz.', '',
          f'**Stand:** {len(modelle)} Modelle, {n_ges} Prüfungen, davon **{ok_ges} bestanden**'
          + ('' if ok_ges == n_ges else f', **{n_ges - ok_ges} nicht bestanden**') + f' (Ergebnisordner `{ordner}`).', '',
          '**Modelldateien:** Die `.d2beam`-Dateien stehen im Verzeichnis', '',
          f'`{os.path.join(HIER, "modelle")}/`', '',
          '(im Repository `scripts/apptest/modelle/`). Sie werden von `modelle.py` erzeugt und nicht versioniert; '
          'drei in der App erstellte Modelle (t12, t16, t40g) liegen dauerhaft in `scripts/apptest/feste_modelle/` und werden '
          'von `modelle.py` nach `modelle/` kopiert. Jede Datei lässt sich in der App öffnen (Datei laden oder per '
          'Drag & Drop). Die Ergebnisse des Laufs stehen in `scripts/apptest/ergebnisse/' + ordner + '/`.', '',
          'Aufruf:', '',
          '```', 'python3 scripts/apptest/modelle.py       # Modelle schreiben',
          'scripts/apptest/lauf.sh neu              # alle Modelle in der App rechnen',
          'python3 scripts/apptest/pruefen.py neu   # Soll/Ist-Vergleich',
          'python3 scripts/apptest/katalog.py neu   # dieser Katalog', '```', '',
          '| Thema | Tests | Prüfungen |', '|:---|:---|---:|']
    for thema, liste in THEMEN:
        n = sum(len(je_modell.get(mo, [])) for s, _ in liste for mo in je_zeile.get(s, []))
        md.append(f'| {thema} | {", ".join(s for s, _ in liste)} | {n} |')
    md.append('')

    for thema, liste in THEMEN:
        md += [f'# {thema}', '']
        for s, titel in liste:
            md += [f'## {s}: {titel}', '', readme[s], '']
            for mo in je_zeile.get(s, []):
                pr = je_modell.get(mo, [])
                md += [f'**Modell** `{mo}.d2beam`' + ('' if pr else ' (ohne eigene Prüfung, z. B. Zwilling für den Vergleich)'), '']
                if pr:
                    md += ['| Prüfung | Soll | Toleranz | Ist | |', '|:' + '-' * 66 + '|---------:|-------:|---------:|:--|']
                    for text, soll, tol, ist, ok in pr:
                        md.append(f'| {md_text(text)} | {zahl(soll)} | {zahl(tol)} | {zahl(ist)} | {"ok" if ok else "**FEHLER**"} |')
                    md.append('')

    aus = os.path.join(HIER, 'katalog'); os.makedirs(aus, exist_ok=True)
    quelle = os.path.join(aus, 'App_Test_Katalog.md')
    open(quelle, 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    kopf = os.path.join(aus, '_kopf.tex')
    open(kopf, 'w', encoding='utf-8').write(r'''\usepackage{lastpage}
\usepackage{scrlayer-scrpage}
\clearpairofpagestyles
\cfoot*{\small\thepage\,/\,\pageref*{LastPage}}
\ofoot*{\small\hyperlink{inhalt}{$\uparrow$\,Inhalt}}
\pagestyle{scrheadings}
\setlength{\parindent}{0pt}
\sloppy
\RedeclareSectionCommand[tocnumwidth=1.9em]{section}
\RedeclareSectionCommand[tocindent=1.9em,tocnumwidth=3.4em]{subsection}
\setlength{\parskip}{0.5em}
\renewcommand{\arraystretch}{1.15}
''')
    vor = os.path.join(aus, '_vor.tex')
    open(vor, 'w', encoding='utf-8').write('\\hypertarget{inhalt}{}\n')
    pandoc = shutil.which('pandoc') or sorted(glob.glob(os.path.expanduser('~/git-code/tools/pandoc-*/bin/pandoc')))[-1]
    pdf = os.path.join(aus, 'App_Test_Katalog.pdf')
    subprocess.run([pandoc, quelle, '-o', pdf, '--pdf-engine=xelatex', '--toc', '--toc-depth=2', '-M', 'toc-title=Inhalt',
                    '--number-sections', '-H', kopf, '-B', vor,
                    '-V', 'documentclass=scrartcl', '-V', 'papersize=a4', '-V', 'geometry:margin=2cm', '-V', 'fontsize=10pt',
                    '-V', 'mainfont=DejaVu Serif', '-V', 'sansfont=DejaVu Sans', '-V', 'monofont=DejaVu Sans Mono',
                    '-V', 'mathfont=Latin Modern Math', '-V', 'colorlinks=true', '-V', 'linkcolor=blue', '-V', 'toccolor=blue',
                    '-V', 'urlcolor=blue'], check=True)
    print(pdf, f'({n_ges} Prüfungen, {ok_ges} bestanden)')


if __name__ == '__main__':
    main()
