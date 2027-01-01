// Dialog „Eigene Normen“: Der Benutzer gibt die Werte seiner Norm einmal ein und wählt sie danach in jedem Projekt im Dialog
// Antwortspektrum aus. Die Liste steht im Browser (localStorage) und kann als JSON-Datei gesichert und eingelesen werden.
// Daten und Prüfung in pages/spektren/eigene_normen.ts.
// Ereignis „normen_geaendert“: die gespeicherte Liste ist neu.

import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { msg, str, localized } from '@lit/localize';

import { alertdialog, confirmdialog } from '../pages/confirm_dialog';
import {
   gespeicherte_norm, gespeicherte_normen, KLASSE_MAX, NAME_MAX, neue_norm, norm_lesen, normen_aus_text, normen_speichern, normen_text, QUELLE_MAX,
   type TEigeneNorm,
} from '../pages/spektren/eigene_normen';
import { text_speichern } from '../pages/zv_export';
import { global_css } from '../styles/global-css';
import { mit_index, zeilen_css } from './spektrum_eingabe';
import '@shoelace-style/shoelace/dist/components/button/button.js';

type TSpalte = 'name' | 'S' | 'T_B' | 'T_C' | 'T_D';

@localized()
@customElement('dr-eigene-normen')
export class drEigeneNormen extends LitElement {
   @state() private normen: TEigeneNorm[] = [];               // gespeicherte Liste
   @state() private entwurf: any = neue_norm();               // Norm in den Feldern; geänderte Zahlen stehen als Text darin
   @state() private ursprung = '';                            // Name der gespeicherten Norm in den Feldern, '' = neue Norm
   @state() private vorlage = true;                           // in den Feldern stehen noch die Werte der EN
   @state() private geaendert = false;
   @state() private meldung = '';
   @state() private fehler: string[] = [];

   static get styles() {
      return [global_css, zeilen_css, css`
         input, select { font-size: 1rem; }
         input { padding: 0.35rem; box-sizing: border-box; }
         select { border-radius: 4px; border-width: 1px; padding: 0.3rem; max-width: 100%; }
         .hinweis, .grau { font-size: 0.875rem; }
         .grau { color: #777; }
         .fehler { color: #b00; font-size: 0.875rem; overflow-wrap: anywhere; }
         .meldung { font-size: 0.875rem; color: light-dark(#060, #7c7); overflow-wrap: anywhere; }
         h3 { margin: 1.2rem 0 0.4rem 0; padding: 0.3rem 0.5rem; font-size: 1rem; border-radius: 4px;
              background: light-dark(rgb(0 0 0 / 0.07), rgb(255 255 255 / 0.1)); }
         .knoepfe { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.6rem 0; }
         table { width: 100%; max-width: 32rem; margin: 0.3rem 0; padding: 0; box-sizing: border-box; border-collapse: collapse; table-layout: fixed; }
         th { font-size: 0.875rem; font-weight: normal; text-align: left; padding: 0.2rem; vertical-align: bottom; overflow-wrap: anywhere; }
         td { padding: 0.15rem; }
         td input { width: 100%; min-width: 0; }
         th:last-child { width: 2.4rem; }
         td button { width: 100%; padding: 0.35rem 0; cursor: pointer; }
         dialog:not([open]) { display: none; }
         dialog[open] {
            width: min(44rem, 95vw);
            box-sizing: border-box;
            background: light-dark(var(--dialog-open-light), var(--dialog-open-dark));
            border: thin solid #e7c157;
            border-radius: 0.375rem;
            font-size: 1rem;
            max-height: 90vh;
            overflow-y: auto;
         }
         dialog::backdrop { background: hsl(201 50% 40% /0.5); }
         input[type="number"] { appearance: textfield; -moz-appearance: textfield; }
         input[type="number"]::-webkit-inner-spin-button,
         input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
         @media (max-width: 40rem) {
            dialog[open] { width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; margin: 0; border-radius: 0; }
            .zeile { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); }
         }
      `];
   }

