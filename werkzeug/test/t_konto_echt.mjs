// Test: echte Seite zusammen mit dem echten Konto-Dienst (worker.js, Klasse «Konto»), mit unterschriebenen Anmelde-Schlüsseln. Genau die Lage vom 22.12.2026:
// Handy und Laptop haben je eigene Listen, das Konto hat nie gespeichert. Dazu: gleichzeitig speichern, alter Browser ohne Packen, viel auf einmal, Dienst weg,
// Umzug aus dem alten Speicher (Firestore), falls Google ihn wieder hergibt. Aufruf im Josua-Repo: node werkzeug/test/t_konto_echt.mjs [Repo der Seite]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { ladeWorker } from './lade_worker.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(process.argv[2] || '.'), W = await ladeWorker('worker.js');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok ' : 'FAIL ') + t); if (!b) fehler++; };
// ---- Anmeldung: echte Unterschrift, wie von Google
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }, echt = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('securetoken@system') ? Response.json({ keys: [jwk] }) : echt(u, o);
const b64 = x => Buffer.from(x).toString('base64url');
const token = async sub => { const j = Math.floor(Date.now() / 1000), k = b64(JSON.stringify({ alg: 'RS256', kid: 'k1' })), d = b64(JSON.stringify({ iss: 'https://securetoken.google.com/pflanzenwerk-2e630', aud: 'pflanzenwerk-2e630', sub, iat: j, exp: j + 3600 }));
  return k + '.' + d + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(k + '.' + d)))); };
// ---- Durable Objects
const speicher = () => { const m = new Map(); return { m, async get(k) { return Array.isArray(k) ? new Map(k.filter(x => m.has(x)).map(x => [x, structuredClone(m.get(x))])) : m.has(k) ? structuredClone(m.get(k)) : undefined; },
  async put(k, v) { for (const [a, b] of typeof k === 'object' ? Object.entries(k) : [[k, v]]) { if ((b && b.byteLength || 0) > 2097152) throw new Error('zu gross'); m.set(a, structuredClone(b)); } }, async delete(k) { for (const x of [].concat(k)) m.delete(x); }, async deleteAll() { m.clear(); } }; };
