"""Test Service Worker: Seite und gespeicherte Fotos gehen offline. Aufruf: python3 werkzeug/test/t_sw.py"""
import subprocess,time,base64,os
fails=[]
def ok(c,m):
  print(("ok " if c else "FAIL ")+m)
  if not c: fails.append(m)
from playwright.sync_api import sync_playwright
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
pr=subprocess.Popen(["python3","-m","http.server","8781","--bind","127.0.0.1"],cwd=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context()
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else (r.fulfill(status=200,content_type="image/png",headers={"access-control-allow-origin":"*"},body=PNG) if "upload.wikimedia.org" in r.request.url else r.abort()))
    pg=ctx.new_page();pg.goto("http://127.0.0.1:8781/index.html");pg.wait_for_timeout(1500);pg.reload();pg.wait_for_timeout(1500)
    ok(pg.evaluate("()=>!!navigator.serviceWorker.controller"),"Service Worker steuert die Seite")
    ld="u=>new Promise(r=>{const i=new Image();i.onload=()=>r('geladen');i.onerror=()=>r('fehler');i.src=u})"
    ok(pg.evaluate(ld,"https://upload.wikimedia.org/b9.jpg")=="geladen","online: Foto lädt")
    pg.evaluate("async()=>{const c=await caches.open('pk-fotos');const r=await fetch('https://upload.wikimedia.org/a1.jpg',{mode:'cors'});await c.put('https://upload.wikimedia.org/a1.jpg',r)}")
    ctx.unroute("**/*");ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    ok(pg.evaluate(ld,"https://upload.wikimedia.org/a1.jpg")=="geladen","offline: gespeichertes Foto lädt")
    ok(pg.evaluate(ld,"https://upload.wikimedia.org/zz.jpg")=="fehler","offline: nicht gespeichertes Foto fehlt (richtig)")
    pg.reload();pg.wait_for_timeout(800);ok(pg.evaluate("()=>document.querySelectorAll('#list .p').length")>100,"Seite lädt offline mit allen Pflanzen")
    ok("pk-fotos" in pg.evaluate("async()=>await caches.keys()"),"Foto-Speicher vorhanden")
    ok(pg.evaluate("async()=>(await katLaden()).L.length")>=515,"offline: fertige Steckbriefe da, Pflanzen lassen sich auch draussen dazutun")
    b.close()
finally: pr.terminate()
print("%d FEHLER"%len(fails) if fails else "ALLE OK")
