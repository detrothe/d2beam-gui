// T85: Zählung der negativen Pivots (src/pages/eigen_kontrolle.ts) gegen bekannte Spektren, ohne App:
//   node --experimental-strip-types nachrechnung/t85_sturm.ts
// @ts-ignore
import { anzahl_eigenwerte_unter } from '../../../src/pages/eigen_kontrolle.ts';
let s = 7; const zuf = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
let fehler = 0, faelle = 0;
for (let v = 0; v < 400; v++) {
  const n = 2 + Math.floor((zuf() + 0.5) * 25);
  // K = L Lᵀ, M = L diag(mu) Lᵀ: Eigenwerte λ = 1/mu, auch mehrfach, 0 und negativ; Zeilen verschieden skaliert
  const L = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j < i ? zuf() : j === i ? 1 : 0) * (i % 3 === 0 ? 1000 : 1)));
  const mu = Array.from({ length: n }, () => { const z = Math.floor((zuf() + 0.5) * 6); return z === 0 ? 0 : z === 1 ? -2 : z === 2 ? 1 : z === 3 ? 0.5 : (zuf() + 0.5) * 3 + 0.01; });
  const prod = (d: number[]) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => { let x = 0; for (let k = 0; k < n; k++) x += L[i][k] * d[k] * L[j][k]; return x; }));
  const K = prod(mu.map(() => 1)), M = prod(mu);
  for (const sigma of [0.3, 0.99999, 1.00001, 1.99, 2.01, 7, 50]) {
    const soll = mu.filter(m => m > 0 && 1 / m < sigma).length; faelle++;
    if (anzahl_eigenwerte_unter(K, M, sigma, n) !== soll) fehler++;
  }
}
console.log('Trägheit: Fälle', faelle, 'Fehler', fehler);
// 2x2-Pivots: K = I, M mit Nullen auf der Diagonalen, σ so, dass K − σM auf der Diagonalen ~0 hat
{ const n = 4, K = [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]], M = [[1,5,0,0],[5,1,0,0],[0,0,1,3],[0,0,3,1]]; // mu 6,-4,4,-2 -> λ 1/6, 1/4
  console.log('2x2:', [0.1, 0.2, 0.3, 1.0].map(x => anzahl_eigenwerte_unter(K, M, x, n)), 'soll 0,1,2,2'); }
if (fehler > 0) process.exit(1);
