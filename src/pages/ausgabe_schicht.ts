// Ausgabe der Schichtspannungen (Schichtenstab): je Teilelement eine Tabelle mit σ des Betons an den Schichtgrenzen
// und σ des Stahls je Bewehrungslage, an Anfang, Mitte und Ende des Elements und an der Stelle des betragsgrößten
// Moments. Spannungen aus N, M und der Temperatur des Lastfalls bzw. der Kombination (schicht_rechnen.ts).

import { msg, str } from '@lit/localize';
import { el } from './rechnen_system';
import { bau_stab_status } from './rechnen_ergebnisse';
import { nelem, nkombinationen, nlastfaelle } from './rechnen_zustand';
import { el_name } from './elementnamen';
import { myFormat } from './utility';
import { sg_zeilen, type TZeile } from './extremwerte';
import type { THauptspannung, TSchichtSpannungen } from './schicht_rechnen';
import type { TIdeellSpannung } from './ideell';
import { schicht_optionen } from './schichtenstab';
import { THIIO_flag, matprop_flag } from './rechnen_optionen';
import { spannglied_ohne_verbund, spannglieder } from './spannglied';
import { bewehrungssaetze } from './schichtquerschnitt';
import { spann_grenzen_satz, spann_nachweise, type TSpannNachweis, type TSpannZustand } from './spann_grenzen';

// Tabellen in Ausgabe und PDF bleiben linear (Zustand I), auch wenn die Grafik Zustand II zeigt
function linear<T>(f: () => T): T {
    const alt = schicht_optionen.gerissen
    schicht_optionen.gerissen = false
    try { return f() } finally { schicht_optionen.gerissen = alt }
}

// N und M an der Stelle x: beim Biegestab exakt aus dem Element (sg_punkt), sonst linear zwischen den Zeilen der
// Zustandslinie (in der Mitte eines Teilelements liegt nicht immer eine Zeile)
type TSGOrt = { e: any; lf: number; gleichgewicht: boolean; theorie2: boolean }
function n_m_bei(zeilen: TZeile[], x: number, o?: TSGOrt): [number, number] {
    if (o && typeof o.e.sg_punkt === 'function' && o.e.hat_sg_punkt?.(o.lf)) {
        const p = o.e.sg_punkt(o.lf, x)
        return [o.theorie2 && !o.gleichgewicht ? p.Nb : p.N, p.M]
    }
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
interface TSchichtTabelle {
    ielem: number; titel: string; xs: number[]; x_max_M: number | null;
    zeilen: { zbar: number; text: string; werte: number[]; stahl: boolean }[];
    dehnungen: TDehnungsZeile[];           // mit Kriechen und Schwinden: Dehnungen des Betons [‰], sonst leer
}
interface TDehnungsZeile { zbar: number; text: string; werte: number[]; erste: boolean }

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
// Bauzustände: in der Kombination lf noch nicht oder nicht mehr im System
const fehlt_im_bauzustand = (ielem: number, lf: number, theorie2: boolean) => theorie2 && bau_stab_status(ielem, lf) !== 0
// Häkchen „Zustand II (gerissen)“ im Bedienfeld: wirkt nur, wenn ein Schichtenstab in einem Lastfall oder einer Kombination
// ungerissen gerechnet ist und dort nicht kriecht
export function zustand2_wirkt(): boolean {
    const theorie2 = THIIO_flag !== 0 || matprop_flag !== 0
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        const e = el[ielem] as any
        if (!theorie2) return true                          // Lastfälle und Kombinationen, linear
        for (let lf = 0; lf < nkombinationen; lf++) {
            if (fehlt_im_bauzustand(ielem, lf, theorie2)) continue
            if (e.zustand2_waehlbar(lf)) return true
        }
    }
    return false
}
// Element mit Spannglied (Schichtenstab oder Biegestab mit ideellen Querschnittswerten)
export function hat_spannglieder(): boolean {
    for (let ielem = 0; ielem < nelem; ielem++) {
        const e = el[ielem] as any
        if (ist_schicht(ielem) && e.sd?.lagen?.some((l: any) => l.spann)) return true
        if (ist_ideell(ielem) && e.spann_ideell?.length > 0) return true
    }
    return false
}

