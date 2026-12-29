// Lädt das erzeugte worker.js in Node: «cloudflare:workers» wird durch eine kleine Ersatzklasse ersetzt.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';
// alleKis: auch abgeschaltete KIs (eingestellt) wieder einschalten, damit die ganze Reserve-Kette geprüft werden kann
export async function ladeWorker(datei = 'worker.js', alleKis = false) {
  let s = fs.readFileSync(datei, 'utf8');
  if (alleKis) s = s.replace(/(id: "cheapllm"[\s\S]{0,700}?)eingestellt: "[^"]*", /, '$1');
  s = s.replace(/import\s*\{\s*DurableObject\s*\}\s*from\s*["']cloudflare:workers["'];?/, 'class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}');
  const p = path.join(os.tmpdir(), 'pk-w-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  fs.writeFileSync(p, s); return import(pathToFileURL(p).href);
}
