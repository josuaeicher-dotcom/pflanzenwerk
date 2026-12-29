import sys; sys.path.insert(0,__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.realpath(__file__)),"..","test"))
import pfade
from playwright.sync_api import sync_playwright
A=pfade.axe()
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in (390,1280):
        for dunkel in ("light","dark"):
            pg=b.new_page(viewport={"width":w,"height":900},color_scheme=dunkel); pg.goto("file:///tmp/ki/ki.html"); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.add_script_tag(content=A)
            r=pg.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}).then(r=>r.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target.join()]))"); print(w,dunkel,r,pg.evaluate("document.documentElement.scrollWidth"))
    b.close()
