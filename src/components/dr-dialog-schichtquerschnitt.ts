// Dialog Schichtenquerschnitt (Entwurf schichtenstab_entwurf.md, Abschnitte „Schichtenquerschnitt“, „Materialwerte“)
// Aufruf: const q = await el.oeffnen(vorhanden | null)  → geänderter Querschnitt oder null (Abbruch)
//
// Polygon in einer dr-tabelle (Zeilen einfügen/löschen mit Undo/Redo), Generator für Rechteck und Plattenbalken.

import { LitElement, PropertyValues, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized, str } from '@lit/localize';
import {
   ALPHA_T_BETON, TSchichtQuerschnitt, TPolygonZeile, TVorlage, VORLAGE_STANDARD, brutto_werte, polygon_bei, polygon_pruefen, schicht_fck, schicht_pruefen, vorlage_ende, vorlage_pruefen, vorlage_zeilen,
} from '../pages/schichtquerschnitt';
import { aktive_norm, type TBetonKlasse } from '../pages/normen';
import { EIGENE_WERTE } from '../pages/schichtquerschnitt';
import { LAMBDA_SR, EPS_E_AST } from '../pages/schicht_material';
import { draw_querschnitt, grafik_zeilen } from '../pages/querschnitt_grafik';
import { haken_css, schmal_css } from '../styles/dialog-css';
import { TBeton, beton_aktiv, h0_zeilen, type Zementklasse } from '../pages/kriechen_ec2';
import { bau_modus } from '../pages/kombination_nl';

function schichtquerschnitt_standard(name: string): TSchichtQuerschnitt {
   const n = aktive_norm(), k = n.beton.find((k) => k.name === n.beton_default)!;
   return { name, zeilen: vorlage_zeilen(VORLAGE_STANDARD), Ecm: k.Ecm, wichte: 25, klasse: k.name, norm: n.id, beton_nl: { ...k }, offset: null, dz_max: 2 };
}

//------------------------------------------------------------------------------------------------
// Ansicht eines veränderlichen Querschnitts: Schichtgrenzen als Geraden vom Anfang zum Ende
function ansicht_svg(A: TPolygonZeile[], E: TPolygonZeile[], B: number, H: number,
   linien: { zs: [number, number]; achse: [number, number] } | null = null) {
   // linien: Schwerachse (gestrichelt) und Bezugsachse (rot) als Geraden von a nach e
   if (A.length < 2 || A.length !== E.length) return html``;
   const z0 = Math.min(A[0].z, E[0].z), z1 = Math.max(A[A.length - 1].z, E[E.length - 1].z);
   const f = (H - 24) / Math.max(1e-9, z1 - z0);
   const y = (z: number) => 12 + (z - z0) * f, xa = 20, xe = B - 20;
   const n = A.length - 1;
   return html`<svg class="skizze" width=${B} height=${H}>
      ${svg`<polygon points=${`${xa},${y(A[0].z)} ${xe},${y(E[0].z)} ${xe},${y(E[n].z)} ${xa},${y(A[n].z)}`} fill="#ddd" stroke="#333" />
      ${A.map((a, i) => svg`<line x1=${xa} x2=${xe} y1=${y(a.z)} y2=${y(E[i].z)} stroke="#888" stroke-width="0.6" />`)}
      ${linien ? svg`<line x1=${xa - 12} x2=${xe + 12} y1=${y(linien.zs[0]) - (y(linien.zs[1]) - y(linien.zs[0])) * 12 / (xe - xa)}
            y2=${y(linien.zs[1]) + (y(linien.zs[1]) - y(linien.zs[0])) * 12 / (xe - xa)} stroke="#333" stroke-dasharray="4 3" />
         <line x1=${xa - 12} x2=${xe + 12} y1=${y(linien.achse[0]) - (y(linien.achse[1]) - y(linien.achse[0])) * 12 / (xe - xa)}
            y2=${y(linien.achse[1]) + (y(linien.achse[1]) - y(linien.achse[0])) * 12 / (xe - xa)} stroke="#c0392b" />` : ''}
      <text x=${xa} y=${H - 2} font-size="0.7rem" fill="#1a5276">a</text>
      <text x=${xe} y=${H - 2} font-size="0.7rem" text-anchor="end" fill="#1a5276">e</text>`}
   </svg>`;
}

