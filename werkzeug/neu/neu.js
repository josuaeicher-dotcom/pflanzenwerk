/* ===== Familien, Karteikarten, Fotos für unterwegs, «Stimmt etwas nicht?», Teilen per Link ===== */
const PUB=!!window.PK_API;
const famDe=f=>{const m=/\(([^()]+)\)/.exec(String(f||""));return m?m[1].replace(/,.*$/,"").trim():""};
/* ---- Familien: alle Familien der Liste mit typischen Merkmalen und den Pflanzen daraus ---- */
function famOpen(){
  const d=shBox(),M=new Map();
  for(const p of ALL){if(p.deleted||!p.fam)continue;const k=famKey(p.fam);if(!k)continue;if(!M.has(k))M.set(k,{k,de:famDe(p.fam),ps:[]});const o=M.get(k);if(!o.de)o.de=famDe(p.fam);o.ps.push(p)}
  const L=[...M.values()].sort((a,b)=>a.k.localeCompare(b.k));
  const item=o=>`<details data-f="${esc(o.k)}"><summary><span class="fl">${esc(o.k)}</span><span class="fn">${esc(o.de)}${o.de?" · ":""}${o.ps.length} ${o.ps.length===1?"Pflanze":"Pflanzen"}</span></summary>
<p class="fx">${esc(FAMI[o.k]||"Für diese Familie gibt es noch keine Beschreibung.")}</p>
<p class="fp">${o.ps.sort((a,b)=>a.la.localeCompare(b.la)).map(p=>`<i>${esc(p.la)}</i>${p.de?` (${esc(p.de)})`:""}`).join(", ")}</p>
<button type="button" class="btn small" data-fam="${esc(o.k)}">Diese Familie in der Liste zeigen</button></details>`;
  d.innerHTML=`<h2 id="shTitle">Familien</h2>
<p class="qhint">${L.length} Familien in deiner Liste. Tippe auf eine Familie für ihre typischen Merkmale.</p>
<input class="search" type="search" id="famQ" placeholder="Familie suchen, z. B. Rosaceae oder Rosen…" aria-label="Familie suchen" autocomplete="off">
<div class="famlist" id="famL">${L.map(item).join("")}</div>
<p class="qmsg" role="status" id="famMsg"></p>
<div class="qrow"><button type="button" class="btn" id="famClose">Schliessen</button></div>`;
  $("famClose").onclick=()=>d.close();
  $("famQ").oninput=e=>{const q=fold(e.target.value).trim();let n=0;d.querySelectorAll("#famL details").forEach(x=>{const o=M.get(x.dataset.f),hit=!q||fold(o.k+" "+o.de+" "+o.ps.map(p=>p.la+" "+p.de).join(" ")).includes(q);x.hidden=!hit;if(hit)n++});$("famMsg").textContent=q?n+" gefunden":""};
  $("famL").onclick=e=>{const b=e.target.closest("button[data-fam]");if(!b)return;S.fam=b.dataset.fam;const s=$("fFam");if(s)s.value=S.fam;d.close();render();
    const t=$("list");if(t)t.scrollIntoView({behavior:"smooth",block:"start"});toast("Gefiltert: "+b.dataset.fam)};
  if(!d.open)d.showModal();
}
/* ---- Karteikarten zum Drucken (oder als PDF speichern) ---- */
function kkHtml(list,front,mode){
  const card=p=>{const f=front==="de"&&p.de?`<b>${esc(p.de)}</b>`:`<b><i>${esc(p.la)}</i></b>`;
    const other=front==="de"&&p.de?`<p class="o"><i>${esc(p.la)}</i></p>`:(p.de?`<p class="o">${esc(p.de)}</p>`:"");
    const rows=rowsOf(p,k=>S.show.has(k)&&k!=="merk").filter(r=>r[0]!=="Auch bekannt als");
    const nh=S.show.has("merk")?nameHelpTxt(p):"";
    const back=`${other}<dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>${p.merk&&S.show.has("merk")?`<p class="m">Merkhilfe: ${esc(p.merk)}</p>`:""}${nh?`<p class="m">${esc(nh)}</p>`:""}`;
    return [`<div class="c f">${f}</div>`,`<div class="c b">${back}</div>`]};
  const C=list.map(card);let pages="";
  if(mode==="falten"){for(let i=0;i<C.length;i+=5)pages+=`<section class="pg falt">${C.slice(i,i+5).map(c=>`<div class="r">${c[0]}${c[1]}</div>`).join("")}</section>`}
  else{for(let i=0;i<C.length;i+=8){const g=C.slice(i,i+8);
    pages+=`<section class="pg dup">${g.map(c=>c[0]).join("")}</section>`;
    const bk=[];for(let r=0;r<4;r++){const a=g[r*2],b=g[r*2+1];bk.push(b?b[1]:'<div class="c b leer"></div>',a?a[1]:'<div class="c b leer"></div>')}
    pages+=`<section class="pg dup">${bk.join("")}</section>`}}
  return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="utf-8"><title>Karteikarten Pflanzen</title><style>
@page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font:9pt/1.3 system-ui,"Segoe UI",sans-serif;color:#111}
.pg{width:194mm;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto;break-after:auto}
.falt .r{display:grid;grid-template-columns:1fr 1fr;height:55mm}.dup{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:70mm}
.c{border:1px dashed #999;padding:4mm;overflow:hidden}.falt .f{border-right:1px dotted #555}
.f{display:flex;align-items:center;justify-content:center;text-align:center;font:14pt/1.25 Georgia,serif}.f b{font-weight:600}
.b .o{margin:0 0 2mm;font-weight:600;font-size:10pt}dl{display:grid;grid-template-columns:auto 1fr;gap:.6mm 2.5mm;margin:0}dt{font-weight:600;color:#444}dd{margin:0}
.m{margin:1.5mm 0 0;font-size:8pt;color:#333}.hinweis{font:10pt system-ui;margin:0 0 4mm}@media print{.hinweis{display:none}}
</style></head><body><p class="hinweis">${mode==="falten"?"Zum Falten: links Vorderseite, rechts Rückseite. Ausschneiden und in der Mitte falten.":"Beidseitig drucken (an der langen Seite wenden), dann ausschneiden."} ${list.length} Karten. Drucken: Menü → Drucken (oder «Als PDF sichern»).</p>${pages}
<script>addEventListener("load",()=>setTimeout(()=>{try{print()}catch(e){}},400))<\/script></body></html>`;
}
function kkOpen(){
  const list=sorted().filter(p=>!p.deleted),d=shBox();
  d.innerHTML=`<h2 id="shTitle">Karteikarten drucken</h2>
<p>Für die angezeigte Liste: <b>${list.length}</b> ${list.length===1?"Pflanze":"Pflanzen"}. Mit der Suche und den Filtern wählst du, welche Pflanzen drauf kommen.</p>
<fieldset class="kkf"><legend>Vorderseite</legend><label><input type="radio" name="kkFront" value="la" checked> Lateinischer Name</label><label><input type="radio" name="kkFront" value="de"> Deutscher Name</label></fieldset>
<fieldset class="kkf"><legend>Art</legend><label><input type="radio" name="kkMode" value="falten" checked> Zum Falten (jeder Drucker, 5 Karten pro Blatt)</label><label><input type="radio" name="kkMode" value="dup"> Beidseitig drucken (8 Karten pro Blatt)</label></fieldset>
<p class="qhint">Auf der Rückseite stehen die Angaben, die unter «Angaben» eingeschaltet sind.</p>
<div class="qrow"><button type="button" class="btn primary" id="kkGo">Drucken oder als PDF speichern</button>${dl?`<button type="button" class="btn" id="kkSave">Als Datei speichern</button>`:""}<button type="button" class="btn" id="kkClose">Schliessen</button></div>
<p class="qmsg" role="status" id="kkMsg"></p>`;
  const opt=()=>({front:d.querySelector('[name="kkFront"]:checked').value,mode:d.querySelector('[name="kkMode"]:checked').value});
  $("kkClose").onclick=()=>d.close();
  $("kkGo").onclick=()=>{if(!list.length){$("kkMsg").textContent="Die Liste ist leer.";return}const o=opt(),h=kkHtml(list,o.front,o.mode);
    const u=URL.createObjectURL(new Blob([h],{type:"text/html"}));let w=null;try{w=window.open(u,"_blank")}catch(e){w=null}
    if(w){$("kkMsg").textContent="Die Karten sind in einem neuen Fenster offen. Dort drucken oder «Als PDF sichern» wählen.";setTimeout(()=>URL.revokeObjectURL(u),120000);return}
    URL.revokeObjectURL(u);
    const f=document.createElement("iframe");f.setAttribute("aria-hidden","true");f.tabIndex=-1;f.style.cssText="position:fixed;width:1px;height:1px;left:-9999px;border:0";f.srcdoc=h.replace(/<script>[\s\S]*?<\/script>/,"");document.body.appendChild(f);
    f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print();$("kkMsg").textContent=""}catch(e){$("kkMsg").textContent=dl?"Drucken geht hier nicht. Speichere die Datei und öffne sie zum Drucken.":"Drucken geht hier leider nicht."}setTimeout(()=>f.remove(),60000)}};
  if(dl)$("kkSave").onclick=async()=>{if(!list.length)return;const o=opt();try{await dl.save({filename:"Karteikarten.html",data:new Blob([kkHtml(list,o.front,o.mode)],{type:"text/html"})});$("kkMsg").textContent="Gespeichert. Öffne die Datei und drucke sie (oder als PDF)."}catch(e){$("kkMsg").textContent="Speichern ging nicht."}};
  if(!d.open)d.showModal();
}
/* ---- Fotos für unterwegs: Internet-Fotos der angezeigten Pflanzen auf dem Gerät speichern (nur öffentliche Seite) ---- */
const OFF_C="pk-fotos",OFF_OK=PUB&&"serviceWorker" in navigator&&typeof caches!=="undefined";
let OFF=null;
async function offCount(){try{const c=await caches.open(OFF_C);return (await c.keys()).length}catch(e){return 0}}
async function offOpen(){
  const list=sorted().filter(p=>!p.deleted&&!wkOff(p.id)),d=shBox(),n=await offCount();
  d.innerHTML=`<h2 id="shTitle">Fotos für unterwegs</h2>
<p>Speichert die Internet-Fotos der angezeigten Liste (<b>${list.length}</b> Pflanzen) auf diesem Gerät. Dann siehst du sie auch ohne Empfang, z. B. im Gewächshaus.</p>
<p class="qhint">Pro Durchgang werden höchstens 40 Pflanzen neu gesucht, damit die Gratis-Prüfung der Fotos für heute reicht. Bereits gesuchte Pflanzen gehen schnell. Gespeichert sind im Moment ${n} Fotos.</p>
<div class="offbar" aria-hidden="true"><i id="offBar"></i></div>
<p class="qmsg" role="status" aria-live="polite" id="offMsg"></p>
<div class="qrow"><button type="button" class="btn primary" id="offGo">Fotos speichern</button><button type="button" class="btn" id="offDel"${n?"":" hidden"}>Gespeicherte Fotos löschen</button><button type="button" class="btn" id="offClose">Schliessen</button></div>`;
  $("offClose").onclick=()=>{if(OFF)OFF.stop=true;d.close()};
  $("offGo").onclick=()=>offRun(list);
  $("offDel").onclick=async()=>{try{await caches.delete(OFF_C)}catch(e){}$("offMsg").textContent="Gespeicherte Fotos gelöscht.";$("offDel").hidden=true};
  if(!d.open)d.showModal();
}
async function offRun(list){
  if(OFF&&!OFF.done)return;OFF={stop:false,done:false};const job=OFF,msg=$("offMsg"),bar=$("offBar"),go=$("offGo");
  go.disabled=true;let neu=0,skip=0,ok=0,bad=0,have=0,i=0;
  let c;try{c=await caches.open(OFF_C)}catch(e){msg.textContent="Auf diesem Gerät können keine Fotos gespeichert werden.";go.disabled=false;return}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  for(const p of list){
    if(job.stop)break;i++;
    const key=p.id+"|"+p.la;let o=WK[key]&&Date.now()-WK[key].t<WK_DAYS*864e5?WK[key]:null;
    if(!o){if(neu>=40){skip++;continue}if(!navigator.onLine){msg.textContent="Keine Verbindung. Versuche es mit Internet nochmals.";break}
      neu++;try{o=await wkGet(p)}catch(e){o=null}}
    if(!o)continue;
    const urls=[];for(const [k] of WK_KINDS)for(const x of wkList(p,o,k).slice(0,WK_N))if(/^https:\/\//.test(x.u||""))urls.push(x.u);
    await Promise.all(urls.map(async u=>{try{if(await c.match(u,{ignoreVary:true})){have++;return}
      const r=await fetch(u,{mode:"cors",credentials:"omit"});if(r.ok){await c.put(u,r);ok++}else bad++}catch(e){bad++;if(e&&e.name==="QuotaExceededError")job.stop=true}}));
    if(bar)bar.style.width=Math.round(i/list.length*100)+"%";
    msg.textContent=`${i} von ${list.length} Pflanzen · ${ok+have} Fotos gespeichert`;
  }
  job.done=true;go.disabled=false;if($("offDel"))$("offDel").hidden=false;
  msg.textContent=`Fertig: ${ok+have} Fotos sind auf diesem Gerät gespeichert${bad?`, ${bad} konnten nicht gespeichert werden`:""}.${skip?` ${skip} Pflanzen sind noch nicht gesucht: Tippe morgen nochmals auf «Fotos speichern».`:""}`;
}
/* ---- «Stimmt etwas nicht?»: Angabe melden, eine KI prüft sie; Meldungen kommen auf die Prüfliste ---- */
const MELD_K="pk:meld";
const meldLoad=()=>{try{const a=JSON.parse(store.get(MELD_K)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.la==="string").slice(-200):[]}catch(e){return []}};
const meldSave=a=>{store.set(MELD_K,JSON.stringify(a.slice(-200)));meldSync()};
function meldSync(){let b=$("meldBtn");const n=meldLoad().length;
  if(!b){b=document.createElement("button");b.type="button";b.id="meldBtn";b.className="btn small";b.onclick=meldListOpen;$("tools").appendChild(b)}
  b.hidden=!n;b.textContent="Prüfliste ("+n+")"}
function chkVal(f,v){
  if(v==null||v===""||(Array.isArray(v)&&!v.length))return f==="bluete"?"keine Zierblüte":f==="farben"?"keine":"(leer)";
  if(f==="farben")return v.map(c=>COL[c]?COL[c][1]:c).join(", ");
  if(f==="bluete")return monthText({bluete:v});
  if(f==="st")return [...v].map(c=>ST[c]||c).join(", ");
  if(Array.isArray(v))return v.join(", ");return String(v)}
async function chkFetch(p,f,hint){
  if(SAMPLE){const facts=await aiFacts(p.la).catch(()=>null);return chkNorm(await SAMPLE.json(CHK_PROMPT(p,f,hint,facts),{modelTier:"default"}),f,p,facts)}
  const r=await fetch("/api/pruefen",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({la:p.la,feld:f,hinweis:hint,steck:chkSteck(p)})});
  if(!r.ok)throw new Error(r.status===429?"Heute wurde die KI schon zu oft gefragt. Morgen geht es wieder.":"Der Dienst antwortet gerade nicht.");
  return chkNorm(await r.json(),f,p,null)}
function meldOpen(id){
  const p=plantOf(id);if(!p)return;const d=shBox(),ai=!!(SAMPLE||PUB);
  d.innerHTML=`<h2 id="shTitle">Stimmt etwas nicht?</h2>
<p><i>${esc(p.la)}</i>${p.de?` – ${esc(p.de)}`:""}</p>
<label class="ml">Welche Angabe?<select id="mlF">${Object.keys(CHK_F).map(k=>`<option value="${k}">${esc(CHK_F[k])}: ${esc(chkVal(k,p[k]).slice(0,60))}</option>`).join("")}</select></label>
<label class="ml">Was ist falsch? (freiwillig)<textarea id="mlH" rows="2" maxlength="300" placeholder="z. B. «Blüht doch schon im März»"></textarea></label>
<div class="qrow">${ai?`<button type="button" class="btn primary" id="mlAi">Mit KI prüfen</button>`:""}<button type="button" class="btn" id="mlAdd">Auf die Prüfliste</button><button type="button" class="btn" id="mlClose">Schliessen</button></div>
<div id="mlRes" role="status" aria-live="polite"></div>`;
  $("mlClose").onclick=()=>d.close();
  let last=null;
  const add=()=>{const f=$("mlF").value,a=meldLoad();a.push({id:p.id,la:p.la,f,w:chkVal(f,p[f]),h:$("mlH").value.trim().slice(0,300),u:last&&last.urteil||"",v:last&&last.has?chkVal(f,last.vorschlag):"",g:last&&last.grund||"",t:Date.now()});meldSave(a);toast("Auf die Prüfliste gesetzt")};
  $("mlAdd").onclick=()=>{add();d.close()};
  if(ai)$("mlAi").onclick=async()=>{
    const f=$("mlF").value,h=$("mlH").value.trim().slice(0,300),res=$("mlRes"),b=$("mlAi");
    b.disabled=true;res.className="mld-res";res.textContent="Die KI prüft «"+CHK_F[f]+"» …";
    try{const o=await chkFetch(p,f,h);last=o;
      if(!o){res.textContent="Die KI hat keine brauchbare Antwort gegeben. Setze die Angabe auf die Prüfliste.";return}
      const T={stimmt:"Die KI hält die Angabe für richtig.",falsch:"Die KI meint: Das stimmt nicht.",unsicher:"Die KI ist sich nicht sicher."};
      res.innerHTML=`<p><b>${T[o.urteil]}</b></p>${o.has?`<p>Vorschlag: <b>${esc(chkVal(f,o.vorschlag))}</b></p>`:""}${o.grund?`<p>${esc(o.grund)}</p>`:""}<p class="qhint">Eine KI kann sich irren. Prüfe es bei Zweifel nach, z. B. bei Info Flora.</p>${o.has&&S.edit?`<div class="qrow"><button type="button" class="btn primary" id="mlUse">Vorschlag ins Formular übernehmen</button></div>`:""}`;
      const u=$("mlUse");if(u)u.onclick=()=>{d.close();chkApply(p.id,f,o.vorschlag)};
    }catch(e){res.textContent=String(e&&e.message||"Das hat nicht geklappt.")+" Du kannst die Angabe auf die Prüfliste setzen."}
    finally{b.disabled=false}};
  if(!d.open)d.showModal();$("mlF").focus();
}
/* Vorschlag ins Bearbeiten-Formular setzen; gespeichert wird erst mit «Speichern» (mit Rückgängig) */
function chkApply(id,f,v){
  openForm(id);
  const txt={la:"f_la",de:"f_de",fam:"f_fam",hoehe:"f_hoehe",laub:"f_laub",boden:"f_boden",verw:"f_verw",bes:"f_bes"};
  if(txt[f])$(txt[f]).value=v||"";
  else if(f==="syn")$("f_syn").value=(v||[]).join(", ");
  else if(f==="typ"){$("f_typ").value=v;refreshTyp2()}
  else if(f==="bluete"){$("f_von").value=v?v[0]:"";$("f_bis").value=v?v[1]:""}
  else if(f==="farben"){FC.clear();(v||[]).forEach(c=>FC.add(c));syncChips($("f_farben"),FC)}
  else if(f==="st"){FS.clear();[...String(v||"")].forEach(c=>FS.add(c));syncChips($("f_st"),FS)}
  fm("Vorschlag der KI eingesetzt: «"+CHK_F[f]+"». Prüfen und dann «Speichern».");
}
function meldListOpen(){
  const d=shBox(),a=meldLoad().map((x,i)=>({...x,i})).reverse();
  const T={stimmt:"KI: stimmt",falsch:"KI: stimmt nicht",unsicher:"KI: unsicher"};
  d.innerHTML=`<h2 id="shTitle">Prüfliste</h2>
<p class="qhint">Gemeldete Angaben. Prüfe sie, korrigiere sie mit «Bearbeiten» und hake sie dann ab. «Alles kopieren» gibt dir einen Text, den du z. B. Claude schicken kannst.</p>
<ul class="mld-list" id="mlL">${a.map(x=>`<li><b><i>${esc(x.la)}</i></b> · ${esc(CHK_F[x.f]||x.f)}: ${esc(x.w)}${x.h?`<br>Hinweis: ${esc(x.h)}`:""}${x.u?`<br>${esc(T[x.u]||x.u)}${x.v?` – Vorschlag: ${esc(x.v)}`:""}${x.g?` (${esc(x.g)})`:""}`:""}<div class="qrow"><button type="button" class="btn small" data-ml="${x.i}">Erledigt</button></div></li>`).join("")||"<li>Die Prüfliste ist leer.</li>"}</ul>
<div class="qrow"><button type="button" class="btn" id="mlCopy">Alles kopieren</button><button type="button" class="btn" id="mlClose2">Schliessen</button></div><p class="qmsg" role="status" id="mlMsg"></p>`;
  $("mlClose2").onclick=()=>d.close();
  $("mlL").onclick=e=>{const b=e.target.closest("button[data-ml]");if(!b)return;const all=meldLoad();all.splice(+b.dataset.ml,1);meldSave(all);meldListOpen()};
  $("mlCopy").onclick=async()=>{const t=meldLoad().map(x=>`${x.la} – ${CHK_F[x.f]||x.f}: ${x.w}${x.h?` | Hinweis: ${x.h}`:""}${x.u?` | ${T[x.u]||x.u}${x.v?`, Vorschlag: ${x.v}`:""}`:""}`).join("\n");
    try{await navigator.clipboard.writeText(t);$("mlMsg").textContent="Kopiert."}catch(e){$("mlMsg").textContent="Kopieren ging nicht."}};
  if(!d.open)d.showModal();
}
/* ---- Teilen per Link: ein Link «…#teilen=PK1.…» öffnet die Seite und zeigt gleich «Übernehmen» ---- */
async function shHash(){
  const m=/^#teilen=(PK1\.[zj][A-Za-z0-9_-]+)/.exec(location.hash||"");if(!m)return;
  try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
  await importOpen();const ta=$("shIn"),pv=$("shPrev");if(!ta||!pv)return;
  ta.value=m[1];$("shCheck").click();
  const note=document.createElement("p");note.className="qhint";
  note.innerHTML='Hast du eine eigene Pflanzen-Seite? Dann kopiere den Code und füge ihn dort unter «Meine Listen» → «Übernehmen» ein. <button type="button" class="btn small" id="shCopyCode">Code kopieren</button>';
  pv.before(note);
  $("shCopyCode").onclick=async()=>{try{await navigator.clipboard.writeText(m[1]);toast("Code kopiert")}catch(e){ta.select();toast("Markiere den Code im Feld und kopiere ihn.")}};
}
/* ---- Knöpfe ---- */
(()=>{
  const fb=$("famBtn");if(fb)fb.onclick=famOpen;
  const t=$("tools");
  const k=document.createElement("button");k.type="button";k.id="kkBtn";k.className="btn small";k.textContent="Karteikarten drucken";k.onclick=kkOpen;t.appendChild(k);
  if(OFF_OK){const o=document.createElement("button");o.type="button";o.id="offBtn";o.className="btn small";o.textContent="Fotos für unterwegs";o.onclick=offOpen;t.appendChild(o)}
  meldSync();
  setTimeout(()=>{shHash().catch(()=>{})},300);
  addEventListener("hashchange",()=>{shHash().catch(()=>{})});
})();
