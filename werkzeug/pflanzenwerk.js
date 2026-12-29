/* ---- Pflanzenwerk: Lerndokus (Handlungskompetenzen) lesen und jeder Lerndoku die Pflanzen zuordnen, mit denen man gearbeitet hat.
   Lerndokus von der Seite: window.PW_LISTE (liste.json, beim Bauen aus Word umgewandelt). Eigene Lerndokus: Word-Datei hochladen,
   wird im Browser umgewandelt und bereinigt, gespeichert auf dem Gerät (IndexedDB) und im Konto (pwdocs/…).
   Zuordnung im Schlüssel pk:pw = {p:{docId:[Pflanzen-id]}, d:{docId:{name,herkunft,own,t,od}}} (wird wie alles «pk:» mit dem Konto abgeglichen).
   Vorschläge (Text-Treffer oder zwei KIs) werden nur angezeigt: hinzugefügt wird erst, wenn man es bestätigt. ---- */
const PW_FARBEN=[["std","Normal",""],["rot","Rot","#c62828"],["orange","Orange","#e06c00"],["gruen","Grün","#2e7d32"],["blau","Blau","#1565c0"],["violett","Violett","#7b3fb5"],["grau","Grau","#757575"]];
const PW_GR={s:["2",18],l:["5",28],xl:["6",34]};
const PW_KEY="pk:pw",PW_MAX=20*1024*1024,PW_TEIL=700000,PW_HTML_MAX=10e6;
let PWL=null,PWLp=null,PWC=null;
function pwLoad(){try{const o=JSON.parse(store.get(PW_KEY)||"{}")||{};const ob=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{};return {p:ob(o.p),d:ob(o.d),v:ob(o.v)}}catch(e){return {p:{},d:{},v:{}}}}
/* Einmalige Ergänzungen: Pflanzen, die Josua einer Lerndoku zuordnen wollte (z. B. aus einer Lieferung). Jede wird pro Konto nur einmal
   eingetragen (Marke in pk:pw.v, geht mit dem Konto mit); wer danach eine Pflanze wieder entfernt, bekommt sie nicht zurück. */
const PW_VORGABE=[{k:"wyss-2026-12",doc:"vegetative-vermehrung",ids:["fuchsia-hybriden","fuchsia-fulgens","scaevola-aemula","glechoma-hederacea","asteriscus-maritimus","lysimachia-nummularia","thunbergia-alata","lantana-camara","osteospermum-ecklonis","gaura-lindheimeri"]}];
function pwVorgabe(){try{if(typeof KONTO_DOK==="undefined"||KONTO_DOK!=="josua"||window.PK_ANSICHT)return;/* nur Josuas Seite */const o=pwLoad();let neu=false;
  for(const g of PW_VORGABE){if(o.v[g.k])continue;const da=new Set(Array.isArray(o.p[g.doc])?o.p[g.doc]:[]);
    g.ids.filter(id=>ALL.some(p=>p.id===id&&!p.deleted)).forEach(id=>da.add(id));o.p[g.doc]=[...da];o.v[g.k]=1;neu=true}
  if(neu)pwSave(o)}catch(e){}}
function pwSave(o){store.set(PW_KEY,JSON.stringify(o))}
const pwAnz=n=>n+(n===1?" Pflanze":" Pflanzen");
const pwPflanzen=(o,id)=>(Array.isArray(o.p[id])?o.p[id]:[]).map(x=>ALL.find(p=>p.id===x)).filter(p=>p&&!p.deleted);
/* gibt es Lerndokus zum Durchsuchen? (eigene, oder die der Seite) */
const pwHatDokus=()=>!!window.PW_LISTE||Object.values(pwLoad().d).some(d=>d&&d.own);
/* Kopie auf dem Gerät: Was man einmal geöffnet hat, kann man auch ohne Internet lesen (mit Bildern). Nur solange jemand angemeldet ist, beim Abmelden sind die Kopien weg. */
const pwKopieDarf=()=>{try{return !!localStorage.getItem("pk:uid")&&!window.PK_ANSICHT}catch(e){return false}};
const pwKopieHol=async k=>pwKopieDarf()?String((await pwIdbGet("kopie:"+k)||{}).html||""):"";
const pwKopieAb=(k,html,marke)=>pwKopieDarf()?pwIdbPut({id:"kopie:"+k,html,marke:marke||"",t:Date.now()}).catch(()=>{}):Promise.resolve();
async function pwKopienWeg(){try{const L=await pwIdbRun("readonly",x=>x.getAllKeys());for(const k of L||[])if(String(k).startsWith("kopie:"))await pwIdbDel(k)}catch(e){}}
/* Lerndoku mit Bildern ablegen, einmal pro Fassung */
async function pwKopieMitBild(id,html){
  if(!pwKopieDarf()||navigator.connection&&navigator.connection.saveData)return;const marke=html.length+":"+pwFrN(html.slice(-400)).length,alt=await pwIdbGet("kopie:"+id);if(alt&&alt.marke===marke)return;
  const D=new DOMParser().parseFromString("<body>"+html+"</body>","text/html").body;
  for(const im of D.querySelectorAll("img")){const u=im.getAttribute("src")||"";if(!u.startsWith("/pflanzenwerk/"))continue;
    try{const b=await fetch(u).then(x=>{if(!x.ok)throw 0;return x.blob()});im.setAttribute("src",await new Promise((ja,nein)=>{const f=new FileReader();f.onload=()=>ja(f.result);f.onerror=nein;f.readAsDataURL(b)}))}catch(e){return}}
  await pwKopieAb(id,D.innerHTML,marke);
}
/* Lerndokus der Seite laden (einmal) */
function pwListe(){
  if(PWL)return Promise.resolve(PWL);
  if(!window.PW_LISTE){PWL=[];return Promise.resolve(PWL)}
  /* ohne Zugang (noch nicht angemeldet, Cookie kommt gleich) nicht leer merken: beim nächsten Öffnen nochmals versuchen */
  const bau=a=>Array.isArray(a)?a.filter(x=>x&&/^[a-z0-9-]+$/.test(x.slug||"")).map(x=>({id:x.slug,name:String(x.name||x.slug),herkunft:String(x.herkunft||"Lerndoku"),bild:x.titelbild||"",kapitel:x.kapitel||[],text:String(x.text||""),pdf:x.pdf||"",docx:x.docx||"",built:true})):[];
  if(!PWLp)PWLp=fetch(window.PW_LISTE).then(r=>r.ok?r.json():null).then(a=>{if(a===null){PWLp=null;return []}PWL=bau(a);pwKopieAb("liste",JSON.stringify(a));return PWL})
    .catch(async()=>{PWLp=null;try{return bau(JSON.parse(await pwKopieHol("liste")||"[]"))}catch(e){return []}});   /* ohne Internet: die Liste vom letzten Mal */
  return PWLp;
}
/* alle Lerndokus: die der Seite (mit eigenen Angaben) und die eigenen */
async function pwDocs(){
  /* gespeicherte Angaben nie blind übernehmen (könnten aus einer Sicherungsdatei kommen): OneDrive-Link neu prüfen, nur saubere ids */
  const L=await pwListe(),o=pwLoad(),od=d=>d&&d.od?pwOdLink(d.od):"",weg=d=>!!(d&&d.weg),wahl=d=>d&&d.bild&&/^[a-z0-9-]+$/.test(d.bild.s||"")&&/^[a-z]+$/.test(d.bild.g||"")?{s:d.bild.s,g:d.bild.g}:null,
    out=L.map(x=>({...x,...(o.d[x.id]?{t:+o.d[x.id].t||0,od:od(o.d[x.id]),name:String(o.d[x.id].name||x.name).slice(0,80),wahl:wahl(o.d[x.id]),foto:+o.d[x.id].foto||0,weg:weg(o.d[x.id])}:{})}));
  for(const [id,d] of Object.entries(o.d))if(d&&d.own&&/^e[a-z0-9]{4,30}$/.test(id)&&!out.some(x=>x.id===id))out.push({id,name:String(d.name||"Lerndoku").slice(0,80),herkunft:String(d.herkunft||"Lerndoku").slice(0,40),own:true,t:+d.t||0,od:od(d),bild:"/pflanzenwerk/eigene.svg",wahl:wahl(d),foto:+d.foto||0});
  return out;
}
/* ---- Titelbilder: gleiche Zeichnungen wie beim Bauen (pflanzenwerk/titel_szenen.json), die Seite setzt nur den Rahmen darum ---- */
let PWT=null,PWTp=null;
function pwSzenen(){if(PWT)return Promise.resolve(PWT);if(!PWTp)PWTp=fetch("/pflanzenwerk/titel_szenen.json").then(r=>r.ok?r.json():null).then(j=>{PWT=j&&j.szenen?j:null;if(!PWT)PWTp=null;return PWT}).catch(()=>{PWTp=null;return null});return PWTp}
function pwTitelSvg(k,g,titel){
  const z=PWT&&PWT.szenen[k],f=PWT&&PWT.gruende[g];if(!z||!f)return "";
  const S='stroke="#24382c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="${esc(titel||z.name)}"><defs><filter id="k" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><rect width="800" height="500" fill="${f[0]}"/><circle cx="640" cy="120" r="70" fill="#fbfaf4" opacity=".55"/><rect y="392" width="800" height="108" fill="${f[1]}"/><line x1="0" y1="392" x2="800" y2="392" ${S}/>${z.motiv}</svg>`;
}
const pwSvgUrl=svg=>svg?"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg):"";
/* eigenes Titelbild: verkleinert als JPEG im Gerätespeicher und im Konto (nicht im Sync-Speicher, der ist zu klein) */
const PW_FOTO_RE=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/,PWF=new Map();
async function pwFotoHol(id,t){
  const k="titel-"+id,c=PWF.get(k);if(c&&c.t===t)return c.u;
  let r=await pwIdbGet(k);
  if(!r||+r.t!==t){try{const f=await pwFsGet(k);if(f&&PW_FOTO_RE.test(f.html)){r={id:k,html:f.html,t:f.t};pwIdbPut(r).catch(()=>{})}}catch(e){}}
  const u=r&&PW_FOTO_RE.test(r.html||"")?r.html:"";PWF.set(k,{t,u});return u;
}
async function pwFotosEinsetzen(root){
  for(const im of (root||document).querySelectorAll("img[data-pw-foto]")){const u=await pwFotoHol(im.dataset.pwFoto,+im.dataset.pwFotoT||0);if(u&&im.isConnected)im.src=u}
}
function pwFotoKlein(file){
  return new Promise((res,rej)=>{
    if(!file||!/^image\//.test(file.type||"")){rej(new Error("Bitte ein Bild wählen (JPG, PNG oder HEIC als Foto)."));return}
    if(file.size>25e6){rej(new Error("Das Bild ist zu gross (höchstens 25 MB)."));return}
    const u=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);const W=960,H=600,sc=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*sc,h=im.naturalHeight*sc;
      const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,W,H);g.drawImage(im,(W-w)/2,(H-h)/2,w,h);
      res(c.toDataURL("image/jpeg",.8))};
    im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("Dieses Bild kann der Browser nicht öffnen. Versuch ein JPG oder PNG."))};
    im.src=u;
  });
}
const pwFotoAttr=x=>x.foto?` data-pw-foto="${esc(x.id)}" data-pw-foto-t="${+x.foto}"`:"";
const pwBildVon=x=>x.wahl&&PWT?pwSvgUrl(pwTitelSvg(x.wahl.s,x.wahl.g,x.name))||x.bild:x.bild;
/* Motive, die zum Titel und Text passen (ohne KI: Stichworte zählen, der Titel zählt dreifach) */
function pwMotivTreffer(name,text){
  if(!PWT)return [];const N=" "+fold(name)+" ",T=" "+fold(String(text||"").slice(0,4000))+" ";
  const allg=new Set(["pflanze","pflanzen","topf","topfe","kultur","pflege","garten","lerndoku","allgemein","blute","bluten","boden"]);
  const r=Object.entries(PWT.szenen).filter(([k])=>k!=="eigene").map(([k,z])=>{let p=0;for(const w of new Set(fold(z.worte+" "+z.name).split(/[^a-z0-9]+/)))if(w.length>=4&&!allg.has(w)){if(N.includes(w))p+=4;const n=T.split(" "+w).length-1;p+=Math.min(n,3)}return [k,p]}).sort((a,b)=>b[1]-a[1]);
  return r.filter(x=>x[1]>=3).map(x=>x[0]);
}
/* ---- Speicher für hochgeladene Lerndokus: Gerät (IndexedDB) ---- */
function pwIdb(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open("pw",1)}catch(e){rej(e);return}r.onupgradeneeded=()=>r.result.createObjectStore("docs",{keyPath:"id"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function pwIdbRun(mode,fn){const db=await pwIdb();return new Promise((res,rej)=>{const tx=db.transaction("docs",mode),q=fn(tx.objectStore("docs"));tx.oncomplete=()=>{res(q&&q.result);db.close()};tx.onerror=tx.onabort=()=>{rej(tx.error);db.close()}})}
const pwIdbGet=id=>pwIdbRun("readonly",s=>s.get(id)).catch(()=>null);
const pwIdbPut=o=>pwIdbRun("readwrite",s=>s.put(o));
const pwIdbDel=id=>pwIdbRun("readwrite",s=>s.delete(id)).catch(()=>{});
/* ---- und im Konto: in Teilen, so kommt auch eine grosse Lerndoku mit schlechtem Netz durch ---- */
const pwFs=()=>typeof fbUser!=="undefined"&&fbUser&&typeof FB!=="undefined"&&FB&&FB.db?fbUser.uid:"";
const pwFsDoc=(uid,id,i)=>i==null?FB.doc(FB.db,"nutzer",uid,"pwdocs",id):FB.doc(FB.db,"nutzer",uid,"pwdocs",id,"teile",String(i));
async function pwFsPut(id,o){
  const uid=pwFs();if(!uid)return false;
  const teile=[];for(let i=0;i<o.html.length;i+=PW_TEIL)teile.push(o.html.slice(i,i+PW_TEIL));
  if(teile.length>15)throw new Error("gross");
  let alt=0;try{const m=await FB.getDoc(pwFsDoc(uid,id));if(m.exists())alt=+(m.data()||{}).n||0}catch(e){}
  for(let i=0;i<teile.length;i++)await FB.setDoc(pwFsDoc(uid,id,i),{h:teile[i]});
  await FB.setDoc(pwFsDoc(uid,id),{n:teile.length,t:o.t,name:o.name,text:o.text.slice(0,8000)});
  for(let i=teile.length;i<Math.min(alt,40);i++)await FB.deleteDoc(pwFsDoc(uid,id,i)).catch(()=>{});
  return true;
}
async function pwFsGet(id){
  const uid=pwFs();if(!uid)return null;
  const m=await FB.getDoc(pwFsDoc(uid,id));if(!m.exists())return null;
  const d=m.data()||{},n=Math.min(+d.n||0,40);let h="";
  for(let i=0;i<n;i++){const s=await FB.getDoc(pwFsDoc(uid,id,i));if(!s.exists())return null;h+=String((s.data()||{}).h||"")}
  return {id,html:h,text:String(d.text||""),name:String(d.name||""),t:+d.t||0};
}
async function pwFsDel(id){
  const uid=pwFs();if(!uid)return;
  try{const m=await FB.getDoc(pwFsDoc(uid,id));const n=m.exists()?Math.min(+(m.data()||{}).n||0,40):0;for(let i=0;i<n;i++)await FB.deleteDoc(pwFsDoc(uid,id,i)).catch(()=>{});await FB.deleteDoc(pwFsDoc(uid,id))}catch(e){}
}
/* ---- Bereinigen: nur einfache Text-Bausteine, Bilder und normale Links bleiben (kein Skript, kein javascript:, keine fremden Bilder) ---- */
const PW_TAGS=new Set(["P","H1","H2","H3","H4","H5","H6","UL","OL","LI","TABLE","THEAD","TBODY","TR","TD","TH","STRONG","B","EM","I","U","BR","IMG","A","FIGURE","FIGCAPTION","SUP","SUB","SPAN","DIV","HR"]);
const PW_WEG=/^(SCRIPT|STYLE|IFRAME|FRAME|OBJECT|EMBED|SVG|MATH|TEMPLATE|NOSCRIPT|LINK|META|BASE|FORM|INPUT|BUTTON|TEXTAREA|SELECT|VIDEO|AUDIO|SOURCE|CANVAS|TITLE|HEAD)$/;
function pwRein(html){
  const doc=new DOMParser().parseFromString("<!doctype html><body>"+String(html||"")+"</body>","text/html");
  const walk=el=>{for(const c of [...el.childNodes]){
    if(c.nodeType===3)continue;
    if(c.nodeType!==1){c.remove();continue}
    const t=c.tagName;
    if(PW_WEG.test(t)){c.remove();continue}
    if(!PW_TAGS.has(t)){walk(c);c.replaceWith(...c.childNodes);continue}
    for(const a of [...c.attributes]){
      const n=a.name.toLowerCase(),v=a.value.trim();let keep=false;
      if(t==="IMG"&&n==="src")keep=/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+$/i.test(v)||/^\/pflanzenwerk\/[a-z0-9-]+\/b\d+\.jpg$/.test(v);
      else if(t==="IMG"&&(n==="width"||n==="height"))keep=/^\d{1,4}$/.test(v);
      else if(t==="IMG"&&n==="alt")keep=true;
      else if(t==="A"&&n==="href")keep=/^https?:\/\/[^\s]+$/i.test(v);
      else if((t==="TD"||t==="TH")&&(n==="colspan"||n==="rowspan"))keep=/^\d{1,2}$/.test(v);
      else if(n==="id"&&(t==="H2"||t==="H3"))keep=/^[a-z0-9-]{1,80}$/.test(v);
      else if(n==="class")keep=/^(pw-[a-z0-9-]+)( pw-[a-z0-9-]+)*$/.test(v);
      else if(n==="data-w"||n==="data-wb"||n==="data-wz")keep=/^\d{1,6}$/.test(v);   /* Nummer des Absatzes, Bildes oder der Zelle im Word (word.js) */
      if(!keep)c.removeAttribute(a.name);
    }
    if(t==="IMG"){if(!c.getAttribute("src")){c.remove();continue}c.setAttribute("loading","lazy");c.setAttribute("decoding","async")}
    if(t==="A"){if(c.getAttribute("href")){c.setAttribute("rel","noopener noreferrer");c.setAttribute("target","_blank")}}
    walk(c);
  }};
  walk(doc.body);return doc.body;
}
/* hochgeladene Word-Datei: Deckblatt und Inhaltsverzeichnis weglassen (alles vor der ersten Überschrift), Überschriften eine Stufe tiefer, Kapitel-Anker */
function pwUmbau(body){
  const h1=body.querySelector("h1");
  if(h1){let n=body.firstChild;while(n&&!(n===h1||(n.nodeType===1&&n.contains(h1)))){const x=n.nextSibling;n.remove();n=x}}
  for(const h of [...body.querySelectorAll("h1,h2,h3,h4,h5")]){const e=document.createElement("h"+(+h.tagName[1]+1));for(const a of h.attributes)e.setAttribute(a.name,a.value);e.append(...h.childNodes);h.replaceWith(e)}
  body.querySelectorAll("p").forEach(p=>{if(!p.textContent.trim()&&!p.querySelector("img"))p.remove()});
  pwAnker(body);
}
function pwAnker(body){const g=new Set();body.querySelectorAll("h2").forEach(h=>{if(h.id&&!g.has(h.id)){g.add(h.id);return}let b=fold(h.textContent).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"k",i=b,k=2;while(g.has(i))i=b+"-"+k++;g.add(i);h.id=i})}
function pwMammoth(){
  if(window.mammoth)return Promise.resolve(window.mammoth);
  return new Promise((res,rej)=>{const s=document.createElement("script");s.src="/pflanzenwerk/mammoth.browser.min.js";s.onload=()=>window.mammoth?res(window.mammoth):rej(new Error("x"));s.onerror=()=>rej(new Error("Das Umwandeln-Programm konnte nicht geladen werden. Bist du online?"));document.head.appendChild(s)});
}
/* Bilder aus Word verkleinern (höchstens 900 Pixel, JPEG), damit die Lerndoku ins Konto passt */
async function pwBild(img){
  const ct=String(img.contentType||"");
  if(!/^image\/(png|jpe?g|gif|webp|bmp)$/.test(ct))return {src:""};
  try{
    const b64=await img.read("base64");
    const i=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=rej;x.src="data:"+ct+";base64,"+b64});
    const k=Math.min(1,900/Math.max(i.naturalWidth||1,i.naturalHeight||1)),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));
    const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);
    return {src:c.toDataURL("image/jpeg",0.72)};
  }catch(e){return {src:""}}
}
/* word.js: ändert die Word-Datei selbst (nur für verbundene Lerndokus nötig, darum erst dann geladen) */
let PWwl=null;
function pwWordLib(){
  if(window.PKWord)return Promise.resolve(window.PKWord.geht?window.PKWord:null);
  if(!PWwl)PWwl=pwLib("/pflanzenwerk/word.js","PKWord").then(x=>x.geht?x:null).catch(()=>{PWwl=null;return null});
  return PWwl;
}
async function pwUmwandeln(file,mitNr){
  if(!file)throw new Error("Bitte eine Word-Datei wählen.");
  if(file.size>PW_MAX)throw new Error("Die Datei ist grösser als 20 MB. Verkleinere in Word die Bilder (Datei → Bilder komprimieren) und versuch es nochmals.");
  if(!/\.docx$/i.test(file.name))throw new Error("Bitte eine Word-Datei (.docx) wählen. Alte .doc-Dateien zuerst in Word als .docx speichern.");
  const m=await pwMammoth(),wl=mitNr?await pwWordLib():null;
  let r,z=null;try{
    let buf=await file.arrayBuffer();if(wl){z=await wl.markiert(buf);buf=z.buf}
    r=await m.convertToHtml({arrayBuffer:buf},{convertImage:m.images.imgElement(pwBild),styleMap:["p[style-name='Caption'] => p.pw-cap:fresh","p[style-name='Beschriftung'] => p.pw-cap:fresh","p[style-name='caption'] => p.pw-cap:fresh","u => u","highlight => span.pw-m","r.pkrot => span.pw-f-rot","r.pkorange => span.pw-f-orange","r.pkgruen => span.pw-f-gruen","r.pkblau => span.pw-f-blau","r.pkviolett => span.pw-f-violett"]})}
  catch(e){throw new Error("Diese Datei konnte nicht gelesen werden. Ist es wirklich eine Word-Datei (.docx)?")}
  const body=pwRein(r.value);if(z)wl.marken(body,z.jc);pwUmbau(body);
  const html=body.innerHTML,text=body.textContent.replace(/\s+/g," ").trim();
  if(!text)throw new Error("In dieser Datei steht kein Text.");
  if(html.length>PW_HTML_MAX)throw new Error("Die Lerndoku hat zu viele grosse Bilder. Verkleinere sie in Word und versuch es nochmals.");
  return {html,text};
}
/* speichern: zuerst auf dem Gerät, dann im Konto (wenn angemeldet). Gibt einen Satz für die Meldung zurück. */
/* ---- Versionen einer Lerndoku: vor jedem Speichern wird die bisherige aufgehoben (Gerät: 15, Konto: 8) ---- */
async function pwVerKonto(id,alt){
  const uid=pwFs();if(!uid)return;
  try{
    await pwFsPut("v~"+id+"~"+alt.t,{html:alt.html,text:String(alt.text||""),name:String(alt.name||""),t:alt.t});
    const iref=FB.doc(FB.db,"nutzer",uid,"pwdocs","vi~"+id),s=await FB.getDoc(iref);
    const ts=s.exists()&&Array.isArray((s.data()||{}).ts)?s.data().ts.filter(x=>+x):[],neu=[alt.t].concat(ts.filter(x=>x!==alt.t));
    for(const x of neu.slice(8))await pwFsDel("v~"+id+"~"+x);
    await FB.setDoc(iref,{ts:neu.slice(0,8)});
  }catch(e){}
}
async function pwVerKontoListe(id){
  const uid=pwFs();if(!uid)return [];
  try{const s=await FB.getDoc(FB.doc(FB.db,"nutzer",uid,"pwdocs","vi~"+id));return s.exists()&&Array.isArray((s.data()||{}).ts)?s.data().ts.filter(x=>+x):[]}catch(e){return []}
}
async function pwVerKontoWeg(id){const uid=pwFs();if(!uid)return;for(const x of await pwVerKontoListe(id))await pwFsDel("v~"+id+"~"+x);try{await FB.deleteDoc(FB.doc(FB.db,"nutzer",uid,"pwdocs","vi~"+id))}catch(e){}}
async function pwVerAlle(id){
  const [g,k]=await Promise.all([pkDokuVersionen(id),pwVerKontoListe(id)]);
  const a=g.map(x=>({t:x.t,q:"g",text:x.text}));for(const t of k)if(!a.some(x=>x.t===t))a.push({t,q:"k",text:""});
  return a.sort((x,y)=>y.t-x.t);
}
async function pwVerHtml(id,q,t){
  if(q==="g"){const x=(await pkDokuVersionen(id)).find(x=>x.t===t);if(x)return x.html}
  const f=await pwFsGet("v~"+id+"~"+t).catch(()=>null);return f?f.html:null;
}
const pwVerZeit=t=>new Date(t).toLocaleString("de-CH",{weekday:"short",day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"});
async function pwVerZeigen(){
  const el=$("pwVerl");if(!el)return;el.hidden=false;el.innerHTML=`<p class="pw-msg">Wird geladen …</p>`;
  const a=await pwVerAlle(PWC.id);
  el.innerHTML=`<h3 id="pwVerT">Ältere Versionen</h3>`+(a.length?`<p class="qhint">Jedes Mal, wenn du speicherst, wird die vorherige Version hier aufgehoben.</p><ul class="pw-verl">${a.map(x=>`<li><span><b>${esc(pwVerZeit(x.t))}</b>${x.text?`<br><span class="qhint">${esc(x.text.slice(0,90))}…</span>`:""}<br><span class="qhint">${x.q==="g"?"auf diesem Gerät":"im Konto"}</span></span><span class="pw-row"><button type="button" class="btn small" data-pw-vsee="${x.q}:${x.t}">Ansehen</button><button type="button" class="btn small" data-pw-vwie="${x.q}:${x.t}">Wiederherstellen</button></span></li>`).join("")}</ul>`
    :`<p class="qhint">Noch keine älteren Versionen. Sobald du diese Lerndoku änderst und speicherst, wird die vorherige Version hier aufgehoben.</p>`);
}
async function pwVerWieder(b){
  if(b.dataset.armed!=="1"){b.dataset.armed="1";b.dataset.orig=b.textContent;b.textContent="Wirklich? Nochmals tippen";setTimeout(()=>{if(b.isConnected){b.dataset.armed="";b.textContent=b.dataset.orig}},5000);return}
  const [q,ts]=b.dataset.pwVwie.split(":"),t=+ts;b.disabled=true;
  const html=await pwVerHtml(PWC.id,q,t);
  if(!html){pwMsg("Diese Version ist nicht mehr da.",true);b.disabled=false;return}
  const body=pwRein(html),text=body.textContent.replace(/\s+/g," ").trim();
  try{const a=await pwAblegen(PWC.id,PWC.doc.name,{html:body.innerHTML,text}),x=pwLoad();x.d[PWC.id]={...(x.d[PWC.id]||{}),t:a.t};if(PWC.doc.own)Object.assign(x.d[PWC.id],{own:1,name:PWC.doc.name,herkunft:PWC.doc.herkunft});pwSave(x);
    const i=PWC.id;await pwDoku(i);PWC.ansicht="gespeichert";await pwInhaltZeigen();pwMsg("Version vom "+pwVerZeit(t)+" wiederhergestellt. Die bisherige ist unter «Versionen» aufgehoben.")}
  catch(err){pwMsg(err.message||"Wiederherstellen hat nicht geklappt.",true);b.disabled=false}
}
async function pwAblegen(id,name,res){
  const t=Date.now(),o={id,name,html:res.html,text:res.text.slice(0,60000),t};
  try{let alt=await pwIdbGet(id);if(!alt&&pwFs())alt=await pwFsGet(id).catch(()=>null);
    if(alt&&typeof alt.html==="string"&&alt.html&&alt.html!==o.html){alt={...alt,t:+alt.t||t-1,name:alt.name||name};await pkDokuMerken(alt);pwVerKonto(id,alt)}}catch(e){}
  let geraet=true;try{await pwIdbPut(o)}catch(e){geraet=false}
  let konto="";
  if(pwFs()){try{await pwFsPut(id,o);konto="ok"}catch(e){konto=e&&e.message==="gross"?"gross":"fehler"}}
  if(!geraet&&konto!=="ok")throw new Error("Dieser Browser erlaubt kein Speichern (privates Fenster?). Melde dich an oder nimm einen anderen Browser.");
  return {t,satz:konto==="ok"?"Gespeichert, auch in deinem Konto.":konto==="gross"?"Gespeichert auf diesem Gerät. Für das Konto ist die Lerndoku zu gross.":konto==="fehler"?"Gespeichert auf diesem Gerät. Das Konto ist gerade nicht erreichbar.":"Gespeichert auf diesem Gerät. Mit einem Konto ist sie auf allen Geräten."};
}
/* Inhalt einer Lerndoku holen: hochgeladene Version (Gerät, sonst Konto) oder die Version der Seite */
async function pwInhalt(doc){
  if(window.PK_ANSICHT&&doc.t){   /* Besucher-Ansicht: eigene Lerndokus kommen vom Server */
    try{const r=await fetch("/api/freigabe/doku?id="+encodeURIComponent(doc.id));if(r.ok){const o=JSON.parse(await r.text());if(o&&o.html)return {html:String(o.html),text:String(o.text||""),eigen:true,t:+o.t||doc.t}}}catch(e){}
    if(!doc.built)return {fehlt:true};
  }else if(doc.t){
    let o=await pwIdbGet(doc.id);
    if((!o||(+o.t||0)<doc.t)&&pwFs()){try{const f=await pwFsGet(doc.id);if(f){o=f;pwIdbPut(f).catch(()=>{})}}catch(e){}}
    if(o&&o.html)return {html:o.html,text:String(o.text||""),eigen:true,t:+o.t||doc.t};
    if(!doc.built)return {fehlt:true};
  }
  if(doc.built){
    try{const r=await fetch("/pflanzenwerk/"+doc.id+"/doku.html");if(!r.ok)throw new Error("laden");return {html:await r.text(),text:""}}
    catch(e){const h=await pwKopieHol(doc.id);if(h)return {html:h,text:"",kopie:true};throw e}}
  return {fehlt:true};
}
/* OneDrive: Freigabe-Link aus «Teilen → Link kopieren» (der Code aus «Einbetten» geht auch). Damit holt die Seite die Word-Datei selbst
   und zeigt sie an, ein Fenster von Microsoft braucht es nicht. Nur privates OneDrive; der Speicherort (d.docs.live.net) und
   Schul-/Firmen-OneDrive (sharepoint.com) gehen nicht. */
function pwOdLink(s){
  s=String(s||"").trim();const m=s.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i);if(m)s=m[1].replace(/&amp;/g,"&");
  let u;try{u=new URL(s)}catch(e){return ""}
  if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
  const h=u.hostname.toLowerCase(),q=u.searchParams;
  if(h==="1drv.ms"&&/^\/[a-z]\/./i.test(u.pathname)){q.delete("em");q.delete("embed");return u.href}
  if(h==="onedrive.live.com"&&(q.get("redeem")||q.get("resid")))return u.href;
  return "";
}
/* Word-Datei über den Freigabe-Link holen, so wie es die OneDrive-Webseite ohne Anmeldung macht: zuerst einen Gast-Schlüssel («Badger»),
   dann die Datei über die Freigabe-Schnittstelle. Unveränderte Dateien werden nicht nochmals geladen. Gibt {html,text,stand,bearbeiten} zurück. */
let PWbt=null;const PWodC={};
async function pwBadger(neu){
  if(!neu&&PWbt&&PWbt.bis>Date.now()+60000)return PWbt.t;
  const r=await fetch("https://api-badgerp.svc.ms/v1.0/token",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:'{"appId":"5cbed6ac-a083-4e14-b191-b4ba07653de2"}'});
  const j=r.ok?await r.json():null;if(!j||!j.token)throw new Error("kein Schlüssel");
  PWbt={t:String(j.token),bis:Date.parse(j.expiryTimeUtc)||Date.now()+600000};return PWbt.t;
}
function pwShareId(link){
  const u=new URL(link),rd=u.hostname==="onedrive.live.com"&&u.searchParams.get("redeem");if(rd&&/^[A-Za-z0-9_-]+$/.test(rd))return "u!"+rd;
  return "u!"+btoa(String.fromCharCode(...new TextEncoder().encode(link))).replace(/=+$/,"").replace(/\+/g,"-").replace(/\//g,"_");
}
/* OneDrive-Lerndoku: neusten Stand holen; hat sich das Word geändert, wird er als Kopie gespeichert (für ohne Internet und den Freigabe-Code).
   Zuerst nur die Angaben (wenige Bytes): ist die Kopie noch aktuell, wird die Datei nicht nochmals geladen. */
async function pwKopieAktuell(doc){
  const d=pwLoad().d[doc.id]||{};
  if(doc.t&&d.ods&&d.odn){const o=await pwOdItem(doc.od);if(pwOdStand(o.item)===d.ods){const k=await pwIdbGet(doc.id);if(k&&k.html&&(+k.t||0)>=(+d.t||0))return {html:k.html,text:k.text||"",stand:d.ods}}}
  const r=await pwOdHolen(doc.od);
  if(doc.t&&r.stand&&d.ods===r.stand&&d.odn)return r;
  const a=await pwAblegen(doc.id,doc.name,{html:r.html,text:r.text||""}),y=pwLoad();
  y.d[doc.id]={...(y.d[doc.id]||{}),t:a.t,ods:r.stand||"",odn:1};pwSave(y);doc.t=a.t;   /* odn: Kopie mit Absatz-Nummern und Farben */
  return r;
}
/* Beim Öffnen der Seite (und wenn sie wieder sichtbar wird): alle mit OneDrive verbundenen Lerndokus abgleichen, höchstens alle 20 Minuten */
let PWodZeit=0;
async function pwKopienAuffrischen(){
  if(window.PK_ANSICHT||navigator.onLine===false||Date.now()-PWodZeit<20*6e4)return;PWodZeit=Date.now();
  try{for(const doc of (await pwDocs()).filter(x=>x.od&&!x.weg)){if(PWC&&PWC.doc&&PWC.doc.id===doc.id)continue;await pwKopieAktuell(doc).catch(()=>{})}}catch(e){}
}
setTimeout(pwKopienAuffrischen,8000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(pwKopienAuffrischen,3000)});
const pwOdStand=i=>String(i&&i.lastModifiedDateTime||""),pwOdMit=(t,h)=>({credentials:"omit",headers:{Authorization:"Badger "+t,Prefer:"autoredeem",...h}});
const pwFehler=(art,satz)=>Object.assign(new Error(satz),{art});
/* nur die Angaben zur Datei: {item, wo (Adresse bei OneDrive), tok} */
async function pwOdItem(link){
  const u=new URL(link),ids=[pwShareId(link)];
  if(u.hostname==="1drv.ms"&&u.search){u.search="";ids.push(pwShareId(u.href))}
  let item=null,wo="",tok="";
  try{
    for(let n=0;n<2&&!item;n++){
      tok=await pwBadger(n>0);let abgelaufen=false;
      suche:for(const id of ids)for(const b of ["https://my.microsoftpersonalcontent.com/_api/v2.0/shares/","https://api.onedrive.com/v1.0/shares/"]){
        const r=await fetch(b+id+"/driveItem",{...pwOdMit(tok),cache:"no-store"});
        if(r.ok){item=await r.json();wo=b+id;break suche}if(r.status===401){abgelaufen=true;break suche}}
      if(!abgelaufen)break;
    }
  }catch(e){throw pwFehler("netz","OneDrive ist gerade nicht erreichbar. Bist du online?")}
  if(!item)throw pwFehler("link","OneDrive gibt die Datei nicht heraus. Prüfe in OneDrive bei «Teilen», dass «Jeder mit dem Link» eingestellt ist, und kopiere den Link neu.");
  if(item.folder||!/\.docx$/i.test(String(item.name||"")))throw pwFehler("link","Der Link zeigt nicht auf eine Word-Datei (.docx). Teile in OneDrive die Lerndoku selbst.");
  if(+item.size>PW_MAX)throw pwFehler("gross","Die Datei ist grösser als 20 MB. Verkleinere in Word die Bilder (Datei → Bilder komprimieren).");
  return {item,wo,tok};
}
async function pwOdBytes(o){
  try{
    const dl=String(o.item["@content.downloadUrl"]||o.item["@microsoft.graph.downloadUrl"]||"");
    let r=/^https:\/\//.test(dl)?await fetch(dl,{credentials:"omit"}).catch(()=>null):null;
    if(!r||!r.ok)r=await fetch(o.wo+"/driveItem/content",pwOdMit(o.tok));
    if(!r.ok)throw new Error(String(r.status));return await r.arrayBuffer();
  }catch(e){throw pwFehler("netz","Die Datei konnte nicht aus OneDrive geladen werden. Versuch es später nochmals.")}
}
/* darf man mit dem Link bearbeiten? null = nicht herausgefunden */
const pwOdRecht=o=>fetch(o.wo+"/permission",pwOdMit(o.tok)).then(r=>r.ok?r.json():null).then(p=>p&&Array.isArray(p.roles)?p.roles.includes("write"):null).catch(()=>null);
async function pwOdHolen(link){
  const o=await pwOdItem(link),recht=pwOdRecht(o),stand=pwOdStand(o.item),etag=String(o.item.eTag||""),c=PWodC[link];
  if(c&&stand&&c.stand===stand&&c.etag===etag)return {...c,bearbeiten:await recht};
  const roh=await pwOdBytes(o),w=await pwUmwandeln(new File([roh],String(o.item.name)),true);
  PWodC[link]={html:w.html,text:w.text,stand,etag,roh,name:String(o.item.name)};return {...PWodC[link],bearbeiten:await recht};
}
/* ---- Zurück ins Word schreiben ----
   Geht mit einem Link «Kann bearbeiten», ohne Anmeldung bei Microsoft. OneDrive bekommt die Versionsmarke mit: Hat jemand die Datei inzwischen geändert,
   lehnt es ab (412) und nichts ist passiert; dann kommen beide Änderungen zusammen (word.js) und es wird nochmals versucht. */
