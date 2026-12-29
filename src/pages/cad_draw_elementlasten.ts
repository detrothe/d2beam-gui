import Two from "two.js"
import { CTrans } from "./trans"
import { TCAD_Einzellast, TCAD_Spannschloss, TCAD_Stab, TCAD_Stabvorverformung, TCAD_Streckenlast, TCAD_Temperaturlast, TCAD_Versetzung, TCAD_Vorspannung } from "./CCAD_element"
import { myFormat } from "./utility"
import {
    multiselect_color,
    select_color,
    show_lastfall,
    slmax_cad,
    timer,
    unit_force,
    unit_moment
} from "./cad_zustand"
import { draw_arrow, draw_BoundingClientRect_xz, draw_gelenksymbol, draw_moment_arrow } from "./cad_draw_pfeile"
import { stab_ist_biegestab } from "./einflusslinien"
import { opacity, style_pfeil, style_pfeil_moment_element, style_txt_knotenlast, style_txt_knotenlast_element } from "./cad_zustand"
import { max_Lastfall, max_value_lasten } from "./cad_lastfaelle"
import { get_cad_node_X, get_cad_node_Z } from "./cad_node"
import { buttons_control } from "./cad_modus"
import { tausche_0_1_und_2_3 } from "./lib"


const style_pfeil_knotenlast_element = {
    b: 25,
    h: 16,
    linewidth: 7,
    color: '#ba0000'
}

//--------------------------------------------------------------------------------------------------------
function versetzung_werte(last: TCAD_Versetzung): number[] {
    //----------------------------------------------------------------------------------------------------
    return [last.du, last.dw, last.dphi]
}

//--------------------------------------------------------------------------------------------------------
function versetzung_arten(last: TCAD_Versetzung): number[] {
    //----------------------------------------------------------------------------------------------------
    // Mechanismen mit einem Wert: 0 = N (Δu), 1 = V (Δw), 2 = M (Δφ)
    const werte = versetzung_werte(last)
    const arten: number[] = []
    for (let i = 0; i < 3; i++) if (werte[i] !== 0.0) arten.push(i)
    return arten
}

