#!/bin/bash
# Schnappschuss des letzten Commits beider Repos testen, damit man daneben weiterarbeiten kann. Zwei Hälften nebeneinander, Ergebnis in /tmp/alle.log.
J="$(cd "$(dirname "$(readlink -f "$0")")/../.." && pwd -P)"; W="$(dirname "$J")"
rm -rf /tmp/lauf && mkdir -p /tmp/lauf
cp -r "$J" /tmp/lauf/repo && cp -r "$W/https-nuria-willi-pflanzenwerk" /tmp/lauf/
for d in /tmp/lauf/repo /tmp/lauf/https-nuria-willi-pflanzenwerk; do git -C $d checkout -q -- . ; git -C $d clean -fdq; done
[ -f "$W/josua_claude.html" ] && cp "$W/josua_claude.html" /tmp/lauf/
cd /tmp/lauf/repo && git log --oneline -1 > /tmp/alle.stand; echo "gestartet $(date +%H:%M)" > /tmp/alle.log; rm -f /tmp/alle_seiten.log /tmp/alle_rest.log
TEIL=seiten bash werkzeug/test/alle.sh > /tmp/alle_seiten.log 2>&1 &
TEIL=rest bash werkzeug/test/alle.sh > /tmp/alle_rest.log 2>&1 &
wait
cat /tmp/alle_rest.log /tmp/alle_seiten.log >> /tmp/alle.log; echo "fertig $(date +%H:%M)" >> /tmp/alle.log
