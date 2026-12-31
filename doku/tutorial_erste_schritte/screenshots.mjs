// Screenshots für das Tutorial „Erste Schritte“ aus der laufenden App (vite auf Port 5201, Chrome headless auf 9349).
// Aufruf über screenshots.sh (außerhalb der Sandbox, Chrome braucht Sockets). Der Einfeldträger wird wie im Tutorial
// mit der Maus eingegeben, nicht aus einer Datei geladen. So fällt auf, wenn ein beschriebener Schritt nicht mehr stimmt.
// Mit dem Argument en entstehen die Bilder und Beispieldateien der englischen Fassung (bilder/app_en, beispiele_en).
// Die Beispieldateien werden dabei aus der Eingabe geschrieben, am Ende stehen die Ergebnisse in der Ausgabe.
import fs from 'node:fs';
import path from 'node:path';
import { verbinden, sleep } from './cdp.mjs';
const HIER = path.dirname(new URL(import.meta.url).pathname);
const ENGLISCH = process.argv[2] === 'en';
let BILDER = `${HIER}/bilder/app`;
let BEISPIELE = `${HIER}/beispiele`;
let ADRESSE = 'http://localhost:5201/?umfang=A';
let TITEL_SCHNITT = 'Stabschnittgrößen';                        // Überschriften der Tabellen im Tab Ausdruck
let TITEL_LAGER = 'Lagerreaktionen';
let DATEI_1 = 'einfeldtraeger';
let DATEI_2 = 'einfeldtraeger_einzellast';
if (ENGLISCH) {
  BILDER = `${HIER}/bilder/app_en`;
  BEISPIELE = `${HIER}/beispiele_en`;
  ADRESSE = 'http://localhost:5201/?umfang=A&lang=en';
  TITEL_SCHNITT = 'Internal forces/moments';
  TITEL_LAGER = 'Support reactions';
  DATEI_1 = 'simply_supported_beam';
  DATEI_2 = 'simply_supported_beam_point_load';
}
fs.mkdirSync(BILDER, { recursive: true });
fs.mkdirSync(BEISPIELE, { recursive: true });
const { ev, bild, send } = await verbinden(9349, 1280, 720);
const B = (n) => `${BILDER}/${n}.png`;

const HILFE = `
  window.__H = document.getElementById('id_haupt').shadowRoot;
  window.__sleep = ms => new Promise(r => setTimeout(r, ms));
  window.__D = (id) => __H.getElementById(id).shadowRoot;
  window.__modul = async (name) => await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/pages/' + name + '.ts')));
  window.__rect = (el, rand = 0) => { const r = el.getBoundingClientRect(); return { x: Math.max(0, r.x - rand), y: Math.max(0, r.y - rand) + scrollY, width: r.width + 2 * rand, height: r.height + 2 * rand }; };
  true`;

// Klick mit der Maus an einer Stelle des Fensters
async function klick(x, y) {
  for (const art of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    let knopf = 'left', gedrueckt = 0, anzahl = 1;
    if (art === 'mouseMoved') { knopf = 'none'; anzahl = 0; }
    if (art === 'mousePressed') gedrueckt = 1;
    await send('Input.dispatchMouseEvent', { type: art, x, y, button: knopf, buttons: gedrueckt, clickCount: anzahl, pointerType: 'mouse' });
    await sleep(120);
  }
  await sleep(500);
}
const zeigen = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', pointerType: 'mouse' }); await sleep(200); };

