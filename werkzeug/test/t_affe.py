"""Affen-Test: drückt, tippt und blättert zufällig (aber wiederholbar, mit Saat) wie ein ungeduldiger Mensch und meldet JS-Fehler, «undefined» im Text,
kaputte Speicher-Einträge, doppelte ids, hängende Fenster, seitliches Scrollen und langsame Klicks. Nur Knöpfe, die man wirklich treffen kann.
Aufruf: python3 werkzeug/test/t_affe.py [Schritte=300] [Saat=1] [Josua|Nuria|alle] [leer|voll|pw|oe]"""
import json, random, re, sys, time
import pfade
from playwright.sync_api import sync_playwright

N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
SAAT = int(sys.argv[2]) if len(sys.argv) > 2 else 1
WER = sys.argv[3] if len(sys.argv) > 3 else "alle"
ART = sys.argv[4] if len(sys.argv) > 4 else ""
procs, PAGES = pfade.seiten(8960 + SAAT % 30, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails += 1

INIT = r"""window.print=()=>{};window.alert=()=>{};window.confirm=()=>Math.random()<.5;window.prompt=()=>null;window.open=()=>null;
window.__stark=0;"""
# Alles, was man wirklich treffen kann: sichtbar, nicht verdeckt, nicht gesperrt
ZIELE = r"""() => {
  const A=[],W=innerWidth,H=innerHeight;
  document.querySelectorAll('button,summary,label,select,input,textarea,[role=button],[role=option],[role=tab],[contenteditable=true],a[href]').forEach((e,i)=>{
    if(e.disabled||e.closest('[inert],[hidden]')||e.tabIndex<0&&e.tagName==='A')return;
    const h=e.getAttribute('href');if(h&&!h.startsWith('#'))return;if(e.tagName==='INPUT'&&/file|color|hidden/.test(e.type))return;
    const r=e.getBoundingClientRect();if(r.width<3||r.height<3||r.bottom<2||r.top>H-2||r.right<2||r.left>W-2)return;
    const x=Math.min(W-2,Math.max(1,r.left+r.width/2)),y=Math.min(H-2,Math.max(1,r.top+r.height/2)),t=document.elementFromPoint(x,y);
    if(!t||!(t===e||e.contains(t)||t.contains(e)))return;
    const n=(e.getAttribute('aria-label')||e.title||e.textContent||e.placeholder||e.value||'').trim().replace(/\s+/g,' ').slice(0,46);
    A.push({i,x,y,t:e.tagName+(e.type?':'+e.type:''),id:e.id||'',n,ed:e.isContentEditable||/^(TEXTAREA)$/.test(e.tagName)||e.tagName==='INPUT'&&!/checkbox|radio|range|button|submit/.test(e.type)});
  });return A}"""
PRUEF = r"""(gross) => {
  const F=[],vis=e=>e&&!e.closest('[hidden]')&&e.getClientRects().length>0;
  const T=[...document.querySelectorAll('.sheet,dialog[open],#toast,header,#hero,#pdt')].filter(vis);if(gross)T.push(document.body);
  for(const e of T){const m=/.{0,40}(\bundefined\b|\bNaN\b|\[object [A-Z]|\bInfinity\b|\$\{).{0,30}/.exec(e.innerText||'');if(m){F.push('Text: '+m[0].replace(/\s+/g,' ')+' in '+(e.id||e.tagName));break}}
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),v=localStorage.getItem(k);if(/^pk/.test(k)&&/^[\[{]/.test(v)){try{JSON.parse(v)}catch(x){F.push('Speicher kaputt: '+k+' '+v.slice(0,40))}}if(v==='undefined'||v==='null'||v==='NaN')F.push('Speicher: '+k+'='+v)}
  const d={};if(gross)document.querySelectorAll('[id]').forEach(e=>d[e.id]=(d[e.id]||0)+1);const dd=Object.keys(d).filter(k=>d[k]>1);if(dd.length)F.push('id doppelt: '+dd.slice(0,3).join(', ')+(dd.length>3?' und '+(dd.length-3)+' mehr':''));
  if(document.documentElement.scrollWidth>innerWidth+2){let s='';for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+3&&r.width&&vis(e)){s=(e.id?'#'+e.id:e.tagName+'.'+String(e.className).slice(0,30));break}}F.push('ragt seitlich heraus: '+s)}
  const auf=[...document.querySelectorAll('.sheet:not([hidden]),dialog[open]')].filter(vis),m=document.querySelector('main');
  if(!auf.length&&m&&m.inert)F.push('Seite gesperrt, aber kein Fenster offen');
  if(!auf.length&&getComputedStyle(document.body).overflowY==='hidden'&&document.documentElement.scrollHeight>innerHeight+10)F.push('Scrollen gesperrt, aber kein Fenster offen');
  if(typeof ALL==='undefined'||!ALL.length)F.push('keine Pflanzen');
  return {F,n:typeof ALL==='undefined'?0:ALL.length,auf:auf.map(e=>e.id||'dialog')} }"""
TEXTE = ["Acer", "acer campestre", "a", "  ", "0", "-1", "Rose", "'\"`", "<img src=x onerror=window.__xss=1>", "</script><b>x", "%00%", "\\", "€ñ漢字", "🌱🌿", "x" * 300, "ß", "Buxus sempervirens 'Blauer Heinz'",
         "2026-13-45", "1e9", "null", "nichts-", "[", "(", "*", "Sonne", "Hecke 3", "‹›«»", "a\u0308", "\u202Eabc", "Lavandula", "12:75", "Betula pendula", "?", "&amp;", "{\"a\":1}", "javascript:alert(1)"]

def saeen(pg, art):
    """Startzustand: leer = wie neu, voll = mit Lernstand, eigenen Listen, eigenen Pflanzen, Änderungen, pw = Pflanzenwerk mit eigenen Lerndokus"""
    if art in ("leer", "oe"): return
    pg.evaluate(r"""(art)=>{
      const D=86400000,T=Date.now(),ids=ALL.map(p=>p.id),L={},sel=[];
      ids.slice(0,160).forEach((id,i)=>{L[id]=i%3?'ok':'no';if(i%4===0)sel.push(id)});
      const g=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
      g('pk:lists',[{id:'l1',name:'Meine <b>Liste</b> & Co',ids:ids.slice(3,20)},{id:'l2',name:'Leer',ids:[]},{id:'l3',name:'Sehr langer Listenname der über mehrere Zeilen geht und nicht aufhört',ids:ids.slice(40,90).concat(['gibt-es-nicht'])}]);
      const ov=JSON.parse(localStorage.getItem('pk:ov')||'{}');ov['neu-affe1']={la:"Affus testus 'Banana'",de:'Affenpflanze',syn:[],fam:'',typ:'Staude',tags:[],hoehe:'',farben:[],bluete:null,laub:'',st:'S',boden:'',verw:'',bes:''};ov[ids[7]]={de:'Umbenannt',bluete:[11,2]};ov[ids[9]]={deleted:true};g('pk:ov',ov);
    }""", art)
    pg.reload(); pg.wait_for_timeout(900)
    # Lernstand über die echte Funktion der Seite, damit das Format immer stimmt; die Zeiten verteilt auf 40 Tage
    pg.evaluate(r"""()=>{ALL.slice(0,140).forEach((p,i)=>{for(let j=0;j<=i%5;j++)statPut(p.id,i%4!==0,false)});const m=statAll(),t=Date.now();Object.keys(m).forEach((id,i)=>{m[id].t=t-(i%40)*864e5});store.set('pk:stats',JSON.stringify(m))}""")
    pg.reload(); pg.wait_for_timeout(700)

with sync_playwright() as p:
    b = p.chromium.launch()
    try:
        for name, url in PAGES.items():
            if WER not in ("alle", name): continue
            for art in ([ART] if ART else ["leer", "voll", "pw", "oe"]):
                rnd = random.Random(f"{SAAT}-{name}-{art}")
                ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", has_touch=True, reduced_motion="reduce")
                if ART == "oe": ctx.add_init_script("window.OE_AN=true")
                def route(r):
                    u = r.request.url
                    if u.startswith("http://127.0.0.1"):
                        if "/api/fotos-liste" in u: return r.fulfill(status=200, content_type="application/json", body='{"fehlt":true}')
                        if "/api/pw-fragen" in u:   # Fragen und Korrekturen aus dem Text der Anfrage bauen
                            z = [x for x in json.loads(r.request.post_data or "{}").get("text", "").split("\n") if len(x) > 40 and not x.startswith("#")][:6]
                            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"fragen": [{"f": f"Was steht zu «{x[:24]}»?", "a": x[:120], "s": x[:200]} for x in z]}))
                        if "/api/pw-korrektur" in u:
                            A = [x for x in json.loads(r.request.post_data or "{}").get("absaetze", []) if len(x["t"].split()) > 5][:8]
                            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"fehler": [{"n": x["n"], "f": " ".join(x["t"].split()[1:4]), "r": " ".join(x["t"].split()[1:4]) + ",", "g": "Komma"} for x in A], "geprueft": True}))
                        if "/api/" in u: return r.fulfill(status=503, content_type="application/json", body='{"fehler":"Test"}')
                        return r.continue_()
                    return r.abort()
                ctx.route("**/*", route)
                pg = ctx.new_page(); pg.add_init_script(INIT)
                errs, spur, funde, lang = [], [], {}, []
                pg.on("pageerror", lambda e: errs.append("JS: " + (e.stack or str(e))[:300]))
                pg.on("console", lambda m: m.type == "error" and not re.search(r"net::ERR|Failed to load resource|firebase|gstatic|googleapis|503", m.text) and errs.append("Konsole: " + m.text[:200]))
                start = url + ("#oeschberg" if art == "oe" else ""); pg.goto(start); pg.wait_for_timeout(1200); saeen(pg, art)
                if art == "pw": pg.evaluate("$('pwBtn').click()"); pg.wait_for_timeout(500)
                t0 = time.time(); taps = leer = 0; eigene = None
                def merk(was):
                    k = re.sub(r"\d+", "#", was)[:110]
                    if k not in funde: funde[k] = (was, list(spur[-7:]))
                for s in range(N):
                    w = rnd.random(); t1 = time.time()
                    try:
                        if not pg.url.startswith("http") or pg.evaluate("location.protocol") != "http:": spur.append("Seite verlassen, wieder geöffnet"); pg.goto(start); pg.wait_for_timeout(600); leer = 0
                        if w < .03: spur.append("neu laden"); pg.reload(); pg.wait_for_timeout(500)
                        elif w < .055: spur.append("zurück"); pg.evaluate("history.back()"); pg.wait_for_timeout(250)
                        elif w < .13:
                            k = rnd.choice(["Escape", "Escape", "Enter", "ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Tab", "Space", "Backspace", "/", "Home", "End"]); spur.append("Taste " + k); pg.keyboard.press(k)
                        elif w < .18: d = rnd.choice([400, -400, 1500, -3000]); spur.append(f"scrollen {d}"); pg.evaluate("d=>{const s=document.querySelector('.sheet:not([hidden])');(s||window).scrollBy(0,d)}", d)
                        elif w < .19: v = rnd.choice([(390, 844), (1280, 860), (360, 640), (844, 390)]); spur.append(f"Grösse {v}"); pg.set_viewport_size({"width": v[0], "height": v[1]})
                        else:
                            Z = pg.evaluate(ZIELE)
                            if not Z:
                                spur.append("nichts zu drücken"); leer += 1
                                if leer == 3: pg.screenshot(path=str(pfade.BILDER / f"affe-{name}-{art}-{s}.png")); merk("dreimal nichts zu drücken (Bild affe-%s-%s-%d.png)" % (name, art, s))
                                pg.keyboard.press("Escape"); pg.wait_for_timeout(100); continue
                            leer = 0
                            z = rnd.choice(Z)
                            if re.search(r"abmelden|anmelden|konto erstellen", z["n"], re.I) and rnd.random() < .8: continue
                            spur.append(f"{z['t']} {'#' + z['id'] if z['id'] else ''} «{z['n']}»"); taps += 1
                            pg.mouse.click(z["x"], z["y"]) if z["t"] != "SELECT:select-one" else pg.evaluate("([i,r])=>{const e=document.querySelectorAll('button,summary,label,select,input,textarea,[role=button],[role=option],[role=tab],[contenteditable=true],a[href]')[i];if(!e||!e.options||!e.options.length)return;e.selectedIndex=Math.floor(r*e.options.length);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", [z["i"], rnd.random()])
                            if z["ed"] and rnd.random() < .85:
                                t = rnd.choice(TEXTE); spur.append("tippt " + t[:30]); pg.keyboard.insert_text(t)
                                if rnd.random() < .5: pg.keyboard.press("Enter")
                        dauer = time.time() - t1
                        if not spur[-1].startswith("neu laden") and dauer > .7: lang.append((round(dauer, 2), " → ".join(spur[-2:])))
                        pg.wait_for_timeout(25)
                        r = pg.evaluate(PRUEF, s % 6 == 0)
                    except Exception as e:
                        if re.search(r"Execution context|navigat|Target page|detached", str(e)): pg.wait_for_timeout(700); continue
                        merk("Treiber: " + str(e)[:160]); pg.wait_for_timeout(300); continue
                    for f in r["F"]: merk(f)
                    if eigene is not None and abs(r["n"] - eigene) > 1 and "Übernehmen" not in " ".join(spur[-3:]): merk(f"eigene Liste springt von {eigene} auf {r['n']}")
                    eigene = r["n"]
                    if errs:
                        for e in errs: merk(e)
                        errs.clear()
                    if pg.evaluate("window.__xss||0"): merk("XSS ausgelöst!"); pg.evaluate("window.__xss=0")
                print(f"   {name} {art}: {N} Schritte, {taps} Klicks, {time.time()-t0:.0f} s, Saat {SAAT}; langsamste: {sorted(lang, reverse=True)[:3]}", flush=True)
                for k, (was, sp) in funde.items(): print("   FUND " + was + "\n        nach: " + " → ".join(sp), flush=True)
                ok(not funde, f"{name} {art}: nichts gefunden" if not funde else f"{name} {art}: {len(funde)} Funde")
                ctx.close()
    finally:
        b.close()
        for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
