"""Aufgeräumte Knöpfe: Konto oben rechts für sich, Lernen-Knöpfe zusammen, Werkzeuge in zwei Menüs («Drucken & Speichern», «Mehr»)."""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a));s=s.replace(a,b)
js=r'''
/* ---- Knöpfe ordnen: oben die Lern-Knöpfe, Konto für sich; Werkzeuge in zwei Menüs statt einer langen Reihe ---- */
(()=>{
  const tools=$("tools");if(!tools)return;
  const mk=(id,label)=>{const d=document.createElement("details");d.className="menu";d.id=id;
    d.innerHTML=`<summary class="btn small">${label}</summary><div class="menu-p" role="group" aria-label="${label}"></div>`;return d};
  const druck=mk("mDruck","Drucken / Excel"),mehr=mk("mMehr","Mehr");
  const pD=druck.querySelector(".menu-p"),pM=mehr.querySelector(".menu-p");
  tools.append(druck,mehr);
  const IN_D=["kkBtn","csvBtn","wordBtn"],IN_M=["offBtn","trashBtn","meldBtn"];
  function place(){
    IN_D.forEach(id=>{const b=$(id);if(b&&b.parentElement!==pD)pD.appendChild(b)});
    IN_M.forEach(id=>{const b=$(id);if(b&&b.parentElement!==pM)pM.appendChild(b)});
    const fw=document.querySelector(".farbwahl");if(fw&&fw.parentElement!==pM)pM.appendChild(fw);
    const a=$("addBtn"),u=$("undoBtn");if(a&&tools.firstElementChild!==a)tools.prepend(a);if(u&&a&&a.nextElementSibling!==u)a.after(u);
    for(const [d,p] of [[druck,pD],[mehr,pM]]){const h=![...p.children].some(x=>!x.hidden);if(d.hidden!==h)d.hidden=h}
    const k=$("kontoBtn"),row=document.querySelector(".hero .row"),f=$("famBtn");
    if(k&&row&&row.lastElementChild!==k){row.appendChild(k)}
    if(f&&$("listBtn")&&$("listBtn").nextElementSibling!==f)$("listBtn").after(f);
  }
  place();
  const mn=document.querySelector("main");if(mn)new MutationObserver(()=>{if(document.querySelector("main > .farbwahl"))place()}).observe(mn,{childList:true});
  new MutationObserver(()=>{place()}).observe(tools,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
  setTimeout(place,0);setTimeout(place,1500);
  /* Menü schliesst nach einer Wahl, bei Klick daneben und mit Esc */
  for(const d of [druck,mehr]){
    d.addEventListener("toggle",()=>{if(d.open)for(const o of [druck,mehr])if(o!==d)o.open=false});
    d.querySelector(".menu-p").addEventListener("click",e=>{if(e.target.closest("button")&&!e.target.closest(".farbwahl"))d.open=false});
  }
  document.addEventListener("click",e=>{for(const d of [druck,mehr])if(d.open&&!d.contains(e.target))d.open=false});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")for(const d of [druck,mehr])if(d.open){d.open=false;d.querySelector("summary").focus()}});
})();
'''
k=s.rindex('  setTimeout(()=>{shHash().catch(()=>{})},300);')
k=s.index('})();\n',k)+len('})();\n')
s=s[:k]+js+s[k:]
css='''.tools{align-items:center}
.menu{position:relative}
.menu>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.menu>summary::-webkit-details-marker{display:none}
.menu>summary::after{content:"";width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg) translateY(-2px)}
.menu[open]>summary{border-color:var(--accent);background:var(--accent-soft)}
.menu-p{position:absolute;left:0;top:calc(100% + 6px);z-index:30;min-width:230px;display:flex;flex-direction:column;gap:6px;padding:8px;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
.menu-p>.btn{justify-content:flex-start;text-align:left;width:100%}
.menu-p .farbwahl{margin:4px 0 0}
#mMehr .menu-p{left:auto;right:0}
@media (max-width:600px){.tools{flex-wrap:wrap;overflow:visible;-webkit-mask-image:none;mask-image:none;padding:0;margin:0 0 8px}#mMehr .menu-p{max-width:calc(100vw - 32px)}.tools{gap:6px}.tools>.btn,.tools>.menu>summary{padding-left:10px;padding-right:10px}}
.hero .row #kontoBtn{margin-left:auto}
@media (max-width:600px){.hero .row{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}.hero .row .btn:not(#kontoBtn){width:100%;justify-content:center}}
'''
rep('.tools:not(:has(.btn:not([hidden]))){display:none}\n','.tools:not(:has(.btn:not([hidden]))){display:none}\n'+css)
open(p,'w',encoding='utf-8').write(s);print('ok')
