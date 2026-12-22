"""«Lern-Erinnerung» auf der Seite (mit nachgestelltem Push-Dienst), dazu: Bearbeiten verwirft nichts ungefragt, Excel ohne Formeln, Fotos der Sorte vor Fotos der Art."""
import json, sys
import pfade
from playwright.sync_api import sync_playwright
procs, PAGES = pfade.seiten(8851, claude=False)
fehler = 0
def ok(c, t):
    global fehler
    print(("ok " if c else "FAIL ") + t)
    if not c: fehler += 1
FALSCH = """(()=>{try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){}
 window.__abo=null;window.__erlaubt='granted';
 const pm={getSubscription:async()=>window.__abo,subscribe:async o=>{window.__opt={n:o.applicationServerKey.length,sichtbar:o.userVisibleOnly};return window.__abo={endpoint:'https://fcm.googleapis.com/fcm/send/test',unsubscribe:async()=>{window.__abo=null;return true}}}};
 const reg={pushManager:pm};Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{ready:Promise.resolve(reg),register:async()=>reg,addEventListener:(n,f)=>{if(n==='message')window.__brief=f},controller:null}});
 window.PushManager=window.PushManager||function(){};window.Notification=function(){};Notification.requestPermission=async()=>window.__erlaubt;Object.defineProperty(Notification,'permission',{get:()=>window.__erlaubt});})()"""
