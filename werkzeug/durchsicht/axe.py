import sys, json
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
WER = sys.argv[1] if len(sys.argv) > 1 else "Josua"
AXE = pfade.axe()
procs, PAGES = pfade.seiten(8941 + 40, claude=False)
def klick(i): return f"()=>{{document.getElementById('{i}').click()}}"
Z = [("start","()=>{}"),("karte","()=>{document.querySelector('#list .p .head').click()}"),("filter",klick("fbtn")),("angaben",klick("vbtn")),
     ("lernen",klick("lernBtn")),("lerntest",klick("quizBtn")),("fortschritt",klick("fortBtn")),("listen",klick("listBtn")),("familien",klick("famBtn")),
     ("pflanzenwerk",klick("pwBtn")),("konto",klick("kontoBtn")),("aussehen","()=>{awOeffnen('hg')}"),("rundgang","()=>{rgStart()}"),("neu",klick("addBtn"))]
res = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for dunkel in (False, True):
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, color_scheme="dark" if dunkel else "light")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        for name, js in Z:
            pg = ctx.new_page(); pg.goto(PAGES[WER]); pg.wait_for_timeout(700)
            pg.evaluate(js); pg.wait_for_timeout(700)
            pg.add_script_tag(content=AXE)
            r = pg.evaluate("""async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes.slice(0,2).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join('')).join(' || ')])}""")
            res[("dunkel/" if dunkel else "hell/") + name] = r
            pg.close()
        ctx.close()
    b.close()
for pr in procs: pr.terminate()
print("Zustände geprüft:", len(res), "mit Verstössen:", sum(1 for v in res.values() if v))
for k, v in res.items():
    for x in v: print(k, "|", x[0], x[1], x[2], "|", x[3][:260])
