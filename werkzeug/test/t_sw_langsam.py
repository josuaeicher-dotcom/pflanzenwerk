"""Test Offline-Speicher bei langsamem Netz: braucht die Seite länger als 2 s, startet die gespeicherte Version.
Aufruf: python3 werkzeug/test/t_sw_langsam.py"""
import os, sys, time, threading, http.server, functools
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m)
    if not c: fails.append(m)
WURZEL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REPOS = [("Josua", WURZEL), ("Nuria", os.path.join(os.path.dirname(WURZEL), "https-nuria-willi-pflanzenwerk"))]
LANGSAM = {"s": 0}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html") and LANGSAM["s"]: time.sleep(LANGSAM["s"])
        super().do_GET()
for i, (name, ordner) in enumerate(REPOS):
    if not os.path.isdir(ordner): continue
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8791 + i), functools.partial(H, directory=ordner))
    srv.handle_error = lambda *a: None  # abgebrochene Verbindungen beim Neuladen sind normal
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{8791 + i}/index.html"
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); ctx = b.new_context()
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); LANGSAM["s"] = 0
            pg.goto(url); pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_timeout(1500)
            ok(pg.evaluate("()=>!!navigator.serviceWorker.controller"), f"{name}: Offline-Speicher steuert die Seite")
            LANGSAM["s"] = 6
            t0 = time.time(); pg.reload(wait_until="domcontentloaded")
            pg.wait_for_function("document.querySelectorAll('#list .p').length>100", timeout=10000); dt = time.time() - t0
            ok(dt < 4, f"{name}: langsames Netz (6 s): Seite nach {dt:.1f} s da (gespeicherte Version)")
            LANGSAM["s"] = 0
            t0 = time.time(); pg.reload(); pg.wait_for_function("document.querySelectorAll('#list .p').length>100"); dt = time.time() - t0
            ok(dt < 3, f"{name}: gutes Netz: Seite nach {dt:.1f} s da")
            b.close()
    finally:
        srv.shutdown()
print("%d FEHLER" % len(fails) if fails else "ALLE OK"); sys.exit(1 if fails else 0)
