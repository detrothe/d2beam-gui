// Umhüllende über gewählte Kombinationen (Stufe 6d, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Eingabe im Tab Kombinationen, Tabelle „Umhüllende“: je Zeile Bezeichnung und Liste der Kombinationen, z. B.
// „1-3; 5“ (Kombinationen) oder „B1-B6“ (Bauphasen). Die Umhüllende wird nicht gerechnet, sondern beim Zeichnen
// aus den Ergebnissen der Kombinationen gebildet (max/min je Stelle mit der maßgebenden Kombination).

import { msg } from '@lit/localize';

export interface TUmhuellende {
    name: string
    text: string
}

export let umhuellende: TUmhuellende[] = []

function tabelle(): HTMLTableElement | null {
    const shadow = document.getElementById('id_haupt')?.shadowRoot
    return (shadow?.getElementById('id_umhuellende_tabelle')?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null) ?? null
}

//------------------------------------------------------------------------------------------------
export function umhuellende_fuer_datei(): string[][] | undefined {
    //--------------------------------------------------------------------------------------------
    // Zeilen der Tabelle [Bezeichnung, Kombinationen]; ohne Zeilen undefined (alte Dateien bleiben gleich)
    const table = tabelle()
    if (!table || table.rows.length < 2) return undefined
    const erg: string[][] = []
    for (let i = 1; i < table.rows.length; i++) {
        erg.push([1, 2].map((j) => (table.rows[i].cells[j]?.firstElementChild as HTMLInputElement | null)?.value ?? ''))
    }
    return erg
}

//------------------------------------------------------------------------------------------------
export function umhuellende_laden(daten: unknown) {
    //--------------------------------------------------------------------------------------------
    // Tabelle nach dem Einlesen füllen (die Zeilenzahl ist vorher über den Button gesetzt)
    const table = tabelle()
    if (!table || !Array.isArray(daten)) return
    for (let i = 1; i < table.rows.length; i++) {
        const d = Array.isArray(daten[i - 1]) ? daten[i - 1] : []
        for (const j of [1, 2]) {
            const el = table.rows[i].cells[j]?.firstElementChild as HTMLInputElement | null
            if (el) el.value = String(d[j - 1] ?? '')
        }
    }
}

//------------------------------------------------------------------------------------------------
export function umhuellende_lesen(): TUmhuellende[] {
    //--------------------------------------------------------------------------------------------
    // Tabelle „Umhüllende“ lesen (leere Zeilen werden übergangen)
    umhuellende = []
    const table = tabelle()
    if (!table) return umhuellende
    for (let i = 1; i < table.rows.length; i++) {
        const wert = (j: number) => ((table.rows[i].cells[j]?.firstElementChild as HTMLInputElement | null)?.value ?? '').trim()
        const name = wert(1), text = wert(2)
        if (text === '') continue
        umhuellende.push({ name: name !== '' ? name : msg('Umhüllende') + ' ' + i, text })
    }
    return umhuellende
}

//------------------------------------------------------------------------------------------------
export function huelle_indizes(text: string, nbau: number, nkomb: number): number[] | null {
    //--------------------------------------------------------------------------------------------
    // „1-3; B2, 5“ -> interne Indizes (0-basiert, Bauphasen zuerst: Bk -> k - 1, Kombination j -> nbau + j - 1).
    // nkomb = Anzahl aller Kombinationen einschließlich der Bauphasen. null bei ungültiger Eingabe.
    const erg: number[] = []
    for (const teil of text.split(/[;,\s]+/).filter((t) => t !== '')) {
        const m = /^([BbKk]?)(\d+)(?:-([BbKk]?)(\d+))?$/.exec(teil)
        if (!m) return null
        const bau = m[1].toUpperCase() === 'B'
        if (m[3] && (m[3].toUpperCase() === 'B') !== bau) return null
        const a = Number(m[2]), b = m[4] !== undefined ? Number(m[4]) : a
        if (a < 1 || b < a) return null
        for (let k = a; k <= b; k++) {
            const i = bau ? k - 1 : nbau + k - 1
            if ((bau && k > nbau) || i >= nkomb) return null
            if (!erg.includes(i)) erg.push(i)
        }
    }
    return erg.length > 0 ? erg : null
}

//------------------------------------------------------------------------------------------------
export function komb_kurz(i: number, nbau: number): string {
    //--------------------------------------------------------------------------------------------
    // B3 bzw. K2 für die Beschriftung der maßgebenden Kombination
    return i < nbau ? 'B' + (i + 1) : 'K' + (i - nbau + 1)
}
