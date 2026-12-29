"""Lernspiel «Paare finden»: Paare antippen, Fehler, Zeit, Bestzeit, Wortteile, eigene Liste. Beide Seiten.
Aufruf: python3 werkzeug/test/t_paare.py"""
import json, re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9301, claude=False)
AXE = pfade.axe()
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r): return r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br, h in ((390, 780), (1280, 844)):
        w = f"{name} {br}:"; js = []
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": h}); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        tage = pg.evaluate("localStorage.getItem('pk:days')"); stat = pg.evaluate("localStorage.getItem('pk:stat')")
        pg.click("#lernBtn"); pg.wait_for_timeout(120); ok(pg.locator('#lzCard [data-lz="pago"]').count() == 2 and "Paare finden" in pg.inner_text("#lzCard"), f"{w} Karte unter «Lernen» mit zwei Arten")
        pg.click('#lzCard [data-lz="pago"][data-v="d"]'); pg.wait_for_timeout(100); K = pg.locator("#lzCard [data-lz='pat']")
        t = K.all_inner_texts(); ok(K.count() == 12 and len(set(t)) == 12, f"{w} zwölf verschiedene Karten")
        ok(pg.evaluate("()=>{const r=$('lzCard').getBoundingClientRect(),L=[...document.querySelectorAll('#lzCard [data-lz=pat]')].map(e=>e.getBoundingClientRect());return Math.max(...L.map(x=>x.bottom))<=innerHeight+1&&Math.min(...L.map(x=>x.height))>=44&&document.documentElement.scrollWidth<=innerWidth+1}"), f"{w} alles ohne Scrollen sichtbar, gross genug zum Tippen")
        r = pg.evaluate(AXE + ";axe.run('#lzCard',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,120)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        kn = lambda s, k: pg.locator(f"#lzCard [data-lz='pat'][data-v='{s}{k}']")
        # falsches Paar: 3 Sekunden Strafe, beide bleiben
        kn("l", 0).click(); ok(kn("l", 0).get_attribute("aria-pressed") == "true", f"{w} angetippt ist markiert")
        kn("l", 1).click(); ok(kn("l", 0).get_attribute("aria-pressed") == "false" and kn("l", 1).get_attribute("aria-pressed") == "true", f"{w} gleiche Seite: die Wahl wechselt")
        kn("r", 0).click(); pg.wait_for_timeout(50); ok(pg.evaluate("PA.straf") == 3000 and pg.evaluate("PA.zu.size") == 0 and "3 Sekunden" in pg.inner_text("#paM"), f"{w} falsches Paar: drei Sekunden dazu, beide bleiben")
        # rechts zuerst geht auch
        kn("r", 0).click(); kn("l", 0).click(); pg.wait_for_timeout(50); ok(pg.evaluate("PA.zu.size") == 1 and kn("l", 0).is_disabled() and kn("r", 0).is_disabled(), f"{w} richtiges Paar, von rechts nach links: beide sind weg")
        z = pg.inner_text("#paZeit"); pg.wait_for_timeout(350); ok(re.match(r"^\d+,\d", z) and pg.inner_text("#paZeit") != z, f"{w} die Zeit läuft")
        for k in range(1, 6): kn("l", k).click(); kn("r", k).click()
        pg.wait_for_selector("#lzCard .pa-e"); t = pg.inner_text("#lzCard"); o = json.loads(pg.evaluate("localStorage.getItem('pk:paare')"))
        ok("Bestzeit" in t and o["n"] == 1 and o["d"] >= 3000 and pg.locator("#lzCard .pa-e .pa-f").count() == 2, f"{w} fertig: Zeit, Bestzeit gespeichert, die zwei verwechselten sind markiert {o}")
        ok(pg.evaluate("document.activeElement&&$('lzCard').contains(document.activeElement)"), f"{w} der Fokus bleibt im Fenster")
        # Bestzeit nur, wenn man schneller war; andere Pflanzen in der nächsten Runde
        erste = set(pg.evaluate("PA.P.map(x=>x.a)")); pg.evaluate("()=>{const o=paLoad();o.d=1500;store.set(PA_KEY,JSON.stringify(o))}")
        pg.click('#lzCard .qnav [data-lz="pago"]'); pg.wait_for_timeout(80); zweite = set(pg.evaluate("PA.P.map(x=>x.a)")); ok(not erste & zweite, f"{w} nächste Runde mit anderen Pflanzen")
        kn("l", 0).click(); kn("r", 3).click()
        for k in range(6): kn("l", k).click(); kn("r", k).click()
        pg.wait_for_selector("#lzCard .pa-e"); o = json.loads(pg.evaluate("localStorage.getItem('pk:paare')")); ok(o["d"] == 1500 and o["n"] == 2 and "1,5" in pg.inner_text("#lzCard"), f"{w} langsamer: die alte Bestzeit bleibt")
        ok(pg.evaluate("localStorage.getItem('pk:days')") == tage and pg.evaluate("localStorage.getItem('pk:stat')") == stat, f"{w} zählt nicht als Lerntag, Lernstand bleibt gleich")
        ids = pg.evaluate("PA.P.map(x=>x.id)"); pg.click('#lzCard [data-lz="palern"]'); pg.wait_for_timeout(120); ok(pg.evaluate("ids=>lzView==='run'&&Lr.total===ids.length&&ids.includes(Lr.cur.item.id)", ids), f"{w} «Diese Pflanzen lernen» startet eine Runde"); pg.evaluate("()=>{Lr=null;lSave();lzClose()}")
        # Wortteile
        pg.click("#lernBtn"); pg.click('#lzCard [data-lz="pago"][data-v="w"]'); pg.wait_for_timeout(100); P = pg.evaluate("PA.P")
        ok(len(P) == 6 and len({x["b"].lower() for x in P}) == 6 and all(pg.evaluate("a=>epVon(a)", x["a"]) for x in P), f"{w} Wortteile: {[x['a'] + '=' + x['b'] for x in P][:3]}")
        for k in range(6): kn("l", k).click(); kn("r", k).click()
        pg.wait_for_selector("#lzCard .pa-e"); ok(all(x["a"] in pg.inner_text("#lzCard .pa-e") for x in P) and pg.locator("#lzCard .pa-e small").count() == 6, f"{w} danach steht da, bei welcher Pflanze der Wortteil vorkommt"); pg.evaluate("lzClose()")
        # eigene Liste mit wenig Pflanzen, zu kleine Liste, kaputte Daten
        pg.evaluate("()=>{const L=ALL.filter(p=>!p.deleted&&p.de);LISTS=[{id:'l4',name:'Vier',ids:L.slice(0,4).map(p=>p.id)},{id:'l1',name:'Eine',ids:[L[0].id]}];listsSave()}")
        pg.click("#lernBtn"); pg.select_option("#paListe", "l4"); pg.click('#lzCard [data-lz="pago"][data-v="d"]'); pg.wait_for_timeout(80); ok(K.count() == 8, f"{w} Liste mit vier Pflanzen: vier Paare")
        for k in range(4): kn("l", k).click(); kn("r", k).click()
        pg.wait_for_selector("#lzCard .pa-e"); o = json.loads(pg.evaluate("localStorage.getItem('pk:paare')")); ok(o["d"] == 1500 and "sechs Paaren" in pg.inner_text("#lzCard"), f"{w} Bestzeit zählt nur mit sechs Paaren"); pg.evaluate("lzClose()")
        pg.click("#lernBtn"); ok(pg.input_value("#paListe") == "l4", f"{w} die Liste bleibt gewählt"); pg.select_option("#paListe", "l1"); pg.click('#lzCard [data-lz="pago"][data-v="d"]'); pg.wait_for_timeout(80); ok(K.count() == 0 and "mindestens" in pg.inner_text("#lzCard"), f"{w} zu kleine Liste: klare Meldung"); pg.evaluate("lzClose()")
        pg.evaluate("localStorage.setItem('pk:paare','{\"d\":\"x\",\"n\":-4,\"l\":7}')"); pg.click("#lernBtn"); pg.wait_for_timeout(80); ok(pg.locator('#lzCard [data-lz="pago"]').count() == 2, f"{w} kaputte Daten schaden nicht"); pg.evaluate("lzClose()")
        # Einstieg auf der Startseite
        pg.evaluate("localStorage.removeItem('pk:paare')"); pg.click('#pdt [data-pdt="paare"]'); pg.wait_for_timeout(120); ok(K.count() == 12 and pg.evaluate("lzOpen&&!$('lern').hidden"), f"{w} von der Startseite direkt ins Spiel"); pg.keyboard.press("Escape"); pg.wait_for_timeout(80); ok(pg.evaluate("!lzOpen&&document.activeElement.dataset.pdt==='paare'"), f"{w} Escape schliesst, der Fokus ist wieder am Knopf")
        # mitten im Spiel schliessen: die Uhr steht
        pg.click("#lernBtn"); pg.click('#lzCard [data-lz="pago"][data-v="w"]'); pg.evaluate("lzClose()"); pg.wait_for_timeout(250); ok(pg.evaluate("!paUhr"), f"{w} geschlossen: die Uhr steht")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
