// Screenshots für das Tutorial „Erdbeben mit dem Antwortspektrum“ aus der laufenden App (vite auf Port 5197,
// Chrome headless auf 9335). Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets).
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const BILDER = `${HIER}/bilder/app`;
fs.mkdirSync(BILDER, { recursive: true });
const URL_APP = 'http://localhost:5197/';
const { ev, bild, send } = await verbinden(9335, 1280, 860);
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
  window.__AS = () => __H.getElementById('id_antwortspektrum');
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
  // Abschnitt im Dialog Antwortspektrum: von der Zeile mit der Überschrift text bis vor die nächste Überschrift
  window.__dialog_teil = (text) => {
    const sr = __AS().shadowRoot; const d = sr.getElementById('dialog_as');
    const koepfe = Array.from(d.querySelectorAll('div.zeile')).filter((z) => z.firstElementChild?.tagName === 'B');
    const i = koepfe.findIndex((z) => z.textContent.trim().startsWith(text));
    const a = koepfe[i]; a.scrollIntoView({ block: 'start', behavior: 'instant' });
    const ra = a.getBoundingClientRect(), rd = d.getBoundingClientRect();
    let unten = koepfe[i + 1] ? koepfe[i + 1].getBoundingClientRect().y - 4 : rd.bottom;
    const knopf = d.querySelector('sl-button'); // ok liegt am Ende
    if (!koepfe[i + 1]) unten = knopf.getBoundingClientRect().y - 4;
    return { x: rd.x, y: ra.y - 8 + scrollY, width: rd.width, height: unten - ra.y + 8 };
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
const dialog_auf = async () => {
  await ev(`(async () => { await __tab('tab-mass'); await __AS()._oeffnen(); await __sleep(900);
    const det = __AS().shadowRoot.querySelector('#dialog_as details'); if (det && !det.open) { det.open = true; await __sleep(700); } return true })()`);
};
const dialog_zu = async () => { await ev(`(async () => { __AS().shadowRoot.getElementById('dialog_as').close(); await __sleep(400); return true })()`); };
const grafik = async (auswahl_text, name) => {
  await ev(`(async () => { await __tab('tab-grafik');
    __H.getElementById('id_div_select_eigv').style.display = 'none';
    const s = __H.getElementById('id_select_loadcase');
    const o = Array.from(s.options).find((o) => o.text.startsWith(${JSON.stringify(auswahl_text)}));
    s.value = o.value; s.dispatchEvent(new Event('change')); await __sleep(900);
    await __check('id_moment', true); await __check('id_beschriftung', true);
    const sk = __cp().getElementById('id_skalierung'); sk.value = 2.5; sk.dispatchEvent(new Event('sl-change')); await __sleep(700);
    const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') === 'true') { hb.click(); await __sleep(400); }
    return true })()`);
  // eng um die Stütze (x = 640 in der Mitte), die Auswahl „Erdbeben“ oben bleibt im Bild
  await bild(name, { x: 290, y: 50, width: 700, height: 645 });
  await ev(`(async () => { const sk = __cp().getElementById('id_skalierung'); sk.value = 1.0; sk.dispatchEvent(new Event('sl-change')); await __sleep(400); return true })()`);
  await ev(`(async () => { const hb = __cp().getElementById('id_header_button'); if (hb.getAttribute('aria-expanded') !== 'true') { hb.click(); await __sleep(400); } return true })()`);
};

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 4: Darmstadt nach DIN EN 1998-1/NA:2023-11; „screenshots.sh 4“ macht nur diese Bilder
async function beispiel_4() {
  const B4 = (n) => `${BILDER}/b4_${n}.png`;
  await fenster(1800);
  await laden(`${HIER}/beispiele/antwortspektrum_beispiel_4_west.d2beam`);
  await dialog_auf();
  await bild(B4('dialog_spektrum'), await ev(`(() => { const d = __AS().shadowRoot.getElementById('dialog_as'); d.scrollTop = 0;
    const k = Array.from(d.querySelectorAll('h3, div.zeile')).find((z) => z.textContent.trim().startsWith('Ersatzkraftverfahren in x'));
    const rd = d.getBoundingClientRect(); return { x: rd.x, y: rd.y, width: rd.width, height: k.getBoundingClientRect().y - rd.y - 4 } })()`));
  await dialog_zu();
  await fenster(900);
  await rechnen();
  await fenster(1600);
  await ev(`__tab('tab-ergebnisse')`);
  await bild(B4('ausdruck_west'), await ev(`__abschnitt('Antwortspektrum: Ersatzkraftverfahren in x', 1)`));
}
if (process.argv[2] === '4') {
  await beispiel_4();
  process.exit(0);
}

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 5: eigene Norm, Schritt für Schritt wie im Text; „screenshots.sh 5“ macht nur diese Bilder
async function beispiel_5() {
  const B5 = (n) => `${BILDER}/b5_${n}.png`;
  const pruefe = (was, ist, soll) => {
    if (ist !== soll) { console.log('FEHLER', was, '\nist ', ist, '\nsoll', soll); process.exitCode = 1; } else console.log('ok', was);
  };
  await fenster(1800);
  await laden(`${HIER}/beispiele/antwortspektrum_beispiel_1.d2beam`);
  await dialog_auf();
  await ev(`(() => {
    window.__EN = () => __AS().shadowRoot.getElementById('id_dialog_eigene_normen').shadowRoot;
    window.__feld = async (root, id, wert) => { const e = root.getElementById(id); e.value = wert; e.dispatchEvent(new Event('change', { bubbles: true })); await __sleep(150); };
    window.__klick = async (root, id) => { root.getElementById(id).click(); await __sleep(700); };
    // Rückfragen (confirm_dialog) mit ja beantworten
    window.__alle = (root, liste = []) => { for (const e of root.querySelectorAll('*')) { liste.push(e); if (e.shadowRoot) __alle(e.shadowRoot, liste); } return liste; };
    window.__ja = async () => { const k = __alle(document).filter((e) => /BUTTON/.test(e.tagName) && e.textContent.trim() === 'ja' && e.getBoundingClientRect().width > 0); if (k.length === 0) return false; k[k.length - 1].click(); await __sleep(700); return true; };
    // gesicherte Datei abfangen
    window.showSaveFilePicker = async () => ({ createWritable: async () => ({ write: async (b) => { window.__blob = b; }, close: async () => {} }) });
    return true })()`);
  // Schritt 1
  await ev(`(async () => { await __klick(__AS().shadowRoot, 'id_eigene_normen'); const r = __EN();
    await __feld(r, 'id_en_name', 'Übungsnorm'); await __feld(r, 'id_en_quelle', 'erfunden, Tutorial Antwortspektrum');
    const werte = [['fest', '1.0', '0.1', '0.2', '1.0'], ['weich', '1.5', '0.1', '0.3', '1.0']];
    const spalten = ['name', 'S', 'T_B', 'T_C', 'T_D'];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) await __feld(r, 'id_k_' + spalten[j] + '_' + i, werte[i][j]);
    for (let i = 4; i >= 2; i--) await __klick(r, 'id_k_weg_' + i);
    await __feld(r, 'id_en_beta0', '2.4'); await __feld(r, 'id_en_a0', '1'); await __feld(r, 'id_en_beta', '0.1');
    await __klick(r, 'id_en_speichern'); return true })()`);
  await bild(B5('dialog_norm'), await ev(`(() => { const d = __EN().getElementById('dialog_en'); d.scrollTop = 0;
    const k = Array.from(d.querySelectorAll('h3')).find((z) => z.textContent.trim() === 'Datei');
    const rd = d.getBoundingClientRect(); return { x: rd.x, y: rd.y, width: rd.width, height: k.getBoundingClientRect().y - rd.y - 4 } })()`));
  // Schritt 2: gesicherte Datei gegen den Text im Tutorial, ergänzen, einlesen
  const datei = await ev(`(async () => { await __klick(__EN(), 'id_en_eine'); return await window.__blob.text() })()`);
  const bloecke = fs.readFileSync(`${HIER}/tutorial_antwortspektrum.md`, 'utf8').split('```\n');
  pruefe('JSON wie im Tutorial', datei, bloecke[1]);
  const ergaenzt = datei.replace('        { "name": "weich"', bloecke[3] + '        { "name": "weich"');
  pruefe('ergänzte JSON wie uebungsnorm.json', ergaenzt, fs.readFileSync(`${HIER}/beispiele/uebungsnorm.json`, 'utf8'));
  const gefragt = await ev(`(async () => { const r = __EN(); const e = r.getElementById('id_en_datei');
    const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(ergaenzt)}], 'uebungsnorm.json', { type: 'application/json' }));
    e.files = dt.files; e.dispatchEvent(new Event('change')); await __sleep(900); return await __ja() })()`);
  pruefe('Rückfrage beim Ersetzen', gefragt, true);
  pruefe('Baugrundklassen nach dem Einlesen', await ev(`__EN().querySelectorAll('#id_en_klassen tbody tr').length`), 3);
  // Schritt 3
  await ev(`(async () => { await __klick(__EN(), 'id_en_schliessen'); const r = __AS().shadowRoot;
    await __feld(r, 'id_norm', 'EIGEN:Übungsnorm'); await __sleep(400); return true })()`);
  const felder = await ev(`Array.from(__AS().shadowRoot.querySelectorAll('#dialog_as input, #dialog_as select')).map((e) => e.id).slice(0, 8).join(' ')`);
  console.log('Felder:', felder);
  await ev(`(async () => { const r = __AS().shadowRoot; const f = (n) => Array.from(r.querySelectorAll('input, select')).find((e) => e.id.endsWith(n)).id;
    await __feld(r, f('klasse'), 'weich'); await __feld(r, f('agR'), '0.6'); await __feld(r, f('gamma_I'), '1.2'); await __feld(r, f('_q'), '1.5'); await __sleep(500); return true })()`);
  await bild(B5('dialog_spektrum'), await ev(`(() => { const d = __AS().shadowRoot.getElementById('dialog_as'); d.scrollTop = 0;
    const k = Array.from(d.querySelectorAll('h3, div.zeile')).find((z) => z.textContent.trim().startsWith('Ersatzkraftverfahren in x'));
    const rd = d.getBoundingClientRect(); return { x: rd.x, y: rd.y, width: rd.width, height: k.getBoundingClientRect().y - rd.y - 4 } })()`));
  // Schritt 4
  await ev(`(async () => { await __AS()._ok(); await __sleep(500); return true })()`);
  await fenster(900);
  await rechnen();
  await fenster(1600);
  await ev(`__tab('tab-ergebnisse')`);
  const abschnitt = `Array.from(__H.getElementById('id_results').querySelectorAll('p, table')).map((e) => e.innerText).join(' ').match(/Ersatzkraftverfahren in x[^]{0,700}/)[0]`;
  const schritt_4 = await ev(abschnitt);
  console.log(schritt_4);
  await bild(B5('ausdruck'), await ev(`__abschnitt('Antwortspektrum: Ersatzkraftverfahren in x', 1)`));
  // Schritt 5
  await fenster(1800);
  await dialog_auf();
  await ev(`(async () => { await __klick(__AS().shadowRoot, 'id_eigene_normen'); const r = __EN();
    await __feld(r, 'id_k_S_2', '1.6'); await __klick(r, 'id_en_speichern'); await __klick(r, 'id_en_schliessen');
    __AS().shadowRoot.getElementById('id_norm_abgleich').scrollIntoView({ block: 'center', behavior: 'instant' }); await __sleep(300); return true })()`);
  await bild(B5('abgleich'), await ev(`__rect(__AS().shadowRoot.getElementById('id_norm_abgleich'))`));
  await dialog_zu();
  // die fertige Datei rechnet dasselbe, auch ohne die Liste im Browser
  await fenster(900);
  await laden(`${HIER}/beispiele/antwortspektrum_beispiel_5.d2beam`);
  await dialog_auf();
  console.log(await ev(`__AS().shadowRoot.getElementById('id_norm').selectedOptions[0].text + ' | ' + __AS().shadowRoot.getElementById('id_norm_abgleich').innerText`));
  await dialog_zu();
  await rechnen();
  await ev(`__tab('tab-ergebnisse')`);
  pruefe('Beispieldatei 5 wie Schritt 4', await ev(abschnitt), schritt_4);
  console.log(await ev(`Array.from(__H.getElementById('id_results').querySelectorAll('table')).map((t) => t.innerText).filter((t) => t.includes('88.6') || t.includes('88,6')).join('\\n---\\n').slice(0, 900)`));
}
if (process.argv[2] === '5') {
  await beispiel_5();
  process.exit();
}

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 1: Ersatzkraftverfahren
await laden(`${HIER}/beispiele/antwortspektrum_beispiel_1.d2beam`);
const B = (n) => `${BILDER}/b1_${n}.png`;
await fenster(1000);
await ev(`__tab('tab-cad')`);
await bild(B('system'), { x: 0, y: 50, width: 1280, height: 940 });

await ev(`__tab('tab-haupt')`);
await bild(B('haupt'), await ev(`(() => __union([__H.getElementById('id_stadyn').closest('table')], 10))()`));

await fenster(1500);
await ev(`__tab('tab-kombinationen')`);
await bild(B('lastfaelle'), await rect(TAB('id_lastfaelle_tabelle'), 10));
await bild(B('kombinationen'), await rect(TAB('id_kombinationen_tabelle'), 10));

await fenster(1800);
await dialog_auf();
await bild(B('dialog_spektrum'), await ev(`(() => { const d = __AS().shadowRoot.getElementById('dialog_as'); d.scrollTop = 0;
  const k = Array.from(d.querySelectorAll('div.zeile')).find((z) => z.textContent.trim().startsWith('Ersatzkraftverfahren in x'));
  const rd = d.getBoundingClientRect(); return { x: rd.x, y: rd.y, width: rd.width, height: k.getBoundingClientRect().y - rd.y - 4 } })()`));
await bild(B('dialog_ersatzkraft'), await ev(`__dialog_teil('Ersatzkraftverfahren in x')`));
await dialog_zu();

await fenster(900);
await rechnen();
await fenster(1600);
await ev(`__tab('tab-ergebnisse')`);
await bild(B('ausdruck_ersatzkraft'), await ev(`__abschnitt('Antwortspektrum: Ersatzkraftverfahren in x', 1)`));
await bild(B('ausdruck_umhuellende'), await ev(`__abschnitt('Umhüllende: Erdbeben', 1)`));
await fenster(700);
await grafik('Erdbeben', B('grafik_umhuellende'));

//--------------------------------------------------------------------------------------------------------------------
// Beispiel 2 und 3: multimodales Verfahren, Verschiebungen
await fenster(900);
await laden(`${HIER}/beispiele/antwortspektrum_beispiel_2.d2beam`);
const B2 = (n) => `${BILDER}/b2_${n}.png`;
const B3 = (n) => `${BILDER}/b3_${n}.png`;
await fenster(2000);
await dialog_auf();
await bild(B2('dialog_multimodal'), await ev(`__dialog_teil('Multimodales Verfahren')`));
await bild(B3('dialog_verschiebung'), await ev(`__dialog_teil('Verschiebungen und Stockwerksverschiebung')`));
await dialog_zu();
await fenster(900);
await rechnen();
await fenster(2400);
await ev(`__tab('tab-ergebnisse')`);
await bild(B2('ausdruck_eigenformen'), await ev(`__abschnitt('Antwortspektrum: multimodales Verfahren', 1)`));
await bild(B2('ausdruck_stabenden'), await ev(`__abschnitt('Stabendgrößen', 1, true)`));
await bild(B3('ausdruck_verschiebung'), await ev(`__abschnitt('Multimodales Verfahren: Verschiebungen', 2)`));
const sel = await ev(`Array.from(__H.getElementById('id_select_loadcase').options).map(o => o.text).join(' | ')`);
console.log('Auswahl:', sel);
await fenster(700);
await grafik('Antwortspektrum', B2('grafik_multimodal'));
await beispiel_4();
await beispiel_5();
process.exit();
