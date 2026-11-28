#!/usr/bin/env python3
"""Baut korrekturen.json (für apply.py) aus einer gut lesbaren Liste von Änderungen.
Arten: neu (ganzer Wert), ersetze [alt, neu] (Textstück), anhaengen (Text mit «; » anhängen), vorne (Text mit «; » davor).
"""
import json, unicodedata

J_HTML = "/root/pf/index.html"
N_JSON = "/home/claude/https-nuria-willi-pflanzenwerk/werkzeug/nuria_base.json"

def key(la):
    return unicodedata.normalize("NFD", la.lower()).encode("ascii", "ignore").decode().replace("×", "x").strip()

s = open(J_HTML, encoding="utf-8").read(); i = s.index("const BASE=") + 11
J, _ = json.JSONDecoder().raw_decode(s[i:])
N = json.load(open(N_JSON, encoding="utf-8"))
L = {"J": J, "N": N}

Q = {
 "foc": "Flora of China (eFloras/iPlant), worldfloradb.net",
 "gnv": "13 Namen-Datenbanken über Global Names Verifier (POWO/WCVP, WFO, COL, GBIF, GRIN, ITIS, Tropicos, IPNI …)",
 "wiki": "Wikipedia DE/EN/FR/IT/NL",
 "inat": "iNaturalist (Blüh-Beobachtungen Europa)",
 "bfr": "BfR-Giftpflanzenliste 2021 (Bundesanzeiger)",
 "tox": "Tox Info Suisse (Liste harmloser Pflanzen)",
}
C = []
def add(la, feld, nur=None, grund="", quellen="", **kw):
    C.append(dict(la=la, feld=feld, nur=nur, grund=grund, quellen=quellen, **kw))

# ---------- 1. Offene Fragezeichen und unsichere Angaben ----------
add("Kalanchoe ceratophylla", "hoehe", nur="J", neu="20–100 cm", grund="Angabe fehlte («?»)", quellen=Q["foc"])
add("Kalanchoe ceratophylla", "laub", nur="J", neu="Immergrün, sukkulent, Blätter fiederlappig mit schmalen, fein gesägten Abschnitten", grund="unsicher («?»)", quellen=Q["foc"])
add("Kalanchoe ceratophylla", "farben", nur="J", neu=["gelb"], grund="fehlte", quellen=Q["foc"])
add("Kalanchoe ceratophylla", "bluete", nur="J", neu=[3, 3], grund="fehlte", quellen=Q["foc"])
add("Kalanchoe ceratophylla", "bes", nur="J", neu="Heimat: Südchina, Taiwan, Indien und Südostasien; in China Zier- und Heilpflanze; kein gebräuchlicher deutscher Name", grund="Platzhaltertext mit Verweis auf iGarten ersetzt", quellen=Q["foc"] + "; Phytotaxa 698 (2025)")

add("Dracaena reflexa var. angustifolia", "bes", ersetze=["Giftig für Haustiere (Saponine); zugempfindlich; Kopfstecklinge; Name 'Gerandeter Drachenbaum' gilt auch für Dracaena marginata?", "Schwach giftig (Saponine), auch für Haustiere; zugempfindlich; Kopfstecklinge; früher Dracaena marginata"], grund="Dracaena marginata ist dieselbe Pflanze (alter Name); auch für Menschen schwach giftig", quellen="WFO (Synonym D. marginata); NC State Extension")
add("Dracaena reflexa var. angustifolia", "laub", neu="Immergrün, schmal schwertförmig, dunkelgrün mit rötlichem Rand (Sorten auch rosa, weiss oder gelb gestreift)", grund="Rand ist rötlich, nicht gelb (gelb nur bei Sorten)", quellen="NC State Extension; Wikipedia EN")
add("Dracaena reflexa var. angustifolia", "farben", neu=["weiss"], grund="Blüten klein und weiss («grün» war die Blattfarbe)", quellen="NC State Extension")
add("Dracaena reflexa var. angustifolia", "syn", nur="J", neu=["Dracaena marginata", "Madagaskar-Drachenbaum", "Dracaena reflexa", "Pleomele reflexa"], grund="häufigster alter Name ergänzt", quellen="WFO")
add("Dracaena reflexa var. angustifolia", "syn", nur="N", neu=["Dracaena marginata"], grund="häufigster alter Name ergänzt", quellen="WFO")

