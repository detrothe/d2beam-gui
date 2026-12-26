#!/bin/bash
# App-Test: startet vite (Port 5199) und J Chrome-Instanzen headless (Ports 9333 …), verteilt die Modelle aus
# modelle/ auf die Instanzen, lädt sie per simuliertem Drop, rechnet und schreibt die Ausgabe nach
# ergebnisse/<name>/.
#
# Aufruf (aus dem Repo, außerhalb einer Sandbox, da Chrome Sockets braucht):
#   python3 scripts/apptest/modelle.py
#   scripts/apptest/lauf.sh neu            # alle Modelle
#   scripts/apptest/lauf.sh neu 't3*'      # nur bestimmte Modelle
#   J=1 scripts/apptest/lauf.sh neu        # nacheinander (Standard: halbe Zahl der Prozessoren)
#   python3 scripts/apptest/pruefen.py neu
#
# Nach einem Lauf mit allen Modellen (ohne Muster) entsteht am Ende der Katalog katalog/App_Test_Katalog.pdf.
#
# Je Instanz ein eigenes, frisches Profil (eigener localStorage) in einem temporären Ordner außerhalb des Repos
# (sonst überwacht VS Code zehntausende Cache-Dateien, ENOSPC), am Ende gelöscht. Nur ein Tab im Vordergrund, damit Timer nicht
# gedrosselt werden. Der Runner wartet feste Zeiten; bei voller Last kann eine lange Rechnung die Wartezeit
# überschreiten, dann J verkleinern.
set -e
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
NAME=${1:-neu}
ALLE='t*.d2beam'
MUSTER=${2:-$ALLE}
VPORT=${VPORT:-5199}   # Port des vite-Servers (anderer Port, wenn 5199 schon belegt ist)
J=${J:-$(( ($(nproc) + 1) / 2 ))}
OUT=$HIER/ergebnisse/$NAME; mkdir -p "$OUT"
cd "$REPO"
shopt -s nullglob
DATEIEN=("$HIER"/modelle/$MUSTER)
N=${#DATEIEN[@]}
[ "$N" -eq 0 ] && { echo "keine Modelle zu $MUSTER"; exit 1; }
[ "$J" -gt "$N" ] && J=$N
[ "$J" -lt 1 ] && J=1
echo "$N Modelle, $J parallel"
# vite direkt starten (nicht über npx), damit kill am Ende den Server selbst trifft;
# --bypass-lock: läuft parallel zu einem eigenen „npm run dev“
"$REPO/node_modules/.bin/vite" --port $VPORT --strictPort --bypass-lock > "$OUT/vite.log" 2>&1 &
PIDS=($!)
PROFILE=$(mktemp -d "${TMPDIR:-/tmp}/d2beam-apptest.XXXXXX")
for ((i = 0; i < J; i++)); do
  google-chrome --headless=new --remote-debugging-port=$((9333 + i)) \
    --user-data-dir="$PROFILE/chrome-profil-$i" \
    --no-first-run about:blank > "$OUT/chrome-$i.log" 2>&1 &
  PIDS+=($!)
done
aufraeumen() { kill "${PIDS[@]}" 2>/dev/null || true; wait 2>/dev/null || true; rm -rf "$PROFILE"; }
trap aufraeumen EXIT
for t in $(seq 1 30); do
  bereit=1
  curl -s http://localhost:$VPORT/ >/dev/null 2>&1 || bereit=0
  for ((i = 0; i < J; i++)); do
    curl -s http://127.0.0.1:$((9333 + i))/json/version >/dev/null 2>&1 || bereit=0
  done
  [ $bereit -eq 1 ] && break
  sleep 1
done
# vite einmal vorwärmen (Module transformieren), damit nicht alle Instanzen gleichzeitig darauf warten
curl -s http://localhost:$VPORT/src/pages/haupt.ts >/dev/null 2>&1 || true
# Modelle reihum verteilen (benachbarte Modelle sind oft ähnlich aufwendig)
RUNNER=()
for ((i = 0; i < J; i++)); do
  TEIL=()
  for ((k = i; k < N; k += J)); do TEIL+=("${DATEIEN[$k]}"); done
  VPORT=$VPORT node "$HIER/runner.mjs" $((9333 + i)) "$OUT" "${TEIL[@]}" &
  RUNNER+=($!)
done
for p in "${RUNNER[@]}"; do wait "$p" || true; done

# Katalog nur nach einem Lauf mit allen Modellen, sonst stünden darin fehlende oder alte Ergebnisse.
# Vorher vite und Chrome beenden, sie werden nicht mehr gebraucht. Ein Fehler hier ändert nichts an den Ergebnissen.
if [ "$MUSTER" = "$ALLE" ]; then
  aufraeumen
  trap - EXIT
  echo "Katalog bauen ..."
  if ! python3 "$HIER/katalog.py" "$NAME"; then
    echo "Katalog nicht gebaut (siehe Meldung oben), die Ergebnisse in $OUT sind davon nicht betroffen."
  fi
fi
