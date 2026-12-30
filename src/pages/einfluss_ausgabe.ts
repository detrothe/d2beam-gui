// Einflusslinien im Tab Ausdruck: je Linie die Größtwerte und eine Tabelle mit den Ordinaten, CSV.
// Die Zeilen verwendet auch die PDF-Ausgabe (mypdf.ts).
import { msg, str } from '@lit/localize'
import { einfluss_csv, einfluss_ergebnisse, einfluss_extrem, einfluss_liste, stab_text, type TLastrichtung } from './einflusslinien'
import { einfluss_auswertungen, einfluss_groesstwert, einfluss_lasten, einfluss_mit_lasten, type TEinflussStellung } from './einfluss_lasten'
import { einheit_kraft, faktor_einheit_kraft } from './rechnen_optionen'
import { myFormat } from './utility'
import { text_speichern } from './zv_export'

export interface TEinflussTabelle { kopf: string[], zeilen: string[][] }

//---------------------------------------------------------------------------------------------------------------
export function eta_text(wert: number, stellen = 4): string {
    //-----------------------------------------------------------------------------------------------------------
    if (Math.abs(wert) < 0.5 * Math.pow(10.0, -stellen)) wert = 0.0         // sonst steht dort −0,0000
    return myFormat(wert, stellen, stellen)
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_stellen(nr: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Nachkommastellen der Ordinaten: 4, bei Verformungen so viele, dass der größte Wert mindestens 4 gültige Ziffern hat
    if (!einfluss_liste[nr].verformung) return 4
    let groesster = 0.0
    for (const s of einfluss_ergebnisse[nr]) {
        for (const p of s.punkte) groesster = Math.max(groesster, Math.abs(p.vertikal), Math.abs(p.horizontal), Math.abs(p.senkrecht))
    }
    if (groesster < 1.0e-9) return 4
    const stellen = 3 - Math.floor(Math.log10(groesster))
    return Math.min(Math.max(stellen, 4), 9)
}

//---------------------------------------------------------------------------------------------------------------
function ergebnis_einheit(nr: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Einheit von F·η: Kraft, Moment oder Verformung
    const linie = einfluss_liste[nr]
    if (!linie.verformung) return einheit_kraft + linie.einheit
    if (linie.groesse === 'φ') return 'mrad'
    return 'mm'
}

//---------------------------------------------------------------------------------------------------------------
function ergebnis_text(nr: number, wert: number): string {
    //-----------------------------------------------------------------------------------------------------------
    if (einfluss_liste[nr].verformung) return eta_text(wert, 3)
    return kraft_text(wert)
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
        if (Math.max(s.max.horizontal.wert, -s.min.horizontal.wert) > 0.5 * Math.pow(10.0, -einfluss_stellen(nr))) horizontal = true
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
    const stellen = einfluss_stellen(nr)
    const tabelle: TEinflussTabelle = { kopf: [msg('Last'), 'max η', msg('Stab'), 'x [m]', 'min η', msg('Stab'), 'x [m]'], zeilen: [] }
    for (const art of richtungen) {
        const e = einfluss_extrem(nr, art)
        if (e === null) continue
        tabelle.zeilen.push([lastrichtung_text(art), eta_text(e.max.wert, stellen), e.max_stab, myFormat(e.max.x, 3, 3),
            eta_text(e.min.wert, stellen), e.min_stab, myFormat(e.min.x, 3, 3)])
    }
    return tabelle
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_wert_text(nr: number, art: TLastrichtung, vorzeichen: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // „max M = 123,45 kNm“ aus Gleichlast und Lastzug
    let text = 'max '
    if (vorzeichen < 0.0) text = 'min '
    const S = einfluss_groesstwert(nr, art, vorzeichen).S
    return text + einfluss_liste[nr].groesse + ' = ' + ergebnis_text(nr, S) + ' ' + ergebnis_einheit(nr)
}

//---------------------------------------------------------------------------------------------------------------
function kraft_text(wert: number): string {
    //-----------------------------------------------------------------------------------------------------------
    wert *= faktor_einheit_kraft
    if (Math.abs(wert) < 0.005) wert = 0.0                           // sonst steht dort −0,00
    return myFormat(wert, 2, 2)
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_verschiebung_text(nr: number, wert: number): string {
    //-----------------------------------------------------------------------------------------------------------
    // Bild „Verformungen“: Sprung 1 ohne Einheit, bei den Verformungen infolge der Last 1 kN bzw. des Moments 1 kNm
    const linie = einfluss_liste[nr]
    if (!linie || !linie.verformung) return myFormat(wert, 4, 4)
    let einheit = ' mm/kN'
    if (linie.groesse === 'φ') einheit = ' mm/kNm'
    return eta_text(wert, einfluss_stellen(nr)) + einheit
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_text(): string {
    //-----------------------------------------------------------------------------------------------------------
    // die Lasten der Auswertung, '' = keine eingegeben
    const teile: string[] = []
    if (einfluss_lasten.q > 0.0) {
        let bezug = msg('je m Stablänge')
        if (einfluss_lasten.projektion) bezug = msg('je m Grundriss (Last vertikal) bzw. Höhe (Last horizontal)')
        teile.push(msg('Gleichlast') + ' q = ' + myFormat(einfluss_lasten.q, 0, 3) + ' kN/m, ' + bezug)
    }
    if (einfluss_lasten.F.length > 0) {
        const F = einfluss_lasten.F.map((wert) => myFormat(wert, 0, 3)).join('; ')
        let text = msg('Lastzug') + ' F = ' + F + ' kN'
        if (einfluss_lasten.F.length > 1) {
            const abstaende: string[] = []
            for (let i = 1; i < einfluss_lasten.d.length; i++) abstaende.push(myFormat(einfluss_lasten.d[i] - einfluss_lasten.d[i - 1], 0, 3))
            text += ', ' + msg('Abstände') + ' ' + abstaende.join('; ') + ' m'
            if (einfluss_lasten.umkehren) text += ', ' + msg('auch in umgekehrter Reihenfolge')
        }
        teile.push(text)
    }
    if (teile.length === 0) return ''
    return msg('Auswertung für') + ': ' + teile.join('. ') + '.'
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_auswertungstabelle(nr: number): TEinflussTabelle {
    //-----------------------------------------------------------------------------------------------------------
    // Flächen der positiven und negativen Bereiche, dazu max S und min S aus Gleichlast und Lastzug je Lastrichtung
    const linie = einfluss_liste[nr]
    let einheit_flaeche = 'm'
    if (linie.einheit !== '') einheit_flaeche = 'm²'
    if (linie.verformung) einheit_flaeche = 'm·' + linie.einheit
    const stellen = einfluss_stellen(nr)
    const einheit = ' [' + ergebnis_einheit(nr) + ']'
    const tabelle: TEinflussTabelle = { kopf: [msg('Last'), '', msg('Fläche') + ' ∫η ds [' + einheit_flaeche + ']'], zeilen: [] }
    const mit_lasten = einfluss_mit_lasten()
    if (mit_lasten) tabelle.kopf.push(msg('aus Gleichlast') + einheit, msg('aus Lastzug') + einheit, linie.groesse + einheit)
    for (const art of richtungen_noetig(nr)) {
        for (const vorzeichen of [1.0, -1.0]) {
            const a = einfluss_auswertungen[nr][art]
            let name = 'max'
            let flaeche = a.flaeche_pos
            if (vorzeichen < 0.0) {
                name = 'min'
                flaeche = a.flaeche_neg
            }
            const zeile = [lastrichtung_text(art), name, eta_text(flaeche, stellen)]
            if (mit_lasten) {
                const w = einfluss_groesstwert(nr, art, vorzeichen)
                zeile.push(ergebnis_text(nr, w.q), ergebnis_text(nr, w.zug), ergebnis_text(nr, w.S))
            }
            tabelle.zeilen.push(zeile)
        }
    }
    return tabelle
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_stellungen(nr: number): { titel: string, tabelle: TEinflussTabelle }[] {
    //-----------------------------------------------------------------------------------------------------------
    // ungünstigste Stellungen des Lastzugs: Ort jeder Last, Ordinate und Beitrag
    const linie = einfluss_liste[nr]
    let einheit = '-'
    if (linie.einheit !== '') einheit = linie.einheit
    const liste: { titel: string, tabelle: TEinflussTabelle }[] = []
    const dazu = (name: string, art: TLastrichtung, stellung: TEinflussStellung | null) => {
        if (stellung === null) return
        let titel = msg(str`Lastzug für ${name} ${linie.groesse}, Last ${lastrichtung_text(art)}, Fahrweg Stab ${stellung.weg}`)
        if (stellung.umgekehrt) titel += ', ' + msg('umgekehrte Reihenfolge')
        const tabelle: TEinflussTabelle = {
            kopf: [msg('Nr.'), 'F [' + einheit_kraft + ']', msg('Stab'), 'x [m]', 'η [' + einheit + ']', 'F·η [' + ergebnis_einheit(nr) + ']'], zeilen: []
        }
        for (let i = 0; i < stellung.achsen.length; i++) {
            const a = stellung.achsen[i]
            let ort = msg('daneben')
            let x = '–'
            if (a.stab !== null) {
                ort = stab_text(a.stab)
                x = myFormat(a.x, 3, 3)
            }
            tabelle.zeilen.push([String(i + 1), kraft_text(a.F), ort, x, eta_text(a.eta, einfluss_stellen(nr)), ergebnis_text(nr, a.F * a.eta)])
        }
        liste.push({ titel, tabelle })
    }
    for (const art of richtungen_noetig(nr)) {
        dazu('max', art, einfluss_auswertungen[nr][art].zug_max)
        dazu('min', art, einfluss_auswertungen[nr][art].zug_min)
    }
    return liste
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_tabelle(nr: number): TEinflussTabelle {
    //-----------------------------------------------------------------------------------------------------------
    // Ordinaten der Einflusslinie nr (ab 0) aller Stäbe, an einem Sprung zwei Zeilen mit gleichem x
    const richtungen = richtungen_noetig(nr)
    const stellen = einfluss_stellen(nr)
    const tabelle: TEinflussTabelle = { kopf: [msg('Stab'), 'x [m]'], zeilen: [] }
    for (const art of richtungen) tabelle.kopf.push(eta_kopf(nr, art, richtungen.length))
    for (const s of einfluss_ergebnisse[nr]) {
        for (const p of s.punkte) {
            const zeile = [stab_text(s.stab), myFormat(p.x, 3, 3)]
            for (const art of richtungen) zeile.push(eta_text(p[art], stellen))
            tabelle.zeilen.push(zeile)
        }
    }
    return tabelle
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_erlaeuterung(): string[] {
    //-----------------------------------------------------------------------------------------------------------
    const texte = [
        msg('Die Ordinate η ist der Wert der Größe, wenn an der Stelle x die Last 1 steht. Lineare Rechnung nach Theorie I. Ordnung, ohne die eingegebenen Lasten.'),
        msg('Last „vertikal“: nach unten. Last „horizontal“: nach rechts. Last „senkrecht zum Stab“: in Richtung der gestrichelten Faser. x zählt ab dem Beginn des elastischen Stabteils, im starren Ende am Stabanfang ist x negativ. An einem Sprung stehen zwei Zeilen mit gleichem x.'),
    ]
    if (einfluss_liste.some((linie) => linie.verformung)) {
        texte.push(msg('Verformungen: u ist die Verschiebung nach rechts, w die nach unten, φ die Verdrehung gegen den Uhrzeigersinn an der Stelle x, jeweils für die Last 1 kN.'))
    }
    return texte
}

//---------------------------------------------------------------------------------------------------------------
export function einfluss_lasten_erlaeuterung(): string {
    //-----------------------------------------------------------------------------------------------------------
    return msg('Für max steht die Gleichlast nur auf den Bereichen mit positiven, für min nur auf denen mit negativen Ordinaten. Der Lastzug steht immer als Ganzes in der ungünstigsten Stellung, auch Lasten mit entlastender Wirkung zählen mit. Lasten neben dem Fahrweg wirken nicht.')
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
    const lasten_text = einfluss_lasten_text()
    if (lasten_text !== '') {
        absatz(lasten_text)
        absatz(einfluss_lasten_erlaeuterung())
    }

    for (let nr = 0; nr < einfluss_liste.length; nr++) {
        absatz(msg('Einflusslinie') + ' ' + einfluss_liste[nr].name, true)
        tabelle_zeichnen(newDiv, einfluss_extremtabelle(nr))
        tabelle_zeichnen(newDiv, einfluss_auswertungstabelle(nr))
        for (const stellung of einfluss_stellungen(nr)) {
            absatz(stellung.titel)
            tabelle_zeichnen(newDiv, stellung.tabelle)
        }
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
