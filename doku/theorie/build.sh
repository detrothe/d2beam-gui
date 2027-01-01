#!/bin/bash
# Baut das Theorie-Handbuch aus timoshenko_theorie.md:
#   HTML  -> ../../public/Theorie_Timoshenko_deutsch.html  (MathML, Bilder eingebettet)
#   DOCX  -> ausgabe/Theorie_Timoshenko_deutsch.docx        (Formeln als Word-/OnlyOffice-Formelobjekte)
#   PDF   -> ausgabe/Theorie_Timoshenko_deutsch.pdf         (XeLaTeX), Kopie nach ../../public/
# pandoc: im PATH oder unter ~/git-code/tools/pandoc-*/bin/pandoc
set -e
cd "$(dirname "$0")"
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
QUELLE=timoshenko_theorie.md
NAME=Theorie_Timoshenko_deutsch
mkdir -p ausgabe bilder/png bilder/pdf

# Zeichnungen erzeugen und umwandeln
python3 bilder/gen_bilder.py
for f in bilder/*.svg; do
  b=$(basename "$f" .svg)
  inkscape "$f" --export-type=png --export-dpi=200 --export-filename="bilder/png/$b.png" 2>/dev/null
  inkscape "$f" --export-type=pdf --export-filename="bilder/pdf/$b.pdf" 2>/dev/null
done

GEMEINSAM=(--lua-filter strich.lua --number-sections --toc --toc-depth=2 -M toc-title="Inhalt")

# HTML (SVG-Bilder)
"$PANDOC" "$QUELLE" -s --mathml --embed-resources --css theorie.css "${GEMEINSAM[@]}" --lua-filter tabelle.lua \
  -H html_kopf.html -B html_anfang.html \
  --default-image-extension=svg -o "../../public/$NAME.html"
# Ableitungsstrich (strich.lua): texmath macht aus \text{'} ein typographisches ’, zurück zum geraden '
sed -i "s#<mtext mathvariant=\"normal\">’</mtext>#<mtext mathvariant=\"normal\">'</mtext>#g" "../../public/$NAME.html"
# canonical erst nachträglich einfügen, sonst versucht --embed-resources die Seite zu laden
sed -i "s#</title>#</title>\n  <link rel=\"canonical\" href=\"https://d2beam-gui.statikverstehen.de/$NAME.html\">#" "../../public/$NAME.html"
# Mathe-Schrift mit OpenType-MATH-Tabelle (public/fonts/), sonst wachsen Klammern von Matrizen auf Android
# und iPadOS nicht mit. Ebenfalls nachträglich, damit die Schrift nicht in die HTML-Datei eingebettet wird.
sed -i "s#</title>#</title>\n  <style>@font-face { font-family: \"DejaVu Math TeX Gyre\"; src: local(\"DejaVu Math TeX Gyre\"), url(\"fonts/DejaVuMathTeXGyre.ttf\") format(\"truetype\"); font-display: swap; }\n  math { font-family: \"DejaVu Math TeX Gyre\", math; }</style>#" "../../public/$NAME.html"

# Bildpfade für DOCX/PDF umbiegen: bilder/x -> bilder/png/x bzw. bilder/pdf/x
sed 's#](bilder/\([a-z0-9_]*\))#](bilder/png/\1)#' "$QUELLE" > ausgabe/_docx.md
"$PANDOC" ausgabe/_docx.md "${GEMEINSAM[@]}" --default-image-extension=png -o "ausgabe/$NAME.docx"
sed 's#](bilder/\([a-z0-9_]*\))#](bilder/pdf/\1)#' "$QUELLE" > ausgabe/_pdf.md
"$PANDOC" ausgabe/_pdf.md "${GEMEINSAM[@]}" --default-image-extension=pdf --pdf-engine=xelatex \
  -V documentclass=scrartcl -V classoption=table -V papersize=a4 -V geometry:margin=2.3cm -V fontsize=11pt \
  -V mainfont="DejaVu Serif" -V sansfont="DejaVu Sans" -V mathfont="Latin Modern Math" \
  -V colorlinks=true -V linkcolor=blue \
  -H latex_kopf.tex -H latex_inhalt.tex -o "ausgabe/$NAME.pdf"
rm -f ausgabe/_docx.md ausgabe/_pdf.md
cp "ausgabe/$NAME.pdf" "../../public/$NAME.pdf"     # PDF zum Herunterladen, im HTML verlinkt
echo "fertig: public/$NAME.html, public/$NAME.pdf, ausgabe/$NAME.docx, ausgabe/$NAME.pdf"