   private _el<T extends HTMLElement>(id: string): T {
      return this.shadowRoot?.getElementById(id) as T;
   }

   //---------------------------------------------------------------------------------------------
   /** name: diese Norm zeigen, wenn es sie in der Liste gibt */
   async oeffnen(name: string) {
      this.normen = gespeicherte_normen();
      let zeigen = '';
      if (this.normen.length > 0) zeigen = this.normen[0].name;
      if (this.normen.some((n) => n.name === name)) zeigen = name;
      this._zeigen(zeigen);
      await this.updateComplete;
      this._el<HTMLDialogElement>('dialog_en').showModal();
   }

   /** gespeicherte Norm in die Felder holen, '' = neue Norm mit den Werten der EN */
   private _zeigen(name: string) {
      const norm = this.normen.find((n) => n.name === name);
      this.ursprung = '';
      this.vorlage = true;
      this.entwurf = neue_norm();
      if (norm) {
         this.ursprung = norm.name;
         this.vorlage = false;
         this.entwurf = JSON.parse(JSON.stringify(norm));
      }
      this.geaendert = false;
      this.meldung = '';
      this.fehler = [];
   }

   private async _verwerfen_erlaubt(): Promise<boolean> {
      if (!this.geaendert) return true;
      const ja = await confirmdialog(msg('ja'), msg('nein'), msg('Die Norm ist noch nicht gespeichert. Änderungen verwerfen?'));
      return ja === true;
   }

   private async _wahl_geaendert(ev: Event) {
      const select = ev.target as HTMLSelectElement;
      const name = select.value;
      if (await this._verwerfen_erlaubt()) this._zeigen(name);
      else select.value = this.ursprung;
   }

   private async _neu() {
      if (await this._verwerfen_erlaubt()) this._zeigen('');
   }

   /** die Werte in den Feldern als neue Norm, der Name fehlt noch */
   private _kopieren() {
      this.entwurf = { ...JSON.parse(JSON.stringify(this.entwurf)), name: '' };
      this.ursprung = '';
      this.vorlage = false;
      this.geaendert = true;
      this.fehler = [];
      this.meldung = msg('Kopie: Gib ihr einen Namen und speichere sie.');
   }

   private async _schliessen() {
      if (await this._verwerfen_erlaubt()) this._el<HTMLDialogElement>('dialog_en').close();
   }

   private _escape(ev: Event) {
      // das cancel der Dateiauswahl steigt bis zum Dialog auf und darf ihn nicht schließen
      if (ev.target !== ev.currentTarget) return;
      ev.preventDefault();
      this._schliessen();
   }

   //---------------------------------------------------------------------------------------------
   private _setze(feld: string, wert: string) {
      this.entwurf = { ...this.entwurf, [feld]: wert };
      this.geaendert = true;
      this.meldung = '';
   }

   private _setze_klasse(zeile: number, spalte: TSpalte, wert: string) {
      const klassen = this.entwurf.klassen.slice();
      klassen[zeile] = { ...klassen[zeile], [spalte]: wert };
      this.entwurf = { ...this.entwurf, klassen: klassen };
      this.geaendert = true;
      this.meldung = '';
   }

   private _klasse_dazu() {
      const leer = { name: '', S: '', T_B: '', T_C: '', T_D: '' };
      this.entwurf = { ...this.entwurf, klassen: [...this.entwurf.klassen, leer] };
      this.geaendert = true;
      this.meldung = '';
   }

   private _klasse_weg(zeile: number) {
      const klassen = this.entwurf.klassen.slice();
      klassen.splice(zeile, 1);
      this.entwurf = { ...this.entwurf, klassen: klassen };
      this.geaendert = true;
      this.meldung = '';
   }

   //---------------------------------------------------------------------------------------------
   /** Liste in den Browser schreiben */
   private _liste_schreiben(liste: TEigeneNorm[]): boolean {
      if (!normen_speichern(liste)) {
         this.fehler = [msg('Der Browser konnte die Liste nicht speichern.')];
         return false;
      }
      this.normen = gespeicherte_normen();
      this.dispatchEvent(new CustomEvent('normen_geaendert'));
      return true;
   }

