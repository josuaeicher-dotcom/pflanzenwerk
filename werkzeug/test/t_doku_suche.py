"""Suche in allen Lerndokus: Treffer mit Textstelle, Sprung zur Stelle, zurück zu den Treffern, Einstieg von der Startseite. Beide Seiten.
Aufruf: python3 werkzeug/test/t_doku_suche.py"""
import glob, html, json, re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9241, claude=False)
AXE = pfade.axe(); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r): return r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()
TEXT = {f.split("/")[-2]: html.unescape(re.sub(r"<[^>]+>", " ", open(f, encoding="utf-8").read())) for f in glob.glob(str(pfade.JOSUA / "pflanzenwerk/*/doku.html"))}
mit = lambda w: {k for k, v in TEXT.items() if re.search(w, v, re.I)}
EIGEN = [["e1aaaa", "Hecke schneiden", "<h2>1. Einleitung</h2><p>Die Hecke schneidet man im Juni. Das Vlies liegt bereit.</p><h2>2. Werkzeug</h2><ul><li>Heckenschere &lt;img src=x onerror=window.HACK=1&gt; mit Akku</li></ul><table><tr><td>Schutzbrille</td><td>gegen Splitter</td></tr></table>"],
         ["e2bbbb", "Rasen säen", "<h2>1. Einleitung</h2><p>Rasen sät man im Frühling oder im Herbst.</p><p>Der Boden wird gelockert und das Vlies abgedeckt.</p>"]]
