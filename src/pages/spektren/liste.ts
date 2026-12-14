// Liste der verfügbaren Spektren. Eine neue Norm: Datei mit einem TSpektrum anlegen und hier eintragen.

import type { TSpektrum } from './spektrum';
import { din4149 } from './din4149';
import { en1998_1 } from './en1998_1';
import { na2011 } from './na2011';
import { na2021 } from './na2021';
import { tabelle_frei, tabelle_na2023 } from './tabelle';

export const SPEKTREN: TSpektrum[] = [din4149, na2011, na2021, tabelle_na2023, en1998_1, tabelle_frei];

export function spektrum_zu(id: string): TSpektrum | undefined {
    return SPEKTREN.find((s) => s.id === id);
}