KEY = "BOr" + "A" * 84
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
      for breite in (390, 1280):
        print("==", name, breite)
        ctx = b.new_context(viewport={"width": breite, "height": 860}, timezone_id="Europe/Zurich")
        post = []
        def weg(r):
            u = r.request.url
            if u.endswith("/api/erinnerung"):
                if r.request.method == "GET": return r.fulfill(json={"k": KEY})
                post.append(json.loads(r.request.post_data)); return r.fulfill(json={"ok": True})
            if u.endswith("/api/fotos-liste"): return r.fulfill(json={"out": {"w": "", "v": 1, "pflanze": [{"u": f"https://upload.wikimedia.org/korrigiert{i}.jpg", "a": "", "l": "", "d": ""} for i in range(3)], "blatt": [], "bluete": []}, "offen": 0})
            return r.continue_() if u.startswith("http://127.0.0.1") else r.abort()
        ctx.route("**/*", weg); ctx.add_init_script(FALSCH)
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(900)
        pg.click("#mMehr summary"); pg.click("#erBtn"); pg.wait_for_timeout(150)
        ok(pg.locator("#shBox").is_visible() and pg.input_value("#erZ") == "18:00" and pg.locator("#erProbe").is_hidden(), "Fenster offen, Vorschlag 18:00, Probe erst nach dem Einschalten")
        ok(pg.evaluate("(()=>{const r=$('shBox').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()"), "Fenster passt ins Bild")
        pg.evaluate("window.__erlaubt='denied'"); pg.click("#erGo"); pg.wait_for_timeout(150)
        ok("erlaubt der Seite keine Nachrichten" in pg.inner_text("#erMsg") and not post, "abgelehnt: klare Meldung, nichts gesendet")
        pg.evaluate("window.__erlaubt='granted'"); pg.select_option("#erZ", "20:00"); pg.click("#erGo"); pg.wait_for_timeout(300)
        ok(post == [{"e": "https://fcm.googleapis.com/fcm/send/test", "an": True, "zeit": 1200}] and "20:00" in pg.inner_text("#erMsg"), f"eingeschaltet um 20:00 {post}")
        ok(pg.evaluate("window.__opt.n===65&&window.__opt.sichtbar===true"), "Schlüssel richtig gelesen (65 Bytes)")
        # Zahlen für den Service Worker
        pg.evaluate("""()=>{const pl=ALL.filter(p=>!p.deleted),h=dayStart(Date.now()),o={};[[3,7],[3,6],[0,1],[5,0]].forEach(([s,d],i)=>o[pl[i].id]={s,n:2,w:0,t:d?h-d*864e5+3e7:Date.now()-5});localStorage.setItem('pk:stats',JSON.stringify(o))}""")
        pg.evaluate("erMerken()"); pg.wait_for_timeout(150)
        o = pg.evaluate("(async()=>(await (await caches.open('pk-erinnerung')).match('./erinnerung.json')).json())()"); W = [o["dran"][k] for k in sorted(o["dran"])]
        ok(len(W) == 30 and W[0] == 2 and W[1] == 3 and W[29] == 3 and o["geuebt"] == sorted(o["dran"])[0], f"Zahlen für 30 Tage: heute 2, morgen 3 {W[:3]} {o['geuebt']}")
        pg.evaluate("()=>{const t=n=>{const d=new Date();d.setDate(d.getDate()-n);return isoDay(d)};localStorage.setItem('pk:days',JSON.stringify([t(9),t(3),t(2),t(1)]))}"); pg.evaluate("erMerken()"); pg.wait_for_timeout(150)
        sr = pg.evaluate("(async()=>[(await (await (await caches.open('pk-erinnerung')).match('./erinnerung.json')).json()).serie,(()=>{const d=new Date();d.setDate(d.getDate()-1);return isoDay(d)})()])()"); ok(sr[0] == {"n": 3, "bis": sr[1]}, f"Serie für die Nachricht: 3 Tage bis gestern {sr}")
        pg.click("#erProbe"); pg.wait_for_timeout(200); ok(post[-1].get("test") is True and "Verschickt" in pg.inner_text("#erMsg"), "Probe verschickt")
        # Antippen der Nachricht
        pg.evaluate("window.__brief({data:{auffrischen:1}})"); pg.wait_for_timeout(300)
        ok(pg.evaluate("lzOpen&&lzView==='run'&&Lr.total===2&&!$('shBox').open"), "Nachricht antippen: Auffrischen startet mit den 2 Pflanzen")
        vor = pg.evaluate("Lr.cur.item.id"); pg.evaluate("window.__brief({data:{auffrischen:1}})"); pg.wait_for_timeout(150)
        ok(pg.evaluate("Lr.cur.item.id") == vor, "mitten im Lernen: nichts wird unterbrochen")
        pg.evaluate("()=>{Lr=null;lSave();lzClose()}")
        pg.evaluate("location.hash='#auffrischen'"); pg.wait_for_timeout(600)
        ok(pg.evaluate("lzOpen&&lzView==='run'&&location.hash===''"), "Link #auffrischen startet auch")
        pg.evaluate("()=>{Lr=null;lSave();lzClose()}")
        pg.evaluate("erOpen()"); ok(pg.input_value("#erZ") == "20:00" and "Eingeschaltet" in pg.inner_text("#erMsg"), "wieder offen: zeigt die gewählte Zeit")
        pg.click("#erWeg"); pg.wait_for_timeout(250)
        ok(post[-1].get("an") is False and pg.evaluate("!localStorage.getItem('pkk:erinnerung')&&!window.__abo") and not pg.evaluate("caches.has('pk-erinnerung')"), "ausgeschaltet: überall gelöscht")
        ok("pkk:erinnerung" not in pg.evaluate("Object.keys(backupData()).join()"), "gilt nur für dieses Gerät (nicht im Konto)")
        pg.click("#erZu")
        # Bearbeiten: ungespeicherte Änderung nicht einfach weg
        pid = pg.evaluate("ALL.find(p=>!p.deleted).id"); pg.evaluate("id=>openForm(id)", pid); pg.keyboard.press("Escape")
        ok(pg.locator("#sheet").is_hidden(), "Bearbeiten ohne Änderung: Esc schliesst sofort")
        pg.evaluate("id=>openForm(id)", pid); pg.fill("#f_boden", "Mein langer Text"); pg.keyboard.press("Escape")
        ok(pg.locator("#sheet").is_visible() and "noch nicht gespeichert" in pg.inner_text("#formMsg") and pg.input_value("#f_boden") == "Mein langer Text", "mit Änderung: zuerst nachfragen")
        pg.click("#cancelBtn"); ok(pg.locator("#sheet").is_hidden() and pg.evaluate("$('cancelBtn').textContent") == "Abbrechen", "zweites Mal: verworfen, Knopf wieder normal")
        # Excel: keine Formeln
        csv = pg.evaluate("""async()=>{let t='';const alt=dl;dl={save:async o=>{t=await o.data.text()}};OV.set('neu-x',{la:'=HYPERLINK("http://x")',de:'+Test',typ:'Staude',boden:'-frisch'});merge();render();await exportCsv();OV.delete('neu-x');merge();render();dl=alt;return t}""")
        ok("\"'=HYPERLINK" in csv and "\"'+Test\"" in csv and '"=HYPER' not in csv, "Excel-Datei: Text, der wie eine Formel aussieht, bleibt Text")
        # Fotos der Sorte vor Fotos der Art
        r = pg.evaluate("""()=>{const x=(u,a,o)=>({u:'https://upload.wikimedia.org/'+u,a,l:'CC',d:'',q:2,...(o?{o:1}:{})}),o={pflanze:[x('art1','A',1),x('s1','B'),x('s2','B')],blatt:[x('art2','C',1)],bluete:[]},p={id:'t',la:"X y 'Z'",imgs:[]};
          const L=wkList(p,o,'pflanze').map(x=>x.u.split('/').pop()),W=new Set();for(let i=0;i<40;i++)W.add(fotoWahl(p,o,null,new Set()).u.split('/').pop());return [L,[...W].sort()]}""")
        ok(r[0] == ["s1", "s2", "art1"], f"Steckbrief: Sorte vor Art {r[0]}"); ok(r[1] == ["s1", "s2"], f"Foto-Frage nimmt nur Fotos der Sorte {r[1]}")
        # Foto-Frage: was auf dem Foto genauso stimmt, zählt als richtig und kommt nie als falsche Antwort
        r = pg.evaluate("""()=>{const neu=(id,la,de)=>OV.set(id,{la,de,typ:'Beet-/Balkonpflanze',fam:'Geraniaceae'});neu('neu-a','Testia Zonale-Gruppe','Stehende');neu('neu-b','Pelargonium × hortorum','Balkon-Pelargonie');neu('neu-c','Pelargonium Zonale-Gruppe','Aufrechte');neu('neu-d',"Corylus avellana 'Xsorte'",'Drehhasel');merge();
          const w=o=>({u:'https://upload.wikimedia.org/x.jpg',k:'blatt',a:'',l:'',d:'',...(o?{o:1}:{})}),sp=(id,o)=>Object.fromEntries(qSpec({id,mode:'foto',web:w(o)},L_SPEC).sp.map(f=>[f.k,f.sc]));
          const z=sp('neu-c'),s1=sp('neu-d'),s2=sp('neu-d',1),tap=new Set();for(let i=0;i<30;i++)tapOpts({id:'neu-c',mode:'foto'}).forEach(x=>tap.add(x));
          const R={zonale:z.la('Pelargonium hortorum'),zonaleDe:z.de('Balkon-Pelargonie'),falsch:z.la('Pelargonium peltatum'),sorte:s1.la('Corylus avellana'),art:s2.la('Corylus avellana'),ganz:s1.la("Corylus avellana Xsorte"),tap:tap.has('neu-b'),web:webSauber(w(1)).o,ohne:'o' in webSauber(w(0))};
          ['neu-a','neu-b','neu-c','neu-d'].forEach(x=>OV.delete(x));merge();render();return R}""")
        ok(r["zonale"] == 1 and r["zonaleDe"] == 1 and r["falsch"] == .5 and not r["tap"], f"Foto zeigt zwei Pflanzen der Liste: beide Namen richtig, nie als falsche Antwort {r}")
        ok(r["sorte"] == .5 and r["art"] == 1 and r["ganz"] == 1 and r["web"] == 1 and not r["ohne"], "Foto nur von der Art: der Name der Art reicht; Foto der Sorte: Sorte gehört dazu")
        ok(pg.evaluate("""[["Acer palmatum 'Dissectum'","Acer palmatum 'Dissectum'"],["Clematis montana var. rubens","Clematis montana"],["Begonia Rex-Gruppe","Begonia Rex-Gruppe"],["Rosa ‘New Dawn’","Rosa 'New Dawn'"]].every(([a,b])=>wkLa({la:a})===b)"""), "Name für die Foto-Suche: mit Sorte, ohne var.")
        # Korrekturen der KIs kommen auch auf Geräten an, die die Fotos schon gemerkt haben: nach 7 Tagen still erneuern
        r = pg.evaluate("""async()=>{const p=ALL.find(x=>!x.deleted),k=p.id+'|'+p.la,bau=(tage,srv)=>({w:'',t:Date.now()-tage*864e5,v:1,s2:1,s3:1,...(srv?{srv:1}:{}),pflanze:[1,2,3].map(i=>({u:'https://upload.wikimedia.org/alt'+i+'.jpg',a:'',l:'',d:''})),blatt:[1,2,3].map(i=>({u:'https://upload.wikimedia.org/altb'+i+'.jpg',a:'',l:'',d:''})),bluete:[]});
          const lauf=async o=>{WK_NEU.clear();WK[k]=o;const a=await wkGet(p);await new Promise(r=>setTimeout(r,250));return [/alt/.test(a.pflanze[0].u),/korrigiert/.test(WK[k].pflanze[0].u)]};
          return [await lauf(bau(8,1)),await lauf(bau(2,1)),await lauf(bau(8,0))]}""")
        ok(r == [[True, True], [True, False], [True, False]], f"alte Liste wird sofort gezeigt und im Hintergrund erneuert, eine frische nicht {r}")
        ok(not errs, f"keine Skript-Fehler {errs}")
        ctx.close()
    # iPhone ohne Home-Bildschirm: Erklärung statt Knopf
    ctx = b.new_context(viewport={"width": 390, "height": 860}, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    ctx.add_init_script("delete window.PushManager;try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){}"); pg = ctx.new_page(); pg.goto(PAGES["Josua"]); pg.wait_for_timeout(700); pg.evaluate("erOpen()")
    ok("Zum Home-Bildschirm" in pg.inner_text("#shBox") and pg.locator("#erGo").count() == 0, "iPhone im Browser: erklärt den Home-Bildschirm")
    b.close()
finally:
  for x in procs: x.terminate()
print("ALLE OK" if not fehler else f"{fehler} FEHLER"); sys.exit(1 if fehler else 0)
