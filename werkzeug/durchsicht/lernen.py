import sys, json
sys.path.insert(0, '/home/claude/pflanzenwerk/werkzeug/test')
import pfade
from playwright.sync_api import sync_playwright
WER = sys.argv[1] if len(sys.argv) > 1 else "Josua"
procs, PAGES = pfade.seiten(8891, claude=False)
log = []
def shot(pg, n): pg.screenshot(path=f"/tmp/audit/shots/fl-{WER}-{n}.png")
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg = ctx.new_page(); fe = []
    pg.on("pageerror", lambda e: fe.append(str(e)[:200]))
    pg.on("console", lambda m: m.type == "error" and "Failed to load" not in m.text and fe.append(m.text[:200]))
    pg.goto(PAGES[WER]); pg.wait_for_timeout(1000)
    # Lernen: Latein -> Deutsch, Schreiben
    pg.click("#lernBtn"); pg.wait_for_timeout(500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#lzCard button')].find(x=>/Los geht/.test(x.textContent));b.click()}"); pg.wait_for_timeout(800)
    shot(pg, "01-frage")
    q = pg.evaluate("()=>document.querySelector('#lzCard').innerText.slice(0,300)")
    log.append(("frage", q))
    inp = pg.query_selector("#lzCard input[type=text]")
    if inp:
        inp.fill("Falsche Antwort"); pg.keyboard.press("Enter"); pg.wait_for_timeout(700); shot(pg, "02-falsch")
        log.append(("falsch", pg.evaluate("()=>document.querySelector('#lzCard').innerText.slice(0,400)")))
        # weiter
        pg.evaluate("()=>{const b=[...document.querySelectorAll('#lzCard button')].find(x=>/Weiter|Nächste/.test(x.textContent));b&&b.click()}"); pg.wait_for_timeout(700)
        # richtige Antwort: aus der Frage den lateinischen Namen holen und die Daten
        ans = pg.evaluate("""()=>{const t=document.querySelector('#lzCard .qq, #lzCard .qname, #lzCard h3, #lzCard .lz-q');const la=(document.querySelector('#lzCard i')||{}).textContent||'';
           const p=ALL.find(x=>la&&la.includes(x.la));return p?p.de:''}""")
        log.append(("antwort", ans))
        inp = pg.query_selector("#lzCard input[type=text]")
        if inp and ans:
            inp.fill(ans); pg.keyboard.press("Enter"); pg.wait_for_timeout(700); shot(pg, "03-richtig")
            log.append(("richtig", pg.evaluate("()=>document.querySelector('#lzCard').innerText.slice(0,300)")))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    s = pg.evaluate("()=>!document.getElementById('lern').hidden")
    if s: pg.evaluate("()=>{const b=[...document.querySelectorAll('#lern button')].find(x=>/Beenden|Schliessen/.test(x.textContent));b&&b.click()}"); pg.wait_for_timeout(500)
    shot(pg, "04-nach-lernen")
    # Lerntest kurz: 5 Pflanzen
    pg.click("#quizBtn"); pg.wait_for_timeout(500); shot(pg, "05-test-start")
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#qzCard button')].find(x=>/Test starten/.test(x.textContent));b.click()}"); pg.wait_for_timeout(800)
    shot(pg, "06-test-frage")
    log.append(("testfrage", pg.evaluate("()=>document.querySelector('#qzCard').innerText.slice(0,500)")))
    # alle Fragen leer abgeben bis zur Auswertung
    for i in range(40):
        done = pg.evaluate("()=>/Note|Auswertung|Punkte/.test(document.querySelector('#qzCard').innerText)&&!document.querySelector('#qzCard input[type=text]')")
        if done: break
        pg.evaluate("()=>{const b=[...document.querySelectorAll('#qzCard button')].find(x=>/Weiter|Auswerten|Abgeben|Nächste|Fertig/.test(x.textContent)&&!x.disabled);b&&b.click()}"); pg.wait_for_timeout(250)
    pg.wait_for_timeout(600); shot(pg, "07-test-ende")
    log.append(("testende", pg.evaluate("()=>document.querySelector('#qzCard').innerText.slice(0,500)")))
    log.append(("fehler", fe))
    ctx.close(); b.close()
for pr in procs: pr.terminate()
for l in log: print(l)
