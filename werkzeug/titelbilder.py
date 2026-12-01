# Zeichnet die Titelbilder der Lerndokus (gleicher Stil für alle): pflanzenwerk/<slug>/titel.svg und pflanzenwerk/eigene.svg
# Aufruf: python3 werkzeug/titelbilder.py [Ziel-Repo ...]   (ohne Angabe: dieses Repo)
import os, sys
INK = "#24382c"; MOOS = "#3f6b4a"; BLATT = "#7fb877"; HELL = "#b7dba9"; TON = "#a9573a"; TON2 = "#c97d58"
ERDE = "#6b4a33"; ERDE2 = "#8a6345"; WASSER = "#5b9bd5"; WEISS = "#fbfaf4"
GRUND = {"minze": ("#dcebd8", "#c3dcbd"), "stroh": ("#efe6c8", "#e0d3a6"), "himmel": ("#d9e6ee", "#bdd2e0"), "flieder": ("#e6def0", "#d1c4e3")}
S = f'stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'

import re
def _eins(tag):
    # doppelte Attribute (Grundstrich + eigene Strichbreite): das letzte gilt
    kopf = re.match(r"<[a-zA-Z]+", tag).group(0); attr = {}
    for k, v in re.findall(r'([a-zA-Z0-9:-]+)="([^"]*)"', tag): attr[k] = v
    ende = "/>" if tag.endswith("/>") else ">"
    return kopf + "".join(f' {k}="{v}"' for k, v in attr.items()) + ende
def sauber(svg):
    return re.sub(r"<[a-zA-Z][^<>]*>", lambda m: _eins(m.group(0)), svg)
def rahmen(grund, motiv, titel):
    return sauber(_rahmen(grund, motiv, titel))
def _rahmen(grund, motiv, titel):
    a, b = GRUND[grund]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="{titel}">
