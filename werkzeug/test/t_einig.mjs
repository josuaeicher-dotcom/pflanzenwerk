// Test: Reserve-KIs arbeiten zusammen. Ein Foto gilt erst, wenn zwei KIs dasselbe sagen.
// Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_einig.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker('worker.js', true);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const mit = antworten => {
  const d = new W.FotoGedaechtnis(neuesCtx(), {});
  d.setze('cf_leer', d.heute());
  const gefragt = [];
  d.kiZu = ki => !(ki.id in antworten);
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: antworten[ki.id] }; };
  return { d, gefragt };
};
const ids = (await (async () => { const { d } = mit({}); return []; })(), ['groq', 'zai', 'cohere', 'moondream', 'cheapllm', 'siliconflow', 'pollinations']);
const [a, b, c] = ids;
let t = mit({ [a]: 'LEAF', [b]: 'LEAF', [c]: 'FLOWER' });
let r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r && r.k === 'blatt' && t.gefragt.length === 2, 'zwei einig: Blatt, die dritte wird gar nicht gefragt');
ok(r && /groq/.test(r.von) && /zai/.test(r.von), 'beide KIs als Urheber gemerkt');
t = mit({ [a]: 'LEAF', [b]: 'FLOWER', [c]: 'FLOWER' });
r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r && r.k === 'bluete' && t.gefragt.length === 3, 'uneinig: die dritte entscheidet (Mehrheit Blüte)');
t = mit({ [a]: 'LEAF' });
r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r === null, 'nur eine KI frei: nicht allein entscheiden, Foto wartet');
t = mit({ [a]: 'LEAF', [b]: 'FLOWER' });
r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r === null, 'zwei uneinig, keine dritte frei: Foto wartet');
t = mit({ [a]: 'LEAF', [b]: 'FLOWER', [c]: 'PLANT' });
r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r && r.k === null && r.von === 'uneinig', 'drei verschiedene Antworten: Foto aussortiert (zu unklar)');
t = mit({ [a]: 'hmm', [b]: 'LEAF', [c]: 'LEAF' });
r = await t.d.urteil('Acer campestre', 'Baum', 'IMG');
ok(r && r.k === 'blatt', 'unbrauchbare Antwort zählt nicht, die nächsten zwei sind einig');
{ /* Zähler für die KI-Übersicht: wie oft einig, dritte nötig, aussortiert, gewartet */
  let t2 = mit({ groq: 'LEAF', zai: 'LEAF' }); await t2.d.urteil('A', 'Baum', 'IMG');
  t2.d.kiZu = ki => !(['groq', 'zai', 'cohere'].includes(ki.id)); const ant = { groq: 'LEAF', zai: 'FLOWER', cohere: 'FLOWER' };
  t2.d.kiRuf = async ki => ({ text: ant[ki.id] }); await t2.d.urteil('A', 'Baum', 'IMG');
  ant.cohere = 'PLANT'; await t2.d.urteil('A', 'Baum', 'IMG');
  t2.d.kiZu = ki => ki.id !== 'groq'; await t2.d.urteil('A', 'Baum', 'IMG');
  const z = t2.d.zaehler();
  ok(z.rEinig === 1 && z.rDritte === 1 && z.rUneinig === 1 && z.rWartet === 1, 'Zähler: 1 einig, 1 dritte entschied, 1 aussortiert, 1 gewartet');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
