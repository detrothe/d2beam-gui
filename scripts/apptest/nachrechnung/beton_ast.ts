// Probe abfallender Ast des Betons auf Zug (schicht_material.ts, Beton ohne Zuggurt, keine Lage mit Ø):
//   - σ = a/ε² + b ε + c: σ(ε_cr) = f_ctm, σ(ε_e) = 0, dσ/dε(ε_cr) = −E_cm, monoton fallend, Tangente = Differenzenquotient
//   - mit Ø in einer Lage kein Ast (Beton fällt wie bisher aus)
//   - M-κ-Linie des Rechtecks 30/60 mit 10 cm² ohne Ø: stetig über das Rissmoment, mit Ø springt sie
//   - Gedächtnis: Entlastung auf der Sekante zum Ursprung, Wiederbelastung zurück auf den Ast
// Aufruf aus dem Repo:
//   node_modules/.bin/rolldown scripts/apptest/nachrechnung/beton_ast.ts --platform node --format esm -o $TMPDIR/a.mjs && node $TMPDIR/a.mjs
import { querschnitt_antwort, querschnitt_loesen, schichtspannungen, type TSchichtElement } from '../../../src/pages/schicht_rechnen';
import { abfallender_ast, ast_fuer, beton_ec2, material_nichtlinear, neues_gedaechtnis } from '../../../src/pages/schicht_material';
import type { TBetonKlasse, TStahlSorte } from '../../../src/pages/normen';

const C30: TBetonKlasse = { name: 'C30/37', fck: 30, fcm: 38, fctm: 2.9, Ecm: 33000, eps_c1: 2.16, eps_cu1: 3.5 }
const B500B: TStahlSorte = { name: 'B500B', fyk: 500, k: 1.08, eps_uk: 50, Es: 200000 }
const element = (d: number | null, eps_e?: number): TSchichtElement => ({
  q: { name: 'R', zeilen: [{ b: 30, z: 0 }, { b: 30, z: 60 }], Ecm: C30.Ecm, wichte: 0, klasse: C30.name, beton_nl: C30, offset: 30, dz_max: 2, eps_e } as any,
  lagen: [{ lage: { n: null, d, As: 10, z: 5, bezug: 'u' } as any, As: 10, Es: 200000, satz: 'u', stahl: B500B }],
  L: 6, xa: 0, xe: 6, umgekehrt: false, zref_a: 30, zref_e: 30, p: 3, int_art: 1, n_int: 5, stab: '1',
} as any)
let fehler = 0
const pruefe = (text: string, ist: number, soll: number, tol: number) => {
  const ok = Math.abs(ist - soll) <= tol
  if (!ok) fehler++
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + text + ': ist ' + ist.toPrecision(6) + ', soll ' + soll.toPrecision(6))
}

// Kennlinie
const Ec = C30.Ecm, er = C30.fctm / Ec
for (const ee of [1.5 * er, 2 * er, 5 * er, 1e-3, 3e-3]) {
  const p = abfallender_ast(C30.fctm, Ec, ee)!
  const s = (e: number) => beton_ec2(e, Ec, C30, p)
  console.log('ε_e/ε_cr = ' + (ee / er).toFixed(2))
  pruefe('  σ(ε_cr + 0) = f_ctm', s(er * (1 + 1e-12)).s, C30.fctm, 1e-6)
  pruefe('  σ(ε_e − 0) = 0', s(ee * (1 - 1e-12)).s, 0, 1e-6)
  pruefe('  Steigung bei ε_cr = −E_cm', s(er * (1 + 1e-9)).Et / Ec, -1, 1e-5)
  let mono = true, tang = 0
  for (let i = 1; i < 200; i++) {
    const e = er + (ee - er) * i / 200, h = 1e-10
    if (s(e).s > s(e - (ee - er) / 200).s + 1e-12) mono = false
    tang = Math.max(tang, Math.abs((s(e + h).s - s(e - h).s) / (2 * h) - s(e).Et) / Ec)
  }
  pruefe('  monoton fallend', mono ? 0 : 1, 0, 0)
  pruefe('  Tangente = Differenzenquotient (/E_cm)', tang, 0, 1e-4)
  pruefe('  nach ε_e σ = 0', s(ee * 1.01).s, 0, 0)
}

// Geltung
pruefe('ohne Ø: Ast', ast_fuer(element(null)) ? 1 : 0, 1, 0)
pruefe('mit Ø: kein Ast', ast_fuer(element(16)) ? 1 : 0, 0, 0)
pruefe('ε_e ≤ ε_cr: kein Ast', ast_fuer(element(null, 0.05)) ? 1 : 0, 0, 0)

// M-κ-Linie über das Rissmoment (N = 0): ohne Ø stetig, Gleichgewicht gefunden
const sdA = element(null), matA = material_nichtlinear(sdA)
let alle = true, kmax_sprung = 0, kalt = 0
for (let M = 20; M <= 120; M += 2) {
  const q = querschnitt_loesen(sdA, 3, 0, M, 0, 0, matA)
  if (!q.konvergiert) alle = false
  if (M > 20) kmax_sprung = Math.max(kmax_sprung, q.kappa - kalt)
  kalt = q.kappa
}
pruefe('ohne Ø: Gleichgewicht für M = 20 … 120 kNm', alle ? 1 : 0, 1, 0)
console.log('      größter κ-Zuwachs je 2 kNm: ' + (kmax_sprung * 1000).toFixed(4) + ' 1/km')
const sp = schichtspannungen(sdA, 3, 0, 80, 0, 0, matA)
console.log('      M = 80 kNm: σ unten ' + sp.su.toFixed(3) + ' N/mm², Stahl ' + sp.stahl[0].s.toFixed(1) + ' N/mm²')

// Gedächtnis: Belasten bis κ1, entlasten, wieder belasten
const ged = neues_gedaechtnis(), matG = material_nichtlinear(sdA, () => ged)
const antwort = (k: number) => { matG.iteration_beginnen?.(); const r = querschnitt_antwort(sdA, 3, 0, k, 0, 0, matG); return r }
const k1 = 1.2e-3
const r1 = antwort(k1); matG.bestaetigen?.()
const zu = 30 / 100, e_u1 = k1 * zu                                     // Dehnung am unteren Rand bei ε0 = 0
const s_u1 = beton_ec2(e_u1, Ec, C30, ast_fuer(sdA)).s
const r2 = antwort(k1 / 2); matG.bestaetigen?.()
pruefe('Entlastung: σ unten auf der Sekante', matG.beton(e_u1 / 2, 60).s, s_u1 / 2, 1e-9)
const r3 = antwort(k1); matG.bestaetigen?.()
pruefe('Wiederbelastung bis κ1: gleiches M', r3.M, r1.M, 1e-9)
console.log('      M(κ1) = ' + r1.M.toFixed(3) + ', M(κ1/2) = ' + r2.M.toFixed(3) + ' kNm')
const ohne = antwort(k1 / 2)
pruefe('Tangente nach Entlastung positiv', ohne.EI, Math.abs(ohne.EI), 0)

console.log(fehler === 0 ? 'alles ok' : fehler + ' Fehler')
