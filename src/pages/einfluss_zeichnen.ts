// Einflusslinie im Tab Ergebnisse (und im PDF): Ordinaten senkrecht zum Stab, positiv auf der Seite der gestrichelten Faser,
// blau positiv, rot negativ. Dazu ein Symbol für die gesuchte Größe und die wandernde Last 1.
import Two from 'two.js'
import type { CTrans } from './trans'
import { get_cad_node_X, get_cad_node_Z } from './cad_node'
import { draw_gelenksymbol } from './cad_draw_pfeile'
import { opacity } from './cad_zustand'
import { einfluss_stellen, eta_text } from './einfluss_ausgabe'
import { einfluss_auswertungen, einfluss_bereiche, einfluss_lasten, q_faktor } from './einfluss_lasten'
import { einfluss_ergebnisse, einfluss_liste, einfluss_staebe, type TEinflusslinie, type TEinflussPunkt, type TEinflussStabErgebnis, type TEinflussStabPlan, type TLastrichtung } from './einflusslinien'
import { myFormat } from './utility'

const FARBE_POSITIV = '#00AEFF'
const FARBE_NEGATIV = '#FF0000'
const FARBE_GROESSE = '#7a00a8'
const FARBE_LAST = '#ba0000'
const FARBE_GLEICHLAST = '#f6c9c9'
const FARBE_WANDERLAST = '#0b4d0b'
const FARBE_MECHANISMUS = '#d00000'

const style_txt = {
    family: "'d2beam-phi', system-ui, sans-serif",
    size: 14,
    fill: 'black',
    weight: 'normal'
}

export interface TEinflussWert { x: number, z: number, wert: string }     // Bildpunkt und Text für den Cursor

//--------------------------------------------------------------------------------------------------------
function pfeil(two: any, x0: number, z0: number, x1: number, z1: number, farbe: string) {
    //----------------------------------------------------------------------------------------------------
    // Pfeil von 0 nach 1 (Bildpunkte)
    const sl = Math.hypot(x1 - x0, z1 - z0)
    const ex = (x1 - x0) / sl
    const ez = (z1 - z0) / sl
    const b = 11
    const h = 5
    const line = two.makeLine(x0, z0, x1 - ex * b, z1 - ez * b)
    line.stroke = farbe
    line.linewidth = 3
    const spitze = two.makePath([new Two.Anchor(x1, z1), new Two.Anchor(x1 - ex * b - ez * h, z1 - ez * b + ex * h),
        new Two.Anchor(x1 - ex * b + ez * h, z1 - ez * b - ex * h)])
    spitze.fill = farbe
    spitze.stroke = farbe
    spitze.linewidth = 1
}

//--------------------------------------------------------------------------------------------------------
function bogenpfeil(two: any, xm: number, zm: number, radius: number, von: number, bis: number, farbe: string) {
    //----------------------------------------------------------------------------------------------------
    // Kreisbogen vom Winkel „von“ nach „bis“ mit Pfeilspitze am Ende (Bildpunkte, Winkel im Uhrzeigersinn ab der x-Achse)
    const n = 16
    const punkte: any[] = []
    for (let i = 0; i <= n; i++) {
        const w = von + (bis - von) * i / n
        punkte.push(new Two.Anchor(xm + radius * Math.cos(w), zm + radius * Math.sin(w)))
    }
    const bogen = two.makePath(punkte)
    bogen.closed = false
    bogen.noFill()
    bogen.stroke = farbe
    bogen.linewidth = 3
    const drehsinn = Math.sign(bis - von)
    const xe = xm + radius * Math.cos(bis)
    const ze = zm + radius * Math.sin(bis)
    const tx = -Math.sin(bis) * drehsinn
    const tz = Math.cos(bis) * drehsinn
    pfeil(two, xe, ze, xe + tx * 12, ze + tz * 12, farbe)
}