const PW_STUECK=10*320*1024;   /* grosse Dateien in Stücken (Vielfaches von 320 KB, so will es OneDrive) */
async function pwOdPut(o,buf){
  const marke=o.item.eTag?{"If-Match":String(o.item.eTag)}:{};let r;
  try{
    if(buf.byteLength<=PW_STUECK)r=await fetch(o.wo+"/driveItem/content",{method:"PUT",...pwOdMit(o.tok,{"Content-Type":"application/vnd.openxmlformats-officedocument.wordprocessingml.document",...marke}),body:buf});
    else{
      r=await fetch(o.wo+"/driveItem/createUploadSession",{method:"POST",...pwOdMit(o.tok,{"Content-Type":"application/json",...marke}),body:'{"item":{"@name.conflictBehavior":"replace"}}'});
      const j=r.ok?await r.json():null;
      if(j&&/^https:\/\/([a-z0-9-]+\.)*(microsoftpersonalcontent|onedrive|1drv)\.com\//i.test(j.uploadUrl||""))for(let a=0;a<buf.byteLength;a+=PW_STUECK){
        const e=Math.min(buf.byteLength,a+PW_STUECK);r=await fetch(j.uploadUrl,{method:"PUT",credentials:"omit",headers:{"Content-Range":"bytes "+a+"-"+(e-1)+"/"+buf.byteLength},body:buf.slice(a,e)});if(!r.ok)break}
      else if(j)throw 0;
    }
  }catch(e){throw pwFehler("netz","OneDrive ist gerade nicht erreichbar.")}
  if(r.ok){const j=await r.json().catch(()=>null);if(j&&+j.size&&+j.size!==buf.byteLength)throw pwFehler("netz","OneDrive hat nicht die ganze Datei bekommen.");return j}
  if(r.status===412||r.status===409)throw pwFehler("neuer","Die Datei wurde gerade geändert.");
  if(r.status===423)throw pwFehler("offen","Die Datei ist gerade in Word offen. Schliess sie dort, dann wird es von selber gespeichert.");
  if(r.status===401||r.status===403)throw pwFehler("recht","Mit diesem Link darf die Seite nicht ins Word schreiben.");
  throw pwFehler("netz","OneDrive nimmt die Datei gerade nicht an ("+r.status+").");
}
const pwAlsBody=h=>new DOMParser().parseFromString("<!doctype html><body>"+h+"</body>","text/html").body;
async function pwWordSchreiben(link,st){   /* st: {roh, etag, basis, html} */
  const wl=await pwWordLib();if(!wl)throw pwFehler("browser","Dieser Browser ist zu alt, um ins Word zu schreiben.");
  const T=h=>pwAlsBody(h).textContent.replace(/\s+/g,"");
  for(let n=0;;n++){
    const o=await pwOdItem(link),jetzt=st.etag&&String(o.item.eTag||"")===st.etag?null:await pwOdBytes(o);
    let r;try{r=await wl.schreiben(st.roh,jetzt,pwAlsBody(st.basis),pwAlsBody(st.html))}catch(e){throw pwFehler("kontrolle","Diese Änderung konnte nicht ins Word übernommen werden.")}
    if(!r.buf)return {nichts:true};
    /* Kontrolle vor dem Schreiben: steht in der neuen Datei wirklich genau dieser Text? (Vor dem ersten Titel ist Deckblatt, das zeigt die Seite nicht.) */
    const k=await pwUmwandeln(new File([r.buf],"kontrolle.docx"),true).catch(()=>null),soll=T(st.html);
    if(!k||!jetzt&&T(k.html)!==soll&&!soll.endsWith(T(k.html)))throw pwFehler("kontrolle","Diese Änderung konnte nicht sicher ins Word übernommen werden.");
    try{await pwOdPut(o,r.buf);return {zusammen:!!jetzt}}
    catch(e){if(e.art==="neuer"&&n<3)continue;throw e}
  }
}
/* Noch nicht im Word (keine Verbindung, Datei gerade offen): bleibt auf dem Gerät und wird von selber nachgeholt */
const pwOffen=id=>pwIdbGet("offen:"+id);
const pwOffeneIds=()=>pwIdbRun("readonly",s=>s.getAllKeys()).then(k=>(k||[]).filter(x=>String(x).startsWith("offen:")).map(x=>x.slice(6))).catch(()=>[]);
let PWnl=null;
function pwNachholen(){
  if(PWnl)return PWnl;if(window.PK_ANSICHT||navigator.onLine===false)return Promise.resolve(0);
  return PWnl=(async()=>{let n=0;const ids=await pwOffeneIds();if(!ids.length)return 0;const docs=await pwDocs();
    for(const id of ids){const st=await pwOffen(id),doc=docs.find(x=>x.id===id);if(!st)continue;if(!doc||!doc.od){if(!doc)pwIdbDel("offen:"+id);continue}if(PWC&&PWC.id===id&&PWC.edit)continue;
      try{const r=await pwWordSchreiben(doc.od,st);await pwIdbDel("offen:"+id);n++;await pwKopieAktuell(doc).catch(()=>{});toast("«"+doc.name+"» steht jetzt auch im Word.");if(PWC&&PWC.id===id&&!PWC.edit){PWC.doc.t=doc.t;pwInhaltZeigen()}}
      catch(e){if(st.grund!==e.message||st.art!==e.art)pwIdbPut({...st,grund:e.message,art:e.art||""}).catch(()=>{})}}
    return n})().finally(()=>{PWnl=null});
}
setInterval(()=>{if(document.visibilityState==="visible")pwNachholen()},60000);setTimeout(pwNachholen,5000);
addEventListener("online",()=>setTimeout(pwNachholen,1500));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(pwNachholen,1500)});
/* «Bearbeiten» bei einer verbundenen Lerndoku: neusten Stand aus dem Word holen und direkt hier ändern */
async function pwOdBearb(){
  const doc=PWC.doc,box=$("pwInhalt"),k=$("pwBearb");if(k)k.disabled=true;
  try{
    let st=await pwOffen(doc.id),html;
    if(st)html=st.html;   /* noch nicht im Word: dort weiterschreiben */
    else{pwMsg("Der neuste Stand wird aus dem Word geholt …");
      const r=await pwOdHolen(doc.od);if(!PWC||PWC.doc!==doc)return;
      if(!await pwWordLib())throw new Error("Dieser Browser ist zu alt, um ins Word zu schreiben. Nimm «In Word öffnen».");
      if(r.bearbeiten===false){pwMsg("");pwRechtKasten();return}
      const b=pwRein(r.html);pwAnker(b);html=b.innerHTML;st={roh:r.roh,etag:r.etag,basis:html}}
    const b=pwRein(html);box.replaceChildren(...b.childNodes);
    /* ein nicht gespeicherter Entwurf gehört zu dem Stand im Word, aus dem er entstanden ist: den aufheben, sonst passen die Absätze nicht mehr */
    const w0=await pwIdbGet("wort:"+doc.id),ent=await pwIdbGet("entwurf:"+doc.id);PWC.wortAlt=ent&&w0&&ent.wort===w0.etag&&w0.etag!==st.etag?w0:null;
    PWC.word={roh:st.roh,etag:st.etag,basis:st.basis};await pwIdbPut({id:"wort:"+doc.id,...PWC.word,t:Date.now()}).catch(()=>{});
    pwMsg("");pwEdit(true);
  }catch(e){pwMsg(e.message||"Das hat nicht geklappt.",true)}
  finally{const x=$("pwBearb");if(x)x.disabled=false}
}
/* Der Link darf nur anzeigen: in drei Schritten einen neuen einsetzen, danach geht es gleich los */
function pwRechtKasten(){
  $("pwRecht")?.remove();const w=$("pwBearbWahl");if(w)w.remove();
  document.querySelector("#pwBox .pw-akt").insertAdjacentHTML("afterend",`<div class="pw-wahl" id="pwRecht" role="group" aria-labelledby="pwRechtT"><p id="pwRechtT"><b>Einmal einrichten: Die Seite braucht einen Link, mit dem sie ins Word schreiben darf.</b></p>
<ol class="pw-msg pw-schritte"><li><a href="${esc(PWC.doc.od)}" target="_blank" rel="noopener noreferrer">Lerndoku in Word öffnen</a> und dort auf <b>«Teilen»</b> tippen.</li><li><b>«Jeder mit dem Link»</b> und <b>«Kann bearbeiten»</b> wählen, dann <b>«Link kopieren»</b>.</li><li>Den Link hier einfügen:</li></ol>
<div class="pw-row"><input id="pwRechtLink" type="text" placeholder="Link aus OneDrive einfügen" autocomplete="off" aria-label="Link mit «Kann bearbeiten»"><button type="button" class="btn small primary" id="pwRechtOk">Weiter</button><button type="button" class="btn small" id="pwRechtAb">Abbrechen</button></div>
<p class="pw-msg" id="pwRechtMsg" role="status"></p></div>`);$("pwRechtLink").focus();
}
/* Neuen Link prüfen: zeigt er auf eine Word-Datei, und darf er schreiben? */
async function pwRechtLink(v,feld){
  const u=pwOdLink(v);if(!u)throw new Error(pwLinkHilfe(v));
  pwMsg("Der Link wird geprüft …",false,feld);const r=await pwOdHolen(u);return {u,r};
}
const pwLinkHilfe=v=>{const wie="In OneDrive bei der Lerndoku «Teilen» → «Link kopieren» wählen und den Link hier einfügen.";
  return /docs\.live\.net/i.test(v)?"Das ist der Speicherort der Datei. "+wie:/sharepoint\.com/i.test(v)?"Links von einem Schul- oder Firmen-OneDrive (sharepoint.com) gehen hier leider nicht. Lade die Datei mit «Neue Version hochladen» hoch.":"Das ist kein Link von OneDrive. "+wie};
