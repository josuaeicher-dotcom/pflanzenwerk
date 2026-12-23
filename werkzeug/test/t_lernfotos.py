import subprocess, time, sys, base64
import pfade
from playwright.sync_api import sync_playwright
AXE = pfade.axe()
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
procs, PAGES = pfade.seiten(8801)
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
        r = pg.evaluate("""async()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);if(typeof kfHolen==='function')await kfHolen();
          const soll=3+(typeof kfListe==='function'&&kfListe(p).length?1:0);   // vier, wenn es dazu ein Foto aus der Gärtnerei gibt
          const mk=k=>[1,2].map(i=>({u:'https://upload.wikimedia.org/x-'+k+i+'.jpg',a:'F '+i,l:'CC BY',d:'',s:'Wikimedia Commons'}));
          WK[p.id+'|'+p.la]={w:'',t:Date.now(),v:1,pflanze:mk('p'),blatt:mk('l'),bluete:mk('f')};
          lzOpenDialog();const set=!!document.querySelector('#lzCard input[name=lzFoto]:checked');
          const go=()=>{Lr=lBuild({mode:'la',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()};
          go();const n1=document.querySelectorAll('#lzFoto img').length;
          LC.foto=false;go();const n0=document.querySelectorAll('#lzFoto img').length;LC.foto=true;go();
          document.querySelector('[data-lz=skip]').click();await new Promise(r=>setTimeout(r,300));
          const d=document.querySelector('#lzCard details.mini');d.open=true;await new Promise(r=>setTimeout(r,700));
          return {la:p.la,soll,set,n1,n0,steck:document.querySelectorAll('#lzCard details.mini .wkrow').length,hint:!!document.querySelector('#lzCard details.mini .wk-claude')}}""")
        big = None
        if not claude:
            pg.evaluate("()=>{lzShow('run');}")
            pg.evaluate("()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);Lr=lBuild({mode:'de',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
            pg.click("#lzFoto .lzfb"); pg.wait_for_timeout(250)
            big = pg.evaluate("()=>{const d=document.querySelector('dialog[open]'),p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);return !!d&&!d.textContent.includes(p.la)&&!d.querySelector('img').alt.includes(p.la)}")   # gross zeigen, ohne die Antwort zu verraten
            pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        fort = pg.evaluate("()=>{lzShow('fort');return [...document.querySelectorAll('#lzCard .qnav .btn')].map(b=>b.textContent)}")
        pg.evaluate("()=>{const p=ALL.find(x=>!x.deleted&&!(x.imgs||[]).length);Lr=lBuild({mode:'la',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
        pg.add_script_tag(content=AXE)
        v = pg.evaluate("async()=>{const r=await axe.run('#lzCard',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(x=>x.id)}")
        pg.screenshot(path=f"{pfade.BILDER}/lf_{name}.png")
        if claude: good = r["set"] and r["n1"] == 0 and r["n0"] == 0 and fort == ["Schliessen"] and not v and not errs
        else: good = r["set"] and r["n1"] == r["soll"] and r["n0"] == 0 and r["steck"] == r["soll"] and big and fort == ["Schliessen"] and not v and not errs
        ok &= bool(good)
        print(name, "OK" if good else "FEHLER", r, big, fort, v, errs)
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if ok else "FEHLER"); sys.exit(0 if ok else 1)