add("Monstera esqueleto", "bes", nur="J", neu="Giftig (Kalziumoxalat); Kletterpflanze; noch unbeschriebene Art (verwandt mit M. lechleriana), lange fälschlich als M. epipremnoides verkauft; korrekt: Monstera 'Esqueleto'", grund="Frage geklärt", quellen="Aroid Cultivar Registry; Wikipedia EN «Monstera 'Esqueleto'»")
add("Monstera esqueleto", "syn", nur="J", neu=["Monstera 'Esqueleto'", "Monstera epipremnoides"], grund="korrekte Schreibweise ergänzt", quellen="Aroid Cultivar Registry")
add("Alocasia platinum", "bes", nur="J", ersetze=["Blüte selten; Sortenname 'Platinum'?", "Blüte selten; korrekt: Alocasia 'Platinum' (Sorte einer noch unbeschriebenen Art aus Borneo)"], grund="Frage geklärt", quellen="Foliage Factory, Araflora (Händlerangaben)")
add("Monstera deliciosa 'Thai Constellation'", "bes", nur="J", ersetze=["panaschierte Sorte, Sprenkelung gilt als stabil?", "panaschierte Sorte aus Gewebekultur (Thailand), Panaschierung stabil"], grund="Frage geklärt", quellen="Costa Farms; Horticulturae 2023 (MDPI)")
add("Miscanthus sinensis", "bes", nur="J", ersetze=['"Riesen-Chinaschilf" ist meist M. × giganteus?', "«Riesen-Chinaschilf» heisst eigentlich Miscanthus × giganteus, M. sinensis ist das Chinaschilf"], grund="Frage geklärt (deutscher Name aus deiner Liste bleibt)", quellen="EPPO-Datenbank; Gartenjournal")
add("Miscanthus sinensis", "bes", nur="N", ersetze=['; "Riesen-Chinaschilf" ist meist M. × giganteus?', ""], grund="Hinweis betraf nur Josuas deutschen Namen", quellen="EPPO-Datenbank")
add("Dianthus barbatus", "bes", nur="J", ersetze=["Dianthus barbatus heisst üblicherweise Bartnelke, Steinnelke ist eher D. sylvestris?", "üblicher Name Bartnelke, «Stein-Nelke» heisst sonst Dianthus sylvestris"], grund="Frage geklärt (deutscher Name aus deiner Liste bleibt)", quellen="Naturhistorisches Museum Wien (Flora); i-flora; NaturaDB")
add("Dianthus barbatus", "bes", nur="N", ersetze=["; Dianthus barbatus heisst üblicherweise Bartnelke, Steinnelke ist eher D. sylvestris?", ""], grund="Hinweis betraf nur Josuas deutschen Namen", quellen="Naturhistorisches Museum Wien (Flora)")
add("Bougainvillea glabra", "bes", ersetze=["Pflanzensaft kann die Haut reizen?", "Stiche an den Dornen können die Haut reizen, sonst ungiftig"], grund="Frage geklärt", quellen="UC ANR; " + Q["tox"])
add("Ipomoea indica", "bes", nur="J", ersetze=["Samen giftig?", "giftig, besonders die Samen (Lysergsäureamide)"], grund="Frage geklärt", quellen=Q["bfr"] + " (Ipomoea, Kat. 2); Gartenjournal")
add("Begonia Semperflorens-Gruppe", "bes", ersetze=["mehltauanfällig?", "robust, bei Nässe Grauschimmel oder Mehltau möglich"], grund="Frage geklärt", quellen="Gartenjournal")
add("Viola palustris", "bes", nur="J", ersetze=["braucht dauernde Feuchtigkeit; regional selten und gefährdet?", "braucht dauernde Feuchtigkeit (Moore, Sumpfwiesen)"], grund="unsichere Angabe zur Gefährdung entfernt (laut Roter Liste ungefährdet)", quellen="Info Flora (Flora Helvetica); NaturaDB")
add("Aster Dumosus-Gruppe", "bes", nur="N", ersetze=["mehltauanfällig?", "anfällig für Asternwelke, Mehltau möglich"], grund="Frage geklärt", quellen="Gartenjournal")
add("Iresine diffusa", "bes", nur="N", ersetze=["deutscher Name in der Liste stimmt nicht ganz (Eudikotyledonen ist eine Pflanzengruppe)?; ", ""], grund="interne Notiz entfernt", quellen="–")
add("Chamaecyparis obtusa 'Nana Gracilis'", "bes", nur="N", ersetze=["giftig?", "giftig (ätherische Öle, ähnlich wie Thuja)"], grund="Frage geklärt", quellen="BfR-Giftgarten (Lebensbaum/Scheinzypresse); Gartenjournal")
add("Fritillaria imperialis", "bes", nur="N", ersetze=["Zwiebel riecht (soll Wühlmäuse vertreiben?)", "Zwiebel riecht stark (soll Wühlmäuse fernhalten)"], grund="Fragezeichen entfernt", quellen="–")
add("Nymphaea lotus", "bes", nur="N", neu="Tropische Seerose (Tigerlotus) aus Afrika, nicht winterhart: braucht warmes Wasser (über 20 °C), im Winter warm halten; Blüten öffnen sich nachts; auch als Aquarienpflanze", grund="Frage geklärt, Text bezog sich auf winterharte Seerosen", quellen="Wikipedia EN; Gartenjournal; Palmengarten Frankfurt")
add("Nymphaea lotus", "farben", nur="N", neu=["weiss"], grund="Tigerlotus blüht weiss", quellen="Wikipedia EN (white Egyptian lotus)")
add("Nymphaea lotus", "laub", nur="N", neu="Immergrün bei Wärme, Schwimmblätter rundlich, Rand gezähnt", grund="tropische Art, Blattrand gezähnt", quellen="Wikipedia EN (Synonym N. dentata)")
add("Physalis alkekengi var. franchetii", "bes", nur="N", ersetze=["giftig ausser reife Beere?", "Blätter und unreife Früchte schwach giftig, nur vollreife Beeren essbar"], grund="Frage geklärt", quellen="Gartenjournal; t-online")
add("Cotinus coggygria 'Royal Purple'", "bes", nur="N", ersetze=["giftig?", "alle Teile leicht giftig"], grund="Frage geklärt", quellen="NaturaDB")
add("Juniperus procumbens 'Nana'", "bes", nur="N", ersetze=["giftig?", "giftig wie die meisten Wacholder (nur Beeren des Gemeinen Wacholders essbar)"], grund="Frage geklärt", quellen="NaturaDB; Gartenjournal")
add("Anemone coronaria", "bes", nur="N", ersetze=["nicht winterhart?", "bedingt winterhart: in milden Lagen mit Reisig schützen, sonst Knollen im Herbst ausgraben"], grund="Frage geklärt", quellen="Gartenjournal")
add("Carex brunnea 'Variegata'", "bes", nur="N", ersetze=["Winterhärte begrenzt?", "bedingt winterhart (bis etwa –10 °C)"], grund="Frage geklärt", quellen="RHS (Winterhärte H4)")
add("Cissus alata", "bes", nur="N", ersetze=["heute Cissus rhombifolia?", "früher Cissus rhombifolia (Königswein)"], grund="umgekehrt: Cissus alata ist der gültige Name", quellen="POWO; WFO; GRIN")
add("Cissus alata", "syn", nur="N", neu=["Cissus rhombifolia", "Königswein"], grund="alter Name ergänzt", quellen="POWO; WFO")
add("Muehlenbeckia complexa", "bes", nur="N", ersetze=["leicht winterhart?", "nicht zuverlässig winterhart (nur leichter Frost bis etwa –5 °C), hell und frostfrei überwintern"], grund="Frage geklärt", quellen="RHS (H3); Gartenjournal")
add("Punica granatum", "bes", nur="N", ersetze=["bis etwa –10 °C?", "bedingt winterhart (je nach Sorte bis etwa –10 bis –15 °C), im Kübel kühl und frostfrei überwintern"], grund="Frage geklärt", quellen="Gartenjournal; Händlerangaben zu Sorten")
add("Solanum melongena", "bes", nur="N", ersetze=["Früchte roh leicht giftig?", "Früchte nicht roh essen; Blätter und Blüten giftig (Solanin)"], grund="Frage geklärt", quellen="PharmaWiki (CH); Stiftung Warentest; Apotheken Umschau")

