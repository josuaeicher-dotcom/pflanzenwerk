// Test: «Foto liess sich nicht laden» wird nach einem Tag nochmals geprüft.
// Aufruf: node werkzeug/test/t_unklar.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const d = new W.FotoGedaechtnis(neuesCtx(), {}); let t = Date.UTC(2026, 11, 4, 10); d.jetzt = () => t;
const u = 'https://upload.wikimedia.org/a/330px-x.jpg', g = 'https://upload.wikimedia.org/b/330px-y.jpg';
d.merke(u, { k: null, q: null, von: 'unklar' }); d.merke(g, { k: 'blatt', q: 3, von: 'groq+zai' });
ok(d.liesNeu([u, g]).has(u), 'gleich danach: «nicht ladbar» bleibt gemerkt');
t += 2 * 864e5;
let m = d.liesNeu([u, g]);
ok(!m.has(u) && m.has(g), 'nach 2 Tagen: «nicht ladbar» wird nochmals geprüft, gute Urteile bleiben');
const r = await d.vormerkenPflanze('Acer campestre', 'Baum', [{ u }, { u: g }], false);
ok(r.neu === 1, 'beim Nachschlagen kommt das «nicht ladbare» Foto wieder in die Warteschlange');
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
