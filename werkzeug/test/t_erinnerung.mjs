// Test: Lern-Erinnerung (Web Push). Server: Schlüssel, Anmelden, richtige Zeit, nie doppelt, Unterschrift gültig, nur echte Push-Dienste.
// Service Worker: Text aus dem Gerätespeicher, Antippen öffnet das Auffrischen.   node werkzeug/test/t_erinnerung.mjs
import fs from 'fs';
import vm from 'vm';
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
let jetzt = Date.parse('2026-12-22T10:00:00Z'); Date.now = () => jetzt;   // 11:00 in der Schweiz
const ctx = neuesCtx(), d = new W.FotoGedaechtnis(ctx, {}); d.setze('aufgeraeumt', '2');
const env = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d } }, O = 'https://josua-eicher.pflanzenwerk.workers.dev';
const api = async (b, h = {}) => { const r = await W.default.fetch(new Request(O + '/api/erinnerung', b ? { method: 'POST', headers: { 'content-type': 'application/json', origin: O, 'sec-fetch-site': 'same-origin', ...h }, body: typeof b === 'string' ? b : JSON.stringify(b) } : { headers: { 'sec-fetch-site': 'same-origin' } }), env, { waitUntil() {} }); return { s: r.status, j: await r.json().catch(() => null) }; };
const E = 'https://fcm.googleapis.com/fcm/send/abc:DEF-123_x', un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let post = [], antwort = 201; globalThis.fetch = async (u, o) => { post.push({ u: String(u), o }); return new Response(null, { status: antwort }); };

const k1 = await api(), k2 = await api();
ok(k1.s === 200 && un(k1.j.k).length === 65 && k1.j.k === k2.j.k, 'öffentlicher Schlüssel: 65 Bytes, bleibt gleich');
{ const t = await (await W.default.fetch(new Request(O + '/api/fotos-stand?json'), env, { waitUntil() {} })).text(), geheim = d.json('vapid', {}).jwk.d;
  ok(geheim.length > 40 && !t.includes(geheim) && !/vapid|jwk/.test(t) && !JSON.stringify(k1.j).includes(geheim), 'privater Schlüssel steht in keiner Antwort'); }
for (const e of ['http://fcm.googleapis.com/x', 'https://boese.example/x', 'https://fcm.googleapis.com.boese.example/x', 'https://localhost/x', 'https://fcm.googleapis.com@boese.example/x', '']) ok((await api({ e, an: true, zeit: 1080 })).s === 400, 'fremde Adresse abgelehnt: ' + (e || '(leer)'));
ok((await api({ e: E, an: true, zeit: 60 })).s === 400 && (await api({ e: E, an: true, zeit: '1080' })).s === 400 && (await api('kein json')).s === 400, 'unsinnige Zeit und kaputte Anfrage abgelehnt');
ok((await api({ e: E, an: true, zeit: 1080 }, { origin: 'https://boese.example', 'sec-fetch-site': 'cross-site' })).s === 403, 'fremde Webseite darf nicht');
ok((await api({ e: E, an: true, zeit: 1080 })).j.ok && post.length === 0, '18:00 eingeschaltet, noch nichts verschickt');
ok(await d.erinnern() === 0, '11:00: noch nicht');
jetzt = Date.parse('2026-12-22T16:59:00Z'); ok(await d.erinnern() === 0, '17:59: noch nicht');
jetzt = Date.parse('2026-12-22T17:00:00Z');
await W.default.scheduled({ cron: '* 4-20 * * *' }, env, { waitUntil() {} });
const push = post.filter(x => x.u === E);
ok(push.length === 1 && push[0].o.method === 'POST' && !push[0].o.body && +push[0].o.headers.ttl > 0, '18:00 (Winterzeit): genau eine leere Nachricht vom Cron');
{ const m = /^vapid t=([^,]+), k=(.+)$/.exec(push[0].o.headers.authorization), [h, p, sig] = m[1].split('.'), P = JSON.parse(new TextDecoder().decode(un(p)));
  const key = await crypto.subtle.importKey('raw', un(m[2]), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  ok(m[2] === k1.j.k && await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, un(sig), new TextEncoder().encode(h + '.' + p)), 'Unterschrift passt zum Schlüssel, den der Browser kennt');
  ok(P.aud === 'https://fcm.googleapis.com' && P.exp - jetzt / 1000 <= 86400 && P.exp > jetzt / 1000 && /^https:/.test(P.sub), 'Empfänger, Ablauf (unter 24 Std.) und Absender stimmen'); }
