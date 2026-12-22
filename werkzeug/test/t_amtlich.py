"""Offizielle Pflanzenlisten (1. Lehrjahr, Fachrichtung), fertige Steckbriefe zum Dazutun, Merkmale beim Lernen. Beide Seiten.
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
        ctx = b.new_context(service_workers="block", viewport={"width": breite, "height": 860}, timezone_id="Europe/Zurich"); ctx.route("**/*", route)
        ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2')")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(800)
        if breite == 390:
            # ---- Daten
            r = pg.evaluate("""async()=>{const K=await katLaden(),O=LJ.flatMap(l=>l.G.flatMap(g=>g.N)),n=O.map(ljNorm),T=s=>/ß|\\u00a0|  |^\\s|\\s$/.test(s);
              const N1=new Set(ljListe('1').G.flatMap(g=>g.N).map(ljNorm));
              return {l1:ljStand('1').E.length,lz:ljStand('z').E.length,ls:ljStand('s').E.length,lg:ljStand('g').E.length,
                doppelt:LJ.flatMap(l=>{const m=l.G.flatMap(g=>g.N).map(ljNorm);return m.filter((x,i)=>m.indexOf(x)!==i||l.k!=='1'&&N1.has(x))}),gross:LJ.flatMap(l=>l.G.filter(g=>g.N.length>110).map(g=>g.g)),
                gleich:Object.entries(LJ_GLEICH).filter(([o,L])=>!n.includes(ljNorm(o))||!L.length).map(x=>x[0]),kv:K.h===KAT_V&&K.h.length===10,ohne:O.filter(o=>!K.M.has(ljNorm(o))),
                kat:K.L.length,erk:K.L.filter(c=>!c.erk||c.erk.length<30||c.erk.length>190).map(c=>c.la),leer:K.L.filter(c=>!c.de&&!/kein gebräuchlicher deutscher Name/.test(c.bes)||!c.fam||!c.typ||!c.hoehe||!c.laub||!c.boden||!c.verw||!/^[SHA]{1,3}$/.test(c.st)).map(c=>c.la),
                typ:K.L.filter(c=>!TYPEN.includes(c.typ)).map(c=>c.la),schreib:K.L.filter(c=>[c.la,c.de,c.fam,c.hoehe,c.laub,c.boden,c.verw,c.bes,c.erk,...c.syn].some(T)).map(c=>c.la),
                ids:new Set(K.L.map(c=>c.id)).size,base:ALL.filter(p=>!p.erk).map(p=>p.la),x:/<|>/.test(JSON.stringify(K.L))}}""")
            ok([r["l1"], r["lz"], r["ls"], r["lg"]] == [160, 258, 463, 250] and not r["doppelt"], f"{w} offizielle Listen vollständig (1. Lehrjahr {r['l1']}, Zierpflanzen {r['lz']}, Stauden {r['ls']}, Garten- und Landschaftsbau {r['lg']}), nichts doppelt {r['doppelt'][:3]}")
            ok(not r["gross"] and not r["gleich"] and r["kv"], f"{w} Gruppen höchstens 110 Pflanzen, keine Zuordnung ins Leere, Stand des Katalogs passt {r['gross']} {r['gleich'][:3]}")
            ok(not r["ohne"], f"{w} jede offizielle Pflanze hat einen fertigen Steckbrief {r['ohne'][:3]}")
            ok(r["kat"] >= 1005 and r["ids"] == r["kat"] and not r["leer"] and not r["typ"], f"{w} {r['kat']} Steckbriefe, alle Pflichtfelder ausgefüllt {r['leer'][:3]} {r['typ'][:3]}")
            ok(not r["erk"] and not r["base"], f"{w} überall Merkmale (30–190 Zeichen) {r['erk'][:3]} {r['base'][:3]}")
            ok(not r["schreib"] and not r["x"], f"{w} kein ß, keine doppelten Leerzeichen, kein HTML {r['schreib'][:3]}")
        # ---- Meine Listen: Karte oben
        v = pg.evaluate(STAND)
        pg.click("#listBtn"); pg.wait_for_timeout(200)
        t = pg.inner_text("#lzCard .amtk"); ok("1. Lehrjahr" in t and str(v["da"]) in t and "160" in t, f"{w} Karte «1. Lehrjahr» mit Stand {v}")
        pg.click('#lzCard .amtk [data-lz="amt"][data-v="1"]'); pg.wait_for_timeout(500)
        z = [int(x) for x in pg.locator("#lzCard .fnums b").all_inner_texts()]
        ok(z == [v["da"], 0, 160 - v["da"]], f"{w} Zahlen: hast du, sicher, fehlen {z}")
        ok(pg.evaluate("[...document.querySelectorAll('.amtg summary small')].map(x=>+x.textContent.split(' von ')[1].split(' ')[0]).reduce((a,x)=>a+x,0)") <= 160, f"{w} Gruppen")
        # erste Gruppe mit Fehlendem öffnen, Steckbrief ansehen
        erst = pg.evaluate("()=>{const e=ljStand('1').E.find(e=>e.art==='-'||e.art==='g');return e?[e.o,e.g]:null}")
        gr = f'.amtg[data-amt="amt-1-{erst[1]}"]'; o = erst[0]
        pg.click(gr + " summary"); pg.wait_for_timeout(100)
        knopf = lambda a, o: pg.locator(f'#lzCard [data-lz="{a}"]').filter(has=pg.locator("xpath=self::*")).nth(pg.evaluate("([a,o])=>[...document.querySelectorAll('#lzCard [data-lz=\"'+a+'\"]')].findIndex(x=>x.dataset.v===o)", [a, o]))
        knopf("amtv", o).click(); pg.wait_for_timeout(150)
        ok("Merkmale" in pg.inner_text("#lzCard .amts") and pg.evaluate("document.activeElement.dataset.v") == o and pg.locator(gr).get_attribute("open") is not None, f"{w} Name antippen zeigt den Steckbrief, Gruppe und Fokus bleiben ({o})")
        ok(pg.evaluate("document.querySelector('#lzCard').scrollWidth<=document.querySelector('#lzCard').clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1"), f"{w} nichts steht über")
        # eine Pflanze dazu, Rückgängig
        knopf("amtplus", o).click(); pg.wait_for_timeout(300); v2 = pg.evaluate(STAND)
        ok(v2["da"] == v["da"] + 1 and v2["alle"] == v["alle"] + 1 and "in deiner Liste" in pg.inner_text("#toast"), f"{w} «Dazu»: eine Pflanze mehr {v2}")
        q = pg.evaluate("o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o)&&!p.deleted);return p&&[p.base,p.erk.length>20,!!p.fam,p.typs.length>0,JSON.stringify(JSON.parse(localStorage.getItem('pk:ov'))[p.id])]}", o)
        ok(q and q[0] is False and q[1] and q[2] and q[3] and q[4].startswith('{"kat":"') and len(q[4]) < 80, f"{w} mit vollem Steckbrief da, gespeichert nur als Verweis {q}")
        pg.click("#toast .tbtn"); pg.wait_for_timeout(300); v3 = pg.evaluate(STAND)
        ok(v3 == v, f"{w} «Rückgängig» nimmt sie wieder weg {v3}")
        # alle dazu, Rückgängig in einem Schritt, dann behalten
        pg.click('#lzCard [data-lz="amtalle"][data-v="amt-1"]'); pg.wait_for_timeout(600); v4 = pg.evaluate(STAND)
        fehl = 160 - v["da"]
        ok(v4["da"] == 160 and v4["alle"] == v["alle"] + fehl, f"{w} alle {fehl} fehlenden auf einmal {v4}")
        pg.click("#toast .tbtn"); pg.wait_for_timeout(400); ok(pg.evaluate(STAND) == v, f"{w} ein Schritt zurück nimmt alle {fehl} weg")
        pg.click('#lzCard [data-lz="amtalle"][data-v="amt-1"]'); pg.wait_for_timeout(600)
        ok(pg.locator('#lzCard [data-lz="amtalle"][data-v="amt-1"]').count() == 0 and pg.locator("#lzCard .amtg").count() == 5, f"{w} alles da: der Knopf verschwindet, die Gruppen zeigen, was da ist")
        # 2. und 3. Lehrjahr
        pg.locator('input[name=lzAmtJ][value="2"]').evaluate("e=>e.click()"); pg.wait_for_timeout(200)
        ok("Zierpflanzen" in pg.inner_text("#lzCard .lead") and pg.evaluate("amtK") == "z", f"{w} 2. und 3. Lehrjahr")
        # Fachrichtung wechseln: gemerkt, eigene Karte, Filter und Zeile im Steckbrief
        ok(pg.evaluate("[store.get('pk:fach'),document.querySelectorAll('#fSp .chip').length]") == [None, 6], f"{w} ohne Wahl: keine Fachrichtung gemerkt, kein Filter dafür")
        pg.click('#lzCard [data-lz="amtfach"][data-v="s"]'); pg.wait_for_timeout(200)
        ok("Stauden" in pg.inner_text("#lzCard .lead") and pg.evaluate("[store.get('pk:fach'),document.activeElement.dataset.v]") == ["s", "s"] and pg.locator("#lzCard .amtg").count() == 7, f"{w} Fachrichtung Stauden: gemerkt, Fokus bleibt, 7 Gruppen")
        ok("eine Gruppe nach der anderen" in pg.inner_text("#lzCard .amtx") and "primary" not in pg.locator('#lzCard [data-lz="amtalle"][data-v="amt-s"]').get_attribute("class"), f"{w} bei sehr vielen Fehlenden: Tipp, Gruppe für Gruppe")
        g = pg.locator("#lzCard .amtg").nth(6); g.locator("summary").click(); pg.wait_for_timeout(100); g.locator('[data-lz="amtalle"]').click(); pg.wait_for_timeout(500)
        r = pg.evaluate("()=>{const E=ljStand('s').E.filter(e=>e.g===6);return [E.length,E.filter(e=>e.p).length,ljListe('s').G[6].g]}"); ok(r[0] == r[1] > 40, f"{w} eine Gruppe dazu: {r}")
        pg.click('#lzCard [data-lz="amtzu"]'); pg.wait_for_timeout(100)
        ok(pg.locator("#lzCard .amtk").count() == 2 and "Stauden" in pg.locator("#lzCard .amtk").nth(1).inner_text() and pg.locator('#lzCard [data-lz="amt"][data-v="2"]').count() == 0, f"{w} «Meine Listen» zeigt jetzt auch die Fachrichtung")
        pg.click('#lzCard [data-lz="close"]'); pg.evaluate("()=>{S.q='';document.querySelector('#fSp .chip[data-v=\"2\"]').click()}")
        r = pg.evaluate("()=>[document.querySelector('#fSp .chip[data-v=\"2\"]').textContent,ljStand('s').ids.size,document.getElementById('count').textContent,ljVon(ALL.find(p=>p.la==='Vitex agnus-castus'))]")
        ok(r[0] == "2./3. Lehrjahr Stauden" and r[2].startswith(str(r[1]) + " von") and r[3] == "2. und 3. Lehrjahr: Stauden", f"{w} Filter und Steckbrief nennen die Fachrichtung {r}")
        pg.evaluate("()=>document.querySelector('#fSp .chip[data-v=\"2\"]').click()"); pg.evaluate("()=>amtOpen('z')"); pg.wait_for_timeout(200)
        pg.click('#lzCard [data-lz="amtfach"][data-v="z"]'); pg.wait_for_timeout(150)
        d = pg.locator('input[name=lzAmtW][value="d"]')
        if d.count(): d.evaluate("e=>e.click()"); pg.wait_for_timeout(100)
        ok(pg.locator("#lzCard .amtg").count() >= 5 and "Lernen (" in pg.locator("#lzCard .amtg").first.text_content(), f"{w} «Hast du»: Gruppen mit «Lernen» und «Test»")
        pg.click('#lzCard [data-lz="amtzu"]'); ok(pg.locator("#lzCard .amtk").count() == 2 and pg.evaluate("lzView") == "lists", f"{w} zurück zu den Listen")
        # neu geladen: noch da. Gelöschte kommen mit den eigenen Änderungen zurück
        pg.reload(); pg.wait_for_timeout(700); ok(pg.evaluate(STAND)["da"] == 160, f"{w} nach dem Neuladen noch da")
        r = pg.evaluate("""async o=>{const p=ALL.find(p=>ljNorm(p.la)===ljNorm(o)),B=ALL.find(p=>p.base&&ljStand('1').ids.has(p.id)&&ljStand('1').E.some(e=>e.art==='='&&e.p.id===p.id));
          await writeDoc(p.id,Object.assign({},OV.get(p.id),{merk:'meins'}),'x');await writeDoc(p.id,Object.assign({},OV.get(p.id),{deleted:true}),'x');await writeDoc(B.id,{merk:'auch',deleted:true},'x');
          const a=ljStand('1').da,n=await katDazu([o,B.la]),z=x=>{const y=ALL.find(q=>q.id===x.id);return [!!y.deleted,y.merk]};return [a,n,ljStand('1').da,z(p),z(B),ALL.filter(q=>ljNorm(q.la)===ljNorm(o)).length,await katDazu([o,B.la])]}""", o)
        ok(r == [158, 2, 160, [False, "meins"], [False, "auch"], 1, 0], f"{w} Gelöschte kommen zurück, eigene Notiz bleibt, nichts doppelt {r}")
        # Lernen und Test mit der offiziellen Liste
        pg.click("#listBtn"); pg.click('#lzCard .amtk [data-lz="lgo"][data-v="amt-1"]'); pg.wait_for_timeout(300)
        r = pg.evaluate("()=>[lzView,Lr.total,[Lr.cur.item].concat(Lr.queue).every(x=>ljStand('1').ids.has(x.id)),[...LSEL]]")
        ok(r == ["run", 20, True, ["amt-1"]], f"{w} «Lernen»: 20 Pflanzen, alle aus der offiziellen Liste {r}")
        pg.click('#lzCard [data-lz="pause"]'); pg.click("#listBtn"); pg.click('#lzCard .amtk [data-lz="amt"][data-v="1"]'); pg.wait_for_timeout(300)
        pg.locator("#lzCard .amtg summary").nth(2).click(); pg.locator("#lzCard .amtg").nth(2).locator('[data-lz="ltest"]').click(); pg.wait_for_timeout(300)
        r = pg.evaluate("()=>[!$('quiz').hidden,Q&&Q.items.length,Q&&Q.items.every(x=>ljStand('1').E.some(e=>e.g===2&&e.p&&e.p.id===x.id))]")
        ok(r == [True, 10, True], f"{w} «Test» über eine Gruppe (Kübelpflanzen) {r}")
        pg.evaluate("()=>{Q=null;qzClose()}"); pg.wait_for_timeout(100)
        # Auswahl im Lernen: offizielle Liste steht als Chip da, Anzahl wählbar
        pg.evaluate("()=>{Lr=null;lSave()}"); pg.click("#lernBtn"); pg.wait_for_timeout(250)
        pg.evaluate("()=>{LC.scope='pick';lzRender()}"); pg.wait_for_timeout(100)
        ok(pg.locator('#lzCard [data-lz="plist"][aria-pressed="true"]').inner_text().startswith("1. Lehrjahr: Kübelpflanzen"), f"{w} die gewählte Gruppe steht als Liste da")
        pg.click('#lzCard [data-lz="plist"][data-v="amt-1"]'); pg.wait_for_timeout(100)
        ok(pg.locator('#lzCard [data-lz="plist"][data-v="amt-1"]').count() == 1 and pg.locator('#lzCard [data-lz="ln"]').count() == 4, f"{w} im Lernen wählbar, mit «Wie viele auf einmal?»")
        pg.click('#lzCard [data-lz="ln"][data-v="10"]'); ok("(10 Pflanzen)" in pg.inner_text("#lzStart"), f"{w} 10 auf einmal")
        pg.click('#lzCard [data-lz="close"]')
        # ---- Filter und Steckbrief
        pg.evaluate("()=>{S.sp.add('1');render()}"); ok("160 von" in pg.inner_text("#count"), f"{w} Filter «1. Lehrjahr» {pg.inner_text('#count')}")
        pg.evaluate("()=>{S.sp.delete('1');render()}")
        ok(pg.evaluate("rowsOf(ljStand('1').E[0].p,()=>true).some(r=>r[0]==='Offizielle Liste'&&/1. Lehrjahr/.test(r[1]))"), f"{w} Steckbrief nennt die offizielle Liste")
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
        ok(pg.locator("#list .katneu li").count() >= 1 and neu2[0] in pg.inner_text("#list .katneu"), f"{w} Suche bietet «{neu2[0]}» an")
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
          const x=KAT.L.filter(c=>!ljIndex().la.has(ljNorm(c.la)))[0];amtK='z';lzOpenLists();lzShow('amt');const b=document.createElement('button');document.body.append(b);await amtDazu([x.la],b);P.setItem=s;b.remove();return [localStorage.getItem('pk:ov')===vor,ALL.length===n,$('toast').textContent]}""")
        ok(r[0] and r[1] and "Speicher" in r[2], f"{w} Speicher voll: klare Meldung, nichts verloren {r}")
        pg.evaluate("lzClose()")
        # ---- ohne Internet
        OHNE["kat"] = True; pg.reload(); pg.wait_for_timeout(600); pg.click("#listBtn"); pg.click('#lzCard .amtk [data-lz="amt"][data-v="z"]'); pg.wait_for_timeout(300)
        pg.locator('#lzCard [data-lz="amtalle"]').first.click(); pg.wait_for_timeout(300)
        ok("Internet" in pg.inner_text("#toast") and pg.locator('#lzCard [data-lz="amtalle"]').first.is_enabled(), f"{w} ohne Internet: verständliche Meldung, Knopf geht wieder")
        ok(not errs, f"{w} keine JS-Fehler {errs}")
        ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
