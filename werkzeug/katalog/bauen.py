#!/usr/bin/env python3
"""Pflanzen-Katalog und offizielle Listen bauen.

Aufruf (im Repo-Ordner): python3 werkzeug/katalog/bauen.py <Josuas Repo> <Nurias Repo>

Macht drei Dinge, immer für beide Seiten gleich und beliebig oft wiederholbar:
1. Grundlisten (BASE in index.html): Erkennungsmerkmale («erk») und fehlende deutsche Namen der offiziellen Liste eintragen.
2. katalog.json: fertige Steckbriefe aller Pflanzen beider Grundlisten und der neuen (neu_*.txt). Die Seite lädt sie erst, wenn man sie braucht.
3. Die Namen der offiziellen Listen (amtlich_*.txt) als kurzer Block /*LJ-DATEN*/ … /*/LJ-DATEN*/ in index.html.

Quellen der Namen: Pflanzenlisten Gärtner/in EFZ (Gartenbauschule Oeschberg, Version 22_01). Übernommen sind nur die Namen;
Steckbriefe und Merkmale sind eigene Texte."""
import glob, hashlib, json, os, re, sys, unicodedata
HIER = os.path.dirname(os.path.abspath(__file__))
FELDER = ["la", "de", "syn", "fam", "typ", "tags", "hoehe", "farben", "bluete", "laub", "st", "boden", "verw", "bes", "erk"]
# Praktisch die gleiche Pflanze unter anderem Namen: zählt als «hast du schon» (offizieller Name -> Namen in den Listen)
GLEICH = {
    "Hamamelis × intermedia": ["Hamamelis mollis"],
    "Weigela 'Bristol Ruby'": ["Weigela Cultivars", "Weigela florida"],
    "Anemone × hybrida 'Honorine Jobert'": ["Eriocapitella japonica", "Eriocapitella hupehensis", "Anemone hupehensis", "Anemone japonica"],
    "Crocus vernus": ["Crocus Hybriden"],
    "Fittonia albivenis": ["Fittonia verschaffeltii"],
    "Schefflera arboricola": ["Heptapleurum arboricola"],
    "Senecio cineraria": ["Jacobaea maritima"],
    "Sedum 'Herbstfreude'": ["Hylotelephium 'Herbstfreude'"],
    "Cleome hassleriana": ["Cleome houtteana", "Cleome spinosa", "Tarenaya hassleriana"],
    "Pelargonium Zonale-Gruppe": ["Pelargonium × hortorum"],
    "Yucca elephantipes": ["Yucca gigantea"],
    "Dicentra spectabilis": ["Lamprocapnos spectabilis"],
    "Rosmarinus officinalis": ["Salvia rosmarinus"],
    "Solanum jasminoides": ["Solanum laxum"],
    "Plectranthus scutellarioides": ["Coleus scutellarioides", "Solenostemon scutellarioides"],
    "Iresine herbstii": ["Iresine diffusa"],
    "Gaura lindheimeri": ["Oenothera lindheimeri"],
    "Helenium Cultivars": ["Helenium × cultorum"],
    "Aquilegia Cultivars": ["Aquilegia vulgaris"],
    "Lupinus Cultivars": ["Lupinus polyphyllus"],
    "Nymphaea Cultivars": ["Nymphaea alba", "Nymphaea lotus"],
    "Primula Cultivars": ["Primula vulgaris", "Primula acaulis"],
    "Perovskia atriplicifolia": ["Salvia yangii"],
    "Mahonia aquifolium": ["Berberis aquifolium"],
    "Scaevola saligna": ["Scaevola aemula"],
    "Chrysanthemum × grandiflorum": ["Chrysanthemum × morifolium", "Chrysanthemum indicum"],
    "Petunia × atkinsiana": ["Petunia × hybrida"],
    "Verbena Cultivars": ["Verbena × hybrida"],
    "Dahlia Cultivars": ["Dahlia × hortensis", "Dahlia pinnata"],
    "Gazania Cultivars": ["Gazania rigens", "Gazania splendens"],
    "Narcissus Gruppen": ["Narcissus pseudonarcissus"],
    "Tulipa Gruppen": ["Tulipa gesneriana"],
    "Aster Dumosus-Gruppe": ["Symphyotrichum dumosum"],
    "Lamiastrum galeobdolon 'Florentinum'": ["Lamium galeobdolon"],
    "Leontopodium alpinum": ["Leontopodium nivale"],
    "Lycopersicon esculentum var. esculentum": ["Solanum lycopersicum"],
    "Sansevieria trifasciata": ["Dracaena trifasciata"],
    "Anemone × hybrida": ["Anemone × hybrida 'Honorine Jobert'", "Eriocapitella japonica", "Eriocapitella hupehensis", "Anemone hupehensis", "Anemone japonica"],
    "Bergenia Cultivars": ["Bergenia 'Oeschberg'", "Bergenia cordifolia", "Bergenia crassifolia"],
    "Campanula portenschlagiana": ["Campanula portenschlagiana 'Get Me'"],
    "Carex oshimensis 'Evergold'": ["Carex hachijoensis 'Evergold'"],
    "Carex morrowii 'Variegata'": ["Carex morrowii"],
    "Carlina acaulis subsp. simplex": ["Carlina acaulis"],
    "Pennisetum alopecuroides": ["Pennisetum alopecuroides 'Hameln'"],
    "Trollius europaeus 'Superbus'": ["Trollius europaeus"],
}
# Deutscher Hauptname wie in der offiziellen Liste; der alte bleibt als weiterer Name und zählt weiter als richtig
DE_NEU = {"Dianthus barbatus": "Bart-Nelke", "Rosa canina": "Hunds-Rose", "Miscanthus sinensis": "Chinaschilf"}

