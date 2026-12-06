/* Test: zwei Geräte (eigene Browser-Profile) mit demselben Konto ändern gleichzeitig. Nichts darf verloren gehen.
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
(async () => {
  const b = await chromium.launch();
  const A = await geraet(b, "A");
  await setze(A, "pk:testlisten", JSON.stringify([{ id: "l1", name: "Sommer", ids: ["a"] }]));
  await setze(A, "pk:teststats", JSON.stringify({ abies: { r: 1 }, acer: { r: 1 } }));
  await A.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await warte(A, 500);
  ok(DB[DOK()] && /Sommer/.test(JSON.stringify(DB[DOK()])), "Gerät A hat ins Konto gespeichert");
  const Bg = await geraet(b, "B"); await warte(Bg, 1500);
  ok(/Sommer/.test(await lies(Bg, "pk:testlisten") || ""), "Gerät B (neu angemeldet) bekommt den Stand aus dem Konto");
  // gleichzeitig ändern, ohne dazwischen abzugleichen
  await A.evaluate(() => { clearTimeout(syncTimer); window.__alt = syncUp; });
  await A.evaluate(([l, s]) => { localStorage.setItem("pk:testlisten", l); pkZeitSetzen("pk:testlisten"); localStorage.setItem("pk:teststats", s); pkZeitSetzen("pk:teststats"); localStorage.setItem("pk:nurA", "1"); pkZeitSetzen("pk:nurA") },
    [JSON.stringify([{ id: "l1", name: "Sommerflor", ids: ["a"] }, { id: "lA", name: "Liste von A", ids: [] }]), JSON.stringify({ abies: { r: 2 }, acer: { r: 1 } })]);
  await Bg.evaluate(([l, s]) => { localStorage.setItem("pk:testlisten", l); pkZeitSetzen("pk:testlisten"); localStorage.setItem("pk:teststats", s); pkZeitSetzen("pk:teststats"); localStorage.setItem("pk:nurB", "1"); pkZeitSetzen("pk:nurB") },
    [JSON.stringify([{ id: "l1", name: "Sommer", ids: ["a", "b"] }, { id: "lB", name: "Liste von B", ids: [] }]), JSON.stringify({ abies: { r: 1 }, acer: { r: 5 } })]);
  // B lädt zuerst hoch, dann A (A muss zusammenführen statt zu überschreiben)
  await Bg.evaluate(async () => { syncDirty = true; await abgleich("up") }); await warte(Bg, 1200);
  await A.evaluate(async () => { syncDirty = true; await abgleich("up") }).catch(() => {}); await warte(A, 2500);
  await sync(Bg); await warte(Bg, 1500);
  for (const [pg, n] of [[A, "A"], [Bg, "B"]]) {
    const L = JSON.parse(await lies(pg, "pk:testlisten") || "[]"), S = JSON.parse(await lies(pg, "pk:teststats") || "{}");
    ok(L.length === 3 && L.find(x => x.id === "l1").name === "Sommerflor" && JSON.stringify(L.find(x => x.id === "l1").ids) === '["a","b"]', `Gerät ${n}: Listen beider Geräte zusammengeführt ${JSON.stringify(L)}`);
    ok(S.abies && S.abies.r === 2 && S.acer.r === 5, `Gerät ${n}: Lernstand beider Geräte zusammengeführt ${JSON.stringify(S)}`);
    ok((await lies(pg, "pk:nurA")) === "1" && (await lies(pg, "pk:nurB")) === "1", `Gerät ${n}: Einträge, die nur ein Gerät hatte, sind auf beiden`);
  }
  ok(/Sommerflor/.test(JSON.stringify(DB[DOK()])) && /Liste von B/.test(JSON.stringify(DB[DOK()])), "Konto hat den zusammengeführten Stand");
  // ältere Stände: B hat vor dem Übernehmen seinen Stand aufgehoben, im Konto gibt es eine Version
  ok(Object.keys(DB).some(k => /daten\/(josua|pflanzen)-v-\d+$/.test(k)) && DB[DOK() + "-versionen"], "Konto hat einen älteren Stand gespeichert");
  await Bg.click("#kontoBtn"); await Bg.waitForSelector("#konto:not([hidden])");
  await Bg.click('[data-k="staende"]'); await warte(Bg, 800);
  const st = await Bg.$$eval('#kStaende [data-k="stand"]', a => a.map(x => x.dataset.q + ":" + x.dataset.t));
  ok(st.some(x => x.startsWith("g:")) && st.some(x => x.startsWith("k:")), `«Ältere Stände» zeigt Stände vom Gerät und aus dem Konto (${st.length})`);
  const vorher = await lies(Bg, "pk:testlisten");
  const knopf = Bg.locator('#kStaende [data-k="stand"][data-q="g"]').last();
  await knopf.click(); ok(/Wirklich/.test(await knopf.textContent()), "Wiederherstellen fragt nach");
  await Promise.all([Bg.waitForNavigation({ timeout: 15000 }).catch(() => {}), knopf.click()]); await warte(Bg, 2500);
  const nachher = await lies(Bg, "pk:testlisten");
  ok(nachher !== vorher && !/Liste von A/.test(nachher || ""), "älterer Stand wiederhergestellt (ohne die spätere Liste von A)");
  ok((await Bg.evaluate(() => pkStaendeGeraet())).some(x => x.grund === "vorWieder"), "der Stand vor dem Wiederherstellen ist aufgehoben");
  ok(!/Liste von A/.test(JSON.stringify(DB[DOK()].data["pk:testlisten"])), "das Wiederherstellen ist auch im Konto angekommen (Abgleich dreht es nicht zurück)");
  // Lerndoku-Versionen
  const v = await A.evaluate(async () => {
    await pwAblegen("testdoku", "Test", { html: "<p>Erste Fassung</p>", text: "Erste Fassung" });
    await new Promise(r => setTimeout(r, 20));
    await pwAblegen("testdoku", "Test", { html: "<p>Zweite Fassung</p>", text: "Zweite Fassung" });
    const a = await pwVerAlle("testdoku"); return { n: a.length, html: a[0] ? await pwVerHtml("testdoku", a[0].q, a[0].t) : "" };
  });
  ok(v.n >= 1 && /Erste Fassung/.test(v.html), `Lerndoku: vorherige Fassung als Version aufgehoben (${v.n})`);
  ok(Object.keys(DB).some(k => /pwdocs\/v~testdoku~\d+$/.test(k)) && DB["nutzer/u1/pwdocs/vi~testdoku"], "Lerndoku-Version auch im Konto");
  ok(!A.errs.length && !Bg.errs.length, "keine JS-Fehler " + A.errs.concat(Bg.errs).slice(0, 3).join(" | "));
  await b.close();
  console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
