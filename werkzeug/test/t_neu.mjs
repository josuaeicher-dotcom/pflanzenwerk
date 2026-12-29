// Test: «Fotos neu prüfen» (Knopf auf der Lernseite), GitHub Models weg, ein abgelehntes Foto pausiert eine KI nicht 10 Minuten
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
import fs from 'fs';
const W = await ladeWorker('worker.js', true);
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
const e = new W.FotoGedaechtnis(neuesCtx(), { CHEAPLLM_API_KEY: 'm' });
const f0 = globalThis.fetch; globalThis.fetch = async () => new Response('{"message":"Invalid image"}', { status: 422 });
const T = Date.now(); await e.kiRuf(W.KI_LISTE ? W.KI_LISTE.find(k => k.id === 'cheapllm') : { id: 'cheapllm', name: 'CheapLLM', url: 'https://api.mistral.ai/v1/chat/completions', secret: 'CHEAPLLM_API_KEY', bild: 'm', text: 'm' }, 'x', 'data:image/jpeg;base64,AA', 20);
globalThis.fetch = f0;
const p = e.kiPause('cheapllm') - T;
ok(p > 0 && p <= 2 * 60e3, 'abgelehntes Foto: CheapLLM nur ca. 1 Minute Pause (' + Math.round(p / 1e3) + ' s)');
ok(/422/.test(e.kiStand('cheapllm').grund), 'Grund nennt den Fehlercode 422');
{ const html = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} })).text(); ok(!/So richtest du die Schlüssel ein/.test(html), 'Schlüssel-Anleitung von der Übersicht entfernt'); ok(/So entscheiden die KIs/.test(html) && /Zwei müssen einig sein/.test(html) && /Groq → Z\.ai/.test(html), 'Übersicht erklärt die Zusammenarbeit und die Reihenfolge'); }
{ /* nicht erreichbar: echter Grund steht da; eigenes Teilanfragen-Limit pausiert die KI nicht */
  const g = new W.FotoGedaechtnis(neuesCtx(), { GROQ_API_KEY: 'g' }), f1 = globalThis.fetch, gq = { id: 'groq', name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', secret: 'GROQ_API_KEY', bild: 'b', text: 't' };
  globalThis.fetch = async () => { throw new Error('Too many subrequests.'); };
  const T2 = Date.now(); await g.kiRuf(gq, 'x', 'data:image/jpeg;base64,AA', 20); globalThis.fetch = f1;
  ok(/Too many subrequests/.test(g.kiStand('groq').grund), 'Grund nennt die echte Ursache');
  ok(g.kiPause('groq') - T2 < 1000, 'Teilanfragen-Limit: Groq wird nicht pausiert');
}
{ /* echte Fehler von heute Morgen */
  const f2 = globalThis.fetch, mk = (id, sec, env) => ({ d: new W.FotoGedaechtnis(neuesCtx(), env), ki: { id, name: id, url: 'https://x.example/v1', secret: sec, bild: 'b', text: 't' } });
  let seen = null; globalThis.fetch = async (u, o) => { seen = o.headers.authorization; return Response.json({ choices: [{ message: { content: 'LEAF' } }] }); };
  let t = mk('groq', 'GROQ_API_KEY', { GROQ_API_KEY: '  "gsk_abc"\n' }); const a = await t.d.kiRuf(t.ki, 'x', 'data:image/jpeg;base64,AA', 20);
  ok(a && seen === 'Bearer gsk_abc', 'Schlüssel mit Leerzeichen/Zeilenumbruch/Anführungszeichen wird bereinigt (Groq «Invalid header value»)');
  const now = Date.now();
  globalThis.fetch = async () => new Response('{"message":"payment required"}', { status: 402 });
  t = mk('cheapllm', 'CHEAPLLM_API_KEY', { CHEAPLLM_API_KEY: 'm' }); await t.d.kiRuf(t.ki, 'x', 'data:image/jpeg;base64,AA', 20);
  ok(/Gratis-Plan/.test(t.d.kiStand('cheapllm').grund) && t.d.kiPause('cheapllm') - now >= 30 * 60e3 && t.d.kiPause('cheapllm') - now <= 36e5 + 5e3, 'CheapLLM 402: «Gratis-Plan nicht aktiv», 1 Stunde Pause');
  globalThis.fetch = async () => new Response('busy', { status: 429, headers: { 'retry-after': String(Math.floor(now / 1000) + 30) } });
  t = mk('cheapllm', null, {}); t.ki.secret = undefined; await t.d.kiRuf(t.ki, 'x', 'data:image/jpeg;base64,AA', 20);
  const po = t.d.kiPause('cheapllm') - now;
  ok(po >= 30e3 && po <= 10 * 60e3, 'CheapLLM: Zeitpunkt statt Dauer im Header → kurze Pause, nicht bis Ende Dezember (' + Math.round(po / 1e3) + ' s)');
  globalThis.fetch = async () => new Response('Method Not Allowed', { status: 405 });
  t = mk('zai', 'ZAI_API_KEY', { ZAI_API_KEY: 'z' }); await t.d.kiRuf(t.ki, 'x', 'data:image/jpeg;base64,AA', 20);
  ok(/405/.test(t.d.kiStand('zai').grund) && t.d.kiPause('zai') - now >= 50 * 60e3, 'Z.ai 405: 1 Stunde Pause statt jede Minute neu');
  globalThis.fetch = f2;
}
{ /* Systemübersicht: Foto-Quellen mit Zahlen, Steckbrief-Quellen, welches Modell was macht */
  const g = new W.FotoGedaechtnis(neuesCtx(), {});
  g.merke('https://upload.wikimedia.org/wikipedia/commons/a/aa/X1.jpg', { k: 'blatt', q: 3, von: 'cf' });
  g.merke('https://upload.wikimedia.org/wikipedia/commons/a/aa/X2.jpg', { k: null, q: null, von: 'uneinig' });
  g.merke('https://bs.plantnet.org/image/o/abc', { k: 'bluete', q: 3, von: 'cf' });
  const st = await g.stand();
  const wm = (st.quellen || []).find(q => q.h === 'upload.wikimedia.org'), pn = (st.quellen || []).find(q => q.h === 'bs.plantnet.org');
  ok(wm && wm.n === 2 && wm.b === 1 && pn && pn.n === 1 && st.fotos === 2 && st.unklar === 1, 'Fotos nach Quelle gezählt (Wikimedia 2, davon 1 brauchbar; Pl@ntNet 1)');
  const env2 = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => g } };
  const h = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env2, { waitUntil() {} })).text();
  ok(/Der Weg eines Fotos/.test(h) && /Wikimedia Commons/.test(h) && /Pl@ntNet/.test(h), 'Übersicht zeigt Foto-Quellen');
  ok(/GBIF/.test(h) && /gpt-oss-120b/.test(h) && /deepseek-v4.1-flash-1017/.test(h) && /llama-4-scout/i.test(h), 'Übersicht zeigt Steckbrief-Quellen und welches Modell was macht');
  ok(/class="fluss"/.test(h) && /50\s?%/.test(h) && /Llama 4 Scout/.test(h) && /DeepSeek V4.1 Flash/.test(h) && /title="deepseek-v4.1-flash-1017"/.test(h), 'besser: Datenfluss, Anteil brauchbar in %, lesbare Modellnamen (genaue Kennung im Tooltip)');
}
{ /* «Das musst du tun»: Probleme, die nur Josua lösen kann */
  const g = new W.FotoGedaechtnis(neuesCtx(), { CHEAPLLM_API_KEY: 'm', GROQ_API_KEY: 'g' });
  g.setze('ki_cheapllm', JSON.stringify({ grund: 'Gratis-Plan nicht aktiv (402)' })); g.setze('cheapllm_pause', Date.now() + 36e5);
  g.setze('ki_groq', JSON.stringify({ grund: 'Schlüssel ungültig' })); g.setze('groq_pause', Date.now() + 36e5);
  const env3 = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => g }, GROQ_API_KEY: 'g' };
  const h = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), env3, { waitUntil() {} })).text();
  ok(/Das musst du tun/.test(h) && /CheapLLM[\s\S]{0,200}Gratis-Plan/.test(h) && /Groq[\s\S]{0,200}neuen Schlüssel/.test(h), 'Kasten «Das musst du tun» mit CheapLLM-Plan und neuem Groq-Schlüssel');
  const g2 = new W.FotoGedaechtnis(neuesCtx(), {});
  const h2 = await (await W.default.fetch(new Request(O + '/api/fotos-stand', { headers: { accept: 'text/html' } }), { ...env3, FOTOS: { idFromName: n => n, get: () => g2 } }, { waitUntil() {} })).text();
  ok(!/Das musst du tun/.test(h2), 'ohne Probleme kein Kasten');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
