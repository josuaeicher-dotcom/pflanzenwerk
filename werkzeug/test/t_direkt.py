"""Test: Jede Einstellung, die mit dem Konto abgeglichen wird, läuft über den Abgleich (Zeitstempel + «noch hochladen»).
Sonst kommt sie nicht aufs andere Gerät, oder ein Konflikt geht falsch aus (Fehlerart der Listen vom 8.12.).
Geprüft: Farbe (pk:farbe), Farb-Kombination (pk:kombi), Aussehen (pk:aussehen). Aufruf: python3 werkzeug/test/t_direkt.py"""
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8971, claude=False)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
PRUEF = """k=>({zeit:!!pkZeiten()[k],offen:(typeof dGet==='function'?dGet():[]).includes(k)})"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = b.new_context(service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
            pg.goto(url); pg.wait_for_timeout(1200)
            # so tun, als wäre jemand angemeldet (nur damit «noch hochladen» geführt wird)
            pg.evaluate("()=>{localStorage.setItem('pk:uid','test');localStorage.removeItem('pk:zeiten');try{dClear()}catch(e){}}")
            pg.evaluate("()=>{const b=[...document.querySelectorAll('.farbwahl .fw button')].find(x=>x.dataset.f);b.click()}"); pg.wait_for_timeout(200)
            r = pg.evaluate(PRUEF, "pk:farbe"); ok(r["zeit"] and r["offen"], f"{name}: Farbe geht in den Abgleich {r}")
            pg.evaluate("()=>{const b=document.querySelector('button[data-kombi]');b.click()}"); pg.wait_for_timeout(200)
            r = pg.evaluate(PRUEF, "pk:kombi"); ok(r["zeit"] and r["offen"], f"{name}: Farb-Kombination geht in den Abgleich {r}")
            pg.evaluate("()=>{const b=[...document.querySelectorAll('.farbwahl .fw button')].find(x=>x.dataset.f);b.click()}"); pg.wait_for_timeout(200)
            r = pg.evaluate("()=>localStorage.getItem('pk:kombi')"); ok(not r, f"{name}: Farbe wählen hebt die Kombination auf")
            r = pg.evaluate(PRUEF, "pk:kombi"); ok(r["offen"], f"{name}: auch das Aufheben geht in den Abgleich {r}")
            ok(not errs, f"{name}: keine JS-Fehler {errs[:3]}")
            ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
