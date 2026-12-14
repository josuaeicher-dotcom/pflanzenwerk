"""Test der Durchsicht vom 13.12.2026 (beide Seiten): Layout auf dem Handy, Texte, Rundgang, Daten, Lerndokus ohne Zugang, Fotos für unterwegs.
Aufruf: python3 werkzeug/test/t_durchsicht.py"""
import json, re, time
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9091, claude=False)
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1

ZUSTAND = {"liste": 404}
def route(r):
    u = r.request.url
    if u.startswith("http://127.0.0.1") and "/api/fotos-liste" in u:
        la = json.loads(r.request.post_data or "{}").get("la", "x")
        f = lambda k: [{"u": f"https://upload.wikimedia.org/{k}-{abs(hash(la)) % 9999}.jpg", "s": "Wikimedia Commons", "a": "F", "l": "CC BY"}]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps({"out": {"w": "", "v": 1, "s2": 1, "pflanze": f("p"), "blatt": f("b"), "bluete": f("u")}, "offen": 0}))
    if u.startswith("http://127.0.0.1") and u.endswith("/pflanzenwerk/liste.json") and ZUSTAND["liste"] == 404:
        return r.fulfill(status=404, body="nein")
    if u.startswith("http://127.0.0.1"): return r.continue_()
    if u.startswith("https://upload.wikimedia.org/"):
        return r.fulfill(status=200, content_type="image/jpeg", body=open(pfade.BILDER / "durchsicht.jpg", "rb").read(), headers={"access-control-allow-origin": "*"})
    return r.abort()

# kleines Testbild für die Foto-Ablage
(pfade.BILDER / "durchsicht.jpg").write_bytes(bytes.fromhex("ffd8ffe000104a46494600010100000100010000ffdb004300") + bytes(64) + bytes.fromhex("ffd9"))

