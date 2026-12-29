"""Rechtschreibung prüfen beim Bearbeiten einer Lerndoku: Vorschläge einzeln übernehmen oder lassen, Formatierung bleibt, Rückgängig geht. Die KI ist nachgestellt. Beide Seiten.
Aufruf: python3 werkzeug/test/t_korrektur_seite.py"""
import json
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9321, claude=False)
AXE = pfade.axe(); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
HTML = ("<h2>1. Einleitung</h2><p>Falls die Stecklinge gross sind können die Platten <strong>angepasst werden</strong> z. B. mit mehr Zellen.</p><p>Die Pflanzen werden in der <strong>topfma</strong>schine getopft.</p>"
        "<ul><li>Pelargonium brauchen viel Licht im Früling</li></ul><table><tr><td>Die Töpfe stehen dan im\n   Gewächshaus</td><td>ok</td></tr></table><p>Alles gut in diesem Satz.</p>")
def F(n, f, r, g): return {"n": n, "f": f, "r": r, "g": g}
class KI:
    def __init__(s): s.rufe = []; s.modus = "gut"
    def route(s, r):
        u = r.request.url
        if u.endswith("/api/pw-korrektur"):
            b = json.loads(r.request.post_data); s.rufe.append(b)
            if s.modus == "voll": return r.fulfill(status=429, body="limit")
            if s.modus == "gleich": s.modus = "leer"; return r.fulfill(status=429, headers={"retry-after": "3"}, body="limit")
            if s.modus == "leer": return r.fulfill(status=200, content_type="application/json", body='{"fehler":[],"geprueft":true}')
            A = {x["t"]: x["n"] for x in b["absaetze"]}; n = lambda w: next((v for k, v in A.items() if w in k), -1); L = []
            if n("gross sind") >= 0: L.append(F(n("gross sind"), "gross sind können die", "gross sind, können die", "Komma"))
            if n("topfma") >= 0: L.append(F(n("topfma"), "in der topfmaschine getopft", "in der Topfmaschine getopft", "gross geschrieben"))
            if n("Früling") >= 0: L += [F(n("Früling"), "Pelargonium brauchen", "Pelargonie brauchen", "falscher Name"), F(n("Früling"), "im Früling", "im Frühling <img src=x onerror=window.HACK=1>", "Tippfehler")]
            if n("Töpfe fülen") >= 0: L.append(F(n("Töpfe fülen"), "Töpfe fülen", "Töpfe füllen", "Tippfehler"))
            if n("stehen dan") >= 0: L.append(F(n("stehen dan"), "stehen dan im Gewächshaus", "stehen dann im Gewächshaus", "Tippfehler"))
            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"fehler": L, "geprueft": s.modus == "gut"}))
        return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
