// Lädt das erzeugte worker.js in Node: «cloudflare:workers» wird durch eine kleine Ersatzklasse ersetzt.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';
export async function ladeWorker(datei = 'worker.js') {
  let s = fs.readFileSync(datei, 'utf8');
  s = s.replace(/import\s*\{\s*DurableObject\s*\}\s*from\s*["']cloudflare:workers["'];?/, 'class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}');
  const p = path.join(os.tmpdir(), 'pk-w-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  fs.writeFileSync(p, s); return import(pathToFileURL(p).href);
}
