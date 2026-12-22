// Test: Minutentakt der Fotoprüfung. Nur Fotos laden, die jetzt weiterkommen; bis drei Fotos pro Minute mit der bezahlten KI; Pausen wachsen bei Dauerlimit.
// Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_schicht.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
let geladen = [];
globalThis.fetch = async u => { u = String(u.url || u); geladen.push(u); if (/wikimedia\.org/.test(u)) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } }); throw new Error('unerwartet ' + u); };
const T0 = Date.UTC(2026, 11, 22, 15);
/* frei: diese KIs haben einen Schlüssel und antworten; Cloudflare ist am Tageslimit */
const neu = (frei, antwort = () => 'LEAF') => {
  const S = { groq: 'GROQ_API_KEY', zai: 'ZAI_API_KEY', cohere: 'COHERE_API_KEY', moondream: 'MOONDREAM_API_KEY', gemini: 'GEMINI_API_KEY' };
  const d = new W.FotoGedaechtnis(neuesCtx(), Object.fromEntries(frei.map(f => [S[f], 'x']))); d.t0 = Date.now(); d.jetzt = () => T0 + (Date.now() - d.t0); d.setze('cf_leer', d.heute()); d.bezAbstand = 30; d.rufe = [];
  d.kiRuf = async ki => { if (ki.abstand) d.setze(ki.id + '_letzt', d.jetzt()); d.rufe.push({ id: ki.id, t: Date.now() }); await new Promise(r => setTimeout(r, 3)); return { text: antwort(ki.id) }; };
  return d;
};
const U = i => 'https://upload.wikimedia.org/f' + i + '.jpg', rein = (d, n, st) => { for (let i = 0; i < n; i++) { d.vormerken(U(i), 'Acer campestre', 'Baum', 1); if (st) d.sql.exec('UPDATE offen SET st=? WHERE u=?', JSON.stringify(st), U(i)); } geladen = []; };
const offen = d => d.sql.exec('SELECT COUNT(*) AS n FROM offen').one().n;

