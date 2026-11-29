#!/bin/bash
# Baut alle 4 Seiten aus der grünen Grundversion werkzeug/quelle.html.
# Aufruf im Josua-Repo: bash werkzeug/bauen.sh <Pfad zum Nuria-Repo> <Ziel für Josuas Claude-Version>
# Danach: sw.js-Version in beiden Repos erhöhen, testen (werkzeug/test), pushen, Artifacts veröffentlichen.
set -euo pipefail
J=$(cd "$(dirname "$0")/.." && pwd); N=${1:?Pfad zum Nuria-Repo}; OUT=${2:?Ziel für Josuas Claude-Version}
SRC="$J/werkzeug/quelle.html"
cd "$J" && python3 werkzeug/josua_bauen.py "$SRC" >/dev/null && python3 werkzeug/ai_worker.py josua-eicher && python3 werkzeug/josua_stil.py "$SRC" "$OUT" >/dev/null
cd "$N" && python3 werkzeug/nuria_bauen.py "$SRC" "$SRC" >/dev/null && python3 werkzeug/ai_worker.py nuria-willi
echo "fertig: $J/index.html, $N/index.html, $N/werkzeug/claude_index.html, $OUT"
