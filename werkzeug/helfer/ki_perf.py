import sys; sys.path.insert(0,__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.realpath(__file__)),"..","test"))
import pfade
from playwright.sync_api import sync_playwright
procs,PAGES=pfade.seiten(8871,claude=False)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for n,u in PAGES.items():
        ctx=b.new_context(viewport={"width":390,"height":844}); ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        ctx.add_init_script("try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){};window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})")
        pg=ctx.new_page(); c=ctx.new_cdp_session(pg); c.send("Emulation.setCPUThrottlingRate",{"rate":4})
        pg.goto(u); pg.wait_for_timeout(3000)
        print(n,"Laden",pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:Math.round(n.domContentLoadedEventEnd),fcp:Math.round((performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime)}})()"),"lange Aufgaben",pg.evaluate("__lt"))
        T=lambda js:pg.evaluate("async()=>{const t=performance.now();%s;await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));return Math.round(performance.now()-t)}"%js)
        print("  render",T("render()"),"suche",T("S.q='ace';render()"),"leer",T("S.q='';render()"),"lernen",T("lzOpenDialog()"),"fortschritt",T("lzClose();fortOpen()"),"zu",T("lzClose()"),"merge",T("merge()"),"familien",T("famOpen()"))
        ctx.close()
    b.close()
finally:
    for x in procs:x.terminate()
