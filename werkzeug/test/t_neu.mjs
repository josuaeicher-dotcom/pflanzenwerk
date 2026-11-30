// Test: «Fotos neu prüfen» (Knopf auf der Lernseite), GitHub Models weg, ein abgelehntes Foto pausiert eine KI nicht 10 Minuten
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
import fs from 'fs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const U = i => `https://upload.wikimedia.org/wikipedia/commons/a/ab/N${i}.jpg`;
const d = new W.FotoGedaechtnis(neuesCtx(), {});
d.merke(U(1), { k: 'blatt', q: 3, von: 'cf' }); d.merke(U(2), { k: 'bluete', q: 3, von: 'cf' }); d.merke(U(3), { k: 'pflanze', q: 3, von: 'cf' });
let r = await d.neuPruefen({ la: 'Acer campestre', u: [U(1), U(2), 'https://evil.example/x.jpg'] });
ok(r.geloescht === 2, 'zwei gemerkte Urteile gelöscht, fremde Adresse ignoriert');
const m = d.lies([U(1), U(2), U(3)]);
ok(!m.has(U(1)) && !m.has(U(2)) && m.has(U(3)), 'nur die gewählten Fotos vergessen');
for (let i = 0; i < 9; i++) await d.neuPruefen({ la: 'Acer campestre', u: [U(9)] });
r = await d.neuPruefen({ la: 'Acer campestre', u: [U(3)] });
ok(r.limit === true && d.lies([U(3)]).has(U(3)), 'höchstens 10 Mal pro Tag');
const env = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d } };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
let res = await W.default.fetch(new Request(O + '/api/fotos-neu', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' }), env, { waitUntil() {} });
ok(res.status === 403, 'fremde Seite darf nicht neu prüfen lassen');
res = await W.default.fetch(new Request(O + '/api/fotos-neu', { method: 'POST', headers: { origin: O, 'content-type': 'application/json' }, body: JSON.stringify({ la: 'Acer campestre', u: [U(3)] }) }), env, { waitUntil() {} });
ok(res.status === 429, 'Route: Tagesgrenze → 429');
const src = fs.readFileSync('worker.js', 'utf8');
ok(!/GitHub Models|GITHUB_MODELS_TOKEN|id: "github"/.test(src), 'GitHub Models ganz entfernt');
const seite = fs.readFileSync('index.html', 'utf8');
ok(/data-wkneu/.test(seite) && /\/api\/fotos-neu/.test(seite), 'Knopf «Fotos neu prüfen» auf der Lernseite');
/* ein Foto, das eine KI ablehnt (400/413/422), pausiert sie nur kurz */
const e = new W.FotoGedaechtnis(neuesCtx(), { MISTRAL_API_KEY: 'm' });
const f0 = globalThis.fetch; globalThis.fetch = async () => new Response('{"message":"Invalid image"}', { status: 422 });
const T = Date.now(); await e.kiRuf(W.KI_LISTE ? W.KI_LISTE.find(k => k.id === 'mistral') : { id: 'mistral', name: 'Mistral', url: 'https://api.mistral.ai/v1/chat/completions', secret: 'MISTRAL_API_KEY', bild: 'm', text: 'm' }, 'x', 'data:image/jpeg;base64,AA', 20);
globalThis.fetch = f0;
const p = e.kiPause('mistral') - T;
ok(p > 0 && p <= 2 * 60e3, 'abgelehntes Foto: Mistral nur ca. 1 Minute Pause (' + Math.round(p / 1e3) + ' s)');
ok(/422/.test(e.kiStand('mistral').grund), 'Grund nennt den Fehlercode 422');
{ const html = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} })).text(); ok(!/So richtest du die Schlüssel ein/.test(html), 'Schlüssel-Anleitung von der Übersicht entfernt'); ok(/So arbeiten die KIs zusammen/.test(html) && /zwei dasselbe sagen/.test(html) && /Groq → Mistral/.test(html), 'Übersicht erklärt die Zusammenarbeit und die Reihenfolge'); }
{ /* nicht erreichbar: echter Grund steht da; eigenes Teilanfragen-Limit pausiert die KI nicht */
  const g = new W.FotoGedaechtnis(neuesCtx(), { GROQ_API_KEY: 'g' }), f1 = globalThis.fetch, gq = { id: 'groq', name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', secret: 'GROQ_API_KEY', bild: 'b', text: 't' };
  globalThis.fetch = async () => { throw new Error('Too many subrequests.'); };
  const T2 = Date.now(); await g.kiRuf(gq, 'x', 'data:image/jpeg;base64,AA', 20); globalThis.fetch = f1;
  ok(/Too many subrequests/.test(g.kiStand('groq').grund), 'Grund nennt die echte Ursache');
  ok(g.kiPause('groq') - T2 < 1000, 'Teilanfragen-Limit: Groq wird nicht pausiert');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
