// Einflusslinien im Tab System: Marken mit den Namen an den Stäben und Lagern, Weg der Last
import Two from 'two.js'
import type { CTrans } from './trans'
import { CADNodes, get_cad_node_X, get_cad_node_Z } from './cad_node'
import { CAD_LAGER, CAD_STAB, list, style_txt } from './cad_zustand'
import { stab_ist_biegestab, vorgabename_lager, vorgabename_stab } from './einflusslinien'

export const FARBE_EINFLUSS = '#7a00a8'
const FARBE_LASTWEG = '#e08000'

//--------------------------------------------------------------------------------------------------------
function text_zeichnen(group: any, text: string, x: number, z: number) {
    //----------------------------------------------------------------------------------------------------
    const txt = new Two.Text(text, x, z, { ...style_txt, fill: FARBE_EINFLUSS, weight: 'bold' })
    txt.alignment = 'left'
    txt.baseline = 'middle'
    group.add(txt)
}

//--------------------------------------------------------------------------------------------------------
export function draw_einfluss_marken(tr: CTrans): any {
    //----------------------------------------------------------------------------------------------------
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
            for (const linie of obj.einfluss) {
                let x = linie.x + obj.aL
                if (!biegestab) x = sl / 2.0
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
                text_zeichnen(group, name, xp - si * 20 + 6, zp + Math.abs(co) * 26 + ebene * zeile)
            }
        } else if (obj.elTyp === CAD_LAGER) {
            const xp = tr.xPix(get_cad_node_X(obj.index1))
            const zp = tr.zPix(get_cad_node_Z(obj.index1))
            for (let k = 0; k < obj.einfluss.length; k++) {
                const linie = obj.einfluss[k]
                let name = linie.name
                if (name === '') name = vorgabename_lager(linie.richtung, obj.node.phi, CADNodes[obj.index1].ID)
                text_zeichnen(group, name, xp + 20, zp + 46 + k * zeile)
            }
        }
    }
    return group
}
