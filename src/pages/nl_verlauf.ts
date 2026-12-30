// Verlaufsdialog der nichtlinearen Rechnung (nonlinear() in rechnen.ts): Die Rechnung gibt regelmäßig an den
// Browser ab (verlauf_pause), damit die Seite bedienbar bleibt und der Dialog den Fortschritt zeigt. Der Dialog
// öffnet sich erst, wenn die Rechnung länger als 0,5 s dauert, und bleibt danach offen, bis er geschlossen wird.
// Inhalt: Kombination, Laststufe, λ, Δλ, Iteration, Schritte ohne Konvergenz, Zeit; Last-Verformungs-Kurve
// (Kontrollverschiebung, nicht konvergierte Schritte rot) und die Fehler eps_force und eps_disp über den Iterationen
// des laufenden Schritts (logarithmisch, mit Toleranz), die mit jedem neuen Schritt neu beginnen.
// „Abbrechen“ setzt verlauf.abbrechen: die Rechnung hört nach dem laufenden Iterationsschritt auf und gibt den
// letzten konvergierten Zustand aus.

import { msg } from '@lit/localize';
import { sanduhr_ausblenden } from './sanduhr';
import { myFormat } from './utility';

type TPunkt = { u: number, lambda: number, konvergiert: boolean }

export const verlauf = {
    laeuft: false,
    abbrechen: false,
    start: 0,
    titel: '',                  // Kombination
    achse: '',                  // Beschriftung der Kontrollverschiebung, z. B. „w Knoten 3“
    schritt: 0,                 // Nummer des laufenden Schritts
    lambda: 0.0,                // Ziel-λ des laufenden Schritts
    dlambda: 0.0,
    iter: 0,
    n_ohne: 0,                  // übernommene Schritte ohne Konvergenz
    kurve: [] as TPunkt[],
    eps_f: [] as number[],
    eps_d: [] as number[],
    eps_f_vor: [] as number[],  // vorheriger Versuch (grau)
    eps_d_vor: [] as number[],
    tol_f: 0.0,
    tol_d: 0.0,
    n_iter_max: 0,
    meldung: '',                // Text am Ende
}

let dialog: HTMLDialogElement | null = null
let letzte_pause = 0
let letztes_bild = 0

//------------------------------------------------------------------------------------------------------------
export function verlauf_start(tol_d: number, tol_f: number, n_iter_max: number) {
    //--------------------------------------------------------------------------------------------------------
    verlauf.laeuft = true
    verlauf.abbrechen = false
    verlauf.start = performance.now()
    verlauf.titel = ''
    verlauf.achse = ''
    verlauf.schritt = 0
    verlauf.lambda = 0.0
    verlauf.dlambda = 0.0
    verlauf.iter = 0
    verlauf.n_ohne = 0
    verlauf.kurve = []
    verlauf.eps_f = []
    verlauf.eps_d = []
    verlauf.eps_f_vor = []
    verlauf.eps_d_vor = []
    verlauf.tol_f = tol_f
    verlauf.tol_d = tol_d
    verlauf.n_iter_max = n_iter_max
    verlauf.meldung = ''
    letzte_pause = performance.now()
    letztes_bild = 0
}

// neue Kombination: Kurve und Zähler beginnen neu
export function verlauf_kombination(titel: string) {
    verlauf.titel = titel
    verlauf.achse = ''
    verlauf.schritt = 0
    verlauf.n_ohne = 0
    verlauf.kurve = []
    verlauf.eps_f = []
    verlauf.eps_d = []
    verlauf.eps_f_vor = []
    verlauf.eps_d_vor = []
}

// Beginn eines Lastschritts (Versuch mit Ziel-λ und Schrittweite)
export function verlauf_schritt(lambda: number, dlambda: number) {
    verlauf.lambda = lambda
    verlauf.dlambda = dlambda
    verlauf.iter = 0
    if (verlauf.eps_f.length > 0) { verlauf.eps_f_vor = verlauf.eps_f; verlauf.eps_d_vor = verlauf.eps_d }
    verlauf.eps_f = []
    verlauf.eps_d = []
}

export function verlauf_iteration(iter: number, eps_d: number, eps_f: number) {
    verlauf.iter = iter + 1
    verlauf.eps_d.push(eps_d)
    verlauf.eps_f.push(eps_f)
}

