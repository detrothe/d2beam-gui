import { art_der_freigabe, get_federkennlinie, knotenfeder_passt } from './federkennlinien';
import { bau_aus_el, bau_ein_el, bau_eingabestaebe, bau_gelenk_auf, bau_gelenk_zu, bau_lager_aus, bau_lager_ein, gelenkliste, hat_bauphasen, hat_zeiteffekte, ist_standard, komb_r, komb_titel, kontrollknoten_index, stabliste } from './kombination_nl';
import { zeitverlauf, zeitverlauf_rechnen, zv_index, ausschwingen_aktiv, starre_lager_mit_ausfall } from './zeitverlauf';
import { stoss_fehler } from './stoss';
import { antwortspektrum } from './antwortspektrum';
import { EINHEITSLAST, EINHEITSSPRUNG, einfluss_liste, einfluss_sammeln, set_einfluss_staebe, stab_ist_biegestab, type TEinflusslinie } from './einflusslinien';
import { einfluss_lasten_lesen } from './einfluss_lasten';
import { wander_knotenlasten, wander_lasten, wander_lastfaelle, wander_lauf } from './wanderlast';
import { el_name, set_elementnamen } from './elementnamen';
import { STABTYP_BIEGESTAB, ist_bernoullistab, ist_biegestab, ist_ideell_bewehrbar, ist_rubinstab, min_int_moeglich, N_INT_MAX, schicht_grad } from './stabtypen';
import { beton_aktiv } from './kriechen_ec2';
import { form_aus_querschnitt, form_ok, h0_aller_arten, ist_querschnittsform } from './querschnittsformen';
import { VERSATZ_EIGEN, VOUTE_MITTE, ist_voutenart, voute_versatz, voute_form, voute_masse, voute_steigung, voute_zeichen } from './voute';
import { bewehrung_grenzen, bezugsachse, hat_schichtquerschnitt, lagen_im_bereich, schichtquerschnitt_von } from './schicht_rechnen';
import { bewehrungssaetze, schicht_pruefen, zuordnung_pruefen } from './schichtquerschnitt';
import { spann_grenze_eingehalten, spann_grenzen_satz } from './spann_grenzen';
import { spannglied_ohne_verbund, stab_auf_gerade, spannglied_im_stab, spannglied_im_teil, spannglied_lage, spannglied_pruefen, spannglied_teilung, spannglieder, type TSpannglied } from './spannglied';
import { querschnittset } from './querschnitte';
import { msg, str } from '@lit/localize';
import { drButtonPM } from "../components/dr-button-pm";

import { alertdialog } from "./confirm_dialog"

import { CAD_BEMASSUNG, CAD_KNLAST, CAD_KNMASSE, CAD_KNOTEN, CAD_KNOTVERFORMUNG, CAD_LAGER, CAD_STAB, list } from "./cad_zustand";
import { TCAD_Bemassung } from "./cad_bemassung";
import { max_Lastfall, new_max_lastfall, set_max_lastfall } from "./cad_lastfaelle";
import { CADNodes, get_cad_node_X, get_cad_node_Z } from "./cad_node";
import { TCAD_Knotenlast, TCAD_Lager, TCAD_Stab, TCAD_Streckenlast, TCAD_Temperaturlast, TCAD_ElLast, TCAD_Einzellast, TCAD_Vorspannung, TCAD_Spannschloss, TCAD_Stabvorverformung, TCAD_Versetzung, TCAD_Knotenmasse, TCAD_Knotenverformung, TCAD_Element } from "./CCAD_element";
import { einflusslinien, matprop_flag, matprop_zv, THIIO_flag, zeitintegration } from "./rechnen_optionen";
import {
    element,
    eload,
    nkombinationen,
    inc_nelem,
    inc_nnodes,
    load,
    nelem,
    nelem_Balken,
    nnodes,
    nodalmass,
    node,
    nodeDisp0,
    set_maxBettung,
    set_maxU_node,
    set_neinzellasten,
    set_nelem,
    set_nelem_Balken,
    set_nelem_Balken_Bettung,
    set_nelemTotal,
    set_neloads,
    set_nlastfaelle,
    set_nloads,
    set_nnodalMass,
    set_nNodeDisps,
    set_nnodes,
    set_nnodesTotal,
    set_nspannschloesser,
    set_nstabvorverfomungen,
    set_nstreckenlasten,
    set_ntemperaturlasten,
    set_ntotalEloads,
    set_nversetzungen,
    set_nvorspannungen,
    stabvorverformung
} from "./rechnen_zustand";
import { FACHWERK, System } from "./globals";
import { TElement, TElLoads, TLoads, TMass, TNode, TNodeDisp, TStabvorverformung, type TVoute } from "./rechnen_typen";
import { myFormat, myFormat_en, write, write_fehler, write_hinweis } from "./utility";
import { fange_punkt, stab_teilen, vorverformung_teil } from "./cad_netz";

// Teilung eines CAD-Stabes in FE-Elemente (siehe cad_netz.ts)
interface TTeilPlan {
    obj: TCAD_Stab
    nod: number[]          // FE-Knoten an den Teilungspunkten
    xs: number[]           // Teilungspunkte ab Beginn des elastischen Stabteils
    feste: number[]        // Teilungspunkte aus Lasten und Stabenden
    L_el: number           // elastische Länge
    tol: number            // Fangtoleranz für Lastpunkte
    teilbar: boolean       // Biegestab (Fachwerkstäbe werden nicht geteilt)
    elem0: number          // Index des ersten Teilelements
    co: number
    si: number
    versatz: [number, number, number, number]   // Rubin-Stab: Anfang und Ende der Schwerachse ab dem Knoten [x1, z1, x2, z2], global
    co_ein: number         // Richtung und Länge der eingegebenen Systemlinie, ohne Versatz wie co, si und L_el
    si_ein: number
    dehnung: number        // L_el / elastische Länge auf der Systemlinie
}



// Anzahl der Eingabefehler, die cad_rechnen ins Ausgabefeld geschrieben hat; check_input zählt sie mit,
// damit "Anzahl Fehler in Eingabe" zur Meldung "Eingabefehler bitte erst beheben" passt
let anzahl_fehler_cad = 0;
export function get_anzahl_fehler_cad() { return anzahl_fehler_cad; }

// weniger als drei Festhaltungen: calculate() (rechnen.ts) zeigt die Starrkörperbewegungen, statt zu rechnen
export let lagerung_zu_wenig = false;

const kennlinien_hinweis = new Set<string>()

/** Herkunft der FE-Knoten (Index = FE-Knotennummer): CAD-Knoten bzw. Zwischenknoten eines Stabes an der Stelle x
 *  ab Beginn des elastischen Stabteils; für Lasten, die die Rechnung selbst anlegt (Ersatzkraftverfahren) */
type TKnotenOrt = { cad: number } | { stab: TCAD_Stab, x: number }
export let fe_knoten_ort: TKnotenOrt[] = []

//------------------------------------------------------------------------------------------------
// Voute des Rubin-Stabes: Querschnitte derselben Art am Anfang und am Ende, alle Maße dazwischen linear
function voute_querschnitte(obj: TCAD_Stab) {
    const ende = obj.get_querschnitt_ende()
    if (System === FACHWERK || ende === '') return null
    const qa = querschnittset.find((q) => q.name === obj.name_querschnitt)
    const qe = querschnittset.find((q) => q.name === ende)
    if (!qa || !qe) return null
    return { qa, qe }
}

// Querschnitt an den Enden des Teilelements von xi1 bis xi2 (Anteile der elastischen Stablänge), null = konstant
function voute_teil(obj: TCAD_Stab, xi1: number, xi2: number): TVoute | null {
    const q = voute_querschnitte(obj)
    if (!q) return null
    const ganz: TVoute = { a: voute_masse_in_m(q.qa), e: voute_masse_in_m(q.qe) }
    return { a: voute_form(ganz, xi1), e: voute_form(ganz, xi2) }
}

// Voute mit gerader Ober- oder Unterkante, eigene Werte e_a und e_e: Anfang und Ende der Schwerachse ab dem Knoten [x1, z1, x2, z2] in m, global.
// co, si = Richtung der Systemlinie
function achsversatz(obj: TCAD_Stab, co: number, si: number): [number, number, number, number] {
    const lage = obj.get_voute_lage()
    if (System === FACHWERK || lage === VOUTE_MITTE) return [0.0, 0.0, 0.0, 0.0]
    let h_a = 0.0
    let h_e = 0.0
    const q = voute_querschnitte(obj)
    if (q) {
        h_a = q.qa.height / 100.0
        h_e = q.qe.height / 100.0
    }
    const [e_a, e_e] = voute_versatz(lage, h_a, h_e, obj.get_versatz_eigen())
    if (e_a === 0.0 && e_e === 0.0) return [0.0, 0.0, 0.0, 0.0]
    return [-si * e_a, co * e_a, -si * e_e, co * e_e]
}

// Streckenlast der Lastart art als [Lastart, Faktor] auf den Teilelementen. Liegt der Stab auf einer geneigten Schwerachse neben den Knoten, bleiben
// Richtung und Resultierende wie auf der Systemlinie: dann nur die globalen Lastarten 1 (z) und 3 (x) je m Schwerachse
function streckenlast_anteile(plan: TTeilPlan, art: number): [number, number][] {
    const drehung = Math.abs(plan.co - plan.co_ein) + Math.abs(plan.si - plan.si_ein)
    if (drehung < 1.0e-12) return [[art, 1.0]]              // ohne Versatz oder parallel verschoben
    let gx = 0.0
    let gz = 0.0
    if (art === 0) {
        gx = -plan.si_ein
        gz = plan.co_ein
    } else if (art === 1) {
        gz = 1.0
    } else if (art === 2) {
        gz = plan.co_ein
    } else if (art === 3) {
        gx = 1.0
    } else {
        gx = plan.si_ein
    }
    const anteile: [number, number][] = []
    if (Math.abs(gz) > 1.0e-12) anteile.push([1, gz / plan.dehnung])
    if (Math.abs(gx) > 1.0e-12) anteile.push([3, gx / plan.dehnung])
    return anteile
}

// Maße eines Querschnitts der Liste, von cm in m
function voute_masse_in_m(q: typeof querschnittset[number]) {
    const f = form_aus_querschnitt(q)
    return { art: f.art, h: f.h / 100.0, b: f.b / 100.0, tw: f.tw / 100.0, tf: f.tf / 100.0, t: f.t / 100.0, r: f.r / 100.0 }
}

// true: Der Querschnitt darf am Anfang oder Ende einer Voute stehen, und alle Maße sind da
function voute_querschnitt_ok(q: typeof querschnittset[number]): boolean {
    if (!ist_voutenart(q.definedQuerschnitt)) return false
    if (ist_querschnittsform(q.definedQuerschnitt)) return form_ok(form_aus_querschnitt(q))
    return q.width > 0.0 && q.height > 0.0
}

function voute_mit_schubfaktor(obj: TCAD_Stab): boolean {
    const q = voute_querschnitte(obj)
    if (!q) return false
    return q.qa.schubfaktor !== 0.0 || q.qe.schubfaktor !== 0.0
}

const VOUTE_MAX = 20.0          // größtes Verhältnis der Maße am Anfang und Ende, darüber braucht die Reihenlösung sehr viele Teile

// Fehlermeldungen zur Eingabe einer Voute
function voute_pruefen(obj: TCAD_Stab): string[] {
    const texte: string[] = []
    const ende = obj.get_querschnitt_ende()
    const q = voute_querschnitte(obj)
    if (!q) {
        if (!querschnittset.some((qs) => qs.name === ende)) texte.push(msg(str`Stab ${obj.ID}: den Querschnitt ${ende} am Stabende gibt es nicht`))
        return texte
    }
    for (const qs of [q.qa, q.qe]) {
        if (!voute_querschnitt_ok(qs)) {
            texte.push(msg(str`Stab ${obj.ID}: Ein veränderlicher Querschnitt geht nur mit Rechteck, I-Querschnitt, Rohr oder Vollkreis, ${qs.name} gehört nicht dazu.`))
        }
    }
    if (texte.length > 0) return texte
    if (q.qa.definedQuerschnitt !== q.qe.definedQuerschnitt) {
        texte.push(msg(str`Stab ${obj.ID}: ${q.qa.name} am Stabanfang und ${q.qe.name} am Stabende müssen dieselbe Querschnittsart haben.`))
        return texte
    }
    if (q.qa.emodul !== q.qe.emodul || q.qa.wichte !== q.qe.wichte || q.qa.alphaT !== q.qe.alphaT || q.qa.faktor_dehn !== q.qe.faktor_dehn) {
        texte.push(msg(str`Stab ${obj.ID}: ${q.qa.name} und ${q.qe.name} brauchen gleiche Werte für E-Modul, Wichte, Temperaturdehnzahl und Dehnsteifigkeit.`))
    }
    if (1.0 + voute_steigung({ a: form_aus_querschnitt(q.qa), e: form_aus_querschnitt(q.qe) }) > VOUTE_MAX * (1.0 + 1.0e-9)) {
        texte.push(msg(str`Stab ${obj.ID}: Die Maße des Querschnitts dürfen sich im Stab höchstens um den Faktor ${VOUTE_MAX} ändern.`))
    }
    if (lasten_von(obj).some((last) => last.typ === 3)) {
        texte.push(msg(str`Stab ${obj.ID}: Vorspannung geht nicht mit veränderlichem Querschnitt.`))
    }
    return texte
}

// Fehlermeldungen zu einer Schwerachse neben den Knoten
function versatz_pruefen(obj: TCAD_Stab): string[] {
    const texte: string[] = []
    const lage = obj.get_voute_lage()
    if (lage === VOUTE_MITTE) return texte
    const starr = obj.aL > 0.0 || obj.aR > 0.0
    if (lage === VERSATZ_EIGEN) {
        if (starr) texte.push(msg(str`Stab ${obj.ID}: Der Versatz der Schwerachse (e_a, e_e) geht nicht mit starren Stabenden.`))
        if (einflusslinien) texte.push(msg(str`Stab ${obj.ID}: Der Versatz der Schwerachse (e_a, e_e) geht nicht bei Einflusslinien. Nimm dort die gerade Schwerachse.`))
    } else {
        if (starr) texte.push(msg(str`Stab ${obj.ID}: Eine Voute mit gerader Ober- oder Unterkante geht nicht mit starren Stabenden.`))
        if (einflusslinien) texte.push(msg(str`Stab ${obj.ID}: Eine Voute mit gerader Ober- oder Unterkante geht nicht bei Einflusslinien. Nimm dort die gerade Schwerachse.`))
    }
    return texte
}

