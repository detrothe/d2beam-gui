// Screenshots für das Tutorial „Bauzustände“ aus der laufenden App (vite auf Port 5198, Chrome headless auf 9334).
// Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5198/';
const { ev, bild, send } = await verbinden(9334, 1280, 860);

// Hilfsfunktionen in der Seite: Elemente durch Shadow-Roots suchen, Rechteck holen
const HILFE = `
  window.__H = document.getElementById('id_haupt').shadowRoot;
  window.__sleep = ms => new Promise(r => setTimeout(r, ms));
  window.__walk = (root) => { for (const d of root.querySelectorAll('dialog[open]')) d.close(); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) __walk(e.shadowRoot); };
  window.__tab = async (p) => { __H.querySelector('sl-tab[panel="' + p + '"]').click(); await __sleep(1200); };
  window.__rect = (el, rand = 6) => { const r = el.getBoundingClientRect(); return { x: Math.max(0, r.x - rand), y: Math.max(0, r.y - rand), width: r.width + 2 * rand, height: r.height + 2 * rand }; };
  window.__cp = () => __H.getElementById('id_control_panel').shadowRoot;
  window.__mark = (el) => { el.style.outline = '3px solid #d40000'; el.style.outlineOffset = '1px'; window.__marks = (window.__marks ?? []).concat([el]); };
  window.__unmark = () => { for (const el of (window.__marks ?? [])) el.style.outline = ''; window.__marks = []; };
  window.__check = async (id, an) => { const c = __cp().getElementById(id); if (c.checked !== an) { c.click(); await __sleep(400); } };
  true`;

async function laden(datei) {
  await send('Page.navigate', { url: URL_APP }); await sleep(3000);
  await ev('Storage.prototype.setItem = function () {}; localStorage.clear(); true');   // beforeunload speichert sonst die alte Eingabe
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
const rect = async (expr) => await ev(`(async () => { const el = ${expr}; return __rect(el); })()`);
const klick = async (x, y) => {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
};

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 1: Zweifeldträger aus zwei Fertigteilen
await laden(`${HIER}/beispiele/bauzustaende_beispiel_1.d2beam`);
const B = (n) => `${BILDER}/b1_${n}.png`;

// System
await ev(`__tab('tab-cad')`);
await bild(B('system'), { x: 0, y: 50, width: 1280, height: 480 });

// Stabeigenschaften von Stab 2: Auswahl-Werkzeug, dann auf den Stab klicken (wie in der App)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1300, deviceScaleFactor: 2, mobile: false });
await sleep(800);
const pt = await ev(`(async () => {
  const finde = (root, f) => { for (const e of root.querySelectorAll('*')) { if (f(e)) return e; if (e.shadowRoot) { const r = finde(e.shadowRoot, f); if (r) return r; } } return null; };
  const knopf = finde(document, (e) => e.title === 'Element auswählen und danach editieren');
  const r = knopf.getBoundingClientRect();
  const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/cad.ts'));
  const cad = await import(url);
  const svg = __H.getElementById('artboard_cad');
  const s = svg.getBoundingClientRect();
  return { kx: r.x + r.width / 2, ky: r.y + r.height / 2, sx: s.x + cad.tr.xPix(9.0), sy: s.y + cad.tr.zPix(0.0) };
})()`);
await klick(pt.kx, pt.ky); await sleep(500);
await klick(pt.sx, pt.sy); await sleep(1200);
await ev(`(() => { const d = __H.getElementById('id_dialog_stab_eigenschaften').shadowRoot; __mark(d.getElementById('id_Ma').closest('tr')); return true })()`);
await bild(B('stabeigenschaften'), await rect(`document.getElementById('id_haupt').shadowRoot.getElementById('id_dialog_stab_eigenschaften').shadowRoot.getElementById('dialog_stabeigenschaften')`));
await ev(`(async () => { __walk(document); await __sleep(500); return true })()`);

// Kombinationen: Lastfälle, Kombinationstabelle, Liste „Ausgangszustand und Laststeigerung“
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1700, deviceScaleFactor: 2, mobile: false });
await ev(`__tab('tab-kombinationen')`);
await bild(B('lastfaelle'), await rect(`(() => { const e = __H.getElementById('id_lastfaelle_tabelle'); return e.shadowRoot?.querySelector('table') ?? e })()`, 10));
await bild(B('kombinationen'), await rect(`(() => { const e = __H.getElementById('id_kombinationen_tabelle'); return e.shadowRoot?.querySelector('table') ?? e })()`, 10));
await bild(B('liste_nl'), await rect(`__H.getElementById('id_kombination_nl')`, 10));
const NL = `__H.getElementById('id_kombination_nl').shadowRoot`;
for (const k of [1, 2]) {
  await ev(`(async () => { const b = Array.from(${NL}.querySelectorAll('sl-button')).find(b => b.textContent.trim() === 'K${k}'); b.click(); await __sleep(900);
    const d = ${NL}; for (const id of ['id_ausgang', 'id_bauphase'${k === 2 ? ", 'id_gelenk_zu'" : ''}]) __mark(d.getElementById(id).closest('tr'));
    return true })()`);
  // nur der Eingabeteil (Überschrift bis Tabellenende), ohne die Hilfetexte
  const r = await ev(`(() => { const d = ${NL}.getElementById('dialog_kombination_nl').getBoundingClientRect();
    const t = ${NL}.getElementById('id_ausgang').closest('table').getBoundingClientRect();
    return { x: d.x, y: d.y, width: d.width, height: t.bottom - d.y + 12 } })()`);
  await bild(B(`dialog_k${k}`), r);
  await ev(`(async () => { ${NL}.getElementById('dialog_kombination_nl').close(); __unmark(); await __sleep(400); return true })()`);
}

