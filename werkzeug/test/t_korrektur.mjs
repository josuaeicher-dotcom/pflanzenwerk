// Test: Rechtschreibung prüfen (/api/pw-korrektur) – nur kleine, echte Korrekturen an Stellen, die es im Text wirklich gibt.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
globalThis.fetch = async () => new Response('nein', { status: 404 });
const G = '@cf/openai/gpt-oss-120b', L = '@cf/meta/llama-3.3-70b-instruct-fp8-fast', S = '@cf/meta/llama-4-scout-17b-16e-instruct';
const mk = antw => {
  const gefragt = [], prompts = [], d = new W.FotoGedaechtnis(neuesCtx(), {});
  return { d, gefragt, prompts, env: { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d },
    AI: { run: async (m, inp) => { gefragt.push(m); prompts.push(inp.input || inp.messages[0].content); const a = typeof antw[m] === 'function' ? antw[m](prompts.at(-1)) : antw[m]; if (a instanceof Error) throw a; if (a == null) throw new Error('kein Modell'); return { response: typeof a === 'string' ? a : JSON.stringify(a) }; } } } };
};
const post = (env, body, origin = O) => W.default.fetch(new Request(O + '/api/pw-korrektur', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
const absaetze = [{ n: 3, t: 'Falls die Stecklinge gross sind können die Multitopfplatten angepasst werden.' }, { n: 7, t: 'Die Pflanzen werden in der topfmaschine getopft. Die Pflanzen stehen dan im Gewächshaus.' }, { n: 9, t: 'Fuchsia und Pelargonium brauchen viel Licht.' }];
const F = (nr, falsch, richtig, grund = 'Komma') => ({ nr, falsch, richtig, grund });
const gut = [F(3, 'gross sind können die', 'gross sind, können die'), F(7, 'in der topfmaschine getopft', 'in der Topfmaschine getopft', 'gross geschrieben'), F(7, 'stehen dan im', 'stehen dann im', 'Tippfehler')];
const alleJa = p => ({ ok: [...p.matchAll(/^(\d+)\. /gm)].map(m => +m[1]) });

let t = mk({ [G]: { fehler: gut }, [L]: alleJa }), r = await post(t.env, { absaetze }), j = await r.json();
ok(r.status === 200 && j.fehler.length === 3 && j.geprueft === true && j.fehler[0].n === 3 && j.fehler[0].f === 'gross sind können die' && j.fehler[0].r === 'gross sind, können die' && j.fehler[2].g === 'Tippfehler', 'echte Fehler kommen mit Absatz, Vorher, Nachher und Grund');
ok(t.gefragt.length === 2 && t.gefragt[0] === G && t.gefragt[1] === L && /topfmaschine/.test(t.prompts[0]) && /ss/.test(t.prompts[0]), 'zwei KIs: eine sucht, eine andere prüft');

t = mk({ [G]: { fehler: [...gut, F(3, 'gibt es nicht im Text', 'gibt es im Text'), F(99, 'gross sind können die', 'gross sind, können die'), F(7, 'Die Pflanzen', 'Die Pflanze'), F(9, 'Fuchsia und Pelargonium brauchen viel Licht.', 'Alle Balkonpflanzen mögen einen hellen, sonnigen Standort und regelmässige Düngung.'),
  F(9, 'brauchen viel Licht', 'brauchen viel Licht'), F(3, 'Falls die Stecklinge gross sind', 'Falls die Stecklinge groß sind'), F(9, '', 'x'), null, 'x', F(3, 'Stecklinge gross sind können', 'Stecklinge gross sind, können')] }, [L]: alleJa });
j = await (await post(t.env, { absaetze })).json();
ok(j.fehler.length === 3, 'weg fallen: erfundene Stellen, falscher Absatz, mehrdeutige Stellen, umgeschriebene Sätze, ß, gleiche, überlappende ' + JSON.stringify(j.fehler.map(x => x.f)));

t = mk({ [G]: { fehler: gut }, [L]: { ok: [1, 3] } }); j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 2 && j.fehler.every(x => !/topfmaschine/.test(x.f)), 'was die zweite KI nicht bestätigt, fällt weg');
t = mk({ [G]: { fehler: gut }, [L]: 'weiss nicht', [S]: { ok: [1] } }); j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 1 && t.gefragt.length === 3, 'zweite KI unbrauchbar: die dritte prüft');
t = mk({ [G]: { fehler: gut } }); j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 3 && j.geprueft === false, 'keine zweite KI frei: Vorschläge kommen, als ungeprüft markiert');
t = mk({ [G]: { fehler: [] } }); j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 0 && t.gefragt.length === 1, 'nichts gefunden: leere Liste, keine zweite Anfrage');
t = mk({ [G]: 'Unsinn', [L]: p => /Korrektor/.test(p) ? { fehler: gut } : alleJa(p), [S]: alleJa }); j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 3 && t.gefragt.join() === [G, L, S].join(), 'erste KI antwortet Unsinn: die nächste sucht, eine andere prüft');
/* am 29.12. mit der echten KI aufgefallen: «nimmt … schlecht auf» wurde zu «schlecht aufnimmt», und die zweite KI hat zugestimmt */
const A2 = [{ n: 0, t: 'Das Substrat muss feucht sein, sonst nimmt es später das Wasser schlecht auf. Man giesst nicht am Mittag.' }, { n: 1, t: 'Die die Pflanzen stehen in Betrieb, weil viel Licht brauchen. Die Töpfe wird mit der Giess kanne gegossen, 2 cm Rand bleibt frei.' }];
const pr = async L2 => { t = mk({ [G]: { fehler: L2 }, [L]: alleJa }); return (await (await post(t.env, { absaetze: A2 })).json()).fehler.map(x => x.r); };
ok((await pr([F(0, 'das Wasser schlecht auf', 'das Wasser schlecht aufnimmt', 'Verb fehlt'), F(0, 'Man giesst nicht', 'Man wässert nicht'), F(0, 'giesst nicht am', 'giesst am'), F(1, '2 cm Rand', '3 cm Rand')])).length === 0, 'andere Wörter, weggelassenes «nicht» und andere Zahlen kommen nie durch');
{ const k = [F(1, 'Die die Pflanzen', 'Die Pflanzen'), F(1, 'in Betrieb', 'im Betrieb'), F(1, 'weil viel Licht', 'weil sie viel Licht'), F(1, 'Töpfe wird mit', 'Töpfe werden mit'), F(1, 'Giess kanne', 'Giesskanne')], a = await pr(k); ok(a.length === 5, 'echte kleine Fehler kommen durch: doppeltes Wort, falsche Endung, fehlendes Wort, getrennt geschrieben ' + JSON.stringify(a)); }
ok(/Nachher: Die Töpfe werden mit der Giess kanne gegossen/.test(t.prompts[1]) && /Vorher: Die Töpfe wird mit der Giess kanne/.test(t.prompts[1]), 'die zweite KI sieht den ganzen Satz vorher und nachher');
/* eine KI, die ewig braucht: nach einer halben Minute fragt es die nächste dazu (im Test läuft die Uhr 400-mal schneller) */
{ const st = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => st(f, ms / 400, ...a);
  t = mk({ [G]: () => new Promise(() => {}), [L]: p => /Korrektor/.test(p) ? { fehler: gut } : alleJa(p), [S]: alleJa }); const run = t.env.AI.run, orig = t.env.AI; t.env.AI = { run: async (m, i) => m === G ? (t.gefragt.push(m), new Promise(() => {})) : run.call(orig, m, i) };
  const zeit = new Promise(res => st(() => res(null), 4000)); r = await Promise.race([post(t.env, { absaetze }), zeit]); j = r ? await r.json() : {}; ok(r && j.fehler.length === 3 && j.geprueft && t.gefragt.join() === [G, L, S].join(), 'langsame KI: die nächste springt ein, geprüft wird von einer dritten ' + t.gefragt.length); globalThis.setTimeout = st; }
