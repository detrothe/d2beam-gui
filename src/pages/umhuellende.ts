// Umhüllende über gewählte Kombinationen (Stufe 6d, Entwurf doku/entwurf/federgelenke_entwurf.md)
//
// Eingabe im Tab Kombinationen, Tabelle „Umhüllende“: je Zeile Bezeichnung und Liste der Kombinationen, z. B.
// „1-3; 5“ (Kombinationen) oder „B1-B6“ (Bauphasen). Die Umhüllende wird nicht gerechnet, sondern beim Zeichnen
// aus den Ergebnissen der Kombinationen gebildet (max/min je Stelle mit der maßgebenden Kombination).

import { msg } from '@lit/localize';
import { lagerkraefte, lagerkraefte_kombi, bau_zustand_komb, bau_stab_status, bau_lager_gesetzt } from './rechnen_ergebnisse';
import { ausgabe_gleichgewichtSG } from './rechnen_optionen';
import { el as element } from './rechnen_system';
import { THIIO_flag, matprop_flag, faktor_einheit_kraft, einheit_kraft } from './rechnen_optionen';
import { nelem, nnodes, node, nlastfaelle, nkombinationen } from './rechnen_zustand';
import { System } from './globals';
import { nbau_r } from './kombination_nl';
import { sg_zeilen } from './extremwerte';
import { el_name } from './elementnamen';
import { myFormat } from './utility';

interface TUmhuellende {
    name: string
    text: string
}

let umhuellende: TUmhuellende[] = []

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
function komb_kurz(i: number, nbau: number): string {
    //--------------------------------------------------------------------------------------------
    // B3 bzw. K2 für die Beschriftung der maßgebenden Kombination
    return i < nbau ? 'B' + (i + 1) : 'K' + (i - nbau + 1)
}

//------------------------------------------------------------------------------------------------
// Auswertung (Grafik und Tabellen)
//------------------------------------------------------------------------------------------------

// Rechnung nach Th. II. O. bzw. nichtlinear: Kombinationen haben die Lastfall-Indizes 0 …, sonst nlastfaelle + k
function huelle_th2(): boolean {
    return !(THIIO_flag === 0 && matprop_flag === 0)
}

// Lastfall-Indizes aller Kombinationen
function huelle_lfs_alle(): number[] {
    const lf0 = huelle_th2() ? 0 : nlastfaelle
    return Array.from({ length: nkombinationen }, (_, k) => lf0 + k)
}

// Lastfall-Indizes der Kombinationen der Umhüllenden j (null, wenn die Liste ungültig ist)
export function huelle_lfs(j: number): number[] | null {
    const u = umhuellende[j]
    if (!u) return null
    const th2 = huelle_th2()
    const ind = huelle_indizes(u.text, th2 ? nbau_r : 0, nkombinationen)
    return ind ? ind.map((i) => th2 ? i : nlastfaelle + i) : null
}

// Kurzname der Kombination zum Lastfall-Index: B3, K2
export function huelle_kurz(lf: number): string {
    const th2 = huelle_th2()
    return komb_kurz(th2 ? lf : lf - nlastfaelle, th2 ? nbau_r : 0)
}

// Stab in der Kombination (Bauphase) eingebaut
function aktiv(ielem: number, lf: number): boolean {
    return !bau_zustand_komb[lf] || bau_stab_status(ielem, lf) === 0
}

// Abstand der Stabachse (Schwerpunkt) zur Oberseite und Unterseite [m]: zso aus dem Querschnitt, sonst h/2
// x [m] im elastischen Teil: beim Schichtenstab (Voute) die Werte an dieser Stelle, sonst in der Elementmitte
export function qs_oben_unten(ielem: number, x?: number): [number, number] {
    const e = element[ielem] as any
    const v = voute_werte(e, x)
    if (v) return [v.h / 2.0, v.h / 2.0]
    if (typeof e?.oben_unten_bei === 'function') return e.oben_unten_bei(x ?? (e.sl ?? 0) / 2)
    const h = e?.h ?? 0.0
    let zso = e?.zso ?? 0.0
    if (!(zso > 0.0 && zso < h)) zso = h / 2.0
    return [zso, h - zso]
}

