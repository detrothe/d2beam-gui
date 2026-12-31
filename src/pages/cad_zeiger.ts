// Zeigerebene im Tab System: durchsichtige Zeichenfläche über der Zeichnung für alles, was der Maus folgt (Fadenkreuz, Gummiband, Maßlinien
// beim Bemaßen, gefangener Knoten oder Rasterpunkt, Koordinaten). Eine Mausbewegung zeichnet nur diese Ebene neu, Raster und System darunter
// bleiben stehen. Das zählt bei großen Bildschirmen mit schwacher Grafik (Intel-Mac mit 4K)

import Two from 'two.js';
import { two } from './cad_zustand';

export let two_zeiger: any = null;

let bild_angefordert = false;

//------------------------------------------------------------------------------------------------
// legt die Ebene deckungsgleich über die Zeichenfläche. Als Raster (grid) mit einer Zelle, so bleibt die Stapelfolge der Werkzeugkästen
export function zeiger_ebene_anlegen(artboard: HTMLElement) {
    //--------------------------------------------------------------------------------------------
    zeiger_ebene_entfernen();
    // SVG statt Canvas: der Browser frischt nur die geänderten Stellen auf. Eine Canvas legt er bei jeder Bewegung in voller Fenstergröße
    // neu über die Zeichnung, das dauert bei 4K im Vollbild etwa dreimal so lang
    two_zeiger = new Two({ fullscreen: false, type: Two.Types.svg }).appendTo(artboard);

    artboard.style.display = 'grid';
    two.renderer.domElement.style.gridArea = '1 / 1';
    const flaeche = two_zeiger.renderer.domElement as HTMLElement;
    flaeche.style.gridArea = '1 / 1';
    flaeche.style.pointerEvents = 'none';            // Maus, Stift und Finger gehen an die Zeichnung darunter
}

//------------------------------------------------------------------------------------------------
// two_zeiger bleibt gültig, damit ein spätes remove() (z. B. nach Esc) nicht ins Leere greift
export function zeiger_ebene_entfernen() {
    //--------------------------------------------------------------------------------------------
    if (two_zeiger === null) return;
    two_zeiger.clear();
    two_zeiger.renderer.domElement.remove();
}

//------------------------------------------------------------------------------------------------
// Ebene leeren und auf die Größe der Zeichnung bringen (init_cad)
export function zeiger_ebene_leeren() {
    //--------------------------------------------------------------------------------------------
    if (two_zeiger === null) return;
    two_zeiger.clear();
    two_zeiger.width = two.width;
    two_zeiger.height = two.height;
    zeiger_zeichnen();
}

//------------------------------------------------------------------------------------------------
// Ebene neu zeichnen, höchstens einmal je Bild. Mehrere Aufrufe bis dahin zählen als einer, gezeichnet wird der letzte Stand
export function zeiger_zeichnen() {
    //--------------------------------------------------------------------------------------------
    if (bild_angefordert) return;
    bild_angefordert = true;
    window.requestAnimationFrame(() => {
        bild_angefordert = false;
        if (two_zeiger !== null) two_zeiger.update();
    });
}

//------------------------------------------------------------------------------------------------
// Zeichnung nur dann neu zeichnen, wenn seit dem letzten Bild etwas dazugekommen oder weggefallen ist. Einige Stellen ändern sie ohne
// two.update() und haben sich früher auf die nächste Mausbewegung verlassen
export function zeichnung_nachziehen() {
    //--------------------------------------------------------------------------------------------
    if (two.scene._flagAdditions || two.scene._flagSubtractions) two.update();
}
