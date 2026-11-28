/* Vergleich aller Quellen mit den Steckbriefen. Braucht H (harvest.js) und H2 (harvest2.js). Ergebnis: window.C2 = { rows, byFlag } */
window.C2run = () => {
const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
const span = r => { const o = []; let m = r[0]; for (let i = 0; i < 12; i++) { o.push(m); if (m === r[1]) break; m = m % 12 + 1; } return o; };
const toCm = (v, u) => { v = parseFloat(String(v).replace(",", ".")); if (!isFinite(v)) return null; return u === "m" ? v * 100 : v; };
const parseH = s => { const part = String(s || "").split(/×|x(?=\s*\d)/)[0]; const re = /(\d+(?:[.,]\d+)?)\s*(?:[–-]\s*(\d+(?:[.,]\d+)?)\s*)?(cm|m)\b/g; let m, mx = null; while ((m = re.exec(part))) { const c = toCm(m[2] || m[1], m[3]); if (c && (!mx || c > mx)) mx = c; } return mx; };
function arc(M) { /* kleinster Monatsbogen, der alle Monate in M enthält */
  if (!M.length) return null; let best = null;
  for (const s of M) { const len = Math.max(...M.map(x => ((x - s + 12) % 12) + 1)); if (!best || len < best[1]) best = [s, len]; }
  return [best[0], ((best[0] + best[1] - 2) % 12) + 1];
}
const LANGS = ["de", "en", "fr", "nl", "it"];
const genusOf = (p, l) => l === "de" ? p.wdeGenus : l === "en" ? p.benGenus : (p["w" + l] && p["w" + l].genus);
const B = (p, l) => p["b" + l], HH = (p, l) => p["h" + l], LL = (p, l) => p["l" + l], TT = (p, l) => p["t" + l];
const fmtR = r => r[0] === r[1] ? String(r[0]) : r[0] + "-" + r[1];
const rows = [];
for (const p of H.P) {
  const o = p.o; const F = []; const ev = {};
  const kultur = /Zimmer|Kübel|Topf|im Haus|kultiviert/i.test(o.hoehe || "") || ["Zimmerpflanze", "Kübelpflanze"].includes(o.typ);
  /* Name, Familie, deutscher Name, Farben aus der ersten Auswertung übernehmen */
  for (const f of (p.F || [])) if (["name", "name_neu", "fam", "fam_de", "de", "farben"].includes(f.f)) F.push(f);
  if (!p.grp) {
    /* Blütezeit */
    const S = [];
    for (const l of LANGS) { const b = B(p, l); if (b && b.r && !genusOf(p, l)) S.push([l, b.r]); }
    if (p.in && p.in.main && p.in.main.length && p.in.tot >= 15) { const a = arc(p.in.main); if (a) S.push(["iN" + p.in.tot, a]); }
    if (S.length) ev.bl = S.map(s => s[0] + ":" + fmtR(s[1])).join(" ");
    if (o.bluete && S.length >= 2 && !p.cv) {
      const cnt = Array(13).fill(0); for (const s of S) for (const m of span(s[1])) cnt[m]++;
      const need = Math.ceil(S.length / 2); const cons = []; for (let m = 1; m <= 12; m++) if (cnt[m] >= need) cons.push(m);
      const O = span(o.bluete); const miss = cons.filter(m => !O.includes(m)); const extra = O.filter(m => cnt[m] === 0); const ov = O.filter(m => cons.includes(m)).length;
      if (cons.length && (ov === 0 || miss.length >= 2 || extra.length >= 2)) F.push({ f: "bluete", ours: fmtR(o.bluete), cons: arc(cons) ? fmtR(arc(cons)) : "", miss: miss.join(","), extra: extra.join(",") });
    }
    if (!o.bluete && S.length >= 2 && !["Nadelgehölz", "Gras/Farn"].includes(o.typ)) F.push({ f: "bluete_fehlt" });
    /* Höhe */
    const oh = parseH(o.hoehe); const hs = [];
    for (const l of LANGS) { const h = HH(p, l); if (h && h.cm && !genusOf(p, l)) hs.push([l, h.cm]); }
    if (hs.length) ev.h = hs.map(h => h[0] + ":" + (h[1] >= 100 ? (h[1] / 100) + "m" : h[1] + "cm")).join(" ");
    if (oh && hs.length && !p.cv) {
      const v = hs.map(h => h[1]).sort((a, b) => a - b); const med = v[Math.floor((v.length - 1) / 2)];
      const r = med / oh; const agree = hs.filter(h => h[1] / oh >= 2.5 || oh / h[1] >= 2.5).length;
      if ((hs.length >= 2 && agree >= 2 && (r >= 2.5 || r <= 0.4)) || (hs.length === 1 && (r >= 4 || r <= 0.25))) F.push({ f: "hoehe", ours: o.hoehe, oursCm: oh, med, kultur });
    }
    /* Laub */
    let le = 0, ld = 0; const lv = [];
    for (const l of LANGS) { const x = LL(p, l); if (!x || genusOf(p, l)) continue; if (x.ever > x.deci) le++; if (x.deci > x.ever) ld++; if (x.ever || x.deci) lv.push(l + ":" + x.ever + "/" + x.deci); }
    if (lv.length) ev.laub = lv.join(" ");
    const ol = fold(o.laub || "").split(/[ ,;]/)[0];
    if (ol.startsWith("sommergrun") && le >= 2 && ld === 0) F.push({ f: "laub", ours: o.laub.slice(0, 40), says: "immergrün" });
    if (ol.startsWith("immergrun") && ld >= 2 && le === 0) F.push({ f: "laub", ours: o.laub.slice(0, 40), says: "sommergrün" });
    /* giftig */
    let tox = 0, safe = 0; const tv = [];
    for (const l of LANGS) { const t = TT(p, l); if (!t || genusOf(p, l)) continue; if (t.pos >= 2 && !t.neg) tox++; if (t.neg && !t.pos) safe++; if (t.pos || t.neg) tv.push(l + ":" + t.pos + (t.neg ? "n" : "")); }
    if (tv.length) ev.tox = tv.join(" ");
    const og = /giftig/i.test(o.bes || "") && !/ungiftig|nicht giftig/i.test(o.bes || "");
    if (!og && tox >= 2) F.push({ f: "giftig_fehlt", n: tox });
    if (!og && tox === 1) F.push({ f: "giftig_1quelle" });
    if (og && tox === 0 && safe >= 1) F.push({ f: "giftig_fraglich", safe });
  }
  /* Zeigerwerte (Tichý et al. 2023, aus 13 europäischen Systemen inkl. Landolt/Schweiz) */
  if (p.eiv) {
    const e = p.eiv; const st = o.st || ""; const b = fold(o.boden || ""); const N = v => typeof v === "number";
    if (N(e.L) && e.L >= 7.5 && !st.includes("S")) F.push({ f: "st", ours: st, L: e.L, says: "Lichtpflanze" });
    if (N(e.L) && e.L <= 3.5 && st === "S") F.push({ f: "st", ours: st, L: e.L, says: "Schattenpflanze" });
    if (N(e.R) && e.R <= 3 && /kalkhaltig|kalkreich|kalkliebend|basisch/.test(b) && !/kalkarm|kalkfrei|sauer/.test(b)) F.push({ f: "boden_R", ours: o.boden, R: e.R, says: "sauer" });
    if (N(e.R) && e.R >= 7.5 && /kalkfrei|kalkarm|sauer|kalkmeidend/.test(b) && !/kalkhaltig|kalkvertr/.test(b)) F.push({ f: "boden_R", ours: o.boden, R: e.R, says: "kalkhaltig" });
    if (N(e.M) && e.M <= 3.5 && /feucht|nass/.test(b) && !/trocken/.test(b)) F.push({ f: "boden_M", ours: o.boden, M: e.M, says: "trocken" });
    if (N(e.M) && e.M >= 7.5 && /trocken/.test(b) && !/feucht|nass/.test(b)) F.push({ f: "boden_M", ours: o.boden, M: e.M, says: "feucht" });
    if (N(e.N) && e.N <= 2.5 && /nahrstoffreich|humusreich/.test(b) && !/mager|nahrstoffarm/.test(b)) F.push({ f: "boden_N", ours: o.boden, N: e.N, says: "mager" });
    if (N(e.N) && e.N >= 7.5 && /mager|nahrstoffarm/.test(b) && !/nahrstoffreich/.test(b)) F.push({ f: "boden_N", ours: o.boden, N: e.N, says: "nährstoffreich" });
    ev.eiv = ["L", "M", "R", "N"].map(k => k + (e[k] == null ? "-" : e[k])).join(" ");
  }
  rows.push({ k: p.k, la: o.la, ids: p.ids, F, ev, cv: p.cv, grp: p.grp, srcN: LANGS.filter(l => p["w" + l] && !genusOf(p, l)).length + (p.in && p.in.tot ? 1 : 0) + (p.gnv ? Object.keys(p.gnv.per || {}).length : 0) + (p.wd ? 1 : 0) + (p.gb && p.gb.fam ? 1 : 0) });
}
const byFlag = {}; for (const r of rows) for (const f of r.F) (byFlag[f.f] = byFlag[f.f] || []).push(r.la);
window.C2 = { rows, byFlag, counts: Object.fromEntries(Object.entries(byFlag).map(([k, v]) => [k, v.length])) };
return window.C2.counts;
};
"compare2 bereit"