def norm(s):
    """Wie ljNorm auf der Seite."""
    s = unicodedata.normalize("NFD", str(s or "").lower().replace("ß", "ss"))
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[‘’´`\"]", "'", s)
    s = re.sub(r"(^|\s)[x×](?=\s)", r"\1", s).replace("×", " ")
    s = re.sub(r"\bssp\.", "subsp.", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[ -](cultivars?|hybriden|gruppen|sorten)$", " cultivars", s)
    return re.sub(r"-gruppe$", "", s)
def zeilen(muster):
    for f in sorted(glob.glob(os.path.join(HIER, muster))):
        for i, z in enumerate(open(f, encoding="utf-8"), 1):
            z = z.rstrip("\n")
            if z and not z.startswith("# "): yield os.path.basename(f), i, z

def base_von(html):
    i = html.index("const BASE=") + len("const BASE=")
    d, n = json.JSONDecoder().raw_decode(html[i:])
    return d, i, i + n
def const_von(html, name):
    i = html.index("const %s=" % name) + len("const %s=" % name)
    return json.JSONDecoder().raw_decode(html[i:])[0]
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))

def lies_merkmale():
    M, V = {}, []
    for f, i, z in zeilen("merkmale_*.txt"):
        if "|" in z:
            la, t = z.split("|", 1); k = norm(la)
            assert k not in M, "doppelt: " + la
            assert 30 <= len(t) <= 190, f"{f}:{i} Länge {len(t)}: {la}"
            M[k] = t.strip()
        else:
            la, von = z.split("=", 1); V.append((norm(la), von))
    return M, V
def lies_neu(fam_de, KONST):
    out = []
    for f, i, z in zeilen("neu_*.txt"):
        s = z.split("|"); assert len(s) == 15, f"{f}:{i} hat {len(s)} Spalten"
        la, de, syn, fam, typ, tags, hoehe, farben, bl, laub, st, boden, verw, bes, erk = [x.strip() for x in s]
        assert fam in fam_de, f"{f}:{i} Familie {fam} ohne deutschen Namen"
        assert typ in KONST["typen"], f"{f}:{i} typ {typ}"
        tg = [x for x in tags.split(";") if x]; assert all(x in KONST["tags"] for x in tg), f"{f}:{i} {tg}"
        fa = [x for x in farben.split(";") if x]; assert all(x in KONST["farben"] for x in fa), f"{f}:{i} {fa}"
        b = [int(x) for x in bl.split("-")] if bl else None; assert b is None or (len(b) == 2 and all(1 <= x <= 12 for x in b)), f"{f}:{i} {bl}"
        assert re.match(r"^(Immergrün|Sommergrün|Wintergrün|Halbimmergrün)", laub), f"{f}:{i} laub"
        assert re.fullmatch(r"S?H?A?", st) and st, f"{f}:{i} st {st}"
        assert "ß" not in z and "?" not in z, f"{f}:{i} ß oder ?"
        assert 30 <= len(erk) <= 190, f"{f}:{i} Merkmal {len(erk)}"
        kid = re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", "".join(c for c in unicodedata.normalize("NFD", la.lower().replace("×", "x")) if not unicodedata.combining(c)))).strip("-")
        out.append(dict(id=kid, la=la, de=de, syn=[x for x in syn.split(";") if x], fam=f"{fam} ({fam_de[fam]})", typ=typ, tags=tg, hoehe=hoehe, farben=fa, bluete=b, laub=laub, st=st, boden=boden, verw=verw, bes=bes, erk=erk))
    return out
def lies_amtlich():
    """[(Schlüssel, Titel, [(Gruppe, [Namen])])]"""
    L1 = {}
    for f, i, z in zeilen("amtlich_lj1.txt"): g, la = z.split("|"); L1.setdefault(g, []).append(la)
    aus = [("1", "1. Lehrjahr", list(L1.items()))]
    for datei, k, titel in (("amtlich_zier.txt", "z", "Zierpflanzen"), ("amtlich_stauden.txt", "s", "Stauden"), ("amtlich_galabau.txt", "g", "Garten- und Landschaftsbau")):
        if not os.path.exists(os.path.join(HIER, datei)): continue
        G, gr = {}, ""
        for f, i, z in zeilen(datei):
            if z.startswith("#"): gr = z[1:]; continue
            G.setdefault(gr, []).append(z.split("|", 1)[1])
        aus.append((k, titel, [x for g, N in G.items() for x in geteilt(g, N)]))
    return aus
def geteilt(g, N, gross=110, ziel=70):
    """Eine Gruppe mit mehr als «gross» Pflanzen wird nach Anfangsbuchstaben in etwa gleich grosse Teile zerlegt: «Stauden A bis C»."""
    if len(N) <= gross: return [(g, N)]
    B = {}
    for la in sorted(N, key=lambda x: norm(x)): B.setdefault(norm(la)[0].upper(), []).append(la)
    B = list(B.items()); teile = max(2, round(len(N) / ziel)); aus = []
    while B:
        soll = sum(len(x) for _, x in B) / teile; T = [B.pop(0)]
        while B and teile > 1 and abs(sum(len(x) for _, x in T) + len(B[0][1]) - soll) <= abs(sum(len(x) for _, x in T) - soll): T.append(B.pop(0))
        if teile == 1: T += B; B = []
        teile = max(1, teile - 1)
        aus.append((f"{g} {T[0][0]}" + (f" bis {T[-1][0]}" if len(T) > 1 else ""), [la for _, x in T for la in x]))
    return aus

def main(pj, pn):
    H = {p: open(os.path.join(p, "index.html"), encoding="utf-8").read() for p in (pj, pn)}
    hj = H[pj]
    fam_de = dict(const_von(hj, "AI_DATA")["fam"])
    fam_zusatz = json.load(open(os.path.join(HIER, "familien.json"), encoding="utf-8"))
    for k, v in fam_zusatz.items(): fam_de.setdefault(k, v)
    liste = lambda n: json.loads(re.search(r"const %s=(\[[^\]]*\]);" % n, hj).group(1))
    KONST = {"typen": liste("TYPEN"), "tags": liste("TYPEN") + liste("FLOR_T") + liste("VERW"), "farben": re.findall(r'(\w+):\["#', re.search(r"const COL=\{.*?\};", hj).group(0))}
    B = {p: base_von(H[p])[0] for p in H}
    for p in H:
        for x in B[p]:
            m = re.match(r"^(\w+aceae) \((.+)\)$", x["fam"])
            if m: fam_de.setdefault(m.group(1), m.group(2))
    M, V = lies_merkmale(); neu = lies_neu(fam_de, KONST)
    for x in neu: M.setdefault(norm(x["la"]), x["erk"])
    for k, von in V:
        assert norm(von) in M, "Verweis ohne Ziel: " + von
        M[k] = M[norm(von)]
    namen = {}
    for f, i, z in zeilen("namen_amtlich.txt"): la, n = z.split("|"); namen[norm(la)] = n.split(";")
    dn = lambda s: re.sub(r"[^a-zäöü]", "", s.lower())
    ohne = set()
    for p in H:
        for x in B[p]:
            k = norm(x["la"])
            if k in M: x["erk"] = M[k]
            else: ohne.add(x["la"])
            neu_de = DE_NEU.get(x["la"])
            if neu_de and x["de"] != neu_de: x["syn"] = [x["de"]] + [s for s in x["syn"] if dn(s) != dn(neu_de)]; x["de"] = neu_de
            hat = {dn(s) for s in [x["de"]] + x["syn"]}
            for n in namen.get(k, []):
                if dn(n) not in hat: x["syn"].append(n); hat.add(dn(n))
            if x.get("orig", 0) is None:      # Reihenfolge der Felder: erk vor orig
                x["orig"] = x.pop("orig")
    assert not ohne, "ohne Merkmale: " + ", ".join(sorted(ohne))
    # Katalog: Josuas Grundliste, dann Nurias, dann die neuen; jede Pflanze einmal
    kat, da, ids = [], {}, set()
    for quelle in (B[pj], B[pn], neu):
        for x in quelle:
            k = norm(x["la"])
            if k in da: continue
            e = {"id": x["id"]}; e.update({f: x.get(f) for f in FELDER}); e["la"] = re.sub(r"\sx\s", " × ", e["la"])
            assert e["id"] not in ids, "id doppelt: " + e["id"]
            ids.add(e["id"]); da[k] = e; kat.append(e)
    # offizielle Namen im Katalog finden
    syn = {}
    LS = {}
    for p in H: LS.update(const_von(H[p], "LSYN"))
    for e in kat:
        L = LS.get(e["la"]) or LS.get(e["la"].replace(" × ", " x ")) or {}
        for n in [s for s in e["syn"] if re.match(r"^[A-Z][a-z]+ [a-z×']", s)] + ([L["g"]] if L.get("g") else []) + (L.get("s") or []): syn.setdefault(norm(n), e)
    AM = lies_amtlich(); fehlt = []; alle = set()
    for k, titel, G in AM:
        for g, N in G:
            for la in N:
                n = norm(la); alle.add(n)
                e = da.get(n) or next((da[norm(x)] for x in GLEICH.get(la, []) if norm(x) in da), None) or syn.get(n)
                if not e: fehlt.append(titel + ": " + la); continue
                if norm(e["la"]) != n: e.setdefault("am", []); e["am"] += [la] if la not in e["am"] else []
    assert not fehlt, "Offizielle Pflanzen ohne Steckbrief:\n" + "\n".join(fehlt)
    kat.sort(key=lambda e: norm(e["la"]))
    for e in kat:
        for f in ("syn", "tags", "farben"):
            if not e[f]: del e[f]
        if e["bluete"] is None: del e["bluete"]
    # Auf den Seiten stehen Verweise auf diese ids ({kat:"id"}): eine id darf nie verschwinden
    try: alt = {x["id"] for x in json.load(open(os.path.join(pj, "katalog.json"), encoding="utf-8"))["p"]}
    except FileNotFoundError: alt = set()
    assert alt <= ids, "Diese ids fehlen im neuen Katalog, es gibt aber vielleicht schon Verweise darauf: " + ", ".join(sorted(alt - ids))
    stand = hashlib.sha1(js(kat).encode()).hexdigest()[:10]
    text = js({"v": 1, "h": stand, "p": kat})
    # Weitere lateinische Namen aus den eigenen Steckbriefen zählen auf der Seite auch als «hast du schon» (z. B. Hylotelephium spectabile)
    GL = {k: list(v) for k, v in GLEICH.items() if norm(k) in alle}
    for e in neu:
        k = next((la for _, _, G in AM for _, N in G for la in N if norm(la) == norm(e["la"])), None)
        if not k: continue
        for s in e["syn"]:
            if re.match(r"^[A-Z][a-z]+ (× )?[a-z]", s) and norm(s) not in alle and norm(s) not in {norm(x) for x in GL.get(k, [])}: GL.setdefault(k, []).append(s)
    # Block für die Seite: Listen als Texte, damit es klein bleibt
    block = "const KAT_V=" + js(stand) + ";\nconst LJ_L=[" + ",".join(js([k, titel] + [[g, "|".join(N)] for g, N in G]) for k, titel, G in AM) + "];\nconst LJ_GLEICH=" + js(GL) + ";"
    for p in H:
        h = H[p]; _, a, b = base_von(h); h = h[:a] + js(B[p]) + h[b:]
        m = re.search(r"/\*LJ-DATEN\*/.*?/\*/LJ-DATEN\*/", h, re.S)
        if m: h = h[:m.start()] + "/*LJ-DATEN*/\n" + block + "\n/*/LJ-DATEN*/" + h[m.end():]
        else: print("Hinweis:", p, "hat noch keinen Block /*LJ-DATEN*/")
        open(os.path.join(p, "index.html"), "w", encoding="utf-8").write(h)
        open(os.path.join(p, "katalog.json"), "w", encoding="utf-8").write(text)
    print(f"ok: {len(kat)} Steckbriefe im Katalog ({len(text.encode())} Bytes), {len(neu)} neue, Listen: " + ", ".join(f"{t} {sum(len(N) for _, N in G)}" for _, t, G in AM))
if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(*sys.argv[1:])
