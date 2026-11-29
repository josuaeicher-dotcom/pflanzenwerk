// Test: Stand der Fotoprüfung. Gratis-Grenze von Cloudflare: 5 Mio. gelesene Zeilen pro Tag,
// COUNT(*) liest jede Zeile. Darum die Warteschlange nicht bei jedem Foto neu zählen.
// Aufruf im Josua-Repo nach dem Bauen: node werkzeug/test/t_stand.mjs
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
const W = await ladeWorker();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const mitLog = () => { const ctx = neuesCtx(), sql = ctx.storage.sql, ex = sql.exec.bind(sql), log = []; sql.exec = (q, ...p) => { log.push(q); return ex(q, ...p); }; return { ctx, log }; };
const zaehltOffen = log => log.filter(q => /count\(\*\)/i.test(q) && /from offen/i.test(q)).length;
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

console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
