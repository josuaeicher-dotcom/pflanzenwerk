"""Rechner für die Gärtnerei: Ergebnisse gleich wie die Beispiele in Josuas Lerndokus, Rechenweg, Aufgaben zum Üben. Beide Seiten.
Aufruf: python3 werkzeug/test/t_rechner.py"""
import re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9381, claude=False)
AXE = pfade.axe()
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r): return r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()
# Art, Eingaben, Ergebnis, etwas aus dem Rechenweg (Beispiele aus den Lerndokus, sonst von Hand gerechnet)
FALL = [("flaeche", {"l": "4", "b": "1", "a": "20", "r": "20"}, "100 Pflanzen", "(100 : 20) × (100 : 20) = 25"),
        ("flaeche", {"l": "4,5", "b": "2", "a": "30", "r": "30"}, "100 Pflanzen", "4,5 m × 2 m = 9 m²"),
        ("flaeche", {"l": "3", "b": "1", "a": "35", "r": "35"}, "25 Pflanzen", "aufgerundet"),
        ("ruecken", {"n": "1000", "a": "25", "r": "25"}, "62,5 m²", "= 16"), ("ruecken", {"n": "1000", "a": "13", "r": "13"}, "16,9 m²", "= 59,17"),
        ("bruehe", {"l": "10", "p": "0,25"}, "25 ml", "10 × 0,25 × 10 = 25"), ("bruehe", {"l": "15", "p": "0.05"}, "7,5 ml", "15 × 0,05 × 10 = 7,5"),
        ("duenger", {"p": "0,1", "d": "1", "l": "100"}, "10 kg", "100-mal"), ("duenger", {"p": "0,15", "d": "2", "l": "50"}, "3,75 kg", "50-mal"),
        ("saat", {"n": "500", "k": "85", "a": "10", "t": "1"}, "654 Samen", "0,654 g"),
        ("erde", {"n": "600", "l": "1,2", "s": "70"}, "11 Säcke", "720 Liter"), ("erde", {"n": "1'000", "l": "0,7", "s": "70"}, "10 Säcke", "700 Liter"),
        ("volumen", {"l": "12", "b": "1,2", "d": "5"}, "0,72 m³", "0,05 m")]
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for br in (390, 1280):
        w = f"{name} {br}:"; js = []
        ctx = b.new_context(service_workers="block", viewport={"width": br, "height": 844}); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: js.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700)
        pg.click("#mMehr>summary"); pg.click("#reBtn"); pg.wait_for_selector("#shBox[open] #reE"); schlecht = []
        for k, v, e, weg in FALL:
            pg.select_option("#reArt", k)
            for f, x in v.items(): pg.fill(f"#re-{f}", x)
            t = pg.inner_text("#reE"); g = pg.inner_text("#reW")
            if e != t.strip() or weg not in g: schlecht.append([k, v, t, g])
        ok(not schlecht, f"{w} {len(FALL)} Rechnungen stimmen mit Rechenweg {schlecht[:2]}")
        for x in ("", "0", "-3", "abc", "1e9"):
            pg.fill("#re-l", x); t = pg.inner_text("#reE")
            if t.strip() != "–" or "NaN" in pg.inner_text("#shBox") or "Infinity" in pg.inner_text("#shBox"): ok(False, f"{w} Eingabe «{x}»: {t}"); break
        else: ok(True, f"{w} leere und unmögliche Eingaben: kein falsches Ergebnis")
        pg.select_option("#reArt", "saat"); pg.fill("#re-k", "120"); ok(pg.inner_text("#reE").strip() == "–" and "100" in pg.inner_text("#reW"), f"{w} Keimfähigkeit über 100 %: sagt es"); pg.fill("#re-k", "80")
        r = pg.evaluate(AXE + ";axe.run('#shBox',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes[0].html.slice(0,120)))"); ok(not r, f"{w} Barrierefreiheit {r[:3]}")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('shBox').scrollWidth<=$('shBox').clientWidth+1"), f"{w} nichts ragt hinaus")
        pg.click("#reZu"); pg.evaluate("reOpen()"); ok(pg.input_value("#reArt") == "saat" and pg.input_value("#re-k") == "80", f"{w} merkt sich Art und Zahlen")
        # Aufgaben: jede Art viele Male, das Ergebnis ist immer eine vernünftige Zahl und gleich wie im Rechner
        r = pg.evaluate("""()=>{const F=[];for(const A of RE)for(let i=0;i<150;i++){const q=reAufgabe(A.k),e=A.r(q.v);if(!e||!(e.wert>0)||!isFinite(e.wert)||!q.text.endsWith('?')||/undefined|NaN/.test(q.text+e.weg.join())||e.wert>20000)F.push([A.k,q.text,e&&e.wert])}return F}"""); ok(not r, f"{w} {7 * 150} Zufallsaufgaben sind lösbar {r[:2]}")
        pg.select_option("#reArt", "bruehe"); pg.click("#reUeben"); pg.wait_for_selector("#reIn"); q = pg.inner_text("#reF"); L, P = re.search(r"([\d,']+) Liter", q).group(1), re.search(r"([\d,]+) %", q).group(1); z = lambda s: float(s.replace("'", "").replace(",", ".")); soll = z(L) * z(P) * 10
        pg.fill("#reIn", str(round(soll * 3))); pg.click("#rePruef"); ok("Noch nicht" in pg.inner_text("#reM") and pg.locator("#reLoes").is_hidden(), f"{w} falsch gerechnet: noch ein Versuch ohne Lösung ({q[:60]}…)")
        pg.fill("#reIn", f"{soll:g}".replace(".", ",")); pg.keyboard.press("Enter"); ok("Richtig" in pg.inner_text("#reM") and pg.locator("#reLoes").is_visible() and "×" in pg.inner_text("#reLoes"), f"{w} richtig: mit Rechenweg")
        alt = pg.inner_text("#reF"); pg.click("#reNaechste"); pg.wait_for_timeout(60); ok(pg.inner_text("#reF") != alt and pg.input_value("#reIn") == "" and pg.locator("#reLoes").is_hidden(), f"{w} nächste Aufgabe"); pg.click("#reZeig"); ok(pg.locator("#reLoes").is_visible(), f"{w} «Rechenweg zeigen»")
        ok("1 von 2" in pg.inner_text("#reStand"), f"{w} zählt: {pg.inner_text('#reStand')}"); pg.click("#reZurueck"); ok(pg.locator("#reE").is_visible(), f"{w} zurück zum Rechner")
        ok(not js, f"{w} keine JS-Fehler {js[:2]}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
