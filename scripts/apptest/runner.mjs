// App-Test d2beam-gui: lädt .d2beam-Dateien per simuliertem Drop (headless Chrome, CDP), rechnet und
// speichert Protokoll und Ergebnistabellen als Text. Aufruf über lauf.sh.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [,, port, outdir, ...files] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ver = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map();
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  // Ausnahmen in der App melden (sonst bleibt nur eine leere Ergebnisdatei)
  if (m.method === 'Runtime.consoleAPICalled' && String(m.params.args?.[0]?.value ?? '').startsWith('DBG')) console.log(m.params.args.map(a => a.value).join(' '));
  // console.error der App (z. B. abgefangene Ausnahme in calculate) ebenfalls melden
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    console.log('  Fehler:', m.params.args.map(a => a.value ?? a.description?.split('\n').slice(0, 4).join(' | ') ?? '').join(' '));
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    console.log('  Ausnahme:', d.exception?.description?.split('\n').slice(0, 4).join(' | ') ?? d.text);
  }
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 500); return r.result?.result?.value; };
const APP = `http://localhost:${process.env.VPORT ?? 5199}`;
// wartet, bis der Ausdruck in der Seite wahr ist (höchstens grenze ms), statt eine feste Zeit
const warte_bis = async (ausdruck, grenze) => {
  const ende = Date.now() + grenze;
  while (Date.now() < ende) {
    if (await ev(ausdruck) === true) return true;
    await sleep(50);
  }
  return false;
};
await send('Page.enable'); await send('Runtime.enable');
// Die Adressen der Module kommen aus der Liste der geladenen Dateien. Der Browser merkt sich nur 250, die App lädt inzwischen mehr
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'performance.setResourceTimingBufferSize(2000)' });
// alle Funktionen zeigen (Funktionsumfang), ohne Eintrag startet die App mit der kleinsten Stufe
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === '${APP}') localStorage.setItem('d2beam_umfang', 'alle')` });
for (const f of files) {
  // vorige Seite verlassen, localStorage leeren, App frisch laden
  await send('Page.navigate', { url: 'about:blank' });
  await warte_bis(`location.href === 'about:blank'`, 10000);
  await send('Storage.clearDataForOrigin', { origin: APP, storageTypes: 'local_storage' });
  await send('Page.navigate', { url: `${APP}/` });
  // bereit: alle Module geladen, Oberfläche aufgebaut, WebAssembly gestartet
  const bereit = await warte_bis(`location.href.startsWith('${APP}') && document.readyState === 'complete' && typeof Module !== 'undefined' && Module.HEAPF64 !== undefined
    && !!document.getElementById('id_haupt')?.shadowRoot?.querySelector('sl-tab[panel="tab-haupt"]')`, 60000);
  if (!bereit) console.log('  Oberfläche nach 60 s nicht bereit:', f);
  await sleep(500);
  const inhalt = fs.readFileSync(f, 'utf8');
  const res = await ev(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const warte_bis = async (bedingung, grenze) => {
      const ende = performance.now() + grenze;
      while (performance.now() < ende) { if (bedingung()) return true; await sleep(50); }
      return false;
    };
    const haupt = document.getElementById('id_haupt');
    const walk = (root) => { for (const d of root.querySelectorAll('dialog[open]')) d.close(); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot); };
    walk(document);
    haupt.shadowRoot.querySelector('sl-tab[panel="tab-haupt"]').click();
    await sleep(500);
    const file = new File([${JSON.stringify(inhalt)}], ${JSON.stringify(f.split('/').pop())}, { type: 'application/json' });
    const dt = new DataTransfer(); dt.items.add(file);
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    // eingelesen: der Dateiname steht im Tab Haupt (wird als Letztes gesetzt); abgelehnte Datei: Meldung offen
    const eingelesen = await warte_bis(() => haupt.shadowRoot.getElementById('id_current_filename').textContent.includes(file.name)
      || document.querySelector('dialog.confirm-dialog[open]') !== null, 30000);
    if (!eingelesen) console.log('DBG Datei nach 30 s nicht eingelesen: ' + file.name);
    await sleep(500);
    walk(document);
    // Schichtenstab nichtlinear: Optionen im Element (Modell-Felder apptest.schicht_formulierung: 'weg' | 'gemischt',
    // apptest.schicht_gedaechtnis: 'zustand' | 'wachsend'); ohne Feld die Voreinstellung
    const sopt = ${JSON.stringify((({ schicht_formulierung: f, schicht_gedaechtnis: g }) => ({ ...(f ? { formulierung: f } : {}), ...(g ? { gedaechtnis: g } : {}) }))(JSON.parse(inhalt).apptest ?? {}))};
    if (Object.keys(sopt).length > 0) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/schichtenstab.ts'));
      Object.assign((await import(url)).schicht_optionen, sopt);
    }
    // Aufzeichnung über den Dialog Zeitverlauf einlesen (Modell-Feld apptest.acc: name, inhalt, x, z = Richtung der
    // Datei 0..2 oder -1, f = Faktoren der Spalten als Text, oben = z der Datei nach oben, dauer optional), dann ok
    const acc = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).acc ?? null)};
    if (acc) {
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-mass"]').click();
      await sleep(500);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      await zv._oeffnen();
      await sleep(300);
      const s = zv.shadowRoot;
      const ein = s.getElementById('id_datei');
      const dta = new DataTransfer(); dta.items.add(new File([acc.inhalt], acc.name, { type: 'text/plain' }));
      ein.files = dta.files;
      ein.dispatchEvent(new Event('change'));
      await sleep(1000);
      s.getElementById('id_acc_x').value = String(acc.x);
      s.getElementById('id_acc_z').value = String(acc.z);
      acc.f.forEach((f, j) => { s.getElementById('id_acc_f' + j).value = f; });
      s.getElementById('id_acc_oben').checked = acc.oben;
      if (acc.dauer) s.getElementById('id_dauer').value = acc.dauer;   // sonst die Dauer der Aufzeichnung
      zv._ok();
      await sleep(500);
      walk(document);
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-haupt"]').click();
      await sleep(300);
    }
    // Künstliches Beben über den Dialog Zeitverlauf erzeugen (Modell-Feld apptest.beben: norm, p = Parameter, felder =
    // weitere Eingaben, richtung), Zeilen ##BEBEN am Ende der Ergebnisse
    const beben = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).beben ?? null)};
    let beben_txt = '';
    if (beben) {
      const nz = String.fromCharCode(10);
      const d = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts')));
      const stand = () => { const j = JSON.parse(d.str_inputToJSON()); return JSON.stringify([j.zeitverlauf, j.antwortspektrum]); };
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-mass"]').click();
      await sleep(500);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      const feld = (x) => zv.shadowRoot.getElementById(x);
      const b = feld('id_beben');
      const bf = (x) => b.shadowRoot.getElementById(x);
      const setze = async (e, w) => { e.value = w; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(50); };
      await zv._oeffnen(); await sleep(300);
      beben_txt += '##BEBEN versteckt: ' + b.hidden + nz;
      await setze(feld('id_boden'), 'spektrum');
      beben_txt += '##BEBEN sichtbar: ' + !b.hidden + ', vor dem Erzeugen: ' + b.fehler() + nz;
      await setze(bf('id_b_norm'), beben.norm);
      for (const [k, w] of Object.entries(beben.p)) await setze(bf('id_p_' + k), w);
      for (const [k, w] of Object.entries(beben.felder)) {
        const e = bf('id_b_' + k);
        if (w.includes(',')) e.type = 'text';            // per Skript nimmt ein Zahlenfeld kein Komma an
        await setze(e, w);
      }
      await setze(bf('id_b_richtung'), beben.richtung);
      bf('id_b_erzeugen').click(); await sleep(1000);
      beben_txt += '##BEBEN Bilder: ' + b.shadowRoot.querySelectorAll('svg').length + ', Dauer=' + feld('id_dauer').value + ' dt=' + feld('id_dt').value + nz;
      for (const r of ['x', 'z']) { if (bf('id_b_befund_' + r)) beben_txt += '##BEBEN Befund ' + bf('id_b_befund_' + r).textContent.trim() + nz; }
      const startzahl = bf('id_b_startzahl').value;
      await setze(bf('id_b_startzahl'), '99');
      beben_txt += '##BEBEN geändert: ' + b.fehler() + nz;
      await setze(bf('id_b_startzahl'), startzahl);
      beben_txt += '##BEBEN zurück: ' + (b.fehler() === '') + nz;
      if (beben.umkehren) {
        // Häkchen „Richtung umkehren“: dreht das fertige Beben um, Dauer und Δt bleiben; neu erzeugt kommt dasselbe heraus
        const urspruenglich = JSON.stringify(b.akz);
        const dauer = feld('id_dauer').value, dt = feld('id_dt').value;
        feld('id_dauer').value = '15'; feld('id_dt').value = '0.005';
        bf('id_b_umkehren').click(); await sleep(500);
        const gedreht = JSON.stringify(b.akz);
        beben_txt += '##BEBEN umgekehrt: Haken=' + bf('id_b_umkehren').checked + ' passt=' + (b.fehler() === '') + ' Dauer=' + feld('id_dauer').value + ' dt=' + feld('id_dt').value + nz;
        bf('id_b_umkehren').click(); await sleep(500);
        beben_txt += '##BEBEN zweimal umgekehrt gleich: ' + (JSON.stringify(b.akz) === urspruenglich) + nz;
        bf('id_b_umkehren').click(); await sleep(500);
        bf('id_b_erzeugen').click(); await sleep(1000);
        beben_txt += '##BEBEN neu erzeugt gleich: ' + (JSON.stringify(b.akz) === gedreht) + nz;
        feld('id_dauer').value = dauer; feld('id_dt').value = dt;
      }
      zv._ok(); await sleep(500);
      const vorher = stand();
      const j = JSON.parse(vorher);
      beben_txt += '##BEBEN gespeichert: ' + j[0].boden + ' erzeugt=' + j[0].beben.erzeugt + ' Antwortspektrum=' + j[1].id + ' ' + JSON.stringify(j[1].p) + nz;
      for (const r of ['ax', 'az', 'ux', 'uz']) {
        const w = j[0].akzelerogramm[r];
        if (w.length > 0) beben_txt += '##BEBEN ' + r + ' n=' + w.length + ' w500=' + w[500] + ' w1000=' + w[1000] + ' max=' + Math.max(...w.map(Math.abs)) + ' ende=' + w[w.length - 1] + nz;
      }
      beben_txt += '##BEBEN Faktoren ' + j[0].beben.faktor_x + ' ' + j[0].beben.faktor_z + nz;
      await zv._oeffnen(); await sleep(300);
      zv._ok(); await sleep(300);
      beben_txt += '##BEBEN Dialog gleich: ' + (stand() === vorher) + nz;
      d.read_daten(d.str_inputToJSON()); await sleep(1500);
      beben_txt += '##BEBEN geladen gleich: ' + (stand() === vorher) + nz;
      walk(document);
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-haupt"]').click();
      await sleep(300);
    }
    // Strang über die Bedienung (Modell-Feld apptest.strang: {staebe: [Index in der Elementliste], lf, w0a, w0m, w0e,
    // eingabeart}): Stäbe selektieren, „Selektierte Stäbe editieren“ → Option 5, Dialog Elementlast ausfüllen, ok
    const strang = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).strang ?? null)};
    if (strang) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const C = await imp('/src/pages/cad_zustand.ts');
      const S = await imp('/src/pages/cad_select.ts');
      haupt.shadowRoot.getElementById('id_panel_CAD').click();
      await sleep(800);
      for (let i = 0; i < C.list.size; i++) { const o = C.list.getNext(i); o.multiSelected = strang.staebe.includes(i); }
      S.edit_selected_button();
      await sleep(500);
      const vor = haupt.shadowRoot.getElementById('id_dialog_edit_selected_staebe');
      vor.option = '5';
      await vor.updateComplete;
      vor._dialog_ok();
      await sleep(800);
      const el = haupt.shadowRoot.getElementById('id_dialog_elementlast');
      const es = el.shadowRoot;
      es.getElementById('id_lf').value = String(strang.lf);
      el.set_w0_eingabeart(strang.eingabeart ?? 0);
      es.getElementById('id_w0a').value = String(strang.w0a);
      es.getElementById('id_w0m').value = String(strang.w0m);
      es.getElementById('id_w0e').value = String(strang.w0e);
      es.getElementById('dialog_elementlast').close('ok');
      await sleep(800);
      walk(document);
      const tab = String.fromCharCode(9);
      for (let i = 0; i < C.list.size; i++) {
        const o = C.list.getNext(i);
        for (const l of o.elast ?? []) if (l.typ === 5) console.log('DBG Strang Stab ' + (i + 1) + tab + l.eingabeart + tab + l.w0a + tab + l.w0m + tab + l.w0e);
      }
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-haupt"]').click();
      await sleep(500);
    }
    // Spannglied über die Bedienung (Modell-Feld apptest.spannglied: {staebe: [Index in der Elementliste]}): Stäbe
    // selektieren, „Selektierte Stäbe editieren“ → Option 6, Dialog Spannglied mit der Vorbelegung, ok
    const sg_ui = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).spannglied ?? null)};
    if (sg_ui) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const C = await imp('/src/pages/cad_zustand.ts');
      const S = await imp('/src/pages/cad_select.ts');
      const G = await imp('/src/pages/spannglied.ts');
      haupt.shadowRoot.getElementById('id_panel_CAD').click();
      await sleep(800);
      for (let i = 0; i < C.list.size; i++) { const o = C.list.getNext(i); o.multiSelected = sg_ui.staebe.includes(i); }
      S.edit_selected_button();
      await sleep(500);
      const vor = haupt.shadowRoot.getElementById('id_dialog_edit_selected_staebe');
      vor.option = '6';
      await vor.updateComplete;
      vor._dialog_ok();
      await sleep(800);
      const dlg = haupt.shadowRoot.getElementById('id_dialog_spannglied');
      console.log('DBG Spannglied Dialog offen ' + dlg.shadowRoot.getElementById('dialog').open);
      if (sg_ui.verbund) {
        const wahl = dlg.shadowRoot.getElementById('id_sg_verbund');
        wahl.value = sg_ui.verbund;
        wahl.dispatchEvent(new Event('change'));
        await dlg.updateComplete;
      }
      dlg.schliessen(true);
      await sleep(500);
      console.log('DBG Spannglieder ' + JSON.stringify(G.spannglieder));
      haupt.shadowRoot.querySelector('sl-tab[panel="tab-haupt"]').click();
      await sleep(500);
    }
    haupt.shadowRoot.getElementById('rechnen').click();                  // setzt __d2beam_rechnet sofort, außer bei Eingabefehlern
    await sleep(100);
    // nichtlineare Rechnung läuft asynchron (Verlaufsdialog): warten, bis sie fertig ist; Fehlermeldungen am Ende
    // (AlertDialog, dialog.confirm-dialog) schließen, sonst wartet rechnen() darauf (Schließen gilt wie „ok“)
    // Ihr Text kommt als Zeile ##DIALOG an das Ende der Ergebnisse
    const dialoge = [];
    let kinematik = '';                                    // Zeilen ##KIN, KIN aus dem Dialog der Starrkörperbewegungen
    while (globalThis.__d2beam_rechnet) {
      const kin = document.querySelector('#id_kinematik_dialog[open]');
      if (kin) {
        const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/kinematik_dialog.ts'));
        const k = await import(url);
        const wahl = kin.querySelector('#kin_wahl');
        const nz = String.fromCharCode(10), tz = String.fromCharCode(9);
        const p1 = k.kinematik_dialog_stand().phase; await sleep(300);
        const p2 = k.kinematik_dialog_stand().phase;
        kin.querySelector('#kin_pause').click(); await sleep(100);
        const p3 = k.kinematik_dialog_stand().phase; await sleep(300);
        const p4 = k.kinematik_dialog_stand().phase;
        kinematik += '##KIN ' + k.kinematik_dialog_stand().kopf + ' | ' + k.kinematik_dialog_stand().einleitung + nz;
        kinematik += '##KIN läuft: ' + (p1 !== p2) + ', angehalten: ' + (p3 === p4) + nz;
        for (let i = 0; i < wahl.options.length; i++) {
          wahl.value = String(i); wahl.dispatchEvent(new Event('change'));
          const st = k.kinematik_dialog_stand();
          kinematik += '##KIN Figur ' + (i + 1) + ' Drehknoten: ' + (st.figur.drehknoten.join(' ') || '-') + ' | ' + st.hinweis + nz;
          for (const s of st.figur.staebe) kinematik += 'KIN' + tz + (i + 1) + tz + s.art + tz + [s.x1, s.z1, s.x2, s.z2, s.dx1, s.dz1, s.dx2, s.dz2].map((v) => v.toExponential(8)).join(tz) + nz;
        }
        kin.querySelector('#kin_ok').click();
      }
      for (const d of document.querySelectorAll('dialog.confirm-dialog[open]')) { dialoge.push(d.textContent.trim().replace(/\\s+/g, ' ')); d.close(); }
      await sleep(50);
    }
    await sleep(500);
    walk(document);
    const out = haupt.shadowRoot.getElementById('output').textContent;
    const resEl = haupt.shadowRoot.getElementById('id_results');
    const tab = String.fromCharCode(9), nl = String.fromCharCode(10);
    let txt = '';
    for (const node of resEl.querySelectorAll('p, table')) {
      if (node.tagName === 'P') txt += '## ' + node.innerText + nl;
      else for (const row of node.rows) txt += Array.from(row.cells).map(c => c.innerText.trim()).join(tab) + nl;
    }
    // Zeitverlauf: Zustand zu einzelnen Zeitpunkten wie in der Grafik (Modell-Feld apptest.zv_zeiten)
    const zeiten = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).zv_zeiten ?? [])};
    if (zeiten.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      const f = (x) => x.toFixed(6);
      for (const t of zeiten) {
        g.zv_zeitpunkt_setzen(t);
        await sleep(300);
        const w = g.zv_zustand_werte();
        const kasten = haupt.shadowRoot.querySelector('#id_kurve_grafik .zv_wert')?.textContent ?? '-';
        txt += '##ZV t = ' + f(w.t) + nl + '##ZV Kasten: ' + kasten + nl;
        w.knoten.forEach((k, i) => { txt += 'ZVK' + tab + (i + 1) + tab + k.map(f).join(tab) + nl; });
        w.stab.forEach((st, i) => { txt += 'ZVS' + tab + (i + 1) + tab + st.map(f).join(tab) + nl; });
        w.lager.forEach((l, i) => { txt += 'ZVL' + tab + (i + 1) + tab + l.map(f).join(tab) + nl; });
        (w.federn ?? []).forEach((fe) => { txt += 'ZVF' + tab + fe.name + tab + f(fe.s) + tab + f(fe.F) + tab + fe.zustand + tab + (fe.klasse || '-') + nl; });
      }
    }
    // Diagramme der Zeitverlaufskurve je Auswahl unten (Modell-Feld apptest.kraft_bild): Anzahl der Tafeln und Legende
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).kraft_bild)}) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const wahl = haupt.shadowRoot.querySelector('#id_kurve_grafik .zv_unten');
      for (const w of ['u', 'KF']) {
        if (![...wahl.options].some(o => o.value === w)) continue;
        wahl.value = w; wahl.dispatchEvent(new Event('change')); await sleep(300);
        const svg = haupt.shadowRoot.querySelector('#id_kurve_grafik .kurve_bild svg');
        const legende = [...svg.querySelectorAll('text[font-size="13"][text-anchor="start"]')].map(e => e.textContent).join(' ');
        txt += '##KRAFTBILD ' + w + ': Linien=' + svg.querySelectorAll('polyline').length + ' Marken=' + svg.querySelectorAll('.zv_marke').length + ' ' + legende + nl;
      }
    }
    // Stoßkörper wie gezeichnet (Modell-Feld apptest.stoss_bild: Zeitpunkte): t, Maßstab, Berührpunkt x z, Knoten x z
    const stosszeiten = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).stoss_bild ?? [])};
    if (stosszeiten.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      for (const t of stosszeiten) {
        const w = g.stoss_bild_werte(t);
        txt += 'STB' + tab + (w ? [w.t, w.massstab, w.x, w.z, w.kx, w.kz].map((v) => v.toExponential(8)).join(tab) : '-') + nl;
      }
    }
    // Achsen der Zeitverlaufsdiagramme (Modell-Feld apptest.achsen: Zeitpunkte), je Auswahl unten: Pfeile und y der Marke
    // auf der ersten Kurve des unteren Diagramms zu den Zeitpunkten (SVG, nach unten größer)
    const achszeiten = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).achsen ?? [])};
    if (achszeiten.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      const wahl = haupt.shadowRoot.querySelector('#id_kurve_grafik .zv_unten');
      for (const w of [...wahl.options].map(o => o.value)) {
        wahl.value = w; wahl.dispatchEvent(new Event('change')); await sleep(200);
        const svg = haupt.shadowRoot.querySelector('#id_kurve_grafik .kurve_bild svg');
        const pfeile = [...svg.querySelectorAll('.achs_pfeil')].map(e => e.dataset.richtung).join(',');
        const unterste = (w === 'Kw') ? 2 : 1;                 // Kw: zwei Kurven unten, die erste ist der Körper
        const y = [];
        for (const t of achszeiten) {
          g.zv_zeitpunkt_setzen(t); await sleep(100);
          const marken = [...svg.querySelectorAll('.zv_marke')];
          y.push(marken[marken.length - unterste].getAttribute('cy'));
        }
        txt += 'ACHSEN' + tab + w + tab + pfeile + tab + y.join(tab) + nl;
      }
    }
    // Wandernde Last (Modell-Feld apptest.wander): je Lastrichtung und Fahrweg rechnen und den Wert jeder gesuchten Größe in jeder Laststellung
    // mit der Ordinate η vergleichen. Zeile WANDER: Richtung, Fahrweg, Nummer der Einflusslinie, Stellungen, größte Abweichung, größtes |η|, Stelle
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).wander)}) {
      const id = (x) => haupt.shadowRoot.getElementById(x);
      id('id_panel_grafik').click();
      await sleep(1500);
      const laden = (datei) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/' + datei)));
      const e = await laden('einflusslinien.ts');
      const l = await laden('einfluss_lasten.ts');
      const w = await laden('wanderlast.ts');
      const a = await laden('wanderlast_anzeige.ts');
      const stand = () => JSON.stringify(e.einfluss_ergebnisse.map(linie => linie.map(s => s.abschnitte)));
      const vorher = stand();
      const wahl = id('id_select_lastrichtung');
      for (const art of ['vertikal', 'horizontal', 'senkrecht']) {
        wahl.value = art; wahl.dispatchEvent(new Event('change'));
        const wege = l.fahrwege_bilden(e.einfluss_ergebnisse[0], art).length;
        for (let weg = 0; weg < wege; weg++) {
          await a.wander_starten(weg);
          const last = w.wanderlast;
          if (!last || last.art !== art || last.weg_nr !== weg) { txt += '##WANDER kein Ergebnis: ' + art + ' ' + weg + nl; continue; }
          for (let nr = 0; nr < e.einfluss_liste.length; nr++) {
            let ab = 0, groesste = 0, ort = '-';
            for (const s of last.stellungen) {
              const abschnitte = e.einfluss_ergebnisse[nr].find(q => q.stab.obj === s.stab.obj).abschnitte;
              const n = abschnitte.length;
              let eta;
              if (s.knoten === 1) eta = abschnitte[0][0][art];
              else if (s.knoten === 2) eta = abschnitte[n - 1][abschnitte[n - 1].length - 1][art];
              else {
                const elastisch = abschnitte.slice(1, n - 1);        // ohne die starren Enden
                let k = -1;
                if (s.links) k = elastisch.findIndex(p => Math.abs(p[p.length - 1].x - s.x) < 1e-6);
                if (k < 0) k = elastisch.findIndex(p => s.x >= p[0].x - 1e-6 && s.x < p[p.length - 1].x - 1e-6);
                if (k < 0) k = elastisch.length - 1;
                eta = e.eta_im_abschnitt(elastisch[k], art, s.x);
              }
              const wert = w.wander_wert(last, e.einfluss_liste[nr], s);
              groesste = Math.max(groesste, Math.abs(eta));
              if (!(Math.abs(wert - eta) <= ab)) { ab = Math.abs(wert - eta); ort = 'Stab ' + s.stab.elNo + ' x = ' + s.x.toFixed(3); }
            }
            txt += ['WANDER', art, weg, nr + 1, last.stellungen.length, ab.toExponential(3), groesste.toExponential(3), ort].join(tab) + nl;
          }
        }
      }
      txt += '##WANDER Einflusslinien danach gleich: ' + (stand() === vorher) + nl;
      txt += '##WANDER Kasten offen: ' + !!id('id_wander_box');
      id('rechnen').click(); await sleep(2000);
      txt += ', nach neuer Rechnung: ' + !!id('id_wander_box') + nl;
    }
    // dynamische Eigenformen wie gezeichnet (Modell-Feld apptest.eigenform_grafik: [n, …]): Maßstab und Punkte
    const efg = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).eigenform_grafik ?? [])};
    if (efg.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      for (const n of efg) {
        const w = g.dyn_eigenform_werte(n);
        txt += '##EFG ' + n + ' max = ' + w.max.toExponential(8) + nl;
        w.punkte.forEach((p) => { txt += 'EFG' + tab + n + tab + p[0] + tab + p.slice(1).map((v) => v.toExponential(8)).join(tab) + nl; });
      }
    }
    // Verformungsfiguren wie gezeichnet (Modell-Feld apptest.figuren: ['zeitverlauf', 'statisch:2', …], nach dem Doppelpunkt
    // der Lastfall wie in der Auswahl der Grafik): Maßstab und Punkte
    const figuren = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).figuren ?? [])};
    if (figuren.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      for (const art of figuren) {
        const [figur, lastfall] = art.split(':');
        const w = g.figur_werte(figur, Number(lastfall ?? 1));
        txt += '##FIGUR ' + art + ' Maßstab = ' + w.massstab.toExponential(8) + nl;
        w.starr.forEach((p) => { txt += 'FIGS' + tab + art + tab + p[0] + tab + p[1] + tab + p.slice(2).map((v) => v.toExponential(8)).join(tab) + nl; });
        w.punkte.forEach((p) => { txt += 'FIG' + tab + art + tab + p[0] + tab + p.slice(1).map((v) => v.toExponential(8)).join(tab) + nl; });
      }
    }
    // Bauzustände (Modell-Feld apptest.bau_grafik: [[Kombination, Zuwachs], …]): Grafik zeichnen, Werte ausgeben
    const bau = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).bau_grafik ?? [])};
    if (bau.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      const f = (x) => Number.isFinite(x) ? x.toFixed(4) : '-';
      for (const [k, zw] of bau) {
        txt += '##BAU K' + k + (zw ? ' Zuwachs' : ' gesamt') + nl;
        try {
          const w = g.bau_grafik_werte(k, zw);
          w.stab.forEach((st, i) => { txt += 'BAUS' + tab + (i + 1) + tab + st + tab + (w.M[i].length ? w.M[i].map(f).join(tab) : '-' + tab + '-') + tab + f(w.verf[i]) + nl; });
          w.lager.forEach((l) => { txt += 'BAUL' + tab + l + nl; });
        } catch (e) { txt += 'BAU Ausnahme: ' + e + nl; }
      }
    }
    // Schichtenstab Zustand II (Modell-Feld apptest.zustand2): Anzeige-Schalter wie im Bedienfeld, gilt für hs und sp
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).zustand2)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/schichtenstab.ts'));
      (await import(url)).schicht_optionen.gerissen = true;
    }
    // Spannungen im Schichtenstab (Modell-Feld apptest.sp: [[Element, x], …], Lastfall 1, oder
    // [Element, x, Kombination, Ausgangszustand]: Zuwachs, 0 = gesamt):
    // SP Element x σo σu σs(1. Lage) Nulllinie[m] konvergiert gerissen fließt w[mm] s_r[mm] (w, s_r: Zuggurt der 1. Lage)
    const sp = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).sp ?? [])};
    if (sp.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      const f = (x) => x === null || x === undefined ? '-' : x.toFixed(6);
      for (const [iel, x, k = 1, vor = 0] of sp) {
        const r = g.sp_an_stelle(iel - 1, x, k - 1, vor - 1);
        if (!r) { txt += 'SP' + tab + iel + tab + x + tab + 'keine' + nl; continue; }
        const zs = r.zustand;
        txt += 'SP' + tab + iel + tab + f(x) + tab + [r.so, r.su, r.stahl[0]?.s, zs?.nulllinie].map(f).join(tab) + tab +
          (zs ? (zs.konvergiert ? 1 : 0) : '-') + tab + (zs ? (zs.riss_von !== null ? 1 : 0) : '-') + tab + (r.stahl[0]?.fliesst ? 1 : 0) + tab + f(r.stahl[0]?.w) + tab + f(r.stahl[0]?.sr) + nl;
      }
    }
    // Laststufen zeigen (Modell-Feld apptest.stufen: [Kombination, Element, x]): σ_p des Spannglieds je Stufe, am Ende
    // wieder der Endzustand. STUFE i λ σ_p σ_p0
    const stufen = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).stufen ?? null)};
    if (stufen) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const S = await imp('/src/pages/nl_stufen.ts');
      const g = await imp('/src/pages/grafik.ts');
      const [k, iel, x] = stufen;
      const n = S.stufen_anzahl(k - 1);
      for (const i of [...Array(n).keys(), n - 1]) {
        S.stufe_zeigen(k - 1, i);
        const st = g.sp_an_stelle(iel - 1, x, k - 1).stahl.find((r) => r.spann);
        txt += 'STUFE' + tab + i + tab + S.stufe_lambda(k - 1, i).toFixed(6) + tab + st.s.toFixed(4) + tab + st.s0.toFixed(4) + nl;
      }
    }
    // Spannglied ohne Verbund, Art B: Ableitung der Verlängerung gegen den Differenzenquotienten (Modell-Feld
    // apptest.spann_ableitung), an einem erfundenen Zustand. ABLEITUNG größter Fehler, größter Wert
    if (${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).spann_ableitung ?? false)}) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const S = await imp('/src/pages/rechnen_system.ts');
      const u = Array.from({ length: S.neq }, (_, i) => 0.01 * Math.sin(1.7 * i + 0.3));
      let fehler = 0, groesster = 0;
      for (const e of S.el) {
        if (!e.isActive || !e.verlaengerung_geometrisch) continue;
        const h = e.verlaengerung_geometrisch(u).h;
        for (let j = 0; j < e.neqeG; j++) {
          if (e.lm[j] < 0) continue;
          const plus = u.slice(), minus = u.slice();
          plus[e.lm[j]] += 1e-6; minus[e.lm[j]] -= 1e-6;
          const dq = (e.verlaengerung_geometrisch(plus).delta - e.verlaengerung_geometrisch(minus).delta) / 2e-6;
          fehler = Math.max(fehler, Math.abs(dq - h[j])); groesster = Math.max(groesster, Math.abs(h[j]));
        }
      }
      txt += 'ABLEITUNG' + tab + fehler.toExponential(4) + tab + groesster.toExponential(4) + nl;
    }
    // Hauptspannungen im Schichtenstab (Modell-Feld apptest.hs: [[Element, x, Anzahl Höhen], …], Lastfall 1)
    const hs = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).hs ?? [])};
    if (hs.length > 0) {
      haupt.shadowRoot.getElementById('id_panel_grafik').click();
      await sleep(1500);
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/grafik.ts'));
      const g = await import(url);
      const f = (x) => x.toFixed(6);
      for (const [iel, x, nz] of hs) {
        const r = g.hs_an_stelle(iel - 1, x, 0, nz);
        if (!r) { txt += 'HS' + tab + iel + tab + x + tab + 'keine' + nl; continue; }
        r.p.forEach((p, k) => { txt += 'HS' + tab + iel + tab + f(x) + tab + (k + 1) + tab + [p.zbar, p.sx, p.tau, p.s1, p.s2, p.theta * 180 / Math.PI].map(f).join(tab) + tab + (p.biegeriss ? 1 : 0) + nl; });
      }
    }
    // Bauzustände (Modell-Feld apptest.spann_zuwachs: [[Kombination, Ausgangszustand], …]): Zuwachs der Spannglieder in der Phase,
    // SPZW Spannglied Element x σp0 Δσp,c+s Δσp,r σp
    const spzw = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).spann_zuwachs ?? [])};
    if (spzw.length > 0) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/ausgabe_schicht.ts'));
      const g = await import(url);
      for (const [k, vor] of spzw) {
        for (const t of g.spann_tabellen_zuwachs(k - 1, vor - 1, true, true, 3)) {
          for (const z of t.zeilen) txt += 'SPZW' + tab + t.name + tab + z.elem + tab + [z.x, z.s0, z.cs, z.pr, z.sp].map((v) => v.toFixed(4)).join(tab) + nl;
        }
      }
    }
    // Antwortspektrum (Modell-Feld apptest.spektrum: [{id, p, r, T: […]}, …]; ohne id das aus der Datei gelesene Spektrum):
    // SPK id r T S_d[m/s²]; dazu SPKD = Eintrag für die Datei nach dem Einlesen
    const spk = ${JSON.stringify((JSON.parse(inhalt).apptest ?? {}).spektrum ?? [])};
    if (spk.length > 0) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const L = await imp('/src/pages/spektren/liste.ts');
      const A = await imp('/src/pages/antwortspektrum.ts');
      txt += 'SPKD' + tab + JSON.stringify(A.antwortspektrum_fuer_datei() ?? null) + nl;
      for (const e of spk) {
        for (const T of e.T) {
          const v = e.id ? L.spektrum_zu(e.id).sd(T, e.p, e.r) : A.sd_gewaehlt(T, e.r);
          txt += 'SPK' + tab + (e.id ?? 'datei') + tab + e.r + tab + T + tab + v.toFixed(6) + nl;
        }
      }
    }
    // Ersatzkraftverfahren (Modell-Feld apptest.lastfall_e): Lasten des angelegten Lastfalls E ausgeben
    // (LFE nr anzahl Bezeichnung Kategorie; LFE1K cad-Knoten lf Px Pz; LFE1S Stab-ID lf xe Px Pz stabbezug), zweite
    // Rechnung (Lastfall bleibt, Meldung „enthält schon“, LFE2…), dann die Ergebnisse (mit der Statik) anhängen
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).lastfall_e)}) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const C = await imp('/src/pages/cad_zustand.ts');
      const A = await imp('/src/pages/antwortspektrum.ts');
      const tabLf = haupt.shadowRoot.getElementById('id_lastfaelle_tabelle');
      const lfe = () => {
        const n = A.antwortspektrum.ersatz_lf;
        let t = 'LFE' + tab + n + tab + haupt.shadowRoot.getElementById('id_button_nlastfaelle').getValue() + tab
          + (n > 0 ? tabLf.get_wert(n, 1) + tab + tabLf.get_wert(n, 2) : '-') + nl;
        const nz = A.antwortspektrum.ersatz_lf_z;
        if (nz > 0) t += 'LFEZ' + tab + nz + tab + tabLf.get_wert(nz, 1) + tab + tabLf.get_wert(nz, 2) + nl;
        return t;
      };
      const dump = (tag) => {
        let t = '';
        for (const o of C.list) {
          if (o.elTyp === 3) t += tag + 'K' + tab + o.index1 + tab + o.knlast.lf + tab + o.knlast.Px.toFixed(6) + tab + o.knlast.Pz + nl;
          else if (o.elTyp === 2) for (const e of o.elast) if (e.typ === 1) t += tag + 'S' + tab + o.ID + tab + e.lastfall + tab + e.xe + tab + e.Px.toFixed(6) + tab + e.Pz + tab + e.stabbezug + nl;
        }
        return t;
      };
      txt += lfe() + dump('LFE1');
      haupt.shadowRoot.getElementById('rechnen').click();
      await sleep(100);
      while (globalThis.__d2beam_rechnet) await sleep(50);
      await sleep(500);
      walk(document);
      txt += 'LFE2MELDUNG' + tab + (resEl.innerText.includes('enthält schon diese Ersatzkräfte') ? 1 : 0) + nl + lfe() + dump('LFE2');
      // statisch + Erdbeben: die Statik mit dem Lastfall E steht schon in den Ergebnissen
      txt += '=====STATISCH=====' + nl;
      for (const node of haupt.shadowRoot.getElementById('id_results').querySelectorAll('p, table')) {
        if (node.tagName === 'P') txt += '## ' + node.innerText + nl;
        else for (const row of node.rows) txt += Array.from(row.cells).map(c => c.innerText.trim()).join(tab) + nl;
      }
    }
    // multimodales Antwortspektrum (Modell-Feld apptest.multimodal): Werte mit voller Genauigkeit
    // MMF n T Sd Γ M* q; MMK Knoten E(u w φ); MML Knoten E(Ax' Az' My); MMS Stab E(Na Va Ma Ne Ve Me); MMV E(ΣAx) E(ΣAz);
    // MMH Stab x max min (Momentenhüllkurve wie gezeichnet, Grafik vorher geöffnet); MMFEHLER, MMHINWEIS
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).multimodal)}) {
      const imp = async (teil) => import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes(teil)));
      const R = await imp('/src/pages/rechnen_ergebnisse.ts');
      const e = R.mm_erg;
      const f = (x) => x === null ? '-' : Number(x).toExponential(9);
      if (!e) txt += 'MMFEHLER' + tab + 'kein Ergebnis' + nl;
      else {
        txt += 'MMFEHLER' + tab + (e.fehler || '-') + nl;
        for (const h of e.hinweise) txt += 'MMHINWEIS' + tab + h + nl;
        for (const fo of e.formen) txt += 'MMF' + tab + (fo.n + 1) + tab + [fo.T, fo.Sd, fo.Gamma, fo.meff, fo.q].map(f).join(tab) + nl;
        e.knoten.forEach((k, i) => { txt += 'MMK' + tab + (i + 1) + tab + k.map(f).join(tab) + nl; });
        e.lager.forEach((l, i) => { if (l.some((x) => x !== null)) txt += 'MML' + tab + (i + 1) + tab + l.map(f).join(tab) + nl; });
        e.stab.forEach((st, i) => { txt += 'MMS' + tab + (i + 1) + tab + st.map(f).join(tab) + nl; });
        txt += 'MMV' + tab + f(e.Vx) + tab + f(e.Vz) + nl;
        txt += 'MMSTATIK' + tab + (e.statik ? e.statik.name : '-') + nl;
        // MMHE Stab x E(N V M) der Hüllkurve am Anfang und in der Mitte (kombiniert, wenn mit z)
        e.huelle.forEach((h, i) => { if (h.x.length > 0) for (const p of [0, Math.floor((h.x.length - 1) / 2)]) txt += 'MMHE' + tab + (i + 1) + tab + [h.x[p], ...h.E[p]].map(f).join(tab) + nl; });
        // Vertikalkomponente: MMZFEHLER, MMZF wie MMF, MMZS/MMXS Stab E aus z bzw. x allein, MMZV/MMXV Fußschub
        if (e.z) {
          txt += 'MMZFEHLER' + tab + (e.z.fehler || '-') + tab + f(e.z.qv ?? NaN) + tab + (e.kombination ?? '-') + nl;
          for (const fo of e.z.formen) txt += 'MMZF' + tab + (fo.n + 1) + tab + [fo.T, fo.Sd, fo.Gamma, fo.meff, fo.q].map(f).join(tab) + nl;
          if (!e.z.fehler) {
            e.z.stab.forEach((st, i) => { txt += 'MMZS' + tab + (i + 1) + tab + st.map(f).join(tab) + nl; });
            e.ex.stab.forEach((st, i) => { txt += 'MMXS' + tab + (i + 1) + tab + st.map(f).join(tab) + nl; });
            txt += 'MMZV' + tab + f(e.z.Vx) + tab + f(e.z.Vz) + nl + 'MMXV' + tab + f(e.ex.Vx) + tab + f(e.ex.Vz) + nl;
          }
        }
        haupt.shadowRoot.getElementById('id_panel_grafik').click();
        await sleep(1500);
        const g = await imp('/src/pages/grafik.ts');
        for (const l of g.as_huelle_werte(2)) l.x.forEach((x, p) => { txt += 'MMH' + tab + (l.ielem + 1) + tab + [x, l.max[p], l.min[p]].map(f).join(tab) + nl; });
      }
    }
    // Verschiebungen und Stockwerksverschiebung (Modell-Feld apptest.stockwerk), je Verfahren (E = Ersatzkraft,
    // M = multimodal): VS<v> q_d ν α Fehler T_1 T_C Grenzfaktor; VS<v>EB z d_e d_s Knoten d_s,el begrenzt; VS<v>GS z_unten z_oben h d_r Wert ok P_tot V_tot θ d_r,el begrenzt; VS<v>MAX d_s Knoten;
    // VS<v>FAKTOR θ_max 1/(1 − θ_max) bzw. 1; VS<v>HINWEIS
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).stockwerk)}) {
      const R = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/rechnen_ergebnisse.ts')));
      const f = (x) => Number(x).toExponential(9);
      for (const [v, e] of [['E', R.ersatz_erg?.verschiebung], ['M', R.mm_erg?.verschiebung]]) {
        if (!e) { txt += 'VS' + v + tab + '-' + nl; continue; }
        txt += 'VS' + v + tab + [e.qd, e.nu, e.alpha].map(f).join(tab) + tab + (e.fehler || '-') + tab + [e.T1, e.TC, e.el_faktor].map(f).join(tab) + nl;
        for (const eb of e.ebenen) txt += 'VS' + v + 'EB' + tab + [eb.z, eb.de, eb.ds].map(f).join(tab) + tab + eb.knoten.map((k) => k + 1).join(',') + tab + f(eb.ds_el) + tab + (eb.begrenzt ? 1 : 0) + nl;
        for (const g of e.geschosse) txt += 'VS' + v + 'GS' + tab + [e.ebenen[g.unten].z, e.ebenen[g.oben].z, g.h, g.dr, g.wert].map(f).join(tab) + tab + (g.ok ? 1 : 0) + tab + [g.P, g.V, g.theta, g.dr_el].map(f).join(tab) + tab + (g.begrenzt ? 1 : 0) + nl;
        txt += 'VS' + v + 'MAX' + tab + f(e.ds_max) + tab + (e.ds_max_knoten + 1) + nl;
        txt += 'VS' + v + 'FAKTOR' + tab + f(e.theta_max) + tab + f(e.faktor) + nl;
        for (const h of e.hinweise) txt += 'VS' + v + 'HINWEIS' + tab + h + nl;
      }
    }
    // Berechnungsart Zeitintegration (Modell-Feld apptest.zv_umschalten): auf „dynamisch (modal)“ und zurück schalten,
    // Eingabe speichern und wieder laden; die Eingaben müssen gleich bleiben, sichtbar ist nur das Passende
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).zv_umschalten)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const id = (x) => haupt.shadowRoot.getElementById(x);
      const zvs = id('id_zeitverlauf').shadowRoot;
      const stand = () => { const j = JSON.parse(d.str_inputToJSON()); return JSON.stringify([j.stadyn, j.zeitverlauf]); };
      const waehlen = async (w) => { id('id_stadyn').value = w; id('id_stadyn').dispatchEvent(new Event('change', { bubbles: true })); await sleep(500); };
      const sicht = () => 'Zeitverlauf=' + !id('id_block_zeitverlauf').hidden + ' K-K_G=' + !id('id_block_dyn_N').hidden
        + ' Normierung=' + !zvs.getElementById('id_normierung').closest('p').hidden + ' Schalter=' + !zvs.querySelector('sl-checkbox').hidden;
      const vorher = stand();
      txt += '##UMSCHALTEN 3: ' + sicht() + nl;
      await waehlen('1');
      txt += '##UMSCHALTEN 1: ' + sicht() + nl;
      txt += '##UMSCHALTEN zeitverlauf gleich: ' + (JSON.stringify(JSON.parse(vorher)[1]) === JSON.stringify(JSON.parse(stand())[1])) + nl;
      await waehlen('3');
      txt += '##UMSCHALTEN zurück gleich: ' + (stand() === vorher) + nl;
      // Normalkraft (K − K_G) nur bei Th. II. Ordnung, Nummer nur mit gewähltem Zustand
      const setze_wahl = async (x, w) => { id(x).value = w; id(x).dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); };
      const nummer = () => !id('id_block_dyn_N').hidden && !id('id_block_dyn_N_nr').hidden;
      await setze_wahl('id_THIIO', '1');
      let th2 = 'K-K_G=' + !id('id_block_dyn_N').hidden + ' Nr=' + nummer();
      await setze_wahl('id_dyn_N_art', 'kombination');
      th2 += ' Nr=' + nummer() + ' ' + [...id('id_block_dyn_N_nr').querySelectorAll('label span')].filter(s => !s.hidden).map(s => s.textContent).join(',');
      txt += '##UMSCHALTEN Th. II. O.: ' + th2 + nl;
      await setze_wahl('id_dyn_N_art', 'keiner'); await setze_wahl('id_THIIO', '0');
      const datei = d.str_inputToJSON();
      await waehlen('0');
      d.read_daten(datei);
      await sleep(1000);
      txt += '##UMSCHALTEN geladen gleich: ' + (stand() === vorher) + ', ' + sicht() + nl;
      // Dialog öffnen und mit ok schließen: Werte bleiben gleich
      const zv = id('id_zeitverlauf');
      await zv._oeffnen(); await sleep(300);
      zv._ok(); await sleep(300);
      txt += '##UMSCHALTEN Dialog gleich: ' + (stand() === vorher) + nl;
      id('rechnen').click(); await sleep(3000); walk(document);
    }
    // Dialog Stoßkörper (Modell-Feld apptest.stoss_dialog): mit ok bleibt die Eingabe gleich, eine Vorlage füllt die Felder,
    // Abbrechen verwirft sie, eine falsche Eingabe wird nicht übernommen
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).stoss_dialog)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const st = haupt.shadowRoot.getElementById('id_stosskoerper');
      const feld = (x) => st.shadowRoot.getElementById(x);
      const stand = () => JSON.stringify(JSON.parse(d.str_inputToJSON()).zeitverlauf.stoss);
      const vorher = stand();
      await st._oeffnen(); await sleep(300);
      txt += '##STOSS Vergleich: ' + feld('id_stoss_vergleich').textContent.trim() + ', Bild=' + !!feld('id_stoss_bild') + nl;
      st._ok(); await sleep(300);
      txt += '##STOSS Dialog gleich: ' + (stand() === vorher) + nl;
      await st._oeffnen(); await sleep(300);
      feld('id_stoss_vorlage').value = 'pkw'; feld('id_stoss_vorlage').dispatchEvent(new Event('change', { bubbles: true })); await sleep(300);
      txt += '##STOSS Vorlage Pkw: Masse=' + feld('id_stoss_masse').value + ' v0=' + feld('id_stoss_v0').value + ' Knoten=' + feld('id_stoss_knoten').value
        + ' Zeilen=' + feld('id_stoss_punkte').value.split(nl).length + '; ' + feld('id_stoss_vergleich').textContent.trim() + nl;
      st._abbruch(); await sleep(300);
      txt += '##STOSS Abbrechen gleich: ' + (stand() === vorher) + nl;
      await st._oeffnen(); await sleep(300);
      feld('id_stoss_masse').value = '0'; st._ok(); await sleep(300);
      txt += '##STOSS Masse 0 abgewiesen: ' + (stand() === vorher && feld('dialog_stoss').open) + nl;
      st._abbruch(); await sleep(300);
    }
    // Dialog Zeitverlauf mit zentralen Differenzen (Modell-Feld apptest.zentral_dialog): sichtbare Felder je Verfahren, mit ok
    // bleibt die Eingabe gleich, mit „Δt automatisch“ gilt das ausgeblendete Feld Δt nicht
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).zentral_dialog)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      const feld = (x) => zv.shadowRoot.getElementById(x);
      const sichtbar = (x) => !feld(x).closest('[hidden]');
      const stand = () => JSON.stringify(JSON.parse(d.str_inputToJSON()).zeitverlauf);
      const waehlen = async (wert) => { feld('id_verfahren').value = wert; feld('id_verfahren').dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); };
      const felder = () => 'dt=' + sichtbar('id_dt') + ' auto=' + sichtbar('id_dt_auto') + ' alpha=' + sichtbar('id_hht_alpha') + ' beta=' + sichtbar('id_newmark_beta');
      const vorher = stand();
      await zv._oeffnen(); await sleep(300);
      txt += '##ZENTRAL offen: ' + felder() + nl;
      zv._ok(); await sleep(300);
      txt += '##ZENTRAL Dialog gleich: ' + (stand() === vorher) + nl;
      await zv._oeffnen(); await sleep(300);
      feld('id_dt_auto').click(); await sleep(300);
      txt += '##ZENTRAL automatisch: ' + felder() + nl;
      await waehlen('hht');
      txt += '##ZENTRAL HHT: ' + felder() + nl;
      await waehlen('zentral');
      feld('id_dt').value = ''; zv._ok(); await sleep(300);
      const z = JSON.parse(stand());
      txt += '##ZENTRAL ohne dt: verfahren=' + z.verfahren + ' dt_auto=' + z.dt_auto + ' dt=' + z.dt + '; ' + zv.shadowRoot.querySelector('p.info').textContent.trim().replace(/\\s+/g, ' ') + nl;
      await zv._oeffnen(); await sleep(300);
      feld('id_dt_auto').click(); feld('id_dt').value = '0'; await sleep(200); zv._ok(); await sleep(300);
      txt += '##ZENTRAL dt 0 abgewiesen: ' + (JSON.parse(stand()).dt === z.dt && feld('dialog_zeitverlauf').open) + nl;
      zv._abbruch(); await sleep(300);
    }
    // Dialog Zeitverlauf, dargestellte Kraft (Modell-Feld apptest.kraft_dialog): mit ok gleich, Knoten ohne ID abgewiesen, Auswahl gespeichert
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).kraft_dialog)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      const feld = (x) => zv.shadowRoot.getElementById(x);
      const stand = () => JSON.stringify(JSON.parse(d.str_inputToJSON()).zeitverlauf);
      const vorher = stand();
      await zv._oeffnen(); await sleep(300);
      txt += '##KRAFTDIALOG Knoten versteckt: ' + !!feld('id_kraft_knoten').closest('[hidden]') + ', Kontaktkraft versteckt: ' + zv.shadowRoot.querySelector('#id_kraft_anzeige option[value="stoss"]').hidden + nl;
      zv._ok(); await sleep(300);
      txt += '##KRAFTDIALOG gleich: ' + (stand() === vorher) + nl;
      await zv._oeffnen(); await sleep(300);
      feld('id_kraft_anzeige').value = 'knoten'; feld('id_kraft_anzeige').dispatchEvent(new Event('change', { bubbles: true })); await sleep(300);
      txt += '##KRAFTDIALOG Knoten sichtbar: ' + !feld('id_kraft_knoten').closest('[hidden]') + nl;
      zv._ok(); await sleep(300);
      txt += '##KRAFTDIALOG ohne Knoten abgewiesen: ' + (stand() === vorher && feld('dialog_zeitverlauf').open) + nl;
      feld('id_kraft_knoten').value = '2'; feld('id_kraft_richtung').value = '0'; zv._ok(); await sleep(300);
      const z = JSON.parse(stand());
      txt += '##KRAFTDIALOG gespeichert: ' + z.kraft_anzeige + ' ' + z.kraft_knoten + ' ' + z.kraft_richtung + nl;
    }
    // kurze Ausgabe und Export des Zeitverlaufs (Modell-Feld apptest.zv_export): Knöpfe CSV und JSON mit abgefangenem
    // Speichern-Dialog, danach Dialog Zeitverlauf: Zeile „jeder k-te Zeitschritt“ nur mit ausführlichen Tabellen
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).zv_export)}) {
      const suche = (root) => { const f = root.querySelector('.zv_export'); if (f) return f; for (const e of root.querySelectorAll('*')) if (e.shadowRoot) { const g = suche(e.shadowRoot); if (g) return g; } return null; };
      const alt = window.showSaveFilePicker;
      for (const b of suche(document).querySelectorAll('button')) {
        let datei = null, name = '';
        window.showSaveFilePicker = async (o) => { name = o.suggestedName; return { createWritable: async () => ({ write: async (x) => { datei = x; }, close: async () => {} }) }; };
        b.click(); await sleep(400);
        const inhalt_datei = await datei.text();
        txt += '##EXPORT ' + b.textContent + ' ' + name + nl;
        if (b.textContent === 'JSON') txt += '##JSON ' + inhalt_datei + nl;
        else {
          const zeilen = inhalt_datei.trim().split(nl).map(r => r.trim());
          txt += '##CSV Zeilen ' + zeilen.length + nl;
          for (const r of zeilen) txt += '##CSV ' + r + nl;
        }
      }
      window.showSaveFilePicker = alt;
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      const feld = (x) => zv.shadowRoot.getElementById(x);
      const stand = () => JSON.parse(d.str_inputToJSON()).zeitverlauf;
      const vorher = JSON.stringify(stand());
      await zv._oeffnen(); await sleep(300);
      txt += '##KURZDIALOG k versteckt: ' + !!feld('id_tabelle_k').closest('[hidden]') + nl;
      zv._ok(); await sleep(300);
      txt += '##KURZDIALOG gleich: ' + (JSON.stringify(stand()) === vorher) + nl;
      await zv._oeffnen(); await sleep(300);
      feld('id_tabellen_voll').click(); await sleep(300);
      txt += '##KURZDIALOG k sichtbar: ' + !feld('id_tabelle_k').closest('[hidden]') + nl;
      zv._ok(); await sleep(300);
      txt += '##KURZDIALOG gespeichert: ' + stand().tabellen_voll + nl;
    }
    // Hilfe zur Rayleigh-Dämpfung im Dialog Zeitverlauf (Modell-Feld apptest.rayleigh_hilfe)
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).rayleigh_hilfe)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/dateien.ts'));
      const d = await import(url);
      const url_r = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/rayleigh_diagramm.ts'));
      const r = await import(url_r);
      const zv = haupt.shadowRoot.getElementById('id_zeitverlauf');
      const hilfe = zv.shadowRoot.getElementById('id_rayleigh_hilfe');
      const feld = (x) => hilfe.shadowRoot.getElementById(x);
      const setze = async (x, w) => { feld(x).value = w; feld(x).dispatchEvent(new Event('input')); await sleep(50); };
      const zeige = (text) => {
        const punkte = hilfe.shadowRoot.querySelectorAll('circle').length;
        txt += '##RAYLEIGH ' + text + ': ' + ['alpha', 'beta', 'f1', 'f2', 'xi1', 'xi2'].map(x => x + '=' + feld('id_r_' + x).value).join(' ') + ' punkte=' + punkte + nl;
        for (const z of hilfe.shadowRoot.querySelectorAll('.eigen tr')) txt += '##RAYLEIGH_EIGEN ' + text + ' ' + [...z.children].map(c => c.textContent).join(' ') + nl;
      };
      await zv._oeffnen(); await sleep(300);
      txt += '##RAYLEIGH_ZU ' + !hilfe.shadowRoot.querySelector('details').open + nl;
      hilfe.shadowRoot.querySelector('summary').click(); await sleep(200);
      zeige('start');
      await setze('id_r_f1', '0.5'); await setze('id_r_f2', '50'); await setze('id_r_xi1', '5'); await setze('id_r_xi2', '5'); zeige('gleich');
      await setze('id_r_xi1', '30'); await setze('id_r_xi2', '20'); zeige('verschieden');
      const a = Number(feld('id_r_alpha').value), b = Number(feld('id_r_beta').value);
      txt += '##RAYLEIGH_KURVE ' + [0.2, 6.14, 20].map(f => r.rayleigh_xi(a, b, f)).join(' ') + nl;
      await setze('id_r_xi2', '0.1');
      txt += '##RAYLEIGH_NEGATIV ' + !feld('id_r_fehler').hidden + nl;
      await setze('id_r_alpha', '0.4'); await setze('id_r_beta', '0.001'); zeige('beiwerte');
      feld('id_r_uebernehmen').click(); await sleep(100);
      zv._ok(); await sleep(300);
      const z = JSON.parse(d.str_inputToJSON()).zeitverlauf;
      txt += '##RAYLEIGH_GESPEICHERT ' + z.daempfung + ' ' + z.rayleigh_art + ' ' + z.rayleigh_alpha + ' ' + z.rayleigh_beta + nl;
    }
    // Aufwärmen der Eigenwertlöser (Modell-Feld apptest.aufwaermen): Stand je Löser
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).aufwaermen)}) {
      // das Aufwärmen läuft im Leerlauf in Stücken: warten, bis 0,7 s lang kein Lauf mehr dazukommt
      const laeufe = () => JSON.stringify(Object.values(globalThis.__d2beam_aufgewaermt ?? {}).map((a) => a.laeufe));
      for (let vorher = ''; vorher !== laeufe();) { vorher = laeufe(); await sleep(700); }
      for (const [name, a] of Object.entries(globalThis.__d2beam_aufgewaermt ?? {})) txt += '##AUFWAERMEN ' + name + ' ' + a.laeufe + ' ' + a.omega.join(' ') + nl;
    }
    // PDF-Ausdruck (Modell-Feld apptest.pdf): Speichern-Dialog abfangen, PDF als base64 zurückgeben
    let pdf = '';
    if (${JSON.stringify(!!(JSON.parse(inhalt).apptest ?? {}).pdf)}) {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/src/pages/mypdf.ts'));
      const m = await import(url);
      let blob = null;
      window.showSaveFilePicker = async () => ({ name: 'd2beam.pdf', createWritable: async () => ({ write: async (b) => { blob = b; }, close: async () => {} }) });
      await m.my_jspdf();
      if (blob) pdf = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
    }
    for (const text of dialoge) txt += '##DIALOG ' + text + nl;
    txt += kinematik + beben_txt;
    return out + nl + '=====RESULTS=====' + nl + txt + (pdf ? '=====PDFDATA=====' + pdf : '');
  })()`);
  const name = f.split('/').pop().replace('.d2beam', '.txt');
  let text = String(res);
  const ip = text.indexOf('=====PDFDATA=====');
  if (ip >= 0) {
    // PDF speichern und als Text (pdftotext -layout) an die Ergebnisse hängen
    const pdfname = `${outdir}/${name.replace('.txt', '.pdf')}`;
    fs.writeFileSync(pdfname, Buffer.from(text.slice(ip + 17), 'base64'));
    text = text.slice(0, ip) + '=====PDF=====\n' + execFileSync('pdftotext', ['-layout', pdfname, '-'], { encoding: 'utf8' });
  }
  fs.writeFileSync(`${outdir}/${name}`, text);
  console.log('fertig', name, String(res).length);
}
ws.close(); process.exit(0);
