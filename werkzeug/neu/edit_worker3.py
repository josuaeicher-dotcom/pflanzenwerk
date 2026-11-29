"""Foto-Prüfung neu: Clef (Entscheidungs-KI mit Wahrscheinlichkeiten) entscheidet; ist sie unsicher, urteilen Llama 4 Scout und Qwen 3.8 mit.
Dazu eine Qualitätsnote je Foto (für Reihenfolge und Karteikarten). Testzugang wieder entfernt. Aufruf: python3 edit_worker3.py ai_worker.py"""
import sys, re
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
i=s.index('/* ---- Fotos prüfen: was zeigt ein Foto?'); j=s.index('/* ---- «Stimmt etwas nicht?»')
new=r'''/* ---- Fotos prüfen: was zeigt ein Foto? Eine Jury aus Gratis-KIs von Cloudflare (im Vergleich mit 54 von Hand beurteilten Fotos die beste Kombination):
   1) Clef (Entscheidungs-KI) gibt für Ganze Pflanze / Blatt / Blüte / anderes eine Wahrscheinlichkeit und eine Qualitätsnote.
   2) Ist Clef unsicher (unter 30 %), schaut Llama 4 Scout das Foto an. Sind sich die zwei nicht einig, entscheidet Qwen 3.8 mit (Mehrheit). ---- */
const CLEF = "@cf/cloudflare/clef", QWEN = "@cf/qwen/qwen3.8-27b";
const CLEF_ORG = { pflanze: "the whole plant or most of it seen from some distance (whole tree, shrub, clump, rosette, plant in pot or bed)", blatt: "close-up of leaves, needles, fronds or a leafy twig, open flowers are not the main subject", bluete: "close-up of open flowers, flower heads, flower clusters, catkins or grass plumes", anderes: "fruit, berries, seeds, mature cones, bark, roots, bulbs, closed buds only, drawing, herbarium, text, people, landscape, blurry, or no plant" };
async function clefAsk(env, la, typ, img) {
  const r = await env.AI.run(CLEF, { model: "clef", images: [img], state: "Photo from a plant picture collection. It should show the plant " + la + (typ ? " (" + typ + ")" : "") + ".",
    questions: { organ: { type: "choice", instructions: "What does this photo MAINLY show? The main subject that is in focus and fills most of the picture.", criteria: CLEF_ORG },
      quality: { type: "score", instructions: "How good is this photo for a learning card showing this plant part: sharp, well lit, typical, the subject fills the picture, no clutter, no text?", criteria: ["unusable", "poor", "fair", "good", "excellent"] } } });
  const a = (r && r.answers) || {}, o = a.organ || {};
  const k = { pflanze: "pflanze", blatt: "blatt", bluete: "bluete", anderes: "x" }[o.choice] || null;
  return { k, c: +o.confidence || 0, q: a.quality && typeof a.quality.score === "number" ? Math.round(a.quality.score * 10) / 10 : null };
}
async function strong(env, q, img) {
  const r = await runAgree(env, VISION2, { messages: [{ role: "user", content: [{ type: "text", text: q + "\nThink carefully about what fills most of the picture, then answer with the one word only." }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 6, temperature: 0 });
  return wkWord(textOf(r));
}
async function qwen(env, q, img) {
  const r = await env.AI.run(QWEN, { messages: [{ role: "user", content: [{ type: "text", text: q }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 700, temperature: 0, reasoning_effort: "low" });
  return wkWord(textOf(r));
}
const isLimit = e => /limit|quota|429|neuron|capacity/i.test(String(e && e.message || e));
/* Ergebnis pro Foto 60 Tage im Cloudflare-Cache merken (Art|Note): Handy und Laptop müssen nicht beide neu prüfen */
const CKEY = u => new Request("https://pk-fotocheck.cache/v5/" + encodeURIComponent(u));
async function cget(u) { try { const r = await caches.default.match(CKEY(u)); return r ? await r.text() : null; } catch (e) { return null; } }
async function cput(u, v) { try { await caches.default.put(CKEY(u), new Response(v, { headers: { "cache-control": "public, max-age=5184000" } })); } catch (e) {} }
async function judge(env, la, typ, img) {
  const C = await clefAsk(env, la, typ, img);
  let res = C.k, n = 1;
  if (!C.k || C.c < 0.3) {
    const q = qText(la, typ);
    let S = null; try { S = await strong(env, q, img); n++; } catch (e) { if (isLimit(e) && !C.k) throw e; }
    if (S && S !== C.k) {
      let Q = null; try { Q = await qwen(env, q, img); n++; } catch (e) { if (isLimit(e) && !C.k) throw e; }
      const v = [C.k, S, Q].filter(Boolean); res = v.find(x => v.filter(y => y === x).length >= 2) || C.k || S;
    }
  }
  return { k: res, q: C.q, n };
}
async function fotosPruefen(req, env, ctx) {
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const la = String(body.la || "").trim().slice(0, 80), typ = String(body.typ || "");
  const list = Array.isArray(body.u) ? body.u.slice(0, 25).map(String) : [];
  if (la.length < 3 || !list.length) return Response.json({ k: [] }, { status: 400 });
  const out = new Array(list.length).fill(null), qs = new Array(list.length).fill(null);
  let limit = false, n2 = 0, hit = 0;
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async (u, j) => {
      const idx = i + j;
      if (!IMG_HOSTS.test(u)) return;
      const c = await cget(u);
      if (c) { const [k, q] = c.split("|"); out[idx] = k || null; qs[idx] = q === undefined || q === "" ? null : +q; hit++; return; }
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) return;
      try {
        const r = await judge(env, la, typ, img); n2 += r.n - 1;
        if (r.k) { out[idx] = r.k; qs[idx] = r.q; const v = r.k + "|" + (r.q == null ? "" : r.q); ctx && ctx.waitUntil ? ctx.waitUntil(cput(u, v)) : await cput(u, v); }
      } catch (e) { if (isLimit(e)) limit = true; }
    }));
    if (limit && out.every(x => x === null)) break;
  }
  if (limit && out.every(x => x === null)) return new Response("Tageslimit", { status: 429 });
  return Response.json({ k: out, q: qs, n2, hit }, { headers: { "cache-control": "no-store" } });
}
'''
s=s[:i]+new+s[j:]
# Karteikarten-Note: Clef-Qualitätsnote (0–4) statt Ziffer von Llama 3.2
s=s.replace('const PKEY = (k, u) => new Request("https://pk-fotowahl.cache/v1/" + k + "/" + encodeURIComponent(u));','const PKEY = (k, u) => new Request("https://pk-fotowahl.cache/v2/" + k + "/" + encodeURIComponent(u));')
s=s.replace('const n = +(await r.text()); return n >= 1 && n <= 9 ? n : null;','const t = await r.text(), n = +t; return t !== "" && n >= 0 && n <= 4 ? n : null;')
a=s.index('async function rate(env, la, k, img) {'); b=s.index('async function fotosWaehlen(')
s=s[:a]+'''async function rate(env, la, k, img) {
  const r = await env.AI.run(CLEF, { model: "clef", images: [img], state: "Photo for a printed learning flashcard. It should show " + KK_ORG[k] + " of the plant " + la + ".",
    questions: { fit: { type: "score", instructions: "How well does this photo serve on a printed learning flashcard to show " + KK_ORG[k] + " of " + la + ": it really shows this plant part clearly and typically, sharp, well lit, the subject fills the picture, little clutter, no text, no people?", criteria: ["unusable", "poor", "fair", "good", "excellent"] } } });
  const f = r && r.answers && r.answers.fit; return f && typeof f.score === "number" ? Math.round(f.score * 100) / 100 : null;
}
'''+s[b:]
s=s.replace('let best = 0; sc.forEach((v, i) => { if (v > sc[best]) best = i; }); return best;','let best = 0; sc.forEach((v, i) => { if (v > sc[best]) best = i; }); return best;')
# Testzugang entfernen
if '/* VORÜBERGEHEND' in s:
    a=s.index('/* VORÜBERGEHEND'); b=s.index('export default {',a); s=s[:a]+s[b:]
    s=s.replace('\n    if (url.pathname === "/api/foto-test" && req.method === "POST") return fotoTest(req, env);','')
assert 'fotoTest' not in s and 'function vote(' not in s and 'async function fast(' not in s
open(p,'w',encoding='utf-8').write(s);print('ok',p)
