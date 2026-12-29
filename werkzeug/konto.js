/* ---- Konto: Anmelden mit E-Mail und Passwort (Firebase), alles wird online im Konto gespeichert und auf allen Geräten gleich gehalten.
   Gespeichert wird ein Dokument daten/pflanzen mit allen Einträgen «pk:…» dieses Browsers, beim eigenen Dienst (/api/konto).
   Ohne Internet oder ohne Anmeldung läuft die Seite wie bisher nur auf dem Gerät. ---- */
const FB_CONFIG={apiKey:"AIzaSyDgPxhL884NxdPLVLLufr8NJ_WcyyLmqYs",authDomain:"pflanzenwerk-2e630.firebaseapp.com",projectId:"pflanzenwerk-2e630",storageBucket:"pflanzenwerk-2e630.firebasestorage.app",messagingSenderId:"940006008937",appId:"1:940006008937:web:df9eab89ac8ddf6789daf8"};
const FB_V="10.12.2";
const NOSYNC=new Set(["pk:lastbackup","pk:uid","pk:syncT","pk:undo","pk:zeiten"]);
const KONTO_DOK="pflanzen";   /* Name des Dokuments im Konto; beim Bauen pro Seite gesetzt */
var FB=null,fbUser=null,syncTimer=0,syncBusy=false,syncDirty=false,fbReady=false;
const syncKeys=()=>Object.keys(backupData()).filter(k=>!NOSYNC.has(k));
/* beim Abmelden vom Gerät löschen: alles aus dem Konto ausser dem Aussehen und «Rundgang gesehen» (keine persönlichen Daten) */
const GERAET_BLEIBT=new Set(["pk:aussehen","pk:rundgang"]);
const kontoKeysWeg=()=>syncKeys().filter(k=>!GERAET_BLEIBT.has(k)).forEach(k=>localStorage.removeItem(k));
/* jede Änderung im Speicher merkt sich ihre Zeit und startet (verzögert) den Abgleich */
{const _set=store.set.bind(store),_del=store.del.bind(store);
 store.set=(k,v)=>{_set(k,v);if(String(k).startsWith("pk:")&&!NOSYNC.has(k)){pkZeitSetzen(k);dAdd(k);if(fbUser)syncSoon()}};
 store.del=k=>{_del(k);if(String(k).startsWith("pk:")&&!NOSYNC.has(k)){pkZeitSetzen(k);dAdd(k);if(fbUser)syncSoon()}};}
/* Noch nicht hochgeladene Änderungen (Schlüssel) stehen in pkk:dirty, damit sie auch nach dem Schliessen der Seite hochgeladen werden */
const DK="pkk:dirty";
function dGet(){try{const a=JSON.parse(localStorage.getItem(DK)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}}
function dAdd(k){if(!fbUser&&!localStorage.getItem("pk:uid"))return;const a=dGet();if(!a.includes(k)){a.push(k);try{localStorage.setItem(DK,JSON.stringify(a))}catch(e){}}}
function dClear(){try{localStorage.removeItem(DK)}catch(e){}}
/* Angemeldet? Merkt sich das Gerät, damit beim Laden nicht kurz «nicht angemeldet» erscheint */
const kIn=()=>{try{return localStorage.getItem("pkk:in")||""}catch(e){return ""}};
function kInSet(u){try{u?localStorage.setItem("pkk:in",u.email||"1"):localStorage.removeItem("pkk:in")}catch(e){}}
var authDa=false,kWarte=false,kAbmelden=false;
function syncSoon(){syncDirty=true;clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,1500);kontoInfo();fgBald()}
const lokalDaten=()=>{const d={};syncKeys().forEach(k=>{const v=localStorage.getItem(k);if(v!=null)d[k]=v});return d};
/* Mitten im Lernen, im Lerntest, beim Auswählen von Pflanzen oder in einem Steckbrief: dann die Seite nicht neu laden.
   «Meine Listen», die Einstellungen davor und der Fortschritt zählen nicht: dort wird nach dem Neuladen dieselbe Ansicht wieder geöffnet. */
const beschaeftigt=()=>(typeof lzOpen!=="undefined"&&lzOpen&&["run","hear","pick"].includes(lzView))||(typeof qzOpen!=="undefined"&&qzOpen&&qzView==="run")||!$("sheet").hidden;
function ansichtMerken(){try{const v=typeof lzOpen!=="undefined"&&lzOpen?"lz:"+lzView:typeof qzOpen!=="undefined"&&qzOpen?"qz:"+qzView:"";v?sessionStorage.setItem("pkk:ansicht",v):sessionStorage.removeItem("pkk:ansicht")}catch(e){}}
/* ---- Speicher des Kontos: eigener Dienst /api/konto (Klasse «Konto» im Worker) statt Firestore. doc, getDoc, setDoc … heissen und arbeiten wie dort,
   damit der Rest der Seite gleich bleibt. Der Inhalt geht gepackt hin und her (etwa fünfmal kleiner). ---- */
const kdFehler=(code,text)=>Object.assign(new Error(text||code),{code}),kdKann=typeof CompressionStream==="function"&&typeof DecompressionStream==="function";
const KD_CODE={400:"invalid-argument",401:"unauthenticated",403:"permission-denied",409:"aborted",413:"invalid-argument",429:"resource-exhausted",507:"resource-exhausted"};
const kdZeit=ms=>typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(ms):undefined;
async function kdRuf(art,ref,body,kopf,mehr){
  const u=FB&&FB.auth.currentUser||fbUser;if(!u||u.uid!==ref.uid)throw kdFehler("unauthenticated","nicht angemeldet");
  const n=body?body.byteLength||body.length:0;let r;
  const headers=Object.assign({authorization:"Bearer "+await u.getIdToken()},kopf);
  /* keepalive: eine kleine Änderung kommt auch noch an, wenn man die Seite gleich danach schliesst */
  try{r=await fetch("/api/konto?k="+encodeURIComponent(ref.k)+(mehr||""),{method:art,headers,body,cache:"no-store",keepalive:n>0&&n<2e4,signal:kdZeit(2e4+n/20)})}catch(e){throw kdFehler("unavailable","keine Verbindung zum Konto")}
  if(r.ok||art==="GET"&&r.status===404)return r;
  throw kdFehler(KD_CODE[r.status]||"unavailable","Konto-Dienst "+r.status);
}
async function kdPack(o){const s=JSON.stringify(o);if(!kdKann||s.length<800)return [s,"0"];return [await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(),"1"]}
const kdLies=async r=>JSON.parse(r.headers.get("x-z")==="1"?await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text():await r.text());
const KD={
  doc:(db,...p)=>({uid:String(p[1]),k:p.slice(2).map(String).join("/")}),
  async getDoc(ref){
    const r=await kdRuf("GET",ref,undefined,undefined,kdKann?"":"&auf=1");
    if(r.status!==404){const d=await kdLies(r);return {exists:()=>true,data:()=>d,v:+r.headers.get("x-v")||0}}
    const alt=await kdAlt(ref);if(alt){try{await KD.setDoc(ref,alt,0)}catch(e){if(e.code!=="aborted")throw e}return KD.getDoc(ref)}
    return {exists:()=>false,data:()=>undefined,v:0};
  },
  /* wenn = erwartete Fassung (0 = gibt es noch nicht); ohne wird einfach geschrieben */
  async setDoc(ref,o,wenn){const [b,z]=await kdPack(o);await kdRuf("PUT",ref,b,Object.assign({"x-z":z},wenn==null?{}:{"x-wenn":String(wenn)}))},
  async deleteDoc(ref){await kdRuf("DELETE",ref)},
  async allesWeg(uid){await kdRuf("DELETE",{uid,k:"*"})},
  /* lesen, rechnen, schreiben: Hat inzwischen ein anderes Gerät gespeichert, beginnt es von vorne. So überschreiben sich zwei Geräte nie. */
  async runTransaction(db,fn){
    for(let i=0;;i++){
      const V=new Map(),neu=[],r=await fn({get:async ref=>{const s=await KD.getDoc(ref);V.set(ref.k,s.v);return s},set:(ref,o)=>{neu.push([ref,o])}});
      try{for(const [ref,o] of neu)await KD.setDoc(ref,o,V.get(ref.k));return r}
      catch(e){if(e.code!=="aborted"||i>=5)throw e;await new Promise(z=>setTimeout(z,120+Math.random()*400))}
    }
  }
};
/* Umzug: Fehlt etwas im neuen Speicher, einmal im alten nachsehen (Firestore, nur lesen). Google lässt den Dienst für das Projekt zurzeit nicht zu;
   gibt es ihn je wieder her, kommt so jedes alte Stück von selbst herüber. Nach dem ersten Nein wird bis zum nächsten Laden nicht mehr gefragt. */
