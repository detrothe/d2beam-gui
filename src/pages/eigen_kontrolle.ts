// Sturm-Kontrolle der Eigenwerte von K·x = λ·M·x (bzw. K·x = α·Kσ·x bei der Knicklast), V3.14.14
//
// ARPACK übersieht manchmal einen von mehreren gleichen Eigenwerten, liefert nur Nullen oder zu richtigen Eigenwerten
// unbrauchbare Eigenvektoren (M mit Nullen auf der Diagonalen) und meldet trotzdem Erfolg. Die simultane Vektoriteration
// trennt eng benachbarte Eigenwerte manchmal nicht (kontrolliert seit V3.14.15).
// Trägheitssatz von Sylvester: Ist K positiv definit, so hat K − σ·M für σ > 0 genau so viele negative Pivots, wie es
// Eigenwerte 0 < λ < σ gibt. M darf Nullen auf der Diagonalen haben (Freiheitsgrade ohne Masse), die Eigenwerte ∞ zählen
// nicht mit.

const TOL_LAMBDA = 1.0e-5          // Eigenwerte, die sich relativ weniger unterscheiden, gelten als gleich
const TOL_RAYLEIGH = 1.0e-6        // erlaubte relative Abweichung zwischen λ und xᵀKx / xᵀMx

//---------------------------------------------------------------------------------------------------------------
export function anzahl_eigenwerte_unter(K: number[][], M: number[][], sigma: number, n: number): number {
    //-----------------------------------------------------------------------------------------------------------
    // Anzahl der negativen Pivots von K − σ·M. Zerlegung L·D·Lᵀ mit Pivotsuche nach Bunch und Kaufman (Pivots 1x1 oder 2x2),
    // vorher auf die Diagonale 1 von K skaliert (Verschiebungen und Verdrehungen vergleichbar, die Vorzeichen bleiben)
    const skal = new Float64Array(n)
    for (let i = 0; i < n; i++) {
        skal[i] = 1.0
        if (K[i][i] > 0.0) skal[i] = 1.0 / Math.sqrt(K[i][i])
    }
    const a: Float64Array[] = []
    for (let i = 0; i < n; i++) {
        const zeile = new Float64Array(n)
        for (let j = 0; j < n; j++) zeile[j] = (K[i][j] - sigma * M[i][j]) * skal[i] * skal[j]
        a.push(zeile)
    }

    const grenze = (1.0 + Math.sqrt(17.0)) / 8.0
    let negativ = 0
    let k = 0
    while (k < n) {
        // betragsgrößtes Element der Spalte k unter der Diagonalen
        let r = k
        let spalte_max = 0.0
        for (let i = k + 1; i < n; i++) {
            if (Math.abs(a[i][k]) > spalte_max) {
                spalte_max = Math.abs(a[i][k])
                r = i
            }
        }
        const diagonale = Math.abs(a[k][k])

        let doppelt = false            // Pivot 2x2
        let pivot = k
        if (diagonale < grenze * spalte_max) {
            let zeile_max = 0.0        // größtes Nebendiagonalelement der Zeile r
            for (let j = k; j < n; j++) {
                if (j !== r) zeile_max = Math.max(zeile_max, Math.abs(a[r][j]))
            }
            if (diagonale * zeile_max >= grenze * spalte_max * spalte_max) {
                pivot = k
            } else {
                pivot = r
                if (Math.abs(a[r][r]) < grenze * zeile_max) doppelt = true
            }
        }

        if (!doppelt) {
            vertauschen(a, k, pivot, n)
            const d = a[k][k]
            if (d < 0.0) negativ++
            if (d !== 0.0) {
                for (let i = k + 1; i < n; i++) {
                    if (a[i][k] === 0.0) continue
                    const f = a[i][k] / d
                    for (let j = k + 1; j < n; j++) a[i][j] -= f * a[k][j]
                }
            }
            k += 1
        } else {
            vertauschen(a, k + 1, pivot, n)
            const d11 = a[k][k], d21 = a[k + 1][k], d22 = a[k + 1][k + 1]
            const det = d11 * d22 - d21 * d21
            if (det < 0.0) negativ += 1
            else if (d11 < 0.0) negativ += 2
            for (let i = k + 2; i < n; i++) {
                const x = a[i][k], y = a[i][k + 1]
                if (x === 0.0 && y === 0.0) continue
                const f1 = (x * d22 - y * d21) / det
                const f2 = (y * d11 - x * d21) / det
                for (let j = k + 2; j < n; j++) a[i][j] -= f1 * a[k][j] + f2 * a[k + 1][j]
            }
            k += 2
        }
    }
    return negativ
}

//---------------------------------------------------------------------------------------------------------------
function vertauschen(a: Float64Array[], p: number, q: number, n: number) {
    //-----------------------------------------------------------------------------------------------------------
    // Zeilen und Spalten p und q der symmetrischen Matrix vertauschen
    if (p === q) return
    const zeile = a[p]
    a[p] = a[q]
    a[q] = zeile
    for (let i = 0; i < n; i++) {
        const wert = a[i][p]
        a[i][p] = a[i][q]
        a[i][q] = wert
    }
}

//---------------------------------------------------------------------------------------------------------------
export function matrix_ist_null(K: number[][], M: number[][], n: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // M verglichen mit K ohne Bedeutung (Kσ ohne Druckkraft): dann gibt es keinen endlichen Eigenwert
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (Math.abs(M[i][j]) > 1.0e-14 * Math.sqrt(Math.abs(K[i][i] * K[j][j]))) return false
        }
    }
    return true
}

//---------------------------------------------------------------------------------------------------------------
export function eigenwerte_richtig(K: number[][], M: number[][], omega: ArrayLike<number>, formen: ArrayLike<number>, anzahl: number, n: number): boolean {
    //-----------------------------------------------------------------------------------------------------------
    // Sind omega² die kleinsten Eigenwerte, und passen die Eigenvektoren (hintereinander in formen) dazu?
    const lambda: number[] = []
    for (let m = 0; m < anzahl; m++) {
        const wert = omega[m] * omega[m]
        if (!Number.isFinite(wert) || wert <= 0.0) return false
        lambda.push(wert)
    }

    // jeder Wert gehört zu seinem Vektor: Rayleigh-Quotient
    for (let m = 0; m < anzahl; m++) {
        let xKx = 0.0, xMx = 0.0
        for (let i = 0; i < n; i++) {
            let Kx = 0.0, Mx = 0.0
            for (let j = 0; j < n; j++) {
                const x = formen[m * n + j]
                Kx += K[i][j] * x
                Mx += M[i][j] * x
            }
            xKx += formen[m * n + i] * Kx
            xMx += formen[m * n + i] * Mx
        }
        if (!(Math.abs(xKx - lambda[m] * xMx) <= TOL_RAYLEIGH * Math.abs(xKx))) return false
    }

    // Sturm: unter dem größten gefundenen Wert liegen genau die kleineren gefundenen, bis einschließlich zu ihm mindestens alle
    lambda.sort((a, b) => a - b)
    const groesster = lambda[anzahl - 1]
    const unten = groesster * (1.0 - TOL_LAMBDA)
    const oben = groesster * (1.0 + TOL_LAMBDA)
    let kleinere = 0
    for (let m = 0; m < anzahl; m++) {
        if (lambda[m] < unten) kleinere++
    }
    if (anzahl_eigenwerte_unter(K, M, unten, n) !== kleinere) return false
    if (anzahl_eigenwerte_unter(K, M, oben, n) < anzahl) return false
    return true
}
