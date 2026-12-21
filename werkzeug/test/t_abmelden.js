/* Test: Abmelden und wieder Anmelden. Das Aussehen (Hintergrund) und die Listen müssen danach wieder da sein,
   die Anzeige muss zum Anmelde-Stand passen, und wenn das Konto nicht erreichbar ist, darf beim Abmelden nichts verloren gehen.
   Konto (Firestore) und Anmeldung (Firebase Auth) sind nachgebaut; die Anmeldung bleibt über das Neuladen erhalten.
   Aufruf: node werkzeug/test/t_abmelden.js <url> */
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:8841/index.html";
const DB = {};
let ANGEMELDET = true, SPERRE = "";   /* SPERRE: "" | "schreiben" | "alles" (Firestore lehnt ab wie bei abgelaufenen Regeln) */
const FS = `const call=(n,...a)=>window["__"+n](...a);
const sperre=async w=>{const s=await call("sperre");if(s==="einmal"){await call("setzeSperre","");const e=new Error("Request had invalid authentication credentials.");e.code="unauthenticated";throw e}if(s==="alles"||(s==="schreiben"&&w)){const e=new Error("Missing or insufficient permissions.");e.code="permission-denied";throw e}};
export function getFirestore(){return {}}export function doc(db,...p){return p.join("/")}export function collection(db,...p){return p.join("/")}
export async function getDoc(k){await sperre(false);const v=await call("get",k);return {exists:()=>v!==null,data:()=>v,id:k.split("/").pop(),ref:k}}
export async function setDoc(k,v){await sperre(true);await call("set",k,JSON.parse(JSON.stringify(v)))}
export async function deleteDoc(k){await sperre(true);await call("del",k)}
export async function getDocs(c){await sperre(false);const a=await call("list",c);return {docs:a.map(([k,v])=>({id:k.split("/").pop(),ref:k,data:()=>v}))}}
export async function runTransaction(db,fn){const p=[];const r=await fn({get:getDoc,set:(k,v)=>p.push([k,v])});for(const [k,v] of p)await setDoc(k,v);return r}`;
const AUTH = `const call=(n,...a)=>window["__"+n](...a);
let cb=null;const u={uid:"u1",email:"a@test.ch",getIdToken:async()=>"x"};
export function getAuth(){return {currentUser:null}}
export function onAuthStateChanged(a,f){cb=f;call("ist").then(i=>setTimeout(()=>f(i?u:null),0))}
export async function signOut(){await call("setze",false);cb&&cb(null)}
export async function signInWithEmailAndPassword(){await call("setze",true);setTimeout(()=>cb&&cb(u),0);return {user:u}}
export async function createUserWithEmailAndPassword(){await call("setze",true);setTimeout(()=>cb&&cb(u),0);return {user:u}}
export const EmailAuthProvider={credential:()=>({}),credentialWithLink:()=>({})};export async function reauthenticateWithCredential(){}export async function deleteUser(){}
export async function sendPasswordResetEmail(){}export function isSignInWithEmailLink(){return false}export async function sendSignInLinkToEmail(){}export async function updatePassword(){}`;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok " : "FAIL ") + m); if (!c) fails++; };
async function geraet(b, name, vorher) {
  const ctx = await b.newContext({ serviceWorkers: "block", viewport: { width: 1100, height: 860 } });
  await ctx.exposeFunction("__get", k => (k in DB ? JSON.parse(JSON.stringify(DB[k])) : null));
  await ctx.exposeFunction("__set", (k, v) => { DB[k] = v; });
  await ctx.exposeFunction("__del", k => { delete DB[k]; });
  await ctx.exposeFunction("__list", c => Object.entries(DB).filter(([k]) => k.startsWith(c + "/") && !k.slice(c.length + 1).includes("/")));
  await ctx.exposeFunction("__sperre", () => SPERRE);
  await ctx.exposeFunction("__setzeSperre", v => { SPERRE = v; });
  await ctx.exposeFunction("__ist", () => ANGEMELDET);
  await ctx.exposeFunction("__setze", v => { ANGEMELDET = v; });
  if (vorher) await ctx.addInitScript(vorher);
  await ctx.route("**/*", r => {
    const u = r.request().url();
    if (u.includes("gstatic.com/firebasejs/")) {
      const js = u.endsWith("firebase-firestore.js") ? FS : u.endsWith("firebase-auth.js") ? AUTH : "export function initializeApp(c){return {c}}";
      return r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: js });
    }
    if (u.includes("/api/")) return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" });
  });
  const pg = await ctx.newPage(); pg.errs = [];
  pg.on("pageerror", e => pg.errs.push(name + ": " + String(e).slice(0, 160)));
  await pg.goto(URL); await pg.waitForTimeout(2500);
  return pg;
}
const DOK = () => Object.keys(DB).find(k => /^nutzer\/u1\/daten\/(josua|pflanzen)$/.test(k)) || "nutzer/u1/daten/?";
const lies = (pg, k) => pg.evaluate(k => localStorage.getItem(k), k);
const hg = pg => pg.evaluate(() => document.documentElement.dataset.hg || "");
const info = pg => pg.evaluate(() => (document.getElementById("kontoInfo") || {}).textContent || "");
const knopf = pg => pg.evaluate(() => (document.getElementById("kontoBtn") || {}).textContent || "");
const RUHE = "try{if(!sessionStorage.getItem('t:init')){sessionStorage.setItem('t:init','1');localStorage.setItem('pk:rundgang','fertig2')}}catch(e){}";
async function oeffneKonto(pg) { await pg.evaluate(() => { if (document.getElementById("konto").hidden) document.getElementById("kontoBtn").click() }); await pg.waitForTimeout(400); }
async function abmelden(pg) {
  await oeffneKonto(pg);
  const b = pg.locator('#kontoCard [data-k="out"]');
  await b.click(); await pg.waitForTimeout(150);
  await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), b.click()]);
  await pg.waitForTimeout(2500);
}
async function anmelden(pg) {
  await oeffneKonto(pg);
  await pg.fill("#kMail", "a@test.ch"); await pg.fill("#kPw", "geheim123");
  await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), pg.click('#kontoCard [data-k="in"]')]);
  await pg.waitForTimeout(3000);
}
(async () => {
  const b = await chromium.launch();
  /* 1. Normalfall: Aussehen gewählt, gespeichert, abmelden, wieder anmelden -> Hintergrund wieder da */
  const A = await geraet(b, "A", RUHE);
  ok(/✓/.test(await knopf(A)), "angemeldet: Knopf zeigt «Konto ✓»");
  await A.evaluate(() => { store.set("pk:aussehen", JSON.stringify({ fb: 1, hg: "nebelwald" })); store.set("pk:lists", JSON.stringify([{ id: "l1", name: "Bäume", ids: ["abies-alba"] }])) });
  await A.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await A.waitForTimeout(600);
  ok(/nebelwald/.test(JSON.stringify(DB[DOK()] || {})), "Aussehen ist im Konto");
  await A.reload(); await A.waitForTimeout(2500);
  ok((await hg(A)) === "nebelwald", "Hintergrund «nebelwald» ist nach dem Neuladen gesetzt");
  await abmelden(A);
  ok(!/✓/.test(await knopf(A)), "abgemeldet: Knopf ohne Haken");
  ok(!(await lies(A, "pk:lists")), "abgemeldet: Listen sind vom Gerät weg");
  ok((await hg(A)) === "nebelwald", "abgemeldet: das Aussehen bleibt (Seite sieht nicht plötzlich anders aus)");
  ok((await lies(A, "pk:rundgang")) === "fertig2" && !(await A.evaluate(() => { const d = document.querySelector("#rgT"); return !!(d && d.offsetParent) })), "abgemeldet: kein neuer Willkommens-Rundgang");
  await anmelden(A);
  ok(/✓/.test(await knopf(A)), "wieder angemeldet: Knopf zeigt «Konto ✓»");
  ok((await hg(A)) === "nebelwald", `wieder angemeldet: eigener Hintergrund ist wieder da (hg=${await hg(A)})`);
  ok(/Bäume/.test((await lies(A, "pk:lists")) || ""), "wieder angemeldet: Listen sind wieder da");
  ok(/nebelwald/.test(JSON.stringify(DB[DOK()] || {})), "Konto hat nach dem Anmelden noch den eigenen Hintergrund (nicht vom Standard überschrieben)");
  /* 2. Konto lehnt Schreiben ab (z. B. Regeln abgelaufen): Anzeige ehrlich, Abmelden verliert nichts */
  SPERRE = "schreiben";
  await A.evaluate(() => store.set("pk:lists", JSON.stringify([{ id: "l1", name: "Bäume", ids: ["abies-alba"] }, { id: "l2", name: "Neu ohne Konto", ids: [] }])));
  for (let i = 0; i < 2; i++) { await A.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await A.waitForTimeout(400); }
  await oeffneKonto(A);
  const t = await info(A);
  ok(/✓/.test(await knopf(A)) && !/^Nicht angemeldet/.test(t), `gesperrt: angemeldet bleibt angemeldet («${t.slice(0, 90)}»)`);
  ok(/Speichern ins Konto klappt gerade nicht/.test(t) && /nicht abmelden/.test(t) && !/neu anmelden/.test(t), "gesperrt: Konto-Fenster sagt, dass nicht gespeichert wird, und rät nicht zum Abmelden");
  const b2 = A.locator('#kontoCard [data-k="out"]');
  await b2.click(); await A.waitForTimeout(150); await b2.click(); await A.waitForTimeout(2500);
  ok(/Neu ohne Konto/.test((await lies(A, "pk:lists")) || ""), "gesperrt: Abmelden löscht keine Daten, die nicht im Konto sind");
  ok(/✓/.test(await knopf(A)), "gesperrt: nach dem verweigerten Abmelden noch angemeldet");
  SPERRE = "";
  /* 3. Anmelde-Schlüssel abgelaufen (einmal unauthenticated): die Seite holt still einen neuen und speichert, ohne Fehlermeldung */
  await A.reload(); await A.waitForTimeout(2500);
  await A.evaluate(() => store.set("pk:lists", JSON.stringify([{ id: "l1", name: "Bäume", ids: ["abies-alba"] }, { id: "l3", name: "Nach Schlüssel", ids: [] }])));
  SPERRE = "einmal";
  await A.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await A.waitForTimeout(800);
  ok(/Nach Schlüssel/.test(JSON.stringify(DB[DOK()] || {})), "abgelaufener Schlüssel: still erneuert und gespeichert");
  ok(await A.evaluate(() => syncFehlN === 0 && dGet().length === 0), "abgelaufener Schlüssel: kein Fehler, nichts offen");
  SPERRE = "";
  ok(A.errs.length === 0, "keine JS-Fehler " + A.errs.join(" | "));
  await b.close();
  console.log(fails ? `${fails} FEHLER` : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
