"""Lerndoku vorlesen: Reihenfolge, Pause, Absatz vor und zurück, Tempo, antippen, aufhören. Die Stimme ist nachgestellt. Beide Seiten.
Aufruf: python3 werkzeug/test/t_vorlesen.py"""
import re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9381, claude=False)
AXE = pfade.axe(); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
LANG = "Dieser lange Satz erklärt, dass man beim Topfen zuerst die Töpfe bereitstellt, danach die Erde mischt, den Dünger genau abwiegt, die Jungpflanzen vorsichtig aus der Platte nimmt, sie gerade in die Mitte des Topfes setzt und am Schluss alles gut angiesst, damit die Wurzeln überall Erde haben."
HTML = ("<h2>1. Einleitung</h2><p>Beim <b>Topfen</b> kommen Jungpflanzen z. B. in grössere Töpfe. Das macht man im Frühling. Danach stehen sie bei 15–18 °C im Gewächshaus.</p>"
        f"<h2>2. Ablauf</h2><ul><li>Töpfe füllen<ul><li>Erde locker lassen</li><li>nicht andrücken</li></ul></li><li>Angiessen</li></ul><p>{LANG}</p>"
        "<table><tr><th>Topf</th><th>Erde</th></tr><tr><td>12 cm</td><td>1 Liter</td></tr></table><figure><img alt='' src='data:image/gif;base64,R0lGODlhAQABAAAAACw='><figcaption>Frisch getopft</figcaption></figure><p>...</p><h2>3. Schluss</h2><p>Am Ende räumt man auf.</p>")
