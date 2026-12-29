"""Blütenkalender: Monate, Farben, Liste wählen, Monat antippen, drucken, zur Pflanze springen. Beide Seiten.
Aufruf: python3 werkzeug/test/t_bluetenkalender.py"""
import json
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9281, claude=False)
AXE = pfade.axe()
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r): return r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()
IN = "(p,m)=>p.bluete&&(p.bluete[0]<=p.bluete[1]?m>=p.bluete[0]&&m<=p.bluete[1]:m>=p.bluete[0]||m<=p.bluete[1])"
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        w = f"{name} {br}:"; js = []
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}, timezone_id="Europe/Zurich", color_scheme="dark" if name == "Nuria" else "light"); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(900)
        # zwei besondere Pflanzen: blüht über den Jahreswechsel, blüht in drei Farben
        pg.evaluate("()=>{const L=ALL.filter(p=>!p.deleted&&p.bluete);L[0].bluete=[11,2];L[0].farben=['weiss'];L[1].bluete=[4,6];L[1].farben=['gelb','rot','blau'];window.A=L[0].id;window.B=L[1].id;LISTS=[{id:'lx',name:'Rabatte <b>am Stall</b>',ids:L.slice(0,7).map(p=>p.id).concat(ALL.filter(p=>!p.deleted&&!p.bluete).slice(0,2).map(p=>p.id))}]}")
        pg.click("#mMehr>summary"); pg.click("#blkBtn"); pg.wait_for_selector("#shBox[open] #blkL li")
        n = pg.evaluate("ALL.filter(p=>!p.deleted&&p.bluete).length"); z = pg.locator("#blkL li")
        ok(z.count() == n, f"{w} jede Pflanze mit Blütezeit hat eine Zeile ({z.count()})")
        kopf = pg.evaluate("[...document.querySelectorAll('#blkK [data-blk-m]')].map(b=>+b.querySelector('b').textContent)"); soll = pg.evaluate(f"[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>ALL.filter(p=>!p.deleted&&({IN})(p,m)).length)")
        ok(kopf == soll, f"{w} oben steht, wie viele in jedem Monat blühen {kopf}")
        bal = lambda i: pg.evaluate("id=>[...document.querySelectorAll('#blkL [data-blk-p=\"'+id+'\"] .blk-b i')].map(e=>getComputedStyle(e).gridColumnStart+'-'+getComputedStyle(e).gridColumnEnd)", i)
        ok(bal(pg.evaluate("A")) in (["1-3", "11-13"], ["11-13", "1-3"]) and bal(pg.evaluate("B")) == ["4-7"], f"{w} Balken stimmen, auch über den Jahreswechsel {bal(pg.evaluate('A'))} {bal(pg.evaluate('B'))}")
        f = pg.evaluate("getComputedStyle(document.querySelector('#blkL [data-blk-p=\"'+B+'\"] .blk-b i')).backgroundImage"); ok(all(x in f for x in ("241, 203, 60", "200, 53, 47", "79, 120, 204")), f"{w} drei Farben im Balken")
        lab = pg.get_attribute(f"#blkL [data-blk-p='{pg.evaluate('B')}']", "aria-label"); ok("April bis Juni" in lab and "gelb, rot, blau" in lab, f"{w} auch ohne Farben lesbar: {lab}")
        ok(pg.locator("#blkK [data-blk-m].jetzt").count() == 1 and pg.get_attribute("#blkK .jetzt", "data-blk-m") == str(pg.evaluate("new Date().getMonth()+1")), f"{w} der aktuelle Monat ist hervorgehoben")
        start = pg.evaluate("[...document.querySelectorAll('#blkL [data-blk-p]')].map(b=>plantOf(b.dataset.blkP).bluete[0])"); ok(start == sorted(start), f"{w} nach Blütezeit geordnet")
        # Monat antippen
        pg.click("#blkK [data-blk-m='5']"); pg.wait_for_timeout(80); ok(z.count() == soll[4] and pg.get_attribute("#blkK [data-blk-m='5']", "aria-pressed") == "true" and "Mai" in pg.inner_text("#blkT"), f"{w} Mai angetippt: nur die {soll[4]}")
        pg.click("#blkK [data-blk-m='5']"); pg.wait_for_timeout(80); ok(z.count() == n, f"{w} nochmals: wieder alle")
        # eigene Liste: Pflanzen ohne Blütezeit werden genannt, der Name ist sicher
        pg.select_option("#blkW", "lx"); pg.wait_for_timeout(80); ok(z.count() == 7 and "2 Pflanzen" in pg.inner_text("#blkT") and pg.locator("#shBox select b").count() == 0, f"{w} eigene Liste gewählt: {z.count()} Zeilen, 2 ohne Blütezeit genannt")
        r = pg.evaluate(AXE + ";axe.run('#shBox',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,120)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('shBox').scrollWidth<=$('shBox').clientWidth+1"), f"{w} nichts ragt hinaus")
        # drucken
        pg.evaluate("()=>{window.print=()=>{const t=document.querySelector('#pwPrint table');window.G=[t.querySelectorAll('thead th').length,t.querySelectorAll('tbody tr').length,document.querySelector('#pwPrint h1').textContent]}}"); pg.click("#blkD"); pg.wait_for_timeout(150)
        ok(pg.evaluate("G")[:2] == [13, 7] and "Rabatte <b>am Stall</b>" in pg.evaluate("G")[2], f"{w} Druck: Tabelle mit 12 Monaten {pg.evaluate('G')}"); pg.evaluate("dispatchEvent(new Event('afterprint'))"); ok(pg.locator("#pwPrint").count() == 0, f"{w} danach ist die Druckansicht weg")
        # mit Filter: die gefilterten Pflanzen
        pg.click("#blkZu"); pg.evaluate("()=>{S.typ.add('Staude');render()}"); pg.evaluate("blkOpen()"); m = pg.evaluate("sorted().filter(p=>p.bluete).length"); ok(z.count() == m and pg.input_value("#blkW") == "jetzt", f"{w} mit Filter «Staude»: {m} Pflanzen")
        # zur Pflanze springen (auch wenn sie im Filter fehlt)
        pg.select_option("#blkW", "alle"); a = pg.evaluate("ALL.find(p=>!p.deleted&&p.bluete&&p.typ!=='Staude').id"); pg.click(f"#blkL [data-blk-p='{a}']"); pg.wait_for_timeout(900)
        ok(pg.locator("#shBox[open]").count() == 0 and pg.evaluate("id=>{const e=document.querySelector('#list .p[data-id=\"'+id+'\"]');if(!e||!S.open.has(id))return false;const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}", a), f"{w} Tipp auf eine Zeile öffnet die Pflanze in der Liste")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