//------------------------------------------------------------------------------------------------
// Elementlasten, mit denen gerechnet wird. Einflusslinien: statt der eingegebenen Lasten je Einflusslinie des Stabes eine
// Versetzung mit dem Sprung 1 (ihr Lastfall ist die Nummer der Einflusslinie), bei Verformungen die Einzellast 1 in globaler
// Richtung bzw. das Moment 1. Beim Fachwerkstab wirkt diese Last am Knoten (einfluss_knotenlasten)
function lasten_von(obj: TCAD_Stab): TCAD_ElLast[] {
    if (!einflusslinien) return obj.elast
    if (wander_lauf) return wander_lasten(obj)
    const lasten: TCAD_ElLast[] = []
    for (let i = 0; i < einfluss_liste.length; i++) {
        const linie = einfluss_liste[i]
        if (linie.obj !== obj) continue
        if (linie.verformung) {
            if (!stab_ist_biegestab(obj)) continue
            let Px = 0.0
            let Pz = 0.0
            let M = 0.0
            if (linie.groesse === 'u') Px = EINHEITSLAST
            else if (linie.groesse === 'w') Pz = EINHEITSLAST
            else M = EINHEITSLAST
            lasten.push(new TCAD_Einzellast(i + 1, linie.x, Pz, M, Px, 0.0, false))
            continue
        }
        const sprung = [0.0, 0.0, 0.0]
        sprung[linie.richtung] = EINHEITSSPRUNG
        lasten.push(new TCAD_Versetzung(i + 1, linie.x, sprung[0], sprung[1], sprung[2]))
    }
    return lasten
}

//------------------------------------------------------------------------------------------------
// Einflusslinien für u und w am Ende eines Fachwerkstabs: Last 1 am Knoten
function einfluss_knotenlasten(obj: TCAD_Stab, L: number, nodA: number, nodB: number): TLoads[] {
    const lasten: TLoads[] = []
    for (let i = 0; i < einfluss_liste.length; i++) {
        const linie = einfluss_liste[i]
        if (linie.obj !== obj || !linie.verformung) continue
        const kl = new TLoads()
        kl.lf = i + 1
        kl.node = nodA
        if (linie.x > L / 2.0) kl.node = nodB
        if (linie.groesse === 'u') kl.Px = kl.Px_org = EINHEITSLAST
        else kl.Pz = kl.Pz_org = EINHEITSLAST
        lasten.push(kl)
    }
    return lasten
}

//------------------------------------------------------------------------------------------------
// Einflusslinien: Was nur nichtlinear oder mit Lastfällen einen Sinn hat, wird abgewiesen
function einfluss_pruefen(fehler: (text: string) => void) {
    if (einfluss_liste.length === 0) {
        fehler(msg('Es ist keine Einflusslinie eingegeben. Wähle im Tab System den Knopf „Einflusslinie“ und tippe einen Stab oder ein Lager an.'))
        return
    }
    const richtungen = ["x'", "z'", 'φ']
    let mit_lastgurt = false
    let gebettet = false
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Stab
        if (obj.elTyp !== CAD_STAB) continue
        if (obj.lastgurt) mit_lastgurt = true
        const typ = obj.get_stabtyp()
        if (typ === 2 || typ === 3) fehler(msg(str`Stab ${obj.ID}: Einflusslinien gehen nicht mit Fachwerkstäben, die nur Zug oder nur Druck übertragen. Nimm einen normalen Fachwerkstab.`))
        if (!stab_ist_biegestab(obj)) continue
        if (ist_bernoullistab(typ) && (hat_schichtquerschnitt(typ, obj.name_querschnitt) || !querschnittset.some((q) => q.name === obj.name_querschnitt))) {
            fehler(msg(str`Stab ${obj.ID}: Einflusslinien gehen nicht mit Schichtenquerschnitten. Nimm den Timoshenko-, den Rubin- oder einen Bernoulli-Stab mit normalem Querschnitt.`))
        }
        if (spannglieder_im_stab(obj).some((s) => spannglied_ohne_verbund(s.g))) fehler(msg(str`Stab ${obj.ID}: Einflusslinien gehen nicht mit Spanngliedern ohne Verbund`))
        if ((obj.k_0 !== 0.0 || obj.k_1 !== 0.0) && !ist_rubinstab(typ)) gebettet = true
        for (let j = 0; j < 6; j++) {
            if (obj.gelenk[j] !== 1 || !obj.feder?.[j]) continue
            const kennlinie = get_federkennlinie(obj.feder[j] as string)
            if (kennlinie && kennlinie.typ !== 'linear') fehler(msg(str`Stab ${obj.ID}: Einflusslinien gehen nur mit linearen Federn, die Federkennlinie ${kennlinie.name} ist nichtlinear`))
        }
    }
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as TCAD_Lager
        if (obj.elTyp !== CAD_LAGER) continue
        const knoten = CADNodes[obj.index1].ID
        for (let j = 0; j < 3; j++) {
            const name = obj.node.feder?.[j]
            const kennlinie = name ? get_federkennlinie(name) : null
            if (kennlinie && kennlinie.typ !== 'linear') fehler(msg(str`Lager an Knoten ${knoten}: Einflusslinien gehen nur mit linearen Federn, die Federkennlinie ${kennlinie.name} ist nichtlinear`))
            if ((obj.node.ausfall?.[j] ?? 0) !== 0) fehler(msg(str`Lager an Knoten ${knoten}: Einflusslinien gehen nicht mit einem Lager, das ausfällt (Richtung ${richtungen[j]})`))
        }
    }
    if (!mit_lastgurt) fehler(msg('Einflusslinien: Die Last fährt über keinen Stab. Setze bei mindestens einem Stab das Häkchen „Last fährt über diesen Stab“ (Dialog Stab-Eigenschaften).'))
    if (gebettet) write_hinweis(msg('Hinweis: Bei gebetteten Stäben ist die Einflusslinie nur mit dem Rubin-Stab ohne Elementteilung genau. Teile andere Stäbe in genügend Elemente.'))
    for (const linie of einfluss_liste) {
        if (!linie.am_lager) {
            if (linie.obj.k_1 !== 0.0 && linie.richtung === 1) write_hinweis(msg(str`Hinweis Einflusslinie ${linie.name}: Mit der Schubbettung k_1 gilt sie für die gesamte Querkraft V + V_G aus Stab und Boden`))
            if (!stab_ist_biegestab(linie.obj)) {
                if (linie.groesse === 'V' || linie.groesse === 'M') fehler(msg(str`Einflusslinie ${linie.name}: Ein Fachwerkstab hat nur eine Normalkraft`))
                if (linie.groesse === 'φ') fehler(msg(str`Einflusslinie ${linie.name}: Für einen Fachwerkstab gibt es keine Verdrehung φ`))
                if (linie.groesse === 'u' || linie.groesse === 'w') {
                    const L = Math.hypot(get_cad_node_X(linie.obj.index2) - get_cad_node_X(linie.obj.index1), get_cad_node_Z(linie.obj.index2) - get_cad_node_Z(linie.obj.index1))
                    if (Math.min(Math.abs(linie.x), Math.abs(linie.x - L)) > 0.001) fehler(msg(str`Einflusslinie ${linie.name}: Beim Fachwerkstab muss die Stelle x = 0 oder x = ${myFormat(L, 0, 3)} m sein.`))
                }
            }
        } else {
            const starr = linie.obj.node.L_org[linie.richtung] === 1
            if (System === FACHWERK && linie.richtung === 2) fehler(msg(str`Einflusslinie ${linie.name}: Im Fachwerk gibt es kein Einspannmoment`))
            else if (!starr && !(lagerfeder(linie) > 0.0)) fehler(msg(str`Einflusslinie ${linie.name}: Das Lager hält in dieser Richtung nicht`))
        }
    }
}

// Steifigkeit der Lagerfeder in der Richtung der Einflusslinie, 0 = keine Feder
function lagerfeder(linie: TEinflusslinie): number {
    const lager = linie.obj.node as TNode
    const name = lager.feder?.[linie.richtung]
    if (name) return get_federkennlinie(name)?.c ?? 0.0
    return [lager.kx, lager.kz, lager.kphi][linie.richtung]
}

