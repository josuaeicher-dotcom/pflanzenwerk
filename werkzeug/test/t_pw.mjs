// Test: Pflanzenwerk-Vorschlag (/api/pw-vorschlag) – nur Pflanzen, die zwei KIs nennen, werden vorgeschlagen.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
globalThis.fetch = async () => new Response('nein', { status: 404 });
const G = '@cf/openai/gpt-oss-120b', L = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const mk = antw => {
  const gefragt = [], prompts = [];
  const d = new W.FotoGedaechtnis(neuesCtx(), {});
  return { gefragt, prompts, env: { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d },
    AI: { run: async (m, inp) => { gefragt.push(m); prompts.push(inp.input || inp.messages[0].content); const a = antw[m]; if (a instanceof Error) throw a; if (a == null) throw new Error('kein Modell'); return { response: typeof a === 'string' ? a : JSON.stringify(a) }; } } } };
};
const post = (env, body, origin = O) => W.default.fetch(new Request(O + '/api/pw-vorschlag', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
const kand = 'abcdefghijkl'.split('').map((c, i) => ({ id: 'p' + c, la: 'Genus' + c + ' species', de: 'Pflanze ' + c }));
const body = { name: 'Topfen', text: 'Wir topfen Pelargonium und Fuchsia.', kand };

let t = mk({ [G]: { nr: [1, 2, 3] }, [L]: 'Antwort: {"nr":[2,3,9]}' });
let r = await post(t.env, body), j = await r.json();
ok(r.status === 200 && JSON.stringify(j.ids) === '["pb","pc"]' && j.zwei === true, 'zwei KIs: nur die gemeinsamen Nummern 2 und 3');
ok(t.gefragt.includes(G) && t.gefragt.includes(L), 'beide KIs gefragt');
ok(/- Genusa species \(Pflanze a\)/.test(t.prompts[0]) && /Topfen/.test(t.prompts[0]), 'Prompt hat nummerierte Liste und Namen');

t = mk({ [G]: { nr: [1, 2] } });
j = await (await post(t.env, body)).json();
ok(Array.isArray(j.ids) && j.ids.length === 0 && /zweite KI/.test(j.grund || ''), 'nur eine KI: kein Vorschlag, mit Grund');

t = mk({ [G]: { nr: [1, 99, 'x', -2] }, [L]: { nr: [1, 99] } });
j = await (await post(t.env, body)).json();
ok(JSON.stringify(j.ids) === '["pa"]', 'ungültige Nummern werden ignoriert');

t = mk({ [G]: { nr: [1] }, [L]: { nr: [1] } });
r = await post(t.env, body, 'https://evil.example');
ok(r.status === 403 && t.gefragt.length === 0, 'fremde Seite: 403, keine KI gefragt');

t = mk({ [G]: { nr: [1] }, [L]: { nr: [1] } });
const viel = Array.from({ length: 2000 }, (_, i) => ({ id: 'x' + i, la: 'L' + i, de: 'D' + i }));
j = await (await post(t.env, { name: 'Topfen', text: 'Wort '.repeat(20000), kand: viel })).json();
ok(t.prompts[0].length < 40000 && !/2000\. /.test(t.prompts[0]) && JSON.stringify(j.ids) === '["x0"]', 'riesiger Text und lange Liste werden gekürzt');

t = mk({ [G]: { nr: [1] }, [L]: { nr: [1] } });
r = await post(t.env, { name: 'x', text: '', kand: [] });
ok(r.status === 400 && t.gefragt.length === 0, 'leere Anfrage: 400');

// Workers AI gibt JSON manchmal schon als Objekt zurück (response: {nr:[…]}) oder Nummern als Text
{ const gefragt = [], d = new W.FotoGedaechtnis(neuesCtx(), {});
  const env = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d },
    AI: { run: async m => { gefragt.push(m); if (m === G) return { response: '{"nr":[1,2,3]}' }; if (m === L) return { response: { nr: ['2', 3] } }; throw new Error('kein Modell'); } } };
  const j2 = await (await post(env, body)).json();
  ok(JSON.stringify(j2.ids) === '["pb","pc"]', 'zweite KI antwortet als Objekt mit Nummern als Text: trotzdem gültig'); }
