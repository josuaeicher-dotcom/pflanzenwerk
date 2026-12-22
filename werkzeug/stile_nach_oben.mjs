// Stile nach oben: damit die Seite beim Öffnen nicht springt, müssen alle Stile da sein, bevor etwas gezeichnet wird.
// konto.js, pflanzenwerk.js, aussehen.js bringen ihre Stile als Text mit (document.createElement("style") … document.head.appendChild).
// Dieses Skript nimmt sie aus dem fertigen index.html heraus und legt sie als <style id="stile"> ans Ende von <head>, in der gleichen Reihenfolge
// wie zur Laufzeit (die Reihenfolge entscheidet, welche Regel gewinnt). Die Blöcke «farbwahl» und «feldbuch» vom Schluss der Seite kommen vor <main>.
// Beliebig oft wiederholbar; live_einsetzen.py ruft es am Schluss auf.   Aufruf: node werkzeug/stile_nach_oben.mjs <index.html>
import fs from 'fs';
const datei = process.argv[2]; let s = fs.readFileSync(datei, 'utf8');
const REIHE = ['#anmeldBand', '.kst', '.fg-dauer', '#pwBox', 'html:root body .search', '#rgBox'];   // Anfang jedes Stils, Reihenfolge wie zur Laufzeit
const stil = new Map(), alt = /<style id="stile">\n([\s\S]*?)<\/style>\n/.exec(s);
if (alt) { for (const t of alt[1].split(/(?=\/\*S\d\*\/\n)/)) { const m = /^\/\*S(\d)\*\/\n/.exec(t); if (m) stil.set(+m[1], t.slice(m[0].length).replace(/\n$/, '')); } s = s.replace(alt[0], ''); }
let neu = 0;
s = s.replace(/(\{)?const (\w+)=document\.createElement\("style"\);\2\.textContent=([\s\S]*?);\s*document\.head\.appendChild\(\2\)(;?)(\})?/g, (ganz, auf, name, text, strich, zu) => {
  const css = new Function('return ' + text)().trim(), k = REIHE.findIndex(a => css.replace(/^\/\*[\s\S]*?\*\/\s*/, '').startsWith(a));
  if (k < 0) throw new Error('unbekannter Stil: ' + css.slice(0, 80)); if (/<\/style/i.test(css)) throw new Error('</style> im Text');
  if (!!auf !== !!zu) throw new Error('Klammer passt nicht: ' + REIHE[k]); stil.set(k, css); neu++; return '';
});
const fehlt = REIHE.filter((_, i) => !stil.has(i)); if (fehlt.length) throw new Error('fehlt: ' + fehlt);
const kopf = s.indexOf('</head>'); s = s.slice(0, kopf) + '<style id="stile">\n' + REIHE.map((_, i) => '/*S' + i + '*/\n' + stil.get(i) + '\n').join('') + '</style>\n' + s.slice(kopf);
// Blöcke vom Schluss der Seite vor <main>
for (const re of [/\n<style>\n\.farbwahl\{[\s\S]*?<\/style>\n/, /\n<style id="feldbuch">[\s\S]*?<\/style>\n/]) {
  const m = re.exec(s); if (!m) throw new Error('Block fehlt: ' + re); const main = s.indexOf('\n<main>'); if (m.index < main) continue;
  s = s.slice(0, m.index) + '\n' + s.slice(m.index + m[0].length); s = s.slice(0, main) + m[0].replace(/\n$/, '') + s.slice(main);
}
fs.writeFileSync(datei, s); console.log(`Stile oben: ${neu} neu herausgenommen, ${stil.size} zusammen (${datei.split('/').slice(-2).join('/')})`);
