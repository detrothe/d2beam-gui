// Einheitliche Überschriften der Tabellen im Tab Ausdruck (V3.15.1): Bezeichnung in der ersten Zeile, Einheit in
// eckigen Klammern in der zweiten Zeile. Die Tabellen entstehen an vielen Stellen mit verschiedenen Schreibweisen
// („x &nbsp;[m]“, „A <br> [cm²]“, „M*[%]“), deshalb werden die Köpfe nach der Rechnung an einer Stelle vereinheitlicht.
// Die Texte selbst bleiben unverändert, weil das PDF dieselben Köpfe einzeilig verwendet.

// ab diesen Spaltenzahlen kleinere Schrift auf dem Smartphone (global-css.ts)
const VIELE_SPALTEN = 7
const SEHR_VIELE_SPALTEN = 10

//---------------------------------------------------------------------------------------------------------------
export function kopf_mit_einheit(html: string): string | null {
    //-----------------------------------------------------------------------------------------------------------
    // „Bezeichnung [Einheit]“ -> Einheit in der zweiten Zeile, null bei Köpfen ohne Einheit

    const text = html.trim()
    if (text.includes('class="einheit"')) return null      // schon formatiert
    const klammer = text.lastIndexOf('[')
    if (klammer <= 0 || !text.endsWith(']')) return null

    const einheit = text.substring(klammer)
    // Leerzeichen und Zeilenumbrüche zwischen Bezeichnung und Einheit entfernen
    const bezeichnung = text.substring(0, klammer).replace(/(\s|&nbsp;|<br\s*\/?>)+$/, '')

    return bezeichnung + ' <br><span class="einheit">' + einheit + '</span>'
}

//---------------------------------------------------------------------------------------------------------------
export function tabellen_koepfe_formatieren(bereich: HTMLElement) {
    //-----------------------------------------------------------------------------------------------------------
    // darf mehrfach aufgerufen werden, schon formatierte Köpfe bleiben gleich

    for (const table of Array.from(bereich.querySelectorAll('table'))) {

        for (const th of Array.from(table.querySelectorAll('th'))) {
            const neu = kopf_mit_einheit(th.innerHTML)
            if (neu !== null) {
                th.innerHTML = neu
                th.classList.add('kopf_einheit')
            } else if (/^lm\(\d+\)$/.test(th.innerHTML)) {
                th.innerHTML = th.innerHTML.replace('(', '<wbr>(')      // Inzidenzvektor: darf vor der Klammer umbrechen
            }
        }

        // Zahlen wie 1,0E-5 würden in schmalen Spalten hinter dem E- umbrechen
        for (const td of Array.from(table.querySelectorAll('td'))) {
            if (/^-?[\d.,]+E[-+]?\d+$/.test(td.textContent!.trim())) td.classList.add('zahl_exponent')
        }

        let spalten = 0
        for (const row of Array.from(table.rows)) {
            if (row.cells.length > spalten) spalten = row.cells.length
        }
        if (spalten >= SEHR_VIELE_SPALTEN) table.classList.add('sehr_viele_spalten')
        else if (spalten >= VIELE_SPALTEN) table.classList.add('viele_spalten')
    }
}
