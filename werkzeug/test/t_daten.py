"""Test: Format der Pflanzendaten auf allen 4 Seiten (nach dem Bauen).
Aufruf: python3 werkzeug/test/t_daten.py <Josua-Repo> <Nuria-Repo> <Josuas Claude-HTML>"""
import json, re, sys, collections
J, N, JC = sys.argv[1:4]
SEITEN = {"Josua": J + "/index.html", "Nuria": N + "/index.html", "Josua-Claude": JC, "Nuria-Claude": N + "/werkzeug/claude_index.html"}
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
for name, f in SEITEN.items():
    s = open(f, encoding="utf-8").read(); i = s.index("const BASE=")
    B, _ = json.JSONDecoder().raw_decode(s[i + 11:])
    g = lambda n: json.loads(re.search(r"const %s=(\[[^\]]*\]);" % n, s).group(1))
    erlaubt = set(g("TYPEN")) | set(g("VERW")) | set(g("FLOR_T"))
    col = re.search(r"const COL=\{.*?\};", s, re.S).group(0)
    F = collections.defaultdict(list)
    ids = collections.Counter(p["id"] for p in B)
    for p in B:
        if ids[p["id"]] > 1: F["doppelte id"].append(p["id"])
        if p["typ"] not in g("TYPEN"): F["Typ unbekannt"].append(p["id"])
        if any(t not in erlaubt for t in p["tags"]): F["Merkmal unbekannt"].append(p["id"])
        if p["de"] in p["syn"] or len(set(p["syn"])) != len(p["syn"]): F["deutscher Name doppelt in Synonymen"].append(p["id"])
        if any(not re.search(r'["\s{,]%s["\s]*:' % re.escape(c), col) for c in p["farben"]): F["Farbe unbekannt"].append(p["id"])
        if any(isinstance(v, str) and (v != v.strip() or "  " in v or "<" in v) for v in p.values()): F["Leerzeichen/HTML"].append(p["id"])
        if not re.fullmatch(r"[A-Z][a-z]+ \(.+\)", p["fam"]): F["Familie ohne deutschen Namen"].append(p["id"])
        b = p["bluete"]
        if b is not None and not (len(b) == 2 and all(isinstance(x, int) and 1 <= x <= 12 for x in b)): F["Blütezeit"].append(p["id"])
        if not re.search(r"\d", p["hoehe"]): F["Höhe ohne Zahl"].append(p["id"])
    links = re.findall(r'<link rel="preconnect"[^>]*>', s[:20000])
    ok(len(links) == len(set(links)), f"{name}: Seitenkopf ohne doppelte Vorab-Verbindungen")
    ok(not F, f"{name}: {len(B)} Pflanzen sauber" + ("" if not F else " – " + "; ".join(f"{k}: {', '.join(v[:5])}" for k, v in F.items())))
print("FEHLER %d" % fails if fails else "ALLE OK")
sys.exit(1 if fails else 0)
