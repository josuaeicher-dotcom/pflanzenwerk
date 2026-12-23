"""Vergleicht Titel und Beschreibung (Wikimedia Commons) jedes ausgesuchten Fotos in kulturfotos.json mit dem Pflanzennamen und listet, was man sich nochmals anschauen soll:
  unsicher  der Text sagt selber «unknown», «probably», «sp.» …
  andere    eine andere Art derselben Gattung ist genannt
  sorte     die Pflanze ist eine Sorte ('…'), der Text nennt diese Sorte nicht
  mehrere   im Text kommen auch andere Gattungen vor (Mischbepflanzung)
Nach jeder neuen Fotorunde laufen lassen, Falsches in nachkontrolle.json unter «raus» eintragen und bauen.py aufrufen.
Aufruf: python3 werkzeug/fotos/pruefen.py [unsicher|andere|sorte|mehrere]"""
import json, glob, re, sys, os, unicodedata, urllib.parse
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(D, "..", ".."); NURIA = os.path.join(REPO, "..", "https-nuria-willi-pflanzenwerk")
L = lambda f: json.load(open(f, encoding="utf-8"))
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c)).replace("_", " ")
name = lambda s: re.sub(r"\s+", " ", re.sub(r"(^|\s)[x×]\s+|×", " ", s.lower())).strip()
TEXT = {}
def dazu(la, x): TEXT.setdefault((la, urllib.parse.unquote(re.search(r"/commons/(?:thumb/)?([0-9a-f]/[0-9a-f]{2}/[^/?]+)", x[1])[1])), (x[0], x[-1]))
r1, r2 = L(D + "/daten/runde1.json")["aus"], L(D + "/daten/runde2.json")
for f in sorted(glob.glob(D + "/daten/runde[3-9].json")):
    for la, *x in L(f)["liste"]: dazu(la, x)
for la, *x in r2["aus3"]: dazu(la, x)
for R in (r2["aus"], r1):
    for la, X in R.items():
        for x in X: dazu(la, x)
def grund(f):
    s = open(f, encoding="utf-8").read(); return json.JSONDecoder().raw_decode(s[s.find("const BASE=") + 11:])[0]
P = {}
for p in grund(REPO + "/index.html") + (grund(NURIA + "/index.html") if os.path.exists(NURIA) else []) + L(REPO + "/katalog.json")["p"]: P.setdefault(name(p["la"]), p)
GATTUNG = {n.split(" ")[0].split("-")[0] for n in P if len(n.split(" ")[0]) > 4}
UNSICHER = re.compile(r"unknown|unidentif|unbekannt|probab|possibl|perhaps|maybe|wahrscheinlich|vermutlich|\(\?\)|\w\?(\s|$)|\bsp\.", re.I)
WORT = {"cultivar", "cultivars", "hybrid", "hybrids", "hybrida", "hybride", "flower", "flowers", "plant", "plants", "species", "from", "with", "leaves", "growing", "potted", "tree", "trees", "variety", "varieties", "bulbs", "house", "family"}
nur, n = sys.argv[1:2], {}
def zeig(was, la, art, t, d, mehr=""):
    n[was] = n.get(was, 0) + 1
    if not nur or nur == [was]: print(f"{was:9}{la} [{art}] {mehr}{t[:95]} | {d[:140]}")
for la, X in L(REPO + "/kulturfotos.json")["f"].items():
    w = name(la).replace("'", "").split(" "); gen = w[0].split("-")[0]; art = w[1] if len(w) > 1 else ""; so = re.search(r"['’‘](.+?)['’‘]\s*$", la)
    bekannt = fold(" ".join([la] + (P.get(name(la), {}).get("syn") or []) + (P.get(name(la), {}).get("am") or [])))
    for x in X:
        t, d = TEXT[(la, x[0])]; s = fold(t + " " + d)
        if UNSICHER.search(re.sub(r"https?:\S+", "", t + " " + d)): zeig("unsicher", la, x[4], t, d)
        a = [m for m in dict.fromkeys(re.findall(r"\b" + re.escape(gen) + r"\s+(?:x\s+|×\s+)?([a-z]{5,})", s)) if m not in WORT and m not in bekannt]
        if a and not (len(art) > 3 and art in s): zeig("andere", la, x[4], t, d, f"← {', '.join(a[:3])}: ")
        if so and fold(so[1]).replace(" ", "") not in s.replace(" ", ""): zeig("sorte", la, x[4], t, d)
        g = [y for y in GATTUNG if y != gen and y not in bekannt and re.search(r"\b" + y + r"\b", s[:300])]
        if g: zeig("mehrere", la, x[4], t, d, f"← {', '.join(g[:3])}: ")
print(", ".join(f"{k}: {v}" for k, v in n.items()))
