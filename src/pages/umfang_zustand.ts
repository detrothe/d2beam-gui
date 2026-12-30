// Funktionsumfang (doku/entwurf/einsteigermodus_entwurf.md): was die Oberfläche zeigt. Eine Stufe (A, B, C, jede enthält die vorige)
// und beliebig viele Bausteine. Der Umfang ändert nur die Anzeige, nie die Rechnung.
// umfang_gewaehlt: Auswahl des Benutzers, steht im localStorage, nicht in der Eingabedatei
// umfang_zusatz:   was das aktuelle System darüber hinaus enthält, wird für dieses System zusätzlich gezeigt
// Diese Datei importiert nichts. Änderungen von außen nur über die set_…-Funktionen.

export type TStufe = 'A' | 'B' | 'C';
export type TBaustein = 'dynamik' | 'nichtlinear' | 'schicht' | 'einfluss' | 'bau' | 'bettung';
export type TUmfang = { stufe: TStufe; bausteine: TBaustein[] };

export const STUFEN: TStufe[] = ['A', 'B', 'C'];
export const BAUSTEINE: TBaustein[] = ['dynamik', 'nichtlinear', 'schicht', 'einfluss', 'bau', 'bettung'];

// Lastfälle und Kombinationen gehören dazu: Erdbeben und Massen aus Lastfällen, nichtlinear und Bauablauf rechnen Kombinationen
const BRAUCHT_B: TBaustein[] = ['dynamik', 'nichtlinear', 'bau'];

const UMFANG_KEY = 'd2beam_umfang';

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
function umfang_lesen(): TUmfang {
    try {
        const text = window.localStorage.getItem(UMFANG_KEY);
        if (text === null) return alle_funktionen();
        return umfang_bereinigen(JSON.parse(text));
    } catch {
        return alle_funktionen();       // Speicher gesperrt oder Eintrag defekt
    }
}

export let umfang_gewaehlt: TUmfang = umfang_lesen();
export let umfang_zusatz: TUmfang = { stufe: 'A', bausteine: [] };

//------------------------------------------------------------------------------------------------
export function set_umfang_gewaehlt(umfang: TUmfang) {
    //--------------------------------------------------------------------------------------------
    umfang_gewaehlt = umfang_bereinigen(umfang);
    try {
        if (ist_alles(umfang_gewaehlt)) window.localStorage.removeItem(UMFANG_KEY);
        else window.localStorage.setItem(UMFANG_KEY, JSON.stringify(umfang_gewaehlt));
    } catch {
        /* Speicher gesperrt: die Auswahl gilt nur bis zum Neuladen */
    }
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
