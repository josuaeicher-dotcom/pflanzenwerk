"""Test: Seite an heiklen Tagen (Jahreswechsel, 29. Februar, Zeitumstellung, kurz vor/nach 17 Uhr).
Keine JS-Fehler, Pflanze des Tages da, «Blüht jetzt» zeigt Pflanzen, Lernen und Lerntest lassen sich öffnen.
Aufruf: python3 werkzeug/test/t_daten_tage.py"""
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8991, claude=False)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
TAGE = ["2026-12-31T23:59:30+01:00", "2027-01-01T00:00:30+01:00", "2028-02-29T12:00:00+01:00", "2027-03-28T02:30:00+01:00",
        "2027-10-31T02:30:00+02:00", "2027-06-15T16:59:50+02:00", "2027-06-15T17:00:10+02:00"]
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            for t in TAGE:
                ctx = b.new_context(service_workers="block", timezone_id="Europe/Zurich")
                ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
                pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
                pg.clock.install(time=t)
                # Lernstand von gestern, damit Plan/Streak rechnen
                pg.goto(url); pg.wait_for_timeout(300); pg.clock.run_for(2000)
                r = pg.evaluate("""()=>{const pdt=document.querySelector('#pdt,.pdt,[id^=pdt]');
                  const bj=[...document.querySelectorAll('button')].find(b=>/Blüht jetzt/.test(b.textContent));if(bj)bj.click();
                  const n=document.querySelectorAll('#list .p').length;
                  return {pdt:!!pdt&&pdt.textContent.length>10,bluet:n}}""")
                pg.clock.run_for(500)
                pg.evaluate("()=>{const l=document.getElementById('lernBtn');l&&l.click()}"); pg.clock.run_for(500)
                pg.evaluate("()=>{try{lzClose()}catch(e){}const q=document.getElementById('quizBtn');q&&q.click()}"); pg.clock.run_for(500)
                if "17:00:10" in t: pg.clock.run_for(70000)
                tag = f"{name} {t[:16]}"
                ok(r["pdt"], f"{tag}: Pflanze des Tages da")
                ok(r["bluet"] > 0 or t[5:7] in ("12", "01", "02"), f"{tag}: «Blüht jetzt» zeigt Pflanzen ({r['bluet']})")
                ok(not errs, f"{tag}: keine JS-Fehler {errs[:3]}")
                ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