// übernommener Schritt: Punkt der Last-Verformungs-Kurve (u in mm bzw. mrad)
export function verlauf_punkt(u: number, lambda: number, konvergiert: boolean, achse: string) {
    verlauf.schritt++
    if (!konvergiert) verlauf.n_ohne++
    verlauf.achse = achse
    if (verlauf.kurve.length === 0) verlauf.kurve.push({ u: 0, lambda: 0, konvergiert: true })
    verlauf.kurve.push({ u, lambda, konvergiert })
}

//------------------------------------------------------------------------------------------------------------
export async function verlauf_pause(): Promise<void> {
    //--------------------------------------------------------------------------------------------------------
    // höchstens alle 30 ms an den Browser abgeben (MessageChannel: auch im Hintergrund-Tab nicht gedrosselt);
    // nach 0,5 s Rechenzeit den Dialog öffnen, ihn höchstens alle 100 ms neu zeichnen
    if (!verlauf.laeuft) return
    const jetzt = performance.now()
    if (jetzt - letzte_pause < 30) return
    if (jetzt - verlauf.start > 500) {
        if (!dialog?.open) dialog_oeffnen()
        if (jetzt - letztes_bild > 100) { zeichnen(); letztes_bild = jetzt }
    }
    await new Promise<void>((r) => { const k = new MessageChannel(); k.port1.onmessage = () => r(); k.port2.postMessage(0) })
    letzte_pause = performance.now()
}

//------------------------------------------------------------------------------------------------------------
export function verlauf_ende(meldung: string) {
    //--------------------------------------------------------------------------------------------------------
    verlauf.laeuft = false
    verlauf.meldung = meldung
    // λ am Ende: erreichter Wert (nicht der Versuch, der nicht mehr übernommen wurde)
    const p = verlauf.kurve[verlauf.kurve.length - 1]
    if (p) verlauf.lambda = p.lambda
    if (dialog?.open) zeichnen()
}

//------------------------------------------------------------------------------------------------------------
function dialog_oeffnen() {
    //--------------------------------------------------------------------------------------------------------
    if (!dialog) {
        dialog = document.createElement('dialog')
        dialog.id = 'id_nl_verlauf'
        dialog.style.cssText = 'padding:0.8rem 1rem;border:1px solid #888;border-radius:6px;font-family:system-ui,sans-serif;font-size:1rem;max-width:96vw;'
        dialog.innerHTML = `
            <div style="font-weight:bold;margin-bottom:0.3rem" id="nlv_kopf"></div>
            <div id="nlv_info" style="display:grid;grid-template-columns:auto auto auto auto;gap:0.1rem 1rem;margin-bottom:0.5rem"></div>
            <canvas id="nlv_kurve" style="display:block;border:1px solid #ccc"></canvas>
            <div style="display:flex;gap:0.6rem;margin-top:0.5rem">
              <canvas id="nlv_f" style="display:block;border:1px solid #ccc"></canvas>
              <canvas id="nlv_d" style="display:block;border:1px solid #ccc"></canvas>
            </div>
            <div id="nlv_meldung" style="margin-top:0.5rem;min-height:1.2rem"></div>
            <div style="text-align:right;margin-top:0.4rem">
              <button id="nlv_knopf" style="font-size:1rem;padding:0.3rem 1.2rem"></button>
            </div>`
        document.body.appendChild(dialog)
        // Escape schließt während der Rechnung nicht (modal), danach wie „Schließen“
        dialog.addEventListener('cancel', (e) => { if (verlauf.laeuft) e.preventDefault() })
        dialog.querySelector('#nlv_knopf')!.addEventListener('click', () => {
            if (verlauf.laeuft) {
                verlauf.abbrechen = true
                ;(dialog!.querySelector('#nlv_knopf') as HTMLButtonElement).disabled = true
            } else dialog!.close()
        })
    }
    const knopf = dialog.querySelector('#nlv_knopf') as HTMLButtonElement
    knopf.disabled = false
    sanduhr_ausblenden()
    dialog.showModal()
    zeichnen()
}