const leer = new Error('4006: you have used up your daily free allocation of 10,000 neurons'); t = mk({ [G]: leer, [L]: leer, [S]: leer }); r = await post(t.env, { absaetze }); ok(r.status === 429, 'Kontingent leer: 429');
t = mk({ [G]: { fehler: gut }, [L]: alleJa }); r = await post(t.env, { absaetze: [] }); ok(r.status === 400 && !t.gefragt.length, 'nichts zu prüfen: 400'); r = await post(t.env, { absaetze }, 'https://evil.example'); ok(r.status === 403 && !t.gefragt.length, 'fremde Seite: 403');
await post(t.env, { absaetze: Array.from({ length: 3000 }, (_, i) => ({ n: i, t: 'Wort <b>x</b> '.repeat(300) })) }); ok(t.prompts[0].length < 12000 && !/<b>/.test(t.prompts[0]), 'riesige Anfrage wird gekürzt ' + t.prompts[0].length);
t = mk({ [G]: { fehler: gut }, [L]: alleJa }); await post(t.env, { absaetze }); await new Promise(r => setTimeout(r, 20)); ok(t.d.zaehler().korrektur === 1 && !t.d.zaehler().angaben, 'wird in der KI-Übersicht gezählt');
/* Cloudflare leer: eine Reserve-KI sucht, eine andere Reserve-KI bestätigt */
{ const L4 = new Error('4006: you have used up your daily free allocation of 10,000 neurons'); t = mk({ [G]: L4, [L]: L4, [S]: L4 }); const gef = [];
  t.d.text = async b => { if (!b.prompt) return null; gef.push([b.ohne || '', !!b.nebenbei]); return /Korrektor/.test(b.prompt) ? { text: JSON.stringify({ fehler: gut }), von: 'groq' } : { text: '{"ok":[1,2]}', von: 'cohere' }; };
  j = await (await post(t.env, { absaetze })).json(); ok(j.fehler.length === 2 && j.geprueft === true && gef.length === 2 && gef[1][0] === 'groq' && gef[1][1], 'Reserve: eine sucht, eine andere bestätigt ' + JSON.stringify(gef)); }
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
