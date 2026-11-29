"""Test der Seite (alle 4): Teil-Ergebnisse aus dem Foto-Gedächtnis (öffentlich) und Hinweis statt leerer Internet-Fotos (Claude-Seiten).
Aufruf nach dem Bauen: python3 werkzeug/test/t_gedaechtnis_seite.py"""
import subprocess, time, json, sys
from playwright.sync_api import sync_playwright
SRV = [("/home/claude/repo", 8791), ("/home/claude/https-nuria-willi-pflanzenwerk", 8792), ("/home/claude/out", 8793)]
PAGES = {"Josua": "http://127.0.0.1:8791/index.html", "Nuria": "http://127.0.0.1:8792/index.html",
         "Josua-Claude": "http://127.0.0.1:8793/josua_claude.html", "Nuria-Claude": "http://127.0.0.1:8792/werkzeug/claude_index.html"}
PUB = {"Josua-Claude": "https://josua-eicher.pflanzenwerk.workers.dev/", "Nuria-Claude": "https://nuria-willi.pflanzenwerk.workers.dev/"}
# Antwort des Gedächtnisses: Urteil je Foto-Name; None = noch offen
URTEIL = {"pflanze1": "pflanze", "pflanze2": None, "pflanze3": None, "blatt1": "blatt", "blatt2": "x", "blatt3": None, "bluete1": None}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
LOOK = """async(alleOffen)=>{
  const C=(k,i,z)=>({u:'https://upload.wikimedia.org/'+k+i+'.jpg',b:'',a:'F'+i,l:'CC BY',d:'',s:'Wikimedia Commons',k,...(z?{z:1}:{})});
  const pool={pflanze:[C('pflanze',1,1),C('pflanze',2,1),C('pflanze',3,0)],blatt:[C('blatt',1,1),C('blatt',2,1),C('blatt',3,1)],bluete:[C('bluete',1,1)]};
  window.__alleOffen=alleOffen;
  window.wkCands=async()=>({wd:{wiki:''},pool,cand:[...pool.pflanze,...pool.blatt,...pool.bluete]});
  const o=await wkLookup('Acer campestre','Baum');
  const n=x=>x.u.split('/').pop().replace('.jpg','');
  return {alter:Math.round((Date.now()-o.t)/864e5),v:o.v,pf:o.pflanze.map(n),bl:o.blatt.map(n),bu:o.bluete.map(n)}}"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        claude = "Claude" in name
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860})
        pg = ctx.new_page(); errs, fremd = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        def route(r):
            u = r.request.url
            if u.startswith("http://127.0.0.1") and "/api/fotos-pruefen" in u:
                body = json.loads(r.request.post_data or "{}"); names = [x.split("/")[-1].replace(".jpg", "") for x in body.get("u", [])]
                alle = pg.evaluate("()=>!!window.__alleOffen")
                k = [None if alle else URTEIL.get(n) for n in names]
                return r.fulfill(status=200, content_type="application/json", body=json.dumps({"k": k, "q": [3 if v else None for v in k], "offen": sum(1 for v in k if v is None), "hit": 0, "n2": 0}))
            if u.startswith("http://127.0.0.1"): return r.continue_()
            if not any(h in u for h in ("fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com")): fremd.append(u)  # auf Claude-Seiten erlaubt
            return r.abort()
        ctx.route("**/*", route)
        pg.goto(url); pg.wait_for_timeout(900)
        if not claude:
            r = pg.evaluate(LOOK, False)
            ok(r["alter"] == 59 and r["v"] == 1, name + ": Teil-Ergebnis nur 1 Tag gemerkt %r" % r)
            ok(r["pf"] == ["pflanze1", "pflanze2"], name + ": Ganze Pflanze: geprüft + offenes aus sicherer Quelle %r" % r["pf"])
            ok(r["bl"] == ["blatt1", "blatt3"], name + ": Blatt: «anderes» weg, offenes aufgefüllt %r" % r["bl"])
            ok(r["bu"] == ["bluete1"], name + ": Blüte: leere Reihe mit offenem Foto gefüllt %r" % r["bu"])
            r = pg.evaluate(LOOK, True)
            ok(r["alter"] == 59 and r["v"] == 0 and r["pf"] == ["pflanze1", "pflanze2", "pflanze3"], name + ": alles offen → wie bisher ungeprüft, 1 Tag %r" % r)
            r = pg.evaluate("""()=>{const p=ALL.find(x=>!x.deleted);S.open.add(p.id);render();const det=document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] .det');
              return {wiki:!!det.querySelector('[data-wiki]'),hinweis:!!det.querySelector('.wk-claude')}}""")
            ok(r["wiki"] and not r["hinweis"], name + ": Karte zeigt Internet-Fotos wie bisher")
        else:
            r = pg.evaluate("""async()=>{const p=ALL.find(x=>!x.deleted);S.open.add(p.id);render();await new Promise(r=>setTimeout(r,500));
              const det=document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] .det'),h=det.querySelector('.wk-claude'),a=h&&h.querySelector('a');
              S.show.add('fotos');pdtRender();const d=document.querySelector('#pdt details.mini');if(d)d.open=true;await new Promise(r=>setTimeout(r,400));
              return {wiki:!!det.querySelector('[data-wiki]'),text:h?h.textContent:'',href:a?a.href:'',target:a?a.target:'',
                pdt:!!document.querySelector('#pdt .wk-claude'),pdtWiki:!!document.querySelector('#pdt [data-wiki]'),leer:document.body.innerText.includes('Kein passendes freies Foto')}}""")
            ok(not r["wiki"] and "nur auf der öffentlichen Seite" in r["text"], name + ": Karte: Hinweis statt leerer Internet-Fotos")
            ok(r["href"] == PUB[name] and r["target"] == "_blank", name + ": Link zur richtigen öffentlichen Seite %r" % r["href"])
            ok(r["pdt"] and not r["pdtWiki"], name + ": Pflanze des Tages: Hinweis im Steckbrief")
            ok(not r["leer"], name + ": nirgends «Kein passendes freies Foto»")
            tot = pg.evaluate("()=>wkVerify.toString().includes('SAMPLE')||kkAsk.toString().includes('SAMPLE')")
            ok(not tot, name + ": keine tote Claude-Fotoprüfung mehr im Code")
            pg.wait_for_timeout(500)
            ok(not fremd, name + ": keine Anfragen an fremde Seiten %r" % fremd[:3])
        ok(not errs, name + ": keine JS-Fehler %r" % errs)
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("FEHLER %d" % fails if fails else "ALLE OK")
sys.exit(1 if fails else 0)
