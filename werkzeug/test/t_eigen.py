"""Test: eigene Fotos auf der öffentlichen Seite (auf dem Gerät gespeichert), Knopf in jeder Reihe der Internet-Fotos.
Aufruf nach dem Bauen: python3 werkzeug/test/t_eigen.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import JOSUA, NURIA, CLAUDE_J
import tempfile
from PIL import Image as _Bild
BLATT = os.path.join(tempfile.gettempdir(), "pk-test-blatt.jpg"); _Bild.new("RGB", (400, 300), (80, 140, 60)).save(BLATT)
import subprocess, time, json
from playwright.sync_api import sync_playwright
SRV = [(str(JOSUA), 8795), (str(NURIA), 8796)]
PAGES = {"Josua": "http://127.0.0.1:8795/index.html", "Nuria": "http://127.0.0.1:8796/index.html"}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860}); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        def route(r):
            u = r.request.url
            if "/api/fotos-pruefen" in u:
                n = len(json.loads(r.request.post_data or "{}").get("u", []))
                return r.fulfill(status=200, content_type="application/json", body=json.dumps({"k": ["pflanze"] * n, "q": [3] * n, "offen": 0}))
            if u.startswith("http://127.0.0.1"): return r.continue_()
            return r.fulfill(status=404, body="")
        pg.route("**/*", route); pg.add_init_script("window.PK_API=1")
        pg.goto(url); pg.wait_for_timeout(800)
        pid = pg.evaluate("()=>ALL[0].id")
        pg.evaluate("""async(pid)=>{const p=plantOf(pid);const C=(k,i)=>({u:'https://upload.wikimedia.org/'+k+i+'.jpg',b:'',a:'F'+i,l:'CC BY',d:'',s:'Wikimedia Commons',k});
          WK[p.id+'|'+p.la]={t:Date.now(),v:1,pflanze:[C('pflanze',1)],blatt:[],bluete:[]};
          const s=document.createElement('section');s.className='gk wk';s.dataset.wiki=p.id;s.id='testsec';document.body.prepend(s);wkPaint(s,p,WK[p.id+'|'+p.la])}""", pid)
        pg.wait_for_timeout(300)
        btns = pg.locator("#testsec [data-efadd]")
        ok(btns.count() == 3, f"{name}: in jeder Reihe ein Knopf «Eigenes Foto»")
        ok(pg.locator("#testsec").inner_text().count("Kein passendes freies Foto gefunden") == 2, f"{name}: leere Reihen zeigen Hinweis und Knopf")
        with pg.expect_file_chooser() as fc: pg.locator("#testsec [data-efadd='blatt']").click()
        fc.value.set_files(BLATT); pg.wait_for_timeout(1500)
        own = pg.locator("#testsec figure.eigen img")
        ok(own.count() == 1, f"{name}: eigenes Foto erscheint in der Reihe Blatt")
        w = pg.evaluate("async()=>{const a=await efAlle(document.querySelector('#testsec').dataset.wiki);const bm=await createImageBitmap(a[0].b);return [a.length,a[0].k,bm.width,a[0].b.size]}")
        ok(w[0] == 1 and w[1] == "blatt" and w[2] <= 1200, f"{name}: auf dem Gerät gespeichert, Reihe Blatt, verkleinert ({w[2]} px, {w[3]//1024} KB)")
        pg.reload(); pg.wait_for_timeout(800)
        n2 = pg.evaluate("async(pid)=>(await efAlle(pid)).length", pid)
        ok(n2 == 1, f"{name}: nach Neuladen noch da")
        pg.evaluate("""(pid)=>{const p=plantOf(pid);WK[p.id+'|'+p.la]={t:Date.now(),v:1,pflanze:[],blatt:[],bluete:[]};const s=document.createElement('section');s.dataset.wiki=p.id;s.id='testsec';document.body.prepend(s);wkPaint(s,p,WK[p.id+'|'+p.la])}""", pid)
        pg.wait_for_timeout(500)
        pg.locator("#testsec [data-efdel]").first.click(); pg.wait_for_timeout(500)
        ok(pg.evaluate("async(pid)=>(await efAlle(pid)).length", pid) == 0 and pg.locator("#testsec figure.eigen").count() == 0, f"{name}: eigenes Foto löschen")
        g = pg.evaluate("(pid)=>{S.edit=true;assets=assets||{};const p={...plantOf(pid),imgs:[]};return gallery(p)}", pid)
        ok("Foto hinzufügen:" not in g and "Noch kein Foto" not in g, f"{name}: öffentliche Seite zeigt keine leeren Foto-Reihen «Noch kein Foto»")
        ok(not errs, f"{name}: keine JS-Fehler {errs[:2]}")
        ctx.close()
    b.close()
finally:
  for pr in procs: pr.kill()
print("ALLE OK" if not fails else f"FEHLER {fails}")
