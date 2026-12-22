"""«Auffrischen»: geübte Pflanzen kommen nach 1, 3, 7, 21 und 60 Tagen wieder dran. Startseite, Lernen, Lernplan, Fortschritt."""
import json, sys, time
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8831, claude=False)
time.sleep(1.2); fehler = 0
def ok(c, t):
    global fehler
    print(("ok " if c else "FAIL ") + t)
    if not c: fehler += 1
SETZE = """([st,plan])=>{const h=dayStart(Date.now()),o={},pl=ALL.filter(p=>!p.deleted&&p.de);
  st.forEach(([s,tage],i)=>{o[pl[i].id]={s,n:3,w:0,t:tage===0?Date.now()-1000:h-tage*864e5+9*36e5}});
  localStorage.setItem('pk:stats',JSON.stringify(o));plan?localStorage.setItem('pk:plan',JSON.stringify({date:plan})):localStorage.removeItem('pk:plan');
  localStorage.removeItem('pk:learn');Lr=null;render();return pl.slice(0,st.length).map(p=>p.id)}"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        print("==", name)
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860}, timezone_id="Europe/Zurich")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        ctx.add_init_script("try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){}")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(800)
        ok(pg.locator("#planBar").is_hidden(), "nichts geübt, kein Plan: keine Leiste")
        # Abstände: [Serie, vor Tagen] -> dran?
        faelle = [([0, 1], True), ([0, 0], False), ([1, 1], True), ([2, 2], False), ([2, 3], True), ([3, 6], False), ([3, 7], True), ([4, 20], False), ([4, 21], True), ([5, 59], False), ([5, 60], True)]
        ids = pg.evaluate(SETZE, [[f[0] for f in faelle], None])
        dran = pg.evaluate("wdhListe(statAll()).map(p=>p.id)")
        falsch = [f for f, i in zip(faelle, ids) if (i in dran) != f[1]]
        ok(not falsch, f"Abstände 1/3/7/21/60 Tage stimmen {falsch}")
        ok(dran[0] == ids[0], "unsichere zuerst")
        # Sommerzeit: 7 Tage über die Umstellung (28.3.2027) hinweg
        ok(pg.evaluate("wdhIn({s:3,t:new Date(2027,2,25,20,0).getTime()},dayStart(new Date(2027,3,1)))") == 0, "Abstand stimmt auch über die Zeitumstellung")
        t = pg.inner_text("#planBar"); ok("Heute wieder dran: 6 Pflanzen" in t and "Auffrischen (6)" in t, "Startseite: Leiste mit Anzahl " + t.replace("\n", " | ")[:120])
        pg.click("#wdhGo"); pg.wait_for_timeout(300)
        ok(pg.evaluate("lzOpen&&lzView==='run'&&Lr.total===6"), "Auffrischen startet mit genau diesen 6")
        # eine richtig beantworten -> heute nicht mehr dran, Serie wächst
        r = pg.evaluate("()=>{const c=Lr.cur;return [c.item.id,c.item.mode,statAll()[c.item.id].s,plantOf(c.item.id).de,plantOf(c.item.id).la]}")
        pg.fill("#lzCard [data-f]", r[3] if r[1] == "la" else r[4]); pg.click('#lzCard [data-lz="check"]'); pg.click('#lzCard [data-lz="next"]'); pg.wait_for_timeout(200)
        ok(pg.evaluate("([id,s])=>statAll()[id].s===Math.min(5,s+1)&&!wdhListe(statAll()).some(p=>p.id===id)", [r[0], r[2]]), "richtig: Serie wächst, heute nicht mehr dran")
        # Fortschritt
        pg.evaluate("()=>{Lr=null;lSave();lzShow('fort','#fortT')}"); t = pg.inner_text("#lzCard")
        ok("WIEDER DRAN" in t.upper() and "heute dran" in t, "Fortschritt zeigt «Wieder dran»")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), "nichts ragt seitlich hinaus")
        pg.evaluate("lzClose()")
        # mit Lernplan: sichere Pflanzen kommen zum Tagesziel dazu
        pg.evaluate(SETZE, [[[3, 8], [4, 30], [3, 1], [1, 5]], None])
        datum = pg.evaluate("()=>{const d=new Date();d.setDate(d.getDate()+100);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}")
        pg.evaluate(SETZE, [[[3, 8], [4, 30], [3, 1], [1, 5]], datum])
        i = pg.evaluate("planInfo()"); basis = max(5, -(-i["open"] // i["days"]))
        ok(i["wdh"] == 2 and i["rest"] == basis + 2, f"Lernplan: Tagesziel plus 2 zum Auffrischen {i}")
        pg.click("#planGo"); pg.wait_for_timeout(300)
        ok(pg.evaluate("n=>Lr.total===n", basis + 2), "«Heute lernen» enthält beides")
        ok(pg.evaluate("(()=>{const a=[Lr.cur.item.id,...Lr.queue.map(x=>x.id)];return new Set(a).size===a.length})()"), "keine Pflanze doppelt")
        pg.evaluate("()=>{Lr=null;lSave();lzClose()}")
        # alles sicher und frisch: Tagesziel erreicht, keine NaN
        pg.evaluate("d=>{const o={};ALL.forEach(p=>o[p.id]={s:4,n:5,w:0,t:Date.now()-864e5});localStorage.setItem('pk:stats',JSON.stringify(o));render()}", datum)
        t = pg.inner_html("#planBar"); ok("NaN" not in t and "Tagesziel erreicht" in t and "nichts zum Auffrischen" in t, "alles sicher: Tagesziel erreicht, keine kaputten Zahlen")
        # höchstens 20 pro Runde
        pg.evaluate("()=>{localStorage.removeItem('pk:plan');const o={};ALL.forEach(p=>o[p.id]={s:3,n:5,w:0,t:Date.now()-40*864e5});localStorage.setItem('pk:stats',JSON.stringify(o));render()}")
        ok("Auffrischen (20)" in pg.inner_text("#planBar"), "höchstens 20 pro Runde")
        # leere Angaben ergeben keine leere Zeile
        ok(pg.evaluate("rowsOf({la:'X y',de:'',syn:[],typs:['Staude'],flor:[],vw:[],fam:'',hoehe:'',farben:[],bluete:null,laub:'',st:'S',boden:'',verw:'',bes:'',merk:''},()=>true).every(r=>String(r[1]).trim())"), "leere Angaben: keine leere Zeile im Steckbrief")
        ok(not errs, f"keine JS-Fehler {errs}")
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fehler else f"{fehler} FEHLER"); sys.exit(1 if fehler else 0)
