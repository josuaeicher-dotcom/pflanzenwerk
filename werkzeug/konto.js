/* ---- Konto (Firebase): Anmelden mit E-Mail und Passwort, alles wird online im Konto gespeichert und auf allen Geräten gleich gehalten.
   Gespeichert wird ein Dokument nutzer/{uid}/daten/pflanzen mit allen Einträgen «pk:…» dieses Browsers.
   Ohne Internet oder ohne Anmeldung läuft die Seite wie bisher nur auf dem Gerät. ---- */
const FB_CONFIG={apiKey:"AIzaSyDgPxhL884NxdPLVLLufr8NJ_WcyyLmqYs",authDomain:"pflanzenwerk-2e630.firebaseapp.com",projectId:"pflanzenwerk-2e630",storageBucket:"pflanzenwerk-2e630.firebasestorage.app",messagingSenderId:"940006008937",appId:"1:940006008937:web:df9eab89ac8ddf6789daf8"};
const FB_V="10.12.2";
const NOSYNC=new Set(["pk:lastbackup","pk:uid","pk:syncT","pk:undo","pk:zeiten"]);
const KONTO_DOK="pflanzen";   /* Name des Dokuments im Konto; beim Bauen pro Seite gesetzt */
var FB=null,fbUser=null,syncTimer=0,syncBusy=false,syncDirty=false,fbReady=false;
const syncKeys=()=>Object.keys(backupData()).filter(k=>!NOSYNC.has(k));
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
function syncSoon(){syncDirty=true;clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,1500);kontoInfo()}
const lokalDaten=()=>{const d={};syncKeys().forEach(k=>{const v=localStorage.getItem(k);if(v!=null)d[k]=v});return d};
/* Mitten im Lernen, im Lerntest, beim Auswählen von Pflanzen oder in einem Steckbrief: dann die Seite nicht neu laden.
   «Meine Listen», die Einstellungen davor und der Fortschritt zählen nicht: dort wird nach dem Neuladen dieselbe Ansicht wieder geöffnet. */
