"""Test «Meine Listen» (beide Seiten): jede Liste direkt umbenennen und löschen (mit Rückgängig), ohne über «Pflanzen ändern» zu gehen.
Aufruf: python3 werkzeug/test/t_listen_aktionen.py"""
import json, time
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9093, claude=False)
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r):
    u = r.request.url
    if u.startswith("http://127.0.0.1"): return r.continue_()
    return r.abort()
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        for vp in ({"width": 390, "height": 844}, {"width": 1280, "height": 900}):
            ctx = b.new_context(service_workers="block", viewport=vp)
            ctx.route("**/*", route)
            ctx.add_init_script("""if(!localStorage.getItem('test:init')){localStorage.setItem('test:init','1');localStorage.setItem('pk:lists',JSON.stringify([{id:'la',name:'Bäume',ids:[]},{id:'lb',name:'Woche 3',ids:[]}]));}""")
            pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            pg.goto(url); pg.wait_for_timeout(900)
            pg.evaluate("lzOpenLists()"); pg.wait_for_timeout(300)
            w = f"{name} {vp['width']}px:"
            ok(pg.locator('#lzCard [data-lz="lren"]').count() == 2 and pg.locator('#lzCard [data-lz="ldel"]').count() == 2, f"{w} jede Liste hat «Umbenennen» und «Löschen»")
            # Umbenennen mit Enter
            pg.locator('#lzCard [data-lz="lren"][data-v="la"]').click(); pg.wait_for_timeout(150)
            ok(pg.evaluate("document.activeElement && document.activeElement.classList.contains('lren')") and pg.locator("#lzCard input.lren").input_value() == "Bäume", f"{w} Umbenennen: Feld mit dem alten Namen, Fokus drin")
            pg.fill("#lzCard input.lren", "  Laubbäume  "); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
            names = pg.evaluate("JSON.parse(localStorage.getItem('pk:lists')).map(l=>l.name)")
            ok(names == ["Laubbäume", "Woche 3"] and "Laubbäume" in pg.locator("#lzCard").inner_text(), f"{w} neuer Name gespeichert {names}")
            ok(pg.evaluate("document.activeElement && document.activeElement.dataset.lz") == "lren", f"{w} Fokus zurück auf «Umbenennen»")
            # leerer Name geht nicht, Escape bricht ab
            pg.locator('#lzCard [data-lz="lren"][data-v="lb"]').click(); pg.wait_for_timeout(150)
            pg.fill("#lzCard input.lren", "   "); pg.locator('#lzCard [data-lz="lrenok"]').click(); pg.wait_for_timeout(150)
            ok(pg.locator("#lzCard input.lren").count() == 1 and pg.evaluate("JSON.parse(localStorage.getItem('pk:lists'))[1].name") == "Woche 3", f"{w} leerer Name wird nicht gespeichert")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            ok(pg.locator("#lzCard input.lren").count() == 0 and pg.locator("#lern").is_visible(), f"{w} Escape bricht das Umbenennen ab, Listen bleiben offen")
            # Löschen: zweimal tippen, dann Rückgängig
            d = pg.locator('#lzCard [data-lz="ldel"][data-v="lb"]'); d.click(); pg.wait_for_timeout(100)
            ok("Wirklich" in d.inner_text() and pg.evaluate("JSON.parse(localStorage.getItem('pk:lists')).length") == 2, f"{w} erstes Tippen fragt nach")
            d.click(); pg.wait_for_timeout(250)
            ok(pg.evaluate("JSON.parse(localStorage.getItem('pk:lists')).map(l=>l.name)") == ["Laubbäume"] and "gelöscht" in pg.locator("#toast").inner_text(), f"{w} zweites Tippen löscht, Meldung mit Rückgängig")
            pg.locator("#toast .tbtn").click(); pg.wait_for_timeout(250)
            ok(pg.evaluate("JSON.parse(localStorage.getItem('pk:lists')).map(l=>l.name)") == ["Laubbäume", "Woche 3"] and "Woche 3" in pg.locator("#lzCard").inner_text(), f"{w} Rückgängig holt die Liste zurück, an der alten Stelle")
            # Zeile passt aufs Handy (kein Überlauf)
            ow = pg.evaluate("Math.max(...[...document.querySelectorAll('#lzCard .li')].map(e=>e.scrollWidth-e.clientWidth))")
            ok(ow <= 1, f"{w} Listenzeilen laufen nicht über ({ow}px)")
            ok(not errs, f"{w} keine JS-Fehler {errs}")
            ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
