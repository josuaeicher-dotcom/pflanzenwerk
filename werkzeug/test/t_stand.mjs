// Test: Stand der Fotoprüfung. Gratis-Grenze von Cloudflare: 5 Mio. gelesene Zeilen pro Tag,
// COUNT(*) liest jede Zeile. Darum die Warteschlange nicht bei jedem Foto neu zählen.
// Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_stand.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const mitLog = () => { const ctx = neuesCtx(), sql = ctx.storage.sql, ex = sql.exec.bind(sql), log = []; sql.exec = (q, ...p) => { log.push(q); return ex(q, ...p); }; return { ctx, log }; };
const zaehltOffen = log => log.filter(q => /count\(\*\)\s+as\s+\w+\s+from\s+offen\b/i.test(q)).length;
const urls = n => Array.from({ length: n }, (_, i) => ({ u: `https://upload.wikimedia.org/wikipedia/commons/a/ab/F${i}.jpg` }));

/* A: Warteschlange einmal zählen, dann mitführen */
{
  const { ctx, log } = mitLog();
  const d = new W.FotoGedaechtnis(ctx, {});
  await d.vormerkenPflanze('Acer campestre', 'Baum', urls(25), false);
  ok(zaehltOffen(log) <= 1, 'Pflanze mit 25 Fotos vormerken: Warteschlange höchstens einmal gezählt (' + zaehltOffen(log) + ')');
  ok(d.anzahlOffen() === 25, 'Zähler stimmt: 25 warten');
  log.length = 0;
  await d.vormerkenPflanze('Acer platanoides', 'Baum', urls(30).slice(20), false);
  ok(d.anzahlOffen() === 30, 'zweite Pflanze: 10 Fotos, 5 davon warten schon → 30');
  await d.arbeit(false); await d.arbeit(true);
  ok(zaehltOffen(log) === 0, 'warmes Gedächtnis: Cron-Takte zählen nicht neu (' + zaehltOffen(log) + ')');
  d.merke(urls(1)[0].u, { k: 'blatt', q: 3, von: 'cf' });
  ok(d.anzahlOffen() === 29, 'geprüftes Foto verlässt die Warteschlange → 29');
  d.merke('https://upload.wikimedia.org/wikipedia/commons/z/zz/nie.jpg', { k: 'blatt', q: 3, von: 'cf' });
  ok(d.anzahlOffen() === 29, 'Foto, das nicht wartete: Zähler bleibt 29');
  const d2 = new W.FotoGedaechtnis(ctx, {});
  ok(d2.anzahlOffen() === 29, 'nach Neustart des Gedächtnisses: neu gezählt, stimmt (29)');
  d2.MAX_OFFEN = 31;
  await d2.vormerkenPflanze('Acer pseudoplatanus', 'Baum', urls(40).slice(35), false);
  ok(d2.anzahlOffen() === 31, 'Obergrenze gilt weiter (31)');
}

/* B: Stand-Zahlen: wartende Pflanzen, Fotos in einem Durchgang, Warteschlange aus dem Zähler */
{
  const { ctx, log } = mitLog();
  const d = new W.FotoGedaechtnis(ctx, {});
  const A = urls(3), B = urls(5).slice(3);
  await d.vormerkenPflanze('Acer campestre', 'Baum', A, false);
  await d.vormerkenPflanze('Betula pendula', 'Baum', B, false);
  d.merke(B[0].u, { k: 'blatt', q: 3, von: 'cf' }); d.merke(B[1].u, { k: null, q: null, von: 'unklar' });
  d.vormerken('https://upload.wikimedia.org/wikipedia/commons/r/rr/Rosa.jpg', 'Rosa canina', 'Strauch', 0);
  log.length = 0;
  const s = await d.stand();
  ok(s.fotos === 1 && s.unklar === 1 && s.offen === 4, 'Fotos 1, aussortiert 1, Warteschlange 4');
  ok(s.pflanzen.fertig === 2 && s.pflanzen.wartend === 1, 'zwei Pflanzen nachgeschlagen, bei einer warten noch Fotos');
  ok(zaehltOffen(log) === 0, 'Stand zählt die Warteschlange nicht neu');
  ok(log.filter(q => /from foto\b/i.test(q)).length === 1, 'Fotos in einer einzigen Abfrage gezählt');
}

