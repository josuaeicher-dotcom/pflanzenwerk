/* Test Listen: Handy legt in «Meine Listen» eine Liste an, Laptop öffnet «Meine Listen». Vorlage: t_sync.js
   Test: zwei Geräte (eigene Browser-Profile) mit demselben Konto ändern gleichzeitig. Nichts darf verloren gehen.
   Das Konto (Firestore) ist nachgebaut und von beiden Geräten geteilt. Dazu: ältere Stände wiederherstellen.
   Aufruf: node werkzeug/test/t_sync.js <url> */
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:8841/index.html";
const DB = {};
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
async function geraet(b, name) {
  const ctx = await b.newContext({ serviceWorkers: "block", viewport: { width: 1100, height: 860 } });
  await ctx.exposeFunction("__get", k => (k in DB ? JSON.parse(JSON.stringify(DB[k])) : null));
  await ctx.exposeFunction("__set", (k, v) => { DB[k] = v; });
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
  const H = await geraet(b, "Handy");
  await setze(H, "pk:lists", JSON.stringify([{ id: "l0", name: "Alt", ids: [] }]));
  await H.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(H, 500);
  await H.reload(); await warte(H, 2500);
  const L = await geraet(b, "Laptop"); await warte(L, 1500);
  ok((await listen(L)).includes("Alt"), "Laptop hat den Anfangsstand");
  // Laptop lernt etwas (Konto wird neuer als das Handy)
  await setze(L, "pk:teststats", JSON.stringify({ abies: { r: 1 } }));
  await L.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(L, 800);
  // Handy: «Meine Listen» offen, neue Liste anlegen wie die Seite es macht, dann Handy weglegen
  await H.evaluate(() => { lzOpenLists(); LISTS.push({ id: "lneu", name: "Prüfung Mai", ids: ["abies-alba"] }); listsSave() });
  await warte(H, 2500);
  await sichtbar(H, "hidden"); await warte(H, 1500);
  ok(/Prüfung Mai/.test(JSON.stringify((DB[DOK()] || {}).data || {})), "Liste vom Handy ist im Konto, obwohl «Meine Listen» noch offen war");
  // Laptop: «Meine Listen» öffnen, dann Fenster wieder sichtbar
  await L.evaluate(() => lzOpenLists());
  await sichtbar(L, "hidden"); await sichtbar(L, "visible"); await warte(L, 3500);
  ok((await listen(L)).includes("Prüfung Mai"), "Laptop zeigt die neue Liste " + JSON.stringify(await listen(L)));
  ok(await L.evaluate(() => lzOpen && lzView === "lists").catch(() => false), "Laptop ist danach wieder in «Meine Listen»");
  ok((await listen(H)).includes("Prüfung Mai") && (await listen(H)).includes("Alt"), "Handy hat seine Liste noch");
  // Handy mitten im Lernen: Änderung wird trotzdem hochgeladen, das Lernen wird nicht unterbrochen
  await sichtbar(H, "visible"); await warte(H, 2500);
  await setze(L, "pk:teststats", JSON.stringify({ abies: { r: 2 } }));
  await L.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(L, 800);
  await H.evaluate(() => { window.__marke = 1; lzOpen = true; lzView = "run"; LISTS.push({ id: "lrun", name: "Beim Lernen", ids: [] }); listsSave() });
  await warte(H, 3000);
  ok(await H.evaluate(() => window.__marke === 1), "Handy beim Lernen nicht neu geladen");
  ok(/Beim Lernen/.test(JSON.stringify(DB[DOK()].data)) && /"r":2/.test(DB[DOK()].data["pk:teststats"] || ""), "Konto hat Liste vom Handy und Lernstand vom Laptop");
  await H.evaluate(() => { lzOpen = false; lzView = "setup"; $("lern").hidden = true }); await H.evaluate(async () => { clearTimeout(syncTimer); await abgleich("down") }).catch(() => {}); await warte(H, 3000);
  ok(/"r":2/.test(await lies(H, "pk:teststats") || "") && (await listen(H)).includes("Beim Lernen"), "nach dem Lernen holt das Handy den Laptop-Stand nach, ohne Verlust");
  // Löschen: Handy löscht «Alt», Laptop hat sie noch und ändert etwas anderes. «Alt» darf nicht zurückkommen.
  await H.evaluate(() => { LISTS = LISTS.filter(l => l.name !== "Alt"); listsSave() }); await warte(H, 2500);
  await L.evaluate(() => { try { lzClose() } catch (e) {} }); await setze(L, "pk:teststats", JSON.stringify({ abies: { r: 3 } }));
  await L.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(L, 3500);
  ok(!(await listen(L)).includes("Alt"), "Laptop: auf dem Handy gelöschte Liste ist weg " + JSON.stringify(await listen(L)));
  await H.evaluate(async () => { clearTimeout(syncTimer); await abgleich("down") }).catch(() => {}); await warte(H, 3500);
  ok(!(await listen(H)).includes("Alt") && (await listen(H)).includes("Prüfung Mai"), "Handy: gelöschte Liste kommt nicht zurück, die anderen bleiben " + JSON.stringify(await listen(H)));
  // Konto-Fenster zeigt, was auf dem Gerät ist, und «Jetzt abgleichen» holt den Stand des anderen Geräts
  await H.evaluate(() => { LISTS.push({ id: "lknopf", name: "Knopf", ids: [] }); listsSave() }); await warte(H, 2500);
  await L.evaluate(() => kontoOpen()); await warte(L, 300);
  ok(/Auf diesem Gerät: \d+ Liste/.test(await L.locator("#kStand").innerText()) && /abgeglichen: (?!noch nie)/.test(await L.locator("#kStand").innerText()), "Konto zeigt Listen auf dem Gerät und letzten Abgleich: " + await L.locator("#kStand").innerText());
  await L.click('[data-k="jetzt"]'); await warte(L, 3500);
  ok((await listen(L)).includes("Knopf"), "«Jetzt abgleichen» holt die neue Liste vom Handy " + JSON.stringify(await listen(L)));
  ok(!H.errs.length && !L.errs.length, "keine JS-Fehler " + H.errs.concat(L.errs).slice(0, 3).join(" | "));
  await b.close();
  console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
