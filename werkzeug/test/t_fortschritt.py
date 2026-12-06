import subprocess, time, sys
from playwright.sync_api import sync_playwright
AXE = open('/home/claude/audit2/node_modules/axe-core/axe.min.js').read()
SRV = [("/home/claude/pflanzenwerk", 8791), ("/home/claude/https-nuria-willi-pflanzenwerk", 8792), ("/home/claude/out", 8793)]
PAGES = {"Josua": "http://127.0.0.1:8791/index.html", "Nuria": "http://127.0.0.1:8792/index.html",
         "Josua-Claude": "http://127.0.0.1:8793/art/josua.html", "Nuria-Claude": "http://127.0.0.1:8793/art/nuria.html"}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); ok = True
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for theme in ["light", "dark"]:
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860}, color_scheme=theme)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        pg.goto(url); pg.wait_for_timeout(1000)
        # 1. kaputter Speicher -> kein Absturz
        pg.evaluate("()=>{localStorage.setItem('pk:verlauf','{kaputt');}")
        pg.click("#fortBtn"); pg.wait_for_timeout(200)
        leer = pg.evaluate("()=>({h:!!document.querySelector('#fortT'),t:document.querySelector('#fortT')&&document.querySelector('#fortT').textContent})")
        # 2. Antwort zählt
        a1 = pg.evaluate("()=>{store.del('pk:verlauf');const p=ALL.find(x=>!x.deleted);statPut(p.id,true,false);return vlLoad()[isoDay(new Date())].a}")
        # 3. Verlauf 30 Tage + Kalender + Prognose
        r = pg.evaluate("""()=>{const v={},d=new Date();for(let i=30;i>=1;i--){const x=new Date(d);x.setDate(d.getDate()-i);v[isoDay(x)]={s:Math.max(0,40-i),g:60,a:i%3?20:0,r:15}}
          store.set('pk:verlauf',JSON.stringify(v));const ids=ALL.filter(x=>!x.deleted).slice(0,12).map(x=>x.id),m={};ids.forEach((id,i)=>m[id]={s:i<2?3:0,n:3,t:Date.now(),w:i});store.set('pk:stats',JSON.stringify(m));
          store.set('pk:plan',JSON.stringify({date:'2027-06-15'}));
          lzShow('fort','#fortT');const c=document.getElementById('lzCard');
          return {line:!!c.querySelector('.fchart .fc-line'),cal:c.querySelectorAll('.fcal .fk').length,prog:c.querySelector('.fprog').textContent,hard:c.querySelectorAll('.fhard li').length,grp:c.querySelectorAll('.fgrp li').length,focus:document.activeElement&&document.activeElement.id}}""")
        pg.add_script_tag(content=AXE)
        v = pg.evaluate("async()=>{const r=await axe.run('#lzCard',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(x=>x.id+':'+x.nodes.length)}")
        pg.screenshot(path=f"/home/claude/work/test/fort_{name}_{theme}.png", full_page=True)
        pg.click("[data-lz=hard]"); pg.wait_for_timeout(200)
        run = pg.evaluate("()=>lzView")
        good = leer["h"] and a1 == 1 and r["line"] and r["cal"] >= 100 and "Woche" in r["prog"] and r["hard"] == 10 and r["grp"] >= 1 and r["focus"] == "fortT" and run == "run" and not v and not errs
        ok &= bool(good)
        print(name, theme, "OK" if good else "FEHLER", leer, a1, r, run, v, errs)
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if ok else "FEHLER"); sys.exit(0 if ok else 1)
