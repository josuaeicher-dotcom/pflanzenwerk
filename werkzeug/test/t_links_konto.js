/* Alle Lerndokus mit OneDrive verbunden (Frage von Josua am 29.12.2026: «muss ich die Links immer neu eingeben?»):
   Die Links bleiben nach dem Neuladen, sind auf dem zweiten Gerät da, ein altes Gerät ohne Links löscht sie nicht,
   nach Abmelden und Anmelden sind alle wieder da, und «Trennen» gilt auf allen Geräten.
   Konto (/api/konto) und Anmeldung sind nachgebaut, Vorlage: t_abmelden.js. Aufruf: node werkzeug/test/t_links_konto.js <url> */
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:8841/index.html";
const DB = {}, AN = {};
const konto = require("./konto_mock.js")(DB);
const AUTH = `const call=(n,...a)=>window["__"+n](...a);
let cb=null;const u={uid:"u1",email:"a@test.ch",getIdToken:async()=>"tok-u1"};
export function getAuth(){return {currentUser:null}}
export function onAuthStateChanged(a,f){cb=f;call("ist").then(i=>setTimeout(()=>f(i?u:null),0))}
export async function signOut(){await call("setze",false);cb&&cb(null)}
export async function signInWithEmailAndPassword(){await call("setze",true);setTimeout(()=>cb&&cb(u),0);return {user:u}}
export async function createUserWithEmailAndPassword(){return {user:u}}
export const EmailAuthProvider={credential:()=>({}),credentialWithLink:()=>({})};export async function reauthenticateWithCredential(){}export async function deleteUser(){}
export async function sendPasswordResetEmail(){}export function isSignInWithEmailLink(){return false}export async function sendSignInLinkToEmail(){}export async function updatePassword(){}`;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok " : "FAIL ") + m); if (!c) fails++; };
const DOKUS = ["saeen-und-keimarten", "vegetative-vermehrung", "blatt-und-blattteilstecklinge", "topfen", "rabatten-bepflanzen", "gefaesse-bepflanzen", "pflanzenschutz-mit-nuetzlingen", "pflanzenschutzmittel-spritzen", "giessen-und-duengen", "pinzieren", "ruecken", "pflanzen-ueberwintern", "kulturablauf-pelargonien", "e1eigene"];
const LINK = d => `https://1drv.ms/w/c/ABCDEF0123456789/IQ${d.replace(/[^a-z0-9]/g, "")}_Tok-en?e=Ab${d.length}`;
async function geraet(b, name) {
  AN[name] = true;
  const ctx = await b.newContext({ serviceWorkers: "block", viewport: { width: 1100, height: 860 } });
  await ctx.exposeFunction("__ist", () => AN[name]); await ctx.exposeFunction("__setze", v => { AN[name] = v; });
  await ctx.addInitScript("try{localStorage.setItem('pk:rundgang','fertig2')}catch(e){}");
  await ctx.route("**/*", async r => {
    if (await konto(r)) return;
    const u = r.request().url();
    if (u.includes("gstatic.com/firebasejs/")) return r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: u.endsWith("firebase-auth.js") ? AUTH : "export function initializeApp(c){return {c}}" });
    if (u.includes("/api/")) return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" });
  });
  const pg = await ctx.newPage(); pg.errs = []; pg.on("pageerror", e => pg.errs.push(name + ": " + String(e).slice(0, 160)));
  await pg.goto(URL); await pg.waitForTimeout(2500); return pg;
}
const hoch = async pg => { await pg.evaluate(async () => { clearTimeout(syncTimer); await syncUp() }); await pg.waitForTimeout(700); };
const runter = async pg => { await pg.evaluate(async () => { clearTimeout(syncTimer); await abgleich("down") }).catch(() => {}); await pg.waitForTimeout(1200); };
const links = pg => pg.evaluate(() => { const d = pwLoad().d, o = {}; for (const k in d) if (d[k] && d[k].od) o[k] = d[k].od; return o });
const alle = o => DOKUS.every(d => o[d] === LINK(d)), wieviel = o => DOKUS.filter(d => o[d] === LINK(d)).length + " von " + DOKUS.length;
async function konto1(pg) { await pg.evaluate(() => { if (document.getElementById("konto").hidden) document.getElementById("kontoBtn").click() }); await pg.waitForTimeout(400); }
(async () => {
  const b = await chromium.launch();
  const ALT = await geraet(b, "altes Handy"); await hoch(ALT);   /* war schon vorher offen, kennt die Links nicht */
  const L = await geraet(b, "Laptop"); await runter(L);
  /* am Laptop eine nach der anderen verbinden, so wie der Knopf «Verbinden» es speichert */
  await L.evaluate(async P => { for (const [id, od] of P) { const x = pwLoad(); x.d[id] = { ...(x.d[id] || {}), ...(id === "e1eigene" ? { name: "Eigene", herkunft: "Lerndoku", own: 1 } : {}), od, t: 0 }; pwSave(x); await new Promise(r => setTimeout(r, 30)) } }, DOKUS.map(d => [d, LINK(d)]));
  await L.waitForTimeout(6000);   /* nichts tun: die Seite muss es von selber ins Konto speichern */
  ok(DOKUS.every(d => JSON.stringify(DB).includes(LINK(d))), "von selber gespeichert: alle Links sind nach ein paar Sekunden im Konto");
  await L.reload(); await L.waitForTimeout(2500); let o = await links(L); ok(alle(o), "Tab neu geladen: " + wieviel(o));
  /* neues Gerät */
  const H = await geraet(b, "neues Handy"); await runter(H); o = await links(H); ok(alle(o), "neues Gerät angemeldet: " + wieviel(o));
  /* altes Gerät ändert etwas, bevor es die Links kennt */
  await ALT.evaluate(() => { const x = pwLoad(); x.p.topfen = ["abies-alba"]; pwSave(x) }); await hoch(ALT); await runter(ALT); o = await links(ALT); ok(alle(o), "altes Gerät bekommt die Links auch: " + wieviel(o));
  await runter(L); o = await links(L); ok(alle(o) && await L.evaluate(() => (pwLoad().p.topfen || []).includes("abies-alba")), "am Laptop sind die Links noch da, dazu die Pflanze vom alten Gerät: " + wieviel(o));
  /* abmelden, wieder anmelden */
  await konto1(L); const aus = L.locator('#kontoCard [data-k="out"]'); await aus.click(); await L.waitForTimeout(150);
  await Promise.all([L.waitForNavigation({ timeout: 8000 }).catch(() => {}), aus.click()]); await L.waitForTimeout(2500);
  ok(Object.keys(await links(L)).length === 0, "abgemeldet: keine Links mehr auf dem Gerät");
  await konto1(L); await L.fill("#kMail", "a@test.ch"); await L.fill("#kPw", "geheim123");
  await Promise.all([L.waitForNavigation({ timeout: 8000 }).catch(() => {}), L.click('#kontoCard [data-k="in"]')]); await L.waitForTimeout(3000);
  o = await links(L); ok(alle(o), "wieder angemeldet: " + wieviel(o));
  /* trennen gilt überall */
  await H.evaluate(() => { const x = pwLoad(); delete x.d.ruecken.od; pwSave(x) }); await hoch(H); await runter(L); await runter(ALT);
  const l1 = await links(L), l2 = await links(ALT); ok(!l1.ruecken && !l2.ruecken && Object.keys(l1).length === DOKUS.length - 1, "am Handy getrennt: überall getrennt, die anderen bleiben");
  const errs = [ALT, L, H].flatMap(p => p.errs); ok(!errs.length, "keine JS-Fehler " + errs.slice(0, 2).join(" | "));
  await b.close(); console.log(fails ? `${fails} FEHLER` : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