//------------------------------------------------------------------------------------------------
export function cad_rechnen(nur_pruefen = false) {
    kennlinien_hinweis.clear()
    if (einflusslinien) einfluss_sammeln()

    console.log("in cad_rechnen")
    let fatal_error = true;

    const elHaupt = document.getElementById('id_haupt');
    let shadow = elHaupt?.shadowRoot;
    if (!shadow) return fatal_error;

    let anzahl_festhaltungen = 0
    fatal_error = false;
    anzahl_fehler_cad = 0;
    lagerung_zu_wenig = false;

    // Schichtenstab (doku/entwurf/schichtenstab_entwurf.md): linear nach Th. I. O., Th. II. O. Art A und Dynamik,
    // nichtlineares Material nach Th. I. O.; ohne Bettung, Vorspannung, Spannschloss, Bauphasen und Kriechen; Querschnitt und Bewehrungszuordnungen prüfen
    {
        let fehler_schicht = 0
        const fehler = (t: string) => { write_fehler(t); fehler_schicht++ }
        const bewehrung_querschnitt_pruefen = (obj: TCAD_Stab, ql: (typeof querschnittset)[number] | undefined) => {
            if (ql && !(ql.height > 0)) fehler(msg(str`Stab ${obj.ID}: für Bewehrung und Spannglied braucht der Querschnitt ${ql.name} eine Höhe h`))
            if (ql && !(ql.emodul > 0)) fehler(msg(str`Stab ${obj.ID}: für Bewehrung und Spannglied braucht der Querschnitt ${ql.name} einen E-Modul`))
        }
        const versetzung_pruefen = (obj: TCAD_Stab, last: TCAD_Versetzung, ist_schicht: boolean) => {
            if (ist_schicht) fehler(msg(str`Stab ${obj.ID}: Unstetigkeit nicht bei Schichtenstäben. Nimm den Timoshenko-, den Rubin- oder einen Bernoulli-Stab mit normalem Querschnitt.`))
            if (hat_bauphasen(nkombinationen)) fehler(msg(str`Stab ${obj.ID}: Unstetigkeit nicht mit Bauphasen`))
            if (hat_zeiteffekte(nkombinationen)) fehler(msg(str`Stab ${obj.ID}: Unstetigkeit nicht mit Kriechen und Schwinden`))
            if (System === FACHWERK || !ist_biegestab(obj.get_stabtyp())) {
                if (last.dw !== 0.0 || last.dphi !== 0.0) fehler(msg(str`Stab ${obj.ID}: beim Fachwerkstab gibt es nur die Unstetigkeit Δu, Δw und Δφ müssen null sein`))
            } else {
                if (last.dw !== 0.0 && THIIO_flag === 1) fehler(msg(str`Stab ${obj.ID}: Unstetigkeit Δw nur nach Theorie I. Ordnung`))
                if (spannglieder_im_stab(obj).some((s) => spannglied_ohne_verbund(s.g))) fehler(msg(str`Stab ${obj.ID}: Unstetigkeit nicht in Stäben mit Spannglied ohne Verbund`))
            }
        }
        if (einflusslinien) {
            einfluss_pruefen(fehler)
            const lasten_text = einfluss_lasten_lesen(shadow)
            if (lasten_text !== '') fehler(lasten_text)
            if (fehler_schicht > 0) { anzahl_fehler_cad += fehler_schicht; return true }
        }
        let hat_schicht = false, hat_bernoulli = false, hat_rubin = false, ideell_vorsp = false, ideell_bew = false
        for (let i = 0; i < list.size; i++) {
            const obj = list.getNext(i) as TCAD_Stab;
            if (obj.elTyp !== CAD_STAB) continue
            const ql_name = querschnittset.find((q) => q.name === obj.name_querschnitt)
            // Bernoulli-Stab: mit Schichtquerschnitt (auch, wenn es den Namen gar nicht gibt) oder mit normalem Querschnitt
            const ist_schicht = ist_bernoullistab(obj.get_stabtyp()) && (hat_schichtquerschnitt(obj.get_stabtyp(), obj.name_querschnitt) || !ql_name)
            const ist_bernoulli = ist_bernoullistab(obj.get_stabtyp()) && !ist_schicht
            const ist_rubin = System !== FACHWERK && ist_rubinstab(obj.get_stabtyp())
            const ist_biege = System !== FACHWERK && obj.get_stabtyp() === STABTYP_BIEGESTAB
            // Kriechen und Schwinden (auch Fachwerkstäbe): ohne wirksame Dicke wären Kriechzahl und Schwindmaß unbrauchbar
            if (!ist_schicht && !ist_bernoulli && !ist_rubin && ql_name && hat_zeiteffekte(nkombinationen) && beton_aktiv(ql_name.beton)) {
                const h0_eingabe = ql_name.beton!.h0
                if (!(h0_eingabe > 0) && !(h0_aller_arten(ql_name) > 0)) {
                    fehler(msg(str`Stab ${obj.ID}: Kriechen und Schwinden brauchen die wirksame Dicke h0. Beim Querschnitt ${ql_name.name} lässt sie sich nicht berechnen, gib sie im Querschnittsdialog ein.`))
                }
            }
            for (const last of lasten_von(obj)) {
                if (last.typ === 6) versetzung_pruefen(obj, last as TCAD_Versetzung, ist_schicht)
            }
            if (!ist_schicht && !ist_bernoulli && !ist_rubin && !ist_biege) continue
            const sg = spannglieder_im_stab(obj)
            if (ist_rubin) {
                hat_rubin = true
                if ((obj.bewehrung ?? []).length > 0) {
                    // ideelle Querschnittswerte (ideell.ts) wie beim Timoshenko-Stab, EA und EI müssen im Element konstant sein
                    if (obj.get_querschnitt_ende() !== '') fehler(msg(str`Stab ${obj.ID}: Rubin-Stab mit veränderlichem Querschnitt nur ohne Bewehrung. Nimm einen Bernoulli-Stab mit Schichtenquerschnitt.`))
                    bewehrung_querschnitt_pruefen(obj, ql_name)
                }
                if (sg.length > 0) fehler(msg(str`Stab ${obj.ID}: Rubin-Stab nur ohne Spannglied. Nimm den Timoshenko-Stab oder einen Bernoulli-Stab mit Schichtenquerschnitt.`))
                if (hat_zeiteffekte(nkombinationen) && beton_aktiv(ql_name?.beton)) fehler(msg(str`Stab ${obj.ID}: Kriechen und Schwinden gehen nicht beim Rubin-Stab. Nimm den Timoshenko-Stab.`))
                if (obj.get_querschnitt_ende() !== '') {
                    for (const text of voute_pruefen(obj)) fehler(text)
                }
                for (const text of versatz_pruefen(obj)) fehler(text)
            } else if (ist_bernoulli) {
                hat_bernoulli = true
                if ((obj.bewehrung ?? []).length > 0) fehler(msg(str`Stab ${obj.ID}: Bernoulli-Stab mit normalem Querschnitt nur ohne Bewehrung. Nimm einen Schichtenquerschnitt oder den Timoshenko-Stab.`))
                if (sg.length > 0) fehler(msg(str`Stab ${obj.ID}: Bernoulli-Stab mit normalem Querschnitt nur ohne Spannglied. Nimm einen Schichtenquerschnitt oder den Timoshenko-Stab.`))
                if (hat_zeiteffekte(nkombinationen) && beton_aktiv(ql_name?.beton)) fehler(msg(str`Stab ${obj.ID}: Kriechen und Schwinden gehen nicht beim Bernoulli-Stab. Nimm den Timoshenko-Stab.`))
            } else if (ist_schicht) {
                hat_schicht = true
                const q = schichtquerschnitt_von(obj.name_querschnitt)
                if (!q) fehler(msg(str`Stab ${obj.ID}: Schichtenquerschnitt ${obj.name_querschnitt} gibt es nicht`))
                else if (schicht_pruefen(q) !== '') fehler(msg(str`Stab ${obj.ID}: Schichtenquerschnitt ${q.name} ist fehlerhaft (${schicht_pruefen(q)})`))
            } else if (sg.length > 0 || (obj.bewehrung ?? []).length > 0) {
                // Biegestab mit Bewehrung bzw. Spannglied: ideelle Querschnittswerte (ideell.ts)
                ideell_bew = true
                bewehrung_querschnitt_pruefen(obj, ql_name)
                if (sg.length > 0 && lasten_von(obj).some((l) => l.typ === 3)) ideell_vorsp = true
            }
            for (const s of sg) if (s.richtung !== 1)
                fehler(msg(str`Stab ${obj.ID}: läuft gegen die Richtung des Spannglieds ${s.g.name} (Stab umdrehen)`))
            for (const last of lasten_von(obj)) {
                if (last.typ !== 3) continue
                const name = (last as TCAD_Vorspannung).spannglied ?? ''
                if (ist_schicht && sg.length === 0) fehler(msg(str`Stab ${obj.ID}: Vorspannung beim Schichtenstab nur über ein Spannglied, durch diesen Stab läuft keins`))
                else if (name !== '' && !sg.some((s) => s.g.name === name)) fehler(msg(str`Stab ${obj.ID}: das Spannglied ${name} läuft nicht durch diesen Stab`))
            }
            for (const z of obj.bewehrung ?? []) {
                const f = zuordnung_pruefen(z)
                if (f !== '') fehler(msg(str`Stab ${obj.ID}: Bewehrung ${z.satz}: ${f}`))
            }
        }
        for (const g of spannglieder) {
            const satz = bewehrungssaetze.find((b) => b.name === g.satz)
            if (!satz) fehler(msg(str`Spannglied ${g.name}: den Spannstahlsatz ${g.satz} gibt es nicht`))
            else if (satz.art !== 'spann') fehler(msg(str`Spannglied ${g.name}: ${g.satz} ist kein Spannstahlsatz`))
            const f = spannglied_pruefen(g)
            if (f !== '') fehler(msg(str`Spannglied ${g.name}: ${f}`))
            for (let i = 0; i < list.size; i++) {
                const obj = list.getNext(i) as TCAD_Stab;
                if (obj.elTyp !== CAD_STAB || ist_bernoullistab(obj.get_stabtyp())) continue
                if (System !== FACHWERK && ist_biegestab(obj.get_stabtyp())) continue
                if (spannglieder_im_stab(obj).some((s) => s.g === g))
                    write_hinweis(msg(str`Hinweis: das Spannglied ${g.name} läuft durch Stab ${obj.ID}, einen Fachwerkstab; dort wirkt es nicht`))
            }
        }
        if (!einflusslinien) spann_grenzen_hinweise()
        const ohne_verbund = spannglieder_ohne_verbund_pruefen(fehler)
        if (ohne_verbund.vorhanden) {
            const elStadyn = shadow.getElementById("id_stadyn") as HTMLSelectElement | null
            if (hat_bauphasen(nkombinationen) || hat_zeiteffekte(nkombinationen)) fehler(msg('Spannglied ohne Verbund: Bauphasen und Kriechen kommen in einer späteren Ausbaustufe'))
            else if (matprop_flag === 1) {
                if (ohne_verbund.biegestab) fehler(msg('Spannglied ohne Verbund: mit nichtlinearen Materialeigenschaften nur in Bernoulli-Stäben mit Schichtenquerschnitt, nicht in Timoshenko-Stäben'))
                for (const name of ohne_verbund.ohne_betonstahl) {
                    write_hinweis(msg(str`Hinweis: Spannglied ${name} ohne Verbund läuft durch Schichtenstäbe ohne Betonstahl. Dort verteilen sich die Risse nicht, und das Ergebnis hängt nach dem Reißen von der Elementteilung ab. Lege Betonstahl ein.`))
                }
            }
            if (THIIO_flag === 1 && ohne_verbund.biegestab) fehler(msg('Spannglied ohne Verbund: nach Theorie II. Ordnung nur in Bernoulli-Stäben mit Schichtenquerschnitt, nicht in Timoshenko-Stäben'))
            if (elStadyn && elStadyn.value !== '0') fehler(msg('Spannglied ohne Verbund: vorerst nur statisch, nicht in der Dynamik'))
        }
        if (hat_schicht) {
            // nichtlineares Material (Stufe 4b), nach Th. II. O. mit Art B (von Kármán, Stufe 4c)
            if (hat_bauphasen(nkombinationen) || hat_zeiteffekte(nkombinationen)) fehler(msg('Schichtenstab: Bauphasen und Kriechen kommen in einer späteren Ausbaustufe'))
            // Entlastung und Wiederbelastung des Materials sind nicht zyklisch beschrieben (Entwurf Zeitintegration, Stufe 6)
            if (zeitintegration && matprop_zv > 0) fehler(msg('Schichtenstab: bei der Zeitintegration nur mit linearen Materialeigenschaften, es fehlen Materialgesetze für wechselnde Belastung'))
        }
        if (hat_rubin) {
            const elStadyn = shadow.getElementById("id_stadyn") as HTMLSelectElement | null
            let art = elStadyn ? elStadyn.value : '0'
            if (einflusslinien) art = '0'
            const text = msg('Rubin-Stab: In der Dynamik nur Eigenfrequenzen und Eigenformen, kein Zeitverlauf und kein Antwortspektrum. Nimm dafür den Timoshenko- oder einen Bernoulli-Stab.')
            if (art !== '0' && (art !== '1' || zeitverlauf_rechnen())) fehler(text)
            if (hat_bauphasen(nkombinationen)) fehler(msg('Rubin-Stab: nicht mit Bauphasen. Nimm den Timoshenko-Stab.'))
        }
        if (hat_bernoulli && hat_bauphasen(nkombinationen)) fehler(msg('Bernoulli-Stab: Bauphasen kommen in einer späteren Ausbaustufe. Nimm den Timoshenko-Stab.'))
        if (ideell_bew && hat_zeiteffekte(nkombinationen)) fehler(msg('Timoshenko-Stab mit Bewehrung bzw. Spannglied: Kriechen kommt in einer späteren Ausbaustufe'))
        if (ideell_vorsp) {
            // Vorspannung über ein Spannglied beim Biegestab: Einspannkräfte und Verformungen im Stab nach Th. I. O.
            if (THIIO_flag === 1) fehler(msg('Vorspannung über ein Spannglied beim Timoshenko-Stab nur nach Theorie I. Ordnung; für Th. II. O. den Bernoulli-Stab mit Schichtenquerschnitt nehmen'))
            if (hat_bauphasen(nkombinationen)) fehler(msg('Vorspannung über ein Spannglied beim Timoshenko-Stab: Bauphasen kommen in einer späteren Ausbaustufe'))
        }
        if (fehler_schicht > 0) { anzahl_fehler_cad += fehler_schicht; return true }
    }
    let check_max_lastfall = 1   // für Eigengewichtslastfall

    // Markiere alle Knoten /Punkte, an denen Stäbe hängen

    for (let i = 0; i < CADNodes.length; i++) CADNodes[i].nel = 0  // init

    set_nelem_Balken_Bettung(0)
    set_nelem(0)

    let nNodeDisps = 0;

    let nnodalMass = 0
    let nknlast = 0
    let elNo = 0
    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as TCAD_Stab;
        if (obj.elTyp === CAD_KNLAST) { if (!einflusslinien) nknlast++; }     // Einflusslinien: Lasten bleiben eingegeben, wirken aber nicht
        else if (obj.elTyp === CAD_KNMASSE) nnodalMass++;
        else if (obj.elTyp === CAD_KNOTVERFORMUNG) { if (!einflusslinien) nNodeDisps++; }
        else if (obj.elTyp === CAD_STAB) {
            elNo++;
            obj.elNo = elNo;
            let index = obj.index1;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Anfang von Stab " + (+i + 1) + "hängt an keinem Knoten, FATAL ERROR");
            }
            index = obj.index2;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Ende von Stab " + (+i + 1) + "hängt an keinem Knoten, FATAL ERROR");
            }

            inc_nelem();
        }
    }
    set_nelem_Balken(nelem);
    set_nelemTotal(nelem);
    set_nloads(nknlast);
    set_nNodeDisps(nNodeDisps);


    set_nnodes(0);
    node.length = 0
    fe_knoten_ort = []

    // alte FE-Nummern verwerfen: ein Knoten, der früher an einem Stab hing, behielt sonst seine
    // Nummer, und Lager/Lasten daran landeten nach dem Löschen von Stäben auf einem anderen Knoten
    for (let i = 0; i < CADNodes.length; i++) CADNodes[i].index_FE = -1

    for (let i = 0; i < CADNodes.length; i++) {
        if (CADNodes[i].nel > 0) {
            node.push(new TNode())
            node[nnodes].x = CADNodes[i].x
            node[nnodes].z = CADNodes[i].z
            node[nnodes].is_used = true
            CADNodes[i].index_FE = nnodes
            fe_knoten_ort.push({ cad: i })
            if (System === FACHWERK) node[nnodes].L_org[2] = node[nnodes].L[2] = 1;   // Drehfreiheitsgrad festhalten
            inc_nnodes();
        }
    }

    set_nnodesTotal(nnodes)

    // deckungsgleiche Knoten (z. B. aus älteren Dateien oder durch Verschieben entstanden): die Stäbe
    // daran sehen verbunden aus, sind es statisch aber nicht -> melden statt falsch rechnen
    for (let i = 0; i < nnodes; i++) {
        for (let j = i + 1; j < nnodes; j++) {
            const dx = node[i].x - node[j].x, dz = node[i].z - node[j].z;
            if (dx * dx + dz * dz < 0.01 * 0.01) {
                write_fehler(msg(str`Am Ort (x=${node[i].x}, z=${node[i].z}) liegen zwei Knoten übereinander, die Stäbe daran sind nicht miteinander verbunden`));
                fatal_error = true; anzahl_fehler_cad++;
            }
        }
    }

    // Knotenelemente an Knoten ohne Stab gehen nicht in die Berechnung ein -> klare Meldung
    for (const obj of list) {
        let name = ''
        if (einflusslinien && obj.elTyp !== CAD_LAGER) continue
        if (obj.elTyp === CAD_LAGER) name = msg('Lager')
        else if (obj.elTyp === CAD_KNLAST) name = msg('Knotenlast')
        else if (obj.elTyp === CAD_KNOTVERFORMUNG) name = msg('Knotenverformung')
        else if (obj.elTyp === CAD_KNMASSE) name = msg('Knotenmasse')
        else continue
        const k = CADNodes[obj.index1]
        if (k.index_FE < 0) {
            write_fehler(msg(str`${name} bei (x=${k.x}, z=${k.z}): an diesem Knoten hängt kein Stab`))
            fatal_error = true; anzahl_fehler_cad++;
        }
    }

    //          E l e m e n t t e i l u n g
    //
    // Jeder CAD-Stab wird in Teilelemente zerlegt: Knoten an Einzellasten, an den Grenzen von
    // Teilstreckenlasten und dazwischen nach der gewünschten Anzahl Elemente. Positionen x sind ab
    // Beginn des elastischen Stabteils gemessen. Neue Knoten werden hinter den CAD-Knoten angehängt.

    const plaene: TTeilPlan[] = []
    const knotenlasten_einzellast: TLoads[] = []                  // Einzellasten an Zwischenknoten bzw. Längsanteil am Stabende
    const einzellasten_art6: { element: number, lf: number, x: number, P: number, M: number }[] = []

    {
        // Systemgröße für die Fangtoleranz: Diagonale um alle Knoten
        let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity
        for (let i = 0; i < nnodes; i++) {
            xmin = Math.min(xmin, node[i].x); xmax = Math.max(xmax, node[i].x)
            zmin = Math.min(zmin, node[i].z); zmax = Math.max(zmax, node[i].z)
        }
        const D = nnodes > 0 ? Math.sqrt((xmax - xmin) ** 2 + (zmax - zmin) ** 2) : 1.0

        let ielem = 0
        for (let i = 0; i < list.size; i++) {
            const obj = list.getNext(i) as TCAD_Stab;
            if (obj.elTyp !== CAD_STAB) continue

            const nodA = CADNodes[obj.index1].index_FE
            const nodB = CADNodes[obj.index2].index_FE
            const dx = node[nodB].x - node[nodA].x
            const dz = node[nodB].z - node[nodA].z
            const L = Math.sqrt(dx * dx + dz * dz)
            const co_ein = L > 1e-12 ? dx / L : 1.0
            const si_ein = L > 1e-12 ? dz / L : 0.0
            // Schwerachse neben den Knoten: der Stab liegt auf seiner Schwerachse, starre Arme führen zu den Knoten
            const versatz = achsversatz(obj, co_ein, si_ein)
            let co = co_ein
            let si = si_ein
            let L_achse = L
            if (versatz.some((v) => v !== 0.0)) {
                const dx_achse = dx + versatz[2] - versatz[0]
                const dz_achse = dz + versatz[3] - versatz[1]
                L_achse = Math.sqrt(dx_achse * dx_achse + dz_achse * dz_achse)
                co = dx_achse / L_achse
                si = dz_achse / L_achse
            }
            const dehnung = L > 1e-12 ? L_achse / L : 1.0          // Stellen x der Eingabe gelten auf der Systemlinie
            const L_el = L_achse - obj.aL - obj.aR
            const bernoulli = ist_bernoullistab(obj.get_stabtyp())
            const teilbar = System !== FACHWERK && ist_biegestab(obj.get_stabtyp()) && L_el > 1e-9
            const tol = Math.min(0.01 * L_el, 1e-3 * D)
            const eps = 1e-9 * Math.max(1.0, L)

            if (L > 1e-12 && L_el <= 1e-9) {
                write_fehler(msg(str`Stab ${obj.elNo}: die starren Enden sind zusammen nicht kürzer als der Stab`))
                fatal_error = true; anzahl_fehler_cad++;
            }

            // Federgelenke: Kennlinie muss existieren und zur Freigabe (N, V, M) passen
            // (Hinweis auf nichtlineare Kennlinie in linearer Rechnung je Kennlinie nur einmal)
            if (System !== FACHWERK && ist_biegestab(obj.get_stabtyp())) {
                for (let i = 0; i < 6; i++) {
                    const name = obj.gelenk[i] === 1 ? obj.feder?.[i] : null
                    if (!name) continue
                    const kennlinie = get_federkennlinie(name)
                    const freigabe = ['Na', 'Va', 'Ma', 'Ne', 'Ve', 'Me'][i]
                    if (!kennlinie) {
                        write_fehler(msg(str`Stab ${obj.elNo}: die Federkennlinie ${name} am Gelenk ${freigabe} gibt es nicht`))
                        fatal_error = true; anzahl_fehler_cad++;
                    } else if (kennlinie.art !== art_der_freigabe(i)) {
                        write_fehler(msg(str`Stab ${obj.elNo}: die Federkennlinie ${name} (${kennlinie.art}) passt nicht zum Gelenk ${freigabe}`))
                        fatal_error = true; anzahl_fehler_cad++;
                    } else if (kennlinie.typ !== 'linear' && matprop_flag === 0 && matprop_zv === 0 && !kennlinien_hinweis.has(name)) {
                        kennlinien_hinweis.add(name)
                        write_hinweis(msg(str`Hinweis: die Federkennlinie ${name} ist nichtlinear, wird aber mit der Steigung c linear gerechnet. Für Fließen „Materialeigenschaften nichtlinear“ wählen.`))
                    }
                }
            }

            let teilung = { xs: [0.0, Math.max(L_el, 0.0)], feste: [0.0, Math.max(L_el, 0.0)], hinweise: [] as string[] }
            if (teilbar) {
                const p_einzel: number[] = [], p_strecke: number[] = []
                for (const last of lasten_von(obj)) {
                    if (last.typ === 1) p_einzel.push((last as TCAD_Einzellast).xe * dehnung)
                    else if (last.typ === 6) p_einzel.push((last as TCAD_Versetzung).xv * dehnung)
                    else if (last.typ === 0) {
                        p_strecke.push((last as TCAD_Streckenlast).xa * dehnung)
                        if ((last as TCAD_Streckenlast).xb >= 0.0) p_strecke.push((last as TCAD_Streckenlast).xb * dehnung)
                    }
                }
                if (bernoulli || ist_ideell_bewehrbar(obj.get_stabtyp())) p_strecke.push(...bewehrung_grenzen(obj.bewehrung ?? [], L_el))   // konstante Bewehrung je Teilelement
                if (bernoulli || obj.get_stabtyp() === STABTYP_BIEGESTAB) for (const s of spannglieder_im_stab(obj)) p_strecke.push(...spannglied_teilung(s.g, s.s0, L_el))   // Verlauf je Teilelement ein Polynom
                teilung = stab_teilen(L_el, obj.nTeil, tol, p_einzel, p_strecke)
                for (const h of teilung.hinweise) write_hinweis(msg(str`Stab ${obj.elNo}: Lastpunkt zusammengefasst (Abstand kleiner ${myFormat(tol, 1, 4)} m): ${h}`))
            }

            // FE-Knoten entlang des Stabes
            const nod = [nodA]
            for (let k = 1; k < teilung.xs.length - 1; k++) {
                const s = obj.aL + teilung.xs[k]
                node.push(new TNode())
                node[nnodes].x = node[nodA].x + versatz[0] + co * s
                node[nnodes].z = node[nodA].z + versatz[1] + si * s
                node[nnodes].is_used = true
                nod.push(nnodes)
                fe_knoten_ort.push({ stab: obj, x: teilung.xs[k] })
                inc_nnodes();
            }
            nod.push(nodB)

            const plan: TTeilPlan = { obj, nod, xs: teilung.xs, feste: teilung.feste, L_el, tol, teilbar, elem0: ielem, co, si, versatz, co_ein, si_ein, dehnung }
            plaene.push(plan)
            const n = teilung.xs.length - 1
            ielem += n

            // Einzellasten: an Zwischenknoten als Knotenlast; am Rand des elastischen Teils Quer-
            // anteil und Moment als Elementlast (Lastseite eines Gelenks, Hebelarm starres Ende),
            // Längsanteil als Knotenlast am Endknoten (der starre Arm liegt in Stabrichtung)
            if (einflusslinien && wander_lauf) knotenlasten_einzellast.push(...wander_knotenlasten(obj))
            else if (einflusslinien && !teilbar) knotenlasten_einzellast.push(...einfluss_knotenlasten(obj, L_el, nodA, nodB))
            for (const last of lasten_von(obj)) {
                if (last.typ !== 1) continue
                const el_last = last as TCAD_Einzellast
                if (!teilbar) {
                    write_fehler(msg(str`Stab ${obj.elNo}: Einzellasten sind auf Fachwerkstäben nicht möglich`))
                    fatal_error = true; anzahl_fehler_cad++;
                    continue
                }
                const x_last = el_last.xe * dehnung
                if (x_last < -eps || x_last > L_el + eps) {
                    if (einflusslinien) write_fehler(msg(str`Einflusslinie ${einfluss_liste[el_last.lastfall - 1].name}: Die Stelle x liegt nicht im elastischen Stabteil (0 bis ${myFormat(L_el, 1, 3)} m)`))
                    else write_fehler(msg(str`Stab ${obj.elNo}: Angriffspunkt der Einzellast x=${el_last.xe} liegt nicht im elastischen Stabteil (0 bis ${myFormat(L_el, 1, 3)} m)`))
                    fatal_error = true; anzahl_fehler_cad++;
                    continue
                }
                const [Pxg, Pzg] = el_last.get_global(co_ein, si_ein)
                const M = el_last.M
                const lf = el_last.lastfall
                const x = fange_punkt(Math.min(Math.max(x_last, 0.0), L_el), teilung.feste, tol)

                if (x <= eps || x >= L_el - eps) {
                    const links = x <= eps
                    const N = Pxg * co + Pzg * si          // Längsanteil
                    const Q = -Pxg * si + Pzg * co         // Queranteil (lokal z)
                    const e = links ? ielem - n : ielem - 1
                    if (Q !== 0.0 || M !== 0.0) {
                        einzellasten_art6.push({ element: e, lf, x: links ? 0.0 : teilung.xs[n] - teilung.xs[n - 1], P: Q, M })
                    }
                    if (Math.abs(N) > 1e-12) {
                        if (obj.gelenk[links ? 0 : 3] === 1) {
                            if (einflusslinien) write_fehler(msg(str`Einflusslinie ${einfluss_liste[lf - 1].name}: Am Stabende ist ein Normalkraftgelenk. Nimm die Verschiebung am Nachbarstab oder eine Stelle x im Stab.`))
                            else write_fehler(msg(str`Stab ${obj.elNo}: Einzellast mit Längsanteil am Stabende mit Normalkraftgelenk ist nicht möglich`))
                            fatal_error = true; anzahl_fehler_cad++;
                        } else {
                            const kl = new TLoads()
                            kl.node = links ? nodA : nodB; kl.lf = lf
                            kl.Px = kl.Px_org = N * co; kl.Pz = kl.Pz_org = N * si
                            kl.p[2] = links ? kl.Px * versatz[1] - kl.Pz * versatz[0] : kl.Px * versatz[3] - kl.Pz * versatz[2]
                            knotenlasten_einzellast.push(kl)
                        }
                    }
                } else {
                    const k = teilung.xs.indexOf(x)
                    const kl = new TLoads()
                    kl.node = nod[k]; kl.lf = lf
                    kl.Px = kl.Px_org = Pxg; kl.Pz = kl.Pz_org = Pzg; kl.p[2] = M
                    knotenlasten_einzellast.push(kl)
                }
            }
        }

        // Bezeichnungen der generierten Elemente: Stabnummer bzw. Stabnummer.Teilnummer
        const namen: string[] = [], gruppe: number[] = []
        for (const plan of plaene) {
            const n = plan.xs.length - 1
            for (let k = 0; k < n; k++) {
                namen[plan.elem0 + k] = n > 1 ? plan.obj.elNo + '.' + (k + 1) : String(plan.obj.elNo)
                gruppe[plan.elem0 + k] = plan.obj.elNo
            }
        }
        set_elementnamen(namen, gruppe)

        set_nnodesTotal(nnodes)
        set_nelem(ielem)
        set_nelem_Balken(ielem)
        set_nelemTotal(ielem)
    }

    let el = shadow.getElementById("id_button_nnodes") as drButtonPM;
    el.setValue(nnodes);

    let elTab = shadow.getElementById("id_knoten_tabelle");
    elTab?.setAttribute("nzeilen", String(nnodes));
    elTab?.setAttribute("clear", "0");

    {
        let el = shadow.getElementById('id_knoten_tabelle') as HTMLElement;
        let tabelle = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

        for (let i = 1; i < tabelle.rows.length; i++) {
            for (let j = 1; j < 3; j++) {
                let child = tabelle.rows[i].cells[j].firstElementChild as HTMLInputElement;
                if (j === 1) child.value = myFormat_en(node[i - 1].x, 2, 3);
                else if (j === 2) child.value = myFormat_en(node[i - 1].z, 2, 3);
            }
        }

        // jetzt die Lager


        let ndof = 3
        if (System === FACHWERK) ndof = 2

        for (let i = 0; i < list.size; i++) {
            let obj = list.getNext(i) as TCAD_Lager;
            if (obj.elTyp === CAD_LAGER) {
                let index = obj.index1;
                if (index > -1) {
                    let ind = CADNodes[index].index_FE
                    if (ind < 0) continue;   // Knoten ohne Stab, bereits oben gemeldet
                    // Knotenfedern mit Kennlinie (Steifigkeit c der Kennlinie statt k) oder Ausfall (Stufe 3a)
                    const k_lager = [obj.node.kx, obj.node.kz, obj.node.kphi]
                    node[ind].feder = [null, null, null]
                    node[ind].ausfall = [0, 0, 0]
                    for (let j = 0; j < ndof; j++) {
                        if (obj.node.L_org[j] === 1) {
                            // starre Richtung mit Ausfall: nichtlinear als sehr steife Feder mit Ausfall (rechnen.ts)
                            const aus = obj.node.ausfall?.[j] ?? 0
                            if (aus !== 0) {
                                node[ind].ausfall[j] = aus
                                if (matprop_zv > 0 && !starre_lager_mit_ausfall() && !kennlinien_hinweis.has('#ausfall_starr')) {
                                    kennlinien_hinweis.add('#ausfall_starr')
                                    write_hinweis(msg('Hinweis Zeitverlauf: starre Lager mit Ausfall werden im Zeitverlauf als starre Lager ohne Ausfall gerechnet; abheben können sie nur bei der Zeitintegration mit HHT-α oder Newmark, sonst eine Knotenfeder mit Kennlinie und Ausfall verwenden'))
                                } else if (matprop_flag === 0 && matprop_zv === 0 && !kennlinien_hinweis.has('#ausfall_starr')) {
                                    kennlinien_hinweis.add('#ausfall_starr')
                                    write_hinweis(msg('Hinweis: der Ausfall starrer Lager wird nur bei „Materialeigenschaften nichtlinear“ berücksichtigt, sonst bleiben sie in beiden Richtungen starr.'))
                                }
                            }
                            continue
                        }
                        const name = obj.node.feder?.[j] ?? null
                        const aus = obj.node.ausfall?.[j] ?? 0
                        const richtung = ["x'", "z'", 'φ'][j]
                        if (name) {
                            const kennlinie = get_federkennlinie(name)
                            if (!kennlinie) {
                                write_fehler(msg(str`Lager an Knoten ${ind + 1}: die Federkennlinie ${name} in Richtung ${richtung} gibt es nicht`))
                                fatal_error = true; anzahl_fehler_cad++;
                                continue
                            }
                            if (!knotenfeder_passt(kennlinie.art, j)) {
                                write_fehler(msg(str`Lager an Knoten ${ind + 1}: die Federkennlinie ${name} (${kennlinie.art}) passt nicht zur Richtung ${richtung}`))
                                fatal_error = true; anzahl_fehler_cad++;
                                continue
                            }
                            k_lager[j] = kennlinie.c
                            node[ind].feder[j] = name
                            if (kennlinie.typ !== 'linear' && matprop_flag === 0 && matprop_zv === 0 && !kennlinien_hinweis.has(name)) {
                                kennlinien_hinweis.add(name)
                                write_hinweis(msg(str`Hinweis: die Federkennlinie ${name} ist nichtlinear, wird aber mit der Steigung c linear gerechnet. Für Fließen „Materialeigenschaften nichtlinear“ wählen.`))
                            }
                        }
                        if (aus !== 0 && k_lager[j] > 0.0) {
                            node[ind].ausfall[j] = aus
                            if (matprop_flag === 0 && matprop_zv === 0 && !kennlinien_hinweis.has('#ausfall')) {
                                kennlinien_hinweis.add('#ausfall')
                                write_hinweis(msg('Hinweis: der Ausfall von Lagerfedern wird nur bei „Materialeigenschaften nichtlinear“ berücksichtigt, sonst wirken die Federn in beiden Richtungen.'))
                            }
                        }
                    }

                    for (let j = 0; j < ndof; j++) {
                        let child = tabelle.rows[ind + 1].cells[j + 3].firstElementChild as HTMLInputElement;
                        if (obj.node.L_org[j] === 1) {
                            child.value = '1'
                            node[ind].L_org[j] = node[ind].L[j] = 1
                            anzahl_festhaltungen++
                        }
                        else {
                            if (j === 0) {
                                child.value = String(node[ind].kx)
                                node[ind].L_org[j] = node[ind].L[j] = k_lager[0]
                                node[ind].kx = k_lager[0]
                                if (k_lager[0] > 0.0) anzahl_festhaltungen++;
                            }
                            else if (j === 1) {
                                child.value = String(node[ind].kz)
                                node[ind].L_org[j] = node[ind].L[j] = k_lager[1]
                                node[ind].kz = k_lager[1]
                                if (k_lager[1] > 0.0) anzahl_festhaltungen++;
                            }
                            else if (j === 2) {
                                child.value = String(node[ind].kphi)
                                node[ind].L_org[j] = node[ind].L[j] = k_lager[2]
                                node[ind].kphi = k_lager[2]
                                if (k_lager[2] > 0.0) anzahl_festhaltungen++;

                            }
                        }
                    }
                    let child = tabelle.rows[ind + 1].cells[6].firstElementChild as HTMLInputElement;
                    child.value = String(obj.node.phi)
                    node[ind].phi = obj.node.phi
                } else {
                    alertdialog("ok", "Lager " + (+i + 1) + "hängt an keinem Knoten, FATAL ERROR");
                }
            }
        }

    }

    // Einflusslinien der Auflagergrößen: Verschiebung bzw. Verdrehung 1 des Lagers gegen die positive Richtung der Lagerreaktion.
    // Starre Richtung: Knotenverformung, Lagerfeder: Verschiebung des Fußpunkts, am Knoten wirkt die Kraft k·1
    const lagerverschiebungen: { node: number, lf: number, richtung: number }[] = []
    if (einflusslinien) {
        for (let i = 0; i < einfluss_liste.length; i++) {
            const linie = einfluss_liste[i]
            if (!linie.am_lager || wander_lauf) continue
            const ind = CADNodes[linie.obj.index1].index_FE
            if (ind < 0) continue
            if (linie.obj.node.L_org[linie.richtung] === 1) {
                lagerverschiebungen.push({ node: ind, lf: i + 1, richtung: linie.richtung })
            } else {
                const p = [0.0, 0.0, 0.0]                        // Richtungen des Lagers
                p[linie.richtung] = lagerfeder(linie) * EINHEITSSPRUNG / 1000.0
                const phi = node[ind].phi * Math.PI / 180.0
                const kl = new TLoads()
                kl.node = ind; kl.lf = i + 1
                kl.Px = kl.Px_org = Math.cos(phi) * p[0] + Math.sin(phi) * p[1]
                kl.Pz = kl.Pz_org = -Math.sin(phi) * p[0] + Math.cos(phi) * p[1]
                kl.p[2] = p[2]
                knotenlasten_einzellast.push(kl)
            }
        }
        nNodeDisps = lagerverschiebungen.length
        set_nNodeDisps(nNodeDisps)
        set_einfluss_staebe(plaene.map((plan) => ({
            obj: plan.obj, elNo: plan.obj.elNo, ID: plan.obj.ID, lastgurt: plan.obj.lastgurt, biegestab: plan.teilbar,
            knoten: plan.nod, elemente: Array.from({ length: plan.xs.length - 1 }, (_, k) => plan.elem0 + k), xs: plan.xs, L_el: plan.L_el,
            aL: plan.teilbar ? plan.obj.aL : 0.0, aR: plan.teilbar ? plan.obj.aR : 0.0,
            x1: node[plan.nod[0]].x, z1: node[plan.nod[0]].z, co: plan.co, si: plan.si,
        })))
    }

    // jetzt die Staebe (Teilelemente)

    {
        let el = shadow.getElementById("id_button_nelem") as drButtonPM;
        el.setValue(nelem);

        const elTab = shadow.getElementById("id_element_tabelle");
        elTab?.setAttribute("nzeilen", '0');
        elTab?.setAttribute("nzeilen", String(nelem));
    }

    {
        let nelem_Balken_Bettung = 0
        let nelem_Winkler = 0            // nur k_0 hält das System fest, die Schubbettung allein nicht
        let maxBettung = 0

        let el = shadow.getElementById('id_element_tabelle') as HTMLElement;
        let tabelle = el?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

        element.length = 0
        let ielem = 0
        for (const plan of plaene) {
            const obj = plan.obj
            const n = plan.xs.length - 1

            for (let k = 0; k < n; k++) {
                element.push(new TElement())

                const nod1 = plan.nod[k]
                const nod2 = plan.nod[k + 1]
                const erstes = k === 0, letztes = k === n - 1

                element[ielem].qname = obj.name_querschnitt.trim();
                if (System !== FACHWERK) element[ielem].qname_ende = obj.get_querschnitt_ende();
                // Ausgabeteilung: Abstand dx = L_Stab / Voreinstellung gilt auch für die Teilelemente
                element[ielem].teil_anteil = (n > 1 && plan.L_el > 0.0) ? (plan.xs[k + 1] - plan.xs[k]) / plan.L_el : 1.0
                element[ielem].nod[0] = nod1
                element[ielem].nod[1] = nod2

                element[ielem].x1 = node[nod1].x;
                element[ielem].x2 = node[nod2].x;
                element[ielem].z1 = node[nod1].z;
                element[ielem].z2 = node[nod2].z;
                if (erstes) {                               // Rubin-Stab: Schwerachse neben dem Knoten
                    element[ielem].achsversatz[0] = plan.versatz[0]
                    element[ielem].achsversatz[1] = plan.versatz[1]
                    element[ielem].x1 += plan.versatz[0]
                    element[ielem].z1 += plan.versatz[1]
                }
                if (letztes) {
                    element[ielem].achsversatz[2] = plan.versatz[2]
                    element[ielem].achsversatz[3] = plan.versatz[3]
                    element[ielem].x2 += plan.versatz[2]
                    element[ielem].z2 += plan.versatz[3]
                }

                const dx = element[ielem].x2 - element[ielem].x1;
                const dz = element[ielem].z2 - element[ielem].z1;
                element[ielem].sl = Math.sqrt(dx * dx + dz * dz);      // Länge Teilelement mit starren Enden

                if (element[ielem].sl < 1e-12) {
                    write_fehler(msg('Länge von Element') + " " + String(ielem + 1) + " " + msg('ist null'))
                    fatal_error = true; anzahl_fehler_cad++;    // Berechnung würde sonst abstürzen
                    element[ielem].cosinus = 1.0
                    element[ielem].sinus = 0.0
                    element[ielem].alpha = 0.0
                } else {
                    element[ielem].cosinus = dx / element[ielem].sl
                    element[ielem].sinus = dz / element[ielem].sl
                    element[ielem].alpha = Math.atan2(dz, dx)
                }

                // Gelenke und starre Enden nur an den Enden des CAD-Stabes
                let nGelenke = 0
                for (let i = 0; i < 6; i++) {
                    const am_ende = i < 3 ? erstes : letztes
                    element[ielem].gelenk[i] = am_ende ? obj.gelenk[i] : 0
                    element[ielem].feder[i] = (am_ende && obj.gelenk[i] === 1) ? (obj.feder?.[i] ?? null) : null
                    if (element[ielem].gelenk[i] === 1) nGelenke++
                }
                element[ielem].nGelenke = nGelenke;

                element[ielem].aL = erstes ? obj.aL : 0.0
                element[ielem].aR = letztes ? obj.aR : 0.0
                element[ielem].k_0 = obj.k_0
                element[ielem].k_1 = obj.k_1 ?? 0.0
                if (obj.k_0 !== 0.0 || element[ielem].k_1 !== 0.0) nelem_Balken_Bettung++;
                if (obj.k_0 !== 0.0) {
                    nelem_Winkler++;
                    if (Math.abs(obj.k_0) > maxBettung) maxBettung = Math.abs(obj.k_0)
                }
                element[ielem].elTyp = obj.get_stabtyp();
                element[ielem].schicht = null
                element[ielem].ideell = null
                element[ielem].voute = voute_teil(obj, plan.xs[k] / plan.L_el, plan.xs[k + 1] / plan.L_el)
                if (ist_ideell_bewehrbar(obj.get_stabtyp())) {
                    // Biegestab (auch Rubin-Stab, dort ohne Spannglied) mit Bewehrung bzw. Spannglied: Lagen des Teilelements für die ideellen Querschnittswerte
                    const x0 = plan.xs[k], x1 = plan.xs[k + 1]
                    const lagen = lagen_im_bereich(obj.bewehrung ?? [], plan.L_el, x0, x1, plan.tol)
                    const sg = spannglieder_im_stab(obj)
                    for (const s of sg) {
                        const satz = bewehrungssaetze.find((b) => b.name === s.g.satz)
                        if (satz && spannglied_im_teil(s.g, s.s0, x0, x1)) lagen.push(spannglied_lage(s.g, satz, s.s0))
                    }
                    if (lagen.length > 0 || sg.length > 0)
                        element[ielem].ideell = { lagen, x0, x1, mit_spannglied: sg.length > 0, stab: String(obj.ID) }
                }
                if (hat_schichtquerschnitt(obj.get_stabtyp(), obj.name_querschnitt)) {
                    // Schichtenstab: Querschnitt, Bezugsachse und die im Teilelement wirksame Bewehrung
                    const q = schichtquerschnitt_von(obj.name_querschnitt)!
                    const bew = obj.bewehrung ?? []
                    const [za, ze] = bezugsachse(q, bew, plan.L_el, obj.qs_umgekehrt)
                    const x0 = plan.xs[k], x1 = plan.xs[k + 1]
                    const lagen = lagen_im_bereich(bew, plan.L_el, x0, x1, plan.tol)
                    for (const s of spannglieder_im_stab(obj)) {
                        const satz = bewehrungssaetze.find((b) => b.name === s.g.satz)
                        if (satz && spannglied_im_teil(s.g, s.s0, x0, x1)) lagen.push(spannglied_lage(s.g, satz, s.s0))
                    }
                    element[ielem].schicht = {
                        q: structuredClone(q), lagen, L: plan.L_el,
                        xa: x0, xe: x1, umgekehrt: obj.qs_umgekehrt, zref_a: za, zref_e: ze, p: schicht_grad(obj.get_stabtyp()),
                        int_art: obj.int_art, n_int: Math.min(N_INT_MAX, Math.max(min_int_moeglich(obj.int_art), obj.n_int)),
                        stab: String(obj.ID),
                    }
                }

                ielem++

                let child = tabelle.rows[ielem].cells[1].firstElementChild as HTMLInputElement;
                child.value = obj.name_querschnitt
                child = tabelle.rows[ielem].cells[2].firstElementChild as HTMLInputElement;
                child.value = String(+obj.get_stabtyp())
                child = tabelle.rows[ielem].cells[3].firstElementChild as HTMLInputElement;
                child.value = String(+nod1 + 1)
                child = tabelle.rows[ielem].cells[4].firstElementChild as HTMLInputElement;
                child.value = String(+nod2 + 1)

                for (let i = 0; i < 6; i++) {
                    if (element[ielem - 1].gelenk[i] === 1) {
                        child = tabelle.rows[ielem].cells[5 + i].firstElementChild as HTMLInputElement;
                        child.value = '1'
                    }
                }
                child = tabelle.rows[ielem].cells[11].firstElementChild as HTMLInputElement;
                child.value = String(element[ielem - 1].aL)
                child = tabelle.rows[ielem].cells[12].firstElementChild as HTMLInputElement;
                child.value = String(element[ielem - 1].aR)
                child = tabelle.rows[ielem].cells[13].firstElementChild as HTMLInputElement;
                child.value = String(obj.k_0)
                child = tabelle.rows[ielem].cells[14]?.firstElementChild as HTMLInputElement;
                if (child) child.value = String(obj.k_1 ?? 0.0)
            }

            const v = voute_teil(obj, 0.0, 1.0)
            if (v) {
                const zeichen = voute_zeichen(v)
                const masse_a = voute_masse(v.a).map((wert) => myFormat(wert * 100.0, 0, 2)).join('/')
                const masse_e = voute_masse(v.e).map((wert) => myFormat(wert * 100.0, 0, 2)).join('/')
                write(msg(str`Stab ${obj.elNo}: veränderlicher Querschnitt, ${zeichen} = ${masse_a} cm am Anfang und ${masse_e} cm am Ende`))
                if (obj.get_voute_lage() !== VERSATZ_EIGEN && plan.versatz.some((wert) => wert !== 0.0)) {
                    const e = Math.max(Math.hypot(plan.versatz[0], plan.versatz[1]), Math.hypot(plan.versatz[2], plan.versatz[3]))
                    write(msg(str`Stab ${obj.elNo}: Die Schwerachse liegt am höheren Stabende um ${myFormat(e * 100.0, 0, 2)} cm neben dem Knoten`))
                }
                if (voute_mit_schubfaktor(obj)) write_hinweis(msg(str`Hinweis: Stab ${obj.elNo} rechnet mit veränderlichem Querschnitt schubstarr, der Schubfaktor wirkt nicht.`))
            }
            if (System !== FACHWERK && obj.get_voute_lage() === VERSATZ_EIGEN) {
                write(msg(str`Stab ${obj.elNo}: Schwerachse neben den Knoten, e_a = ${myFormat(obj.versatz_a, 0, 2)} cm am Anfang und e_e = ${myFormat(obj.versatz_e, 0, 2)} cm am Ende, positiv zur gestrichelten Linie`))
            }
            if (n > 1) write(msg(str`Stab ${obj.elNo}: Elemente ${el_name(plan.elem0)} bis ${el_name(plan.elem0 + n - 1)}`))
            if (obj.k_0 > 0.0 && (obj.k_1 ?? 0.0) > 0.0) {
                // Schubbettung: Abklinglänge der Setzung neben dem Stab und Ersatzfeder für den Boden jenseits eines
                // freien Stabendes (Theorie-Handbuch 10.9)
                write(msg(str`Stab ${obj.elNo}: Schubbettung, Abklinglänge √(k1/k0) = ${myFormat(Math.sqrt(obj.k_1 / obj.k_0), 1, 3)} m, Endfeder √(k0·k1) = ${myFormat(Math.sqrt(obj.k_0 * obj.k_1), 1, 1)} kN/m`))
            }
        }

        set_nelem_Balken_Bettung(nelem_Balken_Bettung);
        set_maxBettung(maxBettung);


        if (nelem_Winkler === 0 && anzahl_festhaltungen < 3) {
            lagerung_zu_wenig = true
            if (nur_pruefen) {
                fatal_error = true; anzahl_fehler_cad++;
                alertdialog("ok", msg('Es gibt keine ausreichende Lagerung'));
            }
        }
    }

    // jetzt die Knotenlasten (aus dem CAD und aus Einzellasten auf Stäben)

    {
        const nknlast_gesamt = nknlast + knotenlasten_einzellast.length
        set_nloads(nknlast_gesamt);

        let el = shadow.getElementById("id_button_nnodalloads") as drButtonPM;
        el.setValue(nknlast_gesamt);

        const elTab = shadow.getElementById("id_knotenlasten_tabelle");
        elTab?.setAttribute("nzeilen", String(nknlast_gesamt));

        load.length = 0

        if (nknlast_gesamt > 0) {
            elTab?.setAttribute("clear", "0");

            let tabelle = elTab?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

            let nel = 0
            for (let i = 0; i < list.size; i++) {
                let obj = list.getNext(i) as TCAD_Knotenlast;
                if (obj.elTyp === CAD_KNLAST && !einflusslinien) {
                    load.push(new TLoads())
                    let index = obj.index1;
                    let ind = CADNodes[index].index_FE
                    if (ind > -1) {
                        load[nel].lf = obj.knlast.lf
                        load[nel].Px = obj.knlast.Px
                        load[nel].Pz = obj.knlast.Pz
                        load[nel].p[2] = obj.knlast.p[2]
                        load[nel].Px_org = obj.knlast.Px_org
                        load[nel].Pz_org = obj.knlast.Pz_org
                        load[nel].alpha = obj.knlast.alpha
                        load[nel].node = ind
                        if (obj.knlast.lf > check_max_lastfall) check_max_lastfall = obj.knlast.lf;

                    }
                    nel++

                    let child = tabelle.rows[nel].cells[1].firstElementChild as HTMLInputElement;
                    child.value = String(+ind + 1)
                    child = tabelle.rows[nel].cells[2].firstElementChild as HTMLInputElement;
                    child.value = String(obj.knlast.lf)
                    child = tabelle.rows[nel].cells[3].firstElementChild as HTMLInputElement;
                    child.value = String(obj.knlast.Px)
                    child = tabelle.rows[nel].cells[4].firstElementChild as HTMLInputElement;
                    child.value = String(obj.knlast.Pz)
                    child = tabelle.rows[nel].cells[5].firstElementChild as HTMLInputElement;
                    child.value = String(obj.knlast.p[2])
                }
            }

            for (const kl of knotenlasten_einzellast) {
                load.push(kl)
                if (kl.lf > check_max_lastfall) check_max_lastfall = kl.lf;
                nel++

                let child = tabelle.rows[nel].cells[1].firstElementChild as HTMLInputElement;
                child.value = String(kl.node + 1)
                child = tabelle.rows[nel].cells[2].firstElementChild as HTMLInputElement;
                child.value = String(kl.lf)
                child = tabelle.rows[nel].cells[3].firstElementChild as HTMLInputElement;
                child.value = myFormat_en(kl.Px, 1, 4)
                child = tabelle.rows[nel].cells[4].firstElementChild as HTMLInputElement;
                child.value = myFormat_en(kl.Pz, 1, 4)
                child = tabelle.rows[nel].cells[5].firstElementChild as HTMLInputElement;
                child.value = String(kl.p[2])
            }
        }
    }


    // jetzt die Elementlasten, aufgeteilt auf die Teilelemente

    {
        // Eigengewicht für alle Balken-Teilelemente

        eload.length = 0
        for (let i = 0; i < nelem_Balken; i++) {
            eload.push(new TElLoads())
            eload[i].element = i
            eload[i].lf = 1
            eload[i].art = 1
        }

        const z_strecke: number[][] = [], z_einzel: number[][] = [], z_temp: number[][] = []
        const z_vorsp: number[][] = [], z_spann: number[][] = [], z_vorverf: number[][] = []
        const z_versetz: number[][] = []

        stabvorverformung.length = 0

        for (const plan of plaene) {
            const obj = plan.obj
            const n = plan.xs.length - 1
            const eps = 1e-9 * Math.max(1.0, plan.L_el)

            const lasten = lasten_von(obj)
            for (let j = 0; j < lasten.length; j++) {
                const lf = (lasten[j] as TCAD_ElLast).lastfall
                if (lf > check_max_lastfall) check_max_lastfall = lf;
                const typ = lasten[j].typ

                if (typ === 0) {                                     // Streckenlast, auch Teilstreckenlast
                    const sl = lasten[j] as TCAD_Streckenlast
                    const xa = sl.xa * plan.dehnung
                    const xb = sl.xb < 0.0 ? plan.L_el : sl.xb * plan.dehnung
                    const teil = xa > eps || xb < plan.L_el - eps
                    if (xa < -eps || xb > plan.L_el + eps || xb <= xa) {
                        write_fehler(msg(str`Stab ${obj.elNo}: Streckenlast von xa=${xa} bis xe=${sl.xb} liegt nicht im elastischen Stabteil (0 bis ${myFormat(plan.L_el, 1, 3)} m)`))
                        fatal_error = true; anzahl_fehler_cad++;
                        continue
                    }
                    if (teil && !plan.teilbar) {
                        write_fehler(msg(str`Stab ${obj.elNo}: Teilstreckenlasten sind auf Fachwerkstäben nicht möglich`))
                        fatal_error = true; anzahl_fehler_cad++;
                        continue
                    }
                    // Lastgrenzen liegen auf Teilungspunkten (ggf. zusammengefasst); Resultierende erhalten
                    const xa2 = teil ? fange_punkt(xa, plan.feste, plan.tol) : 0.0
                    const xb2 = teil ? fange_punkt(xb, plan.feste, plan.tol) : plan.L_el
                    if (xb2 - xa2 <= eps) {
                        write_hinweis(msg(str`Stab ${obj.elNo}: Teilstreckenlast ist kürzer als die Fangtoleranz und wird nicht berücksichtigt`))
                        continue
                    }
                    const f = (xb - xa) / (xb2 - xa2)
                    const p = (s: number) => f * (sl.pL + (sl.pR - sl.pL) * (s - xa2) / (xb2 - xa2))

                    for (let k = 0; k < n; k++) {
                        const s0 = plan.xs[k], s1 = plan.xs[k + 1]
                        if (s0 < xa2 - eps || s1 > xb2 + eps) continue
                        for (const [art, faktor] of streckenlast_anteile(plan, sl.art)) {
                            const ie = eload.length
                            eload.push(new TElLoads())
                            eload[ie].element = plan.elem0 + k
                            eload[ie].lf = lf
                            eload[ie].art = art
                            eload[ie].pL = faktor * p(s0)
                            eload[ie].pR = faktor * p(s1)
                            z_strecke.push([plan.elem0 + k + 1, lf, art, eload[ie].pL, eload[ie].pR])
                        }
                    }
                }
                else if (typ === 2) {                                // Temperatur: alle Teilelemente
                    const t = lasten[j] as TCAD_Temperaturlast
                    for (let k = 0; k < n; k++) {
                        const ie = eload.length
                        eload.push(new TElLoads())
                        eload[ie].element = plan.elem0 + k
                        eload[ie].lf = lf
                        eload[ie].art = 5
                        eload[ie].To = t.To
                        eload[ie].Tu = t.Tu
                        z_temp.push([plan.elem0 + k + 1, lf, t.Tu, t.To])
                    }
                }
                else if (typ === 3) {                                // Vorspannung: alle Teilelemente
                    const sigmaV = (lasten[j] as TCAD_Vorspannung).sigmaV
                    for (let k = 0; k < n; k++) {
                        const ie = eload.length
                        eload.push(new TElLoads())
                        eload[ie].element = plan.elem0 + k
                        eload[ie].lf = lf
                        eload[ie].art = 9
                        eload[ie].sigmaV = sigmaV * 1000.0; //von MN/m² in kN/m²
                        eload[ie].spannglied = (lasten[j] as TCAD_Vorspannung).spannglied ?? ''   // Schichtenstab
                        z_vorsp.push([plan.elem0 + k + 1, lf, sigmaV])
                    }
                }
                else if (typ === 4 && hat_schichtquerschnitt(obj.get_stabtyp(), obj.name_querschnitt)) {
                    // Schichtenstab: Spannschloss als Dehnung δ_s / L_el in allen Teilelementen (Spannungen überall richtig)
                    const ds = (lasten[j] as TCAD_Spannschloss).ds
                    for (let k = 0; k < n; k++) {
                        const ie = eload.length
                        eload.push(new TElLoads())
                        eload[ie].element = plan.elem0 + k
                        eload[ie].lf = lf
                        eload[ie].art = 10
                        eload[ie].delta_s = ds / 1000. * (plan.xs[k + 1] - plan.xs[k]) / plan.L_el;  // von mm in m, Anteil
                        z_spann.push([plan.elem0 + k + 1, lf, ds * (plan.xs[k + 1] - plan.xs[k]) / plan.L_el])
                    }
                }
                else if (typ === 4) {                                // Spannschloss: nur einmal, mittleres Teilelement
                    const ds = (lasten[j] as TCAD_Spannschloss).ds
                    const k = Math.floor(n / 2)
                    const ie = eload.length
                    eload.push(new TElLoads())
                    eload[ie].element = plan.elem0 + k
                    eload[ie].lf = lf
                    eload[ie].art = 10
                    eload[ie].delta_s = ds / 1000.;  // von mm in m
                    z_spann.push([plan.elem0 + k + 1, lf, ds])
                }
                else if (typ === 5) {                                // Stabvorverformung: Parabel über den ganzen Stab
                    const vv = lasten[j] as TCAD_Stabvorverformung
                    const stich = vv.get_stich()   // Kern erwartet den Stich
                    for (let k = 0; k < n; k++) {
                        const [w0a, w0e, w0m] = vorverformung_teil(vv.w0a, stich, vv.w0e, plan.L_el, plan.xs[k], plan.xs[k + 1])
                        const sv = new TStabvorverformung()
                        sv.element = plan.elem0 + k
                        sv.lf = lf
                        sv.p[0] = w0a / 1000.;  // von mm in m
                        sv.p[1] = w0e / 1000.;
                        sv.p[2] = w0m / 1000.;
                        stabvorverformung.push(sv)
                        z_vorverf.push([plan.elem0 + k + 1, lf, w0a, w0e, w0m])
                    }
                }
                else if (typ === 6) {                                // Versetzung: Sprung an einem Teilungspunkt
                    const v = lasten[j] as TCAD_Versetzung
                    const last = new TElLoads()
                    last.lf = lf
                    last.versetzung = [v.du, v.dw, v.dphi]
                    if (!plan.teilbar) {
                        // Fachwerkstab: nur Δu, wie ein Spannschloss mit δ_s = −Δu
                        last.element = plan.elem0
                        last.art = 10
                        last.delta_s = -v.du / 1000.0  // von mm in m
                    } else {
                        const xv = v.xv * plan.dehnung
                        if (!(xv >= -eps && xv <= plan.L_el + eps)) {
                            if (einflusslinien) write_fehler(msg(str`Einflusslinie ${einfluss_liste[lf - 1].name}: Die Stelle x liegt nicht im elastischen Stabteil (0 bis ${myFormat(plan.L_el, 1, 3)} m)`))
                            else write_fehler(msg(str`Stab ${obj.elNo}: Stelle der Unstetigkeit x=${v.xv} liegt nicht im elastischen Stabteil (0 bis ${myFormat(plan.L_el, 1, 3)} m)`))
                            fatal_error = true; anzahl_fehler_cad++;
                            continue
                        }
                        const x = fange_punkt(Math.min(Math.max(xv, 0.0), plan.L_el), plan.feste, plan.tol)
                        const sprung = [v.du / 1000.0, v.dw / 1000.0, v.dphi / 1000.0]   // von mm in m, mrad in rad
                        last.art = 11
                        last.dispL0.fill(0.0)
                        if (x >= plan.L_el - eps) {                  // Stabende: der Knoten ist das rechte Ufer
                            last.element = plan.elem0 + n - 1
                            for (let i = 0; i < 3; i++) last.dispL0[3 + i] = -sprung[i]
                        } else {                                     // der Knoten ist das linke Ufer (am Stabanfang das Lager)
                            let k = 0
                            if (x > eps) k = plan.xs.indexOf(x)
                            last.element = plan.elem0 + k
                            for (let i = 0; i < 3; i++) last.dispL0[i] = sprung[i]
                        }
                        // Gelenk an derselben Stelle: der Sprung geht in das Gelenk
                        let ende = -1
                        if (x <= eps) ende = 0
                        else if (x >= plan.L_el - eps) ende = 3
                        if (ende >= 0) {
                            const namen = ['Δu', 'Δw', 'Δφ']
                            for (let i = 0; i < 3; i++) {
                                if (sprung[i] === 0.0 || obj.gelenk[ende + i] !== 1 || obj.feder?.[ende + i]) continue
                                if (einflusslinien) {
                                    write_hinweis(msg(str`Hinweis Einflusslinie ${einfluss_liste[lf - 1].name}: an dieser Stelle ist ein Gelenk, die Größe ist dort immer null`))
                                    continue
                                }
                                write_hinweis(msg(str`Hinweis Stab ${obj.elNo}: an der Stelle der Unstetigkeit ${namen[i]} ist ein Gelenk, sie erzeugt dort keine Schnittgrößen`))
                            }
                        }
                        last.x = x
                    }
                    eload.push(last)
                    z_versetz.push([last.element + 1, lf, last.x, v.du, v.dw, v.dphi])
                }
                // typ 1 (Einzellast) ist bei der Elementteilung schon verteilt worden
            }
        }

        // Einzellasten am Rand des elastischen Teils bleiben Elementlasten (art 6)
        for (const e6 of einzellasten_art6) {
            const ie = eload.length
            eload.push(new TElLoads())
            eload[ie].element = e6.element
            eload[ie].lf = e6.lf
            eload[ie].art = 6
            eload[ie].x = e6.x
            eload[ie].P = e6.P
            eload[ie].M = e6.M
            z_einzel.push([e6.element + 1, e6.lf, e6.x, e6.P, e6.M])
        }

        // Elementlasten nach der Art ordnen (stabil, hinter dem Eigengewicht): Streckenlasten, Einzellasten, Temperatur,
        // Vorspannung, Spannschloss, Versetzung. Die Prüfung in rechnen.ts und das PDF lesen eload in dieser Reihenfolge; in der
        // Schleife oben kommen sie in der Reihenfolge der Eingabe je Stab
        {
            const rang = (last: TElLoads) => {
                if (last.versetzung) return 5             // auch beim Fachwerkstab (art 10)
                const art = last.art
                return art <= 4 ? 0 : art === 6 ? 1 : art === 5 ? 2 : art === 9 ? 3 : 4
            }
            const rest = eload.slice(nelem_Balken).map((e, i) => ({ e, i }))
            rest.sort((a, b) => rang(a.e) - rang(b.e) || a.i - b.i)
            rest.forEach((r, i) => { eload[nelem_Balken + i] = r.e })
        }

        // Tabellen füllen (nur Anzeige)
        const fuelle = (id_button: string, id_tabelle: string, zeilen: number[][]) => {
            const b = shadow.getElementById(id_button) as drButtonPM;
            b.setValue(zeilen.length);
            const elTab = shadow.getElementById(id_tabelle);
            elTab?.setAttribute("nzeilen", String(zeilen.length));
            elTab?.setAttribute("clear", "0");
            const tabelle = elTab?.shadowRoot?.getElementById('mytable') as HTMLTableElement;
            for (let i = 0; i < zeilen.length; i++) {
                for (let c = 0; c < zeilen[i].length; c++) {
                    const child = tabelle.rows[i + 1].cells[c + 1].firstElementChild as HTMLInputElement;
                    const w = zeilen[i][c]
                    child.value = Number.isInteger(w) ? String(w) : myFormat_en(w, 1, 4)
                }
            }
        }
        fuelle("id_button_nstreckenlasten", "id_streckenlasten_tabelle", z_strecke)
        fuelle("id_button_neinzellasten", "id_einzellasten_tabelle", z_einzel)
        fuelle("id_button_ntemperaturlasten", "id_temperaturlasten_tabelle", z_temp)
        fuelle("id_button_nvorspannungen", "id_vorspannungen_tabelle", z_vorsp)
        fuelle("id_button_nspannschloesser", "id_spannschloesser_tabelle", z_spann)
        fuelle("id_button_nversetzungen", "id_versetzungen_tabelle", z_versetz)
        fuelle("id_button_nstabvorverformungen", "id_stabvorverfomungen_tabelle", z_vorverf)

        set_nstreckenlasten(z_strecke.length);
        set_neinzellasten(z_einzel.length);
        set_ntemperaturlasten(z_temp.length);
        set_nvorspannungen(z_vorsp.length);
        set_nspannschloesser(z_spann.length);
        set_nversetzungen(z_versetz.length);
        set_nstabvorverfomungen(z_vorverf.length);

        set_neloads(eload.length);
        set_ntotalEloads(eload.length)
    }

    //                  V o r v e r f o r m u n g e n

    {
        let el = shadow.getElementById('id_maxu_node_ID') as HTMLInputElement;
        let maxU_node_ID = Number(el.value.replace(/,/g, '.').trim());
        console.log("id_maxu_node_ID|", el.value, '|', maxU_node_ID)

        if (maxU_node_ID > 0) {
            for (let i = 0; i < CADNodes.length; i++) {
                if (maxU_node_ID === CADNodes[i].ID) {
                    set_maxU_node(CADNodes[i].index_FE + 1)
                    console.log("maxU_node für Schiefstellung", CADNodes[i].index_FE + 1)
                    break;
                }
            }
        }
        else {
            set_maxU_node(0);
        }
    }

    //                  K o n t r o l l k n o t e n   der Laststeigerung (Stufe 4)
    {
        kontrollknoten_index.length = 0
        for (let i = 0; i < komb_r.length; i++) {
            const id = komb_r[i].kontrollknoten
            let index = -1
            if (id !== '') {
                const cad = CADNodes.find((k) => k.ID === Number(id))
                if (!cad || cad.index_FE < 0) {
                    write_fehler(msg(str`${komb_titel(i)}: den Kontrollknoten mit der ID ${id} gibt es nicht`))
                    fatal_error = true; anzahl_fehler_cad++;
                } else index = cad.index_FE
            }
            if ((komb_r[i].aufbringen === 'weg' || komb_r[i].aufbringen === 'zyklisch') && id === '') {
                write_fehler(msg(str`${komb_titel(i)}: bei Wegsteuerung muss der Kontrollknoten angegeben werden`))
                fatal_error = true; anzahl_fehler_cad++;
            }
            kontrollknoten_index.push(index)
        }
        //              B a u p h a s e n   (Stufe 6a): Eingabestäbe -> FE-Stäbe
        bau_ein_el.length = 0; bau_aus_el.length = 0; bau_eingabestaebe.length = 0
        const nr_zu_plan = new Map<number, TTeilPlan>()
        for (const plan of plaene) nr_zu_plan.set(plan.obj.ID, plan)     // Bauphasen nennen die Stab-ID
        for (const plan of plaene) {
            const n = plan.xs.length - 1
            bau_eingabestaebe.push({ elNo: plan.obj.elNo, knoten: plan.nod.slice(0, n + 1), elemente: Array.from({ length: n }, (_, k) => plan.elem0 + k) })
        }
        const bau_setzen = (text: string, i: number, ziel: number[], was: string) => {
            const nummern = stabliste(text)
            if (nummern === null) {
                write_fehler(msg(str`${komb_titel(i)}: die Stabliste „${text}“ (${was}) ist ungültig`))
                fatal_error = true; anzahl_fehler_cad++; return
            }
            for (const nr of nummern) {
                const plan = nr_zu_plan.get(nr)
                if (!plan) {
                    write_fehler(msg(str`${komb_titel(i)}: den Stab mit der ID ${nr} (${was}) gibt es nicht`))
                    fatal_error = true; anzahl_fehler_cad++; continue
                }
                for (let k = 0; k < plan.xs.length - 1; k++) {
                    const ie = plan.elem0 + k
                    if (ziel[ie] !== undefined && ziel[ie] >= 0 && ziel[ie] !== i) {
                        write_fehler(msg(str`Der Stab mit der ID ${nr} wird in mehreren Bauphasen ${was} (${komb_titel(ziel[ie])} und ${komb_titel(i)})`))
                        fatal_error = true; anzahl_fehler_cad++; break
                    }
                    ziel[ie] = i
                }
            }
        }
        for (let ie = 0; ie < nelem; ie++) { bau_ein_el.push(-1); bau_aus_el.push(-1) }
        for (let i = 0; i < Math.min(komb_r.length, nkombinationen); i++) {
            const k = komb_r[i]
            if (!k.bauphase) continue
            bau_setzen(k.stab_ein, i, bau_ein_el, msg('eingebaut'))
            bau_setzen(k.stab_aus, i, bau_aus_el, msg('ausgebaut'))
        }
        // Lager setzen/entfernen (Knoten-IDs) und Gelenke schließen/öffnen (Stabenden), Schritt 2
        bau_lager_ein.length = 0; bau_lager_aus.length = 0; bau_gelenk_zu.length = 0; bau_gelenk_auf.length = 0
        for (let n = 0; n < nnodes; n++) { bau_lager_ein.push(-1); bau_lager_aus.push(-1) }
        for (let ie = 0; ie < nelem; ie++) { bau_gelenk_zu.push(new Array(6).fill(-1)); bau_gelenk_auf.push(new Array(6).fill(-1)) }
        const fehler_bau = (t: string) => { write_fehler(t); fatal_error = true; anzahl_fehler_cad++ }
        const lager_setzen = (text: string, i: number, ziel: number[], was: string) => {
            const ids = stabliste(text)
            if (ids === null) { fehler_bau(msg(str`${komb_titel(i)}: die Knotenliste „${text}“ (Lager ${was}) ist ungültig`)); return }
            for (const id of ids) {
                const cad = CADNodes.find((k) => k.ID === id)
                if (!cad || cad.index_FE < 0) { fehler_bau(msg(str`${komb_titel(i)}: den Knoten mit der ID ${id} (Lager ${was}) gibt es nicht`)); continue }
                const n = cad.index_FE
                const hat_lager = [0, 1, 2].some((j) => node[n].L_org[j] === 1) || node[n].kx > 0.0 || node[n].kz > 0.0 || node[n].kphi > 0.0
                if (!hat_lager) { fehler_bau(msg(str`${komb_titel(i)}: am Knoten mit der ID ${id} ist kein Lager eingegeben (Lager ${was})`)); continue }
                if (ziel[n] >= 0 && ziel[n] !== i) { fehler_bau(msg(str`Das Lager am Knoten mit der ID ${id} wird in mehreren Bauphasen ${was} (${komb_titel(ziel[n])} und ${komb_titel(i)})`)); continue }
                ziel[n] = i
            }
        }
        const gelenke_setzen = (text: string, i: number, ziel: number[][], was: string) => {
            const liste = gelenkliste(text)
            if (liste === null) { fehler_bau(msg(str`${komb_titel(i)}: die Gelenkliste „${text}“ (${was}) ist ungültig`)); return }
            for (const { nr, ende } of liste) {
                const plan = nr_zu_plan.get(nr)
                if (!plan) { fehler_bau(msg(str`${komb_titel(i)}: den Stab mit der ID ${nr} (Gelenke ${was}) gibt es nicht`)); continue }
                let gefunden = false
                for (const e of ['a', 'e'] as const) {
                    if (!ende.includes(e)) continue
                    const ie = e === 'a' ? plan.elem0 : plan.elem0 + plan.xs.length - 2
                    for (let j = e === 'a' ? 0 : 3; j < (e === 'a' ? 3 : 6); j++) {
                        if (element[ie].gelenk[j] !== 1) continue
                        if (element[ie].feder[j]) { fehler_bau(msg(str`Stab mit der ID ${nr}: ein Federgelenk kann nicht ${was} werden`)); continue }
                        if (element[ie].elTyp > 0) continue
                        if (ziel[ie][j] >= 0 && ziel[ie][j] !== i) { fehler_bau(msg(str`Ein Gelenk des Stabes mit der ID ${nr} wird in mehreren Bauphasen ${was} (${komb_titel(ziel[ie][j])} und ${komb_titel(i)})`)); continue }
                        ziel[ie][j] = i
                        gefunden = true
                    }
                }
                if (!gefunden) fehler_bau(msg(str`${komb_titel(i)}: der Stab mit der ID ${nr} hat am angegebenen Ende kein Gelenk (Gelenke ${was})`))
            }
        }
        for (let i = 0; i < Math.min(komb_r.length, nkombinationen); i++) {
            const k = komb_r[i]
            if (!k.bauphase) continue
            lager_setzen(k.lager_ein, i, bau_lager_ein, msg('gesetzt'))
            lager_setzen(k.lager_aus, i, bau_lager_aus, msg('entfernt'))
            gelenke_setzen(k.gelenk_zu, i, bau_gelenk_zu, msg('geschlossen'))
            gelenke_setzen(k.gelenk_auf, i, bau_gelenk_auf, msg('geöffnet'))
        }
        for (let n = 0; n < nnodes; n++) {
            if (bau_lager_ein[n] >= 0 && bau_lager_aus[n] >= 0 && bau_lager_aus[n] <= bau_lager_ein[n]) {
                const id = CADNodes.find((k) => k.index_FE === n)?.ID ?? n + 1
                fehler_bau(msg(str`Knoten mit der ID ${id}: das Lager wird in ${komb_titel(bau_lager_aus[n])} entfernt, aber erst in ${komb_titel(bau_lager_ein[n])} gesetzt`))
            }
        }
        for (let ie = 0; ie < nelem; ie++) {
            for (let j = 0; j < 6; j++) {
                if (bau_gelenk_zu[ie][j] >= 0 && bau_gelenk_zu[ie][j] === bau_gelenk_auf[ie][j]) {
                    fehler_bau(msg(str`Element ${el_name(ie)}: ein Gelenk wird in derselben Phase ${komb_titel(bau_gelenk_zu[ie][j])} geschlossen und geöffnet`))
                }
            }
        }
        for (let ie = 0; ie < nelem; ie++) {
            if (bau_ein_el[ie] >= 0 && bau_aus_el[ie] >= 0 && bau_aus_el[ie] <= bau_ein_el[ie]) {
                write_fehler(msg(str`Element ${el_name(ie)}: wird in ${komb_titel(bau_aus_el[ie])} ausgebaut, aber erst in ${komb_titel(bau_ein_el[ie])} eingebaut`))
                fatal_error = true; anzahl_fehler_cad++
            }
        }

        // in der Dynamik dienen die Kombinationen nur als Ausgangszustand des Zeitverlaufs (dann nichtlinear gerechnet)
        const art_dyn = (shadow.getElementById("id_stadyn") as HTMLSelectElement | null)?.value
        const dynamik = art_dyn === '1' || art_dyn === '3'
        if (!dynamik && THIIO_flag === 0 && matprop_flag === 0 && komb_r.some((k) => !ist_standard(k))) {
            write_hinweis(msg('Hinweis: Ausgangszustand und Laststeigerung der Kombinationen gelten nur bei Theorie II. Ordnung oder nichtlinearen Materialeigenschaften, die Kombinationen werden hier überlagert.'))
        }
    }

    //                  d e f i n i e r t e    K n o t e n v e r f o r m u n g e n

    {

        const elTab = shadow.getElementById("id_nnodedisps_tabelle");
        elTab?.setAttribute("nzeilen", String(nNodeDisps));

        elTab?.setAttribute("clear", "0");

        let tabelle = elTab?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

        nodeDisp0.length = 0

        let nel = 0;
        for (let i = 0; i < list.size; i++) {
            let obj = list.getNext(i) as TCAD_Knotenverformung;
            if (obj.elTyp === CAD_KNOTVERFORMUNG && !einflusslinien) {
                nodeDisp0.push(new TNodeDisp)
                let index = obj.index1;
                let ind = CADNodes[index].index_FE
                if (ind > -1) {
                    nodeDisp0[nel].node = ind
                    nodeDisp0[nel].lf = obj.nodeDisp.lf
                    if (nodeDisp0[nel].lf > check_max_lastfall) check_max_lastfall = nodeDisp0[nel].lf;

                    let wert = obj.nodeDisp.dispx0;
                    if (wert.length === 0) nodeDisp0[nel].dispL[0] = false; else nodeDisp0[nel].dispL[0] = true;     // true=definierte Knotenverformung
                    nodeDisp0[nel].dispx0 = Number(wert.replace(/,/g, "."));
                    wert = obj.nodeDisp.dispz0;
                    if (wert.length === 0) nodeDisp0[nel].dispL[1] = false; else nodeDisp0[nel].dispL[1] = true;     // true=definierte Knotenverformung
                    nodeDisp0[nel].dispz0 = Number(wert.replace(/,/g, "."));
                    wert = obj.nodeDisp.phi0;
                    if (wert.length === 0) nodeDisp0[nel].dispL[2] = false; else nodeDisp0[nel].dispL[2] = true;     // true=definierte Knotenverformung
                    nodeDisp0[nel].phi0 = Number(wert.replace(/,/g, "."));
                } else {
                    nodeDisp0[nel].node = -1   // Knoten ohne Stab, bereits oben gemeldet (Vorgabe 0 wäre FE-Knoten 1)
                    nodeDisp0[nel].lf = obj.nodeDisp.lf   // sonst zusätzliche, irreführende Meldungen zum Lastfall
                    if (nodeDisp0[nel].lf > check_max_lastfall) check_max_lastfall = nodeDisp0[nel].lf;
                }
                nel++

                let child = tabelle.rows[nel].cells[1].firstElementChild as HTMLInputElement;
                child.value = String(+ind + 1)
                child = tabelle.rows[nel].cells[2].firstElementChild as HTMLInputElement;
                child.value = String(obj.nodeDisp.lf)
                child = tabelle.rows[nel].cells[3].firstElementChild as HTMLInputElement;
                child.value = obj.nodeDisp.dispx0
                child = tabelle.rows[nel].cells[4].firstElementChild as HTMLInputElement;
                child.value = obj.nodeDisp.dispz0
                child = tabelle.rows[nel].cells[5].firstElementChild as HTMLInputElement;
                child.value = obj.nodeDisp.phi0
            }
        }

        for (const v of lagerverschiebungen) {            // Einflusslinien
            const nd = new TNodeDisp()
            nd.node = v.node
            nd.lf = v.lf
            nd.dispL[v.richtung] = true
            if (v.richtung === 0) nd.dispx0 = EINHEITSSPRUNG
            else if (v.richtung === 1) nd.dispz0 = EINHEITSSPRUNG
            else nd.phi0 = EINHEITSSPRUNG
            nodeDisp0.push(nd)
        }

        //         console.log('NODE Knotenverformungen i:1', nnodes, izeile, ispalte, wert, wert.length);
        //             let node_ID = Number(testNumber(wert, izeile, ispalte, shad));
        //             nodeDisp0[iz].lf = Number(testNumber(wert, izeile, ispalte, shad));
        //             nodeDisp0[iz].dispx0 = Number(testNumber(wert, izeile, ispalte, shad));
        //             nodeDisp0[iz].dispz0 = Number(testNumber(wert, izeile, ispalte, shad));
        //             nodeDisp0[iz].phi0 = Number(testNumber(wert, izeile, ispalte, shad));


        el = shadow.getElementById("id_button_nnodedisps") as drButtonPM;
        el.setValue(nNodeDisps);



    }

    if (einflusslinien) {
        if (wander_lauf) set_nlastfaelle(wander_lastfaelle())
        else set_nlastfaelle(einfluss_liste.length)     // die Tabellen der Lastfälle und Kombinationen bleiben unverändert
    } else {  // Tabellen für Lastfälle und Kombinationen initialisieren

        if (max_Lastfall === 0) set_max_lastfall(1);

        // statisch + Erdbeben: der Lastfall E bleibt, auch solange er noch keine Lasten hat (die Ersatzkräfte legt erst
        // das Rechnen an, die Kombinationen mit E sollen aber stehen bleiben)
        {
            let lfE = antwortspektrum.ersatz_lf
            if (antwortspektrum.ersatz_vertikal) lfE = Math.max(lfE, antwortspektrum.ersatz_lf_z)
            const nlf_tab = (shadow.getElementById('id_button_nlastfaelle') as drButtonPM | null)?.getValue() ?? 0
            if ((shadow.getElementById('id_stadyn') as HTMLSelectElement | null)?.value === '2' && antwortspektrum.ersatz_aktiv
                && lfE > 0 && lfE <= nlf_tab) {
                if (lfE > check_max_lastfall) check_max_lastfall = lfE
                set_max_lastfall(lfE)
            }
        }

        console.log("check_max_lastfall , max_Lastfall", check_max_lastfall, max_Lastfall)
        if (check_max_lastfall < max_Lastfall) new_max_lastfall(check_max_lastfall);  // es wurden Lastfälle gelöscht

        set_nlastfaelle(max_Lastfall)
        console.log("set_nlastfaelle(max_Lastfall)", check_max_lastfall)
        let el = shadow.getElementById("id_button_nlastfaelle") as drButtonPM;
        el.setValue(max_Lastfall);
        let elTab = shadow.getElementById("id_lastfaelle_tabelle");
        elTab?.setAttribute("nzeilen", String(max_Lastfall));

        let el_komb = shadow.getElementById("id_kombinationen_tabelle");
        el_komb?.setAttribute("nspalten", String(Number(max_Lastfall) + 1)); // +1 wegen Kommentarspalte
        shadow.getElementById("id_bauablauf_tabelle")?.setAttribute("nspalten", String(Number(max_Lastfall) + 1));

    }

    //                  K n o t e n m a s s e n

    {
        let stadyn = 0

        const sel = shadow.getElementById("id_stadyn") as HTMLSelectElement;
        if (sel.value !== '0' && !einflusslinien) stadyn = 1;   // dynamisch bzw. statisch + Erdbeben
        set_nnodalMass(nnodalMass);

        if (stadyn === 1 && nnodalMass > 0) {  // Dynamik

            let el = shadow.getElementById("id_button_nnodalmass") as drButtonPM;
            el.setValue(nnodalMass);

            nodalmass.length = 0

            const elTabKnotenmasse = shadow.getElementById("id_knotenmassen_tabelle");
            elTabKnotenmasse?.setAttribute("nzeilen", String(nnodalMass));
            elTabKnotenmasse?.setAttribute("clear", "0");

            let tabelle = elTabKnotenmasse?.shadowRoot?.getElementById('mytable') as HTMLTableElement;

            let nel = 0
            for (let i = 0; i < list.size; i++) {
                let obj = list.getNext(i) as TCAD_Knotenmasse;
                if (obj.elTyp === CAD_KNMASSE) {
                    nodalmass.push(new TMass())
                    let index = obj.index1;
                    let ind = CADNodes[index].index_FE
                    if (ind > -1) {
                        nodalmass[nel].mass = obj.masse.mass
                        nodalmass[nel].theta = obj.masse.theta
                        nodalmass[nel].node = ind
                    }
                    nel++

                    let child = tabelle.rows[nel].cells[1].firstElementChild as HTMLInputElement;
                    child.value = String(+ind + 1)
                    child = tabelle.rows[nel].cells[2].firstElementChild as HTMLInputElement;
                    child.value = String(obj.masse.mass)
                    child = tabelle.rows[nel].cells[3].firstElementChild as HTMLInputElement;
                    child.value = String(obj.masse.theta)
                }

            }
        }


    }


    //                  Z e i t v e r l a u f   (Stufe 5c): Knoten-IDs und Lastfälle prüfen

    {
        zv_index.kontroll = -1
        zv_index.anfang = -1
        zv_index.stoss = -1
        zv_index.kraft = -1
        const sel = shadow.getElementById("id_stadyn") as HTMLSelectElement;
        const z = zeitverlauf
        if ((sel.value === '1' || sel.value === '3') && zeitverlauf_rechnen()) {
            const knoten_index = (id: string, was: string) => {
                if (id === '') return -1
                const cad = CADNodes.find((k) => k.ID === Number(id))
                if (!cad || cad.index_FE < 0) {
                    write_fehler(msg(str`Zeitverlauf: den Knoten mit der ID ${id} (${was}) gibt es nicht`))
                    fatal_error = true; anzahl_fehler_cad++;
                    return -1
                }
                return cad.index_FE
            }
            zv_index.kontroll = knoten_index(z.kontrollknoten, msg('Kontrollknoten'))
            zv_index.anfang = knoten_index(z.anfang_knoten, msg('Anfangsverformung'))
            if (z.kraft_anzeige === 'knoten' && z.kraft_lf > 0) zv_index.kraft = knoten_index(z.kraft_knoten, msg('dargestellte Kraft'))
            for (const [lf, was] of [[z.kraft_lf, msg('Kraftanregung')], [z.anfang_lf, msg('Anfangsverformung')]] as [number, string][]) {
                if (lf > max_Lastfall) {
                    write_fehler(msg(str`Zeitverlauf: den Lastfall ${lf} (${was}) gibt es nicht`))
                    fatal_error = true; anzahl_fehler_cad++;
                }
            }
            if (z.boden === 'datei' && z.akzelerogramm.t.length === 0) {
                write_fehler(msg('Zeitverlauf: es ist keine Aufzeichnung der Bodenbeschleunigung eingelesen'))
                fatal_error = true; anzahl_fehler_cad++;
            }
            if (z.boden === 'spektrum' && (!z.beben.erzeugt || z.akzelerogramm.t.length === 0)) {
                write_fehler(msg('Zeitverlauf: das künstliche Beben ist noch nicht erzeugt'))
                fatal_error = true; anzahl_fehler_cad++;
            }
            if (z.anfang_lf === 0 && (z.anfang_knoten !== '') !== (z.anfang_wert !== 0.0)) {
                write_hinweis(msg('Hinweis: für das Ausschwingen ohne Lastfall braucht der Zeitverlauf Knoten und Verformung (ungleich 0)'))
            }
            if (z.stoss.aktiv && sel.value === '3') {
                const text = stoss_fehler(z.stoss)
                if (text !== '') {
                    write_fehler(msg('Stoßkörper') + ': ' + text)
                    fatal_error = true; anzahl_fehler_cad++;
                } else {
                    zv_index.stoss = knoten_index(z.stoss.knoten, msg('Stoßkörper'))
                }
                if (z.boden !== 'keine') {
                    write_fehler(msg('Stoßkörper und Bodenbeschleunigung gehen vorerst nicht zusammen, weil der Körper nicht mit dem Boden verbunden ist'))
                    fatal_error = true; anzahl_fehler_cad++;
                }
            } else if (z.stoss.aktiv) {
                write_hinweis(msg('Hinweis: der Stoßkörper wird nur mit „dynamisch (Zeitintegration)“ gerechnet'))
            }
            const mit_stoss = z.stoss.aktiv && sel.value === '3'
            if (z.boden === 'keine' && z.kraft_lf === 0 && !ausschwingen_aktiv(z) && !mit_stoss) {
                write_hinweis(msg('Hinweis: im Zeitverlauf ist keine Anregung gewählt (Bodenbeschleunigung, Kraft oder Anfangsverformung)'))
            }
        }
    }

    // User-Knoten korrigieren

    for (let i = 0; i < list.size; i++) {
        let obj = list.getNext(i) as TCAD_Element;
        if (obj.elTyp === CAD_KNOTEN || obj.elTyp === CAD_KNLAST || obj.elTyp === CAD_KNOTVERFORMUNG
            || obj.elTyp === CAD_LAGER || obj.elTyp === CAD_KNMASSE) {
            let index = obj.index1;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "User-Knoten " + (+i + 1) + "hat keinen Index, FATAL ERROR");
            }
        }
        else if (obj.elTyp === CAD_BEMASSUNG) {
            let index = obj.index1;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Bemassung " + (+i + 1) + "hat keinen Index1, FATAL ERROR");
            }
            index = (obj as TCAD_Bemassung).index2;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Bemassung " + (+i + 1) + "hat keinen Index2, FATAL ERROR");
            }
            index = (obj as TCAD_Bemassung).index3;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Bemassung " + (+i + 1) + "hat keinen Index3, FATAL ERROR");
            }
            index = (obj as TCAD_Bemassung).index4;
            if (index > -1) {
                CADNodes[index].nel++;
            } else {
                alertdialog("ok", "Bemassung " + (+i + 1) + "hat keinen Index4, FATAL ERROR");
            }
        }
    }


    return fatal_error;

}

