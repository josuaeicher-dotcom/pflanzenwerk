"""Setzt die geteilten Teile (abgleich.js, konto.js, pflanzenwerk.js) direkt in die fertige index.html einer Seite ein.
Warum: index.html wird inzwischen auch direkt bearbeitet. Ein Neubau aus quelle.html würde diese Arbeit löschen.
Darum werden nur die Abschnitte dieser Dateien ersetzt, der Rest der Seite bleibt genau so.
Aufruf: python3 werkzeug/live_einsetzen.py <repo> <konto-dokument: josua|pflanzen>"""
import os, re, sys

repo, dok = sys.argv[1], sys.argv[2]
W = os.path.join(repo, "werkzeug")
lies = lambda f: open(os.path.join(W, f), encoding="utf-8").read()
pfad = os.path.join(repo, "index.html")
s = open(pfad, encoding="utf-8").read()

def abschnitt(s, start, ende):
    a = s.find(start)
    assert a >= 0 and s.count(start) == 1, "Anfang nicht eindeutig: " + start[:60]
    e = s.find(ende, a + 1)
    assert e > a, "Ende nicht gefunden: " + ende[:60]
    return a, e

erste = lambda f: lies(f).split("\n")[0]
# 1) Konto (mit Abgleich davor): vom Abgleich (falls schon da) oder Konto bis zum Anfang von fotos.js
konto = lies("konto.js").replace('const KONTO_DOK="pflanzen";', f'const KONTO_DOK="{dok}";')
assert f'const KONTO_DOK="{dok}";' in konto
start = erste("abgleich.js") if erste("abgleich.js") in s else erste("konto.js")
a, e = abschnitt(s, start, erste("fotos.js"))
s = s[:a] + lies("abgleich.js").rstrip("\n") + "\n" + konto.rstrip("\n") + "\n" + s[e:]
# 2) Pflanzenwerk: bis zum Anfang von aussehen.js
a, e = abschnitt(s, erste("pflanzenwerk.js"), erste("aussehen.js"))
s = s[:a] + lies("pflanzenwerk.js").rstrip("\n") + "\n" + s[e:]
# 3) Sicherung laden: über pkAllesErsetzen (hebt den jetzigen Stand auf, Abgleich dreht nichts zurück)
alt = '''    try{Object.keys(backupData()).forEach(k=>localStorage.removeItem(k));keys.forEach(k=>localStorage.setItem(k,o.data[k]))}catch(e){toast("Laden hat nicht geklappt.");return}
    location.reload();'''
if alt in s:
    s = s.replace(alt, '''    const d={};keys.forEach(k=>d[k]=o.data[k]);
    pkAllesErsetzen(d,"import").catch(()=>toast("Laden hat nicht geklappt."));''')
assert "pkAllesErsetzen(d,\"import\")" in s, "Sicherung laden nicht angepasst"
open(pfad, "w", encoding="utf-8").write(s)
print("eingesetzt:", pfad, len(s))
# 4) Die Stile dieser Teile gehören ganz nach oben (ruhiger Start, siehe stile_nach_oben.mjs)
import subprocess
subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "stile_nach_oben.mjs"), pfad], check=True)