VORRAT = """async L=>{const o=pwLoad();for(const [id,name,h] of L){o.d[id]={name,herkunft:"Lerndoku",own:1,t:5};await pwIdbPut({id,html:h,text:"",t:5,name})}pwSave(o)}"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        w = f"{name} {br}:"; js = []
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate(VORRAT, EIGEN); pg.evaluate("pwOpen()"); pg.wait_for_selector("#pwAlleSuche")
        such = lambda t: (pg.fill("#pwAlleSuche", t), pg.wait_for_function("t=>document.getElementById('pwTreffer').dataset.fertig===t", arg=t, timeout=9000))
        such("Vlies"); T = pg.locator("#pwTreffer .pw-t-doku")
        soll = (len(mit("Vlies")) if name == "Josua" else 0) + 2
        ok(T.count() == soll and pg.locator(".pw-grid").is_hidden(), f"{w} «Vlies» in {T.count()} Lerndokus gefunden (soll {soll}), Karten sind weg")
        m = pg.locator("#pwTreffer mark").all_inner_texts(); ok(m and all(x.lower() == "vlies" for x in m), f"{w} das Wort ist überall angestrichen ({len(m)})")
        ok(pg.locator("#pwTreffer button.pw-t:visible").count() <= 3 * soll and re.search(r"\d+ Stellen in \d+ Lerndokus", pg.inner_text("#pwTreffer")) is not None, f"{w} höchstens 3 Stellen pro Lerndoku, oben steht die Zahl")
        if pg.locator("#pwTreffer .pw-t-mehr").count():
            vorher = pg.locator("#pwTreffer button.pw-t:visible").count(); pg.locator("#pwTreffer .pw-t-mehr").first.click(); ok(pg.locator("#pwTreffer button.pw-t:visible").count() > vorher, f"{w} «weitere Stellen zeigen» klappt sie auf")
        r = pg.evaluate(AXE + ";axe.run('#pwBox',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,140)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        such("vlies GELOCKERT"); ok(T.count() == 1 and "Rasen säen" in T.first.inner_text(), f"{w} zwei Wörter: beide müssen an der gleichen Stelle stehen")
        such("saen"); ok(any("Rasen säen" in x for x in T.all_inner_texts()), f"{w} auch der Titel zählt, Umlaute egal")
        such("Schutzbrille"); ok("gegen Splitter" in pg.inner_text("#pwTreffer"), f"{w} Tabellen werden auch durchsucht, die ganze Zeile steht da")
        such("onerror"); ok(pg.locator("#pwTreffer img").count() == 0 and not pg.evaluate("window.HACK") and "onerror" in pg.inner_text("#pwTreffer"), f"{w} Text wird nie als Programm ausgeführt")
        such("<b>x</b>"); ok(T.count() == 0 and "Nichts gefunden" in pg.inner_text("#pwTreffer") and pg.locator("#pwTreffer b").count() == 0, f"{w} nichts gefunden: klare Meldung")
        pg.fill("#pwAlleSuche", "ra"); pg.wait_for_timeout(350); ok(pg.locator(".pw-grid").is_visible() and T.count() == 0, f"{w} unter drei Buchstaben: wieder alle Karten")
        # zur Stelle springen
        such("abgedeckt"); treffer = pg.locator("#pwTreffer .pw-t-doku", has_text="Rasen säen").locator("button.pw-t").first; treffer.click(); pg.wait_for_selector("#pwInhalt .pw-fund", timeout=6000); pg.wait_for_timeout(700)
        r = pg.evaluate("()=>{const e=document.querySelector('#pwInhalt .pw-fund'),k=e.getBoundingClientRect(),d=document.getElementById('pwBox').getBoundingClientRect();return [e.textContent,k.top>=d.top-1&&k.bottom<=d.bottom+1,CSS.highlights.get('pwfund').size]}")
        ok("abgedeckt" in r[0] and r[1] and r[2] == 1, f"{w} Tipp auf den Treffer öffnet die Lerndoku genau an der Stelle {r}")
        pg.click("#pwZurueck"); pg.wait_for_function("()=>document.getElementById('pwTreffer')&&document.getElementById('pwTreffer').dataset.fertig==='abgedeckt'", timeout=6000)
        ok(pg.input_value("#pwAlleSuche") == "abgedeckt" and T.count() >= 1, f"{w} zurück: die Treffer sind noch da")
        # die Markierung gehört nicht zum Text: beim Bearbeiten ist sie weg
        treffer.click(); pg.wait_for_selector("#pwInhalt .pw-fund"); pg.evaluate("pwEdit(true)"); ok(pg.locator("#pwInhalt mark, #pwInhalt .pw-fund").count() == 0 and not pg.evaluate("CSS.highlights.has('pwfund')"), f"{w} beim Bearbeiten ist die Markierung weg"); pg.evaluate("()=>{PWC.dirty=false;pwEdit(false)}")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&pwBox().scrollWidth<=pwBox().clientWidth+1"), f"{w} nichts ragt hinaus")
        # Startseite: keine Pflanze gefunden -> in den Lerndokus suchen
        pg.evaluate("document.getElementById('pwBox').close()"); pg.fill("#q", "Vlies"); pg.wait_for_selector("#pwInDokus", timeout=6000)
        pg.click("#pwInDokus"); pg.wait_for_function("()=>document.getElementById('pwTreffer')&&document.getElementById('pwTreffer').dataset.fertig==='Vlies'", timeout=9000)
        ok(pg.input_value("#pwAlleSuche") == "Vlies" and T.count() == soll, f"{w} Startseite: «In den Lerndokus suchen» übernimmt das Wort")
        # neu öffnen: leeres Feld, noch nicht im Word stehende Änderungen werden auch gefunden
        pg.evaluate("document.getElementById('pwBox').close()"); pg.evaluate("async()=>{await pwIdbPut({id:'offen:e2bbbb',html:'<p>Hier steht das neue Wort Zauberstab.</p>',t:9})}")
        pg.evaluate("()=>{const o=pwLoad();o.d.e2bbbb.od='https://1drv.ms/w/c/abc/X?e=1';pwSave(o)}"); pg.evaluate("pwOpen()"); pg.wait_for_selector("#pwAlleSuche"); ok(pg.input_value("#pwAlleSuche") == "", f"{w} frisch geöffnet: leeres Suchfeld")
        such("Zauberstab"); ok(T.count() == 1, f"{w} Änderungen, die noch nicht im Word stehen, werden auch gefunden")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
