// Aufwärmen der Eigenwertlöser nach dem Laden der Seite, V3.14.16
//
// Chrome übersetzt WebAssembly zuerst schnell, aber schlecht (Liftoff), und erst nach vielen Durchläufen einer Funktion im
// Hintergrund noch einmal gut (TurboFan). Ein laufender Aufruf bleibt in der langsamen Fassung, erst der nächste nimmt die
// schnelle. Darum dauerte die erste Eigenwertberechnung eines großen Systems mit ARPACK rund siebenmal so lange wie die
// zweite. Hier rechnen die drei Löser vorab viele Male ein kleines System, damit die schnelle Fassung schon bereitliegt.
//
// Gerechnet wird in kurzen Stücken, wenn der Browser nichts zu tun hat; während einer Berechnung ruht das Aufwärmen.
// Die Anzahl der Läufe ist fest (keine Zeitvorgabe): Der Browser zählt Durchläufe, und ARPACK beginnt mit einem
// Zufallsvektor, dessen Folge so auf jedem Gerät gleich weiterläuft.

declare let Module: any;

const NEQ = 30                     // Freiheitsgrade des kleinen Systems
const NEV = 5                      // Anzahl der Eigenwerte
const NITER = 500                  // Iterationen wie in rechnen.ts
const LAEUFE = 60                  // Läufe je Löser
const START_NACH_MS = 500          // Wartezeit nach dem Laden, zuerst soll die Oberfläche stehen
const STUECK_MS = 8                // so lange höchstens am Stück rechnen
const BYTES_8 = 8

const LOESER = ['c_arpack_iteration', 'gsl_eigenwert', 'c_simvektoriteration']

let steif_array = new Float64Array(0)
let masse_array = new Float64Array(0)
let loeser_nr = 0
let lauf_nr = 0

//---------------------------------------------------------------------------------------------------------------
export function eigenwertloeser_aufwaermen() {
    //-----------------------------------------------------------------------------------------------------------
    // einmal nach dem Laden der Seite aufrufen (index.ts)
    system_aufbauen()
    loeser_nr = 0
    lauf_nr = 0
    window.setTimeout(naechstes_stueck, START_NACH_MS)
}

//---------------------------------------------------------------------------------------------------------------
function system_aufbauen() {
    //-----------------------------------------------------------------------------------------------------------
    // Federkette mit gleichen Massen: Eigenwerte λ = 2 − 2·cos(k·π/(n+1)), alle verschieden
    steif_array = new Float64Array(NEQ * NEQ)
    masse_array = new Float64Array(NEQ * NEQ)
    for (let i = 0; i < NEQ; i++) {
        steif_array[i * NEQ + i] = 2.0
        masse_array[i * NEQ + i] = 1.0
        if (i > 0) {
            steif_array[i * NEQ + i - 1] = -1.0
            steif_array[(i - 1) * NEQ + i] = -1.0
        }
    }
}

//---------------------------------------------------------------------------------------------------------------
function im_leerlauf(fn: () => void) {
    //-----------------------------------------------------------------------------------------------------------
    // Safari kennt requestIdleCallback nicht
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(fn, { timeout: 1000 })
    } else {
        window.setTimeout(fn, 20)
    }
}

//---------------------------------------------------------------------------------------------------------------
function naechstes_stueck() {
    //-----------------------------------------------------------------------------------------------------------
    // WebAssembly noch nicht geladen oder Berechnung läuft: später weiter
    if (Module.HEAPF64 === undefined || (globalThis as any).__d2beam_rechnet === true) {
        window.setTimeout(naechstes_stueck, 500)
        return
    }

    try {
        const beginn = performance.now()
        while (loeser_nr < LOESER.length && performance.now() - beginn < STUECK_MS) {
            ein_lauf(LOESER[loeser_nr])
            lauf_nr++
            if (lauf_nr === LAEUFE) {
                lauf_nr = 0
                loeser_nr++
            }
        }
    } catch (e) {
        // ohne Aufwärmen dauert nur die erste Berechnung länger
        console.warn('Aufwärmen der Eigenwertlöser abgebrochen', e)
        return
    }

    if (loeser_nr < LOESER.length) im_leerlauf(naechstes_stueck)
}

//---------------------------------------------------------------------------------------------------------------
function ein_lauf(name: string) {
    //-----------------------------------------------------------------------------------------------------------
    // Aufrufe wie in dyn_eigenwert (rechnen.ts); die Löser überschreiben die Matrizen
    const steif_ptr = Module._malloc(NEQ * NEQ * BYTES_8)
    const masse_ptr = Module._malloc(NEQ * NEQ * BYTES_8)
    const omega_ptr = Module._malloc(NEV * BYTES_8)
    const formen_ptr = Module._malloc(NEQ * NEV * BYTES_8)
    Module.HEAPF64.set(steif_array, steif_ptr / BYTES_8)
    Module.HEAPF64.set(masse_array, masse_ptr / BYTES_8)

    let status = 0
    if (name === 'gsl_eigenwert') {
        status = Module['_' + name](masse_ptr, steif_ptr, omega_ptr, formen_ptr, NEQ, NEV)
    } else {
        status = Module['_' + name](steif_ptr, masse_ptr, omega_ptr, formen_ptr, NEQ, NEV, NITER)
    }

    // für den App-Test: letztes Ergebnis und Anzahl der Läufe je Löser
    const stand = ((globalThis as any).__d2beam_aufgewaermt ??= {})
    const omega = Array.from(new Float64Array(Module.HEAPF64.buffer, omega_ptr, NEV))
    stand[name] = { laeufe: lauf_nr + 1, status: status, omega: omega }

    Module._free(steif_ptr)
    Module._free(masse_ptr)
    Module._free(omega_ptr)
    Module._free(formen_ptr)
}
