// Test: Konto-Speicher (/api/konto, Durable Object «Konto»). Nur mit gültiger Anmeldung, jedes Konto für sich, Fassungen gegen gleichzeitiges Schreiben,
// grosse Dokumente in Teilen, Grenzen pro Dokument, Konto, Tag und Anzahl Konten, alles löschen. Aufruf im Josua-Repo: node werkzeug/test/t_konto_dienst.mjs [worker.js]
import fs from 'fs';
import zlib from 'zlib';
import { ladeWorker } from './lade_worker.mjs';
const datei = process.argv[2] || 'worker.js', src = fs.readFileSync(datei, 'utf8');
const UID = (src.match(/PW_BESITZER = \["([^"]+)"\]/) || [])[1];
const W = await ladeWorker(datei);
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok ' : 'FAIL ') + t); if (!b) fehler++; };
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
let google = true; const echt = globalThis.fetch;
globalThis.fetch = async (u, o) => { if (!String(u).includes('securetoken@system')) return echt(u, o); if (!google) throw new Error('Netz weg'); return Response.json({ keys: [jwk] }); };
const b64 = x => Buffer.from(x).toString('base64url');
const token = async (sub, ext = {}, kid = 'k1') => { const j = Math.floor(Date.now() / 1000);
  const k = b64(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })), d = b64(JSON.stringify({ iss: 'https://securetoken.google.com/pflanzenwerk-2e630', aud: 'pflanzenwerk-2e630', sub, iat: j, exp: j + 3600, ...ext }));
  return k + '.' + d + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(k + '.' + d)))); };
/* nachgebauter Speicher eines Durable Objects, mit den Grenzen von Cloudflare (2 MB pro Wert, 128 Schlüssel pro Aufruf) */
function speicher() {
  const m = new Map(), gross = v => v && v.byteLength != null ? v.byteLength : JSON.stringify(v).length;
  return { m, async get(k) { if (Array.isArray(k)) { if (k.length > 128) throw new Error('mehr als 128 Schlüssel'); return new Map(k.filter(x => m.has(x)).map(x => [x, structuredClone(m.get(x))])); } return m.has(k) ? structuredClone(m.get(k)) : undefined; },
    async put(k, v) { const E = typeof k === 'object' ? Object.entries(k) : [[k, v]]; if (E.length > 128) throw new Error('mehr als 128 Schlüssel');
      for (const [a, b] of E) { if (gross(b) + a.length > 2097152) throw new Error('Wert zu gross: ' + a + ' ' + gross(b)); m.set(a, structuredClone(b)); } },
    async delete(k) { for (const x of Array.isArray(k) ? k : [k]) m.delete(x); return true; }, async deleteAll() { m.clear(); } };
}
const INST = new Map(), hol = n => { if (!INST.has(n)) { const s = speicher(); INST.set(n, { s, o: new W.Konto({ storage: s }, {}) }); } return INST.get(n); };
const env = { KONTO: { idFromName: n => n, get: n => hol(n).o }, KI_BREMSE: { limit: async () => ({ success: false }) } };
const B = 'https://josua-eicher.pflanzenwerk.workers.dev';
const ruf = (m, k, { tok, body, h = {}, e = env, mehr = '' } = {}) => W.default.fetch(new Request(B + '/api/konto?k=' + encodeURIComponent(k) + mehr, { method: m, headers: { 'sec-fetch-site': 'same-origin', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...h }, ...(body !== undefined ? { body } : {}) }), e, { waitUntil() {} });
const code = async r => (await r.clone().json().catch(() => ({}))).code, K = 'daten/josua', t1 = await token('anna1'), t2 = await token('beat2'), tJ = await token(UID);

let r = await ruf('GET', K); ok(r.status === 401 && await code(r) === 'unauthenticated', 'ohne Anmeldung: 401');
r = await ruf('GET', K, { tok: 'a.b.c' }); ok(r.status === 401, 'kaputter Schlüssel: 401');
r = await ruf('GET', K, { tok: await token('anna1', { aud: 'anderes-projekt' }) }); ok(r.status === 401, 'Schlüssel eines anderen Projekts: 401');
r = await ruf('GET', K, { tok: await token('anna1', { exp: 1000 }) }); ok(r.status === 401, 'abgelaufener Schlüssel: 401');
r = await ruf('GET', K, { tok: t1.slice(0, -6) + 'AAAAAA' }); ok(r.status === 401, 'gefälschte Unterschrift: 401');
r = await ruf('GET', K, { tok: await token('../x') }); ok(r.status === 401, 'komische Konto-Kennung: 401');
r = await ruf('GET', K, { tok: t1, h: { 'sec-fetch-site': 'cross-site', origin: 'https://boese.example' } }); ok(r.status === 403, 'fremde Webseite: 403');
ok(![...INST.keys()].length, 'bis hierher wurde kein Speicher angelegt');
r = await ruf('GET', K, { tok: t1 }); ok(r.status === 404 && (await r.clone().json()).leer === true && r.headers.get('cache-control') === 'no-store', 'neues Konto: leer');

