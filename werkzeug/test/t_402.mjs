// Test: 402 (Gratis-Plan nicht aktiv) – kurze Pause, Grund sichtbar, «Selber testen» geht trotz Pause, Erfolg hebt die Pause auf
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const W = await ladeWorker('worker.js', true);
const d = new W.FotoGedaechtnis(neuesCtx(), { CHEAPLLM_API_KEY: 'sk-cheap-abc123abc123abc123' });
const ki = W.KI_LISTE ? W.KI_LISTE.find(k => k.id === 'cheapllm') : null;
let antwort = () => new Response('{"message":"Please activate the free plan","type":"payment_required"}', { status: 402 });
globalThis.fetch = async () => antwort();
const t0 = d.jetzt();
await d.kiRuf(ki || { id: 'cheapllm', name: 'CheapLLM', url: 'https://cheapllm.shop/v1/chat/completions', secret: 'CHEAPLLM_API_KEY', bild: 'm', text: 'm' }, 'x', null, 20);
const p = d.kiPause('cheapllm') - t0;
ok(p > 0 && p <= 36e5 + 5e3, '402: höchstens 1 Stunde Pause (war ' + Math.round(p / 6e4) + ' Min.)');
ok(/activate the free plan/.test(JSON.stringify(d.json('fehler', []))), '402: die Antwort des Anbieters steht in der Fehlerliste');
antwort = () => Response.json({ choices: [{ message: { content: 'Feldahorn' } }], usage: { total_tokens: 9 } });
d.setze('test_t', 0);
const r = await d.test({ ki: 'cheapllm', art: 'text' });
ok(!r.fehler && r.richtig, '«Selber testen» geht trotz 402-Pause (nach dem Einschalten sofort prüfbar): ' + JSON.stringify(r).slice(0, 120));
ok(d.kiPause('cheapllm') <= d.jetzt(), 'erfolgreiche Antwort hebt die Pause auf');
/* So läuft es auf der Seite: CheapLLM hat seit dem 14.12.2026 keine Gratis-Stufe mehr und wird nicht mehr gefragt, auch wenn der Schlüssel noch da ist */
{ const E = await ladeWorker(), e = new E.FotoGedaechtnis(neuesCtx(), { CHEAPLLM_API_KEY: 'sk-cheap-abc123abc123abc123', GROQ_API_KEY: 'g' }); let rufe = 0; antwort = () => { rufe++; return Response.json({ error: 'x' }, { status: 402 }); };
  const s = await e.stand(), k = s.kis.find(x => x.id === 'cheapllm'); ok(!!k.eingestellt, 'CheapLLM ist als abgeschaltet markiert');
  const t = await e.test({ ki: 'cheapllm', art: 'text' }); ok(/eingestellt/.test(t.fehler || '') && !rufe, 'CheapLLM wird nicht mehr gefragt: ' + t.fehler);
  const html = await (await E.default.fetch(new Request('https://x.example/api/fotos-stand', { headers: { accept: 'text/html' } }), { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => e }, CHEAPLLM_API_KEY: 'x', GROQ_API_KEY: 'g' }, { waitUntil() {} })).text();
  ok(!/Das musst du tun/.test(html) && /CheapLLM/.test(html), 'KI-Übersicht: keine Aufgabe mehr wegen CheapLLM, der Name steht aber noch da'); }
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
