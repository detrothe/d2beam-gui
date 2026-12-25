// Diagramme im Tab Ausdruck (V3.15.3): Achsteilung mit runden Zahlen und Karte mit Titelzeile und Knopf zum
// Vergrößern. Das Zeichnen selbst übergibt der Aufrufer (ausgabe.ts), dieses Modul kennt keine Ergebnisse.
import { msg } from '@lit/localize';
import { myFormat } from './utility'

export interface TAchsteilung {
    lo: number;                          // auf ganze Teilstriche erweiterter Bereich
    hi: number;
    werte: number[];
    text: (w: number) => string;
}

//---------------------------------------------------------------------------------------------------------------
export function achsteilung(lo: number, hi: number, anzahl: number, erweitern = true): TAchsteilung {
    //-----------------------------------------------------------------------------------------------------------
    // Teilstriche im Abstand 1, 2 oder 5 mal Zehnerpotenz, höchstens etwa „anzahl“ Abschnitte.
    // erweitern = false: Bereich bleibt, nur Teilstriche innerhalb (Zeitachse)
    let spanne = hi - lo
    if (!(spanne > 0.0)) {
        hi = lo + 1.0
        spanne = 1.0
    }
    const roh = spanne / Math.max(1, anzahl)
    const zehner = Math.pow(10.0, Math.floor(Math.log10(roh)))
    let schritt = 10.0 * zehner
    for (const f of [1.0, 2.0, 5.0]) {
        if (f * zehner >= roh * 0.999) {
            schritt = f * zehner
            break
        }
    }
    let von = Math.floor(lo / schritt + 1e-6)
    let bis = Math.ceil(hi / schritt - 1e-6)
    if (!erweitern) {
        von = Math.ceil(lo / schritt - 1e-6)
        bis = Math.floor(hi / schritt + 1e-6)
    }
    const werte: number[] = []
    for (let i = von; i <= bis; i++) werte.push(i === 0 ? 0.0 : i * schritt)

    const stellen = Math.min(12, Math.max(0, -Math.floor(Math.log10(schritt) + 1e-9)))
    const text = (w: number) => myFormat(w, stellen, stellen)
    if (!erweitern) return { lo: lo, hi: hi, werte: werte, text: text }
    return { lo: von * schritt, hi: bis * schritt, werte: werte, text: text }
}

// Zeichnet das Diagramm als SVG mit der Breite B und der Höhe H (Koordinaten) und den angegebenen svg-Attributen
type TZeichnen = (B: number, H: number, svg_attribute: string) => string

//---------------------------------------------------------------------------------------------------------------
export function diagramm_karte(titel: string, hoehe: (B: number) => number, zeichnen: TZeichnen): HTMLElement {
    //-----------------------------------------------------------------------------------------------------------
    // Umrandete Karte mit Titelzeile. Auf dem Smartphone schmaler gezeichnet statt verkleinert, damit die Schrift
    // lesbar bleibt; der Tab ist beim Rechnen nicht sichtbar, darum zählt die Fensterbreite.
    const B = Math.max(300, Math.min(640, window.innerWidth - 40))
    const H = hoehe(B)

    const karte = document.createElement('figure')
    karte.className = 'zv_karte'
    const kopf = document.createElement('figcaption')
    const text = document.createElement('span')
    text.textContent = titel
    kopf.appendChild(text)
    const knopf = document.createElement('button')
    knopf.type = 'button'
    knopf.textContent = '⛶'
    knopf.title = msg('Diagramm vergrößern')
    knopf.setAttribute('aria-label', knopf.title)
    knopf.addEventListener('click', () => diagramm_vergroessern(karte, titel, zeichnen))
    kopf.appendChild(knopf)
    karte.appendChild(kopf)

    const bild = document.createElement('div')
    bild.className = 'zv_karte_bild'
    bild.innerHTML = zeichnen(B, H, `width="${B}" height="${H}" style="max-width:100%;height:auto"`)
    karte.appendChild(bild)
    return karte
}

//---------------------------------------------------------------------------------------------------------------
function diagramm_vergroessern(karte: HTMLElement, titel: string, zeichnen: TZeichnen) {
    //-----------------------------------------------------------------------------------------------------------
    // Diagramm in Fenstergröße neu gezeichnet; schließen mit Knopf, Esc oder Klick neben das Fenster
    const dialog = document.createElement('dialog')
    dialog.className = 'zv_karte_gross'
    const kopf = document.createElement('div')
    kopf.className = 'zv_karte_kopf'
    const text = document.createElement('span')
    text.textContent = titel
    kopf.appendChild(text)
    const knopf = document.createElement('button')
    knopf.type = 'button'
    knopf.textContent = '✕'
    knopf.title = msg('Schließen')
    knopf.setAttribute('aria-label', knopf.title)
    knopf.addEventListener('click', () => dialog.close())
    kopf.appendChild(knopf)
    dialog.appendChild(kopf)
    const bild = document.createElement('div')
    bild.className = 'zv_karte_bild'
    dialog.appendChild(bild)

    const neu_zeichnen = () => {
        const breite = bild.clientWidth
        const hoehe = bild.clientHeight
        if (breite < 50 || hoehe < 50) return
        // auf großen Bildschirmen Schrift und Linien mit vergrößern
        const faktor = Math.min(1.7, Math.max(1.0, Math.min(breite / 850, hoehe / 450)))
        bild.innerHTML = zeichnen(Math.round(breite / faktor), Math.round(hoehe / faktor), `width="${breite}" height="${hoehe}"`)
    }
    dialog.addEventListener('click', (ev) => { if (ev.target === dialog) dialog.close() })
    dialog.addEventListener('close', () => {
        window.removeEventListener('resize', neu_zeichnen)
        dialog.remove()
    })
    window.addEventListener('resize', neu_zeichnen)
    karte.appendChild(dialog)
    dialog.showModal()
    neu_zeichnen()
}
