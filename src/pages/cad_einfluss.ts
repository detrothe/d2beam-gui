// Einflusslinien im Tab System: Knopf, Antippen von Stab oder Lager, Dialog
import { msg } from '@lit/localize'
import '../components/dr-dialog_einflusslinie'
import type { drDialogEinflusslinie, TEinflussEintrag } from '../components/dr-dialog_einflusslinie'
import type { TCAD_Lager, TCAD_Stab } from './CCAD_element'
import { init_cad } from './cad_aufrufe'
import { einfluss_marke_finden, type TEinflussMarke } from './cad_draw_einfluss'
import { drawer_1_control, set_help_text } from './cad_hilfe'
import { buttons_control } from './cad_modus'
import { CADNodes, get_cad_node_X, get_cad_node_Z } from './cad_node'
import { CAD_LAGER, CAD_STAB, list, reset_pointer_length, set_zoomIsActive, show_lager, tr } from './cad_zustand'
import { alertdialog } from './confirm_dialog'
import { stab_ist_biegestab } from './einflusslinien'
import { berechnungErforderlich, FACHWERK, System } from './globals'
import { abstandPunktGerade_2D } from './lib'

const GROESSEN: ('N' | 'V' | 'M')[] = ['N', 'V', 'M']

let gewaehltes_objekt: any = null            // Stab oder Lager, dessen Einflusslinien der Dialog zeigt

//--------------------------------------------------------------------------------------------------------
function dialog_element(): drDialogEinflusslinie | null {
    //----------------------------------------------------------------------------------------------------
    const shadow = document.getElementById('id_haupt')?.shadowRoot
    return (shadow?.getElementById('id_dialog_einflusslinie') ?? null) as drDialogEinflusslinie | null
}

//--------------------------------------------------------------------------------------------------------
export function Einflusslinie_button(_ev: Event) {
    //----------------------------------------------------------------------------------------------------
    // Eingabe ein- und ausschalten; danach wird ein Stab oder ein Lager angetippt
    const knopf = document.getElementById('id_haupt')?.shadowRoot?.getElementById('id_cad_einflusslinie_button') as HTMLButtonElement | null
    if (!knopf) return
    if (buttons_control.einflusslinie_eingabe_aktiv) {
        buttons_control.reset()
        return
    }
    buttons_control.reset()
    drawer_1_control.reset()
    knopf.style.backgroundColor = 'darkRed'
    buttons_control.einflusslinie_eingabe_aktiv = true
    buttons_control.cad_eingabe_aktiv = true
    buttons_control.n_input_points = 1
    buttons_control.button_pressed = true
    set_zoomIsActive(false)
    reset_pointer_length()
    set_help_text(msg('Stab oder Lager picken'))
}

//--------------------------------------------------------------------------------------------------------
export function einflusslinie_picken(xc: number, zc: number) {
    //----------------------------------------------------------------------------------------------------
    // Lager haben Vorrang vor den Stäben, die an ihrem Knoten enden
    if (gewaehltes_objekt !== null) return          // der Dialog ist schon offen
    const xpix = tr.xPix(xc)
    const zpix = tr.zPix(zc)
    const marke = einfluss_marke_finden(xpix, zpix)
    if (marke !== null) {
        einflusslinie_aendern(marke)
        return
    }
    let lager: TCAD_Lager | null = null
    let stab: TCAD_Stab | null = null
    let min_abstand = 0.25
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_LAGER && show_lager) {
            const rect = obj.two_obj.getBoundingClientRect()
            if (xpix > rect.left && xpix < rect.right && zpix > rect.top && zpix < rect.bottom) lager = obj
        } else if (obj.elTyp === CAD_STAB) {
            const abstand = abstandPunktGerade_2D(get_cad_node_X(obj.index1), get_cad_node_Z(obj.index1),
                get_cad_node_X(obj.index2), get_cad_node_Z(obj.index2), xc, zc)
            if (abstand > -1.0 && abstand < min_abstand) {
                min_abstand = abstand
                stab = obj
            }
        }
    }
    if (lager !== null) dialog_lager_zeigen(lager)
    else if (stab !== null) dialog_stab_zeigen(stab)
}