//--------------------------------------------------------------------------------------------------------
export function symbol_groesse(two: any, tr: CTrans, linie: TEinflusslinie) {
    //----------------------------------------------------------------------------------------------------
    // positive Richtung der gesuchten Größe: Schnittgröße an beiden Schnittufern, Auflagergröße als Kraft auf das System
    if (linie.am_lager) {
        const xk = tr.xPix(get_cad_node_X(linie.obj.index1))
        const zk = tr.zPix(get_cad_node_Z(linie.obj.index1))
        const phi = linie.obj.node.phi * Math.PI / 180.0
        if (linie.richtung === 2) {
            bogenpfeil(two, xk, zk, 30, -0.9 * Math.PI, -0.15 * Math.PI, FARBE_GROESSE)
            return
        }
        // Richtungen x' und z' des Lagers; die Kraft wirkt gegen die positive Achse
        let ex = Math.cos(phi)
        let ez = -Math.sin(phi)
        if (linie.richtung === 1) {
            ex = Math.sin(phi)
            ez = Math.cos(phi)
        }
        pfeil(two, xk + ex * 85, zk + ez * 85, xk + ex * 35, zk + ez * 35, FARBE_GROESSE)
        return
    }

    const plan = einfluss_staebe.find((s) => s.obj === linie.obj)
    if (!plan) return
    let x = linie.x
    if (!plan.biegestab && !linie.verformung) x = plan.L_el / 2.0
    const [xm, zm] = stabpunkt(tr, plan, x)
    const co = plan.co
    const si = plan.si
    if (linie.verformung) {
        symbol_verformung(two, linie, xm, zm, si)
        return
    }
    // Bildpunkt von der Schnittstelle aus: längs und quer (zur gestrichelten Faser) zum Stab
    const px = (laengs: number, quer: number) => xm + co * laengs - si * quer
    const pz = (laengs: number, quer: number) => zm + si * laengs + co * quer

    const schnitt = two.makeLine(px(0, -14), pz(0, -14), px(0, 14), pz(0, 14))
    schnitt.stroke = FARBE_GROESSE
    schnitt.linewidth = 2
    if (linie.richtung === 0) {
        pfeil(two, px(4, -9), pz(4, -9), px(38, -9), pz(38, -9), FARBE_GROESSE)          // am linken Ufer
        pfeil(two, px(-4, -9), pz(-4, -9), px(-38, -9), pz(-38, -9), FARBE_GROESSE)      // am rechten Ufer
    } else if (linie.richtung === 1) {
        pfeil(two, px(-9, -20), pz(-9, -20), px(-9, 20), pz(-9, 20), FARBE_GROESSE)
        pfeil(two, px(9, 20), pz(9, 20), px(9, -20), pz(9, -20), FARBE_GROESSE)
    } else {
        // positives Moment zieht an der gestrichelten Faser: Bögen beiderseits des Schnitts, Spitzen zur Gegenseite
        const alpha = Math.atan2(si, co)
        bogenpfeil(two, px(-6, 0), pz(-6, 0), 22, alpha + 0.65 * Math.PI, alpha + 1.3 * Math.PI, FARBE_GROESSE)
        bogenpfeil(two, px(6, 0), pz(6, 0), 22, alpha + 0.35 * Math.PI, alpha - 0.3 * Math.PI, FARBE_GROESSE)
    }
}

//--------------------------------------------------------------------------------------------------------
function symbol_verformung(two: any, linie: TEinflusslinie, x: number, z: number, si: number) {
    //----------------------------------------------------------------------------------------------------
    // positive Richtung der gesuchten Verformung: u nach rechts, w nach unten, φ gegen den Uhrzeigersinn
    const punkt = two.makeCircle(x, z, 4, 16)
    punkt.fill = FARBE_GROESSE
    punkt.noStroke()
    if (linie.groesse === 'u') {
        let versatz = 0
        if (Math.abs(si) < 0.5) versatz = -12                // sonst läge der Pfeil auf dem Stab
        pfeil(two, x + 6, z + versatz, x + 44, z + versatz, FARBE_GROESSE)
    } else if (linie.groesse === 'w') {
        let versatz = 0
        if (Math.abs(si) > 0.87) versatz = 12
        pfeil(two, x + versatz, z + 6, x + versatz, z + 44, FARBE_GROESSE)
    } else {
        bogenpfeil(two, x, z, 24, -0.1 * Math.PI, -0.85 * Math.PI, FARBE_GROESSE)
    }
}

//--------------------------------------------------------------------------------------------------------
function stabpunkt(tr: CTrans, plan: TEinflussStabPlan, x: number): [number, number] {
    //----------------------------------------------------------------------------------------------------
    // Bildpunkt auf der Stabachse, x ab Beginn des elastischen Teils
    const s = plan.aL + x
    return [tr.xPix(plan.x1 + plan.co * s), tr.zPix(plan.z1 + plan.si * s)]
}

