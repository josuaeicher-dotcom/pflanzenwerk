/* Zusatz-Quellen für die Pflanzen-Prüfung: Wikipedia FR/NL/IT + Reparatur fehlender DE/EN-Artikel. Ergebnis in H.P[*] und window.H2 */
(async () => {
const H = window.H; const H2 = window.H2 = { state: "start", done: 0, total: 0, errors: [], t0: Date.now(), rep: 0 };
const src = await fetch("https://raw.githubusercontent.com/josuaeicher-dotcom/pflanzenwerk/ad9da6d/werkzeug/pruefung/harvest.js").then(r => r.text());
const helpers = src.slice(src.indexOf("const sleep"), src.indexOf("async function j(")) + src.slice(src.indexOf("/* ---------- Text-Auswertung"), src.indexOf("/* ---------- Quellen"));
const T = new Function(helpers + "; return {bloom, height, leafType, toxic, colours, fold, sentences, sleep};")();
const { fold, sleep } = T; const enc = encodeURIComponent;
async function j(u, tries = 5) {
  for (let i = 0; i < tries; i++) {
    try { const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch(u, { signal: ctl.signal }); clearTimeout(tm);
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; }
      if (!r.ok) return null; return await r.json();
    } catch (e) { await sleep(2500 * (i + 1)); }
  }
  H2.errors.push(String(u).slice(0, 140)); return null;
}
async function extract(lang, title) {
  if (!title) return null;
  const r = await j(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts&explaintext=1&redirects=1&titles=${enc(title)}`);
  const pg = r && r.query && Object.values(r.query.pages || {})[0]; if (!pg || pg.missing !== undefined || !pg.extract) return null;
  return { title: pg.title, text: pg.extract };
}
async function searchArticle(lang, q) {
  const r = await j(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=3&srsearch=${enc('"' + q + '"')}`);
  for (const hit of (r && r.query && r.query.search || [])) {
    const x = await extract(lang, hit.title); if (!x) continue;
    if (fold(x.title) === fold(q) || (x.title.split(" ").length > 1 && fold(x.text.slice(0, 700)).includes(fold(q)))) { x.srch = 1; return x; }
  }
  return null;
}
const SENT = t => t.replace(/==+[^=\n]+==+/g, ". ").replace(/\n+/g, " ").split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/).map(x => x.trim()).filter(Boolean);
const LG = {
  fr: { m: ["janvier","fevrier","mars","avril","mai","juin","juillet","aout","septembre","octobre","novembre","decembre"],
        strong: /floraison|fleurit|fleurissent/, weak: /fleurs? (apparaissent|eclosent|s'epanouissent)|en fleurs?/,
        neg: /fructification|fruits?\b|maturit|recolte|semis|graines?\b/, from: "(?:de |d'|d’|entre |des |depuis )", to: "(?:a|au|et|jusqu'(?:a|en|au)|jusqu’(?:a|en|au))",
        hkw: /\bhaut(e|s|es)?\b|hauteur|atteint|mesure|peut atteindre|s'eleve/, hbad: /feuille|limbe|petale|fruit|graine|cone|aiguille|racine|bulbe|diametre|tronc|inflorescence|\bepi/,
        ever: /\bpersistant|sempervirent/g, deci: /\bcaduc/g, tox: /\btoxique|veneneu|empoisonnement|\bpoison\b/g, ntox: /non toxique|pas toxique|n'est pas toxique/ },
  nl: { m: ["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"],
        strong: /bloeitijd|bloeiperiode|bloeit/, weak: /\bbloei\b|bloemen verschijnen/,
        neg: /vrucht|zaad|zaden|rijp|oogst/, from: "(?:van |tussen |vanaf )", to: "(?:tot(?: en met)?|en|t\\/m)",
        hkw: /\bhoog\b|hoogte|wordt .* hoog|bereikt/, hbad: /\bblad|bladeren|bloemblad|vrucht|zaad|kegel|naald|wortel|\bbol\b|diameter|\bstam\b/,
        ever: /groenblijvend|wintergroen|altijdgroen/g, deci: /bladverliezend/g, tox: /\bgiftig|vergiftig|toxisch/g, ntox: /niet giftig|ongiftig/ },
  it: { m: ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"],
        strong: /fioritura|fiorisce|fioriscono/, weak: /fiori (compaiono|sbocciano)/,
        neg: /frutt|\bsemi\b|maturazione|raccolta/, from: "(?:da |tra |fra |dal |dalla |dall')", to: "(?:a|ad|e|al|alla|fino a)",
        hkw: /\balt[aoie]\b|altezza|raggiunge|puo raggiungere|cresce fino/, hbad: /fogli|petal|frutt|\bsemi\b|\bcon[oi]\b|\bag[oh]i\b|radic|bulbo|diametro|tronco/,
        ever: /sempreverd/g, deci: /caducifogli|decidu|caduch|caduco/g, tox: /\btossic|velenos|avvelenament/g, ntox: /non (e )?tossic|non velenos|non e velenos/ }
};
function range(sf, L) {
  const M = "(" + L.m.join("|") + ")";
  let m = new RegExp(L.from + "\\s*(?:[a-z]+\\s+){0,2}?" + M + "\\s+" + L.to + "\\s+(?:[a-z]+\\s+){0,2}?" + M).exec(sf);
  if (!m) m = new RegExp(M + "\\s*(?:–|-|/)\\s*" + M).exec(sf);
  if (m) return [L.m.indexOf(m[1]) + 1, L.m.indexOf(m[2]) + 1];
  const re = new RegExp("\\b(" + L.m.join("|") + ")\\b", "g"); const ms = []; let x; while ((x = re.exec(sf))) ms.push(L.m.indexOf(x[1]) + 1);
  if (!ms.length) return null; return ms.length === 1 ? [ms[0], ms[0]] : [ms[0], ms[1]];
}
function bloomL(text, L) {
  const S = SENT(text);
  for (const kw of [L.strong, L.weak]) for (const s of S) { const sf = fold(s); if (!kw.test(sf) || L.neg.test(sf)) continue; const r = range(sf, L); if (r) return { r, ev: s.slice(0, 200) }; }
  return null;
}
const toCm = (v, u) => { v = parseFloat(String(v).replace(",", ".")); if (!isFinite(v)) return null; if (/^(mm|millim)/.test(u)) return v / 10; if (/^(cm|centim)/.test(u)) return v; if (/^(m|metr|meter|metre|metri)/.test(u)) return v * 100; return null; };
function heightL(text, L) {
  const S = SENT(text.slice(0, 12000)); let best = null;
  for (const s of S) { const sf = fold(s); if (!L.hkw.test(sf) || L.hbad.test(sf)) continue;
    const re = /(\d+(?:[.,]\d+)?)\s*(?:(?:a|tot|bis|–|-|e|et|en)\s*(\d+(?:[.,]\d+)?)\s*)?(centimetres?|centimetri|centimeters?|cm|mm|metres?|metri|meters?|m)\b/g; let m;
    while ((m = re.exec(sf))) { const cm = toCm(m[2] || m[1], m[3]); if (cm && cm < 15000 && (!best || cm > best.cm)) best = { cm, ev: s.slice(0, 200) }; }
    if (best) break; }
  return best;
}
const cnt = (t, re) => (t.match(re) || []).length;
function parseL(p, lang, x) {
  const L = LG[lang]; const t = x.text; const tf = fold(t);
  p["w" + lang] = { title: x.title, len: t.length, genus: x.title.split(" ").length === 1 && !p.genusOnly, srch: x.srch || 0 };
  p["b" + lang] = bloomL(t, L); p["h" + lang] = heightL(t, L);
  p["l" + lang] = { ever: cnt(fold(t.slice(0, 8000)), L.ever), deci: cnt(fold(t.slice(0, 8000)), L.deci) };
  const pos = cnt(tf, L.tox), neg = L.ntox.test(tf);
  p["t" + lang] = { pos, neg, ev: pos ? (SENT(t).find(s => L.tox.test(fold(s)) || (L.tox.lastIndex = 0, false)) || "").slice(0, 200) : "" };
  L.tox.lastIndex = 0;
}
function parseDE(p, x) { const t = x.text; p.wde = { title: x.title, srch: x.srch || 0 }; p.wdeGenus = x.title.split(" ").length === 1 && !p.genusOnly; p.bde = T.bloom(t, "de"); p.hde = T.height(t, "de"); p.lde = T.leafType(t, "de"); p.tde = T.toxic(t, "de"); p.cde = T.colours(t, "de"); p.wdeLen = t.length; p.rep = (p.rep || "") + "de"; }
function parseEN(p, x) { const t = x.text; p.wen = { title: x.title, srch: x.srch || 0 }; p.benGenus = x.title.split(" ").length === 1 && !p.genusOnly; p.ben = T.bloom(t, "en"); p.hen = T.height(t, "en"); p.len = T.leafType(t, "en"); p.ten = T.toxic(t, "en"); p.cen = T.colours(t, "en"); p.wenLen = t.length; p.rep = (p.rep || "") + "en"; }
/* 1. Sitelinks fr/nl/it (+de/en zur Reparatur) */
const list = H.P.filter(p => !p.grp);
H2.total = list.length; H2.state = "sitelinks";
const ids = [...new Set(list.map(p => p.wd && p.wd.item).filter(Boolean))]; const SL = {};
for (let i = 0; i < ids.length; i += 50) {
  const r = await j(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=sitelinks&sitefilter=frwiki|nlwiki|itwiki|dewiki|enwiki&ids=${ids.slice(i, i + 50).join("|")}`);
  for (const [q, e] of Object.entries(r && r.entities || {})) SL[q] = Object.fromEntries(Object.entries(e.sitelinks || {}).map(([k, v]) => [k, v.title]));
  await sleep(400);
}
H2.SLn = Object.keys(SL).length;
/* 2. Pro Pflanze */
H2.state = "artikel";
let i = 0;
await Promise.all(Array.from({ length: 3 }, async () => { while (i < list.length) { const p = list[i++];
  try {
    const sl = p.wd && SL[p.wd.item] || {};
    if (!p.wde) { let x = await extract("de", sl.dewiki) || await extract("de", p.q) || (p.accName && p.accName !== p.q ? await extract("de", p.accName) : null) || await searchArticle("de", p.q); if (x) { parseDE(p, x); H2.rep++; } }
    if (!p.wen) { let x = await extract("en", sl.enwiki) || await extract("en", p.q) || (p.accName && p.accName !== p.q ? await extract("en", p.accName) : null) || await searchArticle("en", p.q); if (x) { parseEN(p, x); H2.rep++; } }
    for (const lang of ["fr", "nl", "it"]) { const x = await extract(lang, sl[lang + "wiki"]) || await extract(lang, p.q); if (x) parseL(p, lang, x); }
  } catch (e) { H2.errors.push("fn " + p.k + " " + String(e).slice(0, 80)); }
  H2.done++; } }));
H2.state = "fertig"; H2.t1 = Date.now();
})();
H2s = () => ({ state: window.H2 && H2.state, done: window.H2 && (H2.done + "/" + H2.total), rep: window.H2 && H2.rep, err: window.H2 && H2.errors.length, SLn: window.H2 && H2.SLn });
"gestartet2"
