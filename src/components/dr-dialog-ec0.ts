// Faktoren nach EC 0 (Stufe 7, Schritt 3): Knopf unter der Kombinationstabelle und Dialog, der die Lastfaktoren
// einer Kombination aus den Kategorien und ψ-Werten der Lastfälle füllt (Rechnung in pages/ec0_faktoren.ts).

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, localized } from '@lit/localize';

import { ec0_faktoren, faktor_text, kategorie_art, type TSituation } from '../pages/ec0_faktoren';
import { kategorie, lastfall_daten_lesen, lastfall_gruppe, lastfall_kategorie, lastfall_psi } from '../pages/lastfall_kategorien';
import { bau_modus, get_kombination_nl, kombination_nl_anzeige_aktualisieren } from '../pages/kombination_nl';
import { tabellenAnpassen } from '../pages/haupt_2';
import { berechnungErforderlich } from '../pages/globals';
import { alertdialog } from '../pages/confirm_dialog';
import { global_css } from '../styles/global-css';

interface TLf { j: number; name: string; art: string; gruppe: string; }

@localized()
@customElement('dr-dialog-ec0')
export class drDialogEc0 extends LitElement {
   @state() private situation: TSituation = '6.10';
   @state() private lf: TLf[] = [];
   @state() private nkomb = 0;
   @state() private ziel = 0;                    // 0 = neue Kombination, sonst Nummer der Kombination
   @state() private leit = -1;
   @state() private beteiligt: boolean[] = [];
   @state() private guenstig = false;

   static get styles() {
      return [global_css, css`
         input, select { font-size: 1rem; }
         select { border-radius: 4px; border-width: 1px; padding: 0.3rem; }
         input[type="text"] { width: 5rem; }
         td { padding: 2px 4px; vertical-align: top; }
         .hinweis { font-size: 0.875rem; }
         .lf label { display: block; white-space: nowrap; }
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
      return html`
         <p>
            <sl-button size="small" @click=${this._oeffnen}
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
               <tr ?hidden=${!mit_leit}>
                  <td>${msg('Leiteinwirkung')}</td>
                  <td><select id="id_leit" @change=${this._leit_geaendert}>
                     <option value="-1">${msg('keine')}</option>
                     ${q.map((l) => html`<option value=${l.j} ?selected=${l.j === this.leit}>${l.name}</option>`)}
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
                  <td><input type="text" id="id_gG" value="1.35" ?disabled=${this.guenstig} />
                     <input type="text" id="id_gQ" value="1.5" /> <input type="text" id="id_gP" value="1.0" /><br>
                     <label><input type="checkbox" style="width:auto" .checked=${this.guenstig}
                        @change=${(e: Event) => { this.guenstig = (e.target as HTMLInputElement).checked; }} />
                        ${msg('ständige Lasten günstig (γ_G = 1,0)')}</label></td>
               </tr>
               <tr ?hidden=${q.length === 0}>
                  <td>${msg('veränderliche Lastfälle')}</td>
                  <td class="lf">${q.map((l) => html`<label><input type="checkbox" style="width:auto"
                        .checked=${this.beteiligt[l.j] ?? false} ?disabled=${l.j === this.leit}
                        @change=${(e: Event) => this._beteiligt(l.j, (e.target as HTMLInputElement).checked)} /> ${l.name}</label>`)}</td>
               </tr>
               <tr ?hidden=${(s !== '6.11' && s !== '6.12') || a.length === 0}>
                  <td>${s === '6.12' ? msg('Erdbeben-Lastfälle') : msg('außergewöhnliche Lastfälle')}</td>
                  <td class="lf">${a.map((l) => html`<label><input type="checkbox" style="width:auto"
                        .checked=${this.beteiligt[l.j] ?? false}
                        @change=${(e: Event) => this._beteiligt(l.j, (e.target as HTMLInputElement).checked)} /> ${l.name}</label>`)}</td>
               </tr>
            </table>
            <p class="hinweis">
               ${msg('Ständige Lastfälle (G, P) sind immer beteiligt, veränderliche nur mit Häkchen. Lastfälle derselben Gruppe schließen sich aus, voreingestellt ist je Gruppe einer. Lastfälle ohne Kategorie bleiben unverändert. Die γ-Werte sind die des NA Deutschland und der empfohlenen Werte, bitte für andere Länder prüfen.')}
            </p>
            <p class="hinweis" ?hidden=${!bau}>
               ${msg('Die Kombination geht vom Bauablauf aus: Lastfälle, die schon in den Bauphasen bis dorthin stehen, kommen nicht noch einmal dazu. Der Faktor auf den Bauablauf wird in 6.10 auf γ_G (veränderliche Lastfälle: γ_Q) gesetzt, sonst auf 1.')}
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
      // in einer Gruppe höchstens einer
      const g = this.lf[j]?.gruppe;
      if (an && g) for (const l of this.lf) if (l.j !== j && l.gruppe === g) b[l.j] = false;
      this.beteiligt = b;
   }

   private _leit_geaendert() {
      this.leit = Number(this._el<HTMLSelectElement>('id_leit').value);
      if (this.leit >= 0) this._beteiligt(this.leit, true);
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
         const gruppe = lastfall_gruppe[j];
         return {
            j, art: kategorie_art(kat), gruppe,
            name: 'Lf ' + (j + 1) + (bez ? ' ' + bez : '') + ' – ' + kategorie(kat).text() + (gruppe ? ' (' + msg('Gruppe') + ' ' + gruppe + ')' : ''),
         };
      });
      if (!this.lf.some((l) => l.art !== '')) {
         alertdialog('ok', msg('Kein Lastfall hat eine Kategorie. Bitte zuerst in der Lastfalltabelle die Kategorien wählen.'));
         return;
      }
      this.nkomb = this.anzahl_zeilen('id_kombinationen_tabelle');
      if (this.ziel > this.nkomb) this.ziel = 0;
      // voreingestellt: je Gruppe der erste veränderliche, alle A/AE; Leiteinwirkung der erste veränderliche
      const b: boolean[] = new Array(n).fill(false);
      const gruppen = new Set<string>();
      for (const l of this.lf) {
         if (l.art === 'A' || l.art === 'AE') b[l.j] = true;
         if (l.art !== 'Q') continue;
         if (l.gruppe && gruppen.has(l.gruppe)) continue;
         if (l.gruppe) gruppen.add(l.gruppe);
         b[l.j] = true;
      }
      this.beteiligt = b;
      const q = this.lf.filter((l) => l.art === 'Q');
      if (!q.some((l) => l.j === this.leit)) this.leit = q.length > 0 ? q[0].j : -1;
      await this.updateComplete;
      this._el<HTMLSelectElement>('id_ziel').value = String(this.ziel);
      this._el<HTMLSelectElement>('id_leit').value = String(this.leit);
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
      const zahl = (id: string) => Number(this._el<HTMLInputElement>(id).value.replace(/,/g, '.'));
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
      const leit = mit_leit ? this.leit : -1;
      const beteiligt = [...this.beteiligt];
      if (leit >= 0) beteiligt[leit] = true;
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
      tab?.set_wert(zeile, 1, 'EC 0 ' + kurz[s] + (leit >= 0 ? ', ' + msg('Leit') + ' Lf ' + (leit + 1) : '')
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
