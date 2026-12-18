// Ausgabe der Schichtspannungen (Schichtenstab): je Teilelement eine Tabelle mit σ des Betons an den Schichtgrenzen
// und σ des Stahls je Bewehrungslage, an Anfang, Mitte und Ende des Elements und an der Stelle des betragsgrößten
// Moments. Spannungen aus N, M und der Temperatur des Lastfalls bzw. der Kombination (schicht_rechnen.ts).

import { msg } from '@lit/localize';
import { el, nelem } from './rechnen';
import { el_name } from './elementnamen';
import { myFormat } from './utility';
import { sg_zeilen, type TZeile } from './extremwerte';
import type { THauptspannung, TSchichtSpannungen } from './schicht_rechnen';
import type { TIdeellSpannung } from './ideell';
import { schicht_optionen } from './schichtenstab';

// Tabellen in Ausgabe und PDF bleiben linear (Zustand I), auch wenn die Grafik Zustand II zeigt
function linear<T>(f: () => T): T {
    const alt = schicht_optionen.gerissen
    schicht_optionen.gerissen = false
    try { return f() } finally { schicht_optionen.gerissen = alt }
}

// N und M an der Stelle x, linear zwischen den Zeilen der Zustandslinie
function n_m_bei(zeilen: TZeile[], x: number): [number, number] {
    let i = 1
    while (i < zeilen.length - 1 && zeilen[i].x < x) i++
    const a = zeilen[i - 1], b = zeilen[i]
    const t = b.x > a.x ? Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))) : 1
    return [a.N + t * (b.N - a.N), a.M + t * (b.M - a.M)]
}

// N, M, V und dN/dx an der Stelle x (Hauptspannungen)
function schnitt_bei(zeilen: TZeile[], x: number): { N: number; M: number; V: number; dN: number } {
    let i = 1
    while (i < zeilen.length - 1 && zeilen[i].x < x) i++
    const a = zeilen[i - 1], b = zeilen[i], dx = b.x - a.x
    const t = dx > 0 ? Math.min(1, Math.max(0, (x - a.x) / dx)) : 1
    return { N: a.N + t * (b.N - a.N), M: a.M + t * (b.M - a.M), V: a.V + t * (b.V - a.V), dN: dx > 0 ? (b.N - a.N) / dx : 0 }
}

// Stellen der Tabellen: Anfang, Mitte, Ende und betragsgrößtes Moment
function stellen(zeilen: TZeile[]): { xs: number[]; zm: TZeile } {
    const L = zeilen[zeilen.length - 1].x
    const xs = [zeilen[0].x, (zeilen[0].x + L) / 2, L]
    let zm = zeilen[0]
    for (const z of zeilen) if (Math.abs(z.M) > Math.abs(zm.M)) zm = z
    if (xs.every((x) => Math.abs(x - zm.x) > 1e-6)) xs.push(zm.x)
    xs.sort((a, b) => a - b)
    return { xs, zm }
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
// Biegestab mit Bewehrung bzw. Spannglied (ideell.ts)
const ist_ideell = (ielem: number) => !!(el[ielem] as any)?.ideell_bs && el[ielem].isActive
export function hat_ideell_staebe(): boolean {
    for (let ielem = 0; ielem < nelem; ielem++) if (ist_ideell(ielem)) return true
    return false
}
const ist_schicht = (ielem: number) => typeof (el[ielem] as any)?.spannungen_bei === 'function' && el[ielem].isActive

export function schicht_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean): TSchichtTabelle[] {
    return linear(() => schicht_tabellen_(lf, gleichgewicht, theorie2))
}
function schicht_tabellen_(lf: number, gleichgewicht: boolean, theorie2: boolean): TSchichtTabelle[] {
    const erg: TSchichtTabelle[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        const e = el[ielem] as any
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const { xs, zm } = stellen(zeilen)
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
            // Spannglied: z̄ an der ersten Stelle (der Verlauf ist im Element gekrümmt)
            const text = l.spann ? msg('Spannglied') + ' ' + l.spann + ' (' + l.satz + ', ' + myFormat(l.As, 2, 2) + ' cm²)'
                : msg('Stahl') + ' ' + l.satz + ' (' + myFormat(l.As, 2, 2) + ' cm²)'
            t.zeilen.push({ zbar: l.zbar, text,
                werte: sp.map((s) => rund(s.stahl[k].s)), stahl: true })
        }
        erg.push(t)
    }
    // Biegestab mit Bewehrung bzw. Spannglied (ideelle Querschnittswerte): Beton oben und unten, Stahl, Spannglied
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_ideell(ielem)) continue
        const e = el[ielem] as any
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const { xs, zm } = stellen(zeilen)
        const sp: TIdeellSpannung[][] = xs.map((x) => { const [N, M] = n_m_bei(zeilen, x); return e.ideell_spannungen_bei(x, N, M, lf) })
        if (sp[0].length === 0) continue
        const rund = (v: number) => Math.abs(v) < 0.005 ? 0 : v
        const t: TSchichtTabelle = {
            ielem, titel: 'Element ' + el_name(ielem) + '  (' + msg('ideelle Querschnittswerte') + ')',
            xs, x_max_M: Math.abs(zm.M) > 0 ? xs.find((x) => Math.abs(x - zm.x) <= 1e-6) ?? null : null, zeilen: [],
        }
        sp[0].forEach((z, k) => {
            const text = z.spann ? msg('Spannglied') + ' ' + z.spann + ' (' + z.satz + ', ' + myFormat(z.As ?? 0, 2, 2) + ' cm²)'
                : z.stahl ? msg('Stahl') + ' ' + z.satz + ' (' + myFormat(z.As ?? 0, 2, 2) + ' cm²)' : msg('Beton')
            t.zeilen.push({ zbar: z.zbar, text, werte: sp.map((s) => rund(s[k].s)), stahl: z.stahl })
        })
        t.zeilen.sort((a, b) => a.zbar - b.zbar)
        erg.push(t)
    }
    return erg
}