// Rechnen, Hinweis im Protokoll
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 2, mobile: false });
await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(5000); __walk(document); return true })()`);
await bild(B('rechnen'), { x: 0, y: 470, width: 1280, height: 180 });

// Ergebnisse je Kombination (niedrigeres Fenster, damit der Träger das Bild füllt; Auswahl Knickfigur ausblenden)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 520, deviceScaleFactor: 2, mobile: false });
await sleep(800);
await ev(`(async () => { await __tab('tab-grafik');
  __H.getElementById('id_div_select_eigv').style.display = 'none';
  await __check('id_kurve', false); await __check('id_moment', true); await __check('id_beschriftung', true); return true })()`);
const sel = await ev(`Array.from(__H.getElementById('id_select_loadcase').options).map(o => o.value + '=' + o.text).join(' | ')`);
console.log('Auswahl:', sel);
const zeige = async (wert, zuwachs, name, B) => {
  await ev(`(async () => {
    const s = __H.getElementById('id_select_loadcase'); s.value = '${wert}'; s.dispatchEvent(new Event('change')); await __sleep(800);
    await __check('id_bau_zuwachs', ${zuwachs});
    const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') === 'true') { hb.click(); await __sleep(400); }
    return true })()`);
  await bild(B(name), { x: 0, y: 50, width: 1280, height: 470 });
  await ev(`(async () => { const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') !== 'true') { hb.click(); await __sleep(400); } return true })()`);
};
const opt = sel.split(' | ').map(t => t.split('=')[0]);
await zeige(opt[0], false, 'ergebnis_k1', B);
await zeige(opt[1], false, 'ergebnis_k2', B);
await zeige(opt[1], true, 'ergebnis_k2_zuwachs', B);
await zeige(opt[2], false, 'ergebnis_k3', B);

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 2: Kragträger mit Sprieße
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 2, mobile: false });
await laden(`${HIER}/beispiele/bauzustaende_beispiel_2.d2beam`);
const B2 = (n) => `${BILDER}/b2_${n}.png`;
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false });
await sleep(800);
await ev(`__tab('tab-cad')`);
await bild(B2('system'), { x: 0, y: 50, width: 1280, height: 660 });

