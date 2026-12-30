// Screenshots für das Tutorial „Vorspannung“ aus der laufenden App (vite auf Port 5196, Chrome headless auf 9336).
// Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5196/';
const { ev, bild, send } = await verbinden(9336, 1280, 860);
const fenster = async (hoehe, breite = 1280) => { await send('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 2, mobile: false }); await sleep(600); };

// Hilfsfunktionen in der Seite
const HILFE = `
  window.__H = document.getElementById('id_haupt').shadowRoot;
  window.__sleep = ms => new Promise(r => setTimeout(r, ms));
  window.__walk = (root) => { for (const d of root.querySelectorAll('dialog[open]')) d.close(); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) __walk(e.shadowRoot); };
  window.__tab = async (p) => { __H.querySelector('sl-tab[panel="' + p + '"]').click(); await __sleep(1200); };
  window.__imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
  window.__rect = (el, rand = 6) => { const r = el.getBoundingClientRect(); return { x: Math.max(0, r.x - rand), y: Math.max(0, r.y - rand) + scrollY, width: r.width + 2 * rand, height: r.height + 2 * rand }; };
  window.__union = (els, rand = 8) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const e of els) { const r = e.getBoundingClientRect(); if (r.width === 0 && r.height === 0) continue; x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
    return { x: Math.max(0, x0 - rand), y: Math.max(0, y0 - rand) + scrollY, width: x1 - x0 + 2 * rand, height: y1 - y0 + 2 * rand }; };
  window.__cp = () => __H.getElementById('id_control_panel').shadowRoot;
  window.__check = async (id, an) => { const c = __cp().getElementById(id); if (c.checked !== an) { c.checked = an; c.dispatchEvent(new Event('sl-change')); await __sleep(500); } };
  // Abschnitt im Tab Ausdruck: k-ter Absatz (ab 0, −1 = letzter), der mit text beginnt, bis einschließlich der n-ten Tabelle
  window.__abschnitt = (text, n = 1, k = 0) => {
    const alle = Array.from(__H.getElementById('id_results').querySelectorAll('p, table'));
    const idx = alle.map((e, i) => e.tagName === 'P' && e.textContent.trim().startsWith(text) ? i : -1).filter(i => i >= 0);
    const i = k < 0 ? idx[idx.length + k] : idx[k];
    if (i === undefined) return null;
    const teile = [alle[i]]; let m = 0;
    for (let j = i + 1; j < alle.length && m < n; j++) { teile.push(alle[j]); if (alle[j].tagName === 'TABLE') m++; }
    teile[0].scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -110, behavior: 'instant' });
    const u = __union(teile);
    let rechts = 0; const rg = document.createRange();
    for (const t of teile) {
      if (t.tagName === 'TABLE') { rechts = Math.max(rechts, t.getBoundingClientRect().right); continue; }
      rg.selectNodeContents(t); for (const b of rg.getClientRects()) rechts = Math.max(rechts, b.right);
    }
    u.width = Math.min(u.width, rechts + 12);
    return u;
  };
  // offener Dialog in einer Komponente: Rechteck des <dialog>
  window.__dlg = (id) => { const d = __H.getElementById(id).shadowRoot.querySelector('dialog[open]'); d.scrollTop = 0; return __rect(d, 4); };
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
const rechnen = async () => {
  await ev(`(async () => { await __tab('tab-haupt'); __H.getElementById('rechnen').click(); await __sleep(5000); while (globalThis.__d2beam_rechnet) await __sleep(200); __walk(document); return true })()`);
};
// System im Tab System, Ausschnitt um den Träger
const system = async (name, clip) => {
  await ev(`(async () => { await __tab('tab-cad'); await __sleep(800); return true })()`);
  await bild(name, clip);
};
// Dialog Spannglied des Spannglieds SG1 (über die Liste im Tab Querschnitte)
const dialog_spannglied = async (name) => {
  await ev(`(async () => { await __tab('tab-querschnitte'); __H.getElementById('id_liste_spannglied').querySelector('sl-button').click(); await __sleep(1200); return true })()`);
  await bild(name, await ev(`__dlg('id_dialog_spannglied')`));
  await ev(`(async () => { __H.getElementById('id_dialog_spannglied').schliessen(false); await __sleep(400); __walk(document); return true })()`);
};
// Grafik im Tab Ergebnisse: Auswahl (Anfang des Textes), Häkchen im Bedienfeld, Ausschnitt
const grafik = async (auswahl, haken, name, clip, skalierung = 1.0) => {
  await ev(`(async () => { await __tab('tab-grafik');
    const s = __H.getElementById('id_select_loadcase');
    const o = Array.from(s.options).find((o) => o.text.startsWith(${JSON.stringify(auswahl)}));
    s.value = o.value; s.dispatchEvent(new Event('change')); await __sleep(900);
    for (const id of ['id_verformungen', 'id_moment', 'id_normalkraft', 'id_querkraft', 'id_spannglieder', 'id_beschriftung', 'id_lasten', 'id_lager'])
      if (__cp().getElementById(id)) await __check(id, false);
    for (const id of ${JSON.stringify(haken)}) await __check(id, true);
    const sk = __cp().getElementById('id_skalierung'); sk.value = ${skalierung}; sk.dispatchEvent(new Event('sl-change')); await __sleep(700);
    const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') === 'true') { hb.click(); await __sleep(400); }
    return true })()`);
  await bild(name, clip);
  await ev(`(async () => { const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') !== 'true') { hb.click(); await __sleep(400); } return true })()`);
};
const ausdruck = async (name, text, n = 1, k = 0) => {
  await ev(`__tab('tab-ergebnisse')`);
  await ev(`__abschnitt(${JSON.stringify(text)}, ${n}, ${k})`); await sleep(800);
  const r = await ev(`__abschnitt(${JSON.stringify(text)}, ${n}, ${k})`);
  if (!r) { console.log('  nicht gefunden:', text, k); return; }
  await bild(name, r);
};
// NUR=4 screenshots.sh: nur Beispiel 4 (sonst alle)
const nur = (n) => !process.env.NUR || process.env.NUR.split(',').includes(String(n));
const GANZ = { x: 110, y: 285, width: 1080, height: 220 };     // Grafik: Träger mit Ordinaten
const SYS = { x: 100, y: 285, width: 1100, height: 165 };      // System mit Lasten

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 1: gerades Spannglied
if (nur(1)) {
await fenster(760);
await laden(`${HIER}/beispiele/vorspannung_beispiel_1.d2beam`);
const B1 = (n) => `${BILDER}/b1_${n}.png`;
await system(B1('system'), SYS);
await fenster(1000);
await ev(`__tab('tab-querschnitte')`);
await bild(B1('querschnitte'), await ev(`(() => __union([__H.getElementById('id_tree_LQ'), __H.getElementById('id_liste_bewehrung'), __H.getElementById('id_liste_spannglied'),
  ...__H.querySelectorAll('#id_tab_querschnitt h3.abschnitt')].filter((e) => !e.textContent.includes('Federn')), 10))()`));
await ev(`(async () => { __H.getElementById('id_liste_bewehrung').querySelector('sl-button').click(); await __sleep(1200); return true })()`);
await bild(B1('dialog_bewehrungssatz'), await ev(`__dlg('id_dialog_bewehrungssatz')`));
await ev(`(async () => { __H.getElementById('id_dialog_bewehrungssatz').schliessen(false); await __sleep(400); __walk(document); return true })()`);
// Stäbe selektieren, „Selektierte Stäbe editieren“ mit der Option „Spannglied anlegen (Strang)“
await ev(`(async () => { await __tab('tab-cad'); const C = await __imp('/src/pages/cad_zustand.ts'); const S = await __imp('/src/pages/cad_select.ts');
  for (let i = 0; i < C.list.size; i++) { const o = C.list.getNext(i); o.multiSelected = o.elTyp === C.CAD_STAB; }
  S.edit_selected_button(); await __sleep(800);
  const vor = __H.getElementById('id_dialog_edit_selected_staebe'); vor.option = '6'; await vor.updateComplete; await __sleep(400); return true })()`);
await bild(B1('editieren'), await ev(`__dlg('id_dialog_edit_selected_staebe')`));
await ev(`(async () => { __H.getElementById('id_dialog_edit_selected_staebe')._dialog_abbruch(); await __sleep(400); __walk(document);
  const C = await __imp('/src/pages/cad_zustand.ts'); for (let i = 0; i < C.list.size; i++) C.list.getNext(i).multiSelected = false; return true })()`);
await dialog_spannglied(B1('dialog_spannglied'));
// Dialog Elementlast mit der Vorspannung (wie beim Bearbeiten der Last)
await ev(`(async () => { await __tab('tab-cad'); const d = __H.getElementById('id_dialog_elementlast');
  d.set_display_group_typ(true); d.set_typ('3'); d.set_lastfall(1); d.set_sigmaV(1000); d.set_spannglied('SG1'); await d.updateComplete;
  d.shadowRoot.getElementById('dialog_elementlast').showModal(); await __sleep(800); return true })()`);
await bild(B1('dialog_vorspannung'), await ev(`__dlg('id_dialog_elementlast')`));
await ev(`(async () => { __H.getElementById('id_dialog_elementlast').shadowRoot.getElementById('dialog_elementlast').close(); await __sleep(400); __walk(document); return true })()`);
await rechnen();
await fenster(1400);
await ausdruck(B1('ausdruck_spannungen_lf1'), 'Schichtspannungen', 1, 0);
await ausdruck(B1('ausdruck_spannglied_lf1'), 'Spannglieder:', 1, 0);
await ausdruck(B1('ausdruck_spannungen_k1'), 'Schichtspannungen', 2, -1);
await ausdruck(B1('ausdruck_spannglied_k1'), 'Spannglieder:', 1, -1);
await fenster(760);
await grafik('Lastfall 1', ['id_verformungen', 'id_beschriftung'], B1('grafik_verformung_lf1'), GANZ);
await grafik('Lastfall 1', ['id_spannglieder'], B1('grafik_sp_lf1'), GANZ);

// Variante mit Übertragungslänge
await laden(`${HIER}/beispiele/vorspannung_beispiel_1_lpt.d2beam`);
await rechnen();
await fenster(760);
await grafik('Lastfall 1', ['id_spannglieder'], B1('grafik_sp_lpt'), GANZ);
await fenster(1400);
await ausdruck(B1('ausdruck_spannungen_lpt_k1'), 'Schichtspannungen', 2, -1);
}

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 2: Parabel, Lastausgleich
if (nur(2)) {
await fenster(1000);
await laden(`${HIER}/beispiele/vorspannung_beispiel_2.d2beam`);
const B2 = (n) => `${BILDER}/b2_${n}.png`;
await dialog_spannglied(B2('dialog_spannglied'));
await rechnen();
await fenster(760);
await grafik('Lastfall 1', ['id_verformungen', 'id_beschriftung'], B2('grafik_verformung_lf1'), GANZ);
const sel = await ev(`Array.from(__H.getElementById('id_select_loadcase').options).map(o => o.text).join(' | ')`);
console.log('Auswahl:', sel);
await fenster(1400);
await ausdruck(B2('ausdruck_spannungen_lf1'), 'Schichtspannungen', 1, 0);
await ausdruck(B2('ausdruck_spannungen_k1'), 'Schichtspannungen', 2, 3);
await ausdruck(B2('ausdruck_verformung_k1'), 'Knotenverformungen', 1, 3);
}

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 3: Zweifeldträger
if (nur(3)) {
await fenster(760);
await laden(`${HIER}/beispiele/vorspannung_beispiel_3.d2beam`);
const B3 = (n) => `${BILDER}/b3_${n}.png`;
await system(B3('system'), { x: 40, y: 285, width: 1200, height: 165 });   // 20 m: breiter
await rechnen();
await grafik('Lastfall 1', ['id_moment', 'id_beschriftung'], B3('grafik_moment'), GANZ);
await grafik('Lastfall 1', ['id_spannglieder'], B3('grafik_sp'), GANZ);
await laden(`${HIER}/beispiele/vorspannung_beispiel_3_kurve.d2beam`);
await fenster(1000);
await dialog_spannglied(B3('kurve_dialog_spannglied'));
await rechnen();
await fenster(760);
await grafik('Lastfall 1', ['id_moment', 'id_beschriftung'], B3('kurve_grafik_moment'), GANZ);
await grafik('Lastfall 1', ['id_spannglieder'], B3('kurve_grafik_sp'), GANZ);
}

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 4: ohne Verbund
if (nur(4)) {
await fenster(1000);
await laden(`${HIER}/beispiele/vorspannung_beispiel_4.d2beam`);
const B4 = (n) => `${BILDER}/b4_${n}.png`;
await dialog_spannglied(B4('dialog_spannglied'));
await rechnen();
await fenster(1400);
await ausdruck(B4('ausdruck_spannglied_lf1'), 'Spannglieder:', 1, 0);
await ausdruck(B4('ausdruck_spannungen_k1'), 'Schichtspannungen', 2, -1);
await ausdruck(B4('ausdruck_spannglied_k1'), 'Spannglieder:', 1, -1);
await fenster(760);
await grafik('Kombination 1', ['id_spannglieder'], B4('grafik_sp_k1'), GANZ);
// Variante gerissen (Schichtenstab, nichtlinear)
await laden(`${HIER}/beispiele/vorspannung_beispiel_4_gerissen.d2beam`);
await fenster(1000);
await ev(`(async () => { await __tab('tab-kombinationen'); const k = __H.querySelector('dr-kombination-nl').shadowRoot;
  k.querySelectorAll('.zeile sl-button')[1].click(); await __sleep(900); return true })()`);
await bild(B4('gerissen_dialog_kombination'), await ev(`(() => __rect(__H.querySelector('dr-kombination-nl').shadowRoot.getElementById('dialog_kombination_nl'), 14))()`));
await ev(`(async () => { __H.querySelector('dr-kombination-nl').shadowRoot.getElementById('dialog_kombination_nl').close(); await __sleep(400); return true })()`);
await rechnen();
console.log(await ev(`(document.getElementById('id_haupt').shadowRoot.getElementById('output')?.textContent ?? '').split('\\n').filter((t) => /Spannglied|Hinweis/.test(t)).join(' | ')`));
await fenster(760);
await grafik('Kombination 2', ['id_spannglieder'], B4('gerissen_grafik_sp_k2'), GANZ);
}
process.exit(0);
