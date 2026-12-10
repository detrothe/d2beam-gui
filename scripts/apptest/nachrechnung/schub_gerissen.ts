// Probe Schubfluss im gerissenen Querschnitt (Entwurf Schichtenstab, „τ im gerissenen Zustand“): Rechteck 30/60,
// As = 10 cm² bei 55 cm, Beton ohne Zugfestigkeit (Materialschnittstelle), M = 100 kNm, V = 50 kN.
// Soll: Nulllinie wie Zustand II, τ zwischen Nulllinie und Bewehrung konstant = V/(b z) (Mörsch), θ1 = 45°.
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/schub_gerissen.ts --platform node --format esm -o $TMPDIR/s.mjs && node $TMPDIR/s.mjs
import { hauptspannungen, querschnitt_loesen, type TSchichtElement, type TSchichtMaterial } from '../../../src/pages/schicht_rechnen';
const sd: TSchichtElement = {
  q: { name: 'R', zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: 30000, wichte: 0, klasse: '', offset: 0, dz_max: 0.5 } as any,
  lagen: [{ lage: { n: null, d: null, As: 10, z: 5, bezug: 'u' } as any, As: 10, Es: 200000, satz: 'u' }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 0, zref_e: 0, p: 3, int_art: 1, n_int: 5, stab: '1',
}
const gerissen: TSchichtMaterial = {
  beton: (e) => e < 0 ? { s: 30000 * e, Et: 30000 } : { s: 0, Et: 0 },
  stahl: (e, l) => ({ s: l.Es * e, Et: l.Es }),
  knicke: [0], nichtlinear: true,
}
const q = querschnitt_loesen(sd, 3, 0, 100, 0, 0, gerissen)
const xNL = -q.eps0 / q.kappa
// Zustand II: n = 200000/30000, x aus b x²/2 = n As (d - x)
const n = 200000 / 30000, b = 0.30, d = 0.55, As = 10e-4
const x2 = (-n * As + Math.sqrt((n * As) ** 2 + 2 * b * n * As * d)) / b
const z = d - x2 / 3
console.log('Nulllinie numerisch', xNL.toFixed(5), 'Zustand II', x2.toFixed(5))
const zs = [0.05, x2 / 2, x2, 0.4, 0.5, 0.54, 0.56]
for (const h of hauptspannungen(sd, 3, 0, 100, 0, 50, zs, 0, 0, gerissen))
  console.log('z̄', (h.zbar).toFixed(1), 'σx', h.sx.toFixed(3), 'τ', h.tau.toFixed(4), 'θ1', (h.theta * 180 / Math.PI).toFixed(1))
console.log('Mörsch V/(b z) =', (50 / (b * z) / 1000).toFixed(4))
const ok = Math.abs(xNL - x2) < 1e-3 && hauptspannungen(sd, 3, 0, 100, 0, 50, [0.4], 0, 0, gerissen).every((h) => Math.abs(h.tau - 50 / (b * z) / 1000) < 1e-3)
console.log(ok ? 'ok' : 'FEHLER'); process.exit(ok ? 0 : 1)
