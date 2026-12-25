// Rayleigh-Dämpfung C = αM + βK anschaulich (V3.17.0, nach dem Tabellenblatt „Rayleigh-Dämpfung“): α und β aus den
// Dämpfungsgraden bei zwei Frequenzen und Diagramm des Dämpfungsgrads über der Frequenz. Kennt keine Ergebnisse.
import { msg } from '@lit/localize';
import { myFormat } from './utility';
import { achsteilung } from './zv_karte';

//------------------------------------------------------------------------------------------------
export function rayleigh_aus_frequenzen(f1: number, f2: number, xi1: number, xi2: number): { alpha: number, beta: number } {
    //--------------------------------------------------------------------------------------------
    // Frequenzen in Hz, Dämpfungsgrade in %; ξ = α/(2ω) + βω/2 bei beiden Frequenzen erfüllt
    const w1 = 2.0 * Math.PI * f1;
    const w2 = 2.0 * Math.PI * f2;
    const beta = 2.0 * (xi2 * w2 - xi1 * w1) / 100.0 / (w2 * w2 - w1 * w1);
    const alpha = 2.0 * w1 * w2 * (xi1 * w2 - xi2 * w1) / 100.0 / (w2 * w2 - w1 * w1);
    return { alpha: alpha, beta: beta };
}

//------------------------------------------------------------------------------------------------
export function rayleigh_xi(alpha: number, beta: number, f: number): number {
    //--------------------------------------------------------------------------------------------
    // Dämpfungsgrad in % bei der Frequenz f in Hz
    const w = 2.0 * Math.PI * f;
    return (alpha / (2.0 * w) + beta * w / 2.0) * 100.0;
}

export interface TRayleighDiagramm {
    alpha: number;
    beta: number;
    f1: number;                          // Stützstellen
    f2: number;
    fmin: number;                        // dargestellter Bereich in Hz
    fmax: number;
    eigen: number[];                     // Eigenfrequenzen in Hz, leer = noch nicht gerechnet
}

//------------------------------------------------------------------------------------------------
export function rayleigh_diagramm(d: TRayleighDiagramm, B: number, H: number): string {
    //--------------------------------------------------------------------------------------------
    // SVG: ξ(f) mit den Anteilen aus αM und βK, Stützstellen und Eigenfrequenzen
    const x0 = 46;
    const x1 = B - 12;
    const y0 = 28;                       // oben
    const y1 = H - 42;                   // unten
    const xi = (f: number) => rayleigh_xi(d.alpha, d.beta, f);
    const sichtbar = (f: number) => f > 0.0 && f >= d.fmin && f <= d.fmax;

    // Höhe: ξ wächst für f -> 0 über alle Grenzen, deshalb zählen nur Stützstellen, Eigenfrequenzen und das rechte Ende
    let xi_max = xi(d.fmax);
    for (const f of [d.f1, d.f2, ...d.eigen]) {
        if (sichtbar(f)) xi_max = Math.max(xi_max, xi(f));
    }
    if (!(xi_max > 0.0)) xi_max = 1.0;
    const achse_y = achsteilung(0.0, 1.25 * xi_max, 6);
    const achse_x = achsteilung(d.fmin, d.fmax, Math.max(4, Math.round(B / 70)), false);
    const X = (f: number) => x0 + (f - d.fmin) / (d.fmax - d.fmin) * (x1 - x0);
    const Y = (w: number) => y1 - w / achse_y.hi * (y1 - y0);

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" style="max-width:100%;height:auto;background:white" font-family="sans-serif" font-size="12" fill="#222">`;
    svg += `<clipPath id="rayleigh_bereich"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" /></clipPath>`;

    for (const w of achse_y.werte) {
        const y = Y(w).toFixed(1);
        svg += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#ddd" />`;
        svg += `<text x="${x0 - 5}" y="${(Y(w) + 4).toFixed(1)}" text-anchor="end">${achse_y.text(w)}</text>`;
    }
    for (const f of achse_x.werte) {
        const x = X(f).toFixed(1);
        svg += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="#ddd" />`;
        svg += `<text x="${x}" y="${y1 + 16}" text-anchor="middle">${achse_x.text(f)}</text>`;
    }
    svg += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="#888" />`;
    svg += `<text x="${(x0 + x1) / 2}" y="${H - 8}" text-anchor="middle">${msg('Frequenz f [Hz]')}</text>`;
    svg += `<text x="6" y="16">ξ [%]</text>`;

    // Kurven, am linken Rand dichter, weil ξ dort steil ansteigt
    const linie = (wert: (f: number) => number, stil: string) => {
        const punkte: string[] = [];
        const n = 300;
        for (let i = 0; i <= n; i++) {
            const anteil = (i / n) * (i / n);
            const f = d.fmin + anteil * (d.fmax - d.fmin);
            if (!(f > 0.0)) continue;
            const w = Math.min(wert(f), 10.0 * achse_y.hi);
            punkte.push(X(f).toFixed(2) + ',' + Y(w).toFixed(2));
        }
        svg += `<polyline points="${punkte.join(' ')}" fill="none" clip-path="url(#rayleigh_bereich)" ${stil} />`;
    };
    linie((f) => rayleigh_xi(d.alpha, 0.0, f), 'stroke="#2a7a2a" stroke-width="1.2" stroke-dasharray="5 3"');
    linie((f) => rayleigh_xi(0.0, d.beta, f), 'stroke="#b06000" stroke-width="1.2" stroke-dasharray="2 3"');
    linie(xi, 'stroke="#1f4fa0" stroke-width="2.2"');

    // Eigenfrequenzen: senkrechte Linie, Punkt auf der Kurve und Nummer
    let x_text = -100.0;
    d.eigen.forEach((f, i) => {
        if (!sichtbar(f)) return;
        const x = X(f);
        const y = Y(xi(f));
        svg += `<line x1="${x.toFixed(1)}" y1="${y1}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#d02020" stroke-dasharray="3 3" />`;
        svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#d02020"><title>${i + 1}: f = ${myFormat(f, 2, 3)} Hz, ξ = ${myFormat(xi(f), 2, 2)} %</title></circle>`;
        if (x - x_text > 14.0) {             // dicht liegende Nummern weglassen
            svg += `<text x="${x.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" fill="#d02020">${i + 1}</text>`;
            x_text = x;
        }
    });
    // Stützstellen f1, f2
    for (const f of [d.f1, d.f2]) {
        if (!sichtbar(f)) continue;
        svg += `<rect x="${(X(f) - 5).toFixed(1)}" y="${(Y(xi(f)) - 5).toFixed(1)}" width="10" height="10" fill="none" stroke="#1f4fa0" stroke-width="1.8" />`;
    }

    // Legende
    const eintraege: [string, string][] = [['ξ', 'stroke="#1f4fa0" stroke-width="2.2"'], ['α/(2ω)', 'stroke="#2a7a2a" stroke-width="1.2" stroke-dasharray="5 3"'],
        ['βω/2', 'stroke="#b06000" stroke-width="1.2" stroke-dasharray="2 3"']];
    let x = x0 + 14;
    for (const [text, stil] of eintraege) {
        svg += `<line x1="${x}" y1="12" x2="${x + 22}" y2="12" ${stil} /><text x="${x + 27}" y="16">${text}</text>`;
        x += 45 + 7 * text.length;
    }
    svg += `</svg>`;
    return svg;
}