const D1 = JSON.stringify({ data: { 'pk:lists': '[{"name":"Prüfung Mai – Stauden"}]' }, t: 5 }), G1 = zlib.gzipSync(D1);
r = await ruf('PUT', K, { tok: t1, body: G1, h: { 'x-z': '1', 'x-wenn': '0' } }); const v1 = (await r.json()).v; ok(r.status === 200 && v1 > 0, 'erster Stand gespeichert (trotz KI-Bremse), Fassung ' + v1);
r = await ruf('GET', K, { tok: t1 }); ok(r.status === 200 && r.headers.get('x-z') === '1' && +r.headers.get('x-v') === v1 && r.headers.get('cache-control') === 'no-store' && zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString() === D1, 'gleich wieder da, mit Umlauten');
r = await ruf('GET', K, { tok: t1, mehr: '&auf=1' }); ok(r.headers.get('x-z') === '0' && await r.text() === D1, 'alte Browser bekommen es ausgepackt');
r = await ruf('GET', K, { tok: t2 }); ok(r.status === 404, 'ein anderes Konto sieht nichts davon');
r = await ruf('PUT', K, { tok: t1, body: 'zwei', h: { 'x-wenn': '0' } }); ok(r.status === 409 && await code(r) === 'aborted', 'zwei Geräte gleichzeitig (gibt es schon): 409');
r = await ruf('PUT', K, { tok: t1, body: '{"t":6}', h: { 'x-wenn': String(v1) } }); const v2 = (await r.json()).v; ok(r.status === 200 && v2 > v1, 'mit der richtigen Fassung geht es: ' + v2);
r = await ruf('PUT', K, { tok: t1, body: '{"t":7}', h: { 'x-wenn': String(v1) } }); ok(r.status === 409, 'mit der alten Fassung nicht mehr');
r = await ruf('GET', K, { tok: t1 }); ok(await r.text() === '{"t":6}' && r.headers.get('x-z') === '0', 'das zweite Gerät hat nichts überschrieben');
r = await ruf('DELETE', K, { tok: t1 }); r = await ruf('PUT', K, { tok: t1, body: '{"t":8}', h: { 'x-wenn': '0' } }); ok(r.status === 200 && (await r.json()).v > v2, 'gelöscht und neu angelegt: Fassungen wiederholen sich nie');
for (const k of ['', '../x', 'daten/', 'nutzer/anna1/daten/josua', 'daten/a/b', 'fotos/x y', 'pwdocs/a/teile/x', 'd:x', 'daten/' + 'x'.repeat(200)]) { r = await ruf('GET', k, { tok: t1 }); if (r.status !== 400) ok(false, 'Pfad «' + k.slice(0, 30) + '» muss abgelehnt werden: ' + r.status); }
for (const k of ['daten/josua-v-1797966952155', 'daten/pflanzen-versionen', 'fotos/' + 'a1'.repeat(16), 'pwdocs/vegetative-vermehrung', 'pwdocs/v~e1ab2~1797966952155/teile/14', 'pwdocs/titel-e1ab2', 'pwdocs/vi~topfen']) { r = await ruf('PUT', k, { tok: t1, body: '{}' }); if (r.status !== 200) ok(false, 'Pfad «' + k + '» muss gehen: ' + r.status); }
ok(true, 'Pfade geprüft');

