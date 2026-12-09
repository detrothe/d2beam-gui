#!/bin/bash
# Baut das Tutorial „Bauzustände“: HTML (Bilder eingebettet) und PDF nach ausgabe/.
# Vorher bei Bedarf: python3 bilder/gen_skizzen.py, python3 beispiele/gen_beispiele.py, screenshots.sh
set -e
cd "$(dirname "$0")"
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
NAME=Tutorial_Bauzustaende_deutsch
mkdir -p ausgabe bilder/pdf
python3 bilder/gen_skizzen.py
for f in bilder/*.svg; do
  inkscape "$f" --export-type=pdf --export-filename="bilder/pdf/$(basename "$f" .svg).pdf" 2>/dev/null
done
"$PANDOC" tutorial_bauzustaende.md -s --mathml --embed-resources --css ../theorie/theorie.css --number-sections --toc \
  --toc-depth=2 -M toc-title="Inhalt" -o "ausgabe/$NAME.html"
sed 's#](bilder/\([a-z0-9_]*\)\.svg)#](bilder/pdf/\1.pdf)#' tutorial_bauzustaende.md > ausgabe/_pdf.md
"$PANDOC" ausgabe/_pdf.md --number-sections --toc --toc-depth=2 -M toc-title="Inhalt" --pdf-engine=xelatex \
  --resource-path=.:ausgabe -V documentclass=scrartcl -V papersize=a4 -V geometry:margin=2.3cm -V fontsize=11pt \
  -V mainfont="DejaVu Serif" -V sansfont="DejaVu Sans" -V colorlinks=true -V linkcolor=blue -o "ausgabe/$NAME.pdf"
rm -f ausgabe/_pdf.md
echo "fertig: ausgabe/$NAME.html, ausgabe/$NAME.pdf"
