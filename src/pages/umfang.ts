// Funktionsumfang: Texte und Prüfung, was das eingegebene System braucht. Enthält es mehr, als der gewählte Umfang zeigt, werden
// genau diese Stufen und Bausteine zusätzlich eingeblendet, damit nichts unsichtbar auf das Ergebnis wirkt.
// Neue Funktion in d2beam: hier in benoetigt() und bei den ausgeblendeten Elementen in tabs_sichtbarkeit() (haupt_2.ts) eintragen.
import { msg, str } from '@lit/localize';
import {
    BAUSTEINE, STUFEN, baustein_sichtbar, ist_alles, set_umfang_gewaehlt, set_umfang_zusatz, stufe_sichtbar, umfang_gewaehlt, umfang_zusatz,
    type TBaustein, type TStufe, type TUmfang,
} from './umfang_zustand';

export const UMFANG_EREIGNIS = 'umfang-geaendert';      // an window: Anzeigen des Umfangs erneuern

// gebraucht wird eine Stufe oder ein Baustein; grund als Funktion, damit er der Sprache folgt
type TBedarf = { stufe?: TStufe; baustein?: TBaustein; grund: () => string };

let bedarf_zusatz: TBedarf[] = [];

// Eingabe als Text wie in der Datei (dateien.ts) und Sichtbarkeit (haupt_2.ts); beide melden sich beim Laden an
let eingabe_lesen_hook: (() => string) | null = null;
let sichtbarkeit_hook: (() => void) | null = null;

export function set_umfang_eingabe_hook(fn: () => string) { eingabe_lesen_hook = fn; }
export function set_umfang_sichtbarkeit_hook(fn: () => void) { sichtbarkeit_hook = fn; }

//------------------------------------------------------------------------------------------------
export function stufe_text(stufe: TStufe): string {
    if (stufe === 'A') return msg('linear elastisch, Th. I. Ordnung');
    if (stufe === 'B') return msg('linear elastisch, Th. I. Ordnung, mit Kombinationen');
    return msg('linear elastisch, Th. I. und II. Ordnung, mit Kombinationen');
}

//------------------------------------------------------------------------------------------------
export function baustein_text(baustein: TBaustein): string {
    switch (baustein) {
        case 'voute': return msg('Vouten');
        case 'bewehrung': return msg('Bewehrung');
        case 'ec0': return msg('Faktoren nach EC 0 und Umhüllende');
        case 'dynamik': return msg('Dynamik und Erdbeben');
        case 'nichtlinear': return msg('Material nichtlinear');
        case 'schicht': return msg('Schichtenquerschnitte (gerissener Beton)');
        case 'einfluss': return msg('Einflusslinien');
        case 'bau': return msg('Bauzustände und Vorspannung');
        case 'bettung': return msg('Bettung, Federgelenke, starre Enden');
    }
}

//------------------------------------------------------------------------------------------------
export function umfang_text(): string {
    //--------------------------------------------------------------------------------------------
    if (ist_alles(umfang_gewaehlt)) return msg('alle Funktionen');
    return [stufe_text(umfang_gewaehlt.stufe), ...umfang_gewaehlt.bausteine.map(baustein_text)].join(' + ');
}

//------------------------------------------------------------------------------------------------
export function umfang_zusatz_texte(): string[] {
    //--------------------------------------------------------------------------------------------
    // je zusätzlich eingeblendetem Teil eine Zeile „Name: Gründe“
    const zeilen: string[] = [];
    for (const stufe of STUFEN) {
        const gruende = bedarf_zusatz.filter((b) => b.stufe === stufe).map((b) => b.grund());
        if (gruende.length > 0) zeilen.push(stufe_text(stufe) + ': ' + gruende.join(', '));
    }
    for (const baustein of BAUSTEINE) {
        const gruende = bedarf_zusatz.filter((b) => b.baustein === baustein).map((b) => b.grund());
        if (gruende.length > 0) zeilen.push(baustein_text(baustein) + ': ' + gruende.join(', '));
    }
    return zeilen;
}

//------------------------------------------------------------------------------------------------
function ungleich_null(wert: any): boolean {
    const zahl = Number(wert ?? 0);
    return Number.isFinite(zahl) && zahl !== 0;
}

