// Künstliches Beben für den Zeitverlauf: verbindet die Eingabe (TSpektrumBeben in zeitverlauf.ts), die Spektren der
// Normen (spektren/) und den Generator (beben_generator.ts).

import { msg, str } from '@lit/localize';

import { antwortspektrum, spektrum_gewaehlt, spektrum_werte } from './antwortspektrum';
import {
    BEBEN_DT, beben_verlauf_erzeugen, beben_verlauf_pruefen, type TBebenPruefung, type TBebenVorgabe, type TZielspektrum,
} from './beben_generator';
import { eigenes_spektrum, gleiche_werte, normen_auswahl, type TEigeneNorm } from './spektren/eigene_normen';
import { SPEKTREN, spektrum_zu } from './spektren/liste';
import { mit_vorgaben, type TRichtung, type TSpektrum, type TWerte } from './spektren/spektrum';
import { myFormat } from './utility';
import { TAkzelerogramm, TSpektrumBeben } from './zeitverlauf';

const DAUER_MAX = 100.0;                 // s

//------------------------------------------------------------------------------------------------
export function beben_spektren(projekt: TEigeneNorm | null | undefined): TSpektrum[] {
    //--------------------------------------------------------------------------------------------
    // Spektren, deren elastische Form bekannt ist (die Tabellen haben kein S_e), und die eigenen Normen
    const liste: TSpektrum[] = [];
    for (const s of SPEKTREN) {
        if (s.se) liste.push(s);
    }
    for (const n of normen_auswahl(projekt)) liste.push(eigenes_spektrum(n));
    return liste;
}

//------------------------------------------------------------------------------------------------
export function werte_ohne_q(s: TSpektrum, werte: TWerte | undefined): TWerte {
    //--------------------------------------------------------------------------------------------
    // Parameter mit Vorgaben ergänzt; q hat auf das elastische Spektrum keinen Einfluss
    const p = mit_vorgaben(s, werte);
    if ('q' in p) p.q = '1.0';
    return p;
}

//------------------------------------------------------------------------------------------------
export function beben_kennung(b: TSpektrumBeben): string {
    //--------------------------------------------------------------------------------------------
    // alle Eingaben, von denen das Beben abhängt; damit erkennt der Dialog, ob ein Beben noch zu den Eingaben passt
    const s = spektrum_zu(b.spektrum, b.norm);
    let werte: TWerte = b.werte;
    if (s) werte = werte_ohne_q(s, b.werte);
    return JSON.stringify([b.spektrum, werte, b.startzahl, b.t_anstieg, b.t_stark, b.dauer, b.T_min, b.T_max, b.richtung, b.T1, b.anheben,
        b.umkehren, b.norm ?? null]);
}

//------------------------------------------------------------------------------------------------
export function beben_passt_zum_antwortspektrum(b: TSpektrumBeben): boolean {
    //--------------------------------------------------------------------------------------------
    // Die Standortwerte gelten gemeinsam mit dem Block Antwortspektrum. Ist dort eine Tabelle gewählt, hat das Beben
    // eigene Werte
    const s = spektrum_gewaehlt();
    if (!s || !s.se) return true;
    if (s.id !== b.spektrum) return false;
    if (!gleiche_werte(antwortspektrum.norm, b.norm)) return false;
    return JSON.stringify(werte_ohne_q(s, spektrum_werte(s))) === JSON.stringify(werte_ohne_q(s, b.werte));
}

//------------------------------------------------------------------------------------------------
function zielspektrum(b: TSpektrumBeben, richtung: TRichtung): TZielspektrum {
    //--------------------------------------------------------------------------------------------
    const s = spektrum_zu(b.spektrum, b.norm)!;
    const p = werte_ohne_q(s, b.werte);
    return (T: number) => s.se!(T, p, richtung);
}

//------------------------------------------------------------------------------------------------
function pruefbereich(b: TSpektrumBeben, richtung: TRichtung): [number, number] {
    //--------------------------------------------------------------------------------------------
    // 0,2 T1 bis 2 T1 in x. T1 gilt für die waagerechte Richtung, in z wird der ganze Periodenbereich geprüft
    if (richtung === 'h' && b.T1 > 0.0) return [0.2 * b.T1, 2.0 * b.T1];
    return [b.T_min, b.T_max];
}

