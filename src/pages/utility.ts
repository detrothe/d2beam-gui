import { msg } from '@lit/localize';


//------------------------------------------------------------------------------------------------
export function testNumber(wert: string, zeile: number, spalte: number, id: any) {
    //--------------------------------------------------------------------------------------------

    wert = wert.replace(/,/g, '.').trim();
    // console.log("np,ne", wert, np, ne)
    // //@ts-ignore

    let nwert = Number(wert)
    if (isNaN(nwert)) {
        write_fehler(msg('Das ist keine zulässige Zahl in Zeile')+" " + zeile + ", spalte " + spalte);

        console.log("FEHLER TABELLE", id);

        id.rows.item(zeile).cells.item(spalte).firstElementChild.classList.add("input_select");
        return 0;
    }
    return nwert;
}

//------------------------------------------------------------------------------------------------
export function myFormat(wert: any, minDecimal: any, maxDecimal: any, notation = 0) {
    //--------------------------------------------------------------------------------------------
    if (notation === 0) {
        return new Intl.NumberFormat(navigator.language, { minimumFractionDigits: minDecimal, maximumFractionDigits: maxDecimal }).format(wert);
    } else {
        return new Intl.NumberFormat(navigator.language, { notation: "scientific", minimumFractionDigits: minDecimal, maximumFractionDigits: maxDecimal }).format(wert);

    }
}

// mit Dezimalpunkt , Tausendertrennzeichen entfernt, Anwendung für input-Felder
//------------------------------------------------------------------------------------------------
export function myFormat_en(wert: any, minDecimal: any, maxDecimal: any, notation = 0) {
    //--------------------------------------------------------------------------------------------
    if (notation === 0) {
        return (new Intl.NumberFormat('en', { minimumFractionDigits: minDecimal, maximumFractionDigits: maxDecimal }).format(wert)).replace(/,/g, '');
    } else {
        wert = wert.replace(/,/g, '.');
        return (new Intl.NumberFormat('en', { notation: "scientific", minimumFractionDigits: minDecimal, maximumFractionDigits: maxDecimal }).format(wert)).replace(/,/g, '');

    }
}

//------------------------------------------------------------------------------------------------
export function set_info() {
    //--------------------------------------------------------------------------------------------
    // Höhe der iframes mit den Kurzdokumentationen im Tab Info bis zum unteren Fensterrand,
    // damit nur das iframe scrollt und kein äußerer Scrollbalken entsteht.
    // Breite und Zentrierung macht CSS (id_doc_frame: width min(760px, 100%), margin auto).

    const DOC_IDS = ['id_doc_de', 'id_doc_en', 'id_doc_es', 'id_doc_fr', 'id_doc_it'];

    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return;

    const frames = DOC_IDS.map(id => shadow.getElementById(id) as HTMLIFrameElement | null)
        .filter((f): f is HTMLIFrameElement => f !== null);
    const sichtbar = frames.find(f => f.offsetParent !== null);

    // erst verkleinern, damit von der alten Größe verursachte Scrollbalken verschwinden,
    // sonst halten sich vertikaler und horizontaler Scrollbalken gegenseitig
    if (sichtbar) for (const f of frames) f.setAttribute('height', '200px');

    const clientHeight = document.documentElement.clientHeight;    // erzwingt Layout mit kleiner Höhe

    // Höhe nur messbar, wenn der Tab Info sichtbar ist (sonst top = 0)
    if (!sichtbar) return;

    let hoehe = clientHeight - sichtbar.getBoundingClientRect().top;
    for (const f of frames) f.setAttribute('height', Math.max(200, hoehe) + 'px');

    // was danach noch übersteht (Innenabstand des Tab-Panels, Footer, ...) abziehen
    const ueberstand = document.documentElement.scrollHeight - clientHeight;
    if (ueberstand > 0) {
        hoehe -= ueberstand;
        for (const f of frames) f.setAttribute('height', Math.max(200, hoehe) + 'px');
    }
}


//--------------------------------------------------------------------------------------------------------
// Innenabstand des body oben/unten (Safe Area der installierten PWA, siehe global.css), sonst 0
export function body_padding_vertikal(): { oben: number; unten: number } {
    const st = getComputedStyle(document.body);
    return { oben: parseFloat(st.paddingTop) || 0, unten: parseFloat(st.paddingBottom) || 0 };
}

//--------------------------------------------------------------------------------------------------------
// Ausgabefeld (Protokoll) im Tab Haupt: ein div, in das nur reiner Text kommt (kein HTML), jede Meldung endet mit \n

