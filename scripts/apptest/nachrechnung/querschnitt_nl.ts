// Probe Stufe 4, Kennlinien und Querschnittsiteration (schicht_material.ts, schicht_rechnen.ts): Rechteck 30/60,
// C30/37, As = 10 cm² B500B bei d = 55 cm. Geprüft wird unabhängig:
//   - Kennlinien: σ(−ε_c1) = −f_cm, Tangente = Differenzenquotient, Stahl f_t bei ε_uk
//   - Gleichgewicht: N, M aus ε0, κ mit 20 000 Streifen (Mittelpunktregel) nachgerechnet
//   - unter dem Rissmoment ungerissen, darüber gerissen, Fließen der Bewehrung, über der Tragfähigkeit keine Lösung
//   - Schub im gerissenen Zustand: ∫ τ b dz = V
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/querschnitt_nl.ts --platform node --format esm -o $TMPDIR/q.mjs && node $TMPDIR/q.mjs
import { hauptspannungen, querschnitt_loesen, schichtspannungen, type TSchichtElement } from '../../../src/pages/schicht_rechnen';
import { beton_ec2, material_nichtlinear, stahl_bilinear } from '../../../src/pages/schicht_material';
import type { TBetonKlasse, TStahlSorte } from '../../../src/pages/normen';

// Werte wie im Normkatalog (normen.ts, EN 1992-1-1 Tab. 3.1, DIN 488)
const C30: TBetonKlasse = { name: 'C30/37', fck: 30, fcm: 38, fctm: 2.9, Ecm: 33000, eps_c1: 2.16, eps_cu1: 3.5 }
const B500B: TStahlSorte = { name: 'B500B', fyk: 500, k: 1.08, eps_uk: 50, Es: 200000 }
const sd: TSchichtElement = {
  q: { name: 'R', zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: C30.Ecm, wichte: 0, klasse: C30.name, beton_nl: C30, offset: 30, dz_max: 2, eps_e: 0.01 } as any,   // eps_e ≤ ε_cr: ohne abfallenden Ast (Beton fällt nach dem Reißen aus)
  lagen: [{ lage: { n: null, d: null, As: 10, z: 5, bezug: 'u' } as any, As: 10, Es: 200000, satz: 'u', stahl: B500B }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 30, zref_e: 30, p: 3, int_art: 1, n_int: 5, stab: '1',
}
const mat = material_nichtlinear(sd)
let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol: number) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toFixed(5) + ', soll ' + soll.toFixed(5))
}

// Kennlinien
const Ec = C30.Ecm
pruefe('Beton σ(−ε_c1) = −f_cm', beton_ec2(-C30.eps_c1 / 1000, Ec, C30).s, -C30.fcm, 1e-9)
pruefe('Beton Tangente bei −ε_c1 = 0', beton_ec2(-C30.eps_c1 / 1000, Ec, C30).Et, 0, 1e-6)
for (const e of [-0.0005, -0.0015, -0.003]) {
  const h = 1e-8, fd = (beton_ec2(e + h, Ec, C30).s - beton_ec2(e - h, Ec, C30).s) / (2 * h)
  pruefe('Beton Tangente bei ε = ' + e, beton_ec2(e, Ec, C30).Et / 1000, fd / 1000, 1e-3)
}
pruefe('Beton Zug bis f_ctm linear', beton_ec2(0.999 * C30.fctm / Ec, Ec, C30).s, 0.999 * C30.fctm, 1e-9)
pruefe('Beton gerissen σ = 0', beton_ec2(1.001 * C30.fctm / Ec, Ec, C30).s, 0, 0)
pruefe('Stahl f_t bei ε_uk', stahl_bilinear(B500B.eps_uk / 1000, 200000, B500B).s, B500B.k * B500B.fyk, 1e-9)
pruefe('Stahl Druck −f_yk + …', stahl_bilinear(-0.0025, 200000, B500B).s, -(500 + (540 - 500) * (0.0025 - 0.0025) / 0.0475), 1e-9)

