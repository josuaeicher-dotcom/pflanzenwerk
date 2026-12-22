"""Oeschberg-Liste (alle Pflanzen der offiziellen Listen, getrennt von der eigenen Liste, einzelne per Schieber holen), fertige Steckbriefe, Merkmale beim Lernen. Beide Seiten.
Aufruf: python3 werkzeug/test/t_amtlich.py"""
import json, re, sys
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9173, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
OHNE = {"kat": False}
def route(r):
    u = r.request.url
    if u.endswith("/katalog.json") and OHNE["kat"]: return r.abort()
    return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
STAND = "()=>{const s=ljStand('1');return {n:s.E.length,da:s.da,alle:ALL.filter(p=>!p.deleted).length}}"
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for breite in (390, 1280):
        w = f"{name} {breite}px:"
        OHNE["kat"] = False
        ctx = b.new_context(service_workers="block", viewport={"width": breite, "height": 860}, timezone_id="Europe/Zurich"); ctx.add_init_script("window.OE_AN=true")   # die Oeschberg-Liste ist zurzeit ausgeschaltet, der Test schaltet sie ein
        ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(800)
        DAZU = "async L=>{const b=document.createElement('button');document.body.append(b);await katKnopf(L,b);b.remove()}"   # wie ein Tipp auf «Dazu» in der Suche
        if breite == 390:
            # ---- Daten
            r = pg.evaluate("""async()=>{const K=await katLaden(),O=LJ.flatMap(l=>l.G.flatMap(g=>g.N)),n=O.map(ljNorm),T=s=>/ß|\\u00a0|  |^\\s|\\s$/.test(s);
              const N1=new Set(ljListe('1').G.flatMap(g=>g.N).map(ljNorm));
              const OL=oeListe();return {l1:ljStand('1').E.length,lz:ljStand('z').E.length,ls:ljStand('s').E.length,lg:LJ.map(l=>l.k).join(),oe:OL.length,oeids:new Set(OL.map(p=>p.id)).size,namen:new Set(n).size,
                oefehlt:LJ.flatMap(l=>l.G.flatMap(g=>g.N.filter(o=>!OL.some(p=>(ljNorm(p.la)===ljNorm(o)||ljNorm(p.oe.o)===ljNorm(o))&&p.oe.L.includes(l.k))))),
                doppelt:LJ.flatMap(l=>{const m=l.G.flatMap(g=>g.N).map(ljNorm);return m.filter((x,i)=>m.indexOf(x)!==i||l.k!=='1'&&N1.has(x))}),
                gleich:Object.entries(LJ_GLEICH).filter(([o,L])=>!n.includes(ljNorm(o))||!L.length).map(x=>x[0]),kv:K.h===KAT_V&&K.h.length===10,ohne:O.filter(o=>!K.M.has(ljNorm(o))),
                kat:K.L.length,erk:K.L.filter(c=>!c.erk||c.erk.length<30||c.erk.length>190).map(c=>c.la),leer:K.L.filter(c=>!c.de&&!/kein gebräuchlicher deutscher Name/.test(c.bes)||!c.fam||!c.typ||!c.hoehe||!c.laub||!c.boden||!c.verw||!/^[SHA]{1,3}$/.test(c.st)).map(c=>c.la),
                typ:K.L.filter(c=>!TYPEN.includes(c.typ)).map(c=>c.la),schreib:K.L.filter(c=>[c.la,c.de,c.fam,c.hoehe,c.laub,c.boden,c.verw,c.bes,c.erk,...c.syn].some(T)).map(c=>c.la),
                ids:new Set(K.L.map(c=>c.id)).size,base:ALL.filter(p=>!p.erk).map(p=>p.la),x:/<|>/.test(JSON.stringify(K.L))}}""")
            ok([r["l1"], r["lz"], r["ls"], r["lg"]] == [160, 258, 463, "1,z,s"] and not r["doppelt"], f"{w} offizielle Listen vollständig (1. Lehrjahr {r['l1']}, Zierpflanzen {r['lz']}, Stauden {r['ls']}), kein Landschaftsbau, nichts doppelt {r['doppelt'][:3]}")
            ok(r["oe"] == r["oeids"] == r["namen"] == 819 and not r["oefehlt"], f"{w} Oeschberg-Liste: {r['oe']} Pflanzen, jede genau einmal, keine fehlt {r['oefehlt'][:3]}")
            ok(not r["gleich"] and r["kv"], f"{w} keine Zuordnung ins Leere, Stand des Katalogs passt {r['gleich'][:3]}")
            ok(not r["ohne"], f"{w} jede offizielle Pflanze hat einen fertigen Steckbrief {r['ohne'][:3]}")
            ok(r["kat"] >= 1005 and r["ids"] == r["kat"] and not r["leer"] and not r["typ"], f"{w} {r['kat']} Steckbriefe, alle Pflichtfelder ausgefüllt {r['leer'][:3]} {r['typ'][:3]}")
            ok(not r["erk"] and not r["base"], f"{w} überall Merkmale (30–190 Zeichen) {r['erk'][:3]} {r['base'][:3]}")
            ok(not r["schreib"] and not r["x"], f"{w} kein ß, keine doppelten Leerzeichen, kein HTML {r['schreib'][:3]}")
        # ---- Normaler Link: nur die eigenen Pflanzen, dazu ein Knopf «Oeschberg-Liste»
        v = pg.evaluate(STAND); vorher = pg.evaluate("JSON.stringify([ALL,localStorage.getItem('pk:ov')||'{}'])"); Z = lambda: pg.inner_text("#count")
        ok(Z() == f"{v['alle']} von {v['alle']} Pflanzen" and pg.locator("#oeBtn").is_visible() and pg.locator("#oeBand,#oeBar").evaluate_all("L=>L.every(e=>e.hidden)") and pg.evaluate("location.hash") == "" and pg.locator('#list [data-act="oe"]').count() == 0, f"{w} normaler Link: nur die eigenen {v['alle']} Pflanzen")
        pg.evaluate("()=>{$('q').value='acer';$('q').dispatchEvent(new Event('input'))}"); pg.wait_for_timeout(150); eig = Z()
        ok("katneu" not in pg.inner_html("#list"), f"{w} Suche in der eigenen Liste: nichts von Oeschberg dazwischen ({eig})")
        # ---- öffnen
        pg.click("#oeBtn"); pg.wait_for_function("document.querySelectorAll('#list .p').length>800"); pg.wait_for_timeout(150)
        r = pg.evaluate("()=>{const L=oeListe(),b=$('oeBand').getBoundingClientRect();return {n:L.length,hab:L.filter(p=>p.oe.hab).length,gl:L.filter(p=>p.oe.gl).length,hash:location.hash,top:Math.round(b.top),weg:['tools','pdt','planBar'].every(i=>getComputedStyle($(i)).display==='none'),an:$('oeBtn').getAttribute('aria-pressed'),fokus:document.activeElement.id,q:$('q').value,labels:document.querySelectorAll('#list .oes.hab').length,sw:document.querySelectorAll('#list [data-act=\"oe\"]').length,x:/undefined|NaN/.test($('oeBand').textContent)}}")
        ok(Z() == "819 von 819 Pflanzen" and r["hash"] == "#oeschberg" and r["weg"] and r["an"] == "true" and r["fokus"] == "oeT" and r["q"] == "" and 0 <= r["top"] <= 90 and not r["x"], f"{w} Knopf öffnet die Oeschberg-Liste mit allen 819 {r}")
        ok(f"{r['hab']} davon hast du schon" in pg.inner_text("#oeBand") and r["labels"] == r["hab"] and r["sw"] == 819 - r["gl"], f"{w} {r['hab']} sind mit «Hast du schon» angeschrieben, die anderen haben einen Schieber")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), f"{w} nichts steht über")
        # ---- Filter und Suche
        kn = lambda a, v: pg.click(f'#oeBand [data-oe="{a}"][data-v="{v}"]')
        kn("da", "d"); pg.wait_for_timeout(120); ok(Z() == f"{r['hab']} von 819 Pflanzen" and pg.evaluate("document.activeElement.dataset.v") == "d", f"{w} «Hast du»: {Z()}, Fokus bleibt")
        kn("da", "f"); pg.wait_for_timeout(120); ok(Z() == f"{819 - r['hab']} von 819 Pflanzen" and pg.locator("#list .oes.hab").count() == 0, f"{w} «Hast du nicht»: {Z()}")
        kn("da", ""); kn("k", "1"); pg.wait_for_timeout(120); ok(Z() == "160 von 819 Pflanzen", f"{w} nur 1. Lehrjahr: {Z()}")
        kn("k", "z"); pg.wait_for_timeout(120); ok(Z() == f"{160 + 258} von 819 Pflanzen", f"{w} dazu Zierpflanzen: {Z()}")
        kn("k", "1"); kn("k", "z"); pg.fill("#q", "ahorn"); pg.wait_for_timeout(200)
        ok(pg.locator("#list .p").count() >= 6 and pg.evaluate("[...document.querySelectorAll('#list .p .la')].every(x=>/^Acer|acerina/.test(x.textContent))"), f"{w} suchen «ahorn»: {Z()}, kein «cornutA HORNveilchen»")
        pg.fill("#q", "xyzq"); pg.wait_for_timeout(200); ok("Keine Pflanze gefunden" in pg.inner_text("#list") and pg.locator("#list .katneu").count() == 0, f"{w} Unsinn gesucht: klare Meldung"); pg.fill("#q", ""); pg.wait_for_timeout(200)
        # die Zahlen an den Filtern werden erst gerechnet, wenn das Feld offen ist; lange Listen kommen in Portionen (listeFertig zeichnet den Rest sofort)
        r2 = pg.evaluate("()=>{const zu=$('filters').hidden;if(zu)$('fbtn').click();const c=document.querySelector('#fTyp .chip[data-v=\"Baum\"]'),n=+c.querySelector('.n').textContent,z=()=>{listeFertig();return document.querySelectorAll('#list .p').length};c.click();const g=z(),f=[...$('fFam').options].length;$('reset').click();const r=[n,g,f,z()];if(zu)$('fbtn').click();return r}")
        ok(r2[0] == r2[1] > 10 and r2[2] > 90 and r2[3] == 819, f"{w} die normalen Filter gelten auch hier: Baum {r2[0]}, {r2[2] - 1} Familien")
        # ---- Karte einer Pflanze, die man nicht hat
        o = pg.evaluate("()=>{const p=oeListe().find(p=>!p.oe.hab&&p.typ==='Staude');return p.oe.o}")
        karte = pg.locator("#list .p").nth(pg.evaluate("o=>{listeFertig();return [...document.querySelectorAll('#list .p')].findIndex(x=>x.dataset.oe===o)}", o)); karte.locator(".head").click(); pg.wait_for_timeout(200)
        t = karte.inner_text(); ok("Merkmale" in t and "Oeschberg-Liste" in t and "Bearbeiten" not in t and "Löschen" not in t and "Stimmt etwas nicht" not in t and "Eigenes Foto" not in t, f"{w} Steckbrief von {o}: alles da, nichts zum Bearbeiten")
        # ---- alles ausser den Schiebern drücken: an der eigenen Liste ändert sich nichts
        n = pg.evaluate("""()=>{let n=0;const B=[...document.querySelectorAll('#oeBand button,.bar button,#filters button,#vpanel button')].filter(b=>b.id!=='oeZu'&&b.dataset.oe!=='lern');for(const b of B){if(b.isConnected){b.click();n++}}
          for(const p of [...document.querySelectorAll('#list .p')].slice(0,12))for(const b of p.querySelectorAll('button:not([data-act="oe"]):not([data-act="edit"]):not([data-act="share"]):not([data-act="melden"])')){b.click();n++}$('reset').click();$('vAll').click();$('filters').hidden=true;$('vpanel').hidden=true;return n}"""); pg.wait_for_timeout(150)
        ok(n > 80 and pg.evaluate("JSON.stringify([ALL,localStorage.getItem('pk:ov')||'{}'])") == vorher, f"{w} {n} Knöpfe gedrückt: die eigene Liste ist genau gleich geblieben ({v['alle']} Pflanzen)")
        # ---- Schieber: holen, Rückgängig, wieder holen, wieder herausnehmen
        sch = lambda o: pg.locator("#list .p").nth(pg.evaluate("o=>{listeFertig();return [...document.querySelectorAll('#list .p')].findIndex(x=>x.dataset.oe===o)}", o)).locator('[data-act="oe"]')
        ok(sch(o).get_attribute("role") == "switch" and sch(o).get_attribute("aria-checked") == "false" and o in sch(o).get_attribute("aria-label"), f"{w} Schieber ist für Vorlesehilfen angeschrieben")
        sch(o).click(); pg.wait_for_timeout(250); v2 = pg.evaluate(STAND)
        ok(v2["alle"] == v["alle"] + 1 and sch(o).get_attribute("aria-checked") == "true" and pg.evaluate("document.activeElement.dataset.act") == "oe" and "in deiner Liste" in pg.inner_text("#toast"), f"{w} Schieber an: eine Pflanze mehr {v2}")
        q = pg.evaluate("o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o)&&!p.deleted);return p&&[p.base,p.erk.length>20,!!p.fam,p.typs.length>0,JSON.stringify(JSON.parse(localStorage.getItem('pk:ov'))[p.id])]}", o)
        ok(q and q[0] is False and q[1] and q[2] and q[3] and q[4].startswith('{"kat":"') and len(q[4]) < 90, f"{w} mit vollem Steckbrief da, gespeichert nur als Verweis {q}")
        ok("Lerne ich noch: 1" in pg.inner_text("#oeBand"), f"{w} oben steht «Lerne ich noch: 1»")
        pg.click("#toast .tbtn"); pg.wait_for_timeout(300); ok(pg.evaluate(STAND) == v and sch(o).get_attribute("aria-checked") == "false" and "Lerne ich noch" not in pg.inner_text("#oeBand"), f"{w} «Rückgängig» nimmt sie wieder weg")
        sch(o).click(); pg.wait_for_timeout(200); sch(o).click(); pg.wait_for_timeout(250); ok(pg.evaluate("JSON.stringify([ALL,localStorage.getItem('pk:ov')||'{}'])") == vorher, f"{w} Schieber wieder aus: alles genau wie vorher, nichts bleibt zurück")
        # mit eigener Merkhilfe: herausnehmen legt sie zu den Gelöschten, wieder holen bringt die Merkhilfe zurück
        sch(o).click(); pg.wait_for_timeout(200); pg.evaluate("async o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o));await writeDoc(p.id,Object.assign({},OV.get(p.id),{merk:'meins'}),'x');render()}", o); sch(o).click(); pg.wait_for_timeout(200)
        a = pg.evaluate("o=>ALL.filter(p=>ljNorm(p.la)===ljNorm(o)).map(p=>[!!p.deleted,p.merk])", o); sch(o).click(); pg.wait_for_timeout(200); b2 = pg.evaluate("o=>ALL.filter(p=>ljNorm(p.la)===ljNorm(o)).map(p=>[!!p.deleted,p.merk])", o)
        ok(a == [[True, "meins"]] and b2 == [[False, "meins"]], f"{w} eigene Merkhilfe geht beim Herausnehmen nicht verloren {a} {b2}")
        # ähnliche Pflanze unter anderem Namen: angeschrieben, und diese lässt sich trotzdem holen
        r = pg.evaluate("()=>{const p=oeListe().find(p=>p.oe.hab&&!p.oe.gl);return p&&[p.oe.o,p.oe.hab.la]}")
        i = pg.evaluate("o=>{listeFertig();return [...document.querySelectorAll('#list .p')].findIndex(x=>x.dataset.oe===o)}", r[0]); t = pg.locator("#list .p").nth(i).text_content(); ok("Hast du als " + r[1] in t and "Diese auch" in t, f"{w} gleiche Pflanze unter anderem Namen: {r}")
        # ---- zurück: eigene Liste mit Marke, Filter, eigener Liste zum Lernen
        pg.click("#oeZu"); pg.wait_for_timeout(350)
        ok(Z() == f"{v['alle'] + 1} von {v['alle'] + 1} Pflanzen" and pg.evaluate("location.hash") == "" and pg.locator("#pdt").is_visible() and pg.locator("#list .pill.lern").count() == 1 and pg.evaluate("document.activeElement.id") == "oeBtn", f"{w} zurück: eigene Liste, die geholte ist mit «lerne ich noch» angeschrieben")
        pg.evaluate("history.forward()"); pg.wait_for_timeout(400); ok(pg.evaluate("OE") and "819" in Z(), f"{w} Vorwärts-Taste öffnet sie wieder"); pg.evaluate("history.back()"); pg.wait_for_timeout(400); ok(not pg.evaluate("OE") and pg.evaluate("location.hash") == "", f"{w} Zurück-Taste schliesst sie")
        r = pg.evaluate("()=>{const c=document.querySelector('#fSp .chip[data-v=\"k\"]');const s=!c.hidden;c.click();const t=$('count').textContent;c.click();return [s,t]}"); ok(r[0] and r[1].startswith("1 von"), f"{w} Filter «lerne ich noch» {r}")
        pg.click("#listBtn"); pg.wait_for_timeout(150); ok("Lerne ich noch" in pg.inner_text("#lzCard .lis") and "1 Pflanze neu dazugekommen, noch nicht sicher" in pg.inner_text("#lzCard .lis"), f"{w} «Meine Listen»: Lerne ich noch, zuoberst")
        pg.click('#lzCard [data-lz="lgo"][data-v="amt-neu"]'); pg.wait_for_timeout(250); r = pg.evaluate("()=>[lzView,Lr.total,plantOf(Lr.cur.item.id).la]"); ok(r[0] == "run" and r[1] == 1 and pg.evaluate("([a,b])=>ljNorm(a)===ljNorm(b)", [r[2], o]), f"{w} «Lernen» fragt genau diese Pflanze {r}")
        pg.evaluate("o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o)&&!p.deleted);for(let i=0;i<3;i++)statPut(p.id,true,false);Lr=null;lSave();lzView='setup';lzClose()}", o); pg.wait_for_timeout(150)
        ok(pg.locator("#list .pill.lern").count() == 0 and pg.evaluate("amtListe('amt-neu').ids.length") == 0 and pg.evaluate("document.querySelector('#fSp .chip[data-v=\"k\"]').hidden"), f"{w} dreimal richtig: die Marke ist weg, sie gehört jetzt zu den Gekonnten")
        # ---- mit #oeschberg geöffnet, dann normaler Link
        pg.goto(url + "#oeschberg"); pg.reload(); pg.wait_for_function("document.querySelectorAll('#list .p').length>800"); ok(pg.evaluate("OE"), f"{w} Adresse mit #oeschberg öffnet sie direkt")
        pg.click("#oeZu"); pg.wait_for_timeout(300); ok(not pg.evaluate("OE") and pg.evaluate("location.hash") == "", f"{w} auch dann führt «Zu meinen Pflanzen» zurück")
        pg.goto(url + "?neu"); pg.wait_for_timeout(700); ok(not pg.evaluate("OE") and Z().startswith(str(v["alle"] + 1) + " von"), f"{w} normaler Link: wieder nur die eigenen")
        pg.click("#fortBtn"); pg.wait_for_timeout(200); ok(f"von {v['alle'] + 1} Pflanzen sicher" in pg.inner_text("#lzCard"), f"{w} «Fortschritt» zählt nur die eigenen Pflanzen"); pg.evaluate("lzClose()")
        # ---- mehrere auf einmal (Funktion dahinter): bleiben Verweise, ein Schritt zurück
        pg.evaluate("o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o));const x=JSON.parse(localStorage.getItem('pk:ov'));delete x[p.id];localStorage.setItem('pk:ov',JSON.stringify(x));localStorage.removeItem('pk:undo')}", o); pg.reload(); pg.wait_for_timeout(700)
        ALLE = "k=>ljStand(k).E.filter(e=>!e.p).map(e=>e.o)"
        ok(pg.evaluate(STAND) == v, f"{w} wieder am Anfang {pg.evaluate(STAND)}")
        pg.evaluate(DAZU, pg.evaluate(ALLE, "1")); pg.wait_for_timeout(500); v4 = pg.evaluate(STAND); fehl = 160 - v["da"]
        ok(v4["da"] == 160 and v4["alle"] == v["alle"] + fehl, f"{w} {fehl} auf einmal {v4}")
        pg.click("#toast .tbtn"); pg.wait_for_timeout(400); ok(pg.evaluate(STAND) == v, f"{w} ein Schritt zurück nimmt alle {fehl} weg")
        pg.evaluate(DAZU, pg.evaluate(ALLE, "1")); pg.wait_for_timeout(500)
        # neu geladen: noch da. Gelöschte kommen mit den eigenen Änderungen zurück
        pg.reload(); pg.wait_for_timeout(700); ok(pg.evaluate(STAND)["da"] == 160, f"{w} nach dem Neuladen noch da")
        r = pg.evaluate("""async o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o)),B=ALL.find(p=>p.base&&ljStand('1').ids.has(p.id)&&ljStand('1').E.some(e=>e.art==='='&&e.p.id===p.id));
          await writeDoc(p.id,Object.assign({},OV.get(p.id),{merk:'meins'}),'x');await writeDoc(p.id,Object.assign({},OV.get(p.id),{deleted:true}),'x');await writeDoc(B.id,{merk:'auch',deleted:true},'x');
          const a=ljStand('1').da,n=await katDazu([o,B.la]),z=x=>{const y=ALL.find(q=>q.id===x.id);return [!!y.deleted,y.merk]};return [a,n,ljStand('1').da,z(p),z(B),ALL.filter(q=>ljNorm(q.la)===ljNorm(o)).length,await katDazu([o,B.la])]}""", o)
        ok(r == [158, 2, 160, [False, "meins"], [False, "auch"], 1, 0], f"{w} Gelöschte kommen zurück, eigene Notiz bleibt, nichts doppelt {r}")
        # Lernen und Test mit den eigenen Pflanzen vom 1. Lehrjahr
        pg.evaluate("()=>{NOCH=new Set();listeLernen('amt-1')}"); pg.wait_for_timeout(300)
        r = pg.evaluate("()=>[lzView,Lr.total,[Lr.cur.item].concat(Lr.queue).every(x=>ljStand('1').ids.has(x.id)),[...LSEL]]")
        ok(r == ["run", 20, True, ["amt-1"]], f"{w} «1. Lehrjahr» lernen: 20 Pflanzen, alle aus der Liste {r}")
        pg.click('#lzCard [data-lz="pause"]')
        # Auswahl im Lernen: offizielle Liste steht als Chip da, Anzahl wählbar
        pg.evaluate("()=>{Lr=null;lSave()}"); pg.click("#lernBtn"); pg.wait_for_timeout(250)
        pg.evaluate("()=>{LC.scope='pick';lzRender()}"); pg.wait_for_timeout(100)
        ok(pg.locator('#lzCard [data-lz="plist"][aria-pressed="true"]').inner_text().startswith("1. Lehrjahr"), f"{w} die gewählte Liste ist angekreuzt")
        ok(pg.locator('#lzCard [data-lz="plist"][data-v="amt-1"]').count() == 1 and pg.locator('#lzCard [data-lz="ln"]').count() == 4, f"{w} im Lernen wählbar, mit «Wie viele auf einmal?»")
        pg.click('#lzCard [data-lz="ln"][data-v="10"]'); ok("(10 Pflanzen)" in pg.inner_text("#lzStart"), f"{w} 10 auf einmal")
        pg.click('#lzCard [data-lz="close"]')
        # ---- Filter und Steckbrief
        pg.evaluate("()=>{S.sp.add('1');render()}"); ok("160 von" in pg.inner_text("#count"), f"{w} Filter «1. Lehrjahr» {pg.inner_text('#count')}")
        pg.evaluate("()=>{S.sp.delete('1');render()}")
        ok(pg.evaluate("rowsOf(ljStand('1').E[0].p,()=>true).some(r=>r[0]==='Oeschberg-Liste'&&/1. Lehrjahr/.test(r[1]))"), f"{w} Steckbrief nennt die Liste und die Gruppe")
        # ---- Neue Pflanze: fertiger Steckbrief
        neu = pg.evaluate("()=>{const c=KAT?KAT.L:[];const x=c.filter(c=>!ljIndex().la.has(ljNorm(c.la)));return x.length?[x[0].id,x[0].la,x[0].de]:null}") or pg.evaluate("async()=>{const K=await katLaden(),x=K.L.filter(c=>!ljIndex().la.has(ljNorm(c.la)));return [x[0].id,x[0].la,x[0].de]}")
        pg.evaluate("openForm(null)"); pg.wait_for_timeout(200)
        ok(pg.locator("#katBox").is_hidden(), f"{w} neue Pflanze: ohne Eingabe keine Vorschläge")
        pg.fill("#f_merk", "Meine Eselsbrücke"); pg.fill("#f_la", neu[1][:6]); pg.wait_for_timeout(200)
        ok(pg.locator("#katBox [data-kat]").count() >= 1, f"{w} Vorschläge zu «{neu[1][:6]}»")
        pg.fill("#f_la", neu[1]); pg.wait_for_timeout(150); pg.click(f'#katBox [data-kat="{neu[0]}"]'); pg.wait_for_timeout(150)
        ok(pg.input_value("#f_de") == neu[2] and len(pg.input_value("#f_erk")) > 20 and pg.input_value("#f_merk") == "Meine Eselsbrücke" and pg.locator("#katBox").is_hidden(), f"{w} Antippen füllt alles aus, die eigene Merkhilfe bleibt")
        pg.click("#saveBtn"); pg.wait_for_timeout(300)
        ok(pg.evaluate("la=>ALL.filter(p=>p.la===la).map(p=>[p.de.length>0,p.erk.length>20,p.merk])", neu[1]) == [[True, True, "Meine Eselsbrücke"]], f"{w} gespeichert")
        pg.evaluate("openForm(null)"); pg.fill("#f_la", neu[1]); pg.wait_for_timeout(150)
        ok(pg.locator(f'#katBox [data-kat="{neu[0]}"]').count() == 0 and "gibt es schon" in pg.inner_text("#formMsg"), f"{w} was schon da ist, wird nicht nochmals angeboten"); pg.click("#cancelBtn")
        ok(pg.evaluate("(()=>{const t=$('toast').getBoundingClientRect(),b=$('cancelBtn').getBoundingClientRect();return $('toast').hidden||t.bottom<=b.top||t.top>=b.bottom})()"), f"{w} die Meldung verdeckt die Knöpfe des Formulars nicht")
        pg.click("#cancelBtn"); ok(pg.locator("#sheet").is_hidden(), f"{w} zweimal «Abbrechen» schliesst")
        # ---- Suche: nicht in der Liste, aber fertig
        neu2 = pg.evaluate("()=>{const x=KAT.L.filter(c=>!ljIndex().la.has(ljNorm(c.la)));return [x[0].la,x[0].de]}")
        pg.fill("#q", neu2[0]); pg.wait_for_timeout(300)
        ok(pg.locator("#list .katneu li").count() >= 1 and neu2[0] in pg.inner_text("#list .katneu") and "nicht in deiner Liste" in pg.inner_text("#list .empty"), f"{w} Suche ohne eigenen Treffer bietet «{neu2[0]}» an")
        pg.fill("#q", "a"); pg.fill("#q", pg.evaluate("ALL.find(p=>!p.deleted&&KAT.L.some(c=>c.la!==p.la&&!ljIndex().la.has(ljNorm(c.la))&&c.la.split(' ')[0]===p.la.split(' ')[0])).la.split(' ')[0]")); pg.wait_for_timeout(200)
        ok(pg.locator("#list .p").count() >= 1 and pg.locator("#list .katneu").count() == 0, f"{w} gibt es eigene Treffer, bleibt die Liste ohne Angebote ({pg.input_value('#q')})"); pg.fill("#q", neu2[0]); pg.wait_for_timeout(300)
        pg.locator("#list [data-katdazu]").first.click(); pg.wait_for_timeout(300)
        ok(pg.locator("#list .p").count() >= 1 and neu2[0] in pg.inner_text("#list .p"), f"{w} ein Tipp, und sie steht in der Liste")
        pg.fill("#q", "xyzqwer"); pg.wait_for_timeout(200); ok(pg.locator("#list .katneu").count() == 0 and "Keine Pflanze gefunden" in pg.inner_text("#list"), f"{w} Unsinn gesucht: nur die normale Meldung")
        pg.fill("#q", ""); pg.wait_for_timeout(150); ok(pg.locator("#list .katneu").count() == 0, f"{w} ohne Suche kein Kasten")
        # ---- Merkmale beim Lernen
        r = pg.evaluate("""()=>{const P=plantOf(ALL.find(p=>!p.deleted&&p.erk&&!verraet(p.erk,p)&&p.fam).id);LC.mode='la';Lr=lBuild({mode:'la',n:5,scope:'all',prio:'rand',ans:'type'},[P]);lNext();if(!lzOpen){lzOpen=true;$('lern').hidden=false;qzInert(true)}lzShow('run');
          const T=hintLevels(P,'la',new Set()).map(x=>x.k),q=[...document.querySelectorAll('#lzCard')].map(x=>x.textContent).join('');return [P.id,T,q.includes(P.erk)]}""")
        ok(r[1][:3] == ["typ", "fam", "erk"] and not r[2], f"{w} dritter Tipp sind die Merkmale, vorher stehen sie nirgends {r[1]}")
        pg.click('#lzCard [data-lz="skip"]'); pg.wait_for_timeout(150)
        ok("Daran erkennst du sie" in pg.inner_text("#lzCard .erk") and pg.locator("#lzCard .mini dt", has_text="Merkmale").count() == 0, f"{w} nach der Antwort gross da, im Steckbrief darunter nicht nochmals")
        pg.evaluate("()=>{S.show.delete('erk');lzRender()}"); ok(pg.locator("#lzCard .erk").count() == 0, f"{w} unter «Angaben» ausgeschaltet: weg"); pg.evaluate("()=>{S.show.add('erk')}")
        ok(pg.evaluate("[verraet('Hohe Kerze mit Sporn',{la:'Delphinium',de:'Rittersporn'}),verraet('Weisse Blüten, grosse Blätter',{la:'Abies alba',de:'Weisstanne'}),verraet('glockenförmige Blüten',{la:'Campanula',de:'Glockenblume'})]") == [True, False, True], f"{w} verrät der Text den Namen, kommt er nicht als Tipp")
        pg.evaluate("()=>{OV.set('neu-xss',{la:'Xus testus',de:'Test',typ:'Staude',erk:'<img src=x onerror=window.__x=1>'});merge();const e=document.createElement('div');e.innerHTML=erkBox(plantOf('neu-xss'));document.body.append(e)}"); pg.wait_for_timeout(100)
        ok(pg.evaluate("!window.__x&&plantOf('neu-xss').erk.includes('<img')"), f"{w} eigener Text wird nie als HTML gelesen")
        pg.evaluate("()=>{OV.delete('neu-xss');merge();Lr=null;lSave();lzClose()}")
        # ---- Hör-Modus liest die Merkmale vor, wenn man will
        r = pg.evaluate("""async()=>{const P=ALL.filter(p=>!p.deleted&&p.de&&p.erk).slice(0,1),S0=hSay,T0=window.setTimeout,aus=[];hSay=async t=>{aus.push(t)};window.setTimeout=(f,ms,...a)=>T0(f,Math.min(+ms||0,5),...a);
          const lauf=async an=>{aus.length=0;LC.mode='de';LC.hearErk=an;lcSave();if(!lzOpen){lzOpen=true;$('lern').hidden=false}hStart(P);await new Promise(r=>T0(r,400));hStop();return aus.join(' | ')};
          const a=await lauf(true),z=JSON.parse(localStorage.getItem('pk:lcfg')).hearErk,b=await lauf(false);hSay=S0;window.setTimeout=T0;lzShow('setup');LC.ans='hear';lzRender();const k=!!document.querySelector('input[name=lzHErk]');LC.ans='type';lcSave();lzClose();return [a.includes('Daran erkennst du sie: '+P[0].erk),z,b.includes('Daran erkennst'),k,a]}""")
        ok(r[:4] == [True, True, False, True], f"{w} Hör-Modus: Merkmale vorlesen ist wählbar und wird gemerkt {r if r[:4] != [True, True, False, True] else ''}")
        # ---- Speicher voll: Meldung, und die alten Daten bleiben
        r = pg.evaluate("""async()=>{const vor=localStorage.getItem('pk:ov'),n=ALL.length,P=Storage.prototype,s=P.setItem;P.setItem=function(k,v){if(k==='pk:ov')throw new DOMException('voll','QuotaExceededError');return s.call(this,k,v)};
          const x=KAT.L.filter(c=>!ljIndex().la.has(ljNorm(c.la)))[0];const b=document.createElement('button');document.body.append(b);await katKnopf([x.la],b);P.setItem=s;b.remove();return [localStorage.getItem('pk:ov')===vor,ALL.length===n,$('toast').textContent]}""")
        ok(r[0] and r[1] and "Speicher" in r[2], f"{w} Speicher voll: klare Meldung, nichts verloren {r}")
        pg.evaluate("lzClose()")
        # ---- ohne Internet
        OHNE["kat"] = True; pg.reload(); pg.wait_for_timeout(600); pg.click("#oeBtn"); pg.wait_for_timeout(400)
        ok("braucht sie Internet" in pg.inner_text("#list") and pg.locator("[data-oenochmal]").count() == 1, f"{w} ohne Internet: verständliche Meldung statt leerer Liste")
        OHNE["kat"] = False; pg.click("[data-oenochmal]"); pg.wait_for_function("document.querySelectorAll('#list .p').length>800"); ok("819" in Z(), f"{w} «Nochmals versuchen» holt sie"); pg.click("#oeZu"); pg.wait_for_timeout(200)
        ok(not errs, f"{w} keine JS-Fehler {errs}")
        ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
