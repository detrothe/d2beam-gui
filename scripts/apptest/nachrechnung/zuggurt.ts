// Probe Zuggurtmodell (schicht_material.ts, Entwurf „Ausblick: Verbund“ V1): Rechteck 30/60, C30/37, 4 Ø 20 B500B
// bei d = 55 cm, λ = 2/3. Geprüft wird unabhängig:
//   - A_c,eff, ρ_eff und s_r von Hand (h_c,eff = 2,5 (h − d) = 12,5 cm)
//   - ε_sm(σ_sr) gegen die Stahldehnung, die längs des halben Rissabstands mit dem Verbundgesetz Schritt für Schritt
//     aufgebaut und gemittelt wird (elastisch, teilweise und ganz fließend)
//   - Umkehrung σ_sr(ε_sm) und Tangente
//   - Querschnitt M = 150 kNm: Gleichgewicht mit 20 000 Streifen nachgerechnet, steifer als blanker Stahl (κ kleiner),
//     Rissbreite w = s_r (ε_sm − ε_cm) von Hand, ∫ τ b dz = V
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/zuggurt.ts --platform node --format esm -o $TMPDIR/z.mjs && node $TMPDIR/z.mjs
import { hauptspannungen, querschnitt_loesen, schichtspannungen, type TSchichtElement } from '../../../src/pages/schicht_rechnen';
import { beton_ec2, material_nichtlinear, stahl_bilinear, stahl_zuggurt, zuggurt_eps_m, zuggurte } from '../../../src/pages/schicht_material';
import type { TBetonKlasse, TStahlSorte } from '../../../src/pages/normen';

const C30: TBetonKlasse = { name: 'C30/37', fck: 30, fcm: 38, fctm: 2.9, Ecm: 33000, eps_c1: 2.16, eps_cu1: 3.5 }
const B500B: TStahlSorte = { name: 'B500B', fyk: 500, k: 1.08, eps_uk: 50, Es: 200000 }
const As = 4 * Math.PI * 20 * 20 / 400
const sd_mit = (d: number | null): TSchichtElement => ({
  q: { name: 'R', zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: C30.Ecm, wichte: 0, klasse: C30.name, beton_nl: C30, offset: 30, dz_max: 2, eps_e: 0.01 } as any,   // eps_e ≤ ε_cr: ohne abfallenden Ast (Beton fällt nach dem Reißen aus)
  lagen: [{ lage: { n: 4, d, As, z: 5, bezug: 'u' } as any, As, Es: 200000, satz: 'u', stahl: B500B }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 30, zref_e: 30, p: 3, int_art: 1, n_int: 5, stab: '1',
})
const sd = sd_mit(20), sd_blank = sd_mit(null)
let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol: number) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toPrecision(7) + ', soll ' + soll.toPrecision(7))
}

// Zuggurt von Hand
const p = zuggurte(sd).get(sd.lagen[0])!
const rho = As / (30 * 12.5), sr = 2 / 3 * 20 * (1 - rho) / (4 * rho)
pruefe('h_c,eff [cm]', p.hc_eff, 12.5, 1e-12)
pruefe('A_c,eff [cm²]', p.Ac_eff, 375, 1e-9)
pruefe('ρ_eff', p.rho, rho, 1e-15)
pruefe('s_r [mm]', p.sr, sr, 1e-9)