//--------------------------------------------------------------------------------------------------------
export function einflusslinie_aendern(marke: TEinflussMarke) {
    //----------------------------------------------------------------------------------------------------
    // Marke angepickt: Dialog des Stabes bzw. Lagers, der Cursor steht bei dieser Einflusslinie
    if (gewaehltes_objekt !== null) return
    if (marke.obj.elTyp === CAD_LAGER) dialog_lager_zeigen(marke.obj)
    else dialog_stab_zeigen(marke.obj)
    dialog_element()?.set_fokus(marke.nr)
}

//--------------------------------------------------------------------------------------------------------
export function einflusslinie_loeschen(marke: TEinflussMarke) {
    //----------------------------------------------------------------------------------------------------
    // mit dem Knopf „Löschen“ angepickt: nur diese Einflusslinie
    marke.obj.einfluss.splice(marke.nr, 1)
    berechnungErforderlich(true)
}

//--------------------------------------------------------------------------------------------------------
function dialog_stab_zeigen(stab: TCAD_Stab) {
    //----------------------------------------------------------------------------------------------------
    const dx = get_cad_node_X(stab.index2) - get_cad_node_X(stab.index1)
    const dz = get_cad_node_Z(stab.index2) - get_cad_node_Z(stab.index1)
    const biegestab = stab_ist_biegestab(stab)
    let laenge = Math.sqrt(dx * dx + dz * dz)
    if (biegestab) laenge = laenge - stab.aL - stab.aR
    const eintraege: TEinflussEintrag[] = []
    for (const linie of stab.einfluss) eintraege.push({ nr: GROESSEN.indexOf(linie.groesse), x: linie.x, name: linie.name })

    gewaehltes_objekt = stab
    dialog_element()?.set_stab(stab.ID, laenge, biegestab, eintraege)
    dialog_zeigen()
}

//--------------------------------------------------------------------------------------------------------
function dialog_lager_zeigen(lager: TCAD_Lager) {
    //----------------------------------------------------------------------------------------------------
    const node = lager.node
    const steif = [node.kx, node.kz, node.kphi]
    const moeglich = [false, false, false]
    for (let i = 0; i < 3; i++) {
        moeglich[i] = node.L_org[i] === 1 || steif[i] > 0.0 || !!node.feder?.[i]
        if (i === 2 && System === FACHWERK) moeglich[i] = false
    }
    const eintraege: TEinflussEintrag[] = []
    for (const linie of lager.einfluss) eintraege.push({ nr: linie.richtung, x: 0.0, name: linie.name })

    gewaehltes_objekt = lager
    dialog_element()?.set_lager(CADNodes[lager.index1].ID, node.phi, moeglich, eintraege)
    dialog_zeigen()
}

//--------------------------------------------------------------------------------------------------------
function dialog_zeigen() {
    //----------------------------------------------------------------------------------------------------
    const el = dialog_element()
    const dialog = el?.shadowRoot?.getElementById('dialog_einflusslinie') as HTMLDialogElement | null
    if (!el || !dialog) return
    dialog.addEventListener('close', dialog_geschlossen, { once: true })
    el.show()
}

//--------------------------------------------------------------------------------------------------------
function dialog_geschlossen(this: HTMLDialogElement) {
    //----------------------------------------------------------------------------------------------------
    // die Eingabe bleibt aktiv, so lassen sich mehrere Stäbe nacheinander antippen
    const obj = gewaehltes_objekt
    gewaehltes_objekt = null
    if (this.returnValue !== 'ok' || obj === null) return
    const eintraege = dialog_element()?.get_eintraege() ?? []

    obj.einfluss = []
    for (const e of eintraege) {
        if (obj.elTyp === CAD_STAB) obj.einfluss.push({ name: e.name, groesse: GROESSEN[e.nr], x: e.x })
        else obj.einfluss.push({ name: e.name, richtung: e.nr })
    }
    if (obj.elTyp === CAD_STAB && !obj.lastgurt && eintraege.length > 0) hinweis_lastgurt()
    berechnungErforderlich(true)
    init_cad(2)
}

//--------------------------------------------------------------------------------------------------------
function hinweis_lastgurt() {
    //----------------------------------------------------------------------------------------------------
    // nur nötig, wenn die Last über gar keinen Stab fährt
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_STAB && obj.lastgurt) return
    }
    alertdialog('ok', msg('Einflusslinien: Die Last fährt über keinen Stab. Setze bei mindestens einem Stab das Häkchen „Last fährt über diesen Stab“ (Dialog Stab-Eigenschaften).'))
}
