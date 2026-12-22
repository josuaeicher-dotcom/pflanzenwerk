"""Ruhiger Start: Beim Öffnen springt nichts, und das gewählte Aussehen ist da, bevor etwas gezeichnet wird. Beide Seiten, Handy und Laptop.
Aufruf: python3 werkzeug/test/t_start.py"""
import json, sys
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9213, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails += 1
# Zustand von <html>, sobald <main> im Dokument steht (vorher wird nichts gezeichnet), und jede Verschiebung danach
INIT = r"""localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2');
window.__cls=0;window.__was=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput){__cls+=e.value;(e.sources||[]).forEach(s=>__was.push((s.node&&(s.node.id||s.node.className||s.node.nodeName))+' '+Math.round(s.previousRect.y)+'→'+Math.round(s.currentRect.y)))}})).observe({type:'layout-shift',buffered:true});
window.__zust=()=>{const r=document.documentElement,d=Object.assign({},r.dataset);delete d.da;return JSON.stringify([Object.entries(d).sort(),(r.getAttribute('style')||'').replace(/\s+/g,'')])};
new MutationObserver((l,o)=>{if(document.querySelector('header.hero')&&document.querySelector('.bar')){window.__frueh=__zust();const k=document.getElementById('kontoBtn');window.__kf=k?k.parentElement.className:'';o.disconnect()}}).observe(document,{childList:true,subtree:true});"""
def pruefe(pg, w, was):
    r = pg.evaluate("()=>({cls:Math.round(__cls*1000)/1000,was:__was.slice(0,5),gleich:__frueh===__zust(),frueh:__frueh,jetzt:__zust(),kf:__kf,kj:document.getElementById('kontoBtn').parentElement.className,bar:getComputedStyle(document.querySelector('.bar')).visibility,foot:getComputedStyle(document.getElementById('foot')).visibility,n:document.querySelectorAll('#list .p').length,rest:!!document.getElementById('fruehReihe')})")
    ok(r["cls"] < 0.03, f"{w} {was}: nichts springt beim Öffnen (CLS {r['cls']}) {r['was']}")
    ok(r["gleich"] and r["kf"] == r["kj"], f"{w} {was}: Aussehen und Konto-Knopf stimmen vom ersten Moment an" + ("" if r["gleich"] else f" {r['frueh']} / {r['jetzt']}"))
    ok(r["bar"] == r["foot"] == "visible" and r["n"] > 50 and not r["rest"], f"{w} {was}: Suche, Liste und Fusszeile sind da")
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        for W, H in ((390, 844), (1280, 860)):
            w = f"{name} {W}px:"
            ctx = b.new_context(service_workers="block", viewport={"width": W, "height": H})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()); ctx.add_init_script(INIT)
            pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200])); cdp = ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            pg.goto(url); pg.wait_for_timeout(2200); pruefe(pg, w, "erster Besuch")
            pg.reload(); pg.wait_for_timeout(2200); pruefe(pg, w, "zweiter Besuch")
            hg = ["nebelwald", "huegel"]   # dunkel, hell
            for was, v, farbe in (("dunkler Hintergrund, Leiste links, Konto im Menü, eigene Reihenfolge, Farbe Blau", {"fb": 1, "au": "links-gross", "hg": hg[0], "k": "menue", "r": ["pwBtn", "lernBtn", "oeBtn", "quizBtn", "fortBtn", "listBtn", "famBtn"]}, "Blau"),
                                  ("heller Hintergrund, Insel", {"fb": 1, "au": "insel", "hg": hg[1]}, "")):
                pg.evaluate("([v,f])=>{localStorage.setItem('pk:aussehen',JSON.stringify(v));f?localStorage.setItem('pk:farbe',f):localStorage.removeItem('pk:farbe')}", [v, farbe]); pg.reload(); pg.wait_for_timeout(2000)
                pg.reload(); pg.wait_for_timeout(2200); pruefe(pg, w, was)
                r = pg.evaluate("()=>[getComputedStyle(document.documentElement).backgroundColor,document.getElementById('hgEbene').style.backgroundColor,document.getElementById('lernBtn').style.order]")
                ok(r[0] == r[1], f"{w} {was}: Grundfarbe schon ohne das Bild richtig {r[:2]}")
                if "r" in v: ok(r[2] == "1", f"{w} {was}: Reihenfolge der Knöpfe {r[2]}")
            pg.evaluate("()=>{localStorage.removeItem('pk:aussehen');localStorage.removeItem('pk:farbe')}"); pg.reload(); pg.wait_for_timeout(1800); pg.reload(); pg.wait_for_timeout(2000); pruefe(pg, w, "wieder Standard")
            ok(pg.evaluate("document.getElementById('lernBtn').style.order") == "" and pg.evaluate("document.documentElement.dataset.au") == "feldbuch", f"{w} wieder Standard: nichts vom alten Aussehen übrig")
            # kaputter Eintrag stört nicht
            pg.evaluate("localStorage.setItem('pkc:au','{\"d\":{\"au\":\"<b>\",\"onload\":\"x\"},\"r\":[\"x{}\"],\"s\":7}')"); pg.reload(); pg.wait_for_timeout(1200); ok(not errs and pg.locator("#list .p").count() > 50, f"{w} kaputter Eintrag: die Seite läuft trotzdem {errs[:2]}")
            ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
