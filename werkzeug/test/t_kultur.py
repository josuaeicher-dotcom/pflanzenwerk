"""Test der Kulturfotos (Josua und Nuria): eigene Reihe «In der Gärtnerei» im Steckbrief, aussortierte und umgeteilte Internet-Fotos, Gemüse nur mit den richtigen Fotos,
Foto-Fragen, Lernfotos, Karteikarten, Bearbeiten, Fotos für unterwegs, ohne Internet. Aufruf: python3 werkzeug/test/t_kultur.py"""
import time, json, urllib.parse
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8837)
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
D = json.load(open(str(pfade.JOSUA) + "/kulturfotos.json", encoding="utf-8"))
C = lambda k, i: {"u": "https://upload.wikimedia.org/srv-%s%d.jpg" % (k, i), "b": "", "a": "F%d" % i, "l": "CC BY", "d": "", "s": "Wikimedia Commons", "q": 3}
def fnv(s):   # gleich wie in werkzeug/fotos/bauen.py und kfHash auf der Seite
    h = 2166136261
    for c in s: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return format(h, "08x")
MOD = {"extra": [], "fehler": False}
def out(): return {"w": "", "v": 1, "s2": 1, "pflanze": [C("pflanze", 1), C("pflanze", 2)] + MOD["extra"], "blatt": [C("blatt", 1)], "bluete": [C("bluete", 1)]}
gross = "https://upload.wikimedia.org/wikipedia/commons/"
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        if "Claude" in name: continue
        for w in (390, 1280):
            n = f"{name} {w}px:"
            ctx = b.new_context(service_workers="block", viewport={"width": w, "height": 860}); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            def route(r):
                u = r.request.url
                if "/api/fotos-liste" in u: return r.fulfill(status=500, body="x") if MOD["fehler"] else r.fulfill(status=200, content_type="application/json", body=json.dumps({"out": out(), "offen": 0, "t": 1}))
                if "/api/" in u: return r.fulfill(status=404, body="{}")
                if u.startswith("http://127.0.0.1"): return r.continue_()
                if u.startswith("https://upload.wikimedia.org/"): return r.fulfill(status=200, content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>')
                return r.abort()
            ctx.route("**/*", route); MOD["extra"] = []; MOD["fehler"] = False
            pg.goto(url); pg.wait_for_timeout(700)
            # eine Pflanze mit Kulturfotos, die auf beiden Seiten vorkommt
            la = pg.evaluate("async()=>{await kfHolen();const L=ALL.filter(p=>!p.deleted&&kfListe(p).length>=5&&kfListe(p).some(x=>'gvt'.includes(x.kf)));return L.map(p=>p.la)}")
            alle = pg.evaluate("()=>{const L=ALL.filter(p=>!p.deleted);return [L.length,L.filter(p=>kfListe(p).length).length]}")
            ok(alle[1] / alle[0] > .85, f"{n} {alle[1]} von {alle[0]} Pflanzen haben Kulturfotos")
            ziel = next(x for x in la if x in D["f"] and x in D["weg"]) if any(x in D["weg"] for x in la) else la[0]
            # Hash und Dateiname gleich wie im Baukasten: ein aussortiertes Foto verschwindet, ein umgeteiltes wechselt die Reihe
            r = pg.evaluate("""la=>{const p=ALL.find(x=>x.la===la),u='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Test%20Bild_%28x%29.jpg/500px-Test.jpg?utm=1',v='https://upload.wikimedia.org/wikipedia/commons/a/ab/Test Bild_(x).jpg';
              const n=ljNorm(la),alt=KF.weg.get(n);const o={pflanze:[{u,a:'x'}],blatt:[],bluete:[]};const vor=wkList(p,o,'pflanze').length;KF.weg.set(n,[kfHash(kfDatei(u))]);const nach=wkList(p,o,'pflanze').length;
              KF.weg.delete(n);const um=KF.um.get(n);KF.um.set(n,{[kfHash(kfDatei(u))]:'bluete'});const b=[wkList(p,o,'pflanze').length,wkList(p,o,'bluete').length];if(um)KF.um.set(n,um);else KF.um.delete(n);if(alt)KF.weg.set(n,alt);
              return {gleich:kfDatei(u)===kfDatei(v),h:kfHash('c:Test'),vor,nach,b}}""", ziel)
            ok(r == {"gleich": True, "h": fnv("c:Test"), "vor": 1, "nach": 0, "b": [0, 1]}, f"{n} aussortiert und umgeteilt {r}")
            # Steckbrief
            r = pg.evaluate("""async la=>{const p=ALL.find(x=>x.la===la);S.open.add(p.id);render();listeFertig&&listeFertig();
              const sec=()=>document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] [data-wiki]');for(let i=0;i<60;i++){await new Promise(z=>setTimeout(z,100));const s=sec();if(s&&s.querySelectorAll('.wkrow').length>=4)break}
              const s=sec();return {id:p.id,reihen:[...s.querySelectorAll('.wkrow')].map(x=>[x.querySelector('.wkhead b').textContent,x.querySelectorAll('.wkg figure').length,[...x.querySelectorAll('figcaption')].map(y=>y.textContent)])}}""", ziel)
            pid = r["id"]; R = r["reihen"]
            ok(len(R) == 4 and R[0][0] == "In der Gärtnerei" and R[0][1] == 3 and len(R[0][2]) == 3 and all(R[0][2]) and [x[0] for x in R[1:]] == ["Ganze Pflanze", "Blatt", "Blüte"] and not R[1][2], f"{n} «{ziel}»: Kulturreihe zuoberst, mit Beschriftung {R}")
            sel = f'#list .p[data-id="{pid}"] [data-wiki]'
            erst = pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel); e0 = D["f"][ziel][0]
            ok(urllib.parse.unquote(erst).startswith(gross) and e0[0].split("/")[-1] in urllib.parse.unquote(erst), f"{n} erstes Foto wie in der Datei")
            pg.click(sel + ' [data-wkmore="kultur"]'); z = pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel); ok(z != erst, f"{n} «Andere Fotos» blättert")
            pg.click(sel + ' [data-wkmore="kultur"]') if len(D["f"][ziel]) <= 6 else None
            # gross anzeigen, entfernen, zurückholen
            pg.evaluate("s=>{document.querySelector(s)._pg={}}", sel); pg.evaluate("id=>wkRepaint(plantOf(id))", pid)
            pg.click(sel + " .wkrow .wkimg"); pg.wait_for_timeout(150); t = pg.inner_text("#wkBox .wkcap"); ok(pg.locator("#wkBox").is_visible() and ziel in t and e0[2] in t and "Wikimedia" in t, f"{n} gross mit Fotograf und Lizenz: {t}")
            kn = pg.evaluate("()=>[...document.querySelectorAll('#wkBox [data-wb=\"mv\"]')].filter(b=>!b.hidden).map(b=>b.textContent)"); ok(len(kn) == 3 and not any("Gärtnerei" in x for x in kn), f"{n} umordnen in die andern drei Reihen {kn}")
            pg.click('#wkBox [data-wb="rm"]'); pg.wait_for_timeout(150); neu = pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel); ok(neu != erst, f"{n} entferntes Kulturfoto ist weg")
            pg.evaluate("()=>doUndo&&doUndo()") if pg.evaluate("()=>typeof doUndo==='function'") else pg.evaluate("id=>{WKO[id].h=[];wkoSave();wkRepaint(plantOf(id))}", pid)
            pg.wait_for_timeout(150); ok(pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel) == erst, f"{n} und kommt zurück")
            # Bearbeiten: Reihe steht da, ein Kulturfoto lässt sich in eine andere Reihe verschieben
            pg.evaluate("id=>openForm(id)", pid); pg.wait_for_function("()=>document.querySelectorAll('.wkfrow').length>=4", timeout=5000)
            r = pg.evaluate("""()=>{const R=[...document.querySelectorAll('.wkfrow')],k=R[0];const sel=k.querySelector('select');const o=[...sel.options].map(x=>x.textContent);sel.value='blatt';sel.dispatchEvent(new Event('change',{bubbles:true}));return [R.map(x=>x.querySelector('b').textContent.trim()),o]}""")
            pg.wait_for_timeout(200); v = pg.evaluate("id=>{const p=plantOf(id),n=[wkList(p,WK[id+'|'+p.la],'kultur').length,wkList(p,WK[id+'|'+p.la],'blatt').length];WKO[id].m={};wkoSave();return n}", pid)
            ok(r[0][0].startswith("In der Gärtnerei") and len(r[1]) == 4 and v == [len(D["f"][ziel]) - 1, 2], f"{n} Bearbeiten: umteilen geht {r} {v}")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            # Foto-Frage: Kulturfoto kommt vor, Name steht nirgends, gleiche Kulturfotos gelten als richtig
            r = pg.evaluate("""id=>{const p=plantOf(id),S=new Set();let k=0,n=0,nm=0;const o={pflanze:[],blatt:[],bluete:[]};const roh=kfListe(p);for(let i=0;i<60;i++){const w=fotoWahl(p,o,null,new Set());if(!w)continue;n++;if(w.kf){k++;S.add(fotoArt(w))}if(roh.some(x=>x.nm&&x.u===w.u))nm++}
              const w=fotoWahl(p,o,null,new Set()),h=roh.map(x=>fotoFrage({web:x},'data-lz')).join('').replace(/(src|href|srcset|data-src)="[^"]*"/g,'');const nurB=fotoWahl(p,o,new Set(['blatt']),new Set());return {n,k,nm,arten:[...S],name:h.toLowerCase().includes(p.de.toLowerCase())&&p.de.length>3,kann:fotoKann(p,null),nurB,gl:fotoGleich(p,w).length>=1,sauber:!!webSauber(w).kf}}""", pid)
            ok(r["n"] == 60 and r["k"] == 60 and r["nm"] == 0 and r["kann"] and not r["name"] and r["nurB"] is None and r["sauber"], f"{n} Foto-Frage mit Kulturfotos {r}")
            r = pg.evaluate("""()=>{const L=ALL.filter(p=>!p.deleted&&kfNur(p));return L.map(p=>[p.la,wkList(p,{pflanze:[{u:'https://x/1.jpg',a:'a'}],blatt:[],bluete:[]},'pflanze').length,kfListe(p).length])}""")
            ok(all(x[1] == 0 and x[2] >= 2 for x in r) and (len(r) >= 5 or "Josua" in name or "Nuria" in name), f"{n} Gemüse-Varietäten zeigen nur ihre eigenen Fotos ({len(r)})")
            if r:
                g = pg.evaluate("""la=>{const p=ALL.find(x=>x.la===la);const o=tapOpts({id:p.id,mode:'foto'});return o.map(i=>plantOf(i).la)}""", r[0][0]); ok(len(g) == 5, f"{n} Antworten zu «{r[0][0]}» {g}")
            # Lernfotos: 4 Fotos, zuerst die Kulturform
            r = pg.evaluate("""id=>{const p=plantOf(id);const h=lFotos(p);const d=document.createElement('div');d.innerHTML=h;return [d.firstChild.className,[...d.querySelectorAll('figcaption')].map(x=>x.textContent)]}""", pid)
            ok(r[0] == "lzfoto v4" and len(r[1]) == 4 and r[1][1:] == ["Ganze Pflanze", "Blatt", "Blüte"], f"{n} Lernfotos {r}")
            # Karteikarten: Kulturform statt Wildform
            r = pg.evaluate("""async id=>{const p=plantOf(id);const {out}=await kkPhotos([p],{stop:false},()=>{});return out.get(id)}""", pid)
            ok(r.get("pflanze", "").startswith(gross) and r.get("blatt", "").endswith("srv-blatt1.jpg"), f"{n} Karteikarte {r}")
            # ohne Server: Kulturfotos trotzdem da, die andern Reihen sagen warum
            MOD["fehler"] = True
            r = pg.evaluate("""async la=>{localStorage.removeItem('pkc:wiki9');for(const k in WK)delete WK[k];window.wkLookup=async()=>{throw new Error('Netz weg')};const p=ALL.find(x=>x.la===la);S.open.delete(p.id);render();S.open.add(p.id);render();
              const sec=()=>document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] [data-wiki]');for(let i=0;i<60;i++){await new Promise(z=>setTimeout(z,100));const s=sec();if(s&&/Konnte gerade nicht/.test(s.textContent))break}
              const s=sec();return [s.querySelectorAll('.wkrow').length,s.querySelectorAll('.wkrow:first-of-type img').length,(s.textContent.match(/Konnte gerade nicht geladen werden/g)||[]).length]}""", ziel)
            ok(r[0] == 4 and r[1] == 3 and r[2] == 3, f"{n} ohne Verbindung: Kulturfotos bleiben {r}")
            MOD["fehler"] = False
            ok(pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), f"{n} nichts ragt hinaus")
            ok(not errs, f"{n} keine JS-Fehler {errs}")
            ctx.close()
    # Datei: Aufbau
    F = D["f"]; ok(all(len(x) == 5 and "/" in x[0] and x[1] >= 400 and x[2] and x[3] and x[4][0] in "gvtabks" for L in F.values() for x in L), f"Datei: {sum(map(len, F.values()))} Fotos von {len(F)} Pflanzen, alle mit Fotograf, Lizenz und Art")
    ok(all(len({x[0] for x in L}) == len(L) for L in F.values()), "Datei: kein Foto doppelt bei derselben Pflanze")
    import re; ok(all(re.match(r"CC|Public|No restr|Attribution|FAL|PD|Copyrighted free", x[3]) for L in F.values() for x in L), "Datei: nur freie Lizenzen")
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fails else "FEHLER %d" % fails); raise SystemExit(1 if fails else 0)
