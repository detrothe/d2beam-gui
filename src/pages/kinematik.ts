// Starrkörperbewegungen kinematischer Systeme: alle Lösungen von K·x = 0, V3.14.18
//
// Ist das System n-fach verschieblich, hat die Steifigkeitsmatrix K den Rangabfall n. Cholesky-Zerlegung mit Pivotsuche,
// auf die Diagonale 1 bezogen (Verschiebungen und Verdrehungen vergleichbar): Sie endet, sobald alle restlichen
// Diagonalglieder null sind. Jeder restliche Freiheitsgrad ergibt eine Bewegungsfigur: er selbst bekommt den Wert 1, die
// anderen restlichen 0, die übrigen folgen aus dem Gleichungssystem.
// Die Prüfung in gauss.ts und cholesky.ts bleibt davon unberührt, hier wird nur erklärt, nicht gelöst.

const TOL_PIVOT = 1.0e-12          // kleinere Diagonalglieder (bezogen auf 1) gelten als null
const TOL_DIAGONALE = 1.0e-14      // Diagonalglieder von K, bezogen auf das größte: darunter nur Rundungsfehler (cos 90° ≠ 0)
const TOL_WERT = 1.0e-7            // kleinere Werte einer Figur (bezogen auf den größten) werden null gesetzt

//---------------------------------------------------------------------------------------------------------------
export function starrkoerperbewegungen(K: number[][], n: number): number[][] {
    //-----------------------------------------------------------------------------------------------------------
    // Rückgabe: je Bewegungsfigur ein Vektor mit n Werten, leer = nicht kinematisch
    const skal = new Float64Array(n)
    const rest = new Float64Array(n)           // Diagonale nach Abzug der schon gefundenen Spalten
    let groesstes = 0.0
    for (let i = 0; i < n; i++) {
        if (!Number.isFinite(K[i][i])) return []
        groesstes = Math.max(groesstes, K[i][i])
    }
    for (let i = 0; i < n; i++) {
        if (K[i][i] > TOL_DIAGONALE * groesstes) {
            skal[i] = 1.0 / Math.sqrt(K[i][i])
            rest[i] = 1.0
        }
    }

    // Zerlegung: spalten[k][i] = L_ik, pivot[k] = Freiheitsgrad der k-ten Spalte
    const spalten: Float64Array[] = []
    const pivot: number[] = []
    const ist_pivot = new Array(n).fill(false)
    while (pivot.length < n) {
        let p = -1
        for (let i = 0; i < n; i++) {
            if (!ist_pivot[i] && rest[i] > TOL_PIVOT && (p < 0 || rest[i] > rest[p])) p = i
        }
        if (p < 0) break

        const spalte = new Float64Array(n)
        for (let i = 0; i < n; i++) spalte[i] = skal[i] * K[i][p] * skal[p]
        for (let k = 0; k < spalten.length; k++) {
            const vorher = spalten[k]
            const faktor = vorher[p]
            if (faktor === 0.0) continue
            for (let i = 0; i < n; i++) spalte[i] -= faktor * vorher[i]
        }
        const wurzel = Math.sqrt(rest[p])
        for (let i = 0; i < n; i++) {
            spalte[i] /= wurzel
            if (ist_pivot[i]) spalte[i] = 0.0
        }
        spalte[p] = wurzel
        for (let i = 0; i < n; i++) rest[i] -= spalte[i] ** 2
        ist_pivot[p] = true
        spalten.push(spalte)
        pivot.push(p)
    }

    // Bewegungsfiguren: L11ᵀ·y = −l_j durch Rückwärtseinsetzen
    const formen: number[][] = []
    const rang = pivot.length
    for (let j = 0; j < n; j++) {
        if (ist_pivot[j]) continue
        const y = new Float64Array(rang)
        for (let m = rang - 1; m >= 0; m--) {
            let s = -spalten[m][j]
            for (let k = m + 1; k < rang; k++) s -= spalten[m][pivot[k]] * y[k]
            y[m] = s / spalten[m][pivot[m]]
        }

        const x: number[] = new Array(n).fill(0.0)
        let groesster = 1.0
        for (let m = 0; m < rang; m++) groesster = Math.max(groesster, Math.abs(y[m]))
        for (let m = 0; m < rang; m++) {
            if (Math.abs(y[m]) > TOL_WERT * groesster) x[pivot[m]] = y[m] * skal[pivot[m]]
        }
        x[j] = skal[j] > 0.0 ? skal[j] : 1.0
        formen.push(x)
    }
    return formen
}