let kdAltZu=false;
const kdWert=w=>"stringValue" in w?w.stringValue:"integerValue" in w?+w.integerValue:"doubleValue" in w?+w.doubleValue:"booleanValue" in w?w.booleanValue:"mapValue" in w?kdFelder(w.mapValue.fields):"arrayValue" in w?(w.arrayValue.values||[]).map(kdWert):null;
const kdFelder=f=>Object.fromEntries(Object.entries(f||{}).map(([k,w])=>[k,kdWert(w)]));
async function kdAlt(ref){
  if(kdAltZu)return null;
  try{
    const u=FB.auth.currentUser||fbUser,r=await fetch("https://firestore.googleapis.com/v1/projects/"+FB_CONFIG.projectId+"/databases/(default)/documents/nutzer/"+ref.uid+"/"+ref.k.split("/").map(encodeURIComponent).join("/")+"?key="+FB_CONFIG.apiKey,{headers:{authorization:"Bearer "+await u.getIdToken()},signal:kdZeit(6000)});
    if(r.status===404)return null;if(!r.ok){kdAltZu=true;return null}
    const o=kdFelder((await r.json()).fields);return Object.keys(o).length?o:null;
  }catch(e){kdAltZu=true;return null}
}
const kontoRef=()=>FB.doc(FB.db,"nutzer",fbUser.uid,"daten",KONTO_DOK);
/* Stand im Konto lesen und schreiben als Transaktion: zwei Geräte gleichzeitig überschreiben sich nicht */
function kontoTx(fn){
  const ref=kontoRef();
  return FB.runTransaction(FB.db,async tx=>{const s=await tx.get(ref);const o=fn(s.exists()?s.data()||{}:null);if(o&&o.doc)tx.set(ref,o.doc);return o});
}
/* Abgleich: Gerät und Konto zusammenführen (pkMerge, wie Git). art: "up" nach einer Änderung, "down" wenn die Seite sichtbar wird, "first" nach dem Laden */
async function abgleich(art){
  if(!fbUser||!FB||syncBusy)return;
  syncBusy=true;const warDirty=syncDirty||dGet().length>0;syncDirty=false;
  try{
    const uid=fbUser.uid,vorher=localStorage.getItem("pk:uid"),mine=vorher===uid,B=mine?await pkBasisHol(uid):null,L=lokalDaten(),LT=pkZeiten(),lt=+localStorage.getItem("pk:syncT")||0;
    let pause=false,fremd=null;
    const o=await kontoTx(r=>{
      pause=false;fremd=null;
      if(!r){const t=Date.now(),kt={};Object.keys(L).forEach(k=>kt[k]=+LT[k]||t);return {doc:{data:L,t,kt,v:2},data:L,t,kt,lokalNeu:[]}}
      const R=r.data&&typeof r.data==="object"?r.data:{},rt=+r.t||0;
      /* Gerät gehörte einem anderen Konto: dessen Stand nicht mischen. War hier noch nie jemand angemeldet: zusammenführen (sonst gehen z. B. Listen verloren, die vor dem Anmelden gemacht wurden) */
      if(!mine&&vorher){fremd={R,rt,kt:r.kt&&typeof r.kt==="object"?r.kt:{}};return null}
      if(rt<=lt&&!warDirty)return null;
      /* beschäftigt: eigene Änderungen trotzdem sofort hochladen, Neues vom anderen Gerät erst danach übernehmen (sonst bleibt z. B. eine neue Liste nur auf diesem Gerät) */
      const halten=rt>lt&&art!=="first"&&beschaeftigt();
      if(halten&&!warDirty){pause=true;return null}
      const RT=r.kt&&typeof r.kt==="object"?r.kt:Object.fromEntries(Object.keys(R).map(k=>[k,rt]));
      const m=pkMerge(L,B,R,LT,RT);
      if(halten&&!m.kontoNeu){pause=true;return null}
      if(!m.kontoNeu)return {data:m.data,t:rt,kt:m.kt,lokalNeu:m.lokalNeu};
      const t=Math.max(Date.now(),rt+1);
      return {doc:{data:m.data,t,kt:m.kt,v:2},data:m.data,t,kt:m.kt,lokalNeu:m.lokalNeu,halten:halten&&m.lokalNeu.length>0};
    });
    syncFehlN=0;syncFehler="";syncNeuToken=false;kontoMelden(art,null,!!(o&&o.doc));   /* das Konto hat geantwortet */
    if(fremd){
      /* dieses Gerät gehörte noch keinem oder einem anderen Konto: den Stand hier aufheben, dann den Stand des Kontos übernehmen */
      dClear();
      if(Object.keys(L).length)await pkStandMerken("vorKonto",L);
      syncKeys().forEach(k=>localStorage.removeItem(k));
      Object.keys(fremd.R).forEach(k=>{if(k.startsWith("pk:")&&!NOSYNC.has(k)&&typeof fremd.R[k]==="string")localStorage.setItem(k,fremd.R[k])});
      localStorage.setItem("pk:zeiten",JSON.stringify(fremd.kt));localStorage.setItem("pk:uid",uid);localStorage.setItem("pk:syncT",String(fremd.rt));
      await pkBasisSetz(uid,fremd.R);syncBusy=false;location.reload();return;
    }
    if(pause){syncDirty=true;syncBusy=false;clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,20000);kontoInfo();return}
    if(!o){syncBusy=false;kontoInfo();return}
    if(o.halten){
      /* hochgeladen, aber hier noch nicht übernommen: Basis für diese Einträge bleibt die alte, Abgleichzeit auch. So holt der nächste Abgleich sie nach. */
      const basis=Object.assign({},o.data);
      o.lokalNeu.forEach(k=>{if(B&&k in B)basis[k]=B[k];else delete basis[k]});
      localStorage.setItem("pk:uid",uid);if(!syncDirty)dClear();
      await pkBasisSetz(uid,basis);kontoVersion(o.data,o.t);
      syncBusy=false;kontoInfo();clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,20000);return;
    }
    localStorage.setItem("pk:uid",uid);localStorage.setItem("pk:syncT",String(o.t));
    if(!syncDirty)dClear();
    await pkBasisSetz(uid,o.data);
    if(o.doc)kontoVersion(o.data,o.t);
    if(o.lokalNeu&&o.lokalNeu.length){
      await pkStandMerken("sync",L);
      const z=pkZeiten();
      o.lokalNeu.forEach(k=>{if(k in o.data)localStorage.setItem(k,o.data[k]);else localStorage.removeItem(k);z[k]=(o.kt&&o.kt[k])||Date.now()});
      localStorage.setItem("pk:zeiten",JSON.stringify(z));
      syncBusy=false;try{sessionStorage.setItem("pkk:neu","1")}catch(e){}
      ansichtMerken();location.reload();return;
    }
  }catch(e){
    /* abgelaufener oder ungültiger Anmelde-Schlüssel: einmal still einen neuen holen und gleich nochmals versuchen */
    if(/unauth|permission/i.test(syncCode(e))&&!syncNeuToken&&fbUser&&fbUser.getIdToken){syncNeuToken=true;syncDirty=true;syncBusy=false;try{await fbUser.getIdToken(true)}catch(x){}return abgleich(art)}
    syncDirty=true;syncFehlN++;syncFehler=syncGrund(e);kontoMelden(art,e);if(art!=="up")kontoInfo("Keine Verbindung zum Konto. Deine Daten bleiben auf diesem Gerät, es wird weiter versucht.")
    if(syncFehlN===2)toast("Deine Änderungen konnten nicht ins Konto gespeichert werden ("+syncFehler+"). Sie bleiben sicher auf diesem Gerät, es wird weiter versucht. Bitte nicht abmelden.")}
  syncBusy=false;kontoInfo();
  if(syncDirty){clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,5000)}
}
/* Fehler beim Speichern ins Konto nicht verschweigen (sonst fehlen Listen auf dem anderen Gerät, ohne dass man es merkt) */
let syncFehlN=0,syncFehler="";
const syncCode=e=>String(e&&(e.code||e.name)||"").slice(0,40);
const syncGrund=e=>{const c=String(e&&(e.code||e.message)||"");return /unavailable|network|offline|failed to fetch/i.test(c)||navigator.onLine===false?"keine Internetverbindung"
  :/unauth/i.test(c)?"die Anmeldung beim Konto ist abgelaufen, Code unauthenticated"
  :/permission/i.test(c)?"das Konto nimmt gerade nichts an, Code permission-denied"
  :/resource-exhausted|quota/i.test(c)?"das Tageslimit des Kontos ist erreicht, Code resource-exhausted"
  :/invalid-argument|too large|exceeds/i.test(c)?"zu viele Daten für das Konto, Code invalid-argument"
  :c?"Fehler: "+c.slice(0,60):"unbekannter Fehler"};
