import subprocess, time, sys, base64
from playwright.sync_api import sync_playwright
AXE = open('/home/claude/audit2/node_modules/axe-core/axe.min.js').read()
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
SRV = [("/home/claude/pflanzenwerk", 8801), ("/home/claude/https-nuria-willi-pflanzenwerk", 8802), ("/home/claude/out", 8803)]
PAGES = {"Josua": "http://127.0.0.1:8801/index.html", "Nuria": "http://127.0.0.1:8802/index.html",
         "Josua-Claude": "http://127.0.0.1:8803/art/josua.html", "Nuria-Claude": "http://127.0.0.1:8803/art/nuria.html"}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); ok = True
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        claude = "Claude" in name
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860})
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else (r.fulfill(status=200, content_type="image/png", body=PNG) if "wikimedia" in r.request.url else r.abort()))
        pg.goto(url); pg.wait_for_timeout(1000)
        r = pg.evaluate("""async()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);
          const mk=k=>[1,2].map(i=>({u:'https://upload.wikimedia.org/x-'+k+i+'.jpg',a:'F '+i,l:'CC BY',d:'',s:'Wikimedia Commons'}));
          WK[p.id+'|'+p.la]={w:'',t:Date.now(),v:1,pflanze:mk('p'),blatt:mk('l'),bluete:mk('f')};
          lzOpenDialog();const set=!!document.querySelector('#lzCard input[name=lzFoto]:checked');
          const go=()=>{Lr=lBuild({mode:'la',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()};
          go();const n1=document.querySelectorAll('#lzFoto img').length;
          LC.foto=false;go();const n0=document.querySelectorAll('#lzFoto img').length;LC.foto=true;go();
          document.querySelector('[data-lz=skip]').click();await new Promise(r=>setTimeout(r,300));
          const d=document.querySelector('#lzCard details.mini');d.open=true;await new Promise(r=>setTimeout(r,700));
          return {set,n1,n0,steck:document.querySelectorAll('#lzCard details.mini .wkrow').length,hint:!!document.querySelector('#lzCard details.mini .wk-claude')}}""")
        big = None
        if not claude:
            pg.evaluate("()=>{lzShow('run');}")
            pg.evaluate("()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);Lr=lBuild({mode:'de',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
            pg.click("#lzFoto .lzfb"); pg.wait_for_timeout(250)
            big = pg.evaluate("()=>!!document.querySelector('dialog[open]')"); pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        fort = pg.evaluate("()=>{lzShow('fort');return [...document.querySelectorAll('#lzCard .qnav .btn')].map(b=>b.textContent)}")
        pg.evaluate("()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);Lr=lBuild({mode:'la',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
        pg.add_script_tag(content=AXE)
        v = pg.evaluate("async()=>{const r=await axe.run('#lzCard',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(x=>x.id)}")
        pg.screenshot(path=f"/home/claude/work/test/lf_{name}.png")
        if claude: good = r["set"] and r["n1"] == 0 and r["n0"] == 0 and fort == ["Schliessen"] and not v and not errs
        else: good = r["set"] and r["n1"] == 3 and r["n0"] == 0 and r["steck"] == 3 and big and fort == ["Schliessen"] and not v and not errs
        ok &= bool(good)
        print(name, "OK" if good else "FEHLER", r, big, fort, v, errs)
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if ok else "FEHLER"); sys.exit(0 if ok else 1)
