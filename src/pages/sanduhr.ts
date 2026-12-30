// Sanduhr „Rechnet …“: zeigt bei aufwendigen Rechnungen, dass d2beam arbeitet.
// Rechnung und Oberfläche teilen sich einen Programmfaden, während der Rechnung zeichnet der Browser nichts neu. Eine CSS-Animation
// von transform und opacity läuft im Browser getrennt davon weiter. Darum kommt die Sanduhr vor der Rechnung in die Seite,
// wird aber erst nach 0,5 s sichtbar (animation-delay in global-css.ts). Bei kurzen Rechnungen ist sie vorher schon wieder weg.
import { msg } from '@lit/localize'

let sanduhr: HTMLDivElement | null = null
let laeuft = false

//---------------------------------------------------------------------------------------------------------------
export function sanduhr_ausblenden() {
    //-----------------------------------------------------------------------------------------------------------
    // am Ende der Rechnung, und sobald ein Dialog aufgeht (Verlauf der nichtlinearen Rechnung, Meldungen)
    if (sanduhr === null) return
    sanduhr.remove()
    sanduhr = null
}

//---------------------------------------------------------------------------------------------------------------
function sanduhr_einblenden(ort: HTMLElement, mitte: boolean) {
    //-----------------------------------------------------------------------------------------------------------
    sanduhr_ausblenden()
    sanduhr = document.createElement('div')
    sanduhr.className = 'sanduhr'
    if (mitte) sanduhr.classList.add('sanduhr_mitte')
    sanduhr.setAttribute('role', 'status')
    const bild = document.createElement('span')
    bild.className = 'sanduhr_bild'
    bild.textContent = '⏳'
    const text = document.createElement('span')
    text.textContent = msg('Rechnet …')
    sanduhr.append(bild, text)
    ort.appendChild(sanduhr)
}

//---------------------------------------------------------------------------------------------------------------
function bild_abwarten(): Promise<void> {
    //-----------------------------------------------------------------------------------------------------------
    // bis der Browser ein Bild gezeichnet hat, erst dann läuft die Animation; im verdeckten Tab gibt es keine Bilder, darum höchstens 100 ms
    return new Promise((fertig) => {
        const uhr = window.setTimeout(fertig, 100)
        requestAnimationFrame(() => {
            window.setTimeout(() => {
                window.clearTimeout(uhr)
                fertig()
            }, 0)
        })
    })
}

//---------------------------------------------------------------------------------------------------------------
export async function mit_sanduhr<T>(ort_id: string, mitte: boolean, aufgabe: () => Promise<T>, besetzt: T): Promise<T> {
    //-----------------------------------------------------------------------------------------------------------
    // Rechnung mit Sanduhr im Element ort_id des Hauptfensters; mitte = mitten über der Zeichnung.
    // Läuft schon eine Rechnung, geschieht nichts und „besetzt“ kommt zurück
    if (laeuft) return besetzt
    laeuft = true
    ;(globalThis as any).__d2beam_rechnet = true        // App-Test und Screenshots warten darauf, bis es wieder false ist
    try {
        const ort = document.getElementById('id_haupt')?.shadowRoot?.getElementById(ort_id)
        if (ort) sanduhr_einblenden(ort, mitte)
        await bild_abwarten()
        return await aufgabe()
    } finally {
        sanduhr_ausblenden()
        laeuft = false
        ;(globalThis as any).__d2beam_rechnet = false
    }
}
