// Laststufen der nichtlinearen Rechnung zum Abspielen: Risse, Spannungen, Zustandslinien und Verformungen über die
// Laststeigerung (Kurvenkasten der Grafik, Regler und Abspielknopf).
//
// Gespeichert wird je Kombination und Laststufe der Inhalt ihres Ergebnisplatzes (Index K der Kombination): alle
// Felder der Elemente mit „komb“ im Namen und die Extremwerte, bei den Federgelenken ebenso, dazu die Knoten- und
// Lagertabellen und die Zeile der Kombinationstabelle (Lastfaktoren). Die Grafik rechnet Spannungen und Risse der
// Schichtenstäbe aus N und M dieses Platzes; zum Zeigen einer Stufe wird ihr Inhalt einfach in den Platz geschrieben.
// Stufe 0 ist der Ausgangszustand (λ = 0), Stufe i der i-te Schritt der letzten Kombination der Kette, also dieselbe
// Zählung wie die Punkte der Last-Verformungs-Kurve. Die letzte Stufe ist der Endzustand der Rechnung.
// Alles bleibt im Arbeitsspeicher; über GRENZE_BYTE (geschätzt) wird nicht weiter gespeichert.

import { disp_lf, disp_print, lagerkraefte, stabendkraefte, nodeDisp0Force } from './rechnen_ergebnisse'
import { el, kombiTabelle } from './rechnen_system'
import { nelemTotal, nNodeDisps } from './rechnen_zustand'

type TFeld = { obj: any, key: string, j: number }       // j ≥ 0: obj[key][j][K] (Federn), sonst obj[key][K]
type TDaten = { werte: any[], tab: number[][], zeile: number[] }
export type TStufe = { lambda: number, daten: TDaten }

const GRENZE_BYTE = 400e6
const FEDER_2D = new Set(['s_komb', 'zustand_komb', 'aus_komb', 'F_komb'])

const felder_komb = new Map<number, TFeld[]>()
const stufen_komb = new Map<number, TStufe[]>()
const voll_komb = new Set<number>()                     // Speichern abgebrochen (zu viel)
const gezeigt_komb = new Map<number, number>()          // gezeigte Stufe, wenn nicht der Endzustand
let bytes = 0

//------------------------------------------------------------------------------------------------------------
function felder_sammeln(): TFeld[] {
    //--------------------------------------------------------------------------------------------------------
    const f: TFeld[] = []
    const objekt = (o: any) => {
        const feder = Array.isArray(o.gesetz) && Array.isArray(o.s_komb?.[0])
        for (const key of Object.keys(o)) {
            const v = o[key]
            if (!Array.isArray(v)) continue
            if (key === 'gelenkfedern') { for (const g of v) if (g && typeof g === 'object') objekt(g); continue }
            if (!key.includes('komb') && key !== 'extrema') continue
            if (feder && FEDER_2D.has(key)) { for (let j = 0; j < v.length; j++) f.push({ obj: o, key, j }) }
            else f.push({ obj: o, key, j: -1 })
        }
    }
    for (let ie = 0; ie < nelemTotal; ie++) if (el[ie]) objekt(el[ie])
    return f
}

function tabellen(): { marray: number[], rowcol: number }[] {
    const t: { marray: number[], rowcol: number }[] = [disp_lf, disp_print, lagerkraefte, stabendkraefte]
    if (nNodeDisps > 0 && nodeDisp0Force) t.push(nodeDisp0Force)
    return t
}

// tiefe Kopie (Zahlen, Texte, Felder, einfache Objekte mit Prototyp); n zählt die Werte für die Größenschätzung
let n_werte = 0
function kopie(v: any): any {
    n_werte++
    if (v === null || typeof v !== 'object') return v
    if (Array.isArray(v)) return v.map(kopie)
    if (ArrayBuffer.isView(v)) return (v as any).slice()
    if (v instanceof Map) return new Map(Array.from(v, ([k, x]) => [k, kopie(x)]))
    const o = Object.create(Object.getPrototypeOf(v))
    for (const k of Object.keys(v)) o[k] = kopie(v[k])
    return o
}

function lesen(f: TFeld, K: number): any {
    const a = f.obj[f.key]
    return kopie(f.j >= 0 ? a[f.j]?.[K] : a[K])
}
function schreiben(f: TFeld, K: number, w: any) {
    const a = f.obj[f.key]
    if (f.j >= 0) { if (a[f.j]) a[f.j][K] = kopie(w) } else a[K] = kopie(w)
}

