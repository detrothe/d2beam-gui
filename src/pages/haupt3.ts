import { lastfall_tabelle_init, set_psi_norm } from './lastfall_kategorien';
import { cad_buttons, set_pan_button_titles, set_svg_button_texts } from './cad_buttons';
import { enableTouchHints } from './touch_hint';
import { addListener_filesave } from './dateien';
import { add_listeners_einstellungen, readLocalStorage, readLocalStorage_cad } from './einstellungen';
import { cad_boxen_platzieren } from './cad_boxen';
import { elem_select_changed, elementTabelle_bettung_anzeigen, elementTabelle_gelenke_anzeigen, elementTabelle_starre_enden_anzeigen, gleichungssystem_darstellen } from './haupt_2';
import { init_tabellen } from './rechnen';
import { set_info } from './utility';

import SlTabPanel from '@shoelace-style/shoelace/dist/components/tab-panel/tab-panel.js';
import SlTabGroup from '@shoelace-style/shoelace/dist/components/tab-group/tab-group.js';
import { set_touch_support_table } from './globals';
import { click_pan_button_cad, init_cad, init_two_cad } from './cad';
import { click_pan_button_grafik, click_zurueck_grafik, copy_svg, init_panel, set_artboard_hoehe, select_dyn_eigenvalue_changed, eigenform_tempo_input, eigenform_tempo_change, select_eigenvalue_changed, select_loadcase_changed } from './grafik';
import type { drHaupt } from '../components/dr-haupt';
import { set_unterdrueckeKontextmenue } from '..';

console.log('in haupt3');




