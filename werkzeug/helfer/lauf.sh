#!/bin/bash
# Schnappschuss des letzten Commits beider Repos testen, damit ich daneben weiterarbeiten kann
rm -rf /tmp/lauf && mkdir -p /tmp/lauf
cp -r /home/claude/repo /tmp/lauf/repo && cp -r /home/claude/https-nuria-willi-pflanzenwerk /tmp/lauf/
for d in /tmp/lauf/repo /tmp/lauf/https-nuria-willi-pflanzenwerk; do git -C $d checkout -q -- . ; git -C $d clean -fdq; done
[ -f /home/claude/josua_claude.html ] && cp /home/claude/josua_claude.html /tmp/lauf/
cd /tmp/lauf/repo && git log --oneline -1 > /tmp/alle.stand && bash werkzeug/test/alle.sh > /tmp/alle.log 2>&1
echo "fertig $(date +%H:%M)" >> /tmp/alle.log
