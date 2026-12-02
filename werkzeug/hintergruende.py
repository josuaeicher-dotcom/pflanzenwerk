"""Schreibt die 30 Hintergründe für «Hintergrund und Aufbau» als eigene SVG-Dateien nach <repo>/hintergrund/.
Jede Datei wird auf der Seite nur geladen, wenn sie gewählt ist. Aufruf: python3 werkzeug/hintergruende.py <repo> [<repo2> ...]"""
import json, math, os, random, re, sys
import xml.etree.ElementTree as ET
# ---------- 30 Hintergründe
W_,H_=1280,860
def rnd(seed): r=random.Random(seed);return r
def leafp(x,y,s,rot,c,o,blur=0,vein="rgba(255,255,255,.14)"):
    f=f' filter="url(#b{blur})"' if blur else ""
    return f'<g transform="translate({x:.0f} {y:.0f}) rotate({rot:.0f}) scale({s:.2f})" opacity="{o}"{f}><path d="M0 0C120-40 260 20 300 160 160 200 30 140 0 0Z" fill="{c}"/><path d="M0 0C110 40 210 90 300 160" fill="none" stroke="{vein}" stroke-width="2"/></g>'
def defs(): return '<defs><filter id="b1" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="20"/></filter><filter id="b2" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter><filter id="b3" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="45"/></filter></defs>'
def svg(body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 860" preserveAspectRatio="xMidYMid slice">{defs()}{body}</svg>'
def glow(cx,cy,r,c,o=.6): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}" opacity="{o}" filter="url(#b3)"/>'
def bg_blaetter(t):
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(1000,60,380,"#1d4a37")}'+leafp(980,-120,1.6,35,"#2c7a58",.55,2)+leafp(1180,180,1.1,110,"#1f5c42",.7)+leafp(-120,520,1.8,-20,"#2c7a58",.5,2)+leafp(140,700,1.2,-70,"#1f5c42",.75)+leafp(620,760,1.4,-30,"#24684b",.45,1)+leafp(330,-90,1,60,"#24684b",.5,1))
def bg_monstera(t):
    def m(x,y,s,rot,o):
        slits="".join(f'<path d="M150 {40+i*28}L{250+(i%2)*20} {20+i*30}" stroke="{t["base"]}" stroke-width="14" stroke-linecap="round"/>' for i in range(6))
        holes="".join(f'<ellipse cx="{120+i*22}" cy="{90+i*26}" rx="9" ry="16" fill="{t["base"]}"/>' for i in range(4))
        return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})" opacity="{o}"><path d="M20 160C0 60 90 0 170 10 270 20 320 110 300 190 280 270 190 310 120 290 60 270 30 230 20 160Z" fill="#2f8a5f"/>{slits}{holes}<path d="M40 200 C110 150 170 110 260 40" stroke="#1d5c3e" stroke-width="5" fill="none"/></g>'
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>'+m(900,-60,1.7,20,.9)+m(-120,480,1.5,-30,.85)+m(520,640,1.0,10,.5)+m(1100,520,1.1,140,.75))
def bg_farn(t):
    def f(x,y,L,rot,o,c):
        s=f'<g transform="translate({x} {y}) rotate({rot})" opacity="{o}"><path d="M0 0L0 {-L}" stroke="{c}" stroke-width="3"/>'
        for i in range(1,26):
            yy=-L*i/26;w=(1-i/26)*L*.32+8
            s+=f'<path d="M0 {yy:.0f}q{w*.6:.0f} -10 {w:.0f} -{w*.5:.0f}" stroke="{c}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0 {yy:.0f}q-{w*.6:.0f} -10 -{w:.0f} -{w*.5:.0f}" stroke="{c}" stroke-width="5" fill="none" stroke-linecap="round"/>'
        return s+"</g>"
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(640,300,420,"#22402a",.7)}'+f(160,900,700,-25,.6,"#3c7a4a")+f(1150,920,760,20,.55,"#3c7a4a")+f(700,960,520,5,.3,"#2d6040")+f(1300,300,500,-60,.35,"#2d6040"))
def bg_graeser(t):
    r=rnd(4);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(980,180,260,"#ffcf8a",.55)}'
    for i in range(160):
        x=r.uniform(-20,1300);h=r.uniform(120,420);b=r.uniform(-60,60);c=r.choice(["#3e5a2c","#566e33","#2f4723","#6b7d3a"])
        s+=f'<path d="M{x:.0f} 860Q{x+b*.3:.0f} {860-h*.6:.0f} {x+b:.0f} {860-h:.0f}" stroke="{c}" stroke-width="{r.uniform(2,6):.1f}" fill="none" stroke-linecap="round" opacity=".85"/>'
    return svg(s)
