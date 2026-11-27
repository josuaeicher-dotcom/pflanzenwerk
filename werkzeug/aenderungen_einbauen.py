"""Baut die Änderungen aus der Claude-Version (Datenbank «plants») in index.html ein.

Aufruf:  python3 werkzeug/aenderungen_einbauen.py aenderungen.json
aenderungen.json: {"<pflanzen-id>": {<geänderte Felder>}, ...}  (Inhalt der Sammlung «plants»)
Fotos (imgs) werden weggelassen, weil sie nur in der Claude-Version geladen werden können.
Das Skript kann beliebig oft laufen; es ersetzt jeweils den ganzen eingebauten Block.
"""
import json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
html_p = root / "index.html"
ov = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
if not isinstance(ov, dict):
    sys.exit("aenderungen.json muss ein Objekt {id: felder} sein")
clean = {}
for pid, doc in sorted(ov.items()):
    if isinstance(doc, dict):
        clean[pid] = {k: v for k, v in doc.items() if k != "imgs"}
blob = json.dumps(clean, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
s = html_p.read_text(encoding="utf-8")
block = f"/*BAKED*/const BAKED_OV={blob};/*/BAKED*/\nlet OV=new Map(Object.entries(BAKED_OV)),ALL=[];"
if "/*BAKED*/" in s:
    s = re.sub(r"/\*BAKED\*/.*?/\*/BAKED\*/\nlet OV=new Map\(Object\.entries\(BAKED_OV\)\),ALL=\[\];", lambda m: block, s, count=1, flags=re.S)
else:
    old = "let OV=new Map(),ALL=[];"
    if s.count(old) != 1:
        sys.exit("Stelle für OV in index.html nicht gefunden")
    s = s.replace(old, block)
html_p.write_text(s, encoding="utf-8")
print(f"{len(clean)} geänderte Pflanzen eingebaut")
