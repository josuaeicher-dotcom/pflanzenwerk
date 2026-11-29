/* ---- Karteikarten zum Drucken (oder als PDF speichern): Pflanzen auswählen, auf Wunsch mit 3 Fotos (Pflanze, Blatt, Blüte).
   Welche Fotos: eigene Fotos zuerst; sonst wählt eine KI unter den geprüften Internet-Fotos das beste für eine Lernkarte. ---- */
const KK_PICK="pkc:kkpick";
const KK_ORG={pflanze:"the whole plant (habit)",blatt:"the leaves",bluete:"the flowers"};
const kkQ=(la,k,n)=>`These ${n} photos show ${KK_ORG[k]} of the plant ${la}. Choose the ONE photo that is best for a printed learning flashcard for gardener apprentices: it must really show ${KK_ORG[k]} of ${la} clearly and typically, sharp, well lit, the subject large in the picture, little clutter, no text, no people. Answer ONLY with JSON like {"best":2} (photo number 1 to ${n}).`;
const kkOwn=im=>{const u=`/_blob/${im.id}`;return u.startsWith("/")?new URL(u,location.href).href:u};
async function kkAsk(p,ask){
  if(window.PK_API){
    if(Date.now()<WK_VLIM)return null;
    let r=null;try{r=await fetch("/api/fotos-waehlen",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({la:p.la,typ:p.typ||"",items:ask.map(it=>({k:it.k,u:it.u}))})})}catch(e){return null}
    if(r.status===429){WK_VLIM=Date.now()+36e5;return null}if(!r.ok)return null;
    const j=await r.json().catch(()=>null);return j&&Array.isArray(j.b)&&j.b.length===ask.length?j.b:null}
  if(SAMPLE){
    let lim=null;try{lim=await SAMPLE.limits()}catch(e){}if(!lim||!lim.images)return null;
    const res=[];
    for(const it of ask){
      const blobs=await Promise.all(it.u.map(u=>fetch(u).then(r=>r.ok?r.blob():null).catch(()=>null)));
      const idx=[],imgs=[];blobs.forEach((b,i)=>{if(b&&/^image\//.test(b.type)&&b.size<4e6){idx.push(i);imgs.push(b)}});
      if(imgs.length<2){res.push(idx.length?idx[0]:0);continue}
      let a=null;try{a=await SAMPLE.json(kkQ(p.la,it.k,imgs.length),{images:imgs,modelTier:"default"})}catch(e){a=null}
      const n=a&&Number.isInteger(+a.best)?+a.best-1:-1;res.push(n>=0&&n<idx.length?idx[n]:idx[0])}
    return res}
  return null}
async function kkPhotos(list,job,step){
  let picks={};try{picks=JSON.parse(localStorage.getItem(KK_PICK)||"{}")||{}}catch(e){picks={}}
  const out=new Map();let neu=0,ki=0;
  for(const p of list){
    if(job.stop)break;
    const r={};
    for(const [k] of WK_KINDS){const own=(p.imgs||[]).find(i=>i.k===k);if(own)r[k]=kkOwn(own)}
    const need=WK_KINDS.map(x=>x[0]).filter(k=>!r[k]);
    if(need.length&&!wkOff(p.id)){
      const key=p.id+"|"+p.la;let o=WK[key]&&Date.now()-WK[key].t<WK_DAYS*864e5?WK[key]:null;
      if(!o&&neu<60&&navigator.onLine!==false){neu++;try{o=await wkGet(p)}catch(e){o=null}}
      if(o){
        const ask=[];
        for(const k of need){const u=wkList(p,o,k).slice(0,3).map(x=>x.u).filter(x=>/^https:\/\//.test(x||""));if(!u.length)continue;
          const pk=p.la+"|"+k+"|"+u.join(" ");
          if(u.length===1)r[k]=u[0];else if(Number.isInteger(picks[pk])&&u[picks[pk]])r[k]=u[picks[pk]];else ask.push({k,u,pk})}
        if(ask.length){const b=await kkAsk(p,ask);if(b)ki+=ask.length;
          ask.forEach((it,i)=>{const n=b&&Number.isInteger(b[i])&&it.u[b[i]]?b[i]:0;r[it.k]=it.u[n];if(b)picks[it.pk]=n})}
      }
    }
    out.set(p.id,r);step();
  }
  try{localStorage.setItem(KK_PICK,JSON.stringify(picks))}catch(e){}
  return {out,ki};
}
function kkHtml(list,front,mode,ph){
  const card=p=>{
    const f=ph&&ph.get(p.id)||{},imgs=WK_KINDS.filter(([k])=>f[k]);
    const showName=front!=="foto"||!imgs.length,useDe=front==="de"&&p.de;
    const nm=showName?(useDe?`<b>${esc(p.de)}</b>`:`<b><i>${esc(p.la)}</i></b>`):"";
    const pics=imgs.length?`<div class="ph">${imgs.map(([k,l])=>`<figure><img src="${esc(f[k])}" alt="${esc(l)}"><figcaption>${esc(l)}</figcaption></figure>`).join("")}</div>`:"";
    const other=!showName?`<p class="o"><i>${esc(p.la)}</i>${p.de?" – "+esc(p.de):""}</p>`:useDe?`<p class="o"><i>${esc(p.la)}</i></p>`:(p.de?`<p class="o">${esc(p.de)}</p>`:"");
    const rows=rowsOf(p,k=>S.show.has(k)&&k!=="merk").filter(r=>r[0]!=="Auch bekannt als");
    const nh=S.show.has("merk")?nameHelpTxt(p):"";
    const back=`${other}<dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>${p.merk&&S.show.has("merk")?`<p class="m">Merkhilfe: ${esc(p.merk)}</p>`:""}${nh?`<p class="m">${esc(nh)}</p>`:""}`;
    return [`<div class="c f${showName?"":" nur"}">${nm}${pics}</div>`,`<div class="c b">${back}</div>`]};
  const C=list.map(card);let body="";
  if(mode==="falten")body=`<div class="falt">${C.map(c=>`<div class="r">${c[0]}${c[1]}</div>`).join("")}</div>`;
  else for(let i=0;i<C.length;i+=8){const g=C.slice(i,i+8);
    body+=`<section class="dup">${g.map(c=>c[0]).join("")}</section>`;
    const bk=[];for(let r=0;r<4;r++){const a=g[r*2],b=g[r*2+1];if(!a)break;bk.push(b?b[1]:'<div class="c b leer"></div>',a[1])}
    body+=`<section class="dup">${bk.join("")}</section>`}
  return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Karteikarten Pflanzen</title><style>
@page{size:A4;margin:10mm}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0 auto;max-width:190mm;font:8.5pt/1.3 system-ui,"Segoe UI",sans-serif;color:#111}
.falt .r{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:50mm;height:50mm;break-inside:avoid;page-break-inside:avoid}
.dup{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,62mm);break-after:page;page-break-after:always}.dup:last-child{break-after:auto;page-break-after:auto}
.c{border:1px dashed #999;padding:3mm;overflow:hidden;min-width:0;min-height:0;height:100%}.falt .f{border-right:1px dotted #444}
.f{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm;text-align:center}
.f b{font:600 13pt/1.2 Georgia,serif}
.ph{display:flex;gap:2mm;width:100%;justify-content:center}.ph figure{margin:0;flex:1;min-width:0;max-width:30mm}
.ph img{display:block;width:100%;height:24mm;object-fit:cover;border-radius:1.5mm;background:#eee}.dup .ph img{height:30mm}.f.nur .ph img{height:34mm}.dup .f.nur .ph img{height:42mm}
.ph figcaption{font-size:6.5pt;color:#555;margin-top:.5mm}
.b .o{margin:0 0 1.5mm;font-weight:600;font-size:9.5pt}dl{display:grid;grid-template-columns:auto 1fr;gap:.5mm 2.5mm;margin:0}dt{font-weight:600;color:#444}dd{margin:0}
.m{margin:1.5mm 0 0;font-size:7.5pt;color:#333}.hinweis{font:10pt system-ui;margin:0 0 4mm;padding:3mm;background:#f2f2f2;border-radius:2mm}@media print{.hinweis{display:none}}
</style></head><body><p class="hinweis">${mode==="falten"?"Zum Falten: links Vorderseite, rechts Rückseite. Ausschneiden und in der Mitte falten.":"Beidseitig drucken (an der langen Seite wenden), dann ausschneiden."} ${list.length} Karten. Zum Drucken: Menü → Drucken, oder als PDF sichern. Seitenränder: Standard, Grösse: 100 %.</p>${body}
<script>/* Text auf der Rückseite verkleinern, bis er auf die Karte passt */function fit(){document.querySelectorAll(".c.b").forEach(c=>{let f=8.5;c.style.fontSize="";while(c.scrollHeight>c.clientHeight+1&&f>5.5){f-=.25;c.style.fontSize=f+"pt"}})}fit();addEventListener("load",()=>{fit();setTimeout(()=>{try{print()}catch(e){}},500)})<\/script></body></html>`;
}
let KK=null;
function kkOpen(){
  const all=sorted().filter(p=>!p.deleted),d=shBox();
  d.innerHTML=`<h2 id="shTitle">Karteikarten drucken</h2>
<details class="kkpick"><summary>Pflanzen: <b id="kkN">${all.length}</b> von ${all.length} ausgewählt</summary>
<div class="kkrow"><input class="search" type="search" id="kkQ" placeholder="Suchen…" aria-label="In der Auswahl suchen" autocomplete="off"><button type="button" class="btn small" id="kkAll">Alle</button><button type="button" class="btn small" id="kkNone">Keine</button></div>
<div class="kkl" id="kkL">${all.map(p=>`<label><input type="checkbox" value="${esc(p.id)}" checked> <span><i>${esc(p.la)}</i>${p.de?` – ${esc(p.de)}`:""}</span></label>`).join("")||"<p>Die Liste ist leer.</p>"}</div></details>
<p class="qhint">Angeboten wird die angezeigte Liste (Suche und Filter). Hier wählst du einzelne Pflanzen ab oder aus.</p>
<fieldset class="kkf"><legend>Vorderseite</legend><label><input type="radio" name="kkFront" value="la" checked> Lateinischer Name</label><label><input type="radio" name="kkFront" value="de"> Deutscher Name</label><label><input type="radio" name="kkFront" value="foto"> Nur Fotos (Name auf der Rückseite)</label></fieldset>
<fieldset class="kkf"><legend>Fotos</legend><label><input type="checkbox" id="kkFoto" checked> 3 Fotos auf die Vorderseite: ganze Pflanze, Blatt, Blüte</label></fieldset>
<fieldset class="kkf"><legend>Art</legend><label><input type="radio" name="kkMode" value="falten" checked> Zum Falten (jeder Drucker, 5 Karten pro Blatt)</label><label><input type="radio" name="kkMode" value="dup"> Beidseitig drucken (8 Karten pro Blatt)</label></fieldset>
<p class="qhint">Die Fotos: zuerst deine eigenen, sonst wählt eine KI unter den geprüften Internet-Fotos das beste aus. Auf der Rückseite stehen die Angaben, die unter «Angaben» eingeschaltet sind.</p>
<div class="offbar" aria-hidden="true"><i id="kkBar"></i></div>
<p class="qmsg" role="status" aria-live="polite" id="kkMsg"></p>
<div class="qrow"><button type="button" class="btn primary" id="kkPrep">Karten vorbereiten</button><button type="button" class="btn primary" id="kkGo" hidden>Drucken oder als PDF speichern</button>${dl?`<button type="button" class="btn" id="kkSave" hidden>Als Datei speichern</button>`:""}<button type="button" class="btn" id="kkClose">Schliessen</button></div>`;
  KK={html:"",job:null};
  const sel=()=>{const on=new Set([...d.querySelectorAll("#kkL input:checked")].map(x=>x.value));return all.filter(p=>on.has(p.id))};
  const reset=()=>{KK.html="";$("kkGo").hidden=true;if($("kkSave"))$("kkSave").hidden=true;$("kkPrep").hidden=false;$("kkN").textContent=sel().length};
  d.querySelectorAll("input").forEach(x=>{if(x.id!=="kkQ")x.addEventListener("change",reset)});
  $("kkQ").oninput=e=>{const q=fold(e.target.value).trim();d.querySelectorAll("#kkL label").forEach(l=>{l.hidden=!!q&&!fold(l.textContent).includes(q)})};
  const setAll=v=>{d.querySelectorAll("#kkL label").forEach(l=>{if(!l.hidden)l.querySelector("input").checked=v});reset()};
  $("kkAll").onclick=()=>setAll(true);$("kkNone").onclick=()=>setAll(false);
  $("kkClose").onclick=()=>{if(KK.job)KK.job.stop=true;d.close()};
  $("kkPrep").onclick=async()=>{
    const list=sel(),msg=$("kkMsg"),bar=$("kkBar");if(!list.length){msg.textContent="Wähle zuerst mindestens eine Pflanze aus.";return}
    const front=d.querySelector('[name="kkFront"]:checked').value,mode=d.querySelector('[name="kkMode"]:checked').value,foto=$("kkFoto").checked;
    $("kkPrep").disabled=true;let ph=null,ki=0;
    if(foto){const job={stop:false};KK.job=job;let i=0;msg.textContent="Fotos werden ausgesucht …";
      const r=await kkPhotos(list,job,()=>{i++;bar.style.width=Math.round(i/list.length*100)+"%";msg.textContent=`Fotos werden ausgesucht … ${i} von ${list.length}`});
      KK.job=null;if(job.stop){$("kkPrep").disabled=false;return}ph=r.out;ki=r.ki}
    KK.html=kkHtml(list,front,mode,ph);$("kkPrep").disabled=false;$("kkPrep").hidden=true;$("kkGo").hidden=false;if($("kkSave"))$("kkSave").hidden=false;
    const nf=ph?[...ph.values()].reduce((s,o)=>s+Object.keys(o).length,0):0;
    msg.textContent=`Bereit: ${list.length} Karten${ph?`, ${nf} Fotos`:""}${ki?` (die KI hat ${ki}× das beste Foto gewählt)`:""}.`;$("kkGo").focus()};
  $("kkGo").onclick=()=>{const h=KK.html;if(!h)return;
    const u=URL.createObjectURL(new Blob([h],{type:"text/html"}));let w=null;try{w=window.open(u,"_blank")}catch(e){w=null}
    if(w){$("kkMsg").textContent="Die Karten sind in einem neuen Fenster offen. Dort drucken oder «Als PDF sichern» wählen.";setTimeout(()=>URL.revokeObjectURL(u),300000);return}
    URL.revokeObjectURL(u);
    const f=document.createElement("iframe");f.setAttribute("aria-hidden","true");f.tabIndex=-1;f.style.cssText="position:fixed;width:1px;height:1px;left:-9999px;border:0";f.srcdoc=h.replace("try{print()}catch(e){}","");document.body.appendChild(f);
    f.onload=()=>{setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){$("kkMsg").textContent=dl?"Drucken geht hier nicht. Speichere die Datei und öffne sie zum Drucken.":"Drucken geht hier leider nicht."}setTimeout(()=>f.remove(),60000)},600)}};
  if($("kkSave"))$("kkSave").onclick=async()=>{if(!KK.html)return;try{await dl.save({filename:"Karteikarten.html",data:new Blob([KK.html],{type:"text/html"})});$("kkMsg").textContent="Gespeichert. Öffne die Datei und drucke sie (oder als PDF)."}catch(e){$("kkMsg").textContent="Speichern ging nicht."}};
  if(!d.open)d.showModal();
}