/* «Speichern» bei einer verbundenen Lerndoku */
async function pwWordSichern(html,text){
  const doc=PWC.doc,st={id:"offen:"+doc.id,...PWC.word,html,text,t:Date.now()};
  await pwIdbPut(st).catch(()=>{});   /* zuerst auf dem Gerät: geht das Fenster zu, ist nichts verloren */
  let satz="",err=false;
  try{
    const r=await pwWordSchreiben(doc.od,st);await pwIdbDel("offen:"+doc.id);
    satz=r.nichts?"Es gab nichts zu ändern.":r.zusammen?"Gespeichert, auch im Word. Dort hatte sich inzwischen auch etwas geändert, jetzt ist beides drin.":"Gespeichert, auch im Word.";
  }catch(e){
    if(e.art==="recht"){PWC.dirty=false;pwEntwurfWeg();await pwInhaltZeigen();pwRechtKasten();return}
    pwIdbPut({...st,grund:e.message,art:e.art||""}).catch(()=>{});err=e.art==="kontrolle"||e.art==="browser";
    satz=err?e.message:"";
  }
  pwEntwurfWeg();pwIdbDel("wort:"+doc.id);PWC.dirty=false;PWC.word=null;
  await pwInhaltZeigen();pwMsg(satz,err);
}
/* Text-Treffer: Pflanzen aus der eigenen Liste, deren lateinischer oder deutscher Name im Text steht */
function pwTextTreffer(text,schon){
  const T=" "+fold(text).replace(/[^a-z0-9]+/g," ")+" ",gen=new Map(),w=s=>fold(s).replace(/[^a-z0-9]+/g," ").trim();
  ALL.forEach(p=>{if(!p.deleted){const g=w(p.la).split(" ")[0];gen.set(g,(gen.get(g)||0)+1)}});
  return ALL.filter(p=>{
    if(p.deleted||schon.has(p.id))return false;
    const la=w(p.la).split(" "),de=w(p.de);
    if(la.length>=2&&T.includes(" "+la.slice(0,2).join(" ")+" "))return true;
    if(de.length>=5&&(T.includes(" "+de+" ")||(de.length>=6&&(T.includes(" "+de+"n ")||T.includes(" "+de+"en ")))))return true;
    return la[0].length>=6&&gen.get(la[0])===1&&T.includes(" "+la[0]+" ");
  }).slice(0,60);
}
/* ---- Aussehen ---- */
{const st=document.createElement("style");st.textContent=`
#pwBox{width:min(96vw,860px);max-height:92vh;padding:20px 22px 24px}
#pwBox h2{font:500 1.6rem/1.15 var(--display);margin:0 0 4px}
.pw-suche{margin:12px 0 0}.pw-suche input{width:100%;min-height:46px;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
#pwTreffer>.pw-msg{margin-top:10px}.pw-t-doku{margin:18px 0 0}.pw-t-doku h3{margin:0;font-size:1.05rem}.pw-t-doku h3 button{background:none;border:0;padding:6px 0;color:var(--ink);font:inherit;font-weight:700;text-align:left;cursor:pointer}
.pw-t,.pw-t-mehr{display:block;width:100%;margin:6px 0 0;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit;font-size:.95rem;line-height:1.45;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.pw-t small{display:block;color:var(--mute);font-size:.82rem}.pw-t:hover,.pw-t-doku h3 button:hover{text-decoration:underline;text-underline-offset:3px}.pw-t-mehr{width:auto;border-color:transparent;background:none;padding:8px 0;color:var(--accent);text-decoration:underline}
#pwKorrLeiste{display:block;padding:10px 12px}#pwKorrLeiste[hidden]{display:none}#pwKorrLeiste p{margin:0 0 6px}.pwk-s{font-size:1.02rem;line-height:1.5;color:var(--ink);overflow-wrap:anywhere}.pwk-s del{padding:0 3px;border-radius:3px;background:#fbdcd8;color:#7d1a13;text-decoration-thickness:2px}.pwk-s ins{padding:0 3px;border-radius:3px;background:#cdeccf;color:#12381a;text-decoration:none}#pwKorrLeiste .pw-row{margin-top:8px}.pw-txt{width:auto;padding:0 10px}
@media (max-width:600px){#pwBox.pw-korr .pw-lz{display:none}}
@media screen{::highlight(pwkorr),::highlight(pwlies){background:#ffd84d;color:#1f1a10}.pw-lies-an{background:color-mix(in srgb,#ffd84d 16%,transparent);border-radius:4px;box-shadow:0 0 0 5px color-mix(in srgb,#ffd84d 16%,transparent)}}
.pw-lies{position:sticky;bottom:-14px;z-index:6;margin:18px 0 0;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);box-shadow:0 6px 24px rgba(0,0,0,.22)}
.pwl-t{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;margin:0 0 8px}.pwl-t b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pwl-t span{font-size:.88rem;color:var(--mute)}
.pwl-k{display:flex;gap:6px;align-items:center}#pwLies .btn{min-height:44px;min-width:46px}.pwl-k .btn svg{width:22px;height:22px;display:block}.pwl-k .pwl-i{padding:0 11px}#pwlTempo{min-width:58px;padding:0 6px;text-align:center;justify-content:center}.pwl-k .pwl-i:last-child{margin-left:auto}
.pw-fr-f{font:600 1.45rem/1.35 var(--display);margin:6px 0 16px;overflow-wrap:anywhere;text-wrap:balance}.pw-fr-f:focus{outline:none}#pwQuiz label{display:block;font-size:.9rem;color:var(--mute);margin:0 0 4px}
#pwFrIn{display:block;width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit;line-height:1.45;resize:vertical}
.pw-fr-l{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}.pw-fr-l p{margin:0 0 10px;overflow-wrap:anywhere}.pw-fr-a{font-size:1.12rem;line-height:1.5}.pw-fr-fuss{margin-top:auto;padding-top:22px}#pwQuiz{display:flex;flex-direction:column;min-height:min(58vh,470px)}
.pw-t mark{background:#ffe58a;color:#1f1a10;border-radius:3px;padding:0 1px}
@media screen{.pw-neu{background:color-mix(in srgb,#7bc47f 32%,transparent);border-radius:4px;box-shadow:0 0 0 5px color-mix(in srgb,#7bc47f 32%,transparent)}.pw-fund{background:color-mix(in srgb,#ffd84d 30%,transparent);border-radius:4px;box-shadow:0 0 0 5px color-mix(in srgb,#ffd84d 30%,transparent)}::highlight(pwfund){background:#ffd84d;color:#1f1a10}}
.pw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin:14px 0 6px}
.pw-k{display:flex;flex-direction:column;text-align:left;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);cursor:pointer;overflow:hidden;font:inherit}
.pw-k:hover{border-color:var(--accent)}.pw-k:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.pw-k img,.pw-k .pw-ph{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:var(--accent-soft)}
.pw-k .pw-ph{display:flex;align-items:center;justify-content:center;font:500 2rem var(--display);color:var(--accent)}
.pw-kt{display:flex;flex-direction:column;gap:3px;padding:9px 11px 11px}
.pw-kt b{font:500 1.05rem/1.2 var(--display)}
.pw-h{font-size:.78rem;color:var(--mute)}.pw-n{font-size:.85rem;color:var(--accent);font-weight:600}
.pw-leer{padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--mute);margin:14px 0}
.pw-form{margin:10px 0;padding:14px;border:1px solid var(--line);border-radius:12px;display:grid;gap:8px}
.pw-form label{font-size:.88rem;font-weight:600}
.pw-form input[type=text],.pw-form select,#pwOd,#pwSuch{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);font:inherit}
.pw-msg{margin:0;font-size:.88rem;color:var(--mute)}.pw-msg.err{color:var(--fehl,#b3261e)}
.pw-zur{background:none;border:0;padding:4px 0;color:var(--accent);font:inherit;cursor:pointer;text-decoration:underline;text-align:left}
.pw-akt{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.pw-akt a.btn{text-decoration:none;color:var(--ink)}
.pw-pfl{margin:16px 0;padding:14px;border-radius:12px;background:var(--accent-soft)}
.pw-pfl h3{font:500 1.15rem/1.2 var(--display);margin:0 0 8px}
#pwPfl{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.pw-pf{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--line);background:var(--surface);border-radius:99px;font-size:.88rem}
.pw-pf .pw-zg{border:0;background:none;color:var(--ink);font:inherit;padding:5px 4px 5px 11px;cursor:pointer;text-align:left}
.pw-pf .pw-zg span{color:var(--mute)}
.pw-pf [data-pw-weg]{border:0;background:none;color:var(--mute);font-size:1.1rem;line-height:1;padding:5px 10px 5px 4px;cursor:pointer;min-height:32px}
.pw-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.pw-wahl{margin-top:10px;border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
.pw-wahl-kopf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px}
.pw-wahl-kopf input[type=search],.pw-wahl-kopf select{flex:1 1 160px;min-width:0;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);font:inherit}
.pw-nur{display:flex;gap:6px;align-items:center;font-size:.88rem}
.pw-wahl-liste{max-height:min(55vh,460px);overflow:auto;border-top:1px solid var(--line)}
.pw-wz{display:flex;align-items:center;border-bottom:1px solid var(--line)}.pw-wz.an{background:var(--accent-soft)}
.pw-wz label{flex:1;display:flex;gap:10px;align-items:center;padding:9px 10px;cursor:pointer;min-height:28px}
.pw-wz input{width:20px;height:20px;accent-color:var(--accent);flex:none}
.pw-wn{display:flex;flex-direction:column;line-height:1.25}.pw-wn span{font-size:.85rem;color:var(--mute)}
.pw-wz small{margin-left:auto;color:var(--mute);font-size:.78rem;text-align:right}
.pw-wi{flex:none;width:34px;height:34px;margin-right:8px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--accent);font:600 1rem Georgia,serif;cursor:pointer}
.pw-steck{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 10px;overflow:auto}
.pw-steck[hidden]{display:none}
.pw-steck-in{width:min(640px,100%);background:var(--bg);border-radius:14px;padding:12px;box-shadow:0 10px 40px rgba(0,0,0,.35)}
.pw-steck-kopf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
.pw-steck-karte .p{margin:0}.pw-steck-karte .head{cursor:default}
.pw-ueber-docs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.pw-uz{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.pw-uz .pw-zg{border:0;background:none;color:var(--ink);font:inherit;cursor:pointer;text-align:left;padding:4px 0;min-width:200px}.pw-uz .pw-zg span{color:var(--mute)}.pw-ud{display:flex;flex-wrap:wrap;gap:4px}
.pw-ref{border:1px solid var(--accent);border-radius:10px;padding:8px 10px;background:var(--accent-soft);color:var(--ink)}
#pwVor:not(:empty){margin-top:10px;padding:10px;border-radius:9px;background:var(--surface)}
#pwVor label{display:flex;gap:8px;align-items:flex-start;padding:4px 0;font-size:.92rem}#pwVor label input{margin-top:3px}
.pw-gr{display:block;color:var(--mute);font-size:.8rem}.pw-vh{margin-top:12px}
.pw-toc{margin:14px 0;font-size:.9rem;columns:2 220px}
.pw-toc a{display:block;color:var(--accent);padding:2px 0;break-inside:avoid}
.pw-doku{font-size:1rem;line-height:1.62;max-width:72ch}
.pw-doku h2{font:500 1.4rem/1.2 var(--display);margin:28px 0 8px;scroll-margin-top:12px}
.pw-fotow{display:grid;gap:10px;max-width:420px}.pw-fotow img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px;border:1px solid var(--line);background:var(--surface)}
.pw-vh-in{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0)}.pw-vh-in:focus-visible+*,.pw-fotow label.btn:focus-within{outline:2px solid currentColor}
.pw-verlauf{margin:10px 0;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}.pw-verlauf h3{margin:0 0 4px;font-size:1rem}
.pw-verl{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}.pw-verl li{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 10px;border:1px solid var(--line);border-radius:10px}
.pw-vinfo{border-left:4px solid var(--accent)}
.pw-auto-l{list-style:none;padding:0;margin:0;columns:2 240px;column-gap:24px}.pw-auto-l li{break-inside:avoid;margin:0 0 4px}.pw-auto-l .pw-zg{background:none;border:0;padding:4px 0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-height:32px}.pw-auto-l .pw-zg:hover i{text-decoration:underline}
.pw-doku h3{font:500 1.12rem/1.25 var(--display);margin:20px 0 6px}
.pw-doku p{margin:0 0 10px}.pw-doku ul,.pw-doku ol{margin:0 0 12px;padding-left:1.3em}
.pw-doku img{max-width:100%;height:auto;border-radius:8px;display:block}
.pw-doku img:not([width]){max-height:340px;width:auto}
.pw-bilder{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
.pw-doku figure{margin:14px 0}.pw-doku figcaption,.pw-doku .pw-cap{font-size:.9rem;color:var(--mute);margin:4px 0 12px}
.pw-tw{overflow-x:auto;margin:12px 0}
.pw-doku table{border-collapse:collapse;font-size:.92rem;min-width:100%}
.pw-doku .pw-tabelle th,.pw-doku .pw-tabelle td,.pw-doku table:not([class]) td,.pw-doku table:not([class]) th{border:1px solid var(--line);padding:6px 8px;vertical-align:top;text-align:left}
.pw-doku .pw-tabelle th{background:var(--accent-soft)}
.pw-doku .pw-bildreihe td{padding:0 6px 6px 0;vertical-align:top}
.pw-doku .pw-bildreihe img{max-width:100%}
.pw-doku .pw-bildreihe .pw-cap{display:block}
.pw-info{font-size:.88rem;color:var(--mute);margin:8px 0}
.pw-kopfz{display:flex;gap:14px;align-items:center;margin:6px 0}.pw-kb{width:120px;aspect-ratio:16/10;object-fit:cover;border-radius:10px;border:1px solid var(--line);flex:none}
.pw-lab{margin:6px 0 0;font-size:.88rem;font-weight:600}
@media (max-width:600px){.pw-kb{width:84px}}
.pw-edit{caret-color:#2a6849}
.pw-fb{width:26px;height:26px;border-radius:50%;border:2px solid var(--surface);outline:1px solid var(--line);cursor:pointer;padding:0}
.pw-fb:focus-visible{outline:2px solid var(--accent)}
/* Bearbeiten im Vollbild: Leiste oben, Text auf einem weissen Blatt */
#pwBox.pw-voll{width:100vw;max-width:100vw;height:100vh;max-height:100vh;margin:0;border-radius:0;padding:0 0 60px;background:#dfe5e0}
#pwBox.pw-voll>*:not(#pwLeiste):not(#pwInhalt):not(#pwMsg):not(#pwGriff):not(#pwSteck){display:none!important}
#pwBox.pw-voll #pwMsg{max-width:820px;margin:8px auto 0;padding:0 12px}
.pw-leiste{position:sticky;top:0;z-index:5;display:flex;flex-direction:column;gap:0;background:var(--surface);border-bottom:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.12)}
.pw-lz{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:6px 10px;max-width:1100px;margin:0 auto;width:100%;box-sizing:border-box}
.pw-ib{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:36px;height:36px;padding:0 8px;border:1px solid transparent;border-radius:8px;background:none;color:var(--ink);font:inherit;font-size:1rem;cursor:pointer}
.pw-ib:hover,.pw-ib[aria-expanded="true"]{background:var(--accent-soft)}.pw-ib:focus-visible{outline:2px solid var(--accent)}
.pw-ib svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pw-wt{font-size:.9rem}
.pw-tr{width:1px;height:24px;background:var(--line);margin:0 4px}
#pwAbsatz{height:36px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit;font-size:.9rem;padding:0 6px}
.pw-a{font-weight:700;line-height:1}.pw-ib .pw-abar{position:absolute;margin-top:22px;width:16px;height:4px;border-radius:2px;background:#c62828}
#pwFarbeKnopf{position:relative;flex-direction:column;gap:0}
.pw-pop{position:relative;display:inline-block}
.pw-menu{position:absolute;top:40px;left:0;z-index:9;min-width:160px;padding:6px;border:1px solid var(--line);border-radius:10px;background:var(--surface);box-shadow:0 8px 24px rgba(0,0,0,.2);display:grid;gap:2px}
.pw-menu[hidden]{display:none}
.pw-menu>button{display:flex;align-items:center;gap:10px;padding:8px 10px;border:0;border-radius:7px;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.pw-menu>button:hover,.pw-menu>button:focus-visible{background:var(--accent-soft);outline:none}
.pw-menu .pw-fb{width:18px;height:18px;border-radius:50%;display:inline-block;outline:1px solid var(--line)}
.pw-raster{display:grid;grid-template-columns:repeat(6,22px);gap:3px}
.pw-raster button{width:22px;height:22px;border:1px solid var(--line);border-radius:3px;background:var(--bg);cursor:pointer;padding:0}
.pw-raster button.an{background:var(--accent);border-color:var(--accent)}
.pw-rinfo{margin:6px 0 0;font-size:.8rem;color:var(--mute)}
.pw-zmenu{grid-template-columns:repeat(5,40px);min-width:0}.pw-zmenu>button{justify-content:center;padding:8px 0;font-size:1rem}
.pw-lmenu{min-width:260px}.pw-ml{font-size:.8rem;color:var(--mute)}.pw-lmenu input{padding:7px 9px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink);font:inherit}
#pwSuchLeiste input{padding:6px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink);font:inherit;width:150px}
.pw-doku .pw-a-c{text-align:center}.pw-doku .pw-a-r{text-align:right}.pw-doku figure.pw-a-c .pw-bilder{justify-content:center}.pw-doku figure.pw-a-r .pw-bilder{justify-content:flex-end}
.pw-doku hr{border:0;border-top:2px solid var(--line);margin:18px 0}
.pw-ptw{display:inline-flex;align-items:center;gap:3px;font-size:.85rem;color:var(--mute)}.pw-ptw input{width:58px;height:34px;padding:0 6px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
#pwPt{appearance:textfield;-moz-appearance:textfield}#pwPt::-webkit-inner-spin-button,#pwPt::-webkit-outer-spin-button{appearance:none;margin:0}
.pw-kopfz .qhint{display:flex;flex-wrap:wrap;gap:0 16px;align-items:baseline}
.pw-griff{position:fixed;z-index:12;width:18px;height:18px;border-radius:4px;background:var(--accent);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:nwse-resize;touch-action:none}.pw-griff[hidden]{display:none}
${Array.from({length:67},(_,i)=>`.pw-pt-${i+6}{font-size:${i+6}pt}`).join("")}
.pw-sp{flex:1}.pw-stat{font-size:.8rem;color:var(--mute);margin-right:6px}
.pw-kontext{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;border-top:1px solid var(--line);background:var(--accent-soft);max-width:1100px;margin:0 auto;width:100%;box-sizing:border-box;font-size:.88rem}
.pw-kontext[hidden]{display:none}
#pwBox.pw-voll #pwInhalt{max-width:820px;margin:18px auto 0;padding:48px 56px;background:#fff;color:#1b1b1b;border-radius:4px;box-shadow:0 2px 14px rgba(0,0,0,.18);outline:none;min-height:70vh;box-sizing:border-box}
#pwBox.pw-voll #pwInhalt h2,#pwBox.pw-voll #pwInhalt h3{color:#1f4d33}
#pwBox.pw-voll #pwInhalt .pw-tabelle th{background:#e6efe8}#pwBox.pw-voll #pwInhalt td,#pwBox.pw-voll #pwInhalt th{border-color:#c9d3cc}
#pwBox.pw-voll #pwInhalt figcaption,#pwBox.pw-voll #pwInhalt .pw-cap{color:#5b6660}
#pwBox.pw-voll .pw-f-rot{color:#c62828}#pwBox.pw-voll .pw-f-orange{color:#e06c00}#pwBox.pw-voll .pw-f-gruen{color:#2e7d32}#pwBox.pw-voll .pw-f-blau{color:#1565c0}#pwBox.pw-voll .pw-f-violett{color:#7b3fb5}#pwBox.pw-voll .pw-f-grau{color:#757575}
@media (max-width:600px){#pwBox.pw-voll #pwInhalt{padding:22px 16px;margin-top:8px}.pw-lz{padding:4px 6px}.pw-ib{min-width:34px;height:34px;padding:0 6px}.pw-wt{font-size:.82rem}.pw-tr{display:none}.pw-menu{position:fixed;left:8px;right:8px;top:auto;bottom:8px}}
.pw-edit font[size="2"]{font-size:.85em}.pw-edit font[size="5"]{font-size:1.25em}.pw-edit font[size="6"]{font-size:1.5em}
.pw-edit span[style*="background"],.pw-edit font[style*="background"]{background:#fff59d!important;color:#1d1d1d}
.pw-f-rot{color:#c62828}.pw-f-orange{color:#e06c00}.pw-f-gruen{color:#2e7d32}.pw-f-blau{color:#1565c0}.pw-f-violett{color:#7b3fb5}.pw-f-grau{color:#757575}
@media (prefers-color-scheme:dark){.pw-f-rot{color:#ff7a7a}.pw-f-orange{color:#ffa75a}.pw-f-gruen{color:#7ad07f}.pw-f-blau{color:#7fb6ff}.pw-f-violett{color:#c59bff}.pw-f-grau{color:#b0b0b0}}
.pw-g-s{font-size:.85em}.pw-g-l{font-size:1.25em}.pw-g-xl{font-size:1.5em}
.pw-m{background:#fff59d;color:#1d1d1d;border-radius:2px;padding:0 2px}
.pw-edit td,.pw-edit th{min-width:60px}
.pw-edit img{cursor:pointer}.pw-edit img.pw-sel{outline:4px solid var(--accent);outline-offset:2px}
html[data-ansicht] .pw-od,html[data-ansicht] #pwInWord{display:none!important}.pw-wahl{margin:10px 0 14px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card,rgba(255,255,255,.04))}.pw-wahl p{margin:0 0 8px}.pw-od{margin:26px 0 0;padding:14px 0 0;border-top:1px solid var(--line)}
.pw-schritte{margin:6px 0 8px;padding-left:1.3em}.pw-schritte li{margin:4px 0}.pw-schritte a{color:var(--accent);font-weight:600}
#pwRecht .pw-row input{flex:1 1 220px;min-width:0;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
#pwRecht,#pwBearbWahl,.pw-offen{background:var(--surface);border:1px solid var(--line);border-radius:8px}
.pw-offen{margin:8px 0 18px;padding:12px 14px;color:var(--ink);font-size:.95rem;line-height:1.5}.pw-offen p{margin:0}
.pw-od h3{font:500 1.05rem/1.2 var(--display);margin:0 0 4px}
.pw-ref{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0;font-size:.88rem;color:var(--mute)}
/* Kopf der Startseite: Konto oben rechts, Lernen und Bereiche getrennt, Werkzeuge mit Luft */
.hero{position:relative}
.tools{margin:4px 0 18px!important;gap:6px}
.tools .btn{opacity:.92}
@media (min-width:700px){.hero .row{position:static}.hero #kontoBtn.konto{position:absolute;top:18px;right:0}.hero h1{padding-right:120px}#listBtn{margin-left:14px}.hero .row{align-items:center}}
@media (max-width:699px){.hero .row{display:grid!important;grid-template-columns:1fr 1fr;gap:8px}html[data-konto="menue"] .hero .row #lernBtn{grid-column:1/-1}#tools{gap:6px}#tools>.btn.small,#tools>.menu>summary.btn{padding-inline:8px}.hero .row .btn:not(#kontoBtn){width:100%;justify-content:center}}
#pwPrint{display:none}
@media print{body.pw-druck>*:not(#pwPrint){display:none!important}body.pw-druck #pwPrint{display:block;color:#000}
#pwPrint h1{font:600 20pt/1.2 Georgia,serif;margin:0 0 4pt}#pwPrint h2{font:600 15pt/1.2 Georgia,serif;margin:16pt 0 4pt;break-after:avoid}
#pwPrint table{border-collapse:collapse;width:100%;font-size:10pt;margin:6pt 0}#pwPrint td,#pwPrint th{border:1px solid #999;padding:3pt 5pt;text-align:left;vertical-align:top}
#pwPrint img{max-width:100%;max-height:9cm}#pwPrint .pw-doc{break-before:page}#pwPrint .pw-doc:first-of-type{break-before:auto}#pwPrint .pw-bildreihe td{border:0}}
@media (max-width:600px){#pwBox{padding:16px 14px 20px}.pw-grid{grid-template-columns:1fr 1fr;gap:9px}.pw-kt b{font-size:.95rem}}
`;document.head.appendChild(st)}
/* ---- Fenster ---- */
function pwBox(){let d=$("pwBox");if(d)return d;
  d=document.createElement("dialog");d.id="pwBox";d.className="shbox";d.setAttribute("aria-labelledby","pwT");
  /* nur ein Klick ausserhalb des Fensters schliesst es (nicht ein Klick auf den Rand) */
  d.addEventListener("click",e=>{if(e.target!==d||(PWC&&PWC.edit))return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});
  d.addEventListener("click",pwKlick);d.addEventListener("input",pwEingabe);d.addEventListener("change",pwWechsel);
  /* Leiste: Markierung sichern, bevor der Knopf den Fokus nimmt */
  const sichern=e=>{if(!PWC||!PWC.edit||!e.target.closest("#pwLeiste"))return;pwAuswahlMerken();if(e.target.closest("button")&&e.type==="mousedown")e.preventDefault()};
  d.addEventListener("pointerdown",sichern,true);d.addEventListener("mousedown",sichern,true);d.addEventListener("touchstart",sichern,{capture:true,passive:true});
  d.addEventListener("close",()=>pwlStop());for(const k of ["wheel","touchmove"])d.addEventListener(k,()=>{if(PWV)PWV.hand=Date.now()},{passive:true});
  d.addEventListener("beforeinput",e=>{if(PWC&&PWC.edit&&e.target.id==="pwInhalt")pwSnap(true)});
  d.addEventListener("input",e=>{if(PWC&&PWC.edit&&e.target.id==="pwInhalt")pwGeaendert()});
  /* Bilder mit Strg+V oder Hineinziehen einfügen */
  d.addEventListener("paste",e=>{if(!PWC||!PWC.edit||!e.target.closest||!e.target.closest("#pwInhalt"))return;const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();pwAuswahlMerken();pwBildEinfuegen(f)}});
  d.addEventListener("dragover",e=>{if(PWC&&PWC.edit&&e.target.closest&&e.target.closest("#pwInhalt"))e.preventDefault()});
  d.addEventListener("drop",e=>{if(!PWC||!PWC.edit||!e.target.closest||!e.target.closest("#pwInhalt"))return;const f=[...(e.dataTransfer&&e.dataTransfer.files||[])].find(x=>/^image\//.test(x.type));if(!f)return;e.preventDefault();
    const r=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;if(r){const s=getSelection();s.removeAllRanges();s.addRange(r);pwAuswahlMerken()}pwBildEinfuegen(f)});
  d.addEventListener("change",e=>{if(e.target.id==="pwPt"&&PWC&&PWC.edit){pwSchriftPt(+e.target.value);return}if(e.target.id==="pwBildBreite"&&PWC&&PWC.edit){pwBildBreite(+e.target.value);return}if(e.target.id==="pwAbsatz"&&PWC&&PWC.edit){pwSnap();pwAuswahlHer();document.execCommand("formatBlock",false,"<"+e.target.value+">");pwGeaendert()}});
  d.addEventListener("scroll",()=>{if(PWC&&PWC.edit)pwGriff()},true);window.addEventListener("resize",()=>{if(PWC&&PWC.edit)pwGriff()});
  d.addEventListener("pointerover",e=>{const g=e.target.closest("[data-pw-grid]");if(!g)return;const [z,sp]=g.dataset.pwGrid.split(",").map(Number);g.parentElement.querySelectorAll("[data-pw-grid]").forEach(x=>{const [a,c]=x.dataset.pwGrid.split(",").map(Number);x.classList.toggle("an",a<=z&&c<=sp)});$("pwRasterInfo").textContent=z+" × "+sp+" Tabelle"});
  d.addEventListener("keydown",e=>{
    if(e.target.id==="pwFrIn"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();const k=$("pwFrAuf");if(k&&!k.hidden)k.click();return}
    if(!PWC||!PWC.edit)return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();const k=$("pwSpeichern");if(k&&!k.disabled)k.click();return}
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key.toLowerCase()==="z"||e.key.toLowerCase()==="y")&&e.target.tagName!=="INPUT"){e.preventDefault();pwUndo(e.key.toLowerCase()==="y"||e.shiftKey);return}
    if(e.key==="Enter"&&e.target.id==="pwPt"){e.preventDefault();pwSchriftPt(+e.target.value);return}
    if(e.key==="Enter"&&e.target.id==="pwBildBreite"){e.preventDefault();pwBildBreite(+e.target.value);return}
    if(e.key==="Escape"){const m=document.querySelector("#pwLeiste .pw-menu:not([hidden])");if(m){e.preventDefault();pwMenuZu();pwAuswahlHer()}}
  });
  /* Escape oder Klick daneben: nicht schliessen, solange Änderungen nicht gespeichert sind */
  d.addEventListener("cancel",e=>{if(pwSteckZu()){e.preventDefault();return}{const m=$("pwMehr");if(m&&m.open){e.preventDefault();m.open=false;m.querySelector("summary").focus();return}}if(PWC&&PWC.edit){e.preventDefault();if(PWC.dirty)pwMsg("Du hast noch nicht gespeichert. Tippe auf «Speichern» oder «Abbrechen».",true);else{pwEdit(false)}}});
  d.addEventListener("error",e=>{if(e.target.matches&&e.target.matches(".pw-k img,.pw-kb"))e.target.style.visibility="hidden"},true);   /* Titelbild ohne Internet */
  document.body.appendChild(d);return d}
async function pwOpen(id,such){pwVorgabe();pwlStop();
  const d=pwBox();if(!d.open)d.showModal();
  if(id){await pwDoku(id);return}
  PWC=null;
  d.innerHTML=`<h2 id="pwT">Pflanzenwerk</h2><p class="qhint">Deine Lerndokus mit den Pflanzen, mit denen du gearbeitet hast.</p><p class="pw-msg">Wird geladen …</p>`;
  const alle=await pwDocs(),o=pwLoad(),docs=alle.filter(x=>!x.weg);
  if(docs.some(x=>x.wahl))await pwSzenen();
  const karte=x=>{const n=pwPflanzen(o,x.id).length;return `<button type="button" class="pw-k" data-pw="${esc(x.id)}">${x.bild||x.wahl||x.foto?`<img src="${esc(pwBildVon(x)||"/pflanzenwerk/eigene.svg")}"${pwFotoAttr(x)} alt="" loading="lazy">`:`<span class="pw-ph" aria-hidden="true">${esc((x.name||"?")[0])}</span>`}<span class="pw-kt"><b>${esc(x.name)}</b><span class="pw-h">${esc(x.herkunft)}${x.own?" · selber hochgeladen":""}</span><span class="pw-n">${pwAnz(n)}</span></span></button>`};
  d.innerHTML=`<h2 id="pwT">Pflanzenwerk</h2>
<p class="qhint">Deine Lerndokus mit den Pflanzen, mit denen du gearbeitet hast. Tippe auf eine Lerndoku zum Lesen und um Pflanzen hinzuzufügen.</p>
${docs.length?`<div class="pw-suche"><input type="search" id="pwAlleSuche" placeholder="In allen Lerndokus suchen" aria-label="In allen Lerndokus suchen" autocomplete="off" enterkeyhint="search"></div><div id="pwTreffer"></div>
<div class="pw-grid">${docs.map(karte).join("")}</div>`:`<p class="pw-leer">Noch keine Lerndoku. Schreib deine erste Lerndoku direkt hier oder lade eine Word-Datei hoch – danach kannst du ihr die Pflanzen zuordnen.</p>`}
<div class="pw-row"><button type="button" class="btn primary" id="pwSchreiben">Neue Lerndoku schreiben</button><button type="button" class="btn" id="pwNeu">Word-Datei hochladen</button>${docs.length?`<button type="button" class="btn" id="pwUeber">Pflanzen-Übersicht</button><button type="button" class="btn" id="pwDruckAlle">Übersicht drucken</button>`:""}<button type="button" class="btn" id="pwZu">Schliessen</button></div>

<div id="pwSchreibForm" class="pw-form" hidden>
<label for="pwSchreibName">Titel der neuen Lerndoku</label><input type="text" id="pwSchreibName" maxlength="80" placeholder="z. B. Hecke schneiden" autocomplete="off">
<label for="pwSchreibHer">Art</label><select id="pwSchreibHer"><option>Lerndoku</option><option>Schulauftrag</option><option>Anderes</option></select>
<p class="pw-msg">Du bekommst eine Vorlage mit den üblichen Kapiteln (Einleitung, Arbeitsablauf, Fehler, PSA, Materialliste …) und schreibst direkt hier.</p>
<p class="pw-msg" id="pwSchreibMsg" role="status"></p>
<div class="pw-row"><button type="button" class="btn primary" id="pwSchreibOk">Erstellen und schreiben</button><button type="button" class="btn" id="pwSchreibAb">Abbrechen</button></div></div>
<div id="pwNeuForm" class="pw-form" hidden>
<label for="pwNeuName">Name der Lerndoku</label><input type="text" id="pwNeuName" maxlength="80" placeholder="z. B. Hecke schneiden" autocomplete="off">
<label for="pwNeuHer">Art</label><select id="pwNeuHer"><option>Lerndoku</option><option>Schulauftrag</option><option>Anderes</option></select>
<label for="pwNeuFile">Word-Datei (.docx, höchstens 20 MB)</label><input type="file" id="pwNeuFile" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
<p class="pw-msg" id="pwNeuMsg" role="status"></p>
<div class="pw-row"><button type="button" class="btn primary" id="pwNeuOk">Hochladen</button><button type="button" class="btn" id="pwNeuAb">Abbrechen</button></div></div>`;
  pwFotosEinsetzen(d);PWSi.forEach((x,k)=>{if(!docs.some(y=>y.id===k))PWSi.delete(k)});
  const f=$("pwAlleSuche");if(f&&such){f.value=such;await pwAlleSuchen(such)}
}
/* ---- In allen Lerndokus suchen. Beim ersten Suchen wird jede Lerndoku in Stellen zerlegt (Absatz, Listenpunkt, Tabellenzeile),
   danach geht es sofort. Alle Wörter müssen an der gleichen Stelle stehen; ein Tipp öffnet die Lerndoku genau dort. ---- */