export const SCHICHT_TITEL = () => msg('Schichtspannungen σ [N/mm²]')

export function ausgabe_schichtspannungen(newDiv: HTMLDivElement, lf: number, gleichgewicht: boolean, theorie2: boolean) {
    if (!hat_schichtstaebe() && !hat_ideell_staebe()) return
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
    ausgabe_hauptspannungen(newDiv, lf, gleichgewicht, theorie2)
}

//------------------------------------------------------------------------------------------------
// Hauptspannungen im Beton (Nachlauf, schicht_rechnen.ts: τ b = −dF/dx) an denselben Stellen wie die
// Schichtspannungen, je Stelle auf den Höhen Ober- und Unterkante, innere Schichtgrenzen (bei einem Sprung der
// Breite mit der Breite darunter) und Bezugsachse, beim Rechteck zusätzlich auf halbem Weg zur Achse.
export interface THauptTabelle {
    ielem: number; titel: string; fctm: number; x_max_M: number | null;
    zeilen: (THauptspannung & { x: number; riss: boolean; erste: boolean })[];
}

export const HAUPT_TITEL = () => msg('Hauptspannungen im Beton [N/mm²]')
export const HAUPT_HINWEIS = () => msg('linear gerechnet (ungerissener Zustand); τ aus dem Gleichgewicht am Stabstück; θ1 = Richtung von σ1 gegen die Stabachse, z nach unten; Riss senkrecht zu σ1, wo σ1 ≥ f_ctm')

