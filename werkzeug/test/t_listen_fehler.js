/* Test Listen: (1) Listen, die auf einem Gerät vor dem ersten Anmelden gemacht wurden, kommen ins Konto und auf das andere Gerät.
   (2) Klappt das Speichern ins Konto nicht, sagt die Seite es (statt still weiterzuprobieren), und sobald es wieder geht, kommt alles an.
   Das Konto (Firestore) ist nachgebaut. Aufruf: node werkzeug/test/t_listen_fehler.js <url> */
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:8841/index.html";
const DB = {}, FEHL = { an: false };
const FS = `const call=(n,...a)=>window["__"+n](...a);
export function getFirestore(){return {}}export function doc(db,...p){return p.join("/")}export function collection(db,...p){return p.join("/")}
export async function getDoc(k){const v=await call("get",k);return {exists:()=>v!==null,data:()=>v,id:k.split("/").pop(),ref:k}}
export async function setDoc(k,v){await call("set",k,JSON.parse(JSON.stringify(v)))}
export async function deleteDoc(k){await call("del",k)}
export async function getDocs(c){const a=await call("list",c);return {docs:a.map(([k,v])=>({id:k.split("/").pop(),ref:k,data:()=>v}))}}
export async function runTransaction(db,fn){const p=[];const r=await fn({get:getDoc,set:(k,v)=>p.push([k,v])});for(const [k,v] of p)await setDoc(k,v);return r}`;
const AUTH = `let cb=null;const u={uid:"u1",email:"a@test.ch",getIdToken:async()=>"x"};
export function getAuth(){return {currentUser:u}}export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(u),0)}
export async function signOut(){}export async function signInWithEmailAndPassword(){return {user:u}}export async function createUserWithEmailAndPassword(){return {user:u}}
export const EmailAuthProvider={credential:()=>({}),credentialWithLink:()=>({})};export async function reauthenticateWithCredential(){}export async function deleteUser(){}
export async function sendPasswordResetEmail(){}export function isSignInWithEmailLink(){return false}export async function sendSignInLinkToEmail(){}export async function updatePassword(){}`;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok " : "FAIL ") + m); if (!c) fails++; };
async function geraet(b, name, vorher) {
  const ctx = await b.newContext({ serviceWorkers: "block", viewport: { width: 1100, height: 860 } });
  await ctx.exposeFunction("__get", k => (k in DB ? JSON.parse(JSON.stringify(DB[k])) : null));
  await ctx.exposeFunction("__set", (k, v) => { if (FEHL.an) throw new Error("invalid-argument"); DB[k] = v; });
  await ctx.exposeFunction("__del", k => { delete DB[k]; });
  await ctx.exposeFunction("__list", c => Object.entries(DB).filter(([k]) => k.startsWith(c + "/") && !k.slice(c.length + 1).includes("/")));
  await ctx.route("**/*", r => {
    const u = r.request().url();
    if (u.includes("gstatic.com/firebasejs/")) {
      const js = u.endsWith("firebase-firestore.js") ? FS : u.endsWith("firebase-auth.js") ? AUTH : "export function initializeApp(c){return {c}}";
      return r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: js });
    }
    if (u.includes("/api/")) return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" });
  });
  if (vorher) await ctx.addInitScript(v => { if (!localStorage.getItem("test:init")) { localStorage.setItem("test:init", "1"); for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x); } }, vorher);
  const pg = await ctx.newPage(); pg.errs = [];
  pg.on("pageerror", e => pg.errs.push(name + ": " + String(e).slice(0, 160)));
  await pg.goto(URL); await pg.waitForTimeout(2500);
  return pg;
}
const DOK = () => Object.keys(DB).find(k => /^nutzer\/u1\/daten\/(josua|pflanzen)$/.test(k)) || "nutzer/u1/daten/?";
const lies = (pg, k) => pg.evaluate(k => localStorage.getItem(k), k);
const setze = (pg, k, v) => pg.evaluate(([k, v]) => store.set(k, v), [k, v]);
const warte = (pg, ms) => pg.waitForTimeout(ms);
const sync = async pg => { await pg.evaluate(async () => { clearTimeout(syncTimer); await abgleich("down") }).catch(() => {}); await pg.waitForTimeout(1500); };
const sichtbar = (pg, v) => pg.evaluate(v => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); Object.defineProperty(document, "hidden", { configurable: true, get: () => v === "hidden" }); document.dispatchEvent(new Event("visibilitychange")) }, v);
const listen = async pg => JSON.parse(await lies(pg, "pk:lists") || "[]").map(l => l.name);
(async () => {
  const b = await chromium.launch();
  const L = await geraet(b, "Laptop");
  await setze(L, "pk:lists", JSON.stringify([{ id: "lap1", name: "Laptop-Liste", ids: [] }]));
  await L.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(L, 800);
  // (1) Handy hatte schon Listen, bevor es angemeldet war
  const H = await geraet(b, "Handy", { "pk:lists": JSON.stringify([{ id: "hand1", name: "Handy-Liste", ids: ["abies-alba"] }]) });
  await warte(H, 3500);
  ok((await listen(H)).includes("Handy-Liste") && (await listen(H)).includes("Laptop-Liste"), "Handy: eigene Liste bleibt beim ersten Anmelden, Konto-Liste kommt dazu " + JSON.stringify(await listen(H)));
  await sync(L);
  ok((await listen(L)).includes("Handy-Liste"), "Laptop bekommt die Liste vom Handy " + JSON.stringify(await listen(L)));
  // (2) Speichern ins Konto klappt nicht
  FEHL.an = true;
  await H.evaluate(() => { LISTS.push({ id: "hand2", name: "Neu am Handy", ids: [] }); listsSave() });
  await warte(H, 14000);
  const info = await H.evaluate(() => { kontoOpen(); return (document.getElementById("kontoInfo") || {}).textContent + " | " + ((document.getElementById("kStand") || {}).textContent || "") });
  ok(/Speichern ins Konto klappt gerade nicht/.test(info), "Handy sagt, dass das Speichern nicht klappt: " + info.slice(0, 200));
  // (3) Seite neu laden, während das Speichern noch klemmt: nichts darf auf den alten Stand im Konto zurückfallen (Liste, OneDrive-Link einer Lerndoku)
  const OD = "https://1drv.ms/w/c/abc123/EXyzTOKEN?e=Qw1", od = async pg => ((JSON.parse(await lies(pg, "pk:pw") || "{}").d || {}).topfen || {}).od || "";
  await H.evaluate(u => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const o = pwLoad(); o.d.topfen = { ...(o.d.topfen || {}), od: u }; pwSave(o) }, OD);
  await H.reload(); await warte(H, 4500);
  ok((await listen(H)).includes("Neu am Handy") && await od(H) === OD, "neu geladen, obwohl das Speichern klemmt: Liste und OneDrive-Link sind noch da " + JSON.stringify([await listen(H), await od(H)]));
  FEHL.an = false;
  await H.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(H, 1000);
  await sync(L);
  ok((await listen(L)).includes("Neu am Handy"), "sobald es wieder geht, kommt die Liste auf den Laptop");
  ok(await od(L) === OD, "auch der OneDrive-Link kommt nach");
  const info2 = await H.evaluate(() => { kontoOpen(); return document.getElementById("kontoInfo").textContent });
  ok(!/nicht ins Konto gespeichert/.test(info2), "Fehlerhinweis verschwindet wieder: " + info2.slice(0, 120));
  ok(!H.errs.length && !L.errs.length, "keine JS-Fehler " + H.errs.concat(L.errs).join(" | "));
  console.log(fails ? fails + " FEHLER" : "ALLE OK"); await b.close(); process.exit(fails ? 1 : 0);
})();
