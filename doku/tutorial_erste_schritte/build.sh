#!/bin/bash
# Baut das Tutorial „Erste Schritte“:
#   HTML -> ../../public/Tutorial_Erste_Schritte_deutsch.html (MathML, Bilder und Beispieldateien als eigene Dateien
#           unter ../../public/tutorial_erste_schritte/, damit die HTML-Datei für den Cache der App klein bleibt)
#   PDF  -> ausgabe/Tutorial_Erste_Schritte_deutsch.pdf (XeLaTeX), Kopie nach ../../public/
# Vorher bei Bedarf: screenshots.sh (gibt das Beispiel selbst mit der Maus ein und schreibt auch die Beispieldatei)
set -e
cd "$(dirname "$0")"
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
NAME=Tutorial_Erste_Schritte_deutsch
PUB=../../public
DIR=tutorial_erste_schritte          # Ordner für Bilder und Beispiele unter public/
mkdir -p ausgabe

# Bilder und Beispieldateien nach public/
rm -rf "$PUB/$DIR"; mkdir -p "$PUB/$DIR/bilder/app" "$PUB/$DIR/beispiele"
cp bilder/app/*.png "$PUB/$DIR/bilder/app/"; cp -r bilder/knoepfe "$PUB/$DIR/bilder/"; cp beispiele/*.d2beam "$PUB/$DIR/beispiele/"

# HTML: Pfade auf den Ordner unter public/, Stil eingebettet
sed "s#](\(bilder\|beispiele\)/#]($DIR/\1/#g" tutorial_erste_schritte.md > ausgabe/_html.md
{ echo "<style>"; cat ../theorie/theorie.css; echo "</style>"; cat html_kopf.html; } > ausgabe/_kopf.html
"$PANDOC" ausgabe/_html.md -s --mathml --number-sections --toc --toc-depth=2 -M toc-title="Inhalt" \
  -H ausgabe/_kopf.html -B html_anfang.html -o "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <link rel=\"canonical\" href=\"https://d2beam-gui.statikverstehen.de/$NAME.html\">#" "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <style>@font-face { font-family: \"DejaVu Math TeX Gyre\"; src: local(\"DejaVu Math TeX Gyre\"), url(\"fonts/DejaVuMathTeXGyre.ttf\") format(\"truetype\"); font-display: swap; }\n  math { font-family: \"DejaVu Math TeX Gyre\", math; }</style>#" "$PUB/$NAME.html"

# PDF: Links auf die Beispieldateien relativ zur PDF-Datei in public/
sed -e "s#](beispiele/#]($DIR/beispiele/#g" tutorial_erste_schritte.md > ausgabe/_pdf.md
"$PANDOC" ausgabe/_pdf.md --number-sections --toc --toc-depth=2 -M toc-title="Inhalt" --pdf-engine=xelatex \
  --resource-path=.:ausgabe -V documentclass=scrartcl -V papersize=a4 -V geometry:margin=2.3cm -V fontsize=11pt \
  -V mainfont="DejaVu Serif" -V sansfont="DejaVu Sans" -V colorlinks=true -V linkcolor=blue \
  -H ../theorie/latex_inhalt.tex -H bilder_hier.tex -o "ausgabe/$NAME.pdf"
cp "ausgabe/$NAME.pdf" "$PUB/$NAME.pdf"
rm -f ausgabe/_pdf.md ausgabe/_html.md ausgabe/_kopf.html
echo "fertig: public/$NAME.html, public/$NAME.pdf, public/$DIR/"
