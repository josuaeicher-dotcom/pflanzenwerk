// Ganzer Ablauf Freigabe-Code im Browser, mit dem echten Worker dazwischen (in Node, Durable Object nachgebaut).
// Josuas Gerät macht einen Code und sendet den Stand; ein fremdes Gerät gibt den Code ein und sieht alles, nur lesen.
// Geprüft: nichts von Josua bleibt auf dem fremden Gerät, Besucher kann nichts senden, Lernen ist weg, Änderungen kommen an,
// falscher Code, Löschen, «Ansicht beenden». Aufruf im Josua-Repo: node werkzeug/test/t_freigabe_seite.mjs
import fs from 'fs'; import path from 'path'; import http from 'http';
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { ladeWorker } from './lade_worker.mjs';
const REPO = process.cwd();
const src = fs.readFileSync('worker.js', 'utf8'), UID = (src.match(/PW_BESITZER = \["([^"]+)"\]/) || [])[1];
const W = await ladeWorker('worker.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FAIL ') + m); if (!c) fails++; };
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const echt = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('securetoken@system') ? Response.json({ keys: [jwk] }) : echt(u, o);
const b64 = x => Buffer.from(x).toString('base64url');
const token = async sub => { const j = Math.floor(Date.now() / 1000);
  const k = b64(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' })), d = b64(JSON.stringify({ iss: 'https://securetoken.google.com/pflanzenwerk-2e630', aud: 'pflanzenwerk-2e630', sub, iat: j, exp: j + 3600 }));
  return k + '.' + d + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(k + '.' + d)))); };
function speicher() { const m = new Map(); return { m,
  async get(k) { if (Array.isArray(k)) return new Map(k.filter(x => m.has(x)).map(x => [x, structuredClone(m.get(x))])); return m.has(k) ? structuredClone(m.get(k)) : undefined; },
  async put(k, v) { if (typeof k === 'object') { for (const [a, b] of Object.entries(k)) m.set(a, structuredClone(b)); } else m.set(k, structuredClone(v)); },
  async delete(k) { return m.delete(k); }, async deleteAll() { m.clear(); }, async list({ prefix = '' } = {}) { return new Map([...m].filter(([k]) => k.startsWith(prefix))); },
  async setAlarm() {}, async deleteAlarm() {} }; }
