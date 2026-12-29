"""Lerndokus ohne Internet: was man einmal geöffnet hat, ist mit Bildern auf dem Gerät. Nur angemeldet, beim Abmelden sind die Kopien weg.
Aufruf: python3 werkzeug/test/t_doku_offline.py"""
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9341, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
NETZ = {"an": True}; GEHOLT = []
def route(r):
    u = r.request.url
    if "/pflanzenwerk/" in u:
        if not NETZ["an"]: return r.abort()
        GEHOLT.append(u.split("/pflanzenwerk/")[1])
    return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
def warte(pg, js, s=9):
    for _ in range(int(s * 10)):
        if pg.evaluate(js): return True
        pg.wait_for_timeout(100)
    return False
KEYS = "async()=>(await pwIdbRun('readonly',s=>s.getAllKeys())).filter(k=>String(k).startsWith('kopie:'))"
try:
  with sync_playwright() as p:
    b = p.chromium.launch(); js = []
    ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}); ctx.route("**/*", route)
    ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
    pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(PAGES["Josua"]); pg.wait_for_timeout(700)
    pg.evaluate("pwOpen('topfen')"); pg.wait_for_selector("#pwInhalt p"); pg.wait_for_timeout(500); ok(pg.evaluate(KEYS) == [], "nicht angemeldet: nichts wird auf dem Gerät abgelegt")
    pg.evaluate("localStorage.setItem('pk:uid','u1')"); pg.reload(); pg.wait_for_timeout(700)
    pg.evaluate("pwOpen('topfen')"); pg.wait_for_selector("#pwInhalt p"); warte(pg, "async()=>{const o=await pwIdbGet('kopie:topfen');return !!o&&/src=\"data:image/.test(o.html)&&!/src=\"\\/pflanzenwerk/.test(o.html)}")
    ok(set(pg.evaluate(KEYS)) == {"kopie:liste", "kopie:topfen"}, f"angemeldet: Liste und geöffnete Lerndoku sind mit Bildern auf dem Gerät {pg.evaluate(KEYS)}")
    n = len(GEHOLT); pg.evaluate("pwOpen('topfen')"); pg.wait_for_timeout(900); neu = [x for x in GEHOLT[n:] if x.endswith(".jpg")]; ok(len(neu) <= 6 and len(neu) == len(set(neu)), f"nochmals öffnen: die Bilder werden nicht doppelt geholt {neu}")
    alt = pg.evaluate("()=>$('pwInhalt').querySelectorAll('img').length"); NETZ["an"] = False; pg.reload(); pg.wait_for_timeout(900)
    pg.evaluate("pwOpen()"); pg.wait_for_selector(".pw-k"); ok(pg.locator(".pw-k").count() == 13, "ohne Internet: die Übersicht ist da")
    pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_selector("#pwInhalt h2"); pg.wait_for_timeout(300)
    r = pg.evaluate("()=>{const I=[...$('pwInhalt').querySelectorAll('img')];I.forEach(i=>i.loading='eager');return I.length}"); pg.wait_for_timeout(400); da = pg.evaluate("()=>[...$('pwInhalt').querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth>0).length")
    ok(r == alt and da == r and "Einleitung" in pg.inner_text("#pwInhalt"), f"ohne Internet: Text und alle {da} Bilder sind da"); ok("ohne internet" in pg.inner_text("#pwInhalt").lower(), "es steht da, dass man die Kopie sieht")
    pg.click("#pwZurueck"); pg.wait_for_selector(".pw-k"); pg.click(".pw-k[data-pw='ruecken']"); pg.wait_for_timeout(500); ok("noch nicht auf diesem Gerät" in pg.inner_text("#pwInhalt"), "nie geöffnete Lerndoku: klare Meldung")
    pg.click("#pwZurueck"); pg.wait_for_selector("#pwAlleSuche"); pg.fill("#pwAlleSuche", "Topfmaschine"); pg.wait_for_function("document.getElementById('pwTreffer').dataset.fertig==='Topfmaschine'"); ok(pg.locator(".pw-t-doku").count() == 1, "Suche geht auch ohne Internet")
    # wieder online: neuste Fassung; Abmelden räumt auf
    NETZ["an"] = True; pg.evaluate("pwOpen('topfen')"); pg.wait_for_timeout(700); ok("ohne internet" not in pg.inner_text("#pwInhalt").lower(), "wieder online: die normale Fassung")
    pg.evaluate("pwKopienWeg()"); pg.wait_for_timeout(200); ok(pg.evaluate(KEYS) == [], "Abmelden: die Kopien sind weg")
    s = open(pfade.JOSUA / "werkzeug/konto.js", encoding="utf-8").read(); ok(s.count("await pwKopienWeg()") == 2, "Abmelden und Konto wechseln räumen beide auf")
    ok(not js, f"keine JS-Fehler {js[:2]}"); b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
