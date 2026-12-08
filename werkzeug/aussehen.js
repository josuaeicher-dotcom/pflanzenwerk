/* Aussehen: 50 Hintergründe (je eine kleine SVG-Datei unter /hintergrund/, nur die gewählte wird geladen),
   30 fertige Aufbauten und «Selber anpassen» mit Live-Vorschau. Drei Reiter in einem Fenster.
   Gespeichert in pk:aussehen, synchronisiert mit dem Konto.
   Dazu: nur «Konto» ist in der Knopfreihe farbig gefüllt, und ein Rundgang beim ersten Besuch (pk:rundgang). */
(()=>{
const AK="pk:aussehen",root=document.documentElement;
const AHG=[["blaetter", "Blätter bei Nacht", 1, "#0f1a16"], ["graeser", "Gräser im Abendlicht", 1, "#2a2a24"], ["bokeh", "Bokeh im Garten", 1, "#142019"], ["nebelwald", "Nebelwald", 1, "#2d4250"], ["dschungel", "Dschungel", 1, "#0a2416"], ["monstera", "Monstera", 1, "#0d2219"], ["farn", "Farn im Schatten", 1, "#101a12"], ["huegel", "Hügel am Morgen", 0, "#e9f0ea"], ["hoehenlinien", "Höhenlinien", 0, "#eef0e6"], ["bluetenblaetter", "Blütenblätter", 0, "#fbeef2"], ["glashaus", "Gewächshaus im Sonnenuntergang", 1, "#2b1a1f"], ["teich", "Seerosenteich", 1, "#0f2a33"], ["jahresringe", "Jahresringe", 0, "#f1e6d6"], ["wurzeln", "Erde und Wurzeln", 1, "#2a1d14"], ["lavendel", "Lavendelfeld", 1, "#2a2140"], ["herbstlaub", "Herbstlaub", 1, "#2a1810"], ["winter", "Winterruhe", 0, "#dde8f0"], ["moos", "Moospolster", 1, "#1c2a14"], ["zeichnung", "Botanische Zeichnung", 0, "#f6f3ea"], ["polarlicht", "Polarlicht", 1, "#071018"], ["sonnenblumen", "Sonnenblumen", 0, "#f6efcf"], ["kakteen", "Kakteen", 0, "#f4d9b0"], ["regen", "Regen auf Glas", 1, "#132228"], ["kirschbluete", "Kirschblüte", 0, "#fdf3f5"], ["fenster", "Gewächshaus-Fenster", 1, "#0f1f19"], ["pusteblume", "Pusteblume", 1, "#1b2430"], ["algen", "Algenwald", 1, "#08262a"], ["mosaik", "Mosaik", 1, "#10201a"], ["gluehwuermchen", "Glühwürmchen", 1, "#0d1710"], ["pressblumen", "Gepresste Blumen", 0, "#f3ead4"], ["bambus", "Bambushain", 1, "#0e1f14"], ["ginkgo", "Ginkgo im Herbst", 0, "#f7f0d8"], ["efeu", "Efeuwand", 1, "#102016"], ["mohn", "Mohnfeld", 0, "#f6efe4"], ["mondgarten", "Mondnacht im Garten", 1, "#0b1424"], ["blumenwiese", "Blumenwiese", 0, "#eef5e6"], ["pilze", "Pilze im Moos", 1, "#17140f"], ["eukalyptus", "Eukalyptus", 0, "#eef2ee"], ["tautropfen", "Tautropfen", 1, "#0d221d"], ["aquarell", "Aquarell-Blätter", 0, "#f8f6f1"], ["palmen", "Palmen im Abendrot", 1, "#2a1420"], ["gartenplan", "Gartenplan", 0, "#e9eef3"], ["hortensien", "Hortensien", 1, "#141a33"], ["samen", "Samen und Kerne", 0, "#f2ebe0"], ["eichenlaub", "Eichenlaub", 1, "#1d1a10"], ["weinberg", "Weinberg", 0, "#f3eedf"], ["sukkulenten", "Sukkulenten von oben", 1, "#0f2226"], ["birken", "Birkenwald", 0, "#eef0ec"], ["glockenblumen", "Glockenblumen", 1, "#16142a"], ["zitronen", "Zitronenzweig", 0, "#fbf6e4"]];
/* Aufbau: [id, Name, Menü, Liste, Breite, Titel, Suche] */
const AAU=[["feldbuch","Feldbuch","rechts","raster2","voll","normal","normal"],["klassisch","Klassisch","oben","liste","schmal","normal","normal"],["mitte","Alles mittig","mitte","liste","schmal","mitte","gross"],["seitenleiste","Seitenleiste","links","raster2","breit","normal","normal"],["dock","Dock unten","dock","liste","schmal","normal","normal"],["dock-raster","Dock und Raster","dock","raster3","breit","normal","normal"],["insel","Insel oben","insel","raster2","breit","mitte","normal"],["kompakt","Kompakte Liste","oben","kompakt","schmal","klein","normal"],["galerie","Galerie gross","oben","galerie","breit","gross","normal"],["rechts","Seitenleiste rechts","rechts","raster2","breit","normal","normal"],["suche-unten","Suche unten","oben","raster2","breit","normal","unten"],["spotlight","Spotlight","mitte","kompakt","schmal","gross","gross"],["grosse-schrift","Grosse Schrift","oben","gross","schmal","gross","normal"],["breit-links","Breit mit Seitenleiste","links","raster3","voll","klein","normal"],["dock-galerie","Dock und Galerie","dock","galerie","breit","gross","gross"],["noetigste","Nur das Nötigste","oben","raster3","voll","klein","gross"],["insel-liste","Insel und Liste","insel","liste","schmal","mitte","gross"],["links-kompakt","Seitenleiste kompakt","links","kompakt","breit","klein","normal"],["rechts-galerie","Rechts und Galerie","rechts","galerie","voll","normal","normal"],["mitte-raster","Mittig mit Raster","mitte","raster3","breit","mitte","gross"],["dock-kompakt","Dock und kompakt","dock","kompakt","schmal","klein","normal"],["insel-galerie","Insel und Galerie","insel","galerie","breit","gross","normal"],["zwei-spalten","Zwei Spalten","oben","raster2","breit","normal","normal"],["drei-spalten","Drei Spalten","oben","raster3","voll","normal","normal"],["daumen","Daumen-Suche","oben","liste","schmal","gross","unten"],["links-gross","Seitenleiste und grosse Karten","links","gross","breit","normal","normal"],["rechts-kompakt","Rechts kompakt","rechts","kompakt","schmal","klein","gross"],["dock-titel","Dock mit grossem Titel","dock","liste","schmal","gross","gross"],["insel-kompakt","Insel kompakt","insel","kompakt","breit","klein","normal"],["mitte-galerie","Mittig mit Galerie","mitte","galerie","breit","mitte","normal"],["links-unten","Seitenleiste und Suche unten","links","raster2","breit","klein","unten"]];
/* selber anpassen: Felder und ihre Werte */
const AFE=[["nav","Menü",[["oben","Oben"],["mitte","Mittig"],["links","Links"],["rechts","Rechts"],["dock","Dock unten"],["insel","Insel oben"]]],["konto","Konto",[["oben","Oben rechts"],["menue","In der Menüreihe"]]],["titel","Titel",[["normal","Normal"],["gross","Gross"],["mitte","Mittig"],["klein","Klein"]]],["suche","Suche",[["normal","Normal"],["gross","Gross"],["unten","Unten"]]],["liste","Pflanzen",[["liste","Liste"],["kompakt","Kompakt"],["gross","Grosse Karten"],["raster2","2 Spalten"],["raster3","3 Spalten"],["galerie","Galerie"]]],["breite","Breite",[["schmal","Schmal"],["breit","Breit"],["voll","Ganz breit"]]]];
/* Reihenfolge im Fenster «Selber anpassen» und kurze Erklärung je Feld */
const AEI=[["nav","Wo stehen die Knöpfe?","Lernen, Lerntest, Meine Listen und so weiter."],["liste","Wie sehen die Pflanzen aus?","Als Liste, als Karten oder als Raster mit mehreren Spalten."],["konto","Wo ist der Konto-Knopf?",""],["suche","Wie ist die Suche?","«Unten» ist praktisch auf dem Handy, dort erreicht der Daumen sie gut."],["titel","Wie gross ist der Titel?",""],["breite","Wie breit ist die Seite?","Gilt nur auf grossen Bildschirmen."]];
const AKN=[["lernBtn","Lernen"],["quizBtn","Lerntest"],["fortBtn","Fortschritt"],["listBtn","Meine Listen"],["famBtn","Familien"],["pwBtn","Pflanzenwerk"]];
const AFK=["nav","liste","breite","titel","suche"];
const aLesen=()=>{let v={};try{v=JSON.parse(localStorage.getItem(AK)||"{}")||{}}catch(e){}
  /* einmalig: auf das neue Feldbuch-Design umstellen (Knopf-Reihenfolge und Konto-Platz bleiben) */
  if(!v.fb){v={fb:1,r:v.r,k:v.k};try{const t=JSON.stringify(v);(typeof store!=="undefined"&&store.set)?store.set(AK,t):localStorage.setItem(AK,t);localStorage.removeItem("pk:farbe")}catch(e){}}
  const o={hg:AHG.some(x=>x[0]===v.hg)?v.hg:"",au:v.au==="eigen"||AAU.some(x=>x[0]===v.au)?v.au:"feldbuch",k:v.k==="menue"?"menue":"oben"};
  if(v.e&&typeof v.e==="object"){o.e={};AFE.forEach(([k,,w])=>{if(k!=="konto")o.e[k]=w.some(x=>x[0]===v.e[k])?v.e[k]:AAU[0][AFK.indexOf(k)+2]})}
  if(o.au==="eigen"&&!o.e)o.au="klassisch";
  if(Array.isArray(v.r)&&v.r.length)o.r=v.r.filter(x=>AKN.some(k=>k[0]===x));
  return o};
const aWerte=v=>{if(v.au==="eigen")return AFK.map(k=>v.e[k]);const a=AAU.find(x=>x[0]===v.au)||AAU[0];return a.slice(2)};
const aSchreiben=v=>{v=Object.assign({fb:1},v);if(v.k!=="menue")delete v.k;const t=JSON.stringify(v);try{(typeof store!=="undefined"&&store.set)?store.set(AK,t):localStorage.setItem(AK,t)}catch(e){}};
let aEbene=null,aTab="hg";
const aBreit=matchMedia("(min-width:900px)");
/* Nur «Konto» ist in der Knopfreihe farbig gefüllt. «Lernen» sieht aus wie die anderen Knöpfe. */
function aFarbe(){const l=document.getElementById("lernBtn");if(l&&l.classList.contains("primary"))l.classList.remove("primary")}
function aKonto(k,nav){
  const kb=document.getElementById("kontoBtn"),hero=document.querySelector("header.hero"),row=document.querySelector(".hero .row");if(!kb||!hero||!row)return;
  let wo=k==="menue"?"menue":(nav==="rechts"&&aBreit.matches?"leiste":"oben");root.dataset.konto=wo;
  if(wo==="menue"){if(kb.parentElement!==row||row.lastElementChild!==kb)row.appendChild(kb);kb.style.order="99"}
  else if(wo==="leiste"){if(row.firstElementChild!==kb)row.prepend(kb);kb.style.order="-1"}
  else{if(kb.parentElement!==hero)hero.appendChild(kb);kb.style.order=""}
}
function aReihe(r){const ids=r&&r.length?r:AKN.map(x=>x[0]);if(r&&r.length)root.dataset.reihe="eigen";else delete root.dataset.reihe;
  AKN.forEach(([id])=>{const b=document.getElementById(id);if(b)b.style.order=r&&r.length?String(ids.indexOf(id)<0?50:ids.indexOf(id)):""})}
const aPfeil=d=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d?"m6 9 6 6 6-6":"m6 15 6-6 6 6"}"/></svg>`;
function aReiheListe(r){const ids=r&&r.length?r:AKN.map(x=>x[0]);return ids.map((id,i)=>{const n=(AKN.find(x=>x[0]===id)||[,id])[1];return `<li><span class="aw-nr">${i+1}</span><span class="aw-rn">${n}</span><button type="button" class="aw-p" data-r-hoch="${id}" aria-label="${n} nach vorne"${i===0?" disabled":""}>${aPfeil(0)}</button><button type="button" class="aw-p" data-r-runter="${id}" aria-label="${n} nach hinten"${i===ids.length-1?" disabled":""}>${aPfeil(1)}</button></li>`}).join("")}
/* aktuelle Werte als Skizzen-Zeile: [, , Menü, Liste, Breite, Titel, Suche, Konto] */
const aJetzt=v=>["","",...aWerte(v),v.k];
/* Reiter «Farbe»: Knöpfe aus der Farbwahl (Menü «Mehr») übernehmen; ein Klick wählt dort dieselbe Farbe */
function aFarbenUi(){const fa=document.getElementById("awFarben");if(!fa)return;const src=[...document.querySelectorAll(".farbwahl .fw button")];
  fa.innerHTML=src.map(b=>{const f=b.dataset.f||"";return `<button type="button" class="aw-f" data-fw="${f}" aria-pressed="${b.getAttribute("aria-pressed")==="true"}"><i style="${f?(b.getAttribute("style")||""):""}"></i><span>${f||"Standard"}</span></button>`}).join("")+(window.fbKombiHtml?window.fbKombiHtml():"")}
function aAnwenden(){
  const v=aLesen(),h=AHG.find(x=>x[0]===v.hg);
  if(!aEbene){aEbene=document.getElementById("hgEbene")||document.createElement("div");aEbene.id="hgEbene";aEbene.setAttribute("aria-hidden","true");if(!aEbene.isConnected)document.body.prepend(aEbene)}
  if(h){root.dataset.hg=h[0];aEbene.style.backgroundColor=h[3];aEbene.style.backgroundImage=`url("/hintergrund/${h[0]}.svg")`;root.dataset.theme=h[2]?"dark":"light";root.dataset.hgTheme="1"}
  else{delete root.dataset.hg;aEbene.style.backgroundImage="";if(root.dataset.hgTheme){delete root.dataset.theme;delete root.dataset.hgTheme}}
  const w=aWerte(v);root.dataset.au=v.au;AFK.forEach((k,i)=>root.dataset[k]=w[i]);
  aFarbe();aFarbenUi();aKonto(v.k,w[0]);aReihe(v.r);
  document.querySelectorAll(".aussehen [data-hg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.hg===(h?h[0]:""))));
  document.querySelectorAll(".aussehen [data-au]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.au===v.au)));
  const eb=document.getElementById("awEiBody");if(eb)eb.innerHTML=aEigenHtml(v);
  const vs=document.getElementById("awVorBild");if(vs)vs.innerHTML=aSkizze(aJetzt(v));
  const vt=document.getElementById("awVorText");if(vt)vt.textContent=v.au==="eigen"?"Dein eigener Aufbau":"Vorlage «"+((AAU.find(x=>x[0]===v.au)||AAU[0])[1])+"»";
  const rl=document.getElementById("awReihe");if(rl)rl.innerHTML=aReiheListe(v.r);
  const hi=document.getElementById("awEigen");if(hi)hi.hidden=v.au!=="eigen";
}
/* kleines Vorschaubild für einen Aufbau. a = [id, Name, Menü, Liste, Breite, Titel, Suche, Konto]. Farbig ist nur der Konto-Knopf. */
function aSkizze(a){
  const [,,nav,li,br,ti,su,ko]=a,W=120,H=80,f="currentColor",ac="var(--accent)",kMenue=ko==="menue";let s="",x0=8,x1=W-8;
  const leiste=(x,akz)=>{s+=`<rect x="${x}" y="4" width="22" height="72" rx="4" fill="${f}" opacity=".22"/>`;for(let i=0;i<5;i++)s+=`<rect x="${x+3}" y="${i===akz?66:10+i*8}" width="16" height="5" rx="2" fill="${i===akz?ac:f}" opacity="${i===akz?1:.5}"/>`};
  if(nav==="links"){leiste(4,kMenue?4:-1);x0=30}
  if(nav==="rechts"){leiste(94,kMenue?4:-1);x1=90}
  if(br==="schmal"&&nav!=="links"&&nav!=="rechts"){x0=20;x1=100}
  if(br==="breit"&&nav!=="links"&&nav!=="rechts"){x0=12;x1=108}
  const w=x1-x0,mid=(x0+x1)/2;let y=nav==="insel"?16:6;
  const pille=(py,n)=>{const pw=n*10+(kMenue?12:0)+6;s+=`<rect x="${mid-pw/2}" y="${py}" width="${pw}" height="8" rx="4" fill="${f}" opacity=".35"/>`;for(let i=0;i<n;i++)s+=`<rect x="${mid-pw/2+3+i*10}" y="${py+2}" width="8" height="4" rx="2" fill="${f}" opacity=".55"/>`;if(kMenue)s+=`<rect x="${mid+pw/2-13}" y="${py+2}" width="10" height="4" rx="2" fill="${ac}"/>`};
  if(nav==="insel")pille(4,4);
  /* Konto oben rechts (bei der rechten Seitenleiste steht es zuoberst in der Leiste) */
  const kOben=!kMenue;
  if(kOben){const kx=nav==="rechts"?97:x1-15,ky=nav==="rechts"?10:(nav==="insel"?16:6);s+=`<rect x="${kx}" y="${ky}" width="${nav==="rechts"?16:15}" height="${nav==="rechts"?5:6}" rx="2.5" fill="${ac}"/>`}
  let tw=ti==="gross"?w*.8:ti==="klein"?w*.35:w*.55;const th=ti==="gross"?9:ti==="klein"?4:6,zentriert=ti==="mitte"||nav==="mitte";
  if(kOben&&nav!=="rechts")tw=Math.min(tw,zentriert?w-40:w-20);
  const tx=zentriert?mid-tw/2:x0;
  s+=`<rect x="${tx}" y="${y}" width="${tw}" height="${th}" rx="2" fill="${f}" opacity=".75"/>`;y+=th+4;
  if(nav==="oben"||nav==="mitte"){const n=kMenue?5:4,bw=Math.min(13,(w-12)/n),sx=nav==="mitte"?mid-(n*bw+(n-1)*3)/2:x0;for(let i=0;i<n;i++){const k=kMenue&&i===n-1;s+=`<rect x="${sx+i*(bw+3)}" y="${y}" width="${bw}" height="5" rx="2.5" fill="${k?ac:f}" opacity="${k?1:.45}"/>`}y+=9}
  if(su!=="unten"){const sh=su==="gross"?8:6;s+=`<rect x="${x0}" y="${y}" width="${w}" height="${sh}" rx="${sh/2}" fill="${f}" opacity=".3"/>`;y+=sh+4}
  const bottom=(nav==="dock"||su==="unten")?66:76;
  if(li==="liste"||li==="kompakt"||li==="gross"){const h=li==="kompakt"?4:li==="gross"?11:7,g=li==="kompakt"?2:3;while(y+h<=bottom){s+=`<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}" opacity=".22"/>`;y+=h+g}}
  else{const c=li==="raster3"?3:2,ch=li==="galerie"?22:14,cw=(w-(c-1)*3)/c;for(let r=0;y+ch<=bottom;r++){for(let k=0;k<c;k++)s+=`<rect x="${x0+k*(cw+3)}" y="${y}" width="${cw}" height="${ch}" rx="3" fill="${f}" opacity=".22"/>`;y+=ch+3}}
  if(nav==="dock")pille(69,4);
  if(su==="unten")s+=`<rect x="${mid-34}" y="${nav==="dock"?58:69}" width="68" height="8" rx="4" fill="${f}" opacity=".35"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
}
const aHaken=`<svg class="aw-ha" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--accent)"/><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="var(--accent-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/* «Selber anpassen»: jede Wahl zeigt als Bild, wie die Seite damit aussähe */
function aEigenHtml(v){
  const jetzt=aJetzt(v),idx={nav:2,liste:3,breite:4,titel:5,suche:6,konto:7};
  return AEI.map(([k,frage,hilfe])=>{const fe=AFE.find(x=>x[0]===k);const wert=jetzt[idx[k]];
    return `<section class="aw-gr" aria-labelledby="awL${k}"><h4 id="awL${k}">${frage}</h4>${hilfe?`<p class="aw-h">${hilfe}</p>`:""}<div class="aw-opt" role="group" aria-labelledby="awL${k}">${fe[2].map(([val,t])=>{const a=jetzt.slice();a[idx[k]]=val;const an=wert===val;
      return `<button type="button" class="aw-o" data-e="${k}" data-v="${val}" aria-pressed="${an}">${aSkizze(a)}<span>${t}</span>${an?aHaken:""}</button>`}).join("")}</div></section>`}).join("");
}
function aUi(){
  if(document.getElementById("awPanel"))return;
  const p=document.createElement("div");p.id="awPanel";p.className="aussehen";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-labelledby","awT");
  const tabs=[["au","Vorlagen"],["fa","Farbe"],["hg","Hintergrund"],["ei","Selber anpassen"]];
  p.innerHTML=`<div class="aw-kopf"><h2 id="awT">Aussehen</h2><button type="button" class="btn primary" id="awZu">Fertig</button></div>
<div class="aw-tabs" role="tablist" aria-label="Aussehen">${tabs.map(([id,t])=>`<button type="button" role="tab" id="awTab-${id}" data-tab="${id}" aria-controls="awSeite-${id}">${t}</button>`).join("")}</div>
<div class="aw-seite" role="tabpanel" id="awSeite-hg" aria-labelledby="awTab-hg"><p class="aw-h">Die ersten fünf sind deine Lieblinge. Nur der gewählte Hintergrund wird geladen.</p><div class="aw-hg"><button type="button" class="aw-k" data-hg=""><span class="aw-leer">Keiner</span><span>Kein Hintergrund</span></button>${AHG.map(h=>`<button type="button" class="aw-k" data-hg="${h[0]}"><img src="/hintergrund/${h[0]}.svg" alt="" loading="lazy" width="120" height="80" style="background:${h[3]}"><span>${h[1]}</span></button>`).join("")}</div></div>
<div class="aw-seite" role="tabpanel" id="awSeite-au" aria-labelledby="awTab-au"><p class="aw-h">Fertige Aufbauten mit einem Klick. Möchtest du nur einen Teil ändern? Dann geh zu «Selber anpassen».</p><div class="aw-au">${AAU.map(a=>`<button type="button" class="aw-k" data-au="${a[0]}">${aSkizze(a.concat("oben"))}<span>${a[1]}</span></button>`).join("")}</div></div>
<div class="aw-seite" role="tabpanel" id="awSeite-fa" aria-labelledby="awTab-fa"><p class="aw-h">Die Farbe tönt das Papier, die Knöpfe und das Menü. «Standard» ist das Feldbuch.</p><div class="aw-fa" id="awFarben"></div></div>
<div class="aw-seite" role="tabpanel" id="awSeite-ei" aria-labelledby="awTab-ei"><div class="aw-ei">
<aside class="aw-vor" aria-label="Vorschau"><div class="aw-vor-bild" id="awVorBild"></div><div class="aw-vor-txt"><b>So sieht es aus</b><span id="awVorText"></span><span class="aw-ok" id="awEigen" hidden>Deine Änderungen sind schon gespeichert.</span><button type="button" class="btn small" data-a-zurueck>Alles zurücksetzen</button></div></aside>
<div class="aw-ei-l"><div id="awEiBody"></div>
<section class="aw-gr" aria-labelledby="awLr"><h4 id="awLr">In welcher Reihenfolge stehen die Knöpfe?</h4><p class="aw-h">Mit den Pfeilen nach vorne oder nach hinten schieben.</p><ol class="aw-r" id="awReihe" aria-labelledby="awLr"></ol><button type="button" class="btn small" data-r-zurueck>Reihenfolge zurücksetzen</button></section>
<p class="aw-h aw-fuss">Auf dem Handy wird eine Seitenleiste automatisch zur normalen Knopfreihe.</p></div></div></div>`;
  document.body.appendChild(p);
  let zurueck=null;
  const zeige=(id,fokus)=>{aTab=id;tabs.forEach(([t])=>{const b=p.querySelector(`#awTab-${t}`),s=p.querySelector(`#awSeite-${t}`);b.setAttribute("aria-selected",String(t===id));b.tabIndex=t===id?0:-1;s.hidden=t!==id});if(fokus)p.querySelector(`#awTab-${id}`).focus();p.scrollTop=0};
  window.awTab=id=>zeige(id,false);
  const zu=()=>{p.hidden=true;if(zurueck&&zurueck.isConnected)try{zurueck.focus()}catch(e){}};
  window.awOeffnen=tab=>{zurueck=document.activeElement;p.hidden=false;zeige(typeof tab==="string"?tab:aTab,false);aAnwenden();const a=p.querySelector(`#awSeite-${aTab} [aria-pressed="true"]`)||p.querySelector(`#awTab-${aTab}`);try{a.focus({preventScroll:true})}catch(e){}};
  p.addEventListener("click",e=>{if(e.target.closest("#awZu")){zu();return}
    const t=e.target.closest("[data-tab]");if(t){zeige(t.dataset.tab,false);return}
    const fw=e.target.closest("[data-fw]");if(fw){const q=document.querySelector(`.farbwahl .fw button[data-f="${fw.dataset.fw}"]`);if(q)q.click();aFarbenUi();const n=p.querySelector(`[data-fw="${fw.dataset.fw}"]`);if(n)n.focus({preventScroll:true});return}
    const b=e.target.closest("button[data-hg],button[data-au],button[data-e],button[data-r-hoch],button[data-r-runter],button[data-r-zurueck],button[data-a-zurueck]");if(!b||b.disabled)return;let v=aLesen();
    if("hg" in b.dataset)v.hg=b.dataset.hg;
    if("au" in b.dataset){v.au=b.dataset.au;delete v.e}
    if(b.dataset.e==="konto")v.k=b.dataset.v;
    else if(b.dataset.e){const w=aWerte(v);v.e={};AFK.forEach((k,i)=>v.e[k]=w[i]);v.e[b.dataset.e]=b.dataset.v;v.au="eigen"}
    const id=b.dataset.rHoch||b.dataset.rRunter;
    if(id){const ids=v.r&&v.r.length?v.r.slice():AKN.map(x=>x[0]);const i=ids.indexOf(id),j=i+(b.dataset.rHoch?-1:1);if(i>=0&&j>=0&&j<ids.length){[ids[i],ids[j]]=[ids[j],ids[i]];v.r=ids}}
    if("rZurueck" in b.dataset)delete v.r;
    if("aZurueck" in b.dataset)v={hg:v.hg,au:"feldbuch",k:"oben"};
    if(!v.r||!v.r.length)delete v.r;
    aSchreiben(v);aAnwenden();
    /* Fokus bleibt auf dem gewählten Knopf, auch wenn die Bilder neu gezeichnet werden */
    if(b.dataset.e){const nb=p.querySelector(`[data-e="${b.dataset.e}"][data-v="${b.dataset.v}"]`);if(nb)nb.focus({preventScroll:true})}
    if(id){const nb=p.querySelector(`[data-r-${b.dataset.rHoch?"hoch":"runter"}="${id}"]`);if(nb&&!nb.disabled)nb.focus();else{const o=p.querySelector(`[data-r-${b.dataset.rHoch?"runter":"hoch"}="${id}"]`);if(o)o.focus()}}});
  p.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();zu();return}
    const t=e.target.closest("[role=tab]");if(t&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){e.preventDefault();const i=tabs.findIndex(x=>x[0]===t.dataset.tab),n=tabs[(i+(e.key==="ArrowRight"?1:tabs.length-1))%tabs.length][0];zeige(n,true)}});
  const knopf=()=>{const m=document.querySelector("#mMehr .menu-p");
    if(!document.getElementById("awBtn")){const b=document.createElement("button");b.type="button";b.className="btn";b.id="awBtn";b.textContent="Aussehen anpassen";b.addEventListener("click",()=>window.awOeffnen());
      if(m){const fw=m.querySelector(".farbwahl");fw?fw.before(b):m.appendChild(b)}else{const h=document.querySelector("header.hero");if(h)h.after(b)}}
    const aw=document.getElementById("awBtn");
    if(m&&aw&&aw.parentElement!==m){const fw=m.querySelector(".farbwahl");fw?fw.before(aw):m.appendChild(aw)}
    if(m&&!document.getElementById("rgBtn")){const r=document.createElement("button");r.type="button";r.className="btn";r.id="rgBtn";r.textContent="Rundgang starten";r.addEventListener("click",()=>{const d=document.getElementById("mMehr");if(d)d.open=false;window.rgStart&&window.rgStart()});aw.after(r)}};
  knopf();setTimeout(knopf,0);setTimeout(knopf,1600);
  zeige(aTab,false);aAnwenden();
}
const aCss=document.createElement("style");aCss.textContent=`
#hgEbene{position:fixed;inset:0;z-index:-1;background:center/cover no-repeat;display:none;pointer-events:none}
html[data-hg] #hgEbene{display:block}
html[data-hg] body{background:transparent}
html[data-hg]{--glas:color-mix(in srgb,var(--surface) 64%,transparent);--glas-karte:color-mix(in srgb,var(--surface) 84%,transparent);--glas-leiste:color-mix(in srgb,var(--surface) 70%,transparent)}
html[data-hg] #list .p,html[data-hg] .planbar,html[data-hg] .pdt,html[data-hg] .filters .fsec,html[data-hg] .fbox{background:var(--glas-karte)}
html[data-hg] .btn:not(.primary):not([aria-pressed="true"]):not([aria-expanded="true"]):not([disabled]):not(#kontoBtn.in),html[data-hg] .search,html[data-hg] .chip:not([aria-pressed="true"]),html[data-hg] select,html[data-hg] .farbwahl>summary{background:var(--glas)}
html[data-hg] .bar{background:color-mix(in srgb,var(--bg) 30%,transparent);-webkit-backdrop-filter:blur(16px) saturate(150%);backdrop-filter:blur(16px) saturate(150%);border-radius:18px;padding:8px}
html[data-hg][data-theme="dark"] :is(.hero h1,.hero .sub,#count,.letter){text-shadow:0 1px 14px rgba(0,0,0,.65)}
html[data-hg][data-theme="light"] :is(.hero h1,.hero .sub,#count,.letter){text-shadow:0 1px 14px rgba(255,255,255,.8)}
.aussehen{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:min(1040px,100vw);max-height:min(86dvh,780px);overflow:auto;z-index:60;padding:0 18px 20px;padding-bottom:max(20px,env(safe-area-inset-bottom));background:var(--surface);color:var(--ink);border:1px solid var(--line);border-bottom:0;border-radius:24px 24px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.3);overscroll-behavior:contain}
.aussehen .aw-kopf{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 0 10px;background:var(--surface)}.aussehen h2{margin:0;font:500 1.5rem/1.1 var(--display,Georgia,serif)}
.aussehen .aw-tabs{position:sticky;top:62px;z-index:2;display:flex;gap:4px;padding:4px;margin:0 0 16px;background:var(--bg);border:1px solid var(--line);border-radius:14px;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none}
.aussehen .aw-tabs button{border:0;background:none;color:var(--mute);font-weight:600;padding:9px 16px;border-radius:10px;cursor:pointer;white-space:nowrap;min-height:40px}
.aussehen .aw-tabs button[aria-selected="true"]{background:var(--surface);color:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.14)}
.aussehen .aw-tabs button:hover:not([aria-selected="true"]){color:var(--ink)}
.aussehen h3{margin:4px 0 2px;font-size:1rem}.aussehen .aw-h{margin:0 0 10px;color:var(--mute);font-size:.88rem}
.aussehen .aw-hg,.aussehen .aw-au{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-bottom:14px}
.aussehen .aw-k{display:flex;flex-direction:column;gap:6px;align-items:stretch;text-align:left;border:1px solid var(--line);border-radius:14px;padding:6px;background:var(--bg);color:var(--ink);cursor:pointer;font-size:.82rem;line-height:1.25;min-width:0}
.aussehen .aw-k img,.aussehen .aw-k svg,.aussehen .aw-leer{display:block;width:100%;height:auto;aspect-ratio:3/2;border-radius:9px;object-fit:cover}
.aussehen .aw-k svg,.aussehen .aw-o svg,.aussehen .aw-vor-bild svg{background:var(--surface);color:var(--ink)}
.aussehen .aw-leer{display:grid;place-items:center;background:var(--bg);border:1px dashed var(--line);color:var(--mute)}
.aussehen .aw-k[aria-pressed="true"],.aussehen .aw-o[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}
.aussehen .aw-k:hover,.aussehen .aw-o:hover{border-color:var(--accent)}
.aussehen .aw-ei{display:grid;grid-template-columns:250px minmax(0,1fr);gap:24px;align-items:start}
.aussehen .aw-vor{position:sticky;top:122px;display:grid;gap:12px;padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--bg)}
.aussehen .aw-vor-bild svg{display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}
.aussehen .aw-vor-txt{display:grid;gap:4px;font-size:.88rem;color:var(--mute)}.aussehen .aw-vor-txt b{color:var(--ink);font-size:.95rem}.aussehen .aw-vor-txt .btn{justify-self:start;margin-top:6px}
.aussehen .aw-ok{color:var(--accent);font-weight:600}
.aussehen .aw-gr{padding:0 0 18px;margin:0 0 18px;border-bottom:1px solid var(--line)}
.aussehen .aw-gr h4{margin:0 0 2px;font-size:1rem}
.aussehen .aw-opt{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px;margin-top:8px}
.aussehen .aw-o{position:relative;display:flex;flex-direction:column;gap:6px;align-items:stretch;border:1px solid var(--line);border-radius:14px;padding:6px 6px 8px;background:var(--bg);color:var(--ink);cursor:pointer;font-size:.84rem;font-weight:600;line-height:1.2;text-align:center;min-width:0}
.aussehen .aw-o svg{display:block;width:100%;height:auto;aspect-ratio:3/2;border-radius:9px}
.aussehen .aw-o .aw-ha{position:absolute;top:-7px;right:-7px;width:22px;height:22px;background:none;aspect-ratio:auto}
.aussehen .aw-fuss{margin-top:-4px}
.aussehen .aw-r{list-style:none;margin:8px 0 10px;padding:0;display:grid;gap:6px;max-width:380px}.aussehen .aw-r li{display:flex;align-items:center;gap:8px;padding:5px 5px 5px 8px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.aussehen .aw-nr{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--surface);border:1px solid var(--line);font-size:.78rem;font-weight:600;color:var(--mute)}.aussehen .aw-rn{flex:1;font-weight:600}
.aussehen .aw-p{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);cursor:pointer}.aussehen .aw-p[disabled]{opacity:.35;cursor:default}
@media (max-width:760px){.aussehen{padding-inline:14px}.aussehen .aw-tabs{width:100%}.aussehen .aw-tabs button{flex:1;padding-inline:8px}.aussehen .aw-ei{grid-template-columns:1fr;gap:16px}.aussehen .aw-vor{position:static;grid-template-columns:132px 1fr;align-items:center;padding:10px}.aussehen .aw-opt{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}}
@media (prefers-reduced-motion:no-preference){.aussehen .aw-k,.aussehen .aw-o{transition:transform .1s ease-out,border-color .15s}.aussehen .aw-k:active,.aussehen .aw-o:active{transform:scale(.97)}}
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
html[data-konto="oben"] .hero>#kontoBtn.konto{position:absolute;top:18px;right:0;margin:0;z-index:2}
html[data-konto="oben"] .hero h1{padding-right:104px}html[data-konto="oben"]:is([data-titel="mitte"],[data-nav="mitte"]) .hero h1{padding-inline:104px}
@media (max-width:700px){html[data-nav="insel"][data-konto="oben"] .hero>#kontoBtn.konto{top:76px}html[data-konto="oben"]:is([data-titel="mitte"],[data-nav="mitte"]) .hero h1{padding-inline:0 96px}}
html:is([data-konto="menue"],[data-konto="leiste"]) .hero .row #kontoBtn.konto{position:static}
html[data-reihe="eigen"] .hero .row #listBtn{margin-left:0}
html:is([data-nav="dock"],[data-nav="insel"]) .hero h1{padding-right:0}
html[data-nav="dock"] body{padding-bottom:110px}
@media (max-width:600px){html:is([data-nav="dock"],[data-nav="insel"]) .hero .row .btn{padding:8px 11px;font-size:.88rem}}
html[data-nav="insel"] .hero{padding-top:80px}html[data-nav="oben"] .hero .row,html[data-nav="mitte"] .hero .row{flex-basis:100%}html[data-nav="insel"] .bar{top:calc(max(10px,env(safe-area-inset-top)) + 62px)}
@media (min-width:900px){
html:is([data-nav="links"],[data-nav="rechts"]) .hero .row{position:fixed;top:16px;bottom:16px;width:220px;display:flex!important;flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:6px;padding:16px 12px;border-radius:22px;z-index:25;overflow-y:auto;background:color-mix(in srgb,var(--surface) 78%,transparent);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);border:1px solid var(--line)}
html[data-nav="links"] .hero .row{left:16px}html[data-nav="rechts"] .hero .row{right:16px}
html:is([data-nav="links"],[data-nav="rechts"]) .hero .row .btn{width:100%;justify-content:flex-start;margin:0!important;padding:11px 14px}
html[data-konto="menue"]:is([data-nav="links"],[data-nav="rechts"]) .hero .row #kontoBtn.konto{margin-top:auto!important}
html:is([data-nav="links"],[data-nav="rechts"]) .hero h1{padding-right:0}
html[data-nav="links"] body{padding-left:256px}html[data-nav="rechts"] body{padding-right:256px}
html[data-nav="links"][data-suche="unten"] .bar{left:calc(50% + 128px)}
}
html[data-suche="unten"] .bar{position:fixed;left:50%;transform:translateX(-50%);top:auto;bottom:max(12px,env(safe-area-inset-bottom));width:min(760px,calc(100vw - 24px));z-index:24;border-radius:22px;padding:10px;background:color-mix(in srgb,var(--surface) 75%,transparent);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.18)}
html[data-suche="unten"] body{padding-bottom:150px}
html[data-suche="unten"] :is(#filters,#vpanel):not([hidden]){position:fixed;left:50%;transform:translateX(-50%);bottom:calc(max(12px,env(safe-area-inset-bottom)) + 130px);width:min(760px,calc(100vw - 24px));max-height:55vh;overflow:auto;z-index:24;background:var(--surface);border-radius:20px;padding:14px;border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.2)}
@media (prefers-reduced-transparency:reduce){html[data-hg] .bar{background:var(--bg)!important}html[data-hg] :is(#list .p,.btn:not(.primary):not([aria-pressed="true"]):not([aria-expanded="true"]):not([disabled]):not(#kontoBtn.in),.search,.chip:not([aria-pressed="true"]),select,.hero .row,.planbar,.pdt){background:var(--surface)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}}
`;
document.head.appendChild(aCss);
aAnwenden();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",aUi);else aUi();
addEventListener("storage",e=>{if(e.key===AK)aAnwenden()});
aBreit.addEventListener("change",aAnwenden);
})();
/* Rundgang: zeigt beim ersten Besuch, was die Seite kann. Begrüssung mit Wahl (ganzer Rundgang oder nur das Wichtigste),
   dann Schritt für Schritt mit Kapitel, Fortschritt und kleinen Vorführungen (Suche tippt selbst, Filter und Steckbrief gehen auf).
   Am Ende Abkürzungen zum Loslegen. «Überspringen» oder Esc beendet ihn sofort, pk:rundgang merkt es sich (auch im Konto).
   Neu starten im Menü «Mehr» > «Rundgang starten». */
