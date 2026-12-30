// Verschiebbare Boxen im Tab System: Voreinstellung Querschnitt und Stabtyp für neue Stäbe
//
// Jede Box hat links einen Griff (⠿) zum Verschieben, Doppelklick auf den Griff = zurück an die Standardstelle.
// Die Positionen (px relativ zur Zeichenfläche id_cad) werden in der Eingabedatei gespeichert (cad_boxen) und kommen
// so auch beim nächsten Programmstart zurück. Passt eine Box auf dem aktuellen Gerät nicht vollständig in die
// Zeichenfläche oder überdeckt sie die Werkzeugleiste (eigenes div id_cad_group, nicht über die ganze Breite), steht
// sie an der Standardstelle links unter der Werkzeugleiste. Neben der Leiste darf eine Box bis ganz nach oben.
// Die gespeicherte Position bleibt dabei erhalten.
// Auf breiten Bildschirmen steht die Werkzeugleiste waagerecht in der Mitte, die Standardstelle der Boxen ist dann
// rechts neben der Leiste (untereinander), wenn sie dort Platz haben, sonst unter der Leiste.

import { msg } from '@lit/localize';
import { default_schichtquerschnitt, schichtquerschnitte, set_default_schichtquerschnitt } from './schichtquerschnitt';
import { querschnitt_auswahl_fuellen } from './querschnitt_auswahl';
import { STABTYP_BIEGESTAB, STABTYP_SCHICHT_1, ist_bernoullistab, default_stabtyp, set_default_stabtyp, stabtyp_optionen } from './stabtypen';

type TPos = { x: number; y: number } | null;    // null = Standardstelle
type TName = 'querschnitt' | 'stabtyp';

const boxen: Record<TName, { div: HTMLDivElement | null; pos: TPos }> = {
    querschnitt: { div: null, pos: null },
    stabtyp: { div: null, pos: null },
};

let stabtyp_select: HTMLSelectElement | null = null;
let querschnitt_normal: HTMLSelectElement | null = null;
let querschnitt_bernoulli: HTMLSelectElement | null = null;     // für neue Bernoulli-Stäbe, mit Schichtenquerschnitten