<defs><filter id="k" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
<rect width="800" height="500" fill="{a}"/>
<circle cx="640" cy="120" r="70" fill="{WEISS}" opacity=".55"/>
<rect y="392" width="800" height="108" fill="{b}"/><line x1="0" y1="392" x2="800" y2="392" {S}/>
{motiv}
<rect width="800" height="500" fill="{a}" filter="url(#k)"/>
</svg>'''

def topf(cx, unten, b_oben, h, fill=TON):
    b_unten = b_oben * .72; r = 16
    return (f'<path d="M{cx-b_oben/2},{unten-h+r} L{cx-b_unten/2},{unten} L{cx+b_unten/2},{unten} L{cx+b_oben/2},{unten-h+r} Z" fill="{fill}" {S}/>'
            f'<rect x="{cx-b_oben/2-8}" y="{unten-h}" width="{b_oben+16}" height="{r+4}" rx="5" fill="{TON2 if fill==TON else fill}" {S}/>')

def blatt(x, y, l, w, winkel, fill=BLATT, ader=True):
    p = f'<g transform="translate({x},{y}) rotate({winkel})"><path d="M0,0 C{l*.3},{-w} {l*.75},{-w} {l},0 C{l*.75},{w} {l*.3},{w} 0,0 Z" fill="{fill}" {S}/>'
    if ader: p += f'<path d="M6,0 L{l*.85},0" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none"/>'
    return p + "</g>"

def keimling(x, y, h):
    return (f'<path d="M{x},{y} L{x},{y-h}" {S} fill="none"/>' + blatt(x, y-h, 26, 11, -150, HELL, False) + blatt(x, y-h, 26, 11, -30, HELL, False))

def stiel(d):
    return f'<path d="{d}" {S} stroke="{MOOS}" fill="none" stroke-width="7"/><path d="{d}" fill="none" stroke="{INK}" stroke-width="2" opacity="0"/>'

def saeen():
    m = f'<path d="M560,150 l70,-30 l28,64 l-70,30 z" fill="{WEISS}" {S}/>' + blatt(585, 175, 40, 14, -25, BLATT, False)
    for i, (x, y) in enumerate([(540, 215), (520, 245), (505, 272), (535, 290), (515, 318)]):
        m += f'<ellipse cx="{x}" cy="{y}" rx="7" ry="5" fill="{ERDE2}" {S} stroke-width="3"/>'
    m += f'<rect x="170" y="318" width="420" height="74" rx="6" fill="{WEISS}" {S}/><rect x="182" y="318" width="396" height="18" fill="{ERDE}"/>'
    for i in range(1, 7):
        m += f'<line x1="{170+i*60}" y1="318" x2="{170+i*60}" y2="392" {S} stroke-width="4"/>'
    for i, h in enumerate([40, 62, 30, 74, 52, 66, 24]):
        m += keimling(200 + i*60, 318, h)
    return m

def vegetativ():
    m = f'<path d="M150,385 l120,-16 l10,10 l-118,22 z" fill="#c9d1d4" {S}/><rect x="270" y="360" width="70" height="22" rx="8" transform="rotate(-8 270 360)" fill="{MOOS}" {S}/>'
    # Topf aufgeschnitten mit Wurzeln
    m += f'<path d="M430,250 L460,392 L600,392 L630,250 Z" fill="{ERDE}" {S}/>'
    for d in ["M530,290 q-20,30 -40,60", "M530,295 q10,40 30,70", "M530,300 q-40,20 -60,30", "M530,300 q30,15 55,25", "M530,310 q0,40 -10,60"]:
        m += f'<path d="{d}" stroke="{WEISS}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    m += f'<rect x="418" y="236" width="224" height="24" rx="5" fill="{TON2}" {S}/>'
    m += stiel("M530,300 L530,120")
    for y, s in [(150, 1), (195, 1), (240, 1)]:
        m += blatt(530, y, 70, 22, -35, BLATT) + blatt(530, y, 70, 22, -145, BLATT)
    m += blatt(530, 122, 40, 14, -80, HELL)
    return m

def blattsteck():
    m = f'<path d="M150,392 C220,330 580,330 650,392 Z" fill="{ERDE}" {S}/>'
    # Blattstück (Keil) mit Adern
    m += f'<path d="M260,345 L210,180 Q300,150 360,200 Z" fill="{BLATT}" {S}/><path d="M260,345 L240,200 M260,345 L290,180 M260,345 L330,205" stroke="{INK}" stroke-width="3" fill="none"/>'
    m += keimling(290, 352, 26)
    # rundes Blatt mit Stiel und Jungpflanzen
    m += f'<path d="M520,355 Q510,280 470,230" {S} stroke="{MOOS}" stroke-width="8" fill="none"/>'
    m += f'<ellipse cx="455" cy="190" rx="70" ry="58" fill="{BLATT}" {S} transform="rotate(-20 455 190)"/><path d="M470,230 L440,160" stroke="{INK}" stroke-width="3"/>'
    for x in (548, 575):
        m += f'<circle cx="{x}" cy="338" r="13" fill="{HELL}" {S} stroke-width="4"/>'
    return m

def topfen():
    m = topf(230, 392, 110, 100) + f'<rect x="183" y="292" width="94" height="10" fill="{ERDE}"/>' + stiel("M230,295 L230,215")
    m += blatt(230, 240, 50, 16, -35) + blatt(230, 240, 50, 16, -145) + blatt(230, 216, 36, 12, -80, HELL)
    m += f'<path d="M300,200 Q400,110 500,190" stroke="{INK}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round" fill="none"/><path d="M482,170 L502,192 L476,200" {S} fill="none"/>'
    m += topf(560, 392, 190, 160) + f'<rect x="482" y="234" width="156" height="12" fill="{ERDE}"/>' + stiel("M560,238 L560,130")
    for y in (200, 165):
        m += blatt(560, y, 70, 22, -35) + blatt(560, y, 70, 22, -145)
    return m + blatt(560, 132, 46, 15, -80, HELL)

def blume(x, y, r, farbe):
    return "".join(f'<circle cx="{x+r*.75*c}" cy="{y+r*.75*s}" r="{r*.55}" fill="{farbe}" {S} stroke-width="4"/>' for c, s in [(1, 0), (0, 1), (-1, 0), (0, -1)]) + f'<circle cx="{x}" cy="{y}" r="{r*.35}" fill="#f3c74a" {S} stroke-width="4"/>'

def rabatten():
    m = f'<path d="M90,392 C180,300 620,300 710,392 Z" fill="{ERDE}" {S}/>'
    for i, (x, y, f) in enumerate([(170, 350, "#8e6cc7"), (250, 320, "#f3c74a"), (330, 305, "#e2768a"), (470, 305, "#8e6cc7"), (550, 320, "#e2768a"), (630, 350, "#f3c74a")]):
        m += stiel(f"M{x},{y+30} L{x},{y}") + blatt(x, y+22, 30, 10, -30) + blatt(x, y+22, 30, 10, -150) + blume(x, y, 28, f)
    m += stiel("M400,320 L400,170")
    for y in (280, 240, 200):
        m += blatt(400, y, 60, 18, -40) + blatt(400, y, 60, 18, -140)
    m += f'<rect x="680" y="250" width="16" height="110" fill="{WEISS}" {S}/><rect x="650" y="230" width="76" height="40" rx="4" fill="{WEISS}" {S}/>'
    return m

def gefaesse():
    m = ""
    for d in ["M400,250 Q370,130 330,80", "M400,250 Q400,120 410,60", "M400,250 Q430,140 480,90", "M400,250 Q380,160 360,110", "M400,250 Q425,170 450,120"]:
        m += f'<path d="{d}" stroke="{MOOS}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="{d}" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    m += blume(320, 235, 26, "#e2768a") + blume(480, 230, 26, "#ffffff")
    m += f'<path d="M290,250 L310,392 L490,392 L510,250 Z" fill="#4f7a91" {S}/><rect x="278" y="238" width="244" height="24" rx="6" fill="#6f99ad" {S}/>'
    m += f'<path d="M510,262 Q560,290 545,350" stroke="{MOOS}" stroke-width="6" fill="none" stroke-linecap="round"/>'
    for x, y, w in [(525, 285, -10), (548, 315, 30), (545, 345, 70)]:
        m += blatt(x, y, 34, 13, w)
    return m

def nuetzlinge():
    m = blatt(120, 360, 560, 120, -12, BLATT)
    m += f'<g transform="rotate(-12 420 290)"><path d="M350,300 A70,62 0 0 1 490,300 Z" fill="#d63c2f" {S}/><line x1="420" y1="240" x2="420" y2="300" {S} stroke-width="4"/>'
    for x, y in [(385, 278), (395, 255), (450, 280), (445, 255), (420, 290)]:
        m += f'<circle cx="{x}" cy="{y}" r="7" fill="{INK}"/>'
    m += f'<path d="M490,300 a22,20 0 0 0 0,-38 z" fill="{INK}" {S}/><circle cx="500" cy="276" r="4" fill="{WEISS}"/></g>'
    for x, y in [(565, 255), (595, 245), (620, 250), (590, 268)]:
        m += f'<ellipse cx="{x}" cy="{y}" rx="9" ry="7" fill="#a6cf5a" {S} stroke-width="3"/>'
    return m

def spritzen():
    m = topf(600, 392, 120, 90) + stiel("M600,302 L600,215")
    for y in (275, 245):
        m += blatt(600, y, 55, 18, -35) + blatt(600, y, 55, 18, -145)
    m += f'<rect x="120" y="190" width="120" height="202" rx="28" fill="#e8c54a" {S}/><rect x="150" y="170" width="60" height="26" rx="6" fill="{MOOS}" {S}/>'
    m += f'<path d="M180,240 C260,250 300,280 330,230 L440,190" {S} stroke-width="7" fill="none"/><rect x="430" y="178" width="34" height="20" rx="4" transform="rotate(-20 430 178)" fill="{INK}"/>'
    import random; random.seed(3)
    for _ in range(46):
        t = random.random(); x = 470 + t*120; y = 180 + t*40 + random.uniform(-1, 1)*t*70
        m += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{random.uniform(2.5,5):.1f}" fill="{WASSER}" opacity=".85"/>'
    return m

def giessen():
    m = topf(570, 392, 130, 100) + f'<rect x="512" y="292" width="116" height="10" fill="{ERDE}"/>' + stiel("M570,296 L570,200")
    for y in (265, 230):
        m += blatt(570, y, 62, 20, -35) + blatt(570, y, 62, 20, -145)
    m += blatt(570, 202, 40, 13, -80, HELL)
    m += f'<g transform="rotate(18 300 230)"><rect x="180" y="170" width="170" height="130" rx="14" fill="{WASSER}" {S}/><path d="M350,200 L470,140 L480,155 L355,235" fill="{WASSER}" {S}/><rect x="462" y="128" width="26" height="36" rx="5" fill="#3f7fb8" {S}/><path d="M180,190 C120,190 120,280 180,280" {S} fill="none" stroke-width="10"/><path d="M210,170 C220,120 310,120 320,170" {S} fill="none" stroke-width="10"/></g>'
    for x, y in [(482, 205), (500, 230), (488, 255), (515, 262), (470, 240)]:
        m += f'<path d="M{x},{y} q-6,10 0,14 q6,-4 0,-14 z" fill="{WASSER}" {S} stroke-width="3"/>'
    for x, y in [(520, 287), (545, 284), (600, 286), (618, 289)]:
        m += f'<circle cx="{x}" cy="{y}" r="5" fill="{WEISS}" {S} stroke-width="2.5"/>'
    return m

def pinzieren():
    m = topf(400, 392, 140, 100) + stiel("M400,296 L400,175")
    for y in (270, 235, 200):
        m += blatt(400, y, 70, 22, -30) + blatt(400, y, 70, 22, -150)
    m += stiel("M400,236 Q440,215 455,185") + stiel("M400,236 Q360,215 345,185")
    m += blatt(455, 185, 30, 10, -70, HELL) + blatt(345, 185, 30, 10, -110, HELL)
    m += f'<line x1="372" y1="168" x2="428" y2="168" stroke="{INK}" stroke-width="4" stroke-dasharray="6 8"/>'
    m += f'<g transform="translate(18,-8) rotate(14 400 120)">' + stiel("M400,150 L400,110") + blatt(400, 130, 34, 12, -40, HELL) + blatt(400, 130, 34, 12, -140, HELL) + "</g>"
    m += f'<path d="M455,105 q22,-14 34,4 M462,128 q26,-2 30,16" {S} stroke-width="4" fill="none"/>'
    return m

def ruecken():
    m = ""
    for x in (140, 310, 490, 660):
        m += topf(x, 392, 96, 78) + stiel(f"M{x},316 L{x},250") + blatt(x, 285, 48, 16, -35) + blatt(x, 285, 48, 16, -145) + blatt(x, 252, 30, 10, -80, HELL)
    for x in (225, 400, 575):
        m += f'<path d="M{x-40},230 L{x+40},230 M{x-28},218 L{x-42},230 L{x-28},242 M{x+28},218 L{x+42},230 L{x+28},242" {S} stroke-width="5" fill="none"/>'
    return m

def ueberwintern():
    m = topf(400, 392, 120, 90) + stiel("M400,302 L400,215")
    for y, w in [(275, 35), (250, 145), (228, 30)]:
        m += blatt(400, y, 66, 14, -w) + blatt(400, y, 66, 14, -180+w)
    m += f'<path d="M250,392 C250,120 550,120 550,392" fill="{WEISS}" fill-opacity=".55" {S}/>'
    for x, y, r in [(140, 140, 22), (690, 250, 18), (110, 300, 14), (600, 90, 16), (220, 80, 12)]:
        m += "".join(f'<line x1="{x}" y1="{y}" x2="{x+r*c}" y2="{y+r*s}" {S} stroke-width="4"/>' for c, s in [(1, 0), (-1, 0), (.5, .87), (-.5, -.87), (.5, -.87), (-.5, .87)])
    m += f'<rect x="620" y="300" width="26" height="86" rx="13" fill="{WEISS}" {S}/><circle cx="633" cy="372" r="11" fill="{WASSER}" {S} stroke-width="3"/><line x1="633" y1="360" x2="633" y2="330" stroke="{WASSER}" stroke-width="6" stroke-linecap="round"/>'
    return m

def pelargonien():
    m = topf(400, 392, 150, 104)
    for x, y, r in [(340, 270, 40), (460, 268, 42), (400, 250, 46), (310, 235, 34), (492, 232, 36)]:
        m += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{BLATT}" {S}/><circle cx="{x}" cy="{y}" r="{r*.55}" fill="none" stroke="#5a8f4f" stroke-width="7"/>'
    for x, y, h in [(360, 140, "M390,240 Q370,190 360,150"), (450, 120, "M410,240 Q440,180 450,130"), (290, 175, "M370,245 Q320,215 292,185")]:
        m += stiel(h)
        for dx, dy in [(0, 0), (18, 8), (-18, 8), (10, -14), (-10, -14), (0, 16)]:
            m += f'<circle cx="{x+dx}" cy="{y+dy}" r="13" fill="#d8344a" {S} stroke-width="3.5"/>'
    return m

def eigene():
    m = f'<path d="M180,380 L180,170 Q290,140 400,180 Q510,140 620,170 L620,380 Q510,350 400,390 Q290,350 180,380 Z" fill="{WEISS}" {S}/><line x1="400" y1="180" x2="400" y2="390" {S} stroke-width="4"/>'
    for y in (220, 250, 280, 310):
        m += f'<line x1="215" y1="{y}" x2="370" y2="{y-6}" stroke="{INK}" stroke-width="3" opacity=".5"/>'
    return m + stiel("M500,330 L500,230") + blatt(500, 290, 60, 20, -35) + blatt(500, 290, 60, 20, -145) + blatt(500, 235, 40, 13, -80, HELL)

BILDER = [("saeen-und-keimarten", "minze", saeen, "Saatschale mit Keimlingen"),
          ("vegetative-vermehrung", "stroh", vegetativ, "Steckling mit Wurzeln im Topf"),
          ("blatt-und-blattteilstecklinge", "flieder", blattsteck, "Blattstecklinge in Erde"),
          ("topfen", "himmel", topfen, "Pflanze kommt in einen grösseren Topf"),
          ("rabatten-bepflanzen", "minze", rabatten, "Bepflanztes Beet"),
          ("gefaesse-bepflanzen", "stroh", gefaesse, "Bepflanztes Gefäss"),
          ("pflanzenschutz-mit-nuetzlingen", "flieder", nuetzlinge, "Marienkäfer und Blattläuse auf einem Blatt"),
          ("pflanzenschutzmittel-spritzen", "himmel", spritzen, "Rückenspritze sprüht auf eine Pflanze"),
          ("giessen-und-duengen", "minze", giessen, "Giesskanne und Dünger bei einer Topfpflanze"),
          ("pinzieren", "stroh", pinzieren, "Triebspitze wird ausgebrochen"),
          ("ruecken", "flieder", ruecken, "Töpfe werden auseinandergerückt"),
          ("pflanzen-ueberwintern", "himmel", ueberwintern, "Pflanze unter Vlies im Winter"),
          ("kulturablauf-pelargonien", "minze", pelargonien, "Blühende Pelargonie im Topf")]

if __name__ == "__main__":
    ziele = sys.argv[1:] or [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
    for z in ziele:
        os.makedirs(os.path.join(z, "pflanzenwerk"), exist_ok=True)
        open(os.path.join(z, "pflanzenwerk", "eigene.svg"), "w").write(rahmen("stroh", eigene(), "Eigene Lerndoku"))
        if os.path.isfile(os.path.join(z, "pflanzenwerk", "liste.json")) or z == ziele[0]:
            for slug, g, f, t in BILDER:
                d = os.path.join(z, "pflanzenwerk", slug)
                if os.path.isdir(d): open(os.path.join(d, "titel.svg"), "w").write(rahmen(g, f(), t))
    print("ok")
