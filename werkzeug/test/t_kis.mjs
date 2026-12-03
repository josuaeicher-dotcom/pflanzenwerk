// Test: Reserve-Kette (Groq → Z.ai → Cohere → Moondream → CheapLLM → SiliconFlow → Pollinations), Pausen, Header, Zähler, Zahlen der KI-Übersicht.
// Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_kis.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };

const URL_ = { groq: 'https://api.groq.com/openai/v1/chat/completions', zai: 'https://api.z.ai/api/paas/v4/chat/completions', cohere: 'https://api.cohere.com/v2/chat',
  moondream: 'https://api.moondream.ai/v1/query', cheapllm: 'https://cheapllm.shop/v1/chat/completions', siliconflow: 'https://api.siliconflow.com/v1/chat/completions',
  siliconflowCn: 'https://api.siliconflow.cn/v1/chat/completions', pollinations: 'https://gen.pollinations.ai/v1/chat/completions' };
let listen = {};
let antw = {}, req = [];
globalThis.fetch = async (u, o) => {
  u = String(u.url || u);
  if (/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u)) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
  if (/\/v1\/models/.test(u)) { const f = listen[u]; listen.gefragt = (listen.gefragt || []).concat(u); return f ? f(o) : new Response('nein', { status: 404 }); }
  const id = Object.keys(URL_).find(k => URL_[k] === u);
  if (!id) throw new Error('unerwartet ' + u);
  if (/github/.test(u)) throw new Error('GitHub darf nie gefragt werden');
  const b = JSON.parse(o.body); req.push({ id, b, h: o.headers });
  const f = antw[id]; if (!f) throw new Error('nicht erreichbar ' + id);
  return f(b);
};
const oai = (t, h = {}, tok = 2100) => () => Response.json({ choices: [{ message: { content: t } }], usage: { total_tokens: tok } }, { headers: h });
let cfFehler = new Error('4006 daily neurons');
const AI = { run: async (m, inp) => { if (cfFehler) throw cfFehler; return { answers: { organ: { choice: 'blatt', confidence: 0.9 }, quality: { score: 3 } } }; } };
let T = Date.UTC(2026, 10, 29, 21, 0, 0);
function neu(env = {}) { const d = new W.FotoGedaechtnis(neuesCtx(), { AI, ...env }); d.jetzt = () => T; return d; }
let n = 0; const img = () => 'https://upload.wikimedia.org/k' + (n++) + '.jpg';
const P = u => ({ la: 'Acer campestre', typ: 'Baum', u: [u] });
const ALLE = { GROQ_API_KEY: 'g', GITHUB_MODELS_TOKEN: 'gh', ZAI_API_KEY: 'z', COHERE_API_KEY: 'c', MOONDREAM_API_KEY: 'md', CHEAPLLM_API_KEY: 'ch' };
const coh = t => () => Response.json({ message: { content: [{ type: 'text', text: t }] }, usage: { tokens: { input_tokens: 1500, output_tokens: 2 } } });
const md = t => () => Response.json({ answer: t });

// 1) Reihenfolge: Groq zuerst, dann Z.ai, Cohere; GitHub nie (eingestellt)
let d = neu(ALLE); antw = { groq: oai('LEAF', { 'x-ratelimit-remaining-requests': '997', 'x-ratelimit-limit-requests': '1000', 'x-ratelimit-reset-requests': '2m30s' }), zai: oai('LEAF') }; req = [];
let j = await d.pruefen(P(img()));
ok(j.k[0] === 'blatt' && req.map(r => r.id).join() === 'groq,zai', 'Cloudflare leer → Groq und Z.ai einig (Blatt)');
antw.groq = () => new Response('{"error":{"message":"Rate limit reached ... tokens per day (TPD)"}}', { status: 429, headers: { 'retry-after': '60' } }); antw.zai = oai('FLOWER'); antw.cohere = coh('FLOWER'); req = [];
j = await d.pruefen(P(img()));
ok(j.k[0] === 'bluete' && req.map(r => r.id).join() === 'groq,zai,cohere', 'Groq Tageslimit → Z.ai und Cohere einig (Blüte)');
let s = await d.stand();
const kg = s.kis.find(k => k.id === 'groq'), km = s.kis.find(k => k.id === 'zai');
ok(kg.pause >= T + 36e5 && /Tageslimit/.test(kg.grund), 'Groq: eigene Pause mind. 1 Std., Grund Tageslimit');
ok(kg.hdr['x-ratelimit-remaining-requests'] === '997' && kg.heute === 1 && kg.tokHeute === 2100, 'Groq: Header gespeichert, 1 Foto, 2100 Tokens heute');
ok(km.heute === 2 && km.pause === 0, 'Z.ai: 2 Fotos, keine Pause');
ok(!s.kis.some(k => k.id === 'github'), 'GitHub Models nicht mehr in der Liste');