const ST = hol('ko-anna1').s, teile = k => [...ST.m.keys()].filter(x => x.startsWith('t:' + k + ':')).length;
const gross = Buffer.alloc(4200000, 7); r = await ruf('PUT', 'fotos/gross', { tok: t1, body: gross }); ok(r.status === 200 && teile('fotos/gross') === 3, 'grosses Dokument in 3 Teilen');
r = await ruf('GET', 'fotos/gross', { tok: t1 }); ok(Buffer.from(await r.arrayBuffer()).equals(gross), 'und richtig wieder zusammengesetzt');
r = await ruf('PUT', 'fotos/gross', { tok: t1, body: 'klein' }); ok(teile('fotos/gross') === 1, 'wird es kleiner, bleiben keine alten Teile liegen');
const S = () => ST.m.get('summe'), istB = () => [...ST.m].filter(([k]) => k.startsWith('t:')).reduce((a, [, v]) => a + v.byteLength, 0), istN = () => [...ST.m.keys()].filter(k => k.startsWith('d:')).length;
ok(S().b === istB() && S().n === istN(), 'Belegung stimmt: ' + S().b + ' Bytes in ' + S().n + ' Dokumenten');
await ruf('DELETE', 'fotos/gross', { tok: t1 }); ok(S().b === istB() && S().n === istN() && teile('fotos/gross') === 0, 'auch nach dem Löschen');
r = await ruf('PUT', 'fotos/riesig', { tok: t1, body: Buffer.alloc(13e6) }); ok(r.status === 413 && await code(r) === 'invalid-argument', 'zu grosses Dokument: 413');
r = await ruf('PUT', 'fotos/leer', { tok: t1, body: '' }); ok(r.status === 400, 'leerer Inhalt: 400');
ST.m.set('summe', { ...S(), b: 149e6 }); r = await ruf('PUT', 'fotos/nochmal', { tok: t1, body: Buffer.alloc(2e6) }); ok(r.status === 507 && await code(r) === 'resource-exhausted', 'Konto voll: 507');
r = await ruf('PUT', K, { tok: t1, body: '{"t":9}' }); ok(r.status === 200, 'kleiner werden geht auch im vollen Konto');
await ruf('PUT', K, { tok: tJ, body: '{}' }); const SJ = hol('ko-' + UID).s; SJ.m.set('summe', { ...SJ.m.get('summe'), b: 149e6 }); r = await ruf('PUT', 'fotos/x', { tok: tJ, body: Buffer.alloc(2e6) }); ok(r.status === 200, 'Josuas Konto darf mehr (Lerndokus mit Bildern)');
ST.m.set('summe', { ...S(), b: 100, w: 6000 }); r = await ruf('PUT', K, { tok: t1, body: '{"t":10}' }); ok(r.status === 429 && await code(r) === 'resource-exhausted', 'zu viele Änderungen an einem Tag: 429');
ST.m.set('summe', { ...S(), tag: '2020-01-01' }); r = await ruf('PUT', K, { tok: t1, body: '{"t":11}' }); ok(r.status === 200 && S().w === 1, 'am nächsten Tag geht es wieder');

google = false; const W2 = await ladeWorker(datei); r = await W2.default.fetch(new Request(B + '/api/konto?k=' + K, { headers: { authorization: 'Bearer ' + t1 } }), { KONTO: env.KONTO }, { waitUntil() {} }); ok(r.status === 503 && await code(r) === 'unavailable', 'Google-Schlüssel nicht erreichbar: 503 (nicht «abgemeldet»)'); google = true;
r = await ruf('GET', K, { tok: t1, e: {} }); ok(r.status === 503, 'ohne Speicher-Anbindung: 503');
r = await ruf('PATCH', K, { tok: t1, body: 'x' }); ok(r.status === 405, 'andere Methoden: 405');

const VZ = hol('verzeichnis').s; ok(Object.keys(VZ.m.get('leute')).length === 2 && !JSON.stringify([...VZ.m]).includes('anna1'), 'Verzeichnis zählt die Konten, ohne ihre Kennung zu speichern');
VZ.m.set('leute', Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['x' + i, 1]))); r = await ruf('PUT', K, { tok: t2, body: '{}' }); ok(r.status === 507 && ![...hol('ko-beat2').s.m.keys()].length, 'mehr als 25 Konten: neues wird abgelehnt und legt nichts an');
r = await ruf('PUT', K, { tok: t1, body: '{"t":12}' }); ok(r.status === 200, 'bestehende Konten gehen weiter');
hol('ko-' + UID).s.m.clear(); r = await ruf('PUT', K, { tok: tJ, body: '{}' }); ok(r.status === 200, 'Josuas eigenes Konto kommt immer hinein, auch wenn alle Plätze belegt sind');
r = await ruf('DELETE', '*', { tok: t1 }); ok(r.status === 200 && !ST.m.size, 'Konto löschen: alles weg');
r = await ruf('GET', K, { tok: t1 }); ok(r.status === 404 && (await r.json()).leer, 'danach wieder leer');
console.log(fehler ? fehler + ' FEHLER' : 'ALLE OK'); process.exit(fehler ? 1 : 0);