/* Fehler beim Abgleich auch dem Server melden (nur Code und kurzer Text, keine Daten), damit sie auf der KI-Übersicht stehen
   und der Grund ohne Nachfragen sichtbar ist. Jede Meldung höchstens alle 10 Minuten. «ok» kommt nach einem Fehler und sonst einmal am Tag, wenn wirklich etwas im Konto gespeichert wurde. */
const kMeldZeit={};let kMeldFehler=false;
function kontoMelden(art,e,gespeichert){
  try{
    const c=e?syncCode(e)||"fehler":"ok",tag=new Date().toISOString().slice(0,10);
    if(!e&&!kMeldFehler){if(!gespeichert||localStorage.getItem("pkk:okTag")===tag)return;localStorage.setItem("pkk:okTag",tag)}
    kMeldFehler=!!e;
    const k=c+"|"+art;if(Date.now()-(kMeldZeit[k]||0)<600e3)return;kMeldZeit[k]=Date.now();
    const m=e?String(e&&e.message||e).replace(/nutzer\/[^\s/'"]+/g,"nutzer/…").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,"…@…").slice(0,160):"";
    fetch("/api/konto-meldung",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({s:KONTO_DOK,a:art,c,m,on:navigator.onLine!==false}),keepalive:true}).catch(()=>{});
  }catch(x){}
}
let syncNeuToken=false;
const syncUp=()=>abgleich("up");
const syncDown=first=>abgleich(first?"first":"down");
/* ältere Stände im Konto: höchstens alle 3 Stunden einer, die letzten 20 bleiben */
const vDok=t=>FB.doc(FB.db,"nutzer",fbUser.uid,"daten",KONTO_DOK+"-v-"+t),vIndex=()=>FB.doc(FB.db,"nutzer",fbUser.uid,"daten",KONTO_DOK+"-versionen");
async function kontoVersion(data,t){
  try{
    const s=await FB.getDoc(vIndex()),liste=s.exists()&&Array.isArray((s.data()||{}).liste)?s.data().liste.filter(x=>x&&+x.t):[];
    if(liste[0]&&t-liste[0].t<3*3600e3)return;
    await FB.setDoc(vDok(t),{data,t});
    const neu=[{t,n:Object.keys(data).length}].concat(liste);
    for(const x of neu.slice(20))await FB.deleteDoc(vDok(x.t)).catch(()=>{});
    await FB.setDoc(vIndex(),{liste:neu.slice(0,20)});
  }catch(e){}
}
async function kontoVersionen(){
  if(!fbUser||!FB)return [];
  try{const s=await FB.getDoc(vIndex());return s.exists()&&Array.isArray((s.data()||{}).liste)?s.data().liste.filter(x=>x&&+x.t):[]}catch(e){return []}
}
/* ---- Angemeldet bleiben. Der Browser kann den Anmelde-Speicher leeren (Platz knapp, Safari nach 7 Tagen ohne Besuch,
   Seite aus einer anderen App geöffnet). Dann: 1) mit dem im Browser gespeicherten Passwort still wieder anmelden (Chrome),
   2) sonst oben deutlich zeigen «nicht angemeldet» mit Anmelden-Knopf, damit Änderungen nicht nur auf diesem Gerät bleiben. ---- */
const kBekannt=()=>{try{return !!(kMails().length||localStorage.getItem("pk:uid")||kIn())}catch(e){return false}};
const kInApp=()=>/FBAN|FBAV|Instagram|Line\/|; wv\)|TikTok|Snapchat|GSA\//.test(navigator.userAgent||"");
let kBandZu=false,kAutoVersucht=false,kAutoFertig=false;
function kMerkPw(mail,pw){
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  try{if(window.PasswordCredential&&navigator.credentials&&mail&&pw)navigator.credentials.store(new PasswordCredential({id:mail,password:pw,name:mail})).catch(()=>{})}catch(e){}
}
async function kAutoAnmelden(){
  if(kAutoVersucht||fbUser||!fbReady||window.PK_ANSICHT||!kBekannt()){kAutoFertig=true;kontoInfo();return false}kAutoVersucht=true;
  try{
    if(!window.PasswordCredential||!navigator.credentials)return false;
    const c=await navigator.credentials.get({password:true,mediation:"silent"});
    if(!c||!c.id||!c.password||fbUser)return false;
    await FB.signInWithEmailAndPassword(FB.auth,c.id,c.password);kRemember(c.id);toast("Du bist wieder angemeldet.");return true;
  }catch(e){return false}
  finally{kAutoFertig=true;kontoInfo()}
}
function kBand(){
  let b=$("anmeldBand");
  const zeigen=authDa&&!fbUser&&!window.PK_ANSICHT&&!kBandZu&&(kBekannt()||kInApp())&&(kAutoFertig||!fbReady||!window.PasswordCredential);   /* erst nach dem Versuch, still anzumelden */
  if(!zeigen){if(b)b.hidden=true;return}
  if(!b){b=document.createElement("div");b.id="anmeldBand";b.setAttribute("role","region");b.setAttribute("aria-label","Nicht angemeldet");
    b.addEventListener("click",e=>{const x=e.target.closest("[data-ab]");if(!x)return;if(x.dataset.ab==="zu"){kBandZu=true;b.hidden=true;return}kontoOpen()});
    const y=scrollY;document.body.prepend(b);if(y<5)requestAnimationFrame(()=>scrollTo(0,0))}   /* der Browser würde sonst um die Höhe des Bandes weiterscrollen */
  b.innerHTML=`<span><b>Du bist nicht angemeldet.</b> ${kInApp()?"Du hast die Seite in einer anderen App geöffnet. Öffne sie im Browser (Chrome), dort bist du angemeldet. Sonst bleibt":"Was du jetzt änderst, bleibt"} nur auf diesem Gerät, bis du dich anmeldest.</span><span class="ab-k"><button type="button" data-ab="an">Anmelden</button><button type="button" data-ab="zu" aria-label="Hinweis für jetzt ausblenden">Später</button></span>`;
  b.hidden=false;
}
{const st=document.createElement("style");st.textContent="#anmeldBand{position:relative;z-index:59;overflow-anchor:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;padding:10px 16px;background:#7a4b00;color:#fff;font-size:.95rem;line-height:1.4}#anmeldBand[hidden]{display:none}#anmeldBand .ab-k{display:flex;gap:8px}#anmeldBand button{background:transparent;color:inherit;border:1.5px solid currentColor;border-radius:999px;padding:6px 14px;font:inherit;cursor:pointer;min-height:40px}#anmeldBand button[data-ab=an]{background:#fff;color:#5a3700;font-weight:700}#anmeldBand button:focus-visible{outline:3px solid #fff;outline-offset:2px}";document.head.appendChild(st)}
function kontoInfo(msg){
  kBand();
  const b=$("kontoBtn"),i=$("kontoInfo");if(!b)return;
  const warte=!fbUser&&!authDa&&!!kIn();b.textContent=fbUser?"Konto ✓":warte?"Konto …":"Konto";b.classList.toggle("in",!!fbUser);
  b.setAttribute("aria-label",fbUser?"Konto: "+fbUser.email:"Anmelden oder Konto erstellen");
  if(i)i.textContent=msg||(warte?"Anmeldung wird geladen …":fbUser?("Angemeldet als "+fbUser.email+". "+(syncFehlN>=2?"Achtung: Das Speichern ins Konto klappt gerade nicht ("+syncFehler+"). Deine Änderungen bleiben sicher auf diesem Gerät, es wird weiter versucht. Bitte nicht abmelden.":syncDirty||syncBusy?"Wird gespeichert …":"Alles ist online im Konto gespeichert.")):(fbReady?"Nicht angemeldet: alles bleibt nur auf diesem Gerät. Mit einem Konto ist es auf allen Geräten gleich und sicher gespeichert.":""));
}
const AUTH_ERR={"auth/invalid-email":"Diese E-Mail-Adresse ist ungültig.","auth/missing-password":"Bitte ein Passwort eingeben.","auth/weak-password":"Das Passwort braucht mindestens 6 Zeichen.","auth/email-already-in-use":"Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.","auth/invalid-credential":"E-Mail oder Passwort stimmt nicht.","auth/wrong-password":"E-Mail oder Passwort stimmt nicht.","auth/user-not-found":"Zu dieser E-Mail gibt es kein Konto.","auth/too-many-requests":"Zu viele Versuche. Warte kurz und versuch es nochmals.","auth/requires-recent-login":"Bitte melde dich kurz ab und wieder an, dann nochmals löschen.","auth/network-request-failed":"Keine Internetverbindung.","auth/configuration-not-found":"Die Anmeldung ist in Firebase noch nicht eingeschaltet: In der Firebase-Konsole unter Authentication → Anmeldemethode «E-Mail-Adresse/Passwort» aktivieren.","auth/operation-not-allowed":"Anmelden mit E-Mail ist in Firebase ausgeschaltet: In der Firebase-Konsole unter Authentication → Anmeldemethode «E-Mail-Adresse/Passwort» aktivieren.","auth/unauthorized-domain":"Diese Seite ist in Firebase nicht erlaubt: In der Firebase-Konsole unter Authentication → Einstellungen → Autorisierte Domains diese Adresse hinzufügen."};
const authMsg=e=>AUTH_ERR[e&&e.code]||("Das hat nicht geklappt."+(e&&e.code?" ("+e.code+")":""));
/* Konto wechseln: zuletzt benutzte E-Mails merken (nur auf diesem Gerät, ohne Passwort) */
const KMAILS="pkk:mails";
const kMails=()=>{try{const a=JSON.parse(localStorage.getItem(KMAILS)||"[]");return Array.isArray(a)?a.filter(x=>typeof x==="string").slice(0,5):[]}catch(e){return []}};
function kRemember(m){m=String(m||"").trim().toLowerCase();if(!m)return;try{localStorage.setItem(KMAILS,JSON.stringify([m].concat(kMails().filter(x=>x!==m)).slice(0,5)))}catch(e){}}
function kForget(m){try{localStorage.setItem(KMAILS,JSON.stringify(kMails().filter(x=>x!==m)))}catch(e){}}
/* Konto löschen: Firebase schickt einen Link per E-Mail. Öffnet man ihn, steht er hier (kDelLink) und bestätigt das Löschen. */
var kDelLink="";
function kDelPruefen(u){
  const h=location.href;if(kDelLink||!/konto-loeschen=1/.test(h)||!FB.isSignInWithEmailLink(FB.auth,h))return;
  try{history.replaceState(null,"",location.pathname)}catch(e){}
  if(!u){setTimeout(()=>toast("Melde dich zuerst an. Tippe danach nochmals auf den Link in der E-Mail."),500);return}
  kDelLink=h;setTimeout(()=>{kontoOpen();const g=document.querySelector('[data-k="delgo"]');if(g)g.focus()},300);
}
function kontoOpen(){
  if(!fbUser&&!authDa&&kIn()){kWarte=true;toast("Anmeldung wird geladen …");return}
  const d=$("konto"),c=$("kontoDyn");
  const others=kMails().filter(m=>!fbUser||m!==String(fbUser.email||"").toLowerCase());
  let pre="";try{pre=(sessionStorage.getItem("pkk:switch")||"").trim();sessionStorage.removeItem("pkk:switch")}catch(e){}
  c.innerHTML=fbUser?`<h2 id="kontoTitle">Konto und Daten</h2>
<p>Angemeldet als <b>${esc(fbUser.email)}</b>.</p>
<p class="qhint">Deine Änderungen, Listen, dein Lernstand und Lernplan werden automatisch online gespeichert. Auf jedem Gerät, auf dem du dich anmeldest, ist alles gleich.</p>
<p class="qhint" id="kStand">${kStandText()}</p>
<div class="qrow"><button type="button" class="btn small" data-k="jetzt">Jetzt abgleichen</button></div>
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qrow"><button type="button" class="btn" data-k="switch">Konto wechseln</button><button type="button" class="btn danger" data-k="out">Abmelden</button></div>
${others.length?`<p class="qhint">Wechseln zu: ${others.map(m=>`<button type="button" class="linkbtn" data-k="switch" data-mail="${esc(m)}">${esc(m)}</button>`).join(" · ")}</p>`:""}
<p class="qhint">Beim Wechseln oder Abmelden wird zuerst alles im Konto gespeichert, dann wird dieses Gerät geleert. Deine Daten bleiben sicher im Konto.</p>
${FG_AN?`<h3 id="kFgT">Freigabe-Code</h3><div id="kFg">${fgHtml()}</div>`:""}
<p class="qhint"><button type="button" class="linkbtn" data-k="staende" aria-expanded="false" aria-controls="kStaende">Ältere Stände ansehen und wiederherstellen …</button></p><div id="kStaende" hidden></div>
<p class="qhint"><button type="button" class="linkbtn" data-k="pwmail">Passwort ändern …</button> · <button type="button" class="linkbtn" data-k="del">Konto löschen …</button></p>
<div id="kDel"${kDelLink?"":" hidden"}><h3>Konto endgültig löschen</h3>
<p class="qhint">Das löscht dein Konto mit allem darin: Lernstand, Listen, Änderungen und deine Fotos. Auch dieses Gerät wird geleert. Das lässt sich nicht rückgängig machen.</p>
${kDelLink?`<p class="qhint"><b>E-Mail bestätigt.</b> Tippe auf «Endgültig löschen», um dein Konto jetzt zu löschen.</p>
<div class="qrow"><button type="button" class="btn danger" data-k="delgo">Endgültig löschen</button><button type="button" class="btn" data-k="delno">Abbrechen</button></div>`
:`<p class="qhint">Zur Sicherheit bekommst du eine E-Mail an <b>${esc(fbUser.email)}</b>. Erst wenn du dort auf den Link tippst, kannst du das Konto löschen.</p>
<div class="qrow"><button type="button" class="btn danger" data-k="delmail">Bestätigungs-E-Mail schicken</button><button type="button" class="btn" data-k="delno">Abbrechen</button></div>`}</div>`
  :`<h2 id="kontoTitle">Konto und Daten</h2>
<p class="qhint">Mit einem Konto ist alles auf Handy und Laptop gleich und geht nicht verloren, auch wenn du Browserdaten löschst.</p>
${others.length?`<p class="qhint">Zuletzt hier benutzt: ${others.map(m=>`<button type="button" class="linkbtn" data-k="pick" data-mail="${esc(m)}">${esc(m)}</button>`).join(" · ")}</p>`:""}
<form id="kForm" autocomplete="on" onsubmit="return false">
<div class="fld"><label for="kMail">E-Mail</label><input type="email" id="kMail" autocomplete="username" required></div>
<div class="fld"><label for="kPw">Passwort (mindestens 6 Zeichen)</label><input type="password" id="kPw" autocomplete="current-password" required></div>
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qrow"><button type="submit" class="btn primary" data-k="in">Anmelden</button><button type="button" class="btn" data-k="new">Neues Konto erstellen</button></div>
<p class="qhint"><button type="button" class="linkbtn" data-k="reset">Passwort vergessen?</button></p></form>${FG_AN?fgEingabeHtml():""}<p class="qhint"><button type="button" class="linkbtn" data-k="staende" aria-expanded="false" aria-controls="kStaende">Ältere Stände ansehen und wiederherstellen …</button></p><div id="kStaende" hidden></div>`;
  d.hidden=false;qzInert(true);if(fbUser&&FG_AN)fgInfo();
  const mi=$("kMail");if(mi&&!pre&&!fbUser&&others[0])pre=others[0];   /* zuletzt hier benutzte E-Mail schon eintragen */
  if(mi&&pre){mi.value=pre;const pw=$("kPw");if(pw){pw.focus();$("konto").scrollTop=0;return}}
  const f=c.querySelector("input,button");if(f)f.focus();$("konto").scrollTop=0;
}
/* Lerndokus sind privat: nach der Anmeldung den Zugang holen (Cookie), danach die Liste neu laden */
function pwZugangHolen(u){if(!u||!u.getIdToken)return;u.getIdToken().then(t=>fetch("/api/pw-zugang",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:t})})).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.ok&&typeof PWLp!=="undefined"){PWL=null;PWLp=null;/* Übersicht offen und noch leer geladen: neu zeichnen */const d=document.getElementById("pwBox");if(d&&d.open&&typeof PWC!=="undefined"&&PWC===null&&typeof pwOpen==="function")pwOpen()}}).catch(()=>{})}
function pwZugangWeg(){fetch("/api/pw-zugang",{method:"DELETE"}).catch(()=>{});if(typeof PWLp!=="undefined"){PWL=null;PWLp=null}}
function kontoClose(){$("konto").hidden=true;qzInert(false);try{$("kontoBtn").focus()}catch(e){}}
async function kontoClick(e){
  const b=e.target.closest("[data-k]");if(!b)return;
  const a=b.dataset.k,m=$("kMsg"),say=t=>{if(m)m.textContent=t};
  if(a==="close")return kontoClose();
  if(a==="jetzt"){if(!fbUser)return;b.disabled=true;say("Wird abgeglichen …");clearTimeout(syncTimer);syncDirty=true;await abgleich("down");b.disabled=false;
    const k=$("kStand");if(k)k.textContent=kStandText();say(syncDirty?"Keine Verbindung zum Konto. Versuch es nochmals.":"Abgeglichen. Auf jedem Gerät mit dieser E-Mail ist jetzt alles gleich.");return}
  if(a.startsWith("fg"))return a==="fgans"?fgAnsehen(b):fgKlick(a,b);
  if(a==="pick"){const mi=$("kMail");if(mi){mi.value=b.dataset.mail||"";const pw=$("kPw");if(pw)pw.focus()}return}
  if(a==="del"){const k=$("kDel");if(k){k.hidden=false;const g=k.querySelector("[data-k=delmail],[data-k=delgo]");if(g)g.focus()}return}
  if(a==="delno"){kDelLink="";const k=$("kDel");if(k)k.hidden=true;return}
  if(a==="staende"){const k=$("kStaende");if(!k)return;const auf=k.hidden;k.hidden=!auf;b.setAttribute("aria-expanded",String(auf));if(auf)staendeZeigen();return}
  if(a==="stand"){
    if(b.dataset.arm!=="1"){b.dataset.arm="1";b.textContent="Wirklich? Nochmals tippen";setTimeout(()=>{if(b.isConnected&&!b.disabled){b.dataset.arm="";b.textContent="Wiederherstellen"}},5000);return}
    b.disabled=true;b.textContent="Wird wiederhergestellt …";
    try{
      let data=null;const t=+b.dataset.t;
      if(b.dataset.q==="g"){const x=(await pkStaendeGeraet()).find(x=>x.t===t);data=x&&x.data}
      else if(fbUser&&FB){const d=await FB.getDoc(vDok(t));data=d.exists()?(d.data()||{}).data:null}
      if(!data||typeof data!=="object"){say("Dieser Stand ist nicht mehr da.");b.disabled=false;b.dataset.arm="";b.textContent="Wiederherstellen";return}
      try{sessionStorage.setItem("pkk:wieder",String(t))}catch(e){}
      await pkAllesErsetzen(data,"vorWieder");
    }catch(err){say("Das Wiederherstellen hat nicht geklappt.");b.disabled=false;b.dataset.arm="";b.textContent="Wiederherstellen"}
    return}
  if(!FB){say("Die Anmeldung ist gerade nicht erreichbar. Bist du online?");return}
  const mail=($("kMail")||{}).value||"",pw=($("kPw")||{}).value||"";
  try{
    if(a==="in"){say("Wird angemeldet …");await FB.signInWithEmailAndPassword(FB.auth,mail.trim(),pw);kRemember(mail);kMerkPw(mail.trim(),pw);kontoClose();toast("Angemeldet.")}
    else if(a==="new"){say("Konto wird erstellt …");await FB.createUserWithEmailAndPassword(FB.auth,mail.trim(),pw);kRemember(mail);kMerkPw(mail.trim(),pw);kontoClose();toast("Konto erstellt. Alles wird jetzt online gespeichert.")}
    else if(a==="switch"){
      say("Wird gespeichert und gewechselt …");
      if(syncDirty||dGet().length){clearTimeout(syncTimer);await syncUp()}
      if(dGet().length){say("Wechseln geht gerade nicht: Deine letzten Änderungen sind noch nicht im Konto ("+(syncFehler||"keine Verbindung")+"). Versuch es gleich nochmals.");return}
      await pkStandMerken("vorAbmelden");
      kRemember(fbUser&&fbUser.email);
      kAbmelden=true;await FB.signOut(FB.auth);pwZugangWeg();await pwKopienWeg();
      kontoKeysWeg();localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");localStorage.removeItem("pk:zeiten");dClear();localStorage.removeItem("pk:undo");
      try{sessionStorage.setItem("pkk:switch",b.dataset.mail||" ");sessionStorage.setItem("pkk:open","1")}catch(e){}
      location.reload();
    }
    else if(a==="delgo"){
      if(!kDelLink){say("Bitte zuerst die Bestätigungs-E-Mail anfordern und dort auf den Link tippen.");return}
      const u=FB.auth.currentUser||fbUser,em=String(u.email||"");
      say("Wird geprüft …");
      try{await FB.reauthenticateWithCredential(u,FB.EmailAuthProvider.credentialWithLink(em,kDelLink))}
      catch(err){kDelLink="";say("Der Link ist abgelaufen oder schon gebraucht. Schick dir eine neue E-Mail.");return}
      kDelLink="";
      say("Konto wird gelöscht …");clearTimeout(syncTimer);syncDirty=false;
      await FB.allesWeg(u.uid);
      try{indexedDB.deleteDatabase("pw")}catch(e){}
      try{indexedDB.deleteDatabase("pksync")}catch(e){}
      kAbmelden=true;await FB.deleteUser(u);
      kForget(em.toLowerCase());
      syncKeys().forEach(k=>localStorage.removeItem(k));["pk:uid","pk:syncT","pk:undo"].forEach(k=>localStorage.removeItem(k));
      try{sessionStorage.setItem("pkk:gone","1")}catch(e){}
      location.reload();
    }
    else if(a==="delmail"||a==="pwmail"){
      const em=String(fbUser.email||"");say("E-Mail wird geschickt …");
      try{
        if(a==="delmail")await FB.sendSignInLinkToEmail(FB.auth,em,{url:location.origin+"/?konto-loeschen=1",handleCodeInApp:true});
        else await FB.sendPasswordResetEmail(FB.auth,em);
      }catch(err){
        if(err&&err.code==="auth/operation-not-allowed"){say("Löschen per E-Mail ist in Firebase noch nicht eingeschaltet: Firebase-Konsole → Authentication → Anmeldemethode → E-Mail-Adresse/Passwort → «E-Mail-Link (Anmeldung ohne Passwort)» aktivieren.");return}
        throw err}
      say("E-Mail ist unterwegs an "+em+". "+(a==="delmail"?"Tippe dort auf den Link, am besten auf diesem Gerät. Danach kannst du das Konto löschen.":"Dort kannst du ein neues Passwort setzen.")+" Schau auch im Spam-Ordner nach.")}
    else if(a==="reset"){if(!mail.trim()){say("Gib oben deine E-Mail ein, dann tipp nochmals auf «Passwort vergessen?».");return}await FB.sendPasswordResetEmail(FB.auth,mail.trim());say("E-Mail zum Zurücksetzen ist unterwegs. Schau auch im Spam-Ordner nach.")}
    else if(a==="out"){
      if(!armBk2(b))return;
      if(syncDirty||dGet().length){clearTimeout(syncTimer);say("Wird gespeichert …");await syncUp()}
      if(dGet().length){b.dataset.arm="";b.textContent="Abmelden";
        say("Abmelden geht gerade nicht: Deine letzten Änderungen sind noch nicht im Konto ("+(syncFehler||"keine Verbindung")+"). Beim Abmelden wären sie auf diesem Gerät weg. Bleib angemeldet, es wird weiter versucht.");return}
      await pkStandMerken("vorAbmelden");
      kAbmelden=true;await FB.signOut(FB.auth);pwZugangWeg();await pwKopienWeg();
      kontoKeysWeg();localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");localStorage.removeItem("pk:zeiten");dClear();
      location.reload();
    }
  }catch(err){say(authMsg(err))}
}
const STAND_GRUND={auto:"Automatisch gesichert",sync:"Vor dem Übernehmen von einem anderen Gerät",vorWieder:"Vor einem Wiederherstellen",vorKonto:"Vor dem Anmelden",vorAbmelden:"Vor dem Abmelden",import:"Vor dem Laden einer Sicherung"};
/* Was ist auf diesem Gerät? Hilft beim Vergleichen von Handy und Laptop (gleiche E-Mail? gleich viele Listen?) */
function kStandText(){let n=0;try{const l=JSON.parse(localStorage.getItem("pk:lists")||"[]");n=Array.isArray(l)?l.length:0}catch(e){}
  const t=+localStorage.getItem("pk:syncT")||0;return `Auf diesem Gerät: ${n} ${n===1?"Liste":"Listen"}. Zuletzt mit dem Konto abgeglichen: ${t?standZeit(t):"noch nie"}.`}
