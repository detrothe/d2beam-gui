// Pfeile und Rahmen für die CAD-Zeichnung (aus cad_draw_elemente.ts, V3.8.10),
// gemeinsam genutzt von cad_draw_elemente, cad_draw_elementlasten, cad_knotenverformung und cad_bemassung

import Two from 'two.js'
import type { CTrans } from './trans';
import { opacity, select_color } from './cad_zustand';

//--------------------------------------------------------------------------------------------------------
export function draw_arrow(tr: CTrans, x1: number, z1: number, x2: number, z2: number, element_selected: boolean, styles?: any) {
    //----------------------------------------------------------------------------------------------------

    let b = 20, h = 10, linewidth = 2, color = '#000000'
    let a = 0.0, calc_a = true

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.a) {
            a = styles.a / devicePixelRatio;
            calc_a = false
        }
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }

    b = b / devicePixelRatio
    h = h / devicePixelRatio
    //b = slmax / 50.
    //h = slmax / 100.
    //linewidth = slmax / 400.

    linewidth = linewidth / devicePixelRatio

    let dx = x2 - x1, dz = z2 - z1
    let alpha = Math.atan2(dz, dx)

    let sl = Math.sqrt(dx * dx + dz * dz)

    if (calc_a) a = Math.round(tr.xPix(sl)) - Math.round(tr.xPix(0.0)) - b;

    let x0 = Math.round(tr.xPix(x1));
    let z0 = Math.round(tr.zPix(z1));

    //console.log("sl,a", sl, a, b, x0, z0, x1, z1)

    let group = new Two.Group();
    let line = new Two.Line(0, 0, a, 0);
    line.linewidth = linewidth;
    if (element_selected) {
        line.stroke = select_color;
    } else {
        line.stroke = color;
    }
    group.add(line)

    var vertices = [];
    vertices.push(new Two.Vector(a, -h / 2));
    vertices.push(new Two.Vector(a + b, 0));
    vertices.push(new Two.Vector(a, h / 2));
    // @ts-ignore
    let dreieck = new Two.Path(vertices);
    if (element_selected) {
        dreieck.fill = select_color;
        dreieck.stroke = select_color;
    } else {
        dreieck.fill = color;
        dreieck.stroke = color;
    }
    dreieck.linewidth = 1;
    group.add(dreieck)
    group.rotation = alpha
    group.translation.set(x0, z0)

    return group;

}


//--------------------------------------------------------------------------------------------------------
export function draw_moment_arrow(tr: CTrans, x0: number, z0: number, vorzeichen: number, radius: number, element_selected: boolean, styles?: any) {
    //----------------------------------------------------------------------------------------------------
    let b = 20, h = 10
    let x = 0.0, z = 0.0, linewidth = 2, color = '#000000'
    let alpha: number, dalpha: number, teilung = 12

    if (styles) {
        if (styles.linewidth) linewidth = styles.linewidth
        if (styles.b) b = styles.b
        if (styles.h) h = styles.h
        if (styles.color) color = styles.color
    }
    b /= devicePixelRatio
    h /= devicePixelRatio
    linewidth /= devicePixelRatio
    radius /= devicePixelRatio

    radius = tr.World0(radius)

    let group = new Two.Group();

    var vertices = [];

    if (vorzeichen > 0) {

        dalpha = Math.PI / (teilung + 1)
        alpha = 0.0
        for (let i = 0; i < teilung - 2; i++) {
            x = tr.Pix0(-radius * Math.sin(alpha))
            z = tr.Pix0(radius * Math.cos(alpha))
            vertices.push(new Two.Anchor(x, z));
            alpha += dalpha
        }


        let curve = new Two.Path(vertices, false, true)
        if (element_selected) {
            curve.stroke = select_color;
        } else {
            curve.stroke = color;
        }
        curve.linewidth = linewidth;
        curve.fill = "none"
        group.add(curve)

        vertices.length = 0;
        vertices.push(new Two.Vector(0, -h / 2 + tr.Pix0(radius)));
        vertices.push(new Two.Vector(0 + b, tr.Pix0(radius)));
        vertices.push(new Two.Vector(0, h / 2 + tr.Pix0(radius)));
        // @ts-ignore
        let dreieck = new Two.Path(vertices);
        if (element_selected) {
            dreieck.fill = select_color;
            dreieck.stroke = select_color;
        } else {
            dreieck.fill = color;
            dreieck.stroke = color;
        }
        dreieck.linewidth = 1;

        group.add(dreieck)
        group.rotation = Math.PI / 5
        group.translation.set(tr.xPix(x0), tr.zPix(z0))

    } else {

        dalpha = Math.PI / (teilung + 1)
        alpha = 0.0
        for (let i = 0; i < teilung - 2; i++) {
            x = tr.Pix0(-radius * Math.sin(alpha))
            z = tr.Pix0(-radius * Math.cos(alpha))
            vertices.push(new Two.Anchor(x, z));
            alpha += dalpha
        }


        let curve = new Two.Path(vertices, false, true)
        if (element_selected) {
            curve.stroke = select_color;
        } else {
            curve.stroke = color;
        }
        curve.linewidth = linewidth;
        curve.noFill()

        group.add(curve)

        vertices.length = 0;
        vertices.push(new Two.Vector(0, -h / 2 - tr.Pix0(radius)));
        vertices.push(new Two.Vector(0 + b, -tr.Pix0(radius)));
        vertices.push(new Two.Vector(0, h / 2 - tr.Pix0(radius)));
        // @ts-ignore
        let dreieck = new Two.Path(vertices);
        if (element_selected) {
            dreieck.fill = select_color;
            dreieck.stroke = select_color;
        } else {
            dreieck.fill = color;
            dreieck.stroke = color;
        }
        dreieck.linewidth = 1;

        group.add(dreieck)
        group.rotation = -Math.PI / 5
        group.translation.set(tr.xPix(x0), tr.zPix(z0))
    }

    return group;
}


