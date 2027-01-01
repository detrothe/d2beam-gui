// Probe zu Stufe K0 (doku/entwurf/schicht_kriechen_entwurf.md): Gedächtnis als Zustandsobjekt, Risszonen als Liste, freie Dehnung
// des Betons an festen Höhen. Geprüft wird unabhängig:
//   - Sichern und Laden (zustand.ts) nimmt die gemerkten Risse mit, mehrfach und ohne dass die Sicherung sich ändert
//   - freie Dehnung gleichmäßig bzw. linear über die Höhe = Temperatur mit α_T des Betons, Stahl ohne Wärmedehnung
//   - beliebige freie Dehnung, auch mit Riss im Inneren und Sprung an einer Fuge: N, M mit 200 000 Streifen nachgerechnet
//   - Tangente mit den wandernden Risskanten = Differenzenquotient
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/schicht_zustand.ts --platform node --format esm -o $TMPDIR/q.mjs && node --import ./scripts/apptest/nachrechnung/browser_ersatz.mjs $TMPDIR/q.mjs
import { feste_hoehen, material_linear, querschnitt_antwort, querschnitt_loesen, type TFreieDehnung, type TSchichtElement } from '../../../src/pages/schicht_rechnen';
import { beton_ec2, material_nichtlinear, neues_gedaechtnis, zone_dazu, type TRissGedaechtnis, type TRisszone } from '../../../src/pages/schicht_material';
import { zustand_kopie, zustand_laden } from '../../../src/pages/zustand';
import type { TBetonKlasse, TStahlSorte } from '../../../src/pages/normen';

const C30: TBetonKlasse = { name: 'C30/37', fck: 30, fcm: 38, fctm: 2.9, Ecm: 33000, eps_c1: 2.16, eps_cu1: 3.5 }
const B500B: TStahlSorte = { name: 'B500B', fyk: 500, k: 1.08, eps_uk: 50, Es: 200000 }
const sd: TSchichtElement = {
  q: { name: 'R', zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: C30.Ecm, wichte: 0, klasse: C30.name, beton_nl: C30, offset: 30, dz_max: 5, eps_e: 0.01 } as any,
  lagen: [{ lage: { n: null, d: null, As: 10, z: 5, bezug: 'u' } as any, As: 10, Es: 200000, satz: 'u', stahl: B500B, alphaT: 0 }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 30, zref_e: 30, p: 3, int_art: 1, n_int: 5, stab: '1',
}
let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol: number) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toFixed(6) + ', soll ' + soll.toFixed(6))
}
const gleich = (text: string, ist: unknown, soll: unknown) => {
  const a = JSON.stringify(ist, (_, v) => v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v)
  const b = JSON.stringify(soll, (_, v) => v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v)
  if (a !== b) fehler++
  console.log((a === b ? 'ok    ' : 'FEHLER') + ' ' + text + ': ' + a + (a === b ? '' : ', soll ' + b))
}

// Liste der Risszonen
let liste: TRisszone[] = []
for (const z of [[30, Infinity], [5, 8], [10, 12], [7, 10]] as TRisszone[]) liste = zone_dazu(liste, z)
gleich('Vereinigung', liste, [[5, 12], [30, Infinity]])
gleich('Vereinigung überdeckt alles', zone_dazu(liste, [-Infinity, 40]), [[-Infinity, Infinity]])

// Element im Kleinen: Gedächtnis als Daten, Kennlinien als Funktionen (wie in schichtenstab.ts)
class TProbe {
  gedaechtnis: TRissGedaechtnis[] = [neues_gedaechtnis()]
  mat_ip = [material_nichtlinear(sd, () => this.gedaechtnis[0])]
  schritt(kappa: number) {
    const m = this.mat_ip[0]
    m.iteration_beginnen!()
    const r = querschnitt_antwort(sd, 3, 0, kappa, 0, 0, m)
    m.bestaetigen!()
    return r.M
  }
  moment(kappa: number) {                       // ohne zu merken
    this.mat_ip[0].iteration_beginnen!()
    return querschnitt_antwort(sd, 3, 0, kappa, 0, 0, this.mat_ip[0], false).M
  }
}
const klein = 0.0002, gross = 0.004
const p = new TProbe()
const M_neu = p.moment(klein)
const sicherung_neu = zustand_kopie(p)
p.schritt(0.0008)
const M_mittel = p.moment(klein)
const sicherung = zustand_kopie(p), stand = JSON.stringify(sicherung.gedaechtnis)
p.schritt(gross)
const M_gerissen = p.moment(klein)
pruefe('drei verschiedene Momente (1 = ja)', M_neu > M_mittel + 1 && M_mittel > M_gerissen + 1 ? 1 : 0, 1, 0)
for (let i = 1; i <= 2; i++) {
  zustand_laden(p, sicherung)
  pruefe(`geladen (${i}. Mal): Moment wie beim Sichern`, p.moment(klein), M_mittel, 0)
  p.schritt(gross)
}
gleich('Sicherung unverändert', JSON.stringify(sicherung.gedaechtnis) === stand, true)
zustand_laden(p, sicherung_neu)
pruefe('ungerissene Sicherung geladen', p.moment(klein), M_neu, 0)
p.schritt(0.0008)
p.mat_ip[0].iteration_beginnen!()
querschnitt_antwort(sd, 3, 0, gross, 0, 0, p.mat_ip[0])
p.mat_ip[0].verwerfen!()
pruefe('Schritt verworfen', p.moment(klein), M_mittel, 0)

