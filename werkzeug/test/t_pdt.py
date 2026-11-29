import subprocess, time, json, base64, sys
from playwright.sync_api import sync_playwright
AXE = open('/home/claude/audit2/node_modules/axe-core/axe.min.js').read()
SRV = [("/home/claude/repo", 8781), ("/home/claude/https-nuria-willi-pflanzenwerk", 8782), ("/home/claude/out", 8783)]
PAGES = {"Josua": "http://127.0.0.1:8781/index.html", "Nuria": "http://127.0.0.1:8782/index.html",
         "Josua-Claude": "http://127.0.0.1:8783/josua_claude.html", "Nuria-Claude": "http://127.0.0.1:8782/werkzeug/claude_index.html"}
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); ok = True
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860})
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else (r.fulfill(status=200, content_type="image/png", body=PNG) if "wikimedia" in r.request.url else r.abort()))
        pg.goto(url); pg.wait_for_timeout(900)
        r = pg.evaluate("""async()=>{S.show.add('fotos');const o=pdtToday();if(!o)return {none:1};const p=plantOf(o.id);
          const mk=k=>[1,2,3,4,5].map(i=>({u:'https://upload.wikimedia.org/x-'+k+i+'.jpg',a:'Fotograf '+i,l:'CC BY',d:'',s:'Wikimedia Commons'}));
          WK[p.id+'|'+p.la]={w:'',t:Date.now(),v:1,pflanze:mk('p'),blatt:mk('l'),bluete:mk('f')};
          pdtRender();await new Promise(r=>setTimeout(r,600));
          const el=document.getElementById('pdt'),d=el.querySelector('details.mini');
          const vis0=[...el.querySelectorAll('img')].filter(i=>i.checkVisibility()).length,inD=!!d.querySelector('.pdt-gals');
          d.open=true;await new Promise(r=>setTimeout(r,600));
          return {la:p.la,vis0,inD,hinweis:!!el.querySelector('details.mini .wk-claude'),rows:el.querySelectorAll('.wkrow').length,imgs:[...el.querySelectorAll('.wkimg img')].filter(i=>i.checkVisibility()).length}}""")
        pg.add_script_tag(content=AXE)
        v = pg.evaluate("async()=>{const r=await axe.run('#pdt',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(x=>x.id)}")
        claude = "Claude" in name  # Claude-Seiten: keine fremden Bilder erlaubt, dort steht ein Hinweis
        lb = True
        if not claude:
            pg.click("#pdt .wkimg"); pg.wait_for_timeout(200)
            lb = pg.evaluate("()=>!!document.querySelector('dialog[open]')")
            pg.keyboard.press("Escape")
        pg.evaluate("()=>document.getElementById('pdt').scrollIntoView()")
        pg.screenshot(path=f"/home/claude/work/test/pdtg_{name}.png", full_page=False)
        fotos = (r.get("rows") == 3 and r.get("imgs", 0) >= 9 and not r.get("hinweis")) if not claude else (r.get("rows") == 0 and r.get("hinweis"))
        good = fotos and r["vis0"] == 0 and r["inD"] and lb and not v and not errs
        ok &= good
        print(name, "OK" if good else "FEHLER", r, v, lb, errs)
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if ok else "FEHLER")
