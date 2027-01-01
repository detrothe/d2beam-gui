// Relaxation des Spannstahls nach EN 1992-1-1, 3.3.2, mit dem Verfahren der äquivalenten Zeit (Anhang D)
//
// Spannungsverlust bei konstanter Dehnung nach t Stunden, μ = σ_p / f_pk, ρ_1000 in % (Gl. 3.28 bis 3.30):
//   Klasse 1 (normale Relaxation, Draht und Litze)    Δσ_pr / σ_p = 5,39 ρ_1000 e^(6,7 μ) (t/1000)^(0,75 (1 − μ)) · 10⁻⁵
//   Klasse 2 (niedrige Relaxation, Draht und Litze)   Δσ_pr / σ_p = 0,66 ρ_1000 e^(9,1 μ) (t/1000)^(0,75 (1 − μ)) · 10⁻⁵
//   Klasse 3 (warmgewalzte und vergütete Stäbe)       Δσ_pr / σ_p = 1,98 ρ_1000 e^(8 μ)   (t/1000)^(0,75 (1 − μ)) · 10⁻⁵
// Endwert bei t = 500 000 h (rund 57 Jahre).
//
// Sinkt σ_p durch Kriechen und Schwinden, relaxiert der Stahl weniger. Anhang D: Zur Summe der bisherigen Verluste gehört
// bei der Spannung des Zeitschritts eine äquivalente Zeit t_e, von dort geht es um Δt weiter. Als Spannung gilt die ohne
// die Relaxationsverluste, also σ_p0 mit dem Anteil aus der Dehnung des Betons.
// Reine Rechnung ohne DOM.

export type TRelaxKlasse = 1 | 2 | 3;

export interface TRelaxation {
    klasse: TRelaxKlasse;
    rho1000: number;                 // Verlust in % nach 1000 h bei 20 °C und 0,7 f_p
}

// Werte der EN 1992-1-1, 3.3.2(6)
export const RHO_1000: Record<TRelaxKlasse, number> = { 1: 8.0, 2: 2.5, 3: 4.0 };

const BEIWERTE: Record<TRelaxKlasse, { c: number; k: number }> = {
    1: { c: 5.39, k: 6.7 },
    2: { c: 0.66, k: 9.1 },
    3: { c: 1.98, k: 8.0 },
};

export const T_ENDE = 500000.0;      // h
const MU_MAX = 0.95;                 // darüber versagt die Formel (Exponent der Zeit geht gegen null)

//------------------------------------------------------------------------------------------------
export function relaxation_aus_datei(d: any): TRelaxation | undefined {
    //--------------------------------------------------------------------------------------------
    if (!d || typeof d !== 'object') return undefined;
    const klasse = Number(d.klasse);
    const rho = Number(d.rho1000);
    if (klasse !== 1 && klasse !== 2 && klasse !== 3) return undefined;
    if (!(rho >= 0.0)) return undefined;
    return { klasse: klasse, rho1000: rho };
}

//------------------------------------------------------------------------------------------------
// Verlust nach dem nächsten Zeitschritt [wie sigma]: sigma = Spannung ohne Relaxationsverluste, fpk in derselben Einheit,
// bisher = Summe der bisherigen Verluste, dt_tage = Dauer des Schritts (darf unendlich sein)
export function relaxation_schritt(r: TRelaxation, fpk: number, sigma: number, bisher: number, dt_tage: number): number {
    //--------------------------------------------------------------------------------------------
    if (!(sigma > 0.0) || !(fpk > 0.0) || !(r.rho1000 > 0.0) || !(dt_tage > 0.0)) return bisher;
    const mu = Math.min(sigma / fpk, MU_MAX);
    const beiwert = BEIWERTE[r.klasse];
    const nach_1000h = beiwert.c * r.rho1000 * Math.exp(beiwert.k * mu) * 1.0e-5 * sigma;
    const exponent = 0.75 * (1.0 - mu);
    let t_e = 0.0;
    if (bisher > 0.0) t_e = 1000.0 * (bisher / nach_1000h) ** (1.0 / exponent);
    const t = Math.min(t_e + 24.0 * dt_tage, T_ENDE);
    const verlust = nach_1000h * (t / 1000.0) ** exponent;
    return Math.max(bisher, verlust);          // ein Verlust geht nicht zurück
}
