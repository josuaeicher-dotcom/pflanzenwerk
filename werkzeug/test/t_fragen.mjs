// Test: «Mich abfragen» (/api/pw-fragen) – nur Fragen, deren Antwort wirklich in der Lerndoku steht, kommen durch.
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
globalThis.fetch = async () => new Response('nein', { status: 404 });
const G = '@cf/openai/gpt-oss-120b', L = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const mk = antw => {
  const gefragt = [], prompts = [], d = new W.FotoGedaechtnis(neuesCtx(), {});
  return { d, gefragt, prompts, env: { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d },
    AI: { run: async (m, inp) => { gefragt.push(m); prompts.push(inp.input || inp.messages[0].content); const a = antw[m]; if (a instanceof Error) throw a; if (a == null) throw new Error('kein Modell'); return { response: typeof a === 'string' ? a : JSON.stringify(a) }; } } } };
};
const post = (env, body, origin = O) => W.default.fetch(new Request(O + '/api/pw-fragen', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
const text = `## 3.1 Schnellkeimer
Schnellkeimer keimen innerhalb von 2 bis 3 Wochen. Sie werden nur dünn abgedeckt, feine Samen überhaupt nicht.
Nach der Keimung stellt man die Jungpflanzen kühl.
## 6. Hygiene
Alte Töpfe werden vor dem Säen gewaschen, damit keine Pilze wie Pythium übertragen werden.
Substrat · nährstoffarm und locker
Die Aussaat hält man mit einem Vlies feucht, sonst trocknet die Oberfläche aus.`;
const F = (frage, antwort, satz) => ({ frage, antwort, satz });
const gut = [F('Wie lange dauert die Keimung bei Schnellkeimern?', '2 bis 3 Wochen', 'Schnellkeimer keimen innerhalb von 2 bis 3 Wochen.'),
  F('Warum wäscht man alte Töpfe vor dem Säen?', 'Damit keine Pilze wie Pythium übertragen werden.', 'Alte Töpfe werden vor dem Säen gewaschen, damit keine Pilze wie Pythium übertragen werden.')];

let t = mk({ [G]: { fragen: gut } }), r = await post(t.env, { name: 'Säen', text, n: 8 }), j = await r.json();
ok(r.status === 200 && j.fragen.length === 2 && j.fragen[0].f === gut[0].frage && j.fragen[0].a === '2 bis 3 Wochen' && text.includes(j.fragen[0].s), 'gute Fragen kommen mit Antwort und Satz aus dem Text');
ok(/Schnellkeimer keimen/.test(t.prompts[0]) && /Säen/.test(t.prompts[0]) && r.headers.get('cache-control') === 'no-store', 'die KI bekommt den Text, die Antwort wird nicht gespeichert');

// erfunden: Satz steht nicht im Text · Zahl stimmt nicht · Antwort hat nichts mit dem Text zu tun · keine Frage · doppelt
t = mk({ [G]: { fragen: [gut[0], F('Wie warm muss es sein?', '25 Grad', 'Die ideale Temperatur für alle Samen beträgt 25 Grad.'),
  F('Wie lange keimen Schnellkeimer?', '5 bis 6 Wochen', 'Schnellkeimer keimen innerhalb von 2 bis 3 Wochen.'),
  F('Womit deckt man ab?', 'Mit Rindenmulch, Kompost oder Schafwolle', 'Nach der Keimung stellt man die Jungpflanzen kühl.'),
  F('Alte Töpfe waschen', 'Damit keine Pilze übertragen werden', gut[1].satz), gut[0], F('', '', ''), null, 'x'] } });
j = await (await post(t.env, { name: 'Säen', text })).json();
ok(j.fragen.length === 1 && j.fragen[0].f === gut[0].frage, 'erfundene Sätze, falsche Zahlen, fremde Antworten, leere und doppelte fallen weg ' + j.fragen.length);

// die KI schreibt den Satz leicht anders ab: der echte Satz aus dem Text wird eingesetzt
t = mk({ [G]: { fragen: [F('Was macht man nach der Keimung mit den Jungpflanzen?', 'Man stellt sie kühl.', '«Nach der Keimung stellt man Jungpflanzen kühl»')] } });
j = await (await post(t.env, { name: 'Säen', text })).json();
ok(j.fragen.length === 1 && j.fragen[0].s === 'Nach der Keimung stellt man die Jungpflanzen kühl.', 'leicht anders abgeschrieben: es steht trotzdem der echte Satz da');
// Zeile aus einer Tabelle
t = mk({ [G]: { fragen: [F('Wie ist das Substrat für die Aussaat?', 'Nährstoffarm und locker', 'Substrat · nährstoffarm und locker')] } });
j = await (await post(t.env, { name: 'Säen', text })).json(); ok(j.fragen.length === 1, 'Antwort aus einer Tabellenzeile geht auch');
// ß und Ausführung: nur Text, Schweizer Schreibweise
t = mk({ [G]: { fragen: [F('Womit hält man die Aussaat <img src=x onerror=1> feucht?', 'Mit einem Vlies, das große Flächen bedeckt', 'Die Aussaat hält man mit einem Vlies feucht, sonst trocknet die Oberfläche aus.')] } });
j = await (await post(t.env, { name: 'Säen', text })).json(); ok(j.fragen.length === 1 && !/[<>ß]/.test(JSON.stringify(j)), 'keine spitzen Klammern, kein ß');
// schon gestellte Fragen nicht nochmals
t = mk({ [G]: { fragen: gut } }); j = await (await post(t.env, { name: 'Säen', text, alt: [gut[0].frage.toUpperCase()] })).json();
ok(j.fragen.length === 1 && j.fragen[0].f === gut[1].frage && /SCHNELLKEIMERN/.test(t.prompts[0]), 'schon gestellte Fragen kommen nicht nochmals');
// erste KI unbrauchbar -> zweite
t = mk({ [G]: 'weiss nicht', [L]: 'Hier: {"fragen":' + JSON.stringify(gut) + '} gern geschehen' }); j = await (await post(t.env, { name: 'Säen', text })).json();
ok(j.fragen.length === 2 && t.gefragt.length === 2, 'erste KI antwortet Unsinn: die zweite wird gefragt');
// nichts Brauchbares: leere Liste mit Grund, kein Fehler
t = mk({ [G]: { fragen: [] }, [L]: { fragen: [] } }); r = await post(t.env, { name: 'Säen', text }); j = await r.json(); ok(r.status === 200 && !j.fragen.length && j.grund, 'keine brauchbare Frage: leere Liste mit Grund');
// Kontingent leer
t = mk({ [G]: new Error('4006: you have used up your daily free allocation of 10,000 neurons'), [L]: new Error('4006: you have used up your daily free allocation of 10,000 neurons') }); r = await post(t.env, { name: 'Säen', text }); ok(r.status === 429, 'Gratis-Kontingent leer: 429');
// Grenzen
t = mk({ [G]: { fragen: gut } }); r = await post(t.env, { name: 'x', text: 'kurz' }); ok(r.status === 400 && !t.gefragt.length, 'zu wenig Text: 400, keine KI gefragt');
r = await post(t.env, { name: 'x', text }, 'https://evil.example'); ok(r.status === 403 && !t.gefragt.length, 'fremde Seite: 403');
await post(t.env, { name: 'x'.repeat(9999), text: text + ' Wort'.repeat(50000), alt: Array(5000).fill('Frage '.repeat(400)) }); ok(t.prompts[0].length < 24000, 'riesige Anfrage wird gekürzt ' + t.prompts[0].length);
r = await W.default.fetch(new Request(O + '/api/pw-fragen'), t.env, { waitUntil() {} }); ok(r.status !== 200 || (await r.text()) === '', 'GET gibt keine Fragen');
t = mk({ [G]: { fragen: gut } }); await post(t.env, { name: 'Säen', text }); await new Promise(r => setTimeout(r, 20)); ok(t.d.zaehler().fragen === 1 && !t.d.zaehler().angaben, 'wird in der KI-Übersicht gezählt');
{ const st = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => st(f, ms / 400, ...a);
  t = mk({ [L]: { fragen: gut } }); const orig = t.env.AI, run = orig.run; t.env.AI = { run: async (m, i) => m === G ? (t.gefragt.push(m), new Promise(() => {})) : run.call(orig, m, i) };
  const zeit = new Promise(res => st(() => res(null), 4000)); r = await Promise.race([post(t.env, { name: 'Säen', text, n: 8 }), zeit]); j = r ? await r.json() : {}; ok(r && j.fragen.length === 2 && t.gefragt.join() === [G, L].join(), 'langsame KI: nach einer halben Minute fragt es die nächste dazu'); globalThis.setTimeout = st; }
/* Cloudflare für heute leer, die letzte freie KI macht gerade Pause (15 Sekunden): die Antwort sagt, wann es wieder geht. Ist keine mehr frei, kommt keine Zeit. */
{ const leer = new Error('4006: you have used up your daily free allocation of 10,000 neurons'), S2 = '@cf/meta/llama-4-scout-17b-16e-instruct', A3 = { [G]: leer, [L]: leer, [S2]: leer };
  t = mk(A3); t.d.env.GEMINI_API_KEY = 'AIzaTest'; t.d.setze('gemini_letzt', Date.now()); r = await post(t.env, { name: 'Säen', text, n: 8 }); let s = +r.headers.get('retry-after'); ok(r.status === 429 && s >= 3 && s <= 16, 'alle kurz besetzt: 429 mit Wartezeit ' + s);
  t = mk(A3); r = await post(t.env, { name: 'Säen', text, n: 8 }); ok(r.status === 429 && !r.headers.get('retry-after'), 'für heute leer: 429 ohne Wartezeit');
  t = mk(A3); t.d.env.GEMINI_API_KEY = 'AIzaTest'; t.d.zaehle('gemini', 700); r = await post(t.env, { name: 'Säen', text, n: 8 }); ok(r.status === 429 && !r.headers.get('retry-after'), 'Tagesgrenze der letzten KI erreicht: keine Wartezeit'); }
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