const INST = new Map(), inst = n => { if (!INST.has(n)) { const s = speicher(); INST.set(n, { s, o: new W.Konto({ storage: s }, {}) }); } return INST.get(n); };
const env = { KONTO: { idFromName: n => n, get: n => inst(n).o } };
let weg = false, zahl = { GET: 0, PUT: 0, 409: 0, bytes: 0 }, alt = null, altRufe = 0, bremse = 0;
// ---- Seite
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(REPO, p === '/' ? 'index.html' : p); if (!f.startsWith(REPO) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml' }[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(z => srv.listen(0, '127.0.0.1', z)); const B = 'http://127.0.0.1:' + srv.address().port;
const AUTH = `let cb=null;const u={uid:"josuaTest1",email:"a@test.ch",getIdToken:async()=>window.__token()};
export function getAuth(){return {get currentUser(){return u}}}export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(u),0)}
export async function signOut(){}export async function signInWithEmailAndPassword(){return {user:u}}export async function createUserWithEmailAndPassword(){return {user:u}}
export const EmailAuthProvider={credentialWithLink:()=>({})};export async function reauthenticateWithCredential(){}export async function deleteUser(){}
export async function sendPasswordResetEmail(){}export function isSignInWithEmailLink(){return false}export async function sendSignInLinkToEmail(){}`;
const b = await chromium.launch();
async function geraet(name, vorher = {}, { altBrowser } = {}) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 800 } }); await ctx.exposeFunction('__token', () => token('josuaTest1'));
  await ctx.addInitScript(v => { if (!localStorage.getItem('t:init')) { localStorage.setItem('t:init', '1'); localStorage.setItem('pk:rundgang', 'fertig2'); for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x); } }, vorher);
  if (altBrowser) await ctx.addInitScript(() => { delete window.CompressionStream; delete window.DecompressionStream; });
  await ctx.route('**/*', async r => { const q = r.request(), u = new URL(q.url());
    if (u.pathname === '/api/konto') { if (weg) return r.abort(); zahl[q.method()]++; const body = q.postDataBuffer(); zahl.bytes += body ? body.length : 0; if (bremse) await new Promise(z => setTimeout(z, bremse));
      const a = await W.default.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), 'sec-fetch-site': 'same-origin' }, ...(body && q.method() === 'PUT' ? { body } : {}) }), env, { waitUntil() {} });
      if (a.status === 409) zahl[409]++; return r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: Buffer.from(await a.arrayBuffer()) }); }
    if (u.hostname === 'firestore.googleapis.com') { altRufe++; const o = alt && alt[u.pathname.split('/documents/')[1]]; return r.fulfill(alt ? { status: o ? 200 : 404, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(o || {}) } : { status: 403, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"error":{"code":403,"message":"Permission denied on the service."}}' }); }
    if (u.hostname === 'www.gstatic.com' && u.pathname.includes('firebasejs')) { if (u.pathname.endsWith('firestore.js')) { ok(false, 'die Seite lädt Firestore noch'); return r.abort(); } return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: u.pathname.endsWith('auth.js') ? AUTH : 'export function initializeApp(c){return {c}}' }); }
    if (u.pathname.startsWith('/api/')) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); return u.origin === B ? r.continue() : r.abort(); });
  const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(name + ': ' + String(e).slice(0, 160))); await pg.goto(B); return pg;
}
const warte = (pg, f, a, ms = 15000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
const namen = async pg => JSON.parse(await pg.evaluate(() => localStorage.getItem('pk:lists') || '[]')).map(l => l.name).sort(), L = (...n) => JSON.stringify(n.map((x, i) => ({ id: x.toLowerCase().replace(/\W/g, '') + i, name: x, ids: ['abies-alba'] })));
const hoch = pg => pg.evaluate(async () => { for (let i = 0; i < 40 && (syncBusy || !fbUser); i++) await new Promise(z => setTimeout(z, 100)); clearTimeout(syncTimer); await syncUp(); }), runter = pg => pg.evaluate(async () => { for (let i = 0; i < 40 && syncBusy; i++) await new Promise(z => setTimeout(z, 100)); clearTimeout(syncTimer); await syncDown(false); }).catch(() => {});
const DOK = () => [...inst('ko-josuaTest1').s.m.keys()].find(k => /^d:daten\/(josua|pflanzen)$/.test(k));

// (1) Josuas Lage: beide Geräte waren «angemeldet», gespeichert wurde nie
const lap = await geraet('Laptop', { 'pk:lists': L('Laptop Stauden', 'Prüfung'), 'pk:uid': 'josuaTest1', 'pk:syncT': '1797000000000', 'pkk:dirty': '["pk:lists"]', 'pk:teststats': '{"abies-alba":{"r":3,"w":0,"s":3}}', 'pk:aussehen': '{"fb":1,"au":"feldbuch","hg":"nebelwald"}' });
await warte(lap, () => typeof syncFehlN !== 'undefined' && fbUser && !syncBusy && dGet().length === 0); ok(!!DOK(), 'Laptop: alles ist jetzt im Konto (vorher nur auf dem Gerät)');
const hy = await geraet('Handy', { 'pk:lists': L('Handy Beetpflanzen'), 'pk:uid': 'josuaTest1', 'pk:syncT': '1797000000000', 'pkk:dirty': '["pk:lists"]', 'pk:teststats': '{"picea-abies":{"r":1,"w":2,"s":0}}' });
await warte(hy, () => { try { return JSON.parse(localStorage.getItem('pk:lists')).length === 3 && dGet().length === 0 } catch (e) { return false } }); await hy.waitForTimeout(1200);
ok(JSON.stringify(await namen(hy)) === '["Handy Beetpflanzen","Laptop Stauden","Prüfung"]', 'Handy: hat jetzt die eigenen Listen und die vom Laptop ' + JSON.stringify(await namen(hy)));
await runter(lap); await lap.waitForTimeout(2500); ok(JSON.stringify(await namen(lap)) === '["Handy Beetpflanzen","Laptop Stauden","Prüfung"]', 'Laptop: hat jetzt auch die Liste vom Handy ' + JSON.stringify(await namen(lap)));
const st = await lap.evaluate(() => JSON.parse(localStorage.getItem('pk:teststats'))); ok(st['abies-alba'].r === 3 && st['picea-abies'].w === 2, 'Lernstand von beiden Geräten zusammengeführt');
ok(await hy.evaluate(() => document.documentElement.dataset.hg) === 'nebelwald', 'das Handy hat das Aussehen aus dem Konto');
ok(altRufe === 1 || altRufe === 2, 'der alte Speicher wird pro Laden höchstens einmal gefragt: ' + altRufe);
// (2) beide speichern im gleichen Moment
bremse = 250; await lap.evaluate(() => { const a = JSON.parse(localStorage.getItem('pk:lists')); a.push({ id: 'zl', name: 'Gleichzeitig Laptop', ids: [] }); store.set('pk:lists', JSON.stringify(a)); });
await hy.evaluate(() => { const a = JSON.parse(localStorage.getItem('pk:lists')); a.push({ id: 'zh', name: 'Gleichzeitig Handy', ids: [] }); store.set('pk:lists', JSON.stringify(a)); });
await Promise.all([hoch(lap), hoch(hy).catch(() => {})]); bremse = 0; await hy.waitForTimeout(2500); await runter(lap); await lap.waitForTimeout(2500); await runter(hy); await hy.waitForTimeout(2500);
const nl = await namen(lap), nh = await namen(hy); ok(nl.length === 5 && JSON.stringify(nl) === JSON.stringify(nh) && zahl[409] > 0, 'gleichzeitig gespeichert: nichts ging verloren (' + zahl[409] + '-mal neu gerechnet) ' + JSON.stringify(nl));
// (3) alter Browser ohne Packen
const ab = await geraet('Alter Browser', {}, { altBrowser: true }); await warte(ab, () => { try { return JSON.parse(localStorage.getItem('pk:lists')).length === 5 } catch (e) { return false } }); await ab.waitForTimeout(1500);
ok((await namen(ab)).length === 5, 'alter Browser liest das Konto'); await ab.evaluate(() => { const a = JSON.parse(localStorage.getItem('pk:lists')); a.push({ id: 'alt', name: 'Vom alten Browser', ids: [] }); store.set('pk:lists', JSON.stringify(a)); }); await hoch(ab);
await runter(lap); await lap.waitForTimeout(2500); ok((await namen(lap)).includes('Vom alten Browser'), 'und der neue liest, was der alte schreibt');
// (4) viel auf einmal: Lernstand von 3 Jahren
const vor = zahl.bytes; await lap.evaluate(() => { const o = {}; for (let i = 0; i < 26000; i++) o['pflanze-nummer-' + i] = { r: i % 7, w: i % 3, s: i % 4, t: 1797000000000 + i * 1000, f: ['blatt', 'bluete'] }; store.set('pk:probe', JSON.stringify(o)); }); await hoch(lap);
ok(await lap.evaluate(() => syncFehlN === 0 && dGet().length === 0), 'viele Daten (mehr als Firestore erlaubt hätte) gespeichert, gepackt nur ' + Math.round((zahl.bytes - vor) / 1024) + ' kB statt ' + Math.round(await lap.evaluate(() => JSON.stringify(lokalDaten()).length) / 1024) + ' kB');
// (5) Dienst weg und wieder da
weg = true; await lap.evaluate(() => { const a = JSON.parse(localStorage.getItem('pk:lists')); a.push({ id: 'off', name: 'Ohne Netz', ids: [] }); store.set('pk:lists', JSON.stringify(a)); }); await hoch(lap); await hoch(lap);
ok(await lap.evaluate(() => syncFehlN > 0 && /Internet/.test(syncFehler) && dGet().includes('pk:lists')), 'Dienst nicht erreichbar: gemerkt und angezeigt, die Änderung bleibt vorgemerkt'); weg = false; await hoch(lap); ok(await lap.evaluate(() => syncFehlN === 0 && dGet().length === 0), 'sobald er wieder da ist: gespeichert');
// (6) eigenes Foto und grosse Lerndoku
const doku = await lap.evaluate(async () => { await fotoTest(); async function fotoTest() { await FB.setDoc(FB.doc(FB.db, 'nutzer', fbUser.uid, 'fotos', 'ab'.repeat(16)), { d: 'data:image/jpeg;base64,' + 'QUJD'.repeat(90000), t: 1 }); } const html = '<p>' + 'Säen & Keimen «gross» '.repeat(90000) + '</p>'; await pwFsPut('e1probe', { html, text: 'Säen', name: 'Probe', t: 5 }); const z = await pwFsGet('e1probe'); return z.html === html && z.name === 'Probe'; });
ok(doku, 'grosse Lerndoku (2 MB) geht in Teilen hin und kommt gleich zurück'); ok(await hy.evaluate(async () => { IMGS.clear && IMGS.clear(); await imgLoad('ab'.repeat(16)); return String(IMGS.get('ab'.repeat(16))).length > 300000; }), 'eigenes Foto vom Laptop erscheint am Handy');
await lap.evaluate(() => pwFsDel('e1probe')); ok(![...inst('ko-josuaTest1').s.m.keys()].some(k => k.includes('e1probe')), 'gelöschte Lerndoku ist ganz weg');
// (7) Umzug: Google gibt den alten Speicher wieder her
INST.clear(); altRufe = 0; const name = await lap.evaluate(() => KONTO_DOK), wert = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, wert(x)])) } };
alt = { ['nutzer/josuaTest1/daten/' + name]: { name: 'x', fields: wert({ data: { 'pk:lists': L('Aus dem alten Speicher') }, t: 1796000000000, kt: { 'pk:lists': 1796000000000 }, v: 2 }).mapValue.fields } };
const neu = await geraet('Neues Gerät', { 'pk:lists': L('Schon hier') }); await warte(neu, () => { try { return JSON.parse(localStorage.getItem('pk:lists')).length === 2 } catch (e) { return false } }); await neu.waitForTimeout(1500);
ok(JSON.stringify(await namen(neu)) === '["Aus dem alten Speicher","Schon hier"]' && !!DOK(), 'Umzug: alter Stand kommt herüber und wird mit dem Gerät zusammengeführt ' + JSON.stringify(await namen(neu)));
const errs = [lap, hy, ab, neu].flatMap(x => x.errs); ok(!errs.length, 'keine JS-Fehler ' + errs.slice(0, 3).join(' | '));
await b.close(); srv.close(); console.log(fehler ? fehler + ' FEHLER' : 'ALLE OK'); process.exit(fehler ? 1 : 0);