// Mitte eines Elements in der Seite, ausdruck liefert das Element
const mitte = async (ausdruck) => await ev(`(() => { const e = ${ausdruck}; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
const druecken = async (ausdruck) => { const [x, y] = await mitte(ausdruck); await klick(x, y); };
const knopf = async (id) => await druecken(`__H.getElementById('${id}')`);
const imDialog = async (dialog, id) => await druecken(`__D('${dialog}').getElementById('${id}')`);
const tippen = async (dialog, id, text) => {
  await imDialog(dialog, id);
  await ev(`__D('${dialog}').getElementById('${id}').select()`);
  await send('Input.insertText', { text }); await sleep(150);
};
const dialogbild = async (name, dialog, id) => await bild(B(name), await ev(`__rect(__D('${dialog}').getElementById('${id}'))`));
const tab = async (panel) => { await druecken(`__H.querySelector('sl-tab[panel="${panel}"]')`); await sleep(1000); };

// Punkt (x, z) des Systems im Fenster, aus der Umrechnung der Zeichenfläche
const punkt = async (x, z) => await ev(`(async () => { const { tr } = await __modul('cad_zustand'); const { two } = await __modul('cad_zustand');
  const r = two.renderer.domElement.getBoundingClientRect(); return [r.x + tr.xPix(${x}), r.y + tr.zPix(${z})]; })()`);
const ort = async (x, z) => { const [px, pz] = await punkt(x, z); await klick(px, pz); };

const datei = async (name) => {
  const text = await ev(`(async () => (await __modul('dateien')).str_inputToJSON())()`);
  const daten = JSON.parse(text); daten.dateiname = name;
  fs.writeFileSync(`${BEISPIELE}/${name}.d2beam`, JSON.stringify(daten));
  console.log(name, daten.elements.map((e) => e.className + (e.elast ?? []).map((l) => ' ' + l.className).join('')).join(', '));
};
const text = async (id) => console.log(await ev(`__H.getElementById('${id}').innerText`));
const meldung = async () => { const t = await ev(`[...document.querySelectorAll('dialog[open]')].map((d) => d.innerText).join(' // ')`); if (t) console.log('MELDUNG', t); };
const OBEN = { x: 0, y: 0, width: 1280, height: 500 };      // ohne den leeren unteren Teil der Zeichenfläche
const nur = async (id) => { await ev(`(async () => { const c = __H.getElementById('id_control_panel').shadowRoot;
  for (const n of ['id_verformungen', 'id_normalkraft', 'id_querkraft', 'id_moment']) { const h = c.getElementById(n); if (h && h.checked !== (n === '${id}')) { h.click(); await __sleep(300); } } })()`); await sleep(500); };

// ---------------------------------------------------------------- Start
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'performance.setResourceTimingBufferSize(3000);' });
await send('Page.navigate', { url: ADRESSE }); await sleep(5000);
await ev(HILFE);
await dialogbild('willkommen', 'id_dialog_willkommen', 'dialog_willkommen');
await druecken(`__D('id_dialog_willkommen').querySelector('.d2-neu')`);
await dialogbild('neue_eingabe', 'id_dialog_neue_eingabe', 'dialog_neue_eingabe');
await imDialog('id_dialog_neue_eingabe', 'Anmeldung'); await sleep(800);

// ---------------------------------------------------------------- Stab
await knopf('id_cad_stab_button');
await ort(0, 0);
{ const [x, y] = await punkt(6, 0); await zeigen(x - 60, y); await zeigen(x - 5, y + 3); }
await bild(B('stab'), OBEN);
await ort(6, 0);
await knopf('id_button_ESC_cad');

// ---------------------------------------------------------------- Lager
await knopf('id_cad_lager_button');
await imDialog('id_dialog_lager', 'id_bild_fest');
await dialogbild('lager', 'id_dialog_lager', 'dialog_lager');
await imDialog('id_dialog_lager', 'Anmeldung');
await ort(0, 0);
await knopf('id_button_ESC_cad');
await knopf('id_cad_lager_button');
await imDialog('id_dialog_lager', 'id_bild_verschieblich');
await imDialog('id_dialog_lager', 'Anmeldung');
await ort(6, 0);
await knopf('id_button_ESC_cad');

// ---------------------------------------------------------------- Streckenlast
await knopf('id_cad_elementlast_button');
await tippen('id_dialog_elementlast', 'id_pa', '10');
await tippen('id_dialog_elementlast', 'id_pe', '10');
await dialogbild('last', 'id_dialog_elementlast', 'dialog_elementlast');
await imDialog('id_dialog_elementlast', 'OK');
await ort(2.5, 0);
await knopf('id_button_ESC_cad'); await zeigen(900, 600);
await bild(B('system'), OBEN); await datei(DATEI_1);

// ---------------------------------------------------------------- Rechnen
await knopf('id_cad_rechnen_button'); await sleep(1500); await meldung();
await bild(B('nach_rechnen'), OBEN);
console.log('Register', await ev(`__H.querySelector('#id_sl_tab_group > sl-tab[active]').innerText`));
await tab('tab-grafik');
const beschriftung = async (an) => await ev(`(async () => { const h = __H.getElementById('id_control_panel').shadowRoot.querySelector('sl-checkbox'); if (h.checked !== ${an}) { h.click(); await __sleep(500); } return h.id })()`);
console.log('erstes Häkchen', await beschriftung(true));
for (const [name, id] of [['moment', 'id_moment'], ['querkraft', 'id_querkraft'], ['verformung', 'id_verformungen']]) { await nur(id); await bild(B(name), OBEN); }
await beschriftung(false);
// Tabellen im Tab Ausdruck: Lagerkräfte und Schnittgrößen
await tab('tab-ergebnisse');
const tabelle = async (name, ueberschrift) => { const c = await ev(`(async () => {
  const alle = [...__H.getElementById('id_results').querySelectorAll('p, table')];
  const i = alle.findLastIndex((e) => e.tagName === 'P' && e.textContent.trim().startsWith('${ueberschrift}'));
  const p = alle[i]; const t = alle.slice(i).find((e) => e.tagName === 'TABLE');
  p.scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -110, behavior: 'instant' }); await __sleep(400);
  const a = p.getBoundingClientRect(), b = t.getBoundingClientRect();
  return { x: 0, y: a.y - 6 + scrollY, width: Math.max(b.right, 460) + 12, height: b.bottom - a.y + 12 }; })()`); await bild(B(name), c); };
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1800, deviceScaleFactor: 2, mobile: false }); await sleep(600);
await tabelle('tabelle_schnitt', TITEL_SCHNITT);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false }); await sleep(600);
const kurz = async (was) => console.log(was, await ev(`(() => { const t = __H.getElementById('id_results').innerText; return t.slice(t.indexOf('${TITEL_LAGER}')); })()`));

// ---------------------------------------------------------------- Einzellast dazu
await tab('tab-cad');
await knopf('id_cad_elementlast_button');
await druecken(`__D('id_dialog_elementlast').querySelector('sl-radio[value="1"]')`);
await tippen('id_dialog_elementlast', 'id_x', '3');
await tippen('id_dialog_elementlast', 'id_P', '20');
await dialogbild('einzellast', 'id_dialog_elementlast', 'dialog_elementlast');
await imDialog('id_dialog_elementlast', 'OK');
await ort(2.5, 0);
await knopf('id_button_ESC_cad'); await zeigen(900, 600); await datei(DATEI_2);
await knopf('id_cad_rechnen_button'); await sleep(1500); await meldung();
await beschriftung(true); await nur('id_moment'); await bild(B('moment_2'), OBEN); await beschriftung(false); await kurz('mit Einzellast');

// ---------------------------------------------------------------- Fehler: links verschiebliches Lager
await tab('tab-cad');
await druecken(`__H.querySelector('#id_cad_group button[value="undo"]')`); await datei(DATEI_1);
const lager_aendern = async (bildname) => { await knopf('id_cad_select_button'); const [x, y] = await punkt(0, 0); await klick(x, y + 14);
  console.log('Dialog Lager offen', await ev(`__D('id_dialog_lager').getElementById('dialog_lager').open`));
  await imDialog('id_dialog_lager', bildname); await imDialog('id_dialog_lager', 'Anmeldung'); await knopf('id_button_ESC_cad'); };
await lager_aendern('id_bild_verschieblich'); await zeigen(900, 600);
await knopf('id_cad_rechnen_button'); await sleep(2000); await meldung(); await bild(B('kinematisch'));
await ev(`[...document.querySelectorAll('dialog[open]')].forEach((d) => d.close())`);
console.log(await ev(`__H.getElementById('output').innerText`));
await tab('tab-cad'); await druecken(`__H.querySelector('#id_cad_group button[value="undo"]')`); await datei(DATEI_1);
// zum Weiterprobieren: links Einspannung
await lager_aendern('id_bild_eingespannt'); await knopf('id_cad_rechnen_button'); await sleep(1500); await meldung(); await kurz('Einspannung links');
await tab('tab-cad'); await knopf('id_cad_delete_button'); { const [x, y] = await punkt(6, 0); await klick(x, y + 14); } await knopf('id_button_ESC_cad');
console.log(await ev(`(async () => JSON.parse((await __modul('dateien')).str_inputToJSON()).elements.map((e) => e.className).join())()`));
await knopf('id_cad_rechnen_button'); await sleep(1500); await meldung(); await kurz('Kragträger');
process.exit(0);