def bg_huegel(t):
    cs=t["hills"];s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(300,120,220,"#ffffff",.7)}'
    for k,c in enumerate(cs):
        y=420+k*95;s+=f'<path d="M0 {y}C200 {y-80} 420 {y-20} 640 {y-60}S1040 {y-120} 1280 {y-40}V860H0Z" fill="{c}"/>'
    return svg(s)
def bg_topo(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for cx,cy,n in [(300,250,14),(1000,620,16)]:
        for i in range(n):
            rx=40+i*34;ry=26+i*24;s+=f'<ellipse cx="{cx+i*6}" cy="{cy-i*3}" rx="{rx}" ry="{ry}" transform="rotate({-12+i} {cx} {cy})" fill="none" stroke="{t["line"]}" stroke-width="1.4" opacity="{.75-i*.03:.2f}"/>'
    return svg(s)
def bg_petals(t):
    r=rnd(7);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for i in range(70):
        x,y=r.uniform(0,1280),r.uniform(0,860);sc=r.uniform(.5,1.6);c=r.choice(["#f6b7cb","#f29cb8","#fbd3df","#e98bab"])
        s+=f'<path transform="translate({x:.0f} {y:.0f}) rotate({r.uniform(0,360):.0f}) scale({sc:.2f})" d="M0 0C10-14 30-14 34 0 30 14 10 14 0 0Z" fill="{c}" opacity="{r.uniform(.35,.8):.2f}"/>'
    return svg(s)
def bg_bokeh(t):
    r=rnd(9);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for i in range(38):
        s+=f'<circle cx="{r.uniform(0,1280):.0f}" cy="{r.uniform(0,860):.0f}" r="{r.uniform(20,110):.0f}" fill="{r.choice(t["dots"])}" opacity="{r.uniform(.15,.5):.2f}" filter="url(#b{r.choice([1,2])})"/>'
    return svg(s)
def bg_glashaus(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(640,700,420,"#ff9a5c",.7)}{glow(300,200,260,"#ffcf8a",.4)}'
    s+="".join(f'<path d="M{x} 860L{x} 300" stroke="#1d1410" stroke-width="5" opacity=".55"/>' for x in range(0,1300,160))
    s+='<path d="M0 300Q640 -40 1280 300" stroke="#1d1410" stroke-width="7" fill="none" opacity=".55"/>'+"".join(f'<path d="M{x} 300L640 120" stroke="#1d1410" stroke-width="3" opacity=".35"/>' for x in range(0,1300,160))
    s+="".join(f'<path d="M0 {y}H1280" stroke="#1d1410" stroke-width="3" opacity=".35"/>' for y in (480,660))
    return svg(s)
def bg_teich(t):
    r=rnd(3);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    s+="".join(f'<ellipse cx="{640+i*7}" cy="{430}" rx="{120+i*90}" ry="{60+i*45}" fill="none" stroke="#9fd6e0" stroke-width="1.2" opacity="{.3-i*.03:.2f}"/>' for i in range(9))
    for x,y,R in [(1050,140,110),(170,690,130),(900,700,80),(300,120,70),(1180,520,60)]:
        s+=f'<g transform="translate({x} {y})"><path d="M0 0L{R} -{R*0.25:.0f}A{R} {R} 0 1 1 {R} {R*0.25:.0f}Z" fill="#3f8a5a" opacity=".85"/><path d="M0 0L{R*.9:.0f} 0" stroke="#2c6a43" stroke-width="2"/></g>'
    s+='<g transform="translate(1000 170)"><circle r="16" fill="#f4c6d6"/><circle r="7" fill="#f6d36b"/></g>'
    return svg(s)
def bg_ringe(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'+"".join(f'<circle cx="1050" cy="760" r="{30+i*26+ (i%3)*4}" fill="none" stroke="{t["line"]}" stroke-width="{1+(i%4==0)*1.5}" opacity="{.6-i*.012:.2f}"/>' for i in range(40))
    return svg(s)
def bg_wurzeln(t):
    r=rnd(11);s=f'<rect width="1280" height="860" fill="{t["base"]}"/><rect width="1280" height="120" fill="#6b8f4e" opacity=".35"/>'
    def root(x,y,a,L,w,d):
        nonlocal s
        if d==0 or L<12: return
        x2=x+math.cos(a)*L;y2=y+math.sin(a)*L
        s+=f'<path d="M{x:.0f} {y:.0f}L{x2:.0f} {y2:.0f}" stroke="#c9a77c" stroke-width="{w:.1f}" stroke-linecap="round" opacity=".55"/>'
        for _ in range(2): root(x2,y2,a+r.uniform(-.6,.6),L*r.uniform(.65,.85),w*.7,d-1)
    for x in (180,640,1100): root(x,110,math.pi/2,120,9,7)
    return svg(s)
def bg_lavendel(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(640,260,360,"#ffd9b0",.5)}'
    for i in range(-14,15):
        s+=f'<path d="M640 330L{640+i*130} 860" stroke="#7a5bb3" stroke-width="{10+abs(i)*2}" opacity=".55" stroke-dasharray="3 9"/>'
    return svg(s)
def bg_wald(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    def tree(x,b,h,c): return f'<path d="M{x} {b-h}L{x+h*.28:.0f} {b}H{x-h*.28:.0f}Z" fill="{c}"/>'
    r=rnd(5)
    for k,(b,c,hh) in enumerate([(620,"#3c5566",260),(720,"#2c4150",320),(860,"#1c2c37",400)]):
        s+="".join(tree(x+r.uniform(-30,30),b,hh*r.uniform(.6,1.1),c) for x in range(-40,1340,110-k*10))
        s+=f'<rect y="{b-60}" width="1280" height="80" fill="#cfe0e8" opacity=".12" filter="url(#b1)"/>'
    return svg(s)
def bg_herbst(t):
    r=rnd(8);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for i in range(34):
        x,y=r.uniform(0,1280),r.uniform(0,860);sc=r.uniform(.5,1.5);c=r.choice(["#d9682b","#e8a33d","#b8432b","#c98a2e"])
        s+=f'<path transform="translate({x:.0f} {y:.0f}) rotate({r.uniform(0,360):.0f}) scale({sc:.2f})" d="M0 -40L10 -14 34 -22 22 0 40 10 14 14 16 38 0 22-16 38-14 14-40 10-22 0-34-22-10-14Z" fill="{c}" opacity="{r.uniform(.4,.85):.2f}"/>'
    return svg(s)
def bg_winter(t):
    r=rnd(12);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(900,200,300,"#ffffff",.8)}'
    s+="".join(f'<circle cx="{r.uniform(0,1280):.0f}" cy="{r.uniform(0,860):.0f}" r="{r.uniform(1,4):.1f}" fill="#ffffff" opacity="{r.uniform(.4,.9):.2f}"/>' for i in range(220))
    s+='<path d="M0 760C300 700 600 780 900 730S1200 720 1280 740V860H0Z" fill="#ffffff" opacity=".8"/>'
    return svg(s)
def bg_moos(t):
    r=rnd(13);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    s+="".join(f'<circle cx="{r.uniform(0,1280):.0f}" cy="{r.uniform(0,860):.0f}" r="{r.uniform(3,14):.0f}" fill="{r.choice(["#4f7a35","#6b9440","#3c6229","#86a94e"])}" opacity="{r.uniform(.25,.6):.2f}"/>' for i in range(900))
    return svg(s)
def bg_linien(t):
    def fl(x,y,s): return f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke="{t["line"]}" stroke-width="1.6"><path d="M0 300C10 200-10 120 0 0"/><path d="M0 200C-40 180-70 150-80 110 -40 120-10 150 0 200Z"/><path d="M0 140C40 120 70 90 80 50 40 60 10 90 0 140Z"/>{"".join(f"<ellipse cx=0 cy=-22 rx=12 ry=26 transform=\"rotate({a})\"/>" for a in range(0,360,45))}<circle r="8"/></g>'
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>'+fl(1100,520,1.3)+fl(120,600,1.0)+fl(980,120,.7)+fl(520,820,.8))
def bg_aurora(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for k,(c,y) in enumerate([("#2fd39a",220),("#3fa3e0",300),("#9b6be0",380)]):
        s+=f'<path d="M-100 {y}C200 {y-160} 500 {y+120} 800 {y-60}S1200 {y-120} 1400 {y}" stroke="{c}" stroke-width="90" fill="none" opacity=".35" filter="url(#b1)"/>'
    r=rnd(2);s+="".join(f'<circle cx="{r.uniform(0,1280):.0f}" cy="{r.uniform(0,860):.0f}" r="{r.uniform(.6,1.8):.1f}" fill="#fff" opacity="{r.uniform(.3,.8):.2f}"/>' for i in range(120))
    return svg(s)
def bg_sonnenbl(t):
    def sf(x,y,R,o): return f'<g transform="translate({x} {y})" opacity="{o}">{"".join(f"<ellipse cx=0 cy={-R*1.25:.0f} rx={R*.22:.0f} ry={R*.5:.0f} fill=#f2c230 transform=\"rotate({a})\"/>" for a in range(0,360,20))}<circle r="{R}" fill="#6b4a1e"/>{"".join(f"<circle cx={math.cos(a)*R*.6:.0f} cy={math.sin(a)*R*.6:.0f} r=3 fill=#3d2a10/>" for a in [i*0.5 for i in range(13)])}</g>'
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>'+sf(1120,140,90,.95)+sf(150,760,110,.9)+sf(820,820,60,.6)+sf(380,60,45,.5))
def bg_wueste(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(1000,160,140,"#fff2c8",.9)}<path d="M0 640C300 590 700 680 1280 610V860H0Z" fill="#e0a86b"/><path d="M0 730C400 690 800 760 1280 710V860H0Z" fill="#c98b52"/>'
    def ca(x,h): return f'<g fill="#3f6b45"><rect x="{x}" y="{700-h}" width="34" height="{h}" rx="17"/><rect x="{x-40}" y="{700-h*.7:.0f}" width="22" height="{h*.35:.0f}" rx="11"/><rect x="{x-40}" y="{700-h*.42:.0f}" width="50" height="20" rx="10"/><rect x="{x+52}" y="{700-h*.85:.0f}" width="22" height="{h*.4:.0f}" rx="11"/><rect x="{x+24}" y="{700-h*.5:.0f}" width="50" height="20" rx="10"/></g>'
    return svg(s+ca(160,240)+ca(1100,300)+ca(720,150))
def bg_regen(t):
    r=rnd(21);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(400,300,380,"#3b6a7a",.6)}'
    for i in range(140):
        x,y,R=r.uniform(0,1280),r.uniform(0,860),r.uniform(3,16)
        s+=f'<g opacity="{r.uniform(.35,.8):.2f}"><ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{R*.8:.1f}" ry="{R:.1f}" fill="#bfe3ee" opacity=".18"/><ellipse cx="{x-R*.25:.0f}" cy="{y-R*.35:.0f}" rx="{R*.2:.1f}" ry="{R*.3:.1f}" fill="#ffffff" opacity=".7"/></g>'
    return svg(s)
def bg_kirsch(t):
    r=rnd(22);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    def br(x,y,a,L,w,d):
        nonlocal s
        if d==0: return
        x2=x+math.cos(a)*L;y2=y+math.sin(a)*L
        s+=f'<path d="M{x:.0f} {y:.0f}L{x2:.0f} {y2:.0f}" stroke="#4a2e2a" stroke-width="{w:.1f}" stroke-linecap="round"/>'
        if d<4:
            for _ in range(3): s+=f'<circle cx="{x2+r.uniform(-18,18):.0f}" cy="{y2+r.uniform(-18,18):.0f}" r="{r.uniform(6,11):.0f}" fill="{r.choice(["#f7c6d6","#f3a9c1","#fde2ea"])}"/>'
        for da in (-.45,.4): br(x2,y2,a+da+r.uniform(-.2,.2),L*.72,w*.68,d-1)
    br(1300,40,math.pi*0.85,170,16,6);br(-30,820,-math.pi*.22,150,13,5)
    return svg(s)
def bg_raster(t):
    s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(900,300,400,"#7fd1a4",.35)}'
    s+="".join(f'<path d="M{x} 0V860" stroke="{t["line"]}" stroke-width="{4 if x%320==0 else 1.5}"/>' for x in range(0,1281,80))
    s+="".join(f'<path d="M0 {y}H1280" stroke="{t["line"]}" stroke-width="{4 if y%240==0 else 1.5}"/>' for y in range(0,861,60))
    return svg(s+leafp(1000,560,1.4,-40,"#3f8a5a",.6,2)+leafp(80,40,1.1,30,"#3f8a5a",.5,2))
def bg_samen(t):
    r=rnd(23);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    def seed(x,y,sc,rot): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({rot:.0f}) scale({sc:.2f})" stroke="{t["line"]}" stroke-width="1.2" fill="none" opacity=".75"><path d="M0 0V40"/>{"".join(f"<path d=\"M0 0L{math.cos(a)*26:.0f} {math.sin(a)*26-10:.0f}\"/>" for a in [i*0.35-3.1 for i in range(10)])}<ellipse cx="0" cy="44" rx="2.5" ry="6" fill="{t["line"]}"/></g>'
    s+="".join(seed(r.uniform(0,1280),r.uniform(0,860),r.uniform(.6,1.8),r.uniform(-40,40)) for i in range(40))
    s+=f'<g transform="translate(140 640)" stroke="{t["line"]}" fill="none" opacity=".8"><path d="M0 0V240" stroke-width="3"/>{"".join(f"<path d=\"M0 0L{math.cos(a)*90:.0f} {math.sin(a)*90:.0f}\"/>" for a in [i*0.2 for i in range(32)])}</g>'
    return svg(s)
