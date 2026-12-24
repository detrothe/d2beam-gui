#!/bin/bash
# Screenshots aus der App: vite (Port 5195) und Chrome headless (Port 9345), außerhalb der Sandbox starten.
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
LOG=${TMPDIR:-/tmp}/tutorial_kinematik; mkdir -p "$LOG"
cd "$REPO"
"$REPO/node_modules/.bin/vite" --port 5195 --strictPort --bypass-lock > "$LOG/vite.log" 2>&1 &
VPID=$!
google-chrome --headless=new --remote-debugging-port=9345 --user-data-dir="$LOG/chrome-profil" --no-first-run about:blank > "$LOG/chrome.log" 2>&1 &
CPID=$!
for i in $(seq 1 30); do curl -s http://127.0.0.1:9345/json/version >/dev/null 2>&1 && curl -s http://localhost:5195/ >/dev/null 2>&1 && break; sleep 1; done
timeout 600 node "$HIER/screenshots.mjs" "$@"   # optional nur einzelne Beispiele, z. B. screenshots.sh 2
kill $CPID $VPID 2>/dev/null; wait 2>/dev/null