VOR = """async L=>{const o=pwLoad();for(const [id,name,h] of L){o.d[id]={name,herkunft:"Lerndoku",own:1,t:5};await pwIdbPut({id,html:h,text:"",t:5,name})}pwSave(o)}"""
# nachgestellte Stimme: merkt sich alles, was gesprochen wird; __takt = Millisekunden pro Satz, 0 = spricht «ewig»
STIMME = """(()=>{const G=window.__gesagt=[];window.__takt=40;window.__stumm=0;let jetzt=null,Q=[];
class U{constructor(t){this.text=t;this.rate=1;this.volume=1;this.lang=''}}
const los=()=>{if(jetzt||!Q.length)return;const u=jetzt=Q.shift();if(u.volume===0){window.__stumm++;setTimeout(()=>{if(jetzt===u){jetzt=null;los()}},1);return}G.push({t:u.text,r:u.rate,l:u.lang});const ende=()=>{if(jetzt!==u)return;if(!window.__takt){setTimeout(ende,20);return}jetzt=null;u.onend&&u.onend({});los()};setTimeout(ende,window.__takt||20)};
const S={getVoices:()=>[{name:'Test Deutsch',lang:'de-CH',voiceURI:'t1',localService:true}],speak:u=>{Q.push(u);los()},cancel:()=>{const u=jetzt;Q=[];jetzt=null;window.__abbruch=(window.__abbruch||0)+1;if(u&&u.onerror)setTimeout(()=>u.onerror({error:'interrupted'}),0)},pause(){},resume(){},addEventListener(){},speaking:false};
Object.defineProperty(window,'speechSynthesis',{value:S,configurable:true});window.SpeechSynthesisUtterance=U})()"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        if name == "Nuria" and br == 1280: continue
        w = f"{name} {br}:"; js = []
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}, has_touch=br == 390); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "data:")) else r.abort())
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')"); ctx.add_init_script(STIMME)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate(VOR, [["e1aaaa", "Topfen", HTML], ["e2bbbb", "Leer", "<p>…</p>"]])
        auf = lambda i="e1aaaa": (pg.evaluate("id=>pwOpen(id)", i), pg.wait_for_selector("#pwInhalt p"))
        gesagt = lambda: pg.evaluate("__gesagt.map(x=>x.t)")
        leiste = pg.locator("#pwLies")
        auf(); pfade.mehr(pg, "#pwVorlesen")
        ok(leiste.is_visible() and pg.evaluate("__gesagt.length") == 1 and "Einleitung" in gesagt()[0], f"{w} «Vorlesen» beginnt sofort mit dem ersten Kapitel")
        ok("Einleitung" in leiste.inner_text() and re.search(r"noch (etwa|unter)", leiste.inner_text()), f"{w} zeigt Kapitel und wie lange es noch geht: {leiste.inner_text()[:70]!r}")
        pg.wait_for_function("()=>/Fertig/.test(document.getElementById('pwLies').textContent)", timeout=15000)
        G = gesagt(); alles = re.sub(r"[^a-zäöü0-9]+", " ", " ".join(G).lower()); soll = ["einleitung", "beim topfen kommen", "frühling", "15 bis 18", "töpfe füllen", "erde locker lassen", "nicht andrücken", "angiessen", "dieser lange satz", "überall erde haben", "topf erde", "12 cm 1 liter", "frisch getopft", "3 schluss", "räumt man auf"]
        pos = [alles.find(x) for x in soll]; ok(all(x >= 0 for x in pos) and pos == sorted(pos), f"{w} alles wird einmal in der richtigen Reihenfolge gelesen {[s for s, x in zip(soll, pos) if x < 0]}")
        ok(all(alles.count(x) == 1 for x in ("erde locker lassen", "beim topfen kommen", "frisch getopft")) and all(re.search(r"\w", x) for x in G), f"{w} nichts doppelt, nichts Leeres")
        ok(all(len(x) <= 230 for x in G) and not any(re.search(r"\bz\.$", x.strip()) for x in G), f"{w} lange Sätze in Stücken (höchstens {max(map(len, G))} Zeichen), «z. B.» bleibt zusammen")
        ok(pg.locator("#pwInhalt .pw-lies-an").count() == 0 and not pg.evaluate("CSS.highlights.has('pwlies')"), f"{w} am Schluss ist nichts mehr angestrichen")
        r = pg.evaluate(AXE + ";axe.run('#pwLies',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,140)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        ragt = "()=>{const l=document.getElementById('pwLies').getBoundingClientRect();return [...document.querySelectorAll('#pwLies button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=l.right-4&&r.left>=l.left+4&&r.width>=44&&r.height>=43})}"
        # nochmals von vorne, Pause und weiter am gleichen Satz
        pg.evaluate("()=>{__gesagt.length=0;__takt=0}"); pg.click("#pwlVonVorn"); pg.wait_for_timeout(300); ok(len(gesagt()) == 1 and "Einleitung" in gesagt()[0], f"{w} «Nochmals» beginnt von vorne")
        ok(pg.locator("#pwInhalt .pw-lies-an").count() == 1 and "Einleitung" in pg.inner_text("#pwInhalt .pw-lies-an"), f"{w} der gelesene Absatz ist angestrichen")
        r = pg.evaluate(AXE + ";axe.run('#pwBox',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,140)))"); ok(not r, f"{w} Barrierefreiheit beim Lesen {r[:3]}")
        ok(pg.evaluate(ragt), f"{w} alle Knöpfe sind gross genug und in der Leiste")
        pg.click("#pwlVor"); pg.wait_for_timeout(250); ok("Beim Topfen" in gesagt()[-1] and "Beim Topfen" in pg.inner_text("#pwInhalt .pw-lies-an"), f"{w} nächster Absatz")
        pg.click("#pwlPause"); pg.wait_for_timeout(100); n = len(gesagt()); pg.evaluate("__takt=40"); pg.wait_for_timeout(400); ok(len(gesagt()) == n and "Weiter" in (pg.get_attribute("#pwlPause", "aria-label") or ""), f"{w} Pause: es wird nichts mehr gesagt")
        pg.evaluate("__takt=0"); pg.click("#pwlPause"); pg.wait_for_timeout(250); ok(len(gesagt()) == n + 1 and gesagt()[-1] == gesagt()[-2], f"{w} weiter mit dem gleichen Satz")
        pg.click("#pwlVor"); pg.wait_for_timeout(250); ok("Ablauf" in gesagt()[-1] and "Ablauf" in leiste.inner_text(), f"{w} neues Kapitel steht in der Leiste")
        pg.click("#pwlZur"); pg.wait_for_timeout(250); ok("Beim Topfen" in gesagt()[-1], f"{w} einen Absatz zurück")
        # Tempo
        r0 = pg.evaluate("__gesagt[__gesagt.length-1].r"); pg.click("#pwlTempo"); pg.wait_for_timeout(250); r1 = pg.evaluate("__gesagt[__gesagt.length-1].r"); ok(r1 > r0 and "Beim Topfen" in gesagt()[-1], f"{w} Tempo {r0} → {r1}, gleicher Satz")
        pg.wait_for_timeout(100); ok(pg.evaluate("__gesagt[0].l") == "de-CH", f"{w} deutsche Stimme")
        # Absatz antippen: dort weiter
        pg.locator("#pwInhalt p", has_text="Dieser lange Satz").click(); pg.wait_for_timeout(250); ok("Dieser lange Satz" in gesagt()[-1], f"{w} Absatz antippen: liest dort weiter")
        ok(pg.evaluate("()=>{const e=document.querySelector('#pwInhalt .pw-lies-an').getBoundingClientRect(),l=document.getElementById('pwLies').getBoundingClientRect();return e.top>=0&&e.top<l.top&&l.bottom<=innerHeight+1}"), f"{w} der Absatz ist zu sehen, die Leiste bleibt unten stehen")
        # Inhalt wird neu gezeichnet (Abgleich mit Word): es geht am gleichen Ort weiter
        pg.evaluate("async()=>{await pwInhaltZeigen()}"); pg.wait_for_timeout(150); pg.evaluate("__takt=40"); pg.wait_for_function("()=>__gesagt.some(x=>/Frisch getopft/.test(x.t)&&__gesagt.indexOf(x)>8)", timeout=9000); G = gesagt(); k = max(i for i, x in enumerate(G) if "Dieser lange Satz" in x); ok("Einleitung" not in " ".join(G[k:]), f"{w} neu gezeichnet: liest am gleichen Ort weiter")
        # Schliessen und Weggehen beenden das Vorlesen
        pg.evaluate("__takt=0"); pg.click("#pwlZu"); pg.wait_for_timeout(150); n = len(gesagt()); pg.evaluate("__takt=40"); pg.wait_for_timeout(300); ok(leiste.count() == 0 and len(gesagt()) == n and pg.locator("#pwInhalt .pw-lies-an").count() == 0, f"{w} Schliessen hört sofort auf")
        ok(pg.evaluate("document.activeElement&&document.getElementById('pwBox').contains(document.activeElement)"), f"{w} der Fokus bleibt im Fenster")
        for was, tu in (("zurück zur Übersicht", lambda: pg.click("#pwZurueck")), ("Bearbeiten", lambda: pg.click("#pwBearb")), ("Fenster zu", lambda: pg.evaluate("pwBox().close()"))):
            auf(); pg.evaluate("__takt=0"); pfade.mehr(pg, "#pwVorlesen"); pg.wait_for_timeout(120); tu(); pg.wait_for_timeout(250); n = len(gesagt()); pg.evaluate("__takt=40"); pg.wait_for_timeout(300)
            ok(len(gesagt()) == n and not pg.evaluate("!!PWV"), f"{w} {was}: hört auf")
            if was == "Bearbeiten":
                if pg.locator("#pwDochHier").count(): pg.click("#pwDochHier")
                pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); ok("pw-lies" not in pg.inner_html("#pwInhalt"), f"{w} nichts vom Vorlesen bleibt im Text")
                pg.evaluate("pwEdit(false)")
        # erst ab der Stelle, zu der man gescrollt hat
        auf(); pg.evaluate("()=>{const h=[...document.querySelectorAll('#pwInhalt h2')].find(x=>/Schluss/.test(x.textContent));$('pwInhalt').style.paddingBottom='1200px';h.scrollIntoView({block:'start'})}"); pg.evaluate("()=>{__gesagt.length=0;__takt=0}"); pg.evaluate("pwlStart()"); pg.wait_for_timeout(200); ok(gesagt() and "Schluss" in gesagt()[0], f"{w} beginnt dort, wo man gerade liest: {gesagt()[:1]}")
        pg.click("#pwlZu"); auf("e2bbbb"); pfade.mehr(pg, "#pwVorlesen"); pg.wait_for_timeout(150); ok("nichts zum Vorlesen" in pg.inner_text("#pwMsg") and leiste.count() == 0, f"{w} leere Lerndoku: sagt es")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&pwBox().scrollWidth<=pwBox().clientWidth+1"), f"{w} nichts ragt hinaus")
        # Tempo bleibt gemerkt
        pg.reload(); pg.wait_for_timeout(800); auf(); pg.evaluate("__takt=0"); pfade.mehr(pg, "#pwVorlesen"); pg.wait_for_timeout(150); ok(pg.evaluate("__gesagt[0].r") == r1, f"{w} Tempo bleibt gemerkt")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    # ohne Sprachausgabe im Browser gibt es den Knopf nicht
    ctx = b.new_context(service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()); ctx.add_init_script("localStorage.setItem('pk:rundgang','fertig2');Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true})")
    pg = ctx.new_page(); pg.goto(PAGES["Josua"]); pg.wait_for_timeout(700); pg.evaluate(VOR, [["e1aaaa", "Topfen", HTML]]); pg.evaluate("pwOpen('e1aaaa')"); pg.wait_for_selector("#pwInhalt p"); ok(pg.locator("#pwVorlesen").count() == 0, "ohne Sprachausgabe kein Knopf"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
