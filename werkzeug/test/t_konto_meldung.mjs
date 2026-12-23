// Test: Lernseite meldet Probleme beim Speichern ins Konto an den Worker, die KI-Übersicht zeigt sie.
// Nur Code und kurzer, bereinigter Text; fremde Herkunft und Unsinn werden abgelehnt. Aufruf im Josua-Repo nach dem Bauen.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
delete globalThis.caches;
const d = new W.FotoGedaechtnis(neuesCtx(), {});
let jetzt = Date.UTC(2026, 11, 21, 6, 30);
d.jetzt = () => jetzt; Date.now = () => jetzt;   /* die Übersicht rechnet mit der gleichen Uhr */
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
ok(m.length === 1 && d.json('konto_ok', {}).nuria === jetzt, 'Nuria (KONTO_DOK «pflanzen»): «ok» ohne Fehler davor merkt nur die Zeit');
await melde({ s: 'josua', a: 'up', c: 'ok' }); m = d.json('konto_meld', []);
ok(m.length === 2 && m[1].c === 'ok' && d.json('konto_ok', {}).josua === jetzt, 'Josua: «ok» nach einem Fehler steht in der Liste');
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
ok(/Josua: Das Speichern klappt nicht: permission-denied/.test(h) && !/Nuria: Das Speichern klappt nicht/.test(h), 'KI-Übersicht nennt den offenen Fehler, nur bei Josua');
ok(/data-k="konto">[\s\S]{0,120}Problem/.test(h), 'Kachel «Speichern ins Konto»: Problem');
ok(/data-k="konto">[\s\S]{0,160}Josua, zuletzt (?:gestern |morgen )?\d\d?:\d\d\sUhr/.test(h), 'Kachel sagt, wann das Problem war');
{ /* Fehler von gestern, seither hat niemand mehr angemeldet gelernt: das ist kein laufendes Problem */
  const t0 = jetzt; jetzt += 20 * 36e5; d.standZuletzt = null;
  const g = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} })).text(), k = (/data-k="konto">([\s\S]*?)<\/div>/.exec(g) || [])[1] || '';
  ok(!/Problem/.test(k) && /offen/.test(k) && /Josua, zuletzt gestern \d\d?:\d\d\sUhr/.test(k) && !/kpi warn" data-k="konto"/.test(g), 'alter Fehler ohne neuen Versuch: «offen» statt «Problem»: ' + k.replace(/<[^>]+>/g, ' ').trim());
  ok(/seither hat niemand mehr angemeldet gelernt/.test(g), 'Karte erklärt, warum es offen ist');
  jetzt = t0; }
/* klappt es danach wieder, ist der Fehler nicht mehr offen */
jetzt += 61e3; await melde({ s: 'josua', a: 'up', c: 'ok' }); d.standZuletzt = null;
{ const g = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} })).text();
  ok(/Klappt\. Zuletzt gespeichert: Josua /.test(g) && /data-k="konto">[\s\S]{0,120}klappt/.test(g), 'nach «ok»: klappt, mit Zeit des letzten Speicherns'); }
ok(!/<script>alert/.test(h), 'nichts Ungeprüftes auf der Seite');
jetzt += 15 * 864e5; d.standZuletzt = null;
r = await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} });
ok(/Klappt\. Zuletzt gespeichert: /.test(await r.text()), 'nach 14 Tagen: alte Fehler weg, letzter Erfolg steht da');
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