const standZeit=t=>new Date(t).toLocaleString("de-CH",{weekday:"short",day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"});
async function staendeZeigen(){
  const k=$("kStaende");if(!k)return;k.innerHTML=`<p class="qhint" role="status">Wird geladen …</p>`;
  const [g,o]=await Promise.all([pkStaendeGeraet(),kontoVersionen()]);
  const a=g.map(x=>({t:x.t,q:"g",grund:x.grund,n:Object.keys(x.data||{}).length})).concat(o.map(x=>({t:+x.t,q:"k",n:+x.n||0}))).sort((x,y)=>y.t-x.t).slice(0,40);
  k.innerHTML=a.length?`<p class="qhint">Ältere Stände von Lernstand, Listen und Änderungen. Vor dem Wiederherstellen wird der jetzige Stand aufgehoben, du kannst also jederzeit zurück.</p><ul class="kst">${a.map(x=>`<li><span><b>${esc(standZeit(x.t))}</b><br><span class="qhint">${x.q==="k"?"Im Konto gesichert":esc(STAND_GRUND[x.grund]||"Gesichert")} · ${x.q==="k"?"im Konto":"auf diesem Gerät"} · ${x.n} Einträge</span></span><button type="button" class="btn small" data-k="stand" data-q="${x.q}" data-t="${x.t}">Wiederherstellen</button></li>`).join("")}</ul>`
    :`<p class="qhint">Noch keine älteren Stände. Die Seite hebt automatisch alle paar Stunden einen auf${fbUser?", auch im Konto":""}.</p>`;
}
{const st=document.createElement("style");st.textContent=".kst{list-style:none;margin:6px 0 10px;padding:0;display:grid;gap:6px}.kst li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:12px}.kst .btn{flex:none;min-height:44px}";document.head.appendChild(st)}
function armBk2(b){if(b.dataset.arm==="1")return true;b.dataset.arm="1";b.textContent="Wirklich abmelden?";setTimeout(()=>{b.dataset.arm="";b.textContent="Abmelden"},5000);return false}
/* ---- Freigabe-Code: wer angemeldet ist, macht einen 6-stelligen Code (gültig 1 Tag bis 1 Monat, wählbar). Wer ihn eingibt, sieht seinen Stand, nur lesen.
   Solange ein Code gilt, schickt diese Seite nach Änderungen den Stand, eigene Fotos und eigene Lerndokus an den Server (/api/freigabe…).
   Besucher: siehe ganz oben im Kopf (Besucher-Ansicht, alles nur im Arbeitsspeicher). ---- */
const FG_AN=true;   /* beide Seiten haben eine eigene Freigabe auf dem Server */
const FG_DAUER=[[1,"1 Tag"],[3,"3 Tage"],[7,"1 Woche"],[14,"2 Wochen"],[30,"1 Monat"]];
const fgDauerWahl=(id,v)=>`<label class="fg-dauer" for="${id}">Gültig für <select id="${id}">${FG_DAUER.map(([t,n])=>`<option value="${t}"${t===v?" selected":""}>${n}</option>`).join("")}</select></label>`;
const FG_KEY="pkc:freigabe",FG_DOK="pkc:fgdok";
let FG={info:null,laeuft:false,nochmal:false,timer:0,fehler:""};
const fgLokal=()=>{try{const o=JSON.parse(localStorage.getItem(FG_KEY)||"null");return o&&o.bis>Date.now()?o:null}catch(e){return null}};
const fgLokalSetz=o=>{try{o?localStorage.setItem(FG_KEY,JSON.stringify(o)):(localStorage.removeItem(FG_KEY),localStorage.removeItem(FG_DOK))}catch(e){}};
async function fgRuf(pfad,body){
  if(!fbUser||!fbUser.getIdToken)throw new Error("anmelden");
  const token=await fbUser.getIdToken();
  const r=await fetch("/api/freigabe"+pfad,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...body,token})});
  if(r.status===403)throw new Error("konto");
  if(r.status===429)return r.json().catch(()=>({ok:false,voll:true}));
  if(!r.ok)throw new Error("netz");
  return r.json();
}
const fgZeit=t=>new Date(t).toLocaleString("de-CH",{weekday:"short",day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
function fgStandDaten(){const o={};for(const k of syncKeys()){const v=localStorage.getItem(k);if(v!=null)o[k]=v}
  /* OneDrive-Links der Lerndokus bleiben privat: Besucher sehen die gespeicherte Kopie */
  if(o["pk:pw"])try{const x=JSON.parse(o["pk:pw"]);if(x&&x.d&&typeof x.d==="object")for(const d of Object.values(x.d))if(d&&typeof d==="object")delete d.od;o["pk:pw"]=JSON.stringify(x)}catch(e){delete o["pk:pw"]}
  return o}
/* alle Foto-ids (eigene Fotos im Konto) aus der Pflanzenliste */
function fgFotoIds(){const s=new Set();try{for(const p of ALL)for(const im of (p.imgs||[]))if(im&&/^[0-9a-f]{32}$/.test(String(im.id||"")))s.add(String(im.id))}catch(e){}return [...s]}
async function fgFotoHol(id){
  if(IMGS.has(id)&&String(IMGS.get(id)).startsWith("data:"))return IMGS.get(id);
  try{const s=await FB.getDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"fotos",id));if(s.exists()&&typeof s.data().d==="string")return s.data().d}catch(e){}
  return null;
}
/* Stand senden (gebündelt; läuft immer nur einmal gleichzeitig) */
function fgBald(ms){if(!FG_AN||!fgLokal()||!fbUser||window.PK_ANSICHT)return;clearTimeout(FG.timer);FG.timer=setTimeout(()=>fgSenden().catch(()=>{}),ms==null?4000:ms)}
async function fgSenden(){
  if(!fgLokal()||!fbUser||window.PK_ANSICHT)return false;
  if(FG.laeuft){FG.nochmal=true;return false}
  FG.laeuft=true;FG.fehler="";
  try{
    const t=Date.now(),r=await fgRuf("/stand",{data:fgStandDaten(),t});
    if(!r.ok){fgLokalSetz(null);FG.info=null;fgZeigen();return false}   /* Code gibt es nicht mehr (abgelaufen oder auf einem anderen Gerät gelöscht) */
    FG.info={...(FG.info||fgLokal()),t};fgZeigen();
    /* Fotos und eigene Lerndokus: nur was noch fehlt oder neuer ist */
    const da=await fgRuf("/fotos",{});const hat=new Set(da.ids||[]);
    for(const id of fgFotoIds()){if(hat.has(id))continue;const d=await fgFotoHol(id);if(d&&d.length<800000)await fgRuf("/foto",{id,d}).catch(()=>{})}
    let gesendet={};try{gesendet=JSON.parse(localStorage.getItem(FG_DOK)||"{}")||{}}catch(e){}
    const dokHat=new Set(da.dokus||[]);
    for(const doc of (await pwDocs()).filter(x=>x.t)){   /* eigene Lerndokus und geänderte (auch aus Word) */
      if(dokHat.has(doc.id)&&gesendet[doc.id]===doc.t)continue;
      const inh=await pwInhalt(doc).catch(()=>null);if(!inh||!inh.html)continue;
      const r2=await fgRuf("/doku",{id:doc.id,html:JSON.stringify({html:inh.html,text:inh.text||"",t:doc.t})}).catch(()=>null);
      if(r2&&r2.ok){gesendet[doc.id]=doc.t;try{localStorage.setItem(FG_DOK,JSON.stringify(gesendet))}catch(e){}}
    }
    return true;
  }catch(e){FG.fehler=e.message==="konto"?"konto":"netz";fgZeigen();return false}
  finally{FG.laeuft=false;if(FG.nochmal){FG.nochmal=false;fgBald(1500)}}
}
/* Teil im Konto-Fenster (angemeldet) */
function fgHtml(){
  const i=FG.info;
  if(FG.fehler==="konto")return `<p class="qhint">Den Freigabe-Code gibt es nur für das Konto, dem diese Seite gehört.</p>`;
  if(!i)return `<p class="qhint">Mit einem Code können andere (zum Beispiel im ÜK) alles anschauen, was du hier hast: Pflanzen, Listen, Lernstand, Fortschritt und Pflanzenwerk. Ändern können sie nichts.</p>
<div class="qrow">${fgDauerWahl("fgTage",3)}<button type="button" class="btn primary" data-k="fgneu">Code erstellen</button></div>`;
  const c=String(i.code||"").replace(/\D/g,"").slice(0,6),z=c.slice(0,3)+" "+c.slice(3);
  return `<p class="fg-code" aria-label="Code ${c.split("").join(" ")}">${z}</p>
<p class="qhint">Gültig bis ${esc(fgZeit(i.bis))}. Wer ihn auf dieser Seite unter «Konto» → «Mit Code ansehen» eingibt, sieht alles, kann aber nichts ändern.</p>
<p class="qhint" role="status">${FG.laeuft?"Stand wird gesendet …":i.t?"Dein Stand von "+esc(fgZeit(i.t))+" ist freigegeben.":"Stand wird gleich gesendet …"}${FG.fehler==="netz"?" Senden ging gerade nicht (keine Verbindung?), es wird später nochmals versucht.":""}</p>
<div class="qrow">${fgDauerWahl("fgTage2",3)}<button type="button" class="btn" data-k="fgdauer">Ab jetzt so lange gültig</button></div>
<div class="qrow"><button type="button" class="btn" data-k="fgsenden">Stand jetzt senden</button><button type="button" class="btn" data-k="fgneu">Neuer Code</button><button type="button" class="btn danger" data-k="fgweg">Code löschen</button></div>`;
}
function fgZeigen(){const b=$("kFg");if(b)b.innerHTML=fgHtml()}
async function fgInfo(){
  if(!FG_AN||!fbUser||window.PK_ANSICHT)return;
  try{const r=await fgRuf("",{});FG.fehler="";FG.info=r.info||null;fgLokalSetz(FG.info?{bis:FG.info.bis}:null)}
  catch(e){FG.fehler=e.message==="konto"?"konto":"";if(!FG.fehler)FG.info=fgLokal()?{...fgLokal(),...(FG.info||{})}:null}
  fgZeigen();
  if(FG.info&&FG.info.code)fgBald(4000);   /* erst nach dem Abgleich senden, damit nie ein älterer Stand einen neueren ersetzt */
}
async function fgKlick(a,b){
  const m=$("kMsg"),say=t=>{if(m)m.textContent=t};
  try{
    if(a==="fgneu"){
      if(FG.info&&b.dataset.arm!=="1"){b.dataset.arm="1";b.textContent="Wirklich neuer Code? Der alte geht dann nicht mehr";setTimeout(()=>{b.dataset.arm="";b.textContent="Neuer Code"},5000);return}
      const w=$("fgTage")||$("fgTage2");b.disabled=true;const r=await fgRuf("",{was:"neu",tage:+(w&&w.value)||3});
      if(!r.ok){b.disabled=false;say(r.voll?"Gerade haben zu viele Konten einen Code. Versuch es später nochmals.":"Das ging gerade nicht.");return}
      FG.info={code:r.code,bis:r.bis,t:0};fgLokalSetz({bis:r.bis});
      try{localStorage.removeItem(FG_DOK)}catch(e){}
      fgZeigen();await fgSenden();say("");return;
    }
    if(a==="fgweg"){
      if(b.dataset.arm!=="1"){b.dataset.arm="1";b.textContent="Wirklich löschen?";setTimeout(()=>{b.dataset.arm="";b.textContent="Code löschen"},5000);return}
      await fgRuf("",{was:"weg"});FG.info=null;fgLokalSetz(null);fgZeigen();toast("Code gelöscht. Niemand kann deinen Stand mehr ansehen.");return;
    }
    if(a==="fgdauer"){const w=$("fgTage2");b.disabled=true;const r=await fgRuf("",{was:"dauer",tage:+(w&&w.value)||3});b.disabled=false;
      if(!r.ok){say("Den Code gibt es nicht mehr. Mach einen neuen.");FG.info=null;fgLokalSetz(null);fgZeigen();return}
      FG.info={...FG.info,bis:r.bis};fgLokalSetz({bis:r.bis});fgZeigen();toast("Der Code gilt jetzt bis "+fgZeit(r.bis)+".");return}
    if(a==="fgsenden"){b.disabled=true;const ok=await fgSenden();b.disabled=false;if(ok)toast("Stand gesendet");return}
  }catch(e){say(e.message==="konto"?"Den Freigabe-Code gibt es nur für das Konto, dem diese Seite gehört.":"Das ging gerade nicht. Bist du online?");b.disabled=false}
}
/* Besucher: Code eingeben (im Konto-Fenster, abgemeldet) */
function fgEingabeHtml(){return `<h3 id="fgAnsT">Mit Code ansehen</h3>
<p class="qhint">Hat dir jemand einen Code für diese Seite gegeben? Dann kannst du damit alles anschauen, ohne Konto.</p>
<form id="fgForm" onsubmit="return false"><div class="fld"><label for="fgCode">6-stelliger Code</label><input id="fgCode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" pattern="[0-9 ]*" placeholder="123 456" aria-describedby="fgMsg"></div>
<p class="qmsg" id="fgMsg" role="alert"></p><div class="qrow"><button type="submit" class="btn primary" data-k="fgans">Ansehen</button></div></form>`}
async function fgAnsehen(b){
  const i=$("fgCode"),m=$("fgMsg"),say=t=>{if(m)m.textContent=t};
  const code=String(i&&i.value||"").replace(/\D/g,"");
  if(code.length!==6){say("Der Code hat 6 Ziffern.");if(i)i.focus();return}
  b.disabled=true;say("");
  try{
    const r=await fetch("/api/freigabe/ansehen",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code})});
    const j=await r.json().catch(()=>({}));
    if(r.ok&&j.ok){try{sessionStorage.setItem("pk:ansehen","1")}catch(e){}location.reload();return}
    if(r.status===429)say(j.gesperrt?"Zu viele falsche Versuche. Warte 15 Minuten und versuche es dann nochmals.":"Zu viele Anfragen. Bitte eine Minute warten.");
    else say("Dieser Code stimmt nicht oder gilt nicht mehr."+(Number.isInteger(j.rest)&&j.rest<=3?" Noch "+j.rest+" Versuche.":""));
  }catch(e){say("Das ging gerade nicht. Bist du online?")}
  b.disabled=false;if(i){i.focus();i.select()}
}
{const st=document.createElement("style");st.textContent=".fg-dauer{display:inline-flex;align-items:center;gap:8px;margin-right:6px}.fg-dauer select{min-height:44px;font:inherit;border:1px solid var(--line);border-radius:10px;padding:4px 8px;background:var(--card,#fff);color:inherit}.fg-code{font-size:2.2rem;font-weight:700;letter-spacing:.12em;font-variant-numeric:tabular-nums;margin:8px 0 4px;color:var(--accent)}#kFg{margin:4px 0 12px}";document.head.appendChild(st)}
async function kontoStart(){
  setTimeout(()=>{if(!authDa){authDa=true;kontoInfo();if(kWarte){kWarte=false;kontoOpen()}}},12000);
  try{
    const base="https://www.gstatic.com/firebasejs/"+FB_V+"/";
    const [A,U]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js")]);
    const app=A.initializeApp(FB_CONFIG);
    FB={auth:U.getAuth(app),db:true,...KD,
      reauthenticateWithCredential:U.reauthenticateWithCredential,EmailAuthProvider:U.EmailAuthProvider,deleteUser:U.deleteUser,
      signInWithEmailAndPassword:U.signInWithEmailAndPassword,createUserWithEmailAndPassword:U.createUserWithEmailAndPassword,sendPasswordResetEmail:U.sendPasswordResetEmail,signOut:U.signOut,sendSignInLinkToEmail:U.sendSignInLinkToEmail,isSignInWithEmailLink:U.isSignInWithEmailLink};
    fbReady=true;
    let first=true;
    U.onAuthStateChanged(FB.auth,u=>{const warIn=kIn();fbUser=u||null;authDa=true;kInSet(u);
      if(!u&&warIn&&!kAbmelden)setTimeout(()=>toast("Du bist nicht mehr angemeldet. Bitte melde dich nochmals an, deine Daten sind im Konto."),600);
      if(kWarte){kWarte=false;setTimeout(kontoOpen,0)}kontoInfo();kDelPruefen(u);if(typeof fotoGate==="function")fotoGate();if(fbUser){syncDown(first);pwZugangHolen(fbUser);if(first||!FG.info)fgInfo();try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}}else if(first)kAutoAnmelden();first=false});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&fbUser){syncDown(false);if(FG_AN)fgInfo()}if(document.visibilityState==="hidden"&&fbUser&&(syncDirty||dGet().length)){clearTimeout(syncTimer);syncUp()}});
  }catch(e){fbReady=false;authDa=true;kontoInfo(navigator.onLine===false?"Offline: Anmelden geht wieder, sobald du Internet hast.":"")}
}
$("kontoBtn").onclick=kontoOpen;
$("kontoCard").addEventListener("click",kontoClick);
$("konto").addEventListener("keydown",e=>{if(e.key==="Escape")kontoClose()});
/* Besucher-Ansicht (Freigabe-Code): kein Konto, kein Abgleich */
if(!window.PK_ANSICHT){kontoInfo();kontoStart()}
/* Besucher-Ansicht: Band oben mit «Ansicht beenden»; Meldung, wenn der Code nicht mehr gilt */
(function(){
  let ende="";try{ende=sessionStorage.getItem("pk:ansehenEnde")||"";sessionStorage.removeItem("pk:ansehenEnde")}catch(e){}
  if(ende)setTimeout(()=>toast(ende==="abgelaufen"?"Der Code gilt nicht mehr (abgelaufen oder gelöscht). Du siehst wieder die normale Seite.":ende==="leer"?"Für diesen Code ist noch nichts freigegeben. Versuch es in einer Minute nochmals.":"Die freigegebene Ansicht konnte nicht geladen werden. Bist du online?"),500);
  const A=window.PK_ANSICHT;if(!A)return;
  const b=document.createElement("div");b.id="ansBand";b.setAttribute("role","region");b.setAttribute("aria-label","Freigabe-Ansicht");
  b.innerHTML=`<span>Du schaust diese Seite mit einem <b>Freigabe-Code</b> an. Nur anschauen: hier wird nichts gespeichert.${A.t?" Stand vom "+esc(fgZeit(A.t))+".":""}</span><button type="button" id="ansEnde">Ansicht beenden</button>`;
  const y=scrollY;document.body.prepend(b);if(y<5)requestAnimationFrame(()=>scrollTo(0,0));
  $("ansEnde").addEventListener("click",async()=>{try{sessionStorage.removeItem("pk:ansehen")}catch(e){}try{await fetch("/api/freigabe/ansehen",{method:"DELETE"})}catch(e){}location.reload()});
  /* läuft der Code ab, während die Seite offen ist: zurück zur normalen Seite */
  if(A.bis)setTimeout(()=>{try{sessionStorage.removeItem("pk:ansehen");sessionStorage.setItem("pk:ansehenEnde","abgelaufen")}catch(e){}location.reload()},Math.max(1000,Math.min(A.bis-Date.now(),2147483647)));
})();
try{if(sessionStorage.getItem("pkk:gone")){sessionStorage.removeItem("pkk:gone");setTimeout(()=>toast("Dein Konto ist gelöscht."),400)}}catch(e){}
/* nach dem Neuladen wegen eines Abgleichs dieselbe Ansicht wieder öffnen */
try{const a=sessionStorage.getItem("pkk:ansicht");if(a){sessionStorage.removeItem("pkk:ansicht");setTimeout(()=>{try{if(a==="lz:lists"||a==="lz:amt")lzOpenLists();else if(a==="lz:raetsel")rzOpen();else if(a==="lz:fort"){const b=$("fortBtn");if(b)b.click()}else if(a.startsWith("lz:")){const b=$("lernBtn");if(b)b.click()}else if(a.startsWith("qz:")){const b=$("quizBtn");if(b)b.click()}}catch(e){}},300)}}catch(e){}
try{if(sessionStorage.getItem("pkk:neu")){sessionStorage.removeItem("pkk:neu");setTimeout(()=>toast("Änderungen von deinem anderen Gerät übernommen."),400)}}catch(e){}
try{const w=sessionStorage.getItem("pkk:wieder");if(w){sessionStorage.removeItem("pkk:wieder");setTimeout(()=>toast("Stand vom "+standZeit(+w)+" wiederhergestellt. Der vorherige ist unter «Ältere Stände» aufgehoben."),400)}}catch(e){}
try{if(sessionStorage.getItem("pkk:open")){sessionStorage.removeItem("pkk:open");setTimeout(kontoOpen,300)}}catch(e){}