export function init_haupt3() {


    addListener_filesave();
    add_listeners_einstellungen();
    readLocalStorage();
    set_info();
    init_panel();

    const elHaupt = document.getElementById('id_haupt') as drHaupt;
    let shadow = elHaupt.shadowRoot;
    if (shadow) {
        const el_select_loadcase = shadow.getElementById('id_select_loadcase');
        el_select_loadcase?.addEventListener('change', select_loadcase_changed);
        const el_select_eigenvalue = shadow.getElementById('id_select_eigenvalue');
        el_select_eigenvalue?.addEventListener('change', select_eigenvalue_changed);
        const el_select_dyn_eigenvalue = shadow.getElementById('id_select_dyn_eigenvalue');
        el_select_dyn_eigenvalue?.addEventListener('change', select_dyn_eigenvalue_changed);
        shadow.getElementById('id_range_eigenform_tempo')?.addEventListener('input', eigenform_tempo_input);
        shadow.getElementById('id_range_eigenform_tempo')?.addEventListener('change', eigenform_tempo_change);
        const el_zurueck_grafik = shadow.getElementById('id_button_zurueck_grafik');
        el_zurueck_grafik?.addEventListener('click', click_zurueck_grafik);
        const el_pan_button_grafik = shadow.getElementById('id_button_pan_grafik') as HTMLButtonElement;
        el_pan_button_grafik?.addEventListener('click', click_pan_button_grafik);
        el_pan_button_grafik.innerHTML = `<svg width="1rem" height="1rem" viewBox="0 0 16 16" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<path fill="#ffffff" d="M16 8l-3-3v2h-4v-4h2l-3-3-3 3h2v4h-4v-2l-3 3 3 3v-2h4v4h-2l3 3 3-3h-2v-4h4v2z"></path>
</svg>`;
        // el_pan_button_grafik.innerHTML = '<i class = "fa fa-arrows"></i>';
        const el_pan_button_cad = shadow.getElementById('id_button_pan_cad') as HTMLButtonElement;
        el_pan_button_cad?.addEventListener('click', click_pan_button_cad);
        el_pan_button_cad.innerHTML = `<svg width="1rem" height="1rem" viewBox="0 0 16 16" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<path fill="#ffffff" d="M16 8l-3-3v2h-4v-4h2l-3-3-3 3h2v4h-4v-2l-3 3 3 3v-2h4v4h-2l3 3 3-3h-2v-4h4v2z"></path>
</svg>`;

        // Hilfetexte (Hover/langes Drücken) für die Pan-Buttons
        set_pan_button_titles();
        enableTouchHints(el_pan_button_cad);
        enableTouchHints(el_pan_button_grafik);

        // const el_fullscreen_button_grafik = shadow.getElementById('id_button_zurueck_grafik') as HTMLButtonElement;
        // el_fullscreen_button_grafik.innerHTML = `
        //     <svg width="1rem" height="1rem" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        //     <path d="M8 2H4a2 2 0 0 0-2 2v4m20 0V4a2 2 0 0 0-2-2h-4m0 20h4a2 2 0 0 0 2-2v-4M8 22H4a2 2 0 0 1-2-2v-4" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
        //     </svg>        `;

        const el_copy_svg = shadow.getElementById('id_button_copy_svg') as HTMLButtonElement;
        el_copy_svg?.addEventListener('click', copy_svg, false);
        set_svg_button_texts();
        if (el_copy_svg) enableTouchHints(el_copy_svg);

        const checkbox = shadow.getElementById('id_glsystem_darstellen');
        checkbox!.addEventListener('sl-change', (event) => {
            // @ts-ignore
            if (event.currentTarget.checked) {
                gleichungssystem_darstellen(true);
            } else {
                gleichungssystem_darstellen(false);
            }
        });

        const elem_select = shadow.getElementById('id_element_darstellen');
        elem_select!.addEventListener('change', () => {
            //// @ts-ignore
            elem_select_changed();
        });

        const checkbox_gelenk = shadow.getElementById('id_gelenke_anzeigen');
        checkbox_gelenk!.addEventListener('sl-change', (event) => {
            // @ts-ignore
            if (event.currentTarget.checked) {
                elementTabelle_gelenke_anzeigen(true);
            } else {
                elementTabelle_gelenke_anzeigen(false);
            }
        });

        const checkbox_starr = shadow.getElementById('id_starre_enden_anzeigen');
        checkbox_starr!.addEventListener('sl-change', (event) => {
            // @ts-ignore
            if (event.currentTarget.checked) {
                elementTabelle_starre_enden_anzeigen(true);
            } else {
                elementTabelle_starre_enden_anzeigen(false);
            }
        });

        const touch_support_tables = shadow.getElementById('id_touch_support_tables');
        touch_support_tables!.addEventListener('sl-change', (event) => {
            // @ts-ignore
            if (event.currentTarget.checked) {
                set_touch_support_table(true);
            } else {
                set_touch_support_table(false);
            }
        });

        const checkbox_bettung = shadow.getElementById('id_bettung_anzeigen');
        checkbox_bettung!.addEventListener('sl-change', (event) => {
            // @ts-ignore
            if (event.currentTarget.checked) {
                elementTabelle_bettung_anzeigen(true);
            } else {
                elementTabelle_bettung_anzeigen(false);
            }
        });

        let tt = shadow.getElementById('id_tab-cad') as SlTabPanel;
        tt.updateComplete.then(() => {
            console.log('Tab CAD is complete'); // true
            let div = shadow.getElementById('id_cad_group') as HTMLDivElement;

            let h = div!.getBoundingClientRect();
            console.log('update complete Höhe des div', h);
            readLocalStorage_cad();
            init_two_cad();
            init_cad(0);
        });
        let ttt = shadow.getElementById('id_tab-grafik') as SlTabPanel;
        ttt.updateComplete.then(() => {
            console.log('Tab GRAFIK is complete'); // true
            //init_two('artboard', false);
        });


        // let ttt1 = shadow.getElementById('id_sl_tab_group') as SlTabGroup;
        // ttt1!.addEventListener('sl-tab-show', (event) => {
        //     // @ts-ignore
        //     //console.log('sl-tab-show', event);
        //     //  let hoehe = div_cad_group!.getBoundingClientRect()
        //     //  console.log("hoehe div id_cad_group", hoehe)
        //     //let div = shadow.getElementById('id_cad_group2') as HTMLDivElement;
        //     //let h = div!.getBoundingClientRect();
        //     //console.log('Rect des div id_cad_group2', h);
        // });

        const resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                // console.log("entry.borderBoxSize", entry.borderBoxSize)
                // console.log("entry.contentRect", entry.contentRect)
                // console.log("entry.contentBoxSize", entry.contentBoxSize)

                void entry;
                cad_boxen_platzieren();   // Buttonleiste hat sich geändert: Boxen darunter
            }
        });

        let ob_t1 = shadow.getElementById('id_cad_group') as SlTabGroup;
        resizeObserver.observe(ob_t1);

        console.log('document.readyState', document.readyState);

        const tabGruppe = shadow.getElementById('id_sl_tab_group');
        if (tabGruppe) {
            tabGruppe.addEventListener('sl-tab-show', function (event: any) {
                const aktiverTabName = event.detail.name;

                console.log("aktiverTabName", aktiverTabName)
                if (aktiverTabName === 'tab-cad') {
                    set_unterdrueckeKontextmenue(true);
                } else {
                    set_unterdrueckeKontextmenue(false);
                }
           
                if (aktiverTabName === 'tab-grafik') requestAnimationFrame(() => set_artboard_hoehe());

                // Tab Info: nur das iframe der Kurzdokumentation scrollt, die Seite selbst nie
                document.documentElement.style.overflow = (aktiverTabName === 'tab-info') ? 'hidden' : '';
                if (aktiverTabName === 'tab-info') requestAnimationFrame(() => set_info());   // erst nach dem Einblenden messbar
            });
            // nach dem neuen Layout messen; iPadOS meldet beim Drehen die neue Größe teils verspätet
            let timer_info: number | undefined;
            window.addEventListener('resize', () => {
                requestAnimationFrame(() => { set_info(); set_artboard_hoehe(); });
                clearTimeout(timer_info);
                timer_info = window.setTimeout(() => { set_info(); set_artboard_hoehe(); }, 300);
            });
        }

    }

    // initTabellenLoop();
    console.log('vor init_tabellen in haupt');

    cad_buttons();

    init_tabellen();
    {
        const sh = document.getElementById('id_haupt')?.shadowRoot;
        if (sh) { lastfall_tabelle_init(sh); set_psi_norm(sh, undefined); }
    }

    //update_button_language();

    console.log("FERTIG  init_haupt3")

}

