// Test: Freigabe-Code im Worker. Nur Josuas Konto erstellt Codes; mit richtigem Code gibt es ein Cookie und nur lesend den Stand,
// Fotos, eigene Lerndokus und die Lerndokus der Seite; falsche Codes werden gebremst; Löschen, neuer Code und Ablauf machen alles ungültig.
// Aufruf im Josua-Repo: node werkzeug/test/t_freigabe.mjs [worker.js]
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
const st = speicher(), DO = new W.Freigabe({ storage: st }, {}), ixSt = speicher(), IX = new W.Freigabe({ storage: ixSt }, {});
const env = { GROQ_API_KEY: 'gsk_test', FREIGABE: { idFromName: n => n, get: n => n === 'fg-index' ? IX : DO },
  ASSETS: { fetch: async r => new Response('inhalt ' + new URL(r.url).pathname) } };
const B = 'https://josua-eicher.pflanzenwerk.workers.dev';
const ruf = (p, { m = 'GET', body, cookie, ip = '1.1.1.1' } = {}) => W.default.fetch(new Request(B + p, { method: m,
  headers: { origin: B, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(cookie ? { cookie } : {}) },
  ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), env, { waitUntil() {} });
const keks = r => { const s = r.headers.get('set-cookie') || ''; const m = s.match(/pkans=([^;]*)/); return m && m[1] ? 'pkans=' + m[1] : ''; };
const tJ = await token(UID), tF = await token('fremdesKonto123');

// Besitzer
ok((await ruf('/api/freigabe', { m: 'POST', body: { token: tF, was: 'neu' } })).status === 403, 'fremdes Konto kann keinen Code machen');
ok((await ruf('/api/freigabe', { m: 'POST', body: { token: 'kaputt', was: 'neu' } })).status === 403, 'ohne gültige Anmeldung kein Code');
let r = await ruf('/api/freigabe', { m: 'POST', body: { token: tJ, was: 'neu' } }), j = await r.json();
ok(r.status === 200 && /^\d{6}$/.test(j.code) && Math.abs(j.bis - Date.now() - 3 * 864e5) < 6e4, 'Josua bekommt 6-stelligen Code, 3 Tage gültig ' + j.code);
ok(st.alarm === j.bis, 'Ablauf ist vorgemerkt (danach wird alles gelöscht)');
const CODE = j.code, falsch = CODE === '000001' ? '000002' : '000001';
r = await ruf('/api/freigabe', { m: 'POST', body: { token: tJ } }); j = await r.json();
ok(j.info && j.info.code === CODE && j.info.t === 0, 'Info zeigt Code, noch kein Stand');
const STAND = { 'pk:lists': JSON.stringify([{ id: 'l1', name: 'Prüfung' }]), 'pk:stats': '{"a":1}', 'boese': 'x', 'pk:<script>': 'y' };
r = await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tJ, data: STAND, t: 1234 } });
ok((await r.json()).ok, 'Stand gesendet');
r = await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tF, data: STAND } });
ok(r.status === 403, 'fremdes Konto kann keinen Stand senden');
const gross = { 'pk:gross': 'x'.repeat(2500000) };
r = await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tJ, data: { ...STAND, ...gross }, t: 1235 } });
ok((await r.json()).ok && [...st.m.keys()].filter(k => k.startsWith('stand:') && k !== 'stand:meta').length >= 3, 'grosser Stand wird in Teilen gespeichert');
r = await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tJ, data: STAND, t: 1236 } });
ok([...st.m.keys()].filter(k => /^stand:\d+$/.test(k)).length === 1, 'alte Teile werden weggeräumt, wenn der Stand kleiner wird');
const FOTO = 'data:image/jpeg;base64,' + 'A'.repeat(1000);
ok((await (await ruf('/api/freigabe/foto', { m: 'POST', body: { token: tJ, id: 'abc123', d: FOTO } })).json()).ok, 'Foto gesendet');
ok((await ruf('/api/freigabe/foto', { m: 'POST', body: { token: tJ, id: 'abc', d: 'javascript:alert(1)' } })).status === 400, 'nur echte Bilder');
ok((await ruf('/api/freigabe/foto', { m: 'POST', body: { token: tJ, id: '../x', d: FOTO } })).status === 400, 'keine seltsamen Namen');
ok((await (await ruf('/api/freigabe/doku', { m: 'POST', body: { token: tJ, id: 'eabcd1', html: '<h1>Meine Doku</h1>' } })).json()).ok, 'eigene Lerndoku gesendet');
j = await (await ruf('/api/freigabe/fotos', { m: 'POST', body: { token: tJ } })).json();
ok(j.ids.includes('abc123') && j.dokus.includes('eabcd1'), 'Seite erfährt, welche Fotos und Lerndokus schon da sind');

