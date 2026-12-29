"""Rundgang durch alle Ansichten: Bild, Fehler, Zeit. Aufruf: python3 shots.py [Josua|Nuria] [handy|pc|beide]"""
import sys, json, time
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
WER = sys.argv[1] if len(sys.argv) > 1 else "Josua"
WIE = sys.argv[2] if len(sys.argv) > 2 else "beide"
NUR = sys.argv[3].split(",") if len(sys.argv) > 3 else None
procs, PAGES = pfade.seiten(8861, claude=False)
URL = PAGES[WER]
VP = {"handy": (390, 844), "pc": (1280, 900)}
INIT = """(()=>{window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch(e){}})()"""
def klick(id): return f"()=>{{const b=document.getElementById('{id}');if(!b)return 'fehlt';b.click();return 'ok'}}"
ZUST = [
 ("start", "()=>'ok'"),
 ("liste-mitte", "()=>{scrollTo(0,1600);return 'ok'}"),
 ("karte", "()=>{const h=document.querySelector('#list .p .head');if(!h)return 'fehlt';h.click();return 'ok'}"),
 ("filter", klick("fbtn")),
 ("angaben", klick("vbtn")),
 ("bluehtjetzt", klick("nowBtn")),
 ("suche", "()=>{const q=document.getElementById('q');q.value='ahorn';q.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'}"),
 ("lernen", klick("lernBtn")),
 ("lerntest", klick("quizBtn")),
 ("fortschritt", klick("fortBtn")),
 ("listen", klick("listBtn")),
 ("familien", klick("famBtn")),
 ("pflanzenwerk", klick("pwBtn")),
 ("konto", klick("kontoBtn")),
 ("neu", klick("addBtn")),
 ("mehr", "()=>{const d=document.getElementById('mMehr');if(!d)return 'fehlt';d.open=true;return 'ok'}"),
 ("drucken", "()=>{const d=document.getElementById('mDruck');if(!d)return 'fehlt';d.open=true;return 'ok'}"),
 ("aussehen", "()=>{if(!window.awOeffnen)return 'fehlt';awOeffnen('hg');return 'ok'}"),
 ("aussehen-aufbau", "()=>{if(!window.awOeffnen)return 'fehlt';awOeffnen('au');return 'ok'}"),
 ("rundgang", "()=>{if(!window.rgStart)return 'fehlt';rgStart();return 'ok'}"),
 ("karteikarten", klick("kkBtn")),
 ("melden", klick("meldBtn")),
 ("papierkorb", klick("trashBtn")),
 ("unterwegs", klick("offBtn")),
]
erg = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for wie in (["handy", "pc"] if WIE == "beide" else [WIE]):
        w, h = VP[wie]
        for name, js in ZUST:
            if NUR and name not in NUR: continue
            ctx = b.new_context(service_workers="block", viewport={"width": w, "height": h}, device_scale_factor=1,
                                is_mobile=(wie == "handy"), has_touch=(wie == "handy"))
            ctx.add_init_script(INIT)
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); fe = []
            pg.on("pageerror", lambda e: fe.append("JS: " + str(e)[:200]))
            pg.on("console", lambda m: m.type == "error" and fe.append("Konsole: " + m.text[:200]))
            t0 = time.time(); pg.goto(URL, wait_until="load"); tl = time.time() - t0
            pg.wait_for_timeout(900)
            r = pg.evaluate(js); pg.wait_for_timeout(900)
            pg.screenshot(path=f"/tmp/audit/shots/{WER}-{wie}-{name}.png")
            lt = pg.evaluate("window.__lt")
            erg[f"{wie}/{name}"] = {"r": r, "fehler": sorted(set(fe))[:6], "laden_s": round(tl, 2), "lange": [x for x in lt if x[1] > 80][:6]}
            ctx.close()
    b.close()
for pr in procs: pr.terminate()
json.dump(erg, open(f"/tmp/audit/erg-{WER}.json","w"), ensure_ascii=False)
for k,v in erg.items(): print(k, v["r"], "laden", v["laden_s"], "lang", v["lange"], [f for f in v["fehler"] if "501" not in f and "ERR_FAILED" not in f])