//------------------------------------------------------------------------------------------------
// Hinweis im Protokoll, wenn das eingegebene σ_p0 über der Grenze nach EN 1992-1-1 liegt (spann_grenzen.ts), je
// Spannglied und Lastfall einmal mit dem größten Wert. Sofortiger Verbund: Spannung im Spannbett (5.10.2.1), ohne
// Verbund: Spannung nach dem Verankern (5.10.3). Es wird trotzdem gerechnet.
function spann_grenzen_hinweise() {
    for (const g of spannglieder) {
        const grenzen = spann_grenzen_satz(bewehrungssaetze.find((b) => b.name === g.satz))
        if (!grenzen || spannglied_pruefen(g) !== '') continue
        const groesste = new Map<number, number>()        // Lastfall → größtes σ_p0 der Stäbe
        for (let i = 0; i < list.size; i++) {
            const obj = list.getNext(i) as TCAD_Stab
            if (obj.elTyp !== CAD_STAB) continue
            const ist_biege = System !== FACHWERK && obj.get_stabtyp() === STABTYP_BIEGESTAB
            if (!ist_bernoullistab(obj.get_stabtyp()) && !ist_biege) continue
            if (!spannglieder_im_stab(obj).some((s) => s.g === g)) continue
            const summe = new Map<number, number>()
            for (const last of lasten_von(obj)) {
                if (last.typ !== 3) continue
                const v = last as TCAD_Vorspannung
                const name = v.spannglied ?? ''
                if (name !== '' && name !== g.name) continue
                summe.set(v.lastfall, (summe.get(v.lastfall) ?? 0) + v.sigmaV)
            }
            for (const [lf, wert] of summe) groesste.set(lf, Math.max(groesste.get(lf) ?? 0, wert))
        }
        for (const [lf, wert] of groesste) {
            const sigma = myFormat(wert, 0, 1)
            if (spannglied_ohne_verbund(g)) {
                if (spann_grenze_eingehalten(wert, grenzen.nach_spannen)) continue
                const grenze = myFormat(grenzen.nach_spannen, 0, 1)
                write_hinweis(msg(str`Hinweis: Spannglied ${g.name}, Lastfall ${lf}: σ_p0 = ${sigma} N/mm² ist größer als die Grenze nach dem Spannen, ${grenze} N/mm² (EN 1992-1-1, 5.10.3)`))
            } else {
                if (spann_grenze_eingehalten(wert, grenzen.spannen)) continue
                const grenze = myFormat(grenzen.spannen, 0, 1)
                write_hinweis(msg(str`Hinweis: Spannglied ${g.name}, Lastfall ${lf}: σ_p0 = ${sigma} N/mm² ist größer als die Grenze beim Spannen, ${grenze} N/mm² (EN 1992-1-1, 5.10.2.1)`))
            }
        }
    }
}