// Rubin-Stab mit Voute: Querschnittswerte an der Stelle x (ohne Angabe Stabmitte), sonst null
function voute_werte(e: any, x?: number): { A: number, I: number, h: number } | null {
    if (typeof e?.voute_bei !== 'function') return null
    return e.voute_bei(x ?? (e.sl ?? 0) / 2)
}

// Querschnittswerte für die Spannungen an der Stelle x (nur bei einer Voute nötig): A [m²], I [m⁴], Abstand Schwerpunkt-Oberseite zo und -Unterseite zu [m]
export function spannung_qs(ielem: number, x?: number): { A: number, I: number, zo: number, zu: number } | null {
    const e = element[ielem] as any
    const v = voute_werte(e, x)
    if (v) return { A: v.A, I: v.I, zo: v.h / 2.0, zu: v.h / 2.0 }
    const A = e?.area ?? 0.0, I = e?.Iy ?? 0.0
    if (!(A > 0.0)) return null
    const [zo, zu] = qs_oben_unten(ielem)
    return { A, I, zo, zu }
}

// σ oben und unten in N/mm² (Schnittgrößen in kN und kNm)
function spannungen(qs: { A: number, I: number, zo: number, zu: number }, N: number, M: number): [number, number] {
    const n = N / qs.A, m = qs.I > 0.0 ? M / qs.I : 0.0
    return [(n - m * qs.zo) / 1000.0, (n + m * qs.zu) / 1000.0]
}

// σ oben und unten in N/mm² an der Stelle x [m] im elastischen Teil von Element ielem; Schichtenstab: Beton aus
// Dehnung und Krümmung des Schichtenquerschnitts an der Stelle (mit der Temperatur von Lastfall bzw. Kombination lf),
// sonst N/A ± M z/I; null ohne Querschnittswerte
export function spannungen_el(ielem: number, x: number, N: number, M: number, lf: number): [number, number] | null {
    const e = element[ielem] as any
    if (typeof e?.spannungen_bei === 'function') {
        const s = e.spannungen_bei(x, N, M, lf)
        return [s.so, s.su]
    }
    const qs = spannung_qs(ielem, x)
    return qs ? spannungen(qs, N, M) : null
}
export function hat_spannungen(ielem: number): boolean {
    return typeof (element[ielem] as any)?.spannungen_bei === 'function' || spannung_qs(ielem) !== null
}

// Komponenten der Umhüllenden je Stelle: N, V, M, σ oben, σ unten (σ NaN ohne Querschnittsfläche),
// w = Verschiebung senkrecht zur Stabachse (lokal, nur Grafik)
export const KOMP = ['N', 'V', 'M', 'so', 'su', 'w'] as const

export interface THuelleEl {
    ielem: number
    xs: number[]
    raster: boolean[]          // Stützstelle der Elementteilung (nicht eingefügte Extremstelle)
    max: number[][]            // [Komponente][Stelle]
    min: number[][]
    imax: number[][]           // maßgebende Kombination (Lastfall-Index)
    imin: number[][]
}

//------------------------------------------------------------------------------------------------
// Starre Stabenden (nur Grafik): Längen und N, V, M je [Knoten links, Anfang elastisch, Ende elastisch, Knoten rechts]
export type TStarr = (ielem: number, lf: number) => { aL: number, aR: number, N: number[], V: number[], M: number[] } | null