export function schicht_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean): TSchichtTabelle[] {
    return linear(() => schicht_tabellen_(lf, gleichgewicht, theorie2))
}
function schicht_tabellen_(lf: number, gleichgewicht: boolean, theorie2: boolean): TSchichtTabelle[] {
    const erg: TSchichtTabelle[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        if (fehlt_im_bauzustand(ielem, lf, theorie2)) continue
        const e = el[ielem] as any
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const { xs, zm } = stellen(zeilen)
        const sp: TSchichtSpannungen[] = xs.map((x) => { const [N, M] = n_m_bei(zeilen, x); return e.spannungen_bei(x, N, M, lf) })
        const rund = (v: number) => Math.abs(v) < 0.005 ? 0 : v

        const t: TSchichtTabelle = {
            ielem, titel: 'Element ' + el_name(ielem) + (e.sd?.q?.veraenderlich ? '  (' + msg('Voute: z̄ an der ersten Stelle') + ')' : ''),
            xs, x_max_M: Math.abs(zm.M) > 0 ? xs.find((x) => Math.abs(x - zm.x) <= 1e-6) ?? null : null, zeilen: [],
            dehnungen: dehnungs_zeilen(sp),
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
        if (fehlt_im_bauzustand(ielem, lf, theorie2)) continue
        const e = el[ielem] as any
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const { xs, zm } = stellen(zeilen)
        const sp: TIdeellSpannung[][] = xs.map((x) => { const [N, M] = n_m_bei(zeilen, x, { e, lf, gleichgewicht, theorie2 }); return e.ideell_spannungen_bei(x, N, M, lf) })
        if (sp[0].length === 0) continue
        const rund = (v: number) => Math.abs(v) < 0.005 ? 0 : v
        const t: TSchichtTabelle = {
            ielem, titel: 'Element ' + el_name(ielem) + '  (' + msg('ideelle Querschnittswerte') + ')',
            xs, x_max_M: Math.abs(zm.M) > 0 ? xs.find((x) => Math.abs(x - zm.x) <= 1e-6) ?? null : null, zeilen: [],
            dehnungen: [],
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

// Dehnungen des Betons aus Spannung, Kriechen und Schwinden [‰], je Höhe drei Zeilen; leer ohne Zeitschritte
function dehnungs_zeilen(sp: TSchichtSpannungen[]): TDehnungsZeile[] {
    const erg: TDehnungsZeile[] = []
    if (!sp.every((s) => s.dehnungen)) return erg
    const promille = (v: number) => Math.abs(v) < 0.5e-6 ? 0 : v * 1000.0
    const n = sp[0].dehnungen!.length
    let text_sigma = msg('aus σ') + ' (σ/E_cm)'
    if (sp.some((s) => s.mit_rissen)) text_sigma = msg('aus σ und Rissen')
    for (let k = 0; k < n; k++) {
        if (k > 0 && sp.every((s) => Math.abs(s.dehnungen![k].zbar - s.dehnungen![k - 1].zbar) < 1e-9)) continue
        const zbar = sp[0].dehnungen![k].zbar
        erg.push({ zbar, text: text_sigma, werte: sp.map((s) => promille(s.dehnungen![k].sigma)), erste: true })
        erg.push({ zbar, text: msg('Kriechen'), werte: sp.map((s) => promille(s.dehnungen![k].kriechen)), erste: false })
        erg.push({ zbar, text: msg('Schwinden'), werte: sp.map((s) => promille(s.dehnungen![k].schwinden)), erste: false })
    }
    return erg
}

export const DEHNUNG_TITEL = () => msg('Dehnungen des Betons [‰] aus Spannung, Kriechen und Schwinden')
export const SCHICHT_TITEL = () => msg('Schichtspannungen σ [N/mm²]')

//------------------------------------------------------------------------------------------------
// Spannglieder: je Spannglied σ_p und P = σ_p · A_p entlang der Lauflänge s, an Anfang, Mitte und Ende jedes
// Teilelements (Schichtenstab und Biegestab mit ideellen Querschnittswerten). σ_p0 = eingeprägte Vorspannung mit dem
// Anteil aus der Übertragungslänge, Δσ_p = σ_p − σ_p0 aus dem Verbund (elastische Verkürzung und Lasten).
interface TSpannZeile { ielem: number; elem: string; x: number; s: number; zbar: number; s0: number; sp: number; P: number; cs: number; pr: number }
// zeit = mit Kriechen, Schwinden oder Relaxation gerechnet: zwei Spalten mehr (Δσ_p,c+s und Δσ_p,r)
interface TSpannTabelle { name: string; satz: string; Ap: number; ohne_verbund: boolean; zeit: boolean; zeilen: TSpannZeile[] }

export const SPANN_TITEL = () => msg('Spannglieder: σ_p und P = σ_p · A_p')
export const SPANN_HINWEIS = () => msg('x im Element, s = Lauflänge ab dem Anfang des Spannglieds, z̄ ab Oberkante; σ_p0 = eingeprägte Vorspannung (mit Übertragungslänge), Δσ_p = σ_p − σ_p0 aus dem Verbund (elastische Verkürzung und Lasten), Zug positiv')
export const SPANN_HINWEIS_OHNE = () => msg('Spannglied ohne Verbund: Δσ_p aus der Verlängerung des ganzen Spannglieds zwischen den Ankern, konstant über die Länge (ohne Reibung); im Lastfall der Vorspannung ist σ_p = σ_p0')
export const SPANN_HINWEIS_ZEIT = () => msg('Mit Zeitschritten gerechnet: Δσ_p,c+s = Änderung aus Kriechen und Schwinden des Betons (mit der elastischen Rückfederung, wenn die Vorspannung nachlässt), Δσ_p,r = Verlust aus der Relaxation des Spannstahls; σ_p = σ_p0 + Δσ_p + Δσ_p,c+s + Δσ_p,r')

// n = Stellen je Teilelement (Tabelle 3: Anfang, Mitte, Ende; Grafik mehr), die Grafik braucht auch an den Stößen
// die Zeilen beider Elemente (zusammenfassen = false)
export function spann_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean, n = 3, zusammenfassen = true): TSpannTabelle[] {
    return linear(() => spann_tabellen_(lf, gleichgewicht, theorie2, Math.max(2, n), zusammenfassen))
}

// Bauzustände: Zuwachs gegenüber der Kombination vor, Zeilen wie spann_tabellen mit zusammenfassen = false. War das Spannglied dort
// noch nicht gespannt, zählt die Spannung, die es als Stahl im Verbund schon hatte; war der Stab noch nicht eingebaut, zählt alles
export function spann_tabellen_zuwachs(lf: number, vor: number, gleichgewicht: boolean, theorie2: boolean, n: number): TSpannTabelle[] {
    const jetzt = spann_tabellen(lf, gleichgewicht, theorie2, n, false)
    const alt = linear(() => spann_tabellen_(vor, gleichgewicht, theorie2, Math.max(2, n), false, true))
    for (const t of jetzt) {
        const t_alt = alt.find((a) => a.name === t.name)
        if (!t_alt) continue
        for (const z of t.zeilen) {
            const a = t_alt.zeilen.find((r) => r.ielem === z.ielem && Math.abs(r.x - z.x) < 1e-6)
            if (!a) continue
            z.s0 -= a.s0
            z.sp -= a.sp
            z.P -= a.P
            z.cs -= a.cs
            z.pr -= a.pr
        }
    }
    return jetzt
}

// alle = auch Spannglieder, die noch nicht gespannt sind
function spann_tabellen_(lf: number, gleichgewicht: boolean, theorie2: boolean, n: number, zusammenfassen: boolean, alle = false): TSpannTabelle[] {
    const tab = new Map<string, TSpannTabelle>()
    for (let ielem = 0; ielem < nelem; ielem++) {
        const schicht = ist_schicht(ielem)
        if (!schicht && !ist_ideell(ielem)) continue
        if (fehlt_im_bauzustand(ielem, lf, theorie2)) continue
        const e = el[ielem] as any
        if (schicht && !e.sd?.lagen?.some((l: any) => l.spann)) continue
        if (!schicht && !(e.spann_ideell?.length > 0)) continue
        const zeilen = sg_zeilen(e, lf, gleichgewicht, theorie2)
        if (zeilen.length < 2) continue
        const x0 = zeilen[0].x, x1 = zeilen[zeilen.length - 1].x
        for (let k = 0; k < n; k++) {
            const x = x0 + (x1 - x0) * k / (n - 1)
            const [N, M] = n_m_bei(zeilen, x, { e, lf, gleichgewicht, theorie2 })
            const reihen: { spann?: string; satz?: string; As?: number; zbar: number; s: number; s0?: number; cs?: number; pr?: number }[] =
                schicht ? e.spannungen_bei(x, N, M, lf).stahl : e.ideell_spannungen_bei(x, N, M, lf)
            // Stelle global, daraus die Lauflänge auf der Geraden des Spannglieds
            const px = e.x1 + (e.aL + x) * e.cosinus, pz = e.z1 + (e.aL + x) * e.sinus
            for (const r of reihen) {
                if (!r.spann) continue
                const g = spannglieder.find((sg) => sg.name === r.spann)
                const Lg = g ? Math.hypot(g.xe - g.xa, g.ze - g.za) : 0
                const s = g && Lg > 0 ? ((px - g.xa) * (g.xe - g.xa) + (pz - g.za) * (g.ze - g.za)) / Lg : 0
                let t = tab.get(r.spann)
                if (!t) tab.set(r.spann, t = { name: r.spann, satz: r.satz ?? '', Ap: r.As ?? 0, ohne_verbund: g !== undefined && spannglied_ohne_verbund(g), zeit: false, zeilen: [] })
                if (r.cs !== undefined) t.zeit = true
                t.zeilen.push({ ielem, elem: el_name(ielem), x, s, zbar: r.zbar, s0: r.s0 ?? 0, sp: r.s, P: r.s * (r.As ?? 0) / 10, cs: r.cs ?? 0, pr: r.pr ?? 0 })
            }
        }
    }
    // nur Spannglieder, die im Lastfall bzw. in der Kombination vorgespannt sind (σ_p0 an mindestens einer Stelle);
    // ohne Verbund auch, wenn die Lasten einen Zuwachs Δσ_p geben
    const erg: TSpannTabelle[] = []
    for (const t of tab.values()) {
        let vorgespannt = alle
        for (const z of t.zeilen) {
            if (z.s0 !== 0 || (t.ohne_verbund && Math.abs(z.sp) > 0.005)) {
                vorgespannt = true
                break
            }
        }
        if (vorgespannt) erg.push(t)
    }
    erg.sort((a, b) => a.name.localeCompare(b.name))
    for (const t of erg) {
        t.zeilen.sort((a, b) => a.s - b.s)
        // Stoß zweier Elemente: nur eine Zeile, wenn beide Seiten gleich sind (ein Sprung bleibt sichtbar)
        if (zusammenfassen) t.zeilen = t.zeilen.filter((z, i, a) => i === 0 || Math.abs(z.s - a[i - 1].s) > 1e-6 || Math.abs(z.sp - a[i - 1].sp) > 0.005
            || Math.abs(z.s0 - a[i - 1].s0) > 0.005)
    }
    return erg
}
function spann_werte(z: TSpannZeile, zeit: boolean): number[] {
    if (zeit) return [z.s0, z.sp - z.s0 - z.cs - z.pr, z.cs, z.pr, z.sp, z.P]
    return [z.s0, z.sp - z.s0, z.sp, z.P]
}
// Spalte mit σ_p (fett)
export function spann_spalte_sp(t: TSpannTabelle): number {
    if (t.zeit) return 8
    return 6
}

// Indizes am Bildschirm tiefgestellt (die Texte selbst bleiben für das PDF und die Übersetzung schlicht)
const tief = (t: string) => t.replace(/σ_p0/g, 'σ<sub>p0</sub>').replace(/Δσ_p,c\+s/g, 'Δσ<sub>p,c+s</sub>').replace(/Δσ_p,r/g, 'Δσ<sub>p,r</sub>').replace(/Δσ_p/g, 'Δσ<sub>p</sub>').replace(/σ_p/g, 'σ<sub>p</sub>').replace(/A_p/g, 'A<sub>p</sub>')

function ausgabe_spannglieder(newDiv: HTMLDivElement, lf: number, gleichgewicht: boolean, theorie2: boolean) {
    const tabellen = spann_tabellen(lf, gleichgewicht, theorie2)
    if (tabellen.length === 0) return
    const kopf = document.createElement('p')
    kopf.innerHTML = '<b>' + tief(SPANN_TITEL()) + '</b>'
    kopf.title = SPANN_HINWEIS()
    newDiv.appendChild(kopf)
    for (const t of tabellen) {
        const tag = document.createElement('p')
        tag.innerHTML = '<b>' + tief(spann_untertitel(t)) + '</b>'
        newDiv.appendChild(tag)
        const table = document.createElement('table')
        table.setAttribute('class', 'output_table')
        table.style.border = 'none'
        newDiv.appendChild(table)
        const row = table.createTHead().insertRow()
        for (const [k, title] of SPANN_KOPF(t.zeit)) {
            const c = document.createElement('th'); c.innerHTML = k; c.title = title
            c.setAttribute('class', 'table_cell_center'); row.appendChild(c)
        }
        for (const z of t.zeilen) {
            const r = table.insertRow(-1)
            spann_zeile_text(z, t.zeit).forEach((w, k) => {
                const c = r.insertCell(k); c.textContent = w; c.setAttribute('class', k === 0 ? 'table_cell_center' : 'table_cell_right')
                if (k === spann_spalte_sp(t)) c.style.fontWeight = 'bold'
            })
        }
    }
    const p = document.createElement('p')
    p.innerHTML = tief(SPANN_HINWEIS())
    p.style.fontSize = '0.9rem'
    newDiv.appendChild(p)
    if (tabellen.some((t) => t.ohne_verbund)) {
        const p2 = document.createElement('p')
        p2.innerHTML = tief(SPANN_HINWEIS_OHNE())
        p2.style.fontSize = '0.9rem'
        newDiv.appendChild(p2)
    }
    if (tabellen.some((t) => t.zeit)) {
        const p3 = document.createElement('p')
        p3.innerHTML = tief(SPANN_HINWEIS_ZEIT())
        p3.style.fontSize = '0.9rem'
        newDiv.appendChild(p3)
    }
    ausgabe_spann_grenzen(newDiv, lf, gleichgewicht, theorie2)
}

//------------------------------------------------------------------------------------------------
// Vergleich von σ_p mit den Grenzen nach EN 1992-1-1 (spann_grenzen.ts), eine Tabelle für alle Spannglieder.
// theorie2 = true heißt hier wie oben: Th. II. O. oder nichtlinear, dann ist lf eine Kombination.
interface TGrenzTabelle {
    zeilen: { name: string; n: TSpannNachweis }[];
    ohne_pruefung: string[];               // Spannglieder ohne Festigkeiten bzw. mit Stahl nicht nach EN
    hinweise: string[];
}

export const GRENZ_TITEL = () => msg('Grenzen für σ_p nach EN 1992-1-1 (empfohlene Werte)')
export const GRENZ_KOPF = (): [string, string][] => [
    [msg('Spannglied'), ''], [msg('Zustand'), ''], ['max&nbsp;σ&nbsp;[N/mm²]', msg('beim Spannen σ_p0, sonst σ_p')],
    ['s&nbsp;[m]', msg('Lauflänge ab dem Anfang des Spannglieds')], [msg('Grenze') + '&nbsp;[N/mm²]', ''],
    [msg('Ausnutzung'), ''], ['', '']]

function spann_zustand_text(zustand: TSpannZustand): string {
    if (zustand === 'spannen') return msg('beim Spannen, 5.10.2.1')
    if (zustand === 'nach_spannen') return msg('nach dem Spannen, 5.10.3')
    return msg('Gebrauch, 7.2(5)')
}
export function grenz_zeile_text(z: { name: string; n: TSpannNachweis }): string[] {
    let urteil = msg('überschritten')
    if (z.n.eingehalten) urteil = msg('eingehalten')
    return [z.name, spann_zustand_text(z.n.zustand), myFormat(z.n.sigma, 2, 2), myFormat(z.n.s, 2, 2), myFormat(z.n.grenze, 2, 2),
        myFormat(z.n.ausnutzung, 3, 3), urteil]
}

export function spann_grenz_tabelle(lf: number, gleichgewicht: boolean, theorie2: boolean): TGrenzTabelle {
    const erg: TGrenzTabelle = { zeilen: [], ohne_pruefung: [], hinweise: [] }
    let ergebnis: 'lastfall' | 'kombination' | 'kombination_direkt' = 'kombination'
    if (theorie2) ergebnis = 'kombination_direkt'
    else if (lf < nlastfaelle) ergebnis = 'lastfall'
    let ohne_verbund = false
    let ohne_zeit = false                  // ein Spannglied ohne gerechnete Verluste
    const ohne_relaxation: string[] = []
    // feiner als die Tabelle oben, damit das Maximum zwischen Anfang, Mitte und Ende nicht verloren geht
    for (const t of spann_tabellen(lf, gleichgewicht, theorie2, 11)) {
        const satz = bewehrungssaetze.find((b) => b.name === t.satz)
        if (!t.zeit) ohne_zeit = true
        else if (!satz?.relaxation || !satz.stahl_nl) ohne_relaxation.push(t.name)
        const grenzen = spann_grenzen_satz(satz)
        if (!grenzen) {
            erg.ohne_pruefung.push(t.name)
            continue
        }
        const nachweise = spann_nachweise(t.zeilen, t.ohne_verbund, grenzen, ergebnis)
        for (const n of nachweise) erg.zeilen.push({ name: t.name, n })
        if (nachweise.length > 0 && t.ohne_verbund) ohne_verbund = true
    }
    if (erg.zeilen.length > 0) {
        if (ergebnis === 'lastfall') {
            if (ohne_verbund) erg.hinweise.push(msg('Ohne Verbund: σ_p0 ist die Spannung nach dem Verankern. Die Spannung an der Presse beim Spannen (5.10.2.1) kennt d2beam nicht, prüfe sie selbst.'))
        } else {
            erg.hinweise.push(msg('Die Grenze 7.2(5) gilt nur für die charakteristische (seltene) Kombination, also ohne Teilsicherheitsbeiwerte. Bei anderen Kombinationen hat die Zeile keine Bedeutung.'))
            if (ergebnis === 'kombination_direkt') erg.hinweise.push(msg('Die Grenze 5.10.3 gilt nur, wenn die Kombination den Zustand direkt nach dem Spannen beschreibt.'))
            if (ohne_zeit) erg.hinweise.push(msg('Kriechen, Schwinden und Relaxation sind hier nicht enthalten. Gib der Kombination dafür eine Dauer (Spannglied im Verbund) oder erfasse sie über den Faktor der Vorspannung.'))
            if (matprop_flag === 0) erg.hinweise.push(msg('Gerechnet ist der ungerissene Querschnitt. Reißt der Beton, ist σ_p größer.'))
        }
        erg.hinweise.push(msg('Nationale Anhänge können andere Werte festlegen.'))
    }
    if (ohne_relaxation.length > 0) {
        const namen = ohne_relaxation.join(', ')
        erg.hinweise.push(msg(str`Spannglied ${namen}: ohne Relaxation gerechnet, im Spannstahlsatz ist keine Relaxationsklasse gewählt oder die Festigkeit fehlt.`))
    }
    if (erg.ohne_pruefung.length > 0) {
        const namen = erg.ohne_pruefung.join(', ')
        erg.hinweise.push(msg(str`Spannglied ${namen}: Grenzen für σ_p nicht geprüft, der Spannstahl hat keine Festigkeiten oder ist nicht nach EN 1992-1-1.`))
    }
    return erg
}

function ausgabe_spann_grenzen(newDiv: HTMLDivElement, lf: number, gleichgewicht: boolean, theorie2: boolean) {
    const g = spann_grenz_tabelle(lf, gleichgewicht, theorie2)
    if (g.zeilen.length > 0) {
        const kopf = document.createElement('p')
        kopf.innerHTML = '<b>' + tief(GRENZ_TITEL()) + '</b>'
        newDiv.appendChild(kopf)
        const table = document.createElement('table')
        table.setAttribute('class', 'output_table')
        table.style.border = 'none'
        newDiv.appendChild(table)
        const row = table.createTHead().insertRow()
        for (const [k, title] of GRENZ_KOPF()) {
            const c = document.createElement('th')
            c.innerHTML = k
            c.title = title
            c.setAttribute('class', 'table_cell_center')
            row.appendChild(c)
        }
        for (const z of g.zeilen) {
            const r = table.insertRow(-1)
            const texte = grenz_zeile_text(z)
            for (let k = 0; k < texte.length; k++) {
                const c = r.insertCell(k)
                c.textContent = texte[k]
                if (k < 2) c.setAttribute('class', 'table_cell_center')
                else c.setAttribute('class', 'table_cell_right')
                if (k === 6 && !z.n.eingehalten) c.style.fontWeight = 'bold'
            }
        }
    }
    if (g.hinweise.length === 0) return
    const p = document.createElement('p')
    p.innerHTML = tief(g.hinweise.join(' '))
    p.style.fontSize = '0.9rem'
    newDiv.appendChild(p)
}
export function spann_untertitel(t: TSpannTabelle): string {
    let text = msg('Spannglied') + ' ' + t.name + '  (' + t.satz + ', A_p = ' + myFormat(t.Ap, 2, 2) + ' cm²)'
    if (t.ohne_verbund) text += ', ' + msg('ohne Verbund')
    return text
}
export function SPANN_KOPF(zeit: boolean): [string, string][] {
    const kopf = spann_kopf_ohne_zeit()
    if (zeit) {
        kopf.splice(6, 0, ['Δσ<sub>p,c+s</sub>&nbsp;[N/mm²]', msg('aus Kriechen und Schwinden des Betons')],
            ['Δσ<sub>p,r</sub>&nbsp;[N/mm²]', msg('aus der Relaxation des Spannstahls')])
    }
    return kopf
}
const spann_kopf_ohne_zeit = (): [string, string][] => [
    [msg('Element'), ''], ['x&nbsp;[m]', msg('Stelle im Element')], ['s&nbsp;[m]', msg('Lauflänge ab dem Anfang des Spannglieds')],
    ['z̄&nbsp;[cm]', msg('Abstand von der Oberkante')], ['σ<sub>p0</sub>&nbsp;[N/mm²]', msg('eingeprägte Vorspannung mit dem Anteil aus der Übertragungslänge')],
    ['Δσ<sub>p</sub>&nbsp;[N/mm²]', msg('aus dem Verbund: elastische Verkürzung und Lasten')], ['σ<sub>p</sub>&nbsp;[N/mm²]', ''],
    ['P&nbsp;[kN]', msg('P = σ_p · A_p, Zug positiv')]]
export const spann_zeile_text = (z: TSpannZeile, zeit: boolean) => [z.elem, myFormat(z.x, 2, 2), myFormat(z.s, 2, 2), myFormat(z.zbar, 1, 1),
    ...spann_werte(z, zeit).map((v) => myFormat(Math.abs(v) < 0.005 ? 0 : v, 2, 2))]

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
        for (const x of t.xs) th('x = ' + myFormat(x, 2, 2) + '&nbsp;[m]', x === t.x_max_M ? msg('Stelle des betragsgrößten Moments') : '')

        for (const z of t.zeilen) {
            const r = table.insertRow(-1)
            const c0 = r.insertCell(0); c0.textContent = myFormat(z.zbar, 1, 1); c0.setAttribute('class', 'table_cell_right')
            const c1 = r.insertCell(1); c1.textContent = z.text; c1.setAttribute('class', 'table_cell_center')
            z.werte.forEach((v, k) => {
                const c = r.insertCell(k + 2); c.textContent = myFormat(v, 2, 2); c.setAttribute('class', 'table_cell_right')
                if (z.stahl) c.style.fontWeight = 'bold'
            })
        }
        if (t.dehnungen.length > 0) ausgabe_dehnungen(newDiv, t)
    }
    ausgabe_spannglieder(newDiv, lf, gleichgewicht, theorie2)
    ausgabe_hauptspannungen(newDiv, lf, gleichgewicht, theorie2)
}

function ausgabe_dehnungen(newDiv: HTMLDivElement, t: TSchichtTabelle) {
    const tag = document.createElement('p')
    tag.textContent = DEHNUNG_TITEL()
    tag.title = msg('Der Stahl macht nur die Summe der drei Anteile mit, darum lagert sich die Last vom Beton auf den Stahl um. Mit E(t) enthält der Anteil aus dem Kriechen auch die größere Verformung des jungen Betons.')
    if (t.dehnungen[0].text === msg('aus σ und Rissen')) tag.title += ' ' + msg('Der erste Anteil folgt der Kennlinie des Betons. Im Riss trägt der Beton nicht mehr, dort ist er die mittlere Dehnung aus der Öffnung der Risse.')
    newDiv.appendChild(tag)
    const table = document.createElement('table')
    table.setAttribute('class', 'output_table')
    table.style.border = 'none'
    newDiv.appendChild(table)
    const row = table.createTHead().insertRow()
    for (const kopf of ['z̄\u00a0[cm]', '', ...t.xs.map((x) => 'x = ' + myFormat(x, 2, 2) + '\u00a0[m]')]) {
        const c = document.createElement('th')
        c.textContent = kopf
        c.setAttribute('class', 'table_cell_center')
        row.appendChild(c)
    }
    for (const z of t.dehnungen) {
        const r = table.insertRow(-1)
        const c0 = r.insertCell(0)
        if (z.erste) c0.textContent = myFormat(z.zbar, 1, 1)
        c0.setAttribute('class', 'table_cell_right')
        const c1 = r.insertCell(1)
        c1.textContent = z.text
        c1.setAttribute('class', 'table_cell_center')
        z.werte.forEach((v, k) => {
            const c = r.insertCell(k + 2)
            c.textContent = myFormat(v, 4, 4)
            c.setAttribute('class', 'table_cell_right')
        })
    }
}

//------------------------------------------------------------------------------------------------
// Hauptspannungen im Beton (Nachlauf, schicht_rechnen.ts: τ b = −dF/dx) an denselben Stellen wie die
// Schichtspannungen, je Stelle auf den Höhen Ober- und Unterkante, innere Schichtgrenzen (bei einem Sprung der
// Breite mit der Breite darunter) und Bezugsachse, beim Rechteck zusätzlich auf halbem Weg zur Achse.
interface THauptTabelle {
    ielem: number; titel: string; fctm: number; x_max_M: number | null;
    zeilen: (THauptspannung & { x: number; riss: boolean; erste: boolean })[];
}

export const HAUPT_TITEL = () => msg('Hauptspannungen im Beton [N/mm²]')
export const HAUPT_HINWEIS = () => {
    if (matprop_flag === 0) return msg('linear gerechnet (ungerissener Zustand); τ aus dem Gleichgewicht am Stabstück; θ1 = Richtung von σ1 gegen die Stabachse, z nach unten; Riss senkrecht zu σ1, wo σ1 ≥ f_ctm')
    return msg('mit den Rissen der nichtlinearen Rechnung, im Riss ist σx = 0; τ aus dem Gleichgewicht am Stabstück; θ1 = Richtung von σ1 gegen die Stabachse, z nach unten; Riss senkrecht zu σ1, wo σ1 ≥ f_ctm')
}

export function haupt_tabellen(lf: number, gleichgewicht: boolean, theorie2: boolean): THauptTabelle[] {
    return linear(() => haupt_tabellen_(lf, gleichgewicht, theorie2))
}
function haupt_tabellen_(lf: number, gleichgewicht: boolean, theorie2: boolean): THauptTabelle[] {
    const erg: THauptTabelle[] = []
    for (let ielem = 0; ielem < nelem; ielem++) {
        if (!ist_schicht(ielem)) continue
        if (fehlt_im_bauzustand(ielem, lf, theorie2)) continue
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
