"""Rätsel des Tages: raten, Hinweise, Statistik, Zusatz-Rätsel, Tastatur, kaputte Daten. Beide Seiten.
Aufruf: python3 werkzeug/test/t_raetsel.py"""
import json
import pfade
from playwright.sync_api import sync_playwright

procs, PAGES = pfade.seiten(9183, claude=False)
fails = 0
def ok(c, m):
    global fails
    print(("ok " if c else "FAIL ") + m)
    if not c: fails += 1
def route(r): return r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()
TAG = "n=>{const d=new Date();d.setDate(d.getDate()+n);return isoDay(d)}"
def tippe(pg, w):
    for c in w: pg.keyboard.press(c.lower())
    pg.keyboard.press("Enter"); pg.wait_for_timeout(40)
def frisch(pg):   # neues, offenes Rätsel mit bekannter Lösung
    return pg.evaluate("()=>{const o=rzLoad();return (o.x||o.t).g}")
def falsche(pg, g, n): return pg.evaluate("([g,n])=>[...rzErlaubt()].filter(w=>w.length===g.length&&w!==g).slice(0,n)", [g, n])
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url in PAGES.items():
        neu = lambda br=390: b.new_context(service_workers="block", viewport={"width": br, "height": 844}, timezone_id="Europe/Zurich")
        def seite(ctx, vor=""):
            ctx.route("**/*", route); ctx.add_init_script("localStorage.getItem('pk:rundgang')||localStorage.setItem('pk:rundgang','fertig2');" + vor)
            pg = ctx.new_page(); pg.errs = []; pg.on("pageerror", lambda e: pg.errs.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(700); return pg
        w = name + ":"
        ctx = neu(); pg = seite(ctx)
        ctx2 = neu(1280); pg2 = seite(ctx2)
        g = frisch(pg); ok(g and g == frisch(pg2), f"{w} auf Handy und PC heute das gleiche Rätsel ({len(g)} Buchstaben)"); ctx2.close()
        ok(f"{len(g)} Buchstaben" in pg.inner_text("#pdt .pdt-rz") and g.lower() not in pg.inner_text("#pdt .pdt-rz").lower(), f"{w} Einstieg bei der Pflanze des Tages, verrät nichts")
        ok(pg.evaluate("rzGat((plantOf(pdtLoad().id)||{}).la)") != g, f"{w} nie die Gattung der Pflanze des Tages")
        pg.click("#lernBtn"); pg.wait_for_timeout(150); ok(pg.locator('#lzCard [data-lz="raetsel"]').count() == 1, f"{w} Karte unter «Lernen»"); pg.click('#lzCard [data-lz="raetsel"]'); pg.wait_for_timeout(100)
        ok(pg.evaluate("lzView") == "raetsel" and pg.locator("#lzCard .rzr").count() == 6 and pg.locator("#lzCard .rzr.jetzt .rzc").count() == len(g) and pg.locator("#lzCard .rzh dt").count() == 0, f"{w} sechs Zeilen mit {len(g)} Feldern, am Anfang kein Hinweis")
        # ungültige Eingaben kosten keinen Versuch
        pg.keyboard.press("a"); pg.keyboard.press("Enter"); ok("Buchstaben" in pg.inner_text("#lzCard .rzm") and pg.locator("#lzCard .rzr.wack").count() == 1, f"{w} zu kurz: Meldung"); pg.keyboard.press("Backspace")
        tippe(pg, "X" * len(g)); ok("zählt nicht" in pg.inner_text("#lzCard .rzm") and pg.evaluate("rzLoad().t.v.length") == 0, f"{w} unbekanntes Wort zählt nicht")
        for _ in range(len(g) + 1): pg.keyboard.press("Backspace")
        F = falsche(pg, g, 5); erw = ["Pflanzenart", "Familie", "Merkmale", "Auf Deutsch", "Auf Deutsch"]
        tage = pg.evaluate("localStorage.getItem('pk:days')")
        for i, x in enumerate(F):
            if i == 1:   # mit der Bildschirm-Tastatur
                for c in x: pg.click(f'#lzCard [data-lz="rzk"][data-v="{c}"]')
                pg.click('#lzCard [data-lz="rzok"]'); pg.wait_for_timeout(40)
            else: tippe(pg, x)
            t = pg.locator("#lzCard .rzh dt").all_inner_texts()
            if not (pg.evaluate("rzLoad().t.v.length") == i + 1 and len(t) == min(i + 1, 4) and t[-1] in (erw[i], "Laub", "Blüte")): ok(False, f"{w} Versuch {i + 1} {x}: {t}"); break
        else: ok(True, f"{w} nach jedem falschen Versuch ein Hinweis mehr {t}")
        ok(g.lower() not in pg.inner_text("#lzCard .rzh").lower(), f"{w} die Hinweise nennen die Gattung nicht")
        # jede Gattung der Liste, nicht nur die von heute: manche heissen auf Deutsch gleich (Ginkgo, Phlox)
        alle = pg.evaluate("""()=>{const R=[];for(const [g,P] of rzWorte()){const T=rzTipps({g,v:Array(5).fill("A".repeat(g.length)),auf:false}),de=deMain(P.slice().sort((a,b)=>a.id<b.id?-1:1)[0]),z=T.at(-1);
          R.push([g,T.length>=4&&z[0]==="Auf Deutsch",T.some(t=>fold(t[1]).includes(fold(g))),fold(de).includes(fold(g))?z[1]!==de:z[1]===de])}return R}""")
        ok(all(x[1] and not x[2] and x[3] for x in alle), f"{w} auch bei allen {len(alle)} Gattungen nicht; sonst steht beim letzten Versuch der deutsche Name ganz da {[x for x in alle if not x[1] or x[2] or not x[3]][:4]}")
        tippe(pg, F[0]); ok("schon versucht" in pg.inner_text("#lzCard .rzm") and pg.evaluate("rzLoad().t.v.length") == 5, f"{w} gleiches Wort nochmals: Meldung, kein Versuch weg")
        for _ in range(len(g)): pg.keyboard.press("Backspace")
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('lzCard').scrollWidth<=$('lzCard').clientWidth+1"), f"{w} nichts steht über")
        # neu laden: Stand bleibt, die Ansicht kommt wieder
        pg.evaluate("sessionStorage.setItem('pkk:ansicht','lz:raetsel')"); pg.reload(); pg.wait_for_timeout(1300)
        ok(pg.evaluate("lzView==='raetsel'&&!$('lern').hidden&&rzLoad().t.v.length===5"), f"{w} nach dem Neuladen geht es am gleichen Ort weiter")
        tippe(pg, g); pg.wait_for_timeout(100); r = pg.evaluate("rzLoad().st")
        ok("Richtig, in 6 Versuchen" in pg.inner_text("#lzCard") and r == {"n": 1, "w": 1, "s": 1, "b": 1, "l": pg.evaluate(TAG, 0), "h": {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 1}}, f"{w} gelöst, Statistik stimmt {r}")
        ok(pg.locator("#lzCard .rzp li").count() >= 1 and pg.locator("#lzCard .rzp small").count() >= 1 and "Rätsel des Tages: gelöst" in pg.evaluate("$('pdt').textContent"), f"{w} zeigt die Pflanzen mit Merkmalen, Startseite weiss Bescheid")
        ok(pg.evaluate("localStorage.getItem('pk:days')") == tage, f"{w} zählt nicht als Lerntag")
        # Zusatz-Rätsel: eigene Runde, Statistik bleibt
        pg.click('#lzCard [data-lz="rzmehr"]'); pg.wait_for_timeout(60); g2 = frisch(pg)
        ok("Zusatz-Rätsel" in pg.inner_text("#lzTitle") and g2 != g and pg.evaluate("rzLoad().st.n") == 1, f"{w} Zusatz-Rätsel mit einer anderen Gattung")
        a = pg.locator('#lzCard [data-lz="rzauf"]'); a.click(); ok(not pg.evaluate("rzLoad().x.auf"), f"{w} «Auflösen» fragt nach"); a.click(); pg.wait_for_timeout(60)
        ok("nicht erraten" in pg.inner_text("#lzCard") and g2.lower() in pg.inner_text("#lzCard .rzloes").lower() and pg.evaluate("rzLoad().st.n") == 1, f"{w} aufgelöst: Lösung steht da, Statistik nur vom Tagesrätsel")
        n = pg.evaluate("rzWorte().get(rzLoad().x.g).length"); pg.click('#lzCard [data-lz="rzlern"]'); pg.wait_for_timeout(150)
        ok(pg.evaluate("([g,n])=>lzView==='run'&&Lr.total===n&&rzGat(plantOf(Lr.cur.item.id).la)===g", [g2, n]), f"{w} «Diese Pflanzen lernen» startet eine Runde mit {n}")
        pg.evaluate("()=>{Lr=null;lSave();lzClose()}"); pg.click('#pdt [data-pdt="raetsel"]'); pg.wait_for_timeout(60)
        ok(pg.evaluate("rzLoad().x") is None and "Rätsel des Tages" in pg.inner_text("#lzTitle"), f"{w} später wieder geöffnet: das Tagesrätsel, nicht das alte Zusatz-Rätsel"); pg.keyboard.press("Escape")
        ok(pg.evaluate("$('lern').hidden"), f"{w} Escape schliesst")
        # nächster Tag: neues Rätsel, Serie zählt weiter; Lücke: Serie beginnt neu; verloren: Serie null
        gestern = "(l,s)=>{const o=JSON.parse(localStorage.getItem('pk:raetsel')),d=new Date();d.setDate(d.getDate()-l);o.d=isoDay(d);o.st.l=isoDay(d);o.st.s=s;o.st.b=Math.max(o.st.b,s);localStorage.setItem('pk:raetsel',JSON.stringify(o))}"
        pg.evaluate(f"({gestern})(1,4)"); g3 = pg.evaluate("rzHeute().t.g"); ok(g3 not in (g, g2) and pg.evaluate("rzHeute().t.v.length") == 0, f"{w} am nächsten Tag ein neues Rätsel")
        pg.evaluate("rzOpen()"); tippe(pg, g3); r = pg.evaluate("rzLoad().st"); ok(r["s"] == 5 and r["b"] == 5 and r["h"]["1"] == 1 and "Beim ersten Versuch" in pg.inner_text("#lzCard") and "5 Tage nacheinander" in pg.inner_text("#lzCard"), f"{w} Serie zählt weiter {r['s']}")
        pg.evaluate(f"({gestern})(3,5)"); g4 = pg.evaluate("rzHeute().t.g"); pg.evaluate("rzOpen()"); tippe(pg, g4); ok(pg.evaluate("rzLoad().st.s") == 1 and pg.evaluate("rzLoad().st.b") == 5, f"{w} Tag ausgelassen: Serie beginnt neu, die beste bleibt")
        pg.evaluate(f"({gestern})(1,1)"); g5 = pg.evaluate("rzHeute().t.g"); pg.evaluate("rzOpen()")
        for x in falsche(pg, g5, 6): tippe(pg, x)
        ok(pg.evaluate("rzFertig(rzLoad().t)&&!rzGel(rzLoad().t)&&rzLoad().st.s===0") and g5.lower() in pg.inner_text("#lzCard .rzloes").lower(), f"{w} sechsmal falsch: Lösung, Serie null"); pg.evaluate("lzClose()")
        # Bewertung der Buchstaben, auch doppelte
        r = pg.evaluate("[rzWert('LILIUM','ALLIUM'),rzWert('AAAAA','VINCA'),rzWert('ROSA','ROSA'),rzWert('SEDUM','ERICA')].map(x=>x.join(''))")
        ok(r == ["tnoooo", "nnnno", "oooo", "ntnnn"], f"{w} Buchstaben richtig bewertet, doppelte nur so oft wie im Wort {r}")
        ok(pg.evaluate("[rzGat('× Cuprocyparis leylandii'),rzGat('x Fatshedera lizei'),rzGat('Aloë vera'),rzGat('')]") == ["CUPROCYPARIS", "FATSHEDERA", "ALOE", ""], f"{w} Gattung aus dem Namen")
        # Familie verrät die Gattung nicht
        r = pg.evaluate("[...rzWorte().keys()].filter(g=>rzTipps({g,v:['','','','','','']}).some(t=>t[0]==='Familie'&&fold(t[1]).startsWith(fold(g).slice(0,4))))"); ok(not r, f"{w} kein Familien-Hinweis verrät die Gattung {r[:4]}")
        r = pg.evaluate("[...rzWorte().keys()].filter(g=>rzTipps({g,v:['','','','','','']}).some(t=>fold(t[1]).split(/[^a-z]+/).includes(fold(g))&&t[0]!=='Auf Deutsch'))"); ok(not r, f"{w} kein Hinweis nennt die Gattung wörtlich (ausser der deutsche Name ist gleich) {r[:6]}")
        # Tastatur: Taste mit Enter gedrückt behält den Fokus
        pg.evaluate("()=>{const o=rzLoad();o.x=null;rzSave(o);rzMehr()}"); pg.evaluate("rzOpen()"); pg.focus('#lzCard [data-lz="rzk"][data-v="S"]'); pg.keyboard.press("Enter"); pg.keyboard.press("Enter")
        ok(pg.evaluate("[rzTyp,document.activeElement.dataset.v]") == ["SS", "S"], f"{w} Bildschirm-Taste per Tastatur: Fokus bleibt darauf"); pg.evaluate("lzClose()")
        # Besucher-Ansicht und kaputte Daten
        ok(pg.evaluate("()=>{const v=localStorage.getItem('pk:raetsel');window.PK_ANSICHT=1;const r=[rzHeute(),rzZeile(),rzKarte(),localStorage.getItem('pk:raetsel')===v];delete window.PK_ANSICHT;return r}") == [None, "", "", True], f"{w} Besucher sehen kein Rätsel, und nichts wird geschrieben")
        r = pg.evaluate("""()=>['kaputt','[]','{"d":5,"t":{"g":1},"st":"x","alt":7}','{"d":"2026-01-01","t":"<img>:x","alt":[null,3,"A"],"st":{"h":[1],"s":-4,"w":"9e99x"}}'].map(v=>{localStorage.setItem('pk:raetsel',v);const o=rzHeute();return !!(o&&o.t.g&&rzView().includes('rzk'))})"""); ok(r == [True] * 4, f"{w} kaputte Daten: es gibt einfach ein neues Rätsel {r}")
        ok(pg.evaluate("()=>{const A=ALL;ALL=A.slice(0,3);const r=rzHeute()===null&&/mindestens fünf/.test(rzView());ALL=A;return r}"), f"{w} zu wenige Pflanzen: klare Meldung")
        # langes Wort auf schmalem Handy
        pg.set_viewport_size({"width": 360, "height": 640}); pg.evaluate("()=>{const g=[...rzWorte().keys()].find(g=>g.length===10),o=rzHeute();o.t={g,v:[],auf:false};o.x=null;rzSave(o);rzOpen()}"); pg.wait_for_timeout(80)
        ok(pg.evaluate("$('lzCard').scrollWidth<=$('lzCard').clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.rzk button')].every(b=>b.offsetWidth>=26&&b.offsetHeight>=38)"), f"{w} 10 Buchstaben passen auf ein schmales Handy")
        ok(not pg.errs, f"{w} keine JS-Fehler {pg.errs}"); ctx.close()
    b.close()
finally:
    for x in procs: x.terminate()
print("ALLE OK" if not fails else f"{fails} FEHLER")
raise SystemExit(1 if fails else 0)