# ---------- 2. Falsche Angaben zu Namen (Hinweise im Text) ----------
add("Oenothera lindheimeri", "bes", nur="N", ersetze=["Heute Gaura lindheimeri", "Früher Gaura lindheimeri"], grund="umgekehrt: Oenothera lindheimeri ist der gültige Name", quellen=Q["gnv"])
add("Oenothera lindheimeri", "syn", nur="N", neu=["Gaura lindheimeri"], grund="alter Name ergänzt", quellen=Q["gnv"])
add("Leucophyta brownii", "bes", nur="N", ersetze=["heute Calocephalus brownii", "auch Calocephalus brownii genannt"], grund="Leucophyta brownii ist bei POWO, WFO und GRIN der gültige Name", quellen=Q["gnv"])
add("Dracaena braunii", "bes", nur="N", ersetze=["heute Dracaena sanderiana", "auch Dracaena sanderiana genannt"], grund="Dracaena braunii ist überall gültig, D. sanderiana gilt teils als Synonym", quellen=Q["gnv"])
add("Scaevola saligna", "bes", nur="N", ersetze=["heute Scaevola aemula", "die Balkon-Fächerblume ist meist Scaevola aemula"], grund="S. aemula ist kein neuer Name für S. saligna, sondern die übliche Balkonart", quellen=Q["gnv"] + "; Wikipedia DE")

