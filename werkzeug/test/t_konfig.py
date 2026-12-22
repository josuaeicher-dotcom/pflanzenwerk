"""Test: Worker-Konfiguration beider Seiten (nach dem Bauen). Aufruf: python3 werkzeug/test/t_konfig.py <Josua-Repo> <Nuria-Repo>"""
import json, sys, os
J, N = sys.argv[1], sys.argv[2]
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
cj = json.load(open(os.path.join(J, "wrangler.jsonc"), encoding="utf-8"))
cn = json.load(open(os.path.join(N, "wrangler.jsonc"), encoding="utf-8"))
ok(cj["name"] == "josua-eicher" and cn["name"] == "nuria-willi", "Namen")
ok(cj.get("durable_objects") == {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis"}, {"name": "FREIGABE", "class_name": "Freigabe"}, {"name": "KONTO", "class_name": "Konto"}]}, "Josua: Klassen für Gedächtnis, Freigabe und Konto")
ok(cj.get("migrations") == [{"tag": "v1", "new_sqlite_classes": ["FotoGedaechtnis"]}, {"tag": "v2", "new_sqlite_classes": ["Freigabe"]}, {"tag": "v3", "new_sqlite_classes": ["Konto"]}], "Josua: SQLite-Migrationen v1 und v2 bleiben, v3 für das Konto")
ok(cj.get("triggers") == {"crons": ["* 21-23 * * *", "*/15 5-19 * * *", "* 4-20 * * *"]}, "Josua: Crons Nacht + Tag")
ok(cn.get("durable_objects") == {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis", "script_name": "josua-eicher"}, {"name": "FREIGABE", "class_name": "Freigabe"}, {"name": "KONTO", "class_name": "Konto", "script_name": "josua-eicher"}]}, "Nuria: nutzt Josuas Gedächtnis und Konto-Speicher, eigene Freigabe")
ok(cn.get("migrations") == [{"tag": "v1", "new_sqlite_classes": ["Freigabe"]}] and "triggers" not in cn, "Nuria: nur Migration für die eigene Freigabe, kein Cron")
for c, n in ((cj, "Josua"), (cn, "Nuria")):
    ok(c.get("ai") == {"binding": "AI"} and c["assets"]["binding"] == "ASSETS" and c["main"] == "worker.js", n + ": KI und Dateien wie bisher")
for repo, n in ((J, "Josua"), (N, "Nuria")):
    ign = open(os.path.join(repo, ".assetsignore"), encoding="utf-8").read().split()
    ok("docs" in ign and ".superpowers" in ign and "werkzeug" in ign, n + ": docs/.superpowers nicht veröffentlicht")
    w = open(os.path.join(repo, "worker.js"), encoding="utf-8").read()
    ok(w.startswith('import { DurableObject } from "cloudflare:workers";'), n + ": Worker importiert DurableObject")
    ok("caches.default" not in w, n + ": kein alter Cache-Speicher mehr")
    ok("export class Konto extends DurableObject" in w, n + ": Konto-Klasse im Worker")
print("FEHLER %d" % fails if fails else "ALLE OK")
sys.exit(1 if fails else 0)
