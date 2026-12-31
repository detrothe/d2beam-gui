#!/bin/bash
# Ablauf, Beobachtungsbogen, Aufgabenblatt und Auswertung als PDF zum Drucken
cd "$(dirname "$0")" || exit 1
PANDOC=$(command -v pandoc || ls -d ~/git-code/tools/pandoc-*/bin/pandoc | tail -1)
"$PANDOC" erprobung_erste_schritte.md -o Erprobung_Erste_Schritte.pdf --pdf-engine=xelatex -H kopf.tex \
  -V documentclass=article -V papersize=a4 -V fontsize=10pt -V geometry:"margin=18mm,bottom=20mm" -V mainfont="DejaVu Sans" -V mainfontoptions="Scale=0.9"
