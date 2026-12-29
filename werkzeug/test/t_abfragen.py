"""«Mich abfragen» in einer Lerndoku: Fragen holen, beantworten, wiederholen, behalten, löschen, zur Stelle springen. Die KI ist nachgestellt. Beide Seiten.
Aufruf: python3 werkzeug/test/t_abfragen.py"""
import json, re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9261, claude=False)
AXE = pfade.axe(); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
SATZ = ["Die Hecke schneidet man im Juni nach dem ersten Austrieb.", "Vorher schaut man, ob Vögel darin brüten, sonst wartet man.", "Oben schneidet man die Hecke schmaler als unten, damit unten genug Licht hinkommt.",
        "Die Heckenschere wird danach gereinigt und geölt.", "Beim Schneiden trägt man Schutzbrille und Handschuhe.", "Das Schnittgut kommt auf den Kompost."]
HTML = "<h2>1. Hecke schneiden</h2>" + "".join(f"<p>{x}</p>" for x in SATZ[:3]) + "<h2>2. Nachher</h2><ul>" + "".join(f"<li>{x}</li>" for x in SATZ[3:]) + "</ul>"
LANG = "".join(f"<h2>{k}. Kapitel {k}</h2>" + "".join(f"<p>Im Kapitel {k} steht als Punkt {i}, dass man die Pflanze Nummer {k}{i} regelmässig giesst und den Topf dabei nie im Wasser stehen lässt.</p>" for i in range(1, 16)) for k in range(1, 12))
class KI:
    def __init__(s): s.rufe = []; s.modus = "gut"; s.runde = 0
    def route(s, r):
        u = r.request.url
        if u.endswith("/api/pw-fragen"):
            b = json.loads(r.request.post_data); s.rufe.append(b)
            if s.modus == "voll": return r.fulfill(status=429, body="limit")
            if s.modus == "gleich": s.modus = "gut"; return r.fulfill(status=429, headers={"retry-after": "3"}, body="limit")
            if s.modus == "kaputt": return r.abort()
            z = [x for x in b["text"].split("\n") if x and not x.startswith("#")]
            F = [{"f": f"Was weisst du über Punkt {i + 1 + 3 * s.runde}{'' if len(b['text']) < 2000 else ' in ' + z[0][:20]}? <img src=x onerror=window.HACK=1>", "a": x, "s": x} for i, x in enumerate(z[3 * s.runde:3 * s.runde + 3])]
            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"fragen": F}))
        return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