// Gleichgewicht unabhängig nachgerechnet (Mittelpunktregel, Beton netto: an der Lage σs − σc)
function nachrechnen(eps0: number, kappa: number): [number, number] {
  let N = 0, M = 0
  const n = 20000, h = 0.6, b = 0.3
  for (let i = 0; i < n; i++) {
    const z = -0.3 + (i + 0.5) * h / n
    const s = beton_ec2(eps0 + kappa * z, Ec, C30).s
    N += s * b * h / n; M += s * b * h / n * z
  }
  const zs = 0.25, e = eps0 + kappa * zs
  const ds = stahl_bilinear(e, 200000, B500B).s - beton_ec2(e, Ec, C30).s
  N += ds * 10e-4; M += ds * 10e-4 * zs
  return [N * 1000, M * 1000]
}
// Rissmoment ideell (ungerissen, linear): grob über W des Bruttoquerschnitts mit Stahl
const n_ = 200000 / Ec, A = 0.18 + (n_ - 1) * 10e-4, e_s = (n_ - 1) * 10e-4 * 0.25 / A
const I = 0.3 * 0.6 ** 3 / 12 + 0.18 * e_s ** 2 + (n_ - 1) * 10e-4 * (0.25 - e_s) ** 2
const Mcr = C30.fctm * I / (0.3 - e_s) * 1000                  // kNm, Zug unten
console.log('Rissmoment ≈', Mcr.toFixed(2), 'kNm')

for (const [M, art] of [[0.9 * Mcr, 'ungerissen'], [1.05 * Mcr, 'gerissen'], [150, 'gerissen'], [255, 'fliesst']] as [number, string][]) {
  const q = querschnitt_loesen(sd, 3, 0, M, 0, 0, mat)
  const [Nn, Mn] = nachrechnen(q.eps0, q.kappa)
  const sp = schichtspannungen(sd, 3, 0, M, 0, 0, mat)
  console.log(`M = ${M.toFixed(1)}: konvergiert ${q.konvergiert}, Nulllinie z̄ = ${((sp.zustand!.nulllinie! + 0.3) * 100).toFixed(2)} cm, σ oben ${sp.so.toFixed(2)}, σs ${sp.stahl[0].s.toFixed(1)}, Riss ${sp.zustand!.riss_von !== null}`)
  pruefe(`M = ${M.toFixed(1)} konvergiert`, q.konvergiert ? 1 : 0, 1, 0)
  pruefe(`M = ${M.toFixed(1)} N nachgerechnet [kN]`, Nn, 0, 0.05)
  pruefe(`M = ${M.toFixed(1)} M nachgerechnet [kNm]`, Mn, M, 0.02)
  pruefe(`M = ${M.toFixed(1)} ${art}`, art === 'ungerissen' ? (sp.zustand!.riss_von === null ? 1 : 0) : art === 'gerissen' ? (sp.zustand!.riss_von !== null && !sp.stahl[0].fliesst ? 1 : 0) : (sp.stahl[0].fliesst ? 1 : 0), 1, 0)
  // Schub: ∫ τ b dz = V (V = 50 kN, N konstant)
  const nz = 600, zs = Array.from({ length: nz }, (_, k) => -0.3 + (k + 0.5) * 0.6 / nz)
  const V = hauptspannungen(sd, 3, 0, M, 0, 50, zs, 0, 0, mat).reduce((s, h) => s + h.tau * 0.3 * 0.6 / nz, 0) * 1000
  pruefe(`M = ${M.toFixed(1)} ∫ τ b dz = V [kN]`, V, 50, 0.5)
}
const q = querschnitt_loesen(sd, 3, 0, 400, 0, 0, mat)
pruefe('M = 400 über der Tragfähigkeit: keine Lösung', q.konvergiert ? 1 : 0, 0, 0)

console.log(fehler === 0 ? 'ok' : fehler + ' FEHLER'); process.exit(fehler === 0 ? 0 : 1)
