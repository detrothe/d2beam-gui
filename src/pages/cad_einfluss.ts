// Einflusslinien im Tab System: Knopf, Dialog, danach Picken von Stab oder Lager; Ändern über die Marken
import { msg, str } from '@lit/localize'
import '../components/dr-dialog_einflusslinie'
import type { drDialogEinflusslinie, TEinflussEintrag } from '../components/dr-dialog_einflusslinie'
import type { TCAD_Lager, TCAD_Stab } from './CCAD_element'
import { init_cad } from './cad_aufrufe'
import type { TEinflussMarke } from './cad_draw_einfluss'
import { drawer_1_control, set_help_text } from './cad_hilfe'
import { buttons_control } from './cad_modus'
import { CADNodes, get_cad_node_X, get_cad_node_Z } from './cad_node'
import { CAD_LAGER, CAD_STAB, list, reset_pointer_length, set_zoomIsActive, show_lager, tr } from './cad_zustand'
import { alertdialog } from './confirm_dialog'
import { ERSTE_VERFORMUNG, GROESSEN_STAB, lager_groesse, stab_ist_biegestab } from './einflusslinien'
import { berechnungErforderlich, FACHWERK, System } from './globals'
import { abstandPunktGerade_2D } from './lib'
import { myFormat } from './utility'

let gewaehltes_objekt: any = null            // Stab oder Lager, dessen Einflusslinien der Dialog zeigt (Ändern)
let neu: { am_lager: boolean, nrs: number[], x: number, name: string } | null = null         // Eingabe aus dem Dialog, wartet auf das Picken

//--------------------------------------------------------------------------------------------------------
function dialog_element(): drDialogEinflusslinie | null {
    //----------------------------------------------------------------------------------------------------
    const shadow = document.getElementById('id_haupt')?.shadowRoot
    return (shadow?.getElementById('id_dialog_einflusslinie') ?? null) as drDialogEinflusslinie | null
}

//--------------------------------------------------------------------------------------------------------
export function Einflusslinie_button(_ev: Event) {
    //----------------------------------------------------------------------------------------------------
    // Eingabe ein- und ausschalten: erst der Dialog, dann Stab oder Lager picken, wie bei Lagern und Lasten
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
    neu = null
    dialog_element()?.set_neu(System === FACHWERK)
    dialog_zeigen(dialog_neu_geschlossen)
}

//--------------------------------------------------------------------------------------------------------
export function einflusslinie_picken(xc: number, zc: number) {
    //----------------------------------------------------------------------------------------------------
    // die Eingabe aus dem Dialog kommt an den gepickten Stab bzw. das gepickte Lager
    if (neu === null) return                        // der Dialog ist noch offen
    const xpix = tr.xPix(xc)
    const zpix = tr.zPix(zc)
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
    let fehler = ''
    if (neu.am_lager) {
        if (lager === null) return
        fehler = neu_am_lager(lager)
    } else {
        if (stab === null) return
        fehler = neu_am_stab(stab)
    }
    if (fehler !== '') {
        alertdialog('ok', fehler)
        return
    }
    neu.name = ''                                   // sonst hätten mehrere Einflusslinien denselben Namen
    if (stab !== null && !neu.am_lager) hinweis_lastgurt(stab)
    berechnungErforderlich(true)
    init_cad(2)
}

//--------------------------------------------------------------------------------------------------------
function neu_name(groesse: string): string {
    //----------------------------------------------------------------------------------------------------
    // ein Name für mehrere Größen: die Größe kommt dahinter
    if (neu!.name !== '' && neu!.nrs.length > 1) return neu!.name + ' ' + groesse
    return neu!.name
}

//--------------------------------------------------------------------------------------------------------
function neu_am_stab(stab: TCAD_Stab): string {
    //----------------------------------------------------------------------------------------------------
    // Eingabe prüfen und übernehmen, zurück kommt der Fehlertext. Bei einem Fehler bleibt der Stab unverändert
    const biegestab = stab_ist_biegestab(stab)
    const laenge = stab_laenge(stab)
    const linien: typeof stab.einfluss = []
    for (const nr of neu!.nrs) {
        const verformung = nr >= ERSTE_VERFORMUNG
        const groesse = GROESSEN_STAB[nr]
        let x = neu!.x
        if (biegestab) {
            if (Number.isNaN(x)) x = Number((laenge / 2.0).toFixed(3))
            if (x > laenge + 1.0e-9) return msg(str`Die Stelle x muss zwischen 0 und ${myFormat(laenge, 0, 3)} m liegen.`)
        } else {
            if (groesse !== 'N' && groesse !== 'u' && groesse !== 'w') return msg('Ein Fachwerkstab hat nur Einflusslinien für N, u und w.')
            if (!verformung) x = 0.0                // N ist überall gleich
            if (Math.abs(x - laenge) < 0.001) x = laenge
            if (x !== 0.0 && x !== laenge) return msg(str`Beim Fachwerkstab muss die Stelle x = 0 oder x = ${myFormat(laenge, 0, 3)} m sein.`)
        }
        for (const linie of stab.einfluss) {
            if (linie.groesse === groesse && Math.abs(linie.x - x) < 1.0e-6) return msg('Diese Einflusslinie gibt es an dieser Stelle schon.')
        }
        let text: string = groesse
        if (groesse === 'phi') text = 'φ'
        linien.push({ name: neu_name(text), groesse, x })
    }
    stab.einfluss.push(...linien)
    return ''
}