//--------------------------------------------------------------------------------------------------------
function flaeche_zeichnen(two: any, ecken: [number, number][], positiv: boolean) {
    //----------------------------------------------------------------------------------------------------
    if (ecken.length < 3) return
    const pfad = two.makePath(ecken.map((e) => new Two.Anchor(e[0], e[1])))
    if (positiv) pfad.fill = FARBE_POSITIV
    else pfad.fill = FARBE_NEGATIV
    pfad.opacity = opacity
}

//--------------------------------------------------------------------------------------------------------
function flaechen(two: any, punkte: TEinflussPunkt[], art: TLastrichtung, achse: (x: number) => [number, number], ordinate: (x: number, eta: number) => [number, number]) {
    //----------------------------------------------------------------------------------------------------
    // Flächen zwischen Stabachse und Einflusslinie, an jedem Vorzeichenwechsel getrennt
    let ecken: [number, number][] = [achse(punkte[0].x)]
    let vorzeichen = 0
    for (let i = 0; i < punkte.length; i++) {
        const eta = punkte[i][art]
        const v = Math.sign(eta)
        if (v !== 0 && vorzeichen !== 0 && v !== vorzeichen) {
            const vorher = punkte[i - 1]
            const x0 = vorher.x + (punkte[i].x - vorher.x) * vorher[art] / (vorher[art] - eta)
            ecken.push(achse(x0))
            flaeche_zeichnen(two, ecken, vorzeichen > 0)
            ecken = [achse(x0)]
        }
        if (v !== 0) vorzeichen = v
        ecken.push(ordinate(punkte[i].x, eta))
    }
    ecken.push(achse(punkte[punkte.length - 1].x))
    if (vorzeichen !== 0) flaeche_zeichnen(two, ecken, vorzeichen > 0)
}

//--------------------------------------------------------------------------------------------------------
function beschriftungen(ergebnis: TEinflussStabErgebnis, art: TLastrichtung, klein: number): { x: number, wert: number, seite: number }[] {
    //----------------------------------------------------------------------------------------------------
    // Größt- und Kleinstwert des Stabes und beide Werte an einem Sprung, gleiche Werte an derselben Stelle nur einmal.
    // seite: der Text steht links (-1) oder rechts (1) der Stelle, damit er am Stabende im Stab bleibt; 0 = mittig
    const liste: { x: number, wert: number, seite: number }[] = []
    const dazu = (x: number, wert: number, seite = 0) => {
        if (Math.abs(wert) < klein) return
        for (const l of liste) {
            if (Math.abs(l.x - x) < 0.001 && Math.abs(l.wert - wert) < klein) {
                if (seite !== 0) l.seite = seite
                return
            }
        }
        if (seite === 0 && x < 0.05 * ergebnis.stab.L_el) seite = 1
        if (seite === 0 && x > 0.95 * ergebnis.stab.L_el) seite = -1
        liste.push({ x, wert, seite })
    }
    if (ergebnis.max[art].wert > 0.0) dazu(ergebnis.max[art].x, ergebnis.max[art].wert)
    if (ergebnis.min[art].wert < 0.0) dazu(ergebnis.min[art].x, ergebnis.min[art].wert)
    for (let i = 1; i < ergebnis.punkte.length; i++) {
        const a = ergebnis.punkte[i - 1]
        const b = ergebnis.punkte[i]
        if (Math.abs(a.x - b.x) < 1.0e-9 && Math.abs(a[art] - b[art]) > klein) {
            dazu(a.x, a[art], -1)
            dazu(b.x, b[art], 1)
        }
    }
    return liste
}

