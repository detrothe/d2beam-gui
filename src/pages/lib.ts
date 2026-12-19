import { get_fangweite_cursor } from "./cad_zustand"

const X = 0, Y = 1, Z = 2

export function BubbleSort(arr: number[]) {

    let temp: number
    let i: number, j: number

    let len = arr.length
    //console.log("BubbleSort, len", len)
    for (i = 0; i < len - 1; i++) {
        for (j = i + 1; j < len; j++) {
            if (arr[i] > arr[j]) {
                temp = arr[i]
                arr[i] = arr[j]
                arr[j] = temp
            }
        }
    }
    //console.log("sortiert",arr)
}


/*
    Abstand eines Punktes Q von einer Geraden, die durch die Punkte p1 und p1 definiert ist. 3D Version
*/
//-------------------------------------------------------------------------------------------------------
export function abstandPunktGerade(p1: number[], p2: number[], pQ: number[])
//-------------------------------------------------------------------------------------------------------
{
    let a = Array(3), b = Array(3), c = Array(3);
    let aBetrag, cBetrag;

    let abstand = -1.0

    a[X] = p2[X] - p1[X];
    a[Y] = p2[Y] - p1[Y];
    a[Z] = p2[Z] - p1[Z];

    aBetrag = Math.sqrt(a[X] * a[X] + a[Y] * a[Y] + a[Z] * a[Z]);

    if (aBetrag < 1.e-12) return abstand;         // Geradenpunkte sind zu nahe beieinander

    b[X] = pQ[X] - p1[X];
    b[Y] = pQ[Y] - p1[Y];
    b[Z] = pQ[Z] - p1[Z];

    crossProd(a, b, c);

    cBetrag = Math.sqrt(c[X] * c[X] + c[Y] * c[Y] + c[Z] * c[Z]);

    return abstand = cBetrag / aBetrag;

}
/*
    Abstand eines Punktes Q von einer Geraden, die durch die Punkte p1 und p1 definiert ist. 2D Version, Vektor
*/
//-------------------------------------------------------------------------------------------------------
export function abstandPunktGerade_2D_v(p1: number[], p2: number[], pQ: number[])
//-------------------------------------------------------------------------------------------------------
{
    let a = Array(2), b = Array(2);
    let aBetrag, cBetrag;

    let abstand = -1.0

    a[X] = p2[X] - p1[X];  // dx
    a[Y] = p2[Y] - p1[Y];  // dy
    // a[Z] = p2[Z] - p1[Z];

    aBetrag = Math.sqrt(a[X] * a[X] + a[Y] * a[Y]);

    if (aBetrag < 1.e-12) return abstand;         // Geradenpunkte sind zu nahe beieinander

    b[X] = pQ[X] - p1[X];
    b[Y] = pQ[Y] - p1[Y];
    // b[Z] = pQ[Z] - p1[Z];

    // crossProd(a, b, c);
    let cZ = a[X] * b[Y] - a[Y] * b[X];

    cBetrag = Math.sqrt(cZ * cZ);

    return abstand = cBetrag / aBetrag;

}
/*
    Abstand eines Punktes Q von einer Geraden, die durch die Punkte p1 und p1 definiert ist. 2D Version
*/
//-------------------------------------------------------------------------------------------------------
export function abstandPunktGerade_2D(p1x: number, p1y: number, p2x: number, p2y: number, pQx: number, pQy: number)
//-------------------------------------------------------------------------------------------------------
{
    let ax: number, ay: number, bx: number, by: number;
    let aBetrag: number, cBetrag: number;

    let abstand = -1.0

    ax = p2x - p1x;   // dx
    ay = p2y - p1y;   // dy

    let det = ax * ax + ay * ay

    aBetrag = Math.sqrt(det);

    if (aBetrag < 1.e-12) return abstand;         // Geradenpunkte sind zu nahe beieinander

    bx = pQx - p1x;
    by = pQy - p1y;

    let eta = (ax * bx + ay * by) / det
    //console.log("eta", eta)
    if (eta < 0.0 || eta > 1.0) return abstand;

    let lambda = (-ay * bx + ax * by) / det
    //console.log("abstandPunktGerade_2D lambda", lambda)

    // cross product

    cBetrag = Math.abs(ax * by - ay * bx);

    return abstand = cBetrag / aBetrag;

}

