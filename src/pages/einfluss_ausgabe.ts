// Einflusslinien im Tab Ausdruck: je Linie die Größtwerte und eine Tabelle mit den Ordinaten, CSV.
// Die Zeilen verwendet auch die PDF-Ausgabe (mypdf.ts).
import { msg } from '@lit/localize'
import { einfluss_csv, einfluss_ergebnisse, einfluss_extrem, einfluss_liste, stab_text, type TLastrichtung } from './einflusslinien'
import { myFormat } from './utility'
import { text_speichern } from './zv_export'

export interface TEinflussTabelle { kopf: string[], zeilen: string[][] }

//---------------------------------------------------------------------------------------------------------------
export function eta_text(wert: number): string {
    //-----------------------------------------------------------------------------------------------------------
    if (Math.abs(wert) < 0.00005) return myFormat(0.0, 4, 4)         // sonst steht dort −0,0000
    return myFormat(wert, 4, 4)
}

//---------------------------------------------------------------------------------------------------------------
export function lastrichtung_text(art: TLastrichtung): string {
    //-----------------------------------------------------------------------------------------------------------
    if (art === 'vertikal') return msg('vertikal')
    if (art === 'horizontal') return msg('horizontal')
    return msg('senkrecht zum Stab')
}

//---------------------------------------------------------------------------------------------------------------
function richtungen_noetig(nr: number): TLastrichtung[] {
    //-----------------------------------------------------------------------------------------------------------
    // sind alle Stäbe waagerecht (von links nach rechts), ist „senkrecht zum Stab“ dasselbe wie „vertikal“, und die horizontale
    // Last hat oft nirgends eine Wirkung
    let horizontal = false
    for (const s of einfluss_ergebnisse[nr]) {
        if (s.stab.co < 1.0 - 1.0e-12) return ['vertikal', 'horizontal', 'senkrecht']
        if (Math.max(s.max.horizontal.wert, -s.min.horizontal.wert) > 0.00005) horizontal = true
    }
    if (horizontal) return ['vertikal', 'horizontal']
    return ['vertikal']
}

//---------------------------------------------------------------------------------------------------------------
function eta_kopf(nr: number, art: TLastrichtung, anzahl: number): string {
    //-----------------------------------------------------------------------------------------------------------
    let einheit = '-'
    if (einfluss_liste[nr].einheit !== '') einheit = einfluss_liste[nr].einheit
    if (anzahl === 1) return 'η [' + einheit + ']'
    return 'η ' + lastrichtung_text(art) + ' [' + einheit + ']'
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_extremtabelle(nr: number): TEinflussTabelle {
    //-----------------------------------------------------------------------------------------------------------
    // größte und kleinste Ordinate mit ihrer Stelle, je Lastrichtung
    const richtungen = richtungen_noetig(nr)
    const tabelle: TEinflussTabelle = { kopf: [msg('Last'), 'max η', msg('Stab'), 'x [m]', 'min η', msg('Stab'), 'x [m]'], zeilen: [] }
    for (const art of richtungen) {
        const e = einfluss_extrem(nr, art)
        if (e === null) continue
        tabelle.zeilen.push([lastrichtung_text(art), eta_text(e.max.wert), e.max_stab, myFormat(e.max.x, 3, 3),
            eta_text(e.min.wert), e.min_stab, myFormat(e.min.x, 3, 3)])
    }
    return tabelle
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_tabelle(nr: number): TEinflussTabelle {
    //-----------------------------------------------------------------------------------------------------------
    // Ordinaten der Einflusslinie nr (ab 0) aller Stäbe, an einem Sprung zwei Zeilen mit gleichem x
    const richtungen = richtungen_noetig(nr)
    const tabelle: TEinflussTabelle = { kopf: [msg('Stab'), 'x [m]'], zeilen: [] }
    for (const art of richtungen) tabelle.kopf.push(eta_kopf(nr, art, richtungen.length))
    for (const s of einfluss_ergebnisse[nr]) {
        for (const p of s.punkte) {
            const zeile = [stab_text(s.stab), myFormat(p.x, 3, 3)]
            for (const art of richtungen) zeile.push(eta_text(p[art]))
            tabelle.zeilen.push(zeile)
        }
    }
    return tabelle
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_erlaeuterung(): string[] {
    //-----------------------------------------------------------------------------------------------------------
    return [
        msg('Die Ordinate η ist der Wert der Größe, wenn an der Stelle x die Last 1 steht. Lineare Rechnung nach Theorie I. Ordnung, ohne die eingegebenen Lasten.'),
        msg('Last „vertikal“: nach unten. Last „horizontal“: nach rechts. Last „senkrecht zum Stab“: in Richtung der gestrichelten Faser. x zählt ab dem Beginn des elastischen Stabteils, im starren Ende am Stabanfang ist x negativ. An einem Sprung stehen zwei Zeilen mit gleichem x.'),
    ]
}

//---------------------------------------------------------------------------------------------------------------
function tabelle_zeichnen(ziel: HTMLElement, daten: TEinflussTabelle) {
    //-----------------------------------------------------------------------------------------------------------
    const table = document.createElement('table')
    table.className = 'output_table'
    table.style.border = 'none'
    const kopfzeile = table.createTHead().insertRow()
    for (const text of daten.kopf) {
        const th = document.createElement('th')
        th.className = 'table_cell_center'
        th.textContent = text
        kopfzeile.appendChild(th)
    }
    const tbody = table.createTBody()
    for (const zeile of daten.zeilen) {
        const tr = tbody.insertRow()
        for (let j = 0; j < zeile.length; j++) {
            const td = tr.insertCell()
            td.textContent = zeile[j]
            td.className = 'table_cell_right'
            if (j === 0) td.className = 'table_cell_center'
        }
    }
    ziel.appendChild(table)
}

//---------------------------------------------------------------------------------------------------------------
export function ausgabe_einflusslinien(newDiv: HTMLDivElement) {
    //-----------------------------------------------------------------------------------------------------------
    const absatz = (text: string, fett = false) => {
        const p = document.createElement('p')
        p.textContent = text
        if (fett) p.style.fontWeight = 'bold'
        newDiv.appendChild(p)
        return p
    }
    absatz(msg('Einflusslinien'), true)
    for (const text of einfluss_erlaeuterung()) absatz(text)

    for (let nr = 0; nr < einfluss_liste.length; nr++) {
        absatz(msg('Einflusslinie') + ' ' + einfluss_liste[nr].name, true)
        tabelle_zeichnen(newDiv, einfluss_extremtabelle(nr))
        const p = document.createElement('p')
        const knopf = document.createElement('button')
        knopf.type = 'button'
        knopf.textContent = 'CSV'
        knopf.title = msg('Tabelle für Excel, LibreOffice Calc usw.')
        knopf.style.fontSize = '1rem'
        knopf.addEventListener('click', () => { text_speichern(einfluss_csv(nr, navigator.language), 'einflusslinie_' + (nr + 1) + '.csv', 'csv') })
        p.appendChild(knopf)
        newDiv.appendChild(p)
        tabelle_zeichnen(newDiv, einfluss_tabelle(nr))
    }
}