// zweite KI antwortet Unsinn: dann die nächste KI fragen
t = mk({ [G]: { nr: [1, 2] }, [L]: 'weiss nicht', '@cf/meta/llama-4-scout-17b-16e-instruct': { nr: [2] } });
j = await (await post(t.env, body)).json();
ok(JSON.stringify(j.ids) === '["pb"]' && t.gefragt.includes('@cf/meta/llama-4-scout-17b-16e-instruct'), 'unbrauchbare zweite Antwort: dritte KI wird gefragt');
// --- besser: Art der Pflanze im Prompt, Wikipedia-Hintergrund, Gründe, «Vielleicht» bei nur einer KI ---
{ const wiki = []; globalThis.fetch = async u => { u = String(u.url || u); wiki.push(u);
    if (u.includes('wikipedia.org') && u.includes('list=search')) return Response.json({ query: { search: [{ title: 'Überwinterung' }] } });
    if (u.includes('wikipedia.org') && u.includes('extracts')) return Response.json({ query: { pages: { 1: { extract: 'Kübelpflanzen wie Oleander werden frostfrei überwintert.' } } } });
    return new Response('nein', { status: 404 }); };
  const kand2 = [{ id: 'ole', la: 'Nerium oleander', de: 'Oleander', typ: 'Kübelpflanze', info: 'immergrün' }, { id: 'buch', la: 'Fagus sylvatica', de: 'Buche', typ: 'Baum' }, { id: 'oli', la: 'Olea europaea', de: 'Olivenbaum', typ: 'Kübelpflanze' }];
  t = mk({ [G]: { pflanzen: [{ nr: 1, grund: 'Kübelpflanze, nicht winterhart' }, { nr: 3, grund: 'Olive' }] }, [L]: { pflanzen: [{ nr: 1, grund: 'frostempfindlich' }] } });
  j = await (await post(t.env, { name: 'Pflanzen überwintern', text: 'Kübelpflanzen kommen im Herbst ins Winterquartier. '.repeat(3), kand: kand2 })).json();
  ok(JSON.stringify(j.ids) === '["ole"]', 'nur Bestätigtes angehakt');
  ok(/Kübelpflanze|frostempfindlich/.test(j.gruende && j.gruende.ole || ''), 'Grund wird mitgegeben');
  ok(/- Nerium oleander \(Oleander\) – Kübelpflanze/.test(t.prompts[0]), 'Prompt zeigt die Art der Pflanze');
  ok(/frostfrei überwintert/.test(t.prompts[0]) && wiki.some(u => u.includes('de.wikipedia.org')), 'Hintergrund aus Wikipedia im Prompt'); }
// --- Namen statt Nummern (KIs verzählen sich bei langen Listen) ---
{ globalThis.fetch = async () => new Response('nein', { status: 404 });
  const kand3 = [{ id: 'ole', la: 'Nerium oleander', de: 'Oleander', typ: 'Kübelpflanze' }, { id: 'fuchs', la: 'Fuchsia Hybride', de: 'Fuchsie', typ: 'Kübelpflanze' }, { id: 'tul', la: 'Tulipa', de: 'Tulpe', typ: 'Zwiebel/Knolle' }];
  t = mk({ [G]: { pflanzen: [{ name: 'Nerium oleander', grund: 'Kübelpflanze' }, { name: 'fuchsia hybride', grund: 'Fuchsie dunkel überwintern' }, { name: 'Erfunden xy', grund: 'x' }] }, [L]: { pflanzen: [{ name: 'Oleander', grund: 'frostempfindlich' }, { name: 'Fuchsia Hybride', grund: 'kühl' }] } });
  j = await (await post(t.env, { name: 'Pflanzen überwintern', text: 'Kübelpflanzen kommen im Herbst ins Winterquartier. '.repeat(3), kand: kand3 })).json();
  ok(JSON.stringify(j.ids) === '["ole","fuchs"]' && j.gruende.fuchs && /Fuchsie|kühl/.test(j.gruende.fuchs) && !/Erfunden/.test(JSON.stringify(j)), 'Antwort mit Namen: richtig zugeordnet, erfundene Namen ignoriert');
  ok(!/^\d+\. Nerium/m.test(t.prompts[0]) && /- Nerium oleander \(Oleander\)/.test(t.prompts[0]), 'Prompt ohne Nummern, mit Namen'); }