//-------------------------------------------------------------------------------------------------------
export function crossProd(a: number[], b: number[], c: number[]): void
//-------------------------------------------------------------------------------------------------------
{
    //      c = a x b

    c[X] = a[Y] * b[Z] - a[Z] * b[Y];
    c[Y] = a[Z] * b[X] - a[X] * b[Z];
    c[Z] = a[X] * b[Y] - a[Y] * b[X];

}

/*
    Inside Area. 2D Version
*/
//-------------------------------------------------------------------------------------------------------
export function test_point_inside_area_2D(x: number[], y: number[], pQx: number, pQy: number): boolean
//-------------------------------------------------------------------------------------------------------
{
    //console.log("in test_point_inside_area_2D")
    let dx: number, dy: number, bx: number, by: number;

    //let inside = true
    let outside = false
    let len = x.length
    if (len === 4) {
        let area = testArea4(x, y);
        if (area === 0) {
            let abstand = abstandPunktGerade_2D(x[0], y[0], x[1], y[1], pQx, pQy);
            console.log("abstand", abstand, get_fangweite_cursor())
            if (abstand > -1.0) {
                if (abstand < get_fangweite_cursor()) return true;
            }
        }
    }
    let nKanten = 0;   // Anzahl gültiger (nicht entarteter) Kanten
    for (let i = 0; i < len; i++) {

        if (i < len - 1) {
            dx = x[i + 1] - x[i];
            dy = y[i + 1] - y[i];
        } else {
            dx = x[0] - x[i];
            dy = y[0] - y[i];
        }

        let det = dx * dx + dy * dy
        if (isNaN(det)) continue;

        if (Math.abs(det) < 1.e-12) continue;
        nKanten++;

        bx = pQx - x[i];
        by = pQy - y[i];

        // let eta = (dx * bx + dy * by) / det
        // //console.log("eta", eta)
        // if (eta < 0.0 || eta > 1.0) {
        //     outside = true
        //     continue;
        // }
        let lambda = (-dy * bx + dx * by) / det
        //console.log("lambda", lambda, det)

        if (lambda > 0.0) outside = true

    }
    // Ohne mindestens 3 gültige Kanten gibt es keine Fläche (z.B. alle Punkte (0,0), weil die Last
    // nie gezeichnet wurde) -> nicht "innen", sonst würde jeder Klick als Treffer zählen
    if (nKanten < 3) return false;

    console.log("not outside", !outside)
    return !outside;

}

/*
    Inside Area. 2D Version
*/
//-------------------------------------------------------------------------------------------------------
export function tausche_0_1_und_2_3(x: number[], z: number[]): void
//-------------------------------------------------------------------------------------------------------
{
    let mem = 0
    mem = x[0]; x[0] = x[1]; x[1] = mem;
    mem = z[0]; z[0] = z[1]; z[1] = mem;

    mem = x[2]; x[2] = x[3]; x[3] = mem;
    mem = z[2]; z[2] = z[3]; z[3] = mem;

}
/*
    überprüfe, ob Fläche eines Vierecks positiv ist
*/
//-------------------------------------------------------------------------------------------
export function testArea4(x: number[], y: number[])
//-------------------------------------------------------------------------------------------
{
    let a;

    a = (x[0] * y[1] - y[0] * x[1]) + (x[1] * y[2] - y[1] * x[2]) + (x[2] * y[3] - y[2] * x[3]) + (x[3] * y[0] - y[3] * x[0]);
    console.log("area4", a)
    return a;
}