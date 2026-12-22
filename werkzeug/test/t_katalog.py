"""Pflanzen aus dem Katalog stehen in pk:ov nur als kurzer Verweis {kat:"id"}: klein im Konto, eigene Änderungen bleiben, neuer Katalog kommt von selbst an. Beide Seiten.
(Besucher mit Freigabe-Code: t_freigabe_seite.mjs)
Aufruf: python3 werkzeug/test/t_katalog.py"""
import json, re, sys
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9187, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
KAT = {"weg": False, "text": None, "n": 0}
def route(r):
    u = r.request.url
    if u.endswith("/katalog.json"):
        KAT["n"] += 1
        if KAT["weg"]: return r.abort()
        if KAT["text"]: return r.fulfill(body=KAT["text"], content_type="application/json")
    return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
OV = "()=>JSON.parse(localStorage.getItem('pk:ov')||'{}')"
P = "id=>{const p=ALL.find(x=>x.id===id);return p?{la:p.la,de:p.de,bes:p.bes,hoehe:p.hoehe,erk:p.erk,del:p.deleted,syn:p.syn,farben:p.farben,bluete:p.bluete,typ:p.typ,fam:p.fam}:null}"
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        w = name + ":"; KAT.update(weg=False, text=None, n=0)
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 860}, timezone_id="Europe/Zurich", accept_downloads=True); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(700)
        ok(KAT["n"] == 0, f"{w} ohne Verweise wird der Katalog beim Start nicht geladen")
        n0 = pg.evaluate("()=>ALL.filter(p=>!p.deleted).length")
        # ---- 1. eine ganze Liste dazutun: nur Verweise
        pg.evaluate("()=>{store.set('pk:fach','s');amtOpen('s')}"); pg.wait_for_selector('#lzCard [data-lz="amtalle"][data-v="amt-s"]'); pg.wait_for_function("()=>KAT")
        pg.click('#lzCard [data-lz="amtalle"][data-v="amt-s"]'); pg.wait_for_function("()=>ljStand('s').da===ljStand('s').E.length", timeout=20000)
        ov = pg.evaluate(OV); neu = pg.evaluate("()=>ALL.filter(p=>!p.deleted).length") - n0
        ok(len(ov) == neu and neu > 380 and all(list(d) == ["kat"] for d in ov.values()) and len(json.dumps(ov)) < 40000, f"{w} {neu} Stauden dazu: in pk:ov nur Verweise, zusammen {len(json.dumps(ov)) // 1000} kB")
        ids = list(ov); A = next(i for i in ids if i.startswith("astilbe")); B = next(i for i in ids if i.startswith("campanula-carp")); C = next(i for i in ids if i.startswith("sedum-acre"))
        a0 = pg.evaluate(P, A); ok(a0 and a0["de"] and a0["hoehe"] and a0["erk"] and a0["fam"], f"{w} der Steckbrief ist vollständig da {a0['la'] if a0 else None}")
        # ---- 2. neu laden, ohne Internet: alles sofort da, ohne den Katalog
        KAT["weg"] = True; KAT["n"] = 0; pg.reload(); pg.wait_for_timeout(700)
        ok(pg.evaluate("()=>ALL.filter(p=>!p.deleted).length") == n0 + neu and KAT["n"] == 0, f"{w} nach dem Neuladen ohne Internet ist alles sofort da, der Katalog wird nicht gebraucht")
        # ---- 3. neues Gerät (nur pk:ov ist abgeglichen): zuerst ohne Internet, dann mit
        pg.evaluate("()=>localStorage.removeItem('pkc:kat')"); pg.reload(); pg.wait_for_timeout(700)
        r = pg.evaluate("()=>[ALL.filter(p=>!p.deleted).length,katFehlt,Object.keys(JSON.parse(localStorage.getItem('pk:ov'))).length]")
        ok(r == [n0, True, neu], f"{w} neues Gerät ohne Internet: die Seite läuft, nichts geht verloren {r}")
        KAT["weg"] = False; pg.reload(); pg.wait_for_function(f"()=>ALL.filter(p=>!p.deleted).length==={n0 + neu}", timeout=8000)
        ok(pg.evaluate("()=>!katFehlt&&document.querySelectorAll('#list .p').length>0"), f"{w} neues Gerät mit Internet: alle Pflanzen kommen von selbst")
        # ---- 4. bearbeiten: nur die Änderung wird gespeichert
        pg.evaluate("id=>openForm(id)", A); pg.fill("#f_de", "Meine Astilbe"); pg.click("#form [type=submit]"); pg.wait_for_function("()=>document.getElementById('sheet').hidden")
        d = pg.evaluate(OV)[A]; ok(d == {"kat": A, "de": "Meine Astilbe"}, f"{w} Bearbeiten speichert nur den Unterschied {json.dumps(d, ensure_ascii=False)[:120]}")
        pg.evaluate("id=>openForm(id)", A); pg.fill("#f_de", a0["de"]); pg.click("#form [type=submit]"); pg.wait_for_function("()=>document.getElementById('sheet').hidden")
        d = pg.evaluate(OV)[A]; ok(d == {"kat": A}, f"{w} zurückgeändert: wieder nur der Verweis {json.dumps(d, ensure_ascii=False)[:120]}")
        pg.evaluate("id=>openForm(id)", A); pg.fill("#f_de", "Meine Astilbe"); pg.fill("#f_merk", "Eselsbrücke"); pg.click("#form [type=submit]"); pg.wait_for_function("()=>document.getElementById('sheet').hidden")
        # ---- 5. neuer Katalog: Verbesserungen kommen an, Eigenes bleibt
        roh = json.loads(pg.evaluate("()=>fetch('/katalog.json').then(r=>r.text())"))
        for x in roh["p"]:
            if x["id"] == A: x["de"] = "Andere"; x["bes"] = "Verbesserter Text"
            if x["id"] == B: x["hoehe"] = "99 cm × 99 cm"
        roh["h"] = "neu1234567"; KAT["text"] = json.dumps(roh, ensure_ascii=False)
        pg.evaluate("()=>{const o=JSON.parse(localStorage.getItem('pkc:kat'));o.h='alt';localStorage.setItem('pkc:kat',JSON.stringify(o))}"); pg.reload()
        pg.wait_for_function("id=>(ALL.find(p=>p.id===id)||{}).hoehe==='99 cm × 99 cm'", arg=B, timeout=9000)
        a = pg.evaluate(P, A); ok(a["bes"] == "Verbesserter Text" and a["de"] == "Meine Astilbe", f"{w} neuer Katalog: Verbesserung ist da, die eigene Änderung bleibt {a['de']} / {a['bes']}")
        KAT["text"] = None
        # ---- 6. löschen, zurückholen, rückgängig
        pg.evaluate("async id=>{await writeDoc(id,Object.assign({},OV.get(id),{deleted:true}),'gelöscht');render()}", C)
        r = pg.evaluate("id=>[OV.get(id),ALL.find(p=>p.id===id).deleted,ljStand('s').E.find(e=>/^Sedum acre/.test(e.o)).p]", C); ok(r == [{"kat": C, "deleted": True}, True, None], f"{w} löschen: Verweis bleibt mit «deleted» {r[0]}")
        pg.evaluate("()=>undoLast()"); pg.wait_for_timeout(200); ok(pg.evaluate("id=>JSON.stringify([OV.get(id),ALL.find(p=>p.id===id).deleted])", C) == json.dumps([{"kat": C}, False], separators=(",", ":")), f"{w} rückgängig: wieder da")
        # ---- 7. «Neue Pflanze» mit fertigem Steckbrief: auch nur ein Verweis; mit anderem Namen eine ganze eigene Pflanze
        name2 = pg.evaluate("()=>katLaden().then(K=>K.L.find(c=>!ljIndex().la.has(ljNorm(c.la))&&!OV.has(c.id)&&/^[A-Z][a-z]+ [a-z]+$/.test(c.la)).la)")
        pg.evaluate("()=>openForm()"); pg.fill("#f_la", name2); pg.wait_for_selector("#katBox [data-kat]"); pg.click("#katBox [data-kat] >> nth=0"); pg.fill("#f_verw", "Mein Balkon"); pg.click("#form [type=submit]"); pg.wait_for_function("()=>document.getElementById('sheet').hidden")
        r = pg.evaluate("la=>{const p=ALL.find(x=>x.la===la);return [OV.get(p.id),p.verw,!!p.hoehe]}", name2); ok(set(r[0]) == {"kat", "verw"} and r[1] == "Mein Balkon" and r[2], f"{w} «Neue Pflanze» mit fertigem Steckbrief: Verweis und Änderung {json.dumps(r[0], ensure_ascii=False)}")
        name3 = pg.evaluate("()=>KAT.L.find(c=>!ljIndex().la.has(ljNorm(c.la))&&!OV.has(c.id)&&/^[A-Z][a-z]+ [a-z]+$/.test(c.la)).la")
        pg.evaluate("()=>openForm()"); pg.fill("#f_la", name3); pg.wait_for_selector("#katBox [data-kat]"); pg.click("#katBox [data-kat] >> nth=0"); pg.fill("#f_la", "Testus eigenus"); pg.click("#form [type=submit]"); pg.wait_for_function("()=>document.getElementById('sheet').hidden")
        r = pg.evaluate("()=>{const p=ALL.find(x=>x.la==='Testus eigenus');return OV.get(p.id)}"); ok("kat" not in r and r["hoehe"] and r["laub"], f"{w} anderer Name: ganze eigene Pflanze, kein Verweis")
        # ---- 8. teilen enthält die ganzen Angaben; Sicherung laden geht
        r = pg.evaluate("id=>shPlain(plantOf(id))", B); ok(r["la"] and r["laub"] and r["bes"], f"{w} beim Teilen gehen die ganzen Angaben mit")
        r = pg.evaluate("()=>{const d=backupData();return ['pk:ov' in d,Object.keys(d).some(k=>k.startsWith('pkc:'))]}"); ok(r == [True, False], f"{w} Sicherung und Konto enthalten die Verweise, nicht den Zwischenspeicher")
        # ---- 9. kaputte Verweise und Fremdes
        pg.evaluate("""()=>{const o=JSON.parse(localStorage.getItem('pk:ov'));o['x1']={kat:'gibt-es-nicht'};o['x2']={kat:'__proto__'};o['x3']={kat:5};o['x4']={kat:'constructor'};o['x5']=null;o['x6']={kat:'<img src=x onerror=alert(1)>',la:'Eigenes <b>x</b>'};localStorage.setItem('pk:ov',JSON.stringify(o));localStorage.setItem('pkc:kat','{"h":"6","p":[]}')}""")
        pg.reload(); pg.wait_for_function(f"()=>ALL.filter(p=>!p.deleted).length>={n0 + neu}", timeout=9000)
        r = pg.evaluate("()=>['x1','x2','x3','x4','x5'].map(i=>!!ALL.find(p=>p.id===i)).concat((ALL.find(p=>p.id==='x6')||{}).la)"); ok(r == [False] * 5 + ["Eigenes <b>x</b>"] and pg.locator("#list b >> text=x").count() == 0, f"{w} kaputte Verweise stören nicht {r}")
        n = KAT["n"]; pg.wait_for_timeout(5200); ok(KAT["n"] - n <= 1, f"{w} ein Verweis ohne Steckbrief löst keine Schleife aus ({KAT['n'] - n} weitere Abrufe)")
        ok(not errs, f"{w} keine JS-Fehler {errs[:2]}")
        ctx.close()
    b.close()
finally:
    for q in procs: q.kill()
print("ALLE OK" if not fails else f"{fails} FEHLER"); sys.exit(1 if fails else 0)