let PWSq="",PWSlauf=0,PWSuhr=0,PWSr=[];const PWSi=new Map(),PWS_WAS="h1,h2,h3,h4,p,li,tr,figcaption,pre";
const pwStelleText=e=>(e.tagName==="TR"?[...e.cells].map(z=>z.textContent.trim()).filter(Boolean).join(" · "):e.textContent).replace(/\s+/g," ").trim();
async function pwStellen(doc){
  const offen=doc.od?await pwOffen(doc.id):null,k=(offen?offen.t:"")+"|"+(doc.t||0),c=PWSi.get(doc.id);if(c&&c.k===k)return c.L;
  let h="";try{h=offen?offen.html:(await pwInhalt(doc)).html}catch(e){}
  const L=[];let kap="";
  for(const e of new DOMParser().parseFromString(String(h||""),"text/html").body.querySelectorAll(PWS_WAS)){
    if(e.parentElement.closest("li,tr,figcaption"))continue;
    const t=pwStelleText(e),titel=/^H\d$/.test(e.tagName);if(!t)continue;if(titel)kap=t;L.push({t,k:titel?"":kap,h:titel,f:fold(t)})}
  if(L.length)PWSi.set(doc.id,{k,L});return L;
}
/* Ausschnitt um den ersten Treffer, die gesuchten Wörter angestrichen */
function pwAuszug(t,W){
  let f="";const M=[],S=[];for(let i=0;i<t.length;i++){const c=fold(t[i]);for(let j=0;j<c.length;j++)M.push(i);f+=c}
  for(const w of W)for(let p=f.indexOf(w);p>=0;p=f.indexOf(w,p+w.length))S.push([M[p],M[p+w.length-1]+1]);
  S.sort((a,b)=>a[0]-b[0]);const a=S.length?S[0][0]:0,von=a>70?t.lastIndexOf(" ",a-45)+1:0;let bis=Math.min(t.length,von+190);if(bis<t.length)bis=Math.max(t.lastIndexOf(" ",bis),S.length?S[0][1]:0);
  let o=von?"… ":"",i=von;for(const [x,y] of S){if(x<i||y>bis)continue;o+=esc(t.slice(i,x))+"<mark>"+esc(t.slice(x,y))+"</mark>";i=y}
  return o+esc(t.slice(i,bis))+(bis<t.length?" …":"");
}
async function pwAlleSuchen(q){
  const el=$("pwTreffer"),g=document.querySelector("#pwBox .pw-grid"),W=[...new Set(fold(q).split(/\s+/).filter(Boolean))],an=W.join("").length>2,lauf=++PWSlauf;if(!el||!g)return;
  PWSq=an?q:"";g.hidden=an;if(!an){el.innerHTML="";el.dataset.fertig=q;return}
  if(!PWSi.size)el.innerHTML='<p class="pw-msg">Die Lerndokus werden durchsucht …</p>';
  const R=(await Promise.all((await pwDocs()).filter(x=>!x.weg).map(async d=>({d,titel:W.every(w=>fold(d.name).includes(w)),T:(await pwStellen(d)).filter(x=>W.every(w=>x.f.includes(w)))})))).filter(x=>x.titel||x.T.length);
  if(lauf!==PWSlauf||!el.isConnected)return;
  R.sort((a,b)=>b.titel-a.titel||b.T.length-a.T.length);PWSr=R.map(x=>x.T.map(t=>({id:x.d.id,t:t.t,W})));
  const n=R.reduce((s,x)=>s+x.T.length,0),zeile=(x,i,j)=>`<button type="button" class="pw-t" data-pw-stelle="${i}:${j}">${x.k?`<small>${esc(x.k)}</small>`:""}${pwAuszug(x.t,W)}</button>`;
  el.innerHTML=R.length?`<p class="pw-msg" role="status">${n===1?"1 Stelle":n+" Stellen"} in ${R.length===1?"1 Lerndoku":R.length+" Lerndokus"}</p>`+R.map((x,i)=>`<section class="pw-t-doku"><h3><button type="button" data-pw="${esc(x.d.id)}">${esc(x.d.name)}</button></h3>${x.T.slice(0,3).map((t,j)=>zeile(t,i,j)).join("")}${x.T.length>3?`<button type="button" class="pw-t-mehr" data-pw-tmehr="${i}">${x.T.length-3===1?"1 weitere Stelle":x.T.length-3+" weitere Stellen"} zeigen</button><div hidden>${x.T.slice(3).map((t,j)=>zeile(t,i,j+3)).join("")}</div>`:""}</section>`).join("")
    :`<p class="pw-msg" role="status">Nichts gefunden zu «${esc(q)}». Versuch ein kürzeres Wort.</p>`;
  el.dataset.fertig=q;
}
/* Von einem Treffer gekommen: zur Stelle fahren und sie anstreichen (nur Anzeige, gehört nicht zum Text) */
function pwZielWeg(){document.querySelectorAll("#pwInhalt .pw-fund").forEach(x=>{x.classList.remove("pw-fund");if(!x.className)x.removeAttribute("class")});try{CSS.highlights.delete("pwfund")}catch(e){}}
function pwZiel(){
  const z=PWC&&PWC.ziel,box=$("pwInhalt"),d=$("pwBox");if(!z||!box||PWC.edit)return;pwZielWeg();
  const e=[...box.querySelectorAll(PWS_WAS)].find(x=>pwStelleText(x)===z.t);if(!e)return;e.classList.add("pw-fund");
  try{const N=[],tw=document.createTreeWalker(e,4);while(tw.nextNode())N.push(tw.currentNode);const R=[];for(const n of N){let f="";const M=[];for(let i=0;i<n.data.length;i++){const c=fold(n.data[i]);for(let j=0;j<c.length;j++)M.push(i);f+=c}
    for(const w of z.W)for(let p=f.indexOf(w);p>=0;p=f.indexOf(w,p+w.length)){const r=new Range();r.setStart(n,M[p]);r.setEnd(n,M[p+w.length-1]+1);R.push(r)}}if(R.length)CSS.highlights.set("pwfund",new Highlight(...R))}catch(x){}
  /* beim ersten Mal und wenn Bilder darüber nachladen, solange man nicht selber gescrollt hat */
  const hin=()=>{if(PWC&&PWC.ziel===z&&e.isConnected&&(z.y===undefined||Math.abs(d.scrollTop-z.y)<4)){e.scrollIntoView({block:"center"});z.y=d.scrollTop}};
  hin();box.querySelectorAll("img").forEach(i=>{if(!i.complete)i.addEventListener("load",hin,{once:true})});
}
/* Anfrage an eine KI. Sind alle Gratis-KIs nur kurz besetzt (429 mit Wartezeit), wartet es und fragt von selber nochmals, höchstens dreimal.
   sagen(Text) zeigt an, was los ist, da() sagt, ob man die Antwort noch will. Gibt die Antwort zurück, null wenn niemand mehr wartet, oder wirft einen verständlichen Fehler. */
async function pwKiFrag(pfad,was,sagen,da){
  for(let i=0;;i++){
    let r;try{r=await fetch(pfad,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(was)})}catch(e){throw new Error("Keine Verbindung zum Internet. Versuch es nochmals, wenn du online bist.")}
    if(r.ok){const j=await r.json().catch(()=>null);if(j)return j}
    if(r.status!==429)throw new Error("Die KI hat nicht geantwortet. Versuch es später nochmals.");
    const s=+r.headers.get("retry-after")||0;if(!s)throw new Error("Die Gratis-KI ist für heute ausgelastet. Versuch es morgen nochmals.");
    if(i>2||s>120)throw new Error("Die Gratis-KI ist gerade besetzt. Versuch es in ein paar Minuten nochmals.");
    sagen(`Die Gratis-KI ist gerade besetzt. In ${s} Sekunden geht es von selber weiter …`);await new Promise(f=>setTimeout(f,s*1000+400));if(!da())return null;sagen("");
  }
}
/* ---- Rechtschreibung prüfen: eine KI sucht Fehler, eine zweite bestätigt sie (/api/pw-korrektur), hier geht man sie einzeln durch wie in Word.
   Geändert wird nur, was man antippt, nur die falschen Zeichen (Fettes bleibt fett), und «Rückgängig» nimmt es zurück. ---- */
let PWK=null;
const PWK_WAS="h2,h3,h4,p,li,td,th,figcaption";
/* die Textstücke eines Absatzes; bei einem Punkt mit Unterpunkten der Text davor (die Unterpunkte sind eigene Absätze) */
const pwkText=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),N=[];while(w.nextNode()&&w.currentNode.parentElement.closest(PWK_WAS)===e)N.push(w.currentNode);return N},pwkRoh=e=>pwkText(e).map(n=>n.data).join(""),
  pwkBloecke=()=>[...$("pwInhalt").querySelectorAll(PWK_WAS)].filter(e=>!e.querySelector(PWK_WAS)||pwkRoh(e).trim());
/* Stelle eines Vorschlags im Text suchen: Zeichen von–bis im Absatz, nur der Teil, der wirklich anders wird */
function pwkStelle(x){
  const B=pwkBloecke(),such=e=>{
    const roh=pwkRoh(e),M=[];let t="";for(let i=0;i<roh.length;i++){if(/\s/.test(roh[i])){if(!t||t.endsWith(" "))continue;t+=" "}else t+=roh[i];M.push(i)}
    const p=t.indexOf(x.f);if(p<0||t.indexOf(x.f,p+1)>=0)return null;
    let a=0,z=0;while(a<x.f.length&&a<x.r.length&&x.f[a]===x.r[a])a++;while(z<x.f.length-a&&z<x.r.length-a&&x.f[x.f.length-1-z]===x.r[x.r.length-1-z])z++;
    const bis=x.f.length-z,von=a<x.f.length?M[p+a]:M[p+a-1]+1;return {e,von,bis:bis>a?M[p+bis-1]+1:von,neu:x.r.slice(a,x.r.length-z),t,p,M}};
  const hier=B[x.n]&&such(B[x.n]);if(hier)return hier;const L=B.map(such).filter(Boolean);return L.length===1?L[0]:null;
}
function pwkRange(s){
  const r=document.createRange();let n=0,a=null,z=null;
  for(const k of pwkText(s.e)){const l=k.data.length;if(!a&&s.von<=n+l&&(s.von>n||n===0||s.bis>s.von&&s.von>=n)&&!(s.bis>s.von&&s.von===n+l))a=[k,s.von-n];if(!z&&s.bis<=n+l&&(s.bis>n||n===0))z=[k,s.bis-n];n+=l}
  if(!a||!z)return null;r.setStart(a[0],a[1]);r.setEnd(z[0],z[1]);return r;
}
function pwkSetzen(x){
  const s=pwkStelle(x),r=s&&pwkRange(s);if(!r)return false;const k=r.startContainer,o=r.startOffset;
  if(k===r.endContainer)k.data=k.data.slice(0,o)+s.neu+k.data.slice(r.endOffset);else{r.deleteContents();k.data=k.data.slice(0,o)+s.neu+k.data.slice(o)}return true;
}
function pwkWeg(){PWK=null;$("pwBox").classList.remove("pw-korr");const l=$("pwKorrLeiste");if(l){l.hidden=true;l.innerHTML=""}try{CSS.highlights.delete("pwkorr")}catch(e){}}
function pwkZeigen(fokus){
  const k=PWK,l=$("pwKorrLeiste");if(!k||!l||!PWC||!PWC.edit)return;let s=null;
  while(k.i<k.L.length&&!(s=pwkStelle(k.L[k.i])))k.L.splice(k.i,1);   /* inzwischen selber geändert */
  try{CSS.highlights.delete("pwkorr")}catch(e){}
  const x=k.L[k.i],zu='<button type="button" class="btn small" id="pwkZu">Schliessen</button>';l.hidden=false;$("pwBox").classList.toggle("pw-korr",!!x||k.holt);
  if(!x){l.innerHTML=`<p class="pw-msg${k.err?" err":""}" role="status">${esc(k.err||(k.holt?k.msg||`Der Text wird geprüft${k.T>1?`, Teil ${k.k+1} von ${k.T}`:""}. Das dauert ${k.T>1?"pro Teil ":""}etwa eine halbe Minute …`:k.ja+k.nein?`Fertig: ${k.ja} übernommen, ${k.nein} so gelassen.${k.ja?" Vergiss nicht zu speichern.":""}`:k.weg?"Fertig.":"Keine Fehler gefunden."))}</p>${zu}`;return}
  /* anzeigen: ganze Wörter, alt durchgestrichen, neu markiert, mit etwas Text darum herum */
  let a=0,z=0;const f=x.f,n=x.r;while(a<f.length&&a<n.length&&f[a]===n[a])a++;while(z<f.length-a&&z<n.length-a&&f[f.length-1-z]===n[n.length-1-z])z++;
  while(a>0&&!/\s/.test(f[a-1]))a--;while(z>0&&!/\s/.test(f[f.length-z]))z--;
  let vor=s.t.slice(Math.max(0,s.p-48),s.p),nach=s.t.slice(s.p+f.length,s.p+f.length+48);const vw=s.p>48,nw=s.p+f.length+48<s.t.length;if(vw)vor=vor.replace(/^\S*\s/,"");if(nw)nach=nach.replace(/\s\S*$/,"");
  l.innerHTML=`<p class="pwk-s">${vw?"… ":""}${esc(vor+f.slice(0,a))}<del>${esc(f.slice(a,f.length-z))}</del> <ins>${esc(n.slice(a,n.length-z))}</ins>${esc(f.slice(f.length-z)+nach)}${nw?" …":""}</p>
<p class="pw-msg" role="status">Vorschlag ${k.ja+k.nein+1} von ${k.ja+k.nein+k.L.length-k.i}${k.holt?" (es wird noch weiter geprüft)":""}${x.g?`: ${esc(x.g)}`:""}.${x.u?" Das hat nur eine KI geprüft, schau genau hin.":""}</p>
<div class="pw-row"><button type="button" class="btn small primary" id="pwkJa">Übernehmen</button><button type="button" class="btn small" id="pwkNein">So lassen</button>${k.L.length-k.i>1&&!k.holt&&!k.L.slice(k.i).some(y=>y.u)?`<button type="button" class="btn small" id="pwkAlle">Alle übernehmen</button>`:""}${zu}</div>`;
  /* im Text die ganzen Wörter anstreichen */
  const bis=Math.max(a+1,f.length-z),r=pwkRange({e:s.e,von:s.M[s.p+Math.min(a,f.length-1)],bis:s.M[s.p+Math.min(bis,f.length)-1]+1});if(r){try{CSS.highlights.set("pwkorr",new Highlight(r))}catch(e){}(r.startContainer.parentElement||s.e).scrollIntoView({block:"center"})}
  if(fokus){const b=$("pwkJa");if(b)b.focus({preventScroll:true})}
}
async function pwkStart(){
  if(!PWC||!PWC.edit)return;const T=[];let a=[],n=0;
  pwkBloecke().forEach((e,i)=>{const t=pwkRoh(e).replace(/\s+/g," ").trim().slice(0,1500);if(t.length<8||!/\p{L}{3}/u.test(t))return;if(n+t.length>5000){T.push(a);a=[];n=0}a.push({n:i,t});n+=t.length});if(a.length)T.push(a);
  ["pwSuchLeiste","pwEntwurfLeiste"].forEach(k=>{$(k).hidden=true});const k=PWK={L:[],i:0,ja:0,nein:0,T:T.length,k:0,holt:true,err:"",msg:"",weg:0};pwkZeigen();
  const namen=new Set(ALL.flatMap(p=>fold(p.la).split(/[^a-z]+/)).filter(w=>w.length>3)),W=t=>fold(t).split(/[^a-z0-9]+/).filter(Boolean);
  for(const abs of T){
    try{
      const j=await pwKiFrag("/api/pw-korrektur",{absaetze:abs},t=>{k.msg=t;if(!k.L[k.i])pwkZeigen()},()=>PWK===k);if(PWK!==k||!j)return;
      for(const y of Array.isArray(j.fehler)?j.fehler:[]){const x={n:+y.n,f:String(y.f||""),r:String(y.r||""),g:String(y.g||"").slice(0,60),u:j.geprueft===false};if(!x.f||!x.r||x.f===x.r)continue;
        const neu=new Set(W(x.r));if(W(x.f).some(w=>!neu.has(w)&&namen.has(w))){k.weg++;continue}k.L.push(x)}   /* botanische Namen bleiben */
    }catch(e){if(PWK!==k)return;k.err=e.message;break}
    k.k++;pwkZeigen();
  }
  k.holt=false;pwkZeigen();
}
function pwkKlick(id){
  const k=PWK;if(id==="pwkZu"){pwkWeg();return}if(!k)return;
  if(id==="pwkJa"){pwSnap();const g=pwkSetzen(k.L[k.i]);k.i++;if(g){k.ja++;pwGeaendert()}pwkZeigen(true);return}
  if(id==="pwkNein"){k.i++;k.nein++;pwkZeigen(true);return}
  if(id==="pwkAlle"){pwSnap();for(;k.i<k.L.length;k.i++)if(pwkSetzen(k.L[k.i]))k.ja++;pwGeaendert();pwkZeigen()}
}
/* ---- Lerndoku vorlesen: Absatz für Absatz mit der Stimme des Geräts (dieselbe wie im Hör-Modus), geht auch ohne Internet.
   Absatz und Satz sind angestrichen. Wer einen Absatz antippt, hört dort weiter. ---- */