const DOs = {}, inst = n => (DOs[n] ||= new W.Freigabe({ storage: speicher() }, {}));
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const env = { GROQ_API_KEY: 'gsk_test', FREIGABE: { idFromName: n => n, get: n => inst(n) },
  ASSETS: { fetch: async r => { let p = decodeURIComponent(new URL(r.url).pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(REPO, p); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('nicht da', { status: 404 });
    return new Response(fs.readFileSync(f), { headers: { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' } }); } } };
const posts = [];
const srv = http.createServer(async (q, a) => {
  const teile = []; for await (const c of q) teile.push(c); const body = Buffer.concat(teile);
  const url = 'http://' + q.headers.host + q.url;
  if (q.method !== 'GET') posts.push({ wer: q.headers['x-test'] || '', m: q.method, p: q.url });
  const req = new Request(url, { method: q.method, headers: { ...q.headers, 'cf-connecting-ip': '127.0.0.' + (q.headers['x-test'] === 'besucher' ? 2 : 1) }, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body });
  const r = await W.default.fetch(req, env, { waitUntil() {} });
  const h = {}; r.headers.forEach((v, k) => { h[k] = v; }); const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; if (sc.length) h['set-cookie'] = sc;
  a.writeHead(r.status, h); a.end(Buffer.from(await r.arrayBuffer()));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = 'http://localhost:' + srv.address().port + '/';
const PNG = 'data:image/png;base64,' + fs.readFileSync(path.join(REPO, 'icon-192.png')).toString('base64');
const FOTO_ID = 'a'.repeat(32), TOK = await token(UID);

const AXE = (() => { for (const d of [REPO + '/werkzeug/test/node_modules/axe-core/axe.min.js', process.env.HOME + '/.cache/pk-axe/node_modules/axe-core/axe.min.js', '/home/claude/audit2/node_modules/axe-core/axe.min.js']) if (fs.existsSync(d)) return fs.readFileSync(d, 'utf8'); return ''; })();
const axePruef = async (pg, wo) => { if (!AXE) return; await pg.addScriptTag({ content: AXE });
  const v = await pg.evaluate(async w => (await axe.run(document.querySelector(w) || document, { resultTypes: ['violations'] })).violations.map(x => x.id + ' ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')), wo);
  ok(!v.length, 'Barrierefreiheit ' + wo + ' ' + JSON.stringify(v)); };
const b = await chromium.launch();
const geraet = async wer => { const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 420, height: 900 }, extraHTTPHeaders: { 'x-test': wer } });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const pg = await c.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e).slice(0, 160))); pg.on('dialog', d => d.dismiss()); return { c, pg }; };

// ---- Josuas Gerät
const J = await geraet('josua');
await J.pg.goto(BASE); await J.pg.waitForTimeout(800);
await J.pg.evaluate(([id, png]) => {
  localStorage.setItem('pk:rundgang', 'fertig');
  localStorage.setItem('pk:lists', JSON.stringify([{ id: 'l1', name: 'ÜK Prüfung', ids: ['abies-alba', 'acer-rubrum'] }]));
  localStorage.setItem('pk:ov', JSON.stringify({ 'neu-test1': { la: 'Xus josuae', de: 'Josuas Testpflanze', syn: [], fam: 'F', typ: 'Staude', tags: [], hoehe: '', farben: [], bluete: null, laub: '', st: 'S', boden: '', verw: '', bes: '', imgs: [{ id, k: 'pflanze' }] }, 'acaena-buchananii': { kat: 'acaena-buchananii', de: 'Josuas Stachelnüsschen' } }));
  localStorage.setItem('pk:pw', JSON.stringify({ p: { 'topfen': ['abies-alba'] }, d: { topfen: { od: 'https://1drv.ms/w/c/abc123/EXyzGEHEIM?e=1' } }, v: { 'wyss-2026-12': 1 } }));
}, [FOTO_ID, PNG]);
await J.pg.reload(); await J.pg.waitForTimeout(1200);
await J.pg.evaluate(([tok, uid, png]) => { fbUser = { uid, email: 'josua@test.ch', getIdToken: async () => tok };
  FB = { db: {}, doc: (...a) => a, setDoc: async () => {}, deleteDoc: async () => {}, getDocs: async () => ({ docs: [], forEach() {} }), collection: (...a) => a,
    getDoc: async ref => ref.includes('fotos') ? { exists: () => true, data: () => ({ d: png }) } : { exists: () => false, data: () => ({}) } }; }, [TOK, UID, PNG]);
await J.pg.evaluate(() => kontoOpen()); await J.pg.waitForTimeout(800);
ok(await J.pg.isVisible('#kFg [data-k="fgneu"]'), 'Josua: Konto zeigt «Code erstellen»');
ok(await J.pg.isVisible('#fgTage') && await J.pg.$eval('#fgTage', e => e.value) === '3', 'Josua: Gültigkeit wählbar, vorgewählt 3 Tage');
await J.pg.selectOption('#fgTage', '7');
await J.pg.click('#kFg [data-k="fgneu"]'); await J.pg.waitForTimeout(2500);
ok(/Gültig bis/.test(await J.pg.textContent('#kFg')) && await J.pg.evaluate(() => Math.abs(JSON.parse(localStorage.getItem('pkc:freigabe')).bis - Date.now() - 7 * 864e5) < 6e4), 'Code gilt 1 Woche');
await J.pg.selectOption('#fgTage2', '14'); await J.pg.click('#kFg [data-k="fgdauer"]'); await J.pg.waitForTimeout(800);
ok(await J.pg.evaluate(() => Math.abs(JSON.parse(localStorage.getItem('pkc:freigabe')).bis - Date.now() - 14 * 864e5) < 6e4), 'Gültigkeit auf 2 Wochen geändert');
const codeText = (await J.pg.textContent('.fg-code') || '').trim(), CODE = codeText.replace(/\D/g, '');
if (process.env.BILDER) await J.pg.screenshot({ path: process.env.BILDER + '/fg_josua.png' });
await axePruef(J.pg, '#konto');
ok(/^\d{3} \d{3}$/.test(codeText), 'Josua sieht den Code gross: ' + codeText);
ok(/Gültig bis/.test(await J.pg.textContent('#kFg')) && /freigegeben|gesendet/.test(await J.pg.textContent('#kFg')), 'mit Ablauf und gesendetem Stand');
await J.pg.waitForTimeout(1500);

// ---- fremdes Gerät: falscher Code
const B = await geraet('besucher');
await B.pg.goto(BASE); await B.pg.waitForTimeout(1000);
await B.pg.evaluate(() => { localStorage.setItem('pk:eigen', 'meins'); localStorage.setItem('pk:rundgang', 'fertig'); });
await B.pg.evaluate(() => kontoOpen()); await B.pg.waitForTimeout(500);
if (process.env.BILDER) await B.pg.screenshot({ path: process.env.BILDER + '/fg_eingabe.png' });
await axePruef(B.pg, '#konto');
ok(await B.pg.isVisible('#fgCode'), 'Besucher: «Mit Code ansehen» im Konto-Fenster');
await B.pg.fill('#fgCode', '12'); await B.pg.click('[data-k="fgans"]'); await B.pg.waitForTimeout(300);
ok(/6 Ziffern/.test(await B.pg.textContent('#fgMsg')), 'zu kurzer Code: klare Meldung');
await B.pg.fill('#fgCode', CODE === '999999' ? '999998' : '999999'); await B.pg.click('[data-k="fgans"]'); await B.pg.waitForTimeout(800);
ok(/stimmt nicht/.test(await B.pg.textContent('#fgMsg')) && !(await B.pg.evaluate(() => !!window.PK_ANSICHT)), 'falscher Code: kein Zugang');
// richtiger Code
await B.pg.fill('#fgCode', CODE.slice(0, 3) + ' ' + CODE.slice(3)); await B.pg.click('[data-k="fgans"]');
await B.pg.waitForLoadState('load'); await B.pg.waitForTimeout(2000);
ok(await B.pg.evaluate(() => !!window.PK_ANSICHT), 'richtiger Code: Besucher-Ansicht');
await B.pg.evaluate(() => { const k = document.getElementById('konto'); if (k) k.hidden = true; });
if (process.env.BILDER) await B.pg.screenshot({ path: process.env.BILDER + '/fg_besucher.png' });
await axePruef(B.pg, 'body');
ok(await B.pg.isVisible('#ansBand') && /Freigabe-Code/.test(await B.pg.textContent('#ansBand')), 'Band oben: nur anschauen');
ok(await B.pg.evaluate(() => JSON.parse(localStorage.getItem('pk:lists'))[0].name === 'ÜK Prüfung'), 'Besucher sieht Josuas Listen');
ok(await B.pg.evaluate(() => !/1drv|GEHEIM/.test(localStorage.getItem('pk:pw') || '') && /topfen/.test(localStorage.getItem('pk:pw') || '')), 'Besucher bekommt den OneDrive-Link nicht');
ok(await B.pg.evaluate(() => localStorage.getItem('pk:eigen') === null), 'eigene Daten des Besuchers sind in der Ansicht nicht dabei');
await B.pg.fill('#q', 'Xus'); await B.pg.waitForTimeout(400);
ok(/Josuas Testpflanze/.test(await B.pg.textContent('#list')), 'Besucher sieht Josuas eigene Pflanze');
ok(await B.pg.evaluate(() => { const p = ALL.find(x => x.la === 'Acaena buchananii'); return !!p && p.de === 'Josuas Stachelnüsschen' && !!p.laub; }), 'Besucher sieht auch Pflanzen aus dem Katalog (Verweis wird aufgelöst)');
await B.pg.evaluate(() => { const c = [...document.querySelectorAll('#list .p')].find(x => /Xus/.test(x.textContent)); c && c.click(); }); await B.pg.waitForTimeout(1500);
ok(await B.pg.evaluate(id => typeof IMGS !== 'undefined' && IMGS.has(id), FOTO_ID), 'Besucher sieht Josuas eigenes Foto (vom Server)');
for (const id of ['lernBtn', 'quizBtn', 'addBtn', 'kontoBtn'])
  ok(!(await B.pg.isVisible('#' + id)), 'ausgeblendet: ' + id);
ok(!(await B.pg.evaluate(() => [...document.querySelectorAll('[data-act="edit"],[data-act="del"]')].some(x => x.offsetParent))), 'Bearbeiten und Löschen ausgeblendet');
await B.pg.evaluate(() => lzOpenLists()); await B.pg.waitForTimeout(400);
ok(/ÜK Prüfung/.test(await B.pg.textContent('#lern')) && !(await B.pg.isVisible('[data-lz="lgo"]')) && !(await B.pg.isVisible('[data-lz="lnew"]')), 'Meine Listen sichtbar, ohne Lernen und Bearbeiten');
await B.pg.evaluate(() => { lzClose(); document.getElementById('fortBtn').click(); }); await B.pg.waitForTimeout(500);
ok(await B.pg.isVisible('#fortT'), 'Fortschritt sichtbar');
await B.pg.evaluate(() => { try { lzClose(); } catch (e) {} document.getElementById('pwBtn').click(); }); await B.pg.waitForTimeout(1500);
if (await B.pg.evaluate(() => !!window.PW_LISTE)) ok(/Topfen/.test(await B.pg.evaluate(() => (document.getElementById('pwBox') || {}).textContent || '')), 'Pflanzenwerk mit Lerndokus sichtbar');
else ok(await B.pg.evaluate(() => !!document.getElementById('pwBox')), 'Pflanzenwerk sichtbar (Seite ohne eigene Lerndokus)');
// Besucher ändert etwas (z. B. Aussehen): bleibt nur im Speicher, nichts geht an den Server
posts.length = 0;
await B.pg.evaluate(() => { store.set('pk:lists', '[]'); localStorage.setItem('pk:stats', '{"x":1}'); }); await B.pg.waitForTimeout(5500);
ok(!posts.some(p => p.wer === 'besucher' && /\/api\/freigabe\/(stand|foto|doku)|\/api\/freigabe$/.test(p.p)), 'Besucher sendet nichts an den Server ' + JSON.stringify(posts.filter(p => p.wer === 'besucher')));
// nichts von Josua auf dem fremden Gerät
const andere = await B.c.newPage(); await andere.goto(BASE + 'icon-192.png');
const echteDaten = await andere.evaluate(async () => {
  const alles = async name => new Promise(res => { const q = indexedDB.open(name); q.onerror = () => res('');
    q.onsuccess = async () => { const db = q.result, out = [];
      for (const st of db.objectStoreNames) out.push(await new Promise(r2 => { const g = db.transaction(st).objectStore(st).getAll(); g.onsuccess = () => r2(JSON.stringify(g.result)); g.onerror = () => r2(''); }));
      db.close(); res(out.join('|')); }; });
  const dbs = (await indexedDB.databases()).map(d => d.name), inhalt = (await Promise.all(dbs.map(alles))).join('|');
  return { ls: Object.keys(localStorage), lsText: Object.keys(localStorage).map(k => localStorage.getItem(k)).join('|'), db: dbs, josuaInDb: /ÜK Prüfung|Xus josuae|Josuas Testpflanze|Neu von Josua/.test(inhalt) }; });
ok(!/ÜK Prüfung|Xus josuae|Josuas Testpflanze/.test(echteDaten.lsText) && echteDaten.ls.includes('pk:eigen'), 'Josuas Daten sind nicht im Speicher des fremden Geräts ' + JSON.stringify(echteDaten.ls));
ok(!echteDaten.josuaInDb, 'und nicht in seinen Datenbanken ' + JSON.stringify(echteDaten.db));
await andere.close();
ok(!B.pg.errs.length, 'Besucher-Ansicht ohne JS-Fehler ' + B.pg.errs.slice(0, 3).join(' | '));

// ---- Josua ändert etwas: Besucher sieht es nach dem Neuladen
await J.pg.evaluate(() => { const l = JSON.parse(localStorage.getItem('pk:lists')); l.push({ id: 'l2', name: 'Neu von Josua', ids: [] }); store.set('pk:lists', JSON.stringify(l)); });
await J.pg.waitForTimeout(6500);
await B.pg.reload(); await B.pg.waitForTimeout(1500);
ok(await B.pg.evaluate(() => /Neu von Josua/.test(localStorage.getItem('pk:lists') || '')), 'aktueller Stand: Josuas neue Liste kommt beim Besucher an');
ok(await B.pg.evaluate(() => !/"x":1/.test(localStorage.getItem('pk:stats') || '')), 'Änderung des Besuchers ist nach Neuladen weg');

// ---- Ansicht beenden
await B.pg.click('#ansEnde'); await B.pg.waitForLoadState('load'); await B.pg.waitForTimeout(1200);
ok(!(await B.pg.evaluate(() => !!window.PK_ANSICHT)) && await B.pg.evaluate(() => localStorage.getItem('pk:eigen') === 'meins'), 'Ansicht beendet: eigene Seite wieder da');
ok((await B.pg.evaluate(async b => (await fetch(b + 'api/freigabe/daten')).status, BASE)) === 401, 'nach dem Beenden gibt der Server nichts mehr heraus');

// ---- Josua löscht den Code: Besucher fliegt raus
await B.pg.evaluate(() => kontoOpen()); await B.pg.fill('#fgCode', CODE); await B.pg.click('[data-k="fgans"]'); await B.pg.waitForLoadState('load'); await B.pg.waitForTimeout(1500);
ok(await B.pg.evaluate(() => !!window.PK_ANSICHT), 'Besucher ist wieder drin');
await J.pg.evaluate(() => kontoOpen()); await J.pg.waitForTimeout(800);
await J.pg.click('#kFg [data-k="fgweg"]'); await J.pg.click('#kFg [data-k="fgweg"]'); await J.pg.waitForTimeout(1200);
ok(await J.pg.isVisible('#kFg [data-k="fgneu"]') && !(await J.pg.isVisible('.fg-code')), 'Josua: Code gelöscht');
await B.pg.reload(); await B.pg.waitForTimeout(2000);
ok(!(await B.pg.evaluate(() => !!window.PK_ANSICHT)), 'gelöschter Code: Besucher sieht nichts mehr');
ok(/gilt nicht mehr/.test(await B.pg.evaluate(() => document.body.innerText)), 'mit klarer Meldung');
ok(!J.pg.errs.length, 'Josuas Seite ohne JS-Fehler ' + J.pg.errs.slice(0, 3).join(' | '));
await b.close(); srv.close();
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