export function huelle_element(ielem: number, lfs: number[], gl: boolean, th2: boolean, starr: TStarr | null = null): THuelleEl | null {
    //--------------------------------------------------------------------------------------------
    // max/min über die Kombinationen lfs je Stelle. Die Stellen aller Kombinationen werden vereinigt, dazwischen
    // wird linear interpoliert; an Sprüngen (zwei Zeilen an derselben Stelle) gelten linker und rechter
    // Grenzwert getrennt. Kombinationen, in denen der Stab nicht eingebaut ist, zählen nicht mit.
    const eps = 1e-9
    const mit_s = hat_spannungen(ielem)
    type TKurve = { xs: number[], ws: number[][], lf: number, neu: boolean[] }
    const kurven: TKurve[] = []
    for (const lf of lfs) {
        if (!aktiv(ielem, lf)) continue
        const z = sg_zeilen(element[ielem], lf, gl, th2)
        if (z.length < 2) continue
        const ws = KOMP.map((k) => z.map((r) => {
            if (k === 'so' || k === 'su') return mit_s ? spannungen_el(ielem, r.x, r.N, r.M, lf)![k === 'so' ? 0 : 1] : NaN
            return r[k]     // N, V, M, w
        }))
        const xs = z.map((r) => r.x), neu = z.map((r) => r.neu)
        // starre Enden: Stellen -aL … 0 und Ende … Ende + aR (am Übergang ein Sprung zum elastischen Teil)
        const st = starr?.(ielem, lf)
        if (st && st.aL > 0.0) {
            xs.unshift(-st.aL, 0.0); neu.unshift(false, false)
            KOMP.forEach((k, c) => ws[c].unshift(...(k === 'N' || k === 'V' || k === 'M' ? [st[k][0], st[k][1]] : [NaN, NaN])))
        }
        if (st && st.aR > 0.0) {
            const xe = xs[xs.length - 1]
            xs.push(xe, xe + st.aR); neu.push(false, false)
            KOMP.forEach((k, c) => ws[c].push(...(k === 'N' || k === 'V' || k === 'M' ? [st[k][2], st[k][3]] : [NaN, NaN])))
        }
        kurven.push({ xs, ws, lf, neu })
    }
    if (kurven.length === 0) return null

    const wert = (k: TKurve, c: number, x: number, rechts: boolean): number => {
        const xs = k.xs, ws = k.ws[c], n = xs.length
        if (x <= xs[0] + eps) {
            let i = 0
            if (rechts) while (i + 1 < n && Math.abs(xs[i + 1] - xs[0]) <= eps) i++
            return ws[i]
        }
        if (x >= xs[n - 1] - eps) {
            let i = n - 1
            if (!rechts) while (i > 0 && Math.abs(xs[i - 1] - xs[n - 1]) <= eps) i--
            return ws[i]
        }
        for (let i = 1; i < n; i++) {
            if (Math.abs(xs[i] - x) <= eps) {
                let j = i
                if (rechts) while (j + 1 < n && Math.abs(xs[j + 1] - x) <= eps) j++
                return ws[j]
            }
            if (xs[i] > x) return ws[i - 1] + (x - xs[i - 1]) / (xs[i] - xs[i - 1]) * (ws[i] - ws[i - 1])
        }
        return ws[n - 1]
    }

    // Stellen vereinigen; Sprungstellen (in einer Kurve doppelt) zweimal (links, rechts)
    const stellen: { x: number, sprung: boolean, raster: boolean }[] = []
    for (const k of kurven) {
        for (let i = 0; i < k.xs.length; i++) {
            const doppelt = i > 0 && Math.abs(k.xs[i - 1] - k.xs[i]) <= eps
            const s = stellen.find((p) => Math.abs(p.x - k.xs[i]) <= eps)
            if (s) { if (doppelt) s.sprung = true; if (!k.neu[i]) s.raster = true }
            else stellen.push({ x: k.xs[i], sprung: doppelt, raster: !k.neu[i] })
        }
    }
    stellen.sort((a, b) => a.x - b.x)

    // In den starren Enden verlaufen alle Kombinationen linear zwischen zwei Stellen: dort, wo sich zwei
    // Kombinationen schneiden, hat die Umhüllende einen Knick, diese Stellen kommen dazu
    if (starr) {
        const x_a = stellen[0].x, x_e = stellen[stellen.length - 1].x
        const abschnitte: [number, number][] = []
        if (x_a < -eps) abschnitte.push([x_a, 0.0])
        const aR = starr(ielem, kurven[0].lf)?.aR ?? 0.0
        if (aR > 0.0) abschnitte.push([x_e - aR, x_e])
        for (const [xa, xb] of abschnitte) {
            for (let c = 0; c < 3; c++) {
                for (let p = 0; p < kurven.length; p++) {
                    for (let q = p + 1; q < kurven.length; q++) {
                        const da = wert(kurven[p], c, xa, true) - wert(kurven[q], c, xa, true)
                        const db = wert(kurven[p], c, xb, false) - wert(kurven[q], c, xb, false)
                        if (!(da * db < 0.0)) continue
                        const x = xa + (xb - xa) * da / (da - db)
                        if (!stellen.some((s) => Math.abs(s.x - x) <= eps)) stellen.push({ x, sprung: false, raster: false })
                    }
                }
            }
        }
        stellen.sort((a, b) => a.x - b.x)
    }

    const h: THuelleEl = { ielem, xs: [], raster: [], max: KOMP.map(() => []), min: KOMP.map(() => []), imax: KOMP.map(() => []), imin: KOMP.map(() => []) }
    for (const p of stellen) {
        for (const rechts of p.sprung ? [false, true] : [false]) {
            h.xs.push(p.x)
            h.raster.push(p.raster)
            for (let c = 0; c < KOMP.length; c++) {
                let mx = -Infinity, mn = Infinity, imx = -1, imn = -1
                for (const k of kurven) {
                    const w = wert(k, c, p.x, rechts)
                    if (w > mx + eps) { mx = w; imx = k.lf }
                    if (w < mn - eps) { mn = w; imn = k.lf }
                }
                if (imx < 0) { mx = NaN; mn = NaN }
                h.max[c].push(mx); h.min[c].push(mn); h.imax[c].push(imx); h.imin[c].push(imn)
            }
        }
    }
    return h
}

