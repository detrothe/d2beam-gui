#!/bin/bash
# Screenshots aus der App: vite (Port 5196) und Chrome headless (Port 9336), außerhalb der Sandbox starten.
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
LOG=${TMPDIR:-/tmp}/tutorial_vs; mkdir -p "$LOG"
cd "$REPO"
pkill -f 'chrome.*remote-debugging-port=9336' 2>/dev/null
"$REPO/node_modules/.bin/vite" --port 5196 --strictPort --bypass-lock > "$LOG/vite.log" 2>&1 &
VPID=$!
google-chrome --headless=new --remote-debugging-port=9336 --user-data-dir="$LOG/chrome-profil" --no-first-run about:blank > "$LOG/chrome.log" 2>&1 &
CPID=$!
for i in $(seq 1 30); do curl -s http://127.0.0.1:9336/json/version >/dev/null 2>&1 && curl -s http://localhost:5196/ >/dev/null 2>&1 && break; sleep 1; done
timeout 600 node "$HIER/screenshots.mjs"
kill $CPID $VPID 2>/dev/null; wait 2>/dev/null
