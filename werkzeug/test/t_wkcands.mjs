// Test: Nachschlage-Code der Seite ist als Block /*WK-LOOKUP*/ teilbar (für den Worker) und verhält sich wie vorher.
// Aufruf im Josua-Repo: node werkzeug/test/t_wkcands.mjs
import fs from 'fs';
import { execSync } from 'child_process';

const NEW = fs.readFileSync('index.html', 'utf8');   // die Seite, die online ist (quelle.html ist nicht mehr der neuste Stand)
/* alter Stand zum Vergleich: aus Git, sonst aus der gespeicherten Kopie (bei kurzer Git-Geschichte fehlt der Commit) */
let OLD; try { OLD = execSync('git show d787711:werkzeug/quelle.html', { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { OLD = fs.readFileSync(new URL('./alt_quelle_d787711.html', import.meta.url), 'utf8'); }
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok', m) };

// ---- Testdaten (Antworten der Dienste) ----
const CM = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480';
const file = (i, title, lic = 'CC BY-SA 4.0') => ({ index: i, title, imageinfo: [{ thumburl: 'https://upload.wikimedia.org/thumb/' + encodeURIComponent(title) + '/480px-x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title), extmetadata: { LicenseShortName: { value: lic }, Artist: { value: '<a href="x">Fotograf ' + i + '</a>' } } }] });
const pages = arr => ({ query: { pages: Object.fromEntries(arr.map((f, i) => [String(100 + i), f])) } });
const pnOcc = (key, part, img) => ({ key, extensions: { 'http://rs.tdwg.org/ac/terms/Multimedia': [{ 'http://rs.tdwg.org/ac/terms/subjectPart': part, 'http://rs.tdwg.org/ac/terms/accessURI': 'https://bs.plantnet.org/image/o/' + img, 'http://ns.adobe.com/xap/1.0/rights/UsageTerms': 'cc-by-sa', 'http://purl.org/dc/terms/creator': 'PN ' + img }] } });
function fixture(u) {
  if (u.includes('list=search') && u.includes('wikidata')) return { query: { search: [{ title: 'Q1' }] } };
  if (u.includes('wbgetentities')) return { entities: { Q1: { claims: { P373: [{ mainsnak: { datavalue: { value: 'Acer campestre' } } }], P18: [{ mainsnak: { datavalue: { value: 'Acer campestre Feldrand.jpg' } } }] }, sitelinks: { dewiki: { title: 'Feld-Ahorn' } } } } };
  if (u.includes('list=categorymembers')) return { query: { categorymembers: [{ title: 'Category:Acer campestre (leaves)' }, { title: 'Category:Acer campestre (flowers)' }, { title: 'Category:Acer campestre (fruits)' }, { title: 'Category:Acer campestre (habitus)' }] } };
  if (u.includes('generator=categorymembers')) {
    const t = decodeURIComponent(u.split('gcmtitle=')[1]);
    if (t.endsWith('(leaves)')) return pages([file(1, 'File:Acer campestre leaf 1.jpg'), file(2, 'File:Acer campestre leaf 2.jpg'), file(3, 'File:Acer campestre leaf 3.jpg')]);
    if (t.endsWith('(flowers)')) return pages(Array.from({ length: 8 }, (_, i) => file(i, 'File:Acer campestre flower ' + i + '.jpg')));
    if (t.endsWith('(habitus)')) return pages([]);
    return pages([file(1, 'File:Acer campestre fruit.jpg')]);
  }
  if (u.includes('api.gbif.org/v1/occurrence/search')) return { results: [pnOcc(1, 'leaf', 'l1'), pnOcc(2, 'leaf', 'l2'), pnOcc(3, 'leaf', 'l2'), pnOcc(4, 'leaf', 'l3'), pnOcc(5, 'leaf', 'l4'), pnOcc(6, 'leaf', 'l5'), pnOcc(7, 'flower', 'f1'), pnOcc(8, 'flower', 'f2'), pnOcc(9, 'habit', 'h1'), pnOcc(10, 'fruit', 'x1')] };
  if (u.includes('api.inaturalist.org/v1/taxa')) return { results: [{ id: 5, name: 'Acer campestre' }] };
  if (u.includes('api.inaturalist.org/v1/observations')) return { results: [1, 2].map(i => ({ id: 90 + i, photos: [{ id: 70 + i, url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/' + (70 + i) + '/square.jpg', license_code: 'cc-by', attribution: '(c) iNat ' + i + ', some rights reserved (CC BY)' }] })) };
  if (u.includes('&titles=')) return pages([file(1, 'File:Acer campestre Feldrand.jpg')]);
  if (u.includes('api.openverse.org')) return { results: [{ source: 'flickr', thumbnail: 'https://live.staticflickr.com/ov1.jpg', title: 'Acer campestre plant in a hedge', url: 'https://live.staticflickr.com/ov1b.jpg', creator: 'OV', license: 'by', license_version: '2.0', foreign_landing_url: 'https://flickr.com/ov1' }] };
  if (u.includes('generator=search')) return pages([file(1, 'File:Acer campestre habitus tree.jpg')]);
  throw new Error('unerwartete URL ' + u);
}

const PRELUDE = `
const WK_N=3,WK_POOL=18,WK_CHECK=10,WK_DAYS=60;
const WK_KINDS=[["pflanze","Ganze Pflanze"],["blatt","Blatt"],["bluete","Blüte"]];
const fold=s=>String(s||"").toLowerCase().replace(/ß/g,"ss").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const wkStrip=h=>String(h||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\\s+/g," ").trim().slice(0,80);
async function wkJson(u){__calls.push(u);return __fix(u)}
async function wkVerify(la,cand,typ){return __ver(la,cand,typ)}
`;
const tail = src => src.slice(src.indexOf('async function wkLookup('), src.indexOf('/* Prüfen, was ein Foto zeigt'));
function load(src, isNew) {
  let code;
  if (isNew) {
    const a = src.indexOf('/*WK-LOOKUP*/'), b = src.indexOf('/*/WK-LOOKUP*/');
    if (a < 0 || b < 0) throw new Error('Block /*WK-LOOKUP*/ fehlt');
    /* Hilfen, die der Block braucht, aber ausserhalb definiert sind (aus der Seite selbst holen, damit der Test nicht veraltet) */
    const hilfe = ['const WKQ=', 'const wkLeer='].map(k => (src.match(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '.*\\n')) || [''])[0]).join('');
    code = hilfe + src.slice(a, b + 14) + '\n' + tail(src);
  } else {
    code = src.slice(src.indexOf('const wkWho='), src.indexOf('/* Prüfen, was ein Foto zeigt')).replace(/async function wkJson\(u\)\{[^\n]*\n/, '');
  }
  return new Function('__calls', '__fix', '__ver', PRELUDE + code + '\nreturn {wkCands:typeof wkCands==="function"?wkCands:null,wkLookup,such:typeof wkSuchName==="undefined"?null:wkSuchName,sorten:typeof wkSorten==="undefined"?null:wkSorten};');
}

let calls = [];
const verAgree = (la, cand) => { const k = cand.map((x, i) => i % 5 === 4 ? 'x' : x.k); k.q = cand.map((x, i) => i % 3); return k; };
const strip = o => { const c = JSON.parse(JSON.stringify(o)); delete c.t; return c; };

let N;
try { N = load(NEW, true)(calls, fixture, verAgree); } catch (e) { ok(false, 'neuer Code lädt: ' + e.message); }
const O = load(OLD, false)(calls, fixture, verAgree);

if (N && N.wkCands) {
  calls.length = 0;
  const r = await N.wkCands('Acer campestre');
  ok(r && r.wd && r.pool && Array.isArray(r.cand), 'wkCands liefert {wd,pool,cand}');
  const by = k => r.cand.filter(x => x.k === k);
  ok(by('blatt').length <= 10 && by('blatt').length === 8, 'Blatt: 3 Ordner + 5 Pl@ntNet (doppelte weg) = ' + by('blatt').length);
  ok(by('blatt').slice(0, 3).every(x => x.s === 'Wikimedia Commons') && by('blatt').slice(3).every(x => x.s === 'Pl@ntNet'), 'Ordner-Fotos vor Pl@ntNet');
  ok(by('bluete').length === 10, 'Blüte auf 10 gekürzt');
  ok(by('pflanze')[0] && by('pflanze')[0].s === 'Wikipedia', 'Hauptbild zuerst in Ganze Pflanze');
  const us = r.cand.map(x => x.u); ok(new Set(us).size === us.length, 'keine URL doppelt');
  ok(calls.filter(u => u.includes('api.openverse.org')).length === 1 && calls.some(u => u.includes('api.openverse.org') && u.includes('plant')), 'Openverse nur für die Reihe mit < 6 Fotos');
  ok(calls.filter(u => u.includes('generator=search')).length === 1, 'Commons-Suche nur für die Reihe mit < 6 Fotos');
} else ok(false, 'wkCands fehlt');

// gleiches Verhalten wie vorher (mit und ohne KI-Prüfung)
for (const [name, ver] of [['mit Prüfung', verAgree], ['ohne Prüfung', () => null]]) {
  if (!N) break;
  const n2 = load(NEW, true)([], fixture, ver), o2 = load(OLD, false)([], fixture, ver);
  const a = strip(await o2.wkLookup('Acer campestre', 'Baum')), b = strip(await n2.wkLookup('Acer campestre', 'Baum'));
  /* s2 = Merkzeichen «mit der neuen Suche gesucht» (seit 6.12.: alte Ergebnisse mit wenigen Fotos werden einmal neu gesucht) */
  ok(b.s2 === 1 && b.s3 === 1, 'neues Ergebnis trägt die Merkzeichen s2 und s3 ' + name); delete b.s2; delete b.s3;
  ok(JSON.stringify(a) === JSON.stringify(b), 'wkLookup findet dieselben Fotos wie vorher ' + name);
}
/* Sorten und Sortengruppen: nicht mehr die Fotos der ganzen Gattung */
if (N && N.such) {
  const S = N.such;
  ok(S("Pelargonium Peltatum-Gruppe") === 'Pelargonium peltatum' && S("Pelargonium Zonale-Gruppe") === 'Pelargonium × hortorum', 'Hänge-Geranie und aufrechte Geranie suchen verschiedene Fotos');
  ok(new Set(['Semperflorens', 'Rex', 'Elatior', 'Tuberhybrida'].map(x => S(`Begonia ${x}-Gruppe`))).size === 4, 'vier Begonien-Gruppen, vier verschiedene Namen');
  ok(S('Fuchsia-Hybriden') === 'Fuchsia × hybrida' && S('Petunia-Hybriden') === 'Petunia' && S('Gazania Cultivars') === 'Gazania' && S('Begonia Xy-Gruppe') === 'Begonia', 'Hybriden mit Bindestrich, übrige Gruppen → Gattung');
  ok(S("Acer palmatum 'Dissectum'") === 'Acer palmatum' && S('Laburnum x watereri ‘Vossii’') === 'Laburnum × watereri', 'Art ohne Sorte, x wird ×');
  ok(JSON.stringify(N.sorten("Corylus avellana 'Contorta'")) === '[["Corylus avellana","Contorta"]]' && !N.sorten('Acer campestre').length && N.sorten("Sedum 'Herbstfreude'").length === 2, 'Sorte erkannt, Art ohne Sorte nicht');
  const fx = u => u.includes(encodeURIComponent("Category:Acer campestre 'Elsrijk'")) ? pages([file(1, "File:Acer campestre 'Elsrijk' tree.jpg"), file(2, 'File:Elsrijk 2.jpg')])
    : u.includes('generator=search') && decodeURIComponent(u).includes('"Elsrijk"') ? pages([file(1, "File:Acer campestre 'Elsrijk' leaf.jpg"), file(2, 'File:Acer campestre leaf 1.jpg'), file(3, 'File:Elsrijk Strasse.jpg')]) : fixture(u);
  const n3 = load(NEW, true)([], fx, verAgree), r = await n3.wkCands("Acer campestre 'Elsrijk'"), so = r.cand.filter(x => !x.o), t = x => decodeURIComponent(x.u);
  ok(so.length === 3 && so.every(x => /Elsrijk/.test(t(x))) && !so.some(x => /Strasse/.test(t(x))), 'Sorte: nur Fotos, deren Titel Gattung und Sorte nennt (oder im Ordner der Sorte liegen): ' + so.length);
  ok(['pflanze', 'blatt', 'bluete'].every(k => { const L = r.cand.filter(x => x.k === k), i = L.findIndex(x => x.o); return L.length <= 10 && (i < 0 || L.slice(i).every(x => x.o)); }), 'Fotos der Art füllen nur auf und sind markiert');
  /* grosser Ordner: verteilt auswählen, Schnee zuletzt, Platz für Fotos der Art lassen */
  const viele = Array.from({ length: 50 }, (_, i) => file(i, `File:Elsrijk ${String(i).padStart(2, '0')}${i % 5 === 0 ? ' in snow' : ''}.jpg`));
  const n4 = load(NEW, true)([], u => u.includes(encodeURIComponent("Category:Acer campestre 'Elsrijk'")) ? pages(viele) : u.includes('generator=search') && decodeURIComponent(u).includes('"Elsrijk"') ? pages([]) : fixture(u), verAgree);
  const r4 = await n4.wkCands("Acer campestre 'Elsrijk'"), s4 = r4.cand.filter(x => !x.o).map(t), nr = s4.map(x => +/Elsrijk (\d+)/.exec(x)[1]);
  ok(s4.length === 24 && !s4.some(x => /snow/.test(x)) && Math.max(...nr) > 40 && Math.min(...nr) < 5 && r4.cand.some(x => x.o), 'grosser Ordner: 24 Fotos über den ganzen Ordner verteilt, ohne Schnee, dazu Fotos der Art');
  const o = await n3.wkLookup("Acer campestre 'Elsrijk'", 'Baum');
  ok(['pflanze', 'blatt', 'bluete'].every(k => { const i = o[k].findIndex(x => x.o); return i < 0 || o[k].slice(i).every(x => x.o); }), 'nach der KI-Prüfung: Sorte bleibt vor Art, auch bei tieferer Note');
}
console.log(fails ? 'FEHLER ' + fails : 'ALLE OK');
process.exit(fails ? 1 : 0);