def bg_kelp(t):
    r=rnd(24);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>{glow(640,-60,420,"#3fb7c4",.45)}'
    for i in range(14):
        x=r.uniform(0,1280);c=r.choice(["#1f6b5a","#2a8370","#16574a"])
        d=f"M{x:.0f} 880"+"".join(f" Q{x+(30 if k%2 else -30)+k*4:.0f} {880-k*70-35} {x+k*4:.0f} {880-(k+1)*70}" for k in range(r.randint(6,11)))
        s+=f'<path d="{d}" stroke="{c}" stroke-width="{r.uniform(14,28):.0f}" fill="none" stroke-linecap="round" opacity=".75"/>'
    s+="".join(f'<circle cx="{r.uniform(0,1280):.0f}" cy="{r.uniform(0,860):.0f}" r="{r.uniform(2,6):.0f}" fill="none" stroke="#bfeef0" opacity=".5"/>' for i in range(40))
    return svg(s)
def bg_mosaik(t):
    r=rnd(25);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for y in range(0,900,80):
        for x in range(-40,1320,92):
            o=(y//80)%2*46;c=r.choice(t["dots"])
            s+=f'<path d="M{x+o} {y}L{x+o+92} {y}L{x+o+46} {y+80}Z" fill="{c}" opacity="{r.uniform(.25,.7):.2f}"/><path d="M{x+o+46} {y+80}L{x+o+138} {y+80}L{x+o+92} {y}Z" fill="{r.choice(t["dots"])}" opacity="{r.uniform(.2,.6):.2f}"/>'
    return svg(s)
def bg_gluehw(t):
    r=rnd(26);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    s+='<path d="M0 700C200 650 400 720 640 680S1000 640 1280 690V860H0Z" fill="#0b120c"/>'
    for i in range(60):
        x,y=r.uniform(0,1280),r.uniform(200,820);s+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(6,16):.0f}" fill="#e8f27a" opacity=".25" filter="url(#b2)"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(1.5,3):.1f}" fill="#f6ffb0"/>'
    return svg(s)