jetzt += 60e3; ok(await d.erinnern() === 0, 'eine Minute später: nicht nochmals');
jetzt = Date.parse('2026-12-23T18:30:00Z'); ok(await d.erinnern() === 0, 'mehr als eine Stunde zu spät: für heute auslassen');
jetzt = Date.parse('2027-07-01T16:00:00Z'); ok(await d.erinnern() === 1, 'Sommerzeit: 18:00 ist 16:00 UTC');
ok((await api({ e: E, an: true, zeit: 720 })).j.ok && await d.erinnern() === 0, 'Zeit geändert auf 12:00 (heute schon vorbei): erst morgen');
ok((await api({ e: E, test: true })).j.ok && (await api({ e: E + 'zz', test: true })).s === 400, 'Probe nur für angemeldete Geräte');
antwort = 410; jetzt = Date.parse('2027-07-02T10:00:00Z'); await d.erinnern();
ok(d.sql.exec('SELECT COUNT(*) AS n FROM erinnerung').one().n === 0, 'Browser hat abgemeldet (410): Gerät gelöscht');
antwort = 201; await api({ e: E, an: true, zeit: 1080 }); ok((await api({ e: E, an: false })).j.ok && d.sql.exec('SELECT COUNT(*) AS n FROM erinnerung').one().n === 0, 'ausschalten löscht das Gerät');
for (let i = 0; i < 60; i++) d.erinnerungSetzen(E + i, 'josua', 1080); ok((await api({ e: E + 'neu', an: true, zeit: 1080 })).s === 429, 'höchstens 60 Geräte');

/* Service Worker beider Seiten */
const N = process.env.NURIA_REPO || '../https-nuria-willi-pflanzenwerk';
for (const datei of ['sw.js', N + '/sw.js']) {
  const L = {}, gezeigt = []; let daten = null, offen = null, fokus = 0, brief = null, fenster = [];
  const sw = { addEventListener: (n, f) => L[n] = f, skipWaiting() {}, clients: { claim() {}, matchAll: async () => fenster, openWindow: async u => { offen = u; } }, registration: { scope: O + '/', showNotification: async (t, o) => gezeigt.push({ t, ...o }) } };
  const caches = { open: async n => ({ match: async () => n === 'pk-erinnerung' && daten ? new Response(JSON.stringify(daten)) : undefined, addAll: async () => {} }), keys: async () => ['pk-fotos', 'pk-erinnerung', 'alt-v1'], delete: async k => geloescht.push(k) }, geloescht = [];
  class D extends Date { constructor(...a) { super(...(a.length ? a : ['2026-12-22T17:00:00Z'])); } }
  vm.runInNewContext(fs.readFileSync(datei, 'utf8').replace(/^﻿/, ''), { self: sw, caches, location: { origin: O }, URL, Response, Promise, Date: D, fetch: async () => new Response(''), setTimeout, clearTimeout, console });
  const los = async (n, e = {}) => { let p = null; L[n]({ waitUntil: x => { p = x; }, ...e }); await p; };
  await los('activate'); ok(geloescht.join() === 'alt-v1', datei + ': neue Version behält Fotos und Erinnerung');
  await los('push'); ok(gezeigt.at(-1).body === 'Fünf Minuten üben reichen schon.', datei + ': ohne Zahlen ein allgemeiner Text');
  daten = { dran: { '2026-12-22': 12, '2026-12-23': 14 }, geuebt: '' }; await los('push'); ok(gezeigt.at(-1).body === '12 Pflanzen sind heute wieder dran.', datei + ': nennt die Zahl von heute');
  daten = { dran: { '2026-12-20': 1 }, geuebt: '' }; await los('push'); ok(gezeigt.at(-1).body === '1 Pflanze ist heute wieder dran.', datei + ': Seite länger nicht offen: letzte bekannte Zahl, Einzahl richtig');
  daten = { dran: { '2026-12-22': 0 }, geuebt: '2026-12-22' }; await los('push'); ok(/schon geübt/.test(gezeigt.at(-1).body), datei + ': heute schon geübt');
  daten = { dran: { '2026-12-22': 3 }, geuebt: '', serie: { n: 12, bis: '2026-12-21' } }; await los('push'); ok(gezeigt.at(-1).body === 'Du hast 12 Tage am Stück gelernt. Üb heute kurz, dann geht die Serie weiter. 3 Pflanzen sind wieder dran.', datei + ': gestern gelernt, heute noch nicht: Serie retten');
  daten = { dran: {}, geuebt: '', serie: { n: 12, bis: '2026-12-20' } }; await los('push'); ok(!/am Stück/.test(gezeigt.at(-1).body), datei + ': Serie schon vorbei: kein falscher Alarm');
  daten = { dran: {}, geuebt: '', serie: { n: 1, bis: '2026-12-21' } }; await los('push'); ok(!/am Stück/.test(gezeigt.at(-1).body), datei + ': ein einzelner Tag ist noch keine Serie');
  daten = { dran: {}, geuebt: '2026-12-22', serie: { n: 13, bis: '2026-12-22' } }; await los('push'); ok(/schon geübt/.test(gezeigt.at(-1).body), datei + ': heute gelernt: Serie ist sicher');
  await los('notificationclick', { notification: { close() {} } }); ok(offen === './#auffrischen', datei + ': Antippen öffnet das Auffrischen');
  offen = null; fenster = [{ url: O + '/', postMessage: x => { brief = x; }, focus: async () => { fokus++; } }];
  await los('notificationclick', { notification: { close() {} } }); ok(!offen && fokus === 1 && brief.auffrischen === 1, datei + ': ist die Seite schon offen, wird sie gezeigt');
}
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