(()=>{
const RK="pk:rundgang",$i=id=>document.getElementById(id),$q=s=>document.querySelector(s);
const ruhig=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
/* kleine Symbole (24×24, Strich) */
const IK={
  suche:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
  auge:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  bluete:'<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4C10.5 6 11 3.5 12 3c1 .5 1.5 3 0 6.4M14.6 12c3.4-1.5 5.9-1 6.4 0-.5 1-3 1.5-6.4 0M12 14.6c1.5 3.4 1 5.9 0 6.4-1-.5-1.5-3 0-6.4M9.4 12C6 13.5 3.5 13 3 12c.5-1 3-1.5 6.4 0"/>',
  karte:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h6M7 13h10M7 16.5h4"/>',
  lernen:'<path d="M3 6.5 12 3l9 3.5-9 3.5-9-3.5Z"/><path d="M7 8.5V14c0 1.7 2.2 3 5 3s5-1.3 5-3V8.5"/>',
  test:'<path d="M9 4h6M9 4a2 2 0 0 0-2 2v0H5v15h14V6h-2a2 2 0 0 0-2-2"/><path d="m8.5 13.5 2.5 2.5 4.5-5"/>',
  liste:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  familie:'<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 7.2V12M12 12 6.3 17.2M12 12l5.7 5.2"/>',
  werk:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  druck:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  konto:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  mehr:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  blatt:'<path d="M5 19C5 10 10 4 20 4c0 10-6 15-15 15Z"/><path d="M5 19 13 11"/>'
};
const ik=(n,k)=>`<svg class="${k||"rg-ik"}" viewBox="0 0 24 24" aria-hidden="true">${IK[n]||IK.blatt}</svg>`;
/* --- Vorführungen: werden beim Verlassen des Schritts wieder rückgängig gemacht --- */
let tippT=0,qAlt=null;
const tippen=()=>{const q=$i("q");if(!q)return;if(qAlt==null)qAlt=q.value;clearTimeout(tippT);const w="Acer";let n=0;
  const los=()=>{n++;q.value=w.slice(0,n);q.dispatchEvent(new Event("input",{bubbles:true}));if(n<w.length)tippT=setTimeout(los,170)};
  if(ruhig()){q.value=w;q.dispatchEvent(new Event("input",{bubbles:true}))}else{q.value="";tippT=setTimeout(los,350)}};
const tippenWeg=()=>{clearTimeout(tippT);const q=$i("q");if(q&&qAlt!=null){q.value=qAlt;q.dispatchEvent(new Event("input",{bubbles:true}))}qAlt=null};
const aufKnopf=(k,p)=>({el:()=>$i(k),an(s){const b=$i(k);if(b&&b.getAttribute("aria-expanded")==="false"){b.click();s._auf=true}},aus(s){const b=$i(k);if(s._auf&&b&&b.getAttribute("aria-expanded")==="true")b.click();s._auf=false},ziel:()=>{const x=$i(p);return x&&sichtbar(x)?x:$i(k)}});
const SCHRITTE=[
  {id:"start"},
  {kap:"Finden",ik:"suche",kurz:1,el:()=>$i("q"),t:"Suchen",x:"Tipp einen lateinischen oder deutschen Namen ein. Ein paar Buchstaben reichen schon, die Liste filtert sofort.",tipp:"Schau zu: Ich tippe gerade «Acer».",an:tippen,aus:tippenWeg},
  {kap:"Finden",ik:"filter",...aufKnopf("fbtn","filters"),t:"Filter",x:"Zeig nur bestimmte Pflanzen: nach Pflanzenart, Verwendung, Wechselflor, Standort, Blütezeit oder Farbe. Mehrere Filter lassen sich kombinieren.",tipp:"«Filter zurücksetzen» zeigt wieder alle."},
  {kap:"Finden",ik:"auge",...aufKnopf("vbtn","vpanel"),t:"Angaben",x:"Wähl, was die Steckbriefe zeigen. Zum Üben schaltest du zum Beispiel alles aus und lässt nur die Namen stehen.",tipp:"So wird die Liste zu deinem Lernblatt."},
  {kap:"Finden",ik:"bluete",el:()=>$i("nowBtn"),t:"Blüht jetzt",x:"Ein Tipp, und du siehst nur die Pflanzen, die in diesem Monat blühen. Praktisch für den Rundgang durch den Garten."},
  {kap:"Finden",ik:"karte",kurz:1,el:()=>$q("#list .p.open")||$q("#list .p"),t:"Pflanzenkarte",x:"Tipp eine Karte an, dann öffnet sich der ganze Steckbrief mit Fotos, Familie, Wuchs und Pflege. Die Monatsleiste zeigt, wann die Pflanze blüht.",tipp:"Ich habe die erste Karte für dich geöffnet.",
    an(s){const p=$q("#list .p");if(p&&!p.classList.contains("open")){const h=p.querySelector(".head");if(h){h.click();s._auf=p}}},
    aus(s){const p=s._auf;if(p&&p.isConnected&&p.classList.contains("open")){const h=p.querySelector(".head");if(h)h.click()}s._auf=null}},
  {kap:"Lernen",ik:"lernen",kurz:1,el:()=>$i("lernBtn"),t:"Lernen",x:"Lernkarten mit Wiederholung: Was du noch nicht kannst, kommt öfter dran, was sitzt, seltener. So lernst du nur, was nötig ist."},
  {kap:"Lernen",ik:"test",kurz:1,el:()=>$i("quizBtn"),t:"Lerntest",x:"Ein Test wie an der Prüfung, mit Punkten und Note. Danach kannst du nur die Fehler nochmals üben."},
  {kap:"Lernen",ik:"test",el:()=>$i("fortBtn"),t:"Fortschritt",x:"Wie viele Pflanzen du sicher kannst, dein Verlauf über die Wochen, der Lernkalender und bis wann du in deinem Tempo alle kannst."},
  {kap:"Lernen",ik:"liste",el:()=>$i("listBtn"),t:"Meine Listen",x:"Stell eigene Pflanzenlisten zusammen, zum Beispiel für die nächste Prüfung. Lernen und Lerntest gehen dann nur mit dieser Liste.",tipp:"Listen kannst du auch mit anderen teilen."},
  {kap:"Lernen",ik:"familie",el:()=>$i("famBtn"),t:"Familien",x:"Alle Pflanzen nach Pflanzenfamilien geordnet. Gut, um Verwandtschaften zu verstehen."},
  {kap:"Lernen",ik:"werk",el:()=>$i("pwBtn"),t:"Pflanzenwerk",x:"Hier schreibst du deine Lerndokus und druckst eine Übersicht aller Pflanzen."},
  {kap:"Dein Werkzeug",ik:"plus",el:()=>$i("addBtn"),t:"Neue Pflanze",x:"Fehlt eine Pflanze? Füg sie selber hinzu. Die KI hilft beim Ausfüllen der Angaben."},
  {kap:"Dein Werkzeug",ik:"druck",el:()=>$q("#mDruck>summary"),t:"Drucken / Excel",x:"Druck Karteikarten oder speichere die angezeigte Liste als Excel- oder Word-Datei."},
  {kap:"Dein Werkzeug",ik:"konto",kurz:1,el:()=>$i("kontoBtn"),t:"Konto",x:"Melde dich an. Dann sind dein Lernstand, deine Listen und dein Aussehen auf allen Geräten gleich."},
  {kap:"Dein Werkzeug",ik:"mehr",el:()=>$q("#mMehr>summary"),t:"Mehr",x:"Hier passt du unter «Aussehen anpassen» Hintergrund und Aufbau an. Und hier startest du diesen Rundgang jederzeit wieder."},
  {id:"ende"}
];
const sichtbar=el=>{if(!el||!el.isConnected||el.closest("[hidden]"))return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0};
const ziel=s=>s&&(s.ziel?s.ziel():s.el?s.el():null);
let liste=[],i=0,box=null,loch=null,blase=null,zurueck=null,raf=0,kurzModus=false,wisch=null,folgeNr=0;
const merken=()=>{try{(typeof store!=="undefined"&&store.set)?store.set(RK,"fertig"):localStorage.setItem(RK,"fertig")}catch(e){try{localStorage.setItem(RK,"fertig")}catch(_){}}};
const pc=()=>matchMedia("(hover:hover) and (pointer:fine)").matches;
function bauen(){
  box=document.createElement("div");box.id="rgBox";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-labelledby","rgT");box.setAttribute("aria-describedby","rgX");
  box.innerHTML=`<div class="rg-loch" aria-hidden="true"></div><div class="rg-blase" id="rgBlase"></div>`;
  document.body.appendChild(box);loch=box.querySelector(".rg-loch");blase=box.querySelector(".rg-blase");
  box.addEventListener("click",e=>{const b=e.target.closest("button,[data-rg]");if(!b)return;const a=b.dataset.rg;
    if(a==="skip"||a==="zu")ende();else if(a==="weiter")geh(1);else if(a==="zurueck")geh(-1);
    else if(a==="lang"||a==="kurz"){kurzModus=a==="kurz";start2()}
    else if(a==="nochmal"){kurzModus=false;start2()}
    else if(a&&a.startsWith("los:")){const ziel=a.slice(4);ende();setTimeout(()=>{if(ziel==="aussehen"){window.awOeffnen&&window.awOeffnen("hg")}else{const k=$i(ziel);if(k)k.click()}},60)}});
  box.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();ende();return}
    const s=liste[i];if(s&&s.id!=="start"&&s.id!=="ende"){if(e.key==="ArrowRight"){e.preventDefault();geh(1);return}if(e.key==="ArrowLeft"){e.preventDefault();geh(-1);return}}
    if(e.key==="Tab"){const f=[...blase.querySelectorAll("button:not([disabled]):not([hidden])")];if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
  /* Wischen auf dem Handy: nach links = weiter, nach rechts = zurück */
  blase.addEventListener("touchstart",e=>{const t=e.touches[0];wisch={x:t.clientX,y:t.clientY}},{passive:true});
  blase.addEventListener("touchend",e=>{if(!wisch)return;const t=e.changedTouches[0],dx=t.clientX-wisch.x,dy=t.clientY-wisch.y;wisch=null;const s=liste[i];if(!s||s.id)return;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)geh(dx<0?1:-1)},{passive:true});
  addEventListener("resize",platz);addEventListener("scroll",platz,{passive:true});
}
function platz(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!box||box.hidden)return;const s=liste[i],el=ziel(s);
  const vw=innerWidth,vh=innerHeight,gross=s&&s.id,bw=Math.min(gross?440:380,vw-24);blase.style.width=bw+"px";const bh=blase.offsetHeight;
  if(gross||!el||!sichtbar(el)){box.classList.add("rg-mitte");loch.style.cssText="";blase.style.left=Math.round((vw-bw)/2)+"px";blase.style.top=Math.round(Math.max(12,(vh-bh)/2))+"px";return}
  box.classList.remove("rg-mitte");const r=el.getBoundingClientRect(),pad=6;
  const lt=Math.max(4,r.top-pad),lb=Math.min(vh-4,r.bottom+pad);
  loch.style.cssText=`left:${r.left-pad}px;top:${lt}px;width:${r.width+pad*2}px;height:${Math.max(0,lb-lt)}px`;
  /* Knöpfe in einer Seitenleiste: Blase daneben, damit die anderen Knöpfe sichtbar bleiben */
  const seite=r.width<300&&vw>=900&&(r.right>vw-300||r.left<300)&&(r.right>vw-300?r.left-pad-14-bw>=12:r.right+pad+14+bw<=vw-12);
  let top,left;
  if(seite){left=r.right>vw-300?r.left-pad-14-bw:r.right+pad+14;top=Math.max(12,Math.min(r.top+r.height/2-bh/2,vh-bh-12))}
  else{top=lb+14;if(top+bh>vh-12){const oben=lt-14-bh;top=oben>=12?oben:Math.max(12,vh-bh-12)}
    left=r.left+r.width/2-bw/2;left=Math.max(12,Math.min(left,vw-bw-12))}
  blase.style.left=Math.round(left)+"px";blase.style.top=Math.round(top)+"px"})}
