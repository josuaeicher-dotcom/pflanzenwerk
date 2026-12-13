import json, re, sys, collections
pfad = sys.argv[1]
s = open(pfad).read()
i = s.index("const BASE=") + len("const BASE=")
B, _ = json.JSONDecoder().raw_decode(s[i:])
TYPEN = ["Nadelgehölz","Baum","Strauch","Kletterpflanze","Staude","Gras/Farn","Zwiebel/Knolle","Kraut/Gemüse","Beet-/Balkonpflanze","Kübelpflanze","Zimmerpflanze","Sukkulente","Wasserpflanze","Wildpflanze"]
TAGS = TYPEN + ["Frühlingsflor","Sommerflor","Herbstflor","Heckenpflanze","Bodendecker","Steingarten","Teich-/Uferpflanze","Grabbepflanzung","Gewürzpflanze","Heilpflanze","Schnittblume","Bienenweide","Vogelgehölz","Duftpflanze"]
FARBEN = ["weiss","gelb","orange","rosa","rot","violett","blau","gruen","braun"]
prob = collections.defaultdict(list)
famde = collections.defaultdict(set)
for p in B:
    n = p["la"]
    if p["typ"] not in TYPEN: prob[n].append("typ " + p["typ"])
    for t in p["tags"]:
        if t not in TAGS: prob[n].append("tag " + t)
    for f in p["farben"]:
        if f not in FARBEN: prob[n].append("farbe " + f)
    b = p["bluete"]
    if b is not None and not (isinstance(b, list) and len(b) == 2 and all(isinstance(x, int) and 1 <= x <= 12 for x in b)): prob[n].append("bluete %r" % (b,))
    if b is None and p["farben"]: prob[n].append("Farben ohne Blütezeit")
    if b is not None and not p["farben"]: prob[n].append("Blütezeit ohne Farbe")
    if not re.fullmatch(r"[SHA]+", p["st"] or ""): prob[n].append("st %r" % p["st"])
    if not re.match(r"(Immergrün|Sommergrün|Wintergrün|Halbimmergrün)", p["laub"] or ""): prob[n].append("laub %r" % p["laub"][:40])
    m = re.fullmatch(r"([A-Z][a-z]+) \((.+)\)", p["fam"] or "")
    if not m: prob[n].append("fam %r" % p["fam"])
    else: famde[m.group(1)].add(m.group(2))
    for k in ["de", "hoehe", "boden", "verw"]:
        if not (p[k] or "").strip(): prob[n].append("leer " + k)
    if "×" not in (p["hoehe"] or "") and p["hoehe"]: prob[n].append("hoehe ohne ×: " + p["hoehe"])
    if "?" in json.dumps(p, ensure_ascii=False): prob[n].append("enthält ?")
    if p["de"] in p["syn"]: prob[n].append("syn = de")
for f, d in famde.items():
    if len(d) > 1: prob["FAMILIE " + f].append("verschiedene deutsche Namen: %s" % d)
dup = [k for k, v in collections.Counter(p["la"] for p in B).items() if v > 1] + [k for k, v in collections.Counter(p["de"] for p in B).items() if v > 1]
print(len(B), "Pflanzen;", "doppelt:", dup)
for k, v in prob.items(): print(k, "→", "; ".join(v))
