// Einflusslinien im Tab System: Marken mit den Namen an den Stäben und Lagern, Weg der Last
import Two from 'two.js'
import type { CTrans } from './trans'
import { CADNodes, get_cad_node_X, get_cad_node_Z } from './cad_node'
import { CAD_LAGER, CAD_STAB, list, select_color, style_txt } from './cad_zustand'
import { draw_BoundingClientRect_xz } from './cad_draw_pfeile'
import { buttons_control } from './cad_modus'
import { ERSTE_VERFORMUNG, GROESSEN_STAB, stab_ist_biegestab, vorgabename_lager, vorgabename_stab } from './einflusslinien'

export const FARBE_EINFLUSS = '#7a00a8'
const FARBE_LASTWEG = '#e08000'

// Pickfelder: Rechteck um jeden Text (Bildpunkte) wie bei den Einzellasten, gefüllt beim Zeichnen
export interface TEinflussMarke {
    obj: any                                   // Stab oder Lager
    nr: number                                 // Nummer in obj.einfluss
    links: number
    rechts: number
    oben: number
    unten: number
}
let marken: TEinflussMarke[] = []

//--------------------------------------------------------------------------------------------------------
function text_zeichnen(group: any, text: string, x: number, z: number, obj: any, nr: number) {
    //----------------------------------------------------------------------------------------------------
    const txt = new Two.Text(text, x, z, { ...style_txt, fill: FARBE_EINFLUSS, weight: 'bold' })
    txt.alignment = 'left'
    txt.baseline = 'middle'
    group.add(txt)
    marken.push({ obj, nr, links: x - 4, rechts: x + text_breite(text) + 4, oben: z - 9, unten: z + 9 })
}

//--------------------------------------------------------------------------------------------------------
function text_breite(text: string): number {
    //----------------------------------------------------------------------------------------------------
    const stift = document.createElement('canvas').getContext('2d')
    if (!stift) return 8 * text.length
    stift.font = 'bold ' + style_txt.size + 'px ' + style_txt.family
    return stift.measureText(text).width
}

//--------------------------------------------------------------------------------------------------------
export function einfluss_marke_finden(xpix: number, zpix: number): TEinflussMarke | null {
    //----------------------------------------------------------------------------------------------------
    // Textfeld unter dem Bildpunkt; überdecken sich mehrere, die mit der nächsten Mitte
    let gefunden: TEinflussMarke | null = null
    let min_abstand = 1.0e30
    for (const m of marken) {
        if (xpix < m.links || xpix > m.rechts || zpix < m.oben || zpix > m.unten) continue
        const abstand = Math.abs(zpix - (m.oben + m.unten) / 2.0)
        if (abstand < min_abstand) {
            min_abstand = abstand
            gefunden = m
        }
    }
    return gefunden
}

//--------------------------------------------------------------------------------------------------------
export function draw_einfluss_auswahl(marke: TEinflussMarke): any {
    //----------------------------------------------------------------------------------------------------
    // Rahmen um das Textfeld, auf dem die Maus steht
    const group = new Two.Group()
    const rahmen = new Two.Rectangle((marke.links + marke.rechts) / 2.0, (marke.oben + marke.unten) / 2.0,
        marke.rechts - marke.links, marke.unten - marke.oben)
    rahmen.noFill()
    rahmen.stroke = select_color
    rahmen.linewidth = 2
    group.add(rahmen)
    return group
}

//--------------------------------------------------------------------------------------------------------
export function draw_einfluss_marken(tr: CTrans): any {
    //----------------------------------------------------------------------------------------------------
    marken = []
    const group = new Two.Group()
    const zeile = 18                                     // Abstand der Texte in Pixel
    let alle_mit_last = true
    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_STAB && !obj.lastgurt) alle_mit_last = false
    }

    for (let i = 0; i < list.size; i++) {
        const obj = list.getNext(i) as any
        if (obj.elTyp === CAD_STAB) {
            const x1 = get_cad_node_X(obj.index1)
            const z1 = get_cad_node_Z(obj.index1)
            const dx = get_cad_node_X(obj.index2) - x1
            const dz = get_cad_node_Z(obj.index2) - z1
            const sl = Math.sqrt(dx * dx + dz * dz)
            if (sl === 0.0) continue
            const co = dx / sl
            const si = dz / sl

            // Fährt die Last nicht über alle Stäbe: orange Linie an den befahrenen, gegenüber der gestrichelten Faser
            if (!alle_mit_last && obj.lastgurt) {
                const a = 8 / devicePixelRatio
                const linie = new Two.Line(tr.xPix(x1) + si * a, tr.zPix(z1) - co * a, tr.xPix(x1 + dx) + si * a, tr.zPix(z1 + dz) - co * a)
                linie.stroke = FARBE_LASTWEG
                linie.linewidth = 3 / devicePixelRatio
                group.add(linie)
            }

            const biegestab = stab_ist_biegestab(obj)
            const stellen: number[] = []                  // Texte an derselben Stelle untereinander
            for (let k = 0; k < obj.einfluss.length; k++) {
                const linie = obj.einfluss[k]
                let x = linie.x + obj.aL
                if (!biegestab && GROESSEN_STAB.indexOf(linie.groesse) < ERSTE_VERFORMUNG) x = sl / 2.0      // N im Fachwerkstab
                const xp = tr.xPix(x1 + co * x)
                const zp = tr.zPix(z1 + si * x)
                let ebene = 0
                for (const s of stellen) if (Math.abs(s - x) < 1.0e-6) ebene++
                stellen.push(x)
                if (ebene === 0) {
                    const h = 14
                    const marke = new Two.Line(xp + si * h, zp - co * h, xp - si * h, zp + co * h)
                    marke.stroke = FARBE_EINFLUSS
                    marke.linewidth = 4
                    group.add(marke)
                }
                let name = linie.name
                if (name === '') name = vorgabename_stab(linie.groesse, obj.ID, linie.x, biegestab)
                // Seite der gestrichelten Faser, bei steilen Stäben daneben
                text_zeichnen(group, name, xp - si * 20 + 6, zp + Math.abs(co) * 26 + ebene * zeile, obj, k)
            }
        } else if (obj.elTyp === CAD_LAGER) {
            const xp = tr.xPix(get_cad_node_X(obj.index1))
            const zp = tr.zPix(get_cad_node_Z(obj.index1))
            for (let k = 0; k < obj.einfluss.length; k++) {
                const linie = obj.einfluss[k]
                let name = linie.name
                if (name === '') name = vorgabename_lager(linie.richtung, obj.node.phi, CADNodes[obj.index1].ID)
                text_zeichnen(group, name, xp + 20, zp + 46 + k * zeile, obj, k)
            }
        }
    }

    if (buttons_control.show_boundingRect) {       // Auswählen oder Löschen ist aktiv
        for (const m of marken) {
            const x = [tr.xWorld(m.links), tr.xWorld(m.links), tr.xWorld(m.rechts), tr.xWorld(m.rechts)]
            const z = [tr.zWorld(m.oben), tr.zWorld(m.unten), tr.zWorld(m.unten), tr.zWorld(m.oben)]
            group.add(draw_BoundingClientRect_xz(tr, x, z))
        }
    }
    return group
}