//------------------------------------------------------------------------------------------------------------
function zeichnen() {
    //--------------------------------------------------------------------------------------------------------
    if (!dialog) return
    const v = verlauf
    const sek = (performance.now() - v.start) / 1000
    ;(dialog.querySelector('#nlv_kopf') as HTMLElement).textContent = msg('Verlauf der nichtlinearen Rechnung') + (v.titel ? ': ' + v.titel : '')
    const zeilen: [string, string][] = [
        [msg('Laststufe'), String(v.schritt + (v.laeuft ? 1 : 0))],
        ['λ', myFormat(v.lambda, 3, 4)],
        ['Δλ', myFormat(v.dlambda, 3, 4)],
        [msg('Iteration'), v.n_iter_max > 0 ? v.iter + ' / ' + v.n_iter_max : String(v.iter)],
        [msg('ohne Konvergenz'), String(v.n_ohne)],
        [msg('Zeit'), myFormat(sek, 1, 1) + ' s'],
    ]
    const info = dialog.querySelector('#nlv_info') as HTMLElement
    info.innerHTML = ''
    for (const [a, b] of zeilen) {
        const d1 = document.createElement('div'); d1.textContent = a
        const d2 = document.createElement('div'); d2.textContent = b; d2.style.fontVariantNumeric = 'tabular-nums'; d2.style.fontWeight = 'bold'
        info.append(d1, d2)
    }
    const breite = Math.min(720, Math.floor(window.innerWidth * 0.9))
    kurve_zeichnen(dialog.querySelector('#nlv_kurve') as HTMLCanvasElement, breite, Math.round(breite * 0.45))
    const b2 = Math.floor((breite - 10) / 2)
    fehler_zeichnen(dialog.querySelector('#nlv_f') as HTMLCanvasElement, b2, Math.round(b2 * 0.62), v.eps_f, v.eps_f_vor, v.tol_f, msg('Fehler Kraft eps_force'))
    fehler_zeichnen(dialog.querySelector('#nlv_d') as HTMLCanvasElement, b2, Math.round(b2 * 0.62), v.eps_d, v.eps_d_vor, v.tol_d, msg('Fehler Verformung eps_disp'))
    ;(dialog.querySelector('#nlv_meldung') as HTMLElement).textContent = v.laeuft ? (v.abbrechen ? msg('wird abgebrochen …') : '') : v.meldung
    const knopf = dialog.querySelector('#nlv_knopf') as HTMLButtonElement
    knopf.textContent = v.laeuft ? msg('Abbrechen') : msg('Schließen')
    if (!v.laeuft) knopf.disabled = false
}

// Zeichenfläche mit Pixeldichte vorbereiten
function flaeche(c: HTMLCanvasElement, B: number, H: number): CanvasRenderingContext2D {
    const dpr = window.devicePixelRatio || 1
    c.style.width = B + 'px'; c.style.height = H + 'px'
    c.width = Math.round(B * dpr); c.height = Math.round(H * dpr)
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, B, H)
    g.font = '12px system-ui, sans-serif'
    return g
}

function kurve_zeichnen(c: HTMLCanvasElement, B: number, H: number) {
    const g = flaeche(c, B, H)
    const k = verlauf.kurve
    const L = 58, R = 14, O = 22, U = 34
    let umin = 0, umax = 0, lmax = 0
    for (const p of k) { umin = Math.min(umin, p.u); umax = Math.max(umax, p.u); lmax = Math.max(lmax, p.lambda) }
    if (umax - umin <= 0) umax = umin + 1
    if (lmax <= 0) lmax = 1
    const X = (u: number) => L + (u - umin) / (umax - umin) * (B - L - R)
    const Y = (l: number) => H - U - l / lmax * (H - O - U)
    achsen(g, L, O, B - R, H - U)
    g.fillStyle = '#000'
    g.textAlign = 'right'; g.textBaseline = 'middle'
    g.fillText(myFormat(lmax, 2, 3), L - 4, Y(lmax)); g.fillText('0', L - 4, Y(0))
    g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('λ', L - 10, O - 6)
    g.textAlign = 'center'; g.textBaseline = 'top'
    g.fillText(myFormat(umin, 2, 3), X(umin), H - U + 3); g.fillText(myFormat(umax, 2, 3), X(umax), H - U + 3)
    g.fillText((verlauf.achse || msg('Kontrollverschiebung')) + ' [mm]', (L + B - R) / 2, H - U + 16)
    if (k.length > 1) {
        g.strokeStyle = '#1f5fbf'; g.lineWidth = 1.5
        g.beginPath(); k.forEach((p, i) => i === 0 ? g.moveTo(X(p.u), Y(p.lambda)) : g.lineTo(X(p.u), Y(p.lambda))); g.stroke()
        for (const p of k) if (!p.konvergiert) { g.fillStyle = '#d00000'; g.beginPath(); g.arc(X(p.u), Y(p.lambda), 2.5, 0, 2 * Math.PI); g.fill() }
        const p = k[k.length - 1]
        g.fillStyle = '#000'; g.beginPath(); g.arc(X(p.u), Y(p.lambda), 3.5, 0, 2 * Math.PI); g.fill()
    }
    g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = '#d00000'
    g.fillText('● ' + msg('nicht konvergiert'), B - R, 4)
}

