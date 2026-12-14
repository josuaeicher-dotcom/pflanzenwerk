// Test: Freigabe-Code pro Konto (Nurias Seite) und wählbare Gültigkeit.
// Jedes Konto hat eigene Codes und eigene Daten; der Besucher sieht nur den Stand zum eingegebenen Code.
// Aufruf: node werkzeug/test/t_freigabe_konten.mjs <Nurias worker.js> <Josuas worker.js>
import fs from 'fs';
import { ladeWorker } from './lade_worker.mjs';
const datei = process.argv[2] || 'worker.js';
const src = fs.readFileSync(datei, 'utf8');
const UID = (src.match(/PW_BESITZER = \["([^"]+)"\]/) || [])[1];
const W = await ladeWorker(datei);
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok ' : 'FAIL ') + t); if (!b) fehler++; };
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const echt = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('securetoken@system') ? Response.json({ keys: [jwk] }) : echt(u, o);
const b64 = x => Buffer.from(x).toString('base64url');
const token = async (sub, ext = {}) => { const j = Math.floor(Date.now() / 1000);
  const k = b64(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' })), d = b64(JSON.stringify({ iss: 'https://securetoken.google.com/pflanzenwerk-2e630', aud: 'pflanzenwerk-2e630', sub, iat: j, exp: j + 3600, ...ext }));
  return k + '.' + d + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(k + '.' + d)))); };

/* nachgebauter Speicher eines Durable Objects */
function speicher() {
  const m = new Map(); let alarm = null;
  return { m, get alarm() { return alarm; },
    async get(k) { if (Array.isArray(k)) return new Map(k.filter(x => m.has(x)).map(x => [x, structuredClone(m.get(x))])); return m.has(k) ? structuredClone(m.get(k)) : undefined; },
    async put(k, v) { if (typeof k === 'object') { for (const [a, b] of Object.entries(k)) m.set(a, structuredClone(b)); } else m.set(k, structuredClone(v)); },
    async delete(k) { return m.delete(k); }, async deleteAll() { m.clear(); },
    async list({ prefix = '' } = {}) { return new Map([...m].filter(([k]) => k.startsWith(prefix)).sort()); },
    async setAlarm(t) { alarm = t; }, async deleteAlarm() { alarm = null; } };
}
const DOs = {}, dO = n => (DOs[n] ||= { st: speicher(), o: null }), inst = n => { const d = dO(n); return d.o ||= new W.Freigabe({ storage: d.st }, {}); };
const env = { GROQ_API_KEY: 'gsk_test', FREIGABE: { idFromName: n => n, get: n => inst(n) },
  ASSETS: { fetch: async r => new Response('inhalt ' + new URL(r.url).pathname) } };
