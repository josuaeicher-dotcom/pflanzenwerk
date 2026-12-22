// Test: fertige Fotoliste je Pflanze auf dem Server (/api/fotos-liste). Vorlage: t_nacht.mjs.
// Test: Nachtschicht (Cron) und Nachschlagen auf dem Server. Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_nacht.mjs
import fs from 'fs';
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
const src = fs.readFileSync('worker.js', 'utf8');
const m = /const LISTE = (\[.*?\]);\n/s.exec(src);
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok', msg) };
if (!m) { console.log('FAIL LISTE fehlt im Worker'); console.log('FEHLER 1'); process.exit(1); }
const LISTE = JSON.parse(m[1]);
ok(LISTE.length > 100 && LISTE.every(p => p.la && typeof p.typ === 'string'), 'Liste beider Seiten im Worker: ' + LISTE.length);
ok(new Set(LISTE.map(p => p.la.toLowerCase().replace(/\s*×\s*|\s+x\s+/g, ' ').trim())).size === LISTE.length, 'Liste ohne doppelte Namen (auch «×» und «x» gelten als gleich)');
ok(LISTE.some(p => p.la === 'Pilea cadierei'), 'auch Pflanzen, die nur einen fertigen Steckbrief haben, bekommen geprüfte Fotos');
ok(!LISTE.some(p => /[‘’"]|\s(var\.|subsp\.|ssp\.|f\.)\s/.test(p.la)) && LISTE.some(p => p.la === "Corylus avellana 'Contorta'") && LISTE.some(p => p.la === 'Corylus avellana'), 'Namen wie auf der Seite: mit Sorte, ohne var./subsp.');

// ---- Ersatz für Dienste ----
let ua = [], aiCalls = 0, kaputt = new Set();
const CM = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480';
const pages = arr => ({ query: { pages: Object.fromEntries(arr.map((t, i) => [String(i + 1), { index: i, title: t, imageinfo: [{ thumburl: 'https://upload.wikimedia.org/thumb/' + encodeURIComponent(t) + '/480px-x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(t), extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: 'F &amp; G' } } }] }])) } });
globalThis.fetch = async (u, o) => {
  u = String(u.url || u);
  if (/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u)) return [...kaputt].some(k => u.includes(k)) ? new Response('nein', { status: 404 }) : new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
  ua.push(o && o.headers && (o.headers['user-agent'] || o.headers['User-Agent']));
  if (u.includes('wikidata.org')) return Response.json({ query: { search: [] } });
  if (u.includes('list=categorymembers')) { const cat = decodeURIComponent(u.split('cmtitle=')[1]).replace('Category:', ''); return Response.json({ query: { categorymembers: [{ title: 'Category:' + cat + ' (leaves)' }, { title: 'Category:' + cat + ' (flowers)' }] } }); }
  if (u.includes('generator=categorymembers')) { const t = decodeURIComponent(u.split('gcmtitle=')[1]); const base = t.replace('Category:', '').replace(/ \(.*\)$/, ''); const kind = t.includes('leaves') ? 'leaf' : 'flower'; return Response.json(pages([1, 2, 3].map(i => 'File:' + base + ' ' + kind + ' ' + i + '.jpg'))); }
  if (u.includes('api.gbif.org')) return Response.json({ results: [] });
  if (u.includes('api.inaturalist.org')) return Response.json({ results: [] });
  if (u.includes('api.openverse.org')) return Response.json({ results: [] });
  if (u.includes('generator=search')) return Response.json(pages([]));
  throw new Error('unerwartet ' + u);
};
const AI = { run: async (mo) => { aiCalls++; return { answers: { organ: { choice: 'blatt', confidence: 0.9 }, quality: { score: 2 } } }; } };
let T = Date.UTC(2026, 10, 29, 21, 0, 0);
function neu(env = {}) { const d = new W.FotoGedaechtnis(neuesCtx(), { AI, ...env }); d.jetzt = () => T; return d; }
const envOf = d => ({ AI, FOTOS: { idFromName: n => n, get: () => d } });
const TAG = { cron: '*/15 5-19 * * *' }, NACHT = { cron: '* 21-23 * * *' };
const offen = d => d.sql.exec('SELECT COUNT(*) AS n FROM offen').one().n;
const alleFertig = (d, t, ausser = []) => { for (const p of LISTE) if (!ausser.includes(p.la)) d.sql.exec('INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', p.la, t, t); };
const alleListen = (d, t) => { for (const p of LISTE) d.sql.exec('INSERT OR IGNORE INTO liste(la, j, t) VALUES(?, ?, ?)', p.la, '{"w":"","c":[]}', t); };


const d = neu(), env = envOf(d);
const api = async (body, w = W) => { const r = await w.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify(body) }), env, { waitUntil() {} }); return { s: r.status, j: await r.json().catch(() => null) }; };
const P1 = LISTE[0];
// vor dem Suchlauf: keine Liste
let r = await api({ la: P1.la, typ: P1.typ });
ok(r.s === 200 && r.j.fehlt, 'ohne Suchlauf: keine Liste (Seite sucht dann selber)');
ok(d.sql.exec('SELECT la FROM wunsch').toArray().map(x => x.la).join() === P1.la, 'jemand schaut sie an: kommt beim nächsten Suchlauf zuerst dran');
// Suchlauf (Cron) merkt die fertige Kandidatenliste
await W.default.scheduled(TAG, env, { waitUntil() {} });
const row = d.sql.exec('SELECT la, j FROM liste').toArray()[0];
ok(row && row.la === P1.la, 'Suchlauf merkt die Liste der Kandidaten: ' + (row && row.la));
const J = JSON.parse(row.j);
ok(J.c.length > 0 && J.c.every(x => /^https:\/\/upload\.wikimedia\.org\//.test(x.u) && ['pflanze', 'blatt', 'bluete'].includes(x.k)), 'nur Fotos von bekannten Seiten, mit Reihe');
ok(J.c.some(x => x.a || x.cap || x.l), 'mit Fotograf/Lizenz/Beschreibung für die Anzeige');
// noch nichts geprüft: nur sichere Fotos, und «offen» gemeldet
r = await api({ la: P1.la, typ: P1.typ });
ok(r.j.out && r.j.offen === J.c.length, 'noch ungeprüft: offen = ' + r.j.offen);
ok(['pflanze', 'blatt', 'bluete'].every(k => r.j.out[k].length <= 3 && r.j.out[k].every(x => J.c.find(c => c.u === x.u).z)), 'ungeprüft nur Fotos aus sicheren Quellen, höchstens 3 je Reihe');
// Urteile im Gedächtnis: geprüfte Fotos in der richtigen Reihe, beste zuerst, «anderes» weg
const us = J.c.map(x => x.u), now = Date.now();
us.forEach((u, i) => d.sql.exec('INSERT OR REPLACE INTO foto(u, k, q, von, v, t) VALUES(?, ?, ?, ?, 1, ?)', u, i % 4 === 3 ? null : ['bluete', 'blatt', 'pflanze'][i % 3], i % 5, 'cf', now));
r = await api({ la: P1.la, typ: P1.typ });
const alle = ['pflanze', 'blatt', 'bluete'].flatMap(k => r.j.out[k].map(x => [k, x]));
ok(r.j.offen === 0, 'alles geprüft: offen = 0');
ok(alle.every(([k, x]) => { const i = us.indexOf(x.u); return i % 4 !== 3 && ['bluete', 'blatt', 'pflanze'][i % 3] === k; }), 'jedes Foto in der Reihe, die die KI gesagt hat, «anderes» fehlt');
ok(['pflanze', 'blatt', 'bluete'].every(k => r.j.out[k].every((x, i, a) => i === 0 || (a[i - 1].q ?? -1) >= (x.q ?? -1))), 'beste Fotos zuerst');
ok(alle.every(([, x]) => !('z' in x) && !('k' in x)), 'interne Felder entfernt');
// unbekannte (eigene) Pflanze: als Wunsch gemerkt, nächster Suchlauf sucht sie
r = await api({ la: 'Xus josuae', typ: 'Staude' });
ok(r.j.fehlt && d.sql.exec("SELECT la FROM wunsch").toArray().some(x => x.la === 'Xus josuae'), 'eigene Pflanze: gemerkt für den nächsten Suchlauf');
r = await api({ la: '<img src=x onerror=1>', typ: '' });
ok(r.j.fehlt && !d.sql.exec("SELECT la FROM wunsch WHERE la LIKE '%<%'").toArray().length, 'Unsinn wird nicht gemerkt');
{ const H = LISTE.find(p => / x /.test(p.la)); d.sql.exec('INSERT OR REPLACE INTO liste(la, j, t) VALUES(?, ?, ?)', H.la, row.j, now);
  r = await api({ la: H.la.replace(' x ', ' × '), typ: H.typ }); ok(!r.j.fehlt && r.j.out && !d.sql.exec("SELECT 1 FROM wunsch WHERE la LIKE '%×%'").toArray().length, `«${H.la}» mit «×» geschrieben: gleiche Fotos, nichts doppelt gesucht`);
  d.sql.exec('DELETE FROM liste WHERE la=?', H.la); }
for (let i = 0; i < 15; i++) await api({ la: 'Spam planta ' + 'abcdefghijklmno'[i], typ: '' });
ok(d.sql.exec("SELECT COUNT(*) AS n FROM wunsch").toArray()[0].n === 10, 'höchstens 10 neue Wünsche pro Tag (gegen Missbrauch)');
d.sql.exec("DELETE FROM wunsch WHERE la LIKE 'Spam%'");
// Die Oeschberg-Liste wird im Hintergrund geprüft; der Rest des Katalogs erst, wenn jemand eine Pflanze anschaut, dann ohne Tagesgrenze und vor allem anderen
const KAT = new Map(JSON.parse(/const KATALOG = new Map\((\[.*?\])\);\n/s.exec(src)[1])), KN = [...KAT.keys()];
ok(KN.length >= 90 && !KN.some(la => LISTE.some(p => p.la === la)) && KN.every(la => KAT.get(la)), 'übrige Steckbriefe im Worker: ' + KN.length + ', nichts doppelt');
{ const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[×x]\s+/g, '').replace(/\s+(var\.|subsp\.|f\.)\s.*$/, ''), in1 = new Set(LISTE.map(x => norm(x.la))), kat = JSON.parse(fs.readFileSync('katalog.json', 'utf8')).p;
  const namen = new Map(kat.flatMap(x => [x.la, ...(x.am || [])].map(n => [n, x.la])));
  const amt = ['lj1', 'zier', 'stauden'].map(n => fs.readFileSync('werkzeug/katalog/amtlich_' + n + '.txt', 'utf8')).join('\n').split('\n').filter(z => z.includes('|') && !z.startsWith('#')).map(z => z.slice(z.indexOf('|') + 1).trim());
  const ohne = amt.filter(n => !in1.has(norm(n)) && !in1.has(norm(namen.get(n) || '')));
  ok(amt.length > 850 && !ohne.length, 'alle ' + amt.length + ' Namen der Oeschberg-Liste stehen in der Warteliste der KIs ' + ohne.slice(0, 5)); }
{ const dl = neu(), Q = LISTE[LISTE.length - 1]; const w0 = () => dl.sql.exec('SELECT la FROM wunsch').toArray().map(x => x.la);
  await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ la: Q.la, typ: '' }) }), envOf(dl), { waitUntil() {} });
  const a0 = await dl.arbeit(false), a1 = await dl.arbeit(false);
  ok(a0.la === Q.la && a0.typ === Q.typ && a1.la === LISTE[0].la && !w0().length, 'letzte Pflanze der Liste angeschaut: kommt sofort dran, danach geht es der Reihe nach weiter (' + Q.la + ')'); }
{ const dk = neu(), ek = envOf(dk), frag = la => W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ la, typ: 'Quatsch' }) }), ek, { waitUntil() {} }).then(x => x.json());
  const w = () => dk.sql.exec('SELECT la, typ, t FROM wunsch ORDER BY t').toArray(), T0 = T;
  for (const la of KN.slice(0, 60)) { T += 1000; await frag(la); }
  ok(w().length === 60 && w().every(x => x.typ === KAT.get(x.la)), 'Katalog-Pflanzen: keine Grenze pro Tag, Pflanzenart aus dem Katalog statt aus der Anfrage');
  for (let i = 0; i < 12; i++) await frag('Fremda planta ' + 'abcdefghijkl'[i]);
  ok(w().filter(x => /^Fremda/.test(x.la)).length === 10, 'fremde Namen weiterhin höchstens 10 pro Tag, auch wenn viele aus dem Katalog warten');
  T += 700e3; await frag(KN[5]); const H = KN.find(la => / × /.test(la)); T += 1000; await frag(H.replace(' × ', ' x '));
  ok(w().filter(x => x.la === H).length === 1 && !w().some(x => / x /.test(x.la)), '«x» statt «×» ist dieselbe Pflanze: ' + H);
  const a1 = await dk.arbeit(false), a2 = await dk.arbeit(false);
  ok(a1.la === H && a2.la === KN[5] && a1.typ === KAT.get(H) && !a1.wieder, 'was gerade angeschaut wird, kommt zuerst dran, noch vor dem Rest der Liste: ' + a1.la + ', ' + a2.la);
  dk.sql.exec('INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 3, 0, 0, ?)', KN[70], T); await frag(KN[70]);
  ok(!w().some(x => x.la === KN[70]), 'dreimal nichts gefunden: 7 Tage Pause');
  const st = await dk.stand(); ok(st.pflanzen.total === LISTE.length + 61 + (KN.indexOf(H) < 60 ? 0 : 1), 'Übersicht zählt Katalog-Pflanzen mit, sobald jemand sie hat: ' + st.pflanzen.total);
  T = T0; }
