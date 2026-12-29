"""Test: Pflanzenwerk (Lerndokus, Pflanzen zuordnen, Hochladen, OneDrive, Drucken) auf Josuas und Nurias öffentlicher Seite.
Aufruf nach dem Bauen: python3 werkzeug/test/t_pflanzenwerk.py"""
import pfade
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import JOSUA, NURIA, CLAUDE_J
import base64, io, json, os, subprocess, tempfile, time
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from playwright.sync_api import sync_playwright

SRV = [(str(JOSUA), 8831), (str(NURIA), 8832)]
PAGES = {"Josua": "http://127.0.0.1:8831/index.html", "Nuria": "http://127.0.0.1:8832/index.html"}
procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in SRV]
time.sleep(1.2); fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1

# Test-Word-Datei mit Skript-Text und gefährlichem Link
tmp = tempfile.mkdtemp()
d = docx.Document()
d.add_paragraph("Deckblatt")
d.add_heading("1. Einleitung", 1)
d.add_paragraph('<script>window.HACK=1</script><img src=x onerror="window.HACK=2"> Wir topfen Pelargonium zonale.')
p = d.add_paragraph()
link = OxmlElement("w:hyperlink"); link.set(qn("r:id"), d.part.relate_to("javascript:window.HACK=3", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True))
r = OxmlElement("w:r"); t = OxmlElement("w:t"); t.text = "Böser Link"; r.append(t); link.append(r); p._p.append(link)
d.add_heading("2. Arbeit", 1)
d.add_paragraph("Zweiter Teil mit genug Text für die Vorschau.")
TEST_DOCX = os.path.join(tmp, "Meine_Lerndoku.docx"); d.save(TEST_DOCX)
from PIL import Image as _I
BILD = os.path.join(tmp, "foto.png"); _I.new("RGB", (400, 300), (40, 160, 90)).save(BILD)
BIG = os.path.join(tmp, "gross.docx"); open(BIG, "wb").write(b"0" * (21 * 1024 * 1024))

# OneDrive nachgebaut: Gast-Schlüssel («Badger»), Freigabe-API und Download, wie es die OneDrive-Webseite ohne Anmeldung macht
LINK = "https://1drv.ms/w/c/abc123/EXyzTOKEN?e=Qw1"
dl = docx.Document(); dl.add_paragraph("Deckblatt"); dl.add_heading("1. Live-Stand aus Word", 1)
dl.add_paragraph('<script>window.HACK=4</script> Neu geschrieben in Word.')
LIVE_DOCX = os.path.join(tmp, "Live.docx"); dl.save(LIVE_DOCX); LIVE_BYTES = open(LIVE_DOCX, "rb").read()
def b64u(s): return "u!" + base64.urlsafe_b64encode(s.encode()).decode().rstrip("=")
MS = {"stand": "2026-12-14T12:30:00Z", "bytes": None, "tok": 0, "fehl401": 0, "n401": 0, "dl": 0, "name": "Topfen.docx", "roles": ["write"], "da": True}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, prefer, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
dl2 = docx.Document(); dl2.add_heading("1. Zweiter Stand aus Word", 1); dl2.add_paragraph("Nachträglich im Word geändert.")
LIVE2 = os.path.join(tmp, "Live2.docx"); dl2.save(LIVE2); LIVE2_BYTES = open(LIVE2, "rb").read(); MS["bytes"] = LIVE_BYTES
def ms_route(route):
    req = route.request; u = req.url; js = {**CORS, "content-type": "application/json"}
    if req.method == "OPTIONS": return route.fulfill(status=204, headers=CORS, body="")
    if u.startswith("https://api-badgerp.svc.ms/v1.0/token"):
        MS["tok"] += 1
        return route.fulfill(status=200, headers=js, body=json.dumps({"authScheme": "Badger", "token": "T%d" % MS["tok"], "expiryTimeUtc": "2099-01-01T00:00:00Z"}))
    if "/shares/" in u:
        if MS["fehl401"] and req.headers.get("authorization") == "Badger T1": MS["n401"] += 1; return route.fulfill(status=401, headers=js, body="{}")
        if not req.headers.get("authorization", "").startswith("Badger T") or not MS["da"] or b64u(LINK) not in u:
            return route.fulfill(status=404, headers=js, body=json.dumps({"error": {"code": "itemNotFound"}}))
        if u.split("?")[0].endswith("/permission"): return route.fulfill(status=200, headers=js, body=json.dumps({"roles": MS["roles"]}))
        return route.fulfill(status=200, headers=js, body=json.dumps({"name": MS["name"], "size": len(MS["bytes"]), "lastModifiedDateTime": MS["stand"], "file": {}, "@content.downloadUrl": "https://my.microsoftpersonalcontent.com/download/x?t=1"}))
    if u.startswith("https://my.microsoftpersonalcontent.com/download/"):
        MS["dl"] += 1; return route.fulfill(status=200, headers={**CORS, "content-type": "application/octet-stream"}, body=MS["bytes"])
    route.fulfill(status=404, body="")

def api(route):
    body = json.loads(route.request.post_data or "{}")
    ids = [k["id"] for k in body.get("kand", [])][:3]
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"ids": ids[:2], "imText": ids[2:], "gruende": {ids[0]: "Kübelpflanze, nicht winterhart"}, "zwei": True}))

def api_titel(route):
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"szenen": ["hecke", "baum"]}))

def neue_seite(ctx, url, vorher=None):
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: errs.append("console: " + m.text[:200]) if m.type == "error" and "404" not in m.text and "Failed to load resource" not in m.text else None)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.fulfill(status=404, body=""))
    pg.route("**/api/pw-vorschlag", api)  # zuletzt angemeldet = zuerst geprüft
    pg.route("**/api/pw-titel", api_titel)
    for h in ("https://api-badgerp.svc.ms/**", "https://my.microsoftpersonalcontent.com/**", "https://api.onedrive.com/**"): pg.route(h, ms_route)
    if vorher:
        pg.add_init_script(vorher)
    pg.goto(url); pg.wait_for_timeout(900)
    return pg, errs

