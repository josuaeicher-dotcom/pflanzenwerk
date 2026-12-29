// Test: «Wird laufend besser». Alte Urteile werden nachgeprüft: nur Gratis-KIs, nur wenn nichts Neues wartet, mit Tagesgrenze; Fehler werden korrigiert,
// gut bestätigte Urteile kippen nicht wegen eines einzelnen Widerspruchs.   node werkzeug/test/t_nachpruefung.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker('worker.js', true);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
let T = Date.UTC(2026, 11, 22, 12, 0, 0);
const WORT = { pflanze: 'PLANT', blatt: 'LEAF', bluete: 'FLOWER', x: 'OTHER' };
let sagt = {}, req = [], weg = new Set(), kaputt = new Set();   // was eine KI zum Foto sagt
globalThis.fetch = async (u, o) => {
  u = String(u.url || u);
  if (/^https:\/\/upload\.wikimedia\.org\//.test(u)) return weg.has(u) ? new Response('', { status: 404 }) : kaputt.has(u) ? new Response('', { status: 503 }) : new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
  const ki = u.includes('groq') ? 'groq' : u.includes('z.ai') ? 'zai' : u.includes('google') ? 'gemini' : u.includes('cohere') ? 'cohere' : u.includes('moondream') ? 'moondream' : '?';
  req.push(ki); const w = WORT[sagt[ki] || sagt.alle];
  return Response.json(ki === 'cohere' ? { message: { content: [{ type: 'text', text: w }] }, usage: {} } : ki === 'moondream' ? { answer: w } : { choices: [{ message: { content: w } }], usage: { total_tokens: 900, prompt_tokens: 890, completion_tokens: 10 } });
};
const ALT = 25 * 864e5, bild = i => `https://upload.wikimedia.org/n${i}.jpg`;
function neu(env = { GROQ_API_KEY: 'g', ZAI_API_KEY: 'z', GEMINI_API_KEY: 'x' }) {
  const d = new W.FotoGedaechtnis(neuesCtx(), env); d.jetzt = () => T; d.setze('aufgeraeumt', '2'); d.warte = async () => {}; d.setze('cf_leer', d.heute()); req = []; weg.clear(); kaputt.clear(); return d;
}
/* eine Pflanze mit n Fotos, alle mit altem Urteil */
function pflanze(d, la, ids, k = 'blatt', von = 'groq+zai', alt = ALT) {
  d.sql.exec('INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', la, T, T);
  d.listeMerken(la, '', ids.map(i => ({ u: bild(i), k: 'blatt', z: 1 })));
  for (const i of ids) { d.merke(bild(i), { k, q: 2, von }); d.sql.exec('UPDATE foto SET t=? WHERE u=?', T - alt, bild(i)); }
}
const foto = (d, i) => d.sql.exec('SELECT k, von, g, t FROM foto WHERE u=?', bild(i)).one();
const pausenWeg = d => { for (const id of ['groq', 'zai', 'cohere', 'moondream', 'gemini', 'cheapllm']) d.setze(id + '_pause', '0'); };

/* 1) Regeln */
{ const d = neu(), R = (g, von, ak, nk, nv = 'groq+zai') => d.nachUrteil({ g, von, k: ak, q: 2 }, { k: nk, q: 3, von: nv });
  let r = R(null, 'groq+zai', 'blatt', 'bluete'); ok(r.neu && r.k === 'bluete' && r.g === 2, 'zwei KIs widersprechen einem einmal geprüften Urteil: korrigiert');
  r = R(null, 'gemini', 'blatt', 'blatt'); ok(!r.neu && r.g === 2, 'Gemini allein, jetzt von zweien bestätigt: sicherer');
  r = R(3, 'groq+zai', 'blatt', 'bluete'); ok(!r.neu && r.k === 'blatt' && r.g === 1, 'schon einmal bestätigt: ein Widerspruch reicht nicht');
  r = R(r.g, r.von, r.k, 'bluete'); ok(r.neu && r.k === 'bluete', 'zweiter Widerspruch hintereinander: korrigiert');
  r = R(4, 'groq+zai', 'blatt', 'blatt'); ok(r.g === 4, 'Sicherheit höchstens 4');
  r = R(2, 'groq+zai', 'blatt', null, 'uneinig'); ok(!r.neu && r.k === 'blatt', 'drei KIs uneinig: altes Urteil bleibt');
  r = R(null, 'uneinig', null, 'pflanze'); ok(r.neu && r.k === 'pflanze', 'früher aussortiert, jetzt klar: kommt zurück'); }

/* 2) Nachprüfung: nur alte Fotos, nur Gratis-KIs */
{ const d = neu(); pflanze(d, 'Acer campestre', [1, 2, 3]); d.merke(bild(9), { k: 'blatt', q: 2, von: 'groq+zai' });
  d.listeMerken('Acer campestre', '', [1, 2, 3, 9].map(i => ({ u: bild(i), k: 'blatt', z: 1 }))); sagt = { alle: 'blatt' };
  const vor = d.zaehler().fo || 0, r = await d.nachschicht(false);
  ok(r.art === 'nach' && r.geprueft === 3 && r.korrigiert === 0, 'drei alte Fotos nachgeprüft, das frische nicht ' + JSON.stringify(r));
  ok(!req.includes('gemini') && req.includes('groq') && req.includes('zai'), 'nur Gratis-KIs gefragt: ' + [...new Set(req)].join(', '));
  ok(foto(d, 1).g === 3 && foto(d, 1).t === T && (d.zaehler().fo || 0) === vor && d.zaehler().np === 3, 'bestätigt, Datum neu, zählt nicht als neues Foto');
  ok((await d.nachschicht(false)).art === 'ruhe', 'danach nichts mehr fällig'); }

/* 3) korrigieren und zeigen */
{ const d = neu(); pflanze(d, 'Betula pendula', [11, 12]); sagt = { alle: 'bluete' }; const r = await d.nachschicht(true);
  ok(r.korrigiert === 2 && foto(d, 11).k === 'bluete' && d.liste({ la: 'Betula pendula' }).out.bluete.length === 2, 'falsches Urteil korrigiert, die Fotoliste zeigt es richtig');
  const env = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => d } }; const echt = Date.now; Date.now = () => T;
  const h = await (await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-stand', { headers: { accept: 'text/html' } }), env, { waitUntil() {} })).text(); Date.now = echt;
  ok(/Wird laufend besser/.test(h) && /<i>Betula pendula<\/i>: Blatt → Blüte/.test(h) && /Heute nachgeprüft[\s\S]{0,40}2 von 400/.test(h) && !/NaN|undefined/.test(h), 'KI-Übersicht zeigt Nachprüfung und Korrektur'); }

