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
ok(/1\. Genusa species \(Pflanze a\)/.test(t.prompts[0]) && /Topfen/.test(t.prompts[0]), 'Prompt hat nummerierte Liste und Namen');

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
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
