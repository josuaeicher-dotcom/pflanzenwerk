/* Hintergrund und Aufbau selber wählen: 30 Hintergründe (je eine kleine SVG-Datei unter /hintergrund/, nur die gewählte wird geladen)
   und 30 Aufbauten (wo Knöpfe, Suche und Pflanzenkarten stehen). Gespeichert in pk:aussehen, synchronisiert mit dem Konto. */
(()=>{
const AK="pk:aussehen",root=document.documentElement;
const AHG=[["blaetter", "Blätter bei Nacht", 1, "#0f1a16"], ["graeser", "Gräser im Abendlicht", 1, "#2a2a24"], ["bokeh", "Bokeh im Garten", 1, "#142019"], ["nebelwald", "Nebelwald", 1, "#2d4250"], ["dschungel", "Dschungel", 1, "#0a2416"], ["monstera", "Monstera", 1, "#0d2219"], ["farn", "Farn im Schatten", 1, "#101a12"], ["huegel", "Hügel am Morgen", 0, "#e9f0ea"], ["hoehenlinien", "Höhenlinien", 0, "#eef0e6"], ["bluetenblaetter", "Blütenblätter", 0, "#fbeef2"], ["glashaus", "Gewächshaus im Sonnenuntergang", 1, "#2b1a1f"], ["teich", "Seerosenteich", 1, "#0f2a33"], ["jahresringe", "Jahresringe", 0, "#f1e6d6"], ["wurzeln", "Erde und Wurzeln", 1, "#2a1d14"], ["lavendel", "Lavendelfeld", 1, "#2a2140"], ["herbstlaub", "Herbstlaub", 1, "#2a1810"], ["winter", "Winterruhe", 0, "#dde8f0"], ["moos", "Moospolster", 1, "#1c2a14"], ["zeichnung", "Botanische Zeichnung", 0, "#f6f3ea"], ["polarlicht", "Polarlicht", 1, "#071018"], ["sonnenblumen", "Sonnenblumen", 0, "#f6efcf"], ["kakteen", "Kakteen", 0, "#f4d9b0"], ["regen", "Regen auf Glas", 1, "#132228"], ["kirschbluete", "Kirschblüte", 0, "#fdf3f5"], ["fenster", "Gewächshaus-Fenster", 1, "#0f1f19"], ["pusteblume", "Pusteblume", 1, "#1b2430"], ["algen", "Algenwald", 1, "#08262a"], ["mosaik", "Mosaik", 1, "#10201a"], ["gluehwuermchen", "Glühwürmchen", 1, "#0d1710"], ["pressblumen", "Gepresste Blumen", 0, "#f3ead4"]];
/* Aufbau: [id, Name, Menü, Liste, Breite, Titel, Suche] */
const AAU=[["klassisch","Klassisch","oben","liste","schmal","normal","normal"],["mitte","Alles mittig","mitte","liste","schmal","mitte","gross"],["seitenleiste","Seitenleiste","links","raster2","breit","normal","normal"],["dock","Dock unten","dock","liste","schmal","normal","normal"],["dock-raster","Dock und Raster","dock","raster3","breit","normal","normal"],["insel","Insel oben","insel","raster2","breit","mitte","normal"],["kompakt","Kompakte Liste","oben","kompakt","schmal","klein","normal"],["galerie","Galerie gross","oben","galerie","breit","gross","normal"],["rechts","Seitenleiste rechts","rechts","raster2","breit","normal","normal"],["suche-unten","Suche unten","oben","raster2","breit","normal","unten"],["spotlight","Spotlight","mitte","kompakt","schmal","gross","gross"],["grosse-schrift","Grosse Schrift","oben","gross","schmal","gross","normal"],["breit-links","Breit mit Seitenleiste","links","raster3","voll","klein","normal"],["dock-galerie","Dock und Galerie","dock","galerie","breit","gross","gross"],["noetigste","Nur das Nötigste","oben","raster3","voll","klein","gross"],["insel-liste","Insel und Liste","insel","liste","schmal","mitte","gross"],["links-kompakt","Seitenleiste kompakt","links","kompakt","breit","klein","normal"],["rechts-galerie","Rechts und Galerie","rechts","galerie","voll","normal","normal"],["mitte-raster","Mittig mit Raster","mitte","raster3","breit","mitte","gross"],["dock-kompakt","Dock und kompakt","dock","kompakt","schmal","klein","normal"],["insel-galerie","Insel und Galerie","insel","galerie","breit","gross","normal"],["zwei-spalten","Zwei Spalten","oben","raster2","breit","normal","normal"],["drei-spalten","Drei Spalten","oben","raster3","voll","normal","normal"],["daumen","Daumen-Suche","oben","liste","schmal","gross","unten"],["links-gross","Seitenleiste und grosse Karten","links","gross","breit","normal","normal"],["rechts-kompakt","Rechts kompakt","rechts","kompakt","schmal","klein","gross"],["dock-titel","Dock mit grossem Titel","dock","liste","schmal","gross","gross"],["insel-kompakt","Insel kompakt","insel","kompakt","breit","klein","normal"],["mitte-galerie","Mittig mit Galerie","mitte","galerie","breit","mitte","normal"],["links-unten","Seitenleiste und Suche unten","links","raster2","breit","klein","unten"]];
const aLesen=()=>{try{const v=JSON.parse(localStorage.getItem(AK)||"{}");return {hg:AHG.some(x=>x[0]===v.hg)?v.hg:"",au:AAU.some(x=>x[0]===v.au)?v.au:"klassisch"}}catch(e){return {hg:"",au:"klassisch"}}};
const aSchreiben=v=>{const t=JSON.stringify(v);try{(typeof store!=="undefined"&&store.set)?store.set(AK,t):localStorage.setItem(AK,t)}catch(e){}};
let aEbene=null;
function aAnwenden(){
  const v=aLesen(),h=AHG.find(x=>x[0]===v.hg),a=AAU.find(x=>x[0]===v.au)||AAU[0];
  if(!aEbene){aEbene=document.getElementById("hgEbene")||document.createElement("div");aEbene.id="hgEbene";aEbene.setAttribute("aria-hidden","true");if(!aEbene.isConnected)document.body.prepend(aEbene)}
  if(h){root.dataset.hg=h[0];aEbene.style.backgroundColor=h[3];aEbene.style.backgroundImage=`url("/hintergrund/${h[0]}.svg")`;root.dataset.theme=h[2]?"dark":"light";root.dataset.hgTheme="1"}
  else{delete root.dataset.hg;aEbene.style.backgroundImage="";if(root.dataset.hgTheme){delete root.dataset.theme;delete root.dataset.hgTheme}}
  root.dataset.au=a[0];["nav","liste","breite","titel","suche"].forEach((k,i)=>root.dataset[k]=a[i+2]);
  document.querySelectorAll(".aussehen [data-hg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.hg===(h?h[0]:""))));
  document.querySelectorAll(".aussehen [data-au]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.au===a[0])));
}
/* kleines Vorschaubild für einen Aufbau */
function aSkizze(a){
  const [,,nav,li,br,ti,su]=a,W=120,H=80,f="currentColor",ac="var(--accent)";let s="",x0=8,x1=W-8;
  if(nav==="links"){s+=`<rect x="4" y="4" width="22" height="72" rx="4" fill="${f}" opacity=".22"/>`;for(let i=0;i<5;i++)s+=`<rect x="7" y="${10+i*8}" width="16" height="5" rx="2" fill="${i?f:ac}" opacity="${i?.5:1}"/>`;x0=30}
  if(nav==="rechts"){s+=`<rect x="94" y="4" width="22" height="72" rx="4" fill="${f}" opacity=".22"/>`;for(let i=0;i<5;i++)s+=`<rect x="97" y="${10+i*8}" width="16" height="5" rx="2" fill="${i?f:ac}" opacity="${i?.5:1}"/>`;x1=90}
  if(br==="schmal"&&nav!=="links"&&nav!=="rechts"){x0=20;x1=100}
  const w=x1-x0,mid=(x0+x1)/2;let y=nav==="insel"?16:6;
  if(nav==="insel")s+=`<rect x="${mid-24}" y="4" width="48" height="8" rx="4" fill="${f}" opacity=".35"/><rect x="${mid-22}" y="6" width="10" height="4" rx="2" fill="${ac}"/>`;
  const tw=ti==="gross"?w*.8:ti==="klein"?w*.35:w*.55,th=ti==="gross"?9:ti==="klein"?4:6,tx=(ti==="mitte"||nav==="mitte")?mid-tw/2:x0;
  s+=`<rect x="${tx}" y="${y}" width="${tw}" height="${th}" rx="2" fill="${f}" opacity=".75"/>`;y+=th+4;
  if(nav==="oben"||nav==="mitte"){const n=4,bw=Math.min(14,(w-12)/n),sx=nav==="mitte"?mid-(n*bw+(n-1)*3)/2:x0;for(let i=0;i<n;i++)s+=`<rect x="${sx+i*(bw+3)}" y="${y}" width="${bw}" height="5" rx="2.5" fill="${i?f:ac}" opacity="${i?.45:1}"/>`;y+=9}
  if(su!=="unten"){const sh=su==="gross"?8:6;s+=`<rect x="${x0}" y="${y}" width="${w}" height="${sh}" rx="${sh/2}" fill="${f}" opacity=".3"/>`;y+=sh+4}
  const bottom=(nav==="dock"||su==="unten")?66:76;
  if(li==="liste"||li==="kompakt"||li==="gross"){const h=li==="kompakt"?4:li==="gross"?11:7,g=li==="kompakt"?2:3;while(y+h<=bottom){s+=`<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}" opacity=".22"/>`;y+=h+g}}
  else{const c=li==="raster3"?3:2,ch=li==="galerie"?22:14,cw=(w-(c-1)*3)/c;for(let r=0;y+ch<=bottom;r++){for(let k=0;k<c;k++)s+=`<rect x="${x0+k*(cw+3)}" y="${y}" width="${cw}" height="${ch}" rx="3" fill="${f}" opacity=".22"/>`;y+=ch+3}}
  if(nav==="dock")s+=`<rect x="${mid-30}" y="69" width="60" height="8" rx="4" fill="${f}" opacity=".35"/><rect x="${mid-28}" y="71" width="12" height="4" rx="2" fill="${ac}"/>`;
  if(su==="unten")s+=`<rect x="${mid-34}" y="${nav==="dock"?58:69}" width="68" height="8" rx="4" fill="${f}" opacity=".35"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
}
function aUi(){
  if(document.getElementById("awPanel"))return;
  const p=document.createElement("div");p.id="awPanel";p.className="aussehen";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-labelledby","awT");
  p.innerHTML=`<div class="aw-kopf"><h2 id="awT">Hintergrund und Aufbau</h2><button type="button" class="btn primary" id="awZu">Fertig</button></div><h3 id="awHg">Hintergrund</h3><p class="aw-h">Die ersten fünf sind deine Lieblinge. Nur der gewählte Hintergrund wird geladen.</p><div class="aw-hg" role="group" aria-labelledby="awHg"><button type="button" class="aw-k" data-hg=""><span class="aw-leer">Keiner</span><span>Kein Hintergrund</span></button>${AHG.map(h=>`<button type="button" class="aw-k" data-hg="${h[0]}"><img src="/hintergrund/${h[0]}.svg" alt="" loading="lazy" width="120" height="80" style="background:${h[3]}"><span>${h[1]}</span></button>`).join("")}</div><h3 id="awAu">Aufbau</h3><p class="aw-h">Wo die Knöpfe, die Suche und die Pflanzen stehen. Auf dem Handy wird eine Seitenleiste zur normalen Knopfreihe.</p><div class="aw-au" role="group" aria-labelledby="awAu">${AAU.map(a=>`<button type="button" class="aw-k" data-au="${a[0]}">${aSkizze(a)}<span>${a[1]}</span></button>`).join("")}</div>`;
  document.body.appendChild(p);
  let zurueck=null;
  const zu=()=>{p.hidden=true;if(zurueck&&zurueck.isConnected)try{zurueck.focus()}catch(e){}};
  window.awOeffnen=()=>{zurueck=document.activeElement;p.hidden=false;aAnwenden();const a=p.querySelector('[aria-pressed="true"]')||p.querySelector("#awZu");try{a.focus({preventScroll:true})}catch(e){}};
  p.addEventListener("click",e=>{if(e.target.closest("#awZu")){zu();return}const b=e.target.closest("button[data-hg],button[data-au]");if(!b)return;const v=aLesen();if("hg" in b.dataset)v.hg=b.dataset.hg;if("au" in b.dataset)v.au=b.dataset.au;aSchreiben(v);aAnwenden()});
  p.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();zu()}});
  const knopf=()=>{if(document.getElementById("awBtn"))return;const m=document.querySelector("#mMehr .menu-p");const b=document.createElement("button");b.type="button";b.className="btn";b.id="awBtn";b.textContent="Hintergrund und Aufbau";b.addEventListener("click",()=>window.awOeffnen());
    if(m){const fw=m.querySelector(".farbwahl");fw?fw.before(b):m.appendChild(b)}else{const h=document.querySelector("header.hero");if(h)h.after(b)}};
  knopf();setTimeout(knopf,0);setTimeout(knopf,1600);
  aAnwenden();
}
const aCss=document.createElement("style");aCss.textContent=`
#hgEbene{position:fixed;inset:0;z-index:-1;background:center/cover no-repeat;display:none;pointer-events:none}
html[data-hg] #hgEbene{display:block}
html[data-hg] body{background:transparent}
html[data-hg]{--glas:color-mix(in srgb,var(--surface) 64%,transparent);--glas-karte:color-mix(in srgb,var(--surface) 84%,transparent);--glas-leiste:color-mix(in srgb,var(--surface) 70%,transparent)}
html[data-hg] #list .p,html[data-hg] .planbar,html[data-hg] .pdt,html[data-hg] .filters .fsec,html[data-hg] .fbox{background:var(--glas-karte)}
html[data-hg] .btn:not(.primary):not([aria-pressed="true"]):not([aria-expanded="true"]):not([disabled]),html[data-hg] .search,html[data-hg] .chip:not([aria-pressed="true"]),html[data-hg] select,html[data-hg] .farbwahl>summary,html[data-hg] html[data-hg] .bar{background:color-mix(in srgb,var(--bg) 30%,transparent);-webkit-backdrop-filter:blur(16px) saturate(150%);backdrop-filter:blur(16px) saturate(150%);border-radius:16px;padding-inline:8px}
html[data-hg][data-theme="dark"] :is(.hero h1,.hero .sub,#count,.letter){text-shadow:0 1px 14px rgba(0,0,0,.65)}
html[data-hg][data-theme="light"] :is(.hero h1,.hero .sub,#count,.letter){text-shadow:0 1px 14px rgba(255,255,255,.8)}
.aussehen{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:min(980px,100vw);max-height:min(64dvh,640px);overflow:auto;z-index:60;padding:0 16px 18px;padding-bottom:max(18px,env(safe-area-inset-bottom));background:var(--surface);border:1px solid var(--line);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.3);overscroll-behavior:contain}
.aussehen .aw-kopf{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 0 10px;background:var(--surface)}.aussehen h2{margin:0;font-size:1.15rem}
.aussehen h3{margin:4px 0 2px;font-size:1rem}.aussehen .aw-h{margin:0 0 10px;color:var(--mute);font-size:.86rem}
.aussehen .aw-hg,.aussehen .aw-au{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:8px;margin-bottom:14px}
.aussehen .aw-k{display:flex;flex-direction:column;gap:5px;align-items:stretch;text-align:left;border:1px solid var(--line);border-radius:12px;padding:6px;background:var(--bg);color:var(--ink);cursor:pointer;font-size:.8rem;line-height:1.25;min-width:0}
.aussehen .aw-k img,.aussehen .aw-k svg,.aussehen .aw-leer{display:block;width:100%;height:auto;aspect-ratio:3/2;border-radius:8px;object-fit:cover}
.aussehen .aw-k svg{background:var(--surface);color:var(--ink)}
.aussehen .aw-leer{display:grid;place-items:center;background:var(--bg);border:1px dashed var(--line);color:var(--mute)}
.aussehen .aw-k[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}
.aussehen .aw-k:active{transform:scale(.97)}
@media (prefers-reduced-motion:no-preference){.aussehen .aw-k{transition:transform .1s ease-out}}
html[data-breite="breit"] main{max-width:1180px}html[data-breite="voll"] main{max-width:1480px}
html[data-titel="gross"] .hero h1{font-size:clamp(2.4rem,7vw,4.4rem);letter-spacing:-.03em;line-height:1}
html[data-titel="klein"] .hero h1{font-size:1.45rem}
html[data-titel="mitte"] .hero,html[data-nav="mitte"] .hero{flex-direction:column;align-items:center;text-align:center}
html[data-nav="mitte"] .hero .row{justify-content:center}
html[data-suche="gross"] .bar .search{padding:15px 22px;font-size:1.12rem;border-radius:999px}
#list .p{min-width:0}
html[data-liste="kompakt"] #list .head{padding:8px 12px}html[data-liste="kompakt"] #list .la{font-size:1.06rem}html[data-liste="kompakt"] #list .sum{margin-top:3px}html[data-liste="kompakt"] #list .p{margin-bottom:6px}html[data-liste="kompakt"] #list .thumb{width:42px;height:42px}
html:is([data-liste="gross"],[data-liste="galerie"]) #list .head{padding:20px 22px}html:is([data-liste="gross"],[data-liste="galerie"]) #list .la{font-size:1.65rem;letter-spacing:-.015em}html:is([data-liste="gross"],[data-liste="galerie"]) #list .p{border-radius:18px}
@media (min-width:700px){html:is([data-liste="raster2"],[data-liste="raster3"],[data-liste="galerie"]) #list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}html:is([data-liste="raster2"],[data-liste="raster3"],[data-liste="galerie"]) #list>:not(.p),html:is([data-liste="raster2"],[data-liste="raster3"],[data-liste="galerie"]) #list>.p.open{grid-column:1/-1}html:is([data-liste="raster2"],[data-liste="raster3"],[data-liste="galerie"]) #list .p{margin:0}}
@media (min-width:1000px){html[data-liste="raster3"] #list{grid-template-columns:repeat(3,minmax(0,1fr))}}
html:is([data-nav="dock"],[data-nav="insel"]) .hero .row{position:fixed;left:50%;transform:translateX(-50%);display:flex!important;flex-wrap:nowrap;gap:4px;padding:7px;border-radius:999px;max-width:calc(100vw - 24px);overflow-x:auto;z-index:25;background:color-mix(in srgb,var(--surface) 72%,transparent);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.18);scrollbar-width:none}
html[data-nav="dock"] .hero .row{bottom:max(12px,env(safe-area-inset-bottom))}
html[data-nav="insel"] .hero .row{top:max(10px,env(safe-area-inset-top))}
html:is([data-nav="dock"],[data-nav="insel"]) .hero .row .btn{width:auto!important;white-space:nowrap;border-radius:999px;flex:none;margin:0!important}
html:is([data-nav="dock"],[data-nav="insel"]) .hero #kontoBtn.konto,html:is([data-nav="links"],[data-nav="rechts"]) .hero #kontoBtn.konto{position:static}
html:is([data-nav="dock"],[data-nav="insel"]) .hero h1{padding-right:0}
html[data-nav="dock"] body{padding-bottom:110px}
@media (max-width:600px){html:is([data-nav="dock"],[data-nav="insel"]) .hero .row .btn{padding:8px 11px;font-size:.88rem}}
html[data-nav="insel"] .hero{padding-top:80px}html[data-nav="oben"] .hero .row,html[data-nav="mitte"] .hero .row{flex-basis:100%}html[data-nav="insel"] .bar{top:calc(max(10px,env(safe-area-inset-top)) + 62px)}
@media (min-width:900px){
html:is([data-nav="links"],[data-nav="rechts"]) .hero .row{position:fixed;top:16px;bottom:16px;width:220px;display:flex!important;flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:6px;padding:16px 12px;border-radius:22px;z-index:25;overflow-y:auto;background:color-mix(in srgb,var(--surface) 78%,transparent);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);border:1px solid var(--line)}
html[data-nav="links"] .hero .row{left:16px}html[data-nav="rechts"] .hero .row{right:16px}
html:is([data-nav="links"],[data-nav="rechts"]) .hero .row .btn{width:100%;justify-content:flex-start;margin:0!important;padding:11px 14px}
html:is([data-nav="links"],[data-nav="rechts"]) .hero .row #kontoBtn{margin-top:auto!important}
html:is([data-nav="links"],[data-nav="rechts"]) .hero h1{padding-right:0}
html[data-nav="links"] body{padding-left:256px}html[data-nav="rechts"] body{padding-right:256px}
html[data-nav="links"][data-suche="unten"] .bar{left:calc(50% + 128px)}
}
html[data-suche="unten"] .bar{position:fixed;left:50%;transform:translateX(-50%);top:auto;bottom:max(12px,env(safe-area-inset-bottom));width:min(760px,calc(100vw - 24px));z-index:24;border-radius:22px;padding:10px;background:color-mix(in srgb,var(--surface) 75%,transparent);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.18)}
html[data-suche="unten"] body{padding-bottom:150px}
html[data-suche="unten"] :is(#filters,#vpanel):not([hidden]){position:fixed;left:50%;transform:translateX(-50%);bottom:calc(max(12px,env(safe-area-inset-bottom)) + 130px);width:min(760px,calc(100vw - 24px));max-height:55vh;overflow:auto;z-index:24;background:var(--surface);border-radius:20px;padding:14px;border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.2)}
@media (prefers-reduced-transparency:reduce){html[data-hg] :is(#list .p,.btn,.search,.chip,select,.bar,.hero .row,.planbar,.pdt){background:var(--surface)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}}
`;
document.head.appendChild(aCss);
aAnwenden();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",aUi);else aUi();
addEventListener("storage",e=>{if(e.key===AK)aAnwenden()});
})();
