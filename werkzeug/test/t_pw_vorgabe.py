"""Test: einmalige Zuordnung der Wyss-Pflanzen zur Lerndoku «Vegetative Vermehrung» (nur Josuas Seite).
Neue Arten sind in der Liste mit vollem Steckbrief; die Zuordnung kommt genau einmal, Bestehendes bleibt,
und eine danach entfernte Pflanze kommt nicht zurück. Aufruf: python3 werkzeug/test/t_pw_vorgabe.py"""
import json, pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(9061, claude=False)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
NEU = ["asteriscus-maritimus", "fuchsia-hybriden", "gaura-lindheimeri", "lysimachia-nummularia", "osteospermum-ecklonis", "scaevola-aemula"]
ALLE = NEU + ["fuchsia-fulgens", "glechoma-hederacea", "thunbergia-alata", "lantana-camara"]
FELDER = ["la", "de", "syn", "fam", "typ", "hoehe", "farben", "bluete", "laub", "st", "boden", "verw", "bes"]
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
        pg.goto(PAGES["Josua"]); pg.wait_for_timeout(800)
        pg.evaluate("()=>{localStorage.clear();localStorage.setItem('pk:rundgang','fertig');localStorage.setItem('pk:pw',JSON.stringify({p:{'vegetative-vermehrung':['pelargonium-zonale-gruppe']},d:{x:{name:'eigene'}}}))}")
        pg.reload(); pg.wait_for_timeout(2500)
        for pid in NEU:
            p_ = pg.evaluate("id=>ALL.find(p=>p.id===id)", pid)
            leer = [f for f in FELDER if not p_ or p_.get(f) in (None, "", [])]
            ok(p_ and not leer, f"{pid}: in der Liste, Steckbrief komplett {leer}")
        o = pg.evaluate("()=>JSON.parse(localStorage.getItem('pk:pw'))")
        v = o["p"]["vegetative-vermehrung"]
        ok(all(x in v for x in ALLE), "alle 10 Arten bei «Vegetative Vermehrung» " + str([x for x in ALLE if x not in v]))
        ok("pelargonium-zonale-gruppe" in v and o["d"].get("x"), "Bestehende Zuordnungen und Angaben bleiben")
        ok(o.get("v", {}).get("wyss-2026-12") == 1, "Marke gesetzt (geht mit dem Konto mit)")
        pg.evaluate("()=>{const o=pwLoad();o.p['vegetative-vermehrung']=o.p['vegetative-vermehrung'].filter(x=>x!=='scaevola-aemula');pwSave(o)}")
        pg.reload(); pg.wait_for_timeout(2500)
        v2 = pg.evaluate("()=>JSON.parse(localStorage.getItem('pk:pw')).p['vegetative-vermehrung']")
        ok("scaevola-aemula" not in v2 and len(v2) == len(v) - 1, "entfernte Pflanze kommt nach Neuladen nicht zurück")
        pg.evaluate("()=>{const b=document.getElementById('pwBtn');b&&b.click()}"); pg.wait_for_timeout(800)
        pg.evaluate("()=>pwOpen('vegetative-vermehrung')"); pg.wait_for_timeout(1500)
        t = pg.evaluate("()=>document.body.innerText")
        ok("Prachtkerze" in t and "Kapkörbchen" in t, "Lerndoku zeigt die neuen Pflanzen")
        ok(not errs, f"keine JS-Fehler {errs[:3]}")
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