//------------------------------------------------------------------------------------------------
export function beben_fehler(b: TSpektrumBeben): string {
    //--------------------------------------------------------------------------------------------
    // Fehlertext zu den Eingaben, '' = in Ordnung
    const s = spektrum_zu(b.spektrum, b.norm);
    if (!s || !s.se) return msg('Bitte eine Norm für das Antwortspektrum wählen.');
    const p = werte_ohne_q(s, b.werte);
    const fehler = s.pruefen(p);
    if (fehler.length > 0) return fehler[0];
    if (!(s.se(0.0, p, 'h') > 0.0)) return msg('Das Antwortspektrum ist null, daraus lässt sich kein Beben erzeugen.');
    if (b.richtung === 'xz' && !s.richtungen.includes('v')) {
        return msg('Dieses Spektrum gilt nur waagerecht. Bitte für das künstliche Beben die Richtung x wählen.');
    }
    if (!Number.isInteger(b.startzahl) || b.startzahl < 1 || b.startzahl > 999999) return msg('Die Startzahl ist eine ganze Zahl von 1 bis 999 999.');
    if (!(b.t_anstieg >= 0.1)) return msg('Der Anstieg muss mindestens 0,1 s dauern.');
    if (!(b.t_stark > 0.0)) return msg('Die Starkbebenphase muss länger als null sein.');
    if (!(b.dauer >= b.t_anstieg + b.t_stark + 1.0)) return msg('Die Dauer des Bebens muss mindestens 1 s länger sein als Anstieg und Starkbebenphase zusammen.');
    if (!(b.dauer <= DAUER_MAX)) return msg(str`Das Beben darf höchstens ${DAUER_MAX} s dauern.`);
    if (!(b.T_min >= 0.02 && b.T_max <= 10.0 && b.T_max >= 5.0 * b.T_min)) {
        return msg('Der Periodenbereich muss zwischen 0,02 s und 10 s liegen, die obere Grenze muss mindestens das Fünffache der unteren sein.');
    }
    if (!(b.T1 >= 0.0)) return msg('T₁ darf nicht negativ sein.');
    if (b.T1 > 0.0 && (0.2 * b.T1 < b.T_min * 0.999 || 2.0 * b.T1 > b.T_max * 1.001)) {
        const von = myFormat(0.2 * b.T1, 0, 3), bis = myFormat(2.0 * b.T1, 0, 3);
        return msg(str`Der Periodenbereich muss 0,2 T₁ bis 2 T₁ enthalten, hier ${von} s bis ${bis} s.`);
    }
    return '';
}

//------------------------------------------------------------------------------------------------
export function beben_erzeugen(b: TSpektrumBeben): TAkzelerogramm {
    //--------------------------------------------------------------------------------------------
    // Eingaben vorher mit beben_fehler prüfen
    const akz = new TAkzelerogramm();
    akz.name = msg('künstliches Beben');
    const vorgabe = (startzahl: number, richtung: TRichtung): TBebenVorgabe => {
        const [T_von, T_bis] = pruefbereich(b, richtung);
        return {
            startzahl: startzahl, t_anstieg: b.t_anstieg, t_stark: b.t_stark, dauer: b.dauer, T_min: b.T_min, T_max: b.T_max,
            T_von: T_von, T_bis: T_bis, anheben: b.anheben,
        };
    };
    const x = beben_verlauf_erzeugen(vorgabe(b.startzahl, 'h'), zielspektrum(b, 'h'));
    akz.t = x.t;
    akz.ax = x.a;
    akz.ux = x.u;
    b.faktor_x = Number(x.faktor.toFixed(4));
    b.faktor_z = 1.0;
    if (b.richtung === 'xz') {
        // eigene Phasen in z: die Startzahl liegt außerhalb des Bereichs der Eingabe
        const z = beben_verlauf_erzeugen(vorgabe(b.startzahl + 1000000, 'v'), zielspektrum(b, 'v'));
        akz.az = z.a;
        akz.uz = z.u;
        b.faktor_z = Number(z.faktor.toFixed(4));
    }
    if (b.umkehren) return beben_umgekehrt(akz);
    return akz;
}

//------------------------------------------------------------------------------------------------
export function beben_umgekehrt(akz: TAkzelerogramm): TAkzelerogramm {
    //--------------------------------------------------------------------------------------------
    // dasselbe Beben in der Gegenrichtung (EN 1998-1, 4.3.3.4.1(7)), akz selbst bleibt unverändert.
    // 0 - x statt -x, damit aus 0 nicht -0 wird
    const neu = Object.assign(new TAkzelerogramm(), akz);
    neu.ax = akz.ax.map((x) => 0.0 - x);
    neu.az = akz.az.map((x) => 0.0 - x);
    neu.ux = akz.ux.map((x) => 0.0 - x);
    neu.uz = akz.uz.map((x) => 0.0 - x);
    return neu;
}