def bg_pressblume(t):
    def pf(x,y,sc,rot,c):
        return f'<g transform="translate({x} {y}) rotate({rot}) scale({sc})" opacity=".85"><path d="M0 0C-6 80 4 160 -4 240" stroke="#7d8a4f" stroke-width="3" fill="none"/><path d="M-2 120C-50 100-70 70-74 40-30 50-8 80-2 120Z" fill="#8b9a5b"/>{"".join(f"<ellipse cx=0 cy=-26 rx=16 ry=28 fill={c} transform=\"rotate({a})\"/>" for a in range(0,360,60))}<circle r="10" fill="#e9b949"/></g>'
    return svg(f'<rect width="1280" height="860" fill="{t["base"]}"/>'+pf(1130,520,1.3,15,"#c9637e")+pf(150,560,1.1,-10,"#7d6bb3")+pf(1000,90,.8,-30,"#e0894f")+pf(560,780,.7,8,"#c9637e")+'<rect x="1060" y="440" width="120" height="30" fill="#f3ead4" opacity=".7" transform="rotate(-8 1120 455)"/>')
def bg_dschungel(t):
    r=rnd(30);s=f'<rect width="1280" height="860" fill="{t["base"]}"/>'
    for layer,(col_,o,bl) in enumerate([("#123a25",.9,1),("#1d5236",.85,2),("#2c7048",.9,0)]):
        for i in range(9):
            edge=r.choice([0,1,2,3]);x={0:r.uniform(-100,0),1:r.uniform(1180,1300),2:r.uniform(0,1280),3:r.uniform(0,1280)}[edge];y={0:r.uniform(0,860),1:r.uniform(0,860),2:r.uniform(-100,0),3:r.uniform(780,900)}[edge]
            s+=leafp(x,y,r.uniform(.9,1.9)-layer*.2,r.uniform(0,360),col_,o,bl)
    return svg(s)
