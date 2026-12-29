/* ---- Abgleich zwischen Geräten und Versionen (ältere Stände)
   pkMerge führt drei Stände zusammen wie Git: L = dieses Gerät, B = Grundstand (zuletzt gemeinsam), R = Konto.
   Was nur eine Seite geändert hat, wird übernommen. Haben beide dieselbe Angabe geändert, gewinnt die neuere Änderung.
   JSON-Inhalte werden bis in die einzelnen Angaben zusammengeführt (z. B. Lernstand pro Pflanze, Listen nach id).
   Ältere Stände: auf dem Gerät (IndexedDB «pksync») und im Konto (nutzer/{uid}/daten/v-<Zeit>). ---- */
const PK_ZEIT="pk:zeiten";               /* nur auf dem Gerät: wann jeder Eintrag hier zuletzt geändert wurde */
function pkJson(s){if(typeof s!=="string")return undefined;const c=s.trim()[0];if(c!=="{"&&c!=="[")return undefined;try{return JSON.parse(s)}catch(e){return undefined}}
const pkIstObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const pkGleich=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
function pkMergeWert(l,b,r,lokalNeuer,tiefe,ohneB){
  if(pkGleich(l,r))return l;
  if(pkGleich(l,b))return r;
  if(pkGleich(r,b))return l;
  if(tiefe<6&&pkIstObj(l)&&pkIstObj(r)&&(b===undefined||pkIstObj(b))){
    const bb=b||{},o={},keys=new Set([...Object.keys(l),...Object.keys(r),...Object.keys(bb)]);
    for(const k of keys){const v=pkMergeWert(l[k],bb[k],r[k],lokalNeuer,tiefe+1,ohneB);if(v!==undefined)o[k]=v}
    return o;
  }
  if(tiefe<6&&Array.isArray(l)&&Array.isArray(r)&&(b===undefined||Array.isArray(b))){
    const bb=b||[],prim=x=>x===null||typeof x!=="object";
    if([...l,...r,...bb].every(prim)){
      if(ohneB)return r;   /* erster Abgleich ohne Grundstand: nicht vereinigen (sonst kommt Gelöschtes zurück), das Konto gilt */
      const weg=new Set([...bb.filter(x=>!l.includes(x)),...bb.filter(x=>!r.includes(x))]),out=[];
      for(const x of [...l,...r])if(!weg.has(x)&&!out.includes(x))out.push(x);
      return out;
    }
    const mitId=a=>a.every(x=>pkIstObj(x)&&typeof x.id==="string");
    if(mitId(l)&&mitId(r)&&mitId(bb)){
      const m=a=>new Map(a.map(x=>[x.id,x])),L=m(l),R=m(r),Bm=m(bb),ids=[];
      for(const x of [...l,...r])if(!ids.includes(x.id))ids.push(x.id);
      return ids.map(id=>pkMergeWert(L.get(id),Bm.get(id),R.get(id),lokalNeuer,tiefe+1,ohneB)).filter(x=>x!==undefined);
    }
  }
  return lokalNeuer?l:r;
}
/* Was die Seite jeden Tag von selbst anlegt (Pflanze des Tages, Rätsel): hier zählt nicht die neuere Zeit, sondern wo schon geantwortet wurde.
   Sonst löschte das erste Öffnen am Laptop, was man am Handy schon gelöst hatte. */