// 2) Fehlender Schlüssel → übersprungen; Moondream (eigenes Format) und CheapLLM; Z.ai Bild roh in base64, ohne Nachdenken
d = neu({}); antw = {}; req = [];
j = await d.pruefen(P(img()));
ok(j.k[0] === null && j.offen === 1 && req.length === 0, 'ohne Schlüssel: keine Reserve-KI gefragt, Foto wartet');
s = await d.stand();
ok(s.kis.find(k => k.id === 'zai').schluessel === false && s.kis.find(k => k.id === 'moondream').schluessel === false && !s.kis.some(k => /mistral|ovh/.test(k.id)), 'Übersicht: kein Schlüssel, Mistral und OVH weg');
d = neu({ MOONDREAM_API_KEY: 'md', CHEAPLLM_API_KEY: 'ch' }); antw = { moondream: md('LEAF'), cheapllm: oai('LEAF') }; req = [];
j = await d.pruefen(P(img()));
ok(j.k[0] === 'blatt' && req.map(r => r.id).join() === 'moondream,cheapllm', 'Moondream und CheapLLM einig (Blatt)');
ok(req[0].h['x-moondream-auth'] === 'md' && !req[0].h.authorization && String(req[0].b.image_url).startsWith('data:image/jpeg;base64,') && req[0].b.question && !req[0].b.model, 'Moondream: eigener Schlüssel-Header, Bild als data-URL, Frage');
ok(req[1].b.model === 'deepseek-v4.1-flash-1017' && req[1].h.authorization === 'Bearer ch' && String(req[1].b.messages[0].content[1].image_url.url).startsWith('data:'), 'CheapLLM: Modell, Schlüssel, Bild');
d = neu({ ZAI_API_KEY: 'z' }); antw = { zai: oai('LEAF') }; req = [];
await d.pruefen(P(img()));
const z0 = req[0];
ok(z0.id === 'zai' && z0.b.model === 'glm-4.6v-flash' && z0.b.thinking && z0.b.thinking.type === 'disabled' && !String(z0.b.messages[0].content[1].image_url.url).startsWith('data:'), 'Z.ai: Modell glm-4.6v-flash, ohne Nachdenken, Bild als base64');

// 3) Unbrauchbare Antwort → nächste KI, Foto nicht als «unklar» gemerkt
d = neu({ ZAI_API_KEY: 'z', COHERE_API_KEY: 'c', CHEAPLLM_API_KEY: 'ch' }); antw = { zai: oai('Ich weiss es nicht'), cohere: coh('FLOWER'), cheapllm: () => new Response('busy', { status: 429 }) }; req = [];
const u3 = img(); j = await d.pruefen(P(u3));
ok(j.k[0] === null && req.map(r => r.id).join() === 'zai,cohere,cheapllm', 'unklare Antwort → weiter; Cohere allein entscheidet nicht, CheapLLM 429');
ok(req[1].b.model === 'command-a-vision-07-2025' && req[1].h.authorization === 'Bearer c', 'Cohere: Modell und Schlüssel');
s = await d.stand();
const kc = s.kis.find(k => k.id === 'cohere');
ok(kc.monat === 1 && kc.tokHeute === 1502, 'Cohere: Monatszähler 1, Tokens 1502');
ok(s.kis.find(k => k.id === 'cheapllm').pause >= T + 60e3, 'CheapLLM 429: eigene Pause');

