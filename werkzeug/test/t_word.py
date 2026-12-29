"""Test: Lerndoku auf der Seite bearbeiten, und es steht im Word (OneDrive). Aufruf: python3 werkzeug/test/t_word.py [viele]
Teil 1: word.js ändert die echten Word-Dateien der Lerndokus (zufällige Änderungen), danach wird die Datei wieder gelesen und verglichen.
Teil 2: Beides gleichzeitig geändert (Word und Seite): beide Änderungen sind drin.
Teil 3: Ganzer Ablauf mit einem nachgebauten OneDrive: verbinden, bearbeiten, speichern, Versionsmarke (412), Datei offen (423), kein Internet, Link nur zum Anzeigen."""
import sys, os, json, base64, io, re, zipfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pfade
from playwright.sync_api import sync_playwright
VIELE = "viele" in sys.argv; fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails += 1
FUZZ = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "word_fuzz.js"), encoding="utf-8").read()
SLUGS = [d.name for d in sorted((pfade.JOSUA / "pflanzenwerk").iterdir()) if d.is_dir()]
procs, PAGES = pfade.seiten(8917, claude=False)
def docx_text(b):
    x = zipfile.ZipFile(io.BytesIO(b)).read("word/document.xml").decode("utf8")
    return re.sub(r"<[^>]+>", "", re.sub(r"</w:p>", "\n", x))
def word_aendert(b, alt, neu):
    """so, als hätte jemand die Datei in Word geändert"""
    z = zipfile.ZipFile(io.BytesIO(b)); aus = io.BytesIO(); n = 0
    with zipfile.ZipFile(aus, "w", zipfile.ZIP_DEFLATED) as o:
        for i in z.infolist():
            d = z.read(i.filename)
            if i.filename == "word/document.xml": t = d.decode("utf8"); n = t.count(alt); d = t.replace(alt, neu, 1).encode("utf8")
            o.writestr(i.filename, d)
    assert n >= 1, alt; return aus.getvalue()