//--------------------------------------------------------------------------------------------------------
function draw_versetzung(tr: CTrans, last: TCAD_Versetzung, xs: number, x1: number, z1: number, co: number, si: number, ebene: number, allein: boolean, element_selected: boolean) {
    //----------------------------------------------------------------------------------------------------
    // Gelenksymbol am Stab an der Stelle xs, darunter (Seite der gestrichelten Faser) je Wert ein Symbol mit Beschriftung.
    // x1, z1: Anfang des elastischen Stabteils; allein: dort liegt sonst kein Mechanismus

    const einheit = slmax_cad / 60                  // halbe Größe eines Symbols
    const grp = new Two.Group();

    let farbe = '#ba0000'
    if (element_selected) farbe = select_color
    else if (last.multiSelected) farbe = multiselect_color

    // steiler Stab: die Symbole stehen längs statt quer zum Stab untereinander, sonst überdecken sich die Texte
    const steil = Math.abs(si) > Math.abs(co)
    let l0 = 0.0                                    // Mitte des Symbols längs zum Stab

    // Punkt längs und quer zum Stab, von der Stelle x aus
    const px = (laengs: number, quer: number) => x1 + co * (xs + l0 + laengs) - si * quer
    const pz = (laengs: number, quer: number) => z1 + si * (xs + l0 + laengs) + co * quer

    const strich = (l1: number, q1: number, l2: number, q2: number) => {
        const line = new Two.Line(tr.xPix(px(l1, q1)), tr.zPix(pz(l1, q1)), tr.xPix(px(l2, q2)), tr.zPix(pz(l2, q2)));
        line.linewidth = 5 / devicePixelRatio;
        line.stroke = farbe
        grp.add(line);
    }
    const stil_pfeil = { b: 12, h: 10, linewidth: 4, color: farbe }
    const pfeil = (l1: number, q1: number, l2: number, q2: number) => {
        grp.add(draw_arrow(tr, px(l1, q1), pz(l1, q1), px(l2, q2), pz(l2, q2), element_selected, stil_pfeil))
    }

    const namen = ['Δu= ', 'Δw= ', 'Δφ= ']
    const einheiten = [' mm', ' mm', ' mrad']
    const werte = versetzung_werte(last)
    let nr = ebene
    for (let i = 0; i < 3; i++) {
        const wert = werte[i]
        if (wert === 0.0) continue
        let q = (2.0 + 2.6 * nr) * einheit          // Mitte des Symbols quer zum Stab
        if (steil) {
            q = 2.0 * einheit
            l0 = 3.2 * nr * einheit
            if (si < 0.0) l0 = -l0                  // auf dem Bildschirm immer nach unten
        }
        const v = Math.sign(wert)
        nr++

        if (i === 0) {                              // zwei Striche quer, Pfeile auseinander (+) bzw. zusammen (−)
            const s = 0.3 * einheit, a = 1.5 * einheit
            strich(-s, q - 0.7 * einheit, -s, q + 0.7 * einheit)
            strich(s, q - 0.7 * einheit, s, q + 0.7 * einheit)
            if (v > 0.0) {
                pfeil(-s, q, -a, q)
                pfeil(s, q, a, q)
            } else {
                pfeil(-a, q, -s, q)
                pfeil(a, q, s, q)
            }
        } else if (i === 1) {                       // zwei versetzte Striche, das rechte Ufer liegt bei + tiefer
            const h = 0.45 * v * einheit
            strich(-1.3 * einheit, q - h, 0.0, q - h)
            strich(0.0, q + h, 1.3 * einheit, q + h)
            strich(0.0, q - h, 0.0, q + h)
        } else {                                    // Knick, bei + Spitze zur gestrichelten Faser
            const h = 0.5 * v * einheit
            strich(-1.3 * einheit, q - h, 0.0, q + h)
            strich(0.0, q + h, 1.3 * einheit, q - h)
        }

        let str = namen[i] + myFormat(wert, 0, 3) + einheiten[i]
        if (max_Lastfall > 1) str = last.lastfall + '|' + str
        let lt = 1.9 * einheit, qt = q              // Text rechts neben dem Symbol
        let ausrichtung = 'left'
        if (steil) {
            lt = 0.0
            qt = q + 1.1 * einheit
            if (si > 0.0) ausrichtung = 'right'
        } else if (co < 0.0) {
            lt = -lt
        }
        const txt = new Two.Text(str, tr.xPix(px(lt, qt)), tr.zPix(pz(lt, qt)), style_txt_knotenlast_element)
        if (ausrichtung === 'right') txt.alignment = 'right'
        else txt.alignment = 'left'
        txt.baseline = 'middle'
        grp.add(txt)
    }

    // Mechanismus an der Stelle x: ein Gelenksymbol, bei mehreren an derselben Stelle nur ein Strich
    l0 = 0.0
    let symbol: any
    if (allein) {
        symbol = draw_gelenksymbol(versetzung_arten(last)[0], tr.xPix(px(0.0, 0.0)), tr.zPix(pz(0.0, 0.0)), co, si, farbe)
    } else {
        symbol = new Two.Line(tr.xPix(px(0.0, -0.5 * einheit)), tr.zPix(pz(0.0, -0.5 * einheit)), tr.xPix(px(0.0, 0.5 * einheit)), tr.zPix(pz(0.0, 0.5 * einheit)))
        symbol.linewidth = 5 / devicePixelRatio
        symbol.stroke = farbe
    }
    if (ebene === 0) grp.add(symbol)

    // Koordinaten merken für Picken
    const rect = grp.getBoundingClientRect()
    const x = [tr.xWorld(rect.left), tr.xWorld(rect.left), tr.xWorld(rect.left + rect.width), tr.xWorld(rect.left + rect.width)]
    const z = [tr.zWorld(rect.top), tr.zWorld(rect.bottom), tr.zWorld(rect.bottom), tr.zWorld(rect.top)]
    last.set_drawLast_xz(x, z)
    if (ebene > 0) grp.add(symbol)             // nicht im Pickfeld, sonst läge es über dem der anderen Versetzungen
    if (buttons_control.show_boundingRect) grp.add(draw_BoundingClientRect_xz(tr, x, z))

    return grp
}

