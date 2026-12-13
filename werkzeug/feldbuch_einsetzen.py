"""Setzt das Feldbuch-Design (werkzeug/feldbuch.css) in eine fertige Seite ein. Kann mehrmals laufen (ersetzt den alten Block).
Aufruf: python3 werkzeug/feldbuch_einsetzen.py <seite.html> <josua|nuria> [aussehen.js]
Was passiert:
 1. Schriften: EB Garamond (Text), Courier Prime (Latein, Knöpfe), Caveat (deutsche Namen) statt Figtree/Newsreader.
 2. <style id="feldbuch"> vor </body> (zuletzt, damit es gewinnt). Nuria bekommt Blau als Akzent.
 3. Aussehen: neuer Aufbau «Feldbuch» (Seitenleiste rechts, 2 Spalten, ganz breit) als erster und Standard.
    Einmalig (Merker fb im gespeicherten Aussehen): alte Wahl von Aufbau, Hintergrund und Farbe zurück auf Feldbuch.
 4. Farbwahl: helle Farben werden getöntes Papier statt Weiss."""
import os, re, sys

pfad, wer = sys.argv[1], sys.argv[2]
W = os.path.dirname(os.path.abspath(__file__))
css = open(os.path.join(W, "feldbuch.css"), encoding="utf-8").read()
if wer == "nuria":
    css += """
/* Nuria: blau */
:root{--accent:#2c5a85;--accent-soft:#dde6ef}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--accent:#9cbfe6;--accent-soft:#2b3a4d}}
:root[data-theme="dark"]{--accent:#9cbfe6;--accent-soft:#2b3a4d}
"""
FONTS = "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&family=EB+Garamond:ital,wght@0,400;0,500;0,700;1,400;1,500&display=swap"

def aussehen(s):
    """Änderungen am Aussehen-Code (in der Seite und in werkzeug/aussehen.js gleich). Claude-Versionen haben ihn nicht."""
    if "const AAU=[" not in s:
        return s
    if '["feldbuch","Feldbuch"' not in s:
        a = 'const AAU=[["klassisch"'
        assert s.count(a) == 1, "AAU"
        s = s.replace(a, 'const AAU=[["feldbuch","Feldbuch","rechts","raster2","voll","normal","normal"],["klassisch"')
    a = '?v.au:"klassisch",k:'
    if a in s:
        s = s.replace(a, '?v.au:"feldbuch",k:')
    a = 'const aLesen=()=>{let v={};try{v=JSON.parse(localStorage.getItem(AK)||"{}")||{}}catch(e){}'
    m = a + '\n  /* einmalig: auf das neue Feldbuch-Design umstellen (Knopf-Reihenfolge und Konto-Platz bleiben) */\n  if(!v.fb){v={fb:1,r:v.r,k:v.k};try{const t=JSON.stringify(v);(typeof store!=="undefined"&&store.set)?store.set(AK,t):localStorage.setItem(AK,t);localStorage.removeItem("pk:farbe")}catch(e){}}'
    if m not in s:
        assert s.count(a) == 1, "aLesen"
        s = s.replace(a, m)
    # gespeichert wird immer mit Merker, damit die Umstellung nur einmal passiert
    a = 'const aSchreiben=v=>{v=Object.assign({},v);'
    if a in s:
        s = s.replace(a, 'const aSchreiben=v=>{v=Object.assign({fb:1},v);')
    else:
        assert 'Object.assign({fb:1},v)' in s, "aSchreiben"
    # «Alles zurücksetzen» führt zurück zum Feldbuch
    s = s.replace('if("aZurueck" in b.dataset)v={hg:v.hg,au:"klassisch",k:"oben"};', 'if("aZurueck" in b.dataset)v={hg:v.hg,au:"feldbuch",k:"oben"};')
    # neuer Reiter «Farbe»: zeigt dieselben Farben wie «Farbe der Seite» im Menü «Mehr»
    a = 'const tabs=[["hg","Hintergrund"],["au","Vorlagen"],["ei","Selber anpassen"]];'
    if a in s:
        s = s.replace(a, 'const tabs=[["au","Vorlagen"],["fa","Farbe"],["hg","Hintergrund"],["ei","Selber anpassen"]];')
    a = '<div class="aw-seite" role="tabpanel" id="awSeite-ei" aria-labelledby="awTab-ei">'
    if 'id="awSeite-fa"' not in s:
        assert s.count(a) == 1, "awSeite-ei"
        s = s.replace(a, '<div class="aw-seite" role="tabpanel" id="awSeite-fa" aria-labelledby="awTab-fa"><p class="aw-h">Die Farbe tönt das Papier, die Knöpfe und das Menü. «Standard» ist das Feldbuch.</p><div class="aw-fa" id="awFarben"></div></div>\n' + a)
    a = 'function aAnwenden(){'
    if 'function aFarbenUi(' not in s:
        assert s.count(a) == 1, "aAnwenden"
        s = s.replace(a, '/* Reiter «Farbe»: Knöpfe aus der Farbwahl (Menü «Mehr») übernehmen; ein Klick wählt dort dieselbe Farbe */\nfunction aFarbenUi(){const fa=document.getElementById("awFarben");if(!fa)return;const src=[...document.querySelectorAll(".farbwahl .fw button")];\n  fa.innerHTML=src.map(b=>{const f=b.dataset.f||"";return `<button type="button" class="aw-f" data-fw="${f}" aria-pressed="${b.getAttribute("aria-pressed")==="true"}"><i style="${f?(b.getAttribute("style")||""):""}"></i><span>${f||"Standard"}</span></button>`}).join("")+(window.fbKombiHtml?window.fbKombiHtml():"")}\n' + a)
        s = s.replace('aFarbe();aKonto(', 'aFarbe();aFarbenUi();aKonto(', 1)
    a = 'const t=e.target.closest("[data-tab]");if(t){zeige(t.dataset.tab,false);return}'
    if 'data-fw' not in s.split(a)[1][:300] if a in s else False:
        s = s.replace(a, a + '\n    const fw=e.target.closest("[data-fw]");if(fw){const q=document.querySelector(`.farbwahl .fw button[data-f="${fw.dataset.fw}"]`);if(q)q.click();aFarbenUi();const n=p.querySelector(`[data-fw="${fw.dataset.fw}"]`);if(n)n.focus({preventScroll:true});return}', 1)
    a = '<span>${f||"Standard"}</span></button>`}).join("")}'
    s = s.replace(a, '<span>${f||"Standard"}</span></button>`}).join("")+(window.fbKombiHtml?window.fbKombiHtml():"")}')
    return s

