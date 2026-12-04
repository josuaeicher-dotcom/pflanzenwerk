// Test: bezahlte KI (Gemini), gemerkte Stimmen und Tagschicht.
// Aufruf im Josua-Repo: node werkzeug/test/t_gemini.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
let GEM = null;
const neu = (env = {}) => { const d = new W.FotoGedaechtnis(neuesCtx(), env); d.setze('cf_leer', d.heute()); return d; };

{ /* 1. Gemini steht zuletzt in der Kette und darf allein entscheiden */
  const d = neu(), gefragt = [];
  d.kiZu = ki => { if (ki.id === 'gemini') GEM = ki; return ki.id !== 'gemini'; };
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: 'FLOWER' }; };
  const r = await d.urteil('Rosa canina', 'Strauch', 'IMG');
  ok(r && r.k === 'bluete' && r.von === 'gemini' && gefragt.join() === 'gemini', 'nur Gemini frei: entscheidet allein');
  ok(d.zaehler().rAllein === 1, 'Zähler «Bezahlte KI hat allein entschieden»');
}
{ /* 2. Gratis-KI zuerst; Gemini bestätigt eine wartende Stimme */
  const d = neu(), gefragt = [];
  d.kiZu = ki => !['groq', 'gemini'].includes(ki.id);
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: 'LEAF' }; };
  const r = await d.urteil('Acer campestre', 'Baum', 'IMG');
  ok(r && r.k === 'blatt' && gefragt.join() === 'groq,gemini' && r.von === 'groq+gemini', 'Groq zuerst, Gemini bestätigt');
  ok(d.zaehler().rEinig === 1, 'zählt als einig');
}
{ /* 3. Ohne Gemini-Schlüssel ist Gemini zu, Foto wartet */
  const d = neu();
  const gem = GEM;
  if (gem) ok(d.kiZu(gem), 'ohne GEMINI_API_KEY: Gemini nicht frei');
  d.kiZu = ki => ki.id !== 'groq';
  d.kiRuf = async () => ({ text: 'LEAF' });
  ok((await d.urteil('A', 'Baum', 'IMG')) === null, 'nur eine Gratis-KI frei: Foto wartet');
}
{ /* 4. Gemerkte Stimme: beim nächsten Mal reicht eine zweite KI */
  const d = neu(), u = 'https://x.test/a.jpg', gefragt = [];
  d.kiZu = ki => ki.id !== 'groq';
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: 'LEAF' }; };
  ok((await d.urteil('A', 'Baum', 'IMG', u)) === null, 'erste Runde: nur Groq frei, wartet');
  ok(d.vormerken(u, 'A', 'Baum', 1) === true, 'Foto in die Warteschlange');
  ok(d.stimmenLesen(u).length === 1 && d.stimmenLesen(u)[0].id === 'groq', 'Groqs Stimme ist mit dem Foto gespeichert');
  d.stNeu = null;
  ok(d.stimmenLesen(u).length === 1, 'Stimme steht in der Datenbank, nicht nur im Speicher');
  d.kiZu = ki => ki.id !== 'zai';
  const r = await d.urteil('A', 'Baum', 'IMG', u);
  ok(r && r.k === 'blatt' && /groq/.test(r.von) && /zai/.test(r.von) && gefragt.join() === 'groq,zai', 'zweite Runde: Z.ai sagt dasselbe, Foto zählt');
}
{ /* 5. Kosten: Gemini-Rechnung */
  const d = neu({ GEMINI_API_KEY: 'x' });
  const gem = GEM;
  ok(gem && gem.bezahlt && gem.allein && gem.secret === 'GEMINI_API_KEY', 'Gemini: bezahlt, allein, Secret GEMINI_API_KEY');
  if (gem) {
    ok(!d.kiZu(gem), 'mit Schlüssel: Gemini frei');
    d.zaehle('gemini', gem.tagMax);
    ok(d.kiZu(gem), `nach ${gem.tagMax} Anfragen pro Tag: Gemini zu`);
  }
}
{ /* 6. Tagschicht: ruht ohne wartende Fotos */
  const d = neu();
  const r = await d.tagschicht();
  ok(r && r.art === 'ruhe', 'keine wartenden Fotos: Tagschicht ruht');
}
{ /* 7. Team: Reihe = Cloudflare, Groq, Z.ai, …; start=2 beginnt bei Z.ai */
  const d = neu(), gefragt = [];
  d.kiZu = ki => !['groq', 'zai'].includes(ki.id);
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: 'LEAF' }; };
  await d.urteil('A', 'Baum', 'IMG', null, 2);
  ok(gefragt.join() === 'zai,groq', 'start=2: Z.ai zuerst, dann Groq');
}
{ /* 8. Mehrere Fotos gleichzeitig: besetzte Gratis-KI → warten, nicht die bezahlte fragen */
  const d = neu({ GROQ_API_KEY: 'g', ZAI_API_KEY: 'z', GEMINI_API_KEY: 'x' }), gefragt = []; let lauf = {}, max = {};
  d.kiRuf = async ki => { gefragt.push(ki.id); lauf[ki.id] = (lauf[ki.id] || 0) + 1; max[ki.id] = Math.max(max[ki.id] || 0, lauf[ki.id]); await new Promise(r => setTimeout(r, 20)); lauf[ki.id]--; return { text: 'LEAF' }; };
  const rs = await Promise.all([0, 1, 2].map(i => d.urteil('A', 'Baum', 'IMG', null, i)));
  ok(rs.every(r => r && r.k === 'blatt' && /groq/.test(r.von) && /zai/.test(r.von)), 'drei Fotos gleichzeitig: alle von Groq und Z.ai bestätigt');
  ok(!gefragt.includes('gemini'), 'Gemini nicht gefragt, solange Gratis-KIs nur besetzt sind');
  ok(max.groq <= 3 && max.zai === 1, 'Grenzen eingehalten: Groq höchstens 3, Z.ai höchstens 1 gleichzeitig');
}
{ /* 8a. Sparsam: nach einer Gemini-Anfrage 15 Sekunden Pause, höchstens 700 pro Tag */
  const d = neu({ GEMINI_API_KEY: 'x' }), gem = GEM; let t = Date.UTC(2026, 11, 3, 10);
  d.jetzt = () => t; d.setze('cf_leer', d.heute());
  ok(gem && gem.tagMax === 700 && gem.abstand === 15000 && gem.gleich === 1, 'Gemini: 700 pro Tag, 15 s Pause, 1 gleichzeitig');
  d.kiRuf = async ki => { d.setze(ki.id + '_letzt', t); return { text: 'LEAF' }; };
  ok(!d.kiZu(gem), 'vor der ersten Anfrage frei');
  await d.urteil('A', 'Baum', 'IMG');
  ok(d.kiZu(gem, false, true), 'direkt danach: Pause');
  t += 16e3;
  ok(!d.kiZu(gem, false, true), 'nach 16 Sekunden wieder frei');
}
{ /* 8b. Gemini und eine Gratis-KI uneinig, keine dritte frei: Gemini entscheidet */
  const d = neu(), gefragt = [];
  d.kiZu = ki => !['groq', 'gemini'].includes(ki.id);
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: ki.id === 'groq' ? 'FLOWER' : 'LEAF' }; };
  const r = await d.urteil('A', 'Baum', 'IMG');
  ok(r && r.k === 'blatt' && r.von === 'gemini', 'uneinig, keine dritte KI frei: Gemini entscheidet');
}
{ /* 9. Cloudflare ist kein Chef: die Jury ist eine Stimme, ein Foto braucht eine zweite KI */
  const AI = { run: async () => ({ answers: { organ: { choice: 'blatt', confidence: 0.9 }, quality: { score: 3 } } }) };
  let d = new W.FotoGedaechtnis(neuesCtx(), { AI, GROQ_API_KEY: 'g' }); const gefragt = [];
  d.kiRuf = async ki => { gefragt.push(ki.id); return { text: 'LEAF' }; };
  let r = await d.urteil('Acer campestre', 'Baum', 'IMG');
  ok(r && r.k === 'blatt' && r.von === 'cf+groq' && gefragt.join() === 'groq', 'Cloudflare + Groq einig: Foto zählt erst mit zwei Stimmen');
  ok(r && r.q != null, 'Bildqualität von Cloudflare wird mitgespeichert');
  gefragt.length = 0; r = await d.urteil('Acer campestre', 'Baum', 'IMG', null, 1);
  ok(r && r.von === 'groq+cf' && gefragt[0] === 'groq', 'start=1: Groq zuerst, dann Cloudflare');
  d = new W.FotoGedaechtnis(neuesCtx(), { AI });
  r = await d.urteil('Acer campestre', 'Baum', 'IMG');
  ok(r && r.k === 'blatt' && r.von === 'cf', 'keine andere KI mit Schlüssel: Cloudflare entscheidet allein');
  d = new W.FotoGedaechtnis(neuesCtx(), { AI, GROQ_API_KEY: 'g' }); d.kiZu = () => true;
  ok((await d.urteil('A', 'Baum', 'IMG')) === null, 'nur Cloudflare frei, andere KI am Limit: Foto wartet (Stimme gemerkt)');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