interface THuelleLager { inode: number, j: number, max: number, min: number, imax: number, imin: number }

//------------------------------------------------------------------------------------------------
export function huelle_lager(lfs: number[]): THuelleLager[] {
    //--------------------------------------------------------------------------------------------
    // max/min der Lagerreaktionen (j = 0 Ax, 1 Az, 2 My) über die Kombinationen, Bauphasen ohne das Lager zählen nicht
    const th2 = huelle_th2()
    const erg: THuelleLager[] = []
    for (let i = 0; i < nnodes; i++) {
        const n = node[i] as any
        const gehalten = [n.L_org[0] === 1 || n.kx > 0.0, n.L_org[1] === 1 || n.kz > 0.0, System === 0 && (n.L_org[2] === 1 || n.kphi > 0.0)]
        for (let j = 0; j < 3; j++) {
            if (!gehalten[j]) continue
            const e: THuelleLager = { inode: i, j, max: -Infinity, min: Infinity, imax: -1, imin: -1 }
            for (const lf of lfs) {
                if (bau_zustand_komb[lf] && !bau_lager_gesetzt(i, lf)) continue
                const w = th2 ? lagerkraefte._(i, j, lf) : lagerkraefte_kombi._(i, j, lf - nlastfaelle)
                if (w > e.max + 1e-9) { e.max = w; e.imax = lf }      // bei Gleichstand die erste Kombination wie bei den Stäben
                if (w < e.min - 1e-9) { e.min = w; e.imin = lf }
            }
            if (e.imax >= 0) erg.push(e)
        }
    }
    return erg
}

// Tabellen der Umhüllenden für Ausdruck (HTML) und PDF
export interface THuelleZelle { text: string, kombi: string, fett: boolean }
export interface THuelleTabelle { kopf: [string, string][], zeilen: (string | THuelleZelle)[][] }
interface THuelleBericht {
    titel: string                          // Bezeichnung der Umhüllenden
    kombis: string                         // „K1, K3“
    lager: THuelleTabelle | null
    elemente: { name: string, sg: THuelleTabelle, sigma: THuelleTabelle | null }[]
}

