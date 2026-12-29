#!/bin/bash
# Alle Worker-Tests (im Josua-Repo nach dem Bauen): bash werkzeug/test/worker_tests.sh
cd "$(dirname "$0")/../.." || exit 1
N=${1:-${NURIA_REPO:-$(cd .. && pwd)/https-nuria-willi-pflanzenwerk}}
f=0
for t in t_wkcands t_gedaechtnis t_nacht t_routen t_stand t_konto_meldung t_konto_dienst t_kis t_einig t_neu t_zwei t_fehler t_402 t_jury test_worker t_chk t_pw t_fragen t_korrektur t_aufrufe; do
  r=$(node --no-warnings werkzeug/test/$t.mjs 2>&1 | tail -1); echo "$t: $r"
  case "$r" in "ALLE OK"|"ALL OK") ;; *) f=$((f+1));; esac
done
for w in worker.js "$N/worker.js"; do r=$(node --no-warnings werkzeug/test/t_bremse.mjs "$w" | tail -1); echo "t_bremse $w: $r"; [ "$r" = "ALLE OK" ] || f=$((f+1)); done
r=$(node --no-warnings werkzeug/test/t_freigabe.mjs worker.js | tail -1); echo "t_freigabe: $r"; [ "$r" = "ALLE OK" ] || f=$((f+1))
r=$(node --no-warnings werkzeug/test/t_freigabe_konten.mjs ../https-nuria-willi-pflanzenwerk/worker.js worker.js | tail -1); echo "t_freigabe_konten: $r"; [ "$r" = "ALLE OK" ] || f=$((f+1))
r=$(node --no-warnings werkzeug/test/t_sw_api.mjs . "$N" | tail -1); echo "t_sw_api: $r"; [ "$r" = "ALLE OK" ] || f=$((f+1))
r=$(python3 werkzeug/test/t_konfig.py "$PWD" "$N" | tail -1); echo "t_konfig: $r"; [ "$r" = "ALLE OK" ] || f=$((f+1))
[ $f = 0 ] && echo "WORKER-TESTS ALLE OK" || { echo "WORKER-TESTS FEHLER $f"; exit 1; }