//------------------------------------------------------------------------------------------------
function querschnitt_auswahl_umschalten() {
    // Bernoulli-Stab voreingestellt: Auswahl mit normalen und Schichtenquerschnitten zeigen
    const bernoulli = ist_bernoullistab(default_stabtyp);
    if (querschnitt_normal) querschnitt_normal.style.display = bernoulli ? 'none' : '';
    if (querschnitt_bernoulli) querschnitt_bernoulli.style.display = bernoulli ? '' : 'none';
    cad_boxen_querschnitte();
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_querschnitte() {
    //------------------------------------------------------------------------------------------------
    // Auswahl für neue Bernoulli-Stäbe neu füllen: nach dem Anlegen, Umbenennen und Löschen von Querschnitten. Gibt es die
    // Voreinstellung nicht (mehr): der erste Schichtenquerschnitt, sonst der aktive normale Querschnitt
    if (!querschnitt_normal || !querschnitt_bernoulli) return;
    const normale = [...querschnitt_normal.options].map((o) => o.text);
    let name = default_schichtquerschnitt;
    if (!normale.includes(name) && !schichtquerschnitte.some((q) => q.name === name)) {
        if (schichtquerschnitte.length > 0) name = schichtquerschnitte[0].name;
        else name = querschnitt_normal.value;
    }
    querschnitt_auswahl_fuellen(querschnitt_bernoulli, STABTYP_SCHICHT_1, normale, name);
    cad_boxen_platzieren();
}

//------------------------------------------------------------------------------------------------
export function querschnitt_fuer_neuen_bernoullistab(): string {
    return querschnitt_bernoulli?.value ?? '';
}

//------------------------------------------------------------------------------------------------
function stabtyp_gewaehlt(typ: number) {
    //------------------------------------------------------------------------------------------------
    // Voreinstellung in der Box geändert: der gewählte Querschnitt bleibt, wenn er zum neuen Stabtyp passt
    const war_bernoulli = ist_bernoullistab(default_stabtyp);
    const wird_bernoulli = ist_bernoullistab(typ);
    if (querschnitt_normal && querschnitt_bernoulli) {
        if (!war_bernoulli && wird_bernoulli && querschnitt_normal.value !== '') {
            set_default_schichtquerschnitt(querschnitt_normal.value);
        }
        if (war_bernoulli && !wird_bernoulli) {
            const name = querschnitt_bernoulli.value;
            if ([...querschnitt_normal.options].some((o) => o.text === name)) {
                querschnitt_normal.value = name;
                querschnitt_normal.dispatchEvent(new Event('change'));     // setzt default_querschnitt
            }
        }
    }
    set_default_stabtyp(typ);
    querschnitt_auswahl_umschalten();
}

let system_aktuell = 0;
let stabtyp_im_umfang = true;       // Funktionsumfang mit mehreren Stabtypen

function shadow() { return document.getElementById('id_haupt')?.shadowRoot ?? null; }

//------------------------------------------------------------------------------------------------
export function cad_boxen_erzeugen(querschnitt_select: HTMLSelectElement) {
    //------------------------------------------------------------------------------------------------
    // einmal in cad_buttons(): beide Boxen in die Zeichenfläche id_cad legen

    const cad = shadow()?.getElementById('id_cad') as HTMLDivElement | null;
    if (!cad) return;

    stabtyp_select = document.createElement('select');
    stabtyp_select.className = 'btn';
    stabtyp_select.id = 'id_stabtyp_default';
    stabtyp_optionen(stabtyp_select, system_aktuell, default_stabtyp);
    stabtyp_select.addEventListener('change', () => stabtyp_gewaehlt(Number(stabtyp_select!.value)));

    // zweite Auswahl in derselben Box: Querschnitt für neue Bernoulli-Stäbe (normale und Schichtenquerschnitte)
    querschnitt_normal = querschnitt_select;
    querschnitt_bernoulli = document.createElement('select');
    querschnitt_bernoulli.className = 'btn';
    querschnitt_bernoulli.id = 'id_bernoulliquerschnitt_default';
    querschnitt_bernoulli.addEventListener('change', () => set_default_schichtquerschnitt(querschnitt_bernoulli!.value));
    const span = document.createElement('span');
    span.append(querschnitt_select, querschnitt_bernoulli);
    box_erzeugen(cad, 'querschnitt', span);
    box_erzeugen(cad, 'stabtyp', stabtyp_select);
    cad_boxen_sprache();
    cad_boxen_system(system_aktuell);
    querschnitt_auswahl_umschalten();

    new ResizeObserver(() => cad_boxen_platzieren()).observe(cad);   // Fenstergröße, Tab sichtbar, Fullscreen
}

//------------------------------------------------------------------------------------------------
function box_erzeugen(cad: HTMLDivElement, name: TName, inhalt: HTMLElement) {
    //------------------------------------------------------------------------------------------------

    const div = document.createElement('div');
    div.className = 'cad_box';
    div.id = 'id_cad_box_' + name;

    const griff = document.createElement('span');
    griff.className = 'cad_box_griff';
    griff.textContent = '⠿';

    div.append(griff, inhalt);
    cad.appendChild(div);
    boxen[name].div = div;

    let dx = 0, dy = 0, zieht = false;

    griff.addEventListener('pointerdown', (ev: PointerEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
        griff.setPointerCapture(ev.pointerId);
        dx = ev.clientX - div.offsetLeft;
        dy = ev.clientY - div.offsetTop;
        zieht = true;
    });
    griff.addEventListener('pointermove', (ev: PointerEvent) => {
        if (!zieht) return;
        ev.preventDefault();
        const b = grenzen(div);
        if (!b) return;
        const x = Math.min(Math.max(ev.clientX - dx, 0), b.x_max);
        const y = Math.min(Math.max(ev.clientY - dy, 0), b.y_max);
        div.style.left = x + 'px';
        div.style.top = y + 'px';
    });
    const loslassen = (ev: PointerEvent) => {
        if (!zieht) return;
        zieht = false;
        if (griff.hasPointerCapture(ev.pointerId)) griff.releasePointerCapture(ev.pointerId);
        let y = div.offsetTop;
        const l = leiste_rect();
        if (l && ueberdeckt(div.offsetLeft, y, div, l)) y = l.y + l.h;   // auf der Werkzeugleiste losgelassen: darunter
        boxen[name].pos = { x: Math.round(div.offsetLeft), y: Math.round(y) };
        cad_boxen_platzieren();
    };
    griff.addEventListener('pointerup', loslassen);
    griff.addEventListener('pointercancel', loslassen);
    griff.addEventListener('dblclick', () => {
        boxen[name].pos = null;
        cad_boxen_platzieren();
    });
}

//------------------------------------------------------------------------------------------------
function grenzen(div: HTMLDivElement): { x_max: number; y_max: number } | null {
    //------------------------------------------------------------------------------------------------
    // erlaubter Bereich für die linke obere Ecke: ganz in id_cad
    // null = Zeichenfläche (noch) nicht sichtbar, z. B. anderer Tab aktiv
    const cad = shadow()?.getElementById('id_cad') as HTMLDivElement | null;
    if (!cad || cad.clientWidth === 0 || cad.clientHeight === 0) return null;
    return { x_max: cad.clientWidth - div.offsetWidth, y_max: cad.clientHeight - div.offsetHeight };
}

//------------------------------------------------------------------------------------------------
function leiste_rect(): { x: number; y: number; w: number; h: number } | null {
    // Werkzeugleiste relativ zu id_cad
    const l = shadow()?.getElementById('id_cad_group') as HTMLDivElement | null;
    if (!l || l.offsetWidth === 0) return null;
    return { x: l.offsetLeft, y: l.offsetTop, w: l.offsetWidth, h: l.offsetHeight };
}

function ueberdeckt(x: number, y: number, div: HTMLDivElement, l: { x: number; y: number; w: number; h: number }) {
    return x < l.x + l.w && x + div.offsetWidth > l.x && y < l.y + l.h && y + div.offsetHeight > l.y;
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_platzieren() {
    //------------------------------------------------------------------------------------------------
    // gespeicherte Position, wenn die Box dort ganz sichtbar ist, sonst Standardstelle;
    // Standardstellen untereinander links unter der Buttonleiste

    const leiste = shadow()?.getElementById('id_cad_group') as HTMLDivElement | null;
    leiste_zentrieren(leiste);

    let x_standard = 0;
    let y_standard = 0;
    if (leiste) {
        x_standard = leiste.offsetLeft;
        y_standard = leiste.offsetTop + leiste.offsetHeight;
        if (leiste.offsetLeft > 0) {
            // Leiste steht in der Mitte: Boxen rechts daneben, wenn die breiteste dort ganz hineinpasst
            const abstand = 8;
            const x_rechts = leiste.offsetLeft + leiste.offsetWidth + abstand;
            let breite_max = 0;
            for (const name of ['querschnitt', 'stabtyp'] as TName[]) {
                const div = boxen[name].div;
                if (div && div.style.display !== 'none') breite_max = Math.max(breite_max, div.offsetWidth);
            }
            const cad = shadow()?.getElementById('id_cad') as HTMLDivElement | null;
            if (cad && x_rechts + breite_max + abstand <= cad.clientWidth) {
                x_standard = x_rechts;
                y_standard = leiste.offsetTop;
            }
        }
    }

    for (const name of ['querschnitt', 'stabtyp'] as TName[]) {
        const { div, pos } = boxen[name];
        if (!div || div.style.display === 'none') continue;
        const b = grenzen(div);
        if (!b) return;
        const l = leiste_rect();
        if (pos && pos.x >= 0 && pos.x <= b.x_max && pos.y >= 0 && pos.y <= b.y_max && !(l && ueberdeckt(pos.x, pos.y, div, l))) {
            div.style.left = pos.x + 'px';
            div.style.top = pos.y + 'px';
        } else {
            div.style.left = x_standard + 'px';
            div.style.top = y_standard + 'px';
            y_standard += div.offsetHeight + 4;   // kleiner Spalt, die Ecken sind ausgerundet
        }
    }
}

//------------------------------------------------------------------------------------------------
function leiste_zentrieren(leiste: HTMLDivElement | null) {
    //------------------------------------------------------------------------------------------------
    // Werkzeugleiste waagerecht in die Mitte der Zeichenfläche, wenn diese mindestens 1,5-mal so breit ist;
    // die natürliche Breite erst bei left = 0 messen, sonst bricht die Leiste rechts um und wird schmaler

    const cad = shadow()?.getElementById('id_cad') as HTMLDivElement | null;
    if (!leiste || !cad || cad.clientWidth === 0) return;

    leiste.style.left = '0px';
    const breite_leiste = leiste.offsetWidth;
    const breite_cad = cad.clientWidth;
    if (breite_cad >= 1.5 * breite_leiste) {
        const x = Math.round((breite_cad - breite_leiste) / 2);
        leiste.style.left = x + 'px';
    }
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_system(system: number) {
    //------------------------------------------------------------------------------------------------
    // Voreinstellung Stabtyp nur bei Stabwerken; Fachwerk: immer Fachwerkstab Zug + Druck
    system_aktuell = system;
    if (system === 1) set_default_stabtyp(1);
    if (stabtyp_select) stabtyp_optionen(stabtyp_select, system, default_stabtyp);
    stabtyp_box_zeigen();
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_umfang(im_umfang: boolean) {
    //------------------------------------------------------------------------------------------------
    stabtyp_im_umfang = im_umfang;
    if (stabtyp_select) stabtyp_optionen(stabtyp_select, system_aktuell, default_stabtyp);
    stabtyp_box_zeigen();
}

//------------------------------------------------------------------------------------------------
function stabtyp_box_zeigen() {
    // nur bei Stabwerken; ist ein anderer als der übliche Stabtyp voreingestellt, immer
    const zeigen = system_aktuell === 0 && (stabtyp_im_umfang || default_stabtyp !== STABTYP_BIEGESTAB);
    const div = boxen.stabtyp.div;
    if (div) div.style.display = zeigen ? '' : 'none';
    cad_boxen_platzieren();
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_default_stabtyp(typ: number) {
    //------------------------------------------------------------------------------------------------
    set_default_stabtyp(typ);
    if (stabtyp_select) stabtyp_optionen(stabtyp_select, system_aktuell, default_stabtyp);
    querschnitt_auswahl_umschalten();
    stabtyp_box_zeigen();
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_sprache() {
    //------------------------------------------------------------------------------------------------
    const titel = msg('verschieben (Doppelklick: zurück an die Standardstelle)');
    for (const name of ['querschnitt', 'stabtyp'] as TName[]) {
        const griff = boxen[name].div?.querySelector('.cad_box_griff') as HTMLElement | null;
        if (griff) griff.title = titel;
    }
    if (stabtyp_select) {
        stabtyp_optionen(stabtyp_select, system_aktuell, default_stabtyp);
        stabtyp_select.title = msg('Stabtyp für neue Stäbe');
    }
    if (querschnitt_bernoulli) querschnitt_bernoulli.title = msg('Querschnitt für neue Bernoulli-Stäbe');
    cad_boxen_querschnitte();                          // Überschriften der Gruppen
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_fuer_datei() {
    //------------------------------------------------------------------------------------------------
    return { querschnitt: boxen.querschnitt.pos, stabtyp: boxen.stabtyp.pos };
}

//------------------------------------------------------------------------------------------------
export function cad_boxen_aus_datei(daten: any) {
    //------------------------------------------------------------------------------------------------
    // fehlt in der Datei = Positionen bleiben, wie sie sind
    if (!daten || typeof daten !== 'object') return;
    const pos = (p: any): TPos => (p && isFinite(p.x) && isFinite(p.y)) ? { x: Number(p.x), y: Number(p.y) } : null;
    boxen.querschnitt.pos = pos(daten.querschnitt);
    boxen.stabtyp.pos = pos(daten.stabtyp);
    cad_boxen_platzieren();
}
