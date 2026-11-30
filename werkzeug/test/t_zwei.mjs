// Test: Angaben ausfüllen und «Stimmt etwas nicht?» – eine zweite KI prüft mit. Uneinige Felder bleiben leer.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
globalThis.fetch = async u => { u = String(u.url || u); if (u.includes('gbif.org')) return Response.json({ matchType: 'EXACT', kingdom: 'Plantae', family: 'Sapindaceae', status: 'ACCEPTED', rank: 'SPECIES' }); return new Response('nein', { status: 404 }); };
const A = { la: 'Acer campestre', de: 'Feld-Ahorn', syn: [], typ: 'Baum', tags: [], hoehe: '5–15 m', farben: ['gelb', 'grün'], bluete: [4, 5], laub: 'sommergrün', st: 'Sonne, Halbschatten', boden: 'kalkhaltig', verw: 'Hecken', bes: 'Korkleisten an Zweigen' };
const mk = (antw, env0 = {}) => {
  const gefragt = [];
  const d = new W.FotoGedaechtnis(neuesCtx(), env0);
  return { gefragt, env: { ...env0, ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d },
    AI: { run: async (m, inp) => { gefragt.push(m); const a = antw[m]; if (a instanceof Error) throw a; if (a == null) throw new Error('kein Modell'); return { response: JSON.stringify(a) }; } } } };
};
const post = (env, path, body) => W.default.fetch(new Request(O + path, { method: 'POST', headers: { origin: O, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
let t = mk({ '@cf/openai/gpt-oss-120b': A, '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { ...A, typ: 'Strauch', farben: ['gelb'], bluete: [5, 6], hoehe: '10–20 m', st: 'Sonne' } });
let j = await (await post(t.env, '/api/angaben', { la: 'Acer campestre' })).json();
ok(t.gefragt.includes('@cf/meta/llama-3.3-70b-instruct-fp8-fast'), 'zweite KI wurde gefragt');
ok(j.typ === '' && (j.unsicher || []).includes('Pflanzenart'), 'uneinig bei Pflanzenart: Feld bleibt leer und wird genannt');
ok(JSON.stringify(j.farben) === '["gelb"]' && j.st === 'S', 'Blütenfarbe und Standort: nur was beide sagen');
ok(JSON.stringify(j.bluete) === '[4,5]' && j.hoehe === '5–15 m', 'Blütezeit (1 Monat Abweichung) und Wuchs (ähnlich) bleiben');
ok(j.bes === 'Korkleisten an Zweigen' && j.zwei === true, 'Freitext bleibt, Antwort ist «von zwei KIs geprüft»');
t = mk({ '@cf/openai/gpt-oss-120b': A, '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { ...A, bluete: [8, 10], hoehe: '40–60 cm' } });
j = await (await post(t.env, '/api/angaben', { la: 'Acer campestre' })).json();
ok(j.bluete === null && j.hoehe === '' && (j.unsicher || []).includes('Blütezeit') && (j.unsicher || []).includes('Wuchs'), 'weit auseinander: Blütezeit und Wuchs leer');
t = mk({ '@cf/openai/gpt-oss-120b': A });
j = await (await post(t.env, '/api/angaben', { la: 'Acer campestre' })).json();
ok(j.allein === true && j.typ === 'Baum', 'keine zweite KI frei: Antwort mit Hinweis «nur eine KI»');
/* Stimmt etwas nicht? */
const steck = { de: 'Feld-Ahorn', typ: 'Baum', bluete: [4, 5] };
t = mk({ '@cf/openai/gpt-oss-120b': { urteil: 'falsch', vorschlag: [5, 6], grund: 'blüht Mai–Juni' }, '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { urteil: 'stimmt', vorschlag: null, grund: 'April–Mai passt' } });
j = await (await post(t.env, '/api/pruefen', { la: 'Acer campestre', feld: 'bluete', steck })).json();
ok(j.urteil === 'unsicher' && /nicht einig/.test(j.grund), 'Prüfen: KIs uneinig → «unsicher» mit Grund');
t = mk({ '@cf/openai/gpt-oss-120b': { urteil: 'falsch', vorschlag: [5, 6], grund: 'a' }, '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { urteil: 'falsch', vorschlag: [5, 6], grund: 'b' } });
j = await (await post(t.env, '/api/pruefen', { la: 'Acer campestre', feld: 'bluete', steck })).json();
ok(j.urteil === 'falsch' && JSON.stringify(j.vorschlag) === '[5,6]' && j.zwei === true, 'Prüfen: beide sagen dasselbe → Vorschlag gilt');
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
