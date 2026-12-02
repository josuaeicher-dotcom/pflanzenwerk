#!/bin/bash
# Baut alle 4 Seiten aus der grünen Grundversion werkzeug/quelle.html.
# Aufruf im Josua-Repo: bash werkzeug/bauen.sh <Pfad zum Nuria-Repo> <Ziel für Josuas Claude-Version>
# Danach: sw.js-Version in beiden Repos erhöhen, testen (werkzeug/test), pushen, Artifacts veröffentlichen.
set -euo pipefail
J=$(cd "$(dirname "$0")/.." && pwd); N=${1:?Pfad zum Nuria-Repo}; OUT=${2:?Ziel für Josuas Claude-Version}
SRC="$J/werkzeug/quelle.html"
python3 "$J/werkzeug/hintergruende.py" "$J" "$N" >/dev/null
cd "$J" && python3 werkzeug/josua_bauen.py "$SRC" >/dev/null && python3 werkzeug/josua_stil.py "$SRC" "$OUT" >/dev/null
cd "$N" && python3 werkzeug/nuria_bauen.py "$SRC" "$SRC" >/dev/null
# Worker zuletzt: Josuas Worker bekommt die Pflanzen beider Seiten (Nachtschicht), Nurias Worker nutzt dasselbe Foto-Gedächtnis
cd "$J" && python3 werkzeug/ai_worker.py josua-eicher "$N/index.html"
cd "$N" && python3 werkzeug/ai_worker.py nuria-willi
echo "fertig: $J/index.html, $N/index.html, $N/werkzeug/claude_index.html, $OUT"
