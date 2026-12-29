set -e
# Ordner aus dem eigenen Platz ableiten: läuft in jeder Arbeitsumgebung
cd "$(dirname "$(readlink -f "$0")")/../.." && J="$PWD" && python3 werkzeug/ai_worker.py josua-eicher ../https-nuria-willi-pflanzenwerk/index.html | tail -1
cp werkzeug/ai_worker.py ../https-nuria-willi-pflanzenwerk/werkzeug/ai_worker.py
cd ../https-nuria-willi-pflanzenwerk && python3 "$J/werkzeug/ai_worker.py" nuria-willi | tail -1
