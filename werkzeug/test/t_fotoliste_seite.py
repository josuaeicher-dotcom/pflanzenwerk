"""Test der Seite (Josua und Nuria): Steckbrief holt zuerst die fertige Fotoliste vom Server (/api/fotos-liste),
sonst sucht er wie bisher selber. Aufruf: python3 werkzeug/test/t_fotoliste_seite.py"""
import time, json
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8811)
time.sleep(1.2); fails = 0
MODUS = {"m": "liste"}
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
C = lambda k, i: {"u": "https://upload.wikimedia.org/srv-%s%d.jpg" % (k, i), "b": "", "a": "F%d" % i, "l": "CC BY", "d": "", "s": "Wikimedia Commons", "q": 3}
OUT = {"w": "", "v": 1, "s2": 1, "pflanze": [C("pflanze", 1), C("pflanze", 2)], "blatt": [C("blatt", 1)], "bluete": [C("bluete", 1)]}
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        if "Claude" in name: continue
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860})
        pg = ctx.new_page(); errs, fragen = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        def route(r):
            u = r.request.url
            if "/api/fotos-liste" in u:
                fragen.append(json.loads(r.request.post_data or "{}"))
                m = MODUS["m"]
                if m == "liste": return r.fulfill(status=200, content_type="application/json", body=json.dumps({"out": OUT, "offen": 0, "t": 1}))
                if m == "offen": return r.fulfill(status=200, content_type="application/json", body=json.dumps({"out": OUT, "offen": 4, "t": 1}))
                if m == "fehlt": return r.fulfill(status=200, content_type="application/json", body='{"fehlt":true}')
                if m == "kaputt": return r.fulfill(status=500, body="x")
                if m == "unsinn": return r.fulfill(status=200, content_type="application/json", body='{"out":{"pflanze":"<img>"}}')
            if u.startswith("http://127.0.0.1"): return r.continue_()
            return r.abort()
        ctx.route("**/*", route)
        pg.goto(url); pg.wait_for_timeout(900)
        T = """async(m)=>{window.__lk=0;window.wkLookup=async()=>{window.__lk++;return {w:'',t:Date.now(),v:1,s2:1,pflanze:[{u:'https://upload.wikimedia.org/selber.jpg'}],blatt:[],bluete:[]}};
          const o=await wkHol('Acer campestre','Baum');return {lk:window.__lk,srv:!!o.srv,n:wkAnz(o),alter:Math.round((Date.now()-o.t)/864e5),erst:o.pflanze[0].u}}"""
        MODUS["m"] = "liste"; r = pg.evaluate(T, "liste")
        ok(r["srv"] and r["lk"] == 0 and r["n"] == 4 and r["alter"] == 0, name + ": fertige Liste vom Server, keine eigene Suche %r" % r)
        ok(fragen and fragen[-1] == {"la": "Acer campestre", "typ": "Baum"}, name + ": fragt mit Name und Art %r" % (fragen[-1:],))
        MODUS["m"] = "offen"; r = pg.evaluate(T, "offen")
        ok(r["srv"] and r["alter"] == 59, name + ": noch nicht alles geprüft → nur 1 Tag gemerkt %r" % r)
        for m in ("fehlt", "kaputt", "unsinn"):
            MODUS["m"] = m; r = pg.evaluate(T, m)
            ok(not r["srv"] and r["lk"] == 1 and r["erst"].endswith("selber.jpg"), name + ": Server " + m + " → Seite sucht selber %r" % r)
        # ganzer Ablauf: Karte öffnen zeigt die Server-Fotos
        MODUS["m"] = "liste"
        r = pg.evaluate("""async()=>{localStorage.removeItem('pkc:wiki9');for(const k in WK)delete WK[k];
          const p=ALL.find(x=>!x.deleted);S.open.add(p.id);render();
          for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,100));const det=document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] .det');
            const im=det&&[...det.querySelectorAll('img')].map(x=>x.src).filter(s=>s.includes('srv-'));if(im&&im.length)return {n:im.length,ms:i*100}}
          return {n:0}}""")
        ok(r["n"] > 0, name + ": Steckbrief zeigt die Server-Fotos sofort %r" % r)
        ok(not errs, name + ": keine Fehler %r" % errs)
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fails else "FEHLER %d" % fails); raise SystemExit(1 if fails else 0)
