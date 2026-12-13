"""Klick-alles-Test: öffnet jede Seite (Handy 390 und Laptop 1280), drückt jeden sichtbaren Knopf und meldet
JS-Fehler, Konsolenfehler, fehlende eigene Dateien und Inhalt, der seitlich aus dem Bildschirm ragt.
Gefährliche Knöpfe (löschen, abmelden, drucken, teilen) werden ausgelassen. Aufruf: python3 werkzeug/test/t_klickalles.py [Name]"""
import sys, json, re
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(8901)
NUR = sys.argv[1:]
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

# Sichtbare Knöpfe mit einem stabilen Namen sammeln (id, data-Attribut oder Text)
SAMMELN = r"""() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]') && r.bottom > 0 && r.top < innerHeight * 3 };
  const gefahr = /lösch|loesch|entfern|abmeld|ausloggen|zurücksetzen|alles weg|drucken|teilen|herunterladen|download|export|konto löschen|leeren|delete|reset/i;
  const out = [];
  document.querySelectorAll('button, [role=button], a[href^="#"], summary, [data-lz], [data-k]').forEach((e, i) => {
    if (!vis(e) || e.disabled) return;
    const t = (e.getAttribute('aria-label') || e.title || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (gefahr.test(t) || gefahr.test(e.id || '') || e.id === 'kontoBtn' || e.closest('#kontoMenu')) return;
    const sel = e.id ? '#' + CSS.escape(e.id) : null;
    out.push({ i, sel, t });
  });
  return out;
}"""
KLICK = r"""(n) => { const all = [...document.querySelectorAll('button, [role=button], a[href^="#"], summary, [data-lz], [data-k]')]; const e = all[n]; if (!e) return false; e.click(); return true }"""
ZU = r"""() => { try { if (typeof closeSheets === 'function') closeSheets() } catch (e) {}
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  try { if (typeof lzOpen !== 'undefined' && lzOpen && typeof lzClose === 'function') lzClose() } catch (e) {}
  try { if (typeof qzOpen !== 'undefined' && qzOpen && typeof qzClose === 'function') qzClose() } catch (e) {} }"""
BREIT = r"""() => { const w = document.documentElement.clientWidth; const bad = [];
  document.querySelectorAll('body *').forEach(e => { if (e.closest('[hidden]') || e.closest('.hscroll,[data-scroll],pre,table,svg')) return;
    const r = e.getBoundingClientRect(); if (r.width && r.right > w + 4 && getComputedStyle(e).position !== 'fixed') {
      let p = e.parentElement, clip = false; while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { clip = true; break } p = p.parentElement }
      if (!clip) bad.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) + ' ' + Math.round(r.right) + '>' + w) } });
  return { scroll: document.documentElement.scrollWidth > w + 2, bad: bad.slice(0, 5) } }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            if NUR and name not in NUR: continue
            for W, H in ((390, 844), (1280, 860)):
                ctx = b.new_context(viewport={"width": W, "height": H}, service_workers="block")
                errs, cons, fehlt = [], [], []
                def route(r):
                    u = r.request.url
                    if u.startswith("http://127.0.0.1") and "/api/fotos-liste" in u: return r.fulfill(status=200, content_type="application/json", body='{"fehlt":true}')
                    if u.startswith("http://127.0.0.1"): return r.continue_()
                    return r.abort()
                ctx.route("**/*", route)
                pg = ctx.new_page()
                pg.add_init_script("window.print=()=>{};window.alert=()=>{};window.confirm=()=>false;window.prompt=()=>null;window.open=()=>null;")
                pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
                pg.on("console", lambda m: m.type == "error" and not re.search(r"net::ERR_FAILED|Failed to load resource|ERR_BLOCKED|firebase|gstatic|googleapis", m.text) and cons.append(m.text[:160]))
                pg.on("response", lambda r: r.url.startswith("http://127.0.0.1") and r.status >= 400 and fehlt.append(str(r.status) + " " + r.url.split("/", 3)[-1]))
                pg.goto(url); pg.wait_for_timeout(1500)
                tag = f"{name} {W}"
                br = pg.evaluate(BREIT)
                ok(not br["scroll"], f"{tag}: Startseite ohne seitliches Scrollen {br['bad']}")
                gesehen, geklickt, breitfehler = set(), 0, []
                start = pg.evaluate(SAMMELN)
                # Jede Startseiten-Taste einzeln: klicken, dann alle neuen Knöpfe darin einmal klicken
                for k in start:
                    schluessel = k["sel"] or k["t"]
                    if schluessel in gesehen: continue
                    gesehen.add(schluessel)
                    try:
                        pg.evaluate(ZU); pg.wait_for_timeout(80)
                        jetzt = pg.evaluate(SAMMELN); ziel = next((x for x in jetzt if (x["sel"] or x["t"]) == schluessel), None)
                        if not ziel: continue
                        vorher = {(x["sel"] or x["t"]) for x in jetzt}
                        pg.evaluate(KLICK, ziel["i"]); geklickt += 1; pg.wait_for_timeout(250)
                        b2 = pg.evaluate(BREIT)
                        if b2["scroll"]: breitfehler.append(k["t"] + " " + str(b2["bad"][:2]))
                        innen = [x for x in pg.evaluate(SAMMELN) if (x["sel"] or x["t"]) not in vorher][:25]
                        for x in innen:
                            s2 = (x["sel"] or x["t"])
                            if s2 in gesehen: continue
                            gesehen.add(s2)
                            neu = next((y for y in pg.evaluate(SAMMELN) if (y["sel"] or y["t"]) == s2), None)
                            if not neu: continue
                            pg.evaluate(KLICK, neu["i"]); geklickt += 1; pg.wait_for_timeout(200)
                            b3 = pg.evaluate(BREIT)
                            if b3["scroll"]: breitfehler.append(k["t"] + " › " + x["t"] + " " + str(b3["bad"][:2]))
                    except Exception as e:
                        errs.append("Klick " + k["t"] + ": " + str(e)[:100])
                print(f"   {tag}: {geklickt} Knöpfe gedrückt", flush=True)
                ok(not errs, f"{tag}: keine JS-Fehler {errs[:4]}")
                ok(not cons, f"{tag}: keine Konsolenfehler {cons[:4]}")
                ok(not fehlt, f"{tag}: keine fehlenden Dateien {sorted(set(fehlt))[:6]}")
                ok(not breitfehler, f"{tag}: nichts ragt seitlich heraus {breitfehler[:5]}")
                ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