export function haupt_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean): THauptTabelle[] {
    return linear(() => haupt_tabellen_(lf, gleichgewicht, theorie2))
}
function haupt_tabellen_(lf: number, gleichgewicht: boolean, theorie2: boolean): THauptTabelle[] {
    const erg: THauptTabelle[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        const e = el[ielem] as any
        if (typeof e.hauptspannungen_bei !== 'function') continue
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const { xs, zm } = stellen(zeilen)
        const fctm: number = e.fctm()
        const t: THauptTabelle = {
            ielem, titel: 'Element ' + el_name(ielem), fctm, zeilen: [],
            x_max_M: Math.abs(zm.M) > 0 ? xs.find((x) => Math.abs(x - zm.x) <= 1e-6) ?? null : null,
        }
        for (const x of xs) {
            const g = schnitt_bei(zeilen, x)
            const sp: TSchichtSpannungen = e.spannungen_bei(x, g.N, g.M, lf)
            let zs = [sp.zo, sp.zu, ...sp.zeilen.map((r) => r.z)]
            if (sp.zo < 0 && sp.zu > 0) zs.push(0)
            zs.sort((a, b) => a - b)
            zs = zs.filter((z, k) => k === 0 || z - zs[k - 1] > 1e-9)
            if (zs.length < 5 && sp.zo < 0 && sp.zu > 0) { zs.push(sp.zo / 2, sp.zu / 2); zs.sort((a, b) => a - b) }
            const ps: THauptspannung[] = e.hauptspannungen_bei(x, g.N, g.M, g.dN, g.V, zs, lf)
            ps.forEach((p, k) => t.zeilen.push({ ...p, x, riss: fctm > 0 && p.s1 >= fctm, erste: k === 0 }))
        }
        erg.push(t)
    }
    return erg
}

const rund = (v: number) => Math.abs(v) < 0.005 ? 0 : v
// θ1 in Grad im Bereich (−90°, 90°], NaN (Ausgabe „–“) ohne Spannung
function theta_grad(z: THauptspannung): number {
    if (Math.abs(z.s1) < 0.005 && Math.abs(z.s2) < 0.005) return NaN
    let t = z.theta * 180 / Math.PI
    if (t <= -89.95) t = 90
    return Math.abs(t) < 0.05 ? 0 : t
}
export const haupt_werte = (z: THauptspannung) => [rund(z.sx), rund(z.tau), rund(z.s1), rund(z.s2), theta_grad(z)]
export const haupt_text = (v: number, k: number) => Number.isNaN(v) ? '–' : myFormat(v, k === 4 ? 1 : 2, k === 4 ? 1 : 2)

function ausgabe_hauptspannungen(newDiv: HTMLDivElement, lf: number, gleichgewicht: boolean, theorie2: boolean) {
    const tabellen = haupt_tabellen(lf, gleichgewicht, theorie2)
    if (tabellen.length === 0) return
    const kopf = document.createElement('p')
    kopf.innerHTML = '<b>' + HAUPT_TITEL() + '</b>'
    kopf.title = HAUPT_HINWEIS()
    newDiv.appendChild(kopf)

    for (const t of tabellen) {
        const tag = document.createElement('p')
        tag.innerHTML = '<b>' + t.titel + '</b>' + (t.fctm > 0 ? ', f<sub>ctm</sub> = ' + myFormat(t.fctm, 1, 2) + ' N/mm²' : '')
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
        th('x&nbsp;[m]'); th('z̄&nbsp;[cm]', msg('Abstand von der Oberkante'))
        th('σ<sub>x</sub>'); th('τ<sub>xz</sub>'); th('σ<sub>1</sub>'); th('σ<sub>2</sub>')
        th('θ<sub>1</sub>&nbsp;[°]', msg('Richtung von σ1 gegen die Stabachse, z nach unten'))
        if (t.fctm > 0) th(msg('Riss'), msg('σ1 ≥ f_ctm: Riss senkrecht zu σ1'))
        for (const z of t.zeilen) {
            const r = table.insertRow(-1)
            const zelle = (text: string, k: number, fett = false) => {
                const c = r.insertCell(k); c.textContent = text; c.setAttribute('class', 'table_cell_right')
                if (fett) c.style.fontWeight = 'bold'
                if (z.erste) c.style.borderTop = '1px solid #c0c0c0'
            }
            zelle(z.erste ? myFormat(z.x, 2, 2) + (z.x === t.x_max_M ? ' *' : '') : '', 0)
            zelle(myFormat(z.zbar, 1, 1), 1)
            haupt_werte(z).forEach((v, k) => zelle(haupt_text(v, k), k + 2, k === 2 && z.riss))
            if (t.fctm > 0) zelle(z.riss ? msg('ja') : '', 7)
        }
        if (t.x_max_M !== null) {
            const p = document.createElement('p')
            p.textContent = '* ' + msg('Stelle des betragsgrößten Moments')
            newDiv.appendChild(p)
        }
    }
    const h = document.createElement('p')
    h.textContent = HAUPT_HINWEIS()
    newDiv.appendChild(h)
}