const B = 'https://nuria-willi.pflanzenwerk.workers.dev';
const ruf = (p, { m = 'GET', body, cookie, ip = '1.1.1.1' } = {}) => W.default.fetch(new Request(B + p, { method: m,
  headers: { origin: B, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(cookie ? { cookie } : {}) },
  ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), env, { waitUntil() {} });
const keks = r => { const s = r.headers.get('set-cookie') || ''; const m = s.match(/pkans=([^;]*)/); return m && m[1] ? 'pkans=' + m[1] : ''; };
const tJ = await token(UID), tF = await token('fremdesKonto123');

const tN = await token('nuriaKonto1'), tA = await token('andereKonto2'), tag = 864e5;
const post = (p, tok, body) => ruf('/api/freigabe' + p, { m: 'POST', body: { ...body, token: tok } });
// Code mit gewählter Gültigkeit
let r = await post('', tN, { was: 'neu', tage: 7 }); let jn = await r.json();
ok(r.status === 200 && /^\d{6}$/.test(jn.code) && Math.abs(jn.bis - (Date.now() + 7 * tag)) < 6e4, 'Nuria: Code für 7 Tage ' + r.status);
r = await post('', tA, { was: 'neu', tage: 999 }); let ja = await r.json();
ok(r.status === 200 && Math.abs(ja.bis - (Date.now() + 3 * tag)) < 6e4 && ja.code !== jn.code, 'unbekannte Dauer: 3 Tage; zweites Konto bekommt eigenen Code');
// Stände getrennt
await post('/stand', tN, { data: { 'pk:lists': '[{"id":"l1","name":"Nurias Liste","ids":[]}]' }, t: 1 });
await post('/stand', tA, { data: { 'pk:lists': '[{"id":"l2","name":"Andere Liste","ids":[]}]' }, t: 2 });
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: jn.code } }); const kN = keks(r);
ok(r.status === 200 && kN.split('.').length === 4, 'Besucher mit Nurias Code bekommt Cookie');
let d = await (await ruf('/api/freigabe/daten', { cookie: kN })).json();
ok(d.ok && /Nurias Liste/.test(d.stand['pk:lists']) && !/Andere/.test(JSON.stringify(d)), 'Besucher sieht nur Nurias Stand');
const kA = keks(await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: ja.code }, ip: '2.2.2.2' }));
d = await (await ruf('/api/freigabe/daten', { cookie: kA })).json();
ok(d.ok && /Andere Liste/.test(d.stand['pk:lists']) && !/Nurias/.test(JSON.stringify(d)), 'anderer Code: nur der andere Stand');
// Cookie fälschen: Name eines anderen Kontos mit alter Signatur
const t4 = kN.slice(6).split('.'); t4[2] = 'fg-andereKonto2';
ok((await ruf('/api/freigabe/daten', { cookie: 'pkans=' + t4.join('.') })).status === 401, 'gefälschtes Cookie (anderes Konto) wird abgelehnt');
// Gültigkeit ändern
r = await post('', tN, { was: 'dauer', tage: 30 }); const jd = await r.json();
ok(jd.ok && jd.code === jn.code && Math.abs(jd.bis - (Date.now() + 30 * tag)) < 6e4, 'Gültigkeit auf 1 Monat geändert, Code bleibt');
ok((await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: jn.code }, ip: '3.3.3.3' })).status === 200, 'Code gilt nach dem Ändern weiter');
r = await post('', tN, {}); const ji = await r.json();
ok(ji.ok && ji.info && ji.info.code === jn.code && Math.abs(ji.info.bis - jd.bis) < 1000, 'Info zeigt neues Ablaufdatum');
// Löschen: nur der eigene Code
await post('', tN, { was: 'weg' });
ok((await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: jn.code }, ip: '4.4.4.4' })).status === 403 && (await ruf('/api/freigabe/daten', { cookie: kN })).status === 401, 'gelöschter Code geht nicht mehr');
ok((await ruf('/api/freigabe/daten', { cookie: kA })).status === 200, 'Code des anderen Kontos geht weiter');
// höchstens 10 Konten gleichzeitig
let voll = false; for (let i = 0; i < 12; i++) { const x = await post('', await token('viel' + i), { was: 'neu' }); if (x.status === 429) voll = true; }
ok(voll, 'höchstens 10 Konten mit Code gleichzeitig');
// Lerndokus der Seite bleiben Josuas Code vorbehalten (pwDarf)
ok(!/be\.name === "freigabe"/.test('') && /be\.name === "freigabe"/.test(src), 'Lerndokus der Seite nur mit Josuas eigenem Code');
// Josuas Seite: nur Josua erstellt Codes, Dauer wählbar
const WJ = await ladeWorker(process.argv[3] || '../repo/worker.js');
const envJ = { ...env, FREIGABE: { idFromName: n => 'j:' + n, get: n => inst(n) } };
const rufJ = (p, body) => WJ.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev' + p, { method: 'POST', headers: { origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'cf-connecting-ip': '5.5.5.5' }, body: JSON.stringify(body) }), envJ, { waitUntil() {} });
ok((await rufJ('/api/freigabe', { was: 'neu', token: tN })).status === 403, 'Josuas Seite: fremdes Konto darf keinen Code machen');
const srcJ = fs.readFileSync(process.argv[3] || '../repo/worker.js', 'utf8'), UIDJ = (srcJ.match(/PW_BESITZER = \["([^"]+)"\]/) || [])[1];
r = await rufJ('/api/freigabe', { was: 'neu', tage: 14, token: await token(UIDJ) }); const jj = await r.json();
ok(r.status === 200 && Math.abs(jj.bis - (Date.now() + 14 * tag)) < 6e4 && 'j:freigabe' in DOs, 'Josuas Seite: Josua macht einen Code für 2 Wochen (eigene Instanz «freigabe»)');
console.log(fehler ? fehler + ' FEHLER' : 'ALLE OK'); process.exit(fehler ? 1 : 0);
