#!/bin/bash
# Baut das Tutorial „Erste Schritte“:
#   HTML -> ../../public/Tutorial_Erste_Schritte_deutsch.html (MathML, Bilder und Beispieldateien als eigene Dateien
#           unter ../../public/tutorial_erste_schritte/, damit die HTML-Datei für den Cache der App klein bleibt)
#   PDF  -> ausgabe/Tutorial_Erste_Schritte_deutsch.pdf (XeLaTeX), Kopie nach ../../public/
# Dazu die englische Fassung aus first_steps_english.md: Tutorial_First_Steps_english, Bilder und Beispiele im selben Ordner
# Vorher bei Bedarf: screenshots.sh und screenshots.sh en (gibt das Beispiel selbst mit der Maus ein und schreibt auch die Beispieldatei)
set -e
cd "$(dirname "$0")"
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
PUB=../../public
DIR=tutorial_erste_schritte          # Ordner für Bilder und Beispiele unter public/
mkdir -p ausgabe

# Bilder und Beispieldateien nach public/
rm -rf "$PUB/$DIR"; mkdir -p "$PUB/$DIR/bilder/app" "$PUB/$DIR/beispiele" "$PUB/$DIR/bilder/app_en" "$PUB/$DIR/beispiele_en"
cp bilder/app/*.png "$PUB/$DIR/bilder/app/"; cp -r bilder/knoepfe "$PUB/$DIR/bilder/"; cp beispiele/*.d2beam "$PUB/$DIR/beispiele/"
cp bilder/app_en/*.png "$PUB/$DIR/bilder/app_en/"; cp beispiele_en/*.d2beam "$PUB/$DIR/beispiele_en/"

# bauen <Quelle> <Name> <Inhalt> <html_kopf> <html_anfang> <Server> <Sprache der anderen Fassung> <Adresse der anderen Fassung>
bauen() {
QUELLE=$1; NAME=$2; INHALT=$3; KOPF=$4; ANFANG=$5; SERVER=$6; ANDERE_SPRACHE=$7; ANDERE=$8
# HTML: Pfade auf den Ordner unter public/, Stil eingebettet
sed "s#](\(bilder\|beispiele\|beispiele_en\)/#]($DIR/\1/#g" "$QUELLE" > ausgabe/_html.md
{ echo "<style>"; cat ../theorie/theorie.css; echo "</style>"; cat "$KOPF"; } > ausgabe/_kopf.html
"$PANDOC" ausgabe/_html.md -s --mathml --lua-filter ../theorie/tabelle.lua --number-sections --toc --toc-depth=2 -M toc-title="$INHALT" \
  -H ausgabe/_kopf.html -B "$ANFANG" -o "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <link rel=\"canonical\" href=\"$SERVER/$NAME.html\">\n  <link rel=\"alternate\" hreflang=\"$ANDERE_SPRACHE\" href=\"$ANDERE\">#" "$PUB/$NAME.html"
sed -i "s#</title>#</title>\n  <style>@font-face { font-family: \"DejaVu Math TeX Gyre\"; src: local(\"DejaVu Math TeX Gyre\"), url(\"fonts/DejaVuMathTeXGyre.ttf\") format(\"truetype\"); font-display: swap; }\n  math { font-family: \"DejaVu Math TeX Gyre\", math; }</style>#" "$PUB/$NAME.html"

# PDF: Links auf die Beispieldateien relativ zur PDF-Datei in public/
sed -e "s#](\(beispiele\|beispiele_en\)/#]($DIR/\1/#g" "$QUELLE" > ausgabe/_pdf.md
"$PANDOC" ausgabe/_pdf.md --number-sections --toc --toc-depth=2 -M toc-title="$INHALT" --pdf-engine=xelatex \
  --resource-path=.:ausgabe -V documentclass=scrartcl -V papersize=a4 -V geometry:margin=2.3cm -V fontsize=11pt \
  -V mainfont="DejaVu Serif" -V sansfont="DejaVu Sans" -V colorlinks=true -V linkcolor=blue \
  -H ../theorie/latex_inhalt.tex -H bilder_hier.tex -o "ausgabe/$NAME.pdf"
cp "ausgabe/$NAME.pdf" "$PUB/$NAME.pdf"
rm -f ausgabe/_pdf.md ausgabe/_html.md ausgabe/_kopf.html
echo "fertig: public/$NAME.html, public/$NAME.pdf, public/$DIR/"
}

DEUTSCH=https://d2beam-gui.statikverstehen.de; ENGLISCH=https://d2beam.fea-apps.de
bauen tutorial_erste_schritte.md Tutorial_Erste_Schritte_deutsch "Inhalt" html_kopf.html html_anfang.html \
  $DEUTSCH en $ENGLISCH/Tutorial_First_Steps_english.html
bauen first_steps_english.md Tutorial_First_Steps_english "Contents" html_kopf_en.html html_anfang_en.html \
  $ENGLISCH de $DEUTSCH/Tutorial_Erste_Schritte_deutsch.html
