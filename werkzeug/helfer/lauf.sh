#!/bin/bash
# Schnappschuss beider Repos testen, damit ich daneben weiterarbeiten kann
rm -rf /tmp/lauf && mkdir -p /tmp/lauf
cp -r /home/claude/repo /tmp/lauf/repo && cp -r /home/claude/https-nuria-willi-pflanzenwerk /tmp/lauf/
[ -f /home/claude/josua_claude.html ] && cp /home/claude/josua_claude.html /tmp/lauf/
cd /tmp/lauf/repo && bash werkzeug/test/alle.sh > /tmp/alle.log 2>&1
echo "fertig $(date +%H:%M)" >> /tmp/alle.log
