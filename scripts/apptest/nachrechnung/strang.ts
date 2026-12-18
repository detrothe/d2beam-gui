// Probe Strang (src/pages/strang.ts): Stäbe auf einer Geraden ordnen und die Parabel einer Stabvorverformung auf die
// Stäbe verteilen.
//   - Stück je Stab = Parabel über den Strang an Anfang, Mitte, Ende des elastischen Teils (lokal, mit Richtung)
//   - umgekehrt gezeichneter Stab: Anfang/Ende getauscht, Vorzeichen umgekehrt
//   - starre Enden: Ordinaten am elastischen Teil
//   - schräger Strang, Mehrheit der Richtungen, Fehler (nicht gerade, Lücke, Überlappung)
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/strang.ts --platform node --format esm -o $TMPDIR/s.mjs && node $TMPDIR/s.mjs
import { strang_bilden, strang_vorverformung, type TStrangStab } from '../../../src/pages/strang';

let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol = 1e-9) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toPrecision(8) + ', soll ' + soll.toPrecision(8))
}
const wahr = (text: string, b: boolean) => { if (!b) fehler++; console.log((b ? 'ok    ' : 'FEHLER') + ' ' + text) }

const stab = (xa: number, za: number, xe: number, ze: number, aL = 0, aR = 0): TStrangStab => ({ xa, za, xe, ze, aL, aR })
const parabel = (L: number, a: number, f: number, e: number) => (s: number) => a * (1 - s / L) + e * s / L + 4 * f * (s / L) * (1 - s / L)

// 1) waagerecht, 1,5 + 2,0 + 1,5 m, mittlerer Stab umgekehrt, Liste nicht geordnet
{
  const geo = [stab(3.5, 0, 5, 0), stab(3.5, 0, 1.5, 0), stab(0, 0, 1.5, 0)]
  const r = strang_vorverformung(geo, 0, 20, 0)
  wahr('1: Strang gebildet', r.ok)
  if (r.ok) {
    pruefe('1: L', r.L, 5)
    const w = parabel(5, 0, 20, 0)
    const st = new Map(r.stuecke.map((s) => [s.index, s]))
    const s0 = st.get(2)!, s1 = st.get(1)!, s2 = st.get(0)!
    pruefe('1: Stab 0–1,5 w0a', s0.w0a, w(0)); pruefe('1: Stab 0–1,5 w0m', s0.w0m, w(0.75)); pruefe('1: Stab 0–1,5 w0e', s0.w0e, w(1.5))
    pruefe('1: umgekehrt w0a (bei s = 3,5)', s1.w0a, -w(3.5)); pruefe('1: umgekehrt w0m', s1.w0m, -w(2.5)); pruefe('1: umgekehrt w0e (bei s = 1,5)', s1.w0e, -w(1.5))
    pruefe('1: Stab 3,5–5 w0e', s2.w0e, w(5))
    // Stich des Stücks gegenüber seiner Sehne = f · (ℓ/L)²
    pruefe('1: Stich Stück 2 m', s1.w0m - (s1.w0a + s1.w0e) / 2, -20 * (2 / 5) ** 2)
  }
}

// 2) Mehrheit läuft andersherum: Strangrichtung dreht sich, Anfang am rechten Ende
{
  const geo = [stab(0, 0, 1, 0), stab(3, 0, 1, 0), stab(5, 0, 3, 0)]
  const st = strang_bilden(geo)
  wahr('2: Strang gebildet', st.ok)
  if (st.ok) {
    pruefe('2: ex', st.ex, -1); pruefe('2: Anfang x', st.x0, 5)
    const r = strang_vorverformung(geo, 10, 0, 0)
    if (r.ok) {
      const s = new Map(r.stuecke.map((p) => [p.index, p]))
      pruefe('2: Anfang w0a = 10 am Stab 5→3', s.get(2)!.w0a, 10)
      pruefe('2: Stab 0→1 (entgegen) w0a bei s = 5', s.get(0)!.w0a, -0)
      pruefe('2: Stab 0→1 (entgegen) w0e bei s = 4', s.get(0)!.w0e, -2)
    }
  }
}

// 3) starre Enden: Ordinaten am elastischen Teil
{
  const geo = [stab(0, 0, 2, 0, 0.5, 0), stab(2, 0, 4, 0, 0, 0.4)]
  const r = strang_vorverformung(geo, 0, 16, 0)
  if (r.ok) {
    const w = parabel(4, 0, 16, 0)
    const s = new Map(r.stuecke.map((p) => [p.index, p]))
    pruefe('3: starrer Anfang w0a bei s = 0,5', s.get(0)!.w0a, w(0.5)); pruefe('3: w0m bei s = 1,25', s.get(0)!.w0m, w(1.25))
    pruefe('3: starres Ende w0e bei s = 3,6', s.get(1)!.w0e, w(3.6)); pruefe('3: w0m bei s = 2,8', s.get(1)!.w0m, w(2.8))
  } else wahr('3: Strang gebildet', false)
}

// 4) schräg (3-4-5), zwei Stäbe
{
  const geo = [stab(0, 0, 3, 4), stab(3, 4, 6, 8)]
  const r = strang_vorverformung(geo, 0, 10, 0)
  wahr('4: schräg gebildet', r.ok)
  if (r.ok) { pruefe('4: L', r.L, 10); pruefe('4: Mitte = Stich', r.stuecke[0].w0e, 10) }
}

// 5) Fehler
{
  const a = strang_bilden([stab(0, 0, 1, 0), stab(1, 0, 2, 0.01)])
  wahr('5: nicht gerade erkannt', !a.ok && a.fehler === 'nicht_gerade')
  const b = strang_bilden([stab(0, 0, 1, 0), stab(1.5, 0, 2, 0)])
  wahr('5: Lücke erkannt', !b.ok && b.fehler === 'luecke')
  const c = strang_bilden([stab(0, 0, 2, 0), stab(1, 0, 3, 0)])
  wahr('5: Überlappung erkannt', !c.ok && c.fehler === 'luecke')
  const d = strang_bilden([])
  wahr('5: leer erkannt', !d.ok && d.fehler === 'leer')
}

console.log(fehler === 0 ? '\nalle Prüfungen bestanden' : `\n${fehler} Fehler`)
if (fehler) process.exit(1)