// --- streng: eine KI schlägt vor, eine andere KI prüft jede Pflanze; nur Bestätigte werden angehakt ---
{ globalThis.fetch = async () => new Response('nein', { status: 404 });
  const k4 = [{ id: 'ole', la: 'Nerium oleander', de: 'Oleander', typ: 'Kübelpflanze' }, { id: 'eis', la: 'Begonia semperflorens', de: 'Eisbegonie', typ: 'Beet-/Balkonpflanze' }, { id: 'oli', la: 'Olea europaea', de: 'Olivenbaum', typ: 'Kübelpflanze' }, { id: 'zit', la: 'Citrus limon', de: 'Zitrone', typ: 'Kübelpflanze' }];
  const pruefer = { geprueft: [], pflanzen: [{ name: 'Nerium oleander', ok: true, grund: 'frostempfindliche Kübelpflanze' }, { name: 'Begonia semperflorens', ok: false, grund: 'einjährig, wird nicht überwintert' }, { name: 'Olea europaea', ok: true, grund: 'Kübelpflanze, Kalthaus' }] };
  t = mk({ [G]: { pflanzen: [{ name: 'Nerium oleander', grund: 'a' }, { name: 'Begonia semperflorens', grund: 'b' }, { name: 'Olea europaea', grund: 'c' }] }, [L]: pruefer });
  j = await (await post(t.env, { name: 'Pflanzen überwintern', text: 'Kübelpflanzen wie Oleander und Zitronen kommen im Herbst ins Winterquartier.', kand: k4 })).json();
  ok(JSON.stringify(j.ids) === '["ole","oli"]', 'nur von der Prüf-KI bestätigte Pflanzen sind angehakt (Eisbegonie fällt raus)');
  ok(/frostempfindlich/.test(j.gruende.ole) && !('eis' in j.gruende && (j.ids || []).includes('eis')), 'Grund der Prüf-KI wird gezeigt');
  ok(JSON.stringify(j.imText) === '["zit"]', 'im Text genannt, aber nicht vorgeschlagen: als «Im Text erwähnt» (Zitrone)');
  ok(!(j.vielleicht || []).length, 'kein unbestätigtes «Vielleicht» mehr');
  ok(t.gefragt[0] === G && t.gefragt.includes(L) && /streng/i.test(t.prompts[t.gefragt.indexOf(L)]) && /Begonia semperflorens/.test(t.prompts[t.gefragt.indexOf(L)]), 'zweite KI bekommt die Vorschläge zum strengen Prüfen'); }
// --- Titelbild: KI schlägt Motive aus der Liste vor ---
{ const sz = ['saeen', 'hecke', 'baum', 'rasen'];
  const post2 = (env, body) => W.default.fetch(new Request(O + '/api/pw-titel', { method: 'POST', headers: { origin: O, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
  t = mk({ [G]: { szenen: ['hecke', 'quatsch', 'baum'] } });
  j = await (await post2(t.env, { name: 'Hecke schneiden', text: 'Wir schneiden die Hecke mit der Heckenschere.', szenen: sz.map(k => ({ k, name: k })) })).json();
  ok(JSON.stringify(j.szenen) === '["hecke","baum"]', 'Titelbild-Vorschlag: nur Motive aus der Liste');
  const r403 = await W.default.fetch(new Request(O + '/api/pw-titel', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' }), t.env, { waitUntil() {} });
  ok(r403.status === 403, 'Titelbild: fremde Seite 403'); }
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
