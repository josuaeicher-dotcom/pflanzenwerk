"""Test: Pflanzenwerk (Lerndokus, Pflanzen zuordnen, Hochladen, OneDrive, Drucken) auf Josuas und Nurias öffentlicher Seite.
Aufruf nach dem Bauen: python3 werkzeug/test/t_pflanzenwerk.py"""
import io, json, os, subprocess, tempfile, time
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from playwright.sync_api import sync_playwright

SRV = [("/home/claude/repo", 8831), ("/home/claude/https-nuria-willi-pflanzenwerk", 8832)]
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

def api(route):
    body = json.loads(route.request.post_data or "{}")
    ids = [k["id"] for k in body.get("kand", [])][:2]
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"ids": ids, "zwei": True}))

def neue_seite(ctx, url, vorher=None):
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: errs.append("console: " + m.text[:200]) if m.type == "error" and "404" not in m.text and "Failed to load resource" not in m.text else None)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.fulfill(status=404, body=""))
    pg.route("**/api/pw-vorschlag", api)  # zuletzt angemeldet = zuerst geprüft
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
        pg, errs = neue_seite(ctx, url, "localStorage.setItem('pk:pw', JSON.stringify({p:{topfen:['gibtsnicht']},d:{ruecken:{od:'javascript:window.HACK=9'},'../x':{own:1,name:'Kaputt'}}}))" if josua else None)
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
            la = pg.evaluate("ALL.find(x=>!x.deleted).la"); pid = pg.evaluate("ALL.find(x=>!x.deleted).id")
            pg.fill("#pwSuch", la); pg.wait_for_timeout(200)
            pg.locator(f"#pwTreffer [data-pw-add='{pid}']").click(); pg.wait_for_timeout(200)
            ok(pg.locator(f"#pwPfl [data-id='{pid}']").count() == 1, "Josua: Pflanze hinzugefügt")
            pw = json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))
            ok(pid in pw["p"]["topfen"], "Josua: in pk:pw gespeichert")
            # Text-Treffer und KI-Vorschlag: nur Vorschlag, nichts von selbst
            pg.click("#pwText"); pg.wait_for_timeout(300)
            ok(pg.locator("#pwVor").inner_text().strip() != "", "Josua: Text-Treffer zeigt etwas an")
            vorher = len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"])
            pg.click("#pwKi"); pg.wait_for_timeout(800)
            boxen = pg.locator("#pwVor input[type=checkbox]").count()
            ok(boxen >= 1, f"Josua: KI-Vorschlag mit {boxen} Häkchen")
            ok(len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"]) == vorher, "Josua: KI fügt nichts von selbst hinzu")
            pg.click("#pwVorOk"); pg.wait_for_timeout(200)
            ok(len(json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"]) > vorher, "Josua: erst nach «Übernehmen» hinzugefügt")
            # Lernen
            pg.click("#pwLernen"); pg.wait_for_timeout(300)
            ok(pg.evaluate("LISTS.some(l=>l.name==='Pflanzenwerk: Topfen')"), "Josua: Liste «Pflanzenwerk: Topfen» angelegt")
            # Drucken
            pg.evaluate("window.print=()=>{window.GEDRUCKT=1}")
            pg.click("#pwDruck"); pg.wait_for_timeout(300)
            ok(pg.evaluate("window.GEDRUCKT===1") and la in pg.evaluate("(document.getElementById('pwPrint')||{}).textContent||''"), "Josua: Druckansicht mit Pflanzennamen")
            pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
            # OneDrive
            pg.fill("#pwOd", "https://evil.example/embed?x=1"); pg.click("#pwOdOk"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwLive").count() == 0 and "OneDrive" in pg.locator("#pwOdMsg").inner_text(), "Josua: fremder Link abgelehnt")
            # normale Freigabe-Links werden zu Einbettungslinks
            conv = pg.evaluate("""()=>[pwOdLink('https://1drv.ms/w/c/abc123/EXyzTOKEN?e=Qw1'),
              pwOdLink('https://onedrive.live.com/redir?resid=ABC%21123&authkey=%21KEY&ithint=file%2cdocx'),
              pwOdLink('https://onedrive.live.com/edit.aspx?resid=ABC%21123&authkey=%21KEY'),
              pwOdLink('https://d.docs.live.net/abc/Dokumente/Topfen.docx'),
              pwOdLink('https://firma-my.sharepoint.com/:w:/g/personal/x/EAbc?e=1')]""")
            ok(conv[0].startswith("https://1drv.ms/w/c/abc123/EXyzTOKEN?") and "embed=1" in conv[0], "Josua: 1drv.ms-Freigabelink wird eingebettet")
            ok(conv[1].startswith("https://onedrive.live.com/embed?") and "resid=ABC%21123" in conv[1] and "authkey=%21KEY" in conv[1], "Josua: alter OneDrive-Link wird zum Einbettungslink")
            ok(conv[2].startswith("https://onedrive.live.com/embed?") and "resid=ABC%21123" in conv[2], "Josua: Bearbeiten-Link wird zum Einbettungslink")
            ok(conv[3] == "" and conv[4].startswith("https://firma-my.sharepoint.com/") and "action=embedview" in conv[4], "Josua: Speicherort-Link abgelehnt, SharePoint eingebettet")
            pg.fill("#pwOd", "https://d.docs.live.net/abc/Dokumente/Topfen.docx"); pg.click("#pwOdOk"); pg.wait_for_timeout(200)
            ok("Freigabe-Link" in pg.locator("#pwOdMsg").inner_text(), "Josua: Hinweis bei Speicherort-Link")
            pg.fill("#pwOd", '<iframe src="https://onedrive.live.com/embed?resid=ABC&amp;em=2" width="476"></iframe>'); pg.click("#pwOdOk"); pg.wait_for_timeout(300)
            src = pg.locator("#pwLive").get_attribute("src") if pg.locator("#pwLive").count() else ""
            ok(src.startswith("https://onedrive.live.com/embed?resid=ABC") and pg.locator("[data-pw-ansicht]").count() == 2, "Josua: OneDrive-Einbettung angenommen, mit Umschalter")
            pg.locator("[data-pw-ansicht='gespeichert']").click(); pg.wait_for_timeout(300)
            ok(pg.locator("#pwLive").count() == 0 and "1. Einleitung" in pg.locator("#pwInhalt").inner_text(), "Josua: zurück zur gespeicherten Version")
            # Steckbrief-Verweis
            pg.click("#pwZurueck"); pg.wait_for_timeout(300)
            ok(pg.locator(".pw-k[data-pw='topfen'] .pw-n").inner_text()[0] != "0", "Josua: Karte zählt die Pflanzen")
            pg.evaluate("document.getElementById('pwBox').close()")
            pg.fill("#q", la); pg.wait_for_timeout(500)
            pg.locator(f"#list .p[data-id='{pid}'] .head").click(); pg.wait_for_timeout(300)
            ref = pg.locator(f"#list .p[data-id='{pid}'] .pw-ref")
            ok(ref.count() == 1 and "Topfen" in ref.inner_text(), "Josua: Steckbrief zeigt «Im Pflanzenwerk: Topfen»")
            ref.locator("button").first.click(); pg.wait_for_timeout(600)
            ok(pg.locator("#pwBox[open] #pwTitel").inner_text() == "Topfen", "Josua: Verweis öffnet die Lerndoku")
            # entfernen
            pg.locator(f"#pwPfl [data-id='{pid}'] [data-pw-weg]").click(); pg.wait_for_timeout(200)
            ok(pid not in json.loads(pg.evaluate("localStorage.getItem('pk:pw')"))["p"]["topfen"], "Josua: Pflanze entfernt")
            # direkt auf der Seite bearbeiten, ohne neu hochzuladen
            ok(not pg.locator("#pwBearb").is_visible(), "Josua: in der Live-Ansicht kein Bearbeiten")
            pg.locator("[data-pw-ansicht='gespeichert']").click(); pg.wait_for_timeout(800)
            pg.click("#pwBearb"); pg.wait_for_timeout(300)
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
            # Wort mit der Maus markieren (Doppelklick) und dann über die Menüs formatieren, wie ein Mensch
            p2 = pg.locator("#pwInhalt p").nth(1)
            p2.dblclick(position={"x": 12, "y": 10}); pg.wait_for_timeout(100)
            wort = pg.evaluate("String(getSelection()).trim()")
            pg.click("#pwFarbeKnopf"); pg.click("[data-pw-farbe='rot']"); pg.wait_for_timeout(100)
            pg.click("#pwGrKnopf"); pg.click("[data-pw-groesse='l']"); pg.wait_for_timeout(100)
            pg.click("#pwMark"); pg.wait_for_timeout(100)
            pg.click("[data-pw-cmd='bold']"); pg.wait_for_timeout(100)
            fhtml = pg.evaluate("[...document.querySelectorAll('#pwInhalt font')].map(f=>f.outerHTML).join('')")
            ok(wort and wort in fhtml and 'color="#c62828"' in fhtml and 'size="5"' in fhtml and "background" in fhtml, f"Josua: Doppelklick-Wort ({wort}) rot, gross und markiert")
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
            neu.click(); pg.click("[data-pw-bildgr='620']"); pg.wait_for_timeout(100)
            ok(int(neu.get_attribute("width")) == 400 or int(neu.get_attribute("width")) == 620, "Josua: Bildgrösse wählbar")
            ok(int(neu.get_attribute("width")) == 620, "Josua: Bild auf ganze Breite")
            # Escape schliesst nicht, solange nicht gespeichert
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            ok(pg.locator("#pwBox[open]").count() == 1 and pg.evaluate("document.getElementById('pwInhalt').isContentEditable"), "Josua: ungespeicherte Änderungen gehen mit Escape nicht verloren")
            pg.keyboard.press("Control+s"); pg.wait_for_timeout(900)
            ok(not pg.evaluate("document.getElementById('pwInhalt').isContentEditable") and "GEÄNDERT VON JOSUA" in pg.locator("#pwInhalt").inner_text(), "Josua: Änderung gespeichert")
            with pg.expect_download() as dl:
                pg.click("#pwWord")
            wpfad = dl.value.path()
            import zipfile
            xml = zipfile.ZipFile(wpfad).read("word/document.xml").decode()
            ok("GEÄNDERT VON JOSUA" in xml and "<w:drawing" in xml and "1. Einleitung" in xml, "Josua: Word-Datei enthält die bearbeitete Version mit Bildern")
            ok("C62828" in xml.upper() and "<w:tbl>" in xml, "Josua: Word-Datei hat die Farbe und die Tabelle")
            pg.click("#pwZurueck"); pg.wait_for_timeout(300); pg.click(".pw-k[data-pw='topfen']"); pg.wait_for_timeout(800)
            pg.locator("[data-pw-ansicht='gespeichert']").click(); pg.wait_for_timeout(800)
            ok("GEÄNDERT VON JOSUA" in pg.locator("#pwInhalt").inner_text(), "Josua: bearbeitete Version bleibt")
            ok(pg.locator("#pwInhalt .pw-f-rot").count() >= 1 and pg.locator("#pwInhalt .pw-g-l").count() >= 1 and pg.locator("#pwInhalt .pw-m").count() >= 1 and pg.locator("#pwInhalt font").count() == 0 and pg.locator("#pwInhalt table.pw-tabelle").count() >= 1, "Josua: Farbe, Grösse, Markieren und Tabelle bleiben nach dem Speichern")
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
        ok(pg.locator("#pwBox .pw-k").count() == (14 if josua else 1), f"{name}: eigene Lerndoku in der Übersicht")
        ok(pg.locator("#pwBox .pw-k img[src$='eigene.svg']").count() == 1, f"{name}: eigene Lerndoku hat das Bild im gleichen Stil")
        pg.close()
        # nach Neuladen noch da (IndexedDB)
        pg2, errs2 = neue_seite(ctx, url)
        pg2.click("#pwBtn"); pg2.wait_for_timeout(600)
        ok(pg2.locator("#pwBox .pw-k").count() == (14 if josua else 1), f"{name}: eigene Lerndoku nach Neuladen noch da")
        eig = pg2.locator("#pwBox .pw-k").last; eig.click(); pg2.wait_for_timeout(800)
        ok("Pelargonium" in pg2.locator("#pwInhalt").inner_text(), f"{name}: Inhalt aus dem Gerätespeicher")
        ok(not errs and not errs2, f"{name}: keine Fehler {(errs + errs2)[:3]}")
        pg2.close(); ctx.close()
    b.close()
finally:
  for pr in procs: pr.kill()
print("ALLE OK" if not fails else f"FEHLER {fails}")