//--------------------------------------------------------------------------------------------------------
function neu_am_lager(lager: TCAD_Lager): string {
    //----------------------------------------------------------------------------------------------------
    const moeglich = lager_richtungen(lager)
    const phi = lager.node.phi
    const linien: typeof lager.einfluss = []
    for (const nr of neu!.nrs) {
        const text = lager_groesse(nr, phi)
        if (!moeglich[nr]) return msg(str`Das Lager an Knoten ${CADNodes[lager.index1].ID} hält nicht in der Richtung von ${text}.`)
        for (const linie of lager.einfluss) {
            if (linie.richtung === nr) return msg('Diese Einflusslinie gibt es an dieser Stelle schon.')
        }
        linien.push({ name: neu_name(text), richtung: nr })
    }
    lager.einfluss.push(...linien)
    return ''
}

//--------------------------------------------------------------------------------------------------------
function dialog_neu_geschlossen(this: HTMLDialogElement) {
    //----------------------------------------------------------------------------------------------------
    // jetzt wird gepickt, die Eingabe bleibt aktiv, bis der Knopf noch einmal gedrückt wird
    if (this.returnValue !== 'ok') {
        buttons_control.reset()
        return
    }
    neu = dialog_element()!.get_neu()
    if (neu.am_lager) set_help_text(msg('Lager picken'))
    else set_help_text(msg('Stab picken'))
}

//--------------------------------------------------------------------------------------------------------
function stab_laenge(stab: TCAD_Stab): number {
    //----------------------------------------------------------------------------------------------------
    // beim Biegestab nur der elastische Teil
    const dx = get_cad_node_X(stab.index2) - get_cad_node_X(stab.index1)
    const dz = get_cad_node_Z(stab.index2) - get_cad_node_Z(stab.index1)
    let laenge = Math.sqrt(dx * dx + dz * dz)
    if (stab_ist_biegestab(stab)) laenge = laenge - stab.aL - stab.aR
    return laenge
}

//--------------------------------------------------------------------------------------------------------
function lager_richtungen(lager: TCAD_Lager): boolean[] {
    //----------------------------------------------------------------------------------------------------
    // Richtungen, in denen das Lager hält
    const node = lager.node
    const steif = [node.kx, node.kz, node.kphi]
    const moeglich = [false, false, false]
    for (let i = 0; i < 3; i++) {
        moeglich[i] = node.L_org[i] === 1 || steif[i] > 0.0 || !!node.feder?.[i]
        if (i === 2 && System === FACHWERK) moeglich[i] = false
    }
    return moeglich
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
    const biegestab = stab_ist_biegestab(stab)
    const laenge = stab_laenge(stab)
    const eintraege: TEinflussEintrag[] = []
    for (const linie of stab.einfluss) eintraege.push({ nr: GROESSEN_STAB.indexOf(linie.groesse), x: linie.x, name: linie.name })

    gewaehltes_objekt = stab
    dialog_element()?.set_stab(stab.ID, laenge, biegestab, eintraege)
    dialog_zeigen(dialog_geschlossen)
}

//--------------------------------------------------------------------------------------------------------
function dialog_lager_zeigen(lager: TCAD_Lager) {
    //----------------------------------------------------------------------------------------------------
    const eintraege: TEinflussEintrag[] = []
    for (const linie of lager.einfluss) eintraege.push({ nr: linie.richtung, x: 0.0, name: linie.name })

    gewaehltes_objekt = lager
    dialog_element()?.set_lager(CADNodes[lager.index1].ID, lager.node.phi, lager_richtungen(lager), eintraege)
    dialog_zeigen(dialog_geschlossen)
}

//--------------------------------------------------------------------------------------------------------
function dialog_zeigen(geschlossen: (this: HTMLDialogElement) => void) {
    //----------------------------------------------------------------------------------------------------
    const el = dialog_element()
    const dialog = el?.shadowRoot?.getElementById('dialog_einflusslinie') as HTMLDialogElement | null
    if (!el || !dialog) return
    dialog.addEventListener('close', geschlossen, { once: true })
    el.show()
}

//--------------------------------------------------------------------------------------------------------
function dialog_geschlossen(this: HTMLDialogElement) {
    //----------------------------------------------------------------------------------------------------
    // Ändern über eine Marke
    const obj = gewaehltes_objekt
    gewaehltes_objekt = null
    if (this.returnValue !== 'ok' || obj === null) return
    const eintraege = dialog_element()?.get_eintraege() ?? []

    obj.einfluss = []
    for (const e of eintraege) {
        if (obj.elTyp === CAD_STAB) obj.einfluss.push({ name: e.name, groesse: GROESSEN_STAB[e.nr], x: e.x })
        else obj.einfluss.push({ name: e.name, richtung: e.nr })
    }
    if (obj.elTyp === CAD_STAB && eintraege.length > 0) hinweis_lastgurt(obj)
    berechnungErforderlich(true)
    init_cad(2)
}

//--------------------------------------------------------------------------------------------------------
function hinweis_lastgurt(stab: TCAD_Stab) {
    //----------------------------------------------------------------------------------------------------
    // nur nötig, wenn die Last über gar keinen Stab fährt
    if (stab.lastgurt) return
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_STAB && obj.lastgurt) return
    }
    alertdialog('ok', msg('Einflusslinien: Die Last fährt über keinen Stab. Setze bei mindestens einem Stab das Häkchen „Last fährt über diesen Stab“ (Dialog Stab-Eigenschaften).'))
}