//--------------------------------------------------------------------------------------------------------
export function einflusslinie_zeichnen(two: any, tr: CTrans, nr: number, art: TLastrichtung, stellung: number, slmax: number, faktor: number, mit_text: boolean): TEinflussWert[] {
    //----------------------------------------------------------------------------------------------------
    // Einflusslinie nr (ab 0); zurück kommen die Punkte für die Werte unter dem Cursor
    const linie = einfluss_liste[nr]
    const staebe = einfluss_ergebnisse[nr]
    const werte: TEinflussWert[] = []
    if (!linie || !staebe) return werte

    let groesster = 0.0
    let last_stab: TEinflussStabPlan | null = null       // die Last 1 steht an der Stelle der größten Ordinate
    let last_x = 0.0
    for (const s of staebe) {
        for (const e of [s.max[art], s.min[art]]) {
            if (Math.abs(e.wert) > groesster + 1.0e-9) {
                groesster = Math.abs(e.wert)
                last_stab = s.stab
                last_x = e.x
            }
        }
    }
    let massstab = 0.0
    if (groesster > 1.0e-6) massstab = 0.1 * slmax / groesster * faktor
    let einheit = ''
    if (linie.einheit !== '') einheit = ' ' + linie.einheit
    const stellen = einfluss_stellen(nr)

    for (const s of staebe) {
        const plan = s.stab
        const achse = (x: number) => stabpunkt(tr, plan, x)
        const ordinate = (x: number, eta: number): [number, number] => {
            const sl = plan.aL + x
            return [tr.xPix(plan.x1 + plan.co * sl - plan.si * eta * massstab), tr.zPix(plan.z1 + plan.si * sl + plan.co * eta * massstab)]
        }
        // gerade Stücke (Fachwerkstab, starres Ende) unterteilen, damit der Cursor überall einen Wert findet
        const punkte: TEinflussPunkt[] = [s.punkte[0]]
        for (let i = 1; i < s.punkte.length; i++) {
            const a = s.punkte[i - 1]
            const b = s.punkte[i]
            const stufen = Math.max(1, Math.round((b.x - a.x) / (0.05 * plan.L_el)))
            if (!plan.biegestab) {
                for (let k = 1; k < stufen; k++) {
                    const t = k / stufen
                    punkte.push({
                        x: a.x + t * (b.x - a.x),
                        vertikal: a.vertikal + t * (b.vertikal - a.vertikal),
                        horizontal: a.horizontal + t * (b.horizontal - a.horizontal),
                        senkrecht: a.senkrecht + t * (b.senkrecht - a.senkrecht),
                    })
                }
            }
            punkte.push(b)
        }

        flaechen(two, punkte, art, achse, ordinate)

        for (const p of punkte) {
            const [x, z] = ordinate(p.x, p[art])
            werte.push({ x, z, wert: 'η = ' + eta_text(p[art], stellen) + einheit + ', x = ' + myFormat(p.x, 2, 3) + ' m' })
        }
    }

    if (stellung !== 0) laststellung_zeichnen(two, tr, nr, art, stellung)      // zuerst, der Streifen läge sonst über dem Symbol
    symbol_groesse(two, tr, linie)

    if (stellung === 0 && last_stab !== null) {
        let [xl, zl] = stabpunkt(tr, last_stab, last_x)
        let ex = 0.0
        let ez = 1.0
        if (art === 'horizontal') {
            ex = 1.0
            ez = 0.0
            if (Math.abs(last_stab.si) < 0.5) {         // sonst läge der Pfeil auf dem Stab
                xl += 24
                zl -= 16
            }
        }
        if (art === 'senkrecht') {
            ex = -last_stab.si
            ez = last_stab.co
        }
        pfeil(two, xl - ex * 62, zl - ez * 62, xl - ex * 24, zl - ez * 24, FARBE_LAST)
        const txt = two.makeText('1', xl - ex * 72, zl - ez * 72, { ...style_txt, fill: FARBE_LAST, weight: 'bold' })
        txt.alignment = 'center'
        txt.baseline = 'middle'
    }

    if (mit_text) {
        for (const s of staebe) {
            const plan = s.stab
            for (const p of beschriftungen(s, art, Math.max(0.5 * Math.pow(10.0, -stellen), 0.001 * groesster))) {
                const sl = plan.aL + p.x
                const eta = p.wert
                const x = tr.xPix(plan.x1 + plan.co * sl - plan.si * eta * massstab)
                const z = tr.zPix(plan.z1 + plan.si * sl + plan.co * eta * massstab)
                // Text außerhalb der Fläche
                const v = Math.sign(eta)
                const txt = two.makeText(eta_text(eta, stellen) + einheit, x - plan.si * v * 8, z + plan.co * v * 11, style_txt)
                txt.baseline = 'middle'
                txt.alignment = 'center'
                if (Math.abs(plan.si) < 0.7) {
                    const rechts = p.seite * Math.sign(plan.co)
                    if (rechts > 0) txt.alignment = 'left'
                    if (rechts < 0) txt.alignment = 'right'
                    txt.position.x += 4 * rechts
                } else if (-plan.si * v > 0.0) {
                    txt.alignment = 'left'
                } else {
                    txt.alignment = 'right'
                }
            }
        }
        stabnummern(two, tr)
    }
    return werte
}

