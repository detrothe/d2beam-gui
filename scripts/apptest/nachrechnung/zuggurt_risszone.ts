// Probe Zuggurt mit gerissener Fläche (schicht_material.ts: A_c,wirk = A_c,eff ∩ Rissfläche): Plattenbalken
// b_f = 150, h_f = 20, Steg 30, h = 60 cm, C30/37, 8 Ø 12 oben bei z̄ = 5 cm, Bezugsachse Oberkante, λ = 1.
// N = −200 kN, M = −260 kNm: Riss nur in der Platte, flacher als h_c,eff = 12,5 cm. Geprüft wird unabhängig:
//   - A_c,wirk = b_f · Risstiefe (Risskante aus ε = f_ctm/E_cm), ρ und s_r daraus
//   - größte Betonkraft zwischen den Rissen λ f_ctm (A_c,wirk − A_s) ≤ f_ctm · A_riss
//     (mit A_c,eff ungekürzt wäre sie größer: das war der Fehler)
//   - Gleichgewicht mit 20 000 Streifen nachgerechnet
//   - λ aus der Datei auf 0,5 … 1 begrenzt
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/zuggurt_risszone.ts --platform node --format esm -o $TMPDIR/r.mjs && node $TMPDIR/r.mjs
import { querschnitt_loesen, schichtspannungen, type TSchichtElement } from '../../../src/pages/schicht_rechnen';
import { beton_ec2, material_nichtlinear, stahl_zuggurt, zuggurte } from '../../../src/pages/schicht_material';
import type { TBetonKlasse, TStahlSorte } from '../../../src/pages/normen';

const C30: TBetonKlasse = { name: 'C30/37', fck: 30, fcm: 38, fctm: 2.9, Ecm: 33000, eps_c1: 2.16, eps_cu1: 3.5 }
const B500B: TStahlSorte = { name: 'B500B', fyk: 500, k: 1.08, eps_uk: 50, Es: 200000 }
const As = 8 * Math.PI * 1.2 * 1.2 / 4
const sd_mit = (lambda: number): TSchichtElement => ({
  q: { name: 'T', zeilen: [{ b: 150, z: 0 }, { b: 150, z: 20 }, { b: 30, z: 20 }, { b: 30, z: 60 }], Ecm: 33000, wichte: 0,
       klasse: 'C30/37', beton_nl: C30, offset: 0, dz_max: 1, lambda_sr: lambda } as any,
  lagen: [{ lage: { n: 8, d: 12, As, z: 5, bezug: 'o' } as any, As, Es: 200000, satz: 'o', stahl: B500B }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 0, zref_e: 0, p: 3, int_art: 1, n_int: 5, stab: '1',
})
let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol: number) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toPrecision(7) + ', soll ' + soll.toPrecision(7))
}
const N = -200, M = -260, fct = 2.9, ecr = fct / 33000
const sd = sd_mit(1), mat = material_nichtlinear(sd)
const q = querschnitt_loesen(sd, 3, N, M, 0, 0, mat)
const sp = schichtspannungen(sd, 3, N, M, 0, 0, mat), l = sp.stahl[0]
pruefe('konvergiert', q.konvergiert ? 1 : 0, 1, 0)
// Risskante: ε(z) = ε0 + κ z (z ab Oberkante, Bezugsachse oben) = ε_cr
const zc = (ecr - q.eps0) / q.kappa * 100                          // cm
console.log(`Risstiefe ${zc.toFixed(2)} cm (h_c,eff = 12,5 cm), σ_sr = ${l.s.toFixed(1)} N/mm², s_r = ${l.sr!.toFixed(1)} mm, w = ${l.w!.toFixed(3)} mm`)
pruefe('Riss flacher als h_c,eff', zc > 5 && zc < 12.5 ? 1 : 0, 1, 0)
const Ariss = 150 * zc, rho = As / Ariss, sr = 1 * 12 * (1 - rho) / (4 * rho)
pruefe('A_c,wirk = b_f · Risstiefe [cm²]', l.Ac!, Ariss, 1e-6)
pruefe('s_r mit ρ = A_s / A_c,wirk [mm]', l.sr!, sr, 1e-6)
const F_ts = (A: number) => 1 * fct * (A - As) / 10                // kN, größte Betonkraft zwischen den Rissen
console.log(`größte Betonkraft zwischen den Rissen ${F_ts(l.Ac!).toFixed(1)} kN, f_ctm A_riss = ${(fct * Ariss / 10).toFixed(1)} kN, ungekürzt wäre sie ${F_ts(1875).toFixed(1)} kN`)
pruefe('λ f_ctm (A_c,wirk − A_s) ≤ f_ctm A_riss', F_ts(l.Ac!) <= fct * Ariss / 10 + 1e-9 ? 1 : 0, 1, 0)
pruefe('ungekürzt mit A_c,eff wäre die Grenze überschritten', F_ts(1875) > fct * Ariss / 10 ? 1 : 0, 1, 0)
// Gleichgewicht nachgerechnet
let Nn = 0, Mn = 0
const n = 20000
for (let i = 0; i < n; i++) {
  const z = (i + 0.5) * 0.6 / n, b = z < 0.2 ? 1.5 : 0.3
  const s = beton_ec2(q.eps0 + q.kappa * z, 33000, C30).s
  Nn += s * b * 0.6 / n; Mn += s * b * 0.6 / n * z
}
const e = q.eps0 + q.kappa * 0.05
const p = { d: 12, rho, sr, tb0: 2 * fct, tb1: fct, Es: 200000, st: B500B, Ec: 33000, Ac_eff: Ariss, hc_eff: 12.5 }
const ds = stahl_zuggurt(e, p).s - beton_ec2(e, 33000, C30).s
Nn += ds * As / 1e4; Mn += ds * As / 1e4 * 0.05
pruefe('N nachgerechnet [kN]', Nn * 1000, N, 0.1)
pruefe('M nachgerechnet [kNm]', Mn * 1000, M, 0.05)
// λ begrenzt
// (am Zuggurt geprüft: der Querschnitt selbst hat nahe am Reißen mehrere Gleichgewichtslagen, Riss in der Platte oder
// durch die Platte, und ohne Gedächtnis hängt es vom Startwert ab, welche Newton findet)
const s1 = sd_mit(1), s15 = sd_mit(1.5), s03 = sd_mit(0.3)
pruefe('λ = 1,5 wie λ = 1: s_r', zuggurte(s15).get(s15.lagen[0])!.sr, zuggurte(s1).get(s1.lagen[0])!.sr, 1e-12)
pruefe('λ = 0,3 wie λ = 0,5: s_r', zuggurte(s03).get(s03.lagen[0])!.sr, zuggurte(s1).get(s1.lagen[0])!.sr / 2, 1e-12)
console.log(fehler === 0 ? 'ok' : fehler + ' FEHLER'); process.exit(fehler === 0 ? 0 : 1)