//------------------------------------------------------------------------------------------------
function benoetigt(eingabe: any): TBedarf[] {
    //--------------------------------------------------------------------------------------------
    // eingabe: Inhalt der Eingabedatei (str_inputToJSON in dateien.ts)
    const bedarf: TBedarf[] = [];

    const nlastfaelle = Math.max(Number(eingabe.nloadcases ?? 1), Number(eingabe.max_Lastfall ?? 1));
    if (nlastfaelle > 1) bedarf.push({ stufe: 'B', grund: () => msg(str`${nlastfaelle} Lastfälle`) });
    if (Number(eingabe.ncombinations ?? 0) > 0) bedarf.push({ stufe: 'B', grund: () => msg('Kombinationen') });
    if ((eingabe.einheit_kraft ?? 'kN') !== 'kN' || (eingabe.einheit_bemassung ?? 'm') !== 'm') {
        bedarf.push({ stufe: 'B', grund: () => msg('Einheiten im Tab Pro') });
    }
    if (Number(eingabe.THIIO_flag ?? 0) !== 0) bedarf.push({ stufe: 'C', grund: () => msg('Berechnung nach Th. II. Ordnung') });

    const stadyn = String(eingabe.stadyn ?? '0');
    if (stadyn === '4') bedarf.push({ baustein: 'einfluss', grund: () => msg('Berechnungsart') });
    else if (stadyn !== '0') bedarf.push({ baustein: 'dynamik', grund: () => msg('Berechnungsart') });
    if (Number(eingabe.matprop_flag ?? 0) !== 0) bedarf.push({ baustein: 'nichtlinear', grund: () => msg('Materialeigenschaften') });
    if (Number(eingabe.bauzustaende ?? 0) !== 0) bedarf.push({ baustein: 'bau', grund: () => msg('Bauzustände') });
    if (Array.isArray(eingabe.spannglieder) && eingabe.spannglieder.length > 0) {
        bedarf.push({ baustein: 'bau', grund: () => msg('Spannglieder') });
    }

    // Kategorien und ψ-Werte der Lastfälle zeigt auch der Baustein Dynamik und Erdbeben
    const mit_dynamik = (stadyn !== '0' && stadyn !== '4') || umfang_gewaehlt.bausteine.includes('dynamik');
    const lastfaelle: any[] = eingabe.loadcases ?? [];
    // Zeile: Bezeichnung, Kategorie, ψ0, ψ1, ψ2, frei, Masse, φ
    const mit_kategorie = lastfaelle.some((z) => Array.isArray(z) && [1, 2, 3, 4, 7].some((j) => String(z[j] ?? '').trim() !== ''));
    if (mit_kategorie && !mit_dynamik) bedarf.push({ baustein: 'ec0', grund: () => msg('Kategorien der Lastfälle') });
    if ((eingabe.umhuellende ?? []).length > 0) bedarf.push({ baustein: 'ec0', grund: () => msg('Umhüllende') });

    // Ausgangszustand und Laststeigerung (nur in der Datei, wenn vom Standard abweichend) zeigen auch die Bauzustände
    const mit_bau = Number(eingabe.bauzustaende ?? 0) !== 0 || umfang_gewaehlt.bausteine.includes('bau');
    if ((eingabe.kombination_nl ?? []).length > 0 && !mit_bau) {
        bedarf.push({ baustein: 'nichtlinear', grund: () => msg('Ausgangszustand und Laststeigerung') });
    }

    const saetze: any[] = eingabe.bewehrungssaetze ?? [];
    if (saetze.some((satz) => satz.art !== 'spann')) bedarf.push({ baustein: 'bewehrung', grund: () => msg('Bewehrungssätze') });
    else if (saetze.length > 0) bedarf.push({ baustein: 'bau', grund: () => msg('Spannstahl') });
    if ((eingabe.schichtquerschnitte ?? []).length > 0) bedarf.push({ baustein: 'schicht', grund: () => msg('Schichtenquerschnitte') });

    // Stäbe in der Reihenfolge der Eingabe, das ist auch ihre Nummer in den Ergebnissen
    const voute: number[] = [];
    const rubin: number[] = [];
    const versatz: number[] = [];
    const vorverformt: number[] = [];
    const unstetig: number[] = [];
    const nur_zug_druck: number[] = [];
    const bernoulli: number[] = [];
    const bewehrt: number[] = [];
    const vorgespannt: number[] = [];
    const gebettet: number[] = [];
    const federgelenk: number[] = [];
    const starr: number[] = [];
    let massen = false;
    let lagerfeder_nl = false;
    let nr = 0;
    for (const element of eingabe.elements ?? []) {
        if (element.className === 'TCAD_Knotenmasse') massen = true;
        if (element.className === 'TCAD_Lager') {
            const kennlinien: any[] = element.node?.feder ?? [];
            const ausfall: any[] = element.node?.ausfall ?? [];
            if (kennlinien.some((name) => Boolean(name)) || ausfall.some(ungleich_null)) lagerfeder_nl = true;
        }
        if (element.className !== 'TCAD_Stab') continue;

        nr++;
        const typ = Number(element.stabTyp ?? 0);
        const qname_ende = element.name_querschnitt_ende ?? '';
        const mit_versatz = Number(element.voute_lage ?? 0) === 3 && (ungleich_null(element.versatz_a) || ungleich_null(element.versatz_e));
        if (typ === 8 && qname_ende !== '' && qname_ende !== element.name_querschnitt) voute.push(nr);
        else if (typ === 8 && mit_versatz) versatz.push(nr);
        else if (typ === 8) rubin.push(nr);
        if (typ === 2 || typ === 3) nur_zug_druck.push(nr);
        if (typ >= 4 && typ <= 7) bernoulli.push(nr);
        if ((element.bewehrung ?? []).length > 0) bewehrt.push(nr);
        if (ungleich_null(element.k_0) || ungleich_null(element.k_1)) gebettet.push(nr);
        if ((element.feder ?? []).some((name: any) => Boolean(name))) federgelenk.push(nr);
        if (ungleich_null(element.aL) || ungleich_null(element.aR)) starr.push(nr);
        const lasten: any[] = element.elast ?? [];
        if (lasten.some((last) => last.className === 'TCAD_Vorspannung')) vorgespannt.push(nr);
        if (lasten.some((last) => last.className === 'TCAD_Stabvorverformung')) vorverformt.push(nr);
        if (lasten.some((last) => last.className === 'TCAD_Versetzung')) unstetig.push(nr);
    }

    const staebe = (liste: number[]) => liste.join(', ');
    if (versatz.length > 0) bedarf.push({ baustein: 'voute', grund: () => msg(str`Versatz der Schwerachse (Stab ${staebe(versatz)})`) });
    if (voute.length > 0) bedarf.push({ baustein: 'voute', grund: () => msg(str`Voute (Stab ${staebe(voute)})`) });
    // den Stabtyp Rubin zeigt auch der Baustein Vouten
    const mit_rubin = voute.length > 0 || versatz.length > 0 || umfang_gewaehlt.bausteine.includes('voute');
    if (rubin.length > 0 && !mit_rubin) bedarf.push({ stufe: 'C', grund: () => msg(str`Rubin-Stab (Stab ${staebe(rubin)})`) });
    if (vorverformt.length > 0) bedarf.push({ stufe: 'C', grund: () => msg(str`Vorverformung (Stab ${staebe(vorverformt)})`) });
    if (massen) bedarf.push({ baustein: 'dynamik', grund: () => msg('Knotenmassen') });
    if (nur_zug_druck.length > 0) {
        bedarf.push({ baustein: 'nichtlinear', grund: () => msg(str`nur Zug oder nur Druck (Stab ${staebe(nur_zug_druck)})`) });
    }
    if (lagerfeder_nl) bedarf.push({ baustein: 'nichtlinear', grund: () => msg('nichtlineare Feder am Lager') });
    if (bernoulli.length > 0) bedarf.push({ baustein: 'schicht', grund: () => msg(str`Bernoulli-Stab (Stab ${staebe(bernoulli)})`) });
    if (bewehrt.length > 0) bedarf.push({ baustein: 'bewehrung', grund: () => msg(str`Bewehrung (Stab ${staebe(bewehrt)})`) });
    if (vorgespannt.length > 0) bedarf.push({ baustein: 'bau', grund: () => msg(str`Vorspannung (Stab ${staebe(vorgespannt)})`) });
    if (unstetig.length > 0) bedarf.push({ baustein: 'einfluss', grund: () => msg(str`Unstetigkeit (Stab ${staebe(unstetig)})`) });
    if (gebettet.length > 0) bedarf.push({ baustein: 'bettung', grund: () => msg(str`Bettung (Stab ${staebe(gebettet)})`) });
    if (federgelenk.length > 0) bedarf.push({ baustein: 'bettung', grund: () => msg(str`Federgelenk (Stab ${staebe(federgelenk)})`) });
    if (starr.length > 0) bedarf.push({ baustein: 'bettung', grund: () => msg(str`starre Enden (Stab ${staebe(starr)})`) });

    // Federkennlinien, die noch kein Lager und kein Gelenk benutzt
    const mit_federn = bedarf.some((b) => b.baustein === 'nichtlinear' || b.baustein === 'bettung')
        || umfang_gewaehlt.bausteine.includes('nichtlinear') || umfang_gewaehlt.bausteine.includes('bettung');
    if ((eingabe.federkennlinien ?? []).length > 0 && !mit_federn) {
        bedarf.push({ baustein: 'bettung', grund: () => msg('Federkennlinien') });
    }
    return bedarf;
}

