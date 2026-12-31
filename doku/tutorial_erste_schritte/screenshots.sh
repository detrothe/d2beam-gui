#!/bin/bash
# Screenshots aus der App: vite (Port 5201) und Chrome headless (Port 9349), außerhalb der Sandbox starten.
# screenshots.sh für die deutsche, screenshots.sh en für die englische Fassung (Chrome dann auf Englisch, das gibt Zahlen mit Punkt)
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
LOG=${TMPDIR:-/tmp}/tutorial_erste_schritte; mkdir -p "$LOG"
PROFIL=$(mktemp -d "$LOG/chrome-profil.XXXXXX")   # frisches Profil: die App startet wie bei einem neuen Benutzer
cd "$REPO"
SPRACHE=de-DE
if [ "$1" = "en" ]; then
  SPRACHE=en-GB
  export LANG=en_GB.UTF-8 LANGUAGE=en_GB          # Zahlenfelder zeigen die Zahlen in der Sprache des Systems
fi
"$REPO/node_modules/.bin/vite" --port 5201 --strictPort --bypass-lock > "$LOG/vite.log" 2>&1 &
VPID=$!
google-chrome --headless=new --accept-lang=$SPRACHE --remote-debugging-port=9349 --user-data-dir="$PROFIL" --no-first-run about:blank > "$LOG/chrome.log" 2>&1 &
CPID=$!
for i in $(seq 1 30); do curl -s http://127.0.0.1:9349/json/version >/dev/null 2>&1 && curl -s http://localhost:5201/ >/dev/null 2>&1 && break; sleep 1; done
timeout 600 node "$HIER/screenshots.mjs" "$@"
kill $CPID $VPID 2>/dev/null; wait 2>/dev/null