// 4) gleichzeitig: Z.ai höchstens 1 Anfrage auf einmal
d = neu({ ZAI_API_KEY: 'z', MOONDREAM_API_KEY: 'md' }); let lauf = 0, max = 0;
antw = { zai: async () => { lauf++; max = Math.max(max, lauf); await new Promise(r => setTimeout(r, 15)); lauf--; return oai('LEAF')(); }, moondream: md('LEAF') }; req = [];
await d.pruefen({ la: 'Acer campestre', typ: 'Baum', u: [img(), img(), img()] });
ok(max === 1 && req.some(r => r.id === 'moondream'), 'Z.ai nie mehr als 1 gleichzeitig, Rest an Moondream');

// 5) 401 → Pause «Schlüssel ungültig»; Netzfehler → kurze Pause, nicht Fehler
d = neu({ CHEAPLLM_API_KEY: 'ch' }); antw = { cheapllm: () => new Response('no', { status: 401 }) }; req = [];
j = await d.pruefen(P(img()));
s = await d.stand();
ok(j.offen === 1 && /Schlüssel/.test(s.kis.find(k => k.id === 'cheapllm').grund) && s.kis.find(k => k.id === 'cheapllm').pause > T, 'CheapLLM 401: Schlüssel ungültig, Pause; Foto wartet');
ok(Array.isArray(s.fehler) && s.fehler.length >= 1 && s.fehler.length <= 20, 'Fehler der letzten Stunden gemerkt');

// 6) Texte (Angaben): Reserve, wenn Cloudflare am Limit ist
d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: oai('{"la":"Acer campestre"}', {}, 3000) }; req = [];
let t = await d.text({ prompt: 'Angaben für Acer campestre', art: 'angaben', cfFehler: '4006 daily neurons' });
ok(t && t.text.includes('Acer') && t.von === 'groq' && req[0].b.model === 'openai/gpt-oss-120b', 'Angaben: Groq-Textmodell als Reserve');
s = await d.stand();
ok(s.cfLeer === true && s.heute.angaben === 1, 'Cloudflare-Limit aus Angaben gemerkt, Angaben gezählt');

// 7) Cloudflare-Neuronen: Einheiten zählen, beim Tageslimit messen (Faktor = 10000 / Einheiten)
cfFehler = null; d = neu({}); antw = {};
for (let i = 0; i < 50; i++) await d.pruefen(P(img()));
s = await d.stand();
ok(s.cf.einheiten === 50 && s.cf.fotoN === 50 && s.cf.kalN === 0, '50 Fotos = 50 Einheiten, Faktor noch geschätzt');
let r = s.rechnung.find(k => k.id === 'cf');
ok(r.verbraucht === 50 * 35 && r.uebrig === 10000 - 1750 && r.fotos === Math.floor(8250 / 35) && r.geschaetzt === true, 'geschätzt: 35 Neuronen/Einheit → ' + JSON.stringify(r));
cfFehler = new Error('4006 daily neurons'); await d.pruefen(P(img()));
s = await d.stand(); r = s.rechnung.find(k => k.id === 'cf');
ok(s.cf.kalN === 1 && Math.abs(s.cf.kal - 200) < 1e-9 && r.uebrig === 0 && r.fotos === 0 && r.geschaetzt === false, 'Tageslimit nach 50 Einheiten: 200 Neuronen/Einheit gemessen');
T += 864e5; cfFehler = null;
s = await d.stand(); r = s.rechnung.find(k => k.id === 'cf');
ok(r.uebrig === 10000 && r.fotos === 50 && r.angaben === Math.floor(10000 / (6 * 200)), 'neuer Tag: reicht für 50 Fotos (gemessen), Angaben ' + r.angaben);
ok(Array.isArray(s.verlauf) && s.verlauf.length === 1 && s.verlauf[0].f === 50, 'Verlauf: gestern 50 Fotos');

