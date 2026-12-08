/* Farb-Kombinationen fürs Feldbuch: 2 bis 4 Farben, die zusammen passen (Papier, Akzent, Tinte, Klebeband).
   Gespeichert in pk:kombi (nur auf diesem Gerät, wie die einzelne Farbe). Eine Kombination und eine einzelne Farbe schliessen sich aus. */
(()=>{
const K="pk:kombi",root=document.documentElement;
/* [Name, Papier, Akzent, Tinte (deutsche Namen), Klebeband] */
const KO=[
 ["Salbei und Terrakotta","#e9e6d6","#5f7a55","#9a4f32","#d9c9a3"],
 ["Wald und Gold","#e8e2cc","#2f5d3a","#7a5a12","#e0c36a"],
 ["Lavendel und Salbei","#ebe6ee","#6d5a96","#4f6f52","#d8cde6"],
 ["Meer und Sand","#ebe3d1","#2f6276","#8b6a3e","#d9c7a0"],
 ["Beere und Creme","#f0e6e0","#8a3a5a","#3f5a7a","#e8c9cf"],
 ["Mohn, Kornblume, Weizen","#f1e8d0","#b2442f","#2d4f8a","#e3c86a"],
 ["Herbstwald","#eee0cc","#a0522d","#4a5d23","#d9a441"],
 ["Flieder, Moos, Rost","#ece6e9","#7b5c8c","#5a6b2e","#c98b5a"],
 ["Schiefer und Senf","#e6e4dc","#3e4f5c","#8a6d12","#e2c45a"],
 ["Rose, Salbei, Sand","#f2e9e4","#9c5a6a","#55704f","#e2cfa8"],
 ["Nachtblau und Kupfer","#e7e5df","#24395e","#a0582c","#d8b48a"],
 ["Wiese im Mai","#eef0dc","#4c7a2c","#b0487a","#f0d264"]];
const get=()=>{try{return localStorage.getItem(K)||""}catch(e){return ""}};
const set=v=>{try{v?localStorage.setItem(K,v):localStorage.removeItem(K)}catch(e){}};
const dark=()=>root.dataset.theme==="dark"||(root.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
const VARS=["--bg","--surface","--ink","--mute","--line","--accent","--accent-ink","--accent-soft","--off","--pen","--tape"];
const mix=(a,p,b)=>`color-mix(in srgb,${a} ${p}%,${b})`;
function werte(k,d){const [,bg,ac,pen,tape]=k;
  if(!d)return [bg,mix(bg,40,"#fffdf6"),mix(ac,25,"#221d17"),mix(ac,15,"#6a6255"),mix(bg,80,"#9c8f75"),ac,"#fffdf5",mix(ac,16,mix(bg,40,"#fffdf6")),mix(bg,82,"#8c7f66"),mix(pen,85,"#1e1a14"),mix(tape,85,"transparent")];
  return [mix(bg,9,"#15120e"),mix(bg,12,"#211d17"),mix(bg,25,"#f3ecdd"),mix(bg,30,"#a89e88"),mix(bg,12,"#3b342a"),mix(ac,45,"#ffffff"),"#17140f",mix(ac,30,"#211d17"),mix(bg,12,"#352e24"),mix(pen,45,"#ffffff"),mix(tape,55,"transparent")]}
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
