// Liste der verfügbaren Spektren. Eine neue Norm: Datei mit einem TSpektrum anlegen und hier eintragen.

import type { TSpektrum } from './spektrum';
import { din4149 } from './din4149';
import { eigenes_spektrum, norm_id, type TEigeneNorm } from './eigene_normen';
import { en1998_1 } from './en1998_1';
import { na2011 } from './na2011';
import { na2023 } from './na2023';
import { tabelle_frei, tabelle_gfz } from './tabelle';
import { vier_aeste } from './vier_aeste';

export const SPEKTREN: TSpektrum[] = [din4149, na2011, na2023, tabelle_gfz, en1998_1, vier_aeste, tabelle_frei];

/** Spektrum zur id; eine eigene Norm steht nicht in SPEKTREN, sie kommt mit ihren Werten aus dem Projekt (norm) */
export function spektrum_zu(id: string, norm?: TEigeneNorm | null): TSpektrum | undefined {
    if (norm && norm_id(norm) === id) return eigenes_spektrum(norm);
    return SPEKTREN.find((s) => s.id === id);
}
