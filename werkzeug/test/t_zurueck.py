"""Zurück-Taste: schliesst das offene Fenster (oder geht darin einen Schritt zurück), ohne die Seite zu verlassen. Beide Seiten, Handy.
Aufruf: python3 werkzeug/test/t_zurueck.py"""
import json, sys
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9203, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails += 1
OFFEN = "()=>[...document.querySelectorAll('.sheet,#awPanel,#rgBox,dialog[open]')].filter(e=>!e.hidden&&e.getClientRects().length).map(e=>e.id)"
ST = "()=>({st:history.state,y:Math.round(scrollY),len:history.length,hash:location.hash,n:document.querySelectorAll('#list .p').length})"
# Fenster: Name, wie es aufgeht, wie es ein Knopf schliesst
F = [("Konto", "$('kontoBtn').click()", "kontoClose()"), ("Neue Pflanze", "$('addBtn').click()", "$('cancelBtn').click()"), ("Lernen", "$('lernBtn').click()", "lzClose()"),
     ("Lerntest", "$('quizBtn').click()", "qzClose()"), ("Fortschritt", "$('fortBtn').click()", "lzClose()"), ("Meine Listen", "$('listBtn').click()", "lzClose()"), ("Familien", "$('famBtn').click()", None),
     ("Pflanzenwerk", "$('pwBtn').click()", "$('pwBox').close()"), ("Aussehen", "awOeffnen()", "$('awZu').click()"), ("Teilen", "shareOpen({ids:[ALL[0].id]})", "$('shBox').close()"), ("Rundgang", "rgStart()", None)]
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        w = name + ":"
        ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce")
        ctx.add_init_script("window.OE_AN=true")   # die Oeschberg-Liste ist zurzeit ausgeschaltet, der Test schaltet sie ein
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url + "?vorher"); pg.goto(url); pg.wait_for_timeout(900)
        zurueck = lambda: (pg.evaluate("()=>{history.back()}"), pg.wait_for_timeout(220))
        s0 = pg.evaluate(ST)
        for n, auf, zu in F:
            pg.evaluate("()=>{" + auf + "}"); pg.wait_for_timeout(260); o = pg.evaluate(OFFEN); st = pg.evaluate(ST)
            zurueck(); o2 = pg.evaluate(OFFEN); s1 = pg.evaluate(ST)
            ok(len(o) == 1 and st["st"] and st["st"].get("fenster") and not o2 and pg.url == url and s1["n"] == s0["n"] and abs(s1["y"] - s0["y"]) < 3 and not (s1["st"] or {}).get("fenster"), f"{w} {n}: Zurück schliesst das Fenster, die Seite bleibt stehen {o} {o2} {s1['y']}")
            if zu:
                pg.evaluate("()=>{" + auf + "}"); pg.wait_for_timeout(220); pg.evaluate("()=>{" + zu + "}"); pg.wait_for_timeout(260); s2 = pg.evaluate(ST)
                ok(not pg.evaluate(OFFEN) and not (s2["st"] or {}).get("fenster") and abs(s2["y"] - s0["y"]) < 3, f"{w} {n}: mit dem Knopf geschlossen, im Verlauf bleibt nichts zurück {s2['st']} {s2['y']}")
        # nur EIN Eintrag mehr, egal wie viele Fenster auf und zu gingen
        s3 = pg.evaluate(ST); ok(s3["len"] <= s0["len"] + 1, f"{w} der Verlauf wächst nicht ({s0['len']} → {s3['len']})")
        # weit unten in der Liste ein Fenster geöffnet: die Stelle bleibt
        pg.evaluate("()=>{const k=document.querySelectorAll('#list .p')[25];k.scrollIntoView({block:'center'})}"); pg.wait_for_timeout(300)
        k = pg.locator("#list .p").nth(25); k.locator(".head").click(); pg.wait_for_timeout(250); k.locator('[data-act="share"]').scroll_into_view_if_needed(); pg.wait_for_timeout(150); y0 = pg.evaluate("Math.round(scrollY)")
        k.locator('[data-act="share"]').click(); pg.wait_for_timeout(300); o = pg.evaluate(OFFEN); zurueck(); pg.wait_for_timeout(400); y1 = pg.evaluate("Math.round(scrollY)"); k.locator('[data-act="share"]').click(); pg.wait_for_timeout(300); pg.evaluate("$('shBox').close()"); pg.wait_for_timeout(700); y2 = pg.evaluate("Math.round(scrollY)")
        ok(o == ["shBox"] and y0 > 1500 and abs(y1 - y0) < 3 and abs(y2 - y0) < 3 and pg.evaluate("history.scrollRestoration") == "auto", f"{w} weit unten geöffnet: die Seite springt nicht ({y0}, {y1}, {y2})")
        k.locator(".head").click(); pg.evaluate("scrollTo(0,0)")
        # im Fenster einen Schritt zurück
        pg.evaluate("()=>{$('listBtn').click()}"); pg.wait_for_timeout(150); pg.click('#lzCard [data-lz="lnew"]'); pg.wait_for_timeout(150); zurueck(); a = pg.evaluate("[lzOpen,lzView]"); zurueck(); c = pg.evaluate("[lzOpen]")
        ok(a == [True, "lists"] and c == [False], f"{w} neue Liste: zurück zu den Listen, dann zu {a} {c}")
        pg.evaluate("()=>{$('pwBtn').click()}"); pg.wait_for_timeout(500)
        if pg.locator("#pwBox .pw-k").count():
            pg.locator("#pwBox .pw-k").first.click(); pg.wait_for_timeout(500); t1 = pg.locator("#pwZurueck").count(); zurueck(); pg.wait_for_timeout(200); t2 = [pg.evaluate("$('pwBox').open"), pg.locator("#pwZurueck").count()]; zurueck(); t3 = pg.evaluate("$('pwBox').open")
            ok(t1 == 1 and t2 == [True, 0] and t3 is False, f"{w} Pflanzenwerk: von der Lerndoku zur Übersicht, dann zu {t1} {t2} {t3}")
        else: zurueck()
        # ungespeicherte Änderungen: das Formular fragt nach und bleibt offen, die nächste Zurück-Taste gilt wieder
        pg.evaluate("()=>{$('addBtn').click()}"); pg.wait_for_timeout(150); pg.fill("#f_la", "Testus"); zurueck(); a = [pg.evaluate("$('sheet').hidden"), pg.inner_text("#formMsg"), pg.evaluate("!!(history.state&&history.state.fenster)")]; zurueck(); c = pg.evaluate("$('sheet').hidden")
        ok(a[0] is False and "nicht gespeichert" in a[1] and a[2] and c is True and pg.url == url, f"{w} Formular mit Änderungen fragt nach, zweimal zurück verwirft {a} {c}")
        # Fenster über einem Fenster: zuerst das obere
        pg.evaluate("()=>{$('listBtn').click()}"); pg.wait_for_timeout(120); pg.click('#lzCard [data-lz="lshareown"]'); pg.wait_for_timeout(250); o = pg.evaluate(OFFEN); zurueck(); o1 = pg.evaluate(OFFEN); zurueck(); o2 = pg.evaluate(OFFEN)
        ok(len(o) == 2 and o1 == ["lern"] and not o2, f"{w} zwei Fenster übereinander: zuerst das obere {o} {o1} {o2}")
        # mit der Oeschberg-Liste zusammen: zuerst das Fenster, dann die Liste, dann erst weg von der Seite
        pg.evaluate("()=>{$('oeBtn').click()}"); pg.wait_for_function("document.querySelectorAll('#list .p').length>800"); pg.evaluate("()=>{$('lernBtn').click()}"); pg.wait_for_timeout(200)
        zurueck(); a = [pg.evaluate(OFFEN), pg.evaluate("OE"), pg.evaluate("location.hash")]; zurueck(); c = [pg.evaluate("OE"), pg.evaluate("location.hash")]
        ok(a == [[], True, "#oeschberg"] and c == [False, ""] and pg.url == url, f"{w} Oeschberg-Liste: Fenster zu, dann Liste zu {a} {c}")
        pg.evaluate("()=>{$('oeBtn').click()}"); pg.wait_for_function("OE"); pg.evaluate("()=>{$('lernBtn').click()}"); pg.wait_for_timeout(150); pg.evaluate("lzClose()"); pg.wait_for_timeout(250); pg.click("#oeZu"); pg.wait_for_timeout(300)
        ok(not pg.evaluate("OE") and pg.evaluate("location.hash") == "" and not (pg.evaluate("history.state") or {}).get("oe"), f"{w} Fenster und Liste mit Knöpfen geschlossen: Verlauf sauber")
        # Neu laden mit offenem Fenster: kein alter Eintrag bleibt hängen
        pg.evaluate("()=>{$('kontoBtn').click()}"); pg.wait_for_timeout(200); pg.reload(); pg.wait_for_timeout(700)
        ok(not (pg.evaluate("history.state") or {}).get("fenster") or pg.evaluate(OFFEN), f"{w} neu geladen: Verlauf passt zum Bild")
        # ohne Fenster: Zurück geht wie gewohnt von der Seite weg
        while pg.evaluate(OFFEN): zurueck()
        for _ in range(3):
            if "?vorher" in pg.url: break
            pg.evaluate("()=>{history.back()}"); pg.wait_for_timeout(700)
        ok("?vorher" in pg.url, f"{w} ohne Fenster führt Zurück wie gewohnt zur vorherigen Seite {pg.url[-20:]}")
        ok(not errs, f"{w} keine JS-Fehler {errs[:3]}")
        ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
