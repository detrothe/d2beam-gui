// Funktionsumfang (doku/entwurf/einsteigermodus_entwurf.md): was die Oberfläche zeigt. Eine Stufe (A, B, C, jede enthält die vorige)
// und beliebig viele Bausteine. Der Umfang ändert nur die Anzeige, nie die Rechnung.
// umfang_gewaehlt: Auswahl des Benutzers, steht im localStorage, nicht in der Eingabedatei
// umfang_zusatz:   was das aktuelle System darüber hinaus enthält, wird für dieses System zusätzlich gezeigt
// Diese Datei importiert nichts. Änderungen von außen nur über die set_…-Funktionen.

export type TStufe = 'A' | 'B' | 'C';
export type TBaustein = 'voute' | 'bettung' | 'bewehrung' | 'einfluss' | 'ec0' | 'dynamik' | 'nichtlinear' | 'schicht' | 'bau';
export type TUmfang = { stufe: TStufe; bausteine: TBaustein[] };

export const STUFEN: TStufe[] = ['A', 'B', 'C'];
// Reihenfolge im Dialog: erst die Bausteine ohne Voraussetzung
export const BAUSTEINE: TBaustein[] = ['voute', 'bettung', 'bewehrung', 'einfluss', 'ec0', 'dynamik', 'nichtlinear', 'schicht', 'bau'];

// Lastfälle und Kombinationen gehören dazu: Erdbeben und Massen aus Lastfällen, nichtlinear und Bauablauf rechnen Kombinationen
const BRAUCHT_B: TBaustein[] = ['ec0', 'dynamik', 'nichtlinear', 'bau'];

// Schichtenquerschnitte braucht man für gerissenen Beton: mit Bewehrung und nichtlinearem Material
const SCHICHT_BRAUCHT: TBaustein[] = ['bewehrung', 'nichtlinear'];

const UMFANG_KEY = 'd2beam_umfang';
const UMFANG_ALLES = 'alle';                                   // gespeicherter Wert für alle Funktionen, auch künftige
const LETZTE_EINGABE_KEY = 'current_input_D2BEAM_GUI';         // schreibt index.ts bei jedem Verlassen der App

//------------------------------------------------------------------------------------------------
export function braucht_kombinationen(baustein: TBaustein): boolean {
    return BRAUCHT_B.includes(baustein);
}

//------------------------------------------------------------------------------------------------
export function alle_funktionen(): TUmfang {
    return { stufe: 'C', bausteine: [...BAUSTEINE] };
}

//------------------------------------------------------------------------------------------------
export function ist_alles(umfang: TUmfang): boolean {
    return umfang.stufe === 'C' && BAUSTEINE.every((b) => umfang.bausteine.includes(b));
}

//------------------------------------------------------------------------------------------------
function umfang_bereinigen(daten: any): TUmfang {
    // unbekannte Angaben weglassen; ein Baustein, der Kombinationen braucht, hebt Stufe A auf B
    let stufe: TStufe = 'C';
    if (STUFEN.includes(daten?.stufe)) stufe = daten.stufe;
    let bausteine: TBaustein[] = [];
    if (Array.isArray(daten?.bausteine)) bausteine = BAUSTEINE.filter((b) => daten.bausteine.includes(b));
    if (stufe === 'A' && bausteine.some(braucht_kombinationen)) stufe = 'B';
    return { stufe, bausteine };
}

//------------------------------------------------------------------------------------------------
export function auswahl_ergaenzen(umfang: TUmfang): TUmfang {
    //--------------------------------------------------------------------------------------------
    // Voraussetzungen der gewählten Bausteine dazunehmen
    const bausteine = [...umfang.bausteine];
    if (bausteine.includes('schicht')) {
        for (const b of SCHICHT_BRAUCHT) {
            if (!bausteine.includes(b)) bausteine.push(b);
        }
    }
    return umfang_bereinigen({ stufe: umfang.stufe, bausteine });
}

//------------------------------------------------------------------------------------------------
export function baustein_entfernen(bausteine: TBaustein[], baustein: TBaustein): TBaustein[] {
    //--------------------------------------------------------------------------------------------
    // Baustein abwählen, dazu den, der ihn voraussetzt
    let rest = bausteine.filter((b) => b !== baustein);
    if (SCHICHT_BRAUCHT.includes(baustein)) rest = rest.filter((b) => b !== 'schicht');
    return rest;
}

//------------------------------------------------------------------------------------------------
function umfang_speichern(umfang: TUmfang) {
    try {
        let text = JSON.stringify(umfang);
        if (ist_alles(umfang)) text = UMFANG_ALLES;
        window.localStorage.setItem(UMFANG_KEY, text);
    } catch {
        /* Speicher gesperrt: die Auswahl gilt nur bis zum Neuladen */
    }
}

//------------------------------------------------------------------------------------------------
export function umfang_neu_beginnen() {
    //--------------------------------------------------------------------------------------------
    // nach dem Löschen des Speichers: beim nächsten Start der Umfang für neue Benutzer. Ohne diesen Eintrag sähe die letzte Eingabe,
    // die beim Verlassen wieder gespeichert wird, wie eine frühere Benutzung aus
    umfang_speichern({ stufe: 'A', bausteine: [] });
}

