"""Sicherheits-Test: ein geteilter Link mit Schadcode in jedem Textfeld darf nirgends Code ausführen.
Übernimmt den Link, öffnet dann Liste, Steckbrief, Meine Listen, Lernen, Lerntest, Karteikarten, Familien und Pflanzenwerk.
Aufruf: python3 werkzeug/test/t_xss.py"""
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(8941)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

BOES = '<img src=x onerror="window.__xss=(window.__xss||0)+1">'
BAU = """async(B)=>{const p={la:'Xus boesus '+B,de:'Böse '+B,syn:['S '+B],fam:'F '+B,typ:'Staude',tags:[],hoehe:'1 m '+B,farben:[],bluete:[5,7],
  laub:'L '+B,st:'S',boden:'Bo '+B,verw:'V '+B,bes:'Be '+B,merk:'M '+B};
  const d={v:1,n:'Absender '+B,p:[p],l:[{n:'Liste '+B,i:[0]}]};return SH_PRE+await shZip(JSON.stringify(d))}"""
OEFFNE = [
    ("Steckbrief", "()=>{const c=[...document.querySelectorAll('#list .p')].find(x=>/Xus/.test(x.textContent));c&&c.click();const d=c&&c.querySelector('summary,button');d&&d.click()}"),
    ("Bearbeiten", "()=>{openForm(ALL.find(p=>/Xus boesus/.test(p.la)).id)}"),
    ("Meine Listen", "()=>{closeForm();lzOpenLists()}"),
    ("Lernen", "()=>{lzClose&&lzClose();const b=document.getElementById('lernBtn');b&&b.click()}"),
    ("Lerntest", "()=>{lzClose&&lzClose();const b=document.getElementById('quizBtn');b&&b.click()}"),
    ("Familien", "()=>{qzClose&&qzClose();const b=document.getElementById('famBtn');b&&b.click()}"),
    ("Pflanzenwerk", "()=>{const b=document.getElementById('pwBtn');b&&b.click()}"),
    ("Karteikarten", "()=>{const b=document.getElementById('kkBtn');b&&b.click()}"),
]
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = b.new_context(viewport={"width": 1100, "height": 900}, service_workers="block")
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []
            pg.add_init_script("window.print=()=>{};window.open=()=>null;")
            pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
            pg.on("dialog", lambda d: d.dismiss())
            pg.goto(url); pg.wait_for_timeout(1200)
            if not pg.evaluate("()=>typeof shZip==='function'"):
                print(f"   {name}: kein Teilen auf dieser Seite"); ctx.close(); continue
            code = pg.evaluate(BAU, BOES)
            pg.close(); pg = ctx.new_page()  # wie ein frisch angetippter Link
            pg.add_init_script("window.print=()=>{};window.open=()=>null;")
            pg.on("pageerror", lambda e: errs.append(str(e)[:150])); pg.on("dialog", lambda d: d.dismiss())
            pg.goto(url + "#teilen=" + code); pg.wait_for_timeout(1800)
            ok(pg.evaluate("()=>!!document.getElementById('shGo')"), f"{name}: Übernehmen-Fenster zeigt den Link")
            pg.evaluate("()=>{const g=document.getElementById('shGo');g&&g.click()}"); pg.wait_for_timeout(1200)
            da = pg.evaluate("()=>ALL.some(p=>/Xus boesus/.test(p.la))")
            if "Claude" in name:  # Claude-Versionen speichern nichts: dort muss das klar gesagt werden
                ok(not da and "nichts gespeichert" in pg.evaluate("()=>document.getElementById('shMsg')?.textContent||''"), f"{name}: sagt klar, dass hier nichts gespeichert wird")
                pg.evaluate("c=>{const t=document.getElementById('shIn');t.value=c;document.getElementById('shCheck').click()}", code); pg.wait_for_timeout(800)
                ok(not pg.evaluate("()=>window.__xss||0"), f"{name}: Vorschau führt keinen Schadcode aus")
                ctx.close(); continue
            ok(da, f"{name}: Pflanze aus dem Link übernommen")
            pg.reload(); pg.wait_for_timeout(1200)
            pg.evaluate("()=>{const q=document.getElementById('q');if(q){q.value='Xus';q.dispatchEvent(new Event('input'))}}"); pg.wait_for_timeout(400)
            wo = []
            if pg.evaluate("()=>window.__xss||0"): wo.append("Liste/Suche")
            for was, js in OEFFNE:
                try: pg.evaluate(js); pg.wait_for_timeout(500)
                except Exception as e: pass
                if pg.evaluate("()=>window.__xss||0") and was not in wo:
                    wo.append(was); pg.evaluate("()=>{window.__xss=0}")
            ok(not wo, f"{name}: Schadcode läuft nirgends {wo}")
            ok(not errs, f"{name}: keine JS-Fehler {errs[:3]}")
            ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
