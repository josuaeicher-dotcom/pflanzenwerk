"""Test: Die Oeschberg-Liste ist ausgeschaltet (Josua, 22.12.2026) und nirgends auf der Seite zu sehen: kein Knopf, kein Filter, keine Liste, keine Zeile im
Steckbrief, nichts im Aussehen-Fenster und im Rundgang. Die eigenen Pflanzen sind unverändert. Aufruf: python3 werkzeug/test/t_oe_aus.py"""
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8871 + 50, claude=False); fails = 0
def ok(c, m):
    global fails; print(("ok " if c else "FAIL ") + m, flush=True); fails += 0 if c else 1
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160])); pg.goto(url); pg.wait_for_timeout(1200)
            weg = "()=>!/oeschberg|lehrjahr/i.test(document.body.innerText)"
            ok(pg.evaluate("()=>$('oeBtn').hidden&&!$('oeBtn').getClientRects().length") and pg.evaluate(weg), f"{name}: kein Knopf, nichts auf der Startseite")
            ok(pg.evaluate("ALL.filter(p=>!p.deleted).length") == (207 if name == "Josua" else 402), f"{name}: die eigenen Pflanzen sind unverändert")
            pg.click("#fbtn"); pg.wait_for_timeout(200); ok(pg.evaluate(weg), f"{name}: auch nicht bei den Filtern"); pg.click("#fbtn")
            pg.evaluate("()=>{S.open.add(ALL.find(p=>p.la==='Cyclamen persicum'||/^Cyclamen/.test(p.la))?.id);render();listeFertig()}"); pg.wait_for_timeout(200); ok(pg.evaluate("()=>document.querySelectorAll('#list .p.open').length===1") and pg.evaluate(weg), f"{name}: auch nicht im Steckbrief")
            pg.click("#listBtn"); pg.wait_for_timeout(300); ok(pg.evaluate(weg), f"{name}: auch nicht bei «Meine Listen»"); pg.evaluate("lzClose()")
            pg.evaluate("()=>{const m=$('mMehr');m.open=true;$('awBtn').click()}"); pg.wait_for_timeout(400); ok(pg.evaluate("()=>!/oeschberg/i.test($('awPanel').textContent)"), f"{name}: auch nicht im Aussehen-Fenster"); pg.keyboard.press("Escape")
            ok(not errs, f"{name}: keine JS-Fehler {errs[:3]}"); ctx.close()
        b.close()
finally:
    for x in procs: x.terminate()
print(f"{fails} FEHLER" if fails else "ALLE OK")