alleFertig(d, T);
let a = await d.arbeit(false);
ok(a.art === 'suchen' && a.la !== P1.la && !a.wieder, 'fertig gesuchte Pflanze ohne Liste wird nachgeholt (ohne alles neu zu prüfen): ' + a.la);
for (const p of LISTE) d.sql.exec('INSERT OR IGNORE INTO liste(la, j, t) VALUES(?, ?, ?)', p.la, '{"w":"","c":[]}', T);
a = await d.arbeit(false);
ok(a.art === 'suchen' && a.la === 'Xus josuae', 'sind alle Pflanzen fertig, wird der Wunsch gesucht');
// Liste merken: nur saubere Einträge
ok(!d.listeMerken('Ab', '', [{ u: 'https://upload.wikimedia.org/a.jpg', k: 'blatt' }]), 'zu kurzer Name wird nicht gemerkt');
d.listeMerken('Testus planta', '', [{ u: 'https://boese.example/x.jpg', k: 'blatt' }, { u: 'https://upload.wikimedia.org/a.jpg', k: 'blatt', b: 'javascript:alert(1)', a: 'x'.repeat(500) }, { u: 'https://upload.wikimedia.org/b.jpg', k: 'quatsch' }]);
const J2 = JSON.parse(d.sql.exec("SELECT j FROM liste WHERE la='Testus planta'").toArray()[0].j);
ok(J2.c.length === 1 && J2.c[0].b === undefined && J2.c[0].a.length === 160, 'fremde Seiten, falsche Reihen und gefährliche Links werden nicht gemerkt, Texte gekürzt');
// Minutentakt am Tag: nichts zu prüfen → fehlende Liste wird nachgeholt (nicht nur alle 15 Minuten)
{ const d3 = neu(), e3 = envOf(d3); alleFertig(d3, T); alleListen(d3, T); const Q = LISTE[7]; d3.sql.exec('DELETE FROM liste WHERE la=?', Q.la);
  await W.default.scheduled({ cron: '* 4-20 * * *' }, e3, { waitUntil() {} });
  ok(d3.sql.exec('SELECT 1 FROM liste WHERE la=?', Q.la).toArray().length === 1, 'Minutentakt holt fehlende Fotoliste nach: ' + Q.la); }
