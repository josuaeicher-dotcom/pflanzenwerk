/* Test Anmeldung bleibt / geht verloren. Vorlage: t_konto.js
   Test: Konto wechseln mit zwei Konten (nachgebautes Firebase, bleibt über Neuladen erhalten).
   Prüft: Daten von Konto A landen nur bei A, nach dem Wechsel ist das Gerät leer, B sieht nichts von A, zurück zu A bringt A's Daten wieder.
   Aufruf: node werkzeug/test/t_konto.js <url> */
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:8841/index.html";
const MOCK = {
  "firebase-app.js": "export function initializeApp(c){return {c}}",
  "firebase-auth.js": `const S=sessionStorage,acc=()=>JSON.parse(S.getItem("__acc")||"{}");let cb=null;const cur=()=>JSON.parse(S.getItem("__u")||"null");
export function getAuth(){return {get currentUser(){return cur()}}};export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(cur()),0)}
const setU=u=>{S.setItem("__u",JSON.stringify(u));cb&&cb(u)};
export async function createUserWithEmailAndPassword(a,m,p){const A=acc();if(A[m])throw {code:"auth/email-already-in-use"};A[m]=p;S.setItem("__acc",JSON.stringify(A));const u={uid:"uid_"+m,email:m};setU(u);return {user:u}}
export async function signInWithEmailAndPassword(a,m,p){if(acc()[m]!==p)throw {code:"auth/invalid-credential"};const u={uid:"uid_"+m,email:m};setU(u);return {user:u}}
export const EmailAuthProvider={credential:(m,p)=>({m,p}),credentialWithLink:(m,l)=>({m,l})};
export async function reauthenticateWithCredential(u,c){if(!u||u.email!==c.m)throw {code:"auth/wrong-password"};if(c.l!==undefined){if(!c.l.includes("oobCode="+encodeURIComponent(c.m))||S.getItem("__used")===c.l)throw {code:"auth/invalid-action-code"};S.setItem("__used",c.l);return}if(acc()[c.m]!==c.p)throw {code:"auth/wrong-password"}}
export async function sendSignInLinkToEmail(a,m,s){S.setItem("__link",s.url+"&oobCode="+encodeURIComponent(m))}
export function isSignInWithEmailLink(a,h){return /oobCode=/.test(h)}
export async function deleteUser(u){const A=acc();delete A[u.email];S.setItem("__acc",JSON.stringify(A));setU(null)}
export async function sendPasswordResetEmail(){}export async function signOut(){setU(null)}`,
  "firebase-firestore.js": `const S=sessionStorage,D=()=>JSON.parse(S.getItem("__db")||"{}");export function getFirestore(){return {}}export function doc(db,...p){return p.join("/")}
export async function getDoc(k){const d=D();return {exists:()=>k in d,data:()=>d[k]}}export async function setDoc(k,v){const d=D();d[k]=JSON.parse(JSON.stringify(v));S.setItem("__db",JSON.stringify(d))}export function collection(db,...p){return p.join("/")}export async function getDocs(c){return {docs:Object.keys(D()).filter(k=>k.startsWith(c+"/")).map(k=>({ref:k}))}}export async function deleteDoc(k){const d=D();delete d[k];S.setItem("__db",JSON.stringify(d))}`
};
let fails = 0; const ok = (c, m) => { console.log((c ? "ok " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 860 } });
  await ctx.route("**/*", r => { const u = r.request().url(); for (const [n, js] of Object.entries(MOCK)) if (u.includes("gstatic.com/firebasejs/") && u.endsWith(n)) return r.fulfill({ status: 200, contentType: "text/javascript", body: js });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" }); });
  const pg = await ctx.newPage(), errs = []; pg.on("pageerror", e => errs.push(String(e).slice(0, 200))); pg.on("dialog", d => d.accept());
  const konto = async () => { if (!(await pg.isVisible("#konto"))) await pg.click("#kontoBtn"); await pg.waitForSelector("#konto:not([hidden])"); };
  const K = "pk:testkonto", db = async () => JSON.stringify(JSON.parse(await pg.evaluate(() => sessionStorage.getItem("__db") || "{}")));
  await pg.goto(URL); await pg.waitForTimeout(1500);
  await pg.evaluate(() => localStorage.setItem("pk:rundgang", "fertig"));
  await konto(); await pg.fill("#kMail", "j@test.ch"); await pg.fill("#kPw", "geheim12"); await pg.click('[data-k="new"]'); await pg.waitForTimeout(1500);
  await pg.evaluate(async k => { store.set(k, JSON.stringify({ v: 1 })); await syncUp(); }, K); await pg.waitForTimeout(800);
  ok(/"v\\":1|\\"v\\":1|v.:1/.test(await db()), "Stand 1 im Konto");
  // Anmeldung geht verloren (Browser hat den Anmelde-Speicher geleert), die Daten auf dem Gerät sind noch da
  await pg.evaluate(() => sessionStorage.removeItem("__u")); await pg.reload(); await pg.waitForTimeout(2000);
  ok(!/✓/.test(await pg.textContent("#kontoBtn")), "nach Verlust der Anmeldung: nicht angemeldet");
  ok(await pg.evaluate(() => { const b = document.getElementById("anmeldBand"); return !!b && b.offsetParent !== null; }), "deutlicher Hinweis oben: nicht angemeldet, mit Anmelden-Knopf");
  // Änderung ohne Anmeldung
  await pg.evaluate(k => store.set(k, JSON.stringify({ v: 2 })), K); await pg.waitForTimeout(500);
  // später anmelden: Änderung darf nicht verloren gehen
  await pg.evaluate(() => { const b = document.querySelector("#anmeldBand button"); if (b) b.click(); else document.getElementById("kontoBtn").click(); }); await pg.waitForTimeout(500);
  ok(await pg.isVisible("#kMail"), "Anmelden-Knopf öffnet die Anmeldung");
  ok((await pg.inputValue("#kMail")) === "j@test.ch", "E-Mail ist schon ausgefüllt");
  if (!(await pg.inputValue("#kMail"))) await pg.fill("#kMail", "j@test.ch");
  await pg.fill("#kPw", "geheim12"); await pg.click('[data-k="in"]'); await pg.waitForTimeout(3000);
  ok(/✓/.test(await pg.textContent("#kontoBtn")), "wieder angemeldet");
  ok(await pg.evaluate(k => JSON.parse(localStorage.getItem(k) || "{}").v === 2, K), "Änderung von ohne Anmeldung ist noch auf dem Gerät");
  const imKonto = await pg.evaluate(k => { const d = JSON.parse(sessionStorage.getItem("__db") || "{}"); const e = Object.entries(d).find(([p]) => /daten\/[a-z]+$/.test(p)); return e ? JSON.parse(e[1].data[k] || "{}").v : null; }, K);
  ok(imKonto === 2, "Änderung von ohne Anmeldung ist im Konto (Konto hat v=" + imKonto + ")");
  ok(!(await pg.evaluate(() => { const b = document.getElementById("anmeldBand"); return !!b && b.offsetParent !== null; })), "Hinweis ist weg, sobald angemeldet");
  // «Später» blendet den Hinweis aus
  await pg.evaluate(() => sessionStorage.removeItem("__u")); await pg.reload(); await pg.waitForTimeout(2000);
  await pg.click('#anmeldBand [data-ab="zu"]'); await pg.waitForTimeout(200);
  ok(!(await pg.isVisible("#anmeldBand")), "«Später» blendet den Hinweis aus");
  // neues Gerät ohne Konto (z. B. ein Kollege): kein Hinweis
  const p2 = await ctx.newPage(); await p2.goto(URL.replace("127.0.0.1", "localhost")); await p2.waitForTimeout(2000);
  ok(!(await p2.evaluate(() => { const b = document.getElementById("anmeldBand"); return !!b && !b.hidden; })), "fremdes Gerät ohne Konto: kein Hinweis");
  await p2.close();
  // Automatisch wieder anmelden mit dem Passwort aus dem Browser (Chrome)
  const c2 = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 860 } });
  await c2.route("**/*", r => { const u = r.request().url(); for (const [n, js] of Object.entries(MOCK)) if (u.includes("gstatic.com/firebasejs/") && u.endsWith(n)) return r.fulfill({ status: 200, contentType: "text/javascript", body: js });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" }); });
  await c2.addInitScript(() => { window.PasswordCredential = class { constructor(o) { Object.assign(this, o); } };
    Object.defineProperty(navigator, "credentials", { configurable: true, value: {
      store: async c => { localStorage.setItem("__pwm", JSON.stringify({ id: c.id, password: c.password })); return c; },
      get: async o => { const x = JSON.parse(localStorage.getItem("__pwm") || "null"); window.__getMed = o && o.mediation; return x && o && o.password ? x : null; } } }); });
  const q = await c2.newPage(), e2 = []; q.on("pageerror", e => e2.push(String(e).slice(0, 200)));
  await q.goto(URL); await q.waitForTimeout(1500); await q.evaluate(() => localStorage.setItem("pk:rundgang", "fertig"));
  await q.click("#kontoBtn"); await q.fill("#kMail", "auto@test.ch"); await q.fill("#kPw", "geheim34"); await q.click('[data-k="new"]'); await q.waitForTimeout(1500);
  ok(await q.evaluate(() => JSON.parse(localStorage.getItem("__pwm") || "{}").id === "auto@test.ch"), "nach dem Anmelden: Passwort an den Passwort-Speicher des Browsers gegeben");
  await q.evaluate(() => sessionStorage.removeItem("__u")); await q.reload(); await q.waitForTimeout(2500);
  ok(/✓/.test(await q.textContent("#kontoBtn")), "Anmeldung verloren: Seite meldet automatisch wieder an, ohne Tippen");
  ok(await q.evaluate(() => window.__getMed === "silent"), "dabei still (ohne Fenster)");
  ok(!(await q.evaluate(() => { const b = document.getElementById("anmeldBand"); return !!b && !b.hidden; })), "kein Hinweis nötig");
  ok(!e2.length, "keine JS-Fehler (automatisch) " + e2.slice(0, 2).join(" | "));
  await c2.close();
  ok(!errs.length, "keine JS-Fehler " + errs.slice(0, 3).join(" | "));
  await b.close(); console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