//------------------------------------------------------------------------------------------------
export function huelle_bericht(): THuelleBericht[] {
    //--------------------------------------------------------------------------------------------
    // „alle Kombinationen“ (bei mehr als einer Kombination) und die gültigen benannten Umhüllenden
    const erg: THuelleBericht[] = []
    if (nkombinationen < 1) return erg
    const liste: { titel: string, lfs: number[] }[] = []
    if (nkombinationen > 1) liste.push({ titel: msg('alle Kombinationen'), lfs: huelle_lfs_alle() })
    umhuellende_lesen().forEach((u, j) => {
        const lfs = huelle_lfs(j)
        if (lfs) liste.push({ titel: u.name, lfs })
    })
    const th2 = huelle_th2()
    const fk = faktor_einheit_kraft

    // Zelle „Wert (K2)“; ohne Kombination, wenn alle Kombinationen denselben Wert geben (gleich)
    const zelle = (w: number, lf: number, fett: boolean, gleich: boolean, stellen = 2): THuelleZelle => {
        if (!Number.isFinite(w) || lf < 0) return { text: '', kombi: '', fett: false }
        if (Math.abs(w) < 0.5 * 10 ** -stellen) w = 0.0      // keine „-0,00“
        return { text: myFormat(w, stellen, stellen), kombi: gleich ? '' : huelle_kurz(lf), fett }
    }

    for (const { titel, lfs } of liste) {
        const b: THuelleBericht = { titel, kombis: lfs.map(huelle_kurz).join(', '), lager: null, elemente: [] }

        const lager = huelle_lager(lfs)
        if (lager.length > 0) {
            const namen = ["A<sub>x'</sub>&nbsp;[" + einheit_kraft + ']', "A<sub>z'</sub>&nbsp;[" + einheit_kraft + ']', 'M<sub>y</sub>&nbsp;[' + einheit_kraft + 'm]']
            b.lager = {
                kopf: [['Node No', msg('Knotennummer')], ['', ''], ['max', ''], ['min', '']],
                zeilen: lager.map((e) => {
                    const gleich = Math.abs(e.max - e.min) * fk < 0.005
                    return [String(e.inode + 1), namen[e.j], zelle(e.max * fk, e.imax, false, gleich), zelle(e.min * fk, e.imin, false, gleich)]
                })
            }
        }

        for (let ielem = 0; ielem < nelem; ielem++) {
            if (!element[ielem].isActive) continue
            const h = huelle_element(ielem, lfs, ausgabe_gleichgewichtSG, th2)
            if (!h) continue
            // Stützstellen und eingefügte Stellen, an denen die Umhüllende einen Extremwert hat
            const extrem = (i: number) => [0, 1, 2, 3, 4].some((c) =>
                (h.max[c][i] > h.max[c][i - 1] && h.max[c][i] > h.max[c][i + 1]) || (h.min[c][i] < h.min[c][i - 1] && h.min[c][i] < h.min[c][i + 1]))
            const idx = h.xs.map((_, i) => i).filter((i) => h.raster[i] || (i > 0 && i < h.xs.length - 1 && extrem(i)))
            const einheit = (c: number) => c === 2 ? einheit_kraft + 'm' : (c < 2 ? einheit_kraft : 'N/mm²')
            const name = (c: number) => ['N', 'V<sub>z</sub>', 'M<sub>y</sub>', 'σ<sub>o</sub>', 'σ<sub>u</sub>'][c]
            const tabelle = (spalten: number[]): THuelleTabelle => {
                const kopf: [string, string][] = [['x &nbsp;[m]', msg('Stelle x')]]
                for (const c of spalten) kopf.push(['max ' + name(c) + '&nbsp;[' + einheit(c) + ']', ''], ['min ' + name(c) + '&nbsp;[' + einheit(c) + ']', ''])
                // größter bzw. kleinster Wert der Spalte fett (nur, wenn sich die Spalte ändert)
                const gr = spalten.map((c) => Math.max(...idx.map((i) => h.max[c][i])))
                const kl = spalten.map((c) => Math.min(...idx.map((i) => h.min[c][i])))
                const zeilen = idx.map((i) => {
                    const z: (string | THuelleZelle)[] = [h.raster[i] ? myFormat(h.xs[i], 2, 2) : myFormat(h.xs[i], 3, 3)]
                    spalten.forEach((c, k) => {
                        const f = c >= 3 ? 1 : fk
                        const gleich = Math.abs(h.max[c][i] - h.min[c][i]) * f < 0.005
                        const veraenderlich = (gr[k] - kl[k]) * f >= 0.005
                        z.push(zelle(h.max[c][i] * f, h.imax[c][i], veraenderlich && h.max[c][i] === gr[k], gleich),
                            zelle(h.min[c][i] * f, h.imin[c][i], veraenderlich && h.min[c][i] === kl[k], gleich))
                    })
                    return z
                })
                return { kopf, zeilen }
            }
            const mit_sigma = Number.isFinite(h.max[3][idx[0]])
            b.elemente.push({
                name: el_name(ielem),
                sg: tabelle(System === 0 ? [0, 1, 2] : [0]),
                sigma: mit_sigma ? tabelle(System === 0 ? [3, 4] : [3]) : null
            })
        }
        erg.push(b)
    }
    return erg
}

