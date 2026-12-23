// Strang: zusammenhängende Stäbe auf einer Geraden, über die ein Verlauf einmal definiert und dann auf die Stäbe
// verteilt wird (doku/entwurf/vorspannung_entwurf.md, Abschnitt „Strang“). Zuerst für die Stabvorverformung nach
// Th. II. O.: Parabel über die ganze Stranglänge, jedes Stück ist wieder eine Parabel und wird exakt als
// Stabvorverformung mit drei Ordinaten (Anfang, Mitte, Ende des elastischen Teils) dargestellt.
//
// Reine Geometrie ohne CAD-Objekte, damit die Probe scripts/apptest/nachrechnung/strang.ts sie direkt prüfen kann.

export interface TStrangStab {
    xa: number; za: number; xe: number; ze: number;   // Anfangs- und Endknoten [m]
    aL: number; aR: number;                           // starre Enden am Stabanfang/-ende [m]
}

interface TStrangGlied {
    index: number;           // Index in der Eingabeliste
    sa: number; se: number;  // Lauflänge des Anfangs- und Endknotens des Stabes ab Stranganfang [m]
    richtung: 1 | -1;        // +1: Stab läuft in Strangrichtung, −1: entgegen (lokales z ist dann umgekehrt)
}

type TStrang =
    | { ok: true; L: number; glieder: TStrangGlied[]; x0: number; z0: number; ex: number; ez: number }
    | { ok: false; fehler: 'leer' | 'null_laenge' | 'nicht_gerade' | 'luecke' }

// Stäbe ordnen und prüfen: alle Knoten auf einer Geraden, lückenlos und ohne Überlappung aneinander.
// Strangrichtung: die der Mehrheit der Stäbe (nach Länge), bei Gleichstand die des ersten Stabes der Liste.
export function strang_bilden(staebe: TStrangStab[]): TStrang {
    if (staebe.length === 0) return { ok: false, fehler: 'leer' }
    const s0 = staebe[0]
    const l0 = Math.hypot(s0.xe - s0.xa, s0.ze - s0.za)
    if (!(l0 > 0)) return { ok: false, fehler: 'null_laenge' }
    let ex = (s0.xe - s0.xa) / l0, ez = (s0.ze - s0.za) / l0
    const x0 = s0.xa, z0 = s0.za

    const proj = (x: number, z: number) => ({ s: (x - x0) * ex + (z - z0) * ez, d: -(x - x0) * ez + (z - z0) * ex })
    let ges = 0
    for (const st of staebe) ges += Math.hypot(st.xe - st.xa, st.ze - st.za)
    const tol = 1e-6 * Math.max(1, ges)

    let summe = 0
    const roh: { index: number; sa: number; se: number }[] = []
    for (let i = 0; i < staebe.length; i++) {
        const st = staebe[i]
        const a = proj(st.xa, st.za), e = proj(st.xe, st.ze)
        if (Math.abs(a.d) > tol || Math.abs(e.d) > tol) return { ok: false, fehler: 'nicht_gerade' }
        if (!(Math.abs(e.s - a.s) > tol)) return { ok: false, fehler: 'null_laenge' }
        summe += e.s - a.s
        roh.push({ index: i, sa: a.s, se: e.s })
    }
    if (summe < -tol) {          // Mehrheit läuft entgegen der ersten Stabrichtung: Strang umdrehen
        ex = -ex; ez = -ez
        for (const r of roh) { r.sa = -r.sa; r.se = -r.se }
    }

    roh.sort((p, q) => Math.min(p.sa, p.se) - Math.min(q.sa, q.se))
    const start = Math.min(roh[0].sa, roh[0].se)
    let ende = start
    for (const r of roh) {
        const lo = Math.min(r.sa, r.se), hi = Math.max(r.sa, r.se)
        if (Math.abs(lo - ende) > tol) return { ok: false, fehler: 'luecke' }
        ende = hi
    }
    const glieder: TStrangGlied[] = roh.map((r) => ({
        index: r.index, sa: r.sa - start, se: r.se - start, richtung: r.se > r.sa ? 1 : -1,
    }))
    return { ok: true, L: ende - start, glieder, x0: x0 + start * ex, z0: z0 + start * ez, ex, ez }
}

// Parabel über den Strang: w0a am Anfang, w0e am Ende, Stich f gegenüber der Sehne in der Mitte [mm]
function strang_parabel(L: number, w0a: number, f: number, w0e: number) {
    return (s: number) => {
        const xi = s / L
        return w0a * (1 - xi) + w0e * xi + 4 * f * xi * (1 - xi)
    }
}

// Stück des Strangs für jeden Stab: Ordinaten am Anfang, in der Mitte und am Ende des elastischen Teils, im lokalen
// System des Stabes (Stabvorverformung mit eingabeart = 1). Die starren Enden bleiben gerade, ihre Knoten liegen auf der
// verlängerten Parabel, also wieder auf dem Strang (stabvorverformung_starr in timoshenko_beam.ts).
export function strang_vorverformung(staebe: TStrangStab[], w0a: number, f: number, w0e: number):
    { ok: true; L: number; stuecke: { index: number; w0a: number; w0m: number; w0e: number }[] } | { ok: false; fehler: string } {
    const st = strang_bilden(staebe)
    if (!st.ok) return st
    const w = strang_parabel(st.L, w0a, f, w0e)
    const stuecke = st.glieder.map((g) => {
        const s = staebe[g.index]
        const sa = g.sa + g.richtung * s.aL, se = g.se - g.richtung * s.aR   // elastischer Teil
        const r = g.richtung
        return { index: g.index, w0a: r * w(sa), w0m: r * w((sa + se) / 2), w0e: r * w(se) }
    })
    return { ok: true, L: st.L, stuecke }
}
