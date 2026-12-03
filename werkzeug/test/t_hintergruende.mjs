// Test: 50 Hintergründe – jeder Eintrag in AHG hat eine gültige SVG-Datei, keine doppelt, nicht zu gross.
// Aufruf im Repo: node werkzeug/test/t_hintergruende.mjs
import fs from 'fs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };
const html = fs.readFileSync('index.html', 'utf8');
const m = html.match(/const AHG=(\[\[[\s\S]*?\]\]);/);
ok(!!m, 'AHG-Liste in index.html gefunden');
const AHG = m ? JSON.parse(m[1]) : [];
ok(AHG.length === 50, `50 Hintergründe (${AHG.length})`);
ok(new Set(AHG.map(h => h[0])).size === AHG.length, 'keine ID doppelt');
ok(AHG.every(h => /^[a-z]+$/.test(h[0]) && h[1] && (h[2] === 0 || h[2] === 1) && /^#[0-9a-f]{6}$/.test(h[3])), 'jeder Eintrag: ID, Name, hell/dunkel, Farbe');
ok(AHG.filter(h => h[2]).length >= 20 && AHG.filter(h => !h[2]).length >= 20, 'genug helle und dunkle');
/* Tags zählen: jedes geöffnete Tag wird wieder geschlossen */
const gueltig = s => { const st = []; for (const t of s.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (t[3]) continue; if (!t[1]) st.push(t[2]); else if (st.pop() !== t[2]) return false; } return !st.length; };
const schlecht = [];
for (const [id] of AHG) { const p = `hintergrund/${id}.svg`; if (!fs.existsSync(p)) { schlecht.push(id + ' fehlt'); continue; }
  const s = fs.readFileSync(p, 'utf8');
  if (!s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 860"') || !gueltig(s) || /NaN|undefined/.test(s)) schlecht.push(id + ' ungültig');
  if (s.length > 120000) schlecht.push(id + ' zu gross ' + s.length); }
ok(!schlecht.length, 'alle Dateien da, gültig, unter 120 KB ' + schlecht.join(', '));
const aw = fs.existsSync('werkzeug/aussehen.js') ? fs.readFileSync('werkzeug/aussehen.js', 'utf8') : '';
ok(!aw || aw.includes(m[1]), 'aussehen.js hat dieselbe Liste wie index.html');
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
