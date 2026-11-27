/* ---- Konto (Firebase): Anmelden mit E-Mail und Passwort, alles wird online im Konto gespeichert und auf allen Geräten gleich gehalten.
   Gespeichert wird ein Dokument nutzer/{uid}/daten/pflanzen mit allen Einträgen «pk:…» dieses Browsers.
   Ohne Internet oder ohne Anmeldung läuft die Seite wie bisher nur auf dem Gerät. ---- */
const FB_CONFIG={apiKey:"AIzaSyDgPxhL884NxdPLVLLufr8NJ_WcyyLmqYs",authDomain:"pflanzenwerk-2e630.firebaseapp.com",projectId:"pflanzenwerk-2e630",storageBucket:"pflanzenwerk-2e630.firebasestorage.app",messagingSenderId:"940006008937",appId:"1:940006008937:web:df9eab89ac8ddf6789daf8"};
const FB_V="10.12.2";
const NOSYNC=new Set(["pk:lastbackup","pk:uid","pk:syncT"]);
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
  b.textContent=fbUser?"Konto ✓":"Anmelden";b.classList.toggle("in",!!fbUser);
  b.setAttribute("aria-label",fbUser?"Konto: "+fbUser.email:"Anmelden oder Konto erstellen");
  if(i)i.textContent=msg||(fbUser?("Angemeldet als "+fbUser.email+". "+(syncDirty||syncBusy?"Wird gespeichert …":"Alles ist online im Konto gespeichert.")):(fbReady?"Nicht angemeldet: alles bleibt nur auf diesem Gerät. Mit einem Konto ist es auf allen Geräten gleich und sicher gespeichert.":""));
}
const AUTH_ERR={"auth/invalid-email":"Diese E-Mail-Adresse ist ungültig.","auth/missing-password":"Bitte ein Passwort eingeben.","auth/weak-password":"Das Passwort braucht mindestens 6 Zeichen.","auth/email-already-in-use":"Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.","auth/invalid-credential":"E-Mail oder Passwort stimmt nicht.","auth/wrong-password":"E-Mail oder Passwort stimmt nicht.","auth/user-not-found":"Zu dieser E-Mail gibt es kein Konto.","auth/too-many-requests":"Zu viele Versuche. Warte kurz und versuch es nochmals.","auth/network-request-failed":"Keine Internetverbindung."};
const authMsg=e=>AUTH_ERR[e&&e.code]||("Das hat nicht geklappt."+(e&&e.code?" ("+e.code+")":""));
function kontoOpen(){
  const d=$("konto"),c=$("kontoCard");
  c.innerHTML=fbUser?`<h2 id="kontoTitle">Dein Konto</h2>
<p>Angemeldet als <b>${esc(fbUser.email)}</b>.</p>
<p class="qhint">Deine Änderungen, Listen, dein Lernstand und Lernplan werden automatisch online gespeichert. Auf jedem Gerät, auf dem du dich anmeldest, ist alles gleich.</p>
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qnav"><button type="button" class="btn" data-k="close">Schliessen</button><button type="button" class="btn danger" data-k="out">Abmelden</button></div>
<p class="qhint">Beim Abmelden wird dieses Gerät geleert. Deine Daten bleiben sicher im Konto.</p>`
  :`<h2 id="kontoTitle">Anmelden</h2>
<p class="qhint">Mit einem Konto ist alles auf Handy und Laptop gleich und geht nicht verloren, auch wenn du Browserdaten löschst.</p>
<form id="kForm" autocomplete="on" onsubmit="return false">
<div class="fld"><label for="kMail">E-Mail</label><input type="email" id="kMail" autocomplete="username" required></div>
<div class="fld"><label for="kPw">Passwort (mindestens 6 Zeichen)</label><input type="password" id="kPw" autocomplete="current-password" required></div>
<p class="qmsg" id="kMsg" role="alert"></p>
<div class="qnav"><button type="submit" class="btn primary" data-k="in">Anmelden</button><button type="button" class="btn" data-k="new">Neues Konto erstellen</button><button type="button" class="btn" data-k="close">Abbrechen</button></div>
<p class="qhint"><button type="button" class="linkbtn" data-k="reset">Passwort vergessen?</button></p></form>`;
  d.hidden=false;qzInert(true);
  const f=c.querySelector("input,button");if(f)f.focus();
}
function kontoClose(){$("konto").hidden=true;qzInert(false);try{$("kontoBtn").focus()}catch(e){}}
async function kontoClick(e){
  const b=e.target.closest("[data-k]");if(!b)return;
  const a=b.dataset.k,m=$("kMsg"),say=t=>{if(m)m.textContent=t};
  if(a==="close")return kontoClose();
  if(!FB){say("Die Anmeldung ist gerade nicht erreichbar. Bist du online?");return}
  const mail=($("kMail")||{}).value||"",pw=($("kPw")||{}).value||"";
  try{
    if(a==="in"){say("Wird angemeldet …");await FB.signInWithEmailAndPassword(FB.auth,mail.trim(),pw);kontoClose();toast("Angemeldet.")}
    else if(a==="new"){say("Konto wird erstellt …");await FB.createUserWithEmailAndPassword(FB.auth,mail.trim(),pw);kontoClose();toast("Konto erstellt. Alles wird jetzt online gespeichert.")}
    else if(a==="reset"){if(!mail.trim()){say("Gib oben deine E-Mail ein, dann tipp nochmals auf «Passwort vergessen?».");return}await FB.sendPasswordResetEmail(FB.auth,mail.trim());say("E-Mail zum Zurücksetzen ist unterwegs. Schau auch im Spam-Ordner nach.")}
    else if(a==="out"){
      if(!armBk2(b))return;
      if(syncDirty){clearTimeout(syncTimer);await syncUp()}
      await FB.signOut(FB.auth);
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
    FB={auth:U.getAuth(app),db:S.getFirestore(app),doc:S.doc,getDoc:S.getDoc,setDoc:S.setDoc,deleteDoc:S.deleteDoc,
      signInWithEmailAndPassword:U.signInWithEmailAndPassword,createUserWithEmailAndPassword:U.createUserWithEmailAndPassword,sendPasswordResetEmail:U.sendPasswordResetEmail,signOut:U.signOut};
    fbReady=true;
    let first=true;
    U.onAuthStateChanged(FB.auth,u=>{fbUser=u||null;kontoInfo();if(typeof fotoGate==="function")fotoGate();if(fbUser){syncDown(first)}first=false});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&fbUser)syncDown(false);if(document.visibilityState==="hidden"&&fbUser&&syncDirty){clearTimeout(syncTimer);syncUp()}});
  }catch(e){fbReady=false;kontoInfo(navigator.onLine===false?"Offline: Anmelden geht wieder, sobald du Internet hast.":"")}
}
$("kontoBtn").onclick=kontoOpen;
$("kontoCard").addEventListener("click",kontoClick);
$("konto").addEventListener("keydown",e=>{if(e.key==="Escape")kontoClose()});
kontoInfo();kontoStart();