// ε_sm: Stahlspannung längs x ∈ [0, s_r/2] mit dσ/dx = −4 τ_b/Ø (τ_b1 = f_ctm wo σ > f_y, sonst τ_b0 = 2 f_ctm),
// Dehnung bilinear, gemittelt mit 200 000 Schritten
function eps_m_schritte(s0: number): number {
  const n = 200000, a = sr / 2, dx = a / n
  let s = s0, sum = 0
  const ey = 500 / 200000, Esh = (540 - 500) / (0.05 - ey)
  for (let i = 0; i < n; i++) {
    const tb = s > 500 ? 2.9 : 5.8
    const sm = s - 2 * tb / 20 * dx                 // Mittelpunktregel
    sum += (sm <= 500 ? sm / 200000 : ey + (sm - 500) / Esh) * dx
    s -= 4 * tb / 20 * dx
  }
  return sum / a
}
for (const s0 of [200, 450, 505, 520, 539]) {
  pruefe(`ε_sm(σ_sr = ${s0}) [‰]`, zuggurt_eps_m(s0, p) * 1000, eps_m_schritte(s0) * 1000, 2e-5)
  const r = stahl_zuggurt(zuggurt_eps_m(s0, p), p)
  pruefe(`σ_sr(ε_sm(${s0}))`, r.s, s0, 1e-6)
  const h = 1e-9, fd = (stahl_zuggurt(zuggurt_eps_m(s0, p) + h, p).s - stahl_zuggurt(zuggurt_eps_m(s0, p) - h, p).s) / (2 * h)
  pruefe(`Tangente bei σ_sr = ${s0} [GPa]`, r.Et / 1000, fd / 1000, 2e-3 * Math.max(1, fd / 1000))
}

// Querschnitt
const mat = material_nichtlinear(sd), mat_b = material_nichtlinear(sd_blank)
function nachrechnen(eps0: number, kappa: number): [number, number] {
  let N = 0, M = 0
  const n = 20000
  for (let i = 0; i < n; i++) {
    const z = -0.3 + (i + 0.5) * 0.6 / n
    const s = beton_ec2(eps0 + kappa * z, C30.Ecm, C30).s
    N += s * 0.3 * 0.6 / n; M += s * 0.3 * 0.6 / n * z
  }
  const e = eps0 + kappa * 0.25
  const ss = e > 2.9 / 33000 ? stahl_zuggurt(e, p).s : stahl_bilinear(e, 200000, B500B).s
  const ds = ss - beton_ec2(e, C30.Ecm, C30).s
  N += ds * As / 1e4; M += ds * As / 1e4 * 0.25
  return [N * 1000, M * 1000]
}
for (const M of [150, 300]) {
  const q = querschnitt_loesen(sd, 3, 0, M, 0, 0, mat), qb = querschnitt_loesen(sd_blank, 3, 0, M, 0, 0, mat_b)
  const [Nn, Mn] = nachrechnen(q.eps0, q.kappa)
  const sp = schichtspannungen(sd, 3, 0, M, 0, 0, mat), l = sp.stahl[0]
  const esm = q.eps0 + q.kappa * 0.25
  const ecm = 4 * 5.8 / 20 * sr / 4 * rho / ((1 - rho) * 33000)
  console.log(`M = ${M}: κ = ${(q.kappa * 1000).toFixed(4)} ‰/m (blank ${(qb.kappa * 1000).toFixed(4)}), σ_sr = ${l.s.toFixed(1)}, ε_sm = ${(esm * 1000).toFixed(4)} ‰, w = ${l.w!.toFixed(3)} mm, s_r = ${l.sr!.toFixed(1)} mm, fließt ${!!l.fliesst}`)
  pruefe(`M = ${M} konvergiert`, q.konvergiert ? 1 : 0, 1, 0)
  pruefe(`M = ${M} N nachgerechnet [kN]`, Nn, 0, 0.05)
  pruefe(`M = ${M} M nachgerechnet [kNm]`, Mn, M, 0.03)
  pruefe(`M = ${M} steifer als blanker Stahl`, q.kappa < qb.kappa ? 1 : 0, 1, 0)
  pruefe(`M = ${M} w = s_r (ε_sm − ε_cm) [mm]`, l.w!, sr * (esm - ecm), 1e-9)
  const nz = 600, zs = Array.from({ length: nz }, (_, k) => -0.3 + (k + 0.5) * 0.6 / nz)
  const V = hauptspannungen(sd, 3, 0, M, 0, 50, zs, 0, 0, mat).reduce((s, h) => s + h.tau * 0.3 * 0.6 / nz, 0) * 1000
  pruefe(`M = ${M} ∫ τ b dz = V [kN]`, V, 50, 0.5)
}
console.log(fehler === 0 ? 'ok' : fehler + ' FEHLER'); process.exit(fehler === 0 ? 0 : 1)