//------------------------------------------------------------------------------------------------
function in_der_auswahl(bedarf: TBedarf): boolean {
    if (bedarf.stufe !== undefined) return STUFEN.indexOf(bedarf.stufe) <= STUFEN.indexOf(umfang_gewaehlt.stufe);
    return umfang_gewaehlt.bausteine.includes(bedarf.baustein!);
}

//------------------------------------------------------------------------------------------------
function schon_sichtbar(bedarf: TBedarf): boolean {
    if (bedarf.stufe !== undefined) return stufe_sichtbar(bedarf.stufe);
    return baustein_sichtbar(bedarf.baustein!);
}

//------------------------------------------------------------------------------------------------
export function umfang_pruefen(neues_system: boolean): string[] {
    //--------------------------------------------------------------------------------------------
    // Zusätzlich einblenden, was das System über die Auswahl hinaus enthält. neues_system = true: nach dem Einlesen, einer neuen
    // Eingabe und einer neuen Auswahl. Beim Rechnen (false) kommt nur etwas dazu, damit z. B. die Auswahl der Ordnung nicht
    // verschwindet, sobald man für einen Vergleich auf Th. I. Ordnung zurückstellt.
    // Rückgabe: Zeilen für eine Meldung, leer = nichts zusätzlich nötig
    if (eingabe_lesen_hook === null || sichtbarkeit_hook === null) throw new Error('umfang: Eingabe oder Sichtbarkeit nicht angemeldet');

    if (ist_alles(umfang_gewaehlt) && !neues_system) return [];      // alles ist schon sichtbar

    if (ist_alles(umfang_gewaehlt)) {
        bedarf_zusatz = [];
        set_umfang_zusatz({ stufe: 'A', bausteine: [] });
    } else {
        const fehlend = benoetigt(JSON.parse(eingabe_lesen_hook())).filter((b) => !in_der_auswahl(b));
        if (neues_system) {
            bedarf_zusatz = fehlend;
            set_umfang_zusatz({ stufe: 'A', bausteine: [] });
        } else {
            const neu = fehlend.filter((b) => !schon_sichtbar(b));
            if (neu.length === 0) return [];
            bedarf_zusatz = [...bedarf_zusatz, ...neu];
        }
        let stufe: TStufe = umfang_zusatz.stufe;
        const bausteine: TBaustein[] = [...umfang_zusatz.bausteine];
        for (const b of bedarf_zusatz) {
            if (b.stufe !== undefined && STUFEN.indexOf(b.stufe) > STUFEN.indexOf(stufe)) stufe = b.stufe;
            if (b.baustein !== undefined && !bausteine.includes(b.baustein)) bausteine.push(b.baustein);
        }
        set_umfang_zusatz({ stufe, bausteine });
    }
    sichtbarkeit_hook();
    window.dispatchEvent(new Event(UMFANG_EREIGNIS));
    return umfang_zusatz_texte();
}

//------------------------------------------------------------------------------------------------
export function umfang_waehlen(umfang: TUmfang): string[] {
    //--------------------------------------------------------------------------------------------
    // Auswahl aus dem Dialog „Funktionsumfang“ übernehmen, Rückgabe wie umfang_pruefen
    set_umfang_gewaehlt(umfang);
    return umfang_pruefen(true);
}

//------------------------------------------------------------------------------------------------
export function umfang_meldung(zeilen: string[]): string {
    //--------------------------------------------------------------------------------------------
    // Text (HTML) für die Meldung nach dem Einlesen und nach der Auswahl
    return msg('Dieses System enthält mehr, als dein Funktionsumfang zeigt. Dafür wird zusätzlich eingeblendet:')
        + '<br><br>' + zeilen.join('<br>') + '<br><br>' + msg('Deine Auswahl bleibt gespeichert und gilt für andere Systeme weiter.');
}
