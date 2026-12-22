"""Foto-Fragen («Foto → Namen») mit geprüften Internet-Fotos, in Lernen und Lerntest, auf beiden Seiten.
Geprüft: Pool = alle Pflanzen, Foto kommt, Name steht nirgends, «Anderes Foto», Text bleibt stehen, kaputtes Foto -> nächstes,
ohne Fotos -> deutscher Name, Antippen, Fortsetzen nach dem Neuladen, Quelle erst in der Auflösung."""
import io, json, sys, time
from PIL import Image
import pfade
from playwright.sync_api import sync_playwright
_b = io.BytesIO(); Image.new("RGB", (480, 320), (90, 140, 80)).save(_b, "PNG"); PNG = _b.getvalue()
procs, PAGES = pfade.seiten(8821, claude=False)
time.sleep(1.2); fehler = 0
def ok(c, t):
    global fehler
    print(("ok " if c else "FAIL ") + t)
    if not c: fehler += 1
MODUS = {"liste": "voll", "kaputt": False}
def liste(la):
    n = abs(hash(la)) % 10**6
    f = lambda k, i: {"u": f"https://upload.wikimedia.org/t/{n}-{k}{i}.jpg", "a": f"Foto{k}{i}", "l": "CC BY", "d": f"https://commons.wikimedia.org/x{n}{k}{i}", "s": "Wikimedia Commons"}
    return {"out": {"w": "", "v": 1, "s2": 1, "pflanze": [f("p", i) for i in range(3)], "blatt": [f("l", i) for i in range(3)], "bluete": [f("b", i) for i in range(3)]}, "offen": 0, "t": 1}
def route(r):
    u = r.request.url
    if "/api/fotos-liste" in u:
        if MODUS["liste"] == "weg": return r.abort()
        return r.fulfill(status=200, content_type="application/json", body=json.dumps(liste(r.request.post_data_json["la"])))
    if "/api/" in u: return r.fulfill(status=503, body="")
    if u.startswith("http://127.0.0.1"): return r.continue_()
    if "upload.wikimedia.org/t/" in u:
        if MODUS["kaputt"] and "-p" in u: return r.fulfill(status=404, body="")
        return r.fulfill(status=200, content_type="image/png", body=PNG)
    return r.abort()
