// Test: Lernseite meldet Probleme beim Speichern ins Konto an den Worker, die KI-Übersicht zeigt sie.
// Nur Code und kurzer, bereinigter Text; fremde Herkunft und Unsinn werden abgelehnt. Aufruf im Josua-Repo nach dem Bauen.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
delete globalThis.caches;
const d = new W.FotoGedaechtnis(neuesCtx(), {});
let jetzt = Date.UTC(2026, 11, 21, 6, 30);
d.jetzt = () => jetzt;
const env = { ASSETS: { fetch: async () => new Response('asset') }, FOTOS: { idFromName: n => n, get: () => d } };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
const melde = (b, h = { origin: O }) => W.default.fetch(new Request(O + '/api/konto-meldung', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }), env, { waitUntil() {} });

let r = await melde({ s: 'josua', a: 'up', c: 'permission-denied', m: 'Missing or insufficient permissions. nutzer/AbC123uid/daten/josua a.b@test.ch', on: true });
ok(r.status === 204, 'Meldung angenommen (204)');
let m = d.json('konto_meld', []);
ok(m.length === 1 && m[0].c === 'permission-denied' && m[0].s === 'josua', 'Meldung gespeichert');
ok(!/AbC123uid/.test(m[0].m) && !/test\.ch/.test(m[0].m), 'Benutzer-ID und E-Mail sind entfernt: ' + m[0].m);
r = await melde({ s: 'josua', a: 'up', c: 'permission-denied', m: 'nochmals' });
ok(d.json('konto_meld', []).length === 1, 'gleiche Meldung innerhalb einer Minute: nicht doppelt');
jetzt += 5 * 60e3;
r = await melde({ s: 'pflanzen', a: 'first', c: 'ok' });
m = d.json('konto_meld', []);
ok(m.length === 2 && m[1].s === 'nuria' && m[1].c === 'ok', 'Nuria (KONTO_DOK «pflanzen») wird als «nuria» gespeichert, «ok» auch');
r = await melde({ s: 'josua', a: 'up', c: 'permission-denied' }, { origin: 'https://evil.example' });
ok(r.status === 403, 'fremde Herkunft: 403');
r = await melde({ s: 'jemand', a: 'up', c: 'x' });
ok(r.status === 400, 'unbekannte Seite: 400');
r = await melde({ s: 'josua', a: 'up', c: '<script>alert(1)</script>' });
ok(r.status === 400, 'Unsinn als Code: 400');
for (let i = 0; i < 50; i++) { jetzt += 61e3; await melde({ s: 'josua', a: 'down', c: 'unavailable', m: 'x' + i }); }
ok(d.json('konto_meld', []).length === 40, 'höchstens die letzten 40 Meldungen');
/* KI-Übersicht zeigt den letzten Stand */
jetzt += 61e3; await melde({ s: 'josua', a: 'up', c: 'permission-denied', m: 'Missing or insufficient permissions.' });
d.standZuletzt = null;
r = await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} });
const h = await r.text();
ok(/id="konto-abgleich"/.test(h) && /Speichern ins Konto/.test(h), 'KI-Übersicht hat die Karte «Speichern ins Konto»');
ok(/Zuletzt hat das Speichern nicht geklappt: permission-denied/.test(h), 'KI-Übersicht nennt den letzten Fehler');
ok(!/<script>alert/.test(h), 'nichts Ungeprüftes auf der Seite');
jetzt += 15 * 864e5; d.standZuletzt = null;
r = await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} });
ok(/Keine Probleme beim Speichern ins Konto/.test(await r.text()), 'nach 14 Tagen ohne Meldung: «Keine Probleme»');
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
