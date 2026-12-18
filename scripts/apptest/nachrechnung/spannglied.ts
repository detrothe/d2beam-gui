// Probe Spannglied (src/pages/spannglied.ts): Parabelzug, Übertragungslänge, Lage zum Stab.
//   - Hoch-/Tiefpunkte: Werte in den Punkten, Tangente waagerecht dort, Wendepunkt auf der Sehne, Tangente stetig
//   - ein Hoch-/Tiefpunkt neben einem freien Punkt: Parabel mit dem Scheitel dort; zwei freie Punkte: Gerade
//   - Anteil der Vorspannung über die Übertragungslänge, Grenzen für die Teilung
//   - Stab auf der Geraden (Lauflänge, Richtung, starre Enden), Stab daneben, Prüfung der Eingabe
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/spannglied.ts --platform node --format esm -o $TMPDIR/sg.mjs && node $TMPDIR/sg.mjs
import { kurve_steigung, kurve_wert, spannglied_grenzen, spannglied_im_stab, spannglied_kurve, spannglied_pruefen,
  vorspann_anteil, type TSpannglied } from '../../../src/pages/spannglied';

let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol = 1e-9) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toPrecision(8) + ', soll ' + soll.toPrecision(8))
}
const wahr = (text: string, b: boolean) => { if (!b) fehler++; console.log((b ? 'ok    ' : 'FEHLER') + ' ' + text) }

const g: TSpannglied = {
  name: 'SG', satz: 'P', xa: 0, za: 0, xe: 20, ze: 0, bezug: 'o', lpt_a: 1, lpt_e: 0.5,
  punkte: [{ s: 0, z: 30, waagerecht: false, w: 0.5 }, { s: 4, z: 50, waagerecht: true, w: 0.8 },
  { s: 10, z: 15, waagerecht: true, w: 0.2 }, { s: 16, z: 50, waagerecht: true, w: 0.5 }, { s: 20, z: 30, waagerecht: false, w: 0.5 }],
}
const k = spannglied_kurve(g.punkte)
for (const p of g.punkte) pruefe(`z̄(${p.s})`, kurve_wert(k, p.s), p.z)
for (const s of [4, 10, 16]) pruefe(`Tangente waagerecht bei ${s}`, kurve_steigung(k, s), 0)
// Wendepunkt bei 4 + 0,8 · 6 = 8,8 auf der Sehne zwischen (4, 50) und (10, 15)
pruefe('Wendepunkt 8,8 auf der Sehne', kurve_wert(k, 8.8), 50 + (15 - 50) * 0.8)
for (const s of [8.8, 11.2]) pruefe(`Tangente stetig bei ${s}`, kurve_steigung(k, s - 1e-9), kurve_steigung(k, s + 1e-9), 1e-6)
// 0 … 4: Scheitel bei 4, z = 50 + (30 − 50)(s − 4)²/16
pruefe('Parabel zum Hochpunkt, s = 1', kurve_wert(k, 1), 50 - 20 * 9 / 16)
pruefe('Steigung am freien Anker s = 0', kurve_steigung(k, 0), 2 * 20 / 4)
// zwei freie Punkte: Gerade
const kg = spannglied_kurve([{ s: 0, z: 10, waagerecht: false, w: 0.5 }, { s: 5, z: 20, waagerecht: false, w: 0.5 }])
pruefe('Gerade s = 2', kurve_wert(kg, 2), 14)
// Übertragungslänge
pruefe('Anteil s = 0,5 (l_pt,a = 1)', vorspann_anteil(g, 0.5), 0.5)
pruefe('Anteil s = 10', vorspann_anteil(g, 10), 1)
pruefe('Anteil s = 19,75 (l_pt,e = 0,5)', vorspann_anteil(g, 19.75), 0.5)
const gr = spannglied_grenzen(g)
wahr('Grenzen ' + gr.join(' '), [0, 1, 4, 8.8, 10, 11.2, 16, 19.5, 20].every((s) => gr.some((t) => Math.abs(t - s) < 1e-9)))
// Stab auf der Geraden
const st = spannglied_im_stab(g, 10, 0, 20, 0, 0.5, 0)
wahr('Stab 10 → 20 liegt im Spannglied', st !== null && st.richtung === 1)
if (st) { pruefe('s0 mit starrem Ende 0,5', st.s0, 10.5); pruefe('L_el', st.L_el, 9.5) }
const um = spannglied_im_stab(g, 20, 0, 10, 0, 0, 0)
wahr('Stab 20 → 10: Richtung −1', um !== null && um.richtung === -1)
wahr('Stab neben der Geraden', spannglied_im_stab(g, 0, 1, 10, 1, 0, 0) === null)
wahr('Stab auf der Geraden außerhalb (20 → 25)', spannglied_im_stab(g, 20, 0, 25, 0, 0, 0) === null)
// Prüfung der Eingabe
wahr('Eingabe in Ordnung', spannglied_pruefen(g) === '')
wahr('s nicht steigend', spannglied_pruefen({ ...g, punkte: [g.punkte[1], g.punkte[0]] }) !== '')
wahr('Wendepunkt-Anteil 1', spannglied_pruefen({ ...g, punkte: [{ ...g.punkte[1], w: 1 }, g.punkte[2]] }) !== '')
wahr('Übertragungslängen zu lang', spannglied_pruefen({ ...g, lpt_a: 15, lpt_e: 6 }) !== '')

console.log(fehler === 0 ? 'alle Prüfungen bestanden' : fehler + ' Fehler')
process.exit(fehler === 0 ? 0 : 1)