D,L="dark","light"
TH=[ # name, mode, base, accent, bgfunc, extra
("Blätter bei Nacht",D,"#0f1a16","#7fd1a4",bg_blaetter,{}),
("Monstera",D,"#0d2219","#8be0b0",bg_monstera,{}),
("Farn im Schatten",D,"#101a12","#a6e39a",bg_farn,{}),
("Gräser im Abendlicht",D,"#2a2a24","#f2c46d",bg_graeser,{}),
("Hügel am Morgen",L,"#e9f0ea","#2f6a4a",bg_huegel,{"hills":["#cfe0d3","#b2cdb8","#93b89c","#729f7e"]}),
("Höhenlinien",L,"#eef0e6","#4d6b2a",bg_topo,{"line":"#9aa77a"}),
("Blütenblätter",L,"#fbeef2","#a3324f",bg_petals,{}),
("Bokeh im Garten",D,"#142019","#ffd36b",bg_bokeh,{"dots":["#ffd36b","#9fe0a8","#f29cc0","#7fc8f0"]}),
("Gewächshaus im Sonnenuntergang",D,"#2b1a1f","#ffb36b",bg_glashaus,{}),
("Seerosenteich",D,"#0f2a33","#8fe0ea",bg_teich,{}),
("Jahresringe",L,"#f1e6d6","#8a4f1d",bg_ringe,{"line":"#b98d5c"}),
("Erde und Wurzeln",D,"#2a1d14","#e8c08a",bg_wurzeln,{}),
("Lavendelfeld",D,"#2a2140","#d9b8ff",bg_lavendel,{}),
("Nebelwald",D,"#2d4250","#bfe6f2",bg_wald,{}),
("Herbstlaub",D,"#2a1810","#ffb066",bg_herbst,{}),
("Winterruhe",L,"#dde8f0","#2f5d8a",bg_winter,{}),
("Moospolster",D,"#1c2a14","#c6e88a",bg_moos,{}),
("Botanische Zeichnung",L,"#f6f3ea","#3f6b45",bg_linien,{"line":"#8a9a7a"}),
("Polarlicht",D,"#071018","#7ff0c8",bg_aurora,{}),
("Sonnenblumen",L,"#f6efcf","#7a5000",bg_sonnenbl,{}),
("Kakteen",L,"#f4d9b0","#2f6a3c",bg_wueste,{}),
("Regen auf Glas",D,"#132228","#9fdcea",bg_regen,{}),
("Kirschblüte",L,"#fdf3f5","#a3324f",bg_kirsch,{}),
("Gewächshaus-Fenster",D,"#0f1f19","#9ee8c0",bg_raster,{"line":"rgba(190,240,215,.16)"}),
("Pusteblume",D,"#1b2430","#e8eef7",bg_samen,{"line":"#c9d4e3"}),
("Algenwald",D,"#08262a","#7fe8d8",bg_kelp,{}),
("Mosaik",D,"#10201a","#a6efc6",bg_mosaik,{"dots":["#1f5c42","#2c7a58","#174a35","#3a8f6a","#123a29"]}),
("Glühwürmchen",D,"#0d1710","#e8f27a",bg_gluehw,{}),
("Gepresste Blumen",L,"#f3ead4","#7a3e52",bg_pressblume,{}),
("Dschungel",D,"#0a2416","#9bf0be",bg_dschungel,{}),
]

