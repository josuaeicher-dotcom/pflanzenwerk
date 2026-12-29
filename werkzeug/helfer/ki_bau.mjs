import fs from 'fs';
import { ladeWorker } from '../test/lade_worker.mjs';   // aus dem Ordner werkzeug/helfer starten
const W = await ladeWorker(); const s = JSON.parse(fs.readFileSync('/tmp/ki/st.json')); Date.now = () => 1797929735558;
const env = { ASSETS: { fetch: async () => new Response('') }, FOTOS: { idFromName: n => n, get: () => ({ stand: async () => s }) } };
const r = await W.default.fetch(new Request('https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-stand' + (process.argv[2] || ''), { headers: { accept: 'text/html' } }), env, { waitUntil() {} });
fs.writeFileSync('/tmp/ki/ki.html', (await r.text()).replace(/<script[^>]*><\/script>/, '')); console.log(r.status);
