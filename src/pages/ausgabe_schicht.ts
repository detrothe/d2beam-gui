// Ausgabe der Schichtspannungen (Schichtenstab): je Teilelement eine Tabelle mit σ des Betons an den Schichtgrenzen
// und σ des Stahls je Bewehrungslage, an Anfang, Mitte und Ende des Elements und an der Stelle des betragsgrößten
// Moments. Spannungen aus N, M und der Temperatur des Lastfalls bzw. der Kombination (schicht_rechnen.ts).

import { msg } from '@lit/localize';
import { el, nelem } from './rechnen';
import { el_name } from './elementnamen';
import { myFormat } from './utility';
import { sg_zeilen, type TZeile } from './extremwerte';
import type { TSchichtSpannungen } from './schicht_rechnen';

// N und M an der Stelle x, linear zwischen den Zeilen der Zustandslinie
function n_m_bei(zeilen: TZeile[], x: number): [number, number] {
    let i = 1
    while (i < zeilen.length - 1 && zeilen[i].x < x) i++
    const a = zeilen[i - 1], b = zeilen[i]
    const t = b.x > a.x ? Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))) : 1
    return [a.N + t * (b.N - a.N), a.M + t * (b.M - a.M)]
}

// Daten der Tabellen (für die Ausgabe im Browser und im PDF)
export interface TSchichtTabelle {
    ielem: number; titel: string; xs: number[]; x_max_M: number | null;
    zeilen: { zbar: number; text: string; werte: number[]; stahl: boolean }[];
}

export function hat_schichtstaebe(): boolean {
    for (let ielem = 0; ielem < nelem; ielem++) if (ist_schicht(ielem)) return true
    return false
}
const ist_schicht = (ielem: number) => typeof (el[ielem] as any)?.spannungen_bei === 'function' && el[ielem].isActive

export function schicht_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean): TSchichtTabelle[] {
    const erg: TSchichtTabelle[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        const e = el[ielem] as any
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const L = zeilen[zeilen.length - 1].x

        // Stellen: Anfang, Mitte, Ende, betragsgrößtes Moment
        const xs = [zeilen[0].x, (zeilen[0].x + L) / 2, L]
        let zm = zeilen[0]
        for (const z of zeilen) if (Math.abs(z.M) > Math.abs(zm.M)) zm = z
        if (xs.every((x) => Math.abs(x - zm.x) > 1e-6)) xs.push(zm.x)
        xs.sort((a, b) => a - b)
        const sp: TSchichtSpannungen[] = xs.map((x) => { const [N, M] = n_m_bei(zeilen, x); return e.spannungen_bei(x, N, M, lf) })
        const rund = (v: number) => Math.abs(v) < 0.005 ? 0 : v

        const t: TSchichtTabelle = {
            ielem, titel: 'Element ' + el_name(ielem) + (e.sd?.q?.veraenderlich ? '  (' + msg('Voute: z̄ an der ersten Stelle') + ')' : ''),
            xs, x_max_M: Math.abs(zm.M) > 0 ? xs.find((x) => Math.abs(x - zm.x) <= 1e-6) ?? null : null, zeilen: [],
        }
        // Beton: jede Schichtgrenze einmal (Sprünge der Breite haben zwei Zeilen mit gleichem z̄)
        const n = sp[0].zeilen.length
        for (let k = 0; k < n; k++) {
            if (k > 0 && sp.every((s) => Math.abs(s.zeilen[k].zbar - s.zeilen[k - 1].zbar) < 1e-9)) continue
            t.zeilen.push({ zbar: sp[0].zeilen[k].zbar, text: msg('Beton'), werte: sp.map((s) => rund(s.zeilen[k].s)), stahl: false })
        }
        // Stahl je Lage, nach z̄ sortiert
        const lagen = sp[0].stahl.map((l, k) => ({ l, k })).sort((a, b) => a.l.zbar - b.l.zbar)
        for (const { l, k } of lagen) {
            t.zeilen.push({ zbar: l.zbar, text: msg('Stahl') + ' ' + l.satz + ' (' + myFormat(l.As, 2, 2) + ' cm²)',
                werte: sp.map((s) => rund(s.stahl[k].s)), stahl: true })
        }
        erg.push(t)
    }
    return erg
}

export const SCHICHT_TITEL = () => msg('Schichtspannungen σ [N/mm²]')

export function ausgabe_schichtspannungen(newDiv: HTMLDivElement, lf: number, gleichgewicht: boolean, theorie2: boolean) {
    if (!hat_schichtstaebe()) return
    const kopf = document.createElement('p')
    kopf.innerHTML = '<b>' + SCHICHT_TITEL() + '</b>'
    kopf.title = msg('Beton an den Schichtgrenzen, Stahl je Bewehrungslage, Zug positiv; z̄ ab Oberkante')
    newDiv.appendChild(kopf)

    for (const t of schicht_tabellen(lf, gleichgewicht, theorie2)) {
        const tag = document.createElement('p')
        tag.innerHTML = '<b>' + t.titel + '</b>'
        newDiv.appendChild(tag)

        const table = document.createElement('table')
        table.setAttribute('class', 'output_table')
        table.style.border = 'none'
        newDiv.appendChild(table)
        const row = table.createTHead().insertRow()
        const th = (html: string, title = '') => {
            const c = document.createElement('th'); c.innerHTML = html; c.title = title
            c.setAttribute('class', 'table_cell_center'); row.appendChild(c)
        }
        th('z̄&nbsp;[cm]', msg('Abstand von der Oberkante'))
        th('', '')
        for (const x of t.xs) th('x = ' + myFormat(x, 2, 2) + '&nbsp;m', x === t.x_max_M ? msg('Stelle des betragsgrößten Moments') : '')

        for (const z of t.zeilen) {
            const r = table.insertRow(-1)
            const c0 = r.insertCell(0); c0.textContent = myFormat(z.zbar, 1, 1); c0.setAttribute('class', 'table_cell_right')
            const c1 = r.insertCell(1); c1.textContent = z.text; c1.setAttribute('class', 'table_cell_center')
            z.werte.forEach((v, k) => {
                const c = r.insertCell(k + 2); c.textContent = myFormat(v, 2, 2); c.setAttribute('class', 'table_cell_right')
                if (z.stahl) c.style.fontWeight = 'bold'
            })
        }
    }
}