// nach dem Prüfen (nichts mehr offen) im gleichen Takt weitersuchen
{ const d4 = neu(), e4 = envOf(d4); d4.setze('aufgeraeumt', '2'); alleFertig(d4, T); alleListen(d4, T); const Q = LISTE[9]; d4.sql.exec('DELETE FROM liste WHERE la=?', Q.la);
  d4.vormerken('https://upload.wikimedia.org/eins.jpg', 'Acer campestre', 'Baum', 1);
  await W.default.scheduled({ cron: '* 4-20 * * *' }, e4, { waitUntil() {} });
  ok(d4.sql.exec("SELECT k FROM foto WHERE u='https://upload.wikimedia.org/eins.jpg'").toArray().length === 1 && d4.sql.exec('SELECT 1 FROM liste WHERE la=?', Q.la).toArray().length === 1, 'nach dem Prüfen im gleichen Takt weitergesucht: ' + Q.la); }
// ruhiger Tag (alles gefunden, nichts wartet): Gratis-Grenze sind 5 Mio. gelesene Zeilen pro Tag, also nicht jede Minute alle Listen neu lesen
{ const d6 = neu(), e6 = envOf(d6), T0 = T; d6.setze('aufgeraeumt', '2'); d6.setze('verlauf_alt_v', '2'); alleFertig(d6, T); alleListen(d6, T);
  let gelesen = 0; const ex = d6.sql.exec.bind(d6.sql); d6.sql.exec = (q, ...p) => { if (/ FROM (pflanze|liste)(?! WHERE la=)/.test(q)) gelesen += LISTE.length; return ex(q, ...p); };
  for (let i = 0; i < 1440; i++) { T += 60e3; await W.default.scheduled({ cron: '* 4-20 * * *', scheduledTime: T }, e6, { waitUntil() {} }); }
  ok(gelesen < 6e5, 'ruhiger Tag: nur ' + Math.round(gelesen / 1000) + "'000 Zeilen für die Suche gelesen");
  const frag = la => W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ la, typ: '' }) }), e6, { waitUntil() {} });
  await d6.arbeit(false); await frag(KN[3]); let x = await d6.arbeit(false); ok(x.art === 'suchen' && x.la === KN[3], 'Ruhe endet sofort, wenn jemand eine neue Pflanze anschaut: ' + x.la);
  d6.sql.exec("INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)", KN[3], T, T); d6.sql.exec("INSERT OR IGNORE INTO liste(la, j, t) VALUES(?, '{}', ?)", KN[3], T);
  ok((await d6.arbeit(false)).art === 'ruhe', 'danach wieder Ruhe'); await frag('Fremda planta'); x = await d6.arbeit(false); ok(x.la === 'Fremda planta', 'auch eine fremde Pflanze kommt gleich dran');
  T = T0; }
