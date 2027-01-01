#!/bin/bash
# Baut das Tutorial „Bauzustände“:
#   HTML -> ../../public/Tutorial_Bauzustaende_deutsch.html (MathML, Bilder und Beispieldateien als eigene Dateien
#           unter ../../public/tutorial_bauzustaende/, damit die HTML-Datei für den Cache der App klein bleibt)
#   PDF  -> ausgabe/Tutorial_Bauzustaende_deutsch.pdf (XeLaTeX), Kopie nach ../../public/
# Vorher bei Bedarf: python3 beispiele/gen_beispiele.py, screenshots.sh (Skizzen erzeugt dieses Skript selbst)
set -e
cd "$(dirname "$0")"
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
NAME=Tutorial_Bauzustaende_deutsch
PUB=../../public
DIR=tutorial_bauzustaende          # Ordner für Bilder und Beispiele unter public/
mkdir -p ausgabe bilder/pdf
python3 bilder/gen_skizzen.py
for f in bilder/*.svg; do
  inkscape "$f" --export-type=pdf --export-filename="bilder/pdf/$(basename "$f" .svg).pdf" 2>/dev/null
done

# Bilder und Beispieldateien nach public/
rm -rf "$PUB/$DIR"; mkdir -p "$PUB/$DIR/bilder/app" "$PUB/$DIR/beispiele"
cp bilder/*.svg "$PUB/$DIR/bilder/"; cp bilder/app/*.png "$PUB/$DIR/bilder/app/"; cp beispiele/*.d2beam "$PUB/$DIR/beispiele/"

# HTML: Pfade auf den Ordner unter public/, Stil eingebettet
sed "s#](\(bilder\|beispiele\)/#]($DIR/\1/#g" tutorial_bauzustaende.md > ausgabe/_html.md
{ echo "<style>"; cat ../theorie/theorie.css; echo "</style>"; cat html_kopf.html; } > ausgabe/_kopf.html
"$PANDOC" ausgabe/_html.md -s --mathml --lua-filter ../theorie/tabelle.lua --number-sections --toc --toc-depth=2 -M toc-title="Inhalt" \
  -H ausgabe/_kopf.html -B html_anfang.html -o "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <link rel=\"canonical\" href=\"https://d2beam-gui.statikverstehen.de/$NAME.html\">#" "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <style>@font-face { font-family: \"DejaVu Math TeX Gyre\"; src: local(\"DejaVu Math TeX Gyre\"), url(\"fonts/DejaVuMathTeXGyre.ttf\") format(\"truetype\"); font-display: swap; }\n  math { font-family: \"DejaVu Math TeX Gyre\", math; }</style>#" "$PUB/$NAME.html"

# PDF: Skizzen als PDF, Links auf die Beispieldateien relativ zur PDF-Datei in public/
sed -e 's#](bilder/\([a-z0-9_]*\)\.svg)#](bilder/pdf/\1.pdf)#' -e "s#](beispiele/#]($DIR/beispiele/#g" tutorial_bauzustaende.md > ausgabe/_pdf.md
"$PANDOC" ausgabe/_pdf.md --number-sections --toc --toc-depth=2 -M toc-title="Inhalt" --pdf-engine=xelatex \
  --resource-path=.:ausgabe -V documentclass=scrartcl -V papersize=a4 -V geometry:margin=2.3cm -V fontsize=11pt \
  -V mainfont="DejaVu Serif" -V sansfont="DejaVu Sans" -V colorlinks=true -V linkcolor=blue \
  -H ../theorie/latex_inhalt.tex -o "ausgabe/$NAME.pdf"
cp "ausgabe/$NAME.pdf" "$PUB/$NAME.pdf"
rm -f ausgabe/_pdf.md ausgabe/_html.md ausgabe/_kopf.html
echo "fertig: public/$NAME.html, public/$NAME.pdf, public/$DIR/"
