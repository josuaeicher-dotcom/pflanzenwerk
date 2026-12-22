"""Alle Aussehen-Kombinationen prüfen (beide Seiten): jede Vorlage auf Handy und Laptop, jede Farbe hell und dunkel, jeder Hintergrund.
Geprüft: kein seitliches Scrollen, Konto-Knopf sichtbar und nicht verdeckt, Suche bedienbar, Titel sichtbar, Knöpfe überlappen nicht,
Lesbarkeit (axe color-contrast). Aufruf: python3 werkzeug/test/t_aussehen_alle.py [Josua|Nuria]"""
import sys, json
import pfade
from playwright.sync_api import sync_playwright

AXE = pfade.axe()
procs, PAGES = pfade.seiten(8911, claude=False)
NUR = sys.argv[1:]
fails = []
def ok(c, m):
    print(("ok " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

LAGE = r"""() => {
  const w = document.documentElement.clientWidth, h = innerHeight, out = {};
  out.scroll = document.documentElement.scrollWidth > w + 2;
  const sicht = e => { if (!e) return null; const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    if (!r.width || !r.height || s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return null; return r };
  const frei = e => { const r = sicht(e); if (!r) return false; const x = Math.min(w - 1, Math.max(0, r.left + r.width / 2)), y = r.top + r.height / 2;
    if (y < 0 || y > h) { e.scrollIntoView({ block: 'center' }); const r2 = e.getBoundingClientRect(); const t = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2); return !!t && (t === e || e.contains(t) || t.contains(e)) }
    const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || t.contains(e)) };
  const kb = document.getElementById('kontoBtn'); if (kb) kb.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const kr = sicht(kb);
  out.konto = !!kr && kr.left >= -1 && kr.right <= w + 1 && frei(kb);
  const q = document.querySelector('#q, input[type=search]'); let su = frei(q); if (!su && q) { /* liegt sie nur unter der Leiste am unteren Rand: ein Stück scrollen reicht */ q.scrollIntoView({ block: 'center' }); su = frei(q) } out.suche = su;
  window.scrollTo(0, 0);
  const t = document.querySelector('header.hero h1, h1'); out.titel = !!sicht(t);
  // Knöpfe der Hauptreihe dürfen sich nicht überlappen
  const knoepfe = ['lernBtn', 'quizBtn', 'fortBtn', 'listBtn', 'famBtn', 'pwBtn', 'oeBtn', 'kontoBtn', 'mMehr'].map(id => [id, sicht(document.getElementById(id))]).filter(x => x[1]);
  const ueber = [];
  for (let i = 0; i < knoepfe.length; i++) for (let j = i + 1; j < knoepfe.length; j++) { const a = knoepfe[i][1], b = knoepfe[j][1];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 3 && y > 3) ueber.push(knoepfe[i][0] + '/' + knoepfe[j][0]) }
  out.ueber = ueber;
  return out }"""
KONTRAST = """async()=>{const r=await axe.run(document,{runOnly:['color-contrast']});return r.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' '+(n.any[0]&&n.any[0].data?n.any[0].data.contrastRatio:''))).slice(0,6)}"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, url in PAGES.items():
            if NUR and name not in NUR: continue
            ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
            ctx.add_init_script("window.OE_AN=true")   # die Oeschberg-Liste ist zurzeit ausgeschaltet, der Test schaltet sie ein
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
            pg.goto(url); pg.wait_for_timeout(1200)
            info = pg.evaluate("""()=>({au:[...document.querySelectorAll('#awPanel [data-au]')].map(b=>b.dataset.au),
              hg:[...document.querySelectorAll('#awPanel [data-hg]')].map(b=>b.dataset.hg),
              fw:[...document.querySelectorAll('.farbwahl .fw button')].map(b=>b.dataset.f||'')})""")
            if not info["au"]:
                pg.evaluate("()=>{const m=document.getElementById('mMehr');m&&m.click();const a=document.getElementById('awBtn');a&&a.click()}"); pg.wait_for_timeout(300)
                info = pg.evaluate("""()=>({au:[...document.querySelectorAll('#awPanel [data-au]')].map(b=>b.dataset.au),
                  hg:[...document.querySelectorAll('#awPanel [data-hg]')].map(b=>b.dataset.hg),
                  fw:[...document.querySelectorAll('.farbwahl .fw button')].map(b=>b.dataset.f||'')})""")
            au = list(dict.fromkeys(info["au"])); hg = list(dict.fromkeys(x for x in info["hg"] if x)); fw = list(dict.fromkeys(info["fw"]))
            print(f"   {name}: {len(au)} Vorlagen, {len(fw)} Farben, {len(hg)} Hintergründe", flush=True)
            ok(len(au) >= 5 and len(fw) >= 5 and len(hg) >= 10, f"{name}: Auswahl gefunden")
            def setze(v):
                pg.evaluate("v=>{localStorage.setItem('pk:aussehen',JSON.stringify(Object.assign({fb:1},v)))}", v)
            def farbe(f, dunkel):
                pg.evaluate("([f,d])=>{localStorage.setItem('pk:farbe',f);localStorage.setItem('pk:theme',d?'dark':'light')}", [f, dunkel])
            def neu(ms):   # neu laden und warten, bis die Seite steht
                pg.reload(); pg.wait_for_function("()=>document.documentElement.hasAttribute('data-da')&&document.querySelector('#list .p')"); pg.wait_for_timeout(ms)
            # 1) jede Vorlage auf zwei Breiten (Standardfarbe)
            probleme = []
            for W, H in ((390, 844), (1280, 860)):
                pg.set_viewport_size({"width": W, "height": H})
                for a in au:
                    for k in ("oben", "menue"):
                        if a == "eigen": continue
                        setze({"au": a, **({"k": "menue"} if k == "menue" else {})}); neu(200)
                        l = pg.evaluate(LAGE)
                        f = [x for x, v in (("scrollt seitlich", l["scroll"]), ("Konto nicht frei", not l["konto"]), ("Suche verdeckt", not l["suche"]), ("Titel fehlt", not l["titel"])) if v]
                        if l["ueber"]: f.append("überlappt " + ",".join(l["ueber"]))
                        if f: probleme.append(f"{a}/{k} {W}: " + "; ".join(f))
                        if k == "oben":   # die Oeschberg-Liste in jeder Vorlage: nichts steht über, der Schieber ist ganz auf der Karte und lässt sich treffen
                            pg.evaluate("oeAuf(true,1)"); pg.wait_for_function("document.querySelectorAll('#list [data-act=oe]').length>9")
                            r = pg.evaluate("""()=>{const w=document.documentElement.clientWidth,s=document.querySelector('#list [data-act=oe]');s.scrollIntoView({block:'center'});const q=s.querySelector('i').getBoundingClientRect(),k=s.closest('.p').getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2),z=$('oeZu').getBoundingClientRect(),u=document.elementFromPoint(z.left+z.width/2,z.top+z.height/2);
                              return [document.documentElement.scrollWidth>w+2?'scrollt seitlich':'',t&&t.closest('[data-act=oe]')?'':'Schieber verdeckt',q.right<=k.right-4&&q.left>=k.left?'':'Schieber ragt aus der Karte',u===$('oeZu')?'':'«Zu meinen Pflanzen» verdeckt'].filter(Boolean)}""")
                            if r: probleme.append(f"{a} {W} Oeschberg-Liste: " + "; ".join(r))
            ok(not probleme, f"{name}: alle Vorlagen sauber auf Handy und Laptop " + json.dumps(probleme[:8], ensure_ascii=False))
            # 2) jede Farbe hell und dunkel: Lesbarkeit
            pg.set_viewport_size({"width": 390, "height": 844}); kontrast = []
            # Neu laden braucht es nur einmal, Farbe und Hell/Dunkel schalten im Betrieb um. Zwölf Karten reichen: alle sehen gleich aus, und axe rechnet pro Karte
            setze({"au": "feldbuch"}); neu(300); pg.add_script_tag(content=AXE)
            for f in fw:
                for d in (False, True):
                    pg.evaluate("([f,d])=>{const b=[...document.querySelectorAll('.farbwahl .fw button')].find(x=>(x.dataset.f||'')===f);b&&b.click();const t=document.documentElement.dataset.theme==='dark';if(t!==d){const s=document.getElementById('themeBtn')||document.querySelector('[data-theme-toggle],#dark');s?s.click():(document.documentElement.dataset.theme=d?'dark':'light')}}", [f, d])
                    pg.wait_for_timeout(250)
                    pg.evaluate("()=>{listeFertig();[...document.querySelectorAll('#list .p')].slice(12).forEach(e=>e.remove());[...document.querySelectorAll('#list .letter')].slice(3).forEach(e=>e.remove())}")
                    v = pg.evaluate(KONTRAST)
                    if v: kontrast.append(f"{f or 'Standard'} {'dunkel' if d else 'hell'}: {v[:3]}")
                    # Oeschberg-Liste: Titel, Leiste und ein paar Karten in jedem Zustand (hast du, hast du als, Schieber aus und an)
                    pg.evaluate("()=>{oeAuf(true,1)}"); pg.wait_for_function("()=>KAT&&oeListe().length>800")
                    pg.evaluate("""()=>{listeRest=null;const L=oeListe(),x=[L.find(p=>p.oe.gl),L.find(p=>p.oe.hab&&!p.oe.gl),L.find(p=>!p.oe.hab)],an=Object.assign({},L.find(p=>!p.oe.hab&&p!==x[2]));
                      OV.set(an.id,{kat:an.id});an.oe=Object.assign({},an.oe,{gl:true,hab:an});NOCH=new Set([an.id]);oeBand();OE=false;const lern=card(Object.assign({},an,{oe:undefined}));OE=true;$('list').innerHTML=x.concat([an]).map(card).join('')+lern;OV.delete(an.id);NOCH=new Set()}"""); pg.wait_for_timeout(120)
                    v = [x for q in ("#oeBand", ".bar", "#list") for x in pg.evaluate(KONTRAST.replace("axe.run(document", f"axe.run('{q}'"))]
                    if v: kontrast.append(f"Oeschberg-Liste {f or 'Standard'} {'dunkel' if d else 'hell'}: {v[:3]}")
                    pg.evaluate("()=>{oeAuf(false,1)}")
                    for wo, js in (("Rätsel", "()=>{lzClose();const o=rzHeute();o.x=null;o.t.v=[...rzErlaubt()].filter(w=>w.length===o.t.g.length&&w!==o.t.g).slice(0,3);rzSave(o);rzOpen()}"),):
                        pg.evaluate(js); pg.wait_for_timeout(420 if wo == "Rätsel" else 60)
                        v = pg.evaluate(KONTRAST.replace("axe.run(document", "axe.run('#lern'"))
                        if v: kontrast.append(f"{wo} {f or 'Standard'} {'dunkel' if d else 'hell'}: {v[:3]}")
                    pg.evaluate("lzClose()")
            ok(not kontrast, f"{name}: jede Farbe hell und dunkel gut lesbar " + json.dumps(kontrast[:8], ensure_ascii=False))
            # 3) jeder Hintergrund: Datei lädt, und Titel/Untertitel heben sich von der Grundfarbe des Hintergrunds ab
            # (axe sieht das Hintergrundbild nicht, darum hier selber gerechnet)
            fehlt, hk = [], []
            pg.on("response", lambda r: "/hintergrund/" in r.url and r.status >= 400 and fehlt.append(r.url.rsplit("/", 1)[-1]))
            for h in hg:
                setze({"au": "feldbuch", "hg": h}); neu(150)
                v = pg.evaluate("""()=>{const L=c=>{const m=c.match(/[\\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*m[0]+.7152*m[1]+.0722*m[2]};
                  const bg=getComputedStyle(document.getElementById('hgEbene')).backgroundColor;const out=[];
                  ['h1','#sub','#lernBtn'].forEach(q=>{const e=document.querySelector(q);if(!e)return;const a=L(getComputedStyle(e).color),b=L(bg);const k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
                    const eigen=getComputedStyle(e).backgroundColor;if(q==='#lernBtn'&&!/rgba\\(0, 0, 0, 0\\)/.test(eigen))return;if(k<4.5)out.push(q+' '+k.toFixed(2))});return out}""")
                if v: hk.append(f"{h}: {v}")
            ok(not fehlt, f"{name}: alle Hintergrund-Dateien da {fehlt[:5]}")
            ok(not hk, f"{name}: Text auf jedem Hintergrund lesbar " + json.dumps(hk[:8], ensure_ascii=False))
            ok(not errs, f"{name}: keine JS-Fehler {errs[:4]}")
            ctx.close()
        b.close()
finally:
    for pr in procs: pr.terminate()
print(f"{len(fails)} FEHLER" if fails else "ALLE OK")