// 8) Groq-Rechnung aus Headern und Tokens; Gesamt = Summe der bereiten KIs
d = neu({ GROQ_API_KEY: 'g' }); cfFehler = new Error('4006 daily neurons');
antw = { groq: oai('LEAF', { 'x-ratelimit-remaining-requests': '900' }, 2000) };
for (let i = 0; i < 3; i++) await d.pruefen(P(img()));
s = await d.stand(); r = s.rechnung.find(k => k.id === 'groq');
ok(r.fotos === Math.min(900, Math.floor((200000 - 6000) / 2000)) && r.fotos === 97, 'Groq: min(900 Anfragen, 194000/2000 Tokens) = 97 Fotos');
const g = s.rechnung.find(k => k.id === 'gesamt');
ok(g.fotos === Math.max(0, s.rechnung[0].fotos) + Math.floor(s.rechnung.filter(k => k.id !== 'gesamt' && k.id !== 'cf' && k.fotos > 0).reduce((a, k) => a + k.fotos, 0) / 2), 'Gesamt = Cloudflare + Reserve halb (immer zwei KIs pro Foto)');
ok(s.rechnung.find(k => k.id === 'cohere').status === 'kein Schlüssel eingetragen', 'Cohere ohne Schlüssel');


// 9) «Selber testen»: Formular (gleiche Herkunft), höchstens 20 pro Tag, 15 Sekunden Abstand, Ergebnis mit Dauer; fremde Herkunft verboten
{
  cfFehler = null; const echt = Date.now; Date.now = () => T;
  d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: oai('FLOWER <script>') };
  const env = { AI, ASSETS: { fetch: async () => new Response('x') }, FOTOS: { idFromName: n => n, get: () => d } };
  const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
  const form = (b, h = {}) => W.default.fetch(new Request(O + '/api/fotos-stand', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html', origin: O, ...h }, body: new URLSearchParams(b) }), env, { waitUntil() {} });
  let t = await (await form({ ki: 'groq', art: 'foto' })).text();
  ok(t.includes('Noch kein Testfoto da'), 'ohne Testfoto: klare Meldung');
  await d.pruefen(P(img()));
  t = await (await form({ ki: 'groq', art: 'foto' })).text();
  ok(/Groq sieht auf dem Foto von <i>Acer campestre<\/i>: Blüte\. Die Jury sagte: Blatt\./.test(t) && /Dauer \d+ ms/.test(t), 'Testfoto: Groq-Antwort, Jury-Urteil, Dauer');
  t = await (await form({ ki: 'groq', art: 'text' })).text();
  ok(t.includes('Bitte 15 Sekunden warten'), '15 Sekunden Abstand');
  T += 16e3; Date.now = () => T; antw.groq = oai('Feld-Ahorn <b>x</b>');
  t = await (await form({ ki: 'groq', art: 'text' })).text();
  ok(t.includes('Groq antwortet: «Feld-Ahorn &lt;b&gt;x&lt;/b&gt;». Richtig.') && !t.includes('<b>x</b>'), 'Testpflanze: Antwort richtig erkannt und sicher angezeigt');
  t = await (await form({ ki: 'zai', art: 'text' })).text();
  ok(t.includes('Für Z.ai (GLM) ist noch kein Schlüssel eingetragen'), 'ohne Schlüssel: Meldung');
  for (let i = 0; i < 25; i++) { T += 16e3; Date.now = () => T; await form({ ki: 'groq', art: 'text' }); }
  T += 16e3; Date.now = () => T; req = [];
  t = await (await form({ ki: 'groq', art: 'text' })).text();
  ok(t.includes('Heute wurden schon 20 Tests gemacht') && req.length === 0 && (await d.stand()).tests.heute === 20, 'höchstens 20 Tests pro Tag');
  const r = await form({ ki: 'groq', art: 'text' }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'fremde Herkunft: 403');
  Date.now = echt;
}

// 10) Angaben über die Route: Cloudflare am Limit → Reserve, Cloudflare gelungen → gezählt
{
  d = neu({ GROQ_API_KEY: 'g' }); const waits = [];
  const env = { AI: { run: async () => { throw new Error('4006 daily neurons'); } }, ASSETS: { fetch: async () => new Response('x') }, FOTOS: { idFromName: n => n, get: () => d } };
  const fetch0 = globalThis.fetch;
  globalThis.fetch = async (u, o) => { u = String(u.url || u); if (u.includes('gbif.org')) return Response.json({ usageKey: 1, scientificName: 'Acer campestre L.', canonicalName: 'Acer campestre', rank: 'SPECIES', status: 'ACCEPTED', matchType: 'EXACT', confidence: 99, kingdom: 'Plantae', family: 'Sapindaceae', genus: 'Acer', results: [] }); if (/wikipedia|wikidata|inaturalist|powo|openverse/.test(u)) return Response.json({}); return fetch0(u, o); };
  antw = { groq: oai('{"la":"Acer campestre","de":"Feldahorn","typ":"Baum"}', {}, 3500) };
  const r = await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/angaben', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ la: 'Acer campestre' }) }), env, { waitUntil: p => waits.push(p) });
  const j = await r.json().catch(() => ({}));
  ok(r.status === 200 && j.de === 'Feldahorn', 'Angaben: Cloudflare am Limit → Groq füllt aus (' + r.status + ' ' + JSON.stringify(j).slice(0, 80) + ')');
  const s = await d.stand();
  ok(s.cfLeer && s.heute.angaben === 1 && s.heute.groq_t === 1, 'gezählt: Angaben 1, Groq-Text 1, Cloudflare leer');
  globalThis.fetch = fetch0;
}


// 11) Befunde aus dem Review
{
  cfFehler = new Error('4006 daily neurons'); const echt = Date.now; Date.now = () => T;
  // a) Browser schickt bei Formularen evtl. «Origin: null» (gleiche Seite): muss gehen; Seite verlangt keine Referrer-Sperre, die das auslöst
  d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: oai('Feldahorn') };
  const env = { AI, ASSETS: { fetch: async () => new Response('x') }, FOTOS: { idFromName: n => n, get: () => d } };
  const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
  let r = await W.default.fetch(new Request(O + '/api/fotos-stand', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html', origin: 'null', 'sec-fetch-site': 'same-origin' }, body: 'ki=groq&art=text' }), env, {});
  ok(r.status === 200 && (await r.text()).includes('Richtig.'), 'Formular mit Origin null von der gleichen Seite geht');
  ok(r.headers.get('referrer-policy') !== 'no-referrer', 'keine Referrer-Sperre (sonst Origin null)');
  r = await W.default.fetch(new Request(O + '/api/fotos-stand', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'null', 'sec-fetch-site': 'cross-site' }, body: 'ki=groq&art=text' }), env, {});
  ok(r.status === 403, 'Origin null von fremder Seite: 403');
  // b) Cohere Minutenlimit ist kein Monatslimit
  d = neu({ COHERE_API_KEY: 'c' }); antw = { cohere: () => new Response('{"message":"You are using a Trial key, which is limited to 20 API calls / minute."}', { status: 429 }) };
  await d.pruefen(P(img()));
  let k = (await d.stand()).kis.find(x => x.id === 'cohere');
  ok(k.pause < T + 10 * 60e3 && !/Monat/.test(k.grund), 'Cohere 20/Minute: kurze Pause, kein Monatslimit (' + k.grund + ')');
  antw.cohere = () => new Response('{"message":"You are using a Trial key, which is limited to 1000 API calls / month."}', { status: 429 });
  T += 11 * 60e3; Date.now = () => T; await d.pruefen(P(img()));
  k = (await d.stand()).kis.find(x => x.id === 'cohere');
  ok(/Monat/.test(k.grund) && k.pause >= Date.UTC(2026, 11, 1), 'Cohere 1000/Monat: Pause bis Monatsende ' + JSON.stringify([k.grund, k.pause - T]));
  // c) Text-Fehler bei Groq pausiert die Foto-Prüfung nicht; Text-Tokens zählen nicht ins Foto-Budget
  d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: b => b.model === 'openai/gpt-oss-120b' ? new Response('{"error":{"message":"tokens per day (TPD)"}}', { status: 429 }) : oai('LEAF')() };
  await d.text({ prompt: 'x', art: 'angaben', cfFehler: '4006 daily neurons' }); req = [];
  const j = await d.pruefen(P(img()));
  ok(req.some(q => q.id === 'groq'), 'Groq-Text am Limit: Fotos gehen weiter über Groq');
  d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: oai('{"a":1}', {}, 5000) };
  await d.text({ prompt: 'x', art: 'angaben', cfFehler: '4006 daily neurons' });
  ok((await d.stand()).kis.find(x => x.id === 'groq').tokHeute === 0, 'Text-Tokens nicht im Foto-Budget');
  // d) Reserve-Texte höchstens 100 pro Tag (öffentliche Route)
  d = neu({ GROQ_API_KEY: 'g' }); antw = { groq: oai('{"a":1}') }; let n2 = 0;
  for (let i = 0; i < 105; i++) if (await d.text({ prompt: 'x', art: 'angaben', cfFehler: '4006 daily neurons' })) n2++;
  ok(n2 === 100, 'höchstens 100 Reserve-Texte pro Tag (' + n2 + ')');
  // e) Teilanfragen-Budget: 12 neue Fotos, alle Reserve-Antworten unklar → nie mehr als 45 Teilanfragen
  d = neu(ALLE); let f = 0; const f0 = globalThis.fetch; globalThis.fetch = async (u, o) => { f++; return f0(u, o); };
  antw = { groq: oai('hmm'), zai: oai('hmm'), cohere: coh('hmm'), moondream: md('hmm'), cheapllm: oai('hmm') };
  await d.pruefen({ la: 'Acer campestre', typ: 'Baum', u: Array.from({ length: 12 }, img) });
  globalThis.fetch = f0;
  ok(f <= 45, 'Teilanfragen pro Aufruf ≤ 45 (' + f + ')');
  Date.now = echt;
}

