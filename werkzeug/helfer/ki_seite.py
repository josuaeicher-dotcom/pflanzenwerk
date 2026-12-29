import sys; sys.path.insert(0,__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.realpath(__file__)),"..","test"))
import pfade, io, re
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
exec(re.search(r'FALSCH = """.*?"""',open(pfade.JOSUA/"werkzeug/test/t_erinnerung_seite.py").read(),re.S).group(0))
def bild(c):
    im=Image.new("RGB",(480,360),c); d=ImageDraw.Draw(im)
    for i in range(12): d.ellipse((30+i*36,120+(i%3)*30,70+i*36,170+(i%3)*30),fill=(230,120+i*8,160))
    b=io.BytesIO(); im.save(b,"JPEG"); return b.getvalue()
B=bild((70,120,60))
procs,PAGES=pfade.seiten(8861,claude=False)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for w,n in ((390,"h"),(1280,"p")):
        ctx=b.new_context(viewport={"width":w,"height":860},timezone_id="Europe/Zurich"); ctx.add_init_script(FALSCH)
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.fulfill(body=B,content_type="image/jpeg") if r.request.resource_type=="image" else r.abort())
        pg=ctx.new_page(); pg.goto(PAGES["Josua"]); pg.wait_for_timeout(900)
        pg.evaluate("""()=>{const pl=ALL.filter(p=>!p.deleted&&p.de),h=dayStart(Date.now()),o={};for(let i=0;i<14;i++)o[pl[i*5].id]={s:i%5,n:3,w:i%2,t:h-[1,2,4,8,25][i%5]*864e5};localStorage.setItem('pk:stats',JSON.stringify(o));
          for(const q of ALL)WK[q.id+'|'+q.la]={t:Date.now(),v:1,s2:1,s3:1,w:'',pflanze:[{u:'https://upload.wikimedia.org/p'+q.id+'.jpg',b:'',a:'Maria Muster',l:'CC BY-SA 4.0',d:'https://commons.wikimedia.org/x',s:'Wikimedia Commons',q:3}],blatt:[{u:'https://upload.wikimedia.org/b'+q.id+'.jpg',b:'',a:'Max',l:'CC BY',d:'',s:'x',q:3}],bluete:[]};render()}""")
        pg.wait_for_timeout(300); pg.screenshot(path=f"/tmp/ki/{n}_start.png")
        pg.evaluate("erOpen()"); pg.wait_for_timeout(200); pg.screenshot(path=f"/tmp/ki/{n}_erin.png"); pg.evaluate("$('shBox').close()")
        pg.evaluate("lzOpenDialog()"); pg.wait_for_timeout(300); pg.screenshot(path=f"/tmp/ki/{n}_lern.png")
        pg.evaluate("()=>{LC.mode='foto';LC.ans='type';lStart()}"); pg.wait_for_timeout(700); pg.screenshot(path=f"/tmp/ki/{n}_foto.png")
        pg.evaluate("()=>{const c=Lr.cur;document.querySelectorAll('#lzCard [data-f]').forEach(x=>x.value='falsch')}"); pg.click('#lzCard [data-lz="check"]'); pg.wait_for_timeout(400); pg.screenshot(path=f"/tmp/ki/{n}_loes.png")
        ctx.close()
    b.close()
finally:
    for x in procs:x.terminate()
def neben(L,z,h):
    I=[Image.open(f"/tmp/ki/{x}.png") for x in L]; W=sum(i.size[0] for i in I)+20*(len(I)-1); o=Image.new("RGB",(W,h),"white"); x=0
    for i in I: o.paste(i,(x,0)); x+=i.size[0]+20
    o.save(z)
neben(["h_start","h_erin","h_lern","h_foto","h_loes"],"/tmp/ki/handy5.png",860)
