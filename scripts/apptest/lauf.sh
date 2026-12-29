#!/bin/bash
# App-Test: startet vite (Port 5199) und J Chrome-Instanzen headless (Ports 9333 …), verteilt die Modelle aus
# modelle/ auf die Instanzen, lädt sie per simuliertem Drop, rechnet und schreibt die Ausgabe nach
# ergebnisse/<name>/.
#
# Aufruf (aus dem Repo, außerhalb einer Sandbox, da Chrome Sockets braucht):
#   python3 scripts/apptest/modelle.py
#   scripts/apptest/lauf.sh neu            # alle Modelle
#   scripts/apptest/lauf.sh neu 't3*'      # nur bestimmte Modelle
#   scripts/apptest/lauf.sh neu 't3*' 't4*'  # mehrere Muster
#   VPORT=5299 CPORT=9433 scripts/apptest/lauf.sh zwei 't3*'   # neben einem anderen Lauf (andere Ports)
#   J=1 scripts/apptest/lauf.sh neu        # nacheinander (Standard: 4)
#   python3 scripts/apptest/pruefen.py neu
#
# Nach einem Lauf mit allen Modellen (ohne Muster) entsteht am Ende der Katalog katalog/App_Test_Katalog.pdf.
#
# Je Instanz ein eigenes, frisches Profil (eigener localStorage) in /var/tmp (auf der Platte; /tmp liegt oft im Arbeitsspeicher)
# (sonst überwacht VS Code zehntausende Cache-Dateien, ENOSPC), am Ende gelöscht. Nur ein Tab im Vordergrund, damit Timer nicht
# gedrosselt werden. Der Runner wartet auf Ereignisse (App bereit, Datei gelesen, Rechnung fertig).
# Mit J=5 ging bei 16 GB der Arbeitsspeicher aus. Sinkt der freie Speicher unter SPEICHER_MIN (MB), bricht der Lauf ab.
set -e
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
NAME=${1:-neu}
ALLE='t*.d2beam'
MUSTER=${2:-$ALLE}
VPORT=${VPORT:-5199}   # Port des vite-Servers (anderer Port, wenn 5199 schon belegt ist)
CPORT=${CPORT:-9333}   # erster Port der Chrome-Instanzen, je Instanz einer mehr
J=${J:-4}
SPEICHER_MIN=${SPEICHER_MIN:-2500}
OUT=$HIER/ergebnisse/$NAME; mkdir -p "$OUT"
cd "$REPO"
shopt -s nullglob
DATEIEN=("$HIER"/modelle/$MUSTER)
for M in "${@:3}"; do DATEIEN+=("$HIER"/modelle/$M); done
N=${#DATEIEN[@]}
[ "$N" -eq 0 ] && { echo "keine Modelle zu $MUSTER"; exit 1; }
[ "$J" -gt "$N" ] && J=$N
[ "$J" -lt 1 ] && J=1
# Zwei Läufe auf denselben Ports würden sich Chrome teilen: verdeckte Tabs bleiben stehen, der Lauf hängt
for P in $VPORT $(seq $CPORT $((CPORT + J - 1))); do
  if (exec 3<>/dev/tcp/127.0.0.1/$P) 2>/dev/null; then
    echo "Port $P ist belegt, läuft schon ein App-Test? Sonst VPORT und CPORT anders wählen."; exit 1
  fi
done
echo "$N Modelle, $J parallel"
# vite direkt starten (nicht über npx), damit kill am Ende den Server selbst trifft;
# --bypass-lock: läuft parallel zu einem eigenen „npm run dev“
"$REPO/node_modules/.bin/vite" --port $VPORT --strictPort --bypass-lock > "$OUT/vite.log" 2>&1 &
PIDS=($!)
PROFILE=$(mktemp -d /var/tmp/d2beam-apptest.XXXXXX)
# ohne BackForwardCache, sonst hält jede Instanz die Seiten der vorigen Modelle im Speicher
for ((i = 0; i < J; i++)); do
  google-chrome --headless=new --remote-debugging-port=$((CPORT + i)) \
    --user-data-dir="$PROFILE/chrome-profil-$i" \
    --disable-features=BackForwardCache --no-first-run about:blank > "$OUT/chrome-$i.log" 2>&1 &
  PIDS+=($!)
done
aufraeumen() { kill "${PIDS[@]}" 2>/dev/null || true; wait 2>/dev/null || true; rm -rf "$PROFILE"; }
trap aufraeumen EXIT
for t in $(seq 1 30); do
  bereit=1
  curl -s http://localhost:$VPORT/ >/dev/null 2>&1 || bereit=0
  for ((i = 0; i < J; i++)); do
    curl -s http://127.0.0.1:$((CPORT + i))/json/version >/dev/null 2>&1 || bereit=0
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
  VPORT=$VPORT node "$HIER/runner.mjs" $((CPORT + i)) "$OUT" "${TEIL[@]}" &
  RUNNER+=($!)
done
# Speicherwache: lieber den Lauf beenden, als dass Linux andere Programme beendet
rm -f "$OUT/speicher_abbruch"
while sleep 2; do
  FREI=$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)
  if [ "$FREI" -lt "$SPEICHER_MIN" ]; then
    echo "$FREI" > "$OUT/speicher_abbruch"
    kill "${RUNNER[@]}" 2>/dev/null
    break
  fi
done &
WACHE=$!
PIDS+=($WACHE)
for p in "${RUNNER[@]}"; do wait "$p" || true; done
kill $WACHE 2>/dev/null || true
if [ -f "$OUT/speicher_abbruch" ]; then
  echo "ABBRUCH: nur noch $(cat "$OUT/speicher_abbruch") MB Arbeitsspeicher frei. Andere Programme schließen oder J verkleinern."
  exit 1
fi

# Katalog nur nach einem Lauf mit allen Modellen, sonst stünden darin fehlende oder alte Ergebnisse.
# Vorher vite und Chrome beenden, sie werden nicht mehr gebraucht. Ein Fehler hier ändert nichts an den Ergebnissen.
if [ "$MUSTER" = "$ALLE" ] && [ $# -le 2 ]; then
  aufraeumen
  trap - EXIT
  echo "Katalog bauen ..."
  if ! python3 "$HIER/katalog.py" "$NAME"; then
    echo "Katalog nicht gebaut (siehe Meldung oben), die Ergebnisse in $OUT sind davon nicht betroffen."
  fi
fi
