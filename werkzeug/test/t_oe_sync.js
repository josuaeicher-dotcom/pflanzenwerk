/* Oeschberg-Liste und OneDrive-Link über zwei Geräte: Am Handy mit dem Schieber geholt, steht die Pflanze am Laptop mit ganzem Steckbrief und «lerne ich noch»;
   am Laptop herausgenommen, ist sie auch am Handy weg. Der OneDrive-Link einer Lerndoku bleibt nach dem Neuladen und auf dem zweiten Gerät.
   Das Konto (Firestore) ist nachgebaut, Vorlage: t_listen_sync.js. Aufruf: node werkzeug/test/t_oe_sync.js <url> */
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
  const b = await chromium.launch(), OD = "https://1drv.ms/w/c/abc123/EXyzTOKEN?e=Qw1";
  const H = await geraet(b, "Handy"), hoch = async pg => { await pg.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(pg, 700); };
  await hoch(H); const L = await geraet(b, "Laptop"); await sync(L);
  const zahl = pg => pg.evaluate(() => ALL.filter(p => !p.deleted).length), n0 = await zahl(H);
  ok(await zahl(L) === n0, "beide Geräte fangen gleich an: " + n0);
  // Handy: zwei Pflanzen holen
  await H.evaluate(() => oeAuf(true)); await H.waitForFunction(() => KAT && oeListe().length > 800); await warte(H, 600);
  const ids = await H.evaluate(async () => { const L = oeListe().filter(p => !p.oe.hab).slice(5, 7); for (const p of L) await oeSchalten(p.id); return L.map(p => p.id) });
  await H.evaluate(id => { const k = "pk:pw", o = pwLoad(); o.d.topfen = { ...(o.d.topfen || {}), od: id }; pwSave(o) }, OD);
  await hoch(H); await sync(L); await L.waitForFunction(n => ALL.filter(p => !p.deleted).length === n, n0 + 2, { timeout: 9000 }).catch(() => {});
  let r = await L.evaluate(ids => ids.map(id => { const p = ALL.find(x => x.id === id); return p && !p.deleted ? [p.la, !!p.de, p.erk.length > 20, !!p.hoehe, NOCH.has(id)] : null }), ids);
  ok(r.every(x => x && x[1] && x[2] && x[3] && x[4]), "am Handy geholt: am Laptop mit ganzem Steckbrief und «lerne ich noch» " + JSON.stringify(r));
  ok(await L.evaluate(() => document.querySelectorAll("#list .pill.lern").length) === 2, "die Karten am Laptop sind angeschrieben");
  const kb = JSON.stringify(DB[DOK()]).length, ov = JSON.parse(DB[DOK()].data["pk:ov"]); ok(ids.every(i => JSON.stringify(ov[i]) === JSON.stringify({ kat: i })), "im Konto stehen nur Verweise (" + Math.round(kb / 1024) + " kB zusammen)");
  ok((JSON.parse(await lies(L, "pk:pw") || "{}").d || {}).topfen?.od === OD, "OneDrive-Link ist auch am Laptop");
  // Laptop: lernt die erste (dreimal richtig), nimmt die zweite wieder heraus, ändert etwas bei den Lerndokus
  await L.evaluate(async ids => { for (let i = 0; i < 3; i++) statPut(ids[0], true, false); oeAuf(true, 1); await katLaden(); await oeSchalten(ids[1]); const o = pwLoad(); o.p.saeen = ["abies-alba"]; pwSave(o) }, ids);
  await hoch(L); await sync(H); await warte(H, 800);
  r = await H.evaluate(ids => ids.map(id => { const p = ALL.find(x => x.id === id); return [!!(p && !p.deleted), lernNoch(statAll()).has(id)] }), ids);
  ok(JSON.stringify(r) === "[[true,false],[false,false]]", "am Laptop gelernt und herausgenommen: am Handy genauso " + JSON.stringify(r));
  const pw = JSON.parse(await lies(H, "pk:pw") || "{}"); ok(pw.d?.topfen?.od === OD && pw.p?.saeen?.[0] === "abies-alba", "OneDrive-Link und die Änderung vom Laptop sind beide da");
  // neu laden: alles noch da
  await H.reload(); await warte(H, 2600); ok((JSON.parse(await lies(H, "pk:pw") || "{}").d || {}).topfen?.od === OD && await zahl(H) === n0 + 1, "Handy neu geladen: Link und Pflanzen sind noch da");
  // drittes, neues Gerät: nur anmelden
  const T = await geraet(b, "Tablet"); await sync(T); await warte(T, 900); r = await T.evaluate(id => { const p = ALL.find(x => x.id === id); return [ALL.filter(p => !p.deleted).length, p && p.la, p && p.erk.length > 20] }, ids[0]);
  ok(r[0] === n0 + 1 && r[2] && (JSON.parse(await lies(T, "pk:pw") || "{}").d || {}).topfen?.od === OD, "neues Gerät: alles kommt an " + JSON.stringify(r));
  const errs = [...H.errs, ...L.errs, ...T.errs]; ok(!errs.length, "keine JS-Fehler " + errs.slice(0, 3));
  await b.close(); console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