// 12) SiliconFlow und Pollinations: Schlüssel unter ähnlichem Namen, Bildmodell aus der Modell-Liste, kein Bildmodell → lange Pause
{
  cfFehler = new Error('4006 daily neurons');
  d = neu({ SILLICONFLOW_KEY: 'sf', POLLINATIONS: 'pk' });
  listen = { 'https://api.siliconflow.com/v1/models?sub_type=chat': () => new Response('x', { status: 401 }),
    'https://api.siliconflow.cn/v1/models?sub_type=chat': o => Response.json({ data: [{ id: 'Qwen/Qwen3-8B' }, { id: 'PaddlePaddle/PaddleOCR-VL-1.5' }, { id: 'Qwen/Qwen2.5-VL-7B-Instruct' }] }) };
  antw = { siliconflowCn: oai('LEAF'), pollinations: oai('LEAF') }; req = [];
  j = await d.pruefen(P(img()));
  ok(j.k[0] === 'blatt' && req.map(r => r.id).join() === 'siliconflowCn,pollinations', 'SiliconFlow (.cn, weil .com den Schlüssel ablehnt) und Pollinations einig (' + req.map(r => r.id) + ')');
  ok(req[0].b.model === 'Qwen/Qwen2.5-VL-7B-Instruct' && req[0].h.authorization === 'Bearer sf', 'SiliconFlow: Bildmodell aus der Liste (nicht OCR), Schlüssel aus SILLICONFLOW_KEY');
  ok(req[1].b.model === 'openai/gpt-6-luna' && req[1].h.authorization === 'Bearer pk', 'Pollinations: Modell, Schlüssel aus POLLINATIONS');
  listen.gefragt = []; req = []; await d.pruefen(P(img()));
  ok(listen.gefragt.length === 0, 'Modell gemerkt: Liste nicht jedes Mal neu geholt');
  d = neu({ SILICONFLOW_API_KEY: 'sf' }); listen = { 'https://api.siliconflow.com/v1/models?sub_type=chat': () => Response.json({ data: [{ id: 'Qwen/Qwen3-8B' }] }) }; req = [];
  await d.pruefen(P(img())); s = await d.stand();
  const ks = s.kis.find(k => k.id === 'siliconflow');
  ok(req.length === 0 && /kein Bildmodell/.test(ks.grund) && ks.pause >= T + 5 * 36e5, 'nur Textmodelle: «kein Bildmodell gefunden», 6 Stunden Pause');
  d = neu({ MOONDREAM_API_KEY: 'md' }); d.setze('test_t', 0);
  const t = await d.test({ ki: 'moondream', art: 'text' });
  ok(/nur Fotos/.test(t.fehler || ''), 'Moondream kann keine Texte: klare Meldung beim Testen');
  const tx = await d.text({ prompt: 'x', art: 'angaben', cfFehler: '4006 daily neurons' });
  ok(tx === null, 'Moondream wird für Texte nie gefragt');
}

console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