try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        # --- Handy ---
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ctx.route("**/*", route)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(900)
        r = pg.evaluate("""()=>{const B=['lernBtn','quizBtn','fortBtn','listBtn','famBtn','pwBtn'].map(i=>document.getElementById(i).getBoundingClientRect());
          const T=[...document.querySelectorAll('#tools>.btn,#tools>.menu')].filter(x=>!x.hidden).map(x=>Math.round(x.getBoundingClientRect().top));
          return {breit:B.map(x=>Math.round(x.width)),zeilen:new Set(B.map(x=>Math.round(x.top))).size,tools:new Set(T).size}}""")
        ok(len(set(r["breit"])) == 1 and r["zeilen"] == 3, f"{name}: Handy: 6 Knöpfe gleich breit in 3 Reihen, kein Loch {r}")
        ok(r["tools"] == 1, f"{name}: Handy: Neue Pflanze, Drucken und Mehr in einer Zeile {r}")
        for knopf, panel in (("fbtn", "filters"), ("vbtn", "vpanel")):
            pg.evaluate("scrollTo(0,0)"); pg.click("#" + knopf); pg.wait_for_timeout(900)
            t = pg.evaluate(f"document.getElementById('{panel}').getBoundingClientRect().top")
            ok(0 <= t < 844 - 140, f"{name}: Handy: «{knopf}» öffnet sein Panel sichtbar (oben bei {round(t)} px)")
            pg.click("#" + knopf); pg.wait_for_timeout(200)
        for m in ("mMehr", "mDruck"):
            pg.evaluate("scrollTo(0,0)"); pg.click(f"#{m}>summary"); pg.wait_for_timeout(250)
            r = pg.evaluate(f"(()=>{{const x=document.querySelector('#{m} .menu-p').getBoundingClientRect();return [Math.round(x.left),Math.round(x.right)]}})()")
            ok(r[0] >= 0 and r[1] <= 390, f"{name}: Handy: Menü «{m}» ganz im Bild {r}")
            pg.click(f"#{m}>summary"); pg.wait_for_timeout(150)
        pg.evaluate("awOeffnen('hg')"); pg.wait_for_timeout(400)
        t = pg.evaluate("""()=>[...document.querySelectorAll('#awPanel .aw-tabs button')].map(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth)""")
        ok(len(t) == 4 and all(t), f"{name}: Handy: alle 4 Reiter im Aussehen ganz lesbar {t}")
        ok(not errs, f"{name}: Handy ohne Fehler {errs}")
        ctx.close()
        # --- PC ---
        ctx = b.new_context(service_workers="block", viewport={"width": 1280, "height": 900})
        ctx.route("**/*", route)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(900)
        pg.click("#fbtn"); pg.wait_for_timeout(200)
        r = pg.evaluate("[...document.querySelectorAll('#filters .fsum')].map(x=>getComputedStyle(x).display+'|'+x.textContent)")
        ok(all(x.startswith("none|") for x in r), f"{name}: leere Filter-Zusammenfassung unsichtbar (kein leerer Kreis)")
        pg.evaluate("()=>{const b=[...document.querySelectorAll('#fTyp button')].find(x=>x.textContent.startsWith('Staude'));b.click()}"); pg.wait_for_timeout(200)
        r = pg.evaluate("()=>{const e=document.querySelector('#filters .fsum[data-sum=typ]');return getComputedStyle(e).display+'|'+e.textContent+'|'+getComputedStyle(e).borderTopWidth}")
        ok(r.startswith("block|Staude|0"), f"{name}: gewählter Filter steht als Text, ohne Rahmen ({r})")
        pg.click("#reset"); pg.click("#fbtn")
        r = pg.evaluate("""()=>{const d=document.getElementById('mMehr');d.open=true;const it=[...d.querySelectorAll('.menu-p>.btn:not([hidden]),.menu-p>.farbwahl>summary')];
          return it.map(x=>getComputedStyle(x).fontSize+' '+getComputedStyle(x).minHeight)}""")
        ok(len(r) >= 3 and len(set(r)) == 1, f"{name}: Einträge im Menü «Mehr» gleich gross {r}")
        pg.evaluate("document.getElementById('mMehr').open=false")
        pg.evaluate("document.getElementById('kkBtn').click()"); pg.wait_for_timeout(300)
        t = pg.evaluate("document.querySelector('.kkpick summary').innerText")
        ok(re.search(r"Pflanzen: \d+ von \d+ ausgewählt", t) is not None, f"{name}: Karteikarten: Zusammenfassung mit Leerzeichen ({t!r})")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        pg.evaluate("()=>{const d=document.querySelector('dialog[open]');if(d)d.close()}")
        pg.evaluate("document.getElementById('fortBtn').click()"); pg.wait_for_timeout(400)
        t = pg.evaluate("document.querySelector('.sheet:not([hidden]) .card, dialog[open]').innerText")
        ok(".." not in t, f"{name}: Fortschritt ohne doppelten Punkt")
        pg.goto(url); pg.wait_for_timeout(900)
        # Rundgang: neue Schritte, Freigabe nur bei Josua
        pg.evaluate("rgStart()"); pg.wait_for_timeout(300); pg.click("[data-rg=lang]"); pg.wait_for_timeout(500)
        titel, konto = [], ""
        for _ in range(25):
            t = pg.inner_text("#rgT")
            if t == "Geschafft!": break
            titel.append(t)
            if t == "Konto": konto = pg.inner_text("#rgX")
            pg.click("#rgWeiter"); pg.wait_for_timeout(350)
        ok("Pflanze des Tages" in titel and "Pflanzenwerk" in titel and len(titel) >= 15, f"{name}: Rundgang mit allen Schritten ({len(titel)})")
        ok(("Freigabe-Code" in konto) == (name == "Josua") and "angemeldet" in konto, f"{name}: Konto-Schritt passt zur Seite ({konto[:90]}…)")
        pg.click("#rgWeiter"); pg.wait_for_timeout(200)
        ok(pg.evaluate("localStorage.getItem('pk:rundgang')") == "fertig2", f"{name}: Rundgang merkt sich die neue Version")
        # Daten (beide Seiten): Laub-Filter erfasst jede Pflanze, keine Blütenfarbe ohne Blütezeit, keine doppelten deutschen Namen
        if True:
            r = pg.evaluate("""()=>{const pl=ALL.filter(p=>!p.deleted);return {laub:pl.filter(p=>!(LAU.i.test(p.laub)||LAU.s.test(p.laub))).map(p=>p.la),
              farbe:pl.filter(p=>!p.bluete&&p.farben.length).map(p=>p.la),de:pl.map(p=>p.de).filter((d,i,a)=>d&&a.indexOf(d)!==i)}}""")
            ok(not r["laub"], f"{name}: jede Pflanze erscheint beim Laub-Filter {r['laub']}")
            ok(not r["farbe"], f"{name}: keine Blütenfarbe ohne Blütezeit {r['farbe']}")
            ok(not r["de"], f"{name}: keine doppelten deutschen Namen {r['de']}")
        # Lerndokus (nur Josua hat eigene): ohne Zugang leer, danach (Zugang da) beim nächsten Öffnen da
        if name == "Josua":
            ZUSTAND["liste"] = 404
            pg.evaluate("()=>{PWL=null;PWLp=null}")
            n1 = pg.evaluate("async()=>{await pwOpen();await new Promise(r=>setTimeout(r,300));return document.querySelectorAll('#pwBox .pw-k').length}")
            ZUSTAND["liste"] = 200
            pg.evaluate("()=>document.getElementById('pwBox').close()")
            n2 = pg.evaluate("async()=>{await pwOpen();await new Promise(r=>setTimeout(r,300));return document.querySelectorAll('#pwBox .pw-k').length}")
            ok(n1 == 0 and n2 > 5, f"{name}: Lerndokus ohne Zugang nicht leer gemerkt ({n1} → {n2})")
            pg.evaluate("()=>document.getElementById('pwBox').close()")
        # Fotos für unterwegs: Server-Listen zählen nicht zu den 40 eigenen Suchen
        r = pg.evaluate("""async()=>{if(typeof offRun!=='function'||!OFF_OK)return null;for(const k in WK)delete WK[k];
          window.wkLookup=async()=>{window.__eigen=(window.__eigen||0)+1;return null};
          const list=ALL.filter(p=>!p.deleted).slice(0,60);offOpen&&await offOpen();await offRun(list);return {eigen:window.__eigen||0,msg:document.getElementById('offMsg').textContent}}""")
        if r is not None:
            ok(r["eigen"] == 0 and "noch nicht gesucht" not in r["msg"], f"{name}: Fotos für unterwegs: 60 Pflanzen vom Server, keine eigene Suche ({r['msg'][:80]})")
        # Karteikarten: Fotos für viele Karten kommen aus der Server-Liste (nicht nur für die ersten 60)
        r = pg.evaluate("""async()=>{for(const k in WK)delete WK[k];window.__eigen=0;window.wkLookup=async()=>{window.__eigen++;return null};
          const list=ALL.filter(p=>!p.deleted&&!(p.imgs||[]).length).slice(0,80);const r=await kkPhotos(list,{stop:false},()=>{});
          let mit=0;for(const [id,o] of r.out)if(Object.keys(o).length)mit++;return {mit,n:list.length,eigen:window.__eigen}}""")
        ok(r["mit"] == r["n"] == 80 and r["eigen"] == 0, f"{name}: Karteikarten: alle 80 Karten mit Fotos vom Server, keine eigene Suche {r}")
        ok(not errs, f"{name}: PC ohne Fehler {errs}")
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fails else "FEHLER %d" % fails); raise SystemExit(1 if fails else 0)
