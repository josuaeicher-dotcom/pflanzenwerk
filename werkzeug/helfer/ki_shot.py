import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h,n in ((1280,900,"pc"),(390,844,"handy")):
        pg=b.new_page(viewport={"width":w,"height":h},device_scale_factor=1); pg.goto("file:///tmp/ki/ki.html"); 
        if len(sys.argv)>1: pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        print(n,pg.evaluate("[document.documentElement.scrollHeight,document.documentElement.scrollWidth]")); pg.screenshot(path=f"/tmp/ki/{n}.png",full_page=True)
    b.close()
