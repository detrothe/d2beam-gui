// Zustand sichern und laden (Stufe 6c, Schritt 2): Tiefkopie des Rechenzustands von Elementen, Federgesetzen,
// Kriechgeschichte usw., damit Kombinationen und spätere Bauphasen am Ende einer Bauphase weiterrechnen können,
// ohne den Bauablauf neu zu rechnen.
//
// Kopiert werden alle eigenen Felder (auch verschachtelt, mit Prototyp, Map, Set, typisierten Feldern und
// gemeinsamen Verweisen). Ausgenommen sind die Ergebnisse je Lastfall bzw. Kombination (Felder mit „komb“ im Namen,
// Endung „_lf“, Verläufe entlang des Stabes, Extremwerte): Sie gehören zur jeweiligen Rechnung und bleiben beim
// Laden stehen. Ebenso ausgenommen sind Kennlinien (NICHT_GESICHERT): Das sind Funktionen, eine Kopie griffe weiter auf die
// Daten des Originals zu. Ihr Gedächtnis steht als Daten am Element (schichtenstab.ts) und wird gesichert. kr_faser entsteht vor
// jeder Auswertung neu.

const NICHT_GESICHERT = new Set(['mat_ip', 'mat_lin', 'mat_nl', 'kr_faser'])
const ERGEBNIS = new Set(['N_', 'V_', 'M_', 'u_', 'w_', 'phi_', 'bettung_', 'u_starr', 'w_starr', 'phi_starr', 'extrema', 'x_'])

function ausgenommen(k: string): boolean {
    return NICHT_GESICHERT.has(k) || k.includes('komb') || k.endsWith('_lf') || ERGEBNIS.has(k)
}

/** Tiefkopie ohne die Ergebnisfelder; memo hält gemeinsame Verweise zusammen */
export function zustand_kopie<T>(v: T, memo = new Map<any, any>()): T {
    if (v === null || typeof v !== 'object') return v
    if (memo.has(v)) return memo.get(v)
    if (ArrayBuffer.isView(v)) { const c = (v as any).slice(); memo.set(v, c); return c }
    if (v instanceof Map) {
        const m = new Map(); memo.set(v, m)
        for (const [k, x] of v) m.set(k, zustand_kopie(x, memo))
        return m as any
    }
    if (v instanceof Set) {
        const s = new Set(); memo.set(v, s)
        for (const x of v) s.add(zustand_kopie(x, memo))
        return s as any
    }
    if (Array.isArray(v)) {
        const a: any[] = new Array(v.length); memo.set(v, a)
        for (let i = 0; i < v.length; i++) a[i] = zustand_kopie(v[i], memo)
        return a as any
    }
    const o = Object.create(Object.getPrototypeOf(v)); memo.set(v, o)
    for (const k of Object.keys(v)) if (!ausgenommen(k)) o[k] = zustand_kopie((v as any)[k], memo)
    return o
}

/** Gesicherten Zustand quelle in ziel übernehmen. Felder und Feldelemente werden an Ort und Stelle überschrieben,
 *  damit die ausgenommenen Ergebnisfelder (auch in verschachtelten Objekten) erhalten bleiben. Die Quelle bleibt
 *  unverändert und kann mehrfach geladen werden.
 *  belegt: schon überschriebene Felder und Objekte des Ziels. Zeigen im Ziel zwei Verweise auf dasselbe Feld, im gesicherten
 *  Zustand aber auf zwei verschiedene (Bernoulli-Stab: K = K0 ohne Normalkraft), bekommt der zweite ein eigenes. */
export function zustand_laden(ziel: object, quelle: object, memo = new Map<any, any>(), belegt = new Set<any>()) {
    memo.set(quelle, ziel)
    belegt.add(ziel)
    for (const k of Object.keys(quelle)) (ziel as any)[k] = wert((ziel as any)[k], (quelle as any)[k], memo, belegt)
}

function wert(alt: any, neu: any, memo: Map<any, any>, belegt: Set<any>): any {
    if (neu === null || typeof neu !== 'object') return neu
    if (memo.has(neu)) return memo.get(neu)
    if (Array.isArray(neu) && Array.isArray(alt) && !belegt.has(alt)) {
        memo.set(neu, alt)
        belegt.add(alt)
        alt.length = neu.length
        for (let i = 0; i < neu.length; i++) alt[i] = wert(alt[i], neu[i], memo, belegt)
        return alt
    }
    if (!Array.isArray(neu) && !ArrayBuffer.isView(neu) && !(neu instanceof Map) && !(neu instanceof Set)
        && alt !== null && typeof alt === 'object' && !belegt.has(alt) && !Array.isArray(alt) && Object.getPrototypeOf(alt) === Object.getPrototypeOf(neu)) {
        zustand_laden(alt, neu, memo, belegt)
        return alt
    }
    // neue Kopie (zusammen mit memo, damit gemeinsame Verweise gemeinsam bleiben)
    const kopie_memo = new Map<any, any>()
    const c = zustand_kopie(neu, kopie_memo)
    for (const [q, z] of kopie_memo) if (!memo.has(q)) memo.set(q, z)
    return c
}
