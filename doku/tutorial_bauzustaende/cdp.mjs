// Kleine CDP-Hilfe für die Screenshots des Tutorials (headless Chrome, siehe scripts/apptest/runner.mjs).
import fs from 'node:fs';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function verbinden(port, breite = 1280, hoehe = 860) {
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    // Rückfrage beim Verlassen der Seite (beforeunload) bestätigen, sonst lädt das zweite Beispiel nicht
    if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
    if (m.method === 'Runtime.exceptionThrown') console.log('  Ausnahme:', m.params.exceptionDetails.exception?.description?.split('\n')[0]);
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) { console.log('EXC', JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return undefined; }
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 2, mobile: false });
  const bild = async (datei, clip) => {
    const p = { format: 'png', captureBeyondViewport: false };
    if (clip) p.clip = { ...clip, scale: 1 };
    const r = await send('Page.captureScreenshot', p);
    fs.writeFileSync(datei, Buffer.from(r.result.data, 'base64'));
    console.log('Bild', datei);
  };
  return { ws, send, ev, bild };
}