// Stabeigenschaften der Sprieße (Stab 2): Art des Stabes = FW-Stab
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1300, deviceScaleFactor: 2, mobile: false });
await sleep(800);
const pt2 = await ev(`(async () => {
  const finde = (root, f) => { for (const e of root.querySelectorAll('*')) { if (f(e)) return e; if (e.shadowRoot) { const r = finde(e.shadowRoot, f); if (r) return r; } } return null; };
  const knopf = finde(document, (e) => e.title === 'Element auswählen und danach editieren');
  const r = knopf.getBoundingClientRect();
  const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/cad.ts'));
  const cad = await import(url);
  const s = __H.getElementById('artboard_cad').getBoundingClientRect();
  return { kx: r.x + r.width / 2, ky: r.y + r.height / 2, sx: s.x + cad.tr.xPix(4.0), sy: s.y + cad.tr.zPix(1.5) };
})()`);
await klick(pt2.kx, pt2.ky); await sleep(500);
await klick(pt2.sx, pt2.sy); await sleep(1200);
await ev(`(() => { const d = __H.getElementById('id_dialog_stab_eigenschaften').shadowRoot; __mark(d.getElementById('id_stabtyp_FW').offsetParent ? d.getElementById('id_stabtyp_FW') : d.getElementById('id_stabtyp')); return true })()`);
await bild(B2('stabeigenschaften'), await ev(`(() => { const d = __H.getElementById('id_dialog_stab_eigenschaften').shadowRoot;
  const dl = d.getElementById('dialog_stabeigenschaften').getBoundingClientRect();
  const t = d.getElementById('stab_table').getBoundingClientRect();
  return { x: dl.x, y: dl.y, width: dl.width, height: (t.height > 0 ? t.top : dl.bottom) - dl.y + 8 } })()`));
await ev(`(async () => { __unmark(); __walk(document); await __sleep(500); return true })()`);

// Kombinationen und Dialog K2
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1700, deviceScaleFactor: 2, mobile: false });
await ev(`__tab('tab-kombinationen')`);
await bild(B2('kombinationen'), await rect(`(() => { const e = __H.getElementById('id_kombinationen_tabelle'); return e.shadowRoot?.querySelector('table') ?? e })()`, 10));
await bild(B2('liste_nl'), await rect(`__H.getElementById('id_kombination_nl')`, 10));
await ev(`(async () => { const b = Array.from(${NL}.querySelectorAll('sl-button')).find(b => b.textContent.trim() === 'K2'); b.click(); await __sleep(900);
  const d = ${NL}; for (const id of ['id_ausgang', 'id_bauphase', 'id_stab_aus']) __mark(d.getElementById(id).closest('tr'));
  return true })()`);
await bild(B2('dialog_k2'), await ev(`(() => { const d = ${NL}.getElementById('dialog_kombination_nl').getBoundingClientRect();
  const t = ${NL}.getElementById('id_ausgang').closest('table').getBoundingClientRect();
  return { x: d.x, y: d.y, width: d.width, height: t.bottom - d.y + 12 } })()`));
await ev(`(async () => { ${NL}.getElementById('dialog_kombination_nl').close(); __unmark(); await __sleep(400); return true })()`);