class OneDrive:
    """verhält sich wie die echte Schnittstelle (am 29.12.2026 nachgesehen): Rechte, Versionsmarke, 412 bei falscher Marke"""
    def __init__(s, b, name="Lerndoku_Topfen.docx"): s.b = b; s.name = name; s.v = 1; s.recht = True; s.modus = ""; s.puts = 0; s.gets = 0; s.vor_put = None
    def item(s): return {"id": "x", "name": s.name, "size": len(s.b), "eTag": '"{A},%d"' % s.v, "lastModifiedDateTime": "2026-12-29T11:%02d:00Z" % s.v, "file": {}, "@content.downloadUrl": "https://my.microsoftpersonalcontent.com/dl/x"}
    def neu(s, b): s.b = b; s.v += 1
    def route(s, r):
        q = r.request; u = q.url; H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
        if s.modus == "weg": return r.abort()
        if q.method == "OPTIONS": return r.fulfill(status=200, headers=H)
        if "/token" in u: return r.fulfill(status=200, headers=H, content_type="application/json", body='{"token":"t","expiryTimeUtc":"2099-01-01T00:00:00Z"}')
        if u.endswith("/permission"): return r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps({"roles": ["write"] if s.recht or b"SCHREIB" in base64.urlsafe_b64decode(u.split("u!")[1].split("/")[0] + "==") else ["read"]}))
        if u.endswith("/createUploadSession"):
            if q.headers.get("if-match") != s.item()["eTag"]: return r.fulfill(status=412, headers=H, body="{}")
            s.teil = b""; s.sitzung = 0; return r.fulfill(status=200, headers=H, content_type="application/json", body='{"uploadUrl":"https://my.microsoftpersonalcontent.com/hoch/1"}')
        if "/hoch/" in u:
            a, e, g = map(int, re.match(r"bytes (\d+)-(\d+)/(\d+)", q.headers["content-range"]).groups()); assert a == len(s.teil) and (e + 1 == g or (e + 1 - a) % 327680 == 0)
            s.teil += q.post_data_buffer; s.sitzung += 1
            if len(s.teil) < g: return r.fulfill(status=202, headers=H, content_type="application/json", body="{}")
            s.neu(s.teil); s.puts += 1; return r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(s.item()))
        if q.method == "PUT":
            if s.vor_put: f = s.vor_put; s.vor_put = None; f()
            if s.modus == "offen": return r.fulfill(status=423, headers=H, body="{}")
            if q.headers.get("if-match") != s.item()["eTag"]: return r.fulfill(status=412, headers=H, content_type="application/json", body='{"error":{"code":"notAllowed","message":"ETag does not match current item\'s value"}}')
            s.neu(q.post_data_buffer); s.puts += 1; return r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(s.item()))
        if u.endswith("/driveItem"): return r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(s.item()))
        s.gets += 1; return r.fulfill(status=200, headers=H, content_type="application/octet-stream", body=s.b)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    # ---- 1. echte Dateien, zufällige Änderungen ----
    ctx = b.new_context(service_workers="block"); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(PAGES["Josua"]); pg.wait_for_timeout(700); gut = []; schlecht = []
    for i, s in enumerate(SLUGS):
        for seed in (range(1, 13) if VIELE else (1 + i % 5, 11 + i % 7)):
            r = pg.evaluate(FUZZ, [s, seed, 6]); (gut if r.get("gleich") or r.get("n") == 0 else schlecht).append((s, seed, r.get("log"), r.get("fehler"), r.get("wo")))
    ok(not schlecht, f"{len(gut)} Mal zufällig geändert, ins Word geschrieben und zurückgelesen: gleich. Falsch: {json.dumps(schlecht[:2], ensure_ascii=False)[:600]}")
    # unverändert heisst: keine neue Datei, und unberührte Teile bleiben Byte für Byte
    r = pg.evaluate("""async()=>{const f=await fetch('/pflanzenwerk/topfen/topfen.docx').then(r=>r.arrayBuffer()),w=await pwUmwandeln(new File([f],'x.docx'),true),D=h=>new DOMParser().parseFromString('<body>'+h+'</body>','text/html').body,v=D(w.html),n=D(w.html);
      const a=await PKWord.schreiben(f,null,v,n);const x=[...n.querySelectorAll('p')].find(e=>e.textContent.length>40);x.firstChild.textContent=x.firstChild.textContent+' Zusatz';const b=await PKWord.schreiben(f,null,v,n);
      const A=PKWord.zipLesen(f),B=PKWord.zipLesen(b.buf);return [a.buf,b.geaendert,A.length,B.length,A.filter(z=>{const y=B.find(q=>q.name===z.name);return !y||y.crc!==z.crc}).map(z=>z.name)]}""")
    ok(r == [None, 1, r[2], r[2], ["word/document.xml"]], f"nichts geändert: keine Datei; ein Absatz geändert: nur der Text der Datei ist anders {r}")
    # ---- 2. Word und Seite gleichzeitig ----
    r = pg.evaluate("""async()=>{const f=await fetch('/pflanzenwerk/topfen/topfen.docx').then(r=>r.arrayBuffer()),D=h=>new DOMParser().parseFromString('<body>'+h+'</body>','text/html').body,w=await pwUmwandeln(new File([f],'x.docx'),true);
      const v=D(w.html),word=D(w.html),seite=D(w.html),P=x=>[...x.querySelectorAll('p')].filter(e=>e.textContent.length>40);
      P(word)[0].firstChild.textContent='IMWORD '+P(word)[0].firstChild.textContent;P(word)[2].remove();const neu=word.createElement?0:document.createElement('p');neu.textContent='Neuer Absatz aus dem Word.';P(word)[4].after(neu);
      P(seite)[0].append(' AUFDERSEITE');P(seite)[1].firstChild.textContent+=' auch hier';const n2=document.createElement('p');n2.textContent='Neuer Absatz von der Seite.';P(seite)[4].after(n2);
      const j=(await PKWord.schreiben(f,null,v,word)).buf,m=await PKWord.schreiben(f,j.buffer,v,seite),e=await pwUmwandeln(new File([m.buf],'x.docx'),true);
      const T=e.html.replace(/<img[^>]*>/g,'');const weg=P(v)[2].textContent.slice(0,40);return [/IMWORD[^<]*AUFDERSEITE/.test(D(T).textContent),T.includes('auch hier'),T.includes('Neuer Absatz aus dem Word.'),T.includes('Neuer Absatz von der Seite.'),!D(T).textContent.includes(weg)]}""")
    ok(r == [True] * 5, f"Word und Seite gleichzeitig geändert: beides ist drin {r}")
    ok(not errs, f"keine JS-Fehler {errs[:2]}"); ctx.close()
    # ---- 3. Ganzer Ablauf mit nachgebautem OneDrive ----
    ORIG = (pfade.JOSUA / "pflanzenwerk/topfen/topfen.docx").read_bytes(); LINK = "https://1drv.ms/w/c/abc/LESEN?e=1"; LINK2 = "https://1drv.ms/w/c/abc/SCHREIB?e=2"
    for name in ("Josua", "Nuria"):
      for w in (390, 1280):
        n = f"{name} {w}:"; ctx = b.new_context(service_workers="block", viewport={"width": w, "height": 860}, accept_downloads=True); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200])); od = OneDrive(ORIG)
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else od.route(r) if re.search(r"svc\.ms|microsoftpersonalcontent|api\.onedrive", r.request.url) else r.abort())
        pg.add_init_script("""if(!localStorage.getItem('pk:pw'))localStorage.setItem('pk:pw',JSON.stringify({p:{},d:{etest1234:{name:'Topfen Test',herkunft:'Lerndoku',own:1,t:0,od:%s}}}));localStorage.setItem('pk:tut','1')""" % json.dumps(LINK2 if w == 1280 else LINK))
        pg.goto(PAGES[name]); pg.wait_for_timeout(900)
        text = lambda: pg.inner_text("#pwInhalt"); msg = lambda: pg.inner_text("#pwMsg")
        oeffnen = lambda: (pg.evaluate("async()=>{await pwOpen();await pwDoku('etest1234')}"), pg.wait_for_timeout(400))
        oeffnen(); pg.wait_for_function("()=>/Mit Word verbunden/.test(document.getElementById('pwInhalt').textContent)", timeout=9000)
        ok("Du kannst hier oder im Word bearbeiten" in text() and pg.is_visible("#pwBearb") and pg.is_visible("#pwInWord"), f"{n} verbundene Lerndoku zeigt das Word, «Bearbeiten» und «In Word öffnen» sind da")
        # nochmals öffnen: Datei wird nicht nochmals geladen
        g = od.gets; oeffnen(); pg.wait_for_function("()=>/Mit Word verbunden/.test(document.getElementById('pwInhalt').textContent)", timeout=9000); ok(od.gets == g, f"{n} unveränderte Datei wird nicht nochmals geladen")
        if w == 390:   # Link nur zum Anzeigen: Kasten mit drei Schritten, dann geht es gleich los
            od.recht = False; pg.evaluate("()=>{for(const k in PWodC)delete PWodC[k]}"); pg.click("#pwBearb"); pg.wait_for_selector("#pwRecht", timeout=9000)
            ok("Kann bearbeiten" in pg.inner_text("#pwRecht") and not pg.evaluate("()=>PWC.edit"), f"{n} Link nur zum Anzeigen: Anleitung statt Fehler")
            pg.fill("#pwRechtLink", LINK); pg.click("#pwRechtOk"); pg.wait_for_function("()=>/darf nur anzeigen/.test(document.getElementById('pwRechtMsg').textContent)", timeout=9000)
            pg.fill("#pwRechtLink", "https://example.com/x"); pg.click("#pwRechtOk"); pg.wait_for_function("()=>/kein Link von OneDrive/.test(document.getElementById('pwRechtMsg').textContent)", timeout=9000)
            pg.fill("#pwRechtLink", LINK2); pg.click("#pwRechtOk"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); od.recht = True
            ok(pg.evaluate("()=>pwLoad().d.etest1234.od") == LINK2, f"{n} neuer Link gespeichert, Bearbeiten geht gleich los")
        else:
            pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000)
        tippen = lambda s: pg.evaluate("""s=>{const e=[...document.querySelectorAll('#pwInhalt p')].find(x=>x.textContent.length>40),r=document.createRange();r.selectNodeContents(e);r.collapse(false);const q=getSelection();q.removeAllRanges();q.addRange(r);document.getElementById('pwInhalt').focus();q.removeAllRanges();q.addRange(r);document.execCommand('insertText',false,s)}""", s)
        fertig = lambda: pg.wait_for_function("()=>PWC&&!PWC.edit&&/Mit Word verbunden|Noch nicht im Word/.test(document.getElementById('pwInhalt').textContent)", timeout=20000)
        # speichern
        tippen(" ERSTENS"); pg.click("#pwSpeichern"); fertig()
        ok(od.puts == 1 and "ERSTENS" in docx_text(od.b) and "Gespeichert, auch im Word." in msg() and "ERSTENS" in text(), f"{n} gespeichert und steht im Word: {msg()}")
        # Word wird gerade im falschen Moment geändert: 412, dann beides drin
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" ZWEITENS")
        od.vor_put = lambda: od.neu(word_aendert(od.b, "ERSTENS", "ERSTENS VOMWORD")); pg.click("#pwSpeichern"); fertig(); t = docx_text(od.b)
        ok("VOMWORD" in t and "ZWEITENS" in t and "jetzt ist beides drin" in msg(), f"{n} gleichzeitig im Word geändert: beides drin ({msg()})")
        # Datei ist in Word offen: bleibt auf dem Gerät, wird nachgeholt
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" DRITTENS"); od.modus = "offen"; pg.click("#pwSpeichern"); fertig()
        ok("Noch nicht im Word" in text() and "in Word offen" in text() and "DRITTENS" in text() and "DRITTENS" not in docx_text(od.b), f"{n} Datei offen: Änderung bleibt sichtbar und wartet")
        pg.reload(); pg.wait_for_timeout(900); oeffnen(); pg.wait_for_timeout(500); ok("Noch nicht im Word" in text() and "DRITTENS" in text(), f"{n} auch nach dem Neuladen noch da")
        with pg.expect_download() as dl: pg.click("#pwOffenDatei")
        ok("DRITTENS" in docx_text(open(dl.value.path(), "rb").read()), f"{n} Word-Datei mit der Änderung herunterladen")
        ok("Wird ins Word" not in msg(), f"{n} keine Meldung «Wird ins Word geschrieben», die stehen bleibt")
        od.modus = ""; pg.wait_for_function("()=>/Mit Word verbunden/.test(document.getElementById('pwInhalt').textContent)", timeout=16000)   # Word geschlossen: ohne Zutun, nach spätestens 10 Sekunden
        ok("DRITTENS" in docx_text(od.b) and "DRITTENS" in text(), f"{n} von selber nachgeholt")
        # ohne Internet
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" VIERTENS"); od.modus = "weg"; pg.click("#pwSpeichern"); fertig(); ok("Noch nicht im Word" in text() and "VIERTENS" in text(), f"{n} ohne Internet: bleibt auf dem Gerät")
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" FUENFTENS"); pg.click("#pwSpeichern"); fertig(); od.modus = ""; pg.click("#pwOffenJetzt"); pg.wait_for_function("()=>/Mit Word verbunden/.test(document.getElementById('pwInhalt').textContent)", timeout=15000)
        t = docx_text(od.b); ok("VIERTENS FUENFTENS" in t and t.count("ERSTENS") == 1, f"{n} danach weitergeschrieben und beides nachgeholt")
        # Entwurf, während sich das Word ändert
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" ENTWURF"); pg.evaluate("()=>pwGeaendert()"); pg.wait_for_timeout(1900); od.neu(word_aendert(od.b, "VOMWORD", "VOMWORD2")); pg.reload(); pg.wait_for_timeout(900); oeffnen(); pg.wait_for_function("()=>/Mit Word verbunden/.test(document.getElementById('pwInhalt').textContent)", timeout=9000)
        pg.click("#pwBearb"); pg.wait_for_selector("#pwEntwurfHer:visible", timeout=9000); pg.click("#pwEntwurfHer"); pg.click("#pwSpeichern"); fertig(); t = docx_text(od.b); ok("ENTWURF" in t and "VOMWORD2" in t, f"{n} Entwurf wiederhergestellt, Änderung aus dem Word bleibt")
        # die Lerndoku bleibt offen und man ändert im Word: die Seite merkt es von selber (29.12.: Josua musste dafür den Tab neu öffnen)
        pg.wait_for_function("()=>PWC&&PWC.stand&&!PWC.edit", timeout=9000); pg.evaluate("()=>{const e=[...document.querySelectorAll('#pwInhalt h2')][3];e.scrollIntoView({block:'start'})}"); pg.wait_for_timeout(200)
        lage = "()=>{const e=[...document.querySelectorAll('#pwInhalt h2')][3];return [e.textContent.trim(),Math.round(e.getBoundingClientRect().top)]}"; l0 = pg.evaluate(lage); g0 = od.gets
        od.neu(word_aendert(od.b, "VOMWORD2", "VONSELBER")); pg.wait_for_function("()=>/VONSELBER/.test(document.getElementById('pwInhalt').textContent)", timeout=12000); pg.wait_for_timeout(300); l1 = pg.evaluate(lage)
        ok("VOMWORD2" not in text() and l0[0] == l1[0] and abs(l0[1] - l1[1]) <= 3, f"{n} im Word geändert, Seite bleibt offen: erscheint von selber, gleiche Stelle im Fenster {l0} {l1}")
        ok(pg.locator("#pwInhalt .pw-neu").count() >= 1 and all("VONSELBER" in x for x in pg.locator("#pwInhalt .pw-neu").all_inner_texts()), f"{n} das Geänderte ist kurz angestrichen")
        r = pg.evaluate("()=>{const t=document.getElementById('toast'),b=t.getBoundingClientRect(),c=getComputedStyle(t);return [t.matches(':popover-open'),!t.hidden,b.top>0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth,b.height<120,c.borderTopWidth,t.textContent]}"); ok(r[:4] == [True] * 4 and r[4] == "0px" and "neuen Stand" in r[5], f"{n} die Meldung liegt vor dem Fenster, nicht dahinter {r}")
        g1 = od.gets; pg.wait_for_timeout(6500); ok(od.gets == g1, f"{n} nichts geändert: die Datei wird nicht nochmals geladen")
        pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); ok("pw-neu" not in pg.inner_html("#pwInhalt"), f"{n} keine Markierung im Text"); tippen(" BEIMSCHREIBEN"); od.neu(word_aendert(od.b, "VONSELBER", "VONSELBER2")); pg.wait_for_timeout(6500); ok("BEIMSCHREIBEN" in text() and "VONSELBER2" not in text(), f"{n} beim Schreiben wird nichts ersetzt")
        pg.click("#pwSpeichern"); fertig(); t = docx_text(od.b); ok("BEIMSCHREIBEN" in t and "VONSELBER2" in t and "VONSELBER2" in text(), f"{n} nach dem Speichern ist beides drin")
        pg.evaluate("()=>pwBox().close()"); a0 = pg.evaluate("performance.getEntriesByType('resource').length"); pg.wait_for_timeout(6500); ok(pg.evaluate("performance.getEntriesByType('resource').length") - a0 <= 1, f"{n} Fenster zu: die Seite fragt nicht mehr nach"); oeffnen(); pg.wait_for_function("()=>PWC&&PWC.stand", timeout=9000)
        # nichts geändert, verwerfen, abbrechen
        z = od.puts; pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); pg.click("#pwSpeichern"); fertig(); ok(od.puts == z and "nichts zu ändern" in msg(), f"{n} nichts geändert: nichts geschrieben")
        # grosse Datei: in Stücken hochladen
        if w == 1280:
            z2 = zipfile.ZipFile(io.BytesIO(od.b)); a2 = io.BytesIO()
            with zipfile.ZipFile(a2, "w", zipfile.ZIP_DEFLATED) as o2:
                for i in z2.infolist(): o2.writestr(i.filename, z2.read(i.filename))
                o2.writestr("word/media/gross.jpg", os.urandom(5_000_000))
            od.neu(a2.getvalue()); oeffnen(); pg.wait_for_timeout(600); pg.click("#pwBearb"); pg.wait_for_function("()=>PWC&&PWC.edit", timeout=9000); tippen(" GROSS"); pg.click("#pwSpeichern"); fertig()
            ok("GROSS" in docx_text(od.b) and od.sitzung == 2 and len(od.b) > 5_000_000, f"{n} grosse Datei in {od.sitzung} Stücken gespeichert")
        with pg.expect_download() as dl: pfade.mehr(pg, "#pwWord")
        ok(open(dl.value.path(), "rb").read() == od.b, f"{n} «Word herunterladen» gibt die echte Datei")
        # auf der Seite geänderte Lerndoku verbinden: zuerst warnen, sonst wäre die eigene Version plötzlich weg
        pg.evaluate("async()=>{const o=pwLoad();o.d.e9verb={name:'Verbinden Test',herkunft:'Lerndoku',own:1,t:7};await pwIdbPut({id:'e9verb',html:'<h2>1. Nur hier</h2><p>Das steht nur auf der Seite und nicht im Word.</p>',text:'',t:7,name:'x'});pwSave(o);await pwOpen('e9verb')}")
        pg.fill("#pwOd", LINK); pg.click("#pwOdOk"); pg.wait_for_function("()=>/verschieden/.test(document.getElementById('pwOdMsg').textContent)", timeout=9000)
        ok(pg.evaluate("!pwLoad().d.e9verb.od") and "Das steht nur auf der Seite" in pg.inner_text("#pwInhalt") and "Trotzdem" in pg.inner_text("#pwOdOk"), f"{n} Seite und Word sind verschieden: fragt zuerst nach")
        pg.click("#pwOdOk"); pg.wait_for_function("()=>/^Verbunden/.test((document.getElementById('pwMsg')||{}).textContent||'')", timeout=9000); pg.wait_for_function("()=>document.getElementById('pwInhalt').textContent.includes('Einleitung')", timeout=9000)
        ok(pg.evaluate("pwLoad().d.e9verb.od") == LINK and pg.evaluate("async()=>(await pwVerAlle('e9verb')).length") >= 1, f"{n} zweiter Tipp verbindet, die eigene Version bleibt bei den älteren Versionen")
        ok(pg.evaluate("()=>document.getElementById('pwBox').scrollWidth<=document.getElementById('pwBox').clientWidth+1") and not errs, f"{n} nichts ragt hinaus, keine JS-Fehler {errs[:2]}")
        ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"FEHLER {fails}"); sys.exit(1 if fails else 0)
