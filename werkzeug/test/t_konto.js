/* Test: Konto wechseln mit zwei Konten (nachgebautes Firebase, bleibt über Neuladen erhalten).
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
  await ctx.route("**/*", r => { const u = r.request().url(); for (const [n, js] of Object.entries(MOCK)) if (u.includes("gstatic.com/firebasejs/") && u.endsWith(n)) return r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: js });
    return u.startsWith("http://127.0.0.1") ? r.continue() : r.fulfill({ status: 404, body: "" }); });
  const pg = await ctx.newPage(), errs = []; pg.on("pageerror", e => errs.push(String(e).slice(0, 200)));
  pg.on("dialog", d => d.accept());
  const konto = async () => { if (!(await pg.isVisible("#konto"))) await pg.click("#kontoBtn"); await pg.waitForSelector("#konto:not([hidden])"); };
  const neu = async (m, p) => { await konto(); await pg.fill("#kMail", m); await pg.fill("#kPw", p); await pg.click('[data-k="new"]'); await pg.waitForTimeout(1200); };
  const an = async (m, p) => { await konto(); await pg.fill("#kMail", m); await pg.fill("#kPw", p); await pg.click('[data-k="in"]'); await pg.waitForTimeout(1500); };
  const wechseln = async () => { await konto(); await Promise.all([pg.waitForNavigation(), pg.click('#kontoDyn [data-k="switch"]:not([data-mail])')]); await pg.waitForTimeout(1200); };
  const key = async () => "pk:testkonto"; /* eigener Schlüssel: pk:pdt überschreibt die Seite beim Laden selbst */
  await pg.goto(URL); await pg.waitForTimeout(1500);
  await neu("a@test.ch", "geheimA1");
  ok(/✓/.test(await pg.textContent("#kontoBtn")), "Konto A erstellt und angemeldet");
  const K = await key();
  await pg.evaluate(async k => { localStorage.setItem(k, JSON.stringify({ test: "von A" })); syncDirty = true; await syncUp(); }, K);
  const dbA = await pg.evaluate(() => JSON.stringify(JSON.parse(sessionStorage.getItem("__db") || "{}")));
  ok(/uid_a@test\.ch/.test(dbA) && /von A/.test(dbA), "Daten von A im Konto A gespeichert");
  await wechseln();
  ok(!/von A/.test(await pg.evaluate(k => localStorage.getItem(k) || "", K)), "nach «Konto wechseln»: Gerät ist leer (keine Daten von A)");
  ok(await pg.isVisible("#kMail"), "Anmeldefenster ist offen für das nächste Konto");
  await neu("b@test.ch", "geheimB1");
  await pg.waitForTimeout(800);
  ok(/✓/.test(await pg.textContent("#kontoBtn")), "Konto B erstellt und angemeldet");
  ok(!/von A/.test(await pg.evaluate(k => localStorage.getItem(k) || "", K)), "B sieht nichts von A");
  const db2 = JSON.parse(await pg.evaluate(() => sessionStorage.getItem("__db") || "{}"));
  ok(!Object.entries(db2).some(([p, v]) => /uid_b@test\.ch/.test(p) && /von A/.test(JSON.stringify(v))), "A's Daten sind nicht ins Konto B gerutscht");
  await wechseln();
  const zuletzt = await pg.evaluate(() => [...document.querySelectorAll('#kontoDyn [data-mail]')].map(x => x.dataset.mail));
  ok(zuletzt.includes("a@test.ch"), "«Zuletzt hier benutzt» zeigt a@test.ch zum schnellen Wechseln");
  await an("a@test.ch", "geheimA1");
  await pg.waitForTimeout(1200);
  ok(/von A/.test(await pg.evaluate(k => localStorage.getItem(k) || "", K)), "zurück zu A: A's Daten sind wieder da");
  await an("a@test.ch", "falsch99").catch(() => {});
  /* Konto löschen: A hat Daten und ein Foto im Konto */
  await pg.evaluate(async () => { await FB.setDoc(FB.doc(FB.db, "nutzer", fbUser.uid, "fotos", "f1"), { d: "x", t: 1 }); await FB.setDoc(FB.doc(FB.db, "nutzer", fbUser.uid, "pwdocs", "e1", "teile", "0"), { h: "<p>x</p>" }); await FB.setDoc(FB.doc(FB.db, "nutzer", fbUser.uid, "pwdocs", "e1"), { n: 1, t: 1 }); });
  await konto();
  await pg.click('#kontoDyn [data-k="del"]');
  ok(await pg.isVisible('#kontoDyn [data-k="delmail"]') && !(await pg.isVisible('#kontoDyn [data-k="delgo"]')), "«Konto löschen» verlangt zuerst eine Bestätigungs-E-Mail");
  await pg.click('#kontoDyn [data-k="delmail"]'); await pg.waitForTimeout(400);
  ok(/unterwegs/.test(await pg.textContent("#kMsg")) && /konto-loeschen=1/.test(await pg.evaluate(() => sessionStorage.getItem("__link") || "")), "Bestätigungs-E-Mail mit Link wird geschickt");
  /* falscher Link: nichts wird gelöscht */
  await pg.goto(URL.replace(/[^/]*$/, "") + "?konto-loeschen=1&oobCode=falsch"); await pg.waitForTimeout(1500);
  ok(await pg.isVisible('#kontoDyn [data-k="delgo"]'), "Link aus der E-Mail öffnet «Endgültig löschen»");
  await pg.click('#kontoDyn [data-k="delgo"]'); await pg.waitForTimeout(500);
  ok(/abgelaufen/.test(await pg.textContent("#kMsg")), "falscher oder alter Link: Konto bleibt, Meldung erscheint");
  ok(/uid_a@test\.ch/.test(await pg.evaluate(() => sessionStorage.getItem("__db"))), "nach falschem Link sind A's Daten noch da");
  /* richtiger Link */
  await pg.goto(await pg.evaluate(() => sessionStorage.getItem("__link"))); await pg.waitForTimeout(1500);
  await Promise.all([pg.waitForNavigation(), pg.click('#kontoDyn [data-k="delgo"]')]); await pg.waitForTimeout(1200);
  const db3 = await pg.evaluate(() => sessionStorage.getItem("__db") || "{}");
  ok(!/uid_a@test\.ch/.test(db3), "nach dem Löschen: keine Daten, Fotos und Lerndokus von A mehr im Konto");
  ok(/uid_b@test\.ch/.test(db3), "Konto B bleibt unberührt");
  ok(!/a@test\.ch/.test(await pg.evaluate(() => sessionStorage.getItem("__acc") || "")), "Konto A gibt es nicht mehr");
  ok(!/von A/.test(await pg.evaluate(k => localStorage.getItem(k) || "", K)), "Gerät ist geleert");
  ok(!/a@test\.ch/.test(await pg.evaluate(() => localStorage.getItem("pkk:mails") || "")), "a@test.ch steht nicht mehr bei «Zuletzt hier benutzt»");
  ok(!/✓/.test(await pg.textContent("#kontoBtn")), "abgemeldet nach dem Löschen");
  ok(!errs.length, "keine JS-Fehler " + errs.slice(0, 2).join(" | "));
  await b.close();
  console.log(fails ? "FEHLER " + fails : "ALLE OK"); process.exit(fails ? 1 : 0);
})();