// Rechnen und Ergebnisse
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 2, mobile: false });
await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(5000); __walk(document); return true })()`);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 620, deviceScaleFactor: 2, mobile: false });
await sleep(800);
await ev(`(async () => { await __tab('tab-grafik');
  __H.getElementById('id_div_select_eigv').style.display = 'none';
  await __check('id_kurve', false); await __check('id_moment', true); await __check('id_beschriftung', true); await __check('id_lager', true); return true })()`);
const opt2 = (await ev(`Array.from(__H.getElementById('id_select_loadcase').options).map(o => o.value).join('|')`)).split('|');
const zeige2 = async (wert, zuwachs, name) => {
  await ev(`(async () => {
    const s = __H.getElementById('id_select_loadcase'); s.value = '${wert}'; s.dispatchEvent(new Event('change')); await __sleep(800);
    await __check('id_bau_zuwachs', ${zuwachs});
    const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') === 'true') { hb.click(); await __sleep(400); }
    return true })()`);
  await bild(B2(name), { x: 0, y: 50, width: 1280, height: 570 });
  await ev(`(async () => { const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') !== 'true') { hb.click(); await __sleep(400); } return true })()`);
};
await zeige2(opt2[0], false, 'ergebnis_k1');
await zeige2(opt2[1], false, 'ergebnis_k2');
await zeige2(opt2[1], true, 'ergebnis_k2_zuwachs');
await zeige2(opt2[2], false, 'ergebnis_k3');

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 3: zweistöckiger Rahmen, Schalung als Lasten
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false });
await laden(`${HIER}/beispiele/bauzustaende_beispiel_3.d2beam`);
const B3 = (n) => `${BILDER}/b3_${n}.png`;
await ev(`__tab('tab-cad')`);
await bild(B3('system'), { x: 0, y: 50, width: 1280, height: 950 });

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1700, deviceScaleFactor: 2, mobile: false });
await ev(`__tab('tab-kombinationen')`);
await bild(B3('lastfaelle'), await rect(`(() => { const e = __H.getElementById('id_lastfaelle_tabelle'); return e.shadowRoot?.querySelector('table') ?? e })()`, 10));
await bild(B3('kombinationen'), await rect(`(() => { const e = __H.getElementById('id_kombinationen_tabelle'); return e.shadowRoot?.querySelector('table') ?? e })()`, 10));
await bild(B3('liste_nl'), await rect(`__H.getElementById('id_kombination_nl')`, 10));
await ev(`(async () => { const b = Array.from(${NL}.querySelectorAll('sl-button')).find(b => b.textContent.trim() === 'K4'); b.click(); await __sleep(900);
  const d = ${NL}; for (const id of ['id_ausgang', 'id_bauphase', 'id_stab_ein', 'id_einbau']) { const e = d.getElementById(id); if (e) __mark(e.closest('tr')); }
  return true })()`);
await bild(B3('dialog_k4'), await ev(`(() => { const d = ${NL}.getElementById('dialog_kombination_nl').getBoundingClientRect();
  const t = ${NL}.getElementById('id_ausgang').closest('table').getBoundingClientRect();
  return { x: d.x, y: d.y, width: d.width, height: t.bottom - d.y + 12 } })()`));
await ev(`(async () => { ${NL}.getElementById('dialog_kombination_nl').close(); __unmark(); await __sleep(400); return true })()`);

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 2, mobile: false });
await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(6000); __walk(document); return true })()`);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false });
await sleep(800);
await ev(`(async () => { await __tab('tab-grafik');
  __H.getElementById('id_div_select_eigv').style.display = 'none';
  await __check('id_kurve', false); await __check('id_moment', true); await __check('id_beschriftung', true); await __check('id_lager', false); return true })()`);
const opt3 = (await ev(`Array.from(__H.getElementById('id_select_loadcase').options).map(o => o.value).join('|')`)).split('|');
const zeige3 = async (wert, zuwachs, name) => {
  await ev(`(async () => {
    const s = __H.getElementById('id_select_loadcase'); s.value = '${wert}'; s.dispatchEvent(new Event('change')); await __sleep(800);
    await __check('id_bau_zuwachs', ${zuwachs});
    const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') === 'true') { hb.click(); await __sleep(400); }
    return true })()`);
  await bild(B3(name), { x: 0, y: 50, width: 1280, height: 950 });
  await ev(`(async () => { const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') !== 'true') { hb.click(); await __sleep(400); } return true })()`);
};
await zeige3(opt3[2], false, 'ergebnis_k3');
await zeige3(opt3[3], false, 'ergebnis_k4');
await zeige3(opt3[5], false, 'ergebnis_k6');
await zeige3(opt3[6], false, 'ergebnis_k7');
process.exit(0);
