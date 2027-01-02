// Faktoren nach EC 0 (Stufe 7): Knopf unter der Kombinationstabelle und Dialog, der die Lastfaktoren EINER
// Kombination aus den Kategorien und ψ-Werten der Lastfälle füllt (Rechnung in pages/ec0_faktoren.ts). Welche
// Lastfälle beteiligt sind und welche die Leiteinwirkung bilden (mehrere bei feldweiser Nutzlast), wählt man selbst;
// die Kombinatorik bleibt Übungsstoff (V3.6.6, ohne Spalten Gruppe und Einwirkung).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import { ec0_faktoren, faktor_text, kategorie_art, type TSituation } from '../pages/ec0_faktoren';
import { kategorie, lastfall_daten_lesen, lastfall_kategorie, lastfall_psi, schneeregel_hinweis } from '../pages/lastfall_kategorien';
import { bau_modus, get_kombination_nl, kombination_nl_anzeige_aktualisieren } from '../pages/kombination_nl';
import { tabellenAnpassen } from '../pages/haupt_2';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { global_css } from '../styles/global-css';
import { haken_css } from '../styles/dialog-css';
import '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js';

interface TLf { j: number; name: string; art: string; }

@localized()
@customElement('dr-dialog-ec0')
export class drDialogEc0 extends LitElement {
   @state() private situation: TSituation = '6.10';
   @state() private lf: TLf[] = [];
   @state() private nkomb = 0;
   @state() private ziel = 0;                    // 0 = neue Kombination, sonst Nummer der Kombination
   @state() private leit: boolean[] = [];        // je Lastfall: gehört zur Leiteinwirkung
   @state() private beteiligt: boolean[] = [];
   @state() private guenstig = false;

   static get styles() {
      return [global_css, haken_css, css`
         input, select { font-size: 1rem; }
         select { border-radius: 4px; border-width: 1px; padding: 0.3rem; }
         input[type="number"] { width: 5rem; }
         td { padding: 2px 4px; vertical-align: top; }
         .hinweis { font-size: 0.875rem; }
         .lf sl-checkbox { display: block; white-space: nowrap; }
         .qtab th { font-weight: normal; font-size: 0.875rem; text-align: left; }
         .qtab td.mitte, .qtab th:not(:last-child) { text-align: center; }
         dialog:not([open]) { display: none; }
         dialog[open] {
            width: 32rem;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }
         dialog::backdrop { background: hsl(201 50% 40% /0.5); }
         /* Smartphone: Beschriftung über dem Feld statt daneben, Auswahlfelder so breit wie der Dialog */
         @media (max-width: 600px) {
            dialog > table { width: 100%; margin-left: 0; margin-right: 0; }
            dialog > table > tbody > tr > td { display: block; }
            dialog > table > tbody > tr > td > select { width: 100%; max-width: 100%; box-sizing: border-box; }
            .lf sl-checkbox { white-space: normal; }
         }
      `];
   }

   private root(): ShadowRoot { return this.getRootNode() as ShadowRoot; }

   private tabelle(id: string): any { return this.root().getElementById?.(id); }