s = open(pfad, encoding="utf-8").read()
# 1) Schriften
s, n = re.subn(r'(<link id="gfont" href=")[^"]*(")', lambda m: m.group(1) + FONTS + m.group(2), s)
assert n == 1, "gfont"
if 'if(l.sheet)l.media="all"' not in s:  # nur einmal einsetzen (sonst wird die Zeile bei jedem Lauf länger)
    s = s.replace('l.addEventListener("load",()=>{l.media="all"})})()', 'if(l.sheet)l.media="all";else l.addEventListener("load",()=>{l.media="all"})})()')
# 2) Stil-Block
s = re.sub(r'\n?<style id="feldbuch">.*?</style>\n?', "\n", s, flags=re.S)
s = re.sub(r'\n?<script id="feldbuch-js">.*?</script>\n?', "\n", s, flags=re.S)
i = s.rfind("</body>")
assert i > 0
js = open(os.path.join(W, "feldbuch.js"), encoding="utf-8").read()
s = s[:i] + '<style id="feldbuch">\n' + css.strip() + "\n</style>\n" + '<script id="feldbuch-js">\n' + js.strip() + "\n</script>\n" + s[i:]
s = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#ede4d3">', s, count=1)
# 3) Aussehen
s = aussehen(s)
# 4) Farbwahl: Papier statt Weiss
alt = ':[c(40,96),"#ffffff",c(40,14),c(15,36),c(30,86),c(55,s<.5?34:h>=40&&h<=200?28:36),"#ffffff",c(55,91),c(30,88)]'
neu = ':[c(28,89),c(30,95),c(30,15),c(14,36),c(22,80),c(55,s<.5?34:h>=40&&h<=200?28:36),"#fffdf5",c(35,87),c(22,84)]'
if alt in s:
    s = s.replace(alt, neu)
assert neu in s, "Farbwahl"
open(pfad, "w", encoding="utf-8").write(s)
if len(sys.argv) > 3:
    a = open(sys.argv[3], encoding="utf-8").read()
    open(sys.argv[3], "w", encoding="utf-8").write(aussehen(a))
print("feldbuch ok:", pfad, len(s))