//------------------------------------------------------------------------------------------------
// Spannglieder ohne Verbund (Stufe P3a): die Kraft hängt an der Verlängerung zwischen den Ankern, das Spannglied muss
// deshalb überall in Biege- oder Schichtenstäben liegen, und σ_p0 muss in einem Lastfall auf allen Stäben gleich sein.
// Ergebnis: läuft ein Spannglied ohne Verbund durch einen Stab, ist ein Biegestab dabei, und welche laufen durch
// Schichtenstäbe ohne Betonstahl
function spannglieder_ohne_verbund_pruefen(fehler: (t: string) => void): { vorhanden: boolean; biegestab: boolean; ohne_betonstahl: string[] } {
    let vorhanden = false
    let biegestab = false
    const ohne_betonstahl: string[] = []
    for (const g of spannglieder) {
        if (!spannglied_ohne_verbund(g) || spannglied_pruefen(g) !== '') continue
        const strecken: { von: number; bis: number }[] = []
        const sigma: Map<number, number>[] = []           // je Stab: Lastfall → σ_p0
        for (let i = 0; i < list.size; i++) {
            const obj = list.getNext(i) as TCAD_Stab
            if (obj.elTyp !== CAD_STAB) continue
            const ist_biege = System !== FACHWERK && obj.get_stabtyp() === STABTYP_BIEGESTAB
            if (!ist_bernoullistab(obj.get_stabtyp()) && !ist_biege) continue
            const a = CADNodes[obj.index1], e = CADNodes[obj.index2]
            const ort = stab_auf_gerade(g, a.x, a.z, e.x, e.z)
            if (!ort) continue
            strecken.push({ von: Math.min(ort.sa, ort.se), bis: Math.max(ort.sa, ort.se) })
            if (!spannglied_im_stab(g, a.x, a.z, e.x, e.z, obj.aL, obj.aR)) continue
            vorhanden = true
            if (ist_biege) biegestab = true
            else if ((obj.bewehrung ?? []).length === 0 && !ohne_betonstahl.includes(g.name)) ohne_betonstahl.push(g.name)
            const summe = new Map<number, number>()
            for (const last of obj.elast) {
                if (last.typ !== 3) continue
                const v = last as TCAD_Vorspannung
                const name = v.spannglied ?? ''
                if (name !== '' && name !== g.name) continue
                summe.set(v.lastfall, (summe.get(v.lastfall) ?? 0) + v.sigmaV)
            }
            sigma.push(summe)
        }
        if (sigma.length === 0) continue

        strecken.sort((p, q) => p.von - q.von)
        const ende = g.punkte[g.punkte.length - 1].s
        const tol = 1e-6 * Math.max(1, ende - g.punkte[0].s)
        let bis = g.punkte[0].s
        for (const t of strecken) {
            if (t.von <= bis + tol) bis = Math.max(bis, t.bis)
        }
        if (bis < ende - tol) fehler(msg(str`Spannglied ${g.name} ohne Verbund: es muss zwischen den Ankern lückenlos in Biege- oder Schichtenstäben liegen`))

        const lastfaelle = new Set<number>()
        for (const m of sigma) for (const lf of m.keys()) lastfaelle.add(lf)
        for (const lf of lastfaelle) {
            const wert = sigma[0].get(lf) ?? 0
            let gleich = true
            for (const m of sigma) {
                if (Math.abs((m.get(lf) ?? 0) - wert) > 1e-9 * Math.max(1, Math.abs(wert))) gleich = false
            }
            if (!gleich) fehler(msg(str`Spannglied ${g.name} ohne Verbund: die Vorspannung im Lastfall ${lf} muss auf allen Stäben des Spannglieds gleich sein`))
        }
    }
    return { vorhanden, biegestab, ohne_betonstahl }
}

//------------------------------------------------------------------------------------------------
// Spannglieder, die durch den elastischen Teil des Stabes laufen, mit der Lauflänge s0 bei x = 0
function spannglieder_im_stab(obj: TCAD_Stab): { g: TSpannglied; s0: number; richtung: 1 | -1 }[] {
    const erg: { g: TSpannglied; s0: number; richtung: 1 | -1 }[] = []
    const a = CADNodes[obj.index1], e = CADNodes[obj.index2]
    for (const g of spannglieder) {
        const s = spannglied_im_stab(g, a.x, a.z, e.x, e.z, obj.aL, obj.aR)
        if (s) erg.push({ g, s0: s.s0, richtung: s.richtung })
    }
    return erg
}
