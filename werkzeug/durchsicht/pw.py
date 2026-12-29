import sys
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8901 + 30, claude=False)
log = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for wie, (w, h) in {"handy": (390, 844), "pc": (1280, 900)}.items():
        ctx = b.new_context(service_workers="block", viewport={"width": w, "height": h}, is_mobile=(wie == "handy"), has_touch=(wie == "handy"))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg = ctx.new_page(); fe = []
        pg.on("pageerror", lambda e: fe.append(str(e)[:200]))
        pg.goto(PAGES["Josua"]); pg.wait_for_timeout(1000)
        pg.click("#pwBtn"); pg.wait_for_timeout(900)
        pg.evaluate("()=>{const k=document.querySelector('[data-pw=\"topfen\"]');k&&k.click()}"); pg.wait_for_timeout(1500)
        pg.screenshot(path=f"/tmp/audit/shots/pw-{wie}-1-doku.png")
        log.append((wie, "doku", pg.evaluate("()=>{const d=document.querySelector('dialog[open]');return d?d.innerText.slice(0,300):'kein Dialog'}")))
        pg.evaluate("()=>{const b=[...document.querySelectorAll('dialog[open] button')].find(x=>/Pflanzen auswählen/.test(x.textContent));b&&b.click()}"); pg.wait_for_timeout(900)
        pg.screenshot(path=f"/tmp/audit/shots/pw-{wie}-2-wahl.png")
        log.append((wie, "wahl", pg.evaluate("()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();return d?d.innerText.slice(0,300):'kein Dialog'}")))
        log.append((wie, "fehler", fe))
        ctx.close()
    b.close()
for pr in procs: pr.terminate()
for l in log: print(l)
