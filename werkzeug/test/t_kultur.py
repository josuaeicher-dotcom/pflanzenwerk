"""Test der von Hand ausgesuchten Fotos (Josua und Nuria). Die Reihe «In der Gärtnerei» gibt es seit dem 23.12. nicht mehr, und ihre Fotos kommen nirgends mehr vor:
Steckbrief, Bearbeiten, Foto-Fragen (auch angefangene Runden), Lernfotos, Karteikarten, Fotos für unterwegs. Geblieben ist: falsche Internet-Fotos sind ausgeblendet oder
stehen in der richtigen Reihe, und zehn Gemüse (Blumenkohl usw.) zeigen unter «Ganze Pflanze» ihre eigenen Fotos, weil im Internet dort der Wildkohl kommt.
Aufruf: python3 werkzeug/test/t_kultur.py"""
import time, json, re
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
MOD = {"fehler": False}
def out(): return {"w": "", "v": 1, "s2": 1, "pflanze": [C("pflanze", 1), C("pflanze", 2)], "blatt": [C("blatt", 1)], "bluete": [C("bluete", 1)]}
REIHEN = ["Ganze Pflanze", "Blatt", "Blüte"]
HOLEN = """async la=>{const p=ALL.find(x=>x.la===la);S.open.add(p.id);render();listeFertig&&listeFertig();
  const sec=()=>document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] [data-wiki]');for(let i=0;i<60;i++){await new Promise(z=>setTimeout(z,100));const s=sec();if(s&&s.querySelectorAll('.wkrow').length>=3&&!/Wird geladen/.test(s.textContent))break}
  const s=sec();return {id:p.id,text:s.textContent,fig:s.querySelectorAll('figcaption').length,reihen:[...s.querySelectorAll('.wkrow')].map(x=>[x.querySelector('.wkhead b').textContent,[...x.querySelectorAll('img')].map(i=>i.src)])}}"""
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
                if u.startswith("https://upload.wikimedia.org/"): return r.fulfill(status=200, headers={"access-control-allow-origin": "*"}, content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>')
                return r.abort()
            ctx.route("**/*", route); MOD["fehler"] = False
            pg.goto(url); pg.wait_for_timeout(700)

            # --- Die Reihe ist weg, bei jeder Pflanze ---
            r = pg.evaluate("""async()=>{await kfHolen();const L=ALL.filter(p=>!p.deleted);return {n:L.length,kf:!!KF,mit:L.filter(p=>!kfNur(p)&&['kultur','pflanze','blatt','bluete'].some(k=>wkList(p,null,k).length)).map(p=>p.la)}}""")
            ok(r["n"] > 150 and r["kf"] and not r["mit"], f"{n} bei keiner von {r['n']} Pflanzen kommt noch ein Foto aus der Gärtnerei ({len(r['mit'])}: {r['mit'][:3]})")
            r = pg.evaluate(HOLEN, "Dianthus barbatus"); pid = r["id"]
            ok([x[0] for x in r["reihen"]] == REIHEN and "Gärtnerei" not in r["text"] and not r["fig"], f"{n} Bart-Nelke: Reihen {[x[0] for x in r['reihen']]}, {r['fig']} Beschriftungen")
            ok(all("/srv-" in s for x in r["reihen"] for s in x[1]) and [len(x[1]) for x in r["reihen"]] == [2, 1, 1], f"{n} Bart-Nelke: nur die normalen Internet-Fotos {[len(x[1]) for x in r['reihen']]}")

            # --- Aussortiert und umgeteilt gilt weiterhin. Hash und Dateiname gleich wie im Baukasten ---
            r = pg.evaluate("""id=>{const p=plantOf(id),u='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Test%20Bild_%28x%29.jpg/500px-Test.jpg?utm=1',v='https://upload.wikimedia.org/wikipedia/commons/a/ab/Test Bild_(x).jpg';
              const n=ljNorm(p.la),altW=KF.weg.get(n),altU=KF.um.get(n);const o={pflanze:[{u,a:'x'}],blatt:[],bluete:[]};KF.weg.delete(n);KF.um.delete(n);const vor=wkList(p,o,'pflanze').length;KF.weg.set(n,[kfHash(kfDatei(u))]);const nach=wkList(p,o,'pflanze').length;
              KF.weg.delete(n);KF.um.set(n,{[kfHash(kfDatei(u))]:'bluete'});const b=[wkList(p,o,'pflanze').length,wkList(p,o,'bluete').length];if(altU)KF.um.set(n,altU);else KF.um.delete(n);if(altW)KF.weg.set(n,altW);
              return {gleich:kfDatei(u)===kfDatei(v),h:kfHash('c:Test'),vor,nach,b}}""", pid)
            ok(r == {"gleich": True, "h": fnv("c:Test"), "vor": 1, "nach": 0, "b": [0, 1]}, f"{n} aussortiert und umgeteilt {r}")

            # --- Gross anzeigen, umordnen, entfernen, zurückholen ---
            sel = f'#list .p[data-id="{pid}"] [data-wiki]'
            pg.click(sel + " .wkrow .wkimg"); pg.wait_for_timeout(150); t = pg.inner_text("#wkBox .wkcap")
            ok(t.startswith("Dianthus barbatus – Ganze Pflanze · 1/") and "F1" in t and "Wikimedia" in t, f"{n} gross mit Fotograf und Quelle: {t}")
            kn = pg.evaluate("()=>[...document.querySelectorAll('#wkBox [data-wb=\"mv\"]')].map(b=>[b.textContent,b.hidden])"); ok([x[0] for x in kn if not x[1]] == ["→ Blatt", "→ Blüte"] and len(kn) == 3, f"{n} umordnen in die andern zwei Reihen {kn}")
            erst = pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel)
            pg.click('#wkBox [data-wb="rm"]'); pg.wait_for_timeout(150); ok(pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel) != erst, f"{n} entferntes Foto ist weg")
            pg.evaluate("()=>undoLast()"); pg.wait_for_timeout(150); ok(pg.evaluate("s=>document.querySelector(s+' .wkrow img').src", sel) == erst, f"{n} und kommt zurück")

            # --- Ein Foto, das jemand in die frühere Reihe verschoben hat, steht wieder an seinem normalen Platz ---
            r = pg.evaluate("""id=>{const p=plantOf(id),o=WK[id+'|'+p.la],u=o.pflanze[0].u;WKO[id]={h:[],m:{[u]:'kultur'}};const a=wkList(p,o,'pflanze').some(x=>x.u===u);WKO[id].m[u]='blatt';const b=[wkList(p,o,'pflanze').some(x=>x.u===u),wkList(p,o,'blatt').some(x=>x.u===u)];WKO[id].m[u]='kultur';return [a,b]}""", pid)
            ok(r == [True, [False, True]], f"{n} früher verschobenes Foto nicht verloren {r}")

            # --- Bearbeiten: drei Reihen, umteilen geht ---
            pg.evaluate("id=>openForm(id)", pid); pg.wait_for_function("()=>document.querySelectorAll('.wkfrow').length>=3", timeout=5000)
            r = pg.evaluate("""()=>{const R=[...document.querySelectorAll('.wkfrow')],S=[...document.querySelectorAll('.wkfrow select')];const a=[R.map(x=>x.querySelector('b').textContent.trim()),[...S[0].options].map(x=>x.textContent),S.map(x=>x.value)];S[0].value='blatt';S[0].dispatchEvent(new Event('change',{bubbles:true}));return a}""")
            pg.wait_for_timeout(200); v = pg.evaluate("id=>{const p=plantOf(id),n=['pflanze','blatt','bluete'].map(k=>wkList(p,WK[id+'|'+p.la],k).length);delete WKO[id];wkoSave();return n}", pid)
            ok([re.sub(r"\s*\d+$", "", x) for x in r[0]] == REIHEN and r[1] == REIHEN and r[2] == ["pflanze", "pflanze", "blatt", "bluete"] and v == [1, 2, 1], f"{n} Bearbeiten {r} {v}")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200); pg.evaluate("id=>{try{closeForm()}catch(e){}wkRepaint(plantOf(id))}", pid)

            # --- Foto-Fragen, angefangene Runden, Lernfotos, Karteikarten ---
            r = pg.evaluate("""id=>{const p=plantOf(id),o=WK[id+'|'+p.la],S=new Set(),A=new Set();for(let i=0;i<60;i++){const w=fotoWahl(p,o,null,new Set());S.add(w.u.replace(/.*\\//,''));A.add(fotoArt(w))}return [[...S].sort(),[...A].sort()]}""", pid)
            ok(r == [["srv-blatt1.jpg", "srv-bluete1.jpg", "srv-pflanze1.jpg", "srv-pflanze2.jpg"], ["Blatt", "Blüte", "Ganze Pflanze"]], f"{n} Foto-Fragen {r}")
            r = pg.evaluate("""id=>{const w={u:'https://upload.wikimedia.org/wikipedia/commons/a/ab/Topf.jpg',k:'pflanze',a:'A',l:'CC0',d:''},it=x=>lItemClean({id,mode:'foto',web:x}).web;return [it({...w,kf:'t'}),it({...w,kf:'s'}),!!it(w)]}""", pid)
            ok(r == [None, None, True], f"{n} angefangene Runde: altes Topf-Foto wird ersetzt {r}")
            r = pg.evaluate("""id=>{const d=document.createElement('div');d.innerHTML=lFotos(plantOf(id));return [d.firstChild.className,[...d.querySelectorAll('figcaption')].map(x=>x.textContent),[...d.querySelectorAll('img')].map(x=>x.src.replace(/.*\\//,''))]}""", pid)
            ok(r == ["lzfoto", REIHEN, ["srv-pflanze1.jpg", "srv-blatt1.jpg", "srv-bluete1.jpg"]], f"{n} Lernfotos {r}")
            r = pg.evaluate("""async id=>{const {out}=await kkPhotos([plantOf(id)],{stop:false},()=>{});const o=out.get(id);return Object.fromEntries(Object.entries(o).map(([k,u])=>[k,u.replace(/.*\\//,'')]))}""", pid)
            ok(r == {"pflanze": "srv-pflanze1.jpg", "blatt": "srv-blatt1.jpg", "bluete": "srv-bluete1.jpg"}, f"{n} Karteikarte {r}")

            # --- Gemüse, bei dem die Internet-Fotos in die Irre führen: eigene Fotos als normale Reihe. Hat die Liste keines (Josua), eine Pflanze dazu machen ---
            r = pg.evaluate("""()=>{let L=ALL.filter(p=>!p.deleted&&kfNur(p));const echt=L.length;if(!echt){const p=ALL.find(x=>!x.deleted&&x.la==='Abies alba'),v='brassica oleracea var. italica';KF.nur.add(ljNorm(p.la));KF.f.set(ljNorm(p.la),[...KF.f].find(([k])=>k===ljNorm('Brassica oleracea var. italica'))[1]);L=[p]}
              const X={u:'https://upload.wikimedia.org/falsch.jpg',a:'a'},o={pflanze:[X],blatt:[X],bluete:[X]};return {echt,la:L.map(p=>p.la),falsch:L.filter(p=>['pflanze','blatt','bluete'].some(k=>wkList(p,o,k).some(x=>x.u===X.u))).length,anz:L.map(p=>wkList(p,o,'pflanze').length)}}""")
            ok(r["echt"] == (0 if name == "Josua" else 10) and r["falsch"] == 0 and min(r["anz"]) >= 3, f"{n} {r['echt']} Gemüse zeigen nur ihre eigenen Fotos, Anzahl {r['anz']}")
            la = "Brassica oleracea var. italica" if r["echt"] else r["la"][0]; F = D["f"]["Brassica oleracea var. italica"]; datei = lambda s: re.sub(r"^\d+px-", "", pg.evaluate("s=>decodeURIComponent(s.split('/').pop())", s)); soll = [x[0].split("/")[-1] for x in F]
            ok(any(len(x[4]) > 1 for x in F), f"{n} Testfall hat ein Foto, das nicht in Fragen gehört")
            r = pg.evaluate(HOLEN, la); gid = r["id"]
            ok([x[0] for x in r["reihen"]] == REIHEN and [datei(s) for s in r["reihen"][0][1]] == soll[:3] and not r["reihen"][1][1] and not r["reihen"][2][1] and not r["fig"], f"{n} Broccoli-Fotos unter «Ganze Pflanze», ohne Beschriftung {[(x[0], len(x[1])) for x in r['reihen']]}")
            gut = {x[0].split("/")[-1] for x in F if len(x[4]) == 1}
            r = pg.evaluate("""id=>{const p=plantOf(id),o=WK[id+'|'+p.la],S=new Set();let art='';for(let i=0;i<80;i++){const w=fotoWahl(p,o,null,new Set());S.add(w.u);art=fotoArt(w)}const w=fotoWahl(p,o,null,new Set());
              return {S:[...S],art,kann:[fotoKann(p,null),fotoKann(p,new Set(['blatt']))],blatt:fotoWahl(p,o,new Set(['blatt']),new Set()),gleich:fotoGleich(p,w).length,wieder:!!lItemClean({id,mode:'foto',web:w}).web,tipp:tapOpts({id,mode:'foto'}).length}}""", gid)
            ok({datei(s) for s in r["S"]} == gut and r["art"] == "Ganze Pflanze" and r["kann"] == [True, False] and r["blatt"] is None and r["gleich"] == 1 and r["wieder"] and r["tipp"] == 5, f"{n} Foto-Fragen: nur Fotos ohne lesbaren Namen {len(r['S'])}/{len(F)}, {r['kann']}, gleich {r['gleich']}, {r['tipp']} Antworten")
            r = pg.evaluate("""async id=>{const p=plantOf(id),d=document.createElement('div');d.innerHTML=lFotos(p);const {out}=await kkPhotos([p],{stop:false},()=>{});return [[...d.querySelectorAll('img')].map(x=>x.src),[...d.querySelectorAll('figcaption')].map(x=>x.textContent),out.get(id)]}""", gid)
            ok(len(r[0]) == 1 and datei(r[0][0]) in gut and r[1] == ["Ganze Pflanze"] and list(r[2]) == ["pflanze"] and datei(r[2]["pflanze"]) in gut, f"{n} Lernfoto und Karteikarte ohne lesbaren Namen")
            r = pg.evaluate("""async id=>{if(!OFF_OK)return null;await caches.delete(OFF_C);await offOpen();await offRun([plantOf(id)]);const c=await caches.open(OFF_C),k=(await c.keys()).map(x=>x.url),t=document.getElementById('offMsg').textContent;await caches.delete(OFF_C);document.getElementById('offClose').click();return [k,t]}""", gid)
            ok(r is not None and sorted(datei(s) for s in r[0]) == sorted(soll[:3]), f"{n} Fotos für unterwegs {r and (len(r[0]), r[1])}")

            # --- Ohne Server: beim Gemüse bleiben die Fotos, bei den andern steht, warum nichts kommt ---
            MOD["fehler"] = True
            r = pg.evaluate("""async ids=>{localStorage.removeItem('pkc:wiki9');for(const k in WK)delete WK[k];window.wkLookup=async()=>{throw new Error('Netz weg')};for(const id of ids)S.open.delete(id);render();for(const id of ids)S.open.add(id);render();listeFertig&&listeFertig();
              const sec=id=>document.querySelector('#list .p[data-id="'+CSS.escape(id)+'"] [data-wiki]');for(let i=0;i<80;i++){await new Promise(z=>setTimeout(z,100));if(ids.every(id=>/onnte[n]? gerade nicht/.test((sec(id)||{}).textContent||'')||id===ids[0]&&sec(id)&&sec(id).querySelectorAll('img').length))break}await new Promise(z=>setTimeout(z,300));
              const d=document.createElement('div');d.innerHTML=lFotos(plantOf(ids[0]),1);const {out}=await kkPhotos([plantOf(ids[0])],{stop:false},()=>{});
              return {gem:sec(ids[0]).querySelectorAll('.wkrow:first-of-type img').length,normal:[sec(ids[1]).querySelectorAll('img').length,/konnten gerade nicht geladen werden/.test(sec(ids[1]).textContent)],lern:d.querySelectorAll('img').length,karte:Object.keys(out.get(ids[0]))}}""", [gid, pid])
            ok(r == {"gem": 3, "normal": [0, True], "lern": 1, "karte": ["pflanze"]}, f"{n} ohne Verbindung {r}")
            MOD["fehler"] = False
            ok(pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), f"{n} nichts ragt hinaus")
            ok(not errs, f"{n} keine JS-Fehler {errs}")
            ctx.close()
    # --- Datei: nur noch die Gemüse-Fotos, dazu die Korrekturen an den Internet-Fotos ---
    F = D["f"]; ok(set(F) == set(D["nur"]) and len(F) == 10, f"Datei: Fotos nur noch von {len(F)} Gemüsen")
    ok(len(D["weg"]) >= 140 and sum(map(len, D["weg"].values())) >= 240 and len(D["um"]) == 3, f"Datei: {sum(map(len, D['weg'].values()))} falsche Internet-Fotos bleiben ausgeblendet")
    ok(all(len(x) == 5 and "/" in x[0] and x[1] >= 400 and x[2] and x[3] and x[4][0] in "gvtabks" for L in F.values() for x in L), "Datei: alle mit Fotograf, Lizenz und Art")
    ok(all(re.match(r"CC|Public|No restr|Attribution|FAL|PD|Copyrighted free", x[3]) for L in F.values() for x in L), "Datei: nur freie Lizenzen")
    ok(open(str(pfade.NURIA) + "/kulturfotos.json", encoding="utf-8").read() == open(str(pfade.JOSUA) + "/kulturfotos.json", encoding="utf-8").read(), "Datei: bei beiden Seiten gleich")
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fails else "FEHLER %d" % fails); raise SystemExit(1 if fails else 0)