//------------------------------------------------------------------------------------------------
function umfang_aus_link(): TUmfang | null {
    //--------------------------------------------------------------------------------------------
    // Link mit ?umfang=A, ?umfang=C,voute,bettung oder ?umfang=alle, z. B. für ein ganzes Semester. Ohne Stufe gilt A, unbekannte
    // Angaben zählen nicht. Der Parameter verschwindet danach aus der Adresse, damit beim Neuladen die eigene Auswahl bleibt
    const adresse = new URL(window.location.href);
    const text = adresse.searchParams.get('umfang');
    if (text === null) return null;
    adresse.searchParams.delete('umfang');
    window.history.replaceState(window.history.state, '', adresse);

    let gefunden = false;
    let stufe: TStufe = 'A';
    const bausteine: TBaustein[] = [];
    for (const teil of text.split(/[\s,;+]+/)) {
        const name = teil.toLowerCase();
        if (name === UMFANG_ALLES) return alle_funktionen();
        for (const s of STUFEN) {
            if (s.toLowerCase() === name) {
                stufe = s;
                gefunden = true;
            }
        }
        for (const b of BAUSTEINE) {
            if (b === name) {
                bausteine.push(b);
                gefunden = true;
            }
        }
    }
    if (!gefunden) return null;
    return auswahl_ergaenzen({ stufe, bausteine });
}

//------------------------------------------------------------------------------------------------
function umfang_lesen(): TUmfang {
    //--------------------------------------------------------------------------------------------
    // Ein Link mit ?umfang= hat Vorrang. Ohne gespeicherte Auswahl: wurde die App hier schon benutzt (letzte Eingabe vorhanden), alle Funktionen wie bisher,
    // sonst die kleinste Stufe. Das Ergebnis gleich speichern, beim nächsten Start gibt es immer eine letzte Eingabe.
    const aus_link = umfang_aus_link();
    if (aus_link !== null) {
        umfang_speichern(aus_link);
        return aus_link;
    }
    let umfang: TUmfang = { stufe: 'A', bausteine: [] };
    try {
        const text = window.localStorage.getItem(UMFANG_KEY);
        if (text === UMFANG_ALLES) return alle_funktionen();
        if (text !== null) return auswahl_ergaenzen(umfang_bereinigen(JSON.parse(text)));
        if (window.localStorage.getItem(LETZTE_EINGABE_KEY) !== null) umfang = alle_funktionen();
    } catch {
        return umfang;                  // Speicher gesperrt oder Eintrag defekt
    }
    umfang_speichern(umfang);
    return umfang;
}

export let umfang_gewaehlt: TUmfang = umfang_lesen();
export let umfang_zusatz: TUmfang = { stufe: 'A', bausteine: [] };

//------------------------------------------------------------------------------------------------
export function set_umfang_gewaehlt(umfang: TUmfang) {
    //--------------------------------------------------------------------------------------------
    umfang_gewaehlt = auswahl_ergaenzen(umfang);
    umfang_speichern(umfang_gewaehlt);
}

//------------------------------------------------------------------------------------------------
export function set_umfang_zusatz(umfang: TUmfang) {
    umfang_zusatz = umfang_bereinigen(umfang);
}

//------------------------------------------------------------------------------------------------
export function stufe_sichtbar(stufe: TStufe): boolean {
    //--------------------------------------------------------------------------------------------
    const nr = STUFEN.indexOf(stufe);
    return STUFEN.indexOf(umfang_gewaehlt.stufe) >= nr || STUFEN.indexOf(umfang_zusatz.stufe) >= nr;
}

//------------------------------------------------------------------------------------------------
export function baustein_sichtbar(baustein: TBaustein): boolean {
    //--------------------------------------------------------------------------------------------
    return umfang_gewaehlt.bausteine.includes(baustein) || umfang_zusatz.bausteine.includes(baustein);
}

//------------------------------------------------------------------------------------------------
export function stabtyp_waehlbar(): boolean {
    //--------------------------------------------------------------------------------------------
    // Auswahl des Stabtyps (Tab System, Dialoge) nur, wenn es mehr als die üblichen Typen gibt
    return stufe_sichtbar('C') || baustein_sichtbar('nichtlinear') || baustein_sichtbar('schicht') || baustein_sichtbar('voute');
}

//------------------------------------------------------------------------------------------------
export function teilung_waehlbar(): boolean {
    //--------------------------------------------------------------------------------------------
    // FE-Elementteilung: bei linearer Statik nach Th. I. O. ändert sie nichts am Ergebnis
    return stabtyp_waehlbar() || baustein_sichtbar('bettung') || baustein_sichtbar('dynamik') || baustein_sichtbar('einfluss')
        || baustein_sichtbar('bau');
}

//------------------------------------------------------------------------------------------------
export function umfang_fehlt(): string {
    //--------------------------------------------------------------------------------------------
    // was nicht gezeigt wird, durch Leerzeichen getrennt, für das Attribut „ohne“ der Dialoge (styles/umfang-css.ts)
    const fehlt: string[] = [];
    if (!stufe_sichtbar('B')) fehlt.push('kombi');
    if (!stufe_sichtbar('C')) fehlt.push('th2');
    for (const baustein of BAUSTEINE) {
        if (!baustein_sichtbar(baustein)) fehlt.push(baustein);
    }
    return fehlt.join(' ');
}