const PK_TAG={
  "pk:pdt":(l,r)=>{if(l.d!==r.d)return String(l.d)>String(r.d)?l:r;if(!l.res!==!r.res)return l.res?l:r;const x=(+l.t0||0)<=(+r.t0||0)?l:r;return Object.assign({},x,{hid:!!(l.hid||r.hid)})},
  "pk:raetsel":(l,r)=>{const z=x=>(String(x.t||"").split(":")[1]||"").split(",").filter(Boolean).length,o=l.d!==r.d?(String(l.d)>String(r.d)?l:r):z(l)>=z(r)?l:r,n=x=>x.st&&+x.st.n||0;
    return Object.assign({},o,{alt:[...new Set([...(r.alt||[]),...(l.alt||[])])].slice(-40),st:n(l)>=n(r)?l.st:r.st})},
  /* Paare finden: überall gilt die schnellste Zeit; die gewählte Liste bleibt die von diesem Gerät */
  "pk:paare":(l,r)=>{const k=x=>{const a=+l[x]||0,b=+r[x]||0;return a&&b?Math.min(a,b):a||b};return Object.assign({},r,l,{d:k("d"),w:k("w"),n:Math.max(+l.n||0,+r.n||0)})}
};
/* L, B, R: {Schlüssel: Text}; lt, rt: {Schlüssel: Zeit}. Ergebnis: data, kt (Zeiten), lokalNeu (Schlüssel, die dieses Gerät neu bekommt), kontoNeu */
function pkMerge(L,B,R,lt,rt){
  L=L||{};R=R||{};lt=lt||{};rt=rt||{};const ohneB=!B;B=B||{};
  const data={},kt={},lokalNeu=[];let kontoNeu=false;
  for(const k of new Set([...Object.keys(L),...Object.keys(R),...Object.keys(B)])){
    const l=L[k],r=R[k],b=ohneB?undefined:B[k],tl=+lt[k]||0,tr=+rt[k]||0;
    let v;
    if(l===r)v=l;
    else if(!ohneB&&l===b)v=r;
    else if(!ohneB&&r===b)v=l;
    else if(PK_TAG[k]&&pkIstObj(pkJson(l))&&pkIstObj(pkJson(r)))v=JSON.stringify(PK_TAG[k](pkJson(l),pkJson(r)));
    else{
      const jl=pkJson(l),jr=pkJson(r),jb=ohneB?undefined:pkJson(b);
      /* ohne Grundstand (erstes Anmelden auf diesem Gerät, auch nach dem Abmelden): bei Widersprüchen gilt das Konto.
         Sonst würden Werte, die die Seite beim Laden von selbst schreibt (Aussehen, Pflanze des Tages, Pflanzenwerk-Vorgabe), das Konto überschreiben.
         Was nur auf dem Gerät ist (z. B. eine Liste, die vor dem Anmelden gemacht wurde), kommt trotzdem dazu. */
      if(jl!==undefined&&jr!==undefined&&(b===undefined||ohneB||jb!==undefined)){const m=pkMergeWert(jl,jb,jr,ohneB?false:tl>=tr,0,ohneB);v=m===undefined?undefined:JSON.stringify(m)}
      else if(l===undefined||r===undefined)v=ohneB?(l===undefined?r:l):(tl>=tr?l:r);
      else v=ohneB?r:(tl>=tr?l:r);
    }
    if(v!==undefined){data[k]=v;kt[k]=v===l&&v!==r?tl||tr:v===r&&v!==l?tr||tl:Math.max(tl,tr)}
    if(v!==l)lokalNeu.push(k);
    if(v!==r)kontoNeu=true;
  }
  return {data,kt,lokalNeu,kontoNeu};
}
/* Zeiten der Einträge auf diesem Gerät */
function pkZeiten(){try{const o=JSON.parse(localStorage.getItem(PK_ZEIT)||"{}");return pkIstObj(o)?o:{}}catch(e){return {}}}
function pkZeitSetzen(k,t){try{const o=pkZeiten();o[k]=t||Date.now();localStorage.setItem(PK_ZEIT,JSON.stringify(o))}catch(e){}}
/* Gerätespeicher für Grundstand, ältere Stände und Lerndoku-Versionen */
function pkIdb(){return new Promise((res,rej)=>{let q;try{q=indexedDB.open("pksync",1)}catch(e){rej(e);return}
  q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore("basis",{keyPath:"uid"});d.createObjectStore("staende",{keyPath:"t"});const s=d.createObjectStore("doku",{keyPath:"k"});s.createIndex("id","id")};
  q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function pkIdbRun(store,mode,fn){const db=await pkIdb();return new Promise((res,rej)=>{const tx=db.transaction(store,mode),q=fn(tx.objectStore(store));tx.oncomplete=()=>{res(q&&q.result);db.close()};tx.onerror=tx.onabort=()=>{rej(tx.error);db.close()}})}
const pkBasisHol=uid=>pkIdbRun("basis","readonly",s=>s.get(uid)).then(x=>x&&pkIstObj(x.data)?x.data:null).catch(()=>null);
const pkBasisSetz=(uid,data)=>pkIdbRun("basis","readwrite",s=>s.put({uid,data})).catch(()=>{});
const PK_STAENDE=30,PK_DOKU=15;
/* Stand dieses Geräts als älteren Stand ablegen (grund: auto, sync, wieder, import) */
async function pkStandMerken(grund,data){
  try{
    if(!data){data={};syncKeysAlle().forEach(k=>{const v=localStorage.getItem(k);if(v!=null)data[k]=v})}
    if(!Object.keys(data).length)return null;
    const alle=await pkIdbRun("staende","readonly",s=>s.getAll())||[];
    const letzter=alle.sort((a,b)=>b.t-a.t)[0];
    if(letzter&&JSON.stringify(letzter.data)===JSON.stringify(data))return letzter.t;   /* nichts verändert */
    const t=Date.now();await pkIdbRun("staende","readwrite",s=>s.put({t,grund,data}));
    for(const x of alle.slice(PK_STAENDE-1))await pkIdbRun("staende","readwrite",s=>s.delete(x.t)).catch(()=>{});
    return t;
  }catch(e){return null}
}
const pkStaendeGeraet=()=>pkIdbRun("staende","readonly",s=>s.getAll()).then(a=>(a||[]).sort((x,y)=>y.t-x.t)).catch(()=>[]);
function syncKeysAlle(){const NO=new Set(["pk:lastbackup","pk:uid","pk:syncT","pk:undo",PK_ZEIT]);const a=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith("pk:")&&!NO.has(k))a.push(k)}return a}
/* Lerndoku-Versionen auf dem Gerät */
async function pkDokuMerken(o){
  try{
    if(!o||!o.id||typeof o.html!=="string")return;
    const alle=(await pkIdbRun("doku","readonly",s=>s.index("id").getAll(o.id))||[]).sort((a,b)=>b.t-a.t);
    if(alle[0]&&alle[0].html===o.html)return;
    await pkIdbRun("doku","readwrite",s=>s.put({k:o.id+"@"+o.t,id:o.id,t:+o.t||Date.now(),name:String(o.name||""),html:o.html,text:String(o.text||"").slice(0,400)}));
    for(const x of alle.slice(PK_DOKU-1))await pkIdbRun("doku","readwrite",s=>s.delete(x.k)).catch(()=>{});
  }catch(e){}
}
const pkDokuVersionen=id=>pkIdbRun("doku","readonly",s=>s.index("id").getAll(id)).then(a=>(a||[]).sort((x,y)=>y.t-x.t)).catch(()=>[]);
const pkDokuWeg=id=>pkDokuVersionen(id).then(a=>Promise.all(a.map(x=>pkIdbRun("doku","readwrite",s=>s.delete(x.k)).catch(()=>{})))).catch(()=>{});
/* Alles auf diesem Gerät durch einen Stand ersetzen (Sicherung laden, älteren Stand wiederherstellen).
   Vorher wird der jetzige Stand aufgehoben; die neuen Einträge gelten als neueste Änderung, damit der Abgleich sie nicht zurückdreht. */
async function pkAllesErsetzen(data,grund){
  await pkStandMerken(grund||"vorWieder");
  const alt=syncKeysAlle(),neu=Object.keys(data).filter(k=>k.startsWith("pk:")&&typeof data[k]==="string"&&!["pk:uid","pk:syncT","pk:zeiten","pk:undo"].includes(k));
  const t=Date.now(),z=pkZeiten();
  alt.forEach(k=>{localStorage.removeItem(k);z[k]=t});
  neu.forEach(k=>{localStorage.setItem(k,data[k]);z[k]=t});
  localStorage.setItem(PK_ZEIT,JSON.stringify(z));
  if(typeof fbUser!=="undefined"&&fbUser&&typeof abgleich==="function"){syncDirty=true;try{await abgleich("up")}catch(e){}}
  location.reload();
}
/* einmal beim Laden: höchstens alle 6 Stunden den Stand dieses Geräts aufheben */
setTimeout(()=>{pkStaendeGeraet().then(a=>{if(!a[0]||Date.now()-a[0].t>6*3600e3)pkStandMerken("auto")})},4000);