/* C: Stand-Seite. Browser (Accept text/html) bekommt eine Seite, Programme weiter JSON */
{
  const echt = Date.now; let jetzt = Date.parse('2026-11-29T19:03:00Z'); Date.now = () => jetzt;
  const { ctx } = mitLog();
  const env0 = {};
  const d = new W.FotoGedaechtnis(ctx, env0);
  const A = urls(3), B = urls(5).slice(3);
  await d.vormerkenPflanze('Acer campestre', 'Baum', A, false);
  await d.vormerkenPflanze('Betula pendula', 'Baum', B, false);
  d.merke(B[0].u, { k: 'blatt', q: 3, von: 'cf' }); d.merke(B[1].u, { k: null, q: null, von: 'unklar' });
  const total = (await d.stand()).pflanzen.total;
  const env = { ASSETS: { fetch: async () => new Response('asset') }, FOTOS: { idFromName: n => n, get: () => d } };
  const O = 'https://josua-eicher.pflanzenwerk.workers.dev';
  const HTML = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
  const hol = (p = '/api/fotos-stand', h = { accept: HTML }, e = env) => W.default.fetch(new Request(O + p, { headers: h }), e, { waitUntil() {} });

  let r = await hol(), t = await r.text();
  ok(r.status === 200 && /^text\/html/.test(r.headers.get('content-type') || ''), 'Browser bekommt eine Seite');
  ok(t.includes('<h1>KI-Übersicht</h1>') && t.includes('lang="de-CH"'), 'Titel KI-Übersicht, Sprache de-CH');
  ok(t.includes(`1 von ${total} Pflanzen ist fertig geprüft.`), 'Satz: 1 von ' + total + ' Pflanzen ist fertig geprüft');
  ok(t.includes('Bei 1 Pflanze warten noch Fotos auf die KI.'), 'Satz: bei 1 Pflanze warten noch Fotos');
  const schale = (t.match(/<div class="schale"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
  ok((schale.match(/<i\b/g) || []).length === total, 'Anzuchtplatte hat ' + total + ' Töpfe');
  ok((schale.match(/class="f"/g) || []).length === 1 && (schale.match(/class="w"/g) || []).length === 1, 'ein Topf fertig, einer mit wartenden Fotos');
  ok(t.includes(`${total - 2} noch nicht dran`), 'Legende: noch nicht dran');
  const mulden = c => (schale.match(new RegExp(`<b${c ? ` class="${c}"` : ''}>`, 'g')) || []).length;
  ok((total + mulden('') + mulden('m')) % 24 === 0 && (total + mulden('') + mulden('d')) % 36 === 0, 'leere Mulden füllen die letzte Reihe (Handy 24, PC 36)');
  ok(/>1 brauchbar</.test(t) && /1 aussortiert</.test(t) && /Warteschlange[\s\S]{0,120}>3 Fotos</.test(t), 'Fotos: brauchbar 1, aussortiert 1, warten 3');
  ok(t.includes('Stand: Sonntag, 29. November, 20:03\u00a0Uhr'), 'Stand in Schweizer Zeit');
  ok(t.includes('06:00–20:45') && t.includes('22:00–01:00'), 'Zeitplan Winterzeit: 06:00–20:45 und Nachtschicht ab 22:00');
  ok((t.match(/läuft gerade/g) || []).length === 1 && /20:45<\/span>[\s\S]{0,200}läuft gerade/.test(t), 'tagsüber: Tagschicht läuft gerade');
  ok(t.includes('Cloudflare') && /bereit/.test(t) && t.includes('kein Schlüssel eingetragen'), 'KI: Cloudflare bereit, Groq ohne Schlüssel');
  ok((t.match(/<script\b[^>]*>/gi) || []).join() === '<script src="/ki-live.js" defer>' && !/NaN|undefined/.test(t), 'nur das Live-Skript als Datei, kein Skript im Text, keine kaputten Zahlen');
  const csp = r.headers.get('content-security-policy') || '';
  ok(/default-src 'none'/.test(csp) && /frame-ancestors 'none'/.test(csp) && /script-src 'self'(;|$)/.test(csp) && !/unsafe-inline'[^;]*;?\s*connect/.test(csp) && !/script-src[^;]*unsafe/.test(csp), 'strenge CSP: Skripte nur als eigene Datei');
  ok(t.includes('id="live" data-live') && (t.match(/class="kpi[ "]/g) || []).length === 12 && t.includes('<svg viewBox="0 0 1120 300" class="chart"'), 'Live-Statistik mit 12 Kacheln (8 heute, 4 zum Zeitraum) und Verlauf-Diagramm');
  const kachel = (h, k) => (h.match(new RegExp(`data-k="${k}">([\\s\\S]*?)</div>`)) || [])[1] || '';
  ok(/>ca\. [\d’']+</.test(kachel(t, 'noch')) && /fertig ca\. am/.test(kachel(t, 'noch')), 'Kachel «Noch zu prüfen» nennt Zahl und Datum');
  ok(/>1</.test(kachel(t, 'geprueft')) && />1</.test(kachel(t, 'brauchbar')), 'Kacheln zählen fertige Fotos, nicht Antworten der KIs');
  ok(r.headers.get('x-content-type-options') === 'nosniff' && r.headers.get('cache-control') === 'no-store' && /accept/i.test(r.headers.get('vary') || ''), 'nosniff, no-store, Vary: Accept');

  r = await hol('/api/fotos-stand?json');
  ok(/json/.test(r.headers.get('content-type') || '') && (await r.json()).pflanzen.wartend === 1, '?json gibt weiter JSON');
  r = await hol('/api/fotos-stand', {});
  ok(/json/.test(r.headers.get('content-type') || ''), 'ohne Accept (Programme): JSON');
  r = await hol('/api/fotos-stand', { accept: HTML, 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' });
  ok(r.status === 200 && /^text\/html/.test(r.headers.get('content-type') || ''), 'Link aus dem Chat (cross-site): Seite');

  d.setze('cf_leer', d.heute());
  env0.GROQ_API_KEY = 'x'; d.setze('groq_pause', jetzt + 30 * 60e3);
  t = await (await hol()).text();
  ok(t.includes('Tageslimit erreicht bis morgen 01:00\u00a0Uhr') && t.includes('Pause bis 20:33\u00a0Uhr'), 'Tageslimit und Groq-Pause mit Uhrzeit');

  jetzt = Date.parse('2026-07-01T21:30:00Z');
  t = await (await hol()).text();
  ok(t.includes('07:00–21:45') && t.includes('23:00–02:00') && /02:00<\/span>[\s\S]{0,200}läuft gerade/.test(t), 'Sommerzeit: 07:00–21:45, Nachtschicht 23:00–02:00 läuft gerade');

  t = await (await hol('/api/fotos-stand', { accept: HTML }, { ...env, FOTOS: { idFromName: n => n, get: () => ({ stand: async () => ({ fotos: 'x', pflanzen: { fertig: -3, total: 'y' }, heute: {} }) }) } })).text();
  ok(!/NaN|undefined|Infinity/.test(t) && t.includes('<h1>KI-Übersicht</h1>'), 'seltsame Zahlen: Seite bleibt heil');
  Date.now = echt;
}

/* D: Die Stand-Seite ist öffentlich. Viele Aufrufe dürfen die Gratis-Grenze nicht aufbrauchen:
   höchstens jede Minute neu zählen, höchstens 50-mal pro Tag, sonst die letzten Zahlen */
{
  const echt = Date.now; let jetzt = Date.parse('2026-11-29T19:03:00Z'); Date.now = () => jetzt;
  const { ctx, log } = mitLog();
  const d = new W.FotoGedaechtnis(ctx, {});
  await d.vormerkenPflanze('Acer campestre', 'Baum', urls(3), false);
  const fotoAbfragen = () => log.filter(q => /from foto\b/i.test(q)).length;
  log.length = 0;
  const s1 = await d.stand();
  ok(s1.zeit === jetzt && fotoAbfragen() === 1, 'erster Aufruf zählt neu und nennt die Zeit');
  jetzt += 30e3; log.length = 0;
  const s2 = await d.stand();
  ok(s2.zeit === s1.zeit && fotoAbfragen() === 0, 'nach 30 Sekunden: dieselben Zahlen, nichts gelesen');
  jetzt += 31e3;
  ok((await d.stand()).zeit === jetzt, 'nach über einer Minute: neu gezählt');
  for (let i = 0; i < 60; i++) { jetzt += 61e3; await d.stand(); }
  const z = (await d.stand()).zeit; jetzt += 61e3; log.length = 0;
  ok((await d.stand()).zeit === z && fotoAbfragen() === 0 && d.zaehler().stand === 50, 'nach 50 Mal am Tag: nur noch die letzten Zahlen');
  jetzt = Date.parse('2026-11-30T00:05:00Z');
  ok((await d.stand()).zeit === jetzt, 'neuer Tag (ab 01:00 Uhr): wieder frisch');
  Date.now = echt;
}

/* E: Verlauf. Der ganze Verlauf bleibt (nicht nur 14 Tage), ältere Tage sind aus dem Foto-Gedächtnis nachgezählt,
   der Zeitraum ist wählbar, ab 93 Tagen eine Säule pro Woche, und die Tabelle zeigt jeden Tag */
{
  const echt = Date.now; let jetzt = Date.parse('2026-12-20T21:00:00Z'); Date.now = () => jetzt;
  const { ctx } = mitLog();
  const d = new W.FotoGedaechtnis(ctx, {});
  await d.vormerkenPflanze('Acer campestre', 'Baum', urls(6), false);
  const U = urls(6);
  /* drei alte Urteile vom 10.11., eines vom 11.11. (Datum der Prüfung) */
  const t0 = Date.parse('2026-11-10T09:00:00Z');
  jetzt = t0; d.merke(U[0].u, { k: 'blatt', q: 3, von: 'cf' }); d.merke(U[1].u, { k: 'bluete', q: 3, von: 'cf' }); d.merke(U[2].u, { k: null, q: null, von: 'uneinig' });
  jetzt = t0 + 864e5; d.merke(U[3].u, { k: 'pflanze', q: 3, von: 'cf' });
  jetzt = Date.parse('2026-12-20T21:00:00Z');
  ok(d.verlaufNachzaehlen() === 2 && d.lauf(false, { art: 'ruhe' }) && d.wert('verlauf_alt_v') === '2', 'alte Tage einmal aus dem Gedächtnis nachgezählt (2 Tage)');
  /* Verlauf mit 30 genauen Tagen bis gestern (20.11.–19.12.); 10. und 11.11. kennt nur das Gedächtnis */
  const v = []; for (let i = 30; i >= 1; i--) { const dd = new Date(jetzt - i * 864e5).toISOString().slice(0, 10); v.push({ d: dd, f: 10 + i, cf: 4, r: 6 + i, k_groq: 6 + i, h: 2, g: 100 + (30 - i) * 3 }); }
  d.setze('verlauf', JSON.stringify(v));
  const env = { ASSETS: { fetch: async () => new Response('asset') }, FOTOS: { idFromName: n => n, get: () => d } };
  const O = 'https://josua-eicher.pflanzenwerk.workers.dev', HTML = 'text/html';
  const hol = p => W.default.fetch(new Request(O + p, { headers: { accept: HTML } }), env, { waitUntil() {} }).then(r => r.text());
  let t = await hol('/api/fotos-stand');
  const saeulen = h => ((h.match(/<svg viewBox="0 0 1120 300" class="chart" role="group" aria-label="Geprüfte Fotos[\s\S]*?<\/svg>/) || [''])[0].match(/<g class="tg/g) || []).length;
  ok(/zeit=alle#verlauf" aria-current="page">Alles/.test(t), 'ohne Wahl: «Alles» ist gewählt');
  ok(saeulen(t) === 41, 'Alles: vom 10.11. bis heute 41 Tage, je eine Säule (' + saeulen(t) + ')');
  ok(/Di 10\.11\.: 3 Fotos geprüft, 2 brauchbar, 1 aussortiert\./.test(t), 'erster Tag (10.11.) ist da: 3 Fotos, davon 2 brauchbar');
  const tab = (t.match(/<details class="tabelle"[^>]*>[\s\S]*?<\/details>/) || [''])[0];
  ok(/<th scope="row">Di 10\.11\.<\/th><td>3<\/td><td>2<\/td><td>\d+<\/td><td>–<\/td>/.test(tab), 'Tabelle: am 10.11. gab es noch keine Zählung der KI-Antworten');
  ok(/data-k="z-ges">[\s\S]*?>4</.test(t), 'Summe zählt Fotos (4), nicht die Antworten der KIs');
  ok((tab.match(/<tr( class="heute")?><th scope="row">/g) || []).length === 41 && /Alle Tage als Tabelle \(41\)/.test(tab), 'Tabelle: jeder Tag eine Zeile (41)');
  t = await hol('/api/fotos-stand?zeit=14');
  ok(saeulen(t) === 14 && /zeit=14#verlauf" aria-current="page">14 Tage/.test(t), '14 Tage: 14 Säulen, Wahl markiert');
  ok(/Antworten der KIs pro Tag/.test(t) && /\d+ Antworten, Cloudflare[^,]* 4, Groq 1\d/.test(t), 'Antworten der KIs haben ein eigenes Diagramm mit den Zahlen je KI');
  t = await hol('/api/fotos-stand?zeit=30');
  ok(saeulen(t) === 30, '30 Tage: 30 Säulen');
  ok(/So wächst das Foto-Gedächtnis[\s\S]{0,4000}class="linie"/.test(t), 'Wachstumskurve ist da');
  /* langer Verlauf: 200 Tage → pro Woche */
  const lang = []; for (let i = 200; i >= 1; i--) lang.push({ d: new Date(jetzt - i * 864e5).toISOString().slice(0, 10), f: 5, cf: 5, r: 0, h: 0, fo: 3, fb: 2 });
  d.setze('verlauf', JSON.stringify(lang)); d.setze('verlauf_alt', JSON.stringify({ t: 0, tage: [] }));
  t = await hol('/api/fotos-stand?zeit=alle');
  const s = saeulen(t);
  ok(/Geprüfte Fotos pro Woche/.test(t) && s >= 29 && s <= 31, 'über 92 Tage: eine Säule pro Woche (' + s + ')');
  t = await hol('/api/fotos-stand?zeit=quatsch');
  ok(/zeit=alle#verlauf" aria-current="page"/.test(t) && !/NaN|undefined|Infinity/.test(t), 'unbekannter Zeitraum: Alles, Seite heil');
  /* Tageswechsel: Verlauf wird nicht mehr auf 14 Tage gekürzt, Gesamtzahl kommt mit */
  d.setze('verlauf', JSON.stringify(lang)); d.setze('heute', JSON.stringify({ d: '2026-12-20', cf: 7, fo: 4, fb: 3, gb: 123, gn: 150 }));
  jetzt = Date.parse('2026-12-21T00:10:00Z'); d.zaehler();
  const nv = d.json('verlauf', []);
  ok(nv.length === 201 && nv[nv.length - 1].d === '2026-12-20' && nv[nv.length - 1].g === 123 && nv[nv.length - 1].fo === 4 && nv[nv.length - 1].fb === 3, 'Tageswechsel: alle Tage bleiben, geprüfte Fotos und Gesamtzahl gespeichert');
  /* Tag der Umstellung: vormittags nachgezählt (2), danach gezählt (4) → 6 */
  d.setze('verlauf', '[]'); d.setze('verlauf_alt', JSON.stringify({ t: 0, tage: [{ d: '2026-12-21', n: 2, b: 1 }] })); d.setze('heute', JSON.stringify({ d: '2026-12-21', fo: 4, fb: 4 }));
  jetzt += 120e3; d.z = null; d.heuteStand = null;
  t = await (async () => { const d2 = new W.FotoGedaechtnis(ctx, {}); env.FOTOS = { idFromName: n => n, get: () => d2 }; return hol('/api/fotos-stand?zeit=alle'); })();
  ok(/Heute: 6 Fotos geprüft, 5 brauchbar, 1 aussortiert\./.test(t), 'Tag der Umstellung: vorher nachgezählte und nachher gezählte Fotos zusammen');
  Date.now = echt;
}

console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
