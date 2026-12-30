// Screenshots für das Tutorial „Kinematische Systeme“ aus der laufenden App (vite auf Port 5195,
// Chrome headless auf 9345). Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5195/';
const { ev, bild, send } = await verbinden(9345, 1280, 860);
const fenster = async (hoehe, breite = 1280) => { await send('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 2, mobile: false }); await sleep(600); };

// Hilfsfunktionen in der Seite: Elemente durch Shadow-Roots suchen, Rechteck holen
const HILFE = `
  window.__H = document.getElementById('id_haupt').shadowRoot;
  window.__sleep = ms => new Promise(r => setTimeout(r, ms));
  window.__walk = (root) => { for (const d of root.querySelectorAll('dialog[open]')) d.close(); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) __walk(e.shadowRoot); };
  window.__tab = async (p) => { __H.querySelector('sl-tab[panel="' + p + '"]').click(); await __sleep(1200); };
  window.__rect = (el, rand = 6) => { const r = el.getBoundingClientRect(); return { x: Math.max(0, r.x - rand), y: Math.max(0, r.y - rand) + scrollY, width: r.width + 2 * rand, height: r.height + 2 * rand }; };
  window.__union = (els, rand = 8) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const e of els) { const r = e.getBoundingClientRect(); if (r.width === 0 && r.height === 0) continue; x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
    return { x: Math.max(0, x0 - rand), y: Math.max(0, y0 - rand) + scrollY, width: x1 - x0 + 2 * rand, height: y1 - y0 + 2 * rand }; };   // clip in Seitenkoordinaten
  window.__cp = () => __H.getElementById('id_control_panel').shadowRoot;
  window.__check = async (id, an) => { const c = __cp().getElementById(id); if (c.checked !== an) { c.click(); await __sleep(400); } };
  window.__D = (id) => __H.getElementById(id).shadowRoot;
  // Abschnitt im Tab Ausdruck: Absatz, der mit text beginnt, bis einschließlich der n-ten Tabelle danach
  window.__abschnitt = (text, n = 1, letzter = false) => {
    const alle = Array.from(__H.getElementById('id_results').querySelectorAll('p, table'));
    const treffer = (e) => e.tagName === 'P' && e.textContent.trim().startsWith(text);
    const i = letzter ? alle.findLastIndex(treffer) : alle.findIndex(treffer);
    if (i < 0) return null;
    const teile = [alle[i]]; let k = 0;
    for (let j = i + 1; j < alle.length && k < n; j++) { teile.push(alle[j]); if (alle[j].tagName === 'TABLE') k++; }
    teile[0].scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -110, behavior: 'instant' });   // Tab-Leiste bleibt oben stehen
    const u = __union(teile);
    // Breite nach den Tabellen und dem Text (Absätze sind Blöcke über die ganze Breite)
    let rechts = 0; const rg = document.createRange();
    for (const t of teile) {
      if (t.tagName === 'TABLE') { rechts = Math.max(rechts, t.getBoundingClientRect().right); continue; }
      rg.selectNodeContents(t); for (const b of rg.getClientRects()) rechts = Math.max(rechts, b.right);
    }
    u.width = Math.min(u.width, rechts + 12);
    return u;
  };
  true`;

async function laden(datei) {
  await send('Page.navigate', { url: URL_APP }); await sleep(3000);
  await ev('Storage.prototype.setItem = function () {}; localStorage.clear(); localStorage.d2beam_umfang = "alle"; true');   // beforeunload speichert sonst die alte Eingabe
  await send('Page.navigate', { url: URL_APP }); await sleep(5000);
  await ev(HILFE);
  const inhalt = fs.readFileSync(datei, 'utf8');
  await ev(`(async () => {
    __walk(document); await __tab('tab-haupt');
    const file = new File([${JSON.stringify(inhalt)}], ${JSON.stringify(path.basename(datei))}, { type: 'application/json' });
    const dt = new DataTransfer(); dt.items.add(file);
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    await __sleep(2500); __walk(document); return true })()`);
}
const B = (n) => `${BILDER}/${n}.png`;
const D = (n) => `${HIER}/beispiele/kinematik_beispiel_${n}.d2beam`;
// Rechnen anklicken und warten, bis der Kinematik-Dialog offen oder die Rechnung fertig ist
const rechnen = async () => await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(500);
  for (let i = 0; i < 100; i++) {
    for (const d of document.querySelectorAll('dialog.confirm-dialog[open]')) d.close();
    if (document.querySelector('#id_kinematik_dialog[open]')) return 'Dialog';
    if (!globalThis.__d2beam_rechnet) return 'fertig';
    await __sleep(100);
  } return 'Zeit' })()`);
// Bewegungsfigur nr (ab 1) beim größten Ausschlag anhalten, Bild des Dialogs
const figur = async (name, nr = 1) => {
  console.log(await ev(`(async () => { const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/kinematik_dialog.ts'));
    const k = await import(u); const w = document.querySelector('#kin_wahl'); w.value = '${nr - 1}'; w.dispatchEvent(new Event('change'));
    const p = document.querySelector('#kin_pause'); if (p.textContent !== 'Anhalten') p.click();
    for (let i = 0; i < 400; i++) { if (Math.sin(k.kinematik_dialog_stand().phase) > 0.97) break; await new Promise((r) => requestAnimationFrame(r)); }
    p.click(); await __sleep(200); document.activeElement.blur(); return k.kinematik_dialog_stand().phase })()`));
  await bild(name, await ev(`__rect(document.querySelector('#id_kinematik_dialog'), 0)`));
};
const system = async (name, clip) => { await ev(`__tab('tab-cad')`); await bild(name, clip); };
const grafik = async (name, was, clip, skal = 1.0) => {
  await ev(`(async () => { await __tab('tab-grafik'); const p = __cp().getElementById('id_header_button');
    for (const id of ['id_moment', 'id_normalkraft', 'id_verformungen']) await __check(id, id === '${was}');
    const sk = __cp().getElementById('id_skalierung'); sk.value = ${skal}; sk.dispatchEvent(new Event('sl-change')); await __sleep(500);
    if (p.getAttribute('aria-expanded') === 'true') { p.click(); await __sleep(400); } return true })()`);
  await bild(name, clip);
};

await fenster(800);
const nur = process.argv.slice(2);
const dran = (n) => nur.length === 0 || nur.includes(n);

if (dran('1')) {
  await laden(D('1')); await system(B('b1_system'), { x: 120, y: 425, width: 1030, height: 135 }); console.log(await rechnen()); await figur(B('b1_figur'));
  await laden(D('1_ein_lager')); console.log(await rechnen()); await figur(B('b1_zwei_figur1'), 1); await figur(B('b1_zwei_figur2'), 2);
  await laden(D('1_repariert')); console.log(await rechnen()); await grafik(B('b1_moment'), 'id_moment', { x: 140, y: 400, width: 1040, height: 115 });
}
if (dran('2')) {
  await laden(D('2')); await system(B('b2_system'), { x: 150, y: 190, width: 980, height: 570 }); console.log(await rechnen()); await figur(B('b2_figur'));
  await laden(D('2_rahmenecke')); console.log(await rechnen()); await grafik(B('b2_moment'), 'id_moment', { x: 210, y: 105, width: 940, height: 665 });
  await laden(D('2_diagonale')); console.log(await rechnen()); await grafik(B('b2_normalkraft'), 'id_normalkraft', { x: 180, y: 105, width: 970, height: 665 });
  await laden(D('2_drehknoten')); console.log(await rechnen()); await figur(B('b2_drehknoten'));
}
if (dran('3')) {
  await laden(D('3')); await system(B('b3_system'), { x: 75, y: 215, width: 1120, height: 455 }); console.log(await rechnen()); await figur(B('b3_figur'));
  await laden(D('3_doppelt')); console.log(await rechnen()); await figur(B('b3_doppelt'));
  await laden(D('3_repariert')); console.log(await rechnen()); await grafik(B('b3_normalkraft'), 'id_normalkraft', { x: 120, y: 220, width: 1060, height: 450 });
}
if (dran('4')) {
  await laden(D('4')); await system(B('b4_system'), { x: 220, y: 385, width: 840, height: 365 }); console.log(await rechnen()); await figur(B('b4_figur'));
  await laden(D('4_e100')); console.log(await rechnen()); await grafik(B('b4_normalkraft'), 'id_normalkraft', { x: 130, y: 215, width: 1100, height: 460 });
}
process.exit(0);
