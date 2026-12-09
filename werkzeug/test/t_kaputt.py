"""Robustheit: jeder gespeicherte Eintrag (pk:…) einzeln mit kaputtem Inhalt. Die Seite muss trotzdem starten
(Liste da, Lernen und Meine Listen gehen auf). Kaputte Einträge können aus alten Sicherungen oder vom Konto kommen.
Aufruf: python3 werkzeug/test/t_kaputt.py"""
import re, pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(9001, claude=False)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
src = open(pfade.JOSUA / "index.html", encoding="utf-8").read() + open(pfade.NURIA / "index.html", encoding="utf-8").read()
KEYS = sorted(set(re.findall(r'"(pk:[a-zA-Z]+)"', src)) - {"pk:uid", "pk:syncT", "pk:zeiten"})
WERTE = ["{kaputt", "null", "42", '"text"', "[1,2", '{"a":{"b":null}}', "[null,{},\"x\"]", "true"]
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = b.new_context(service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
            pg.goto(url); pg.wait_for_timeout(800)
            schlecht = []
            for k in KEYS:
                for w in WERTE:
                    errs.clear()
                    pg.evaluate("([k,w])=>{localStorage.clear();localStorage.setItem('pk:rundgang','fertig');localStorage.setItem(k,w)}", [k, w])
                    pg.reload(); pg.wait_for_timeout(350)
                    r = pg.evaluate("""()=>{const n=document.querySelectorAll('#list .p').length;let lz=true;
                      try{const l=document.getElementById('lernBtn');l&&l.click();lz=!!document.querySelector('#lern:not([hidden])')||typeof lzOpen==='undefined'||lzOpen;lzClose&&lzClose()}catch(e){lz=false}
                      try{lzOpenLists();lzClose()}catch(e){lz=false}return {n,lz}}""")
                    if r["n"] < 100 or not r["lz"] or errs:
                        schlecht.append(f"{k}={w[:10]}: {r} {errs[:1]}")
            ok(not schlecht, f"{name}: startet mit jedem kaputten Eintrag ({len(KEYS)} Einträge × {len(WERTE)} Werte) " + "\n   ".join(schlecht[:25]))
            ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