function fehler_zeichnen(c: HTMLCanvasElement, B: number, H: number, werte: number[], vorher: number[], tol: number, titel: string) {
    const g = flaeche(c, B, H)
    const L = 46, R = 10, O = 22, U = 30
    const n = Math.max(verlauf.n_iter_max, werte.length, vorher.length, 2)
    const lg = (x: number) => Math.log10(Math.max(x, 1e-300))
    const gut = [...werte, ...vorher].filter((x) => Number.isFinite(x) && x > 0)
    let ymin = Math.floor(Math.min(lg(tol) - 1, ...gut.map(lg)))
    let ymax = Math.ceil(Math.max(lg(tol) + 1, ...gut.map(lg)))
    if (ymax - ymin < 2) ymax = ymin + 2
    const X = (i: number) => L + (i - 1) / (n - 1) * (B - L - R)
    const Y = (y: number) => H - U - (y - ymin) / (ymax - ymin) * (H - O - U)
    achsen(g, L, O, B - R, H - U)
    g.fillStyle = '#000'; g.textAlign = 'left'; g.textBaseline = 'top'
    g.fillText(titel, L, 4)
    g.textAlign = 'right'; g.textBaseline = 'middle'
    const schritt = Math.max(1, Math.ceil((ymax - ymin) / 6))
    for (let y = ymin; y <= ymax; y += schritt) {
        g.fillText('1e' + y, L - 4, Y(y))
        g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(B - R, Y(y)); g.stroke()
    }
    g.textAlign = 'center'; g.textBaseline = 'top'
    g.fillText('1', X(1), H - U + 3); g.fillText(String(n), X(n), H - U + 3)
    g.fillText(msg('Iteration'), (L + B - R) / 2, H - U + 14)
    // Toleranz
    if (tol > 0) {
        g.strokeStyle = '#008040'; g.setLineDash([5, 4]); g.lineWidth = 1.2
        g.beginPath(); g.moveTo(L, Y(lg(tol))); g.lineTo(B - R, Y(lg(tol))); g.stroke(); g.setLineDash([])
    }
    // vorheriger Versuch grau, laufender orange
    const linie = (w: number[], farbe: string) => {
        g.strokeStyle = farbe; g.lineWidth = 1.5; g.beginPath()
        let erst = true
        w.forEach((x, i) => {
            if (!(Number.isFinite(x) && x > 0)) return
            if (erst) { g.moveTo(X(i + 1), Y(lg(x))); erst = false } else g.lineTo(X(i + 1), Y(lg(x)))
        })
        g.stroke()
        g.fillStyle = farbe
        w.forEach((x, i) => { if (Number.isFinite(x) && x > 0) { g.beginPath(); g.arc(X(i + 1), Y(lg(x)), 2, 0, 2 * Math.PI); g.fill() } })
    }
    linie(vorher, '#b0b0b0')
    linie(werte, '#c05000')
    g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = '#909090'
    g.fillText(msg('grau: vorheriger Schritt'), B - R, 4)
}

function achsen(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
    g.strokeStyle = '#000'; g.lineWidth = 1
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.lineTo(x1, y1); g.stroke()
}

// Text für den Abbruch durch den Benutzer (Protokoll und Abbruchgrund)
export function abbruch_grund(): string { return msg('vom Benutzer abgebrochen') }