// freie Dehnung wie Temperatur
const hoehen = feste_hoehen(sd, 3)
pruefe('feste Höhen: Anzahl 3 · 12', hoehen.zbar.length, 36, 0)
pruefe('feste Höhen: Unterkante', hoehen.zbar[35], 60, 1e-12)
const mat = material_nichtlinear(sd)
const frei_aus = (f: (zb: number) => number): TFreieDehnung => ({ zbar: hoehen.zbar, eps: hoehen.zbar.map(f) })
// Linear gleich bis auf 1e-9 relativ (so weit rückt eps_innen vom Rand eines Stücks nach innen). Nichtlinear teilt die freie Dehnung jede Teilschicht zusätzlich in der Mitte, der Fehler der Simpson-Integration an
// der gekrümmten Druckkennlinie ist darum ein anderer (relativ 1e-8)
for (const [To, Tu] of [[-40, -40], [-40, 10]]) {
  const frei = frei_aus((zb) => 1e-5 * (To + (Tu - To) * zb / 60))
  for (const [name, m, tol] of [['linear', material_linear(sd), 1e-7], ['gerissen', mat, 1e-5]] as [string, typeof mat, number][]) {
    const a = querschnitt_antwort(sd, 3, 1e-4, 0.002, To, Tu, m), b = querschnitt_antwort(sd, 3, 1e-4, 0.002, 0, 0, m, true, { frei })
    pruefe(`T ${To}/${Tu} ${name}: N`, b.N, a.N, tol); pruefe(`T ${To}/${Tu} ${name}: M`, b.M, a.M, tol)
    pruefe(`T ${To}/${Tu} ${name}: EI [MNm²]`, b.EI / 1000, a.EI / 1000, 1e-5)
  }
}

// beliebige freie Dehnung, 200 000 Streifen
const interpoliert = (f: TFreieDehnung, zb: number) => {
  let i = 0
  while (i + 2 < f.zbar.length && !(f.zbar[i + 1] > f.zbar[i] && zb <= f.zbar[i + 1])) i++
  return f.eps[i] + (f.eps[i + 1] - f.eps[i]) * (zb - f.zbar[i]) / (f.zbar[i + 1] - f.zbar[i])
}
const streifen = (e0: number, ka: number, f: TFreieDehnung) => {
  const n = 200000, dz = 0.6 / n
  let N = 0, M = 0
  for (let i = 0; i < n; i++) {
    const z = -0.3 + (i + 0.5) * dz
    const s = beton_ec2(e0 + ka * z - interpoliert(f, 30 + z * 100), C30.Ecm, C30).s
    N += s * 0.3 * dz * 1000; M += s * 0.3 * dz * z * 1000
  }
  const es = e0 + ka * 0.25, ec = es - interpoliert(f, 55)
  const ss = 200000 * es, sc = beton_ec2(ec, C30.Ecm, C30).s             // hier elastisch und ohne Ø
  N += (ss - sc) * 1e-3 * 1000; M += (ss - sc) * 1e-3 * 0.25 * 1000
  return { N, M }
}
const faelle: [string, number, number, (zb: number) => number][] = [
  ['Riss im Inneren', -1e-4, 0, (zb) => -3e-4 * Math.sin(Math.PI * zb / 60)],
  ['Biegung und Parabel', -2e-4, 0.0015, (zb) => -4e-4 * (zb / 60 - 0.6) ** 2],
]
for (const [name, e0, ka, f] of faelle) {
  const frei = frei_aus(f)
  const r = querschnitt_antwort(sd, 3, e0, ka, 0, 0, mat, true, { frei }), s = streifen(e0, ka, frei)
  pruefe(name + ': N', r.N, s.N, 2e-3 * 2); pruefe(name + ': M', r.M, s.M, 2e-3)
  const ged = neues_gedaechtnis(), mg = material_nichtlinear(sd, () => ged)
  const ant = (a: number, b: number) => querschnitt_antwort(sd, 3, a, b, 0, 0, mg, false, { frei })
  const h = 1e-9
  const roh = ant(e0, ka).roh
  pruefe(name + ': EA mit Risskanten [MN]', roh.EA / 1000, (ant(e0 + h, ka).N - ant(e0 - h, ka).N) / (2 * h) / 1000, 1)
  pruefe(name + ': EI mit Risskanten [MNm²]', roh.EI / 1000, (ant(e0, ka + h).M - ant(e0, ka - h).M) / (2 * h) / 1000, 0.1)
  querschnitt_antwort(sd, 3, e0, ka, 0, 0, mg, true, { frei })
  console.log('       gemerkt: ' + ged.vers.zonen.map(([a, b]) => `${a.toFixed(2)} bis ${b.toFixed(2)}`).join('; '))
}
// Fuge bei 20 cm: junger Beton oben
const fuge: TFreieDehnung = { zbar: hoehen.zbar, eps: hoehen.zbar.map((zb, i) => zb < 20 - 1e-9 || (Math.abs(zb - 20) < 1e-9 && i % 3 === 2) ? -3e-4 : -1e-4) }
const rf = querschnitt_antwort(sd, 3, -1.5e-4, 0.0005, 0, 0, mat, true, { frei: fuge }), sf = streifen(-1.5e-4, 0.0005, fuge)
pruefe('Fuge: N', rf.N, sf.N, 4e-3); pruefe('Fuge: M', rf.M, sf.M, 2e-3)
// Gleichgewicht finden
const q = querschnitt_loesen(sd, 3, 0, 30, 0, 0, mat, { frei: frei_aus(() => -3e-4) })
const rq = querschnitt_antwort(sd, 3, q.eps0, q.kappa, 0, 0, mat, false, { frei: frei_aus(() => -3e-4) })
pruefe('Gleichgewicht mit Schwinden: N', rq.N, 0, 1e-6); pruefe('Gleichgewicht mit Schwinden: M', rq.M, 30, 1e-6)
console.log(fehler === 0 ? 'alle Prüfungen ok' : fehler + ' FEHLER')