{ /* 1. nur Moondream frei, alle haben Moondreams Stimme schon: nichts laden */
  const d = neu(['moondream']); rein(d, 12, [{ k: 'blatt', id: 'moondream' }]);
  const r = await d.schicht(); ok(r.geprueft === 0 && r.offen === 12 && geladen.length === 0 && !d.rufe.length, 'keine KI kann etwas Neues beitragen: kein einziges Foto geladen');
}
{ /* 2. erste Stimmen sammeln, danach nicht mehr laden */
  const d = neu(['moondream']); rein(d, 5);
  await d.schicht(); ok(geladen.length === 5 && d.rufe.length === 5 && offen(d) === 5, 'ohne Stimme: jedes Foto bekommt seine erste');
  geladen = []; await d.schicht(); ok(geladen.length === 0 && d.rufe.length === 5, 'nächste Minute: nichts doppelt geladen');
}
{ /* 3. bezahlte KI: genau drei Fotos pro Durchgang, nacheinander mit Abstand, der Rest wartet */
  const d = neu(['moondream', 'gemini']); rein(d, 12, [{ k: 'blatt', id: 'moondream' }]);
  const r = await d.schicht(), g = d.rufe.filter(x => x.id === 'gemini').map(x => x.t).sort((a, b) => a - b);
  ok(r.geprueft === 3 && offen(d) === 9 && geladen.length === 3 && g.length === 3, 'mit bezahlter KI: drei Fotos fertig, nur diese drei geladen');
  ok(g[1] - g[0] >= 25 && g[2] - g[1] >= 25, 'Abstand zwischen den Anfragen ' + (g[1] - g[0]) + ' und ' + (g[2] - g[1]) + ' ms');
  ok(d.bezSlot === 0 && d.kiZu(W.default && { id: 'gemini', url: 'x', abstand: 15e3 }, false, true), 'nach dem Durchgang gilt für Klicks auf der Seite wieder die lange Pause');
  ok(d.sql.exec('SELECT von FROM foto LIMIT 1').one().von === 'moondream+gemini', 'zwei Stimmen einig');
}
{ /* 4. gemischt: Fotos ohne Stimme und zwei Gratis-KIs frei: ohne die bezahlte */
  const d = neu(['groq', 'moondream', 'gemini']); rein(d, 10);
  const r = await d.schicht(); ok(r.geprueft === 8 && !d.rufe.some(x => x.id === 'gemini'), 'zwei Gratis-KIs frei: acht Fotos fertig, die bezahlte nicht gefragt');
}
{ /* 5. die vordersten kommen nicht weiter, weiter hinten schon */
  const d = neu(['moondream']); rein(d, 20, [{ k: 'blatt', id: 'moondream' }]);
  for (let i = 15; i < 18; i++) d.sql.exec('UPDATE offen SET st=? WHERE u=?', JSON.stringify([{ k: 'blatt', id: 'groq' }]), U(i));
  const r = await d.schicht(); ok(r.geprueft === 3 && geladen.length === 3 && geladen.every(u => /f1[567]\.jpg/.test(u)), 'überspringt Fotos, die gerade nicht weiterkommen');
}
{ /* 6. zwei Stimmen uneinig: nur mit einer dritten KI laden */
  const st = [{ k: 'blatt', id: 'moondream' }, { k: 'bluete', id: 'groq' }]; let d = neu(['moondream', 'groq']); rein(d, 3, st); await d.schicht(); ok(geladen.length === 0, 'uneinig und keine dritte KI: warten, nicht laden');
  d = neu(['moondream', 'groq', 'gemini']); rein(d, 3, st); const r = await d.schicht(); ok(r.geprueft === 3 && d.sql.exec("SELECT COUNT(*) AS n FROM foto WHERE k='blatt'").one().n === 3, 'die bezahlte KI entscheidet als dritte');
}
{ /* 7. Tagesgrenze der bezahlten KI */
  const d = neu(['moondream', 'gemini']); rein(d, 6, [{ k: 'blatt', id: 'moondream' }]); d.zaehle('gemini', 700);
  const r = await d.schicht(); ok(r.geprueft === 0 && geladen.length === 0, 'Tagesgrenze der bezahlten KI erreicht: nichts geladen, nichts bezahlt');
}
{ /* 8. Dauerlimit: 1, 2, 4, 8, 15 Minuten; gleichzeitige Fehler zählen einmal; nach einem Erfolg wieder von vorne */
  const d = new W.FotoGedaechtnis(neuesCtx(), { ZAI_API_KEY: 'x' }); let t = T0, gut = false; d.jetzt = () => t;
  globalThis.fetch = async () => gut ? Response.json({ choices: [{ message: { content: 'LEAF' } }], usage: { total_tokens: 9 } }) : new Response('rate limit', { status: 429 });
  let zai = null; const kz = d.kiZu.bind(d); d.kiZu = (ki, ...a) => { if (ki.id === 'zai') zai = ki; return kz(ki, ...a); }; d.reserveFrei();
  const dauer = []; for (let i = 0; i < 6; i++) { await Promise.all([d.kiRuf(zai, 'x', 'data:image/jpeg;base64,AA'), d.kiRuf(zai, 'x', 'data:image/jpeg;base64,AA')]); dauer.push(Math.round((d.kiPause('zai') - t) / 6e4)); t = d.kiPause('zai') + 1; }
  ok(dauer.join() === '1,2,4,8,15,15', 'Pausen in Minuten: ' + dauer.join(', '));
  gut = true; const a = await d.kiRuf(zai, 'x', 'data:image/jpeg;base64,AA'); ok(a && !(d.kiPause('zai') > t) && !d.kiStand('zai').reihe, 'klappt wieder: Pause weg');
  gut = false; t += 1e3; await d.kiRuf(zai, 'x', 'data:image/jpeg;base64,AA'); ok(Math.round((d.kiPause('zai') - t) / 6e4) === 1, 'nächstes Limit: wieder nur eine Minute');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
