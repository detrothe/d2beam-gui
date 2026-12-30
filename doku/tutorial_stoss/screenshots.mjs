// Screenshots für das Tutorial „Stoß“ aus der laufenden App (vite auf Port 5196,
// Chrome headless auf 9336). Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5196/';
const { ev, bild, send } = await verbinden(9336, 1280, 860);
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
const rect = async (expr) => await ev(`(async () => { const el = ${expr}; return __rect(el); })()`);
const TAB = (id) => `(() => { const e = __H.getElementById('${id}'); return e.shadowRoot?.querySelector('table') ?? e })()`;
const rechnen = async () => {
  await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(6000); while (globalThis.__d2beam_rechnet) await __sleep(200); __walk(document); return true })()`);
};
// Dialog im Tab Dynamik öffnen, Bild des ganzen Dialogs bzw. bis vor die Überschrift „bis“, wieder schließen
const dialog = async (element, id, name, bis = '') => {
  await ev(`(async () => { await __tab('tab-mass'); await __H.getElementById('${element}')._oeffnen(); await __sleep(900); return true })()`);
  await bild(name, await ev(`(() => { const d = __D('${element}').getElementById('${id}'); d.scrollTop = 0; const r = __rect(d, 0);
    if ('${bis}' !== '') { const k = Array.from(d.querySelectorAll('h3, b')).find((e) => e.textContent.trim().startsWith('${bis}')); r.height = k.getBoundingClientRect().y - 12 + scrollY - r.y; }
    return r })()`));
  await ev(`(async () => { __D('${element}').getElementById('${id}').close(); await __sleep(400); return true })()`);
};
// Grafik zu einem Zeitpunkt, unten im Kurvenkasten die gewählte Kurve
const grafik = async (name, t, unten, moment, skal, clip) => {
  await ev(`(async () => { await __tab('tab-grafik');
    const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/grafik.ts'));
    const g = await import(u);
    const p = __H.getElementById('id_control_panel').shadowRoot.getElementById('id_header_button');
    await __check('id_moment', ${moment}); await __check('id_beschriftung', false);
    const sk = __cp().getElementById('id_skalierung'); sk.value = ${skal}; sk.dispatchEvent(new Event('sl-change')); await __sleep(500);
    const k = __H.getElementById('id_kurve_grafik'); const s = k.querySelector('.zv_unten'); s.value = '${unten}'; s.dispatchEvent(new Event('change'));
    g.zv_zeitpunkt_setzen(${t}); await __sleep(700);
    if (p.getAttribute('aria-expanded') === 'true') { p.click(); await __sleep(400); } k.style.visibility = 'hidden'; return true })()`);   // Kasten verdeckt sonst das System
  await bild(name, clip);
  await ev(`(() => { __H.getElementById('id_kurve_grafik').style.visibility = ''; return true })()`);
};
const kasten = async (name, unten, t) => {
  await ev(`(async () => { const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/grafik.ts'));
    const g = await import(u); const s = __H.getElementById('id_kurve_grafik').querySelector('.zv_unten'); s.value = '${unten}'; s.dispatchEvent(new Event('change'));
    g.zv_zeitpunkt_setzen(${t}); await __sleep(600); return true })()`);
  await bild(name, await ev(`__rect(__H.getElementById('id_kurve_grafik'), 2)`));
};
const B = (n) => `${BILDER}/${n}.png`;

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 1: Kugel auf Balken
await laden(`${HIER}/beispiele/stoss_beispiel_1.d2beam`);
await fenster(700);
await ev(`__tab('tab-cad')`);
await bild(B('b1_system'), { x: 60, y: 330, width: 1150, height: 260 });
await ev(`__tab('tab-haupt')`);
await bild(B('b1_haupt'), await ev(`(() => __union([__H.getElementById('id_stadyn')&& __H.getElementById('id_stadyn').closest('table')], 0))()`));
await fenster(1500);
await dialog('id_zeitverlauf', 'dialog_zeitverlauf', B('b1_dialog_zeitverlauf'), 'Bodenbeschleunigung');
await dialog('id_stosskoerper', 'dialog_stoss', B('b1_dialog_stoss'));
await fenster(900);
await rechnen();
await fenster(1600);
await ev(`__tab('tab-ergebnisse')`);
await bild(B('b1_ausdruck_stoss'), await ev(`__abschnitt('Stoßkörper', 1)`));
await fenster(700);
await grafik(B('b1_grafik'), 0.4638, 'Kw', true, 1.0, { x: 60, y: 260, width: 1180, height: 260 });
await kasten(B('b1_kurve_wege'), 'Kw', 0.4638);
await kasten(B('b1_kurve_kraft'), 'KF', 0.4542);

await laden(`${HIER}/beispiele/stoss_beispiel_1_plastisch.d2beam`);
await fenster(900);
await rechnen();
await ev(`__tab('tab-grafik')`);
await kasten(B('b1_kennlinie_plastisch'), 'KH', 0.6);

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 2: Pkw an Stütze
await laden(`${HIER}/beispiele/stoss_beispiel_2.d2beam`);
await fenster(900);
await ev(`__tab('tab-cad')`);
await bild(B('b2_system'), { x: 420, y: 160, width: 440, height: 680 });
await fenster(1500);
await dialog('id_stosskoerper', 'dialog_stoss', B('b2_dialog_stoss'));
await fenster(900);
await rechnen();
await fenster(1600);
await ev(`__tab('tab-ergebnisse')`);
await bild(B('b2_ausdruck_stoss'), await ev(`__abschnitt('Stoßkörper', 1)`));
await fenster(700);
await grafik(B('b2_grafik'), 0.0785, 'KF', true, 1.0, { x: 420, y: 124, width: 440, height: 546 });
await kasten(B('b2_kurve_kraft'), 'KF', 0.0815);
await kasten(B('b2_kennlinie'), 'KH', 0.1);
await laden(`${HIER}/beispiele/stoss_beispiel_2_30kmh.d2beam`);
await fenster(900);
await rechnen();
await ev(`__tab('tab-grafik')`);
await kasten(B('b2_kennlinie_30'), 'KH', 0.1);

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 3: Wellen in Stab und Balken, je Zeitpunkt ein Streifen, zusammengesetzt mit streifen.py (screenshots.sh)
const wellen = async (datei, linie, name, zeiten, clip) => {
  await laden(`${HIER}/beispiele/${datei}.d2beam`);
  await fenster(700);
  await rechnen();
  await ev(`(async () => { await __tab('tab-grafik'); await __check('${linie}', true); await __check('id_lager', false); await __check('id_beschriftung', false);
    const sk = __cp().getElementById('id_skalierung'); sk.value = 1.5; sk.dispatchEvent(new Event('sl-change')); await __sleep(500);
    const p = __cp().getElementById('id_header_button'); if (p.getAttribute('aria-expanded') === 'true') { p.click(); await __sleep(400); }
    __H.getElementById('id_kurve_grafik').style.visibility = 'hidden'; return true })()`);
  for (const t of zeiten) {
    await ev(`(async () => { const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/grafik.ts'));
      const g = await import(u); g.zv_zeitpunkt_setzen(${t}); await __sleep(500); return true })()`);
    await bild(`${HIER}/ausgabe/streifen/${name}_${t}.png`, clip);
  }
  await ev(`(() => { __H.getElementById('id_kurve_grafik').style.visibility = ''; return true })()`);
};
fs.rmSync(`${HIER}/ausgabe/streifen`, { recursive: true, force: true });
fs.mkdirSync(`${HIER}/ausgabe/streifen`, { recursive: true });
await wellen('stoss_welle_laengs', 'id_normalkraft', 'b3_laengs', [0.0005, 0.0010, 0.0015, 0.0022, 0.0030, 0.0045, 0.0055], { x: 60, y: 300, width: 1180, height: 130 });
await wellen('stoss_welle_biegung', 'id_moment', 'b3_biegung', [0.0004, 0.0008, 0.0012, 0.0016, 0.0020, 0.0030], { x: 60, y: 260, width: 1180, height: 200 });
await ev(`(() => { __H.querySelector('.zv_tempo').value = String(1 / 1000); return true })()`);
await kasten(B('b3_kasten'), 'KF', 0.0008);
// Zahlen für den Text
if (process.env.ZAHLEN) for (const datei of ['stoss_welle_laengs', 'stoss_welle_biegung']) {
  await laden(`${HIER}/beispiele/${datei}.d2beam`); await rechnen();
  console.log(await ev(`(async () => { const m = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/zeitverlauf.ts'))); const z = m.zv_erg;
    const ax = z.lager.map((l) => l.map((e) => e && [e.max, e.tmax, e.min, e.tmin].map((x) => +x.toPrecision(5))));
    const erste = (w, g) => { let i = 0; while (i < w.length && Math.abs(w[i]) < g) i++; return z.t[i]; };
    const mx = [0, 1, 2].map((c) => { let a = [0, 0]; for (const [e, h] of z.huelle.entries()) for (const [p, w] of h.werte.entries()) for (const v of [[w[c].max, w[c].tmax], [w[c].min, w[c].tmin]]) if (Math.abs(v[0]) > Math.abs(a[0])) a = [...v, e, h.x[p]]; return a; });
    return JSON.stringify({ lager: ax, kontakte: z.stoss.werte.kontakte, F: z.stoss.werte.F_max, tF: z.stoss.werte.t_F_max, extrem_NVM: mx, n: z.stab.length,
      hN: [10, 30, 50, 70, 90, 98, 99].filter((e) => z.huelle[e]).map((e) => [e, z.huelle[e].werte[0][0].max, z.huelle[e].werte[0][0].tmax, z.huelle[e].werte[0][0].min, z.huelle[e].werte[0][0].tmin]),
      Vz: erste(z.Vz, 20), Vx: erste(z.Vx, 5) }) })()`));
}
process.exit(0);
