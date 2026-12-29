import sys
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(9121, claude=False)
with sync_playwright() as p:
    b = p.chromium.launch()
    for wie, (w, h) in {"handy": (390, 844), "pc": (1280, 900)}.items():
        ctx = b.new_context(service_workers="block", viewport={"width": w, "height": h}, color_scheme="dark", is_mobile=(wie == "handy"))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg = ctx.new_page(); pg.goto(PAGES["Josua"]); pg.wait_for_timeout(900)
        pg.evaluate("document.querySelector('#list .p .head').click()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('#list .p.open').scrollIntoView({block:'start'})"); pg.evaluate("scrollBy(0,-120)"); pg.wait_for_timeout(300)
        pg.screenshot(path=f"/tmp/audit/shots/dunkel-{wie}.png")
        pg.evaluate("scrollTo(0,0)"); pg.click('#mMehr>summary'); pg.wait_for_timeout(300)
        pg.screenshot(path=f"/tmp/audit/shots/dunkel-{wie}-mehr.png")
        ctx.close()
    b.close()
for pr in procs: pr.terminate()
