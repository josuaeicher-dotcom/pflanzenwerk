// Test: Durable Object FotoGedaechtnis (Gedächtnis, Jury, Groq). Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_gedaechtnis.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };

let A = {}, calls = [], groqReq = [], groqAntwort = null;
globalThis.fetch = async (u, o) => {
  u = String(u.url || u);
  if (/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u)) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
  /* zweite KI (Moondream) antwortet wie Groq: Reserve-Urteile brauchen zwei einige KIs */
  if (/moondream\.ai/.test(u)) { const r = await groqAntwort({}); if (!r.ok) return r; const j = await r.json(); return Response.json({ answer: j.choices[0].message.content }); }
  if (u === 'https://api.groq.com/openai/v1/chat/completions') { const b = JSON.parse(o.body); groqReq.push({ b, h: o.headers }); return groqAntwort(b); }
  throw new Error('unerwartet ' + u);
};
const AI = { run: async (m, inp) => { const n = m.split('/').pop(); calls.push(n); const f = A[n]; if (f instanceof Error) throw f; return typeof f === 'function' ? f(inp) : f; } };
const clef = (choice, conf, q = 3) => ({ answers: { organ: { choice, confidence: conf }, quality: { score: q } } });
let T = Date.UTC(2026, 10, 29, 12, 0, 0);
function neu(env = {}) { const d = new W.FotoGedaechtnis(neuesCtx(), { AI, ...env }); d.jetzt = () => T; return d; }
let n = 0; const img = () => 'https://thumb.wikimedia.org/p' + (n++) + '.jpg';
const P = (u, x = {}) => ({ la: 'Acer campestre', typ: 'Baum', u, ...x });

// 1) Clef sicher, zweites Mal aus dem Gedächtnis
let d = neu(); A = { clef: clef('blatt', 0.9, 3.2) }; calls = [];
const u1 = img(); let j = await d.pruefen(P([u1]));
ok(j.k[0] === 'blatt' && j.q[0] === 3.2 && calls.join() === 'clef', 'Clef sicher: Blatt mit Note');
calls = []; j = await d.pruefen(P([u1]));
ok(j.k[0] === 'blatt' && j.q[0] === 3.2 && j.hit === 1 && calls.length === 0, 'zweites Mal ohne KI aus dem Gedächtnis');

// 2) gleiche URL zweimal in einer Liste und in parallelen Anfragen → nur einmal geprüft
d = neu(); A = { clef: clef('bluete', 0.8) }; calls = [];
const u2 = img(); j = await d.pruefen(P([u2, u2]));
ok(j.k[0] === 'bluete' && j.k[1] === 'bluete' && calls.length === 1, 'doppelte URL in einer Liste nur einmal geprüft');
calls = []; const u3 = img();
A = { clef: async () => { await new Promise(r => setTimeout(r, 20)); return clef('pflanze', 0.9); } };
const [a1, a2] = await Promise.all([d.pruefen(P([u3])), d.pruefen(P([u3]))]);
ok(a1.k[0] === 'pflanze' && a2.k[0] === 'pflanze' && calls.length === 1, 'parallele Anfragen gleiche URL nur einmal geprüft');

// 3) Tageslimit Cloudflare ohne Groq → leer, Foto in Warteschlange, keine weiteren Clef-Aufrufe
d = neu(); A = { clef: new Error('4006: you have used up your daily free allocation of 10,000 neurons, please upgrade') }; calls = [];
j = await d.pruefen(P([img()]));
let st = await d.stand();
ok(st.cfLeer === true && j.k[0] === null && j.offen === 1 && st.offen === 1, 'Tageslimit: leer, Foto wartet');
calls = []; j = await d.pruefen(P([img(), img()]));
ok(calls.length === 0 && j.offen === 2, 'danach keine Cloudflare-Aufrufe mehr, beide warten');

// 4) kurzer Fehler (Kapazität) → nur 5 Minuten Pause, Tag nicht leer
d = neu(); A = { clef: new Error('3040: Capacity temporarily exceeded, please try again.') }; calls = [];
j = await d.pruefen(P([img()])); st = await d.stand();
ok(st.cfLeer === false && j.offen === 1, 'Kapazität: nicht leer, Foto wartet');
calls = []; await d.pruefen(P([img()])); ok(calls.length === 0, 'innerhalb 5 Minuten keine Cloudflare-Aufrufe');
T += 6 * 60e3; A = { clef: clef('blatt', 0.9) }; calls = []; j = await d.pruefen(P([img()]));
ok(calls.length === 1 && j.k[0] === 'blatt', 'nach 5 Minuten wieder Cloudflare');

