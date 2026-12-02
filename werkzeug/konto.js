/* ---- Konto (Firebase): Anmelden mit E-Mail und Passwort, alles wird online im Konto gespeichert und auf allen Geräten gleich gehalten.
   Gespeichert wird ein Dokument nutzer/{uid}/daten/pflanzen mit allen Einträgen «pk:…» dieses Browsers.
   Ohne Internet oder ohne Anmeldung läuft die Seite wie bisher nur auf dem Gerät. ---- */
const FB_CONFIG={apiKey:"AIzaSyDgPxhL884NxdPLVLLufr8NJ_WcyyLmqYs",authDomain:"pflanzenwerk-2e630.firebaseapp.com",projectId:"pflanzenwerk-2e630",storageBucket:"pflanzenwerk-2e630.firebasestorage.app",messagingSenderId:"940006008937",appId:"1:940006008937:web:df9eab89ac8ddf6789daf8"};
const FB_V="10.12.2";
const NOSYNC=new Set(["pk:lastbackup","pk:uid","pk:syncT","pk:undo"]);
var FB=null,fbUser=null,syncTimer=0,syncBusy=false,syncDirty=false,fbReady=false;
const syncKeys=()=>Object.keys(backupData()).filter(k=>!NOSYNC.has(k));
/* jede Änderung im Speicher startet (verzögert) das Hochladen */
{const _set=store.set.bind(store),_del=store.del.bind(store);
 store.set=(k,v)=>{_set(k,v);if(fbUser&&String(k).startsWith("pk:")&&!NOSYNC.has(k))syncSoon()};
 store.del=k=>{_del(k);if(fbUser&&String(k).startsWith("pk:")&&!NOSYNC.has(k))syncSoon()};}
