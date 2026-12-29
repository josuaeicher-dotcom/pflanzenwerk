import sys
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8991 + 20, claude=False)
with sync_playwright() as p:
    b = p.chromium.launch()
    for wer in ("Josua", "Nuria"):
        ctx = b.new_context(service_workers="allow")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg = ctx.new_page(); pg.goto(PAGES[wer]); pg.wait_for_timeout(2500)
        r = pg.evaluate("async()=>{const reg=await navigator.serviceWorker.getRegistration();return {aktiv:!!(reg&&reg.active),caches:await caches.keys()}}")
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500)
        off = pg.evaluate("()=>document.querySelectorAll('#list .p').length")
        print(wer, r, "offline Karten:", off)
        ctx.close()
    b.close()
for pr in procs: pr.terminate()
