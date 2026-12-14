// Test: Service Worker speichert keine /api/-Antworten (KI-Übersicht, Prüfungen) im Offline-Speicher.
// Aufruf: node werkzeug/test/t_sw_api.mjs <repo>
import fs from 'fs'; import vm from 'vm';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
for (const repo of process.argv.slice(2).length ? process.argv.slice(2) : ['.']) {
  const src = fs.readFileSync(repo + '/sw.js', 'utf8'), H = {}, put = [];
  const caches = { open: async () => ({ put: (r) => put.push(String(r.url || r)), match: async () => null, addAll: async () => {} }), keys: async () => [], match: async () => null };
  const self = { addEventListener: (t, f) => { H[t] = f; }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(src, { self, caches, setTimeout, clearTimeout, Response, location: { origin: 'https://josua-eicher.pflanzenwerk.workers.dev' }, URL, fetch: async () => new Response('x'), Promise });
  const ev = (u, dest = '') => { let p = null; H.fetch({ request: { method: 'GET', url: u, destination: dest }, respondWith: x => { p = x; }, waitUntil() {} }); return p; };
  ok(ev('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-stand') === null, repo + ': /api/fotos-stand geht am Speicher vorbei');
  const p = ev('https://josua-eicher.pflanzenwerk.workers.dev/index.html'); await p; await new Promise(r => setTimeout(r, 5));
  ok(p && put.some(u => u.endsWith('/index.html')), repo + ': Seite wird weiter gespeichert');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