const beschaeftigt=()=>(typeof lzOpen!=="undefined"&&lzOpen&&["run","hear","pick"].includes(lzView))||(typeof qzOpen!=="undefined"&&qzOpen&&qzView==="run")||!$("sheet").hidden;
function ansichtMerken(){try{const v=typeof lzOpen!=="undefined"&&lzOpen?"lz:"+lzView:typeof qzOpen!=="undefined"&&qzOpen?"qz:"+qzView:"";v?sessionStorage.setItem("pkk:ansicht",v):sessionStorage.removeItem("pkk:ansicht")}catch(e){}}
const kontoRef=()=>FB.doc(FB.db,"nutzer",fbUser.uid,"daten",KONTO_DOK);
/* Stand im Konto lesen und schreiben, wenn möglich als Transaktion: zwei Geräte gleichzeitig überschreiben sich nicht */
async function kontoTx(fn){
  const ref=kontoRef();
  if(FB.runTransaction)return FB.runTransaction(FB.db,async tx=>{const s=await tx.get(ref);const o=fn(s.exists()?s.data()||{}:null);if(o&&o.doc)tx.set(ref,o.doc);return o});
  const s=await FB.getDoc(ref);const o=fn(s.exists()?s.data()||{}:null);if(o&&o.doc)await FB.setDoc(ref,o.doc);return o;
}
/* Abgleich: Gerät und Konto zusammenführen (pkMerge, wie Git). art: "up" nach einer Änderung, "down" wenn die Seite sichtbar wird, "first" nach dem Laden */
async function abgleich(art){
  if(!fbUser||!FB||syncBusy)return;
  syncBusy=true;const warDirty=syncDirty||dGet().length>0;syncDirty=false;
  try{
    const uid=fbUser.uid,mine=localStorage.getItem("pk:uid")===uid,B=mine?await pkBasisHol(uid):null,L=lokalDaten(),LT=pkZeiten(),lt=+localStorage.getItem("pk:syncT")||0;
    let pause=false,fremd=null;
    const o=await kontoTx(r=>{
      pause=false;fremd=null;
      if(!r){const t=Date.now(),kt={};Object.keys(L).forEach(k=>kt[k]=+LT[k]||t);return {doc:{data:L,t,kt,v:2},data:L,t,kt,lokalNeu:[]}}
      const R=r.data&&typeof r.data==="object"?r.data:{},rt=+r.t||0;
      if(!mine){fremd={R,rt,kt:r.kt&&typeof r.kt==="object"?r.kt:{}};return null}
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
  }catch(e){syncDirty=true;if(art!=="up")kontoInfo("Keine Verbindung zum Konto. Es wird später gespeichert.")}
  syncBusy=false;kontoInfo();
  if(syncDirty){clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,5000)}
}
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
function kontoInfo(msg){
  const b=$("kontoBtn"),i=$("kontoInfo");if(!b)return;
  const warte=!fbUser&&!authDa&&!!kIn();b.textContent=fbUser?"Konto ✓":warte?"Konto …":"Konto";b.classList.toggle("in",!!fbUser);
  b.setAttribute("aria-label",fbUser?"Konto: "+fbUser.email:"Anmelden oder Konto erstellen");
  if(i)i.textContent=msg||(warte?"Anmeldung wird geladen …":fbUser?("Angemeldet als "+fbUser.email+". "+(syncDirty||syncBusy?"Wird gespeichert …":"Alles ist online im Konto gespeichert.")):(fbReady?"Nicht angemeldet: alles bleibt nur auf diesem Gerät. Mit einem Konto ist es auf allen Geräten gleich und sicher gespeichert.":""));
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
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qrow"><button type="button" class="btn" data-k="switch">Konto wechseln</button><button type="button" class="btn danger" data-k="out">Abmelden</button></div>
${others.length?`<p class="qhint">Wechseln zu: ${others.map(m=>`<button type="button" class="linkbtn" data-k="switch" data-mail="${esc(m)}">${esc(m)}</button>`).join(" · ")}</p>`:""}
<p class="qhint">Beim Wechseln oder Abmelden wird zuerst alles im Konto gespeichert, dann wird dieses Gerät geleert. Deine Daten bleiben sicher im Konto.</p>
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
<p class="qhint"><button type="button" class="linkbtn" data-k="reset">Passwort vergessen?</button></p></form><p class="qhint"><button type="button" class="linkbtn" data-k="staende" aria-expanded="false" aria-controls="kStaende">Ältere Stände ansehen und wiederherstellen …</button></p><div id="kStaende" hidden></div>`;
  d.hidden=false;qzInert(true);
  const mi=$("kMail");if(mi&&pre){mi.value=pre;const pw=$("kPw");if(pw){pw.focus();$("konto").scrollTop=0;return}}
  const f=c.querySelector("input,button");if(f)f.focus();$("konto").scrollTop=0;
}
/* Lerndokus sind privat: nach der Anmeldung den Zugang holen (Cookie), danach die Liste neu laden */
function pwZugangHolen(u){if(!u||!u.getIdToken)return;u.getIdToken().then(t=>fetch("/api/pw-zugang",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:t})})).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.ok&&typeof PWLp!=="undefined"){PWL=null;PWLp=null}}).catch(()=>{})}
function pwZugangWeg(){fetch("/api/pw-zugang",{method:"DELETE"}).catch(()=>{});if(typeof PWLp!=="undefined"){PWL=null;PWLp=null}}
function kontoClose(){$("konto").hidden=true;qzInert(false);try{$("kontoBtn").focus()}catch(e){}}
async function kontoClick(e){
  const b=e.target.closest("[data-k]");if(!b)return;
  const a=b.dataset.k,m=$("kMsg"),say=t=>{if(m)m.textContent=t};
  if(a==="close")return kontoClose();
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
    if(a==="in"){say("Wird angemeldet …");await FB.signInWithEmailAndPassword(FB.auth,mail.trim(),pw);kRemember(mail);kontoClose();toast("Angemeldet.")}
    else if(a==="new"){say("Konto wird erstellt …");await FB.createUserWithEmailAndPassword(FB.auth,mail.trim(),pw);kRemember(mail);kontoClose();toast("Konto erstellt. Alles wird jetzt online gespeichert.")}
    else if(a==="switch"){
      say("Wird gespeichert und gewechselt …");
      if(syncDirty){clearTimeout(syncTimer);await syncUp()}
      if(syncDirty){say("Das Speichern im Konto hat nicht geklappt. Bist du online? Versuch es gleich nochmals.");return}
      kRemember(fbUser&&fbUser.email);
      kAbmelden=true;await FB.signOut(FB.auth);pwZugangWeg();
      syncKeys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");localStorage.removeItem("pk:zeiten");dClear();localStorage.removeItem("pk:undo");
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
      const uid=u.uid,fs=await FB.getDocs(FB.collection(FB.db,"nutzer",uid,"fotos"));
      for(const d of fs.docs)await FB.deleteDoc(d.ref);
      /* hochgeladene Lerndokus (Pflanzenwerk): zuerst die Teile, dann das Dokument */
      const pd=await FB.getDocs(FB.collection(FB.db,"nutzer",uid,"pwdocs"));
      for(const d of pd.docs){let n=0;try{n=+((d.data&&d.data())||{}).n||0}catch(e){}const did=d.id||String(d.ref).split("/").pop();
        for(let i=0;i<Math.min(n,40);i++)await FB.deleteDoc(FB.doc(FB.db,"nutzer",uid,"pwdocs",did,"teile",String(i)));
        await FB.deleteDoc(d.ref)}
      try{indexedDB.deleteDatabase("pw")}catch(e){}
      for(const x of await kontoVersionen())await FB.deleteDoc(vDok(x.t)).catch(()=>{});
      await FB.deleteDoc(vIndex()).catch(()=>{});
      try{indexedDB.deleteDatabase("pksync")}catch(e){}
      await FB.deleteDoc(FB.doc(FB.db,"nutzer",uid,"daten",KONTO_DOK));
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
      if(syncDirty){clearTimeout(syncTimer);await syncUp()}
      kAbmelden=true;await FB.signOut(FB.auth);pwZugangWeg();
      syncKeys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");localStorage.removeItem("pk:zeiten");dClear();
      location.reload();
    }
  }catch(err){say(authMsg(err))}
}
const STAND_GRUND={auto:"Automatisch gesichert",sync:"Vor dem Übernehmen von einem anderen Gerät",vorWieder:"Vor einem Wiederherstellen",vorKonto:"Vor dem Anmelden",import:"Vor dem Laden einer Sicherung"};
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
async function kontoStart(){
  setTimeout(()=>{if(!authDa){authDa=true;kontoInfo();if(kWarte){kWarte=false;kontoOpen()}}},12000);
  try{
    const base="https://www.gstatic.com/firebasejs/"+FB_V+"/";
    const [A,U,S]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
    const app=A.initializeApp(FB_CONFIG);
    FB={auth:U.getAuth(app),db:S.getFirestore(app),doc:S.doc,getDoc:S.getDoc,setDoc:S.setDoc,deleteDoc:S.deleteDoc,collection:S.collection,getDocs:S.getDocs,runTransaction:S.runTransaction,
      reauthenticateWithCredential:U.reauthenticateWithCredential,EmailAuthProvider:U.EmailAuthProvider,deleteUser:U.deleteUser,
      signInWithEmailAndPassword:U.signInWithEmailAndPassword,createUserWithEmailAndPassword:U.createUserWithEmailAndPassword,sendPasswordResetEmail:U.sendPasswordResetEmail,signOut:U.signOut,sendSignInLinkToEmail:U.sendSignInLinkToEmail,isSignInWithEmailLink:U.isSignInWithEmailLink};
    fbReady=true;
    let first=true;
    U.onAuthStateChanged(FB.auth,u=>{const warIn=kIn();fbUser=u||null;authDa=true;kInSet(u);
      if(!u&&warIn&&!kAbmelden)setTimeout(()=>toast("Du bist nicht mehr angemeldet. Bitte melde dich nochmals an, deine Daten sind im Konto."),600);
      if(kWarte){kWarte=false;setTimeout(kontoOpen,0)}kontoInfo();kDelPruefen(u);if(typeof fotoGate==="function")fotoGate();if(fbUser){syncDown(first);pwZugangHolen(fbUser)}first=false});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&fbUser)syncDown(false);if(document.visibilityState==="hidden"&&fbUser&&(syncDirty||dGet().length)){clearTimeout(syncTimer);syncUp()}});
  }catch(e){fbReady=false;authDa=true;kontoInfo(navigator.onLine===false?"Offline: Anmelden geht wieder, sobald du Internet hast.":"")}
}
$("kontoBtn").onclick=kontoOpen;
$("kontoCard").addEventListener("click",kontoClick);
$("konto").addEventListener("keydown",e=>{if(e.key==="Escape")kontoClose()});
kontoInfo();kontoStart();
try{if(sessionStorage.getItem("pkk:gone")){sessionStorage.removeItem("pkk:gone");setTimeout(()=>toast("Dein Konto ist gelöscht."),400)}}catch(e){}
/* nach dem Neuladen wegen eines Abgleichs dieselbe Ansicht wieder öffnen */
try{const a=sessionStorage.getItem("pkk:ansicht");if(a){sessionStorage.removeItem("pkk:ansicht");setTimeout(()=>{try{if(a==="lz:lists")lzOpenLists();else if(a==="lz:fort"){const b=$("fortBtn");if(b)b.click()}else if(a.startsWith("lz:")){const b=$("lernBtn");if(b)b.click()}else if(a.startsWith("qz:")){const b=$("quizBtn");if(b)b.click()}}catch(e){}},300)}}catch(e){}
try{if(sessionStorage.getItem("pkk:neu")){sessionStorage.removeItem("pkk:neu");setTimeout(()=>toast("Änderungen von deinem anderen Gerät übernommen."),400)}}catch(e){}
try{const w=sessionStorage.getItem("pkk:wieder");if(w){sessionStorage.removeItem("pkk:wieder");setTimeout(()=>toast("Stand vom "+standZeit(+w)+" wiederhergestellt. Der vorherige ist unter «Ältere Stände» aufgehoben."),400)}}catch(e){}
try{if(sessionStorage.getItem("pkk:open")){sessionStorage.removeItem("pkk:open");setTimeout(kontoOpen,300)}}catch(e){}