   private async _speichern() {
      this.meldung = '';
      const gelesen = norm_lesen(this.entwurf);
      this.fehler = gelesen.fehler;
      const norm = gelesen.norm;
      if (!norm) return;

      const vorhanden = gespeicherte_normen();
      if (norm.name !== this.ursprung && vorhanden.some((n) => n.name === norm.name)) {
         const ja = await confirmdialog(msg('ja'), msg('nein'), msg(str`Die Norm „${norm.name}“ gibt es schon. Ersetzen?`));
         if (ja !== true) return;
      }
      // die bisherige Fassung geht heraus, auch wenn die Norm jetzt anders heißt
      const liste: TEigeneNorm[] = [];
      for (const n of vorhanden) {
         if (n.name !== norm.name && n.name !== this.ursprung) liste.push(n);
      }
      liste.push(norm);
      if (!this._liste_schreiben(liste)) return;
      this._zeigen(norm.name);
      this.meldung = msg(str`„${norm.name}“ ist gespeichert und steht jetzt in der Auswahlliste „Norm“.`);
   }

   private async _loeschen() {
      const name = this.ursprung;
      const ja = await confirmdialog(msg('ja'), msg('nein'), msg(str`Norm „${name}“ aus deiner Liste löschen? Projekte, die sie verwenden, behalten ihre Werte.`));
      if (ja !== true) return;
      const liste = gespeicherte_normen().filter((n) => n.name !== name);
      if (!this._liste_schreiben(liste)) return;
      let zeigen = '';
      if (this.normen.length > 0) zeigen = this.normen[0].name;
      this._zeigen(zeigen);
      this.meldung = msg(str`„${name}“ ist gelöscht.`);
   }

   //---------------------------------------------------------------------------------------------
   private _datei_sichern(alle: boolean) {
      if (this.geaendert) {
         alertdialog('ok', msg('Die Norm ist noch nicht gespeichert. Speichere sie zuerst, dann kannst du die Datei sichern.'));
         return;
      }
      let normen = gespeicherte_normen();
      let name = 'd2beam_normen.json';
      if (!alle) {
         const norm = gespeicherte_norm(this.ursprung);
         if (!norm) return;
         normen = [norm];
         name = 'd2beam_norm_' + norm.name.replace(/[^\p{L}\p{N}.-]+/gu, '_') + '.json';
      }
      text_speichern(normen_text(normen), name, 'json');
   }

   private async _datei_gewaehlt(ev: Event) {
      const eingabe = ev.target as HTMLInputElement;
      const datei = eingabe.files?.[0];
      if (!datei) return;
      let text = '';
      let lesefehler = '';
      try {
         text = await datei.text();
      } catch (error: any) {
         lesefehler = String(error?.message ?? error);
      }
      eingabe.value = '';                                      // dieselbe Datei lässt sich nach einer Korrektur noch einmal wählen
      if (lesefehler !== '') {
         this.meldung = '';
         this.fehler = [lesefehler];
         return;
      }
      if (!(await this._verwerfen_erlaubt())) return;
      await this._einlesen(text);
   }

   /** Normen aus dem Text einer JSON-Datei in die Liste; bei Fehlern bleibt die Liste, wie sie ist */
   private async _einlesen(text: string) {
      this.meldung = '';
      const gelesen = normen_aus_text(text);
      if (gelesen.fehler.length > 0) {
         this.fehler = [msg('Die Datei wurde nicht eingelesen:'), ...gelesen.fehler];
         return;
      }
      let liste = gespeicherte_normen();
      const namen: string[] = [];
      for (const norm of gelesen.normen) {
         const alt = liste.find((n) => n.name === norm.name);
         if (alt && JSON.stringify(alt) !== JSON.stringify(norm)) {
            const ja = await confirmdialog(msg('ja'), msg('nein'), msg(str`Die Norm „${norm.name}“ gibt es schon mit anderen Angaben. Ersetzen?`));
            if (ja !== true) continue;
         }
         liste = liste.filter((n) => n.name !== norm.name);
         liste.push(norm);
         namen.push(norm.name);
      }
      if (namen.length === 0) {
         this._zeigen(this.ursprung);
         this.meldung = msg('Es wurde keine Norm übernommen.');
         return;
      }
      if (!this._liste_schreiben(liste)) return;
      this._zeigen(namen[0]);
      this.meldung = msg('Eingelesen:') + ' ' + namen.join(', ');
   }

