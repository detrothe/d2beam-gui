// Screenshots für das Tutorial „Einflusslinien“ aus der laufenden App (vite auf Port 5198,
// Chrome headless auf 9348). Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5198/';
const { ev, bild, send } = await verbinden(9348, 1280, 860);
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
const D = (n) => `${HIER}/beispiele/einfluss_beispiel_${n}.d2beam`;
// Rechnen anklicken und warten, danach Tab Ergebnisse 
const rechnen = async () => await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(300);
  while (globalThis.__d2beam_rechnet) await __sleep(100);
  await __sleep(300); __walk(document); await __tab('tab-grafik'); return __H.getElementById('output').innerText.slice(0, 40) })()`);
const waehlen = async (id, wert) => await ev(`(async () => { const s = __H.getElementById('${id}'); const o = [...s.options].find((e) => e.textContent.startsWith('${wert}') || e.value === '${wert}');
  s.value = o.value; s.dispatchEvent(new Event('change')); await __sleep(500); document.activeElement?.blur(); return o.textContent })()`);
// Auswahllisten und Bedienfeld für die Bilder ausblenden
const listen = (an) => ev(`{ __H.getElementById('id_grafik_group').style.visibility = '${an ? '' : 'hidden'}'; __H.getElementById('id_control_panel').style.visibility = 'hidden'; __H.getElementById('id_button_zurueck_grafik').style.visibility = 'hidden'; }`);
// Bild einer Einflusslinie: Name, Lastrichtung, Laststellung (0 = Last 1, 1 = max, -1 = min)
const linie = async (name, einflusslinie, clip, richtung = 'vertikal', stellung = null) => {
  await waehlen('id_select_loadcase', einflusslinie); await waehlen('id_select_lastrichtung', richtung);
  if (stellung !== null) await waehlen('id_select_laststellung', String(stellung));
  await listen(false); await bild(B(name), clip); await listen(true);
};
// wandernde Last: Kasten öffnen, Last auf die Stellung stellen, die der Lauflänge s (Anteil 0 bis 1) am nächsten liegt
const wandern = async (name, einflusslinie, anteil, clip, zustandslinie = '') => {
  await waehlen('id_select_loadcase', einflusslinie); await waehlen('id_select_lastrichtung', 'vertikal');
  console.log(await ev(`(async () => { __H.getElementById('id_button_wanderlast').click(); await __sleep(300); while (globalThis.__d2beam_rechnet) await __sleep(100); await __sleep(500);
    const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/wanderlast.ts')); const w = (await import(u)).wanderlast;
    let k = 0; for (let i = 0; i < w.stellungen.length; i++) if (Math.abs(w.stellungen[i].s - ${anteil} * w.L) < Math.abs(w.stellungen[k].s - ${anteil} * w.L)) k = i;
    if ('${zustandslinie}') { const z = __H.getElementById('id_wander_linie'); z.value = '${zustandslinie}'; z.dispatchEvent(new Event('change')); }
    const r = __H.getElementById('id_wander_regler'); r.value = k; r.dispatchEvent(new Event('input')); await __sleep(400); document.activeElement?.blur(); return __H.getElementById('id_wander_text').innerText })()`));
  await listen(true); await bild(B(name), clip);
  await ev(`__H.getElementById('id_wander_zu').click()`); await sleep(400);
};
const system = async (name, clip) => { await ev(`__tab('tab-cad')`); await bild(B(name), clip); };
await ev('performance.setResourceTimingBufferSize(2000)');

await fenster(600);
const nur = process.argv.slice(2);
const dran = (n) => nur.length === 0 || nur.includes(n);

if (dran('1')) {
  await laden(D('1'));
  await system('b1_system', undefined);
  await ev(`(async () => { __H.getElementById('id_cad_einflusslinie_button').click(); await __sleep(600); const d = __D('id_dialog_einflusslinie');
    for (const c of d.querySelectorAll('sl-checkbox.neu')) c.checked = ['V', 'M'].includes(c.textContent.trim()); d.getElementById('id_neu_x').value = '4'; document.activeElement?.blur(); await __sleep(300) })()`);
  await bild(B('b1_dialog'), await ev(`__rect(__D('id_dialog_einflusslinie').getElementById('dialog_einflusslinie'), 0)`));
  await ev(`(async () => { __D('id_dialog_einflusslinie').getElementById('Abbruch').click(); await __sleep(400) })()`);
  console.log(await rechnen());
  const c = { x: 60, y: 150, width: 1160, height: 290 };
  await linie('b1_V', 'V bei', c); await linie('b1_M', 'M bei', c); await linie('b1_w', 'w Feld', c);
  await fenster(860); await wandern('b1_wander', 'M bei', 0.7, { x: 0, y: 48, width: 1280, height: 812 }); await fenster(600);
  await laden(D('1_lasten')); console.log(await rechnen());
  await linie('b1_V_max', 'V bei', c, 'vertikal', 1); await linie('b1_V_min', 'V bei', c, 'vertikal', -1);
}
if (dran('2')) {
  await laden(D('2')); console.log(await rechnen());
  const c = { x: 60, y: 150, width: 1160, height: 290 };
  await linie('b2_stuetz', 'Stützmoment', c, 'vertikal', 0); await linie('b2_feld', 'Feldmoment', c); await linie('b2_lager', 'Lager B', c);
  await linie('b2_stuetz_min', 'Stützmoment', c, 'vertikal', -1); await waehlen('id_select_laststellung', '0');
  await fenster(860); await wandern('b2_wander', 'Stützmoment', 0.135, { x: 0, y: 48, width: 1280, height: 812 });
}
await fenster(760);
if (dran('3')) {
  await laden(D('3')); await system('b3_system', undefined); console.log(await rechnen());
  const c = { x: 60, y: 50, width: 1160, height: 660 };
  await linie('b3_eck', 'Eckmoment', c, 'vertikal', 0); await linie('b3_eck_h', 'Eckmoment', c, 'horizontal'); await linie('b3_riegel', 'Riegelmoment', c);
  await linie('b3_u', 'u Ecke', c); await linie('b3_w_h', 'w Riegel', c, 'horizontal');
}
await fenster(600);
if (dran('4')) {
  await laden(D('4')); await system('b4_system', undefined); console.log(await rechnen());
  const c = { x: 60, y: 170, width: 1160, height: 360 };
  await linie('b4_O', 'Obergurt', c, 'vertikal', 0); await linie('b4_U', 'Untergurt', c); await linie('b4_D', 'Diagonale', c);
  await linie('b4_D_max', 'Diagonale', c, 'vertikal', 1); await linie('b4_D_min', 'Diagonale', c, 'vertikal', -1);
}
process.exit(0);