//--------------------------------------------------------------------------------------------------------
function laststellung_zeichnen(two: any, tr: CTrans, nr: number, art: TLastrichtung, stellung: number) {
    //----------------------------------------------------------------------------------------------------
    // Gleichlast (Streifen neben dem Stab) und Lastzug (Pfeile) in der Stellung für max (1) bzw. min (-1)
    if (einfluss_lasten.q > 0.0) {
        for (const s of einfluss_ergebnisse[nr]) {
            if (q_faktor(s.stab, art) === 0.0) continue
            const nx = s.stab.si                            // gegenüber der gestrichelten Faser
            const nz = -s.stab.co
            for (const bereich of einfluss_bereiche(s, art)) {
                if (bereich.flaeche * stellung <= 0.0) continue
                const [x1, z1] = stabpunkt(tr, s.stab, bereich.a)
                const [x2, z2] = stabpunkt(tr, s.stab, bereich.b)
                const streifen = two.makePath([new Two.Anchor(x1 + nx * 6, z1 + nz * 6), new Two.Anchor(x2 + nx * 6, z2 + nz * 6),
                    new Two.Anchor(x2 + nx * 18, z2 + nz * 18), new Two.Anchor(x1 + nx * 18, z1 + nz * 18)])
                streifen.fill = FARBE_GLEICHLAST
                streifen.stroke = FARBE_LAST
                streifen.linewidth = 1
                if (Math.hypot(x2 - x1, z2 - z1) > 24) two.makeText('q', (x1 + x2) / 2 + nx * 12, (z1 + z2) / 2 + nz * 12, { ...style_txt, fill: FARBE_LAST })
            }
        }
    }

    let zug = einfluss_auswertungen[nr][art].zug_max
    if (stellung < 0) zug = einfluss_auswertungen[nr][art].zug_min
    if (zug === null) return
    let xt = -1000.0                                         // letzter Text, bei engem Abstand bleiben die nächsten weg
    let zt = -1000.0
    for (const achse of zug.achsen) {
        if (achse.stab === null) continue
        let [x, z] = stabpunkt(tr, achse.stab, achse.x)
        let ex = 0.0
        let ez = 1.0
        if (art === 'horizontal') {
            ex = 1.0
            ez = 0.0
            if (Math.abs(achse.stab.si) < 0.5) z -= 28        // sonst läge der Pfeil auf dem Stab
        }
        if (art === 'senkrecht') {
            ex = -achse.stab.si
            ez = achse.stab.co
        }
        pfeil(two, x - ex * 58, z - ez * 58, x, z, FARBE_LAST)
        let xn = x - ex * 68
        let zn = z - ez * 68
        if (Math.abs(ex) > 0.7) {                             // liegender Pfeil: Text darüber
            xn = x - ex * 32
            zn = z - ez * 32 - 11
        }
        const text = myFormat(achse.F, 0, 2)
        if (Math.abs(xn - xt) < 8 * text.length + 6 && Math.abs(zn - zt) < 16) continue
        const txt = two.makeText(text, xn, zn, { ...style_txt, fill: FARBE_LAST, weight: 'bold' })
        txt.alignment = 'center'
        txt.baseline = 'middle'
        xt = xn
        zt = zn
    }
}

//--------------------------------------------------------------------------------------------------------
function stabnummern(two: any, tr: CTrans) {
    //----------------------------------------------------------------------------------------------------
    // Nummern der Stäbe wie in der Tabelle
    for (const plan of einfluss_staebe) {
        const [xm, zm] = stabpunkt(tr, plan, plan.L_el * 0.4)
        const kreis = two.makeCircle(xm, zm, 11, 20)
        kreis.fill = '#ffffff'
        kreis.linewidth = 1
        two.makeText(String(plan.elNo), xm, zm, style_txt)
    }
}

//--------------------------------------------------------------------------------------------------------
function wanderlast(two: any, x: number, z: number, ex: number, ez: number) {
    //----------------------------------------------------------------------------------------------------
    // Kreis mit Pfeil: hier fährt die Last 1 in Richtung e (Bildpunkte)
    const kreis = two.makeCircle(x, z, 12, 24)
    kreis.fill = '#ffffff'
    kreis.stroke = FARBE_WANDERLAST
    kreis.linewidth = 2
    const schaft = two.makeLine(x - ex * 34, z - ez * 34, x, z)
    schaft.stroke = FARBE_WANDERLAST
    schaft.linewidth = 2
    const spitze = two.makePath([new Two.Anchor(x + ex * 8, z + ez * 8), new Two.Anchor(x - ex * 4 - ez * 5, z - ez * 4 + ex * 5),
        new Two.Anchor(x - ex * 4 + ez * 5, z - ez * 4 - ex * 5)])
    spitze.fill = FARBE_WANDERLAST
    spitze.noStroke()
}