   //---------------------------------------------------------------------------------------------
   private _zahl(ev: Event): string {
      return (ev.target as HTMLInputElement).value.replace(/,/g, '.').trim();
   }

   private _zahlenfeld(id: string, feld: string, text: string, hilfe: string) {
      return html`<div class="zeile">
         <label for=${id}>${mit_index(text)}</label>
         <div class="feld"><input type="number" step="any" id=${id} .value=${String(this.entwurf[feld])}
            @change=${(ev: Event) => this._setze(feld, this._zahl(ev))} /><span></span></div>
         <span class="grau">${mit_index(hilfe)}</span>
      </div>`;
   }

   private _klassenzelle(zeile: number, spalte: TSpalte, beschriftung: string) {
      const wert = String(this.entwurf.klassen[zeile][spalte]);
      if (spalte === 'name') {
         return html`<td><input type="text" id=${'id_k_name_' + zeile} maxlength=${KLASSE_MAX} autocomplete="off" aria-label=${beschriftung} .value=${wert}
            @change=${(ev: Event) => this._setze_klasse(zeile, spalte, (ev.target as HTMLInputElement).value.trim())} /></td>`;
      }
      return html`<td><input type="number" step="any" id=${'id_k_' + spalte + '_' + zeile} aria-label=${beschriftung} .value=${wert}
         @change=${(ev: Event) => this._setze_klasse(zeile, spalte, this._zahl(ev))} /></td>`;
   }

