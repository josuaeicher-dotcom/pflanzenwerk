/* Fotos der Kulturform (Topf, Gewächshaus, Gärtnerei, Verkauf) auf Wikimedia Commons suchen. Läuft im Browser auf der Lernseite (eval), weil Commons von dort
   gefragt werden darf. Ergebnis in window.__H: { Pflanze: [Foto …] }, Fortschritt in window.__S. Ausgewählt wird danach von Hand (blatt.js zeigt Übersichtsblätter). */
(() => {
  const S = window.__S = { fertig: 0, alle: 0, anfragen: 0, fehler: 0, ende: false, jetzt: '' }, H = window.__H = window.__H || {};
  const API = 'https://commons.wikimedia.org/w/api.php?format=json&origin=*&action=query&', warte = ms => new Promise(z => setTimeout(z, ms));
  const INFO = '&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=500&iiextmetadatafilter=Artist|LicenseShortName|ImageDescription|Categories';
  const el = document.createElement('div'), txt = h => { el.innerHTML = String(h || ''); return el.textContent.replace(/\s+/g, ' ').trim(); };
  async function hol(p) { for (let i = 0; i < 5; i++) { S.anfragen++; try { const r = await fetch(API + p); if (r.ok) return await r.json(); await warte(r.status === 429 ? 6000 * (i + 1) : 1500); } catch (e) { await warte(2000); } } S.fehler++; return {}; }
  const GUTKAT = /cultivar|cultivated|cultivation|\bpots?\b|potted|greenhouse|glasshouse|nurser|market|for sale|flower shop|garden cent|production|commercial|hybrids|\bgroup\b|bedding|trade/i;
  const SCHLECHTKAT = /illustration|herbari|drawing|painting|in art|stamp|botanical plates|fossil|distribution|video|diseases|seeds|medicinal|by country|taken|quality images/i;
  const OKLIZ = /^(cc0|cc[- ]by|public domain|pd|no restrictions|attribution|fal|copyrighted free use)/i;
  function sammeln(M, j, q) { for (const p of Object.values(j.query && j.query.pages || {})) { const ii = p.imageinfo && p.imageinfo[0]; if (!ii || !/jpe?g|webp/i.test(ii.mime || '') || ii.width < 600 || ii.height < 400) continue; const m = ii.extmetadata || {}, l = txt(m.LicenseShortName && m.LicenseShortName.value);
    if (!OKLIZ.test(l) || M.has(p.title)) { if (M.has(p.title)) M.get(p.title).q += '|' + q; continue; }
    M.set(p.title, { t: p.title.replace(/^File:/, ''), u: ii.thumburl, b: ii.descriptionurl, a: txt(m.Artist && m.Artist.value).slice(0, 80), l, d: txt(m.ImageDescription && m.ImageDescription.value).slice(0, 220), c: String((m.Categories || {}).value || '').slice(0, 500), w: ii.width, h: ii.height, q }); } }
  async function pflanze(p) {
    const M = new Map(), kat = new Set();
    for (const n of p.n.slice(0, 2)) { const j = await hol('list=search&srnamespace=14&srlimit=60&srsearch=' + encodeURIComponent('intitle:"' + n + '"')); for (const x of j.query && j.query.search || []) { const t = x.title.replace('Category:', ''); if (GUTKAT.test(t) && !SCHLECHTKAT.test(t)) kat.add(t); } }
    for (const k of [...kat].slice(0, 7)) sammeln(M, await hol('generator=categorymembers&gcmtype=file&gcmlimit=50&gcmtitle=' + encodeURIComponent('Category:' + k) + INFO), 'K:' + k);
    let i = 0; for (const n of p.n.slice(0, 4)) { const W = i < 2 ? ['greenhouse', 'nursery', 'pot', 'potted', '"garden center"', 'cultivar'] : ['greenhouse', 'nursery', 'pot', 'market']; i++;
      for (const w of W) sammeln(M, await hol('generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=' + encodeURIComponent((/ /.test(n) ? '"' + n + '"' : n) + ' ' + w + ' filetype:bitmap') + INFO), w); }
    H[p.la] = [...M.values()];
  }
  window.__ernte = async (L, gleich = 4) => { S.ende = false; S.alle = L.length; S.fertig = 0; let i = 0; const arb = async () => { while (i < L.length) { const p = L[i++]; S.jetzt = p.la; if (!H[p.la]) try { await pflanze(p); } catch (e) { S.fehler++; } S.fertig++; } }; await Promise.all(Array.from({ length: gleich }, arb)); S.ende = true; };
})();