   private anzahl_zeilen(id: string): number {
      const table = this.tabelle(id)?.shadowRoot?.getElementById('mytable') as HTMLTableElement | null;
      return table ? table.rows.length - 1 : 0;
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   private situation_text(s: TSituation): string {
      switch (s) {
         case '6.10': return msg('ständig/vorübergehend (6.10)');
         case '6.11': return msg('außergewöhnlich (6.11)');
         case '6.12': return msg('Erdbeben (6.12)');
         case 'char': return msg('charakteristisch (6.14)');
         case 'haeufig': return msg('häufig (6.15)');
         case 'quasi': return msg('quasi-ständig (6.16)');
      }
   }

   render() {
      const s = this.situation;
      const q = this.lf.filter((l) => l.art === 'Q');
      const a = this.lf.filter((l) => l.art === (s === '6.12' ? 'AE' : 'A'));
      const mit_leit = s !== '6.12' && s !== 'quasi';
      const bau = this.ziel > 0 && bau_modus > 0 && get_kombination_nl(this.ziel - 1).ausgang_bau > 0;
      const kette = this.ziel > 0 && get_kombination_nl(this.ziel - 1).ausgangszustand > 0;
      let schnee_text = '';
      if (s === '6.12') schnee_text = schneeregel_hinweis();
      return html`
         <p>
            <sl-button @click=${this._oeffnen}
               title=${msg('Lastfaktoren einer Kombination aus den Kategorien und ψ-Werten der Lastfälle füllen')}>
               ${msg('Faktoren nach EC 0 …')}</sl-button>
         </p>
         <dialog id="dialog_ec0">
            <h2>${msg('Faktoren nach EC 0')}</h2>
            <table>
               <tr>
                  <td>${msg('Kombination')}</td>
                  <td><select id="id_ziel" @change=${() => { this.ziel = Number(this._el<HTMLSelectElement>('id_ziel').value); }}>
                     <option value="0">${msg('neue Kombination anhängen')}</option>
                     ${Array.from({ length: this.nkomb }, (_, i) => html`<option value=${i + 1}>K${i + 1} ${msg('überschreiben')}</option>`)}
                  </select></td>
               </tr>
               <tr>
                  <td>${msg('Bemessungssituation')}</td>
                  <td><select id="id_situation" @change=${this._situation_geaendert}>
                     ${(['6.10', '6.11', '6.12', 'char', 'haeufig', 'quasi'] as TSituation[]).map((x) =>
                        html`<option value=${x} ?selected=${x === s}>${this.situation_text(x)}</option>`)}
                  </select></td>
               </tr>
               <tr ?hidden=${s !== '6.11'}>
                  <td>${msg('Leiteinwirkung mit')}</td>
                  <td><select id="id_psi_611">
                     <option value="1">ψ<sub>1</sub></option>
                     <option value="2">ψ<sub>2</sub></option>
                  </select></td>
               </tr>
               <tr ?hidden=${s !== '6.10'}>
                  <td>γ<sub>G</sub>, γ<sub>Q</sub>, γ<sub>P</sub></td>
                  <td><input type="number" step="any" id="id_gG" value="1.35" ?disabled=${this.guenstig} />
                     <input type="number" step="any" id="id_gQ" value="1.5" /> <input type="number" step="any" id="id_gP" value="1.0" /><br>
                     <sl-checkbox .checked=${this.guenstig}
                        @sl-change=${(e: Event) => { this.guenstig = (e.target as HTMLInputElement).checked; }}>
                        ${msg('ständige Lasten günstig (γ_G = 1,0)')}</sl-checkbox></td>
               </tr>
               <tr ?hidden=${q.length === 0}>
                  <td colspan="2">
                     <table class="qtab">
                        <tr><th>${msg('beteiligt')}</th><th ?hidden=${!mit_leit}>${msg('Leit')}</th><th>${msg('veränderliche Lastfälle')}</th></tr>
                        ${q.map((l) => html`<tr>
                           <td class="mitte"><sl-checkbox .checked=${this.beteiligt[l.j] ?? false}
                              @sl-change=${(e: Event) => this._beteiligt(l.j, (e.target as HTMLInputElement).checked)}></sl-checkbox></td>
                           <td class="mitte" ?hidden=${!mit_leit}><sl-checkbox .checked=${this.leit[l.j] ?? false}
                              @sl-change=${(e: Event) => this._leit(l.j, (e.target as HTMLInputElement).checked)}></sl-checkbox></td>
                           <td>${l.name}</td></tr>`)}
                     </table>
                  </td>
               </tr>
               <tr ?hidden=${(s !== '6.11' && s !== '6.12') || a.length === 0}>
                  <td>${s === '6.12' ? msg('Erdbeben-Lastfälle') : msg('außergewöhnliche Lastfälle')}</td>
                  <td class="lf">${a.map((l) => html`<sl-checkbox
                        .checked=${this.beteiligt[l.j] ?? false}
                        @sl-change=${(e: Event) => this._beteiligt(l.j, (e.target as HTMLInputElement).checked)}>${l.name}</sl-checkbox>`)}</td>
               </tr>
            </table>
            <p class="hinweis">
               ${msg('Ständige Lastfälle (G, P) sind immer beteiligt, veränderliche nur mit Haken bei „beteiligt“. Gehören mehrere Lastfälle zu einer Einwirkung, z. B. die feldweise Nutzlast, kreuze bei der Leiteinwirkung alle an: Sie bekommen denselben Faktor, ψ0 gilt nur für andere Einwirkungen. Lastfälle ohne Kategorie bleiben unverändert. Die γ-Werte sind die des NA Deutschland und der empfohlenen Werte, bitte für andere Länder prüfen.')}
            </p>
            <p class="hinweis" ?hidden=${schnee_text === ''}>${schnee_text}</p>
            <p class="hinweis" ?hidden=${!bau}>
               ${msg('Die Kombination geht vom Bauablauf aus: Lastfälle, die schon in den Bauphasen bis dorthin stehen, kommen nicht noch einmal dazu. Der Faktor auf den Bauablauf wird in 6.10 auf γ_G (veränderliche Lastfälle: γ_Q) gesetzt, sonst auf 1. Lastfälle der Kategorie P im Bauablauf behalten den Faktor 1.')}
            </p>
            <p class="hinweis" ?hidden=${!kette}>
               ${msg('Achtung: die Kombination geht vom Ende einer anderen Kombination aus, deren Lasten bleiben stehen. Die Faktoren hier kommen dazu.')}
            </p>
            <form method="dialog">
               <sl-button @click=${this._ok}>${msg('ok')}</sl-button>
               <sl-button @click=${() => this._el<HTMLDialogElement>('dialog_ec0').close()}>${msg('Abbrechen')}</sl-button>
            </form>
         </dialog>
      `;
   }

   private _beteiligt(j: number, an: boolean) {
      const b = [...this.beteiligt];
      b[j] = an;
      this.beteiligt = b;
      if (!an && this.leit[j]) this._leit(j, false);
   }

   private _leit(j: number, an: boolean) {
      const l = [...this.leit];
      l[j] = an;
      this.leit = l;
      if (an && !this.beteiligt[j]) this._beteiligt(j, true);
   }

   private _situation_geaendert() {
      this.situation = this._el<HTMLSelectElement>('id_situation').value as TSituation;
   }

   private async _oeffnen() {
      const n = this.anzahl_zeilen('id_lastfaelle_tabelle');
      lastfall_daten_lesen(this.root(), n);
      const tab = this.tabelle('id_lastfaelle_tabelle');
      this.lf = Array.from({ length: n }, (_, j) => {
         const bez = String(tab?.get_wert(j + 1, 1) ?? '').trim();
         const kat = lastfall_kategorie[j];
         return {
            j, art: kategorie_art(kat),
            name: 'Lf ' + (j + 1) + (bez ? ' ' + bez : '') + ' – ' + kategorie(kat).text(),
         };
      });
      if (!this.lf.some((l) => l.art !== '')) {
         alertdialog('ok', msg('Kein Lastfall hat eine Kategorie. Bitte zuerst in der Lastfalltabelle die Kategorien wählen.'));
         return;
      }
      this.nkomb = this.anzahl_zeilen('id_kombinationen_tabelle');
      if (this.ziel > this.nkomb) this.ziel = 0;
      // voreingestellt: alle veränderlichen und A/AE beteiligt, Leiteinwirkung der erste veränderliche
      this.beteiligt = this.lf.map((l) => l.art === 'Q' || l.art === 'A' || l.art === 'AE');
      const erster = this.lf.find((l) => l.art === 'Q');
      this.leit = this.lf.map((l) => l === erster);
      await this.updateComplete;
      this._el<HTMLSelectElement>('id_ziel').value = String(this.ziel);
      this._el<HTMLDialogElement>('dialog_ec0').showModal();
   }

   /** Lastfälle, die im Bauablauf bis zur Phase k (1-basiert) einen Faktor ungleich 0 haben */
   private im_bauablauf(k: number, n: number): boolean[] {
      const b = new Array(n).fill(false);
      const tab = this.tabelle('id_bauablauf_tabelle');
      for (let p = 1; p <= Math.min(k, this.anzahl_zeilen('id_bauablauf_tabelle')); p++) {
         for (let j = 0; j < n; j++) {
            const t = String(tab?.get_wert(p, j + 2) ?? '').trim().replace(/,/g, '.');
            if (t !== '' && Number(t) !== 0) b[j] = true;
         }
      }
      return b;
   }

   private _ok() {
      const zahl = (id: string) => Number(this._el<HTMLInputElement>(id).value.replace(/,/g, '.').trim());
      const s = this.situation;
      const n = this.lf.length;
      const gamma_G = this.guenstig ? 1.0 : zahl('id_gG'), gamma_Q = zahl('id_gQ'), gamma_P = zahl('id_gP');
      if (s === '6.10' && !([gamma_G, gamma_Q, gamma_P].every((g) => g > 0))) {
         alertdialog('ok', msg('Die Teilsicherheitsbeiwerte müssen Zahlen größer als null sein.')); return;
      }
      const ziel = this.ziel;
      const k_nl = ziel > 0 ? get_kombination_nl(ziel - 1) : null;
      const bau_k = k_nl && bau_modus > 0 ? k_nl.ausgang_bau : 0;
      const mit_leit = s !== '6.12' && s !== 'quasi';
      const beteiligt = [...this.beteiligt];
      const leit = this.lf.map((l) => mit_leit && l.art === 'Q' && (this.leit[l.j] ?? false) && beteiligt[l.j]);
      const erg = ec0_faktoren({
         situation: s, kategorien: [...lastfall_kategorie], psi: [...lastfall_psi], leit, beteiligt,
         gamma_G, gamma_Q, gamma_P, psi_leit_611: Number(this._el<HTMLSelectElement>('id_psi_611').value) === 2 ? 2 : 1,
         im_bauablauf: bau_k > 0 ? this.im_bauablauf(bau_k, n) : new Array(n).fill(false),
      });

      // Zeile der Kombinationstabelle: neue anhängen oder überschreiben
      let zeile = ziel;
      if (zeile === 0) {
         const btn = this.root().getElementById('id_button_nkombinationen') as any;
         zeile = this.nkomb + 1;
         btn?.setValue?.(zeile);
         tabellenAnpassen();
      }
      const tab = this.tabelle('id_kombinationen_tabelle');
      const kurz: Record<TSituation, string> = { '6.10': '6.10', '6.11': '6.11', '6.12': '6.12', char: msg('char.'), haeufig: msg('häufig'), quasi: msg('quasi-ständig') };
      const leit_lf = leit.map((b, j) => b ? String(j + 1) : '').filter((t) => t !== '');
      tab?.set_wert(zeile, 1, 'EC 0 ' + kurz[s] + (leit_lf.length > 0 ? ', ' + msg('Leit') + ' Lf ' + leit_lf.join('+') : '')
         + (s === '6.10' && this.guenstig ? ', G ' + msg('günstig') : ''));
      for (let j = 0; j < n; j++) {
         const f = erg.faktoren[j];
         if (f === null) { if (ziel === 0) tab?.set_wert(zeile, j + 2, ''); continue; }
         tab?.set_wert(zeile, j + 2, faktor_text(f));
      }
      if (bau_k > 0 && k_nl) {
         k_nl.faktor_bau = erg.faktor_bau;
         k_nl.faktor_bau_q = erg.faktor_bau_q !== erg.faktor_bau ? erg.faktor_bau_q : null;
      }
      kombination_nl_anzeige_aktualisieren();
      berechnungErforderlich(true);
      this._el<HTMLDialogElement>('dialog_ec0').close('ok');
      if (erg.fehlende_psi.length > 0) {
         alertdialog('ok', msg('Diese veränderlichen Lastfälle haben keine ψ-Werte und sind nicht beteiligt:') + ' '
            + erg.fehlende_psi.map((j) => 'Lf ' + (j + 1)).join(', '));
      }
   }
}