WARTE = "()=>{const i=document.querySelector('.ffoto img');return i&&i.complete&&i.naturalWidth>0}"
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for W in (390, 1280):
        print("==", name, W)
        MODUS.update(liste="voll", kaputt=False)
        ctx = b.new_context(service_workers="block", viewport={"width": W, "height": 860}); ctx.route("**/*", route)
        ctx.add_init_script("try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){}")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(900)
        # Lernen
        pg.click("#lernBtn"); pg.locator('#lzCard label:has(input[name=lzMode][value=foto])').click(); pg.wait_for_timeout(150)
        n = pg.evaluate("()=>[lPool({mode:'foto',scope:'all'}).length,ALL.filter(p=>!p.deleted).length]")
        ok(n[0] == n[1] and n[0] > 200, f"Lernen: alle Pflanzen lassen sich mit Foto fragen {n}")
        pg.click("#lzStart"); pg.wait_for_function(WARTE, timeout=5000)
        r = pg.evaluate("""()=>{const c=Lr.cur,p=plantOf(c.item.id),h=document.querySelector('#lzCard').innerHTML.toLowerCase();
          return {web:!!c.item.web,la:h.includes(p.la.toLowerCase()),de:p.de?h.includes(p.de.toLowerCase()):false,breit:document.documentElement.scrollWidth<=innerWidth+1}}""")
        ok(r["web"] and not r["la"] and not r["de"], f"Lernen: Foto da, der Name steht nirgends {r}")
        ok(r["breit"], "Lernen: nichts ragt seitlich hinaus")
        # Text bleibt beim Wechseln des Fotos stehen
        f0 = pg.evaluate("Lr.cur.item.web.u"); pg.fill('#lzCard [data-f="la"]', "Abies al"); pg.click('#lzCard [data-lz="fneu"]')
        pg.wait_for_function("f=>Lr.cur.item.web.u!==f", arg=f0, timeout=4000)
        ok(pg.input_value('#lzCard [data-f="la"]') == "Abies al", "Lernen: «Anderes Foto» wechselt, der getippte Text bleibt")
        # Neuladen: gleiche Frage, gleiches Foto
        f1 = pg.evaluate("Lr.cur.item.web.u"); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(900)
        pg.click("#lernBtn"); pg.click('#lzCard [data-lz="resume"]'); pg.wait_for_function(WARTE, timeout=4000)
        ok(pg.evaluate("Lr.cur.item.web.u") == f1, "Lernen: nach dem Neuladen dasselbe Foto")
        # falsche Antwort: Auflösung mit Quelle, kommt mit anderem Foto wieder
        pg.click('#lzCard [data-lz="skip"]'); pg.wait_for_timeout(200)
        ok(pg.locator('#lzCard .ans img').count() == 1 and pg.locator('#lzCard .ffz a').count() == 1, "Lernen: Auflösung zeigt Foto und Quelle")
        pg.click('#lzCard [data-lz="next"]'); pg.wait_for_function(WARTE, timeout=4000)
        ok(pg.evaluate("Lr.wrong.length===1&&!Lr.wrong[0].web&&Lr.wrong[0].webAlt.length>=1"), "Lernen: falsche Pflanze kommt mit einem anderen Foto wieder")
        # kaputtes Foto: still das nächste
        MODUS["kaputt"] = True
        pg.evaluate("()=>{const p=ALL.find(x=>!x.deleted&&x.id!==Lr.cur.item.id&&!WK[x.id+'|'+x.la]);Lr=lBuild({mode:'foto',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
        pg.wait_for_function("()=>{const i=document.querySelector('.ffoto img');return i&&i.naturalWidth>0}", timeout=6000)
        ok("-p" not in pg.evaluate("Lr.cur.item.web.u"), "Lernen: kaputtes Foto wird still durch ein anderes ersetzt")
        MODUS["kaputt"] = False
        # Antippen
        pg.evaluate("()=>{const p=ALL.filter(x=>!x.deleted&&x.de)[5];Lr=lBuild({mode:'foto',n:1,scope:'all',prio:'rand',ans:'tap'},[p]);lNext()}")
        pg.wait_for_function(WARTE, timeout=4000)
        ok(pg.locator('#lzCard [data-lz="pick"]').count() == 5, "Antippen: Foto und 5 Antworten")
        pg.evaluate("document.querySelector('#lzCard [data-lz=pick][data-v=\"'+CSS.escape(Lr.cur.item.id)+'\"]').click()"); pg.wait_for_timeout(150)
        ok("Richtig" in pg.inner_text("#lzCard .fbk"), "Antippen: richtige Antwort erkannt")
        # keine Fotos: deutscher Name statt hängen bleiben
        MODUS["liste"] = "weg"
        pg.evaluate("()=>{wkLookup=()=>Promise.reject(new Error('gestört'));const p=ALL.filter(x=>!x.deleted&&x.de&&!WK[x.id+'|'+x.la])[9];Lr=lBuild({mode:'foto',n:1,scope:'all',prio:'rand',ans:'type'},[p]);lNext()}")
        pg.wait_for_function("Lr.cur&&Lr.cur.item.mode==='de'", timeout=8000)
        t = pg.inner_text("#lzCard"); ok("Kein Foto da" in t and pg.locator('#lzCard [data-f]').count() == 1, "ohne Fotos: es geht mit dem deutschen Namen weiter")
        MODUS["liste"] = "voll"
        pg.evaluate("()=>{Lr=null;lSave();lzClose()}")
        # Lerntest
        pg.click("#quizBtn"); pg.locator('#qzCard label:has(input[name=qzMode][value=foto])').click(); pg.wait_for_timeout(150)
        pg.click('#qzCard [data-qz="n"][data-v="5"]'); pg.wait_for_timeout(100)
        ok(pg.inner_text("#qzStart") == "Test starten (5 Pflanzen)", "Lerntest: Foto-Test mit 5 Pflanzen startbar")
        pg.click("#qzStart"); pg.wait_for_function(WARTE, timeout=5000)
        r = pg.evaluate("()=>{const p=plantOf(Q.items[Q.i].id),h=document.querySelector('#qzCard').innerHTML.toLowerCase();return [h.includes(p.la.toLowerCase()),!!p.de&&h.includes(p.de.toLowerCase())]}")
        ok(r == [False, False], f"Lerntest: der Name steht nirgends {r}")
        for i in range(5):
            pg.wait_for_function(WARTE, timeout=5000)
            if i < 2: pg.fill('#qzCard [data-f="la"]', pg.evaluate("plantOf(Q.items[Q.i].id).la")); pg.fill('#qzCard [data-f="de"]', pg.evaluate("plantOf(Q.items[Q.i].id).de||''")) if pg.locator('#qzCard [data-f="de"]').count() else None
            pg.click('#qzCard [data-qz="next"]'); pg.wait_for_timeout(120)
            if i == 4: pg.click('#qzCard [data-qz="next"]'); pg.wait_for_timeout(300)
        ok(pg.locator("#qzCard .grade").count() == 1, "Lerntest: Note wird gezeigt")
        ok(pg.evaluate("gradeQ(Q).pts") == pg.evaluate("Q.items.slice(0,2).reduce((a,it)=>a+(plantOf(it.id).de?2:1),0)"), "Lerntest: zwei richtige zählen voll")
        pg.locator('#qzCard .rq-h').first.click(); pg.wait_for_timeout(250)
        ok(pg.locator('#qzCard .rq.open img').count() == 1, "Lerntest: Foto in der Auswertung beim Aufklappen")
        ok(not errs, f"keine JS-Fehler {errs}")
        ctx.close()
    b.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fehler else f"{fehler} FEHLER"); sys.exit(1 if fehler else 0)
