"""Test: Hintergrund (50) und Aufbau (30) selber wählen, auf Josuas und Nurias Seite, PC und Handy.
Aufruf nach dem Bauen: python3 werkzeug/test/t_aussehen.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import JOSUA, NURIA, CLAUDE_J
import json, subprocess, time
from playwright.sync_api import sync_playwright

SRV = [(str(JOSUA), 8851), (str(NURIA), 8852)]
PAGES = {"Josua": "http://127.0.0.1:8851/index.html", "Nuria": "http://127.0.0.1:8852/index.html"}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1

import os, xml.etree.ElementTree as ET
for d, _ in SRV:
    fs = sorted(os.listdir(os.path.join(d, "hintergrund")))
    bad = []
    for f in fs:
        try: ET.parse(os.path.join(d, "hintergrund", f))
        except Exception as e: bad.append(f)
    ok(len(fs) == 50 and not bad, f"{d}: 50 gültige Hintergrund-Dateien {bad}")
FAV = ["blaetter", "graeser", "bokeh", "nebelwald", "dschungel"]

def seite(ctx, url):
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
    pg.goto(url); pg.wait_for_timeout(700)
    return pg, errs

def oeffnen(pg):
    if pg.locator("#awPanel").is_hidden():
        pg.click("#mMehr > summary"); pg.wait_for_timeout(150)
        pg.click("#awBtn"); pg.wait_for_timeout(250)

def klick(pg, sel):
    """Klickt im Aussehen-Fenster und wechselt vorher auf den richtigen Reiter."""
    t = "hg" if "data-hg" in sel else "au" if "data-au" in sel else "ei"
    if pg.locator(f"#awTab-{t}").get_attribute("aria-selected") != "true":
        pg.click(f"#awTab-{t}")
    pg.click(sel)

try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = br.new_context(viewport={"width": 1280, "height": 860}, service_workers="block")
            pg, errs = seite(ctx, url)
            ok(pg.locator("#mMehr #awBtn").count() == 1, f"{name}: Knopf «Hintergrund und Aufbau» im Menü «Mehr»")
            oeffnen(pg)
            hg = pg.eval_on_selector_all("#awPanel [data-hg]", "b=>b.map(x=>x.dataset.hg)")
            ok(len([x for x in hg if x]) == 50 and "" in hg, f"{name}: 50 Hintergründe plus «Keiner» ({len(hg)})")
            ok([x for x in hg if x][:5] == FAV, f"{name}: Lieblinge zuerst ({[x for x in hg if x][:5]})")
            au = pg.eval_on_selector_all("#awPanel [data-au]", "b=>b.map(x=>x.dataset.au)")
            ok(len(au) == 31 and au[0] == "feldbuch", f"{name}: 31 Aufbauten, zuerst «Feldbuch» ({len(au)})")
            ok(pg.locator("#awPanel [data-au] svg").count() == 31, f"{name}: jeder Aufbau hat ein Vorschaubild")
            ok(pg.locator("#awPanel").is_visible() and pg.evaluate("document.activeElement.closest('#awPanel')!==null"), f"{name}: Auswahlfenster offen, Fokus darin")
            # Hintergrund wählen
            klick(pg, "#awPanel [data-hg='nebelwald']"); pg.wait_for_timeout(300)
            st = pg.evaluate("({hg:document.documentElement.dataset.hg,th:document.documentElement.dataset.theme,img:getComputedStyle(document.getElementById('hgEbene')).backgroundImage,pos:getComputedStyle(document.getElementById('hgEbene')).position,bg:getComputedStyle(document.body).backgroundColor})")
            ok(st["hg"] == "nebelwald" and "/hintergrund/nebelwald.svg" in st["img"] and st["pos"] == "fixed", f"{name}: Hintergrund gesetzt ({st['img'][:60]})")
            ok(st["th"] == "dark" and st["bg"] in ("rgba(0, 0, 0, 0)", "transparent"), f"{name}: dunkler Hintergrund schaltet dunkle Schrift ein, Seite durchsichtig")
            ok(pg.locator("#awPanel [data-hg='nebelwald']").get_attribute("aria-pressed") == "true", f"{name}: Auswahl markiert")
            r = pg.evaluate("fetch('/hintergrund/nebelwald.svg').then(r=>r.status+' '+r.headers.get('content-type'))")
            ok(r.startswith("200") and "svg" in r, f"{name}: Hintergrund-Datei wird geliefert ({r})")
            klick(pg, "#awPanel [data-hg='winter']"); pg.wait_for_timeout(200)
            ok(pg.evaluate("document.documentElement.dataset.theme") == "light", f"{name}: heller Hintergrund schaltet helle Schrift ein")
            # Aufbau wählen: Dock unten
            klick(pg, "#awPanel [data-au='dock']"); pg.wait_for_timeout(300)
            d = pg.evaluate("(()=>{const r=document.querySelector('.hero .row'),b=r.getBoundingClientRect();return {nav:document.documentElement.dataset.nav,pos:getComputedStyle(r).position,bottom:b.bottom,h:innerHeight}})()")
            ok(d["nav"] == "dock" and d["pos"] == "fixed" and d["h"] - d["bottom"] < 40, f"{name}: Dock unten ({d})")
            ok(pg.locator("#lernBtn").is_visible() and pg.locator("#famBtn").is_visible(), f"{name}: Knöpfe im Dock sichtbar")
            # Seitenleiste
            klick(pg, "#awPanel [data-au='seitenleiste']"); pg.wait_for_timeout(300)
            s = pg.evaluate("(()=>{const r=document.querySelector('.hero .row').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();return {x:r.left,w:r.width,mx:m.left,dir:getComputedStyle(document.querySelector('.hero .row')).flexDirection}})()")
            ok(s["x"] < 40 and s["dir"] == "column" and s["mx"] >= s["x"] + s["w"], f"{name}: Seitenleiste links, Inhalt daneben ({s})")
            # Raster mit 3 Spalten
            klick(pg, "#awPanel [data-au='dock-raster']"); pg.wait_for_timeout(300)
            g = pg.evaluate("(()=>{const l=document.getElementById('list');return {d:getComputedStyle(l).display,c:getComputedStyle(l).gridTemplateColumns.split(' ').length}})()")
            ok(g["d"] == "grid" and g["c"] == 3, f"{name}: Karten im Raster mit 3 Spalten ({g})")
            pg.click("#awZu"); pg.wait_for_timeout(150)
            ok(pg.locator("#awPanel").is_hidden(), f"{name}: «Fertig» schliesst das Auswahlfenster")
            pg.locator("#list .p .head").first.click(); pg.wait_for_timeout(200)
            w = pg.evaluate("(()=>{const o=document.querySelector('#list .p.open'),l=document.getElementById('list');return o?Math.round(o.getBoundingClientRect().width/l.getBoundingClientRect().width*100):0})()")
            ok(w > 95, f"{name}: offene Karte geht über die ganze Breite ({w}%)")
            # gespeichert und nach Neuladen wieder da
            sv = json.loads(pg.evaluate("localStorage.getItem('pk:aussehen')"))
            ok(sv == {"fb": 1, "hg": "winter", "au": "dock-raster"}, f"{name}: Wahl gespeichert ({sv})")
            pg.reload(); pg.wait_for_timeout(600)
            ok(pg.evaluate("[document.documentElement.dataset.hg,document.documentElement.dataset.au]") == ["winter", "dock-raster"], f"{name}: nach Neuladen noch da")
            oeffnen(pg); pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
            ok(pg.locator("#awPanel").is_hidden(), f"{name}: Esc schliesst das Auswahlfenster")
            # Konto überall oben rechts, Suchleiste sauber
            pg.click("#awZu") if pg.locator("#awPanel").is_visible() else None
            for a_ in ["klassisch", "seitenleiste", "dock", "insel", "galerie", "mitte", "rechts"]:
                pg.evaluate(f"localStorage.setItem('pk:aussehen',JSON.stringify({{fb:1,hg:'graeser',au:'{a_}'}}))"); pg.reload(); pg.wait_for_timeout(500)
                k = pg.evaluate("(()=>{const k=document.getElementById('kontoBtn'),r=k.getBoundingClientRect(),m=document.querySelector('.hero').getBoundingClientRect();return {top:Math.round(r.top),right:Math.round(r.right),mr:Math.round(m.right),vw:innerWidth,inRow:!!k.closest('.hero .row'),first:k.parentElement.firstElementChild===k}})()")
                if a_ == "rechts":
                    ok(k["inRow"] and k["first"] and k["right"] > k["vw"] - 60 and k["top"] < 120, f"{name}: Konto zuoberst in der rechten Leiste ({k})")
                else:
                    ok(not k["inRow"] and abs(k["right"] - k["mr"]) < 4 and k["top"] < 130, f"{name}: Konto oben rechts bei «{a_}» ({k})")
            cdp = ctx.new_cdp_session(pg); cdp.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-reduced-transparency", "value": "reduce"}]}); pg.wait_for_timeout(100)
            fb = pg.evaluate("(()=>{const l=getComputedStyle(document.getElementById('lernBtn')),q=getComputedStyle(document.getElementById('quizBtn'));return [l.backgroundColor,q.backgroundColor,document.getElementById('lernBtn').classList.contains('primary')]})()")
            ok(fb[0] == fb[1] and not fb[2], f"{name}: «Lernen» sieht aus wie die anderen Knöpfe, nur «Konto» ist farbig ({fb})")
            cdp.send("Emulation.setEmulatedMedia", {"features": []})
            b_ = pg.evaluate("(()=>{const b=document.querySelector('.bar'),c=getComputedStyle(b),s=document.getElementById('q').getBoundingClientRect(),r=b.getBoundingClientRect();return {rad:parseFloat(c.borderTopLeftRadius),inset:Math.round(s.left-r.left)}})()")
            ok(b_["rad"] >= 12 and b_["inset"] >= 6, f"{name}: Suchleiste mit runden Ecken und Abstand ({b_})")
            # selber anpassen
            oeffnen(pg)
            ok(pg.locator("#awPanel [data-e]").count() >= 20, f"{name}: Teil «Selber anpassen» da")
            klick(pg, "#awPanel [data-e='nav'][data-v='links']"); klick(pg, "#awPanel [data-e='liste'][data-v='raster3']"); klick(pg, "#awPanel [data-e='titel'][data-v='gross']"); pg.wait_for_timeout(200)
            e_ = pg.evaluate("({au:document.documentElement.dataset.au,nav:document.documentElement.dataset.nav,li:document.documentElement.dataset.liste,ti:document.documentElement.dataset.titel})")
            ok(e_ == {"au": "eigen", "nav": "links", "li": "raster3", "ti": "gross"}, f"{name}: eigener Aufbau übernommen ({e_})")
            ok(pg.locator("#awPanel [data-e='nav'][data-v='links']").get_attribute("aria-pressed") == "true", f"{name}: Wahl beim Anpassen markiert")
            klick(pg, "#awPanel [data-e='nav'][data-v='oben']"); klick(pg, "#awPanel [data-r-hoch='famBtn']"); klick(pg, "#awPanel [data-r-hoch='famBtn']"); klick(pg, "#awPanel [data-r-hoch='famBtn']"); pg.wait_for_timeout(200)
            o_ = pg.evaluate("['lernBtn','quizBtn','listBtn','famBtn'].map(i=>Math.round(document.getElementById(i).getBoundingClientRect().left))")
            ok(o_[3] < o_[1] < o_[2] and o_[0] < o_[3], f"{name}: Knopf-Reihenfolge geändert, Familien vor Lerntest ({o_})")
            klick(pg, "#awPanel [data-e='konto'][data-v='menue']"); pg.wait_for_timeout(150)
            ok(pg.evaluate("!!document.getElementById('kontoBtn').closest('.hero .row')"), f"{name}: Konto auf Wunsch in der Menüreihe")
            pg.reload(); pg.wait_for_timeout(500)
            sv = json.loads(pg.evaluate("localStorage.getItem('pk:aussehen')"))
            ok(sv.get("au") == "eigen" and sv["e"]["liste"] == "raster3" and sv["r"][1] == "famBtn" and pg.evaluate("document.documentElement.dataset.konto") == "menue", f"{name}: eigener Aufbau nach Neuladen noch da ({sv})")
            oeffnen(pg); klick(pg, "#awPanel [data-r-zurueck]"); klick(pg, "#awPanel [data-e='konto'][data-v='oben']"); pg.wait_for_timeout(150)
            ok(json.loads(pg.evaluate("localStorage.getItem('pk:aussehen')")).get("r") in (None, []), f"{name}: Reihenfolge zurückgesetzt")
            # zurück auf Standard
            oeffnen(pg); klick(pg, "#awPanel [data-hg='']"); klick(pg, "#awPanel [data-au='klassisch']"); pg.wait_for_timeout(200)
            z = pg.evaluate("({hg:document.documentElement.dataset.hg||'',th:document.documentElement.dataset.theme||'',vis:getComputedStyle(document.getElementById('hgEbene')).display,pos:getComputedStyle(document.querySelector('.hero .row')).position})")
            ok(z["hg"] == "" and z["th"] == "" and z["vis"] == "none" and z["pos"] != "fixed", f"{name}: zurück auf Standard ({z})")
            # Rundgang: startet nicht in Tests, lässt sich aber starten, überspringen und merkt sich das
            ok(pg.locator("#rgBox").count() == 0 or pg.locator("#rgBox").is_hidden(), f"{name}: Rundgang startet nicht automatisch in Tests")
            pg.evaluate("localStorage.removeItem('pk:rundgang');window.rgStart()"); pg.wait_for_timeout(300)
            ok(pg.locator("#rgBox").is_visible() and pg.locator("#rgSkip").is_visible(), f"{name}: Rundgang mit «Überspringen»")
            ok(pg.inner_text("#rgT") == "Willkommen!" and pg.locator("[data-rg=kurz]").is_visible(), f"{name}: Rundgang beginnt mit Begrüssung und Wahl")
            pg.click("#rgWeiter"); pg.wait_for_timeout(1500)
            ok("Schritt 1 von" in pg.inner_text("#rgNr") and pg.inner_text("#rgT") == "Suchen", f"{name}: Rundgang zeigt die Suche")
            ok(pg.input_value("#q") == "Acer", f"{name}: Rundgang tippt in der Suche vor")
            pg.click("#rgWeiter"); pg.wait_for_timeout(400)
            ok(pg.inner_text("#rgT") == "Filter" and pg.input_value("#q") == "" and pg.get_attribute("#fbtn", "aria-expanded") == "true", f"{name}: Filter gehen auf, Suche wieder leer")
            pg.click("#rgSkip"); pg.wait_for_timeout(150)
            ok(pg.locator("#rgBox").is_hidden() and pg.evaluate("localStorage.getItem('pk:rundgang')") == "fertig2", f"{name}: «Überspringen» beendet den Rundgang und merkt es sich (neue Version)")
            ok(pg.get_attribute("#fbtn", "aria-expanded") == "false", f"{name}: «Überspringen» schliesst die Filter wieder")
            pg.evaluate("window.rgStart()"); pg.wait_for_timeout(200); pg.click("[data-rg=kurz]"); pg.wait_for_timeout(300)
            ok("von 5" in pg.inner_text("#rgNr"), f"{name}: «Nur das Wichtigste» hat 5 Schritte")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
            ok(pg.locator("#rgBox").is_hidden() and pg.input_value("#q") == "", f"{name}: Esc beendet und räumt auf")
            ok(not errs, f"{name}: keine Fehler PC {errs[:2]}")
            ctx.close()
            # Handy
            ctx = br.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block")
            pg, errs = seite(ctx, url)
            pg.evaluate("localStorage.setItem('pk:aussehen',JSON.stringify({fb:1,hg:'dschungel',au:'seitenleiste'}))"); pg.reload(); pg.wait_for_timeout(600)
            m = pg.evaluate("(()=>{const r=document.querySelector('.hero .row');return {pos:getComputedStyle(r).position,sw:document.documentElement.scrollWidth}})()")
            ok(m["pos"] != "fixed" and m["sw"] <= 392, f"{name}: Seitenleiste wird auf dem Handy normale Knopfreihe, nichts ragt raus ({m})")
            pg.evaluate("localStorage.setItem('pk:aussehen',JSON.stringify({fb:1,hg:'dschungel',au:'dock'}))"); pg.reload(); pg.wait_for_timeout(600)
            m = pg.evaluate("(()=>{const r=document.querySelector('.hero .row'),b=r.getBoundingClientRect();return {pos:getComputedStyle(r).position,l:b.left,r:b.right,bottom:b.bottom,sw:document.documentElement.scrollWidth}})()")
            ok(m["pos"] == "fixed" and m["l"] >= 0 and m["r"] <= 391 and 844 - m["bottom"] < 40 and m["sw"] <= 392, f"{name}: Dock auf dem Handy passt in den Bildschirm ({m})")
            k = pg.evaluate("(()=>{const k=document.getElementById('kontoBtn'),r=k.getBoundingClientRect();return {top:Math.round(r.top),right:Math.round(r.right),inRow:!!k.closest('.hero .row')}})()")
            ok(not k["inRow"] and k["right"] > 330 and k["top"] < 80, f"{name}: Konto auf dem Handy oben rechts, nicht im Dock ({k})")
            pg.evaluate("localStorage.setItem('pk:aussehen',JSON.stringify({fb:1,hg:'dschungel',au:'dock-raster'}))"); pg.reload(); pg.wait_for_timeout(600)
            g = pg.evaluate("getComputedStyle(document.getElementById('list')).gridTemplateColumns.split(' ').length")
            ok(g == 1, f"{name}: Raster auf dem Handy einspaltig ({g})")
            oeffnen(pg)
            ok(pg.locator("#awPanel [data-hg='dschungel']").is_visible() and pg.evaluate("document.documentElement.scrollWidth") <= 392, f"{name}: Auswahl auf dem Handy passt")
            # alle 30 Aufbauten ohne Fehler und ohne Überlauf auf dem Handy
            bad = []
            for a in pg.eval_on_selector_all("#awPanel [data-au]", "b=>b.map(x=>x.dataset.au)"):
                klick(pg, f"#awPanel [data-au='{a}']")
                if pg.evaluate("document.documentElement.scrollWidth") > 392: bad.append(a)
            ok(not bad, f"{name}: alle 30 Aufbauten passen aufs Handy {bad}")
            ok(not errs, f"{name}: keine Fehler Handy {errs[:2]}")
            ctx.close()
        br.close()
finally:
    for pr in procs: pr.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