function daten_lesen(K: number): TDaten {
    const felder = felder_komb.get(K)!
    n_werte = 0
    const werte = felder.map((f) => lesen(f, K))
    const tab = tabellen().map((t) => t.marray.slice(K * t.rowcol, (K + 1) * t.rowcol))
    n_werte += tab.reduce((s, t) => s + t.length, 0)
    bytes += 16 * n_werte
    return { werte, tab, zeile: [...(kombiTabelle[K] ?? [])] }
}

function daten_schreiben(K: number, d: TDaten) {
    const felder = felder_komb.get(K)
    if (!felder) return
    felder.forEach((f, i) => schreiben(f, K, d.werte[i]))
    tabellen().forEach((t, i) => { const q = d.tab[i]; if (q) for (let j = 0; j < q.length; j++) t.marray[K * t.rowcol + j] = q[j] })
    if (kombiTabelle[K]) for (let j = 0; j < d.zeile.length; j++) kombiTabelle[K][j] = d.zeile[j]
}

//------------------------------------------------------------------------------------------------------------
/** Zu Beginn einer Rechnung: alle gespeicherten Stufen verwerfen */
export function stufen_loeschen() {
    //--------------------------------------------------------------------------------------------------------
    felder_komb.clear(); stufen_komb.clear(); voll_komb.clear(); gezeigt_komb.clear()
    bytes = 0
}

//------------------------------------------------------------------------------------------------------------
/** Ergebnisplatz der Kombination K (0-basiert) als Stufe merken; neu = Stufe 0 (Beginn der letzten Kombination) */
export function stufe_merken(K: number, lambda: number, neu: boolean) {
    //--------------------------------------------------------------------------------------------------------
    if (neu) {
        felder_komb.set(K, felder_sammeln())
        stufen_komb.set(K, [])
        voll_komb.delete(K)
        gezeigt_komb.delete(K)
    }
    const liste = stufen_komb.get(K)
    if (!liste) return
    if (bytes > GRENZE_BYTE) { stufen_komb.delete(K); voll_komb.add(K); return }
    liste.push({ lambda, daten: daten_lesen(K) })
}

//------------------------------------------------------------------------------------------------------------
/** Nach dem Nachlauf der Kombination K: letzte Stufe durch den Endzustand ersetzen; n_kurve = Punkte der Kurve */
export function stufen_ende(K: number, n_kurve: number) {
    //--------------------------------------------------------------------------------------------------------
    const liste = stufen_komb.get(K)
    if (!liste) return
    if (liste.length !== n_kurve || liste.length < 2) { stufen_komb.delete(K); return }   // passt nicht zur Kurve
    const ende = liste[liste.length - 1]
    ende.daten = daten_lesen(K)
}

//------------------------------------------------------------------------------------------------------------
/** Anzahl der Stufen der Kombination K (0 = nichts gespeichert); voll: wegen Größe nicht gespeichert */
export function stufen_anzahl(K: number): number { return stufen_komb.get(K)?.length ?? 0 }
export function stufen_voll(K: number): boolean { return voll_komb.has(K) }
export function stufe_lambda(K: number, i: number): number { return stufen_komb.get(K)?.[i]?.lambda ?? 0 }

//------------------------------------------------------------------------------------------------------------
/** gezeigte Stufe der Kombination K (ohne Abspielen: die letzte = Endzustand) */
export function stufe_gezeigt(K: number): number {
    //--------------------------------------------------------------------------------------------------------
    return gezeigt_komb.get(K) ?? stufen_anzahl(K) - 1
}

//------------------------------------------------------------------------------------------------------------
/** Stufe i der Kombination K in deren Ergebnisplatz schreiben (Grafik danach neu zeichnen) */
export function stufe_zeigen(K: number, i: number) {
    //--------------------------------------------------------------------------------------------------------
    const liste = stufen_komb.get(K)
    if (!liste || liste.length === 0) return
    i = Math.max(0, Math.min(i, liste.length - 1))
    if (i === stufe_gezeigt(K)) return
    daten_schreiben(K, liste[i].daten)
    if (i === liste.length - 1) gezeigt_komb.delete(K); else gezeigt_komb.set(K, i)
}

//------------------------------------------------------------------------------------------------------------
/** alle Kombinationen außer K wieder auf den Endzustand setzen (andere Auswahl in der Grafik, Umhüllende) */
export function stufen_endzustand_ausser(K: number) {
    //--------------------------------------------------------------------------------------------------------
    for (const k of [...gezeigt_komb.keys()]) if (k !== K) stufe_zeigen(k, stufen_anzahl(k) - 1)
}
