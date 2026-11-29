"""Test der neuen Funktionen auf allen 4 Seiten: Namen erklärt, Neophyten, Familien, Karteikarten, Fotos für unterwegs,
«Stimmt etwas nicht?» mit KI, Prüfliste, Teilen per Link, Farbwahl; dazu axe in den neuen Fenstern."""
import subprocess, time, json, sys, base64
from playwright.sync_api import sync_playwright
AXE = open('/home/claude/audit2/node_modules/axe-core/axe.min.js').read()
SRV = [("/home/claude/repo", 8771), ("/home/claude/https-nuria-willi-pflanzenwerk", 8772), ("/home/claude/out", 8773)]
PAGES = {"Josua": "http://127.0.0.1:8771/index.html", "Nuria": "http://127.0.0.1:8772/index.html",
         "Josua-Claude": "http://127.0.0.1:8773/josua_claude.html", "Nuria-Claude": "http://127.0.0.1:8772/werkzeug/claude_index.html"}
ONLY = sys.argv[1:]
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
procs = [subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, port in SRV]
time.sleep(1.2)
allbad = 0
def axe(pg, what, bad):
    v = pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(x=>x.id+':'+x.nodes.length+':'+x.nodes[0].target.join(' '))}")
    if v: bad.append(what + " axe: " + "; ".join(v))
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        if ONLY and name not in ONLY: continue
        pub = "Claude" not in name
        for W in (390, 1100):
            ctx = b.new_context(service_workers="block", viewport={"width": W, "height": 860})
            ctx.add_init_script("window.print=()=>{window.__printed=(window.__printed||0)+1}")
            pg = ctx.new_page(); errs, bad = [], []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            calls = []
            def api(r):
                calls.append(json.loads(r.request.post_data or "{}"))
                r.fulfill(status=200, content_type="application/json", body=json.dumps({"urteil": "falsch", "vorschlag": [2, 4], "has": True, "grund": "Blüht von Februar bis April."}))
            def img(r):
                r.fulfill(status=200, content_type="image/png", headers={"access-control-allow-origin": "*"}, body=PNG)
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else (img(r) if r.request.url.startswith("https://upload.wikimedia.org/") else r.abort()))
            ctx.route("**/api/pruefen", api)
            pg.goto(url); pg.wait_for_timeout(900)
            # --- Namen erklärt in der Karte und im Lernen (Merkhilfe-Schalter) ---
            r = pg.evaluate("""()=>{const p=ALL.find(x=>x.la==='Abies alba');S.show.add('merk');S.open.add(p.id);render();
              const det=document.querySelector('#list .p[data-id="'+CSS.escape(p.id)+'"] .det').textContent;
              const box=merkBox(p);S.show.delete('merk');const box2=merkBox(p);const rows=rowsOf(p,k=>S.show.has(k)).map(r=>r[0]);S.show.add('merk');
              return {det:det.includes('Name erklärt')&&det.includes('alba = weiss'),box:box.includes('alba</i> = weiss'),box2,rows}}""")
            if not (r["det"] and r["box"] and r["box2"] == "" and "Name erklärt" not in r["rows"]): bad.append("Namen erklärt: %r" % r)
            # --- Neophyten ---
            r = pg.evaluate("""()=>{const L=ALL.filter(x=>!x.deleted&&neoOf(x)).map(x=>x.la+':'+neoOf(x).c);S.sp.add('n');render();const n=document.querySelectorAll('#list .p').length;S.sp.delete('n');render();
              const pills=[...document.querySelectorAll('#list .pill.neo')].map(x=>x.textContent);return {L,n,pills}}""")
            exp = 2 if name.startswith("Josua") else 4
            if len(r["L"]) != exp or r["n"] != exp or len(r["pills"]) != exp: bad.append("Neophyten: %r" % r)
            if name.startswith("Nuria") and "Trachycarpus fortunei:k" not in r["L"]: bad.append("Hanfpalme fehlt: %r" % r["L"])
            # --- Familien ---
            pg.click("#famBtn"); pg.wait_for_timeout(150)
            r = pg.evaluate("()=>({n:document.querySelectorAll('#famL details').length,nodesc:[...document.querySelectorAll('#famL .fx')].filter(x=>x.textContent.startsWith('Für diese')).length})")
            if r["n"] < 50 or r["nodesc"]: bad.append("Familien: %r" % r)
            pg.add_script_tag(content=AXE)
            pg.click("#famL details summary"); axe(pg, "Familien", bad)
            pg.fill("#famQ", "rosen"); pg.wait_for_timeout(100)
            vis = pg.evaluate("()=>[...document.querySelectorAll('#famL details')].filter(x=>!x.hidden).map(x=>x.dataset.f)")
            if "Rosaceae" not in vis: bad.append("Familiensuche: %r" % vis)
            pg.evaluate("()=>{const d=document.querySelector('#famL details[data-f=\"Rosaceae\"]');d.open=true}")
            pg.click('#famL button[data-fam="Rosaceae"]'); pg.wait_for_timeout(200)
            r = pg.evaluate("()=>({fam:S.fam,open:document.getElementById('shBox').open,all:[...document.querySelectorAll('#list .p')].every(a=>{const p=plantOf(a.dataset.id);return famKey(p.fam)==='Rosaceae'}),n:document.querySelectorAll('#list .p').length})")
            if not (r["fam"] == "Rosaceae" and not r["open"] and r["all"] and r["n"] > 3): bad.append("Familie filtern: %r" % r)
            pg.evaluate("()=>{S.fam='';const s=document.getElementById('fFam');if(s)s.value='';render()}")
            # --- Karteikarten: Auswahl, Fotos mit KI-Wahl, Druck als PDF ---
            def waehl(r):
                calls.append({"waehlen": json.loads(r.request.post_data or "{}")})
                n = len(json.loads(r.request.post_data or "{}").get("items", []))
                r.fulfill(status=200, content_type="application/json", body=json.dumps({"b": [2] * n}))
            ctx.route("**/api/fotos-waehlen", waehl)
            ids = pg.evaluate("""()=>{const L=ALL.filter(p=>!p.deleted&&/^Acer /.test(p.la)).slice(0,3);
              const mk=(k,n)=>[1,2,3].map(i=>({u:'https://upload.wikimedia.org/'+n+'-'+k+i+'.jpg',b:'https://upload.wikimedia.org/'+n+'-'+k+i+'.jpg',a:'F'+i,l:'CC BY',d:'',s:'Wikimedia Commons'}));
              L.forEach((p,n)=>{WK[p.id+'|'+p.la]={w:'',t:Date.now(),v:1,pflanze:mk('p',n),blatt:mk('l',n),bluete:mk('f',n)}});
              localStorage.removeItem('pkc:kkpick');if(!pg_claude_sample_set()){};return L.map(p=>p.id)}""".replace("if(!pg_claude_sample_set()){};", "" if pub else "SAMPLE={limits:async()=>({images:true}),json:async(q,o)=>{window.__kkq=(window.__kkq||0)+1;return {best:3}}};"))
            pg.click("#mDruck summary"); pg.click("#kkBtn"); pg.wait_for_timeout(150); axe(pg, "Karteikarten-Fenster", bad)
            pg.click(".kkpick summary"); pg.click("#kkNone")
            for x in ids: pg.check('#kkL input[value="%s"]' % x)
            if pg.inner_text("#kkN") != str(len(ids)): bad.append("Auswahl zählt falsch: %s" % pg.inner_text("#kkN"))
            pg.click("#kkPrep"); pg.wait_for_function("()=>!document.getElementById('kkGo').hidden", timeout=8000)
            axe(pg, "Karteikarten bereit", bad)
            with ctx.expect_page() as pi:
                pg.click("#kkGo")
            pop = pi.value; pop.wait_for_load_state(); pop.wait_for_timeout(900)
            r = pop.evaluate("()=>({rows:document.querySelectorAll('.falt .r').length,imgs:[...document.querySelectorAll('.ph img')].map(i=>i.getAttribute('src').split('/').pop()),ok:[...document.querySelectorAll('.ph img')].every(i=>i.complete&&i.naturalWidth>0),printed:window.__printed||0,h:Math.round(document.querySelector('.falt .r').getBoundingClientRect().height)})")
            # Claude-Seiten dürfen keine fremden Bilder laden: dort nur eigene Fotos (hier keine) auf den Karten
            exp = [("%d-%s3.jpg" % (n, k)) for n in range(len(ids)) for k in "plf"] if pub else []
            if not (r["rows"] == len(ids) and sorted(r["imgs"]) == sorted(exp) and r["ok"] and r["printed"] >= 1 and 185 <= r["h"] <= 192): bad.append("Karteikarten mit Fotos: %r erwartet %r" % (r, exp))
            if pub and not any("waehlen" in c for c in calls): bad.append("KI-Fotowahl nicht gefragt")
            if not pub and pg.evaluate("()=>window.__kkq||0"): bad.append("Claude-Fotowahl gefragt, obwohl keine Internet-Fotos")
            if W == 1100:
                pop.pdf(path="/home/claude/work/test/%s_karten.pdf" % name, prefer_css_page_size=True, print_background=True)
            pop.close()
            # beidseitig, 9 Pflanzen ohne Fotos -> 2 Bogen = 4 Seiten
            pg.click("#kkAll"); pg.uncheck("#kkFoto"); pg.check('input[name="kkMode"][value="dup"]'); pg.uncheck('[data-kf="st"]'); pg.check('[data-kf="fam"]')
            nine = pg.evaluate("()=>[...document.querySelectorAll('#kkL input')].slice(0,9).map(x=>x.value)")
            pg.click("#kkNone")
            for x in nine: pg.check('#kkL input[value="%s"]' % x)
            pg.click("#kkPrep"); pg.wait_for_function("()=>!document.getElementById('kkGo').hidden", timeout=5000)
            with ctx.expect_page() as pi:
                pg.click("#kkGo")
            pop = pi.value; pop.wait_for_load_state(); pop.wait_for_timeout(500)
            r = pop.evaluate("()=>({secs:document.querySelectorAll('.dup').length,f:document.querySelectorAll('.c.f').length,b:document.querySelectorAll('.c.b:not(.leer)').length})")
            if r != {"secs": 4, "f": 9, "b": 9}: bad.append("Karteikarten beidseitig: %r" % r)
            dts = pop.evaluate("()=>[...new Set([...document.querySelectorAll('dt')].map(x=>x.textContent))]")
            if "Standort" in dts or "Familie" not in dts: bad.append("Angaben-Wahl Rückseite: %r" % dts)
            if W == 1100:
                pop.pdf(path="/home/claude/work/test/%s_dup.pdf" % name, prefer_css_page_size=True, print_background=True)
            pop.close(); pg.click("#kkClose")
            pg.click("#mDruck summary"); pg.click("#kkBtn"); pg.wait_for_timeout(150)
            if pg.is_checked('[data-kf="st"]') or not pg.is_checked('[data-kf="fam"]'): bad.append("Wahl Rückseite nicht gemerkt")
            pg.check('[data-kf="st"]'); pg.click("#kkClose")
            # --- Rückgängig bei Internet-Fotos ---
            if pub and pg.evaluate("()=>S.edit"):
                pg.evaluate("id=>{openForm(id)}", ids[0]); pg.wait_for_timeout(300)
                before = pg.evaluate("id=>JSON.stringify(WKO[id]||null)", ids[0])
                sel = pg.query_selector("#f_wk [data-wkmv]")
                if not sel: bad.append("Formular: keine Foto-Verschieben-Auswahl")
                else:
                    pg.select_option("#f_wk [data-wkmv] >> nth=0", "bluete"); pg.wait_for_timeout(200)
                    moved = pg.evaluate("id=>JSON.stringify(WKO[id]||null)", ids[0])
                    vis = pg.evaluate("()=>!document.getElementById('undoBtn').hidden")
                    pg.click("#toast .tbtn", timeout=3000); pg.wait_for_timeout(300)
                    after = pg.evaluate("id=>JSON.stringify(WKO[id]||null)", ids[0])
                    if not (moved != before and vis and after == before): bad.append("Foto-Rückgängig: vorher %s, verschoben %s, Knopf %s, nachher %s" % (before, moved, vis, after))
                pg.evaluate("()=>closeForm()")
            # --- Fotos für unterwegs (nur öffentliche Seiten) ---
            has_off = pg.evaluate("()=>!!document.getElementById('offBtn')")
            if has_off != pub: bad.append("Knopf Fotos für unterwegs: %r" % has_off)
            if pub:
                pg.evaluate("""()=>{const p=ALL.find(x=>x.la==='Abies alba');const key=p.id+'|'+p.la;
                  WK[key]={w:'',t:Date.now(),v:1,pflanze:[{u:'https://upload.wikimedia.org/a1.jpg',b:'https://upload.wikimedia.org/a1.jpg',a:'A',l:'CC BY',d:'',s:'Wikimedia Commons'}],blatt:[{u:'https://upload.wikimedia.org/a2.jpg',b:'https://upload.wikimedia.org/a2.jpg',a:'A',l:'CC BY',d:'',s:'Wikimedia Commons'}],bluete:[]};
                  S.q=fold('abies alba');render()}""")
                pg.wait_for_timeout(200)
                pg.click("#mMehr summary"); pg.click("#offBtn"); pg.wait_for_timeout(200); axe(pg, "Fotos-Fenster", bad)
                pg.click("#offGo"); pg.wait_for_function("()=>/Fertig/.test(document.getElementById('offMsg').textContent)", timeout=8000)
                r = pg.evaluate("async()=>{const c=await caches.open('pk-fotos');return {n:(await c.keys()).length,msg:document.getElementById('offMsg').textContent}}")
                if r["n"] != 2: bad.append("Fotos gespeichert: %r" % r)
                pg.click("#offClose"); pg.evaluate("()=>{S.q='';render()}")
            # --- «Stimmt etwas nicht?» mit KI ---
            pid = pg.evaluate("()=>{const p=ALL.find(x=>x.la==='Abies alba');S.open.add(p.id);render();return p.id}")
            if not pub:
                pg.evaluate("()=>{SAMPLE={json:async(pr)=>{window.__pr=pr;return {urteil:'falsch',vorschlag:['Februar','April'],grund:'Blüht von Februar bis April. ß'}}}}")
            pg.click('#list .p.open [data-act="melden"]'); pg.wait_for_timeout(150); axe(pg, "Melden-Fenster", bad)
            pg.select_option("#mlF", "bluete"); pg.fill("#mlH", "blüht früher")
            pg.click("#mlAi"); pg.wait_for_function("()=>/Vorschlag/.test(document.getElementById('mlRes').textContent)", timeout=5000)
            res = pg.inner_text("#mlRes")
            if "Februar bis April" not in res or "ß" in res: bad.append("KI-Ergebnis: %r" % res)
            if pub and not (calls and calls[-1].get("feld") == "bluete" and calls[-1].get("hinweis") == "blüht früher" and calls[-1].get("la") == "Abies alba"): bad.append("API-Aufruf: %r" % calls[-1:])
            if not pub and "blüht früher" not in pg.evaluate("()=>window.__pr||''"): bad.append("Claude-Prompt ohne Hinweis")
            axe(pg, "Melden-Ergebnis", bad)
            edit = pg.evaluate("()=>S.edit")
            if edit:
                pg.click("#mlUse"); pg.wait_for_timeout(200)
                r = pg.evaluate("()=>({von:document.getElementById('f_von').value,bis:document.getElementById('f_bis').value,msg:document.getElementById('formMsg').textContent,open:!document.getElementById('sheet').hidden})")
                if not (r["von"] == "2" and r["bis"] == "4" and r["open"] and "Vorschlag" in r["msg"]): bad.append("Vorschlag übernehmen: %r" % r)
                pg.evaluate("()=>closeForm()")
            else:
                pg.click("#mlClose")
            # Prüfliste
            pg.click('#list .p.open [data-act="melden"]'); pg.wait_for_timeout(100)
            pg.select_option("#mlF", "boden"); pg.click("#mlAdd"); pg.wait_for_timeout(200)
            r = pg.evaluate("()=>({btn:document.getElementById('meldBtn').textContent,hid:document.getElementById('meldBtn').hidden,n:JSON.parse(store.get('pk:meld')||'[]').length})")
            if not (r["n"] == 1 and not r["hid"] and "(1)" in r["btn"]): bad.append("Prüfliste: %r" % r)
            pg.evaluate("()=>document.getElementById('meldBtn').scrollIntoView()")
            pg.click("#mMehr summary"); pg.click("#meldBtn"); pg.wait_for_timeout(150); axe(pg, "Prüfliste", bad)
            pg.click("#mlL button[data-ml]"); pg.wait_for_timeout(150)
            r = pg.evaluate("()=>({hid:document.getElementById('meldBtn').hidden,n:JSON.parse(store.get('pk:meld')||'[]').length})")
            if not (r["n"] == 0 and r["hid"]): bad.append("Prüfliste erledigt: %r" % r)
            pg.click("#mlClose2")
            # --- Teilen per Link ---
            if pub:
                if edit:
                    pg.evaluate("id=>shareOpen({ids:[id]})", pid); pg.wait_for_timeout(300)
                    msg = pg.evaluate("()=>document.querySelector('#shBox textarea').value")
                    if "#teilen=PK1." not in msg: bad.append("Teilen-Nachricht ohne Link: %r" % msg[:120])
                    pg.evaluate("()=>document.getElementById('shBox').close()")
                code = pg.evaluate("async id=>SH_PRE+await shZip(JSON.stringify({v:1,n:'Test',p:[{...shPlain(plantOf(id)),la:'Testus planta',de:'Testpflanze'}]}))", pid)
                pg.goto(url + "#teilen=" + code); pg.wait_for_timeout(1300)
                r = pg.evaluate("()=>({open:document.getElementById('shBox')&&document.getElementById('shBox').open,prev:(document.getElementById('shPrev')||{}).textContent||'',hash:location.hash,copy:!!document.getElementById('shCopyCode')})")
                if not (r["open"] and "Testus planta" in r["prev"] and r["hash"] == "" and r["copy"]): bad.append("Link öffnen: %r" % {k: (v[:80] if isinstance(v, str) else v) for k, v in r.items()})
                pg.add_script_tag(content=AXE); axe(pg, "Übernehmen per Link", bad)
                pg.evaluate("()=>document.getElementById('shBox').close()")
            # --- Blüht jetzt ---
            pg.click("#nowBtn"); pg.wait_for_timeout(300)
            r = pg.evaluate("()=>{const m=new Date().getMonth()+1;return {mon:S.mon,pressed:document.getElementById('nowBtn').getAttribute('aria-pressed'),ok:[...document.querySelectorAll('#list .p')].every(a=>inM(plantOf(a.dataset.id),m)),n:document.querySelectorAll('#list .p').length,sel:document.getElementById('fMon').value}}")
            if not (r["mon"] == r["sel"] and r["mon"] and r["pressed"] == "true" and r["ok"]): bad.append("Blüht jetzt: %r" % r)
            pg.click("#nowBtn"); pg.wait_for_timeout(200)
            if pg.evaluate("()=>S.mon") != "" or pg.get_attribute("#nowBtn", "aria-pressed") != "false": bad.append("Blüht jetzt aus geht nicht")
            # --- Farbwahl: Icon und Handy-Leiste ---
            pg.click("#mMehr summary"); pg.click(".farbwahl summary"); pg.click('.farbwahl button[data-f="Grün"]'); pg.wait_for_timeout(400)
            r = pg.evaluate("()=>({ic:[...document.querySelectorAll('link[rel~=icon]')].map(l=>l.href.slice(0,22)),meta:[...document.querySelectorAll('meta[name=theme-color]')].map(m=>m.content),n:document.querySelectorAll('.farbwahl .fw button').length})")
            if r["n"] != 22: bad.append("Farben: %r" % r)
            if pub and not (r["ic"] == ["data:image/svg+xml,%3C"] and r["meta"] and r["meta"][0].startswith("#")): bad.append("Icon/Leiste: %r" % r)
            r2 = pg.evaluate("()=>({mehrOffen:document.getElementById('mMehr').open,druck:document.getElementById('mDruck').open})")
            pg.click('.farbwahl button[data-f=""]')
            pg.keyboard.press("Escape")
            if pg.evaluate("()=>document.getElementById('mMehr').open"): bad.append("Menü schliesst mit Esc nicht")
            if W == 390: pg.screenshot(path="/home/claude/work/test/%s_390.png" % name, full_page=False)
            if errs: bad.append("JS-Fehler: %r" % errs)
            print(name, W, "OK" if not bad else bad); allbad += len(bad)
            ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not allbad else "FEHLER: %d" % allbad)