@localized()
@customElement('dr-dialog-schichtquerschnitt')
export class drDialogSchichtQuerschnitt extends LitElement {
   @state() q: TSchichtQuerschnitt = schichtquerschnitt_standard('S 1');
   @state() vorlage: TVorlage = { ...VORLAGE_STANDARD };
   @state() generator_offen = false;
   private fertig: ((q: TSchichtQuerschnitt | null) => void) | null = null;

   // wie die anderen Dialoge (z. B. Stab-Eigenschaften): Größen in rem, gerundete Ecken, Farben aus den Variablen
   static styles = [css`
      h2, p { color: inherit; }
      input, label { font-size: 1rem; }
      input { width: 5rem; padding: 0.2rem; border-radius: 4px; border: 1px solid #888; }
      input.name { width: 10rem; }
      input.klein { width: 3.5rem; }
      input[type='number']::-webkit-inner-spin-button,
      input[type='number']::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      input[type='number'] { -moz-appearance: textfield; }

      button, select { font-size: 1rem; border-radius: 4px; border-width: 1px; padding: 0.4rem; }
      @media (prefers-color-scheme: dark) {
         button, select, input { border-color: #43434a; color: #b6b6be; background-color: #1a1a1e; }
      }
      @media (prefers-color-scheme: light) {
         button, select { border-color: #303030; color: #444; }
      }

      dialog:not([open]) { display: none; }
      dialog[open] {
         width: 40rem; max-width: 95vw; max-height: 90vh; overflow-y: auto;
         background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
         border: thin solid #e7c157; border-radius: 0.375rem; font-size: 1rem;
      }
      dialog::backdrop { background: hsl(201 50% 40% / 0.5); }

      /* Kästen wie die Tabellen, Farben einstellbar im Tab ꔷꔷꔷ */
      .kasten {
         background-color: var(--table_bg, light-dark(var(--table-bgcolor-light), var(--table-bgcolor-dark)));
         color: var(--table_fg, black);
         border-radius: 0.375rem; padding: 0.5rem 0.75rem; margin: 0.5rem 0;
      }
      .kasten td { padding: 0.125rem 0.25rem; }
      table.werte { margin: 0.5rem 0; border-collapse: collapse; }
      table.werte td { padding: 0.15rem 0.3rem 0.15rem 0; }
      .skizze { border-radius: 0.375rem; background: #fff; }
      .grafik { width: 22rem; border-radius: 0.375rem; background: #fff; padding: 4px; color: black; }
      .grafik.klein { width: 20rem; }
      .zeile { display: flex; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; font-weight: normal; }
      .titel { font-weight: bold; margin: 0 0 0.5rem 0; }
      sl-button.uebernehmen { margin-top: 0.75rem; }   /* Abstand zur Grafik darüber */
      @media (max-width: 600px) {
         .grafik { max-width: 100%; box-sizing: border-box; }
      }
      details.kriechen > summary { cursor: pointer; }
      details.kriechen table { width: 100%; }
      details.kriechen td { padding: 0.2rem 0.25rem; }
      details.kriechen select { padding: 0.2rem; min-width: 5rem; }
   `, haken_css, schmal_css];

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_sq_tabelle'); }

   //----------------------------------------------------------------------------------------------
   @state() name_fehler = '';
   private name_pruefen: (name: string) => boolean = () => true;

