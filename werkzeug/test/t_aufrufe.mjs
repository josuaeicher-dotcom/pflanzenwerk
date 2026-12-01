// Test: Seitenaufrufe von Josuas und Nurias Seite zählen (gemeinsames Gedächtnis) und in der KI-Übersicht zeigen.
// Gezählt werden nur Aufrufe der Seite selber (nicht Bilder, nicht Bots). Besucher pro Tag über ein kleines Cookie (nur das Datum).
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
const d = new W.FotoGedaechtnis(neuesCtx(), {});
const warte = [];
const env = { ASSETS: { fetch: async () => new Response('<html>Seite</html>', { headers: { 'content-type': 'text/html' } }) }, FOTOS: { idFromName: n => n, get: () => d }, AI: { run: async () => { throw new Error('x'); } } };
const ctx = { waitUntil: p => warte.push(p) };
const seite = (pfad, h = {}) => W.default.fetch(new Request(O + pfad, { headers: { 'sec-fetch-dest': 'document', accept: 'text/html', 'user-agent': 'Mozilla/5.0 Chrome', ...h } }), env, ctx);
const fertig = async () => { await Promise.all(warte.splice(0)); };

let r = await seite('/');
await fertig();
ok(r.status === 200 && (await r.text()).includes('Seite'), 'Seite wird normal ausgeliefert');
const keks = r.headers.get('set-cookie') || '';
ok(/pkb=\d{4}-\d{2}-\d{2}/.test(keks) && /Max-Age/i.test(keks) && /SameSite=Lax/i.test(keks), 'Cookie mit dem Datum gesetzt');
await seite('/index.html', { cookie: keks.split(';')[0] }); await fertig();
await seite('/', { 'user-agent': 'Googlebot/2.1' }); await fertig();
await seite('/sw.js', { 'sec-fetch-dest': 'script', accept: '*/*' }); await fertig();
await seite('/pflanzenwerk/topfen/b1.jpg', { 'sec-fetch-dest': 'image', accept: 'image/*' }); await fertig();
// mit Offline-Speicher (Service Worker) kommt die Seite als «empty», aber mit Accept text/html
await seite('/', { 'sec-fetch-dest': 'empty', accept: 'text/html,application/xhtml+xml,*/*;q=0.8', cookie: keks.split(';')[0] }); await fertig();
await seite('/', { 'sec-fetch-dest': 'empty', accept: '*/*' }); await fertig();
let s = await d.stand();
const a = s.aufrufe || {};
ok(a.heute && a.heute.josua === 3 && a.heute.josua_b === 1, 'Josua heute: 3 Aufrufe (auch über den Offline-Speicher), 1 Besucher (Bot, Bilder und Skripte zählen nicht)');
ok(a.total && a.total.josua === 3 && a.seit, 'Gesamt gezählt, mit Startdatum');
await d.aufruf('nuria', true); await d.aufruf('xyz', true);
s = await d.stand();
ok(s.aufrufe.heute.nuria === 1 && s.aufrufe.heute.nuria_b === 1 && !('xyz' in s.aufrufe.heute), 'Nuria eigener Zähler, unbekannte Seite ignoriert');
const html = W.standSeite ? W.standSeite(s, Date.now(), null) : '';
const html2 = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, ctx)).text();
ok(/Seitenaufrufe/.test(html2) && /Josua/.test(html2) && /Nuria/.test(html2), 'KI-Übersicht zeigt die Seitenaufrufe');
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