/* 4) Neues geht vor, Tagesgrenze, keine freie Gratis-KI */
{ const d = neu(); pflanze(d, 'Acer campestre', [21]); d.vormerken(bild(29), 'Acer campestre', 'Baum', 1);
  ok((await d.nachschicht(true)).art === 'ruhe' && !req.length, 'wartet ein neues Foto: keine Nachprüfung'); }
{ const d = neu(); pflanze(d, 'Acer campestre', [22]); d.vormerken(bild(28), 'Acer campestre', 'Baum', 1); sagt = { alle: 'blatt' };
  const r = await d.nachschicht(false, true); ok(r.art === 'nach' && r.geprueft === 1 && !req.includes('gemini'), 'nebenbei geht es auch, wenn neue Fotos warten (ohne Gemini) ' + JSON.stringify(r));
  d.zaehle('np', 99); pflanze(d, 'Betula pendula', [23]); req = []; ok((await d.nachschicht(true, true)).art === 'ruhe' && !req.length, 'nebenbei höchstens 100 pro Tag'); }
/* jede zehnte Minute gehört den alten Fotos, die anderen den neuen */
{ const lauf = async min => { const d = neu(); pflanze(d, 'Acer campestre', [24]); d.vormerken(bild(27), 'Acer campestre', 'Baum', 1); sagt = { alle: 'blatt' }; d.erinnern = async () => {};
    await W.default.scheduled({ cron: '* 4-20 * * *', scheduledTime: Date.UTC(2026, 11, 22, 12, min) }, { FOTOS: { idFromName: n => n, get: () => d } }, { waitUntil() {} }); return [d.zaehler().np || 0, foto(d, 24).g || 0, JSON.parse(d.wert('lauf_tag') || '{}').art]; };
  const a = await lauf(5), b = await lauf(6); ok(a[0] === 1 && a[1] === 3 && a[2] === 'nach' && b[0] === 0 && b[2] !== 'nach', 'Minutentakt: ' + JSON.stringify([a, b])); }
{ const d = neu(); pflanze(d, 'Acer campestre', [31]); d.zaehle('np', 200);
  ok((await d.nachschicht(false)).art === 'ruhe' && (await d.nachschicht(true)).geprueft === 1, 'am Tag höchstens 200, den Rest erst in der Nacht');
  d.zaehle('np', 199); pflanze(d, 'Betula pendula', [32]); ok((await d.nachschicht(true)).art === 'ruhe', 'höchstens 400 pro Tag'); }
{ const d = neu({ GEMINI_API_KEY: 'x' }); pflanze(d, 'Acer campestre', [41]); ok((await d.nachschicht(true)).art === 'ruhe' && !req.length, 'nur Gemini frei: keine Nachprüfung, kostet nichts'); }