VOR = """async L=>{const o=pwLoad();for(const [id,name,h] of L){o.d[id]={name,herkunft:"Lerndoku",own:1,t:5};await pwIdbPut({id,html:h,text:"",t:5,name})}pwSave(o)}"""
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        w = f"{name} {br}:"; js = []; ki = KI()
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}); ctx.route("**/*", ki.route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        lang = "".join(f"<p>Absatz {i}: Hier steht ein ganz normaler Satz über das Giessen und Düngen der Pflanzen im Betrieb.</p>" for i in range(120))
        pg.evaluate("()=>{if(!ALL.some(p=>p.la.startsWith('Pelargonium')))ALL.push({id:'pel',la:'Pelargonium zonale',de:'Geranie',syn:[],farben:[],tags:[],typs:[]})}")
        pg.evaluate(VOR, [["e1aaaa", "Hecke", HTML], ["e2bbbb", "Lang", lang + HTML]])
        I = lambda: pg.evaluate("pwRein($('pwInhalt').innerHTML)&&$('pwInhalt').innerHTML"); L = pg.locator("#pwKorrLeiste")
        pg.evaluate("pwOpen('e1aaaa')"); pg.wait_for_selector("#pwInhalt p"); pg.evaluate("pwEdit(true)"); vor = I()
        pg.click("#pwKorr"); pg.wait_for_selector("#pwkJa")
        ok(len(ki.rufe) == 1 and any("Früling" in x["t"] for x in ki.rufe[0]["absaetze"]) and all("<" not in x["t"] for x in ki.rufe[0]["absaetze"]), f"{w} der Text geht in Absätzen zur Prüfung")
        t = L.inner_text(); ok("Vorschlag 1 von 4" in t and "Komma" in t and L.locator("ins").inner_text().strip() == "sind," and L.locator("del").inner_text().strip() == "sind", f"{w} erster Vorschlag: sind → sind, mit Grund (Pflanzennamen werden nicht «korrigiert»)")
        ok(I() == vor and pg.evaluate("CSS.highlights.has('pwkorr')") and pg.evaluate("()=>{const r=[...CSS.highlights.get('pwkorr')][0].getBoundingClientRect();return r.top>0&&r.bottom<innerHeight}"), f"{w} noch nichts geändert, die Stelle ist angestrichen und sichtbar")
        r = pg.evaluate(AXE + ";axe.run('#pwKorrLeiste',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,140)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        pg.click("#pwkJa"); pg.wait_for_timeout(60); ok("gross sind, können die Platten <strong>angepasst werden</strong> z. B." in I(), f"{w} übernommen, nur das Komma ist neu, Fettes bleibt fett")
        pg.click("#pwkJa"); pg.wait_for_timeout(60); ok("in der <strong>Topfma</strong>schine getopft" in I(), f"{w} Wort über zwei Formatierungen: Formatierung bleibt")
        pg.click("#pwkNein"); pg.wait_for_timeout(60); ok("im Früling" in I() and "Vorschlag 4 von 4" in L.inner_text() and not pg.evaluate("window.HACK") and pg.locator("#pwKorrLeiste img").count() == 0, f"{w} «So lassen» ändert nichts, Text wird nie als Programm ausgeführt")
        pg.click("#pwkJa"); pg.wait_for_timeout(60); t = L.inner_text(); ok("stehen dann im" in I() and "3 übernommen" in t and "1 so gelassen" in t, f"{w} Tabelle geht auch, Zusammenfassung am Schluss")
        pg.click("#pwUndo"); pg.wait_for_timeout(60); ok("stehen dan im" in I() and "Topfma" in I(), f"{w} Rückgängig nimmt nur die letzte zurück")
        # inzwischen selber geändert: Vorschlag wird übersprungen
        pg.click("#pwkZu"); ok(L.is_hidden() and not pg.evaluate("CSS.highlights.has('pwkorr')"), f"{w} Schliessen räumt auf")
        pg.click("#pwKorr"); pg.wait_for_selector("#pwkJa"); pg.evaluate("()=>{const e=[...document.querySelectorAll('#pwInhalt li')][0];e.textContent='Selber neu geschrieben'}"); pg.click("#pwkJa"); pg.wait_for_timeout(80); ok("dann im" in L.inner_text() and "Selber neu geschrieben" in I(), f"{w} was es nicht mehr gibt, wird übersprungen: {L.inner_text()[:60]!r}")
        # alle auf einmal, in einem Schritt rückgängig
        pg.click("#pwkZu"); pg.evaluate("h=>{$('pwInhalt').innerHTML=pwRein(h).innerHTML}", HTML); vor = I(); pg.click("#pwKorr"); pg.wait_for_selector("#pwkAlle"); pg.click("#pwkAlle"); pg.wait_for_timeout(80); ok("sind, können" in I() and "Topfma" in I() and "dann im" in I() and "4 übernommen" in L.inner_text(), f"{w} «Alle übernehmen»"); pg.click("#pwUndo"); pg.wait_for_timeout(60); ok(I() == vor, f"{w} ein Mal Rückgängig nimmt alle zurück")
        # ungeprüft, nichts gefunden, ausgelastet
        pg.click("#pwkZu"); ki.modus = "ungeprueft"; pg.click("#pwKorr"); pg.wait_for_selector("#pwkJa"); ok("nur eine KI" in L.inner_text() and pg.locator("#pwkAlle").count() == 0, f"{w} nicht doppelt geprüft: steht da, kein «Alle übernehmen»"); pg.click("#pwkZu")
        ki.modus = "leer"; pg.click("#pwKorr"); pg.wait_for_selector("#pwkZu"); pg.wait_for_function("()=>/Keine Fehler/.test(document.getElementById('pwKorrLeiste').textContent)"); ok(True, f"{w} keine Fehler gefunden"); pg.click("#pwkZu")
        ki.modus = "gleich"; pg.click("#pwKorr"); pg.wait_for_function("()=>/besetzt/.test(document.getElementById('pwKorrLeiste').textContent)", timeout=5000); pg.wait_for_function("()=>/Keine Fehler/.test(document.getElementById('pwKorrLeiste').textContent)", timeout=9000); ok(True, f"{w} KI kurz besetzt: wartet und macht von selber weiter"); pg.click("#pwkZu")
        ki.modus = "voll"; pg.click("#pwKorr"); pg.wait_for_function("()=>/ausgelastet/.test(document.getElementById('pwKorrLeiste').textContent)"); ok(True, f"{w} Gratis-KI ausgelastet: sagt es")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&pwBox().scrollWidth<=pwBox().clientWidth+1"), f"{w} nichts ragt hinaus")
        pg.evaluate("()=>{PWC.dirty=false;pwEdit(false)}"); ok(L.is_hidden() and pg.evaluate("PWK===null"), f"{w} Bearbeiten beenden räumt auf")
        # lange Lerndoku in Teilen; Einstieg über «Mehr»
        ki.modus = "gut"; ki.rufe.clear(); pg.evaluate("pwOpen('e2bbbb')"); pg.wait_for_selector("#pwMehr"); pfade.mehr(pg, "#pwKorrMehr"); pg.wait_for_function("()=>PWK&&!PWK.holt", timeout=9000)
        ok(pg.evaluate("PWC.edit") and len(ki.rufe) >= 2 and all(sum(len(x["t"]) for x in r["absaetze"]) <= 6500 for r in ki.rufe) and "von 4" in L.inner_text(), f"{w} «Rechtschreibung prüfen» im Menü: {len(ki.rufe)} Teile")
        # ein Punkt mit Unterpunkten: auch der Text vor den Unterpunkten wird geprüft
        pg.evaluate("()=>{PWC.dirty=false;pwEdit(false)}"); ki.rufe.clear(); pg.evaluate(VOR, [["e3cccc", "Unterpunkte", "<ul><li>Die <b>Töpfe</b> fülen und bereitstellen<ul><li>Erde locker lassen bitte</li></ul></li></ul>"]]); pg.evaluate("pwOpen('e3cccc')"); pg.wait_for_selector("#pwInhalt li li"); pg.evaluate("pwEdit(true)"); pg.click("#pwKorr"); pg.wait_for_function("()=>PWK&&!PWK.holt", timeout=9000)
        ok([a["t"] for a in ki.rufe[0]["absaetze"]] == ["Die Töpfe fülen und bereitstellen", "Erde locker lassen bitte"], f"{w} Punkt mit Unterpunkten: jeder Punkt für sich {[a['t'] for a in ki.rufe[0]['absaetze']]}")
        if pg.locator("#pwkJa").count(): pg.click("#pwkJa"); pg.wait_for_timeout(60)
        ok("<b>Töpfe</b> füllen und bereitstellen<ul><li>Erde locker lassen bitte</li></ul>" in I().replace("\n", ""), f"{w} korrigiert, Unterpunkte bleiben")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
