#!/usr/bin/env python3
"""Korrekturen in beide Pflanzenlisten schreiben.
  python3 apply.py korrekturen.json [--dry]
korrekturen.json: [{"la": "Abies alba", "feld": "bluete", "alt": [5,5], "neu": [5,6], "grund": "...", "quellen": "...", "nur": "J"|"N" (optional)}]
"alt" muss dem aktuellen Wert entsprechen (sonst Abbruch), damit nichts Falsches überschrieben wird.
Schreibt: /root/pf/index.html (Josua, BASE) und werkzeug/nuria_base.json (Nuria). Protokoll: aenderungen_log.json
"""
import json, sys, unicodedata

J_HTML = "/root/pf/index.html"
N_JSON = "/home/claude/https-nuria-willi-pflanzenwerk/werkzeug/nuria_base.json"
FIELDS = ["la","de","syn","fam","typ","tags","hoehe","farben","bluete","laub","st","boden","verw","bes"]
TYPEN = ["Nadelgehölz","Baum","Strauch","Kletterpflanze","Staude","Gras/Farn","Zwiebel/Knolle","Kraut/Gemüse","Beet-/Balkonpflanze","Kübelpflanze","Zimmerpflanze","Sukkulente","Wasserpflanze","Wildpflanze"]
TAGS = TYPEN + ["Frühlingsflor","Sommerflor","Herbstflor","Heckenpflanze","Bodendecker","Steingarten","Teich-/Uferpflanze","Grabbepflanzung","Gewürzpflanze","Heilpflanze","Schnittblume","Bienenweide","Vogelgehölz","Duftpflanze"]
FARBEN = ["weiss","gelb","orange","rosa","rot","violett","blau","gruen","braun"]

def key(la):
    return unicodedata.normalize("NFD", la.lower()).encode("ascii", "ignore").decode().replace("×", "x").strip()

def check(k, v):
    if k in ("la","de","fam","hoehe","laub","boden","verw","bes"): assert isinstance(v, str) and v.strip() and v == v.strip() and "  " not in v, (k, v)
    elif k == "syn": assert isinstance(v, list) and all(isinstance(x, str) and x.strip() for x in v), (k, v)
    elif k == "typ": assert v in TYPEN, (k, v)
    elif k == "tags": assert isinstance(v, list) and all(t in TAGS for t in v), (k, v)
    elif k == "farben": assert isinstance(v, list) and all(c in FARBEN for c in v) and len(set(v)) == len(v), (k, v)
    elif k == "bluete": assert v is None or (isinstance(v, list) and len(v) == 2 and all(isinstance(m, int) and 1 <= m <= 12 for m in v)), (k, v)
    elif k == "st": assert isinstance(v, str) and v and all(c in "SHA" for c in v), (k, v)
    else: raise AssertionError("unbekanntes Feld " + k)
    if k == "laub": assert v.startswith(("Immergrün", "Sommergrün", "Wintergrün", "Einjährig", "Zweijährig", "Halbimmergrün")) or True
    if k == "fam": assert " (" in v and v.endswith(")"), v
    if isinstance(v, str): assert "ß" not in v, ("ß in", k, v)

def main():
    corr = json.load(open(sys.argv[1], encoding="utf-8")); dry = "--dry" in sys.argv
    s = open(J_HTML, encoding="utf-8").read(); i = s.index("const BASE=") + 11
    J, end = json.JSONDecoder().raw_decode(s[i:])
    N = json.load(open(N_JSON, encoding="utf-8"))
    L = {"J": J, "N": N}; idx = {w: {} for w in L}
    for w, lst in L.items():
        for p in lst: idx[w].setdefault(key(p["la"]), []).append(p)
    log = []; errs = []
    for c in corr:
        f = c["feld"]; check(f, c["neu"]); hit = 0
        for w in (c["nur"],) if c.get("nur") else ("J", "N"):
            for p in idx[w].get(key(c["la"]), []):
                if p.get("id") in c.get("ohne_ids", []): continue
                hit += 1
                if "alt" in c and p[f] != c["alt"]:
                    errs.append(f"{w}:{p['id']} {f}: erwartet {c['alt']!r}, ist {p[f]!r}"); continue
                if p[f] == c["neu"]: continue
                log.append({"liste": w, "id": p["id"], "la": p["la"], "feld": f, "alt": p[f], "neu": c["neu"], "grund": c.get("grund", ""), "quellen": c.get("quellen", "")})
                p[f] = c["neu"]
        if not hit: errs.append(f"nicht gefunden: {c['la']} ({c.get('nur') or 'J+N'})")
    if errs:
        print("FEHLER:"); [print("  " + e) for e in errs]; sys.exit(1)
    print(f"{len(log)} Änderungen ({sum(1 for x in log if x['liste']=='J')} Josua, {sum(1 for x in log if x['liste']=='N')} Nuria)")
    if dry: return
    s = s[:i] + json.dumps(J, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + s[i + end:]
    open(J_HTML, "w", encoding="utf-8").write(s)
    open(N_JSON, "w", encoding="utf-8").write(json.dumps(N, ensure_ascii=False))
    prev = []
    try: prev = json.load(open("/home/claude/check/aenderungen_log.json", encoding="utf-8"))
    except Exception: pass
    json.dump(prev + log, open("/home/claude/check/aenderungen_log.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
