// Zeitverlauf kürzen und exportieren (V3.17.0): lokale Extrema einer Zeitreihe, Export aller Zeitreihen als CSV und JSON.
// Dieses Modul kennt keine Ergebnisse, ausgabe.ts übergibt die Reihen fertig in Anzeigeeinheiten.
import { saveAs } from 'file-saver';

export interface TExportReihe {
    name: string;
    einheit: string;                     // leer = ohne Einheit
    werte: ArrayLike<number>;
    faktor: number;                      // Umrechnung in die Anzeigeeinheit
}

// kleinere Schwankungen als dieser Anteil am Bereich max − min zählen nicht als lokales Extremum
export const EXTREMA_SCHWELLE = 0.02

//---------------------------------------------------------------------------------------------------------------
export function lokale_extrema(w: ArrayLike<number>): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Zeitpunkte (Indizes) der lokalen Maxima und Minima. Ein Extremum zählt erst, wenn sich die Reihe danach um mehr als die
    // Schwelle wieder entfernt; Anfang und Ende der Reihe zählen nicht.
    const gefunden: number[] = []
    let groesster = -Infinity
    let kleinster = Infinity
    for (let i = 0; i < w.length; i++) {
        if (w[i] > groesster) groesster = w[i]
        if (w[i] < kleinster) kleinster = w[i]
    }
    const schwelle = EXTREMA_SCHWELLE * (groesster - kleinster)
    if (!(schwelle > 0.0)) return gefunden

    let richtung = 0                     // 1 = steigend, -1 = fallend, 0 = noch unbekannt
    let i_max = 0
    let i_min = 0
    for (let i = 1; i < w.length; i++) {
        if (w[i] > w[i_max]) i_max = i
        if (w[i] < w[i_min]) i_min = i
        if (richtung >= 0 && w[i_max] - w[i] > schwelle) {
            if (i_max > 0) gefunden.push(i_max)
            richtung = -1
            i_min = i
        } else if (richtung <= 0 && w[i] - w[i_min] > schwelle) {
            if (i_min > 0) gefunden.push(i_min)
            richtung = 1
            i_max = i
        }
    }
    return gefunden
}

//---------------------------------------------------------------------------------------------------------------
export function groesste_extrema(w: ArrayLike<number>, indizes: number[], bezug: number, anzahl: number): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // die Extrema mit der größten Abweichung vom Bezugswert, wieder nach der Zeit geordnet
    const sortiert = indizes.slice()
    sortiert.sort((a, b) => Math.abs(w[b] - bezug) - Math.abs(w[a] - bezug))
    const auswahl = sortiert.slice(0, anzahl)
    auswahl.sort((a, b) => a - b)
    return auswahl
}

//---------------------------------------------------------------------------------------------------------------
export function export_zahl(x: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // 8 gültige Ziffern, ohne −0
    if (!Number.isFinite(x)) return 0.0
    const gerundet = Number(x.toPrecision(8))
    if (gerundet === 0.0) return 0.0
    return gerundet
}

//---------------------------------------------------------------------------------------------------------------
function reihe_werte(reihe: TExportReihe): number[] {
    //-----------------------------------------------------------------------------------------------------------
    // Werte in Anzeigeeinheiten, Rundungsreste gegenüber dem Größtwert der Reihe werden null
    let groesster = 0.0
    for (let i = 0; i < reihe.werte.length; i++) groesster = Math.max(groesster, Math.abs(reihe.werte[i]))
    const werte: number[] = []
    for (let i = 0; i < reihe.werte.length; i++) {
        let w = reihe.werte[i]
        if (Math.abs(w) <= 1e-12 * groesster) w = 0.0
        werte.push(export_zahl(w * reihe.faktor))
    }
    return werte
}

//---------------------------------------------------------------------------------------------------------------
export function csv_text(reihen: TExportReihe[], sprache: string): string {
    //-----------------------------------------------------------------------------------------------------------
    // eine Spalte je Reihe. Dezimalzeichen wie im Land des Browsers; mit Dezimalkomma trennt ein Semikolon die Spalten
    const komma = (1.5).toLocaleString(sprache).includes(',')
    let trenner = ','
    if (komma) trenner = ';'

    const kopf: string[] = []
    const spalten: number[][] = []
    let zeilen_anzahl = 0
    for (const reihe of reihen) {
        let text = reihe.name
        if (reihe.einheit !== '') text += ' [' + reihe.einheit + ']'
        if (text.includes(trenner) || text.includes('"')) text = '"' + text.replace(/"/g, '""') + '"'
        kopf.push(text)
        spalten.push(reihe_werte(reihe))
        zeilen_anzahl = Math.max(zeilen_anzahl, reihe.werte.length)
    }

    const zeilen: string[] = [kopf.join(trenner)]
    for (let i = 0; i < zeilen_anzahl; i++) {
        const zeile: string[] = []
        for (const spalte of spalten) {
            let text = String(spalte[i])
            if (komma) text = text.replace('.', ',')
            zeile.push(text)
        }
        zeilen.push(zeile.join(trenner))
    }
    return '\uFEFF' + zeilen.join('\r\n') + '\r\n'       // mit BOM, sonst liest Excel Umlaute und Σ falsch
}

//---------------------------------------------------------------------------------------------------------------
export function json_text(angaben: object, reihen: TExportReihe[], extremwerte: object): string {
    //-----------------------------------------------------------------------------------------------------------
    const zeitreihen: { [name: string]: { einheit: string, werte: number[] } } = {}
    for (const reihe of reihen) {
        zeitreihen[reihe.name] = { einheit: reihe.einheit, werte: reihe_werte(reihe) }
    }
    return JSON.stringify({ ...angaben, zeitreihen: zeitreihen, extremwerte: extremwerte })
}

//---------------------------------------------------------------------------------------------------------------
export async function text_speichern(text: string, name: string, art: 'csv' | 'json') {
    //-----------------------------------------------------------------------------------------------------------
    let typ = 'text/csv'
    if (art === 'json') typ = 'application/json'
    const blob = new Blob([text], { type: typ })

    // @ts-ignore
    if (typeof window.showSaveFilePicker === 'function') {
        try {
            // @ts-ignore
            const handle = await window.showSaveFilePicker({
                suggestedName: name,
                types: [{ description: art.toUpperCase(), accept: { [typ]: ['.' + art] } }],
            })
            const stream = await handle.createWritable()
            await stream.write(blob)
            await stream.close()
        } catch (error: any) {
            if (error?.name !== 'AbortError') alert(error.message)
        }
        return
    }

    try {
        saveAs(blob, name)
    } catch (error: any) {
        alert(error.message)
    }
}