//------------------------------------------------------------------------------------------------
export function ausgabe_umhuellende(newDiv: HTMLDivElement) {
    //--------------------------------------------------------------------------------------------
    // Tabellen der Umhüllenden hinter den Ergebnissen der Kombinationen (Tab Ausdruck); Schnittgrößen und
    // Spannungen eines Elements nebeneinander in einer Tabelle
    const absatz = (html: string) => {
        const p = document.createElement('p')
        p.innerHTML = html
        newDiv.appendChild(p)
    }
    const tabelle = (t: THuelleTabelle) => {
        const table = document.createElement('table')
        table.setAttribute('class', 'output_table')
        table.style.border = 'none'
        newDiv.appendChild(table)
        const row = table.createTHead().insertRow()
        for (const [html, title] of t.kopf) {
            const th = document.createElement('th')
            th.innerHTML = html
            th.title = title
            th.setAttribute('class', 'table_cell_center')
            row.appendChild(th)
        }
        for (const z of t.zeilen) {
            const r = table.insertRow(-1)
            z.forEach((w, j) => {
                const c = r.insertCell(-1)
                if (typeof w === 'string') {
                    c.innerHTML = w
                    c.setAttribute('class', 'table_cell_center')
                } else {
                    c.innerHTML = w.text + (w.kombi ? ' <small>(' + w.kombi + ')</small>' : '')
                    c.setAttribute('class', 'table_cell_right')
                    if (w.fett) c.style.fontWeight = 'bold'
                }
                if (j === 0) c.setAttribute('class', 'table_cell_center')
            })
        }
    }
    for (const b of huelle_bericht()) {
        absatz('<b>' + msg('Umhüllende') + ': ' + b.titel + '</b> (' + b.kombis + ')')
        if (b.lager) {
            absatz('<b>' + msg('Lagerreaktionen') + '</b> ' + msg('im Knoten-Koordinatensystem'))
            tabelle(b.lager)
        }
        absatz('<b>' + msg('Stabschnittgrößen') + '</b>')
        for (const e of b.elemente) {
            absatz('<b>Element ' + e.name + '</b>')
            tabelle(e.sigma ? { kopf: [...e.sg.kopf, ...e.sigma.kopf.slice(1)], zeilen: e.sg.zeilen.map((z, i) => [...z, ...e.sigma!.zeilen[i].slice(1)]) } : e.sg)
        }
    }
}
