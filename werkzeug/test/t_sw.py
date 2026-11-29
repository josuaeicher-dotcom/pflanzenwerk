import subprocess,time,base64
from playwright.sync_api import sync_playwright
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
pr=subprocess.Popen(["python3","-m","http.server","8781","--bind","127.0.0.1"],cwd="/home/claude/repo",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context()
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else (r.fulfill(status=200,content_type="image/png",headers={"access-control-allow-origin":"*"},body=PNG) if "upload.wikimedia.org" in r.request.url else r.abort()))
    pg=ctx.new_page();pg.goto("http://127.0.0.1:8781/index.html");pg.wait_for_timeout(1500);pg.reload();pg.wait_for_timeout(1500)
    print("SW steuert:",pg.evaluate("()=>!!navigator.serviceWorker.controller"))
    ld="u=>new Promise(r=>{const i=new Image();i.onload=()=>r('geladen');i.onerror=()=>r('fehler');i.src=u})"
    print("online, nicht gespeichert:",pg.evaluate(ld,"https://upload.wikimedia.org/b9.jpg"))
    pg.evaluate("async()=>{const c=await caches.open('pk-fotos');const r=await fetch('https://upload.wikimedia.org/a1.jpg',{mode:'cors'});await c.put('https://upload.wikimedia.org/a1.jpg',r)}")
    ctx.unroute("**/*");ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    print("offline, gespeichert:",pg.evaluate(ld,"https://upload.wikimedia.org/a1.jpg"))
    print("offline, nicht gespeichert:",pg.evaluate(ld,"https://upload.wikimedia.org/zz.jpg"))
    pg.reload();pg.wait_for_timeout(800);print("Seite offline geladen:",pg.evaluate("()=>document.querySelectorAll('#list .p').length"))
    print("Caches:",pg.evaluate("async()=>await caches.keys()"))
    b.close()
finally: pr.terminate()