// 5) Cloudflare leer + Groq-Schlüssel → Groq
d = neu({ GROQ_API_KEY: 'gsk_test', MOONDREAM_API_KEY: 'md_test' }); A = { clef: new Error('4006 daily neurons') }; groqReq = [];
groqAntwort = () => Response.json({ choices: [{ message: { content: 'LEAF' } }] });
const ug = img(); j = await d.pruefen(P([ug]));
const g = groqReq[0];
ok(g && g.b.model === 'qwen/qwen3.8-27b' && g.b.reasoning_effort === 'none' && g.b.reasoning_format === 'hidden' && g.h.authorization === 'Bearer gsk_test', 'Groq-Anfrage mit Modell, ohne Nachdenken, Schlüssel im Header');
ok(g && /^data:image\/jpeg;base64,/.test(g.b.messages[0].content[1].image_url.url), 'Bild als data-URL');
ok(j.k[0] === 'blatt' && j.q[0] === null && j.offen === 0, 'Groq-Urteil Blatt ohne Note');
ok((await d.holen([ug])).k[0] === 'blatt', 'Groq-Urteil gemerkt');
groqAntwort = () => Response.json({ choices: [{ message: { content: '<think>FLOWER?</think>LEAF' } }] });
j = await d.pruefen(P([img()])); ok(j.k[0] === 'blatt', '<think>-Text wird ignoriert');

// 6) Groq 429 → Pause (Minute / Tag), Foto wartet
d = neu({ GROQ_API_KEY: 'gsk_test', MOONDREAM_API_KEY: 'md_test' }); A = { clef: new Error('4006 daily neurons') };
groqAntwort = () => new Response('{"error":{"message":"Rate limit reached for model on tokens per minute (TPM): Limit 8000"}}', { status: 429, headers: { 'retry-after': '30' } });
j = await d.pruefen(P([img()])); st = await d.stand();
ok(j.offen === 1 && st.groqPause >= T + 60e3 - 1 && st.groqPause < T + 120e3, 'Groq Minutenlimit: 1 Minute Pause');
groqReq = []; await d.pruefen(P([img()])); ok(groqReq.length === 0, 'während Pause kein Groq');
T += 2 * 60e3;
groqAntwort = () => new Response('{"error":{"message":"Rate limit reached for model on tokens per day (TPD): Limit 200000"}}', { status: 429, headers: { 'retry-after': '120' } });
await d.pruefen(P([img()])); st = await d.stand();
ok(st.groqPause >= T + 36e5, 'Groq Tageslimit: mindestens 1 Stunde Pause');

// 7) fremde Bildquelle
d = neu(); A = { clef: clef('blatt', 0.9) }; calls = [];
j = await d.pruefen(P(['https://evil.example/a.jpg'])); st = await d.stand();
ok(j.k[0] === null && j.offen === 0 && st.offen === 0 && calls.length === 0, 'fremde Bildquelle: nicht geprüft, nicht vorgemerkt');

// 8) Karteikarten-Wahl gemerkt
d = neu(); let r = 0; A = { clef: () => ({ answers: { fit: { score: [1.2, 3.6, 2.1][r++ % 3] } } }) }; calls = [];
const items = [{ k: 'blatt', u: ['https://thumb.wikimedia.org/w1.jpg', 'https://thumb.wikimedia.org/w2.jpg', 'https://thumb.wikimedia.org/w3.jpg'] }];
const w1 = await d.waehlen({ la: 'Acer campestre', items });
ok(w1.b && w1.b[0] === 1 && calls.length === 3, 'Karteikarte: bestes Foto gewählt');
calls = []; const w2 = await d.waehlen({ la: 'Acer campestre', items });
ok(w2.b[0] === 1 && calls.length === 0, 'Karteikarte: zweites Mal aus dem Gedächtnis');
d = neu(); A = { clef: new Error('4006 daily neurons') };
ok((await d.waehlen({ la: 'Acer campestre', items })).limit === true, 'Karteikarte ohne Kontingent: limit');

// 9) holen liefert nur Gemerktes, keine KI
d = neu(); A = { clef: clef('blatt', 0.9) }; const uh = img(); await d.pruefen(P([uh])); calls = [];
const h = await d.holen([uh, img()]);
ok(h.k[0] === 'blatt' && h.k[1] === null && calls.length === 0, 'holen: nur Gemerktes');

// 10) Warteschlange begrenzt
d = neu(); d.MAX_OFFEN = 2; A = { clef: new Error('4006 daily neurons') };
await d.pruefen(P([img(), img(), img()])); st = await d.stand();
ok(st.offen === 2, 'Warteschlange höchstens MAX_OFFEN');

// 11) Groq-Modell weg (404) → 6 Stunden Pause statt bei jedem Foto neu
d = neu({ GROQ_API_KEY: 'gsk_test', MOONDREAM_API_KEY: 'md_test' }); A = { clef: new Error('4006 daily neurons') };
groqAntwort = () => new Response('{"error":{"message":"The model qwen/qwen3.8-27b does not exist"}}', { status: 404 });
j = await d.pruefen(P([img()])); st = await d.stand();
ok(j.offen === 1 && st.groqPause >= T + 6 * 36e5 - 1, 'Groq 404: 6 Stunden Pause, Foto wartet');

// 12) Fehler mit «limit» im Text, der kein Kontingent ist → keine Pause, Foto nicht vorgemerkt, nächstes Foto normal
d = neu(); A = { clef: new Error('Input size limit exceeded for image') }; calls = [];
j = await d.pruefen(P([img()])); st = await d.stand();
ok(st.cfLeer === false && st.cfPause <= T && j.offen === 0 && j.k[0] === null, 'anderer Fehler: keine Pause, nicht vorgemerkt');
A = { clef: clef('blatt', 0.9) }; calls = []; j = await d.pruefen(P([img()]));
ok(calls.length === 1 && j.k[0] === 'blatt', 'danach wird normal weiter geprüft');

console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