// schnelle Liste zählt nicht zur KI-Bremse
{ const zu = { ...env, KI_BREMSE: { limit: async () => ({ success: false }) } };
  const r2 = await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev' }, body: JSON.stringify({ la: P1.la, typ: P1.typ }) }), zu, { waitUntil() {} });
  ok(r2.status === 200, 'Fotoliste wird nicht gebremst: ' + r2.status);
  const r3 = await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-pruefen', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev' }, body: '{}' }), zu, { waitUntil() {} });
  ok(r3.status === 429, 'KI-Prüfung bleibt gebremst: ' + r3.status); }
// fremde Webseite darf nicht fragen
const fremd = await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://boese.example' }, body: '{"la":"Abies alba"}' }), env, { waitUntil() {} });
ok(fremd.status === 403, 'fremde Webseiten bekommen keine Liste');
/* Sorte, die noch nicht nachgeschlagen ist: solange die Fotos der Art, markiert, und morgen nochmals fragen */
{ const d5 = neu(), e5 = envOf(d5), hol5 = la => W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://josua-eicher.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ la, typ: 'Strauch' }) }), e5, { waitUntil() {} }).then(x => x.json());
  const c = [1, 2, 3].map(i => ({ u: `https://upload.wikimedia.org/art${i}.jpg`, k: 'blatt', z: 1 })); d5.listeMerken('Corylus avellana', '', c); c.forEach(x => d5.merke(x.u, { k: 'blatt', q: 2, von: 'cf+groq' }));
  let j = await hol5("Corylus avellana 'Contorta'");
  ok(j.out && j.out.blatt.length === 3 && j.out.blatt.every(x => x.o === 1) && j.offen > 0, 'Sorte ohne eigene Liste: Fotos der Art, als solche markiert, nur vorläufig');
  d5.listeMerken("Corylus avellana 'Contorta'", '', [{ ...c[0], o: 1 }, { u: 'https://upload.wikimedia.org/sorte.jpg', k: 'blatt', z: 1 }]); d5.merke('https://upload.wikimedia.org/sorte.jpg', { k: 'blatt', q: 1, von: 'cf+groq' });
  j = await hol5("Corylus avellana 'Contorta'");
  ok(j.offen === 0 && /sorte/.test(j.out.blatt[0].u) && !j.out.blatt[0].o && j.out.blatt[1].o === 1, 'mit eigener Liste: Foto der Sorte zuerst, auch mit tieferer Note');
  /* einmalige Umstellung: Sortengruppen mit Gattungs-Fotos werden neu gesucht, das Gedächtnis der Fotos bleibt */
  const d6 = neu(); d6.listeMerken('Begonia Rex-Gruppe', '', c); d6.listeMerken('Acer campestre', '', c);
  for (const la of ['Begonia Rex-Gruppe', 'Acer campestre']) d6.sql.exec('INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', la, T, T);
  d6.setze('aufgeraeumt', ''); d6.merke(c[0].u, { k: 'blatt', q: 2, von: 'cf+groq' }); await d6.lauf(false, { art: 'ruhe' });
  const da = la => d6.sql.exec('SELECT 1 FROM liste WHERE la=?', la).toArray().length + d6.sql.exec('SELECT 1 FROM pflanze WHERE la=?', la).toArray().length;
  ok(da('Begonia Rex-Gruppe') === 0 && da('Acer campestre') === 2 && d6.wert('aufgeraeumt') === '2' && d6.sql.exec('SELECT COUNT(*) AS n FROM foto').one().n === 1, 'Umstellung: Begonia Rex wird neu gesucht, Acer campestre und die Urteile bleiben'); }
// Nurias Worker kennt den Weg auch
if (fs.existsSync('../https-nuria-willi-pflanzenwerk/worker.js')) {
  const WN = await ladeWorker('../https-nuria-willi-pflanzenwerk/worker.js');
  const rn = await WN.default.fetch(new Request('https://nuria-willi.pflanzenwerk.workers.dev/api/fotos-liste', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://nuria-willi.pflanzenwerk.workers.dev', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ la: P1.la, typ: P1.typ }) }), env, { waitUntil() {} });
  const jn = await rn.json().catch(() => null);
  ok(rn.status === 200 && jn && jn.out, 'Nurias Seite bekommt die gleiche Liste (gemeinsames Gedächtnis)');
}
console.log(fails ? fails + ' FEHLER' : 'ALLE OK'); process.exit(fails ? 1 : 0);