VOR = """async L=>{const o=pwLoad();for(const [id,name,h] of L){o.d[id]={name,herkunft:"Lerndoku",own:1,t:5};await pwIdbPut({id,html:h,text:"",t:5,name})}pwSave(o)}"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        if name == "Nuria" and br == 1280: continue
        w = f"{name} {br}:"; js = []; ki = KI()
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}); ctx.route("**/*", ki.route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate(VOR, [["e1aaaa", "Hecke schneiden", HTML], ["e2bbbb", "Lange Lerndoku", LANG], ["e3cccc", "Kurz", "<p>Nur ein Satz.</p>"]])
        auf = lambda i: (pg.evaluate("id=>pwOpen(id)", i), pg.wait_for_selector("#pwInhalt p"), pg.click("#pwFragen"))
        frage = lambda: pg.inner_text("#pwFrF")
        auf("e1aaaa"); pg.wait_for_selector("#pwFrF")
        ok("Frage 1 von 3" in pg.inner_text("#pwBox") and "Was weisst du" in frage() and not pg.evaluate("window.HACK") and pg.locator("#pwFrF img").count() == 0, f"{w} erste Frage da, Text wird nie als Programm ausgeführt")
        ok(len(ki.rufe) == 1 and "## 1. Hecke schneiden" in ki.rufe[0]["text"] and SATZ[3] in ki.rufe[0]["text"] and ki.rufe[0]["name"] == "Hecke schneiden", f"{w} die KI bekommt Titel, Kapitel und Text")
        ok(pg.locator("#pwFrLoes").is_hidden() and SATZ[0] not in pg.inner_text("#pwBox"), f"{w} die Antwort ist noch verdeckt")
        # alle Gratis-KIs kurz besetzt: es wartet und fragt von selber nochmals
        n = len(ki.rufe); ki.modus = "gleich"; pg.evaluate("pwOpen('e2bbbb')"); pg.wait_for_selector("#pwInhalt p"); pg.click("#pwFragen"); pg.wait_for_function("()=>/besetzt/.test(document.getElementById('pwQuiz').textContent)", timeout=5000); m = pg.inner_text("#pwQuiz"); pg.wait_for_selector("#pwFrF", timeout=9000)
        ok("von selber" in m and "3 Sekunden" in m and len(ki.rufe) >= n + 2 and "besetzt" not in pg.inner_text("#pwQuiz"), f"{w} KI kurz besetzt: wartet und macht von selber weiter")
        pg.wait_for_function("()=>PWQ&&!PWQ.holt", timeout=9000); del ki.rufe[n:]; pg.evaluate("async()=>{await pwIdbDel('fragen-e2bbbb');PWQ=null}"); pg.evaluate("pwOpen('e1aaaa')"); pg.wait_for_selector("#pwInhalt p"); pg.click("#pwFragen"); pg.wait_for_selector("#pwFrF")
        # etwas eintippen: es steht da, was noch fehlt
        erste = frage(); nr = int(re.search(r"Punkt (\d)", erste).group(1)); a = SATZ[nr - 1]
        pg.fill("#pwFrIn", " ".join(a.split()[:3])); pg.click("#pwFrAuf")
        ok(pg.locator("#pwFrLoes").is_visible() and a in pg.inner_text("#pwFrLoes") and pg.locator("#pwFrAuf").is_hidden(), f"{w} «Antwort zeigen» zeigt Antwort und Satz aus der Lerndoku")
        ok("fehlt" in pg.inner_text("#pwFrLoes") and [x for x in a.strip(".").split()[3:] if len(x) > 4 and x != "sonst"][-1] in pg.inner_text("#pwFrFehlt"), f"{w} zeigt, was in der eigenen Antwort noch fehlt: {pg.inner_text('#pwFrFehlt')[:70]}")
        r = pg.evaluate(AXE + ";axe.run('#pwBox',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,140)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        pg.click("#pwFrNein"); pg.wait_for_timeout(60); ok("Frage 2 von 3" in pg.inner_text("#pwBox") and frage() != erste and pg.input_value("#pwFrIn") == "", f"{w} «Nochmals üben»: nächste Frage, leeres Feld")
        for _ in range(2): pg.click("#pwFrAuf"); pg.click("#pwFrJa"); pg.wait_for_timeout(60)
        ok(frage() == erste and "nochmals" in pg.inner_text("#pwBox").lower(), f"{w} die nicht gewusste kommt am Schluss nochmals")
        pg.click("#pwFrAuf"); pg.click("#pwFrJa"); pg.wait_for_timeout(80); t = pg.inner_text("#pwBox")
        ok("2 von 3" in t and pg.locator("#pwFrNochmal").is_visible() and pg.locator("#pwFrNeu").is_visible(), f"{w} Schluss: 2 von 3 auf Anhieb gewusst")
        ok(pg.evaluate("document.activeElement&&document.getElementById('pwBox').contains(document.activeElement)"), f"{w} der Fokus bleibt im Fenster")
        # nach dem Neuladen sind die Fragen noch da, ohne KI; zuerst die, die noch nicht sass
        pg.reload(); pg.wait_for_timeout(900); auf("e1aaaa"); pg.wait_for_selector("#pwFrF"); ok(len(ki.rufe) == 1 and "von 3" in pg.inner_text("#pwBox"), f"{w} nach dem Neuladen: gleiche Fragen, keine neue KI-Anfrage"); ok(frage() == erste, f"{w} zuerst kommt, was noch nicht sitzt")
        # zur Stelle in der Lerndoku und zurück zur Abfrage
        pg.click("#pwFrAuf"); pg.click("#pwFrStelle"); pg.wait_for_selector("#pwInhalt .pw-fund"); ok(a in pg.inner_text("#pwInhalt .pw-fund") and "Weiter abfragen" in pg.inner_text("#pwFragen"), f"{w} «In der Lerndoku zeigen» springt an die Stelle")
        pg.click("#pwFragen"); pg.wait_for_selector("#pwFrF"); ok(frage() == erste and pg.locator("#pwFrLoes").is_visible(), f"{w} «Weiter abfragen» geht am gleichen Ort weiter")
        # schlechte Frage löschen: kommt nie wieder
        pg.click("#pwFrWeg"); pg.wait_for_timeout(80); ok(frage() != erste and "von 2" in pg.inner_text("#pwBox"), f"{w} Frage gelöscht")
        for _ in range(2): pg.click("#pwFrAuf"); pg.click("#pwFrJa"); pg.wait_for_timeout(60)
        ki.runde = 0; pg.click("#pwFrNeu"); pg.wait_for_function("()=>document.getElementById('pwFrMsg')&&!document.getElementById('pwFrMsg').textContent.includes('schreibt')"); n = len(ki.rufe)
        ok(n == 2 and len(ki.rufe[1]["alt"]) == 3 and erste not in pg.inner_text("#pwBox"), f"{w} «Neue Fragen»: die KI erfährt die alten (auch die gelöschte), nichts doppelt {n}")
        ki.runde = 1; pg.click("#pwFrNeu"); pg.wait_for_function("()=>document.getElementById('pwFrF')&&/Punkt [456]/.test(document.getElementById('pwFrF').textContent)"); ok("von 3" in pg.inner_text("#pwBox"), f"{w} danach geht es mit den neuen weiter")
        # Kontingent leer / kein Netz: mit den alten Fragen geht es weiter
        pg.click("#pwFrZu"); pg.wait_for_selector("#pwInhalt p"); ok("Hecke" in pg.inner_text("#pwTitel"), f"{w} zurück zur Lerndoku")
        ki.modus = "voll"; auf("e2bbbb"); pg.wait_for_selector("#pwFrMsg.err"); ok("ausgelastet" in pg.inner_text("#pwFrMsg"), f"{w} Gratis-KI ausgelastet: sagt es"); ki.modus = "kaputt"; pg.click("#pwFrNeu"); pg.wait_for_timeout(400); ok("Internet" in pg.inner_text("#pwFrMsg"), f"{w} kein Netz: sagt es")
        # lange Lerndoku: in Teilen, jeder klein genug, erste Frage sofort
        ki.modus = "gut"; ki.runde = 0; n = len(ki.rufe); pg.click("#pwFrNeu"); pg.wait_for_selector("#pwFrF"); pg.wait_for_function("()=>PWQ&&!PWQ.holt", timeout=9000); T = ki.rufe[n:]
        ok(2 <= len(T) <= 4 and all(len(x["text"]) <= 9000 for x in T) and len({x["text"][:60] for x in T}) == len(T) and pg.evaluate("PWQ.L.length") == 3 * len(T), f"{w} lange Lerndoku in {len(T)} Teilen, {pg.evaluate('PWQ.L.length')} Fragen")
        # Text geändert: Fragen zu gelöschten Sätzen kommen nicht mehr
        pg.evaluate("async h=>{await pwIdbPut({id:'e1aaaa',html:h,text:'',t:6,name:'x'});const o=pwLoad();o.d.e1aaaa.t=6;pwSave(o)}", HTML.replace(SATZ[4], "Neu ist alles anders."))
        auf("e1aaaa"); pg.wait_for_selector("#pwFrF"); ok(all(SATZ[4] != x["s"] for x in pg.evaluate("PWQ.R")) and pg.evaluate("PWQ.R.length") == 2, f"{w} geänderter Text: die Frage zum alten Satz kommt nicht mehr ({pg.evaluate('PWQ.R.length')})")
        auf("e3cccc"); pg.wait_for_selector("#pwFrMsg"); ok("zu wenig Text" in pg.inner_text("#pwFrMsg"), f"{w} zu wenig Text: sagt es, keine Anfrage")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&pwBox().scrollWidth<=pwBox().clientWidth+1"), f"{w} nichts ragt hinaus")
        # Lerndoku löschen nimmt die Fragen mit; kaputte Daten schaden nicht
        pg.evaluate("async()=>{await pwIdbPut({id:'fragen-e1aaaa',html:'{kaputt',t:Date.now()})}"); auf("e1aaaa"); pg.wait_for_selector("#pwFrF"); ok(True, f"{w} kaputte Daten: holt neue Fragen")
        pg.click("#pwFrZu"); pg.wait_for_selector("#pwMehr"); pfade.mehr(pg, "#pwWeg"); pfade.mehr(pg, "#pwWeg"); pg.wait_for_timeout(500); ok(pg.evaluate("async()=>!(await pwIdbGet('fragen-e1aaaa'))"), f"{w} Lerndoku gelöscht: die Fragen sind auch weg")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