SLUG=["blaetter","monstera","farn","graeser","huegel","hoehenlinien","bluetenblaetter","bokeh","glashaus","teich","jahresringe","wurzeln","lavendel","nebelwald","herbstlaub","winter","moos","zeichnung","polarlicht","sonnenblumen","kakteen","regen","kirschbluete","fenster","pusteblume","algen","mosaik","gluehwuermchen","pressblumen","dschungel"]
FAV=["blaetter","graeser","bokeh","nebelwald","dschungel"]
def schreiben(repo):
    ziel=os.path.join(repo,"hintergrund");os.makedirs(ziel,exist_ok=True);liste=[]
    for slug,(name,mode,base,ac,fn,ex) in zip(SLUG,TH):
        t=dict(name=name,mode=mode,base=base,ac=ac,**ex)
        svg_=re.sub(r'(\s[a-zA-Z][a-zA-Z-]*)=([^"\s/>]+)',r'\1="\2"',fn(t))
        ET.fromstring(svg_)  # muss gültiges XML sein, sonst zeigt der Browser die Datei nicht
        open(os.path.join(ziel,slug+".svg"),"w",encoding="utf-8").write(svg_)
        liste.append({"id":slug,"name":name,"dunkel":mode==D,"farbe":base})
    liste.sort(key=lambda x:(FAV.index(x["id"]) if x["id"] in FAV else 99))
    return liste
if __name__=="__main__":
    for r in sys.argv[1:]: L=schreiben(r)
    print(json.dumps(L,ensure_ascii=False))
