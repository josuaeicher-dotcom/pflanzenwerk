"""Tempo wie auf einem Handy: CPU 4x langsamer. Misst Start, Liste, Karte, Suche, Fenster."""
import sys, json, time
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
WER = sys.argv[1] if len(sys.argv) > 1 else "Josua"
procs, PAGES = pfade.seiten(8871, claude=False)
INIT = """(()=>{window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch(e){}})()"""
MESS = """async(js)=>{const t0=performance.now();const lt0=window.__lt.length;await (new Function('return ('+js+')()'))();
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));const t1=performance.now();
  await new Promise(r=>setTimeout(r,400));const lt=window.__lt.slice(lt0);return {ms:Math.round(t1-t0),lang:lt.reduce((s,x)=>s+x[1],0),max:Math.max(0,...lt.map(x=>x[1]))}}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    ctx.add_init_script(INIT)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    t0 = time.time(); pg.goto(PAGES[WER], wait_until="load"); tl = time.time() - t0
    pg.wait_for_timeout(2500)
    nav = pg.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0];const fcp=performance.getEntriesByName('first-contentful-paint')[0];
      return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:fcp?Math.round(fcp.startTime):null,
      lange:window.__lt.filter(x=>x[1]>50),summe:window.__lt.reduce((s,x)=>s+x[1],0),karten:document.querySelectorAll('#list .p').length,
      dom:document.getElementsByTagName('*').length}}""")
    print("START", json.dumps(nav), "laden_s", round(tl, 2))
    T = [
     ("Karte öffnen", "()=>{document.querySelector('#list .p .head').click()}"),
     ("Karte schliessen", "()=>{document.querySelector('#list .p.open .head').click()}"),
     ("Suche 'a'", "()=>{const q=document.getElementById('q');q.value='a';q.dispatchEvent(new Event('input',{bubbles:true}))}"),
     ("Suche 'ac'", "()=>{const q=document.getElementById('q');q.value='ac';q.dispatchEvent(new Event('input',{bubbles:true}))}"),
     ("Suche leeren", "()=>{const q=document.getElementById('q');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))}"),
     ("Filter öffnen", "()=>{document.getElementById('fbtn').click()}"),
     ("Filter Staude", "()=>{const b=[...document.querySelectorAll('#fTyp button')].find(x=>x.textContent.startsWith('Staude'));b&&b.click()}"),
     ("Filter zurück", "()=>{document.getElementById('reset').click()}"),
     ("Filter zu", "()=>{document.getElementById('fbtn').click()}"),
     ("Angaben: Familie aus", "()=>{document.getElementById('vbtn').click();const b=[...document.querySelectorAll('#vChips button')].find(x=>/Familie/.test(x.textContent));b&&b.click()}"),
     ("Angaben: alle", "()=>{document.getElementById('vAll').click();document.getElementById('vbtn').click()}"),
     ("Blüht jetzt an", "()=>{document.getElementById('nowBtn').click()}"),
     ("Blüht jetzt aus", "()=>{document.getElementById('nowBtn').click()}"),
     ("Lernen öffnen", "()=>{document.getElementById('lernBtn').click()}"),
     ("Lernen starten", "()=>{const b=[...document.querySelectorAll('#lzCard button')].find(x=>/Los geht/.test(x.textContent));b&&b.click()}"),
     ("Lernen zu", "()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));const s=document.getElementById('lern');if(!s.hidden){const b=[...s.querySelectorAll('button')].find(x=>/Schliessen|Beenden/.test(x.textContent));b&&b.click()}}"),
     ("Lerntest öffnen", "()=>{document.getElementById('quizBtn').click()}"),
     ("Lerntest zu", "()=>{const s=document.getElementById('quiz');const b=[...s.querySelectorAll('button')].find(x=>/Schliessen/.test(x.textContent));b&&b.click()}"),
     ("Fortschritt", "()=>{document.getElementById('fortBtn').click()}"),
     ("Fortschritt zu", "()=>{const b=[...document.querySelectorAll('.sheet:not([hidden]) button, dialog[open] button')].find(x=>/Schliessen/.test(x.textContent));b&&b.click()}"),
     ("Familien", "()=>{document.getElementById('famBtn').click()}"),
     ("Familien zu", "()=>{const b=[...document.querySelectorAll('.sheet:not([hidden]) button, dialog[open] button')].find(x=>/Schliessen/.test(x.textContent));b&&b.click()}"),
     ("Pflanzenwerk", "()=>{document.getElementById('pwBtn').click()}"),
     ("Pflanzenwerk zu", "()=>{const b=[...document.querySelectorAll('.sheet:not([hidden]) button, dialog[open] button')].find(x=>/Schliessen/.test(x.textContent));b&&b.click()}"),
     ("Konto", "()=>{document.getElementById('kontoBtn').click()}"),
     ("Konto zu", "()=>{const b=[...document.querySelectorAll('#konto button')].find(x=>/Schliessen/.test(x.textContent));b&&b.click()}"),
     ("Aussehen", "()=>{awOeffnen('hg')}"),
     ("Neue Pflanze", "()=>{const s=document.querySelector('#awPanel');if(s)s.hidden=true;document.getElementById('addBtn').click()}"),
    ]
    for name, js in T:
        try: r = pg.evaluate(MESS, js)
        except Exception as e: r = str(e)[:120]
        print(f"{name:28s}", r)
    ctx.close(); b.close()
for pr in procs: pr.terminate()
