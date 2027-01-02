// Dialog Spannglied (Entwurf doku/entwurf/vorspannung_entwurf.md, Stufe P1)
// Aufruf: const g = await el.oeffnen(spannglied, info, name_pruefen) → geändertes Spannglied oder null (Abbruch)
//
// Verlauf als Punkte in einer dr-tabelle: s [m] ab Anfang der Geraden, z̄ [cm], Punktart (Hoch-/Tiefpunkt =
// waagerecht, oder frei), Wendepunkt zum nächsten Punkt als Anteil. Darunter eine Skizze in überhöhtem Maßstab.

import { LitElement, css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';
import { bewehrungssaetze } from '../pages/schichtquerschnitt';
import { kurve_wert, spannglied_kurve, spannglied_pruefen, type TSpannglied, type TSpanngliedPunkt } from '../pages/spannglied';
import { schmal_css } from '../styles/dialog-css';

// Zusatzangaben für die Skizze: Grenzen der Stäbe (Lauflänge s [m]) und Querschnittshöhe [cm] (0 = unbekannt)
interface TSpanngliedInfo { grenzen: number[]; h: number }

@localized()
@customElement('dr-dialog-spannglied')
export class drDialogSpannglied extends LitElement {
   @state() g: TSpannglied | null = null;
   @state() name_fehler = '';
   @state() info: TSpanngliedInfo = { grenzen: [], h: 0 };
   private fertig: ((g: TSpannglied | null) => void) | null = null;
   private name_pruefen: (name: string) => boolean = () => true;

   static styles = [css`
      h2, p { color: inherit; }
      input, label { font-size: 1rem; }
      input { width: 6rem; padding: 0.2rem; border-radius: 4px; border: 1px solid #888; }
      input.name { width: 12rem; }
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
      .fehler { color: #c0392b; }
      .hinweis { font-size: 0.875rem; font-weight: normal; }
      svg { width: 100%; height: auto; background: light-dark(#fafafa, #222); border-radius: 0.375rem; }
   `, schmal_css];

   private get tabelle(): any { return this.shadowRoot?.getElementById('id_sg_tabelle'); }

   firstUpdated() {
      this.tabelle?.set_auswahl(3, [{ wert: 'w', text: msg('Hoch-/Tiefpunkt') }, { wert: 'f', text: msg('frei') }]);
   }

   //----------------------------------------------------------------------------------------------
   oeffnen(g: TSpannglied, info: TSpanngliedInfo, name_pruefen: (name: string) => boolean): Promise<TSpannglied | null> {
      this.g = structuredClone(g);
      this.info = info;
      this.name_pruefen = name_pruefen;
      this.name_fehler = '';
      const t = this.tabelle;
      t.setAttribute('nzeilen', String(this.g.punkte.length));
      const s = (v: number) => String(Math.round(v * 1e4) / 1e4);
      this.g.punkte.forEach((p, i) => {
         t.set_wert(i + 1, 1, s(p.s)); t.set_wert(i + 1, 2, s(p.z)); t.set_wert(i + 1, 3, p.waagerecht ? 'w' : 'f'); t.set_wert(i + 1, 4, s(p.w));
      });
      t.clear_undo?.();
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).showModal();
      return new Promise((r) => (this.fertig = r));
   }

   private schliessen(ok: boolean) {
      if (ok && this.g) {
         this.tabelle_lesen();
         if (this.fehler() !== '') return;
         if (!this.name_pruefen(this.g.name)) { this.name_fehler = msg('Name leer oder schon vergeben'); return; }
      }
      (this.shadowRoot?.getElementById('dialog') as HTMLDialogElement).close();
      this.fertig?.(ok && this.g ? structuredClone(this.g) : null);
      this.fertig = null;
   }

   private fehler(): string {
      if (!this.g) return '';
      if (!bewehrungssaetze.some((b) => b.art === 'spann' && b.name === this.g!.satz)) return msg('Spannstahlsatz wählen (Tab Querschnitte, Bewehrungssatz mit Art Spannstahl)');
      return spannglied_pruefen(this.g);
   }

   //----------------------------------------------------------------------------------------------
   private tabelle_lesen() {
      const t = this.tabelle;
      if (!t || !this.g) return;
      const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '.')));
      const punkte: TSpanngliedPunkt[] = [];
      for (let i = 1; i <= Number(t.nZeilen); i++) {
         const w = zahl(t.get_wert(i, 4));
         punkte.push({ s: zahl(t.get_wert(i, 1)), z: zahl(t.get_wert(i, 2)), waagerecht: t.get_wert(i, 3) !== 'f', w: Number.isFinite(w) ? w : 0.5 });
      }
      this.g = { ...this.g, punkte };
   }

   private zahl_feld(key: 'lpt_a' | 'lpt_e') {
      return html`<input type="number" step="any" min="0" .value=${String(this.g![key])}
         @change=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value.replace(/,/g, '.').trim()); this.g = { ...this.g!, [key]: v >= 0 ? v : 0 }; }} />`;
   }

   // sofortiger Verbund: Übertragungslängen; ohne Verbund: Erklärung
   private verbund_eingabe(g: TSpannglied) {
      if (g.verbund === 'ohne') {
         return html`<p class="hinweis">${msg('Ohne Verbund: Das Spannglied ist nur am ersten und letzten Punkt verankert und liegt dazwischen im Hüllrohr. σ_p0 ist die Spannung nach dem Verankern, sie muss auf allen Stäben des Spannglieds gleich sein. Weitere Lasten ändern die Kraft über die ganze Länge gleich. Das Spannglied zählt nicht zum Querschnitt, die Reibung ist vernachlässigt. Mit nichtlinearen Materialeigenschaften, nach Theorie II. Ordnung, mit Bauphasen und mit Kriechen geht es nur in Schichtenstäben.')}</p>`;
      }
      return html`<p>${msg('Übertragungslänge')} l<sub>pt</sub> ${msg('am Anfang')} ${this.zahl_feld('lpt_a')} m, ${msg('am Ende')} ${this.zahl_feld('lpt_e')} m</p>`;
   }

   //----------------------------------------------------------------------------------------------
   // Skizze: Lauflänge waagerecht, z̄ nach unten überhöht; Querschnittshöhe und Stabgrenzen dünn
   private skizze() {
      const g = this.g!;
      const L = Math.hypot(g.xe - g.xa, g.ze - g.za);
      if (!(L > 0) || spannglied_pruefen(g) !== '') return '';
      const k = spannglied_kurve(g.punkte);
      const B = 600, H = 160, r = 20;
      const h = this.info.h > 0 ? this.info.h : Math.max(...g.punkte.map((p) => p.z), 1);
      const X = (s: number) => r + (B - 2 * r) * s / L;
      const zo = (z: number) => (g.bezug === 'u' ? h - z : z);           // z̄ ab Oberkante
      const Y = (z: number) => r + (H - 2 * r) * z / h;
      const n = 200, sa = g.punkte[0].s, se = g.punkte[g.punkte.length - 1].s;
      const pfad = Array.from({ length: n + 1 }, (_, i) => { const s = sa + (se - sa) * i / n; return `${X(s).toFixed(1)},${Y(zo(kurve_wert(k, s))).toFixed(1)}`; }).join(' ');
      return html`<svg viewBox="0 0 ${B} ${H}">
         ${this.info.h > 0 ? svg`<rect x=${X(0)} y=${Y(0)} width=${X(L) - X(0)} height=${Y(h) - Y(0)} fill="none" stroke="#888" stroke-width="1"/>` : ''}
         ${this.info.grenzen.map((s) => svg`<line x1=${X(s)} x2=${X(s)} y1=${Y(0) - 6} y2=${Y(h) + 6} stroke="#888" stroke-dasharray="3 3"/>`)}
         <polyline points=${pfad} fill="none" stroke="#8e44ad" stroke-width="2.5"/>
         ${g.punkte.map((p) => svg`<circle cx=${X(p.s)} cy=${Y(zo(p.z))} r="4" fill=${p.waagerecht ? '#8e44ad' : 'white'} stroke="#8e44ad"/>`)}
      </svg>`;
   }

   //----------------------------------------------------------------------------------------------
   render() {
      const g = this.g;
      const L = g ? Math.hypot(g.xe - g.xa, g.ze - g.za) : 0;
      const fehler = this.fehler();
      const saetze = bewehrungssaetze.filter((b) => b.art === 'spann');
      return html`<dialog id="dialog" @cancel=${(e: Event) => { e.preventDefault(); this.schliessen(false); }}>
         <h2>${msg('Spannglied')}</h2>
         ${g ? html`
         <p>${msg('Name')}: <input class="name" maxlength="50" .value=${g.name}
            @input=${(e: Event) => { this.g = { ...g, name: (e.target as HTMLInputElement).value }; this.name_fehler = ''; }} />
            <span class="fehler">${this.name_fehler}</span></p>
         <p>${msg('Spannstahlsatz')}: <select @change=${(e: Event) => (this.g = { ...this.g!, satz: (e.target as HTMLSelectElement).value })}>
               <option value="" ?selected=${!saetze.some((b) => b.name === g.satz)}>—</option>
               ${saetze.map((b) => html`<option value=${b.name} ?selected=${b.name === g.satz}>${b.name} (A<sub>p</sub> = ${b.lagen.reduce((t, l) => t + (l.As > 0 ? l.As : 0), 0).toFixed(2)} cm²)</option>`)}
            </select>
            &nbsp; z̄ ${msg('von')} <select @change=${(e: Event) => (this.g = { ...this.g!, bezug: (e.target as HTMLSelectElement).value === 'u' ? 'u' : 'o' })}>
               <option value="o" ?selected=${g.bezug !== 'u'}>${msg('oben')}</option>
               <option value="u" ?selected=${g.bezug === 'u'}>${msg('unten')}</option>
            </select></p>
         <p>${msg('Verbund')}: <select id="id_sg_verbund" @change=${(e: Event) => (this.g = { ...this.g!, verbund: (e.target as HTMLSelectElement).value === 'ohne' ? 'ohne' : 'sofort' })}>
               <option value="sofort" ?selected=${g.verbund !== 'ohne'}>${msg('sofortiger Verbund')}</option>
               <option value="ohne" ?selected=${g.verbund === 'ohne'}>${msg('ohne Verbund')}</option>
            </select></p>
         <p class="hinweis">${msg('Gerade des Spannglieds')}: (${g.xa.toFixed(3)}, ${g.za.toFixed(3)}) → (${g.xe.toFixed(3)}, ${g.ze.toFixed(3)}) m, L = ${L.toFixed(3)} m</p>
         ` : ''}

         <div class="tabelle_rollt"><dr-tabelle id="id_sg_tabelle" nzeilen="3" nspalten="4"
            columns=${JSON.stringify(['No', 's [m]', 'z̄ [cm]', msg('Punkt'), msg('Wendepunkt (Anteil)')])} typs='["-", "number", "number", "auswahl", "number"]'
            colwidth='["3","6","6","10","8"]' allow_delete_row allow_insert_row
            @rows-changed=${() => this.tabelle_lesen()} @input=${() => this.tabelle_lesen()}
            @zelle-geaendert=${() => this.tabelle_lesen()}></dr-tabelle></div>

         ${g ? html`
         ${this.verbund_eingabe(g)}
         ${this.skizze()}` : ''}
         <p class="fehler">${fehler}</p>
         <p class="hinweis">${msg('s ist die Lauflänge ab dem Anfang der Geraden, z̄ der Abstand der Spanngliedachse von der Ober- bzw. Unterkante des Querschnitts. Zwischen zwei Hoch-/Tiefpunkten liegen zwei Parabeln mit gemeinsamer Tangente im Wendepunkt; der Anteil gibt seine Lage zwischen den beiden Punkten an (0,5 = Mitte). Neben einem freien Punkt (Anker, Knick) liegt eine Parabel mit dem Scheitel im Hoch-/Tiefpunkt, zwischen zwei freien Punkten eine Gerade. Das Spannglied liegt nur zwischen dem ersten und dem letzten Punkt. Die Vorspannung σ_p0 ist eine Elementlast (Vorspannung) auf den Stäben im Lastfall. Bei sofortigem Verbund steigt sie über die Übertragungslänge linear an.')}</p>

         <sl-button @click=${() => this.schliessen(true)} ?disabled=${fehler !== ''}>${msg('ok')}</sl-button>
         <sl-button @click=${() => this.schliessen(false)}>${msg('Abbrechen')}</sl-button>
      </dialog>`;
   }
}