/* 5) nur eine KI frei: gar nicht anfangen (ihre Stimme würde verpuffen). Fällt die zweite mittendrin aus: Stimme merken, später weiter */
{ const d = neu(); pflanze(d, 'Acer campestre', [51]); sagt = { alle: 'bluete' }; d.setze('zai_pause', String(T + 36e5));
  ok((await d.nachschicht(true)).art === 'ruhe' && !req.length && foto(d, 51).k === 'blatt', 'nur eine Gratis-KI frei: nichts verbrauchen');
  d.setze('nach_liste', JSON.stringify([{ u: bild(51), la: 'Acer campestre', typ: 'Baum', n: 1, st: [{ k: 'bluete', id: 'zai' }] }]));
  await d.nachschicht(true); ok(foto(d, 51).k === 'bluete' && req.join() === 'groq', 'schon eine Stimme gemerkt: eine zweite KI genügt'); }
{ const d = neu(); pflanze(d, 'Acer campestre', [52]); const echt = d.kiRuf.bind(d); d.kiRuf = async (ki, ...a) => ki.id === 'zai' ? null : echt(ki, ...a);
  await d.nachschicht(true); const L = d.json('nach_liste', []); ok(foto(d, 52).k === 'blatt' && L.length === 1 && L[0].st.length === 1, 'zweite KI antwortet nicht: Stimme gemerkt, altes Urteil bleibt');
  for (let i = 0; i < 8; i++) { d.setze('groq_pause', '0'); d.setze('zai_pause', '0'); d.nachListe = () => []; await d.nachschicht(true); }
  ok(!d.json('nach_liste', []).length && foto(d, 52).k === 'blatt' && req.filter(x => x === 'groq').length === 1, 'nach 6 Versuchen aufgegeben, nichts hängt, Groq nur einmal gefragt'); }

/* 6) gelöschte Fotos */
{ const d = neu(); pflanze(d, 'Acer campestre', [61, 62]); weg.add(bild(61)); kaputt.add(bild(62)); sagt = { alle: 'blatt' }; await d.nachschicht(true);
  ok(foto(d, 61).k === null && foto(d, 61).von === 'weg' && d.liste({ la: 'Acer campestre' }).offen === 0, 'Foto gibt es nicht mehr (404): verschwindet von der Seite');
  ok(foto(d, 62).k === 'blatt', 'Bildserver nur überlastet (503): Foto bleibt'); }

/* 7) viele Pflanzen, nichts fällig: liest nicht dauernd die ganze Tabelle */
{ const d = neu(); for (let i = 0; i < 30; i++) pflanze(d, 'Testus p' + i, [100 + i], 'blatt', 'groq+zai', 864e5);
  let n = 0; for (let i = 0; i < 10; i++) { await d.nachschicht(true); if (+(d.wert('nach_pause') || 0) > T) { n = i; break; } }
  ok(n > 0 && !req.length, 'ganze Runde ohne fällige Fotos: Pause (nach ' + n + ' Takten)'); }

/* 8) Cron: läuft, wenn sonst nichts zu tun ist */
{ const d = neu(), LISTE = [...new Set(d.sql.exec('SELECT la FROM pflanze').toArray())]; const env = { FOTOS: { idFromName: n => n, get: () => d } };
  d.arbeit = async () => ({ art: 'ruhe' }); pflanze(d, 'Acer campestre', [71]); sagt = { alle: 'blatt' };
  await W.default.scheduled({ cron: '* 21-23 * * *' }, env, { waitUntil() {} }); ok(foto(d, 71).g === 3 && d.json('lauf_nacht', {}).art === 'nach', 'Nachtschicht prüft nach, wenn sonst nichts zu tun ist'); }

/* 9) Fotoliste wächst, höchstens 60, schwache fallen weg */
{ const d = neu(); pflanze(d, 'Acer campestre', Array.from({ length: 50 }, (_, i) => 200 + i)); for (let i = 0; i < 10; i++) d.merke(bild(200 + i), { k: null, q: null, von: 'uneinig' });
  const n = d.listeErgaenzen('Acer campestre', '', Array.from({ length: 24 }, (_, i) => ({ u: bild(300 + i), k: 'blatt', z: 1 }))), c = JSON.parse(d.sql.exec("SELECT j FROM liste WHERE la='Acer campestre'").one().j).c;
  ok(n === 24 && c.length === 60 && !c.some(x => /n20\d\.jpg/.test(x.u)) && c.filter(x => /n3\d\d/.test(x.u)).length === 24, 'volle Liste: aussortierte fallen zuerst weg, 24 neue kommen dazu'); }
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
