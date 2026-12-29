"""Test: Familien-Liste übersichtlich (Buchstaben, Anzahl als Zahl, Pflanzen als Liste, Sortieren, nur eine offen), alle 4 Seiten.
Aufruf nach dem Bauen: python3 werkzeug/test/t_familien.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import JOSUA, NURIA, CLAUDE_J
import subprocess, time
from playwright.sync_api import sync_playwright
SRV = [(str(JOSUA), 8821), (str(NURIA), 8822), (str(CLAUDE_J.parent), 8823)]
PAGES = {"Josua": "http://127.0.0.1:8821/index.html", "Nuria": "http://127.0.0.1:8822/index.html", "Josua-Claude": "http://127.0.0.1:8823/"+CLAUDE_J.name+"", "Nuria-Claude": "http://127.0.0.1:8822/werkzeug/claude_index.html"}
if not CLAUDE_J.exists(): PAGES.pop("Josua-Claude"); SRV.pop()   # die Claude-Version liegt nicht im Repo
if not (NURIA / "werkzeug/claude_index.html").exists(): PAGES.pop("Nuria-Claude")
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        pg = b.new_page(viewport={"width": 390, "height": 860}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.fulfill(status=404, body=""))
        pg.goto(url); pg.wait_for_timeout(900); pg.evaluate("famOpen()"); pg.wait_for_timeout(300)
        n_buch = pg.locator("#famL .fbuch").count()
        ok(n_buch >= 5, f"{name}: Buchstaben als Zwischentitel ({n_buch})")
        ok(pg.locator("#famL details").first.locator(".fz").count() == 1, f"{name}: Anzahl Pflanzen als Zahl im Kopf")
        first = pg.locator("#famL details").first; first.locator("summary").click(); pg.wait_for_timeout(150)
        n_li = first.locator("ul.fp li").count(); fz = int(first.locator(".fz").inner_text())
        ok(n_li == fz and n_li > 0, f"{name}: Pflanzen als Liste ({n_li})")
        second = pg.locator("#famL details").nth(1); second.locator("summary").click(); pg.wait_for_timeout(150)
        ok(pg.locator("#famL details[open]").count() == 1, f"{name}: nur eine Familie offen")
        pg.locator("[data-fsort='n']").click(); pg.wait_for_timeout(150)
        zs = [int(x) for x in pg.locator("#famL details .fz").all_inner_texts()]
        ok(zs == sorted(zs, reverse=True) and pg.locator("#famL .fbuch").count() == 0, f"{name}: sortieren nach meisten Pflanzen")
        pg.locator("[data-fsort='az']").click(); pg.fill("#famQ", "Rosaceae"); pg.wait_for_timeout(150)
        vis = pg.evaluate("()=>[...document.querySelectorAll('#famL .fgr')].filter(x=>!x.hidden).length")
        ok(vis == 1, f"{name}: Suche blendet leere Buchstaben aus ({vis})")
        ok(not errs, f"{name}: keine JS-Fehler {errs[:2]}")
        pg.close()
    b.close()
finally:
  for pr in procs: pr.kill()
print("ALLE OK" if not fails else f"FEHLER {fails}")