# ---------- 3. Familien: deutscher Name einheitlich ----------
add("Allium schoenoprasum", "fam", neu="Amaryllidaceae (Amaryllisgewächse)", grund="«Lauchgewächse» ist die alte Familie Alliaceae", quellen="Wikidata; Wikipedia DE; APG IV")
for la in ["Schefflera arboricola", "Fatsia japonica", "Schefflera actinophylla", "Schefflera elegantissima"]:
    add(la, "fam", nur="N", neu="Araliaceae (Araliengewächse)", grund="gleich wie Efeu in derselben Liste", quellen="Wikidata; Wikipedia DE")
for la in ["Hemerocallis Cultivars", "Haworthia attenuata var. attenuata", "Phormium tenax"]:
    add(la, "fam", nur="N", neu="Asphodelaceae (Affodillgewächse)", grund="«Grasbaumgewächse» ist die alte Familie Xanthorrhoeaceae", quellen="Wikidata; Wikipedia DE; APG IV")
add("Mahonia aquifolium", "fam", nur="N", neu="Berberidaceae (Berberitzengewächse)", grund="üblicher deutscher Name, wie bei Josua", quellen="Wikidata; Wikipedia DE")
add("Ribes sanguineum", "fam", neu="Grossulariaceae (Stachelbeergewächse)", grund="Schreibweise", quellen="Wikipedia DE")

# ---------- 4. Blütezeit (mehrere Quellen stimmen überein) ----------
add("Scabiosa atropurpurea", "bluete", nur="J", alt=[7, 10], neu=[6, 10], grund="blüht ab Juni", quellen="Wikipedia DE (Juni–Okt.), Wikipedia FR, " + Q["inat"])
add("Rumex acetosa", "bluete", nur="J", alt=[5, 7], neu=[5, 8], grund="blüht bis August", quellen="Wikipedia DE (Mai–Aug.), Wikipedia IT")
add("Geranium sanguineum", "bluete", nur="N", alt=[5, 8], neu=[5, 9], grund="blüht bis September", quellen="Wikipedia DE (Mai–Sept.), Wikipedia EN, Wikipedia IT")
add("Cortaderia selloana", "bluete", nur="N", alt=[9, 10], neu=[8, 10], grund="blüht ab August", quellen="Wikipedia DE (Aug.–Nov.), Wikipedia FR, " + Q["inat"])
add("Digitalis purpurea", "bluete", nur="N", alt=[6, 7], neu=[6, 8], grund="blüht bis August", quellen="Wikipedia DE (Juni–Aug.), Wikipedia FR, " + Q["inat"])
add("Acer pseudoplatanus", "bluete", nur="N", alt=[5, 5], neu=[4, 5], grund="blüht April bis Mai", quellen="Wikipedia DE, Wikipedia EN, " + Q["inat"])