//--------------------------------------------------------------------------------------------------------
export function draw_BoundingClientRect_xz(tr: CTrans, x: number[], z: number[]) {
    //----------------------------------------------------------------------------------------------------

    let group = new Two.Group();

    let xtr = Array(5), ztr = Array(5)

    let vertices = [];
    for (let i = 0; i < 4; i++) {
        xtr[i] = tr.xPix(x[i])
        ztr[i] = tr.zPix(z[i])
        vertices.push(new Two.Anchor(xtr[i], ztr[i]));
    }
    xtr[4] = tr.xPix(x[0])
    ztr[4] = tr.zPix(z[0])
    vertices.push(new Two.Anchor(xtr[4], ztr[4]));

    let flaeche = new Two.Path(vertices);
    flaeche.fill = 'none';
    flaeche.opacity = opacity
    group.add(flaeche)

    return group;
}

//--------------------------------------------------------------------------------------------------------
export function draw_gelenksymbol(art: number, x: number, z: number, co: number, si: number, farbe: string) {
    //----------------------------------------------------------------------------------------------------
    // Mechanismus bei Versetzung und Einflusslinie, Symbole wie bei den Gelenken: 0 = Normalkraft (Hülse),
    // 1 = Querkraft (zwei Parallelen), 2 = Moment (Kreis). Mitte x, z in Bildpunkten, Stabrichtung co, si

    const group = new Two.Group()
    const strich = (l1: number, q1: number, l2: number, q2: number, dicke: number, strichfarbe: string) => {
        const line = new Two.Line(x + co * l1 - si * q1, z + si * l1 + co * q1, x + co * l2 - si * q2, z + si * l2 + co * q2)
        line.linewidth = dicke
        line.stroke = strichfarbe
        group.add(line)
    }
    if (art === 0) {
        strich(-11, 0, 11, 0, 10, '#ffffff')
        strich(-11, 0, 0, 0, 5, farbe)
        strich(11, -7, 11, 7, 3, farbe)
        strich(-11, -7, 12, -7, 4, farbe)
        strich(-11, 7, 12, 7, 4, farbe)
    } else if (art === 1) {
        strich(0, -14, 0, 14, 5, '#ffffff')
        strich(-3, -14, -3, 14, 2, farbe)
        strich(3, -14, 3, 14, 2, farbe)
    } else {
        const kreis = new Two.Circle(x, z, 7, 20)
        kreis.fill = '#ffffff'
        kreis.stroke = farbe
        kreis.linewidth = 2.5
        group.add(kreis)
    }
    return group
}
