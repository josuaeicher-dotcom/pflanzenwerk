// Test: verständliche Fehler (Anmelden), robuste Schlüssel, Absenderkennung bei KI-Anfragen
import fs from 'fs';
import { ladeWorker } from './lade_worker.mjs';
import { neuesCtx } from './do_shim.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const k = fs.readFileSync('werkzeug/konto.js', 'utf8');
const AE = new Function(k.match(/const AUTH_ERR=\{[^\n]*\};/)[0] + 'return AUTH_ERR;')();
ok(/Firebase/.test(AE['auth/configuration-not-found'] || '') && /E-Mail/.test(AE['auth/configuration-not-found'] || ''), 'Anmelden: «configuration-not-found» erklärt, was in Firebase einzuschalten ist');
ok(!!AE['auth/operation-not-allowed'] && !!AE['auth/unauthorized-domain'], 'auch «operation-not-allowed» und «unauthorized-domain» erklärt');
const W = await ladeWorker();
const d = new W.FotoGedaechtnis(neuesCtx(), { GROQ_API_KEY: 'Mein Groq-Schlüssel: gsk_ABCdef123456789012345678901234 (pflanzen)' });
let h = null; globalThis.fetch = async (u, o) => { h = o.headers; return Response.json({ choices: [{ message: { content: 'LEAF' } }] }); };
await d.kiRuf({ id: 'groq', name: 'Groq', url: 'https://api.groq.com/x', secret: 'GROQ_API_KEY', bild: 'b', text: 't', schl: /gsk_[A-Za-z0-9]+/ }, 'x', 'data:image/jpeg;base64,AA', 20);
ok(h && h.authorization === 'Bearer gsk_ABCdef123456789012345678901234', 'Schlüssel mit Text drumherum: nur der Schlüssel wird genommen');
ok(h && /Pflanzenkenntnisse/.test(h['user-agent'] || ''), 'KI-Anfragen schicken eine Absenderkennung (User-Agent)');
const src = fs.readFileSync('worker.js', 'utf8');
ok(/id: "groq"[^\n]*schl:/.test(src.replace(/\n\s+/g, ' ')), 'Groq-Eintrag kennt die Schlüssel-Form gsk_…');
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK'); process.exit(fails ? 1 : 0);