   render() {
      const e = this.entwurf;
      const neu = this.ursprung === '';
      return html`
         <dialog id="dialog_en" @cancel=${this._escape}>
            <h2>${msg('Eigene Normen')}</h2>
            <p class="hinweis">${msg('Gib die Werte deiner Norm einmal ein. Danach wählst du sie in jedem Projekt unter „Norm“ aus und gibst nur noch Baugrundklasse, Bodenbeschleunigung, Bedeutungsbeiwert und Verhaltensbeiwert ein. Die Form des Spektrums ist die von EN 1998-1, 3.2.2.5, nur waagerecht.')}</p>
            <div class="zeile">
               <label for="id_en_wahl">${msg('Norm')}</label>
               <select id="id_en_wahl" @change=${this._wahl_geaendert}>
                  ${this.normen.map((n) => html`<option value=${n.name} .selected=${n.name === this.ursprung}>${n.name}</option>`)}
                  <option value="" .selected=${neu}>${msg('neue Norm')}</option>
               </select>
            </div>
            <div class="knoepfe">
               <sl-button size="small" id="id_en_neu" @click=${this._neu}>${msg('Neu')}</sl-button>
               <sl-button size="small" id="id_en_kopie" ?disabled=${neu} @click=${this._kopieren}>${msg('Kopieren')}</sl-button>
               <sl-button size="small" id="id_en_loeschen" ?disabled=${neu} @click=${this._loeschen}>${msg('Löschen')}</sl-button>
            </div>

            <h3>${msg('Werte der Norm')}</h3>
            ${this.vorlage ? html`<p class="hinweis" id="id_en_vorlage">${msg('Vorausgefüllt sind die empfohlenen Werte der EN 1998-1, Typ 1. Ersetze sie durch die Werte deiner Norm.')}</p>` : ''}
            <div class="zeile">
               <label for="id_en_name">${msg('Name')}</label>
               <input type="text" id="id_en_name" maxlength=${NAME_MAX} autocomplete="off" .value=${e.name} placeholder=${msg('z. B. SIA 261')}
                  @change=${(ev: Event) => this._setze('name', (ev.target as HTMLInputElement).value.trim())} />
            </div>
            <div class="zeile">
               <label for="id_en_quelle">${msg('Quelle, Bemerkung')}</label>
               <input type="text" id="id_en_quelle" maxlength=${QUELLE_MAX} autocomplete="off" .value=${e.quelle} placeholder=${msg('z. B. Ausgabe und Tabelle')}
                  @change=${(ev: Event) => this._setze('quelle', (ev.target as HTMLInputElement).value.trim())} />
            </div>
            <table id="id_en_klassen">
               <thead><tr><th>${msg('Klasse')}</th><th>S</th><th>T<sub>B</sub> [s]</th><th>T<sub>C</sub> [s]</th><th>T<sub>D</sub> [s]</th><th></th></tr></thead>
               <tbody>
                  ${e.klassen.map((_k: any, i: number) => html`<tr>
                     ${this._klassenzelle(i, 'name', msg('Baugrundklasse'))}
                     ${this._klassenzelle(i, 'S', 'S')}
                     ${this._klassenzelle(i, 'T_B', 'T_B')}
                     ${this._klassenzelle(i, 'T_C', 'T_C')}
                     ${this._klassenzelle(i, 'T_D', 'T_D')}
                     <td><button type="button" id=${'id_k_weg_' + i} title=${msg('Baugrundklasse löschen')} aria-label=${msg('Baugrundklasse löschen')}
                        @click=${() => this._klasse_weg(i)}>✕</button></td>
                  </tr>`)}
               </tbody>
            </table>
            <div class="knoepfe">
               <sl-button size="small" id="id_en_klasse_dazu" @click=${this._klasse_dazu}>${msg('Baugrundklasse hinzufügen')}</sl-button>
            </div>
            ${this._zahlenfeld('id_en_beta0', 'beta0', msg('Faktor β_0'), msg('Plateau des elastischen Spektrums: β_0 · a_g · S; nach EN 1998-1 ist β_0 = 2,5'))}
            ${this._zahlenfeld('id_en_a0', 'a0', msg('Beginn des ersten Astes'), msg('Faktor für a_g · S bei T = 0; EN 1998-1: 2/3 (0,6667), DIN 4149: 1'))}
            ${this._zahlenfeld('id_en_beta', 'beta', msg('Untergrenze β'), msg('S_d ≥ β · a_g für T > T_C; 0 = keine Untergrenze'))}

            ${this.fehler.map((f) => html`<div class="fehler">${mit_index(f)}</div>`)}
            ${this.meldung !== '' ? html`<div class="meldung" id="id_en_meldung">${this.meldung}</div>` : ''}
            <div class="knoepfe">
               <sl-button id="id_en_speichern" variant="primary" @click=${this._speichern}>${msg('Speichern')}</sl-button>
               <sl-button id="id_en_schliessen" @click=${this._schliessen}>${msg('Schließen')}</sl-button>
            </div>

            <h3>${msg('Datei')}</h3>
            <p class="hinweis">${msg('Die Normen stehen nur in diesem Browser. Sichere sie als JSON-Datei, zum Weitergeben oder für ein anderes Gerät. Die Datei kannst du auch im Texteditor ergänzen, zum Beispiel um weitere Normen, und wieder einlesen.')}</p>
            <div class="knoepfe">
               <sl-button size="small" id="id_en_eine" ?disabled=${neu} @click=${() => this._datei_sichern(false)}>${msg('Diese Norm sichern')}</sl-button>
               <sl-button size="small" id="id_en_alle" ?disabled=${this.normen.length === 0} @click=${() => this._datei_sichern(true)}>${msg('Alle Normen sichern')}</sl-button>
               <sl-button size="small" id="id_en_einlesen" @click=${() => this._el<HTMLInputElement>('id_en_datei').click()}>${msg('Aus Datei einlesen')}</sl-button>
               <input type="file" id="id_en_datei" hidden accept=".json,application/json" @change=${this._datei_gewaehlt} />
            </div>
         </dialog>
      `;
   }
}
