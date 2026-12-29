#!/bin/bash
# Alle Tests beider Seiten in einem Lauf. Aufruf im Josua-Repo: bash werkzeug/test/alle.sh
# Prüft immer die echten Repos: Josua = dieses Repo, Nuria = daneben (oder NURIA_REPO=...).
# TEIL=seiten oder TEIL=rest prüft nur eine Hälfte, so gehen zwei Läufe nebeneinander (werkzeug/helfer/lauf.sh macht das).
cd "$(dirname "$0")/../.." || exit 1
J="$PWD"; N="${NURIA_REPO:-$(cd .. && pwd)/https-nuria-willi-pflanzenwerk}"; JC="${JOSUA_CLAUDE:-$(cd .. && pwd)/josua_claude.html}"
export NURIA_REPO="$N" JOSUA_CLAUDE="$JC"
f=0; liste=""; TEIL="${TEIL:-alle}"
lauf(){ # Name, Befehl …
  local n="$1"; shift
  local t0=$SECONDS aus r; aus=$("$@" 2>&1 | grep -v "^\[agent-proxy\]"); r=$(tail -1 <<< "$aus")
  case "$r" in *"ALLE OK"*|"ALL OK"|"OK t_pw_bauen") echo "ok   $n ($((SECONDS-t0)) s)";;
    *) echo "FEHL $n ($((SECONDS-t0)) s): ${r:0:160}"; { grep "FAIL" <<< "$aus" || tail -4 <<< "$aus"; } | head -6 | cut -c1-300 | sed 's/^/       /'; f=$((f+1)); liste="$liste $n";; esac
}
if [ "$TEIL" != seiten ]; then
echo "== Worker und Einzelteile"
lauf worker_tests bash werkzeug/test/worker_tests.sh "$N"
for t in t_abgleich t_hintergruende t_pw_privat t_wkcands t_gemini t_unklar wk_unit t_fotoliste t_erinnerung t_nachpruefung t_schicht; do lauf "$t" node --no-warnings "werkzeug/test/$t.mjs"; done
fi
if [ "$TEIL" != rest ]; then
echo "== Seiten (Josua, Nuria und Claude-Versionen)"
for t in t_aussehen t_aussehen_alle t_daten_tage t_direkt t_kaputt t_klickalles t_pw_vorgabe t_suche t_xss t_eigen t_familien t_fortschritt t_fotofrage t_heute t_erinnerung_seite t_gedaechtnis_seite t_fotoliste_seite t_durchsicht t_listen_aktionen t_lernfotos t_kultur t_neu t_teilen t_amtlich t_oe_aus t_katalog t_zurueck t_start t_raetsel t_pdt t_pflanzenwerk t_word t_word_sonder t_doku_offline t_doku_suche t_abfragen t_korrektur_seite t_vorlesen t_bluetenkalender t_rechner t_paare t_pw_bauen t_sw t_sw_langsam; do lauf "$t" timeout 900 python3 "werkzeug/test/$t.py"; done
[ -f "$JC" ] && lauf t_daten python3 werkzeug/test/t_daten.py "$J" "$N" "$JC"
fi
if [ "$TEIL" != seiten ]; then
echo "== Konto und Abgleich zwischen Geräten (je Seite)"
for R in "$J" "$N"; do
  (cd "$R" && exec python3 -m http.server 8841 --bind 127.0.0.1 >/dev/null 2>&1) & P=$!; sleep 1
  lauf "t_konto $(basename "$R")" node --no-warnings werkzeug/test/t_konto.js
  lauf "t_sync $(basename "$R")" node --no-warnings werkzeug/test/t_sync.js
  lauf "t_listen_sync $(basename "$R")" node --no-warnings werkzeug/test/t_listen_sync.js
  lauf "t_oe_sync $(basename "$R")" node --no-warnings werkzeug/test/t_oe_sync.js
  lauf "t_links_konto $(basename "$R")" node --no-warnings werkzeug/test/t_links_konto.js
  lauf "t_listen_fehler $(basename "$R")" node --no-warnings werkzeug/test/t_listen_fehler.js
  lauf "t_anmeldung $(basename "$R")" node --no-warnings werkzeug/test/t_anmeldung.js
  lauf "t_abmelden $(basename "$R")" node --no-warnings werkzeug/test/t_abmelden.js
  kill $P 2>/dev/null; wait $P 2>/dev/null
done
lauf "t_konto_echt (Josua)" timeout 300 node --no-warnings werkzeug/test/t_konto_echt.mjs "$J"
lauf "t_konto_echt (Nuria)" timeout 300 node --no-warnings werkzeug/test/t_konto_echt.mjs "$N"
lauf "t_freigabe_seite (Josua)" timeout 300 node --no-warnings werkzeug/test/t_freigabe_seite.mjs
lauf "t_freigabe_seite (Nuria)" bash -c "cd $N && timeout 300 node --no-warnings $J/werkzeug/test/t_freigabe_seite.mjs"
echo "== Ganzer Ablauf im Browser (Handy und PC)"
for v in jpub npub jcl ncl; do
  case $v in jcl) [ -f "$JC" ] || continue;; ncl) [ -f "$N/werkzeug/claude_index.html" ] || continue;; esac
  for w in 390 1000; do lauf "e2e $v $w" timeout 300 node --no-warnings werkzeug/test/e2e.js $v $w; done
done
lauf "e2e jpub 390 dunkel" timeout 300 node --no-warnings werkzeug/test/e2e.js jpub 390 dunkel
fi
echo
[ $f = 0 ] && echo "ALLE TESTS OK" || { echo "FEHLER in $f Tests:$liste"; exit 1; }
