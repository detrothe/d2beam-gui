// Platzhalter für die Proben in node: einige Module lesen beim Laden Adresse und localStorage.
// Aufruf: node --import ./scripts/apptest/nachrechnung/browser_ersatz.mjs <probe.mjs>
const speicher = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} };
globalThis.localStorage = speicher;
globalThis.window = { location: { href: 'http://localhost/', search: '' }, localStorage: speicher, addEventListener: () => {}, dispatchEvent: () => true };
globalThis.document = { getElementById: () => null, addEventListener: () => {}, querySelector: () => null };
