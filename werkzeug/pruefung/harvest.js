/* Pflanzen-Prüfung: sammelt Angaben aus vielen freien Quellen und vergleicht sie mit den Steckbriefen.
   Läuft im Browser (Ursprung verifier.globalnames.org). Ergebnis: window.H */
(() => {
const H = window.H = { state: "start", phase: "", t0: Date.now(), done: 0, total: 0, errors: [], P: [], R: {}, FAMDE: {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
const keyOf = la => fold(la).replace(/×/g, "x").replace(/\s+/g, " ").trim();
const enc = encodeURIComponent;
async function j(u, o, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(u, o);
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { await sleep(1500 * (i + 1)); }
  }
  H.errors.push(String(u).slice(0, 120)); return null;
}
function baseFromHtml(s) {
  const i = s.indexOf("const BASE=") + 11; let d = 0, k = i, inS = false, es = false;
  for (; k < s.length; k++) { const c = s[k];
    if (inS) { if (es) es = false; else if (c === "\\") es = true; else if (c === '"') inS = false; continue; }
    if (c === '"') inS = true; else if (c === "[" || c === "{") d++; else if (c === "]" || c === "}") { d--; if (d === 0) { k++; break; } } }
  return JSON.parse(s.slice(i, k));
}
function lookName(la) {
  let s = la.replace(/\s*['‘’"][^'‘’"]*['‘’"]\s*/g, " ").trim();
  const cv = s !== la.trim();
  const grp = /(-?Gruppen?|Hybriden)\b/i.test(s);
  if (grp) s = s.split(/\s+/)[0];
  s = s.replace(/\s+x\s+/g, " × ").replace(/\s+/g, " ").trim();
  return { q: s, cv, grp, genusOnly: s.split(" ").length === 1 };
}
/* ---------- Text-Auswertung (Wikipedia) ---------- */
const MDE = ["januar","februar","marz","april","mai","juni","juli","august","september","oktober","november","dezember"];
const MEN = ["january","february","march","april","may","june","july","august","september","october","november","december"];
const sentences = t => t.replace(/\n+/g, " ").split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).map(x => x.trim()).filter(Boolean);
function monthsOf(sf, list) { const out = []; const re = new RegExp("\\b(" + list.join("|") + ")\\b", "g"); let m; while ((m = re.exec(sf))) out.push(list.indexOf(m[1]) + 1); return out; }
function rangeFromText(sf, list) {
  const M = "(" + list.join("|") + ")";
  let m = new RegExp("(?:von|from|zwischen|between)\\s+(?:[a-z]+\\s+){0,2}" + M + "\\s+(?:bis|to|und|and|until|till|through)\\s+(?:[a-z]+\\s+){0,2}" + M).exec(sf);
  if (!m) m = new RegExp(M + "\\s*(?:bis|–|-|to|through)\\s*" + M).exec(sf);
  if (m) return [list.indexOf(m[1]) + 1, list.indexOf(m[2]) + 1];
  const ms = monthsOf(sf, list); if (!ms.length) return null; if (ms.length === 1) return [ms[0], ms[0]];
  return [ms[0], ms[1]];
}
function bloom(text, lang) {
  const S = sentences(text.replace(/==+[^=\n]+==+/g, ". ")); const list = lang === "de" ? MDE : MEN;
  const strong = lang === "de" ? /bl(u|ü)tezeit|bluhzeit/ : /flowering (period|time|season)|flowers? (from|between)|blooms? (from|between)|in flower from|flowering (occurs|is from|from)/;
  const weak = lang === "de" ? /bl(u|ü)ht|bl(u|ü)hen|bl(u|ü)tenstande? (erscheinen|werden)/ : /flowers? (in|appear)|blooms? in|flowering in|flowers are produced/;
  const neg = lang === "de" ? /rost|krankheit|vorzeitig|fruchtreife|reifen|samenreife/ : /rust|disease|prematurely|pest|fruit|ripen|seeds? (ripen|mature)/;
  for (const kw of [strong, weak]) for (const s of S) { const sf = fold(s); if (!kw.test(sf) || neg.test(sf)) continue; const r = rangeFromText(sf, list); if (r) return { r, ev: s.slice(0, 220) }; }
  return null;
}
function toCm(v, u) { v = parseFloat(String(v).replace(",", ".")); if (!isFinite(v)) return null; u = fold(u); if (/^(m|meter)/.test(u)) return v * 100; if (/^(cm|zentimeter|centimet)/.test(u)) return v; if (/^(mm|millimet)/.test(u)) return v / 10; if (/^(ft|feet|foot)/.test(u)) return v * 30.48; return null; }
function height(text, lang) {
  const S = sentences(text.slice(0, 12000));
  const kw = lang === "de" ? /wuchshohe|wuchshohen|erreicht|hoch\b|hohe von|hohen von|wird .* hoch|bis zu .* hoch/ : /\btall\b|\bhigh\b|grows? to|reach(es|ing)? (a )?height|height of|up to .* (tall|high)/;
  const bad = lang === "de" ? /blatt|blatter|blattspreite|spreite|kronbl|bluten?durchmesser|frucht|fruchte|samen|zapfen|nadel|stammdurchmesser|wurzel|zwiebel|knolle/ : /leaf|leaves|blade|petal|fruit|seed|cone|needle|diameter|root|bulb/;
  let best = null;
  for (const s of S) { const sf = fold(s); if (!kw.test(sf) || bad.test(sf)) continue;
    const re = /(\d+(?:[.,]\d+)?)\s*(?:(?:bis|–|-|to|and)\s*(\d+(?:[.,]\d+)?)\s*)?(zentimeter|cm|meter|m|millimeter|mm|ft|feet|foot)\b/g; let m;
    while ((m = re.exec(sf))) { const cm = toCm(m[2] || m[1], m[3]); if (cm && cm < 15000 && (!best || cm > best.cm)) best = { cm, ev: s.slice(0, 220) }; }
    if (best) break; }
  return best;
}
function leafType(text, lang) {
  const t = fold(text.slice(0, 8000));
  const c = (re) => (t.match(re) || []).length;
  if (lang === "de") return { ever: c(/\bimmergrun/g), deci: c(/sommergrun|laubabwerfend|laub ab\b/g), winter: c(/wintergrun/g) };
  return { ever: c(/\bevergreen/g), deci: c(/\bdeciduous/g), winter: c(/semi-evergreen|semi evergreen/g) };
}
function toxic(text, lang) {
  const t = fold(text);
  if (lang === "de") { const neg = /ungiftig|nicht giftig|keine giftig/.test(t); const pos = (t.match(/\bgiftig|giftpflanze|toxisch|vergiftung/g) || []).length; return { pos, neg, ev: pos ? (sentences(text).find(s => /giftig|Giftpflanze|toxisch|Vergiftung/i.test(s)) || "").slice(0, 200) : "" }; }
  const neg = /non-toxic|nontoxic|not toxic|not poisonous/.test(t); const pos = (t.match(/\bpoisonous|\btoxic|toxicity|\bpoisoning/g) || []).length; return { pos, neg, ev: pos ? (sentences(text).find(s => /poisonous|toxic|poisoning/i.test(s)) || "").slice(0, 200) : "" };
}
const COLDE = [["weiss", /\b(weiss|weisslich|cremeweiss|cremefarben)/], ["gelb", /\b(gelb|goldgelb|zitronengelb|gelblich)/], ["orange", /\borange/], ["rosa", /\b(rosa|rosafarben|pink|rosarot)/], ["rot", /\b(rot\b|rote\b|roten\b|roter\b|rotlich|scharlach|karminrot|purpurrot|dunkelrot|hellrot)/], ["violett", /\b(violett|purpur|lila|blauviolett|purpurn)/], ["blau", /\b(blau\b|blaue\b|blauen\b|blauer\b|hellblau|dunkelblau|himmelblau)/], ["gruen", /\b(grun\b|grune\b|grunen\b|grunlich|gelbgrun)/], ["braun", /\b(braun\b|braune\b|braunen\b|braunlich)/]];
const COLEN = [["weiss", /\b(white|whitish|cream)/], ["gelb", /\b(yellow)/], ["orange", /\borange/], ["rosa", /\b(pink)/], ["rot", /\b(red|scarlet|crimson)/], ["violett", /\b(purple|violet|lilac|mauve|lavender)/], ["blau", /\b(blue)/], ["gruen", /\b(green|greenish)/], ["braun", /\b(brown)/]];
function colours(text, lang) {
  const S = sentences(text.slice(0, 15000)); const kw = lang === "de" ? /bluten?\b|blute |kronblatt|kronblatter|blutenfarbe|bluten sind|blutenhulle|hullblatter|perigon/ : /flowers?\b|petals?|corolla|tepals?|blooms?/;
  const found = new Set(); let ev = "";
  for (const s of S) { const sf = fold(s); if (!kw.test(sf)) continue; for (const [k, re] of (lang === "de" ? COLDE : COLEN)) if (re.test(sf)) { found.add(k); if (!ev) ev = s.slice(0, 200); } }
  return { c: [...found], ev };
}
/* ---------- Quellen ---------- */
const SRC = [1, 3, 4, 6, 11, 12, 165, 167, 196, 197, 198, 207, 211];
const SRCN = { 1: "COL", 3: "ITIS", 4: "NCBI", 6: "GRIN", 11: "GBIF", 12: "EOL", 165: "Tropicos", 167: "IPNI", 196: "WFO", 197: "WCVP/POWO", 198: "Leipzig", 207: "Wikidata", 211: "WorldPlants" };
function famOf(x) { const p = (x.classificationPath || "").split("|"), r = (x.classificationRanks || "").split("|"); const i = r.indexOf("family"); return i >= 0 ? p[i] : ""; }
async function gnv(list) {
  for (let i = 0; i < list.length; i += 50) {
    const part = list.slice(i, i + 50);
    const r = await j("/api/v1/verifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nameStrings: part.map(p => p.q), dataSources: SRC, withAllMatches: true, withCapitalization: true }) });
    (r && r.names || []).forEach((n, k) => { const p = part[k]; const per = {};
      for (const x of (n.results || [])) { const ds = x.dataSourceId; const prev = per[ds]; const rec = { m: x.matchType, acc: x.isSynonym ? (x.currentCanonicalSimple || "") : (x.currentCanonicalSimple || x.matchedCanonicalSimple || ""), syn: !!x.isSynonym, fam: famOf(x), mn: x.matchedCanonicalSimple || "" };
        if (!prev || (prev.m !== "Exact" && rec.m === "Exact") || (!prev.fam && rec.fam)) per[ds] = rec; }
      p.gnv = { match: n.matchType, per }; });
    H.phase = "GNV " + Math.min(i + 50, list.length) + "/" + list.length;
  }
}
async function sparql(q) { return j("https://query.wikidata.org/sparql?format=json&query=" + enc(q), { headers: { accept: "application/sparql-results+json" } }); }
async function wikidata(list) {
  const names = [...new Set(list.flatMap(p => [p.q, p.accName].filter(Boolean)))];
  const W = {};
  for (let i = 0; i < names.length; i += 40) {
    const part = names.slice(i, i + 40);
    const q = `SELECT ?name ?item ?de (GROUP_CONCAT(DISTINCT ?al;separator="|") AS ?als) ?dewiki ?enwiki (GROUP_CONCAT(DISTINCT ?colL;separator="|") AS ?cols) WHERE {
 VALUES ?name { ${part.map(n => JSON.stringify(n)).join(" ")} }
 ?item wdt:P225 ?name .
 OPTIONAL { ?item rdfs:label ?de FILTER(LANG(?de)="de") }
 OPTIONAL { ?item skos:altLabel ?al FILTER(LANG(?al)="de") }
 OPTIONAL { ?dw schema:about ?item ; schema:isPartOf <https://de.wikipedia.org/> ; schema:name ?dewiki }
 OPTIONAL { ?ew schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }
 OPTIONAL { ?item wdt:P2827 ?col . ?col rdfs:label ?colL FILTER(LANG(?colL)="en") }
} GROUP BY ?name ?item ?de ?dewiki ?enwiki`;
    const r = await sparql(q);
    for (const b of (r && r.results && r.results.bindings || [])) { const n = b.name.value; if (W[n] && W[n].dewiki) continue;
      W[n] = { item: b.item.value.split("/").pop(), de: b.de && b.de.value || "", als: b.als && b.als.value ? b.als.value.split("|") : [], dewiki: b.dewiki && b.dewiki.value || "", enwiki: b.enwiki && b.enwiki.value || "", cols: b.cols && b.cols.value ? b.cols.value.split("|") : [] }; }
    H.phase = "Wikidata " + Math.min(i + 40, names.length) + "/" + names.length;
    await sleep(800);
  }
  for (const p of list) p.wd = W[p.q] || W[p.accName] || null;
  /* deutsche Familiennamen */
  const fams = [...new Set(list.map(p => p.famCons).filter(Boolean))];
  for (let i = 0; i < fams.length; i += 60) {
    const r = await sparql(`SELECT ?fn ?de WHERE { VALUES ?fn { ${fams.slice(i, i + 60).map(n => JSON.stringify(n)).join(" ")} } ?f wdt:P225 ?fn ; wdt:P105 wd:Q35409 . ?f rdfs:label ?de FILTER(LANG(?de)="de") }`);
    for (const b of (r && r.results && r.results.bindings || [])) H.FAMDE[b.fn.value] = b.de.value;
    await sleep(800);
  }
}
async function wiki(lang, title, fallback) {
  const go = async t => { const r = await j(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts&explaintext=1&redirects=1&titles=${enc(t)}`);
    const pg = r && r.query && Object.values(r.query.pages || {})[0]; if (!pg || pg.missing !== undefined || !pg.extract) return null; return { title: pg.title, text: pg.extract }; };
  let x = title ? await go(title) : null; if (!x && fallback) x = await go(fallback); return x;
}
async function gbifNames(q) {
  const m = await j(`https://api.gbif.org/v1/species/match?name=${enc(q)}&kingdom=Plantae`);
  if (!m || !m.usageKey) return { names: [], fam: "" };
  const key = m.acceptedUsageKey || m.usageKey;
  const v = await j(`https://api.gbif.org/v1/species/${key}/vernacularNames?limit=300`);
  return { names: [...new Set((v && v.results || []).filter(x => x.language === "deu").map(x => x.vernacularName))], fam: m.family || "", status: m.status || "", acc: m.species || "" };
}
async function inat(q) {
  const t = await j(`https://api.inaturalist.org/v1/taxa?q=${enc(q)}&is_active=true&per_page=10&locale=de`);
  const tx = (t && t.results || []).find(x => keyOf(x.name) === keyOf(q) || keyOf(x.matched_term || "") === keyOf(q)); if (!tx) return null;
  await sleep(1100);
  const h = await j(`https://api.inaturalist.org/v1/observations/histogram?taxon_id=${tx.id}&place_id=97391&term_id=12&term_value_id=13&interval=month_of_year&verifiable=true`);
  const mo = h && h.results && h.results.month_of_year || {}; const arr = []; for (let i = 1; i <= 12; i++) arr.push(+mo[i] || 0);
  const tot = arr.reduce((a, b) => a + b, 0), mx = Math.max(...arr);
  const main = tot >= 12 ? arr.map((v, i) => v >= mx * 0.25 ? i + 1 : 0).filter(Boolean) : [];
  return { id: tx.id, de: tx.preferred_common_name || "", hist: arr, tot, main };
}
/* ---------- Vergleich ---------- */
const parseH = s => { const part = String(s || "").split(/×|x(?=\s*\d)/)[0]; const re = /(\d+(?:[.,]\d+)?)\s*(?:[–-]\s*(\d+(?:[.,]\d+)?)\s*)?(cm|m)\b/g; let m, mx = null; while ((m = re.exec(part))) { const c = toCm(m[2] || m[1], m[3]); if (c && (!mx || c > mx)) mx = c; } return mx; };
const inRange = (m, r) => r[0] <= r[1] ? m >= r[0] && m <= r[1] : (m >= r[0] || m <= r[1]);
const span = r => { const o = []; let m = r[0]; for (let i = 0; i < 12; i++) { o.push(m); if (m === r[1]) break; m = m % 12 + 1; } return o; };
function bloomFit(ours, src) { if (!ours || !src) return null; const A = span(ours), B = span(src); const ov = A.filter(x => B.includes(x)).length; const d = (a, b) => Math.min(Math.abs(a - b), 12 - Math.abs(a - b)); return { ov, ds: d(ours[0], src[0]), de: d(ours[1], src[1]) }; }
const normN = s => fold(s).replace(/[^a-z]/g, "");
function compare(p) {
  const F = []; const o = p.o; const per = p.gnv && p.gnv.per || {};
  /* Name */
  if (!p.cv && !p.grp && p.gnv && p.gnv.match && p.gnv.match !== "Exact") F.push({ f: "name", ours: o.la, note: "Kein exakter Treffer (" + p.gnv.match + ")", src: Object.fromEntries(Object.entries(per).map(([k, v]) => [SRCN[k], v.mn])) });
  const key = [197, 196, 1, 211, 11, 3, 6, 198]; const syn = key.filter(k => per[k] && per[k].syn); const acc = {}; for (const k of key) if (per[k] && per[k].acc) acc[per[k].acc] = (acc[per[k].acc] || 0) + 1;
  const topAcc = Object.entries(acc).sort((a, b) => b[1] - a[1])[0];
  if (syn.length >= 3 && topAcc && keyOf(topAcc[0]) !== keyOf(p.q)) F.push({ f: "name_neu", ours: p.q, neu: topAcc[0], n: syn.length + "/" + key.filter(k => per[k]).length, src: syn.map(k => SRCN[k]).join(", ") });
  /* Familie */
  const fc = {}; for (const [k, v] of Object.entries(per)) if (v.fam) fc[v.fam] = (fc[v.fam] || 0) + 1;
  if (p.gb && p.gb.fam) fc[p.gb.fam] = (fc[p.gb.fam] || 0);
  const famTop = Object.entries(fc).sort((a, b) => b[1] - a[1])[0];
  const ourFam = String(o.fam || "").split("(")[0].trim(); const ourFamDe = (String(o.fam || "").match(/\(([^)]*)\)/) || [])[1] || "";
  if (famTop && famTop[1] >= 3 && keyOf(famTop[0]) !== keyOf(ourFam)) F.push({ f: "fam", ours: o.fam, neu: famTop[0] + (H.FAMDE[famTop[0]] ? " (" + H.FAMDE[famTop[0]] + ")" : ""), n: famTop[1] + "/" + Object.values(fc).reduce((a, b) => a + b, 0), alle: fc });
  else if (famTop && H.FAMDE[famTop[0]] && ourFamDe && normN(H.FAMDE[famTop[0]]) !== normN(ourFamDe)) F.push({ f: "fam_de", ours: ourFamDe, wd: H.FAMDE[famTop[0]] });
  /* deutscher Name */
  const dn = new Set(); const add = s => s && dn.add(s);
  if (p.wd) { add(p.wd.de); p.wd.als.forEach(add); } if (p.wde) add(p.wde.title); (p.gb && p.gb.names || []).forEach(add); if (p.in) add(p.in.de);
  if (o.de && dn.size && ![...dn].some(x => normN(x) === normN(o.de)) && !(o.syn || []).some(s => [...dn].some(x => normN(x) === normN(s)))) F.push({ f: "de", ours: o.de, quellen: [...dn].slice(0, 12) });
  if (p.cv || p.grp) return F;
  /* Blütezeit */
  const bs = []; if (p.bde) bs.push(["Wikipedia DE", p.bde.r, p.bde.ev]); if (p.ben) bs.push(["Wikipedia EN", p.ben.r, p.ben.ev]); if (p.in && p.in.main.length) bs.push(["iNaturalist Europa (" + p.in.tot + " Beob.)", [p.in.main[0], p.in.main[p.in.main.length - 1]], p.in.hist.join(",")]);
  if (o.bluete && bs.length) { const bad = bs.filter(b => { const f = bloomFit(o.bluete, b[1]); return f && (f.ov === 0 || f.ds >= 2 || f.de >= 2); }); if (bad.length >= 2 || (bad.length === 1 && bs.length === 1 && bad[0][0].startsWith("Wiki"))) F.push({ f: "bluete", ours: o.bluete, src: bs }); }
  if (!o.bluete && bs.filter(b => b[0].startsWith("iNat") || b[0].startsWith("Wiki")).length >= 2) F.push({ f: "bluete_fehlt", ours: null, src: bs });
  /* Höhe */
  const oh = parseH(o.hoehe); const hs = []; if (p.hde) hs.push(["Wikipedia DE", p.hde.cm, p.hde.ev]); if (p.hen) hs.push(["Wikipedia EN", p.hen.cm, p.hen.ev]);
  if (oh && hs.length) { const bad = hs.filter(h => h[1] / oh >= 2.5 || oh / h[1] >= 2.5); if (bad.length) F.push({ f: "hoehe", ours: o.hoehe, oursCm: oh, src: hs }); }
  /* Laub */
  const ol = fold(o.laub || "").split(/[ ,;]/)[0]; const L = p.lde || {}, LE = p.len || {};
  const saysEver = (L.ever || 0) + (LE.ever || 0), saysDeci = (L.deci || 0) + (LE.deci || 0);
  if (ol.startsWith("sommergrun") && saysEver >= 2 && saysDeci === 0) F.push({ f: "laub", ours: o.laub, src: { immergruen: saysEver, sommergruen: saysDeci } });
  if (ol.startsWith("immergrun") && saysDeci >= 2 && saysEver === 0) F.push({ f: "laub", ours: o.laub, src: { immergruen: saysEver, sommergruen: saysDeci } });
  /* giftig */
  const og = /giftig/i.test(o.bes || "") && !/ungiftig|nicht giftig/i.test(o.bes || "");
  const tg = p.tde || {}, te = p.ten || {};
  if (!og && ((tg.pos >= 2 && !tg.neg) || (te.pos >= 2 && !te.neg))) F.push({ f: "giftig_fehlt", ours: o.bes, src: [tg.pos ? "DE: " + tg.ev : "", te.pos ? "EN: " + te.ev : ""].filter(Boolean) });
  if (og && ((tg.neg && !tg.pos) || (te.neg && !te.pos))) F.push({ f: "giftig_falsch", ours: o.bes, src: [tg, te] });
  /* Blütenfarbe */
  const cs = new Set([...(p.cde && p.cde.c || []), ...(p.cen && p.cen.c || [])]);
  if (!/Nadelgeh|Gras\/Farn/.test(o.typ || "") && o.farben && o.farben.length && cs.size && !o.farben.some(c => cs.has(c))) F.push({ f: "farben", ours: o.farben, src: [...cs], ev: (p.cde && p.cde.ev) || (p.cen && p.cen.ev) || "" });
  return F;
}
/* ---------- Ablauf ---------- */
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { H.errors.push("fn " + String(e).slice(0, 80)); } } })); }
H.run = async () => {
  try {
    H.state = "laden";
    const html = await fetch("https://raw.githubusercontent.com/josuaeicher-dotcom/pflanzenwerk/main/index.html").then(r => r.text());
    const J = baseFromHtml(html);
    const N = await fetch("https://raw.githubusercontent.com/josuaeicher-dotcom/https-nuria-willi-pflanzenwerk/main/werkzeug/nuria_base.json").then(r => r.json());
    const M = new Map();
    for (const [who, L] of [["J", J], ["N", N]]) for (const p of L) { const k = keyOf(p.la); if (!M.has(k)) M.set(k, { k, la: p.la, ids: {}, data: {} }); const e = M.get(k); e.ids[who] = p.id; e.data[who] = p; }
    H.P = [...M.values()].map(e => { const o = e.data.J || e.data.N; return Object.assign(e, lookName(o.la), { o }); });
    if (window.HPICK) H.P = H.P.filter(p => window.HPICK.includes(p.k)); else if (window.HLIMIT) H.P = H.P.slice(0, window.HLIMIT);
    H.total = H.P.length; H.state = "gnv";
    await gnv(H.P);
    for (const p of H.P) { const per = p.gnv && p.gnv.per || {}; const acc = {}; for (const k of [197, 196, 1, 211, 11]) if (per[k] && per[k].acc) acc[per[k].acc] = (acc[per[k].acc] || 0) + 1; p.accName = (Object.entries(acc).sort((a, b) => b[1] - a[1])[0] || [""])[0];
      const fc = {}; for (const v of Object.values(per)) if (v.fam) fc[v.fam] = (fc[v.fam] || 0) + 1; p.famCons = (Object.entries(fc).sort((a, b) => b[1] - a[1])[0] || [""])[0]; }
    H.state = "wikidata"; await wikidata(H.P);
    H.state = "quellen";
    const inatQ = (async () => { for (const p of H.P) { if (p.grp) continue; try { p.in = await inat(p.q); } catch (e) {} await sleep(1100); H.inatDone = (H.inatDone || 0) + 1; } })();
    await pool(H.P, 4, async p => {
      p.gb = await gbifNames(p.q);
      if (!p.grp) {
        p.wde = await wiki("de", p.wd && p.wd.dewiki, p.q);
        p.wen = await wiki("en", p.wd && p.wd.enwiki, p.q);
        if (p.wde) { const t = p.wde.text; p.wdeGenus = p.wde.title.split(" ").length === 1 && !p.genusOnly; p.bde = bloom(t, "de"); p.hde = height(t, "de"); p.lde = leafType(t, "de"); p.tde = toxic(t, "de"); p.cde = colours(t, "de"); p.wdeLen = t.length; delete p.wde.text; }
        if (p.wen) { const t = p.wen.text; p.benGenus = p.wen.title.split(" ").length === 1 && !p.genusOnly; p.ben = bloom(t, "en"); p.hen = height(t, "en"); p.len = leafType(t, "en"); p.ten = toxic(t, "en"); p.cen = colours(t, "en"); p.wenLen = t.length; delete p.wen.text; }
      }
      H.done++;
    });
    H.state = "inat"; await inatQ;
    H.state = "vergleich";
    for (const p of H.P) { p.F = compare(p); if (p.wdeGenus) p.F.forEach(f => f.gattungsartikelDE = true); }
    /* Unterschiede zwischen den zwei Listen */
    for (const p of H.P) if (p.data.J && p.data.N) { const d = []; for (const f of ["de", "syn", "fam", "typ", "hoehe", "farben", "bluete", "laub", "st", "boden", "verw", "bes"]) if (JSON.stringify(p.data.J[f]) !== JSON.stringify(p.data.N[f])) d.push(f); if (d.length) p.listDiff = d; }
    H.state = "fertig"; H.t1 = Date.now();
    try { localStorage.setItem("H_P", JSON.stringify(H.P)); } catch (e) { H.lsErr = String(e); }
    try { localStorage.setItem("H_summary", JSON.stringify(H.P.map(p => ({ k: p.k, F: p.F, listDiff: p.listDiff })))); } catch (e) {}
  } catch (e) { H.state = "fehler: " + e; }
};
H.status = () => ({ state: H.state, phase: H.phase, done: H.done + "/" + H.total, inat: (H.inatDone || 0), errors: H.errors.length, min: Math.round((Date.now() - H.t0) / 6e4) });
H.run();
})();
"gestartet"