//--------------------------------------------------------------------------------------------------------
export function einfluss_mechanismus_zeichnen(two: any, tr: CTrans, nr: number, art: TLastrichtung, mit_text: boolean) {
    //----------------------------------------------------------------------------------------------------
    // Weder Einflusslinie noch Verformungen gewählt: das System mit der wandernden Last in der gewählten Richtung und dem
    // Mechanismus, also dem Gelenk an der Stelle x bzw. der gelösten Bindung am Lager
    const linie = einfluss_liste[nr]
    const staebe = einfluss_ergebnisse[nr]
    if (!linie || !staebe) return

    if (mit_text) stabnummern(two, tr)

    // Schnittstelle in Bildpunkten, mit etwas Abstand vom Stabende
    let xs = 0.0
    let zs = 0.0
    const plan = einfluss_staebe.find((s) => s.obj === linie.obj)
    if (plan) {
        const px_je_m = Math.abs(tr.xPix(1.0) - tr.xPix(0.0))
        const rand = Math.min(12 / px_je_m, plan.L_el / 2.0)
        let x = Math.min(Math.max(linie.x, rand), plan.L_el - rand)
        if (!plan.biegestab) x = plan.L_el / 2.0
        if (linie.verformung) x = linie.x
        const p = stabpunkt(tr, plan, x)
        xs = p[0]
        zs = p[1]
    }

    const knoten: [number, number][] = []               // Fachwerkstäbe: jeder Knoten nur einmal
    for (const s of staebe) {
        const stab = s.stab
        let ex = 0.0
        let ez = 1.0
        if (art === 'horizontal') {
            ex = 1.0
            ez = 0.0
        }
        if (art === 'senkrecht') {
            ex = -stab.si
            ez = stab.co
        }
        if (stab.biegestab) {
            // neben dem Stab, gegenüber der gestrichelten Faser, sonst läge der Pfeil bei gleicher Richtung auf dem Stab
            let [x, z] = stabpunkt(tr, stab, stab.L_el / 2.0)
            if (stab === plan && Math.hypot(x - xs, z - zs) < 32) [x, z] = stabpunkt(tr, stab, stab.L_el * 0.65)
            wanderlast(two, x + stab.si * 15, z - stab.co * 15, ex, ez)
        } else {
            for (const x of [-stab.aL, stab.L_el + stab.aR]) {
                const [xk, zk] = stabpunkt(tr, stab, x)
                if (art !== 'senkrecht' && knoten.some((k) => Math.hypot(k[0] - xk, k[1] - zk) < 2)) continue
                knoten.push([xk, zk])
                wanderlast(two, xk - ex * 16, zk - ez * 16, ex, ez)
            }
        }
    }

    if (linie.verformung) {                              // kein Mechanismus, nur die gesuchte Größe
        symbol_groesse(two, tr, linie)
        return
    }
    if (plan) {
        two.add(draw_gelenksymbol(linie.richtung, xs, zs, plan.co, plan.si, FARBE_MECHANISMUS))
        return
    }

    // Lager: die Bindung in Richtung der gesuchten Größe ist gelöst
    const xk = tr.xPix(get_cad_node_X(linie.obj.index1))
    const zk = tr.zPix(get_cad_node_Z(linie.obj.index1))
    if (linie.richtung === 2) {
        two.add(draw_gelenksymbol(2, xk, zk, 1.0, 0.0, FARBE_MECHANISMUS))
    } else {
        const phi = linie.obj.node.phi * Math.PI / 180.0
        let ex = Math.cos(phi)
        let ez = -Math.sin(phi)
        if (linie.richtung === 1) {
            ex = Math.sin(phi)
            ez = Math.cos(phi)
        }
        const stange = two.makeLine(xk, zk, xk + ex * 66, zk + ez * 66)      // die Bindung als Pendelstab mit Hülse
        stange.stroke = FARBE_MECHANISMUS
        stange.linewidth = 2
        two.add(draw_gelenksymbol(0, xk + ex * 44, zk + ez * 44, ex, ez, FARBE_MECHANISMUS))
    }
}