function syncSoon(){syncDirty=true;clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,1500);kontoInfo()}
async function syncUp(){
  if(!fbUser||!FB||syncBusy)return;
  syncBusy=true;syncDirty=false;
  const data={};syncKeys().forEach(k=>{data[k]=localStorage.getItem(k)});
  const t=Date.now();
  try{await FB.setDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"daten","pflanzen"),{data,t});localStorage.setItem("pk:syncT",String(t))}
  catch(e){syncDirty=true}
  syncBusy=false;kontoInfo();
  if(syncDirty){clearTimeout(syncTimer);syncTimer=setTimeout(syncUp,5000)}
}
/* Stand aus dem Konto holen. Ist er neuer als der auf diesem Gerät, ersetzt er ihn (Seite lädt neu). */
async function syncDown(first){
  if(!fbUser||!FB)return;
  let snap;try{snap=await FB.getDoc(FB.doc(FB.db,"nutzer",fbUser.uid,"daten","pflanzen"))}catch(e){kontoInfo("Keine Verbindung zum Konto. Es wird später gespeichert.");return}
  const mine=localStorage.getItem("pk:uid")===fbUser.uid;
  if(!snap.exists()){
    /* neues Konto: was auf diesem Gerät ist, kommt ins Konto */
    localStorage.setItem("pk:uid",fbUser.uid);await syncUp();return;
  }
  const r=snap.data()||{},rt=+r.t||0,lt=+localStorage.getItem("pk:syncT")||0;
  if(mine&&rt<=lt){if(syncDirty)syncSoon();return}
  if(lzOpen||qzOpen||!$("sheet").hidden){if(!first)return}   /* nicht mitten im Lernen neu laden */
  try{
    syncKeys().forEach(k=>localStorage.removeItem(k));
    Object.keys(r.data||{}).forEach(k=>{if(k.startsWith("pk:")&&!NOSYNC.has(k)&&typeof r.data[k]==="string")localStorage.setItem(k,r.data[k])});
    localStorage.setItem("pk:uid",fbUser.uid);localStorage.setItem("pk:syncT",String(rt));
  }catch(e){return}
  location.reload();
}
function kontoInfo(msg){
  const b=$("kontoBtn"),i=$("kontoInfo");if(!b)return;
  b.textContent=fbUser?"Konto ✓":"Konto";b.classList.toggle("in",!!fbUser);
  b.setAttribute("aria-label",fbUser?"Konto: "+fbUser.email:"Anmelden oder Konto erstellen");
  if(i)i.textContent=msg||(fbUser?("Angemeldet als "+fbUser.email+". "+(syncDirty||syncBusy?"Wird gespeichert …":"Alles ist online im Konto gespeichert.")):(fbReady?"Nicht angemeldet: alles bleibt nur auf diesem Gerät. Mit einem Konto ist es auf allen Geräten gleich und sicher gespeichert.":""));
}
const AUTH_ERR={"auth/invalid-email":"Diese E-Mail-Adresse ist ungültig.","auth/missing-password":"Bitte ein Passwort eingeben.","auth/weak-password":"Das Passwort braucht mindestens 6 Zeichen.","auth/email-already-in-use":"Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.","auth/invalid-credential":"E-Mail oder Passwort stimmt nicht.","auth/wrong-password":"E-Mail oder Passwort stimmt nicht.","auth/user-not-found":"Zu dieser E-Mail gibt es kein Konto.","auth/too-many-requests":"Zu viele Versuche. Warte kurz und versuch es nochmals.","auth/requires-recent-login":"Bitte melde dich kurz ab und wieder an, dann nochmals löschen.","auth/network-request-failed":"Keine Internetverbindung.","auth/configuration-not-found":"Die Anmeldung ist in Firebase noch nicht eingeschaltet: In der Firebase-Konsole unter Authentication → Anmeldemethode «E-Mail-Adresse/Passwort» aktivieren.","auth/operation-not-allowed":"Anmelden mit E-Mail ist in Firebase ausgeschaltet: In der Firebase-Konsole unter Authentication → Anmeldemethode «E-Mail-Adresse/Passwort» aktivieren.","auth/unauthorized-domain":"Diese Seite ist in Firebase nicht erlaubt: In der Firebase-Konsole unter Authentication → Einstellungen → Autorisierte Domains diese Adresse hinzufügen."};
const authMsg=e=>AUTH_ERR[e&&e.code]||("Das hat nicht geklappt."+(e&&e.code?" ("+e.code+")":""));
/* Konto wechseln: zuletzt benutzte E-Mails merken (nur auf diesem Gerät, ohne Passwort) */
const KMAILS="pkk:mails";
const kMails=()=>{try{const a=JSON.parse(localStorage.getItem(KMAILS)||"[]");return Array.isArray(a)?a.filter(x=>typeof x==="string").slice(0,5):[]}catch(e){return []}};
function kRemember(m){m=String(m||"").trim().toLowerCase();if(!m)return;try{localStorage.setItem(KMAILS,JSON.stringify([m].concat(kMails().filter(x=>x!==m)).slice(0,5)))}catch(e){}}
function kForget(m){try{localStorage.setItem(KMAILS,JSON.stringify(kMails().filter(x=>x!==m)))}catch(e){}}
function kontoOpen(){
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
<p class="qhint"><button type="button" class="linkbtn" data-k="del">Konto löschen …</button></p>
<div id="kDel" hidden><h3>Konto endgültig löschen</h3>
<p class="qhint">Das löscht dein Konto mit allem darin: Lernstand, Listen, Änderungen und deine Fotos. Auch dieses Gerät wird geleert. Das lässt sich nicht rückgängig machen.</p>
<div class="fld"><label for="kDelPw">Zur Sicherheit: dein Passwort</label><input type="password" id="kDelPw" autocomplete="current-password"></div>
<div class="qrow"><button type="button" class="btn danger" data-k="delgo">Endgültig löschen</button><button type="button" class="btn" data-k="delno">Abbrechen</button></div></div>`
  :`<h2 id="kontoTitle">Konto und Daten</h2>
<p class="qhint">Mit einem Konto ist alles auf Handy und Laptop gleich und geht nicht verloren, auch wenn du Browserdaten löschst.</p>
${others.length?`<p class="qhint">Zuletzt hier benutzt: ${others.map(m=>`<button type="button" class="linkbtn" data-k="pick" data-mail="${esc(m)}">${esc(m)}</button>`).join(" · ")}</p>`:""}
<form id="kForm" autocomplete="on" onsubmit="return false">
<div class="fld"><label for="kMail">E-Mail</label><input type="email" id="kMail" autocomplete="username" required></div>
<div class="fld"><label for="kPw">Passwort (mindestens 6 Zeichen)</label><input type="password" id="kPw" autocomplete="current-password" required></div>
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qrow"><button type="submit" class="btn primary" data-k="in">Anmelden</button><button type="button" class="btn" data-k="new">Neues Konto erstellen</button></div>
<p class="qhint"><button type="button" class="linkbtn" data-k="reset">Passwort vergessen?</button></p></form>`;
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
  if(a==="del"){const k=$("kDel");if(k){k.hidden=false;$("kDelPw").focus()}return}
  if(a==="delno"){const k=$("kDel");if(k)k.hidden=true;return}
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
      await FB.signOut(FB.auth);pwZugangWeg();
      syncKeys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");localStorage.removeItem("pk:undo");
      try{sessionStorage.setItem("pkk:switch",b.dataset.mail||" ");sessionStorage.setItem("pkk:open","1")}catch(e){}
      location.reload();
    }
    else if(a==="delgo"){
      const dpw=($("kDelPw")||{}).value||"";if(!dpw){say("Bitte zuerst dein Passwort eingeben.");return}
      const u=FB.auth.currentUser||fbUser,em=String(u.email||"");
      say("Wird geprüft …");
      await FB.reauthenticateWithCredential(u,FB.EmailAuthProvider.credential(em,dpw));
      say("Konto wird gelöscht …");clearTimeout(syncTimer);syncDirty=false;
      const uid=u.uid,fs=await FB.getDocs(FB.collection(FB.db,"nutzer",uid,"fotos"));
      for(const d of fs.docs)await FB.deleteDoc(d.ref);
      /* hochgeladene Lerndokus (Pflanzenwerk): zuerst die Teile, dann das Dokument */
      const pd=await FB.getDocs(FB.collection(FB.db,"nutzer",uid,"pwdocs"));
      for(const d of pd.docs){let n=0;try{n=+((d.data&&d.data())||{}).n||0}catch(e){}const did=d.id||String(d.ref).split("/").pop();
        for(let i=0;i<Math.min(n,40);i++)await FB.deleteDoc(FB.doc(FB.db,"nutzer",uid,"pwdocs",did,"teile",String(i)));
        await FB.deleteDoc(d.ref)}
      try{indexedDB.deleteDatabase("pw")}catch(e){}
      await FB.deleteDoc(FB.doc(FB.db,"nutzer",uid,"daten","pflanzen"));
      await FB.deleteUser(u);
      kForget(em.toLowerCase());
      syncKeys().forEach(k=>localStorage.removeItem(k));["pk:uid","pk:syncT","pk:undo"].forEach(k=>localStorage.removeItem(k));
      try{sessionStorage.setItem("pkk:gone","1")}catch(e){}
      location.reload();
    }
    else if(a==="reset"){if(!mail.trim()){say("Gib oben deine E-Mail ein, dann tipp nochmals auf «Passwort vergessen?».");return}await FB.sendPasswordResetEmail(FB.auth,mail.trim());say("E-Mail zum Zurücksetzen ist unterwegs. Schau auch im Spam-Ordner nach.")}
    else if(a==="out"){
      if(!armBk2(b))return;
      if(syncDirty){clearTimeout(syncTimer);await syncUp()}
      await FB.signOut(FB.auth);pwZugangWeg();
      syncKeys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem("pk:uid");localStorage.removeItem("pk:syncT");
      location.reload();
    }
  }catch(err){say(authMsg(err))}
}
function armBk2(b){if(b.dataset.arm==="1")return true;b.dataset.arm="1";b.textContent="Wirklich abmelden?";setTimeout(()=>{b.dataset.arm="";b.textContent="Abmelden"},5000);return false}
async function kontoStart(){
  try{
    const base="https://www.gstatic.com/firebasejs/"+FB_V+"/";
    const [A,U,S]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
    const app=A.initializeApp(FB_CONFIG);
    FB={auth:U.getAuth(app),db:S.getFirestore(app),doc:S.doc,getDoc:S.getDoc,setDoc:S.setDoc,deleteDoc:S.deleteDoc,collection:S.collection,getDocs:S.getDocs,
      reauthenticateWithCredential:U.reauthenticateWithCredential,EmailAuthProvider:U.EmailAuthProvider,deleteUser:U.deleteUser,
      signInWithEmailAndPassword:U.signInWithEmailAndPassword,createUserWithEmailAndPassword:U.createUserWithEmailAndPassword,sendPasswordResetEmail:U.sendPasswordResetEmail,signOut:U.signOut};
    fbReady=true;
    let first=true;
    U.onAuthStateChanged(FB.auth,u=>{fbUser=u||null;kontoInfo();if(typeof fotoGate==="function")fotoGate();if(fbUser){syncDown(first);pwZugangHolen(fbUser)}first=false});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&fbUser)syncDown(false);if(document.visibilityState==="hidden"&&fbUser&&syncDirty){clearTimeout(syncTimer);syncUp()}});
  }catch(e){fbReady=false;kontoInfo(navigator.onLine===false?"Offline: Anmelden geht wieder, sobald du Internet hast.":"")}
}
$("kontoBtn").onclick=kontoOpen;
$("kontoCard").addEventListener("click",kontoClick);
$("konto").addEventListener("keydown",e=>{if(e.key==="Escape")kontoClose()});
kontoInfo();kontoStart();
try{if(sessionStorage.getItem("pkk:gone")){sessionStorage.removeItem("pkk:gone");setTimeout(()=>toast("Dein Konto ist gelöscht."),400)}}catch(e){}
try{if(sessionStorage.getItem("pkk:open")){sessionStorage.removeItem("pkk:open");setTimeout(kontoOpen,300)}}catch(e){}