const schritte=()=>liste.filter(s=>!s.id);
const moeglich=kurz=>SCHRITTE.filter(s=>!s.id&&(!kurz||s.kurz)&&sichtbar(s.el()));
function htmlStart(){const n=moeglich(false).length,k=moeglich(true).length;
  return `<div class="rg-held" aria-hidden="true">${ik("blatt","rg-gross")}<span class="rg-b1"></span><span class="rg-b2"></span></div>
<h2 id="rgT">Willkommen!</h2><p id="rgX">Schön, dass du da bist. In einer Minute zeige ich dir, was diese Seite alles kann: Pflanzen finden, lernen und deine Werkzeuge.</p>
<div class="rg-wahl"><button type="button" class="btn primary rg-gr" data-rg="lang" id="rgWeiter"><b>Ganzer Rundgang</b><small>${n} Schritte · ca. 1 Minute</small></button>
<button type="button" class="btn rg-gr" data-rg="kurz"><b>Nur das Wichtigste</b><small>${k} Schritte · ca. 20 Sekunden</small></button></div>
<button type="button" class="rg-skip" data-rg="skip" id="rgSkip">Überspringen, ich schau mich selber um</button>`}
function htmlEnde(){const los=[["lernBtn","Jetzt lernen","lernen"],["quizBtn","Lerntest machen","test"],["aussehen","Aussehen anpassen","auge"]].filter(([id])=>id==="aussehen"?!!window.awOeffnen:!!$i(id));
  return `<div class="rg-held rg-fest" aria-hidden="true">${ik("blatt","rg-gross")}${ruhig()?"":Array.from({length:14},(_,k)=>`<i style="--x:${(k*37)%100};--d:${(k%5)*.12}s;--r:${(k*53)%360}deg"></i>`).join("")}</div>
<h2 id="rgT">Geschafft!</h2><p id="rgX">Jetzt kennst du das Wichtigste. Womit willst du anfangen?</p>
<div class="rg-los">${los.map(([id,t,ic])=>`<button type="button" class="btn" data-rg="los:${id}">${ik(ic)}<span>${t}</span></button>`).join("")}</div>
<div class="rg-nav"><button type="button" class="rg-skip" data-rg="nochmal">Rundgang nochmals ansehen</button><button type="button" class="btn primary" data-rg="zu" id="rgWeiter">Fertig</button></div>`}
function htmlSchritt(s){const S=schritte(),n=S.indexOf(s),N=S.length,kaps=[...new Set(S.map(x=>x.kap))];
  return `<div class="rg-kopf"><span class="rg-kap">${kaps.map(k=>`<span${k===s.kap?' class="an"':""}>${k}</span>`).join("")}</span><button type="button" class="rg-skip" data-rg="skip" id="rgSkip">Überspringen</button></div>
<div class="rg-fort" aria-hidden="true"><i style="width:${Math.round((n+1)/N*100)}%"></i></div>
<div class="rg-titel">${ik(s.ik)}<div><span class="rg-nr" id="rgNr">Schritt ${n+1} von ${N}</span><h2 id="rgT">${s.t}</h2></div></div>
<p id="rgX">${s.x}</p>${s.tipp?`<p class="rg-tipp">${s.tipp}</p>`:""}
<div class="rg-nav">${pc()?`<span class="rg-tasten" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> Tasten</span>`:`<span class="rg-tasten" aria-hidden="true">Wischen geht auch</span>`}<button type="button" class="btn" data-rg="zurueck" id="rgZur"${n===0?" hidden":""}>Zurück</button><button type="button" class="btn primary" data-rg="weiter" id="rgWeiter">${n===N-1?"Abschliessen":"Weiter"}</button></div>`}
function zeigen(){const s=liste[i];
  blase.className="rg-blase"+(s.id?" rg-"+s.id:"");
  blase.innerHTML=s.id==="start"?htmlStart():s.id==="ende"?htmlEnde():htmlSchritt(s);
  if(s.an)try{s.an(s)}catch(e){}
  const el=ziel(s);
  const rollen=()=>{const e=ziel(s);if(e&&sichtbar(e)){const r=e.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-220){const fix=getComputedStyle(e).position==="fixed"||(e.closest(".hero .row")&&getComputedStyle(e.closest(".hero .row")).position==="fixed");if(!fix)e.scrollIntoView({block:r.height>innerHeight*.6?"start":"center",behavior:ruhig()?"auto":"smooth"})}}platz()};
  if(el)rollen();platz();setTimeout(rollen,s.an?260:0);
  /* Panels und Karten gehen animiert auf: das Loch folgt dem Ziel noch kurz mit */
  const bis=performance.now()+1800,nr=++folgeNr,folgen=()=>{if(nr!==folgeNr||!box||box.hidden)return;platz();if(performance.now()<bis)setTimeout(folgen,60)};folgen();
  const w=$i("rgWeiter");if(w)w.focus({preventScroll:true})}
