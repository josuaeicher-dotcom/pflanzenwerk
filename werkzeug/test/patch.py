"""Patch der grünen Quelle: KI-Angaben (geteilter Block) und Foto-Prüfung. Aufruf: python3 patch.py quelle.html quelle2.html"""
import sys, json, re
s = open(sys.argv[1], encoding="utf-8").read()
def rep(old, new, cnt=1):
    global s
    assert s.count(old) == cnt, (old[:100], s.count(old)); s = s.replace(old, new)
W = "/home/claude/work/"
# ---- 1) KI-Angaben: alter Prompt + aiClean → geteilter Block ----
a = s.index("const AI_PROMPT=la=>`"); b = s.index("async function aiFetch(la){")
data = json.load(open(W + "ai_data.json", encoding="utf-8"))
blk = open(W + "ai_block.js", encoding="utf-8").read().replace("__AI_DATA__", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
s = s[:a] + blk + s[b:]
rep('  if(SAMPLE)return SAMPLE.json(AI_PROMPT(la),{modelTier:"default"});',
    '  if(SAMPLE){const f=await aiFacts(la);if(f&&f.none)return {unbekannt:true};return aiNorm(await SAMPLE.json(AI_PROMPT(la,f),{modelTier:"default"}),la,f)}')
rep('    const a=aiClean(await aiFetch(la));', '    const a=aiNorm(await aiFetch(la),la,null);')
assert "aiClean" not in s
# ---- 2) Fotos: genauere Ausschluss- und Stichwortlisten ----
i = s.index("const WK_BAD=/"); j = s.index("\n", i)
s = s[:i] + r'''const WK_BAD=/herbar|drawing|illustration|zeichnung|köhler|koehler|\bplates?\b|\btafel\b|\btab\.|journal|manuscript|\bletters?\b|\bpages?\b|\bseite\b|\bmaps?\b|\bkarte\b|\bstamps?\b|briefmarke|diagram|\bicons?\b|\blogo\b|\.svg|\.tif|\.gif|\bscan(ned)?\b|\bbooks?\b|\bbuch\b|bulletin|catalog|\btext\b|\bseeds?\b|\bseedlings?\b|\bsamen\b|\bfruits?\b|\bfruiting\b|\bfrucht\b|früchte|\bberr(y|ies)\b|\bbeeren?\b|\bbark\b|\brinde\b|\btrunk\b|\bstamm\b|pollen|microscop|mikroskop|disease|krankheit|\bpests?\b|\binsects?\b|insekt|\blarvae?\b|raupe|\bbees?\b|\bbienen?\b|butterfl|schmetterling|\bgalls?\b|\bgalle\b|\broots?\b|\bwurzeln?\b|\bbuds?\b|\bknospen?\b|\bbulbs?\b|\bzwiebeln?\b|\bwood\b|\bholz\b|\bstumps?\b|\bmature cones?\b|\bseed cones?\b|\bzapfen\b|\bfungus\b|\bfungi\b|\bpilz|\bspores?\b|\bsori\b|\bmarket\b|\bmarkt\b|\bfood\b|\bdish\b|\bdried\b|\bgetrocknet/i;''' + s[j:]
i = s.index("const WK_KW={"); j = s.index("const wkKindOf=")
s = s[:i] + r'''const WK_KW={blatt:/\b(leaf|leaves|foliage|blatt|blätter|laub|needles?|nadeln?|fronds?|wedel|twigs?|zweige?|shoots?|austrieb|autumn colou?rs?|herbstfärbung)\b/i,
  bluete:/\b(flowers?|flowering|blossoms?|bloom|in bloom|inflorescences?|blüten?|blütenstand|blühend|catkins?|kätzchen|panicles?|rispen?|umbels?|dolden?|male cones?|pollen cones?|strobili)\b/i,
  pflanze:/\b(habit|habitus|whole plant|in situ|in garden|in cultivation|cultivated|specimen|tree|trees|shrub|shrubs|bush|plants?|strauch|baum|gesamtansicht|wuchs|hedge|hecke|solitär)\b/i};
''' + s[j:]
# ---- 3) Prüf-Frage, Hinweise je Pflanzenart, Antwort lesen ----
i = s.index("const WK_VQ=la=>`"); j = s.index("\n", s.index("const wkWord=t=>")) + 1
s = s[:i] + open(W + "wk_block.js", encoding="utf-8").read() + "\n" + s[j:]
rep('const a=await SAMPLE.json(`${WK_VQ(la)}${typ?`\\n(Plant type in German: ${typ}. For a tree, PLANT means most of the tree is visible; a single branch is LEAF or FLOWER.)`:""}\\n\\nYou get ${part.length} photos.',
    'const a=await SAMPLE.json(`${wkQ(la,typ)}\\n\\nYou get ${part.length} photos.')
open(sys.argv[2], "w", encoding="utf-8").write(s)
print("patch ok", len(s))
# ---- 4) Kopf wie beim Veröffentlichen als Claude-Artifact (das Artifact ersetzt den <head> durch sein eigenes Gerüst).
#      Eigene Regeln aus dem Kopf kommen in ein <style> am Anfang von <body>, damit Artifact und Datei gleich bleiben. ----
s = open(sys.argv[2], encoding="utf-8").read()
E1 = "</style></head><body>"; ia = s.index(E1) + len(E1); head = s[:ia]
k = head.index("{display:none!important}") + len("{display:none!important}")
custom = head[k:head.index(E1)]
skel = open(W + "skeleton.html", encoding="utf-8").read()
if custom.strip():
    s = skel + "\n<style>" + custom.strip("\n") + "\n</style>" + s[ia:]
else:
    s = skel + s[ia:]
open(sys.argv[2], "w", encoding="utf-8").write(s)
print("kopf ok", len(custom))
