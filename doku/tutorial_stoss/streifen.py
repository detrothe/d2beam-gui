# Setzt die Streifen aus screenshots.mjs (ausgabe/streifen, je Zeitpunkt ein Bild) untereinander und schreibt die Zeit dazu.
import glob, os
from PIL import Image, ImageDraw, ImageFont
HIER = os.path.dirname(os.path.abspath(__file__))
SCHRIFT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

for name in ("b3_laengs", "b3_biegung"):
    dateien = glob.glob(os.path.join(HIER, "ausgabe/streifen", name + "_*.png"))
    zeiten = sorted((float(os.path.basename(d)[len(name) + 1:-4]), d) for d in dateien)
    bilder = [Image.open(d).convert("RGB") for _, d in zeiten]
    links, breite, hoehe = 250, bilder[0].width, bilder[0].height
    gesamt = Image.new("RGB", (links + breite, hoehe * len(bilder)), "white")
    stift = ImageDraw.Draw(gesamt)
    schrift = ImageFont.truetype(SCHRIFT, 36)
    for i, (t, _) in enumerate(zeiten):
        gesamt.paste(bilder[i], (links, i * hoehe))
        text = "t = " + ("%.1f" % (t * 1000)).replace(".", ",") + " ms"
        stift.text((20, i * hoehe + hoehe // 2), text, fill="black", font=schrift, anchor="lm")
        if i > 0:
            stift.line((0, i * hoehe, links + breite, i * hoehe), fill="#c0c0c0", width=2)
    gesamt.quantize(128).save(os.path.join(HIER, "bilder/app", name + ".png"), optimize=True)
    print(name + ".png", gesamt.size)
