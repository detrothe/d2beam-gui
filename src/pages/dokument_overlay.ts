import { msg } from '@lit/localize';

//---------------------------------------------------------------------------------------------------------------
// Dokumente (z. B. Theorie-Handbuch), die aus der Kurzdokumentation im Tab Info mit target="_blank" verlinkt
// sind, in der installierten App unter iOS/iPadOS in einem Overlay mit iframe anzeigen.
//
// Grund: Liegt das Ziel im Bereich (scope) der installierten App, öffnet iOS/iPadOS es trotz target="_blank"
// im selben App-Fenster. Es gibt dort keinen Zurück-Knopf und keine Wischgeste zurück, beim Zurückkommen wird
// die App neu gestartet (Startdialog, Eingaben weg). Im Overlay bleibt die App einfach darunter stehen.
// PDFs werden vom anderen Server in einer eigenen Browseransicht geöffnet (siehe fange_links_ab).
// Im normalen Browser und unter Android bleibt alles wie bisher (neuer Tab).
//---------------------------------------------------------------------------------------------------------------

function ist_apple_standalone(): boolean {
  // navigator.standalone gibt es nur unter iOS/iPadOS und ist dort in der installierten App true.
  // Android braucht das Overlay nicht: Dort öffnet die installierte App solche Links in einer eigenen
  // Browseransicht mit Schließen-Knopf, und PDFs lassen sich in einem iframe gar nicht anzeigen.
  return (window.navigator as any).standalone === true;
}

let overlay: HTMLDivElement | null = null;
let overlay_frame: HTMLIFrameElement | null = null;
let verlauf: string[] = [];      // im Overlay geöffnete Seiten, „zurück“ geht eine Seite zurück
let nach_schliessen: (() => void) | null = null;   // Aufruf nach dem Schließen des Overlays, z. B. Willkommensdialog wieder zeigen

function schliesse_dokument_overlay() {
  if (!overlay) return;
  overlay.remove();
  overlay = null;
  overlay_frame = null;
  verlauf = [];
  document.removeEventListener('keydown', taste_gedrueckt);
  const aufruf = nach_schliessen;
  nach_schliessen = null;
  if (aufruf !== null) {
    aufruf();
  }
}

function taste_gedrueckt(ev: KeyboardEvent) {
  if (ev.key === 'Escape') schliesse_dokument_overlay();
}

//---------------------------------------------------------------------------------------------------------------
function zeige_dokument_overlay(url: string) {
  //-------------------------------------------------------------------------------------------------------------
  schliesse_dokument_overlay();

  overlay = document.createElement('div');
  // Abstand oben wie beim body (iPadOS-Schleier), siehe global.css
  overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; display:flex; flex-direction:column;' +
    'background:white; padding-top:var(--pwa-abstand-oben, 0px); box-sizing:border-box;';

  const leiste = document.createElement('div');
  leiste.style.cssText = 'flex:0 0 auto; display:flex; align-items:center; padding:0.4rem 0.6rem;' +
    'background:#444444; border-bottom:1px solid #222;';

  const zurueck = document.createElement('button');
  zurueck.textContent = msg('‹ zurück zum Programm');
  zurueck.style.cssText = 'font-size:1rem; padding:0.5rem 1rem; border:none; border-radius:0.4rem;' +
    'background:DodgerBlue; color:white; cursor:pointer;';
  zurueck.addEventListener('click', zurueck_geklickt);
  leiste.appendChild(zurueck);

  const frame = document.createElement('iframe');
  frame.style.cssText = 'flex:1 1 auto; width:100%; border:none; background:white;';
  // Links mit target="_blank" im Dokument (z. B. „Handbuch als PDF“) ebenfalls im Overlay öffnen
  frame.addEventListener('load', () => fange_links_ab(frame, (ziel) => oeffne_im_overlay(ziel, zurueck)));
  overlay_frame = frame;

  overlay.appendChild(leiste);
  overlay.appendChild(frame);
  document.body.appendChild(overlay);
  document.addEventListener('keydown', taste_gedrueckt);
  oeffne_im_overlay(url, zurueck);
}

function oeffne_im_overlay(url: string, zurueck: HTMLButtonElement) {
  if (!overlay_frame) return;
  verlauf.push(url);
  overlay_frame.src = url;
  beschrifte_zurueck(zurueck);
}

function beschrifte_zurueck(zurueck: HTMLButtonElement) {
  zurueck.textContent = verlauf.length > 1 ? msg('‹ zurück') : msg('‹ zurück zum Programm');
}

function zurueck_geklickt(ev: Event) {
  if (verlauf.length > 1 && overlay_frame) {
    verlauf.pop();
    overlay_frame.src = verlauf[verlauf.length - 1];
    beschrifte_zurueck(ev.currentTarget as HTMLButtonElement);
  } else {
    schliesse_dokument_overlay();
  }
}

//---------------------------------------------------------------------------------------------------------------
function fange_links_ab(iframe: HTMLIFrameElement, oeffne: (url: string) => void) {
  //-------------------------------------------------------------------------------------------------------------
  // Klicks auf Links mit target="_blank" zu Seiten derselben Herkunft abfangen (nur in der installierten App)
  let doc: Document | null = null;
  try { doc = iframe.contentDocument; } catch (e) { return; }
  if (!doc) return;    // z. B. PDF-Anzeige

  doc.addEventListener('click', (e: MouseEvent) => {
    if (!ist_apple_standalone()) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target !== '_blank') return;
    const url = new URL(a.href, doc!.baseURI);
    if (url.origin !== window.location.origin) return;   // fremde Seiten öffnet iOS ohnehin in einer eigenen Ansicht
    e.preventDefault();
    if (/\.pdf$/i.test(url.pathname)) {
      // PDFs zeigt iOS/iPadOS in einem iframe nur mit der ersten Seite an. Deshalb das PDF vom jeweils anderen
      // Server holen: Diese Adresse liegt außerhalb der installierten App, iOS öffnet sie in einer eigenen
      // Browseransicht (alle Seiten, mit „Fertig“ zurück zur App). Beide Server haben dasselbe dist/.
      const anderer_server = window.location.hostname.includes('fea-apps.de')
        ? 'https://d2beam-gui.statikverstehen.de' : 'https://d2beam.fea-apps.de';
      window.open(anderer_server + url.pathname, '_blank', 'noopener');
      return;
    }
    oeffne(url.href);
  });
}

//---------------------------------------------------------------------------------------------------------------
export function oeffne_doku_aus_dialog(datei: string, dialog_schliessen: () => void, dialog_oeffnen: () => void) {
  //-------------------------------------------------------------------------------------------------------------
  // HTML-Dokument aus einem modalen Dialog heraus öffnen: im neuen Tab, in der installierten App unter iOS/iPadOS im
  // Overlay. Ein modaler Dialog läge über dem Overlay, darum wird er so lange geschlossen.
  if (ist_apple_standalone()) {
    dialog_schliessen();
    zeige_dokument_overlay(new URL(datei, document.baseURI).href);
    nach_schliessen = dialog_oeffnen;
  } else {
    window.open(datei, '_blank', 'noopener');
  }
}

//---------------------------------------------------------------------------------------------------------------
export function verbinde_doku_iframe(ev: Event) {
  //-------------------------------------------------------------------------------------------------------------
  // load-Handler der iframes im Tab Info
  fange_links_ab(ev.target as HTMLIFrameElement, zeige_dokument_overlay);
}