// Besucher ohne Code
ok((await ruf('/api/freigabe/daten')).status === 401, 'ohne Code keine Daten');
ok((await ruf('/pflanzenwerk/liste.json')).status === 404, 'ohne Code keine Lerndokus');
ok((await ruf('/api/freigabe/daten', { cookie: 'pkans=9999999999999.1.gefaelscht' })).status === 401, 'gefälschtes Cookie geht nicht');
// falscher Code, Bremse
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: falsch }, ip: '2.2.2.2' });
ok(r.status === 403 && !keks(r), 'falscher Code: kein Zugang');
for (let i = 0; i < 7; i++) await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: falsch }, ip: '2.2.2.2' });
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE }, ip: '2.2.2.2' });
ok(r.status === 429 && !keks(r), 'nach 8 Fehlversuchen ist das Gerät gesperrt, auch mit richtigem Code');
// richtiger Code
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: ' ' + CODE.slice(0, 3) + ' ' + CODE.slice(3) }, ip: '3.3.3.3' });
const K = keks(r), sc = r.headers.get('set-cookie') || '';
ok(r.status === 200 && K && /HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Strict/.test(sc) && /Path=\//.test(sc), 'richtiger Code (auch mit Leerzeichen): sicheres Cookie');
r = await ruf('/api/freigabe/daten', { cookie: K }); j = await r.json();
ok(r.status === 200 && j.stand['pk:lists'] && j.t === 1236 && !j.stand.boese && !j.stand['pk:<script>'], 'Besucher bekommt den Stand (nur pk:-Einträge)');
ok(/no-store/.test(r.headers.get('cache-control') || ''), 'Stand wird nirgends zwischengespeichert');
r = await ruf('/api/freigabe/foto?id=abc123', { cookie: K }); ok((await r.json()).d === FOTO, 'Besucher bekommt Fotos');
r = await ruf('/api/freigabe/doku?id=eabcd1', { cookie: K }); ok((await r.text()).includes('Meine Doku') && /json/.test(r.headers.get('content-type')) && r.headers.get('x-content-type-options') === 'nosniff', 'Besucher bekommt eigene Lerndokus (als Daten, nie als Seite)');
r = await ruf('/pflanzenwerk/liste.json', { cookie: K }); ok(r.status === 200, 'Besucher bekommt die Lerndokus der Seite');
// nur lesen: Besucher kann nichts senden
ok((await ruf('/api/freigabe/stand', { m: 'POST', body: { data: { 'pk:lists': '[]' } }, cookie: K })).status === 403, 'Besucher kann den Stand nicht ändern');
ok((await ruf('/api/freigabe', { m: 'POST', body: { was: 'weg' }, cookie: K })).status === 403, 'Besucher kann den Code nicht löschen');
// fremde Webseite
const fremd = await W.default.fetch(new Request(B + '/api/freigabe/ansehen', { method: 'POST', headers: { origin: 'https://boese.example', 'content-type': 'application/json' }, body: JSON.stringify({ code: CODE }) }), env, { waitUntil() {} });
ok(fremd.status === 403, 'fremde Webseiten dürfen den Code nicht prüfen');
// neuer Code macht alten ungültig
r = await ruf('/api/freigabe', { m: 'POST', body: { token: tJ, was: 'neu' } }); const CODE2 = (await r.json()).code;
ok((await ruf('/api/freigabe/daten', { cookie: K })).status === 401, 'neuer Code: alte Besucher sind draussen');
ok(!st.m.has('foto:abc123') && !st.m.has('stand:meta'), 'neuer Code: alter Stand und Fotos sind gelöscht');
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE }, ip: '4.4.4.4' }); ok(r.status === 403 || CODE === CODE2, 'alter Code geht nicht mehr');
// Code löschen
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE2 }, ip: '4.4.4.4' }); const K2 = keks(r);
await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tJ, data: STAND } });
ok((await ruf('/api/freigabe/daten', { cookie: K2 })).status === 200, 'mit neuem Code geht es');
ok((await (await ruf('/api/freigabe', { m: 'POST', body: { token: tJ, was: 'weg' } })).json()).ok, 'Josua löscht den Code');
ok(st.m.size === 0 && st.alarm === null, 'nach dem Löschen ist alles weg');
ok((await ruf('/api/freigabe/daten', { cookie: K2 })).status === 401, 'nach dem Löschen kein Zugang mehr');
ok((await ruf('/pflanzenwerk/liste.json', { cookie: K2 })).status === 404, 'nach dem Löschen keine Lerndokus mehr');
ok(!(await (await ruf('/api/freigabe/stand', { m: 'POST', body: { token: tJ, data: STAND } })).json()).ok, 'ohne Code wird kein Stand gespeichert');
// Ablauf
r = await ruf('/api/freigabe', { m: 'POST', body: { token: tJ, was: 'neu' } }); const CODE3 = (await r.json()).code;
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE3 }, ip: '5.5.5.5' }); const K3 = keks(r);
const c = st.m.get('code'); c.bis = Date.now() - 1000; st.m.set('code', c);
ok((await ruf('/api/freigabe/daten', { cookie: K3 })).status === 401, 'abgelaufener Code: kein Zugang');
ok(st.m.size === 0 || !st.m.has('code'), 'abgelaufener Code wird gelöscht');
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE3 }, ip: '5.5.5.5' }); ok(r.status === 403, 'abgelaufener Code lässt niemanden mehr rein');
// Bremse für alle zusammen
r = await ruf('/api/freigabe', { m: 'POST', body: { token: tJ, was: 'neu' } }); const CODE4 = (await r.json()).code, f4 = CODE4 === '111112' ? '111113' : '111112';
for (let i = 0; i < 60; i++) await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: f4 }, ip: '9.9.' + Math.floor(i / 7) + '.' + i });
r = await ruf('/api/freigabe/ansehen', { m: 'POST', body: { code: CODE4 }, ip: '8.8.8.8' });
ok(r.status === 429, 'nach 60 Fehlversuchen in einer Stunde (verteilt) ist für alle gesperrt');
ok(!fs.readFileSync(datei, 'utf8').includes('console.log(code'), 'Code wird nirgends geloggt');
console.log(fehler ? fehler + ' FEHLER' : 'ALLE OK'); process.exit(fehler ? 1 : 0);