const FARBE_FEHLER = 'light-dark(#c00000, #ff8a8a)';       // helles, dunkles Design
const FARBE_HINWEIS = 'light-dark(#00308f, #9cc4ff)';
const FARBE_ERFOLG = 'light-dark(#007a1f, #7fdc8f)';

let output_rollen_geplant = false;

//--------------------------------------------------------------------------------------------------------
function output_feld(): HTMLElement | null {
    //----------------------------------------------------------------------------------------------------
    const shadow = document.getElementById('id_haupt')?.shadowRoot;
    if (!shadow) return null;
    return shadow.getElementById('output');
}

//--------------------------------------------------------------------------------------------------------
function output_ans_ende_rollen(out: HTMLElement) {
    //----------------------------------------------------------------------------------------------------
    // höchstens einmal je Bild, sonst ordnet der Browser bei jeder Zeile den ganzen Text neu an
    if (output_rollen_geplant) return;
    output_rollen_geplant = true;
    window.requestAnimationFrame(() => {
        output_rollen_geplant = false;
        out.scrollTop = out.scrollHeight;
    });
}

//--------------------------------------------------------------------------------------------------------
export function write(str: string, wert?: number) {
    //----------------------------------------------------------------------------------------------------
    // normale Schrift
    const out = output_feld();
    if (out === null) return;

    let text = str;
    if (wert !== undefined) text += wert;
    out.append(text + '\n');
    output_ans_ende_rollen(out);
}

//--------------------------------------------------------------------------------------------------------
export function write_farbig(str: string, farbe: string, fett = false) {
    //----------------------------------------------------------------------------------------------------
    // farbe: jede CSS-Farbe, '' = normale Schriftfarbe
    const out = output_feld();
    if (out === null) return;

    const zeile = document.createElement('span');
    zeile.textContent = str + '\n';
    zeile.style.color = farbe;
    if (fett) zeile.style.fontWeight = 'bold';
    out.append(zeile);
    output_ans_ende_rollen(out);
}

//--------------------------------------------------------------------------------------------------------
export function write_fehler(str: string) {
    //----------------------------------------------------------------------------------------------------
    write_farbig(str, FARBE_FEHLER, true);
}

//--------------------------------------------------------------------------------------------------------
export function write_hinweis(str: string) {
    //----------------------------------------------------------------------------------------------------
    write_farbig(str, FARBE_HINWEIS);
}

//--------------------------------------------------------------------------------------------------------
export function write_erfolg(str: string) {
    //----------------------------------------------------------------------------------------------------
    write_farbig(str, FARBE_ERFOLG);
}

//--------------------------------------------------------------------------------------------------------
export function output_loeschen() {
    //----------------------------------------------------------------------------------------------------
    output_feld()?.replaceChildren();
}

//--------------------------------------------------------------------------------------------------------
export function output_text(): string {
    //----------------------------------------------------------------------------------------------------
    return output_feld()?.textContent ?? '';
}

//--------------------------------------------------------------------------------------------------------
export function output_taste(ev: KeyboardEvent) {
    //----------------------------------------------------------------------------------------------------
    // Strg+A markiert nur das Ausgabefeld, nicht die ganze Seite
    if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'a') return;
    ev.preventDefault();
    window.getSelection()?.selectAllChildren(ev.currentTarget as HTMLElement);
}

//------------------------------------------------------------------------------------------------
export function bettung_text(k0: number, k1: number): string[] {
    // Beschriftung der Stabbettung in der Grafik, je Wert eine Zeile (Wert 0 entfällt): k_0 in kN/m²,
    // Schubbettung k_1 in kN
    const t: string[] = []
    if (k0 !== 0.0) t.push('k₀ = ' + myFormat(Math.abs(k0), 1, 2) + ' kN/m²')
    if (k1 !== 0.0) t.push('k₁ = ' + myFormat(k1, 1, 2) + ' kN')
    return t
}

// Mittelpunkte der Zeilen eines mehrzeiligen Textes um (x, z) [Pixel], Zeilen quer zur Richtung alpha gestapelt
export function zeilen_mitten(n: number, x: number, z: number, alpha: number, abstand: number): [number, number][] {
    const si = Math.sin(alpha), co = Math.cos(alpha)
    return Array.from({ length: n }, (_, i) => {
        const d = (i - (n - 1) / 2) * abstand
        return [x - si * d, z + co * d] as [number, number]
    })
}