function weg(){const s=liste[i];if(s&&s.aus)try{s.aus(s)}catch(e){}}
function geh(d){const n=i+d;if(n<0||n>=liste.length)return;weg();i=n;zeigen()}
function start2(){weg();const S=moeglich(kurzModus);liste=[SCHRITTE[0],...S,SCHRITTE[SCHRITTE.length-1]];i=1;zeigen()}
function ende(){weg();merken();if(box)box.hidden=true;document.documentElement.classList.remove("rg-an");if(zurueck&&zurueck.isConnected)try{zurueck.focus({preventScroll:true})}catch(e){}}
window.rgStart=()=>{
  ["mMehr","mDruck"].forEach(id=>{const d=$i(id);if(d)d.open=false});
  const p=$i("awPanel");if(p&&!p.hidden)p.hidden=true;
  if(!box)bauen();kurzModus=false;liste=[SCHRITTE[0],SCHRITTE[SCHRITTE.length-1]];
  zurueck=document.activeElement;i=0;box.hidden=false;document.documentElement.classList.add("rg-an");zeigen()};
const css=document.createElement("style");css.textContent=`
#rgBox{position:fixed;inset:0;z-index:200}
#rgBox .rg-loch{position:fixed;border-radius:14px;box-shadow:0 0 0 2px var(--accent),0 0 0 6px color-mix(in srgb,var(--accent) 30%,transparent),0 0 0 9999px rgba(10,6,18,.64);pointer-events:none}
#rgBox.rg-mitte .rg-loch{left:50%;top:50%;width:0;height:0;box-shadow:0 0 0 9999px rgba(10,6,18,.64)}
#rgBox .rg-blase{position:fixed;box-sizing:border-box;padding:16px 18px 14px;border-radius:20px;background:var(--surface);color:var(--ink);border:1px solid var(--line);box-shadow:0 22px 60px rgba(0,0,0,.38)}
#rgBox .rg-kopf{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
#rgBox .rg-kap{display:flex;flex-wrap:wrap;gap:4px;font-size:.74rem;font-weight:600}#rgBox .rg-kap span{padding:3px 9px;border-radius:999px;color:var(--mute);background:var(--bg)}#rgBox .rg-kap span.an{background:var(--accent-soft,var(--bg));color:var(--ink)}
#rgBox .rg-skip{border:0;background:none;color:var(--mute);font:inherit;font-size:.86rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:8px 4px;margin:-8px -4px}#rgBox .rg-skip:hover{color:var(--ink)}
#rgBox .rg-fort{height:4px;border-radius:2px;background:var(--line);margin:0 0 14px;overflow:hidden}#rgBox .rg-fort i{display:block;height:100%;background:var(--accent);border-radius:2px}
#rgBox .rg-titel{display:flex;gap:12px;align-items:center;margin-bottom:6px}
#rgBox .rg-ik{flex:none;width:42px;height:42px;padding:9px;border-radius:12px;background:var(--accent-soft,var(--bg));color:var(--accent);fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;box-sizing:border-box}
#rgBox .rg-nr{display:block;font-size:.76rem;color:var(--mute);font-weight:600}
#rgBox h2{margin:0;font:500 1.4rem/1.15 var(--display,Georgia,serif)}
#rgBox p{margin:0 0 10px;line-height:1.5}
#rgBox .rg-tipp{display:flex;gap:8px;font-size:.88rem;color:var(--mute);padding:8px 10px;border-radius:10px;background:var(--bg)}#rgBox .rg-tipp::before{content:"Tipp";font-weight:600;color:var(--accent)}
#rgBox .rg-nav{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:12px}
#rgBox .rg-tasten{margin-right:auto;font-size:.76rem;color:var(--mute);display:flex;align-items:center;gap:4px}
#rgBox kbd{font:600 .72rem/1 var(--body,sans-serif);padding:3px 6px;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;background:var(--bg);color:var(--ink)}
#rgBox .rg-start,#rgBox .rg-ende{text-align:center;padding:22px 22px 18px}
#rgBox .rg-held{position:relative;width:84px;height:84px;margin:0 auto 10px;display:grid;place-items:center;border-radius:50%;background:var(--accent-soft,var(--bg))}
#rgBox .rg-gross{width:44px;height:44px;fill:none;stroke:var(--accent);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#rgBox .rg-b1,#rgBox .rg-b2{position:absolute;border-radius:50%;background:var(--accent);opacity:.35}#rgBox .rg-b1{width:12px;height:12px;top:6px;right:2px}#rgBox .rg-b2{width:8px;height:8px;bottom:10px;left:0}
#rgBox .rg-start h2,#rgBox .rg-ende h2{font-size:1.8rem;margin-bottom:6px}
#rgBox .rg-wahl{display:grid;gap:8px;margin:16px 0 10px}
#rgBox .rg-gr{display:flex;flex-direction:column;align-items:center;gap:1px;width:100%;padding:11px 14px;border-radius:14px}#rgBox .rg-gr small{font-size:.8rem;opacity:.85;font-weight:400}
#rgBox .rg-los{display:grid;gap:8px;margin:14px 0 4px}#rgBox .rg-los .btn{justify-content:flex-start;gap:10px;padding:10px 14px;border-radius:14px;width:100%}
#rgBox .rg-los .rg-ik{width:32px;height:32px;padding:6px;border-radius:9px}
#rgBox .rg-ende .rg-nav{justify-content:space-between}
#rgBox .rg-fest i{position:absolute;top:40%;left:calc(var(--x)*1%);width:9px;height:14px;border-radius:9px 0;background:var(--accent);opacity:0}
@media (prefers-reduced-motion:no-preference){
#rgBox .rg-loch{transition:left .3s ease,top .3s ease,width .3s ease,height .3s ease}
#rgBox .rg-blase{transition:left .3s ease,top .3s ease}
#rgBox .rg-blase>*{animation:rgEin .32s ease both}
#rgBox .rg-held{animation:rgPop .5s cubic-bezier(.2,1.4,.4,1) both}
#rgBox .rg-fest i{animation:rgBlatt 1.6s ease-out var(--d) both}
@keyframes rgEin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes rgPop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes rgBlatt{0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:.9}100%{opacity:0;transform:translate(calc((var(--x) - 50)*1.4px),-90px) rotate(var(--r))}}}
@media (max-width:480px){#rgBox .rg-blase{padding:14px 14px 12px}#rgBox .rg-kap span:not(.an){display:none}}
`;
document.head.appendChild(css);
/* beim ersten Besuch automatisch, aber nicht in automatischen Tests und nicht, wenn schon ein Fenster offen ist */
const auto=()=>{let fertig=null;try{fertig=localStorage.getItem(RK)}catch(e){}
  if(fertig||navigator.webdriver||/[?&]rundgang=aus/.test(location.search))return;
  if(document.querySelector("dialog[open]"))return;
  window.rgStart()};
const los=()=>setTimeout(auto,1200);
if(document.readyState==="complete")los();else addEventListener("load",los);
})();