try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        josua = name == "Josua"
        ctx = b.new_context(viewport={"width": 390, "height": 860})
        # gelöschte Pflanze im Werk soll nicht stören
        pg, errs = neue_seite(ctx, url, "if(!localStorage.getItem('pk:pw'))localStorage.setItem('pk:pw', JSON.stringify({p:{topfen:['gibtsnicht']},d:{ruecken:{od:'javascript:window.HACK=9'},'../x':{own:1,name:'Kaputt'}}}))" if josua else None)
        ok(pg.locator("#pwBtn").count() == 1, f"{name}: Knopf «Pflanzenwerk» da")
        pg.click("#pwBtn"); pg.wait_for_timeout(800)
        n = pg.locator("#pwBox .pw-k").count()
        ok(n == (13 if josua else 0), f"{name}: {n} Lerndokus in der Übersicht")
        ok(pg.locator("#pwNeu").count() == 1, f"{name}: «Lerndoku hinzufügen» da")
        if josua:
            ok("Säen und Keimarten" in pg.locator("#pwBox").inner_text(), "Josua: Namen mit Umlauten")
            ok(pg.locator(".pw-k[data-pw='topfen'] .pw-n").inner_text().startswith("0 "), "Josua: gelöschte Pflanze zählt nicht")
            ok(pg.locator("#pwBox .pw-k").count() == 13, "Josua: kaputte eigene Lerndoku (falsche id) wird übersprungen")
            box = pg.locator("#pwBox").bounding_box(); pg.mouse.click(box["x"] + 6, box["y"] + 6); pg.wait_for_timeout(200)
            ok(pg.locator("#pwBox[open]").count() == 1, "Josua: Klick auf den Rand schliesst das Fenster nicht")
            pg.click(".pw-k[data-pw='ruecken']"); pg.wait_for_timeout(800)
            ok(pg.locator("#pwLive").count() == 0 and pg.locator("[data-pw-ansicht]").count() == 0 and pg.evaluate("!window.HACK"), "Josua: ungültiger gespeicherter OneDrive-Link wird nicht geladen")
            pg.click("#pwZurueck"); pg.wait_for_timeout(500)
            pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(800)
            ok("1. Einleitung" in pg.locator("#pwInhalt").inner_text(), "Josua: Topfen zeigt «1. Einleitung»")
            ok(pg.locator("#pwInhalt img").count() >= 3, "Josua: Bilder in der Lerndoku")
            hmax = pg.evaluate("Math.max(...[...document.querySelectorAll('#pwInhalt img')].map(i=>i.getBoundingClientRect().height))")
            ok(hmax <= 460, f"Josua: kein Bild höher als 460 px ({hmax:.0f})")
            ok(pg.locator("#pwWord").count() == 1 and pg.locator("#pwBox a[href$='topfen.pdf']").count() == 1, "Josua: Word und PDF zum Herunterladen")
            # Lerndoku der Seite löschen (kein Ausblenden mehr)
            pg.click("#pwZurueck"); pg.wait_for_timeout(400); pg.click(".pw-k[data-pw='ruecken']"); pg.wait_for_timeout(700)
            ok(pg.locator("#pwAusblenden").count() == 0 and pg.locator("#pwWeg").count() == 1, "Josua: auch Lerndokus der Seite haben «Lerndoku löschen», kein Ausblenden")
            pfade.mehr(pg, "#pwWeg"); pg.wait_for_timeout(200)
            ok("Wirklich" in pg.locator("#pwWeg").inner_text() and pg.locator("#pwTitel").count() == 1, "Josua: Löschen fragt zuerst nach")
            pfade.mehr(pg, "#pwWeg"); pg.wait_for_timeout(600)
            ok(pg.locator(".pw-k[data-pw='ruecken']").count() == 0 and pg.locator("#pwBox .pw-k").count() == 12 and pg.locator("#pwWegZeigen").count() == 0, "Josua: Lerndoku der Seite gelöscht, kein «Wieder einblenden»")
            pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(800)
            # Titel und Titelbild ändern: keine Vorschläge, nur eigenes Bild hochladen
            pg.click("#pwKopfBearb"); pg.wait_for_timeout(400)
            ok(pg.locator("#pwBildwahl, [data-pw-titel], [data-pw-grund], #pwTitelKi, #pwAlleMotive").count() == 0 and pg.locator("#pwKopfFoto").count() == 1, "Josua: keine Titelbild-Vorschläge, nur «Bild hochladen»")
            png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVQI12P8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==")
            pg.set_input_files("#pwKopfFoto", files=[{"name": "foto.png", "mimeType": "image/png", "buffer": png}]); pg.wait_for_timeout(500)
            ok((pg.locator("#pwKopfVor").get_attribute("src") or "").startswith("data:image/jpeg"), "Josua: Vorschau des hochgeladenen Bildes")
            pg.set_input_files("#pwKopfFoto", files=[{"name": "x.txt", "mimeType": "text/plain", "buffer": b"hallo"}]); pg.wait_for_timeout(300)
            ok("Bild" in pg.locator("#pwKopfMsg").inner_text(), "Josua: falsche Datei wird abgelehnt")
            pg.set_input_files("#pwKopfFoto", files=[{"name": "foto.png", "mimeType": "image/png", "buffer": png}]); pg.wait_for_timeout(500)
            pg.fill("#pwNameNeu", "Topfen und Umtopfen")
            pg.click("#pwKopfOk"); pg.wait_for_timeout(800)
            dd = json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["d"]["topfen"]
            ok(pg.locator("#pwTitel").inner_text() == "Topfen und Umtopfen" and dd.get("foto") and "bild" not in dd and len(json.dumps(dd)) < 300, "Josua: Titel und eigenes Bild gespeichert (Bild nicht im Sync-Speicher)")
            ok((pg.locator(".pw-kb").get_attribute("src") or "").startswith("data:image/jpeg"), "Josua: eigenes Titelbild oben in der Lerndoku")
            pg.click("#pwZurueck"); pg.wait_for_timeout(700)
            ok("Topfen und Umtopfen" in pg.locator(".pw-k[data-pw='topfen']").inner_text() and (pg.locator(".pw-k[data-pw='topfen'] img").get_attribute("src") or "").startswith("data:image/jpeg"), "Josua: Übersicht zeigt neuen Titel und eigenes Bild")
            pg.reload(); pg.wait_for_timeout(600); pg.click("#pwBtn"); pg.wait_for_timeout(900)
            ok((pg.locator(".pw-k[data-pw='topfen'] img").get_attribute("src") or "").startswith("data:image/jpeg"), "Josua: eigenes Bild nach Neuladen noch da")
            pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(800)
            pg.click("#pwKopfBearb"); pg.wait_for_timeout(300)
            ok(pg.locator("#pwKopfWeg").count() == 1, "Josua: eigenes Bild kann entfernt werden")
            pg.click("#pwKopfAb"); pg.wait_for_timeout(200)
            la = pg.evaluate("ALL.find(x=>!x.deleted).la"); pid = pg.evaluate("ALL.find(x=>!x.deleted).id")
            pg.click("#pwWahlKnopf"); pg.wait_for_timeout(200)
            n_liste = pg.locator("#pwWahlListe .pw-wz").count()
            ok(n_liste == pg.evaluate("ALL.filter(p=>!p.deleted).length"), f"Josua: ganze Pflanzenliste zum Anhaken ({n_liste})")
            pg.locator(f"#pwWahlListe input[data-pw-wahl='{pid}']").check(); pg.wait_for_timeout(200)
            ok(pg.locator(f"#pwPfl [data-id='{pid}']").count() == 1 and "1 ausgewählt" in pg.locator("#pwWahlZahl").inner_text(), "Josua: Pflanze angehakt und hinzugefügt")
            kap = pg.evaluate("(()=>{const b=document.getElementById('pwInhalt'),k=b.lastElementChild;return k&&k.classList.contains('pw-auto')?{h:k.querySelector('h2').textContent,t:k.textContent}:null})()")
            ok(kap and la in kap["t"] and kap["h"].startswith("13. Pflanzen"), f"Josua: angehakte Pflanze steht automatisch im letzten Kapitel ({kap and kap['h']})")
            ok(pg.locator("#pwToc a", has_text="Pflanzen").count() == 1, "Josua: Pflanzen-Kapitel im Inhaltsverzeichnis")
            pg.fill("#pwWahlSuche", la.split()[0]); pg.wait_for_timeout(150)
            ok(0 < pg.locator("#pwWahlListe .pw-wz").count() < n_liste, "Josua: Suche in der Liste")
            pg.fill("#pwWahlSuche", ""); pg.check("#pwWahlNur"); pg.wait_for_timeout(150)
            ok(pg.locator("#pwWahlListe .pw-wz").count() == 1, "Josua: nur ausgewählte zeigen")
            pg.uncheck("#pwWahlNur")
            # Steckbrief im kleinen Fenster, man bleibt in der Lerndoku
            pg.locator(f"#pwPfl [data-pw-zeig='{pid}']").click(); pg.wait_for_timeout(300)
            ok(pg.locator("#pwSteck").is_visible() and la in pg.locator("#pwSteck").inner_text() and pg.locator("#pwBox[open] #pwTitel").count() == 1, "Josua: Steckbrief im Fenster, Lerndoku bleibt offen")
            pg.click("#pwSteckZu"); pg.wait_for_timeout(150)
            ok(not pg.locator("#pwSteck").is_visible() and pg.locator("#pwTitel").is_visible(), "Josua: zurück zur Lerndoku ohne neu öffnen")
            pw = json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))
            ok(pid in pw["p"]["topfen"], "Josua: in pk:pw gespeichert")
            # Text-Treffer und KI-Vorschlag: nur Vorschlag, nichts von selbst
            pg.click("#pwText"); pg.wait_for_timeout(300)
            ok(pg.locator("#pwVor").inner_text().strip() != "", "Josua: Text-Treffer zeigt etwas an")
            vorher = len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"])
            pg.click("#pwKi"); pg.wait_for_timeout(800)
            boxen = pg.locator("#pwVor input[type=checkbox]").count()
            ok(boxen == 3 and pg.locator("#pwVor input:checked").count() == 2 and "Im Text erwähnt" in pg.locator("#pwVor").inner_text() and "Kübelpflanze" in pg.locator("#pwVor .pw-gr").first.inner_text(), f"Josua: KI-Vorschlag: 2 geprüft und angehakt, 1 im Text erwähnt, mit Grund ({boxen})")
            ok(len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"]) == vorher, "Josua: KI fügt nichts von selbst hinzu")
            pg.click("#pwVorOk"); pg.wait_for_timeout(200)
            ok(len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"]) > vorher, "Josua: erst nach «Übernehmen» hinzugefügt")
            # Lernen
            pg.click("#pwLernen"); pg.wait_for_timeout(300)
            ok(pg.evaluate("LISTS.some(l=>l.name==='Pflanzenwerk: Topfen und Umtopfen')"), "Josua: Liste «Pflanzenwerk: Topfen» angelegt")
            # Drucken
            pg.evaluate("window.print=()=>{window.GEDRUCKT=1}")
            pfade.mehr(pg, "#pwDruck"); pg.wait_for_timeout(300)
            ok(pg.evaluate("window.GEDRUCKT===1") and la in pg.evaluate("(document.getElementById('pwPrint')||{}).textContent||''"), "Josua: Druckansicht mit Pflanzennamen")
            pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
            # OneDrive: die Seite holt die Word-Datei über den normalen Freigabe-Link und zeigt sie selbst an (kein Fenster von Microsoft)
            pg.fill("#pwOd", "https://evil.example/embed?x=1"); pg.click("#pwOdOk"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwLive").count() == 0 and "OneDrive" in pg.locator("#pwOdMsg").inner_text(), "Josua: fremder Link abgelehnt")
            conv = pg.evaluate("""()=>[pwOdLink('https://1drv.ms/w/c/abc123/EXyzTOKEN?e=Qw1'),
              pwOdLink('https://onedrive.live.com/redir?resid=ABC%21123&authkey=%21KEY&ithint=file%2cdocx'),
              pwOdLink('https://1drv.ms/w/c/abc123/IQTzTOKEN?em=2'),
              pwOdLink('https://d.docs.live.net/abc/Dokumente/Topfen.docx'),
              pwOdLink('https://firma-my.sharepoint.com/:w:/g/personal/x/EAbc?e=1'),
              pwOdLink('<iframe src="https://1drv.ms/w/c/abc123/IQTzTOKEN" width="476"></iframe>'),
              pwOdLink('http://1drv.ms/w/c/abc123/EXyz'), pwOdLink('https://1drv.ms.evil.example/w/c/a/E')]""")
            ok(conv[0] == LINK, f"Josua: normaler Freigabe-Link («Link kopieren») angenommen {conv[0]}")
            ok(conv[1].startswith("https://onedrive.live.com/redir?resid=ABC%21123"), "Josua: alter OneDrive-Link angenommen")
            ok(conv[2] == conv[5] == "https://1drv.ms/w/c/abc123/IQTzTOKEN", f"Josua: Einbetten-Code und alter Einbettungslink werden zum Freigabe-Link {conv[2]} {conv[5]}")
            ok(conv[3] == conv[4] == conv[6] == conv[7] == "", "Josua: Speicherort, SharePoint, http und fremde Adresse abgelehnt")
            pg.fill("#pwOd", "https://d.docs.live.net/abc/Dokumente/Topfen.docx"); pg.click("#pwOdOk"); pg.wait_for_timeout(200)
            ok("Speicherort" in pg.locator("#pwOdMsg").inner_text(), "Josua: Hinweis bei Speicherort-Link")
            pg.fill("#pwOd", "https://firma-my.sharepoint.com/:w:/g/personal/x/EAbc?e=1"); pg.click("#pwOdOk"); pg.wait_for_timeout(200)
            ok("Schul" in pg.locator("#pwOdMsg").inner_text(), "Josua: Hinweis bei Schul-/Firmen-OneDrive")
            MS["da"] = False
            pg.fill("#pwOd", LINK); pg.click("#pwOdOk"); pg.wait_for_timeout(800)
            gesp = pg.evaluate("((JSON.parse(localStorage.getItem('pk:pw')||'{}').d||{}).topfen||{}).od||''")
            ok("Jeder mit dem Link" in pg.locator("#pwOdMsg").inner_text() and pg.locator("#pwLive").count() == 0 and gesp == "", "Josua: Datei nicht erreichbar: Hinweis, nichts gespeichert")
            MS["da"] = True; MS["fehl401"] = 1; t0 = MS["tok"]
            pg.fill("#pwOd", LINK); pg.click("#pwOdOk"); pg.wait_for_timeout(1800)
            inh = pg.locator("#pwInhalt").inner_text()
            ok("Live-Stand aus Word" in inh and "Neu geschrieben" in inh and "Deckblatt" not in inh, "Josua: verbundene Lerndoku zeigt die Word-Datei aus OneDrive")
            ok(pg.evaluate("!window.HACK") and pg.locator("#pwInhalt script, #pwInhalt iframe").count() == 0, "Josua: Inhalt aus Word ist bereinigt (kein Skript, kein Fenster)")
            ok(MS["n401"] >= 1 and MS["tok"] - t0 == 1, f"Josua: abgelaufener Gast-Schlüssel wird einmal erneuert ({MS['n401']} × 401, {MS['tok'] - t0} neu)")
            ok(pg.locator("[data-pw-ansicht]").count() == 0 and pg.locator("#pwInWord").get_attribute("href") == LINK and pg.locator("#pwBearb").is_visible() and pg.locator("#pwVersion").is_hidden() and pg.locator("#pwVerlauf").is_hidden(),
               "Josua: eine Version: kein Umschalter, kein Hochladen, «Bearbeiten» und «In Word öffnen»")
            ok("hier oder im Word bearbeiten" in pg.locator("#pwLive").inner_text(), "Josua: sagt, dass man hier und im Word bearbeiten kann")
            dd = pg.evaluate("(JSON.parse(localStorage.getItem('pk:pw')||'{}').d||{}).topfen||{}")
            ok(dd.get("od") == LINK and dd.get("t", 0) > 0 and dd.get("ods") == "2026-12-14T12:30:00Z", "Josua: Link und Kopie vom Word-Stand gespeichert " + json.dumps(dd)[:120])
            n_dl = MS["dl"]; MS["roles"] = ["read"]
            pg.click("#pwZurueck"); pg.wait_for_timeout(500); pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(1500)
            ok("Live-Stand aus Word" in pg.locator("#pwInhalt").inner_text() and MS["dl"] == n_dl, "Josua: unveränderte Datei wird nicht nochmals geladen")
            MS["name"] = "Topfen.pdf"
            m = pg.evaluate("pwOdHolen('" + LINK + "').then(()=>'ok',e=>e.message)")
            ok("Word-Datei" in m, f"Josua: Link auf eine andere Datei wird erkannt ({m})")
            MS["name"] = "Topfen.docx"; MS["da"] = False
            pg.reload(); pg.wait_for_timeout(900); pg.click("#pwBtn"); pg.wait_for_timeout(900); pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(1500)
            ok("Live-Stand aus Word" in pg.locator("#pwInhalt").inner_text() and "Ohne Verbindung" in pg.locator("#pwLive").inner_text() and pg.locator("#pwInWord").count() == 1, "Josua: nach Neuladen noch verbunden; ohne OneDrive die Kopie vom letzten Stand")
            MS["da"] = True; MS["stand"] = "2026-12-14T18:00:00Z"; MS["bytes"] = LIVE2_BYTES
            pg.click("#pwZurueck"); pg.wait_for_timeout(500)
            pg.evaluate("PWodZeit=0"); pg.evaluate("pwKopienAuffrischen()"); pg.wait_for_timeout(2500)
            dd = pg.evaluate("(JSON.parse(localStorage.getItem('pk:pw')||'{}').d||{}).topfen||{}")
            ok(dd.get("ods") == "2026-12-14T18:00:00Z", "Josua: beim Öffnen der Seite wird die Kopie im Hintergrund aktuell (für Freigabe-Code und offline)")
            MS["da"] = False
            pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(1500)
            ok("Zweiter Stand aus Word" in pg.locator("#pwInhalt").inner_text(), "Josua: offline gibt es den neusten Stand aus dem Hintergrund")
            MS["da"] = True
            pg.click("#pwOdWeg"); pg.wait_for_timeout(1200)
            ok(pg.locator("#pwInWord").count() == 0 and pg.locator("#pwBearb").is_visible() and "Zweiter Stand aus Word" in pg.locator("#pwInhalt").inner_text(), "Josua: Trennen: letzter Stand bleibt, Bearbeiten wieder da")
            MS["stand"] = "2026-12-14T12:30:00Z"; MS["bytes"] = LIVE_BYTES
            pg.click("#pwOrig"); pg.wait_for_timeout(400)
            if pg.locator("#pwOrig").count(): pg.click("#pwOrig"); pg.wait_for_timeout(1200)
            ok("1. Einleitung" in pg.locator("#pwInhalt").inner_text(), "Josua: danach zurück zur Version der Seite möglich")
            # Steckbrief-Verweis
            pg.click("#pwZurueck"); pg.wait_for_timeout(300)
            ok(pg.locator(".pw-k[data-pw='topfen'] .pw-n").inner_text()[0] != "0", "Josua: Karte zählt die Pflanzen")
            # Übersicht: welche Pflanze in welcher Lerndoku
            pg.click("#pwUeber"); pg.wait_for_timeout(300)
            ok(la in pg.locator("#pwUeberListe").inner_text() and "Topfen und Umtopfen" in pg.locator("#pwUeberListe").inner_text(), "Josua: Pflanzen-Übersicht zeigt Pflanze und Lerndoku")
            pg.locator("#pwUeberListe [data-pw-zeig]").first.click(); pg.wait_for_timeout(200)
            ok(pg.locator("#pwSteck").is_visible(), "Josua: Steckbrief aus der Übersicht"); pg.click("#pwSteckZu")
            n_werk = len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"]) - 1  # ohne «gibtsnicht»
            pg.locator("[data-pw-filter-doku='topfen']").click(); pg.wait_for_timeout(500)
            ok(pg.locator("#pwBox[open]").count() == 0 and pg.locator("#list .p").count() == n_werk and "Lerndoku: Topfen und Umtopfen" in pg.locator("#active").inner_text(), f"Josua: Pflanzenliste nach Lerndoku gefiltert ({n_werk})")
            pg.locator("#active [data-k='pw']").click(); pg.wait_for_timeout(300)
            ok(pg.locator("#list .p").count() > n_werk, "Josua: Lerndoku-Filter entfernen")
            pg.click("#pwBtn"); pg.wait_for_timeout(500)
            pg.evaluate("document.getElementById('pwBox').close()")
            pg.fill("#q", la); pg.wait_for_timeout(500)
            pg.locator(f"#list .p[data-id='{pid}'] .head").click(); pg.wait_for_timeout(300)
            ref = pg.locator(f"#list .p[data-id='{pid}'] .pw-ref")
            ok(ref.count() == 1 and "Topfen" in ref.inner_text(), "Josua: Steckbrief zeigt «Im Pflanzenwerk: Topfen»")
            ref.locator("button").first.click(); pg.wait_for_timeout(600)
            ok(pg.locator("#pwBox[open] #pwTitel").inner_text() == "Topfen und Umtopfen", "Josua: Verweis öffnet die Lerndoku")
            # entfernen
            pg.locator(f"#pwPfl [data-id='{pid}'] [data-pw-weg]").click(); pg.wait_for_timeout(200)
            ok(pid not in json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"], "Josua: Pflanze entfernt")
            # direkt auf der Seite bearbeiten, ohne neu hochzuladen
            ok(pg.locator("#pwBearb").is_visible(), "Josua: nicht verbundene Lerndoku kann auf der Seite bearbeitet werden")
            pg.evaluate(f"pwSetzen(['{pid}'],true)"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwInhalt .pw-auto").count() == 1, "Josua: Pflanzen-Kapitel auch in der gespeicherten Ansicht")
            pg.click("#pwBearb"); pg.wait_for_timeout(300)
            ok(pg.locator("#pwBearbWahl").is_visible() and "Word" in pg.locator("#pwBearbWahl").inner_text() and not pg.evaluate("document.getElementById('pwInhalt').isContentEditable"), "Josua: nicht verbunden: «Bearbeiten» bietet zuerst das Verbinden an, die Seite ist noch nicht im Bearbeiten")
            pg.click("#pwZuWord"); pg.wait_for_timeout(400)
            ok(pg.evaluate("document.activeElement && document.activeElement.id") == "pwOd" and pg.locator("#pwBearbWahl").count() == 0, "Josua: «Mit Word verbinden» springt zum Link-Feld")
            pg.click("#pwBearb"); pg.wait_for_timeout(300); pg.click("#pwDochHier"); pg.wait_for_timeout(300)
            ok(pg.locator("#pwInhalt .pw-auto").count() == 0, "Josua: Pflanzen-Kapitel wird beim Bearbeiten nicht mitbearbeitet")
            ok(pg.evaluate("document.getElementById('pwInhalt').isContentEditable") and pg.locator("#pwLeiste").is_visible() and pg.locator("#pwBox.pw-voll").count() == 1, "Josua: Bearbeiten öffnet das Vollbild mit Leiste")
            ok(not pg.locator("#pwPflT").is_visible(), "Josua: im Vollbild nur Leiste und Text")
            # echtes Tippen mit der Tastatur
            p1 = pg.locator("#pwInhalt p").first
            p1.click(position={"x": 3, "y": 8}); pg.keyboard.press("Home"); pg.keyboard.type("GEÄNDERT VON JOSUA ")
            ok("GEÄNDERT VON JOSUA" in p1.inner_text(), "Josua: Tippen mit der Tastatur geht")
            # Bild antippen: Bild-Leiste erscheint, Bild löschen
            n_img = pg.locator("#pwInhalt img").count()
            pg.locator("#pwInhalt img").first.click(); pg.wait_for_timeout(100)
            ok(pg.locator("#pwBildLeiste").is_visible(), "Josua: Bild antippen zeigt die Bild-Knöpfe")
            pg.click("#pwBildWeg"); pg.wait_for_timeout(100)
            ok(pg.locator("#pwInhalt img").count() == n_img - 1 and not pg.locator("#pwBildLeiste").is_visible(), "Josua: Bild gelöscht")
            pg.click("#pwUndo"); pg.wait_for_timeout(150)
            ok(pg.locator("#pwInhalt img").count() == n_img, "Josua: Rückgängig bringt das gelöschte Bild zurück")
            pg.click("#pwRedo"); pg.wait_for_timeout(150)
            ok(pg.locator("#pwInhalt img").count() == n_img - 1, "Josua: Wiederholen löscht es wieder")
            pg.keyboard.press("Control+z"); pg.wait_for_timeout(150)
            ok(pg.locator("#pwInhalt img").count() == n_img, "Josua: Strg+Z geht auch")
            pg.locator("#pwInhalt img").first.click(); pg.click("#pwBildWeg"); pg.wait_for_timeout(100)
            # Wort mit der Maus markieren (Doppelklick) und dann über die Menüs formatieren, wie ein Mensch
            p2 = pg.locator("#pwInhalt p").nth(1)
            p2.dblclick(position={"x": 12, "y": 10}); pg.wait_for_timeout(100)
            wort = pg.evaluate("String(getSelection()).trim()")
            pg.click("#pwFarbeKnopf"); pg.click("[data-pw-farbe='rot']"); pg.wait_for_timeout(100)
            pg.fill("#pwPt", "16"); pg.keyboard.press("Enter"); pg.wait_for_timeout(100)
            pg.click("#pwMark"); pg.wait_for_timeout(100)
            pg.click("[data-pw-cmd='bold']"); pg.wait_for_timeout(100)
            fhtml = pg.evaluate("[...document.querySelectorAll('#pwInhalt font')].map(f=>f.outerHTML).join('')")
            shtml = pg.evaluate("[...document.querySelectorAll('#pwInhalt .pw-pt-16')].map(f=>f.outerHTML).join('')")
            ok(wort and wort in fhtml + shtml and 'color="#c62828"' in fhtml and wort in shtml and "background" in fhtml, f"Josua: Doppelklick-Wort ({wort}) rot, gross und markiert")
            ok(not pg.locator("#pwFarbeMenu").is_visible() and pg.evaluate("String(getSelection()).trim()") == wort, "Josua: Menü zu, Markierung bleibt")
            # Tabelle mit dem Raster einfügen (2 Zeilen, 3 Spalten), dann erweitern
            pg.locator("#pwInhalt h2").first.click(); pg.keyboard.press("End")
            n_tab = pg.locator("#pwInhalt table").count()
            pg.click("#pwTabKnopf"); pg.click("[data-pw-grid='2,3']"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwInhalt table").count() == n_tab + 1, "Josua: Tabelle eingefügt")
            pg.locator("#pwInhalt table.pw-neu td").first.click(); pg.wait_for_timeout(100)
            ok(pg.locator("#pwTabLeiste").is_visible(), "Josua: in der Tabelle erscheinen die Tabellen-Knöpfe")
            pg.keyboard.type("Pflanze")
            pg.click("[data-pw-tab='zeile']"); pg.click("[data-pw-tab='spalte']"); pg.wait_for_timeout(100)
            dims = pg.evaluate("(()=>{const t=document.querySelector('#pwInhalt table.pw-neu');return [t.rows.length,t.rows[0].cells.length]})()")
            ok(dims == [3, 4] and "Pflanze" in pg.locator("#pwInhalt table.pw-neu").inner_text(), f"Josua: Zeile und Spalte hinzugefügt {dims}")
            # Bild einfügen und grösser machen
            pg.locator("#pwInhalt p").nth(2).click()
            n_img2 = pg.locator("#pwInhalt img").count()
            pg.set_input_files("#pwBildDatei", BILD); pg.wait_for_timeout(800)
            ok(pg.locator("#pwInhalt img").count() == n_img2 + 1, "Josua: Bild eingefügt")
            neu = pg.locator("#pwInhalt img[src^='data:']").last
            neu.click(); pg.fill("#pwBildBreite", "620"); pg.keyboard.press("Enter"); pg.wait_for_timeout(100)
            ok(int(neu.get_attribute("width")) == 400 or int(neu.get_attribute("width")) == 620, "Josua: Bildgrösse wählbar")
            ok(int(neu.get_attribute("width")) == 620, "Josua: Bildbreite als Zahl (620 px)")
            box = neu.bounding_box(); griff = pg.locator("#pwGriff").bounding_box()
            ok(griff and abs(griff["x"] + griff["width"] / 2 - (box["x"] + box["width"])) < 16, "Josua: Griff an der Bildecke")
            pg.mouse.move(griff["x"] + 6, griff["y"] + 6); pg.mouse.down(); pg.mouse.move(griff["x"] - 194, griff["y"] - 60, steps=6); pg.mouse.up(); pg.wait_for_timeout(100)
            w2 = int(neu.get_attribute("width"))
            ok(380 <= w2 <= 460, f"Josua: Bild mit der Maus kleiner gezogen ({w2} px)")
            pg.click("#pwUndo"); pg.wait_for_timeout(100)
            ok(int(pg.locator("#pwInhalt img[src^='data:']").last.get_attribute("width")) == 620, "Josua: Rückgängig nach Bildgrösse")
            # mehr Word: Ausrichtung, Sonderzeichen, Linie, Bildunterschrift, Suchen/Ersetzen, Bild mit Strg+V, Wörter
            p3 = pg.locator("#pwInhalt p").nth(1); p3.click(position={"x": 12, "y": 10})
            pg.click("[data-pw-ausr='c']"); pg.wait_for_timeout(100)
            ok("pw-a-c" in (p3.get_attribute("class") or ""), "Josua: Absatz zentriert")
            pg.keyboard.press("End"); pg.click("#pwZeichenKnopf"); pg.click("[data-pw-zeichen='°C']"); pg.wait_for_timeout(100)
            ok("°C" in p3.inner_text(), "Josua: Sonderzeichen °C eingefügt")
            n_hr = pg.locator("#pwInhalt hr").count(); pg.click("#pwLinie"); pg.wait_for_timeout(100)
            ok(pg.locator("#pwInhalt hr").count() == n_hr + 1, "Josua: Trennlinie eingefügt")
            pg.locator("#pwInhalt img[src^='data:']").last.click(); pg.click("#pwBildText"); pg.wait_for_timeout(100); pg.keyboard.type("Mein Foto")
            ok("Mein Foto" in pg.evaluate("[...document.querySelectorAll('#pwInhalt figcaption')].map(x=>x.textContent).join('|')"), "Josua: Bildunterschrift geschrieben")
            pg.click("#pwSuchKnopf"); pg.fill("#pwSuchWas", "Substrat"); pg.fill("#pwSuchMit", "SUBSTRAT"); pg.click("#pwErsetzAlle"); pg.wait_for_timeout(100)
            ok("SUBSTRAT" in pg.locator("#pwInhalt").inner_text() and "ersetzt" in pg.locator("#pwSuchInfo").inner_text(), "Josua: Suchen und Ersetzen")
            n_img3 = pg.locator("#pwInhalt img").count()
            pg.locator("#pwInhalt p").first.click()
            pg.evaluate("""async()=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40);const b=await new Promise(r=>c.toBlob(r,'image/png'));
              const dt=new DataTransfer();dt.items.add(new File([b],'x.png',{type:'image/png'}));document.getElementById('pwInhalt').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))}""")
            pg.wait_for_timeout(700)
            ok(pg.locator("#pwInhalt img").count() == n_img3 + 1, "Josua: Bild mit Strg+V eingefügt")
            ok("Wörter" in pg.locator("#pwStat").inner_text(), "Josua: Wörter werden gezählt")
            # Escape schliesst nicht, solange nicht gespeichert
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwBox[open]").count() == 1 and pg.evaluate("document.getElementById('pwInhalt').isContentEditable"), "Josua: ungespeicherte Änderungen gehen mit Escape nicht verloren")
            pg.keyboard.press("Control+s"); pg.wait_for_timeout(900)
            ok(not pg.evaluate("document.getElementById('pwInhalt').isContentEditable") and "GEÄNDERT VON JOSUA" in pg.locator("#pwInhalt").inner_text(), "Josua: Änderung gespeichert")
            with pg.expect_download() as dl:
                pfade.mehr(pg, "#pwWord")
            wpfad = dl.value.path()
            import zipfile
            xml = zipfile.ZipFile(wpfad).read("word/document.xml").decode()
            ok("GEÄNDERT VON JOSUA" in xml and "<w:drawing" in xml and "1. Einleitung" in xml, "Josua: Word-Datei enthält die bearbeitete Version mit Bildern")
            ok("C62828" in xml.upper() and "<w:tbl>" in xml and '<w:sz w:val="32"/>' in xml, "Josua: Word-Datei hat Farbe, Tabelle und 16 pt")
            pg.click("#pwZurueck"); pg.wait_for_timeout(300); pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(800)
            ok("GEÄNDERT VON JOSUA" in pg.locator("#pwInhalt").inner_text(), "Josua: bearbeitete Version bleibt")
            ok(pg.locator("#pwInhalt .pw-f-rot").count() >= 1 and pg.locator("#pwInhalt .pw-pt-16").count() >= 1 and pg.locator("#pwInhalt .pw-m").count() >= 1 and pg.locator("#pwInhalt font").count() == 0 and pg.locator("#pwInhalt table.pw-tabelle").count() >= 1, "Josua: Farbe, Grösse, Markieren und Tabelle bleiben nach dem Speichern")
            pg.click("#pwZurueck"); pg.wait_for_timeout(300)
        # eigene Lerndoku hochladen (beide Seiten)
        pg.click("#pwNeu"); pg.wait_for_timeout(300)
        pg.set_input_files("#pwNeuFile", BIG); pg.wait_for_timeout(300)
        ok("20 MB" in pg.locator("#pwNeuMsg").inner_text(), f"{name}: zu grosse Datei abgelehnt")
        pg.fill("#pwNeuName", "Meine Lerndoku")
        pg.set_input_files("#pwNeuFile", TEST_DOCX)
        pg.click("#pwNeuOk"); pg.wait_for_timeout(3000)
        ok(pg.locator("#pwTitel").count() == 1 and pg.locator("#pwTitel").inner_text() == "Meine Lerndoku", f"{name}: eigene Lerndoku geöffnet")
        inhalt = pg.locator("#pwInhalt")
        ok("1. Einleitung" in inhalt.inner_text() and "Deckblatt" not in inhalt.inner_text(), f"{name}: Inhalt ab erster Überschrift")
        ok("<script>" in inhalt.inner_text() and inhalt.locator("script").count() == 0, f"{name}: Skript nur als Text, kein Skript-Element")
        ok(pg.evaluate("!window.HACK") and pg.evaluate("[...document.querySelectorAll('#pwInhalt a')].every(a=>!a.hasAttribute('href')||/^https?:/.test(a.getAttribute('href')))"), f"{name}: kein Skript ausgeführt, kein javascript:-Link")
        pg.click("#pwZurueck"); pg.wait_for_timeout(300)
        ok(pg.locator("#pwBox .pw-k").count() == (13 if josua else 1), f"{name}: eigene Lerndoku in der Übersicht")
        ok(pg.locator("#pwBox .pw-k img[src$='eigene.svg']").count() == 1, f"{name}: eigene Lerndoku hat das Bild im gleichen Stil")
        # neue Lerndoku direkt auf der Seite schreiben
        pg.click("#pwSchreiben"); pg.fill("#pwSchreibName", "Hecke schneiden"); pg.click("#pwSchreibOk"); pg.wait_for_timeout(1200)
        ok(pg.locator("#pwTitel").inner_text() == "Hecke schneiden" and pg.evaluate("document.getElementById('pwInhalt').isContentEditable") and "1. Einleitung" in pg.locator("#pwInhalt").inner_text(), f"{name}: neue Lerndoku mit Vorlage, gleich im Bearbeiten")
        pg.locator("#pwInhalt p").first.click(); pg.keyboard.press("Control+a") if False else None
        pg.locator("#pwInhalt p").first.click(); pg.keyboard.press("End"); pg.keyboard.type(" Wir schneiden die Buchshecke.")
        pg.keyboard.press("Control+s"); pg.wait_for_timeout(900)
        ok("Buchshecke" in pg.locator("#pwInhalt").inner_text() and not pg.evaluate("document.getElementById('pwInhalt').isContentEditable"), f"{name}: neue Lerndoku gespeichert")
        with pg.expect_download() as dl2:
            pfade.mehr(pg, "#pwWord")
        import zipfile as _z
        x2 = _z.ZipFile(dl2.value.path()).read("word/document.xml").decode()
        ok("Buchshecke" in x2 and "Hecke schneiden" in x2, f"{name}: Word-Download der neuen Lerndoku")
        pg.click("#pwWahlKnopf"); pg.locator("#pwWahlListe input[data-pw-wahl]").first.check(); pg.wait_for_timeout(200)
        ok(pg.locator("#pwPfl .pw-pf").count() == 1, f"{name}: Pflanze in der neuen Lerndoku")
        pg.click("#pwZurueck"); pg.wait_for_timeout(500)
        hk = pg.locator(".pw-k", has_text="Hecke schneiden")
        # Zwischenspeicher: nicht gespeicherte Änderung überlebt das Neuladen
        hk.click(); pg.wait_for_timeout(800); pg.click("#pwBearb"); pg.wait_for_timeout(300); pg.click("#pwDochHier"); pg.wait_for_timeout(300)
        pg.locator("#pwInhalt p").first.click(); pg.keyboard.press("End"); pg.keyboard.type(" ENTWURFTEXT"); pg.wait_for_timeout(2500)
        pg.reload(); pg.wait_for_timeout(1200); pg.click("#pwBtn"); pg.wait_for_timeout(600)
        pg.locator(".pw-k", has_text="Hecke schneiden").click(); pg.wait_for_timeout(800); pg.click("#pwBearb"); pg.wait_for_timeout(300); pg.click("#pwDochHier"); pg.wait_for_timeout(500)
        ok(pg.locator("#pwEntwurfHer").is_visible(), f"{name}: nicht gespeicherter Entwurf wird angeboten")
        pg.click("#pwEntwurfHer"); pg.wait_for_timeout(300)
        ok("ENTWURFTEXT" in pg.locator("#pwInhalt").inner_text(), f"{name}: Entwurf wiederhergestellt")
        pg.keyboard.press("Control+s"); pg.wait_for_timeout(900)
        # Versionen: die vorherige Fassung (ohne ENTWURFTEXT) ist aufgehoben und lässt sich ansehen und wiederherstellen
        pfade.mehr(pg, "#pwVerlauf"); pg.wait_for_timeout(600)
        ok(pg.locator("#pwVerl").is_visible() and pg.locator("#pwVerl [data-pw-vsee]").count() >= 1 and pg.get_attribute("#pwVerlauf", "aria-expanded") == "true", f"{name}: «Versionen» zeigt ältere Fassungen")
        pg.locator("#pwVerl [data-pw-vsee]").first.click(); pg.wait_for_timeout(500)
        ok(pg.locator("#pwInhalt .pw-vinfo").is_visible() and "ENTWURFTEXT" not in pg.locator("#pwInhalt").inner_text() and "Buchshecke" in pg.locator("#pwInhalt").inner_text() and not pg.locator("#pwBearb").is_visible(), f"{name}: ältere Fassung ansehen (ohne Bearbeiten)")
        pg.click("#pwVzur"); pg.wait_for_timeout(500)
        ok("ENTWURFTEXT" in pg.locator("#pwInhalt").inner_text(), f"{name}: zurück zur aktuellen Fassung")
        w = pg.locator("#pwVerl [data-pw-vwie]").first; w.click(); pg.wait_for_timeout(150)
        ok("Wirklich" in w.inner_text(), f"{name}: Wiederherstellen fragt nach")
        w.click(); pg.wait_for_timeout(1200)
        ok("ENTWURFTEXT" not in pg.locator("#pwInhalt").inner_text() and "Buchshecke" in pg.locator("#pwInhalt").inner_text() and "wiederhergestellt" in pg.locator("#pwMsg").inner_text(), f"{name}: ältere Fassung wiederhergestellt")
        pfade.mehr(pg, "#pwVerlauf"); pg.wait_for_timeout(600)
        ok(pg.locator("#pwVerl [data-pw-vsee]").count() >= 2, f"{name}: die Fassung vor dem Wiederherstellen ist auch aufgehoben")
        pg.click("#pwZurueck"); pg.wait_for_timeout(400)
        hk = pg.locator(".pw-k", has_text="Hecke schneiden")
        ok(hk.count() == 1 and (hk.locator("img").get_attribute("src") or "").endswith("eigene.svg"), f"{name}: neue Lerndoku ohne vorgeschlagenes Titelbild")
        pg.close()
        # nach Neuladen noch da (IndexedDB)
        pg2, errs2 = neue_seite(ctx, url)
        pg2.click("#pwBtn"); pg2.wait_for_timeout(600)
        ok(pg2.locator("#pwBox .pw-k").count() == (14 if josua else 2), f"{name}: eigene Lerndokus nach Neuladen noch da")
        eig = pg2.locator("#pwBox .pw-k", has_text="Meine Lerndoku"); eig.click(); pg2.wait_for_timeout(800)
        ok("Pelargonium" in pg2.locator("#pwInhalt").inner_text(), f"{name}: Inhalt aus dem Gerätespeicher")
        # eigene Lerndoku ganz löschen (mit Nachfrage)
        pg2.click("#pwZurueck"); pg2.wait_for_timeout(400); pg2.locator(".pw-k", has_text="Hecke schneiden").click(); pg2.wait_for_timeout(700)
        pfade.mehr(pg2, "#pwWeg"); pg2.wait_for_timeout(200)
        ok(pg2.locator("#pwTitel").count() == 1 and "Wirklich" in pg2.locator("#pwWeg").inner_text(), f"{name}: Löschen fragt zuerst nach")
        pfade.mehr(pg2, "#pwWeg"); pg2.wait_for_timeout(600)
        left = pg2.evaluate("Object.values(JSON.parse(localStorage.getItem('pk:pw')).d).filter(x=>x.name==='Hecke schneiden').length")
        ok(pg2.locator(".pw-k", has_text="Hecke schneiden").count() == 0 and left == 0 and pg2.locator("#pwBox .pw-k").count() == (13 if josua else 1), f"{name}: eigene Lerndoku gelöscht")
        ok(not errs and not errs2, f"{name}: keine Fehler {(errs + errs2)[:3]}")
        pg2.close(); ctx.close()
    b.close()
finally:
  for pr in procs: pr.kill()
print("ALLE OK" if not fails else f"FEHLER {fails}")
