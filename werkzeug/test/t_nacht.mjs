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
ok(LISTE.length > 400 && LISTE.every(p => p.la && typeof p.typ === 'string'), 'Liste beider Seiten im Worker: ' + LISTE.length);
ok(new Set(LISTE.map(p => p.la)).size === LISTE.length, 'Liste ohne doppelte Namen');
ok(!LISTE.some(p => /[‘’"]|\s(var\.|subsp\.|ssp\.|f\.)\s/.test(p.la)), 'Namen wie auf der Seite: ohne var./subsp.');

// ---- Ersatz für Dienste ----
let ua = [], aiCalls = 0, kaputt = new Set(), gefragt = [];
const CM = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480';
const pages = arr => ({ query: { pages: Object.fromEntries(arr.map((t, i) => [String(i + 1), { index: i, title: t, imageinfo: [{ thumburl: 'https://upload.wikimedia.org/thumb/' + encodeURIComponent(t) + '/480px-x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(t), extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: 'F &amp; G' } } }] }])) } });
globalThis.fetch = async (u, o) => {
  u = String(u.url || u); gefragt.push(u);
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
const alleFertig = (d, t, ausser = []) => { for (const p of LISTE) if (!ausser.includes(p.la)) { d.sql.exec('INSERT OR REPLACE INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', p.la, t, t); d.sql.exec('INSERT OR IGNORE INTO liste(la, j, t) VALUES(?, ?, ?)', p.la, '{"w":"","c":[]}', t); } };

// 1) Tag-Takt: erste Pflanze nachschlagen, keine KI
let d = neu(); aiCalls = 0; ua = [];
let a = await d.arbeit(false);
ok(a.art === 'suchen' && a.la === LISTE[0].la && a.wieder === false, 'Tag: erste Pflanze suchen');
d = neu(); await W.default.scheduled(TAG, envOf(d), { waitUntil() {} });
let st = await d.stand();
ok(offen(d) === 6 && st.pflanzen.fertig === 1 && aiCalls === 0, 'Tag-Takt: 6 Fotos vorgemerkt, Pflanze fertig, keine KI');
ok(ua.length && ua.every(x => x && /Pflanzenkenntnisse-Lernseite/.test(x)), 'Server-Anfragen mit User-Agent');
ok(d.sql.exec('SELECT MIN(prio) AS p FROM offen').one().p === 1, 'neue Pflanze: Priorität 1');

// 2) Nacht-Takt prüft höchstens 8 gleichzeitig
await W.default.scheduled(TAG, envOf(d), { waitUntil() {} });
const vor = offen(d); aiCalls = 0;
a = await d.arbeit(true); ok(a.art === 'pruefen', 'Nacht mit ≥ 8 offenen: prüfen');
await W.default.scheduled(NACHT, envOf(d), { waitUntil() {} });
const soll = Math.min(8, vor); ok(aiCalls > 0 && aiCalls <= soll && offen(d) === vor - soll, 'Nacht-Takt: ' + soll + ' Fotos geprüft (' + aiCalls + ' KI-Aufrufe)');
ok((await d.stand()).heute.nacht === soll, 'Zähler Nacht');

// 3) kaputtes Bild: nach 3 Versuchen «unklar», nicht mehr offen
d = neu(); kaputt = new Set(['kaputt']);
d.vormerken('https://upload.wikimedia.org/kaputt.jpg', 'Acer campestre', 'Baum', 0);
for (let i = 0; i < 3; i++) await d.schicht();
st = await d.stand();
ok(offen(d) === 0 && st.unklar === 1 && (await d.holen(['https://upload.wikimedia.org/kaputt.jpg'])).k[0] === null, 'kaputtes Bild nach 3 Versuchen unklar');
kaputt = new Set();

// 4) Nachschlagen bricht 3-mal ab → Pflanze übersprungen
d = neu();
const r1 = await d.arbeit(false), r2 = await d.arbeit(false), r3 = await d.arbeit(false), r4 = await d.arbeit(false);
ok(r1.la === LISTE[0].la && r3.la === LISTE[0].la && r4.la === LISTE[1].la, 'nach 3 Abbrüchen nächste Pflanze');

// 5) Cloudflare leer, keine Reserve frei (Groq ohne Schlüssel, OVH in Pause), nichts Neues → Ruhe, keine KI
d = neu(); alleFertig(d, T); d.setze('cf_leer', d.heute()); d.setze('ovh_pause', T + 36e5);
for (let i = 0; i < 10; i++) d.vormerken('https://upload.wikimedia.org/r' + i + '.jpg', 'Acer campestre', 'Baum', 1);
aiCalls = 0; a = await d.arbeit(true);
await W.default.scheduled(NACHT, envOf(d), { waitUntil() {} });
ok(a.art === 'ruhe' && aiCalls === 0 && offen(d) === 10, 'Kontingent leer: Ruhe');

// 6) Wiederholung nach 30 Tagen: die neusten Uploads suchen und zur Liste dazunehmen. Fotos mit Urteil kommen nicht nochmals in die Warteschlange
d = neu(); d.setze('aufgeraeumt', '2'); const X = LISTE[3];
alleFertig(d, T, [X.la]);
d.sql.exec('INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', X.la, T - 31 * 864e5, T - 31 * 864e5);
const bild = n => 'https://upload.wikimedia.org/thumb/' + encodeURIComponent('File:' + X.la + ' ' + n + '.jpg') + '/480px-x.jpg';
const altL = Array.from({ length: 14 }, (_, i) => ({ u: bild('alt ' + i), k: 'blatt', z: 1 })); d.listeMerken(X.la, '', altL); altL.forEach(x => d.merke(x.u, { k: 'blatt', q: 2, von: 'groq+cf' }));
d.merke(bild('flower 1'), { k: 'bluete', q: 2, von: 'groq+cf' });
a = await d.arbeit(true);
ok(a.art === 'suchen' && a.la === X.la && a.wieder === true && a.wenig === false, 'Wiederholung: älteste Pflanze, wieder, hat genug gute Fotos');
ua = []; gefragt = [];
await W.default.scheduled(NACHT, envOf(d), { waitUntil() {} });
const LJ = JSON.parse(d.sql.exec('SELECT j FROM liste WHERE la=?', X.la).one().j).c;
ok(gefragt.some(u => /gcmsort=timestamp&gcmdir=desc/.test(u)) && !gefragt.some(u => /list=categorymembers/.test(u)), 'sucht nur die neusten Uploads, nicht alles von vorne');
ok(altL.every(x => LJ.some(y => y.u === x.u)) && LJ.length > altL.length, 'die bisherigen Fotos bleiben, neue kommen dazu (' + altL.length + ' → ' + LJ.length + ')');
ok(d.sql.exec('SELECT u, prio FROM offen').toArray().every(x => x.prio === 2 && x.u !== bild('flower 1') && !/alt/.test(x.u)) && offen(d) === LJ.length - altL.length - 1, 'nur Fotos ohne Urteil gehen zur KI (Priorität 2)');
ok(d.json('nach_sum', {}).neu === LJ.length - altL.length, 'gezählt: neue Uploads');

// 7) neue Pflanze vor Wiederholung
d = neu(); const Y = LISTE[5];
alleFertig(d, T, [X.la, Y.la]);
d.sql.exec('INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?)', X.la, T - 40 * 864e5, T - 40 * 864e5);
a = await d.arbeit(true);
ok(a.art === 'suchen' && a.la === Y.la && a.wieder === false, 'neue Pflanze kommt vor Wiederholung');

console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
