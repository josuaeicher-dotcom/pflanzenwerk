/* Nachbau des Konto-Dienstes (/api/konto) für die Browser-Tests. Er antwortet wie der echte (geprüft in t_konto_dienst.mjs), speichert aber ausgepackt in ein
   gewöhnliches Objekt DB: «nutzer/<uid>/<Pfad>» → Inhalt, so können die Tests hineinschauen. Das Token der nachgebauten Anmeldung heisst «tok-<uid>».
   const konto = require("./konto_mock.js")(DB, { sperre: (methode, pfad) => 0 oder Statuszahl });  im Router: if (await konto(route)) return; */
const zlib = require("zlib");
module.exports = (DB, opt = {}) => {
  const V = new Map(); let f = 0; const fassung = p => (p in DB ? (V.has(p) || V.set(p, ++f), V.get(p)) : 0);
  const konto = async route => {
    const q = route.request(), u = new URL(q.url()); if (u.pathname !== "/api/konto") return false;
    const j = async (status, o) => { await route.fulfill({ status, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(o) }); return true; };
    const m = q.method(), kopf = q.headers(), k = u.searchParams.get("k") || "", s = opt.sperre ? await opt.sperre(m, k) : 0; konto.rufe++;
    if (s) return j(s, { code: "gesperrt" });
    const w = /^Bearer tok-(\S+)$/.exec(kopf.authorization || ""); if (!w) return j(401, { code: "unauthenticated" });
    const wer = "nutzer/" + decodeURIComponent(w[1]) + "/", p = wer + k;
    if (m === "DELETE" && k === "*") { for (const x of Object.keys(DB)) if (x.startsWith(wer)) delete DB[x]; return j(200, { ok: true }); }
    if (!/^(?:daten|fotos|pwdocs)\/[A-Za-z0-9_~-]{1,120}(?:\/teile\/\d{1,2})?$/.test(k)) return j(400, { code: "invalid-argument" });
    if (m === "GET") { if (!(p in DB)) return j(404, { code: "not-found", leer: !Object.keys(DB).some(x => x.startsWith(wer)) });
      await route.fulfill({ status: 200, headers: { "content-type": "application/octet-stream", "cache-control": "no-store", "x-v": String(fassung(p)), "x-z": "1" }, body: zlib.gzipSync(JSON.stringify(DB[p])) }); return true; }
    if (m === "DELETE") { delete DB[p]; V.delete(p); return j(200, { ok: true }); }
    const b = q.postDataBuffer(); if (!b || !b.length) return j(400, { code: "invalid-argument" });
    if (kopf["x-wenn"] !== undefined && +kopf["x-wenn"] !== fassung(p)) { konto.zusammen++; return j(409, { code: "aborted" }); }
    DB[p] = JSON.parse((kopf["x-z"] === "1" ? zlib.gunzipSync(b) : b).toString("utf8")); V.set(p, ++f); return j(200, { v: f });
  };
  konto.rufe = 0; konto.zusammen = 0; return konto;
};
