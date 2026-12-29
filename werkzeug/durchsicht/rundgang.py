import sys, time
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
WER = sys.argv[1] if len(sys.argv) > 1 else "Josua"
procs, PAGES = pfade.seiten(8881, claude=False)
out = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for wie, (w, h) in {"handy": (390, 844), "pc": (1280, 900)}.items():
        ctx = b.new_context(service_workers="block", viewport={"width": w, "height": h}, is_mobile=(wie == "handy"), has_touch=(wie == "handy"))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg = ctx.new_page(); fe = []
        pg.on("pageerror", lambda e: fe.append(str(e)[:200]))
        pg.goto(PAGES[WER]); pg.wait_for_timeout(1000)
        pg.evaluate("rgStart()"); pg.wait_for_timeout(500)
        pg.click("[data-rg=lang]"); pg.wait_for_timeout(900)
        for n in range(1, 25):
            t = pg.evaluate("()=>{const t=document.getElementById('rgT');const x=document.getElementById('rgX');const nr=document.getElementById('rgNr');return [t&&t.textContent,nr&&nr.textContent,x&&x.textContent]}")
            out.append((wie, n, t))
            pg.screenshot(path=f"/tmp/audit/shots/rg-{WER}-{wie}-{n:02d}.png")
            if t[0] == "Geschafft!": break
            pg.click("#rgWeiter"); pg.wait_for_timeout(1100)
        out.append((wie, "fehler", fe))
        ctx.close()
    b.close()
for pr in procs: pr.terminate()
for o in out: print(o)
