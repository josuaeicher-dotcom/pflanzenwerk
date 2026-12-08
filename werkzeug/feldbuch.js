/* Farb-Kombinationen fürs Feldbuch: 2 bis 4 Farben, die zusammen passen (Papier, Akzent, Tinte, Klebeband).
   Gespeichert in pk:kombi (nur auf diesem Gerät, wie die einzelne Farbe). Eine Kombination und eine einzelne Farbe schliessen sich aus. */
(()=>{
const K="pk:kombi",root=document.documentElement;
/* [Name, Papier, Akzent, Tinte (deutsche Namen), Klebeband] */
const KO=[
 ["Salbei und Terrakotta","#e8d9c0","#4e7a45","#b24a2a","#e8a87c"],
 ["Wald und Gold","#e3dcbd","#1f5a33","#9a6a00","#f0c040"],
 ["Lavendel und Salbei","#e4dbef","#6a4bb0","#3f7a4a","#c8b0f0"],
 ["Meer und Sand","#e6dcc4","#1f6c8c","#a66a2a","#7ec4d8"],
 ["Beere und Creme","#f0dde0","#a02a5c","#2f4f8f","#f0a8c0"],
 ["Herbstwald","#ecd6b8","#b0501f","#3d6b1f","#e8a030"],
 ["Flieder, Moos, Rost","#e8dbe8","#8a4fa8","#5a7a1f","#d4804a"],
 ["Schiefer und Senf","#e2e0d6","#2f4656","#a07800","#f0c838"],
 ["Rose, Salbei, Sand","#f2dedb","#b04a64","#4a7a48","#e8c890"],
 ["Nachtblau und Kupfer","#e2e0dc","#1c3466","#b0602a","#e09a60"],
 ["Wiese im Mai","#e8efcf","#357a1c","#c0388a","#f5d23a"],
 ["Sonnenblume und Himmel","#f6e9b8","#2a6fb0","#a8740a","#f5c518"]];
const get=()=>{try{return localStorage.getItem(K)||""}catch(e){return ""}};
const set=v=>{try{v?localStorage.setItem(K,v):localStorage.removeItem(K)}catch(e){}};
const dark=()=>root.dataset.theme==="dark"||(root.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
const VARS=["--bg","--surface","--ink","--mute","--line","--accent","--accent-ink","--accent-soft","--off","--pen","--tape","--karte","--karte2"];
const mix=(a,p,b)=>`color-mix(in srgb,${a} ${p}%,${b})`;
function werte(k,d){const [,bg,ac,pen,tape]=k;
  /* hell: kräftig getöntes Papier, Etiketten abwechselnd in Akzent- und Klebeband-Farbe */
  if(!d){const sf=mix(bg,45,"#fffdf6");
    return [bg,sf,mix(ac,22,"#1e1913"),mix(ac,25,"#5f574b"),mix(bg,70,ac),ac,"#ffffff",mix(ac,26,sf),mix(bg,75,mix(ac,30,"#8c7f66")),mix(pen,74,"#1e1a14"),mix(tape,88,"transparent"),mix(ac,10,sf),mix(tape,34,sf)]}
  const sf=mix(ac,14,"#221e18");
  return [mix(ac,10,"#141110"),sf,mix(bg,30,"#f6efe2"),mix(bg,30,"#ada290"),mix(ac,30,"#3a332a"),mix(ac,45,"#ffffff"),"#16130f",mix(ac,38,"#221e18"),mix(ac,22,"#2e2820"),mix(pen,42,"#ffffff"),mix(tape,62,"transparent"),mix(ac,20,"#221e18"),mix(tape,22,"#221e18")]}
function anwenden(){const k=KO.find(x=>x[0]===get());
  if(!k){if(root.dataset.fbKombi){VARS.forEach(v=>root.style.removeProperty(v));delete root.dataset.fbKombi}}
  else{const w=werte(k,dark());VARS.forEach((v,i)=>root.style.setProperty(v,w[i]));root.dataset.fbKombi="1"}
  document.querySelectorAll("button[data-kombi]").forEach(b=>b.setAttribute("aria-pressed",String(!!k&&b.dataset.kombi===k[0])))}
const knopf=k=>`<button type="button" class="kombi" data-kombi="${k[0]}" aria-pressed="false"><i style="background:conic-gradient(${k[1]} 0 25%,${k[2]} 0 50%,${k[3]} 0 75%,${k[4]} 0)"></i><span>${k[0]}</span></button>`;
window.fbKombiHtml=()=>`<p class="aw-h fbk-h">Kombinationen: mehrere Farben, die zusammenpassen</p><div class="aw-fa fbk">${KO.map(knopf).join("")}</div>`;
function ui(){const f=document.querySelector(".farbwahl");if(!f||f.querySelector(".fbk"))return;
  const d=document.createElement("div");d.innerHTML=window.fbKombiHtml();d.className="fbk-menu";f.appendChild(d);anwenden()}
document.addEventListener("click",e=>{
  const b=e.target.closest("button[data-kombi]");
  if(b){const w=get()===b.dataset.kombi?"":b.dataset.kombi;
    const std=document.querySelector('.farbwahl .fw button[data-f=""]');if(w&&std)std.click();
    set(w);anwenden();return}
  /* eine einzelne Farbe gewählt: Kombination aus */
  if(e.target.closest(".farbwahl .fw button,[data-fw]")&&get()){set("");anwenden()}
},true);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",anwenden);
new MutationObserver(anwenden).observe(root,{attributes:true,attributeFilter:["data-theme"]});
addEventListener("storage",e=>{if(e.key===K)anwenden()});
anwenden();ui();setTimeout(ui,0);setTimeout(ui,1600);
})();