let PWV=null;
const PWV_KEY="pkc:lies",PWV_TEMPO=[1,1.25,1.5,.8],pwlT=n=>String(n).replace(".",",")+"×";
const PWV_KURZ=/(?:^|[\s(])(?:[a-zäöü]|\d{1,2}|ca|bzw|usw|etc|evtl|inkl|exkl|max|min|mind|nr|abb|tab|vgl|bspw|ggf|sog|resp|kap|art|bsp|spp|sp|var|subsp|ssp|std|stk)$/i;
const pwlBloecke=()=>{const b=$("pwInhalt");return b?[...b.querySelectorAll(PWS_WAS)].filter(e=>!e.parentElement.closest("li,tr,figcaption")&&!e.closest(".pw-info")&&/[\p{L}\d]/u.test(e.textContent)):[]};
/* Text eines Absatzes und zu jedem Zeichen, wo es steht. Zwischen Zellen kommt ein Komma, zwischen Unterpunkten ein Punkt. */
function pwlText(e){
  const M=[],w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t="",vor=null;
  while(w.nextNode()){
    const n=w.currentNode,k=n.parentElement.closest("td,th,li,p,h1,h2,h3,h4,figcaption");if(!n.data.trim()){if(t&&!t.endsWith(" ")){t+=" ";M.push(M[M.length-1])}continue}
    if(vor&&k!==vor){const z=M[t.trimEnd().length-1];t=t.trimEnd();M.length=t.length;for(const c of (/[.!?:;,]$/.test(t)?"":/^T[DH]$/.test(vor.tagName)?",":".")+" "){t+=c;M.push(z)}}vor=k;
    for(let i=0;i<n.data.length;i++){const c=/\s/.test(n.data[i])?" ":n.data[i];if(c===" "&&(!t||t.endsWith(" ")))continue;t+=c;M.push([n,i])}
  }
  return {t,M};
}
/* in Sätze teilen (nicht nach «z. B.», «ca.», «1.»), lange Sätze an einem Komma: manche Browser verstummen sonst mitten im Satz */
function pwlStuecke(t){
  const E=[],R=/[.!?:;]+[»”")]*(?=\s|$)/g,S=[];let m,a=0;
  while((m=R.exec(t)))if(m[0][0]!=="."||!PWV_KURZ.test(t.slice(Math.max(0,m.index-14),m.index)))E.push(R.lastIndex);
  if(E[E.length-1]!==t.length)E.push(t.length);
  for(const z of E){
    while(z-a>210){let x=t.lastIndexOf(", ",a+190)+1;if(x<a+60)x=t.lastIndexOf(" ",a+190);if(x<=a)x=a+190;S.push([a,x]);a=x}
    if(/[\p{L}\d]/u.test(t.slice(a,z)))S.push([a,z]);a=z;
  }
  return S;
}
const pwlSprich=t=>t.replace(/(\d)\s*[–-]\s*(?=\d)/g,"$1 bis ").replace(/\s*(?:→|⇒|=>)\s*/g,", dann ").replace(/\s*&\s*/g," und ").replace(/×/g," mal ").replace(/[«»„“”"•*_#|]/g," ").replace(/\s+/g," ").trim();
function pwlAb(){document.querySelectorAll(".pw-lies-an").forEach(e=>{e.classList.remove("pw-lies-an");if(!e.className)e.removeAttribute("class")});try{CSS.highlights.delete("pwlies")}catch(e){}}
function pwlMark(e,T,[a,z]){
  const l=PWV;if(!e.classList.contains("pw-lies-an")){pwlAb();e.classList.add("pw-lies-an")}while(a<z&&T.t[a]===" ")a++;while(z>a+1&&T.t[z-1]===" ")z--;
  const r=document.createRange();r.setStart(...T.M[a]);r.setEnd(T.M[z-1][0],T.M[z-1][1]+1);try{CSS.highlights.set("pwlies",new Highlight(r))}catch(x){}
  /* mitscrollen, ausser man hat eben selber gescrollt */
  const q=r.getBoundingClientRect(),d=$("pwBox").getBoundingClientRect(),b=$("pwLies");if(b&&Date.now()-l.hand>6000&&(q.top<d.top+8||q.bottom>b.getBoundingClientRect().top-10))(r.startContainer.parentElement||e).scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}
function pwlZeigen(fokus){
  const l=PWV,b=$("pwLies");if(!l||!b)return;
  const i=Math.min(l.i,l.B.length-1),kap=l.B.slice(0,i+1).reverse().find(e=>/^H\d$/.test(e.tagName)),rest=l.B.slice(l.i).reduce((n,e)=>n+e.textContent.length,0)/(14*l.tempo)/60;
  const ohne=HV.length&&!hVoices().length?`<span>Dieses Gerät hat keine deutsche Stimme, darum klingt es falsch.</span>`:"";
  b.innerHTML=l.fertig?`<div class="pwl-t"><b>Fertig vorgelesen</b></div><div class="pwl-k"><button type="button" class="btn small primary" id="pwlVonVorn">Nochmals von vorne</button><button type="button" class="btn small" id="pwlZu">Schliessen</button></div>`
    :`<div class="pwl-t"><b>${esc(kap?kap.textContent.trim():PWC&&PWC.doc?PWC.doc.name:"")}</b><span>${rest<1?"noch unter 1 Minute":`noch etwa ${Math.round(rest)} ${Math.round(rest)===1?"Minute":"Minuten"}`}</span>${ohne}</div>
<div class="pwl-k"><button type="button" class="btn small pwl-i" id="pwlZur" aria-label="Absatz zurück" title="Absatz zurück">${HPREV}</button><button type="button" class="btn small primary pwl-i" id="pwlPause" aria-label="${l.pause?"Weiter vorlesen":"Pause"}" title="${l.pause?"Weiter vorlesen":"Pause"}">${l.pause?HPLAY:HPAUSE}</button><button type="button" class="btn small pwl-i" id="pwlVor" aria-label="Nächster Absatz" title="Nächster Absatz">${HNEXT}</button><button type="button" class="btn small" id="pwlTempo" aria-label="Tempo: ${pwlT(l.tempo)}" title="Tempo ändern">${pwlT(l.tempo)}</button><button type="button" class="btn small pwl-i" id="pwlZu" aria-label="Vorlesen beenden" title="Vorlesen beenden">${ICO('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`;
  const f=fokus&&$(fokus);if(f)f.focus({preventScroll:true});
}
async function pwlLock(){const l=PWV;try{if(l&&!l.lock&&navigator.wakeLock){const w=await navigator.wakeLock.request("screen");if(PWV!==l||l.pause){w.release();return}l.lock=w;w.addEventListener("release",()=>{if(l.lock===w)l.lock=null})}}catch(e){}}
function pwlLockWeg(l){if(l.lock){try{l.lock.release()}catch(e){}l.lock=null}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&PWV&&!PWV.pause&&!PWV.fertig)pwlLock()});
async function pwlRun(){
  const l=PWV;if(!l)return;const tok=++l.tok,los=()=>PWV===l&&l.tok===tok&&!l.pause;let zeig=-1,warten=0;
  while(los()){
    if(l.i>=l.B.length){l.fertig=true;pwlAb();pwlLockWeg(l);pwlZeigen(document.activeElement&&document.activeElement.closest("#pwLies")?"pwlVonVorn":"");return}
    const e=l.B[l.i];
    if(!e.isConnected){   /* neu gezeichnet (mit Word abgeglichen): die gleiche Stelle wieder suchen */
      const B=pwlBloecke();if(!B.length){if(++warten>60){pwlStop();return}await hWait(200);continue}
      const g=B.map((x,i)=>x.textContent.trim()===e.textContent.trim()?i:-1).filter(i=>i>=0).sort((a,b)=>Math.abs(a-l.i)-Math.abs(b-l.i));l.B=B;l.i=g.length?g[0]:Math.min(l.i,B.length-1);if(!g.length)l.j=0;zeig=-1;continue}
    const T=pwlText(e),S=pwlStuecke(T.t);
    if(l.j>=S.length){l.i++;l.j=0;await hWait(/^H\d$/.test(e.tagName)?450:250);continue}
    if(zeig!==l.i){zeig=l.i;const a=document.activeElement;pwlZeigen(a&&a.closest("#pwLies")?a.id:"")}
    pwlMark(e,T,S[l.j]);await hSay(pwlSprich(T.t.slice(...S[l.j])),l.tempo);if(!los())return;l.j++;
  }
}
/* Pause, Absatz vor und zurück, Tempo: sauber abbrechen und neu beginnen (iPhone: im gleichen Tippen etwas Stummes sagen) */
function pwlSpring(fn,fokus){
  const l=PWV;if(!l)return;l.tok++;try{speechSynthesis.cancel()}catch(e){}fn(l);
  if(l.pause)pwlLockWeg(l);else{l.fertig=false;hUnlock();pwlLock();setTimeout(()=>{if(PWV===l&&!l.pause)pwlRun()},80)}pwlZeigen(fokus);
}
function pwlStart(){
  const box=$("pwInhalt");if(!box||!PWC||PWC.edit||!HEAR_OK)return;pwlStop();
  const B=pwlBloecke();if(!B.length){pwMsg("In dieser Lerndoku steht noch nichts zum Vorlesen.");return}
  const oben=$("pwBox").getBoundingClientRect().top+40,i=box.getBoundingClientRect().top<oben?Math.max(0,B.findIndex(e=>e.getBoundingClientRect().bottom>oben)):0,t=+store.get(PWV_KEY);
  hStop();PWV={B,i,j:0,tok:0,pause:false,fertig:false,tempo:PWV_TEMPO.includes(t)?t:1,hand:0,lock:null};
  $("pwBox").insertAdjacentHTML("beforeend",`<div class="pw-lies" id="pwLies" role="group" aria-label="Vorlesen"></div>`);pwMsg("");pwlZeigen("pwlPause");pwlRun();pwlLock();
}
function pwlStop(){const l=PWV;if(!l)return;PWV=null;l.tok++;try{speechSynthesis.cancel()}catch(e){}pwlLockWeg(l);pwlAb();const b=$("pwLies");if(b)b.remove()}
function pwlHier(ziel){const l=PWV,i=l.B.findIndex(e=>e.contains(ziel));if(i>=0)pwlSpring(l=>{l.i=i;l.j=0;l.pause=false;l.hand=0})}
function pwlKlick(id){
  if(id==="pwlZu"){pwlStop();const m=document.querySelector("#pwMehr summary");if(m)m.focus({preventScroll:true});return}
  if(id==="pwlVonVorn"){pwlSpring(l=>{l.i=0;l.j=0;l.pause=false;l.hand=0},"pwlPause");return}
  if(id==="pwlPause"){pwlSpring(l=>{l.pause=!l.pause},id);return}
  if(id==="pwlVor"){pwlSpring(l=>{l.i=Math.min(l.B.length-1,l.i+1);l.j=0;l.hand=0},id);return}
  if(id==="pwlZur"){pwlSpring(l=>{if(!l.j||l.i===0)l.i=Math.max(0,l.i-1);l.j=0;l.hand=0},id);return}
  if(id==="pwlTempo"){pwlSpring(l=>{l.tempo=PWV_TEMPO[(PWV_TEMPO.indexOf(l.tempo)+1)%PWV_TEMPO.length];store.set(PWV_KEY,String(l.tempo))},id)}
}
/* ---- «Mich abfragen»: Fragen aus der eigenen Lerndoku. Eine KI schreibt sie, der Server lässt nur durch, was wirklich im Text steht (/api/pw-fragen).
   Sie bleiben auf dem Gerät und im Konto (pwdocs/fragen-…), die KI braucht es nur für neue. Gelöschte bleiben als Marke stehen, damit sie nicht wieder kommen.
   g = wie oft nacheinander auf Anhieb gewusst (ab 2 sitzt sie und kommt erst nach zwei Wochen wieder), l = zuletzt gefragt. ---- */
let PWQ=null;
const pwFrN=x=>fold(x).replace(/[^a-z0-9]+/g," ").trim(),pwFrSitzt=x=>x.g>1&&Date.now()-x.l<14*864e5*(x.g-1);
const PW_FUELL=/^(aber|alle[mnrs]?|also|ander[enr]*|auch|beim|dabei|dadurch|damit|dann|darauf|dass|dazu|denn|deren|deshalb|diese[mnrs]?|doch|dort|durch|eine[mnrs]?|etwas|haben|immer|jede[mnrs]?|kann|keine?[nr]?|konnen|mehr|muss|mussen|nach|nicht|noch|oder|ohne|sehr|sich|sind|sonst|statt|uber|unter|viele?|weil|wenn|werden|wird|zwischen)$/;
async function pwFrLaden(id){
  const lies=r=>{try{const a=JSON.parse(r&&r.html||"[]");return Array.isArray(a)?a:[]}catch(e){return []}},hier=await pwIdbGet("fragen-"+id),M=new Map();let dort=null;
  if(pwFs())try{dort=await pwFsGet("fragen-"+id)}catch(e){}
  for(const x of [...lies(hier),...lies(dort)]){if(!x||typeof x!=="object")continue;const y={f:String(x.f||"").slice(0,220),a:String(x.a||"").slice(0,320),s:String(x.s||"").slice(0,400),g:Math.max(0,Math.min(9,Math.floor(+x.g)||0)),l:Math.max(0,+x.l||0)},k=pwFrN(y.f),z=M.get(k);if(x.weg)y.weg=1;
    if(k&&(y.a&&y.s||y.weg)&&(!z||y.l>z.l||y.weg))M.set(k,y)}
  return [...M.values()];
}
function pwFrSichern(q){const r={id:"fragen-"+q.id,html:JSON.stringify(q.L),text:"",name:"",t:Date.now()};pwIdbPut(r).catch(()=>{});clearTimeout(q.uhr);q.uhr=setTimeout(()=>{Promise.resolve(pwFsPut(r.id,r)).catch(()=>{})},1500)}
/* Text in Teile schneiden, wenn möglich vor einem Kapitel (die KI liest höchstens 9000 Zeichen auf einmal) */
function pwFrTeile(S){
  const T=[];let a=[],n=0;const zu=()=>{if(a.some(x=>!x.startsWith("## ")))T.push(a.join("\n"));a=[];n=0};
  for(const x of S){const z=((x.h?"## ":"")+x.t).slice(0,2000);if(n+z.length>8500||x.h&&n>4500)zu();a.push(z);n+=z.length+1}
  zu();return T;
}
const pwFrDa=q=>q.L.filter(x=>!x.weg&&q.N.includes(pwFrN(x.s)));   /* nur Fragen, deren Satz noch in der Lerndoku steht */
function pwFrRunde(q){
  const A=pwFrDa(q),off=A.filter(x=>!pwFrSitzt(x)),w=new Map(A.map(x=>[x,Math.random()]));
  q.R=(off.length?off:A).sort((x,y)=>x.g-y.g||(x.l&&y.l?0:x.l-y.l)||w.get(x)-w.get(y)).slice(0,10);q.i=0;q.n=q.R.length;q.gut=0;q.auf=false;q.ein="";q.msg="";q.err=false;q.v=q.n?"frage":"ende";
}
async function pwFrHolen(q,teile){
  if(q.holt)return;q.holt=true;q.msg="";q.err=false;pwFrZeigen(q);let neu=0,err="";
  const T=q.T.map(t=>{const n=pwFrN(t);return {t,d:q.L.filter(y=>!y.weg&&n.includes(pwFrN(y.s))).length/n.length}}).sort((a,b)=>a.d-b.d).slice(0,teile);
  for(const x of T){
    try{
      const j=await pwKiFrag("/api/pw-fragen",{name:q.doc.name,text:x.t,n:Math.max(4,Math.min(8,Math.round(x.t.length/700))),alt:q.L.map(y=>y.f).slice(-60)},t=>{q.msg=t;pwFrZeigen(q,q.v==="frage")},()=>PWQ===q);if(!j){q.holt=false;return}
      const M=new Set(q.L.map(y=>pwFrN(y.f)));
      for(const y of Array.isArray(j.fragen)?j.fragen:[]){const f=String(y&&y.f||"").slice(0,220),k=pwFrN(f);if(!k||M.has(k)||!y.a||!y.s)continue;M.add(k);q.L.push({f,a:String(y.a).slice(0,320),s:String(y.s).slice(0,400),g:0,l:0});neu++}
    }catch(e){err=e.message;break}
    if(neu){pwFrSichern(q);if(q.v!=="frage"){pwFrRunde(q);pwFrZeigen(q)}}
  }
  q.holt=false;q.err=!!err;q.msg=err||(neu?"":"Die KI hat keine neuen Fragen gefunden.");if(q.v==="lade")q.v="ende";pwFrZeigen(q,q.v==="frage");
}
/* Wichtige Wörter der richtigen Antwort, die in der eigenen Antwort noch fehlen */
function pwFrFehlt(a,ein){
  const E=pwFrN(ein).split(" "),st=w=>w.slice(0,Math.max(4,w.length-2)),L=[];
  for(const roh of a.split(/[\s\/]+/)){const w=pwFrN(roh);if(!w||w.includes(" ")||PW_FUELL.test(w)||w.length<4&&!/\d/.test(w))continue;
    if(/\d/.test(w)?!E.includes(w):!E.some(e=>e.length>3&&(e.startsWith(st(w))||w.startsWith(st(e)))))L.push(roh.replace(/^[^\p{L}\d]+|[^\p{L}\d%°]+$/gu,""))}
  return [...new Set(L)];
}
function pwFrZeigen(q,nurMsg){
  const el=$("pwQuiz");if(!el||PWQ!==q)return;
  if(nurMsg){const m=$("pwFrMsg");if(m){m.textContent=q.msg;m.classList.toggle("err",q.err)}return}
  const A=pwFrDa(q),sitzt=A.filter(pwFrSitzt).length,msg=q.msg||(q.holt?"Die KI liest deine Lerndoku und schreibt Fragen. Das dauert etwa eine halbe Minute …":""),x=q.R[q.i];let h="",fok="";
  if(q.v==="frage"&&x){
    const nochmal=q.i>=q.n,gl=pwFrN(x.a)===pwFrN(x.s),F=q.auf&&q.ein.trim()?pwFrFehlt(x.a,q.ein):null;
    h=`<p class="qhint">${nochmal?`Nochmals: ${q.R.length-q.i===1?"noch 1 Frage":"noch "+(q.R.length-q.i)+" Fragen"}`:`Frage ${q.i+1} von ${q.n}`}</p>
<p class="pw-fr-f" id="pwFrF" tabindex="-1">${esc(x.f)}</p>
<label for="pwFrIn">Deine Antwort (aufschreiben musst du sie nicht)</label><textarea id="pwFrIn" rows="3" enterkeyhint="done"${q.auf?" readonly":""}>${esc(q.ein)}</textarea>
<div class="pw-row"><button type="button" class="btn primary" id="pwFrAuf"${q.auf?" hidden":""}>Antwort zeigen</button></div>
<div class="pw-fr-l" id="pwFrLoes"${q.auf?"":" hidden"}>${q.auf?`<p class="pw-fr-a">${esc(x.a)}</p>${F?`<p class="pw-msg" id="pwFrFehlt">${F.length?"In deiner Antwort fehlt noch: "+esc(F.join(", ")):"Alle wichtigen Wörter sind in deiner Antwort."}</p>`:""}
<p class="pw-msg">${gl?"":`In deiner Lerndoku steht: «${esc(x.s)}» `}<button type="button" class="pw-zur" id="pwFrStelle">In der Lerndoku zeigen</button></p>
<div class="pw-row"><button type="button" class="btn primary" id="pwFrJa">Gewusst</button><button type="button" class="btn" id="pwFrNein">Nochmals üben</button></div>`:""}</div>`;
    fok=q.auf?"pwFrJa":matchMedia("(pointer:fine)").matches?"pwFrIn":"pwFrF";
  }else if(q.v==="ende"){
    h=(q.n?`<p class="pw-fr-f" id="pwFrF" tabindex="-1">${q.gut} von ${q.n} auf Anhieb gewusst</p>`:"")+(A.length?`<p class="pw-msg">${sitzt} von ${A.length} Fragen zu dieser Lerndoku sitzen. Eine Frage sitzt, wenn du sie zweimal nacheinander auf Anhieb weisst.</p>`:"");fok=q.n?"pwFrF":"";
  }
  el.innerHTML=h+`<p class="pw-msg${q.err?" err":""}" id="pwFrMsg" role="status">${esc(msg)}</p>
<div class="pw-row pw-fr-fuss">${q.v==="frage"?`<button type="button" class="pw-zur" id="pwFrWeg">Diese Frage löschen</button>`:q.v==="ende"&&!q.holt?`${A.length?`<button type="button" class="btn primary" id="pwFrNochmal">Nächste Runde</button>`:""}${q.T.length?`<button type="button" class="btn" id="pwFrNeu">Neue Fragen</button>`:""}`:""}</div>`;
  const f=fok&&$(fok);if(f)f.focus({preventScroll:fok!=="pwFrJa"});if(!q.auf)$("pwBox").scrollTop=0;
}
async function pwFragen(){
  const doc=PWC&&PWC.doc;if(!doc)return;pwlStop();const weiter=PWQ&&PWQ.id===doc.id&&PWQ.v==="frage";
  const q=weiter?PWQ:PWQ={id:doc.id,doc,L:[],R:[],T:[],N:"",i:0,n:0,gut:0,v:"lade",auf:false,ein:"",msg:"",err:false,holt:false};PWC=null;
  pwBox().innerHTML=`<button type="button" class="pw-zur" id="pwFrZu">← ${esc(doc.name)}</button><h2 id="pwT">Mich abfragen</h2><div id="pwQuiz"></div>`;pwFrZeigen(q);if(weiter)return;
  const S=await pwStellen(doc);q.S=S;q.T=pwFrTeile(S);q.N=pwFrN(S.map(x=>x.t).join(" "));
  if(q.T.join("").length<150){q.T=[];q.v="ende";q.msg="In dieser Lerndoku steht noch zu wenig Text zum Abfragen.";pwFrZeigen(q);return}
  q.L=await pwFrLaden(doc.id);if(PWQ!==q)return;
  if(pwFrDa(q).length){pwFrRunde(q);pwFrZeigen(q)}else await pwFrHolen(q,4);
}
function pwFrKlick(id){
  const q=PWQ,x=q&&q.R[q.i];if(!q)return;
  if(id==="pwFrZu"){pwDoku(q.id);return}
  if(id==="pwFrAuf"){q.ein=$("pwFrIn").value.slice(0,600);q.auf=true;pwFrZeigen(q);return}
  if(id==="pwFrStelle"){const n=pwFrN(x.s),z=q.S.find(y=>pwFrN(y.t).includes(n));pwDoku(q.id,z?{t:z.t,W:[fold(x.s)]}:null);return}
  if(id==="pwFrJa"||id==="pwFrNein"){
    const erst=q.i<q.n,ja=id==="pwFrJa";if(erst){x.g=ja?Math.min(9,x.g+1):0;if(ja)q.gut++}else if(!ja)x.g=0;x.l=Date.now();if(!ja)q.R.push(x);
    q.i++;q.auf=false;q.ein="";if(q.i>=q.R.length)q.v="ende";pwFrSichern(q);pwFrZeigen(q);return}
  if(id==="pwFrWeg"){x.weg=1;x.l=Date.now();const vor=q.R.slice(0,Math.min(q.i,q.n)).filter(y=>y!==x).length;q.n=q.R.slice(0,q.n).filter(y=>y!==x).length;q.i=q.i>=q.n+1?q.n+q.R.slice(q.n+1,q.i).filter(y=>y!==x).length:vor;q.R=q.R.filter(y=>y!==x);
    q.auf=false;q.ein="";if(q.i>=q.R.length)q.v="ende";pwFrSichern(q);pwFrZeigen(q);toast("Frage gelöscht.");return}
  if(id==="pwFrNochmal"){pwFrRunde(q);pwFrZeigen(q);return}
  if(id==="pwFrNeu"){pwFrHolen(q,pwFrDa(q).length?2:4);return}
}
async function pwDoku(id,ziel){
  pwlStop();const d=pwBox(),docs=await pwDocs(),doc=docs.find(x=>x.id===id);
  if(doc&&doc.wahl)await pwSzenen();
  if(!doc){toast("Diese Lerndoku gibt es nicht mehr.");pwOpen();return}
  PWC={id,doc,text:doc.text||"",ansicht:doc.od&&navigator.onLine!==false?"live":"gespeichert",ziel:ziel||null};
  const dl=`<button type="button" class="btn small" id="pwWord">Word herunterladen</button>`+(doc.built&&!doc.t?`<a class="btn small" href="${esc(doc.pdf)}" target="_blank" rel="noopener">PDF öffnen</a>`:"");
  d.innerHTML=`<button type="button" class="pw-zur" id="pwZurueck">← Alle Lerndokus</button>
<div class="pw-kopfz">${doc.bild||doc.wahl||doc.foto?`<img class="pw-kb" src="${esc(pwBildVon(doc)||"/pflanzenwerk/eigene.svg")}"${pwFotoAttr(doc)} alt="">`:""}<div><h2 id="pwTitel">${esc(doc.name)}</h2><p class="qhint">${esc(doc.herkunft)}${doc.own?", selber erstellt":""} <button type="button" class="pw-zur" id="pwKopfBearb">Titel und Titelbild ändern</button></p></div></div>
<div id="pwKopf" class="pw-form" hidden></div>
<div class="pw-akt"><button type="button" class="btn small primary" id="pwBearb">Bearbeiten</button>${window.PK_API&&!window.PK_ANSICHT?`<button type="button" class="btn small" id="pwFragen">${PWQ&&PWQ.id===doc.id&&PWQ.v==="frage"?"Weiter abfragen":"Mich abfragen"}</button>`:""}${doc.od?`<a class="btn small" id="pwInWord" href="${esc(doc.od)}" target="_blank" rel="noopener noreferrer">In Word öffnen</a>`:""}<details class="menu" id="pwMehr"><summary class="btn small">Mehr</summary><div class="menu-p">${HEAR_OK?`<button type="button" class="btn small" id="pwVorlesen">Vorlesen</button>`:""}${window.PK_API&&!window.PK_ANSICHT?`<button type="button" class="btn small" id="pwKorrMehr">Rechtschreibung prüfen</button>`:""}${dl}<button type="button" class="btn small" id="pwDruck">Drucken</button><button type="button" class="btn small" id="pwVerlauf" aria-expanded="false" aria-controls="pwVerl"${doc.od?" hidden":""}>Ältere Versionen</button><button type="button" class="btn small" id="pwVersion"${doc.od?" hidden":""}>Neue Version hochladen</button><button type="button" class="btn small danger" id="pwWeg">Lerndoku löschen</button></div></details><input type="file" id="pwFile" hidden accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></div>
<p class="pw-msg" id="pwMsg" role="status"></p>
<section class="pw-verlauf" id="pwVerl" hidden aria-labelledby="pwVerT"></section>
<section class="pw-pfl" aria-labelledby="pwPflT"><h3 id="pwPflT">Pflanzen in dieser Lerndoku</h3>
<div id="pwPfl"></div>
<div class="pw-row"><button type="button" class="btn small primary" id="pwWahlKnopf" aria-expanded="false" aria-controls="pwWahl">Pflanzen auswählen</button><button type="button" class="btn small" id="pwText">Pflanzen im Text finden</button>${window.PK_API?`<button type="button" class="btn small" id="pwKi">KI-Vorschlag</button>`:""}<button type="button" class="btn small" id="pwLernen" hidden>Diese Pflanzen lernen</button><button type="button" class="btn small" id="pwFilter" hidden>In der Pflanzenliste zeigen</button></div>
<div id="pwWahl" class="pw-wahl" hidden>
<div class="pw-wahl-kopf"><input type="search" id="pwWahlSuche" placeholder="Suchen (Latein oder Deutsch)" aria-label="Pflanzen suchen" autocomplete="off"><select id="pwWahlTyp" aria-label="Pflanzenart"><option value="">Alle Arten</option>${(typeof TYPEN!=="undefined"?TYPEN:[]).map(t=>`<option>${esc(t)}</option>`).join("")}</select><label class="pw-nur"><input type="checkbox" id="pwWahlNur"> nur ausgewählte</label><span class="pw-msg" id="pwWahlZahl" role="status"></span></div>
<div class="pw-wahl-liste" id="pwWahlListe"></div></div>
<div id="pwVor" role="status"></div></section>
<div id="pwAnsicht"></div><nav class="pw-toc" id="pwToc" aria-label="Kapitel"></nav>
<div id="pwLeiste" class="pw-leiste" role="toolbar" aria-label="Bearbeiten" hidden>
<div class="pw-lz">
<select id="pwAbsatz" aria-label="Absatzart" title="Absatzart"><option value="p">Text</option><option value="h2">Titel</option><option value="h3">Untertitel</option></select>
<i class="pw-tr"></i>
<button type="button" class="pw-ib" data-pw-cmd="bold" title="Fett (Strg+B)" aria-label="Fett"><b>B</b></button><button type="button" class="pw-ib" data-pw-cmd="italic" title="Kursiv (Strg+I)" aria-label="Kursiv"><i>I</i></button><button type="button" class="pw-ib" data-pw-cmd="underline" title="Unterstrichen (Strg+U)" aria-label="Unterstrichen"><u>U</u></button>
<span class="pw-pop"><button type="button" class="pw-ib" id="pwFarbeKnopf" title="Schriftfarbe" aria-label="Schriftfarbe" aria-haspopup="true" aria-expanded="false"><span class="pw-a">A</span><span class="pw-abar"></span></button>
<div class="pw-menu" id="pwFarbeMenu" hidden role="menu">${PW_FARBEN.map(([k,n,h])=>`<button type="button" role="menuitem" data-pw-farbe="${k}"><i class="pw-fb" style="background:${h||"#1b1b1b"}"></i>${n}</button>`).join("")}</div></span>
<button type="button" class="pw-ib" id="pwMark" title="Markieren (gelb)" aria-label="Markieren"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l5 5-9 9H6v-5l9-9zM4 21h16"/></svg></button>
<label class="pw-ptw" title="Schriftgrösse in pt (Text zuerst markieren)"><input type="number" id="pwPt" min="6" max="72" step="1" list="pwPtListe" placeholder="11" aria-label="Schriftgrösse in pt"><span>pt</span></label><datalist id="pwPtListe">${[8,9,10,11,12,14,16,18,20,24,28,32,36,48].map(n=>`<option value="${n}">`).join("")}</datalist>
<i class="pw-tr"></i>
<button type="button" class="pw-ib" data-pw-cmd="insertUnorderedList" title="Liste mit Punkten" aria-label="Liste mit Punkten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button><button type="button" class="pw-ib" data-pw-ausr="l" title="Linksbündig" aria-label="Linksbündig"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg></button><button type="button" class="pw-ib" data-pw-ausr="c" title="Zentriert" aria-label="Zentriert"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg></button><button type="button" class="pw-ib" data-pw-ausr="r" title="Rechtsbündig" aria-label="Rechtsbündig"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg></button>
<i class="pw-tr"></i>
<button type="button" class="pw-ib" data-pw-cmd="insertOrderedList" title="Nummerierte Liste" aria-label="Nummerierte Liste"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10M4 4v4M3 18h3l-3 3h3"/></svg></button>
<button type="button" class="pw-ib" data-pw-cmd="outdent" title="Einzug verkleinern" aria-label="Einzug verkleinern"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H10M20 12H10M20 18H10M7 9l-3 3 3 3"/></svg></button><button type="button" class="pw-ib" data-pw-cmd="indent" title="Einzug vergrössern (Liste eine Stufe tiefer)" aria-label="Einzug vergrössern"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H10M20 12H10M20 18H10M4 9l3 3-3 3"/></svg></button>
<i class="pw-tr"></i>
<button type="button" class="pw-ib" data-pw-cmd="superscript" title="Hochgestellt (m²)" aria-label="Hochgestellt"><span>x<sup>2</sup></span></button><button type="button" class="pw-ib" data-pw-cmd="subscript" title="Tiefgestellt (CO₂)" aria-label="Tiefgestellt"><span>x<sub>2</sub></span></button>
<span class="pw-pop"><button type="button" class="pw-ib pw-wt" id="pwZeichenKnopf" title="Sonderzeichen" aria-haspopup="true" aria-expanded="false">Ω ▾</button>
<div class="pw-menu pw-zmenu" id="pwZeichenMenu" hidden>${["°C","°","²","³","×","–","→","±","½","¼","≈","≤","≥","µ","‰","€","«","»","✓","•"].map(z=>`<button type="button" data-pw-zeichen="${z}">${z}</button>`).join("")}</div></span>
<span class="pw-pop"><button type="button" class="pw-ib" id="pwLinkKnopf" title="Link einfügen" aria-label="Link einfügen" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1"/></svg></button>
<div class="pw-menu pw-lmenu" id="pwLinkMenu" hidden><label class="pw-ml" for="pwLinkUrl">Adresse (https://…)</label><input type="url" id="pwLinkUrl" placeholder="https://"><button type="button" class="btn small primary" id="pwLinkOk">Link setzen</button></div></span>
<button type="button" class="pw-ib" id="pwLinie" title="Trennlinie" aria-label="Trennlinie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18"/></svg></button>
<button type="button" class="pw-ib" id="pwFormatWeg" title="Formatierung entfernen" aria-label="Formatierung entfernen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12M10 4l-3 16M4 20l16-16"/></svg></button>
<button type="button" class="pw-ib" id="pwSuchKnopf" title="Suchen und Ersetzen" aria-label="Suchen und Ersetzen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 110-14 7 7 0 010 14zM21 21l-5-5"/></svg></button>${window.PK_API?`<button type="button" class="pw-ib pw-txt" id="pwKorr" title="Rechtschreibung und Grammatik prüfen">Rechtschreibung</button>`:""}
<i class="pw-tr"></i>
<button type="button" class="pw-ib pw-wt" id="pwBildNeu" title="Bild einfügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01"/></svg> Bild</button><input type="file" id="pwBildDatei" accept="image/*" hidden>
<span class="pw-pop"><button type="button" class="pw-ib pw-wt" id="pwTabKnopf" title="Tabelle einfügen" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 10h16M4 15h16M10 5v14M15 5v14"/></svg> Tabelle ▾</button>
<div class="pw-menu pw-rmenu" id="pwTabMenu" hidden><div class="pw-raster">${Array.from({length:48},(_,i)=>`<button type="button" data-pw-grid="${Math.floor(i/6)+1},${i%6+1}" aria-label="${Math.floor(i/6)+1} Zeilen, ${i%6+1} Spalten"></button>`).join("")}</div><p class="pw-rinfo" id="pwRasterInfo">Grösse wählen</p></div></span>
<i class="pw-tr"></i>
<button type="button" class="pw-ib" id="pwUndo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3"/></svg></button><button type="button" class="pw-ib" id="pwRedo" title="Wiederholen (Strg+Y)" aria-label="Wiederholen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3"/></svg></button>
<span class="pw-sp"></span><span class="pw-stat" id="pwStat" role="status"></span>
<button type="button" class="btn small" id="pwAbbr">Abbrechen</button><button type="button" class="btn small primary" id="pwSpeichern" title="Speichern (Strg+S)">Speichern</button></div>
<div class="pw-kontext" id="pwSuchLeiste" hidden><b>Suchen</b><input type="search" id="pwSuchWas" placeholder="Suchen" aria-label="Suchen"><input type="text" id="pwSuchMit" placeholder="Ersetzen durch" aria-label="Ersetzen durch"><button type="button" class="chip" id="pwSuchWeiter">Weitersuchen</button><button type="button" class="chip" id="pwErsetzAlle">Alle ersetzen</button><span class="pw-msg" id="pwSuchInfo" role="status"></span><button type="button" class="chip" id="pwSuchZu">Schliessen</button></div>
<div class="pw-kontext" id="pwKorrLeiste" hidden></div>
<div class="pw-kontext" id="pwEntwurfLeiste" hidden><span id="pwEntwurfInfo"></span><button type="button" class="chip" id="pwEntwurfHer">Wiederherstellen</button><button type="button" class="chip" id="pwEntwurfWeg">Verwerfen</button></div>
<div class="pw-kontext" id="pwBildLeiste" hidden><b>Bild</b><label class="pw-ptw">Breite <input type="number" id="pwBildBreite" min="40" max="900" step="10" aria-label="Bildbreite in Pixel"><span>px</span></label><button type="button" class="chip" id="pwBildText">Bildunterschrift</button><button type="button" class="chip" data-pw-bildgr="200">Klein</button><button type="button" class="chip" data-pw-bildgr="320">Mittel</button><button type="button" class="chip" data-pw-bildgr="460">Gross</button><button type="button" class="chip" data-pw-bildgr="620">Ganze Breite</button><button type="button" class="chip danger" id="pwBildWeg">Bild löschen</button></div>
<div class="pw-kontext" id="pwTabLeiste" hidden><b>Tabelle</b><button type="button" class="chip" data-pw-tab="zeile">+ Zeile darunter</button><button type="button" class="chip" data-pw-tab="spalte">+ Spalte rechts</button><button type="button" class="chip" data-pw-tab="zeileweg">Zeile löschen</button><button type="button" class="chip" data-pw-tab="spalteweg">Spalte löschen</button><button type="button" class="chip danger" data-pw-tab="weg">Tabelle löschen</button></div>
</div>
<div class="pw-doku" id="pwInhalt"><p class="pw-msg">Wird geladen …</p></div>
<section class="pw-od" aria-labelledby="pwOdT"><h3 id="pwOdT">Mit Word verbinden (OneDrive)</h3>
<p class="pw-msg">Dann gibt es nur eine Version: Was du im Word änderst, steht auf der Seite, und was du hier änderst, steht im Word. So gehts:</p>
<ol class="pw-msg pw-schritte"><li>In OneDrive bei der Lerndoku auf <b>«Teilen»</b> tippen.</li><li><b>«Jeder mit dem Link»</b> und <b>«Kann bearbeiten»</b> wählen.</li><li><b>«Link kopieren»</b> und den Link hier einfügen.</li></ol>
<p class="pw-msg">Der Link liegt nur in deinem Konto. Gib ihn nicht weiter: Wer ihn hat, kann die Datei ändern. Leute mit deinem Freigabe-Code sehen ihn nie, nur den Inhalt.</p>${doc.od?`<p class="pw-msg">«Trennen»: Die Lerndoku bleibt mit dem letzten Stand hier, ist aber nicht mehr mit dem Word verbunden.</p>`:""}
<div class="pw-row"><input id="pwOd" type="text" placeholder="Link aus OneDrive einfügen" autocomplete="off" value="${esc(doc.od||"")}" aria-label="Freigabe-Link von OneDrive"><button type="button" class="btn small" id="pwOdOk">Verbinden</button>${doc.od?`<button type="button" class="btn small" id="pwOdWeg">Trennen</button>`:""}</div>
<p class="pw-msg" id="pwOdMsg" role="status"></p></section>`;
  pwMehrPlatz();pwFotosEinsetzen(d);pwPflZeigen();await pwInhaltZeigen();
}
const PW_VORLAGE=`<h2>1. Einleitung</h2><p>Worum geht es bei dieser Arbeit? Warum ist sie wichtig? Was beschreibe ich in dieser Lerndokumentation?</p>
<h2>2. Vorbereitung</h2><p>Was muss ich vorbereiten, bevor ich anfange?</p>
<h2>3. Arbeitsablauf</h2><h3>3.1 Erster Schritt</h3><p>So mache ich es …</p><h3>3.2 Zweiter Schritt</h3><p>…</p>
<h2>4. Pflege danach</h2><p>…</p>
<h2>5. Hygiene</h2><p>…</p>
<h2>6. Fehler, die passieren können</h2><ul><li>…</li></ul>
<h2>7. PSA (Persönliche Schutzausrüstung)</h2><ul><li>…</li></ul>
<h2>8. Materialliste</h2><ul><li>…</li></ul>`;
async function pwKopf(){
  const k=$("pwKopf");if(!k.hidden){k.hidden=true;return}
  const doc=PWC.doc,jetzt=doc.foto?await pwFotoHol(doc.id,doc.foto):"";
  PWC.kopf={foto:null,weg:false,hat:!!jetzt};
  k.innerHTML=`<label for="pwNameNeu">Titel</label><input type="text" id="pwNameNeu" maxlength="80" value="${esc(doc.name)}">
<p class="pw-lab">Titelbild</p>
<div class="pw-fotow"><img id="pwKopfVor" alt="Titelbild" src="${esc(jetzt||pwBildVon(doc)||"/pflanzenwerk/eigene.svg")}">
<div class="pw-row"><label class="btn small" for="pwKopfFoto">Eigenes Bild hochladen</label><input type="file" id="pwKopfFoto" accept="image/*" class="pw-vh-in">${jetzt?`<button type="button" class="btn small" id="pwKopfWeg">Eigenes Bild entfernen</button>`:""}</div></div>
<p class="pw-msg" id="pwKopfMsg" role="status"></p>
<div class="pw-row"><button type="button" class="btn primary" id="pwKopfOk">Speichern</button><button type="button" class="btn" id="pwKopfAb">Abbrechen</button></div>`;
  $("pwKopfFoto").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;$("pwKopfMsg").textContent="Bild wird vorbereitet …";
    try{const u=await pwFotoKlein(f);PWC.kopf.foto=u;PWC.kopf.weg=false;$("pwKopfVor").src=u;$("pwKopfMsg").textContent="Mit «Speichern» übernehmen."}
    catch(err){$("pwKopfMsg").textContent=err.message}});
  k.hidden=false;$("pwNameNeu").focus();
}
function pwMsg(t,err,el="pwMsg"){const m=$(el);if(m){m.textContent=t;m.classList.toggle("err",!!err)}}
function pwPflZeigenNurChips(){const w=$("pwWahl"),warZu=!w||w.hidden;if(warZu){pwPflZeigen();return}const sl=$("pwWahlListe").scrollTop;pwPflZeigen(true);$("pwWahlListe").scrollTop=sl}
function pwPflZeigen(ohneListe){
  if(!PWC)return;const o=pwLoad(),L=pwPflanzen(o,PWC.id);
  $("pwPflT").textContent="Pflanzen in dieser Lerndoku"+(L.length?" ("+L.length+")":"");for(const k of ["pwLernen","pwFilter"]){const b=$(k);if(b)b.hidden=!L.length}
  $("pwPfl").innerHTML=L.length?L.sort((a,b)=>a.la.localeCompare(b.la)).map(p=>`<span class="pw-pf" data-id="${esc(p.id)}"><button type="button" class="pw-zg" data-pw-zeig="${esc(p.id)}" title="Steckbrief zeigen"><i>${esc(p.la)}</i>${p.de?` <span>${esc(p.de)}</span>`:""}</button><button type="button" data-pw-weg="${esc(p.id)}" aria-label="${esc(p.la)} entfernen">×</button></span>`).join(""):`<span class="pw-msg">Noch keine Pflanzen. Tippe auf «Pflanzen auswählen» oder lass sie im Text finden.</span>`;
  if(!ohneListe)pwSuche();
}
/* alle Pflanzen der Liste zum Anhaken (mit Suche, Art und «nur ausgewählte»); die Liste wird nur beim Filtern neu gezeichnet */
function pwSuche(){
  const el=$("pwWahlListe");if(!el||!PWC||$("pwWahl").hidden)return;
  const q=fold($("pwWahlSuche").value).trim(),typ=$("pwWahlTyp").value,nur=$("pwWahlNur").checked,drin=new Set(pwLoad().p[PWC.id]||[]);
  const L=ALL.filter(p=>!p.deleted&&(!typ||(p.typs||[p.typ]).includes(typ))&&(!nur||drin.has(p.id))&&(!q||q.split(/\s+/).every(w=>fold(p.la+" "+p.de+" "+(p.syn||[]).join(" ")+" "+lsynNamen(p).join(" ")).includes(w)))).sort((a,b)=>a.la.localeCompare(b.la));
  el.innerHTML=L.length?L.map(p=>`<div class="pw-wz${drin.has(p.id)?" an":""}"><label><input type="checkbox" data-pw-wahl="${esc(p.id)}"${drin.has(p.id)?" checked":""}><span class="pw-wn"><i>${esc(p.la)}</i><span>${esc(p.de||"")}</span></span><small>${esc(p.typ||"")}</small></label><button type="button" class="pw-wi" data-pw-zeig="${esc(p.id)}" aria-label="Steckbrief von ${esc(p.la)}" title="Steckbrief">i</button></div>`).join(""):`<p class="pw-msg">Keine Pflanze gefunden.</p>`;
  pwWahlZahl();
}
function pwWahlZahl(){const z=$("pwWahlZahl");if(z&&PWC)z.textContent=pwPflanzen(pwLoad(),PWC.id).length+" ausgewählt"}
/* Steckbrief in einem kleinen Fenster über der Lerndoku: man bleibt in der Lerndoku */
function pwSteck(pid){
  const p=ALL.find(x=>x.id===pid);if(!p)return;let w=$("pwSteck");
  if(!w){w=document.createElement("div");w.id="pwSteck";w.className="pw-steck";w.setAttribute("role","dialog");w.setAttribute("aria-label","Steckbrief");$("pwBox").appendChild(w)}
  const war=S.open.has(pid);S.open.add(pid);let h="";try{h=card(p)}catch(e){h=`<p>${esc(p.la)}</p>`}if(!war)S.open.delete(pid);
  w.innerHTML=`<div class="pw-steck-in"><div class="pw-steck-kopf"><b>Steckbrief</b><span class="pw-sp"></span><button type="button" class="btn small" data-pw-liste="${esc(pid)}">In der Pflanzenliste öffnen</button><button type="button" class="btn small primary" id="pwSteckZu">Zurück zur Lerndoku</button></div><div class="pw-steck-karte">${h}</div></div>`;
  w.hidden=false;w.querySelectorAll(".pw-steck-karte .acts,.pw-steck-karte [data-act]").forEach(x=>x.remove());$("pwSteckZu").focus();
}
/* Übersicht: welche Pflanze ist in welchen Lerndokus */
let PWU=null;
async function pwUeber(){
  pwlStop();const d=pwBox(),docs=(await pwDocs()).filter(x=>!x.weg),o=pwLoad();PWC=null;PWU={docs};
  d.innerHTML=`<button type="button" class="pw-zur" id="pwZurueck">← Alle Lerndokus</button><h2 id="pwT">Pflanzen-Übersicht</h2><p class="qhint">Welche Pflanzen in welchen Lerndokus sind. Tippe auf eine Pflanze für den Steckbrief.</p>
<div class="pw-wahl-kopf"><input type="search" id="pwUeberSuche" placeholder="Pflanze suchen" aria-label="Pflanze suchen"><select id="pwUeberDoku" aria-label="Lerndoku"><option value="">Alle Lerndokus</option>${docs.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} (${pwPflanzen(o,x.id).length})</option>`).join("")}</select></div>
<div class="pw-ueber-docs">${docs.filter(x=>pwPflanzen(o,x.id).length).map(x=>`<button type="button" class="chip" data-pw-filter-doku="${esc(x.id)}" data-pw-name="${esc(x.name)}">${esc(x.name)}: ${pwPflanzen(o,x.id).length} in der Liste zeigen</button>`).join("")}</div>
<div class="pw-ueber" id="pwUeberListe"></div>`;
  pwUeberListe();
}
function pwUeberListe(){
  const el=$("pwUeberListe");if(!el||!PWU)return;const o=pwLoad(),q=fold($("pwUeberSuche").value).trim(),dk=$("pwUeberDoku").value;
  const zu=new Map();for(const x of PWU.docs)for(const p of pwPflanzen(o,x.id)){if(!zu.has(p.id))zu.set(p.id,[]);zu.get(p.id).push(x)}
  const L=[...zu.entries()].map(([id,ds])=>[ALL.find(p=>p.id===id),ds]).filter(([p,ds])=>p&&(!dk||ds.some(x=>x.id===dk))&&(!q||fold(p.la+" "+p.de+" "+lsynNamen(p).join(" ")).includes(q))).sort((a,b)=>a[0].la.localeCompare(b[0].la));
  el.innerHTML=L.length?`<p class="pw-msg">${L.length} ${L.length===1?"Pflanze":"Pflanzen"}</p>`+L.map(([p,ds])=>`<div class="pw-uz"><button type="button" class="pw-zg" data-pw-zeig="${esc(p.id)}"><i>${esc(p.la)}</i> <span>${esc(p.de||"")}</span></button><span class="pw-ud">${ds.map(x=>`<button type="button" class="chip" data-pw="${esc(x.id)}">${esc(x.name)}</button>`).join("")}</span></div>`).join(""):`<p class="pw-msg">Noch keine Pflanzen in deinen Lerndokus${q||dk?" für diese Suche":""}.</p>`;
}
function pwSteckZu(){const w=$("pwSteck");if(w&&!w.hidden){w.hidden=true;w.innerHTML="";return true}return false}
/* Filter in der Pflanzenliste: nur Pflanzen einer Lerndoku */
function pwListeFiltern(ids,name){oeWeg();window.PW_FILTER={ids:new Set(ids),name:"Lerndoku: "+name};$("pwBox").close();render();const l=$("list");if(l)l.scrollIntoView({behavior:"smooth",block:"start"});toast("Gefiltert: "+name+" ("+ids.length+")")}
function pwSetzen(ids,dazu){
  if(!PWC)return;const o=pwLoad(),a=new Set(Array.isArray(o.p[PWC.id])?o.p[PWC.id]:[]);
  ids.forEach(x=>dazu?a.add(x):a.delete(x));
  if(a.size)o.p[PWC.id]=[...a].slice(0,1000);else delete o.p[PWC.id];
  pwSave(o);pwPflZeigenNurChips();pwAutoKapitel();
  ids.forEach(x=>{if(S.open.has(x)&&typeof refreshCard==="function")refreshCard(x)});
  ids.forEach(x=>{const c=document.querySelector('#pwWahlListe input[data-pw-wahl="'+CSS.escape(x)+'"]');if(c){c.checked=!!dazu;c.closest(".pw-wz").classList.toggle("an",!!dazu)}});pwWahlZahl();
}
/* angehakte Pflanzen automatisch als letztes Kapitel (nur Anzeige, wird nicht gespeichert, aber gedruckt und nach Word exportiert) */
function pwAutoKapitel(){
  const box=$("pwInhalt");if(!box||!PWC||PWC.edit||!box.querySelector("h2,h3,p"))return;
  box.querySelectorAll(".pw-auto").forEach(x=>x.remove());
  const L=pwPflanzen(pwLoad(),PWC.id);
  if(L.length){
    const hs=[...box.querySelectorAll("h2")],m=hs.length&&/^\s*(\d+)\s*[.)]/.exec(hs[hs.length-1].textContent),tit=(m?(+m[1]+1)+". ":"")+"Pflanzen in dieser Lerndoku";
    const sec=document.createElement("section");sec.className="pw-auto";
    sec.innerHTML=`<h2 id="pw-pflanzen">${esc(tit)}</h2><ul class="pw-auto-l">${L.sort((a,b)=>a.la.localeCompare(b.la)).map(p=>`<li><button type="button" class="pw-zg" data-pw-zeig="${esc(p.id)}"><i>${esc(p.la)}</i>${p.de?" – "+esc(p.de):""}</button></li>`).join("")}</ul>`;
    box.append(sec);
  }
  const toc=$("pwToc");if(toc){const hs=[...box.querySelectorAll("h2[id]")];toc.innerHTML=hs.length>2?hs.map(h=>`<a href="#${h.id}">${esc(h.textContent)}</a>`).join(""):""}
}
function pwMehrPlatz(){const m=$("pwMehr");if(!m)return;m.addEventListener("toggle",()=>{if(!m.open)return;const p=m.querySelector(".menu-p"),d=$("pwBox").getBoundingClientRect();p.style.left="0";p.style.right="auto";const r=p.getBoundingClientRect();if(r.right>d.right-8)p.style.left=Math.max(d.left+8-m.getBoundingClientRect().left,d.right-8-r.right)+"px"})}
const pwWann=t=>{const d=new Date(t);return isNaN(d)?"":d.toLocaleString("de-CH",{dateStyle:"medium",timeStyle:"short"})};
const pwWordInfo=r=>`Mit Word verbunden${pwWann(r.stand)?", zuletzt geändert am "+esc(pwWann(r.stand)):""}. Du kannst hier oder im Word bearbeiten. Was du im Word änderst, erscheint hier von selber, meistens nach etwa einer halben Minute.`;
function pwWordZeig(html,info){
  const box=$("pwInhalt"),body=pwRein(html);pwAnker(body);box.replaceChildren(...body.childNodes);PWC.text=box.textContent.replace(/\s+/g," ").trim();
  box.insertAdjacentHTML("afterbegin",info[0]==="<"?`<div class="pw-info pw-offen" id="pwLive">${info}</div>`:`<p class="pw-info" id="pwLive">${info}</p>`);pwAutoKapitel();pwZiel();
}
/* Solange eine verbundene Lerndoku offen ist, schaut die Seite von selber nach, ob sie im Word geändert wurde (nur die Angaben zur Datei, wenige Bytes):
   alle 5 Sekunden, ohne Berührung nach zwei Minuten alle 15, nach einer halben Stunde jede Minute. Kommt man vom Word zurück auf den Tab, sofort. */
let PWwZeit=0,PWwAktiv=Date.now(),PWwLauf=false,PWoT=0,PWoN=0;
async function pwWach(jetzt){
  const doc=PWC&&PWC.doc;
  /* hier geändert und noch nicht im Word (meistens, weil es dort offen ist): zuerst alle 10 Sekunden nochmals versuchen, damit es nach dem Schliessen gleich drin ist */
  if(PWC&&PWC.offen&&!PWC.edit&&!document.hidden&&$("pwBox").open&&Date.now()-PWoT>(PWoN<12?1e4:PWoN<40?3e4:6e4)){PWoT=Date.now();PWoN++;pwNachholen();return}if(!doc||!doc.od||!PWC.stand||PWC.edit||PWwLauf||document.hidden||navigator.onLine===false||!$("pwBox").open)return;
  const ruhe=Date.now()-PWwAktiv,seit=Date.now()-PWwZeit;if(jetzt===true?seit<1500:seit<(ruhe<12e4?4900:ruhe<18e5?14900:59900))return;
  PWwLauf=true;PWwZeit=Date.now();const da=()=>PWC&&PWC.doc===doc&&PWC.stand&&!PWC.edit;
  try{const o=await pwOdItem(doc.od);if(!da()||pwOdStand(o.item)===PWC.stand)return;const r=await pwKopieAktuell(doc);if(da())pwWordNeu(r)}catch(e){}finally{PWwLauf=false}
}
setInterval(pwWach,1000);
{const da=()=>{PWwAktiv=Date.now();pwWach(true)};document.addEventListener("visibilitychange",()=>{if(!document.hidden)da()});addEventListener("focus",da);
for(const k of ["pointerdown","keydown","wheel"])document.addEventListener(k,()=>{PWwAktiv=Date.now()},{passive:true,capture:true})}
/* neuen Stand aus dem Word einsetzen: gleiche Stelle im Fenster, das Geänderte ist ein paar Sekunden angestrichen */
function pwWordNeu(r){
  const box=$("pwInhalt"),d=$("pwBox"),E=()=>[...box.querySelectorAll(PWS_WAS)].filter(e=>!e.closest(".pw-info,.pw-auto")&&!e.parentElement.closest("li,tr")),alt=new Map();
  for(const e of E()){const t=pwStelleText(e);alt.set(t,(alt.get(t)||0)+1)}
  const oben=d.getBoundingClientRect().top+8,a=E().find(e=>e.getBoundingClientRect().bottom>oben),at=a&&pwStelleText(a),ay=a&&a.getBoundingClientRect().top;let y=d.scrollTop;
  PWC.ziel=null;pwWordZeig(r.html,pwWordInfo(r));PWC.stand=r.stand||"";
  const N=E(),anker=at&&N.find(e=>pwStelleText(e)===at),hin=()=>{if(!anker||!anker.isConnected||y<4)return;d.scrollTop+=anker.getBoundingClientRect().top-ay;y=d.scrollTop};d.scrollTop=y;hin();
  Promise.all([...box.querySelectorAll("img")].map(i=>i.complete?0:i.decode().catch(()=>0))).then(()=>{if(Math.abs(d.scrollTop-y)<3)hin()});
  const neu=N.filter(e=>{const t=pwStelleText(e),n=alt.get(t)||0;if(n)alt.set(t,n-1);return t&&!n});
  neu.forEach(e=>e.classList.add("pw-neu"));setTimeout(()=>neu.forEach(e=>{e.classList.remove("pw-neu");if(!e.className)e.removeAttribute("class")}),7000);
  toast("Im Word geändert: Die Seite zeigt jetzt den neuen Stand.");
}
async function pwInhaltZeigen(){
  const box=$("pwInhalt"),doc=PWC&&PWC.doc;if(!box||!doc)return;
  $("pwAnsicht").innerHTML="";pwEdit(false);{const be=$("pwBearb");if(be)be.hidden=false}PWC.stand="";PWC.offen=false;
  if(doc.od){
    /* mit OneDrive verbunden: es gibt nur eine Version. Zuerst die Kopie zeigen (schnell, auch ohne Internet), dann mit Word abgleichen. */
    let kopie=null;const offen=await pwOffen(doc.id);if(doc.t){try{const r=await pwInhalt(doc);if(r&&r.eigen&&r.html)kopie=r}catch(e){}}
    if(!PWC||PWC.doc!==doc)return;
    const zeig=pwWordZeig,wann=pwWann;
    if(offen){if(!PWC.offen){PWC.offen=true;PWoT=Date.now();PWoN=0}   /* hier geändert, aber noch nicht im Word */
      zeig(offen.html,`<p><b>Noch nicht im Word</b> (geändert am ${esc(wann(offen.t))}). ${esc(offen.grund||"Wird gerade gespeichert …")} ${offen.art==="kontrolle"||offen.art==="browser"?"Lade die Word-Datei mit deinen Änderungen herunter und lege sie selber ins OneDrive.":"Die Seite versucht es von selber weiter."}</p><div class="pw-row"><button type="button" class="btn small primary" id="pwOffenJetzt">Jetzt versuchen</button><button type="button" class="btn small" id="pwOffenDatei">Als Word-Datei herunterladen</button><button type="button" class="btn small danger" id="pwOffenWeg">Änderung verwerfen</button></div>`);return}
    if(kopie)zeig(kopie.html,"Aus Word (OneDrive). Wird mit Word abgeglichen …");else{$("pwToc").innerHTML="";box.innerHTML=`<p class="pw-msg">Wird aus Word (OneDrive) geholt …</p>`}
    let r;try{r=await pwKopieAktuell(doc)}catch(e){
      if(!PWC||PWC.doc!==doc)return;
      if(kopie)zeig(kopie.html,`Ohne Verbindung zu OneDrive: du siehst den Stand vom ${esc(wann(kopie.t))}. ${esc(e.message)}`);
      else box.innerHTML=`<p class="pw-msg err">${esc(e.message)}</p>`;
      return;
    }
    if(!PWC||PWC.doc!==doc)return;
    zeig(r.html,pwWordInfo(r));PWC.stand=r.stand||"";
    return;
  }
  box.innerHTML=`<p class="pw-msg">Wird geladen …</p>`;
  let r;try{r=await pwInhalt(doc)}catch(e){box.innerHTML=`<p class="pw-msg err">Diese Lerndoku ist noch nicht auf diesem Gerät. Öffne sie einmal mit Internet, danach geht es auch ohne.</p>`;return}
  if(!PWC||PWC.doc!==doc)return;
  if(r.fehlt){box.innerHTML=`<p class="pw-msg">Der Inhalt ist nur auf dem Gerät gespeichert, auf dem du die Lerndoku hochgeladen hast. Lade sie hier mit «Neue Version hochladen» nochmals hoch.</p>`;$("pwToc").innerHTML="";return}
  const body=pwRein(r.html);pwAnker(body);box.replaceChildren(...body.childNodes);
  PWC.text=box.textContent.replace(/\s+/g," ").trim();
  if(r.eigen&&doc.built)box.insertAdjacentHTML("afterbegin",`<p class="pw-info">Du siehst deine geänderte Version vom ${new Date(r.t).toLocaleDateString("de-CH")}. <button type="button" class="pw-zur" id="pwOrig">Zurück zur Version der Seite</button></p>`);
  if(r.kopie)box.insertAdjacentHTML("afterbegin",'<p class="pw-info">Ohne Internet: du siehst die Kopie auf diesem Gerät.</p>');else if(doc.built&&!r.eigen)pwKopieMitBild(doc.id,r.html).catch(()=>{});
  pwAutoKapitel();pwZiel();
}
function pwVorschlag(L,titel,leer,vielleicht=[],gruende={},vTitel="Vielleicht – hake an, was stimmt:"){
  const el=$("pwVor");if(!el)return;
  if(!L.length&&!vielleicht.length){el.innerHTML=`<p class="pw-msg">${esc(leer)}</p>`;return}
  const zeile=(p,an)=>`<label><input type="checkbox" value="${esc(p.id)}"${an?" checked":""}><span><i>${esc(p.la)}</i>${p.de?" · "+esc(p.de):""}${gruende[p.id]?`<small class="pw-gr">${esc(gruende[p.id])}</small>`:""}</span></label>`;
  el.innerHTML=(L.length?`<p class="pw-msg">${esc(titel)}</p>${L.map(p=>zeile(p,true)).join("")}`:`<p class="pw-msg">${esc(leer)}</p>`)
    +(vielleicht.length?`<p class="pw-msg pw-vh">${esc(vTitel)}</p>${vielleicht.map(p=>zeile(p,false)).join("")}`:"")
    +`<div class="pw-row"><button type="button" class="btn small primary" id="pwVorOk">Angehakte übernehmen</button><button type="button" class="btn small" id="pwVorAb">Abbrechen</button></div>`;
}
async function pwKi(){
  const doc=PWC.doc,o=pwLoad(),schon=new Set(o.p[doc.id]||[]),el=$("pwVor");
  const kand=ALL.filter(p=>!p.deleted&&!schon.has(p.id)).slice(0,800).map(p=>({id:p.id,la:p.la,de:p.de||"",typ:p.typ||"",info:[p.laub,(p.tags||[]).join(" "),String(p.verw||"").slice(0,30)].filter(Boolean).join(", ").slice(0,60)}));
  const text=(doc.text&&!doc.t?doc.text:PWC.text||doc.text||"").slice(0,8000);
  if(!kand.length){pwVorschlag([],"","Alle Pflanzen deiner Liste sind schon drin.");return}
  if(text.length<20){pwVorschlag([],"","In dieser Lerndoku ist zu wenig Text für einen Vorschlag.");return}
  const sagen=t=>{el.innerHTML=`<p class="pw-msg">${esc(t||"Eine KI liest die Lerndoku und schaut im Internet nach, eine zweite prüft jede Pflanze … das dauert etwa eine Minute.")}</p>`};sagen("");$("pwKi").disabled=true;
  try{
    const j=await pwKiFrag("/api/pw-vorschlag",{name:doc.name,text,kand},sagen,()=>el.isConnected);if(!j)return;const A=k=>new Set(Array.isArray(j[k])?j[k]:[]),ids=A("ids"),un=A("ungeprueft"),it=A("imText"),gr=j.gruende&&typeof j.gruende==="object"?j.gruende:{};
    const wahl=S2=>ALL.filter(p=>S2.has(p.id)&&!p.deleted&&!schon.has(p.id));
    const L=wahl(ids),U=wahl(un),T=wahl(new Set([...it].filter(x=>!ids.has(x)&&!un.has(x))));
    if(!L.length&&!U.length&&!T.length){pwVorschlag([],"",j.grund||"Die KIs haben keine passenden Pflanzen gefunden.");return}
    const V=U.length?U:T,vt=U.length?"Ungeprüft – keine zweite KI war frei. Hake nur an, was sicher stimmt:":"Im Text erwähnt – hake an, was dazugehört:";
    pwVorschlag(L,"Eine KI hat vorgeschlagen, eine zweite hat jede Pflanze streng geprüft. Nimm weg, was nicht stimmt:",j.grund||"Keine Pflanze hat die strenge Prüfung bestanden.",U.length?[...U,...T.filter(p=>!U.includes(p))]:V,gr,vt);
  }catch(e){el.innerHTML=`<p class="pw-msg err">${esc(e.message||"Das hat nicht geklappt.")}</p>`}
  finally{const b=$("pwKi");if(b)b.disabled=false}
}
function pwLernen(){
  const L=pwPflanzen(pwLoad(),PWC.id);if(!L.length){pwMsg("Füge zuerst Pflanzen hinzu.",true);return}
  const nm=("Pflanzenwerk: "+PWC.doc.name).slice(0,60),ids=L.map(p=>p.id);
  let l=LISTS.find(x=>x.name===nm);if(l)l.ids=ids;else{l={id:"l"+Date.now().toString(36),name:nm,ids};LISTS.push(l)}
  LSEL=new Set([l.id]);listsSave();
  try{LC.scope="pick";lcSave();QC.scope="pick";qcSave()}catch(e){}
  pwMsg("Liste «"+nm+"» mit "+pwAnz(ids.length)+" ist bereit und ausgewählt. Schliess das Fenster und tippe auf «Lernen» oder «Lerntest».");
}
function pwDruckHtml(doc,L,inhalt){
  return `<section class="pw-doc"><h1>${esc(doc.name)}</h1><p>${esc(doc.herkunft)} · Pflanzenwerk</p>
<h2>Pflanzen (${L.length})</h2>${L.length?`<table><tr><th>Botanischer Name</th><th>Deutscher Name</th><th>Familie</th></tr>${L.map(p=>`<tr><td><i>${esc(p.la)}</i></td><td>${esc(p.de)}</td><td>${esc(p.fam||"")}</td></tr>`).join("")}</table>`:"<p>Noch keine Pflanzen.</p>"}${inhalt||""}</section>`;
}
function pwDrucken(html){
  let el=$("pwPrint");if(el)el.remove();el=document.createElement("div");el.id="pwPrint";el.innerHTML=html;
  document.body.appendChild(el);document.body.classList.add("pw-druck");
  const fertig=()=>{document.body.classList.remove("pw-druck");el.remove();removeEventListener("afterprint",fertig)};
  addEventListener("afterprint",fertig);window.print();
}
async function pwKlick(e){
  if(!e.target.closest(".pw-pop"))pwMenuZu();
  {const m=$("pwMehr");if(m&&m.open&&(!m.contains(e.target)||e.target.closest(".menu-p .btn:not(#pwWeg)")))m.open=false}
  if(PWC&&PWC.edit&&e.target.tagName==="IMG"&&e.target.closest("#pwInhalt")){$("pwInhalt").querySelectorAll("img.pw-sel").forEach(x=>{if(x!==e.target)x.classList.remove("pw-sel")});e.target.classList.add("pw-sel");pwKontext();return}
  if(PWC&&PWC.edit&&e.target.closest&&e.target.closest("#pwInhalt")){const x=$("pwInhalt").querySelectorAll("img.pw-sel");if(x.length){x.forEach(i=>i.classList.remove("pw-sel"));pwKontext()}}
  if(PWV&&e.target.closest("#pwInhalt")&&!e.target.closest("button,a,summary")&&getSelection().isCollapsed){pwlHier(e.target);return}
  const b=e.target.closest("button,a[href^='#']");if(!b)return;
  if(PWC&&PWC.edit&&b.closest("#pwInhalt"))return;
  const id=b.id,o=()=>pwLoad();
  if(b.tagName==="A"){e.preventDefault();const h=$(b.getAttribute("href").slice(1));if(h)h.scrollIntoView({behavior:"smooth",block:"start"});return}
  if(b.dataset.pw){pwDoku(b.dataset.pw);return}
  if(id==="pwZu"){$("pwBox").close();return}
  if(id==="pwZurueck"){if(PWC&&PWC.edit&&!arm(b))return;pwOpen(null,PWSq);return}
  if(b.dataset.pwStelle){const [i,j]=b.dataset.pwStelle.split(":"),z=(PWSr[i]||[])[j];if(z)pwDoku(z.id,{t:z.t,W:z.W});return}
  if(b.dataset.pwTmehr){const w=b.nextElementSibling;w.hidden=false;b.remove();const f=w.querySelector("button");if(f)f.focus();return}
  if(id==="pwKorr"){pwkStart();return}
  if(id.startsWith("pwk")){pwkKlick(id);return}
  if(id==="pwKorrMehr"){if(PWC.doc.od)await pwOdBearb();else pwEdit(true);if(PWC&&PWC.edit)pwkStart();return}
  if(id==="pwVorlesen"){pwlStart();return}
  if(id.startsWith("pwl")){pwlKlick(id);return}
  if(id==="pwFragen"){pwFragen();return}
  if(id.startsWith("pwFr")){pwFrKlick(id);return}
  if(id==="pwNeu"){$("pwSchreibForm").hidden=true;const f=$("pwNeuForm");f.hidden=false;$("pwNeuName").focus();return}
  if(id==="pwSchreiben"){$("pwNeuForm").hidden=true;$("pwSchreibForm").hidden=false;$("pwSchreibName").focus();return}
  if(id==="pwSchreibAb"){$("pwSchreibForm").hidden=true;return}
  if(id==="pwSchreibOk"){
    const name=$("pwSchreibName").value.trim().slice(0,80);if(!name){pwMsg("Bitte einen Titel eingeben.",true,"pwSchreibMsg");return}
    b.disabled=true;
    try{
      const nid="e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),html=PW_VORLAGE;
      const a=await pwAblegen(nid,name,{html,text:name}),x=o();
      x.d[nid]={name,herkunft:$("pwSchreibHer").value,own:1,t:a.t};pwSave(x);
      await pwDoku(nid);PWC.ansicht="gespeichert";pwEdit(true);pwMsg("Deine neue Lerndoku. Schreib direkt in die Vorlage und speichere mit «Speichern».");
    }catch(err){pwMsg(err.message||"Das hat nicht geklappt.",true,"pwSchreibMsg");b.disabled=false}
    return;
  }
  if(id==="pwNeuAb"){$("pwNeuForm").hidden=true;return}
  if(id==="pwNeuOk"){
    const f=$("pwNeuFile").files[0],name=$("pwNeuName").value.trim().slice(0,80);
    if(!f){pwMsg("Bitte zuerst eine Word-Datei wählen.",true,"pwNeuMsg");return}
    if(!name){pwMsg("Bitte einen Namen eingeben.",true,"pwNeuMsg");return}
    b.disabled=true;pwMsg("Wird umgewandelt …",false,"pwNeuMsg");
    try{
      const res=await pwUmwandeln(f),nid="e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      const a=await pwAblegen(nid,name,res),x=o();x.d[nid]={name,herkunft:$("pwNeuHer").value,own:1,t:a.t};pwSave(x);
      await pwDoku(nid);pwMsg(a.satz);
    }catch(err){pwMsg(err.message||"Das hat nicht geklappt.",true,"pwNeuMsg");b.disabled=false}
    return;
  }
  if(id==="pwUeber"){pwUeber();return}
  if(b.dataset.pwFilterDoku){const x=o(),L=pwPflanzen(x,b.dataset.pwFilterDoku);if(L.length)pwListeFiltern(L.map(p=>p.id),b.dataset.pwName||"Lerndoku");return}
  if(id==="pwDruckAlle"){const docs=await pwDocs(),x=o();pwDrucken(docs.map(dc=>pwDruckHtml(dc,pwPflanzen(x,dc.id))).join(""));return}
  if(b.dataset.pwZeig){pwSteck(b.dataset.pwZeig);return}
  if(b.dataset.pwListe){pwSteckZu();pwZeigen(b.dataset.pwListe);return}
  if(id==="pwSteckZu"){pwSteckZu();return}
  if(!PWC)return;
  if(b.dataset.pwAdd){pwSetzen([b.dataset.pwAdd],true);const i=$("pwSuch");if(i)i.focus();return}
  if(b.dataset.pwWeg){pwSetzen([b.dataset.pwWeg],false);return}
  if(id==="pwWahlKnopf"){const w=$("pwWahl");w.hidden=!w.hidden;b.setAttribute("aria-expanded",String(!w.hidden));b.textContent=w.hidden?"Pflanzen auswählen":"Auswahl schliessen";if(!w.hidden){pwSuche();$("pwWahlSuche").focus()}return}
  if(id==="pwFilter"){const L=pwPflanzen(pwLoad(),PWC.id);if(!L.length){pwMsg("In dieser Lerndoku sind noch keine Pflanzen.",true);return}pwListeFiltern(L.map(p=>p.id),PWC.doc.name);return}
  if(id==="pwText"){if(!PWC.text){pwVorschlag([],"","Der Text ist noch nicht geladen.");return}
    const L=pwTextTreffer(PWC.text,new Set(o().p[PWC.id]||[]));pwVorschlag(L,"Diese Pflanzen aus deiner Liste stehen im Text:","Keine weiteren Pflanzen aus deiner Liste im Text gefunden.");return}
  if(id==="pwKi"){pwKi();return}
  if(id==="pwVorOk"){const ids=[...document.querySelectorAll("#pwVor input:checked")].map(x=>x.value);$("pwVor").innerHTML="";if(ids.length){pwSetzen(ids,true);pwMsg(pwAnz(ids.length)+" hinzugefügt.")}return}
  if(id==="pwVorAb"){$("pwVor").innerHTML="";return}
  if(id==="pwLernen"){pwLernen();return}
  if(id==="pwKopfBearb"){pwKopf();return}
  if(id==="pwKopfAb"){$("pwKopf").hidden=true;return}
  if(id==="pwKopfWeg"){PWC.kopf.foto=null;PWC.kopf.weg=true;$("pwKopfVor").src=PWC.doc.built?PWC.doc.bild:"/pflanzenwerk/eigene.svg";$("pwKopfMsg").textContent="Mit «Speichern» wird das eigene Bild entfernt.";b.remove();return}
  if(id==="pwKopfOk"){
    const nn=$("pwNameNeu").value.trim().slice(0,80);if(!nn){$("pwKopfMsg").textContent="Der Titel darf nicht leer sein.";return}
    const x=o(),alt=x.d[PWC.id]||{},K=PWC.kopf;x.d[PWC.id]={...alt};
    if(K.foto){b.disabled=true;$("pwKopfMsg").textContent="Bild wird gespeichert …";const t=Date.now(),r={id:"titel-"+PWC.id,html:K.foto,text:"",name:"",t};
      try{await pwIdbPut(r)}catch(e){b.disabled=false;$("pwKopfMsg").textContent="Das Bild konnte auf diesem Gerät nicht gespeichert werden.";return}
      pwFsPut(r.id,r).catch(()=>{});PWF.set(r.id,{t,u:K.foto});x.d[PWC.id].foto=t;delete x.d[PWC.id].bild}
    else if(K.weg){delete x.d[PWC.id].foto;delete x.d[PWC.id].bild;pwIdbDel("titel-"+PWC.id);pwFsDel("titel-"+PWC.id)}
    if(nn!==PWC.doc.name||alt.name)x.d[PWC.id].name=nn;if(PWC.doc.own)Object.assign(x.d[PWC.id],{own:1,herkunft:PWC.doc.herkunft});
    pwSave(x);const i=PWC.id;await pwDoku(i);pwMsg("Titel und Titelbild gespeichert.");return}
  if(b.closest("#pwLeiste")&&!b.closest(".pw-pop")){pwMenuZu()}
  if(id==="pwFarbeKnopf"||id==="pwGrKnopf"||id==="pwTabKnopf"){pwMenu(b);return}
  if(id==="pwUndo"||id==="pwRedo"){pwUndo(id==="pwRedo");return}
  if(b.dataset.pwCmd){pwSnap();pwAuswahlHer();document.execCommand(b.dataset.pwCmd,false,null);pwGeaendert();return}
  if(b.dataset.pwFarbe){pwMenuZu();pwFormat("farbe",b.dataset.pwFarbe);return}
  if(b.dataset.pwGroesse){pwMenuZu();pwFormat("groesse",b.dataset.pwGroesse);return}
  if(b.dataset.pwGrid){pwSnap();pwMenuZu();const [z,sp]=b.dataset.pwGrid.split(",").map(Number);pwTabelleNeu(z,sp);return}
  if(b.dataset.pwBildgr){pwSnap();const i=$("pwInhalt").querySelector("img.pw-sel");if(!i)return;const w0=+i.getAttribute("width")||i.naturalWidth||300,h0=+i.getAttribute("height")||Math.round(w0*(i.naturalHeight||3)/(i.naturalWidth||4)),w=+b.dataset.pwBildgr;i.setAttribute("width",w);i.setAttribute("height",Math.round(h0*w/w0));pwGeaendert();return}
  if(id==="pwMark"){pwFormat("mark");return}
  if(id==="pwZeichenKnopf"||id==="pwLinkKnopf"){pwMenu(b);if(id==="pwLinkKnopf")setTimeout(()=>{const u=$("pwLinkUrl");if(u)u.focus()},0);return}
  if(b.dataset.pwZeichen){pwSnap();pwMenuZu();pwAuswahlHer();document.execCommand("insertText",false,b.dataset.pwZeichen);pwGeaendert();return}
  if(b.dataset.pwAusr){pwSnap();pwAusrichten(b.dataset.pwAusr);return}
  if(id==="pwLinkOk"){pwSnap();const u=($("pwLinkUrl").value||"").trim();pwMenuZu();if(!/^https?:\/\/[^\s]+$/i.test(u)){pwMsg("Der Link muss mit https:// beginnen.",true);return}
    pwAuswahlHer();const sel=getSelection();if(sel.isCollapsed)document.execCommand("insertHTML",false,`<a href="${esc(u)}">${esc(u)}</a>`);else document.execCommand("createLink",false,u);pwGeaendert();return}
  if(id==="pwLinie"){pwSnap();pwAuswahlHer();document.execCommand("insertHTML",false,"<hr><p><br></p>");pwGeaendert();return}
  if(id==="pwFormatWeg"){pwSnap();pwAuswahlHer();document.execCommand("removeFormat");const sel=getSelection();if(sel.rangeCount){const r=sel.getRangeAt(0);$("pwInhalt").querySelectorAll("span[class],font,mark").forEach(x=>{if(r.intersectsNode(x))pwAuspacken(x)})}pwGeaendert();return}
  if(id==="pwSuchKnopf"){const l=$("pwSuchLeiste");l.hidden=!l.hidden;if(!l.hidden)$("pwSuchWas").focus();return}
  if(id==="pwSuchZu"){$("pwSuchLeiste").hidden=true;return}
  if(id==="pwSuchWeiter"){pwSuchen(false);return}
  if(id==="pwErsetzAlle"){pwSuchen(true);return}
  if(id==="pwEntwurfHer"){pwSnap();const e=PWC.entwurf;if(e){if(PWC.word&&PWC.wortAlt){const w=PWC.wortAlt;PWC.word={roh:w.roh,etag:w.etag,basis:w.basis};PWC.wortAlt=null;pwIdbPut({id:"wort:"+PWC.id,...PWC.word,t:Date.now()}).catch(()=>{})}$("pwInhalt").innerHTML=pwRein(e.html).innerHTML;pwGeaendert();pwMsg("Entwurf wiederhergestellt. Speichern nicht vergessen.")}$("pwEntwurfLeiste").hidden=true;return}
  if(id==="pwEntwurfWeg"){pwEntwurfWeg();$("pwEntwurfLeiste").hidden=true;return}
  if(id==="pwBildText"){pwSnap();const i=$("pwInhalt").querySelector("img.pw-sel");if(!i)return;let f=i.closest("figure");
    if(!f){f=document.createElement("figure");const g=document.createElement("div");g.className="pw-bilder";i.replaceWith(f);g.appendChild(i);f.appendChild(g)}
    let c=f.querySelector("figcaption");if(!c){c=document.createElement("figcaption");c.textContent="Bildunterschrift";f.appendChild(c)}
    i.classList.remove("pw-sel");pwKontext();const r=document.createRange();r.selectNodeContents(c);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$("pwInhalt").focus({preventScroll:true});sel.removeAllRanges();sel.addRange(r);pwGeaendert();return}
  if(id==="pwBildNeu"){$("pwBildDatei").click();return}
  if(b.dataset.pwTab){pwSnap();pwTabelle(b.dataset.pwTab);pwGeaendert();pwKontext();return}
  /* Bearbeiten: zuerst das Word empfehlen (eine Version), auf der Seite nur als zweite Wahl */
  if(id==="pwBearb"&&PWC.doc.od){pwOdBearb();return}
  if(id==="pwRechtAb"){$("pwRecht")?.remove();return}
  if(id==="pwRechtOk"){b.disabled=true;
    try{const {u,r}=await pwRechtLink($("pwRechtLink").value,"pwRechtMsg");
      if(r.bearbeiten===false)throw new Error("Dieser Link darf nur anzeigen. Wähl beim Teilen «Kann bearbeiten» und kopiere den Link nochmals.");
      const x=o();x.d[PWC.id]={...(x.d[PWC.id]||{}),od:u};pwSave(x);PWC.doc.od=u;const i=PWC.id;await pwDoku(i);if(PWC&&PWC.id===i){if(await pwOffen(i)){await pwNachholen();return}pwOdBearb()}}
    catch(e){b.disabled=false;pwMsg(e.message||"Das hat nicht geklappt.",true,"pwRechtMsg")}return}
  if(id==="pwOffenJetzt"){b.disabled=true;b.textContent="Wird versucht …";const n=await pwNachholen();if(PWC&&!PWC.edit){const st=await pwOffen(PWC.id);if(st&&st.art==="recht"){pwRechtKasten()}await pwInhaltZeigen();if(!n)pwMsg("Es geht noch nicht. Deine Änderung ist auf diesem Gerät gespeichert.")}return}
  if(id==="pwOffenDatei"){const st=await pwOffen(PWC.id),wl=await pwWordLib();if(!st||!wl)return;try{const r=await wl.schreiben(st.roh,null,pwAlsBody(st.basis),pwAlsBody(st.html));pwDatei(r.buf||st.roh,PWC.doc.name)}catch(e){pwWord(PWC.doc).catch(()=>pwMsg("Das hat nicht geklappt.",true))}return}
  if(id==="pwOffenWeg"){if(!arm(b))return;await pwIdbDel("offen:"+PWC.id);await pwInhaltZeigen();pwMsg("Änderung verworfen. Du siehst wieder den Stand aus dem Word.");return}
  if(id==="pwBearb"){pwlStop();const w=$("pwBearbWahl");if(w){w.remove();return}
    b.closest(".pw-akt").insertAdjacentHTML("afterend",`<div class="pw-wahl" id="pwBearbWahl" role="group" aria-label="Wie bearbeiten?"><p><b>Diese Lerndoku ist noch nicht mit deinem Word verbunden.</b> Verbunden kannst du hier und im Word bearbeiten, und beide sind immer gleich.</p>
<div class="pw-row"><button type="button" class="btn small primary" id="pwZuWord">Mit Word verbinden</button><button type="button" class="btn small" id="pwDochHier">Nur hier bearbeiten</button></div>
<p class="pw-msg">Mit «Nur hier» steht die Änderung nicht in deinem Word.</p></div>`);$("pwZuWord").focus();return}
  if(id==="pwZuWord"){$("pwBearbWahl")?.remove();const f=$("pwOd");if(f){f.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});f.focus({preventScroll:true})}return}
  if(id==="pwDochHier"){$("pwBearbWahl")?.remove();pwEdit(true);return}
  if(id==="pwAbbr"){if(PWC.dirty&&!arm(b))return;PWC.dirty=false;PWC.word=null;pwEntwurfWeg();pwInhaltZeigen();return}
  if(id==="pwBildWeg"){pwSnap();const i=$("pwInhalt").querySelector("img.pw-sel");if(!i){pwMsg("Tippe zuerst auf ein Bild.",true);return}const f=i.closest("figure");i.remove();if(f&&!f.querySelector("img")&&!f.textContent.trim())f.remove();pwGeaendert();pwKontext();return}
  if(id==="pwSpeichern"){
    const c=$("pwInhalt").cloneNode(true);c.querySelectorAll(".pw-info,.pw-auto").forEach(x=>x.remove());c.querySelectorAll(".pw-sel").forEach(x=>x.classList.remove("pw-sel"));c.querySelectorAll(".pw-neu").forEach(x=>x.classList.remove("pw-neu"));pwFontWeg(c);
    const body=pwRein(c.innerHTML),html=body.innerHTML,text=body.textContent.replace(/\s+/g," ").trim();
    if(!text){pwMsg("Die Lerndoku ist leer. Mit «Abbrechen» holst du den Text zurück.",true);return}
    b.disabled=true;
    if(PWC.word){pwMsg("Wird ins Word geschrieben …");$("pwStat").textContent="Wird ins Word geschrieben …";try{await pwWordSichern(html,text)}finally{b.disabled=false}return}
    try{const a=await pwAblegen(PWC.id,PWC.doc.name,{html,text}),x=pwLoad();pwEntwurfWeg();x.d[PWC.id]={...(x.d[PWC.id]||{}),t:a.t};if(PWC.doc.own)Object.assign(x.d[PWC.id],{own:1,name:PWC.doc.name,herkunft:PWC.doc.herkunft});pwSave(x);
      const i=PWC.id;await pwDoku(i);PWC.ansicht="gespeichert";await pwInhaltZeigen();pwMsg("Änderungen gespeichert. "+a.satz)}
    catch(err){pwMsg(err.message||"Speichern hat nicht geklappt.",true);b.disabled=false}
    return}
  if(id==="pwWord"){b.disabled=true;pwMsg("Word-Datei wird geholt …");try{if(PWC.doc.od&&!PWC.edit){const x=await pwOdItem(PWC.doc.od);pwDatei(await pwOdBytes(x),PWC.doc.name)}else await pwWord(PWC.doc);pwMsg("")}catch(err){pwMsg(err.message||"Das hat nicht geklappt.",true)}b.disabled=false;return}
  if(id==="pwDruck"){const live=!$("pwInhalt").querySelector("iframe");pwDrucken(pwDruckHtml(PWC.doc,pwPflanzen(o(),PWC.id),live?`<h2>Lerndoku</h2>`+(()=>{const c=$("pwInhalt").cloneNode(true);c.querySelectorAll(".pw-auto,.pw-info").forEach(x=>x.remove());/* eigene Sprungmarken: so gehen die Links im Inhaltsverzeichnis auch im gespeicherten PDF */c.querySelectorAll("[id]").forEach(x=>{x.id="d-"+x.id});c.querySelectorAll("a[href^='#']").forEach(x=>x.setAttribute("href","#d-"+x.getAttribute("href").slice(1)));return c.innerHTML})().replace(/<button[^>]*>.*?<\/button>/g,""):""));return}
  if(id==="pwVersion"){$("pwFile").click();return}
  if(id==="pwOrig"){if(!arm(b))return;const x=o();if(x.d[PWC.id]){delete x.d[PWC.id].t;if(!Object.keys(x.d[PWC.id]).length)delete x.d[PWC.id];pwSave(x)}pwIdbDel(PWC.id);pwFsDel(PWC.id);pwDoku(PWC.id);return}
  if(id==="pwVerlauf"){const el=$("pwVerl");const auf=el.hidden;b.setAttribute("aria-expanded",String(auf));if(auf)pwVerZeigen();else el.hidden=true;return}
  if(b.dataset.pwVwie){pwVerWieder(b);return}
  if(b.dataset.pwVsee){const [q,ts]=b.dataset.pwVsee.split(":"),t=+ts,html=await pwVerHtml(PWC.id,q,t);if(!html){pwMsg("Diese Version ist nicht mehr da.",true);return}
    const box=$("pwInhalt");pwEdit(false);const body=pwRein(html);box.replaceChildren(...body.childNodes);
    box.insertAdjacentHTML("afterbegin",`<p class="pw-info pw-vinfo">Du siehst die ältere Version vom ${esc(pwVerZeit(t))}. <button type="button" class="pw-zur" data-pw-vwie="${q}:${t}">Diese wiederherstellen</button> · <button type="button" class="pw-zur" id="pwVzur">Zurück zur aktuellen</button></p>`);
    const be=$("pwBearb");if(be)be.hidden=true;box.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
  if(id==="pwVzur"){await pwInhaltZeigen();return}
  if(id==="pwWeg"){if(b.dataset.armed){clearTimeout(+b.dataset.armed)}else{b.dataset.orig=b.textContent;b.textContent="Wirklich ganz löschen? Nochmal tippen";b.dataset.armed=String(setTimeout(()=>{b.textContent=b.dataset.orig;delete b.dataset.armed},5000));return}const x=o(),dId=PWC.id;if(PWC.doc.own)delete x.d[dId];else x.d[dId]={weg:1};delete x.p[dId];pwSave(x);pwIdbDel(dId);for(const k of ["entwurf:","wort:","offen:"])pwIdbDel(k+dId);pwFsDel(dId);for(const k of ["titel-","fragen-"]){pwIdbDel(k+dId);pwFsDel(k+dId)}if(PWQ&&PWQ.id===dId){clearTimeout(PWQ.uhr);PWQ=null}pkDokuWeg(dId);pwVerKontoWeg(dId);toast("Lerndoku gelöscht.");pwOpen();return}
  if(id==="pwOdOk"){
    b.disabled=true;
    try{const {u,r}=await pwRechtLink($("pwOd").value,"pwOdMsg");
      /* hier geändert und noch nicht verbunden: nach dem Verbinden gilt das Word, darum zuerst sagen */
      if(PWC.doc.t&&!PWC.doc.od&&b.dataset.trotzdem!==u){const e=await pwInhalt(PWC.doc).catch(()=>null),T=h=>new DOMParser().parseFromString(String(h||""),"text/html").body.textContent.replace(/\s+/g,"");
        if(e&&e.eigen&&T(e.html)!==T(r.html)){b.dataset.trotzdem=u;b.disabled=false;b.textContent="Trotzdem verbinden";
          pwMsg("Deine Version hier und die im Word sind verschieden. Nach dem Verbinden gilt die aus dem Word. Willst du deine von hier behalten, lade sie zuerst herunter («Mehr», «Word herunterladen»).",true,"pwOdMsg");return}}
      const x=o();x.d[PWC.id]={...(x.d[PWC.id]||{}),od:u};pwSave(x);PWC.doc.od=u;await pwDoku(PWC.id);
      pwMsg(r.bearbeiten===false?"Verbunden. Dieser Link darf nur anzeigen: Zum Bearbeiten hier braucht es einen mit «Kann bearbeiten».":"Verbunden. Du kannst jetzt hier und im Word bearbeiten.")}
    catch(e){b.disabled=false;pwMsg(e.message,true,"pwOdMsg")}
    return}
  if(id==="pwOdWeg"){const x=o();if(x.d[PWC.id]){delete x.d[PWC.id].od;delete x.d[PWC.id].ods;delete x.d[PWC.id].odn;if(!Object.keys(x.d[PWC.id]).length)delete x.d[PWC.id];pwSave(x)}pwDoku(PWC.id);return}
}
/* Auswahl im Text merken (Knöpfe und Zahlenfelder nehmen sonst den Fokus weg) */
document.addEventListener("selectionchange",()=>{if(!PWC||!PWC.edit)return;pwAuswahlMerken();pwKontext()});
/* Die Markierung beim Antippen der Leiste sichern (vor allem auf dem Handy ist sie sonst weg) und danach wiederherstellen */
function pwAuswahlMerken(){const b=$("pwInhalt"),s=getSelection();if(b&&s.rangeCount&&b.contains(s.getRangeAt(0).commonAncestorContainer))PWC.range=s.getRangeAt(0).cloneRange()}
function pwAuswahlHer(){const b=$("pwInhalt");if(!b)return;b.focus({preventScroll:true});if(PWC.range&&b.contains(PWC.range.commonAncestorContainer)){const s=getSelection();s.removeAllRanges();s.addRange(PWC.range)}}
const pwZurueckZurAuswahl=pwAuswahlHer;
/* eigenes Rückgängig/Wiederholen: Stände des Textes (auch Bilder und Tabellen), Tippen wird zusammengefasst */
function pwStand(){const c=$("pwInhalt").cloneNode(true);c.querySelectorAll(".pw-sel").forEach(x=>x.classList.remove("pw-sel"));return c.innerHTML}
function pwSnap(tippen){if(!PWC||!PWC.edit)return;const j=Date.now();if(tippen&&PWC.snapT&&j-PWC.snapT<1200){PWC.snapT=j;return}PWC.snapT=tippen?j:0;const h=pwStand();PWC.undo=PWC.undo||[];if(PWC.undo[PWC.undo.length-1]!==h)PWC.undo.push(h);if(PWC.undo.length>40)PWC.undo.shift();PWC.redo=[]}
function pwUndo(wieder){if(!PWC||!PWC.edit)return;const von=wieder?PWC.redo:PWC.undo,nach=wieder?PWC.undo:PWC.redo;if(!von||!von.length){pwMsg(wieder?"Nichts zum Wiederholen.":"Nichts zum Rückgängigmachen.");return}
  nach.push(pwStand());$("pwInhalt").innerHTML=von.pop();PWC.snapT=0;PWC.range=null;pwGriff();pwKontext();pwGeaendert(true)}
function pwGeaendert(ohneSnap){if(!PWC)return;PWC.dirty=true;const t=$("pwStat");if(t)t.textContent=pwWoerter().toLocaleString("de-CH")+" Wörter · nicht gespeichert";pwEntwurfMerken()}
function pwMenuZu(){document.querySelectorAll("#pwLeiste .pw-menu").forEach(m=>{m.hidden=true});document.querySelectorAll("#pwLeiste [aria-expanded]").forEach(k=>k.setAttribute("aria-expanded","false"))}
function pwMenu(k){const m=k.nextElementSibling,auf=m.hidden;pwMenuZu();if(auf){m.hidden=false;k.setAttribute("aria-expanded","true");const f=m.querySelector("button");if(f&&k.id!=="pwTabKnopf")f.focus({preventScroll:true})}}
/* Bild- und Tabellen-Knöpfe nur zeigen, wenn ein Bild angetippt ist oder der Cursor in einer Tabelle steht; Absatzart anzeigen */
function pwKontext(){
  if(!PWC||!PWC.edit)return;const b=$("pwInhalt");
  const si=b.querySelector("img.pw-sel");$("pwBildLeiste").hidden=!si;if(si){const f=$("pwBildBreite");if(f&&document.activeElement!==f)f.value=+si.getAttribute("width")||Math.round(si.getBoundingClientRect().width)}pwGriff();
  const pt=$("pwPt");if(pt&&document.activeElement!==pt){const sel=getSelection();if(sel.rangeCount&&b.contains(sel.anchorNode)){const e2=sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement;pt.value=Math.round(parseFloat(getComputedStyle(e2).fontSize)*0.75)}}$("pwTabLeiste").hidden=!pwZelle();
  const s=getSelection();if(s.rangeCount&&b.contains(s.anchorNode)){const e=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,h=e&&e.closest("h2,h3,p,li,td,th");const a=$("pwAbsatz");if(a&&h)a.value=h.tagName==="H2"?"h2":h.tagName==="H3"?"h3":"p"}
}
const pwAuspacken=el=>el.replaceWith(...el.childNodes);
/* Word-Befehle machen <font>; daraus werden Klassen (nur feste Farben und Grössen, kein freies Aussehen) */
function pwFontWeg(root){
  const hex=Object.fromEntries(PW_FARBEN.filter(x=>x[2]).map(([k,,h])=>[h,k]));
  root.querySelectorAll("font").forEach(f=>{
    const s=document.createElement("span"),c=String(f.getAttribute("color")||"").toLowerCase(),z=f.getAttribute("size");
    if(c&&hex[c])s.classList.add("pw-f-"+hex[c]);
    const g=Object.keys(PW_GR).find(k=>PW_GR[k][0]===z);if(g)s.classList.add("pw-g-"+g);
    const st=f.getAttribute("style")||"";if(/background/i.test(st)&&!/transparent/i.test(st))s.classList.add("pw-m");
    if(!s.classList.length){pwAuspacken(f);return}
    s.append(...f.childNodes);f.replaceWith(s);
    s.querySelectorAll("span").forEach(x=>{[...x.classList].forEach(k=>{if((s.className.includes("pw-f-")&&k.startsWith("pw-f-"))||(s.className.includes("pw-g-")&&k.startsWith("pw-g-")))x.classList.remove(k)});if(!x.classList.length&&!x.attributes.length+0)pwAuspacken(x)});
  });
  root.querySelectorAll("span[style]").forEach(x=>{if(/background/i.test(x.getAttribute("style"))&&!/transparent/i.test(x.getAttribute("style")))x.classList.add("pw-m");x.removeAttribute("style");if(!x.classList.length)pwAuspacken(x)});
  root.querySelectorAll("span:not([class])").forEach(pwAuspacken);
}
function pwFormat(art,wert){
  pwSnap();pwAuswahlHer();pwGeaendert();const s=getSelection();if(!s.rangeCount||s.isCollapsed){pwMsg("Markiere zuerst den Text, den du ändern willst.",true);return}
  document.execCommand("styleWithCSS",false,false);
  if(art==="farbe"){
    if(wert==="std"){document.execCommand("foreColor",false,"#010101");$("pwInhalt").querySelectorAll('font[color="#010101"]').forEach(f=>{f.querySelectorAll("[class*='pw-f-']").forEach(x=>[...x.classList].forEach(k=>k.startsWith("pw-f-")&&x.classList.remove(k)));pwAuspacken(f)})}
    else document.execCommand("foreColor",false,PW_FARBEN.find(x=>x[0]===wert)[2]);
  }else if(art==="groesse"){
    if(wert==="n"){document.execCommand("fontSize",false,"3");$("pwInhalt").querySelectorAll('font[size="3"]').forEach(f=>{f.querySelectorAll("[class*='pw-g-']").forEach(x=>[...x.classList].forEach(k=>k.startsWith("pw-g-")&&x.classList.remove(k)));pwAuspacken(f)})}
    else document.execCommand("fontSize",false,PW_GR[wert][0]);
  }else if(art==="mark"){
    const a=s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement),m=a&&a.closest(".pw-m,[style*='background']");
    if(m&&$("pwInhalt").contains(m)){m.classList.remove("pw-m");m.style.removeProperty("background-color");m.style.removeProperty("background");if(!m.getAttribute("style"))m.removeAttribute("style");if(m.tagName==="SPAN"&&!m.attributes.length)pwAuspacken(m)}else document.execCommand("hiliteColor",false,"#fff59d");
  }
  /* <font> bleibt beim Bearbeiten (die Auswahl bleibt so erhalten), beim Speichern wird es zu Klassen */
}
/* Ausrichten mit Klassen (kein freies Aussehen): alle Absätze in der Markierung */
function pwAusrichten(a){
  pwAuswahlHer();const sel=getSelection(),b=$("pwInhalt");if(!sel.rangeCount)return;const r=sel.getRangeAt(0);
  const bl=[...b.querySelectorAll("p,h2,h3,h4,li,figure,td,th")].filter(x=>r.intersectsNode(x)&&!x.querySelector("p,li,h2,h3,figure"));
  const e=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement,eig=e&&e.closest("p,h2,h3,h4,li,figure,td,th");
  if(!bl.length&&eig&&b.contains(eig))bl.push(eig);
  bl.forEach(x=>{x.classList.remove("pw-a-c","pw-a-r");if(a!=="l")x.classList.add("pw-a-"+a);if(!x.classList.length)x.removeAttribute("class")});pwGeaendert();
}
/* Suchen (nächster Treffer wird markiert) und Alle ersetzen, nur im Text, Gross/klein egal */
function pwSuchen(ersetzen){
  const was=$("pwSuchWas").value;if(!was){$("pwSuchInfo").textContent="Gib ein, was du suchst.";return}
  const b=$("pwInhalt"),w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),re=new RegExp(was.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi");
  if(ersetzen){const mit=$("pwSuchMit").value;let n=0;const L=[];while(w.nextNode())L.push(w.currentNode);
    L.forEach(t=>{const neu=t.nodeValue.replace(re,()=>{n++;return mit});if(neu!==t.nodeValue)t.nodeValue=neu});
    $("pwSuchInfo").textContent=n?n+" Mal ersetzt.":"Nicht gefunden.";if(n)pwGeaendert();return}
  const sel=getSelection(),ab=sel.rangeCount&&b.contains(sel.anchorNode)?sel.getRangeAt(0):null;let erst=null;
  while(w.nextNode()){const t=w.currentNode;re.lastIndex=0;let m;while((m=re.exec(t.nodeValue))){const r=document.createRange();r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);
    if(!erst)erst=r;if(!ab||r.compareBoundaryPoints(Range.START_TO_END,ab)>0&&!(r.startContainer===ab.startContainer&&r.startOffset===ab.startOffset)){sel.removeAllRanges();sel.addRange(r);const el=t.parentElement;if(el)el.scrollIntoView({block:"center"});$("pwSuchInfo").textContent="Gefunden.";return}}}
  if(erst){sel.removeAllRanges();sel.addRange(erst);erst.startContainer.parentElement.scrollIntoView({block:"center"});$("pwSuchInfo").textContent="Von vorne gefunden."}else $("pwSuchInfo").textContent="Nicht gefunden.";
}
/* Zwischenspeicher: alle paar Sekunden auf dem Gerät (IndexedDB «entwurf:id»), damit nichts verloren geht */
let PWet=0;
function pwEntwurfMerken(){clearTimeout(PWet);PWet=setTimeout(()=>{if(!PWC||!PWC.edit||!PWC.dirty)return;const c=$("pwInhalt").cloneNode(true);c.querySelectorAll(".pw-sel").forEach(x=>x.classList.remove("pw-sel"));pwFontWeg(c);pwIdbPut({id:"entwurf:"+PWC.id,html:c.innerHTML,t:Date.now(),wort:PWC.word?PWC.word.etag:""}).catch(()=>{})},1500)}
function pwEntwurfWeg(){clearTimeout(PWet);if(PWC)pwIdbDel("entwurf:"+PWC.id)}
function pwWoerter(){const t=($("pwInhalt").innerText||"").trim();return t?t.split(/\s+/).length:0}
function pwSchriftPt(n){
  if(!PWC||!PWC.edit)return;n=Math.round(n);if(!(n>=6&&n<=72)){pwMsg("Schriftgrösse zwischen 6 und 72 pt.",true);return}
  pwAuswahlHer();const s=getSelection();if(!s.rangeCount||s.isCollapsed){pwMsg("Markiere zuerst den Text, den du grösser oder kleiner machen willst.",true);return}
  pwSnap();document.execCommand("styleWithCSS",false,false);document.execCommand("fontSize",false,"7");
  const neu=[...$("pwInhalt").querySelectorAll('font[size="7"]')].map(f=>{const sp=document.createElement("span");sp.className="pw-pt-"+n;
    if(f.getAttribute("color")||f.getAttribute("style")){f.removeAttribute("size");sp.append(...f.childNodes);f.appendChild(sp)}else{sp.append(...f.childNodes);f.replaceWith(sp)}return sp});
  neu.forEach(sp=>sp.querySelectorAll("[class*='pw-pt-'],[class*='pw-g-']").forEach(x=>[...x.classList].forEach(k=>{if(/^pw-(pt|g)-/.test(k))x.classList.remove(k)})));
  if(neu.length){const r=document.createRange();r.setStartBefore(neu[0]);r.setEndAfter(neu[neu.length-1]);s.removeAllRanges();s.addRange(r);PWC.range=r.cloneRange()}
  pwGeaendert();
}
function pwBildBreite(w){const i=$("pwInhalt").querySelector("img.pw-sel");if(!i)return;w=Math.round(w);if(!(w>=40&&w<=900)){pwMsg("Bildbreite zwischen 40 und 900 Pixel.",true);return}pwSnap();pwBildSetzen(i,w);pwGeaendert()}
function pwBildSetzen(i,w){const w0=+i.getAttribute("width")||i.naturalWidth||300,h0=+i.getAttribute("height")||Math.round(w0*(i.naturalHeight||3)/(i.naturalWidth||4));i.setAttribute("width",w);i.setAttribute("height",Math.round(h0*w/w0));const f=$("pwBildBreite");if(f&&document.activeElement!==f)f.value=w;pwGriff()}
/* Griff an der Ecke des ausgewählten Bildes: ziehen = Grösse ändern */
function pwGriff(){
  let g=$("pwGriff");const i=PWC&&PWC.edit&&$("pwInhalt")?$("pwInhalt").querySelector("img.pw-sel"):null;
  if(!i){if(g)g.hidden=true;return}
  if(!g){g=document.createElement("div");g.id="pwGriff";g.className="pw-griff";g.title="Ziehen, um die Grösse zu ändern";$("pwBox").appendChild(g);
    g.addEventListener("pointerdown",e=>{const im=$("pwInhalt").querySelector("img.pw-sel");if(!im)return;e.preventDefault();try{g.setPointerCapture(e.pointerId)}catch(x){}pwSnap();const x0=e.clientX,w0=+im.getAttribute("width")||im.getBoundingClientRect().width;
      const mv=ev=>{pwBildSetzen(im,Math.max(40,Math.min(900,Math.round(w0+(ev.clientX-x0)))))},up=()=>{g.removeEventListener("pointermove",mv);g.removeEventListener("pointerup",up);pwGeaendert()};
      g.addEventListener("pointermove",mv);g.addEventListener("pointerup",up)})}
  const r=i.getBoundingClientRect();g.hidden=false;g.style.left=(r.right-9)+"px";g.style.top=(r.bottom-9)+"px";
}
function pwZelle(){const s=getSelection();if(!s.rangeCount)return null;const n=s.anchorNode,e=n&&(n.nodeType===1?n:n.parentElement);const c=e&&e.closest("td,th");return c&&$("pwInhalt").contains(c)?c:null}
function pwTabelleNeu(z0,s0){pwSnap();
  const z=Math.max(1,Math.min(30,z0||3)),sp=Math.max(1,Math.min(8,s0||2));pwGeaendert();
  let h='<div class="pw-tw"><table class="pw-tabelle pw-neu">';
  for(let r=0;r<z;r++){h+="<tr>";for(let c=0;c<sp;c++)h+=r===0&&z>1?"<th><br></th>":"<td><br></td>";h+="</tr>"}
  h+="</table></div><p><br></p>";
  pwZurueckZurAuswahl();
  const b=$("pwInhalt"),s=getSelection();
  if(!(s.rangeCount&&b.contains(s.anchorNode))){b.insertAdjacentHTML("beforeend",h);return}
  if(pwZelle()){pwMsg("Setz den Cursor ausserhalb der Tabelle, um eine neue einzufügen.",true);return}
  document.execCommand("insertHTML",false,h);
}
function pwTabelle(was){
  pwZurueckZurAuswahl();const c=pwZelle();if(!c){pwMsg("Tippe zuerst in eine Zelle der Tabelle.",true);return}
  const tr=c.parentElement,t=c.closest("table"),i=[...tr.children].indexOf(c),leer=x=>{const e=document.createElement(x);e.innerHTML="<br>";return e};
  if(was==="zeile"){const n=document.createElement("tr");[...tr.children].forEach(()=>n.appendChild(leer("td")));tr.after(n)}
  else if(was==="spalte"){[...t.rows].forEach(r=>{const z=r.children[i]||r.lastElementChild;const n=leer(z&&z.tagName==="TH"?"th":"td");if(z)z.after(n);else r.appendChild(n)})}
  else if(was==="zeileweg"){if(t.rows.length>1)tr.remove();else(t.closest(".pw-tw")||t).remove()}
  else if(was==="spalteweg"){if(tr.children.length>1)[...t.rows].forEach(r=>{const z=r.children[i];if(z)z.remove()});else(t.closest(".pw-tw")||t).remove()}
  else if(was==="weg"){if(!arm(document.querySelector('[data-pw-tab="weg"]')))return;(t.closest(".pw-tw")||t).remove()}
}
async function pwBildEinfuegen(f){pwSnap();
  if(!f)return;if(!/^image\//.test(f.type)){pwMsg("Das ist kein Bild.",true);return}
  if(f.size>15*1024*1024){pwMsg("Das Bild ist grösser als 15 MB.",true);return}
  const u=URL.createObjectURL(f);
  try{
    const i=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=rej;x.src=u});
    const k=Math.min(1,900/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);
    const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);
    const w=Math.min(400,c.width),h=Math.round(w*c.height/c.width);
    const html=`<figure><div class="pw-bilder"><img src="${c.toDataURL("image/jpeg",.78)}" alt="" width="${w}" height="${h}"></div></figure><p><br></p>`;
    pwZurueckZurAuswahl();const b=$("pwInhalt"),s=getSelection();
    if(s.rangeCount&&b.contains(s.anchorNode)&&!pwZelle())document.execCommand("insertHTML",false,html);else b.insertAdjacentHTML("beforeend",html);
    pwGeaendert();
    pwMsg("Bild eingefügt. Tippe es an, um es grösser oder kleiner zu machen.");
  }catch(e){pwMsg("Dieses Bild konnte nicht gelesen werden.",true)}
  finally{URL.revokeObjectURL(u)}
}
function pwEdit(an){
  const box=$("pwInhalt"),l=$("pwLeiste");if(!box||!PWC)return;
  PWC.edit=!!an;if(an){pwlStop();PWC.ziel=null;pwZielWeg();box.querySelectorAll(".pw-neu").forEach(e=>e.classList.remove("pw-neu"));box.querySelectorAll(".pw-auto").forEach(x=>x.remove())}box.contentEditable=an?"true":"false";box.classList.toggle("pw-edit",!!an);if(l)l.hidden=!an;
  $("pwBox").classList.toggle("pw-voll",!!an);PWC.dirty=false;PWC.undo=[];PWC.redo=[];PWC.snapT=0;const gr=$("pwGriff");if(gr)gr.hidden=true;PWC.range=null;const st=$("pwStat");if(st)st.textContent="";pwMenuZu();
  ["pwBildLeiste","pwTabLeiste"].forEach(k=>{const x=$(k);if(x)x.hidden=true});
  ["pwSuchLeiste","pwEntwurfLeiste"].forEach(k=>{const x=$(k);if(x)x.hidden=true});pwkWeg();
  if(an){const i=box.querySelector(".pw-info");if(i)i.remove();$("pwBox").scrollTop=0;box.focus({preventScroll:true});const st2=$("pwStat");if(st2)st2.textContent=pwWoerter().toLocaleString("de-CH")+" Wörter";
    const id=PWC.id;pwIdbGet("entwurf:"+id).then(e=>{if(!e||!PWC||PWC.id!==id||!PWC.edit||!PWC.word&&e.t<=(+PWC.doc.t||0))return;PWC.entwurf=e;$("pwEntwurfInfo").textContent="Du hast am "+new Date(e.t).toLocaleString("de-CH",{dateStyle:"short",timeStyle:"short"})+" etwas geändert und nicht gespeichert.";$("pwEntwurfLeiste").hidden=false})}
  else box.querySelectorAll(".pw-sel").forEach(x=>x.classList.remove("pw-sel"));
}
/* Word-Datei aus der Version, die man gerade sieht (auch nach dem Bearbeiten): mit der Bibliothek «docx» im Browser */
function pwDatei(buf,name){const u=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})),a=document.createElement("a");a.href=u;a.download=(name.replace(/[^\p{L}\d -]+/gu,"").trim()||"Lerndoku")+".docx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function pwLib(src,name){if(window[name])return Promise.resolve(window[name]);return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=()=>window[name]?res(window[name]):rej(new Error("x"));s.onerror=()=>rej(new Error("Das Programm für Word konnte nicht geladen werden. Bist du online?"));document.head.appendChild(s)})}
async function pwBildDaten(img){
  const src=img.getAttribute("src")||"";
  const i=await new Promise(res=>{const x=new Image();x.onload=()=>res(x);x.onerror=()=>res(null);x.src=src});if(!i||!i.naturalWidth)return null;
  const c=document.createElement("canvas");c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.85));if(!blob)return null;
  let w=+img.getAttribute("width")||i.naturalWidth;w=Math.min(w,600);const h=Math.round(w*i.naturalHeight/i.naturalWidth);
  return {type:"jpg",data:await blob.arrayBuffer(),transformation:{width:w,height:h}};
}
async function pwWord(doc){
  const D=await pwLib("/pflanzenwerk/docx.iife.js","docx");
  let body;
  if(PWC&&PWC.doc===doc){const c=$("pwInhalt").cloneNode(true);c.querySelectorAll(".pw-info").forEach(x=>x.remove());body=pwRein(c.innerHTML)}
  else{const r=await pwInhalt(doc);if(r.fehlt)throw new Error("Der Inhalt ist auf diesem Gerät nicht da.");body=pwRein(r.html)}
  const runs=async(n,f={})=>{const out=[];for(const c of n.childNodes){
    if(c.nodeType===3){const t=c.textContent.replace(/\s+/g," ");if(t.trim()||out.length){const tr=new D.TextRun({text:t,bold:f.b,superScript:f.hoch||undefined,subScript:f.tief||undefined,italics:f.i,underline:f.u?{}:undefined,highlight:f.m?"yellow":undefined,color:f.c?f.c.slice(1).toUpperCase():undefined,size:f.g||undefined});out.push(f.link?new D.ExternalHyperlink({link:f.link,children:[tr]}):tr)}continue}
    if(c.nodeType!==1)continue;const t=c.tagName;
    if(t==="BR"){out.push(new D.TextRun({text:"",break:1}));continue}
    if(t==="IMG"){const im=await pwBildDaten(c);if(im)out.push(new D.ImageRun(im),new D.TextRun(" "));continue}
    const k=c.classList,fa=[...k].find(x=>x.startsWith("pw-f-")),gr=[...k].find(x=>x.startsWith("pw-g-")),pt=[...k].find(x=>/^pw-pt-\d+$/.test(x));
    out.push(...await runs(c,{...f,hoch:f.hoch||t==="SUP",tief:f.tief||t==="SUB",link:t==="A"&&c.getAttribute("href")?c.getAttribute("href"):f.link,b:f.b||t==="STRONG"||t==="B",i:f.i||t==="EM"||t==="I",u:f.u||t==="U",m:f.m||k.contains("pw-m"),
      c:fa?(PW_FARBEN.find(x=>"pw-f-"+x[0]===fa)||[])[2]:f.c,g:pt?2*+pt.slice(6):gr?(PW_GR[gr.slice(5)]||[])[1]:f.g}))}return out};
  const blockArt=el=>[...el.children].some(x=>/^(P|H[1-6]|UL|OL|TABLE|FIGURE|DIV)$/.test(x.tagName));
  const ausr=el=>el.classList&&el.classList.contains("pw-a-c")?D.AlignmentType.CENTER:el.classList&&el.classList.contains("pw-a-r")?D.AlignmentType.RIGHT:undefined;
  const absatz=async(el,o={})=>new D.Paragraph({...o,alignment:ausr(el),children:await runs(el)});
  const bloecke=async(el,out)=>{for(const c of el.childNodes){
    if(c.nodeType===3){if(c.textContent.trim())out.push(new D.Paragraph({children:[new D.TextRun(c.textContent.trim())]}));continue}
    if(c.nodeType!==1)continue;const t=c.tagName;
    if(t==="H2")out.push(await absatz(c,{heading:D.HeadingLevel.HEADING_1}));
    else if(t==="H3")out.push(await absatz(c,{heading:D.HeadingLevel.HEADING_2}));
    else if(/^H[4-6]$/.test(t))out.push(await absatz(c,{heading:D.HeadingLevel.HEADING_3}));
    else if(t==="HR")out.push(new D.Paragraph({thematicBreak:true,children:[]}));
    else if(t==="UL")for(const li of c.children)out.push(await absatz(li,{bullet:{level:0}}));
    else if(t==="OL"){let n=1;for(const li of c.children)out.push(new D.Paragraph({indent:{left:360,hanging:360},children:[new D.TextRun((n++)+".\t"),...await runs(li)]}))}
    else if(t==="TABLE"){const rows=[];for(const tr of c.querySelectorAll("tr")){const cells=[];for(const td of tr.children){const inn=[];if(blockArt(td))await bloecke(td,inn);else inn.push(await absatz(td));if(!inn.length)inn.push(new D.Paragraph(""));cells.push(new D.TableCell({children:inn,columnSpan:+td.getAttribute("colspan")||1}))}if(cells.length)rows.push(new D.TableRow({children:cells}))}
      if(rows.length)out.push(new D.Table({rows,width:{size:100,type:D.WidthType.PERCENTAGE}}),new D.Paragraph(""))}
    else if(t==="FIGCAPTION"||(c.classList&&c.classList.contains("pw-cap")))out.push(await absatz(c,{style:"Caption"}));
    else if(t==="FIGURE"||t==="SECTION"||(t==="DIV"&&blockArt(c)))await bloecke(c,out);
    else out.push(await absatz(c));
  }};
  const kids=[new D.Paragraph({heading:D.HeadingLevel.TITLE,children:[new D.TextRun(doc.name)]})];await bloecke(body,kids);
  const word=new D.Document({creator:"Pflanzenwerk",title:doc.name,styles:{default:{document:{run:{font:"Calibri",size:22}},title:{run:{font:"Calibri",size:44,bold:true,color:"2E6B3F"},paragraph:{spacing:{after:240}}},heading1:{run:{font:"Calibri",size:32,bold:true,color:"2E6B3F"},paragraph:{spacing:{before:300,after:120},keepNext:true}},heading2:{run:{font:"Calibri",size:26,bold:true,color:"2E6B3F"},paragraph:{spacing:{before:220,after:100},keepNext:true}},heading3:{run:{font:"Calibri",size:24,bold:true},paragraph:{spacing:{before:200,after:80},keepNext:true}}},
    paragraphStyles:[{id:"Caption",name:"Caption",basedOn:"Normal",run:{size:20,italics:true,color:"555555"},paragraph:{spacing:{after:160}}}]},
    sections:[{properties:{page:{margin:{top:1134,bottom:1134,left:1134,right:1134}}},children:kids}]});
  const blob=await D.Packer.toBlob(word),u=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=u;a.download=(doc.name.replace(/[^\p{L}\d -]+/gu,"").trim()||"Lerndoku")+".docx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
function pwEingabe(e){if(e.target.id==="pwAlleSuche"){clearTimeout(PWSuhr);PWSuhr=setTimeout(()=>{const f=$("pwAlleSuche");if(f)pwAlleSuchen(f.value.trim())},180);return}if(e.target.id==="pwWahlSuche")pwSuche();if(e.target.id==="pwUeberSuche")pwUeberListe()}
async function pwWechsel(e){
  const t=e.target;
  if(t.dataset&&t.dataset.pwWahl&&PWC){pwSetzen([t.dataset.pwWahl],t.checked);return}
  if(t.id==="pwWahlTyp"||t.id==="pwWahlNur"){pwSuche();return}
  if(t.id==="pwUeberDoku"){pwUeberListe();return}
  if(t.id==="pwBildDatei"){const f=t.files[0];t.value="";pwBildEinfuegen(f);return}
  if(t.id==="pwNeuFile"){const f=t.files[0];if(!f)return;
    if(f.size>PW_MAX){t.value="";pwMsg("Die Datei ist grösser als 20 MB. Verkleinere in Word die Bilder (Datei → Bilder komprimieren).",true,"pwNeuMsg");return}
    const n=$("pwNeuName");if(n&&!n.value.trim())n.value=f.name.replace(/\.docx$/i,"").replace(/^Lerndoku(mentation)?[_ -]*/i,"").replace(/[_]+/g," ").trim().slice(0,80);
    pwMsg("",false,"pwNeuMsg");return}
  if(t.id==="pwFile"&&PWC){const f=t.files[0];t.value="";if(!f)return;
    pwMsg("Wird umgewandelt …");
    try{const res=await pwUmwandeln(f),a=await pwAblegen(PWC.id,PWC.doc.name,res),x=pwLoad();x.d[PWC.id]={...(x.d[PWC.id]||{}),t:a.t};if(PWC.doc.own)Object.assign(x.d[PWC.id],{own:1,name:PWC.doc.name,herkunft:PWC.doc.herkunft});pwSave(x);
      const id=PWC.id;await pwDoku(id);PWC.ansicht="gespeichert";await pwInhaltZeigen();pwMsg(a.satz)}
    catch(err){pwMsg(err.message||"Das hat nicht geklappt.",true)}}
}
/* von der Lerndoku zum Steckbrief der Pflanze */
function pwZeigen(pid){
  const p=ALL.find(x=>x.id===pid);if(!p)return;$("pwBox").close();oeWeg();
  const q=$("q");if(q){q.value=p.la;q.dispatchEvent(new Event("input",{bubbles:true}))}
  setTimeout(()=>{S.open.add(pid);render();listeFertig();const a=document.querySelector('#list .p[data-id="'+CSS.escape(pid)+'"]');if(a)a.scrollIntoView({behavior:"smooth",block:"start"})},250);
}
/* im Steckbrief: in welchen Lerndokus kommt die Pflanze vor? */
window.PW_CARD=p=>{
  const o=pwLoad(),ids=Object.keys(o.p).filter(k=>Array.isArray(o.p[k])&&o.p[k].includes(p.id));if(!ids.length)return "";
  if(!PWL&&window.PW_LISTE){pwListe().then(()=>{if(S.open.has(p.id))refreshCard(p.id)});}
  const nm=k=>{if(o.d[k]&&o.d[k].name)return String(o.d[k].name);const x=(PWL||[]).find(y=>y.id===k);return x?x.name:""};
  const L=ids.map(k=>[k,nm(k)||k.replace(/-/g," ")]).filter(x=>x[1]&&!(o.d[x[0]]&&o.d[x[0]].weg));if(!L.length)return "";
  return `<div class="pw-ref"><b>In deinen Lerndokus (${L.length}):</b>${L.map(([k,n])=>`<button type="button" class="chip" data-pw-open="${esc(k)}">${esc(n)}</button>`).join("")}</div>`;
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-pw-open]");if(b){e.preventDefault();pwOpen(b.dataset.pwOpen)}});
window.pwOpen=pwOpen;
{const f=$("famBtn");let b=$("pwBtn");if(f&&!b){b=document.createElement("button");b.type="button";b.className="btn";b.id="pwBtn";b.textContent="Pflanzenwerk";f.after(b)}if(b)b.onclick=()=>pwOpen()}
