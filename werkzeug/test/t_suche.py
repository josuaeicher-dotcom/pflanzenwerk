"""Test der Suche: so wie man tippt. Bindestriche, Leerzeichen und Anführungszeichen sind egal, Sonderzeichen stürzen nicht ab.
Aufruf: python3 werkzeug/test/t_suche.py"""
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(9031, claude=False)
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
# Suchwort -> Teil des Namens, der gefunden werden muss
FAELLE = [("Herbstanemone", "Herbst-Anemone"), ("herbst anemone", "Herbst-Anemone"), ("Herbst-Anemone", "Herbst-Anemone"),
          ("herbstfreude", "Herbstfreude"), ("'Herbstfreude'", "Herbstfreude"), ("Sedum ‹Herbstfreude›".replace("‹", "'").replace("›", "'"), "Herbstfreude"),
          ("HERBST-anemone", "Herbst-Anemone")]
NUR_J = [("Haengebirke", None), ("Hängebirke", "Hänge-Birke"), ("Rotbuche", "Rot-Buche"), ("neuguinea", "Neu-Guinea")]
NUR_N = [("Schnittlauch", "Schnitt-Lauch"), ("Pfefferminze", "Pfeffer-Minze"), ("goldsturm", "Goldsturm")]
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            ctx = b.new_context(service_workers="block"); ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
            pg.goto(url); pg.wait_for_timeout(1200)
            for q, soll in FAELLE + (NUR_J if name == "Josua" else NUR_N):
                if q == "Haengebirke": continue
                pg.fill("#q", q); pg.wait_for_timeout(200)
                t = pg.evaluate("()=>[...document.querySelectorAll('#list .p')].map(x=>x.textContent).join('|')")
                if "Sedum" in q and name == "Josua": continue
                ok(soll in t, f"{name}: «{q}» findet «{soll}»")
            for q in ["(", "[", "\\", "*", "a|b", "<b>x</b>", "🌸", "x" * 300]:
                pg.fill("#q", q); pg.wait_for_timeout(120)
            pg.fill("#q", "zzzqqq"); pg.wait_for_timeout(200)
            ok(pg.evaluate("()=>document.querySelectorAll('#list .p').length") == 0, f"{name}: Unsinn findet nichts")
            ok(not errs, f"{name}: keine JS-Fehler {errs[:2]}")
            ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