//------------------------------------------------------------------------------------------------
export interface TBebenBefund extends TBebenPruefung {
    richtung: 'x' | 'z';
    a: number[];
    ziel: TZielspektrum;
    T_von: number;
    T_bis: number;
    faktor: number;
}

export function beben_befund(b: TSpektrumBeben, akz: TAkzelerogramm): TBebenBefund[] {
    //--------------------------------------------------------------------------------------------
    // Prüfung des gespeicherten Bebens je Richtung, für Dialog und Ausdruck
    const liste: TBebenBefund[] = [];
    const s = spektrum_zu(b.spektrum, b.norm);
    if (!s || !s.se) return liste;
    for (const richtung of ['x', 'z'] as const) {
        let a = akz.ax, r: TRichtung = 'h', faktor = b.faktor_x;
        if (richtung === 'z') {
            a = akz.az;
            r = 'v';
            faktor = b.faktor_z;
        }
        if (a.length === 0) continue;
        const ziel = zielspektrum(b, r);
        const [T_von, T_bis] = pruefbereich(b, r);
        const p = beben_verlauf_pruefen(a, BEBEN_DT, ziel, T_von, T_bis);
        liste.push({ ...p, richtung: richtung, a: a, ziel: ziel, T_von: T_von, T_bis: T_bis, faktor: faktor });
    }
    return liste;
}

//------------------------------------------------------------------------------------------------
export function beben_befund_text(e: TBebenBefund): string {
    //--------------------------------------------------------------------------------------------
    // Prüfungen in Worten, a_g als a_g (Tiefstellung macht der Aufrufer)
    const zahl = (x: number, n: number) => myFormat(x, n, n);
    let text = msg('Richtung') + ' ' + e.richtung + ': max |a| = ' + zahl(e.a_max, 3) + ' m/s² ';
    let soll = 'a_g·S';
    if (e.richtung === 'z') soll = 'a_vg';
    if (e.regel_b) text += '≥ ' + soll + ' = ' + zahl(e.a_soll, 3) + ' m/s² (' + msg('eingehalten') + ')';
    else text += '< ' + soll + ' = ' + zahl(e.a_soll, 3) + ' m/s² (' + msg('nicht eingehalten') + ')';
    text += '; ' + msg('Spektrum des Bebens / Zielspektrum') + ' ' + msg('zwischen') + ' ' + myFormat(e.T_von, 0, 3) + ' s ' + msg('und') + ' ' + myFormat(e.T_bis, 0, 3) + ' s: '
        + msg('mindestens') + ' ' + zahl(e.min, 3) + ' ' + msg('bei') + ' T = ' + zahl(e.T_min, 2) + ' s, ' + msg('höchstens') + ' ' + zahl(e.max, 3) + ' (';
    if (e.regel_c) text += msg('90 % eingehalten') + ')';
    else text += msg('90 % nicht eingehalten') + ')';
    if (e.faktor > 1.0) text += '; ' + msg('angehoben mit Faktor') + ' ' + zahl(e.faktor, 3);
    return text;
}

//------------------------------------------------------------------------------------------------
export function beben_spektrum_text(b: TSpektrumBeben): string {
    //--------------------------------------------------------------------------------------------
    // Norm und Parameter (ohne q) für den Ausdruck
    const s = spektrum_zu(b.spektrum, b.norm);
    if (!s) return b.spektrum;
    const p = werte_ohne_q(s, b.werte);
    const teile = [s.name()];
    for (const par of s.parameter) {
        if (par.id === 'q') continue;
        let wert = p[par.id].replace('.', ',');
        if (par.auswahl) {
            const gewaehlt = par.auswahl.find((a) => a.wert === p[par.id]);
            if (gewaehlt) wert = gewaehlt.text();
        }
        let einheit = '';
        if (par.einheit) einheit = ' ' + par.einheit;
        teile.push(par.text() + ': ' + wert + einheit);
    }
    if (b.norm) {
        // die Werte der Baugrundklasse stehen in keiner gedruckten Norm-Auswahl, darum mit ausgeben
        for (const k of s.kennwerte(p, 'h')) {
            if (!['S', 'T_B', 'T_C', 'T_D', 'β_0'].includes(k.name)) continue;
            let einheit = '';
            if (k.einheit !== '') einheit = ' ' + k.einheit;
            teile.push(k.name + ' = ' + myFormat(k.wert, 0, 4) + einheit);
        }
    }
    return teile.join(', ');
}