   oeffnen(vorhanden: TSchichtQuerschnitt | null, name_neu = 'S 1', name_pruefen: (name: string) => boolean = () => true): Promise<TSchichtQuerschnitt | null> {
      this.name_pruefen = name_pruefen;
      this.name_fehler = '';
      this.q = vorhanden ? structuredClone(vorhanden) : schichtquerschnitt_standard(name_neu);
      this.offset_fehler = false;
      this.kriechen_offen = beton_aktiv(this.q.beton);
      this.generator_offen = !vorhanden;     // neuer Querschnitt: gleich mit dem Generator beginnen
      this.tabelle_schreiben(this.q.zeilen, this.q.veraenderlich ? (this.q.zeilen_e ?? this.q.zeilen) : null, false);
      this.tabelle?.clear_undo?.();
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok) this.tabelle_lesen();
      if (ok && schicht_pruefen(this.q) !== '') return;
      if (ok && !this.name_pruefen(this.q.name)) { this.name_fehler = msg('Name leer oder schon vergeben'); return; }
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      if (ok && !beton_aktiv(this.q.beton)) this.setze({ beton: undefined });      // weder Kriechen noch Schwinden
      this.fertig?.(ok ? structuredClone(this.q) : null);
      this.fertig = null;
   }

   //----------------------------------------------------------------------------------------------
   private tabelle_schreiben(zeilen: TPolygonZeile[], zeilen_e: TPolygonZeile[] | null, mit_undo: boolean) {
      // Spalten b_a, z̄_a, b_e, z̄_e; Ende nur bei veränderlichem Querschnitt sichtbar
      // mit_undo: bisherigen Inhalt in den Rückgängig-Speicher der Tabelle (Generator übernehmen)
      const t = this.tabelle;
      if (!t) return;
      const alt: string[][] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) alt.push([1, 2, 3, 4].map((j) => t.get_wert(i, j)));
      t.setAttribute('nzeilen', String(zeilen.length));   // andere Zeilenzahl löscht den Rückgängig-Speicher
      const e = zeilen_e ?? zeilen;
      zeilen.forEach((z, i) => { t.set_wert(i + 1, 1, z.b); t.set_wert(i + 1, 2, z.z); t.set_wert(i + 1, 3, e[i]?.b ?? z.b); t.set_wert(i + 1, 4, e[i]?.z ?? z.z); });
      this.spalten_ende(!!zeilen_e);
      if (mit_undo) {   // erst danach eintragen
         t.undoStack.push(alt);
         t.redoStack = [];
      }
      t.update_undo_bar?.();
      this.q = { ...this.q, zeilen: zeilen.map((z) => ({ ...z })), veraenderlich: !!zeilen_e, zeilen_e: zeilen_e ? zeilen_e.map((z) => ({ ...z })) : undefined };
   }

   private spalten_ende(zeigen: boolean) {
      const t = this.tabelle;
      for (const j of [3, 4]) zeigen ? t.show_column(j) : t.hide_column(j);
   }

   private veraenderlich_umschalten(an: boolean) {
      // einschalten: Ende = Anfang; ausschalten: Ende verwerfen
      this.tabelle_lesen();
      this.tabelle_schreiben(this.q.zeilen, an ? this.q.zeilen.map((z) => ({ ...z })) : null, false);
   }

   private tabelle_lesen() {
      // leere Zellen werden NaN und von polygon_pruefen gemeldet
      const t = this.tabelle;
      if (!t) return;
      const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '.')));
      const zeilen: TPolygonZeile[] = [], zeilen_e: TPolygonZeile[] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) {
         zeilen.push({ b: zahl(t.get_wert(i, 1)), z: zahl(t.get_wert(i, 2)) });
         zeilen_e.push({ b: zahl(t.get_wert(i, 3)), z: zahl(t.get_wert(i, 4)) });
      }
      this.q = { ...this.q, zeilen, zeilen_e: this.q.veraenderlich ? zeilen_e : undefined };
   }

   private setze(feld: Partial<TSchichtQuerschnitt>) { this.q = { ...this.q, ...feld }; }

   // Offset: nur ein wirklich leeres Feld heißt „ideelle Schwerachse“, 0 ist eine gültige Eingabe (Oberkante)
   @state() private offset_fehler = false;
   private offset_setzen(feld: HTMLInputElement) {
      // bei einer unvollständigen Zahl („1e“) ist value leer, das ist kein leeres Feld
      if (feld.validity.badInput) { this.offset_fehler = true; return; }
      const t = feld.value.trim();
      if (t === '') { this.offset_fehler = false; this.setze({ offset: null }); return; }
      const v = Number(t.replace(/,/g, '.'));
      this.offset_fehler = !isFinite(v);
      if (!this.offset_fehler) this.setze({ offset: v });
   }
   private zahl(ev: Event): number { return Number((ev.target as HTMLInputElement).value.replace(/,/g, '.').trim()); }
   private setze_vorlage(feld: Partial<TVorlage>) { this.vorlage = { ...this.vorlage, ...feld }; }

   //----------------------------------------------------------------------------------------------
   private generator() {
      const v = this.vorlage, t = v.art === 't';
      const fehler = vorlage_pruefen(v);
      const vr = !!this.q.veraenderlich;
      const fehler_e = vr ? vorlage_pruefen(vorlage_ende(v)) : '';
      const eingabe = (key: keyof TVorlage, klein: boolean) => html`<input class=${klein ? 'klein' : ''} type="number" step="any" .value=${String(v[key])}
            @input=${(e: Event) => this.setze_vorlage({ [key]: this.zahl(e) } as Partial<TVorlage>)} />`;
      // key_e: Wert am Stabende (nur bei veränderlichem Querschnitt eine zweite Spalte)
      const feld = (name: string, key: keyof TVorlage, einheit: string, klein = false, key_e?: keyof TVorlage) => html`<tr>
         <td>${name}</td>
         <td>${eingabe(key, klein)}</td>
         ${vr ? html`<td>${key_e ? eingabe(key_e, klein) : ''}</td>` : ''}
         <td>${einheit}</td></tr>`;
      const Z = fehler === '' ? vorlage_zeilen(v) : [];
      const Z_e = vr && fehler === '' && fehler_e === '' ? vorlage_zeilen(vorlage_ende(v)) : [];
      return html`<div class="kasten">
         <p class="titel">${msg('Querschnitt erzeugen')}</p>
         <p>
            <select @change=${(e: Event) => this.setze_vorlage({ art: (e.target as HTMLSelectElement).value as 'rechteck' | 't' })}>
               <option value="rechteck" ?selected=${!t}>${msg('Rechteck / Trapez')}</option>
               <option value="t" ?selected=${t}>${msg('Plattenbalken (T)')}</option>
            </select>
         </p>
         <div class="zeile">
            <table>
               ${vr ? html`<tr><td></td><td>${msg('Anfang')}</td><td>${msg('Ende')}</td><td></td></tr>` : ''}
               ${t ? html`
                  ${feld('b_f', 'bf', 'cm', false, 'bf_e')}
                  ${feld('h_f', 'hf', 'cm')}
                  ${feld(msg('Teilungen Platte'), 'nf', '', true)}` : ''}
               ${feld(t ? msg('b_w oben') : msg('b oben'), 'b_o', 'cm', false, 'b_o_e')}
               ${feld(t ? msg('b_w unten') : msg('b unten'), 'b_u', 'cm', false, 'b_u_e')}
               ${feld(msg('h gesamt'), 'h', 'cm', false, 'h_e')}
               ${feld(t ? msg('Teilungen Steg') : msg('Teilungen'), 'n', '', true)}
            </table>
            ${fehler === '' ? html`<div id="id_gen_grafik" class="grafik"></div>` : html`<p class="fehler">${fehler}</p>`}
            ${vr ? (Z_e.length ? ansicht_svg(Z, Z_e, 240, 140) : html`<p class="fehler">${fehler_e}</p>`) : ''}
         </div>
         <sl-button class="uebernehmen" ?disabled=${fehler !== '' || fehler_e !== ''}
            @click=${() => {
               this.tabelle_schreiben(vorlage_zeilen(this.vorlage), vr ? vorlage_zeilen(vorlage_ende(this.vorlage)) : null, true);
               this.generator_offen = false;     // zuklappen, „Querschnitt erzeugen“ öffnet wieder
            }}>
            ${msg('in die Tabelle übernehmen')}</sl-button>
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   private beton_auswahl() {
      // Klassen der gewählten Norm; eine gespeicherte Klasse aus einer anderen Norm bleibt als eigener Eintrag sichtbar
      const norm = aktive_norm();
      const eigen = this.q.klasse === EIGENE_WERTE;
      const fremd = this.q.klasse !== '' && !eigen && !norm.beton.some((k) => k.name === this.q.klasse);
      const nl = this.q.beton_nl;
      // eigene Werte (Versuche nachrechnen): ein geänderter Wert macht aus der Klasse „eigene Werte“
      const eigen_setzen = (feld: Partial<TBetonKlasse>, Ecm = this.q.Ecm) => {
         const basis = this.q.beton_nl ?? norm.beton.find((k) => k.name === norm.beton_default)!;
         this.setze({ klasse: EIGENE_WERTE, norm: undefined, Ecm, beton_nl: { ...basis, Ecm, ...feld, name: EIGENE_WERTE } });
      };
      const wert = (key: 'fcm' | 'fctm' | 'eps_c1' | 'eps_cu1', min_null = false) => html`<input type="number" step="any" style="width:5em"
         .value=${String(+nl![key].toPrecision(6))}
         @change=${(e: Event) => { const v = this.zahl(e); if (v > 0 || (min_null && v === 0)) eigen_setzen({ [key]: v }); else this.requestUpdate(); }} />`;
      return html`<div class="kasten">
         <p class="titel">${msg('Beton')} <span class="hinweis">(${norm.name})</span></p>
         <p>${msg('Festigkeitsklasse')}:
            <select @change=${(e: Event) => {
               const k = norm.beton.find((k) => k.name === (e.target as HTMLSelectElement).value);
               const v = (e.target as HTMLSelectElement).value;
               if (k) this.setze({ klasse: k.name, norm: norm.id, Ecm: k.Ecm, beton_nl: { ...k } });
               else if (v === EIGENE_WERTE) eigen_setzen({});
               else if (v === '') this.setze({ klasse: '', beton_nl: null });
            }}>
               <option value="" ?selected=${this.q.klasse === ''}>${msg('frei (linear)')}</option>
               <option value=${EIGENE_WERTE} ?selected=${eigen}>${msg('eigene Werte')}</option>
               ${fremd ? html`<option value=${this.q.klasse} selected>${this.q.klasse} (${this.q.norm ?? ''})</option>` : ''}
               ${norm.beton.map((k) => html`<option value=${k.name} ?selected=${this.q.klasse === k.name}>${k.name}</option>`)}
            </select>
            E<sub>cm</sub>: <input type="number" step="any" .value=${String(this.q.Ecm)} @change=${(e: Event) => { const v = this.zahl(e); if (!(v > 0)) { this.requestUpdate(); return; } if (nl) eigen_setzen({}, v); else this.setze({ Ecm: v }); }} /> MN/m²
         </p>
         ${this.q.klasse === '' ? html`<p class="hinweis">${msg('frei: nichtlinear ohne Zugfestigkeit und auf Druck linear. Für Versuche „eigene Werte“ wählen.')}</p>` : ''}
         ${nl ? html`<details ?open=${eigen}><summary class="hinweis">${msg('Werte für die nichtlineare Rechnung')}</summary>
            <p class="hinweis">f<sub>cm</sub> ${wert('fcm')} f<sub>ctm</sub> ${wert('fctm', true)} MN/m²,
               ε<sub>c1</sub> ${wert('eps_c1')} ε<sub>cu1</sub> ${wert('eps_cu1')} ‰</p>
            <p class="hinweis">${eigen ? msg('Eigene Werte, zum Beispiel aus einem Versuch. E_cm oben gehört dazu.')
               : msg('Werte der Klasse; wenn du einen Wert änderst, wird daraus „eigene Werte“.')}
               ${msg('Druck: Parabel nach EC 2, 3.1.5 mit f_cm, ε_c1, E_cm bis ε_cu1; Zug linear bis f_ctm.')}</p>
            <p class="hinweis" title=${msg('Zuggurtmodell: Rissabstand s_r = λ s_r0 mit s_r0 = Ø (1 − ρ)/(4 ρ). λ = 1 größter, 0,5 kleinster möglicher Abstand; Voreinstellung 2/3 für mittlere Werte.')}>
               ${msg('Rissabstand')} λ: <input type="number" step="any" min="0.5" max="1" style="width:5em"
               .value=${String(+(this.q.lambda_sr ?? LAMBDA_SR).toFixed(3))}
               @change=${(e: Event) => { const v = this.zahl(e); this.setze({ lambda_sr: v >= 0.5 && v <= 1 ? v : undefined }); }} />
               (0,5 … 1)</p>
            <p class="hinweis" title=${msg('Hat keine Lage des Stabes ein Ø (kein Zuggurt), fällt der Beton nach dem Reißen nicht schlagartig aus, sondern entfestigt: σ = a/ε² + b ε + c mit σ(ε_cr) = f_ctm, Anfangssteigung −E_cm und σ(ε_e) = 0.')}>
               ${msg('Abfallender Ast ohne Ø bis')} ε<sub>e</sub>: <input type="number" step="any" min="0" style="width:5em"
               .value=${String(this.q.eps_e ?? EPS_E_AST)}
               @change=${(e: Event) => { const v = this.zahl(e); this.setze({ eps_e: v > 0 ? v : undefined }); }} />
               ‰ (${msg('ε_e ≤ ε_cr: kein Ast')})</p>
            <p class="hinweis">${msg('Der abfallende Ast ist nur ein Ersatz für die Zugversteifung: Mit 1 ‰ passt die Durchbiegung im Gebrauchszustand etwa zum Zuggurtmodell, kurz über dem Rissmoment ist der Querschnitt aber zu steif. Genauer rechnest du, wenn du in den Lagen den Ø angibst (Zuggurtmodell).')}</p></details>` : ''}
      </div>`;
   }

   //----------------------------------------------------------------------------------------------
   // Kriechen und Schwinden (EC 2, Anhang B), Werte wie im Rechteckdialog; f_ck kommt aus der Festigkeitsklasse
   @state() private kriechen_offen = false;

   private setze_beton(feld: Partial<TBeton>) {
      this.setze({ beton: Object.assign(new TBeton(), this.q.beton ?? {}, feld) });
   }

   private kriechen_eingabe() {
      if (bau_modus !== 2) return '';              // nur bei Bauzuständen mit Kriechen und Schwinden (Tab Haupt)
      const b = this.q.beton ?? new TBeton();
      const fck_klasse = schicht_fck(this.q);
      let h0_text = '';
      if (schicht_pruefen(this.q) === '') {
         const h0 = h0_zeilen(polygon_bei(this.q, 0.5));
         h0_text = '(' + msg('aus A und Umfang') + ': ' + h0.toFixed(1) + ' mm)';
      }
      // Zahlenfeld, unbrauchbare Eingaben werden verworfen
      const feld = (id: string, key: 'fck' | 'RH' | 'h0' | 'alter_einbau' | 'ts', min: number, max: number) => html`<input id=${id} type="number" step="any"
         .value=${String(b[key])} @change=${(e: Event) => {
            const text = (e.target as HTMLInputElement).value.trim();
            const v = this.zahl(e);
            if (text !== '' && v >= min && v <= max) this.setze_beton({ [key]: v });
            else (e.target as HTMLInputElement).value = String(b[key]);
         }} />`;
      const haken = (id: string, key: 'kriechen' | 'schwinden' | 'schwinden_vor_einbau' | 'e_t' | 'nichtlinear', text: string) => html`<sl-checkbox id=${id} .checked=${b[key]}
         @sl-change=${(e: Event) => this.setze_beton({ [key]: (e.target as HTMLInputElement).checked })}>${text}</sl-checkbox>`;
      let fck_zeile = html`<td>f<sub>ck</sub></td><td>${feld('id_sq_fck', 'fck', 1, 200)} N/mm²</td>`;
      if (fck_klasse !== null) fck_zeile = html`<td>f<sub>ck</sub></td><td>${fck_klasse} N/mm² (${this.q.klasse})</td>`;
      return html`<details class="kasten kriechen" id="id_sq_kriechen" ?open=${this.kriechen_offen}
            @toggle=${(e: Event) => (this.kriechen_offen = (e.target as HTMLDetailsElement).open)}>
         <summary>${msg('Kriechen und Schwinden (EC 2, Anhang B)')}</summary>
         <table>
            <tr><td>${haken('id_sq_kr', 'kriechen', msg('Kriechen'))}</td><td>${haken('id_sq_cs', 'schwinden', msg('Schwinden'))}</td></tr>
            <tr>${fck_zeile}</tr>
            <tr><td>${msg('Zementklasse')}</td>
               <td><select id="id_sq_zement" @change=${(e: Event) => this.setze_beton({ zement: (e.target as HTMLSelectElement).value as Zementklasse })}>
                  ${['S', 'N', 'R'].map((k) => html`<option value=${k} ?selected=${b.zement === k}>${k}</option>`)}
               </select></td></tr>
            <tr><td>${msg('relative Luftfeuchte RH')}</td><td>${feld('id_sq_rh', 'RH', 0, 100)} %</td></tr>
            <tr><td>${msg('wirksame Dicke h0 = 2A/u')}</td><td>${feld('id_sq_h0', 'h0', 0, 1e6)} mm ${h0_text}</td></tr>
            <tr><td>${msg('Betonalter beim Einbau')}</td><td>${feld('id_sq_alter', 'alter_einbau', 0.5, 1e6)} ${msg('Tage')}</td></tr>
            <tr><td>${msg('Ende der Nachbehandlung ts')}</td><td>${feld('id_sq_ts', 'ts', 0, 1e6)} ${msg('Tage')}</td></tr>
            <tr><td colspan="2">${haken('id_sq_vor', 'schwinden_vor_einbau', msg('Schwinden vor dem Einbau beim Einbau ansetzen'))}</td></tr>
            <tr><td colspan="2">${haken('id_sq_et', 'e_t', msg('E-Modul und Festigkeit abhängig vom Betonalter (EC 2, 3.1.2)'))}</td></tr>
            <tr><td colspan="2">${haken('id_sq_nl', 'nichtlinear', msg('Nichtlinear kriechen, wenn σ_c > 0,45 f_ck(t₀) (EC 2, Gl. (3.7))'))}</td></tr>
         </table>
         <p class="hinweis">${msg('Wirkt nur bei Kombinationen mit einer Dauer. Mit einem Spannglied geht es im Verbund und ohne Bauphasen, die Relaxation des Spannstahls stellst du im Spannstahlsatz ein. Der Beton kriecht und schwindet, der Stahl nicht, deshalb lagert sich die Last auf den Stahl um. Mit linearen Materialeigenschaften bleibt der Beton ungerissen, mit nichtlinearen kann er reißen, auch erst später durch das Schwinden; gerissener Beton kriecht nicht. Die Festigkeit im Betonalter zählt nur mit nichtlinearen Materialeigenschaften. E_cm oben gilt mit 28 Tagen. h0 = 0: d2beam berechnet 2A/u aus dem Querschnitt, der ganze Umfang trocknet dabei aus.')}</p>
      </details>`;
   }

   //----------------------------------------------------------------------------------------------
   updated(_p: PropertyValues) {
      // Grafiken nach jedem Rendern neu zeichnen (two.js, nicht von Lit verwaltet)
      const gen = this.shadowRoot?.getElementById('id_gen_grafik');
      if (gen && vorlage_pruefen(this.vorlage) === '') draw_querschnitt(gen, grafik_zeilen(vorlage_zeilen(this.vorlage), undefined, this.vorlage));
      const sq = this.shadowRoot?.getElementById('id_sq_grafik');
      if (sq && polygon_pruefen(this.q.zeilen) === '') {
         const zs = brutto_werte(this.q.zeilen).zs;
         draw_querschnitt(sq, grafik_zeilen(this.q.zeilen, this.q.offset === null ? zs : this.q.offset, null));
      }
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const fehler = schicht_pruefen(this.q);
      const vr = !!this.q.veraenderlich;
      const w = fehler === '' ? brutto_werte(this.q.zeilen) : null;
      const w_e = fehler === '' && vr ? brutto_werte(this.q.zeilen_e!) : null;
      const r = (v: number, n = 1) => v.toFixed(n);
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Schichtenquerschnitt')}</h2>
         <p>${msg('Name')}: <input class="name" maxlength="50" .value=${this.q.name} @input=${(e: Event) => { this.setze({ name: (e.target as HTMLInputElement).value }); this.name_fehler = ''; }} />
            <span class="fehler">${this.name_fehler}</span></p>

         <p><sl-checkbox ?checked=${vr} @sl-change=${(e: Event) => this.veraenderlich_umschalten((e.target as HTMLInputElement).checked)}
            title=${msg('Querschnitt am Stabanfang und Stabende mit gleicher Zeilenzahl, dazwischen wird jede Zeile linear interpoliert (z. B. Voute)')}>
            ${msg('über die Stablänge veränderlich')}</sl-checkbox></p>
         <p><sl-button @click=${() => (this.generator_offen = !this.generator_offen)}>
            ${this.generator_offen ? '▾' : '▸'} ${msg('Querschnitt erzeugen')}</sl-button></p>
         ${this.generator_offen ? this.generator() : ''}

         <div class="zeile">
            <div class="tabelle_rollt"><dr-tabelle id="id_sq_tabelle" nzeilen="2" nspalten="4"
               columns='["No", "b<sub>a</sub> [cm]", "z̄<sub>a</sub> [cm]", "b<sub>e</sub> [cm]", "z̄<sub>e</sub> [cm]"]'
               typs='["-", "number", "number", "number", "number"]' colwidth='["3","5","5","5","5"]'
               allow_delete_row allow_insert_row
               @rows-changed=${() => this.tabelle_lesen()} @input=${() => this.tabelle_lesen()}
               @zelle-geaendert=${() => this.tabelle_lesen()}></dr-tabelle></div>
            ${w && !w_e ? html`<div id="id_sq_grafik" class="grafik klein"></div>` : ''}
            ${w && w_e ? ansicht_svg(this.q.zeilen, this.q.zeilen_e!, 320, 180, {
               zs: [w.zs, w_e.zs], achse: this.q.offset === null ? [w.zs, w_e.zs] : [this.q.offset, this.q.offset] }) : ''}
         </div>
         <p class="fehler">${fehler}</p>
         <p class="hinweis">${msg('Zeilen von oben nach unten, z̄ ab Oberkante. Zwischen zwei Zeilen ändert sich die Breite linear, ein Sprung sind zwei Zeilen mit gleichem z̄. Die Zeilen sind zugleich die Schichtgrenzen.')}</p>

         ${this.beton_auswahl()}
         ${this.kriechen_eingabe()}
         <table class="werte">
            <tr><td>${msg('Wichte')}:</td>
               <td><input type="number" step="any" .value=${String(this.q.wichte)} @change=${(e: Event) => this.setze({ wichte: this.zahl(e) })} /></td>
               <td>kN/m³</td><td></td></tr>
            <tr><td>α<sub>T</sub>:</td>
               <td><input type="number" step="any" .value=${String(+((this.q.alpha_T ?? ALPHA_T_BETON) * 1e6).toPrecision(6))}
                  @change=${(e: Event) => this.setze({ alpha_T: this.zahl(e) * 1e-6 })} /></td>
               <td>10⁻⁶/K</td><td class="hinweis">${msg('Wärmedehnzahl Beton')}</td></tr>
            <tr title=${msg('Abstand der Bezugsachse (Systemlinie) von der Oberkante. Leer: ideelle Schwerachse, aus Beton und durchgehender Bewehrung berechnet.')}>
               <td>Offset:</td>
               <td><input type="number" step="any" placeholder=${msg('leer')} .value=${this.q.offset === null ? '' : String(this.q.offset)}
                  @change=${(e: Event) => this.offset_setzen(e.target as HTMLInputElement)} /></td>
               <td>cm</td>
               <td class=${this.offset_fehler ? 'fehler' : 'hinweis'}>${this.offset_fehler
                  ? msg('keine Zahl')
                  : this.q.offset === null ? msg('leer: Bezugsachse = ideelle Schwerachse')
                  : msg(str`Bezugsachse fest ${String(this.q.offset).replace('.', ',')} cm unter der Oberkante`)}</td></tr>
         </table>
         ${w ? html`<p>${msg('Brutto')}${vr ? ' (' + msg('Anfang') + ')' : ''}: h = ${r(w.h)} cm, A = ${r(w.A)} cm², z<sub>s</sub> = ${r(w.zs, 2)} cm, I = ${r(w.I, 0)} cm⁴,
            ${this.q.zeilen.length - 1} ${msg('Schichten')}</p>` : ''}
         ${w_e ? html`<p>${msg('Brutto')} (${msg('Ende')}): h = ${r(w_e.h)} cm, A = ${r(w_e.A)} cm², z<sub>s</sub> = ${r(w_e.zs, 2)} cm, I = ${r(w_e.I, 0)} cm⁴</p>` : ''}
         ${vr ? html`<p class="hinweis">${msg('Anfang und Ende beziehen sich auf die Stabrichtung; ist ein Stab andersherum gezeichnet, im Dialog Stab-Eigenschaften „Querschnitt umgekehrt“ wählen. Bei leerem Offset ist die Bezugsachse die Gerade durch die Schwerpunkte an Anfang und Ende, bei waagerechter Oberseite ist ein fester Offset meist natürlicher.')}</p>` : ''}

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== '' || this.offset_fehler}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