# ---------- 5. Blütenfarbe ----------
add("Callicarpa bodinieri var. giraldii", "farben", nur="N", alt=["rosa"], neu=["rosa", "violett"], grund="Blüten hell-lila", quellen="Wikipedia DE")
add("Plectranthus scutellarioides", "farben", nur="N", alt=["blau"], neu=["blau", "violett"], grund="Blüten bläulich bis violett (wie bei Josuas Coleus)", quellen="Wikipedia DE")

# ---------- 6. Giftigkeit ergänzt (fehlte) ----------
add("Berberis aquifolium", "bes", nur="J", anhaengen="Beeren essbar, übrige Pflanzenteile schwach giftig", grund="Giftigkeit fehlte", quellen="Wikipedia DE; BfR «Risiko Pflanze» (Beeren ungiftig)")
add("Mahonia aquifolium", "bes", nur="N", anhaengen="Beeren essbar, übrige Pflanzenteile schwach giftig", grund="Giftigkeit fehlte", quellen="Wikipedia DE; BfR «Risiko Pflanze» (Beeren ungiftig)")
add("Viburnum opulus 'Roseum'", "bes", nur="N", anhaengen="Rinde und Blätter schwach giftig", grund="Giftigkeit fehlte", quellen="Wikipedia DE (Toxizitätsgrad giftig), Wikipedia EN")
add("Agave americana", "bes", nur="N", anhaengen="Saft stark hautreizend, wenig giftig", grund="Giftigkeit fehlte", quellen="Wikipedia DE (Abschnitt Giftigkeit)")
add("Aloe vera", "bes", anhaengen="gelber Blattsaft (Aloin) abführend, schwach giftig", grund="Giftigkeit fehlte", quellen="Wikipedia EN")
add("Schefflera arboricola", "bes", nur="N", vorne="Schwach giftig (Kalziumoxalat), Saft kann die Haut reizen", grund="Giftigkeit fehlte (bei Josua schon vorhanden)", quellen="Wikipedia EN; NC State Extension")
add("Acer rubrum", "bes", nur="J", anhaengen="welkes Laub für Pferde giftig", grund="fehlte", quellen="Wikipedia EN/FR/IT")
add("Acer pseudoplatanus", "bes", nur="N", anhaengen="Samen, Keimlinge und Laub für Pferde giftig (Weidemyopathie)", grund="fehlte", quellen="Liebegg (Kanton Aargau); CliniTox Uni Zürich; TiHo Hannover")
add("Cucurbita pepo", "bes", nur="N", anhaengen="bitter schmeckende Früchte nicht essen (Cucurbitacine)", grund="Sicherheitshinweis fehlte", quellen=Q["bfr"] + " (Cucurbita pepo, Kat. 2)")

# ---------- in Einträge pro Liste auflösen ----------
out = []; fehler = []
for c in C:
    hit = 0
    for w in ([c["nur"]] if c["nur"] else ["J", "N"]):
        for p in L[w]:
            if key(p["la"]) != key(c["la"]): continue
            hit += 1; cur = p[c["feld"]]
            if "neu" in c: neu = c["neu"]
            elif "ersetze" in c:
                a, b = c["ersetze"]
                if a not in cur: fehler.append(f"{w} {c['la']}: Textstück nicht gefunden: {a!r}"); continue
                neu = cur.replace(a, b).strip()
            elif "anhaengen" in c: neu = cur.rstrip("; ") + "; " + c["anhaengen"]
            elif "vorne" in c: neu = c["vorne"] + "; " + cur
            if "alt" in c and cur != c["alt"]: fehler.append(f"{w} {c['la']} {c['feld']}: alt {c['alt']} ≠ {cur}"); continue
            out.append({"la": p["la"], "feld": c["feld"], "nur": w, "alt": cur, "neu": neu, "grund": c["grund"], "quellen": c["quellen"]})
    if not hit: fehler.append(f"nicht gefunden: {c['la']} ({c['nur'] or 'J+N'})")
if fehler:
    print("FEHLER:"); [print("  " + f) for f in fehler]
json.dump(out, open("/home/claude/check/korrekturen.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "Einzeländerungen geschrieben")
