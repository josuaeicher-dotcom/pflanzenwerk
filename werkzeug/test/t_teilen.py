"""Test: Pflanzen übernehmen, per Link oder mit eingefügtem Code. Der Link zeigt gleich die Pflanzen (kein Code-Feld), zweimal tippen legt nichts doppelt an,
Vorhandenes bleibt, leere Angaben werden ergänzt, Listen kommen mit, «Rückgängig» nimmt alles in einem Schritt zurück. Aufruf: python3 werkzeug/test/t_teilen.py"""
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8871 + 60, claude=False); fails = 0
def ok(c, m):
    global fails; print(("ok " if c else "FAIL ") + m, flush=True); fails += 0 if c else 1
N = "()=>ALL.filter(p=>!p.deleted).length"
SICHT = "i=>{const e=document.getElementById(i);return !!e&&!!e.getClientRects().length&&e.checkVisibility()}"
CODE = "async o=>SH_PRE+await shZip(JSON.stringify(o))"
NEU = {"v": 1, "n": "Claude", "p": [{"la": "Testus alba", "de": "Weisse Testpflanze", "typ": "Strauch", "bes": "Giftig"}, {"la": "Testus rubra", "de": "Rote Testpflanze"}]}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            for W in (390, 1100):
                t = f"{name} {W}"
                ctx = b.new_context(viewport={"width": W, "height": 780}, service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
                pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160])); pg.goto(url); pg.wait_for_timeout(1000)
                vor = pg.evaluate(N); code = pg.evaluate(CODE, NEU)
                def link(c): pg.goto(url.split("#")[0] + "?x#teilen=" + c); pg.wait_for_timeout(1100)
                # Link antippen: gleich die Pflanzen, kein Feld mit Code
                link(code); box = pg.evaluate("()=>$('shBox').innerText")
                ok("Von Claude: 2 Pflanzen" in box and "Testus alba" in box and "Rote Testpflanze" in box, f"{t}: Link zeigt gleich die Pflanzen")
                ok(not pg.evaluate(SICHT, "shIn") and not pg.evaluate(SICHT, "shCheck") and "PK1." not in box, f"{t}: ohne Code-Feld und ohne «Prüfen»")
                r = pg.evaluate("()=>{const g=$('shGo').getBoundingClientRect(),h=innerHeight;return g.top>0&&g.bottom<=h}"); ok(r, f"{t}: «Übernehmen» ist ohne Rollen zu sehen")
                # zweimal schnell hintereinander tippen
                pg.evaluate("()=>{const g=$('shGo');g.click();g.click()}"); pg.wait_for_timeout(700)
                ok(pg.evaluate(N) == vor + 2, f"{t}: zweimal tippen legt nichts doppelt an ({vor} → {pg.evaluate(N)})")
                ok(not pg.evaluate("()=>$('shBox').open") and "2 neue Pflanzen" in pg.evaluate("()=>$('toast').textContent"), f"{t}: Fenster geht zu, Meldung sagt, was dazugekommen ist")
                ok(pg.evaluate("()=>ALL.some(p=>p.la==='Testus alba'&&p.typ==='Strauch'&&p.bes==='Giftig')"), f"{t}: Angaben sind da")
                # nochmals der gleiche Link: nichts zu tun
                link(code); box = pg.evaluate("()=>$('shBox').innerText")
                ok("hast du schon" in box.lower() and not pg.evaluate(SICHT, "shGo") and pg.evaluate(SICHT, "shClose"), f"{t}: gleicher Link nochmals: nichts zu übernehmen")
                pg.click("#shClose"); ok(pg.evaluate(N) == vor + 2 and not pg.evaluate("()=>$('shBox').open"), f"{t}: Schliessen geht")
                # Vorhandene Pflanze: nur leere Angaben ergänzen, eigene bleiben; dazu eine Liste und eine Pflanze, die zweimal im Code steht
                c2 = pg.evaluate(CODE, {"v": 1, "n": "Nuria", "p": [{"la": "Testus rubra", "de": "Anderer Name", "boden": "Humos"}, {"la": "Testus nigra", "de": "Schwarze"}, {"la": "Testus nigra", "de": "Schwarze"}], "l": [{"n": "Meine Testliste", "i": [0, 1, 2]}]})
                link(c2); box = pg.evaluate("()=>$('shBox').innerText"); ok("Meine Testliste" in box and "leere Angaben" in box, f"{t}: zeigt Liste und Ergänzung")
                pg.click("#shGo"); pg.wait_for_timeout(500)
                r = pg.evaluate("()=>{const x=ALL.find(p=>p.la==='Testus rubra'),l=LISTS.find(l=>l.name==='Meine Testliste');return {de:x.de,boden:x.boden,l:l&&l.ids.length,nigra:ALL.filter(p=>p.la==='Testus nigra'&&!p.deleted).length}}")
                ok(r == {"de": "Rote Testpflanze", "boden": "Humos", "l": 2, "nigra": 1}, f"{t}: ergänzt nur Leeres, Liste dabei, nichts doppelt {r}")
                pg.evaluate("()=>undoLast()"); pg.wait_for_timeout(400)
                r = pg.evaluate("()=>({nigra:ALL.some(p=>p.la==='Testus nigra'&&!p.deleted),boden:ALL.find(p=>p.la==='Testus rubra').boden||''})"); ok(r == {"nigra": False, "boden": ""}, f"{t}: «Rückgängig» nimmt alles in einem Schritt zurück {r}")
                # Nachricht einfügen (Meine Listen → Übernehmen)
                pg.evaluate("()=>importOpen()"); pg.wait_for_timeout(200)
                pg.fill("#shIn", "Hallo"); pg.click("#shCheck"); pg.wait_for_timeout(150); ok("Kein Code gefunden" in pg.evaluate("()=>$('shMsg').textContent"), f"{t}: ohne Code sagt es, was fehlt")
                pg.fill("#shIn", code[:-9]); pg.click("#shCheck"); pg.wait_for_timeout(200); ok("unvollständig" in pg.evaluate("()=>$('shMsg').textContent"), f"{t}: kaputter Code wird erklärt")
                c3 = pg.evaluate(CODE, {"v": 1, "n": "Lea", "p": [{"la": "Testus viridis"}]})
                pg.fill("#shIn", "🌿 Lea teilt die Pflanze mit dir.\nAntippen: https://x.ch/#teilen=" + c3 + "\n\nHast du eine eigene Seite?"); pg.click("#shCheck"); pg.wait_for_timeout(300)
                ok("Von Lea: 1 Pflanze" in pg.evaluate("()=>$('shBox').innerText") and not pg.evaluate(SICHT, "shIn"), f"{t}: eingefügte Nachricht zeigt die gleiche Vorschau")
                pg.evaluate("()=>{authDa=true;fbUser=null;localStorage.removeItem('pkk:in')}"); pg.click("#shGo"); pg.wait_for_timeout(400); ok(pg.evaluate(N) == vor + 3, f"{t}: übernommen")
                ok("Nur auf diesem Gerät, du bist hier nicht angemeldet" in pg.evaluate("()=>$('toast').textContent"), f"{t}: nicht angemeldet: sagt, dass es nur auf diesem Gerät ist")
                pg.evaluate("async o=>importPreview(await shLesen(SH_PRE+await shZip(JSON.stringify(o))))", {"v": 1, "n": "Lea", "p": [{"la": "Testus aurea"}]}); pg.evaluate("()=>{fbUser={uid:'x',email:'a@b.ch'};$('shGo').click()}"); pg.wait_for_timeout(300)
                ok("1 neue Pflanze. Auch in deinem Konto." in pg.evaluate("()=>$('toast').textContent"), f"{t}: angemeldet: sagt, dass es im Konto ist"); pg.evaluate("()=>{fbUser=null}")
                # Kaputter Link: verständliche Meldung statt leerem Fenster
                link(code[:-9]); ok("unvollständig" in pg.evaluate("()=>$('shBox').innerText"), f"{t}: kaputter Link wird erklärt")
                ok(not errs, f"{t}: keine JS-Fehler {errs[:3]}"); ctx.close()
        b.close()
finally:
    for x in procs: x.terminate()
print(f"{fails} FEHLER" if fails else "ALLE OK")