//--------------------------------------------------------------------------------------------------------
export function draw_elementlasten(tr: CTrans, obj: TCAD_Stab) {
    //----------------------------------------------------------------------------------------------------

    let slmax = slmax_cad / 1.5;
    let element_selected = false;

    let x1: number, x2: number, z1: number, z2: number, si: number, co: number
    let dp: number, pMax: number, pMin: number
    let a: number, ax_projektion: number, az_projektion: number
    let aL: number, aR: number
    let a_spalt: number
    let pL: number, pR: number
    let x = Array(4), z = Array(4), xtr = Array(4), ztr = Array(4)

    let xpix: number, zpix: number, scalefactor = 1.0, nLoop = 0   //  lf_index = 0
    let fact = Array(1)     // nlastfaelle)
    let lf_show = Array(1)  // nlastfaelle)

    const color_load = '#9ba4d0';
    const color_load_error = '#9b0000'
    nLoop = 1
    fact[0] = 1.0
    lf_show[0] = 0   //draw_lastfall - 1



    let group = new Two.Group();

    if (!obj.isActive) return group

    a = slmax / 100.
    a_spalt = a
    ax_projektion = 0.0
    az_projektion = 0.0


    let ae_x = [] as number[]
    let base_x = [] as number[]

    aL = obj.aL
    aR = obj.aR

    let index1 = obj.index1
    let index2 = obj.index2

    si = obj.sinus
    co = obj.cosinus

    x1 = get_cad_node_X(index1) + co * aL;
    z1 = get_cad_node_Z(index1) + si * aL;
    x2 = get_cad_node_X(index2) - co * aR;
    z2 = get_cad_node_Z(index2) - si * aR;


    // überprüfe, ob es mehrere Einzellasten an gleicher Stelle x gibt

    if (obj.elast.length > 0) {

        let anzahl_x = Array(obj.elast.length).fill(0)
        base_x = Array(obj.elast.length).fill(-1)

        ae_x = Array(obj.elast.length).fill(0)

        for (let i = 0; i < obj.elast.length; i++) {
            let typ = obj.elast[i].typ
            if (typ === 1) {       // Einzellast oder/und Moment
                let xi = (obj.elast[i] as TCAD_Einzellast).xe
                for (let j = i + 1; j < obj.elast.length; j++) {
                    let typ = obj.elast[j].typ
                    if (typ === 1) {       // Einzellast oder/und Moment
                        let xj = (obj.elast[j] as TCAD_Einzellast).xe
                        if (Math.abs(xj - xi) < 0.001) {
                            anzahl_x[i]++;
                            base_x[j] = i
                        }
                    }
                }
            }
        }

    }

    for (let iLoop = 0; iLoop < nLoop; iLoop++) {

        if (obj.elast.length > 0) {

            for (let j = 0; j < obj.elast.length; j++) {
                let typ = obj.elast[j].typ

                let iLastfall = (obj.elast[j] as TCAD_Streckenlast).lastfall
                if (show_lastfall > 0) if (show_lastfall !== iLastfall) continue;

                scalefactor = slmax / 20 / max_value_lasten[iLastfall - 1].eload

                let links = 3
                let rechts = 2

                if (timer.element_selected && timer.index_ellast === j) {
                    element_selected = true;
                } else {
                    element_selected = false;
                }
                if (typ === 0) { // Streckenlast

                    let p_L = (obj.elast[j] as TCAD_Streckenlast).pL
                    let p_R = (obj.elast[j] as TCAD_Streckenlast).pR

                    // Teilstreckenlast: nur von xa bis xb zeichnen (ab Beginn des elastischen Stabteils)
                    const stab_x1 = x1, stab_z1 = z1, stab_x2 = x2, stab_z2 = z2
                    {
                        const L_el = Math.sqrt((stab_x2 - stab_x1) ** 2 + (stab_z2 - stab_z1) ** 2)
                        const sl = obj.elast[j] as TCAD_Streckenlast
                        const xa = Math.min(Math.max(sl.xa, 0.0), L_el)
                        const xb = (sl.xb < 0.0) ? L_el : Math.min(Math.max(sl.xb, xa), L_el)
                        x1 = stab_x1 + co * xa; z1 = stab_z1 + si * xa
                        x2 = stab_x1 + co * xb; z2 = stab_z1 + si * xb
                    }

                    if ((obj.elast[j] as TCAD_Streckenlast).art === 0) {

                        pL = p_L * scalefactor * fact[iLoop]
                        pR = p_R * scalefactor * fact[iLoop]

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        a += Math.abs(pMin)

                        if (pL * pR < 0) {
                            if (pL > 0) {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[2] + si * pR; z[1] = z[2] - co * pR;
                                x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;
                            } else {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[0] + si * pL; z[1] = z[0] - co * pL;
                                x[3] = x[2] + si * pR; z[3] = z[2] - co * pR;
                            }
                            (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken
                        }
                        x[0] = x1 + si * a; z[0] = z1 - co * a;
                        x[1] = x2 + si * a; z[1] = z2 - co * a;
                        x[2] = x[1] + si * pR; z[2] = z[1] - co * pR;
                        x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;

                        if (pL <= 0 && pR <= 0) {
                            tausche_0_1_und_2_3(x, z);
                            links = 2
                            rechts = 3
                        }
                        if (pL * pR >= 0) (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                        //console.log("pL...", pL, pR, x, z)

                        var vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = new Two.Path(vertices);
                        if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                        else flaeche.fill = color_load;
                        flaeche.opacity = opacity
                        if (element_selected) {
                            flaeche.stroke = select_color;
                            flaeche.linewidth = 3;
                        }
                        group.add(flaeche)

                        if (Math.abs(pL) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            }
                        }
                        if (Math.abs(pR) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            }
                        }

                        if (p_L === p_R) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = obj.alpha
                            group.add(txt)
                        } else {
                            xpix = xtr[links] + 5
                            zpix = ztr[links] - 5
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)

                            xpix = xtr[rechts] + 5
                            zpix = ztr[rechts] - 5
                            str = myFormat(Math.abs(p_R * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)
                        }

                        dp = pMax // - pMin
                        a = a + dp + a_spalt
                    }

                    else if ((obj.elast[j] as TCAD_Streckenlast).art === 1) {      // Streckenlast z-Richtung

                        pL = p_L * scalefactor * fact[iLoop]
                        pR = p_R * scalefactor * fact[iLoop]

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        a += Math.abs(pMin)   //* co

                        if (pL * pR < 0) {
                            if (pL > 0) {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[2]; z[1] = z[2] - pR;
                                x[3] = x[0]; z[3] = z[0] - pL;
                            } else {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[0]; z[1] = z[0] - pL;
                                x[3] = x[2]; z[3] = z[2] - pR;
                            }
                            (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken
                        }

                        x[0] = x1 + si * a; z[0] = z1 - a * co;    // /
                        x[1] = x2 + si * a; z[1] = z2 - a * co;
                        x[2] = x[1]; z[2] = z[1] - pR;
                        x[3] = x[0]; z[3] = z[0] - pL;

                        if (pL <= 0 && pR <= 0) {
                            tausche_0_1_und_2_3(x, z);
                            links = 2
                            rechts = 3
                        }

                        if (pL * pR >= 0) (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                        var vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = new Two.Path(vertices);
                        if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                        else flaeche.fill = color_load;
                        flaeche.opacity = opacity
                        if (element_selected) {
                            flaeche.stroke = select_color;
                            flaeche.linewidth = 3;
                        }
                        group.add(flaeche)

                        if (Math.abs(pL) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            }
                        }
                        if (Math.abs(pR) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            }
                        }

                        if (p_L === p_R) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = obj.alpha
                            group.add(txt)

                        } else {
                            xpix = xtr[links] + 5
                            zpix = ztr[links] - 5
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)

                            xpix = xtr[rechts] + 5
                            zpix = ztr[rechts] - 5
                            str = myFormat(Math.abs(p_R * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)
                        }

                        dp = pMax * co // - pMin
                        a = a + dp + a_spalt

                    }


                    else if ((obj.elast[j] as TCAD_Streckenlast).art === 2) {      // Streckenlast z-Richtung, Projektion

                        pL = p_L * scalefactor * fact[iLoop]
                        pR = p_R * scalefactor * fact[iLoop]

                        let zm = (z1 + z2) / 2

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        az_projektion += Math.abs(pMin)
                        let mina = 0;
                        if (Math.abs(x2 - x1) < 1.e-2) mina = slmax / 150.

                        if (pL * pR < 0) {
                            x[0] = x1 - mina; z[0] = zm - az_projektion;
                            x[2] = x2 + mina; z[2] = zm - az_projektion;
                            x[1] = x[0]; z[1] = z[0] - pL;
                            x[3] = x[2]; z[3] = z[2] - pR;
                            (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken
                        }

                        x[0] = x1 - mina; z[0] = zm - az_projektion;
                        x[1] = x2 + mina; z[1] = zm - az_projektion;
                        x[2] = x[1]; z[2] = z[1] - pR;
                        x[3] = x[0]; z[3] = z[0] - pL;

                        if (pL <= 0 && pR <= 0) {
                            tausche_0_1_und_2_3(x, z);
                            links = 2
                            rechts = 3
                        }

                        if (pL * pR >= 0) (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                        var vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = new Two.Path(vertices);
                        if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                        else flaeche.fill = color_load;
                        if (mina !== 0) flaeche.fill = color_load_error;
                        flaeche.opacity = opacity
                        if (element_selected) {
                            flaeche.stroke = select_color;
                            flaeche.linewidth = 3;
                        }
                        group.add(flaeche)

                        if (Math.abs(pL) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            }
                        }
                        if (Math.abs(pR) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[3], z[3], x[0], z[0], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[2], z[2], x[1], z[1], element_selected, style_pfeil))
                            }
                        }

                        if (p_L === p_R) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            group.add(txt)
                        } else {
                            xpix = xtr[links] + 5
                            zpix = ztr[links] - 5
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)

                            xpix = xtr[rechts] + 5
                            zpix = ztr[rechts] - 5
                            str = myFormat(Math.abs(p_R * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)
                        }

                        dp = pMax
                        az_projektion += dp + a_spalt
                    }


                    else if ((obj.elast[j] as TCAD_Streckenlast).art === 3) {      // Streckenlast x-Richtung

                        pL = p_L * scalefactor * fact[iLoop]
                        pR = p_R * scalefactor * fact[iLoop]

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        if (si < 0.0) a += Math.abs(pMax * si);
                        else a += Math.abs(pMin * si);   //  * si

                        if (pL * pR < 0) {
                            if (pL > 0) {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[2] + pR; z[1] = z[2];
                                x[3] = x[0] + pL; z[3] = z[0];
                            } else {
                                x[0] = x1 + si * a; z[0] = z1 - co * a;
                                x[2] = x2 + si * a; z[2] = z2 - co * a;
                                x[1] = x[0] + pL; z[1] = z[0];
                                x[3] = x[2] + pR; z[3] = z[2];
                            }
                            (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken
                        }

                        x[0] = x1 + a * si; z[0] = z1 - co * a;  // / si
                        x[1] = x2 + a * si; z[1] = z2 - co * a;
                        x[2] = x[1] + pR; z[2] = z[1];
                        x[3] = x[0] + pL; z[3] = z[0];

                        if (pL <= 0 && pR <= 0) {
                            tausche_0_1_und_2_3(x, z);
                            links = 2
                            rechts = 3
                        }

                        if (pL * pR >= 0) (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                        const vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = new Two.Path(vertices);
                        if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                        else flaeche.fill = color_load;
                        flaeche.opacity = opacity
                        if (element_selected) {
                            flaeche.stroke = select_color;
                            flaeche.linewidth = 3;
                        }
                        group.add(flaeche)

                        let line = new Two.Line(xtr[0], ztr[0], xtr[1], ztr[1]);
                        line.linewidth = 2;
                        group.add(line)

                        if (Math.abs(pL) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[1], z[1], x[2], z[2], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[0], z[0], x[3], z[3], element_selected, style_pfeil))
                            }
                        }
                        if (Math.abs(pR) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[0], z[0], x[3], z[3], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[1], z[1], x[2], z[2], element_selected, style_pfeil))
                            }
                        }

                        if (p_L === p_R) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            txt.rotation = obj.alpha
                            group.add(txt)
                        } else {
                            xpix = xtr[links] + 5
                            zpix = ztr[links] - 5
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)

                            xpix = xtr[rechts] + 5
                            zpix = ztr[rechts] - 5
                            str = myFormat(Math.abs(p_R * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)
                        }

                        if (si < 0.0) dp = pMin * si;
                        else dp = pMax * si;
                        a = a + dp + a_spalt
                    }


                    else if ((obj.elast[j] as TCAD_Streckenlast).art === 4) {      // Streckenlast x-Richtung, Projektion

                        pL = p_L * scalefactor * fact[iLoop]
                        pR = p_R * scalefactor * fact[iLoop]

                        let xm = (x1 + x2) / 2

                        pMax = Math.max(0.0, pL, pR)
                        pMin = Math.min(0.0, pL, pR)

                        ax_projektion += Math.abs(pMin)
                        let mina = 0;
                        if (Math.abs(z2 - z1) < 1.e-2) mina = slmax / 150.

                        if (pL * pR < 0) {
                            x[0] = xm + ax_projektion; z[0] = z1 + mina;
                            x[2] = xm + ax_projektion; z[2] = z2 - mina;
                            x[1] = x[2] + pR; z[1] = z[2];
                            x[3] = x[0] + pL; z[3] = z[0];
                            (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken
                        }

                        x[0] = xm + ax_projektion; z[0] = z1 + mina;
                        x[1] = xm + ax_projektion; z[1] = z2 - mina;
                        x[2] = x[1] + pR; z[2] = z[1];
                        x[3] = x[0] + pL; z[3] = z[0];

                        if (pL <= 0 && pR <= 0) {
                            tausche_0_1_und_2_3(x, z);
                            links = 2
                            rechts = 3
                        }

                        if (pL * pR >= 0) (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                        const vertices = [];
                        for (let i = 0; i < 4; i++) {
                            xtr[i] = tr.xPix(x[i])
                            ztr[i] = tr.zPix(z[i])
                            vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                        }

                        let flaeche = new Two.Path(vertices);
                        if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                        else flaeche.fill = color_load;
                        if (mina !== 0) flaeche.fill = color_load_error;
                        flaeche.opacity = opacity
                        if (element_selected) {
                            flaeche.stroke = select_color;
                            flaeche.linewidth = 3;
                        }
                        group.add(flaeche)

                        if (Math.abs(pL) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[1], z[1], x[2], z[2], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[0], z[0], x[3], z[3], element_selected, style_pfeil))
                            }
                        }
                        if (Math.abs(pR) > 0.0) {
                            if (pL <= 0 && pR <= 0) {
                                group.add(draw_arrow(tr, x[0], z[0], x[3], z[3], element_selected, style_pfeil))
                            } else {
                                group.add(draw_arrow(tr, x[1], z[1], x[2], z[2], element_selected, style_pfeil))
                            }
                        }

                        if (p_L === p_R) {
                            xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4
                            zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'center'
                            txt.baseline = 'middle'
                            group.add(txt)
                        } else {
                            xpix = xtr[links] + 5
                            zpix = ztr[links] - 5
                            let str = myFormat(Math.abs(p_L * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)

                            xpix = xtr[rechts] + 5
                            zpix = ztr[rechts] - 5
                            str = myFormat(Math.abs(p_R * fact[iLoop]), 1, 3)
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            group.add(txt)
                        }

                        dp = pMax
                        ax_projektion += dp + a_spalt
                    }

                    x1 = stab_x1; z1 = stab_z1; x2 = stab_x2; z2 = stab_z2
                }

                else if (typ === 2 || typ === 3 || typ === 4) {      // Temperatur, Vorspannung, Spannschloss    /*eload[ieload].art === 5 || eload[ieload].art === 9 || eload[ieload].art === 10*/

                    let To = 0, Tu = 0, sigmaV = 0, delta_s = 0

                    if (typ === 2) {
                        To = (obj.elast[j] as TCAD_Temperaturlast).To
                        Tu = (obj.elast[j] as TCAD_Temperaturlast).Tu
                    } else if (typ === 3) {
                        sigmaV = (obj.elast[j] as TCAD_Vorspannung).sigmaV
                    } else {
                        delta_s = (obj.elast[j] as TCAD_Spannschloss).ds
                    }

                    pL = slmax / 20.
                    pR = slmax / 20.

                    pMax = Math.max(0.0, pL, pR)
                    pMin = Math.min(0.0, pL, pR)

                    a += Math.abs(pMin)

                    x[0] = x1 + si * a; z[0] = z1 - co * a;
                    x[1] = x2 + si * a; z[1] = z2 - co * a;
                    x[2] = x[1] + si * pR; z[2] = z[1] - co * pR;
                    x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;

                    (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                    const vertices = [];
                    for (let i = 0; i < 4; i++) {
                        xtr[i] = tr.xPix(x[i])
                        ztr[i] = tr.zPix(z[i])
                        vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                    }

                    let flaeche = new Two.Path(vertices);
                    if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                    else flaeche.fill = color_load;
                    flaeche.opacity = opacity;
                    if (element_selected) {
                        flaeche.stroke = select_color;
                        flaeche.linewidth = 3;
                    }
                    group.add(flaeche)

                    xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4.
                    zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4.
                    let str: string = '';
                    if (typ === 2) str = "Tu= " + Tu * fact[iLoop] + "°/To= " + To * fact[iLoop] + "°";
                    else if (typ === 3) str = "σv= " + sigmaV * fact[iLoop] + " N/mm²";
                    else str = "Δs= " + delta_s * fact[iLoop] + " mm";
                    if (max_Lastfall > 1) str = iLastfall + '|' + str

                    let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                    txt.alignment = 'center'
                    txt.baseline = 'middle'
                    txt.rotation = obj.alpha
                    group.add(txt)

                    dp = pMax // - pMin
                    a = a + dp + a_spalt
                }
                else if (typ === 1) {         // Einzellast oder/und Moment


                    if (obj.elast[j].multiSelected) {
                        style_pfeil_knotenlast_element.color = multiselect_color;
                        style_pfeil_moment_element.color = multiselect_color;
                    } else {
                        style_pfeil_knotenlast_element.color = '#ba0000';
                        style_pfeil_moment_element.color = '#ba0000';
                    }

                    let plength = tr.Pix0(slmax_cad / 70) /*35*/, delta = 12
                    let marker = tr.World0(10 / devicePixelRatio)

                    const el_last = obj.elast[j] as TCAD_Einzellast
                    let x = el_last.xe
                    let M = el_last.M

                    let xM1 = x1 + co * x + si * marker;
                    let zM1 = z1 + si * x - co * marker;
                    let xM2 = x1 + co * x - si * marker;
                    let zM2 = z1 + si * x + co * marker;

                    let line1 = new Two.Line(tr.xPix(xM1), tr.zPix(zM1), tr.xPix(xM2), tr.zPix(zM2));
                    line1.linewidth = 3 / devicePixelRatio;
                    group.add(line1);


                    let shift = 0
                    plength = tr.World0(2 * plength / devicePixelRatio)
                    plength = slmax_cad / 25
                    delta = tr.World0(delta / devicePixelRatio)

                    if (base_x[j] > -1) {
                        shift = ae_x[base_x[j]]
                    }
                    if (el_last.hat_kraft()) {
                        // Px und Pz als Pfeile in ihren Richtungen (Stabachse bzw. global, um alpha gedreht),
                        // jeweils auf der Seite, von der die positive Komponente kommt
                        const r = el_last.richtungen(co, si)
                        const xl = x1 + co * x
                        const zl = z1 + si * x
                        let grp = new Two.Group();

                        for (const [komp, e, name] of [[el_last.Px, r.ex, 'x'], [el_last.Pz, r.ez, 'z']] as [number, number[], string][]) {
                            if (komp === 0.0) continue
                            const wert = komp * fact[iLoop]
                            const xn = xl - e[0] * (delta + shift), zn = zl - e[1] * (delta + shift)                       // nahe am Stab
                            const xf = xl - e[0] * (delta + shift + plength), zf = zl - e[1] * (delta + shift + plength)  // weit weg

                            if (wert < 0.0) grp.add(draw_arrow(tr, xn, zn, xf, zf, element_selected, style_pfeil_knotenlast_element))
                            else grp.add(draw_arrow(tr, xf, zf, xn, zn, element_selected, style_pfeil_knotenlast_element))

                            xpix = tr.xPix(xf) + 5
                            zpix = tr.zPix(zf) + 9 / devicePixelRatio;
                            let str = myFormat(Math.abs(wert), 1, 3) + unit_force
                            if (el_last.Px !== 0.0) str = 'P' + name + '=' + str      // bei zwei Komponenten unterscheidbar
                            if (max_Lastfall > 1) str = iLastfall + '|' + str
                            const txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast_element)
                            txt.alignment = 'left'
                            txt.baseline = 'top'
                            grp.add(txt)
                        }
                        let rect = grp.getBoundingClientRect()

                        group.add(grp)

                        xtr[0] = tr.xWorld(rect.left)
                        ztr[0] = tr.zWorld(rect.top)
                        xtr[1] = tr.xWorld(rect.left)
                        ztr[1] = tr.zWorld(rect.bottom)
                        xtr[2] = tr.xWorld(rect.left + rect.width)
                        ztr[2] = tr.zWorld(rect.bottom)
                        xtr[3] = tr.xWorld(rect.left + rect.width)
                        ztr[3] = tr.zWorld(rect.top);

                        el_last.set_drawLast_xz(xtr, ztr)   // Koordinaten merken für Picken
                        if (buttons_control.show_boundingRect) group.add(draw_BoundingClientRect_xz(tr, xtr, ztr))

                    }
                    if (M != 0.0) {
                        let wert = M * fact[iLoop]
                        let vorzeichen = Math.sign(wert)
                        let xl = x1 + co * x + si * (shift + delta + plength / 2)
                        let zl = z1 + si * x - co * (shift + delta + plength / 2)
                        let radius = tr.Pix0(slmax_cad / 50 * devicePixelRatio)    //style_pfeil_moment.radius;
                        let grp = new Two.Group();

                        if (wert > 0.0) {
                            let gr = draw_moment_arrow(tr, xl, zl, 1.0, radius, element_selected, style_pfeil_moment_element)
                            grp.add(gr)
                            xpix = tr.xPix(xl - Math.sin(Math.PI / 5) * slmax_cad / 50) // - 10 / devicePixelRatio
                            zpix = tr.zPix(zl + Math.cos(Math.PI / 5) * slmax_cad / 50) + 10 * vorzeichen / devicePixelRatio //+ (vorzeichen * radius + 15 * vorzeichen) / devicePixelRatio

                        } else {
                            let gr = draw_moment_arrow(tr, xl, zl, -1.0, radius, element_selected, style_pfeil_moment_element)
                            grp.add(gr)
                            xpix = tr.xPix(xl - Math.sin(Math.PI / 5) * slmax_cad / 50) // - 10 / devicePixelRatio
                            zpix = tr.zPix(zl - Math.cos(Math.PI / 5) * slmax_cad / 50) + 20 * vorzeichen / devicePixelRatio //+ (vorzeichen * radius + 15 * vorzeichen) / devicePixelRatio
                        }

                        let str = myFormat(Math.abs(wert), 1, 3) + unit_moment
                        if (max_Lastfall > 1) str = iLastfall + '|' + str
                        const txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast_element)
                        txt.alignment = 'right'
                        grp.add(txt)

                        group.add(grp);

                        let rect = grp.getBoundingClientRect()

                        xtr[0] = tr.xWorld(rect.left)
                        ztr[0] = tr.zWorld(rect.top)
                        xtr[1] = tr.xWorld(rect.left)
                        ztr[1] = tr.zWorld(rect.bottom)
                        xtr[2] = tr.xWorld(rect.left + rect.width)
                        ztr[2] = tr.zWorld(rect.bottom)
                        xtr[3] = tr.xWorld(rect.left + rect.width)
                        ztr[3] = tr.zWorld(rect.top);

                        (obj.elast[j] as TCAD_Einzellast).set_drawLast_M_xz(xtr, ztr)   // Koordinaten merken für Picken
                        if (buttons_control.show_boundingRect) group.add(draw_BoundingClientRect_xz(tr, xtr, ztr))

                    }
                    ae_x[j] += plength + delta + shift

                }
                else if (typ === 6) {      // Versetzung
                    const last = obj.elast[j] as TCAD_Versetzung
                    // mehrere Versetzungen an derselben Stelle untereinander
                    let ebene = 0
                    let anzahl = 0                  // Mechanismen an dieser Stelle
                    for (let i = 0; i < obj.elast.length; i++) {
                        const andere = obj.elast[i]
                        if (andere.typ !== 6 || Math.abs((andere as TCAD_Versetzung).xv - last.xv) > 0.001) continue
                        if (show_lastfall > 0 && andere.lastfall !== show_lastfall) continue
                        const arten = versetzung_arten(andere as TCAD_Versetzung)
                        anzahl += arten.length
                        if (i < j) ebene += arten.length
                    }
                    let xs = last.xv
                    if (!stab_ist_biegestab(obj)) xs = Math.hypot(x2 - x1, z2 - z1) / 2.0       // Fachwerkstab: die Stelle ist ohne Bedeutung
                    group.add(draw_versetzung(tr, last, xs, x1, z1, co, si, ebene, anzahl === 1, element_selected))
                }
                else if (typ === 5) {      // Stabvorverformung


                    let w0a = (obj.elast[j] as TCAD_Stabvorverformung).w0a
                    let w0m = (obj.elast[j] as TCAD_Stabvorverformung).w0m
                    let w0e = (obj.elast[j] as TCAD_Stabvorverformung).w0e

                    pL = slmax / 20.
                    pR = slmax / 20.

                    pMax = Math.max(0.0, pL, pR)
                    pMin = Math.min(0.0, pL, pR)

                    a += Math.abs(pMin)

                    x[0] = x1 + si * a; z[0] = z1 - co * a;
                    x[1] = x2 + si * a; z[1] = z2 - co * a;
                    x[2] = x[1] + si * pR; z[2] = z[1] - co * pR;
                    x[3] = x[0] + si * pL; z[3] = z[0] - co * pL;

                    (obj.elast[j] as TCAD_Streckenlast).set_drawLast_xz(x, z)   // Koordinaten merken für Picken

                    const vertices = [];
                    for (let i = 0; i < 4; i++) {
                        xtr[i] = tr.xPix(x[i])
                        ztr[i] = tr.zPix(z[i])
                        vertices.push(new Two.Anchor(xtr[i], ztr[i]));
                    }

                    let flaeche = new Two.Path(vertices);
                    if (obj.elast[j].multiSelected) flaeche.fill = multiselect_color;
                    else flaeche.fill = color_load;
                    flaeche.opacity = opacity;
                    if (element_selected) {
                        flaeche.stroke = select_color;
                        flaeche.linewidth = 3;
                    }
                    group.add(flaeche)

                    xpix = (xtr[0] + xtr[1] + xtr[2] + xtr[3]) / 4.
                    zpix = (ztr[0] + ztr[1] + ztr[2] + ztr[3]) / 4.
                    // höchstens eine Nachkommastelle; Trenner „;“, weil das Komma Dezimalzeichen sein kann
                    const f1 = (v: number) => myFormat(v, 0, 1)
                    let str = 'w0 a;m;e ' + f1(w0a) + '; ' + f1(w0m) + '; ' + f1(w0e) + ' mm';
                    if (max_Lastfall > 1) str = iLastfall + '|' + str

                    let txt = new Two.Text(str, xpix, zpix, style_txt_knotenlast)
                    txt.alignment = 'center'
                    txt.baseline = 'middle'
                    txt.rotation = obj.alpha
                    group.add(txt)

                    dp = pMax // - pMin
                    a = a + dp + a_spalt
                }
            }
        }
    }
    return group;
}
